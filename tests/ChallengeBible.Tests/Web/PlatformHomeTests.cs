using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;

namespace ChallengeBible.Tests.Web;

/// <summary>플랫폼 홈(확정 시안: 플랫폼-홈). 오늘 = 2027-01-05 화요일(서울).</summary>
public class PlatformHomeTests
{
    private static readonly DateOnly Jan5 = new(2027, 1, 5);
    private readonly string _db = InMemoryDb.NewName();
    private readonly FixedTime _time = FixedTime.SeoulMorning();
    private readonly Tenant _kids, _elem, _gone;
    private readonly string _op, _admin;

    public PlatformHomeTests()
    {
        _kids = InMemoryDb.SeedTenant(_db, "jamsil-kids", "JSKIDS");
        _elem = InMemoryDb.SeedTenant(_db, "jamsil-elem", "JSELEM");
        _gone = InMemoryDb.SeedTenant(_db, "old-dept", "OLDDEP", TenantStatus.Suspended);
        _op = InMemoryDb.SeedAccount(_db, "op@example.com", "운영자").UserName!;
        _admin = InMemoryDb.SeedAccount(_db, "eunhye@example.com", "이은혜").UserName!;
        var kid = InMemoryDb.SeedAccount(_db, "cheolsu@example.com", "김철수").UserName!;
        var kid2 = InMemoryDb.SeedAccount(_db, "seoyeon@example.com", "박서연").UserName!;
        var waiting = InMemoryDb.SeedAccount(_db, "minjun@example.com", "최민준").UserName!;
        InMemoryDb.SeedMembership(_db, _kids.Id, _admin, MembershipStatus.Approved, Roles.TenantAdmin);
        var km = InMemoryDb.SeedMembership(_db, _kids.Id, kid, MembershipStatus.Approved, Roles.Participant);
        var km2 = InMemoryDb.SeedMembership(_db, _kids.Id, kid2, MembershipStatus.Approved, Roles.Participant);
        InMemoryDb.SeedMembership(_db, _kids.Id, waiting, MembershipStatus.Requested, Roles.Participant);

        var now = _time.GetUtcNow().UtcDateTime;
        using var raw = InMemoryDb.Raw(_db);
        InMemoryDb.AddRole(_db, raw.Users.Single(a => a.UserName == _op).Id, IdentityRoles.SuperAdmin);
        foreach (var a in raw.Users) a.InsertDT = now.AddDays(-30);
        raw.Users.Single(a => a.UserName == kid2).InsertDT = now.AddDays(-2);           // 이번 주 새 계정
        raw.SignupApplications.Single(m => m.UserName == waiting).InsertDT = now.AddDays(-5);   // 오래 기다리는 신청
        raw.SaveChanges();
        raw.MissionActivities.Add(new MissionActivity { TenantId = _kids.Id, UserName = km.UserName, MissionItem = "Word.Me", MissionDate = Jan5 });
        raw.MissionActivities.Add(new MissionActivity { TenantId = _kids.Id, UserName = km.UserName, MissionItem = "Prayer.Me", MissionDate = Jan5 });
        raw.MissionActivities.Add(new MissionActivity { TenantId = _kids.Id, UserName = km2.UserName, MissionItem = "Word.Me", MissionDate = Jan5.AddDays(-1) });   // 어제
        raw.ReadingChapterReads.Add(new ReadingChapterRead { UserName = kid, RoundNo = 1, BookId = 1, Chapter = 1, ReadAt = now });
        raw.ReadingChapterReads.Add(new ReadingChapterRead { UserName = kid, RoundNo = 1, BookId = 1, Chapter = 2, ReadAt = now });
        raw.ReadingChapterReads.Add(new ReadingChapterRead { UserName = kid2, RoundNo = 1, BookId = 1, Chapter = 1, ReadAt = now.AddDays(-1) });
        raw.AuditLogs.Add(new AuditLog { OccurredUtc = now.AddHours(-1), ActorUserName = _admin, Action = SeasonService.LogAction, TenantId = _kids.Id, Detail = "2027 시즌 시작일 1월 1일 → 1월 3일" });
        raw.SaveChanges();
    }

    private PlatformHomeService Service() => new(new InMemorySystemDb(_db), new TenantClock(_time));

