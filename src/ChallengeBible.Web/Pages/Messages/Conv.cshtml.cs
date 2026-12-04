using ChallengeBible.Infrastructure.Data;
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
    /// <summary>?re=받은 응원 번호 — [답장 응원] 쓰기 창(ADR 0154, 시안 ④ ③).</summary>
    [BindProperty(SupportsGet = true, Name = "re")] public long Re { get; set; }
    /// <summary>오늘 이 사람에게 이미 응원했나(R-385 → 「응원함 ✓」).</summary>
    public bool CheeredToday { get; private set; }
    public MsgBubble? ReplyTo => Re > 0 ? Thread.Items.FirstOrDefault(b => b.Id == Re && b.Cheer && !b.Mine) : null;
    [BindProperty] public string? Topic { get; set; }
    public MsgBubble? AskBubble => Ask is "cancel" or "delete" ? Thread.Items.FirstOrDefault(b => b.Id == Mid && (Ask == "delete" || b.Cancelable)) : null;
    private string Me => User.UserName()!;

    public async Task<IActionResult> OnGetAsync(long key, CancellationToken ct)
    {
        var t = await messages.ThreadAsync(Me, key, ct);
        if (t is null) return NotFound();
        Thread = t;
        CheeredToday = (await messages.CheeredTodayAsync(Me, ct)).Contains(t.With.UserName);
        return Page();
    }

    /// <summary>[답장 응원](R-384): 받은 응원에서 보낸 사람에게 응원 — 같은 사람에게 하루 1번(R-385).</summary>
    public async Task<IActionResult> OnPostCheerAsync(long key, long re, CancellationToken ct)
    {
        var t = await messages.ThreadAsync(Me, key, ct);
        if (t is null) return NotFound();
        var topic = t.Items.FirstOrDefault(b => b.Id == re && b.Cheer && !b.Mine)?.Topic;
        if (topic is null) return NotFound();
        var (e, _) = await messages.SendCheerAsync(Me, t.With.UserName, topic, string.IsNullOrWhiteSpace(Body) ? CheerTopics.DefaultText(topic) : Body, re, ct);
        if (e == MsgError.None) return Redirect($"/messages/c/{key}#end");
        Error = e == MsgError.AlreadyCheered ? "오늘은 이미 응원했어요. 응원은 같은 사람에게 하루에 한 번 보낼 수 있어요." : MessageService.Text(e).TrimEnd('.');
        Re = re;
        Thread = t;
        CheeredToday = e == MsgError.AlreadyCheered;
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
