using System.Globalization;
using ChallengeBible.Domain.Time;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Platform;

/// <summary>
/// `/platform/input-status/{word|quiz|recite|prayer}?year=` 한 해 입력 현황(R-400, ADR 0166). 종류가 없으면 네 가지를 한 화면에.
/// 읽기만 한다. 판정은 말씀 입력 · 퀴즈 출제(R-216 · R-217)와 같다.
/// </summary>
[Authorize(Policy = CurrentUser.PlatformAdminPolicy)]
public class InputStatusModel(ContentAdminService content, TimeProvider time) : PageModel, ITitled
{
    public static readonly (string Key, ContentKind Kind)[] Keys =
        [("word", ContentKind.Word), ("quiz", ContentKind.Quiz), ("recite", ContentKind.Recite), ("prayer", ContentKind.Prayer)];

    [BindProperty(SupportsGet = true)] public string? Kind { get; set; }

    public ContentKind? K { get; private set; }
    public int Year { get; private set; }
    public DateOnly Today { get; private set; }
    public string Heading => K is { } k ? $"{InputYear.Name(k)} 입력 현황" : "입력 현황";
    public string Title => $"{Heading} · 플랫폼";

    /// <summary>날짜마다 한 칸. 보고 있는 종류만 담긴다.</summary>
    public Dictionary<ContentKind, Dictionary<DateOnly, InputState>> Days { get; } = [];
    /// <summary>암송 · 기도의 번호별 상태.</summary>
    public Dictionary<byte, InputState> Slots { get; private set; } = [];
    public List<InputTodo> Todo { get; private set; } = [];
    /// <summary>지난 해를 볼 때는 "아직 안 된 날"을 보여 주지 않는다.</summary>
    public bool ShowTodo => Year >= Today.Year;

    public string Link(string? key, int? year = null) => "/platform/input-status" + (key is null ? "" : "/" + key) + $"?year={year ?? Year}";
    public static string Key(ContentKind k) => Keys.First(x => x.Kind == k).Key;

    /// <summary>그 종류의 입력 화면(달).</summary>
    public string MonthLink(ContentKind k, int month) => InputLink(k) + $"?month={Year:0000}-{month:00}";

    /// <summary>그 종류의 입력 화면(그날).</summary>
    public static string DayLink(ContentKind k, DateOnly d) => InputLink(k) + $"?month={d.ToString("yyyy-MM", CultureInfo.InvariantCulture)}" + k switch
    {
        ContentKind.Recite => $"&no={InputYear.WeekNo(d)}",
        ContentKind.Prayer => $"&no={d.Day}",
        _ => $"&date={d.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)}",
    };

    private static string InputLink(ContentKind k) => $"/platform/content/{Key(k)}" + (ContentAdminService.BySlot(k) ? "" : "/check");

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

    private async Task<Dictionary<DateOnly, InputState>> LoadAsync(ContentKind k, CancellationToken ct)
    {
        var me = User.UserName()!;
        DateOnly first = new(Year, 1, 1), last = new(Year, 12, 31);
        if (k == ContentKind.Word) return InputYear.ByDate(Year, (await content.WordCheckAsync(me, first, last, ct)).Select(w => (w.Date, InputYear.Of(w))));
        if (k == ContentKind.Quiz) return InputYear.ByDate(Year, (await content.QuizCheckAsync(me, first, last, ct)).Select(q => (q.Date, InputYear.Of(q))));
        Slots = (await content.SlotsAsync(me, k, ct)).ToDictionary(s => s.No, InputYear.Of);
        return InputYear.BySlot(Year, k, Slots);
    }
}
