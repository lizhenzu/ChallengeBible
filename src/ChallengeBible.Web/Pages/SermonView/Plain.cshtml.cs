using System.Text;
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
        var t = new StringBuilder();
        t.Append("오늘의 5분설교\n").Append(s.SermonDate.ToString("yyyy년 M월 d일 dddd", new System.Globalization.CultureInfo("ko-KR"))).Append('\n');
        t.Append(s.Title).Append("\n\n").Append(s.Body.ReplaceLineEndings("\n"));
        if (s.Prayer is { } p) t.Append("\n\n").Append(s.PrayerLabel ?? "기도").Append('\n').Append(p.ReplaceLineEndings("\n"));
        if (Passages.Count > 0)
        {
            t.Append("\n\n참고 성경");
            foreach (var passage in Passages)
            {
                t.Append('\n').Append(passage.Label);
                foreach (var l in passage.Lines) t.Append('\n').Append(l.Verse).Append(' ').Append(l.Texts.Values.First());
            }
        }
        if (s.YoutubeVideoId is { } v) t.Append("\n\nhttps://youtu.be/").Append(v);
        t.Append($"\n\n{Request.Scheme}://{Request.Host}/sermon?id={s.Id}");
        CopyText = t.ToString();
    }
}
