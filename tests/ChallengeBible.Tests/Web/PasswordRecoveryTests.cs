using System.Collections.Concurrent;
using System.Net;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace ChallengeBible.Tests.Web;

/// <summary>R-395 로그인 화면 비밀번호 찾기(ADR 0158): 생일 · 전화가 있으면 그 자리 본인 확인, 없으면 이메일 링크. 관리자 · 가짜 이메일 제외, 횟수 제한, 한 번만 쓰는 링크.</summary>
public partial class PasswordRecoveryTests : IClassFixture<WebApplicationFactory<Program>>
{
    private sealed class FakeMail : IMailSender
    {
        public readonly ConcurrentQueue<MailData> Sent = new();
        public Task<bool> SendAsync(MailData mail, CancellationToken ct = default) { Sent.Enqueue(mail); return Task.FromResult(true); }
    }

    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();
    private readonly FakeMail _mail = new();

    public PasswordRecoveryTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.AddSingleton<IMailSender>(_mail);
        }));
    }

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private HttpClient Client() => _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

    private static async Task<string> Antiforgery(HttpClient c, string url) => TokenRx().Match(await c.GetStringAsync(url)).Groups[1].Value;

    private async Task<HttpResponseMessage> Post(HttpClient c, string page, Dictionary<string, string> form, string? tokenFrom = null)
    {
        form["__RequestVerificationToken"] = await Antiforgery(c, tokenFrom ?? page);
        return await c.PostAsync(page, new FormUrlEncodedContent(form));
    }

    /// <summary>가입 화면으로 계정을 만든다(비밀번호 1234). withData 면 생일 5월 7일 · 전화 010-1234-5678.</summary>
    private async Task Signup(string email, bool withData)
    {
        var c = Client();
        var r = await Post(c, "/account/signup", new() { ["DisplayName"] = "김하나", ["Email"] = email, ["Password"] = "1234", ["PasswordConfirm"] = "1234" });
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        if (!withData) return;
        using var raw = InMemoryDb.Raw(_db);
        var u = raw.Users.Single(a => a.Email == email);
        u.PhoneNumber = "010-1234-5678";
        var s = raw.UserSettings.SingleOrDefault(x => x.UserName == u.UserName);
        if (s is null) raw.UserSettings.Add(s = new UserSetting { UserName = u.UserName! });
        (s.BirthMonth, s.BirthDay) = (5, 7);
        raw.SaveChanges();
    }

    private PasswordRecoveryService Svc(IServiceScope sc) => sc.ServiceProvider.GetRequiredService<PasswordRecoveryService>();

    private static async Task WaitMail(FakeMail m, int n)
    {
        for (var i = 0; i < 100 && m.Sent.Count < n; i++) await Task.Delay(20);
    }

    private static string LinkOf(MailData d) => Regex.Match(d.Text, @"https?://\S+").Value;
    private static string TokenOf(string link) => Uri.UnescapeDataString(link[(link.IndexOf("t=", StringComparison.Ordinal) + 2)..]);

    [Fact]
    public async Task 로그인_화면에_비밀번호를_잊었어요_링크가_있고_찾기_화면은_로그인_없이_열린다()
    {
        var c = Client();
        Assert.Contains("href=\"/account/recover\"", await c.GetStringAsync("/account/login"));
        foreach (var p in new[] { "/account/recover", "/account/recover-help", "/account/recover-sent", "/account/reset-password?t=x" })
            Assert.Equal(HttpStatusCode.OK, (await c.GetAsync(p)).StatusCode);
    }

    [Fact]
    public async Task 생일과_전화가_있으면_본인_확인_없으면_이메일_길로_간다()
    {
        await Signup("with@example.com", true);
        await Signup("without@example.com", false);
        using var sc = _app.Services.CreateScope();
        var s = Svc(sc);
        Assert.Equal(RecoverPath.Verify, await s.PathAsync("with@example.com"));
        Assert.Equal(RecoverPath.Verify, await s.PathAsync("WITH@example.com"));
        Assert.Equal(RecoverPath.Email, await s.PathAsync("without@example.com"));
        // 없는 계정도 같은 입력이면 늘 같은 길(가입 여부를 알 수 없게)
        Assert.Equal(await s.PathAsync("nobody@example.com"), await s.PathAsync("nobody@example.com"));
    }

    [Fact]
    public async Task 본인_확인은_생일과_전화_뒤_4자리가_맞아야_링크를_주고_틀리면_같은_결과다()
    {
        await Signup("with@example.com", true);
        using var sc = _app.Services.CreateScope();
        var s = Svc(sc);
        Assert.Null((await s.VerifyAsync("with@example.com", 5, 8, "5678", "1.1.1.1")).Token);
        Assert.Null((await s.VerifyAsync("with@example.com", 5, 7, "0000", "1.1.1.1")).Token);
        Assert.Null((await s.VerifyAsync("nobody@example.com", 5, 7, "5678", "1.1.1.1")).Token);
        var ok = await s.VerifyAsync("with@example.com", 5, 7, "5678", "1.1.1.1");
        Assert.NotNull(ok.Token);
        Assert.NotNull(await s.ResolveAsync(ok.Token));
    }

    [Fact]
    public async Task 본인_확인에서_다섯_번_틀리면_맞는_답도_잠시_막힌다()
    {
        await Signup("with@example.com", true);
        using var sc = _app.Services.CreateScope();
        var s = Svc(sc);
        for (var i = 0; i < 5; i++) await s.VerifyAsync("with@example.com", 1, 1, "0000", "2.2.2.2");
        var r = await s.VerifyAsync("with@example.com", 5, 7, "5678", "9.9.9.9");   // 다른 주소여도 계정 쪽에서 막힘
        Assert.True(r.Blocked);
        Assert.Null(r.Token);
    }

    [Fact]
    public async Task 이메일로_치든_아이디로_치든_틀린_횟수는_한_계정으로_센다()
    {
        await Signup("with@example.com", true);
        using var sc = _app.Services.CreateScope();
        var s = Svc(sc);
        for (var i = 0; i < 3; i++) await s.VerifyAsync("with@example.com", 1, 1, "0000", "10.0.0." + i);
        for (var i = 0; i < 2; i++) await s.VerifyAsync("with", 1, 1, "0000", "10.0.1." + i);
        Assert.True((await s.VerifyAsync("with@example.com", 5, 7, "5678", "10.0.2.1")).Blocked);
    }

    [Fact]
    public async Task 같은_주소에서_다섯_번_틀리면_다른_계정도_막힌다()
    {
        await Signup("with@example.com", true);
        using var sc = _app.Services.CreateScope();
        var s = Svc(sc);
        for (var i = 0; i < 5; i++) await s.VerifyAsync("n" + i + "@example.com", 1, 1, "0000", "11.1.1.1");
        Assert.True((await s.VerifyAsync("with@example.com", 5, 7, "5678", "11.1.1.1")).Blocked);
    }

    [Fact]
    public async Task 관리자_계정은_본인_확인_자료가_맞아도_링크를_주지_않는다()
    {
        await Signup("boss@example.com", true);
        using (var raw = InMemoryDb.Raw(_db)) InMemoryDb.MakePlatformAdmin(_db, raw.Users.Single(a => a.Email == "boss@example.com"));
        using var sc = _app.Services.CreateScope();
        var s = Svc(sc);
        var r = await s.VerifyAsync("boss@example.com", 5, 7, "5678", "12.1.1.1");
        Assert.Null(r.Token);
    }

    [Fact]
    public async Task 메일은_주소당_15분_다섯_통_이메일당_한_시간_세_통까지다()
    {
        for (var i = 0; i < 7; i++) await Signup($"m{i}@example.com", false);
        using var sc = _app.Services.CreateScope();
        var s = Svc(sc);
        for (var i = 0; i < 7; i++) await s.RequestLinkAsync($"m{i}@example.com", "13.1.1.1", "https://x");   // 같은 주소에서 7명
        await Task.Delay(400);
        Assert.Equal(PasswordRecoveryService.MailPerAddress, _mail.Sent.Count);
    }

    [Fact]
    public async Task 도움_요청은_주소당_한_시간_세_번까지다()
    {
        var t = InMemoryDb.SeedTenant(_db, "kids", "KIDS");
        using var sc = _app.Services.CreateScope();
        var s = Svc(sc);
        for (var i = 0; i < 3; i++) Assert.True(await s.RequestHelpAsync(t.Id, "김하나", "", "14.1.1.1"));
        Assert.False(await s.RequestHelpAsync(t.Id, "김하나", "", "14.1.1.1"));
    }

    [Fact]
    public async Task 새_비밀번호_화면은_주소를_남기지_않고_바꾼_뒤_쪽지로_알린다()
    {
        await Signup("without@example.com", false);
        using var sc = _app.Services.CreateScope();
        var s = Svc(sc);
        await s.RequestLinkAsync("without@example.com", "15.1.1.1", "https://x");
        await WaitMail(_mail, 1);
        _mail.Sent.TryPeek(out var mail);
        var token = TokenOf(LinkOf(mail!));
        var c = Client();
        var g = await c.GetAsync("/account/reset-password?t=" + Uri.EscapeDataString(token));
        Assert.Equal("no-referrer", g.Headers.GetValues("Referrer-Policy").Single());
        Assert.Contains("no-store", g.Headers.CacheControl!.ToString());
        Assert.True((await s.ResetAsync(token, "newpass1", "newpass1")).Errors.Ok);
        using var raw = InMemoryDb.Raw(_db);
        Assert.Contains(raw.Messages.AsEnumerable(), m => m.RecipientUserName == "without" && m.Body.Contains("비밀번호가 바뀌었어요"));
    }

    [Fact]
    public async Task 메일_비밀번호_설정이_없으면_보내지_않고_false_다()
    {
        var cfg = new Microsoft.Extensions.Configuration.ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["Mail:Host"] = "h", ["Mail:User"] = "u" }).Build();
        var sender = new SmtpMailSender(cfg, Microsoft.Extensions.Logging.Abstractions.NullLogger<SmtpMailSender>.Instance);
        Assert.False(await sender.SendAsync(new MailData("a@b.c", "a", "s", "t", "<p>t</p>")));
    }

    [Fact]
    public async Task 이메일_링크로_새_비밀번호를_정하면_바뀌고_링크는_한_번만_쓰인다()
    {
        await Signup("without@example.com", false);
        using var sc = _app.Services.CreateScope();
        var s = Svc(sc);
        await s.RequestLinkAsync("without@example.com", "3.3.3.3", "https://wordcamp.co.kr");
        await WaitMail(_mail, 1);
        Assert.True(_mail.Sent.TryPeek(out var mail));
        Assert.Equal("without@example.com", mail!.To);
        var link = LinkOf(mail);
        Assert.StartsWith("https://wordcamp.co.kr/account/reset-password?t=", link);   // 요청 Host 가 아니라 설정 주소
        var token = TokenOf(link);

        var bad = await s.ResetAsync(token, "abc", "xyz");   // 확인이 다름
        Assert.False(bad.BadLink);
        Assert.False(bad.Errors.Ok);

        var done = await s.ResetAsync(token, "newpass1", "newpass1");
        Assert.True(done.Errors.Ok);
        Assert.False(done.BadLink);

        Assert.True((await s.ResetAsync(token, "again99", "again99")).BadLink);   // 이미 쓴 링크

        using var raw = InMemoryDb.Raw(_db);
        Assert.Contains(raw.AuditLogs, a => a.Action == PasswordRecoveryService.SelfResetAction);
        // 새 비밀번호로 로그인된다(자동 로그인은 없음)
        var c = Client();
        var r = await Post(c, "/account/login", new() { ["Email"] = "without@example.com", ["Password"] = "newpass1" }, "/account/login");
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
    }

    [Fact]
    public async Task 위조_조각_링크는_쓸_수_없다()
    {
        using var sc = _app.Services.CreateScope();
        var s = Svc(sc);
        Assert.Null(await s.ResolveAsync("garbage"));
        Assert.Null(await s.ResolveAsync(null));
        Assert.True((await s.ResetAsync("garbage", "abcd", "abcd")).BadLink);
    }

    [Fact]
    public async Task 관리자_계정과_없는_계정과_가짜_이메일에는_메일을_보내지_않는다()
    {
        await Signup("boss@example.com", false);
        using (var raw = InMemoryDb.Raw(_db)) InMemoryDb.MakePlatformAdmin(_db, raw.Users.Single(a => a.Email == "boss@example.com"));
        await Signup("kid@" + TestToolsService.EmailDomain.TrimStart('@'), false);
        using var sc = _app.Services.CreateScope();
        var s = Svc(sc);
        await s.RequestLinkAsync("boss@example.com", "5.5.5.5", "https://x");
        await s.RequestLinkAsync("nobody@example.com", "5.5.5.5", "https://x");
        await s.RequestLinkAsync("kid@" + TestToolsService.EmailDomain.TrimStart('@'), "5.5.5.5", "https://x");
        await Task.Delay(300);
        Assert.Empty(_mail.Sent);
    }

    [Fact]
    public async Task 같은_이메일은_1분에_한_번만_보내고_주소당_횟수도_제한한다()
    {
        await Signup("without@example.com", false);
        using var sc = _app.Services.CreateScope();
        var s = Svc(sc);
        await s.RequestLinkAsync("without@example.com", "6.6.6.6", "https://x");
        await s.RequestLinkAsync("without@example.com", "6.6.6.6", "https://x");   // 1분 안 재요청
        await WaitMail(_mail, 1);
        await Task.Delay(200);
        Assert.Single(_mail.Sent);
    }

    [Fact]
    public async Task 선생님께_도움_요청은_부서와_이름이_있어야_하고_그_부서_관리자_쪽지로_간다()
    {
        var t = InMemoryDb.SeedTenant(_db, "kids", "KIDS");
        InMemoryDb.SeedAccount(_db, "adm@example.com", "선생님");
        InMemoryDb.SeedMembership(_db, t.Id, "adm", MembershipStatus.Approved, Roles.TenantAdmin);
        using (var raw0 = InMemoryDb.Raw(_db)) InMemoryDb.MakeAlwaysAdmin(_db, raw0.Users.Single(u => u.UserName == "adm").Id);
        using var sc = _app.Services.CreateScope();
        var s = Svc(sc);
        Assert.False(await s.RequestHelpAsync(t.Id, "  ", "010", "7.7.7.7"));
        Assert.False(await s.RequestHelpAsync(9999, "김하나", "010", "7.7.7.7"));
        Assert.True(await s.RequestHelpAsync(t.Id, "김하나", "010-0000-0000", "7.7.7.7"));
        Assert.Contains(await s.DeptsAsync(), d => d.Id == t.Id);
        using var raw = InMemoryDb.Raw(_db);
        Assert.Contains(raw.Messages.AsEnumerable(), m => m.Body.Contains("김하나") && m.RecipientUserName == "adm");
    }

    [Fact]
    public async Task 보냄_화면은_직접_친_이메일만_보여_주고_아이디로_치면_이메일을_숨긴다()
    {
        await Signup("without@example.com", false);
        var c = Client();
        await Post(c, "/account/recover", new() { ["Login"] = "without@example.com" });
        var mail = await c.GetStringAsync("/account/recover-sent");
        if (Environment.GetEnvironmentVariable("CB_SCREENS_DIR") is not null) await ScreenDump.Write(mail, "recover-sent");   // 화면 확인용(시안 10 과 나란히)
        Assert.Contains("<b>without@example.com</b>", mail);
        Assert.Contains("주소가 틀렸나요?", mail);
        Assert.Contains("class=\"suf-help\"", mail);   // 안내는 버튼처럼 보이는 상자가 아니다(시안 10)
        var c2 = Client();
        await Post(c2, "/account/recover", new() { ["Login"] = "without" });
        var byId = await c2.GetStringAsync("/account/recover-sent");
        Assert.Contains("<b>가입한 이메일</b>", byId);
        Assert.DoesNotContain("without@example.com", byId);
        // 가입 여부와 상관없이 같은 모양
        var c3 = Client();
        await Post(c3, "/account/recover", new() { ["Login"] = "nobody@example.com" });
        Assert.Contains("<b>nobody@example.com</b>", await c3.GetStringAsync("/account/recover-sent"));
    }

    [Fact]
    public async Task 다시_입력하기로_오면_방금_친_값이_채워진다()
    {
        var c = Client();
        await Post(c, "/account/recover", new() { ["Login"] = "typo@exmaple.com" });
        await c.GetStringAsync("/account/recover-sent");
        var again = await c.GetStringAsync("/account/recover");
        Assert.Contains("value=\"typo@exmaple.com\"", again);
    }

    [Fact]
    public async Task 찾기_화면은_입력한_값에_따라_본인_확인_또는_보냄_화면으로_보낸다()
    {
        await Signup("with@example.com", true);
        await Signup("without@example.com", false);
        var c = Client();
        var a = await Post(c, "/account/recover", new() { ["Login"] = "with@example.com" });
        Assert.Equal("/account/recover-verify", a.Headers.Location!.OriginalString);
        var b = await Post(c, "/account/recover", new() { ["Login"] = "without@example.com" });
        Assert.Equal("/account/recover-sent", b.Headers.Location!.OriginalString);
        var empty = await Post(c, "/account/recover", new() { ["Login"] = " " });
        Assert.Equal(HttpStatusCode.OK, empty.StatusCode);
    }
}
