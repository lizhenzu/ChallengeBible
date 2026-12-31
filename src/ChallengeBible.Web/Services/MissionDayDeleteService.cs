using ChallengeBible.Domain.Rules;
using ChallengeBible.Domain.Seasons;
using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

/// <summary>그날 기록 한 줄. Key = "부서번호.항목코드". 퀴즈는 정답 줄과 답한 기록을 한 줄로 묶는다.</summary>
public sealed record MissionDayLine(string Key, int TenantId, string Tenant, string Code, string Mission, string Note, int Points);

/// <summary>지우기 전 확인할 것. Before · After = 그해 시즌 점수, GiftShort = 지우면 이미 선물에 쓴 점수보다 적게 남는가.</summary>
public sealed record MissionDayPreview(IReadOnlyList<MissionDayLine> Lines, int Points, int Before, int After, bool GiftShort);

public sealed record MissionDayPerson(string Id, string Name, DateOnly Date, IReadOnlyList<MissionDayLine> Lines);

/// <summary>
/// 성경미션 하루 기록 삭제(R-421, ADR 0186). 플랫폼 관리자만. 한 사람의 하루에서 고른 항목만 지운다.
/// 점수 · 순위 · 연속 일수 · 가족팀 점수는 수행 줄을 더해 계산하므로 저절로 바뀐다. 선물과 시상 기록은 건드리지 않는다.
/// </summary>
public sealed class MissionDayDeleteService(ISystemDb systemDb, RuleService rules, TimeProvider time)
{
    public const string LogAction = "MissionDayDeleted";

    private async Task<AppDbContext> OpenAsync(string actor, CancellationToken ct)
    {
        var ctx = systemDb.Create(actor);
        if (await AccountService.IsActivePlatformAdminAsync(ctx, actor, ct)) return ctx;
        await ctx.DisposeAsync();
        throw new UnauthorizedAccessException("플랫폼 관리자만 할 수 있어요.");
    }

    public static string MissionName(MissionItem item) => item.Mission() switch
    {
        Mission.Word => "말씀",
        Mission.Prayer => "기도",
        Mission.Quiz => "퀴즈",
        _ => "암송",
    };

    private async Task<List<MissionDayLine>> LinesAsync(AppDbContext ctx, string userName, DateOnly date, CancellationToken ct)
    {
        var r = await rules.ForDateAsync(date, ct);
        var acts = await ctx.MissionActivities.IgnoreQueryFilters().AsNoTracking().Where(a => a.UserName == userName && a.MissionDate == date)
            .Select(a => new { a.TenantId, a.MissionItem, a.Points }).ToListAsync(ct);
        var tries = await ctx.QuizAttempts.IgnoreQueryFilters().AsNoTracking().Where(q => q.UserName == userName && q.MissionDate == date)
            .Select(q => new { q.TenantId, q.IsCorrect }).ToListAsync(ct);
        var ids = acts.Select(a => a.TenantId).Concat(tries.Select(t => t.TenantId)).Distinct().ToList();
        var names = await ctx.Tenants.AsNoTracking().Where(t => ids.Contains(t.Id)).ToDictionaryAsync(t => t.Id, t => t.Name, ct);

        var lines = new List<(MissionItem Item, MissionDayLine Line)>();
        foreach (var a in acts)
        {
            if (!MissionItemCodes.TryParse(a.MissionItem, out var item) || item == MissionItem.QuizCorrect) continue;
            lines.Add((item, new($"{a.TenantId}.{a.MissionItem}", a.TenantId, names.GetValueOrDefault(a.TenantId, ""), a.MissionItem, MissionName(item),
                item == MissionItem.Recite ? "이번 주 암송" : r.Item(item).DisplayName, a.Points)));
        }
        var quiz = MissionItem.QuizCorrect.Code();
        foreach (var t in ids)
        {
            var right = acts.Where(a => a.TenantId == t && a.MissionItem == quiz).ToList();
            var mine = tries.Where(x => x.TenantId == t).ToList();
            if (right.Count == 0 && mine.Count == 0) continue;
            var wrong = mine.Count(x => !x.IsCorrect);
            var ok = right.Count > 0 || mine.Any(x => x.IsCorrect);
            lines.Add((MissionItem.QuizCorrect, new($"{t}.{quiz}", t, names.GetValueOrDefault(t, ""), quiz, "퀴즈",
                ok ? wrong > 0 ? $"정답, 오답 {wrong}번 포함" : "정답" : $"오답 {wrong}번", right.Sum(a => a.Points))));
        }
        return lines.OrderBy(l => l.Line.TenantId).ThenBy(l => l.Item).Select(l => l.Line).ToList();
    }

    /// <summary>그 사람이 그날 한 미션. 없는 계정이면 null.</summary>
    public async Task<MissionDayPerson?> DayAsync(string actor, string id, DateOnly date, CancellationToken ct = default)
    {
        await using var ctx = await OpenAsync(actor, ct);
        var a = await ctx.Users.AsNoTracking().SingleOrDefaultAsync(x => x.UserName == id, ct);
        return a is null ? null : new(a.UserName!, a.DisplayName, date, await LinesAsync(ctx, a.UserName!, date, ct));
    }

