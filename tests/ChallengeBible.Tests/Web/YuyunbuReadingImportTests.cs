using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Api;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>
/// 유년부 통독 실적 반영(R-404, ADR 0169): `POST /api/platform/import/yuyunbu/reading`. 보낸 사람의 통독 기록을 유년부 것으로 바꿔 넣고,
/// 옮겨 온 완독에는 선물이 없고, 완전 초기화에서 「성경통독」을 지우면 옮겨 온 계정의 통독 실적이 계정을 남겨도 지워진다.
/// </summary>
public class YuyunbuReadingImportTests : IClassFixture<WebApplicationFactory<Program>>
{
    private const string Key = "test-key-0123456789-0123456789-0123456789";
    private const string Url = "/api/platform/import/yuyunbu/reading";
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();
    private readonly FixedTime _time = FixedTime.SeoulMorning();   // 2027-01-05(서울)
    private readonly Tenant _kids;
    private readonly string _op, _kid, _direct;

    public YuyunbuReadingImportTests(WebApplicationFactory<Program> app)
    {
        _kids = InMemoryDb.SeedTenant(_db, "jamsil-kids", "KIDS01");
        var op = InMemoryDb.SeedAccount(_db, "superadmin@example.com", "플랫폼관리자");
        InMemoryDb.AddRole(_db, op.Id, IdentityRoles.SuperAdmin);
        _op = op.UserName!;
        string Member(string email, string name) => InMemoryDb.SeedMembership(_db, _kids.Id, InMemoryDb.SeedAccount(_db, email, name).UserName!, MembershipStatus.Approved, Roles.Participant).UserName;
        _kid = Member("kid1@example.com", "권동석");
        _direct = Member("direct@example.com", "직접가입");
        using (var raw = InMemoryDb.Raw(_db))
        {
            var s = raw.UserSettings.SingleOrDefault(x => x.UserName == _kid);
            if (s is null) raw.UserSettings.Add(s = new UserSetting { UserName = _kid });
            s.ImportedFrom = YuyunbuImportService.Source;
            // 장마다 3절짜리 작은 성경(1,189장 모두)
            foreach (var b in BibleBooks.All())
                for (short c = 1; c <= b.ChapterCount; c++)
                    if (!raw.BibleChapters.Any(x => x.BookId == b.Id && x.Chapter == c)) raw.BibleChapters.Add(new BibleChapter { BookId = b.Id, Chapter = c, VerseCount = 3 });
                    else raw.BibleChapters.Single(x => x.BookId == b.Id && x.Chapter == c).VerseCount = 3;
            raw.SaveChanges();
        }
        _app = app.WithWebHostBuilder(b =>
        {
            b.UseSetting("ContentApi:Key", Key);
            b.UseSetting("ContentApi:ActorUserName", _op);
            b.ConfigureServices(s =>
            {
                s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
                s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
                s.RemoveAll<TimeProvider>();
                s.AddSingleton<TimeProvider>(_time);
            });
        });
    }

    private static DateTime D(int m, int d, int h = 0, int y = 2026) => new(y, m, d, h, 0, 0, DateTimeKind.Utc);
    private static object V(int b, int c, string v, DateTime at) => new { b, c, v, at };
    private static object Round(int no, DateTime started, DateTime? completed = null, object[]? verses = null, object[]? positions = null) =>
        new { no, startedAt = started, completedAt = completed, closedAt = (DateTime?)null, verses = verses ?? [], positions = positions ?? [] };

