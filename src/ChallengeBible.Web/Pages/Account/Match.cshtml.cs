using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Account;

/// <summary>
/// S4 후보 선택 + S5 연결 확인 모달(ADR 0149, R-341 고침). 이름이 완전히 같은 · 계정 없는 명부 줄을 "부서 · 생일"로 보이고,
/// 「이 사람이에요」 → 모달 「연결하기」면 확인 없이 그 줄과 잇는다(그 줄의 부서 · 역할로 들어감, S3 에서 고른 부서보다 앞선다).
/// 「그냥 회원가입만 할래요」 · 「그냥 가입하고 마치기」면 S3 에서 고른 부서 · 역할로(고르지 않았으면 임시 부서 그대로) → S6.
/// </summary>
public class MatchModel(RosterLinkService roster, OnboardService onboard, MessageService msgs, LookupLimiter limiter) : PageModel, ITitled
{
    public string Title => "혹시 이분인가요?";

    [BindProperty(SupportsGet = true, Name = "t")] public int T { get; set; }
    [BindProperty(SupportsGet = true, Name = "r")] public string? R { get; set; }
    /// <summary>S3 에서 부서 초대 코드로 고른 부서면 그 코드(목록 밖 부서에 넣으려면 필요).</summary>
    [BindProperty(SupportsGet = true, Name = "c")] public string? C { get; set; }
    [BindProperty] public int PersonId { get; set; }
    [TempData] public string? OnbErr { get; set; }

    public IReadOnlyList<RosterCandidate> Candidates { get; private set; } = [];
    public string Name { get; private set; } = "";
    public string? Error { get; private set; }

    private string Me => User.UserName()!;

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        Candidates = await roster.CandidatesAsync(Me, ct);
        if (Candidates.Count == 0) return Redirect(T > 0 ? "/account/onboard" : "/account/done");
        Name = User.DisplayName() ?? "";
        return Page();
    }

    public async Task<IActionResult> OnPostLinkAsync(CancellationToken ct)
    {
        var (err, _, dept, tenantId) = await roster.LinkAsync(Me, PersonId, ct);
        if (err == LinkError.None)
        {
            await msgs.NotifyDeptAsync(Me, tenantId, "부서 참여", $"{User.DisplayName()}님이 {dept}에 들어왔어요 · 가입하면서 명부의 같은 이름 줄과 이어졌어요.", ct);
            return Redirect("/account/done");
        }
        Error = RosterLinkService.Message(err);
        Candidates = await roster.CandidatesAsync(Me, ct);
        if (Candidates.Count == 0) return Redirect("/account/done");
        Name = User.DisplayName() ?? "";
        return Page();
    }

    public async Task<IActionResult> OnPostSkipAsync(CancellationToken ct)
    {
        if (!string.IsNullOrWhiteSpace(C) && !limiter.TryTake(Me)) C = null;   // 초대 코드 찾기 횟수 제한(0048 결정 6)
        if (T > 0 && OnboardService.IsRole(R) && await onboard.PlaceAsync(Me, User.DisplayName() ?? "", T, R!, ct, C) is { } err)
        {
            OnbErr = err;
            return Redirect("/account/onboard");
        }
        return Redirect("/account/done");
    }

    /// <summary>"홍길동이라는" · "김하나라는" — 마지막 글자 받침에 따라.</summary>
    public static string NameRaneun(string name)
    {
        if (name.Length == 0) return name;
        var c = name[^1];
        var batchim = c is >= '가' and <= '힣' && (c - '가') % 28 != 0;
        return name + (batchim ? "이라는" : "라는");
    }

    /// <summary>1 ~ 9 는 "한 분 · 두 분 …", 그 위는 "10분".</summary>
    public static string Count(int n) => n is >= 1 and <= 9 ? new[] { "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉" }[n - 1] + " 분" : $"{n}분";
}
