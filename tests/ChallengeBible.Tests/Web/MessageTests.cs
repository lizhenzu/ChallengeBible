using System.Net;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>
/// 쪽지(ADR 0112, 확정 시안 쪽지 · 쪽지-전체): R-325 1:1 · 읽음 · 각자 지우기, R-326 개선 · 불편(superadmin, 익명이면 신상정보 없음),
/// R-327 전체 쪽지 한 줄 · 대상 · 열 때만 받은 기록 · 취소 · 답장, R-328 이름 찾기(이름 · 부서 · 역할만).
/// </summary>
public partial class MessageTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();
    private readonly Tenant _kids, _elem;
    private readonly Dictionary<string, string> _u = [];

    public MessageTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.RemoveAll<TimeProvider>();
            s.AddSingleton<TimeProvider>(FixedTime.SeoulMorning());
        }));
        _kids = InMemoryDb.SeedTenant(_db, "kids", "KIDS01");
        _elem = InMemoryDb.SeedTenant(_db, "elem", "ELEM01");
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.Tenants.Single(t => t.Id == _kids.Id).Name = "잠실새내교회 유년부";
            raw.Tenants.Single(t => t.Id == _elem.Id).Name = "잠실새내교회 초등부";
            raw.SaveChanges();
        }
        Add("cheolsu", "김철수", _kids, Roles.Participant);
        Add("eunhye", "이은혜", _kids, Roles.Teacher);
        Add("minji", "박민지", _elem, Roles.Participant);
        var sa = InMemoryDb.SeedAccount(_db, "superadmin@example.com", "운영자");
        using (var raw = InMemoryDb.Raw(_db)) { raw.Users.Single(u => u.Id == sa.Id).UserName = "superadmin"; raw.SaveChanges(); }
        InMemoryDb.AddRole(_db, sa.Id, IdentityRoles.SuperAdmin);
        _u["superadmin"] = "superadmin";
        using var r2 = InMemoryDb.Raw(_db);
        foreach (var u in r2.Users) u.PasswordHash = new PasswordHasher<AppUser>().HashPassword(u, "1234");
        r2.SaveChanges();
    }

    /// <summary>1:1 쪽지 한 통(인명 검색 [쪽지]와 같은 서비스 길).</summary>
    private async Task Dm(string from, string to, string body)
    {
        using var scope = _app.Services.CreateScope();
        Assert.Equal(MsgError.None, await scope.ServiceProvider.GetRequiredService<MessageService>().SendAsync(from, to, body, null, CancellationToken.None));
    }

    private void Add(string key, string name, Tenant t, string role)
    {
        var a = InMemoryDb.SeedAccount(_db, key + "@example.com", name);
        InMemoryDb.SeedMembership(_db, t.Id, a.UserName!, MembershipStatus.Approved, role);
        _u[key] = a.UserName!;
    }

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private async Task<HttpClient> Login(string email)
    {
        var c = _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        await c.PostAsync("/account/login", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = TokenRx().Match(await c.GetStringAsync("/account/login")).Groups[1].Value, ["Email"] = email, ["Password"] = "1234",
        }));
        return c;
    }

    private static async Task<HttpResponseMessage> Post(HttpClient c, string page, string url, Dictionary<string, string> form)
    {
        form["__RequestVerificationToken"] = TokenRx().Match(await c.GetStringAsync(page)).Groups[1].Value;
        return await c.PostAsync(url, new FormUrlEncodedContent(form));
    }

    private MessageService Svc(IServiceScope s) => s.ServiceProvider.GetRequiredService<MessageService>();

    [Fact]
    public async Task R325_다른_부서끼리_쪽지를_주고받고_읽음_답장_각자_지우기()
    {
        var cs = await Login("cheolsu@example.com");
        await cs.GetAsync("/kids");
        Assert.Equal(HttpStatusCode.Redirect, (await Post(cs, "/messages/write", "/messages/write", new() { ["To"] = _u["minji"], ["Body"] = "민지야 안녕!" })).StatusCode);   // R-377: 학생도 쓰기 화면에서 다른 부서 사람에게 먼저 개인쪽지를 보낸다
        long id;
        using (var raw = InMemoryDb.Raw(_db)) { var m = raw.Messages.Single(); id = m.Id; Assert.Equal((MessageKinds.Direct, _u["cheolsu"], _u["minji"], "유년부 · 학생"), (m.Kind, m.SenderUserName, m.RecipientUserName, m.SenderLabel ?? "")); }
        var sent = await cs.GetStringAsync($"/messages/c/{id}");   // 대화 화면(R-380)
        Assert.Contains("안 읽음", sent);

        var mj = await Login("minji@example.com");
        var mjHome = await (await mj.GetAsync("/elem")).Content.ReadAsStringAsync();
        Assert.Contains("새 쪽지 1개가 왔어요", mjHome);   // 로그인할 때 한 번 — 띠 + 팝업(확정 시안 쪽지-팝업)
        Assert.Contains("data-mpop", mjHome);
        Assert.Contains("민지야 안녕!", mjHome);   // 팝업 미리 보기
        if (Environment.GetEnvironmentVariable("CB_SCREENS_DIR") is not null) await ScreenDump.Write(mjHome, "48-부서홈-새쪽지띠-접수대");
        var again = await mj.GetStringAsync("/elem");
        Assert.DoesNotContain("새 쪽지 1개가 왔어요", again);
        Assert.DoesNotContain("data-mpop", again);
        if (Environment.GetEnvironmentVariable("CB_SCREENS_DIR") is not null) await ScreenDump.Write(await mj.GetStringAsync("/messages"), "49-받은쪽지");
        var inbox1 = await mj.GetStringAsync("/messages"); Assert.True(Regex.IsMatch(inbox1, @"대화\s*<em>1</em>"), inbox1.Substring(inbox1.IndexOf("대화"), 160));      // 안 읽은 1(받은 쪽지 탭 — 머리말은 ☰ 메뉴 머리말이라 ✉ 뱃지가 없다, 2026-11-21)
        var read = await mj.GetStringAsync($"/messages/c/{id}");   // 개인쪽지는 대화 화면으로(R-380)
        Assert.Contains("민지야 안녕!", read);
        Assert.Equal($"/messages/c/{id}", (await mj.GetAsync($"/messages/{id}")).Headers.Location!.OriginalString);   // 예전 주소는 대화로 이어진다
        if (Environment.GetEnvironmentVariable("CB_SCREENS_DIR") is not null) await ScreenDump.Write(read, "50-쪽지읽기");
        Assert.Contains("답장", read);
        Assert.Contains("· 읽음", await cs.GetStringAsync($"/messages/c/{id}"));
        Assert.Equal(HttpStatusCode.NotFound, (await (await Login("eunhye@example.com")).GetAsync($"/messages/{id}")).StatusCode);   // 남의 쪽지는 못 연다

        Assert.Equal(HttpStatusCode.Redirect, (await Post(mj, "/messages/write?reply=" + id, "/messages/write", new() { ["To"] = _u["cheolsu"], ["Reply"] = id.ToString(), ["Body"] = "철수 안녕~" })).StatusCode);
        await Post(mj, $"/messages/c/{id}?ask=delete&mid={id}", "/messages?handler=Delete", new() { ["id"] = id.ToString(), ["box"] = "in" });
        Assert.DoesNotContain("민지야 안녕!", await mj.GetStringAsync("/messages"));
        Assert.Contains("민지야 안녕!", await cs.GetStringAsync($"/messages/c/{id}"));      // 상대 쪽지함에는 남는다
        Assert.Contains("철수 안녕~", await cs.GetStringAsync("/messages"));

        // 로그인 다시 안 해도 새 쪽지가 오면 홈을 새로 열 때(F5) 팝업 한 번 — 같은 쪽지로는 다시 안 뜬다(2026-11-17 사용자)
        Assert.DoesNotContain("data-mpop", await mj.GetStringAsync("/elem"));
        await Dm(_u["cheolsu"], _u["minji"], "또 왔어요");
        var f5 = await mj.GetStringAsync("/elem");
        Assert.Contains("data-mpop", f5);
        Assert.Contains("또 왔어요", f5);
        Assert.DoesNotContain("data-mpop", await mj.GetStringAsync("/elem"));
        Assert.Contains("data-mpop-snooze=\"3\"", f5);   // [다음에 · 3일 후 · 1주일 후]
        Assert.DoesNotContain(">닫기<", f5);

        // [3일 후]: 그 날까지 새 쪽지가 와도 팝업 · 띠가 안 뜬다(오늘 = 2027-01-05)
        var req = new HttpRequestMessage(HttpMethod.Get, "/elem");
        await Dm(_u["cheolsu"], _u["minji"], "세 번째");
        req.Headers.Add("Cookie", $"{MsgPopup.SnoozeCookie}={Uri.EscapeDataString(_u["minji"])}:2027-01-08");
        var snoozed = await (await mj.SendAsync(req)).Content.ReadAsStringAsync();
        Assert.DoesNotContain("data-mpop", snoozed);
        Assert.DoesNotContain("class=\"ms-band\"", snoozed);
    }

    [Fact]
    public async Task R326_개선_쪽지는_superadmin_에게_익명이면_보낸_사람_정보가_없다()
    {
        var cs = await Login("cheolsu@example.com");
        await cs.GetAsync("/kids");
        var home = await cs.GetStringAsync("/kids");
        Assert.Contains("<footer class=\"lf-foot\">", home); Assert.Contains("href=\"/kids/feedback\"", home);   // 홈은 상자 하나(2026-11-17 사용자) — 입력은 따로
        Assert.DoesNotContain("name=\"anon\"", home);
        var fb = await cs.GetStringAsync("/kids/feedback");
        Assert.Contains("개선사항 · 불편사항 접수", fb);
        Assert.Contains("실명과 연락처를 함께", fb);
        Assert.Contains("name=\"back\" value=\"/kids/feedback\"", fb);
        var sent = await Post(cs, "/kids/feedback", "/messages?handler=Feedback", new() { ["tid"] = _kids.Id.ToString(), ["body"] = "퀴즈가 너무 어려워요", ["anon"] = "true", ["back"] = "/kids/feedback" });
        Assert.Equal("/kids/feedback#fbT", sent.Headers.Location?.OriginalString);   // 보낸 뒤 같은 화면 위에 알림
        Assert.Contains("익명으로 보냈어요", await cs.GetStringAsync("/kids/feedback"));
        await Post(cs, "/kids/feedback", "/messages?handler=Feedback", new() { ["tid"] = _elem.Id.ToString(), ["body"] = "남의 부서 이름", ["anon"] = "true", ["back"] = "/kids" });   // 내 부서가 아니면 부서도 안 남김
        await Post(cs, "/kids/feedback", "/messages?handler=Feedback", new() { ["tid"] = _kids.Id.ToString(), ["body"] = "글자가 작아요 010-1234", ["anon"] = "false", ["back"] = "/kids" });
        using (var raw = InMemoryDb.Raw(_db))
        {
            var anon = raw.Messages.Single(m => m.Body == "퀴즈가 너무 어려워요");
            Assert.Equal((MessageKinds.Feedback, (string?)null, "superadmin", "유년부"), (anon.Kind, anon.SenderUserName, anon.RecipientUserName, anon.SenderLabel ?? ""));
            Assert.DoesNotContain("김철수", anon.SenderLabel ?? "");
            var other = raw.Messages.Single(m => m.Body == "남의 부서 이름");
            Assert.Null(other.SenderTenantId);
            Assert.Equal(_u["cheolsu"], raw.Messages.Single(m => m.Body.StartsWith("글자가")).SenderUserName);
        }
        var sa = await Login("superadmin@example.com");
        var first = await sa.GetAsync("/platform");   // 할 일이 있으면 할 일 화면으로 먼저(R-309)
        var plat = first.StatusCode == HttpStatusCode.OK ? await first.Content.ReadAsStringAsync() : await sa.GetStringAsync("/platform");
        Assert.Contains("data-mpop", plat);                 // 플랫폼 홈에서도 로그인 후 한 번 팝업(2026-11-17 사용자)
        Assert.Contains("새 쪽지 3개가 왔어요", plat);
        Assert.DoesNotContain("data-mpop", await sa.GetStringAsync("/platform"));
        var inbox = await sa.GetStringAsync("/messages/alerts");   // 개선 쪽지는 알림으로(R-380)
        Assert.Contains("익명", inbox);
        Assert.Contains("김철수", inbox);
        Assert.DoesNotContain(">익명 쪽지라", inbox);
        if (Environment.GetEnvironmentVariable("CB_SCREENS_DIR") is not null) await ScreenDump.Write(inbox, "51-superadmin-받은쪽지");
        Assert.DoesNotContain("퀴즈가 너무 어려워요", await cs.GetStringAsync("/messages"));   // 익명은 누가 보냈는지 남지 않아 보낸 쪽지함에도 없다
    }

    [Fact]
    public async Task R327_전체_쪽지는_한_줄이고_열_때만_받은_기록_대상_부서_취소_답장()
    {
        using var scope = _app.Services.CreateScope();
        var svc = Svc(scope);
        Assert.Equal(MsgError.NotAllowed, await svc.BroadcastAsync(_u["cheolsu"], [], "학생은 못 보냄"));
        Assert.Equal(MsgError.None, await svc.BroadcastAsync("superadmin", [_kids.Id], "유년부 성탄 행사 안내"));
        Assert.Equal(MsgError.None, await svc.BroadcastAsync("superadmin", [], "모두에게"));
        using (var raw = InMemoryDb.Raw(_db))
        {
            Assert.Equal(2, raw.Messages.Count(m => m.Kind == MessageKinds.Broadcast));   // 받는 사람이 몇 명이어도 쪽지는 한 줄
            Assert.Empty(raw.MessageReceipts);                                           // 아무도 안 열면 받은 기록도 없다
        }
        Assert.Equal(2, await svc.UnreadAsync(_u["cheolsu"]));
        Assert.Equal(1, await svc.UnreadAsync(_u["minji"]));                             // 초등부는 유년부 안내를 못 받는다
        var kidsMsg = (await svc.InboxAsync(_u["cheolsu"])).Single(r => r.Body.StartsWith("유년부"));
        Assert.Equal(("유년부", "플랫폼 관리자"), (kidsMsg.Target, kidsMsg.Who));
        Assert.Null(await svc.OpenAsync(_u["minji"], kidsMsg.Id));
        await svc.OpenAsync(_u["cheolsu"], kidsMsg.Id);
        await svc.OpenAsync(_u["cheolsu"], kidsMsg.Id);
        using (var raw = InMemoryDb.Raw(_db)) Assert.Single(raw.MessageReceipts);   // 열 때 한 줄, 다시 열어도 그대로
        Assert.Equal(1, await svc.UnreadAsync(_u["cheolsu"]));
        Assert.Equal(MsgError.None, await svc.SendAsync(_u["cheolsu"], "superadmin", "감사합니다", kidsMsg.Id));   // 전체 쪽지에도 답장
        var sent = (await svc.SentAsync("superadmin")).Single(r => r.Id == kidsMsg.Id);
        Assert.Equal((1, 2, 1), (sent.ReadCount, sent.Total, sent.Replies));              // 유년부 2명 중 1명 읽음 · 답장 1
        var sa = await Login("superadmin@example.com");
        Assert.Contains("보내기 취소", await sa.GetStringAsync("/messages?tab=group"));
        if (Environment.GetEnvironmentVariable("CB_SCREENS_DIR") is not null) await ScreenDump.Write(await sa.GetStringAsync("/messages?tab=group"), "53-보낸쪽지-전체");
        var w = await sa.GetStringAsync("/messages/write?Mode=group");
        Assert.Contains("전체 선택", w);   // R-377: 플랫폼 관리자 단체쪽지는 체크한 부서에만
        if (Environment.GetEnvironmentVariable("CB_SCREENS_DIR") is not null) await ScreenDump.Write(w, "54-전체쪽지쓰기");

        Assert.Equal(MsgError.NotAllowed, await svc.CancelAsync(_u["cheolsu"], kidsMsg.Id));
        Assert.Equal(MsgError.None, await svc.CancelAsync("superadmin", kidsMsg.Id));
        Assert.DoesNotContain(await svc.InboxAsync(_u["cheolsu"]), r => r.Id == kidsMsg.Id);   // 모두에게서 사라진다
        Assert.Contains(await svc.InboxAsync("superadmin"), r => r.Body == "감사합니다");          // 답장은 남는다

        var all = (await svc.InboxAsync(_u["minji"])).Single();
        await svc.DeleteAsync(_u["minji"], all.Id);
        Assert.Empty(await svc.InboxAsync(_u["minji"]));
        Assert.Contains(await svc.InboxAsync(_u["cheolsu"]), r => r.Id == all.Id);              // 지우기는 나만
        var late = InMemoryDb.SeedAccount(_db, "late@example.com", "늦게옴");
        InMemoryDb.SeedMembership(_db, _elem.Id, late.UserName!, MembershipStatus.Approved, Roles.Participant);
        Assert.Contains(await svc.InboxAsync(late.UserName!), r => r.Id == all.Id);             // 나중에 들어온 사람에게도
    }

    [Fact]
    public async Task R359_쓰기는_단체쪽지_교사만_부서_전체에게_답장은_보낸_선생님에게만()
    {
        var cs = await Login("cheolsu@example.com");
        var student = await cs.GetStringAsync("/messages/write");
        Assert.Contains("id=\"ms-w\"", student);   // 학생도 쓰기 칸이 있다(개인쪽지)
        Assert.Contains("이름 찾기", student);
        Assert.DoesNotContain("단체쪽지", student);   // 학생 화면에는 단체쪽지 문구 · 버튼이 없다
        var inboxStu = await cs.GetStringAsync("/messages");
        Assert.Contains("쪽지 쓰기</a>", inboxStu);   // 모든 역할 「쪽지 쓰기」(2026-12-01 용어 통일)
        Assert.DoesNotContain("쪽지 보내기", inboxStu);
        Assert.DoesNotContain("단체쪽지</a>", inboxStu);   // 학생은 받은 단체쪽지가 없으면 단체쪽지 탭도 없다
        Assert.DoesNotContain("단체쪽지 쓰기", inboxStu);
        Assert.NotEqual(HttpStatusCode.Redirect, (await Post(cs, "/messages/write", "/messages/write", new() { ["Mode"] = "group", ["Tid"] = _kids.Id.ToString(), ["Body"] = "학생이 단체쪽지" })).StatusCode);   // 서버도 막는다
        using (var raw0 = InMemoryDb.Raw(_db)) Assert.Empty(raw0.Messages);

        var t = await Login("eunhye@example.com");
        Assert.Contains("쪽지 쓰기</a>", await t.GetStringAsync("/messages"));
        var w = System.Net.WebUtility.HtmlDecode(await t.GetStringAsync("/messages/write?Mode=group"));
        Assert.Contains("단체쪽지와 개인쪽지를 보낼 수 있어요", w);
        Assert.Contains("내 부서 전체", w);
        Assert.Equal(HttpStatusCode.Redirect, (await Post(t, "/messages/write", "/messages/write", new() { ["Mode"] = "group", ["Tid"] = _kids.Id.ToString(), ["Body"] = "이번 주 예배는 9시예요" })).StatusCode);
        long id;
        using (var raw = InMemoryDb.Raw(_db)) { var m = raw.Messages.Single(); id = m.Id; Assert.Equal((MessageKinds.Broadcast, _u["eunhye"]), (m.Kind, m.SenderUserName)); Assert.Equal(_kids.Id, raw.MessageTargets.Single().TenantId); }
        var inbox = await cs.GetStringAsync("/messages?tab=group");   // 받은 단체쪽지는 단체쪽지 탭(R-380)
        Assert.Contains("이번 주 예배는 9시예요", inbox);
        Assert.Contains("<span class=\"mt-chip\">단체쪽지</span>", inbox);   // 받은 목록 "단체" 꼬리표
        Assert.DoesNotContain("이번 주 예배는 9시예요", await (await Login("minji@example.com")).GetStringAsync("/messages?tab=group"));   // 다른 부서에는 안 간다
        Assert.NotEqual(HttpStatusCode.Redirect, (await Post(t, "/messages/write", "/messages/write", new() { ["Mode"] = "group", ["Tid"] = _elem.Id.ToString(), ["Body"] = "남의 부서" })).StatusCode);   // 내 부서만

        // 답장은 보낸 선생님에게만
        Assert.Equal(HttpStatusCode.Redirect, (await Post(cs, $"/messages/write?reply={id}", "/messages/write", new() { ["Reply"] = id.ToString(), ["To"] = _u["minji"], ["Body"] = "네 선생님!" })).StatusCode);
        using (var raw = InMemoryDb.Raw(_db)) Assert.Equal(_u["eunhye"], raw.Messages.Single(m => m.Body == "네 선생님!").RecipientUserName);   // To 를 바꿔도 보낸 사람에게

        // 보낸 선생님은 [보내기 취소]
        await Post(t, $"/messages?tab=group&ask=cancel&aid={id}", "/messages?handler=Cancel", new() { ["id"] = id.ToString() });
        Assert.DoesNotContain("이번 주 예배는 9시예요", await cs.GetStringAsync("/messages"));
    }

    [Fact]
    public async Task R329_R340_회원_가입과_부서_참여는_superadmin_에게_자동_알림_쪽지()
    {
        using (var raw = InMemoryDb.Raw(_db)) { foreach (var t in raw.Tenants) t.JoinListed = true; raw.SaveChanges(); }
        var c = _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        var tok = TokenRx().Match(await c.GetStringAsync("/account/signup")).Groups[1].Value;
        var r = await c.PostAsync("/account/signup", new FormUrlEncodedContent(new Dictionary<string, string>
        { ["__RequestVerificationToken"] = tok, ["DisplayName"] = "새친구", ["Email"] = "newbie@example.com", ["Password"] = "abcd1234!", ["PasswordConfirm"] = "abcd1234!" }));
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        await Post(c, "/account/onboard", "/account/onboard?handler=Next", new() { ["TenantId"] = _kids.Id.ToString(), ["RoleKind"] = SignupRoleKind.Student });
        using (var raw = InMemoryDb.Raw(_db))
        {
            var sys = raw.Messages.Where(m => m.Kind == MessageKinds.System).OrderBy(m => m.Id).ToList();
            Assert.Equal(2, sys.Count);
            Assert.All(sys, m => Assert.Equal(("superadmin", (string?)null), (m.RecipientUserName, m.SenderUserName)));
            Assert.Contains("새 회원 가입 · 새친구", sys[0].Body);
            Assert.Contains("새친구님이 유년부에 들어왔어요 · 학생", sys[1].Body);   // R-340 승인 없이 바로 · 통보만
        }
        var sa = await Login("superadmin@example.com");
        var inbox = await sa.GetStringAsync("/messages/alerts");   // 자동 알림은 알림으로(R-380)
        Assert.Contains("도전!!!성경말씀", inbox);
        var id = InMemoryDb.Raw(_db).Messages.First(m => m.Kind == MessageKinds.System).Id;
        Assert.DoesNotContain(">답장<", await sa.GetStringAsync($"/messages/{id}"));   // 자동 알림은 답장 없음
    }

    /// <summary>R-340(2026-11-20 사용자): 부서 참여는 승인 없이 바로 — 그 부서 늘 관리자(ADR 0197)와 플랫폼 관리자에게만 통보 쪽지가 가고, 다른 부서 관리자 · 일반 교사는 안 받는다.</summary>
    [Fact]
    public async Task R340_부서_참여는_바로_되고_그_부서_관리자와_플랫폼_관리자에게_통보()
    {
        Add("kadmin", "유년관리", _kids, Roles.Teacher);
        Add("eadmin", "초등관리", _elem, Roles.Teacher);
        Add("klead", "유년부장", _kids, Roles.Teacher);   // 역할로 관리자가 된 사람(부장)
        using (var raw = InMemoryDb.Raw(_db))
        {
            foreach (var (k, code) in new[] { ("kadmin", UserRole.AdminCode), ("eadmin", UserRole.AdminCode), ("klead", "T1005") })
            {
                var id = raw.Users.Single(u => u.UserName == _u[k]).Id;
                raw.DeptRoles.IgnoreQueryFilters().Single(d => d.UserId == id).RoleCode = code;
            }
            foreach (var u in raw.Users) u.PasswordHash ??= new PasswordHasher<AppUser>().HashPassword(u, "1234");
            foreach (var t in raw.Tenants) t.JoinListed = true;
            raw.SaveChanges();
        }
        foreach (var k in new[] { "kadmin", "eadmin", "klead" }) InMemoryDb.AddRole(_db, InMemoryDb.Raw(_db).Users.Single(u => u.UserName == _u[k]).Id, IdentityRoles.Admin);

        var c = _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        var tok = TokenRx().Match(await c.GetStringAsync("/account/signup")).Groups[1].Value;
        await c.PostAsync("/account/signup", new FormUrlEncodedContent(new Dictionary<string, string>
        { ["__RequestVerificationToken"] = tok, ["DisplayName"] = "새친구", ["Email"] = "newbie2@example.com", ["Password"] = "abcd1234!", ["PasswordConfirm"] = "abcd1234!" }));
        var r = await Post(c, "/account/onboard", "/account/onboard?handler=Next", new() { ["TenantId"] = _kids.Id.ToString(), ["RoleKind"] = SignupRoleKind.Student });
        Assert.Equal("/account/done", r.Headers.Location!.OriginalString);   // 부서 고르기는 한 화면(2026-12-18) — 완료 화면 다음 그 부서

        using var after = InMemoryDb.Raw(_db);
        var me = after.Users.Single(u => u.Email == "newbie2@example.com");
        Assert.Equal(_kids.Id, after.DeptRoles.Single(d => d.UserId == me.Id).TenantId);   // 승인 없이 바로 소속
        var to = after.Messages.Where(m => m.Kind == MessageKinds.System && m.Body.Contains("유년부에 들어왔어요")).Select(m => m.RecipientUserName).ToList();
        Assert.Contains(_u["kadmin"], to);
        Assert.Contains("superadmin", to);
        Assert.DoesNotContain(_u["eadmin"], to);   // 다른 부서 관리자는 안 받는다
        Assert.DoesNotContain(_u["eunhye"], to);   // 관리자 아닌 교사도 안 받는다
        Assert.DoesNotContain(_u["klead"], to);   // 역할로 관리자가 된 사람은 안 받는다(ADR 0197)
    }

    // R-358: 인명 검색 — 교사 · 관리자만, 유년부 /AddressBook 과 같은 검색 · 쪽지

    [Fact]
    public async Task R358_인명_검색은_교사만_2글자부터_이_부서_사람을_찾고_한_사람에게_쪽지()
    {
        var cs = await Login("cheolsu@example.com");
        Assert.Equal(HttpStatusCode.NotFound, (await cs.GetAsync("/kids/people")).StatusCode);   // 학생은 못 본다(개인정보)
        Assert.DoesNotContain("href=\"/kids/people\"", await cs.GetStringAsync("/kids"));

        var t = await Login("eunhye@example.com");
        var page = await t.GetStringAsync("/kids/people");
        Assert.Contains("이름 또는 아이디 (2글자부터)", page);
        Assert.Contains("/js/people.", page);
        Assert.Contains("href=\"/kids/people\"", await t.GetStringAsync("/kids/office"));   // 행정업무 화면(2026-11-25)

        Assert.Contains("\"items\":[]", await t.GetStringAsync("/kids/people?handler=Search&q=" + Uri.EscapeDataString("철")));   // 1글자는 빈 결과
        var hit = Regex.Unescape(await t.GetStringAsync("/kids/people?handler=Search&q=" + Uri.EscapeDataString("김철")));   // JSON 의 \uXXXX 를 풀어서
        Assert.Contains("\"fullName\":\"김철수\"", hit);
        Assert.Contains($"\"userName\":\"{_u["cheolsu"]}\"", hit);
        Assert.Contains("\"student\":true", hit);
        Assert.DoesNotContain("박민지", Regex.Unescape(await t.GetStringAsync("/kids/people?handler=Search&q=" + Uri.EscapeDataString("박민"))));   // 다른 부서 사람은 안 나온다

        var form = new Dictionary<string, string> { ["ToUserName"] = _u["cheolsu"], ["MessageText"] = "철수야 잘 지내지?" };
        var r = await Post(t, "/kids/people", "/kids/people?handler=Send", form);
        Assert.Contains("\"ok\":true", await r.Content.ReadAsStringAsync());
        using (var raw = InMemoryDb.Raw(_db)) Assert.Equal((MessageKinds.Direct, _u["eunhye"], _u["cheolsu"]), raw.Messages.Where(m => m.Body == "철수야 잘 지내지?").Select(m => new { m.Kind, m.SenderUserName, m.RecipientUserName }).AsEnumerable().Select(m => (m.Kind, m.SenderUserName!, m.RecipientUserName!)).Single());
        var other = await Post(t, "/kids/people", "/kids/people?handler=Send", new() { ["ToUserName"] = _u["minji"], ["MessageText"] = "다른 부서" });
        Assert.Contains("\"ok\":false", await other.Content.ReadAsStringAsync());   // 이 부서 명부의 계정에게만
        var big = await Post(t, "/kids/people", "/kids/people?handler=Send", new() { ["ToUserName"] = _u["cheolsu"], ["MessageText"] = new string('가', 501) });
        Assert.Contains("\"ok\":false", await big.Content.ReadAsStringAsync());   // 500자까지
    }

    // R-360: 쪽지 화면은 ☰ 메뉴 머리말 · 읽기 버튼 오른쪽 [나만 삭제] · 보낸 사람 [보내기 취소](확인 상자)

    [Fact]
    public async Task R360_쪽지_읽기는_나만_삭제와_보내기_취소_버튼이고_머리말은_메뉴판이다()
    {
        var t = await Login("eunhye@example.com");
        await Post(t, "/messages/write", "/messages/write", new() { ["Mode"] = "group", ["Tid"] = _kids.Id.ToString(), ["Body"] = "취소할 단체쪽지" });
        long id; using (var raw = InMemoryDb.Raw(_db)) id = raw.Messages.Single().Id;

        var mine = await t.GetStringAsync($"/messages/{id}");
        Assert.Contains("class=\"mt-bar\"", mine);   // 청록 머리띠(2026-12-01 시안)
        Assert.Contains("<h1 class=\"mt-cur\" aria-current=\"page\">단체쪽지</h1>", mine);   // 읽기 화면 경로 「쪽지함 › 단체쪽지」(2026-12-01)
        Assert.Contains(">목록</a>", mine);
        Assert.Contains($"href=\"/messages/{id}?ask=delete\">나만 삭제</a>", mine);   // 카드 안 [나만 삭제] 버튼(2026-12-01)
        Assert.Contains($"href=\"/messages/{id}?ask=cancel\">보내기 취소</a>", mine);   // [보내기 취소]
        Assert.DoesNotContain("내 보낸 쪽지함에서도 지울까요?", mine);   // 누르기 전에는 팝업이 없다

        var ask = await t.GetStringAsync($"/messages/{id}?ask=cancel");
        Assert.Contains("이 단체쪽지를 취소할까요?", ask);
        Assert.Contains("취소하고 나도 삭제", ask);
        Assert.Contains("취소만 하기", ask);
        var del = await t.GetStringAsync($"/messages/{id}?ask=delete");
        Assert.Contains("이 쪽지를 나만 삭제할까요?", del);
        Assert.Contains("내 쪽지함에서만 지워져요", del);

        var cs = await Login("cheolsu@example.com");   // 받은 학생: 목록 · 삭제 · 답장만(보내기 취소 없음)
        var got = await cs.GetStringAsync($"/messages/{id}");
        Assert.Contains(">나만 삭제</a>", got);
        Assert.Contains(">답장</a>", got);
        Assert.DoesNotContain("보내기 취소", got);
        Assert.DoesNotContain("이 단체쪽지를 취소할까요?", await cs.GetStringAsync($"/messages/{id}?ask=cancel"));   // 남의 쪽지는 취소 팝업이 없다

        // 보낸 쪽지함 목록에도 같은 버튼 · 팝업
        var sent = await t.GetStringAsync("/messages?tab=group");
        Assert.Contains($"ask=cancel&aid={id}\">보내기 취소</a>", sent.Replace("&amp;", "&"));
        Assert.Contains("취소만 하기", (await t.GetStringAsync($"/messages?tab=group&ask=cancel&aid={id}")));
        Assert.DoesNotContain("취소만 하기", await cs.GetStringAsync($"/messages?tab=group&ask=cancel&aid={id}"));

        await Post(t, $"/messages/{id}?ask=cancel", "/messages?handler=Cancel", new() { ["id"] = id.ToString() });
        var after = await t.GetStringAsync($"/messages/{id}");
        Assert.Contains("보내기를 취소했어요", after);
        Assert.DoesNotContain("ask=cancel", after);   // 취소한 뒤에는 취소 버튼이 없다
        Assert.Contains("?ask=delete", after);   // 삭제는 남아 있다
        Assert.DoesNotContain("취소할 단체쪽지", await cs.GetStringAsync("/messages"));

        // 「취소하고 삭제도 하기」: 취소 + 내 보낸 쪽지함에서도 지움
        await Post(t, "/messages/write", "/messages/write", new() { ["Mode"] = "group", ["Tid"] = _kids.Id.ToString(), ["Body"] = "둘 다 지울 단체쪽지" });
        long id2; using (var raw = InMemoryDb.Raw(_db)) id2 = raw.Messages.Single(m => m.Body == "둘 다 지울 단체쪽지").Id;
        await Post(t, $"/messages?tab=group&ask=cancel&aid={id2}", "/messages?handler=Cancel", new() { ["id"] = id2.ToString(), ["del"] = "true" });
        using (var raw = InMemoryDb.Raw(_db)) { var m = raw.Messages.Single(x => x.Id == id2); Assert.True(m.CanceledUtc is not null && m.SenderDeleted); }
        Assert.DoesNotContain("둘 다 지울 단체쪽지", await t.GetStringAsync("/messages?tab=group"));
    }

    // R-360(2026-12-22 운영 오류): 읽기 화면에서 지운 뒤 방금 지운 쪽지 주소로 돌아가 404 가 되던 것 — 원래 목록으로 간다

    /// <summary>읽기 화면의 확인 상자를 실제로 보내듯(back 은 화면에 있는 값) 누르고 도착 주소를 돌려준다.</summary>
    private static async Task<string> PressAsk(HttpClient c, long id, string ask, string handler, Dictionary<string, string> form)
    {
        var page = $"/messages/{id}?ask={ask}";
        form["id"] = id.ToString();
        form["back"] = Regex.Match(await c.GetStringAsync(page), "name=\"back\" value=\"([^\"]+)\"").Groups[1].Value;
        Assert.Equal($"/messages/{id}", form["back"]);
        var res = await Post(c, page, "/messages?handler=" + handler, form);
        Assert.Equal(HttpStatusCode.Redirect, res.StatusCode);
        return res.Headers.Location!.OriginalString;
    }

    private async Task<long> GroupNote(HttpClient t, string body)
    {
        await Post(t, "/messages/write", "/messages/write", new() { ["Mode"] = "group", ["Tid"] = _kids.Id.ToString(), ["Body"] = body });
        using var raw = InMemoryDb.Raw(_db);
        return raw.Messages.Single(m => m.Body == body).Id;
    }

    [Fact]
    public async Task R360_받은_단체쪽지를_읽기_화면에서_나만_삭제하면_단체쪽지_목록으로_간다()
    {
        var t = await Login("eunhye@example.com");
        var id = await GroupNote(t, "지울 단체쪽지");
        await GroupNote(t, "남길 단체쪽지");
        var cs = await Login("cheolsu@example.com");
        var to = await PressAsk(cs, id, "delete", "Delete", new() { ["box"] = "in" });
        Assert.Equal("/messages?tab=group", to);
        var list = await cs.GetStringAsync(to);
        Assert.Contains("지웠어요. 내 쪽지함에서만 지워졌어요.", list);
        Assert.DoesNotContain("지울 단체쪽지", list);
        Assert.Contains("남길 단체쪽지", list);
        Assert.Contains("지울 단체쪽지", await t.GetStringAsync("/messages?tab=group"));   // 보낸 사람에게는 남는다
    }

    [Fact]
    public async Task R360_보낸_단체쪽지는_취소하고_삭제하면_목록으로_취소만_하면_읽기_화면으로_간다()
    {
        var t = await Login("eunhye@example.com");
        var id = await GroupNote(t, "취소하고 지울 단체쪽지");
        var to = await PressAsk(t, id, "cancel", "Cancel", new() { ["del"] = "true" });
        Assert.Equal("/messages?tab=group", to);
        var list = await t.GetStringAsync(to);
        Assert.Contains("내 쪽지함에서도 지웠어요.", list);
        Assert.DoesNotContain("취소하고 지울 단체쪽지", list);

        var id2 = await GroupNote(t, "취소만 할 단체쪽지");
        to = await PressAsk(t, id2, "cancel", "Cancel", new() { ["del"] = "false" });
        Assert.Equal($"/messages/{id2}", to);
        Assert.Contains("보내기를 취소했어요", await t.GetStringAsync(to));
    }

    [Fact]
    public async Task R360_지운_쪽지의_확인_주소를_다시_열면_쪽지함으로_가고_ask_없는_주소는_404()
    {
        var t = await Login("eunhye@example.com");
        var id = await GroupNote(t, "다시 열 단체쪽지");
        var cs = await Login("cheolsu@example.com");
        await PressAsk(cs, id, "delete", "Delete", new() { ["box"] = "in" });
        foreach (var ask in new[] { "delete", "cancel" })
        {
            var res = await cs.GetAsync($"/messages/{id}?ask={ask}");
            Assert.Equal(HttpStatusCode.Redirect, res.StatusCode);
            Assert.Equal("/messages", res.Headers.Location!.OriginalString);
        }
        Assert.Equal(HttpStatusCode.NotFound, (await cs.GetAsync($"/messages/{id}")).StatusCode);
    }

    [Fact]
    public async Task R360_받은_개선_쪽지를_읽기_화면에서_지우면_알림으로_가고_안내가_보인다()
    {
        var cs = await Login("cheolsu@example.com");
        await Post(cs, "/kids/feedback", "/messages?handler=Feedback", new() { ["tid"] = _kids.Id.ToString(), ["body"] = "글자가 작아요", ["anon"] = "false", ["back"] = "/kids" });
        long id; using (var raw = InMemoryDb.Raw(_db)) id = raw.Messages.Single(m => m.Body == "글자가 작아요").Id;
        var sa = await Login("superadmin@example.com");
        var to = await PressAsk(sa, id, "delete", "Delete", new() { ["box"] = "in" });
        Assert.Equal("/messages/alerts", to);
        var list = await sa.GetStringAsync(to);
        Assert.Contains("지웠어요. 내 쪽지함에서만 지워졌어요.", list);
        Assert.DoesNotContain("글자가 작아요", list);

        Assert.Equal("/messages", await PressAsk(cs, id, "delete", "Delete", new() { ["box"] = "sent" }));   // 보낸 개선 쪽지는 대화 목록에 있던 것
        Assert.Contains("지웠어요. 내 쪽지함에서만 지워졌어요.", await cs.GetStringAsync("/messages"));
    }
}
