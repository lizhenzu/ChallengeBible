using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Web.Tenancy;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

public sealed record BookProgress(byte BookId, string Name, string Testament, int Read, int Total)
{
    public bool Done => Read >= Total;
}
/// <summary>회차 기록 한 줄(시안 통독-회차기록). Ended = 완독일 또는 닫은 날(진행 중이면 null). StartKnown = false 는 완독일만 아는 옮겨 온 회차(ADR 0169).</summary>
public sealed record RoundRow(int RoundNo, RoundState State, DateOnly Started, DateOnly? Ended, int Read, bool StartKnown = true)
{
    public double Percent => ReadingSummary.Percent(Read, ReadingSummary.Total);
    /// <summary>완독에 걸린 날(시작일 · 완독일 포함).</summary>
    public int? Days => State == RoundState.Completed && StartKnown && Ended is { } e ? e.DayNumber - Started.DayNumber + 1 : null;
}
public enum RoundState { Reading, Completed, Closed }
public sealed record ResumePoint(byte BookId, short Chapter, short Verse, int VerseCount, int VersesRead, DateTime? ViewedUtc, short LastVerse = 0);
/// <summary>이 회차에서 가장 마지막에 끝낸 장과 그날(부서 시간대). 이어 읽기 카드의 "어제 11장까지 읽었어요".</summary>
public sealed record LastReadPoint(byte BookId, short Chapter, DateOnly Day);
public sealed record ReadingSummary(
    int RoundNo, int CompletedRounds, int ReadChapters, int OtRead, int NtRead,
    int TodayChapters, int Streak, int DaysRead, DateOnly Today,
    ResumePoint Resume, IReadOnlyList<(byte BookId, short Chapter)> Next,
    IReadOnlyList<BookProgress> Books, IReadOnlyDictionary<DateOnly, int> Daily,
    IReadOnlyList<(int Start, int Count)>? ReadRanges = null, LastReadPoint? LastRead = null)
{
    private static readonly Dictionary<byte, int> Offsets = BuildOffsets();
    private static Dictionary<byte, int> BuildOffsets()
    {
        var map = new Dictionary<byte, int>(); var acc = 0;
        foreach (var b in BibleBooks.All().OrderBy(b => b.Id)) { map[b.Id] = acc; acc += b.ChapterCount; }
        return map;
    }

    /// <summary>읽은 장을 성경 순서(0 ~ 1,188)로 펴서 이어진 구간 (시작, 장 수) 목록으로 묶는다. 책 경계도 이어 붙인다. 통독 히트맵 막대용.</summary>
    public static IReadOnlyList<(int Start, int Count)> Ranges(IEnumerable<(byte BookId, short Chapter)> done)
    {
        var idx = done.Where(c => Offsets.ContainsKey(c.BookId)).Select(c => Offsets[c.BookId] + c.Chapter - 1).Distinct().OrderBy(i => i).ToList();
        var list = new List<(int Start, int Count)>();
        foreach (var i in idx)
        {
            if (list.Count > 0 && list[^1].Start + list[^1].Count == i) list[^1] = (list[^1].Start, list[^1].Count + 1);
            else list.Add((i, 1));
        }
        return list;
    }

    public static int Total => ReadingService.TotalChapters;
    public static int OtTotal => ReadingService.OtChapters;
    public static int NtTotal => ReadingService.TotalChapters - ReadingService.OtChapters;
    /// <summary>R-155: 소수 첫째 자리까지 버림(다 읽기 전엔 100% 가 되지 않게). 한 장이라도 읽었으면 0.1% 이상(1장 = 0.08% 가 0.0% 로 보이지 않게).</summary>
    public static double Percent(int read, int total) => total == 0 || read <= 0 ? 0 : Math.Max(0.1, Math.Floor(read * 1000.0 / total) / 10);
}
public sealed record ChapterView(byte BookId, short Chapter, int VerseCount, bool Done, IReadOnlySet<short> VersesRead, int RoundNo);
public sealed record ReadingResult(bool Ok, bool ChapterDone, double Progress, bool RoundCompleted, int? NewRoundNo, string? Error = null);

