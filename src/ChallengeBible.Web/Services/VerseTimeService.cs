using ChallengeBible.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

/// <summary>영상 구간 편집의 하루에 절별 시간표를 맞춰 본 것(R-428).</summary>
/// <param name="Plan">시간표로 채우면 들어갈 구간. 채울 수 없으면 null.</param>
/// <param name="Timed">저장된 줄 어디에든 시각이 있는가. 말씀 범위를 바꾼 뒤 남은 장 · 같은 장의 둘째 줄처럼 화면에 안 보이는 것도 센다.</param>
/// <param name="NoTable">시간표가 없는 장. 채우지 못한 까닭으로 보인다.</param>
public sealed record ClipPlan(ClipDay Day, IReadOnlyList<DailyWordClip>? Plan, bool Timed, IReadOnlyList<short> NoTable)
{
    /// <summary>아무 시각도 정하지 않은 날. 이런 날만 채운다.</summary>
    public bool Empty => !Timed;
    public bool CanFill => Empty && Plan is not null;
    /// <summary>지금 값이 시간표의 값과 같은가(「절별 시간표에서 채움」).</summary>
    public bool FromTable => Plan is not null && Plan.Zip(Day.Chapters).All(x => x.First.StartSec == x.Second.StartSec && x.First.EndSec == x.Second.EndSec);
}

/// <summary>시간표 한 장을 넣을 때의 한 절: v = 절, s = 시작 초, e = 앞 절이 끝나는 초.</summary>
public sealed record VerseTimePut(short V, int S, int? E);
public sealed record VerseTimesPut(byte Book, short Chapter, string? Video, List<VerseTimePut?>? Verses);

public sealed record VerseTimeRow(short Verse, string Text, int StartSec, int? EndSec);
public sealed record VerseTimeBook(byte Book, IReadOnlyList<(short Chapter, bool Has)> Chapters)
{
    public int Count => Chapters.Count(c => c.Has);
}
public sealed record VerseTimeChapter(short Chapter, string? VideoId, int? LengthSec, IReadOnlyList<VerseTimeRow> Rows);
/// <summary>범위 골라 듣기에 쓰는 한 장: yt = 영상, len = 길이, v = 절마다 [시작, 앞 절 끝].</summary>
public sealed record VerseTimeRange(string Yt, int? Len, IReadOnlyList<int?[]> V);

/// <summary>
/// 절별 시간표(ADR 0191, R-428): 절마다 영상의 시작 초를 두고, 말씀 범위만 있으면 날짜별 구간(DailyWordClip)을 채운다.
/// 아이들 화면은 지금처럼 날짜별 구간만 본다. 플랫폼 관리자만.
/// </summary>
public sealed class VerseTimeService(WordToolsService tools, TimeProvider time)
{
    private sealed class Table(IEnumerable<VerseTime> rows)
    {
        private readonly Dictionary<(byte, short, string), Dictionary<short, VerseTime>> _by =
            rows.GroupBy(r => (r.BookId, r.Chapter, r.YoutubeVideoId)).ToDictionary(g => g.Key, g => g.ToDictionary(r => r.Verse));

        public Dictionary<short, VerseTime>? Of(byte book, ClipChapter c) => c.VideoId is null ? null : _by.GetValueOrDefault((book, c.Chapter, c.VideoId));
    }

    public async Task<List<ClipPlan>> MonthAsync(string actor, DateOnly first, CancellationToken ct = default)
    {
        await using var ctx = await tools.OpenAsync(actor, ct);
        return await MonthAsync(ctx, await tools.ClipMonthAsync(actor, first, ct), ct);
    }

    private static async Task<List<ClipPlan>> MonthAsync(AppDbContext ctx, List<ClipDay> days, CancellationToken ct)
    {
        var books = days.Select(d => d.Book).Distinct().ToList();
        var table = new Table(await ctx.VerseTimes.AsNoTracking().Where(t => books.Contains(t.BookId)).ToListAsync(ct));
        var dates = days.Select(d => d.Date).ToList();
        var timed = (await ctx.DailyWordClips.AsNoTracking().Where(c => dates.Contains(c.WordDate) && (c.StartSec != null || c.EndSec != null)).Select(c => c.WordDate).ToListAsync(ct)).ToHashSet();
        return days.Select(d => PlanOf(d, table, timed.Contains(d.Date))).ToList();
    }

