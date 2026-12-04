using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Web.Tenancy;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

public sealed record FamilySearchMember(string Name, string Relation, bool IsCreator = false);
/// <summary>찾기 결과(R-205): 팀 이름과 구성원 이름 · 역할만. 점수는 보이지 않는다. Seats = 친구팀의 남은 자리.</summary>
public sealed record FamilySearchHit(int TeamId, string Name, IReadOnlyList<FamilySearchMember> Members, bool Friend = false, int Seats = 0);
public sealed record FamilyMineMember(int MemberId, string Name, string Relation, int Points, bool Me, bool IsCreator = false)
{
    public string UserName { get; init; } = "";
}
public sealed record FamilyJoinRow(int RequestId, string Name, string Relation);
/// <summary>우리 팀. RawName = 사람이 지은 이름(비었으면 null). Pct = 지난 단계에서 다음 단계까지 온 정도.
/// Friend = 친구팀, IAmCreator = 내가 방장, Locked = 선물을 받은 팀(0093).</summary>
public sealed record FamilyMine(int TeamId, string Name, string? RawName, int Total, int? Next, double Pct,
    IReadOnlyList<FamilyMineMember> Members, IReadOnlyList<FamilyJoinRow> Requests, IReadOnlyList<FamilySentInvite> Sent,
    bool Friend = false, bool IAmCreator = false, bool Locked = false)
{
    public bool Full => Friend && Members.Count >= FamilyTeamService.FriendCapacity;
}
public sealed record FamilyPending(int RequestId, int TeamId, string TeamName, string Relation, bool Friend = false)
{
    /// <summary>신청한 때(UTC).</summary>
    public DateTime CreatedAt { get; init; }
}

/// <summary>알림 띠(2026-11-28 시안 JoinA): 팀원이 받은 합류 신청 한 줄. Block = 지금은 수락할 수 없는 까닭.</summary>
public enum JoinBlock { None, Locked, Full, OtherTeam }
public sealed record JoinBandRequest(int RequestId, string Name, string Relation, string When, JoinBlock Block);
/// <summary>신청자가 처음 보는 결과(합류 ACCEPTED · 거절 REJECTED). 결과 화면을 열면 지워진다.</summary>
public sealed record JoinBandResult(string Kind, string TeamName);
/// <summary>미션홈 · 팀보기 맨 위 알림 띠에 쓸 것 전부. 처리할 게 없으면 Any 가 false 라 띠가 없다.</summary>
public sealed record JoinBand(IReadOnlyList<JoinBandRequest> Requests, IReadOnlyList<FamilyReceivedInvite> Invites, FamilyPending? Pending, string PendingDate, JoinBandResult? Result)
{
    public static readonly JoinBand Empty = new([], [], null, "", null);
    public bool Any => Requests.Count > 0 || Invites.Count > 0 || Pending is not null || Result is not null;
}
/// <summary>우리 팀이 보내고 수락을 기다리는 초대(R-211).</summary>
public sealed record FamilySentInvite(int InviteId, string Name, string Relation);
/// <summary>내가 받은 초대(R-212). Relation = 초대한 사람이 고른 역할(처음 골라 둘 값). SnoozedToday = 오늘 "다음에 할래요"를 눌러 부서 홈 배너에서 숨김.</summary>
public sealed record FamilyReceivedInvite(int InviteId, string TeamName, string InvitedBy, string Relation, IReadOnlyList<FamilySearchMember> Members, bool SnoozedToday, bool Friend = false)
{
    /// <summary>이번 시즌 팀 점수(초대 화면 「팀 점수」).</summary>
    public int Points { get; init; }
    /// <summary>다른 부서 팀의 초대면 그 부서(ADR 0154, R-388).</summary>
    public string? Dept { get; init; }
}
/// <summary>초대할 수 있는 사람(R-211). 이름만 보인다.</summary>
public sealed record FamilyCandidate(string UserName, string Name)
{
    /// <summary>다른 부서 사람이면 「영아부 · 교사」(R-389, 이름이 정확히 같을 때만 나온다).</summary>
    public string? Dept { get; init; }
}
/// <summary>IsStudent = 친구팀을 만들고 들어갈 수 있다(R-221).</summary>
public sealed record FamilyState(bool Enabled, string? UserName, bool IsGuardian, FamilyMine? Mine, FamilyPending? Pending, IReadOnlyList<FamilyReceivedInvite> Invites, bool IsStudent = false);
/// <summary>미션 홈 입구. Name 이 null 이면 팀 없음(PendingTeam = 신청 중인 팀). 받은 초대는 여기에 싣지 않는다(부서 홈 배너, ADR 0084).</summary>
public sealed record FamilyEntry(string? Name, int Total, int? Next, double Pct, int Waiting, string? PendingTeam);

/// <summary>
/// 가족이 스스로 꾸리는 가족팀 · 친구팀(ADR 0083 · 0084 · 0093, R-204 ~ R-213 · R-221 ~ R-225). 이 부서 연결로 읽고 쓴다(전역 필터 + RLS).
/// 부르는 사람은 이 부서의 참여자여야 하고, 수락 · 거절 · 이름 바꾸기 · 초대는 그 팀의 활성 구성원만, 내보내기 · 방장 넘기기는 방장만,
/// 받은 초대의 수락 · 거절은 초대받은 본인만 한다. 친구팀은 학생만 · 2명까지 · 관계 없음. 선물을 받은 팀은 넣기 · 빼기 · 나가기가 막힌다.
/// 다른 부서 가족팀 확인(R-210)만 시스템 연결로 읽는다.
/// </summary>
public sealed class FamilyJoinService(IAppDb db, ISystemDb systemDb, RequestScope scope, TenantContext tenant, FamilyTeamService teams, TimeProvider time, CrossFamilyService? cross = null)
{
    private const int SearchMax = 20;
    private sealed record Me(string UserName, UserRoleKind Kind) { public bool IsGuardian => Kind != UserRoleKind.Student; }   // 교사 · 임원도 부모로(결정 24)

    private async Task<bool> EnabledAsync(CancellationToken ct) =>
        !tenant.IsLobby && tenant.Current.MissionEnabled && await teams.EnabledAsync(ct);   // R-172 · 0012

    private Task<Me?> MeAsync(AppDbContext ctx, CancellationToken ct)
    {
        if ((!tenant.IsApproved && !tenant.IsFamilyGuest) || scope.UserName is not { } me) return Task.FromResult<Me?>(null);   // 손님 = 다른 부서 팀원(R-388)
        return Task.FromResult<Me?>(new Me(me, UserRole.KindOf(tenant.RoleCode)));
    }

