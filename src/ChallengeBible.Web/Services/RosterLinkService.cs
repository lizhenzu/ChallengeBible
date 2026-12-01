using ChallengeBible.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

/// <summary>명부 같은 이름 후보 한 줄(R-341 고침, ADR 0149): 부서와 생일(월 · 일)을 가리지 않고 보인다. 전화는 보이지 않는다.</summary>
public sealed record RosterCandidate(int PersonId, int TenantId, string Dept, string? Birth);

public enum LinkError { None, NotFound, AlreadyMember }

/// <summary>
/// 가입 중 명부 연결(ADR 0149 — ADR 0119 의 본인 확인을 바꿈, R-341): 모든 부서 명부에서 내 이름과 같은(띄어쓰기 무시) · 아직 계정 없는 줄을 찾아
/// "부서 · 생일"로 보이고, 본인이 고르고 「연결하기」를 누르면 확인 없이 그 줄에 계정을 잇고 그 부서 · 명부의 역할로 바로 들어간다.
/// </summary>
public sealed class RosterLinkService(ISystemDb systemDb, TimeProvider time)
{
    /// <summary>"3월 14일" — 생일이 없으면 null.</summary>
    public static string? BirthText(Person p) =>
        p is { BirthMonth: > 0, BirthDay: > 0 } ? $"{p.BirthMonth}월 {p.BirthDay}일" : null;

    /// <summary>같은 이름 찾기는 띄어쓰기를 무시한다(2026-11-30 사용자, R-228 과 같은 기준: <see cref="PeopleService.Key"/>). 아래 <see cref="Same"/> 으로 한 번 더 거른다.</summary>
    private static IQueryable<Person> Open(AppDbContext sys, string name) =>
        from p in sys.People.IgnoreQueryFilters()
        join t in sys.Tenants on p.TenantId equals t.Id
        where p.Name.Replace(" ", "") == PeopleService.Key(name) && p.UserId == null && p.LeftOn == null && !t.IsLobby && t.Status == TenantStatus.Active
        select p;

    /// <summary>내 이름과 같은 명부 줄들. 이미 정식 부서에 있으면 없다.</summary>
    public async Task<IReadOnlyList<RosterCandidate>> CandidatesAsync(string userName, CancellationToken ct = default)
    {
        await using var sys = systemDb.Create(userName);
        var me = await sys.Users.AsNoTracking().SingleOrDefaultAsync(u => u.UserName == userName, ct);
        if (me is null || await InDeptAsync(sys, me.Id, ct)) return [];
        var name = AppUser.FullName(me.LastName, me.FirstName).Trim();
        if (name.Length == 0) return [];
        var rows = (await (from p in Open(sys, name) join t in sys.Tenants on p.TenantId equals t.Id orderby t.Name, p.Id select new { p, t.Name }).ToListAsync(ct))
            .Where(r => Same(r.p.Name, name)).ToList();
        return rows.Select(r => new RosterCandidate(r.p.Id, r.p.TenantId, ShortDept(r.Name), BirthText(r.p))).ToList();
    }

    /// <summary>고른 줄과 잇고 그 부서 · 명부의 역할로 들어간다(확인 없음). 성공하면 부서 주소(Slug)를 돌려준다.</summary>
    public async Task<(LinkError Error, string? Slug, string Dept, int TenantId)> LinkAsync(string userName, int personId, CancellationToken ct = default)
    {
        await using var sys = systemDb.Create(userName);
        var me = await sys.Users.SingleOrDefaultAsync(u => u.UserName == userName, ct);
        if (me is null) return (LinkError.NotFound, null, "", 0);
        if (await InDeptAsync(sys, me.Id, ct)) return (LinkError.AlreadyMember, null, "", 0);
        var name = AppUser.FullName(me.LastName, me.FirstName).Trim();
        var p = await Open(sys, name).FirstOrDefaultAsync(x => x.Id == personId, ct);
        if (p is null || !Same(p.Name, name)) return (LinkError.NotFound, null, "", 0);
        var t = await sys.Tenants.AsNoTracking().SingleAsync(x => x.Id == p.TenantId, ct);
        var role = string.IsNullOrEmpty(p.RoleCode) ? UserRole.StudentCode : p.RoleCode;
        var (err, _) = await DeptMembership.PlaceAsync(sys, me, p.TenantId, role, time.GetUtcNow().UtcDateTime, ct, linkPersonId: p.Id, actor: userName);
        return err == MoveError.None ? (LinkError.None, t.Slug, ShortDept(t.Name), t.Id) : (LinkError.AlreadyMember, null, ShortDept(t.Name), t.Id);
    }

    private static bool Same(string a, string b) => PeopleService.Key(a) == PeopleService.Key(b);

    public async Task<int> TenantOfSlugAsync(string slug, CancellationToken ct = default)
    {
        await using var sys = systemDb.Create("system");
        return await sys.Tenants.Where(t => t.Slug == slug).Select(t => t.Id).SingleAsync(ct);
    }

    private static async Task<bool> InDeptAsync(AppDbContext sys, string userId, CancellationToken ct) =>
        await (from d in sys.DeptRoles join t in sys.Tenants on d.TenantId equals t.Id where d.UserId == userId && !t.IsLobby select d).AnyAsync(ct);

    public static string ShortDept(string name)
    {
        var i = name.Trim().LastIndexOf(' ');
        return i <= 0 ? name.Trim() : name[(i + 1)..].Trim();
    }

    public static string Message(LinkError e) => e switch
    {
        LinkError.AlreadyMember => "이미 부서에 함께하고 있어요. 한 사람은 한 부서에만 참여할 수 있어요.",
        _ => "이 명부 줄은 고를 수 없어요. 다시 골라 주세요.",
    };
}
