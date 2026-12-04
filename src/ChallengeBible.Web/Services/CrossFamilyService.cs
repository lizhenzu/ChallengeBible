using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace ChallengeBible.Web.Services;

/// <summary>다른 부서 팀원: 이름 · 부서(짧은 이름) · 역할 코드. 점수 · 기록은 따로(팀보기방에서만).</summary>
public sealed record ForeignPerson(string UserName, string Name, int TenantId, string Dept, string? RoleCode);
/// <summary>미션 기록 한 줄(다른 부서 팀원의 팀 점수 · 팀보기방용).</summary>
public sealed record CrossAct(string UserName, DateOnly Date, int Points, string MissionItem);
/// <summary>다른 부서 사람 찾기 결과(R-389): 이름 · 부서 · 역할만.</summary>
public sealed record CrossPerson(string UserName, string Name, string Dept, string Role);
/// <summary>다른 부서 팀에서 받은 초대(R-388).</summary>
public sealed record CrossInvite(int InviteId, string Dept, string TeamName, string InvitedBy, string Relation, IReadOnlyList<FamilySearchMember> Members, bool Friend, DateTime CreatedAt);

/// <summary>
/// 부서를 넘는 가족팀(ADR 0154, R-388 ~ R-392). 시스템 연결(ISystemDb)로 부서를 넘어 읽고 쓰는 곳은 이 서비스 하나다(설계 3. 격리).
/// 돌려주는 것은 같은 팀원에 대한 것뿐이다: 다른 부서 팀원의 이름 · 부서 · 관계, 팀 점수에 쓸 기록(팀보기방 · 팀 합계에서만 쓴다),
/// 정확한 이름으로 찾은 사람(이름 · 부서 · 역할만), 내가 받은 초대. 주인공을 정하고, 주인공 부서가 바뀌면 팀을 그 부서로 옮긴다(이사).
/// </summary>
public sealed class CrossFamilyService(ISystemDb systemDb, TimeProvider time)
{
    public const string MovedAction = "FamilyTeamMoved";
    private const int SearchMax = 20;

    private sealed record Home(int TenantId, string Dept, int Order, string? RoleCode, string Name, string TimeZoneId);

    /// <summary>사람마다 소속 부서 하나(임시 · 정지 부서는 빼고). prefer 부서에 소속이 있으면 그 부서.</summary>
    private static async Task<Dictionary<string, Home>> HomesAsync(AppDbContext sys, IReadOnlyCollection<string> names, int? prefer, CancellationToken ct)
    {
        if (names.Count == 0) return [];
        var rows = await (from d in sys.DeptRoles
                          join u in sys.Users on d.UserId equals u.Id
                          join t in sys.Tenants on d.TenantId equals t.Id
                          where names.Contains(u.UserName!) && !t.IsLobby && t.Status == TenantStatus.Active
                          select new { u.UserName, u.LastName, u.FirstName, d.TenantId, d.RoleCode, t.Name, t.SortOrder, t.TimeZoneId }).ToListAsync(ct);
        return rows.GroupBy(r => r.UserName!).ToDictionary(g => g.Key, g =>
        {
            var r = g.OrderBy(x => x.TenantId == prefer ? 0 : 1).ThenBy(x => x.TenantId).First();
            return new Home(r.TenantId, MessageService.ShortDept(r.Name, false), r.SortOrder, r.RoleCode, AppUser.FullName(r.LastName, r.FirstName), r.TimeZoneId);
        });
    }

    /// <summary>here 부서에 소속이 없는 사람들(다른 부서 팀원)의 이름 · 부서.</summary>
    public async Task<Dictionary<string, ForeignPerson>> ForeignAsync(int here, IReadOnlyCollection<string> userNames, CancellationToken ct = default)
    {
        if (userNames.Count == 0) return [];
        await using var sys = systemDb.Create("family");
        var local = (await (from d in sys.DeptRoles join u in sys.Users on d.UserId equals u.Id
                            where d.TenantId == here && userNames.Contains(u.UserName!) select u.UserName!).ToListAsync(ct)).ToHashSet();
        var rest = userNames.Where(u => !local.Contains(u)).ToList();
        return (await HomesAsync(sys, rest, null, ct)).ToDictionary(x => x.Key, x => new ForeignPerson(x.Key, x.Value.Name, x.Value.TenantId, x.Value.Dept, x.Value.RoleCode));
    }

