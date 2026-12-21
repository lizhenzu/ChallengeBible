using System.Net;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ChallengeBible.Tests.Web;

/// <summary>참여 신청 v2: 목록에서 부서 고르기(0059). 목록은 플랫폼이 켠 운영 중 부서만, 숨긴 부서는 코드가 있어야 신청된다.</summary>
public partial class JoinListTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();
    private readonly Tenant _kids, _elem, _hidden, _stopped;

    public JoinListTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
        }));
        _kids = InMemoryDb.SeedTenant(_db, "jamsil-kids", "JSKIDS");
        _elem = InMemoryDb.SeedTenant(_db, "jamsil-elem", "JSELEM");
        _hidden = InMemoryDb.SeedTenant(_db, "hanbit-mid", "HBMID1");
        _stopped = InMemoryDb.SeedTenant(_db, "old-dept", "OLDDPT", TenantStatus.Suspended);
        using var raw = InMemoryDb.Raw(_db);
        foreach (var t in raw.Tenants.Where(t => t.Id != _hidden.Id)) t.JoinListed = true;
        raw.SaveChanges();
    }

    /// <summary>요청마다 하나: 서비스가 정하는 영역을 DB 연결도 같이 쓴다.</summary>
    private JoinService Service()
    {
        var scope = new RequestScope();
        return new(new InMemoryDb(_db, scope), new InMemorySystemDb(_db), scope, TimeProvider.System);
    }

    [Fact]
    public async Task 목록은_보이기를_켠_운영_중_부서만()
    {
        var listed = await Service().ListedAsync();
        Assert.Equal(new[] { _elem.Id, _kids.Id }.Order(), listed.Select(t => t.TenantId).Order());
    }

    /// <summary>2026-11-17 사용자: 나이순(영아부 → … → 고등부) · 세 프로그램(필사 포함)이 카드에 보인다.</summary>
    [Fact]
    public async Task 목록은_나이순이고_필사도_보인다()
    {
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.Tenants.Single(t => t.Id == _kids.Id).Name = "잠실새내교회 고등부";
            raw.Tenants.Single(t => t.Id == _elem.Id).Name = "잠실새내교회 영아부";
            raw.SaveChanges();
        }
        var listed = await Service().ListedAsync();
        Assert.Equal(new[] { _elem.Id, _kids.Id }, listed.Select(t => t.TenantId));   // 영아부가 고등부보다 먼저
        Assert.All(listed, t => Assert.True(t.CopyEnabled));
    }

    [Fact]
    public async Task 숨긴_부서는_Id_만으로는_신청할_수_없고_코드가_맞으면_된다()
    {
        var a = InMemoryDb.SeedAccount(_db, "cheolsu@example.com", "김철수");
        var b = InMemoryDb.SeedAccount(_db, "minjun@example.com", "최민준");
        Assert.Equal(JoinError.NotFound, (await Service().ApplyAsync(a.UserName!, _hidden.Id, null, SignupRoleKind.Student)).Error);
        Assert.Equal(JoinError.NotFound, (await Service().ApplyAsync(a.UserName!, _hidden.Id, "JSKIDS", SignupRoleKind.Student)).Error);   // 다른 부서 코드
        Assert.Equal(JoinError.NotFound, (await Service().ApplyAsync(a.UserName!, _stopped.Id, "OLDDPT", SignupRoleKind.Student)).Error);  // 정지된 부서
        Assert.Equal(JoinError.None, (await Service().ApplyAsync(a.UserName!, _hidden.Id, "hbmid1", SignupRoleKind.Student)).Error);
        Assert.Equal(JoinError.None, (await Service().ApplyAsync(b.UserName!, _kids.Id, null, SignupRoleKind.Parent)).Error);              // 목록 부서는 Id 로
        Assert.Equal(JoinError.AlreadyMember, (await Service().ApplyAsync(b.UserName!, _kids.Id, null, SignupRoleKind.Student)).Error);
        Assert.Equal(JoinError.BadRole, (await Service().ApplyAsync(b.UserName!, _elem.Id, null, "X")).Error);
    }

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private async Task<HttpClient> SignedUp(string name, string email)
    {
        var c = _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        var token = TokenRx().Match(await c.GetStringAsync("/account/signup")).Groups[1].Value;
        await c.PostAsync("/account/signup", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = token, ["DisplayName"] = name, ["Email"] = email, ["Password"] = "1234", ["PasswordConfirm"] = "1234",
        }));
        return c;
    }

    private static async Task<HttpResponseMessage> Next(HttpClient c, int tenantId, string role, string? code = null)
    {
        var html = await c.GetStringAsync("/account/onboard" + (code is null ? "" : "?code=" + code));
        var form = new List<KeyValuePair<string, string>> { new("__RequestVerificationToken", TokenRx().Match(html).Groups[1].Value), new("TenantId", tenantId.ToString()), new("RoleKind", role) };
        if (code is not null) form.Add(new("Code", code));
        return await c.PostAsync("/account/onboard?handler=Next", new FormUrlEncodedContent(form));
    }

    /// <summary>2026-12-18 사용자 「최신 하나의 화면으로 통일」: 부서 고르기는 `/account/onboard`(S3) 하나. 예전 `/join` · 초대 주소는 그 화면으로 간다.</summary>
    [Fact]
    public async Task 화면에서_목록으로_골라_바로_들어간다_예전_주소는_새_화면으로()
    {
        var c = await SignedUp("김철수", "cheolsu@example.com");

        var html = await c.GetStringAsync("/account/onboard");
        Assert.Contains($"name=\"TenantId\" value=\"{_kids.Id}\"", html);
        Assert.DoesNotContain($"name=\"TenantId\" value=\"{_hidden.Id}\"", html);     // 숨긴 부서는 목록에 없다
        Assert.DoesNotContain("OLDDPT", html);
        Assert.Contains("부서와 역할을<br>선택해 주세요", html);

        // 부서 주소(코드)로 들어오면 숨긴 부서도 골라진 채로 보인다
        Assert.Contains($"value=\"{_hidden.Id}\" checked=\"checked\"", await c.GetStringAsync("/account/onboard?code=HBMID1"));
        // 예전 주소는 새 화면으로(코드는 그대로)
        var old = await c.GetAsync("/join?code=HBMID1");
        Assert.Equal(HttpStatusCode.Redirect, old.StatusCode);
        Assert.Equal("/account/onboard?code=HBMID1", old.Headers.Location!.OriginalString);
        Assert.Equal("/account/onboard", (await c.GetAsync("/join")).Headers.Location!.OriginalString);

        // 숨긴 부서는 코드 없이 Id 만으로는 못 들어간다
        Assert.Contains("부서를 다시 골라 주세요", await (await Next(c, _hidden.Id, SignupRoleKind.Student)).Content.ReadAsStringAsync());

        var r = await Next(c, _kids.Id, SignupRoleKind.Parent);
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        Assert.Equal("/account/done", r.Headers.Location!.OriginalString);   // R-340 승인 없이 바로 그 부서로(완료 화면 다음 그 부서 홈)
        using var raw = InMemoryDb.Raw(_db);
        var m = raw.SignupApplications.Single(x => x.TenantId == _kids.Id && x.Status == SignupStatus.Approved);
        Assert.Equal(SignupRoleKind.Parent, m.RoleKind);
    }

    [Fact]
    public async Task 초대_코드_찾기는_1분_10회까지()
    {
        var c = await SignedUp("최찾기", "find@example.com");
        for (var i = 0; i < ChallengeBible.Web.Services.LookupLimiter.PerMinute; i++) await c.GetStringAsync("/account/onboard?code=ZZZZZ" + i);
        var html = await c.GetStringAsync("/account/onboard?code=HBMID1");
        Assert.Contains("너무 여러 번 찾았어요", html);
        Assert.DoesNotContain($"name=\"TenantId\" value=\"{_hidden.Id}\"", html);   // 넘으면 맞는 코드여도 숨긴 부서가 안 보인다
    }

    [Fact]
    public async Task 초대_주소로_온_숨긴_부서는_코드와_함께_들어간다()
    {
        var c = await SignedUp("박영희", "yh@example.com");
        var r = await Next(c, _hidden.Id, SignupRoleKind.Student, "HBMID1");
        Assert.Equal("/account/done", r.Headers.Location!.OriginalString);
        using var raw = InMemoryDb.Raw(_db);
        var u = raw.Users.Single(x => x.Email == "yh@example.com");
        Assert.Contains(raw.DeptRoles, d => d.UserId == u.Id && d.TenantId == _hidden.Id);
    }

    /// <summary>2026-11-18 사용자: 이미 정식 부서 소속(한 사람 한 부서, ADR 0090)이면 부서 고르기를 어떻게 열어도 그 부서 홈으로 · "다른 부서 참여 신청" 링크도 없다.</summary>
    [Fact]
    public async Task 이미_다른_부서_소속이면_부서_고르기는_그_부서_홈으로_보내고_신청_링크도_없다()
    {
        var c = await SignedUp("김경결", "gk@example.com");
        var before = await c.GetStringAsync("/account/onboard");                          // 소속 전에는 부서 고르기
        string userName;
        using (var raw = InMemoryDb.Raw(_db)) userName = raw.Users.Single(u => u.Email == "gk@example.com").UserName!;
        InMemoryDb.SeedMembership(_db, _elem.Id, userName, MembershipStatus.Approved, Roles.Participant);

        var go = await c.GetAsync("/account/onboard");
        Assert.Equal(HttpStatusCode.Redirect, go.StatusCode);
        Assert.Equal($"/{_elem.Slug}", go.Headers.Location!.OriginalString);
        Assert.DoesNotContain("다른 부서 참여 신청", await c.GetStringAsync("/account"));
        // 그래도 (예전 화면에서) 다른 부서로 보내면 소속은 그대로, 내 부서 홈으로
        var r = await c.PostAsync("/account/onboard?handler=Next", new FormUrlEncodedContent(new[]
        {
            new KeyValuePair<string, string>("__RequestVerificationToken", TokenRx().Match(before).Groups[1].Value),
            new("TenantId", _kids.Id.ToString()), new("RoleKind", SignupRoleKind.Student),
        }));
        Assert.Equal($"/{_elem.Slug}", r.Headers.Location!.OriginalString);
        using var raw2 = InMemoryDb.Raw(_db);
        Assert.DoesNotContain(raw2.DeptRoles, d => d.TenantId == _kids.Id && raw2.Users.Any(u => u.Id == d.UserId && u.UserName == userName));
    }

    /// <summary>2026-11-20 사용자: 참여는 승인 없이 바로라 소속 관리는 명부 탭이 먼저 열리고, 기다리는 신청이 없으면 "참여 신청" 탭은 숨긴다.</summary>
    [Fact]
    public async Task 소속_관리는_탭_없이_명부가_열리고_찾기는_자동()
    {
        var admin = InMemoryDb.SeedAccount(_db, "kidsadmin@example.com", "관리자");
        InMemoryDb.SeedMembership(_db, _kids.Id, admin.UserName!, MembershipStatus.Approved, Roles.Teacher, Roles.TenantAdmin);
        using (var raw = InMemoryDb.Raw(_db)) { raw.Users.Single(u => u.Id == admin.Id).PasswordHash = new Microsoft.AspNetCore.Identity.PasswordHasher<AppUser>().HashPassword(admin, "1234"); raw.SaveChanges(); }
        var c = _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        var tok = TokenRx().Match(await c.GetStringAsync("/account/login")).Groups[1].Value;
        await c.PostAsync("/account/login", new FormUrlEncodedContent(new Dictionary<string, string> { ["__RequestVerificationToken"] = tok, ["Email"] = "kidsadmin@example.com", ["Password"] = "1234" }));
        await c.GetAsync("/" + _kids.Slug);
        var html = await c.GetStringAsync($"/{_kids.Slug}/admin/members");
        Assert.Contains("class=\"pc-total\">명부 ", html);   // 탭 없이 제목 옆에 명부 수
        Assert.DoesNotContain("class=\"seg\"", html);
        Assert.DoesNotContain(">참여 신청 <", html);
        Assert.Contains("data-auto-find", html);   // [찾기] 없이 자동 찾기
        Assert.DoesNotContain(">찾기</button>", html);
    }
}
