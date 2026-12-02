using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Birthdays;

/// <summary>
/// `/{slug}/birthdays` 생일자 보기(ADR 0121, R-344 · R-352, 확정 시안 생일-시안 · 생일메뉴): 부서 사람 모두 — 일반 사용자는 이름 · 생일 · 반만, 교사 · 관리자는 상세 · 선물. 탭 = 다가오는(기본, 7 · 14 · 30 · 60일) · 월별(달력 · 명단) · 연간(인쇄) · 생일 없음(바로 넣기).
/// 선물은 상태만 — 사기 · 전하기는 관리 › 선물 처리.
/// </summary>
public class IndexModel(BirthdayListService birthdays, BirthdayGiftService gifts, TenantContext tenant) : PageModel, ITitled
{
    public string Title => "생일자 보기";
    public const string Up = "up", MonthTab = "month", YearTab = "year", None = "none";

    [BindProperty(SupportsGet = true)] public string? Tab { get; set; }
    [BindProperty(SupportsGet = true)] public int Days { get; set; } = BirthdayListService.DefaultDays;
    [BindProperty(SupportsGet = true)] public int M { get; set; }
    [BindProperty(SupportsGet = true)] public string? V { get; set; }
    [BindProperty(SupportsGet = true)] public int D { get; set; }
    [TempData] public string? Msg { get; set; }
    /// <summary>선생님이 고르기(ADR 0122): 이 선물의 고르기 창을 연다.</summary>
    [BindProperty(SupportsGet = true, Name = "pick")] public long? PickId { get; set; }
    /// <summary>링크 창(선물 처리와 같은 팝업).</summary>
    [BindProperty(SupportsGet = true, Name = "link")] public long? LinkId { get; set; }
    public BirthdayGiftView? PickGift { get; private set; }
    public IReadOnlyList<TeamPickItem> PickItems { get; private set; } = [];
    public (BirthdayGiftView View, string Url, string Text)? Share { get; private set; }

    /// <summary>지금 보는 탭 · 기간 · 달을 지키는 주소(버튼을 누른 뒤 돌아올 곳).</summary>
    public string Back(long? pick = null, long? link = null) =>
        $"/{Slug}/birthdays?Tab={Current}&Days={Days}&M={M}" + (V is null ? "" : "&V=" + V) + (D > 0 ? "&D=" + D : "") + (pick is long p ? "&pick=" + p : "") + (link is long l ? "&link=" + l : "");

    public TenantContext Tenant => tenant;
    public string Slug => tenant.Current.Slug;
    public BirthdayBoard Board { get; private set; } = null!;
    public string Current => Tab is MonthTab or YearTab or None ? Tab : Up;
    public bool CalendarView => V != "list";

    /// <summary>생일자 보기(R-352, 2026-11-21 사용자): 이 부서에 든 사람 모두(임시 부서 · 로그인 안 함은 아님).</summary>
    public static bool CanView(TenantContext t) => !t.IsLobby && t.IsApproved;

    /// <summary>상세 · 선물 버튼 · 생일 없음 탭(R-344 · R-352): 교사 · 관리자만 — 부서 관리자, 교사 꼬리표, 역할이 교사인 사람.</summary>
    public static bool CanSee(TenantContext t) => CanView(t) && (t.IsStaff || UserRole.KindOf(t.RoleCode) == UserRoleKind.Teacher);

