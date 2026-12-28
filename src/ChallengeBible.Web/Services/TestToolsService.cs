using System.Data;
using System.Data.Common;
using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

/// <summary>SQL 결과 표 하나(머리 + 줄).</summary>
public sealed record ResultTable(IReadOnlyList<string> Columns, IReadOnlyList<IReadOnlyList<string>> Rows);

/// <summary>실행 결과: 성공이면 표들, 실패면 오류 문구.</summary>
public sealed record FakeRunResult(bool Ok, bool Committed, string? Error, IReadOnlyList<ResultTable> Tables, long Ms);

/// <summary>테스트 로그인 버튼 하나(app.TestScenario 한 줄 + 그 가짜 계정 이름).</summary>
/// Fake = 가짜 계정(비밀번호 없이). 아니면 그 부서 관리자 계정({slug}-admin) — 비밀번호를 묻는다(Slug 로 /account/dept-login/{slug}). 플랫폼 관리자는 둘 다 가장으로.
public sealed record ScenarioButton(int Id, int No, string Title, string? Who, string? Screen, string? CheckText, string UserName, string Name, bool Fake = true, string? Slug = null);
/// <summary>부서 하나의 시나리오(부서 칩). Topic = 그 부서의 집중 시험 주제(번호가 가장 작은 줄).</summary>
public sealed record ScenarioDept(int TenantId, string Name, string Topic, IReadOnlyList<ScenarioButton> Items);

/// <summary>
/// 임시 시험 도구(ADR 0095, 2026-11-14 사용자 요청 — 선물 시스템 시험용). 개발 환경에서 설정 `TestTools:Enabled` 가 true 일 때만 열린다(끄면 화면이 없는 것처럼 404).
/// 가짜 데이터 넣기(/test-tools/data)는 플랫폼 관리자만(시스템 연결, 시작마다 DB 로 다시 확인) — SQL 은 tools/sql/gen-fake-seed.py 가 만든 TestTools/fake-create.sql.
/// 지우기는 완전 초기화(ADR 0102)가 한다.
/// 테스트 로그인(/account/test-login, 2026-12-04)은 시나리오 표(app.TestScenario)를 읽어 버튼을 그리고, 가짜 계정(이메일 @fake-seed.test)으로만 비밀번호 없이 들어간다.
/// </summary>
public sealed class TestToolsService(ISystemDb systemDb, IConfiguration config, IWebHostEnvironment env, TimeProvider time)
{
    public const string EmailDomain = "@fake-seed.test";
    public const string Password = "1234";
    public const string ConfirmWord = "FAKE";
    public const string CreateAction = "FakeDataCreate";

    /// <summary>
    /// 시험용 문(가짜 데이터 넣기 · 테스트 로그인 · 대표 학생 로그인 · 이관 명단 로그인)을 모두 여닫는다.
    /// 2026-12-28 사용자 「이제부터는 운영 모드」: 개발 환경에서만 열린다 — 서버 설정에 TestTools:Enabled 가 켜져 있어도 운영계 · 검증계에서는 늘 닫힘(R-405).
    /// </summary>
    public bool Enabled => env.IsDevelopment() && config.GetValue<bool>("TestTools:Enabled");

    public static bool IsFakeEmail(string? email) => email is not null && email.EndsWith(EmailDomain, StringComparison.OrdinalIgnoreCase);

    // ── 가짜 데이터 넣기 · 지우기 ──

