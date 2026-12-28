using System.Data;
using ChallengeBible.Infrastructure.Data;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace ChallengeBible.Web.Services;

/// <summary>같은 시각에 읽은 절 묶음 하나. V = 절 구간("1-31" · "1-3,7"), At = 읽은 때(UTC).</summary>
public sealed record ReadingImportVerses(byte B, short C, string? V, DateTime At);
/// <summary>보던 위치(이어 읽기, R-161) 한 줄.</summary>
public sealed record ReadingImportPosition(byte B, short C, short V, DateTime At);
/// <summary>회차 하나. 완독이면 CompletedAt, 중간에 닫았으면 ClosedAt, 읽는 중이면 둘 다 null. 완독 회차는 읽은 절이 없을 수 있다(예전에 몇 독인지만 적어 둔 것).</summary>
public sealed record ReadingImportRound(int No, DateTime StartedAt, DateTime? CompletedAt, DateTime? ClosedAt,
    List<ReadingImportVerses>? Verses, List<ReadingImportPosition>? Positions);
public sealed record ReadingImportPerson(string? UserName, List<ReadingImportRound>? Rounds);
public sealed record ReadingImportRequest(List<ReadingImportPerson?>? People);

/// <summary>넣은 결과: 완독 횟수 · 지금 회차 · 지금 회차에서 끝낸 장 · 읽은 절. 유년부 화면이 자기 값과 견주어 본다.</summary>
public sealed record ReadingImportDone(string UserName, int Completed, int RoundNo, int Chapters, int Verses);
public sealed record ReadingImportResult(IReadOnlyList<ReadingImportDone> Done, IReadOnlyList<ImportSkip> Skipped);

/// <summary>
/// 유년부 사이트의 [통독 실적 반영]이 통독 기록을 몇 명씩 보낸다(ADR 0169, R-404). 챌린지 통독 기록과 **합친다**(2026-12-28 사용자) — 아무 기록도 지우지 않고, 몇 번을 보내도 같은 결과.
/// - 아이디가 같은 계정이면 옮겨 온 계정이든 직접 가입한 계정이든 합친다. 없는 계정은 건너뛴다.
/// - 장 완료는 보내지 않고 여기서 절로 계산한다(불변식: 장 완료 = 그 장의 모든 절). 1,189장이 다 찬 회차는 완독으로 닫고 다음 회차를 연다(R-153).
/// - 옮겨 온 완독 회차 · 합쳐서 완독이 된 회차에는 ReadingRound.ImportedFrom 을 남긴다 — 완독 선물이 생기지 않는다.
/// - 북마크는 건드리지 않는다. 사람마다 따로 저장해서 한 사람이 실패해도 나머지는 들어간다.
/// </summary>
public sealed class YuyunbuReadingImportService(ISystemDb systemDb, TimeProvider time, ILogger<YuyunbuReadingImportService> log)
{
    public const string AuditAction = "YuyunbuReadingImport";
    public const int MaxBatch = 20;
    public const int MaxRounds = 100;

    public static FieldErrors Check(ReadingImportRequest r)
    {
        var e = new FieldErrors();
        if (r.People is null || r.People.Count == 0) e["people"] = "보낼 사람이 없어요.";
        else if (r.People.Count > MaxBatch) e["people"] = $"한 번에 {MaxBatch}명까지예요.";
        return e;
    }

    /// <summary>한 사람을 건너뛸 까닭(값이 틀림), 괜찮으면 null.</summary>
    public static string? Invalid(ReadingImportPerson p)
    {
        if (string.IsNullOrWhiteSpace(p.UserName)) return "아이디가 비었어요.";
        if (p.Rounds is null || p.Rounds.Count == 0) return "통독 기록이 없어요.";
        if (p.Rounds.Count > MaxRounds || p.Rounds.Any(r => r is null || r.No < 1)) return "회차가 틀렸어요.";
        if (p.Rounds.Select(r => r.No).Distinct().Count() != p.Rounds.Count) return "같은 회차가 두 번 있어요.";
        if (p.Rounds.Any(r => r.CompletedAt is not null && r.ClosedAt is not null)) return "완독과 닫음이 함께 있는 회차가 있어요.";
        if (p.Rounds.Count(r => r.CompletedAt is null && r.ClosedAt is null) > 1) return "읽는 중인 회차가 둘 이상이에요.";
        return null;
    }

