using ChallengeBible.Infrastructure.Data;

namespace ChallengeBible.Web.Services;

/// <summary>오늘 할 일 카드(확정 시안 K2, 2026-11-28) 표기: 가로 단계의 짧은 이름 · 상태 알약 글자.</summary>
public static class TodoCardFmt
{
    /// <summary>가로 단계 이름: 「아이가 고름 · 아이가 고를 차례」 → 고름, 「구매 · 8일째 아무도 안 삼 · 구매할 차례」 → 구매, 「전달할 차례」 → 전달, 「링크 보낼 차례」 → 링크 보냄.</summary>
    public static string Short(string label) => label switch
    {
        "아이가 고름" or "아이가 고를 차례" or "고르는 기한이 지났어요" => "고름",
        "링크 보냄" or "링크 보낼 차례" => "링크 보냄",
        "전달할 차례" => "전달",
        _ when label.StartsWith("구매") => "구매",
        _ => label,
    };

    /// <summary>상태 알약 글자: 「구매 · 8일째 아무도 안 삼」 → 「8일째 아무도 안 삼」, 나머지는 그대로(「전달할 차례」).</summary>
    public static string Pill(string label) => label.StartsWith("구매 · ") ? label["구매 · ".Length..] : label;
    private const string Days = "일월화수목금토";
    /// <summary>「월요일」 · 「화요일」… (일요일은 화면에서 「주일」).</summary>
    public static string DayName(DateOnly d) => Days[(int)d.DayOfWeek] + "요일";

    /// <summary>프로그램 칸(확정 시안 M4): 개인 · 가족팀 · 친구팀 = 성경미션 / 완독 = 성경통독 / 완필 = 성경필사 / 생일 · 새친구 · 전도 = 부서.</summary>
    public static string Program(string kind) => kind switch
    {
        GiftKinds.Personal or GiftKinds.Family or GiftKinds.Friend => "성경미션",
        GiftKinds.Reading => "성경통독",
        GiftKinds.Copy => "성경필사",
        _ => "부서",
    };

    /// <summary>종류 옆 세부 글자: 1,000점 · 2,000점 단계 · 2독 · 생일 12/10 · 4번째 출석 · ○○를 데려옴. 없으면 null.</summary>
    public static string? Detail(GiftOrderRow g, int newcomerVisits) => g.Kind switch
    {
        GiftKinds.Personal => g.PointsUsed is > 0 ? $"{g.PointsUsed:N0}점" : null,
        GiftKinds.Family or GiftKinds.Friend => $"{g.Stage:N0}점 단계",
        GiftKinds.Reading => g.Round is int r ? $"{r}독" : null,
        GiftKinds.Copy => g.About,
        GiftKinds.Birthday => g.Birthday is { } b ? $"생일 {b.Month}/{b.Day}" : null,
        GiftKinds.Newcomer => $"{newcomerVisits}번째 출석",
        GiftKinds.Invite => g.About is { Length: > 0 } n ? $"{n}{Object(n)} 데려옴" : null,
        _ => null,
    };
    private static string Object(string name) => name.Length > 0 && name[^1] is >= '가' and <= '힣' && (name[^1] - '가') % 28 != 0 ? "을" : "를";

    private static readonly System.Text.RegularExpressions.Regex LateRx = new(@"(\d+)일째", System.Text.RegularExpressions.RegexOptions.Compiled);

    /// <summary>
    /// 세로 시간표 줄(시안 M4): 한 일 줄(날짜 · 시각 · 단계 · 누가) → 「지금 · 오늘」 줄 → 할 일 줄(8일째 · 지금 · ~12/3 + 단계 + 할 사람) → 예정 줄(아직 때가 안 된 단계를 한 줄로).
    /// 단계 · 날짜 · 사람은 GiftTimeline 의 값 그대로. 반환: 줄들 · 한 일 줄 수 · 할 일 줄 수(예정은 한 줄).
    /// </summary>
    public static (List<TodoRow> Rows, int Done, int Todo) Rows(IReadOnlyList<TimelineStep> steps, DateOnly? openUntil, bool noAccount, string? doneSuffix, string role, string markText, TimeZoneInfo tz, bool expired)
    {
        var rows = new List<TodoRow>();
        string Date(DateTime u) => TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(u, DateTimeKind.Utc), tz).ToString("M/d");
        string Time(DateTime u) => TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(u, DateTimeKind.Utc), tz).ToString("HH:mm");
        var i = 0;
        for (; i < steps.Count && steps[i].State == "d"; i++)
        {
            var s = steps[i];
            var title = s.Label == "선물 대상" ? "선물 대상이 됐어요" + (doneSuffix is null ? "" : $" · {doneSuffix}") : s.Label;
            rows.Add(new("d", s.AtUtc is { } at ? Date(at) : "-", s.AtUtc is { } at2 ? Time(at2) : null, title, s.Who));
        }
        var done = rows.Count;
        if (i >= steps.Count) return (rows, done, 0);
        rows.Add(new("mark", "", null, markText, null));
        var linkDone = steps.Any(s => s.Label == "링크 보냄");
        var plan = new List<string>();
        string? prev = null;
        var todo = 0;
        for (var k = i; k < steps.Count; k++)
        {
            var s = steps[k];
            var isPick = s.Label is "아이가 고를 차례" or "고르는 기한이 지났어요";
            if (k == i || (isPick && openUntil is not null && plan.Count == 0))
            {
                // 지금 할 일 줄(또는 기한이 있는 「아이가 고를 차례」)
                string left, title = s.Label, sub;
                var late = s.State == "late";
                if (s.Label.StartsWith("구매") && late) { left = $"{(LateRx.Match(s.Label) is { Success: true } m ? m.Groups[1].Value : "3")}일째"; title = "구매할 차례"; sub = $"아무도 안 삼 · 할 사람 {role}"; }
                else if (isPick)
                {
                    left = expired || s.Label == "고르는 기한이 지났어요" ? "지남" : openUntil is { } u ? $"~{u.Month}/{u.Day}" : "지금";
                    sub = expired || s.Label == "고르는 기한이 지났어요" ? "부서 관리자가 다시 열 수 있어요" : noAccount ? (linkDone ? "부모님 링크로 함께 골라요" : "부모님 링크로") : "아이 계정에서 직접 골라요";
                }
                else { left = "지금"; sub = $"할 사람 {role}"; }
                rows.Add(new(late ? "late" : "now", left, null, title, sub));
                todo++;
                prev = s.Label;
            }
            else plan.Add(Short(s.Label));
        }
        if (plan.Count > 0)
        {
            var after = prev switch { { } p when p.Contains("고를") || p.Contains("고름") || p.Contains("기한") => "고른 뒤", { } p when p.StartsWith("구매") => "구매한 뒤", { } p when p.StartsWith("링크") => "보낸 뒤", { } p when p.StartsWith("전달") => "전달한 뒤", _ => "앞 단계 뒤" };
            rows.Add(new("plan", "예정", null, string.Join(" · ", plan), after));
            todo++;
        }
        return (rows, done, todo);
    }
}
