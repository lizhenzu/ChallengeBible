using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Pages.Account;

/// <summary>이관 명단 한 줄: 아이디 · 이름 · 부서(없으면 null) · 역할 코드 · 부서 관리자인지.</summary>
public sealed record ImportedPerson(string UserName, string Name, string? Dept, string? RoleCode, bool Admin);

/// <summary>
/// `/account/imported-login` 이관 명단 로그인(임시, 2026-12-18 사용자 「그 사람으로 들어가 시험해 보려고」, ADR 0156).
/// 유년부에서 옮겨 온 계정(UserSetting.ImportedFrom)을 모두 보여 주고, 누르면 비밀번호 없이 그 사람으로 들어간다.
/// 플랫폼 관리자로 로그인해 있으면 가장으로 들어가 [복귀]로 돌아온다(R-366). 누구나 열 수 있다 — 아직 실사용자가 없어서(사용자 판단).
/// 정식 운영 전에 <see cref="Open"/> 을 false 로 바꾸거나 지운다.
/// </summary>
public class ImportedLoginModel(ISystemDb systemDb, AccountService accounts, UserSwitchService switcher) : PageModel, ITitled
{
    /// <summary>임시로 엶. 정식 운영 전에 false. 로그인 화면 버튼은 2026-12-28 에 지워 주소로만 들어온다.</summary>
    public const bool Open = true;

    public string Title => "로그인(테스트)";
    public IReadOnlyList<ImportedPerson> People { get; private set; } = [];

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        if (!Open) return NotFound();
        await using var ctx = systemDb.Create("imported-login");
        var rows = await (from s in ctx.UserSettings.AsNoTracking()
                          join u in ctx.Users.AsNoTracking() on s.UserName equals u.UserName
                          where s.ImportedFrom != null
                          select new { u.Id, u.UserName, u.LastName, u.FirstName }).ToListAsync(ct);
        var ids = rows.Select(r => r.Id).ToList();
        var depts = await (from d in ctx.DeptRoles.AsNoTracking() join t in ctx.Tenants.AsNoTracking() on d.TenantId equals t.Id
                           where ids.Contains(d.UserId!) select new { d.UserId, t.Name, t.IsLobby, d.RoleCode }).ToListAsync(ct);
        var admins = await DeptMembership.AdminIdsAsync(ctx, ct);
        People = rows.Select(r =>
        {
            var d = depts.FirstOrDefault(x => x.UserId == r.Id);
            return new ImportedPerson(r.UserName!, AppUser.FullName(r.LastName, r.FirstName),
                d is null ? null : d.IsLobby ? "부서 미정" : MessageService.ShortDept(d.Name, false), d is null || d.IsLobby ? null : d.RoleCode, admins.Contains(r.Id));   // 부서 미정의 역할(참여자 = 학생 코드)은 보이지 않는다
        }).OrderBy(p => p.Dept switch { "유년부" => 0, "초등부" => 1, "부서 미정" => 3, null => 4, _ => 2 }).ThenBy(p => p.Dept).ThenBy(p => p.Name).ThenBy(p => p.UserName).ToList();   // 유년부 · 초등부 · 그 밖 · 부서 미정 · 소속 없음
        return Page();
    }

    public async Task<IActionResult> OnPostAsync(string? userName, CancellationToken ct)
    {
        if (!Open || string.IsNullOrWhiteSpace(userName)) return NotFound();
        AppUser? target;
        await using (var ctx = systemDb.Create("imported-login"))
        {
            target = await (from u in ctx.Users.AsNoTracking()
                            join s in ctx.UserSettings.AsNoTracking() on u.UserName equals s.UserName
                            where u.UserName == userName && s.ImportedFrom != null
                            select u).SingleOrDefaultAsync(ct);   // 옮겨 온 계정만 — 처음부터 있던 관리자 · 다른 회원은 안 된다
        }
        if (target is null || target.IsDisabled(DateTimeOffset.UtcNow)) return NotFound();

        var me = User.Identity?.IsAuthenticated == true ? User.UserName() : null;
        var admin = me is null ? null : User.ImpersonatorId() ?? (await IsPlatformAdminAsync(me, ct) ? me : null);
        if (admin is not null)
        {
            var (_, switched, _) = await switcher.SwitchAsync(admin, me!, target.UserName!, ct);
            if (switched is null) return NotFound();
            await CurrentUser.SignInAsync(HttpContext, await accounts.ToSignedInAsync(switched, ct), admin);
        }
        else await CurrentUser.SignInAsync(HttpContext, await accounts.ToSignedInAsync(target, ct));
        TempData[LoginModel.TodoCheckKey] = "1";   // 로그인 직후처럼(R-309)
        return LocalRedirect("/");
    }

    private async Task<bool> IsPlatformAdminAsync(string userName, CancellationToken ct)
    {
        await using var ctx = systemDb.Create("imported-login");
        return await AccountService.IsActivePlatformAdminAsync(ctx, userName, ct);
    }
}
