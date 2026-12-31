using System.Net;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;

namespace ChallengeBible.Tests.Web;

/// <summary>R-423 플랫폼 홈 「부서별 오늘」 네 도전과 오늘 현황의 필사 · 365 목록(ADR 0188) — 화면.</summary>
public class PlatformTodayPageTests(WebApplicationFactory<Program> app) : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly string _db = InMemoryDb.NewName();
    private static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(9));
    private int _seq;

    private Tenant Dept(string slug, string name, string color)
    {
        var t = InMemoryDb.SeedTenant(_db, slug, $"JOIN{++_seq:00}");
        using var raw = InMemoryDb.Raw(_db);
        var row = raw.Tenants.Single(x => x.Id == t.Id);
        (row.Name, row.ThemeColor) = (name, color);
        raw.SaveChanges();
        return row;
    }

    private string Person(Tenant t, string name, params string[] did)
    {
        var u = InMemoryDb.SeedAccount(_db, $"p{++_seq}@example.com", name).UserName!;
        InMemoryDb.SeedMembership(_db, t.Id, u, MembershipStatus.Approved, Roles.Participant);
        using var raw = InMemoryDb.Raw(_db);
        var now = DateTime.UtcNow;
        if (did.Contains("m")) raw.MissionActivities.Add(new MissionActivity { TenantId = t.Id, UserName = u, MissionDate = Today, MissionItem = "Word.Me", Points = 1, PerformedAt = now });
        if (did.Contains("r")) raw.ReadingChapterReads.Add(new ReadingChapterRead { UserName = u, RoundNo = 1, BookId = 1, Chapter = 1, ReadAt = now });
        if (did.Contains("c")) raw.CopyVerses.Add(new CopyVerse { UserName = u, BookId = 1, Chapter = 1, Verse = 1, Translation = "krv", WrittenAt = now });
        if (did.Contains("p")) raw.Prayer365Logs.Add(new Prayer365Log { TenantId = t.Id, UserName = u, PrayDate = Today, MonthDay = Today.ToString("MMdd"), PrayedUtc = now });
        raw.SaveChanges();
        return u;
    }

    [Fact]
    public async Task R423_한_부서도_안_한_부서도_네_도전을_나이순으로_쭉_보인다()
    {
        var host = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
        }));
        var kids = Dept("jamsil-kids", "잠실새내교회 유년부", "blue");
        var elem = Dept("jamsil-elementary", "잠실새내교회 초등부", "green");
        var infant = Dept("jamsil-infant", "잠실새내교회 영아부", "red");
        var quietNames = new[] { "유아부", "유치부", "중등부", "고등부", "청년부", "중년부" };
        foreach (var (n, i) in quietNames.Select((n, i) => (n, i))) Dept($"dept-{i}", "잠실새내교회 " + n, "red");
        var stop = Dept("old-dept", "잠실새내교회 옛부서", "violet");
        var first = Person(kids, "김민준", "m", "r", "c", "p");
        Person(kids, "이서연", "m", "p");
        Person(kids, "박하준");
        Person(elem, "최지우", "m", "c", "p");
        Person(infant, "한별", "m");
        Person(stop, "옛사람", "m", "p");                                             // 정지된 부서의 기록은 세지 않는다
        var wait = InMemoryDb.SeedAccount(_db, "wait@example.com", "정하은").UserName!;
        InMemoryDb.SeedMembership(_db, elem.Id, wait, MembershipStatus.Requested, Roles.Participant);
        var adm = InMemoryDb.SeedAccount(_db, "kadmin@example.com", "부서장").UserName!;
        InMemoryDb.SeedMembership(_db, kids.Id, adm, MembershipStatus.Approved, Roles.TenantAdmin);
        InMemoryDb.SeedAccount(_db, "operator@example.com", "운영자");
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.Tenants.Single(t => t.Id == stop.Id).Status = TenantStatus.Suspended;
            var op = raw.Users.Single(u => u.Email == "operator@example.com");
            op.PasswordHash = new PasswordHasher<AppUser>().HashPassword(op, "1234");
            raw.SaveChanges();
            InMemoryDb.AddRole(_db, op.Id, IdentityRoles.SuperAdmin);
        }

        var c = host.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        var login = await c.GetStringAsync("/account/login");
        var token = Regex.Match(login, "name=\"__RequestVerificationToken\"[^>]*value=\"([^\"]+)\"").Groups[1].Value;
        await c.PostAsync("/account/login", new FormUrlEncodedContent([new("Email", "operator@example.com"), new("Password", "1234"), new("__RequestVerificationToken", token)]));
        await c.GetAsync("/platform");   // 로그인 직후 한 번은 할 일로
        async Task<string> Get(string url, string dump)
        {
            var html = await c.GetStringAsync(url);
            if (Environment.GetEnvironmentVariable("CB_DAY_DIR") is { Length: > 0 } dir) await File.WriteAllTextAsync(Path.Combine(dir, dump + ".html"), html);
            return WebUtility.HtmlDecode(html);
        }

        var home = await Get("/platform", "h1");
        var card = home[home.IndexOf("부서별 오늘")..];
        card = card[..card.IndexOf("</section>")];
        var shown = Regex.Matches(card, "class=\"pdt-nm\"><i [^>]*></i>\\s*<(?:a|span)[^>]*>([^<]+)<").Select(m => m.Groups[1].Value).ToList();
        Assert.Equal(["영아부", "유아부", "유치부", "유년부", "초등부", "중등부", "고등부", "청년부", "중년부"], shown);   // 활동과 상관없이 나이순, 정지된 부서는 빼고
        Assert.DoesNotContain($"k=read&t={elem.Id}", card);                           // 0명은 누를 수 없다
        Assert.Contains("전체 4명", card);                                            // 관리자까지
        foreach (var (k, n) in new[] { ("mission", 2), ("read", 1), ("copy", 1), ("prayer365", 2) })
            Assert.Matches($"/platform/today\\?k={k}&t={kids.Id}\" aria-label=\"유년부 [^\"]+ {n}명 보기\"><span>[^<]+</span><b class=\"num\">{n}명", card);
        Assert.Contains("신청 대기 1건", card);
        Assert.Equal(9 * 4 - 8, Regex.Matches(card, "<span class=\"no\"><span>").Count);        // 한 사람이 있는 8칸 말고는 회색 0명
        Assert.DoesNotContain("활동이 없는", card);
        Assert.Contains("정지된 부서 1곳", card);
        Assert.DoesNotContain("잠실새내교회", card);
        Assert.Contains("유년부 관리자로 들어가기", card);                             // R-335 그대로

        var copy = await Get($"/platform/today?k=copy&t={kids.Id}", "h2");
        Assert.Contains("김민준", copy);
        Assert.Contains("창세기 1장", copy);
        Assert.DoesNotContain("이서연", copy);
        Assert.Contains("유년부 · 필사한 사람 1명", copy);                              // 부서로 좁히면 요약도 그 부서 수
        Assert.Contains("유년부 · 참여 2명 / 전체 4명", await Get($"/platform/today?k=mission&t={kids.Id}", "h6"));
        await Get("/platform/today?k=read", "h7");
        var pray = await Get("/platform/today?k=prayer365", "h3");
        Assert.Contains("365축복기도를 한 사람 3명", pray);
        Assert.DoesNotContain("옛사람", pray);
        Assert.Contains("이서연", pray);
        Assert.Contains(first, pray);

        using (var raw = InMemoryDb.Raw(_db))   // 아무도 안 한 날
        {
            raw.MissionActivities.RemoveRange(raw.MissionActivities); raw.ReadingChapterReads.RemoveRange(raw.ReadingChapterReads);
            raw.CopyVerses.RemoveRange(raw.CopyVerses); raw.Prayer365Logs.RemoveRange(raw.Prayer365Logs); raw.SignupApplications.RemoveRange(raw.SignupApplications);
            raw.SaveChanges();
        }
        Assert.Equal(9 * 4, Regex.Matches(await Get("/platform", "h4"), "<span class=\"no\"><span>").Count);   // 그래도 모두 보인다
        Assert.Contains("오늘 필사한 사람이 아직 없어요", await Get("/platform/today?k=copy", "h5"));
    }
}