    /// <summary>R-210: 이 계정이 다른 부서의 가족팀에 들어 있는지.</summary>
    private async Task<bool> InOtherDeptAsync(string userName, CancellationToken ct) =>
        (await InOtherDeptAsync([userName], ct)).Count > 0;

    private async Task<HashSet<string>> InOtherDeptAsync(IReadOnlyList<string> accountIds, CancellationToken ct)
    {
        if (accountIds.Count == 0) return [];
        var here = tenant.Current.Id;
        await using var sys = systemDb.Create(scope.UserName ?? accountIds[0]);
        return [.. await sys.FamilyMembers.Where(f => f.IsActive && f.TenantId != here && accountIds.Contains(f.UserName)).Select(f => f.UserName).ToListAsync(ct)];
    }

    /// <summary>만들기 · 신청 앞 공통 검사. 친구팀이면 학생만이고 관계는 학생으로 정해진다.</summary>
    private async Task<(FamilyError Error, string Relation)> CheckFreeAsync(AppDbContext ctx, Me? me, string relation, bool friend, CancellationToken ct)
    {
        if (me is null) return (FamilyError.NotParticipant, "");
        if (friend)
        {
            if (!UserRole.CanJoinFriend(me.Kind)) return (FamilyError.FriendStudentOnly, "");
            relation = FamilyRelation.Student;
        }
        else
        {
            if (!FamilyRelation.All.Contains(relation)) return (FamilyError.BadRelation, "");
            if (!UserRole.CanJoinFamily(me.Kind)) return (FamilyError.NotAllowed, "");
            if (!UserRole.RelationAllowed(me.Kind, FamilyRelation.ToRole(relation))) return (FamilyError.WrongRelation, "");
        }
        if (await ctx.FamilyMembers.AnyAsync(f => f.UserName == me.UserName && f.IsActive, ct)) return (FamilyError.AlreadyInTeam, "");
        if (await ctx.FamilyRequests.AnyAsync(r => r.TargetUserName == me.UserName && r.Kind == FamilyRequest.Join, ct)) return (FamilyError.HasPending, "");
        if (await InOtherDeptAsync(me.UserName, ct)) return (FamilyError.InOtherDept, "");
        return (FamilyError.None, relation);
    }

    private static async Task<Dictionary<string, string>> NamesAsync(AppDbContext ctx, List<string> ids, CancellationToken ct) =>
        (await ctx.Users.AsNoTracking().Where(u => ids.Contains(u.UserName!)).Select(u => new { u.UserName, u.LastName, u.FirstName }).ToListAsync(ct))
            .ToDictionary(u => u.UserName!, u => AppUser.FullName(u.LastName, u.FirstName));

    /// <summary>팀 이름 재사용 금지(유년부): 지금 쓰는 이름 · 처음 이름(AwardKey) · 시상 기록에 남은 이름은 쓸 수 없다.</summary>
    internal static async Task<bool> NameTakenAsync(AppDbContext ctx, string name, CancellationToken ct) =>
        await ctx.FamilyTeams.AnyAsync(t => t.Name == name || t.AwardKey == name, ct)
        || await ctx.TeamAwards.AnyAsync(a => a.AwardKey == name, ct);

    /// <summary>이름을 비우면 "○○○네 가족팀" · "○○○네 친구팀"(겹치면 뒤에 번호).</summary>
    internal static async Task<string> AutoNameAsync(AppDbContext ctx, string userName, bool friend, CancellationToken ct)
    {
        var who = (await NamesAsync(ctx, [userName], ct)).GetValueOrDefault(userName, userName);
        var baseName = who + (friend ? "네 친구팀" : "네 가족팀");
        var name = baseName;
        for (var n = 2; await NameTakenAsync(ctx, name, ct); n++) name = $"{baseName} {n}";
        return name;
    }

    /// <summary>내가 활성 구성원인 활성 팀(구성원 포함). 없으면 null.</summary>
    private static async Task<FamilyTeam?> MyTeamAsync(AppDbContext ctx, Me me, CancellationToken ct)
    {
        var id = await ctx.FamilyMembers.Where(f => f.UserName == me.UserName && f.IsActive).Select(f => (int?)f.FamilyTeamId).SingleOrDefaultAsync(ct);
        return id is null ? null : await ctx.FamilyTeams.Include(t => t.Members).SingleOrDefaultAsync(t => t.Id == id && t.IsActive, ct);
    }

    private static bool IsFriend(FamilyTeam t) => t.TeamType == TeamTypes.Friend;
    private static int ActiveCount(FamilyTeam t) => t.Members.Count(m => m.IsActive);

    // ── 보기 ──

