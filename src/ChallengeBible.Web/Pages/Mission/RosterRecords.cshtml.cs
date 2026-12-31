using System.Globalization;
using ChallengeBible.Domain.Time;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Mission;

/// <summary>
/// `/{slug}/roster/records?u=&amp;month=yyyy-MM&amp;date=` 성경미션 기록 관리(R-422, ADR 0187, 시안 1안). 참여자 화면의 [기록 관리]와 계정 찾기에서 온다.
/// 기록 있는 날과 점수를 달력으로 보고, 날짜를 누르면 바로 아래에서 골라 지운다(R-421). 플랫폼 관리자와 이 부서의 관리자만, 나머지는 403.
/// </summary>
public class RosterRecordsModel(MissionDayDeleteService records, TenantContext tenant, TenantClock clock) : PageModel, ITitled, IPlatformAdminTenantPage
{
    private static readonly CultureInfo Ko = new("ko-KR");
    public string Title => "성경미션 기록 관리";
    public TenantContext Tenant => tenant;
    public string Slug => tenant.Current.Slug;
    private string Me => User.UserName()!;
    private bool CanManage => User.IsPlatformAdmin() || tenant.IsAdmin;

    [BindProperty(SupportsGet = true)] public string? U { get; set; }
    [BindProperty(SupportsGet = true)] public string? Month { get; set; }
    [BindProperty(SupportsGet = true)] public DateOnly? Date { get; set; }
    /// <summary>"account" 면 계정 찾기에서 왔다(돌아가기가 그리로).</summary>
    [BindProperty(SupportsGet = true)] public string? From { get; set; }

    public MissionRecordPerson Person { get; private set; } = null!;
    public DateOnly Today { get; private set; }
    public DateOnly Shown { get; private set; }
    public IReadOnlyDictionary<DateOnly, int> Days { get; private set; } = new Dictionary<DateOnly, int>();
    public IReadOnlyList<MissionDayLine> Lines { get; private set; } = [];
    /// <summary>확인 단계에서만 있다.</summary>
    public MissionDayPreview? Preview { get; private set; }
    public string? Error { get; private set; }

    public bool FromAccount => From == "account" && User.IsPlatformAdmin();
    public string BackUrl => FromAccount ? $"/platform/accounts?q={Uri.EscapeDataString(Person.Id)}&id={Uri.EscapeDataString(Person.Id)}" : $"/{Slug}/roster";
    public static string DayText(DateOnly d) => d.ToString("M월 d일 (ddd)", Ko);
    public string YearText => Date?.Year == Today.Year ? "올해" : $"{Date?.Year}년";

    public string Url(DateOnly? month = null, DateOnly? date = null) =>
        $"/{Slug}/roster/records?u={Uri.EscapeDataString(U ?? "")}" + (date is { } d ? $"&date={d:yyyy-MM-dd}" : month is { } m ? $"&month={m:yyyy-MM}" : "") + (FromAccount ? "&from=account" : "");

    private async Task<bool> LoadAsync(CancellationToken ct)
    {
        if (U is not { Length: > 0 } u || await records.PersonAsync(Me, tenant.Current.Id, u, ct) is not { } p) return false;
        Person = p;
        U = p.Id;
        Today = clock.Today(tenant.Current.TimeZoneId);
        var month = DateOnly.TryParseExact(Month, "yyyy-MM", CultureInfo.InvariantCulture, DateTimeStyles.None, out var m) ? m : (DateOnly?)null;
        if (Date is null && month is null) Date = p.Latest;   // 처음 열면 가장 최근 기록 날
        if (Date is { } far && (far.Year < 2000 || far.Year > Today.Year)) Date = null;   // 달력 밖 날짜(주소를 고친 경우)
        if (month is { } mm && (mm.Year < 2000 || mm > Today)) month = null;
        var at = Date ?? month ?? Today;
        Shown = new DateOnly(at.Year, at.Month, 1);
        Days = await records.MonthAsync(Me, tenant.Current.Id, p.Id, Shown, ct);
        Lines = Date is { } d ? await records.DayAsync(Me, tenant.Current.Id, p.Id, d, ct) : [];
        return true;
    }

    public async Task<IActionResult> OnGetAsync(bool confirm, string[] pick, CancellationToken ct)
    {
        if (!CanManage) return Forbid();
        if (!await LoadAsync(ct)) return NotFound();
        if (!confirm || Date is not { } date) return Page();
        var v = await records.PreviewAsync(Me, tenant.Current.Id, Person.Id, date, pick, ct);
        if (v.Lines.Count == 0) Error = "지울 미션을 하나 이상 골라 주세요.";
        else Preview = v;
        return Page();
    }

    public async Task<IActionResult> OnPostDeleteAsync(string[] pick, CancellationToken ct)
    {
        if (!CanManage) return Forbid();
        if (Date is not { } date || !await LoadAsync(ct)) return NotFound();
        var (count, points) = await records.DeleteAsync(Me, tenant.Current.Id, Person.Id, date, pick, ct);
        TempData["recMsg"] = count == 0 ? "이미 지워진 기록이에요. 다시 확인해 주세요."
            : $"{Person.Name}의 {date:M월 d일} 기록 {count}개를 지웠어요.\n{(points > 0 ? $"{points}점이 빠졌어요." : "빠진 점수는 없어요.")}";
        return Redirect(Url(date: date));   // 보던 달력으로
    }
}
