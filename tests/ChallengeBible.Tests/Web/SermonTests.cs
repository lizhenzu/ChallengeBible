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

/// <summary>오늘의 5분설교(ADR 0175, R-410). 오늘 = 2027-01-05(화, 서울).</summary>
public partial class SermonTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();

    public SermonTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.RemoveAll<TimeProvider>();
            s.AddSingleton<TimeProvider>(FixedTime.SeoulMorning());
        }));
        InMemoryDb.SeedTenant(_db, "kids", "KIDS01");
        InMemoryDb.SeedAccount(_db, "plain@example.com", "보통");
        var op = InMemoryDb.SeedAccount(_db, "operator@example.com", "운영자");
        InMemoryDb.AddRole(_db, op.Id, IdentityRoles.SuperAdmin);
        using var raw = InMemoryDb.Raw(_db);
        foreach (var u in raw.Users) u.PasswordHash = new PasswordHasher<AppUser>().HashPassword(u, "1234");
        raw.SaveChanges();
    }

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private HttpClient Client() => _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

    private async Task<HttpClient> Login(string who)
    {
        var c = Client();
        await c.PostAsync("/account/login", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = TokenRx().Match(await c.GetStringAsync("/account/login")).Groups[1].Value, ["Email"] = who + "@example.com", ["Password"] = "1234",
        }));
        return c;
    }

    private static async Task<HttpResponseMessage> Save(HttpClient c, string date, string title, string refs = "")
    {
        var token = TokenRx().Match(await c.GetStringAsync("/platform/sermon")).Groups[1].Value;
        return await c.PostAsync("/platform/sermon?handler=Save", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = token, ["Form.Id"] = "0", ["Form.Date"] = date, ["Form.Title"] = title, ["Form.Body"] = "첫 문단\n둘째 문단",
            ["Form.VerseRefs"] = refs, ["Form.Youtube"] = "https://youtu.be/abcdefghijk", ["Form.EndMin"] = "5", ["Form.EndSec"] = "10",
        }));
    }

    [Fact]
    public async Task R410_관리자가_올린_오늘까지의_설교가_두_홈에_보이고_미래_글은_숨긴다()
    {
        var guest = Client();
        Assert.DoesNotContain("dh-sermon", await guest.GetStringAsync("/"));

        var op = await Login("operator");
        Assert.Equal(System.Net.HttpStatusCode.Redirect, (await Save(op, "2027-01-04", "어제 설교", "엡 4:11-14, 히 10:24")).StatusCode);
        Assert.Equal(System.Net.HttpStatusCode.Redirect, (await Save(op, "2027-01-06", "내일 설교")).StatusCode);

        foreach (var url in new[] { "/", "/kids" })
        {
            var html = await guest.GetStringAsync(url);
            Assert.Contains("dh-sermon", html);
            Assert.Contains("어제 설교", html);
            Assert.DoesNotContain("내일 설교", html);
        }
        var view = await guest.GetStringAsync("/sermon");
        Assert.Contains("둘째 문단", view);
        Assert.Contains("abcdefghijk", view);
        Assert.Contains("end=310", view);
    }

    [Fact]
    public async Task R410_플랫폼_관리자가_아니면_입력_화면을_열_수_없다()
    {
        Assert.NotEqual(System.Net.HttpStatusCode.OK, (await Client().GetAsync("/platform/sermon")).StatusCode);
        Assert.NotEqual(System.Net.HttpStatusCode.OK, (await (await Login("plain")).GetAsync("/platform/sermon")).StatusCode);
    }

    [Theory]
    [InlineData("엡 4:11-14, 히 10:24-25, 골 3:16, 살전 5:11", 4)]
    [InlineData("", 0)]
    public void R410_참고_성경을_읽는다(string refs, int count) => Assert.Equal(count, SermonService.ParseRefs(refs)!.Count);

    [Theory]
    [InlineData("없는책 1:1")]
    [InlineData("엡 4장")]
    public void R410_읽지_못하는_구절은_거절한다(string refs) => Assert.Null(SermonService.ParseRefs(refs));

    private const string Pasted = """
        사람들은 반드시 복음을 들어야 합니다

        “그 때에 너희는 그리스도 밖에 있었고”(엡 2:12)

        주 예수님께서는 온 세상의 죄를 위해 값을 치르셨습니다.

        고백
        사랑하는 하늘 아버지, 감사드립니다. 아멘!

        참고 성경
        롬 1:16-17, 고후 5:18-20, 고전 9:16-17

        https://www.youtube.com/watch?v=gPOtjlAJKKs
        """;

    [Fact]
    public void R410_통째로_붙여_넣은_글을_나눈다()
    {
        var d = SermonService.Split(Pasted.ReplaceLineEndings("\r\n"));
        Assert.Equal("사람들은 반드시 복음을 들어야 합니다", d.Title);
        Assert.StartsWith("“그 때에", d.Body);
        Assert.EndsWith("치르셨습니다.", d.Body);
        Assert.Equal("사랑하는 하늘 아버지, 감사드립니다. 아멘!", d.Prayer);
        Assert.Equal("고백", d.PrayerLabel);
        Assert.Equal("롬 1:16-17, 고후 5:18-20, 고전 9:16-17", d.VerseRefs);
        Assert.Equal(3, SermonService.ParseRefs(d.VerseRefs)!.Count);
        Assert.Equal("https://www.youtube.com/watch?v=gPOtjlAJKKs", d.Youtube);
    }

    [Fact]
    public async Task R410_한_번에_넣기_화면에서_나누고_저장하면_고백으로_보인다()
    {
        var op = await Login("operator");
        async Task<HttpResponseMessage> Post(string handler, Dictionary<string, string> form)
        {
            form["__RequestVerificationToken"] = TokenRx().Match(await op.GetStringAsync("/platform/sermon/paste")).Groups[1].Value;
            return await op.PostAsync("/platform/sermon/paste?handler=" + handler, new FormUrlEncodedContent(form));
        }
        var preview = await (await Post("Split", new() { ["text"] = Pasted })).Content.ReadAsStringAsync();
        Assert.Contains("value=\"롬 1:16-17, 고후 5:18-20, 고전 9:16-17\"", preview);
        var d = SermonService.Split(Pasted);
        var saved = await Post("Save", new()
        {
            ["Form.Date"] = "2027-01-05", ["Form.Title"] = d.Title, ["Form.Body"] = d.Body, ["Form.Prayer"] = d.Prayer,
            ["Form.PrayerLabel"] = "고백", ["Form.VerseRefs"] = d.VerseRefs, ["Form.Youtube"] = d.Youtube,
        });
        Assert.Equal(System.Net.HttpStatusCode.Redirect, saved.StatusCode);
        var view = await Client().GetStringAsync("/sermon");
        Assert.Contains("<h2>고백</h2>", view);
        Assert.Contains("gPOtjlAJKKs", view);
        Assert.Contains("영상 · 말씀 · 고백", await Client().GetStringAsync("/"));
    }

    [Theory]
    [InlineData("작성일자2026-12-30")]
    [InlineData("작성일자: 2026.12.30")]
    [InlineData("2026년 12월 30일 (수)")]
    public void R410_맨_앞_날짜_줄을_날짜로_읽는다(string line)
    {
        var d = SermonService.Split(line + "\n\n제목\n본문");
        Assert.Equal(new DateOnly(2026, 12, 30), d.Date);
        Assert.Equal("제목", d.Title);
        Assert.Equal("본문", d.Body);
    }

    [Fact]
    public void R410_둘째_유튜브_주소는_글에_남긴다()
    {
        var d = SermonService.Split("제목\n참고 https://youtu.be/abcdefghijk\n더 보기 https://youtu.be/ABCDEFGHIJK");
        Assert.Equal("https://youtu.be/abcdefghijk", d.Youtube);
        Assert.Contains("https://youtu.be/ABCDEFGHIJK", d.Body);
    }

    [Fact]
    public async Task R410_조회수는_누구나_보고_관리자는_세지_않으며_평문을_복사할_수_있다()
    {
        var op = await Login("operator");
        await Save(op, "2027-01-05", "조회 설교");
        await op.GetStringAsync("/sermon");
        var guest = Client();
        Assert.Contains("조회 1<", await guest.GetStringAsync("/sermon"));
        Assert.Contains("조회 2<", await guest.GetStringAsync("/sermon"));
        Assert.Contains("조회 2", await guest.GetStringAsync("/"));
        var plain = await guest.GetStringAsync("/sermon/plain");
        Assert.Contains("data-copy", plain);
        Assert.DoesNotContain("youtu", plain);
        Assert.Contains("images/og-sermon.png", plain);
        var view = await guest.GetStringAsync("/sermon");
        Assert.Contains("images/og-sermon.png", view);
        Assert.Contains("data-fs=\"0\"", view);   // 365축복기도와 같은 글자 크기 단추
        Assert.Contains("font-size", view);
        Assert.DoesNotContain("<iframe", plain);
    }

    [Fact]
    public void R410_복사_글은_유년부_평문과_같은_꼴이다()
    {
        var sermon = new Sermon { SermonDate = new DateOnly(2026, 12, 30), Title = "제목", Body = "첫 문단\n\n둘째 문단", Prayer = "아멘", PrayerLabel = "고백" };
        var passages = new[] { new SermonPassage("로마서 1장 16절", [new VerseLine(1, 16, new Dictionary<string, string> { ["KRV"] = "본문" })]) };
        Assert.Equal("\U0001F4C5 2026년 12월 30일 수요일\n\n제목\n\n\U0001F4D6오늘의 말씀\n첫 문단\n\n둘째 문단\n\n\U0001F64F고백\n아멘\n\n\U0001F4DD 참고 성경\n\n로마서 1장 16절\n16절\n본문\n\nhttps://x/sermon?id=1",
            SermonService.CopyText(sermon, passages, "https://x/sermon?id=1"));
    }
}
