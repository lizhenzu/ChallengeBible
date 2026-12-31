using System.Security.Claims;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;

namespace ChallengeBible.Web.Auth;

/// <summary>쿠키 클레임(0034, X-20): 아이디 · 회원 Id · 이름 · 플랫폼 관리자 여부만 둔다. 영역 · 역할은 요청마다 DB 에서 읽는다.</summary>
/// <summary>쿠키에 넣을 사람 정보.</summary>
public sealed record SignedInUser(string UserName, string UserId, string DisplayName, bool IsPlatformAdmin, bool MustChangePassword);

public static class CurrentUser
{
    public const string UserNameClaim = "uname";
    public const string UserIdClaim = "uid";
    public const string PlatformAdminClaim = "padmin";
    /// <summary>임시 비밀번호로 로그인함(0035) — 새 비밀번호를 정하기 전에는 다른 화면을 쓸 수 없다.</summary>
    public const string MustChangePasswordClaim = "mustpw";
    public const string ChangePasswordPath = "/account/change-password";
    /// <summary>플랫폼 화면 정책. 서비스는 DB 로 한 번 더 확인한다.</summary>
    public const string PlatformAdminPolicy = "PlatformAdmin";

    public static bool IsPlatformAdmin(this ClaimsPrincipal user) => user.HasClaim(PlatformAdminClaim, "1");

    public static string? UserName(this ClaimsPrincipal user) => user.FindFirstValue(UserNameClaim);

    public static string? UserId(this ClaimsPrincipal user) => user.FindFirstValue(UserIdClaim);

    public static string DisplayName(this ClaimsPrincipal user) => user.FindFirstValue(ClaimTypes.Name) ?? "";

    /// <summary>가장(0067): 이 쿠키를 연 플랫폼 관리자 계정 Id. 있으면 "가장 중" 띠 · [복귀].</summary>
    public const string ImpersonatorClaim = "imp";

    public static string? ImpersonatorId(this ClaimsPrincipal user) => user.FindFirstValue(ImpersonatorClaim);

    /// <summary>impersonator 가 있으면 가장 로그인: 그 계정 그대로 + 가장한 관리자 Id. 임시 비밀번호 표시는 넣지 않는다(남의 비밀번호를 바꾸게 하지 않음).</summary>
    public static async Task SignInAsync(HttpContext http, SignedInUser account, string? impersonator = null)
    {
        var claims = new List<Claim>
        {
            new(UserNameClaim, account.UserName),
            new(UserIdClaim, account.UserId),
            new(ClaimTypes.Name, account.DisplayName),
        };
        if (account.IsPlatformAdmin) claims.Add(new(PlatformAdminClaim, "1"));
        if (impersonator is { } imp) claims.Add(new(ImpersonatorClaim, imp));
        if (impersonator is null && account.MustChangePassword) claims.Add(new(MustChangePasswordClaim, "1"));
        // 클로드 로그인(R-424)으로 들어와 사람을 바꿔도 클로드 표시 · 끝나는 때가 따라간다
        if (http.User.FindFirst(ClaudeLogin.UntilClaim) is { } claude) claims.Add(new(claude.Type, claude.Value));
        await SignInAsync(http, claims);
        if (impersonator is null && !claims.Any(c => c.Type == ClaudeLogin.UntilClaim)) await http.RequestServices.GetRequiredService<LastLoginService>().LoggedInAsync(account.UserName);   // 마지막 접속(R-411). 가장은 본인이 들어온 것이 아니라 남기지 않는다
    }

