using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChallengeBible.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class VerseTime : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "VerseTime",
                schema: "app",
                columns: table => new
                {
                    BookId = table.Column<byte>(type: "tinyint", nullable: false),
                    Chapter = table.Column<short>(type: "smallint", nullable: false),
                    YoutubeVideoId = table.Column<string>(type: "varchar(20)", unicode: false, maxLength: 20, nullable: false),
                    Verse = table.Column<short>(type: "smallint", nullable: false),
                    StartSec = table.Column<int>(type: "int", nullable: false),
                    PrevEndSec = table.Column<int>(type: "int", nullable: true),
                    UpdatedUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_VerseTime", x => new { x.BookId, x.Chapter, x.YoutubeVideoId, x.Verse });
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "VerseTime",
                schema: "app");
        }
    }
}
