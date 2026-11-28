using System.Globalization;
using System.Text.Json;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Copy;

/// <summary>보기 도우미: 진도 % 를 소수 한 자리로.</summary>
public static class CopyPageBaseHelpers
{
    public static string P(double p) => p.ToString("0.0");

    /// <summary>
    /// 필사 히트맵(확정 시안 필사 메인): 성경 전체를 장 순서대로 늘어놓고, 다 쓴 장이 이어진 구간을 (시작 위치, 장 수) 로 돌려준다.
    /// Total = 늘어놓은 장 수(실제 성경은 1,189). 다 씀 = 그 장의 절을 모두 쓴 장.
    /// </summary>
    public static (IReadOnlyList<(int Start, int Count)> Ranges, int Total) DoneRanges(IReadOnlyDictionary<(byte Book, short Chapter), short> counts, IReadOnlyDictionary<(byte, short), int> chapterDone)
    {
        var order = counts.Keys.OrderBy(k => k.Book).ThenBy(k => k.Chapter).ToList();
        var ranges = new List<(int, int)>();
        int? from = null;
        for (var i = 0; i <= order.Count; i++)
        {
            var done = i < order.Count && chapterDone.GetValueOrDefault((order[i].Book, order[i].Chapter)) >= counts[order[i]];
            if (done) from ??= i;
            else if (from is int f) { ranges.Add((f, i - f)); from = null; }
        }
        return (ranges, order.Count);
    }
}

/// <summary>성경필사 화면 공통(ADR 0099): 필사를 켠 부서만(임시 부서 제외), 아니면 404.</summary>
public abstract class CopyPageBase(CopyService copy, TenantContext tenant) : PageModel, ITitled
{
    public abstract string Title { get; }
    public TenantContext Tenant => tenant;
    public CopyService Copy => copy;
    public string Slug => tenant.Current.Slug;
    public static readonly CultureInfo Ko = new("ko-KR");
    /// <summary>필사를 끈 부서만 막는다. 임시 부서(가입 · 승인 전)에서도 쓴다(2026-11-17 사용자, ADR 0110) — 기록은 계정에 붙어 승인 뒤 그대로 이어진다.</summary>
    protected bool Off => !tenant.Current.CopyEnabled;
    public string WriteUrl(byte book, short chapter, short? verse = null) => $"/{Slug}/copy/write/{book}/{chapter}" + (verse is > 0 ? $"?v={verse}" : "");
    public static string Pct(double p) => p.ToString("0.0");
    /// <summary>목차 "빠른 이동 · 이어 쓰기"(ADR 0105). 화면이 읽어 두면 보인다.</summary>
    public CopySpot? Resume { get; protected set; }
    protected async Task LoadResumeAsync(CancellationToken ct) => Resume = (await Copy.SummaryAsync(ct)).Resume;
}

/// <summary>`/{slug}/copy` 필사 홈(확정 시안 성경필사 ①): 내 진도 · 이어 쓰기 · 완필 선물 · 필사 진도 · 최근 쓴 곳.</summary>
public class IndexModel(CopyService copy, TenantContext tenant, CopyGiftService gifts, BirthdayGiftService linkGifts) : CopyPageBase(copy, tenant)
{
    public override string Title => "나의 필사";
    public CopySummary Data { get; private set; } = null!;
    /// <summary>고를 수 있는 내 완필 선물(완독 선물 카드와 같은 모양).</summary>
    public IReadOnlyList<BirthdayGiftView> MyGifts { get; private set; } = [];
    /// <summary>책별 진도(확정 시안 필사-통독흐름 ①): 성경통독 대시보드처럼 구약 · 신약 탭과 책 타일.</summary>
    public IReadOnlyList<CopyBook> Books { get; private set; } = [];
    /// <summary>히트맵 · 책 칩(확정 시안 필사 메인): 장마다 쓴 절 수와 장마다 절 수.</summary>
    public IReadOnlyDictionary<(byte, short), int> ChapterDone { get; private set; } = new Dictionary<(byte, short), int>();
    public IReadOnlyDictionary<(byte Book, short Chapter), short> Counts { get; private set; } = new Dictionary<(byte, short), short>();
    [BindProperty(SupportsGet = true)] public string? Tab { get; set; }

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (Off) return NotFound();
        if (!Tenant.IsLobby) await gifts.EnsureAsync(ct);   // 신약 · 구약을 다 썼으면 완필 선물(R-307). 임시 부서에서는 안 만든다(승인된 부서에서 생김)
        Data = await Copy.SummaryAsync(ct);
        Resume = Data.Resume;
        (Books, ChapterDone) = await Copy.BooksAsync(ct);
        Counts = await Copy.CountsAsync(ct);
        if (!Tenant.IsLobby) MyGifts = (await linkGifts.MineAsync(ct)).Where(g => g.Kind == GiftKinds.Copy).ToList();
        return Page();
    }
}

