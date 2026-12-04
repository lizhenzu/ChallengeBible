using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Services;

namespace ChallengeBible.Web.Tenancy;

/// <summary>
/// 부서 주소(`/{slug}/…`)로 정한 이 요청의 부서와 내 소속(1-2 요청 처리 순서: 쿠키 → 주소 → 소속 · 역할 → 권한).
/// <see cref="TenantPageFilter"/> 가 채운다.
/// </summary>
public sealed class TenantContext
{
    public Tenant? Tenant { get; private set; }
    public int? MembershipId { get; private set; }
    public string? MembershipStatus { get; private set; }
    /// <summary>내 역할 코드(T1001 등). 없으면 학부모.</summary>
    public string? RoleCode { get; private set; }
    public IReadOnlySet<string> Roles { get; private set; } = new HashSet<string>();

    public Tenant Current => Tenant ?? throw new InvalidOperationException("부서 주소가 아닌 요청이에요.");
    public bool IsApproved => MembershipStatus == Infrastructure.Data.MembershipStatus.Approved;
    public bool Has(string role) => IsApproved && Roles.Contains(role);
    public bool IsAdmin => Has(Infrastructure.Data.Roles.TenantAdmin);
    public bool IsStaff => IsAdmin || Has(Infrastructure.Data.Roles.Teacher);
    /// <summary>임시 부서 "처음 오신 분"(0064): 순위 · 참여자 현황 · 가족팀 · "우리 부서" 숫자를 숨긴다(모르는 사람끼리 이름 · 기록이 보이지 않게).</summary>
    public bool IsLobby => Tenant?.IsLobby == true;
    public string AppName => Tenant?.AppName ?? Services.BrandingService.DefaultName;   // 0038 — 비어 있으면 기본 이름
    public string AppShortName => Tenant?.AppShortName ?? Services.BrandingService.DefaultShortName;

    /// <summary>
    /// 가족팀 손님(ADR 0154, R-388): 이 부서에 소속은 없지만 이 부서 가족팀의 구성원. 팀보기방(IFamilyGuestPage)만 쓴다.
    /// RoleCode 는 자기 부서의 역할 코드(팀 규칙에만 쓴다). 화면 권한(Roles)은 없다.
    /// </summary>
    public bool IsFamilyGuest { get; private set; }

    internal void SetFamilyGuest(string? roleCode)
    {
        IsFamilyGuest = true;
        RoleCode = roleCode;
    }

    internal void Set(Tenant tenant, DeptRoleUserAssoc? me, bool isAdmin = false)
    {
        Tenant = tenant;
        MembershipId = me?.Id;
        MembershipStatus = me is null ? null : Infrastructure.Data.MembershipStatus.Approved;
        RoleCode = me?.RoleCode;
        Roles = me is null ? new HashSet<string>() : UserRole.ScreenRoles(me.RoleCode, isAdmin).ToHashSet();
    }
}

/// <summary>가족팀 손님(다른 부서 팀원)도 GET · POST 로 쓰는 화면(팀보기방 · 팀 응원, ADR 0154).</summary>
public interface IFamilyGuestPage;

/// <summary>이 화면을 쓸 수 있는 역할(하나라도 있으면 통과). 붙이지 않으면 승인된 소속이면 된다(R-130).</summary>
[AttributeUsage(AttributeTargets.Class)]
public sealed class TenantRolesAttribute(params string[] roles) : Attribute
{
    public IReadOnlyList<string> Roles { get; } = roles;
}
