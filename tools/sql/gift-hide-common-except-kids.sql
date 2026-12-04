-- gift-hide-common-except-kids.sql : 유년부 말고 모든 부서에서, 오늘 등록한 공통 상품 2개만 남기고 나머지 공통 상품을 숨김(2026-12-04 사용자, 실행은 사용자)
--   - 공통 상품 = app.GiftItem 중 TenantId IS NULL. 숨김 = app.GiftItemHidden 줄(부서 화면의 「숨기기」와 같다, R-276).
--   - 남길 상품 = 공통 상품 중 만든 시각(CreatedUtc)이 오늘(한국 2026-12-04, UTC 2026-12-03 15:00 이후)인 것. 아래 ①에서 2개가 맞는지 먼저 확인한다.
--   - 유년부는 건드리지 않는다. 부서가 직접 만든 상품(TenantId 값 있음)도 건드리지 않는다.
--   - 여러 번 실행해도 같은 결과(이미 숨긴 줄은 건너뜀). 관리자 계정은 건드리지 않는다.
-- @Commit = 0 으로 먼저 실행(시험 실행, 되돌림) → ① ② ③ 표 확인 → @Commit = 1 로 다시 실행.
-- PC 의 SSMS 로 실행(SQL Studio 는 세션 설정 문장을 막는다).
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET ANSI_NULLS ON; SET ANSI_PADDING ON; SET ANSI_WARNINGS ON; SET ARITHABORT ON; SET CONCAT_NULL_YIELDS_NULL ON; SET QUOTED_IDENTIFIER ON; SET NUMERIC_ROUNDABORT OFF;
EXEC sp_set_session_context N'PlatformScope', 1;

DECLARE @Commit bit = 0;
DECLARE @KidsSlug varchar(40) = 'jamsil-kids';                 -- 유년부 주소. ② 표에서 맞는지 확인(다르면 고친다)
DECLARE @TodayFromUtc datetime2(3) = '2026-12-03T15:00:00';   -- 한국 2026-12-04 00:00 (UTC). DB 현재 시각 함수는 쓰지 않는다
DECLARE @At datetime2(3) = '2026-12-04T09:00:00';             -- 숨긴 시각(UTC)

-- 남길 상품(오늘 등록한 공통 상품)
DECLARE @Keep TABLE (Id int PRIMARY KEY);
INSERT @Keep SELECT Id FROM app.GiftItem WHERE TenantId IS NULL AND CreatedUtc >= @TodayFromUtc;

-- ① 남길 상품 — 2개여야 한다
SELECT N'① 남길 상품' AS 구분, i.Id, i.Name, i.Price, i.Status, i.CreatedUtc FROM app.GiftItem i JOIN @Keep k ON k.Id = i.Id ORDER BY i.Id;

-- ② 유년부
DECLARE @KidsId int = (SELECT Id FROM app.Tenant WHERE Slug = @KidsSlug);
SELECT N'② 유년부(건드리지 않음)' AS 구분, Id, Slug, Name FROM app.Tenant WHERE Slug = @KidsSlug;

IF (SELECT COUNT(*) FROM @Keep) <> 2 OR @KidsId IS NULL
BEGIN
    RAISERROR(N'남길 상품이 2개가 아니거나 유년부 주소를 못 찾았어요. ① ② 표를 보고 고친 뒤 다시 실행하세요. (아무것도 바꾸지 않음)', 16, 1);
    RETURN;
END;

BEGIN TRANSACTION;

INSERT app.GiftItemHidden (TenantId, GiftItemId, HiddenUtc, HiddenByUserName)
SELECT t.Id, i.Id, @At, N'SQL 2026-12-04'
FROM app.Tenant t
CROSS JOIN app.GiftItem i
WHERE t.Id <> @KidsId
  AND i.TenantId IS NULL
  AND i.Id NOT IN (SELECT Id FROM @Keep)
  AND NOT EXISTS (SELECT 1 FROM app.GiftItemHidden h WHERE h.TenantId = t.Id AND h.GiftItemId = i.Id);
DECLARE @Added int = @@ROWCOUNT;

-- 오늘 등록한 2개는 혹시 숨겨져 있으면 보이게(유년부 외 부서)
DELETE h FROM app.GiftItemHidden h JOIN @Keep k ON k.Id = h.GiftItemId WHERE h.TenantId <> @KidsId;
DECLARE @Shown int = @@ROWCOUNT;

-- ③ 결과: 부서별로 보이는 공통 상품 수(판매 중). 유년부 외 부서는 2 여야 한다.
SELECT N'③ 부서별 보이는 공통 상품(판매 중)' AS 구분, t.Id, t.Slug, t.Name,
       (SELECT COUNT(*) FROM app.GiftItem i WHERE i.TenantId IS NULL AND i.Status = N'Active'
          AND NOT EXISTS (SELECT 1 FROM app.GiftItemHidden h WHERE h.TenantId = t.Id AND h.GiftItemId = i.Id)) AS 보이는수
FROM app.Tenant t ORDER BY t.Id;
SELECT @Added AS 새로_숨긴_줄, @Shown AS 다시_보이게_한_줄, @Commit AS Commit;

IF @Commit = 1 COMMIT TRANSACTION ELSE ROLLBACK TRANSACTION;
