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
    /// <summary>고른 종류. 비어 있으면 「전체」(처음 열었을 때, ADR 0184).</summary>
    public string? Kind { get; private set; }
    public bool IsAll => Kind is null;
    public string KindName => Kind is null ? "전체" : PraiseKind.All.First(k => k.Key == Kind).Name;
    /// <summary>종류별 곡 묶음. 「전체」에서는 곡이 없는 종류를 뺀다.</summary>
    public IReadOnlyList<SongGroup> Groups { get; private set; } = [];
    public int Count => Groups.Sum(g => g.Items.Count);
    public bool CanManage => CanEdit(User, tenant);
    /// <summary>찬양곡을 고칠 수 있는 사람(목록 · 고치기 화면 공통): 이 부서 관리자, 플랫폼 관리자.</summary>
    internal static bool CanEdit(ClaimsPrincipal user, TenantContext tenant) => user.UserName() is not null && (tenant.IsAdmin || user.IsPlatformAdmin());
    [TempData] public string? Msg { get; set; }

    public async Task<IActionResult> OnGetAsync(string? k, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        if (PraiseKind.All.Any(x => x.Key == k)) Kind = k!;
        var groups = new List<SongGroup>();
        foreach (var (key, name) in PraiseKind.All.Where(x => IsAll || x.Key == Kind))
            groups.Add(new(key, name, await praise.ListAsync(key, ct)));
        Groups = groups.Where(g => g.Items.Count > 0).ToList();
        return Page();
    }

    public async Task<IActionResult> OnPostDeleteAsync(int id, string? k, bool all, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        if (!CanManage) return Forbid();
        await praise.DeleteAsync(id, k == PraiseKind.Hymn, User.UserName()!, ct);
        Msg = "곡을 지웠어요.";
        return Redirect($"/{tenant.Current.Slug}/praise{(!all && PraiseKind.All.Any(x => x.Key == k) ? "?k=" + k : "")}");
    }
}

/// <summary>찬양 화면의 한 종류와 그 곡들.</summary>
public sealed record SongGroup(string Kind, string Name, IReadOnlyList<SongRow> Items);
