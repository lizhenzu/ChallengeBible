using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Web.Tenancy;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

/// <summary>할 일 종류(ADR 0100). "누가 보나" 규칙의 줄 단위.</summary>
public static class TodoKinds
{
    public const string Gift = "gift", Notice = "notice", Birthday = "birthday", Newcomer = "newcomer", Approve = "approve", Attendance = "attendance";
    public static readonly string[] All = [Gift, Notice, Birthday, Newcomer, Approve, Attendance];
    public static string Label(string k) => k switch
    {
        Gift => "선물 사기 · 전하기", Notice => "선물 대상 알림 · 링크", Birthday => "생일 링크 보내기",
        Newcomer => "데려온 사람 정하기", Approve => "승인 · 진급", Attendance => "출석(주일)", _ => k,
    };
}

/// <summary>할 일을 볼 사람 묶음(ADR 0100): 관리자 · 부장 부감 서기 · 지도 · 선물 담당(업무 꼬리표) · 담임(일반 반 선생님).</summary>
public static class TodoRoles
{
    public const string Admin = "admin", Officer = "officer", Director = "director", Gift = "gift", Homeroom = "homeroom";
    public static readonly string[] All = [Admin, Officer, Director, Gift, Homeroom];
    /// <summary>부장 · 부감 · 서기(2026-11-16 사용자 "임원(부장 + 부감 + 서기)").</summary>
    public static readonly string[] OfficerCodes = ["T1005", "T1006", "T1008"];
    public const string DirectorCode = "T1004";
    public const string GiftTag = "Gift";
    public static string Label(string r) => r switch { Admin => "관리자", Officer => "부장 · 부감 · 서기", Director => "지도", Gift => "선물 담당", Homeroom => "담임", _ => r };

    /// <summary>공통 규칙의 기본값(확정 시안 오늘할일 ④): 줄이 없으면 이 값.</summary>
    public static IReadOnlyList<string> Default(string kind) => kind switch
    {
        TodoKinds.Gift or TodoKinds.Newcomer => [Admin, Officer, Director, Gift],
        // 담임도 선물 대상 알림을 본다 — 담임에게는 우리 반(새친구반 포함) 아이 것만(2026-12-02 사용자, R-371)
        TodoKinds.Notice => [Admin, Officer, Director, Gift, Homeroom],
        TodoKinds.Birthday => [Homeroom],
        TodoKinds.Approve => [Admin],
        TodoKinds.Attendance => [Admin, Homeroom],
        _ => [],
    };
}

