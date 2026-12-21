-- messages-delete-all.sql : 쪽지 · 응원 · 알림 · 개선 쪽지를 모두 지운다 (2026-12-17 사용자 「아무도 시스템을 사용하지 않아서 모두 삭제」).
-- 지우는 것: app.Message 전부(직접 쪽지 · 응원 · 시스템 알림 · 개선 쪽지) + app.MessageReceipt(읽음 · 삭제 표시) + app.MessageTarget(단체쪽지 대상 부서).
-- 안 지우는 것: 계정 · 부서 · 명부 · 기록 · 설정 · 감사 로그. 관리자 계정은 그대로(이 SQL 은 계정을 건드리지 않는다).
-- 두 사이트가 같은 DB 라서 한 번 실행하면 두 곳 모두에서 비워진다. 지운 쪽지는 되살릴 수 없다.
-- 실행: SSMS 에서 통째로 실행. 처음에는 @Commit = 0 (미리보기, 마지막에 되돌림) → 숫자를 확인한 뒤 @Commit = 1 로 다시 실행.
SET NOCOUNT ON;
SET XACT_ABORT ON;
DECLARE @Commit bit = 0;   -- 0 = 미리보기(되돌림), 1 = 지움

EXEC sp_set_session_context N'PlatformScope', 1;   -- 부서를 넘나드는 정리(이 연결에서만, 끝에서 되돌림)
BEGIN TRY
BEGIN TRANSACTION;

-- 1) 지우기 전 숫자
SELECT (SELECT COUNT(*) FROM app.Message) AS [쪽지전체],
       (SELECT COUNT(*) FROM app.Message WHERE Kind IN (N'system', N'feedback')) AS [알림],
       (SELECT COUNT(*) FROM app.MessageReceipt) AS [읽음표시],
       (SELECT COUNT(*) FROM app.MessageTarget) AS [단체대상];

-- 2) 지우기(자기 자신을 가리키는 답장 연결부터 끊고, 딸린 표 → 쪽지 순서)
UPDATE app.Message SET ReplyToId = NULL WHERE ReplyToId IS NOT NULL;
DELETE FROM app.MessageReceipt;
DELETE FROM app.MessageTarget;
DELETE FROM app.Message;

-- 3) 확인 숫자: 모두 0 이어야 함
SELECT (SELECT COUNT(*) FROM app.Message) AS [남은쪽지],
       (SELECT COUNT(*) FROM app.MessageReceipt) AS [남은읽음표시],
       (SELECT COUNT(*) FROM app.MessageTarget) AS [남은단체대상],
       (SELECT COUNT(*) FROM [Identity].[User]) AS [계정수_그대로여야함];

IF @Commit = 1 BEGIN COMMIT; SELECT N'끝: 지웠어요.' AS [결과]; END
ELSE BEGIN ROLLBACK; SELECT N'끝: 미리보기라 되돌렸어요(@Commit = 1 로 다시 실행하면 지워요).' AS [결과]; END
END TRY
BEGIN CATCH
  IF @@TRANCOUNT > 0 ROLLBACK;
  SELECT N'오류: 아무것도 지우지 않았어요.' AS [결과], ERROR_NUMBER() AS [번호], ERROR_MESSAGE() AS [내용], ERROR_LINE() AS [줄];
END CATCH;
EXEC sp_set_session_context N'PlatformScope', NULL;   -- 범위 되돌림