    public async Task<FamilyState> StateAsync(CancellationToken ct = default)
    {
        if (!await EnabledAsync(ct)) return new FamilyState(false, null, false, null, null, []);
        await using var ctx = db.Create();
        var me = await MeAsync(ctx, ct);
        if (me is null || !UserRole.CanJoinFamily(me.Kind)) return new FamilyState(true, null, false, null, null, []);   
        var (r, today) = await teams.RulesAsync(ct);
        var (all, season, _, _) = await teams.LoadTeamsAsync(ctx, today, ct);
        var locks = await FamilyTeamService.LockStagesAsync(ctx, all.Select(t => t.Team).ToList(), ct);

        FamilyMine? mine = null;
        var team = all.FirstOrDefault(t => t.Members.Any(m => m.Pid == me.UserName));
        var stages = await teams.StagesAsync(ctx, r, today.Year, ct);
        if (team.Team is not null)
        {
            var creator = team.Team.CreatorUserName;
            var members = team.Members.Select(m => new FamilyMineMember(m.M.Id, m.Name, m.M.Relation, season.GetValueOrDefault(m.Pid), m.Pid == me.UserName, m.Pid == creator) { UserName = m.Pid }).ToList();
            var total = members.Sum(m => m.Points);   // R-92
            var pendingRows = await ctx.FamilyRequests.AsNoTracking().Where(q => q.FamilyTeamId == team.Team.Id).OrderBy(q => q.Id).ToListAsync(ct);
            var who = await NamesAsync(ctx, pendingRows.Select(q => q.TargetUserName).ToList(), ct);
            var requests = pendingRows.Where(q => q.Kind == FamilyRequest.Join).Select(q => new FamilyJoinRow(q.Id, who.GetValueOrDefault(q.TargetUserName, q.TargetUserName), FamilyRelation.FromKey(q.RelationKey))).ToList();
            var sent = pendingRows.Where(q => q.Kind == FamilyRequest.Invite).Select(q => new FamilySentInvite(q.Id, who.GetValueOrDefault(q.TargetUserName, q.TargetUserName), FamilyRelation.FromKey(q.RelationKey))).ToList();
            var friend = IsFriend(team.Team);
            mine = new FamilyMine(team.Team.Id, FamilyTeamService.DisplayName(team.Team.Name, members.Select(m => (m.Name, m.Relation)).ToList(), friend),
                team.Team.Name, total, FamilyTeamService.Next(stages, total), FamilyTeamService.StagePct(stages, total), members, requests, sent,
                friend, creator == me.UserName, locks.ContainsKey(team.Team.Id));
        }

        var invites = new List<FamilyReceivedInvite>();
        if (mine is null)
        {
            var rows = await ctx.FamilyRequests.AsNoTracking().Where(i => i.TargetUserName == me.UserName && i.Kind == FamilyRequest.Invite).OrderBy(i => i.Id).ToListAsync(ct);
            var by = await NamesAsync(ctx, rows.Select(i => i.FromUserName).ToList(), ct);
            var snoozedAt = await ctx.UserSettings.AsNoTracking().Where(x => x.UserName == me.UserName).Select(x => x.FamilyInvitesSnoozedAt).FirstOrDefaultAsync(ct);
            foreach (var row in rows)
            {
                var t = all.FirstOrDefault(x => x.Team.Id == row.FamilyTeamId);
                if (t.Team is null) continue;   // 멈춘 팀의 초대는 보이지 않는다
                var friend = IsFriend(t.Team);
                var ms = t.Members.Select(m => new FamilySearchMember(m.Name, m.M.Relation, m.Pid == t.Team.CreatorUserName)).ToList();
                invites.Add(new FamilyReceivedInvite(row.Id, FamilyTeamService.DisplayName(t.Team.Name, ms.Select(m => (m.Name, m.Relation)).ToList(), friend), by.GetValueOrDefault(row.FromUserName, row.FromUserName), FamilyRelation.FromKey(row.RelationKey), ms,
                    snoozedAt is { } at && TenantClock.ToTenantDate(new DateTimeOffset(DateTime.SpecifyKind(at, DateTimeKind.Utc)), tenant.Current.TimeZoneId) == today && row.CreatedAt <= at, friend) { Points = t.Members.Sum(m => season.GetValueOrDefault(m.Pid)) });
            }
        }

        if (mine is null && cross is not null)
            foreach (var x in await cross.InvitesForAsync(me.UserName, tenant.Current.Id, ct))
                invites.Add(new FamilyReceivedInvite(x.InviteId, x.TeamName, x.InvitedBy, x.Relation, x.Members, false, x.Friend) { Dept = x.Dept });

        FamilyPending? pending = null;
        var own = await ctx.FamilyRequests.AsNoTracking().SingleOrDefaultAsync(q => q.TargetUserName == me.UserName && q.Kind == FamilyRequest.Join, ct);
        if (own is not null)
        {
            var target = all.FirstOrDefault(t => t.Team.Id == own.FamilyTeamId);
            var friend = target.Team is not null && IsFriend(target.Team);
            var name = target.Team is null ? "팀" : FamilyTeamService.DisplayName(target.Team.Name, target.Members.Select(m => (m.Name, m.M.Relation)).ToList(), friend);
            pending = new FamilyPending(own.Id, own.FamilyTeamId, name, FamilyRelation.FromKey(own.RelationKey), friend) { CreatedAt = own.CreatedAt };
        }
        return new FamilyState(true, me.UserName, me.IsGuardian, mine, pending, invites, UserRole.CanJoinFriend(me.Kind));
    }

    /// <summary>R-224: 들어감 알림을 읽고 지운다("○○팀에 들어갔어요"를 한 번만 보이기 위해). 없으면 null.</summary>
    public async Task<string?> TakeNoticeAsync(CancellationToken ct = default)
    {
        if (!await EnabledAsync(ct)) return null;
        await using var ctx = db.Create();
        if (await MeAsync(ctx, ct) is not { } me) return null;
        var rows = await ctx.FamilyNotices.Where(n => n.UserName == me.UserName).OrderByDescending(n => n.Id).ToListAsync(ct);
        if (rows.Count == 0) return null;
        ctx.FamilyNotices.RemoveRange(rows);
        await ctx.SaveChangesAsync(ct);
        return rows[0].TeamName;
    }

    /// <summary>미션 홈 입구. 쓸 수 없거나 참여자가 아니면 null.</summary>
    public async Task<FamilyEntry?> EntryAsync(CancellationToken ct = default)
    {
        var s = await StateAsync(ct);
        if (!s.Enabled || s.UserName is null) return null;
        return s.Mine is { } m
            ? new FamilyEntry(m.Name, m.Total, m.Next, m.Pct, m.Requests.Count, null)
            : new FamilyEntry(null, 0, null, 0, 0, s.Pending?.TeamName);
    }

    /// <summary>R-205 · R-221: 사람 이름 · 팀 이름으로 찾기. 친구팀은 자리가 남은 팀만, 선물을 받은 팀은 들어갈 수 없어 빼고 보여 준다.</summary>
    public async Task<IReadOnlyList<FamilySearchHit>> SearchAsync(string? q, bool friend = false, CancellationToken ct = default)
    {
        var word = q?.Trim();
        if (string.IsNullOrEmpty(word) || !await EnabledAsync(ct)) return [];
        await using var ctx = db.Create();
        var (_, today) = await teams.RulesAsync(ct);
        var (all, _, _, _) = await teams.LoadTeamsAsync(ctx, today, ct);
        return all.Where(t => IsFriend(t.Team) == friend && (!friend || t.Members.Count < FamilyTeamService.FriendCapacity))
            .Select(t => Hit(t.Team, t.Members.Select(m => (m.Name, m.M.Relation, m.Pid)).ToList()))
            .Where(h => h.Name.Contains(word, StringComparison.OrdinalIgnoreCase) || h.Members.Any(m => m.Name.Contains(word, StringComparison.OrdinalIgnoreCase)))
            .Take(SearchMax).ToList();
    }

    private static FamilySearchHit Hit(FamilyTeam t, IReadOnlyList<(string Name, string Relation, string Pid)> members)
    {
        var friend = IsFriend(t);
        var ms = members.Select(m => new FamilySearchMember(m.Name, m.Relation, m.Pid == t.CreatorUserName)).ToList();
        return new FamilySearchHit(t.Id, FamilyTeamService.DisplayName(t.Name, ms.Select(m => (m.Name, m.Relation)).ToList(), friend), ms, friend,
            friend ? Math.Max(0, FamilyTeamService.FriendCapacity - ms.Count) : 0);
    }

