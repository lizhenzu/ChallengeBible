using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Account;

/// <summary>
/// `/account/recover` 비밀번호 찾기 시작(ADR 0158, R-395). 이메일 또는 아이디를 넣으면 계정에 맞춰 길을 나눈다:
/// 생일 · 전화가 있으면 본인 확인(3A), 아니면 이메일 링크(3B). 없는 계정 · 관리자 계정도 같은 화면으로 간다.
/// 로그인 화면 칸에 적어 둔 값은 브라우저 안(sessionStorage)으로 이어받는다 — 주소줄 · 서버 기록에 이메일이 남지 않게.
/// </summary>
public class RecoverModel(PasswordRecoveryService recovery, IConfiguration config, IHostEnvironment env) : PageModel, ITitled
{
    public string Title => "비밀번호 찾기";

    [BindProperty] public string Login { get; set; } = "";
    public string? Error { get; private set; }

    /// <summary>「보낸 곳」 화면의 「주소가 틀렸나요? 다시 입력하기」로 오면 방금 친 값을 칸에 채워 준다(한 번만).</summary>
    public void OnGet() => Login = TempData[RecoverUrl.LoginKey] as string ?? "";

    public async Task<IActionResult> OnPostAsync(CancellationToken ct)
    {
        var login = (Login ?? "").Trim();
        if (login.Length == 0 || login.Length > 254) { Error = "이메일이나 아이디를 넣어 주세요."; return Page(); }

        TempData[RecoverUrl.LoginKey] = login;
        if (await recovery.PathAsync(login, ct) == RecoverPath.Verify) return RedirectToPage("/Account/RecoverVerify");

        if (RecoverUrl.Base(HttpContext, config, env) is { } baseUrl) await recovery.RequestLinkAsync(login, RecoverUrl.Ip(HttpContext), baseUrl, ct);
        return RedirectToPage("/Account/RecoverSent");
    }
}
