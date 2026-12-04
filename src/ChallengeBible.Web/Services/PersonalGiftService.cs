using ChallengeBible.Domain.Rules;
using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Web.Tenancy;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

/// <summary>아이에게 보이는 선물 하나: 필요한 점수만(가격 · 크레딧은 숨김, R-285).</summary>
public sealed record PickItem(int Id, string Name, string? Description, bool HasImage, DateTime UpdatedUtc, int Need, int Credits, int Price);

/// <summary>지금 고른(준비 중) 선물.</summary>
public sealed record PickedGift(long Id, string State, int? ItemId, string Name, bool HasImage, int PointsUsed, int PointsBurned,
    DateTime PickedUtc, DateTime? PurchasedUtc, DateTime? DeliveredUtc);

/// <summary>
/// 개인 선물 지갑(R-280 ~ R-285, ADR 0104). 학생만 고른다. YearPoints = 그해 1월 1일부터 모은 점수(누적), Spent = 선물에 쓴 점수,
/// Usable = 쓸 수 있는 점수 = min(누적, 한 해 상한 점수) − 쓴 점수. Active = 받기 전인 선물(있으면 다음 선물을 못 고름, 정한 것 8).
/// Cheapest = 이 부서에서 가장 싼 선물의 필요한 점수, CanCount = 지금 고를 수 있는 선물 수(받기 전 선물이 없을 때만 셈).
/// </summary>
public sealed record GiftWallet(bool Student, int Year, DateOnly Today, int YearPoints, int Spent, int Usable, int CapPoints,
    PickedGift? Active, GiftRules Rules, int? Cheapest = null, int CanCount = 0)
{
    public int Step => Rules.StepPoints;
    /// <summary>아직 안 쓴 점수(상한과 상관없이 누적 − 쓴 점수).</summary>
    public int Available => Math.Max(0, YearPoints - Spent);
    public bool CanPick => Student && Active is null && CanCount > 0;
    /// <summary>그해 상한 점수를 넘게 모았다("올해는 2,000점까지 선물에 써요").</summary>
    public bool AtCap => Student && CapPoints > 0 && YearPoints > CapPoints;
    public bool December => Today.Month == 12;
    /// <summary>가장 싼 선물까지 더 모아야 할 점수(고를 수 있으면 0, 선물이 없으면 0).</summary>
    public int ToNext => Cheapest is int c ? Math.Max(0, c - Usable) : 0;
}

public enum PickResult { Ok, NotStudent, NotFound, NotEnough, AlreadyPicked, Busy }

/// <summary>
/// 도전 성경말씀 개인 선물 고르기(ADR 0094 B, 정한 것 1 · 2 · 8, R-280 ~ R-285).
/// 쓴 점수는 GiftPointUse 에만 적고 미션 기록 · 순위 · 가족팀 합계는 그대로(R-281). 한 번에 하나만(받은 뒤 다음).
/// </summary>
public sealed class PersonalGiftService(IAppDb db, RequestScope scope, TenantContext tenant, TenantClock clock, RuleService rules, TimeProvider time)
{
    private int T => tenant.Current.Id;
    public DateOnly Today => clock.Today(tenant.Current.TimeZoneId);
    /// <summary>미션 참여자이면서 학생(T1001)만 선물을 고른다(B-8).</summary>
    public bool IsStudent => tenant.Has(Roles.Participant) && UserRole.KindOf(tenant.RoleCode) == UserRoleKind.Student;
    public string? UserName => tenant.Has(Roles.Participant) ? scope.UserName : null;

    public async Task<GiftWallet?> WalletAsync(CancellationToken ct = default)
    {
        if (UserName is not { } user) return null;
        await using var ctx = db.Create();
        return await WalletAsync(ctx, user, ct);
    }

