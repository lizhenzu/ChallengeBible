using System.Globalization;
using ChallengeBible.Domain.Time;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Platform;

/// <summary>`/platform/quiz-ai?date=` AI 퀴즈 출제(ADR 0164, R-398): 그날 말씀으로 다섯 문제씩 만들고, 그중 하나를 골라 그날 공용 퀴즈로 등록한다. 플랫폼 관리자만.</summary>
[Authorize(Policy = CurrentUser.PlatformAdminPolicy)]
public class QuizAiModel(QuizAiService quizAi, TimeProvider time) : PageModel, ITitled
{
    public string Title => "AI 퀴즈 출제 · 플랫폼";
    [BindProperty(SupportsGet = true)] public DateOnly Date { get; set; }
    /// <summary>바꾸기 확인이 필요해 돌아왔을 때 고른 문제의 표식.</summary>
    [BindProperty(SupportsGet = true)] public string? Pick { get; set; }
    [TempData] public string? Note { get; set; }
    /// <summary>퀴즈 출제 화면이 읽는 알림.</summary>
    [TempData] public string? Ok { get; set; }
    public QuizAiView View { get; private set; } = null!;

    private string Day => Date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
    public string BackUrl => $"/platform/content/quiz/check?month={Date:yyyy-MM}&date={Day}";
    public string Here => $"/platform/quiz-ai?date={Day}";
    public string InputUrl => $"/platform/content/quiz?month={Date:yyyy-MM}&date={Day}";
    public string SettingUrl => "/platform/quiz-ai/setting?back=" + Uri.EscapeDataString(Here);
    public string DateText => $"{Date.Month}월 {Date.Day}일 {"일월화수목금토"[(int)Date.DayOfWeek]}요일";

    /// <summary>만든 때: 오늘이면 「오늘 오후 2:10」, 아니면 「12월 23일 오후 2:10」(플랫폼 시간대).</summary>
    public string MadeText
    {
        get
        {
            if (View.FinishedUtc is not { } f) return "";
            var zone = TimeZoneInfo.FindSystemTimeZoneById(PlatformHomeService.PlatformTimeZone);
            var t = TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(f, DateTimeKind.Utc), zone);
            var today = TenantClock.ToTenantDate(time.GetUtcNow().UtcDateTime, PlatformHomeService.PlatformTimeZone);
            var day = DateOnly.FromDateTime(t) == today ? "오늘" : $"{t.Month}월 {t.Day}일";
            return $"{day} {(t.Hour < 12 ? "오전" : "오후")} {(t.Hour % 12 == 0 ? 12 : t.Hour % 12)}:{t:mm}에 만듦";
        }
    }

    private bool BadDate => !ModelState.IsValid || Date.Year is < 2000 or > 2100;

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (BadDate) return Redirect("/platform/content/quiz/check");
        View = await quizAi.ViewAsync(User.UserName()!, Date, ct);
        return Page();
    }

    /// <summary>만드는 중인지 화면 스크립트가 묻는다.</summary>
    public async Task<IActionResult> OnGetStatusAsync(CancellationToken ct)
    {
        if (BadDate) return BadRequest();
        return new JsonResult(new { running = (await quizAi.ViewAsync(User.UserName()!, Date, ct)).Status == ChallengeBible.Infrastructure.Data.QuizAiDraft.Running });
    }

    /// <summary>[AI 출제] · [5문제 추가](add = 보이던 문제 수) · [처음부터](again). 그냥 열면 이미 만든 문제를 보여 준다.</summary>
    public async Task<IActionResult> OnPostStartAsync(bool again, int? add, CancellationToken ct)
    {
        if (BadDate) return Redirect("/platform/content/quiz/check");
        Note = await quizAi.StartAsync(User.UserName()!, Date, again, add, ct) switch
        {
            QuizAiStart.NoKey => "클로드 API 키가 없어서 만들지 못했어요. AI 출제 설정에서 키를 넣어 주세요.",
            QuizAiStart.NoWord => "이 날은 말씀 구절이 없어서 만들지 못했어요. 말씀 입력에서 먼저 넣어 주세요.",
            _ => null,   // 말씀이 바뀐 것은 화면이 늘 알린다
        };
        return Redirect(add is null || Note is not null ? Here : $"{Here}#q{add + 1}");
    }

    /// <summary>[N번 문제로 등록].</summary>
    public async Task<IActionResult> OnPostRegisterAsync(string? item, bool replace, CancellationToken ct)
    {
        if (BadDate) return Redirect("/platform/content/quiz/check");
        if (item is not { } pick) { Note = "문제를 하나 골라 주세요."; return Redirect(Here); }
        switch (await quizAi.RegisterAsync(User.UserName()!, Date, pick, replace, ct))
        {
            case QuizAiRegister.Ok: Ok = "ai-registered"; return Redirect(BackUrl);
            case QuizAiRegister.NeedConfirm: return Redirect($"{Here}&pick={Uri.EscapeDataString(pick)}");
            case QuizAiRegister.Stale: Note = "그 사이 문제가 바뀌었어요. 다시 골라 주세요."; return Redirect(Here);
            default: Note = "이 문제는 등록하지 못했어요. 다른 문제를 골라 주세요."; return Redirect(Here);
        }
    }
}
