using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Platform;

/// <summary>
/// `/platform/content/{kind}?month=&amp;date=` 말씀 · 퀴즈 수정. 기도 · 암송은 「기도 입력」 · 「암송 입력」 달력 화면(시안 플랫폼-기도암송입력, 2026-12-24).
/// 기도는 `/platform/content/prayer?month=&amp;no=` — 날짜 대신 매달 1 ~ 31일(0053),
/// 암송은 `/platform/content/recite?month=&amp;no=` — 날짜 대신 매년 1 ~ 55주(0052, 예전 주소 `?week=` 도 받음).
/// </summary>
[Authorize(Policy = CurrentUser.PlatformAdminPolicy)]
public class ContentModel(ContentAdminService content, BibleTextService bible, TimeProvider time) : PageModel, ITitled
{
    public string Title => Kind switch
    {
        "prayer" => "기도 입력 · 플랫폼", "recite" => "암송 입력 · 플랫폼", "quiz" => "퀴즈 수정 · 플랫폼", _ => "말씀 수정 · 플랫폼",
    };

    [BindProperty(SupportsGet = true)] public string Kind { get; set; } = "word";
    [BindProperty(SupportsGet = true)] public string? Month { get; set; }
    [BindProperty(SupportsGet = true)] public DateOnly? Date { get; set; }
    [BindProperty(SupportsGet = true)] public byte? No { get; set; }
    [BindProperty(SupportsGet = true)] public byte? Week { get; set; }   // 예전 암송 주소
    [BindProperty(SupportsGet = true)] public string? Ok { get; set; }
    [BindProperty] public ContentInput Input { get; set; } = new();
    /// <summary>공개된 기도 · 암송은 [수정]을 눌러야 입력칸이 열린다.</summary>
    [BindProperty(SupportsGet = true)] public bool Edit { get; set; }

    /// <summary>암송 달력의 한 줄(일요일부터 토요일까지)과 그 주 번호.</summary>
    public sealed record WeekRow(byte No, DateOnly Start);
    public List<WeekRow> Weeks { get; private set; } = [];
    public IReadOnlyList<VerseLine> Verses { get; private set; } = [];
    /// <summary>달력에 안 나오는 여유 번호(53 ~ 55주).</summary>
    public static readonly byte[] SpareWeeks = [53, 54, 55];

    public ContentKind K { get; private set; }
    public DateOnly First { get; private set; }
    public List<ContentDay> Days { get; private set; } = [];
    public List<ContentSlot> Slots { get; private set; } = [];
    public bool IsRecite => K == ContentKind.Recite;
    public bool BySlot => ContentAdminService.BySlot(K);
    public string SlotUnit => IsRecite ? "주" : "일";
    public string Status { get; private set; } = "None";
    public FieldErrors Errors { get; private set; } = new();
    public string? Notice { get; private set; }

    public static readonly (string Key, string Label, ContentKind K)[] Kinds =
        [("word", "말씀", ContentKind.Word), ("quiz", "퀴즈", ContentKind.Quiz), ("prayer", "기도", ContentKind.Prayer), ("recite", "암송", ContentKind.Recite)];

    public static string StatusLabel(string s) => s switch
    {
        ContentStatus.Published => "공개", ContentStatus.Draft => "초안", _ => "없음",
    };

    public static string StatusClass(string s) => s switch
    {
        ContentStatus.Published => "s-pub", ContentStatus.Draft => "s-draft", _ => "s-none",
    };

    private string Me => User.UserName()!;

    public string OkMessage => Ok switch
    {
        "draft" => "초안으로 저장했어요 · 아이들에게는 아직 안 보여요",
        "published" => Kind == "word" ? "저장했어요 · 덮어쓰지 않은 모든 부서에 바로 보여요" : "공개했어요 · 덮어쓰지 않은 모든 부서에 보여요",
        _ when Ok?.StartsWith("bulk") == true => $"{Ok[4..]}개를 공개했어요",
        _ => "",
    };

    public string Link(DateOnly? date = null, string? kind = null, DateOnly? month = null) =>
        $"/platform/content/{kind ?? Kind}?month={(month ?? First):yyyy-MM}" + (date is { } d ? $"&date={d:yyyy-MM-dd}" : "");

    public string SlotLink(byte? no, DateOnly? month = null) =>
        $"/platform/content/{Kind}?month={(month ?? First):yyyy-MM}" + (no is { } n ? $"&no={n}" : "");

    /// <summary>플랫폼 시간대의 오늘(확정 시안 platform-content: 목록의 "오늘" 표시).</summary>
    public DateOnly Today { get; private set; }
    public bool HasSelection => BySlot ? No is not null : Date is not null;

    /// <summary>"오늘"에 해당하는 번호: 기도는 그달 날짜, 암송은 그해 몇째 주.</summary>
    public int TodayNo => IsRecite ? Domain.Time.Week.Of(Today, DayOfWeek.Sunday).NumberInYear : Today.Day;

    /// <summary>편집 화면 "목록"으로: 고른 줄 자리로 돌아간다.</summary>

