using Microsoft.Extensions.Caching.Memory;

namespace ChallengeBible.Web.Services;

/// <summary>도배 막기(ADR 0179): 한 사람이 10분에 글 5개, 1분에 댓글 10개까지.</summary>
public sealed class BoardLimiter(IMemoryCache cache)
{
    public const int Posts = 5, Comments = 10;

    public bool TryPost(string user) => Take("post:" + user, Posts, TimeSpan.FromMinutes(10));
    public bool TryComment(string user) => Take("comment:" + user, Comments, TimeSpan.FromMinutes(1));

    private bool Take(string key, int max, TimeSpan window)
    {
        var c = cache.GetOrCreate("board-" + key, e => { e.AbsoluteExpirationRelativeToNow = window; return new Counter(); })!;
        return Interlocked.Increment(ref c.Value) <= max;
    }

    private sealed class Counter { public int Value; }
}