    /// <summary>"1-3,7" → 1, 2, 3, 7. 틀린 조각과 그 장에 없는 절은 버린다.</summary>
    public static IEnumerable<short> Expand(string? ranges, short verseCount)
    {
        foreach (var part in (ranges ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            var ends = part.Split('-');
            if (ends.Length > 2 || !short.TryParse(ends[0], out var from) || !short.TryParse(ends[^1], out var to)) continue;
            for (var v = Math.Max(from, (short)1); v <= Math.Min(to, verseCount); v++) yield return v;
        }
    }

    /// <summary>UTC, DB 칸(datetime2(3))과 같은 밀리초까지 — 다시 보낼 때 저장된 값과 그대로 견줄 수 있게.</summary>
    private static DateTime Utc(DateTime d)
    {
        var u = d.Kind == DateTimeKind.Local ? d.ToUniversalTime() : DateTime.SpecifyKind(d, DateTimeKind.Utc);
        return u.AddTicks(-(u.Ticks % TimeSpan.TicksPerMillisecond));
    }
    private static DateTime? UtcOrNull(DateTime? d) => d is { } x ? Utc(x) : null;

    /// <summary>보낸 사람들의 통독 기록을 합친다. 플랫폼 관리자가 아니면 UnauthorizedAccessException.</summary>
    public async Task<ReadingImportResult> ImportAsync(string actor, IReadOnlyList<ReadingImportPerson?> people, CancellationToken ct = default)
    {
        Dictionary<(byte, short), short> counts;
        await using (var ctx = systemDb.Create(actor))
        {
            if (!await AccountService.IsActivePlatformAdminAsync(ctx, actor, ct)) throw new UnauthorizedAccessException();
            counts = await ctx.BibleChapters.AsNoTracking().ToDictionaryAsync(c => (c.BookId, c.Chapter), c => c.VerseCount, ct);
        }
        if (counts.Count == 0) throw new InvalidOperationException("성경 장 목록(BibleChapter)이 비어 있어요.");

        var done = new List<ReadingImportDone>();
        var skipped = new List<ImportSkip>();
        foreach (var p in people)
        {
            var name = (p?.UserName ?? "").Trim();
            if (p is null || Invalid(p) is not null) { skipped.Add(new(name, p is null ? "빈 줄" : Invalid(p)!)); continue; }
            try
            {
                await using var ctx = systemDb.Create(actor);
                var (row, why) = await MergeAsync(ctx, name, p.Rounds!, counts, ct);
                if (row is not null) done.Add(row); else skipped.Add(new(name, why!));
            }
            catch (Exception e) when (e is DbUpdateException or SqlException || e is InvalidOperationException { InnerException: DbUpdateException or SqlException })   // 교착은 EF 가 InvalidOperationException 으로 감싼다
            {
                log.LogError(e, "통독 실적을 넣지 못했어요.");
                skipped.Add(new(name, "저장하지 못했어요. 다시 보내 주세요."));
            }
        }

        await using (var ctx = systemDb.Create(actor))
        {
            ctx.AuditLogs.Add(new AuditLog
            {
                OccurredUtc = time.GetUtcNow().UtcDateTime, ActorUserName = actor, Action = AuditAction,
                Detail = $"people={done.Count};completed={done.Sum(d => d.Completed)};verses={done.Sum(d => d.Verses)};skip={skipped.Count}",
            });
            await ctx.SaveChangesAsync(ct);
        }
        return new(done, skipped);
    }

    /// <summary>끝난 회차(완독 · 닫음)나 읽는 중인 회차 하나의 기록. 두 사이트의 기록을 같은 모양으로 만들어 합친다.</summary>
    private sealed class Log
    {
        public required ReadingRound Round;
        public DateTime Last;   // 여기에 들어온 기록 중 가장 늦은 때(합치기 전 값) — 합쳐서 완독이 될 때의 완독일
        public readonly Dictionary<(byte B, short C, short V), DateTime> Verses = [];
        public readonly Dictionary<(byte B, short C), ReadingChapterProgress> Positions = [];
        public readonly Dictionary<(byte B, short C), DateTime> Chapters = [];   // 절 기록 없이 장만 남아 있는 것
        public DateTime? End => Round.CompletedAt ?? Round.ClosedAt;

        public void Verse((byte, short, short) key, DateTime at)
        {
            if (!Verses.TryGetValue(key, out var had) || at < had) Verses[key] = at;   // 양쪽에서 읽었으면 먼저 읽은 때
            if (at > Last) Last = at;
        }
        public void Position(ReadingChapterProgress p)
        {
            if (!Positions.TryGetValue((p.BookId, p.Chapter), out var had) || p.UpdatedAt > had.UpdatedAt) Positions[(p.BookId, p.Chapter)] = p;
        }
        public void Chapter((byte, short) key, DateTime at)
        {
            if (!Chapters.TryGetValue(key, out var had) || at < had) Chapters[key] = at;
            if (at > Last) Last = at;
        }
        public void TakeAll(Log from) => from.MoveTo(_ => this);
        /// <summary>기록 하나하나를 그 기록의 때에 맞는 회차로 옮긴다.</summary>
        public void MoveTo(Func<DateTime, Log> to)
        {
            foreach (var (k, at) in Verses) to(at).Verse(k, at);
            // 보던 곳은 그 장을 읽은 절과 함께 간다 — 절을 읽은 뒤에 적혀 완독 시각보다 늦을 수 있다
            var read = Verses.GroupBy(v => (v.Key.B, v.Key.C)).ToDictionary(g => g.Key, g => g.Max(v => v.Value));
            foreach (var (k, p) in Positions) to(read.TryGetValue(k, out var at) ? at : p.UpdatedAt).Position(p);
            foreach (var (k, at) in Chapters) to(at).Chapter(k, at);
        }
    }

    private static List<Log> FromSource(string name, List<ReadingImportRound> source, Dictionary<(byte, short), short> counts)
    {
        var logs = new List<Log>();
        foreach (var r in source.OrderBy(r => r.No))
        {
            var log = new Log { Round = new ReadingRound { UserName = name, RoundNo = r.No, StartedAt = Utc(r.StartedAt), CompletedAt = UtcOrNull(r.CompletedAt), ClosedAt = UtcOrNull(r.ClosedAt) } };
            foreach (var g in r.Verses ?? [])
                if (counts.TryGetValue((g.B, g.C), out var count))
                    foreach (var v in Expand(g.V, count)) log.Verse((g.B, g.C, v), Utc(g.At));
            foreach (var p in r.Positions ?? [])
                if (p.V >= 1 && counts.TryGetValue((p.B, p.C), out var n) && p.V <= n)
                    log.Position(new ReadingChapterProgress { UserName = name, BookId = p.B, Chapter = p.C, LastViewedVerse = p.V, UpdatedAt = Utc(p.At) });
            // 다 읽었지만 유년부에서 아직 「완독 처리」를 누르지 않은 회차: 챌린지는 1,189장이면 늘 완독이다(R-153)
            if (log.End is null && FullChapters(log, counts).Count >= ReadingService.TotalChapters) log.Round.CompletedAt = log.Last;
            logs.Add(log);
        }
        return logs;
    }

    private static async Task<List<Log>> FromChallengeAsync(AppDbContext ctx, string name, Dictionary<(byte, short), short> counts, CancellationToken ct)
    {
        var logs = (await ctx.ReadingRounds.AsNoTracking().Where(x => x.UserName == name).OrderBy(x => x.RoundNo).ToListAsync(ct)).Select(r => new Log { Round = r }).ToList();
        var byNo = logs.ToDictionary(l => l.Round.RoundNo);
        foreach (var v in await ctx.ReadingVerses.AsNoTracking().Where(x => x.UserName == name).ToListAsync(ct)) byNo[v.RoundNo].Verse((v.BookId, v.Chapter, v.Verse), v.ReadAt);
        foreach (var p in await ctx.ReadingChapterProgresses.AsNoTracking().Where(x => x.UserName == name).ToListAsync(ct)) byNo[p.RoundNo].Position(p);
        var chapters = await ctx.ReadingChapterReads.AsNoTracking().Where(x => x.UserName == name).ToListAsync(ct);
        foreach (var g in chapters.GroupBy(c => c.RoundNo))
        {
            var log = byNo[g.Key];
            var read = log.Verses.Keys.GroupBy(k => (k.B, k.C)).ToDictionary(x => x.Key, x => x.Count());
            foreach (var c in g)
                if (!counts.TryGetValue((c.BookId, c.Chapter), out var n) || read.GetValueOrDefault((c.BookId, c.Chapter)) < n) log.Chapter((c.BookId, c.Chapter), c.ReadAt);
        }
        return logs;
    }

    /// <summary>
    /// 두 사이트의 회차를 합친다. 아무 기록도 버리지 않는다.
    /// 1. 완독은 몇 번째 완독인지로 짝짓는다 — 완독 횟수는 더하지 않고 큰 쪽. 닫은 회차는 닫은 때가 같으면 같은 회차다.
    /// 2. 읽는 중인 기록은 지금 회차로 모은다. 다만 다른 쪽에만 있는 끝난 회차가 그 기록보다 뒤에 끝났으면 그 회차에 이미 들어간 것이다
    ///    (전에 합친 뒤 한쪽에서 완독했을 때 옛 기록이 새 회차에 또 들어가지 않게 — 몇 번 보내도 같은 까닭).
    /// 3. 합쳐서 1,189장이 차면 완독으로 닫고 다음 회차를 연다(R-153).
    /// </summary>
    private static List<Log> Merge(string name, List<Log> kids, List<Log> mine, Dictionary<(byte, short), short> counts)
    {
        var ended = mine.Where(l => l.End is not null).ToList();
        var mineDone = ended.Where(l => l.Round.CompletedAt is not null).ToList();
        var kidsDone = kids.Where(l => l.Round.CompletedAt is not null).ToList();
        var matched = new HashSet<Log>();
        var onlyKids = new List<Log>();
        foreach (var k in kids.Where(l => l.End is not null))
        {
            var rank = kidsDone.IndexOf(k);
            var pair = rank >= 0 ? mineDone.ElementAtOrDefault(rank)
                : ended.FirstOrDefault(m => m.Round.ClosedAt == k.Round.ClosedAt && m.Round.ClosedAt is not null && !matched.Contains(m));
            if (pair is not null) { matched.Add(pair); pair.TakeAll(k); }
            else onlyKids.Add(k);
        }
        var onlyMine = ended.Where(m => !matched.Contains(m)).ToList();

        var used = ended.Select(l => l.Round.RoundNo).ToHashSet();
        foreach (var k in onlyKids)
        {
            var no = k.Round.RoundNo;
            if (used.Contains(no)) for (no = 1; used.Contains(no); no++) { }
            used.Add(k.Round.RoundNo = no);
            if (k.Round.CompletedAt is not null) k.Round.ImportedFrom = YuyunbuImportService.Source;
        }
        var kidsOpen = kids.SingleOrDefault(l => l.End is null);
        var mineOpen = mine.SingleOrDefault(l => l.End is null);
        var all = ended.Concat(onlyKids).OrderBy(l => l.Round.RoundNo).ToList();
        var lastEnd = all.Count == 0 ? (DateTime?)null : all.Max(l => l.End);
        var kidsAhead = kidsDone.Count.CompareTo(mineDone.Count);
        var started = kidsOpen is null ? mineOpen?.Round.StartedAt ?? lastEnd!.Value
            : mineOpen is null || kidsAhead > 0 ? kidsOpen.Round.StartedAt
            : kidsAhead < 0 || mineOpen.Round.StartedAt < kidsOpen.Round.StartedAt ? mineOpen.Round.StartedAt : kidsOpen.Round.StartedAt;
        if (started < lastEnd) started = lastEnd.Value;   // 지금 회차는 마지막으로 끝난 회차보다 먼저 시작할 수 없다
        var now = new Log
        {
            Round = new ReadingRound
            {
                UserName = name, StartedAt = started,
                RoundNo = Math.Max(used.DefaultIfEmpty(0).Max() + 1, Math.Max(kidsOpen?.Round.RoundNo ?? 0, mineOpen?.Round.RoundNo ?? 0)),
            },
        };
        Func<DateTime, Log> Into(List<Log> others) => at => others.Where(o => o.End >= at).MinBy(o => o.End) ?? now;
        kidsOpen?.MoveTo(Into(onlyMine));
        mineOpen?.MoveTo(Into(onlyKids));
        all.Add(now);

        if (FullChapters(now, counts).Count >= ReadingService.TotalChapters)
        {
            // 한쪽에서 열어 보기만 한 때까지 넣어 끝낸다 — 다시 보낼 때 그 보던 곳이 새 회차로 가지 않게
            var end = now.Positions.Values.Select(p => p.UpdatedAt).Append(now.Last).Max();
            now.Round.CompletedAt = end;
            now.Round.ImportedFrom = YuyunbuImportService.Source;
            all.Add(new Log { Round = new ReadingRound { UserName = name, RoundNo = now.Round.RoundNo + 1, StartedAt = end } });
        }
        return all;
    }

    /// <summary>다 읽은 장(그 장의 모든 절)과 다 읽은 때. 절 기록 없이 장만 남아 있던 것도 센다.</summary>
    private static Dictionary<(byte B, short C), DateTime> FullChapters(Log log, Dictionary<(byte, short), short> counts)
    {
        var full = new Dictionary<(byte B, short C), DateTime>(log.Chapters);
        foreach (var g in log.Verses.GroupBy(v => (v.Key.B, v.Key.C)))
            if (counts.TryGetValue(g.Key, out var n) && g.Count() >= n) full[g.Key] = g.Max(v => v.Value);
        return full;
    }

    private static async Task<(ReadingImportDone? Row, string? Why)> MergeAsync(AppDbContext ctx, string sent, List<ReadingImportRound> source,
        Dictionary<(byte, short), short> counts, CancellationToken ct)
    {
        var normalized = AppUser.Normalize(sent);
        var name = await ctx.Users.AsNoTracking().Where(u => u.NormalizedUserName == normalized).Select(u => u.UserName).SingleOrDefaultAsync(ct);
        if (name is null) return (null, "챌린지에 계정이 없어요. 먼저 계정을 이관해 주세요.");
        var kids = FromSource(name, source, counts);

        // 읽고 합치고 넣는 동안 그 사람이 챌린지에서 읽어도 그 기록이 사라지지 않게 읽기부터 잠근다
        await using var tx = ctx.Database.IsRelational() ? await ctx.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct) : null;
        var logs = Merge(name, kids, await FromChallengeAsync(ctx, name, counts, ct), counts);
        await DeleteAsync(ctx, ctx.ReadingVerses.Where(x => x.UserName == name), ct);
        await DeleteAsync(ctx, ctx.ReadingChapterReads.Where(x => x.UserName == name), ct);
        await DeleteAsync(ctx, ctx.ReadingChapterProgresses.Where(x => x.UserName == name), ct);
        await DeleteAsync(ctx, ctx.ReadingRounds.Where(x => x.UserName == name), ct);
        ctx.ReadingRounds.AddRange(logs.Select(l => l.Round));
        await ctx.SaveChangesAsync(ct);
        var verses = new List<ReadingVerse>();
        var chaptersNow = 0;
        foreach (var l in logs)
        {
            var no = l.Round.RoundNo;
            var full = FullChapters(l, counts);
            if (l.Round.IsOpen) chaptersNow = full.Count;
            ctx.ReadingChapterReads.AddRange(full.Select(c => new ReadingChapterRead { UserName = name, RoundNo = no, BookId = c.Key.B, Chapter = c.Key.C, ReadAt = c.Value }));
            ctx.ReadingChapterProgresses.AddRange(l.Positions.Values.Select(p => new ReadingChapterProgress { UserName = name, RoundNo = no, BookId = p.BookId, Chapter = p.Chapter, LastViewedVerse = p.LastViewedVerse, UpdatedAt = p.UpdatedAt }));
            verses.AddRange(l.Verses.Select(v => new ReadingVerse { UserName = name, RoundNo = no, BookId = v.Key.B, Chapter = v.Key.C, Verse = v.Key.V, ReadAt = v.Value }));
        }
        await ctx.SaveChangesAsync(ct);
        if (tx is null) { ctx.ReadingVerses.AddRange(verses); await ctx.SaveChangesAsync(ct); }
        else { await BulkAsync(ctx, tx, verses, ct); await tx.CommitAsync(ct); }
        return (new(name, logs.Count(l => l.Round.CompletedAt is not null), logs.Single(l => l.Round.IsOpen).Round.RoundNo, chaptersNow, verses.Count), null);
    }

