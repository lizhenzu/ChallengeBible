using System.Net;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>한 해 입력 현황(R-400, ADR 0166). 자료는 확정 시안의 예시와 같다: 오늘 2026-12-24.</summary>
public partial class InputStatusTests : IClassFixture<WebApplicationFactory<Program>>
{
    private const string Base = "/platform/input-status";
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();

    public InputStatusTests(WebApplicationFactory<Program> app) => _app = app.WithWebHostBuilder(b => b.ConfigureTestServices(s =>
    {
        s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
        s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
        s.RemoveAll<TimeProvider>();
        s.AddSingleton<TimeProvider>(FixedTime.SeoulMorning(2026, 12, 24));
    }));

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private async Task<HttpClient> Login(bool platformAdmin = true)
    {
        var c = _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        async Task<string> Token(string url) => TokenRx().Match(await c.GetStringAsync(url)).Groups[1].Value;
        await c.PostAsync("/account/signup", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = await Token("/account/signup"),
            ["DisplayName"] = "운영자", ["Email"] = "operator@example.com", ["Password"] = "1234", ["PasswordConfirm"] = "1234",
        }));
        if (platformAdmin) { using var raw = InMemoryDb.Raw(_db); InMemoryDb.AddRole(_db, raw.Users.Single(a => a.Email == "operator@example.com").Id, IdentityRoles.SuperAdmin); raw.SaveChanges(); }
        await c.PostAsync("/account/login", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = await Token("/account/login"), ["Email"] = "operator@example.com", ["Password"] = "1234",
        }));
        return c;
    }

    private static DateOnly D(int m, int d) => new(2026, m, d);

    /// <summary>시안의 예시: 말씀 3/9 · 3/17 · 8/21 빠짐, 12/30 ~ 31 없음 · 퀴즈 2/20 · 9/3 빠짐, 5/11 ~ 13 · 12/27 ~ 31 없음, 12/26 초안 · 암송 31주 초안, 52주 없음 · 기도 28일 초안, 30 ~ 31일 없음.</summary>
    private void SeedMockup()
    {
        using var raw = InMemoryDb.Raw(_db);
        raw.BibleChapters.Add(new BibleChapter { BookId = 43, Chapter = 3, VerseCount = 36 });
        raw.ChapterMedia.Add(new ChapterMedia { BookId = 43, Chapter = 3, Kind = ChapterMediaKind.Listen, YoutubeVideoId = "aaaaaaaaaaa", UpdatedUtc = DateTime.UtcNow });
        foreach (var d in InputYear.Days(2026))
        {
            if (d < D(12, 30))
            {
                raw.DailyWords.Add(new DailyWord { ExposeDate = d, Status = ContentStatus.Published, Title = "제목", Summary = d == D(3, 9) || d == D(3, 17) ? " " : "이야기", BookId = 43, StartChapter = 3, StartVerse = 1, EndChapter = 3, EndVerse = 16 });
                if (d != D(8, 21)) raw.DailyWordClips.Add(new DailyWordClip { WordDate = d, Seq = 0, Chapter = 3, StartSec = 1, EndSec = 60 });
            }
            if (d < D(12, 27) && !(d >= D(5, 11) && d <= D(5, 13)))
            {
                var q = new DailyQuiz { ExposeDate = d, Status = d == D(12, 26) ? ContentStatus.Draft : ContentStatus.Published, Format = QuizFormat.Text, Background = d == D(2, 20) ? null : "배경", Question = "문제", Explanation = d == D(9, 3) ? null : "힌트" };
                q.AcceptedAnswers.Add(new DailyQuizAcceptedAnswer { NormalizedText = "답" });
                raw.DailyQuizzes.Add(q);
            }
        }
        for (byte w = 1; w <= 51; w++)
            raw.WeeklyVerses.Add(new WeeklyVerse { WeekNo = w, Status = w == 31 ? ContentStatus.Draft : ContentStatus.Published, Title = $"암송 {w}주", BookId = 43, StartChapter = 3, StartVerse = 16, EndChapter = 3, EndVerse = 16 });
        for (byte n = 1; n <= 29; n++)
            raw.DailyPrayers.Add(new DailyPrayer { DayNo = n, Status = n == 28 ? ContentStatus.Draft : ContentStatus.Published, TraitName = "온유", Paragraphs = "[\"기도\"]", BookId = 20, StartChapter = 3, StartVerse = 5, EndChapter = 3, EndVerse = 6 });
        raw.SaveChanges();
    }

    private static string Text(string html) => WebUtility.HtmlDecode(Regex.Replace(Regex.Replace(html[html.IndexOf("<main", StringComparison.Ordinal)..], "<[^>]+>", " "), "\\s+", " "));

    [Fact]
    public async Task R400_전체는_다섯_가지의_수와_오늘부터_아직_안_된_날을_보여_준다()
    {
        SeedMockup();
        var op = await Login();
        var html = await op.GetStringAsync(Base);
        var text = Text(html);
        Assert.Contains("말씀 98% 361 / 365일 남은 날 4일", text);   // 영상 구간만 빠진 8/21 은 말씀에서 세지 않는다
        Assert.Contains("영상 구간 99% 362 / 365일 남은 날 3일", text);
        Assert.Contains("퀴즈 96% 354 / 365일 남은 날 11일", text);
        Assert.Contains("암송 95% 350 / 365일 남은 날 15일", text);
        Assert.Contains("기도 91% 335 / 365일 남은 날 30일", text);
        Assert.Contains("오늘부터 아직 안 된 날 12월 26일 토 퀴즈 초안 12월 27일 일 퀴즈 · 암송 없음 12월 28일 월 퀴즈 · 암송 없음, 기도 초안", text);
        html = WebUtility.HtmlDecode(html);
        Assert.Contains("href=\"/platform/content/quiz/check?month=2026-12&date=2026-12-26\"", html);
        Assert.Contains("aria-label=\"3월 말씀: 빠진 곳 있음 2일\"", html);
        Assert.Contains("aria-label=\"1월 암송: 없음 3일\"", html);   // 1월 1 ~ 3일은 지난해 마지막 주 = 52주
        Assert.Equal(365 * 5, Regex.Matches(html, "<i class=\"[asrn]( t)?\" data-x=").Count);
        Assert.Contains("입력 현황", html[..html.IndexOf("<main", StringComparison.Ordinal)]);
    }

    [Fact]
    public async Task R400_종류별_화면은_개수와_달별_남은_수와_입력_화면_링크를_보여_준다()
    {
        SeedMockup();
        var op = await Login();
        var word = WebUtility.HtmlDecode(await op.GetStringAsync(Base + "/word"));
        Assert.Contains("365일 중 361일 완성 없음 2 빠진 곳 있음 2", Text(word));
        Assert.DoesNotContain("초안", Text(word));   // 말씀은 초안이 없다(ADR 0161)
        Assert.Contains("href=\"/platform/content/word/check?month=2026-03\" aria-label=\"3월: 빠진 곳 있음 2일\"", word);

        var quiz = WebUtility.HtmlDecode(await op.GetStringAsync(Base + "/quiz"));
        Assert.Contains("365일 중 354일 완성 없음 8 초안 1 빠진 곳 있음 2", Text(quiz));
        Assert.Contains("aria-label=\"12월: 초안 1일, 없음 5일\"", quiz);

        var recite = WebUtility.HtmlDecode(await op.GetStringAsync(Base + "/recite"));
        Assert.Contains("52주 중 50주 완성 없음 1 초안 1", Text(recite));
        Assert.Contains("1월 1주 남음 52주 1 ~ 3일 1주 4 ~ 10일", Text(recite));
        Assert.Contains("22주 31일", Text(recite));
        Assert.Contains("href=\"/platform/content/recite?month=2026-08\"", recite);

        var prayer = WebUtility.HtmlDecode(await op.GetStringAsync(Base + "/prayer"));
        Assert.Contains("31일 중 28일 완성 없음 2 초안 1", Text(prayer));
        Assert.Contains("href=\"/platform/content/prayer?no=31\" class=\"n\"", prayer);
        Assert.Contains("class=\"a t\">24<small>공개", prayer);
    }

    [Fact]
    public async Task R400_영상_구간은_말씀과_따로_세고_칸마다_말풍선_글을_둔다()
    {
        SeedMockup();
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.DailyWordClips.Single(c => c.WordDate == D(3, 10)).EndSec = null;                       // 끝 시각이 필요한 날인데 시작만
            var whole = raw.DailyWords.Single(w => w.ExposeDate == D(8, 21));
            whole.EndVerse = 36;                                                                         // 장 전체는 구간이 없어도 채움
            raw.SaveChanges();
        }
        var op = await Login();
        var clip = WebUtility.HtmlDecode(await op.GetStringAsync(Base + "/clip"));
        Assert.Contains("영상 구간 입력 현황", Text(clip));
        Assert.Contains("365일 중 362일 완성 없음 2 빠진 곳 있음 1", Text(clip));
        Assert.DoesNotContain("초안", Text(clip));
        Assert.Contains("href=\"/platform/content/word/clips?month=2026-03\" aria-label=\"3월: 빠진 곳 있음 1일\"", clip);

        var all = WebUtility.HtmlDecode(await op.GetStringAsync(Base));
        string Cell(string key, int m, int d) => Regex.Matches(Regex.Match(all, $"data-ym=\"2026-{m:00}\" data-k=\"{key}\".*?</div>", RegexOptions.Singleline).Value, "<i [^>]*>")[d - 1].Value;
        Assert.Matches("class=\"s\" data-x=\"끝 시각 없음\"", Cell("clip", 3, 10));
        Assert.Matches("class=\"a\" data-x=\"장 전체\"", Cell("clip", 8, 21));
        Assert.Matches("class=\"n\".* data-w=\"0\"", Cell("clip", 12, 30));
        Assert.Matches("class=\"s\" data-x=\"오늘 이야기 없음\"", Cell("word", 3, 9));
        Assert.Matches("class=\"s\" data-x=\"배경 없음\"", Cell("quiz", 2, 20));
        Assert.Matches("data-n=\"1\"", Cell("recite", 1, 4));
        Assert.Equal("/platform/content/word/clips?month=2026-03#d-2026-03-10", ChallengeBible.Web.Pages.Platform.InputStatusModel.DayLink(InputKind.Clip, D(3, 10)));
    }

    [Fact]
    public async Task R400_해를_바꿔_보고_부서_것과_예전_개정은_세지_않는다()
    {
        var kids = InMemoryDb.SeedTenant(_db, "jamsil-kids", "JSKIDS");
        ContentSeed.Word(_db, new DateOnly(2028, 2, 29), kids.Id);
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.DailyWords.Add(new DailyWord { ExposeDate = new DateOnly(2028, 3, 1), IsCurrent = false, Status = ContentStatus.Archived, Title = "옛", Summary = "옛", BookId = 1, StartChapter = 1, StartVerse = 1, EndChapter = 1, EndVerse = 2 });
            raw.SaveChanges();
        }
        var op = await Login();
        Assert.Contains("366일 중 0일 완성 없음 366", Text(await op.GetStringAsync(Base + "/word?year=2028")));   // 윤년
        Assert.Contains("53주 중 0주 완성", Text(await op.GetStringAsync(Base + "/recite?year=2028")));
        Assert.Contains("아직 안 된 날 1월 1일 토", Text(await op.GetStringAsync(Base + "?year=2028")));
        Assert.DoesNotContain("아직 안 된 날", Text(await op.GetStringAsync(Base + "?year=2025")));   // 지난 해
        Assert.Contains("2026년", Text(await op.GetStringAsync(Base + "?year=1")));
        foreach (var y in new[] { 2000, 2100 })
            foreach (var k in new[] { "", "/word", "/clip", "/quiz", "/recite", "/prayer" })
                Assert.Equal(HttpStatusCode.OK, (await op.GetAsync($"{Base}{k}?year={y}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await op.GetAsync(Base + "/none")).StatusCode);
    }

    [Fact]
    public async Task R400_플랫폼_관리자만_본다()
    {
        var c = await Login(platformAdmin: false);
        foreach (var k in new[] { "", "/word", "/prayer" }) Assert.NotEqual(HttpStatusCode.OK, (await c.GetAsync(Base + k)).StatusCode);
    }

    [Fact]
    public void R400_모두_채우면_남은_날이_없고_하나라도_남으면_100퍼센트가_아니다()
    {
        Assert.Equal(99, InputCount.Of(Enumerable.Repeat(InputState.Full, 364).Append(InputState.Draft)).Percent);
        var full = InputYear.Kinds.ToDictionary(k => k, _ => InputYear.Days(2026).ToDictionary(d => d, _ => InputState.Full));
        Assert.Empty(InputYear.Todo(full, D(1, 1), 3));
        Assert.Equal(1, InputYear.WeekNo(D(1, 4)));
        Assert.Equal(52, InputYear.WeekNo(D(1, 3)));
    }

    /// <summary>시안과 견줄 화면 HTML 저장(CB_SCREENS_DIR 이 있을 때만).</summary>
    [Fact]
    public async Task 화면을_저장한다()
    {
        if (Environment.GetEnvironmentVariable("CB_SCREENS_DIR") is not { Length: > 0 } dir) return;
        SeedMockup();
        var op = await Login();
        foreach (var k in new[] { "", "/word", "/clip", "/quiz", "/recite", "/prayer" })
            await File.WriteAllTextAsync(Path.Combine(dir, "iv-" + (k == "" ? "all" : k[1..]) + ".html"), await op.GetStringAsync(Base + k));
    }
}
