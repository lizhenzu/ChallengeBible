using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Tests.Web;

public class AccountAndJoinServiceTests
{
    private readonly string _db = InMemoryDb.NewName();
    private static readonly TimeProvider Time = TimeProvider.System;

    private AccountService Accounts(RequestScope? scope = null) => new(new InMemoryDb(_db, scope ?? new RequestScope()), Time, TestEnv.Dev);
    private (JoinService Join, RequestScope Scope) Join()
    {
        var scope = new RequestScope();
        return (new JoinService(new InMemoryDb(_db, scope), new InMemorySystemDb(_db), scope, Time), scope);
    }

    private async Task<AppUser> SignUp(string id = "cheolsu@example.com", string name = "김철수", string pw = "1234")
    {
        var (a, e) = await Accounts().SignUpAsync(new SignUpInput(name, id, pw, pw));
        Assert.True(e.Ok, string.Join(",", e.Values));
        return a!;
    }

    [Fact]
    public async Task R137_가입은_이름_이메일_비밀번호만()
    {
        var a = await SignUp(id: "CheolSu@Example.com");
        Assert.Equal("cheolsu@example.com", a.Email);   // 이메일은 소문자로
        Assert.NotEqual("1234", a.PasswordHash);   // 비밀번호는 해시로만
    }

    [Theory]
    [InlineData("", "cheolsu@example.com", "1234", "1234", "DisplayName")]
    [InlineData("철수", "cheolsu", "1234", "1234", "Email")]   // @ 없는 옛 아이디는 이메일로 못 쓴다(ADR 0050)
    [InlineData("철수", "ab@", "1234", "1234", "Email")]
    [InlineData("철수", "cheol su@example.com", "1234", "1234", "Email")]
    [InlineData("철수", "cheolsu@example.com", "123", "123", "Password")]
    [InlineData("철수", "cheolsu@example.com", "1234", "4321", "PasswordConfirm")]
    public async Task 가입_입력_검사(string name, string id, string pw, string pw2, string field)
    {
        var (a, e) = await Accounts().SignUpAsync(new SignUpInput(name, id, pw, pw2));
        Assert.Null(a);
        Assert.True(e.ContainsKey(field));
    }

    [Fact]
    public async Task 같은_이메일은_가입할_수_없다()
    {
        await SignUp();
        var (a, e) = await Accounts().SignUpAsync(new SignUpInput("다른 철수", "cheolsu@example.com", "5678", "5678"));
        Assert.Null(a);
        Assert.Contains("이미", e["Email"]);
    }

    [Fact]
    public async Task 로그인은_비밀번호가_맞아야()
    {
        await SignUp();
        Assert.NotNull((await Accounts().LoginAsync("CHEOLSU@EXAMPLE.COM", "1234")).Account);
        var wrong = await Accounts().LoginAsync("cheolsu@example.com", "0000");
        Assert.Null(wrong.Account);
        Assert.Equal("아이디(이메일) 또는 비밀번호가 맞지 않아요. 다시 확인해 주세요.", wrong.Error);
        // 없는 이메일도 같은 문구(이메일이 있는지 알려 주지 않음)
        Assert.Equal(wrong.Error, (await Accounts().LoginAsync("nobody@example.com", "1234")).Error);
    }

    [Fact]
    public async Task 참여_코드로_찾기_정지된_부서는_없음과_같다_0048()
    {
        InMemoryDb.SeedTenant(_db, "jamsil-kids", "JSKIDS");
        InMemoryDb.SeedTenant(_db, "saebit-summer", "SBSUM6", TenantStatus.Suspended);
        var (join, _) = Join();
        Assert.Equal("잠실새내교회 유년부", (await join.LookupAsync(" jskids "))!.Name);
        Assert.Null(await join.LookupAsync("SBSUM6"));
        Assert.Null(await join.LookupAsync("NOPE00"));
    }

