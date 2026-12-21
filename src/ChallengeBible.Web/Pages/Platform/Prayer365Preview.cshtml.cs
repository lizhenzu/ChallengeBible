using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Platform;

/// <summary>`/platform/prayer365/preview?md=0101` 미리 보기: 저장된 기도문을 부서 화면(/{slug}/prayer365)과 같은 모양으로 보여 준다. 읽기만 하고 조회 수 · 기도 기록은 남기지 않는다.</summary>
[Authorize(Policy = CurrentUser.PlatformAdminPolicy)]
public class Prayer365PreviewModel(Prayer365Service prayers) : PageModel, ITitled
{
    public string Title => "365축복기도 미리 보기";
    [BindProperty(SupportsGet = true)] public string? Md { get; set; }
    public ChallengeBible.Infrastructure.Data.Prayer365 Item { get; private set; } = null!;
    public bool Missing { get; private set; }
    public IReadOnlyList<(bool Call, string Text)> Paras { get; private set; } = [];
    public bool Amen { get; private set; }

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (!Prayer365Service.TryParse(Md, out _, out _)) return Redirect("/platform/prayer365");
        var row = await prayers.FindAsync(User.UserName()!, Md!, ct);
        Missing = row is null;
        Item = row ?? Prayer365Service.Sample(Md!);
        (Paras, Amen) = Split(Item.Body);
        return Page();
    }

    /// <summary>본문 -> 문단 · 호칭(짧고 쉼표로 끝나는 줄) · 마지막 "아멘." (부서 화면과 같은 규칙)</summary>
    public static (IReadOnlyList<(bool Call, string Text)> Paras, bool Amen) Split(string? text)
    {
        var list = new List<(bool, string)>();
        var body = (text ?? "").Replace("\r\n", "\n").Trim();
        var amen = body.EndsWith("아멘.") || body.EndsWith("아멘");
        if (amen) body = body[..body.LastIndexOf("아멘", StringComparison.Ordinal)].TrimEnd();
        foreach (var raw in body.Split('\n'))
        {
            var line = raw.Trim();
            if (line.Length == 0) continue;
            list.Add((line.EndsWith(',') && line.Length <= 30, line));
        }
        return (list, amen);
    }
}