    public string? PrevLink => Neighbor(-1);
    public string? NextLink => Neighbor(1);
    /// <summary>앞 · 뒤 버튼 글(날짜 띠 시안 A, 2026-11-17): "2일" · "4주".</summary>
    public string NeighborLabel(int step) => Date is { } d ? $"{d.AddDays(step).Day}일" : "";

    private string? Neighbor(int step)
    {
        if (Date is not { } d) return null;
        var near = d.AddDays(step);
        return Link(near, month: new DateOnly(near.Year, near.Month, 1));
    }

    /// <summary>주 번호의 날짜: 보고 있는 달에 있으면 그 줄, 없으면 보고 있는 해의 그 주(그해에 없는 주는 null).</summary>
    public (DateOnly Start, DateOnly End)? WeekDates(byte no)
    {
        if (Weeks.FirstOrDefault(w => w.No == no) is { } row) return (row.Start, row.Start.AddDays(6));
        var w = Domain.Time.Week.NthOfYear(First.Year, no, DayOfWeek.Sunday);
        return w.Start.Year == First.Year ? (w.Start, w.End) : null;
    }

    private bool Init()
    {
        var k = Kinds.FirstOrDefault(x => x.Key == Kind);
        if (k.Key is null) return false;
        K = k.K;
        var today = Domain.Time.TenantClock.ToTenantDate(time.GetUtcNow().UtcDateTime, PlatformHomeService.PlatformTimeZone);
        Today = today;
        First = DateOnly.TryParseExact((Month ?? "") + "-01", "yyyy-MM-dd", out var f) ? f : new DateOnly(today.Year, today.Month, 1);
        No ??= Week;
        // 번호만 온 암송 주소(할 일 목록 등)는 올해 그 주가 있는 달을 보여 준다
        if (IsRecite && Month is null && No is >= 1 and <= 52)
        {
            var start = Domain.Time.Week.NthOfYear(today.Year, No.Value, DayOfWeek.Sunday).Start;
            First = new DateOnly(start.Year, start.Month, 1);
        }
        return true;
    }

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (!Init()) return NotFound();
        if (!BySlot && ContentCheckModel.ParseMonth(Month) is { } asked) ContentCheckModel.Remember(HttpContext, Kind, asked);   // R-402
        await LoadAsync(ct);
        await LoadSelectedAsync(ct);
        return Page();
    }

    public async Task<IActionResult> OnPostSaveAsync(bool publish, CancellationToken ct)
    {
        if (!Init()) return NotFound();
        Input.Date = Date ?? Input.Date;
        Input.SlotNo = No ?? Input.SlotNo;
        Errors = await content.SaveAsync(Me, K, Input, publish, ct);
        var ok = $"ok={(publish ? "published" : "draft")}";
        if (Errors.Ok) return Redirect(BySlot ? SlotLink(Input.SlotNo) + "&" + ok : Link(Input.Date) + "&" + ok);
        Edit = true;
        await LoadAsync(ct);
        Status = BySlot ? (await content.LoadSlotAsync(Me, K, Input.SlotNo, ct)).Status : (await content.LoadAsync(Me, K, Input.Date, ct)).Status;
        return Page();
    }

    public async Task<IActionResult> OnPostBulkAsync(List<DateOnly> dates, List<byte> nos, CancellationToken ct)
    {
        if (!Init()) return NotFound();
        var (ok, skipped) = BySlot ? await content.PublishSlotsAsync(Me, K, nos, ct) : await content.PublishManyAsync(Me, K, dates, ct);
        if (skipped > 0)
        {
            Notice = $"{ok}개를 공개했어요. 칸이 덜 채워진 초안 {skipped}개는 건너뛰었어요.";
            await LoadAsync(ct);
            await LoadSelectedAsync(ct);   // 고른 칸이 빈 칸으로 보여 덮어쓰지 않게
            return Page();
        }
        return Redirect((BySlot ? SlotLink(No) : Link(Date)) + $"&ok=bulk{ok}");
    }

    private async Task LoadAsync(CancellationToken ct)
    {
        if (!BySlot) { Days = await content.MonthAsync(Me, K, First.Year, First.Month, ct); return; }
        Slots = await content.SlotsAsync(Me, K, ct);
        if (!IsRecite) return;
        var last = First.AddMonths(1).AddDays(-1);
        for (var d = Domain.Time.Week.Of(First, DayOfWeek.Sunday).Start; d <= last; d = d.AddDays(7))
            Weeks.Add(new((byte)Domain.Time.Week.Of(d, DayOfWeek.Sunday).NumberInYear, d));
    }

    private async Task LoadSelectedAsync(CancellationToken ct)
    {
        if (BySlot) { if (No is { } n) { (Input, Status, _) = await content.LoadSlotAsync(Me, K, n, ct); await LoadVersesAsync(ct); } }
        else if (Date is { } d) (Input, Status, _) = await content.LoadAsync(Me, K, d, ct);
    }

    private async Task LoadVersesAsync(CancellationToken ct)
    {
        if (IsRecite && Status != "None")
            Verses = await bible.RangeAsync(new BibleRef(Input.Book, Input.StartChapter, Input.StartVerse, Input.EndChapter, Input.EndVerse), [BibleTranslation.Krv], ct);
    }
}