    private static ClipPlan PlanOf(ClipDay d, Table table, bool timed)
    {
        var none = d.Chapters.Where(c => c.VideoId is not null && table.Of(d.Book, c) is null).Select(c => c.Chapter).ToList();
        if (d.Cut || d.Chapters.Count == 0) return new(d, null, timed, none);
        var plan = new List<DailyWordClip>();
        foreach (var c in d.Chapters)
        {
            if (table.Of(d.Book, c) is not { } t || !t.TryGetValue(c.FromVerse, out var from)) return new(d, null, timed, none);
            int? end = null;
            if (c.ToVerse is { } to)
            {
                if (!t.TryGetValue((short)(to + 1), out var next)) return new(d, null, timed, none);
                end = next.PrevEndSec ?? next.StartSec;
                if (end <= from.StartSec) return new(d, null, timed, none);
            }
            plan.Add(new DailyWordClip { Chapter = c.Chapter, YoutubeVideoId = c.OwnVideo ? c.VideoId : null, StartSec = from.StartSec == 0 ? null : from.StartSec, EndSec = end });
        }
        return plan.All(p => p.StartSec is null && p.EndSec is null) ? new(d, null, timed, none) : new(d, plan, timed, none);
    }

    /// <summary>그달의 빈 날을 시간표로 채운다. 시각을 하나라도 정한 날은 바꾸지 않는다. 채운 날 수를 돌려준다.</summary>
    public async Task<int> FillAsync(string actor, DateOnly first, CancellationToken ct = default)
    {
        await using var ctx = await tools.OpenAsync(actor, ct);
        var days = (await MonthAsync(ctx, await tools.ClipMonthAsync(actor, first, ct), ct)).Where(p => p.CanFill).ToList();
        if (days.Count == 0) return 0;
        var dates = days.Select(p => p.Day.Date).ToList();
        ctx.DailyWordClips.RemoveRange(await ctx.DailyWordClips.Where(c => dates.Contains(c.WordDate) && c.StartSec == null && c.EndSec == null).ToListAsync(ct));   // 시각 없이 영상만 정한 줄. 그사이 정한 시각은 지우지 않는다(UQ_DailyWordClip_Slot 이 막는다)
        var now = time.GetUtcNow().UtcDateTime;
        foreach (var p in days)
        {
            byte seq = 0;
            foreach (var c in p.Plan!) { (c.WordDate, c.Seq, c.UpdatedUtc) = (p.Day.Date, seq++, now); ctx.DailyWordClips.Add(c); }
        }
        Log(ctx, actor, "WordClipFill", $"{first:yyyy-MM} {days.Count}일");
        await ctx.SaveChangesAsync(ct);
        return days.Count;
    }

    /// <summary>
    /// 손으로 고친 시각을 시간표에도 옮긴다(다음 해에 그대로 쓰게). 시간표가 있는 장만, 앞뒤 절의 시각 사이에 드는 값만 — 잘못 누른 값은 옮기지 않는다.
    /// </summary>
    public async Task LearnAsync(string actor, DateOnly date, short chapter, string which, CancellationToken ct = default)
    {
        var day = (await tools.ClipDaysAsync(actor, date, date, ct)).FirstOrDefault();
        if (day?.Chapters.FirstOrDefault(c => c.Chapter == chapter) is not { VideoId: { } video } c) return;
        await using var ctx = await tools.OpenAsync(actor, ct);
        var t = await ctx.VerseTimes.Where(x => x.BookId == day.Book && x.Chapter == chapter && x.YoutubeVideoId == video).ToDictionaryAsync(x => x.Verse, ct);
        if (which == "s" && c.StartSec is { } s && t.GetValueOrDefault(c.FromVerse) is { } row
            && s > (t.GetValueOrDefault((short)(c.FromVerse - 1))?.StartSec ?? -1) && s < (t.GetValueOrDefault((short)(c.FromVerse + 1))?.StartSec ?? int.MaxValue)
            && s <= (t.GetValueOrDefault((short)(c.FromVerse + 1))?.PrevEndSec ?? int.MaxValue))   // 이 절이 끝나는 초를 넘지 않게
        {
            row.PrevEndSec ??= c.FromVerse > 1 ? row.StartSec : null;   // 비어 있던 앞 절 끝이 시작을 따라 움직이지 않게
            if (row.PrevEndSec > s) row.PrevEndSec = s;   // 앞 절이 이 절의 첫소리까지 들려주지 않게
            (row.StartSec, row.UpdatedUtc) = (s, time.GetUtcNow().UtcDateTime);
        }
        else if (which == "e" && c.EndSec is { } e && c.ToVerse is { } to && t.GetValueOrDefault((short)(to + 1)) is { } next
            && e > (t.GetValueOrDefault(to)?.StartSec ?? -1) && e <= next.StartSec + 1)
            (next.PrevEndSec, next.UpdatedUtc) = (e, time.GetUtcNow().UtcDateTime);
        else return;
        await ctx.SaveChangesAsync(ct);
    }

