using ChallengeBible.Infrastructure.Data;

namespace ChallengeBible.Web.Services;

/// <summary>
/// 가입 온보딩(ADR 0149, 확정 시안 signup-flow S3 ~ S6): S3 에서 고른 부서 · 역할로 바로 소속한다(R-340 과 같음).
/// 같은 이름 명부 후보가 있으면 S4 에서 연결 여부를 먼저 묻고, 연결하지 않을 때 이 고른 부서로 들어간다.
/// </summary>
public sealed class OnboardService(JoinService join, MessageService msgs)
{
    /// <summary>S3 역할 4개(시안 고정, 순서 그대로): 학생 · 교사 · 학부모 · 기타.</summary>
    public static readonly (string Kind, string Label)[] Roles =
        [(SignupRoleKind.Student, "학생"), (SignupRoleKind.Teacher, "교사"), (SignupRoleKind.Parent, "학부모"), (SignupRoleKind.Etc, "기타")];

    public static bool IsRole(string? kind) => Roles.Any(r => r.Kind == kind);

    /// <summary>S3 부서 칩: 가입 목록에 나오는 실제 부서(DB).</summary>
    public Task<List<JoinTarget>> DeptsAsync(CancellationToken ct = default) => join.ListedAsync(ct);

    /// <summary>고른 부서 · 역할로 바로 소속하고 그 부서 관리자 · 플랫폼 관리자에게 알린다. 실패하면 알림 문구를 돌려준다.</summary>
    public async Task<string?> PlaceAsync(string userName, string displayName, int tenantId, string roleKind, CancellationToken ct = default)
    {
        var target = (await join.ListedAsync(ct)).FirstOrDefault(d => d.TenantId == tenantId);
        if (target is null) return "부서를 다시 골라 주세요.";
        var (error, _) = await join.ApplyAsync(userName, tenantId, null, roleKind, ct);
        if (error != JoinError.None) return JoinService.Message(error);
        var role = Roles.FirstOrDefault(r => r.Kind == roleKind).Label ?? roleKind;
        var d = MessageService.ShortDept(target.Name, false);
        await msgs.NotifyDeptAsync(userName, tenantId, "부서 참여", $"{displayName}님이 {(d.Length > 0 ? d : "부서")}에 들어왔어요 · {role}\n가입하면서 바로 들어왔어요. 명부와 이어지지 않았으면 관리 › 사람 관리에서 이어 주세요.", ct);
        return null;
    }
}