/// <summary>
/// 도전!!!성경통독(0039 ~ 0042, R-151 ~ R-162). 기록은 계정에 붙고(R-158) 이 요청의 로그인 계정 것만 다룬다(앱 필터 + RLS).
/// 켜기 · 끄기는 멱등(X-17). 점수는 없다(R-157). "오늘"은 접속한 영역의 시간대(R-156).
/// 불변식: 장 완료 ⇔ 그 장의 모든 절이 그 회차에서 읽음. 책 목록에서 장을 바로 완료하면 그 장의 절도 모두 읽음으로 채운다.
/// </summary>
public sealed class ReadingService(IAppDb db, RequestScope scope, TenantContext tenant, TenantClock clock, TimeProvider time, BibleMarkService marks)
{
    public static readonly int TotalChapters = BibleBooks.All().Sum(b => b.ChapterCount);          // 1,189
    public static readonly int OtChapters = BibleBooks.All().Where(b => b.Testament == "OT").Sum(b => b.ChapterCount);   // 929

    private string Me => scope.UserName ?? throw new InvalidOperationException("로그인한 요청에서만 써요.");
    private DateTime Now => time.GetUtcNow().UtcDateTime;
    private DateOnly Local(DateTime utc) => TenantClock.ToTenantDate(new DateTimeOffset(utc, TimeSpan.Zero), tenant.Current.TimeZoneId);

    /// <summary>진행 중 회차. 없으면 1회차(또는 다음 회차)를 연다(R-153).</summary>
    private async Task<ReadingRound> OpenRoundAsync(AppDbContext ctx, CancellationToken ct)
    {
        var open = await ctx.ReadingRounds.SingleOrDefaultAsync(r => r.CompletedAt == null && r.ClosedAt == null, ct);
        if (open is not null) return open;
        var last = await ctx.ReadingRounds.MaxAsync(r => (int?)r.RoundNo, ct) ?? 0;
        var round = new ReadingRound { UserName = Me, RoundNo = last + 1, StartedAt = Now };
        ctx.ReadingRounds.Add(round);
        await ctx.SaveChangesAsync(ct);
        return round;
    }

    private static Task<short> VerseCountAsync(AppDbContext ctx, byte book, short chapter, CancellationToken ct) =>
        ctx.BibleChapters.Where(c => c.BookId == book && c.Chapter == chapter).Select(c => c.VerseCount).SingleOrDefaultAsync(ct);

    private async Task<double> ProgressAsync(AppDbContext ctx, int roundNo, CancellationToken ct) =>
        ReadingSummary.Percent(await ctx.ReadingChapterReads.CountAsync(c => c.RoundNo == roundNo, ct), TotalChapters);

    /// <summary>장 완료(R-151). 그 장의 절도 회차 읽음 · 성경 읽음 표시(R-152)로 채운다. 1,189장이면 회차 완료(R-153).</summary>
    public async Task<ReadingResult> CompleteChapterAsync(byte book, short chapter, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        var count = await VerseCountAsync(ctx, book, chapter, ct);
        if (count == 0) return new(false, false, 0, false, null, "없는 장이에요.");
        var round = await OpenRoundAsync(ctx, ct);
        var have = (await ctx.ReadingVerses.Where(v => v.RoundNo == round.RoundNo && v.BookId == book && v.Chapter == chapter).Select(v => v.Verse).ToListAsync(ct)).ToHashSet();
        var now = Now;
        for (short v = 1; v <= count; v++)
            if (!have.Contains(v)) ctx.ReadingVerses.Add(new ReadingVerse { UserName = Me, RoundNo = round.RoundNo, BookId = book, Chapter = chapter, Verse = v, ReadAt = now });
        var (completed, next) = await MarkChapterDoneAsync(ctx, round, book, chapter, ct);
        await ctx.SaveChangesAsync(ct);
        await marks.ReadRangeAsync(new BibleRef(book, chapter, 1, chapter, count), ct);
        return new(true, true, completed ? 0 : await ProgressAsync(ctx, round.RoundNo, ct), completed, next);
    }

    /// <summary>오늘(부서 시간대) 읽음으로 표시한 절 수 — 본문 읽기 큰 버튼의 "오늘 읽은 절 N"(옛 Bible2, ADR 0072).</summary>
    public async Task<int> TodayVersesAsync(CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        var today = clock.Today(tenant.Current.TimeZoneId);
        var since = Now.AddHours(-36);   // 어느 시간대든 오늘이 이 안에 든다. 나머지는 부서 날짜로 거른다
        var times = await ctx.ReadingVerses.Where(v => v.ReadAt >= since).Select(v => v.ReadAt).ToListAsync(ct);
        return times.Count(t => Local(t) == today);
    }