/// <summary>할 일 카드 하나. Href 가 있으면 화면을 여는 일, 버튼(Buy · Deliver · Link)이 있으면 그 자리에서 끝내는 일.</summary>
public sealed record TodoItem(string Kind, string Section, string Icon, string Title, string? Text)
{
    public string? Note { get; init; }
    /// <summary>"late"(3일 넘게 아무도 처리 안 함) · "done"(누가 처리함, 다음 단계) · "".</summary>
    public string Tone { get; init; } = "";
    public long? GiftId { get; init; }
    public string? Href { get; init; }
    public string? HrefLabel { get; init; }
    /// <summary>[부모님께 보내기] · [안내글 복사]를 붙일 선물(확정 시안 생일링크-부모안내 ①).</summary>
    public long? ShareId { get; init; }
    /// <summary>무슨 일 · 왜 해야 하나(확정 시안 할일타임라인).</summary>
    public string? Why { get; init; }
    /// <summary>필요한 정보(이름 · 값).</summary>
    public IReadOnlyList<(string Key, string Value)> Info { get; init; } = [];
    /// <summary>진행 타임라인(선물 일만).</summary>
    public IReadOnlyList<TimelineStep> Steps { get; init; } = [];
    /// <summary>카드 제목(확정 시안 오늘 할 일 K2, 2026-11-28): 「이름 · 선물」. 없으면 Title.</summary>
    public string? Headline { get; init; }
    /// <summary>제목 아래 한 줄(종류 · 가격 등).</summary>
    public string? Sub { get; init; }
    /// <summary>왜 내게 보이나: 「선물 담당이라 보여요」 · 「담임이라 보여요」(누가 보나 규칙에서 나를 포함시킨 역할).</summary>
    public string? Via { get; init; }
    /// <summary>「다른 묶음에도 할 일이 있어요」 목록에 쓰는 짧은 말.</summary>
    public string? Brief { get; init; }
    // ── 선물 대상 아이별 카드(확정 시안 M4 「민트 · 선물 대상 아이별 시간표」, 2026-11-29) ──
    /// <summary>프로그램 칸(성경미션 · 성경통독 · 성경필사 · 부서).</summary>
    public string? Program { get; init; }
    /// <summary>종류 칸(개인 선물 · 가족팀 선물 …, GiftOrderService.KindLabel).</summary>
    public string? KindChip { get; init; }
    /// <summary>종류 옆 세부 글자(1,000점 · 2,000점 단계 · 2독 · 생일 12/10 · 4번째 출석 · ○○을 데려옴).</summary>
    public string? Detail { get; init; }
    /// <summary>상태 알약: late(아무도 안 함) · mine(내 차례) · wait(기한 안). 카드 순서도 이 차례.</summary>
    public string? Status { get; init; }
    /// <summary>세로 시간표 줄(한 일 · 지금 · 할 일 · 예정). 있으면 아이별 카드.</summary>
    public IReadOnlyList<TodoRow>? Rows { get; init; }
    public int DoneRows { get; init; }
    public int TodoRows { get; init; }
    // ── 챙길 아이 카드(디자인 캔버스 대지 01 · 02 확정본, 2026-12-01) ──
    /// <summary>선물 종류(GiftKinds) — 종류 배지.</summary>
    public string? GiftKind { get; init; }
    /// <summary>선물 처리 칸: pick · buy · give.</summary>
    public string? Step { get; init; }
    public string? ItemName { get; init; }
    public int Price { get; init; }
    public DateOnly? OpenUntil { get; init; }
    public bool Expired { get; init; }
    public bool NoAccount { get; init; }
    /// <summary>조건 · 기한 설명(「생일 11/28 · 믿음반」).</summary>
    public string? Cond { get; init; }
    /// <summary>쿠팡 상품 주소(있으면 「쿠팡에서 보기」, 7장 ①).</summary>
    public string? CoupangUrl { get; init; }
}

/// <summary>세로 시간표 한 줄. Kind: d(한 일) · mark(지금 줄) · late · now · plan(예정).</summary>
public sealed record TodoRow(string Kind, string Left, string? Left2, string Title, string? Sub);

/// <summary>오늘 할 일 화면: 묶음(탭) 3개 — 선물 · 승인 · 생일. 출석 할 일은 화면에 보이지 않는다(2026-11-28 사용자).</summary>
public static class TodoTabs
{
    public const string Gift = "gift", Approve = "approve", Birthday = "birthday";
    public static readonly (string Key, string Title)[] All = [(Gift, "선물"), (Approve, "승인"), (Birthday, "생일")];
    public static string Of(TodoItem i) => i.Section;
}

public sealed record TodoBoard(string Name, IReadOnlyList<TodoItem> Items, DateOnly? SnoozedUntil)
{
    /// <summary>화면에 보이는 할 일(출석은 빼고, 2026-11-28 사용자).</summary>
    public IReadOnlyList<TodoItem> Shown => Items.Where(i => i.Section != "attendance").ToList();
}

public enum TodoError { None, NotFound, NotYours, BadState }

