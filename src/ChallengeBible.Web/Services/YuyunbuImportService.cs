using ChallengeBible.Infrastructure.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

/// <summary>
/// 유년부 계정 한 명(ADR 0156). 비밀번호는 같은 ASP.NET Identity 해시라 그대로 옮기면 예전 비밀번호로 로그인된다.
/// Dept: "kids"(유년부) · "elementary"(초등부) · "lobby"(부서 미정). 나누기는 유년부 사이트가 한다.
/// RoleCode: 예전 역할 코드(유년부일 때만 쓴다). IsAdmin: 예전 Admin 권한 → 유년부 부서 관리자.
/// </summary>
public sealed record ImportAccount(string? Id, string? UserName, string? Email, bool EmailConfirmed, string? PasswordHash,
    string? FirstName, string? LastName, string? Phone, int? BirthMonth, int? BirthDay, DateTime? InsertDT,
    string? Dept, string? RoleCode, bool IsAdmin);

public sealed record ImportRequest(List<ImportAccount?>? Accounts);

public sealed record ImportSkip(string UserName, string Reason);

public sealed record ImportResult(int Created, int Updated, int Kids, int Elementary, int Lobby, int Admins, IReadOnlyList<ImportSkip> Skipped);

/// <summary>
/// 유년부 사이트의 [챌린지 방으로 이관]이 계정을 몇십 명씩 보낸다(ADR 0156, R-394). 몇 번을 보내도 같은 결과가 된다.
/// - 짝은 아이디(UserName)로만 찾는다. 이메일이 같아도 아이디가 다르면 다른 사람이다(형제가 부모 이메일을 같이 쓴다).
/// - 처음부터 있던 관리자(Admin · SuperAdmin, 이관 표시 없음)는 절대 바꾸지 않고 건너뛴다(R-315).
/// - 옮긴 계정에는 UserSetting.ImportedFrom = "yuyunbu" 를 남긴다. 완전 초기화는 이 계정을 관리자여도 지운다(2026-12-18 사용자).
/// - 소속은 승인 · 진급과 같은 <see cref="DeptMembership.PlaceAsync"/> 로 넣는다 — 명부 줄(이름 · 전화 · 생일)이 따라 생기고, 부서 관리자 규칙도 맞춘다.
/// - 반 배정 · 기록은 옮기지 않는다.
/// </summary>
public sealed class YuyunbuImportService(ISystemDb systemDb, TimeProvider time)
{
    public const string Source = "yuyunbu";
    public const string AuditAction = "YuyunbuImport";
    public const string Kids = "kids", Elementary = "elementary", Lobby = "lobby";
    public const string KidsSlug = "jamsil-kids", ElementarySlug = "jamsil-elementary";
    public const int MaxBatch = 100;

    /// <summary>
    /// 2026-12-20 사용자 「원래 비번 해시로」로 null(예전 해시 그대로). 2026-12-18 시험 때는 "1234" 였다. 값이 있으면 보낸 비밀번호 해시 대신 이 비밀번호("1234")의 해시를 넣는다.
    /// 정식 이관은 예전 비밀번호 해시 그대로 — 2026-12-20 사용자 「원래 비번 해시로」로 null 로 바꿨다.
    /// </summary>
    public const string? TempPassword = null;   // 2026-12-20 사용자 「원래 비번 해시로」: 예전 비밀번호 해시 그대로(시험 때 "1234" 로 되돌리려면 여기에 값을 넣는다)
    private static readonly PasswordHasher<AppUser> Hasher = new();

    /// <summary>요청 형식만 본다(칸 길이 · 개수). 한 사람의 값이 틀리면 그 사람만 건너뛴다.</summary>
    public static FieldErrors Check(ImportRequest r)
    {
        var e = new FieldErrors();
        if (r.Accounts is null || r.Accounts.Count == 0) e["accounts"] = "보낼 계정이 없어요.";
        else if (r.Accounts.Count > MaxBatch) e["accounts"] = $"한 번에 {MaxBatch}명까지예요.";
        return e;
    }

    /// <summary>한 사람을 건너뛸 까닭(값이 틀림), 괜찮으면 null.</summary>
    public static string? Invalid(ImportAccount a)
    {
        if (string.IsNullOrWhiteSpace(a.UserName) || a.UserName.Trim().Length > 256) return "아이디가 비었거나 너무 길어요.";
        if (string.IsNullOrWhiteSpace(a.PasswordHash)) return "비밀번호가 없어요.";
        if (a.Dept is not (Kids or Elementary or Lobby)) return "부서(kids · elementary · lobby)가 틀렸어요.";
        if (a.Dept == Kids && !a.IsAdmin && !UserRole.Codes.Any(c => c.Code == (a.RoleCode ?? "").Trim())) return "유년부 역할 코드가 틀렸어요.";
        if (a.Email?.Trim().Length > 256) return "이메일이 너무 길어요.";
        return null;
    }

