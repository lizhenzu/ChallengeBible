using System.Security.Cryptography;
using System.Text;
using ChallengeBible.Infrastructure.Data;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

/// <summary>로그인 화면 비밀번호 찾기가 가는 길(ADR 0158).</summary>
public enum RecoverPath
{
    /// <summary>3A: 생일 · 전화가 둘 다 있는 계정 — 그 자리에서 본인 확인.</summary>
    Verify,
    /// <summary>3B: 그 밖의 계정 — 이메일로 링크.</summary>
    Email,
}

/// <summary>본인 확인 결과. Token 이 있으면 통과(새 비밀번호 화면 주소에 넣는다), Blocked 면 틀린 횟수 제한.</summary>
public sealed record VerifyResult(string? Token, bool Blocked);

/// <summary>부서 한 칸(도움 요청 화면의 부서 고르기).</summary>
public sealed record RecoverDept(int Id, string Name);

/// <summary>
/// 로그인 화면에서 본인이 직접 비밀번호 찾기(ADR 0158, R-395).
/// 이메일 또는 아이디를 넣으면 ① 생일 · 전화가 둘 다 있는 계정은 그 자리에서 본인 확인(3A) ② 아니면 이메일로 링크(3B).
/// 없는 계정 · 관리자 계정은 겉으로 구별되지 않게 같은 화면을 보여 주고 항상 실패한다(가입 여부 · 관리자 여부를 알아내지 못하게).
/// 링크 = 한 번만(비밀번호가 바뀌면 못 씀), 30분만(Data Protection 시간 제한 토큰 — DB 표 없이).
/// </summary>
public sealed class PasswordRecoveryService(
    IAppDb db, ISystemDb systemDb, IDataProtectionProvider dataProtection, IMailSender mail, RecoveryLimiter limiter,
    MessageService messages, AccountService accounts, TimeProvider time)
{
    public const string SelfResetAction = "PasswordSelfReset";
    public const string HelpLabel = "비밀번호 도움 요청";
    public static readonly TimeSpan LinkLife = TimeSpan.FromMinutes(30);
    public const int MailPerAddress = 5, MailPerEmail = 3, HelpPerAddress = 3;
    public static readonly TimeSpan MailWindow = TimeSpan.FromMinutes(15), EmailWindow = TimeSpan.FromHours(1), ResendGap = TimeSpan.FromSeconds(60), HelpWindow = TimeSpan.FromHours(1);
    public const int MaxName = 30, MaxContact = 60;

    private const string Purpose = "ChallengeBible.PasswordReset.v1";

    private static string Key(string login) => AppUser.Normalize((login ?? "").Trim());

    private sealed record Found(AppUser User, UserSetting? Setting);

    /// <summary>쓸 수 있는 계정만: 비밀번호가 있고, 정지가 아니고, 관리자(Admin · SuperAdmin)가 아니다(R-315 방향).</summary>
    private async Task<Found?> FindAsync(AppDbContext ctx, string login, CancellationToken ct)
    {
        var id = (login ?? "").Trim();
        if (id.Length == 0 || id.Length > 254) return null;
        var key = AppUser.Normalize(id);
        var user = id.Contains('@')
            ? await ctx.Users.FirstOrDefaultAsync(a => a.NormalizedEmail == key, ct)
            : await ctx.Users.SingleOrDefaultAsync(a => a.NormalizedUserName == key, ct);
        if (user is null || user.PasswordHash is null || user.IsDisabled(time.GetUtcNow())) return null;
        if (await DeptMembership.IsAdminAccountAsync(ctx, user.Id, ct)) return null;
        var setting = await ctx.UserSettings.AsNoTracking().SingleOrDefaultAsync(s => s.UserName == user.UserName, ct);
        return new(user, setting);
    }

    private static bool HasVerifyData(Found f) =>
        f.Setting is { BirthMonth: > 0, BirthDay: > 0 } && AccountService.PhoneDigits(f.User.PhoneNumber) is { Length: >= 4 };

    /// <summary>없는 · 관리자 계정이 가는 길은 입력값으로 정한다(같은 입력은 늘 같은 길, 있는 계정과 구별되지 않게).</summary>
    private static RecoverPath HashPath(string login) =>
        (SHA256.HashData(Encoding.UTF8.GetBytes(Key(login)))[0] & 1) == 0 ? RecoverPath.Verify : RecoverPath.Email;

    /// <summary>이 이메일 · 아이디는 3A 로 갈까 3B 로 갈까.</summary>
    public async Task<RecoverPath> PathAsync(string login, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        return await FindAsync(ctx, login, ct) is { } f ? (HasVerifyData(f) ? RecoverPath.Verify : RecoverPath.Email) : HashPath(login);
    }

    // ───── 3A: 생일 · 전화 뒤 4자리 ─────

    public async Task<VerifyResult> VerifyAsync(string login, int month, int day, string? last4, string ip, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        var f = await FindAsync(ctx, login, ct);
        // 계정 키는 찾은 계정의 Id(이메일로 치든 아이디로 치든 한 묶음), 못 찾으면 친 글자
        string ipKey = "rec:ip:" + ip, acctKey = "rec:acct:" + (f is null ? Key(login) : f.User.Id);
        if (limiter.Blocked(ipKey, RecoveryLimiter.VerifyFails) || limiter.Blocked(acctKey, RecoveryLimiter.VerifyFails)) return new(null, true);

        var typed = AccountService.PhoneDigits(last4) ?? "";
        var ok = false;
        if (f is not null && HasVerifyData(f) && typed.Length == 4)
        {
            var phone = AccountService.PhoneDigits(f.User.PhoneNumber)!;
            ok = f.Setting!.BirthMonth == month && f.Setting.BirthDay == day
                 && CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(phone[^4..]), Encoding.ASCII.GetBytes(typed));
        }
        if (!ok)
        {
            limiter.Fail(ipKey, RecoveryLimiter.VerifyWindow);
            limiter.Fail(acctKey, RecoveryLimiter.VerifyWindow);
            return new(null, false);
        }
        return new(MakeToken(f!.User), false);
    }

    // ───── 3B: 이메일 링크 ─────

    /// <summary>
    /// 이메일로 링크를 보낸다. 맞는 계정이 없거나 이메일을 쓸 수 없거나 횟수를 넘으면 아무것도 안 하고 조용히 돌아간다(화면은 늘 같다).
    /// 보내는 일은 기다리지 않는다 — 걸리는 시간으로 가입 여부를 알아내지 못하게.
    /// </summary>
    public async Task RequestLinkAsync(string login, string ip, string baseUrl, CancellationToken ct = default)
    {
        if (!limiter.Allow("rec:mail:ip:" + ip, MailPerAddress, MailWindow)) return;
        await using var ctx = db.Create();
        if (await FindAsync(ctx, login, ct) is not { } f) return;
        var email = f.User.Email?.Trim();
        if (string.IsNullOrEmpty(email) || email.EndsWith(TestToolsService.EmailDomain, StringComparison.OrdinalIgnoreCase)) return;   // 가짜 주소로는 보내지 않는다
        var ekey = AppUser.Normalize(email);
        if (!limiter.Allow("rec:mail:addr:" + ekey, MailPerEmail, EmailWindow)) return;
        if (!limiter.Allow("rec:mail:gap:" + ekey, 1, ResendGap)) return;

        var link = $"{baseUrl.TrimEnd('/')}/account/reset-password?t={Uri.EscapeDataString(MakeToken(f.User))}";
        var data = ResetMail(f.User.DisplayName, email, link);
        _ = Task.Run(() => mail.SendAsync(data, CancellationToken.None));
    }

    public static MailData ResetMail(string displayName, string email, string link)
    {
        var name = string.IsNullOrWhiteSpace(displayName) ? "회원" : displayName.Trim();
        var text = $"{name}님, 안녕하세요.\n\n비밀번호를 새로 정하라는 요청이 왔어요. 아래 주소를 열어 새 비밀번호를 정해 주세요.\n\n{link}\n\n"
                 + "이 주소는 30분 동안, 한 번만 쓸 수 있어요.\n내가 요청한 게 아니라면 이 메일은 그냥 지워도 돼요. 비밀번호는 바뀌지 않아요.\n\n도전!!! 성경말씀";
        var safeName = System.Net.WebUtility.HtmlEncode(name);
        var html = "<div style=\"font-family:'Malgun Gothic',sans-serif;font-size:15px;color:#1B1F24;line-height:1.6\">"
                 + $"<p><b>{safeName}님</b>, 안녕하세요.</p><p>비밀번호를 새로 정하라는 요청이 왔어요. 아래 버튼을 눌러 새 비밀번호를 정해 주세요.</p>"
                 + $"<p><a href=\"{System.Net.WebUtility.HtmlEncode(link)}\" style=\"display:inline-block;padding:12px 22px;background:#0B7F60;color:#fff;border-radius:10px;text-decoration:none;font-weight:700\">새 비밀번호 정하기</a></p>"
                 + "<p style=\"color:#5B6470;font-size:13px\">이 링크는 30분 동안, 한 번만 쓸 수 있어요.<br>내가 요청한 게 아니라면 이 메일은 그냥 지워도 돼요. 비밀번호는 바뀌지 않아요.</p>"
                 + "<p style=\"color:#5B6470;font-size:13px\">도전!!! 성경말씀</p></div>";
        return new(email, name, "비밀번호를 새로 정해 주세요", text, html);
    }

    // ───── 링크(토큰) ─────

    private ITimeLimitedDataProtector Protector => dataProtection.CreateProtector(Purpose).ToTimeLimitedDataProtector();

    /// <summary>지금 비밀번호의 지문 — 비밀번호가 바뀌면 달라져서 쓴 링크는 못 쓴다.</summary>
    private static string Fingerprint(AppUser u) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(u.PasswordHash ?? "")))[..24];

    private string MakeToken(AppUser u) => Protector.Protect($"{u.Id}|{Fingerprint(u)}", LinkLife);

    /// <summary>링크로 연 새 비밀번호 화면이 맞는 링크인가. 맞으면 그 계정, 만료 · 위조 · 이미 씀 · 관리자가 됨 이면 null.</summary>
    public async Task<AppUser?> ResolveAsync(string? token, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(token) || token.Length > 600) return null;
        string payload;
        try { payload = Protector.Unprotect(token); }
        catch (CryptographicException) { return null; }
        var parts = payload.Split('|');
        if (parts.Length != 2) return null;

        await using var ctx = db.Create();
        var user = await ctx.Users.FirstOrDefaultAsync(a => a.Id == parts[0], ct);
        if (user is null || user.PasswordHash is null || user.IsDisabled(time.GetUtcNow())) return null;
        if (!CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(Fingerprint(user)), Encoding.ASCII.GetBytes(parts[1]))) return null;
        if (await DeptMembership.IsAdminAccountAsync(ctx, user.Id, ct)) return null;
        return user;
    }

    /// <summary>새 비밀번호로 바꾼다. 링크가 틀렸으면 (null, true), 비밀번호 규칙을 어기면 (오류, false), 성공이면 (빈 오류, false).</summary>
    public async Task<(FieldErrors Errors, bool BadLink)> ResetAsync(string? token, string password, string confirm, CancellationToken ct = default)
    {
        if (await ResolveAsync(token, ct) is not { } user) return (new FieldErrors(), true);
        var errors = await accounts.ChangePasswordAsync(user.UserName!, password, confirm, ct);
        if (!errors.Ok) return (errors, false);

        try
        {
            await using var sys = systemDb.Create(user.UserName!);
            sys.AuditLogs.Add(new AuditLog { OccurredUtc = time.GetUtcNow().UtcDateTime, ActorUserName = user.UserName!, Action = SelfResetAction, Detail = $"account={user.UserName} {user.DisplayName}({user.Email})" });
            await sys.SaveChangesAsync(ct);
        }
        catch (Exception e) when (e is DbUpdateException or InvalidOperationException or System.Data.Common.DbException) { }   // 기록이 실패해도 비밀번호는 이미 바뀌었다
        await messages.SendSystemAsync(user.UserName!, "도전!!! 성경말씀", "비밀번호가 바뀌었어요. 직접 바꾼 게 아니라면 부서 선생님께 바로 알려 주세요.", ct);
        return (errors, false);
    }

    // ───── 선생님께 도움 요청 ─────

    public async Task<IReadOnlyList<RecoverDept>> DeptsAsync(CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create("landing");   // 로그인 전
        var rows = await ctx.Tenants.AsNoTracking().Where(t => t.Status == TenantStatus.Active && !t.IsLobby).Select(t => new { t.Id, t.Name }).ToListAsync(ct);
        return rows.OrderBy(r => DeptOrder.Key(r.Name)).ThenBy(r => r.Name, StringComparer.Ordinal).Select(r => new RecoverDept(r.Id, r.Name)).ToList();
    }

    /// <summary>그 부서 늘 관리자(와 플랫폼 관리자)에게 도움 요청 쪽지(ADR 0197). 부서가 없거나 횟수를 넘거나 이름이 비면 false.</summary>
    public async Task<bool> RequestHelpAsync(int tenantId, string? name, string? contact, string ip, CancellationToken ct = default)
    {
        var n = Clean(name, MaxName);
        if (n.Length == 0) return false;
        if (!limiter.Allow("rec:help:ip:" + ip, HelpPerAddress, HelpWindow)) return false;
        if ((await DeptsAsync(ct)).All(d => d.Id != tenantId)) return false;
        var c = Clean(contact, MaxContact);
        var body = $"비밀번호를 잊은 분이 도움을 요청했어요.\n이름: {n}\n연락 방법: {(c.Length == 0 ? "적지 않음" : c)}\n\n"
                 + "로그인 전에 온 요청이라 본인인지 확인이 안 됐어요. 직접 확인한 뒤, 맞으면 회원 상세의 「비밀번호 초기화」로 임시 비밀번호를 만들어 주세요.";
        await messages.NotifyDeptAsync("landing", tenantId, HelpLabel, body, ct);
        return true;
    }

    private static string Clean(string? s, int max)
    {
        var t = new string((s ?? "").Where(ch => !char.IsControl(ch)).ToArray()).Trim();
        return t.Length > max ? t[..max] : t;
    }
}
