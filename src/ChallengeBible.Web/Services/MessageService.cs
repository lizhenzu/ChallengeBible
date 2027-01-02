using ChallengeBible.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

/// <summary>쪽지 받는 사람 찾기 결과: 이름 · 부서 · 역할만(아이디는 보내기에만 쓰고 화면에는 보이지 않는다, R-328).</summary>
public sealed record MsgPerson(string UserName, string Name, string Where);

/// <summary>
/// 받는 사람 고르기 한 줄(쪽지 시안 2026-11-30 · ADR 0150): 이름 · 역할 · 부서 + 보는 사람에 따라 가린 전화번호 · 생일.
/// 가림은 서버에서 하고 가린 값만 내려보낸다(R-376). Phone · Birthday 가 null 이면 화면에 쓰지 않는다.
/// </summary>
public sealed record MsgCard(string UserName, string Name, string Role, string? Dept, string? Phone, string? Birthday);

/// <summary>대화 목록 한 줄(ADR 0151, R-380): 상대 한 사람과 주고받은 개인쪽지 묶음. Key = 그 대화의 가장 새 쪽지 번호(주소에 쓰고 아이디는 내보내지 않는다).</summary>
public sealed record MsgConv(long Key, string Name, string Role, string? Dept, string Last, DateTime LastUtc, bool LastMine, int Unread);

/// <summary>대화 말풍선 하나.</summary>
public sealed record MsgBubble(long Id, bool Mine, string Body, DateTime SentUtc, bool Read, bool Canceled, bool Cancelable, bool Direct = true, string? Topic = null)
{
    /// <summary>응원 말풍선인가(앞에 도전 이모지, 받은 응원에는 [답장 응원], ADR 0154).</summary>
    public bool Cheer => Topic is not null;
    public string Emoji => CheerTopics.Emoji(Topic);
}

/// <summary>대화 한 줄기: 상대(이름 · 역할 · 부서만) + 말풍선(오래된 것부터).</summary>
public sealed record MsgThread(MsgCard With, long Key, IReadOnlyList<MsgBubble> Items);

/// <summary>쪽지함 한 줄.</summary>
public sealed record MsgRow(long Id, string Kind, string Who, string? Where, string Body, DateTime SentUtc)
{
    public bool Unread { get; init; }
    public bool Anonymous { get; init; }
    public bool Broadcast => Kind == MessageKinds.Broadcast;
    public bool Feedback => Kind == MessageKinds.Feedback;
    /// <summary>자동 알림(회원 가입 · 부서 참여 신청).</summary>
    public bool System => Kind == MessageKinds.System;
    /// <summary>전체 쪽지 대상("모든 사용자" · "유년부 · 초등부").</summary>
    public string? Target { get; init; }
    /// <summary>보낸 쪽지: 상대가 읽었나(1:1) · 읽은 사람 수 / 받는 사람 수(전체).</summary>
    public bool Read { get; init; }
    public int ReadCount { get; init; }
    public int Total { get; init; }
    public int Replies { get; init; }
    public bool Canceled { get; init; }
    /// <summary>보내기 취소를 누를 수 있나: 단체쪽지는 읽음과 상관없이, 개인쪽지는 상대가 아직 안 읽었을 때만(R-378). 이미 취소했으면 아니다.</summary>
    public bool Cancelable { get; init; }
    /// <summary>보내기 취소 버튼을 보여 줄 종류(개인쪽지 · 단체쪽지). 개선 · 알림은 아니다.</summary>
    public bool CancelKind => Broadcast || Kind == MessageKinds.Direct;
    /// <summary>내가 보낸 쪽지인가(단체쪽지 탭에서 보낸 것 · 받은 것을 함께 보일 때).</summary>
    public bool Mine { get; init; }
    /// <summary>답장 받을 사람(없으면 답장 불가 — 익명).</summary>
    public string? ReplyTo { get; init; }
}

public enum MsgError { None, Empty, TooLong, NoRecipient, NotFound, NotAllowed, AlreadyRead, AlreadyCheered }

/// <summary>
/// 쪽지(ADR 0112, R-325 ~ R-328): 계정끼리 1:1 · 개선 · 불편 접수(superadmin, 익명 가능) · 플랫폼 관리자 전체 쪽지(한 줄 + 대상 + 열거나 지울 때만 생기는 받은 기록).
/// 부서를 넘나들어서 시스템 연결로 읽고, 늘 "나에게 온 것 · 내가 보낸 것"으로만 거른다.
/// </summary>
public sealed class MessageService(ISystemDb systemDb, TimeProvider time)
{
    public const int MaxLength = 1000;
    public const string PlatformName = "플랫폼 관리자";
    public const string SystemName = "도전!!!성경말씀";
    /// <summary>개선 · 불편 쪽지를 받는 계정(사용자 2026-11-17 "superadmin 계정 하나"). 없으면 가장 먼저 만든 플랫폼 관리자.</summary>
    public const string FeedbackAccount = "superadmin";

    private DateTime Now => time.GetUtcNow().UtcDateTime;

    private static IQueryable<string> PlatformAdminNames(AppDbContext ctx) =>
        from ur in ctx.UserRoles join r in ctx.IdentityRoleRows on ur.RoleId equals r.Id join u in ctx.Users on ur.UserId equals u.Id
        where r.Name == IdentityRoles.SuperAdmin select u.UserName!;

    public static string ShortDept(string name, bool lobby) => lobby ? "처음 오신 분" : name.StartsWith("잠실새내교회 ") ? name["잠실새내교회 ".Length..] : name;

    /// <summary>계정 → 표시 이름 · "부서 · 역할"(임시 부서보다 진짜 부서를 먼저). 플랫폼 관리자는 "플랫폼 관리자".</summary>
    private static async Task<Dictionary<string, (string Name, string? Where, int? TenantId, string? Dept)>> WhoAsync(AppDbContext ctx, IEnumerable<string> names, CancellationToken ct)
    {
        var list = names.Distinct().ToList();
        if (list.Count == 0) return [];
        var users = await ctx.Users.AsNoTracking().Where(u => list.Contains(u.UserName!)).Select(u => new { u.Id, u.UserName, u.LastName, u.FirstName }).ToListAsync(ct);
        var ids = users.Select(u => u.Id).ToList();
        var admins = await PlatformAdminNames(ctx).Where(n => list.Contains(n)).ToListAsync(ct);
        var roles = await (from d in ctx.DeptRoles.IgnoreQueryFilters() join t in ctx.Tenants on d.TenantId equals t.Id
                           where ids.Contains(d.UserId!) select new { d.UserId, d.TenantId, d.RoleCode, t.Name, t.IsLobby }).ToListAsync(ct);
        return users.ToDictionary(u => u.UserName!, u =>
        {
            if (admins.Contains(u.UserName!)) return (PlatformName, (string?)null, (int?)null, (string?)null);
            var r = roles.Where(x => x.UserId == u.Id).OrderBy(x => x.IsLobby).FirstOrDefault();
            var dept = r is null ? null : ShortDept(r.Name, r.IsLobby);
            return (AppUser.FullName(u.LastName, u.FirstName), r is null ? null : $"{dept} · {UserRole.LabelOf(UserRole.KindOf(r.RoleCode))}", r?.TenantId, dept);
        });
    }

    /// <summary>나에게 보이는 전체 쪽지(취소 안 됨, 대상이 없거나 내 소속 부서가 대상).</summary>
    private static IQueryable<Message> Broadcasts(AppDbContext ctx, string userName)
    {
        var myTenants = from d in ctx.DeptRoles.IgnoreQueryFilters() join u in ctx.Users on d.UserId equals u.Id where u.UserName == userName select d.TenantId;
        return ctx.Messages.Where(m => m.Kind == MessageKinds.Broadcast && m.CanceledUtc == null && m.SenderUserName != userName
            && (!ctx.MessageTargets.Any(t => t.MessageId == m.Id) || ctx.MessageTargets.Any(t => t.MessageId == m.Id && myTenants.Contains(t.TenantId))));
    }

