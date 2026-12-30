/*
  찬양 목록 옮기기 1단계: 유년부 DB 에서 실행. 읽기만 한다(아무것도 바꾸지 않음).
  결과(INSERT #S ...) 를 모두 고른 뒤 Ctrl+C 해서 메모장에 붙여 파일(찬양목록.txt)로 저장해 둔다.
  2단계: 챌린지 DB 에서 praise-2-import-new.sql 에 붙여 넣는다.
  복사 방법: 결과(표) 창에서 열 제목(Line)을 눌러 모든 줄을 고른 뒤 Ctrl+C.
*/
SET NOCOUNT ON;

SELECT N'INSERT #S VALUES ('
     + CAST(Id AS nvarchar(10))
     + N', N''' + REPLACE(ISNULL(Kind, N''), N'''', N'''''')
     + N''', N''' + REPLACE(REPLACE(REPLACE(ISNULL(contentsText, N''), N'''', N''''''), NCHAR(13), N''), NCHAR(10), N' ')
     + N''', N''' + REPLACE(REPLACE(REPLACE(ISNULL(Singer, N''), N'''', N''''''), NCHAR(13), N''), NCHAR(10), N' ')
     + N''', N''' + REPLACE(REPLACE(REPLACE(ISNULL(contentsURL, N''), N'''', N''''''), NCHAR(13), N''), NCHAR(10), N'')
     + N''');' AS Line
FROM dbo.PraiseContents
ORDER BY Kind, contentsText, Id;

-- 종류별 곡 수(옮긴 뒤 맞춰 본다)
SELECT Kind AS 종류, COUNT(*) AS 곡수 FROM dbo.PraiseContents GROUP BY Kind ORDER BY Kind;
