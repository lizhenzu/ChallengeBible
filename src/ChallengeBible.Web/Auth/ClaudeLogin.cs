using System.Globalization;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Services;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Auth;

/// <summary>
/// 클로드 토큰 로그인(R-424, ADR 0189): `POST /account/claude-login` + 머리말 `X-Claude-Token`.
/// 토큰(설정 `ClaudeLogin:Token`)이 맞으면 관리자 계정으로 2시간짜리 쿠키를 준다. 토큰을 설정하지 않은 서버에서는 없는 주소(404)다.
/// 계정은 `ClaudeLogin:UserName`(부서 관리자도 됨), 비우면 관리자 로그인과 같은 플랫폼 관리자.
/// 한 일은 감사 로그에 <see cref="Actor"/> 로 표시한다. 설정에서 토큰을 지우거나 바꾸면 이미 들어와 있던 쿠키도 바로 끊긴다.
/// </summary>
public static class ClaudeLogin
{
    public const string Path = "/account/claude-login", TokenHeader = "X-Claude-Token", LogAction = "ClaudeLogin", Actor = "claude";
    public const int MinTokenLength = 32;
    public static readonly TimeSpan Lifetime = TimeSpan.FromHours(2);
    /// <summary>끝나는 때(유닉스 초) + 그때의 토큰 표시(해시 앞부분). 사람을 바꾸거나 이름을 고쳐 쿠키를 새로 만들어도 따라간다.</summary>
    public const string UntilClaim = "claude";

    public static bool IsClaude(this ClaimsPrincipal user) => user.HasClaim(c => c.Type == UntilClaim);

    public static void MapClaudeLogin(this WebApplication app) => app.MapPost(Path, LoginAsync).AllowAnonymous();

    /// <summary>클로드 쿠키가 아직 쓸 수 있는가: 2시간 안이고 들어올 때의 토큰이 설정에 그대로 있다.</summary>
    public static bool StillValid(HttpContext http) =>
        Token(http.RequestServices.GetRequiredService<IConfiguration>()) is { } token
        && http.User.FindFirstValue(UntilClaim)?.Split('.') is [var end, var mark] && mark == Mark(token)
        && long.TryParse(end, NumberStyles.None, CultureInfo.InvariantCulture, out var until)
        && http.RequestServices.GetRequiredService<TimeProvider>().GetUtcNow().ToUnixTimeSeconds() < until;

    private static string? Token(IConfiguration config) => config["ClaudeLogin:Token"] is { Length: >= MinTokenLength } t ? t : null;

    private static string Mark(string token) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes("cb-claude:" + token)))[..16];

    private static async Task<IResult> LoginAsync(HttpContext http, IConfiguration config, IAppDb db, AccountService accounts, TimeProvider time, CancellationToken ct)
    {
        if (Token(config) is not { } token) return Results.NotFound();
        if (!Same(token, http.Request.Headers[TokenHeader].ToString())) return Results.StatusCode(StatusCodes.Status401Unauthorized);

        var userName = config["ClaudeLogin:UserName"] is { Length: > 0 } own ? own
            : config["AdminLogin:UserName"] is { Length: > 0 } admin ? admin : Pages.Account.AdminLoginModel.DefaultUserName;
        var key = AppUser.Normalize(userName);
        var now = time.GetUtcNow();
        await using var ctx = db.Create();
        var account = await ctx.Users.AsNoTracking().SingleOrDefaultAsync(a => a.NormalizedUserName == key, ct);
        if (account is null || account.IsDisabled(now) || !await DeptMembership.IsAdminAccountAsync(ctx, account.Id, ct))
            return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);   // 관리자 계정이 아니면 들어가지 않는다

        ctx.AuditLogs.Add(new AuditLog { OccurredUtc = now.UtcDateTime, ActorUserName = account.UserName!, Action = LogAction, ImpersonatorUserName = Actor });
        await ctx.SaveChangesAsync(ct);

        var signed = await accounts.ToSignedInAsync(account, ct);
        await CurrentUser.SignInClaudeAsync(http, signed with { MustChangePassword = false },
            string.Create(CultureInfo.InvariantCulture, $"{(now + Lifetime).ToUnixTimeSeconds()}.{Mark(token)}"));
        return Results.Ok(new { userName = signed.UserName, isPlatformAdmin = signed.IsPlatformAdmin, expiresUtc = (now + Lifetime).UtcDateTime });
    }

    private static bool Same(string expected, string given) =>
        CryptographicOperations.FixedTimeEquals(SHA256.HashData(Encoding.UTF8.GetBytes(expected)), SHA256.HashData(Encoding.UTF8.GetBytes(given)));
}