    /// <summary>장 완료 해제: 그 회차의 장 완료와 절 읽음을 지운다. 성경 읽음 표시(0029)는 그대로(R-152 해제 연동 없음).</summary>
    public async Task<ReadingResult> UndoChapterAsync(byte book, short chapter, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        var round = await OpenRoundAsync(ctx, ct);
        ctx.ReadingChapterReads.RemoveRange(await ctx.ReadingChapterReads.Where(c => c.RoundNo == round.RoundNo && c.BookId == book && c.Chapter == chapter).ToListAsync(ct));
        ctx.ReadingVerses.RemoveRange(await ctx.ReadingVerses.Where(v => v.RoundNo == round.RoundNo && v.BookId == book && v.Chapter == chapter).ToListAsync(ct));
        await ctx.SaveChangesAsync(ct);
        return new(true, false, await ProgressAsync(ctx, round.RoundNo, ct), false, null);
    }

    /// <summary>절 읽음 켜기 · 끄기(R-160). 켜면 성경 읽음 표시에도 남기고(R-152), 장의 절이 다 차면 장 자동 완료(R-162).</summary>
    public async Task<ReadingResult> SetVersesAsync(byte book, short chapter, short from, short to, bool on, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        var count = await VerseCountAsync(ctx, book, chapter, ct);
        if (count == 0 || from < 1 || to < from || to > count) return new(false, false, 0, false, null, "없는 절이에요.");
        var round = await OpenRoundAsync(ctx, ct);
        var rows = await ctx.ReadingVerses.Where(v => v.RoundNo == round.RoundNo && v.BookId == book && v.Chapter == chapter).ToListAsync(ct);
        var have = rows.Select(v => v.Verse).ToHashSet();
        var completed = false; int? next = null;
        if (on)
        {
            var now = Now;
            for (var v = from; v <= to; v++)
                if (!have.Contains(v)) { ctx.ReadingVerses.Add(new ReadingVerse { UserName = Me, RoundNo = round.RoundNo, BookId = book, Chapter = chapter, Verse = v, ReadAt = now }); have.Add(v); }
            if (have.Count >= count) (completed, next) = await MarkChapterDoneAsync(ctx, round, book, chapter, ct);
        }
        else
        {
            ctx.ReadingVerses.RemoveRange(rows.Where(v => v.Verse >= from && v.Verse <= to));
            for (var v = from; v <= to; v++) have.Remove(v);
            // 불변식: 한 절이라도 빠지면 장 완료도 풀린다
            ctx.ReadingChapterReads.RemoveRange(await ctx.ReadingChapterReads.Where(c => c.RoundNo == round.RoundNo && c.BookId == book && c.Chapter == chapter).ToListAsync(ct));
        }
        await ctx.SaveChangesAsync(ct);
        if (on) await marks.ReadRangeAsync(new BibleRef(book, chapter, from, chapter, to), ct);
        var done = on && have.Count >= count;
        return new(true, done, completed ? 0 : await ProgressAsync(ctx, round.RoundNo, ct), completed, next);
    }

    /// <summary>장 완료를 넣는다(이미 있으면 그대로). 1,189장이 되면 회차 완료 + 다음 회차 시작(R-153).</summary>
    private async Task<(bool Completed, int? NextRound)> MarkChapterDoneAsync(AppDbContext ctx, ReadingRound round, byte book, short chapter, CancellationToken ct)
    {
        var exists = await ctx.ReadingChapterReads.AnyAsync(c => c.RoundNo == round.RoundNo && c.BookId == book && c.Chapter == chapter, ct);
        if (exists) return (false, null);
        ctx.ReadingChapterReads.Add(new ReadingChapterRead { UserName = Me, RoundNo = round.RoundNo, BookId = book, Chapter = chapter, ReadAt = Now });
        var done = await ctx.ReadingChapterReads.CountAsync(c => c.RoundNo == round.RoundNo, ct) + 1;
        if (done < TotalChapters) return (false, null);
        round.CompletedAt = Now;
        await ctx.SaveChangesAsync(ct);   // 진행 중 회차는 하나(UX_ReadingRound_Open): 먼저 닫고 새로 연다
        var next = new ReadingRound { UserName = Me, RoundNo = round.RoundNo + 1, StartedAt = Now };
        ctx.ReadingRounds.Add(next);
        return (true, next.RoundNo);
    }