    /// <summary>고른 항목을 지우면 어떻게 되는지. 지금 있는 기록 가운데 고른 것만 센다.</summary>
    public async Task<MissionDayPreview> PreviewAsync(string actor, string id, DateOnly date, IReadOnlyCollection<string> picks, CancellationToken ct = default)
    {
        await using var ctx = await OpenAsync(actor, ct);
        var lines = (await LinesAsync(ctx, id, date, ct)).Where(l => picks.Contains(l.Key)).ToList();
        int before = 0, gone = 0;
        var giftShort = false;
        foreach (var g in lines.GroupBy(l => l.TenantId))
        {
            var zone = await ctx.Tenants.Where(t => t.Id == g.Key).Select(t => t.TimeZoneId).SingleAsync(ct);
            var today = TenantClock.ToTenantDate(time.GetUtcNow(), zone);
            var acts = ctx.MissionActivities.IgnoreQueryFilters().AsNoTracking().Where(a => a.TenantId == g.Key && a.UserName == id);
            var lost = g.Sum(l => l.Points);

            var start = await ctx.TenantSeasons.IgnoreQueryFilters().Where(s => s.TenantId == g.Key && s.Year == date.Year).Select(s => (DateOnly?)s.StartDate).SingleOrDefaultAsync(ct);
            var season = start is { } d ? Season.Create(date.Year, d) : Season.DefaultFor(date.Year);
            var (from, to) = season.ScoringRange(date.Year == today.Year ? today : new DateOnly(date.Year, 12, 31));
            before += await acts.Where(a => a.MissionDate >= from && a.MissionDate <= to).SumAsync(a => (int?)a.Points, ct) ?? 0;
            if (date >= from && date <= to) gone += lost;

            // 선물 점수(PersonalGiftService 와 같은 셈): 올해 1월 1일부터, 새해 초기화 뒤 것만
            if (date.Year != today.Year) continue;
            var reset = await YearResetService.LastResetAsync(ctx, date.Year, ct);
            var jan1 = new DateOnly(date.Year, 1, 1);
            var codes = g.Select(l => l.Code).ToList();
            var left = await acts.Where(a => a.MissionDate >= jan1 && a.MissionDate <= today && (reset == null || a.PerformedAt > reset)
                && !(a.MissionDate == date && codes.Contains(a.MissionItem))).SumAsync(a => (int?)a.Points, ct) ?? 0;
            var spent = await ctx.GiftPointUses.IgnoreQueryFilters().Where(u => u.TenantId == g.Key && u.UserName == id && u.Year == date.Year && (reset == null || u.CreatedUtc > reset))
                .SumAsync(u => (int?)(u.PointsUsed + u.PointsBurned), ct) ?? 0;
            giftShort |= lost > 0 && left < spent;
        }
        return new(lines, lines.Sum(l => l.Points), before, before - gone, giftShort);
    }

    /// <summary>고른 항목을 지우고 부서마다 관리 기록을 한 줄 남긴다(한 번에 저장). 이미 없으면 (0, 0).</summary>
    public async Task<(int Count, int Points)> DeleteAsync(string actor, string id, DateOnly date, IReadOnlyCollection<string> picks, CancellationToken ct = default)
    {
        await using var ctx = await OpenAsync(actor, ct);
        var user = await ctx.Users.AsNoTracking().SingleOrDefaultAsync(x => x.UserName == id, ct);
        if (user is null) return (0, 0);
        var lines = (await LinesAsync(ctx, id, date, ct)).Where(l => picks.Contains(l.Key)).ToList();
        if (lines.Count == 0) return (0, 0);
        foreach (var g in lines.GroupBy(l => l.TenantId))
        {
            var codes = g.Select(l => l.Code).ToList();
            ctx.MissionActivities.RemoveRange(await ctx.MissionActivities.IgnoreQueryFilters()
                .Where(a => a.TenantId == g.Key && a.UserName == id && a.MissionDate == date && codes.Contains(a.MissionItem)).ToListAsync(ct));
            if (codes.Contains(MissionItem.QuizCorrect.Code()))
                ctx.QuizAttempts.RemoveRange(await ctx.QuizAttempts.IgnoreQueryFilters()
                    .Where(q => q.TenantId == g.Key && q.UserName == id && q.MissionDate == date).ToListAsync(ct));
            ctx.AuditLogs.Add(new AuditLog
            {
                OccurredUtc = time.GetUtcNow().UtcDateTime, ActorUserName = actor, Action = LogAction, TenantId = g.Key,
                Detail = $"account={id} {user.DisplayName} {date:yyyy.MM.dd} {string.Join(", ", g.Select(l => $"{l.Mission}({l.Note})"))} {g.Sum(l => l.Points)}점",
            });
        }
        try { await ctx.SaveChangesAsync(ct); }
        catch (DbUpdateConcurrencyException) { return (0, 0); }   // 그 사이 다른 곳에서 먼저 지움(두 번 누르기 · 본인 취소)
        return (lines.Count, lines.Sum(l => l.Points));
    }
}
