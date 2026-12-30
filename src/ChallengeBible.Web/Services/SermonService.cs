using System.Text.RegularExpressions;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

/// <summary>참고 성경 한 곳과 그 본문(개역개정).</summary>
public sealed record SermonPassage(string Label, IReadOnlyList<VerseLine> Lines);

/// <summary>통째로 붙여 넣은 글을 나눈 것.</summary>
public sealed record SermonDraft(string Title, string Body, string Prayer, string? PrayerLabel, string VerseRefs, string Youtube, DateOnly? Date);

/// <summary>
/// 오늘의 5분설교(ADR 0175, R-410). 공용 글이라 읽기는 누구나, 쓰기는 플랫폼 관리자(시스템 연결).
/// "오늘의" 글 = 그 화면의 오늘 이하에서 가장 늦은 날짜(미래 날짜로 미리 올린 글은 그날까지 보이지 않는다).
/// </summary>
public sealed partial class SermonService(IAppDb db, ISystemDb systemDb, BibleTextService bible, TimeProvider time, ILogger<SermonService> log)
{
    /// <summary>홈 카드용: 표가 아직 없거나(마이그레이션 전) 읽지 못해도 홈은 열려야 하므로 null.</summary>
    public async Task<Sermon?> CardAsync(DateOnly today, CancellationToken ct = default)
    {
        try { return await LatestAsync(today, ct); }
        catch (Exception ex) when (ex is not OperationCanceledException) { log.LogWarning(ex, "5분설교 카드를 읽지 못했어요"); return null; }
    }

    public async Task<Sermon?> LatestAsync(DateOnly today, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        return await ctx.Sermons.AsNoTracking().Where(s => s.SermonDate <= today).OrderByDescending(s => s.SermonDate).FirstOrDefaultAsync(ct);
    }

    public async Task<Sermon?> ByIdAsync(int id, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        return await ctx.Sermons.AsNoTracking().SingleOrDefaultAsync(s => s.Id == id, ct);
    }

    /// <summary>보기 · 평문 화면의 글: id 의 글(미래 글은 관리자만), 없으면 오늘까지의 가장 늦은 글.</summary>
    public async Task<Sermon?> ShowAsync(int? id, DateOnly today, bool admin, CancellationToken ct = default)
    {
        if (id is { } n && await ByIdAsync(n, ct) is { } found && (found.SermonDate <= today || admin)) return found;
        return await LatestAsync(today, ct);
    }

    /// <summary>조회수 +1.</summary>
    public async Task HitAsync(Sermon item, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        var q = ctx.Sermons.Where(s => s.Id == item.Id);
        if (ctx.Database.IsRelational()) await q.ExecuteUpdateAsync(u => u.SetProperty(s => s.Views, s => s.Views + 1), ct);
        else { (await q.SingleAsync(ct)).Views++; await ctx.SaveChangesAsync(ct); }   // 시험용 메모리 DB
        item.Views++;
    }

    public async Task<IReadOnlyList<SermonPassage>> PassagesAsync(string? refs, CancellationToken ct = default)
    {
        var list = new List<SermonPassage>();
        foreach (var r in ParseRefs(refs) ?? [])
        {
            var label = r.StartChapter == r.EndChapter && r.StartVerse == r.EndVerse ? $"{r.Book} {r.StartChapter}장 {r.StartVerse}절" : r.Label;
            list.Add(new(label, await bible.RangeAsync(r, [BibleTranslation.Krv], ct)));
        }
        return list;
    }

    // ── 플랫폼 관리자 ──
    public async Task<IReadOnlyList<Sermon>> AllAsync(string actor, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(actor);
        return await ctx.Sermons.AsNoTracking().OrderByDescending(s => s.SermonDate).Take(100).ToListAsync(ct);
    }

    public async Task<Sermon?> FindAsync(string actor, int id, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(actor);
        return await ctx.Sermons.AsNoTracking().SingleOrDefaultAsync(s => s.Id == id, ct);
    }

