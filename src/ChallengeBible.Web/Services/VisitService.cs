using System.Globalization;
using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Tenancy;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

public sealed record VisitDay(DateOnly Day, int LoggedIn, int Anonymous)
{
    public int Total => LoggedIn + Anonymous;
}

/// <summary>Days 는 오래된 날부터 오늘까지(고른 기간 전체). First = 처음 센 날(없으면 null).</summary>
public sealed record VisitStats(DateOnly Today, DateOnly? First, IReadOnlyList<VisitDay> Days, IReadOnlyList<int> Hours, IReadOnlyList<(string Name, int Count)> Depts)
{
    /// <summary>세기 시작한 날부터의 날들 — 평균은 이 날들로만 낸다(시작 전 0 이 평균을 낮추지 않게).</summary>
    public IEnumerable<VisitDay> Counted => First is { } f ? Days.Where(d => d.Day >= f) : [];
}

/// <summary>
/// 방문 통계(ADR 0182, R-417): 같은 기기는 하루(한국 시간) 한 번만 센다. 셌다는 표시는 그 기기의 쿠키에만 두고,
/// DB 에는 숫자만 남긴다(이름 · 아이디 · IP 없음). 세기에 실패해도(예: 마이그레이션 전) 화면은 그대로 된다. 보기는 플랫폼 관리자만.
/// </summary>
public sealed class VisitService(ISystemDb systemDb, TenantClock clock, ILogger<VisitService> log)
{
    public const string CookieName = "cb.visit";
    public static readonly int[] Ranges = [7, 30, 90];
    private static readonly TimeZoneInfo Tz = TimeZoneInfo.FindSystemTimeZoneById(PlatformHomeService.PlatformTimeZone);
    private static readonly TimeSpan Retry = TimeSpan.FromMinutes(5);
    private static readonly SemaphoreSlim Gate = new(1, 1);   // 서버 한 대: 읽고 더하는 사이에 끼어들지 않게
    private static readonly string[] Bots = ["bot", "crawl", "spider", "slurp", "facebookexternalhit", "kakaotalk-scrap", "preview", "yeti", "headless", "monitor"];
    private static long _restUntilTicks;

    /// <summary>사람이 브라우저로 연 것만: 검색 로봇 · 미리보기 · 점검 도구는 뺀다.</summary>
    public static bool IsPerson(string userAgent) =>
        userAgent.Contains("Mozilla", StringComparison.OrdinalIgnoreCase) && !Bots.Any(b => userAgent.Contains(b, StringComparison.OrdinalIgnoreCase));

    /// <summary>화면을 보내기 직전에 부른다. 오늘 이 기기에서 아직 안 센 것만 더하고 쿠키를 다시 적는다.</summary>
    public async Task CountAsync(HttpContext http)
    {
        var now = clock.UtcNow.UtcDateTime;
        if (now.Ticks < Interlocked.Read(ref _restUntilTicks)) return;
        var local = TimeZoneInfo.ConvertTimeFromUtc(now, Tz);
        var today = DateOnly.FromDateTime(local);
        var loggedIn = http.User.Identity?.IsAuthenticated == true;
        var scope = http.RequestServices.GetRequiredService<TenantContext>().Tenant?.Id ?? VisitCount.Outside;
        var mark = Mark.Read(http.Request.Cookies[CookieName], today);

        var adds = new List<(int Scope, byte Hour, bool LoggedIn, int Add)>();
        if (mark is null)
        {
            mark = new(today, (byte)local.Hour, loggedIn, [scope]);
            adds.Add((VisitCount.Site, mark.Hour, loggedIn, 1));
            adds.Add((scope, mark.Hour, loggedIn, 1));
        }
        else
        {
            var changed = false;
            if (loggedIn && !mark.LoggedIn)
            {
                // 로그인 전에 센 기기가 로그인했다: 방문 수는 그대로, 비로그인에서 로그인으로 옮긴다
                adds.Add((VisitCount.Site, mark.Hour, false, -1));
                adds.Add((VisitCount.Site, mark.Hour, true, 1));
                mark = mark with { LoggedIn = true };
                changed = true;
            }
            if (!mark.Scopes.Contains(scope))
            {
                adds.Add((scope, (byte)local.Hour, loggedIn, 1));
                mark = mark with { Scopes = [.. mark.Scopes, scope] };
                changed = true;
            }
            if (!changed) return;
        }

        try
        {
            await Gate.WaitAsync();
            try
            {
                await using var ctx = systemDb.Create("visit");
                foreach (var a in adds)
                {
                    var row = await ctx.VisitCounts.SingleOrDefaultAsync(x => x.Day == today && x.Scope == a.Scope && x.Hour == a.Hour && x.LoggedIn == a.LoggedIn);
                    if (row is null) ctx.VisitCounts.Add(new VisitCount { Day = today, Scope = a.Scope, Hour = a.Hour, LoggedIn = a.LoggedIn, Visits = Math.Max(0, a.Add) });
                    else row.Visits = Math.Max(0, row.Visits + a.Add);
                }
                await ctx.SaveChangesAsync();
            }
            finally { Gate.Release(); }
            http.Response.Cookies.Append(CookieName, mark.Write(), new CookieOptions
            {
                HttpOnly = true, IsEssential = true, SameSite = SameSiteMode.Lax, Secure = http.Request.IsHttps, MaxAge = TimeSpan.FromDays(2), Path = "/",
            });
        }
        catch (Exception ex)
        {
            Interlocked.Exchange(ref _restUntilTicks, now.Add(Retry).Ticks);   // 요청마다 다시 실패하지 않게 잠깐 쉰다
            log.LogWarning("방문 수를 남기지 못했어요: {Error}", ex.GetType().Name);
        }
    }

