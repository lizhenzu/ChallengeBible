using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Messages;

/// <summary>
/// `/messages/c/{번호}` 대화 화면(ADR 0151, R-380): 상대 한 사람과 주고받은 쪽지를 말풍선으로, 아래 입력창으로 바로 답장.
/// 번호는 그 대화 안 쪽지 번호 — 내 대화가 아니면 404. 열면 받은 쪽지는 읽음. 상대 아이디는 주소 · 화면에 없다.
/// </summary>
[Authorize]
public class ConvModel(MessageService messages) : PageModel, ITitled
{
    public string Title => "쪽지";
    public MsgThread Thread { get; private set; } = null!;
    [BindProperty] public string? Body { get; set; }
    /// <summary>?ask=cancel|delete&amp;mid=말풍선 번호 — 확인 팝업.</summary>
    [BindProperty(SupportsGet = true)] public string? Ask { get; set; }
    [BindProperty(SupportsGet = true, Name = "mid")] public long Mid { get; set; }
    public string? Error { get; private set; }
    public MsgBubble? AskBubble => Ask is "cancel" or "delete" ? Thread.Items.FirstOrDefault(b => b.Id == Mid && (Ask == "delete" || b.Cancelable)) : null;
    private string Me => User.UserName()!;

    public async Task<IActionResult> OnGetAsync(long key, CancellationToken ct)
    {
        var t = await messages.ThreadAsync(Me, key, ct);
        if (t is null) return NotFound();
        Thread = t;
        return Page();
    }

    public async Task<IActionResult> OnPostSendAsync(long key, CancellationToken ct)
    {
        var t = await messages.ThreadAsync(Me, key, ct);
        if (t is null) return NotFound();
        var (e, id) = await messages.SendDirectAsync(Me, t.With.UserName, Body, null, ct);
        if (e == MsgError.None) return Redirect($"/messages/c/{id}#end");
        Error = e == MsgError.Empty ? "내용을 써 주세요" : MessageService.Text(e).TrimEnd('.');
        Thread = t;
        return Page();
    }
}
