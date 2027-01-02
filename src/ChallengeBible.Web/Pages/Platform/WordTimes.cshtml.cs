using System.Text.Json;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Web.Auth;
using ChallengeBible.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace ChallengeBible.Web.Pages.Platform;

/// <summary>`/platform/content/word/times?book=40&amp;ch=2` 절별 시간표(ADR 0191, R-428, 확정 시안 절별시간표): 장마다 시간표가 있는지 보고 절마다 들어 본다. 플랫폼 관리자만.</summary>
[Authorize(Policy = CurrentUser.PlatformAdminPolicy)]
public class WordTimesModel(VerseTimeService times) : PageModel, ITitled
{
    public string Title => "절별 시간표 · 말씀";
    public VerseTimeBook Book { get; private set; } = new(0, []);
    public VerseTimeChapter? Chapter { get; private set; }

    public SortedDictionary<short, VerseTimeRange> Ranges { get; private set; } = new();

    public async Task OnGetAsync(byte? book, short? ch, CancellationToken ct)
    {
        Book = await times.BookAsync(User.UserName()!, book, ct);
        var at = Book.Chapters.Any(c => c.Chapter == ch) ? ch : Book.Chapters.Where(c => c.Has).Select(c => (short?)c.Chapter).FirstOrDefault();
        if (at is { } chapter) Chapter = await times.ChapterAsync(User.UserName()!, Book.Book, chapter, ct);
        Ranges = await times.RangesAsync(User.UserName()!, Book.Book, ct);
    }

    /// <summary>한 절의 시작을 고친다(듣는 창의 단추).</summary>
    public async Task<IActionResult> OnPostStartAsync(byte book, short chapter, string? video, short verse, int sec, CancellationToken ct) =>
        await times.SetStartAsync(User.UserName()!, book, chapter, video, verse, sec, ct) is { } error ? BadRequest(error) : new JsonResult(new { ok = true });

    /// <summary>한 장의 시간표를 넣는다(음성에서 찾은 값, 클로드가 쓴다). 화면에는 단추가 없다.</summary>
    public async Task<IActionResult> OnPostPutAsync(string? json, CancellationToken ct)
    {
        VerseTimesPut? put;
        try { put = JsonSerializer.Deserialize<VerseTimesPut>(json ?? "", JsonSerializerOptions.Web); }
        catch (JsonException) { put = null; }
        if (put is null) return BadRequest("형식이 맞지 않아요.");
        return await times.PutAsync(User.UserName()!, put, ct) is { } error ? BadRequest(error) : new JsonResult(new { ok = true });
    }
}
