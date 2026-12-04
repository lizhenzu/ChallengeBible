using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Prayer365;

/// <summary>
/// `/{slug}/prayer365/participants` 365축복기도 참여자(ADR 0154, 확정 시안 ②): 이 부서에서 **한 번이라도 기도한 어른**만, 이름 · 역할 · 마지막 기도 · 연속일 + [응원하기].
/// 학생 · 새친구 · 로그인 안 한 사람에게는 없는 화면(R-316). 임시 부서도 없다(R-172 · R-383). 점수는 없고 부서 안 사람만 보인다.
/// </summary>
public class ParticipantsModel(Prayer365Service prayers, TenantContext tenant, CheerService cheer) : PageModel, ITitled
{
    public string Title => "365축복기도 참여자";
    public string Slug => tenant.Current.Slug;
    public IReadOnlyList<Prayer365Participant> Rows { get; private set; } = [];
    public IReadOnlySet<string> CheeredToday { get; private set; } = new HashSet<string>();
    public string Me => User.UserName() ?? "";

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (!prayers.CanSee(User.IsPlatformAdmin()) || tenant.IsLobby) return NotFound();
        Rows = await prayers.ParticipantsAsync("recent", ct);
        CheeredToday = await cheer.SentTodayAsync(ct);
        return Page();
    }

    public static string LastText(int daysAgo) => daysAgo switch { 0 => "오늘 기도", 1 => "어제 기도", _ => $"{daysAgo}일 전 기도" };
}
