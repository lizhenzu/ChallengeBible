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

    private string K(string code) => $"{_kids.Id}.{code}";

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
        Assert.Equal((2, 2), await Run(s => s.DeleteAsync(_op, _kid, Today, [K("Word.Me"), K("Quiz.Correct")])));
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
        Assert.Equal((1, 1), await Run(s => s.DeleteAsync(_op, _kid, Today, [K("Recite")])));
        Assert.Equal((0, 0), await Run(s => s.DeleteAsync(_op, _kid, Today, [K("Recite")])));
        using var raw = InMemoryDb.Raw(_db);
        Assert.Equal(3, raw.QuizAttempts.Count(q => q.UserName == _kid));
        Assert.Single(raw.AuditLogs.Where(l => l.Action == MissionDayDeleteService.LogAction));
    }

    [Fact]
    public async Task R421_오답만_있는_날도_0점_줄로_나오고_지울_수_있다()
    {
        using (var raw = InMemoryDb.Raw(_db)) { Try(raw, _kid, Today.AddDays(-3), 1, false); raw.SaveChanges(); }
        var line = Assert.Single((await Run(s => s.DayAsync(_op, _kid, Today.AddDays(-3))))!.Lines);
        Assert.Equal(("퀴즈", "오답 1번", 0), (line.Mission, line.Note, line.Points));
        Assert.Equal((1, 0), await Run(s => s.DeleteAsync(_op, _kid, Today.AddDays(-3), [line.Key])));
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
        Assert.Equal((1, 1), await Run(s => s.DeleteAsync(_op, _kid, Today, [$"{pre.Id}.Quiz.Correct"])));
        using var check = InMemoryDb.Raw(_db);
        Assert.Empty(check.QuizAttempts.Where(q => q.TenantId == pre.Id));
        Assert.Equal(3, check.QuizAttempts.Count(q => q.TenantId == _kids.Id && q.UserName == _kid));
        Assert.Equal(6, check.MissionActivities.Count(a => a.UserName == _kid));
    }

    [Fact]
    public async Task R421_확인은_점수_앞뒤와_선물_점수_모자람을_알린다()
    {
        string[] picks = [K("Word.Me"), K("Word.Parent"), K("Prayer.Me")];
        var v = await Run(s => s.PreviewAsync(_op, _other, Today, picks));
        Assert.Equal((3, 3), (v.Points, v.Before - v.After));
        Assert.False(v.GiftShort);
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.GiftPointUses.Add(new GiftPointUse { TenantId = _kids.Id, UserName = _other, Year = (short)Today.Year, GiftId = 1, PointsUsed = 4, CreatedUtc = DateTime.UtcNow });
            raw.SaveChanges();
        }
        Assert.True((await Run(s => s.PreviewAsync(_op, _other, Today, picks))).GiftShort);
        using var check = InMemoryDb.Raw(_db);
        Assert.Equal(6, check.MissionActivities.Count(a => a.UserName == _other));   // 보기만으로는 지우지 않는다
    }

    [Fact]
    public async Task R421_플랫폼_관리자만_할_수_있다()
    {
        foreach (var who in new[] { _admin, _kid })
        {
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() => Run(s => s.DeleteAsync(who, _kid, Today, [K("Word.Me")])));
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() => Run(s => s.DayAsync(who, _kid, Today)));
            await Assert.ThrowsAsync<UnauthorizedAccessException>(() => Run(s => s.PreviewAsync(who, _kid, Today, [K("Word.Me")])));
        }
        var c = await Login("admin@example.com");
        Assert.StartsWith("/account/denied", (await c.GetAsync($"/platform/accounts/day?id={_kid}&date={D}")).Headers.Location!.PathAndQuery);
        var post = await c.PostAsync($"/platform/accounts/day?handler=Delete&id={_kid}&date={D}", new FormUrlEncodedContent([new("pick", K("Word.Me"))]));
        Assert.NotEqual(HttpStatusCode.OK, post.StatusCode);
        using var raw = InMemoryDb.Raw(_db);
        Assert.Equal(6, raw.MissionActivities.Count(a => a.UserName == _kid));
    }

    [Fact]
    public async Task R421_화면은_고르기_확인_삭제_결과_순서다()
    {
        var c = await Login("operator@example.com");
        async Task<string> Get(string url, string dump)
        {
            var html = WebUtility.HtmlDecode(await c.GetStringAsync(url));
            if (Environment.GetEnvironmentVariable("CB_DAY_DIR") is { Length: > 0 } dir) await File.WriteAllTextAsync(Path.Combine(dir, dump + ".html"), html);
            return html;
        }
        var find = $"/platform/accounts?q={_kid}&id={_kid}";
        var day = $"/platform/accounts/day?q={_kid}&id={_kid}&date={D}";
        Assert.Contains("성경미션 하루 기록 삭제", await Get(find, "d1"));
        var pick = await Get(day, "d2");
        Assert.Contains("혼자 읽었어요", pick);
        Assert.Contains("정답, 오답 1번 포함", pick);
        Assert.Contains("고른 미션 5개", pick);
        Assert.Contains("이 날은 성경미션 기록이 없어요", await Get(day.Replace(D, "2020-01-01"), "d5"));
        Assert.Contains("하나 이상 골라", await Get(day + "&confirm=true", "d6"));

        var sure = await Get($"{day}&confirm=true&pick={K("Word.Me")}&pick={K("Quiz.Correct")}", "d3");
        Assert.Contains("정말 삭제할까요?", sure);
        Assert.Contains(_kids.Name, sure);
        var r = await c.PostAsync(day.Replace("?", "?handler=Delete&"), new FormUrlEncodedContent(
            [new("__RequestVerificationToken", Token(sure)), new("pick", K("Word.Me")), new("pick", K("Quiz.Correct"))]));
        Assert.Equal(HttpStatusCode.Redirect, r.StatusCode);
        var done = await Get(r.Headers.Location!.OriginalString, "d4");
        Assert.Contains("기록 2개를 지웠어요", done);
        Assert.Contains("2점이 빠졌어요", done);
        Assert.Contains("성경미션 하루 기록 삭제 · 김민준", done);   // 이 계정 관련 기록
    }
}