/// <summary>`/{slug}/copy/books?b=` 장 고르기(확정 시안 ③): 구약 · 신약 탭, 책마다 진도, 연 책의 장 칸.</summary>
public class BooksModel(CopyService copy, TenantContext tenant) : CopyPageBase(copy, tenant)
{
    public override string Title => "장 고르기";
    [BindProperty(SupportsGet = true)] public byte? B { get; set; }
    [BindProperty(SupportsGet = true)] public string? T { get; set; }
    public IReadOnlyList<CopyBook> Books { get; private set; } = [];
    public IReadOnlyDictionary<(byte, short), int> ChapterDone { get; private set; } = new Dictionary<(byte, short), int>();
    public IReadOnlyDictionary<(byte Book, short Chapter), short> Counts { get; private set; } = new Dictionary<(byte, short), short>();
    /// <summary>이미 필사한 장 표시하기(R-309): 장 칸을 누르면 바로 필사함 · 취소.</summary>
    [BindProperty(SupportsGet = true)] public string? Mode { get; set; }
    public bool MarkMode => Mode == "mark";
    public bool NewTab => T is null ? B is not byte b || b >= 40 : T == "nt";
    public string Tn => NewTab ? "nt" : "ot";
    public string ListUrl(string t, byte? b = null, bool mark = false) => $"/{Slug}/copy/books?t={t}" + (b is byte x ? $"&b={x}" : "") + (mark ? "&mode=mark" : "") + (b is byte y ? $"#b{y}" : "");
    /// <summary>장 상태(확정 시안 필사-통독흐름 ②): 다 씀 · 쓰는 중(몇 절이라도) · 아직.</summary>
    public string ChapterState(byte book, short ch) => ChapterDone.TryGetValue((book, ch), out var n) && n > 0
        ? (Counts.TryGetValue((book, ch), out var all) && n >= all ? "done" : "here") : "";

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (Off) return NotFound();
        await LoadResumeAsync(ct);   // 목차 "이어 쓰기"(ADR 0105)
        (Books, ChapterDone) = await Copy.BooksAsync(ct);
        Counts = await Copy.CountsAsync(ct);
        return Page();
    }

    /// <summary>장 하나를 이미 필사한 장으로 표시(on) · 취소(fetch, JSON, R-309). 신약 · 구약을 막 다 채웠으면 완필 선물을 만든다.</summary>
    public async Task<IActionResult> OnPostMarkAsync(byte book, short chapter, bool on, [FromServices] CopyGiftService gifts, CancellationToken ct)
    {
        if (Off) return NotFound();
        var r = await Copy.MarkChapterAsync(book, chapter, on, ct);
        if (r.NewlyDone && !Tenant.IsLobby) await gifts.EnsureAsync(ct);
        return new JsonResult(new { ok = r.Error == CopySaveError.None, chapterDone = r.ChapterDone, chapterVerses = r.ChapterVerses, newlyDone = r.NewlyDone });
    }
}

/// <summary>
/// `/{slug}/copy/write/{book}/{chapter}?v=` 따라 치기(확정 시안 ②): 세 번역 본문을 화면에 넘기고, 글자 비교 · 색칠은 copy.js 가 한다.
/// 다 맞게 치면 [Save] 로 보내고, 서버가 글자만 다시 맞춰 보고 저장한다(R-306).
/// </summary>
public class WriteModel(CopyService copy, TenantContext tenant, BibleTextService bible, CopyGiftService gifts) : CopyPageBase(copy, tenant)
{
    public override string Title => Data is null ? "따라 쓰기" : $"{Data.Name} {Data.Chapter}{(Data.BookId == 19 ? "편" : "장")}";
    [BindProperty(SupportsGet = true)] public byte Book { get; set; }
    [BindProperty(SupportsGet = true)] public short Chapter { get; set; }
    [BindProperty(SupportsGet = true)] public short? V { get; set; }
    public CopyChapter? Data { get; private set; }
    public Dictionary<short, string> ChapterStates { get; } = [];
    public string Json { get; private set; } = "{}";
    public (byte Book, short Chapter)? Prev { get; private set; }
    public (byte Book, short Chapter)? Next { get; private set; }

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (Off) return NotFound();
        await LoadResumeAsync(ct);   // 목차 "이어 쓰기"(ADR 0105)
        Data = await Copy.ChapterAsync(bible, Book, Chapter, V, ct);
        if (Data is null) return NotFound();
        var (_, chDone) = await Copy.BooksAsync(ct);
        var counts = await Copy.CountsAsync(ct);
        // 장 칸(확정 시안 필사-통독흐름 ③): 다 씀 · 쓰는 중 · 아직
        for (short c = 1; c <= Data.ChapterCount; c++)
            if (chDone.TryGetValue((Book, c), out var wn) && wn > 0) ChapterStates[c] = counts.TryGetValue((Book, c), out var all) && wn >= all ? "done" : "here";
        var order = (await Copy.CountsAsync(ct)).Keys.OrderBy(k => k.Book).ThenBy(k => k.Chapter).ToList();
        var i = order.IndexOf((Book, Chapter));
        Prev = i > 0 ? order[i - 1] : null;
        Next = i >= 0 && i < order.Count - 1 ? order[i + 1] : null;
        Json = JsonSerializer.Serialize(new
        {
            book = Book, chapter = Chapter, start = Data.Start, done = Data.Done.OrderBy(x => x).ToArray(),
            verses = Data.Lines.Select(l => new { v = l.Verse, t = l.Texts }).ToArray(),
            codes = BibleTextService.Codes, names = BibleTextService.Codes.Select(c => c switch { BibleTranslation.Krv => "개역개정", BibleTranslation.Klb => "현대인의성경", _ => "NIV" }).ToArray(),
            next = Next is { } n ? WriteUrl(n.Book, n.Chapter) : null, nextName = Next is { } n2 ? $"{BibleBooks.NameOf(n2.Book)} {n2.Chapter}장" : null,
        });
        return Page();
    }

    /// <summary>절 하나 저장(fetch, JSON). 글자가 다르면 저장하지 않는다. 신약 · 구약을 막 다 썼으면 완필 선물을 만든다.</summary>
    public async Task<IActionResult> OnPostSaveAsync(byte book, short chapter, short verse, string? translation, string? typed, CancellationToken ct)
    {
        if (Off) return NotFound();
        var r = await Copy.SaveAsync(bible, book, chapter, verse, translation ?? "", typed, ct);
        if (r.NewlyDone && !Tenant.IsLobby) await gifts.EnsureAsync(ct);
        return new JsonResult(new
        {
            ok = r.Error == CopySaveError.None, chapterDone = r.ChapterDone, chapterVerses = r.ChapterVerses, newlyDone = r.NewlyDone,
            error = r.Error switch { CopySaveError.Mismatch => "본문과 글자가 달라요. 빨간 글자를 고쳐 주세요.", CopySaveError.NoVerse => "없는 절이에요.", CopySaveError.BadTranslation => "번역을 다시 골라 주세요.", _ => null },
        });
    }
}

