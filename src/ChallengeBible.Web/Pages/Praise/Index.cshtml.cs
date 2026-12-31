using System.Security.Claims;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Praise;

/// <summary>`/{slug}/praise` 부서 찬양(ADR 0178 · 0183): 누구나 듣고, 부서 관리자와 플랫폼 관리자가 넣고 고치고 지운다. 찬송가는 모든 부서 공용.</summary>
public class IndexModel(PraiseService praise, TenantContext tenant) : PageModel, ITitled, IPublicTenantPage, IPlatformAdminTenantPage
{
    public string Title => "찬양";
    public TenantContext Tenant => tenant;
    public string Kind { get; private set; } = PraiseKind.Praise;
    public string KindName => PraiseKind.All.First(k => k.Key == Kind).Name;
    public IReadOnlyList<SongRow> Items { get; private set; } = [];
    public bool IsHymn => Kind == PraiseKind.Hymn;
    public bool CanManage => CanEdit(User, tenant);
    /// <summary>찬양곡을 고칠 수 있는 사람(목록 · 고치기 화면 공통): 이 부서 관리자, 플랫폼 관리자.</summary>
    internal static bool CanEdit(ClaimsPrincipal user, TenantContext tenant) => user.UserName() is not null && (tenant.IsAdmin || user.IsPlatformAdmin());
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
        if (tenant.IsLobby) return NotFound();
        if (!CanManage) return Forbid();
        await praise.DeleteAsync(id, k == PraiseKind.Hymn, User.UserName()!, ct);
        Msg = "곡을 지웠어요.";
        return Redirect($"/{tenant.Current.Slug}/praise?k={(PraiseKind.All.Any(x => x.Key == k) ? k : PraiseKind.Praise)}");
    }
}