    /// <summary>예전 값 → 챌린지 역할. 관리자는 규칙에 맞는 역할이면 그대로, 아니면 어드민(T1030 — 늘 관리자, 학생일 수 없음 R-365).</summary>
    public static string RoleFor(ImportAccount a, IReadOnlyList<string> adminCodes)
    {
        if (a.Dept != Kids) return UserRole.StudentCode;   // 초등부는 학생, 부서 미정은 가입할 때와 같은 참여자(R-171)
        var code = (a.RoleCode ?? "").Trim();
        if (!a.IsAdmin) return code;
        return adminCodes.Contains(code) ? code : UserRole.AdminCode;
    }

    private static (byte? M, byte? D) Birth(int? m, int? d) =>
        m is >= 1 and <= 12 && d is >= 1 && d <= DateTime.DaysInMonth(2000, m.Value) ? ((byte)m.Value, (byte)d.Value) : (null, null);

    private static string? Phone(string? raw)
    {
        var digits = AccountService.PhoneDigits(raw);
        if (digits is { Length: >= 9 and <= 11 }) return AccountService.FormatPhone(digits);
        var t = raw?.Trim();
        return string.IsNullOrEmpty(t) ? null : t.Length > 20 ? t[..20] : t;
    }

    private static string? Cut(string? s, int max) { var t = s?.Trim(); return string.IsNullOrEmpty(t) ? null : t.Length > max ? t[..max] : t; }