    /// <summary>
    /// 안 읽은 쪽지 수(머리말 ✉ · 홈 띠 · 팝업). 모든 화면 머리말에서 부르므로, 쪽지 표가 아직 DB 에 없거나(배포 뒤 마이그레이션 전) 읽기에 실패하면
    /// 화면 전체가 멈추지 않게 0 으로 본다(2026-11-17 운영: SQL 실행 화면까지 열리지 않던 일).
    /// </summary>
    public async Task<int> UnreadAsync(string userName, CancellationToken ct = default)
    {
        try { return await CountUnreadAsync(userName, ct); }
        catch (Exception e) when (e is System.Data.Common.DbException or InvalidOperationException && e is not OperationCanceledException) { return 0; }
    }

    private async Task<int> CountUnreadAsync(string userName, CancellationToken ct)
    {
        await using var ctx = systemDb.Create(userName);
        var direct = await ctx.Messages.CountAsync(m => m.RecipientUserName == userName && !m.RecipientDeleted && m.ReadUtc == null && m.CanceledUtc == null, ct);
        var bc = await Broadcasts(ctx, userName).CountAsync(m => !ctx.MessageReceipts.Any(r => r.MessageId == m.Id && r.UserName == userName && (r.ReadUtc != null || r.DeletedUtc != null)), ct);
        return direct + bc;
    }

    public async Task<List<MsgRow>> InboxAsync(string userName, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(userName);
        var direct = await ctx.Messages.AsNoTracking().Where(m => m.RecipientUserName == userName && !m.RecipientDeleted && m.CanceledUtc == null).ToListAsync(ct);
        var bc = await Broadcasts(ctx, userName).AsNoTracking().ToListAsync(ct);
        var receipts = await ctx.MessageReceipts.AsNoTracking().Where(r => r.UserName == userName).ToDictionaryAsync(r => r.MessageId, ct);
        bc = bc.Where(m => receipts.GetValueOrDefault(m.Id)?.DeletedUtc is null).ToList();
        var who = await WhoAsync(ctx, direct.Concat(bc).Select(m => m.SenderUserName).OfType<string>(), ct);
        var targets = await TargetTextAsync(ctx, bc.Select(m => m.Id).ToList(), ct);
        return direct.Select(m => Row(m, m.SenderUserName, who) with { Unread = m.ReadUtc is null })
            .Concat(bc.Select(m => Row(m, m.SenderUserName, who) with { Unread = receipts.GetValueOrDefault(m.Id)?.ReadUtc is null, Target = targets.GetValueOrDefault(m.Id) }))
            .OrderByDescending(r => r.SentUtc).ToList();
    }

