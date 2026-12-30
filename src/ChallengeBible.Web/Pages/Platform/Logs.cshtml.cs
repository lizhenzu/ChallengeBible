using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Platform;

/// <summary>`/platform/logs` 관리 기록: 모든 부서, 최신순 100건.</summary>
[Authorize(Policy = CurrentUser.PlatformAdminPolicy)]
public class LogsModel(PlatformHomeService home, TimeProvider time) : PageModel, ITitled
{
    public string Title => "관리 기록";
    public IReadOnlyList<PlatformLog> Rows { get; private set; } = [];

    public async Task OnGetAsync(CancellationToken ct) => Rows = await home.LogsAsync(User.UserName()!, ct);

    /// <summary>기록 시각(한국 시간): 오늘이면 시:분, 어제면 "어제", 그 전은 월/일.</summary>
    public string When(DateTime utc)
    {
        var zone = TimeZoneInfo.FindSystemTimeZoneById(PlatformHomeService.PlatformTimeZone);
        var local = TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), zone);
        var days = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(time.GetUtcNow().UtcDateTime, zone)).DayNumber - DateOnly.FromDateTime(local).DayNumber;
        return days switch { 0 => local.ToString("HH:mm"), 1 => "어제", _ => local.ToString("M'/'d") };
    }
}
