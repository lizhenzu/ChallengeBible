using System.Net;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>R-420 앨범·동영상(ADR 0185): 두 버튼 화면, 동영상은 우리 부서 사람만 보고 교사와 관리자가 넣는다. 교사는 자기 것만 고친다.</summary>
public partial class AlbumVideoTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();
    private readonly Tenant _kids, _infant;

    public AlbumVideoTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.RemoveAll<TimeProvider>();
            s.AddSingleton<TimeProvider>(FixedTime.SeoulMorning());
        }));
        _kids = InMemoryDb.SeedTenant(_db, "jamsil-kids", "JSKIDS");
        _infant = InMemoryDb.SeedTenant(_db, "jamsil-infant", "JSINFA");
    }

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private HttpClient Guest() => _app.CreateClient(new() { AllowAutoRedirect = false });

    private async Task<HttpClient> Member(string email, Tenant? t, params string[] roles)
    {
        var c = Guest();
        var html = await c.GetStringAsync("/account/signup");
        await c.PostAsync("/account/signup", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = TokenRx().Match(html).Groups[1].Value,
            ["DisplayName"] = "김" + email, ["Email"] = email + "@example.com", ["Password"] = "1234", ["PasswordConfirm"] = "1234",
        }));
        if (t is null) return c;
        string id;
        using (var raw = InMemoryDb.Raw(_db)) id = raw.Users.Single(a => a.Email == email + "@example.com").UserName!;
        InMemoryDb.SeedMembership(_db, t.Id, id, MembershipStatus.Approved, roles);
        return c;
    }

    private static async Task<string> Html(HttpClient c, string url) => WebUtility.HtmlDecode(await c.GetStringAsync(url));

    private static async Task<HttpResponseMessage> Post(HttpClient c, string url, params (string K, string V)[] f)
    {
        var tok = TokenRx().Match(await c.GetStringAsync("/jamsil-kids/video/edit")).Groups[1].Value;
        var form = f.ToDictionary(x => x.K, x => x.V);
        form["__RequestVerificationToken"] = tok;
        return await c.PostAsync(url, new FormUrlEncodedContent(form));
    }

    private void Seed(Tenant t, string title, string? by = null, int day = 1)
    {
        using var raw = InMemoryDb.Raw(_db);
        raw.AlbumVideos.Add(new AlbumVideo { TenantId = t.Id, Title = title, VideoId = "abcdefghijk", CreatedByUserName = by, CreatedUtc = new DateTime(2026, 1, day, 20, 0, 0, DateTimeKind.Utc) });
        raw.SaveChanges();
    }

    private List<AlbumVideo> All() { using var raw = InMemoryDb.Raw(_db); return raw.AlbumVideos.ToList(); }

    [Fact]
    public async Task R420_앨범_동영상_화면에는_두_버튼이_있고_부서홈과_메뉴가_이리로_온다()
    {
        Seed(_kids, "성탄절 발표회");
        var kid = await Member("kid", _kids, Roles.Participant);
        var html = await Html(kid, "/jamsil-kids/media");
        Assert.Contains("href=\"/jamsil-kids/album\"><b>사진첩 보기</b>", html);
        Assert.Contains("href=\"/jamsil-kids/video\"><b>동영상 보기</b><small>동영상 1개", html);
        var welcome = await Html(kid, "/jamsil-kids/welcome");
        Assert.Matches("data-id=\"album\" href=\"/jamsil-kids/media\"", welcome);   // 사진이 없어도 동영상이 있으면 눌린다
        Assert.Contains("앨범·동영상", welcome);
        Assert.DoesNotContain("유년부 앨범", welcome);
        Assert.Contains("앨범·동영상", await Html(kid, "/jamsil-kids/album"));   // 메뉴와 뒤로
    }

    [Fact]
    public async Task R420_비어_있으면_아이에게는_준비중이고_교사에게는_눌린다()
    {
        Assert.DoesNotContain("href=\"/jamsil-kids/media\"", await Guest().GetStringAsync("/jamsil-kids/welcome"));
        Assert.Contains("data-id=\"album\" href=\"/jamsil-kids/media\"", await (await Member("tch", _kids, Roles.Teacher)).GetStringAsync("/jamsil-kids/welcome"));
    }

    [Fact]
    public async Task R420_동영상은_우리_부서_사람만_보고_최근_것부터_나온다()
    {
        Seed(_kids, "먼저 넣은 것", day: 1);
        Seed(_kids, "나중에 넣은 것", day: 5);
        Seed(_infant, "영아부 영상");
        var html = await Html(await Member("kid", _kids, Roles.Participant), "/jamsil-kids/video");
        Assert.True(html.IndexOf("나중에 넣은 것") < html.IndexOf("먼저 넣은 것"));
        Assert.Contains("2026.01.06", html);   // UTC 20시 = 부서 시간대로 다음 날
        Assert.DoesNotContain("영아부 영상", html);
        Assert.DoesNotContain("동영상 추가", html);
        Assert.DoesNotContain("handler=Delete", html);

        var guest = Guest();
        Assert.NotEqual(HttpStatusCode.OK, (await guest.GetAsync("/jamsil-kids/video")).StatusCode);
        var gm = await Html(guest, "/jamsil-kids/media");
        Assert.Contains("로그인해 주세요", gm);
        Assert.DoesNotContain("동영상 2개", gm);
        Assert.Contains("href=\"/jamsil-kids/media\"", await guest.GetStringAsync("/jamsil-kids/welcome"));   // 동영상만 있어도 손님이 눌러 로그인 안내를 본다
        var other = await Member("other", _infant, Roles.Teacher);
        Assert.NotEqual(HttpStatusCode.OK, (await other.GetAsync("/jamsil-kids/video")).StatusCode);
        // 다른 부서 교사의 넣기 · 고치기 · 지우기(POST)도 막힌다
        var id = All().First(v => v.Title == "먼저 넣은 것").Id;
        var tok = TokenRx().Match(await other.GetStringAsync("/jamsil-infant/video/edit")).Groups[1].Value;
        Assert.NotEmpty(tok);
        foreach (var url in new[] { "/jamsil-kids/video/edit", $"/jamsil-kids/video/edit/{id}", "/jamsil-kids/video?handler=Delete", $"/jamsil-infant/video/edit/{id}", "/jamsil-infant/video?handler=Delete" })
            await other.PostAsync(url, new FormUrlEncodedContent(new Dictionary<string, string> { ["__RequestVerificationToken"] = tok, ["id"] = id.ToString(), ["title"] = "침입", ["youtube"] = "https://youtu.be/zzzzzzzzzzz" }));
        Assert.Equal(3, All().Count);
        Assert.DoesNotContain(All(), v => v.Title == "침입");
        var om = await Html(other, "/jamsil-kids/media");
        Assert.Contains("이 부서 사람만 볼 수 있어요", om);
        Assert.DoesNotContain("href=\"/jamsil-kids/video\"", om);
    }

    [Fact]
    public async Task R420_교사가_유튜브_주소와_제목으로_넣고_잘못된_입력과_학생은_막는다()
    {
        var teacher = await Member("tch", _kids, Roles.Teacher);
        var bad = await Post(teacher, "/jamsil-kids/video/edit", ("youtube", "https://example.com/a"), ("title", "발표회"));
        Assert.Contains("유튜브 주소를 넣어 주세요", WebUtility.HtmlDecode(await bad.Content.ReadAsStringAsync()));
        var noTitle = await Post(teacher, "/jamsil-kids/video/edit", ("youtube", "https://youtu.be/abcdefghijk"), ("title", " "));
        Assert.Contains("제목을 100자 안으로", WebUtility.HtmlDecode(await noTitle.Content.ReadAsStringAsync()));
        Assert.Empty(All());

        var ok = await Post(teacher, "/jamsil-kids/video/edit", ("youtube", "https://youtu.be/abcdefghijk"), ("title", "발표회"));
        Assert.Equal("/jamsil-kids/video", ok.Headers.Location!.ToString());
        var row = Assert.Single(All());
        Assert.Equal((_kids.Id, "발표회", "abcdefghijk"), (row.TenantId, row.Title, row.VideoId));

        var kid = await Member("kid", _kids, Roles.Participant);
        Assert.NotEqual(HttpStatusCode.OK, (await kid.GetAsync("/jamsil-kids/video/edit")).StatusCode);
        // 폼 토큰은 다른 화면에서도 얻을 수 있으니 POST 도 서버가 막는다
        var tok = TokenRx().Match(await kid.GetStringAsync("/account/photo")).Groups[1].Value;
        Assert.NotEmpty(tok);
        await kid.PostAsync("/jamsil-kids/video/edit", new FormUrlEncodedContent(new Dictionary<string, string> { ["__RequestVerificationToken"] = tok, ["youtube"] = "https://youtu.be/abcdefghijk", ["title"] = "몰래" }));
        await kid.PostAsync("/jamsil-kids/video?handler=Delete", new FormUrlEncodedContent(new Dictionary<string, string> { ["__RequestVerificationToken"] = tok, ["id"] = row.Id.ToString() }));
        Assert.Equal("발표회", Assert.Single(All()).Title);
    }

    [Fact]
    public async Task R420_교사는_자기_것만_관리자는_모두_고치고_지운다()
    {
        var t1 = await Member("tch1", _kids, Roles.Teacher);
        await Post(t1, "/jamsil-kids/video/edit", ("youtube", "https://youtu.be/abcdefghijk"), ("title", "첫째 영상"));
        var id = All().Single().Id;
        Assert.Contains($"/jamsil-kids/video/edit/{id}", await t1.GetStringAsync("/jamsil-kids/video"));

        var t2 = await Member("tch2", _kids, Roles.Teacher);
        Assert.DoesNotContain($"/video/edit/{id}", await t2.GetStringAsync("/jamsil-kids/video"));
        Assert.Equal(HttpStatusCode.NotFound, (await t2.GetAsync($"/jamsil-kids/video/edit/{id}")).StatusCode);
        await Post(t2, $"/jamsil-kids/video/edit/{id}", ("youtube", "https://youtu.be/zzzzzzzzzzz"), ("title", "바꿈"));
        await Post(t2, "/jamsil-kids/video?handler=Delete", ("id", id.ToString()));
        Assert.Equal("첫째 영상", All().Single().Title);

        await Post(t1, $"/jamsil-kids/video/edit/{id}", ("youtube", "https://youtu.be/abcdefghijk"), ("title", "고친 영상"));
        Assert.Equal("고친 영상", All().Single().Title);

        var admin = await Member("adm", _kids, Roles.TenantAdmin);
        await Post(admin, $"/jamsil-kids/video/edit/{id}", ("youtube", "https://youtu.be/abcdefghijk"), ("title", "관리자가 고침"));
        Assert.Equal("관리자가 고침", All().Single().Title);
        Assert.Contains($"/video/edit/{id}", await t1.GetStringAsync("/jamsil-kids/video"));   // 관리자가 고쳐도 넣은 교사의 것
        await Post(admin, "/jamsil-kids/video?handler=Delete", ("id", id.ToString()));
        Assert.Empty(All());
    }

    [Fact]
    public async Task R420_소속_없는_플랫폼_관리자도_보고_넣고_지운다()
    {
        var c = await Member("plat", null);
        using (var raw = InMemoryDb.Raw(_db))
        {
            var u = raw.Users.Single(a => a.Email == "plat@example.com");
            (u.UserName, u.NormalizedUserName) = ("superadmin", AppUser.Normalize("superadmin"));
            raw.SaveChanges();
            InMemoryDb.MakePlatformAdmin(_db, u);
        }
        c = Guest();
        await c.PostAsync("/account/admin-login", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = TokenRx().Match(await c.GetStringAsync("/account/admin-login")).Groups[1].Value, ["Password"] = "1234",
        }));
        await Post(c, "/jamsil-kids/video/edit", ("youtube", "https://youtu.be/abcdefghijk"), ("title", "플랫폼 영상"));
        Assert.Contains("플랫폼 영상", await Html(c, "/jamsil-kids/video"));
        await Post(c, "/jamsil-kids/video?handler=Delete", ("id", All().Single().Id.ToString()));
        Assert.Empty(All());
    }

    /// <summary>닫힌 연결을 돌려줘 표를 읽지 못하는 상황을 만든다.</summary>
    private sealed class BrokenDb(string name) : IAppDb
    {
        public AppDbContext Create() { var c = InMemoryDb.Raw(name); c.Dispose(); return c; }
    }

    [Fact]
    public async Task R420_동영상_표를_못_읽어도_개수는_0이라_부서홈이_열린다()
    {
        var s = new AlbumVideoService(new BrokenDb(_db), null!, TimeProvider.System, Microsoft.Extensions.Logging.Abstractions.NullLogger<AlbumVideoService>.Instance);
        Assert.Equal(0, await s.CountAsync());
    }
}
