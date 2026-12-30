using ChallengeBible.Domain.Time;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.SermonView;

/// <summary>`/sermon/plain?id=` 평문 보기(ADR 0175). 조회수는 세지 않는다(보기 화면에서 이미 셌다).</summary>
public class PlainModel(SermonService sermons, TenantClock clock) : PageModel, ITitled
{
    public string Title => Item?.Title ?? "오늘의 5분설교";
    public ChallengeBible.Infrastructure.Data.Sermon? Item { get; private set; }
    public IReadOnlyList<SermonPassage> Passages { get; private set; } = [];
    public string CopyText { get; private set; } = "";

    public async Task OnGetAsync(int? id, CancellationToken ct)
    {
        Item = await sermons.ShowAsync(id, clock.Today("Asia/Seoul"), User.IsPlatformAdmin(), ct);
        if (Item is not { } s) return;
        Passages = await sermons.PassagesAsync(s.VerseRefs, ct);
        // d= 날짜: 카카오톡이 같은 주소의 옛 미리보기를 기억해 두지 않게 한다
        CopyText = SermonService.CopyText(s, Passages, $"{Request.Scheme}://{Request.Host}/sermon?id={s.Id}&d={s.SermonDate:yyyyMMdd}");
    }
}
