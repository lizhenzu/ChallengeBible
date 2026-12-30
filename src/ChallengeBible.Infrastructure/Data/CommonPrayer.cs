using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ChallengeBible.Infrastructure.Data;

/// <summary>
/// 함께 드리는 기도(ADR 0177): 아내 · 남편 · 치료와 회복 · 수험생 기도문. 날마다 차례대로 한 편씩 돌아간다.
/// 플랫폼 공용(TenantId 없음). 글은 유년부 DB 에서 SQL 로 옮겨 온다(tools/sql/commonprayer-*.sql).
/// </summary>
public sealed class CommonPrayer
{
    public int Id { get; set; }
    /// <summary>wife · husband · healing · exam</summary>
    public required string Kind { get; set; }
    /// <summary>돌아가는 차례(1부터).</summary>
    public int Seq { get; set; }
    public required string Title { get; set; }
    public string? VerseRef { get; set; }
    public string? VerseText { get; set; }
    public required string Body { get; set; }
}

internal sealed class CommonPrayerConfig : IEntityTypeConfiguration<CommonPrayer>
{
    public void Configure(EntityTypeBuilder<CommonPrayer> e)
    {
        e.ToTable("CommonPrayer");
        e.HasKey(x => x.Id);
        e.Property(x => x.Kind).HasMaxLength(10).IsUnicode(false);
        e.Property(x => x.Title).HasMaxLength(200);
        e.Property(x => x.VerseRef).HasMaxLength(200);
        e.HasIndex(x => new { x.Kind, x.Seq }).IsUnique().HasDatabaseName("UQ_CommonPrayer_Kind_Seq");
    }
}
