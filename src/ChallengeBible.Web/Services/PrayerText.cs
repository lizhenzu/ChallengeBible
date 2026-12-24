namespace ChallengeBible.Web.Services;

/// <summary>
/// 기도문 두 판(R-401, ADR 0167): 「이름 넣는 기도」({이름} 있음, 아이 화면에 나옴)와 「내가 드리는 기도」(있으면 아이 화면에 아래에 함께 나옴).
/// 저장은 한 판 = 문단 하나, 줄바꿈 · 빈 줄은 쓴 그대로. 아이 화면은 {이름} 있는 문단만 보여 준다(PrayerModel.Shown).
/// </summary>
public static class PrayerText
{
    public const string NameSlot = "{이름}";

    /// <summary>
    /// 저장된 문단을 두 칸으로. 「{이름} 판, 제가 판」 두 문단일 때만 나눈다.
    /// 그 밖의 모양(예전에 줄마다 나눠 저장한 것)은 순서를 지키려고 모두 첫 칸에 둔다.
    /// </summary>
    public static (string Named, string Own) Split(IReadOnlyList<string> paragraphs) =>
        paragraphs is [var named, var own] && named.Contains(NameSlot) && !own.Contains(NameSlot)
            ? (named, own)
            : (string.Join("\n\n", paragraphs), "");

    /// <summary>두 판으로 저장된 기도의 「내가 드리는 기도」. 없거나 예전 줄 단위 모양이면 null.</summary>
    public static string? Own(IReadOnlyList<string> paragraphs) => Split(paragraphs).Own is { Length: > 0 } own ? own : null;

    /// <summary>입력이 저장된 것과 같으면 문단 모양을 건드리지 않는다(일괄 공개 · 다른 칸만 고침).</summary>
    public static bool Same(IReadOnlyList<string> saved, string? named, string? own)
    {
        var (n, o) = Split(saved);
        return Clean(n) == Clean(named) && Clean(o) == Clean(own);
    }

    public static List<string> Join(string? named, string? own) =>
        new[] { Clean(named), Clean(own) }.Where(x => x.Length > 0).ToList();

    public static void Validate(string? named, string? own, FieldErrors e)
    {
        if (Clean(named).Length == 0) e["Paragraphs"] = "이름 넣는 기도를 써 주세요.";
        else if (Clean(own).Length > 0 && !Clean(named).Contains(NameSlot)) e["Paragraphs"] = "이름 넣는 기도에 {이름} 자리가 있어야 해요.";
        if (Clean(own).Contains(NameSlot)) e["OwnPrayer"] = "내가 드리는 기도에는 {이름}을 쓰지 않아요.";
    }

    private static string Clean(string? s) => (s ?? "").Replace("\r\n", "\n").Replace('\r', '\n').Trim();
}
