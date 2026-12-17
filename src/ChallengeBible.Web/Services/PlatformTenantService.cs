using System.Security.Cryptography;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

public sealed record TenantRow(int Id, string Name, string Slug, string JoinCode, string ThemeColor, bool MissionEnabled, bool ReadingEnabled,
    string Status, int MemberCount, IReadOnlyList<(string UserName, string Name, string Email)> Admins, DateTime CreatedUtc, string TimeZoneId)
{
    public bool JoinListed { get; init; }
    /// <summary>부서 순서 번호(작을수록 앞, 응원 가족팀의 주인공 정하기에 쓴다 · ADR 0154). 영아부1 … 장년부9 · 중년부10 · 실버부11, 모르면 999.</summary>
    public int SortOrder { get; init; } = TenantOrder.Unknown;
    /// <summary>도전!!!성경필사를 켰는가(ADR 0099).</summary>
    public bool CopyEnabled { get; init; }
    /// <summary>메인화면의 「부모님과 함께하는 미션북」 칸 보이기(ADR 0142).</summary>
    public bool MissionBookEnabled { get; init; }
}

public sealed record NewTenant(string Name, string Slug, string TimeZoneId, string ThemeColor, bool Mission, bool Reading, string? AdminEmail, bool Copy = true);

/// <summary>
/// 플랫폼 관리자의 부서 관리(API 계약 4-5 · 5-4b): 만들기, 프로그램, 참여 코드, 부서 관리자, 정지.
/// 여러 부서를 다루므로 시스템 연결로만 한다(물리 설계 3-3). 시작마다 플랫폼 관리자인지 DB 로 다시 확인한다.
/// </summary>
public sealed partial class PlatformTenantService(ISystemDb systemDb, TimeProvider time)
{
    public static readonly string[] ThemeColors = ["blue", "green", "red", "violet"];   // 0033 정해 둔 색
    public static readonly string[] TimeZones = ["Asia/Seoul", "America/Los_Angeles", "America/New_York"];
    /// <summary>주소로 쓰면 다른 화면과 겹치는 낱말.</summary>
    public static readonly string[] ReservedSlugs = ["platform", "account", "join", "admin", "api", "css", "js", "lib", "error", "static", "profile", "install", "feedback"];   // feedback = 로그인 전 개선 · 불편 접수(R-393)   // install = 앱 설치 안내(0115)   // profile = 얼굴 사진 폴더(0078)
    private const string CodeChars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   // 0 · O · 1 · I 빼고(0048)

    [GeneratedRegex("^[a-z0-9]+(-[a-z0-9]+)*$")]
    private static partial Regex SlugRule();

    public static string NewJoinCode() => string.Create(6, 0, (span, _) =>
    {
        for (var i = 0; i < span.Length; i++) span[i] = CodeChars[RandomNumberGenerator.GetInt32(CodeChars.Length)];
    });

    private async Task<AppDbContext> OpenAsync(string actor, CancellationToken ct)
    {
        var ctx = systemDb.Create(actor);
        if (!await AccountService.IsActivePlatformAdminAsync(ctx, actor, ct))
        {
            await ctx.DisposeAsync();
            throw new UnauthorizedAccessException("플랫폼 관리자만 할 수 있어요.");
        }
        return ctx;
    }

