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
/// 유년부 사이트의 [통독 실적 반영]이 통독 기록을 몇 명씩 보낸다(ADR 0169, R-404). 보낸 사람의 챌린지 통독 기록을 **유년부 것으로 바꿔 넣는다** — 몇 번을 보내도 같은 결과.
/// - 유년부에서 옮겨 온 계정(UserSetting.ImportedFrom)만. 처음부터 있던 관리자 · 직접 가입한 회원은 건드리지 않고 건너뛴다.
/// - 장 완료는 보내지 않고 여기서 절로 계산한다(불변식: 장 완료 = 그 장의 모든 절). 1,189장이 다 찬 회차는 완독으로 닫고 다음 회차를 연다(R-153).
/// - 옮겨 온 완독 회차에는 ReadingRound.ImportedFrom 을 남긴다 — 완독 선물이 생기지 않는다.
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

    private static DateTime Utc(DateTime d) => d.Kind == DateTimeKind.Local ? d.ToUniversalTime() : DateTime.SpecifyKind(d, DateTimeKind.Utc);

    /// <summary>보낸 사람들의 통독 기록을 바꿔 넣는다. 플랫폼 관리자가 아니면 UnauthorizedAccessException.</summary>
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
                var (row, why) = await ReplaceAsync(ctx, name, p.Rounds!, counts, ct);
                if (row is not null) done.Add(row); else skipped.Add(new(name, why!));
            }
            catch (Exception e) when (e is DbUpdateException or SqlException)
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

    private static async Task<(ReadingImportDone? Row, string? Why)> ReplaceAsync(AppDbContext ctx, string sent, List<ReadingImportRound> source,
        Dictionary<(byte, short), short> counts, CancellationToken ct)
    {
        var normalized = AppUser.Normalize(sent);
        var name = await ctx.Users.AsNoTracking().Where(u => u.NormalizedUserName == normalized).Select(u => u.UserName).SingleOrDefaultAsync(ct);
        if (name is null) return (null, "챌린지에 계정이 없어요. 먼저 계정을 이관해 주세요.");
        if (!await ctx.UserSettings.AnyAsync(s => s.UserName == name && s.ImportedFrom != null, ct))
            return (null, "유년부에서 옮겨 온 계정이 아니라 바꾸지 않았어요.");

        var rounds = new List<ReadingRound>();
        var verses = new List<ReadingVerse>();
        var chapters = new List<ReadingChapterRead>();
        var positions = new List<ReadingChapterProgress>();
        foreach (var r in source.OrderBy(r => r.No))
        {
            var round = new ReadingRound
            {
                UserName = name, RoundNo = r.No, StartedAt = Utc(r.StartedAt),
                CompletedAt = r.CompletedAt is { } c ? Utc(c) : null, ClosedAt = r.ClosedAt is { } x ? Utc(x) : null,
            };
            rounds.Add(round);
            var full = 0; DateTime last = default;
            foreach (var g in (r.Verses ?? []).Where(v => counts.ContainsKey((v.B, v.C))).GroupBy(v => (v.B, v.C)))
            {
                var count = counts[g.Key];
                var read = new Dictionary<short, DateTime>();   // 같은 절이 두 번 오면 먼저 읽은 때
                foreach (var part in g)
                    foreach (var v in Expand(part.V, count))
                        if (!read.TryGetValue(v, out var at) || Utc(part.At) < at) read[v] = Utc(part.At);
                verses.AddRange(read.Select(v => new ReadingVerse { UserName = name, RoundNo = r.No, BookId = g.Key.B, Chapter = g.Key.C, Verse = v.Key, ReadAt = v.Value }));
                if (read.Count < count) continue;
                var at2 = read.Values.Max();
                chapters.Add(new ReadingChapterRead { UserName = name, RoundNo = r.No, BookId = g.Key.B, Chapter = g.Key.C, ReadAt = at2 });
                full++;
                if (at2 > last) last = at2;
            }
            positions.AddRange((r.Positions ?? []).Where(p => p.V >= 1 && counts.TryGetValue((p.B, p.C), out var n) && p.V <= n).GroupBy(p => (p.B, p.C)).Select(g => g.MaxBy(p => p.At)!)
                .Select(p => new ReadingChapterProgress { UserName = name, RoundNo = r.No, BookId = p.B, Chapter = p.C, LastViewedVerse = p.V, UpdatedAt = Utc(p.At) }));
            // 다 읽었지만 유년부에서 아직 「완독 처리」를 누르지 않은 회차: 챌린지는 1,189장이면 늘 완독이다(R-153)
            if (round.IsOpen && full >= ReadingService.TotalChapters) round.CompletedAt = last;
            if (round.CompletedAt is not null) round.ImportedFrom = YuyunbuImportService.Source;
        }
        if (rounds[^1].CompletedAt is { } end && !rounds.Any(r => r.IsOpen))
            rounds.Add(new ReadingRound { UserName = name, RoundNo = rounds[^1].RoundNo + 1, StartedAt = end });

        await using var tx = ctx.Database.IsRelational() ? await ctx.Database.BeginTransactionAsync(ct) : null;
        await DeleteAsync(ctx, ctx.ReadingVerses.Where(x => x.UserName == name), ct);
        await DeleteAsync(ctx, ctx.ReadingChapterReads.Where(x => x.UserName == name), ct);
        await DeleteAsync(ctx, ctx.ReadingChapterProgresses.Where(x => x.UserName == name), ct);
        await DeleteAsync(ctx, ctx.ReadingRounds.Where(x => x.UserName == name), ct);
        ctx.ReadingRounds.AddRange(rounds);
        await ctx.SaveChangesAsync(ct);
        ctx.ReadingChapterReads.AddRange(chapters);
        ctx.ReadingChapterProgresses.AddRange(positions);
        await ctx.SaveChangesAsync(ct);
        if (tx is null) { ctx.ReadingVerses.AddRange(verses); await ctx.SaveChangesAsync(ct); }
        else { await BulkAsync(ctx, tx, verses, ct); await tx.CommitAsync(ct); }

        var now = rounds.SingleOrDefault(r => r.IsOpen) ?? rounds[^1];
        return (new(name, rounds.Count(r => r.CompletedAt is not null), now.RoundNo, chapters.Count(c => c.RoundNo == now.RoundNo), verses.Count), null);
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