    /// <summary>다른 부서 팀원의 미션 기록(어느 부서 것이든). 팀 합계 · 팀보기방에만 쓴다 — 부르는 쪽이 같은 팀원만 넘긴다.</summary>
    public async Task<List<CrossAct>> ActsAsync(IReadOnlyCollection<string> userNames, DateOnly from, DateOnly to, CancellationToken ct = default)
    {
        if (userNames.Count == 0 || from > to) return [];
        await using var sys = systemDb.Create("family");
        return (await sys.MissionActivities.AsNoTracking().Where(a => userNames.Contains(a.UserName) && a.MissionDate >= from && a.MissionDate <= to)
                .Select(a => new { a.UserName, a.MissionDate, a.Points, a.MissionItem }).ToListAsync(ct))
            .Select(a => new CrossAct(a.UserName, a.MissionDate, a.Points, a.MissionItem)).ToList();
    }

    /// <summary>내 팀이 있는 부서(어느 부서 팀이든). 없으면 null.</summary>
    public async Task<(int TenantId, string Slug)?> TeamHomeAsync(string userName, CancellationToken ct = default)
    {
        await using var sys = systemDb.Create(userName);
        var row = await (from m in sys.FamilyMembers
                         join t in sys.FamilyTeams on new { m.TenantId, Id = m.FamilyTeamId } equals new { t.TenantId, t.Id }
                         join d in sys.Tenants on t.TenantId equals d.Id
                         where m.UserName == userName && m.IsActive && t.IsActive && d.Status == TenantStatus.Active
                         select new { t.TenantId, d.Slug }).FirstOrDefaultAsync(ct);
        return row is null ? null : (row.TenantId, row.Slug);
    }

    /// <summary>
    /// 가족팀 손님(R-388): 이 부서에 소속은 없지만 이 부서 팀의 구성원이면, 팀보기방에서 쓸 내 역할 코드(내 부서의 것)를 돌려준다. 아니면 null.
    /// </summary>
    public async Task<(bool Guest, string? RoleCode)> GuestAsync(string userName, int tenantId, CancellationToken ct = default)
    {
        await using var sys = systemDb.Create(userName);
        var inTeam = await (from m in sys.FamilyMembers
                            join t in sys.FamilyTeams on new { m.TenantId, Id = m.FamilyTeamId } equals new { t.TenantId, t.Id }
                            where m.TenantId == tenantId && m.UserName == userName && m.IsActive && t.IsActive
                            select m.Id).AnyAsync(ct);
        if (!inTeam) return (false, null);
        var home = (await HomesAsync(sys, [userName], null, ct)).GetValueOrDefault(userName);
        return home is null ? (false, null) : (true, home.RoleCode);
    }

    /// <summary>R-389: 다른 부서에서 이름이 정확히 같은 사람(임시 부서 빼고, 팀이 없고, 가족팀에 들 수 있는 사람). 이름 · 부서 · 역할만.</summary>
    public async Task<List<CrossPerson>> ExactAsync(string? name, int here, CancellationToken ct = default)
    {
        var word = name?.Trim();
        if (string.IsNullOrEmpty(word)) return [];
        await using var sys = systemDb.Create("family");
        var rows = await (from d in sys.DeptRoles
                          join u in sys.Users on d.UserId equals u.Id
                          join t in sys.Tenants on d.TenantId equals t.Id
                          where d.TenantId != here && !t.IsLobby && t.Status == TenantStatus.Active
                          select new { u.UserName, u.LastName, u.FirstName, d.RoleCode, t.Name }).ToListAsync(ct);
        var hits = rows.Where(r => AppUser.FullName(r.LastName, r.FirstName) == word && UserRole.CanJoinFamily(UserRole.KindOf(r.RoleCode))).ToList();
        if (hits.Count == 0) return [];
        var ids = hits.Select(h => h.UserName!).Distinct().ToList();
        var here2 = (await (from d in sys.DeptRoles join u in sys.Users on d.UserId equals u.Id where d.TenantId == here && ids.Contains(u.UserName!) select u.UserName!).ToListAsync(ct)).ToHashSet();
        var taken = (await sys.FamilyMembers.Where(m => m.IsActive && ids.Contains(m.UserName)).Select(m => m.UserName).ToListAsync(ct)).ToHashSet();
        return hits.Where(h => !taken.Contains(h.UserName!) && !here2.Contains(h.UserName!))
            .GroupBy(h => h.UserName!).Select(g => g.First())
            .Select(h => new CrossPerson(h.UserName!, word, MessageService.ShortDept(h.Name, false), UserRole.LabelOf(UserRole.KindOf(h.RoleCode))))
            .Take(SearchMax).ToList();
    }

