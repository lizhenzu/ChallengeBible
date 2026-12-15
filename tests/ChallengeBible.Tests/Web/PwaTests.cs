using ChallengeBible.Web.Services;
using System.Net;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;

namespace ChallengeBible.Tests.Web;

/// <summary>PWA(확정 시안: 오프라인): 서비스 워커 · 오프라인 화면은 로그인 없이 열리고, 화면마다 등록 스크립트가 붙는다.</summary>
public class PwaTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();

    public PwaTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
        }));
        InMemoryDb.SeedTenant(_db, "jamsil-kids", "JSKIDS");
    }

    [Fact]
    public async Task 시작_화면은_클로버와_교회_이름과_삼색_점이다()
    {
        var c = _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        var res = await c.GetAsync("/splash.html");
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        var html = await res.Content.ReadAsStringAsync();
        Assert.Contains("<svg", html);   // 클로버는 파일이 아니라 화면 안에 직접 그림
        Assert.Contains("#22C55E", html);
        Assert.Contains("#3B82F6", html);
        Assert.Contains("#F97316", html);
        Assert.Contains("#EC4899", html);
        Assert.Contains("<div class=\"nm\">잠실새내교회</div>", html);   // 교회 이름
        Assert.Contains("#22b35e", html);
        Assert.Contains("#3b7cf0", html);
        Assert.Contains("#e8458f", html);
        Assert.Contains("location.replace('/?s=1')", html);
        Assert.DoesNotContain("<p>", html);   // 안내 글 없음(교회 이름만)
        Assert.DoesNotContain("@keyframes pop", html);   // 클로버 · 이름은 처음부터 완성(아이폰은 넘어가는 동안 그림이 멈춘다, 2026-12-15)

        var sw = await (await c.GetAsync("/sw.js")).Content.ReadAsStringAsync();
        Assert.Contains("/splash.html", sw);
        Assert.Contains("!req.referrer", sw);   // 앱을 막 열 때만
    }

    [Fact]
    public async Task 서비스_워커와_오프라인_화면은_로그인_없이_열린다()
    {
        var c = _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

        var sw = await c.GetAsync("/sw.js");
        Assert.Equal(HttpStatusCode.OK, sw.StatusCode);
        var js = await sw.Content.ReadAsStringAsync();
        Assert.Contains("/offline.html", js);
        Assert.Contains("req.mode === 'navigate'", js);   // 화면은 저장하지 않고 연결이 없을 때만 오프라인 화면

        var off = await c.GetAsync("/offline.html");
        Assert.Equal(HttpStatusCode.OK, off.StatusCode);
        Assert.Contains("인터넷 연결이 끊겼어요", await off.Content.ReadAsStringAsync());

        var manifest = await c.GetAsync("/jamsil-kids/manifest.webmanifest");
        Assert.Equal(HttpStatusCode.OK, manifest.StatusCode);
    }

    [Fact]
    public async Task 네잎_아이콘과_카톡_대표_이미지_파일이_있다()
    {
        var c = _app.CreateClient();
        foreach (var (url, type) in new[]
                 {
                     (BrandingService.Icon192, "image/png"), (BrandingService.Icon512, "image/png"), (BrandingService.IconMaskable, "image/png"),
                     (BrandingService.AppleTouchIcon, "image/png"), (BrandingService.OgImage, "image/png"),
                     (BrandingService.IconSvg, "image/svg+xml"), (BrandingService.FaviconSvg, "image/svg+xml"), ("/favicon.ico", "image/x-icon"),
                 })
        {
            var r = await c.GetAsync(url);
            Assert.Equal(HttpStatusCode.OK, r.StatusCode);
            Assert.Equal(type, r.Content.Headers.ContentType!.MediaType);
        }
    }

    [Fact]
    public async Task 화면마다_카톡_공유_정보와_네잎_아이콘이_붙는다()
    {
        var c = _app.CreateClient();
        foreach (var url in new[] { "/", "/jamsil-kids/" })
        {
            var html = await c.GetStringAsync(url);
            Assert.Contains("property=\"og:image\" content=\"http://localhost/images/og.png\"", html);
            Assert.Contains("property=\"og:description\"", html);
            Assert.Contains("rel=\"apple-touch-icon\" href=\"/icons/apple-touch-icon.png\"", html);
            Assert.Contains("href=\"/icons/favicon.svg\"", html);
        }
        Assert.Contains("property=\"og:title\" content=\"도전!!!성경말씀\"", await _app.CreateClient().GetStringAsync("/"));   // 새 클라이언트(쿠키 없음) — 웰컴을 본 뒤의 `/` 는 웰컴으로 간다(2026-11-25)
    }

    [Fact]
    public async Task 화면마다_등록_스크립트가_붙는다()
    {
        var c = _app.CreateClient();
        Assert.Contains("/js/pwa", await c.GetStringAsync("/account/login"));
    }
}
