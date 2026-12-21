using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Account;

/// <summary>
/// S3 부서 · 역할 고르기(ADR 0149, 확정 시안 signup-flow S3). 둘 다 골라야 「다음」이 켜진다.
/// 「다음」 · 「나중에 할래요」 모두 같은 이름 명부 후보가 있으면 S4(`/account/match`), 없으면 「다음」은 바로 소속 → S6, 「나중에」는 임시 부서 그대로 → S6.
/// 2026-12-18 사용자 「최신 하나의 화면으로 통일」: 부서 고르기는 이 화면 하나뿐이다. 예전 `/join` · 「내 부서 참여」 버튼 · 부서 주소로 온 손님도 여기로 온다.
/// 부서 초대 주소(`?code=`)로 오면 목록에 없는 부서도 칩으로 보이고 미리 골라 둔다.
/// </summary>
public class OnboardModel(OnboardService onboard, RosterLinkService roster, AccountService accounts, LookupLimiter limiter) : PageModel, ITitled
{
    public string Title => "부서와 역할";

    [BindProperty] public int TenantId { get; set; }
    [BindProperty] public string? RoleKind { get; set; }
    /// <summary>부서 초대 코드(0045). 부서 주소로 들어왔거나 관리자가 준 주소.</summary>
    [BindProperty(SupportsGet = true)] public string? Code { get; set; }
    [TempData] public string? OnbErr { get; set; }

    public List<(int Id, string Label, string Full)> Depts { get; private set; } = [];
    public string? Error { get; private set; }

    private string Me => User.UserName()!;

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (await InDeptAsync(ct)) return Redirect(await accounts.HomePathAsync(Me, ct));
        Error = OnbErr;
        LimitCode();
        await LoadAsync(ct);
        if (TenantId == 0 && !string.IsNullOrWhiteSpace(Code) && await onboard.FindAsync(Code, ct) is { } found) TenantId = found.TenantId;   // 초대 주소로 온 부서를 골라 둔다
        return Page();
    }

    public async Task<IActionResult> OnPostNextAsync(CancellationToken ct)
    {
        if (await InDeptAsync(ct)) return Redirect(await accounts.HomePathAsync(Me, ct));
        LimitCode();
        if (TenantId == 0 || !OnboardService.IsRole(RoleKind))
        {
            Error = "부서와 역할을 모두 골라 주세요.";
            await LoadAsync(ct);
            return Page();
        }
        if ((await roster.CandidatesAsync(Me, ct)).Count > 0) return Redirect($"/account/match?t={TenantId}&r={RoleKind}" + (string.IsNullOrWhiteSpace(Code) ? "" : "&c=" + Uri.EscapeDataString(Code)));
        Error = await onboard.PlaceAsync(Me, User.DisplayName() ?? "", TenantId, RoleKind!, ct, Code);
        if (Error is null) return Redirect("/account/done");
        await LoadAsync(ct);
        return Page();
    }

    public async Task<IActionResult> OnPostLaterAsync(CancellationToken ct) =>
        Redirect((await roster.CandidatesAsync(Me, ct)).Count > 0 ? "/account/match" : "/account/done");

    /// <summary>초대 코드 찾기는 계정당 1분 10회(0048 결정 6, 코드 맞히기 막기 — 예전 /join 과 같다). 넘으면 코드를 쓰지 않는다.</summary>
    private void LimitCode()
    {
        if (string.IsNullOrWhiteSpace(Code) || limiter.TryTake(Me)) return;
        Code = null;
        Error = "너무 여러 번 찾았어요. 1분 뒤에 다시 해 주세요.";
    }

    private async Task<bool> InDeptAsync(CancellationToken ct) =>
        (await accounts.MyMembershipsAsync(Me, ct)).Any(m => !m.IsLobby && m.Status == MembershipStatus.Approved);

    private async Task LoadAsync(CancellationToken ct)
    {
        var list = await onboard.DeptsAsync(Code, ct);
        var shorts = list.Select(d => RosterLinkService.ShortDept(d.Name)).ToList();
        // 짧은 이름(유년부)이 겹치면(교회가 여럿) 전체 이름으로
        Depts = list.Select((d, i) => (d.TenantId, shorts.Count(x => x == shorts[i]) > 1 ? d.Name : shorts[i], d.Name)).ToList();
    }
}
