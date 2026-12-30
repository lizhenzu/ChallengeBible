using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Board;

/// <summary>
/// `/{slug}/s/{key}` 카톡 전달 주소(ADR 0179 · 0180, R-416): 미리보기 수집기는 제목 · 부서 이름 · 대표 이미지를 읽고, 사람은 글로 바로 간다.
/// </summary>
public class ShareModel(BoardService board, TenantContext tenant) : PageModel, ITitled, IPublicTenantPage
{
    public string Title => Post.Title;
    public TenantContext Tenant => tenant;
    public BoardPost Post { get; private set; } = null!;
    public string PostUrl => $"/{tenant.Current.Slug}/{Post.Kind}/{Post.Id}";
    public string Image => BoardService.OgUrl(Post, tenant.Current.Slug);

    public async Task<IActionResult> OnGetAsync(string key, CancellationToken ct)
    {
        Response.Headers["X-Robots-Tag"] = "noindex, nofollow";
        if (tenant.IsLobby || await board.SharedAsync(key, ct) is not { } p) return NotFound();
        Post = p;
        return board.CanJoin ? Redirect(PostUrl) : Page();
    }
}