    /// <summary>한 장의 시간표를 통째로 바꾼다. 그 장의 모든 절이 차례대로 있어야 한다. 틀리면 까닭을 돌려주고 아무것도 바꾸지 않는다.</summary>
    public async Task<string?> PutAsync(string actor, VerseTimesPut put, CancellationToken ct = default)
    {
        await using var ctx = await tools.OpenAsync(actor, ct);
        var count = await ctx.BibleChapters.Where(c => c.BookId == put.Book && c.Chapter == put.Chapter).Select(c => (short?)c.VerseCount).SingleOrDefaultAsync(ct);
        if (count is null) return "없는 장이에요.";
        var media = await ctx.ChapterMedia.AsNoTracking().FirstOrDefaultAsync(m => m.BookId == put.Book && m.Chapter == put.Chapter && m.Kind == ChapterMediaKind.Listen && m.YoutubeVideoId == put.Video, ct);
        if (media is null) return "그 장의 듣기 영상이 아니에요.";
        var v = put.Verses ?? [];
        if (v.Count != count || v.Where((x, i) => x is null || x.V != i + 1).Any()) return $"1절부터 {count}절까지 차례대로 모두 있어야 해요.";
        for (var i = 0; i < v.Count; i++)
        {
            var (s, e, before) = (v[i]!.S, v[i]!.E, i == 0 ? 0 : v[i - 1]!.S);
            if (s < before || (e is { } end && (i == 0 || end < before || end > s + 1))) return $"{i + 1}절의 시각이 차례에 맞지 않아요.";
        }
        if (v[^1]!.S <= v[0]!.S && v.Count > 1 || v[^1]!.S >= (media.DurationSec ?? int.MaxValue)) return "마지막 절의 시각이 영상과 맞지 않아요.";
        var old = await ctx.VerseTimes.Where(t => t.BookId == put.Book && t.Chapter == put.Chapter && t.YoutubeVideoId == put.Video).ToDictionaryAsync(t => t.Verse, ct);
        foreach (var x in v)
        {
            if (!old.TryGetValue(x!.V, out var row)) ctx.VerseTimes.Add(row = new VerseTime { BookId = put.Book, Chapter = put.Chapter, YoutubeVideoId = put.Video!, Verse = x.V });
            (row.StartSec, row.PrevEndSec, row.UpdatedUtc) = (x.S, x.E, time.GetUtcNow().UtcDateTime);
        }
        Log(ctx, actor, "VerseTimePut", $"{BibleBooks.NameOf(put.Book)} {put.Chapter}장 {v.Count}절");
        await ctx.SaveChangesAsync(ct);
        return null;
    }

    /// <summary>책의 장마다 시간표가 있는지. book 이 비면 마지막으로 넣은 책(없으면 마태복음).</summary>
    public async Task<VerseTimeBook> BookAsync(string actor, byte? book, CancellationToken ct = default)
    {
        await using var ctx = await tools.OpenAsync(actor, ct);
        var id = book is >= 1 and <= 66 ? book.Value
            : await ctx.VerseTimes.OrderByDescending(t => t.UpdatedUtc).ThenBy(t => t.BookId).Select(t => (byte?)t.BookId).FirstOrDefaultAsync(ct) ?? 40;
        var chapters = await ctx.BibleChapters.AsNoTracking().Where(c => c.BookId == id).OrderBy(c => c.Chapter).Select(c => c.Chapter).ToListAsync(ct);
        var videos = await VideosAsync(ctx, id, ct);
        var has = (await ctx.VerseTimes.AsNoTracking().Where(t => t.BookId == id).Select(t => new { t.Chapter, t.YoutubeVideoId }).Distinct().ToListAsync(ct))
            .Where(t => videos.GetValueOrDefault(t.Chapter)?.YoutubeVideoId == t.YoutubeVideoId).Select(t => t.Chapter).ToHashSet();
        return new(id, chapters.Select(c => (c, has.Contains(c))).ToList());
    }

    /// <summary>한 장의 절별 시작 시각과 본문(개역개정).</summary>
    public async Task<VerseTimeChapter> ChapterAsync(string actor, byte book, short chapter, CancellationToken ct = default)
    {
        await using var ctx = await tools.OpenAsync(actor, ct);
        var m = (await VideosAsync(ctx, book, ct)).GetValueOrDefault(chapter);
        var rows = m is null ? [] : await ctx.VerseTimes.AsNoTracking().Where(t => t.BookId == book && t.Chapter == chapter && t.YoutubeVideoId == m.YoutubeVideoId).OrderBy(t => t.Verse).ToListAsync(ct);
        var krv = BibleTranslation.All.Single(t => t.Code == BibleTranslation.Krv).Id;
        var text = await ctx.BibleVerses.AsNoTracking().Where(v => v.TranslationId == krv && v.BookId == book && v.Chapter == chapter).ToDictionaryAsync(v => v.Verse, v => v.Text, ct);
        return new(chapter, m?.YoutubeVideoId, m?.DurationSec, rows.Select((r, i) => new VerseTimeRow(r.Verse, text.GetValueOrDefault(r.Verse, ""), r.StartSec,
            i + 1 < rows.Count ? rows[i + 1].PrevEndSec ?? rows[i + 1].StartSec : null)).ToList());
    }

