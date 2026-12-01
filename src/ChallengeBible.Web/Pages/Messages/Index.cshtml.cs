using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Messages;

/// <summary>`/messages` 쪽지함(ADR 0112, 확정 시안 쪽지 ② ③ ⑧): 받은 쪽지 · 보낸 쪽지, 지우기, 전체 쪽지 [보내기 취소], 부서 홈 접수대(개선 · 불편) 보내기.</summary>
[Authorize]
public class IndexModel(MessageService messages, TenantResolver resolver, TenantContext tenant) : PageModel, ITitled
{
    /// <summary>부서가 있으면 ☰ 메뉴판 머리말(R-360).</summary>
    public bool HasDept { get; private set; }
    public TenantContext Tenant => tenant;
    public string Title => "쪽지";
    /// <summary>쓰기 버튼 글자(시안 2026-11-30): 교사 · 관리자 「쪽지 쓰기」, 학생 · 학부모 「쪽지 보내기」. 모두 쓸 수 있다(개인쪽지).</summary>
    public string WriteText { get; private set; } = "쪽지 보내기";
    [BindProperty(SupportsGet = true)] public string Box { get; set; } = "in";
    [TempData] public string? Msg { get; set; }
    /// <summary>보낸 쪽지함 줄의 [삭제] · [보내기 취소]를 누르면 그 쪽지에 대한 확인 팝업(?ask=delete|cancel&aid=번호).</summary>
    [BindProperty(SupportsGet = true)] public string? Ask { get; set; }
    [BindProperty(SupportsGet = true, Name = "aid")] public long AskId { get; set; }
    public MsgRow? AskRow => Box == "sent" && Ask is "delete" or "cancel" ? Rows.FirstOrDefault(r => r.Id == AskId && (Ask == "delete" || (r.Broadcast && !r.Canceled))) : null;
    public List<MsgRow> Rows { get; private set; } = [];
    public int Unread { get; private set; }
    public bool IsPlatformAdmin => User.IsPlatformAdmin();
    private string Me => User.UserName()!;

    public async Task OnGetAsync(CancellationToken ct)
    {
        HasDept = await MsgDept.UseAsync(HttpContext, messages, resolver, ct);
        Box = Box == "sent" ? "sent" : "in";
        Unread = await messages.UnreadAsync(Me, ct);
        WriteText = IsPlatformAdmin || (await messages.GroupDeptsAsync(Me, ct)).Count > 0 ? "쪽지 쓰기" : "쪽지 보내기";
        Rows = Box == "sent" ? await messages.SentAsync(Me, ct) : await messages.InboxAsync(Me, ct);
    }

    public async Task<IActionResult> OnPostDeleteAsync(long id, string? box, CancellationToken ct)
    {
        Msg = await messages.DeleteAsync(Me, id, ct) == MsgError.None ? "지웠어요. 내 쪽지함에서만 지워졌어요." : MessageService.Text(MsgError.NotFound);
        return Redirect("/messages" + (box == "sent" ? "?box=sent" : ""));
    }

    /// <summary>보내기 취소(단체쪽지). del 이면 내 보낸 쪽지함에서도 지운다(「취소하고 삭제도 하기」, 2026-12-01 시안).</summary>
    public async Task<IActionResult> OnPostCancelAsync(long id, bool del, CancellationToken ct)
    {
        var e = await messages.CancelAsync(Me, id, ct);
        if (e == MsgError.None && del) e = await messages.DeleteAsync(Me, id, ct);
        Msg = e == MsgError.None ? "보내기를 취소했어요. 모두의 쪽지함에서 사라졌어요." + (del ? " 내 쪽지함에서도 지웠어요." : "") : MessageService.Text(e);
        return Redirect("/messages?box=sent");
    }

    /// <summary>부서 홈 개선 · 불편 접수대(확정 시안 쪽지 ①): superadmin 에게. 익명이면 부서만.</summary>
    public async Task<IActionResult> OnPostFeedbackAsync(int tid, string? body, bool anon, string? back, CancellationToken ct)
    {
        var e = await messages.FeedbackAsync(Me, tid, body, anon, ct);
        TempData["fb"] = e == MsgError.None ? (anon ? "익명으로 보냈어요. 고마워요!" : "플랫폼 관리자에게 보냈어요. 답장은 쪽지함에서 볼 수 있어요.") : MessageService.Text(e);
        var url = back is { Length: > 0 } b && Url.IsLocalUrl(b) ? b : "/";
        return Redirect(url + "#fbT");
    }
}
