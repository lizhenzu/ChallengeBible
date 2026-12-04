using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.TestTools;

/// <summary>옛 상황별 로그인 주소(ADR 0095 · 0102). 2026-12-04 테스트 로그인 페이지(/account/test-login, 시나리오 표)로 옮겼다.</summary>
public class LoginModel : PageModel
{
    public IActionResult OnGet() => Redirect("/account/test-login");
}
