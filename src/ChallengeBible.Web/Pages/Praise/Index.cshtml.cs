using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Praise;

/// <summary>`/{slug}/praise` 부서 찬양(ADR 0178): 누구나 듣고, 부서 관리자는 넣고 고치고 지운다.</summary>
public class IndexModel(PraiseService praise, TenantContext tenant) : PageModel, ITitled, IPublicTenantPage
{
    public string Title => "찬양";
    public TenantContext Tenant => tenant;
    public string Kind { get; private set; } = PraiseKind.Praise;
    public string KindName => PraiseKind.All.First(k => k.Key == Kind).Name;
    public IReadOnlyList<PraiseSong> Items { get; private set; } = [];
    public bool CanManage => User.UserName() is not null && tenant.IsAdmin;   // 고치기 화면의 [TenantRoles] 와 같은 조건
    [TempData] public string? Msg { get; set; }

    public async Task<IActionResult> OnGetAsync(string? k, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        if (PraiseKind.All.Any(x => x.Key == k)) Kind = k!;
        Items = await praise.ListAsync(Kind, ct);
        return Page();
    }

    public async Task<IActionResult> OnPostDeleteAsync(int id, string? k, CancellationToken ct)
    {
        if (!CanManage) return Forbid();
        await praise.DeleteAsync(id, ct);
        Msg = "곡을 지웠어요.";
        return Redirect($"/{tenant.Current.Slug}/praise?k={(PraiseKind.All.Any(x => x.Key == k) ? k : PraiseKind.Praise)}");
    }
}
