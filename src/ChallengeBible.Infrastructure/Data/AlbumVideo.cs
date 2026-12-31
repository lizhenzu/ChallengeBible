using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ChallengeBible.Infrastructure.Data;

/// <summary>부서 동영상(ADR 0185, R-420): 유튜브 영상 번호와 제목만 둔다. 부서마다 따로(RLS + 전역 필터). 넣은 교사는 자기 것만, 관리자는 모두 고친다.</summary>
public sealed class AlbumVideo : ITenantOwned
{
    public int TenantId { get; set; }
    public int Id { get; set; }
    public required string Title { get; set; }
    public required string VideoId { get; set; }
    public DateTime CreatedUtc { get; set; }
    /// <summary>넣은 사람. 탈퇴하면 비운다(그 뒤에는 관리자만 고친다).</summary>
    public string? CreatedByUserName { get; set; }
    public DateTime UpdatedUtc { get; set; }
    public string? UpdatedByUserName { get; set; }
}

internal sealed class AlbumVideoConfig : IEntityTypeConfiguration<AlbumVideo>
{
    public void Configure(EntityTypeBuilder<AlbumVideo> e)
    {
        e.ToTable("AlbumVideo");
        e.HasKey(x => new { x.TenantId, x.Id });
        e.Property(x => x.Id).ValueGeneratedOnAdd().UseIdentityColumn();
        e.Property(x => x.Title).HasMaxLength(100);
        e.Property(x => x.VideoId).HasMaxLength(11).IsUnicode(false);
        e.Property(x => x.CreatedUtc).HasPrecision(3);
        e.Property(x => x.CreatedByUserName).HasMaxLength(256);
        e.Property(x => x.UpdatedUtc).HasPrecision(3);
        e.Property(x => x.UpdatedByUserName).HasMaxLength(256);
        e.HasIndex(x => new { x.TenantId, x.CreatedUtc });
        e.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.NoAction);
    }
}