    /// <summary>다른 부서(임시 · 정지 아님) 소속이 있는 사람의 역할 종류. 소속이 없으면 null.</summary>
    public async Task<UserRoleKind?> KindAsync(string userName, CancellationToken ct = default)
    {
        await using var sys = systemDb.Create("family");
        var home = (await HomesAsync(sys, [userName], null, ct)).GetValueOrDefault(userName);
        return home is null ? null : UserRole.KindOf(home.RoleCode);
    }

    /// <summary>R-388: here 가 아닌 부서의 팀에서 내가 받은 초대(멈춘 · 이사 간 팀 것은 빼고).</summary>
    public async Task<List<CrossInvite>> InvitesForAsync(string userName, int here, CancellationToken ct = default)
    {
        await using var sys = systemDb.Create(userName);
        var rows = await sys.FamilyRequests.AsNoTracking().Where(q => q.TargetUserName == userName && q.Kind == FamilyRequest.Invite && q.TenantId != here).OrderBy(q => q.Id).ToListAsync(ct);
        var list = new List<CrossInvite>();
        foreach (var q in rows)
        {
            var t = await sys.FamilyTeams.AsNoTracking().Include(x => x.Members).SingleOrDefaultAsync(x => x.TenantId == q.TenantId && x.Id == q.FamilyTeamId && x.IsActive, ct);
            if (t is null || !t.Members.Any(m => m.IsActive)) continue;
            var dept = await sys.Tenants.Where(x => x.Id == t.TenantId).Select(x => x.Name).SingleAsync(ct);
            var ids = t.Members.Where(m => m.IsActive).Select(m => m.UserName).Append(q.FromUserName).Distinct().ToList();
            var names = await NamesAsync(sys, ids, ct);
            var members = t.Members.Where(m => m.IsActive).OrderBy(m => m.SortOrder).Select(m => new FamilySearchMember(names.GetValueOrDefault(m.UserName, m.UserName), m.Relation, m.UserName == t.CreatorUserName)).ToList();
            var friend = t.TeamType == TeamTypes.Friend;
            list.Add(new CrossInvite(q.Id, MessageService.ShortDept(dept, false), FamilyTeamService.DisplayName(t.Name, members.Select(m => (m.Name, m.Relation)).ToList(), friend),
                names.GetValueOrDefault(q.FromUserName, q.FromUserName), FamilyRelation.FromKey(q.RelationKey), members, friend, q.CreatedAt));
        }
        return list;
    }

    private static async Task<Dictionary<string, string>> NamesAsync(AppDbContext sys, List<string> ids, CancellationToken ct) =>
        (await sys.Users.AsNoTracking().Where(u => ids.Contains(u.UserName!)).Select(u => new { u.UserName, u.LastName, u.FirstName }).ToListAsync(ct))
            .ToDictionary(u => u.UserName!, u => AppUser.FullName(u.LastName, u.FirstName));

    /// <summary>R-388: 다른 부서 팀의 초대를 본인이 수락한다(가족팀만). 들어간 뒤 주인공 · 이사를 정한다.</summary>
    public async Task<FamilyError> AcceptInviteAsync(string userName, UserRoleKind kind, int inviteId, string relation, CancellationToken ct = default)
    {
        int teamId;
        await using (var sys = systemDb.Create(userName))
        {
            var invite = await sys.FamilyRequests.SingleOrDefaultAsync(i => i.Id == inviteId && i.TargetUserName == userName && i.Kind == FamilyRequest.Invite, ct);
            if (invite is null) return FamilyError.NotFound;
            var team = await sys.FamilyTeams.Include(t => t.Members).SingleOrDefaultAsync(t => t.TenantId == invite.TenantId && t.Id == invite.FamilyTeamId && t.IsActive, ct);
            if (team is null || !team.Members.Any(m => m.IsActive)) return FamilyError.NotFound;
            if (team.TeamType == TeamTypes.Friend) return FamilyError.NotFound;   // 친구팀은 부서를 넘지 않는다(R-389)
            if (!FamilyRelation.All.Contains(relation)) return FamilyError.BadRelation;
            if (!UserRole.CanJoinFamily(kind)) return FamilyError.NotAllowed;
            if (!UserRole.RelationAllowed(kind, FamilyRelation.ToRole(relation))) return FamilyError.WrongRelation;
            if (await sys.FamilyMembers.AnyAsync(f => f.UserName == userName && f.IsActive, ct)) return FamilyError.AlreadyInTeam;
            var now = time.GetUtcNow().UtcDateTime;
            FamilyJoinService.Seat(team, userName, relation, now);
            sys.FamilyRequests.RemoveRange(await sys.FamilyRequests.Where(q => q.TargetUserName == userName).ToListAsync(ct));   // 받은 초대 · 낸 신청 모두(R-213)
            try { await sys.SaveChangesAsync(ct); }
            catch (DbUpdateException) { return FamilyError.AlreadyInTeam; }
            teamId = team.Id;
        }
        await SettleAsync(teamId, userName, ct);
        return FamilyError.None;
    }