    /// <summary>새 회차 시작(R-154): 진행 중 회차를 닫고(미완료) 다음 회차를 연다. 기록은 남는다.</summary>
    public async Task<int> StartNewRoundAsync(CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        var round = await OpenRoundAsync(ctx, ct);
        round.ClosedAt = Now;
        await ctx.SaveChangesAsync(ct);
        var next = new ReadingRound { UserName = Me, RoundNo = round.RoundNo + 1, StartedAt = Now };
        ctx.ReadingRounds.Add(next);
        await ctx.SaveChangesAsync(ct);
        return next.RoundNo;
    }

    /// <summary>
    /// 회차 기록(R-153 · R-154 · R-155): 새 회차부터. 보기만으로는 회차를 열지 않는다 — 아직 없으면 0장인 1회차를 보여 준다(저장 안 함).
    /// </summary>
    public async Task<IReadOnlyList<RoundRow>> RoundsAsync(CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        var rounds = await ctx.ReadingRounds.AsNoTracking().OrderByDescending(r => r.RoundNo).ToListAsync(ct);
        var counts = await ctx.ReadingChapterReads.GroupBy(c => c.RoundNo).Select(g => new { g.Key, N = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.N, ct);
        var rows = rounds.Select(r => new RoundRow(r.RoundNo,
            r.CompletedAt is not null ? RoundState.Completed : r.ClosedAt is not null ? RoundState.Closed : RoundState.Reading,
            Local(r.StartedAt), r.CompletedAt is { } c ? Local(c) : r.ClosedAt is { } x ? Local(x) : null,
            r.CompletedAt is not null ? TotalChapters : counts.GetValueOrDefault(r.RoundNo),
            StartKnown: r.ImportedFrom is null || r.StartedAt != r.CompletedAt)).ToList();   // 완독 회차는 늘 1,189장(옮겨 온 완독은 장 기록이 없을 수 있다, ADR 0169)
        if (rows.All(r => r.State != RoundState.Reading))
            rows.Insert(0, new RoundRow((rows.Count == 0 ? 0 : rows.Max(r => r.RoundNo)) + 1, RoundState.Reading, clock.Today(tenant.Current.TimeZoneId), null, 0));
        return rows;
    }

    /// <summary>보던 위치(R-161) — 읽음과 무관.</summary>
    public async Task<bool> SavePositionAsync(byte book, short chapter, short verse, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        var count = await VerseCountAsync(ctx, book, chapter, ct);
        if (count == 0 || verse < 1 || verse > count) return false;
        var round = await OpenRoundAsync(ctx, ct);
        var row = await ctx.ReadingChapterProgresses.SingleOrDefaultAsync(p => p.RoundNo == round.RoundNo && p.BookId == book && p.Chapter == chapter, ct);
        if (row is null) ctx.ReadingChapterProgresses.Add(new ReadingChapterProgress { UserName = Me, RoundNo = round.RoundNo, BookId = book, Chapter = chapter, LastViewedVerse = verse, UpdatedAt = Now });
        else { row.LastViewedVerse = verse; row.UpdatedAt = Now; }
        await ctx.SaveChangesAsync(ct);
        return true;
    }

    public async Task<ChapterView?> ChapterAsync(byte book, short chapter, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        var count = await VerseCountAsync(ctx, book, chapter, ct);
        if (count == 0) return null;
        var round = await OpenRoundAsync(ctx, ct);
        var read = (await ctx.ReadingVerses.Where(v => v.RoundNo == round.RoundNo && v.BookId == book && v.Chapter == chapter).Select(v => v.Verse).ToListAsync(ct)).ToHashSet();
        var done = await ctx.ReadingChapterReads.AnyAsync(c => c.RoundNo == round.RoundNo && c.BookId == book && c.Chapter == chapter, ct);
        return new(book, chapter, count, done, read, round.RoundNo);
    }

    /// <summary>현재 회차에서 끝낸 장(책 → 장 번호들). 책 목록 · 장 번호 줄에 쓴다.</summary>
    public async Task<IReadOnlyDictionary<byte, IReadOnlySet<short>>> DoneChaptersAsync(CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        var round = await OpenRoundAsync(ctx, ct);
        var rows = await ctx.ReadingChapterReads.Where(c => c.RoundNo == round.RoundNo).Select(c => new { c.BookId, c.Chapter }).ToListAsync(ct);
        return rows.GroupBy(r => r.BookId).ToDictionary(g => g.Key, g => (IReadOnlySet<short>)g.Select(x => x.Chapter).ToHashSet());
    }

    /// <summary>대시보드 요약(R-155 · R-156 · R-161).</summary>
    /// <summary>통독을 시작했는지(회차가 하나라도 있는지). 부서 홈은 이것으로 먼저 보고 시작한 사람만 요약을 읽는다(요약은 처음이면 1회차를 연다, R-153).</summary>
    public async Task<bool> StartedAsync(CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        return await ctx.ReadingRounds.AnyAsync(ct);
    }

    public async Task<ReadingSummary> SummaryAsync(CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        var round = await OpenRoundAsync(ctx, ct);
        var completedRounds = await ctx.ReadingRounds.CountAsync(r => r.CompletedAt != null, ct);
        var inRound = await ctx.ReadingChapterReads.Where(c => c.RoundNo == round.RoundNo).Select(c => new { c.BookId, c.Chapter, c.ReadAt }).ToListAsync(ct);
        var allDays = (await ctx.ReadingChapterReads.Select(c => c.ReadAt).ToListAsync(ct)).Select(Local).ToList();
        var today = clock.Today(tenant.Current.TimeZoneId);

        var dayCounts = allDays.GroupBy(d => d).ToDictionary(g => g.Key, g => g.Count());
        var streakEnd = dayCounts.ContainsKey(today) ? today : today.AddDays(-1);   // 오늘 아직 안 읽었어도 어제까지 이어졌으면 끊기지 않음
        var streak = 0;
        for (var d = streakEnd; dayCounts.ContainsKey(d); d = d.AddDays(-1)) streak++;
        var from = today.AddDays(-(int)today.DayOfWeek - 49);   // 최근 8주(일요일 시작)
        var daily = dayCounts.Where(kv => kv.Key >= from && kv.Key <= today).ToDictionary(kv => kv.Key, kv => kv.Value);

        var books = BibleBooks.All().Select(b => new BookProgress(b.Id, b.Name, b.Testament, inRound.Count(c => c.BookId == b.Id), b.ChapterCount)).ToList();
        var done = inRound.Select(c => (c.BookId, c.Chapter)).ToHashSet();

        // 이어 읽기(R-161): 이 회차의 읽은 기록이 기준 — 열어 보기만 한 장은 따라가지 않는다
        var lastChapter = inRound.OrderByDescending(c => c.ReadAt).ThenByDescending(c => c.BookId).ThenByDescending(c => c.Chapter).FirstOrDefault();
        var lastVerse = await ctx.ReadingVerses.Where(v => v.RoundNo == round.RoundNo)
            .OrderByDescending(v => v.ReadAt).ThenByDescending(v => v.BookId).ThenByDescending(v => v.Chapter).FirstOrDefaultAsync(ct);
        (byte Book, short Chapter)? readAt = lastVerse is not null && (lastChapter is null || lastVerse.ReadAt > lastChapter.ReadAt)
            ? (lastVerse.BookId, lastVerse.Chapter)
            : lastChapter is null ? null : (lastChapter.BookId, lastChapter.Chapter);

        (byte Book, short Chapter, short Verse, DateTime? At) at;
        LastReadPoint? fullByVerses = null;   // 장 완료 없이 절만 다 읽은 장(말씀 미션 등)
        if (readAt is { } here)
        {
            // 다 읽은 장이면 그다음 아직 안 읽은 장
            // 절만 다 읽은 장(장 완료 행 없음, 말씀 미션 등)도 다 읽은 장으로 본다
            for (var i = 0; i < TotalChapters; i++)
            {
                if (!done.Contains(here))
                {
                    var total = await VerseCountAsync(ctx, here.Book, here.Chapter, ct);
                    var have = await ctx.ReadingVerses.CountAsync(v => v.RoundNo == round.RoundNo && v.BookId == here.Book && v.Chapter == here.Chapter, ct);
                    if (total == 0 || have < total) break;
                    if (lastVerse is not null && lastVerse.BookId == here.Book && lastVerse.Chapter == here.Chapter)
                        fullByVerses = new LastReadPoint(here.Book, here.Chapter, Local(lastVerse.ReadAt));
                }
                here = NextChapter(here.Book, here.Chapter);
            }
            // 절: 마지막으로 읽은 절(가장 뒤)의 다음. 끝 절까지 읽었는데 빠진 절이 있으면 빠진 첫 절
            var have2 = (await ctx.ReadingVerses.Where(v => v.RoundNo == round.RoundNo && v.BookId == here.Book && v.Chapter == here.Chapter).Select(v => v.Verse).ToListAsync(ct)).ToHashSet();
            var verseTotal = await VerseCountAsync(ctx, here.Book, here.Chapter, ct);
            var verse = (short)(have2.Count == 0 ? 1 : have2.Max() + 1);
            if (verse > verseTotal) verse = 1;
            while (have2.Contains(verse) && verse < verseTotal) verse++;
            at = (here.Book, here.Chapter, verse, null);
        }
        else
        {
            // 읽은 기록이 아직 없으면 마지막으로 열어 본 곳, 그것도 없으면 창세기 1장
            var pos = await ctx.ReadingChapterProgresses.Where(p => p.RoundNo == round.RoundNo).OrderByDescending(p => p.UpdatedAt).FirstOrDefaultAsync(ct);
            at = pos is null ? (1, 1, 1, null) : (pos.BookId, pos.Chapter, pos.LastViewedVerse, pos.UpdatedAt);
        }
        var count = await VerseCountAsync(ctx, at.Book, at.Chapter, ct);
        var readNos = await ctx.ReadingVerses.Where(v => v.RoundNo == round.RoundNo && v.BookId == at.Book && v.Chapter == at.Chapter).Select(v => v.Verse).ToListAsync(ct);
        var resume = new ResumePoint(at.Book, at.Chapter, at.Verse, count, readNos.Count, at.At, readNos.Count == 0 ? (short)0 : readNos.Max());

        // 다음에 읽을 곳: 읽는 중인 책마다 아직 안 읽은 첫 장(최근에 읽은 책 순)
        var next = inRound.GroupBy(c => c.BookId).OrderByDescending(g => g.Max(c => c.ReadAt))
            .Select(g => (Book: g.Key, Chapter: FirstUnread(g.Key, done)))
            .Where(x => x.Chapter > 0).Take(6).Select(x => (x.Book, x.Chapter)).ToList();
        if (next.Count == 0) next.Add((1, 1));

        var last = fullByVerses ?? (lastChapter is null ? null : new LastReadPoint(lastChapter.BookId, lastChapter.Chapter, Local(lastChapter.ReadAt)));
        return new(round.RoundNo, completedRounds, inRound.Count, inRound.Count(c => c.BookId <= 39), inRound.Count(c => c.BookId >= 40),
            dayCounts.GetValueOrDefault(today), streak, dayCounts.Count, today, resume, next, books, daily,
            ReadingSummary.Ranges(inRound.Select(c => (c.BookId, c.Chapter))), last);
    }

    private static short FirstUnread(byte book, IReadOnlySet<(byte, short)> done)
    {
        var max = BibleBooks.All().First(b => b.Id == book).ChapterCount;
        for (short c = 1; c <= max; c++) if (!done.Contains((book, c))) return c;
        return 0;
    }

    /// <summary>다음 장(책 끝이면 다음 책 1장, 요한계시록 끝이면 창세기 1장).</summary>
    public static (byte Book, short Chapter) NextChapter(byte book, short chapter)
    {
        var max = BibleBooks.All().First(b => b.Id == book).ChapterCount;
        if (chapter < max) return (book, (short)(chapter + 1));
        return book < 66 ? ((byte)(book + 1), (short)1) : ((byte)1, (short)1);
    }

    public static (byte Book, short Chapter)? PrevChapter(byte book, short chapter)
    {
        if (chapter > 1) return (book, (short)(chapter - 1));
        if (book == 1) return null;
        var prev = BibleBooks.All().First(b => b.Id == book - 1);
        return (prev.Id, prev.ChapterCount);
    }
}
