using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Platform;

/// <summary>`/platform/voice/edit` Voice ID · API 키 고치기(별도 화면). API 키 칸을 비우면 예전 키를 그대로 쓴다. 플랫폼 관리자만.</summary>
[Authorize(Policy = CurrentUser.PlatformAdminPolicy)]
public class VoiceEditModel(VoiceService voice) : PageModel, ITitled
{
    public string Title => "음성 설정 수정";
    public VoiceInfo? Info { get; private set; }
    [BindProperty] public string? VoiceId { get; set; }
    [BindProperty] public string? ApiKey { get; set; }
    [BindProperty] public string? Model2 { get; set; }
    [BindProperty] public string? Language { get; set; }
    [BindProperty] public string? AudioFormat { get; set; }
    [BindProperty] public string? AudioTempo { get; set; }
    public string? Error { get; private set; }
    [TempData] public string? Ok { get; set; }

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        Info = await voice.GetAsync(User.UserName()!, ct);
        if (Info is null) return Redirect("/platform/voice");
        (VoiceId, Model2, Language, AudioFormat, AudioTempo) = (Info.VoiceId, Info.Model, Info.Language, Info.AudioFormat, Info.AudioTempo.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture));
        return Page();
    }

    /// <summary>한글 이름으로 목소리 찾기(수정 화면의 검색 칸이 입력 멈춘 뒤 부른다). {ok, items:[{code,kor,eng,gender,age}]}.</summary>
    public async Task<IActionResult> OnGetSearchAsync(string? q, CancellationToken ct)
    {
        var hits = await voice.SearchVoicesAsync(User.UserName()!, q, ct);
        return new JsonResult(new { ok = hits is not null, items = (hits ?? []).Select(h => new { code = h.Code, kor = h.KorName, eng = h.EngName, gender = h.Gender, age = h.AgeGroup }) });
    }

    public async Task<IActionResult> OnPostAsync(CancellationToken ct)
    {
        Info = await voice.GetAsync(User.UserName()!, ct);
        if (Info is null) return Redirect("/platform/voice");
        Error = await voice.SaveAsync(User.UserName()!, new(VoiceId, ApiKey, Model2, Language, AudioFormat, AudioTempo), ct);
        if (Error is not null) return Page();
        Ok = "edited";
        return Redirect("/platform/voice");
    }
}
