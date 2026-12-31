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

    [Fact]
    public async Task R426_화면에_이름표와_달력이_나오고_저장하면_새_상태를_돌려준다()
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

        const string url = "/platform/content/word/clips";
        var html = await c.GetStringAsync(url + "?month=2027-01");
        if (Environment.GetEnvironmentVariable("CB_CLIPS_HTML") is { Length: > 0 } path) await File.WriteAllTextAsync(path, html);
        foreach (var (d, key, text) in new[] { (1, "ok", "설정됨"), (2, "ok", "설정됨"), (3, "all", "장 전체"), (4, "part", "끝 시각 없음"), (5, "no", "아직"), (6, "nov", "영상 없음"), (7, "no", "아직") })
        {
            Assert.Contains($"href=\"#d-2027-01-0{d}\" data-cal=\"2027-01-0{d}\" data-st=\"{key}\" aria-label=\"{d}일 {text}\"", html);
            Assert.Contains($"id=\"d-2027-01-0{d}\" data-st=\"{key}\"", html);
        }
        Assert.Contains("<span class=\"wc-c none\">8</span>", html);   // 말씀이 없는 날은 누를 수 없다

        async Task<string> Save(string which, int sec)
        {
            var res = await c.PostAsync(url + "?handler=Save", new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["__RequestVerificationToken"] = TokenRx().Match(html).Groups[1].Value, ["date"] = "2027-01-04", ["chapter"] = "3", ["which"] = which, ["sec"] = sec.ToString(),
            }));
            return JsonDocument.Parse(await res.Content.ReadAsStringAsync()).RootElement.GetProperty("text").GetString()!;
        }
        Assert.Equal("설정됨", await Save("e", 150));
        Assert.Equal("끝 시각 없음", await Save("s", 200));   // 시작이 끝을 넘으면 끝이 지워진다
    }
}
