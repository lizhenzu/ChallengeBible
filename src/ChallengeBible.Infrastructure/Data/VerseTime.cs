using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ChallengeBible.Infrastructure.Data;

/// <summary>
/// 절별 시간표(ADR 0191, R-428): 장 듣기 영상에서 각 절이 시작하는 초. 날짜가 없어 해마다 다시 쓴다.
/// 영상 번호가 열쇠에 들어 있어, 장의 영상을 바꾸면 예전 영상의 시간은 쓰이지 않는다. 플랫폼 공용 참조 데이터(TenantId 없음).
/// </summary>
public sealed class VerseTime
{
    public byte BookId { get; set; }
    public short Chapter { get; set; }
    /// <summary>유튜브 영상 번호(11자).</summary>
    public required string YoutubeVideoId { get; set; }
    public short Verse { get; set; }
    /// <summary>이 절의 말이 시작하는 초(내림).</summary>
    public int StartSec { get; set; }
    /// <summary>앞 절의 말이 끝나는 초(올림). 사이에 음악이 길면 시작보다 앞선다. 비면 이 절의 시작과 같다. 1절은 비운다.</summary>
    public int? PrevEndSec { get; set; }
    public DateTime UpdatedUtc { get; set; }
}

internal sealed class VerseTimeConfig : IEntityTypeConfiguration<VerseTime>
{
    public void Configure(EntityTypeBuilder<VerseTime> e)
    {
        e.ToTable("VerseTime");
        e.HasKey(x => new { x.BookId, x.Chapter, x.YoutubeVideoId, x.Verse }).HasName("PK_VerseTime");
        e.Property(x => x.YoutubeVideoId).HasMaxLength(20).IsUnicode(false);
    }
}
