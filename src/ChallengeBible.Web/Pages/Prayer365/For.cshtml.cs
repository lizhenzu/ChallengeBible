using System.Text.Encodings.Web;
using System.Text.RegularExpressions;
using System.Text.Unicode;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Html;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Prayer365;

/// <summary>`/{slug}/prayer365/for/{kind}` 함께 드리는 기도(ADR 0177, R-412). 보는 권한은 365축복기도와 같다.</summary>
public partial class ForModel(Prayer365Service prayers, CommonPrayerService common, TenantContext tenant) : PageModel, ITitled
{
    public string Title => Kind.Name;
    public string Slug => tenant.Current.Slug;
    public PrayerKind Kind { get; private set; } = null!;
    public CommonPrayer Item { get; private set; } = null!;
    public DateOnly Today { get; private set; }

    public async Task<IActionResult> OnGetAsync(string kind, CancellationToken ct)
    {
        if (!prayers.CanSee(User.IsPlatformAdmin()) || CommonPrayerService.Find(kind) is not { } found) return NotFound();
        Kind = found;
        Today = prayers.Today;
        if (await common.TodayAsync(found, Today, ct) is not { } item) return NotFound();
        Item = item;
        return Page();
    }

    /// <summary>「**○○(이)**」처럼 별표로 감싼 이름 자리만 강조(글은 먼저 인코딩한다).</summary>
    public static IHtmlContent Marked(string line) =>
        new HtmlString(NameRx().Replace(HtmlEncoder.Create(UnicodeRanges.All).Encode(line), "<em class=\"nm\">$1</em>").Replace("**", ""));

    [GeneratedRegex(@"\*{2,3}(.+?)\*{2,3}")]
    private static partial Regex NameRx();
}
