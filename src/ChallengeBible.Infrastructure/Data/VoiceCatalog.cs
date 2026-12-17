using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ChallengeBible.Infrastructure.Data;

/// <summary>
/// 타입캐스트 목소리 목록(서버 DB 의 dbo.Voice, 2026-12-17 사용자). 이 앱이 만들지 않는 표라 읽기만 하고 마이그레이션에서는 뺀다.
/// VoiceCode(tc_ + 24자리) = Voice ID, KorName = 누구 목소리인지. 음성 만들기 수정 화면에서 한글 이름으로 찾아 고른다.
/// </summary>
public sealed class VoiceCatalog
{
    public int VoiceKey { get; set; }
    public string VoiceCode { get; set; } = "";
    public string EngName { get; set; } = "";
    public string KorName { get; set; } = "";
    public string Gender { get; set; } = "";
    public string AgeGroup { get; set; } = "";
    public bool IsActive { get; set; }
}

internal sealed class VoiceCatalogConfig : IEntityTypeConfiguration<VoiceCatalog>
{
    public void Configure(EntityTypeBuilder<VoiceCatalog> e)
    {
        e.ToTable("Voice", "dbo", t => t.ExcludeFromMigrations());
        e.HasKey(x => x.VoiceKey);
        e.Property(x => x.VoiceCode).HasColumnType("char(27)");
        e.Property(x => x.EngName).HasMaxLength(100);
        e.Property(x => x.KorName).HasMaxLength(100);
        e.Property(x => x.Gender).HasMaxLength(10).IsUnicode(false);
        e.Property(x => x.AgeGroup).HasMaxLength(20).IsUnicode(false);
    }
}
