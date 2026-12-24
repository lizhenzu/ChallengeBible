/*
  운영계 DB(db_a64b16_challengebible)에서 한 번 실행 (ADR 0167, 2026-12-24).
  현재 기도문의 두 번째 판(「제가 …」)을 지운다. 사용자 결정으로 백업하지 않는다 — 실행하면 되돌릴 수 없다.
  대상: 문단이 정확히 2개이고 첫째에만 {이름} 이 있는 현재 행(공용 · 부서).
  한 번만 실행한다. 표시 표(app.PrayerOwnCleared20261224)가 있으면 멈춘다(게시 뒤 새로 쓴 기도를 지우지 않으려고).
*/
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
EXEC sp_set_session_context N'PlatformScope', 1;

IF OBJECT_ID(N'app.PrayerOwnCleared20261224') IS NOT NULL
    THROW 50000, N'이미 실행했습니다. 아무것도 바꾸지 않았습니다.', 1;

BEGIN TRAN;

CREATE TABLE app.PrayerOwnCleared20261224 (Cleared int NOT NULL);   -- 다시 실행을 막는 표시(기도 글은 담지 않음)

UPDATE app.DailyPrayer
SET Paragraphs = N'["' + STRING_ESCAPE(JSON_VALUE(Paragraphs, '$[0]'), 'json') + N'"]'
WHERE IsCurrent = 1
  AND (SELECT COUNT(*) FROM OPENJSON(Paragraphs)) = 2
  AND JSON_VALUE(Paragraphs, '$[0]') LIKE N'%{이름}%'
  AND JSON_VALUE(Paragraphs, '$[1]') NOT LIKE N'%{이름}%';

DECLARE @n int = @@ROWCOUNT;
COMMIT;

PRINT CONCAT(N'지운 기도: ', @n, N'건');

-- 아직 문단이 2개 이상인 현재 기도(있으면 이 목록을 알려 주세요)
SELECT Id, TenantId, DayNo, ExposeDate, TraitName, Paragraphs
FROM app.DailyPrayer
WHERE IsCurrent = 1 AND (SELECT COUNT(*) FROM OPENJSON(Paragraphs)) > 1
ORDER BY TenantId, DayNo, ExposeDate;

EXEC sp_set_session_context N'PlatformScope', NULL;
