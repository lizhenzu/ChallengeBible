using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Board;

/// <summary>`/{slug}/notice/edit/{id?}` · `/{slug}/board/edit/{id?}` 글쓰기 · 고치기(ADR 0179). 화면은 글을 먼저 저장하고 파일을 하나씩 보낸다(요청 한도).</summary>
[RequestSizeLimit(Limit)]
[RequestFormLimits(MultipartBodyLengthLimit = Limit)]
public class EditModel(BoardService board, TenantContext tenant) : BoardPageBase, ITitled
{
    public const long Limit = (BoardService.MaxFiles + 1) * BoardService.MaxBytes + 1024 * 1024;
    public string Title => Id is null ? "글쓰기" : "글 고치기";
    public TenantContext Tenant => tenant;
    [FromRoute(Name = "id")] public int? Id { get; set; }
    public BoardPage? Item { get; private set; }
    public string? TitleText { get; private set; }
    public string? Body { get; private set; }
    public bool Pinned { get; private set; }
    public bool AllowComments { get; private set; } = true;
    public bool CanManage => board.CanManage(Kind);
    public string? Error { get; private set; }

    private async Task<IActionResult?> LoadAsync(CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        if (!board.CanWrite(Kind)) return Forbid();
        if (Id is not int i) return null;
        Item = await board.GetAsync(Kind, i, ct);
        if (Item is null) return NotFound();
        return board.CanEdit(Item.Post, User.UserName()!) ? null : Forbid();
    }

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (await LoadAsync(ct) is { } no) return no;
        if (Item?.Post is { } p) (TitleText, Body, Pinned, AllowComments) = (p.Title, p.Body, p.Pinned, p.AllowComments);
        return Page();
    }

    public async Task<IActionResult> OnPostAsync(string? title, string? body, bool pinned, bool allow, List<IFormFile> files, List<int> remove, IFormFile? og, bool ogClear, CancellationToken ct)
    {
        if (await LoadAsync(ct) is { } no) return no;
        var (saved, error) = await board.SaveAsync(Kind, Id, User.UserName()!, new(title, body, pinned, allow, files ?? [], remove ?? [], og, ogClear), ct);
        if (Request.Headers.Accept.ToString().Contains("application/json", StringComparison.Ordinal)) return new JsonResult(new { ok = error is null, id = saved, error });
        if (error is null) return Redirect($"/{tenant.Current.Slug}/{Kind}/{saved}");
        (Error, TitleText, Body, Pinned, AllowComments) = (error, title, body, pinned, allow);
        return Page();
    }

    /// <summary>파일 하나 붙이기: JSON { ok, error }.</summary>
    public async Task<IActionResult> OnPostUploadAsync(IFormFile? file, CancellationToken ct)
    {
        if (await LoadAsync(ct) is { } no) return no;
        var error = Id is int i ? await board.UploadAsync(Kind, i, User.UserName()!, file, ct) : BoardService.NotFound;
        return new JsonResult(new { ok = error is null, error });
    }
}
