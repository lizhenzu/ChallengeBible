using Microsoft.Extensions.Caching.Memory;

namespace ChallengeBible.Web.Services;

/// <summary>
/// 비밀번호 찾기 횟수 제한(ADR 0158, R-395). 메모리 캐시로 센다 — 서버를 다시 켜면 처음부터(막는 용도라 충분, AdminLoginLimiter 와 같다).
/// <see cref="Blocked"/> + <see cref="Fail"/>: 틀린 횟수. <see cref="Allow"/>: 요청 횟수(보낼 때마다 센다).
/// </summary>
public sealed class RecoveryLimiter(IMemoryCache cache)
{
    /// <summary>본인 확인(3A) 틀림: 같은 접속 주소 · 같은 계정 각각 15분에 5번.</summary>
    public const int VerifyFails = 5;
    public static readonly TimeSpan VerifyWindow = TimeSpan.FromMinutes(15);

    public bool Blocked(string key, int limit) => cache.TryGetValue<Counter>(key, out var c) && c!.Value >= limit;

    public void Fail(string key, TimeSpan window) => Bump(key, window);

    /// <summary>이번 요청을 센다. 한도를 넘었으면 false(요청은 센 채로 둔다).</summary>
    public bool Allow(string key, int limit, TimeSpan window) => Bump(key, window) <= limit;

    private int Bump(string key, TimeSpan window)
    {
        var c = cache.GetOrCreate(key, e => { e.AbsoluteExpirationRelativeToNow = window; return new Counter(); })!;
        return Interlocked.Increment(ref c.Value);
    }

    private sealed class Counter { public int Value; }
}
