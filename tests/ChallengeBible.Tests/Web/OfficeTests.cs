using System.Net;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>행정업무 메인(2026-11-25 사용자 시안): 교사 · 관리자만 열고, 이 사람이 볼 수 있는 일만 번호 순서로 보인다. 학생 · 학부모는 열지 못한다.</summary>
public partial class OfficeTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();

    public OfficeTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.RemoveAll<TimeProvider>();
            s.AddSingleton<TimeProvider>(FixedTime.SeoulMorning());   // 2027-01-05 화요일
        }));
        var kids = InMemoryDb.SeedTenant(_db, "kids", "KIDS01");
        foreach (var (login, name, role) in new[] { ("admin", "이관리", Roles.TenantAdmin), ("teacher", "박선생", Roles.Teacher), ("kid", "김하늘", Roles.Participant) })
        {
            var u = InMemoryDb.SeedAccount(_db, login + "@example.com", name);
            InMemoryDb.SeedMembership(_db, kids.Id, u.UserName!, MembershipStatus.Approved, role);
        }
        using var raw = InMemoryDb.Raw(_db);
        foreach (var u in raw.Users) u.PasswordHash = new PasswordHasher<AppUser>().HashPassword(u, "1234");
        raw.SaveChanges();
    }

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private async Task<HttpClient> Login(string login)
    {
        var c = _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        await c.PostAsync("/account/login", new FormUrlEncodedContent(new Dictionary<string, string>
        { ["__RequestVerificationToken"] = TokenRx().Match(await c.GetStringAsync("/account/login")).Groups[1].Value, ["Email"] = login + "@example.com", ["Password"] = "1234" }));
        return c;
    }

    [GeneratedRegex("<nav class=\"of-list.*?</nav>", RegexOptions.Singleline)]
    private static partial Regex MenuRx();

    /// <summary>화면 확인용: CB_SCREENS_DIR 이 있을 때만 HTML 로 저장한다.</summary>
    private static async Task Dump(string html, string name)
    {
        if (Environment.GetEnvironmentVariable("CB_SCREENS_DIR") is not null) await ScreenDump.Write(html, name);
    }

    [Theory]   // R-409(ADR 0174): 교사전용에서 들어가는 화면은 머리줄에 「부서홈」과 원래 버튼이 같이 있다(주보는 원래 왼쪽에 「부서홈」)
    [InlineData("admin", "todo,birthdays,admin/gifts,attendance,classbook,people,admin/members")]
    [InlineData("teacher", "todo,birthdays,attendance,classbook,people,admin/members")]
    public async Task 교사전용_화면은_모두_부서홈_버튼이_있다(string login, string pages)
    {
        var c = await Login(login);
        foreach (var p in pages.Split(','))
        {
            var html = await c.GetStringAsync("/kids/" + p);
            Assert.Single(Regex.Matches(html, "<a class=\"(hb hb-dept|tn-home tn-dept)\" href=\"/kids/welcome\">부서홈</a>"));
            Assert.Matches("<a class=\"(hb|tn-home)\" href=\"(/|/kids/admin)\">", html);   // 원래 버튼(홈으로 · 관리홈)은 그대로
            if (p != "admin/members") Assert.Contains("href=\"/kids/welcome\"", html[html.IndexOf("id=\"pnav\"", StringComparison.Ordinal)..]);   // ☰ 메뉴에도
            await Dump(html, $"부서홈-{login}-{p.Replace('/', '-')}");
        }
        Assert.Contains("/kids/welcome", await c.GetStringAsync("/kids/bulletin"));
    }

    [Fact]
    public async Task 학생이_여는_생일자_보기에는_부서홈_버튼이_없다()
    {
        var r = await (await Login("kid")).GetAsync("/kids/birthdays");
        var html = await r.Content.ReadAsStringAsync();
        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        Assert.DoesNotContain("hb-dept", html);                       // R-409: 교사 · 관리자에게만
        Assert.Contains("<a class=\"hb\" href=\"/\">", html);
    }

    [Fact]
    public async Task 선물_설정과_출석_하위_화면에는_부서홈_버튼을_더하지_않는다()
    {
        var c = await Login("admin");
        Assert.DoesNotContain("hb-dept", await c.GetStringAsync("/kids/admin/gifts/common"));
        Assert.DoesNotContain("hb-dept", await c.GetStringAsync("/kids/attendance/newcomers"));
    }

    [Fact]
    public async Task 학생은_행정업무를_못_연다()
    {
        var c = await Login("kid");
        var r = await c.GetAsync("/kids/office");
        Assert.Equal(HttpStatusCode.Forbidden, r.StatusCode);                       // 「권한이 없어요」(2026-11-26 사용자 — 찾을 수 없음 아님)
        Assert.Contains("권한이 없어요", await r.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task 관리자는_여덟_가지가_번호_순서로_보이고_도전_성경말씀_링크가_있다()
    {
        var html = await (await Login("admin")).GetStringAsync("/kids/office");
        Assert.Contains("<h1>교사전용</h1>", html);
        foreach (var (no, label) in new[] { ("01", "오늘 할 일"), ("02", "생일자 보기"), ("03", "선물 처리(구매)"), ("04", "출석 관리"), ("05", "주보 관리"), ("06", "교적부"), ("07", "인명 검색"), ("08", "명부 관리") })   // 용어 2026-12-02: 생일자 보기 · 선물 처리(구매)
            Assert.Contains($"<span class=\"of-no\">{no}</span><b class=\"of-name\">{label}</b>", html);
        Assert.Contains("href=\"/kids/admin/gifts\"", html);
        Assert.Contains("href=\"/kids/bulletin\"", html);
        Assert.Contains("href=\"/kids/todo\"", html);
        Assert.Contains("href=\"/kids/admin/members\"", html);
        Assert.Contains("class=\"of-brand\" href=\"/kids\"", html);   // 맨 아래 「도전!!! 성경말씀」(부서 홈)
        Assert.Contains("<a class=\"of-back\" href=\"/kids/welcome\">", html);   // 맨 위 「메인화면」
        Assert.Contains("1월 5일", html);
        // R-408(ADR 0173): 직사각형 칸 8개 · 칸 안에 그림 없음
        Assert.Contains("class=\"of-list n8\"", html);
        Assert.Equal(8, Regex.Matches(html, "class=\"of-tile\"").Count);
        Assert.DoesNotContain("<svg", MenuRx().Match(html).Value);
        await Dump(html, "교사전용-관리자");
    }

    [Fact]
    public async Task 교사도_열고_볼_수_있는_일만_번호가_이어진다()
    {
        var html = await (await Login("teacher")).GetStringAsync("/kids/office");
        Assert.Contains("<h1>교사전용</h1>", html);
        Assert.Contains("<span class=\"of-no\">01</span>", html);
        Assert.DoesNotContain("<span class=\"of-no\">08</span>", html);   // 번호는 보이는 일만 센다(최대 일곱)
        Assert.Contains("href=\"/kids/birthdays\"", html);
        Assert.Contains($"class=\"of-list n{Regex.Matches(html, "class=\"of-tile\"").Count}\"", html);   // R-408: 개수에 맞춰 칸을 놓는다
        await Dump(html, "교사전용-교사");
    }
}
