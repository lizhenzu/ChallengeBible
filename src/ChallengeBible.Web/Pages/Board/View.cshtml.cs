using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Board;

/// <summary>`/{slug}/notice/{id}` · `/{slug}/board/{id}` 글(ADR 0179): 내용 · 첨부 · 댓글 · 주소 복사. 누구나 보고(ADR 0180) 쓰기는 승인 회원만.</summary>
public partial class ViewModel(BoardService board, TenantContext tenant, TimeProvider time) : BoardPageBase, ITitled, IPublicTenantPage
{
    public string Title => Item?.Post.Title ?? BoardKind.Name(Kind);
    public TenantContext Tenant => tenant;
    [FromRoute(Name = "id")] public int Id { get; set; }
    public BoardPage Item { get; private set; } = null!;
    public BoardService Board => board;
    public string Me => User.UserName() ?? "";
    [TempData] public string? Msg { get; set; }
    /// <summary>저장하지 못한 댓글(다시 보여 준다).</summary>
    [TempData] public string? Draft { get; set; }
    public string ShareUrl => $"{Request.Scheme}://{Request.Host}/{tenant.Current.Slug}/s/{Item.Post.ShareKey}";
    private string Here => $"/{tenant.Current.Slug}/{Kind}/{Id}";
    public string Day(DateTime utc) => IndexModel.DayText(utc, tenant, time);

    [GeneratedRegex(@"(https?://[^\s<>""]*[^\s<>"".,!?)])")]
    private static partial Regex UrlRx();
    /// <summary>내용을 글과 주소로 나눈다(주소만 링크로, 나머지는 글자 그대로).</summary>
    public static IEnumerable<(string Text, bool Url)> Parts(string body) => UrlRx().Split(body).Where(s => s.Length > 0).Select(s => (s, UrlRx().IsMatch(s)));

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        if (await board.GetAsync(Kind, Id, ct) is null) return NotFound();
        NoIndex();
        await CountAsync(ct);
        Item = (await board.GetAsync(Kind, Id, ct))!;
        return Item is null ? NotFound() : Page();
    }

    /// <summary>조회수(R-415): 로그인한 사람은 계정, 아니면 쿠키로 하루 한 번. 가장 로그인과 미리보기 수집기는 세지 않는다.</summary>
    private async Task CountAsync(CancellationToken ct)
    {
        if (User.ImpersonatorId() is not null) return;   // 가장 중에는 그 사람이 읽은 것이 아니다
        if (Me.Length > 0) { await board.ViewedAsync(Id, Me, ct); return; }
        if (BoardService.IsRobot(Request)) return;
        var (name, today) = ($"bbs{Id}", board.Today.ToString("yyyyMMdd", System.Globalization.CultureInfo.InvariantCulture));
        if (Request.Cookies[name] == today) return;
        Response.Cookies.Append(name, today, new CookieOptions { Path = Here, HttpOnly = true, Secure = Request.IsHttps, SameSite = SameSiteMode.Lax, MaxAge = TimeSpan.FromDays(1) });
        await board.GuestViewedAsync(Id, ct);
    }

    public async Task<IActionResult> OnPostCommentAsync(int? parent, string? body, CancellationToken ct)
    {
        if (await board.CommentAsync(Kind, Id, Me, parent, body, ct) is { } error) { Msg = error; if (parent is null && body?.Length <= BoardService.CommentMax) Draft = body; }
        return Redirect(Here + "#comments");
    }

    public async Task<IActionResult> OnPostDeleteCommentAsync(int comment, CancellationToken ct)
    {
        Msg = await board.DeleteCommentAsync(Kind, Id, comment, Me, ct) ? "댓글을 지웠어요." : BoardService.NotAllowed;
        return Redirect(Here + "#comments");
    }

    public async Task<IActionResult> OnPostDeleteAsync(CancellationToken ct)
    {
        if (!await board.DeleteAsync(Kind, Id, Me, ct)) return Forbid();
        Msg = "글을 지웠어요.";
        return Redirect($"/{tenant.Current.Slug}/{Kind}");
    }

    public async Task<IActionResult> OnPostManageAsync(bool? pinned, bool? allow, CancellationToken ct)
    {
        Msg = await board.ManageAsync(Kind, Id, Me, pinned, allow, ct)
            ?? (pinned is bool p ? (p ? "맨 위에 고정했어요." : "고정을 풀었어요.") : allow == true ? "댓글을 받아요." : "댓글을 막았어요.");
        return Redirect(Here);
    }
}
