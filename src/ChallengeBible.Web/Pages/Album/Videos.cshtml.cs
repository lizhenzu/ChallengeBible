using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;

namespace ChallengeBible.Web.Pages.Album;

/// <summary>`/{slug}/video` 동영상 목록(ADR 0185, R-420): 우리 부서 사람과 플랫폼 관리자만 본다. 누르면 그 자리에서 재생.</summary>
public class VideosModel(AlbumVideoService videos, TenantContext tenant) : AlbumPageBase, ITitled, IPlatformAdminTenantPage
{
    public string Title => "동영상";
    public TenantContext Tenant => tenant;
    public IReadOnlyList<VideoRow> Items { get; private set; } = [];
    public bool CanAdd => videos.CanAdd(Viewer);
    [TempData] public string? Msg { get; set; }

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        if (!videos.CanSee(Viewer)) return Forbid();
        Items = await videos.ListAsync(Viewer, ct);
        return Page();
    }

    public async Task<IActionResult> OnPostDeleteAsync(int id, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        if (!CanAdd) return Forbid();
        Msg = await videos.DeleteAsync(id, Viewer, ct) ? "동영상을 지웠어요." : "지울 수 없는 동영상이에요.";
        return Redirect($"/{tenant.Current.Slug}/video");
    }
}
