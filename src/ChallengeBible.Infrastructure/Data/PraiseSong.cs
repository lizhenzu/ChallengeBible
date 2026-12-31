using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ChallengeBible.Infrastructure.Data;

/// <summary>찬양 종류(ADR 0178): 찬양 · 축복송 · 찬송가 · 기타. 유년부의 CCM 은 기타로 옮긴다. 찬송가만 모든 부서 공용이라 <see cref="Data.Hymn"/> 에 둔다(ADR 0183).</summary>
public static class PraiseKind
{
    public const string Praise = "conti", Blessing = "blessing", Hymn = "hymn", Etc = "etc";
    public static readonly IReadOnlyList<(string Key, string Name)> All = [(Praise, "찬양"), (Blessing, "축복송"), (Hymn, "찬송가"), (Etc, "기타")];
}

/// <summary>부서 찬양곡(ADR 0178, 찬송가 빼고): 유튜브 영상 번호만 둔다. 부서마다 따로(RLS + 전역 필터), 고치는 사람은 그 부서 관리자와 플랫폼 관리자.</summary>
public sealed class PraiseSong : ITenantOwned
{
    public int TenantId { get; set; }
    public int Id { get; set; }
    public required string Kind { get; set; }
    public required string Title { get; set; }
    public string? Singer { get; set; }
    public required string VideoId { get; set; }
    public DateTime UpdatedUtc { get; set; }
    public string? UpdatedByUserName { get; set; }
}

internal sealed class PraiseSongConfig : IEntityTypeConfiguration<PraiseSong>
{
    public void Configure(EntityTypeBuilder<PraiseSong> e)
    {
        e.ToTable("PraiseSong", t => t.HasCheckConstraint("CK_PraiseSong_Kind", "[Kind] IN ('conti', 'blessing', 'etc')"));
        e.HasKey(x => new { x.TenantId, x.Id });
        e.Property(x => x.Id).ValueGeneratedOnAdd().UseIdentityColumn();
        e.Property(x => x.Kind).HasMaxLength(10).IsUnicode(false);
        e.Property(x => x.Title).HasMaxLength(200);
        e.Property(x => x.Singer).HasMaxLength(100);
        e.Property(x => x.VideoId).HasMaxLength(11).IsUnicode(false);
        e.Property(x => x.UpdatedUtc).HasPrecision(3);
        e.Property(x => x.UpdatedByUserName).HasMaxLength(256);
        e.HasIndex(x => new { x.TenantId, x.Kind, x.Title });
        e.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.NoAction);
    }
}
