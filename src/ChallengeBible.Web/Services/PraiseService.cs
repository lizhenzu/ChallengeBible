using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Web.Tenancy;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

/// <summary>화면에 보일 곡 하나. No 는 찬송가 장 번호(다른 종류는 없음).</summary>
public sealed record SongRow(int Id, string Kind, int? No, string Title, string? Singer, string VideoId);

/// <summary>곡 입력값(화면에서 온 그대로).</summary>
public sealed record SongInput(string? Kind, string? No, string? Title, string? Singer, string? Youtube);

/// <summary>
/// 부서 찬양(ADR 0178 · 0183). 찬양 · 축복송 · 기타는 이 부서 것만, 찬송가는 모든 부서가 같은 목록(공용 표 Hymn).
/// 보기는 누구나, 넣기 · 고치기 · 지우기는 부서 관리자와 플랫폼 관리자(화면에서 확인).
/// </summary>
public sealed class PraiseService(IAppDb db, TenantContext tenant, TimeProvider time, ILogger<PraiseService> log)
{
    public const string LogAction = "HymnDeleted";

    public async Task<IReadOnlyList<SongRow>> ListAsync(string kind, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        if (kind == PraiseKind.Hymn)
            return (await ctx.Hymns.AsNoTracking().OrderBy(h => h.No == null).ThenBy(h => h.No).ThenBy(h => h.Title).ThenBy(h => h.Id).ToListAsync(ct)).ConvertAll(Row);
        return (await ctx.PraiseSongs.AsNoTracking().Where(s => s.Kind == kind).OrderBy(s => s.Title).ThenBy(s => s.Id).ToListAsync(ct)).ConvertAll(Row);
    }

    /// <summary>이 부서에서 들을 곡이 하나라도 있는지(공용 찬송가 포함).</summary>
    public async Task<bool> AnyAsync(CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        if (await ctx.PraiseSongs.AnyAsync(ct)) return true;
        try { return await ctx.Hymns.AnyAsync(ct); }
        catch (Exception ex) when (ex is not OperationCanceledException) { log.LogWarning(ex, "찬송가를 읽지 못했어요"); return false; }   // 게시 뒤 마이그레이션 전에도 부서홈은 열려야 한다
    }

    public async Task<SongRow?> GetAsync(int id, bool hymn, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        if (hymn) return await ctx.Hymns.AsNoTracking().SingleOrDefaultAsync(h => h.Id == id, ct) is { } h ? Row(h) : null;
        return await ctx.PraiseSongs.AsNoTracking().SingleOrDefaultAsync(s => s.Id == id, ct) is { } s ? Row(s) : null;
    }

    /// <summary>
    /// 넣기(id 없음) · 고치기. fromHymn = 고치는 곡이 찬송가 목록에 있는지. 부서 곡은 찬송가로 옮길 수 있지만,
    /// 찬송가는 부서 곡으로 옮기지 못한다(다른 부서에서 말없이 사라지므로). 오류 문장을 돌려주면 저장하지 않은 것.
    /// </summary>
    public async Task<string?> SaveAsync(int? id, bool fromHymn, SongInput input, string userName, CancellationToken ct = default)
    {
        var (kind, title, singer) = (input.Kind, input.Title?.Trim() ?? "", input.Singer?.Trim());
        if (string.IsNullOrEmpty(singer)) singer = null;
        if (!PraiseKind.All.Any(k => k.Key == kind)) return "종류를 골라 주세요.";
        var hymn = kind == PraiseKind.Hymn;
        if (id is not null && fromHymn && !hymn) return "찬송가는 다른 종류로 바꿀 수 없어요.";
        var no = 0;
        if (hymn && !(int.TryParse(input.No?.Trim().TrimEnd('장').Trim(), out no) && no is >= 1 and <= Hymn.MaxNo)) return $"장 번호를 1부터 {Hymn.MaxNo} 사이로 넣어 주세요.";
        if (title.Length is 0 or > 200) return "제목을 200자 안으로 넣어 주세요.";
        if (singer?.Length > 100) return "가수는 100자 안으로 넣어 주세요.";
        if (SermonService.VideoId(input.Youtube?.Trim() ?? "") is not { } video) return "유튜브 주소를 넣어 주세요.";

        await using var ctx = db.Create();
        PraiseSong? song = null;
        Hymn? h = null;
        if (id is int i)
        {
            if (fromHymn) h = await ctx.Hymns.SingleOrDefaultAsync(x => x.Id == i, ct);
            else song = await ctx.PraiseSongs.SingleOrDefaultAsync(x => x.Id == i, ct);
            if (h is null && song is null) return "이미 지워진 곡이에요.";
        }
        var now = time.GetUtcNow().UtcDateTime;
        if (hymn)
        {
            if (song is not null) ctx.PraiseSongs.Remove(song);   // 부서 곡을 찬송가로 옮긴다
            if (h is null) ctx.Hymns.Add(h = new Hymn { Title = title, VideoId = video });
            (h.No, h.Title, h.Singer, h.VideoId, h.UpdatedUtc, h.UpdatedByUserName) = (no, title, singer, video, now, userName);
        }
        else
        {
            if (song is null) ctx.PraiseSongs.Add(song = new PraiseSong { TenantId = tenant.Current.Id, Kind = kind!, Title = title, VideoId = video });
            (song.Kind, song.Title, song.Singer, song.VideoId, song.UpdatedUtc, song.UpdatedByUserName) = (kind!, title, singer, video, now, userName);
        }
        await ctx.SaveChangesAsync(ct);
        return null;
    }

    public async Task DeleteAsync(int id, bool hymn, string userName, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        if (hymn)
        {
            if (await ctx.Hymns.SingleOrDefaultAsync(h => h.Id == id, ct) is not { } h) return;
            ctx.Hymns.Remove(h);
            // 모든 부서에서 사라지므로 누가 어느 부서에서 지웠는지 남긴다
            ctx.AuditLogs.Add(new AuditLog { OccurredUtc = time.GetUtcNow().UtcDateTime, ActorUserName = userName, Action = LogAction, TenantId = tenant.Current.Id, Detail = $"{(h.No is { } n ? n + "장 " : "")}{h.Title} ({h.VideoId})" });
        }
        else
        {
            if (await ctx.PraiseSongs.SingleOrDefaultAsync(s => s.Id == id, ct) is not { } row) return;
            ctx.PraiseSongs.Remove(row);
        }
        await ctx.SaveChangesAsync(ct);
    }

    private static SongRow Row(Hymn h) => new(h.Id, PraiseKind.Hymn, h.No, h.Title, h.Singer, h.VideoId);
    private static SongRow Row(PraiseSong s) => new(s.Id, s.Kind, null, s.Title, s.Singer, s.VideoId);
}
