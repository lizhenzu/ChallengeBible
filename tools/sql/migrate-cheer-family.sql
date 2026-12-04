BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204033312_CheerAndCrossFamily'
)
BEGIN
    ALTER TABLE [app].[Tenant] ADD [SortOrder] int NOT NULL DEFAULT 999;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204033312_CheerAndCrossFamily'
)
BEGIN
    ALTER TABLE [app].[Message] ADD [CheerDay] date NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204033312_CheerAndCrossFamily'
)
BEGIN
    ALTER TABLE [app].[Message] ADD [Topic] varchar(16) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204033312_CheerAndCrossFamily'
)
BEGIN
    ALTER TABLE [dbo].[DM2_FamilyTeam] ADD [CountFrom] date NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204033312_CheerAndCrossFamily'
)
BEGIN
    ALTER TABLE [dbo].[DM2_FamilyTeam] ADD [HeroUserName] nvarchar(100) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204033312_CheerAndCrossFamily'
)
BEGIN
    ALTER TABLE [dbo].[DM2_FamilyTeam] ADD [MovedToTenantId] int NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204033312_CheerAndCrossFamily'
)
BEGIN
    ALTER TABLE [dbo].[DM2_FamilyTeam] ADD [MovedUtc] datetime NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204033312_CheerAndCrossFamily'
)
BEGIN
    EXEC(N'UPDATE [app].[Tenant] SET [SortOrder] = CASE
        WHEN [Name] LIKE N''%영아부%'' THEN 1 WHEN [Name] LIKE N''%유아부%'' THEN 2 WHEN [Name] LIKE N''%유치부%'' THEN 3
        WHEN [Name] LIKE N''%유년부%'' THEN 4 WHEN [Name] LIKE N''%초등부%'' THEN 5 WHEN [Name] LIKE N''%중등부%'' THEN 6
        WHEN [Name] LIKE N''%고등부%'' THEN 7 WHEN [Name] LIKE N''%청년부%'' THEN 8 WHEN [Name] LIKE N''%장년부%'' THEN 9 ELSE 999 END');   -- 같은 묶음에서 새 칸을 쓰려면 EXEC 로
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204033312_CheerAndCrossFamily'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [UX_Message_Cheer] ON [app].[Message] ([SenderUserName], [RecipientUserName], [CheerDay]) WHERE [Kind] = ''cheer''');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261204033312_CheerAndCrossFamily'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261204033312_CheerAndCrossFamily', N'9.0.10');
END;

COMMIT;
GO

