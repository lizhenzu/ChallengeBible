using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Messages;

/// <summary>받는 사람 목록 조각(이름 찾기 결과 · 부서 명단, 자동 찾기도 이 조각을 받아 끼운다).</summary>
public sealed record MsgCardsVm(string Tab, string? Q, List<MsgCard> People, string? Dept = null, string? Href = null);

/// <summary>
/// `/messages/write` 쪽지 쓰기(ADR 0150, 쪽지 시안 2026-11-30 ② ③ ④ ⑥).
/// 개인쪽지: 모든 역할이 부서 상관없이 아무에게나(이름 찾기 · 부서 명단, R-377). 단체쪽지: 교사 · 부서 관리자는 내 부서 전체(R-359),
/// 플랫폼 관리자는 체크한 부서에만. 학생 · 학부모 화면에는 단체쪽지가 없다. 답장은 받은 쪽지를 보낸 사람에게만.
/// </summary>
[Authorize]
public class WriteModel(MessageService messages, TenantResolver resolver, TenantContext tenant) : PageModel, ITitled
{
    public bool HasDept { get; private set; }
    public TenantContext Tenant => tenant;
    /// <summary>교사 · 관리자 「쪽지 쓰기」, 학생 · 학부모 「쪽지 보내기」.</summary>
    public string Title => CanGroup ? "쪽지 쓰기" : "쪽지 보내기";

    [BindProperty(SupportsGet = true)] public string? Q { get; set; }
    [BindProperty(SupportsGet = true)] public long? Reply { get; set; }
    [BindProperty(SupportsGet = true)] public string? To { get; set; }
    [BindProperty] public string? Body { get; set; }
    /// <summary>one = 개인쪽지 · group = 단체쪽지.</summary>
    [BindProperty(SupportsGet = true)] public string Mode { get; set; } = "one";
    /// <summary>find = 이름 찾기 · list = 부서 명단.</summary>
    [BindProperty(SupportsGet = true)] public string Tab { get; set; } = "find";
    /// <summary>부서 명단의 부서(플랫폼 관리자가 고른다).</summary>
    [BindProperty(SupportsGet = true)] public int? Rd { get; set; }
    [BindProperty(SupportsGet = true)] public bool Done { get; set; }
    /// <summary>플랫폼 관리자 단체쪽지: 체크한 부서.</summary>
    [BindProperty] public List<int> Tids { get; set; } = [];
    /// <summary>교사 단체쪽지: 받는 부서.</summary>
    [BindProperty] public int? Tid { get; set; }

    public bool IsPlatformAdmin => User.IsPlatformAdmin();
    public bool CanGroup => IsPlatformAdmin || GroupDepts.Count > 0;
    public List<(int Id, string Name, int Count)> GroupDepts { get; private set; } = [];
    /// <summary>플랫폼 관리자 단체쪽지 부서 목록(받는 사람 수와 함께).</summary>
    public List<(int Id, string Name, int Count)> AllDepts { get; private set; } = [];
    public List<(int Id, string Name)> RosterDepts { get; private set; } = [];
    /// <summary>최근 대화한 사람(칩, R-380): 이름 · 역할 · 대화 번호만(아이디는 없다).</summary>
    public List<MsgConv> Recent { get; private set; } = [];
    public MsgCardsVm? List { get; private set; }
    public MsgCard? Picked { get; private set; }
    public string? Error { get; private set; }
    /// <summary>오류 자리: body(내용 칸) · dept(부서 고르기) · to(받는 사람).</summary>
    public string? ErrorAt { get; private set; }
    public string? DoneText { get; private set; }
    /// <summary>「보냈어요」 화면의 「○○에게 또 보내기」: 방금 보낸 개인쪽지의 받는 사람(단체쪽지면 비어 있다).</summary>
    public string? DoneTo { get; private set; }
    public string? DoneName { get; private set; }
    private string Me => User.UserName()!;

    public async Task OnGetAsync(CancellationToken ct)
    {
        await LoadAsync(ct);
        if (Done) { DoneText = TempData["MsgDone"] as string ?? "쪽지를 보냈어요."; DoneTo = TempData["MsgDoneTo"] as string; DoneName = TempData["MsgDoneName"] as string; }
    }

