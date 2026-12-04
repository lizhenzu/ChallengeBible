using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Web.Tenancy;

namespace ChallengeBible.Web.Services;

public enum CheerResult { Ok, NoTeam, NotMember, AlreadySent, Lobby, Empty, TooLong, Failed }

/// <summary>
/// 응원하기(ADR 0154, R-383 ~ R-386; 2026-11-27 팀보기 응원을 4가지 도전으로 넓힘): 응원은 1:1 쪽지의 한 종류(Kind = cheer)이고 도전(Topic)이 붙는다.
/// 같은 사람에게 하루 1번(4가지 합쳐서) — 판단은 MessageService.SendCheerAsync 가 한다. 나에게는 보내지 않는다. 임시 부서에서는 응원이 없다(R-383).
/// 두 길: 같은 부서 참여자 목록의 사람(SendToDeptAsync), 우리 팀 팀원(SendToTeammateAsync — 모든 팀원, 지금 코드의 「오늘 안 한 사람만」 제한을 풂).
/// </summary>
public sealed class CheerService(FamilyTeamService teams, MessageService messages, IAppDb appDb, RequestScope scope, TenantContext tenant)
{
    /// <summary>오늘 내가 응원을 보낸 사람들(계정 이름).</summary>
    public async Task<HashSet<string>> SentTodayAsync(CancellationToken ct = default) =>
        scope.UserName is { } me ? await messages.CheeredTodayAsync(me, ct) : [];

    /// <summary>같은 부서 참여자 목록의 사람에게(성경미션 · 성경통독 · 성경필사 · 365축복기도 1인 목록, 부서 안만 — R-383).</summary>
    public async Task<CheerResult> SendToDeptAsync(string? target, string? topic, string? body, long? replyTo = null, CancellationToken ct = default)
    {
        if (scope.UserName is not { } me || string.IsNullOrWhiteSpace(target)) return CheerResult.NotMember;
        if (tenant.IsLobby) return CheerResult.Lobby;
        await using var ctx = appDb.Create();
        var people = await DeptMembership.PeopleAsync(ctx, ct);
        if (!people.Any(p => string.Equals(p.UserName, target, StringComparison.OrdinalIgnoreCase)) || string.Equals(me, target, StringComparison.OrdinalIgnoreCase))
            return CheerResult.NotMember;
        return await SendCoreAsync(me, people.First(p => string.Equals(p.UserName, target, StringComparison.OrdinalIgnoreCase)).UserName, topic, body, replyTo, ct);
    }

    /// <summary>우리 팀 팀원에게(성경미션 팀보기방 — 모든 팀원, R-386).</summary>
    public async Task<CheerResult> SendToTeammateAsync(string? target, string? body, CancellationToken ct = default)
    {
        if (scope.UserName is not { } me || string.IsNullOrWhiteSpace(target)) return CheerResult.NotMember;
        if (tenant.IsLobby) return CheerResult.Lobby;
        var board = await teams.BoardAsync(ct);
        if (board is null) return CheerResult.NoTeam;
        var row = board.Members.FirstOrDefault(m => string.Equals(m.UserName, target, StringComparison.OrdinalIgnoreCase));
        if (row is null || row.Me) return CheerResult.NotMember;
        return await SendCoreAsync(me, row.UserName, CheerTopics.Mission, body, null, ct);
    }

    /// <summary>받은 응원에 답장 응원(쪽지함 대화에서, R-384). 응원을 보낸 사람에게만 — 하루 1번 제한은 같다.</summary>
    public async Task<CheerResult> ReplyAsync(string? target, string? topic, string? body, long? replyTo, CancellationToken ct = default)
    {
        if (scope.UserName is not { } me || string.IsNullOrWhiteSpace(target)) return CheerResult.NotMember;
        return await SendCoreAsync(me, target, topic, body, replyTo, ct);
    }

    private async Task<CheerResult> SendCoreAsync(string me, string target, string? topic, string? body, long? replyTo, CancellationToken ct)
    {
        var (e, _) = await messages.SendCheerAsync(me, target, topic, string.IsNullOrWhiteSpace(body) ? CheerTopics.DefaultText(topic ?? CheerTopics.Mission) : body, replyTo, ct);
        return e switch
        {
            MsgError.None => CheerResult.Ok,
            MsgError.AlreadyCheered => CheerResult.AlreadySent,
            MsgError.TooLong => CheerResult.TooLong,
            MsgError.Empty => CheerResult.Empty,
            _ => CheerResult.Failed,
        };
    }
}
