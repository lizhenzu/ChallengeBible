using System.Net;
using System.Text.Json;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;

namespace ChallengeBible.Tests.Web;

/// <summary>절별 시간표(R-428, ADR 0191): 넣기 · 빈 날 채우기 · 고친 시각 옮기기 · 보기.</summary>
public partial class VerseTimeTests(WebApplicationFactory<Program> app) : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly string _db = InMemoryDb.NewName();
    private const string Clips = "/platform/content/word/clips", Times = "/platform/content/word/times";
    private const string V1 = "aaaaaaaaaa1", V2 = "aaaaaaaaaa2";

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    /// <summary>1장 6절 · 2장 5절 · 3장(시간표 없음). 1월 1일 ~ 7일의 말씀.</summary>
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
            foreach (var (ch, n) in new (short, short)[] { (1, 6), (2, 5), (3, 9) })
            {
                raw.BibleChapters.Add(new BibleChapter { BookId = 40, Chapter = ch, VerseCount = n });
                raw.ChapterMedia.Add(new ChapterMedia { BookId = 40, Chapter = ch, Kind = ChapterMediaKind.Listen, YoutubeVideoId = "aaaaaaaaaa" + ch, DurationSec = 90, UpdatedUtc = DateTime.UtcNow });
            }
            raw.BibleVerses.Add(new BibleVerse { TranslationId = 1, BookId = 40, Chapter = 1, Verse = 4, Text = "넷째 절 본문" });
            foreach (var (d, sc, sv, ec, ev) in new (int, short, short, short, short)[] { (1, 1, 1, 1, 3), (2, 1, 4, 1, 6), (3, 1, 5, 2, 2), (4, 3, 1, 3, 4), (5, 1, 2, 1, 3), (6, 2, 1, 2, 5), (7, 2, 5, 3, 1) })
                raw.DailyWords.Add(new DailyWord { ExposeDate = new DateOnly(2027, 1, d), Status = ContentStatus.Published, Title = "제목", Summary = "이야기", BookId = 40, StartChapter = sc, StartVerse = sv, EndChapter = ec, EndVerse = ev });
            raw.DailyWordClips.Add(new DailyWordClip { WordDate = new(2027, 1, 5), Chapter = 1, StartSec = 17 });   // 이미 손으로 정한 날
            raw.SaveChanges();
        }
        InMemoryDb.AddRole(_db, a.Id, IdentityRoles.SuperAdmin);
        var c = web.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        await Post(c, "/account/login", "/account/login", ("Email", "op@example.com"), ("Password", "1234"));
        return c;
    }

    private static async Task<HttpResponseMessage> Post(HttpClient c, string from, string url, params (string K, string V)[] f) =>
        await c.PostAsync(url, new FormUrlEncodedContent(f.Append(("__RequestVerificationToken", TokenRx().Match(await c.GetStringAsync(from)).Groups[1].Value)).ToDictionary(x => x.Item1, x => x.Item2)));

    private static Task<HttpResponseMessage> Put(HttpClient c, int chapter, string video, params (int S, int? E)[] verses) =>
        Post(c, Times, Times + "?handler=Put", ("json", JsonSerializer.Serialize(new { book = 40, chapter, video, verses = verses.Select((x, i) => new { v = i + 1, s = x.S, e = x.E }) })));

    private static readonly (int, int?)[] One = [(5, null), (15, 15), (25, 25), (40, 36), (50, 50), (60, 60)], Two = [(7, null), (17, 17), (30, 27), (40, 40), (50, 50)];

    private async Task Tables(HttpClient c)
    {
        Assert.Equal(HttpStatusCode.OK, (await Put(c, 1, V1, One)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Put(c, 2, V2, Two)).StatusCode);
    }

    private string Saved(int day)
    {
        using var raw = InMemoryDb.Raw(_db);
        return string.Join(" / ", raw.DailyWordClips.Where(x => x.WordDate == new DateOnly(2027, 1, day)).OrderBy(x => x.Seq).AsEnumerable().Select(x => $"{x.Chapter}장 {x.StartSec}~{x.EndSec}"));
    }

    private static async Task<HttpResponseMessage> Fill(HttpClient c) => await Post(c, Clips + "?month=2027-01", Clips + "?handler=Fill&month=2027-01");

    [Fact]
    public async Task R428_빈_날만_시간표로_채우고_정한_날과_시간표_없는_날은_그대로_둔다()
    {
        var c = await Operator();
        var before = await c.GetStringAsync(Clips + "?month=2027-01");
        Assert.Contains("시간표가 없는 5일이 비어 있어요.", before);
        Assert.DoesNotContain("빈 날 채우기", before);

        await Tables(c);
        Assert.Contains("빈 날 채우기 (4일)", await c.GetStringAsync(Clips + "?month=2027-01"));
        Assert.Equal(HttpStatusCode.Redirect, (await Fill(c)).StatusCode);

        Assert.Equal("1장 5~36", Saved(1));            // 앞 절 끝(음악 앞)에서 멈춘다
        Assert.Equal("1장 40~", Saved(2));             // 장 끝까지는 끝을 비운다
        Assert.Equal("1장 50~ / 2장 7~27", Saved(3));  // 장을 걸치는 날
        Assert.Equal("", Saved(4));                    // 시간표 없는 장
        Assert.Equal("1장 17~", Saved(5));             // 손으로 정한 날
        Assert.Equal("2장 7~", Saved(6));              // 장 전체(제목 읽는 앞부분만 뺀다)
        Assert.Equal("", Saved(7));                    // 한 장이라도 없으면 그대로

        var html = await c.GetStringAsync(Clips + "?month=2027-01");
        Assert.Contains("4일을 채웠어요.", html);
        Assert.Equal(4, Regex.Matches(html, "절별 시간표에서 채움").Count);
        Assert.Equal(2, Regex.Matches(html, ">3장은 시간표가 아직 없어요<").Count);
        await Fill(c);
        Assert.Contains("채울 날이 없어요.", await c.GetStringAsync(Clips + "?month=2027-01"));
    }

    [Fact]
    public async Task R428_장의_영상이_바뀌면_예전_영상의_시간은_쓰지_않는다()
    {
        var c = await Operator();
        await Tables(c);
        using (var raw = InMemoryDb.Raw(_db)) { raw.ChapterMedia.Single(m => m.Chapter == 1).YoutubeVideoId = "bbbbbbbbbbb"; raw.SaveChanges(); }
        await Fill(c);
        Assert.Equal(("", "", "2장 7~"), (Saved(1), Saved(3), Saved(6)));
        Assert.Contains("aria-label=\"1장 아직\"", await c.GetStringAsync(Times + "?book=40"));
    }

    [Fact]
    public async Task R428_모든_절이_차례대로_있고_그_장의_영상일_때만_받는다()
    {
        var c = await Operator();
        Assert.Equal(HttpStatusCode.BadRequest, (await Put(c, 1, V1, One[..5])).StatusCode);                                      // 6절 빠짐
        Assert.Equal(HttpStatusCode.BadRequest, (await Put(c, 1, V2, One)).StatusCode);                                           // 다른 장의 영상
        Assert.Equal(HttpStatusCode.BadRequest, (await Put(c, 9, V1, One)).StatusCode);                                           // 없는 장
        Assert.Equal(HttpStatusCode.BadRequest, (await Put(c, 1, V1, [(5, null), (15, 15), (12, 12), (40, 36), (50, 50), (60, 60)])).StatusCode);   // 거꾸로
        Assert.Equal(HttpStatusCode.BadRequest, (await Put(c, 1, V1, [(5, null), (15, 20), (25, 25), (40, 36), (50, 50), (60, 60)])).StatusCode);   // 앞 절 끝이 시작보다 뒤
        Assert.Equal(HttpStatusCode.BadRequest, (await Put(c, 1, V1, [.. One[..5], (95, 95)])).StatusCode);                        // 영상(90초)보다 뒤
        Assert.Equal(HttpStatusCode.BadRequest, (await Post(c, Times, Times + "?handler=Put", ("json", "{"))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await c.PostAsync(Times + "?handler=Put", new FormUrlEncodedContent([new("json", "{}")]))).StatusCode);   // 토큰 없음
        using (var raw = InMemoryDb.Raw(_db)) Assert.Empty(raw.VerseTimes);
        await Tables(c);
        await Put(c, 1, V1, [(6, null), .. One[1..]]);   // 다시 넣으면 바뀐다
        using (var raw = InMemoryDb.Raw(_db)) Assert.Equal((11, 6), (raw.VerseTimes.Count(), raw.VerseTimes.Single(t => t.Chapter == 1 && t.Verse == 1).StartSec));
    }

    [Fact]
    public async Task R428_손으로_고친_시각은_앞뒤_절_사이면_시간표에도_옮긴다()
    {
        var c = await Operator();
        await Tables(c);
        await Fill(c);
        async Task<JsonElement> Save(int day, string which, string sec) =>
            JsonDocument.Parse(await (await Post(c, Clips + "?month=2027-01", Clips + "?handler=Save", ("date", $"2027-01-0{day}"), ("chapter", "1"), ("which", which), ("sec", sec))).Content.ReadAsStringAsync()).RootElement;
        VerseTime Four() { using var raw = InMemoryDb.Raw(_db); return raw.VerseTimes.Single(t => t.Chapter == 1 && t.Verse == 4); }

        Assert.Equal("절별 시간표에서 채움", (await Save(1, "e", "37")).GetProperty("src").GetString());
        await Save(2, "s", "41");
        Assert.Equal((41, 37), (Four().StartSec, Four().PrevEndSec!.Value));
        Assert.Equal("", (await Save(2, "s", "80")).GetProperty("src").GetString());   // 5절보다 뒤 = 잘못 누른 값
        await Save(1, "e", "20");                                                      // 3절보다 앞
        await Save(2, "s", "");                                                        // 처음으로
        Assert.Equal((41, 37), (Four().StartSec, Four().PrevEndSec!.Value));
        await Save(2, "s", "30");                                                      // 앞으로 당기면 앞 절 끝도 따라온다
        Assert.Equal((30, 30), (Four().StartSec, Four().PrevEndSec!.Value));
    }

    [Fact]
    public async Task R428_화면에_안_보이는_줄에_시각이_있어도_바꾸지_않고_따로_정한_영상은_남긴다()
    {
        var c = await Operator();
        await Tables(c);
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.DailyWordClips.Add(new DailyWordClip { WordDate = new(2027, 1, 1), Chapter = 2, StartSec = 33 });                                    // 말씀 범위를 바꾸기 전의 장
            raw.DailyWordClips.AddRange(new DailyWordClip { WordDate = new(2027, 1, 2), Chapter = 1 }, new DailyWordClip { WordDate = new(2027, 1, 2), Seq = 1, Chapter = 1, EndSec = 70 });   // 같은 장 두 줄
            raw.DailyWordClips.Add(new DailyWordClip { WordDate = new(2027, 1, 6), Chapter = 2, YoutubeVideoId = V2 });                              // 영상만 따로 정한 날
            raw.SaveChanges();
        }
        await Fill(c);
        Assert.Equal(("2장 33~", "1장 ~ / 1장 ~70", "2장 7~"), (Saved(1), Saved(2), Saved(6)));
        using (var raw = InMemoryDb.Raw(_db)) Assert.Equal(V2, raw.DailyWordClips.Single(x => x.WordDate == new DateOnly(2027, 1, 6)).YoutubeVideoId);
    }

    [Fact]
    public async Task R428_시간표_화면은_장마다_있는지와_절의_시각을_보인다()
    {
        var c = await Operator();
        Assert.Contains("이 책은 시간표가 아직 없어요.", await c.GetStringAsync(Times));
        await Tables(c);
        var html = await c.GetStringAsync(Times);
        Assert.Contains("3장 중 2장 있음", html);
        Assert.Contains("aria-label=\"2장 시간표 있음\"", html);
        Assert.Contains("data-s=\"25\" data-e=\"36\"", html);   // 3절은 4절 앞의 음악 전에 멈춘다
        Assert.Contains("넷째 절 본문", html);
        Assert.Contains("이 장은 시간표가 아직 없어요.", await c.GetStringAsync(Times + "?book=40&ch=3"));
    }

    private static Task<HttpResponseMessage> Start(HttpClient c, int chapter, string video, int verse, int sec) =>
        Post(c, Times, Times + "?handler=Start", ("book", "40"), ("chapter", $"{chapter}"), ("video", video), ("verse", $"{verse}"), ("sec", $"{sec}"));

    private (int S, int? E) Row(int chapter, int verse)
    {
        using var raw = InMemoryDb.Raw(_db);
        var t = raw.VerseTimes.Single(x => x.Chapter == chapter && x.Verse == verse);
        return (t.StartSec, t.PrevEndSec);
    }

    [Fact]
    public async Task R428_시간표_화면에서_한_절의_시작을_고치고_채운_날은_그대로다()
    {
        var c = await Operator();
        await Tables(c);
        await Fill(c);
        var filled = Saved(1);

        Assert.Equal(HttpStatusCode.OK, (await Start(c, 1, V1, 2, 17)).StatusCode);   // 붙어 있던 앞 절 끝은 함께
        Assert.Equal((17, 17), Row(1, 2));
        Assert.Equal(HttpStatusCode.OK, (await Start(c, 1, V1, 4, 42)).StatusCode);   // 음악 앞의 앞 절 끝은 그대로
        Assert.Equal((42, 36), Row(1, 4));
        Assert.Equal(HttpStatusCode.OK, (await Start(c, 1, V1, 4, 30)).StatusCode);   // 앞 절 끝보다 앞이면 당긴다
        Assert.Equal((30, 30), Row(1, 4));
        Assert.Equal(HttpStatusCode.BadRequest, (await Start(c, 1, V1, 3, 31)).StatusCode);   // 3절이 끝나는 초보다 뒤
        Assert.Equal(HttpStatusCode.OK, (await Start(c, 1, V1, 1, 3)).StatusCode);
        Assert.Equal((3, (int?)null), Row(1, 1));
        Assert.Equal(filled, Saved(1));

        Assert.Equal(HttpStatusCode.BadRequest, (await Start(c, 1, V1, 2, 2)).StatusCode);    // 앞 절 시작보다 앞
        Assert.Equal(HttpStatusCode.BadRequest, (await Start(c, 1, V1, 2, 26)).StatusCode);   // 다음 절 시작보다 뒤
        Assert.Equal(HttpStatusCode.BadRequest, (await Start(c, 1, V1, 6, 90)).StatusCode);   // 영상 길이
        Assert.Equal(HttpStatusCode.BadRequest, (await Start(c, 1, V2, 2, 18)).StatusCode);   // 다른 영상
        Assert.Equal(HttpStatusCode.BadRequest, (await Start(c, 1, V1, 9, 70)).StatusCode);   // 없는 절
        Assert.Equal((17, 17), Row(1, 2));
        Assert.Equal(HttpStatusCode.BadRequest, (await c.PostAsync(Times + "?handler=Start", new FormUrlEncodedContent([new("sec", "1")]))).StatusCode);
    }

    [Fact]
    public async Task R428_말씀이_없어도_메뉴에서_들어와_범위를_고른다()
    {
        var c = await Operator();
        await Tables(c);
        using (var raw = InMemoryDb.Raw(_db)) { raw.DailyWords.RemoveRange(raw.DailyWords); raw.SaveChanges(); }
        var html = await c.GetStringAsync(Times);
        Assert.Contains("말씀을 입력하지 않아도 듣고 고칠 수 있어요.", html);
        Assert.Contains("범위 골라 듣기", html);
        Assert.Contains("\"1\":{\"yt\":\"aaaaaaaaaa1\",\"len\":90,\"v\":[[5,null],[15,15]", html);
        Assert.Contains("지금을 이 절 시작으로", html);
        Assert.Matches(@"/js/word-times(\.\w+)?\.js", html);   // 게시 때 파일 이름에 지문이 붙는다
        Assert.Matches("href=\"/platform/content/word/times\"[^>]*aria-current", html);
        Assert.DoesNotMatch("href=\"/platform/content/word/check\"[^>]*aria-current", html);
    }

}
