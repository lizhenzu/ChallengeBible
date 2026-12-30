using ChallengeBible.Domain.Time;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Platform;

/// <summary>`/platform/sermon` 5분설교 넣기 · 고치기 · 지우기(ADR 0176): 플랫폼 관리자만.</summary>
[Authorize(Policy = CurrentUser.PlatformAdminPolicy)]
public class SermonModel(SermonService sermons, TimeProvider time) : PageModel, ITitled
{
    public string Title => "5분설교";
    public sealed class Input
    {
        public int Id { get; set; }
        public DateOnly? Date { get; set; }
        public string? Title { get; set; }
        public string? Youtube { get; set; }
        public int? EndMin { get; set; }
        public int? EndSec { get; set; }
        public string? Body { get; set; }
        public string? Prayer { get; set; }
        public string? PrayerLabel { get; set; }
        public string? VerseRefs { get; set; }
    }
    public Input Form { get; private set; } = new();
    public IReadOnlyList<ChallengeBible.Infrastructure.Data.Sermon> List { get; private set; } = [];
    [TempData] public string? Msg { get; set; }
    public string? Error { get; private set; }

    public async Task OnGetAsync(int? id, CancellationToken ct)
    {
        var me = User.UserName()!;
        if (id is { } n && await sermons.FindAsync(me, n, ct) is { } s)
            Form = new Input
            {
                Id = s.Id, Date = s.SermonDate, Title = s.Title, Youtube = s.YoutubeVideoId, EndMin = s.EndSec / 60, EndSec = s.EndSec % 60,
                Body = s.Body, Prayer = s.Prayer, PrayerLabel = s.PrayerLabel, VerseRefs = s.VerseRefs,
            };
        else Form.Date = TenantClock.ToTenantDate(time.GetUtcNow(), PlatformHomeService.PlatformTimeZone);
        List = await sermons.AllAsync(me, ct);
    }

    public async Task<IActionResult> OnPostSaveAsync([Bind(Prefix = "Form")] Input form, CancellationToken ct)
    {
        var me = User.UserName()!;
        Error = await sermons.SaveAsync(me, form.Id, form.Date ?? default, form.Title, form.Body, form.Prayer, form.VerseRefs, form.Youtube, form.EndMin, form.EndSec, form.PrayerLabel, ct);
        if (Error is null) { Msg = "저장했어요."; return Redirect("/platform/sermon"); }
        Form = form;   // 쓴 글은 그대로 둔다
        List = await sermons.AllAsync(me, ct);
        return Page();
    }

    public async Task<IActionResult> OnPostDeleteAsync(int id, CancellationToken ct)
    {
        await sermons.DeleteAsync(User.UserName()!, id, ct);
        Msg = "지웠어요.";
        return Redirect("/platform/sermon");
    }
}
