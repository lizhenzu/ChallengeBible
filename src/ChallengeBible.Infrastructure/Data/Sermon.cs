using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ChallengeBible.Infrastructure.Data;

/// <summary>
/// 오늘의 5분설교(ADR 0175): 날짜마다 한 편. 플랫폼 공용(TenantId 없음, <see cref="Prayer365"/> 처럼) — 플랫폼 관리자만 시스템 연결로 고친다.
/// </summary>
public sealed class Sermon
{
    public int Id { get; set; }
    public DateOnly SermonDate { get; set; }
    public required string Title { get; set; }
    public required string Body { get; set; }
    public string? Prayer { get; set; }
    /// <summary>기도 칸의 제목("고백"). 없으면 "기도".</summary>
    public string? PrayerLabel { get; set; }
    /// <summary>참고 성경("엡 4:11-14, 히 10:24-25").</summary>
    public string? VerseRefs { get; set; }
    /// <summary>유튜브 영상 번호(11자). 없으면 글만 보인다.</summary>
    public string? YoutubeVideoId { get; set; }
    /// <summary>0초부터 이 시각까지 반복. 없으면 끝까지.</summary>
    public int? EndSec { get; set; }
    /// <summary>보기 화면을 연 횟수(누구에게나 보임). 플랫폼 관리자가 연 것은 세지 않는다.</summary>
    public int Views { get; set; }
    public DateTime UpdatedUtc { get; set; }
    public string? UpdatedBy { get; set; }
}

internal sealed class SermonConfig : IEntityTypeConfiguration<Sermon>
{
    public void Configure(EntityTypeBuilder<Sermon> e)
    {
        e.ToTable("Sermon");
        e.HasKey(x => x.Id);
        e.Property(x => x.Title).HasMaxLength(200);
        e.Property(x => x.PrayerLabel).HasMaxLength(10);
        e.Property(x => x.VerseRefs).HasMaxLength(300);
        e.Property(x => x.YoutubeVideoId).HasMaxLength(20).IsUnicode(false);
        e.Property(x => x.UpdatedUtc).HasPrecision(3);
        e.Property(x => x.UpdatedBy).HasMaxLength(256);
        e.HasIndex(x => x.SermonDate).IsUnique().HasDatabaseName("UQ_Sermon_Date");
    }
}
