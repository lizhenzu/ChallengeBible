using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Account;

/// <summary>`/account/recover-verify` 3A: 생일 + 전화 뒤 4자리로 그 자리에서 본인 확인(ADR 0158). 맞으면 새 비밀번호 화면.</summary>
public class RecoverVerifyModel(PasswordRecoveryService recovery, IConfiguration config, IHostEnvironment env) : PageModel, ITitled
{
    public string Title => "본인 확인";

    [BindProperty] public string Login { get; set; } = "";
    [BindProperty] public int BMonth { get; set; }
    [BindProperty] public int BDay { get; set; }
    [BindProperty] public string? Last4 { get; set; }
    public string? Error { get; private set; }

    public IActionResult OnGet()
    {
        if (TempData.Peek(RecoverUrl.LoginKey) as string is not { Length: > 0 } login) return RedirectToPage("/Account/Recover");
        Login = login;
        return Page();
    }

    public async Task<IActionResult> OnPostAsync(CancellationToken ct)
    {
        Login = (Login ?? "").Trim();
        var r = await recovery.VerifyAsync(Login, BMonth, BDay, Last4, RecoverUrl.Ip(HttpContext), ct);
        if (r.Token is not null) return Redirect($"/account/reset-password?t={Uri.EscapeDataString(r.Token)}");
        Error = r.Blocked ? "여러 번 틀려서 잠시 쉬어요. 15분 뒤에 다시 해 주세요." : "입력한 정보가 맞지 않아요. 다시 확인해 주세요.";
        Last4 = "";
        return Page();
    }

    /// <summary>「이메일로 링크 받기」 — 3B 와 같은 길.</summary>
    public async Task<IActionResult> OnPostEmailAsync(CancellationToken ct)
    {
        Login = (Login ?? "").Trim();
        TempData[RecoverUrl.LoginKey] = Login;
        if (RecoverUrl.Base(HttpContext, config, env) is { } baseUrl) await recovery.RequestLinkAsync(Login, RecoverUrl.Ip(HttpContext), baseUrl, ct);
        return RedirectToPage("/Account/RecoverSent");
    }
}
