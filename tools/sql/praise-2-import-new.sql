/*
  찬양 목록 옮기기 2단계: 챌린지 DB 에서 실행.
  먼저 챌린지를 게시하고 플랫폼 > 운영 점검에서 APPLY 를 해야 한다(표 app.PraiseSong · app.Hymn).
  쓰는 법: 이 파일을 SSMS 에서 열고, 아래 "여기에 붙여 넣기" 자리에 1단계 결과(INSERT #S ... 줄)를 모두 붙인 뒤
  아무것도 고르지 않은 채 F5 로 파일 전체를 실행한다.
  - 유년부(jamsil-kids)에만 들어간다. 찬송가는 모든 부서 공용 목록(app.Hymn, ADR 0183)으로 가고 장 번호는 비어 있으니 화면에서 채운다. CCM 과 옛 「etc」 는 「기타」.
  - 다시 실행해도 같은 곡(종류 · 제목 · 영상, 찬송가는 영상)은 두 번 들어가지 않는다. 한 영상에 제목이 다른 찬송가가 둘이면 하나만 들어간다.
*/
SET NOCOUNT ON;
EXEC sp_set_session_context N'PlatformScope', 1;   -- 부서 격리(RLS)를 이 연결에서만 통과

IF OBJECT_ID('tempdb..#S') IS NOT NULL DROP TABLE #S;
CREATE TABLE #S (
    OldId int,
    Kind nvarchar(100) COLLATE DATABASE_DEFAULT,
    Title nvarchar(max) COLLATE DATABASE_DEFAULT,
    Singer nvarchar(max) COLLATE DATABASE_DEFAULT,
    Url nvarchar(max) COLLATE DATABASE_DEFAULT);

-- ====== 여기에 붙여 넣기 (시작) ======

-- ====== 여기에 붙여 넣기 (끝) ======

DECLARE @tenant int = (SELECT Id FROM app.Tenant WHERE Slug = N'jamsil-kids');
IF @tenant IS NULL THROW 50001, N'jamsil-kids 부서가 없습니다.', 1;
IF NOT EXISTS (SELECT 1 FROM #S) THROW 50002, N'붙여 넣은 줄이 없습니다.', 1;

IF OBJECT_ID('tempdb..#T') IS NOT NULL DROP TABLE #T;
SELECT OldId,
    CASE LOWER(LTRIM(RTRIM(Kind))) WHEN N'conti' THEN 'conti' WHEN N'blessing' THEN 'blessing' WHEN N'hymn' THEN 'hymn' WHEN N'ccm' THEN 'etc' WHEN N'etc' THEN 'etc' END AS Kind,
    LEFT(LTRIM(RTRIM(Title)), 200) AS Title,
    NULLIF(LEFT(LTRIM(RTRIM(Singer)), 100), N'') AS Singer,
    -- 주소 전체가 들어 있으면 영상 번호(11자)만 꺼낸다
    CASE WHEN CHARINDEX(N'v=', u) > 0 THEN SUBSTRING(u, CHARINDEX(N'v=', u) + 2, 11)
         WHEN CHARINDEX(N'youtu.be/', u) > 0 THEN SUBSTRING(u, CHARINDEX(N'youtu.be/', u) + 9, 11)
         WHEN CHARINDEX(N'/embed/', u) > 0 THEN SUBSTRING(u, CHARINDEX(N'/embed/', u) + 7, 11)
         WHEN CHARINDEX(N'/shorts/', u) > 0 THEN SUBSTRING(u, CHARINDEX(N'/shorts/', u) + 8, 11)
         WHEN LEN(u) = 11 THEN u
         WHEN SUBSTRING(u, 12, 1) IN (N'?', N'&') THEN LEFT(u, 11) END AS VideoId
INTO #T
FROM (SELECT *, LTRIM(RTRIM(REPLACE(Url, NCHAR(9), N''))) AS u FROM #S) s;

UPDATE #T SET VideoId = NULL WHERE LEN(VideoId) <> 11 OR REPLACE(REPLACE(VideoId, N'-', N''), N'_', N'') LIKE N'%[^A-Za-z0-9]%' COLLATE Latin1_General_BIN;

INSERT app.PraiseSong (TenantId, Kind, Title, Singer, VideoId, UpdatedUtc, UpdatedByUserName)
SELECT @tenant, t.Kind, t.Title, t.Singer, t.VideoId, SYSUTCDATETIME(), N'import'
FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY Kind, Title, VideoId COLLATE Latin1_General_BIN ORDER BY OldId) AS rn FROM #T) t   -- 원본 안의 같은 곡은 한 번만
WHERE t.rn = 1 AND t.Kind <> 'hymn' AND t.VideoId IS NOT NULL AND t.Title <> N''
  AND NOT EXISTS (SELECT 1 FROM app.PraiseSong p WHERE p.TenantId = @tenant AND p.Kind = t.Kind
                  AND p.Title = t.Title COLLATE DATABASE_DEFAULT AND p.VideoId = t.VideoId COLLATE DATABASE_DEFAULT)
ORDER BY t.OldId;

DECLARE @n int = @@ROWCOUNT;

-- 찬송가: 모든 부서 공용(ADR 0183). 옮길 때 제목 앞의 「305장」이 떼어졌을 수 있어 영상으로만 같은 곡인지 본다
INSERT app.Hymn (No, Title, Singer, VideoId, UpdatedUtc, UpdatedByUserName)
SELECT NULL, t.Title, t.Singer, t.VideoId, SYSUTCDATETIME(), N'import'
FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY VideoId COLLATE Latin1_General_BIN ORDER BY OldId) AS rn FROM #T WHERE Kind = 'hymn' AND VideoId IS NOT NULL AND Title <> N'') t
WHERE t.rn = 1 AND NOT EXISTS (SELECT 1 FROM app.Hymn h WHERE h.VideoId COLLATE Latin1_General_BIN = t.VideoId COLLATE Latin1_General_BIN)
ORDER BY t.OldId;

SELECT @n + @@ROWCOUNT AS 이번에_넣은_곡, (SELECT COUNT(*) FROM #T) AS 붙여넣은_줄;
SELECT Kind AS 종류, COUNT(*) AS 곡수 FROM app.PraiseSong WHERE TenantId = @tenant GROUP BY Kind
UNION ALL SELECT 'hymn', COUNT(*) FROM app.Hymn;
-- 옮기지 않은 줄(기독영상 · 개인영상 등 다른 종류, 유튜브 번호를 못 읽은 것)
SELECT s.OldId, s.Kind AS 종류, s.Title AS 제목, s.Url AS 주소
FROM #S s JOIN #T t ON t.OldId = s.OldId
WHERE t.Kind IS NULL OR t.VideoId IS NULL OR t.Title = N'';

EXEC sp_set_session_context N'PlatformScope', NULL;
