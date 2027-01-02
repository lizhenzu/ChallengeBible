namespace ChallengeBible.Web.Services;

/// <summary>
/// 부서를 나이순으로(2026-11-15 사용자: 영아부 → 유아부 → 유치부 → 유년부 → 초등부 → 중등부 → 고등부 → 청년부 → 장년부 → 중년부 → 실버부). 이름에 부서 종류가 없으면 맨 뒤(만든 순).
/// </summary>
public static class DeptOrder
{
    private static readonly string[] Ages = ["영아부", "유아부", "유치부", "유년부", "초등부", "중등부", "고등부", "청년부", "장년부", "중년부", "실버부"];   // 청년부 · 장년부(2026-11-18 사용자)

    public static int Key(string? name)
    {
        for (var i = 0; i < Ages.Length; i++)
            if (name?.Contains(Ages[i], StringComparison.Ordinal) == true) return i;
        return Ages.Length;
    }

    /// <summary>「부모님께 읽어드렸어요」는 초등부까지만(2027-01-01 사용자, ADR 0194): 중등부부터는 숨긴다. 부서 종류가 없는 이름(소년부 등)은 그대로 둔다.</summary>
    public static bool AllowsParentReading(string? name) => Key(name) is var k && (k <= Array.IndexOf(Ages, "초등부") || k == Ages.Length);

    /// <summary>부서홈의 교사전용 줄은 청년부까지만(2026-12-30 사용자): 장년부 · 중년부 · 실버부는 숨긴다. 부서 종류가 없는 이름은 그대로 보인다.</summary>
    public static bool ShowsOfficeTile(string? name) => Key(name) is var k && (k <= Array.IndexOf(Ages, "청년부") || k == Ages.Length);

    /// <summary>푸터의 「부서홈」 링크도 청년부까지만(2027-01-02 사용자): 장년부 · 중년부 · 실버부는 숨긴다.</summary>
    public static bool ShowsWelcomeLink(string? name) => ShowsOfficeTile(name);

    /// <summary>플랫폼 › 부서 카드 순서(2026-11-16 사용자 "연령별, 고등부 맨 나중"): 부서 종류가 없는 이름(처음 오신 분 등)을 먼저, 그다음 영아부 → … → 고등부 → 청년부 → 장년부.</summary>
    public static int AgeLastKey(string? name) { var k = Key(name); return k == Ages.Length ? -1 : k; }
}
