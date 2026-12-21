-- demo-accounts-delete.sql : 영상 촬영용 데모 계정(이메일 @demo.invalid, 아이디 demo_…)과 데모 부서(demo-school)를 지운다 (2026-12-17 사용자 「데모 계정도 지워」).
-- 지금 구조(app.Tenant · app.UserSetting 등)에 맞춘 판. 예전 TestTools/demo-remove.sql 은 표 이름이 옛 것(dbo.Tenant)이라 쓰지 않는다.
-- 지우는 것: 아이디가 demo_ 로 시작하고 이메일이 @demo.invalid 인 계정(데모 관리자 demo_admin 포함 — 사용자가 분명히 지우라고 함)
--            + demo-school 부서와 그 부서의 모든 기록 + 데모 계정이 부서 밖 표에 남긴 기록(통독 · 필사 · 쪽지 · 설정).
-- 절대 안 지움: 다른 모든 부서 · 플랫폼 관리자(SuperAdmin) · 다른 부서 관리자 · 진짜 회원.
-- 두 사이트가 같은 DB 라서 한 번 실행하면 두 곳 모두에서 사라진다.
-- 서버 설정 DemoLogin:Enabled 가 true 면 데모 링크를 열 때 다시 만들어진다 — 완전히 없애려면 false 로.
-- 실행: SSMS 에서 통째로 실행. 처음에는 @Commit = 0 (미리보기, 마지막에 되돌림) → 확인 뒤 @Commit = 1 로 다시 실행.
SET NOCOUNT ON;
SET XACT_ABORT OFF;   -- 아래 반복 지우기는 참조 오류(547)를 건너뛰고 다음 바퀴에 다시 하므로 거래를 살려 둬야 한다
DECLARE @Commit bit = 0;   -- 0 = 미리보기(되돌림), 1 = 지움
DROP TABLE IF EXISTS #Del, #DelMsg;

EXEC sp_set_session_context N'PlatformScope', 1;   -- 부서를 넘나드는 정리(이 연결에서만, 끝에서 되돌림)
BEGIN TRY
BEGIN TRANSACTION;

DECLARE @T int = (SELECT Id FROM app.Tenant WHERE Slug = N'demo-school');

-- 0) 지울 계정: 데모 계정만. SuperAdmin 은 어떤 경우에도 뺀다
CREATE TABLE #Del (UserId nvarchar(450) COLLATE DATABASE_DEFAULT PRIMARY KEY, UserName nvarchar(256) COLLATE DATABASE_DEFAULT);
INSERT #Del
SELECT u.Id, u.UserName FROM [Identity].[User] u
WHERE u.Email LIKE N'%@demo.invalid'
  AND u.UserName LIKE N'demo[_]%'
  AND NOT EXISTS (SELECT 1 FROM [Identity].[UserRoles] ur JOIN [Identity].[Role] r ON r.Id = ur.RoleId
                  WHERE ur.UserId = u.Id AND r.NormalizedName = N'SUPERADMIN');

