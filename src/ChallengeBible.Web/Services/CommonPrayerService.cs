using ChallengeBible.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

/// <summary>함께 드리는 기도 한 갈래. Base 는 순환 기준일(그날 첫 편). 부부 기도는 2026-01-01(2026-12-30 사용자), 나머지는 유년부와 같다.</summary>
public sealed record PrayerKind(string Key, string Name, string Sub, string Sub2, DateOnly Base, bool Hidden = false);

/// <summary>함께 드리는 기도(ADR 0177, R-412): 날마다 차례대로 한 편(round-robin).</summary>
public sealed class CommonPrayerService(IAppDb db)
{
    public static readonly IReadOnlyList<PrayerKind> Kinds =
    [
        new("wife", "아내를 위해", "남편이 드리는 기도", "", new DateOnly(2026, 1, 1)),
        new("husband", "남편을 위해", "아내가 드리는 기도", "", new DateOnly(2026, 1, 1)),
        new("healing", "치료와 회복을 위해", "몸과 마음이", "아픈 이를 위해", new DateOnly(2026, 8, 27)),
        new("exam", "수험생을 위해", "입시를 준비하는 학생", "매일 한 편", new DateOnly(2026, 9, 6), Hidden: true),   // 2026-12-30 사용자 「임시로 안 보이게」 — 다시 보이려면 Hidden 을 뺀다
    ];

    public static PrayerKind? Find(string? key) => Kinds.FirstOrDefault(k => k.Key == key && !k.Hidden);

    /// <summary>오늘 나올 차례(0부터). 기준일보다 이른 날짜도 차례 안에 든다.</summary>
    public static int Index(DateOnly today, DateOnly baseDate, int count) => ((today.DayNumber - baseDate.DayNumber) % count + count) % count;

    /// <summary>글이 한 편이라도 있는 갈래(카드는 이것만 보여 준다).</summary>
    public async Task<IReadOnlyList<PrayerKind>> AvailableAsync(CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        var has = await ctx.CommonPrayers.Select(p => p.Kind).Distinct().ToListAsync(ct);
        return Kinds.Where(k => !k.Hidden && has.Contains(k.Key)).ToList();
    }

    public async Task<CommonPrayer?> TodayAsync(PrayerKind kind, DateOnly today, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        var q = ctx.CommonPrayers.Where(p => p.Kind == kind.Key);
        var count = await q.CountAsync(ct);
        if (count == 0) return null;
        return await q.OrderBy(p => p.Seq).ThenBy(p => p.Id).Skip(Index(today, kind.Base, count)).FirstAsync(ct);
    }
}
