using System.Text.Json;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;

namespace ChallengeBible.Tests.Web;

/// <summary>영상 구간 편집의 상태 이름표 · 달력(R-426, ADR 0190).</summary>
public partial class WordClipStateTests(WebApplicationFactory<Program> app) : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly string _db = InMemoryDb.NewName();

    private static ClipChapter Ch(int? s, int? e, bool needS, bool needE, string? video = "aaaaaaaaaaa") => new(1, video, 100, s, e, "", needS, needE);

    [Theory]
    [InlineData(null, 50, false, true, "설정됨")]
    [InlineData(50, null, true, false, "설정됨")]
    [InlineData(null, null, false, false, "장 전체")]
    [InlineData(5, null, false, false, "설정됨")]
    [InlineData(50, null, true, true, "끝 시각 없음")]
    [InlineData(null, 50, true, true, "시작 시각 없음")]
    [InlineData(null, null, true, true, "아직")]
    [InlineData(0, null, true, false, "아직")]
    public void R426_필요한_시각으로_상태를_정한다(int? s, int? e, bool needS, bool needE, string text) =>
        Assert.Equal(text, ClipState.Of([Ch(s, e, needS, needE)]).Text);

    [Fact]
    public void R426_장을_걸치면_모든_장을_함께_보고_영상_없는_장이_먼저다()
    {
        Assert.Equal("끝 시각 없음", ClipState.Of([Ch(50, null, true, false), Ch(null, null, false, true)]).Text);
        Assert.Equal("설정됨", ClipState.Of([Ch(50, null, true, false), Ch(null, 40, false, true)]).Text);
        Assert.Equal("시각 빠짐", ClipState.Of([Ch(null, 50, true, false), Ch(null, null, false, true)]).Text);
        Assert.Equal("영상 없음", ClipState.Of([Ch(50, null, true, false), Ch(null, 40, false, true, video: null)]).Text);
    }

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private const string Url = "/platform/content/word/clips";

    private async Task<HttpClient> Operator()
    {
        var web = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
        }));
        var a = InMemoryDb.SeedAccount(_db, "op@example.com", "운영자");
        using (var raw = InMemoryDb.Raw(_db))
        {
            var u = raw.Users.Single(x => x.Id == a.Id);
            u.PasswordHash = new PasswordHasher<AppUser>().HashPassword(u, "1234");
            foreach (var (ch, n) in new (short, short)[] { (1, 31), (2, 25), (3, 24), (4, 26), (5, 32) })
            {
                raw.BibleChapters.Add(new BibleChapter { BookId = 1, Chapter = ch, VerseCount = n });
                if (ch != 5) raw.ChapterMedia.Add(new ChapterMedia { BookId = 1, Chapter = ch, Kind = ChapterMediaKind.Listen, YoutubeVideoId = "aaaaaaaaaa" + ch, DurationSec = 280, UpdatedUtc = DateTime.UtcNow });
            }
            foreach (var (d, sc, sv, ec, ev) in new (int, short, short, short, short)[] { (1, 1, 1, 1, 13), (2, 1, 14, 1, 31), (3, 2, 1, 2, 25), (4, 3, 8, 3, 15), (5, 4, 1, 4, 10), (6, 5, 1, 5, 5), (7, 3, 16, 4, 7) })
                raw.DailyWords.Add(new DailyWord { ExposeDate = new DateOnly(2027, 1, d), Status = ContentStatus.Published, Title = "제목", Summary = "이야기", BookId = 1, StartChapter = sc, StartVerse = sv, EndChapter = ec, EndVerse = ev });
            raw.DailyWordClips.AddRange(
                new DailyWordClip { WordDate = new(2027, 1, 1), Chapter = 1, EndSec = 112 }, new DailyWordClip { WordDate = new(2027, 1, 2), Chapter = 1, StartSec = 112 },
                new DailyWordClip { WordDate = new(2027, 1, 4), Chapter = 3, StartSec = 66 });
            raw.SaveChanges();
        }
        InMemoryDb.AddRole(_db, a.Id, IdentityRoles.SuperAdmin);
        var c = web.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        await c.PostAsync("/account/login", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = TokenRx().Match(await c.GetStringAsync("/account/login")).Groups[1].Value, ["Email"] = "op@example.com", ["Password"] = "1234",
        }));

        return c;
    }

    [Fact]
    public async Task R426_화면에_이름표와_달력이_나오고_저장하면_새_상태를_돌려준다()
    {
        var c = await Operator();
        var html = await c.GetStringAsync(Url + "?month=2027-01");
        if (Environment.GetEnvironmentVariable("CB_CLIPS_HTML") is { Length: > 0 } path) await File.WriteAllTextAsync(path, html);
        foreach (var (d, key, text) in new[] { (1, "ok", "설정됨"), (2, "ok", "설정됨"), (3, "all", "장 전체"), (4, "part", "끝 시각 없음"), (5, "no", "아직"), (6, "nov", "영상 없음"), (7, "no", "아직") })
        {
            Assert.Contains($"href=\"#d-2027-01-0{d}\" data-cal=\"2027-01-0{d}\" data-st=\"{key}\" aria-label=\"{d}일 {text}\"", html);
            Assert.Contains($"id=\"d-2027-01-0{d}\" data-st=\"{key}\"", html);
        }
        Assert.Contains("<span class=\"wc-c none\">8</span>", html);   // 말씀이 없는 날은 누를 수 없다

        async Task<string> Save(string which, int sec)
        {
            var res = await c.PostAsync(Url + "?handler=Save", new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["__RequestVerificationToken"] = TokenRx().Match(html).Groups[1].Value, ["date"] = "2027-01-04", ["chapter"] = "3", ["which"] = which, ["sec"] = sec.ToString(),
            }));
            return JsonDocument.Parse(await res.Content.ReadAsStringAsync()).RootElement.GetProperty("text").GetString()!;
        }
        Assert.Equal("설정됨", await Save("e", 150));
        Assert.Equal("끝 시각 없음", await Save("s", 200));   // 시작이 끝을 넘으면 끝이 지워진다
    }

    [Fact]
    public async Task R402_구간입력은_메뉴로_들어가고_말씀_입력에서_보던_달을_연다()
    {
        var c = await Operator();
        var check = await c.GetStringAsync("/platform/content/word/check?month=2027-01");
        Assert.DoesNotContain("영상 구간 편집", check);                                    // 버튼은 없애고 메뉴로
        Assert.Contains("class=\"btn p wk-month\" href=\"/platform/content/word/month?month=2027-01\"", check);
        Assert.Contains("href=\"" + Url + "\"", check);                                    // ☰ 구간입력

        var html = await c.GetStringAsync(Url);   // 달 없이 열면 말씀 입력에서 보던 달
        Assert.Contains("name=\"month\" value=\"2027-01\"", html);
        Assert.Contains("href=\"?month=2027-02\" aria-label=\"다음 달\"", html);
    }

    [Fact]
    public async Task R427_재생하다가_끝_시각이_되면_한_번_멈추고_다시_재생하면_이어진다()
    {
        if (!EdgePage.Available) return;
        var c = await Operator();
        var page = EdgePage.Inline(await c.GetStringAsync(Url + "?month=2027-01"), "word-clips.js", """
            var t = 0, state = 1, pauses = 0, out = [];
            window.YT = { PlayerState: { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3 }, Player: function (el, o) {
                var me = this; t = o.playerVars.start;
                me.getCurrentTime = function () { return t; }; me.getPlayerState = function () { return state; };
                me.pauseVideo = function () { state = 2; pauses++; };
                me.loadVideoById = function (v) { setTimeout(function () { t = v.startSeconds; state = 1; }, 400); };   // 다시 부른 직후에는 옛 시각이 남아 있다
                setTimeout(function () { o.events.onReady({ target: me }); }, 0);
            } };
            window.fetch = (function (real) { return function (u, o) { return String(u).indexOf('handler=Save') < 0 ? real(u, o) : Promise.resolve({ ok: true, json: function () { return Promise.resolve({ state: 'ok', text: '설정됨' }); } }); }; })(window.fetch);
            var wait = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
            var eq = function (n, a, b) { if (a !== b) out.push(n + ': ' + a + ' != ' + b); };
            var to = async function (x) { t = x; await wait(400); };
            var play = function (d) { document.querySelector('[data-date="' + d + '"] .wc-play').click(); };
            (async function () {
                play('2027-01-01'); await wait(500);
                await to(111.5); eq('끝 앞', pauses, 0);
                await to(112.1); eq('끝에서 멈춤', pauses, 1); eq('지금 시각', document.getElementById('wcNow').textContent, '1:52');
                state = 1; await to(113); await to(115); eq('다시 재생하면 이어짐', pauses, 1);
                await to(111); await to(112); eq('앞으로 되돌리면 다시 멈춤', pauses, 2);
                state = 1; await to(111); state = 3; await to(112.2); state = 1; await to(112.4); eq('불러오는 사이 지나도 멈춤', pauses, 3);
                state = 1; await to(50); await to(130); eq('막대로 건너뛰면 두기', pauses, 3);
                document.querySelector('[data-set="e"]').click(); await wait(400); eq('끝을 새로 정한 순간은 두기', pauses, 3);
                await to(129); await to(130.1); eq('새 끝에서 멈춤', pauses, 4);
                document.querySelector('[data-set="close"]').click(); pauses = 0; t = 129;
                play('2027-01-02'); await wait(900); await to(200); await to(201); eq('끝을 안 정한 날은 그대로', pauses, 0);
            })().catch(function (e) { out.push(String(e)); }).then(function () { fetch('/result', { method: 'POST', body: out.length ? out.join(' | ') : 'OK' }); });
            """);
        Assert.Equal("OK", await EdgePage.RunAsync(page));
    }
}