    /// <summary>신청 화면에 보일 팀(없으면 null).</summary>
    public async Task<FamilySearchHit?> TeamAsync(int teamId, CancellationToken ct = default)
    {
        if (!await EnabledAsync(ct)) return null;
        await using var ctx = db.Create();
        var (_, today) = await teams.RulesAsync(ct);
        var (all, _, _, _) = await teams.LoadTeamsAsync(ctx, today, ct);
        var t = all.FirstOrDefault(x => x.Team.Id == teamId);
        return t.Team is null ? null : Hit(t.Team, t.Members.Select(m => (m.Name, m.M.Relation, m.Pid)).ToList());
    }

    // ── 만들기 · 신청 ──

    /// <summary>R-204 · R-221: 승인 없이 만들고 바로 첫 구성원 · 방장이 된다. 친구팀은 학생만.</summary>
    public async Task<FamilyError> CreateAsync(string? name, string relation, bool friend = false, CancellationToken ct = default)
    {
        if (!await EnabledAsync(ct)) return FamilyError.Disabled;
        await using var ctx = db.Create();
        var me = await MeAsync(ctx, ct);
        var (e, rel) = await CheckFreeAsync(ctx, me, relation, friend, ct);
        if (e != FamilyError.None) return e;
        var now = time.GetUtcNow().UtcDateTime;
        var team = FamilyTeamService.Clean(name, 50) ?? await AutoNameAsync(ctx, me!.UserName, friend, ct);
        if (await NameTakenAsync(ctx, team, ct)) return FamilyError.NameTaken;
        var t = new FamilyTeam { TenantId = tenant.Current.Id, Name = team, AwardKey = team, CreatorUserName = me!.UserName, InsertDT = now, UpdateDT = now,
            TeamType = friend ? TeamTypes.Friend : TeamTypes.Family };
        Seat(t, me.UserName, rel, now);
        ctx.FamilyTeams.Add(t);
        await DropInvitesToAsync(ctx, me.UserName, ct);   // R-213
        return await SaveAsync(ctx, FamilyError.AlreadyInTeam, ct);
    }

    /// <summary>R-206 · R-221: 역할을 골라 한 번에 한 팀에만 신청(친구팀은 관계 없이, 자리가 있을 때만). 선물을 받은 팀에는 신청할 수 없다.</summary>
    public async Task<FamilyError> RequestAsync(int teamId, string relation, CancellationToken ct = default)
    {
        if (!await EnabledAsync(ct)) return FamilyError.Disabled;
        await using var ctx = db.Create();
        var me = await MeAsync(ctx, ct);
        var t = await ctx.FamilyTeams.Include(x => x.Members).SingleOrDefaultAsync(x => x.Id == teamId && x.IsActive, ct);
        if (t is null || ActiveCount(t) == 0) return me is null ? FamilyError.NotParticipant : FamilyError.NotFound;
        var (e, rel) = await CheckFreeAsync(ctx, me, relation, IsFriend(t), ct);
        if (e != FamilyError.None) return e;
        if (IsFriend(t) && ActiveCount(t) >= FamilyTeamService.FriendCapacity) return FamilyError.FriendFull;
        ctx.FamilyNotices.RemoveRange(await ctx.FamilyNotices.Where(n => n.UserName == me!.UserName && (n.Kind == "ACCEPTED" || n.Kind == "REJECTED" || n.Kind == "CANCELED")).ToListAsync(ct));   // 새 신청이면 지난 결과 띠는 지운다
        ctx.FamilyRequests.Add(new FamilyRequest { TenantId = tenant.Current.Id, FamilyTeamId = teamId, Kind = FamilyRequest.Join, TargetUserName = me!.UserName, FromUserName = me.UserName,
            RelationKey = FamilyRelation.ToKey(rel), CreatedAt = time.GetUtcNow().UtcDateTime });
        return await SaveAsync(ctx, FamilyError.HasPending, ct);
    }

    public async Task<FamilyError> CancelAsync(CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        if (await MeAsync(ctx, ct) is not { } me) return FamilyError.NotParticipant;
        var own = await ctx.FamilyRequests.SingleOrDefaultAsync(q => q.TargetUserName == me.UserName && q.Kind == FamilyRequest.Join, ct);
        if (own is null) return FamilyError.NotFound;
        ctx.FamilyRequests.Remove(own);
        // 홈 맨 위 「신청을 취소했어요」 띠(2026-11-28 시안 JoinA15): [다시 신청하기] [확인] — 확인하거나 새로 신청하면 지워진다
        ctx.FamilyNotices.RemoveRange(await ctx.FamilyNotices.Where(n => n.UserName == me.UserName && (n.Kind == "ACCEPTED" || n.Kind == "REJECTED" || n.Kind == "CANCELED")).ToListAsync(ct));
        var team = await ctx.FamilyTeams.SingleOrDefaultAsync(t => t.Id == own.FamilyTeamId, ct);
        if (team is not null) FamilyTeamService.AddNotice(ctx, team.TenantId, me.UserName, team, time.GetUtcNow().UtcDateTime, "CANCELED");
        await ctx.SaveChangesAsync(ct);
        return FamilyError.None;
    }

    // ── 팀 안에서 ──

    /// <summary>R-207: 그 팀 구성원이 수락. 신청한 사람이 이제 들어올 수 없으면 신청을 지우고 이유를 돌려준다. 들어간 사람에게 알림을 남긴다(R-224).</summary>
    public async Task<FamilyError> AcceptAsync(int requestId, CancellationToken ct = default)
    {
        if (!await EnabledAsync(ct)) return FamilyError.Disabled;
        await using var ctx = db.Create();
        var (team, q, err) = await RequestOfMyTeamAsync(ctx, requestId, ct);
        if (err != FamilyError.None) return err;
        if (IsFriend(team!) && ActiveCount(team!) >= FamilyTeamService.FriendCapacity) return FamilyError.FriendFull;

        var person = q!.TargetUserName;
        var block = !await IsMemberAsync(ctx, person, ct) ? FamilyError.NotParticipant
            : await ctx.FamilyMembers.AnyAsync(f => f.UserName == person && f.IsActive, ct) ? FamilyError.AlreadyInTeam
            : await InOtherDeptAsync(person, ct) ? FamilyError.InOtherDept : FamilyError.None;
        ctx.FamilyRequests.Remove(q);
        if (block != FamilyError.None)
        {
            await ctx.SaveChangesAsync(ct);
            return block;
        }
        var now = time.GetUtcNow().UtcDateTime;
        Seat(team!, person, IsFriend(team!) ? FamilyRelation.Student : FamilyRelation.FromKey(q.RelationKey), now);
        await DropInvitesToAsync(ctx, person, ct);   // R-213
        FamilyTeamService.AddNotice(ctx, team!.TenantId, person, team, now, "ACCEPTED");   // 신청자 홈 띠 「합류했어요」
        await FamilyTeamService.ClearIfFullAsync(ctx, team, ct);
        return await SettledAsync(await SaveAsync(ctx, FamilyError.AlreadyInTeam, ct), team.Id, ct);
    }

