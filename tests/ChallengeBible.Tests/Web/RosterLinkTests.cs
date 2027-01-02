using System.Net;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>
/// R-341 가입 · 명부 연결(ADR 0119 → ADR 0149 고침, 확정 시안 signup-flow S2 ~ S6): 전화 · 생일은 선택. 가입하면 S3 부서 · 역할 →
/// 같은 이름(계정 없는 줄)이 있으면 S4 에서 "부서 · 생일"로 보이고, 고르고 「연결하기」만 누르면 확인 없이 그 줄과 잇는다. 없으면 S6.
/// </summary>
public partial class RosterLinkTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();
    private readonly Tenant _kids, _high, _adult;

    public RosterLinkTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.RemoveAll<TimeProvider>();
            s.AddSingleton<TimeProvider>(FixedTime.SeoulMorning());
        }));
        _kids = InMemoryDb.SeedTenant(_db, "kids", "KIDS01");
        _high = InMemoryDb.SeedTenant(_db, "high", "HIGH01");
        _adult = InMemoryDb.SeedTenant(_db, "adult", "ADUL01");
        var adm = InMemoryDb.SeedAccount(_db, "kadmin@example.com", "유년관리");
        InMemoryDb.SeedMembership(_db, _kids.Id, adm.UserName!, MembershipStatus.Approved, Roles.Teacher);
        InMemoryDb.AddRole(_db, adm.Id, IdentityRoles.Admin);
        InMemoryDb.MakeAlwaysAdmin(_db, adm.Id);   // 부서 알림은 늘 관리자만(ADR 0197)
        var sa = InMemoryDb.SeedAccount(_db, "superadmin@example.com", "운영자");
        InMemoryDb.AddRole(_db, sa.Id, IdentityRoles.SuperAdmin);
        using var raw = InMemoryDb.Raw(_db);
        raw.Users.Single(u => u.Id == sa.Id).UserName = "superadmin";
        raw.Tenants.Single(t => t.Id == _kids.Id).Name = "잠실새내교회 유년부";
        raw.Tenants.Single(t => t.Id == _high.Id).Name = "잠실새내교회 고등부";
        raw.Tenants.Single(t => t.Id == _adult.Id).Name = "잠실새내교회 장년부";
        foreach (var t in raw.Tenants) t.JoinListed = true;
        raw.People.Add(new Person { TenantId = _kids.Id, Name = "홍길동", RoleCode = "T1003", Phone1 = "010-5555-1234", BirthMonth = 3, BirthDay = 15, CreatedUtc = DateTime.UtcNow });
        raw.People.Add(new Person { TenantId = _high.Id, Name = "홍길동", RoleCode = "T1001", BirthMonth = 4, BirthDay = 22, CreatedUtc = DateTime.UtcNow });
        raw.People.Add(new Person { TenantId = _adult.Id, Name = "홍길동", RoleCode = "T1001", CreatedUtc = DateTime.UtcNow });   // 확인 정보 없음
        raw.SaveChanges();
    }

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private async Task<(HttpClient C, HttpResponseMessage R)> SignUp(string name, string email, string? phone = null, int m = 0, int d = 0)
    {
        var c = _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        var tok = TokenRx().Match(await c.GetStringAsync("/account/signup")).Groups[1].Value;
        var r = await c.PostAsync("/account/signup", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = tok, ["DisplayName"] = name, ["Email"] = email, ["Password"] = "1234", ["PasswordConfirm"] = "1234",
            ["Phone"] = phone ?? "", ["BMonth"] = m.ToString(), ["BDay"] = d.ToString(),
        }));
        return (c, r);
    }

    private static async Task<HttpResponseMessage> Post(HttpClient c, string page, string action, Dictionary<string, string> form)
    {
        form["__RequestVerificationToken"] = TokenRx().Match(await c.GetStringAsync(page)).Groups[1].Value;
        return await c.PostAsync(action, new FormUrlEncodedContent(form));
    }

    private int Pid(Tenant t) { using var raw = InMemoryDb.Raw(_db); return raw.People.Where(p => p.TenantId == t.Id && p.Name == "홍길동").Min(p => p.Id); }

    [Fact]
    public async Task R341_전화_생일은_선택이고_넣으면_계정에_남고_틀린_값은_칸별로_알린다()
    {
        var (_, ok) = await SignUp("김새싹", "sprout@example.com");
        Assert.Equal(HttpStatusCode.Redirect, ok.StatusCode);   // 안 넣어도 가입
        var (_, bad) = await SignUp("김새싹", "sprout2@example.com", "12", 2, 31);
        var html = WebUtility.HtmlDecode(await bad.Content.ReadAsStringAsync());
        Assert.Contains("전화번호를 확인해 주세요", html);
        Assert.Contains("생일은 월과 일을 함께", html);
        Assert.Contains("선택 항목", html);

        await SignUp("이열매", "fruit@example.com", "01098765432", 7, 9);
        using var raw = InMemoryDb.Raw(_db);
        var u = raw.Users.Single(x => x.Email == "fruit@example.com");
        Assert.Equal("010-9876-5432", u.PhoneNumber);
        var s = raw.UserSettings.Single(x => x.UserName == u.UserName);
        Assert.Equal(((byte?)7, (byte?)9), (s.BirthMonth, s.BirthDay));
    }

    [Fact]
    public async Task R341_가입하면_S3로_가고_나중에를_누르면_같은_이름_후보를_부서와_생일로_보인다()
    {
        var (c, r) = await SignUp("홍길동", "gildong@example.com");
        Assert.Equal("/account/onboard", r.Headers.Location!.OriginalString);
        var s3 = WebUtility.HtmlDecode(await c.GetStringAsync("/account/onboard"));
        Assert.Contains("부서와 역할을", s3);
        foreach (var role in new[] { "학생", "교사", "학부모", "기타" }) Assert.Contains($"<span>{role}</span>", s3);
        Assert.Contains("<span>유년부</span>", s3);   // 실제 부서(DB)
        var later = await Post(c, "/account/onboard", "/account/onboard?handler=Later", new());
        Assert.Equal("/account/match", later.Headers.Location!.OriginalString);

        var html = WebUtility.HtmlDecode(await c.GetStringAsync("/account/match"));
        Assert.Contains("홍길동이라는 이름이 세 분 있어요", html);
        Assert.Contains("유년부 · 3월 15일", html);
        Assert.Contains("고등부 · 4월 22일", html);
        Assert.Contains("<small>장년부</small>", html);   // 생일 없는 줄도 고를 수 있다
        Assert.DoesNotContain("5555", html);   // 전화는 보이지 않는다
        Assert.Contains("연결하기", html);
        Assert.Contains("그냥 가입하고 마치기", html);
        Assert.Equal("/account/match", (await c.GetAsync("/account/link")).Headers.Location!.OriginalString);   // 예전 주소

        var (o, _) = await SignUp("김다른", "other@example.com");
        Assert.Equal("/account/done", (await Post(o, "/account/onboard", "/account/onboard?handler=Later", new())).Headers.Location!.OriginalString);   // 같은 이름 없으면 S6
        Assert.Contains("준비 끝났어요", await o.GetStringAsync("/account/done"));
    }

    [Fact]
    public async Task R341_같은_이름_찾기는_띄어쓰기를_무시한다()
    {
        using (var raw = InMemoryDb.Raw(_db)) { raw.People.Add(new Person { TenantId = _kids.Id, Name = "박 하늘", RoleCode = "T1001", CreatedUtc = DateTime.UtcNow }); raw.SaveChanges(); }
        var (c, _) = await SignUp("박하늘", "sky@example.com");
        var html = WebUtility.HtmlDecode(await c.GetStringAsync("/account/match"));
        Assert.Contains("박하늘이라는 이름이 한 분 있어요", html);
        int pid; using (var raw = InMemoryDb.Raw(_db)) pid = raw.People.Single(p => p.Name == "박 하늘").Id;
        Assert.Equal("/account/done", (await Post(c, "/account/match", "/account/match?handler=Link", new() { ["PersonId"] = pid.ToString() })).Headers.Location!.OriginalString);
        using var after = InMemoryDb.Raw(_db);
        Assert.Equal(after.Users.Single(u => u.Email == "sky@example.com").Id, after.People.Single(p => p.Id == pid).UserId);
    }

    [Fact]
    public async Task R341_연결하기를_누르면_확인_없이_그_줄과_잇고_명부_역할로_들어가며_관리자에게_쪽지()
    {
        var (c, _) = await SignUp("홍길동", "gildong@example.com");
        var r = await Post(c, "/account/match", "/account/match?handler=Link", new() { ["PersonId"] = Pid(_kids).ToString() });
        Assert.Equal("/account/done", r.Headers.Location!.OriginalString);

        using var raw = InMemoryDb.Raw(_db);
        var me = raw.Users.Single(u => u.Email == "gildong@example.com");
        Assert.Equal(me.Id, raw.People.Single(p => p.Id == Pid(_kids)).UserId);
        Assert.Equal((_kids.Id, "T1003"), raw.DeptRoles.Where(d => d.UserId == me.Id).Select(d => new { d.TenantId, d.RoleCode }).AsEnumerable().Select(d => (d.TenantId, d.RoleCode!)).Single());
        Assert.Single(raw.People.Where(p => p.UserId == me.Id));   // 새 줄을 만들지 않았다
        var to = raw.Messages.Where(m => m.Kind == MessageKinds.System && m.Body.Contains("명부의 같은 이름 줄과 이어졌어요")).Select(m => m.RecipientUserName).ToList();
        Assert.Contains("superadmin", to);
        Assert.Contains(raw.Users.Single(u => u.Email == "kadmin@example.com").UserName, to);
    }

    [Fact]
    public async Task R341_S3에서_고른_부서는_후보를_건너뛰면_그_부서로_들어가고_후보가_없으면_바로_들어간다()
    {
        var (c, _) = await SignUp("홍길동", "gildong@example.com");
        Assert.Equal(HttpStatusCode.OK, (await Post(c, "/account/onboard", "/account/onboard?handler=Next", new() { ["TenantId"] = _high.Id.ToString() })).StatusCode);   // 역할을 안 고르면 그대로
        var next = await Post(c, "/account/onboard", "/account/onboard?handler=Next", new() { ["TenantId"] = _high.Id.ToString(), ["RoleKind"] = SignupRoleKind.Teacher });
        Assert.Equal($"/account/match?t={_high.Id}&r={SignupRoleKind.Teacher}", next.Headers.Location!.OriginalString);
        var skip = await Post(c, next.Headers.Location!.OriginalString, next.Headers.Location!.OriginalString + "&handler=Skip", new() { ["t"] = _high.Id.ToString(), ["r"] = SignupRoleKind.Teacher });
        Assert.Equal("/account/done", skip.Headers.Location!.OriginalString);

        var (o, _) = await SignUp("김다른", "other@example.com");
        var direct = await Post(o, "/account/onboard", "/account/onboard?handler=Next", new() { ["TenantId"] = _kids.Id.ToString(), ["RoleKind"] = SignupRoleKind.Student });
        Assert.Equal("/account/done", direct.Headers.Location!.OriginalString);

        using var raw = InMemoryDb.Raw(_db);
        var me = raw.Users.Single(u => u.Email == "gildong@example.com");
        Assert.Equal((_high.Id, UserRole.TeacherCode), raw.DeptRoles.Where(d => d.UserId == me.Id).AsEnumerable().Select(d => (d.TenantId, d.RoleCode!)).Single());
        Assert.Null(raw.People.Single(p => p.Id == Pid(_high)).UserId);   // 명부 줄과는 잇지 않았다
        var other = raw.Users.Single(u => u.Email == "other@example.com");
        Assert.Equal(_kids.Id, raw.DeptRoles.Single(d => d.UserId == other.Id).TenantId);
    }

    [Fact]
    public async Task R341_다른_사람이면_보통처럼_참여하고_가입_때_넣은_전화_생일이_새_명부_줄에()
    {
        var (c, _) = await SignUp("홍길동", "gd2@example.com", "010-2222-3333", 12, 25);
        using (var raw = InMemoryDb.Raw(_db)) { foreach (var t in raw.Tenants) t.JoinListed = true; raw.SaveChanges(); }
        var tok = TokenRx().Match(await c.GetStringAsync("/account/onboard")).Groups[1].Value;
        var r = await c.PostAsync("/account/onboard?handler=Next", new FormUrlEncodedContent(new Dictionary<string, string>
        { ["__RequestVerificationToken"] = tok, ["TenantId"] = _kids.Id.ToString(), ["RoleKind"] = SignupRoleKind.Student }));
        if (r.Headers.Location?.OriginalString.StartsWith("/account/match") == true)   // 같은 이름 후보가 있으면 S4 — 「이 사람이 아니에요」
        {
            var url = r.Headers.Location.OriginalString;
            var t2 = TokenRx().Match(await c.GetStringAsync(url)).Groups[1].Value;
            await c.PostAsync(url + "&handler=Skip", new FormUrlEncodedContent(new Dictionary<string, string> { ["__RequestVerificationToken"] = t2 }));
        }
        using var after = InMemoryDb.Raw(_db);
        var me = after.Users.Single(u => u.Email == "gd2@example.com");
        var mine = after.People.Single(p => p.UserId == me.Id);
        Assert.NotEqual(Pid(_kids), mine.Id);   // 명부 줄과 잇지 않고 새 줄
        Assert.Equal(("010-2222-3333", (byte?)12, (byte?)25), (mine.Phone1, mine.BirthMonth, mine.BirthDay));
    }
}