    /// <summary>책에서 시간표가 있는 장의 절별 [시작, 앞 절 끝](범위 골라 듣기).</summary>
    public async Task<SortedDictionary<short, VerseTimeRange>> RangesAsync(string actor, byte book, CancellationToken ct = default)
    {
        await using var ctx = await tools.OpenAsync(actor, ct);
        var videos = await VideosAsync(ctx, book, ct);
        var rows = await ctx.VerseTimes.AsNoTracking().Where(t => t.BookId == book).ToListAsync(ct);
        return new(rows.Where(t => videos.GetValueOrDefault(t.Chapter)?.YoutubeVideoId == t.YoutubeVideoId).GroupBy(t => t.Chapter).ToDictionary(g => g.Key,
            g => new VerseTimeRange(videos[g.Key].YoutubeVideoId, videos[g.Key].DurationSec, g.OrderBy(t => t.Verse).Select(t => new int?[] { t.StartSec, t.PrevEndSec }).ToList())));
    }

    /// <summary>
    /// 절별 시간표 화면에서 한 절의 시작을 고친다. 앞뒤 절의 시작 사이, 영상 길이 안의 값만 받는다. 이미 채운 날짜의 구간은 바꾸지 않는다.
    /// 앞 절 끝은 시작과 붙어 있었으면 함께 옮기고, 새 시작보다 뒤면 당긴다. 바로 앞의 「없음」 절(같은 시각)도 함께 옮긴다.
    /// </summary>
    public async Task<string?> SetStartAsync(string actor, byte book, short chapter, string? video, short verse, int sec, CancellationToken ct = default)
    {
        await using var ctx = await tools.OpenAsync(actor, ct);
        var media = (await VideosAsync(ctx, book, ct)).GetValueOrDefault(chapter);
        if (media is null || media.YoutubeVideoId != video) return "그 장의 듣기 영상이 아니에요.";
        var t = await ctx.VerseTimes.Where(x => x.BookId == book && x.Chapter == chapter && x.YoutubeVideoId == video).ToDictionaryAsync(x => x.Verse, ct);
        if (!t.TryGetValue(verse, out var row)) return "시간표에 없는 절이에요.";
        var krv = BibleTranslation.All.Single(x => x.Code == BibleTranslation.Krv).Id;
        var blank = (await ctx.BibleVerses.AsNoTracking().Where(v => v.TranslationId == krv && v.BookId == book && v.Chapter == chapter && v.Text.Contains("없음") && v.Text.Length < 8).Select(v => v.Verse).ToListAsync(ct)).ToHashSet();
        var old = row.StartSec;
        var first = verse;
        while (first > 1 && blank.Contains((short)(first - 1)) && t.GetValueOrDefault((short)(first - 1))?.StartSec == old) first--;
        if (sec < 0 || sec >= (media.DurationSec ?? int.MaxValue) || sec < (t.GetValueOrDefault((short)(first - 1))?.StartSec ?? 0)
            || sec > (t.GetValueOrDefault((short)(verse + 1)) is { } after ? after.PrevEndSec ?? after.StartSec : int.MaxValue)) return "앞뒤 절의 시각을 벗어나요.";
        var now = time.GetUtcNow().UtcDateTime;
        for (var v = first; v <= verse; v++)
        {
            var r = t[v];
            if (v > 1) r.PrevEndSec = r.PrevEndSec is not { } e || e >= old || e > sec ? sec : e;
            (r.StartSec, r.UpdatedUtc) = (sec, now);
        }
        Log(ctx, actor, "VerseTimeSet", $"{BibleBooks.NameOf(book)} {chapter}:{verse} {old}초에서 {sec}초로");
        await ctx.SaveChangesAsync(ct);
        return null;
    }

    private static async Task<Dictionary<short, ChapterMedia>> VideosAsync(AppDbContext ctx, byte book, CancellationToken ct) =>
        (await ctx.ChapterMedia.AsNoTracking().Where(m => m.BookId == book && m.Kind == ChapterMediaKind.Listen).OrderBy(m => m.SortOrder).ToListAsync(ct))
            .GroupBy(m => m.Chapter).ToDictionary(g => g.Key, g => g.First());

    private void Log(AppDbContext ctx, string actor, string action, string detail) =>
        ctx.AuditLogs.Add(new AuditLog { OccurredUtc = time.GetUtcNow().UtcDateTime, ActorUserName = actor, Action = action, Detail = detail });
}
