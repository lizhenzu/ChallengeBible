using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ChallengeBible.Infrastructure.Data;

/// <summary>
/// 찬송가(ADR 0183, R-418): 모든 부서가 같이 쓰는 목록. 플랫폼 공용(TenantId 없음, <see cref="Sermon"/> 처럼) — 부서 관리자와 플랫폼 관리자가 함께 고친다.
/// </summary>
public sealed class Hymn
{
    public const int MaxNo = 645;   // 새찬송가 1 ~ 645장
    public int Id { get; set; }
    /// <summary>장 번호. 옮겨 온 곡 가운데 제목에서 번호를 읽지 못한 것만 비어 있다. 한 장에 영상이 여럿일 수 있어 유일하지 않다.</summary>
    public int? No { get; set; }
    public required string Title { get; set; }
    public string? Singer { get; set; }
    public required string VideoId { get; set; }
    public DateTime UpdatedUtc { get; set; }
    public string? UpdatedByUserName { get; set; }
}

internal sealed class HymnConfig : IEntityTypeConfiguration<Hymn>
{
    public void Configure(EntityTypeBuilder<Hymn> e)
    {
        e.ToTable("Hymn", t => t.HasCheckConstraint("CK_Hymn_No", "[No] BETWEEN 1 AND 645"));
        e.HasKey(x => x.Id);
        e.Property(x => x.Title).HasMaxLength(200);
        e.Property(x => x.Singer).HasMaxLength(100);
        e.Property(x => x.VideoId).HasMaxLength(11).IsUnicode(false);
        e.Property(x => x.UpdatedUtc).HasPrecision(3);
        e.Property(x => x.UpdatedByUserName).HasMaxLength(256);
        e.HasIndex(x => new { x.No, x.Title });
    }
}
