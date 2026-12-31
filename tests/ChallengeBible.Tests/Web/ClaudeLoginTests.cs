using System.Net;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Auth;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>클로드 토큰 로그인(R-424, ADR 0189).</summary>
public class ClaudeLoginTests(WebApplicationFactory<Program> app) : IClassFixture<WebApplicationFactory<Program>>
{
    private const string Token = "claude-token-0123456789-0123456789-0123";
    private readonly string _db = InMemoryDb.NewName();
    private readonly Clock _clock = new();

    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Now = new(2027, 1, 5, 0, 0, 0, TimeSpan.Zero);
        public override DateTimeOffset GetUtcNow() => Now;
    }

    private WebApplicationFactory<Program> Host(string? token, string userName) => app.WithWebHostBuilder(b =>
    {
        b.UseSetting("ClaudeLogin:Token", token ?? "");
        b.UseSetting("ClaudeLogin:UserName", userName);
        b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.RemoveAll<TimeProvider>();
            s.AddSingleton<TimeProvider>(_clock);
        });
    });

    private static HttpClient Client(WebApplicationFactory<Program> host) =>
        host.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false, BaseAddress = new Uri("https://localhost") });

    private string Account(string? role)
    {
        var a = InMemoryDb.SeedAccount(_db, $"op{Guid.NewGuid():N}@example.com", "운영자");
        if (role is not null) InMemoryDb.AddRole(_db, a.Id, role);
        return a.UserName!;
    }

    private static Task<HttpResponseMessage> Login(HttpClient c, string? token = Token)
    {
        var m = new HttpRequestMessage(HttpMethod.Post, ClaudeLogin.Path);
        if (token is not null) m.Headers.Add(ClaudeLogin.TokenHeader, token);
        return c.SendAsync(m);
    }

    private static async Task<HttpStatusCode> Platform(HttpClient c) => (await c.GetAsync("/platform/content/word/clips?month=2027-01")).StatusCode;

    [Fact]
    public async Task R424_토큰을_설정하지_않았거나_짧으면_없는_주소다()
    {
        var op = Account(IdentityRoles.SuperAdmin);
        Assert.Equal(HttpStatusCode.NotFound, (await Login(Client(Host(null, op)))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Login(Client(Host("short", op)), "short")).StatusCode);
    }

    [Fact]
    public async Task R424_토큰이_틀리거나_관리자가_아니면_들어가지_못한다()
    {
        var c = Client(Host(Token, Account(IdentityRoles.SuperAdmin)));
        Assert.Equal(HttpStatusCode.Unauthorized, (await Login(c, null)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Login(c, Token + "x")).StatusCode);
        Assert.Equal(HttpStatusCode.Redirect, await Platform(c));

        Assert.Equal(HttpStatusCode.ServiceUnavailable, (await Login(Client(Host(Token, Account(null))))).StatusCode);
        Assert.Equal(HttpStatusCode.ServiceUnavailable, (await Login(Client(Host(Token, "nobody")))).StatusCode);
        using var raw = InMemoryDb.Raw(_db);
        Assert.Empty(raw.AuditLogs);
    }

    [Fact]
    public async Task R424_맞으면_플랫폼_화면이_열리고_감사_로그에_클로드로_남는다()
    {
        var op = Account(IdentityRoles.SuperAdmin);
        var c = Client(Host(Token, op));
        Assert.Equal(HttpStatusCode.OK, (await Login(c)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, await Platform(c));
        using var raw = InMemoryDb.Raw(_db);
        var log = Assert.Single(raw.AuditLogs);
        Assert.Equal((op, ClaudeLogin.LogAction, ClaudeLogin.Actor), (log.ActorUserName, log.Action, log.ImpersonatorUserName));
    }

    [Fact]
    public async Task R424_부서_관리자_계정이면_플랫폼_화면은_열리지_않는다()
    {
        var c = Client(Host(Token, Account(IdentityRoles.Admin)));
        Assert.Equal(HttpStatusCode.OK, (await Login(c)).StatusCode);
        Assert.Equal(HttpStatusCode.Redirect, await Platform(c));
    }

    [Fact]
    public async Task R424_두_시간이_지나면_끊긴다()
    {
        var c = Client(Host(Token, Account(IdentityRoles.SuperAdmin)));
        await Login(c);
        _clock.Now += TimeSpan.FromMinutes(119);
        Assert.Equal(HttpStatusCode.OK, await Platform(c));
        _clock.Now += TimeSpan.FromMinutes(2);
        Assert.Equal(HttpStatusCode.Redirect, await Platform(c));
    }

    [Fact]
    public async Task R424_가장해도_두_시간_제한이_따라가고_끝난_쿠키로도_다시_로그인된다()
    {
        var c = Client(Host(Token, Account(IdentityRoles.SuperAdmin)));
        var target = Account(null);
        await Login(c);
        var html = await c.GetStringAsync($"/platform/accounts?q={target}&id={target}&askImp=true");
        var af = System.Text.RegularExpressions.Regex.Match(html, "name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"").Groups[1].Value;
        var go = await c.PostAsync($"/platform/accounts?handler=Impersonate&q={target}&id={target}",
            new FormUrlEncodedContent(new Dictionary<string, string> { ["__RequestVerificationToken"] = af }));
        Assert.Equal("/", go.Headers.Location!.OriginalString);
        Assert.Equal(HttpStatusCode.OK, (await c.GetAsync("/account")).StatusCode);
        _clock.Now += TimeSpan.FromMinutes(121);
        Assert.Equal(HttpStatusCode.Redirect, (await c.GetAsync("/account")).StatusCode);

        await Login(c);
        _clock.Now += TimeSpan.FromMinutes(121);
        Assert.Equal(HttpStatusCode.OK, (await Login(c)).StatusCode);   // 끝난 쿠키를 든 채
        Assert.Equal(HttpStatusCode.OK, await Platform(c));
    }

    [Theory]
    [InlineData("")]
    [InlineData("claude-token-new-0123456789-0123456789-0")]
    public async Task R424_설정에서_토큰을_지우거나_바꾸면_쓰던_쿠키도_끊긴다(string changed)
    {
        var host = Host(Token, Account(IdentityRoles.SuperAdmin));
        var c = Client(host);
        await Login(c);
        Assert.Equal(HttpStatusCode.OK, await Platform(c));
        host.Services.GetRequiredService<IConfiguration>()["ClaudeLogin:Token"] = changed;
        Assert.Equal(HttpStatusCode.Redirect, await Platform(c));
    }
}
