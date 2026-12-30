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

/// <summary>부서 찬양(ADR 0178, R-413): 부서마다 따로, 듣기는 누구나, 넣고 고치고 지우는 것은 부서 관리자.</summary>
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
        var r = await Post(admin, edit, edit, new() { ["kind"] = "hymn", ["title"] = "새 노래", ["youtube"] = "https://youtu.be/dQw4w9WgXcQ?si=x" });
        Assert.Equal("/jamsil-kids/praise?k=hymn", r.Headers.Location!.OriginalString);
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
}
