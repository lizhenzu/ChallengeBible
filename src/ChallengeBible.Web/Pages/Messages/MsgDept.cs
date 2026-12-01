using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;

namespace ChallengeBible.Web.Pages.Messages;

/// <summary>쪽지 화면 머리말(R-360, 2026-11-21 사용자 · 확정 시안 쪽지읽기-취소): 부서가 있으면 ☰ 메뉴판 머리말(_GenTop), 없으면 옛 머리말(_Top).</summary>
public static class MsgDept
{
    public static async Task<bool> UseAsync(HttpContext http, MessageService messages, TenantResolver resolver, CancellationToken ct)
    {
        if (http.User.UserName() is not { } me || await messages.HomeSlugAsync(me, ct) is not { } slug) return false;
        return await resolver.ResolveAsync(http, slug) == TenantResolution.Ok;
    }
}

/// <summary>쪽지 화면 공용 헤더(`_MsgHead`)에 넘기는 값: 지금 화면 이름 + (1:1 대화일 때) 상대.</summary>
public sealed record MsgHeadVm(string Crumb, ChallengeBible.Web.Services.MsgCard? Peer = null);
