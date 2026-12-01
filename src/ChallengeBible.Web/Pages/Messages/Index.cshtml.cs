using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Messages;

/// <summary>
/// `/messages` 쪽지함(ADR 0151, R-380, 시안 A+C): 탭 「대화 / 단체쪽지」, 맨 위 알림 한 줄, 대화 칩 필터, 쓰기 버튼 하단 고정.
/// 지우기 · 보내기 취소 · 부서 홈 접수대(개선 · 불편) 보내기는 그대로.
/// </summary>
[Authorize]
public class IndexModel(MessageService messages, TenantResolver resolver, TenantContext tenant) : PageModel, ITitled
{
    public bool HasDept { get; private set; }
    public TenantContext Tenant => tenant;
    public string Title => "쪽지";
    /// <summary>쓰기 버튼 글자: 교사 · 관리자 「쪽지 쓰기」, 학생 · 학부모 「쪽지 보내기」.</summary>
    public string WriteText { get; private set; } = "쪽지 보내기";
    public bool Staff { get; private set; }
    /// <summary>conv = 대화 · group = 단체쪽지.</summary>
    [BindProperty(SupportsGet = true)] public string Tab { get; set; } = "conv";
    /// <summary>대화 칩 필터: unread · 학생 · 교사 · 학부모(없으면 전체).</summary>
    [BindProperty(SupportsGet = true, Name = "f")] public string? Filter { get; set; }
    [BindProperty(SupportsGet = true)] public string? Ask { get; set; }
    [BindProperty(SupportsGet = true, Name = "aid")] public long AskId { get; set; }
    [TempData] public string? Msg { get; set; }
    public List<MsgConv> All { get; private set; } = [];
    public List<MsgConv> Convs { get; private set; } = [];
    public List<MsgRow> GroupRows { get; private set; } = [];
    public MsgRow? LatestAlert { get; private set; }
    public (int Conv, int Group, int Alert) Counts { get; private set; }
    public int Unread { get; private set; }
    public bool ShowGroupTab { get; private set; }
    public bool IsPlatformAdmin => User.IsPlatformAdmin();
    public MsgRow? AskRow => Tab == "group" && Ask is "delete" or "cancel" ? GroupRows.FirstOrDefault(r => r.Id == AskId && (Ask == "delete" || r.Cancelable)) : null;
    public static readonly string[] Roles = ["학생", "교사", "학부모"];
    private string Me => User.UserName()!;

    public async Task OnGetAsync(CancellationToken ct)
    {
        HasDept = await MsgDept.UseAsync(HttpContext, messages, resolver, ct);
        Unread = await messages.UnreadAsync(Me, ct);
        Staff = IsPlatformAdmin || (await messages.GroupDeptsAsync(Me, ct)).Count > 0;
        WriteText = Staff ? "쪽지 쓰기" : "쪽지 보내기";
        Counts = await messages.BoxCountsAsync(Me, ct);
        GroupRows = await messages.GroupBoxAsync(Me, ct);
        ShowGroupTab = Staff || GroupRows.Count > 0;   // 학생 · 학부모도 받은 단체쪽지가 있으면 탭이 보인다
        Tab = Tab == "group" && ShowGroupTab ? "group" : "conv";
        LatestAlert = (await messages.AlertsAsync(Me, false, ct)).FirstOrDefault();
        All = await messages.ConversationsAsync(Me, ct);
        Convs = Filter switch
        {
            "unread" => All.Where(c => c.Unread > 0).ToList(),
            { } r when Roles.Contains(r) => All.Where(c => c.Role == r).ToList(),
            _ => All,
        };
        if (Filter is not null && Filter != "unread" && !Roles.Contains(Filter)) Filter = null;
    }

    private string Back(string? back, string fallback) => back is { Length: > 0 } b && Url.IsLocalUrl(b) && b.StartsWith("/messages", StringComparison.Ordinal) ? b : fallback;

    public async Task<IActionResult> OnPostDeleteAsync(long id, string? box, string? back, CancellationToken ct)
    {
        Msg = await messages.DeleteAsync(Me, id, ct) == MsgError.None ? "지웠어요. 내 쪽지함에서만 지워졌어요." : MessageService.Text(MsgError.NotFound);
        return Redirect(Back(back, "/messages"));
    }

    /// <summary>보내기 취소(개인 · 단체쪽지). del 이면 내 쪽지함에서도 지운다(「취소하고 나도 삭제」).</summary>
    public async Task<IActionResult> OnPostCancelAsync(long id, bool del, string? back, CancellationToken ct)
    {
        var e = await messages.CancelAsync(Me, id, ct);
        if (e == MsgError.None && del) e = await messages.DeleteAsync(Me, id, ct);
        Msg = e == MsgError.None ? "보내기를 취소했어요. 받는 사람 쪽지함에서 사라졌어요." + (del ? " 내 쪽지함에서도 지웠어요." : "") : MessageService.Text(e);
        return Redirect(Back(back, "/messages"));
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
