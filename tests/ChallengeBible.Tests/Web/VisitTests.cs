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

/// <summary>방문 통계(R-417, ADR 0182): 기기마다 하루 한 번 · 로그인 옮기기 · 부서별 · 로봇 빼기 · 플랫폼 관리자만.</summary>
public partial class VisitTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();
    private readonly FixedTime _time = FixedTime.SeoulMorning();
    private readonly Tenant _kids, _youth;
    private readonly string _op, _kid, _teen;

    public VisitTests(WebApplicationFactory<Program> app)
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

    private const string Ua = "Mozilla/5.0 (Linux; Android 14) Mobile";

    private HttpClient Phone(string ua = Ua)
    {
        var c = _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        c.DefaultRequestHeaders.UserAgent.ParseAdd(ua);
        return c;
    }

    private (int LoggedIn, int Anonymous) Count(int scope = VisitCount.Site)
    {
        using var raw = InMemoryDb.Raw(_db);
        var rows = raw.VisitCounts.Where(x => x.Scope == scope).ToList();
        return (rows.Where(x => x.LoggedIn).Sum(x => x.Visits), rows.Where(x => !x.LoggedIn).Sum(x => x.Visits));
    }

    [Fact]
    public async Task 같은_기기는_하루_한_번만_세고_다음_날_다시_센다()
    {
        var c = Phone();
        await c.GetAsync("/account/login");
        await c.GetAsync("/account/login");
        Assert.Equal((0, 1), Count());
        _time.Now = _time.Now.AddDays(1);
        await c.GetAsync("/account/login");
        Assert.Equal((0, 2), Count());
    }

    [Fact]
    public async Task 로그인하면_비로그인에서_로그인으로_옮기고_방문_수는_그대로()
    {
        var c = Phone();
        await c.GetAsync("/account/login");
        await Login("cheolsu", c);
        await c.GetAsync("/account");
        Assert.Equal((1, 0), Count());
    }

    [Fact]
    public async Task 부서_화면은_부서별로도_센다()
    {
        var c = await Login("cheolsu", Phone());
        await c.GetAsync("/account");
        Assert.Equal(System.Net.HttpStatusCode.OK, (await c.GetAsync("/jamsil-kids")).StatusCode);
        await c.GetAsync("/jamsil-kids");
        Assert.Equal((1, 0), Count(_kids.Id));
        Assert.Equal((0, 0), Count(_youth.Id));
    }

    [Fact]
    public async Task 로봇과_없는_화면은_세지_않는다()
    {
        await Phone("Mozilla/5.0 (compatible; Googlebot/2.1)").GetAsync("/account/login");
        await Phone("curl/8.0").GetAsync("/account/login");
        await Phone().GetAsync("/no/such/page");
        Assert.Equal((0, 0), Count());
    }

    [Fact]
    public async Task 관리자가_가장해서_본_것은_세지_않는다()
    {
        var op = await Login("operator", Phone());
        var page = $"/platform/accounts?q=cheolsu&id={_kid}&askImp=true";
        await Post(op, page, $"/platform/accounts?handler=Impersonate&q=cheolsu&id={_kid}");
        var before = Count(_kids.Id);
        await op.GetAsync("/jamsil-kids");
        Assert.Equal(before, Count(_kids.Id));
    }

    [Fact]
    public async Task 방문_통계_화면은_플랫폼_관리자만_본다()
    {
        await Phone().GetAsync("/account/login");
        var teen = await Login("younghee", Phone());
        Assert.StartsWith("/account/denied", (await teen.GetAsync("/platform/visits")).Headers.Location!.PathAndQuery);

        var op = await Login("operator", Phone());
        await op.GetAsync("/platform");
        var html = System.Net.WebUtility.HtmlDecode(await op.GetStringAsync("/platform/visits?d=7"));
        Assert.Contains("<h1>방문 통계</h1>", html);
        Assert.Contains("7일 방문 합계", html);
        Assert.Contains("href=\"/platform/visits\"", html);

        var stats = await _app.Services.CreateScope().ServiceProvider.GetRequiredService<VisitService>().StatsAsync(_op, 30);
        Assert.Equal(30, stats!.Days.Count);
        Assert.Equal(stats.Today, stats.First);
        Assert.Equal(stats.Days[^1].Total, stats.Hours.Sum());
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() => _app.Services.CreateScope().ServiceProvider.GetRequiredService<VisitService>().StatsAsync(_teen, 30));

        if (Environment.GetEnvironmentVariable("CB_SCREENS_DIR") is { Length: > 0 } dir)
        {
            using (var raw = InMemoryDb.Raw(_db))
            {
                raw.VisitCounts.RemoveRange(raw.VisitCounts);
                raw.SaveChanges();
                for (var i = 1; i < 30; i++)
                    foreach (var (login, n) in new[] { (true, 25 + i * 7 % 23), (false, 12 + i * 5 % 13) })
                        raw.VisitCounts.Add(new VisitCount { Day = stats.Today.AddDays(-i), Scope = VisitCount.Site, Hour = 8, LoggedIn = login, Visits = stats.Today.AddDays(-i).DayOfWeek == DayOfWeek.Sunday ? n * 3 : n });
                for (var h = 6; h < 22; h++)
                    raw.VisitCounts.Add(new VisitCount { Day = stats.Today, Scope = VisitCount.Site, Hour = (byte)h, LoggedIn = true, Visits = 1 + h * 3 % 5 });
                raw.VisitCounts.Add(new VisitCount { Day = stats.Today, Scope = _kids.Id, Hour = 8, LoggedIn = true, Visits = 21 });
                raw.SaveChanges();
            }
            var shot = await op.GetStringAsync("/platform/visits");
            var web = Path.Combine(AppContext.BaseDirectory, "../../../../../src/ChallengeBible.Web/wwwroot");
            var css = File.ReadAllText(Path.Combine(web, "css/site.css"));
            shot = System.Text.RegularExpressions.Regex.Replace(shot, "<link rel=\"stylesheet\" href=\"/css/site[^>]*>", _ => "<style>" + css + "</style>");
            File.WriteAllText(Path.Combine(dir, "visits.html"), shot);
        }
    }
}
