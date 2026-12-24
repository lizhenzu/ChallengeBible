/*
  플랫폼 「SQL 실행」 화면에서 한 번 실행 (ADR 0167, 2026-12-24). 저장 여부는 화면에서 고른다.
  현재 기도문의 두 번째 판(「제가 …」)을 지운다. 백업하지 않는다(사용자 결정).
  대상: 문단이 정확히 2개이고 첫째에만 {이름} 이 있는 현재 행(공용 · 부서).
*/
SET NOCOUNT ON;

IF OBJECT_ID(N'app.PrayerOwnCleared20261224') IS NOT NULL
    THROW 50000, N'이미 실행했습니다. 아무것도 바꾸지 않았습니다.', 1;

CREATE TABLE app.PrayerOwnCleared20261224 (Cleared int NOT NULL);

UPDATE app.DailyPrayer
SET Paragraphs = N'["' + STRING_ESCAPE(JSON_VALUE(Paragraphs, '$[0]'), 'json') + N'"]'
WHERE IsCurrent = 1
  AND (SELECT COUNT(*) FROM OPENJSON(Paragraphs)) = 2
  AND JSON_VALUE(Paragraphs, '$[0]') LIKE N'%{이름}%'
  AND JSON_VALUE(Paragraphs, '$[1]') NOT LIKE N'%{이름}%';

SELECT @@ROWCOUNT AS [지운 기도 수];

SELECT Id, TenantId, DayNo, ExposeDate, TraitName, Paragraphs
FROM app.DailyPrayer
WHERE IsCurrent = 1 AND (SELECT COUNT(*) FROM OPENJSON(Paragraphs)) > 1
ORDER BY TenantId, DayNo, ExposeDate;
