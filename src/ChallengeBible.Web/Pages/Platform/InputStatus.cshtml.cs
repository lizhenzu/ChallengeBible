using System.Globalization;
using ChallengeBible.Domain.Time;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Platform;

/// <summary>
/// `/platform/input-status/{word|clip|quiz|recite|prayer}?year=` 한 해 입력 현황(R-400, ADR 0166). 종류가 없으면 다섯 가지를 한 화면에.
/// 읽기만 한다. 판정은 말씀 입력 · 영상 구간 편집 · 퀴즈 출제(R-216 · R-426 · R-217)와 같고, 말씀에서 영상 구간만 떼어 따로 센다.
/// </summary>
[Authorize(Policy = CurrentUser.PlatformAdminPolicy)]
public class InputStatusModel(ContentAdminService content, WordToolsService tools, TimeProvider time) : PageModel, ITitled
{
    public static readonly (string Key, InputKind Kind)[] Keys =
        [("word", InputKind.Word), ("clip", InputKind.Clip), ("quiz", InputKind.Quiz), ("recite", InputKind.Recite), ("prayer", InputKind.Prayer)];

    [BindProperty(SupportsGet = true)] public string? Kind { get; set; }

    public InputKind? K { get; private set; }
    public int Year { get; private set; }
    public DateOnly Today { get; private set; }
    public string Heading => K is { } k ? $"{InputYear.Name(k)} 입력 현황" : "입력 현황";
    public string Title => $"{Heading} · 플랫폼";

    /// <summary>날짜마다 한 칸. 보고 있는 종류만 담긴다.</summary>
    public Dictionary<InputKind, Dictionary<DateOnly, InputState>> Days { get; } = [];
    /// <summary>말풍선에 색 이름 대신 쓸 말("끝 시각 없음" · "제목 없음"). 있는 날만.</summary>
    public Dictionary<(InputKind, DateOnly), string> Notes { get; } = [];
    /// <summary>말씀이 있는 날(영상 구간은 말씀이 있어야 정할 수 있다).</summary>
    public HashSet<DateOnly> WordDays { get; } = [];
    /// <summary>암송 · 기도의 번호별 상태.</summary>
    public Dictionary<byte, InputState> Slots { get; private set; } = [];
    public List<InputTodo> Todo { get; private set; } = [];
    /// <summary>지난 해를 볼 때는 "아직 안 된 날"을 보여 주지 않는다.</summary>
    public bool ShowTodo => Year >= Today.Year;

    public string Link(string? key, int? year = null) => "/platform/input-status" + (key is null ? "" : "/" + key) + $"?year={year ?? Year}";
    public static string Key(InputKind k) => Keys.First(x => x.Kind == k).Key;

    /// <summary>그 종류의 입력 화면(달).</summary>
    public string MonthLink(InputKind k, int month) => InputLink(k) + $"?month={Year:0000}-{month:00}";

    /// <summary>그 종류의 입력 화면(그날).</summary>
    public static string DayLink(InputKind k, DateOnly d) => InputLink(k) + $"?month={d.ToString("yyyy-MM", CultureInfo.InvariantCulture)}" + k switch
    {
        InputKind.Clip => $"#d-{d.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)}",
        InputKind.Recite => $"&no={InputYear.WeekNo(d)}",
        InputKind.Prayer => $"&no={d.Day}",
        _ => $"&date={d.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)}",
    };

    public static string InputLink(InputKind k) => k switch
    {
        InputKind.Clip => "/platform/content/word/clips",
        InputKind.Word or InputKind.Quiz => $"/platform/content/{Key(k)}/check",
        _ => $"/platform/content/{Key(k)}",
    };

    public async Task<IActionResult> OnGetAsync(int? year, CancellationToken ct)
    {
        if (Kind is not null)
        {
            if (Keys.All(x => x.Key != Kind)) return NotFound();
            K = Keys.First(x => x.Key == Kind).Kind;
        }
        Today = TenantClock.ToTenantDate(time.GetUtcNow().UtcDateTime, PlatformHomeService.PlatformTimeZone);
        Year = year is >= 2000 and <= 2100 ? year.Value : Today.Year;
        foreach (var k in K is { } one ? [one] : InputYear.Kinds) Days[k] = await LoadAsync(k, ct);
        if (K is null && ShowTodo) Todo = InputYear.Todo(Days, Year == Today.Year ? Today : new DateOnly(Year, 1, 1), 3);
        return Page();
    }

    private async Task<Dictionary<DateOnly, InputState>> LoadAsync(InputKind k, CancellationToken ct)
    {
        var me = User.UserName()!;
        DateOnly first = new(Year, 1, 1), last = new(Year, 12, 31);
        if (k == InputKind.Word)
        {
            var words = await content.WordCheckAsync(me, first, last, ct);
            foreach (var w in words)
            {
                WordDays.Add(InputYear.Date(w.Date));
                if (InputYear.Of(w) == InputState.Some) Notes[(k, InputYear.Date(w.Date))] = string.Join(" · ", InputYear.WordMissing(w)) + " 없음";
            }
            return InputYear.ByDate(Year, words.Select(w => (InputYear.Date(w.Date), InputYear.Of(w))));
        }
        if (k == InputKind.Clip)
        {
            var clips = await tools.ClipDaysAsync(me, first, last, ct);
            foreach (var c in clips) Notes[(k, c.Date)] = c.State.Text;
            return InputYear.ByDate(Year, clips.Select(c => (c.Date, InputYear.Of(c.State))));
        }
        if (k == InputKind.Quiz)
        {
            var quizzes = await content.QuizCheckAsync(me, first, last, ct);
            foreach (var q in quizzes.Where(q => InputYear.Of(q) == InputState.Some)) Notes[(k, InputYear.Date(q.Date))] = string.Join(" · ", q.Missing) + " 없음";
            return InputYear.ByDate(Year, quizzes.Select(q => (InputYear.Date(q.Date), InputYear.Of(q))));
        }
        Slots = (await content.SlotsAsync(me, k == InputKind.Recite ? ContentKind.Recite : ContentKind.Prayer, ct)).ToDictionary(s => s.No, InputYear.Of);
        return InputYear.BySlot(Year, k, Slots);
    }
}
