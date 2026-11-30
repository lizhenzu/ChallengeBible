using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Account;

/// <summary>S6 완료 · 첫 진입(ADR 0149, 확정 시안 signup-flow S6): 「오늘의 미션 보기」는 내 부서 홈(R-372).</summary>
public class DoneModel(AccountService accounts) : PageModel, ITitled
{
    public string Title => "준비 끝났어요";
    public string Home { get; private set; } = "/";

    public async Task OnGetAsync(CancellationToken ct) => Home = await accounts.HomePathAsync(User.UserName()!, ct);
}