    /// <summary>구성원이 바뀌어 저장했으면 주인공 · 이사를 정한다(R-390 · R-392). 다른 부서 기능이 없으면(시험의 옛 조립) 그대로.</summary>
    private async Task<FamilyError> SettledAsync(FamilyError e, int teamId, CancellationToken ct)
    {
        if (e == FamilyError.None && cross is not null) await cross.SettleAsync(teamId, scope.UserName ?? "family", ct);
        return e;
    }

    /// <summary>R-390 · 결정 22: 방장이 같은 부서 아이들 중 주인공을 고른다.</summary>
    public async Task<FamilyError> ChooseHeroAsync(int memberId, CancellationToken ct = default)
    {
        if (!await EnabledAsync(ct)) return FamilyError.Disabled;
        await using var ctx = db.Create();
        if (await MeAsync(ctx, ct) is not { } me) return FamilyError.NotParticipant;
        var team = await MyTeamAsync(ctx, me, ct);
        if (team is null) return FamilyError.NotMember;
        if (team.CreatorUserName != me.UserName) return FamilyError.NotCreator;
        var m = team.Members.SingleOrDefault(x => x.Id == memberId && x.IsActive);
        if (m is null || cross is null) return FamilyError.NotFound;
        return await cross.ChooseHeroAsync(me.UserName, team.Id, m.UserName, ct);
    }

    /// <summary>팀에 자리를 준다. 예전에 멈춘 자리가 있으면 되살린다.</summary>
    internal static void Seat(FamilyTeam team, string userName, string relation, DateTime now)
    {
        var order = team.Members.Count == 0 ? 0 : team.Members.Max(m => m.SortOrder) + 1;
        var old = team.Members.SingleOrDefault(m => m.UserName == userName);
        if (old is not null) { old.IsActive = true; old.Relation = relation; old.SortOrder = order; old.UpdateDT = now; }
        else team.Members.Add(new FamilyMember { TenantId = team.TenantId, UserName = userName, Relation = relation, SortOrder = order, InsertDT = now, UpdateDT = now });
    }

    private static Task<bool> IsMemberAsync(AppDbContext ctx, string userName, CancellationToken ct) =>
        (from d in ctx.DeptRoles join u in ctx.Users on d.UserId equals u.Id where u.UserName == userName select d).AnyAsync(ct);

    private static async Task DropInvitesToAsync(AppDbContext ctx, string userName, CancellationToken ct) =>
        ctx.FamilyRequests.RemoveRange(await ctx.FamilyRequests.Where(i => i.TargetUserName == userName && i.Kind == FamilyRequest.Invite).ToListAsync(ct));

    /// <summary>이 사람이 받은 초대와 낸 합류 신청을 모두 지운다(관리자가 팀에 넣을 때). 저장은 부르는 쪽에서.</summary>
    internal static async Task DropPendingOfAsync(AppDbContext ctx, string userName, CancellationToken ct) =>
        ctx.FamilyRequests.RemoveRange(await ctx.FamilyRequests.Where(i => i.TargetUserName == userName).ToListAsync(ct));

    /// <summary>거절. notify 면 신청자에게 「합류하지 못했어요」 띠를 남긴다(사유는 보내지 않는다). 이미 다른 팀에 든 사람의 신청을 치울 때는 notify = false.</summary>
    public async Task<FamilyError> RejectAsync(int requestId, CancellationToken ct = default) => await RejectAsync(requestId, true, ct);

    public async Task<FamilyError> RejectAsync(int requestId, bool notify, CancellationToken ct = default)
    {
        if (!await EnabledAsync(ct)) return FamilyError.Disabled;
        await using var ctx = db.Create();
        var (team, q, err) = await RequestOfMyTeamAsync(ctx, requestId, ct);
        if (err != FamilyError.None) return err;
        ctx.FamilyRequests.Remove(q!);
        if (notify)
        {
            ctx.FamilyNotices.RemoveRange(await ctx.FamilyNotices.Where(n => n.UserName == q!.TargetUserName && (n.Kind == "ACCEPTED" || n.Kind == "REJECTED")).ToListAsync(ct));
            FamilyTeamService.AddNotice(ctx, team!.TenantId, q!.TargetUserName, team, time.GetUtcNow().UtcDateTime, "REJECTED");
        }
        await ctx.SaveChangesAsync(ct);
        return FamilyError.None;
    }

    /// <summary>신청자의 결과 띠(합류 · 거절)를 읽고 지운다(결과 화면을 열 때). 없으면 null.</summary>
    public async Task<JoinBandResult?> TakeResultAsync(CancellationToken ct = default)
    {
        if (!await EnabledAsync(ct)) return null;
        await using var ctx = db.Create();
        if (await MeAsync(ctx, ct) is not { } me) return null;
        var rows = await ctx.FamilyNotices.Where(n => n.UserName == me.UserName && (n.Kind == "ACCEPTED" || n.Kind == "REJECTED")).OrderByDescending(n => n.Id).ToListAsync(ct);
        if (rows.Count == 0) return null;
        ctx.FamilyNotices.RemoveRange(rows);
        await ctx.SaveChangesAsync(ct);
        return new JoinBandResult(rows[0].Kind, rows[0].TeamName);
    }

    /// <summary>결과 띠의 「확인」: 합류 · 거절 · 취소 띠를 모두 지운다.</summary>
    public async Task<FamilyError> DismissResultAsync(CancellationToken ct = default)
    {
        if (!await EnabledAsync(ct)) return FamilyError.Disabled;
        await using var ctx = db.Create();
        if (await MeAsync(ctx, ct) is not { } me) return FamilyError.NotParticipant;
        ctx.FamilyNotices.RemoveRange(await ctx.FamilyNotices.Where(n => n.UserName == me.UserName && (n.Kind == "ACCEPTED" || n.Kind == "REJECTED" || n.Kind == "CANCELED")).ToListAsync(ct));
        await ctx.SaveChangesAsync(ct);
        return FamilyError.None;
    }

