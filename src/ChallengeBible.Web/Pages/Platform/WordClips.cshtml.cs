using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Platform;

/// <summary>
/// `/platform/content/word/clips?month=yyyy-MM` 영상 구간 편집(유년부 /JuManNa/SegmentEditor 그대로, 챌린지 테마, 확정 시안 퀴즈출제-말씀입력 ④).
/// ▶ 로 장 듣기 영상을 열고 [시작은 지금] · [끝은 지금]을 누르면 바로 저장(그날 구간 목록을 통째로, R-127). 플랫폼 관리자만.
/// </summary>
[Authorize(Policy = CurrentUser.PlatformAdminPolicy)]
public class WordClipsModel(WordToolsService tools, VerseTimeService times, TimeProvider time) : PageModel, ITitled
{
    public string Title => "영상 구간 편집 · 말씀";
    [BindProperty(SupportsGet = true)] public string? Month { get; set; }
    public DateOnly First { get; private set; }
    public IReadOnlyList<ClipDay> Days { get; private set; } = [];
    /// <summary>날마다 절별 시간표로 채울 수 있는지(R-428).</summary>
    public IReadOnlyDictionary<DateOnly, ClipPlan> Plans { get; private set; } = new Dictionary<DateOnly, ClipPlan>();
    [TempData] public string? Message { get; set; }

    public async Task OnGetAsync(CancellationToken ct)
    {
        // 메뉴로 열면(달이 주소에 없으면) 말씀 입력에서 마지막에 보던 달(R-402)
        First = ContentCheckModel.ParseMonth(Month) ?? ContentCheckModel.Remembered(HttpContext, "word")
            ?? (Domain.Time.TenantClock.ToTenantDate(time.GetUtcNow().UtcDateTime, PlatformHomeService.PlatformTimeZone) is var t ? new DateOnly(t.Year, t.Month, 1) : default);
        if (ContentCheckModel.ParseMonth(Month) is { } asked) ContentCheckModel.Remember(HttpContext, "word", asked);   // R-402
        Plans = (await times.MonthAsync(User.UserName()!, First, ct)).ToDictionary(p => p.Day.Date);
        Days = Plans.Values.Select(p => p.Day).OrderBy(d => d.Date).ToList();
    }

    /// <summary>[빈 날 채우기]: 그달에 시각을 정하지 않은 날만 절별 시간표로 채운다(R-428).</summary>
    public async Task<IActionResult> OnPostFillAsync(CancellationToken ct)
    {
        if (ContentCheckModel.ParseMonth(Month) is not { } first) return BadRequest();
        try
        {
            var n = await times.FillAsync(User.UserName()!, first, ct);
            Message = n > 0 ? $"{n}일을 채웠어요." : "채울 날이 없어요.";
        }
        catch (Microsoft.EntityFrameworkCore.DbUpdateException) { Message = "그사이 다른 곳에서 바뀌어 채우지 않았어요. 다시 눌러 주세요."; }
        return RedirectToPage(new { month = MonthText(first) });
    }

    /// <summary>한 장의 시작(s) · 끝(e) 저장. sec 가 비면 기본(처음 · 끝). 답에 그날의 새 상태를 담아 이름표 · 달력을 바로 바꾼다(R-426).</summary>
    public async Task<IActionResult> OnPostSaveAsync(DateOnly date, short chapter, string which, int? sec, CancellationToken ct)
    {
        if (!await tools.SaveClipAsync(User.UserName()!, date, chapter, which, sec, ct)) return BadRequest();
        if (sec is not null) await times.LearnAsync(User.UserName()!, date, chapter, which, ct);
        var plan = (await times.MonthAsync(User.UserName()!, new DateOnly(date.Year, date.Month, 1), ct)).First(p => p.Day.Date == date);
        return new JsonResult(new { ok = true, state = plan.Day.State.Key, text = plan.Day.State.Text, src = SourceText(plan) });
    }

    /// <summary>카드 아래 한 줄: 시간표에서 채운 날, 또는 시간표가 없어 채우지 못하는 날.</summary>
    public static string SourceText(ClipPlan p) =>
        p.FromTable ? "절별 시간표에서 채움" : p.Empty && p.NoTable.Count > 0 && p.Day.State.Key != "all" ? $"{string.Join(" · ", p.NoTable)}장은 시간표가 아직 없어요" : "";

    public string MonthText(DateOnly m) => m.ToString("yyyy-MM");
    public static string Mmss(int? sec) => sec is int s ? $"{s / 60}:{s % 60:00}" : "";
}