    /// <summary>이 화면을 보는 사람이 교사 · 관리자인지(아니면 이름 · 생일 · 반만).</summary>
    public bool Staff => CanSee(tenant);

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (!CanView(tenant)) return NotFound();
        if (!Staff) { Tab = Current == None ? Up : Tab; PickId = null; LinkId = null; }   // 일반 사용자: 생일 없음 탭 · 선물 창 없음
        Board = await birthdays.BoardAsync(User.UserId(), ct, detail: Staff && (Current == Up || Current == MonthTab));
        if (!BirthdayListService.DayChoices.Contains(Days)) Days = BirthdayListService.DefaultDays;
        if (M is < 1 or > 12) M = Board.Today.Month;
        if (D == 0 && M == Board.Today.Month) D = Board.Today.Day;
        if (PickId is long pid) (PickGift, PickItems) = await gifts.StaffItemsAsync(pid, ct);
        if (LinkId is long lid && await gifts.ShareAsync(User.UserName()!, lid, ct) is { } sh)
        {
            var url = $"{Request.Scheme}://{Request.Host}/gift/{sh.Token}";
            Share = (sh.View, url, BirthdayGiftService.ShareText(sh.View, url, sh.Linked));
        }
        return Page();
    }

    /// <summary>월별 달력의 달이 어느 해인가: 달 칩은 이번 달부터 12개월이라 이번 달보다 앞선 달은 내년이다.</summary>
    public int YearOf(int month) => month >= Board.Today.Month ? Board.Today.Year : Board.Today.Year + 1;

    /// <summary>
    /// 달력 이름 배지 색(디자인 확정 2026-12-02): late = 선물 기한 지남 · go = 진행 중(링크 · 구매 · 전달) · wait = 선물 아직 없음 · 끝남.
    /// 일반 사용자는 선물 상태를 모르므로 모두 go(R-352).
    /// </summary>
    public string MonthTone(BirthdayRow r)
    {
        if (!Staff) return "go";
        var g = r.Detail?.Gift;
        if (g is null) return "wait";
        return g.State switch
        {
            GiftStates.Expired => "late",
            GiftStates.Open => g.OpenUntil is { } u && u < Board.Today ? "late" : "go",
            GiftStates.Picked or GiftStates.Purchased => "go",
            _ => "wait",
        };
    }

    public TimeZoneInfo Tz => TimeZoneInfo.FindSystemTimeZoneById(tenant.Current.TimeZoneId);

    /// <summary>
    /// 생일 한 사람 → 통합 카드(_CareGiftCard)의 값(2026-12-02 확정 2안). 일반 사용자는 이름 · 생일 · 반만(Lite),
    /// 교사 · 관리자는 선물 상태 · 버튼 · 연락처 접힘까지. 헤더 색: 기한 지남 빨강 · 끝난 건 · 선물 아직 없음 회색 · 나머지 청록.
    /// </summary>
    public (TodoItem Item, CareCtx Ctx) CardOf(BirthdayRow r, bool inMonth)
    {
        var ko = new System.Globalization.CultureInfo("ko-KR");
        var dday = r.DaysLeft == 0 ? "오늘" : $"D-{r.DaysLeft}";
        string Md(DateOnly x) => $"{x.Month}/{x.Day} ({ko.DateTimeFormat.GetAbbreviatedDayName(x.DayOfWeek)})";   // 「1/7 (목)」(한국어 문화권의 날짜 모양은 「1. 7」이라 직접 만든다)
        var born = $"생일 {Md(r.Next)}";
        var lead = string.Join(" · ", new[] { dday, born, r.ClassText, r.MyClass ? "내 반" : null }.Where(x => !string.IsNullOrEmpty(x)));
        var anchor = r.Detail?.Gift is { } gg ? $"g{gg.Id}" : $"p{r.PersonId}";
        if (!Staff)
        {
            // 일반 사용자(R-352): 이름 · 생일 · 반만
            var lite = new TodoItem(TodoKinds.Birthday, "birthday", "", r.Name, null) { Headline = r.Name, Cond = lead };
            return (lite, new CareCtx("birthday", Slug, "", anchor, Tone: "go") { Lite = true, HeaderRight = Md(r.Next) });
        }
        var d = r.Detail;
        var g = d?.Gift;
        var today = Board.Today;
        var cond = $"{lead} · {r.RoleLabel}{(r.Linked ? "" : " · 가입 안 함")}{(d?.FirstVisit is { } fv ? $" · 처음 온 날 {fv.Month}/{fv.Day}" : "")}";
        string? attend = d is null ? null : d.AttendTotal == 0 ? "아직 주일이 없어요" : $"출석 {d.AttendDone}/{d.AttendTotal} ({(int)Math.Round(d.AttendDone * 100.0 / d.AttendTotal)}%)"
            + (d.LastAttend is { } la ? $" · 마지막 {la.Month}/{la.Day} ({today.DayNumber - la.DayNumber}일 전)" : " · 아직 출석 없음");
        if (g?.StaffPicker is { } sp) cond += $" · 선생님({sp})이 골라 주셨어요";
        if (g is { Viewed: true, State: GiftStates.Picked }) cond += " · 부모님이 열어 봄";
        var admin = tenant.IsAdmin;
        string? pill = null; var pillLate = false; string? doing = null; var tone = "go"; string step = "";
        if (g is null)
        {
            doing = r.DaysLeft > Board.GiftOpenDays ? $"선물은 생일 {Board.GiftOpenDays}일 전부터" : "선물 없음"; tone = "wait";
        }
        else
        {
            var expired = g.State == GiftStates.Expired;
            step = CareFmt.StepOf(g.State);
            switch (g.State)
            {
                case GiftStates.Open or GiftStates.Expired:
                    (pill, pillLate) = CareFmt.PickPill(g.OpenUntil, expired, today) is { } pk ? (pk.Text, pk.Late) : (null, false);
                    if (g.Viewed && !expired) doing = "링크 보냄 · 부모님이 열어 봄";
                    break;
                case GiftStates.Purchased: pill = CareFmt.GivePill(today); break;
                case GiftStates.Delivered: pill = "전달함"; doing = $"{g.ItemName} · 전달함"; tone = "wait"; break;
                case GiftStates.Skipped: pill = "건너뜀"; doing = "안 주기로 함"; tone = "wait"; break;
            }
            if (pillLate) tone = "late";
        }
        var item = new TodoItem(TodoKinds.Birthday, "birthday", "", r.Name, null)
        {
            Headline = r.Name, Sub = null, GiftKind = GiftKinds.Birthday, Step = g is null ? null : step, ItemName = g?.ItemName,
            Price = g is null ? 0 : g.State is GiftStates.Open or GiftStates.Expired ? g.MaxAmount : g.ItemPrice ?? 0, OpenUntil = g?.OpenUntil, Expired = g?.State == GiftStates.Expired,
            NoAccount = !r.Linked, Cond = cond, CoupangUrl = g?.CoupangUrl, GiftId = g?.Id, Steps = g?.Steps ?? [],
        };
        var ctx = new CareCtx("birthday", Slug, step, anchor, Doing: doing, Pill: pill, PillLate: pillLate, Tone: tone, State: g?.State ?? "")
        {
            FormAction = $"/{Slug}/birthdays?handler=Link&Tab={Current}&Days={Days}&M={M}", PickHref = g is null ? null : Back(pick: g.Id) + "#pick",
            ProcessHref = admin ? $"/{Slug}/admin/gifts" : null, EditHref = admin ? $"/{Slug}/admin/members?Tab=Approved&Q={Uri.EscapeDataString(r.Name)}" : null,
            LinkSent = g?.HasLink, Attend = attend, AttendWarn = d?.Absent(today) == true, Account = d?.UserName, Phone = d?.Phone,
            TeacherName = d?.TeacherName, TeacherPhone = d?.TeacherPhone,
        };
        return (item, ctx);
    }

    /// <summary>선생님이 아이 대신 고르기 · 바꾸기(R-345): 교사 · 관리자 모두.</summary>
    public async Task<IActionResult> OnPostPickAsync(long gift, int item, CancellationToken ct)
    {
        if (!CanSee(tenant)) return NotFound();
        var e = await gifts.StaffPickAsync(User.UserName()!, User.DisplayName() ?? User.UserName()!, gift, item, ct);
        Msg = e == TeamPickError.None ? "골랐어요 · 선물 처리 \"살 것\"으로 넘어갔어요" : e == TeamPickError.TooExpensive ? "고를 수 없는 상품이에요. 다시 골라 주세요." : "이 선물은 지금 고를 수 없어요(이미 샀거나 안 주기로 했어요).";
        return Redirect(Back() + "#g" + gift);
    }

    /// <summary>[링크 복사] · [카톡으로 보내기]: 링크를 만들고(없으면) 선물 처리와 같은 팝업으로 보여 준다. 새 링크는 없앴다(2026-11-21 사용자).</summary>
    public async Task<IActionResult> OnPostLinkAsync(long gift, CancellationToken ct)
    {
        if (!CanSee(tenant)) return NotFound();
        if (await gifts.LinkAsync(User.UserName()!, gift, false, ct) is null) { Msg = "이 선물은 링크를 만들 수 없어요."; return Redirect(Back()); }
        return Redirect(Back(link: gift) + "#g" + gift);
    }

    /// <summary>팝업에서 카톡 · 복사를 했을 때 「링크 보냄」 기록(JSON, 2026-12-02 사용자).</summary>
    public async Task<IActionResult> OnPostSentAsync(long gift, CancellationToken ct)
    {
        if (!CanSee(tenant)) return NotFound();
        return await gifts.MarkSentAsync(User.UserName()!, gift, ct) ? new JsonResult(new { ok = true }) : NotFound();
    }

    public async Task<IActionResult> OnPostBirthdayAsync(int pid, int? month, int? day, CancellationToken ct)
    {
        if (!CanSee(tenant)) return NotFound();
        var e = await birthdays.SetBirthdayAsync(pid, month, day, ct);
        Msg = e == PeopleError.None ? "생일을 넣었어요." : e == PeopleError.BadBirthday ? "월과 일을 맞게 골라 주세요." : PeopleService.Message(e);
        return Redirect($"/{Slug}/birthdays?Tab={None}");
    }
}
