using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChallengeBible.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Hymn : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_PraiseSong_Kind",
                schema: "app",
                table: "PraiseSong");

            migrationBuilder.CreateTable(
                name: "Hymn",
                schema: "app",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    No = table.Column<int>(type: "int", nullable: true),
                    Title = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Singer = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    VideoId = table.Column<string>(type: "varchar(11)", unicode: false, maxLength: 11, nullable: false),
                    UpdatedUtc = table.Column<DateTime>(type: "datetime2(3)", precision: 3, nullable: false),
                    UpdatedByUserName = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Hymn", x => x.Id);
                    table.CheckConstraint("CK_Hymn_No", "[No] BETWEEN 1 AND 645");
                });

            // 부서에 있던 찬송가를 공용 목록으로 옮긴다(ADR 0183). 운영 점검의 적용은 시스템 연결(PlatformScope)이라 모든 부서 것이 보인다.
            // 그 밖의 연결이면 아래 CHECK 를 다시 거는 데서 실패해 모두 되돌아간다. 같은 곡(제목 · 영상)은 하나만.
            // 장 번호는 제목에서 읽는다: 맨 앞(「305장 …」 · 「찬송가 305 …」)이면 번호를 떼고, 가운데 · 끝(「… (305장)」)이면 제목은 그대로 둔다. 못 읽으면 비운다.
            migrationBuilder.Sql("""
                INSERT app.Hymn (No, Title, Singer, VideoId, UpdatedUtc, UpdatedByUserName)
                SELECT No, Title, Singer, VideoId, UpdatedUtc, UpdatedByUserName
                FROM (
                    SELECT x.No, x.Title, s.Singer, s.VideoId, s.UpdatedUtc, s.UpdatedByUserName,
                           ROW_NUMBER() OVER (PARTITION BY x.Title, s.VideoId COLLATE Latin1_General_BIN ORDER BY CASE WHEN s.Singer IS NULL THEN 1 ELSE 0 END, s.TenantId, s.Id) AS rn
                    FROM app.PraiseSong s
                    CROSS APPLY (SELECT LTRIM(RTRIM(s.Title)) COLLATE Latin1_General_BIN AS t) a
                    CROSS APPLY (SELECT LTRIM(CASE WHEN a.t LIKE N'새찬송가%' THEN SUBSTRING(a.t, 5, 200) WHEN a.t LIKE N'찬송가%' THEN SUBSTRING(a.t, 4, 200) ELSE a.t END) AS t) b
                    CROSS APPLY (SELECT CASE WHEN b.t LIKE N'제[0-9]%' OR b.t LIKE N'제 [0-9]%' THEN LTRIM(SUBSTRING(b.t, 2, 200)) ELSE b.t END AS t) c
                    CROSS APPLY (SELECT PATINDEX(N'%[^0-9]%', c.t + N'x') - 1 AS n) d
                    CROSS APPLY (SELECT CASE WHEN d.n BETWEEN 1 AND 3 THEN TRY_CAST(LEFT(c.t, d.n) AS int) END AS headNo,
                                        SUBSTRING(c.t, d.n + 1, 200) AS rest) e
                    CROSS APPLY (SELECT CASE WHEN e.headNo BETWEEN 1 AND 645 AND (LTRIM(e.rest) LIKE N'장%' OR e.rest LIKE N'[- .,:)_]%') THEN 1 ELSE 0 END AS isHead,
                                        CASE WHEN LTRIM(e.rest) LIKE N'장%' THEN SUBSTRING(LTRIM(e.rest), 2, 200) ELSE e.rest END AS rest) f
                    CROSS APPLY (SELECT CASE WHEN PATINDEX(N'%[^- .,:)_]%', f.rest) > 0 THEN SUBSTRING(f.rest, PATINDEX(N'%[^- .,:)_]%', f.rest), 200) END AS rest,
                                        REVERSE(LEFT(a.t, PATINDEX(N'%[0-9]장%', a.t))) AS tail) g
                    CROSS APPLY (SELECT PATINDEX(N'%[^0-9]%', g.tail + N'x') - 1 AS n) h
                    CROSS APPLY (SELECT CASE WHEN h.n BETWEEN 1 AND 3 THEN TRY_CAST(REVERSE(LEFT(g.tail, h.n)) AS int) END AS tailNo) i
                    CROSS APPLY (SELECT CASE WHEN f.isHead = 1 THEN e.headNo WHEN i.tailNo BETWEEN 1 AND 645 THEN i.tailNo END AS No,
                                        CASE WHEN f.isHead = 1 AND g.rest IS NOT NULL THEN g.rest ELSE a.t END AS Title) x
                    WHERE s.Kind = 'hymn') q
                WHERE rn = 1
                ORDER BY CASE WHEN No IS NULL THEN 1 ELSE 0 END, No, Title;

                DELETE app.PraiseSong WHERE Kind = 'hymn';
                """);

            migrationBuilder.AddCheckConstraint(
                name: "CK_PraiseSong_Kind",
                schema: "app",
                table: "PraiseSong",
                sql: "[Kind] IN ('conti', 'blessing', 'etc')");

            migrationBuilder.CreateIndex(
                name: "IX_Hymn_No_Title",
                schema: "app",
                table: "Hymn",
                columns: new[] { "No", "Title" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_PraiseSong_Kind",
                schema: "app",
                table: "PraiseSong");

            migrationBuilder.AddCheckConstraint(
                name: "CK_PraiseSong_Kind",
                schema: "app",
                table: "PraiseSong",
                sql: "[Kind] IN ('conti', 'blessing', 'hymn', 'etc')");

            // 되돌릴 때 곡을 잃지 않도록 유년부 것으로 넣어 둔다(원래 부서는 남아 있지 않다)
            migrationBuilder.Sql("""
                INSERT app.PraiseSong (TenantId, Kind, Title, Singer, VideoId, UpdatedUtc, UpdatedByUserName)
                SELECT t.Id, 'hymn', LEFT(CONCAT(CAST(h.No AS nvarchar(3)) + N'장 ', h.Title), 200), h.Singer, h.VideoId, h.UpdatedUtc, h.UpdatedByUserName
                FROM app.Hymn h CROSS JOIN app.Tenant t WHERE t.Slug = N'jamsil-kids';
                """);

            migrationBuilder.DropTable(
                name: "Hymn",
                schema: "app");
        }
    }
}
