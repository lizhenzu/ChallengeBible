using System.Text.RegularExpressions;
using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>부서 찬양(ADR 0178 · 0183, R-413 · R-418): 찬송가만 모든 부서 공용, 나머지는 부서마다 따로. 듣기는 누구나, 넣고 고치고 지우는 것은 부서 관리자와 플랫폼 관리자.</summary>
public partial class PraiseTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();
    private readonly Tenant _kids, _infant;

    public PraiseTests(WebApplicationFactory<Program> app)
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

    private void Seed(Tenant t, string title, string kind = PraiseKind.Praise)
    {
        using var raw = InMemoryDb.Raw(_db);
        raw.PraiseSongs.Add(new PraiseSong { TenantId = t.Id, Kind = kind, Title = title, VideoId = "abcdefghijk" });
        raw.SaveChanges();
    }

    private HttpClient Guest() => _app.CreateClient(new() { AllowAutoRedirect = false });

    [Fact]
    public async Task R_413_손님은_이_부서_곡만_듣고_고치는_단추는_없다()
    {
        Seed(_kids, "유년부 노래");
        Seed(_infant, "영아부 노래");
        var html = System.Net.WebUtility.HtmlDecode(await Guest().GetStringAsync("/jamsil-kids/praise"));
        Assert.Contains("유년부 노래", html);
        Assert.DoesNotContain("영아부 노래", html);
        Assert.DoesNotContain("찬양곡 추가", html);
        Assert.DoesNotContain("handler=Delete", html);
        var edit = await Guest().GetAsync("/jamsil-kids/praise/edit");
        Assert.NotEqual(System.Net.HttpStatusCode.OK, edit.StatusCode);
    }

    [Fact]
    public async Task R_413_부서홈_찬양_칸은_곡이_있을_때_누를_수_있다()
    {
        var before = await Guest().GetStringAsync("/jamsil-kids/welcome");
        Assert.Contains("data-id=\"praise\"", before);
        Assert.DoesNotContain("href=\"/jamsil-kids/praise\"", before);
        Seed(_kids, "유년부 노래");
        Assert.Contains("href=\"/jamsil-kids/praise\"", await Guest().GetStringAsync("/jamsil-kids/welcome"));
    }

    private async Task<HttpClient> Member(string email, int tenantId, params string[] roles)
    {
        var c = Guest();
        var html = await c.GetStringAsync("/account/signup");
        await c.PostAsync("/account/signup", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = TokenRx().Match(html).Groups[1].Value,
            ["DisplayName"] = "김" + email, ["Email"] = email + "@example.com", ["Password"] = "1234", ["PasswordConfirm"] = "1234",
        }));
        string id;
        using (var raw = InMemoryDb.Raw(_db)) id = raw.Users.Single(a => a.Email == email + "@example.com").UserName!;
        InMemoryDb.SeedMembership(_db, tenantId, id, MembershipStatus.Approved, roles);
        return c;
    }

    /// <summary>어느 부서에도 소속이 없는 플랫폼 관리자로 로그인.</summary>
    private async Task<HttpClient> PlatformAdmin()
    {
        var c = Guest();
        await c.PostAsync("/account/signup", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = TokenRx().Match(await c.GetStringAsync("/account/signup")).Groups[1].Value,
            ["DisplayName"] = "관리자", ["Email"] = "boss@example.com", ["Password"] = "1234", ["PasswordConfirm"] = "1234",
        }));
        using (var raw = InMemoryDb.Raw(_db))
        {
            var u = raw.Users.Single(a => a.Email == "boss@example.com");
            (u.UserName, u.NormalizedUserName) = ("superadmin", AppUser.Normalize("superadmin"));
            raw.SaveChanges();
            InMemoryDb.MakePlatformAdmin(_db, u);
        }
        c = Guest();
        await c.PostAsync("/account/admin-login", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = TokenRx().Match(await c.GetStringAsync("/account/admin-login")).Groups[1].Value, ["Password"] = "1234",
        }));
        return c;
    }

    private static async Task<HttpResponseMessage> Post(HttpClient c, string from, string to, Dictionary<string, string> form)
    {
        form["__RequestVerificationToken"] = TokenRx().Match(await c.GetStringAsync(from)).Groups[1].Value;
        return await c.PostAsync(to, new FormUrlEncodedContent(form));
    }

    [Fact]
    public async Task R_413_부서_관리자가_넣고_고치고_지운다()
    {
        var admin = await Member("admin", _kids.Id, Roles.Teacher, Roles.TenantAdmin);
        const string edit = "/jamsil-kids/praise/edit";
        var r = await Post(admin, edit, edit, new() { ["kind"] = "blessing", ["title"] = "새 노래", ["youtube"] = "https://youtu.be/dQw4w9WgXcQ?si=x" });
        Assert.Equal("/jamsil-kids/praise?k=blessing", r.Headers.Location!.OriginalString);
        PraiseSong song;
        using (var raw = InMemoryDb.Raw(_db)) song = raw.PraiseSongs.Single();
        Assert.Equal((_kids.Id, "dQw4w9WgXcQ"), (song.TenantId, song.VideoId));

        await Post(admin, $"{edit}/{song.Id}", $"{edit}/{song.Id}", new() { ["kind"] = "etc", ["title"] = "고친 노래", ["youtube"] = "dQw4w9WgXcQ" });
        using (var raw = InMemoryDb.Raw(_db)) Assert.Equal(("etc", "고친 노래"), (raw.PraiseSongs.Single().Kind, raw.PraiseSongs.Single().Title));

        await Post(admin, "/jamsil-kids/praise?k=etc", "/jamsil-kids/praise?handler=Delete", new() { ["id"] = song.Id.ToString(), ["k"] = "etc" });
        using (var raw = InMemoryDb.Raw(_db)) Assert.Empty(raw.PraiseSongs.ToList());
    }

    [Fact]
    public async Task R_413_교사와_다른_부서_관리자는_못_고친다()
    {
        Seed(_kids, "유년부 노래");
        int id;
        using (var raw = InMemoryDb.Raw(_db)) id = raw.PraiseSongs.Single().Id;
        var teacher = await Member("sunmi", _kids.Id, Roles.Teacher);
        Assert.NotEqual(System.Net.HttpStatusCode.OK, (await teacher.GetAsync("/jamsil-kids/praise/edit")).StatusCode);
        var other = await Member("infant", _infant.Id, Roles.Teacher, Roles.TenantAdmin);
        foreach (var c in new[] { teacher, other })
            await Post(c, "/account/signup", "/jamsil-kids/praise?handler=Delete", new() { ["id"] = id.ToString() });
        var own = await Post(other, "/jamsil-infant/praise/edit", $"/jamsil-infant/praise/edit/{id}", new() { ["kind"] = "conti", ["title"] = "바꿈", ["youtube"] = "dQw4w9WgXcQ" });
        Assert.Equal(System.Net.HttpStatusCode.OK, own.StatusCode);   // "이미 지워진 곡" — 다른 부서 곡은 없는 것
        using var check = InMemoryDb.Raw(_db);
        Assert.Equal("유년부 노래", check.PraiseSongs.Single().Title);
    }

    private int SeedHymn(int? no, string title)
    {
        using var raw = InMemoryDb.Raw(_db);
        var h = new Hymn { No = no, Title = title, VideoId = "abcdefghijk" };
        raw.Hymns.Add(h);
        raw.SaveChanges();
        return h.Id;
    }

    [Fact]
    public async Task R_419_처음_열면_전체가_켜지고_하나를_고르면_그_종류만_남는다()
    {
        Seed(_kids, "유년부 노래");
        Seed(_infant, "영아부 노래");
        SeedHymn(305, "나 같은 죄인 살리신");
        async Task<(string Html, int On)> Open(string q)
        {
            var html = System.Net.WebUtility.HtmlDecode(await Guest().GetStringAsync("/jamsil-kids/praise" + q));
            return (html, Regex.Count(html, "<a class=\"on\""));
        }
        foreach (var q in new[] { "", "?k=zzz" })
        {
            var (html, on) = await Open(q);
            Assert.Equal(5, on);
            Assert.Contains("유년부 노래", html);
            Assert.Contains("나 같은 죄인 살리신", html);
            Assert.DoesNotContain("영아부 노래", html);
            Assert.Contains("전체 <small>2곡", html);
            Assert.DoesNotContain("<h2>축복송", html);   // 곡이 없는 종류는 제목도 없다
        }
        var (one, only) = await Open("?k=hymn");
        Assert.Equal(1, only);
        Assert.DoesNotContain("유년부 노래", one);

        var admin = await Member("admin", _kids.Id, Roles.Teacher, Roles.TenantAdmin);
        Assert.Contains("class=\"song-cancel\" href=\"/jamsil-kids/praise\"", await admin.GetStringAsync("/jamsil-kids/praise/edit"));   // 전체에서 들어왔으면 전체로
        Assert.Contains("class=\"song-cancel\" href=\"/jamsil-kids/praise?k=hymn\"", await admin.GetStringAsync("/jamsil-kids/praise/edit?k=hymn"));
        int id;
        using (var raw = InMemoryDb.Raw(_db)) id = raw.Hymns.Single().Id;
        var r = await Post(admin, "/jamsil-kids/praise", "/jamsil-kids/praise?handler=Delete", new() { ["id"] = id.ToString(), ["k"] = "hymn", ["all"] = "true" });
        Assert.Equal("/jamsil-kids/praise", r.Headers.Location!.OriginalString);   // 전체에서 지우면 전체로 돌아온다
        using var check = InMemoryDb.Raw(_db);
        Assert.Empty(check.Hymns.ToList());
    }

    [Fact]
    public async Task R_418_찬송가는_모든_부서가_같은_목록을_장_번호_순서로_본다()
    {
        SeedHymn(null, "번호 모르는 곡");
        SeedHymn(305, "나 같은 죄인 살리신");
        SeedHymn(79, "주 하나님 지으신 모든 세계");
        foreach (var slug in new[] { "jamsil-kids", "jamsil-infant" })
        {
            var html = System.Net.WebUtility.HtmlDecode(await Guest().GetStringAsync($"/{slug}/praise?k=hymn"));
            int a = html.IndexOf("79장"), b = html.IndexOf("305장"), c = html.IndexOf("번호 모르는 곡");
            Assert.True(a > 0 && a < b && b < c);
            Assert.Contains("모든 부서가 같이 쓰는 목록이에요", html);
            Assert.DoesNotContain("장 번호 없음", html);   // 관리자에게만
            Assert.DoesNotContain("나 같은 죄인", System.Net.WebUtility.HtmlDecode(await Guest().GetStringAsync($"/{slug}/praise?k=conti")));
        }
        Assert.Contains("href=\"/jamsil-infant/praise\"", await Guest().GetStringAsync("/jamsil-infant/welcome"));   // 찬송가만 있어도 부서홈 칸이 열린다
    }

    [Fact]
    public async Task R_418_어느_부서_관리자든_찬송가를_넣고_고치고_지운다()
    {
        var kids = await Member("admin", _kids.Id, Roles.Teacher, Roles.TenantAdmin);
        var infant = await Member("infant", _infant.Id, Roles.Teacher, Roles.TenantAdmin);
        const string edit = "/jamsil-kids/praise/edit", other = "/jamsil-infant/praise/edit";
        foreach (var bad in new[] { "", "0", "646", "abc" })
            Assert.Equal(System.Net.HttpStatusCode.OK, (await Post(kids, edit, edit, new() { ["kind"] = "hymn", ["no"] = bad, ["title"] = "곡", ["youtube"] = "dQw4w9WgXcQ" })).StatusCode);
        using (var raw = InMemoryDb.Raw(_db)) Assert.Empty(raw.Hymns.ToList());
        await Post(kids, edit, edit, new() { ["kind"] = "hymn", ["no"] = "305장", ["title"] = "나 같은 죄인 살리신", ["youtube"] = "dQw4w9WgXcQ" });
        Hymn h;
        using (var raw = InMemoryDb.Raw(_db)) { h = raw.Hymns.Single(); Assert.Empty(raw.PraiseSongs.ToList()); }
        Assert.Equal(305, h.No);

        var url = $"{other}/{h.Id}?k=hymn";
        await Post(infant, url, url, new() { ["kind"] = "etc", ["title"] = "빼돌리기", ["youtube"] = "dQw4w9WgXcQ" });   // 찬송가를 부서 곡으로 바꿀 수 없다
        await Post(infant, url, url, new() { ["kind"] = "hymn", ["no"] = "79", ["title"] = "고친 곡", ["youtube"] = "dQw4w9WgXcQ" });
        using (var raw = InMemoryDb.Raw(_db)) { Assert.Equal((79, "고친 곡"), (raw.Hymns.Single().No, raw.Hymns.Single().Title)); Assert.Empty(raw.PraiseSongs.ToList()); }

        await Post(infant, "/jamsil-infant/praise?k=hymn", "/jamsil-infant/praise?handler=Delete", new() { ["id"] = h.Id.ToString(), ["k"] = "hymn" });
        using (var raw = InMemoryDb.Raw(_db))
        {
            Assert.Empty(raw.Hymns.ToList());
            Assert.Contains("고친 곡", raw.AuditLogs.Single(l => l.Action == ChallengeBible.Web.Services.PraiseService.LogAction).Detail);
        }
    }

    [Fact]
    public async Task R_418_부서_곡을_찬송가로_바꾸면_공용_목록으로_옮긴다()
    {
        Seed(_kids, "나 같은 죄인 살리신");
        int id;
        using (var raw = InMemoryDb.Raw(_db)) id = raw.PraiseSongs.Single().Id;
        var admin = await Member("admin", _kids.Id, Roles.Teacher, Roles.TenantAdmin);
        var url = $"/jamsil-kids/praise/edit/{id}";
        await Post(admin, url, url, new() { ["kind"] = "hymn", ["no"] = "305", ["title"] = "나 같은 죄인 살리신", ["youtube"] = "abcdefghijk" });
        using var check = InMemoryDb.Raw(_db);
        Assert.Empty(check.PraiseSongs.ToList());
        Assert.Equal(305, check.Hymns.Single().No);
    }

    [Fact]
    public async Task R_418_교사와_소속_없는_사람은_찬송가를_못_고친다()
    {
        var id = SeedHymn(305, "나 같은 죄인 살리신");
        var teacher = await Member("sunmi", _kids.Id, Roles.Teacher);
        foreach (var c in new[] { teacher, Guest() })
        {
            Assert.NotEqual(System.Net.HttpStatusCode.OK, (await c.GetAsync($"/jamsil-kids/praise/edit/{id}?k=hymn")).StatusCode);
            await Post(c, "/account/signup", "/jamsil-kids/praise?handler=Delete", new() { ["id"] = id.ToString(), ["k"] = "hymn" });
            await Post(c, "/account/signup", $"/jamsil-kids/praise/edit/{id}?k=hymn", new() { ["kind"] = "hymn", ["no"] = "1", ["title"] = "바꿈", ["youtube"] = "dQw4w9WgXcQ" });
        }
        using var check = InMemoryDb.Raw(_db);
        Assert.Equal("나 같은 죄인 살리신", check.Hymns.Single().Title);
    }

    [Fact]
    public async Task R_418_소속_없는_플랫폼_관리자가_부서_곡과_찬송가를_고친다()
    {
        Seed(_kids, "유년부 노래");
        int id;
        using (var raw = InMemoryDb.Raw(_db)) id = raw.PraiseSongs.Single().Id;
        var c = await PlatformAdmin();
        Assert.Contains("찬양곡 추가", System.Net.WebUtility.HtmlDecode(await c.GetStringAsync("/jamsil-kids/praise")));
        var url = $"/jamsil-kids/praise/edit/{id}";
        await Post(c, url, url, new() { ["kind"] = "conti", ["title"] = "고친 노래", ["youtube"] = "dQw4w9WgXcQ" });
        await Post(c, "/jamsil-infant/praise/edit", "/jamsil-infant/praise/edit", new() { ["kind"] = "conti", ["title"] = "영아부 새 노래", ["youtube"] = "dQw4w9WgXcQ" });
        using (var raw = InMemoryDb.Raw(_db))
        {
            Assert.Equal("고친 노래", raw.PraiseSongs.Single(s => s.TenantId == _kids.Id).Title);
            Assert.Equal("영아부 새 노래", raw.PraiseSongs.Single(s => s.TenantId == _infant.Id).Title);
        }
        await Post(c, "/jamsil-kids/praise", "/jamsil-kids/praise?handler=Delete", new() { ["id"] = id.ToString(), ["k"] = "conti" });
        using (var raw = InMemoryDb.Raw(_db)) Assert.Equal(_infant.Id, raw.PraiseSongs.Single().TenantId);

        const string add = "/jamsil-kids/praise/edit?k=hymn";
        await Post(c, add, add, new() { ["kind"] = "hymn", ["no"] = "305", ["title"] = "나 같은 죄인 살리신", ["youtube"] = "dQw4w9WgXcQ" });
        int hid;
        using (var raw = InMemoryDb.Raw(_db)) hid = raw.Hymns.Single().Id;
        url = $"/jamsil-infant/praise/edit/{hid}?k=hymn";
        await Post(c, url, url, new() { ["kind"] = "hymn", ["no"] = "79", ["title"] = "고친 곡", ["youtube"] = "dQw4w9WgXcQ" });
        using (var raw = InMemoryDb.Raw(_db)) Assert.Equal((79, "고친 곡"), (raw.Hymns.Single().No, raw.Hymns.Single().Title));
        await Post(c, "/jamsil-kids/praise?k=hymn", "/jamsil-kids/praise?handler=Delete", new() { ["id"] = hid.ToString(), ["k"] = "hymn" });
        using var check = InMemoryDb.Raw(_db);
        Assert.Empty(check.Hymns.ToList());
    }

    [Fact]
    public async Task R_418_임시_부서에서는_찬양을_열지도_지우지도_못한다()
    {
        var lobby = InMemoryDb.SeedTenant(_db, "lobby", "LOBBY1");
        using (var raw = InMemoryDb.Raw(_db)) { raw.Tenants.Single(t => t.Id == lobby.Id).IsLobby = true; raw.SaveChanges(); }
        var id = SeedHymn(305, "나 같은 죄인 살리신");
        var c = await PlatformAdmin();
        foreach (var u in new[] { "/lobby/praise?k=hymn", $"/lobby/praise/edit/{id}?k=hymn" })
            Assert.Equal(System.Net.HttpStatusCode.NotFound, (await c.GetAsync(u)).StatusCode);
        var r = await Post(c, "/jamsil-kids/praise?k=hymn", "/lobby/praise?handler=Delete", new() { ["id"] = id.ToString(), ["k"] = "hymn" });
        Assert.Equal(System.Net.HttpStatusCode.NotFound, r.StatusCode);
        using var check = InMemoryDb.Raw(_db);
        Assert.Single(check.Hymns.ToList());
    }

    [Fact]
    public async Task R_418_다른_부서_주소로는_못_고치고_관리자에게_안내가_보인다()
    {
        var id = SeedHymn(null, "내 평생에 가는 길");
        Seed(_kids, "유년부 노래");
        int song;
        using (var raw = InMemoryDb.Raw(_db)) song = raw.PraiseSongs.Single().Id;
        var infant = await Member("infant", _infant.Id, Roles.Teacher, Roles.TenantAdmin);
        await Post(infant, "/jamsil-infant/praise/edit", $"/jamsil-kids/praise/edit/{song}", new() { ["kind"] = "conti", ["title"] = "바꿈", ["youtube"] = "dQw4w9WgXcQ" });
        using (var raw = InMemoryDb.Raw(_db)) Assert.Equal("유년부 노래", raw.PraiseSongs.Single().Title);
        var html = System.Net.WebUtility.HtmlDecode(await infant.GetStringAsync("/jamsil-infant/praise?k=hymn"));
        Assert.Contains("장 번호 없음", html);
        Assert.Contains("모든 부서에서 지워져요", html);
        Assert.Contains($"/praise/edit/{id}?k=hymn", html);
    }
}
