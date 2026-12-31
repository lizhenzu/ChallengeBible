using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;

namespace ChallengeBible.Web.Pages.Album;

/// <summary>`/{slug}/video/edit/{id?}` 동영상 추가 · 고치기(ADR 0185, R-420): 교사와 관리자. 교사는 자기 것만 고친다.</summary>
public class VideoEditModel(AlbumVideoService videos, TenantContext tenant) : AlbumPageBase, ITitled, IPlatformAdminTenantPage
{
    public string Title => _editing ? "동영상 고치기" : "동영상 추가";
    private bool _editing;
    public TenantContext Tenant => tenant;
    public string? TitleText { get; private set; }
    public string? Youtube { get; private set; }
    public string? Error { get; private set; }

    public async Task<IActionResult> OnGetAsync(int? id, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        if (!videos.CanAdd(Viewer)) return Forbid();
        if (id is int i)
        {
            if (await videos.GetEditableAsync(i, Viewer, ct) is not { } v) return NotFound();
            (_editing, TitleText, Youtube) = (true, v.Title, "https://youtu.be/" + v.VideoId);
        }
        return Page();
    }

    public async Task<IActionResult> OnPostAsync(int? id, string? title, string? youtube, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        if (!videos.CanAdd(Viewer)) return Forbid();
        if (await videos.SaveAsync(id, title, youtube, Viewer, ct) is { } error)
        {
            (_editing, Error, TitleText, Youtube) = (id is not null, error, title, youtube);
            return Page();
        }
        TempData["Msg"] = id is null ? "동영상을 넣었어요." : "동영상을 고쳤어요.";
        return Redirect($"/{tenant.Current.Slug}/video");
    }
}