    /// <summary>다른 부서 팀의 초대를 본인이 거절한다.</summary>
    public async Task<FamilyError> RejectInviteAsync(string userName, int inviteId, CancellationToken ct = default)
    {
        await using var sys = systemDb.Create(userName);
        var invite = await sys.FamilyRequests.SingleOrDefaultAsync(i => i.Id == inviteId && i.TargetUserName == userName && i.Kind == FamilyRequest.Invite, ct);
        if (invite is null) return FamilyError.NotFound;
        sys.FamilyRequests.Remove(invite);
        await sys.SaveChangesAsync(ct);
        return FamilyError.None;
    }

    /// <summary>주인공 후보(R-390): 학생 중 가장 어린 부서(부서 순서, 같으면 부서 번호)의 학생들. 학생이 없으면 빈 목록.</summary>
    private static List<string> Candidates(IReadOnlyList<string> members, Dictionary<string, Home> homes)
    {
        var students = members.Where(u => homes.TryGetValue(u, out var h) && UserRole.KindOf(h.RoleCode) == UserRoleKind.Student).ToList();
        if (students.Count == 0) return [];
        var min = students.Select(u => (homes[u].Order, homes[u].TenantId)).Min();
        return students.Where(u => (homes[u].Order, homes[u].TenantId) == min).ToList();
    }

    /// <summary>팀의 주인공과, 방장이 고를 수 있는 같은 부서 후보(2명 이상일 때만 고른다, 결정 22).</summary>
    public async Task<(string? Hero, IReadOnlyList<string> Choices)> HeroAsync(int teamId, CancellationToken ct = default)
    {
        await using var sys = systemDb.Create("family");
        var team = await sys.FamilyTeams.AsNoTracking().Include(t => t.Members).SingleOrDefaultAsync(t => t.Id == teamId && t.IsActive, ct);
        if (team is null || team.TeamType == TeamTypes.Friend) return (null, []);
        var members = team.Members.Where(m => m.IsActive).Select(m => m.UserName).ToList();
        var cands = Candidates(members, await HomesAsync(sys, members, team.TenantId, ct));
        if (cands.Count == 0) return (null, []);
        var hero = team.HeroUserName is { } h && cands.Contains(h) ? h : cands[0];
        return (hero, cands.Count > 1 ? cands : []);
    }

    /// <summary>방장이 같은 부서 후보 중에서 주인공을 고른다(결정 22). 고를 수 없는 사람이면 NotFound.</summary>
    public async Task<FamilyError> ChooseHeroAsync(string actor, int teamId, string hero, CancellationToken ct = default)
    {
        await using (var sys = systemDb.Create(actor))
        {
            var team = await sys.FamilyTeams.Include(t => t.Members).SingleOrDefaultAsync(t => t.Id == teamId && t.IsActive, ct);
            if (team is null) return FamilyError.NotFound;
            if (team.CreatorUserName != actor) return FamilyError.NotCreator;
            var members = team.Members.Where(m => m.IsActive).Select(m => m.UserName).ToList();
            if (!Candidates(members, await HomesAsync(sys, members, team.TenantId, ct)).Contains(hero)) return FamilyError.NotFound;
            team.HeroUserName = hero;
            team.UpdateDT = time.GetUtcNow().UtcDateTime;
            await sys.SaveChangesAsync(ct);
        }
        await SettleAsync(teamId, actor, ct);
        return FamilyError.None;
    }

    /// <summary>
    /// 주인공을 정하고(R-390), 주인공 부서가 팀의 부서와 다르면 팀을 옮긴다(R-392). 구성원이 바뀐 뒤마다 부른다(여러 번 불러도 같다).
    /// 학생이 없으면 주인공 없이 그대로 둔다(결정 27). 친구팀은 부서를 넘지 않으니 하지 않는다.
    /// </summary>
    public async Task SettleAsync(int teamId, string actor, CancellationToken ct = default)
    {
        await using var sys = systemDb.Create(actor);
        var team = await sys.FamilyTeams.Include(t => t.Members).SingleOrDefaultAsync(t => t.Id == teamId && t.IsActive, ct);
        if (team is null || team.TeamType == TeamTypes.Friend) return;
        var members = team.Members.Where(m => m.IsActive).Select(m => m.UserName).ToList();
        var homes = await HomesAsync(sys, members, team.TenantId, ct);
        var cands = Candidates(members, homes);
        if (cands.Count == 0)
        {
            if (team.HeroUserName is not null) { team.HeroUserName = null; await sys.SaveChangesAsync(ct); }
            return;
        }
        var hero = team.HeroUserName is { } h && cands.Contains(h) ? h : cands[Random.Shared.Next(cands.Count)];
        team.HeroUserName = hero;
        var target = homes[hero];
        if (target.TenantId == team.TenantId) { await sys.SaveChangesAsync(ct); return; }
        await MoveAsync(sys, team, target, actor, ct);
    }