    /// <summary>넣거나 고친다. 잘못이 있으면 안내 글, 잘 되면 null.</summary>
    public async Task<string?> SaveAsync(string actor, int id, DateOnly date, string? title, string? body, string? prayer, string? verseRefs,
        string? youtube, int? endMin, int? endSec, string? prayerLabel = null, CancellationToken ct = default)
    {
        if (date == default) return "날짜를 골라 주세요.";
        if (string.IsNullOrWhiteSpace(title) || string.IsNullOrWhiteSpace(body)) return "제목과 설교를 써 주세요.";
        if (title.Trim().Length > 200) return "제목은 200자까지 쓸 수 있어요.";
        if (verseRefs?.Trim().Length > 300) return "성경은 300자까지 쓸 수 있어요.";
        if (ParseRefs(verseRefs) is null) return "성경 구절은 「엡 4:11-14, 히 10:24」처럼 써 주세요.";
        string? video = null;
        if (!string.IsNullOrWhiteSpace(youtube) && (video = VideoId(youtube.Trim())) is null) return "유튜브 주소나 영상 번호(11자)를 넣어 주세요.";
        if (endMin is < 0 or > 600 || endSec is < 0 or > 59) return "반복 끝 시간을 확인해 주세요.";
        var end = (endMin ?? 0) * 60 + (endSec ?? 0);

        await using var ctx = systemDb.Create(actor);
        if (await ctx.Sermons.AnyAsync(s => s.SermonDate == date && s.Id != id, ct)) return "그 날짜에는 이미 설교가 있어요.";
        var row = id == 0 ? null : await ctx.Sermons.SingleOrDefaultAsync(s => s.Id == id, ct);
        if (id != 0 && row is null) return "고칠 설교를 찾지 못했어요.";
        if (row is null) { row = new Sermon { Title = "", Body = "" }; ctx.Sermons.Add(row); }
        (row.SermonDate, row.Title, row.Body, row.Prayer, row.VerseRefs) = (date, title.Trim(), body.Trim(), Blank(prayer), Blank(verseRefs));
        row.PrayerLabel = prayerLabel?.Trim() == "고백" ? "고백" : null;
        (row.YoutubeVideoId, row.EndSec) = (video, video is null || end == 0 ? null : end);
        (row.UpdatedUtc, row.UpdatedBy) = (time.GetUtcNow().UtcDateTime, actor);
        await ctx.SaveChangesAsync(ct);
        return null;
    }

    public async Task DeleteAsync(string actor, int id, CancellationToken ct = default)
    {
        await using var ctx = systemDb.Create(actor);
        if (await ctx.Sermons.SingleOrDefaultAsync(s => s.Id == id, ct) is not { } row) return;
        ctx.Sermons.Remove(row);
        await ctx.SaveChangesAsync(ct);
    }

    /// <summary>
    /// 맨 앞 날짜 줄("작성일자2026-12-30") = 날짜, 그다음 첫 줄 = 제목, 「고백」(또는 「기도」) 줄 아래 = 기도, 「참고 성경」 줄 아래 = 참고 성경, 나머지 = 설교.
    /// 유튜브 주소는 어디에 있든 따로 빼고, 주소만 있던 줄은 지운다.
    /// </summary>
    public static SermonDraft Split(string? text)
    {
        var youtube = "";
        var title = "";
        string? label = null;
        DateOnly? date = null;
        List<string> body = [], prayer = [], refs = [];
        var into = body;
        foreach (var raw in (text ?? "").ReplaceLineEndings("\n").Split('\n'))
        {
            var line = raw.Trim();
            // 첫 유튜브 주소만 영상 칸으로. 더 있는 주소는 글에 그대로 둔다
            if (youtube == "" && LinkRx().Match(line) is { Success: true } link && VideoId(link.Value) is not null)
            {
                youtube = link.Value;
                line = line.Remove(link.Index, link.Length).Trim();
                if (line is "" or "영상" or "영상:" or "유튜브" or "유튜브:") continue;
            }
            if (PrayerHeadRx().Match(line) is { Success: true } p) { label = p.Groups[1].Value == "고백" ? "고백" : null; into = prayer; continue; }
            if (RefHeadRx().Match(line) is { Success: true } r) { into = refs; line = r.Groups[1].Value.Trim(); if (line == "") continue; }
            if (title == "" && into == body)
            {
                if (date is null && DateLineRx().Match(line) is { Success: true } d
                    && DateOnly.TryParse($"{d.Groups[1].Value}-{d.Groups[2].Value}-{d.Groups[3].Value}", System.Globalization.CultureInfo.InvariantCulture, out var day))
                { date = day; continue; }
                title = line;
                continue;
            }
            into.Add(line);
        }
        static string Join(List<string> lines) => string.Join("\n", lines).Trim();
        return new(title, Join(body), Join(prayer), label, string.Join(", ", refs.Where(x => x != "").Select(x => x.TrimEnd(',', ' '))), youtube, date);
    }

