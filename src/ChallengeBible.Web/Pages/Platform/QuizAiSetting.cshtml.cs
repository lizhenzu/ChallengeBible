using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Platform;

/// <summary>`/platform/quiz-ai/setting` AI 출제 설정(ADR 0164): 클로드 API 키(암호화 저장) · 모델 · 출제 지시문. 플랫폼 관리자만.</summary>
[Authorize(Policy = CurrentUser.PlatformAdminPolicy)]
public class QuizAiSettingModel(QuizAiService quizAi) : PageModel, ITitled
{
    public string Title => "AI 출제 설정 · 플랫폼";
    public QuizAiSettingInfo Info { get; private set; } = null!;
    [BindProperty] public string? ApiKey { get; set; }
    [BindProperty] public string? AiModel { get; set; }
    [BindProperty] public string? Prompt { get; set; }
    [BindProperty(SupportsGet = true)] public string? Back { get; set; }
    public string? Error { get; private set; }
    [TempData] public string? Saved { get; set; }

    /// <summary>돌아갈 화면. 퀴즈 출제와 AI 퀴즈 출제 주소만 받는다.</summary>
    public string BackUrl => Back is { } b && (b.StartsWith("/platform/content/quiz/check", StringComparison.Ordinal) || FromAi) ? b : "/platform/content/quiz/check";
    public bool FromAi => Back?.StartsWith("/platform/quiz-ai?date=", StringComparison.Ordinal) == true;
    public string PromptUrl => "/platform/quiz-ai-prompt" + (FromAi ? "" : "?back=" + Uri.EscapeDataString(BackUrl));

    public async Task OnGetAsync(CancellationToken ct)
    {
        Info = await quizAi.SettingAsync(User.UserName()!, ct);
        (AiModel, Prompt) = (Info.Model, Info.Prompt);
    }

    public async Task<IActionResult> OnPostAsync(CancellationToken ct)
    {
        Error = await quizAi.SaveSettingAsync(User.UserName()!, ApiKey, AiModel, Prompt, ct);
        if (Error is not null) { Info = await quizAi.SettingAsync(User.UserName()!, ct); return Page(); }
        Saved = "1";
        return Redirect("/platform/quiz-ai/setting?back=" + Uri.EscapeDataString(BackUrl));
    }
}
