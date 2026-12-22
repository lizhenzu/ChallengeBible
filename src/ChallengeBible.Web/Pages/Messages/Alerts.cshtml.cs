using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Messages;

/// <summary>`/messages/alerts` 알림 모아 보기(ADR 0151, R-380): 자동 알림 · 받은 개선 쪽지. 열면 읽음. 알림마다 「참여 현황 보기」(행정업무) · 「나만 삭제」.</summary>
[Authorize]
public class AlertsModel(MessageService messages) : PageModel, ITitled
{
    public string Title => "알림";
    public List<MsgRow> Items { get; private set; } = [];
    /// <summary>행정업무 화면 주소(소속 부서가 있고 교사 · 관리자일 때만 쓴다).</summary>
    public string? OfficeHref { get; private set; }
    [BindProperty(SupportsGet = true)] public string? Ask { get; set; }
    [BindProperty(SupportsGet = true, Name = "aid")] public long AskId { get; set; }
    /// <summary>지운 뒤 안내 한 줄(쪽지함 화면과 같은 값).</summary>
    [TempData] public string? Msg { get; set; }
    public MsgRow? AskRow => Ask == "delete" ? Items.FirstOrDefault(r => r.Id == AskId) : null;
    private string Me => User.UserName()!;

    public async Task OnGetAsync(CancellationToken ct)
    {
        Items = await messages.AlertsAsync(Me, true, ct);
        if (await messages.HomeSlugAsync(Me, ct) is { } slug) OfficeHref = $"/{slug}/office";
    }
}
