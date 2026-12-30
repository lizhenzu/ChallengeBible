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
        if (id is { } n)
        {
            var found = await sermons.ByIdAsync(n, ct);
            if (found is not null && (found.SermonDate <= today || User.IsPlatformAdmin())) Item = found;
        }
        Item ??= await sermons.LatestAsync(today, ct);
        if (Item is not null) Passages = await sermons.PassagesAsync(Item.VerseRefs, ct);
    }
}