/// <summary>`/{slug}/copy/participants` 참여자 현황(확정 시안 필사 참여자 현황 PC · 모바일, 2026-11-28): 1절이라도 쓴 사람만. 점수 없음. 거르기 · 정렬 · 보기 바꾸기는 copy-board.js 가 한다.</summary>
public class ParticipantsModel(CopyService copy, TenantContext tenant) : CopyPageBase(copy, tenant)
{
    public override string Title => "참여자 현황";
    public IReadOnlyList<CopyBoardRow> Rows { get; private set; } = [];
    public CopySummary Totals { get; private set; } = null!;
    public DateOnly Today => Totals.Today;
    /// <summary>진도율 분모: 구약 · 신약 장 수(실제 성경은 929 · 260).</summary>
    public int OtChapters { get; private set; }
    public int NtChapters { get; private set; }

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (Off || Tenant.IsLobby) return NotFound();   // 임시 부서: 모르는 사람끼리 이름 · 진도가 보이지 않게(0064, 통독과 같음)
        Rows = await Copy.BoardAsync(ct);
        Totals = await Copy.SummaryAsync(ct);
        Resume = Totals.Resume;   // 목차 "이어 쓰기"(ADR 0105)
        var counts = await Copy.CountsAsync(ct);
        OtChapters = counts.Keys.Count(k => !CopyService.IsNew(k.Book));
        NtChapters = counts.Keys.Count(k => CopyService.IsNew(k.Book));
        return Page();
    }

    /// <summary>진도율 % (소수 첫째 자리). 분모 0이면 0.</summary>
    public static double Pct(int done, int total) => total <= 0 ? 0 : Math.Round(done * 100.0 / total, 1, MidpointRounding.AwayFromZero);
    public double AllPct(CopyBoardRow r) => Pct(r.Chapters, OtChapters + NtChapters);

    private const string Days = "일월화수목금토";
    /// <summary>마지막 필사일 「11/28 (토)」.</summary>
    public static string LastDate(DateOnly d) => $"{d.Month}/{d.Day} ({Days[(int)d.DayOfWeek]})";
    /// <summary>며칠 전에 썼나(음수는 0).</summary>
    public int Ago(CopyBoardRow r) => Math.Max(0, Today.DayNumber - r.LastOn.DayNumber);
    /// <summary>최근 칩: 오늘 · 어제 · N일 전(2 ~ 6일) · N일째 쉬는 중(7일 이상). 두 번째 값 = 색 이름(today · near · rest).</summary>
    public (string Text, string Tone) Rel(CopyBoardRow r) => Ago(r) switch
    {
        0 => ("오늘", "today"),
        1 => ("어제", "near"),
        >= 7 and var a => ($"{a}일째 쉬는 중", "rest"),
        var a => ($"{a}일 전", "near"),
    };
    public static string RoleClass(string kind) => kind switch { "학생" => "ks", "교사" => "kt", _ => "kp" };
}
