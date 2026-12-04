# -*- coding: utf-8 -*-
"""
가짜 시험 데이터 SQL 생성기(2026-11-14 처음, 2026-11-16 ADR 0102, 2026-12-04 테스트 시나리오판 — 부서마다 같은 틀 + 집중 시험).

만드는 파일(같은 폴더 + src/ChallengeBible.Web/TestTools):
  fake-create.sql : 아무것도 지우지 않는다. 부서마다 학생 s01 ~ s20 · 담임 t01 ~(반마다 1명, 최대 6) · 학부모 p01 ~ p06 을 새로 만들고
                    (반이 없는 부서는 모두 미배정), 공통 데이터 + 부서별 집중 시험 데이터를 넣는다. 시나리오 표는 tools/sql/migrate-test-scenario.sql.
  지우기는 따로 없다: 플랫폼 ☰ › 도구 › 완전 초기화(/platform/reset)가 지운다(관리자 · 부서 · 반은 남김).

가짜 표시: 이메일 @fake-seed.test 계정, CreatedByUserName = FAKE-SEED-20261114(명부 · 출석 · 보호 관계).

다시 만들기:  python tools/sql/gen-fake-seed.py
비밀번호 1234 의 해시는 ASP.NET Core Identity PasswordHasher V3(PBKDF2-HMACSHA512, 100,000번, 소금 16바이트)와 같은 모양이다.
소금이 고정이라(다시 만들어도 같은 파일) 시험 데이터에만 쓴다.
"""
import base64, hashlib, os, random, struct

HERE = os.path.dirname(os.path.abspath(__file__))
MARKER = "FAKE-SEED-20261204"
EMAIL_DOMAIN = "fake-seed.test"
TODAY = "2026-12-04"


def password_hash(password: str) -> str:
    salt = hashlib.sha256(b"challengebible-fake-seed-20261114").digest()[:16]
    iterations = 100_000
    subkey = hashlib.pbkdf2_hmac("sha512", password.encode("utf-8"), salt, iterations, 32)
    blob = b"\x01" + struct.pack(">III", 2, iterations, len(salt)) + salt + subkey   # 2 = HMACSHA512
    return base64.b64encode(blob).decode("ascii")


def name_parts():
    sur = "김이박최정강조윤장임한오서신권황안송류홍전고문양손배백허유남심노하곽성차주우구민나진지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편용예경봉사부"
    d = lambda t: "".join(dict.fromkeys(t))
    return d(sur)[:40], d("민서지하도예시유주수은채윤현준우나다가소태건승재영동성혜정미선경진"), d("준윤우아연원진호린율빈혁희온별솔찬결람후서민영현수은빛나름석훈")


# ── 공통 틀(모든 부서 같음, 2026-12-04 사용자 "부서별로 균등하게 + 부서마다 집중 시험") ──
# kind: S 학생 · T 선생님(담임, 반마다 1명 · 최대 6) · P 학부모. 부서 관리자는 만들지 않는다 — 진짜 {slug}-admin 계정을 쓴다(R-315: 관리자 계정은 건드리지 않음)
# 부서 종류(DeptKind): 1 영아부 · 2 유아부 · 3 유치부 · 4 유년부 · 5 초등부 · 6 중등부 · 7 고등부 · 8 청년부 · 9 장년부 · 0 그 밖
TEACHERS = 6
STUDENTS = 20
PARENTS = 6
student_target = [1500, 1300, 1100, 950, 800, 700, 600, 500, 420, 350, 300, 250, 200, 150, 120, 100, 80, 50, 20, 0]
teacher_target = [300, 150, 0, 600, 50, 0]
parent_target = [200, 300, 150, 100, 80, 0]
rates = [100, 95, 90, 80, 65, 50, 35]

tpl = []   # (code, kind, no, bm, bd, target, rate)
for i in range(1, TEACHERS + 1):
    tpl.append((f"t{i:02d}", "T", i, (i + 2) % 10 + 1, (i * 5) % 28 + 1, teacher_target[i - 1], 0))
for i in range(1, STUDENTS + 1):
    tpl.append((f"s{i:02d}", "S", i, (i - 1) % 10 + 1, (i * 7) % 28 + 1, student_target[i - 1], 100 if i == 1 else rates[i % len(rates)]))
for i in range(1, PARENTS + 1):
    tpl.append((f"p{i:02d}", "P", i, (i + 4) % 10 + 1, (i * 3) % 28 + 1, parent_target[i - 1], 0))

# 부서 집중 시험(DeptKind 별 덮어쓰기). Kind None = 모든 부서
over_target = [(5, "s01", 2350), (5, "s02", 99), (5, "s03", 100)]                     # 초등부 점수 단계(상한 2,000 · 100점 경계)
over_birth = [(4, "s05", 3), (4, "s06", 6), (4, "s07", 21), (4, "s08", -3), (4, "s09", -20),   # 유년부 생일: 오늘 기준 며칠 뒤(음수 = 지남)
              (4, "s10", 30), (4, "s12", 10), (4, "s13", 15), (4, "s11", None)]                   # None = 생일 없음
absent3 = [(2, "s05"), (2, "s06")]                                                     # 유아부 최근 3주 결석
unassigned = [(None, "s20"), (2, "s19"), (7, "s17")]                                   # 반 미배정
pending = [(7, "s18"), (7, "s19"), (7, "s20")]                                         # 고등부 참여 신청 대기(소속 없음)
promote = [(7, "s01"), (7, "s02")]                                                     # 고등부 → 청년부 진급 신청 대기
# 통독: (Kind, 코드, 회차, 시작 며칠 전, 끝 며칠 전 또는 None = 읽는 중, 읽은 장 수)
reading = [(None, "s07", 1, 90, None, 300), (None, "t01", 1, 60, None, 100), (None, "p03", 1, 200, 60, None),
           (6, "s01", 1, 200, 5, None), (6, "s02", 1, 250, 40, None)]                  # 중등부: 5일 전 완독 · 40일 전 완독(선물 기한 지남)
# 성경필사(신약 차례): (Kind, 코드, 신약의 몇 %, 마지막 쓴 날 며칠 전)
copy = [(None, "s08", 2, 1), (3, "s01", 100, 3), (3, "s02", 50, 1)]                   # 유치부: 신약 완필 · 반쯤
# 365축복기도: (Kind, 코드, 연속 며칠, 마지막 기도 며칠 전)
prayer = [(None, "s03", 3, 1), (9, "p01", 12, 0)]                                      # 장년부: 오늘까지 12일 연속
# 개인 선물(선물 처리(구매) 시험): (Kind, 코드, 상태, 상품, 가격, 쓴 점수, 고른 지 며칠, 산 지, 받은 지)
personal = [(4, "s01", "Picked", "가짜 선물 색연필", 3000, 200, 2, None, None),
            (4, "s02", "Picked", "가짜 선물 스티커북", 3000, 200, 3, None, None),
            (4, "s03", "Picked", "가짜 선물 줄넘기", 3000, 200, 4, None, None),
            (4, "s04", "Purchased", "가짜 선물 보드게임", 3000, 200, 10, 5, None),
            (4, "s09", "Delivered", "가짜 선물 축구공", 3000, 200, 20, 15, 8)]
