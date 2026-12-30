/*
  함께 드리는 기도 옮기기 2단계: 새 DB(ChallengeBible)에서 실행. 게시 뒤 운영 점검에서 마이그레이션(CommonPrayer)을 먼저 적용한다.
  1단계(commonprayer-1-export-old.sql)의 결과를 아래 표시된 자리에 붙여 넣고 전체를 실행한다.
  - 붙여 넣은 갈래의 기존 글은 지우고 다시 넣는다(여러 번 실행해도 같은 결과). 붙여 넣은 줄이 없으면 아무것도 바뀌지 않는다.
  - 한 트랜잭션: 중간에 오류가 나면 모두 되돌린다.
*/
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF OBJECT_ID('tempdb..#P') IS NOT NULL DROP TABLE #P;
CREATE TABLE #P (Kind varchar(10) COLLATE DATABASE_DEFAULT, Seq int, Title nvarchar(max), VerseRef nvarchar(max), VerseText nvarchar(max), Body nvarchar(max));

-- ▼▼▼ 1단계 결과(INSERT #P ...)를 여기에 붙여 넣기 ▼▼▼


-- ▲▲▲ 여기까지 ▲▲▲

BEGIN TRAN;
DELETE FROM app.CommonPrayer WHERE Kind IN (SELECT Kind FROM #P WHERE LTRIM(RTRIM(Body)) <> N'');
INSERT app.CommonPrayer (Kind, Seq, Title, VerseRef, VerseText, Body)
SELECT Kind, Seq,
       CASE WHEN LTRIM(RTRIM(Title)) <> N'' THEN LEFT(REPLACE(Title, N'~n~', N' '), 200)
            WHEN Kind = 'wife' THEN N'아내를 위한 기도' WHEN Kind = 'husband' THEN N'남편을 위한 기도' ELSE N'함께 드리는 기도' END,
       NULLIF(LEFT(LTRIM(RTRIM(REPLACE(VerseRef, N'~n~', N' '))), 200), N''),
       NULLIF(REPLACE(VerseText, N'~n~', NCHAR(10)), N''),
       REPLACE(Body, N'~n~', NCHAR(10))
FROM #P
WHERE LTRIM(RTRIM(Body)) <> N'';
COMMIT;

SELECT Kind, COUNT(*) AS 편수 FROM app.CommonPrayer GROUP BY Kind ORDER BY Kind;
DROP TABLE #P;