    /// <summary>보낸 계정들을 넣는다. 플랫폼 관리자가 아니면 UnauthorizedAccessException. 부서가 없으면 InvalidOperationException.</summary>
    public async Task<ImportResult> ImportAsync(string actor, IReadOnlyList<ImportAccount?> accounts, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(actor);
        if (!await AccountService.IsActivePlatformAdminAsync(ctx, actor, ct)) throw new UnauthorizedAccessException();
        var tenants = await ctx.Tenants.AsNoTracking().Select(t => new { t.Id, t.Slug, t.IsLobby }).ToListAsync(ct);
        var target = new Dictionary<string, int?>
        {
            [Kids] = tenants.FirstOrDefault(t => t.Slug == KidsSlug)?.Id,
            [Elementary] = tenants.FirstOrDefault(t => t.Slug == ElementarySlug)?.Id,
            [Lobby] = tenants.Where(t => t.IsLobby).OrderBy(t => t.Id).Select(t => (int?)t.Id).FirstOrDefault(),
        };
        var missing = target.Where(x => x.Value is null).Select(x => x.Key).ToList();
        if (missing.Count > 0) throw new InvalidOperationException($"부서를 찾지 못했어요: {string.Join(", ", missing)}");

        var adminCodes = await DeptAdminRuleService.CodesAsync(ctx, ct);
        var basic = await ctx.IdentityRoleRows.AsNoTracking().Where(r => r.Name == IdentityRoles.Basic).Select(r => r.Id).FirstOrDefaultAsync(ct);
        var now = time.GetUtcNow().UtcDateTime;
        int created = 0, updated = 0, kids = 0, elem = 0, lobby = 0, admins = 0;
        var skipped = new List<ImportSkip>();

        await using var tx = ctx.Database.IsRelational() ? await ctx.Database.BeginTransactionAsync(ct) : null;
        foreach (var a in accounts)
        {
            if (a is null) { skipped.Add(new("", "빈 줄")); continue; }
            var userName = (a.UserName ?? "").Trim();
            if (Invalid(a) is { } why) { skipped.Add(new(userName, why)); continue; }

            var normalized = AppUser.Normalize(userName);
            var user = await ctx.Users.SingleOrDefaultAsync(u => u.NormalizedUserName == normalized, ct);
            var setting = await ctx.UserSettings.SingleOrDefaultAsync(s => s.UserName == userName, ct);
            if (user is not null && setting?.ImportedFrom is null && await DeptMembership.IsAdminAccountAsync(ctx, user.Id, ct))
            {
                skipped.Add(new(userName, "처음부터 있던 관리자 계정이라 바꾸지 않았어요."));
                continue;
            }

            var email = Cut(a.Email, 256);
            var isNew = user is null;
            if (user is null)
            {
                var id = Cut(a.Id, 450);
                if (id is null || await ctx.Users.AnyAsync(u => u.Id == id, ct)) id = Guid.NewGuid().ToString();
                user = new AppUser
                {
                    Id = id, UserName = userName, NormalizedUserName = normalized, LockoutEnabled = true,
                    InsertDT = a.InsertDT is { } d && d.Year > 1900 ? DateTime.SpecifyKind(d, DateTimeKind.Utc) : now,
                };
                ctx.Users.Add(user);
                if (basic is not null) ctx.UserRoles.Add(new AppUserRole { UserId = user.Id, RoleId = basic });
                created++;
            }
            else
            {
                updated++;
                // 이미 옮긴 계정을 다시 보내면 관리자 권한을 먼저 뗀다 — 소속을 넣은 뒤 부서 관리자 규칙이 지금 역할대로 다시 준다
                if (setting?.ImportedFrom is not null)
                {
                    var adminRole = await ctx.IdentityRoleRows.AsNoTracking().Where(r => r.Name == IdentityRoles.Admin).Select(r => r.Id).FirstOrDefaultAsync(ct);
                    ctx.UserRoles.RemoveRange(await ctx.UserRoles.Where(r => r.UserId == user.Id && r.RoleId == adminRole).ToListAsync(ct));
                    ctx.MemberTags.RemoveRange(await ctx.MemberTags.Where(t => t.UserId == user.Id && t.Tag == DeptAdminRuleService.AutoTag).ToListAsync(ct));
                }
            }
            user.Email = email;
            user.NormalizedEmail = email is null ? null : AppUser.Normalize(email);
            user.EmailConfirmed = a.EmailConfirmed;
            user.PasswordHash = TempPassword is { } temp ? Hasher.HashPassword(user, temp) : a.PasswordHash!.Trim();
            user.SecurityStamp = Guid.NewGuid().ToString("N");
            user.ConcurrencyStamp = Guid.NewGuid().ToString();
            user.FirstName = Cut(a.FirstName, 256) ?? "";
            user.LastName = Cut(a.LastName, 256) ?? "";
            user.PhoneNumber = Phone(a.Phone);

            var (bm, bd) = Birth(a.BirthMonth, a.BirthDay);
            if (setting is null) ctx.UserSettings.Add(setting = new UserSetting { UserName = userName });
            setting.ImportedFrom = Source;
            setting.MustChangePassword = false;
            setting.BirthMonth = bm;
            setting.BirthDay = bd;
            await ctx.SaveChangesAsync(ct);

            var tid = target[a.Dept!]!.Value;
            var role = RoleFor(a, adminCodes);
            var (err, _) = await DeptMembership.PlaceAsync(ctx, user, tid, role, now, ct, actor: actor);
            if (err != MoveError.None)
            {
                if (isNew) created--; else updated--;   // 소속을 못 넣은 사람은 건너뛴 사람으로만 센다
                skipped.Add(new(userName, err == MoveError.TeamLocked ? "시상 기록이 있는 팀에 있어 소속을 옮기지 못했어요." : DeptMembership.AdminNotStudentMessage));
                continue;
            }
            // 다시 보낼 때도 명부 줄의 전화 · 생일을 예전 값으로 맞춘다(처음에는 PlaceAsync 가 계정 값으로 만든다)
            var row = await ctx.People.SingleOrDefaultAsync(p => p.TenantId == tid && p.UserId == user.Id, ct);
            if (row is not null)
            {
                row.Name = Cut(user.DisplayName, 50) ?? row.Name;
                row.Phone1 = user.PhoneNumber;
                (row.BirthMonth, row.BirthDay) = (bm, bd);
                await ctx.SaveChangesAsync(ct);
            }
            if (a.Dept == Kids) kids++; else if (a.Dept == Elementary) elem++; else lobby++;
            if (a.Dept == Kids && adminCodes.Contains(role)) admins++;
        }

        ctx.AuditLogs.Add(new AuditLog
        {
            OccurredUtc = now, ActorUserName = actor, Action = AuditAction,
            Detail = $"new={created};update={updated};kids={kids};elementary={elem};lobby={lobby};admins={admins};skip={skipped.Count}",
        });
        await ctx.SaveChangesAsync(ct);
        if (tx is not null) await tx.CommitAsync(ct);
        return new(created, updated, kids, elem, lobby, admins, skipped);
    }
}