# 가족팀 · 친구팀(모든 부서): (번호, 종류, 구성원[(코드, 관계 0 학생 · 1 엄마 · 2 아빠)])
teams = [(1, "FAMILY", [("s10", 0), ("p01", 1)]),
         (2, "FAMILY", [("s02", 0), ("s03", 0), ("p02", 2), ("p03", 1)]),
         (3, "FRIEND", [("s04", 0), ("s05", 0)])]


def sql_str(v):
    if v is None:
        return "NULL"
    if isinstance(v, int):
        return str(v)
    return "N'" + str(v).replace("'", "''") + "'"


def values(rows):
    return ",\n".join("(" + ", ".join(sql_str(v) for v in r) + ")" for r in rows)


HEADER = f"""SET NOCOUNT ON;
SET XACT_ABORT ON;
SET ANSI_NULLS ON; SET ANSI_PADDING ON; SET ANSI_WARNINGS ON; SET ARITHABORT ON; SET CONCAT_NULL_YIELDS_NULL ON; SET QUOTED_IDENTIFIER ON; SET NUMERIC_ROUNDABORT OFF;
"""

COUNTS = """SELECT @Step AS [단계],
       (SELECT COUNT(*) FROM [Identity].[User]) AS [계정],
       (SELECT COUNT(*) FROM dbo.DeptRoleUserAssoc) AS [소속],
       (SELECT COUNT(*) FROM app.Person) AS [명부],
       (SELECT COUNT(*) FROM app.ClassMember) AS [반 배정],
       (SELECT COUNT(*) FROM app.AttendanceCheck) AS [출석],
       (SELECT COUNT(*) FROM dbo.DM2_MissionActivity) AS [미션 기록],
       (SELECT COUNT(*) FROM dbo.DM2_FamilyTeam) AS [팀],
       (SELECT COUNT(*) FROM dbo.DM2_ReadingRound) AS [통독 회차],
       (SELECT COUNT(*) FROM app.CopyVerse) AS [필사 절],
       (SELECT COUNT(*) FROM app.Prayer365Log) AS [기도],
       (SELECT COUNT(*) FROM app.Message) AS [쪽지],
       (SELECT COUNT(*) FROM dbo.SignupApplication) AS [신청],
       (SELECT COUNT(*) FROM app.PromotionRequest) AS [진급 신청];
"""

# 관리자 역할(Admin · SuperAdmin) 계정인가 — 넣기 · 지우기 모두 이 계정은 건드리지 않는다
IS_ADMIN = "EXISTS (SELECT 1 FROM [Identity].[UserRoles] ur JOIN [Identity].[Role] r ON r.Id = ur.RoleId WHERE ur.UserId = u.Id AND r.NormalizedName IN (N'ADMIN', N'SUPERADMIN'))"

DEPT_KIND = """CASE WHEN {n} LIKE N'%영아부%' THEN 1 WHEN {n} LIKE N'%유아부%' THEN 2 WHEN {n} LIKE N'%유치부%' THEN 3 WHEN {n} LIKE N'%유년부%' THEN 4
        WHEN {n} LIKE N'%초등부%' THEN 5 WHEN {n} LIKE N'%중등부%' THEN 6 WHEN {n} LIKE N'%고등부%' THEN 7 WHEN {n} LIKE N'%청년부%' THEN 8
        WHEN {n} LIKE N'%장년부%' THEN 9 ELSE 0 END"""


