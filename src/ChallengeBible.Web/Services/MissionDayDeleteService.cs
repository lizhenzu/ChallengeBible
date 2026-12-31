using ChallengeBible.Domain.Rules;
using ChallengeBible.Domain.Seasons;
using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

/// <summary>그날 기록 한 줄. Code = 항목 코드. 퀴즈는 정답 줄과 답한 기록을 한 줄로 묶는다.</summary>
public sealed record MissionDayLine(string Code, string Mission, string Note, int Points);

/// <summary>지우기 전 확인할 것. Before · After = 그해 시즌 점수, GiftShort = 지우면 이미 선물에 쓴 점수보다 적게 남는가.</summary>
public sealed record MissionDayPreview(IReadOnlyList<MissionDayLine> Lines, int Points, int Before, int After, bool GiftShort);

/// <summary>기록 화면의 사람. Latest = 가장 최근 기록 날(없으면 null).</summary>
public sealed record MissionRecordPerson(string Id, string Name, DateOnly? Latest);

/// <summary>
/// 성경미션 기록 관리(R-421 · R-422, ADR 0186 · 0187). 플랫폼 관리자와 그 부서의 관리자만. 한 부서에서 한 사람의 기록을 달력으로 보고, 하루에서 고른 항목만 지운다.
/// 점수 · 순위 · 연속 일수 · 가족팀 점수는 수행 줄을 더해 계산하므로 저절로 바뀐다. 선물과 시상 기록은 건드리지 않는다.
/// 시스템 연결이라 부서 거르기가 저절로 되지 않는다 — 모든 조회에 부서 번호를 넣는다.
/// </summary>
public sealed class MissionDayDeleteService(ISystemDb systemDb, RuleService rules, TimeProvider time)
{
    public const string LogAction = "MissionDayDeleted";

    /// <summary>플랫폼 관리자, 또는 tenantId 부서에 소속된 부서 관리자. tenantId 가 없으면(부서를 넘나드는 조회) 플랫폼 관리자만.</summary>
    private async Task<AppDbContext> OpenAsync(string actor, int? tenantId, CancellationToken ct)
    {
        var ctx = systemDb.Create(actor);
        if (await AccountService.IsActivePlatformAdminAsync(ctx, actor, ct)) return ctx;
        if (tenantId is { } t && await ctx.Users.AsNoTracking().FirstOrDefaultAsync(u => u.UserName == actor, ct) is { } me
            && !me.IsDisabled(time.GetUtcNow()) && await GiftCatalogService.IsDeptAdminAsync(ctx, actor, t, ct)) return ctx;
        await ctx.DisposeAsync();
        throw new UnauthorizedAccessException("관리자만 할 수 있어요.");
    }

    private static IQueryable<MissionActivity> Acts(AppDbContext ctx, int tenantId, string userName) =>
        ctx.MissionActivities.IgnoreQueryFilters().Where(a => a.TenantId == tenantId && a.UserName == userName);

    private static IQueryable<QuizAttempt> Tries(AppDbContext ctx, int tenantId, string userName) =>
        ctx.QuizAttempts.IgnoreQueryFilters().Where(q => q.TenantId == tenantId && q.UserName == userName);

    public static string MissionName(MissionItem item) => item.Mission() switch
    {
        Mission.Word => "말씀",
        Mission.Prayer => "기도",
        Mission.Quiz => "퀴즈",
        _ => "암송",
    };

    private async Task<List<MissionDayLine>> LinesAsync(AppDbContext ctx, int tenantId, string userName, DateOnly date, CancellationToken ct)
    {
        var r = await rules.ForDateAsync(date, ct);
        var acts = await Acts(ctx, tenantId, userName).AsNoTracking().Where(a => a.MissionDate == date).Select(a => new { a.MissionItem, a.Points }).ToListAsync(ct);
        var tries = await Tries(ctx, tenantId, userName).AsNoTracking().Where(q => q.MissionDate == date).Select(q => q.IsCorrect).ToListAsync(ct);

        var lines = new List<(MissionItem Item, MissionDayLine Line)>();
        foreach (var a in acts)
        {
            if (!MissionItemCodes.TryParse(a.MissionItem, out var item) || item == MissionItem.QuizCorrect) continue;
            lines.Add((item, new(a.MissionItem, MissionName(item), item == MissionItem.Recite ? "이번 주 암송" : r.Item(item).DisplayName, a.Points)));
        }
        var quiz = MissionItem.QuizCorrect.Code();
        var right = acts.Where(a => a.MissionItem == quiz).ToList();
        if (right.Count > 0 || tries.Count > 0)
        {
            var wrong = tries.Count(x => !x);
            var ok = right.Count > 0 || tries.Any(x => x);
            lines.Add((MissionItem.QuizCorrect, new(quiz, "퀴즈", ok ? wrong > 0 ? $"정답, 오답 {wrong}번 포함" : "정답" : $"오답 {wrong}번", right.Sum(a => a.Points))));
        }
        return lines.OrderBy(l => l.Item).Select(l => l.Line).ToList();
    }

