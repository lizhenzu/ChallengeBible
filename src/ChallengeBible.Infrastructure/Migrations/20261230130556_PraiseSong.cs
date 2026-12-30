using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChallengeBible.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class PraiseSong : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "PraiseSong",
                schema: "app",
                columns: table => new
                {
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Kind = table.Column<string>(type: "varchar(10)", unicode: false, maxLength: 10, nullable: false),
                    Title = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Singer = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    VideoId = table.Column<string>(type: "varchar(11)", unicode: false, maxLength: 11, nullable: false),
                    UpdatedUtc = table.Column<DateTime>(type: "datetime2(3)", precision: 3, nullable: false),
                    UpdatedByUserName = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PraiseSong", x => new { x.TenantId, x.Id });
                    table.CheckConstraint("CK_PraiseSong_Kind", "[Kind] IN ('conti', 'blessing', 'hymn', 'etc')");
                    table.ForeignKey(
                        name: "FK_PraiseSong_Tenant_TenantId",
                        column: x => x.TenantId,
                        principalSchema: "app",
                        principalTable: "Tenant",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateIndex(
                name: "IX_PraiseSong_TenantId_Kind_Title",
                schema: "app",
                table: "PraiseSong",
                columns: new[] { "TenantId", "Kind", "Title" });
            // 부서 격리(RLS, ADR 0178): 다른 부서 찬양곡은 읽지도 쓰지도 못한다
            migrationBuilder.Sql("EXEC(N'ALTER SECURITY POLICY sec.TenantIsolation ADD FILTER PREDICATE sec.fn_Tenant(TenantId) ON app.PraiseSong, ADD BLOCK PREDICATE sec.fn_Tenant(TenantId) ON app.PraiseSong AFTER INSERT, ADD BLOCK PREDICATE sec.fn_Tenant(TenantId) ON app.PraiseSong AFTER UPDATE;')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("ALTER SECURITY POLICY sec.TenantIsolation DROP FILTER PREDICATE ON app.PraiseSong, DROP BLOCK PREDICATE ON app.PraiseSong AFTER INSERT, DROP BLOCK PREDICATE ON app.PraiseSong AFTER UPDATE;");
            migrationBuilder.DropTable(
                name: "PraiseSong",
                schema: "app");
        }
    }
}