def create_sql() -> str:
    sur, na, nb = name_parts()
    pw = password_hash("1234")
    team_rows = [(no, kind) for no, kind, _ in teams]
    team_mem = [(no, c, rel, k + 1, 1 if k == 0 else 0) for no, _, mem in teams for k, (c, rel) in enumerate(mem)]
    birth_rows = [(k, c, 0 if off is None else off, 1 if off is None else 0) for k, c, off in over_birth]
    return HEADER + f"""-- ============================================================================
-- 가짜 시험 데이터 넣기 (생성기 tools/sql/gen-fake-seed.py, 2026-12-04 테스트 시나리오판)
-- 아무것도 지우지 않는다. 반 · 관리자 계정 · 직접 입력한 회원은 그대로 둔다.
-- "처음 오신 분"(임시 부서)을 뺀 부서마다 같은 틀(균등):
--   학생 s01 ~ s20(반마다 고루, s20 미배정) · 담임 t01 ~(반마다 1명, 최대 6) · 학부모 p01 ~ p06
--   미션 점수 · 주일 출석 · 생일(1 ~ 10월) · 가족팀 2 · 친구팀 1 · 통독 · 필사 · 365축복기도 조금씩
-- 그리고 부서마다 집중 시험(영아부 쪽지 · 유아부 출석 · 유치부 필사 · 유년부 생일 선물 · 초등부 점수 ·
--   중등부 통독 · 고등부 신청 · 청년부 응원 · 장년부 365축복기도 + 부서 넘는 가족팀)
-- 아이디 = 부서 주소 + "-" + t01 · s01 · p01, 비밀번호 모두 1234. 시나리오는 app.TestScenario
-- 지우기: 플랫폼 > 완전 초기화(/platform/reset)
-- ============================================================================
DECLARE @Commit bit = 0;                 -- 0 = 끝에 되돌림, 1 = 저장
DECLARE @Today date = '{TODAY}';         -- 기준 날짜(부서 날짜) — 생일 · 통독 · 쪽지 날짜가 이 날 기준
DECLARE @Start date = DATEFROMPARTS(YEAR(@Today), 1, 1);
DECLARE @Now datetime2(3) = DATEADD(hour, -10, CAST(@Today AS datetime2(3)));   -- 쪽지 보낸 때의 기준(어제 밤, 늘 지난 시각)
DECLARE @Marker nvarchar(50) = N'{MARKER}';
DECLARE @Pw nvarchar(max) = N'{pw}';     -- 1234
DECLARE @Step nvarchar(20);


BEGIN TRY
BEGIN TRANSACTION;
-- tenant isolation policy off only inside this transaction (back on before the end; a rollback also restores it)
ALTER SECURITY POLICY sec.TenantIsolation WITH (STATE = OFF);

SET @Step = N'0 넣기 전';
{COUNTS}
-- ── 1. 이미 넣었으면 멈춘다(먼저 지우기) ──
IF EXISTS (SELECT 1 FROM [Identity].[User] u WHERE u.Email LIKE N'%@{EMAIL_DOMAIN}' AND NOT {IS_ADMIN})
    THROW 50005, N'가짜 데이터가 이미 있습니다. 먼저 완전 초기화를 실행하세요.', 1;

DECLARE @RoleBasic nvarchar(450) = (SELECT Id FROM [Identity].[Role] WHERE NormalizedName = N'BASIC');
IF @RoleBasic IS NULL THROW 50002, N'Identity.Role 에 Basic 이 없습니다. 알려 주세요.', 1;

-- numbers 0 .. 9999
CREATE TABLE #Num (I int PRIMARY KEY);
INSERT #Num SELECT a.v + 10 * b.v + 100 * c.v + 1000 * d.v FROM (VALUES (0),(1),(2),(3),(4),(5),(6),(7),(8),(9)) a(v)
CROSS JOIN (VALUES (0),(1),(2),(3),(4),(5),(6),(7),(8),(9)) b(v) CROSS JOIN (VALUES (0),(1),(2),(3),(4),(5),(6),(7),(8),(9)) c(v)
CROSS JOIN (VALUES (0),(1),(2),(3),(4),(5),(6),(7),(8),(9)) d(v);

-- 가짜 사람 이름: 성 + 두 글자, 모두 다름(부서마다 40개)
CREATE TABLE #Name (Idx int PRIMARY KEY, Name nvarchar(50) COLLATE DATABASE_DEFAULT);
DECLARE @Sur nvarchar(100) = N'{sur}', @Na nvarchar(100) = N'{na}', @Nb nvarchar(100) = N'{nb}';
;WITH k AS (SELECT I AS i FROM #Num WHERE I BETWEEN 1 AND 100),
n AS (SELECT DISTINCT SUBSTRING(@Sur, s.i, 1) + SUBSTRING(@Na, a.i, 1) + SUBSTRING(@Nb, b.i, 1) AS Name
      FROM k s JOIN k a ON a.i <= LEN(@Na) JOIN k b ON b.i <= LEN(@Nb)
      WHERE s.i <= LEN(@Sur) AND SUBSTRING(@Na, a.i, 1) <> SUBSTRING(@Nb, b.i, 1))
INSERT #Name (Idx, Name) SELECT TOP (3000) ROW_NUMBER() OVER (ORDER BY HASHBYTES('MD5', Name), Name) - 1, Name FROM n ORDER BY HASHBYTES('MD5', Name), Name;

CREATE TABLE #Tpl (Code varchar(10) COLLATE DATABASE_DEFAULT PRIMARY KEY, Kind char(1) COLLATE DATABASE_DEFAULT, No int, BM tinyint, BD tinyint, Target int, AttRate int);
INSERT #Tpl VALUES
{values(tpl)};
CREATE TABLE #OvT (DK int, Code varchar(10) COLLATE DATABASE_DEFAULT, Target int);
INSERT #OvT VALUES
{values(over_target)};
CREATE TABLE #OvB (DK int, Code varchar(10) COLLATE DATABASE_DEFAULT, DayOff int, NoBirth bit);
INSERT #OvB VALUES
{values(birth_rows)};
CREATE TABLE #Abs (DK int, Code varchar(10) COLLATE DATABASE_DEFAULT);
INSERT #Abs VALUES
{values(absent3)};
CREATE TABLE #Un (DK int NULL, Code varchar(10) COLLATE DATABASE_DEFAULT);
INSERT #Un VALUES
{values(unassigned)};
CREATE TABLE #Pend (DK int, Code varchar(10) COLLATE DATABASE_DEFAULT);
INSERT #Pend VALUES
{values(pending)};
CREATE TABLE #Promo (DK int, Code varchar(10) COLLATE DATABASE_DEFAULT);
INSERT #Promo VALUES
{values(promote)};
CREATE TABLE #Read (DK int NULL, Code varchar(10) COLLATE DATABASE_DEFAULT, RoundNo int, StartAgo int, EndAgo int NULL, Chapters int NULL);
INSERT #Read VALUES
{values(reading)};
CREATE TABLE #Copy (DK int NULL, Code varchar(10) COLLATE DATABASE_DEFAULT, Pct int, EndAgo int);
INSERT #Copy VALUES
{values(copy)};
CREATE TABLE #Pray (DK int NULL, Code varchar(10) COLLATE DATABASE_DEFAULT, Days int, EndAgo int);
INSERT #Pray VALUES
{values(prayer)};
CREATE TABLE #PG (DK int, Code varchar(10) COLLATE DATABASE_DEFAULT, State varchar(20) COLLATE DATABASE_DEFAULT, Item nvarchar(100) COLLATE DATABASE_DEFAULT, Price int, Pts int, PickAgo int, BuyAgo int NULL, GiveAgo int NULL);
INSERT #PG VALUES
{values(personal)};
CREATE TABLE #Team (TeamNo int PRIMARY KEY, TeamType varchar(10) COLLATE DATABASE_DEFAULT);
INSERT #Team (TeamNo, TeamType) VALUES
{values(team_rows)};
CREATE TABLE #TeamMem (TeamNo int, Code varchar(10) COLLATE DATABASE_DEFAULT, Rel tinyint, SortNo int, IsCreator bit);
INSERT #TeamMem VALUES
{values(team_mem)};
CREATE TABLE #TeamT (TeamNo int PRIMARY KEY, TeamType varchar(10) COLLATE DATABASE_DEFAULT, TeamName nvarchar(50) COLLATE DATABASE_DEFAULT, TeamId int);

-- 미션 칸: 1월 1일 ~ 어제, 지금 규칙에서 켜진 항목(규칙 표가 비면 6개 모두). 암송은 주마다 하나(주 시작 = 일요일)
CREATE TABLE #Item (Item varchar(20) COLLATE DATABASE_DEFAULT);
DECLARE @Rule nvarchar(max) = (SELECT TOP 1 [Values] FROM app.PlatformRuleSetVersion WHERE EffectiveFrom <= @Today ORDER BY VersionNo DESC);
IF @Rule IS NULL
    INSERT #Item VALUES ('Word.Me'), ('Word.Parent'), ('Prayer.Me'), ('Prayer.Others'), ('Quiz.Correct'), ('Recite');
ELSE   -- rule JSON has "Item":"WordMe","Enabled":true ; read by text match
    INSERT #Item SELECT v.Item FROM (VALUES ('WordMe', 'Word.Me'), ('WordParent', 'Word.Parent'), ('PrayerMe', 'Prayer.Me'),
                                            ('PrayerOthers', 'Prayer.Others'), ('QuizCorrect', 'Quiz.Correct'), ('Recite', 'Recite')) v(J, Item)
    WHERE REPLACE(@Rule, ' ', '') NOT LIKE '%"Item":"' + v.J + '","Enabled":false%';

CREATE TABLE #Day (D date PRIMARY KEY);
INSERT #Day SELECT DATEADD(day, I, @Start) FROM #Num WHERE I < DATEDIFF(day, @Start, @Today);
CREATE TABLE #Slot (SlotNo int IDENTITY PRIMARY KEY, MissionDate date, Item varchar(20) COLLATE DATABASE_DEFAULT, WeekStart date NULL);
INSERT #Slot (MissionDate, Item, WeekStart) SELECT d.D, i.Item, NULL FROM #Day d CROSS JOIN #Item i WHERE i.Item <> 'Recite';
INSERT #Slot (MissionDate, Item, WeekStart) SELECT d.D, 'Recite', d.D FROM #Day d
WHERE EXISTS (SELECT 1 FROM #Item WHERE Item = 'Recite') AND (DATEPART(weekday, d.D) + @@DATEFIRST - 1) % 7 = 0;
DECLARE @NSlot int = (SELECT COUNT(*) FROM #Slot);
-- 새해 초기화(선물 점수는 누른 뒤 기록만 센다)를 눌렀으면 미션 기록 시각을 그 뒤로 둔다
DECLARE @Reset datetime2(3) = (SELECT ClosedUtc FROM app.GiftYearClose WHERE Year = YEAR(@Today));

-- 주일: 1월 첫 주일 ~ 오늘 이전 마지막 주일(@L)
DECLARE @L date = DATEADD(day, -((DATEPART(weekday, @Today) + @@DATEFIRST - 1) % 7), @Today);
CREATE TABLE #Sun (D date PRIMARY KEY, WeeksAgo int);
INSERT #Sun SELECT D, DATEDIFF(day, D, @L) / 7 FROM #Day WHERE (DATEPART(weekday, D) + @@DATEFIRST - 1) % 7 = 0 AND D <= @L;
IF NOT EXISTS (SELECT 1 FROM #Sun WHERE D = @L) INSERT #Sun VALUES (@L, 0);

-- 통독 장 차례(창세기 1장 = 1)
CREATE TABLE #Ch (Seq int PRIMARY KEY, BookId tinyint, Chapter smallint);
INSERT #Ch SELECT ROW_NUMBER() OVER (ORDER BY BookId, Chapter), BookId, Chapter FROM app.BibleChapter;
DECLARE @NCh int = (SELECT COUNT(*) FROM #Ch);
-- 필사 절 차례(신약, 개역한글)
CREATE TABLE #NT (Seq int PRIMARY KEY, BookId tinyint, Chapter smallint, Verse smallint);
INSERT #NT SELECT ROW_NUMBER() OVER (ORDER BY v.BookId, v.Chapter, v.Verse), v.BookId, v.Chapter, v.Verse
FROM app.BibleVerse v JOIN app.BibleTranslation t ON t.Id = v.TranslationId AND t.Code = 'KRV' WHERE v.BookId >= 40;
DECLARE @NNT int = (SELECT COUNT(*) FROM #NT);

-- 부서 한 곳의 사람. ClassRn = 배정할 반 차례(NULL = 미배정), Pending = 참여 신청 대기(소속 · 명부 없음)
CREATE TABLE #P (Code varchar(10) COLLATE DATABASE_DEFAULT PRIMARY KEY, Kind char(1) COLLATE DATABASE_DEFAULT, BM tinyint, BD tinyint, Target int, AttRate int, Absent3 bit, Pending bit,
    MemberRole nvarchar(50) COLLATE DATABASE_DEFAULT, UserName nvarchar(256) COLLATE DATABASE_DEFAULT, Name nvarchar(50) COLLATE DATABASE_DEFAULT,
    UserId nvarchar(450) COLLATE DATABASE_DEFAULT, PersonId int, ClassRn int);
CREATE TABLE #Cls (Rn int PRIMARY KEY, ClassId int, TermId int);
DECLARE @NCls int, @DK int, @DName nvarchar(100), @Mid bigint;

-- ── 2. 부서마다 넣기 ──
DECLARE @T int, @Slug nvarchar(200), @Ord int = 0;
SET @T = (SELECT MIN(Id) FROM app.Tenant WHERE IsLobby = 0);   -- loop by id
WHILE @T IS NOT NULL
BEGIN
    SELECT @Slug = LOWER(Slug), @DName = Name, @DK = {DEPT_KIND.format(n="Name")} FROM app.Tenant WHERE Id = @T;
    DELETE FROM #P;
    DELETE FROM #Cls;
    -- 반: 가장 최근 학기(새친구반이 아닌 반이 있는 학기)의 새친구반이 아닌 반. 반이 없으면 모두 미배정
    INSERT #Cls (Rn, ClassId, TermId)
    SELECT ROW_NUMBER() OVER (ORDER BY c.Id), c.Id, c.TermId FROM app.Class c
    WHERE c.TenantId = @T AND c.IsNewcomer = 0 AND c.TermId = (
        SELECT TOP 1 t.Id FROM app.ClassTerm t
        WHERE t.TenantId = @T AND EXISTS (SELECT 1 FROM app.Class x WHERE x.TenantId = @T AND x.TermId = t.Id AND x.IsNewcomer = 0)
        ORDER BY t.Year DESC, t.Id DESC);
    SET @NCls = (SELECT COUNT(*) FROM #Cls);

    INSERT #P SELECT t.Code, t.Kind, t.BM, t.BD, t.Target, t.AttRate, 0, 0,
                     CASE t.Kind WHEN 'S' THEN N'T1001' WHEN 'T' THEN N'T1002' END,
                     @Slug + N'-' + t.Code, CASE WHEN t.Kind = 'T' THEN n.Name + N' 선생님' ELSE n.Name END, CONVERT(nvarchar(450), NEWID()), NULL,
                     CASE WHEN @NCls = 0 THEN NULL WHEN t.Kind = 'S' THEN (t.No - 1) % @NCls + 1 WHEN t.Kind = 'T' THEN t.No END
    FROM #Tpl t JOIN #Name n ON n.Idx = @Ord * 40 + CASE t.Kind WHEN 'T' THEN t.No - 1 WHEN 'S' THEN 9 + t.No ELSE 29 + t.No END
    WHERE t.Kind <> 'T' OR t.No <= @NCls;
    -- 부서 집중 시험 덮어쓰기
    UPDATE p SET Target = o.Target FROM #P p JOIN #OvT o ON o.Code = p.Code AND o.DK = @DK;
    UPDATE p SET BM = CASE WHEN o.NoBirth = 1 THEN NULL ELSE MONTH(DATEADD(day, o.DayOff, @Today)) END,
                 BD = CASE WHEN o.NoBirth = 1 THEN NULL ELSE DAY(DATEADD(day, o.DayOff, @Today)) END
    FROM #P p JOIN #OvB o ON o.Code = p.Code AND o.DK = @DK;
    UPDATE p SET Absent3 = 1 FROM #P p JOIN #Abs a ON a.Code = p.Code AND a.DK = @DK;
    UPDATE p SET ClassRn = NULL FROM #P p JOIN #Un u ON u.Code = p.Code AND (u.DK IS NULL OR u.DK = @DK);
    UPDATE p SET Pending = 1, ClassRn = NULL, Target = 0 FROM #P p JOIN #Pend x ON x.Code = p.Code AND x.DK = @DK;
    IF @DK = 5   -- 초등부: 가족팀 1(s10 + p01) = 990점(1,000점 바로 아래)
        UPDATE #P SET Target = 990 - (SELECT Target FROM #P WHERE Code = 's10') WHERE Code = 'p01';

    IF EXISTS (SELECT 1 FROM #P p JOIN [Identity].[User] u ON u.NormalizedUserName = UPPER(p.UserName) OR u.NormalizedEmail = UPPER(p.UserName + N'@{EMAIL_DOMAIN}'))
        THROW 50004, N'가짜 아이디가 이미 있는 계정과 겹칩니다. 알려 주세요.', 1;

    -- 계정 · 소속(신청 대기는 소속 없음)
    INSERT [Identity].[User] (Id, UserName, NormalizedUserName, Email, NormalizedEmail, EmailConfirmed, PasswordHash, SecurityStamp, ConcurrencyStamp,
        PhoneNumber, PhoneNumberConfirmed, TwoFactorEnabled, LockoutEnd, LockoutEnabled, AccessFailedCount, FirstName, LastName, ProfilePicture, UsernameChangeLimit, insertDT)
    SELECT UserId, UserName, UPPER(UserName), UserName + N'@{EMAIL_DOMAIN}', UPPER(UserName + N'@{EMAIL_DOMAIN}'), 1, @Pw, REPLACE(CONVERT(nvarchar(36), NEWID()), N'-', N''), CONVERT(nvarchar(36), NEWID()),
        NULL, 0, 0, NULL, 1, 0, Name, N'', NULL, 0, '2026-01-02T00:00:00'
    FROM #P;
    INSERT [Identity].[UserRoles] (UserId, RoleId) SELECT UserId, @RoleBasic FROM #P;
    INSERT app.UserSetting (UserName, MustChangePassword, LastTenantId) SELECT UserName, 0, CASE WHEN Pending = 1 THEN NULL ELSE @T END FROM #P;
    INSERT dbo.DeptRoleUserAssoc (TenantId, RoleCode, UserId, InsertDT, updateDT) SELECT @T, MemberRole, UserId, '2026-01-02T00:00:00', '2026-01-02T00:00:00' FROM #P WHERE Pending = 0;
    INSERT dbo.SignupApplication (TenantId, UserId, UserName, FullName, RoleKind, PersonId, ClassYear, ClassBan, BMonth, BDay, ReqType, Status, InsertDT)
    SELECT @T, UserId, UserName, Name, 'S', 0, 0, 0, ISNULL(BM, 0), ISNULL(BD, 0), 'JOIN', 'PENDING', DATEADD(hour, -ABS(CHECKSUM(Code)) % 48, @Now) FROM #P WHERE Pending = 1;

    -- 명부 줄(생일 포함) · 반 배정
    INSERT app.Person (TenantId, Name, RoleCode, BirthMonth, BirthDay, UserId, CreatedUtc, CreatedByUserName)
    SELECT @T, p.Name, NULL, p.BM, p.BD, p.UserId, '2026-01-02T00:00:00', @Marker FROM #P p WHERE p.Pending = 0;
    UPDATE p SET PersonId = x.Id FROM #P p JOIN app.Person x ON x.TenantId = @T AND x.UserId = p.UserId;
    INSERT app.ClassMember (TenantId, TermId, ClassId, PersonId, IsTeacher, CreatedUtc)
    SELECT @T, c.TermId, c.ClassId, p.PersonId, CASE WHEN p.Kind = 'T' THEN 1 ELSE 0 END, '2026-01-02T00:00:00'
    FROM #P p JOIN #Cls c ON c.Rn = p.ClassRn;

    -- 출석: 학생만, 주일마다 랜덤(출석률), 3주 결석 아이는 최근 3주 결석
    INSERT app.AttendanceCheck (TenantId, PersonId, Sunday, CreatedUtc, CreatedByUserName)
    SELECT @T, p.PersonId, s.D, DATEADD(hour, 2, CAST(s.D AS datetime2(3))), @Marker
    FROM #P p CROSS JOIN #Sun s
    WHERE p.Kind = 'S' AND p.Pending = 0 AND NOT (p.Absent3 = 1 AND s.WeeksAgo <= 2)
      AND ABS(CHECKSUM(@T, p.Code, s.D)) % 100 < p.AttRate
      AND NOT EXISTS (SELECT 1 FROM app.AttendanceCheck a WHERE a.TenantId = @T AND a.PersonId = p.PersonId AND a.Sunday = s.D);

    -- 미션 기록: 사람마다 목표 점수를 정확히 맞춘다. 한 줄 점수 = 1 ~ 10, 날짜 · 항목은 랜덤
    ;WITH ppl AS (
        SELECT p.UserName, p.Target, CASE WHEN x.c < 1 THEN 1 WHEN x.c > 10 THEN 10 ELSE x.c END AS P
        FROM #P p CROSS APPLY (SELECT CAST(CEILING(p.Target / (@NSlot * 0.6)) AS int) AS c) x
        WHERE p.Target > 0),
    r AS (
        SELECT p.UserName, p.Target, p.P, s.MissionDate, s.Item, s.WeekStart,
               ROW_NUMBER() OVER (PARTITION BY p.UserName ORDER BY ABS(CHECKSUM(p.UserName, s.SlotNo)), s.SlotNo) AS rn
        FROM ppl p CROSS JOIN #Slot s)
    INSERT dbo.DM2_MissionActivity (TenantId, UserName, MissionDate, MissionItem, Points, ReciteWeekStart, PerformedAt)
    SELECT @T, UserName, MissionDate, Item, CASE WHEN rn <= Target / P THEN P ELSE Target % P END, WeekStart,
           CASE WHEN @Reset IS NOT NULL THEN DATEADD(second, 1 + ABS(CHECKSUM(UserName, MissionDate, Item)) % 3600, @Reset)
                ELSE DATEADD(minute, 600 + ABS(CHECKSUM(UserName, MissionDate, Item)) % 180, CAST(MissionDate AS datetime2(3))) END
    FROM r WHERE rn <= Target / P OR (rn = Target / P + 1 AND Target % P > 0);

    -- 개인 선물(선물 처리(구매) 시험): 고른 것 · 산 것 · 준 것과 쓴 점수 · 이력. 열쇠는 FAKE-P-코드
    INSERT app.Gift (TenantId, Kind, Year, UserName, SourceKey, State, MinAmount, MaxAmount, ItemName, ItemPrice, ItemHasImage, CreditsUsed, PointsUsed, PointsBurned,
        PickedUtc, PurchasedUtc, DeliveredUtc, CreatedUtc)
    SELECT @T, 'Personal', YEAR(@Today), p.UserName, N'FAKE-P-' + g.Code, g.State, 0, g.Price, g.Item, g.Price, 0, (g.Price + 999) / 1000 * 1000, g.Pts, 0,
        DATEADD(day, -g.PickAgo, @Now),
        CASE WHEN g.BuyAgo IS NOT NULL THEN DATEADD(day, -g.BuyAgo, @Now) END,
        CASE WHEN g.GiveAgo IS NOT NULL THEN DATEADD(day, -g.GiveAgo, @Now) END,
        DATEADD(day, -g.PickAgo, @Now)
    FROM #PG g JOIN #P p ON p.Code = g.Code WHERE g.DK = @DK;
    INSERT app.GiftPointUse (TenantId, UserName, Year, GiftId, PointsUsed, PointsBurned, FirstBonus, CreatedUtc)
    SELECT @T, x.UserName, x.Year, x.Id, x.PointsUsed, 0, 0, x.PickedUtc
    FROM app.Gift x WHERE x.TenantId = @T AND x.SourceKey LIKE N'FAKE-P-%';
    INSERT app.GiftLog (TenantId, GiftId, Action, ActorUserName, AtUtc, ItemName, ItemPrice)
    SELECT @T, x.Id, a.Action, CASE WHEN a.Action = 'Pick' THEN x.UserName ELSE @Marker END, a.At, x.ItemName, x.ItemPrice
    FROM app.Gift x
    CROSS APPLY (VALUES ('Pick', x.PickedUtc), ('Purchase', x.PurchasedUtc), ('Deliver', x.DeliveredUtc)) a(Action, At)
    WHERE x.TenantId = @T AND x.SourceKey LIKE N'FAKE-P-%' AND a.At IS NOT NULL;

    -- 통독: 끝낸 회차는 모든 장, 읽는 중인 회차는 앞에서부터 정한 장 수
    IF @NCh > 0
    BEGIN
        INSERT dbo.DM2_ReadingRound (UserName, RoundNo, StartedAt, CompletedAt, ClosedAt)
        SELECT p.UserName, r.RoundNo, DATEADD(day, -r.StartAgo, @Now),
               CASE WHEN r.EndAgo IS NOT NULL THEN DATEADD(day, -r.EndAgo, @Now) END, NULL
        FROM #Read r JOIN #P p ON p.Code = r.Code WHERE r.DK IS NULL OR r.DK = @DK;
        INSERT dbo.DM2_ReadingChapterRead (UserName, RoundNo, BookId, Chapter, ReadAt)
        SELECT p.UserName, r.RoundNo, c.BookId, c.Chapter,
               DATEADD(minute, CAST(CAST(c.Seq AS bigint) * DATEDIFF(minute, x.St, x.En) / x.Cnt AS int), x.St)
        FROM #Read r JOIN #P p ON p.Code = r.Code
        CROSS APPLY (SELECT DATEADD(day, -r.StartAgo, @Now) AS St, DATEADD(day, -ISNULL(r.EndAgo, 1), @Now) AS En,
                            CASE WHEN r.EndAgo IS NOT NULL THEN @NCh WHEN r.Chapters > @NCh THEN @NCh ELSE r.Chapters END AS Cnt) x
        JOIN #Ch c ON c.Seq <= x.Cnt
        WHERE r.DK IS NULL OR r.DK = @DK;
    END;

    -- 성경필사: 신약 앞에서부터 정한 % 만큼, 마지막 절을 쓴 날 = 며칠 전(그 전 60일에 고루)
    IF @NNT > 0
        INSERT app.CopyVerse (UserName, BookId, Chapter, Verse, Translation, WrittenAt)
        SELECT p.UserName, v.BookId, v.Chapter, v.Verse, 'KRV',
               DATEADD(minute, -CAST(CAST(x.Cnt - v.Seq AS bigint) * 86400 / x.Cnt AS int), DATEADD(day, -c.EndAgo, @Now))
        FROM #Copy c JOIN #P p ON p.Code = c.Code
        CROSS APPLY (SELECT CASE WHEN c.Pct >= 100 THEN @NNT ELSE @NNT * c.Pct / 100 END AS Cnt) x
        JOIN #NT v ON v.Seq <= x.Cnt
        WHERE c.DK IS NULL OR c.DK = @DK;

    -- 365축복기도: 마지막 날까지 며칠 연속
    INSERT app.Prayer365Log (TenantId, UserName, PrayDate, MonthDay, PrayedUtc)
    SELECT @T, p.UserName, d.D, RIGHT('0' + CAST(MONTH(d.D) AS varchar(2)), 2) + RIGHT('0' + CAST(DAY(d.D) AS varchar(2)), 2), DATEADD(hour, -2, CAST(d.D AS datetime2(3)))
    FROM #Pray r JOIN #P p ON p.Code = r.Code
    CROSS APPLY (SELECT DATEADD(day, -(r.EndAgo + n.I), @Today) AS D FROM #Num n WHERE n.I < r.Days) d
    WHERE r.DK IS NULL OR r.DK = @DK;

    -- 가족팀 · 친구팀(구성원이 이 부서에 다 있는 팀만, 방장 = 첫 구성원), 보호 관계(가족팀 학부모 → 학생)
    DELETE FROM #TeamT;
    INSERT #TeamT (TeamNo, TeamType) SELECT t.TeamNo, t.TeamType FROM #Team t
    WHERE NOT EXISTS (SELECT 1 FROM #TeamMem m WHERE m.TeamNo = t.TeamNo AND NOT EXISTS (SELECT 1 FROM #P p WHERE p.Code = m.Code AND p.Pending = 0));
    UPDATE t SET TeamName = LEFT(CASE WHEN t.TeamType = 'FAMILY' THEN a.Name + N'네 가족' ELSE a.Name + N' · ' + b.Name + N' 친구팀' END, 50), TeamId = NULL
    FROM #TeamT t
    JOIN #TeamMem ma ON ma.TeamNo = t.TeamNo AND ma.SortNo = 1 JOIN #P a ON a.Code = ma.Code
    LEFT JOIN #TeamMem mb ON mb.TeamNo = t.TeamNo AND mb.SortNo = 2 LEFT JOIN #P b ON b.Code = mb.Code;
    INSERT dbo.DM2_FamilyTeam (TenantId, TeamName, IsActive, Memo, InsertDT, UpdateDT, AwardKey, CreatorUserName, TeamType)
    SELECT @T, t.TeamName, 1, NULL, '2026-01-10T00:00:00', '2026-01-10T00:00:00', NULL, p.UserName, t.TeamType
    FROM #TeamT t JOIN #TeamMem m ON m.TeamNo = t.TeamNo AND m.IsCreator = 1 JOIN #P p ON p.Code = m.Code;
    UPDATE t SET TeamId = x.FamilyTeamId FROM #TeamT t
    JOIN #TeamMem m ON m.TeamNo = t.TeamNo AND m.IsCreator = 1 JOIN #P p ON p.Code = m.Code
    JOIN dbo.DM2_FamilyTeam x ON x.TenantId = @T AND x.TeamName = t.TeamName AND x.CreatorUserName = p.UserName;
    INSERT dbo.DM2_FamilyMember (TenantId, FamilyTeamId, UserName, RoleCode, SortNo, IsActive, InsertDT, UpdateDT, RelationCode, RelationLabel)
    SELECT @T, t.TeamId, p.UserName, m.Rel, m.SortNo, 1, '2026-01-10T00:00:00', '2026-01-10T00:00:00', 9, NULL
    FROM #TeamMem m JOIN #TeamT t ON t.TeamNo = m.TeamNo JOIN #P p ON p.Code = m.Code;
    INSERT app.GuardianLink (TenantId, GuardianUserName, StudentUserName, CreatedUtc, CreatedByUserName)
    SELECT @T, g.UserName, s.UserName, '2026-01-10T00:00:00', @Marker
    FROM #TeamT t
    JOIN #TeamMem mg ON mg.TeamNo = t.TeamNo AND mg.Rel > 0 JOIN #P g ON g.Code = mg.Code
    JOIN #TeamMem ms ON ms.TeamNo = t.TeamNo AND ms.Rel = 0 JOIN #P s ON s.Code = ms.Code
    WHERE t.TeamType = 'FAMILY';

    -- 영아부 쪽지: s01 안 읽은 3통(담임 1:1 · 부서 단체 · 응원) · t01 보낸 4통(2통 읽음, 2통 안 읽음 = 취소 가능) · p01 29일 · 31일 된 쪽지
    IF @DK = 1 AND EXISTS (SELECT 1 FROM #P WHERE Code = 't01')
    BEGIN
        INSERT app.Message (Kind, SenderUserName, SenderTenantId, SenderLabel, RecipientUserName, Body, SentUtc, ReadUtc, SenderDeleted, RecipientDeleted)
        SELECT 'dm', t.UserName, @T, @DName, r.UserName, x.Body, DATEADD(minute, x.Ago, @Now), CASE WHEN x.IsRead = 1 THEN DATEADD(minute, x.Ago + 30, @Now) END, 0, 0
        FROM #P t CROSS JOIN (VALUES ('s01', N'이번 주 암송 잘 하고 있어요? 주일에 만나요!', -60, 0),
                                     ('s02', N'오늘 말씀 미션 멋졌어요.', -300, 1), ('s03', N'다음 주에 성경책 꼭 챙겨 와요.', -290, 1),
                                     ('s04', N'요즘 기도 미션을 꾸준히 하네요!', -120, 0), ('s05', N'감기는 다 나았어요?', -110, 0),
                                     ('p01', N'아이가 요즘 말씀을 잘 외워요. (29일 전)', -29 * 1440, 1),
                                     ('p01', N'31일 지난 쪽지 - 자동 삭제되면 안 보여야 해요.', -31 * 1440, 1)) x(Code, Body, Ago, IsRead)
        JOIN #P r ON r.Code = x.Code
        WHERE t.Code = 't01';
        INSERT app.Message (Kind, SenderUserName, SenderTenantId, SenderLabel, Body, SentUtc, SenderDeleted, RecipientDeleted)
        SELECT 'broadcast', UserName, @T, @DName, N'부서 공지: 이번 주일은 성탄 준비 찬양 연습이 있어요.', DATEADD(minute, -30, @Now), 0, 0 FROM #P WHERE Code = 't01';
        SET @Mid = SCOPE_IDENTITY();
        INSERT app.MessageTarget (MessageId, TenantId) VALUES (@Mid, @T);
        INSERT app.Message (Kind, Topic, CheerDay, SenderUserName, SenderTenantId, SenderLabel, RecipientUserName, Body, SentUtc, SenderDeleted, RecipientDeleted)
        SELECT 'cheer', 'mission', DATEADD(day, -1, @Today), a.UserName, @T, @DName, b.UserName, N'오늘도 미션 화이팅!', DATEADD(minute, -20, @Now), 0, 0
        FROM #P a JOIN #P b ON b.Code = 's01' WHERE a.Code = 's02';
    END;

    -- 청년부 응원: s01 은 오늘 s03 에게 이미 응원함 · s02 는 응원 2통 받음(안 읽음)
    IF @DK = 8
    BEGIN
        INSERT app.Message (Kind, Topic, CheerDay, SenderUserName, SenderTenantId, SenderLabel, RecipientUserName, Body, SentUtc, SenderDeleted, RecipientDeleted)
        SELECT 'cheer', x.Topic, DATEADD(day, x.DayAgo, @Today), a.UserName, @T, @DName, b.UserName, x.Body, DATEADD(minute, x.Ago, @Now), 0, 0
        FROM (VALUES ('s01', 's03', 'reading', 0, N'통독 꾸준히 하는 모습 멋져요!', 5),
                     ('s04', 's02', 'copy', -1, N'필사 응원해요!', -90),
                     ('s05', 's02', 'prayer365', -1, N'365축복기도 함께해요!', -60)) x(FromCode, ToCode, Topic, DayAgo, Body, Ago)
        JOIN #P a ON a.Code = x.FromCode JOIN #P b ON b.Code = x.ToCode;
    END;

    -- 고등부 진급 신청(→ 청년부) 대기 2건. 신청한 사람 = 그 부서 관리자 계정
    IF @DK = 7
        INSERT app.PromotionRequest (UserName, SourceTenantId, TargetTenantId, Status, RequestedUtc, RequestedByUserName)
        SELECT p.UserName, @T, y.Id, 'Pending', DATEADD(hour, -5, @Now), @Slug + N'-admin'
        FROM #Promo x JOIN #P p ON p.Code = x.Code AND x.DK = @DK
        CROSS APPLY (SELECT TOP 1 Id FROM app.Tenant WHERE IsLobby = 0 AND Name LIKE N'%청년부%' ORDER BY Id) y;

    SET @Ord += 1;
    SET @T = (SELECT MIN(Id) FROM app.Tenant WHERE IsLobby = 0 AND Id > @T);
END;

-- ── 3. 부서를 넘는 가족팀(장년부 엄마 p05 + 유년부 s18 + 영아부 s18 · s17(가장 어린 부서의 아이가 둘이라야 주인공을 고른다), 팀 줄은 영아부, 주인공 = 영아부 아이) ──
DECLARE @TA int, @TY int, @TJ int, @SA nvarchar(200), @SY nvarchar(200), @SJ nvarchar(200), @FT int;
SELECT TOP 1 @TA = Id, @SA = LOWER(Slug) FROM app.Tenant WHERE IsLobby = 0 AND Name LIKE N'%영아부%' ORDER BY Id;
SELECT TOP 1 @TY = Id, @SY = LOWER(Slug) FROM app.Tenant WHERE IsLobby = 0 AND Name LIKE N'%유년부%' ORDER BY Id;
SELECT TOP 1 @TJ = Id, @SJ = LOWER(Slug) FROM app.Tenant WHERE IsLobby = 0 AND Name LIKE N'%장년부%' ORDER BY Id;
IF @TA IS NOT NULL AND @TY IS NOT NULL AND @TJ IS NOT NULL
   AND (SELECT COUNT(*) FROM [Identity].[User] WHERE UserName IN (@SJ + N'-p05', @SY + N'-s18', @SA + N'-s18', @SA + N'-s17')) = 4
BEGIN
    INSERT dbo.DM2_FamilyTeam (TenantId, TeamName, IsActive, Memo, InsertDT, UpdateDT, AwardKey, CreatorUserName, TeamType, HeroUserName)
    SELECT @TA, LEFT(u.FirstName + N'네 가족(부서 넘는 팀)', 50), 1, NULL, '2026-02-01T00:00:00', '2026-02-01T00:00:00', NULL, u.UserName, 'FAMILY', @SA + N'-s18'
    FROM [Identity].[User] u WHERE u.UserName = @SJ + N'-p05';
    SET @FT = SCOPE_IDENTITY();
    INSERT dbo.DM2_FamilyMember (TenantId, FamilyTeamId, UserName, RoleCode, SortNo, IsActive, InsertDT, UpdateDT, RelationCode, RelationLabel)
    SELECT @TA, @FT, x.UserName, x.Rel, x.SortNo, 1, '2026-02-01T00:00:00', '2026-02-01T00:00:00', 9, NULL
    FROM (VALUES (@SJ + N'-p05', 1, 1), (@SA + N'-s18', 0, 2), (@SY + N'-s18', 0, 3), (@SA + N'-s17', 0, 4)) x(UserName, Rel, SortNo);
END;

SET @Step = N'1 넣은 뒤';
{COUNTS}
-- ── 4. 부서마다 넣은 수(비밀번호 모두 1234) ──
SELECT N'2 부서별' AS [단계], t.Name AS [부서],
       (SELECT COUNT(*) FROM [Identity].[User] u WHERE u.UserName LIKE LOWER(t.Slug) + N'-s%' AND u.Email LIKE N'%@{EMAIL_DOMAIN}') AS [학생],
       (SELECT COUNT(*) FROM [Identity].[User] u WHERE u.UserName LIKE LOWER(t.Slug) + N'-t%' AND u.Email LIKE N'%@{EMAIL_DOMAIN}') AS [선생님],
       (SELECT COUNT(*) FROM [Identity].[User] u WHERE u.UserName LIKE LOWER(t.Slug) + N'-p%' AND u.Email LIKE N'%@{EMAIL_DOMAIN}') AS [학부모],
       (SELECT COUNT(*) FROM dbo.DM2_FamilyTeam f WHERE f.TenantId = t.Id AND f.CreatorUserName LIKE N'%-%') AS [팀]
FROM app.Tenant t WHERE t.IsLobby = 0 ORDER BY t.Id;

ALTER SECURITY POLICY sec.TenantIsolation WITH (STATE = ON);
IF @Commit = 1
BEGIN
    COMMIT;
    SELECT N'끝: 저장했습니다.' AS [결과];
END
ELSE
BEGIN
    ROLLBACK;
    SELECT N'끝: 되돌렸습니다(저장 안 함).' AS [결과];
END;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK;
    THROW;
END CATCH;
"""