-- 다른 부서에도 소속이 있는 데모 계정이면 멈춘다(데모 계정은 데모 부서에만 있어야 정상)
IF EXISTS (SELECT 1 FROM dbo.DeptRoleUserAssoc a WHERE a.UserId IN (SELECT UserId FROM #Del) AND (@T IS NULL OR a.TenantId <> @T))
    THROW 50001, N'데모 계정이 다른 부서에도 소속돼 있어요. 지우지 않고 멈췄어요.', 1;

-- 1) 목록(@Commit = 1 전에 꼭 확인)
SELECT N'지울 데모 부서' AS [구분], CAST(@T AS nvarchar(20)) AS [번호], (SELECT Name FROM app.Tenant WHERE Id = @T) AS [이름];
SELECT N'지울 데모 계정' AS [구분], d.UserName AS [아이디], u.Email AS [이메일]
FROM #Del d JOIN [Identity].[User] u ON u.Id = d.UserId ORDER BY d.UserName;

-- 2) 데모 계정이 주고받은 쪽지(부서 표가 아니라 따로)
CREATE TABLE #DelMsg (MessageId int PRIMARY KEY);
INSERT #DelMsg SELECT m.Id FROM app.Message m
WHERE m.SenderUserName IN (SELECT UserName FROM #Del) OR m.RecipientUserName IN (SELECT UserName FROM #Del)
   OR (@T IS NOT NULL AND m.SenderTenantId = @T);
UPDATE m SET ReplyToId = NULL FROM app.Message m WHERE m.ReplyToId IN (SELECT MessageId FROM #DelMsg) AND m.Id NOT IN (SELECT MessageId FROM #DelMsg);
DELETE FROM app.MessageReceipt WHERE MessageId IN (SELECT MessageId FROM #DelMsg) OR UserName IN (SELECT UserName FROM #Del);
DELETE FROM app.MessageTarget WHERE MessageId IN (SELECT MessageId FROM #DelMsg);
DELETE FROM app.Message WHERE Id IN (SELECT MessageId FROM #DelMsg);

-- 3) 데모 부서를 가리키는 다른 줄은 연결만 끊는다(모두 비워도 되는 칸)
IF @T IS NOT NULL
BEGIN
    UPDATE app.UserSetting SET LastTenantId = NULL WHERE LastTenantId = @T;
    UPDATE dbo.DM2_FamilyTeam SET MovedToTenantId = NULL WHERE MovedToTenantId = @T;
    UPDATE app.GiftItem SET SharedByTenantId = NULL WHERE SharedByTenantId = @T AND TenantId <> @T;
    DELETE FROM app.PromotionRequest WHERE SourceTenantId = @T OR TargetTenantId = @T;
END

-- 4) TenantId 열이 있는 모든 표에서 데모 부서 줄을 지운다. 참조 순서를 몰라도 되게, 더 지울 것이 없을 때까지 반복(참조 오류 547 은 다음 바퀴에)
IF @T IS NOT NULL
BEGIN
    DECLARE @pass int = 0, @left int = 1, @sql nvarchar(max), @tbl nvarchar(300), @l int;
    WHILE @pass < 15 AND @left > 0
    BEGIN
        SET @pass += 1; SET @left = 0;
        DECLARE c CURSOR LOCAL FAST_FORWARD FOR
            SELECT QUOTENAME(s.name) + N'.' + QUOTENAME(t.name)
            FROM sys.tables t JOIN sys.schemas s ON s.schema_id = t.schema_id
            JOIN sys.columns col ON col.object_id = t.object_id AND col.name = N'TenantId'
            WHERE NOT (s.name = N'app' AND t.name = N'Tenant');
        OPEN c; FETCH NEXT FROM c INTO @tbl;
        WHILE @@FETCH_STATUS = 0
        BEGIN
            SET @l = 0;
            SET @sql = N'BEGIN TRY DELETE FROM ' + @tbl + N' WHERE TenantId = @T; END TRY BEGIN CATCH IF ERROR_NUMBER() = 547 SET @l = 1; ELSE THROW; END CATCH';
            EXEC sp_executesql @sql, N'@T int, @l int OUTPUT', @T = @T, @l = @l OUTPUT;
            IF @l = 1 SET @left = 1;
            FETCH NEXT FROM c INTO @tbl;
        END
        CLOSE c; DEALLOCATE c;
    END
    IF @left > 0 THROW 50002, N'참조 때문에 다 지우지 못한 표가 있어요. 아무것도 지우지 않고 멈췄어요.', 1;
END

-- 5) 데모 계정이 부서 밖 표(부서 열 없음)에 남긴 기록과 계정
DELETE FROM dbo.DM2_ReadingVerse WHERE UserName IN (SELECT UserName FROM #Del);
DELETE FROM dbo.DM2_ReadingChapterRead WHERE UserName IN (SELECT UserName FROM #Del);
DELETE FROM dbo.DM2_ReadingChapterProgress WHERE UserName IN (SELECT UserName FROM #Del);
DELETE FROM dbo.DM2_ReadingBookmark WHERE UserName IN (SELECT UserName FROM #Del);
DELETE FROM dbo.DM2_ReadingRound WHERE UserName IN (SELECT UserName FROM #Del);
DELETE FROM app.CopyVerse WHERE UserName IN (SELECT UserName FROM #Del);
DELETE FROM app.PromotionRequest WHERE UserName IN (SELECT UserName FROM #Del);
DELETE FROM app.UserSetting WHERE UserName IN (SELECT UserName FROM #Del);
DELETE FROM app.MemberTag WHERE UserId IN (SELECT UserId FROM #Del);
DELETE FROM dbo.DeptRoleUserAssoc WHERE UserId IN (SELECT UserId FROM #Del);
DELETE FROM [Identity].[UserTokens] WHERE UserId IN (SELECT UserId FROM #Del);
DELETE FROM [Identity].[UserLogins] WHERE UserId IN (SELECT UserId FROM #Del);
DELETE FROM [Identity].[UserClaims] WHERE UserId IN (SELECT UserId FROM #Del);
DELETE FROM [Identity].[UserRoles] WHERE UserId IN (SELECT UserId FROM #Del);
DELETE FROM [Identity].[User] WHERE Id IN (SELECT UserId FROM #Del);

-- 6) 부서
IF @T IS NOT NULL DELETE FROM app.Tenant WHERE Id = @T;

-- 7) 확인 숫자: 남은 데모 계정 · 데모 부서는 0, 관리자 수는 실행 전과 같아야 함(데모 관리자가 Admin 역할이면 그만큼 줄어듦)
SELECT (SELECT COUNT(*) FROM #Del) AS [지운계정],
       (SELECT COUNT(*) FROM #DelMsg) AS [지운쪽지],
       (SELECT COUNT(*) FROM [Identity].[User] WHERE Email LIKE N'%@demo.invalid') AS [남은데모계정],
       (SELECT COUNT(*) FROM app.Tenant WHERE Slug = N'demo-school') AS [남은데모부서],
       (SELECT COUNT(DISTINCT ur.UserId) FROM [Identity].[UserRoles] ur JOIN [Identity].[Role] r ON r.Id = ur.RoleId
         WHERE r.NormalizedName IN (N'ADMIN', N'SUPERADMIN')) AS [관리자계정];

IF @Commit = 1 BEGIN COMMIT; SELECT N'끝: 지웠어요.' AS [결과]; END
ELSE BEGIN ROLLBACK; SELECT N'끝: 미리보기라 되돌렸어요(@Commit = 1 로 다시 실행하면 지워요).' AS [결과]; END
END TRY
BEGIN CATCH
  IF @@TRANCOUNT > 0 ROLLBACK;
  SELECT N'오류: 아무것도 지우지 않았어요.' AS [결과], ERROR_NUMBER() AS [번호], ERROR_MESSAGE() AS [내용], ERROR_LINE() AS [줄];
END CATCH;
EXEC sp_set_session_context N'PlatformScope', NULL;   -- 범위 되돌림