    /// <summary>최근 <paramref name="days"/>일. 표를 읽을 수 없으면(마이그레이션 전) null.</summary>
    public async Task<VisitStats?> StatsAsync(string actor, int days, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(actor);
        if (!await AccountService.IsActivePlatformAdminAsync(ctx, actor, ct)) throw new UnauthorizedAccessException("플랫폼 관리자만 볼 수 있어요.");
        try
        {
            var today = clock.Today(PlatformHomeService.PlatformTimeZone);
            var from = today.AddDays(1 - days);
            var site = await ctx.VisitCounts.AsNoTracking().Where(x => x.Scope == VisitCount.Site && x.Day >= from && x.Day <= today).ToListAsync(ct);
            var first = await ctx.VisitCounts.Where(x => x.Scope == VisitCount.Site).MinAsync(x => (DateOnly?)x.Day, ct);
            var byDay = site.ToLookup(x => x.Day);
            var list = Enumerable.Range(0, days).Select(i => from.AddDays(i))
                .Select(d => new VisitDay(d, byDay[d].Where(x => x.LoggedIn).Sum(x => x.Visits), byDay[d].Where(x => !x.LoggedIn).Sum(x => x.Visits))).ToList();
            var hours = Enumerable.Range(0, 24).Select(h => byDay[today].Where(x => x.Hour == h).Sum(x => x.Visits)).ToList();

            var scoped = (await ctx.VisitCounts.AsNoTracking().Where(x => x.Scope != VisitCount.Site && x.Day == today).ToListAsync(ct)).ToLookup(x => x.Scope);
            var tenants = await ctx.Tenants.AsNoTracking().Select(t => new { t.Id, t.Name, t.Status }).ToListAsync(ct);
            var depts = tenants.Where(t => t.Status == TenantStatus.Active || scoped[t.Id].Any()).OrderBy(t => DeptOrder.Key(t.Name))
                .Select(t => (PlatformTodayService.ShortDept(t.Name), scoped[t.Id].Sum(x => x.Visits)))
                .Append(("홈 · 기타", scoped[VisitCount.Outside].Sum(x => x.Visits))).ToList();
            return new(today, first, list, hours, depts);
        }
        catch (System.Data.Common.DbException ex)
        {
            log.LogWarning("방문 통계를 읽지 못했어요: {Error}", ex.GetType().Name);
            return null;
        }
    }

    /// <summary>쿠키 값 "20261230|14|1|-1,3": 날짜 · 처음 센 시간 · 로그인으로 셌는지 · 센 곳.</summary>
    private sealed record Mark(DateOnly Day, byte Hour, bool LoggedIn, int[] Scopes)
    {
        public static Mark? Read(string? value, DateOnly today)
        {
            if (value?.Split('|') is not [var d, var h, var l, var s]) return null;
            if (!DateOnly.TryParseExact(d, "yyyyMMdd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var day) || day != today) return null;
            if (!byte.TryParse(h, out var hour) || hour > 23) return null;
            var scopes = s.Split(',').Take(50).Select(x => int.TryParse(x, out var n) ? n : (int?)null).OfType<int>().ToArray();
            return new(day, hour, l == "1", scopes);
        }

        public string Write() => $"{Day.ToString("yyyyMMdd", CultureInfo.InvariantCulture)}|{Hour}|{(LoggedIn ? 1 : 0)}|{string.Join(',', Scopes)}";
    }
}

public static class VisitCountMiddleware
{
    /// <summary>화면(HTML)을 GET 으로 정상 응답할 때만 센다. 플랫폼 관리자의 가장은 빼고, 오류 화면 · API · 파일도 뺀다.</summary>
    public static IApplicationBuilder UseVisitCount(this IApplicationBuilder app) =>
        app.Use((http, next) =>
        {
            var req = http.Request;
            if (HttpMethods.IsGet(req.Method) && !Path.HasExtension(req.Path.Value) && !req.Path.StartsWithSegments("/api")
                && http.User.ImpersonatorId() is null && !http.User.IsClaude() && VisitService.IsPerson(req.Headers.UserAgent.ToString()))
            {
                http.Response.OnStarting(() =>
                    http.Response.StatusCode == StatusCodes.Status200OK && http.Response.ContentType?.StartsWith("text/html", StringComparison.OrdinalIgnoreCase) == true
                        ? http.RequestServices.GetRequiredService<VisitService>().CountAsync(http)
                        : Task.CompletedTask);
            }
            return next(http);
        });
}
