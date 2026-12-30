using ChallengeBible.Domain.Time;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Platform;

/// <summary>`/platform/sermon/paste` 5분설교 한 번에 넣기(ADR 0175): 플랫폼 관리자만.</summary>
[Authorize(Policy = CurrentUser.PlatformAdminPolicy)]
public class SermonPasteModel(SermonService sermons, TimeProvider time) : PageModel, ITitled
{
    public string Title => "5분설교 한 번에 넣기";
    /// <summary>null 이면 붙여 넣기 화면, 있으면 확인 화면.</summary>
    public SermonModel.Input? Form { get; private set; }
    public string? Error { get; private set; }

    public void OnGet() { }

    public void OnPostSplit(string? text)
    {
        var d = SermonService.Split(text);
        Form = new SermonModel.Input
        {
            Date = d.Date ?? TenantClock.ToTenantDate(time.GetUtcNow(), PlatformHomeService.PlatformTimeZone),
            Title = d.Title, Body = d.Body, Prayer = d.Prayer, PrayerLabel = d.PrayerLabel, VerseRefs = d.VerseRefs, Youtube = d.Youtube,
        };
    }

    public async Task<IActionResult> OnPostSaveAsync([Bind(Prefix = "Form")] SermonModel.Input form, CancellationToken ct)
    {
        Error = await sermons.SaveAsync(User.UserName()!, 0, form.Date ?? default, form.Title, form.Body, form.Prayer, form.VerseRefs,
            form.Youtube, null, null, form.PrayerLabel, ct);
        if (Error is not null) { Form = form; return Page(); }
        TempData["Msg"] = "저장했어요.";   // 5분설교 화면이 읽는다
        return Redirect("/platform/sermon");
    }
}
