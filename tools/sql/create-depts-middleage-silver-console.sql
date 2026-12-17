-- create-depts-middleage-silver-console.sql : 중년부 · 실버부 만들기 — 플랫폼 「SQL 실행」 화면용(2026-12-17 사용자, 휴대폰에서 실행)
--   잠실새내교회 중년부 /jamsil-middleage 파랑 순서 10 · 잠실새내교회 실버부 /jamsil-silver 빨강 순서 11
-- SSMS 용(create-depts-middleage-silver.sql)과 같은 일을 하되, 이 화면이 받지 않는 거래 문장과
-- 화면이 이미 하는 일(거래 · 플랫폼 범위 · 시험 실행/저장 고르기)을 뺐다. 저장 여부는 화면 아래 「시험 실행(되돌림)」 / 「저장」으로 고른다.
-- 먼저 「시험 실행」으로 아래 결과 표(순서 10 · 11, 역할코드수 19)를 확인한 뒤 「저장」을 골라 다시 실행한다.
-- 이미 같은 주소의 부서가 있으면 건너뛴다 — 여러 번 실행해도 같은 결과.
SET NOCOUNT ON;

DECLARE @At datetime2(3) = '2026-12-17T09:00:00';   -- 만든 시각(UTC). DB 의 현재 시각 함수는 쓰지 않는다(CLAUDE.md)
DECLARE @Chars varchar(32) = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   -- 참여 코드 글자(0 · O · 1 · I 빼고, 화면과 같다)

DECLARE @New TABLE (Slug varchar(40), Name nvarchar(100), Color varchar(20), Ord int, Sort int);
INSERT @New VALUES ('jamsil-middleage', N'잠실새내교회 중년부', 'blue', 1, 10),
                   ('jamsil-silver', N'잠실새내교회 실버부', 'red', 2, 11);

DECLARE @Roles TABLE (Code varchar(10), Name nvarchar(20), Ord int);
INSERT @Roles VALUES ('T1001', N'학생', 1), ('T1002', N'교사', 2), ('T1003', N'교사(S)', 3), ('T1004', N'지도', 4), ('T1005', N'부장', 5), ('T1006', N'부감', 6),
                     ('T1008', N'서기', 7), ('T1009', N'회계', 8), ('T1010', N'보조', 9), ('T1013', N'지원', 10), ('T1015', N'율동', 11), ('T1016', N'촬영', 12),
                     ('T1017', N'영상', 13), ('T1018', N'반주', 14), ('T1019', N'스텝', 15), ('T1020', N'새친구', 16), ('T1030', N'어드민', 17), ('T1040', N'교장', 18), ('T1099', N'기타', 19);

DECLARE @Slug varchar(40), @Name nvarchar(100), @Color varchar(20), @Sort int, @Code varchar(6), @Id int, @Try int;   -- varchar: char(6) 는 빈칸으로 채워져 글자가 붙지 않는다
DECLARE c CURSOR LOCAL FAST_FORWARD FOR SELECT Slug, Name, Color, Sort FROM @New ORDER BY Ord;
OPEN c;
FETCH NEXT FROM c INTO @Slug, @Name, @Color, @Sort;
WHILE @@FETCH_STATUS = 0
BEGIN
    IF NOT EXISTS (SELECT 1 FROM app.Tenant WHERE Slug = @Slug)
    BEGIN
        SET @Try = 0;
        WHILE 1 = 1   -- 겹치지 않는 참여 코드 6자
        BEGIN
            SET @Code = '';
            WHILE LEN(@Code) < 6 SET @Code = @Code + SUBSTRING(@Chars, 1 + ABS(CHECKSUM(NEWID())) % 32, 1);
            IF NOT EXISTS (SELECT 1 FROM app.Tenant WHERE JoinCode = @Code) BREAK;
            SET @Try += 1; IF @Try > 20 THROW 50001, N'참여 코드를 만들지 못했어요. 다시 실행해 주세요.', 1;
        END
        INSERT app.Tenant (Slug, Name, JoinCode, TimeZoneId, ThemeColor, MissionEnabled, ReadingEnabled, CopyEnabled, ReadingBoardPublic, MissionBookEnabled, JoinListed, IsLobby, SortOrder, Status, CreatedUtc)
        VALUES (@Slug, @Name, @Code, 'Asia/Seoul', @Color, 1, 1, 1, 1, 0, 1, 0, @Sort, 'Active', @At);
        SET @Id = SCOPE_IDENTITY();
        INSERT dbo.CodeData (TenantId, MajorCD, MinorCD, MinorNM, InsertDT, updateDT, displayOrder)
        SELECT @Id, 'T001', Code, Name, @At, @At, Ord FROM @Roles ORDER BY Ord;
    END
    FETCH NEXT FROM c INTO @Slug, @Name, @Color, @Sort;
END
CLOSE c; DEALLOCATE c;

-- 결과: 부서 · 참여 코드 · 역할 코드 수(19여야 한다)
SELECT t.Id, t.Name, t.Slug, t.JoinCode AS 참여코드, t.ThemeColor, t.MissionEnabled, t.ReadingEnabled, t.CopyEnabled, t.JoinListed, t.SortOrder AS 순서, t.Status,
       (SELECT COUNT(*) FROM dbo.CodeData d WHERE d.TenantId = t.Id AND d.MajorCD = 'T001') AS 역할코드수
FROM app.Tenant t WHERE t.Slug IN (SELECT Slug FROM @New) ORDER BY t.Id;
