using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Platform;

/// <summary>`/platform/voice` 음성 만들기(Typecast). 처음에만 Voice ID · API 키를 받아 DB 에 저장하고, 그 뒤로는 텍스트만 받아 음성 파일을 내려 준다. 플랫폼 관리자만.</summary>
[Authorize(Policy = CurrentUser.PlatformAdminPolicy)]
public class VoiceModel(VoiceService voice) : PageModel, ITitled
{
    public string Title => "음성 만들기";
    public VoiceInfo? Info { get; private set; }
    [BindProperty] public string? VoiceId { get; set; }
    [BindProperty] public string? ApiKey { get; set; }
    [BindProperty] public string? Model2 { get; set; } = "ssfm-v30";
    [BindProperty] public string? Language { get; set; } = "kor";
    [BindProperty] public string? AudioFormat { get; set; } = "mp3";
    [BindProperty] public string? AudioTempo { get; set; } = "1.0";
    [BindProperty] public string? Text { get; set; }
    public string? Error { get; private set; }
    [TempData] public string? Ok { get; set; }

    public async Task OnGetAsync(CancellationToken ct) => Info = await voice.GetAsync(User.UserName()!, ct);

    /// <summary>처음 저장(Voice ID · API 키).</summary>
    public async Task<IActionResult> OnPostSaveAsync(CancellationToken ct)
    {
        if (await voice.GetAsync(User.UserName()!, ct) is not null) return Redirect("/platform/voice");   // 이미 저장됐으면 수정 화면으로만 고친다
        Error = await voice.SaveAsync(User.UserName()!, new(VoiceId, ApiKey, Model2, Language, AudioFormat, AudioTempo), ct);
        if (Error is not null) return Page();
        Ok = "saved";
        return Redirect("/platform/voice");
    }

    /// <summary>음성 만들기 → 파일 내려받기.</summary>
    public async Task<IActionResult> OnPostMakeAsync(CancellationToken ct)
    {
        var r = await voice.SynthesizeAsync(User.UserName()!, Text, ct);
        if (r.Audio is null) { Error = r.Error; Info = await voice.GetAsync(User.UserName()!, ct); return Page(); }
        var ext = r.ContentType?.Contains("mpeg") == true ? "mp3" : r.ContentType?.Contains("wav") == true ? "wav" : (await voice.GetAsync(User.UserName()!, ct))?.AudioFormat ?? "mp3";
        return File(r.Audio, r.ContentType ?? "audio/wav", $"voice-{DateTime.UtcNow:yyyyMMdd-HHmmss}.{ext}");
    }
}
