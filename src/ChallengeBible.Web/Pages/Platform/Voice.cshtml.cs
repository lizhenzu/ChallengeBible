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

    /// <summary>한 줄(텍스트 + 출력 파일명)을 음성 파일로. 화면 스크립트가 줄마다 동시에 부른다(한 번에 최대 10줄). 실패하면 JSON { error }.</summary>
    public async Task<IActionResult> OnPostMakeOneAsync(string? text, string? name, CancellationToken ct)
    {
        var safe = VoiceService.SafeFileName(name);
        if (safe is null) return new JsonResult(new { error = "파일명이 비었거나 쓸 수 없는 글자가 있어요(최대 50자)." }) { StatusCode = 422 };
        var r = await voice.SynthesizeAsync(User.UserName()!, text, ct);
        if (r.Audio is null) return new JsonResult(new { error = r.Error }) { StatusCode = r.Retry ? 429 : 422 };   // 429 = 요청이 몰림 → 화면이 기다렸다 다시 부른다
        var ext = r.ContentType?.Contains("mpeg") == true ? "mp3" : r.ContentType?.Contains("wav") == true ? "wav" : (await voice.GetAsync(User.UserName()!, ct))?.AudioFormat ?? "mp3";
        return File(r.Audio, r.ContentType ?? "audio/wav", $"{safe}.{ext}");
    }
}
