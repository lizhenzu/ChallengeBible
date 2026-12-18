using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Api;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>365축복기도 입력 API(R-373, ADR 0106): `PUT /api/platform/prayers365/{MMdd}` 로 하루치 기도문을 넣고, 같은 날을 다시 넣으면 바꾼다.</summary>
public class Prayer365ApiTests(WebApplicationFactory<Program> app) : IClassFixture<WebApplicationFactory<Program>>
{
    private const string Key = "test-key-0123456789-0123456789-0123456789";
    private const string Url = "/api/platform/prayers365/0105";
    private readonly string _db = InMemoryDb.NewName();

    private WebApplicationFactory<Program> Host(string? key = Key, string? actor = null) => app.WithWebHostBuilder(b =>
    {
        b.UseSetting("ContentApi:Key", key ?? "");
        b.UseSetting("ContentApi:ActorUserName", actor ?? "");
        b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.RemoveAll<TimeProvider>();
            s.AddSingleton<TimeProvider>(FixedTime.SeoulMorning());
        });
    });

    private HttpClient Client(string? key = Key, string? actor = null) =>
        Host(key, actor).CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

    private string Admin(bool platform = true)
    {
        var a = InMemoryDb.SeedAccount(_db, $"op{Guid.NewGuid():N}@example.com", "운영자");
        using var raw = InMemoryDb.Raw(_db);
        if (platform) InMemoryDb.AddRole(_db, raw.Users.Single(x => x.UserName == a.UserName!).Id, IdentityRoles.SuperAdmin);
        raw.SaveChanges();
        return a.UserName!;
    }

    private static HttpRequestMessage Put(object body, string? key = Key, string url = Url)
    {
        var m = new HttpRequestMessage(HttpMethod.Put, url) { Content = JsonContent.Create(body) };
        if (key is not null) m.Headers.Add(ContentApi.KeyHeader, key);
        return m;
    }

    private static readonly object Full = new { title = "믿음으로 자라게 하소서", verseRef = "잠 22:6", verseText = "마땅히 행할 길을 아이에게 가르치라", body = "사랑의 하나님,\r\n오늘도 지켜 주소서.\n아멘.", isReviewed = true };

    private List<Prayer365> Saved()
    {
        using var raw = InMemoryDb.Raw(_db);
        return raw.Prayers365.ToList();
    }

    [Fact]
    public async Task R373_키와_날짜와_계정은_다른_입력_API_와_똑같이_막는다()
    {
        Assert.Equal(HttpStatusCode.NotFound, (await Client(key: null, actor: Admin()).SendAsync(Put(Full))).StatusCode);
        var c = Client(actor: Admin());
        Assert.Equal(HttpStatusCode.Unauthorized, (await c.SendAsync(Put(Full, key: null))).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await c.SendAsync(Put(Full, key: "틀린 키"))).StatusCode);
        foreach (var bad in new[] { "0230", "1301", "0001", "105", "2027-01-05" })
            Assert.Equal(HttpStatusCode.BadRequest, (await c.SendAsync(Put(Full, url: $"/api/platform/prayers365/{bad}"))).StatusCode);
        Assert.Equal(HttpStatusCode.ServiceUnavailable, (await Client().SendAsync(Put(Full))).StatusCode);
        Assert.Equal(HttpStatusCode.ServiceUnavailable, (await Client(actor: Admin(platform: false)).SendAsync(Put(Full))).StatusCode);
        Assert.Empty(Saved());
    }

    [Fact]
    public async Task R373_넣으면_저장하고_다시_넣으면_바꾼다_말씀_칸은_비워도_된다()
    {
        var c = Client(actor: Admin());
        var res = await c.SendAsync(Put(Full));
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        using (var json = JsonDocument.Parse(await res.Content.ReadAsStringAsync()))
        {
            Assert.Equal("0105", json.RootElement.GetProperty("monthDay").GetString());
            Assert.True(json.RootElement.GetProperty("created").GetBoolean());
        }
        var p = Assert.Single(Saved());
        Assert.Equal(("0105", "믿음으로 자라게 하소서", "잠 22:6", false, true), (p.MonthDay, p.Title, p.VerseRef, p.IsSample, p.IsReviewed));
        Assert.Equal("사랑의 하나님,\n오늘도 지켜 주소서.\n아멘.", p.Body);

        res = await c.SendAsync(Put(new { title = "바뀐 제목", body = "바뀐 본문\n아멘." }));
        using (var json = JsonDocument.Parse(await res.Content.ReadAsStringAsync()))
            Assert.False(json.RootElement.GetProperty("created").GetBoolean());
        p = Assert.Single(Saved());
        Assert.Equal(("바뀐 제목", null, null, false), (p.Title, p.VerseRef, p.VerseText, p.IsReviewed));

        Assert.Equal(HttpStatusCode.OK, (await c.SendAsync(Put(Full, url: "/api/platform/prayers365/0229"))).StatusCode);   // 2/29 도 한 편
        Assert.Equal(2, Saved().Count);
    }

    [Fact]
    public async Task R373_개선_전_원문_bodyOriginal_을_함께_저장하고_안_보내면_있던_값을_지킨다()
    {
        var c = Client(actor: Admin());
        Assert.Equal(HttpStatusCode.OK, (await c.SendAsync(Put(new { title = "제목", body = "개선된 본문\n아멘.", bodyOriginal = "원래 본문\r\n아멘." }))).StatusCode);
        Assert.Equal("원래 본문\n아멘.", Assert.Single(Saved()).BodyOriginal);

        // bodyOriginal 을 빼고 다시 보내도(개선 전 글이 없는 날) 있던 원문은 지킨다
        Assert.Equal(HttpStatusCode.OK, (await c.SendAsync(Put(new { title = "제목", body = "또 고친 본문\n아멘." }))).StatusCode);
        var p = Assert.Single(Saved());
        Assert.Equal("또 고친 본문\n아멘.", p.Body);
        Assert.Equal("원래 본문\n아멘.", p.BodyOriginal);

        // 빈 글을 보내면 비운다
        Assert.Equal(HttpStatusCode.OK, (await c.SendAsync(Put(new { title = "제목", body = "또 고친 본문\n아멘.", bodyOriginal = "  " }))).StatusCode);
        Assert.Null(Assert.Single(Saved()).BodyOriginal);
    }

    [Fact]
    public async Task R373_제목과_본문은_꼭_길이는_칸_크기_안이어야_한다()
    {
        var c = Client(actor: Admin());
        var res = await c.SendAsync(Put(new { title = " ", body = "" }));
        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
        using (var json = JsonDocument.Parse(await res.Content.ReadAsStringAsync()))
        {
            var errors = json.RootElement.GetProperty("errors");
            Assert.True(errors.TryGetProperty("title", out _));
            Assert.True(errors.TryGetProperty("body", out _));
        }
        Assert.Equal(HttpStatusCode.BadRequest, (await c.SendAsync(Put(new { title = new string('가', 201), body = "x" }))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await c.SendAsync(Put(new { title = "t", body = "x", verseText = new string('가', 1001) }))).StatusCode);
        Assert.Empty(Saved());
    }
}
