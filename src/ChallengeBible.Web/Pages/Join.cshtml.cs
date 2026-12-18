using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages;

/// <summary>
/// `/join` — 예전 부서 참여 신청 주소(0045 · 0059). 2026-12-18 사용자 「최신 하나의 화면으로 통일」: 부서 고르기는
/// `/account/onboard`(ADR 0149 S3) 하나뿐이다. 예전 주소 · 초대 주소(`/join?code=…`)로 와도 그 화면으로 보낸다(코드는 그대로 넘김).
/// </summary>
public class JoinModel : PageModel
{
    [BindProperty(SupportsGet = true)] public string? Code { get; set; }

    public IActionResult OnGet() =>
        LocalRedirect("/account/onboard" + (string.IsNullOrWhiteSpace(Code) ? "" : "?code=" + Uri.EscapeDataString(Code.Trim())));
}
