using System.Net;
using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;

namespace ChallengeBible.Tests.Web;

/// <summary>R-421 성경미션 하루 기록 삭제(ADR 0186).</summary>
public class MissionDayDeleteTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();
    private readonly Tenant _kids;
    private readonly string _op, _kid, _other, _admin;
    private static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(9));
    private static readonly string D = Today.ToString("yyyy-MM-dd");

    public MissionDayDeleteTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
        }));
        _kids = InMemoryDb.SeedTenant(_db, "jamsil-kids", "JSKIDS");
        _op = InMemoryDb.SeedAccount(_db, "operator@example.com", "운영자").UserName!;
        _kid = InMemoryDb.SeedAccount(_db, "minjun@example.com", "김민준").UserName!;
        _other = InMemoryDb.SeedAccount(_db, "seoyeon@example.com", "이서연").UserName!;
        _admin = InMemoryDb.SeedAccount(_db, "admin@example.com", "부서장").UserName!;
        InMemoryDb.SeedMembership(_db, _kids.Id, _kid, MembershipStatus.Approved, Roles.Participant);
        InMemoryDb.SeedMembership(_db, _kids.Id, _other, MembershipStatus.Approved, Roles.Participant);
        InMemoryDb.SeedMembership(_db, _kids.Id, _admin, MembershipStatus.Approved, Roles.Teacher, Roles.TenantAdmin);
        using var raw = InMemoryDb.Raw(_db);
        InMemoryDb.AddRole(_db, raw.Users.Single(a => a.UserName == _op).Id, IdentityRoles.SuperAdmin);
        foreach (var u in raw.Users.ToList()) u.PasswordHash = new PasswordHasher<AppUser>().HashPassword(u, "1234");
        foreach (var who in new[] { _kid, _other })
        {
            foreach (var item in new[] { "Word.Me", "Word.Parent", "Prayer.Me", "Quiz.Correct", "Recite" }) Act(raw, who, Today, item);
            Act(raw, who, Today.AddDays(-1), "Word.Me");
            Try(raw, who, Today, 1, false);
            Try(raw, who, Today, 2, true);
            Try(raw, who, Today.AddDays(-1), 1, false);
        }
        raw.SaveChanges();
    }

    private void Act(AppDbContext raw, string who, DateOnly date, string item) => raw.MissionActivities.Add(new MissionActivity
    { TenantId = _kids.Id, UserName = who, MissionDate = date, MissionItem = item, Points = 1, PerformedAt = DateTime.UtcNow, ReciteWeekStart = item == "Recite" ? date : null });

    private void Try(AppDbContext raw, string who, DateOnly date, byte no, bool ok) => raw.QuizAttempts.Add(new QuizAttempt
    { TenantId = _kids.Id, UserName = who, MissionDate = date, QuestionId = 7, AttemptNo = no, IsCorrect = ok, AttemptedAt = DateTime.UtcNow });

    private async Task<T> Run<T>(Func<MissionDayDeleteService, Task<T>> f)
    {
        using var s = _app.Services.CreateScope();
        return await f(s.ServiceProvider.GetRequiredService<MissionDayDeleteService>());
    }

    private async Task<HttpClient> Login(string email)
    {
        var c = _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        var r = await c.PostAsync("/account/login", new FormUrlEncodedContent(new Dictionary<string, string>
        { ["__RequestVerificationToken"] = Token(await c.GetStringAsync("/account/login")), ["Email"] = email, ["Password"] = "1234" }));
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        return c;
    }

    private static string Token(string html) => Regex.Match(html, "name=\"__RequestVerificationToken\"[^>]*value=\"([^\"]+)\"").Groups[1].Value;

    [Fact]
    public async Task R421_고른_항목만_지우고_다른_날과_다른_사람은_그대로다()
    {
        Assert.Equal((2, 2), await Run(s => s.DeleteAsync(_op, _kids.Id, _kid, Today, ["Word.Me", "Quiz.Correct"])));
        using var raw = InMemoryDb.Raw(_db);
        Assert.Equal(["Prayer.Me", "Recite", "Word.Parent"], raw.MissionActivities.Where(a => a.UserName == _kid && a.MissionDate == Today).Select(a => a.MissionItem).ToList().Order());
        Assert.Empty(raw.QuizAttempts.Where(q => q.UserName == _kid && q.MissionDate == Today));        // 오답까지 지워 다시 풀 수 있다
        Assert.Single(raw.QuizAttempts.Where(q => q.UserName == _kid));                                  // 어제 답은 그대로
        Assert.Single(raw.MissionActivities.Where(a => a.UserName == _kid && a.MissionDate != Today));
        Assert.Equal(6, raw.MissionActivities.Count(a => a.UserName == _other));
        Assert.Equal(3, raw.QuizAttempts.Count(q => q.UserName == _other));
        Assert.True(raw.Users.Any(u => u.UserName == _kid));

        var log = raw.AuditLogs.Single(l => l.Action == MissionDayDeleteService.LogAction);
        Assert.Equal((_op, (int?)_kids.Id), (log.ActorUserName, log.TenantId));
        Assert.StartsWith($"account={_kid} 김민준 {Today:yyyy.MM.dd} 말씀", log.Detail);
        Assert.EndsWith("2점", log.Detail);
    }

    [Fact]
    public async Task R421_퀴즈를_남기면_답한_기록도_남고_두_번_지우면_아무_일도_없다()
    {
        Assert.Equal((1, 1), await Run(s => s.DeleteAsync(_op, _kids.Id, _kid, Today, ["Recite"])));
        Assert.Equal((0, 0), await Run(s => s.DeleteAsync(_op, _kids.Id, _kid, Today, ["Recite"])));
        using var raw = InMemoryDb.Raw(_db);
        Assert.Equal(3, raw.QuizAttempts.Count(q => q.UserName == _kid));
        Assert.Single(raw.AuditLogs.Where(l => l.Action == MissionDayDeleteService.LogAction));
    }

    [Fact]
    public async Task R421_오답만_있는_날도_0점_줄로_나오고_지울_수_있다()
    {
        using (var raw = InMemoryDb.Raw(_db)) { Try(raw, _kid, Today.AddDays(-3), 1, false); raw.SaveChanges(); }
        var line = Assert.Single((await Run(s => s.DayAsync(_op, _kids.Id, _kid, Today.AddDays(-3)))));
        Assert.Equal(("퀴즈", "오답 1번", 0), (line.Mission, line.Note, line.Points));
        Assert.Equal((1, 0), await Run(s => s.DeleteAsync(_op, _kids.Id, _kid, Today.AddDays(-3), [line.Code])));
    }

    [Fact]
    public async Task R421_두_부서에_같은_날_기록이_있으면_고른_부서_것만_지운다()
    {
        var pre = InMemoryDb.SeedTenant(_db, "jamsil-pre", "JSPRE1");
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.MissionActivities.Add(new MissionActivity { TenantId = pre.Id, UserName = _kid, MissionDate = Today, MissionItem = "Quiz.Correct", Points = 1, PerformedAt = DateTime.UtcNow });
            raw.QuizAttempts.Add(new QuizAttempt { TenantId = pre.Id, UserName = _kid, MissionDate = Today, QuestionId = 7, AttemptNo = 1, IsCorrect = true, AttemptedAt = DateTime.UtcNow });
            raw.SaveChanges();
        }
        Assert.Equal((1, 1), await Run(s => s.DeleteAsync(_op, pre.Id, _kid, Today, ["Quiz.Correct"])));
        using var check = InMemoryDb.Raw(_db);
        Assert.Empty(check.QuizAttempts.Where(q => q.TenantId == pre.Id));
        Assert.Equal(3, check.QuizAttempts.Count(q => q.TenantId == _kids.Id && q.UserName == _kid));
        Assert.Equal(6, check.MissionActivities.Count(a => a.UserName == _kid));
    }

    [Fact]
    public async Task R421_확인은_점수_앞뒤와_선물_점수_모자람을_알린다()
    {
        string[] picks = ["Word.Me", "Word.Parent", "Prayer.Me"];
        var v = await Run(s => s.PreviewAsync(_op, _kids.Id, _other, Today, picks));
        Assert.Equal((3, 3), (v.Points, v.Before - v.After));
        Assert.False(v.GiftShort);
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.GiftPointUses.Add(new GiftPointUse { TenantId = _kids.Id, UserName = _other, Year = (short)Today.Year, GiftId = 1, PointsUsed = 4, CreatedUtc = DateTime.UtcNow });
            raw.SaveChanges();
        }
        Assert.True((await Run(s => s.PreviewAsync(_op, _kids.Id, _other, Today, picks))).GiftShort);
        using var check = InMemoryDb.Raw(_db);
        Assert.Equal(6, check.MissionActivities.Count(a => a.UserName == _other));   // 보기만으로는 지우지 않는다
    }

    [Fact]
    public async Task R421_관리자가_아니거나_다른_부서_관리자면_할_수_없다()
    {
        var pre = InMemoryDb.SeedTenant(_db, "jamsil-pre", "JSPRE1");
        foreach (var (mail, name, role) in new[] { ("far@example.com", "먼관리자", Roles.TenantAdmin), ("teach@example.com", "박교사", Roles.Teacher) })
        {
            var u = InMemoryDb.SeedAccount(_db, mail, name).UserName!;
            InMemoryDb.SeedMembership(_db, role == Roles.Teacher ? _kids.Id : pre.Id, u, MembershipStatus.Approved, role == Roles.Teacher ? [role] : [Roles.Teacher, role]);
            using var set = InMemoryDb.Raw(_db);
            var row = set.Users.Single(a => a.UserName == u);
            row.PasswordHash = new PasswordHasher<AppUser>().HashPassword(row, "1234");
            set.SaveChanges();
            await NoAsync(u);
        }
        await NoAsync(_kid);
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() => Run(s => s.TenantsAsync(_admin, _kid)));   // 부서를 넘나드는 조회는 플랫폼 관리자만
        foreach (var email in new[] { "teach@example.com", "minjun@example.com" })
        {
            var c = await Login(email);
            var roster = await c.GetStringAsync("/jamsil-kids/roster");
            Assert.DoesNotContain("기록 관리", roster);
            Assert.Contains("응원하기", roster);
            Assert.StartsWith("/account/denied", (await c.GetAsync(Url)).Headers.Location!.PathAndQuery);
            var post = await c.PostAsync(Url + "&handler=Delete", new FormUrlEncodedContent([new("__RequestVerificationToken", Token(roster)), new("pick", "Word.Me")]));
            Assert.StartsWith("/account/denied", post.Headers.Location!.PathAndQuery);
        }
        var far = await Login("far@example.com");
        Assert.StartsWith("/account/onboard", (await far.GetAsync(Url)).Headers.Location!.OriginalString);
        using var raw = InMemoryDb.Raw(_db);
        Assert.Equal(6, raw.MissionActivities.Count(a => a.UserName == _kid));

        async Task NoAsync(string who)
        {
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() => Run(s => s.PersonAsync(who, _kids.Id, _kid)));
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() => Run(s => s.MonthAsync(who, _kids.Id, _kid, Today)));
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() => Run(s => s.DayAsync(who, _kids.Id, _kid, Today)));
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() => Run(s => s.PreviewAsync(who, _kids.Id, _kid, Today, ["Word.Me"])));
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() => Run(s => s.DeleteAsync(who, _kids.Id, _kid, Today, ["Word.Me"])));
        }
    }

    [Fact]
    public async Task R422_부서_관리자는_자기_부서_기록만_보고_지운다()
    {
        var pre = InMemoryDb.SeedTenant(_db, "jamsil-pre", "JSPRE1");
        var far = InMemoryDb.SeedAccount(_db, "far@example.com", "먼학생").UserName!;
        InMemoryDb.SeedMembership(_db, pre.Id, far, MembershipStatus.Approved, Roles.Participant);
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.MissionActivities.Add(new MissionActivity { TenantId = pre.Id, UserName = _kid, MissionDate = Today, MissionItem = "Word.Me", Points = 9, PerformedAt = DateTime.UtcNow });
            raw.SaveChanges();
        }
        var c = await Login("admin@example.com");
        var roster = await c.GetStringAsync("/jamsil-kids/roster");
        Assert.Contains("기록 관리", roster);
        Assert.Contains("응원하기", roster);
        Assert.Equal(HttpStatusCode.NotFound, (await c.GetAsync($"/jamsil-kids/roster/records?u={far}")).StatusCode);   // 다른 부서 사람은 이름도 안 보인다
        Assert.Contains("참여자로 돌아가기", WebUtility.HtmlDecode(await c.GetStringAsync(Url + "&from=account")));          // 계정 찾기로 보내지 않는다
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() => Run(s => s.DeleteAsync(_admin, pre.Id, _kid, Today, ["Word.Me"])));

        var sure = await c.GetStringAsync($"{Url}&confirm=true&pick=Word.Me");
        var r = await c.PostAsync(Url + "&handler=Delete", new FormUrlEncodedContent([new("__RequestVerificationToken", Token(sure)), new("pick", "Word.Me")]));
        Assert.Equal(Url, r.Headers.Location!.OriginalString);
        using var check = InMemoryDb.Raw(_db);
        Assert.Equal(5, check.MissionActivities.Count(a => a.UserName == _kid && a.TenantId == _kids.Id));
        Assert.Equal(1, check.MissionActivities.Count(a => a.UserName == _kid && a.TenantId == pre.Id));
        var log = check.AuditLogs.Single(a => a.Action == MissionDayDeleteService.LogAction);
        Assert.Equal((_admin, (int?)_kids.Id), (log.ActorUserName, log.TenantId));

        using (var raw = InMemoryDb.Raw(_db))   // 잠긴 관리자는 못 한다
        {
            var row = raw.Users.Single(u => u.UserName == _admin);
            (row.LockoutEnabled, row.LockoutEnd) = (true, DateTimeOffset.MaxValue);
            raw.SaveChanges();
        }
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() => Run(s => s.DeleteAsync(_admin, _kids.Id, _kid, Today, ["Word.Parent"])));
    }

    private string Url => $"/jamsil-kids/roster/records?u={_kid}&date={D}";

    [Fact]
    public async Task R422_달력은_기록_있는_날과_점수를_보이고_이_부서_것만_센다()
    {
        var pre = InMemoryDb.SeedTenant(_db, "jamsil-pre", "JSPRE1");
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.MissionActivities.Add(new MissionActivity { TenantId = pre.Id, UserName = _kid, MissionDate = Today, MissionItem = "Word.Me", Points = 9, PerformedAt = DateTime.UtcNow });
            Try(raw, _kid, new DateOnly(2020, 5, 6), 1, false);
            Act(raw, _kid, new DateOnly(2020, 5, 7), "Word.Me");
            raw.SaveChanges();
        }
        var may = await Run(s => s.MonthAsync(_op, _kids.Id, _kid, new DateOnly(2020, 5, 1)));
        Assert.Equal([(6, 0), (7, 1)], may.OrderBy(x => x.Key).Select(x => (x.Key.Day, x.Value)));   // 오답만 있는 날은 0점으로 나온다
        Assert.Equal(5, (await Run(s => s.MonthAsync(_op, _kids.Id, _kid, Today)))[Today]);
        Assert.Equal(Today, (await Run(s => s.PersonAsync(_op, _kids.Id, _kid)))!.Latest);
        var v = await Run(s => s.PreviewAsync(_op, _kids.Id, _kid, Today, ["Word.Me"]));
        Assert.Equal((1, 1), (v.Points, v.Before - v.After));
        Assert.InRange(v.Before, 5, 6);                                                              // 다른 부서 9점은 세지 않는다
        Assert.Equal(2, (await Run(s => s.TenantsAsync(_op, _kid))).Count);
        using (var raw = InMemoryDb.Raw(_db)) { raw.Tenants.Single(t => t.Id == pre.Id).Status = TenantStatus.Suspended; raw.SaveChanges(); }
        Assert.Equal("jamsil-kids", Assert.Single(await Run(s => s.TenantsAsync(_op, _kid))).Slug);   // 정지된 부서는 화면이 안 열리니 뺀다
        var c = await Login("operator@example.com");
        Assert.DoesNotContain("성경미션 참여자 보기", WebUtility.HtmlDecode(await c.GetStringAsync($"/platform/tenants/{pre.Id}")));
    }

    [Fact]
    public async Task R422_소속_아닌_플랫폼_관리자가_참여자에서_달력을_열어_지운다()
    {
        var c = await Login("operator@example.com");
        async Task<string> Get(string url, string dump)
        {
            var html = await c.GetStringAsync(url);
            if (Environment.GetEnvironmentVariable("CB_DAY_DIR") is { Length: > 0 } dir) await File.WriteAllTextAsync(Path.Combine(dir, dump + ".html"), html);
            return WebUtility.HtmlDecode(html);
        }
        var roster = await Get("/jamsil-kids/roster", "r1");
        Assert.Contains($"/jamsil-kids/roster/records?u={_kid}\"", roster);
        Assert.DoesNotContain("응원하기", roster);                                     // 응원은 소속원만

        var first = await Get($"/jamsil-kids/roster/records?u={_kid}", "r2");          // 처음 열면 가장 최근 기록 날
        Assert.Contains("혼자 읽었어요", first);
        Assert.Contains("정답, 오답 1번 포함", first);
        Assert.Contains("고른 기록 5개 삭제, 5점 빠짐", first);
        Assert.Contains("참여자로 돌아가기", first);
        Assert.Contains("하나 이상 골라", await Get(Url + "&confirm=true", "r6"));
        Assert.Contains("이 달은 성경미션 기록이 없어요", await Get($"/jamsil-kids/roster/records?u={_kid}&month=2020-01", "r5"));
        foreach (var odd in new[] { "&month=0001-01", "&month=9999-12", "&date=0001-01-01", "&date=9999-12-31", "&month=x" })
            Assert.Contains("김민준", WebUtility.HtmlDecode(await c.GetStringAsync($"/jamsil-kids/roster/records?u={_kid}{odd}")));
        Assert.Equal(HttpStatusCode.NotFound, (await c.GetAsync("/jamsil-kids/roster/records?u=nobody")).StatusCode);

        var sure = await Get($"{Url}&confirm=true&pick=Word.Me&pick=Quiz.Correct", "r3");
        Assert.Contains("정말 삭제할까요?", sure);
        Assert.Contains(_kids.Name, sure);
        var body = new FormUrlEncodedContent([new("__RequestVerificationToken", Token(sure)), new("pick", "Word.Me"), new("pick", "Quiz.Correct")]);
        var r = await c.PostAsync(Url + "&handler=Delete", body);
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        Assert.Equal(Url, r.Headers.Location!.OriginalString);                        // 보던 달력으로
        var done = await Get(Url, "r4");
        Assert.Contains("기록 2개를 지웠어요", done);
        Assert.Contains("2점이 빠졌어요", done);
        Assert.DoesNotContain("혼자 읽었어요", done);
        using var raw = InMemoryDb.Raw(_db);
        Assert.Equal(4, raw.MissionActivities.Count(a => a.UserName == _kid));
        Assert.Equal(6, raw.MissionActivities.Count(a => a.UserName == _other));
    }

    [Fact]
    public async Task R422_소속된_플랫폼_관리자에게는_응원과_기록_관리가_함께_보인다()
    {
        InMemoryDb.SeedMembership(_db, _kids.Id, _op, MembershipStatus.Approved, Roles.Teacher);
        var c = await Login("operator@example.com");
        var html = await c.GetStringAsync("/jamsil-kids/roster");
        var rec = await c.GetStringAsync($"/jamsil-kids/roster/records?u={_kid}");
        if (Environment.GetEnvironmentVariable("CB_DAY_DIR") is { Length: > 0 } dir)
        {
            await File.WriteAllTextAsync(Path.Combine(dir, "r8.html"), html);
            await File.WriteAllTextAsync(Path.Combine(dir, "r9.html"), rec);
        }
        Assert.Contains("응원하기", html);
        Assert.Contains("기록 관리", html);
        Assert.Contains("mh-tab", rec);
    }

    [Fact]
    public async Task R422_계정_찾기에서도_같은_달력을_열고_기록은_관련_기록에_남는다()
    {
        await Run(s => s.DeleteAsync(_op, _kids.Id, _kid, Today, ["Recite"]));
        var c = await Login("operator@example.com");
        var find = WebUtility.HtmlDecode(await c.GetStringAsync($"/platform/accounts?q={_kid}&id={_kid}"));
        if (Environment.GetEnvironmentVariable("CB_DAY_DIR") is { Length: > 0 } dir) await File.WriteAllTextAsync(Path.Combine(dir, "r7.html"), find);
        Assert.Contains($"/jamsil-kids/roster/records?u={_kid}&from=account", find);
        Assert.Contains("성경미션 하루 기록 삭제 · 김민준", find);
        Assert.Contains("계정 찾기로 돌아가기", WebUtility.HtmlDecode(await c.GetStringAsync($"/jamsil-kids/roster/records?u={_kid}&from=account")));
        Assert.DoesNotContain("성경미션 기록 보기", WebUtility.HtmlDecode(await c.GetStringAsync($"/platform/accounts?q={_op}&id={_op}")));   // 기록 없는 계정
        Assert.Contains("/jamsil-kids/roster\"", await c.GetStringAsync($"/platform/tenants/{_kids.Id}"));   // 다른 부서 참여자로 들어가는 길
    }
}
