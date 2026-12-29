using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace ChallengeBible.Web.Auth;

/// <summary>
/// 쿠키의 아이디가 지금도 그 사람의 아이디인가(ADR 0090). 플랫폼 관리자가 아이디를 바꾸면 옛 쿠키로 옛 아이디에 기록이 쌓이지 않게 다시 로그인시킨다.
/// 운영에서는 시험용 가짜 회원의 남은 로그인도 끊는다(R-406). 플랫폼 관리자가 가장해서 보는 것은 된다.
/// 요청마다 DB 를 읽지 않도록 1분 기억한다. 아이디를 바꾼 곳이 <see cref="Forget"/> 을 불러 바로 반영한다.
/// </summary>
public sealed class UserNameGate(IAppDb db, IMemoryCache cache, IWebHostEnvironment env)
{
    private static string Key(string userName, bool impersonated) => (impersonated ? "uname-imp:" : "uname:") + userName;

    public async Task<bool> IsCurrentAsync(string userName, string userId, bool impersonated, CancellationToken ct)
    {
        if (cache.TryGetValue(Key(userName, impersonated), out bool ok)) return ok;
        await using var ctx = db.Create();
        var user = await ctx.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId && u.UserName == userName, ct);
        ok = user is not null && (env.IsDevelopment() || impersonated || !await AccountService.IsFakeMemberAsync(ctx, user, ct));
        cache.Set(Key(userName, impersonated), ok, TimeSpan.FromMinutes(1));
        return ok;
    }

    public void Forget(string userName)
    {
        cache.Remove(Key(userName, false));
        cache.Remove(Key(userName, true));
    }
}
