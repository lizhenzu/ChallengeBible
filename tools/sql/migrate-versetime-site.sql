-- migrate-versetime-site.sql : 절별 시간표 표 app.VerseTime (ADR 0191, 2026-12-31)
-- 사이트 SQL 화면용: [저장]을 고르고 확인 글자 SAVE. 여러 번 실행해도 한 번만 만든다. 있는 자료는 바꾸지 않는다.
-- 게시(배포)하기 **전에** 먼저 실행한다(표가 없으면 영상 구간 편집 화면이 오류).
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261231161942_VerseTime'
)
BEGIN
    CREATE TABLE [app].[VerseTime] (
        [BookId] tinyint NOT NULL,
        [Chapter] smallint NOT NULL,
        [YoutubeVideoId] varchar(20) NOT NULL,
        [Verse] smallint NOT NULL,
        [StartSec] int NOT NULL,
        [PrevEndSec] int NULL,
        [UpdatedUtc] datetime2 NOT NULL,
        CONSTRAINT [PK_VerseTime] PRIMARY KEY ([BookId], [Chapter], [YoutubeVideoId], [Verse])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261231161942_VerseTime'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261231161942_VerseTime', N'9.0.10');
END;
