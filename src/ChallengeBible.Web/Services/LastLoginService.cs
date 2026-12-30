using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace ChallengeBible.Web.Services;

/// <summary>한 사람의 마지막 접속. AtLocal 은 한국 시간.</summary>
public sealed record LastLoginRow(string UserName, string Name, string Depts, string Role, DateTime AtLocal);
public sealed record LastLogins(DateOnly Today, int Total, IReadOnlyList<(int Id, string Name, int Count)> DeptChips, IReadOnlyList<LastLoginRow> Rows);

/// <summary>
/// 마지막 접속(ADR 0176, R-411): 로그인할 때와, 로그인이 유지된 채 그날(한국 시간) 처음 연 때 시각을 덮어쓴다. 계정마다 한 줄이라 쌓이지 않는다.
/// 남기기에 실패해도(예: 마이그레이션 전) 로그인 · 화면은 그대로 된다. 보기는 플랫폼 관리자만.
/// </summary>
public sealed class LastLoginService(ISystemDb systemDb, TenantClock clock, IMemoryCache cache, ILogger<LastLoginService> log)
{
    public const int HomeRows = 100;
    public const int MaxRows = 500;
    private static readonly TimeZoneInfo Tz = TimeZoneInfo.FindSystemTimeZoneById(PlatformHomeService.PlatformTimeZone);
    private static readonly TimeSpan Retry = TimeSpan.FromMinutes(5);

    private static DateTime Local(DateTime utc) => TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), Tz);

    /// <summary>로그인했다: 언제나 지금으로 덮어쓴다.</summary>
    public Task LoggedInAsync(string userName) => WriteAsync(userName, always: true);

    /// <summary>로그인된 채 화면을 열었다: 오늘 처음이면 덮어쓴다. 같은 날은 메모리에 기억해 DB 를 다시 읽지 않는다.</summary>
    public Task SeenAsync(string userName) =>
        cache.TryGetValue(Key(userName), out DateOnly day) && day == clock.Today(PlatformHomeService.PlatformTimeZone) ? Task.CompletedTask : WriteAsync(userName, always: false);

    private static string Key(string userName) => "last-login:" + userName;

    private async Task WriteAsync(string userName, bool always)
    {
        var now = clock.UtcNow.UtcDateTime;
        var today = clock.Today(PlatformHomeService.PlatformTimeZone);
        var keep = TimeSpan.FromDays(1);
        try
        {
            await using var ctx = systemDb.Create(userName);
            var row = await ctx.UserLastLogins.SingleOrDefaultAsync(x => x.UserName == userName);
            if (row is null) ctx.UserLastLogins.Add(new UserLastLogin { UserName = userName, LastLoginUtc = now });
            else if (always || DateOnly.FromDateTime(Local(row.LastLoginUtc)) < today) row.LastLoginUtc = now;
            await ctx.SaveChangesAsync();
        }
        catch (Exception ex)
        {
            keep = Retry;   // 요청마다 다시 실패하지 않게 잠깐 쉰다
            log.LogWarning("마지막 접속을 남기지 못했어요: {Error}", ex.GetType().Name);
        }
        cache.Set(Key(userName), today, keep);
    }

    /// <summary>최신순 목록. 표를 읽을 수 없으면(마이그레이션 전) null.</summary>
    public async Task<LastLogins?> ListAsync(string actor, int? tenantId, int take, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(actor);
        if (!await AccountService.IsActivePlatformAdminAsync(ctx, actor, ct)) throw new UnauthorizedAccessException("플랫폼 관리자만 볼 수 있어요.");
        try
        {
            var all = from l in ctx.UserLastLogins.AsNoTracking() join u in ctx.Users on l.UserName equals u.UserName select new { l.LastLoginUtc, u.Id, u.UserName, u.LastName, u.FirstName };
            var total = await all.CountAsync(ct);
            var counts = await (from d in ctx.DeptRoles join a in all on d.UserId equals a.Id select new { d.TenantId, a.Id }).Distinct()
                .GroupBy(x => x.TenantId).Select(g => new { g.Key, N = g.Count() }).ToListAsync(ct);
            if (tenantId is int t) all = all.Where(a => ctx.DeptRoles.Any(d => d.TenantId == t && d.UserId == a.Id));
            var top = await all.OrderByDescending(a => a.LastLoginUtc).ThenBy(a => a.UserName).Take(take).ToListAsync(ct);

            var ids = top.Select(a => a.Id).ToList();
            var names = await ctx.Tenants.AsNoTracking().ToDictionaryAsync(x => x.Id, x => x.Name, ct);
            string Short(int id) => PlatformTodayService.ShortDept(names.GetValueOrDefault(id) ?? "");
            var roles = (await ctx.DeptRoles.AsNoTracking().Where(d => ids.Contains(d.UserId!)).OrderBy(d => d.Id).Select(d => new { d.UserId, d.TenantId, d.RoleCode }).ToListAsync(ct)).ToLookup(d => d.UserId!);
            var admins = await DeptMembership.AdminIdsAsync(ctx, ct);
            var supers = (await (from ur in ctx.UserRoles join r in ctx.IdentityRoleRows on ur.RoleId equals r.Id where r.Name == IdentityRoles.SuperAdmin select ur.UserId).ToListAsync(ct)).ToHashSet();

            var rows = top.Select(a =>
            {
                var mine = roles[a.Id].ToList();
                var super = supers.Contains(a.Id);
                var role = super ? "플랫폼 관리자" : mine.Count == 0 ? "" : admins.Contains(a.Id) ? "부서 관리자"
                    : string.Join(" · ", mine.Select(d => UserRole.LabelOf(UserRole.KindOf(d.RoleCode))).Distinct());
                return new LastLoginRow(a.UserName!, AppUser.FullName(a.LastName, a.FirstName),
                    mine.Count > 0 ? string.Join(" · ", mine.Select(d => Short(d.TenantId)).Distinct()) : super ? "플랫폼" : "소속 없음", role, Local(a.LastLoginUtc));
            }).ToList();
            var chips = counts.Where(c => names.ContainsKey(c.Key)).OrderBy(c => DeptOrder.Key(names[c.Key])).Select(c => (c.Key, Short(c.Key), c.N)).ToList();
            return new(clock.Today(PlatformHomeService.PlatformTimeZone), total, chips, rows);
        }
        catch (System.Data.Common.DbException ex)
        {
            log.LogWarning("마지막 접속 목록을 읽지 못했어요: {Error}", ex.GetType().Name);
            return null;
        }
    }
}
