using ChallengeBible.Infrastructure.Data;

namespace ChallengeBible.Web.Services;

/// <summary>
/// 통합 카드(_CareGiftCard)를 어느 화면에서 어떻게 그리나(2026-12-02): Mode = todo(챙길 아이: 링크 · 카톡 · 구매 · 전달을 JS · 챙길 아이 핸들러로) · process(선물 처리: 선물 처리 핸들러로).
/// Hit = 챙길 아이에서 온 카드(펼침 + 「여기로 왔어요」), Dim = 같은 칸의 다른 카드(흐리게). Pill · Doing 은 화면이 직접 정할 때만(없으면 카드가 칸에서 계산).
/// </summary>
public sealed record CareCtx(string Mode = "todo", string Slug = "", string Step = "", string? Anchor = null, bool Hit = false, bool Dim = false,
    string? Doing = null, string? Pill = null, bool PillLate = false, string? Tone = null, string? DetailHref = null, string State = "")
{
    public static readonly CareCtx Todo = new();
    public bool Process => Mode == "process";
    public bool Birthday => Mode == "birthday";
    // ── 생일자 보기(Mode = birthday)에서만 쓰는 값 ──
    /// <summary>일반 사용자(R-352): 이름 · 생일 · 반만 — 종류 · 상태 · 타임라인 · 버튼을 가린다.</summary>
    public bool Lite { get; init; }
    /// <summary>헤더 오른쪽 글자(없으면 금액). 일반 사용자는 「D-1」.</summary>
    public string? HeaderRight { get; init; }
    /// <summary>링크 복사 · 카톡 버튼이 보내는 주소(생일자 보기 핸들러).</summary>
    public string? FormAction { get; init; }
    public string? PickHref { get; init; }
    public string? ProcessHref { get; init; }
    public string? EditHref { get; init; }
    public bool? LinkSent { get; init; }
    public string? Attend { get; init; }
    public bool AttendWarn { get; init; }
    public string? Account { get; init; }
    public string? Phone { get; init; }
    public string? TeacherName { get; init; }
    public string? TeacherPhone { get; init; }
}

/// <summary>세로 타임라인 한 줄(대지 01 · 02): Kind = done · now · late · shut · bar(「지금 · 11/30 월」 띠).</summary>
public sealed record CareTlRow(string Kind, string Date, string Title, string? Who);

/// <summary>
/// 챙길 아이 · 선물 처리 카드 표기(디자인 캔버스 대지 01 · 02 확정본, 2026-12-01).
/// 상태 단어는 다섯 개만: 선물 선택 전 · 구매 대상 · 구매 완료 · 전달 완료 · 취소.
/// </summary>
public static class CareFmt
{
    /// <summary>카드의 노란 버튼 글자(2026-12-02 사용자): 늘 같은 글자. 누르면 선물 링크 팝업이 뜨고 복사 · 카톡은 팝업에서 한다.</summary>
    public const string SendLabel = "카톡으로 선물선택링크보내기";
    /// <summary>칸(s) 이름.</summary>
    public static string StepName(string step) => step switch
    {
        GiftOrderService.Pick => "선물 선택 전", GiftOrderService.Buy => "구매 대상", GiftOrderService.Give => "구매 완료",
        GiftOrderService.Done => "전달 완료", _ => "취소",
    };

    /// <summary>선물 상태 → 칸(s). Skipped 는 취소 칸(회색), Expired 는 선물 선택 전(7장 ② 임시 처리).</summary>
    public static string StepOf(string state) => state switch
    {
        GiftStates.Picked => GiftOrderService.Buy, GiftStates.Purchased => GiftOrderService.Give, GiftStates.Delivered => GiftOrderService.Done,
        GiftStates.Cancelled or GiftStates.Skipped => GiftOrderService.Cancel, _ => GiftOrderService.Pick,
    };

    /// <summary>종류 배지(대지 01 4-3): 클래스 · 글자 · 괄호 글자. 생일 · 성경미션(가족팀 · 친구팀 · 개인) · 성경필사, 그 밖(완독 · 새친구 · 전도)은 같은 모양으로.</summary>
    public static (string Cls, string Text, string? Paren) Badge(string kind) => kind switch
    {
        GiftKinds.Birthday => ("", "생일 선물", null),
        GiftKinds.Family => ("fam", "성경미션 선물", "(가족팀)"),
        GiftKinds.Friend => ("fam", "성경미션 선물", "(친구팀)"),
        GiftKinds.Personal => ("per", "성경미션 선물", "(개인)"),
        GiftKinds.Copy => ("rd", "성경필사", null),
        GiftKinds.Reading => ("rd", "성경통독", null),
        GiftKinds.Newcomer => ("per", "새친구 선물", null),
        GiftKinds.Invite => ("per", "전도 선물", null),
        _ => ("per", GiftOrderService.KindLabel(kind) + " 선물", null),
    };

    public static string BadgeText(string kind) { var (_, t, p) = Badge(kind); return t + (p ?? ""); }

