using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ChallengeBible.Infrastructure.Data;

/// <summary>
/// AI 퀴즈 출제 설정(플랫폼 표, 한 줄, ADR 0164). 클로드 API 키는 평문으로 두지 않고 DataProtection 으로 암호화한 값만 저장한다.
/// PromptText 가 비면 기본 지시문을 쓴다.
/// </summary>
public sealed class QuizAiSetting
{
    public int Id { get; set; }
    public required string ApiKeyProtected { get; set; }
    public required string Model { get; set; }
    public string? PromptText { get; set; }
    public DateTime UpdatedUtc { get; set; }
    public string? UpdatedByUserName { get; set; }
}

/// <summary>AI 가 만든 문제 묶음(플랫폼 표, 날짜마다 한 줄, ADR 0164). 다시 열어도 AI 를 또 부르지 않으려고 둔다. 등록 전이라 아이들 화면과는 관계없다.</summary>
public sealed class QuizAiDraft
{
    public int Id { get; set; }
    public DateOnly ExposeDate { get; set; }
    /// <summary>Running · Done · Failed.</summary>
    public required string Status { get; set; }
    /// <summary>만들 때의 말씀 구절. 뒤에 말씀이 바뀌었는지 견준다.</summary>
    public required string BibleRef { get; set; }
    public string? Model { get; set; }
    /// <summary>문제 목록(JSON).</summary>
    public string? ItemsJson { get; set; }
    public string? Error { get; set; }
    /// <summary>이번 만들기의 시작 시각. 동시성 표식이라 두 번 눌러도 한 번만 부른다.</summary>
    public DateTime StartedUtc { get; set; }
    public DateTime? FinishedUtc { get; set; }
    public long InputTokens { get; set; }
    public long OutputTokens { get; set; }
    public required string RequestedByUserName { get; set; }

    public const string Running = "Running", Done = "Done", Failed = "Failed";
}

internal sealed class QuizAiSettingConfig : IEntityTypeConfiguration<QuizAiSetting>
{
    public void Configure(EntityTypeBuilder<QuizAiSetting> e)
    {
        e.ToTable("QuizAiSetting");
        e.HasKey(x => x.Id);
        e.Property(x => x.ApiKeyProtected).HasMaxLength(2000);
        e.Property(x => x.Model).HasMaxLength(50);
        e.Property(x => x.UpdatedUtc).HasPrecision(3);
        e.Property(x => x.UpdatedByUserName).HasMaxLength(256);
    }
}

internal sealed class QuizAiDraftConfig : IEntityTypeConfiguration<QuizAiDraft>
{
    public void Configure(EntityTypeBuilder<QuizAiDraft> e)
    {
        e.ToTable("QuizAiDraft", t => t.HasCheckConstraint("CK_QuizAiDraft_Status", "Status IN ('Running','Done','Failed')"));
        e.HasKey(x => x.Id);
        e.HasIndex(x => x.ExposeDate).IsUnique().HasDatabaseName("UX_QuizAiDraft_Date");
        e.Property(x => x.Status).HasMaxLength(10).IsUnicode(false);
        e.Property(x => x.BibleRef).HasMaxLength(100);
        e.Property(x => x.Model).HasMaxLength(50);
        e.Property(x => x.Error).HasMaxLength(300);
        e.Property(x => x.StartedUtc).HasPrecision(3).IsConcurrencyToken();
        e.Property(x => x.FinishedUtc).HasPrecision(3);
        e.Property(x => x.RequestedByUserName).HasMaxLength(256);
    }
}