    /// <summary>한 회차가 최대 31,000절이라 한 줄씩 넣지 않고 묶어서 넣는다. 연결은 그대로 써서 RLS 문맥 · 트랜잭션 안에서 돈다.</summary>
    private static async Task BulkAsync(AppDbContext ctx, IDbContextTransaction tx, List<ReadingVerse> rows, CancellationToken ct)
    {
        if (rows.Count == 0) return;
        using var table = new DataTable();
        table.Columns.Add("UserName", typeof(string)); table.Columns.Add("RoundNo", typeof(int)); table.Columns.Add("BookId", typeof(byte));
        table.Columns.Add("Chapter", typeof(short)); table.Columns.Add("Verse", typeof(short)); table.Columns.Add("ReadAt", typeof(DateTime));
        foreach (var r in rows) table.Rows.Add(r.UserName, r.RoundNo, r.BookId, r.Chapter, r.Verse, r.ReadAt);
        using var bulk = new SqlBulkCopy((SqlConnection)ctx.Database.GetDbConnection(), SqlBulkCopyOptions.CheckConstraints, (SqlTransaction)tx.GetDbTransaction())
        { DestinationTableName = "dbo.DM2_ReadingVerse", BatchSize = 5000, BulkCopyTimeout = 120 };
        foreach (DataColumn c in table.Columns) bulk.ColumnMappings.Add(c.ColumnName, c.ColumnName);
        await bulk.WriteToServerAsync(table, ct);
    }

    private static async Task DeleteAsync<T>(AppDbContext ctx, IQueryable<T> q, CancellationToken ct) where T : class
    {
        if (ctx.Database.IsRelational()) await q.ExecuteDeleteAsync(ct);
        else { ctx.Set<T>().RemoveRange(await q.ToListAsync(ct)); await ctx.SaveChangesAsync(ct); }
    }
}
