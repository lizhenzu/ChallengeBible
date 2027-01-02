using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Account;

/// <summary>`/account/recover-help` 선생님께 도움 요청(ADR 0158): 부서 · 이름(· 연락 방법)만 받아 그 부서 늘 관리자 쪽지로 보낸다(ADR 0197).</summary>
public class RecoverHelpModel(PasswordRecoveryService recovery) : PageModel, ITitled
{
    public string Title => "선생님께 도움 요청";

    [BindProperty] public int TenantId { get; set; }
    [BindProperty] public string? PersonName { get; set; }
    [BindProperty] public string? Contact { get; set; }
    public IReadOnlyList<RecoverDept> Depts { get; private set; } = [];
    public bool Done { get; private set; }
    public string? Error { get; private set; }

    public async Task OnGetAsync(CancellationToken ct) => Depts = await recovery.DeptsAsync(ct);

    public async Task<IActionResult> OnPostAsync(CancellationToken ct)
    {
        Depts = await recovery.DeptsAsync(ct);
        if (await recovery.RequestHelpAsync(TenantId, PersonName, Contact, RecoverUrl.Ip(HttpContext), ct)) { Done = true; return Page(); }
        Error = "보내지 못했어요. 부서와 이름을 확인하고, 잠시 뒤에 다시 해 주세요.";
        return Page();
    }
}