    /// <summary>
    /// 팀 이사(R-392, 설계 2-2): 새 부서에 새 팀 줄(점수는 오늘부터, CountFrom), 구성원 · 걸린 초대 · 신청을 옮기고,
    /// 옛 줄은 지우지 않고 멈춘 채 둔다(옛 부서의 시상 · 선물 기록이 그 줄을 가리킨다). 감사 로그를 남긴다.
    /// </summary>
    private async Task MoveAsync(AppDbContext sys, FamilyTeam team, Home target, string actor, CancellationToken ct)
    {
        var now = time.GetUtcNow().UtcDateTime;
        var to = target.TenantId;
        var baseName = team.AwardKey ?? team.Name;
        var key = baseName;
        for (var n = 2; await TakenAsync(sys, to, key, ct); n++) key = $"{baseName} ({n})";
        var name = team.Name != key && !await TakenAsync(sys, to, team.Name, ct) ? team.Name : key;
        var moved = team.Members.Where(m => m.IsActive).OrderBy(m => m.SortOrder).ThenBy(m => m.Id).ToList();
        var requests = await sys.FamilyRequests.Where(q => q.TenantId == team.TenantId && q.FamilyTeamId == team.Id).ToListAsync(ct);

        await using IDbContextTransaction? tx = sys.Database.IsRelational() ? await sys.Database.BeginTransactionAsync(ct) : null;
        var nt = new FamilyTeam
        {
            TenantId = to, Name = name, AwardKey = key, CreatorUserName = team.CreatorUserName, TeamType = team.TeamType, HeroUserName = team.HeroUserName, Memo = team.Memo,
            CountFrom = TenantClock.ToTenantDate(time.GetUtcNow(), target.TimeZoneId), InsertDT = now, UpdateDT = now,
        };
        sys.FamilyTeams.Add(nt);
        sys.FamilyMembers.RemoveRange(team.Members);
        sys.FamilyRequests.RemoveRange(requests);
        sys.FamilyNotices.RemoveRange(await sys.FamilyNotices.Where(x => x.TenantId == team.TenantId && x.FamilyTeamId == team.Id).ToListAsync(ct));
        team.IsActive = false;
        team.MovedUtc = now;
        team.MovedToTenantId = to;
        team.UpdateDT = now;
        await sys.SaveChangesAsync(ct);   // 한 사람 한 팀(전역 유일) — 옛 자리를 먼저 지운다

        foreach (var m in moved)
            nt.Members.Add(new FamilyMember { TenantId = to, FamilyTeamId = nt.Id, UserName = m.UserName, RoleCode = m.RoleCode, SortOrder = m.SortOrder, IsActive = true,
                RelationCode = m.RelationCode, RelationLabel = m.RelationLabel, InsertDT = m.InsertDT, UpdateDT = now });
        foreach (var q in requests)
            sys.FamilyRequests.Add(new FamilyRequest { TenantId = to, FamilyTeamId = nt.Id, Kind = q.Kind, TargetUserName = q.TargetUserName, FromUserName = q.FromUserName, RelationKey = q.RelationKey, CreatedAt = q.CreatedAt });
        sys.AuditLogs.Add(new AuditLog { OccurredUtc = now, ActorUserName = actor, Action = MovedAction, TenantId = team.TenantId,
            Detail = $"가족팀 {team.Id} → 부서 {to} 팀 {nt.Id}(주인공 {team.HeroUserName}의 부서)" });
        await sys.SaveChangesAsync(ct);
        if (tx is not null) await tx.CommitAsync(ct);
    }

    private static async Task<bool> TakenAsync(AppDbContext sys, int tenantId, string name, CancellationToken ct) =>
        await sys.FamilyTeams.AnyAsync(t => t.TenantId == tenantId && (t.Name == name || t.AwardKey == name), ct)
        || await sys.TeamAwards.AnyAsync(a => a.TenantId == tenantId && a.AwardKey == name, ct);
}