    public async Task<List<MsgRow>> SentAsync(string userName, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(userName);
        var list = await ctx.Messages.AsNoTracking().Where(m => m.SenderUserName == userName && !m.SenderDeleted).OrderByDescending(m => m.SentUtc).Take(200).ToListAsync(ct);
        var who = await WhoAsync(ctx, list.Select(m => m.RecipientUserName).OfType<string>(), ct);
        var bcIds = list.Where(m => m.Kind == MessageKinds.Broadcast).Select(m => m.Id).ToList();
        var targets = await TargetTextAsync(ctx, bcIds, ct);
        var reads = await ctx.MessageReceipts.Where(r => bcIds.Contains(r.MessageId) && r.ReadUtc != null).GroupBy(r => r.MessageId).Select(g => new { g.Key, N = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.N, ct);
        var replies = await ctx.Messages.Where(m => m.ReplyToId != null && bcIds.Contains(m.ReplyToId.Value)).GroupBy(m => m.ReplyToId!.Value).Select(g => new { g.Key, N = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.N, ct);
        var rows = new List<MsgRow>();
        foreach (var m in list)
        {
            if (m.Kind == MessageKinds.Broadcast)
                rows.Add(new MsgRow(m.Id, m.Kind, targets.GetValueOrDefault(m.Id) ?? "모든 사용자", null, m.Body, m.SentUtc)
                {
                    Target = targets.GetValueOrDefault(m.Id) ?? "모든 사용자", Mine = true, Canceled = m.CanceledUtc is not null, Cancelable = m.CanceledUtc is null, ReadCount = reads.GetValueOrDefault(m.Id),
                    Total = await AudienceAsync(ctx, m.Id, m.SenderUserName, ct), Replies = replies.GetValueOrDefault(m.Id),
                });
            else
            {
                var (name, where, _, _) = m.RecipientUserName is { } r && who.TryGetValue(r, out var w) ? w : ("(지운 계정)", null, null, null);
                rows.Add(new MsgRow(m.Id, m.Kind, name, where, m.Body, m.SentUtc) { Mine = true, Read = m.ReadUtc is not null, ReplyTo = m.RecipientUserName, Canceled = m.CanceledUtc is not null, Cancelable = m.Kind == MessageKinds.Direct && m.CanceledUtc is null && m.ReadUtc is null });
            }
        }
        return rows;
    }

    private static MsgRow Row(Message m, string? from, Dictionary<string, (string Name, string? Where, int? TenantId, string? Dept)> who)
    {
        if (m.Kind == MessageKinds.System) return new MsgRow(m.Id, m.Kind, SystemName, m.SenderLabel, m.Body, m.SentUtc);
        if (from is null)   // 익명 개선 쪽지: 부서만
            return new MsgRow(m.Id, m.Kind, m.SenderTenantId is null && m.SenderLabel?.StartsWith(GuestLabel) == true ? GuestLabel : "익명", m.SenderLabel, m.Body, m.SentUtc) { Anonymous = true };   // 로그인 전 접수(R-393)는 「로그인 전」
        var (name, where, _, _) = who.TryGetValue(from, out var w) ? w : ("(지운 계정)", m.SenderLabel, null, null);
        return new MsgRow(m.Id, m.Kind, name, m.Kind == MessageKinds.Broadcast ? null : where ?? m.SenderLabel, m.Body, m.SentUtc) { ReplyTo = from };
    }

    private static async Task<Dictionary<long, string>> TargetTextAsync(AppDbContext ctx, List<long> ids, CancellationToken ct)
    {
        if (ids.Count == 0) return [];
        var rows = await (from t in ctx.MessageTargets join d in ctx.Tenants on t.TenantId equals d.Id where ids.Contains(t.MessageId) select new { t.MessageId, d.Name, d.IsLobby }).ToListAsync(ct);
        return ids.ToDictionary(i => i, i => rows.Where(r => r.MessageId == i).Select(r => ShortDept(r.Name, r.IsLobby)).ToList() is { Count: > 0 } l ? string.Join(" · ", l.OrderBy(DeptOrder.Key)) : "모든 사용자");
    }

    /// <summary>전체 쪽지를 받는 사람 수(지금 기준).</summary>
    private static async Task<int> AudienceAsync(AppDbContext ctx, long id, string? sender, CancellationToken ct)
    {
        var tids = await ctx.MessageTargets.Where(t => t.MessageId == id).Select(t => t.TenantId).ToListAsync(ct);
        return await AudienceCountAsync(ctx, tids, sender, ct);
    }

    private static async Task<int> AudienceCountAsync(AppDbContext ctx, IReadOnlyCollection<int> tenantIds, string? sender, CancellationToken ct) =>
        tenantIds.Count == 0
            ? await ctx.Users.CountAsync(u => u.UserName != sender, ct)
            : await (from d in ctx.DeptRoles.IgnoreQueryFilters() join u in ctx.Users on d.UserId equals u.Id
                     where tenantIds.Contains(d.TenantId) && u.UserName != sender select u.Id).Distinct().CountAsync(ct);

    /// <summary>보내기 전에 몇 명에게 가는지(확정 시안 쪽지 ⑦).</summary>
    public async Task<int> AudienceCountAsync(string actor, IReadOnlyCollection<int> tenantIds, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(actor);
        return await AudienceCountAsync(ctx, tenantIds, actor, ct);
    }

    /// <summary>쪽지 한 통 열기: 내가 보냈거나 받은(전체 쪽지면 대상인) 것만. 받은 사람이 열면 읽음.</summary>
    public async Task<MsgRow?> OpenAsync(string userName, long id, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(userName);
        var m = await ctx.Messages.SingleOrDefaultAsync(x => x.Id == id, ct);
        if (m is null) return null;
        var mine = m.SenderUserName == userName && !m.SenderDeleted;
        var toMe = m.RecipientUserName == userName && !m.RecipientDeleted && m.CanceledUtc is null;
        var bc = !toMe && m.Kind == MessageKinds.Broadcast && await Broadcasts(ctx, userName).AnyAsync(x => x.Id == id, ct)
            && !await ctx.MessageReceipts.AnyAsync(r => r.MessageId == id && r.UserName == userName && r.DeletedUtc != null, ct);
        if (!mine && !toMe && !bc) return null;
        if (toMe && m.ReadUtc is null) { m.ReadUtc = Now; await ctx.SaveChangesAsync(ct); }
        if (bc)
        {
            var r = await ctx.MessageReceipts.SingleOrDefaultAsync(x => x.MessageId == id && x.UserName == userName, ct);
            if (r is null) ctx.MessageReceipts.Add(new MessageReceipt { MessageId = id, UserName = userName, ReadUtc = Now });
            else r.ReadUtc ??= Now;
            await ctx.SaveChangesAsync(ct);
        }
        if (mine && !toMe)
            return (await SentAsync(userName, ct)).FirstOrDefault(x => x.Id == id);
        var who = await WhoAsync(ctx, m.SenderUserName is { } s ? [s] : [], ct);
        var targets = bc ? await TargetTextAsync(ctx, [id], ct) : [];
        return Row(m, m.SenderUserName, who) with { Target = targets.GetValueOrDefault(id) };
    }

    private static MsgError Check(string? body) =>
        string.IsNullOrWhiteSpace(body) ? MsgError.Empty : body.Trim().Length > MaxLength ? MsgError.TooLong : MsgError.None;

    /// <summary>1:1 쪽지 · 답장(R-325). 받는 사람은 아무 계정(제한 없음, 사용자 2026-11-17 질문 1 → 3).</summary>
    public async Task<MsgError> SendAsync(string userName, string? to, string? body, long? replyTo = null, CancellationToken ct = default) =>
        (await SendDirectAsync(userName, to, body, replyTo, ct)).Error;

    /// <summary>1:1 쪽지를 보내고 새 쪽지 번호도 돌려준다(대화 화면으로 이어 갈 때, R-380).</summary>
    public async Task<(MsgError Error, long Id)> SendDirectAsync(string userName, string? to, string? body, long? replyTo = null, CancellationToken ct = default)
    {
        if (Check(body) is var e and not MsgError.None) return (e, 0);
        if (string.IsNullOrWhiteSpace(to) || to == userName) return (MsgError.NoRecipient, 0);
        await using var ctx = systemDb.Create(userName);
        if (!await ctx.Users.AnyAsync(u => u.UserName == to, ct)) return (MsgError.NoRecipient, 0);
        var who = await WhoAsync(ctx, [userName], ct);
        var me = who.GetValueOrDefault(userName);
        var m = new Message
        {
            Kind = MessageKinds.Direct, SenderUserName = userName, SenderTenantId = me.TenantId, SenderLabel = me.Where, RecipientUserName = to,
            Body = body!.Trim(), SentUtc = Now, ReplyToId = replyTo,
        };
        ctx.Messages.Add(m);
        await ctx.SaveChangesAsync(ct);
        return (MsgError.None, m.Id);
    }

    /// <summary>
    /// 응원 보내기(ADR 0154, R-383 ~ R-385): 1:1 쪽지의 한 종류. 같은 사람에게 보내는 사람 부서 날짜 기준 하루 1번(4가지 도전 합쳐서) —
    /// 이미 보냈으면 AlreadyCheered. DB 유일 색인(UX_Message_Cheer)도 같은 일을 막는다(동시에 두 번 눌러도 한 통).
    /// </summary>
    public async Task<(MsgError Error, long Id)> SendCheerAsync(string userName, string? to, string? topic, string? body, long? replyTo = null, CancellationToken ct = default)
    {
        if (Check(body) is var e and not MsgError.None) return (e, 0);
        if (string.IsNullOrWhiteSpace(to) || to == userName) return (MsgError.NoRecipient, 0);
        topic = CheerTopics.All.Contains(topic ?? "") ? topic : CheerTopics.Mission;
        await using var ctx = systemDb.Create(userName);
        if (!await ctx.Users.AnyAsync(u => u.UserName == to, ct)) return (MsgError.NoRecipient, 0);
        var me = (await WhoAsync(ctx, [userName], ct)).GetValueOrDefault(userName);
        var day = await CheerDayAsync(ctx, me.TenantId, ct);
        if (await ctx.Messages.AnyAsync(m => m.Kind == MessageKinds.Cheer && m.SenderUserName == userName && m.RecipientUserName == to && m.CheerDay == day, ct))
            return (MsgError.AlreadyCheered, 0);
        var m = new Message
        {
            Kind = MessageKinds.Cheer, Topic = topic, CheerDay = day, SenderUserName = userName, SenderTenantId = me.TenantId, SenderLabel = me.Where,
            RecipientUserName = to, Body = body!.Trim(), SentUtc = Now, ReplyToId = replyTo,
        };
        ctx.Messages.Add(m);
        try { await ctx.SaveChangesAsync(ct); }
        catch (DbUpdateException) { return (MsgError.AlreadyCheered, 0); }
        return (MsgError.None, m.Id);
    }

    /// <summary>오늘 내가 응원을 보낸 사람들(계정 이름). "오늘"은 내 소속 부서 시간대.</summary>
    public async Task<HashSet<string>> CheeredTodayAsync(string userName, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(userName);
        var me = (await WhoAsync(ctx, [userName], ct)).GetValueOrDefault(userName);
        var day = await CheerDayAsync(ctx, me.TenantId, ct);
        return (await ctx.Messages.AsNoTracking().Where(m => m.Kind == MessageKinds.Cheer && m.SenderUserName == userName && m.CheerDay == day)
            .Select(m => m.RecipientUserName).ToListAsync(ct)).OfType<string>().ToHashSet(StringComparer.OrdinalIgnoreCase);
    }

    /// <summary>보내는 사람 부서 시간대의 오늘(부서가 없으면 한국 시간).</summary>
    private async Task<DateOnly> CheerDayAsync(AppDbContext ctx, int? tenantId, CancellationToken ct)
    {
        var tz = tenantId is null ? null : await ctx.Tenants.AsNoTracking().Where(t => t.Id == tenantId).Select(t => t.TimeZoneId).FirstOrDefaultAsync(ct);
        return ChallengeBible.Domain.Time.TenantClock.ToTenantDate(time.GetUtcNow(), tz ?? "Asia/Seoul");
    }

    // ---- 대화형 쪽지함(ADR 0151, R-380) --------------------------------------------------------------

    /// <summary>
    /// 대화에 들어가는 쪽지: 개인쪽지(받은 것은 취소 · 내가 지운 것 빼고, 보낸 것은 내가 지운 것만 빼고 — 취소한 것은 「취소함」으로 남는다) +
    /// 내가 보낸 실명 개선 쪽지(받은 개선 쪽지 · 알림은 「알림」으로 간다). 익명 · 자동 알림 · 단체쪽지는 대화가 아니다.
    /// </summary>
    private static IQueryable<Message> ConvMessages(AppDbContext ctx, string me) =>
        ctx.Messages.Where(m => m.SenderUserName != null && m.RecipientUserName != null && m.SenderUserName != m.RecipientUserName && (
            ((m.Kind == MessageKinds.Direct || m.Kind == MessageKinds.Cheer) && ((m.SenderUserName == me && !m.SenderDeleted) || (m.RecipientUserName == me && !m.RecipientDeleted && m.CanceledUtc == null)))
            || (m.Kind == MessageKinds.Feedback && m.SenderUserName == me && !m.SenderDeleted)));

    /// <summary>대화 목록(R-380): 상대별로 묶어 가장 최근 순. 안 읽은 수 = 상대가 보낸 것 중 내가 안 읽은 것.</summary>
    public async Task<List<MsgConv>> ConversationsAsync(string me, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(me);
        var msgs = await ConvMessages(ctx, me).AsNoTracking()
            .Select(m => new { m.Id, m.SenderUserName, m.RecipientUserName, m.Body, m.SentUtc, m.ReadUtc, m.CanceledUtc }).ToListAsync(ct);
        if (msgs.Count == 0) return [];
        var groups = msgs.GroupBy(m => m.SenderUserName == me ? m.RecipientUserName! : m.SenderUserName!).ToList();
        var cards = (await CardsAsync(ctx, me, groups.Select(g => g.Key).ToList(), null, ct)).ToDictionary(c => c.UserName);
        return groups.Select(g =>
        {
            var last = g.OrderByDescending(m => m.SentUtc).ThenByDescending(m => m.Id).First();
            var c = cards.GetValueOrDefault(g.Key);
            var mine = last.SenderUserName == me;
            var text = mine && last.CanceledUtc is not null ? $"{last.Body} · 보내기 취소함" : last.Body;
            return new MsgConv(g.Max(m => m.Id), c?.Name ?? "(지운 계정)", c?.Role ?? "", c?.Dept, mine ? "나: " + text : text, last.SentUtc, mine,
                g.Count(m => m.RecipientUserName == me && m.ReadUtc == null));
        }).OrderByDescending(c => c.LastUtc).ThenByDescending(c => c.Key).ToList();
    }

    /// <summary>
    /// 대화 한 줄기 열기(R-380): key 는 그 대화 안의 쪽지 번호(나에게 보이는 것만). 상대와 주고받은 쪽지를 오래된 순으로, 받은 쪽지는 이때 읽음.
    /// 내 대화가 아니면 null — 남의 쪽지 번호로는 열 수 없다.
    /// </summary>
    public async Task<MsgThread?> ThreadAsync(string me, long key, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(me);
        var k = await ConvMessages(ctx, me).AsNoTracking().Where(m => m.Id == key).Select(m => new { m.SenderUserName, m.RecipientUserName }).FirstOrDefaultAsync(ct);
        if (k is null) return null;
        var other = k.SenderUserName == me ? k.RecipientUserName! : k.SenderUserName!;
        var items = await ConvMessages(ctx, me).Where(m => (m.SenderUserName == me && m.RecipientUserName == other) || (m.SenderUserName == other && m.RecipientUserName == me))
            .OrderBy(m => m.SentUtc).ThenBy(m => m.Id).ToListAsync(ct);
        var bubbles = items.Select(m =>
        {
            var mine = m.SenderUserName == me;
            return new MsgBubble(m.Id, mine, m.Body, m.SentUtc, m.ReadUtc is not null, m.CanceledUtc is not null,
                mine && m.Kind == MessageKinds.Direct && m.CanceledUtc is null && m.ReadUtc is null, m.Kind is MessageKinds.Direct or MessageKinds.Cheer,
                m.Kind == MessageKinds.Cheer ? m.Topic ?? CheerTopics.Mission : null);
        }).ToList();
        var now = Now;
        foreach (var m in items.Where(m => m.RecipientUserName == me && m.ReadUtc == null)) m.ReadUtc = now;   // 열면 읽음
        await ctx.SaveChangesAsync(ct);
        var with = (await CardsAsync(ctx, me, [other], null, ct)).FirstOrDefault() is { } c ? c with { Phone = null, Birthday = null } : new MsgCard(other, "(지운 계정)", "", null, null, null);
        return new MsgThread(with, items.Count == 0 ? key : items.Max(m => m.Id), bubbles);
    }

    /// <summary>대화 상대 카드(최근 대화 칩에서 고를 때, R-380): 읽음 처리 없이 상대만. 내 대화가 아니면 null. 전화 · 생일은 싣지 않는다.</summary>
    public async Task<MsgCard?> PeerAsync(string me, long key, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(me);
        var k = await ConvMessages(ctx, me).AsNoTracking().Where(m => m.Id == key).Select(m => new { m.SenderUserName, m.RecipientUserName }).FirstOrDefaultAsync(ct);
        if (k is null) return null;
        var other = k.SenderUserName == me ? k.RecipientUserName! : k.SenderUserName!;
        return (await CardsAsync(ctx, me, [other], null, ct)).FirstOrDefault() is { } c ? c with { Phone = null, Birthday = null } : null;
    }

    /// <summary>그 사람과의 대화에서 지금 보이는 가장 새 쪽지 번호(없으면 null) — 쪽지를 지운 뒤 대화로 돌아갈 주소를 다시 잡을 때(R-380).</summary>
    public async Task<long?> ConvKeyAsync(string me, string other, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(me);
        var ids = await ConvMessages(ctx, me).Where(m => (m.SenderUserName == me && m.RecipientUserName == other) || (m.SenderUserName == other && m.RecipientUserName == me))
            .Select(m => (long?)m.Id).ToListAsync(ct);
        return ids.Count == 0 ? null : ids.Max();
    }

    /// <summary>알림(R-380): 나에게 온 자동 알림 · 개선 쪽지. 최근 순. markRead 면 연 것으로 친다(알림 모아 보기 화면).</summary>
    public async Task<List<MsgRow>> AlertsAsync(string me, bool markRead = false, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(me);
        var list = await ctx.Messages.Where(m => m.RecipientUserName == me && !m.RecipientDeleted && m.CanceledUtc == null && (m.Kind == MessageKinds.System || m.Kind == MessageKinds.Feedback))
            .OrderByDescending(m => m.SentUtc).ThenByDescending(m => m.Id).ToListAsync(ct);
        var who = await WhoAsync(ctx, list.Select(m => m.SenderUserName).OfType<string>(), ct);
        var rows = list.Select(m => Row(m, m.SenderUserName, who) with { Unread = m.ReadUtc is null }).ToList();
        if (markRead && list.Any(m => m.ReadUtc == null))
        {
            var now = Now;
            foreach (var m in list.Where(m => m.ReadUtc == null)) m.ReadUtc = now;
            await ctx.SaveChangesAsync(ct);
        }
        return rows;
    }

    /// <summary>단체쪽지 탭(R-380): 받은 단체 · 전체 쪽지와 내가 보낸 단체쪽지를 함께, 최근 순(보낸 것은 Mine).</summary>
    public async Task<List<MsgRow>> GroupBoxAsync(string me, CancellationToken ct = default) =>
        (await InboxAsync(me, ct)).Where(r => r.Broadcast).Concat((await SentAsync(me, ct)).Where(r => r.Broadcast))
            .OrderByDescending(r => r.SentUtc).ThenByDescending(r => r.Id).ToList();

    /// <summary>탭 배지(R-380): 대화 · 단체쪽지 · 알림의 안 읽은 수.</summary>
    public async Task<(int Conv, int Group, int Alert)> BoxCountsAsync(string me, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(me);
        var conv = await ctx.Messages.CountAsync(m => (m.Kind == MessageKinds.Direct || m.Kind == MessageKinds.Cheer) && m.RecipientUserName == me && !m.RecipientDeleted && m.CanceledUtc == null && m.ReadUtc == null && m.SenderUserName != null, ct);
        var alert = await ctx.Messages.CountAsync(m => (m.Kind == MessageKinds.System || m.Kind == MessageKinds.Feedback) && m.RecipientUserName == me && !m.RecipientDeleted && m.CanceledUtc == null && m.ReadUtc == null, ct);
        var group = await Broadcasts(ctx, me).CountAsync(m => !ctx.MessageReceipts.Any(r => r.MessageId == m.Id && r.UserName == me && (r.ReadUtc != null || r.DeletedUtc != null)), ct);
        return (conv, group, alert);
    }

    private static async Task<string?> FeedbackTargetAsync(AppDbContext ctx, CancellationToken ct) =>
        await PlatformAdminNames(ctx).Where(n => n == FeedbackAccount).FirstOrDefaultAsync(ct)
        ?? await (from ur in ctx.UserRoles join r in ctx.IdentityRoleRows on ur.RoleId equals r.Id join u in ctx.Users on ur.UserId equals u.Id
                  where r.Name == IdentityRoles.SuperAdmin orderby u.InsertDT select u.UserName).FirstOrDefaultAsync(ct);

    /// <summary>
    /// 자동 알림(R-329, 2026-11-17 사용자): 회원 가입 · 부서 참여 신청이 생기면 superadmin 에게 쪽지 한 통. 보낸 사람 "도전!!!성경말씀", 답장 없음.
    /// 알림이 실패해도 가입 · 신청은 그대로 되게 오류는 삼킨다.
    /// </summary>
    public async Task NotifyAsync(string actor, string label, string body, CancellationToken ct = default)
    {
        try
        {
            await using var ctx = systemDb.Create(actor);
            if (await FeedbackTargetAsync(ctx, ct) is not { } to) return;
            ctx.Messages.Add(new Message { Kind = MessageKinds.System, SenderLabel = label, RecipientUserName = to, Body = body.Length > MaxLength ? body[..MaxLength] : body, SentUtc = Now });
            await ctx.SaveChangesAsync(ct);
        }
        catch (Exception e) when (e is System.Data.Common.DbException or InvalidOperationException or DbUpdateException) { }
    }

    /// <summary>
    /// 부서 알림(2026-11-20 사용자 "승인 대신 통보 쪽지"): 그 부서의 늘 관리자(어드민 역할)와 플랫폼 관리자(superadmin)에게 쪽지 한 통씩. 역할 · 업무로 관리자가 된 사람은 받지 않는다(2027-01-02 사용자, ADR 0197). 보낸 사람 = label, 답장 없음.
    /// 알림이 실패해도 참여 · 연결은 그대로 되게 오류는 삼킨다.
    /// </summary>
    public async Task NotifyDeptAsync(string actor, int tenantId, string label, string body, CancellationToken ct = default)
    {
        try
        {
            await using var ctx = systemDb.Create(actor);
            var adminIds = await DeptMembership.AdminIdsAsync(ctx, ct);
            var to = await (from d in ctx.DeptRoles join u in ctx.Users on d.UserId equals u.Id
                            where d.TenantId == tenantId && d.RoleCode == UserRole.AdminCode && adminIds.Contains(u.Id) select u.UserName!).ToListAsync(ct);
            if (await FeedbackTargetAsync(ctx, ct) is { } boss) to.Add(boss);
            var text = body.Length > MaxLength ? body[..MaxLength] : body;
            foreach (var n in to.Distinct(StringComparer.OrdinalIgnoreCase).Where(n => !n.Equals(actor, StringComparison.OrdinalIgnoreCase)))
                ctx.Messages.Add(new Message { Kind = MessageKinds.System, SenderLabel = label, RecipientUserName = n, Body = text, SentUtc = Now });
            await ctx.SaveChangesAsync(ct);
        }
        catch (Exception e) when (e is System.Data.Common.DbException or InvalidOperationException or DbUpdateException) { }
    }

    /// <summary>한 사람에게 자동 알림 쪽지 한 통(예: 탈퇴 반려). 실패해도 오류는 삼킨다.</summary>
    public async Task SendSystemAsync(string to, string label, string body, CancellationToken ct = default)
    {
        try
        {
            await using var ctx = systemDb.Create("system");
            ctx.Messages.Add(new Message { Kind = MessageKinds.System, SenderLabel = label, RecipientUserName = to, Body = body.Length > MaxLength ? body[..MaxLength] : body, SentUtc = Now });
            await ctx.SaveChangesAsync(ct);
        }
        catch (Exception e) when (e is System.Data.Common.DbException or InvalidOperationException or DbUpdateException) { }
    }

    /// <summary>
    /// 개선 · 불편 접수(R-326): superadmin 에게. 익명이면 보낸 계정 · 이름 · 역할을 남기지 않고 지금 부서 이름만 남긴다(답장 불가).
    /// </summary>
    public async Task<MsgError> FeedbackAsync(string userName, int tenantId, string? body, bool anonymous, CancellationToken ct = default)
    {
        if (Check(body) is var e and not MsgError.None) return e;
        await using var ctx = systemDb.Create(userName);
        var to = await FeedbackTargetAsync(ctx, ct);
        if (to is null) return MsgError.NoRecipient;
        // 보내는 부서는 내 소속 부서만(남의 부서 이름으로 익명 쪽지를 보내지 못하게)
        var member = await (from d in ctx.DeptRoles.IgnoreQueryFilters() join u in ctx.Users on d.UserId equals u.Id where u.UserName == userName && d.TenantId == tenantId select d.Id).AnyAsync(ct);
        var t = member ? await ctx.Tenants.AsNoTracking().Where(x => x.Id == tenantId).Select(x => new { x.Name, x.IsLobby }).FirstOrDefaultAsync(ct) : null;
        var dept = t is null ? null : ShortDept(t.Name, t.IsLobby);
        string? label;
        if (anonymous) label = dept;
        else label = (await WhoAsync(ctx, [userName], ct)).GetValueOrDefault(userName).Where ?? dept;
        ctx.Messages.Add(new Message
        {
            Kind = MessageKinds.Feedback, SenderUserName = anonymous ? null : userName, SenderTenantId = t is null ? null : tenantId, SenderLabel = label,
            RecipientUserName = to, Body = body!.Trim(), SentUtc = Now,
        });
        await ctx.SaveChangesAsync(ct);
        return MsgError.None;
    }

    /// <summary>로그인 전 접수에서 이름 · 연락처 최대 길이(R-393). 보낸 사람 표시(100자) 안에 「로그인 전 · 이름 · 연락처」가 들어가게.</summary>
    public const int GuestNameMax = 20, GuestContactMax = 50;
    /// <summary>로그인 전 접수를 표시하는 보낸 사람 이름.</summary>
    public const string GuestLabel = "로그인 전";

    /// <summary>
    /// 로그인 전 개선 · 불편 접수(R-393, ADR 0155, 2026-12-15 사용자): 첫 화면에서 로그인 없이 superadmin 에게. 플랫폼 전체 접수라 부서는 없다.
    /// 보낸 계정은 없고(SenderUserName null), 보낸 사람 표시에 「로그인 전 · 이름 · 연락처」(이름 · 연락처는 선택)만 남긴다. 답장할 계정이 없다.
    /// 횟수 제한(하루 3번)은 화면이 GuestFeedbackLimiter 로 먼저 막는다.
    /// </summary>
    public async Task<MsgError> GuestFeedbackAsync(string? body, string? name, string? contact, CancellationToken ct = default)
    {
        if (Check(body) is var e and not MsgError.None) return e;
        static string? Clip(string? v, int max) => string.IsNullOrWhiteSpace(v) ? null : v.Trim() is var t && t.Length > max ? t[..max] : v.Trim();
        var label = string.Join(" · ", new[] { GuestLabel, Clip(name, GuestNameMax), Clip(contact, GuestContactMax) }.Where(x => x is not null));
        await using var ctx = systemDb.Create("guest");
        var to = await FeedbackTargetAsync(ctx, ct);
        if (to is null) return MsgError.NoRecipient;
        ctx.Messages.Add(new Message { Kind = MessageKinds.Feedback, SenderUserName = null, SenderTenantId = null, SenderLabel = label, RecipientUserName = to, Body = body!.Trim(), SentUtc = Now });
        await ctx.SaveChangesAsync(ct);
        return MsgError.None;
    }

    /// <summary>전체 쪽지(R-327): 플랫폼 관리자만. 한 줄 + 대상 부서(없으면 모든 사용자). 나중에 들어온 사람에게도 보인다.</summary>
    public async Task<MsgError> BroadcastAsync(string actor, IReadOnlyCollection<int> tenantIds, string? body, CancellationToken ct = default)
    {
        if (Check(body) is var e and not MsgError.None) return e;
        await using var ctx = systemDb.Create(actor);
        if (!await AccountService.IsActivePlatformAdminAsync(ctx, actor, ct)) return MsgError.NotAllowed;
        var m = new Message { Kind = MessageKinds.Broadcast, SenderUserName = actor, Body = body!.Trim(), SentUtc = Now };
        ctx.Messages.Add(m);
        await ctx.SaveChangesAsync(ct);
        foreach (var tid in tenantIds.Distinct()) ctx.MessageTargets.Add(new MessageTarget { MessageId = m.Id, TenantId = tid });
        await ctx.SaveChangesAsync(ct);
        return MsgError.None;
    }

    /// <summary>
    /// 단체쪽지를 보낼 수 있는 부서(R-359, 2026-11-21 사용자): 그 부서에서 교사 · 임원(부서 관리자 포함) 역할인 곳. 임시 부서 · 쉬는 부서는 빼고, 받을 사람 수와 함께.
    /// 학생 · 학부모 · 기타는 없다(받기와 답장만).
    /// </summary>
    public async Task<List<(int Id, string Name, int Count)>> GroupDeptsAsync(string userName, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(userName);
        var rows = await (from d in ctx.DeptRoles.IgnoreQueryFilters() join u in ctx.Users on d.UserId equals u.Id join t in ctx.Tenants on d.TenantId equals t.Id
                          where u.UserName == userName && !t.IsLobby && t.Status == TenantStatus.Active
                          select new { t.Id, t.Name, d.RoleCode }).ToListAsync(ct);
        var list = new List<(int, string, int)>();
        foreach (var r in rows.Where(r => UserRole.KindOf(r.RoleCode) is UserRoleKind.Teacher or UserRoleKind.Officer).DistinctBy(r => r.Id).OrderBy(r => DeptOrder.Key(r.Name)))
            list.Add((r.Id, ShortDept(r.Name, false), await AudienceCountAsync(ctx, [r.Id], userName, ct)));
        return list;
    }

    /// <summary>플랫폼 관리자 단체쪽지 부서 목록(ADR 0150): 정식 부서 모두, 부서 순서, 받을 사람 수와 함께. 플랫폼 관리자가 아니면 빈 목록.</summary>
    public async Task<List<(int Id, string Name, int Count)>> AllDeptsAsync(string actor, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(actor);
        if (!await AccountService.IsActivePlatformAdminAsync(ctx, actor, ct)) return [];
        var list = new List<(int, string, int)>();
        foreach (var t in (await ctx.Tenants.AsNoTracking().Where(t => !t.IsLobby && t.Status == TenantStatus.Active).Select(t => new { t.Id, t.Name }).ToListAsync(ct)).OrderBy(t => DeptOrder.Key(t.Name)))
            list.Add((t.Id, ShortDept(t.Name, false), await AudienceCountAsync(ctx, [t.Id], actor, ct)));
        return list;
    }

    /// <summary>단체쪽지(R-359): 그 부서 사람 모두에게 한 줄(전체 쪽지와 같은 모양, 대상 = 그 부서). 그 부서의 교사 · 임원만. 받은 사람의 [답장]은 보낸 사람에게만.</summary>
    public async Task<MsgError> GroupAsync(string actor, int tenantId, string? body, CancellationToken ct = default)
    {
        if (Check(body) is var e and not MsgError.None) return e;
        if ((await GroupDeptsAsync(actor, ct)).All(d => d.Id != tenantId)) return MsgError.NotAllowed;
        await using var ctx = systemDb.Create(actor);
        var who = await WhoAsync(ctx, [actor], ct);
        var m = new Message { Kind = MessageKinds.Broadcast, SenderUserName = actor, SenderTenantId = tenantId, SenderLabel = who.GetValueOrDefault(actor).Where, Body = body!.Trim(), SentUtc = Now };
        ctx.Messages.Add(m);
        await ctx.SaveChangesAsync(ct);
        ctx.MessageTargets.Add(new MessageTarget { MessageId = m.Id, TenantId = tenantId });
        await ctx.SaveChangesAsync(ct);
        return MsgError.None;
    }

    /// <summary>
    /// 쪽지 화면(/messages, 부서 주소 없음)의 ☰ 메뉴판 부서(R-360, 2026-11-21 사용자): 내가 마지막으로 쓴 부서, 없으면 첫 정식 부서. 소속이 없으면 null(옛 머리말).
    /// </summary>
    public async Task<string?> HomeSlugAsync(string userName, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(userName);
        var rows = await (from d in ctx.DeptRoles.IgnoreQueryFilters() join u in ctx.Users on d.UserId equals u.Id join t in ctx.Tenants on d.TenantId equals t.Id
                          where u.UserName == userName && !t.IsLobby && t.Status == TenantStatus.Active select new { t.Id, t.Name, t.Slug }).ToListAsync(ct);
        if (rows.Count == 0) return null;
        var last = await ctx.UserSettings.AsNoTracking().Where(x => x.UserName == userName).Select(x => x.LastTenantId).FirstOrDefaultAsync(ct);
        return (rows.FirstOrDefault(r => r.Id == last) ?? rows.OrderBy(r => DeptOrder.Key(r.Name)).First()).Slug;
    }

    /// <summary>
    /// [보내기 취소](R-327 · R-359 · R-378): 단체쪽지는 읽음과 상관없이 — 플랫폼 관리자, 또는 보낸 사람 본인(이미 온 답장은 남는다).
    /// 개인쪽지는 보낸 사람 본인만, 상대가 아직 안 읽었을 때만(읽었으면 AlreadyRead). 취소하면 받는 사람 쪽지함에서 사라진다.
    /// </summary>
    public async Task<MsgError> CancelAsync(string actor, long id, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(actor);
        var m = await ctx.Messages.SingleOrDefaultAsync(x => x.Id == id && (x.Kind == MessageKinds.Broadcast || x.Kind == MessageKinds.Direct), ct);
        if (m is null) return MsgError.NotFound;
        if (m.Kind == MessageKinds.Direct)
        {
            if (m.SenderUserName != actor) return MsgError.NotAllowed;
            if (m.CanceledUtc is not null) return MsgError.None;
            if (m.ReadUtc is not null) return MsgError.AlreadyRead;
        }
        // 플랫폼 관리자는 모든 전체 쪽지, 선생님은 내가 보낸 단체쪽지만(R-359)
        else if (m.SenderUserName != actor && !await AccountService.IsActivePlatformAdminAsync(ctx, actor, ct)) return MsgError.NotAllowed;
        m.CanceledUtc ??= Now;
        await ctx.SaveChangesAsync(ct);
        return MsgError.None;
    }

    /// <summary>쪽지를 남겨 두는 날수(R-387). 이보다 오래된 쪽지는 모든 종류가 사라진다.</summary>
    public const int RetentionDays = 30;
    private const int PurgeBatch = 1000;

    /// <summary>
    /// 30일이 지난 쪽지를 모두 지운다(R-387): 개인 · 응원 · 단체 · 개선 · 알림 전부, 받는 사람 · 읽음 기록까지.
    /// 한 번에 1,000통씩 나눠 지워 표를 오래 잠그지 않는다. 지운 통수를 돌려준다.
    /// </summary>
    public async Task<int> PurgeExpiredAsync(CancellationToken ct = default)
    {
        var cutoff = Now.AddDays(-RetentionDays);
        var total = 0;
        while (true)
        {
            await using var ctx = systemDb.Create("purge");
            var ids = await ctx.Messages.Where(m => m.SentUtc < cutoff).OrderBy(m => m.Id).Select(m => m.Id).Take(PurgeBatch).ToListAsync(ct);
            if (ids.Count == 0) return total;
            ctx.MessageTargets.RemoveRange(await ctx.MessageTargets.Where(t => ids.Contains(t.MessageId)).ToListAsync(ct));
            ctx.MessageReceipts.RemoveRange(await ctx.MessageReceipts.Where(r => ids.Contains(r.MessageId)).ToListAsync(ct));
            ctx.Messages.RemoveRange(await ctx.Messages.Where(m => ids.Contains(m.Id)).ToListAsync(ct));
            await ctx.SaveChangesAsync(ct);
            total += ids.Count;
        }
    }

    /// <summary>지우기(R-325): 내 쪽지함에서만. 상대 쪽지함에는 남는다. 전체 쪽지는 내 받은 기록에 지운 때를 남긴다.</summary>
    public async Task<MsgError> DeleteAsync(string userName, long id, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(userName);
        var m = await ctx.Messages.SingleOrDefaultAsync(x => x.Id == id, ct);
        if (m is null) return MsgError.NotFound;
        if (m.SenderUserName == userName) m.SenderDeleted = true;
        else if (m.RecipientUserName == userName) m.RecipientDeleted = true;
        else if (m.Kind == MessageKinds.Broadcast && await Broadcasts(ctx, userName).AnyAsync(x => x.Id == id, ct))
        {
            var r = await ctx.MessageReceipts.SingleOrDefaultAsync(x => x.MessageId == id && x.UserName == userName, ct);
            if (r is null) ctx.MessageReceipts.Add(new MessageReceipt { MessageId = id, UserName = userName, ReadUtc = Now, DeletedUtc = Now });
            else r.DeletedUtc ??= Now;
        }
        else return MsgError.NotFound;
        await ctx.SaveChangesAsync(ct);
        return MsgError.None;
    }

    /// <summary>받는 사람 찾기(R-328): 이름에 q 가 든 계정 — 이름 · 부서 · 역할만. 나는 빼고, 20명까지.</summary>
    public async Task<List<MsgPerson>> SearchAsync(string userName, string? q, CancellationToken ct = default)
    {
        var key = new string((q ?? "").Where(c => !char.IsWhiteSpace(c)).ToArray());
        if (key.Length == 0) return [];
        await using var ctx = systemDb.Create(userName);
        var hits = (await ctx.Users.AsNoTracking().Where(u => u.UserName != userName).Select(u => new { u.UserName, u.LastName, u.FirstName }).ToListAsync(ct))
            .Where(u => AppUser.FullName(u.LastName, u.FirstName).Replace(" ", "").Contains(key, StringComparison.Ordinal)).Take(20).ToList();
        var who = await WhoAsync(ctx, hits.Select(h => h.UserName!), ct);
        return hits.Select(h => who.TryGetValue(h.UserName!, out var w) ? new MsgPerson(h.UserName!, w.Name, w.Where ?? (w.Name == PlatformName ? "플랫폼" : "소속 없음")) : null)
            .OfType<MsgPerson>().OrderBy(p => p.Name, StringComparer.Ordinal).ToList();
    }

    /// <summary>자동 찾기 최소 글자 수(쪽지 시안 값 표: 이름 2글자 이상, R-377).</summary>
    public const int FindMin = 2;
    /// <summary>찾기 결과 최대 사람 수.</summary>
    public const int FindMax = 30;

    /// <summary>
    /// 이름 찾기(R-377, 쪽지 시안 2026-11-30): 모든 부서의 모든 사용자에서 이름에 q 가 든 사람. 2글자 미만이면 빈 목록. 나는 빼고, 가나다순, 30명까지.
    /// 전화번호 · 생일은 보는 사람에 따라 가린다(R-376).
    /// </summary>
    public async Task<List<MsgCard>> FindAsync(string viewer, string? q, CancellationToken ct = default)
    {
        var key = new string((q ?? "").Where(c => !char.IsWhiteSpace(c)).ToArray());
        if (key.Length < FindMin) return [];
        await using var ctx = systemDb.Create(viewer);
        var hits = (await ctx.Users.AsNoTracking().Where(u => u.UserName != viewer).Select(u => new { u.UserName, u.LastName, u.FirstName }).ToListAsync(ct))
            .Where(u => AppUser.FullName(u.LastName, u.FirstName).Replace(" ", "").Contains(key, StringComparison.Ordinal))
            .Select(u => u.UserName!).ToList();
        return (await CardsAsync(ctx, viewer, hits, null, ct)).Take(FindMax).ToList();
    }

    /// <summary>
    /// 부서 명단(R-377): 그 부서 사람 모두, 가나다순. 플랫폼 관리자는 아무 부서, 나머지는 내가 속한 부서만(아니면 null). tenantId 가 없으면 내 첫 부서.
    /// </summary>
    public async Task<(int Id, string Name, List<MsgCard> People)?> RosterAsync(string viewer, int? tenantId, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(viewer);
        var v = await ViewerAsync(ctx, viewer, ct);
        var depts = await ctx.Tenants.AsNoTracking().Where(t => !t.IsLobby && t.Status == TenantStatus.Active).Select(t => new { t.Id, t.Name }).ToListAsync(ct);
        var allowed = v.Platform ? depts : depts.Where(d => v.Depts.ContainsKey(d.Id)).ToList();
        var pick = tenantId is int tid ? allowed.FirstOrDefault(d => d.Id == tid) : allowed.OrderBy(d => DeptOrder.Key(d.Name)).FirstOrDefault();
        if (pick is null) return null;
        var names = await (from d in ctx.DeptRoles.IgnoreQueryFilters() join u in ctx.Users on d.UserId equals u.Id
                           where d.TenantId == pick.Id && u.UserName != viewer select u.UserName!).Distinct().ToListAsync(ct);
        return (pick.Id, ShortDept(pick.Name, false), await CardsAsync(ctx, viewer, names, pick.Id, ct));
    }

    /// <summary>명단 · 부서 고르기에 쓰는 부서들: 플랫폼 관리자는 모든 정식 부서, 나머지는 내가 속한 정식 부서.</summary>
    public async Task<List<(int Id, string Name)>> RosterDeptsAsync(string viewer, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(viewer);
        var v = await ViewerAsync(ctx, viewer, ct);
        return (await ctx.Tenants.AsNoTracking().Where(t => !t.IsLobby && t.Status == TenantStatus.Active).Select(t => new { t.Id, t.Name }).ToListAsync(ct))
            .Where(d => v.Platform || v.Depts.ContainsKey(d.Id)).OrderBy(d => DeptOrder.Key(d.Name)).Select(d => (d.Id, ShortDept(d.Name, false))).ToList();
    }

    /// <summary>받는 사람 카드(쪽지 시안 ③): 이름 · 역할 · 부서만 — 전화번호 · 생일은 싣지 않는다(R-376).</summary>
    public async Task<MsgCard?> PickedAsync(string viewer, string to, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(viewer);
        return (await CardsAsync(ctx, viewer, [to], null, ct)).FirstOrDefault() is { } c ? c with { Phone = null, Birthday = null } : null;
    }

    /// <summary>보는 사람: 플랫폼 관리자인가 + 속한 정식 부서(값 = 그 부서에서 교사 · 임원인가).</summary>
    private static async Task<(bool Platform, Dictionary<int, bool> Depts)> ViewerAsync(AppDbContext ctx, string viewer, CancellationToken ct)
    {
        var platform = await AccountService.IsActivePlatformAdminAsync(ctx, viewer, ct);
        var rows = await (from d in ctx.DeptRoles.IgnoreQueryFilters() join u in ctx.Users on d.UserId equals u.Id join t in ctx.Tenants on d.TenantId equals t.Id
                          where u.UserName == viewer && !t.IsLobby select new { d.TenantId, d.RoleCode }).ToListAsync(ct);
        var depts = rows.GroupBy(r => r.TenantId).ToDictionary(g => g.Key, g => g.Any(r => UserRole.KindOf(r.RoleCode) is UserRoleKind.Teacher or UserRoleKind.Officer));
        return (platform, depts);
    }

    /// <summary>
    /// 사람 조회 가림(R-376, 쪽지 시안 값 표 「사람 조회 — 보이는 정보」):
    /// 플랫폼 관리자 → 모두 전체 번호 · 생일. 교사 · 임원 → 같은 부서 전체 번호 · 생일, 다른 부서 끝 4자리.
    /// 학생 · 학부모 · 기타 → 같은 부서 끝 4자리 · 생일, 다른 부서 끝 4자리. 플랫폼 관리자 계정은 번호 · 생일을 싣지 않는다.
    /// 보이는 부서는 같은 부서가 있으면 그 부서(forTenant 가 있으면 그 부서), 없으면 그 사람의 첫 정식 부서.
    /// </summary>
    private static async Task<List<MsgCard>> CardsAsync(AppDbContext ctx, string viewer, IReadOnlyCollection<string> names, int? forTenant, CancellationToken ct)
    {
        if (names.Count == 0) return [];
        var v = await ViewerAsync(ctx, viewer, ct);
        var users = await ctx.Users.AsNoTracking().Where(u => names.Contains(u.UserName!)).Select(u => new { u.Id, u.UserName, u.LastName, u.FirstName, u.PhoneNumber }).ToListAsync(ct);
        var ids = users.Select(u => u.Id).ToList();
        var admins = (await PlatformAdminNames(ctx).Where(n => names.Contains(n)).ToListAsync(ct)).ToHashSet();
        var roles = await (from d in ctx.DeptRoles.IgnoreQueryFilters() join t in ctx.Tenants on d.TenantId equals t.Id
                           where ids.Contains(d.UserId!) select new { d.UserId, d.TenantId, d.RoleCode, t.Name, t.IsLobby }).ToListAsync(ct);
        var people = await ctx.People.IgnoreQueryFilters().AsNoTracking().Where(p => p.UserId != null && ids.Contains(p.UserId!) && p.LeftOn == null)
            .Select(p => new { p.UserId, p.TenantId, p.Phone1, p.Phone2, p.BirthMonth, p.BirthDay }).ToListAsync(ct);
        var settings = await ctx.UserSettings.AsNoTracking().Where(s => names.Contains(s.UserName)).Select(s => new { s.UserName, s.BirthMonth, s.BirthDay }).ToListAsync(ct);
        var list = new List<MsgCard>();
        foreach (var u in users)
        {
            var name = AppUser.FullName(u.LastName, u.FirstName);
            if (admins.Contains(u.UserName!)) { list.Add(new MsgCard(u.UserName!, name, PlatformName, null, null, null)); continue; }
            var mine = roles.Where(r => r.UserId == u.Id).ToList();
            var r = mine.FirstOrDefault(x => x.TenantId == forTenant)
                ?? mine.Where(x => !x.IsLobby && v.Depts.ContainsKey(x.TenantId)).OrderBy(x => DeptOrder.Key(x.Name)).FirstOrDefault()
                ?? mine.Where(x => !x.IsLobby).OrderBy(x => DeptOrder.Key(x.Name)).FirstOrDefault()
                ?? mine.FirstOrDefault();
            var shared = r is { IsLobby: false } && v.Depts.ContainsKey(r.TenantId);
            var full = v.Platform || (shared && v.Depts[r!.TenantId]);
            var p = people.FirstOrDefault(x => x.UserId == u.Id && x.TenantId == r?.TenantId) ?? people.FirstOrDefault(x => x.UserId == u.Id);
            var raw = p?.Phone1 ?? p?.Phone2 ?? u.PhoneNumber;
            var s = settings.FirstOrDefault(x => x.UserName == u.UserName);
            var bday = p?.BirthMonth is not null ? BirthText(p.BirthMonth, p.BirthDay) : BirthText(s?.BirthMonth, s?.BirthDay);
            list.Add(new MsgCard(u.UserName!, name, r is null ? "소속 없음" : UserRole.LabelOf(UserRole.KindOf(r.RoleCode)), r is null ? null : ShortDept(r.Name, r.IsLobby),
                full ? FullPhone(raw) : Last4(raw), full || shared ? bday : null));
        }
        return list.OrderBy(c => c.Name, StringComparer.Ordinal).ToList();
    }

    /// <summary>전체 번호 「010-2345-6789」(숫자만 골라 3-4-4 · 서울 2-4-4 · 3-3-4). 모양을 모르면 숫자만.</summary>
    public static string? FullPhone(string? raw) => AccountService.PhoneDigits(raw) switch
    {
        null => null,
        { Length: 11 } d => $"{d[..3]}-{d[3..7]}-{d[7..]}",
        { Length: 10 } d when d.StartsWith("02") => $"{d[..2]}-{d[2..6]}-{d[6..]}",
        { Length: 10 } d => $"{d[..3]}-{d[3..6]}-{d[6..]}",
        { Length: 9 } d when d.StartsWith("02") => $"{d[..2]}-{d[2..5]}-{d[5..]}",
        var d => d,
    };

    /// <summary>끝 4자리 「****-5678」. 숫자가 4개보다 적으면 싣지 않는다.</summary>
    public static string? Last4(string? raw) => AccountService.PhoneDigits(raw) is { Length: >= 4 } d ? "****-" + d[^4..] : null;

    /// <summary>생일 「3월 14일」(연도 없음).</summary>
    public static string? BirthText(byte? m, byte? d) => m is >= 1 and <= 12 && d is >= 1 and <= 31 ? $"{m}월 {d}일" : null;

    /// <summary>받는 사람 한 명(답장 · 고른 뒤 표시).</summary>
    public async Task<MsgPerson?> PersonAsync(string userName, string to, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(userName);
        var who = await WhoAsync(ctx, [to], ct);
        return who.TryGetValue(to, out var w) ? new MsgPerson(to, w.Name, w.Where ?? (w.Name == PlatformName ? "플랫폼" : "소속 없음")) : null;
    }

    public static string Text(MsgError e) => e switch
    {
        MsgError.Empty => "내용을 써 주세요.",
        MsgError.TooLong => $"쪽지는 {MaxLength:N0}자까지 써요.",
        MsgError.NoRecipient => "받는 사람을 골라 주세요.",
        MsgError.NotFound => "쪽지를 찾을 수 없어요.",
        MsgError.NotAllowed => "플랫폼 관리자만 할 수 있어요.",
        MsgError.AlreadyRead => "상대가 이미 읽어서 보내기를 취소할 수 없어요.",
        _ => "",
    };
}