    /// <summary>「방금」 · 「3시간 전」 · 「어제」 · 「11월 25일」(영역 시간대).</summary>
    public static string RelTime(DateTime createdUtc, DateTimeOffset now, string tz)
    {
        var at = new DateTimeOffset(DateTime.SpecifyKind(createdUtc, DateTimeKind.Utc));
        var span = now - at;
        if (span < TimeSpan.FromMinutes(1)) return "방금";
        if (span < TimeSpan.FromHours(1)) return $"{(int)span.TotalMinutes}분 전";
        var d = TenantClock.ToTenantDate(at, tz);
        var today = TenantClock.ToTenantDate(now, tz);
        if (d == today) return $"{(int)span.TotalHours}시간 전";
        if (d == today.AddDays(-1)) return "어제";
        return d.ToString("M월 d일");
    }

    /// <summary>미션홈 · 팀보기 맨 위 알림 띠에 쓸 것을 모은다(2026-11-28 시안 JoinA). 신청 · 초대 · 대기 · 결과.</summary>
    public async Task<JoinBand> BandAsync(CancellationToken ct = default)
    {
        var s = await StateAsync(ct);
        if (!s.Enabled || s.UserName is null) return JoinBand.Empty;
        var now = time.GetUtcNow();
        var tz = tenant.Current.TimeZoneId;
        var reqs = new List<JoinBandRequest>();
        JoinBandResult? result = null;
        await using var ctx = db.Create();
        if (s.Mine is { } m)
        {
            var rows = await ctx.FamilyRequests.AsNoTracking().Where(q => q.FamilyTeamId == m.TeamId && q.Kind == FamilyRequest.Join).OrderBy(q => q.Id).ToListAsync(ct);
            var users = rows.Select(q => q.TargetUserName).ToList();
            var names = await NamesAsync(ctx, users, ct);
            var inTeam = (await ctx.FamilyMembers.AsNoTracking().Where(f => users.Contains(f.UserName) && f.IsActive).Select(f => f.UserName).ToListAsync(ct)).ToHashSet();
            foreach (var q in rows)
            {
                var block = inTeam.Contains(q.TargetUserName) ? JoinBlock.OtherTeam : m.Full ? JoinBlock.Full : JoinBlock.None;
                reqs.Add(new JoinBandRequest(q.Id, names.GetValueOrDefault(q.TargetUserName, q.TargetUserName), FamilyRelation.FromKey(q.RelationKey), RelTime(q.CreatedAt, now, tz), block));
            }
        }
        var res = await ctx.FamilyNotices.AsNoTracking().Where(n => n.UserName == s.UserName && (n.Kind == "ACCEPTED" || n.Kind == "REJECTED" || n.Kind == "CANCELED")).OrderByDescending(n => n.Id).FirstOrDefaultAsync(ct);
        if (res is not null) result = new JoinBandResult(res.Kind, res.TeamName);
        var date = s.Pending is { } p ? TenantClock.ToTenantDate(new DateTimeOffset(DateTime.SpecifyKind(p.CreatedAt, DateTimeKind.Utc)), tz).ToString("M월 d일") : "";
        return new JoinBand(reqs, s.Invites.Where(i => !i.SnoozedToday).ToList(), s.Pending, date, result);
    }

    private async Task<(FamilyTeam? Team, FamilyRequest? Request, FamilyError Error)> RequestOfMyTeamAsync(AppDbContext ctx, int requestId, CancellationToken ct)
    {
        if (await MeAsync(ctx, ct) is not { } me) return (null, null, FamilyError.NotParticipant);
        var team = await MyTeamAsync(ctx, me, ct);
        if (team is null) return (null, null, FamilyError.NotMember);
        var q = await ctx.FamilyRequests.SingleOrDefaultAsync(x => x.Id == requestId && x.Kind == FamilyRequest.Join, ct);
        if (q is null) return (null, null, FamilyError.NotFound);
        return q.FamilyTeamId == team.Id ? (team, q, FamilyError.None) : (null, null, FamilyError.NotMember);
    }

    // ── 초대 ──

    /// <summary>R-211: 같은 부서 참여자 중 초대할 수 있는 사람을 이름으로 찾는다. 팀 구성원만, 이름만 보인다. 친구팀은 학생만, 다 찼으면 없다.</summary>
    public async Task<IReadOnlyList<FamilyCandidate>> CandidatesAsync(string? q, CancellationToken ct = default)
    {
        var word = q?.Trim();
        if (string.IsNullOrEmpty(word) || !await EnabledAsync(ct)) return [];
        await using var ctx = db.Create();
        if (await MeAsync(ctx, ct) is not { } me || await MyTeamAsync(ctx, me, ct) is not { } team) return [];
        var friend = IsFriend(team);
        if (friend && ActiveCount(team) >= FamilyTeamService.FriendCapacity) return [];
        var taken = await ctx.FamilyMembers.Where(f => f.IsActive).Select(f => f.UserName).ToListAsync(ct);
        var asked = await ctx.FamilyRequests.Where(r => r.FamilyTeamId == team.Id).Select(r => r.TargetUserName).ToListAsync(ct);
        var skip = taken.Concat(asked).ToHashSet();
        var rows = (await FamilyTeamService.PeopleAsync(ctx, ct))
            .Where(p => p.Name.Contains(word, StringComparison.OrdinalIgnoreCase) && !skip.Contains(p.UserName)
                && (friend ? UserRole.CanJoinFriend(UserRole.KindOf(p.RoleCode)) : UserRole.CanJoinFamily(UserRole.KindOf(p.RoleCode))))
            .OrderBy(p => p.Name).Take(SearchMax * 2).ToList();
        var elsewhere = await InOtherDeptAsync(rows.Select(x => x.UserName).ToList(), ct);
        var list = rows.Where(x => !elsewhere.Contains(x.UserName)).Take(SearchMax).Select(x => new FamilyCandidate(x.UserName, x.Name)).ToList();
        if (!friend && cross is not null)   // R-389: 가족팀은 다른 부서 사람도 — 이름이 정확히 같을 때만, 부서 · 역할과 함께
            list.AddRange((await cross.ExactAsync(word, tenant.Current.Id, ct)).Where(p => !skip.Contains(p.UserName))
                .Select(p => new FamilyCandidate(p.UserName, p.Name) { Dept = $"{p.Dept} · {p.Role}" }));
        return list;
    }

