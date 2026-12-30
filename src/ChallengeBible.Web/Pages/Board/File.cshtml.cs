using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Board;

/// <summary>첨부파일 열기(ADR 0179): 승인 회원만. 사진 · PDF 는 화면에, 나머지는 내려받기로만.</summary>
public class FileModel(BoardService board) : BoardPageBase
{
    public async Task<IActionResult> OnGetAsync([FromRoute] int id, int dl, CancellationToken ct)
    {
        if (await board.OpenAsync(Kind, id, ct) is not { } f) return NotFound();
        Response.Headers.CacheControl = "private, no-cache";
        Response.Headers.XContentTypeOptions = "nosniff";
        var inline = f.File.ContentType.StartsWith("image/", StringComparison.Ordinal) || f.File.ContentType == "application/pdf";
        return new PhysicalFileResult(f.Path, f.File.ContentType) { EnableRangeProcessing = true, FileDownloadName = inline && dl == 0 ? "" : f.File.FileName };
    }
}
