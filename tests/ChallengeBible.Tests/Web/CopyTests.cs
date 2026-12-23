using System.Net;
using System.Text.Json;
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
/// 도전!!!성경필사(ADR 0099, 확정 시안 성경필사, R-305 ~ R-308): 부서가 켜면 생기는 세 번째 프로그램. 본문을 따라 쳐서 한 절씩 채우고(글자만 비교),
/// 같은 절은 번역이 달라도 한 번, 학생이 신약 · 구약을 다 쓰면 완필 선물. 시험 성경: 창세기 1장 2절(구약) · 요한복음 3장 2절 · 요한계시록 22장 1절(신약). 오늘 = 2027-01-05(서울).
/// </summary>
public partial class CopyTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();
    private readonly Tenant _kids;
    private readonly string _kid, _teacher;

    public CopyTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.RemoveAll<TimeProvider>();
            s.AddSingleton<TimeProvider>(FixedTime.SeoulMorning());
        }));
        _kids = InMemoryDb.SeedTenant(_db, "kids", "KIDS01");
        _kid = InMemoryDb.SeedMembership(_db, _kids.Id, InMemoryDb.SeedAccount(_db, "dongseok@example.com", "권동석").UserName!, MembershipStatus.Approved, Roles.Participant).UserName;
        _teacher = InMemoryDb.SeedMembership(_db, _kids.Id, InMemoryDb.SeedAccount(_db, "admin@example.com", "윤동호").UserName!, MembershipStatus.Approved, Roles.Teacher, Roles.TenantAdmin).UserName;
        using var raw = InMemoryDb.Raw(_db);
        foreach (var u in raw.Users) u.PasswordHash = new PasswordHasher<AppUser>().HashPassword(u, "1234");
        void Ch(byte book, short ch, params string[] krv)
        {
            raw.BibleChapters.Add(new BibleChapter { BookId = book, Chapter = ch, VerseCount = (short)krv.Length });
            for (short v = 1; v <= krv.Length; v++)
            {
                raw.BibleVerses.Add(new BibleVerse { TranslationId = 1, BookId = book, Chapter = ch, Verse = v, Text = krv[v - 1] });
                raw.BibleVerses.Add(new BibleVerse { TranslationId = 2, BookId = book, Chapter = ch, Verse = v, Text = $"쉬운 글 {book} {ch} {v}" });
                raw.BibleVerses.Add(new BibleVerse { TranslationId = 3, BookId = book, Chapter = ch, Verse = v, Text = $"Easy Text, {book}:{ch}:{v}!" });
            }
        }
        Ch(1, 1, "태초에 시험이 있으니라.", "둘째 절이라");
        Ch(43, 3, "하나님이 세상을 이처럼 사랑하사, 시험하시니라.", "\"믿는 자\"는 기뻐하리라!");
        Ch(66, 22, "아멘 주 예수여 오시옵소서.");
        raw.GiftItems.Add(new GiftItem { Name = "필사 노트", Price = 9000, CoupangUrl = "https://www.coupang.com/vp/products/1", Status = GiftItemStatus.Active });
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

    private void TurnOn(bool on = true)
    {
        using var raw = InMemoryDb.Raw(_db);
        raw.Tenants.Single(t => t.Id == _kids.Id).CopyEnabled = on;
        raw.SaveChanges();
    }

    private static async Task<JsonElement> Save(HttpClient c, byte book, short ch, short v, string tr, string typed)
    {
        var page = await c.GetStringAsync($"/kids/copy/write/{book}/{ch}");
        var res = await c.PostAsync($"/kids/copy/write/{book}/{ch}?handler=Save", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = TokenRx().Match(page).Groups[1].Value, ["book"] = book.ToString(), ["chapter"] = ch.ToString(), ["verse"] = v.ToString(),
            ["translation"] = tr, ["typed"] = typed,
        }));
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        return JsonDocument.Parse(await res.Content.ReadAsStringAsync()).RootElement;
    }

    private List<CopyVerse> Verses(string user) { using var raw = InMemoryDb.Raw(_db); return raw.CopyVerses.Where(v => v.UserName == user).ToList(); }

    [Fact]
    public async Task R308_필사는_기본으로_켜져_있고_끄면_화면_카드_메뉴가_없다()
    {
        using (var raw = InMemoryDb.Raw(_db)) Assert.True(raw.Tenants.Single(t => t.Id == _kids.Id).CopyEnabled);   // 기본 켬(2026-11-16 사용자)
        TurnOn(false);                                                                                              // 만일을 위해 끌 수 있다
        var c = await Login("dongseok@example.com");
        Assert.Equal(HttpStatusCode.NotFound, (await c.GetAsync("/kids/copy")).StatusCode);
        Assert.DoesNotContain("/kids/copy", await c.GetStringAsync("/kids"));

        TurnOn();
        var home = await c.GetStringAsync("/kids");
        Assert.Contains("<b>성경필사</b>", home);                                   // 프로그램 목록(시안 B)
        Assert.Contains("href=\"/kids/copy\"", home); Assert.Contains("href=\"/kids/word-mission\"", home); Assert.Contains("href=\"/kids/reading\"", home);
        Assert.DoesNotContain("<h2 class=\"tdr2-g\">프로그램</h2>", home);              // 2026-11-22 2차: 메뉴에서 프로그램 그룹 제거
        Assert.DoesNotContain("class=\"tdr2-r\" href=\"/kids/copy\"", home);
        var copy = await c.GetStringAsync("/kids/copy");
        Assert.Contains("필사 시작", copy);
        Assert.Contains("0 / 3장", copy);                                            // 링: 장 수 기준(전체 1 + 2)
        Assert.Contains("나의 성경 필사 · 1회차", copy);
        Assert.Contains("필사 히트맵", copy);
        Assert.Contains("class=\"rp b2 rhp rhc\"", copy);                            // 통독과 같은 구조 · 세피아 테마(0145)
        Assert.Contains("aria-pressed=\"true\">구약 39권</button>", copy);             // 탭은 실제 버튼
        // 성경통독과 같은 틀(ADR 0105): 필사 목차(대시보드 · 구약 필사 · 신약 필사 · 참여자 현황) · 필사 테마 · ← 부서 홈으로
        Assert.Contains("aria-label=\"성경 필사 메뉴\"", copy);
        Assert.Contains("dataset.theme = 'copy'", copy);
        Assert.Matches("href=\"/kids/copy\" aria-current=\"page\"><i class=\"tdr2-i\"[^>]*>(?:(?!</a>)[\\s\\S])*<span>대시보드</span></a>", copy);
        Assert.Contains("<span>구약 필사</span></a>", copy);
        Assert.Contains("<span>신약 필사</span></a>", copy);
        Assert.Matches("href=\"/kids\"[^>]*><i class=\"tdr2-i\"[^>]*>(?:(?!</a>)[\\s\\S])*<span>홈으로</span></a>", copy);   // ☰ 메뉴 맨 위 「홈으로」(2026-11-25)
        Assert.Contains("최근 4주", copy);
        Assert.Contains("0 / 1장", copy);   // 구약
        Assert.Contains("0 / 2장", copy);   // 신약
        Assert.Equal(HttpStatusCode.OK, (await c.GetAsync("/kids/copy/books?t=nt&b=43")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await c.GetAsync("/kids/copy/participants")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await c.GetAsync("/kids/copy/write/43/9")).StatusCode);   // 없는 장
    }

    [Fact]
    public async Task R306_글자만_맞으면_저장하고_띄어쓰기_문장부호_대소문자는_보지_않는다()
    {
        TurnOn();
        var c = await Login("dongseok@example.com");
        Assert.False((await Save(c, 43, 3, 1, "KRV", "하나님이 세상을 이처럼 사랑하사")).GetProperty("ok").GetBoolean());   // 덜 씀
        Assert.False((await Save(c, 43, 3, 1, "KRV", "하나님이세상을이처럼사랑하사시험하시니다")).GetProperty("ok").GetBoolean());   // 틀린 글자
        Assert.Empty(Verses(_kid));

        var ok = await Save(c, 43, 3, 1, "KRV", "하나님이세상을이처럼사랑하사 시험하시니라");   // 쉼표 · 마침표 · 띄어쓰기 없이
        Assert.True(ok.GetProperty("ok").GetBoolean());
        Assert.Equal((1, 2), (ok.GetProperty("chapterDone").GetInt32(), ok.GetProperty("chapterVerses").GetInt32()));
        Assert.True((await Save(c, 43, 3, 2, "NIV", "easy text 4332")).GetProperty("ok").GetBoolean());   // 대소문자 · 문장 부호 무시
        Assert.Equal("하나님이세상을이처럼사랑하사시험하시니라", CopyService.Letters("하나님이 세상을 이처럼 사랑하사, 시험하시니라."));
        Assert.Equal("믿는자는기뻐하리라", CopyService.Letters("\"믿는 자\"는 기뻐하리라!"));
    }

    [Fact]
    public async Task R305_같은_절은_번역이_달라도_한_번이고_진도와_이어_쓸_곳이_따라간다()
    {
        TurnOn();
        var c = await Login("dongseok@example.com");
        await Save(c, 43, 3, 1, "KRV", "하나님이 세상을 이처럼 사랑하사 시험하시니라");
        await Save(c, 43, 3, 1, "KLB", "쉬운 글 43 3 1");   // 같은 절을 다른 번역으로 → 한 줄, 번역만 바뀜
        var mine = Assert.Single(Verses(_kid));
        Assert.Equal("KLB", mine.Translation);

        var home = await c.GetStringAsync("/kids/copy");
        Assert.Contains("이어 쓰기", home);
        Assert.Contains("href=\"/kids/copy/write/43/3?v=2\"", home);   // 이어 쓰기 = 같은 장의 안 쓴 첫 절(요한복음 3장 2절)
        Assert.Contains("오늘 3장까지 필사했어요", home);
        var dept = await c.GetStringAsync("/kids");   // 부서 홈은 아이콘만(ADR 0127)
        Assert.DoesNotContain("hj-card hj-pg c", dept);
        Assert.Contains("href=\"/kids/copy\"", dept);
        var write = await c.GetStringAsync("/kids/copy/write/43/3");   // 쓰는 화면도 같은 틀(ADR 0105)
        Assert.Contains("aria-label=\"성경 필사 메뉴\"", write);
        Assert.Matches("aria-current=\"page\"><i class=\"tdr2-i\"[^>]*>(?:(?!</a>)[\\s\\S])*<span>신약 필사</span></a>", write);
        Assert.DoesNotContain("빠른 이동", write);   // 통독 · 필사 ☰ 메뉴에서 빠른 이동 삭제(2026-11-25 사용자)
        Assert.Contains("class=\"cw-top\"", write);                    // 진행 카드(확정 시안 필사 쓰기 화면, 2026-11-28)
        Assert.Contains("신약 · 성경 필사", write);
        Assert.Contains("<nav class=\"rv-cg\" aria-label=\"장 번호\">", write);
        Assert.Contains("<div class=\"rv-cl\">번역</div>", write);
        Assert.Contains("<a href=\"/kids/copy\">필사홈</a>", write);
        Assert.Contains(">홈으로</a></nav>", write);
        var books = await c.GetStringAsync("/kids/copy/books?t=nt&b=43");   // 통독 "신약 읽기"와 같은 화면(②)
        Assert.Contains("class=\"rl-panel\"", books);
        Assert.Contains("이어 쓰기 3장", books);
        Assert.Matches("<a class=\"ch\\s+here\" href=\"/kids/copy/write/43/3\"", books);   // 쓰던 곳
        Assert.Contains("이미 필사한 장 표시하기", books);                                     // R-309
        Assert.Contains("책별 진도", await c.GetStringAsync("/kids/copy"));   // 대시보드 ①
        var js = await c.GetStringAsync("/js/copy.js");   // 복사 · 붙여넣기 막기(2026-11-16 사용자)
        Assert.Contains("input.addEventListener('paste', noPaste);", js);
        Assert.Contains("insertFromPaste", js);
        // 번역 칸 · 다음 장 링크는 따라 쓰기 영역(data-bc-write) 밖이라 문서 전체에서 찾는다 — 영역 안에서 찾으면 스크립트가 멈춰 화면이 빈다(2026-11-16 버그)
        Assert.Contains("trEl = document.querySelector('[data-bc-tr]')", js);
        Assert.DoesNotContain("root.querySelector('[data-bc-nextch]')", js);
        // R-394 쓰는 화면 개선(ADR 0156): 틀린 글자 물결선 · 키보드가 열리면 줄이기 · 쓰던 글 이 폰에 임시 저장
        Assert.Contains("data-bc-mirror", write);
        Assert.Contains("data-bc-wrong", write);
        Assert.Contains("data-draft=\"/kids/copy/write/43/3\"", write);
        Assert.Contains("번째 글자를 고쳐 주세요", js);
        Assert.Contains("cw-typing", js);
        Assert.Contains("localStorage.setItem(DRAFT_KEY", js);
        Assert.Contains("DRAFT_DAYS = 7", js);
        Assert.Contains("clearDraft();", js);   // 절을 다 쓰면 지운다
        Assert.DoesNotContain("fetch(" + "'/copy/draft", js);   // 서버에는 보내지 않는다
        Assert.True(write.IndexOf("data-bc-tr", StringComparison.Ordinal) < write.IndexOf("data-bc-write", StringComparison.Ordinal));
        // 참여자 현황(확정 시안 2026-11-28): 1절이라도 쓴 사람만 · 본인 카드 · 요약 · 거르기 버튼
        var board = await c.GetStringAsync("/kids/copy/participants");
        Assert.Contains("class=\"rp b2 rhp rhc cbw\"", board);
        Assert.Contains("진도율이 높은 순서예요.", board);
        Assert.Contains("</span> 1절이라도 쓴 사람만 보여요.</p>", board);
        Assert.Contains("<div class=\"l\">참여자</div><div class=\"v\">1명</div>", board);
        Assert.Contains("<div class=\"l\">평균 진도율</div><div class=\"v\">33.3%</div><div class=\"s\">전체 참여자 평균</div>", board);   // 필사한 장 1 ÷ 전체 3장
        Assert.DoesNotContain("쓴 절 합계", board);
        Assert.Contains("<div class=\"cb-lbl\">전체 진도율</div>", board);
        Assert.Contains("<div class=\"cb-tot\">33.3%</div>", board);
        Assert.Contains("data-sort=\"progress\" aria-pressed=\"true\">진도율 높은 순</button>", board);
        Assert.Contains("<span class=\"x\">0.0%</span>", board);                   // 구약: 필사한 장 0 ÷ 1
        Assert.Contains("<span class=\"x\">50.0%</span>", board);                  // 신약: 필사한 장 1 ÷ 2
        Assert.Contains("<div class=\"l\">오늘 필사</div><div class=\"v\">1명</div>", board);
        Assert.Contains("class=\"cb-card me\"", board);
        Assert.Contains("<span class=\"cb-mine\">나</span>", board);
        Assert.Contains("권동석", board);
        Assert.DoesNotContain("윤동호", board);                                  // 한 절도 안 쓴 사람은 보이지 않는다
        Assert.Contains("aria-pressed=\"true\">전체 1</button>", board);
        Assert.Contains("data-sort=\"recent\" aria-pressed=\"false\">최근 필사 순</button>", board);
        Assert.Contains("min-width:4px", board);                                 // 쓴 절이 있으면 막대 최소 폭 4px
        Assert.Contains("아직 한 절도 쓰지 않은 사람은 보이지 않아요. 한 절이라도 필사하면 목록에 나타나요.", board);
        // 모바일 카드 축소(확정 시안 2026-11-28): 모바일 폭에만, 필사(.rhc)에만. PC 값은 그대로
        var css = await c.GetStringAsync("/css/copy-home.css");
        var mobile = css[css.IndexOf("@media (max-width: 768px)", StringComparison.Ordinal)..];
        Assert.Contains(".rhc .rh-streak { padding: 14px 16px; }", mobile);
        Assert.Contains(".rhc .rh-wk i { width: 30px; height: 30px; }", mobile);
        Assert.Contains(".rhc .rh-resume { padding: 16px 18px 16px; }", mobile);
        Assert.Contains(".rhc .rh-go { width: 40px; height: 40px; }", mobile);
        Assert.Contains(".rhc .cw-top { padding: 16px 18px 16px; }", mobile);
        Assert.Contains(".rhc .cw-chs .rv-cg a { aspect-ratio: auto; height: 40px; }", mobile);
        Assert.Contains(".rh-streak { margin-top: var(--rh-gap); padding: 18px 20px; }", await c.GetStringAsync("/css/reading-home.css"));   // 통독 · PC 값은 그대로
        var boardJs = await c.GetStringAsync("/js/participant-board.js");
        Assert.Contains("progress: '진도율이 높은 순서예요.'", boardJs);
        Assert.Contains("root.dataset.hintRecent", boardJs);
        Assert.Contains("data-hint-recent=\"최근에 필사한 순서예요.\"", board);
    }

    [Fact]
    public async Task R307_학생이_신약을_다_쓰면_완필_선물이_생기고_어른은_없다()
    {
        TurnOn();
        var kid = await Login("dongseok@example.com");
        await Save(kid, 43, 3, 1, "KRV", "하나님이 세상을 이처럼 사랑하사 시험하시니라");
        await Save(kid, 43, 3, 2, "KRV", "믿는 자는 기뻐하리라");
        var last = await Save(kid, 66, 22, 1, "KRV", "아멘 주 예수여 오시옵소서");
        Assert.True(last.GetProperty("newlyDone").GetBoolean());

        var t = await Login("admin@example.com");   // 관리자(어른)도 신약을 다 씀 → 선물 없음
        await Save(t, 43, 3, 1, "KRV", "하나님이 세상을 이처럼 사랑하사 시험하시니라");
        await Save(t, 43, 3, 2, "KRV", "믿는 자는 기뻐하리라");
        await Save(t, 66, 22, 1, "KRV", "아멘 주 예수여 오시옵소서");

        using (var raw = InMemoryDb.Raw(_db))
        {
            var g = Assert.Single(raw.Gifts.Where(x => x.Kind == GiftKinds.Copy));
            Assert.Equal((_kid, CopyGiftService.NewKey, 10000, GiftStates.Open), (g.UserName, g.SourceKey, g.MaxAmount, g.State));
            Assert.Equal((new DateOnly(2027, 1, 5), new DateOnly(2027, 2, 4)), (g.OpenFrom!.Value, g.OpenUntil!.Value));
        }
        var home = await kid.GetStringAsync("/kids/copy");
        Assert.Contains("완필 선물을 골라요", home);
        Assert.Contains("신약 완필", home);
        Assert.Contains("필사를 다 썼어요", (await kid.GetStringAsync($"/kids/gifts/birthday/{Gift().Id}")));
        Assert.Contains("완필", await t.GetStringAsync("/kids/admin/gifts?s=pick"));   // 관리자 선물 처리 「선물 선택 전」에도(성경필사 배지 · 완필한 날)
    }

    private Gift Gift() { using var raw = InMemoryDb.Raw(_db); return raw.Gifts.Single(x => x.Kind == GiftKinds.Copy); }

    private static async Task<JsonElement> Mark(HttpClient c, byte book, short ch, bool on)
    {
        var page = await c.GetStringAsync($"/kids/copy/books?t={(book >= 40 ? "nt" : "ot")}&b={book}&mode=mark");
        var res = await c.PostAsync($"/kids/copy/books?handler=Mark", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = TokenRx().Match(page).Groups[1].Value, ["book"] = book.ToString(), ["chapter"] = ch.ToString(), ["on"] = on ? "true" : "false",
        }));
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        return JsonDocument.Parse(await res.Content.ReadAsStringAsync()).RootElement.Clone();
    }

    [Fact]
    public async Task R309_이미_필사한_장_표시하기는_그_장의_모든_절을_필사함으로_하고_취소하면_지운다()
    {
        TurnOn();
        var c = await Login("dongseok@example.com");
        var page = await c.GetStringAsync("/kids/copy/books?t=nt&b=43&mode=mark");
        Assert.Contains("<button type=\"button\" class=\"ch", page);   // 표시 모드: 장 칸이 버튼
        Assert.Contains("표시 끝내기", page);

        var r = await Mark(c, 43, 3, true);
        Assert.True(r.GetProperty("ok").GetBoolean());
        Assert.Equal((2, 2), (r.GetProperty("chapterDone").GetInt32(), r.GetProperty("chapterVerses").GetInt32()));
        Assert.Equal(2, Verses(_kid).Count);
        await Mark(c, 43, 3, true);                      // 두 번 눌러도 중복이 생기지 않는다
        Assert.Equal(2, Verses(_kid).Count);
        Assert.Contains("0 / 1장", await c.GetStringAsync("/kids/copy"));   // 구약은 그대로
        Assert.Contains("1 / 2장", await c.GetStringAsync("/kids/copy"));   // 신약: 한 장 필사함

        Assert.False((await Mark(c, 43, 9, true)).GetProperty("ok").GetBoolean());   // 없는 장
        await Mark(c, 43, 3, false);
        Assert.Empty(Verses(_kid));

        await Mark(c, 43, 3, true);
        var last = await Mark(c, 66, 22, true);          // 신약을 다 채우면 완필 선물(R-307)
        Assert.True(last.GetProperty("newlyDone").GetBoolean());
        using var raw = InMemoryDb.Raw(_db);
        Assert.Single(raw.Gifts.Where(x => x.Kind == GiftKinds.Copy));
    }

    [Fact]
    public void 필사_히트맵은_다_쓴_장이_이어진_구간을_돌려준다()
    {
        var counts = new Dictionary<(byte Book, short Chapter), short> { [(1, 1)] = 2, [(1, 2)] = 3, [(1, 3)] = 1, [(2, 1)] = 1, [(2, 2)] = 1 };
        var done = new Dictionary<(byte, short), int> { [(1, 2)] = 3, [(1, 3)] = 1, [(2, 1)] = 1, [(1, 1)] = 1 };   // 1:1 은 덜 씀
        var (ranges, total) = ChallengeBible.Web.Pages.Copy.CopyPageBaseHelpers.DoneRanges(counts, done);
        Assert.Equal(5, total);
        Assert.Equal([(1, 3)], ranges);
    }

    [Fact]
    public async Task 통독_모바일_카드_축소는_모바일_폭에만_읽기_화면과_메인에_적용된다()
    {
        var c = await Login("dongseok@example.com");
        var css = await c.GetStringAsync("/css/reading-home.css");
        var i = css.IndexOf("@media (max-width: 768px)", StringComparison.Ordinal);
        Assert.True(i > 0);
        var (pc, mobile) = (css[..i], css[i..]);
        Assert.Contains(".rhp .rh-streak { padding: 14px 16px; }", mobile);               // 메인: 연속 읽는 중 카드
        Assert.Contains(".rhp .rh-wk i { width: 30px; height: 30px; }", mobile);
        Assert.Contains(".rhp .rh-resume { padding: 16px 18px 16px; }", mobile);          // 메인: 이어 읽기 카드
        Assert.Contains(".rhp .rh-go { width: 40px; height: 40px; }", mobile);
        Assert.Contains(".rhp .rh .rv-top { padding: 16px 18px 16px; }", mobile);         // 읽기 화면: 진행 카드
        Assert.Contains(".rhp .rv-tt { margin-top: 8px; font-size: 22px; }", mobile);
        Assert.Contains(".rhp .rv-cg a { aspect-ratio: auto; height: 40px; }", mobile);   // 읽기 화면: 장 선택 칸
        Assert.DoesNotContain(".rl-", mobile);                                            // 구약/신약 읽기는 그대로
        Assert.Contains(".rh-streak { margin-top: var(--rh-gap); padding: 18px 20px; }", pc);   // PC 값은 그대로
        Assert.Contains(".rv-tt { margin-top: 10px; font-size: 28px; font-weight: 700; }", pc);
    }

    [Fact]
    public async Task R308_플랫폼에서_켜고_끄고_프로그램은_하나는_켜야_한다()
    {
        using (var raw = InMemoryDb.Raw(_db))
        {
            var op = InMemoryDb.SeedAccount(_db, "operator@example.com", "운영자");
            InMemoryDb.AddRole(_db, op.Id, IdentityRoles.SuperAdmin);
        }
        using (var raw = InMemoryDb.Raw(_db)) { foreach (var u in raw.Users) u.PasswordHash = new PasswordHasher<AppUser>().HashPassword(u, "1234"); raw.SaveChanges(); }
        using var scope = _app.Services.CreateScope();
        var platform = scope.ServiceProvider.GetRequiredService<PlatformTenantService>();
        Assert.Equal("프로그램을 하나는 켜 주세요(R-150).", await platform.SetProgramsAsync("operator", _kids.Id, false, false, default, copy: false));
        Assert.Null(await platform.SetProgramsAsync("operator", _kids.Id, false, false, default, copy: true));   // 필사만 켠 부서도 된다
        using (var raw = InMemoryDb.Raw(_db)) Assert.Equal((false, false, true), (raw.Tenants.Single(t => t.Id == _kids.Id).MissionEnabled, raw.Tenants.Single(t => t.Id == _kids.Id).ReadingEnabled, raw.Tenants.Single(t => t.Id == _kids.Id).CopyEnabled));
        Assert.Null(await platform.SetProgramsAsync("operator", _kids.Id, true, true, default));   // 필사를 넘기지 않으면 그대로
        using (var raw = InMemoryDb.Raw(_db)) Assert.True(raw.Tenants.Single(t => t.Id == _kids.Id).CopyEnabled);
        var (made, errors) = await platform.CreateAsync("operator", new NewTenant("새 부서", "new-dept", "Asia/Seoul", "blue", true, true, null));   // 새 부서는 세 프로그램 모두 켬
        Assert.True(errors.Ok);
        Assert.True(made!.MissionEnabled && made.ReadingEnabled && made.CopyEnabled);
    }
}