    /// <summary>R-211: 팀 구성원이 역할을 골라 초대한다(친구팀은 관계 없이 학생만). 상대가 수락해야 합류된다. 선물을 받은 팀 · 다 찬 친구팀은 초대할 수 없다.</summary>
    public async Task<FamilyError> InviteAsync(string target, string relation, CancellationToken ct = default)
    {
        if (!await EnabledAsync(ct)) return FamilyError.Disabled;
        await using var ctx = db.Create();
        if (await MeAsync(ctx, ct) is not { } me) return FamilyError.NotParticipant;
        if (await MyTeamAsync(ctx, me, ct) is not { } team) return FamilyError.NotMember;
        var friend = IsFriend(team);
        if (friend) relation = FamilyRelation.Student;
        else if (!FamilyRelation.All.Contains(relation)) return FamilyError.BadRelation;
        if (friend && ActiveCount(team) >= FamilyTeamService.FriendCapacity) return FamilyError.FriendFull;
        UserRoleKind kind;
        if (await IsMemberAsync(ctx, target, ct)) kind = await UserRole.KindAsync(ctx, target, ct);
        else if (!friend && cross is not null && await cross.KindAsync(target, ct) is { } k) kind = k;   // R-388: 가족팀은 다른 부서 사람도 초대(친구팀은 부서 안만)
        else return FamilyError.NotFound;
        if (friend && !UserRole.CanJoinFriend(kind)) return FamilyError.TargetNotStudent;
        if (!friend && !UserRole.CanJoinFamily(kind)) return FamilyError.NotAllowed;
        if (!friend && !UserRole.RelationAllowed(kind, FamilyRelation.ToRole(relation))) return FamilyError.WrongRelation;
        if (await ctx.FamilyMembers.AnyAsync(f => f.UserName == target && f.IsActive, ct)) return FamilyError.TargetInTeam;
        if (await ctx.FamilyRequests.AnyAsync(r => r.FamilyTeamId == team.Id && r.TargetUserName == target && r.Kind == FamilyRequest.Join, ct)) return FamilyError.TargetRequested;
        if (await ctx.FamilyRequests.AnyAsync(i => i.FamilyTeamId == team.Id && i.TargetUserName == target && i.Kind == FamilyRequest.Invite, ct)) return FamilyError.AlreadyInvited;
        if (await InOtherDeptAsync(target, ct)) return FamilyError.TargetOtherDept;
        ctx.FamilyRequests.Add(new FamilyRequest { TenantId = tenant.Current.Id, FamilyTeamId = team.Id, Kind = FamilyRequest.Invite, TargetUserName = target,
            FromUserName = me.UserName, RelationKey = FamilyRelation.ToKey(relation), CreatedAt = time.GetUtcNow().UtcDateTime });
        return await SaveAsync(ctx, FamilyError.AlreadyInvited, ct);
    }

    /// <summary>R-211: 우리 팀이 보낸 초대는 구성원 누구든 취소한다.</summary>
    public async Task<FamilyError> CancelInviteAsync(int inviteId, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        if (await MeAsync(ctx, ct) is not { } me) return FamilyError.NotParticipant;
        if (await MyTeamAsync(ctx, me, ct) is not { } team) return FamilyError.NotMember;
        var invite = await ctx.FamilyRequests.SingleOrDefaultAsync(i => i.Id == inviteId && i.Kind == FamilyRequest.Invite, ct);
        if (invite is null) return FamilyError.NotFound;
        if (invite.FamilyTeamId != team.Id) return FamilyError.NotMember;
        ctx.FamilyRequests.Remove(invite);
        await ctx.SaveChangesAsync(ct);
        return FamilyError.None;
    }

    /// <summary>R-212: 초대받은 본인이 역할을 확인하고 수락한다(친구팀은 관계 없이). 내 합류 신청과 받은 초대는 함께 지운다(R-213).</summary>
    public async Task<FamilyError> AcceptInviteAsync(int inviteId, string relation, CancellationToken ct = default)
    {
        if (!await EnabledAsync(ct)) return FamilyError.Disabled;
        await using var ctx = db.Create();
        if (await MeAsync(ctx, ct) is not { } me) return FamilyError.NotParticipant;
        var invite = await ctx.FamilyRequests.SingleOrDefaultAsync(i => i.Id == inviteId && i.TargetUserName == me.UserName && i.Kind == FamilyRequest.Invite, ct);
        if (invite is null)   // 다른 부서 팀의 초대(R-388)
            return cross is null ? FamilyError.NotFound : await cross.AcceptInviteAsync(me.UserName, me.Kind, inviteId, relation, ct);
        var team = await ctx.FamilyTeams.Include(t => t.Members).SingleOrDefaultAsync(t => t.Id == invite.FamilyTeamId && t.IsActive && t.Members.Any(m => m.IsActive), ct);
        if (team is null) return FamilyError.NotFound;
        var friend = IsFriend(team);
        if (friend)
        {
            if (!UserRole.CanJoinFriend(me.Kind)) return FamilyError.FriendStudentOnly;
            relation = FamilyRelation.Student;
        }
        else
        {
            if (!FamilyRelation.All.Contains(relation)) return FamilyError.BadRelation;
            if (!UserRole.CanJoinFamily(me.Kind)) return FamilyError.NotAllowed;
            if (!UserRole.RelationAllowed(me.Kind, FamilyRelation.ToRole(relation))) return FamilyError.WrongRelation;
        }
        if (await ctx.FamilyMembers.AnyAsync(f => f.UserName == me.UserName && f.IsActive, ct)) return FamilyError.AlreadyInTeam;
        if (await InOtherDeptAsync(me.UserName, ct)) return FamilyError.InOtherDept;
        if (friend && ActiveCount(team) >= FamilyTeamService.FriendCapacity) return FamilyError.FriendFull;
        Seat(team, me.UserName, relation, time.GetUtcNow().UtcDateTime);
        await DropInvitesToAsync(ctx, me.UserName, ct);
        ctx.FamilyRequests.RemoveRange(await ctx.FamilyRequests.Where(q => q.TargetUserName == me.UserName && q.Kind == FamilyRequest.Join).ToListAsync(ct));
        await FamilyTeamService.ClearIfFullAsync(ctx, team, ct);
        return await SettledAsync(await SaveAsync(ctx, FamilyError.AlreadyInTeam, ct), team.Id, ct);
    }

    /// <summary>R-212: 초대받은 본인이 거절한다. 기록을 남기지 않는다.</summary>
    public async Task<FamilyError> RejectInviteAsync(int inviteId, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        if (await MeAsync(ctx, ct) is not { } me) return FamilyError.NotParticipant;
        var invite = await ctx.FamilyRequests.SingleOrDefaultAsync(i => i.Id == inviteId && i.TargetUserName == me.UserName && i.Kind == FamilyRequest.Invite, ct);
        if (invite is null) return cross is null ? FamilyError.NotFound : await cross.RejectInviteAsync(me.UserName, inviteId, ct);
        ctx.FamilyRequests.Remove(invite);
        await ctx.SaveChangesAsync(ct);
        return FamilyError.None;
    }

