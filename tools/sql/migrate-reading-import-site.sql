-- migrate-reading-import-site.sql : 통독 회차에 "옮겨 온 완독" 표시 칸 dbo.DM2_ReadingRound.ImportedFrom (ADR 0169, 2026-12-25)
-- 사이트 SQL 화면용: [저장]을 고르고 확인 글자 SAVE. 여러 번 실행해도 한 번만 만든다.
-- 게시(배포)하기 **전에** 먼저 실행한다(칸이 없으면 통독 화면이 오류). 빈 칸 하나만 늘어서 지금 사이트에는 영향이 없다.
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261225234133_ReadingRoundImportedFrom'
)
BEGIN
    ALTER TABLE [dbo].[DM2_ReadingRound] ADD [ImportedFrom] varchar(20) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261225234133_ReadingRoundImportedFrom'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261225234133_ReadingRoundImportedFrom', N'9.0.10');
END;
