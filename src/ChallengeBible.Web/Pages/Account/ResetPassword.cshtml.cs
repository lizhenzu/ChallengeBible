using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Account;

/// <summary>
/// `/account/reset-password?t=` 새 비밀번호 정하기(ADR 0158). 이메일 링크(3B)나 본인 확인(3A)을 거친 사람만 연다.
/// 링크는 30분 · 한 번뿐이고, 주소(토큰)가 Referer 로 새어 나가지 않게 한다.
/// </summary>
public class ResetPasswordModel(PasswordRecoveryService recovery) : PageModel, ITitled
{
    public string Title => "새 비밀번호";
    public const string DoneKey = "pw-reset-done";

    [BindProperty(Name = "t", SupportsGet = true)] public string? Token { get; set; }
    [BindProperty] public string Password { get; set; } = "";
    [BindProperty] public string PasswordConfirm { get; set; } = "";

    public string? DisplayName { get; private set; }
    public bool BadLink { get; private set; }
    public FieldErrors Errors { get; private set; } = new();

    private void Guard()
    {
        Response.Headers.CacheControl = "no-store";
        Response.Headers["Referrer-Policy"] = "no-referrer";
    }

    public async Task OnGetAsync(CancellationToken ct)
    {
        Guard();
        var user = await recovery.ResolveAsync(Token, ct);
        BadLink = user is null;
        DisplayName = user?.DisplayName;
    }

    public async Task<IActionResult> OnPostAsync(CancellationToken ct)
    {
        Guard();
        var (errors, bad) = await recovery.ResetAsync(Token, Password, PasswordConfirm, ct);
        if (bad) { BadLink = true; return Page(); }
        if (!errors.Ok)
        {
            Errors = errors;
            DisplayName = (await recovery.ResolveAsync(Token, ct))?.DisplayName;
            return Page();
        }
        TempData[DoneKey] = "1";
        return Redirect("/account/login");   // 자동 로그인은 하지 않는다
    }
}