    /// <summary>
    /// 가짜 데이터 넣기. commit = false 면 끝에 되돌린다(화면은 늘 저장). 플랫폼 관리자만.
    /// 아무것도 지우지 않고, 부서마다 이미 있는 반에 가짜 아이 · 담임 · 학부모(계정 · 명부 · 반 배정)를 만들어 상황별 데이터를 더한다(ADR 0102).
    /// 지우기는 따로 없다 — 완전 초기화(/platform/reset)가 지운다. 반 · 관리자(Admin · SuperAdmin) 계정은 건드리지 않는다(CLAUDE.md).
    /// </summary>
    public async Task<FakeRunResult> RunAsync(string actor, bool commit, CancellationToken ct = default)
    {
        if (!Enabled) throw new InvalidOperationException("시험 도구가 꺼져 있어요.");
        await using var ctx = systemDb.Create(actor);
        if (!await AccountService.IsActivePlatformAdminAsync(ctx, actor, ct)) throw new UnauthorizedAccessException("플랫폼 관리자만 할 수 있어요.");
        if (!ctx.Database.IsRelational()) return new(false, false, "시험용 메모리 DB 에서는 SQL 을 실행하지 않아요.", [], 0);

        var sql = Script("fake-create.sql");
        var today = TenantClock.ToTenantDate(time.GetUtcNow(), PlatformHomeService.PlatformTimeZone);
        var sw = System.Diagnostics.Stopwatch.StartNew();
        var tables = new List<ResultTable>();
        try
        {
            await ctx.Database.OpenConnectionAsync(ct);   // 연결을 열 때 PlatformScope 가 들어간다
            await using var cmd = ctx.Database.GetDbConnection().CreateCommand();
            cmd.CommandText = sql;
            cmd.CommandTimeout = 600;
            Add(cmd, "@pCommit", DbType.Boolean, commit);
            Add(cmd, "@pToday", DbType.Date, today.ToDateTime(TimeOnly.MinValue));
            await using var reader = await cmd.ExecuteReaderAsync(ct);
            do
            {
                var cols = Enumerable.Range(0, reader.FieldCount).Select(reader.GetName).ToList();
                var rows = new List<IReadOnlyList<string>>();
                while (await reader.ReadAsync(ct))
                    rows.Add(Enumerable.Range(0, reader.FieldCount).Select(i => reader.IsDBNull(i) ? "" : Convert.ToString(reader.GetValue(i), System.Globalization.CultureInfo.InvariantCulture) ?? "").ToList());
                if (cols.Count > 0) tables.Add(new(cols, rows));
            } while (await reader.NextResultAsync(ct));
        }
        catch (DbException e)
        {
            return new(false, false, e.Message, tables, sw.ElapsedMilliseconds);
        }
        finally
        {
            await ctx.Database.CloseConnectionAsync();
        }

        if (commit)
        {
            ctx.AuditLogs.Add(new AuditLog { OccurredUtc = time.GetUtcNow().UtcDateTime, ActorUserName = actor, Action = CreateAction, Detail = "시험 도구(/test-tools/data)" });
            await ctx.SaveChangesAsync(ct);
        }
        return new(true, commit, null, tables, sw.ElapsedMilliseconds);
    }

    private static void Add(DbCommand cmd, string name, DbType type, object value)
    {
        var p = cmd.CreateParameter();
        p.ParameterName = name;
        p.DbType = type;
        p.Value = value;
        cmd.Parameters.Add(p);
    }

    /// <summary>앱에 넣은 SQL(EmbeddedResource TestTools/*.sql).</summary>
    public static string Script(string file)
    {
        var asm = typeof(TestToolsService).Assembly;
        var name = asm.GetManifestResourceNames().Single(n => n.EndsWith("TestTools." + file, StringComparison.Ordinal));
        using var s = asm.GetManifestResourceStream(name)!;
        using var r = new StreamReader(s);
        return r.ReadToEnd();
    }

    // ── 상황별 로그인 ──

    /// <summary>이 사람이 시험 도구 화면을 볼 수 있는가: 플랫폼 관리자이거나 가짜 계정.</summary>
    public async Task<bool> CanUseAsync(string? userName, CancellationToken ct = default)
    {
        if (!Enabled || string.IsNullOrEmpty(userName)) return false;
        await using var ctx = systemDb.Create(userName);
        if (await AccountService.IsActivePlatformAdminAsync(ctx, userName, ct)) return true;
        var email = await ctx.Users.AsNoTracking().Where(u => u.UserName == userName).Select(u => u.Email).FirstOrDefaultAsync(ct);
        return IsFakeEmail(email);
    }

    public async Task<bool> IsPlatformAdminAsync(string userName, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(userName);
        return await AccountService.IsActivePlatformAdminAsync(ctx, userName, ct);
    }

