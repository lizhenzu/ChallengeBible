using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Services;
using ChallengeBible.Web.Tenancy;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages;

/// <summary>
/// `/{slug}/cheer` 응원 쓰기(ADR 0154, R-383 ~ R-386, 확정 시안 ③): 4가지 도전의 참여자 목록 · 성경미션 팀보기방의 [응원하기]가 여기로 온다(POST, 아이디는 주소에 쓰지 않는다).
/// 도전별 기본 문구가 채워진 쓰기 창 → 고쳐서 [응원 보내기] → 「응원을 보냈어요」. 같은 사람에게 하루 1번(이미 보냈으면 쓰기 창 없이 안내).
/// scope = dept(같은 부서 참여자 목록) · team(우리 팀 팀원). 임시 부서에서는 응원이 없다(R-383).
/// </summary>
public class CheerModel(CheerService cheer, FamilyTeamService teams, IAppDb appDb, TenantContext tenant) : PageModel, ITitled, IFamilyGuestPage
{
    public string Title => "응원하기";
    public string Slug => tenant.Current.Slug;

    public string Target { get; private set; } = "";
    public string TargetName { get; private set; } = "";
    public string Topic { get; private set; } = CheerTopics.Mission;
    public string Scope { get; private set; } = "dept";
    public string Back { get; private set; } = "";
    public string Body { get; private set; } = "";
    /// <summary>write(쓰기 창) · done(보냈어요) · already(오늘은 이미 응원했어요).</summary>
    public string Step { get; private set; } = "write";
    public string? Error { get; private set; }

    public string TopicLabel => Topic switch { CheerTopics.Reading => "성경통독", CheerTopics.Copy => "성경필사", CheerTopics.Prayer365 => "365축복기도", _ => "성경미션" };
    public string Emoji => CheerTopics.Emoji(Topic);

    public IActionResult OnGet() => Redirect($"/{Slug}");

    public async Task<IActionResult> OnPostAsync(string? target, string? topic, string? scope, string? back, string? body, string? send, CancellationToken ct)
    {
        if (tenant.IsLobby) return NotFound();   // 임시 부서에서는 응원이 없다
        Topic = CheerTopics.All.Contains(topic ?? "") ? topic! : CheerTopics.Mission;
        Scope = scope == "team" ? "team" : "dept";
        if (Scope == "dept" && !tenant.IsApproved) return NotFound();   // 다른 부서 팀원(손님)은 팀 응원만
        Target = target ?? "";
        Back = back is { Length: > 1 } b && b[0] == '/' && b[1] != '/' && !b.Contains('\\') ? b : $"/{Slug}";
        var name = await NameOfAsync(Target, ct);
        if (name is null) return NotFound();
        TargetName = name;

        if (send is null)
        {
            if ((await cheer.SentTodayAsync(ct)).Contains(Target)) { Step = "already"; return Page(); }
            Body = CheerTopics.DefaultText(Topic);
            return Page();
        }

        Body = body ?? "";
        var r = Scope == "team" ? await cheer.SendToTeammateAsync(Target, Body, ct) : await cheer.SendToDeptAsync(Target, Topic, Body, null, ct);
        switch (r)
        {
            case CheerResult.Ok: Step = "done"; break;
            case CheerResult.AlreadySent: Step = "already"; break;
            case CheerResult.NoTeam or CheerResult.NotMember or CheerResult.Lobby: return NotFound();
            case CheerResult.Empty: Error = "응원 글을 써 주세요."; break;
            case CheerResult.TooLong: Error = $"응원은 {MessageService.MaxLength:N0}자까지 쓸 수 있어요."; break;
            default: Error = "응원을 보내지 못했어요. 잠시 뒤 다시 해 주세요."; break;
        }
        return Page();
    }

    /// <summary>받는 사람 이름(부서 참여자 또는 우리 팀 팀원이 아니면 null).</summary>
    private async Task<string?> NameOfAsync(string target, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(target)) return null;
        if (Scope == "team")
        {
            var board = await teams.BoardAsync(ct);
            return board?.Members.FirstOrDefault(m => !m.Me && string.Equals(m.UserName, target, StringComparison.OrdinalIgnoreCase))?.Name;
        }
        await using var ctx = appDb.Create();
        return (await DeptMembership.PeopleAsync(ctx, ct)).FirstOrDefault(p => string.Equals(p.UserName, target, StringComparison.OrdinalIgnoreCase))?.Name;
    }
}
