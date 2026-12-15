using ChallengeBible.Domain.Time;
using Microsoft.Extensions.Caching.Memory;

namespace ChallengeBible.Web.Services;

/// <summary>
/// 로그인 전 개선 · 불편 접수 횟수 제한(R-393, 2026-12-15 사용자 「횟수 제한」): 같은 주소(IP)에서 하루(한국 시간) 3번까지.
/// 메모리에만 세므로 앱이 다시 시작되면 0부터 센다(장난 · 스팸을 줄이는 정도로 충분, 사용자 확정).
/// </summary>
public sealed class GuestFeedbackLimiter(IMemoryCache cache, TenantClock clock)
{
    public const int PerDay = 3;

    private string Key(string who) => $"guest-fb:{who}:{clock.Today("Asia/Seoul"):yyyyMMdd}";

    /// <summary>오늘 이미 다 썼는지(세지는 않는다).</summary>
    public bool Exhausted(string who) => cache.TryGetValue(Key(who), out Counter? c) && c is not null && Volatile.Read(ref c.Value) >= PerDay;

    /// <summary>한 번 쓰기. 오늘 남은 횟수가 없으면 false.</summary>
    public bool TryTake(string who)
    {
        var c = cache.GetOrCreate(Key(who), e => { e.AbsoluteExpirationRelativeToNow = TimeSpan.FromHours(26); return new Counter(); })!;
        return Interlocked.Increment(ref c.Value) <= PerDay;
    }

    private sealed class Counter { public int Value; }
}
