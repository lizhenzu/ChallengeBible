using Microsoft.AspNetCore.Mvc;
﻿using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Platform;

/// <summary>`/platform` 플랫폼 홈(확정 시안: 플랫폼-홈): 숫자 4칸 → 챙길 일 → 부서별 오늘 | 최근 접속. 관리 기록은 `/platform/logs`.</summary>
[Authorize(Policy = CurrentUser.PlatformAdminPolicy)]
public class IndexModel(PlatformHomeService home, MessageService msgs, LastLoginService logins) : PageModel, ITitled
{
    /// <summary>로그인 후 한 번 새 쪽지 띠 · 팝업(ADR 0112) — 개선 · 불편 쪽지는 superadmin 이 받는다.</summary>
    public int NewMessages { get; private set; }
    public IReadOnlyList<MsgRow> NewList { get; private set; } = [];
    public string Title => "플랫폼 홈";
    public PlatformHome Data { get; private set; } = null!;
    /// <summary>최근 접속 100명(R-411). 표가 아직 없으면 null.</summary>
    public LastLogins? Logins { get; private set; }

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        Data = await home.GetAsync(User.UserName()!, ct);
        var afterLogin = TempData.Remove(ChallengeBible.Web.Pages.TenantHomeModel.MsgBandKey);   // 로그인 직후 한 번 + 새 쪽지가 오면 F5 에도(2026-11-17)
        (var popN, NewList) = await MsgPopup.DecideAsync(HttpContext, msgs, User.UserName()!, afterLogin, ct);
        if (afterLogin || popN > 0) NewMessages = popN > 0 ? popN : await msgs.UnreadAsync(User.UserName()!, ct);
        Logins = await logins.ListAsync(User.UserName()!, null, LastLoginService.HomeRows, ct);
        return Page();
    }

}
