using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChallengeBible.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AlbumVideo : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AlbumVideo",
                schema: "app",
                columns: table => new
                {
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Title = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    VideoId = table.Column<string>(type: "varchar(11)", unicode: false, maxLength: 11, nullable: false),
                    CreatedUtc = table.Column<DateTime>(type: "datetime2(3)", precision: 3, nullable: false),
                    CreatedByUserName = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    UpdatedUtc = table.Column<DateTime>(type: "datetime2(3)", precision: 3, nullable: false),
                    UpdatedByUserName = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AlbumVideo", x => new { x.TenantId, x.Id });
                    table.ForeignKey(
                        name: "FK_AlbumVideo_Tenant_TenantId",
                        column: x => x.TenantId,
                        principalSchema: "app",
                        principalTable: "Tenant",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateIndex(
                name: "IX_AlbumVideo_TenantId_CreatedUtc",
                schema: "app",
                table: "AlbumVideo",
                columns: new[] { "TenantId", "CreatedUtc" });
            // 부서 격리(RLS, ADR 0185): 다른 부서 동영상은 읽지도 쓰지도 못한다
            migrationBuilder.Sql("EXEC(N'ALTER SECURITY POLICY sec.TenantIsolation ADD FILTER PREDICATE sec.fn_Tenant(TenantId) ON app.AlbumVideo, ADD BLOCK PREDICATE sec.fn_Tenant(TenantId) ON app.AlbumVideo AFTER INSERT, ADD BLOCK PREDICATE sec.fn_Tenant(TenantId) ON app.AlbumVideo AFTER UPDATE;')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("ALTER SECURITY POLICY sec.TenantIsolation DROP FILTER PREDICATE ON app.AlbumVideo, DROP BLOCK PREDICATE ON app.AlbumVideo AFTER INSERT, DROP BLOCK PREDICATE ON app.AlbumVideo AFTER UPDATE;");
            migrationBuilder.DropTable(
                name: "AlbumVideo",
                schema: "app");
        }
    }
}
