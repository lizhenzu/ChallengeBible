using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Account;

/// <summary>
/// `/account/recover-sent` 3B: 「메일을 확인해 주세요」(ADR 0158). 계정이 있든 없든, 메일이 갔든 안 갔든 문구가 똑같다 — 가입 여부를 알아내지 못하게.
/// </summary>
public class RecoverSentModel(PasswordRecoveryService recovery, IConfiguration config, IHostEnvironment env) : PageModel, ITitled
{
    public string Title => "메일을 확인해 주세요";

    [BindProperty] public string? Login { get; set; }
    public bool Again { get; private set; }

    public void OnGet() => Login = TempData.Peek(RecoverUrl.LoginKey) as string;

    /// <summary>다시 보내기(1분에 한 번 — 너무 일러도 화면은 같다).</summary>
    public async Task<IActionResult> OnPostAsync(CancellationToken ct)
    {
        Login = (Login ?? "").Trim();
        TempData[RecoverUrl.LoginKey] = Login;
        if (Login.Length > 0 && Login.Length <= 254 && RecoverUrl.Base(HttpContext, config, env) is { } baseUrl)
            await recovery.RequestLinkAsync(Login, RecoverUrl.Ip(HttpContext), baseUrl, ct);
        Again = true;
        return Page();
    }
}
