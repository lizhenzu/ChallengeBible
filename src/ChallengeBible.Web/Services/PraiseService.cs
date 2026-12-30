using ChallengeBible.Infrastructure.Data;
using ChallengeBible.Infrastructure.Tenancy;
using ChallengeBible.Web.Tenancy;
using Microsoft.EntityFrameworkCore;

namespace ChallengeBible.Web.Services;

/// <summary>부서 찬양(ADR 0178): 보기는 누구나(이 부서 것만), 넣기 · 고치기 · 지우기는 부서 관리자(화면에서 확인).</summary>
public sealed class PraiseService(IAppDb db, TenantContext tenant, TimeProvider time)
{
    public async Task<IReadOnlyList<PraiseSong>> ListAsync(string kind, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        return await ctx.PraiseSongs.AsNoTracking().Where(s => s.Kind == kind).OrderBy(s => s.Title).ThenBy(s => s.Id).ToListAsync(ct);
    }

    public async Task<bool> AnyAsync(CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        return await ctx.PraiseSongs.AnyAsync(ct);
    }

    public async Task<PraiseSong?> GetAsync(int id, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        return await ctx.PraiseSongs.AsNoTracking().SingleOrDefaultAsync(s => s.Id == id, ct);
    }

    /// <summary>오류 문장을 돌려주면 저장하지 않은 것.</summary>
    public async Task<string?> SaveAsync(int? id, string? kind, string? title, string? singer, string? youtube, string userName, CancellationToken ct = default)
    {
        (title, singer, youtube) = (title?.Trim() ?? "", singer?.Trim(), youtube?.Trim() ?? "");
        if (!PraiseKind.All.Any(k => k.Key == kind)) return "종류를 골라 주세요.";
        if (title.Length is 0 or > 200) return "제목을 200자 안으로 넣어 주세요.";
        if (singer?.Length > 100) return "가수는 100자 안으로 넣어 주세요.";
        if (SermonService.VideoId(youtube) is not { } video) return "유튜브 주소를 넣어 주세요.";
        await using var ctx = db.Create();
        PraiseSong row;
        if (id is int i)
        {
            var found = await ctx.PraiseSongs.SingleOrDefaultAsync(s => s.Id == i, ct);
            if (found is null) return "이미 지워진 곡이에요.";
            row = found;
        }
        else
        {
            row = new PraiseSong { TenantId = tenant.Current.Id, Kind = kind!, Title = title, VideoId = video };
            ctx.PraiseSongs.Add(row);
        }
        (row.Kind, row.Title, row.Singer, row.VideoId) = (kind!, title, string.IsNullOrEmpty(singer) ? null : singer, video);
        (row.UpdatedUtc, row.UpdatedByUserName) = (time.GetUtcNow().UtcDateTime, userName);
        await ctx.SaveChangesAsync(ct);
        return null;
    }

    public async Task DeleteAsync(int id, CancellationToken ct = default)
    {
        await using var ctx = db.Create();
        if (await ctx.PraiseSongs.SingleOrDefaultAsync(s => s.Id == id, ct) is not { } row) return;
        ctx.PraiseSongs.Remove(row);
        await ctx.SaveChangesAsync(ct);
    }
}
