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
    /// <summary>쓰기 버튼 글자: 모든 역할 「쪽지 쓰기」(2026-12-01 용어 통일).</summary>
    public string WriteText { get; private set; } = "쪽지 쓰기";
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
        try { await messages.PurgeExpiredAsync(ct); } catch (Exception) { }   // R-387: 쪽지함을 열 때도 30일 지난 쪽지를 지운다(실패해도 화면은 연다)
        HasDept = await MsgDept.UseAsync(HttpContext, messages, resolver, ct);
        Unread = await messages.UnreadAsync(Me, ct);
        Staff = IsPlatformAdmin || (await messages.GroupDeptsAsync(Me, ct)).Count > 0;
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

    /// <summary>
    /// 대화 화면에서 눌렀다면 돌아갈 곳을 다시 잡는다: 대화 번호(= 가장 새 쪽지)가 방금 지운 쪽지일 수 있어 그대로 돌아가면 404 가 된다(2026-12-01 운영 오류).
    /// 그 사람과의 대화가 아직 있으면 그 대화의 가장 새 쪽지로, 비었으면 쪽지함으로.
    /// 읽기 화면(/messages/{번호})에서 눌렀고 그 쪽지가 이제 열리지 않으면 그 쪽지가 있던 목록으로(R-360, 2026-12-22 운영 오류).
    /// </summary>
    private async Task<string> ConvBackAsync(string? back, string fallback, Func<Task> act, CancellationToken ct)
    {
        var target = Back(back, fallback);
        var read = System.Text.RegularExpressions.Regex.Match(target, @"^/messages/(\d+)$");
        if (read.Success && long.TryParse(read.Groups[1].Value, out var rid))
        {
            var row = await messages.OpenAsync(Me, rid, ct);   // 지운 뒤에는 종류를 알 수 없어 먼저 본다
            await act();
            return await messages.OpenAsync(Me, rid, ct) is not null ? target : ListOf(row);
        }
        var m = System.Text.RegularExpressions.Regex.Match(target, @"^/messages/c/(\d+)$");
        var peer = m.Success && long.TryParse(m.Groups[1].Value, out var key) ? await messages.PeerAsync(Me, key, ct) : null;
        await act();
        if (!m.Success) return target;
        var next = peer is null ? null : await messages.ConvKeyAsync(Me, peer.UserName, ct);
        return next is long k ? $"/messages/c/{k}" : "/messages";
    }

    /// <summary>그 쪽지가 있던 목록: 단체쪽지 탭 · 알림(받은 자동 알림 · 개선 쪽지) · 그 밖은 대화 목록.</summary>
    private static string ListOf(MsgRow? r) => r switch
    {
        { Broadcast: true } => "/messages?tab=group",
        { Mine: false } and ({ System: true } or { Feedback: true }) => "/messages/alerts",
        _ => "/messages",
    };

    public async Task<IActionResult> OnPostDeleteAsync(long id, string? box, string? back, CancellationToken ct)
    {
        var to = await ConvBackAsync(back, "/messages", async () =>
            Msg = await messages.DeleteAsync(Me, id, ct) == MsgError.None ? "지웠어요. 내 쪽지함에서만 지워졌어요." : MessageService.Text(MsgError.NotFound), ct);
        return Redirect(to);
    }

    /// <summary>보내기 취소(개인 · 단체쪽지). del 이면 내 쪽지함에서도 지운다(「취소하고 나도 삭제」).</summary>
    public async Task<IActionResult> OnPostCancelAsync(long id, bool del, string? back, CancellationToken ct)
    {
        var to = await ConvBackAsync(back, "/messages", async () =>
        {
            var e = await messages.CancelAsync(Me, id, ct);
            if (e == MsgError.None && del) e = await messages.DeleteAsync(Me, id, ct);
            Msg = e == MsgError.None ? "보내기를 취소했어요. 받는 사람 쪽지함에서 사라졌어요." + (del ? " 내 쪽지함에서도 지웠어요." : "") : MessageService.Text(e);
        }, ct);
        return Redirect(to);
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