    private async Task<HttpResponseMessage> Post(object body, string? key = Key)
    {
        var m = new HttpRequestMessage(HttpMethod.Post, Url) { Content = JsonContent.Create(body) };
        if (key is not null) m.Headers.Add(ContentApi.KeyHeader, key);
        return await _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false }).SendAsync(m);
    }

    private async Task<JsonElement> Send(params object[] people)
    {
        var res = await Post(new { people });
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        return await res.Content.ReadFromJsonAsync<JsonElement>();
    }

    /// <summary>1독 끝냄(장 기록 없음) + 2회차: 창세기 1장 다 읽음, 2장은 1 · 2절만, 보던 곳 창 2:2.</summary>
    private object Kid() => new
    {
        userName = _kid,
        rounds = new[]
        {
            Round(1, D(3, 1), D(12, 28)),
            Round(2, D(12, 29), verses: [V(1, 1, "1-2", D(12, 29, 1)), V(1, 1, "3", D(12, 30, 1)), V(1, 2, "1-2,9", D(12, 31, 1)), V(99, 1, "1", D(12, 31))], positions: [new { b = 1, c = 2, v = 2, at = D(12, 31, 2) }]),
        },
    };

    [Fact]
    public async Task R404_키와_사람_수는_다른_입력_API_와_똑같이_막는다()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await Post(new { people = new[] { Kid() } }, key: "틀린 키")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Post(new { people = Array.Empty<object>() })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Post(new { people = Enumerable.Repeat(Kid(), YuyunbuReadingImportService.MaxBatch + 1) })).StatusCode);
    }

    [Fact]
    public async Task R404_몇_독과_어디까지를_유년부_것으로_바꿔_넣고_여러_번_보내도_같다()
    {
        using (var raw = InMemoryDb.Raw(_db))
        {
            // 챌린지에서 이미 읽은 것: 덮어쓴다(2026-12-25 사용자)
            raw.ReadingRounds.Add(new ReadingRound { UserName = _kid, RoundNo = 1, StartedAt = D(12, 1) });
            raw.ReadingVerses.Add(new ReadingVerse { UserName = _kid, RoundNo = 1, BookId = 40, Chapter = 1, Verse = 1, ReadAt = D(12, 1) });
            raw.ReadingBookmarks.Add(new ReadingBookmark { UserName = _kid, BookId = 40, Chapter = 1, Verse = 1, CreatedAt = D(12, 1) });
            raw.SaveChanges();
        }
        for (var i = 0; i < 2; i++)
        {
            var r = await Send(Kid());
            var row = r.GetProperty("done").EnumerateArray().Single();
            Assert.Equal((1, 2, 1, 5), (row.GetProperty("completed").GetInt32(), row.GetProperty("roundNo").GetInt32(), row.GetProperty("chapters").GetInt32(), row.GetProperty("verses").GetInt32()));
            using var raw = InMemoryDb.Raw(_db);
            Assert.Equal([1, 2], raw.ReadingRounds.Where(x => x.UserName == _kid).OrderBy(x => x.RoundNo).Select(x => x.RoundNo).ToArray());
            Assert.Equal(D(12, 28), raw.ReadingRounds.Single(x => x.RoundNo == 1).CompletedAt);
            Assert.False(raw.ReadingVerses.Any(x => x.BookId == 40 || x.BookId == 99 || x.Verse > 3));
            var ch = raw.ReadingChapterReads.Single();   // 창 1장만 다 읽음, 다 읽은 때 = 마지막 절
            Assert.Equal((2, (byte)1, (short)1, D(12, 30, 1)), (ch.RoundNo, ch.BookId, ch.Chapter, ch.ReadAt));
            Assert.Equal((short)2, raw.ReadingChapterProgresses.Single().LastViewedVerse);
            Assert.Equal(1, raw.ReadingBookmarks.Count());   // 북마크는 그대로
        }
        // 회차 기록 · 이어 읽기 화면이 보는 값
        var reading = As(_kid).GetRequiredService<ReadingService>();
        var sum = await reading.SummaryAsync();
        Assert.Equal((2, 1, 1), (sum.RoundNo, sum.CompletedRounds, sum.ReadChapters));
        Assert.Equal(((byte)1, (short)2, (short)2), (sum.Resume.BookId, sum.Resume.Chapter, sum.Resume.Verse));
        var first = (await reading.RoundsAsync()).Single(x => x.RoundNo == 1);
        Assert.NotNull(first.Days);
        Assert.Equal((RoundState.Completed, 1189), (first.State, first.Read));   // 장 기록이 없어도 완독은 1,189장
    }

    /// <summary>그 사람이 유년부 화면을 연 것과 같은 요청 문맥.</summary>
    private IServiceProvider As(string user)
    {
        var sp = _app.Services.CreateScope().ServiceProvider;
        using var raw = InMemoryDb.Raw(_db);
        var scope = sp.GetRequiredService<RequestScope>();
        scope.SetTenant(_kids.Id);
        scope.SetUser(user, raw.Users.Single(u => u.UserName == user).Id);
        sp.GetRequiredService<TenantContext>().Set(raw.Tenants.Single(t => t.Id == _kids.Id), new DeptRoleUserAssoc { RoleCode = UserRole.StudentCode }, false);
        return sp;
    }

    [Fact]
    public async Task R404_다_읽었지만_완독_처리를_안_한_회차는_완독으로_닫고_다음_회차를_연다()
    {
        var all = BibleBooks.All().SelectMany(b => Enumerable.Range(1, b.ChapterCount).Select(c => V(b.Id, c, "1-3", D(12, 20)))).ToArray();
        var row = (await Send(new { userName = _kid, rounds = new[] { Round(1, D(1, 1), verses: all) } })).GetProperty("done").EnumerateArray().Single();
        Assert.Equal((1, 2, 0), (row.GetProperty("completed").GetInt32(), row.GetProperty("roundNo").GetInt32(), row.GetProperty("chapters").GetInt32()));
        using var raw = InMemoryDb.Raw(_db);
        Assert.Equal(D(12, 20), raw.ReadingRounds.Single(x => x.RoundNo == 1).CompletedAt);
        Assert.True(raw.ReadingRounds.Single(x => x.RoundNo == 2).IsOpen);
    }

    [Fact]
    public async Task R404_옮겨_온_계정이_아니거나_없거나_값이_틀리면_그_사람만_건너뛴다()
    {
        using (var raw = InMemoryDb.Raw(_db)) { raw.ReadingRounds.Add(new ReadingRound { UserName = _direct, RoundNo = 1, StartedAt = D(12, 1) }); raw.SaveChanges(); }
        object P(string u, params object[] rounds) => new { userName = u, rounds };
        var r = await Send(P(_direct, Round(5, D(1, 1), D(2, 1))), P("nobody", Round(1, D(1, 1))), P(_kid, Round(1, D(1, 1)), Round(2, D(2, 1))), P(_kid, Round(1, D(1, 1))));
        Assert.Equal(3, r.GetProperty("skipped").GetArrayLength());
        Assert.Single(r.GetProperty("done").EnumerateArray());
        using var after = InMemoryDb.Raw(_db);
        Assert.Equal(1, after.ReadingRounds.Single(x => x.UserName == _direct).RoundNo);   // 직접 가입한 회원 기록은 그대로
    }

    [Fact]
    public async Task R404_옮겨_온_완독에는_선물이_없고_챌린지에서_새로_완독하면_있다()
    {
        await Send(Kid());   // 1독 완독 12월 28일 = 30일 안
        async Task<int> Gifts()
        {
            await As(_kid).GetRequiredService<ReadingGiftService>().EnsureAsync();
            using var after = InMemoryDb.Raw(_db);
            return after.Gifts.Count(g => g.Kind == GiftKinds.Reading);
        }
        Assert.Equal(0, await Gifts());
        using (var raw = InMemoryDb.Raw(_db)) { raw.ReadingRounds.Single(x => x.RoundNo == 2).CompletedAt = D(1, 3, y: 2027); raw.SaveChanges(); }
        Assert.Equal(1, await Gifts());
    }

    [Fact]
    public async Task R404_완전_초기화에서_통독을_지우면_계정을_남겨도_옮겨_온_통독_실적이_지워지고_다시_반영된다()
    {
        await Send(Kid());
        using (var raw = InMemoryDb.Raw(_db)) { raw.ReadingRounds.Add(new ReadingRound { UserName = _direct, RoundNo = 1, StartedAt = D(12, 1) }); raw.SaveChanges(); }
        var reset = new ResetService(new InMemorySystemDb(_db), _time);
        Assert.Equal("reading=2", await reset.ResetAsync(_op, ["reading"]));
        using (var raw = InMemoryDb.Raw(_db))
        {
            Assert.Equal(_direct, raw.ReadingRounds.Single().UserName);   // 직접 가입한 회원 것은 남는다
            Assert.False(raw.ReadingVerses.Any() || raw.ReadingChapterReads.Any() || raw.ReadingChapterProgresses.Any());
            Assert.True(raw.Users.Any(u => u.UserName == _kid));
        }
        Assert.Single((await Send(Kid())).GetProperty("done").EnumerateArray());

        await reset.ResetAsync(_op, ResetService.AllKeys);   // 모두 고르면 계정까지
        using (var raw = InMemoryDb.Raw(_db)) { Assert.False(raw.ReadingRounds.Any()); Assert.False(raw.Users.Any(u => u.UserName == _kid)); }
    }

    [Fact]
    public async Task R404_완독일만_아는_회차는_걸린_날을_보이지_않는다()
    {
        await Send(new { userName = _kid, rounds = new[] { Round(1, D(5, 1), D(5, 1)), Round(2, D(5, 2)) } });
        var r = (await As(_kid).GetRequiredService<ReadingService>().RoundsAsync()).Single(x => x.RoundNo == 1);
        Assert.False(r.StartKnown);
        Assert.Null(r.Days);
    }

    [Fact]
    public async Task R311_참여자_현황에_몇_회차와_완독_메달이_보인다()
    {
        await Send(Kid());
        var sp = As(_kid);
        var (_, rows, _) = await sp.GetRequiredService<ReadingBoardService>().PeopleAsync(sp.GetRequiredService<BoardProfileService>());
        var mine = rows.Single(r => r.Me);
        Assert.Equal(("2회차", 1), (mine.Round, mine.Completed));
    }

    [Fact]
    public void R404_절_구간_풀기()
    {
        Assert.Equal([1, 2, 3, 7], YuyunbuReadingImportService.Expand("1-3,7", 10).Select(v => (int)v).ToArray());
        Assert.Equal([1, 2], YuyunbuReadingImportService.Expand("0-9,x,1-2-3", 2).Select(v => (int)v).ToArray());
    }
}
