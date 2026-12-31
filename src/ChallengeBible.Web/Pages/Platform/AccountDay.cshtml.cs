using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Platform;

/// <summary>`/platform/accounts/day?q=&amp;id=&amp;date=` 성경미션 하루 기록 삭제(R-421, ADR 0186). 고르기, 확인, 삭제. 플랫폼 관리자만.</summary>
[Authorize(Policy = CurrentUser.PlatformAdminPolicy)]
public class AccountDayModel(MissionDayDeleteService days) : PageModel, ITitled
{
    public string Title => "성경미션 하루 기록 삭제";
    private string Me => User.UserName()!;

    [BindProperty(SupportsGet = true)] public string? Q { get; set; }
    [BindProperty(SupportsGet = true)] public string? Id { get; set; }
    [BindProperty(SupportsGet = true)] public DateOnly? Date { get; set; }

    public MissionDayPerson Person { get; private set; } = null!;
    /// <summary>확인 단계에서만 있다.</summary>
    public MissionDayPreview? Preview { get; private set; }
    public string? Error { get; private set; }
    public bool ManyTenants => Person.Lines.Select(l => l.TenantId).Distinct().Count() > 1;
    public string DateText => Person.Date.Year == DateTime.UtcNow.AddHours(9).Year ? $"{Person.Date:M월 d일}" : $"{Person.Date:yyyy년 M월 d일}";

    public string BackUrl => $"/platform/accounts?q={Uri.EscapeDataString(Q ?? "")}&id={Uri.EscapeDataString(Id ?? "")}#day";
    public string PickUrl => $"/platform/accounts/day?q={Uri.EscapeDataString(Q ?? "")}&id={Uri.EscapeDataString(Id ?? "")}&date={Date:yyyy-MM-dd}";

    private async Task<bool> LoadAsync(CancellationToken ct)
    {
        if (Id is not { Length: > 0 } id || Date is not { } date || await days.DayAsync(Me, id, date, ct) is not { } p) return false;
        Person = p;
        return true;
    }

    public async Task<IActionResult> OnGetAsync(bool confirm, string[] pick, CancellationToken ct)
    {
        if (!await LoadAsync(ct)) return Redirect(BackUrl);
        if (!confirm) return Page();
        var v = await days.PreviewAsync(Me, Person.Id, Person.Date, pick, ct);
        if (v.Lines.Count == 0) Error = "지울 미션을 하나 이상 골라 주세요.";
        else Preview = v;
        return Page();
    }

    public async Task<IActionResult> OnPostDeleteAsync(string[] pick, CancellationToken ct)
    {
        if (!await LoadAsync(ct)) return Redirect(BackUrl);
        var (count, points) = await days.DeleteAsync(Me, Person.Id, Person.Date, pick, ct);
        if (count == 0)
        {
            await LoadAsync(ct);
            Error = "이미 지워진 기록이에요. 다시 확인해 주세요.";
            return Page();
        }
        TempData["dayDeleted"] = $"{Person.Name}의 {DateText} 기록 {count}개를 지웠어요.\n{(points > 0 ? $"{points}점이 빠졌어요." : "빠진 점수는 없어요.")}";
        return Redirect(BackUrl);
    }
}