    private async Task LoadAsync(CancellationToken ct)
    {
        HasDept = await MsgDept.UseAsync(HttpContext, messages, resolver, ct);
        if (!IsPlatformAdmin) GroupDepts = await messages.GroupDeptsAsync(Me, ct);
        if (IsPlatformAdmin) AllDepts = await messages.AllDeptsAsync(Me, ct);
        if (Reply is long rid && await messages.OpenAsync(Me, rid, ct) is { ReplyTo: { } rt }) { To = rt; Mode = "one"; }
        else if (Reply is not null) Reply = null;
        if (!CanGroup || Mode != "group") Mode = "one";
        Tid ??= GroupDepts.FirstOrDefault().Id;
        if (To is not null) Picked = await messages.PickedAsync(Me, To, ct);
        if (Mode == "one" && Picked is null)
        {
            RosterDepts = await messages.RosterDeptsAsync(Me, ct);
            Recent = (await messages.ConversationsAsync(Me, ct)).Take(5).ToList();
            List = Tab == "list" ? await RosterVmAsync(ct) : new MsgCardsVm("find", Q, await messages.FindAsync(Me, Q, ct));
        }
    }

    private async Task<MsgCardsVm> RosterVmAsync(CancellationToken ct) =>
        await messages.RosterAsync(Me, Rd, ct) is { } r ? new MsgCardsVm("list", null, r.People, r.Name) : new MsgCardsVm("list", null, []);

    /// <summary>자동 찾기(R-377): 결과 조각만. 가린 값만 실린다(R-376).</summary>
    public async Task<IActionResult> OnGetFindAsync(string? q, CancellationToken ct) =>
        Partial("_MsgCards", new MsgCardsVm("find", q, await messages.FindAsync(Me, q, ct)));

    /// <summary>부서 명단 조각(플랫폼 관리자가 부서를 바꿀 때).</summary>
    public async Task<IActionResult> OnGetRosterAsync(int? rd, CancellationToken ct)
    {
        Rd = rd;
        return Partial("_MsgCards", await RosterVmAsync(ct));
    }

    /// <summary>플랫폼 관리자 단체쪽지: 체크한 부서에 가는 사람 수(「N개 부서 · M명에게 가요」).</summary>
    public async Task<IActionResult> OnGetCountAsync([FromQuery] List<int> tids, CancellationToken ct) =>
        IsPlatformAdmin ? new JsonResult(new { n = tids.Count == 0 ? 0 : await messages.AudienceCountAsync(Me, tids, ct) }) : Forbid();

    /// <summary>목록에서 한 사람을 눌렀다: 받는 사람으로 고르고 내용 쓰기 화면으로(아이디는 주소에 안 나온다).</summary>
    public async Task<IActionResult> OnPostPickAsync(string? pick, CancellationToken ct)
    {
        ModelState.Clear();
        To = pick;
        Mode = "one";
        await LoadAsync(ct);
        return Page();
    }

    /// <summary>최근 대화 칩을 눌렀다: 그 대화의 상대를 받는 사람으로(R-380).</summary>
    public async Task<IActionResult> OnPostPickConvAsync(long key, CancellationToken ct)
    {
        ModelState.Clear();
        To = (await messages.PeerAsync(Me, key, ct))?.UserName;
        Mode = "one";
        await LoadAsync(ct);
        return Page();
    }

    public async Task<IActionResult> OnPostAsync(CancellationToken ct)
    {
        await LoadAsync(ct);
        MsgError e;
        string done;
        if (Mode == "group" && IsPlatformAdmin)
        {
            var tids = Tids.Where(t => AllDepts.Any(d => d.Id == t)).Distinct().ToList();
            if (tids.Count == 0) return Fail("부서를 하나 이상 골라 주세요", "dept");
            e = await messages.BroadcastAsync(Me, tids, Body, ct);
            done = $"{tids.Count}개 부서 {await messages.AudienceCountAsync(Me, tids, ct)}명에게 단체쪽지를 보냈어요.";
        }
        else if (Mode == "group")
        {
            var g = GroupDepts.FirstOrDefault(d => d.Id == Tid);
            e = g.Id == 0 ? MsgError.NotAllowed : await messages.GroupAsync(Me, g.Id, Body, ct);
            done = $"{g.Name} {g.Count}명에게 단체쪽지를 보냈어요.";
        }
        else
        {
            if (Picked is null) return Fail("받는 사람을 골라 주세요", "to");
            var (se, sid) = await messages.SendDirectAsync(Me, Picked.UserName, Body, Reply, ct);
            if (se == MsgError.None) return Redirect($"/messages/c/{sid}#end");   // 개인쪽지는 그 대화로(R-380)
            e = se;
            done = "";
        }
        if (e == MsgError.None)
        {
            TempData["MsgDone"] = done;
            if (Mode == "one" && Picked is not null) { TempData["MsgDoneTo"] = Picked.UserName; TempData["MsgDoneName"] = Picked.Name; }
            return Redirect("/messages/write?done=true");
        }
        return e is MsgError.Empty ? Fail("내용을 써 주세요", "body") : Fail(MessageService.Text(e).TrimEnd('.'), "body");
    }

    private PageResult Fail(string text, string at)
    {
        (Error, ErrorAt) = (text, at);
        return Page();
    }
}