    private async Task<GiftWallet> WalletAsync(AppDbContext ctx, string user, CancellationToken ct)
    {
        var today = Today;
        var r = (await rules.ForDateAsync(today, ct)).Gifts;
        var year = (short)today.Year;
        var from = new DateOnly(today.Year, 1, 1);   // 정한 것 1: 시즌 시작일과 상관없이 1월 1일부터
        var reset = await YearResetService.LastResetAsync(ctx, today.Year, ct);   // 새해 초기화 버튼(정한 것 12): 누른 순간부터 0에서 다시
        var acts = ctx.MissionActivities.Where(a => a.UserName == user && a.MissionDate >= from && a.MissionDate <= today);
        if (reset is { } r0) acts = acts.Where(a => a.PerformedAt > r0);
        var points = await acts.SumAsync(a => (int?)a.Points, ct) ?? 0;
        var uses = await ctx.GiftPointUses.AsNoTracking().Where(u => u.UserName == user && u.Year == year && (reset == null || u.CreatedUtc > reset)).ToListAsync(ct);
        var spent = uses.Sum(u => u.PointsUsed + u.PointsBurned);
        var cap = Math.Min(await ctx.GiftSettings.Select(s => s.PersonalCap).SingleOrDefaultAsync(ct) ?? r.PersonalCap, r.PersonalCap);   // 부서는 규칙보다 낮게만(ADR 0104)
        var capPoints = GiftMath.CapPoints(cap, r);
        var usable = Math.Max(0, Math.Min(points, capPoints) - spent);
        var active = await ctx.Gifts.AsNoTracking()
            .Where(g => g.Kind == GiftKinds.Personal && g.UserName == user && g.Year == year && (g.State == GiftStates.Picked || g.State == GiftStates.Purchased))
            .OrderByDescending(g => g.Id).FirstOrDefaultAsync(ct);
        PickedGift? picked = null;
        if (active is not null)
        {
            var use = uses.FirstOrDefault(u => u.GiftId == active.Id);
            picked = new PickedGift(active.Id, active.State, active.GiftItemId, active.ItemName ?? "", active.ItemHasImage == true,
                use?.PointsUsed ?? active.PointsUsed ?? 0, use?.PointsBurned ?? active.PointsBurned ?? 0, active.PickedUtc ?? active.CreatedUtc, active.PurchasedUtc, active.DeliveredUtc);
        }
        var w = new GiftWallet(IsStudent, today.Year, today, points, spent, usable, capPoints, picked, r);
        if (!IsStudent) return w;
        var items = await ItemsAsync(ctx, w, ct);
        return w with { Cheapest = items.Count == 0 ? null : items.Min(i => i.Need), CanCount = picked is null ? items.Count(i => i.Need <= usable) : 0 };
    }

    /// <summary>이 부서 아이에게 보이는 선물(R-276): 공통 − 숨김 + 부서 상품, 판매 중만. 필요한 점수 낮은 순. 상한보다 비싼 것은 뺀다.</summary>
    public async Task<IReadOnlyList<PickItem>> ItemsAsync(GiftWallet w, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        return await ItemsAsync(ctx, w, ct);
    }

    private async Task<IReadOnlyList<PickItem>> ItemsAsync(AppDbContext ctx, GiftWallet w, CancellationToken ct)
    {
        var hidden = await ctx.GiftItemsHidden.Select(h => h.GiftItemId).ToListAsync(ct);
        var items = await ctx.GiftItems.AsNoTracking()
            .Where(i => i.Status == GiftItemStatus.Active && (i.TenantId == T || (i.TenantId == null && !hidden.Contains(i.Id))))
            .OrderByDescending(i => i.CreatedUtc).ThenByDescending(i => i.Id)
            .Select(i => new { i.Id, i.Name, i.Description, i.HasImage, i.UpdatedUtc, i.Price }).ToListAsync(ct);
        var rates = await ctx.GiftCreditRates.AsNoTracking().ToDictionaryAsync(x => x.Credits, x => x.Amount, ct);
        return items.Select(i =>
            {
                var credits = GiftMath.CreditsForPrice(i.Price, rates);
                return new PickItem(i.Id, i.Name, i.Description, i.HasImage, i.UpdatedUtc, GiftMath.PointsFor(credits, w.Rules), credits, i.Price);
            })
            .Where(i => i.Need > 0 && i.Need <= w.CapPoints).ToList();
    }

