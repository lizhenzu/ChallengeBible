using System.Net;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>이관 명단 로그인(임시, ADR 0156): 로그인 화면 [로그인(테스트)] → 옮겨 온 사람 목록 → 누르면 비밀번호 없이 그 사람으로.</summary>
public partial class ImportedLoginTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();

    public ImportedLoginTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.RemoveAll<TimeProvider>();
            s.AddSingleton<TimeProvider>(FixedTime.SeoulMorning());
        }));
        var kids = InMemoryDb.SeedTenant(_db, "jamsil-kids", "KIDS01");
        var kid = InMemoryDb.SeedAccount(_db, "kimkid@old.example.com", "김철수");
        InMemoryDb.SeedMembership(_db, kids.Id, kid.UserName!, MembershipStatus.Approved, Roles.Participant);
        var adm = InMemoryDb.SeedAccount(_db, "jamsil-kids-admin@example.com", "유년부관리자");
        InMemoryDb.SeedMembership(_db, kids.Id, adm.UserName!, MembershipStatus.Approved, Roles.TenantAdmin);
        var elem = InMemoryDb.SeedTenant(_db, "jamsil-elementary", "ELEM01");
        foreach (var (login, name, t, role) in new[] { ("leeyh", "이영희", kids.Id, Roles.Participant), ("parkt", "박선생", kids.Id, Roles.Teacher), ("choi3", "최민준", elem.Id, Roles.Participant) })
            InMemoryDb.SeedMembership(_db, t, InMemoryDb.SeedAccount(_db, login + "@old.example.com", name).UserName!, MembershipStatus.Approved, role);
        var lobby = InMemoryDb.SeedTenant(_db, "lobby", "LOBBY1");
        InMemoryDb.SeedMembership(_db, lobby.Id, InMemoryDb.SeedAccount(_db, "mom1@old.example.com", "정엄마").UserName!, MembershipStatus.Approved, Roles.Participant);
        using var raw = InMemoryDb.Raw(_db);
        raw.Tenants.Single(t => t.Id == lobby.Id).IsLobby = true;
        raw.Tenants.Single(t => t.Id == elem.Id).Name = "잠실새내교회 초등부";
        foreach (var u in new[] { "kimkid", "leeyh", "parkt", "choi3", "mom1" })
            raw.UserSettings.Add(new UserSetting { UserName = u, ImportedFrom = YuyunbuImportService.Source });
        raw.SaveChanges();
    }

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private HttpClient Client() => _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

    private static async Task<HttpResponseMessage> Pick(HttpClient c, string userName)
    {
        var token = TokenRx().Match(await c.GetStringAsync("/account/imported-login")).Groups[1].Value;
        return await c.PostAsync("/account/imported-login", new FormUrlEncodedContent(new Dictionary<string, string> { ["__RequestVerificationToken"] = token, ["userName"] = userName }));
    }

    [Fact]
    public async Task 로그인_화면에_로그인_테스트_버튼이_있고_옮겨_온_사람만_보인다()
    {
        var c = Client();
        Assert.Contains("href=\"/account/imported-login\"", await c.GetStringAsync("/account/login"));
        var html = await c.GetStringAsync("/account/imported-login");
        Assert.Contains("김철수", html);
        Assert.Contains("value=\"kimkid\"", html);
        Assert.DoesNotContain("value=\"jamsil-kids-admin\"", html);   // 처음부터 있던 관리자는 목록에 없다
    }

    [Fact]
    public async Task 누르면_비밀번호_없이_그_사람으로_들어가고_옮겨_오지_않은_계정은_안_된다()
    {
        var c = Client();
        var res = await Pick(c, "kimkid");
        Assert.Equal(HttpStatusCode.Redirect, res.StatusCode);
        Assert.Contains("cb.auth=", string.Join(";", res.Headers.GetValues("Set-Cookie")));
        Assert.Equal(HttpStatusCode.NotFound, (await Pick(Client(), "jamsil-kids-admin")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Pick(Client(), "nobody")).StatusCode);
    }

    /// <summary>화면 확인용(CB_SCREENS_DIR 이 있을 때만): 로그인 화면 · 이관 명단 화면을 저장한다(예시 데이터).</summary>
    [Fact]
    public async Task 화면_저장_이관_명단_로그인()
    {
        if (Environment.GetEnvironmentVariable("CB_SCREENS_DIR") is null) return;
        var c = Client();
        await ScreenDump.Write(await c.GetStringAsync("/account/login"), "imported-0-login");
        await ScreenDump.Write(await c.GetStringAsync("/account/imported-login"), "imported-1-list");
    }
}
