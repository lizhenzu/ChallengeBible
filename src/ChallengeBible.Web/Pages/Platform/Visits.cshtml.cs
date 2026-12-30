using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Platform;

/// <summary>`/platform/visits?d=` 방문 통계(ADR 0182, R-417). 플랫폼 관리자만.</summary>
[Authorize(Policy = CurrentUser.PlatformAdminPolicy)]
public class VisitsModel(VisitService visits) : PageModel, ITitled
{
    public string Title => "방문 통계";
    public VisitStats? Data { get; private set; }
    public int D { get; private set; }

    public async Task OnGetAsync(int? d, CancellationToken ct)
    {
        D = d is { } v && VisitService.Ranges.Contains(v) ? v : 30;
        Data = await visits.StatsAsync(User.UserName()!, D, ct);
    }
}
