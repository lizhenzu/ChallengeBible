namespace ChallengeBible.Infrastructure.Data;

// 표 하나에 클래스 하나. 열 이름 · 형식은 물리 설계 참조 DDL 과 맞춘다.

/// <summary>영역 범위 표의 표시. 전역 필터 · RLS 대상.</summary>
public interface ITenantOwned
{
    int TenantId { get; }
}

public sealed class Tenant
{
    public int Id { get; set; }
    public required string Slug { get; set; }
    public required string Name { get; set; }
    public required string JoinCode { get; set; }
    public required string TimeZoneId { get; set; }
    public required string ThemeColor { get; set; }
    public string? AppName { get; set; }
    public string? AppShortName { get; set; }
    /// <summary>주일 출결 보고서 종이 맨 위 영문 머리글(R-253). null = "ATTENDANCE REPORT". 예: JAMSIL SAENAE CHURCH</summary>
    public string? ReportOrg { get; set; }
    /// <summary>예전 프로그램 켜기 · 끄기 칸(R-150). 2026-12-19 사용자: 네 도전(미션 · 통독 · 필사 · 365)은 모든 부서에서 늘 켬 — 끄고 켜는 기능을 없앴다(ADR 0158). 화면 · 코드는 이 값을 읽지 않는다. 열은 DB 호환으로만 남는다.</summary>
    public bool MissionEnabled { get; set; } = true;
    /// <summary>예전 칸(ADR 0158 참고). 읽지 않는다.</summary>
    public bool ReadingEnabled { get; set; } = true;
    /// <summary>예전 칸(ADR 0158 참고). 읽지 않는다.</summary>
    public bool CopyEnabled { get; set; } = true;
    /// <summary>「부모님과 함께하는 미션북」 칸을 메인화면에 보일지(ADR 0142, 2026-11-27 사용자 「유년부만 보이고 다른 부서는 숨김」). 기본 끔 — 마이그레이션이 유년부만 켠다. 기능이 아직 없어 켜져 있어도 흐리게 · 안 눌린다.</summary>
    public bool MissionBookEnabled { get; set; }
    public bool ReadingBoardPublic { get; set; } = true;
    /// <summary>참여 신청 화면의 부서 목록에 보이기(0059). 기본 꺼짐 — 꺼져도 부서 주소 · 코드로는 신청할 수 있다.</summary>
    public bool JoinListed { get; set; }
    /// <summary>
    /// 임시 부서 "처음 오신 분"(0064): 가입하면 승인 없이 바로 참여자가 되는 부서. 하나뿐이다.
    /// 순위 · 참여자 현황 · 가족팀 · "우리 부서" 숫자를 숨기고, 참여 신청 대상이 아니다.
    /// </summary>
    public bool IsLobby { get; set; }
    /// <summary>이 부서의 축하 단계(0077, R-100): "1000,2000,3000"(오름차순). null = 플랫폼 기본 규칙 값.</summary>
    public string? Milestones { get; set; }
    /// <summary>부서 순서 번호(ADR 0154). 작을수록 어린 부서 — 가족팀 주인공을 정할 때 쓴다. 기본값은 이름으로 채우고 플랫폼 관리자가 고친다.</summary>
    public int SortOrder { get; set; } = TenantOrder.Unknown;
    public string Status { get; set; } = TenantStatus.Active;
    public DateTime CreatedUtc { get; set; }
}

/// <summary>부서 순서 기본값(ADR 0154, R-390): 이름에 든 연령 낱말로 정한다(영아부 1 · 유아부 2 · 유치부 3 · 유년부 4 · 초등부 5 · 중등부 6 · 고등부 7 · 청년부 8 · 장년부 9 · 중년부 10 · 실버부 11, 맞는 이름이 없으면 맨 뒤).</summary>
public static class TenantOrder
{
    public const int Unknown = 999;
    private static readonly string[] Ages = ["영아부", "유아부", "유치부", "유년부", "초등부", "중등부", "고등부", "청년부", "장년부", "중년부", "실버부"];   // 플랫폼 부서 카드 순서(DeptOrder)와 같은 목록

    public static int FromName(string? name)
    {
        if (string.IsNullOrWhiteSpace(name)) return Unknown;
        for (var i = 0; i < Ages.Length; i++)
            if (name.Contains(Ages[i], StringComparison.Ordinal)) return i + 1;
        return Unknown;
    }
}

public static class TenantStatus
{
    public const string Active = "Active";
    public const string Suspended = "Suspended";
}

/// <summary>화면에 보이는 소속 상태: 신청 = SignupApplication PENDING, 승인 = DeptRoleUserAssoc 한 줄, 거절 = SignupApplication REJECTED.</summary>
public static class MembershipStatus
{
    public const string Requested = "Requested";
    public const string Approved = "Approved";
    public const string Rejected = "Rejected";
    public static readonly string[] All = [Requested, Approved, Rejected];
}

public static class Roles
{
    public const string Participant = "Participant";
    public const string Guardian = "Guardian";
    public const string Teacher = "Teacher";
    public const string TenantAdmin = "TenantAdmin";
    public static readonly string[] All = [Participant, Guardian, Teacher, TenantAdmin];
}

/// <summary>영역의 그해 시즌 시작일(0028). 행이 없으면 1월 1일.</summary>
public sealed class TenantSeason : ITenantOwned
{
    public int TenantId { get; set; }
    public short Year { get; set; }
    public DateOnly StartDate { get; set; }
    public DateTime ChangedUtc { get; set; }
    public required string ChangedByUserName { get; set; }
}
