using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Account;

/// <summary>예전 주소(R-341 본인 확인, ADR 0119). ADR 0149 로 본인 확인이 없어져 새 후보 화면(S4)으로 보낸다.</summary>
public class LinkModel : PageModel
{
    public IActionResult OnGet() => Redirect("/account/match");
    public IActionResult OnPost() => Redirect("/account/match");
}
