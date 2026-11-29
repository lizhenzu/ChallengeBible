using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Todo;

/// <summary>`/{slug}/todo` 오늘 할 일(ADR 0100, 확정 시안 오늘할일 ① · ②): 내가 볼 수 있는 일을 급한 순서로, 설명 · 정보 · 타임라인을 보고 업무 화면으로 간다(카드에서 완료하지 않는다, 확정 시안 할일타임라인). 위에 [홈으로] · 안 보기.</summary>
public class IndexModel(TodoService todo, TenantContext tenant, LeaveService leave) : PageModel, ITitled
{
    public string Title => "오늘 할 일";
    public string Slug => tenant.Current.Slug;
    public TenantContext Tenant => tenant;
    public TodoBoard Board { get; private set; } = null!;
    [TempData] public string? Msg { get; set; }
    /// <summary>기다리는 탈퇴 신청(부서 관리자만, ADR 0119).</summary>
    public IReadOnlyList<LeaveRow> Leaves { get; private set; } = [];

    /// <summary>묶음(탭): gift · approve · birthday. 없거나 틀리면 할 일이 있는 첫 묶음.</summary>
    [BindProperty(SupportsGet = true)] public string? Tab { get; set; }
    public string ActiveTab { get; private set; } = TodoTabs.Gift;

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        Board = await todo.BoardAsync(ct);
        if (tenant.IsAdmin) Leaves = await leave.ListAsync(User.Identity!.Name!, tenant.Current.Id, ct);
        ActiveTab = TodoTabs.All.Any(t => t.Key == Tab) ? Tab! : TodoTabs.All.Select(t => t.Key).FirstOrDefault(k => CountOf(k) > 0) ?? TodoTabs.Gift;
        return Page();
    }

    /// <summary>머리줄 숫자 · 탭 개수: 화면에 보이는 할 일(출석 제외) + 탈퇴 신청(승인 묶음).</summary>
    public int Total => Board.Shown.Count + Leaves.Count;
    public int CountOf(string tab) => Board.Shown.Count(i => TodoTabs.Of(i) == tab) + (tab == TodoTabs.Approve ? Leaves.Count : 0);
    /// <summary>이 묶음의 카드: 늦은 것 → 내 차례 → 기한 안 차례(확정 시안 M4). 같은 차례 안에서는 원래 순서.</summary>
    public IReadOnlyList<TodoItem> ItemsOf(string tab) => Board.Shown.Where(i => TodoTabs.Of(i) == tab)
        .OrderBy(i => i.Status switch { "late" => 0, "wait" => 2, _ => 1 }).ToList();
    /// <summary>「한 일 N · 할 일 N」: 아이별 카드의 시간표 줄 수를 더한 값.</summary>
    public (int Done, int Todo) RowsOf(string tab) => (ItemsOf(tab).Where(i => i.Rows is not null).Sum(i => i.DoneRows), ItemsOf(tab).Where(i => i.Rows is not null).Sum(i => i.TodoRows));
    public DateOnly Today => todo.Today;
    /// <summary>「11월 29일 주일」(일요일은 주일, 그 밖은 월요일 · 화요일 …).</summary>
    public string TodayText => $"{Today:M월 d일} {(Today.DayOfWeek == DayOfWeek.Sunday ? "주일" : TodoCardFmt.DayName(Today))}";

    /// <summary>「다른 묶음에도 할 일이 있어요」: 지금 묶음 밖에서 할 일이 있는 묶음마다 한 줄(첫 할 일 + 나머지 개수).</summary>
    public IReadOnlyList<(string Key, string Title, string Text)> Others() => TodoTabs.All.Where(t => t.Key != ActiveTab && CountOf(t.Key) > 0).Select(t =>
    {
        var first = ItemsOf(t.Key).FirstOrDefault();
        var text = first is null ? $"탈퇴 신청 {Leaves.Count}건" : first.Brief ?? first.Headline ?? first.Title;
        var more = CountOf(t.Key) - 1;
        return (t.Key, t.Title, more > 0 ? $"{text} 외 {more}건" : text);
    }).ToList();

    /// <summary>부모님께 보낼 안내글(JSON): 링크가 없으면 만든다. 내 할 일 카드에 없는 선물이면 404.</summary>
    public async Task<IActionResult> OnPostShareAsync(long id, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        if (await todo.ShareAsync(id, ct) is not { } r) return NotFound();
        var url = $"{Request.Scheme}://{Request.Host}/gift/{r.Token}";
        return new JsonResult(new { url, text = BirthdayGiftService.ShareText(r.View, url, r.Linked) });
    }

    /// <summary>탈퇴 승인 · 반려(R-343): 이 부서 관리자만, 이 부서 신청만.</summary>
    public async Task<IActionResult> OnPostLeaveAsync(int leaveId, string? leaveDo, CancellationToken ct)
    {
        if (tenant.IsLobby || !tenant.IsAdmin) return Forbid();
        var me = User.Identity!.Name!;
        if (leaveDo == "ok")
        {
            var e = await leave.ApproveAsync(me, leaveId, tenant.Current.Id, ct);
            Msg = e == LeaveError.None ? "탈퇴를 승인했어요. 계정과 기록을 지웠어요." : LeaveService.Message(e);
        }
        else Msg = await leave.RejectAsync(me, leaveId, tenant.Current.Id, ct) ? "탈퇴 신청을 반려했어요." : LeaveService.Message(LeaveError.NotFound);
        return Redirect($"/{Slug}/todo");
    }

    public async Task<IActionResult> OnPostSnoozeAsync(int days, CancellationToken ct)
    {
        await todo.SnoozeAsync(days, ct);
        return Redirect($"/{Slug}");
    }
}
