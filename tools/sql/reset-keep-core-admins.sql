-- reset-keep-core-admins.sql : 플랫폼 관리자(SuperAdmin)와 부서마다 있는 어드민 계정(소속 역할 T1030 · 아이디 …-admin)만 남기고
--                              나머지 모든 계정(관리자 권한을 받은 선생님 계정 포함)과 그 기록을 지운다 (2026-12-17 사용자 「모든 것을 초기화」).
-- 순서: DB 백업 → 플랫폼 › 완전 초기화(모두 체크, 「직접 가입한 회원」 포함) → 이 SQL. 이 SQL 은 남길 계정이 아닌 모든 계정을 지운다(완전 초기화 뒤에는 Admin 역할 선생님 계정만 남아 있음).
-- 지우는 것: 남길 계정이 아닌 모든 계정 + 그 계정의 명부 줄 · 반 배정 · 출석 · 선물 · 미션 · 퀴즈 · 통독 · 필사 · 365축복기도 · 쪽지 · 응원
--            · 가족팀(남는 사람이 없는 팀) · 신청 · 설정 · 시나리오 줄.
-- 절대 안 지움(R-315): Identity 역할 SuperAdmin 계정, 소속 역할 T1030(어드민) 계정, 아이디가 -admin 으로 끝나는 계정, 부서 · 반 · 콘텐츠 · 상품.
-- 두 사이트(기존 · 새)가 같은 DB 를 쓰므로 한 번만 실행하면 두 곳 모두에서 사라진다.
-- 실행: SSMS 에서 통째로 실행. 처음에는 @Commit = 0 (미리보기, 마지막에 되돌림) → 목록 · 숫자를 확인한 뒤 @Commit = 1 로 다시 실행.
SET NOCOUNT ON;
SET XACT_ABORT ON;
DECLARE @Commit bit = 0;   -- 0 = 미리보기(되돌림), 1 = 지움
DROP TABLE IF EXISTS #Del, #DelPerson, #DelTeam, #DelGift, #DelMsg;   -- 같은 창에서 다시 실행해도 되게

EXEC sp_set_session_context N'PlatformScope', 1;   -- 부서를 넘나드는 정리(이 연결에서만)
BEGIN TRY
BEGIN TRANSACTION;

-- 0) 지울 계정
CREATE TABLE #Del (UserId nvarchar(450) COLLATE DATABASE_DEFAULT PRIMARY KEY, UserName nvarchar(256) COLLATE DATABASE_DEFAULT);
INSERT #Del
SELECT u.Id, u.UserName FROM [Identity].[User] u
WHERE u.UserName IS NOT NULL AND u.UserName NOT LIKE N'%-admin'   -- 아이디가 없는 줄은 건드리지 않는다(NOT IN 에 NULL 이 섞이지 않게)
  AND NOT EXISTS (SELECT 1 FROM [Identity].[UserRoles] ur JOIN [Identity].[Role] r ON r.Id = ur.RoleId
                  WHERE ur.UserId = u.Id AND r.NormalizedName = N'SUPERADMIN')
  AND NOT EXISTS (SELECT 1 FROM dbo.DeptRoleUserAssoc a WHERE a.UserId = u.Id AND a.RoleCode = N'T1030');

CREATE TABLE #DelPerson (TenantId int, PersonId int, PRIMARY KEY (TenantId, PersonId));
INSERT #DelPerson SELECT p.TenantId, p.Id FROM app.Person p WHERE p.UserId IN (SELECT UserId FROM #Del);

