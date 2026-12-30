using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChallengeBible.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class Board : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "BoardPost",
                schema: "app",
                columns: table => new
                {
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Kind = table.Column<string>(type: "varchar(10)", unicode: false, maxLength: 10, nullable: false),
                    Title = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Body = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    AuthorUserName = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    Pinned = table.Column<bool>(type: "bit", nullable: false),
                    AllowComments = table.Column<bool>(type: "bit", nullable: false),
                    ShareKey = table.Column<string>(type: "varchar(32)", unicode: false, maxLength: 32, nullable: false),
                    OgStoredName = table.Column<string>(type: "varchar(60)", unicode: false, maxLength: 60, nullable: true),
                    ViewCount = table.Column<int>(type: "int", nullable: false),
                    CreatedUtc = table.Column<DateTime>(type: "datetime2(3)", precision: 3, nullable: false),
                    UpdatedUtc = table.Column<DateTime>(type: "datetime2(3)", precision: 3, nullable: false),
                    UpdatedByUserName = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    DeletedUtc = table.Column<DateTime>(type: "datetime2(3)", precision: 3, nullable: true),
                    DeletedByUserName = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BoardPost", x => new { x.TenantId, x.Id });
                    table.CheckConstraint("CK_BoardPost_Kind", "[Kind] IN ('notice', 'board')");
                    table.ForeignKey(
                        name: "FK_BoardPost_Tenant_TenantId",
                        column: x => x.TenantId,
                        principalSchema: "app",
                        principalTable: "Tenant",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "BoardComment",
                schema: "app",
                columns: table => new
                {
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    PostId = table.Column<int>(type: "int", nullable: false),
                    ParentId = table.Column<int>(type: "int", nullable: true),
                    AuthorUserName = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    Body = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    CreatedUtc = table.Column<DateTime>(type: "datetime2(3)", precision: 3, nullable: false),
                    DeletedUtc = table.Column<DateTime>(type: "datetime2(3)", precision: 3, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BoardComment", x => new { x.TenantId, x.Id });
                    table.ForeignKey(
                        name: "FK_BoardComment_BoardPost_TenantId_PostId",
                        columns: x => new { x.TenantId, x.PostId },
                        principalSchema: "app",
                        principalTable: "BoardPost",
                        principalColumns: new[] { "TenantId", "Id" });
                });

            migrationBuilder.CreateTable(
                name: "BoardFile",
                schema: "app",
                columns: table => new
                {
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    PostId = table.Column<int>(type: "int", nullable: false),
                    FileName = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    StoredName = table.Column<string>(type: "varchar(60)", unicode: false, maxLength: 60, nullable: false),
                    ContentType = table.Column<string>(type: "varchar(100)", unicode: false, maxLength: 100, nullable: false),
                    Size = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BoardFile", x => new { x.TenantId, x.Id });
                    table.ForeignKey(
                        name: "FK_BoardFile_BoardPost_TenantId_PostId",
                        columns: x => new { x.TenantId, x.PostId },
                        principalSchema: "app",
                        principalTable: "BoardPost",
                        principalColumns: new[] { "TenantId", "Id" });
                });

            migrationBuilder.CreateTable(
                name: "BoardView",
                schema: "app",
                columns: table => new
                {
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    PostId = table.Column<int>(type: "int", nullable: false),
                    UserName = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: false),
                    LastDate = table.Column<DateOnly>(type: "date", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BoardView", x => new { x.TenantId, x.PostId, x.UserName });
                    table.ForeignKey(
                        name: "FK_BoardView_BoardPost_TenantId_PostId",
                        columns: x => new { x.TenantId, x.PostId },
                        principalSchema: "app",
                        principalTable: "BoardPost",
                        principalColumns: new[] { "TenantId", "Id" });
                });

            migrationBuilder.CreateIndex(
                name: "IX_BoardComment_TenantId_PostId",
                schema: "app",
                table: "BoardComment",
                columns: new[] { "TenantId", "PostId" });

            migrationBuilder.CreateIndex(
                name: "IX_BoardFile_TenantId_PostId",
                schema: "app",
                table: "BoardFile",
                columns: new[] { "TenantId", "PostId" });

            migrationBuilder.CreateIndex(
                name: "IX_BoardPost_TenantId_Kind_CreatedUtc",
                schema: "app",
                table: "BoardPost",
                columns: new[] { "TenantId", "Kind", "CreatedUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_BoardPost_TenantId_ShareKey",
                schema: "app",
                table: "BoardPost",
                columns: new[] { "TenantId", "ShareKey" },
                unique: true);
            // 부서 격리(RLS, ADR 0179): 다른 부서 글 · 첨부 · 댓글 · 읽은 기록은 읽지도 쓰지도 못한다
            migrationBuilder.Sql("EXEC(N'ALTER SECURITY POLICY sec.TenantIsolation ADD FILTER PREDICATE sec.fn_Tenant(TenantId) ON app.BoardPost, ADD BLOCK PREDICATE sec.fn_Tenant(TenantId) ON app.BoardPost AFTER INSERT, ADD BLOCK PREDICATE sec.fn_Tenant(TenantId) ON app.BoardPost AFTER UPDATE, ADD FILTER PREDICATE sec.fn_Tenant(TenantId) ON app.BoardFile, ADD BLOCK PREDICATE sec.fn_Tenant(TenantId) ON app.BoardFile AFTER INSERT, ADD BLOCK PREDICATE sec.fn_Tenant(TenantId) ON app.BoardFile AFTER UPDATE, ADD FILTER PREDICATE sec.fn_Tenant(TenantId) ON app.BoardComment, ADD BLOCK PREDICATE sec.fn_Tenant(TenantId) ON app.BoardComment AFTER INSERT, ADD BLOCK PREDICATE sec.fn_Tenant(TenantId) ON app.BoardComment AFTER UPDATE, ADD FILTER PREDICATE sec.fn_Tenant(TenantId) ON app.BoardView, ADD BLOCK PREDICATE sec.fn_Tenant(TenantId) ON app.BoardView AFTER INSERT, ADD BLOCK PREDICATE sec.fn_Tenant(TenantId) ON app.BoardView AFTER UPDATE;')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("ALTER SECURITY POLICY sec.TenantIsolation DROP FILTER PREDICATE ON app.BoardPost, DROP BLOCK PREDICATE ON app.BoardPost AFTER INSERT, DROP BLOCK PREDICATE ON app.BoardPost AFTER UPDATE, DROP FILTER PREDICATE ON app.BoardFile, DROP BLOCK PREDICATE ON app.BoardFile AFTER INSERT, DROP BLOCK PREDICATE ON app.BoardFile AFTER UPDATE, DROP FILTER PREDICATE ON app.BoardComment, DROP BLOCK PREDICATE ON app.BoardComment AFTER INSERT, DROP BLOCK PREDICATE ON app.BoardComment AFTER UPDATE, DROP FILTER PREDICATE ON app.BoardView, DROP BLOCK PREDICATE ON app.BoardView AFTER INSERT, DROP BLOCK PREDICATE ON app.BoardView AFTER UPDATE;");
            migrationBuilder.DropTable(
                name: "BoardComment",
                schema: "app");

            migrationBuilder.DropTable(
                name: "BoardFile",
                schema: "app");

            migrationBuilder.DropTable(
                name: "BoardView",
                schema: "app");

            migrationBuilder.DropTable(
                name: "BoardPost",
                schema: "app");
        }
    }
}
