using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Account;

/// <summary>
/// `/account/test-login` 테스트 로그인(2026-12-04 사용자, 확정 시안 테스트로그인-시안): 정식 로그인 화면의 [로그인(테스트)]에서 온다.
/// ① 시나리오 — 시나리오 표(app.TestScenario)를 읽어 부서 칩 · 버튼을 그린다(TestTools:Enabled 일 때만). 누르면 그 가짜 계정으로 비밀번호 없이 들어간다.
///    플랫폼 관리자(또는 가장 중)가 누르면 가장으로 들어가 [복귀]로 돌아온다.
/// ② 데모 로그인(영상 촬영용, ADR 0143) · ③ 관리자 · 부서 대표 학생 로그인(R-364 · R-367) — 예전 로그인 화면 TEMP 카드에서 옮겼다.
/// 출시 때는 로그인 화면의 [로그인(테스트)] 버튼만 지우면 된다.
/// </summary>
public class TestLoginModel(TestToolsService tools, AccountService accounts, UserSwitchService switcher, DemoLoginService demo) : PageModel, ITitled
{
    public string Title => "테스트 로그인";

    [BindProperty(SupportsGet = true, Name = "t")] public int? TenantId { get; set; }

    public bool ScenariosOn => tools.Enabled;
    public IReadOnlyList<ScenarioDept> Depts { get; private set; } = [];
    public ScenarioDept? Dept { get; private set; }
    /// <summary>플랫폼 관리자(또는 가장 중)면 관리자 계정 줄도 비밀번호 없이 가장으로 들어간다.</summary>
    public bool CanSwitch { get; private set; }
    public string? DemoUserLink => demo.LinkFor("user");
    public string? DemoAdminLink => demo.LinkFor("admin");

    public async Task OnGetAsync(CancellationToken ct)
    {
        Depts = await tools.ScenariosAsync(ct);
        CanSwitch = await SwitcherAsync(ct) is not null;
        Dept = Depts.FirstOrDefault(d => d.TenantId == TenantId) ?? Depts.FirstOrDefault();
    }

    public async Task<IActionResult> OnPostAsync(int id, CancellationToken ct)
    {
        var admin = await SwitcherAsync(ct);
        var account = await tools.ScenarioAccountAsync(id, admin is not null, ct);
        if (account is null) return NotFound();
        if (admin is not null)
        {
            var (_, target, _) = await switcher.SwitchAsync(admin, User.UserName()!, account.UserName!, ct);
            if (target is null) return NotFound();
            await CurrentUser.SignInAsync(HttpContext, await accounts.ToSignedInAsync(target, ct), admin);
        }
        else
        {
            await CurrentUser.SignInAsync(HttpContext, await accounts.ToSignedInAsync(account, ct));
        }
        TempData[LoginModel.TodoCheckKey] = "1";   // 로그인 직후처럼: 할 일이 있으면 할 일 화면으로(R-309)
        return LocalRedirect("/");
    }

    /// <summary>가장으로 들어갈 플랫폼 관리자(지금 가장 중이면 원래 관리자). 아니면 null.</summary>
    private async Task<string?> SwitcherAsync(CancellationToken ct)
    {
        var me = User.Identity?.IsAuthenticated == true ? User.UserName() : null;
        return me is null ? null : User.ImpersonatorId() ?? (await tools.IsPlatformAdminAsync(me, ct) ? me : null);
    }
}