/// <summary>
/// 오늘 할 일(ADR 0100, 확정 시안 오늘할일): 이 부서에서 내가 볼 수 있는 할 일을 모아, 그 자리에서 버튼 하나로 끝내게 한다.
/// 누가 무엇을 보나 = 부서 규칙(있으면) → 공통 규칙(플랫폼) → 코드 기본값. 선물은 그룹 누구나 사고(구매자 이름 표시) 누구나 전하고, [전달 완료]면 사라진다.
/// 출석은 주일 당일만, 생일 링크는 담임 · 생일 30일 안(선물이 열린 동안) · 아이가 고르면 사라진다. 기존 메뉴는 그대로 두고 같은 데이터를 쓴다.
/// </summary>
public sealed class TodoService(IAppDb db, RequestScope scope, TenantContext tenant, TenantClock clock, TimeProvider time,
    GiftOrderService orders, BirthdayGiftService birthdays, NewcomerGiftService newcomers, ReadingGiftService readings, CopyGiftService copies,
    TeamGiftService teamGifts, AttendanceService attendance, RuleService ruleSet)
{
    public const int LateDays = 3;
    private string Me => scope.UserName ?? throw new InvalidOperationException("로그인한 요청에서만 써요.");
    private string Slug => tenant.Current.Slug;
    public DateOnly Today => clock.Today(tenant.Current.TimeZoneId);

    /// <summary>이 부서의 규칙: 부서 줄이 있으면 부서 것(Custom = true), 없으면 공통 줄 → 기본값.</summary>
    public async Task<(bool Custom, IReadOnlyDictionary<string, IReadOnlyList<string>> Rules)> RulesAsync(CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        // 테넌트 격리(D20): 이 부서 줄과 공통 줄만 쿼리에서 고른다(전량 읽고 메모리에서 거르지 않는다)
        var tid = tenant.Current.Id;
        var rows = await ctx.TodoRules.AsNoTracking().Where(r => r.TenantId == tid || r.TenantId == null).Select(r => new { r.TenantId, r.Kind, r.Roles }).ToListAsync(ct);
        var mine = rows.Where(r => r.TenantId == tenant.Current.Id).ToList();
        var common = rows.Where(r => r.TenantId == null).ToList();
        var src = mine.Count > 0 ? mine : common;
        return (mine.Count > 0, TodoKinds.All.ToDictionary(k => k, k => src.FirstOrDefault(r => r.Kind == k) is { } r ? Split(r.Roles) : TodoRoles.Default(k)));
    }

    public static IReadOnlyList<string> Split(string roles) => roles.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).Where(TodoRoles.All.Contains).ToList();

    /// <summary>나의 묶음: 관리자 · 부장 부감 서기 · 지도 · 선물 담당 · 담임(맡은 일반 반이 있으면).</summary>
    private async Task<(HashSet<string> Roles, AttendScope Scope)> MineAsync(AppDbContext ctx, CancellationToken ct)
    {
        var roles = new HashSet<string>();
        if (tenant.IsAdmin) roles.Add(TodoRoles.Admin);
        var code = (tenant.RoleCode ?? "").Trim();
        if (TodoRoles.OfficerCodes.Contains(code)) roles.Add(TodoRoles.Officer);
        if (code == TodoRoles.DirectorCode) roles.Add(TodoRoles.Director);
        var uid = await ctx.Users.Where(u => u.UserName == Me).Select(u => u.Id).FirstOrDefaultAsync(ct);
        if (uid is not null && await ctx.MemberTags.AnyAsync(t => t.UserId == uid && t.Tag == TodoRoles.GiftTag, ct)) roles.Add(TodoRoles.Gift);
        var sc = await attendance.ScopeAsync(Me, ct);
        if (sc.Classes.Count > 0 || sc.NewcomerStaff) roles.Add(TodoRoles.Homeroom);   // 새친구반 담당도 담임(2026-12-02 사용자)
        return (roles, sc);
    }

    /// <summary>선물 대상 알림을 부서 전체로 보나: 담임 말고 다른 역할(관리자 · 임원 · 지도 · 선물 담당)로 보면 전체, 담임으로만 보면 우리 반 아이 것만(R-371).</summary>
    private static bool NoticeAll(IReadOnlyDictionary<string, IReadOnlyList<string>> rules, HashSet<string> roles) =>
        rules[TodoKinds.Notice].Any(r => r != TodoRoles.Homeroom && roles.Contains(r));

    /// <summary>내가 가르치는 반(일반 반 + 새친구반)의 아이 PersonId.</summary>
    private async Task<HashSet<int>> MyKidsAsync(AppDbContext ctx, CancellationToken ct)
    {
        var me = await (from u in ctx.Users join p in ctx.People on u.Id equals p.UserId where u.UserName == Me select (int?)p.Id).FirstOrDefaultAsync(ct);
        if (me is null) return [];
        var classIds = await ctx.ClassMembers.AsNoTracking().Where(m => m.PersonId == me && m.IsTeacher).Select(m => m.ClassId).ToListAsync(ct);
        return (await ctx.ClassMembers.AsNoTracking().Where(m => !m.IsTeacher && classIds.Contains(m.ClassId)).Select(m => m.PersonId).ToListAsync(ct)).ToHashSet();
    }

    /// <summary>내가 볼 수 있는 할 일 종류.</summary>
    public async Task<HashSet<string>> VisibleKindsAsync(CancellationToken ct = default)
    {
        if (tenant.IsLobby) return [];
        var (_, rules) = await RulesAsync(ct);
        await using var ctx = db.Create();
        var (roles, _) = await MineAsync(ctx, ct);
        return rules.Where(r => r.Value.Any(roles.Contains)).Select(r => r.Key).ToHashSet();
    }

    public async Task<TodoBoard> BoardAsync(CancellationToken ct = default)
    {
        var items = new List<TodoItem>();
        if (tenant.IsLobby) return new("", items, null);
        var (_, rules) = await RulesAsync(ct);
        await using var ctx = db.Create();
        var (roles, sc) = await MineAsync(ctx, ct);
        bool See(string kind) => rules[kind].Any(roles.Contains);
        // 왜 보이나(시안 「선물 담당이라 보여요」): 규칙에 든 내 역할 중 가장 구체적인 것 하나
        string? Via(string kind) => new[] { TodoRoles.Gift, TodoRoles.Homeroom, TodoRoles.Director, TodoRoles.Officer, TodoRoles.Admin }
            .Where(r => roles.Contains(r) && rules[kind].Contains(r)).Select(r => TodoRoles.Label(r)).FirstOrDefault() is { } lbl ? lbl + Ira(lbl) + " 보여요" : null;
        var name = await ctx.Users.Where(u => u.UserName == Me).Select(u => AppUser.FullName(u.LastName, u.FirstName)).FirstOrDefaultAsync(ct) ?? Me;
        var snooze = await ctx.UserSettings.Where(s => s.UserName == Me).Select(s => s.TodoSnoozedUntil).FirstOrDefaultAsync(ct);
        var now = time.GetUtcNow().UtcDateTime;
        var today = Today;

        if (See(TodoKinds.Gift) || See(TodoKinds.Notice) || See(TodoKinds.Birthday))
        {
            // 선물 생김 · 기한 지남(관리 › 선물과 같다)
            await teamGifts.EnsureAsync(ct);
            await birthdays.EnsureAsync(ct);
            await newcomers.EnsureAsync(ct);
            await readings.EnsureAsync(ct);
            await copies.EnsureAsync(ct);
        }
        // 선물 일(확정 시안 할일타임라인, 2026-11-16): 카드에는 설명 · 정보 · 타임라인 · [선물 처리 화면으로]만. 완료는 선물 처리 화면에서
        // [이동] = 실제 메뉴(관리 › 선물 처리)의 그 탭으로 가서 그 건을 펼쳐 강조(2026-11-16 사용자 "이동은 그 메뉴로 가는 것까지"). 관리 메뉴는 부서 관리자만
        string? Work(string step, long id) => tenant.IsAdmin ? $"/{Slug}/admin/gifts?s={step}&hit={id}#g{id}" : null;
        string? WorkLabel = tenant.IsAdmin ? "선물 처리로 이동" : null;
        var tzi = TimeZoneInfo.FindSystemTimeZoneById(tenant.Current.TimeZoneId);
        var markText = $"지금 · {today:M월 d일} {(today.DayOfWeek == DayOfWeek.Sunday ? "주일" : TodoCardFmt.DayName(today))}";
        var newcomerVisits = (await ruleSet.ForDateAsync(today, ct)).Gifts.NewcomerVisits;
        // 선물 대상 아이별 카드(시안 M4): 프로그램 칸 · 종류 칸 · 세부 글자 · 세로 시간표
        TodoItem Gift(string kind, string icon, string title, GiftOrderRow g, IReadOnlyList<TimelineStep> steps, string status, string? sub, string? role, string? href, string? hrefLabel, string? why = null, long? shareId = null, string? tone = null, string? via = null)
        {
            var (rows, d, t) = TodoCardFmt.Rows(steps, g.OpenUntil, g.NoAccount, g.Kind is GiftKinds.Reading or GiftKinds.Copy ? GiftOrderService.KindLabel(g.Kind) : null, role ?? "선물 담당", markText, tzi, g.State == GiftStates.Expired);
            return new TodoItem(kind, "gift", icon, title, null)
            {
                Headline = g.Who, Sub = sub, Via = via, Program = TodoCardFmt.Program(g.Kind), KindChip = $"{GiftOrderService.KindLabel(g.Kind)} 선물",
                Detail = TodoCardFmt.Detail(g, newcomerVisits), Status = status, Rows = rows, DoneRows = d, TodoRows = t,
                GiftId = g.Id, Tone = tone ?? "", Href = href, HrefLabel = hrefLabel, Why = why, ShareId = shareId, Steps = steps,
                GiftKind = g.Kind, Step = CareFmt.StepOf(g.State), ItemName = g.ItemName, Price = g.State is GiftStates.Open or GiftStates.Expired ? g.MaxAmount : g.Price,
                OpenUntil = g.OpenUntil, Expired = g.State == GiftStates.Expired, NoAccount = g.NoAccount, Cond = CareFmt.Cond(g, newcomerVisits), CoupangUrl = g.CoupangUrl,
            };
        }
        if (See(TodoKinds.Gift))
        {
            var buy = await orders.ListAsync(GiftOrderService.Buy, 100, ct);
            var give = await orders.ListAsync(GiftOrderService.Give, 100, ct);
            var logs = await GiftTimeline.LogsAsync(ctx, buy.Concat(give).Select(g => g.Id).ToList(), ct);
            IReadOnlyList<TimelineStep> Steps(GiftOrderRow g) => GiftTimeline.Build(g.Kind, g.State, g.NoAccount, g.CreatedUtc, g.PickedUtc, logs.GetValueOrDefault(g.Id) ?? [], now, LateDays);
            foreach (var g in buy)
            {
                var days = g.PickedUtc is { } p ? (int)(now - p).TotalDays : 0;
                items.Add(Gift(TodoKinds.Gift, "🎁", $"사 주세요 · {g.Who} · {g.ItemName}", g, Steps(g), days >= LateDays ? "late" : "mine", $"{g.ItemName} · {g.Price:N0}원", "선물 담당",
                    Work("buy", g.Id), WorkLabel, via: Via(TodoKinds.Gift), tone: days >= LateDays ? "late" : ""));
            }
            foreach (var g in give)
            {
                items.Add(Gift(TodoKinds.Gift, "🎁", $"전해 주세요 · {g.Who} · {g.ItemName}", g, Steps(g), "mine", $"{g.ItemName} · {g.Price:N0}원", "선물 담당",
                    Work("give", g.Id), WorkLabel, via: Via(TodoKinds.Gift), tone: "done"));
            }
        }
        if (See(TodoKinds.Notice))
        {
            var pick = await orders.ListAsync(GiftOrderService.Pick, 100, ct);
            if (!NoticeAll(rules, roles))
            {
                // 담임으로만 보면: 우리 반 아이 것만, 생일 선물은 「생일」 묶음에서 따로 보여서 뺀다(R-371)
                var kids = await MyKidsAsync(ctx, ct);
                var ids = pick.Select(g => g.Id).ToList();
                var owner = await ctx.Gifts.AsNoTracking().Where(g => ids.Contains(g.Id)).Select(g => new { g.Id, g.PersonId }).ToDictionaryAsync(g => g.Id, g => g.PersonId, ct);
                pick = pick.Where(g => g.Kind != GiftKinds.Birthday && owner.GetValueOrDefault(g.Id) is int pid && kids.Contains(pid)).ToList();
            }
            // 전체로 보는 사람(관리자 · 선물 담당 …)이 담임이기도 하면 「담임이라 보여요」가 아니라 그 역할로 적는다
            var noticeVia = NoticeAll(rules, roles) ? new[] { TodoRoles.Gift, TodoRoles.Director, TodoRoles.Officer, TodoRoles.Admin }
                .Where(r => roles.Contains(r) && rules[TodoKinds.Notice].Contains(r)).Select(r => TodoRoles.Label(r)).FirstOrDefault() is { } nl ? nl + Ira(nl) + " 보여요" : null : Via(TodoKinds.Notice);
            var logs = await GiftTimeline.LogsAsync(ctx, pick.Select(g => g.Id).ToList(), ct);
            foreach (var g in pick)
            {
                var expired = g.State == GiftStates.Expired;
                items.Add(Gift(TodoKinds.Notice, "🔔", $"{g.Who}{Subject(g.Who)} 선물 대상이 됐어요", g,
                    GiftTimeline.Build(g.Kind, g.State, g.NoAccount, g.CreatedUtc, g.PickedUtc, logs.GetValueOrDefault(g.Id) ?? [], now, LateDays),
                    expired ? "late" : "wait", g.NoAccount ? "선물 대상 · 계정 없음" : "선물 대상", "선물 담당",
                    Work("pick", g.Id), WorkLabel,
                    why: expired ? "고르는 기한이 지났어요. 부서 관리자가 다시 열면 또 고를 수 있어요."
                        : g.NoAccount ? "계정이 없는 아이예요. 부모님께 안내글을 보내 주세요. 부모님이 링크를 눌러 아이와 함께 골라요(로그인 없이)."
                        : "아이 계정에서 직접 고를 수 있어요(계정 연결됨). 혼자 고르기 어려우면 부모님께 안내글을 보내 주세요. 고르면 \"사 주세요\"로 바뀌어요.",
                    shareId: !expired && BirthdayGiftService.LinkKinds.Contains(g.Kind) ? g.Id : null, tone: expired ? "late" : "", via: noticeVia));
            }
        }
        if (See(TodoKinds.Newcomer))
            foreach (var p in await newcomers.PendingAsync(ct))
                items.Add(new(TodoKinds.Newcomer, "gift", "🆕", $"새친구 {p.NewcomerName}{Object(p.NewcomerName)} 데려온 사람 정하기", null)
                { Headline = $"새친구 {p.NewcomerName}", Sub = "데려온 사람 정하기", Via = Via(TodoKinds.Newcomer), Brief = $"새친구 {p.NewcomerName} 정하기",
                  Why = "새친구를 데려온 친구에게 전도 선물을 주려면, 누가 데려왔는지 먼저 정해요.", Info = [("적어 둔 이름", p.Written)], Href = tenant.IsAdmin ? $"/{Slug}/admin/gifts?pick={p.NewcomerId}" : null, HrefLabel = tenant.IsAdmin ? "선물 처리로 이동" : null,
                  Note = tenant.IsAdmin ? null : $"적어 둔 이름: {p.Written}" });
        if (See(TodoKinds.Approve))
        {
            var waiting = await ctx.SignupApplications.AsNoTracking().Where(a => a.Status == SignupStatus.Pending).OrderBy(a => a.InsertDT).Select(a => new { a.FullName, a.InsertDT }).ToListAsync(ct);
            if (waiting.Count > 0)
            {
                var first = waiting[0];
                var ago = (int)(now - first.InsertDT).TotalDays;
                items.Add(new(TodoKinds.Approve, "approve", "✋", $"참여 신청 승인 · {waiting.Count}건", null)
                {
                    Via = Via(TodoKinds.Approve), Brief = $"참여 신청 {waiting.Count}건",
                    Href = $"/{Slug}/admin/members", HrefLabel = "사람 관리로 이동", Why = "새로 가입한 사람이 부서에 들어오려고 기다려요. 명부와 이어서 승인해요.",
                    Info = [("가장 오래된 것", $"{(ago <= 0 ? "오늘" : $"{ago}일 전")} · {first.FullName}")],
                });
            }
            var promos = await ctx.PromotionRequests.AsNoTracking().CountAsync(r => r.TargetTenantId == tenant.Current.Id && r.Status == PromotionStatus.Pending, ct);
            if (promos > 0) items.Add(new(TodoKinds.Approve, "approve", "🎓", $"진급 받기 · {promos}건", null) { Via = Via(TodoKinds.Approve), Brief = $"진급 {promos}건", Href = $"/{Slug}/admin/promotions", HrefLabel = "진급으로 이동", Why = "다른 부서에서 진급해 올라온 사람을 우리 부서로 받아요." });
        }
        if (See(TodoKinds.Birthday) && roles.Contains(TodoRoles.Homeroom))
        {
            var mineKids = await ctx.ClassMembers.AsNoTracking().Where(m => !m.IsTeacher && sc.Classes.Contains(m.ClassId)).Select(m => m.PersonId).ToListAsync(ct);
            var gifts = await ctx.Gifts.AsNoTracking().Where(g => g.Kind == GiftKinds.Birthday && g.State == GiftStates.Open && g.PersonId != null && mineKids.Contains(g.PersonId.Value))
                .Select(g => new { g.Id, g.PersonId, g.SourceKey, g.UserName, g.OpenUntil, g.MaxAmount }).ToListAsync(ct);
            var people = await ctx.People.AsNoTracking().Where(p => gifts.Select(g => g.PersonId!.Value).Contains(p.Id)).ToDictionaryAsync(p => p.Id, p => p.Name, ct);
            var withAccount = (await ctx.People.AsNoTracking().Where(p => gifts.Select(g => g.PersonId!.Value).Contains(p.Id) && p.UserId != null).Select(p => p.Id).ToListAsync(ct)).ToHashSet();
            var blogs = await GiftTimeline.LogsAsync(ctx, gifts.Select(g => g.Id).ToList(), ct);
            foreach (var g in gifts.OrderBy(g => BirthdayGiftService.BirthdayOf(g.SourceKey)))
            {
                var bday = BirthdayGiftService.BirthdayOf(g.SourceKey);
                var left = bday is { } b ? b.DayNumber - today.DayNumber : (int?)null;
                items.Add(new(TodoKinds.Birthday, "birthday", "🎂", $"생일 선물 링크 · {people.GetValueOrDefault(g.PersonId!.Value)}", null)
                {
                    Headline = people.GetValueOrDefault(g.PersonId!.Value), Sub = $"생일 {bday:M.d}{(left is int lf && lf >= 0 ? $" · {lf}일 남음" : "")}", Via = Via(TodoKinds.Birthday),
                    Brief = $"{people.GetValueOrDefault(g.PersonId!.Value)} {(left is int lb && lb >= 0 ? $"{lb}일 남음" : "생일 선물 링크")}",
                    GiftId = g.Id, Note = "아직 안 고름", Href = Work("pick", g.Id), HrefLabel = WorkLabel, ShareId = g.Id,
                    GiftKind = GiftKinds.Birthday, Step = GiftOrderService.Pick, OpenUntil = g.OpenUntil, Price = g.MaxAmount,
                    NoAccount = !(g.UserName is not null || withAccount.Contains(g.PersonId!.Value)), Cond = bday is { } bd ? $"생일 {bd.Month}/{bd.Day}" : null,
                    Why = g.UserName is not null || withAccount.Contains(g.PersonId!.Value)
                        ? "우리 반 아이 생일이 다가와요. 아이 계정에서 직접 고를 수 있어요(계정 연결됨). 혼자 고르기 어려우면 부모님께 안내글을 보내 주세요."
                        : "우리 반 아이 생일이 다가와요. 부모님께 안내글을 보내 주세요. 부모님이 링크를 눌러 아이와 함께 선물을 골라요(로그인 없이).",
                    Info = [("생일", $"{bday:M월 d일}{(left is int l && l >= 0 ? $" · {l}일 남음" : "")}")],
                    Steps = GiftTimeline.Build(GiftKinds.Birthday, GiftStates.Open, !(g.UserName is not null || withAccount.Contains(g.PersonId!.Value)), now, null, blogs.GetValueOrDefault(g.Id) ?? [], now, LateDays),
                });
            }
        }
        return new(name, items.OrderByDescending(i => i.Tone == "late").ThenBy(i => Array.IndexOf(new[] { "gift", "approve", "attendance", "birthday" }, i.Section)).ToList(),
            snooze is { } s && s > today ? s : null);
    }

    /// <summary>「…이라」 · 「…라」: 받침이 있으면 이라.</summary>
    private static string Ira(string s) => s.Length > 0 && s[^1] is >= '가' and <= '힣' && (s[^1] - '가') % 28 != 0 ? "이라" : "라";
    private DateOnly Local(DateTime? utc) => utc is { } u ? TenantClock.ToTenantDate(new DateTimeOffset(DateTime.SpecifyKind(u, DateTimeKind.Utc)), tenant.Current.TimeZoneId) : Today;
    private static string Subject(string name) => name.Length > 0 && name[^1] is >= '가' and <= '힣' && (name[^1] - '가') % 28 != 0 ? "이" : "가";
    private static string Object(string name) => name.Length > 0 && name[^1] is >= '가' and <= '힣' && (name[^1] - '가') % 28 != 0 ? "을" : "를";

    /// <summary>[부모님께 보내기] · [안내글 복사](확정 시안 생일링크-부모안내 ①): 내 할 일 카드에 있는 선물만. 링크가 없으면 만든다.</summary>
    public async Task<(BirthdayGiftView View, string Token, bool Linked)?> ShareAsync(long giftId, CancellationToken ct = default)
    {
        var board = await BoardAsync(ct);
        if (!board.Items.Any(i => i.ShareId == giftId)) return null;
        return await birthdays.ShareAsync(Me, giftId, ct);
    }

    /// <summary>팝업에서 카톡 · 복사를 했을 때 「링크 보냄」 기록(2026-12-02 사용자): 내 할 일 카드에 있는 선물만.</summary>
    public async Task<bool> MarkSentAsync(long giftId, CancellationToken ct = default)
    {
        var board = await BoardAsync(ct);
        return board.Items.Any(i => i.ShareId == giftId) && await birthdays.MarkSentAsync(Me, giftId, ct);
    }

    /// <summary>[구매 완료] · [전달 완료]: 선물 일을 볼 수 있는 사람 누구나(R-310).</summary>
    public async Task<TodoError> MoveGiftAsync(long giftId, string action, CancellationToken ct = default)
    {
        if (!(await VisibleKindsAsync(ct)).Contains(TodoKinds.Gift)) return TodoError.NotYours;
        return await orders.MoveAsync(Me, giftId, action, ct) switch { GiftOrderError.None => TodoError.None, GiftOrderError.NotFound => TodoError.NotFound, _ => TodoError.BadState };
    }

    /// <summary>[링크 복사]: 선물 알림(계정 없는 아이) 또는 담임의 생일 링크를 볼 수 있는 사람. 링크 주소를 돌려준다.</summary>
    public async Task<(TodoError Error, string? Url)> LinkAsync(long giftId, CancellationToken ct = default)
    {
        var kinds = await VisibleKindsAsync(ct);
        await using (var ctx = db.Create())
        {
            var g = await ctx.Gifts.AsNoTracking().SingleOrDefaultAsync(x => x.Id == giftId, ct);
            if (g is null || !BirthdayGiftService.LinkKinds.Contains(g.Kind)) return (TodoError.NotFound, null);
            var (_, rules) = await RulesAsync(ct);
            var (roles, sc) = await MineAsync(ctx, ct);
            var ok = kinds.Contains(TodoKinds.Gift) || (kinds.Contains(TodoKinds.Notice) && NoticeAll(rules, roles));
            if (!ok && kinds.Contains(TodoKinds.Notice) && g.Kind != GiftKinds.Birthday && g.PersonId is int kid)
                ok = (await MyKidsAsync(ctx, ct)).Contains(kid);   // 담임: 우리 반 아이 것만(R-371)
            if (!ok && kinds.Contains(TodoKinds.Birthday) && g.Kind == GiftKinds.Birthday && g.PersonId is int pid)
                ok = await ctx.ClassMembers.AnyAsync(m => m.PersonId == pid && !m.IsTeacher && sc.Classes.Contains(m.ClassId), ct);
            if (!ok) return (TodoError.NotYours, null);
        }
        var token = await birthdays.LinkAsync(Me, giftId, fresh: false, ct);
        return token is null ? (TodoError.BadState, null) : (TodoError.None, $"/gift/{token}");
    }

    /// <summary>안 보기(R-309): days 일 동안 로그인해도 할 일 화면으로 보내지 않는다(1 = 오늘만, 다음 날 다시).</summary>
    public async Task SnoozeAsync(int days, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        var s = await ctx.UserSettings.SingleOrDefaultAsync(x => x.UserName == Me, ct);
        if (s is null) { s = new UserSetting { UserName = Me }; ctx.UserSettings.Add(s); }
        s.TodoSnoozedUntil = Today.AddDays(Math.Clamp(days, 1, 31));
        await ctx.SaveChangesAsync(ct);
    }

    /// <summary>로그인 직후 할 일 화면으로 보낼까(R-309): 할 일이 있고, 안 보기 기간이 아닐 때.</summary>
    public async Task<bool> ShouldRedirectAsync(CancellationToken ct = default)
    {
        if (tenant.IsLobby) return false;
        var board = await BoardAsync(ct);
        return board.Shown.Count > 0 && board.SnoozedUntil is null;   // 출석 할 일은 화면에 없어서 세지 않는다(2026-11-28)
    }
}
