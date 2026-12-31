using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;

namespace ChallengeBible.Web.Pages.Album;

/// <summary>`/{slug}/media` 앨범·동영상(ADR 0185, 확정 시안 1안): 「사진첩 보기」와 「동영상 보기」 두 버튼. 동영상은 우리 부서 사람만.</summary>
public class MediaModel(AlbumService albums, AlbumVideoService videos, TenantContext tenant) : AlbumPageBase, ITitled, IPublicTenantPage
{
    public const string Name = "앨범·동영상";
    public string Title => Name;
    public TenantContext Tenant => tenant;
    public int AlbumCount { get; private set; }
    public int VideoCount { get; private set; }
    public bool CanSeeVideos => videos.CanSee(Viewer);
    public bool LoggedIn => Viewer.LoggedIn;

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        AlbumCount = (await albums.ListAsync(Viewer, ct: ct)).Count;
        if (CanSeeVideos) VideoCount = await videos.CountAsync(ct);
        return Page();
    }
}