-- 남는 사람이 한 명도 없는 가족팀 · 친구팀(구성원이 모두 지울 계정)
CREATE TABLE #DelTeam (TenantId int, FamilyTeamId int, AwardKey nvarchar(200) COLLATE DATABASE_DEFAULT NULL, PRIMARY KEY (TenantId, FamilyTeamId));
INSERT #DelTeam
SELECT t.TenantId, t.FamilyTeamId, t.AwardKey FROM dbo.DM2_FamilyTeam t
WHERE (EXISTS (SELECT 1 FROM dbo.DM2_FamilyMember m WHERE m.TenantId = t.TenantId AND m.FamilyTeamId = t.FamilyTeamId AND m.UserName IN (SELECT UserName FROM #Del))
       OR t.CreatorUserName IN (SELECT UserName FROM #Del))   -- 지울 계정이 만들고 모두 나간 빈 팀도
  AND NOT EXISTS (SELECT 1 FROM dbo.DM2_FamilyMember m WHERE m.TenantId = t.TenantId AND m.FamilyTeamId = t.FamilyTeamId AND m.UserName NOT IN (SELECT UserName FROM #Del));

CREATE TABLE #DelGift (TenantId int, GiftId int, PRIMARY KEY (TenantId, GiftId));
INSERT #DelGift
SELECT g.TenantId, g.Id FROM app.Gift g
WHERE g.UserName IN (SELECT UserName FROM #Del)
   OR EXISTS (SELECT 1 FROM #DelPerson x WHERE x.TenantId = g.TenantId AND x.PersonId = g.PersonId)
   OR (g.UserName IS NULL AND g.PersonId IS NULL AND EXISTS (SELECT 1 FROM #DelTeam d WHERE d.TenantId = g.TenantId AND d.FamilyTeamId = g.FamilyTeamId));

CREATE TABLE #DelMsg (MessageId int PRIMARY KEY);
INSERT #DelMsg SELECT m.Id FROM app.Message m
WHERE m.SenderUserName IN (SELECT UserName FROM #Del) OR m.RecipientUserName IN (SELECT UserName FROM #Del);

-- 1) 목록(@Commit = 1 전에 꼭 확인)
SELECT N'지울 계정' AS [구분], t.Slug AS [부서], d.UserName AS [아이디], u.LastName + u.FirstName AS [이름], u.Email AS [이메일]
FROM #Del d JOIN [Identity].[User] u ON u.Id = d.UserId
LEFT JOIN dbo.DeptRoleUserAssoc a ON a.UserId = d.UserId
LEFT JOIN app.Tenant t ON t.Id = a.TenantId
ORDER BY t.Slug, d.UserName;

SELECT N'남기는 계정' AS [구분], u.UserName AS [아이디], u.Email AS [이메일]
FROM [Identity].[User] u
WHERE u.Id NOT IN (SELECT UserId FROM #Del)
ORDER BY u.UserName;

-- 2) 계정에 달린 기록
-- 쪽지 · 응원: 지울 계정이 보냈거나 받은 것 + 남는 쪽지가 그 쪽지를 답장으로 가리키면 연결만 끊는다
UPDATE m SET ReplyToId = NULL FROM app.Message m WHERE m.ReplyToId IN (SELECT MessageId FROM #DelMsg) AND m.Id NOT IN (SELECT MessageId FROM #DelMsg);
DELETE FROM app.MessageReceipt WHERE MessageId IN (SELECT MessageId FROM #DelMsg) OR UserName IN (SELECT UserName FROM #Del);
DELETE FROM app.MessageTarget WHERE MessageId IN (SELECT MessageId FROM #DelMsg);
DELETE FROM app.Message WHERE Id IN (SELECT MessageId FROM #DelMsg);

-- 선물
DELETE l FROM app.GiftLog l JOIN #DelGift x ON x.TenantId = l.TenantId AND x.GiftId = l.GiftId;
DELETE u FROM app.GiftPointUse u
WHERE u.UserName IN (SELECT UserName FROM #Del) OR EXISTS (SELECT 1 FROM #DelGift x WHERE x.TenantId = u.TenantId AND x.GiftId = u.GiftId);
DELETE g FROM app.Gift g JOIN #DelGift x ON x.TenantId = g.TenantId AND x.GiftId = g.Id;

-- 가족팀 · 친구팀(남는 사람이 없는 팀은 팀째로, 남는 팀은 지울 계정 줄만)
DELETE r FROM dbo.DM2_FamilyRequest r
WHERE r.FromUserName IN (SELECT UserName FROM #Del) OR r.TargetUserName IN (SELECT UserName FROM #Del)
   OR EXISTS (SELECT 1 FROM #DelTeam d WHERE d.TenantId = r.TenantId AND d.FamilyTeamId = r.FamilyTeamId);
DELETE n FROM dbo.DM2_FamilyNotice n
WHERE n.UserName IN (SELECT UserName FROM #Del) OR EXISTS (SELECT 1 FROM #DelTeam d WHERE d.TenantId = n.TenantId AND d.FamilyTeamId = n.FamilyTeamId);
DELETE h FROM dbo.DM2_FamilyMilestoneHidden h JOIN #DelTeam d ON d.TenantId = h.TenantId AND d.FamilyTeamId = h.FamilyTeamId;
DELETE m FROM dbo.DM2_FamilyMember m
WHERE m.UserName IN (SELECT UserName FROM #Del) OR EXISTS (SELECT 1 FROM #DelTeam d WHERE d.TenantId = m.TenantId AND d.FamilyTeamId = m.FamilyTeamId);
DELETE a FROM dbo.DM2_TeamAward a JOIN #DelTeam d ON d.TenantId = a.TenantId AND d.AwardKey = a.AwardKey;
DELETE a FROM app.TeamAwardArchive a JOIN #DelTeam d ON d.TenantId = a.TenantId AND d.AwardKey = a.AwardKey;
DELETE t FROM dbo.DM2_FamilyTeam t JOIN #DelTeam d ON d.TenantId = t.TenantId AND d.FamilyTeamId = t.FamilyTeamId;

-- 미션 · 퀴즈 · 통독 · 필사 · 365축복기도 · 신청 · 화면 기록
DELETE FROM dbo.DM2_MissionActivity WHERE UserName IN (SELECT UserName FROM #Del);
DELETE FROM dbo.DM2_QuizAttempt WHERE UserName IN (SELECT UserName FROM #Del);
DELETE FROM dbo.DM2_ReadingVerse WHERE UserName IN (SELECT UserName FROM #Del);
DELETE FROM dbo.DM2_ReadingChapterRead WHERE UserName IN (SELECT UserName FROM #Del);
DELETE FROM dbo.DM2_ReadingChapterProgress WHERE UserName IN (SELECT UserName FROM #Del);
DELETE FROM dbo.DM2_ReadingBookmark WHERE UserName IN (SELECT UserName FROM #Del);
DELETE FROM dbo.DM2_ReadingRound WHERE UserName IN (SELECT UserName FROM #Del);
DELETE FROM app.CopyVerse WHERE UserName IN (SELECT UserName FROM #Del);
DELETE FROM app.Prayer365Log WHERE UserName IN (SELECT UserName FROM #Del);
-- 공지사항 · 게시판(ADR 0179): 글 · 댓글은 「탈퇴한 회원」으로 남기고 읽은 기록만 지운다
UPDATE app.BoardPost SET AuthorUserName = NULL WHERE AuthorUserName IN (SELECT UserName FROM #Del);
UPDATE app.BoardPost SET UpdatedByUserName = NULL WHERE UpdatedByUserName IN (SELECT UserName FROM #Del);
UPDATE app.BoardPost SET DeletedByUserName = NULL WHERE DeletedByUserName IN (SELECT UserName FROM #Del);
UPDATE app.BoardComment SET AuthorUserName = NULL WHERE AuthorUserName IN (SELECT UserName FROM #Del);
DELETE FROM app.BoardView WHERE UserName IN (SELECT UserName FROM #Del);
DELETE FROM app.PromotionRequest WHERE UserName IN (SELECT UserName FROM #Del);
DELETE FROM app.LeaveRequest WHERE UserId IN (SELECT UserId FROM #Del) OR UserName IN (SELECT UserName FROM #Del);
DELETE FROM app.TenantIntroSeen WHERE UserName IN (SELECT UserName FROM #Del);
DELETE FROM app.GuardianLink WHERE GuardianUserName IN (SELECT UserName FROM #Del) OR StudentUserName IN (SELECT UserName FROM #Del);
DELETE FROM app.TestScenario WHERE UserName IN (SELECT UserName FROM #Del);

-- 명부 줄 · 반 배정 · 출석(반 자체는 남긴다)
DELETE a FROM app.AttendanceCheck a JOIN #DelPerson x ON x.TenantId = a.TenantId AND x.PersonId = a.PersonId;
DELETE m FROM app.ClassMember m JOIN #DelPerson x ON x.TenantId = m.TenantId AND x.PersonId = m.PersonId;
DELETE s FROM dbo.SignupApplication s
WHERE s.UserId IN (SELECT UserId FROM #Del) OR EXISTS (SELECT 1 FROM #DelPerson x WHERE x.TenantId = s.TenantId AND x.PersonId = s.PersonId);
DELETE p FROM app.Person p JOIN #DelPerson x ON x.TenantId = p.TenantId AND x.PersonId = p.Id;

-- 3) 계정
DELETE FROM app.MemberTag WHERE UserId IN (SELECT UserId FROM #Del);
DELETE FROM dbo.DeptRoleUserAssoc WHERE UserId IN (SELECT UserId FROM #Del);
DELETE FROM app.UserSetting WHERE UserName IN (SELECT UserName FROM #Del);
DELETE FROM [Identity].[UserTokens] WHERE UserId IN (SELECT UserId FROM #Del);
DELETE FROM [Identity].[UserLogins] WHERE UserId IN (SELECT UserId FROM #Del);
DELETE FROM [Identity].[UserClaims] WHERE UserId IN (SELECT UserId FROM #Del);
DELETE FROM [Identity].[UserRoles] WHERE UserId IN (SELECT UserId FROM #Del);
DELETE FROM [Identity].[User] WHERE Id IN (SELECT UserId FROM #Del);

-- 4) 확인 숫자: 남은계정 = 플랫폼 관리자 + 부서 어드민 수, 남은플랫폼관리자는 실행 전과 같아야 함
SELECT (SELECT COUNT(*) FROM #Del) AS [지운계정],
       (SELECT COUNT(*) FROM #DelPerson) AS [지운명부줄],
       (SELECT COUNT(*) FROM #DelTeam) AS [지운팀],
       (SELECT COUNT(*) FROM #DelMsg) AS [지운쪽지],
       (SELECT COUNT(*) FROM [Identity].[User]) AS [남은계정],
       (SELECT COUNT(DISTINCT ur.UserId) FROM [Identity].[UserRoles] ur JOIN [Identity].[Role] r ON r.Id = ur.RoleId
         WHERE r.NormalizedName = N'SUPERADMIN') AS [남은플랫폼관리자];

IF @Commit = 1 BEGIN COMMIT; SELECT N'끝: 지웠어요.' AS [결과]; END
ELSE BEGIN ROLLBACK; SELECT N'끝: 미리보기라 되돌렸어요(@Commit = 1 로 다시 실행하면 지워요).' AS [결과]; END
END TRY
BEGIN CATCH
  IF @@TRANCOUNT > 0 ROLLBACK;
  SELECT N'오류: 아무것도 지우지 않았어요.' AS [결과], ERROR_NUMBER() AS [번호], ERROR_MESSAGE() AS [내용], ERROR_LINE() AS [줄];
END CATCH;
EXEC sp_set_session_context N'PlatformScope', NULL;   -- 범위 되돌림
