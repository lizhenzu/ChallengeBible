using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ChallengeBible.Infrastructure.Data;

/// <summary>
/// 음성 만들기(Typecast) 설정(플랫폼 표, 한 줄). Voice ID 와 API 키를 한 번 저장해 두고 다시 묻지 않는다(2026-12-07 사용자).
/// API 키는 평문으로 두지 않고 DataProtection 으로 암호화한 값(<see cref="ApiKeyProtected"/>)만 저장한다.
/// </summary>
public sealed class VoiceSetting
{
    public int Id { get; set; }
    public required string VoiceId { get; set; }
    public required string ApiKeyProtected { get; set; }
    /// <summary>음성 모델(model). 기본 ssfm-v31(오류 시 ssfm-v30 으로 다시 시도).</summary>
    public string Model { get; set; } = "ssfm-v31";
    /// <summary>언어(language, ISO 639-3). 기본 kor.</summary>
    public string Language { get; set; } = "kor";
    /// <summary>저장 형식(output.audio_format): mp3 · wav. 기본 wav(고음질).</summary>
    public string AudioFormat { get; set; } = "wav";
    /// <summary>속도(output.audio_tempo). 1.0 이 기본.</summary>
    public decimal AudioTempo { get; set; } = 1.0m;
    public DateTime UpdatedUtc { get; set; }
    public string? UpdatedByUserName { get; set; }
}

internal sealed class VoiceSettingConfig : IEntityTypeConfiguration<VoiceSetting>
{
    public void Configure(EntityTypeBuilder<VoiceSetting> e)
    {
        e.ToTable("VoiceSetting");
        e.HasKey(x => x.Id);
        e.Property(x => x.VoiceId).HasMaxLength(100);
        e.Property(x => x.ApiKeyProtected).HasMaxLength(1000);
        e.Property(x => x.Model).HasMaxLength(50);
        e.Property(x => x.Language).HasMaxLength(10);
        e.Property(x => x.AudioFormat).HasMaxLength(10);
        e.Property(x => x.AudioTempo).HasPrecision(3, 1);
        e.Property(x => x.UpdatedUtc).HasPrecision(3);
        e.Property(x => x.UpdatedByUserName).HasMaxLength(256);
    }
}