    [Fact]
    public async Task R340_참여하면_승인_없이_바로_그_부서_소속이_되고_명부_줄이_생긴다()
    {
        var me = await SignUp();
        var t = InMemoryDb.SeedTenant(_db, "jamsil-kids", "JSKIDS");
        var (join, scope) = Join();

        var (err, id) = await join.ApplyAsync(me.UserName!, "JSKIDS", SignupRoleKind.Student);

        Assert.Equal(JoinError.None, err);
        Assert.Equal(t.Id, scope.TenantId);
        using var raw = InMemoryDb.Raw(_db);
        var m = raw.SignupApplications.Single(x => x.Id == id);
        Assert.Equal(SignupStatus.Approved, m.Status);   // 승인 없이 바로(2026-11-20)
        Assert.Equal(t.Id, m.TenantId);
        Assert.Equal(SignupRoleKind.Student, m.RoleKind);
        Assert.Equal(UserRole.StudentCode, raw.DeptRoles.Single(d => d.UserId == me.Id).RoleCode);
        Assert.Single(raw.People.Where(p => p.TenantId == t.Id && p.UserId == me.Id));
        Assert.Equal((1, "jamsil-kids"), ((await Accounts().WhereToGoAsync(me.UserName!)).ApprovedCount, (await Accounts().WhereToGoAsync(me.UserName!)).OnlyTenantSlug));
    }

    [Fact]
    public async Task 교사_관리자는_신청할_수_없다()
    {
        var me = await SignUp();
        InMemoryDb.SeedTenant(_db, "jamsil-kids", "JSKIDS");
        var (join, _) = Join();
        Assert.Equal(JoinError.BadRole, (await join.ApplyAsync(me.UserName!, "JSKIDS", "X")).Error);
        Assert.Equal(JoinError.NoRole, (await join.ApplyAsync(me.UserName!, "JSKIDS", "")).Error);
    }

    [Fact]
    public async Task 같은_부서에_두_번_신청할_수_없다()
    {
        var me = await SignUp();
        InMemoryDb.SeedTenant(_db, "jamsil-kids", "JSKIDS");
        Assert.Equal(JoinError.None, (await Join().Join.ApplyAsync(me.UserName!, "JSKIDS", SignupRoleKind.Student)).Error);
        Assert.Equal(JoinError.AlreadyMember, (await Join().Join.ApplyAsync(me.UserName!, "JSKIDS", SignupRoleKind.Student)).Error);
    }

    [Fact]
    public async Task 신청_취소는_신청_상태일_때만_바로_소속된_뒤에는_취소할_것이_없다()
    {
        var me = await SignUp();
        var t = InMemoryDb.SeedTenant(_db, "jamsil-kids", "JSKIDS");
        await Join().Join.ApplyAsync(me.UserName!, "JSKIDS", SignupRoleKind.Student);
        Assert.False(await Join().Join.CancelAsync(me.UserName!, t.Id));   // 승인 없이 바로 소속(R-340) — 기다리는 신청이 없다
        using var raw = InMemoryDb.Raw(_db);
        Assert.Single(raw.SignupApplications);
    }

    [Fact]
    public async Task 로그인_후_갈곳은_승인된_소속_수로_0045()
    {
        var me = await SignUp();
        var a = InMemoryDb.SeedTenant(_db, "jamsil-kids", "JSKIDS");
        var b = InMemoryDb.SeedTenant(_db, "jamsil-elem", "JSELEM");
        using (var raw = InMemoryDb.Raw(_db))
        {
            InMemoryDb.SeedMembership(_db, a.Id, me.UserName!, MembershipStatus.Approved, Roles.Participant);
            raw.SaveChanges();
        }
        var go = await Accounts().WhereToGoAsync(me.UserName!);
        Assert.Equal((1, "jamsil-kids"), (go.ApprovedCount, go.OnlyTenantSlug));

        using (var raw = InMemoryDb.Raw(_db))
        {
            InMemoryDb.SeedMembership(_db, b.Id, me.UserName!, MembershipStatus.Approved, Roles.Participant);
            raw.SaveChanges();
        }
        go = await Accounts().WhereToGoAsync(me.UserName!);
        Assert.Equal((2, (string?)null), (go.ApprovedCount, go.OnlyTenantSlug));
    }

    [Fact]
    public async Task 임시_비밀번호_뒤에는_새_비밀번호로_바꾼다_0035()
    {
        var me = await SignUp();
        using (var raw = InMemoryDb.Raw(_db))
        {
            raw.UserSettings.Add(new UserSetting { UserName = me.UserName!, MustChangePassword = true });
            raw.SaveChanges();
        }
        Assert.True(await Accounts().MustChangePasswordAsync(me.UserName!));
        Assert.True((await Accounts().ChangePasswordAsync(me.UserName!, "5678", "5678")).Ok);
        Assert.False(await Accounts().MustChangePasswordAsync(me.UserName!));
        Assert.NotNull((await Accounts().LoginAsync("cheolsu@example.com", "5678")).Account);
    }
}
