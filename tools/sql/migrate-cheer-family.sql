-- migrate-cheer-family.sql : 응원 쪽지 · 부서 순서 · 부서를 넘는 가족팀(ADR 0154)
-- 플랫폼 「SQL 실행」 화면용: COMMIT · BEGIN TRAN · GO 없음(화면이 묶어서 저장/되돌림). 여러 번 실행해도 안전.
IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'20261204033312_CheerAndCrossFamily')
    ALTER TABLE [app].[Tenant] ADD [SortOrder] int NOT NULL DEFAULT 999;
IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'20261204033312_CheerAndCrossFamily')
    ALTER TABLE [app].[Message] ADD [CheerDay] date NULL;
IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'20261204033312_CheerAndCrossFamily')
    ALTER TABLE [app].[Message] ADD [Topic] varchar(16) NULL;
IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'20261204033312_CheerAndCrossFamily')
    ALTER TABLE [dbo].[DM2_FamilyTeam] ADD [CountFrom] date NULL;
IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'20261204033312_CheerAndCrossFamily')
    ALTER TABLE [dbo].[DM2_FamilyTeam] ADD [HeroUserName] nvarchar(100) NULL;
IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'20261204033312_CheerAndCrossFamily')
    ALTER TABLE [dbo].[DM2_FamilyTeam] ADD [MovedToTenantId] int NULL;
IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'20261204033312_CheerAndCrossFamily')
    ALTER TABLE [dbo].[DM2_FamilyTeam] ADD [MovedUtc] datetime NULL;
-- 같은 묶음에서 새 칸을 쓰려면 EXEC 로
IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'20261204033312_CheerAndCrossFamily')
    EXEC(N'UPDATE [app].[Tenant] SET [SortOrder] = CASE
        WHEN [Name] LIKE N''%영아부%'' THEN 1 WHEN [Name] LIKE N''%유아부%'' THEN 2 WHEN [Name] LIKE N''%유치부%'' THEN 3
        WHEN [Name] LIKE N''%유년부%'' THEN 4 WHEN [Name] LIKE N''%초등부%'' THEN 5 WHEN [Name] LIKE N''%중등부%'' THEN 6
        WHEN [Name] LIKE N''%고등부%'' THEN 7 WHEN [Name] LIKE N''%청년부%'' THEN 8 WHEN [Name] LIKE N''%장년부%'' THEN 9 ELSE 999 END');
IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'20261204033312_CheerAndCrossFamily')
    EXEC(N'CREATE UNIQUE INDEX [UX_Message_Cheer] ON [app].[Message] ([SenderUserName], [RecipientUserName], [CheerDay]) WHERE [Kind] = ''cheer''');
IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'20261204033312_CheerAndCrossFamily')
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261204033312_CheerAndCrossFamily', N'9.0.10');
SELECT [Name], [SortOrder] FROM [app].[Tenant] ORDER BY [SortOrder];