    /// <summary>클로드 토큰 로그인(R-424): 끝나는 때를 쿠키에 넣는다. 본인이 들어온 것이 아니라 마지막 접속은 남기지 않는다.</summary>
    public static Task SignInClaudeAsync(HttpContext http, SignedInUser account, string claim)
    {
        http.User = new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaudeLogin.UntilClaim, claim)]));
        return SignInAsync(http, account);
    }

    private static Task SignInAsync(HttpContext http, IEnumerable<Claim> claims) =>
        http.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme,
            new ClaimsPrincipal(new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme)),
            new AuthenticationProperties { IsPersistent = true });

    public static bool MustChangePassword(this ClaimsPrincipal user) => user.HasClaim(MustChangePasswordClaim, "1");

    /// <summary>새 비밀번호를 정한 뒤: 같은 쿠키에서 "바꿔야 함" 표시만 뺀다.</summary>
    public static Task PasswordChangedAsync(HttpContext http) =>
        SignInAsync(http, http.User.Claims.Where(c => c.Type != MustChangePasswordClaim).Select(c => new Claim(c.Type, c.Value)).ToList());

    /// <summary>이름을 바꾼 뒤: 같은 쿠키에서 이름 클레임만 새 이름으로(머리말 "○○님"이 바로 바뀌게).</summary>
    public static Task RenamedAsync(HttpContext http, string name) =>
        SignInAsync(http, http.User.Claims.Where(c => c.Type != ClaimTypes.Name).Select(c => new Claim(c.Type, c.Value)).Append(new Claim(ClaimTypes.Name, name)).ToList());

    /// <summary>
    /// 임시 비밀번호로 로그인했으면(0035) 새 비밀번호를 정하기 전까지 다른 화면 · API 를 막는다.
    /// 화면(GET)은 비밀번호 바꾸기로 보내고, 나머지(API · POST)는 403. 비밀번호 바꾸기 · 로그아웃 · 파일(확장자 있는 주소)은 통과.
    /// </summary>
    public static IApplicationBuilder UsePasswordChangeGate(this IApplicationBuilder app) =>
        app.Use(async (http, next) =>
        {
            if (http.User.MustChangePassword() && !Allowed(http.Request.Path))
            {
                var page = (HttpMethods.IsGet(http.Request.Method) || HttpMethods.IsHead(http.Request.Method))
                           && !http.Request.Path.StartsWithSegments("/api");
                if (page) http.Response.Redirect(ChangePasswordPath);
                else http.Response.StatusCode = StatusCodes.Status403Forbidden;
                return;
            }
            await next();
        });

    private static bool Allowed(PathString path) =>
        path.StartsWithSegments(ChangePasswordPath, StringComparison.OrdinalIgnoreCase)
        || path.StartsWithSegments("/account/logout", StringComparison.OrdinalIgnoreCase)
        || path.StartsWithSegments("/error", StringComparison.OrdinalIgnoreCase)
        || Path.HasExtension(path.Value);   // css · js · 아이콘 · 매니페스트

    /// <summary>요청 처음에 쿠키의 계정을 RequestScope 에 넣는다(이후 DB 세션 값 UserName).</summary>
    public static IApplicationBuilder UseRequestScope(this IApplicationBuilder app) =>
        app.Use(async (http, next) =>
        {
            if (http.User.Identity?.IsAuthenticated == true && !http.Request.Path.Equals(ClaudeLogin.Path, StringComparison.OrdinalIgnoreCase))   // 클로드 로그인은 끝난 쿠키를 들고 와도 받는다
            {
                // 아이디가 바뀌었거나(0090) 공유 표로 옮기기 전에 받은 옛 쿠키(아이디 값 없음)는 다시 로그인시킨다
                var name = http.User.UserName();
                var id = http.User.UserId();
                if (name is null || id is null
                    || (http.User.IsClaude() && !ClaudeLogin.StillValid(http))   // 2시간이 지났거나 토큰을 지우거나 바꿈(R-424)
                    || !await http.RequestServices.GetRequiredService<UserNameGate>().IsCurrentAsync(name, id, http.User.ImpersonatorId() is not null, http.RequestAborted))
                {
                    await http.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
                    if (http.Request.Path.StartsWithSegments("/api")) http.Response.StatusCode = StatusCodes.Status401Unauthorized;
                    else http.Response.Redirect("/account/login");
                    return;
                }
                http.RequestServices.GetRequiredService<RequestScope>().SetUser(name, id);
                if (http.User.ImpersonatorId() is null && !http.User.IsClaude()) await http.RequestServices.GetRequiredService<LastLoginService>().SeenAsync(name);   // 로그인이 30일 유지되므로 그날 처음 연 때도 남긴다(R-411)
            }
            AuditContext.Impersonator = http.User.ImpersonatorId() ?? (http.User.IsClaude() ? ClaudeLogin.Actor : null);   // 가장 중 감사 로그에 함께 적힌다(0067)
            await next();
        });
}
