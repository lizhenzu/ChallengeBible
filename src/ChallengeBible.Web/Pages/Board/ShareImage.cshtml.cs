using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Board;

/// <summary>글쓴이가 고른 대표 이미지(ADR 0179). 카톡이 로그인 없이 읽는다. 다른 첨부는 이 주소로 열리지 않는다.</summary>
public class ShareImageModel(BoardService board) : PageModel, IPublicTenantPage
{
    public async Task<IActionResult> OnGetAsync(string key, CancellationToken ct)
    {
        if (await board.SharedAsync(key, ct) is not { } p || board.OgPath(p) is not { } path) return NotFound();
        Response.Headers["X-Robots-Tag"] = "noindex";
        Response.Headers.XContentTypeOptions = "nosniff";
        Response.Headers.CacheControl = "public, max-age=3600";
        return new PhysicalFileResult(path, path.EndsWith(".png", StringComparison.Ordinal) ? "image/png" : "image/jpeg");
    }
}
