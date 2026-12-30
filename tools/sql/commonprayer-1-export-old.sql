/*
  함께 드리는 기도 옮기기 1단계: 유년부 DB 에서 실행. 읽기만 한다(아무것도 바꾸지 않음).
  결과(INSERT #P ...) 를 모두 고른 뒤 Ctrl+C → 2단계 파일의 표시된 자리에 붙여 넣는다.
  복사 방법: 결과(표) 창에서 열 제목(Line)을 눌러 모든 줄을 고른 뒤 Ctrl+C.
  줄바꿈은 ~n~ 로 바꿔 한 줄로 만든다(2단계에서 되돌린다).
*/
SET NOCOUNT ON;

;WITH P AS (
    SELECT 'wife' AS Kind, ROW_NUMBER() OVER (ORDER BY Id) AS Seq,
           CAST(ISNULL(PrayTitle, N'') AS nvarchar(max)) AS Title, CAST(N'' AS nvarchar(max)) AS VerseRef,
           CAST(ISNULL(PrayHolyWord, N'') AS nvarchar(max)) AS VerseText, CAST(ISNULL(PrayText, N'') AS nvarchar(max)) AS Body
    FROM dbo.BessingWife
    UNION ALL
    SELECT 'husband', ROW_NUMBER() OVER (ORDER BY Id), ISNULL(PrayTitle, N''), N'', ISNULL(PrayHolyWord, N''), ISNULL(PrayText, N'')
    FROM dbo.BessingHusband
    UNION ALL
    SELECT 'healing', ROW_NUMBER() OVER (ORDER BY SortOrder, PrayId), Title, ISNULL(BibleRef, N''), ISNULL(BibleText, N''), PrayText
    FROM dbo.HealingAndRestorationPray WHERE ISNULL(UseYN, 'Y') = 'Y'
    UNION ALL
    SELECT 'exam', ROW_NUMBER() OVER (ORDER BY SortOrder, PrayId), Title, ISNULL(BibleRef, N''), ISNULL(BibleText, N''), PrayText
    FROM dbo.EntranceExamPray WHERE ISNULL(UseYN, 'Y') = 'Y' AND ISNULL(RotateYN, 'Y') = 'Y'
)
SELECT N'INSERT #P VALUES (''' + Kind + N''', ' + CAST(Seq AS nvarchar(10))
     + N', N''' + REPLACE(REPLACE(REPLACE(Title, N'''', N''''''), NCHAR(13), N''), NCHAR(10), N'~n~')
     + N''', N''' + REPLACE(REPLACE(REPLACE(VerseRef, N'''', N''''''), NCHAR(13), N''), NCHAR(10), N'~n~')
     + N''', N''' + REPLACE(REPLACE(REPLACE(VerseText, N'''', N''''''), NCHAR(13), N''), NCHAR(10), N'~n~')
     + N''', N''' + REPLACE(REPLACE(REPLACE(Body, N'''', N''''''), NCHAR(13), N''), NCHAR(10), N'~n~')
     + N''');' AS Line
FROM P
ORDER BY Kind, Seq;
