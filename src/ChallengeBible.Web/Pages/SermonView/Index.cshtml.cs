using ChallengeBible.Domain.Time;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.SermonView;

/// <summary>`/sermon?id=` 오늘의 5분설교 보기(ADR 0175). id 가 없거나 볼 수 없으면 오늘까지의 가장 늦은 글. 미래 날짜 글은 플랫폼 관리자만 미리 본다.</summary>
public class IndexModel(SermonService sermons, TenantClock clock) : PageModel, ITitled
{
    public string Title => Item?.Title ?? "오늘의 5분설교";
    public ChallengeBible.Infrastructure.Data.Sermon? Item { get; private set; }
    public IReadOnlyList<SermonPassage> Passages { get; private set; } = [];

    public async Task OnGetAsync(int? id, CancellationToken ct)
    {
        var today = clock.Today("Asia/Seoul");
        var admin = User.IsPlatformAdmin();
        Item = await sermons.ShowAsync(id, today, admin, ct);
        // 카카오톡 등의 미리보기 수집기는 조회수에 넣지 않는다
        var ua = Request.Headers.UserAgent.ToString();
        var preview = ua.Contains("scrap", StringComparison.OrdinalIgnoreCase) || ua.Contains("bot", StringComparison.OrdinalIgnoreCase) || ua.Contains("facebookexternalhit", StringComparison.OrdinalIgnoreCase);
        if (Item is not null && !admin && !preview) await sermons.HitAsync(Item, ct);
        if (Item is not null) Passages = await sermons.PassagesAsync(Item.VerseRefs, ct);
    }
}