    /// <summary>이 부서에서의 그 사람. 없는 계정이거나, 이 부서 소속도 기록도 없으면 null(다른 부서 사람의 이름이 보이지 않게).</summary>
    public async Task<MissionRecordPerson?> PersonAsync(string actor, int tenantId, string id, CancellationToken ct = default)
    {
        await using var ctx = await OpenAsync(actor, tenantId, ct);
        var u = await ctx.Users.AsNoTracking().SingleOrDefaultAsync(x => x.UserName == id, ct);
        if (u is null) return null;
        var act = await Acts(ctx, tenantId, u.UserName!).MaxAsync(a => (DateOnly?)a.MissionDate, ct);
        var quiz = await Tries(ctx, tenantId, u.UserName!).MaxAsync(q => (DateOnly?)q.MissionDate, ct);
        var latest = act is null || quiz > act ? quiz : act;
        if (latest is null && !await ctx.DeptRoles.IgnoreQueryFilters().AnyAsync(d => d.TenantId == tenantId && d.UserId == u.Id, ct)) return null;
        return new(u.UserName!, u.DisplayName, latest);
    }

    /// <summary>그달에 기록이 있는 날과 그날 점수. 오답만 있는 날도 0점으로 나온다.</summary>
    public async Task<IReadOnlyDictionary<DateOnly, int>> MonthAsync(string actor, int tenantId, string id, DateOnly month, CancellationToken ct = default)
    {
        await using var ctx = await OpenAsync(actor, tenantId, ct);
        var from = new DateOnly(month.Year, month.Month, 1);
        var to = from.AddMonths(1);
        var acts = await Acts(ctx, tenantId, id).AsNoTracking().Where(a => a.MissionDate >= from && a.MissionDate < to).Select(a => new { a.MissionDate, a.Points }).ToListAsync(ct);
        var tries = await Tries(ctx, tenantId, id).AsNoTracking().Where(q => q.MissionDate >= from && q.MissionDate < to).Select(q => q.MissionDate).Distinct().ToListAsync(ct);
        var days = acts.GroupBy(a => a.MissionDate).ToDictionary(g => g.Key, g => g.Sum(a => a.Points));
        foreach (var d in tries) days.TryAdd(d, 0);
        return days;
    }

    /// <summary>그 사람이 그날 한 미션.</summary>
    public async Task<IReadOnlyList<MissionDayLine>> DayAsync(string actor, int tenantId, string id, DateOnly date, CancellationToken ct = default)
    {
        await using var ctx = await OpenAsync(actor, tenantId, ct);
        return await LinesAsync(ctx, tenantId, id, date, ct);
    }

    /// <summary>이 사람의 성경미션 기록이 있는 운영 중 부서들(정지된 부서는 화면이 열리지 않는다 · 계정 찾기의 [성경미션 기록 보기]).</summary>
    public async Task<IReadOnlyList<(string Slug, string Name)>> TenantsAsync(string actor, string id, CancellationToken ct = default)
    {
        await using var ctx = await OpenAsync(actor, null, ct);
        var ids = await ctx.MissionActivities.IgnoreQueryFilters().Where(a => a.UserName == id).Select(a => a.TenantId).Distinct().ToListAsync(ct);
        ids.AddRange(await ctx.QuizAttempts.IgnoreQueryFilters().Where(q => q.UserName == id).Select(q => q.TenantId).Distinct().ToListAsync(ct));
        return (await ctx.Tenants.AsNoTracking().Where(t => ids.Contains(t.Id) && t.Status == TenantStatus.Active).OrderBy(t => t.Name).Select(t => new { t.Slug, t.Name }).ToListAsync(ct))
            .Select(t => (t.Slug, t.Name)).ToList();
    }

