-- migrate-quiz-ai-site.sql : AI 퀴즈 출제 표 app.QuizAiDraft · app.QuizAiSetting (ADR 0164, 2026-12-24)
-- 사이트 SQL 화면용: [저장]을 고르고 확인 글자 SAVE. 여러 번 실행해도 한 번만 만든다.
-- 게시 뒤 「운영 점검」의 마이그레이션 적용(APPLY)으로 대신해도 된다. 둘 가운데 하나만 하면 된다.
IF NOT EXISTS (SELECT * FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'20261224013116_QuizAi')
BEGIN
    CREATE TABLE [app].[QuizAiDraft] (
        [Id] int NOT NULL IDENTITY,
        [ExposeDate] date NOT NULL,
        [Status] varchar(10) NOT NULL,
        [BibleRef] nvarchar(100) NOT NULL,
        [Model] nvarchar(50) NULL,
        [ItemsJson] nvarchar(max) NULL,
        [Error] nvarchar(300) NULL,
        [StartedUtc] datetime2(3) NOT NULL,
        [FinishedUtc] datetime2(3) NULL,
        [InputTokens] bigint NOT NULL,
        [OutputTokens] bigint NOT NULL,
        [RequestedByUserName] nvarchar(256) NOT NULL,
        CONSTRAINT [PK_QuizAiDraft] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_QuizAiDraft_Status] CHECK (Status IN ('Running','Done','Failed'))
    );
    CREATE UNIQUE INDEX [UX_QuizAiDraft_Date] ON [app].[QuizAiDraft] ([ExposeDate]);
    CREATE TABLE [app].[QuizAiSetting] (
        [Id] int NOT NULL IDENTITY,
        [ApiKeyProtected] nvarchar(2000) NOT NULL,
        [Model] nvarchar(50) NOT NULL,
        [PromptText] nvarchar(max) NULL,
        [UpdatedUtc] datetime2(3) NOT NULL,
        [UpdatedByUserName] nvarchar(256) NULL,
        CONSTRAINT [PK_QuizAiSetting] PRIMARY KEY ([Id])
    );
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion]) VALUES (N'20261224013116_QuizAi', N'9.0.10');
END;