    /// <summary>R-212: "다음에 할래요". 지금 받은 초대를 오늘 하루 부서 홈 배너에서 숨긴다. 초대는 그대로 남고, 이후 새로 온 초대는 다시 보인다.</summary>
    public async Task<FamilyError> SnoozeInvitesAsync(CancellationToken ct = default)
    {
        if (!await EnabledAsync(ct)) return FamilyError.Disabled;
        await using var ctx = db.Create();
        if (await MeAsync(ctx, ct) is not { } me) return FamilyError.NotParticipant;
        var setting = await ctx.UserSettings.SingleOrDefaultAsync(x => x.UserName == me.UserName, ct);
        if (setting is null) ctx.UserSettings.Add(setting = new UserSetting { UserName = me.UserName });
        setting.FamilyInvitesSnoozedAt = time.GetUtcNow().UtcDateTime;
        await ctx.SaveChangesAsync(ct);
        return FamilyError.None;
    }

    /// <summary>R-208: 나가기. 마지막 사람이면 팀도 사라진다.</summary>
    public async Task<FamilyError> LeaveAsync(CancellationToken ct = default) => (await LeaveReportAsync(ct)).Error;

    /// <summary>R-208 · R-222: 나가기 + 팀이 함께 삭제됐는지(안내 글에 쓴다). 방장은 혼자일 때만 나간다(다른 구성원이 있으면 먼저 넘긴다).</summary>
    public async Task<(FamilyError Error, bool TeamGone)> LeaveReportAsync(CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        if (await MeAsync(ctx, ct) is not { } me) return (FamilyError.NotParticipant, false);
        var team = await MyTeamAsync(ctx, me, ct);
        if (team is null) return (FamilyError.NotMember, false);
        if (await FamilyTeamService.HasAwardRecordAsync(ctx, tenant.Current.Id, team, ct)) return (FamilyError.AwardLocked, false);
        if (team.CreatorUserName == me.UserName && ActiveCount(team) > 1) return (FamilyError.CreatorStays, false);
        var gone = await FamilyTeamService.DropMemberAsync(ctx, team, team.Members.Single(m => m.UserName == me.UserName), ct);
        await ctx.SaveChangesAsync(ct);
        if (!gone) await SettledAsync(FamilyError.None, team.Id, ct);
        return (FamilyError.None, gone);
    }

    /// <summary>R-208 · R-222: 다른 구성원 내보내기는 방장만.</summary>
    public async Task<FamilyError> KickAsync(int memberId, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        if (await MeAsync(ctx, ct) is not { } me) return FamilyError.NotParticipant;
        var team = await MyTeamAsync(ctx, me, ct);
        if (team is null) return FamilyError.NotMember;
        if (team.CreatorUserName != me.UserName) return FamilyError.NotCreator;
        var m = team.Members.SingleOrDefault(x => x.Id == memberId && x.IsActive);
        if (m is null || m.UserName == me.UserName) return FamilyError.NotFound;
        if (await FamilyTeamService.HasAwardRecordAsync(ctx, tenant.Current.Id, team, ct)) return FamilyError.AwardLocked;
        var gone = await FamilyTeamService.DropMemberAsync(ctx, team, m, ct);
        await ctx.SaveChangesAsync(ct);
        return gone ? FamilyError.None : await SettledAsync(FamilyError.None, team.Id, ct);
    }

    /// <summary>R-222: 방장이 다른 구성원에게 방장을 넘긴다.</summary>
    public async Task<FamilyError> TransferAsync(int memberId, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        if (await MeAsync(ctx, ct) is not { } me) return FamilyError.NotParticipant;
        var team = await MyTeamAsync(ctx, me, ct);
        if (team is null) return FamilyError.NotMember;
        if (team.CreatorUserName != me.UserName) return FamilyError.NotCreator;
        var m = team.Members.SingleOrDefault(x => x.Id == memberId && x.IsActive);
        if (m is null || m.UserName == me.UserName) return FamilyError.NotFound;
        team.CreatorUserName = m.UserName;
        team.UpdateDT = time.GetUtcNow().UtcDateTime;
        await ctx.SaveChangesAsync(ct);
        return FamilyError.None;
    }

    /// <summary>R-209: 구성원 누구든 팀 이름을 바꾼다. 비우면 R-93.</summary>
    public async Task<FamilyError> RenameAsync(string? name, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        if (await MeAsync(ctx, ct) is not { } me) return FamilyError.NotParticipant;
        var team = await MyTeamAsync(ctx, me, ct);
        if (team is null) return FamilyError.NotMember;
        if (FamilyTeamService.Clean(name, 50) is { } n)
        {
            if (n != team.Name && await NameTakenAsync(ctx, n, ct)) return FamilyError.NameTaken;
            team.Name = n;
            team.UpdateDT = time.GetUtcNow().UtcDateTime;
        }
        await ctx.SaveChangesAsync(ct);
        return FamilyError.None;
    }

    /// <summary>R-209: 내 역할은 내가 바꾼다. 친구팀은 관계가 없다.</summary>
    public async Task<FamilyError> SetRelationAsync(string relation, CancellationToken ct = default)
    {
        if (!FamilyRelation.All.Contains(relation)) return FamilyError.BadRelation;
        await using var ctx = db.Create();
        if (await MeAsync(ctx, ct) is not { } me) return FamilyError.NotParticipant;
        var team = await MyTeamAsync(ctx, me, ct);
        if (team is null) return FamilyError.NotMember;
        if (IsFriend(team)) return FamilyError.FriendNoRelation;
        if (await FamilyTeamService.HasAwardRecordAsync(ctx, tenant.Current.Id, team, ct)) return FamilyError.AwardLocked;
        if (!UserRole.RelationAllowed(me.Kind, FamilyRelation.ToRole(relation))) return FamilyError.WrongRelation;
        team.Members.Single(m => m.UserName == me.UserName).Relation = relation;
        await ctx.SaveChangesAsync(ct);
        return FamilyError.None;
    }

    /// <summary>동시에 눌러 고유 인덱스에 걸리면 raced 를 돌려준다.</summary>
    private static async Task<FamilyError> SaveAsync(AppDbContext ctx, FamilyError raced, CancellationToken ct)
    {
        try { await ctx.SaveChangesAsync(ct); }
        catch (DbUpdateException) { return raced; }
        return FamilyError.None;
    }
}
