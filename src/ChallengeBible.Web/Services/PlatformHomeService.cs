using System.Globalization;
using ChallengeBible.Domain.Rules;
using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

/// <summary>부서별 오늘 한 줄(ADR 0188). Members = 그 부서 전체 인원, 나머지 넷 = 네 도전을 오늘 한 사람 수.</summary>
public sealed record PlatformTenantToday(int Id, string Name, string Slug, string ThemeColor, bool Suspended,
    int TodayParticipants, int Members, int Readers, int Copiers, int Prayers, int Pending, string? AdminUser = null)
{
    public int Total => TodayParticipants + Readers + Copiers + Prayers;
    /// <summary>위쪽에 크게 보일 부서: 오늘 활동이 있거나 신청이 기다린다.</summary>
    public bool Busy => !Suspended && (Total > 0 || Pending > 0);
}
public sealed record PlatformTodo(string Kind, int Count, string Title, string Text, string Href);
public sealed record PlatformLog(DateTime OccurredUtc, string Actor, string? Tenant, string Text);
public sealed record PlatformHome(DateTime NowLocal, int ActiveTenants, int SuspendedTenants, int Accounts, int NewAccounts,
    int TodayParticipants, int MissionTenants, int TodayReaders, int TodayChapters,
    IReadOnlyList<PlatformTodo> Todos, IReadOnlyList<PlatformTenantToday> Tenants);

/// <summary>
/// 플랫폼 홈(확정 시안: 플랫폼-홈). 여러 부서를 함께 보므로 시스템 연결로만 읽고, 시작마다 플랫폼 관리자인지 DB 로 다시 확인한다(물리 설계 3-3).
/// "오늘": 미션은 부서마다 자기 시간대, 통독(계정 기록) · 공용 콘텐츠는 한국 시간(플랫폼 기본).
/// </summary>
public sealed class PlatformHomeService(ISystemDb systemDb, TenantClock clock)
{
    public const string PlatformTimeZone = "Asia/Seoul";
    public const int SoonDays = 14;
    public const int OldRequestDays = 3;
    private static readonly CultureInfo Ko = new("ko-KR");
    private static RuleSet Rules => RuleSet.Default;

