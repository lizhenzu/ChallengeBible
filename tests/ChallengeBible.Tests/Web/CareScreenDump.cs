using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace ChallengeBible.Tests.Web;

/// <summary>
/// 챙길 아이 · 선물 처리 화면 저장(디자인 캔버스 대지 01 · 02 · 03 과 나란히 놓고 보는 용도, 2026-12-01). CB_SCREENS_DIR 이 있을 때만 파일을 쓴다.
/// 칸마다 한 건 이상: 선물 선택 전(링크 안 보냄 · 보냄 · 계정 없음) · 구매 대상 · 구매 완료 · 전달 완료 · 취소. 오늘 = 2027-01-05(화).
/// </summary>
public partial class CareScreenDump : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _app;
    private readonly string _db = InMemoryDb.NewName();
    private readonly long _buyId, _pickId;

    public CareScreenDump(WebApplicationFactory<Program> app)
    {
        _app = app.WithWebHostBuilder(b => b.ConfigureServices(s =>
        {
            s.AddScoped<IAppDb>(sp => new InMemoryDb(_db, sp.GetRequiredService<RequestScope>()));
            s.AddSingleton<ISystemDb>(new InMemorySystemDb(_db));
            s.RemoveAll<TimeProvider>();
            s.AddSingleton<TimeProvider>(FixedTime.SeoulMorning());
        }));
        var kids = InMemoryDb.SeedTenant(_db, "kids", "KIDS01");
        string Kid(string email, string name) => InMemoryDb.SeedMembership(_db, kids.Id, InMemoryDb.SeedAccount(_db, email, name).UserName!, MembershipStatus.Approved, Roles.Participant).UserName;
        var yujin = Kid("yujin@example.com", "문유진");
        var naon = Kid("naon@example.com", "서나온");
        var dong = Kid("dong@example.com", "조동석");
        var jiun = Kid("jiun@example.com", "송지은");
        var junho = Kid("junho@example.com", "이준호");
        InMemoryDb.SeedMembership(_db, kids.Id, InMemoryDb.SeedAccount(_db, "admin@example.com", "윤동호").UserName!, MembershipStatus.Approved, Roles.Teacher, Roles.TenantAdmin);
        InMemoryDb.SeedMembership(_db, kids.Id, InMemoryDb.SeedAccount(_db, "boo@example.com", "박부장").UserName!, MembershipStatus.Approved, Roles.Teacher);
        using var raw = InMemoryDb.Raw(_db);
        foreach (var u in raw.Users) u.PasswordHash = new PasswordHasher<AppUser>().HashPassword(u, "1234");
        raw.DeptRoles.Single(d => d.UserId == raw.Users.Single(u => u.Email == "boo@example.com").Id).RoleCode = "T1005";   // 부장(임원)
        var team = new FamilyTeam { TenantId = kids.Id, Name = "강난강", InsertDT = DateTime.UtcNow, UpdateDT = DateTime.UtcNow };
        raw.FamilyTeams.Add(team);
        var p1 = new Person { TenantId = kids.Id, Name = "백은원", CreatedUtc = DateTime.UtcNow };
        var p2 = new Person { TenantId = kids.Id, Name = "한지우", CreatedUtc = DateTime.UtcNow };
        raw.People.AddRange(p1, p2);
        var lego = new GiftItem { Name = "문구세트", Price = 3370, CoupangUrl = "https://www.coupang.com/vp/products/1", Status = GiftItemStatus.Active };
        raw.GiftItems.Add(lego);
        raw.SaveChanges();
        DateTime D(int m, int d) => new(m == 12 ? 2026 : 2027, m, d, 1, 0, 0, DateTimeKind.Utc);
        Gift G(string kind, string state, string key, int max, string? user = null, int? person = null) => new()
        {
            TenantId = kids.Id, Kind = kind, State = state, Year = 2027, SourceKey = key, MaxAmount = max, UserName = user, PersonId = person, CreatedUtc = D(12, 28),
        };
        var pickNoLink = G(GiftKinds.Birthday, GiftStates.Open, "B2027-0108", 3000, person: p1.Id); pickNoLink.OpenUntil = new DateOnly(2027, 1, 15);
        var pickLinked = G(GiftKinds.Birthday, GiftStates.Open, "B2027-0103", 3000, yujin); pickLinked.OpenUntil = new DateOnly(2027, 1, 6);
        var pickToday = G(GiftKinds.Reading, GiftStates.Open, "R2", 5000, junho); pickToday.OpenUntil = new DateOnly(2027, 1, 5); pickToday.OpenFrom = new DateOnly(2026, 12, 29);
        var buy = G(GiftKinds.Personal, GiftStates.Picked, "P1", 5000, yujin); buy.GiftItemId = lego.Id; buy.ItemName = "문구세트"; buy.ItemPrice = 3370; buy.PickedUtc = D(1, 3); buy.PointsUsed = 1000;
        var buy2 = G(GiftKinds.Personal, GiftStates.Picked, "P2", 5000, dong); buy2.ItemName = "연필 세트"; buy2.ItemPrice = 4200; buy2.PickedUtc = D(12, 30); buy2.PointsUsed = 2000;
        var give = G(GiftKinds.Family, GiftStates.Purchased, "T2027-1000", 10000); give.FamilyTeamId = team.Id; give.ItemName = "보드게임"; give.ItemPrice = 9900; give.PickedUtc = D(12, 29); give.PurchasedUtc = D(1, 2);
        var give2 = G(GiftKinds.Copy, GiftStates.Purchased, "CN", 5000, naon); give2.ItemName = "필사 기념 선물"; give2.ItemPrice = 5000; give2.PickedUtc = D(12, 30); give2.PurchasedUtc = D(1, 4); give2.OpenFrom = new DateOnly(2026, 12, 28);
        var done = G(GiftKinds.Personal, GiftStates.Delivered, "P3", 10000, jiun); done.ItemName = "색연필 세트"; done.ItemPrice = 9900; done.PickedUtc = D(12, 20); done.PurchasedUtc = D(12, 22); done.DeliveredUtc = D(12, 27);
        var cancel = G(GiftKinds.Birthday, GiftStates.Cancelled, "B2026-1220", 3000, person: p2.Id); cancel.ItemName = "스티커북"; cancel.ItemPrice = 3000;
        raw.Gifts.AddRange(pickNoLink, pickLinked, pickToday, buy, buy2, give, give2, done, cancel);
        raw.SaveChanges();
        var admin = raw.Users.Single(u => u.Email == "admin@example.com").UserName;
        raw.GiftLogs.AddRange(
            new GiftLog { TenantId = kids.Id, GiftId = pickLinked.Id, Action = GiftActions.Link, ActorUserName = admin, AtUtc = D(1, 2) },
            new GiftLog { TenantId = kids.Id, GiftId = buy.Id, Action = GiftActions.Pick, ActorUserName = yujin, AtUtc = D(1, 3) },
            new GiftLog { TenantId = kids.Id, GiftId = give.Id, Action = GiftActions.Purchase, ActorUserName = admin, AtUtc = D(1, 2) },
            new GiftLog { TenantId = kids.Id, GiftId = cancel.Id, Action = GiftActions.Cancel, ActorUserName = admin, AtUtc = D(12, 22) });
        raw.SaveChanges();
        _buyId = buy.Id; _pickId = pickLinked.Id;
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

    [Fact]
    public async Task 챙길_아이와_선물_처리_화면을_저장한다()
    {
        var admin = await Login("admin@example.com");
        var pick = await admin.GetStringAsync("/kids/admin/gifts");
        Assert.Contains("링크를 아직 안 보냄", pick);
        Assert.Contains("링크 보냄 · 응답 없음", pick);
        Assert.Contains("카톡으로 선물선택링크보내기", pick);
        Assert.Contains("오늘 마감", pick);
        if (Environment.GetEnvironmentVariable("CB_SCREENS_DIR") is null) return;
        await ScreenDump.Write(await admin.GetStringAsync("/kids/todo"), "care-01-챙길아이-관리자");
        await ScreenDump.Write(await (await Login("boo@example.com")).GetStringAsync("/kids/todo"), "care-02-챙길아이-임원");
        await ScreenDump.Write(pick, "care-03-선물처리-선택전");
        foreach (var (s, n) in new[] { ("buy", "04-구매대상"), ("give", "05-구매완료"), ("done", "06-전달완료"), ("cancel", "07-취소") })
            await ScreenDump.Write(await admin.GetStringAsync($"/kids/admin/gifts?s={s}"), $"care-{n}");
        await ScreenDump.Write(await admin.GetStringAsync($"/kids/admin/gifts?s=buy&hit={_buyId}"), "care-08-도착");
        var token = TokenRx().Match(pick).Groups[1].Value;
        var r = await admin.PostAsync("/kids/admin/gifts?handler=Link", new FormUrlEncodedContent(new Dictionary<string, string> { ["id"] = _pickId.ToString(), ["s"] = "pick", ["__RequestVerificationToken"] = token }));
        await ScreenDump.Write(await admin.GetStringAsync(r.Headers.Location!.OriginalString), "care-09-링크팝업");
    }
}
