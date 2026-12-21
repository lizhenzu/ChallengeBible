using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>로그인 전 첫 화면(2026-11-22 사용자 확정, ADR 0128) — 부서 홈과 같은 dodan 네이비 테마. 오늘 = 2027-01-05 (서울).</summary>
public class LandingTests : IClassFixture<WebApplicationFactory<Program>>
{
    private static readonly DateOnly Jan5 = new(2027, 1, 5);
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();

    public LandingTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.RemoveAll<TimeProvider>();
            s.AddSingleton<TimeProvider>(FixedTime.SeoulMorning());
        }));
        ContentSeed.Bible(_db);
    }

    private Task<string> Page() => _app.CreateClient().GetStringAsync("/");

    [Fact]
    public async Task 로그인_화면에는_로그인_밑에_첫_화면으로_가는_돌아가기_버튼이_있다()
    {
        var html = await _app.CreateClient().GetStringAsync("/account/login");   // 2026-12-15 사용자(시안 H): 설치한 앱에는 뒤로 버튼이 없다
        var login = html.IndexOf("class=\"btn p\">로그인</button>", StringComparison.Ordinal);
        var back = html.IndexOf("<a class=\"btn back\" href=\"/\">", StringComparison.Ordinal);
        Assert.True(login > 0 && back > login, "돌아가기는 로그인 버튼 바로 밑");
        var join = html.IndexOf("class=\"suf-join\"", StringComparison.Ordinal);
        Assert.True(join > back, "돌아가기 다음이 「아직 회원이 아니신가요? 회원가입」(2026-12-21 시안 1)");
        Assert.Contains("<span>아직 회원이 아니신가요?</span><a href=\"/account/signup\">회원가입</a>", html);
        var forgot = html.IndexOf("class=\"suf-forgot\" href=\"/account/recover\"", StringComparison.Ordinal);
        Assert.True(forgot > html.IndexOf("id=\"pw\"", StringComparison.Ordinal) && forgot < login, "비밀번호를 잊었어요는 비밀번호 칸 아래, 로그인 버튼 위");
        Assert.True(html.IndexOf("href=\"/account/admin-login\"", StringComparison.Ordinal) > join, "관리자 로그인은 맨 아래");
        // 2026-12-17 사용자: 예전 테스트 로그인 버튼 삭제. 2026-12-18 사용자: 「로그인(테스트)」는 이관 명단 로그인으로 다시(임시, ImportedLoginModel.Open)
        Assert.Equal(ChallengeBible.Web.Pages.Account.ImportedLoginModel.Open, html.Contains("href=\"/account/imported-login\">로그인(테스트)</a>"));
        Assert.DoesNotContain("/account/test-login", html);
        Assert.Contains("돌아가기</a>", html);
        Assert.Contains("성경말씀에<br>오신 걸 환영해요</h1>", html);   // 제목은 플랫폼 이름(성경미션 아님, 2026-12-15)
        Assert.DoesNotContain("성경미션에 오신 걸", html);
        Assert.DoesNotContain("\U0001F9EA", html);   // 시험관 이모지 없음(이모지 금지)
        var dump = Environment.GetEnvironmentVariable("CB_SCREENS_DIR");
        if (!string.IsNullOrEmpty(dump)) File.WriteAllText(Path.Combine(dump, "login.html"), html);
    }

    [Fact]
    public async Task 공용_말씀이_있어도_오늘의_말씀_카드는_없다_영구_삭제()
    {
        ContentSeed.Word(_db, Jan5);
        ContentSeed.Verse(_db, 1);
        ContentSeed.Prayer(_db, Jan5);
        var html = await Page();
        Assert.DoesNotContain("aria-label=\"오늘의 말씀\"", html);   // 2026-11-26 사용자: 오늘의 말씀 영구 삭제
        Assert.DoesNotContain("이번 주 암송", html);
        Assert.DoesNotContain("©", html);   // 2026-11-29 시안: 로그인 전에는 © 줄 없음
    }

    [Fact]
    public async Task 머리말은_교회_날짜_로그인이고_로그인_전에는_햄버거_메뉴가_없다()
    {
        var html = await Page();
        Assert.Contains("<small>대한예수교장로회</small>", html);
        Assert.Contains("href=\"https://www.saenae.org/\" target=\"_blank\" rel=\"noopener\"", html);
        Assert.DoesNotContain("class=\"vb-today\"", html);   // 2026-11-29 시안: 손님에게는 날짜가 없다
        Assert.DoesNotContain("class=\"today-r\"", html);
        Assert.DoesNotContain("class=\"vb-dd\"", html);
        Assert.Contains("<p class=\"dh-hi\"><span class=\"dh-g\">안녕하세요</span></p>", html);   // 이름 없는 인사말
        Assert.DoesNotContain("class=\"vb-date\"", html);
        Assert.Contains("<a class=\"who\" href=\"/account/login\"", html);   // 오른쪽 위: 사람 아이콘 + 「로그인」
        Assert.Contains("<span>로그인</span>", html);
        Assert.Contains("class=\"rc\"", html);                         // 링 자리에 클로버 + 「포인트 도전!!!」
        Assert.Contains("포인트 도전<i class=\"e1\">!</i>", html);
        Assert.Contains("class=\"lf-foot\"", html);   // 2026-12-15 사용자: 맨 아래는 작은 푸터 한 줄(시안 A1)
        Assert.Contains(">메인화면</a>", html);                              // 아래 두 링크(로그인 전 · 후 같음)
        Assert.Contains(">불편사항 접수</a>", html);
        Assert.Contains(">앱 설치</a>", html);   // 설치 띠 + 주소
        Assert.DoesNotContain("개선사항 · 불편사항 접수", html);   // 큰 상자 두 개 · 설치 띠는 푸터로 모았다
        Assert.Contains("<p class=\"lf-addr\">서울특별시 송파구 석촌호수로 102</p>", html);
        Assert.DoesNotContain("data-pnav-open", html);     // 로그인 전에는 ☰ 가 없다(2026-11-25 사용자)
        Assert.DoesNotContain("id=\"pnav\"", html);
    }

    [Fact]
    public async Task 부서_덮어쓰기_말씀은_보이지_않고_공용이_없으면_카드를_숨긴다()
    {
        var kids = InMemoryDb.SeedTenant(_db, "jamsil-kids", "JSKIDS");
        ContentSeed.Word(_db, Jan5, kids.Id, title: "부서만의 말씀");
        var html = await Page();
        Assert.DoesNotContain("aria-label=\"오늘의 말씀\"", html);
        Assert.DoesNotContain("부서만의 말씀", html);
    }

    [Fact]
    public async Task 숫자는_모든_부서_합계만_보이고_부서_이름은_없다()
    {
        var a = InMemoryDb.SeedTenant(_db, "jamsil-kids", "JSKIDS");
        var b = InMemoryDb.SeedTenant(_db, "jamsil-elem", "JSELEM");
        string Acc(string e) => InMemoryDb.SeedAccount(_db, e + "@example.com", e).UserName!;
        var k1 = Acc("k1"); var k2 = Acc("k2"); var k3 = Acc("k3");
        InMemoryDb.SeedMembership(_db, a.Id, k1, MembershipStatus.Approved, Roles.Participant);
        InMemoryDb.SeedMembership(_db, b.Id, k1, MembershipStatus.Approved, Roles.Participant);
        InMemoryDb.SeedMembership(_db, b.Id, k2, MembershipStatus.Approved, Roles.Participant);
        InMemoryDb.SeedMembership(_db, b.Id, k3, MembershipStatus.Requested, Roles.Participant);
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.MissionActivities.Add(new MissionActivity { TenantId = a.Id, UserName = k1, MissionItem = "Word.Me", MissionDate = Jan5, Points = 1, PerformedAt = new DateTime(2027, 1, 4, 23, 0, 0, DateTimeKind.Utc) });
            var at = new DateTime(2027, 1, 4, 23, 30, 0, DateTimeKind.Utc);
            raw.ReadingChapterReads.Add(new ReadingChapterRead { UserName = k1, RoundNo = 1, BookId = 1, Chapter = 1, ReadAt = at });
            raw.ReadingChapterReads.Add(new ReadingChapterRead { UserName = k2, RoundNo = 1, BookId = 1, Chapter = 1, ReadAt = at });
            raw.ReadingChapterReads.Add(new ReadingChapterRead { UserName = k2, RoundNo = 1, BookId = 1, Chapter = 2, ReadAt = new DateTime(2026, 12, 30, 0, 0, 0, DateTimeKind.Utc) });
            raw.SaveChanges();
        }
        var html = await Page();
        Assert.DoesNotContain("올해 함께 읽은 성경", html);      // 현황 카드는 첫 화면에서 지웠다(2026-11-24 사용자)
        Assert.DoesNotContain("함께하는 부서", html);
        Assert.DoesNotContain("잠실새내교회 유년부", html);
        Assert.DoesNotMatch(@"(?<![-\w])k1\b", html);
    }

    [Fact]
    public async Task 네_프로그램과_로그인_가입이_보이고_관리자_로그인은_로그인_화면에만_있다()
    {
        var html = await Page();
        Assert.Contains("<b>성경미션</b>", html);
        Assert.Contains("<b>성경통독</b>", html);
        Assert.Contains("<b>성경필사</b>", html);
        Assert.Contains("<b>365축복기도</b>", html);
        Assert.Contains("<a class=\"who\" href=\"/account/login\"", html);   // 로그인은 사람 아이콘 + 글자
        Assert.DoesNotContain("class=\"lp-login\"", html);                          // 큰 로그인 카드는 없앴다
        Assert.Contains("<a class=\"dh-item dh-k1\" href=\"/account/login\"", html);      // 미션 칸도 로그인
        Assert.DoesNotContain("관리자 로그인", html);                    // 2026-11-24 사용자: 첫 화면 맨 아래 「관리자 · 부서 대표 학생 로그인」 상자를 지우고
        Assert.DoesNotContain("href=\"/account/admin-login\"", html);   // 플랫폼 관리자는 로그인 화면(/account/login)에만
    }
}
