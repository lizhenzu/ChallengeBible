using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ChallengeBible.Infrastructure.Data;

/// <summary>게시판 종류(ADR 0179): 공지사항 · 게시판. 주소(`/{부서}/notice` · `/{부서}/board`)와 같은 글자.</summary>
public static class BoardKind
{
    public const string Notice = "notice", Board = "board";
    public static string Name(string kind) => kind == Notice ? "공지사항" : "자유게시판";   // 이름 2026-12-30 사용자(ADR 0180), 주소는 그대로 board
}

/// <summary>공지사항 · 게시판 글(ADR 0179). 부서마다 따로(RLS + 전역 필터). 지우면 DeletedUtc 만 적는다.</summary>
public sealed class BoardPost : ITenantOwned
{
    public int TenantId { get; set; }
    public int Id { get; set; }
    public required string Kind { get; set; }
    public required string Title { get; set; }
    public required string Body { get; set; }
    /// <summary>글쓴이 아이디. 탈퇴하면 비운다(「탈퇴한 회원」).</summary>
    public string? AuthorUserName { get; set; }
    public bool Pinned { get; set; }
    public bool AllowComments { get; set; } = true;
    /// <summary>전달용 주소의 임의 글자(짐작할 수 없게).</summary>
    public required string ShareKey { get; set; }
    /// <summary>대표 이미지 저장 이름. 없으면 종류별 기본 그림.</summary>
    public string? OgStoredName { get; set; }
    public int ViewCount { get; set; }
    public DateTime CreatedUtc { get; set; }
    public DateTime UpdatedUtc { get; set; }
    public string? UpdatedByUserName { get; set; }
    public DateTime? DeletedUtc { get; set; }
    public string? DeletedByUserName { get; set; }
}

/// <summary>글의 첨부파일. 파일은 부서 폴더(Boards:Dir/{TenantId}/{StoredName})에 있고 이 줄로만 연다.</summary>
public sealed class BoardFile : ITenantOwned
{
    public int TenantId { get; set; }
    public int Id { get; set; }
    public int PostId { get; set; }
    public required string FileName { get; set; }
    public required string StoredName { get; set; }
    public required string ContentType { get; set; }
    public long Size { get; set; }
}

/// <summary>댓글. ParentId 가 있으면 답글(한 단계).</summary>
public sealed class BoardComment : ITenantOwned
{
    public int TenantId { get; set; }
    public int Id { get; set; }
    public int PostId { get; set; }
    public int? ParentId { get; set; }
    public string? AuthorUserName { get; set; }
    public required string Body { get; set; }
    public DateTime CreatedUtc { get; set; }
    public DateTime? DeletedUtc { get; set; }
}

/// <summary>누가 마지막으로 언제(부서 날짜) 읽었나 — 조회수를 한 사람 하루 한 번만 세려고 둔다.</summary>
public sealed class BoardPostView : ITenantOwned
{
    public int TenantId { get; set; }
    public int PostId { get; set; }
    public required string UserName { get; set; }
    public DateOnly LastDate { get; set; }
}

internal sealed class BoardPostConfig : IEntityTypeConfiguration<BoardPost>
{
    public void Configure(EntityTypeBuilder<BoardPost> e)
    {
        e.ToTable("BoardPost", t => t.HasCheckConstraint("CK_BoardPost_Kind", "[Kind] IN ('notice', 'board')"));
        e.HasKey(x => new { x.TenantId, x.Id });
        e.Property(x => x.Id).ValueGeneratedOnAdd().UseIdentityColumn();
        e.Property(x => x.Kind).HasMaxLength(10).IsUnicode(false);
        e.Property(x => x.Title).HasMaxLength(100);
        e.Property(x => x.AuthorUserName).HasMaxLength(256);
        e.Property(x => x.ShareKey).HasMaxLength(32).IsUnicode(false);
        e.Property(x => x.OgStoredName).HasMaxLength(60).IsUnicode(false);
        e.Property(x => x.CreatedUtc).HasPrecision(3);
        e.Property(x => x.UpdatedUtc).HasPrecision(3);
        e.Property(x => x.DeletedUtc).HasPrecision(3);
        e.Property(x => x.UpdatedByUserName).HasMaxLength(256);
        e.Property(x => x.DeletedByUserName).HasMaxLength(256);
        e.HasIndex(x => new { x.TenantId, x.Kind, x.CreatedUtc });
        e.HasIndex(x => new { x.TenantId, x.ShareKey }).IsUnique();
        e.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.NoAction);
    }
}

internal sealed class BoardFileConfig : IEntityTypeConfiguration<BoardFile>
{
    public void Configure(EntityTypeBuilder<BoardFile> e)
    {
        e.ToTable("BoardFile");
        e.HasKey(x => new { x.TenantId, x.Id });
        e.Property(x => x.Id).ValueGeneratedOnAdd().UseIdentityColumn();
        e.Property(x => x.FileName).HasMaxLength(200);
        e.Property(x => x.StoredName).HasMaxLength(60).IsUnicode(false);
        e.Property(x => x.ContentType).HasMaxLength(100).IsUnicode(false);
        e.HasIndex(x => new { x.TenantId, x.PostId });
        e.HasOne<BoardPost>().WithMany().HasForeignKey(x => new { x.TenantId, x.PostId }).OnDelete(DeleteBehavior.NoAction);
    }
}

internal sealed class BoardCommentConfig : IEntityTypeConfiguration<BoardComment>
{
    public void Configure(EntityTypeBuilder<BoardComment> e)
    {
        e.ToTable("BoardComment");
        e.HasKey(x => new { x.TenantId, x.Id });
        e.Property(x => x.Id).ValueGeneratedOnAdd().UseIdentityColumn();
        e.Property(x => x.AuthorUserName).HasMaxLength(256);
        e.Property(x => x.Body).HasMaxLength(1000);
        e.Property(x => x.CreatedUtc).HasPrecision(3);
        e.Property(x => x.DeletedUtc).HasPrecision(3);
        e.HasIndex(x => new { x.TenantId, x.PostId });
        e.HasOne<BoardPost>().WithMany().HasForeignKey(x => new { x.TenantId, x.PostId }).OnDelete(DeleteBehavior.NoAction);
    }
}

internal sealed class BoardPostViewConfig : IEntityTypeConfiguration<BoardPostView>
{
    public void Configure(EntityTypeBuilder<BoardPostView> e)
    {
        e.ToTable("BoardView");
        e.HasKey(x => new { x.TenantId, x.PostId, x.UserName });
        e.Property(x => x.UserName).HasMaxLength(256);
        e.HasOne<BoardPost>().WithMany().HasForeignKey(x => new { x.TenantId, x.PostId }).OnDelete(DeleteBehavior.NoAction);
    }
}
