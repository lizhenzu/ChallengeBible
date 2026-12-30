using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Platform;

/// <summary>`/platform/logins?t=` 최근 접속(ADR 0176, R-411). 플랫폼 관리자만.</summary>
[Authorize(Policy = CurrentUser.PlatformAdminPolicy)]
public class LoginsModel(LastLoginService logins) : PageModel, ITitled
{
    public string Title => "최근 접속";
    public LastLogins? Data { get; private set; }
    public int? T { get; private set; }

    public async Task OnGetAsync(int? t, CancellationToken ct)
    {
        T = t;
        Data = await logins.ListAsync(User.UserName()!, t, LastLoginService.MaxRows, ct);
    }
}
