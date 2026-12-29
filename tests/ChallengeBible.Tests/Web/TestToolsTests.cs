using System.Net;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;

namespace ChallengeBible.Tests.Web;

/// <summary>임시 시험 도구(ADR 0095 · 0102, 2026-12-04): 설정으로 숨김, /test-tools/data 가짜 데이터 넣기는 플랫폼 관리자만, /account/test-login 테스트 로그인은 시나리오 표의 가짜 계정만 비밀번호 없이.</summary>
public partial class TestToolsTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _factory;
    private readonly string _db = InMemoryDb.NewName();

    public TestToolsTests(WebApplicationFactory<Program> factory) => _factory = factory;

    private WebApplicationFactory<Program> App(bool enabled) => _factory.WithWebHostBuilder(b =>
    {
        b.UseSetting("TestTools:Enabled", enabled ? "true" : "false");
        b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
        });
    });

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private static HttpClient Client(WebApplicationFactory<Program> app) => app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

    /// <summary>비밀번호 1234 계정. 플랫폼 관리자면 SuperAdmin 역할.</summary>
    private AppUser Seed(string userName, string email, bool platformAdmin = false, int? tenantId = null, string? roleCode = "T1001")
    {
        var u = InMemoryDb.SeedAccount(_db, email, userName + "이름");
        using (var raw = InMemoryDb.Raw(_db))
        {
            var row = raw.Users.Single(x => x.Id == u.Id);
            (row.UserName, row.NormalizedUserName) = (userName, AppUser.Normalize(userName));
            row.PasswordHash = new PasswordHasher<AppUser>().HashPassword(row, "1234");
            if (tenantId is int t) raw.DeptRoles.Add(new DeptRoleUserAssoc { TenantId = t, UserId = row.Id, RoleCode = roleCode });
            raw.SaveChanges();
            u = row;
        }
        if (platformAdmin) InMemoryDb.MakePlatformAdmin(_db, u);
        return u;
    }

    private static async Task<HttpResponseMessage> Post(HttpClient c, string url, Dictionary<string, string> form)
    {
        var tok = TokenRx().Match(await (await c.GetAsync("/account/test-login")).Content.ReadAsStringAsync()).Groups[1].Value;
        if (tok == "") tok = TokenRx().Match(await c.GetStringAsync("/account/login")).Groups[1].Value;   // 시나리오 버튼이 없을 때
        form["__RequestVerificationToken"] = tok;
        return await c.PostAsync(url, new FormUrlEncodedContent(form));
    }

    private static async Task Login(HttpClient c, string login)
    {
        var tok = TokenRx().Match(await c.GetStringAsync("/account/login")).Groups[1].Value;
        var r = await c.PostAsync("/account/login", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = tok, ["Email"] = login, ["Password"] = "1234",
        }));
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
    }

    /// <summary>시나리오 표(app.TestScenario) 한 줄.</summary>
    private int Scenario(int tenantId, int no, string userName, string title = "시험", string topic = "집중 주제")
    {
        using var raw = InMemoryDb.Raw(_db);
        var row = new TestScenario { No = no, TenantId = tenantId, Topic = topic, Title = title, UserName = userName, Who = "누구", Screen = "어느 화면", CheckText = "무엇을 확인" };
        raw.TestScenarios.Add(row);
        raw.SaveChanges();
        return row.Id;
    }

    [Fact]
    public async Task 설정이_꺼지면_플랫폼_관리자에게도_넣기_화면과_시나리오가_없다()
    {
        var t = InMemoryDb.SeedTenant(_db, "yb", "YB0001");
        Seed("superadmin", "boss@example.com", platformAdmin: true);
        Seed("yb-s01", "yb-s01" + TestToolsService.EmailDomain, tenantId: t.Id);
        var id = Scenario(t.Id, 1, "yb-s01");
        var app = App(enabled: false);
        var c = Client(app);
        await Login(c, "superadmin");
        foreach (var url in new[] { "/test-tools", "/test-tools/data", "/account/test-login", "/account/imported-login", "/account/student-login/yb" })
            Assert.Equal(HttpStatusCode.NotFound, (await c.GetAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Post(c, "/account/test-login", new() { ["id"] = id.ToString() })).StatusCode);
        await c.GetAsync("/platform");   // 로그인 직후 한 번은 오늘 할 일로 갈 수 있다(R-309)
        var menu = await c.GetStringAsync("/platform");
        Assert.DoesNotContain("/test-tools", menu);
        Assert.DoesNotContain("/account/test-login", menu);
    }

    [Theory]
    [InlineData("Production")]
    [InlineData("Staging")]
    public async Task R405_운영_환경에서는_설정이_켜져_있어도_시험용_문이_모두_닫힌다(string env)
    {
        var t = InMemoryDb.SeedTenant(_db, "yb", "YB0001");
        Seed("superadmin", "boss@example.com", platformAdmin: true);
        Seed("yb-s01", "yb-s01" + TestToolsService.EmailDomain, tenantId: t.Id, roleCode: UserRole.StudentCode);
        Seed("moved", "moved@example.com", tenantId: t.Id);
        using (var raw = InMemoryDb.Raw(_db)) { raw.UserSettings.Add(new UserSetting { UserName = "moved", ImportedFrom = YuyunbuImportService.Source }); raw.SaveChanges(); }
        var id = Scenario(t.Id, 1, "yb-s01");
        var app = App(enabled: true).WithWebHostBuilder(b => b.UseSetting("environment", env)
            .ConfigureServices(s => s.AddDataProtection().UseEphemeralDataProtectionProvider()));   // 운영은 쿠키 키를 DB 에 둔다 — 시험은 메모리로
        var c = app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false, BaseAddress = new Uri("https://localhost") });
        foreach (var url in new[] { "/test-tools", "/test-tools/data", "/account/test-login", "/account/imported-login", "/account/student-login/yb" })
            Assert.NotEqual(HttpStatusCode.OK, (await c.GetAsync(url)).StatusCode);
        foreach (var (url, form) in new (string, Dictionary<string, string>)[] {
            ("/account/test-login", new() { ["id"] = id.ToString() }), ("/account/imported-login", new() { ["userName"] = "moved" }), ("/account/student-login/yb", new() { ["Password"] = "1234" }) })
            Assert.Equal(HttpStatusCode.NotFound, (await Post(c, url, form)).StatusCode);

        await Login(c, "superadmin");                       // 진짜 로그인은 그대로
        await c.GetAsync("/platform");
        var menu = await c.GetStringAsync("/platform");
        Assert.Contains("/platform/reset", menu);
        Assert.DoesNotContain("/test-tools", menu);
        Assert.DoesNotContain("/account/test-login", menu);
        foreach (var url in new[] { "/test-tools", "/test-tools/data", "/account/test-login", "/account/imported-login" })
            Assert.Equal(HttpStatusCode.NotFound, (await c.GetAsync(url)).StatusCode);
    }

    [Fact]
    public async Task R406_운영에서는_가짜_회원만_못_들어가고_부서_관리자와_실제_회원은_그대로다()
    {
        var t = InMemoryDb.SeedTenant(_db, "yb", "YB0001");
        Seed("superadmin", "boss@example.com", platformAdmin: true);
        var fake = Seed("yb-t01", "yb-t01" + TestToolsService.EmailDomain, tenantId: t.Id);
        Seed("yb-admin", "yb-admin" + TestToolsService.EmailDomain, tenantId: t.Id, roleCode: UserRole.AdminCode);   // 처음부터 있던 부서 관리자도 같은 이메일을 쓴다
        var boss = Seed("boss2", "boss2" + TestToolsService.EmailDomain, tenantId: t.Id);                            // 아이디 모양이 달라도 관리자 역할이면
        using (var raw = InMemoryDb.Raw(_db)) { InMemoryDb.AddRole(_db, boss.Id, IdentityRoles.Admin); raw.SaveChanges(); }
        Seed("real", "real@example.com", tenantId: t.Id);

        HttpClient Open(string env) => App(enabled: false).WithWebHostBuilder(b => b.UseSetting("environment", env)
            .ConfigureServices(s => s.AddDataProtection().UseEphemeralDataProtectionProvider()))
            .CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false, BaseAddress = new Uri("https://localhost") });
        async Task<HttpResponseMessage> TryLogin(HttpClient c, string id) => await Post(c, "/account/login", new() { ["Email"] = id, ["Password"] = "1234" });

        foreach (var id in new[] { "yb-t01", "yb-t01" + TestToolsService.EmailDomain })
        {
            var r = await TryLogin(Open("Production"), id);
            Assert.Equal(HttpStatusCode.OK, r.StatusCode);
            Assert.Contains("비밀번호가 맞지 않아요", await r.Content.ReadAsStringAsync());
        }
        foreach (var id in new[] { "yb-admin", "boss2", "real", "superadmin" })
        {
            var c = Open("Production");
            Assert.Equal(HttpStatusCode.Redirect, (await TryLogin(c, id)).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await c.GetAsync("/account")).StatusCode);   // 들어간 뒤에도 끊기지 않는다
        }
        Assert.Equal(HttpStatusCode.Redirect, (await TryLogin(Open("Development"), "yb-t01")).StatusCode);

        // 이미 들어가 있던 로그인은 끊고, 플랫폼 관리자의 가장은 된다
        using var scope = App(enabled: false).WithWebHostBuilder(b => b.UseSetting("environment", "Production")).Services.CreateScope();
        var gate = scope.ServiceProvider.GetRequiredService<ChallengeBible.Web.Auth.UserNameGate>();
        Assert.False(await gate.IsCurrentAsync("yb-t01", fake.Id, false, default));
        Assert.True(await gate.IsCurrentAsync("yb-t01", fake.Id, true, default));
    }

    [Fact]
    public async Task 플랫폼_관리자는_넣기와_테스트_로그인을_따로_보고_메뉴에도_둘_다_있다()
    {
        var t = InMemoryDb.SeedTenant(_db, "yb", "YB0001");
        Seed("superadmin", "boss@example.com", platformAdmin: true);
        Seed("yb-s01", "yb-s01" + TestToolsService.EmailDomain, tenantId: t.Id);
        var id = Scenario(t.Id, 7, "yb-s01", title: "쪽지 3통", topic: "쪽지");
        var c = Client(App(enabled: true));
        await Login(c, "superadmin");
        await c.GetAsync("/platform");
        var menu = await c.GetStringAsync("/platform");
        Assert.Contains("href=\"/test-tools/data\"", menu);
        Assert.Contains("href=\"/account/test-login\"", menu);
        Assert.Equal("/test-tools/data", (await c.GetAsync("/test-tools")).Headers.Location!.OriginalString);   // 옛 주소는 넣기로
        Assert.Equal("/account/test-login", (await c.GetAsync("/test-tools/login")).Headers.Location!.OriginalString);   // 옛 상황별 로그인은 테스트 로그인으로

        var data = await c.GetStringAsync("/test-tools/data");
        Assert.Contains("가짜 데이터 넣기", data);
        Assert.Contains("href=\"/platform/reset\"", data);   // 지우기는 완전 초기화로
        Assert.Contains("href=\"/account/test-login\"", data);
        Assert.DoesNotContain("tl-btn", data);               // 로그인 버튼은 따로

        var login = await c.GetStringAsync("/account/test-login");
        Assert.Contains($"name=\"id\" value=\"{id}\"", login);
        Assert.Contains("7 · 쪽지 3통", login);
        Assert.Contains("누구 → 어느 화면 → 무엇을 확인", login);
        Assert.Contains("· 쪽지</p>", login);                // 부서 집중 주제
        Assert.Contains("yb-s01이름 · yb-s01", login);
    }

    [Fact]
    public async Task 시나리오를_누르면_로그인_없이도_가짜_계정으로_비밀번호_없이_들어가고_가짜_계정은_넣기를_못_한다()
    {
        var t = InMemoryDb.SeedTenant(_db, "yb", "YB0001");
        Seed("yb-s01", "yb-s01" + TestToolsService.EmailDomain, tenantId: t.Id);
        Seed("yb-s05", "yb-s05" + TestToolsService.EmailDomain, tenantId: t.Id);
        var s1 = Scenario(t.Id, 1, "yb-s01");
        var s5 = Scenario(t.Id, 2, "yb-s05");
        var c = Client(App(enabled: true));

        var r = await Post(c, "/account/test-login", new() { ["id"] = s1.ToString() });   // 로그인 안 한 사람도
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        Assert.Equal("/", r.Headers.Location!.OriginalString);

        // 이제 가짜 계정: 넣기 화면은 없고, 테스트 로그인에서 다른 가짜 계정으로 바꿀 수 있다
        Assert.Equal(HttpStatusCode.NotFound, (await c.GetAsync("/test-tools/data")).StatusCode);
        Assert.Equal("/account/test-login", (await c.GetAsync("/test-tools")).Headers.Location!.OriginalString);
        var run = await Post(c, "/test-tools/data", new() { ["confirm"] = "FAKE" });
        Assert.NotEqual(HttpStatusCode.OK, run.StatusCode);
        Assert.Equal(HttpStatusCode.Redirect, (await Post(c, "/account/test-login", new() { ["id"] = s5.ToString() })).StatusCode);
    }

    [Fact]
    public async Task 부서_관리자_시나리오는_비밀번호를_묻고_플랫폼_관리자만_가장으로_바로_들어간다()
    {
        var t = InMemoryDb.SeedTenant(_db, "yb", "YB0001");
        Seed("superadmin", "boss@example.com", platformAdmin: true);
        Seed("yb-admin", "yb-admin@example.com", tenantId: t.Id, roleCode: UserRole.AdminCode);   // 진짜 부서 관리자 계정(가짜가 아님, R-315)
        Seed("yb-s01", "yb-s01" + TestToolsService.EmailDomain, tenantId: t.Id);
        var id = Scenario(t.Id, 1, "yb-admin", title: "생일자 보기");

        var anon = Client(App(enabled: true));                               // 다른 사람: 비밀번호 화면으로 가는 링크만, 눌러 보내도 못 들어간다
        var page = await anon.GetStringAsync("/account/test-login");
        Assert.Contains("href=\"/account/dept-login/yb\"", page);
        Assert.Contains("비밀번호 물음", page);
        Assert.DoesNotContain($"name=\"id\" value=\"{id}\"", page);
        Assert.Equal(HttpStatusCode.NotFound, (await Post(anon, "/account/test-login", new() { ["id"] = id.ToString() })).StatusCode);

        var kid = Client(App(enabled: true));                                // 가짜 계정도 마찬가지
        await Login(kid, "yb-s01");
        Assert.Equal(HttpStatusCode.NotFound, (await Post(kid, "/account/test-login", new() { ["id"] = id.ToString() })).StatusCode);

        var c = Client(App(enabled: true));                                  // 플랫폼 관리자: 가장이라 비밀번호를 보지 않는다
        await Login(c, "superadmin");
        Assert.Contains($"name=\"id\" value=\"{id}\"", await c.GetStringAsync("/account/test-login"));
        var r = await Post(c, "/account/test-login", new() { ["id"] = id.ToString() });
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        Assert.Equal("/", r.Headers.Location!.OriginalString);
    }

    [Fact]
    public async Task 가짜도_부서_관리자도_아닌_계정은_시나리오에_넣어도_보이지_않고_들어갈_수_없다()
    {
        var t = InMemoryDb.SeedTenant(_db, "yb", "YB0001");
        Seed("superadmin", "boss@example.com", platformAdmin: true);
        Seed("real", "real@example.com", tenantId: t.Id);
        var a = Scenario(t.Id, 1, "real");
        var b = Scenario(t.Id, 2, "superadmin");
        var c = Client(App(enabled: true));
        await Login(c, "superadmin");
        Assert.DoesNotContain("tl-btn", await c.GetStringAsync("/account/test-login"));
        Assert.Equal(HttpStatusCode.NotFound, (await Post(c, "/account/test-login", new() { ["id"] = a.ToString() })).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Post(c, "/account/test-login", new() { ["id"] = b.ToString() })).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Post(c, "/account/test-login", new() { ["id"] = "9999" })).StatusCode);
    }

    [Fact]
    public async Task 일반_계정에게는_넣기_화면이_없고_로그인_안_하면_로그인_화면으로_간다()
    {
        Seed("real", "real@example.com");
        var app = App(enabled: true);
        foreach (var url in new[] { "/test-tools", "/test-tools/data" })
        {
            var anon = await Client(app).GetAsync(url);
            Assert.Equal(HttpStatusCode.Redirect, anon.StatusCode);
            Assert.Contains("/account/login", anon.Headers.Location!.OriginalString);
        }
        var c = Client(app);
        await Login(c, "real");
        Assert.Equal(HttpStatusCode.NotFound, (await c.GetAsync("/test-tools/data")).StatusCode);
    }

    [Fact]
    public async Task 실행은_확인_글자가_있어야_하고_메모리_DB_에서는_SQL_을_돌리지_않는다()
    {
        Seed("superadmin", "boss@example.com", platformAdmin: true);
        var c = Client(App(enabled: true));
        await Login(c, "superadmin");
        var noWord = await (await Post(c, "/test-tools/data", new() { ["confirm"] = "" })).Content.ReadAsStringAsync();
        Assert.Contains("FAKE 를 써야 해요", noWord);
        var page = await (await Post(c, "/test-tools/data", new() { ["confirm"] = "FAKE" })).Content.ReadAsStringAsync();
        Assert.Contains("메모리 DB 에서는 SQL 을 실행하지 않아요", page);
        using var raw = InMemoryDb.Raw(_db);
        Assert.Empty(raw.AuditLogs.Where(a => a.Action == TestToolsService.CreateAction));
    }

    [Fact]
    public void 앱에_넣은_SQL_은_매개변수로_저장_여부와_날짜를_받고_SQL_Studio_에서_막히는_문장이_없다()
    {
        foreach (var file in new[] { "fake-create.sql" })
        {
            var sql = TestToolsService.Script(file);
            Assert.Contains("DECLARE @Commit bit = @pCommit;", sql);
            Assert.Contains("@pToday", sql);
            Assert.DoesNotContain("sp_set_session_context", sql);   // 시스템 연결이 이미 켠다(읽기 전용이라 다시 못 바꿈)
            Assert.DoesNotContain("SECURITY POLICY", sql);
            Assert.All(sql, ch => Assert.True(ch < 128, "ASCII 만"));
        }
    }

    [Fact]
    public void 넣기는_아무것도_지우지_않고_이미_있는_반에_새_명부_줄과_반_배정을_만든다()
    {
        var create = TestToolsService.Script("fake-create.sql");
        Assert.DoesNotContain("DELETE FROM [Identity]", create);
        Assert.DoesNotContain("DELETE FROM app.", create);
        Assert.DoesNotContain("DELETE FROM dbo.", create);
        Assert.DoesNotContain("INSERT app.Class ", create);           // 반은 만들지 않는다(이미 있는 반에만)
        Assert.DoesNotContain("UPDATE x SET UserId", create);         // 이미 있는 명부 줄은 건드리지 않는다
        Assert.Contains("INSERT app.Person (TenantId, Name, RoleCode, BirthMonth, BirthDay, UserId, CreatedUtc, CreatedByUserName)", create);
        Assert.Contains("INSERT app.ClassMember (TenantId, TermId, ClassId, PersonId, IsTeacher, CreatedUtc)", create);
        Assert.Contains("c.IsNewcomer = 0", create);                  // 새친구반에는 넣지 않는다
        Assert.Contains("N'ADMIN', N'SUPERADMIN'", create);           // 이미 넣었는지 볼 때 관리자 계정은 뺀다
        Assert.Throws<InvalidOperationException>(() => TestToolsService.Script("fake-delete.sql"));   // 지우기는 완전 초기화(ADR 0102)
        // 선물 점수 시험(ADR 0104): 받은 · 고른 개인 선물과 쓴 점수를 함께 넣는다
        Assert.Contains("INSERT app.Gift (TenantId, Kind, Year, UserName, SourceKey", create);
        Assert.Contains("INSERT app.GiftPointUse (TenantId, UserName, Year, GiftId, PointsUsed, PointsBurned, FirstBonus, CreatedUtc)", create);
        Assert.Contains("N'FAKE-P-'", create);
        Assert.Contains("CASE WHEN t.Kind = 'T' THEN n.Name + CAST(0x", create);   // 가짜 선생님 이름 뒤에 " 선생님"(2026-11-17)
    }

    [Fact]
    public void 부서마다_집중_시험_데이터를_넣고_관리자_계정은_만들지_않는다()
    {
        var create = TestToolsService.Script("fake-create.sql");
        Assert.Contains("'cheer'", create);                            // 영아부 · 청년부 응원
        Assert.Contains("'broadcast'", create);                        // 영아부 부서 공지
        Assert.Contains("INSERT app.MessageTarget", create);
        Assert.Contains("INSERT dbo.SignupApplication", create);       // 고등부 참여 신청 대기
        Assert.Contains("INSERT app.PromotionRequest", create);        // 고등부 진급 신청
        Assert.Contains("INSERT app.CopyVerse", create);               // 유치부 신약 완필
        Assert.Contains("INSERT app.Prayer365Log", create);            // 장년부 연속 기도
        Assert.Contains("HeroUserName", create);                       // 부서를 넘는 가족팀
        Assert.DoesNotContain("GETDATE", create.ToUpperInvariant());    // 현재 시각은 @pToday 로만
        Assert.DoesNotContain("SYSUTCDATETIME", create.ToUpperInvariant());
        Assert.Contains("(N't06', N'T',", create);                       // 담임은 최대 6
        Assert.DoesNotContain("(N't07'", create);
        Assert.Contains("(N's20', N'S',", create);
        Assert.DoesNotContain("(N's21'", create);
        Assert.DoesNotContain("N'admin'", create);                    // 부서 관리자는 진짜 계정을 쓴다(R-315)
    }

    [Fact]
    public void 기본_시나리오_계정은_가짜_데이터_틀에_있는_사람이거나_부서_관리자다()
    {
        var sql = File.ReadAllText(Path.Combine(Root(), "tools", "sql", "migrate-test-scenario.sql"));
        var create = TestToolsService.Script("fake-create.sql");
        var codes = Regex.Matches(sql, @"\(\d, \d+, N''[^']*'', N''[^']*'', ''([a-z0-9]+)''").Select(m => m.Groups[1].Value).ToList();
        Assert.True(codes.Count >= 20, $"시나리오 {codes.Count}개");
        Assert.All(codes, c => Assert.True(c == "admin" || create.Contains($"(N'{c}', N'"), c));
        var body = string.Join("\n", sql.Split('\n').Where(l => !l.TrimStart().StartsWith("--")));   // 설명 줄은 빼고
        Assert.DoesNotContain("BEGIN TRAN", body);                     // SQL 실행 화면용
        Assert.DoesNotContain("COMMIT", body);
        Assert.DoesNotContain("\nGO", body);
        Assert.Contains("IF NOT EXISTS (SELECT 1 FROM [app].[TestScenario])", sql);   // 고친 시나리오를 덮어쓰지 않는다
    }

    /// <summary>화면 확인용(CB_SCREENS_DIR 이 있을 때만): 시안 테스트로그인-시안과 나란히 볼 정식 로그인 · 테스트 로그인 HTML.</summary>
    [Fact]
    public async Task 화면_저장_로그인과_테스트_로그인()
    {
        if (string.IsNullOrEmpty(Environment.GetEnvironmentVariable("CB_SCREENS_DIR"))) return;
        var y = InMemoryDb.SeedTenant(_db, "jamsil-kids", "YB0004");
        var a = InMemoryDb.SeedTenant(_db, "jamsil-infant", "YB0001");
        using (var raw = InMemoryDb.Raw(_db)) { raw.Tenants.Single(t => t.Id == a.Id).Name = "잠실새내교회 영아부"; raw.SaveChanges(); }
        Seed("jamsil-kids-admin", "kids-admin@example.com", tenantId: y.Id, roleCode: UserRole.AdminCode);
        Seed("jamsil-kids-s05", "jamsil-kids-s05" + TestToolsService.EmailDomain, tenantId: y.Id);
        Seed("jamsil-infant-s01", "jamsil-infant-s01" + TestToolsService.EmailDomain, tenantId: a.Id);
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.TestScenarios.AddRange(
                new TestScenario { No = 8, TenantId = y.Id, Topic = "생일 · 선물", Title = "생일자 보기", UserName = "jamsil-kids-admin", Who = "어드민", Screen = "생일자 보기", CheckText = "12월 생일 6명 · 지난 생일 · 생일 없음" },
                new TestScenario { No = 9, TenantId = y.Id, Topic = "생일 · 선물", Title = "생일 선물 창", UserName = "jamsil-kids-s05", Who = "학생 s05(생일 3일 뒤)", Screen = "홈", CheckText = "생일 선물 고르기 창이 뜨나" },
                new TestScenario { No = 10, TenantId = y.Id, Topic = "생일 · 선물", Title = "선물 처리(구매)", UserName = "jamsil-kids-admin", Who = "어드민", Screen = "선물 처리(구매)", CheckText = "고른 선물 3 · 구매 1 · 전달 1" },
                new TestScenario { No = 1, TenantId = a.Id, Topic = "쪽지", Title = "안 읽은 쪽지 3통", UserName = "jamsil-infant-s01", Who = "학생 s01", Screen = "홈 › 쪽지함", CheckText = "빨간 숫자 3" });
            raw.SaveChanges();
        }
        var c = Client(App(enabled: true));
        await ScreenDump.Write(await c.GetStringAsync("/account/login"), "tl-1-로그인");
        await ScreenDump.Write(await c.GetStringAsync($"/account/test-login?t={y.Id}"), "tl-2-테스트로그인");
    }

    private static string Root()
    {
        var d = new DirectoryInfo(AppContext.BaseDirectory);
        while (d is not null && !File.Exists(Path.Combine(d.FullName, "ChallengeBible.sln"))) d = d.Parent;
        return d!.FullName;
    }
}