    /// <summary>
    /// 테스트 로그인 페이지의 부서별 시나리오: 켜진 줄 중 계정이 가짜 계정으로 실제로 있는 것만(초기화 직후엔 버튼이 없다). 부서는 순서(SortOrder) · 나이순, 줄은 번호순.
    /// </summary>
    public async Task<IReadOnlyList<ScenarioDept>> ScenariosAsync(CancellationToken ct = default)
    {
        if (!Enabled) return [];
        await using var ctx = systemDb.Create("test-login");
        var rows = await ctx.TestScenarios.AsNoTracking().Where(x => x.IsActive).ToListAsync(ct);
        if (rows.Count == 0) return [];
        var names = rows.Select(r => r.UserName).Distinct().ToList();
        var users = (await ctx.Users.AsNoTracking().Where(u => u.UserName != null && names.Contains(u.UserName))
            .Select(u => new { u.UserName, u.FirstName, u.LastName, u.Email }).ToListAsync(ct))
            .ToDictionary(u => u.UserName!, u => (Name: AppUser.FullName(u.LastName, u.FirstName), Fake: IsFakeEmail(u.Email)), StringComparer.OrdinalIgnoreCase);
        var tenants = (await ctx.Tenants.AsNoTracking().Where(t => !t.IsLobby).Select(t => new { t.Id, t.Name, t.Slug, t.SortOrder }).ToListAsync(ct))
            .OrderBy(t => t.SortOrder).ThenBy(t => DeptOrder.Key(t.Name)).ToList();
        var list = new List<ScenarioDept>();
        foreach (var t in tenants)
        {
            var mine = rows.Where(r => r.TenantId == t.Id).OrderBy(r => r.No).ThenBy(r => r.Id).ToList();
            var adminName = DeptAdminLoginService.UserNameOf(t.Slug);
            var items = mine.Where(r => users.TryGetValue(r.UserName, out var u) && (u.Fake || string.Equals(r.UserName, adminName, StringComparison.OrdinalIgnoreCase)))
                .Select(r => { var u = users[r.UserName]; return new ScenarioButton(r.Id, r.No, r.Title, r.Who, r.Screen, r.CheckText, r.UserName, u.Name, u.Fake, u.Fake ? null : t.Slug.ToLowerInvariant()); })
                .ToList();
            if (items.Count > 0) list.Add(new(t.Id, t.Name, mine[0].Topic, items));
        }
        return list;
    }

    /// <summary>지금 있는 가짜 계정 수(가짜 데이터 넣기 화면).</summary>
    public async Task<int> FakeCountAsync(CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create("test-tools");
        return await ctx.Users.CountAsync(u => u.Email != null && u.Email.EndsWith(EmailDomain), ct);
    }

    /// <summary>
    /// 시나리오 버튼을 눌렀을 때 들어갈 계정(켜진 줄만, 아니면 null). 가짜 계정은 비밀번호 없이(2026-12-04 사용자).
    /// 부서 관리자 계정({slug}-admin) 줄은 플랫폼 관리자가 가장으로 들어갈 때만(<paramref name="platformAdmin"/>) — 다른 사람은 비밀번호 화면으로 간다.
    /// </summary>
    public async Task<AppUser?> ScenarioAccountAsync(int scenarioId, bool platformAdmin = false, CancellationToken ct = default)
    {
        if (!Enabled) return null;
        await using var ctx = systemDb.Create("test-login");
        var row = await ctx.TestScenarios.AsNoTracking().Where(x => x.Id == scenarioId && x.IsActive).Select(x => new { x.UserName, x.TenantId }).FirstOrDefaultAsync(ct);
        if (row is null) return null;
        var account = await ctx.Users.AsNoTracking().FirstOrDefaultAsync(u => u.UserName == row.UserName, ct);
        if (account is null) return null;
        if (IsFakeEmail(account.Email)) return account;
        if (!platformAdmin) return null;
        var slug = await ctx.Tenants.AsNoTracking().Where(t => t.Id == row.TenantId).Select(t => t.Slug).FirstOrDefaultAsync(ct);
        return slug is not null && string.Equals(account.UserName, DeptAdminLoginService.UserNameOf(slug), StringComparison.OrdinalIgnoreCase) ? account : null;
    }

    /// <summary>가짜 계정(이메일 @fake-seed.test)인가. 플랫폼 관리자가 가장으로 들어갈 때는 비밀번호 대신 이것만 본다(관리자 비밀번호를 바꿔도 버튼이 된다, 2026-11-15).</summary>
    public async Task<bool> IsFakeUserAsync(string userName, CancellationToken ct = default)
    {
        if (!Enabled || string.IsNullOrEmpty(userName)) return false;
        await using var ctx = systemDb.Create(userName);
        return IsFakeEmail(await ctx.Users.AsNoTracking().Where(u => u.UserName == userName).Select(u => u.Email).FirstOrDefaultAsync(ct));
    }
}
