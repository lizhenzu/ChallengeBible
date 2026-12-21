using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Prayer365;

/// <summary>
/// `/{slug}/prayer365/participants` 365축복기도 참여자(ADR 0154, 확정 시안 ②): 이 부서에서 **한 번이라도 기도한 사람**만(학생 포함, ADR 0159), 이름 · 역할 · 마지막 기도 · 연속일 + [응원하기].
/// 로그인한 승인 소속만(R-316, ADR 0159). 임시 부서에는 없다(R-172 · R-383). 점수는 없고 부서 안 사람만 보인다.
/// </summary>
public class ParticipantsModel(Prayer365Service prayers, TenantContext tenant, CheerService cheer) : PageModel, ITitled
{
    public string Title => "365축복기도 참여자";
    public string Slug => tenant.Current.Slug;
    /// <summary>거르기 칩(시안 365참여자-화면정리 ③): null = 전체 · today = 오늘 기도 · nocheer = 오늘 아직 응원 안 한 사람(나 빼고).</summary>
    [BindProperty(SupportsGet = true)] public string? F { get; set; }
    public IReadOnlyList<Prayer365Participant> All { get; private set; } = [];
    public IReadOnlyList<Prayer365Participant> Rows { get; private set; } = [];
    public int TodayCount => All.Count(p => p.DaysAgo == 0);
    public int NoCheerCount => All.Count(p => !IsMe(p) && !CheeredToday.Contains(p.UserName));
    public bool IsMe(Prayer365Participant p) => string.Equals(p.UserName, Me, StringComparison.OrdinalIgnoreCase);
    public IReadOnlySet<string> CheeredToday { get; private set; } = new HashSet<string>();
    public string Me => User.UserName() ?? "";

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (!prayers.CanSee(User.IsPlatformAdmin()) || tenant.IsLobby) return NotFound();
        All = await prayers.ParticipantsAsync("recent", ct);
        CheeredToday = await cheer.SentTodayAsync(ct);
        F = F is "today" or "nocheer" ? F : null;
        Rows = F switch
        {
            "today" => All.Where(p => p.DaysAgo == 0).ToList(),
            "nocheer" => All.Where(p => !IsMe(p) && !CheeredToday.Contains(p.UserName)).ToList(),
            _ => All,
        };
        return Page();
    }

    public static string LastText(int daysAgo) => daysAgo switch { 0 => "오늘 기도", 1 => "어제 기도", _ => $"{daysAgo}일 전 기도" };
}
