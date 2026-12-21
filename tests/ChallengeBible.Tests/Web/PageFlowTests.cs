using System.Net;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;

namespace ChallengeBible.Tests.Web;

/// <summary>화면 흐름: 첫 화면 → 가입 → 참여 신청 → 승인 기다림 (DB 는 메모리).</summary>
public partial class PageFlowTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();

    public PageFlowTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));   // 가입 때 임시 부서 확인(0064)
        }));
    }

    private HttpClient Client() => _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private static async Task<string> Token(HttpClient c, string url) =>
        TokenRx().Match(await c.GetStringAsync(url)).Groups[1].Value;

    [Fact]
    public async Task 로그인_전_첫_화면에는_부서_이름이_없다_0045()
    {
        var html = await Client().GetStringAsync("/");
        Assert.Contains("로그인", html);
        Assert.DoesNotContain("유년부", html);
        Assert.Contains("서울특별시 송파구 석촌호수로 102", html);   // 2026-11-29 시안: 로그인 전 첫 화면은 © 줄 없이 설치 띠 + 주소로 끝난다
    }

    [Fact]
    public async Task 로그인하지_않으면_참여_신청은_로그인으로()
    {
        var r = await Client().GetAsync("/join");
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        Assert.StartsWith("/account/login", r.Headers.Location!.PathAndQuery);
    }

    [Fact]
    public async Task 가입하고_코드로_참여하면_승인_없이_바로_그_부서로_간다()
    {
        InMemoryDb.SeedTenant(_db, "jamsil-kids", "JSKIDS");
        var c = Client();

        var signup = await c.PostAsync("/account/signup", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = await Token(c, "/account/signup"),
            ["DisplayName"] = "김철수", ["Email"] = "cheolsu@example.com", ["Password"] = "1234", ["PasswordConfirm"] = "1234",
        }));
        Assert.Equal(HttpStatusCode.Redirect, signup.StatusCode);
        Assert.Equal("/account/onboard", signup.Headers.Location!.OriginalString);   // ADR 0149: 가입 다음은 S3 부서 · 역할

        // 2026-12-18 사용자: 부서 고르기는 한 화면 — 부서 주소(코드)로 오면 그 부서가 골라진 채로 보인다
        var kidsId = InMemoryDb.Raw(_db).Tenants.Single(t => t.Slug == "jamsil-kids").Id;
        Assert.Contains($"value=\"{kidsId}\" checked=\"checked\"", await c.GetStringAsync("/account/onboard?code=jskids"));
        var applied = await c.PostAsync("/account/onboard?handler=Next", new FormUrlEncodedContent(new[]
        {
            new KeyValuePair<string, string>("__RequestVerificationToken", await Token(c, "/account/onboard?code=jskids")),
            new("TenantId", kidsId.ToString()), new("RoleKind", SignupRoleKind.Student), new("Code", "jskids"),
        }));
        Assert.Equal(HttpStatusCode.Redirect, applied.StatusCode);
        Assert.Equal("/account/done", applied.Headers.Location!.OriginalString);   // 승인 없이 바로 소속(R-340, 2026-11-20) — 완료 화면 다음 그 부서
        Assert.Equal(HttpStatusCode.OK, (await c.GetAsync("/jamsil-kids")).StatusCode);
    }
}
