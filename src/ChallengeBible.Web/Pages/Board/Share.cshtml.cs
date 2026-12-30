using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Board;

/// <summary>
/// `/{slug}/s/{key}` 카톡 전달 주소(ADR 0179, R-416): 승인 회원은 글로 바로 보낸다. 그 밖(카톡 미리보기 · 로그인 전 · 다른 부서)에는
/// 제목 · 부서 이름 · 대표 이미지만 보인다. 본문 · 첨부 · 댓글 · 글쓴이는 내보내지 않고, 조회수도 세지 않는다.
/// </summary>
public class ShareModel(BoardService board, TenantContext tenant) : PageModel, ITitled, IPublicTenantPage
{
    public string Title => PostTitle;
    public TenantContext Tenant => tenant;
    public string Kind { get; private set; } = "";
    public string PostTitle { get; private set; } = "";
    public string Image { get; private set; } = "";
    public bool LoggedIn => User.UserName() is not null;

    public async Task<IActionResult> OnGetAsync(string key, CancellationToken ct)
    {
        Response.Headers["X-Robots-Tag"] = "noindex, nofollow";
        if (tenant.IsLobby || await board.SharedAsync(key, ct) is not { } p) return NotFound();
        if (board.CanRead) return Redirect($"/{tenant.Current.Slug}/{p.Kind}/{p.Id}");
        (Kind, PostTitle) = (p.Kind, p.Title);
        Image = p.OgStoredName is { } og ? $"/{tenant.Current.Slug}/s/{key}/image?v={og[..8]}" : $"/images/og-{p.Kind}.png";
        return Page();
    }
}
