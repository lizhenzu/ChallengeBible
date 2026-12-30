using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>마지막 접속(R-411, ADR 0176): 계정마다 한 줄 덮어쓰기 · 그날 첫 접속 · 가장은 빼기 · 최신순 목록.</summary>
public partial class LastLoginTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();
    private readonly FixedTime _time = FixedTime.SeoulMorning();
    private readonly Tenant _kids, _youth;
    private readonly string _op, _kid, _teen;

    public LastLoginTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.RemoveAll<TimeProvider>();
            s.AddSingleton<TimeProvider>(_time);
        }));
        _kids = InMemoryDb.SeedTenant(_db, "jamsil-kids", "JSKIDS");
        _youth = InMemoryDb.SeedTenant(_db, "jamsil-youth", "JSYOUT");
        _op = InMemoryDb.SeedAccount(_db, "operator@example.com", "운영자").UserName!;
        _kid = InMemoryDb.SeedAccount(_db, "cheolsu@example.com", "김철수").UserName!;
        _teen = InMemoryDb.SeedAccount(_db, "younghee@example.com", "박영희").UserName!;
        InMemoryDb.SeedMembership(_db, _kids.Id, _kid, MembershipStatus.Approved, Roles.Participant);
        InMemoryDb.SeedMembership(_db, _youth.Id, _teen, MembershipStatus.Approved, Roles.Participant);
        using var raw = InMemoryDb.Raw(_db);
        InMemoryDb.AddRole(_db, raw.Users.Single(u => u.UserName == _op).Id, IdentityRoles.SuperAdmin);
        foreach (var u in raw.Users) u.PasswordHash = new PasswordHasher<AppUser>().HashPassword(u, "1234");
        raw.SaveChanges();
    }

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private async Task<HttpClient> Login(string email, HttpClient? c = null, string password = "1234")
    {
        c ??= _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        await Post(c, "/account/login", "/account/login", ("Email", email + "@example.com"), ("Password", password));
        return c;
    }

    private static async Task<HttpResponseMessage> Post(HttpClient c, string page, string url, params (string, string)[] form)
    {
        var token = TokenRx().Match(await c.GetStringAsync(page)).Groups[1].Value;
        return await c.PostAsync(url, new FormUrlEncodedContent(form.Append(("__RequestVerificationToken", token)).Select(x => new KeyValuePair<string, string>(x.Item1, x.Item2))));
    }

    private List<DateTime> Of(string userName) { using var raw = InMemoryDb.Raw(_db); return raw.UserLastLogins.Where(x => x.UserName == userName).Select(x => x.LastLoginUtc).ToList(); }

    [Fact]
    public async Task 관리_기록은_홈_카드가_아니라_별도_화면()
    {
        var op = await Login("operator");
        await op.GetAsync("/platform");   // 로그인 직후 한 번은 할 일 화면으로 갈 수 있다
        var home = System.Net.WebUtility.HtmlDecode(await op.GetStringAsync("/platform"));
        Assert.DoesNotContain("최근 관리 기록", home);
        Assert.DoesNotContain("id=\"hLog\"", home);
        Assert.Contains("href=\"/platform/logs\"", home);   // ☰ 메뉴
        Assert.Contains("<h1>관리 기록</h1>", System.Net.WebUtility.HtmlDecode(await op.GetStringAsync("/platform/logs")));
        var kid = await Login("cheolsu");
        Assert.NotEqual(System.Net.HttpStatusCode.OK, (await kid.GetAsync("/platform/logs")).StatusCode);
    }

    [Fact]
    public async Task 다시_로그인하면_한_줄을_덮어쓴다()
    {
        await Login("cheolsu");
        Assert.Equal([_time.Now.UtcDateTime], Of(_kid));
        _time.Now = _time.Now.AddHours(2);
        await Login("cheolsu");
        Assert.Equal([_time.Now.UtcDateTime], Of(_kid));
    }

    [Fact]
    public async Task 비밀번호가_틀리면_남기지_않는다()
    {
        await Login("cheolsu", password: "틀림");
        Assert.Empty(Of(_kid));
    }

    [Fact]
    public async Task 로그인이_유지되면_그날_처음_연_때를_남긴다()
    {
        var c = await Login("cheolsu");
        var first = _time.Now;
        _time.Now = first.AddHours(3);
        await c.GetAsync("/account");
        Assert.Equal([first.UtcDateTime], Of(_kid));                    // 같은 날은 그대로
        _time.Now = first.AddHours(15).AddMinutes(1);                   // 한국 시간으로 다음 날 0시 1분(UTC 로는 같은 날)
        await c.GetAsync("/account");
        Assert.Equal([_time.Now.UtcDateTime], Of(_kid));
    }

    [Fact]
    public async Task 관리자가_가장해서_본_것은_그_사람_접속이_아니다()
    {
        var op = await Login("operator");
        var page = $"/platform/accounts?q=cheolsu&id={_kid}&askImp=true";
        var r = await Post(op, page, $"/platform/accounts?handler=Impersonate&q=cheolsu&id={_kid}");
        Assert.Equal("/", r.Headers.Location!.OriginalString);
        await op.GetAsync("/account");
        Assert.Empty(Of(_kid));
    }

    [Fact]
    public async Task 목록은_최신순이고_부서로_좁힌다_플랫폼_관리자만_본다()
    {
        await Login("cheolsu");
        _time.Now = _time.Now.AddMinutes(10);
        var teen = await Login("younghee");
        Assert.StartsWith("/account/denied", (await teen.GetAsync("/platform/logins")).Headers.Location!.PathAndQuery);
        _time.Now = _time.Now.AddMinutes(10);
        var op = await Login("operator");

        var all = await op.GetStringAsync("/platform/logins");
        Assert.True(all.IndexOf(">박영희</a>") is > 0 and var y && all.IndexOf(">김철수</a>") > y);
        Assert.Contains("오늘 09:10", all);                              // 한국 시간
        Assert.Matches("aria-current=\"page\"><i [^>]*>.*?</i><span class=\"tdr2-t\"><b>최근 접속", all);

        var kids = await op.GetStringAsync($"/platform/logins?t={_kids.Id}");
        Assert.Contains(">김철수</a>", kids);
        Assert.DoesNotContain(">박영희</a>", kids);

        await op.GetAsync("/platform");                                  // 로그인 직후 한 번은 할 일로(R-309)
        var home = await op.GetStringAsync("/platform");
        Assert.True(home.IndexOf(">박영희</a>") is > 0 and var h && home.IndexOf(">김철수</a>") > h);
    }

    [Fact]
    public async Task 플랫폼_홈은_100명까지만_보여_준다()
    {
        using (var raw = InMemoryDb.Raw(_db))
        {
            for (var i = 0; i < 105; i++)
            {
                raw.UserLastLogins.Add(new UserLastLogin { UserName = InMemoryDb.SeedAccount(_db, $"many{i}@example.com", $"많은{i:000}").UserName!, LastLoginUtc = _time.Now.UtcDateTime.AddDays(-1).AddMinutes(-i) });
            }
            raw.SaveChanges();
        }
        var r = await _app.Services.CreateScope().ServiceProvider.GetRequiredService<LastLoginService>().ListAsync(_op, null, LastLoginService.HomeRows);
        Assert.Equal(100, r!.Rows.Count);
        Assert.Equal(105, r.Total);
        Assert.Equal("많은000", r.Rows[0].Name);
    }

    [Fact]
    public async Task 아이디를_바꾸면_따라간다()
    {
        await Login("cheolsu");
        var at = Of(_kid);
        Assert.Null(await new PlatformAccountService(new InMemorySystemDb(_db), _time).RenameAsync(_op, _kid, "cheolsu-new", "cheolsu@example.com"));
        Assert.Empty(Of(_kid));
        Assert.Equal(at, Of("cheolsu-new"));
    }
}
