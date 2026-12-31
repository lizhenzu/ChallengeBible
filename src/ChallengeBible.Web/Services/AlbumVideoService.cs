using ChallengeBible.Domain.Time;
using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Web.Tenancy;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

/// <summary>동영상 목록 한 줄. Date 는 넣은 날(부서 시간대), CanEdit 은 보는 사람이 고칠 수 있는지.</summary>
public sealed record VideoRow(int Id, string Title, string VideoId, DateOnly Date, bool CanEdit);

/// <summary>
/// 부서 동영상(ADR 0185, R-420): 유튜브 주소와 제목. 보기는 우리 부서 사람과 플랫폼 관리자, 넣기는 교사와 관리자,
/// 고치기 · 지우기는 교사는 자기 것만, 관리자는 모두. 부서마다 완전히 따로(RLS + 전역 필터).
/// </summary>
public sealed class AlbumVideoService(IAppDb db, TenantContext tenant, TimeProvider time, ILogger<AlbumVideoService> log)
{
    public bool CanSee(AlbumViewer v) => v.PlatformAdmin || (v.LoggedIn && tenant.IsApproved);
    public bool CanAdd(AlbumViewer v) => v.PlatformAdmin || (v.LoggedIn && tenant.IsStaff);
    private bool CanEdit(AlbumVideo x, AlbumViewer v) => v.PlatformAdmin || (v.LoggedIn && tenant.IsAdmin) || (CanAdd(v) && x.CreatedByUserName == v.UserName);

    /// <summary>최근에 넣은 것부터. 볼 수 없는 사람에게는 빈 목록.</summary>
    public async Task<IReadOnlyList<VideoRow>> ListAsync(AlbumViewer v, CancellationToken ct = default)
    {
        if (!CanSee(v)) return [];
        await using var ctx = db.Create();
        return (await ctx.AlbumVideos.AsNoTracking().OrderByDescending(x => x.CreatedUtc).ThenByDescending(x => x.Id).ToListAsync(ct)).ConvertAll(x => Row(x, v));
    }

    public async Task<int> CountAsync(CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        try { return await ctx.AlbumVideos.CountAsync(ct); }
        catch (Exception ex) when (ex is not OperationCanceledException) { log.LogWarning(ex, "동영상을 읽지 못했어요"); return 0; }   // 게시 뒤 마이그레이션 전에도 부서홈은 열려야 한다
    }

    /// <summary>고칠 수 있는 동영상 하나. 없거나 고칠 수 없으면 null.</summary>
    public async Task<VideoRow?> GetEditableAsync(int id, AlbumViewer v, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        return await ctx.AlbumVideos.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct) is { } x && CanEdit(x, v) ? Row(x, v) : null;
    }

    /// <summary>넣기(id 없음) · 고치기. 오류 문장을 돌려주면 저장하지 않은 것.</summary>
    public async Task<string?> SaveAsync(int? id, string? title, string? youtube, AlbumViewer v, CancellationToken ct = default)
    {
        if (!CanAdd(v)) return "교사와 관리자만 넣을 수 있어요.";
        title = title?.Trim() ?? "";
        if (SermonService.VideoId(youtube?.Trim() ?? "") is not { } video) return "유튜브 주소를 넣어 주세요.";
        if (title.Length is 0 or > 100) return "제목을 100자 안으로 넣어 주세요.";
        await using var ctx = db.Create();
        var now = time.GetUtcNow().UtcDateTime;
        AlbumVideo? row;
        if (id is int i)
        {
            row = await ctx.AlbumVideos.SingleOrDefaultAsync(x => x.Id == i, ct);
            if (row is null) return "이미 지워진 동영상이에요.";
            if (!CanEdit(row, v)) return "내가 넣은 동영상만 고칠 수 있어요.";
        }
        else ctx.AlbumVideos.Add(row = new AlbumVideo { TenantId = tenant.Current.Id, Title = title, VideoId = video, CreatedUtc = now, CreatedByUserName = v.UserName });
        (row.Title, row.VideoId, row.UpdatedUtc, row.UpdatedByUserName) = (title, video, now, v.UserName);
        await ctx.SaveChangesAsync(ct);
        return null;
    }

    /// <summary>지웠으면 true. 없거나 고칠 수 없는 것이면 false.</summary>
    public async Task<bool> DeleteAsync(int id, AlbumViewer v, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        if (await ctx.AlbumVideos.SingleOrDefaultAsync(x => x.Id == id, ct) is not { } row || !CanEdit(row, v)) return false;
        ctx.AlbumVideos.Remove(row);
        await ctx.SaveChangesAsync(ct);
        return true;
    }

    private VideoRow Row(AlbumVideo x, AlbumViewer v) =>
        new(x.Id, x.Title, x.VideoId, TenantClock.ToTenantDate(new DateTimeOffset(DateTime.SpecifyKind(x.CreatedUtc, DateTimeKind.Utc)), tenant.Current.TimeZoneId), CanEdit(x, v));
}