    [Fact]
    public async Task 숫자_4칸은_부서마다_오늘_미션_참여와_한국_시간_오늘_통독()
    {
        var h = await Service().GetAsync(_op);
        Assert.Equal((2, 1), (h.ActiveTenants, h.SuspendedTenants));
        Assert.Equal((5, 1), (h.Accounts, h.NewAccounts));
        Assert.Equal(1, h.TodayParticipants);                            // 오늘 한 사람(두 미션이어도 1명)
        Assert.Equal((1, 2), (h.TodayReaders, h.TodayChapters));
        var kids = h.Tenants.Single(t => t.Id == _kids.Id);
        Assert.Equal((1, 3, 1, 1), (kids.TodayParticipants, kids.Members, kids.Readers, kids.Pending));   // 전체 인원은 관리자까지(R-423)
        Assert.True(h.Tenants.Single(t => t.Id == _gone.Id).Suspended);
    }

    [Fact]
    public async Task 챙길_일은_빈_공용_콘텐츠_관리자_없는_부서_오래_기다리는_신청()
    {
        ContentSeed.Word(_db, Jan5, status: ContentStatus.Draft);   // 말씀은 초안이어도 보인다(ADR 0161)
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.DailyQuizzes.Add(new DailyQuiz { ExposeDate = Jan5, Status = ContentStatus.Draft, Question = "문제", Format = QuizFormat.Text, CreatedUtc = DateTime.UtcNow, CreatedByUserName = "operator" });
            raw.SaveChanges();
        }
        var h = await Service().GetAsync(_op);
        var empty = h.Todos.Single(t => t.Title == "곧 비는 공용 콘텐츠");
        Assert.Equal(14 * 4 - 1, empty.Count);                             // 말씀 한 건만 보인다
        Assert.StartsWith("1월 5일(화) 퀴즈", empty.Text);
        Assert.Equal("/platform/content/quiz/check?month=2027-01&date=2027-01-05", empty.Href);
        Assert.Contains("퀴즈 1건(1/5~)", h.Todos.Single(t => t.Title == "공개 전 공용 초안").Text);
        Assert.Equal("jamsil-elem 부서", h.Todos.Single(t => t.Title == "관리자가 없는 부서").Text);   // 정지한 부서는 빼고
        Assert.Equal(1, h.Todos.Single(t => t.Title.Contains("기다리는 참여 신청")).Count);
    }

    [Fact]
    public async Task 최근_관리_기록은_모든_부서에서_부서_이름과_함께()
    {
        var l = Assert.Single(await Service().LogsAsync(_op));
        Assert.Equal(("이은혜", _kids.Name, "2027 시즌 시작일 1월 1일 → 1월 3일"), (l.Actor, l.Tenant, l.Text));
    }

    [Fact]
    public async Task 플랫폼_관리자가_아니면_거절()
    {
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() => Service().GetAsync(_admin));
    }

    // ── 오늘 현황(플랫폼 홈 숫자 → 목록, R-334) ──

    private PlatformTodayService Today() => new(new InMemorySystemDb(_db), new TenantClock(_time));

    [Fact]
    public async Task R334_오늘_현황_목록의_수는_플랫폼_홈_숫자와_같다()
    {
        var h = await Service().GetAsync(_op);
        var m = await Today().GetAsync(_op, PlatformTodayService.Missions, null, null);
        Assert.Equal(h.TodayParticipants, m.Missions.Count);
        var row = Assert.Single(m.Missions);
        Assert.Equal(("김철수", 2), (row.Name, row.Done.Count));                 // 말씀 · 기도
        Assert.Contains(ChallengeBible.Domain.Rules.Mission.Prayer, row.Done);
        Assert.Contains(m.DeptChips, c => c.Id == _kids.Id && c.Count == 1);

        var r = await Today().GetAsync(_op, PlatformTodayService.Reads, null, null);
        Assert.Equal(h.TodayReaders, r.Reads.Count);
        Assert.Equal(("창세기 1~2장", 2), (r.Reads[0].Where, r.Reads[0].Chapters));

        var a = await Today().GetAsync(_op, PlatformTodayService.Accounts, null, null);   // 기본: 이번 주 새로
        Assert.Equal(h.NewAccounts, a.AccountRows.Count);
        Assert.Equal(h.Accounts, (await Today().GetAsync(_op, PlatformTodayService.Accounts, null, "all")).AccountRows.Count);
        Assert.All((await Today().GetAsync(_op, PlatformTodayService.Accounts, null, "none")).AccountRows, x => Assert.Null(x.Depts));

        var d = await Today().GetAsync(_op, PlatformTodayService.Depts, null, null);
        Assert.Equal(h.ActiveTenants, d.Depts.Count(x => !x.Suspended));
        Assert.Contains("이은혜", d.Depts.Single(x => x.Id == _kids.Id).Admins);

        Assert.Empty((await Today().GetAsync(_op, PlatformTodayService.Missions, _elem.Id, null)).Missions);   // 부서로 좁히기
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() => Today().GetAsync(_admin, PlatformTodayService.Missions, null, null));   // 플랫폼 관리자만
    }

    [Fact]
    public async Task R423_네_도전을_오늘_한_사람_수로_세고_목록의_수와_같다()
    {
        var now = _time.GetUtcNow().UtcDateTime;
        string Name(string mail) { using var raw = InMemoryDb.Raw(_db); return raw.Users.Single(u => u.Email == mail).UserName!; }
        var (kid, kid2) = (Name("cheolsu@example.com"), Name("seoyeon@example.com"));
        using (var raw = InMemoryDb.Raw(_db))
        {
            foreach (var (who, verse, at) in new[] { (kid, 1, now), (kid, 2, now), (_admin, 1, now), (kid2, 1, now.AddDays(-1)) })
                raw.CopyVerses.Add(new CopyVerse { UserName = who, BookId = 1, Chapter = 1, Verse = (short)verse, Translation = "krv", WrittenAt = at });
            foreach (var (who, day) in new[] { (kid, Jan5), (kid2, Jan5), (_admin, Jan5.AddDays(-1)) })
                raw.Prayer365Logs.Add(new Prayer365Log { TenantId = _kids.Id, UserName = who, PrayDate = day, MonthDay = day.ToString("MMdd"), PrayedUtc = now });
            raw.SaveChanges();
        }
        var h = await Service().GetAsync(_op);
        var kids = h.Tenants.Single(t => t.Id == _kids.Id);
        Assert.Equal((1, 1, 2, 2, 6), (kids.TodayParticipants, kids.Readers, kids.Copiers, kids.Prayers, kids.Total));   // 어제 것은 빼고, 두 절을 써도 한 명
        Assert.True(kids.Busy);
        Assert.False(h.Tenants.Single(t => t.Id == _elem.Id).Busy);
        Assert.False(h.Tenants.Single(t => t.Id == _gone.Id).Busy);

        var c = await Today().GetAsync(_op, PlatformTodayService.Copies, _kids.Id, null);
        Assert.Equal((2, 2), (c.Copiers, c.Copies.Count));
        Assert.Equal(("김철수", "창세기 1장", 2), (c.Copies[0].Name, c.Copies[0].Where, c.Copies[0].Verses));
        Assert.Contains(c.DeptChips, x => x.Id == _kids.Id && x.Count == 2);
        var p = await Today().GetAsync(_op, PlatformTodayService.Prays, _kids.Id, null);
        Assert.Equal(["김철수", "박서연"], p.Prays.Select(x => x.Name));
        Assert.Empty((await Today().GetAsync(_op, PlatformTodayService.Copies, _elem.Id, null)).Copies);
        Assert.Empty((await Today().GetAsync(_op, PlatformTodayService.Prays, _elem.Id, null)).Prays);
        Assert.Equal(3, p.Targets);   // 운영 중인 부서의 모든 소속원
    }

    [Fact]
    public async Task R423_활동이_없어도_신청이_기다리면_위에_보인다()
    {
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.MissionActivities.RemoveRange(raw.MissionActivities);
            raw.ReadingChapterReads.RemoveRange(raw.ReadingChapterReads);
            raw.SaveChanges();
        }
        var kids = (await Service().GetAsync(_op)).Tenants.Single(t => t.Id == _kids.Id);
        Assert.Equal((0, 1, true), (kids.Total, kids.Pending, kids.Busy));
    }

    [Fact]
    public void 읽은_곳은_책마다_이어진_장을_묶는다()
    {
        Assert.Equal("창세기 1~3 · 5장 · 출애굽기 2장", PlatformTodayService.Where([(1, 1), (1, 2), (1, 3), (1, 5), (2, 2), (1, 2)]));
    }

    [Fact]
    public async Task 부서별_오늘_표는_나이순이다()   // 2026-11-18 사용자
    {
        InMemoryDb.SeedTenant(_db, "jamsil-high", "JSHIGH");
        InMemoryDb.SeedTenant(_db, "jamsil-infant", "JSINFA");
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.Tenants.Single(t => t.Slug == "jamsil-high").Name = "잠실새내교회 고등부";
            raw.Tenants.Single(t => t.Slug == "jamsil-infant").Name = "잠실새내교회 영아부";
            raw.SaveChanges();
        }
        var names = (await Service().GetAsync(_op)).Tenants.Select(t => t.Name).ToList();
        Assert.True(names.IndexOf("잠실새내교회 영아부") < names.IndexOf("잠실새내교회 고등부"));
    }
}
