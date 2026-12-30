using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Office;

/// <summary>교사전용 메뉴 한 칸(ADR 0173). Deep = 번호 · 딱지 색(옅은 바탕 Soft 위 대비 4.5 이상), Badge 가 있으면 오른쪽 위 딱지.</summary>
public sealed record OfficeItem(string No, string Href, string Label, string Deep, string Soft, string? Badge);

/// <summary>
/// `/{slug}/office` 행정업무 메인(2026-11-25 사용자 시안 「행정업무 HTML」): 도전!!! 성경말씀과 따로, 교사 · 관리자가 쓰는 일
/// (오늘 할 일 · 생일자 보기 · 선물 처리(구매) · 출석 · 교적부 · 인명 검색 · 명부 관리)을 한곳에. 이 사람이 볼 수 있는 것만 보인다. 모든 부서가 같다.
/// </summary>
public class IndexModel(TenantContext tenant, TodoService todo, MemberAdminService members, TimeProvider time) : PageModel, ITitled
{
    public string Title => "교사전용";
    public string Slug => tenant.Current.Slug;
    public TenantContext Tenant => tenant;
    /// <summary>로그인했지만 교사 · 관리자가 아니라 볼 수 없다(2026-11-26 사용자 — 「찾을 수 없음」 대신 「권한이 없어요」 안내).</summary>
    public bool Denied { get; private set; }
    public IReadOnlyList<OfficeItem> Items { get; private set; } = [];
    public int TodoCount { get; private set; }
    public bool HasTodo { get; private set; }
    public DateOnly Today { get; private set; }
    public string Initial => User.DisplayName() is { Length: > 0 } n ? n[..1] : "·";

    /// <summary>행정업무를 볼 수 있는 사람 — 교사 · 관리자 · 부장 · 부감 · 서기(인명 검색 · 교적부와 같은 기준).</summary>
    public static bool CanUse(TenantContext t) => !t.IsLobby && t.IsApproved && (t.IsStaff || t.IsAdmin || UserRole.KindOf(t.RoleCode) is UserRoleKind.Teacher or UserRoleKind.Officer);

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();
        if (!CanUse(tenant)) { Denied = true; Response.StatusCode = StatusCodes.Status403Forbidden; return Page(); }
        var s = Slug;
        Today = TenantClock.ToTenantDate(time.GetUtcNow(), tenant.Current.TimeZoneId);

        HasTodo = tenant.IsStaff || tenant.IsAdmin;
        if (HasTodo) TodoCount = (await todo.BoardAsync(ct)).Items.Count;
        var pending = tenant.IsAdmin ? (await members.CountsAsync(ct)).GetValueOrDefault(MembershipStatus.Requested) : 0;
        var teacher = UserRole.KindOf(tenant.RoleCode) == UserRoleKind.Teacher;

        var list = new List<(string Href, string Label, string Deep, string Soft, string? Badge)>();

        // 순서(2026-12-02 사용자): 오늘 할 일 · 생일자 보기 · 선물 처리(구매, 부서 관리자만) · 출석 관리 · 주보 관리 · 교적부 · 인명 검색 · 명부 관리
        if (HasTodo) list.Add(($"/{s}/todo", "오늘 할 일", "#167a41", "#e8f6ee", TodoCount > 0 ? $"{TodoCount}건" : null));
        list.Add(($"/{s}/birthdays", "생일자 보기", "#6440bf", "#f0ebfc", null));
        if (tenant.IsAdmin) list.Add(($"/{s}/admin/gifts", "선물 처리(구매)", "#566e08", "#f2f7dc", null));
        if (tenant.IsStaff) list.Add(($"/{s}/attendance", "출석 관리", "#1f55c0", "#eaf1fd", null));
        if (tenant.IsStaff) list.Add(($"/{s}/bulletin", "주보 관리", "#8a5f00", "#fcf4de", null));
        if (ClassBook.IndexModel.CanUse(tenant)) list.Add(($"/{s}/classbook", "교적부", "#b04a0a", "#fdf0e6", null));
        if (People.IndexModel.CanUse(tenant)) list.Add(($"/{s}/people", "인명 검색", "#b02a6a", "#fcebf3", null));
        if (tenant.IsAdmin || teacher) list.Add(($"/{s}/admin/members", "명부 관리", "#0a6f6b", "#e3f5f4", pending > 0 ? $"승인 {pending}" : null));

        Items = list.Select((x, i) => new OfficeItem($"{i + 1:00}", x.Href, x.Label, x.Deep, x.Soft, x.Badge)).ToList();
        return Page();
    }
}
