using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ChallengeBible.Infrastructure.Data;

/// <summary>
/// 시험 시나리오 한 줄(2026-12-04 사용자 「논리적인 테이블 만들고 시나리오 바뀔 때마다 테이블에 넣어 두고 화면이 올라올 때 동적으로」).
/// 테스트 로그인 페이지(/account/test-login)가 켜진 줄을 부서별로 읽어 버튼을 그린다 — 누르면 그 계정으로 바로 들어간다(가짜 계정만, TestTools:Enabled).
/// 플랫폼 시험 도구의 표라 부서 격리(RLS)를 하지 않는다: 업무 데이터가 아니고, 시스템 연결로만 읽는다. 고칠 때는 플랫폼 「SQL 실행」으로(사용자 결정 (가)).
/// 완전 초기화 · 가짜 데이터 넣기는 이 표를 건드리지 않는다.
/// </summary>
public sealed class TestScenario
{
    public int Id { get; set; }
    /// <summary>번호(화면 순서, 시나리오 표의 번호).</summary>
    public int No { get; set; }
    /// <summary>시험할 부서(부서 칩).</summary>
    public int TenantId { get; set; }
    /// <summary>그 부서의 집중 시험 주제(예: 생일 · 선물).</summary>
    public required string Topic { get; set; }
    /// <summary>시나리오명.</summary>
    public required string Title { get; set; }
    /// <summary>로그인 계정(아이디). 가짜 계정(@fake-seed.test)이 아니면 버튼이 생기지 않는다.</summary>
    public required string UserName { get; set; }
    /// <summary>누구로(예: 어드민 · 학생 12/7 생일).</summary>
    public string? Who { get; set; }
    /// <summary>어느 화면(예: 생일자 보기).</summary>
    public string? Screen { get; set; }
    /// <summary>무엇을 확인(예: 12월 생일 · 지난 생일 · 생일 없음).</summary>
    public string? CheckText { get; set; }
    public bool IsActive { get; set; } = true;
}

internal sealed class TestScenarioConfig : IEntityTypeConfiguration<TestScenario>
{
    public void Configure(EntityTypeBuilder<TestScenario> e)
    {
        e.ToTable("TestScenario");
        e.HasKey(x => x.Id);
        e.Property(x => x.Topic).HasMaxLength(50);
        e.Property(x => x.Title).HasMaxLength(100);
        e.Property(x => x.UserName).HasMaxLength(256);
        e.Property(x => x.Who).HasMaxLength(100);
        e.Property(x => x.Screen).HasMaxLength(200);
        e.Property(x => x.CheckText).HasMaxLength(500);
        e.HasIndex(x => new { x.TenantId, x.No });
    }
}