# SQL Studio(site4now 웹 도구)는 한글 · BOM 이 든 파일을 읽지 못한다(2026-11-14 확인) — 예전 migrate-*.sql 처럼 ASCII 만 쓴다.
# 한글 값은 CAST(0x<UTF-16LE> AS nvarchar(100)) 로, 안내 문구 · 열 이름은 영어로, 한글 주석은 지운다.
ENGLISH = {
    "N'0 넣기 전'": "N'0 before'", "N'1 넣은 뒤'": "N'1 after insert'", "N'2 부서별'": "N'2 per dept'",
    "N'가짜 데이터가 이미 있습니다. 먼저 완전 초기화를 실행하세요.'": "N'Fake data already exists. Run the full reset first.'",
    "N'Identity.Role 에 Basic 이 없습니다. 알려 주세요.'": "N'Identity.Role has no Basic. Stop and report.'",
    "N'가짜 아이디가 이미 있는 계정과 겹칩니다. 알려 주세요.'": "N'A fake user name already exists. Stop and report.'",
    "N'끝: 저장했습니다.'": "N'DONE: saved.'",
    "N'끝: 되돌렸습니다(저장 안 함).'": "N'DONE: rolled back (not saved).'",
}
ALIASES = {"단계": "Step", "계정": "Accounts", "소속": "Memberships", "명부": "Roster", "반 배정": "ClassMembers",
           "출석": "Attendance", "미션 기록": "MissionRows", "팀": "Teams", "통독 회차": "ReadingRounds", "필사 절": "CopyVerses",
           "기도": "Prayer365", "쪽지": "Messages", "신청": "Signups", "진급 신청": "Promotions",
           "부서": "Dept", "선생님": "Teachers", "학생": "Students", "학부모": "Parents", "결과": "Result"}


