using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Board;

/// <summary>`/{slug}/notice` 공지사항 · `/{slug}/board` 게시판 목록(ADR 0179): 고정 글이 위, 20개씩, 제목 · 내용 검색. 누구나 본다(ADR 0180).</summary>
public class IndexModel(BoardService board, TenantContext tenant, TimeProvider time) : BoardPageBase, ITitled, IPublicTenantPage
{
    public string Title => BoardKind.Name(Kind);
    public TenantContext Tenant => tenant;
    [BindProperty(SupportsGet = true)] public string? Q { get; set; }
    public BoardList List { get; private set; } = null!;
    public bool CanWrite => board.CanWrite(Kind);
    [TempData] public string? Msg { get; set; }

    public bool IsNew(BoardRow r) => time.GetUtcNow().UtcDateTime - r.CreatedUtc < TimeSpan.FromDays(BoardService.NewDays);
    public string Day(DateTime utc) => DayText(utc, tenant, time);

    public DateOnly Date(DateTime utc) => TenantClock.ToTenantDate(new DateTimeOffset(DateTime.SpecifyKind(utc, DateTimeKind.Utc)), tenant.Current.TimeZoneId);

    public static string DayText(DateTime utc, TenantContext tenant, TimeProvider time)
    {
        var d = TenantClock.ToTenantDate(new DateTimeOffset(DateTime.SpecifyKind(utc, DateTimeKind.Utc)), tenant.Current.TimeZoneId);
        return d.Year == TenantClock.ToTenantDate(time.GetUtcNow(), tenant.Current.TimeZoneId).Year ? $"{d.Month}월 {d.Day}일" : $"{d.Year}년 {d.Month}월 {d.Day}일";
    }

    public async Task<IActionResult> OnGetAsync(int p, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        NoIndex();
        List = await board.ListAsync(Kind, Q, p, ct);
        return Page();
    }
}
