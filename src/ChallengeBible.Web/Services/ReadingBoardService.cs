using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Tenancy;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

public sealed record BoardMember(string UserName, string Name, string Badge, IReadOnlyList<string> Roles, int RoundNo, int Completed,
    int ReadChapters, double Percent, byte? LastBook, short? LastChapter, DateTime? LastUtc, int? DaysAgo, bool Me);

public sealed record ReadingBoard(bool Public, bool CanSee, int Members, int Readers, int Finishers, double AvgPercent, int TotalCompleted,
    int ReadThisWeek, DateOnly Today, IReadOnlyList<BoardMember> Rows, IReadOnlyList<BoardMember> HallOfFame);

/// <summary>
/// 통독 참여자 현황(R-159, 0041) · 관리자 통독 현황(0040 규칙 7). 점수는 없고 진도율만(R-157).
/// 보이는 사람: 이 부서의 승인 소속원뿐(앱에서 소속으로 거르고, DB 는 sec.fn_ReadingRead 가 한 번 더 막는다).
/// 부서가 공개를 끄면 관리자 · 교사만 본다. 통독 기록은 계정에 붙어 다른 부서에서 읽은 것도 함께 보인다(0040).
/// </summary>
public sealed class ReadingBoardService(IAppDb db, TenantContext tenant, Infrastructure.Tenancy.RequestScope scope, TenantClock clock)
{
    public bool IsStaff => tenant.IsStaff;

    public async Task<ReadingBoard> GetAsync(CancellationToken ct = default)
    {
        var t = tenant.Current;
        var today = clock.Today(t.TimeZoneId);
        var canSee = t.ReadingBoardPublic || IsStaff;
        await using var ctx = db.Create();

        var adminIds = await DeptMembership.AdminIdsAsync(ctx, ct);
        var members = (await DeptMembership.PeopleAsync(ctx, ct)).Select(p => new { Id = p.UserName, DisplayName = p.Name, GroupLabel = (string?)null, Roles = UserRole.ScreenRoles(p.RoleCode, adminIds.Contains(p.UserId)).Where(r => r != Infrastructure.Data.Roles.Participant || UserRole.KindOf(p.RoleCode) == UserRoleKind.Student).ToList() }).ToList();
        if (!canSee) return new(t.ReadingBoardPublic, false, members.Count, 0, 0, 0, 0, 0, today, [], []);

        var ids = members.Select(m => m.Id).ToList();
        // 통독 표는 계정 범위라 앱 전역 필터가 "본인만"이다. 여기서만 끄고, 위에서 고른 이 부서 승인 소속원으로 직접 거른다.
        var rounds = await ctx.ReadingRounds.IgnoreQueryFilters().AsNoTracking().Where(r => ids.Contains(r.UserName))
            .Select(r => new { r.UserName, r.RoundNo, r.CompletedAt, r.ClosedAt }).ToListAsync(ct);
        var open = rounds.Where(r => r.CompletedAt == null && r.ClosedAt == null).ToDictionary(r => r.UserName, r => r.RoundNo);
        var reads = await ctx.ReadingChapterReads.IgnoreQueryFilters().AsNoTracking().Where(c => ids.Contains(c.UserName))
            .Select(c => new { c.UserName, c.RoundNo, c.BookId, c.Chapter, c.ReadAt }).ToListAsync(ct);
        var weekStart = today.AddDays(-(int)today.DayOfWeek);
        DateOnly Local(DateTime utc) => TenantClock.ToTenantDate(new DateTimeOffset(DateTime.SpecifyKind(utc, DateTimeKind.Utc)), t.TimeZoneId);

        var me = scope.UserName;
        var rows = members.Select(m =>
        {
            var roundNo = open.GetValueOrDefault(m.Id, rounds.Where(r => r.UserName == m.Id).Select(r => r.RoundNo).DefaultIfEmpty(0).Max());
            var mine = reads.Where(r => r.UserName == m.Id && r.RoundNo == roundNo).ToList();
            var last = reads.Where(r => r.UserName == m.Id).OrderByDescending(r => r.ReadAt).FirstOrDefault();
            return new BoardMember(m.Id, m.DisplayName, Badge(m.GroupLabel, m.Roles), m.Roles, roundNo,
                rounds.Count(r => r.UserName == m.Id && r.CompletedAt != null), mine.Count,
                ReadingSummary.Percent(mine.Count, ReadingService.TotalChapters),
                last?.BookId, last?.Chapter, last?.ReadAt, last is null ? null : today.DayNumber - Local(last.ReadAt).DayNumber, m.Id == me);
        }).ToList();

        var readers = rows.Where(r => r.RoundNo > 0).ToList();
        var thisWeek = reads.Where(r => Local(r.ReadAt) >= weekStart).Select(r => r.UserName).Distinct().Count();
        var hall = rows.Where(r => r.Completed > 0).OrderByDescending(r => r.Completed).ThenBy(r => r.Name).ToList();
        return new(t.ReadingBoardPublic, true, members.Count, readers.Count, hall.Count,
            readers.Count == 0 ? 0 : Math.Round(readers.Average(r => r.Percent), 1), rows.Sum(r => r.Completed), thisWeek, today, rows, hall);
    }