def asciify(sql: str, title: str) -> str:
    import re
    for k, v in ENGLISH.items():
        sql = sql.replace(k, v)
    sql = re.sub(r"\[([^\]\x00-\x7f][^\]]*)\]", lambda m: "[" + ALIASES[m.group(1)] + "]", sql)
    def lit(m):
        s = m.group(1).replace("''", "'")
        if all(ord(ch) < 128 for ch in s):
            return m.group(0)
        return "CAST(0x" + s.encode("utf-16-le").hex().upper() + " AS nvarchar(100))"
    sql = re.sub(r"(?<![A-Za-z0-9_'])N'((?:[^']|'')*)'", lit, sql)
    out = []
    for line in sql.split("\n"):
        i = line.find("--")
        if i >= 0 and any(ord(ch) >= 128 for ch in line[i:]):
            line = line[:i].rstrip()
            if not line:
                continue
        out.append(line)
    sql = "\n".join(out)
    bad = [l for l in sql.split("\n") if any(ord(ch) >= 128 for ch in l)]
    assert not bad, bad[:3]
    return title + sql


TITLES = {
    "fake-create.sql": """-- fake-create.sql : FAKE TEST DATA FOR TEST SCENARIOS (generated by tools/sql/gen-fake-seed.py, 2026-12-04)
-- Deletes nothing. Classes, admin accounts and hand-entered members are kept.
-- Per department (same shape everywhere): students s01 ~ s20, one teacher per class (t01 ~, max 6), parents p01 ~ p06,
-- all with accounts (password 1234), plus a focus case per department (messages, attendance, copy, birthdays, points,
-- reading, signups, cheers, 365 prayer + a cross-department family team). Scenarios: app.TestScenario.
-- Undo: platform full reset (/platform/reset).
""",
}

