/*
  운영계 DB(db_a64b16_challengebible)에서 한 번 실행 (ADR 0167, 2026-12-24).
  현재 기도문의 두 번째 판(「제가 …」)을 비운다. 지우기 전 원래 글은 app.DailyPrayerBackup20261224 에 남는다.
  대상: 문단이 정확히 2개이고 첫째에만 {이름} 이 있는 현재 행(공용 · 부서).
  한 번만 실행한다. 백업 표가 이미 있으면 멈춘다(게시 뒤 새로 쓴 기도를 지우지 않으려고).
  되돌리기: EXEC sp_set_session_context N'PlatformScope', 1;
           UPDATE p SET Paragraphs = b.Paragraphs FROM app.DailyPrayer p JOIN app.DailyPrayerBackup20261224 b ON b.Id = p.Id;
*/
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
EXEC sp_set_session_context N'PlatformScope', 1;

IF OBJECT_ID(N'app.DailyPrayerBackup20261224') IS NOT NULL
    THROW 50000, N'이미 실행했습니다(백업 표가 있음). 아무것도 바꾸지 않았습니다.', 1;

BEGIN TRAN;

CREATE TABLE app.DailyPrayerBackup20261224 (Id int NOT NULL PRIMARY KEY, Paragraphs nvarchar(max) NOT NULL);

SELECT Id, JSON_VALUE(Paragraphs, '$[0]') AS First
INTO #T
FROM app.DailyPrayer
WHERE IsCurrent = 1
  AND (SELECT COUNT(*) FROM OPENJSON(Paragraphs)) = 2
  AND JSON_VALUE(Paragraphs, '$[0]') LIKE N'%{이름}%'
  AND JSON_VALUE(Paragraphs, '$[1]') NOT LIKE N'%{이름}%';

INSERT app.DailyPrayerBackup20261224 (Id, Paragraphs)
SELECT p.Id, p.Paragraphs FROM app.DailyPrayer p JOIN #T t ON t.Id = p.Id;

UPDATE p SET Paragraphs = N'["' + STRING_ESCAPE(t.First, 'json') + N'"]'
FROM app.DailyPrayer p JOIN #T t ON t.Id = p.Id;

DECLARE @n int = @@ROWCOUNT;
COMMIT;

PRINT CONCAT(N'비운 기도: ', @n, N'건');

-- 비운 것 확인: 공용은 31건이면 정상. RemovedText 가 「제가」 기도가 아닌 줄이 있으면 알려 주세요
SELECT CASE WHEN p.TenantId IS NULL THEN N'공용' ELSE N'부서' END AS Kind, p.DayNo, p.ExposeDate, p.TraitName,
       JSON_VALUE(b.Paragraphs, '$[1]') AS RemovedText
FROM app.DailyPrayerBackup20261224 b JOIN app.DailyPrayer p ON p.Id = b.Id
ORDER BY p.TenantId, p.DayNo, p.ExposeDate;

-- 아직 문단이 2개 이상인 현재 기도(있으면 이 목록을 알려 주세요)
SELECT Id, TenantId, DayNo, ExposeDate, TraitName, Paragraphs
FROM app.DailyPrayer
WHERE IsCurrent = 1 AND (SELECT COUNT(*) FROM OPENJSON(Paragraphs)) > 1
ORDER BY TenantId, DayNo, ExposeDate;
DROP TABLE #T;
EXEC sp_set_session_context N'PlatformScope', NULL;
