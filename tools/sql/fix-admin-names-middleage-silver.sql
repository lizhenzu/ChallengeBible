-- fix-admin-names-middleage-silver.sql : 중년부 · 실버부 부서 관리자 이름 바로잡기(2026-12-17 사용자)
-- 문제: 처음 만든 SQL 이 영아부 관리자의 성 칸(영아부)을 그대로 두고 이름 칸 끝 글자만 바꿔서 「영아부관리년」 · 「영아부관리실」 이 됐다.
-- 고침: 다른 부서처럼 성 칸 = 부서 이름, 이름 칸 = 「관리자」 → 「중년부관리자」 · 「실버부관리자」. 명부(app.Person)의 이름도 같이.
-- 건드리는 것: 이 두 계정(jamsil-middleage-admin · jamsil-silver-admin)의 이름 칸뿐. 아이디 · 이메일 · 비밀번호 · 권한 · 소속은 그대로.
-- 여러 번 실행해도 같은 결과.
UPDATE u SET LastName = N'중년부', FirstName = (SELECT FirstName FROM [Identity].[User] WHERE NormalizedUserName = 'JAMSIL-INFANT-ADMIN')
FROM [Identity].[User] u WHERE u.NormalizedUserName = 'JAMSIL-MIDDLEAGE-ADMIN';
UPDATE u SET LastName = N'실버부', FirstName = (SELECT FirstName FROM [Identity].[User] WHERE NormalizedUserName = 'JAMSIL-INFANT-ADMIN')
FROM [Identity].[User] u WHERE u.NormalizedUserName = 'JAMSIL-SILVER-ADMIN';
UPDATE p SET Name = ISNULL(u.LastName, N'') + ISNULL(u.FirstName, N'')
FROM app.Person p JOIN [Identity].[User] u ON u.Id = p.UserId
WHERE u.NormalizedUserName IN ('JAMSIL-MIDDLEAGE-ADMIN', 'JAMSIL-SILVER-ADMIN');
SELECT u.UserName AS 아이디, ISNULL(u.LastName, N'') + ISNULL(u.FirstName, N'') AS 이름, p.Name AS 명부이름
FROM [Identity].[User] u LEFT JOIN app.Person p ON p.UserId = u.Id
WHERE u.NormalizedUserName IN ('JAMSIL-INFANT-ADMIN', 'JAMSIL-MIDDLEAGE-ADMIN', 'JAMSIL-SILVER-ADMIN') ORDER BY u.UserName;
