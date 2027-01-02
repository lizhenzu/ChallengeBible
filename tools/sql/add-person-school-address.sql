BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270102044921_PersonSchoolAddress'
)
BEGIN
    ALTER TABLE [app].[Person] ADD [Address] nvarchar(80) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270102044921_PersonSchoolAddress'
)
BEGIN
    ALTER TABLE [app].[Person] ADD [DadPhone] varchar(20) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270102044921_PersonSchoolAddress'
)
BEGIN
    ALTER TABLE [app].[Person] ADD [School] nvarchar(30) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270102044921_PersonSchoolAddress'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20270102044921_PersonSchoolAddress', N'9.0.10');
END;

COMMIT;