    /// <summary>고른 항목을 지우면 어떻게 되는지. 지금 있는 기록 가운데 고른 것만 센다.</summary>
    public async Task<MissionDayPreview> PreviewAsync(string actor, int tenantId, string id, DateOnly date, IReadOnlyCollection<string> picks, CancellationToken ct = default)
    {
        await using var ctx = await OpenAsync(actor, tenantId, ct);
        var lines = (await LinesAsync(ctx, tenantId, id, date, ct)).Where(l => picks.Contains(l.Code)).ToList();
        var lost = lines.Sum(l => l.Points);
        var zone = await ctx.Tenants.Where(t => t.Id == tenantId).Select(t => t.TimeZoneId).SingleAsync(ct);
        var today = TenantClock.ToTenantDate(time.GetUtcNow(), zone);
        var acts = Acts(ctx, tenantId, id).AsNoTracking();

        var start = await ctx.TenantSeasons.IgnoreQueryFilters().Where(s => s.TenantId == tenantId && s.Year == date.Year).Select(s => (DateOnly?)s.StartDate).SingleOrDefaultAsync(ct);
        var season = start is { } d ? Season.Create(date.Year, d) : Season.DefaultFor(date.Year);
        var (from, to) = season.ScoringRange(date.Year == today.Year ? today : new DateOnly(date.Year, 12, 31));
        var before = await acts.Where(a => a.MissionDate >= from && a.MissionDate <= to).SumAsync(a => (int?)a.Points, ct) ?? 0;
        var after = before - (date >= from && date <= to ? lost : 0);

        // 선물 점수(PersonalGiftService 와 같은 셈): 올해 1월 1일부터, 새해 초기화 뒤 것만
        var giftShort = false;
        if (date.Year == today.Year && lost > 0)
        {
            var reset = await YearResetService.LastResetAsync(ctx, date.Year, ct);
            var jan1 = new DateOnly(date.Year, 1, 1);
            var codes = lines.Select(l => l.Code).ToList();
            var left = await acts.Where(a => a.MissionDate >= jan1 && a.MissionDate <= today && (reset == null || a.PerformedAt > reset)
                && !(a.MissionDate == date && codes.Contains(a.MissionItem))).SumAsync(a => (int?)a.Points, ct) ?? 0;
            var spent = await ctx.GiftPointUses.IgnoreQueryFilters().Where(u => u.TenantId == tenantId && u.UserName == id && u.Year == date.Year && (reset == null || u.CreatedUtc > reset))
                .SumAsync(u => (int?)(u.PointsUsed + u.PointsBurned), ct) ?? 0;
            giftShort = left < spent;
        }
        return new(lines, lost, before, after, giftShort);
    }

    /// <summary>고른 항목을 지우고 관리 기록을 한 줄 남긴다(한 번에 저장). 이미 없으면 (0, 0).</summary>
    public async Task<(int Count, int Points)> DeleteAsync(string actor, int tenantId, string id, DateOnly date, IReadOnlyCollection<string> picks, CancellationToken ct = default)
    {
        await using var ctx = await OpenAsync(actor, tenantId, ct);
        var user = await ctx.Users.AsNoTracking().SingleOrDefaultAsync(x => x.UserName == id, ct);
        if (user is null) return (0, 0);
        var lines = (await LinesAsync(ctx, tenantId, id, date, ct)).Where(l => picks.Contains(l.Code)).ToList();
        if (lines.Count == 0) return (0, 0);
        var codes = lines.Select(l => l.Code).ToList();
        ctx.MissionActivities.RemoveRange(await Acts(ctx, tenantId, id).Where(a => a.MissionDate == date && codes.Contains(a.MissionItem)).ToListAsync(ct));
        if (codes.Contains(MissionItem.QuizCorrect.Code()))
            ctx.QuizAttempts.RemoveRange(await Tries(ctx, tenantId, id).Where(q => q.MissionDate == date).ToListAsync(ct));
        ctx.AuditLogs.Add(new AuditLog
        {
            OccurredUtc = time.GetUtcNow().UtcDateTime, ActorUserName = actor, Action = LogAction, TenantId = tenantId,
            Detail = $"account={id} {user.DisplayName} {date:yyyy.MM.dd} {string.Join(", ", lines.Select(l => $"{l.Mission}({l.Note})"))} {lines.Sum(l => l.Points)}점",
        });
        try { await ctx.SaveChangesAsync(ct); }
        catch (DbUpdateConcurrencyException) { return (0, 0); }   // 그 사이 다른 곳에서 먼저 지움(두 번 누르기 · 본인 취소)
        return (lines.Count, lines.Sum(l => l.Points));
    }
}