    public async Task<List<TenantRow>> ListAsync(string actor, CancellationToken ct = default)
    {
        await using var ctx = await OpenAsync(actor, ct);
        var tenants = (await ctx.Tenants.AsNoTracking().OrderBy(t => t.Name).ToListAsync(ct))
            .OrderBy(t => t.SortOrder).ThenBy(t => DeptOrder.AgeLastKey(t.Name)).ThenBy(t => t.Name, StringComparer.Ordinal).ToList();   // 연령별, 고등부 맨 나중(2026-11-16 사용자)
        var counts = await ctx.DeptRoles
            .GroupBy(m => m.TenantId).Select(g => new { g.Key, N = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.N, ct);
        var adminIds = await DeptMembership.AdminIdsAsync(ctx, ct);
        var admins = (await (from d in ctx.DeptRoles
                             where adminIds.Contains(d.UserId!)
                             join a in ctx.Users on d.UserId equals a.Id
                             select new { d.TenantId, Id = a.UserName!, a.LastName, a.FirstName, Email = a.Email ?? "" }).ToListAsync(ct))
            .Select(a => new { a.TenantId, a.Id, DisplayName = AppUser.FullName(a.LastName, a.FirstName), a.Email }).ToList();
        return tenants.Select(t => new TenantRow(t.Id, t.Name, t.Slug, t.JoinCode.Trim(), t.ThemeColor, t.MissionEnabled, t.ReadingEnabled, t.Status,
                counts.GetValueOrDefault(t.Id),
                admins.Where(a => a.TenantId == t.Id).Select(a => (a.Id, a.DisplayName, a.Email)).ToList(), t.CreatedUtc, t.TimeZoneId) { SortOrder = t.SortOrder, JoinListed = t.JoinListed, CopyEnabled = t.CopyEnabled, MissionBookEnabled = t.MissionBookEnabled })
            .ToList();
    }

    /// <summary>DB 를 보지 않는 칸 검사(이름 · 주소 · 프로그램 · 색 · 시간대).</summary>
    private static (string Name, string Slug, FieldErrors Errors) Check(NewTenant input)
    {
        var errors = new FieldErrors();
        var name = input.Name?.Trim() ?? "";
        var slug = (input.Slug ?? "").Trim().ToLowerInvariant();
        if (name.Length is 0 or > 100) errors["Name"] = "부서 이름을 1 ~ 100자로 써 주세요.";
        if (slug.Length is < 2 or > 40 || !SlugRule().IsMatch(slug)) errors["Slug"] = "영어 소문자 · 숫자 · 하이픈으로 2 ~ 40자를 써 주세요.";
        else if (ReservedSlugs.Contains(slug)) errors["Slug"] = "다른 화면 주소와 겹쳐요. 다른 주소를 써 주세요.";
        if (!input.Mission && !input.Reading && !input.Copy) errors["Programs"] = "프로그램을 하나는 골라 주세요(R-150).";
        if (!ThemeColors.Contains(input.ThemeColor)) errors["ThemeColor"] = "정해 둔 색 중에서 골라 주세요.";
        if (!TimeZones.Contains(input.TimeZoneId)) errors["TimeZoneId"] = "시간대를 골라 주세요.";
        return (name, slug, errors);
    }

    public async Task<(Tenant? Tenant, FieldErrors Errors)> CreateAsync(string actor, NewTenant input, CancellationToken ct = default)
    {
        var (name, slug, errors) = Check(input);
        if (!errors.Ok) return (null, errors);

        await using var ctx = await OpenAsync(actor, ct);
        if (await ctx.Tenants.AnyAsync(t => t.Slug == slug, ct)) { errors["Slug"] = "이미 쓰고 있는 주소예요."; return (null, errors); }
        AppUser? admin = null;
        if (!string.IsNullOrWhiteSpace(input.AdminEmail))
        {
            var id = AccountService.NormalizeEmail(input.AdminEmail);
            admin = await ctx.Users.FirstOrDefaultAsync(a => a.NormalizedEmail == AppUser.Normalize(id), ct);
            if (admin is null) { errors["AdminEmail"] = "그 이메일의 계정이 없어요."; return (null, errors); }
        }

        var t = new Tenant
        {
            Name = name, Slug = slug, JoinCode = await UniqueCodeAsync(ctx, ct), TimeZoneId = input.TimeZoneId, ThemeColor = input.ThemeColor,
            MissionEnabled = input.Mission, ReadingEnabled = input.Reading, CopyEnabled = input.Copy, JoinListed = true, SortOrder = TenantOrder.FromName(name), CreatedUtc = time.GetUtcNow().UtcDateTime,
        };
        ctx.Tenants.Add(t);
        await ctx.SaveChangesAsync(ct);
        UserRole.SeedCodes(ctx, t.Id, t.CreatedUtc);
        await ctx.SaveChangesAsync(ct);
        if (admin is not null) await GrantAdminAsync(ctx, t.Id, admin, ct);
        return (t, errors);
    }

    private static async Task<string> UniqueCodeAsync(AppDbContext ctx, CancellationToken ct)
    {
        for (var i = 0; i < 20; i++)
        {
            var c = NewJoinCode();
            if (!await ctx.Tenants.AnyAsync(t => t.JoinCode == c, ct)) return c;
        }
        throw new InvalidOperationException("참여 코드를 만들지 못했어요. 다시 해 주세요.");
    }

    public async Task<string> RegenerateCodeAsync(string actor, int tenantId, CancellationToken ct = default)
    {
        await using var ctx = await OpenAsync(actor, ct);
        var t = await ctx.Tenants.SingleAsync(x => x.Id == tenantId, ct);
        t.JoinCode = await UniqueCodeAsync(ctx, ct);
        await ctx.SaveChangesAsync(ct);
        return t.JoinCode;
    }

    /// <summary>기본 정보(이름 · 시간대 · 대표 색) 고치기. 주소(Slug)는 바꾸지 않는다(0048).</summary>
    public async Task<FieldErrors> UpdateInfoAsync(string actor, int tenantId, string name, string timeZoneId, string themeColor, CancellationToken ct = default)
    {
        var errors = new FieldErrors();
        name = name?.Trim() ?? "";
        if (name.Length is 0 or > 100) errors["Name"] = "부서 이름을 1 ~ 100자로 써 주세요.";
        if (!TimeZones.Contains(timeZoneId)) errors["TimeZoneId"] = "시간대를 골라 주세요.";
        if (!ThemeColors.Contains(themeColor)) errors["ThemeColor"] = "정해 둔 색 중에서 골라 주세요.";
        if (!errors.Ok) return errors;

        await using var ctx = await OpenAsync(actor, ct);
        var t = await ctx.Tenants.SingleAsync(x => x.Id == tenantId, ct);
        (t.Name, t.TimeZoneId, t.ThemeColor) = (name, timeZoneId, themeColor);
        await ctx.SaveChangesAsync(ct);
        return errors;
    }

    public async Task<string?> SetProgramsAsync(string actor, int tenantId, bool mission, bool reading, CancellationToken ct = default, bool? copy = null)
    {
        await using var ctx = await OpenAsync(actor, ct);
        var t = await ctx.Tenants.SingleAsync(x => x.Id == tenantId, ct);
        var c = copy ?? t.CopyEnabled;   // 성경필사(ADR 0099): 넘기지 않으면 그대로
        if (!mission && !reading && !c) return "프로그램을 하나는 켜 주세요(R-150).";
        (t.MissionEnabled, t.ReadingEnabled, t.CopyEnabled) = (mission, reading, c);
        await ctx.SaveChangesAsync(ct);
        return null;
    }

    /// <summary>메인화면의 「부모님과 함께하는 미션북」 칸 보이기 켜기 · 끄기(ADR 0142, 처음엔 유년부만).</summary>
    public async Task SetMissionBookAsync(string actor, int tenantId, bool on, CancellationToken ct = default)
    {
        await using var ctx = await OpenAsync(actor, ct);
        var t = await ctx.Tenants.SingleAsync(x => x.Id == tenantId, ct);
        t.MissionBookEnabled = on;
        await ctx.SaveChangesAsync(ct);
    }

    /// <summary>참여 신청 화면의 부서 목록에 보이기 켜기 · 끄기(0059).</summary>
    public const string OrderAction = "TenantOrderSet";

    /// <summary>
    /// 부서 순서 번호 저장(ADR 0154, R-389). 1 ~ 999 의 정수만, 바뀐 부서만 감사 로그로 남긴다.
    /// 이미 만든 가족팀의 주인공 · 집 부서는 이 번호를 바꿔도 따라 움직이지 않는다(새로 정할 때부터 적용).
    /// </summary>
    public async Task<int> SetOrdersAsync(string actor, IReadOnlyDictionary<int, int> orders, CancellationToken ct = default)
    {
        if (orders.Values.Any(v => v is < 1 or > TenantOrder.Unknown)) throw new ArgumentOutOfRangeException(nameof(orders), "순서는 1 ~ 999 예요.");
        await using var ctx = await OpenAsync(actor, ct);
        var ids = orders.Keys.ToList();
        var changed = 0;
        foreach (var t in await ctx.Tenants.Where(x => ids.Contains(x.Id)).ToListAsync(ct))
        {
            var to = orders[t.Id];
            if (t.SortOrder == to) continue;
            ctx.AuditLogs.Add(new AuditLog { OccurredUtc = time.GetUtcNow().UtcDateTime, ActorUserName = actor, Action = OrderAction, TenantId = t.Id, Detail = $"부서 순서 {t.SortOrder} → {to}" });
            t.SortOrder = to;
            changed++;
        }
        await ctx.SaveChangesAsync(ct);
        return changed;
    }

    public async Task SetJoinListedAsync(string actor, int tenantId, bool listed, CancellationToken ct = default)
    {
        await using var ctx = await OpenAsync(actor, ct);
        var t = await ctx.Tenants.SingleAsync(x => x.Id == tenantId, ct);
        t.JoinListed = listed;
        await ctx.SaveChangesAsync(ct);
    }

    public async Task SetStatusAsync(string actor, int tenantId, string status, CancellationToken ct = default)
    {
        if (status is not (TenantStatus.Active or TenantStatus.Suspended)) throw new ArgumentOutOfRangeException(nameof(status));
        await using var ctx = await OpenAsync(actor, ct);
        var t = await ctx.Tenants.SingleAsync(x => x.Id == tenantId, ct);
        t.Status = status;   // 데이터는 지우지 않는다
        await ctx.SaveChangesAsync(ct);
    }

    /// <summary>부서 관리자 지정. 소속이 없으면 승인된 소속을 함께 만든다(API 계약 5-4b).</summary>
    public async Task<string?> AddAdminAsync(string actor, int tenantId, string email, CancellationToken ct = default)
    {
        await using var ctx = await OpenAsync(actor, ct);
        var id = AccountService.NormalizeEmail(email ?? "");
        var a = await ctx.Users.FirstOrDefaultAsync(x => x.NormalizedEmail == AppUser.Normalize(id), ct);
        if (a is null) return "그 이메일의 계정이 없어요.";
        await GrantAdminAsync(ctx, tenantId, a, ct);
        return null;
    }

    private async Task GrantAdminAsync(AppDbContext ctx, int tenantId, AppUser admin, CancellationToken ct)
    {
        var now = time.GetUtcNow().UtcDateTime;
        await DeptMembership.PlaceAsync(ctx, admin, tenantId, UserRole.TeacherCode, now, ct);
        var role = await ctx.IdentityRoleRows.SingleAsync(r => r.Name == IdentityRoles.Admin, ct);
        if (!await ctx.UserRoles.AnyAsync(r => r.UserId == admin.Id && r.RoleId == role.Id, ct))
            ctx.UserRoles.Add(new AppUserRole { UserId = admin.Id, RoleId = role.Id });
        // 그 부서에 넣어 둔 참여 신청은 승인으로 닫는다(안 그러면 "승인 기다림"으로 남는다)
        foreach (var a in await ctx.SignupApplications.Where(x => x.TenantId == tenantId && x.UserId == admin.Id && x.Status == SignupStatus.Pending).ToListAsync(ct))
            (a.Status, a.DecidedDT, a.DecidedBy) = (SignupStatus.Approved, now, "platform");
        await ctx.SaveChangesAsync(ct);
    }

    /// <summary>관리자 역할만 뺀다. 소속은 그대로(시안 안내).</summary>
    public async Task RemoveAdminAsync(string actor, int tenantId, string userName, CancellationToken ct = default)
    {
        await using var ctx = await OpenAsync(actor, ct);
        var user = await ctx.Users.AsNoTracking().SingleOrDefaultAsync(u => u.UserName == userName, ct);
        if (user is null || !await ctx.DeptRoles.AnyAsync(d => d.TenantId == tenantId && d.UserId == user.Id, ct)) return;
        var role = await ctx.IdentityRoleRows.SingleAsync(r => r.Name == IdentityRoles.Admin, ct);
        var row = await ctx.UserRoles.SingleOrDefaultAsync(r => r.UserId == user.Id && r.RoleId == role.Id, ct);
        if (row is null) return;
        ctx.UserRoles.Remove(row);
        await ctx.SaveChangesAsync(ct);
    }
}
