using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Tests.Support;
using ChallengeBible.Web.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ChallengeBible.Tests.Web;

/// <summary>
/// 쪽지 받는 사람 고르기(쪽지 시안 2026-11-30 · ADR 0149): R-376 사람 조회 가림(서버에서, 보는 사람 · 같은 부서에 따라),
/// R-377 이름 찾기(2글자 이상 · 모든 부서) · 부서 명단(내 부서, 플랫폼 관리자는 아무 부서).
/// </summary>
public partial class MessageTests
{
    private void Card(string key, Tenant t, string phone, byte m, byte d)
    {
        using var raw = InMemoryDb.Raw(_db);
        var id = raw.Users.Single(u => u.UserName == _u[key]).Id;
        var p = raw.People.IgnoreQueryFilters().FirstOrDefault(x => x.UserId == id && x.TenantId == t.Id);
        if (p is null) { p = new Person { TenantId = t.Id, Name = key, UserId = id }; raw.People.Add(p); }
        (p.Phone1, p.BirthMonth, p.BirthDay) = (phone, m, d);
        raw.SaveChanges();
    }

    private void Cards()
    {
        Card("eunhye", _kids, "010-2345-6789", 3, 14);
        Card("cheolsu", _kids, "01087654321", 7, 2);
        Card("minji", _elem, "010-3344-1122", 11, 5);
    }

    private async Task<T> Svc<T>(Func<MessageService, Task<T>> f)
    {
        using var scope = _app.Services.CreateScope();
        return await f(scope.ServiceProvider.GetRequiredService<MessageService>());
    }

    [Fact]
    public async Task R376_가림은_보는_사람과_같은_부서에_따라_서버에서()
    {
        Cards();
        // 플랫폼 관리자 → 모든 사람 전체 번호 · 생일
        var sa = await Svc(s => s.FindAsync("superadmin", "박민"));
        Assert.Equal(("010-3344-1122", "11월 5일", "초등부", "학생"), (sa.Single().Phone, sa.Single().Birthday, sa.Single().Dept, sa.Single().Role));

        // 교사 → 같은 부서 전체 · 생일 / 다른 부서 끝 4자리만
        var t1 = (await Svc(s => s.FindAsync(_u["eunhye"], "김철"))).Single();
        Assert.Equal(("010-8765-4321", "7월 2일"), (t1.Phone, t1.Birthday));
        var t2 = (await Svc(s => s.FindAsync(_u["eunhye"], "박민"))).Single();
        Assert.Equal(("****-1122", (string?)null), (t2.Phone, t2.Birthday));

        // 학생 → 같은 부서 끝 4자리 · 생일 / 다른 부서 끝 4자리만
        var s1 = (await Svc(s => s.FindAsync(_u["cheolsu"], "이은"))).Single();
        Assert.Equal(("****-6789", "3월 14일", "교사", "유년부"), (s1.Phone, s1.Birthday, s1.Role, s1.Dept));
        var s2 = (await Svc(s => s.FindAsync(_u["cheolsu"], "박민"))).Single();
        Assert.Equal(("****-1122", (string?)null), (s2.Phone, s2.Birthday));

        // 플랫폼 관리자 계정은 번호 · 생일 없음
        var boss = (await Svc(s => s.FindAsync(_u["cheolsu"], "운영"))).Single();
        Assert.Equal((MessageService.PlatformName, (string?)null, (string?)null), (boss.Role, boss.Phone, boss.Birthday));

        // ③ 받는 사람 카드: 이름 · 역할 · 부서만
        var pk = await Svc(s => s.PickedAsync(_u["cheolsu"], _u["eunhye"]));
        Assert.Equal(("이은혜", "교사", "유년부", (string?)null, (string?)null), (pk!.Name, pk.Role, pk.Dept, pk.Phone, pk.Birthday));

        Assert.Equal(("010-2345-6789", "02-123-4567", "****-5678", (string?)null), (MessageService.FullPhone("01023456789"), MessageService.FullPhone("021234567"), MessageService.Last4("010 1234 5678"), MessageService.Last4("12")));
    }

    [Fact]
    public async Task R377_이름_찾기는_2글자부터_모든_부서_명단은_내_부서만()
    {
        Cards();
        Assert.Empty(await Svc(s => s.FindAsync(_u["cheolsu"], "박")));   // 1글자는 찾지 않는다
        Assert.Single(await Svc(s => s.FindAsync(_u["cheolsu"], "박 민")));   // 다른 부서도 찾는다(띄어쓰기 무시)
        Assert.Empty(await Svc(s => s.FindAsync(_u["cheolsu"], "김철")));   // 나는 빠진다

        var mine = await Svc(s => s.RosterAsync(_u["cheolsu"], null));
        Assert.Equal((_kids.Id, "유년부"), (mine!.Value.Id, mine.Value.Name));
        Assert.Equal(["이은혜"], mine.Value.People.Select(p => p.Name));   // 나는 빠지고 다른 부서 사람은 없다
        Assert.Null(await Svc(s => s.RosterAsync(_u["cheolsu"], _elem.Id)));   // 남의 부서 명단은 못 본다
        var elem = await Svc(s => s.RosterAsync("superadmin", _elem.Id));
        Assert.Equal(["박민지"], elem!.Value.People.Select(p => p.Name));   // 플랫폼 관리자는 아무 부서
        Assert.Equal(["유년부"], (await Svc(s => s.RosterDeptsAsync(_u["cheolsu"]))).Select(d => d.Name));
        Assert.Equal(2, (await Svc(s => s.RosterDeptsAsync("superadmin"))).Count);
    }
}
