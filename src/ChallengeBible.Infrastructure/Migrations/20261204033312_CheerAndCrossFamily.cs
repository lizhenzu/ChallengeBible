using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChallengeBible.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class CheerAndCrossFamily : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "SortOrder",
                schema: "app",
                table: "Tenant",
                type: "int",
                nullable: false,
                defaultValue: 999);

            migrationBuilder.AddColumn<DateOnly>(
                name: "CheerDay",
                schema: "app",
                table: "Message",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Topic",
                schema: "app",
                table: "Message",
                type: "varchar(16)",
                unicode: false,
                maxLength: 16,
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "CountFrom",
                schema: "dbo",
                table: "DM2_FamilyTeam",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "HeroUserName",
                schema: "dbo",
                table: "DM2_FamilyTeam",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "MovedToTenantId",
                schema: "dbo",
                table: "DM2_FamilyTeam",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "MovedUtc",
                schema: "dbo",
                table: "DM2_FamilyTeam",
                type: "datetime",
                nullable: true);

            // 부서 순서 기본값(ADR 0154, R-390): 이름으로 채운다. 맞는 이름이 없으면 999(맨 뒤). 플랫폼 관리자가 고친다.
            migrationBuilder.Sql(@"UPDATE [app].[Tenant] SET [SortOrder] = CASE
    WHEN [Name] LIKE N'%영아부%' THEN 1 WHEN [Name] LIKE N'%유아부%' THEN 2 WHEN [Name] LIKE N'%유치부%' THEN 3
    WHEN [Name] LIKE N'%유년부%' THEN 4 WHEN [Name] LIKE N'%초등부%' THEN 5 WHEN [Name] LIKE N'%중등부%' THEN 6
    WHEN [Name] LIKE N'%고등부%' THEN 7 WHEN [Name] LIKE N'%청년부%' THEN 8 WHEN [Name] LIKE N'%장년부%' THEN 9 ELSE 999 END;");

            migrationBuilder.CreateIndex(
                name: "UX_Message_Cheer",
                schema: "app",
                table: "Message",
                columns: new[] { "SenderUserName", "RecipientUserName", "CheerDay" },
                unique: true,
                filter: "[Kind] = 'cheer'");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "UX_Message_Cheer",
                schema: "app",
                table: "Message");

            migrationBuilder.DropColumn(
                name: "SortOrder",
                schema: "app",
                table: "Tenant");

            migrationBuilder.DropColumn(
                name: "CheerDay",
                schema: "app",
                table: "Message");

            migrationBuilder.DropColumn(
                name: "Topic",
                schema: "app",
                table: "Message");

            migrationBuilder.DropColumn(
                name: "CountFrom",
                schema: "dbo",
                table: "DM2_FamilyTeam");

            migrationBuilder.DropColumn(
                name: "HeroUserName",
                schema: "dbo",
                table: "DM2_FamilyTeam");

            migrationBuilder.DropColumn(
                name: "MovedToTenantId",
                schema: "dbo",
                table: "DM2_FamilyTeam");

            migrationBuilder.DropColumn(
                name: "MovedUtc",
                schema: "dbo",
                table: "DM2_FamilyTeam");
        }
    }
}
