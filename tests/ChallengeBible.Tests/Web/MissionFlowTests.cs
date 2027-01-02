using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>미션 화면 + 버튼 API(API 계약 5-1). 오늘 = 2027-01-05 (서울).</summary>
public partial class MissionFlowTests : IClassFixture<WebApplicationFactory<Program>>
{
    private static readonly DateOnly Jan5 = new(2027, 1, 5);
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();
    private readonly Tenant _kids;

    public MissionFlowTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.RemoveAll<TimeProvider>();
            s.AddSingleton<TimeProvider>(FixedTime.SeoulMorning());
        }));
        _kids = InMemoryDb.SeedTenant(_db, "jamsil-kids", "JSKIDS");
        ContentSeed.Word(_db, Jan5);
        ContentSeed.ChoiceQuiz(_db, Jan5);
        ContentSeed.Bible(_db);
    }

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private async Task<HttpClient> Member(string email, params string[] roles)
    {
        var c = _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        var html = await c.GetStringAsync("/account/signup");
        await c.PostAsync("/account/signup", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = TokenRx().Match(html).Groups[1].Value,
            ["DisplayName"] = "김철수", ["Email"] = email + "@example.com", ["Password"] = "1234", ["PasswordConfirm"] = "1234",
        }));
        using var raw = InMemoryDb.Raw(_db);
        var id = raw.Users.Single(a => a.Email == email + "@example.com").UserName!;
        InMemoryDb.SeedMembership(_db, _kids.Id, id, MembershipStatus.Approved, roles);
        return c;
    }

    /// <summary>미션 화면의 위조 방지 토큰을 API 헤더로.</summary>
    private static async Task<string> PageToken(HttpClient c, string url) => TokenRx().Match(await c.GetStringAsync(url)).Groups[1].Value;

    private static async Task<HttpResponseMessage> Api(HttpClient c, string token, string path, object? body, HttpMethod? method = null)
    {
        var req = new HttpRequestMessage(method ?? HttpMethod.Post, path) { Content = body is null ? null : JsonContent.Create(body) };
        req.Headers.Add("RequestVerificationToken", token);
        return await c.SendAsync(req);
    }

    [Fact]
    public async Task 말씀_화면에서_누르면_점수가_오른다()
    {
        var c = await Member("cheolsu", Roles.Participant);
        var html = await c.GetStringAsync("/jamsil-kids/word");
        Assert.Contains("믿음의 종의 기도", html);
        Assert.Contains("창세기 24장 1~9절", html);

        var r = await Api(c, TokenRx().Match(html).Groups[1].Value, "/api/jamsil-kids/missions/word", new { date = "2027-01-05", items = new[] { "Word.Me" } });
        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        var j = JsonDocument.Parse(await r.Content.ReadAsStringAsync()).RootElement;
        Assert.Equal(1, j.GetProperty("pointsEarned").GetInt32());
        Assert.Equal(1, j.GetProperty("seasonTotal").GetInt32());
        Assert.Equal("+1점! 올해 총 1점", j.GetProperty("message").GetString());

        Assert.Contains("aria-pressed=\"true\"", await c.GetStringAsync("/jamsil-kids/word"));
    }

    [Fact]
    public async Task R24_오늘_완료는_다시_눌러_취소한다_지난날과_퀴즈는_안_된다()
    {
        var c = await Member("cheolsu", Roles.Participant);
        var html = await c.GetStringAsync("/jamsil-kids/word");
        var t = TokenRx().Match(html).Groups[1].Value;
        await Api(c, t, "/api/jamsil-kids/missions/word", new { date = "2027-01-05", items = new[] { "Word.Me" } });
        var page = await c.GetStringAsync("/jamsil-kids/word");
        Assert.Contains("data-undo=\"1\"", page);
        Assert.Matches("data-item=\"Word.Me\" data-pt=\"1\" aria-pressed=\"true\">", page);   // 완료 버튼도 눌린다(disabled 없음 → 확인 창)
        Assert.Contains("한 번 더 눌러 취소해요 (오늘만)", page);

        var r = await Api(c, t, "/api/jamsil-kids/missions/undo", new { date = "2027-01-05", item = "Word.Me" });
        var j = JsonDocument.Parse(await r.Content.ReadAsStringAsync()).RootElement;
        Assert.Equal((-1, 0, "취소했어요 · -1점"), (j.GetProperty("pointsEarned").GetInt32(), j.GetProperty("seasonTotal").GetInt32(), j.GetProperty("message").GetString()));
        Assert.Empty(j.GetProperty("completedItems").EnumerateArray());
        Assert.DoesNotContain("aria-pressed=\"true\"", await c.GetStringAsync("/jamsil-kids/word"));

        Assert.Equal(HttpStatusCode.BadRequest, (await Api(c, t, "/api/jamsil-kids/missions/undo", new { date = "2027-01-05", item = "Quiz.Correct" })).StatusCode);
        Assert.DoesNotContain("data-undo=\"1\"", await c.GetStringAsync("/jamsil-kids/word?date=2027-01-04"));   // 지난 날짜 화면은 취소 없음
    }

    [Theory]   // R-20 · ADR 0194: 「부모님께 읽어드렸어요」는 초등부까지만
    [InlineData("잠실새내교회 초등부", true)]
    [InlineData("잠실새내교회 중등부", false)]
    [InlineData("잠실새내교회 장년부", false)]
    public async Task R20_부모님께_읽기는_초등부까지만(string dept, bool parent)
    {
        using (var raw = InMemoryDb.Raw(_db)) { raw.Tenants.Single(x => x.Id == _kids.Id).Name = dept; raw.SaveChanges(); }
        var c = await Member("cheolsu", Roles.Participant);
        var html = await c.GetStringAsync("/jamsil-kids/word");
        var read = await c.GetStringAsync("/jamsil-kids/read?from=word");
        foreach (var page in new[] { html, read })
        {
            Assert.Contains("data-item=\"Word.Me\"", page);
            Assert.Equal(parent, page.Contains("data-item=\"Word.Parent\""));
            Assert.Equal(parent, page.Contains("둘 중 하나만 눌러도"));
        }
        var r = await Api(c, TokenRx().Match(html).Groups[1].Value, "/api/jamsil-kids/missions/word", new { date = "2027-01-05", items = new[] { "Word.Parent" } });
        var j = JsonDocument.Parse(await r.Content.ReadAsStringAsync()).RootElement;
        Assert.Equal(parent ? 1 : 0, j.GetProperty("pointsEarned").GetInt32());
    }

    [Theory]   // ADR 0199: 「부모님께 읽어드렸어요」는 학생에게만
    [InlineData(Roles.Guardian)]
    [InlineData(Roles.Teacher)]
    [InlineData(Roles.TenantAdmin)]
    public async Task R20_부모님께_읽기는_학생에게만(string role)
    {
        var c = await Member("younghee", role);
        var html = await c.GetStringAsync("/jamsil-kids/word");
        var read = await c.GetStringAsync("/jamsil-kids/read?from=word");
        foreach (var page in new[] { html, read })
        {
            Assert.Contains("data-item=\"Word.Me\"", page);
            Assert.DoesNotContain("data-item=\"Word.Parent\"", page);
            Assert.DoesNotContain("둘 중 하나만 눌러도", page);
        }
        var r = await Api(c, TokenRx().Match(html).Groups[1].Value, "/api/jamsil-kids/missions/word", new { date = "2027-01-05", items = new[] { "Word.Parent" } });
        var j = JsonDocument.Parse(await r.Content.ReadAsStringAsync()).RootElement;
        Assert.Equal(0, j.GetProperty("pointsEarned").GetInt32());
    }

    [Fact]
    public async Task R23_아무것도_고르지_않으면_거절()
    {
        var c = await Member("cheolsu", Roles.Participant);
        var t = await PageToken(c, "/jamsil-kids/word");
        var r = await Api(c, t, "/api/jamsil-kids/missions/word", new { date = "2027-01-05", items = Array.Empty<string>() });
        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
        Assert.Contains("NoItemSelected", await r.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task 퀴즈_정답이면_정답_보기와_해설을_돌려준다()
    {
        var c = await Member("cheolsu", Roles.Participant);
        int correct;
        using (var raw = InMemoryDb.Raw(_db)) correct = raw.DailyQuizzes.Single().CorrectChoiceId!.Value;
        var t = await PageToken(c, "/jamsil-kids/quiz");
        var r = await Api(c, t, "/api/jamsil-kids/missions/quiz/attempts", new { date = "2027-01-05", choiceId = correct });
        var j = JsonDocument.Parse(await r.Content.ReadAsStringAsync()).RootElement;
        Assert.True(j.GetProperty("isCorrect").GetBoolean());
        Assert.Equal(correct, j.GetProperty("correctChoiceId").GetInt32());
        Assert.Contains("기도했어요", j.GetProperty("explanation").GetString());
    }

    [Fact]
    public async Task 위조_방지_토큰이_없으면_거절()
    {
        var c = await Member("cheolsu", Roles.Participant);
        var r = await Api(c, "nope", "/api/jamsil-kids/missions/word", new { date = "2027-01-05", items = new[] { "Word.Me" } });
        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
    }

    [Fact]
    public async Task 내_점수는_42칸_달력과_날짜별_표()
    {
        var c = await Member("cheolsu", Roles.Participant);
        var t = await PageToken(c, "/jamsil-kids/word");
        await Api(c, t, "/api/jamsil-kids/missions/word", new { date = "2027-01-05", items = new[] { "Word.Me", "Word.Parent" } });

        var html = await c.GetStringAsync("/jamsil-kids/points");
        Assert.Equal(42, Regex.Matches(html, "class=\"c ").Count);   // R-70
        Assert.Contains("2027년 1월", html);
        Assert.Contains("aria-label=\"1월 5일 2점\"", html);
        Assert.Equal("/jamsil-kids/points?month=2027-01", (await c.GetAsync("/jamsil-kids/calendar?month=2027-01")).Headers.Location!.OriginalString);
    }

    [Fact]
    public async Task R110_성경_읽기는_미션의_구절을_단위만큼_나눠_보여준다()
    {
        var c = await Member("cheolsu", Roles.Participant);
        var all = await c.GetStringAsync("/jamsil-kids/read?from=word");   // 기본: 개역개정 · 전체(확정 시안 v2)
        Assert.Contains("KRV 1:24:9", all);
        Assert.DoesNotContain("brd-pager", all);                           // 한 쪽이면 쪽 이동 없음
        var p1 = await c.GetStringAsync("/jamsil-kids/read?from=word&unit=3");
        Assert.Contains("창세기", p1);
        Assert.Contains("24장 1~9절", p1);
        Assert.Contains("KRV 1:24:1", p1);
        Assert.Contains("KRV 1:24:3", p1);
        Assert.DoesNotContain("KRV 1:24:4", p1);
        Assert.DoesNotContain("NIV 1:24:1", p1);
        Assert.Contains("1–3절 / 9", p1);
        var p2 = await c.GetStringAsync("/jamsil-kids/read?from=word&unit=3&p=2");
        Assert.Contains("KRV 1:24:4", p2);
        Assert.Contains("4–6절 / 9", p2);
        Assert.Contains("data-n=\"3\"", p2);                              // 큰 버튼의 페이지 절 수(글자 줄은 시안에서 뺐다, 2026-11-28)
        Assert.DoesNotContain("통독률", p2);                                // D25: 통독률은 2차
    }

    [Fact]
    public async Task 회차_기록_화면은_확인_뒤에_새_회차를_시작하고_읽은_장이_없으면_하지_않는다()
    {
        var c = await Member("cheolsu", Roles.Participant);
        var html = await c.GetStringAsync("/jamsil-kids/reading/rounds");
        Assert.Contains("회차 기록", html);
        Assert.Contains("아직 이번 회차에 읽은 장이 없어요", html);
        async Task<HttpResponseMessage> Post(string t) => await c.PostAsync("/jamsil-kids/reading/rounds",
            new FormUrlEncodedContent(new Dictionary<string, string> { ["__RequestVerificationToken"] = t }));

        // 읽은 장이 없으면 확인 상자도 보이지 않는다(빈 회차를 쌓지 않음 — 서버도 막음)
        Assert.DoesNotContain("새 회차를 시작할까요?", await c.GetStringAsync("/jamsil-kids/reading/rounds?ask=true"));

        using (var raw = InMemoryDb.Raw(_db))
        {
            var acc = raw.Users.Single(a => a.Email == "cheolsu@example.com").UserName!;
            raw.ReadingRounds.Add(new ReadingRound { UserName = acc, RoundNo = 1, StartedAt = DateTime.UtcNow });
            raw.ReadingChapterReads.Add(new ReadingChapterRead { UserName = acc, RoundNo = 1, BookId = 1, Chapter = 1, ReadAt = DateTime.UtcNow });
            raw.SaveChanges();
        }
        var ask = await c.GetStringAsync("/jamsil-kids/reading/rounds?ask=true");
        Assert.Contains("새 회차를 시작할까요?", ask);
        var r = await Post(TokenRx().Match(ask).Groups[1].Value);
        Assert.Equal("/jamsil-kids/reading/rounds?Started=2", r.Headers.Location!.OriginalString);
        var after = await c.GetStringAsync(r.Headers.Location!.OriginalString);
        Assert.Contains("2회차를 시작했어요", after);
        Assert.Contains("중간에 닫음", after);
    }

    [Fact]
    public async Task 통독_화면_세_개가_열리고_홈_카드가_연결된다()
    {
        var c = await Member("cheolsu", Roles.Participant);
        Assert.Contains("href=\"/jamsil-kids/reading\"", await c.GetStringAsync("/jamsil-kids"));
        var dash = await c.GetStringAsync("/jamsil-kids/reading");
        Assert.Contains("나의 성경 통독 · <a href=\"/jamsil-kids/reading/rounds\" title=\"회차 기록\">1회차", dash);   // 회차 기록으로 가는 길
        Assert.Contains("읽기 시작", dash);
        Assert.Contains("wght@400;500;700&display=swap", dash);                           // 디자인 기준표: Noto Sans KR 400 / 500 / 700 만
        Assert.DoesNotContain("Noto+Serif+KR", dash);                                             // 읽은 기록이 없으면 「이어 읽기」 대신 「읽기 시작」(확정 시안 2026-11-28)
        Assert.Contains("<div class=\"rh-rt\">창세기 1장</div>", dash);                 // 이어 읽기 큰 칸
        Assert.Matches("aria-current=\"page\"><i class=\"tdr2-i\"[^>]*>(?:(?!</a>)[\\s\\S])*<span>대시보드</span></a>", dash);   // 왼쪽 목차
        var list = await c.GetStringAsync("/jamsil-kids/reading/list?t=ot&b=1");
        Assert.Matches("aria-current=\"page\"><i class=\"tdr2-i\"[^>]*>(?:(?!</a>)[\\s\\S])*<span>구약 읽기</span></a>", list);                    // 옛 Bible2 List 배치(0071): 목차에서 구약 읽기
        Assert.Contains("읽기 시작 1장", list);                                       // 누른 책 아래 장 번호 칸
        var read = await c.GetStringAsync("/jamsil-kids/reading/read/1/24");
        Assert.Contains("KRV 1:24:9", read);
        Assert.Contains("class=\"rv-cg\"", read);             // 장 선택 카드(확정 시안 2026-11-28)
        Assert.Contains("class=\"rv-verses\"", read);          // 절 목록
        Assert.Contains("class=\"nx\" href=\"/jamsil-kids/reading/read/1/25\">창세기 25장", read);   // 이전 · 다음 장에 책 이름이 늘 붙는다
        Assert.Contains("data-api=\"reading\"", read);
        Assert.Equal(HttpStatusCode.NotFound, (await c.GetAsync("/jamsil-kids/reading/read/1/51")).StatusCode);
    }

    [Fact]
    public async Task 통독_색_테마는_계정에_남고_모든_통독_화면에_붙는다_0073()
    {
        var c = await Member("cheolsu", Roles.Participant);
        var dash = await c.GetStringAsync("/jamsil-kids/reading");
        // 아직 고르지 않으면 숲 · 세이지가 기본
        Assert.Contains("dataset.theme = 'forest'", dash);
        Assert.Contains("data-theme-pick=\"forest\" aria-pressed=\"true\"", dash);
        var token = TokenRx().Match(dash).Groups[1].Value;
        Assert.Equal(HttpStatusCode.OK, (await Api(c, token, "/api/me/reading/theme", new { theme = "paper" }, HttpMethod.Put)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Api(c, token, "/api/me/reading/theme", new { theme = "neon" }, HttpMethod.Put)).StatusCode);
        foreach (var url in new[] { "/jamsil-kids/reading", "/jamsil-kids/reading/list", "/jamsil-kids/reading/read/1/24", "/jamsil-kids/reading/rounds" })
            Assert.Contains("dataset.theme = 'paper'", await c.GetStringAsync(url));
        Assert.Contains("data-theme-pick=\"paper\" aria-pressed=\"true\"", await c.GetStringAsync("/jamsil-kids/reading/search"));
        // 파랑을 고르면 고른 값으로 남는다(기본으로 돌아가지 않는다)
        await Api(c, token, "/api/me/reading/theme", new { theme = "default" }, HttpMethod.Put);
        var blue = await c.GetStringAsync("/jamsil-kids/reading");
        Assert.Contains("dataset.theme = 'default'", blue);
        Assert.Contains("data-theme-pick=\"default\" aria-pressed=\"true\"", blue);
        Assert.Contains("data-theme-pick=\"forest\" aria-pressed=\"false\"", blue);
        // 빈 값 = 고르지 않음 → 다시 숲 · 세이지
        await Api(c, token, "/api/me/reading/theme", new { theme = "" }, HttpMethod.Put);
        Assert.Contains("dataset.theme = 'forest'", await c.GetStringAsync("/jamsil-kids/reading"));
    }

    [Fact]
    public async Task 통독_본문_큰_버튼은_이_장_전체_읽음이다_0072()
    {
        var c = await Member("cheolsu", Roles.Participant);
        var read = await c.GetStringAsync("/jamsil-kids/reading/read/1/24");
        Assert.Contains("data-chapterall data-book=\"1\" data-chapter=\"24\" aria-pressed=\"false\"", read);
        Assert.Contains("이 장 읽음으로 표시", read);
        Assert.DoesNotContain("data-pageall", read);                                    // 페이지 단위 버튼은 통독 본문에서 없어짐

        var token = TokenRx().Match(read).Groups[1].Value;
        Assert.Equal(HttpStatusCode.OK, (await Api(c, token, "/api/me/reading/chapters/1/24", null, HttpMethod.Put)).StatusCode);
        read = await c.GetStringAsync("/jamsil-kids/reading/read/1/24");
        Assert.Contains("aria-pressed=\"true\"", read);
        Assert.Contains("class=\"rv-mega done\"", read);                            // 완료 상태(상태 모음 3): 「이 장을 다 읽었어요」
    }

    [Fact]
    public async Task 북마크_모음은_담은_말씀을_본문과_함께_모으고_정렬한다()
    {
        var c = await Member("cheolsu", Roles.Participant);
        Assert.Contains("아직 담은 말씀이 없어요", await c.GetStringAsync("/jamsil-kids/reading/bookmarks"));
        var token = TokenRx().Match(await c.GetStringAsync("/jamsil-kids/reading/read/1/24")).Groups[1].Value;
        foreach (var url in new[] { "/api/me/bible/bookmarks/1/24/7", "/api/me/bible/bookmarks/43/3/16", "/api/me/bible/bookmarks/1/24/2" })
        {
            var req = new HttpRequestMessage(HttpMethod.Put, url);
            req.Headers.Add("RequestVerificationToken", token);
            Assert.Equal(HttpStatusCode.OK, (await c.SendAsync(req)).StatusCode);
        }
        var recent = await c.GetStringAsync("/jamsil-kids/reading/bookmarks");
        Assert.Contains("3절", recent);
        Assert.Contains("KRV 43:3:16", recent);
        Assert.Contains("href=\"/jamsil-kids/reading/read/1/24?v=7\"", recent);   // 본문으로 → 그 절이 보이는 곳
        var bible = await c.GetStringAsync("/jamsil-kids/reading/bookmarks?sort=bible");
        Assert.True(bible.IndexOf("창세기 24:2", StringComparison.Ordinal) < bible.IndexOf("창세기 24:7", StringComparison.Ordinal));
        Assert.True(bible.IndexOf("창세기 24:7", StringComparison.Ordinal) < bible.IndexOf("요한복음 3:16", StringComparison.Ordinal));
    }

    [Fact]
    public async Task 성경_검색은_결과를_보여_주고_인기_검색어에_남고_구절_주소는_본문으로_간다()
    {
        var c = await Member("cheolsu", Roles.Participant);
        var home = await c.GetStringAsync("/jamsil-kids/reading/search");
        Assert.Contains("아직 찾은 말이 없어요", home);
        // 시험 본문은 "KRV 1:24:n" · "NIV 1:24:n" 이라 한글이 없다 → 영어 검색어는 NIV 에서 찾고, 보이는 번역은 고른 대로
        var res = await c.GetStringAsync("/jamsil-kids/reading/search?q=NIV%201:24");          // 처음 찾기 → 기록
        Assert.Contains("“NIV 1:24”", res);
        Assert.Contains("9절 · 개역개정", res);
        Assert.Contains("href=\"/jamsil-kids/reading/read/1/24?v=9\"", res);
        var niv = await c.GetStringAsync("/jamsil-kids/reading/search?q=NIV%201:24&tr=NIV&s=all");   // 번역만 바꿔 보기 → 기록 안 함
        Assert.Contains("<mark>NIV 1:24</mark>", niv);
        Assert.Contains("1회", await c.GetStringAsync("/jamsil-kids/reading/search"));
        var go = await c.GetAsync("/jamsil-kids/reading/search?q=" + Uri.EscapeDataString("요 3:16"));
        Assert.Equal(HttpStatusCode.Redirect, go.StatusCode);
        Assert.Equal("/jamsil-kids/reading/read/43/3?v=16", go.Headers.Location!.OriginalString);
    }

    [Fact]
    public async Task R159_참여자_현황은_공개일_때만_보이고_관리자가_통독_현황에서_끈다()
    {
        var kid = await Member("cheolsu", Roles.Participant);
        var admin = await Member("eunhye", Roles.Teacher, Roles.TenantAdmin);
        var board = await kid.GetStringAsync("/jamsil-kids/reading/participants");
        Assert.Contains("class=\"rp b2 rhp cbw\"", board);                              // 확정 시안 통독 참여자 현황(2026-11-28): 필사와 같은 공통 부품
        Assert.Contains("진도율이 높은 순서예요.", board);
        Assert.Contains("한 장이라도 읽은 사람만 보여요.", board);
        Assert.Contains("data-sort=\"recent\" aria-pressed=\"false\">최근 통독 순</button>", board);
        Assert.Contains("아직 한 장도 읽지 않은 사람은 보이지 않아요. 한 장이라도 읽으면 목록에 나타나요.", board);
        Assert.DoesNotContain("명예의 전당", board);
        Assert.Contains("href=\"/jamsil-kids/reading/participants\"", await kid.GetStringAsync("/jamsil-kids/reading"));
        Assert.NotEqual(HttpStatusCode.OK, (await kid.GetAsync("/jamsil-kids/admin/reading")).StatusCode);   // 관리자만

        var page = await admin.GetStringAsync("/jamsil-kids/admin/reading");
        Assert.Contains("href=\"/jamsil-kids/admin/reading\"", page);                   // 관리 메뉴 "통독 현황"
        Assert.Contains("aria-checked=\"true\"", page);
        var off = await admin.PostAsync("/jamsil-kids/admin/reading?handler=Public", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = TokenRx().Match(page).Groups[1].Value, ["on"] = "false",
        }));
        Assert.Equal(HttpStatusCode.Redirect, off.StatusCode);
        Assert.Contains("aria-checked=\"false\"", await admin.GetStringAsync("/jamsil-kids/admin/reading"));
        Assert.Contains("참여자 현황을 공개하지 않아요", await kid.GetStringAsync("/jamsil-kids/reading/participants"));
        var staffBoard = await admin.GetStringAsync("/jamsil-kids/reading/participants");      // 관리자 · 교사는 공개를 꺼도 본다
        Assert.Contains("진도율이 높은 순서예요.", staffBoard);
        Assert.DoesNotContain("공개하지 않아요", staffBoard);
    }

    [Fact]
    public async Task 통독은_예전_끄기_값이_남아도_늘_열린다()
    {
        var c = await Member("cheolsu", Roles.Participant);
        using (var raw = InMemoryDb.Raw(_db)) { raw.Tenants.Single(t => t.Id == _kids.Id).ReadingEnabled = false; raw.SaveChanges(); }   // 2026-12-19 사용자: 끄기 기능 없음(ADR 0158)
        Assert.Equal(HttpStatusCode.OK, (await c.GetAsync("/jamsil-kids/reading")).StatusCode);
        Assert.Contains("/jamsil-kids/reading", await c.GetStringAsync("/jamsil-kids"));
    }

    [Fact]
    public async Task R160_R162_통독_본문에서_이_페이지를_다_읽으면_장이_완료되고_진도에_반영된다()
    {
        var c = await Member("cheolsu", Roles.Participant);
        var html = await c.GetStringAsync("/jamsil-kids/reading/read/1/24");
        var token = TokenRx().Match(html).Groups[1].Value;
        async Task<JsonElement> Send(HttpMethod m, string url)
        {
            var req = new HttpRequestMessage(m, url);
            req.Headers.Add("RequestVerificationToken", token);
            var res = await c.SendAsync(req);
            Assert.Equal(HttpStatusCode.OK, res.StatusCode);
            return JsonDocument.Parse(await res.Content.ReadAsStringAsync()).RootElement;
        }
        Assert.False((await Send(HttpMethod.Put, "/api/me/reading/verses/1/24?from=1&to=8")).GetProperty("chapterDone").GetBoolean());
        Assert.True((await Send(HttpMethod.Put, "/api/me/reading/verses/1/24/9")).GetProperty("chapterDone").GetBoolean());
        Assert.Contains("1 / 1,189장", await c.GetStringAsync("/jamsil-kids/reading"));
        Assert.Contains("이 장을 다 읽었어요", await c.GetStringAsync("/jamsil-kids/reading/read/1/24"));   // 다 읽은 장
        Assert.False((await Send(HttpMethod.Delete, "/api/me/reading/verses/1/24/9")).GetProperty("chapterDone").GetBoolean());
        Assert.Contains("0 / 1,189장", await c.GetStringAsync("/jamsil-kids/reading"));
        // 책 목록에서 바로 완료(R-151)
        Assert.True((await Send(HttpMethod.Put, "/api/me/reading/chapters/1/1")).GetProperty("chapterDone").GetBoolean());
        Assert.Contains("1 / 1,189장", await c.GetStringAsync("/jamsil-kids/reading"));
    }

    [Fact]
    public async Task R112_성경_읽기의_읽음과_책갈피는_PUT_DELETE_로_켜고_끈다()
    {
        var c = await Member("cheolsu", Roles.Participant);
        var html = await c.GetStringAsync("/jamsil-kids/read?from=word");
        var token = TokenRx().Match(html).Groups[1].Value;
        Assert.Contains("data-readcount>0</span>절</b> 읽음", html);

        async Task<HttpStatusCode> Send(HttpMethod m, string url, object? body = null)
        {
            var req = new HttpRequestMessage(m, url);
            req.Headers.Add("RequestVerificationToken", token);
            if (body is not null) req.Content = JsonContent.Create(body);
            return (await c.SendAsync(req)).StatusCode;
        }

        Assert.Equal(HttpStatusCode.OK, await Send(HttpMethod.Put, "/api/me/bible/read/1/24/1"));
        Assert.Equal(HttpStatusCode.OK, await Send(HttpMethod.Put, "/api/me/bible/read/1/24/1"));   // 멱등
        Assert.Equal(HttpStatusCode.OK, await Send(HttpMethod.Put, "/api/me/bible/bookmarks/1/24/2"));
        Assert.Equal(HttpStatusCode.NotFound, await Send(HttpMethod.Put, "/api/me/bible/read/1/24/99"));
        var after = await c.GetStringAsync("/jamsil-kids/read?from=word");
        Assert.Contains("data-readcount>1</span>절</b> 읽음", after);
        Assert.Contains("aria-pressed=\"true\" aria-label=\"1절 읽음\"", after);
        Assert.Contains("aria-pressed=\"true\" aria-label=\"2절 책갈피\"", after);

        Assert.Equal(HttpStatusCode.OK, await Send(HttpMethod.Put, "/api/me/bible/read-range", new { book = 1, startChapter = 24, startVerse = 1, endChapter = 24, endVerse = 9 }));
        Assert.Contains("data-readcount>9</span>절</b> 읽음", await c.GetStringAsync("/jamsil-kids/read?from=word"));
        Assert.Equal(HttpStatusCode.OK, await Send(HttpMethod.Delete, "/api/me/bible/read-range?book=1&startChapter=24&startVerse=1&endChapter=24&endVerse=9"));
        Assert.Equal(HttpStatusCode.OK, await Send(HttpMethod.Delete, "/api/me/bible/read/1/24/1"));   // 이미 꺼진 것을 다시 꺼도 OK
        Assert.Contains("data-readcount>0</span>절</b> 읽음", await c.GetStringAsync("/jamsil-kids/read?from=word"));

        // 위조 방지 토큰이 없으면 거절
        var bad = new HttpRequestMessage(HttpMethod.Put, "/api/me/bible/read/1/24/1");
        Assert.Equal(HttpStatusCode.BadRequest, (await c.SendAsync(bad)).StatusCode);
    }

    [Fact]
    public async Task R111_성경_읽기는_번역을_바꾸거나_모두_나란히_보여준다()
    {
        var c = await Member("cheolsu", Roles.Participant);
        var niv = await c.GetStringAsync("/jamsil-kids/read?from=word&tr=NIV&unit=0");
        Assert.Contains("NIV 1:24:9", niv);          // 전체 = 9절 한 쪽
        Assert.DoesNotContain("KRV 1:24:1", niv);
        var all = await c.GetStringAsync("/jamsil-kids/read?from=word&tr=ALL&unit=1");
        Assert.Contains("KRV 1:24:1", all);
        Assert.Contains("KLB 1:24:1", all);
        Assert.Contains("NIV 1:24:1", all);
    }

    [Fact]
    public async Task R115_구절을_직접_지정해_읽을_수_있고_잘못된_범위는_안내한다()
    {
        var c = await Member("cheolsu", Roles.Participant);
        var john = await c.GetStringAsync("/jamsil-kids/read?book=43&sc=3&sv=16");
        Assert.Contains("요한복음", john);
        Assert.Contains("KRV 43:3:16", john);
        var bad = await c.GetStringAsync("/jamsil-kids/read?book=99&sc=1&sv=1");
        Assert.Contains("읽을 구절이 없어요", bad);
    }

    [Fact]
    public async Task 말씀_화면의_읽으러_가기는_성경_읽기로_연결된다()
    {
        var c = await Member("cheolsu", Roles.Participant);
        var html = await c.GetStringAsync("/jamsil-kids/word");
        Assert.Contains("href=\"/jamsil-kids/read?from=word\"", html);
        Assert.Contains("<div class=\"ref\">창세기 24장</div>", html);   // 본문이 있으면 첫 구절 + 더 보기(2026-11-03)
        Assert.Contains("<i class=\"num\">1</i>", html);
        Assert.Contains("<a class=\"more\" href=\"/jamsil-kids/read?from=word\">더 보기 →</a>", html);
    }

    [Fact]
    public async Task 네_미션_화면_아래_탭에는_미션_홈_칸이_있고_다_한_미션은_dn_으로_초록()
    {
        var c = await Member("cheolsu", Roles.Participant);
        foreach (var m in new[] { "word", "quiz", "prayer", "recite" })   // 확정 시안 미션탭(2026-11-16)
        {
            var html = await c.GetStringAsync($"/jamsil-kids/{m}");
            Assert.Contains("<a href=\"/jamsil-kids/word-mission\" class=\"hm\" data-nav=\"home\"><span class=\"L\">미션홈</span>", html);
            Assert.Contains($"aria-current=\"page\" data-nav=\"{m}\"", html);
        }
        var css = await c.GetStringAsync("/css/site.css");
        Assert.Contains(".mnav { grid-template-columns: repeat(5, minmax(0, 1fr)); }", css);
        Assert.Contains(".mnav a.dn .L { color: #167a41; opacity: 1; }", css);   // 확정 시안 미션탭-완료글자 2: 한 미션 = 이름 초록
        Assert.Contains(".mnav a.dn .S.done { color: #167a41; font-weight: 700; opacity: .6; }", css);   // ✓ 완료 = 초록 약간 흐리게
    }

    [Fact]
    public async Task 기도_화면과_암송_화면은_시안의_구성을_따른다()
    {
        var c = await Member("cheolsu", Roles.Participant);
        var prayer = await c.GetStringAsync("/jamsil-kids/prayer");
        // 이 픽스처에는 기도 · 암송 콘텐츠가 없다: 머리말 이름과 빈 상태만 본다(구성은 화면 캡처로 비교)
        Assert.Contains("오늘의 기도", prayer);   // 2026-11-27 「오늘의 성품기도」 → 「오늘의 기도」
        Assert.Contains("이날은 기도가 없어요", prayer);
        var recite = await c.GetStringAsync("/jamsil-kids/recite");
        Assert.Contains("이번 주는 암송 말씀이 없어요", recite);
        // 선택 항목 이름은 시안 문구(RuleSet 기본값)
        Assert.Equal("나를 위해 기도했어요", global::ChallengeBible.Domain.Rules.RuleSet.Default.Item(global::ChallengeBible.Domain.Rules.MissionItem.PrayerMe).DisplayName);
    }

    [Fact]   // R-401: 아이 화면은 하나만 — 내가 드리는 기도가 있으면 그것만
    public async Task R401_내가_드리는_기도가_있으면_아이_화면에_그것만_나온다()
    {
        ContentSeed.Prayer(_db, Jan5);
        var c = await Member("cheolsu", Roles.Participant);
        using (var raw = InMemoryDb.Raw(_db))
        {
            var row = Microsoft.EntityFrameworkCore.EntityFrameworkQueryableExtensions.IgnoreQueryFilters(raw.DailyPrayers).Single();
            row.Paragraphs = System.Text.Json.JsonSerializer.Serialize(new[] { "{이름}의 FIRSTONE", "SECONDONE" });
            raw.Update(row);
            raw.SaveChanges();
        }
        var html = await c.GetStringAsync("/jamsil-kids/prayer");
        Assert.Contains("SECONDONE", html);
        Assert.DoesNotContain("FIRSTONE", html);
    }

    [Fact]
    public async Task 말씀_화면은_이야기_접기와_읽는_시간_성경_읽기_줄을_보여준다()
    {
        var c = await Member("cheolsu", Roles.Participant);
        var html = await c.GetStringAsync("/jamsil-kids/word");
        Assert.Contains("id=\"story\"", html);
        Assert.Contains("id=\"storyMore\"", html);      // 3줄을 넘길 때만 JS 가 보인다
        Assert.Contains("10초", html);                  // 읽는 시간
        Assert.Contains("더 보기 →", html);
        // 2026-11-29 시안: 선택 버튼 아래 안내는 「둘 중 하나만 눌러도 미션 완료예요」 — 「둘 다 하면 N점」은 어디에도 없다(점수는 버튼당 그대로)
        Assert.Contains("<p class=\"pnote\">둘 중 하나만 눌러도 미션 완료예요</p>", html);
        Assert.DoesNotContain("둘 다 하면", html);
        Assert.DoesNotContain("둘 다 하면", await c.GetStringAsync("/js/mission.js"));
        Assert.Contains("<main class=\"mbody gut m-word\"", html);
        Assert.Contains("<section class=\"sec s-read\">", html);
    }

    [Fact]   // 2026-11-29 시안: 구분선 삭제(한 곳에서 켜고 끔) · 기도문 카드 · 퀴즈 보기 간격 · 퀴즈 글자
    public async Task 민트_시안_구분선은_없고_기도문은_카드이고_퀴즈_보기_간격이_줄었다()
    {
        var c = await Member("cheolsu", Roles.Participant);
        var css = await c.GetStringAsync("/css/mission-mint.css");
        Assert.Contains("--mm-rule-w: 0px;", css);                                                       // 구분선 켜고 끄는 한 곳
        Assert.Contains("body:has(.mbody) .mhead.mm { padding: 16px 18px 0; border-bottom: var(--mm-rule-w) solid #E3EAE8;", css);   // hero 16 18 0
        Assert.Contains("body:has(.mbody) .sec { padding: 20px 0 0; border-top: 0; border-bottom: var(--mm-rule-w) solid #E3EAE8; gap: 0; }", css);   // 기본 위 20 · 아래 0
        Assert.Contains("body:has(.mbody) .sec[data-pickbox], body:has(.mbody) #quiz.sec { padding-bottom: 20px; }", css);          // 선택 · 정답 구역 위아래 20
        Assert.Contains("body:has(.mbody) .m-word .s-read { padding: 7px 0 10px; }", css);                                          // 말씀 02
        Assert.Contains("body:has(.mbody) .m-word .sec[data-pickbox] { padding: 10px 0 20px; }", css);                              // 말씀 03
        Assert.Contains("body:has(.mbody) .m-prayer .s-ptext { padding-top: 7px; }", css);                                          // 기도 02
        Assert.Contains("font-size: calc(15px * var(--fs)); font-weight: 400; color: inherit; white-space: normal; }", css);         // 선택 버튼 글자 400
        Assert.Contains("body:has(.mbody) .wvbox .more { margin: 0 auto -3px; padding: 0 2px; min-height: 44px; display: flex; align-items: center; justify-content: center;", css);   // 더 보기 링크
        Assert.Contains(".mh-pts { align-self: flex-end; text-align: right;", await c.GetStringAsync("/css/mission-home.css"));       // 홈 카드 점수 오른쪽 아래
        Assert.Contains("border-bottom: 1px solid #E3EAE8; box-shadow: none; }", css.Replace("background: #FFFFFF; border-bottom: 1px solid #E3EAE8; box-shadow: none;", "border-bottom: 1px solid #E3EAE8; box-shadow: none;"));   // 머리줄 아래 선(틀)은 그대로
        Assert.Contains("body:has(.mbody) .mnav { position: fixed;", css);                              // 하단 탭 위 선(틀)은 그대로
        Assert.Contains("body:has(.mbody) .pcard { margin-top: 12px; padding: 14px; border-radius: 5px; background: #F3F8F7; border: 1.5px solid #CFE8E1; }", css);   // 기도문 카드
        Assert.Contains("gap: 0; padding: 0 16px 0 8px;", css);                                          // 보기 버튼: 왼쪽 8 · 오른쪽 16
        Assert.Contains("body:has(.mbody) .qopt i { width: 20px; flex: none;", css);                      // 번호 칸 20
        Assert.Contains("body:has(.mbody) .qopt .t { font-size: calc(16px * var(--fs)); font-weight: 400; color: #12302A; }", css);   // 보기 글자 16px(ADR 0162) · 400
        Assert.Contains("body:has(.mbody) .qbg, body:has(.mbody) .qq { margin: 12px 0 0; font-size: calc(16px * var(--fs)); line-height: 1.75; font-weight: 400;", css);   // 배경 · 문제 글자
    }

    [Fact]
    public async Task 퀴즈_화면은_보기를_고른_뒤_답을_제출한다()
    {
        // 확정 시안: 03 정답을 골라요(라디오) → 답 제출하기, 해설은 끝난 뒤에만
        var c = await Member("cheolsu", Roles.Participant);
        var html = await c.GetStringAsync("/jamsil-kids/quiz");
        Assert.Contains("정답을 골라요", html);
        Assert.Contains("type=\"radio\"", html);
        Assert.Contains("답 제출하기", html);
        Assert.Contains("id=\"explain\" hidden", html);
        Assert.Contains("기회 2번", html);
    }

    [Fact]   // 2026-11-27 민트 시안: 상단은 「구분 이름 | 날짜」 한 줄 + 글자 크기, 날짜 쪽지는 없다
    public async Task 민트_시안_상단은_구분_이름과_날짜_한_줄이고_날짜_박스는_없다()
    {
        var c = await Member("mint1", Roles.Participant);
        var word = await c.GetStringAsync("/jamsil-kids/word");
        Assert.Contains("<span class=\"k\">오늘의 말씀</span><i class=\"ksep\" aria-hidden=\"true\"></i><span class=\"kd\">1월 5일 (화)</span>", word);
        Assert.DoesNotContain("class=\"cal\"", word);                        // 옛 날짜 쪽지(2026.11 / 5 / 화요일)
        Assert.Matches(@"<a class=""hb"" href=""/"">\s*홈으로</a>", word.Replace("\n", ""));   // 오른쪽 위 「홈으로」(집 그림 없음, 2026-12-30) → 첫 화면(/)(2026-11-27)
        Assert.Contains("data-fs=\"-1\"", word);
        Assert.Matches(@"/css/mission-mint\.[a-z0-9]+\.css", word);   // 민트 스타일
        var quiz = await c.GetStringAsync("/jamsil-kids/quiz");
        Assert.Contains("<span class=\"k\">오늘의 퀴즈</span>", quiz);
        Assert.Contains("id=\"qnote\"", quiz);                               // 「답을 먼저 골라 주세요」 안내
        Assert.Contains("답을 먼저 골라 주세요", quiz);
        Assert.DoesNotContain("답 제출하기 <em", quiz);                         // 화살표 없는 버튼 글자
    }

    [Fact]   // 하단 탭의 「팀보기」는 팀에 들지 않는 교사에게도 보인다(2026-11-27: 어떤 계정에서는 안 보이던 문제)
    public async Task 하단_탭_팀보기는_교사에게도_보인다()
    {
        var teacher = await Member("tabt1", Roles.Teacher);
        var html = await teacher.GetStringAsync("/jamsil-kids/word-mission");
        Assert.Matches(@"<nav class=""mh-tab""[\s\S]*href=""/jamsil-kids/family-team""[\s\S]*팀보기", html);
        var kid = await Member("tabk1", Roles.Participant);
        Assert.Matches(@"<nav class=""mh-tab""[\s\S]*href=""/jamsil-kids/family-team""[\s\S]*팀보기", await kid.GetStringAsync("/jamsil-kids/word-mission"));
    }

    [Fact]   // 성경미션 ☰ 메뉴 민트 통일(2026-11-28 시안 Menu): 「메인화면」이 「홈으로」 바로 아래, 지금 화면은 강조
    public async Task 성경미션_햄버거_메뉴는_메인화면이_홈으로_아래에_있고_현재_화면을_강조한다()
    {
        var c = await Member("mdr1", Roles.Participant);
        var html = await c.GetStringAsync("/jamsil-kids/word-mission");
        Assert.Contains("/css/mission-drawer", html);
        Assert.Contains("class=\"pdrawer tdr2 mdr\"", html);
        Assert.Matches(@"href=""/""[^>]*>(?:(?!</a>)[\s\S])*홈으로[\s\S]*href=""/jamsil-kids/welcome""[\s\S]*부서홈[\s\S]*<h2 class=""tdr2-g"">미션</h2>", html);
        Assert.Matches(@"<a class=""tdr2-r"" href=""/jamsil-kids/word-mission"" aria-current=""page"">[\s\S]*?미션홈", html);   // 보고 있는 화면은 강조
        Assert.Contains("class=\"tdr2-prof mdr-me\" href=\"/account\"", html);   // 맨 아래 프로필(사진 · 이름 · 소속 ›)
        Assert.Contains("GROW IN THE WORD", html);
    }

    [Fact]   // 읽음 표시 카드(2026-11-28 시안 B): 읽음 표시 → 「혼자 읽었어요」 자동 +1점 · 「부모님께」는 직접 +1점 · 취소하면 읽음 · 점수가 함께 되돌아간다
    public async Task 읽음_표시_카드는_읽음과_미션을_같이_바꾼다()
    {
        var c = await Member("cheolsu", Roles.Participant);
        var html = await c.GetStringAsync("/jamsil-kids/word");
        Assert.DoesNotContain("data-readcard", html);   // 읽음 표시 카드는 성경 읽기 화면(/read?from=word)에만 — 말씀 미션은 예전 그대로(2026-11-28 사용자)
        Assert.Contains("data-item=\"Word.Parent\"", html);
        var read0 = await c.GetStringAsync("/jamsil-kids/read?from=word");
        Assert.Contains("data-readcard", read0);
        Assert.Contains("이 페이지 읽음으로 표시", read0);
        Assert.Contains("data-item=\"Word.Parent\"", read0);   // 「부모님께」는 처음부터 눌러도 된다(잠금 없음)
        Assert.DoesNotContain("data-item=\"Word.Parent\" data-pt=\"1\" aria-pressed=\"false\" disabled", read0);
        Assert.Contains("/css/mission-mint", read0);   // 점수 팝업 모양(.okpop)
        var t = TokenRx().Match(html).Groups[1].Value;
        JsonElement J(HttpResponseMessage r) => JsonDocument.Parse(r.Content.ReadAsStringAsync().Result).RootElement;

        // 앞쪽 절만 읽음 표시 → 범위가 다 차지 않았으니 점수 없음
        var part = J(await Api(c, t, "/api/jamsil-kids/missions/word/read", new { date = "2027-01-05", on = true, book = 1, startChapter = 24, startVerse = 1, endChapter = 24, endVerse = 5 }));
        Assert.Equal((0, 9, 5), (part.GetProperty("pointsEarned").GetInt32(), part.GetProperty("readTotal").GetInt32(), part.GetProperty("readCount").GetInt32()));
        Assert.Empty(part.GetProperty("completedItems").EnumerateArray());

        // 나머지 절까지 읽음 표시 → 범위가 모두 읽혀 「혼자 읽었어요」 자동 +1점
        var all = J(await Api(c, t, "/api/jamsil-kids/missions/word/read", new { date = "2027-01-05", on = true, book = 1, startChapter = 24, startVerse = 6, endChapter = 24, endVerse = 9 }));
        Assert.Equal(1, all.GetProperty("pointsEarned").GetInt32());
        Assert.Equal(9, all.GetProperty("readCount").GetInt32());
        Assert.Contains("Word.Me", all.GetProperty("completedItems").EnumerateArray().Select(x => x.GetString()));
        var done = await c.GetStringAsync("/jamsil-kids/read?from=word");
        Assert.Contains("다 읽었어요!", done);
        Assert.Contains("✓ 표시됨", done);                              // 큰 버튼은 하나의 토글 — 켜지면 「✓ 표시됨」
        Assert.DoesNotContain("읽음 표시 취소", done);
        Assert.Contains("미션홈에도 반영돼요", done);
        Assert.Contains("class=\"mh-stamp ok\"", await c.GetStringAsync("/jamsil-kids/word-mission"));   // 미션홈 카드의 「완료」 도장
        var rd = await c.GetStringAsync("/jamsil-kids/read?from=word");
        Assert.Contains("data-readcount>9</span>절</b> 읽음", rd);                        // 성경 페이지도 같은 읽음 기록
        Assert.Contains("data-readcard", rd);
        Assert.Contains("class=\"sbar\"", rd);                      // 세부 화면 머리줄 · 말씀 미션 · 성경 읽기
        Assert.Contains("말씀 미션 · 성경 읽기", rd);
        Assert.Contains("<div class=\"rm-row\">", rd);                // 첫 줄: 오늘의 말씀 | 날짜 + 글자 크기(한 줄, 2026-11-28 시안)
        Assert.Matches(@"<b>오늘의 말씀</b>\s*<i aria-hidden=""true""></i><span>", rd);
        Assert.DoesNotContain("brd-k", rd);
        Assert.Contains("읽음 표시는 말씀 미션과 같은 기록이에요", rd);   // 하단 안내 A(2026-11-28): 안내 한 줄 + 버튼 3개 + 보조 문구
        Assert.Contains("class=\"rf-btns\"", rd);
        Assert.Contains(">말씀 미션</a>", rd);   // 「으로」 없이
        Assert.DoesNotContain("말씀 미션으로", rd);
        Assert.Contains("어디서 눌러도 함께 반영돼요", rd);
        Assert.DoesNotContain("brd-foot", rd);

        // 「부모님께 읽어드렸어요」는 직접 눌러 +1점(읽음은 그대로)
        var parent = J(await Api(c, t, "/api/jamsil-kids/missions/word", new { date = "2027-01-05", items = new[] { "Word.Parent" } }));
        Assert.Equal((1, 2), (parent.GetProperty("pointsEarned").GetInt32(), parent.GetProperty("seasonTotal").GetInt32()));

        // 읽음 표시 취소 → 읽음 · 「혼자」 · 「부모님께」 선택이 모두 꺼지고 점수도 함께 빠진다(2026-11-28)
        var undo = J(await Api(c, t, "/api/jamsil-kids/missions/word/read", new { date = "2027-01-05", on = false }));
        Assert.Equal((-2, 0), (undo.GetProperty("pointsEarned").GetInt32(), undo.GetProperty("readCount").GetInt32()));
        Assert.Empty(undo.GetProperty("completedItems").EnumerateArray());
        Assert.Contains("data-readcount>0</span>절</b> 읽음", await c.GetStringAsync("/jamsil-kids/read?from=word"));

        // 「부모님께」만 눌러도 오늘 범위 전체가 읽음 처리되고 미션이 완료된다. 취소하면 읽음도 풀린다
        var pOnly = J(await Api(c, t, "/api/jamsil-kids/missions/word", new { date = "2027-01-05", items = new[] { "Word.Parent" } }));
        Assert.Equal(9, pOnly.GetProperty("readCount").GetInt32());
        Assert.Equal(0, J(await Api(c, t, "/api/jamsil-kids/missions/undo", new { date = "2027-01-05", item = "Word.Parent" })).GetProperty("readCount").GetInt32());

        // 「혼자 읽었어요」를 직접 누르면 오늘 범위 전체가 읽음, 취소하면 읽음도 풀린다
        var me = J(await Api(c, t, "/api/jamsil-kids/missions/word", new { date = "2027-01-05", items = new[] { "Word.Me" } }));
        Assert.Equal(9, me.GetProperty("readCount").GetInt32());
        Assert.Contains("data-readcount>9</span>절</b> 읽음", await c.GetStringAsync("/jamsil-kids/read?from=word"));
        var off = J(await Api(c, t, "/api/jamsil-kids/missions/undo", new { date = "2027-01-05", item = "Word.Me" }));
        Assert.Equal(0, off.GetProperty("readCount").GetInt32());
        Assert.Contains("data-readcount>0</span>절</b> 읽음", await c.GetStringAsync("/jamsil-kids/read?from=word"));
    }

    [Fact]
    public async Task 미션_홈은_옛_모양으로_남은_미션과_달력을_보여준다()
    {
        // 2026-11-27 민트 시안: 환영 카드 → 나의 기록(링 · 최근 7일) → 오늘의 미션 2×2 → 이달 달력 → 하단 탭
        var c = await Member("cheolsu", Roles.Participant);
        var html = await c.GetStringAsync("/jamsil-kids/word-mission");
        Assert.Contains("김철수님,<br>안녕하세요", html);
        Assert.Contains("\"거룩한 습관 만들기\" 프로그램에 오심을 환영해요.", html);
        Assert.Contains("올해 총 포인트", html);
        Assert.Contains("네 가지 다 한 날", html);
        Assert.DoesNotContain("오늘 네 가지 모두 했어요", html);        // 축하 카드는 뺐다 — 「n / 4 완료」 막대로 대신(2026-11-27)
        Assert.DoesNotContain("이어온 날", html);                       // 네 칸 숫자 · 하루 최대는 뺐다(2026-11-27)
        Assert.Contains("<b>0</b> / 2 완료", html);                      // 말씀 · 퀴즈만 있는 날
        Assert.Contains("<span class=\"mh-stamp\">미완료</span>", html);   // 할 수 있는 미션은 동그란 「미완료」 도장(2026-11-28)
        Assert.DoesNotContain("읽기 ›", html);
        Assert.Contains("<span class=\"mh-dot\">01</span>", html);   // 번호는 두 자리
        Assert.Contains("class=\"mh-m off\"", html);                    // 콘텐츠 없는 기도 · 암송은 알약 없이 흐리게
        // 날짜를 눌러 그날 미션을 본다(오늘 이전 날짜는 ?date= 링크), 최근 7일 막대도 같은 링크
        Assert.Contains("?date=2027-01-04", html);
        Assert.Contains("class=\"mh-cal-g\"", html);
        Assert.Contains("class=\"mh-tab\"", html);                          // 아래 탭은 페이지 안(따라다니지 않음)
        Assert.Contains("가족·친구팀을 구성해 보세요", html);              // 팀이 없으면 만들기 안내 카드(0083)
    }
}
