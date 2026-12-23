using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>본문 글자 크기(R-167, ADR 0162): 실제 페이지 + 스크립트 + CSS 를 Edge headless 에서. Edge 가 없는 환경에서는 건너뛴다.</summary>
public partial class ReadingFontTests : IClassFixture<WebApplicationFactory<Program>>
{
    private static readonly DateOnly Jan5 = new(2027, 1, 5);
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();
    private readonly Tenant _kids;

    public ReadingFontTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureTestServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.RemoveAll<TimeProvider>();
            s.AddSingleton<TimeProvider>(FixedTime.SeoulMorning());
        }));
        _kids = InMemoryDb.SeedTenant(_db, "jamsil-kids", "JSKIDS");
        ContentSeed.Word(_db, Jan5);
        ContentSeed.Bible(_db);
    }

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private async Task<HttpClient> Kid()
    {
        var c = _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        var html = await c.GetStringAsync("/account/signup");
        await c.PostAsync("/account/signup", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = TokenRx().Match(html).Groups[1].Value,
            ["DisplayName"] = "김철수", ["Email"] = "cheolsu@example.com", ["Password"] = "1234", ["PasswordConfirm"] = "1234",
        }));
        using var raw = InMemoryDb.Raw(_db);
        var id = raw.Users.Single(a => a.Email == "cheolsu@example.com").UserName!;
        var m = InMemoryDb.SeedMembership(_db, _kids.Id, id, MembershipStatus.Approved, Roles.Participant);
        raw.SaveChanges();
        return c;
    }

    private const string Helpers = """
        var fails = [];
        window.addEventListener('error', function (e) { fetch('/result', { method: 'POST', body: 'script error: ' + e.message }); });
        function eq(name, got, want) { if (String(got) !== String(want)) fails.push(name + ': ' + got + ' != ' + want); }
        var q = function (s) { return document.querySelector(s); };
        var root = document.documentElement;
        var rs = getComputedStyle(root).getPropertyValue('--rs').trim();
        var stored = function (k) { return localStorage.getItem(k); };

        """;

    private const string Finish ="\nfetch('/result', { method: 'POST', body: fails.length ? fails.join('\\n') : 'OK' });";

    private async Task<string?> Run(HttpClient c, string url, string? saved, string checks, params string[] css)
    {
        var html = await c.GetStringAsync(url);
        // 예전 저장 값들은 있어도 쓰지 않는다(ADR 0162)
        var setup = "<script>localStorage.setItem('cb.fs','2');localStorage.setItem('cb.fs.mm','0');localStorage.setItem('cb.fs.rd','9');localStorage.setItem('p365-fs','3');"
            + (saved is null ? "" : $"localStorage.setItem('cb.fs.pct','{saved}');") + "</script>";
        var page = EdgePage.Inline(html, "font-size.js", Helpers + checks + Finish, css).Replace("</head>", setup + "</head>");
        return await EdgePage.RunAsync(page);
    }

    private const string ReadUrl = "/jamsil-kids/reading/read/1/1";

    /// <summary>네 도전의 본문 화면: 주소 · CSS · 본문 요소(시험 자료에 본문이 없어도 되게 직접 만든다)</summary>
    public static TheoryData<string, string[], string> Screens => new()
    {
        { "/jamsil-kids/word", ["mission-old.css", "mission-mint.css"], "<div class=\"wvbox\"><p id=\"t\"></p></div>" },
        { "/jamsil-kids/read?from=word", ["read-mint.css"], "<div class=\"brd rm\"><div class=\"vr\"><div class=\"vt\" id=\"t\"></div></div></div>" },
        { ReadUrl, ["reading.css", "reading-b2.css", "reading-home.css"], "<div class=\"rv\"><div class=\"rt\" id=\"t\"></div></div>" },
        { "/jamsil-kids/copy/write/1/1", ["reading.css", "reading-b2.css", "reading-home.css", "copy-home.css"], "<p class=\"cw-verse\" id=\"t\"></p>" },
        { "/jamsil-kids/prayer365", ["prayer365.css"], "<div class=\"p365-body\" id=\"t\"></div>" },
    };

    [Theory, MemberData(nameof(Screens))]
    public async Task R167_네_도전_본문은_100이_16px이고_10씩_바뀐다(string url, string[] css, string body)
    {
        if (!EdgePage.Available) return;
        Assert.Equal("OK", await Run(await Kid(), url, null, $"document.body.insertAdjacentHTML('beforeend', '{body}');" + """
            var size = function () { return parseFloat(getComputedStyle(q('#t')).fontSize).toFixed(1); };
            var label = function () { return q('[data-fs="0"]').textContent; };
            eq('label', label(), '100%'); eq('size', size(), '16.0');
            q('[data-fs="-1"]').click();
            eq('smaller', label(), '90%'); eq('size smaller', size(), '14.4'); eq('saved', stored('cb.fs.pct'), '90');
            q('[data-fs="-1"]').click(); q('[data-fs="-1"]').click();
            eq('min', label(), '80%');
            q('[data-fs="0"]').click();
            eq('reset', label(), '100%');
            for (var i = 0; i < 5; i++) q('[data-fs="1"]').click();
            eq('max', label(), '130%'); eq('size max', size(), '20.8');
            """, css));
    }

    [Theory, MemberData(nameof(Screens))]
    public async Task R167_다른_도전에서_고른_비율로_열린다(string url, string[] css, string body)
    {
        if (!EdgePage.Available) return;
        Assert.Equal("OK", await Run(await Kid(), url, "90", $"document.body.insertAdjacentHTML('beforeend', '{body}');" + """
            eq('label', q('[data-fs="0"]').textContent, '90%');
            eq('size', parseFloat(getComputedStyle(q('#t')).fontSize).toFixed(1), '14.4');
            """, css));
    }

    /// <summary>브라우저가 없는 환경에서도 도는 시험: 다섯 화면 모두 버튼 세 개와 같은 스크립트 하나를 쓴다</summary>
    [Theory, MemberData(nameof(Screens))]
    public async Task R167_글자_크기_버튼과_스크립트는_어디서나_같다(string url, string[] css, string body)
    {
        _ = body;
        var c = await Kid();
        var html = await c.GetStringAsync(url);
        foreach (var v in new[] { "-1", "0", "1" }) Assert.Single(Regex.Matches(html, $"data-fs=\"{v}\""));
        Assert.Single(Regex.Matches(html, "<script[^>]*/js/font-size\\."));
        Assert.DoesNotContain("p365-fs", html);
        var all = string.Concat(await Task.WhenAll(css.Select(f => c.GetStringAsync("/css/" + f))));
        Assert.Matches("font-size: calc\\(16px \\* var\\(--fs", all);
        Assert.DoesNotContain("cb.fs", await c.GetStringAsync("/js/mission.js"));
    }

    /// <summary>본문마다 마지막에 이기는 규칙이 16px 인지(브라우저 없이)</summary>
    [Theory]
    [InlineData("mission-mint.css", "body:has(.mbody) .story {", "body:has(.mbody) .story.big {", "body:has(.mbody) .story.pray {", ".wvbox p {", "body:has(.mbody) .vlines p {",
        "body:has(.mbody) .rverse p {", "body:has(.mbody) .gls p {", "body:has(.mbody) .qbg, body:has(.mbody) .qq {", "body:has(.mbody) .qopt .t {", "body:has(.mbody) .qhint {")]
    [InlineData("read-mint.css", ".brd.rm .vr .vt {")]
    [InlineData("reading-home.css", ".rv .rt {")]
    [InlineData("copy-home.css", ".cw-verse {")]
    [InlineData("prayer365.css", ".p365-body {", ".p365-amen {")]
    public async Task R167_본문_규칙은_모두_16px이다(string file, params string[] rules)
    {
        var lines = (await _app.CreateClient().GetStringAsync("/css/" + file)).Split('\n');
        foreach (var rule in rules)
        {
            var hit = lines.Where(l => l.StartsWith(rule, StringComparison.Ordinal)).ToList();
            Assert.True(hit.Count > 0, rule);
            Assert.All(hit, l => Assert.Contains("font-size: calc(16px * var(--fs", l));
        }
    }

    [Fact]
    public async Task R218_통독_화면_글자는_85가_기본이고_미션에는_쓰지_않는다()
    {
        var c = await Kid();
        Assert.Contains("--rs: .85", await c.GetStringAsync("/css/reading.css"));
        Assert.Contains("max(11px, calc(12px * var(--rs, 1)))", await c.GetStringAsync("/css/site.css"));   // 11px 아래로는 줄지 않는다
        Assert.Contains("/css/reading.", await c.GetStringAsync(ReadUrl));
        Assert.DoesNotContain("/css/reading.", await c.GetStringAsync("/jamsil-kids/word"));
    }
}
