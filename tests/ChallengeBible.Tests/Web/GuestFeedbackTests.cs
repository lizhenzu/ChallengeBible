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

/// <summary>
/// R-393 로그인 전 개선 · 불편 접수(ADR 0155, 2026-12-15 사용자): 첫 화면에서 로그인 없이 · 플랫폼 전체 접수(부서 없음) ·
/// 이름 · 연락처는 선택 · 같은 주소에서 하루 3번까지.
/// </summary>
public partial class GuestFeedbackTests : IClassFixture<WebApplicationFactory<Program>>
{
    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();

    public GuestFeedbackTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.RemoveAll<TimeProvider>();
            s.AddSingleton<TimeProvider>(FixedTime.SeoulMorning());
        }));
        InMemoryDb.SeedTenant(_db, "kids", "KIDS01");
        var sa = InMemoryDb.SeedAccount(_db, "superadmin@example.com", "운영자");
        using (var raw = InMemoryDb.Raw(_db)) { raw.Users.Single(u => u.Id == sa.Id).UserName = "superadmin"; raw.SaveChanges(); }
        InMemoryDb.AddRole(_db, sa.Id, IdentityRoles.SuperAdmin);
    }

    private HttpClient Guest() => _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

    private static async Task<HttpResponseMessage> Send(HttpClient c, string body, string? name = null, string? contact = null, string? token = null)
    {
        var tok = token ?? TokenRx().Match(await c.GetStringAsync("/feedback")).Groups[1].Value;
        return await c.PostAsync("/feedback", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = tok, ["Body"] = body, ["Name"] = name ?? "", ["Contact"] = contact ?? "",
        }));
    }

    private List<Message> Sent() { using var raw = InMemoryDb.Raw(_db); return raw.Messages.Where(m => m.Kind == MessageKinds.Feedback).ToList(); }

    [Fact]
    public async Task R393_로그인_없이_접수_화면이_열리고_보내면_플랫폼_관리자에게_간다()
    {
        var c = Guest();
        var page = await c.GetAsync("/feedback");
        Assert.Equal(HttpStatusCode.OK, page.StatusCode);   // 로그인 창으로 보내지 않는다
        var html = await page.Content.ReadAsStringAsync();
        Assert.Contains("개선사항 · 불편사항 접수", html);
        Assert.Contains("선택 · 비워도 돼요", html);

        var r = await Send(c, "필사 화면 글자가 너무 작아요.", "홍길동", "010-1234-5678");
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        Assert.Equal("/feedback?sent=1", r.Headers.Location!.OriginalString);
        Assert.Contains("잘 전달했어요", await c.GetStringAsync("/feedback?sent=1"));

        var m = Assert.Single(Sent());
        Assert.Equal("superadmin", m.RecipientUserName);
        Assert.Null(m.SenderUserName);    // 보낸 계정 없음
        Assert.Null(m.SenderTenantId);    // 플랫폼 전체 접수(부서 없음)
        Assert.Equal("로그인 전 · 홍길동 · 010-1234-5678", m.SenderLabel);
        Assert.Equal("필사 화면 글자가 너무 작아요.", m.Body);
    }

    [Fact]
    public async Task R393_이름과_연락처는_선택이다()
    {
        Assert.Equal(HttpStatusCode.Redirect, (await Send(Guest(), "검색이 느려요.")).StatusCode);
        Assert.Equal("로그인 전", Assert.Single(Sent()).SenderLabel);
    }

    [Fact]
    public async Task R393_같은_주소에서_하루_3번까지만_보낸다()
    {
        var c = Guest();
        var tok = TokenRx().Match(await c.GetStringAsync("/feedback")).Groups[1].Value;   // 열어 둔 화면에서 4번째를 보내는 경우
        for (var i = 1; i <= 3; i++) Assert.Equal(HttpStatusCode.Redirect, (await Send(c, $"의견 {i}", token: tok)).StatusCode);
        var fourth = await Send(c, "의견 4", token: tok);
        Assert.Equal(HttpStatusCode.OK, fourth.StatusCode);
        Assert.Contains("오늘은 이미 3번 보내셨어요", await fourth.Content.ReadAsStringAsync());
        Assert.Equal(3, Sent().Count);
        var again = await c.GetStringAsync("/feedback");
        Assert.Contains("오늘은 이미 3번 보내셨어요", again);   // 다시 열어도 막혀 있다
        Assert.DoesNotContain("<textarea", again);
    }

    [Fact]
    public async Task R393_빈_내용은_막고_횟수도_세지_않는다()
    {
        var c = Guest();
        var empty = await Send(c, "   ");
        Assert.Equal(HttpStatusCode.OK, empty.StatusCode);
        Assert.Contains("내용을 적어 주세요.", await empty.Content.ReadAsStringAsync());
        for (var i = 1; i <= 3; i++) Assert.Equal(HttpStatusCode.Redirect, (await Send(c, $"의견 {i}")).StatusCode);
        Assert.Equal(3, Sent().Count);
    }

    [Fact]
    public async Task R393_1000자를_넘으면_막고_횟수도_세지_않는다()
    {
        var c = Guest();
        var tok = TokenRx().Match(await c.GetStringAsync("/feedback")).Groups[1].Value;
        var r = await Send(c, new string('가', 1001), token: tok);
        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        Assert.Empty(Sent());
        for (var i = 1; i <= 3; i++) Assert.Equal(HttpStatusCode.Redirect, (await Send(c, $"의견 {i}", token: tok)).StatusCode);
    }

    [Fact]
    public async Task R393_위조방지_토큰_없이_보내면_거절한다()
    {
        var r = await Guest().PostAsync("/feedback", new FormUrlEncodedContent(new Dictionary<string, string> { ["Body"] = "토큰 없음" }));
        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Empty(Sent());
    }

    [Fact]
    public async Task R393_로그인_전_첫_화면의_불편사항_접수는_로그인_없는_접수로_간다()
    {
        var home = await Guest().GetStringAsync("/");
        Assert.Contains("href=\"/feedback\">불편사항 접수</a>", home);
        Assert.Contains("feedback", PlatformTenantService.ReservedSlugs);   // 부서 주소로 못 쓴다
    }
}