    /// <summary>선물 고르기(R-281): 필요한 점수만 쓰고 남은 점수는 모두 남긴다(정한 것 9). 받기 전 선물이 있으면 못 고른다(정한 것 8).</summary>
    public async Task<(PickResult Result, long? GiftId)> PickAsync(int itemId, CancellationToken ct = default)
    {
        if (!IsStudent || UserName is not { } user) return (PickResult.NotStudent, null);
        await using var ctx = db.Create();
        await using var tx = ctx.Database.IsRelational() ? await ctx.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, ct) : null;
        var w = await WalletAsync(ctx, user, ct);
        if (w.Active is not null) return (PickResult.AlreadyPicked, w.Active.Id);
        var item = (await ItemsAsync(ctx, w, ct)).FirstOrDefault(i => i.Id == itemId);
        if (item is null) return (PickResult.NotFound, null);
        if (item.Need > w.Usable) return (PickResult.NotEnough, null);

        var now = time.GetUtcNow().UtcDateTime;
        var year = (short)w.Year;
        var n = await ctx.Gifts.CountAsync(g => g.Kind == GiftKinds.Personal && g.UserName == user && g.Year == year, ct) + 1;
        const int burned = 0;   // 남은 점수는 모두 남긴다(사용자 2026-11-14: 1,111점에서 1,000점 선물 → 111점 그대로, ADR 0094 정한 것 9)
        var gift = new Gift
        {
            TenantId = T, Kind = GiftKinds.Personal, Year = year, UserName = user, SourceKey = $"P{year}-{n}", State = GiftStates.Picked,
            MinAmount = 0, MaxAmount = item.Price, GiftItemId = item.Id, ItemName = item.Name, ItemPrice = item.Price, ItemHasImage = item.HasImage,
            CreditsUsed = item.Credits, PointsUsed = item.Need, PointsBurned = burned, PickedUtc = now, CreatedUtc = now,
        };
        ctx.Gifts.Add(gift);
        try
        {
            await ctx.SaveChangesAsync(ct);
            ctx.GiftPointUses.Add(new GiftPointUse { TenantId = T, UserName = user, Year = year, GiftId = gift.Id, PointsUsed = item.Need, PointsBurned = burned, FirstBonus = false, CreatedUtc = now });   // 처음 보너스는 없앴다(ADR 0104)
            ctx.GiftLogs.Add(new GiftLog { TenantId = T, GiftId = gift.Id, Action = GiftActions.Pick, ActorUserName = user, AtUtc = now, ItemName = item.Name, ItemPrice = item.Price,
                Detail = $"points {item.Need}, credits {item.Credits}" });
            await ctx.SaveChangesAsync(ct);
            if (tx is not null) await tx.CommitAsync(ct);
        }
        catch (DbUpdateException)
        {
            return (PickResult.Busy, null);   // 두 번 누름 · 동시에 고름: 같은 SourceKey 는 하나만(UX_Gift_Source)
        }
        return (PickResult.Ok, gift.Id);
    }

    /// <summary>본인 취소(R-284): 선생님이 준비(구매 완료)하기 전, 그해 선물만. 쓴 점수가 모두 돌아온다.</summary>
    public async Task<bool> CancelAsync(long giftId, CancellationToken ct = default)
    {
        if (UserName is not { } user) return false;
        await using var ctx = db.Create();
        var year = (short)Today.Year;
        var gift = await ctx.Gifts.SingleOrDefaultAsync(g => g.Id == giftId && g.Kind == GiftKinds.Personal && g.UserName == user, ct);
        if (gift is null || gift.State != GiftStates.Picked || gift.Year != year) return false;   // R-282: 해가 바뀐 뒤에는 되살리지 않음
        var now = time.GetUtcNow().UtcDateTime;
        gift.State = GiftStates.Cancelled;
        ctx.GiftPointUses.RemoveRange(await ctx.GiftPointUses.Where(u => u.GiftId == gift.Id).ToListAsync(ct));
        ctx.GiftLogs.Add(new GiftLog { TenantId = T, GiftId = gift.Id, Action = GiftActions.Cancel, ActorUserName = user, AtUtc = now, ItemName = gift.ItemName, ItemPrice = gift.ItemPrice });
        await ctx.SaveChangesAsync(ct);
        return true;
    }
}
