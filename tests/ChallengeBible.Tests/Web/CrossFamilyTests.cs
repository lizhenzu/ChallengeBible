using System.Net;
using System.Text.RegularExpressions;
using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>
/// 부서를 넘는 가족팀(ADR 0154, R-388 ~ R-392). 영아부(순서 1) 교사 김영희가 원래 부서 그대로 유년부(순서 3) 아이 홍길동의 가족팀에 든다.
/// 주인공 = 가장 어린 부서의 학생, 주인공 부서가 바뀌면 팀이 이사한다. 오늘 = 2027-01-05(서울).
/// </summary>
public partial class CrossFamilyTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();
    private readonly FixedTime _time = FixedTime.SeoulMorning();
    private readonly Tenant _infant, _kids, _elem, _lobby;
    private readonly Dictionary<string, (string UserName, SeededMember M, Tenant T)> _p = [];

    public CrossFamilyTests(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.RemoveAll<TimeProvider>();
            s.AddSingleton<TimeProvider>(FixedTime.SeoulMorning());
        }));
        _infant = Dept("x-infant", "XINF01", "잠실새내교회 영아부", 1);
        _kids = Dept("x-kids", "XKID01", "잠실새내교회 유년부", 3);
        _elem = Dept("x-elem", "XELE01", "잠실새내교회 초등부", 4);
        _lobby = Dept("x-lobby", "XLOB01", "처음 오신 분", 999, lobby: true);
        Add(_kids, "gildong", "홍길동", Roles.Participant);                          // 유년부 학생
        Add(_kids, "minsu", "최민수", Roles.Participant);                            // 유년부 학생
        Add(_kids, "kidsmom", "정미영", Roles.Participant, Roles.Guardian);          // 유년부 학부모
        Add(_infant, "younghee", "김영희", Roles.Participant, Roles.Teacher);        // 영아부 교사
        Add(_infant, "baby", "아기별", Roles.Participant);                           // 영아부 학생
        Add(_elem, "hyung", "박형", Roles.Participant);                              // 초등부 학생
        Add(_lobby, "samename", "김영희", Roles.Participant);                        // 임시 부서의 같은 이름 — 찾기에서 빠진다
        Pts("younghee", _infant, 500, new DateOnly(2027, 1, 3));
        Pts("gildong", _kids, 300, new DateOnly(2027, 1, 3));
    }

    private Tenant Dept(string slug, string code, string name, int order, bool lobby = false)
    {
        var t = InMemoryDb.SeedTenant(_db, slug, code);
        using var raw = InMemoryDb.Raw(_db);
        var row = raw.Tenants.Single(x => x.Id == t.Id);
        (row.Name, row.SortOrder, row.IsLobby) = (name, order, lobby);
        raw.SaveChanges();
        return row;
    }

    private void Add(Tenant t, string login, string name, params string[] roles)
    {
        var a = InMemoryDb.SeedAccount(_db, login + "@example.com", name).UserName!;
        _p[login] = (a, InMemoryDb.SeedMembership(_db, t.Id, a, MembershipStatus.Approved, roles), t);
    }

    private void Pts(string login, Tenant t, int points, DateOnly day)
    {
        using var raw = InMemoryDb.Raw(_db);
        raw.MissionActivities.Add(new MissionActivity { TenantId = t.Id, UserName = _p[login].UserName, MissionDate = day, MissionItem = "Word.Me", Points = points, PerformedAt = DateTime.UtcNow });
        raw.SaveChanges();
    }

    private string U(string login) => _p[login].UserName;
    private CrossFamilyService Cross => new(new InMemorySystemDb(_db), _time);

    /// <summary>그 사람의 부서(또는 손님으로 at 부서)에서 쓰는 가족팀 서비스.</summary>
    private (FamilyJoinService Join, FamilyTeamService Teams) As(string login, Tenant? at = null)
    {
        var (account, membership, home) = _p[login];
        var t = at ?? home;
        var scope = new RequestScope();
        scope.SetTenant(t.Id);
        scope.SetUser(account, "id-" + account);
        var tc = new TenantContext();
        using (var raw = InMemoryDb.Raw(_db))
        {
            if (t.Id == home.Id) tc.Set(raw.Tenants.Single(x => x.Id == t.Id), raw.DeptRoles.Single(d => d.Id == membership.Id));
            else { tc.Set(raw.Tenants.Single(x => x.Id == t.Id), null); tc.SetFamilyGuest(raw.DeptRoles.Single(d => d.Id == membership.Id).RoleCode); }
        }
        var teams = new FamilyTeamService(new InMemoryDb(_db, scope), scope, tc, new TenantClock(_time), InMemoryDb.Rules(_db), Cross);
        return (new FamilyJoinService(new InMemoryDb(_db, scope), new InMemorySystemDb(_db), scope, tc, teams, _time, Cross), teams);
    }

    private async Task<int> InviteAndAccept(string inviter, string target, string relation)
    {
        Assert.Equal(FamilyError.None, await As(inviter, (await Cross.TeamHomeAsync(U(inviter)))?.TenantId is int tid ? Tenant(tid) : null).Join.InviteAsync(U(target), relation));
        var inv = (await As(target).Join.StateAsync()).Invites.Single();
        Assert.Equal(FamilyError.None, await As(target).Join.AcceptInviteAsync(inv.InviteId, relation));
        return inv.InviteId;
    }

    private Tenant Tenant(int id) => new[] { _infant, _kids, _elem, _lobby }.Single(t => t.Id == id);

    private FamilyTeam ActiveTeam()
    {
        using var raw = InMemoryDb.Raw(_db);
        return raw.FamilyTeams.Where(t => t.IsActive).ToList().Single();
    }

    [Fact]
    public async Task R389_다른_부서_사람은_이름이_정확히_같을_때만_부서와_함께_찾고_임시_부서는_빠진다()
    {
        Assert.Equal(FamilyError.None, await As("gildong").Join.CreateAsync("길동이네", FamilyRelation.Student));
        var exact = await As("gildong").Join.CandidatesAsync("김영희");
        var c = Assert.Single(exact);                                   // 임시 부서의 김영희는 빠진다(R-172)
        Assert.Equal((U("younghee"), "영아부 · 교사"), (c.UserName, c.Dept));
        Assert.DoesNotContain(await As("gildong").Join.CandidatesAsync("김영"), x => x.Dept is not null);   // 일부만 같으면 다른 부서 사람은 안 나온다
        Assert.Contains(await As("gildong").Join.CandidatesAsync("최민"), x => x.UserName == U("minsu") && x.Dept is null);   // 같은 부서는 예전처럼 일부 글자로
    }

    [Fact]
    public async Task R388_다른_부서_교사가_초대를_자기_부서에서_받아_수락하고_양쪽_팀보기방에서_같은_팀을_본다()
    {
        Assert.Equal(FamilyError.None, await As("gildong").Join.CreateAsync("길동이네", FamilyRelation.Student));
        Assert.Equal(FamilyError.None, await As("gildong").Join.InviteAsync(U("younghee"), FamilyRelation.Mother));

        var st = await As("younghee").Join.StateAsync();                // 영아부 화면에서 유년부 팀의 초대가 보인다
        var inv = Assert.Single(st.Invites);
        Assert.Equal(("유년부", "홍길동"), (inv.Dept, inv.InvitedBy));
        Assert.Equal(FamilyError.WrongRelation, await As("younghee").Join.AcceptInviteAsync(inv.InviteId, FamilyRelation.Student));   // 교사는 부모로(결정 24)
        Assert.Equal(FamilyError.None, await As("younghee").Join.AcceptInviteAsync(inv.InviteId, FamilyRelation.Mother));

        var team = ActiveTeam();
        Assert.Equal(_kids.Id, team.TenantId);                          // 학생(주인공)이 유년부라 팀은 유년부에 그대로
        Assert.Equal(U("gildong"), team.HeroUserName);
        using (var raw = InMemoryDb.Raw(_db))
        {
            Assert.Equal(_infant.Id, raw.DeptRoles.Single(d => d.Id == _p["younghee"].M.Id).TenantId);   // 김영희의 소속은 영아부 그대로
            Assert.Equal(_kids.Id, raw.FamilyMembers.Single(m => m.UserName == U("younghee")).TenantId);
        }

        // 팀보기방: 다른 부서 팀원도 똑같이(점수 · 부서명), ★주인공이 맨 위
        var board = (await As("gildong").Teams.BoardAsync())!;
        Assert.Equal(800, board.Total);                                 // 팀 점수에 다른 부서 점수가 들어간다(R-391)
        Assert.Equal((U("gildong"), true), (board.Members[0].UserName, board.Members[0].Hero));
        var yh = board.Members.Single(m => m.UserName == U("younghee"));
        Assert.Equal(("영아부", 500), (yh.Dept, yh.Points));

        // 김영희는 유년부 팀보기방에 손님으로 들어와 같은 팀을 본다
        var guest = (await As("younghee", _kids).Teams.BoardAsync())!;
        Assert.Equal((board.TeamId, 800), (guest.TeamId, guest.Total));
        Assert.Null((await As("younghee", _kids).Join.StateAsync()).Mine!.Members.SingleOrDefault(m => m.Name == "없는 사람"));
    }

    [Fact]
    public async Task R388_다른_부서_팀원의_개인_점수는_순위에_나오지_않고_팀_합계로만()
    {
        Assert.Equal(FamilyError.None, await As("gildong").Join.CreateAsync("길동이네", FamilyRelation.Student));
        await InviteAndAccept("gildong", "younghee", FamilyRelation.Mother);
        var ranking = await As("minsu").Teams.RankingAsync();            // 팀 밖 유년부 사람
        var row = Assert.Single(ranking.Teams);
        Assert.Equal(800, row.Points);
        Assert.DoesNotContain(row.Members, m => m.Item1 == "김영희");      // 다른 부서 팀원의 이름 · 점수는 순위에 따로 나오지 않는다
        Assert.Null(await As("minsu").Teams.BoardAsync());               // 팀 밖 사람은 팀보기방이 없다
    }

    [Fact]
    public async Task R390_주인공_정하기는_초대_화면에_방장만_보이고_고르면_초대_화면으로_돌아온다()
    {
        Assert.Equal(FamilyError.None, await As("gildong").Join.CreateAsync("길동이네", FamilyRelation.Student));
        await InviteAndAccept("gildong", "minsu", FamilyRelation.Student);   // 같은 부서 아이 둘 → 방장이 고른다(결정 22)
        var g = await LoggedIn("gildong");
        var page = await g.GetStringAsync("/x-kids/family-team?Add=true");
        Assert.Contains("주인공 정하기", page);
        Assert.Contains("현재 주인공", page);
        Assert.DoesNotContain("주인공 정하기", await g.GetStringAsync("/x-kids/family-team"));   // 팀보기에서는 뺐다(확정 시안 ⑥)
        Assert.DoesNotContain("주인공 정하기", await (await LoggedIn("minsu")).GetStringAsync("/x-kids/family-team?Add=true"));   // 방장만

        var hero = ActiveTeam().HeroUserName;
        var other = hero == U("gildong") ? "minsu" : "gildong";
        int mid;
        using (var raw = InMemoryDb.Raw(_db)) mid = raw.FamilyMembers.Single(x => x.UserName == U(other)).Id;
        var token = TokenRx().Match(page).Groups[1].Value;
        var r = await g.PostAsync("/x-kids/family-team?handler=Hero", new FormUrlEncodedContent(new Dictionary<string, string> { ["__RequestVerificationToken"] = token, ["member"] = mid.ToString(), ["Add"] = "true" }));
        Assert.Equal(System.Net.HttpStatusCode.Redirect, r.StatusCode);
        Assert.Contains("Add=True", r.Headers.Location!.ToString(), StringComparison.OrdinalIgnoreCase);
        Assert.Equal(U(other), ActiveTeam().HeroUserName);
    }

    [Fact]
    public async Task R383_참여자_목록의_응원하기_버튼마다_위조_방지_값이_있어_실제로_보내진다()
    {
        using (var raw = InMemoryDb.Raw(_db))
        {
            foreach (var who in new[] { "minsu", "gildong" })
                raw.ReadingChapterReads.Add(new ReadingChapterRead { UserName = U(who), RoundNo = 1, BookId = 1, Chapter = 1, ReadAt = new DateTime(2027, 1, 4, 1, 0, 0, DateTimeKind.Utc) });
            raw.SaveChanges();
        }
        var g = await LoggedIn("gildong");
        var page = await g.GetStringAsync("/x-kids/reading/participants");
        var forms = Regex.Matches(page, "<form[^>]*cb-cheer-f[^>]*>(.*?)</form>", RegexOptions.Singleline);
        Assert.NotEmpty(forms);
        Assert.All(forms, f => Assert.Contains("__RequestVerificationToken", f.Groups[1].Value));   // 2026-12-04 게시 뒤 400: 버튼 폼에 값이 없었다

        // 그 폼 그대로(다른 폼의 값을 빌리지 않고) 보내면 쓰기 창이 열린다
        var f0 = forms[0].Groups[1].Value;
        var fields = Regex.Matches(f0, "name=\"([^\"]+)\"[^>]*value=\"([^\"]*)\"").ToDictionary(m => m.Groups[1].Value, m => System.Net.WebUtility.HtmlDecode(m.Groups[2].Value));
        var r = await g.PostAsync("/x-kids/cheer", new FormUrlEncodedContent(fields));
        Assert.Equal(System.Net.HttpStatusCode.OK, r.StatusCode);
        Assert.Contains("응원 보내기", await r.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task R389_친구팀은_다른_부서_사람을_초대할_수_없다()
    {
        Assert.Equal(FamilyError.None, await As("gildong").Join.CreateAsync("길동친구", FamilyRelation.Student, friend: true));
        Assert.Equal(FamilyError.NotFound, await As("gildong").Join.InviteAsync(U("hyung"), FamilyRelation.Student));
        Assert.Empty((await As("gildong").Join.CandidatesAsync("박형")));
    }

    [Fact]
    public async Task R390_R392_더_어린_부서_아이가_들어오면_팀이_그_부서로_이사하고_옛_부서_시상_기록은_남는다()
    {
        Assert.Equal(FamilyError.None, await As("gildong").Join.CreateAsync("길동이네", FamilyRelation.Student));
        await InviteAndAccept("gildong", "younghee", FamilyRelation.Mother);
        var old = ActiveTeam();
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.TeamAwards.Add(new TeamAward { TenantId = _kids.Id, Kind = "FAMILY", AwardKey = old.AwardKey!, Threshold = 1000 });
            raw.SaveChanges();
        }

        await InviteAndAccept("gildong", "baby", FamilyRelation.Student);   // 선물을 받은 팀에도 들어온다(R-391), 영아부 아이 → 주인공

        var moved = ActiveTeam();
        Assert.Equal((_infant.Id, U("baby"), new DateOnly(2027, 1, 5)), (moved.TenantId, moved.HeroUserName, moved.CountFrom));
        using (var raw = InMemoryDb.Raw(_db))
        {
            var was = raw.FamilyTeams.Single(t => t.Id == old.Id);
            Assert.Equal((false, (int?)_infant.Id), (was.IsActive, was.MovedToTenantId));          // 옛 줄은 지우지 않고 멈춘다
            Assert.Single(raw.TeamAwards.Where(a => a.TenantId == _kids.Id && a.AwardKey == old.AwardKey));   // 옛 부서 시상 기록은 그대로
            Assert.Equal(3, raw.FamilyMembers.Count(m => m.TenantId == _infant.Id && m.FamilyTeamId == moved.Id));
            Assert.Single(raw.AuditLogs.Where(l => l.Action == CrossFamilyService.MovedAction));
            Assert.Equal(U("gildong"), moved.CreatorUserName);               // 방장은 그대로
        }

        // 새 부서에서는 이사한 날부터 센다(R-392) — 1월 3일 점수는 들어가지 않는다
        Assert.Equal(0, (await As("baby").Teams.BoardAsync())!.Total);
        Pts("gildong", _kids, 70, new DateOnly(2027, 1, 5));
        Assert.Equal(70, (await As("baby").Teams.BoardAsync())!.Total);
        Assert.Equal(70, (await As("gildong", _infant).Teams.BoardAsync())!.Total);   // 홍길동은 이제 영아부 팀의 손님
    }

    [Fact]
    public async Task R390_같은_부서_아이가_여럿이면_방장만_주인공을_고른다()
    {
        Assert.Equal(FamilyError.None, await As("kidsmom").Join.CreateAsync("미영이네", FamilyRelation.Mother));
        Assert.Null(ActiveTeam().HeroUserName);                             // 학생이 없으면 주인공 없음(결정 27)
        await InviteAndAccept("kidsmom", "gildong", FamilyRelation.Student);
        await InviteAndAccept("kidsmom", "minsu", FamilyRelation.Student);
        var (hero, choices) = await Cross.HeroAsync(ActiveTeam().Id);
        Assert.Equal(2, choices.Count);
        var other = choices.Single(c => c != hero);
        var otherId = (await As("kidsmom").Join.StateAsync()).Mine!.Members.Single(m => m.UserName == other).MemberId;
        Assert.Equal(FamilyError.NotCreator, await As("gildong").Join.ChooseHeroAsync(otherId));
        Assert.Equal(FamilyError.None, await As("kidsmom").Join.ChooseHeroAsync(otherId));
        Assert.Equal(other, ActiveTeam().HeroUserName);
        var mom = (await As("kidsmom").Join.StateAsync()).Mine!.Members.Single(m => m.Me).MemberId;
        Assert.Equal(FamilyError.NotFound, await As("kidsmom").Join.ChooseHeroAsync(mom));   // 학생이 아니면 주인공이 될 수 없다
        Assert.Equal(_kids.Id, ActiveTeam().TenantId);
    }

    [Fact]
    public async Task R390_학생_없는_팀은_주인공_없이_그_부서에_그대로()
    {
        Assert.Equal(FamilyError.None, await As("younghee").Join.CreateAsync("영희네", FamilyRelation.Mother));
        await InviteAndAccept("younghee", "kidsmom", FamilyRelation.Mother);
        var t = ActiveTeam();
        Assert.Equal((_infant.Id, (string?)null), (t.TenantId, t.HeroUserName));
    }

    // ── 화면 ──

    [GeneratedRegex("name=\"__RequestVerificationToken\" type=\"hidden\" value=\"([^\"]+)\"")]
    private static partial Regex TokenRx();

    private async Task<HttpClient> LoggedIn(string login)
    {
        using (var raw = InMemoryDb.Raw(_db))
        {
            var a = raw.Users.Single(x => x.UserName == U(login));
            a.PasswordHash = new Microsoft.AspNetCore.Identity.PasswordHasher<AppUser>().HashPassword(a, "1234");
            raw.SaveChanges();
        }
        var c = _app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        var h = await c.GetStringAsync("/account/login");
        await c.PostAsync("/account/login", new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["__RequestVerificationToken"] = TokenRx().Match(h).Groups[1].Value, ["Email"] = login + "@example.com", ["Password"] = "1234",
        }));
        return c;
    }

    [Fact]
    public async Task R388_화면_다른_부서_팀원은_팀보기방만_손님으로_들어오고_내_부서에서는_팀_부서로_간다()
    {
        Assert.Equal(FamilyError.None, await As("gildong").Join.CreateAsync("길동이네", FamilyRelation.Student));
        await InviteAndAccept("gildong", "younghee", FamilyRelation.Mother);
        var c = await LoggedIn("younghee");

        var mine = await c.GetAsync("/x-infant/family-team");               // 내 부서에서 열면 팀이 있는 부서의 팀보기방으로
        Assert.Equal(HttpStatusCode.Redirect, mine.StatusCode);
        Assert.Equal("/x-kids/family-team", mine.Headers.Location!.OriginalString);

        var page = await c.GetStringAsync("/x-kids/family-team");
        Assert.Contains("홍길동", page);
        Assert.Contains("tv-dept", page);                                  // 다른 부서 팀원 부서 표시
        Assert.Contains("★주인공", page);
        Assert.DoesNotContain("/x-kids/family-team/others", page);          // 다른 팀 랭킹은 이 부서 사람만

        Assert.Equal(HttpStatusCode.Redirect, (await c.GetAsync("/x-kids/family-team/others")).StatusCode);
        var home = await c.GetAsync("/x-kids/roster");                     // 다른 화면은 손님이 못 본다
        Assert.Equal(HttpStatusCode.Redirect, home.StatusCode);
        Assert.StartsWith("/account/onboard", home.Headers.Location!.OriginalString);

        // 팀 응원은 되고, 부서 목록 응원은 안 된다
        var tok = TokenRx().Match(page).Groups[1].Value;
        var ok = await c.PostAsync("/x-kids/cheer", new FormUrlEncodedContent(new Dictionary<string, string>
            { ["__RequestVerificationToken"] = tok, ["target"] = U("gildong"), ["topic"] = "mission", ["scope"] = "team", ["send"] = "1", ["body"] = "힘내!" }));
        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
        Assert.Contains("응원을 보냈어요", await ok.Content.ReadAsStringAsync());
        var no = await c.PostAsync("/x-kids/cheer", new FormUrlEncodedContent(new Dictionary<string, string>
            { ["__RequestVerificationToken"] = tok, ["target"] = U("minsu"), ["topic"] = "mission", ["scope"] = "dept", ["send"] = "1" }));
        Assert.Equal(HttpStatusCode.NotFound, no.StatusCode);
    }

    /// <summary>화면 확인용(CB_SCREENS_DIR 이 있을 때만): 시안 ① ~ ⑦ 과 나란히 볼 실제 화면 HTML 을 저장한다.</summary>
    [Fact]
    public async Task 화면_저장_응원과_가족팀()
    {
        var dir = Environment.GetEnvironmentVariable("CB_SCREENS_DIR");
        if (string.IsNullOrEmpty(dir)) return;
        Assert.Equal(FamilyError.None, await As("gildong").Join.CreateAsync("길동이네", FamilyRelation.Student));
        Pts("minsu", _kids, 120, new DateOnly(2027, 1, 4));
        using (var raw = InMemoryDb.Raw(_db))
        {
            foreach (var (who, n) in new[] { ("minsu", 12), ("gildong", 5), ("kidsmom", 30) })
                for (var ch = 1; ch <= n; ch++) raw.ReadingChapterReads.Add(new ReadingChapterRead { UserName = U(who), RoundNo = 1, BookId = 1, Chapter = (short)ch, ReadAt = new DateTime(2027, 1, 4, 1, 0, 0, DateTimeKind.Utc) });
            raw.Prayer365Logs.Add(new Prayer365Log { TenantId = _kids.Id, UserName = U("kidsmom"), PrayDate = new DateOnly(2027, 1, 5), MonthDay = "01-05", PrayedUtc = new DateTime(2027, 1, 4, 23, 0, 0, DateTimeKind.Utc) });
            raw.SaveChanges();
        }
        var g = await LoggedIn("gildong");
        await Save(g, "/x-kids/family-team?Add=true&Q=" + Uri.EscapeDataString("김영희"), "6-가족팀초대");
        await InviteAndAccept("gildong", "younghee", FamilyRelation.Mother);
        var m = await LoggedIn("minsu");
        async Task Save(HttpClient c, string url, string name) => await Write(await c.GetStringAsync(url), dir, name);
        async Task<string> Post(HttpClient c, string page, string url, Dictionary<string, string> form)
        {
            form["__RequestVerificationToken"] = TokenRx().Match(await c.GetStringAsync(page)).Groups[1].Value;
            return await (await c.PostAsync(url, new FormUrlEncodedContent(form))).Content.ReadAsStringAsync();
        }
        await Save(g, "/x-kids/reading/participants", "1-통독참여자");
        var mom = await LoggedIn("kidsmom");
        var p365 = await mom.GetAsync("/x-kids/prayer365/participants");   // 부서 참여자 화면
        if (p365.IsSuccessStatusCode) await Write(await p365.Content.ReadAsStringAsync(), dir, "2-365참여자");
        await Write(await Post(g, "/x-kids/reading/participants", "/x-kids/cheer", new() { ["target"] = U("minsu"), ["topic"] = "reading", ["scope"] = "dept", ["back"] = "/x-kids/reading/participants" }), dir, "3-응원쓰기");
        await Post(m, "/x-kids/reading/participants", "/x-kids/cheer", new() { ["target"] = U("gildong"), ["topic"] = "reading", ["scope"] = "dept", ["send"] = "1", ["body"] = "길동아 통독 화이팅!" });
        using (var scope = _app.Services.CreateScope())
        {
            var key = await scope.ServiceProvider.GetRequiredService<MessageService>().ConvKeyAsync(U("gildong"), U("minsu"));
            await Save(g, $"/messages/c/{key}", "4-대화응원");
        }
        await Post(g, "/x-kids/family-team", "/x-kids/cheer", new() { ["target"] = U("younghee"), ["topic"] = "mission", ["scope"] = "team", ["send"] = "1", ["body"] = "엄마 화이팅" });   // 「응원함 ✓」 상태
        await Save(g, "/x-kids/family-team", "5-팀보기");
        await Post(g, "/x-kids/reading/participants", "/x-kids/cheer", new() { ["target"] = U("minsu"), ["topic"] = "reading", ["scope"] = "dept", ["send"] = "1", ["body"] = "민수야 화이팅" });
        await Save(g, "/x-kids/reading/participants", "1b-통독참여자-응원함");
        await InviteAndAccept("gildong", "minsu", FamilyRelation.Student);   // 같은 부서 아이 둘 → 주인공 정하기
        await Save(g, "/x-kids/family-team?Add=true", "6b-주인공정하기");
        Add(_kids, "op", "운영자", Roles.Participant);
        using (var raw = InMemoryDb.Raw(_db)) { InMemoryDb.AddRole(_db, raw.Users.Single(a => a.UserName == U("op")).Id, IdentityRoles.SuperAdmin); raw.SaveChanges(); }
        await Write(await (await LoggedIn("op")).GetStringAsync("/platform/tenants"), dir, "7-부서목록");
    }

    private static async Task Write(string html, string dir, string name)
    {
        var web = new DirectoryInfo(AppContext.BaseDirectory);
        while (!Directory.Exists(Path.Combine(web.FullName, "src", "ChallengeBible.Web"))) web = web.Parent!;
        var root = Path.Combine(web.FullName, "src", "ChallengeBible.Web", "wwwroot");
        html = Regex.Replace(html, "/css/([\\w-]+)\\.[a-z0-9]{8,12}\\.css", "/css/$1.css");   // 배포 지문 빼기
        html = html.Replace("href=\"/css/", $"href=\"file://{root}/css/").Replace("src=\"/icons/", $"src=\"file://{root}/icons/");   // 저장한 HTML 을 그대로 열 수 있게
        html = Regex.Replace(html, "<script[^>]*src=[^>]*></script>", "");
        Directory.CreateDirectory(dir);
        await File.WriteAllTextAsync(Path.Combine(dir, name + ".html"), html);
    }

    [Fact]
    public async Task R383_365축복기도_화면은_기도_버튼_아래에_함께_기도한_사람_카드가_있고_나는_세지_않는다()
    {
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.Prayer365Logs.Add(new Prayer365Log { TenantId = _kids.Id, UserName = U("kidsmom"), PrayDate = new DateOnly(2027, 1, 4), MonthDay = "01-04", PrayedUtc = new DateTime(2027, 1, 4, 1, 0, 0, DateTimeKind.Utc) });
            raw.SaveChanges();
        }
        var mom = await LoggedIn("kidsmom");
        var own = await mom.GetStringAsync("/x-kids/prayer365");
        Assert.Contains("class=\"p365-pp\" href=\"/x-kids/prayer365/participants\"", own);   // 시안 365참여자-진입 ①: 눈에 띄는 카드
        Assert.Contains("함께 기도한 사람 보기", own);                                           // 나뿐이면 수는 쓰지 않는다
        Assert.True(own.IndexOf("p365-pray", StringComparison.Ordinal) < own.IndexOf("p365-pp", StringComparison.Ordinal));   // 기도 버튼 아래
        Assert.DoesNotContain("p365-more", own);                                                // 작은 글씨 링크는 없앴다

        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.Prayer365Logs.Add(new Prayer365Log { TenantId = _kids.Id, UserName = U("younghee"), PrayDate = new DateOnly(2027, 1, 3), MonthDay = "01-03", PrayedUtc = new DateTime(2027, 1, 3, 1, 0, 0, DateTimeKind.Utc) });
            raw.SaveChanges();
        }
        var two = await mom.GetStringAsync("/x-kids/prayer365");
        Assert.Contains("함께 기도한 사람 1명", two);
        if (Environment.GetEnvironmentVariable("CB_SCREENS_DIR") is { Length: > 0 })   // 화면 확인용: 시안처럼 5명이 함께 기도한 모습
        {
            using (var raw = InMemoryDb.Raw(_db))
            {
                foreach (var (who, d) in new[] { ("gildong", 4), ("minsu", 3), ("hyung", 4), ("baby", 2) })
                    raw.Prayer365Logs.Add(new Prayer365Log { TenantId = _kids.Id, UserName = U(who), PrayDate = new DateOnly(2027, 1, d), MonthDay = $"01-0{d}", PrayedUtc = new DateTime(2027, 1, d, 1, 0, 0, DateTimeKind.Utc) });
                raw.SaveChanges();
            }
            await ScreenDump.Write(await mom.GetStringAsync("/x-kids/prayer365"), "p365-카드");
        }
    }
}
