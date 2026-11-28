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
}