    [GeneratedRegex(@"https?://[A-Za-z0-9_\-./?=&%#]+")]
    private static partial Regex LinkRx();
    [GeneratedRegex(@"^(?:작성\s*일자|작성일|날짜|일자)?\s*:?\s*(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})\s*일?\.?\s*(?:\(?[월화수목금토일](?:요일)?\)?)?$")]
    private static partial Regex DateLineRx();
    [GeneratedRegex(@"^\[?(고백|기도)\]?\s*:?$")]
    private static partial Regex PrayerHeadRx();
    [GeneratedRegex(@"^\[?참고\s*성경\]?(?:\s*:(.*))?$")]
    private static partial Regex RefHeadRx();

    /// <summary>
    /// 카카오톡에 붙일 글 — 유년부 「오늘의 5분 말씀」 평문의 복사 글과 같은 꼴(2026-12-30 사용자).
    /// 그림 글자는 사용자 요청으로 이 복사 글에만 쓴다(화면에는 쓰지 않는다). 링크는 하나만 — 카카오톡이 그 링크의 대표 이미지를 보여 준다.
    /// </summary>
    public static string CopyText(Sermon s, IReadOnlyList<SermonPassage> passages, string link)
    {
        var t = new System.Text.StringBuilder();
        void Line(string x = "") => t.Append(x).Append('\n');
        Line("\U0001F4C5 " + DateLabel(s.SermonDate));
        Line();
        Line(s.Title.Trim());
        Line();
        Line("\U0001F4D6오늘의 말씀");
        Line(string.Join("\n\n", s.Body.Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)));
        if (s.Prayer?.Trim() is { Length: > 0 } pray)
        {
            Line();
            Line("\U0001F64F" + (s.PrayerLabel ?? "기도"));
            Line(pray.ReplaceLineEndings("\n"));
        }
        if (passages.Count > 0)
        {
            Line();
            Line("\U0001F4DD 참고 성경");
            Line();
            foreach (var p in passages)
            {
                Line(p.Label);
                foreach (var v in p.Lines)
                {
                    Line($"{v.Verse}절");
                    Line(v.Texts.Values.First().Trim());
                    Line();
                }
            }
        }
        Line(link);
        // 유년부 normalizeCopyText 와 같은 정리: 줄 끝 빈칸을 없애고 빈 줄은 두 줄까지
        var text = TrailingRx().Replace(t.ToString().ReplaceLineEndings("\n"), "\n");
        return ManyLinesRx().Replace(text, "\n\n\n").Trim();
    }

    [GeneratedRegex(@"[ \t]+\n")]
    private static partial Regex TrailingRx();
    [GeneratedRegex(@"\n{4,}")]
    private static partial Regex ManyLinesRx();

    public static string DateLabel(DateOnly d) => d.ToString("yyyy년 M월 d일 dddd", new System.Globalization.CultureInfo("ko-KR"));

    private static string? Blank(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();

    public static string? VideoId(string s) => IdRx().IsMatch(s) ? s : UrlRx().Match(s) is { Success: true } m ? m.Groups[1].Value : null;

    /// <summary>"엡 4:11-14, 히 10:24" → 구절 범위 목록. 비어 있으면 빈 목록, 하나라도 읽지 못하면 null.</summary>
    public static IReadOnlyList<BibleRef>? ParseRefs(string? refs)
    {
        var list = new List<BibleRef>();
        foreach (var part in (refs ?? "").Split([',', ';', '\n'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            var m = RefRx().Match(part);
            if (!m.Success) return null;
            var book = BibleBooks.All().FirstOrDefault(b => b.ShortName == m.Groups[1].Value || b.Name == m.Groups[1].Value);
            if (book is null || !short.TryParse(m.Groups[2].Value, out var ch) || !short.TryParse(m.Groups[3].Value, out var from) || ch > book.ChapterCount) return null;
            var to = from;
            if (m.Groups[4].Success && !short.TryParse(m.Groups[4].Value, out to)) return null;
            var r = new BibleRef(book.Id, ch, from, ch, to);
            if (!r.IsValid) return null;
            list.Add(r);
        }
        return list;
    }

    [GeneratedRegex(@"^([가-힣]+)\s*(\d{1,3}):(\d{1,3})(?:\s*[-~]\s*(\d{1,3}))?절?$")]
    private static partial Regex RefRx();
    [GeneratedRegex(@"^[A-Za-z0-9_-]{11}$")]
    private static partial Regex IdRx();
    [GeneratedRegex(@"^https?://(?:www\.|m\.)?(?:youtube\.com/(?:watch\?(?:.*&)?v=|embed/|shorts/|live/)|youtu\.be/)([A-Za-z0-9_-]{11})(?:[?&#/].*)?$")]
    private static partial Regex UrlRx();
}