POLICY_OFF = "-- tenant isolation policy off only inside this transaction (back on before the end; a rollback also restores it)\nALTER SECURITY POLICY sec.TenantIsolation WITH (STATE = OFF);\n"
POLICY_ON = "ALTER SECURITY POLICY sec.TenantIsolation WITH (STATE = ON);\n"


def ssms(sql: str) -> str:
    """PC 의 SSMS 용: 이 연결에만 PlatformScope 를 켠다(SQL Studio 는 이 프로시저를 막는다)."""
    assert POLICY_OFF in sql and POLICY_ON in sql
    sql = sql.replace(POLICY_OFF, "")
    sql = sql.replace("BEGIN TRY\n", "EXEC sp_set_session_context N'PlatformScope', 1;   -- tenant isolation is crossed only on this connection\nBEGIN TRY\n", 1)
    sql = sql.replace(POLICY_ON, "")
    return sql + "EXEC sp_set_session_context N'PlatformScope', NULL;\n"


def app(sql: str) -> str:
    """앱 시험 도구(/test-tools/data)용: 시스템 연결이 PlatformScope 를 이미 켠다. 저장 여부 · 기준 날짜는 매개변수."""
    sql = sql.replace(POLICY_OFF, "").replace(POLICY_ON, "")
    for old, new in (("DECLARE @Commit bit = 0;", "DECLARE @Commit bit = @pCommit;"), (f"DECLARE @Today date = '{TODAY}';", "DECLARE @Today date = @pToday;")):
        assert old in sql or "@Today" not in sql, old
        sql = sql.replace(old, new)
    if "@pToday" not in sql:
        sql = sql.replace("DECLARE @Commit bit = @pCommit;", "DECLARE @Commit bit = @pCommit;   -- @pToday is not used here\nDECLARE @Unused date = @pToday;")
    return sql


SSMS_NOTE = "-- For SSMS on the PC (SQL Studio on sql.site4now.net blocks session settings). Set @Commit = 1 to save.\n"
APP_NOTE = "-- Embedded in the web app: run by /test-tools/data (TestToolsService). Parameters: @pCommit bit, @pToday date.\n"
WEB = os.path.normpath(os.path.join(HERE, "..", "..", "src", "ChallengeBible.Web", "TestTools"))

if __name__ == "__main__":
    os.makedirs(WEB, exist_ok=True)
    for name, body in (("fake-create.sql", create_sql()),):
        for folder, flavor, note in ((HERE, ssms, SSMS_NOTE), (WEB, app, APP_NOTE)):
            with open(os.path.join(folder, name), "w", encoding="ascii", newline="\r\n") as f:
                f.write(asciify(flavor(body), TITLES[name] + note))
            print("wrote", os.path.relpath(os.path.join(folder, name), os.path.join(HERE, "..", "..")))
