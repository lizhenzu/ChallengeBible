using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Api;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>
/// 유년부 계정 이관(R-394, ADR 0156): `POST /api/platform/import/yuyunbu` 로 몇십 명씩 받는다.
/// 유년부 · 초등부(3학년 학생) · 부서 미정으로 나눠 넣고, 몇 번 보내도 같다. 처음부터 있던 관리자는 바꾸지 않는다.
/// 완전 초기화는 옮겨 온 계정을 관리자여도 지운다(처음부터 있던 관리자만 남는다).
/// </summary>
public class YuyunbuImportTests : IClassFixture<WebApplicationFactory<Program>>
{
    private const string Key = "test-key-0123456789-0123456789-0123456789";
    private const string Url = "/api/platform/import/yuyunbu";
    private readonly WebApplicationFactory<Program> _base;
    private readonly string _db = InMemoryDb.NewName();
    private readonly FixedTime _time = FixedTime.SeoulMorning();
    private readonly Tenant _kids, _elem, _lobby;
    private readonly string _op;
    private static readonly PasswordHasher<AppUser> Hasher = new();
    private readonly string _hash = Hasher.HashPassword(new AppUser(), "old-1234");

    public YuyunbuImportTests(WebApplicationFactory<Program> app)
    {
        _base = app;
        _kids = InMemoryDb.SeedTenant(_db, "jamsil-kids", "KIDS01");
        _elem = InMemoryDb.SeedTenant(_db, "jamsil-elementary", "ELEM01");
        _lobby = InMemoryDb.SeedTenant(_db, "lobby", "LOBBY1");
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.Tenants.Single(t => t.Id == _lobby.Id).IsLobby = true;
            foreach (var t in new[] { _kids.Id, _elem.Id }) UserRole.SeedCodes(raw, t, DateTime.UtcNow);
            raw.IdentityRoleRows.Add(new AppRole { Name = IdentityRoles.Basic, NormalizedName = "BASIC" });
            raw.SaveChanges();
        }
        var op = InMemoryDb.SeedAccount(_db, "superadmin@example.com", "플랫폼관리자");
        InMemoryDb.AddRole(_db, op.Id, IdentityRoles.SuperAdmin);
        _op = op.UserName!;
        // 처음부터 있던 유년부 관리자(R-315)
        var kadm = InMemoryDb.SeedAccount(_db, "jamsil-kids-admin@example.com", "유년부관리자");
        InMemoryDb.SeedMembership(_db, _kids.Id, kadm.UserName!, MembershipStatus.Approved, Roles.TenantAdmin);
    }

    private HttpClient Client(string? key = Key, bool actor = true) => _base.WithWebHostBuilder(b =>
    {
        b.UseSetting("ContentApi:Key", key ?? "");
        b.UseSetting("ContentApi:ActorUserName", actor ? _op : "");
        b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.RemoveAll<TimeProvider>();
            s.AddSingleton<TimeProvider>(_time);
        });
    }).CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

    private object A(string userName, string dept, string? role = null, bool admin = false, string? email = null, string? phone = "01012345678", int? bm = 3, int? bd = 15) => new
    {
        id = "old-" + userName, userName, email = email ?? userName + "@old.example.com", emailConfirmed = true, passwordHash = _hash,
        firstName = "이름" + userName, lastName = "김", phone, birthMonth = bm, birthDay = bd, insertDT = new DateTime(2025, 3, 1),
        dept, roleCode = role, isAdmin = admin,
    };

    private static HttpRequestMessage Post(object body, string? key = Key)
    {
        var m = new HttpRequestMessage(HttpMethod.Post, Url) { Content = JsonContent.Create(body) };
        if (key is not null) m.Headers.Add(ContentApi.KeyHeader, key);
        return m;
    }

    private async Task<JsonElement> Send(params object[] accounts)
    {
        var res = await Client().SendAsync(Post(new { accounts }));
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        return await res.Content.ReadFromJsonAsync<JsonElement>();
    }

    private object[] Batch() =>
    [
        A("kid1", "kids", "T1001"),
        A("teacher1", "kids", "T1002"),
        A("bujang", "kids", "T1005"),
        A("oldadmin", "kids", "T1002", admin: true),
        A("third", "elementary"),
        A("mom", "lobby", email: "family@old.example.com"),
        A("sibling", "lobby", email: "family@old.example.com", phone: null, bm: null, bd: null),
    ];

    private (string? Dept, string? Role) Where(string userName)
    {
        using var raw = InMemoryDb.Raw(_db);
        var u = raw.Users.Single(x => x.UserName == userName);
        var d = raw.DeptRoles.SingleOrDefault(x => x.UserId == u.Id);
        return (d is null ? null : raw.Tenants.Single(t => t.Id == d.TenantId).Slug, d?.RoleCode);
    }

    private bool IsAdmin(string userName)
    {
        using var raw = InMemoryDb.Raw(_db);
        var u = raw.Users.Single(x => x.UserName == userName);
        return (from ur in raw.UserRoles join r in raw.IdentityRoleRows on ur.RoleId equals r.Id where ur.UserId == u.Id && r.Name == IdentityRoles.Admin select ur).Any();
    }

    [Fact]
    public async Task R394_키와_계정과_빈_목록은_다른_입력_API_와_똑같이_막는다()
    {
        Assert.Equal(HttpStatusCode.NotFound, (await Client(key: null).SendAsync(Post(new { accounts = Batch() }))).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Client().SendAsync(Post(new { accounts = Batch() }, key: "틀린 키"))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Client().SendAsync(Post(new { accounts = Array.Empty<object>() }))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Client().SendAsync(Post(new { accounts = Enumerable.Range(0, 101).Select(i => A("u" + i, "lobby")).ToArray() }))).StatusCode);
        Assert.Equal(HttpStatusCode.ServiceUnavailable, (await Client(actor: false).SendAsync(Post(new { accounts = Batch() }))).StatusCode);
        using var raw = InMemoryDb.Raw(_db);
        Assert.Equal(2, raw.Users.Count());   // 플랫폼 관리자 · 유년부 관리자뿐(아무것도 넣지 않았다)
    }

    [Fact]
    public async Task R394_유년부_초등부_부서미정으로_나누고_예전_비밀번호_전화_생일을_옮긴다()
    {
        var r = await Send(Batch());
        Assert.Equal(7, r.GetProperty("created").GetInt32());
        Assert.Equal(4, r.GetProperty("kids").GetInt32());
        Assert.Equal(1, r.GetProperty("elementary").GetInt32());
        Assert.Equal(2, r.GetProperty("lobby").GetInt32());
        Assert.Equal(0, r.GetProperty("skipped").GetArrayLength());

        Assert.Equal(("jamsil-kids", "T1001"), Where("kid1"));
        Assert.Equal(("jamsil-kids", "T1002"), Where("teacher1"));
        Assert.Equal(("jamsil-kids", "T1005"), Where("bujang"));
        Assert.Equal(("jamsil-kids", UserRole.AdminCode), Where("oldadmin"));   // 예전 Admin → 어드민 역할(늘 부서 관리자)
        Assert.Equal(("jamsil-elementary", "T1001"), Where("third"));
        Assert.Equal(("lobby", "T1001"), Where("mom"));
        Assert.Equal(("lobby", "T1001"), Where("sibling"));   // 이메일이 같아도 아이디가 다르면 따로

        Assert.True(IsAdmin("oldadmin"));
        Assert.True(IsAdmin("bujang"));   // 부장은 부서 관리자 규칙(기본 켬)
        Assert.False(IsAdmin("teacher1"));
        Assert.False(IsAdmin("kid1"));

        using var raw = InMemoryDb.Raw(_db);
        var kid = raw.Users.Single(u => u.UserName == "kid1");
        Assert.Equal("old-kid1", kid.Id);
        // 임시(2차 이관 시험): 비밀번호는 모두 1234. 정식 이관(TempPassword = null)에서는 예전 해시 그대로
        Assert.Equal(PasswordVerificationResult.Success, Hasher.VerifyHashedPassword(kid, kid.PasswordHash!, YuyunbuImportService.TempPassword ?? "old-1234"));
        if (YuyunbuImportService.TempPassword is not null) Assert.NotEqual(_hash, kid.PasswordHash);
        else Assert.Equal(_hash, kid.PasswordHash);   // 정식 이관: 보낸 예전 해시 그대로(2026-12-20)
        Assert.Equal("010-1234-5678", kid.PhoneNumber);
        Assert.Equal("김이름kid1", kid.DisplayName);
        Assert.All(raw.UserSettings.Where(s => s.UserName != _op && s.UserName != "jamsil-kids-admin"), s => Assert.Equal(YuyunbuImportService.Source, s.ImportedFrom));
        var row = raw.People.Single(p => p.UserId == kid.Id);
        Assert.Equal((_kids.Id, "010-1234-5678", (byte?)3, (byte?)15), (row.TenantId, row.Phone1, row.BirthMonth, row.BirthDay));
        Assert.Equal(_elem.Id, raw.People.Single(p => p.UserId == "old-third").TenantId);
        Assert.False(raw.People.Any(p => p.UserId == "old-mom"));   // 부서 미정은 명부가 없다
        Assert.Equal(2, raw.Users.Count(u => u.NormalizedEmail == "FAMILY@OLD.EXAMPLE.COM"));
        Assert.False(raw.ClassMembers.Any());   // 반 배정은 옮기지 않는다
        Assert.Single(raw.AuditLogs.Where(a => a.Action == YuyunbuImportService.AuditAction));
    }

    [Fact]
    public async Task R394_이미_있는_계정은_아무것도_바꾸지_않는다()
    {
        await Send(Batch());
        var again = Batch().ToList();
        again[0] = A("kid1", "lobby", phone: "01099998888", bm: 7, bd: 7);
        again[3] = A("oldadmin", "kids", "T1002");
        var r = await Send([.. again]);
        Assert.Equal(0, r.GetProperty("created").GetInt32());
        Assert.Equal(0, r.GetProperty("updated").GetInt32());
        Assert.Equal(7, r.GetProperty("existing").GetInt32());
        Assert.Equal(0, r.GetProperty("skipped").GetArrayLength());
        using var raw = InMemoryDb.Raw(_db);
        Assert.Equal(9, raw.Users.Count());
        Assert.Equal("010-1234-5678", raw.Users.Single(u => u.UserName == "kid1").PhoneNumber);
        Assert.Equal(("jamsil-kids", "T1001"), Where("kid1"));
        Assert.True(IsAdmin("oldadmin"));
    }

    [Fact]
    public async Task R394_이미_있는_계정의_빈_전화번호는_채운다()
    {
        await Send(A("kid1", "kids", "T1001", phone: null));
        var r = await Send(A("kid1", "lobby", phone: "01099998888", bm: 7, bd: 7));
        Assert.Equal(1, r.GetProperty("updated").GetInt32());
        Assert.Equal(0, r.GetProperty("existing").GetInt32());
        using var raw = InMemoryDb.Raw(_db);
        var kid = raw.Users.Single(u => u.UserName == "kid1");
        Assert.Equal("010-9999-8888", kid.PhoneNumber);
        var row = raw.People.Single(p => p.UserId == kid.Id);
        Assert.Equal(("010-9999-8888", (byte?)3), (row.Phone1, row.BirthMonth));
        Assert.Equal(("jamsil-kids", "T1001"), Where("kid1"));
    }

    [Fact]
    public async Task R394_직접_가입한_계정은_빈_전화만_채우고_이관_표시도_소속도_그대로다()
    {
        var me = InMemoryDb.SeedAccount(_db, "self@example.com", "직접가입");
        var r = await Send(A(me.UserName!, "kids", "T1005", admin: true));
        Assert.Equal(1, r.GetProperty("updated").GetInt32());
        using var raw = InMemoryDb.Raw(_db);
        var u = raw.Users.Single(x => x.Id == me.Id);
        Assert.Equal(("010-1234-5678", me.PasswordHash), (u.PhoneNumber, u.PasswordHash));
        Assert.Null(raw.UserSettings.SingleOrDefault(s => s.UserName == me.UserName)?.ImportedFrom);
        Assert.False(raw.DeptRoles.Any(d => d.UserId == me.Id));
        Assert.False(IsAdmin(me.UserName!));
    }

    [Fact]
    public async Task R394_처음부터_있던_관리자와_같은_아이디는_바꾸지_않고_틀린_값은_그_사람만_건너뛴다()
    {
        string before;
        using (var raw = InMemoryDb.Raw(_db)) before = raw.Users.Single(u => u.UserName == "jamsil-kids-admin").PasswordHash!;
        var r = await Send(A("jamsil-kids-admin", "lobby"), new { userName = "nohash", dept = "kids", roleCode = "T1001" },
            A("badrole", "kids", "T9999"), A("ok", "kids", "T1001"));
        var skipped = r.GetProperty("skipped").EnumerateArray().Select(s => s.GetProperty("userName").GetString()).ToList();
        Assert.Equal(["jamsil-kids-admin", "nohash", "badrole"], skipped);
        Assert.Equal(1, r.GetProperty("created").GetInt32());
        using var raw2 = InMemoryDb.Raw(_db);
        Assert.Equal(before, raw2.Users.Single(u => u.UserName == "jamsil-kids-admin").PasswordHash);
        Assert.Null(raw2.UserSettings.SingleOrDefault(s => s.UserName == "jamsil-kids-admin")?.ImportedFrom);
        Assert.Null(raw2.Users.Single(u => u.UserName == "jamsil-kids-admin").PhoneNumber);
        Assert.Equal(("jamsil-kids", "T1002"), Where("jamsil-kids-admin"));
    }

    [Fact]
    public async Task R394_완전_초기화는_옮겨_온_계정을_관리자여도_지우고_처음부터_있던_관리자만_남긴다()
    {
        await Send(Batch());
        var reset = new ResetService(new InMemorySystemDb(_db), _time, TestEnv.Dev);

        // 기본 체크(회원 · 옮겨 온 계정 꺼짐): 옮겨 온 계정은 남는다
        await reset.ResetAsync(_op, ResetService.AllKeys.Where(k => !ResetService.OffByDefault(k)));
        using (var raw = InMemoryDb.Raw(_db)) Assert.Equal(9, raw.Users.Count());

        // "유년부에서 옮겨 온 계정": 관리자(oldadmin · bujang)까지 모두
        await reset.ResetAsync(_op, ["imported"]);
        using (var raw = InMemoryDb.Raw(_db))
        {
            Assert.Equal(["jamsil-kids-admin", "superadmin"], raw.Users.Select(u => u.UserName!).OrderBy(n => n).ToList());
            Assert.False(raw.UserSettings.Any(s => s.ImportedFrom != null));
            Assert.False(raw.People.Any(p => p.UserId != null && p.UserId.StartsWith("old-")));
            Assert.False(raw.DeptRoles.Any(d => d.UserId != null && d.UserId.StartsWith("old-")));
            Assert.False(raw.UserRoles.Any(r => r.UserId.StartsWith("old-")));
            Assert.False(raw.MemberTags.Any(t => t.UserId.StartsWith("old-")));
        }

        // 다시 이관하면 처음과 같다
        var r = await Send(Batch());
        Assert.Equal(7, r.GetProperty("created").GetInt32());
        Assert.True(IsAdmin("oldadmin"));

        // "직접 가입한 회원 계정"도 옮겨 온 계정까지 지운다
        await reset.ResetAsync(_op, ["members"]);
        using (var raw = InMemoryDb.Raw(_db))
            Assert.Equal(["jamsil-kids-admin", "superadmin"], raw.Users.Select(u => u.UserName!).OrderBy(n => n).ToList());
    }
}