    /// <summary>선물 선택 전 기한 필(대지 01 4-2): 지남 「4일 지남」 · 오늘 「오늘 마감」 · 1~3일 「D-1」 · 여유 「12/1까지」. 기한 없으면 null.</summary>
    public static (string Text, bool Late)? PickPill(DateOnly? openUntil, bool expired, DateOnly today)
    {
        if (openUntil is not { } until) return expired ? ("기한 지남", true) : null;
        var left = until.DayNumber - today.DayNumber;
        if (left < 0) return ($"{-left}일 지남", true);
        if (left == 0) return expired ? ("기한 지남", true) : ("오늘 마감", true);
        if (left <= 3) return ($"D-{left}", false);
        return ($"{until.Month}/{until.Day}까지", false);
    }

    /// <summary>구매 완료 → 전달 예정: 다음 주일(오늘이 주일이면 「오늘 전달」, 2026-12-01 사용자 추천 방식).</summary>
    public static string GivePill(DateOnly today)
    {
        if (today.DayOfWeek == DayOfWeek.Sunday) return "오늘 전달";
        var sun = today.AddDays(7 - (int)today.DayOfWeek);
        return $"{sun.Month}/{sun.Day} 예정";
    }

    /// <summary>선물 선택 전 둘째 줄(건별 상황): 링크로 고르는 선물이면 링크 기록으로, 아이 계정에서 고르는 선물이면 「아이 계정에서 고를 차례」.</summary>
    public static string PickStatus(string kind, bool linkSent, bool expired) =>
        expired ? "고르는 기한이 지났어요"
        : !BirthdayGiftService.LinkKinds.Contains(kind) ? "아이 계정에서 고를 차례"
        : linkSent ? "링크 보냄 · 응답 없음" : "링크를 아직 안 보냄";

    public static bool LinkSent(IReadOnlyList<TimelineStep> steps) => steps.Any(s => s.Label == "링크 보냄");

    /// <summary>조건 · 기한 설명 한 줄: 「생일 11/28 · 믿음반」.</summary>
    public static string Cond(GiftOrderRow g, int newcomerVisits, string? tail = null)
    {
        var parts = new List<string>();
        if (TodoCardFmt.Detail(g, newcomerVisits) is { } d) parts.Add(d);
        if (g.DoneOn is { } dn) parts.Add($"{dn.Month}/{dn.Day} {(g.Kind == GiftKinds.Copy ? "완필" : "완독")}");
        if (g.ClassName is { } c && !g.Unassigned) parts.Add(c);
        if (g.Team && g.MaxAmount > 0 && g.State is not (GiftStates.Open or GiftStates.Expired)) parts.Add($"한도 {g.MaxAmount:N0}원");
        if (tail is not null) parts.Add(tail);
        return string.Join(" · ", parts);
    }

    private const string Days = "일월화수목금토";
    public static string Md(DateOnly d) => $"{d.Month}/{d.Day}";
    public static string NowText(DateOnly today) => $"지금 · {today.Month}/{today.Day} {Days[(int)today.DayOfWeek]}";

    /// <summary>
    /// 세로 타임라인(대지 01 4-4): GiftTimeline 단계를 날짜 · 점 · 내용으로. 끝난 단계 다음에 「지금」 띠, 그 뒤 지금 할 일 · 예정.
    /// </summary>
    public static IReadOnlyList<CareTlRow> Timeline(IReadOnlyList<TimelineStep> steps, DateOnly today, TimeZoneInfo tz, DateOnly? openUntil = null)
    {
        string Date(DateTime u) { var l = TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(u, DateTimeKind.Utc), tz); return $"{l.Month}/{l.Day}"; }
        var rows = new List<CareTlRow>();
        var barDone = false;
        foreach (var s in steps)
        {
            if (s.State == "d")
            {
                rows.Add(new("done", s.AtUtc is { } at ? Date(at) : "-", DoneTitle(s.Label), s.Who));
                continue;
            }
            if (!barDone) { rows.Add(new("bar", "", NowText(today), null)); barDone = true; }
            switch (s.State)
            {
                case "late":
                    var over = openUntil is { } u && u < today ? $"–{today.DayNumber - u.DayNumber}일" : "지남";
                    rows.Add(new("late", over, LateTitle(s.Label), s.Label.StartsWith("링크") || s.Label.StartsWith("고르는") ? "링크를 보내면 바로 시작돼요" : null));
                    break;
                case "now":
                    rows.Add(new("now", "지금", NowTitle(s.Label), openUntil is { } ou && s.Label.Contains("고를") ? $"{Md(ou)}까지" : null));
                    break;
                default:
                    rows.Add(new("shut", "예정", PlanTitle(s.Label), null));
                    break;
            }
        }
        return rows;
    }

    private static string DoneTitle(string l) => l switch
    {
        "선물 대상" => "대상이 됐어요", "아이가 고름" => "아이가 골랐어요", "링크 보냄" => "링크를 보냈어요",
        "구매" => "구매 완료", "전달" => "전달 완료", _ => l,
    };
    private static string NowTitle(string l) => l switch
    {
        "링크 보낼 차례" => "링크 보낼 차례", "아이가 고를 차례" => "아이가 고를 차례", _ => l,
    };
    private static string LateTitle(string l) => l switch
    {
        "고르는 기한이 지났어요" or "링크 보낼 차례" => "아무도 고르지 않았어요",
        _ when l.StartsWith("구매 · ") => "구매 · " + l["구매 · ".Length..],
        _ => l,
    };
    private static string PlanTitle(string l) => l switch { "아이가 고를 차례" => "아이가 고르기", _ => l };
}