    public async Task<PlatformHome> GetAsync(string actor, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(actor);
        if (!await AccountService.IsActivePlatformAdminAsync(ctx, actor, ct))
            throw new UnauthorizedAccessException("플랫폼 관리자만 볼 수 있어요.");

        var nowUtc = clock.UtcNow;
        var today = clock.Today(PlatformTimeZone);
        var tz = TimeZoneInfo.FindSystemTimeZoneById(PlatformTimeZone);
        var nowLocal = TimeZoneInfo.ConvertTime(nowUtc, tz).DateTime;

        // 부서별 오늘 표: 나이순(처음 오신 분 → 영아부 → … → 장년부, 2026-11-18 사용자) — 플랫폼 › 부서 카드와 같은 순서
        var tenants = (await ctx.Tenants.AsNoTracking().ToListAsync(ct))
            .OrderBy(t => DeptOrder.AgeLastKey(t.Name)).ThenBy(t => t.Name, StringComparer.Ordinal).ToList();
        var active = tenants.Where(t => t.Status == TenantStatus.Active).ToList();
        var accounts = await ctx.Users.CountAsync(ct);
        var weekAgo = nowUtc.UtcDateTime.AddDays(-7);
        var newAccounts = await ctx.Users.CountAsync(a => a.InsertDT >= weekAgo, ct);

        // 미션: 부서마다 그 부서의 오늘
        var todays = active.ToDictionary(t => t.Id, t => clock.Today(t.TimeZoneId));
        var dates = todays.Values.Distinct().ToList();
        var acts = await ctx.MissionActivities.AsNoTracking().Where(a => dates.Contains(a.MissionDate))
            .Select(a => new { a.TenantId, a.MissionDate, a.UserName }).Distinct().ToListAsync(ct);
        var todayBy = acts.Where(a => todays.GetValueOrDefault(a.TenantId) == a.MissionDate)
            .GroupBy(a => a.TenantId).ToDictionary(g => g.Key, g => g.Select(a => a.UserName).Distinct().Count());
        var members = await ctx.DeptRoles.GroupBy(p => p.TenantId).Select(g => new { g.Key, N = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.N, ct);   // 역할과 상관없이 모두(ADR 0188)

        // 통독: 한국 시간 오늘 읽은 장(계정 기록) → 부서별은 그 부서 승인 소속원 중 읽은 사람
        var dayStart = TimeZoneInfo.ConvertTimeToUtc(today.ToDateTime(TimeOnly.MinValue), tz);
        var dayEnd = dayStart.AddDays(1);
        var reads = await ctx.ReadingChapterReads.AsNoTracking().Where(r => r.ReadAt >= dayStart && r.ReadAt < dayEnd)
            .Select(r => r.UserName).ToListAsync(ct);
        var readers = reads.Distinct().ToList();
        // 필사도 계정 기록이라 통독과 같은 방법(한국 시간 오늘 → 소속원 중 쓴 사람)
        var copiers = await ctx.CopyVerses.AsNoTracking().Where(v => v.WrittenAt >= dayStart && v.WrittenAt < dayEnd).Select(v => v.UserName).Distinct().ToListAsync(ct);
        var both = readers.Union(copiers).ToList();
        var memberOf = await (from d in ctx.DeptRoles join u in ctx.Users on d.UserId equals u.Id where both.Contains(u.UserName!) select new { d.TenantId, UserName = u.UserName! }).ToListAsync(ct);
        Dictionary<int, int> ByDept(List<string> names) => memberOf.Where(m => names.Contains(m.UserName)).GroupBy(m => m.TenantId).ToDictionary(g => g.Key, g => g.Select(m => m.UserName).Distinct().Count());
        var readersBy = ByDept(readers);
        var copiersBy = ByDept(copiers);

        // 365축복기도: 미션처럼 부서마다 그 부서의 오늘
        var prayersBy = (await ctx.Prayer365Logs.AsNoTracking().Where(l => dates.Contains(l.PrayDate)).Select(l => new { l.TenantId, l.PrayDate, l.UserName }).Distinct().ToListAsync(ct))
            .Where(l => todays.GetValueOrDefault(l.TenantId) == l.PrayDate).GroupBy(l => l.TenantId).ToDictionary(g => g.Key, g => g.Count());

        var requested = await ctx.SignupApplications.Where(a => a.Status == SignupStatus.Pending).Select(a => new { a.TenantId, RequestedUtc = a.InsertDT }).ToListAsync(ct);
        var pendingBy = requested.GroupBy(m => m.TenantId).ToDictionary(g => g.Key, g => g.Count());

        // 부서 이름을 누르면 그 부서 관리자로 가장(2026-11-18 사용자): 부서마다 관리자 한 명 — "부서주소-admin" 계정이 있으면 그것, 없으면 먼저 들어온 관리자
        var adminIdsAll = await DeptMembership.AdminIdsAsync(ctx, ct);
        var adminRows = await (from d in ctx.DeptRoles join u in ctx.Users on d.UserId equals u.Id where adminIdsAll.Contains(u.Id) orderby d.Id
                               select new { d.TenantId, UserName = u.UserName! }).ToListAsync(ct);
        string? AdminOf(Tenant t) => adminRows.Where(a => a.TenantId == t.Id).Select(a => a.UserName)
            .OrderBy(n => n.Equals($"{t.Slug}-admin", StringComparison.OrdinalIgnoreCase) ? 0 : 1).FirstOrDefault();
        var rows = tenants.Select(t => new PlatformTenantToday(t.Id, t.Name, t.Slug, t.ThemeColor, t.Status != TenantStatus.Active,
            todayBy.GetValueOrDefault(t.Id), members.GetValueOrDefault(t.Id), readersBy.GetValueOrDefault(t.Id), copiersBy.GetValueOrDefault(t.Id), prayersBy.GetValueOrDefault(t.Id), pendingBy.GetValueOrDefault(t.Id), AdminOf(t))).ToList();

        // 챙길 일(0건이면 숨김)
        var todos = new List<PlatformTodo>();
        var (empty, drafts, draftHref) = await CommonContentAsync(ctx, today, ct);
        if (empty.Count > 0)
        {
            var (d, label) = empty[0];
            var inDays = d.DayNumber - today.DayNumber;
            var href = label switch
            {
                "말씀" => $"/platform/content/word/check?month={d:yyyy-MM}&date={d:yyyy-MM-dd}",
                "퀴즈" => $"/platform/content/quiz/check?month={d:yyyy-MM}&date={d:yyyy-MM-dd}",
                "기도" => $"/platform/content/prayer?no={d.Day}",
                _ => $"/platform/content/recite?no={Week.Of(d, Rules.WeekStart).NumberInYear}",
            };
            todos.Add(new("a", empty.Count, "곧 비는 공용 콘텐츠", $"{d.ToString("M월 d일(ddd)", Ko)} {label} · {(inDays == 0 ? "오늘" : $"{inDays}일 뒤")}", href));
        }
        if (drafts.Count > 0)
            todos.Add(new("c", drafts.Count, "공개 전 공용 초안", string.Join(" · ", drafts.Take(3)) + (drafts.Count > 3 ? $" 외 {drafts.Count - 3}건" : ""), draftHref));
        var adminIds = await DeptMembership.AdminIdsAsync(ctx, ct);
        var admins = await ctx.DeptRoles.Where(d => adminIds.Contains(d.UserId!)).Select(d => d.TenantId).Distinct().ToListAsync(ct);
        var noAdmin = active.Where(t => !t.IsLobby && !admins.Contains(t.Id)).ToList();   // 임시 부서(처음 오신 분)는 관리자가 없어도 된다(2026-11-16 사용자)
        if (noAdmin.Count > 0)
            todos.Add(new("b", noAdmin.Count, "관리자가 없는 부서", string.Join(" · ", noAdmin.Take(2).Select(t => t.Name)) + (noAdmin.Count > 2 ? $" 외 {noAdmin.Count - 2}곳" : ""), "/platform/tenants"));
        var oldBefore = nowUtc.UtcDateTime.AddDays(-OldRequestDays);
        var old = requested.Where(m => m.RequestedUtc < oldBefore).ToList();
        if (old.Count > 0)
        {
            var names = old.GroupBy(m => m.TenantId).Select(g => tenants.FirstOrDefault(t => t.Id == g.Key)?.Name).Where(n => n is not null).ToList();
            todos.Add(new("c", old.Count,$"{OldRequestDays}일 넘게 기다리는 참여 신청", string.Join(" · ", names.Take(2)) + (names.Count > 2 ? $" 외 {names.Count - 2}곳" : ""), "/platform/tenants"));
        }

        return new(nowLocal, active.Count, tenants.Count - active.Count, accounts, newAccounts,
            todayBy.Values.Sum(), active.Count, readers.Count, reads.Count, todos, rows);
    }

    /// <summary>관리 기록 화면(2026-12-30 사용자, 홈 카드에서 옮김): 모든 부서, 최신순.</summary>
    public const int LogRows = 100;
    public async Task<IReadOnlyList<PlatformLog>> LogsAsync(string actor, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(actor);
        if (!await AccountService.IsActivePlatformAdminAsync(ctx, actor, ct))
            throw new UnauthorizedAccessException("플랫폼 관리자만 볼 수 있어요.");
        var tenants = await ctx.Tenants.AsNoTracking().Select(t => new { t.Id, t.Name }).ToListAsync(ct);
        var logs = await (from l in ctx.AuditLogs
                          join a in ctx.Users on l.ActorUserName equals a.UserName
                          orderby l.OccurredUtc descending, l.Id descending
                          select new { l.OccurredUtc, DisplayName = AppUser.FullName(a.LastName, a.FirstName), a.Id, l.TenantId, l.Action, l.Detail }).Take(LogRows).ToListAsync(ct);
        var supers = (await (from ur in ctx.UserRoles join r in ctx.IdentityRoleRows on ur.RoleId equals r.Id where r.Name == IdentityRoles.SuperAdmin select ur.UserId).ToListAsync(ct)).ToHashSet();
        return logs.Select(l => new PlatformLog(l.OccurredUtc, supers.Contains(l.Id) ? $"{l.DisplayName}(운영자)" : l.DisplayName,
            tenants.FirstOrDefault(t => t.Id == l.TenantId)?.Name, LogText(l.Action, l.Detail))).ToList();
    }

    public static string LogText(string action, string? detail) => action switch
    {
        "PromotionApproved" => "진급 승인",
        ChallengeBible.Web.Auth.ClaudeLogin.LogAction => "클로드 로그인",
        BrandingService.LogAction or SeasonService.LogAction => detail ?? "",
        PraiseService.LogAction => $"찬송가 삭제 · {detail}",
        OpsService.MigrateAction => $"마이그레이션 적용 · {detail}",
        PlatformAccountService.ResetPasswordAction => $"임시 비밀번호 발급 · {Target(detail)}",
        PasswordRecoveryService.SelfResetAction => $"본인 비밀번호 찾기 · {Target(detail)}",
        PlatformAccountService.ResetMarksAction => $"성경 읽음 · 책갈피 초기화 · {Target(detail)}",
        MissionDayDeleteService.LogAction => $"성경미션 하루 기록 삭제 · {Target(detail)}",
        PlatformAccountService.MoveDeptAction => $"부서 바로 옮기기 · {Target(detail)}",
        _ => detail is null ? action : $"{action} · {detail}",
    };

    /// <summary>"account=12 박지은(…)" 에서 앞의 기계용 표시를 뗀다.</summary>
    private static string Target(string? detail) =>
        detail is null ? "" : detail.StartsWith("account=") && detail.IndexOf(' ') is > 0 and var i ? detail[(i + 1)..] : detail;

    /// <summary>앞으로 14일 공용 콘텐츠 빈 칸(종류별)과 공개 전 초안 목록. 고르기는 미션 화면과 같다(공용 공개본만 보인다).</summary>
    private static async Task<(List<(DateOnly Date, string Label)> Empty, List<string> Drafts, string DraftHref)> CommonContentAsync(AppDbContext ctx, DateOnly today, CancellationToken ct)
    {
        var last = today.AddDays(SoonDays - 1);
        var words = await ctx.DailyWords.AsNoTracking().Where(w => w.TenantId == null && w.IsCurrent && w.ExposeDate >= today)
            .Select(w => new { w.ExposeDate, Status = ContentStatus.Published }).ToListAsync(ct);   // 말씀은 초안이 없다(ADR 0161)
        var quizzes = await ctx.DailyQuizzes.AsNoTracking().Where(q => q.TenantId == null && q.IsCurrent && q.ExposeDate >= today)
            .Select(q => new { q.ExposeDate, q.Status }).ToListAsync(ct);
        var prayers = await ctx.DailyPrayers.AsNoTracking().Where(p => p.TenantId == null && p.IsCurrent && p.DayNo != null)
            .Select(p => new { DayNo = (int)p.DayNo!, p.Status }).ToListAsync(ct);
        var verses = await ctx.WeeklyVerses.AsNoTracking().Where(v => v.TenantId == null && v.IsCurrent && v.WeekNo != null)
            .Select(v => new { WeekNo = (int)v.WeekNo!, v.Status }).ToListAsync(ct);
        static bool Pub(string s) => s == ContentStatus.Published;

        var empty = new List<(DateOnly, string)>();
        for (var d = today; d <= last; d = d.AddDays(1))
        {
            var day = d;
            if (!words.Any(w => w.ExposeDate == day && Pub(w.Status))) empty.Add((d, "말씀"));
            if (!quizzes.Any(q => q.ExposeDate == day && Pub(q.Status))) empty.Add((d, "퀴즈"));
            if (!prayers.Any(p => p.DayNo == day.Day && Pub(p.Status))) empty.Add((d, "기도"));
            var wk = Week.Of(d, Rules.WeekStart).NumberInYear;
            if (!verses.Any(v => v.WeekNo == wk && Pub(v.Status))) empty.Add((d, "암송"));
        }

        var drafts = new List<string>();
        var draftHref = "/platform/content/word/check";
        var qd = quizzes.Where(q => !Pub(q.Status)).Select(q => q.ExposeDate).Order().ToList();
        if (qd.Count > 0) drafts.Add($"퀴즈 {qd.Count}건({qd[0]:M'/'d}~)");
        if (qd.Count > 0) draftHref = $"/platform/content/quiz/check?month={qd[0]:yyyy-MM}&date={qd[0]:yyyy-MM-dd}";
        var pd = prayers.Where(p => !Pub(p.Status) && !prayers.Any(x => x.DayNo == p.DayNo && Pub(x.Status))).ToList();
        if (pd.Count > 0) drafts.Add($"기도 {pd.Count}건");
        if (pd.Count > 0 && qd.Count == 0) draftHref = $"/platform/content/prayer?no={pd.Min(p => p.DayNo)}";
        var vd = verses.Where(v => !Pub(v.Status) && !verses.Any(x => x.WeekNo == v.WeekNo && Pub(x.Status))).ToList();
        if (vd.Count > 0) drafts.Add($"암송 {vd.Count}건");
        if (vd.Count > 0 && drafts.Count == 1) draftHref = $"/platform/content/recite?no={vd.Min(v => v.WeekNo)}";
        return (empty, drafts, draftHref);
    }
}