    /// <summary>
    /// 통독 참여자 현황 화면(확정 시안 「통독 참여자 현황」 PC · 모바일, 2026-11-28): 이 부서 승인 소속원 중 **한 장이라도 읽은 사람**(어느 회차든 장 읽음 기록이나 완독 회차가 있는 사람 — 옮겨 온 완독은 장 기록이 없을 수 있다, ADR 0169)만.
    /// 진도 = 지금 회차에서 읽은 장 수(구약 · 신약). 새 회차를 막 시작해 0장이어도 지난 기록이 있으면 보인다. 공개를 끄면 관리자 · 교사만 본다(R-159) — CanSee 가 false 면 Rows 는 비어 있다.
    /// </summary>
    public async Task<(bool CanSee, IReadOnlyList<BoardEntry> Rows, DateOnly Today)> PeopleAsync(BoardProfileService profiles, CancellationToken ct = default)
    {
        var t = tenant.Current;
        var today = clock.Today(t.TimeZoneId);
        if (!(t.ReadingBoardPublic || IsStaff)) return (false, [], today);
        await using var ctx = db.Create();
        var members = await DeptMembership.PeopleAsync(ctx, ct);
        var ids = members.Select(m => m.UserName).ToList();
        // 통독 표는 계정 범위라 앱 전역 필터가 "본인만"이다. 여기서만 끄고, 이 부서 승인 소속원으로 직접 거른다.
        var rounds = await ctx.ReadingRounds.IgnoreQueryFilters().AsNoTracking().Where(r => ids.Contains(r.UserName))
            .Select(r => new { r.UserName, r.RoundNo, r.CompletedAt, r.ClosedAt }).ToListAsync(ct);
        var reads = (await ctx.ReadingChapterReads.IgnoreQueryFilters().AsNoTracking().Where(c => ids.Contains(c.UserName))
            .Select(c => new { c.UserName, c.RoundNo, c.BookId, c.Chapter, c.ReadAt }).ToListAsync(ct)).ToLookup(c => c.UserName);
        var open = rounds.Where(r => r.CompletedAt == null && r.ClosedAt == null).ToDictionary(r => r.UserName, r => r.RoundNo);
        DateOnly Local(DateTime utc) => TenantClock.ToTenantDate(new DateTimeOffset(DateTime.SpecifyKind(utc, DateTimeKind.Utc)), t.TimeZoneId);
        var profile = await profiles.ProfilesAsync(ctx, members, ct);

        var me = scope.UserName;
        var rows = new List<BoardEntry>();
        foreach (var m in members)
        {
            var all = reads[m.UserName].ToList();
            var ends = rounds.Where(r => r.UserName == m.UserName && r.CompletedAt != null).Select(r => Local(r.CompletedAt!.Value)).ToList();   // 옮겨 온 완독은 장 기록이 없을 수 있다(ADR 0169)
            if (all.Count == 0 && ends.Count == 0) continue;   // 한 장도 안 읽은 사람은 보이지 않는다
            var roundNo = open.TryGetValue(m.UserName, out var o) ? o : rounds.Where(r => r.UserName == m.UserName).Select(r => r.RoundNo).DefaultIfEmpty(0).Max();
            var chapters = all.Where(r => r.RoundNo == roundNo).Select(r => (r.BookId, r.Chapter)).Distinct().ToList();
            var days = all.Select(r => Local(r.ReadAt)).ToHashSet();
            var (kind, meta) = profile[m.UserName];
            // 이름 아래 「3회차 · 2독 완료」(R-311, 2026-12-26 사용자). 열린 회차가 없으면 회차 기록 화면처럼 다음 번호
            var showNo = open.TryGetValue(m.UserName, out var no) ? no : roundNo + 1;
            var label = ends.Count > 0 ? $"{showNo}회차 · {ends.Count}독 완료" : $"{showNo}회차";
            rows.Add(new BoardEntry(m.Name, kind, meta, chapters.Count(c => c.BookId <= 39), chapters.Count(c => c.BookId >= 40), days.Concat(ends).Max(), BoardStreak.Of(days, today), m.UserName == me, m.UserName, label));
        }
        return (true, rows.OrderByDescending(r => r.Done).ThenBy(r => r.Name).ToList(), today);
    }

    /// <summary>부서의 "통독 참여자 현황 공개" 켜고 끄기(관리자만 — 부르는 화면이 검사한다).</summary>
    public async Task SetPublicAsync(bool on, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        var t = await ctx.Tenants.SingleAsync(x => x.Id == tenant.Current.Id, ct);
        t.ReadingBoardPublic = on;
        await ctx.SaveChangesAsync(ct);
    }

    /// <summary>반 이름이 있으면 반, 없으면 역할(교사 · 관리자처럼 여럿이면 함께).</summary>
    public static string Badge(string? group, IReadOnlyList<string> roles)
    {
        if (!string.IsNullOrWhiteSpace(group)) return group;
        var names = new[] { (Roles.Teacher, "교사"), (Roles.TenantAdmin, "관리자"), (Roles.Guardian, "보호자"), (Roles.Participant, "참여자") }
            .Where(x => roles.Contains(x.Item1)).Select(x => x.Item2).ToList();
        return names.Count == 0 ? "소속원" : string.Join(" · ", names.Take(2));
    }

    public static string Ago(int days) => days switch { <= 0 => "오늘", 1 => "어제", _ => $"{days}일 전" };

    /// <summary>이름 찾기 + 정렬: 진도율순(완독 횟수 → 이번 회차 장 수) 또는 최근순(마지막으로 읽은 때).</summary>
    public static IEnumerable<BoardMember> Sort(IEnumerable<BoardMember> rows, string sort, string? q)
    {
        var f = string.IsNullOrWhiteSpace(q) ? rows : rows.Where(r => r.Name.Contains(q.Trim()));
        return sort == "recent"
            ? f.OrderByDescending(r => r.LastUtc ?? DateTime.MinValue).ThenBy(r => r.Name)
            : f.OrderByDescending(r => r.Completed).ThenByDescending(r => r.ReadChapters).ThenByDescending(r => r.LastUtc ?? DateTime.MinValue).ThenBy(r => r.Name);
    }
}
