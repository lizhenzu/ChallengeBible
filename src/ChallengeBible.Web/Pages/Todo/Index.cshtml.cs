using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Todo;

/// <summary>`/{slug}/todo` 챙길 아이(디자인 캔버스 대지 01 · 02, 2026-12-01; 예전 이름 오늘 할 일, ADR 0100, 확정 시안 오늘할일 ① · ②): 내가 볼 수 있는 일을 급한 순서로, 설명 · 정보 · 타임라인을 보고 업무 화면으로 간다(카드에서 완료하지 않는다, 확정 시안 할일타임라인). 위에 [홈으로] · 안 보기.</summary>
public class IndexModel(TodoService todo, TenantContext tenant, LeaveService leave) : PageModel, ITitled
{
    public string Title => "챙길 아이";
    public string Slug => tenant.Current.Slug;
    public TenantContext Tenant => tenant;
    public TodoBoard Board { get; private set; } = null!;
    [TempData] public string? Msg { get; set; }
    /// <summary>기다리는 탈퇴 신청(부서 관리자만, ADR 0119).</summary>
    public IReadOnlyList<LeaveRow> Leaves { get; private set; } = [];

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        Board = await todo.BoardAsync(ct);
        if (tenant.IsAdmin) Leaves = await leave.ListAsync(User.Identity!.Name!, tenant.Current.Id, ct);
        return Page();
    }

    /// <summary>히어로 건수 · 섹션 개수: 화면에 보이는 할 일 + 탈퇴 신청(승인 섹션).</summary>
    public int Total => Board.Shown.Count + Leaves.Count;
    public int CountOf(string tab) => Board.Shown.Count(i => TodoTabs.Of(i) == tab) + (tab == TodoTabs.Approve ? Leaves.Count : 0);
    /// <summary>이 섹션의 카드: 늦은 것 → 내 차례 → 기한 안 차례. 같은 차례 안에서는 원래 순서.</summary>
    public IReadOnlyList<TodoItem> ItemsOf(string tab) => Board.Shown.Where(i => TodoTabs.Of(i) == tab)
        .OrderBy(i => i.Status switch { "late" => 0, "wait" => 2, _ => 1 }).ToList();
    public DateOnly Today => todo.Today;
    /// <summary>「11월 29일 주일」(일요일은 주일, 그 밖은 월요일 · 화요일 …).</summary>
    public string TodayText => $"{Today:M월 d일} {(Today.DayOfWeek == DayOfWeek.Sunday ? "주일" : TodoCardFmt.DayName(Today))}";

    /// <summary>부모님께 보낼 안내글(JSON): 링크가 없으면 만든다. 내 할 일 카드에 없는 선물이면 404.</summary>
    public async Task<IActionResult> OnPostShareAsync(long id, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        if (await todo.ShareAsync(id, ct) is not { } r) return NotFound();
        var url = $"{Request.Scheme}://{Request.Host}/gift/{r.Token}";
        return new JsonResult(new { url, text = BirthdayGiftService.ShareText(r.View, url, r.Linked) });   // 링크 복사 · 부모님께 안내글 · 카톡 모두 이 값
    }

    /// <summary>[구매 완료] · [전달 완료](2026-12-02 사용자 「보는 사람 누구나」): 챙길 아이에서 바로 처리. 구매 · 전달만(되돌리기 · 취소는 선물 처리 화면).</summary>
    public async Task<IActionResult> OnPostMoveAsync(long id, string act, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        if (act is not (GiftActions.Purchase or GiftActions.Deliver)) return BadRequest();
        var e = await todo.MoveGiftAsync(id, act, ct);
        if (e == TodoError.NotYours) return Forbid();
        Msg = e switch
        {
            TodoError.None => act == GiftActions.Purchase ? "구매 완료로 옮겼어요." : "전달 완료로 옮겼어요.",
            _ => "이미 바뀐 선물이에요. 목록을 다시 확인해 주세요.",
        };
        return Redirect($"/{Slug}/todo");
    }

    /// <summary>팝업에서 카톡 · 복사를 했을 때 「링크 보냄」 기록(JSON).</summary>
    public async Task<IActionResult> OnPostSentAsync(long id, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        return await todo.MarkSentAsync(id, ct) ? new JsonResult(new { ok = true }) : NotFound();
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
