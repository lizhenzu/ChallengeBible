using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages;

/// <summary>
/// `/feedback` 로그인 전 개선 · 불편 접수(R-393, ADR 0155, 2026-12-15 사용자 확정 시안): 첫 화면(로그인 전) 맨 아래 「불편사항 접수」에서 온다.
/// 플랫폼 전체 접수(부서 없음), 이름 · 연락처는 선택, 같은 주소(IP)에서 하루 3번까지. 로그인한 사람 · 부서 홈은 예전 `/{slug}/feedback` 그대로.
/// </summary>
public class GuestFeedbackModel(MessageService messages, GuestFeedbackLimiter limiter) : PageModel, ITitled
{
    public string Title => "개선 · 불편 접수";
    public int MaxLength => MessageService.MaxLength;
    public int NameMax => MessageService.GuestNameMax;
    public int ContactMax => MessageService.GuestContactMax;
    public int PerDay => GuestFeedbackLimiter.PerDay;

    [BindProperty] public string? Body { get; set; }
    [BindProperty] public string? Name { get; set; }
    [BindProperty] public string? Contact { get; set; }

    /// <summary>보낸 뒤 화면인지(?sent=1).</summary>
    public bool Sent { get; private set; }
    /// <summary>오늘 횟수를 다 썼는지.</summary>
    public bool Limited { get; private set; }
    public string? Error { get; private set; }

    private string Who => HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";

    public void OnGet(int? sent)
    {
        Sent = sent == 1;
        Limited = !Sent && limiter.Exhausted(Who);
    }

    public async Task<IActionResult> OnPostAsync(CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(Body)) { Error = "내용을 적어 주세요."; return Page(); }
        if (Body.Trim().Length > MessageService.MaxLength) { Error = $"{MessageService.MaxLength:N0}자까지 보낼 수 있어요."; return Page(); }
        if (!limiter.TryTake(Who)) { Limited = true; return Page(); }
        var e = await messages.GuestFeedbackAsync(Body, Name, Contact, ct);
        if (e != MsgError.None) { Error = "지금은 보낼 수 없어요. 잠시 뒤에 다시 해 주세요."; return Page(); }
        return Redirect("/feedback?sent=1");
    }
}
