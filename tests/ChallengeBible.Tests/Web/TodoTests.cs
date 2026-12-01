using System.Net;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>
/// 오늘 할 일(ADR 0100, 확정 시안 오늘할일, R-309 ~ R-312): 로그인 직후 할 일이 있으면 할 일 화면으로(안 보기 기간 제외), 선물은 선물 그룹(관리자 · 부장 부감 서기 · 지도 · 선물 담당)
/// 누구나 사고(구매자 표시) 누구나 전하고 [전달 완료]면 사라진다. 누가 보나 = 부서 규칙 → 공통 규칙 → 기본값. 오늘 = 2027-01-05(화, 서울).
/// </summary>
public partial class TodoTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();
    private readonly Tenant _kids;
    private readonly int _teacherMembership;

    public TodoTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.RemoveAll<TimeProvider>();
            s.AddSingleton<TimeProvider>(FixedTime.SeoulMorning());
        }));
        _kids = InMemoryDb.SeedTenant(_db, "kids", "KIDS01");
        var kid = InMemoryDb.SeedMembership(_db, _kids.Id, InMemoryDb.SeedAccount(_db, "dongseok@example.com", "권동석").UserName!, MembershipStatus.Approved, Roles.Participant).UserName;
        InMemoryDb.SeedMembership(_db, _kids.Id, InMemoryDb.SeedAccount(_db, "admin@example.com", "윤동호").UserName!, MembershipStatus.Approved, Roles.Teacher, Roles.TenantAdmin);
        InMemoryDb.SeedMembership(_db, _kids.Id, InMemoryDb.SeedAccount(_db, "boo@example.com", "박부장").UserName!, MembershipStatus.Approved, Roles.Teacher);
        InMemoryDb.SeedMembership(_db, _kids.Id, InMemoryDb.SeedAccount(_db, "teacher@example.com", "김선생").UserName!, MembershipStatus.Approved, Roles.Teacher);
        using var raw = InMemoryDb.Raw(_db);
        foreach (var u in raw.Users) u.PasswordHash = new PasswordHasher<AppUser>().HashPassword(u, "1234");
        var booId = raw.Users.Single(u => u.Email == "boo@example.com").Id;
        raw.DeptRoles.Single(d => d.UserId == booId).RoleCode = "T1005";   // 부장(임원)
        var tId = raw.Users.Single(u => u.Email == "teacher@example.com").Id;
        _teacherMembership = raw.DeptRoles.Single(d => d.UserId == tId).Id;
        var item = new GiftItem { Name = "레고 블록", Price = 15000, CoupangUrl = "https://www.coupang.com/vp/products/1", Status = GiftItemStatus.Active };
        raw.GiftItems.Add(item);
        raw.SaveChanges();
        raw.Gifts.Add(new Gift { TenantId = _kids.Id, Kind = GiftKinds.Personal, Year = 2027, UserName = kid, SourceKey = "P1", MaxAmount = 20000, GiftItemId = item.Id,
            ItemName = "레고 블록", ItemPrice = 15000, State = GiftStates.Picked, PickedUtc = new DateTime(2026, 12, 30, 1, 0, 0, DateTimeKind.Utc), CreatedUtc = new DateTime(2026, 12, 30) });
        raw.SaveChanges();
    }

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private async Task<HttpClient> Login(string email)
    {
        var c = _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        await c.PostAsync("/account/login", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = TokenRx().Match(await c.GetStringAsync("/account/login")).Groups[1].Value, ["Email"] = email, ["Password"] = "1234",
        }));
        return c;
    }

    private static async Task<HttpResponseMessage> Post(HttpClient c, string handler, Dictionary<string, string> form)
    {
        form["__RequestVerificationToken"] = TokenRx().Match(await c.GetStringAsync("/kids/todo")).Groups[1].Value;
        return await c.PostAsync($"/kids/todo?handler={handler}", new FormUrlEncodedContent(form));
    }

    private long GiftId() { using var raw = InMemoryDb.Raw(_db); return raw.Gifts.Single().Id; }

    [Fact]
    public async Task R309_로그인_직후_할_일이_있으면_한_번_할_일_화면으로_안_보기를_고르면_그동안은_홈으로()
    {
        var boo = await Login("boo@example.com");
        Assert.Equal("/kids/todo", (await boo.GetAsync("/kids")).Headers.Location!.OriginalString);   // 로그인 직후 한 번
        Assert.Equal(HttpStatusCode.OK, (await boo.GetAsync("/kids")).StatusCode);                      // 두 번째부터는 홈
        var page = await boo.GetStringAsync("/kids/todo");
        Assert.Contains("홈으로", page);
        Assert.Contains("오늘 안 보기", page);
        Assert.Contains("한 달", page);

        Assert.Equal("/kids", (await Post(boo, "Snooze", new() { ["days"] = "3" })).Headers.Location!.OriginalString);
        using (var raw = InMemoryDb.Raw(_db)) Assert.Equal(new DateOnly(2027, 1, 8), raw.UserSettings.Single(s => s.UserName == "boo").TodoSnoozedUntil);
        var again = await Login("boo@example.com");
        Assert.Equal(HttpStatusCode.OK, (await again.GetAsync("/kids")).StatusCode);   // 안 보기 기간: 할 일은 남아도 홈으로
        Assert.Contains("</i></span>권동석</span>", await again.GetStringAsync("/kids/todo"));   // 할 일은 ☰ 에서 그대로

        var kid = await Login("dongseok@example.com");
        Assert.Equal(HttpStatusCode.OK, (await kid.GetAsync("/kids")).StatusCode);   // 할 일이 없는 학생은 홈
    }

    [Fact]
    public async Task R309_플랫폼_관리자가_가장으로_들어가도_로그인처럼_할_일이_있으면_한_번_할_일_화면으로()
    {
        var op = InMemoryDb.SeedAccount(_db, "operator@example.com", "운영자");
        InMemoryDb.AddRole(_db, op.Id, IdentityRoles.SuperAdmin);
        string booId;
        using (var raw = InMemoryDb.Raw(_db))
        {
            var row = raw.Users.Single(u => u.Id == op.Id);
            row.PasswordHash = new PasswordHasher<AppUser>().HashPassword(row, "1234");
            raw.SaveChanges();
            booId = raw.Users.Single(u => u.Email == "boo@example.com").UserName!;   // 계정 찾기의 id = 아이디
        }
        var c = await Login("operator@example.com");
        await c.GetAsync("/platform");   // 운영자 자신의 로그인 직후 한 번은 소모
        var token = TokenRx().Match(await c.GetStringAsync($"/platform/accounts?id={booId}")).Groups[1].Value;
        var go = await c.PostAsync($"/platform/accounts?handler=Impersonate&id={booId}", new FormUrlEncodedContent(new Dictionary<string, string> { ["__RequestVerificationToken"] = token }));
        Assert.Equal(HttpStatusCode.Redirect, go.StatusCode);
        Assert.Equal("/kids/todo", (await c.GetAsync("/kids")).Headers.Location!.OriginalString);   // 가장도 로그인 직후처럼
        Assert.Equal(HttpStatusCode.OK, (await c.GetAsync("/kids")).StatusCode);                      // 두 번째부터는 홈
    }

    [Fact]
    public async Task R310_선물은_카드에서_보기만_하고_관리_선물_처리로_이동해_사고_전하면_사라진다()
    {
        var boo = await Login("boo@example.com");
        var page = await boo.GetStringAsync("/kids/todo");
        Assert.Contains("</i></span>권동석</span>", page);
        Assert.Contains("<span class=\"cf-cost\">15,000원</span>", page);                       // 이름 · 금액(대지 01 4-2)
        Assert.Contains("<span class=\"cf-gn\">레고 블록 사기</span>", page);                       // 지금 할 일
        Assert.Contains("<span class=\"cf-k per\">성경미션 선물<i>(개인)</i></span>", page);      // 종류 배지
        Assert.Matches("구매 · [3-9]일째 아무도 안 삼", page);                                      // 12/30 고름 → 1/5, 3일 넘음(타임라인 기한 지남 줄)
        Assert.Contains("class=\"cf-tlr late\"", page);
        Assert.DoesNotContain("구매 완료</button>", page);   // 카드에서는 처리하지 않는다
        Assert.DoesNotContain("🎁", page);                 // 이모지 없음(2026-11-16 사용자)
        var teacher = await Login("teacher@example.com");
        Assert.DoesNotContain("레고 블록", await teacher.GetStringAsync("/kids/todo"));   // 일반 교사(업무 없음)

        var admin = await Login("admin@example.com");
        var id = GiftId();
        var adminPage = await admin.GetStringAsync("/kids/todo");
        Assert.Contains($"href=\"/kids/admin/gifts?s=buy&amp;hit={id}#g{id}\">선물 처리로 이동</a>", adminPage);   // 6-1: 구매 대상 칸 + 그 카드 펼침
        Assert.Contains("<a class=\"cf-hs\" href=\"/kids/admin/gifts\"", adminPage);                                 // 히어로 건수 → 기본 칸
        var hit = await admin.GetStringAsync($"/kids/admin/gifts?s=buy&hit={id}");
        Assert.Contains("<p>챙길 아이에서 왔어요 · 권동석</p><a href=\"/kids/admin/gifts?s=buy\">전체 보기 ›</a>", hit);   // 6-2 ① 돌아갈 길
        Assert.Contains($"class=\"cf-row hit\" id=\"g{id}\"", hit);                                                    // 6-2 ② 그 카드만 펼침
        Assert.Contains("<span class=\"cf-flag\">여기로 왔어요</span>", hit);
        Assert.Contains("class=\"cf-tl\"", hit);                                                                        // 도착 카드에는 타임라인
        Assert.Contains("class=\"cf-fs dn\" href=\"/kids/admin/gifts?s=pick\"", hit);                                    // 지나온 단계
        Assert.Contains("class=\"cf-fs on\" href=\"/kids/admin/gifts?s=buy\" aria-current=\"step\"><i>2</i>구매 대상<b>1</b>", hit);
        // 머리줄 표준(☰ + 행정업무 › 선물 처리 + 홈으로)
        Assert.Contains("data-pnav-open", hit);
        Assert.Contains("<a class=\"par\" href=\"/kids/office\">행정업무</a>", hit);
        Assert.Contains("class=\"cur\">선물 처리</b>", hit);
        Assert.Contains("href=\"/kids/admin/gifts\" aria-current=\"page\"", hit);
        await GiftMove(admin, id, "Purchase");
        var after = await boo.GetStringAsync("/kids/todo");
        Assert.Contains("</i></span>권동석</span>", after);
        Assert.Contains("<span class=\"cf-gn\">레고 블록 전달하기</span>", after);                  // 처리하면 챙길 아이의 같은 건 카드도 바뀐다
        Assert.Contains("<b>전달할 차례</b>", after);
        Assert.Matches("<b>구매 완료</b><em>윤동호</em>", after);                                   // 한 일 줄: 단계 · 누가
        await GiftMove(admin, id, "Deliver");
        Assert.DoesNotContain("레고 블록", await boo.GetStringAsync("/kids/todo"));
        using var raw = InMemoryDb.Raw(_db);
        Assert.Equal(GiftStates.Delivered, raw.Gifts.Single().State);
    }

    private static async Task GiftMove(HttpClient c, long id, string act)
    {
        var tok = TokenRx().Match(await c.GetStringAsync($"/kids/admin/gifts?s={(act == "Deliver" ? "give" : "buy")}")).Groups[1].Value;
        var r = await c.PostAsync("/kids/admin/gifts?handler=Move", new FormUrlEncodedContent(new Dictionary<string, string> { ["__RequestVerificationToken"] = tok, ["id"] = id.ToString(), ["act"] = act }));
        Assert.Contains($"ok={act}", r.Headers.Location?.OriginalString ?? r.StatusCode.ToString());
    }

    [Fact]
    public async Task R311_교사에게_선물_담당_업무를_맡기면_선물_일이_뜨고_관리자가_된다()
    {
        var admin = await Login("admin@example.com");
        var token = TokenRx().Match(await admin.GetStringAsync($"/kids/admin/members/{_teacherMembership}")).Groups[1].Value;
        await admin.PostAsync($"/kids/admin/members/{_teacherMembership}?handler=Duty", new FormUrlEncodedContent(new Dictionary<string, string> { ["__RequestVerificationToken"] = token, ["key"] = TodoRoles.GiftTag, ["on"] = "true" }));
        using (var raw = InMemoryDb.Raw(_db)) Assert.Single(raw.MemberTags.Where(t => t.Tag == TodoRoles.GiftTag));
        var detail = await admin.GetStringAsync($"/kids/admin/members/{_teacherMembership}");
        Assert.Contains("✓ 선물 담당", detail);
        Assert.Contains("부서 관리자 · 업무 \"선물 담당\" 때문", System.Net.WebUtility.HtmlDecode(detail));
        var teacher = await Login("teacher@example.com");
        Assert.Contains("</i></span>권동석</span>", await teacher.GetStringAsync("/kids/todo"));
    }

    [Fact]
    public async Task 챙길_아이_화면은_히어로_섹션_카드_자동으로_열지_않기로_이루어진다()
    {
        // 디자인 캔버스 대지 01 · 02 확정본(2026-12-01): 행정업무 > 챙길 아이 · 히어로(이번 주 챙길 아이 · 건수) · 섹션(선물 · 승인 · 생일) · 카드 · 타임라인(목록이라 접힘, 7장 ⑤)
        var boo = await Login("boo@example.com");
        var page = await boo.GetStringAsync("/kids/todo");
        Assert.Contains("<b>챙길 아이</b>", page);
        Assert.Contains("<h1>이번 주 챙길 아이</h1>", page);
        Assert.Contains("<p>1월 5일 화요일 · ", page);
        Assert.Contains("<div class=\"cf-hs\"><b>1</b><span>건 남음</span></div>", page);                     // 관리자가 아니면 숫자만(이동 없음)
        Assert.Contains("<h2 class=\"cf-sec\" id=\"s-gift\">선물 <b>1</b></h2>", page);
        Assert.DoesNotContain("id=\"s-approve\"", page);                                                   // 빈 섹션은 없다
        Assert.DoesNotContain("출석", page[page.IndexOf("<main class=\"cf tn-main\"", StringComparison.Ordinal)..]);   // 출석 할 일 없음(죽은 코드 정리, 2026-12-01)
        Assert.Contains("<span class=\"cf-k per\">성경미션 선물<i>(개인)</i></span>", page);   // 종류 배지
        Assert.Contains("<span class=\"cf-gn\">레고 블록 사기</span>", page);   // 지금 할 일
        Assert.Contains("<summary><span class=\"op\">진행 보기 ▾</span>", page);                              // 타임라인은 접힘
        Assert.Contains("<div class=\"cf-now\"><span>지금 · 1/5 화</span><i></i></div>", page);               // 「지금」 띠
        Assert.Contains("선물 처리는 부서 관리자만 열 수 있어요", page);                                          // 비관리자: 이동 버튼 대신 자물쇠
        Assert.DoesNotContain("선물 처리로 이동", page);
        Assert.Contains("<summary>로그인할 때 자동으로 열지 않기 ▾</summary>", page);
        Assert.Contains("name=\"days\" value=\"30\">한 달</button>", page);

        // 테마 규칙(2장): todo-new.css 는 리터럴 색 없이 theme.css 변수만, 노랑은 카톡 버튼에만, 그림자는 주 버튼 · 팝업만
        var css = await boo.GetStringAsync("/css/todo-new.css");
        Assert.DoesNotMatch("#[0-9A-Fa-f]{3,8}\\b|rgba?\\(", css);
        var care = await boo.GetStringAsync("/css/care.css");
        Assert.DoesNotMatch("#[0-9A-Fa-f]{3,8}\\b|rgba?\\(", care);
        Assert.Equal(2, System.Text.RegularExpressions.Regex.Matches(care, "box-shadow: var\\(--sh-(btn|modal)\\)").Count);
        Assert.Equal(2, System.Text.RegularExpressions.Regex.Matches(care, "\\.cf-(b\\.k|m-kk) \\{[^}]*background: var\\(--kk\\)").Count);   // 카톡 버튼(카드 · 팝업)에만
        Assert.Equal(2, System.Text.RegularExpressions.Regex.Matches(care, "var\\(--kk\\)").Count);
        var theme = await boo.GetStringAsync("/css/theme.css");
        Assert.Contains(".ds {", theme);                                                                        // 사이트 공통 변수와 부딪치지 않게 .ds 안에만
        Assert.DoesNotContain(":root", theme);
    }

    // ── 선물 대상 아이별 카드의 세로 시간표(확정 시안 M4, 2026-11-29) ──
    private static readonly TimeZoneInfo Seoul = TimeZoneInfo.FindSystemTimeZoneById("Asia/Seoul");
    private static DateTime Utc(int d, int h) => new(2026, 11, d, h, 0, 0, DateTimeKind.Utc);

    [Fact]
    public void 시간표는_한_일_지금_줄_할_일_예정을_차례로_내고_예정은_한_줄이다()
    {
        // 링크로 고르는 선물(계정 없음): 선물 대상 ✓ → 링크 보낼 차례(지금) → 아이가 고를 차례(~기한) → 예정 구매 · 전달
        var steps = new List<TimelineStep> { new("선물 대상", "d", Utc(24, 0), "자동"), new("링크 보낼 차례", "now"), new("아이가 고를 차례", "todo"), new("구매", "todo"), new("전달", "todo") };
        var (rows, done, todo) = TodoCardFmt.Rows(steps, new DateOnly(2026, 12, 5), true, null, "선물 담당", "지금 · 11월 29일 주일", Seoul, false);
        Assert.Equal((1, 3), (done, todo));                                                                  // 한 일 1 · 할 일 3
        Assert.Equal(["d", "mark", "now", "now", "plan"], rows.Select(r => r.Kind).ToArray());
        Assert.Equal(("11/24", "09:00", "선물 대상이 됐어요", "자동"), (rows[0].Left, rows[0].Left2, rows[0].Title, rows[0].Sub));   // 영역 시간대(서울) 시각
        Assert.Equal(("지금", "링크 보낼 차례", "할 사람 선물 담당"), (rows[2].Left, rows[2].Title, rows[2].Sub));
        Assert.Equal(("~12/5", "아이가 고를 차례", "부모님 링크로"), (rows[3].Left, rows[3].Title, rows[3].Sub));   // 링크를 아직 안 보냈다
        Assert.Equal(("예정", "구매 · 전달", "고른 뒤"), (rows[4].Left, rows[4].Title, rows[4].Sub));

        // 3일 넘게 아무도 안 삼
        var late = new List<TimelineStep> { new("선물 대상", "d", Utc(20, 1), "자동"), new("아이가 고름", "d", Utc(20, 1), "박하준"), new("구매 · 8일째 아무도 안 삼", "late"), new("전달", "todo") };
        var (lr, ld, lt) = TodoCardFmt.Rows(late, null, false, null, "선물 담당", "지금", Seoul, false);
        Assert.Equal((2, 2), (ld, lt));
        Assert.Equal(("late", "8일째", "구매할 차례", "아무도 안 삼 · 할 사람 선물 담당"), (lr[3].Kind, lr[3].Left, lr[3].Title, lr[3].Sub));
        Assert.Equal(("plan", "전달", "구매한 뒤"), (lr[4].Kind, lr[4].Title, lr[4].Sub));
        // 고르는 기한이 지남
        var exp = TodoCardFmt.Rows([new("선물 대상", "d", Utc(20, 1), "자동"), new("고르는 기한이 지났어요", "late")], new DateOnly(2026, 11, 25), false, null, "선물 담당", "지금", Seoul, true).Rows;
        Assert.Equal(("지남", "부서 관리자가 다시 열 수 있어요"), (exp[2].Left, exp[2].Sub));
        // 완독 선물: 선물 대상 줄 뒤에 종류
        Assert.Equal("선물 대상이 됐어요 · 완독", TodoCardFmt.Rows([new("선물 대상", "d", Utc(27, 1), "자동")], null, false, "완독", "역할", "지금", Seoul, false).Rows[0].Title);
    }

    [Fact]
    public void 프로그램_칸과_세부_글자는_선물_종류를_따른다()
    {
        Assert.Equal(["성경미션", "성경미션", "성경미션", "성경통독", "성경필사", "부서", "부서", "부서"],
            new[] { GiftKinds.Personal, GiftKinds.Family, GiftKinds.Friend, GiftKinds.Reading, GiftKinds.Copy, GiftKinds.Birthday, GiftKinds.Newcomer, GiftKinds.Invite }.Select(TodoCardFmt.Program).ToArray());
        GiftOrderRow Row(string kind, int stage = 0, int? points = null) => new(1, kind, GiftStates.Open, "이름", null, null, "", 0, false, points, null, DateTime.UtcNow, null, null, null, 2026, stage);
        Assert.Equal("1,000점", TodoCardFmt.Detail(Row(GiftKinds.Personal, points: 1000), 4));
        Assert.Equal("2,000점 단계", TodoCardFmt.Detail(Row(GiftKinds.Family, 2000), 4));
        Assert.Equal("3,000점 단계", TodoCardFmt.Detail(Row(GiftKinds.Friend, 3000), 4));
        Assert.Equal("2독", TodoCardFmt.Detail(Row(GiftKinds.Reading) with { Round = 2 }, 4));
        Assert.Equal("생일 12/10", TodoCardFmt.Detail(Row(GiftKinds.Birthday) with { Birthday = new DateOnly(2026, 12, 10) }, 4));
        Assert.Equal("4번째 출석", TodoCardFmt.Detail(Row(GiftKinds.Newcomer), 4));
        Assert.Equal("고성윤을 데려옴", TodoCardFmt.Detail(Row(GiftKinds.Invite) with { About = "고성윤" }, 4));
    }

    [Fact]
    public async Task R312_누가_보나는_부서_규칙이_먼저고_따름이면_공통_규칙()
    {
        var admin = await Login("admin@example.com");
        Assert.Contains("공통 규칙 따름", await admin.GetStringAsync("/kids/admin/todo"));
        var form = new List<KeyValuePair<string, string>> { new("__RequestVerificationToken", TokenRx().Match(await admin.GetStringAsync("/kids/admin/todo")).Groups[1].Value), new("mode", "custom") };
        foreach (var k in TodoKinds.All) foreach (var r in TodoRoles.Default(k).Where(r => !(k == TodoKinds.Gift && r == TodoRoles.Officer))) form.Add(new($"r_{k}", r));   // 선물에서 부장 · 부감 · 서기 빼기
        await admin.PostAsync("/kids/admin/todo", new FormUrlEncodedContent(form));
        using (var raw = InMemoryDb.Raw(_db)) Assert.Equal(TodoKinds.All.Length, raw.TodoRules.Count(r => r.TenantId == _kids.Id));
        var boo = await Login("boo@example.com");
        Assert.DoesNotContain("레고 블록", await boo.GetStringAsync("/kids/todo"));

        var back = new Dictionary<string, string> { ["__RequestVerificationToken"] = TokenRx().Match(await admin.GetStringAsync("/kids/admin/todo")).Groups[1].Value, ["mode"] = "common" };
        await admin.PostAsync("/kids/admin/todo", new FormUrlEncodedContent(back));   // 공통 규칙 따름 → 부서 줄 지움
        using (var raw = InMemoryDb.Raw(_db)) Assert.Empty(raw.TodoRules);
        Assert.Contains("</i></span>권동석</span>", await boo.GetStringAsync("/kids/todo"));
    }

    [Fact]
    public async Task R312_다른_부서의_규칙은_이_부서_할_일에_섞이지_않는다()
    {
        // 테넌트 격리(D20, 2026-12-01 개발 지시서 8장 ②): 다른 부서가 선물 일을 아무에게도 안 보이게 해도 이 부서는 공통 규칙 그대로
        var other = InMemoryDb.SeedTenant(_db, "youth", "YOUTH1");
        using (var raw = InMemoryDb.Raw(_db))
        {
            foreach (var k in TodoKinds.All) raw.TodoRules.Add(new TodoRule { TenantId = other.Id, Kind = k, Roles = TodoRoles.Homeroom, UpdatedUtc = DateTime.UtcNow });
            raw.SaveChanges();
        }
        var boo = await Login("boo@example.com");
        Assert.Contains("</i></span>권동석</span>", await boo.GetStringAsync("/kids/todo"));
        Assert.Contains("공통 규칙 따름", await (await Login("admin@example.com")).GetStringAsync("/kids/admin/todo"));
    }

    [Fact]
    public async Task R312_플랫폼_관리자는_부서_현황을_보기만_한다()
    {
        var op = InMemoryDb.SeedAccount(_db, "operator@example.com", "운영자");
        InMemoryDb.AddRole(_db, op.Id, IdentityRoles.SuperAdmin);
        using (var raw = InMemoryDb.Raw(_db)) { raw.Users.Single(u => u.Id == op.Id).PasswordHash = new PasswordHasher<AppUser>().HashPassword(raw.Users.Single(u => u.Id == op.Id), "1234"); raw.SaveChanges(); }
        var c = await Login("operator@example.com");
        var todo = await c.GetStringAsync("/platform/todo");   // 2026-11-21: 오늘 할 일은 내 할 일만, 부서 현황 · 공통 규칙은 따로
        Assert.Contains("href=\"/platform/depttodostatus\"", todo);
        Assert.DoesNotContain("공통 규칙 · 누가 보나", todo);
        Assert.DoesNotContain("🎁 사 주세요", todo);
        var page = await c.GetStringAsync("/platform/depttodostatus");
        Assert.Contains("부서 현황", page);
        Assert.Contains("🎁 사 주세요 1 · 1건은 3일 넘음", page);
        Assert.Contains("밀림 1", page);
        Assert.DoesNotContain("구매 완료", page);   // 처리 버튼 없음
        var rules = await c.GetStringAsync("/platform/todorules");
        Assert.Contains("공통 규칙 · 누가 보나", rules);
        Assert.Contains("공통 규칙 저장", rules);
        var menu = await c.GetStringAsync("/platform/todo");
        Assert.Contains("오늘 할 일(부서)", menu);
        Assert.Contains("할 일 공통 규칙", menu);
    }
}
