# -*- coding: utf-8 -*-
"""
테스트 시나리오 표(app.TestScenario) 만들기 · 기본 시나리오 SQL 생성기(2026-12-04 사용자 "시나리오는 표에 넣고 화면이 동적으로").

만드는 파일: tools/sql/migrate-test-scenario.sql — 플랫폼 「SQL 실행」 화면용(COMMIT · BEGIN TRAN · GO 없음, 여러 번 실행해도 안전).
  1) 표가 없으면 만든다(EF 마이그레이션 20261204100932_TestScenario 와 같음)
  2) 표가 비어 있으면 기본 시나리오를 넣는다(부서는 이름으로 찾음: 영아부 · 유아부 …, 계정 = 부서 주소 + "-" + 코드)
시나리오를 바꾸거나 더할 때는 이 표를 SQL 로 고친다(가). 가짜 계정은 tools/sql/gen-fake-seed.py 가 만든다.
코드 admin = 그 부서의 진짜 관리자 계정({slug}-admin) — 테스트 로그인에서 비밀번호를 묻는다(플랫폼 관리자는 가장으로).

다시 만들기:  python tools/sql/gen-test-scenario.py
"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
MIGRATION = "20261204100932_TestScenario"
DEPTS = {1: "영아부", 2: "유아부", 3: "유치부", 4: "유년부", 5: "초등부", 6: "중등부", 7: "고등부", 8: "청년부", 9: "장년부"}

# (부서, 번호, 주제(부서 첫 줄이 칩 아래 제목), 제목, 계정 코드, 누구, 화면, 확인할 것)
SCENARIOS = [
    (1, 1, "쪽지", "안 읽은 쪽지 3통", "s01", "학생 s01", "홈 › 쪽지함", "빨간 숫자 3 · 선생님 1:1 · 부서 공지 · 응원 1통"),
    (1, 2, "쪽지", "보낸 쪽지 · 읽음 · 취소", "t01", "담임 t01", "쪽지함 › 보낸 쪽지", "4통 중 2통 읽음 · 안 읽은 쪽지 「보내기 취소」 · 쓰기 › 반 전체"),
    (1, 3, "쪽지", "30일 지난 쪽지 자동 삭제", "p01", "학부모 p01", "쪽지함 › 담임 대화", "29일 된 쪽지는 보이고 31일 된 쪽지는 없음"),
    (2, 4, "출석", "주일 출석 체크", "t01", "담임 t01", "출석", "이번 주일 체크 · 3주 결석 아이 2명 표시"),
    (2, 5, "출석", "반 미배정", "admin", "어드민", "관리 › 반 미배정", "미배정 2명 → 반에 넣기 · 출석 통계"),
    (3, 6, "성경필사", "신약 완필", "s01", "학생 s01", "성경필사", "신약 완필 · 완필 선물 고르기 창"),
    (3, 7, "성경필사", "이어 쓰기", "s02", "학생 s02", "성경필사 › 쓰기", "신약 50% · 이어 쓰기 · 절 진도"),
    (4, 8, "생일 · 선물", "생일자 보기", "admin", "어드민", "생일자 보기", "12월 생일 6명(12/1 지남) · 지난달 11/14 · 다음 달 1/3 · 생일 없음 1명"),
    (4, 9, "생일 · 선물", "생일 선물 창", "s05", "학생 s05(생일 3일 뒤)", "홈", "생일 선물 고르기 창이 뜨나"),
    (4, 10, "생일 · 선물", "선물 처리(구매)", "admin", "어드민", "선물 처리(구매)", "고른 선물 3 · 구매 1 · 전달 1 — 상태 바꾸기"),
    (5, 11, "성경미션 · 선물 점수 · 가족팀", "점수 상한", "s01", "학생 s01(2,350점)", "성경미션 홈", "「올해는 2,000점까지」 · 쓸 수 있는 점수"),
    (5, 12, "성경미션 · 선물 점수 · 가족팀", "100점 바로 아래", "s02", "학생 s02(99점)", "홈", "선물 고르기 창 없음"),
    (5, 13, "성경미션 · 선물 점수 · 가족팀", "100점 첫 선물", "s03", "학생 s03(100점)", "홈", "첫 선물 고르기 창"),
    (5, 14, "성경미션 · 선물 점수 · 가족팀", "가족팀 1,000점 직전", "p01", "학부모 p01(가족팀 990점)", "팀보기", "1,000점 바로 아래 · 오늘 미션 하면 축하 팝업"),
    (6, 15, "성경통독", "완독 선물", "s01", "학생 s01(5일 전 완독)", "성경통독", "완독 선물 고르기 · 2독 시작"),
    (6, 16, "성경통독", "선물 기한 지남", "s02", "학생 s02(40일 전 완독)", "성경통독", "선물 기한(30일) 지남 안내"),
    (6, 17, "성경통독", "참여자 현황", "t01", "담임 t01", "성경통독 › 참여자 현황", "진도율 순 · 최근 순 · 격자 보기"),
    (7, 18, "할 일 · 신청", "할 일", "admin", "어드민", "할 일", "참여 신청 3 · 진급 신청 2 · 미배정 1 · 승인하면 줄어드나"),
    (7, 19, "할 일 · 신청", "승인 대기", "s20", "학생 s20(신청 대기)", "첫 화면", "「승인 기다리는 중」 안내"),
    (8, 20, "응원", "응원 보내기", "s01", "청년 s01", "성경통독 · 성경필사 · 365축복기도 참여자", "응원하기 → 아래 창 → 보내기 → 「응원함 ✓」(s03 은 오늘 이미 응원함)"),
    (8, 21, "응원", "응원 받기", "s02", "청년 s02(응원 2통)", "쪽지함", "응원 쪽지 2통 · 「답장 응원」"),
    (9, 22, "365축복기도 · 부서 넘는 가족팀", "365축복기도 연속", "p01", "어른 p01", "365축복기도", "오늘 기도함 · 연속 12일 · 참여자 목록"),
    (9, 23, "365축복기도 · 부서 넘는 가족팀", "부서 넘는 가족팀", "p05", "엄마 p05(유년부 · 영아부 아이)", "팀보기", "확인5 · ★주인공 = 영아부 아이 · 부서 칩 · 「시상은 주인공(영아부)에게」"),
    (5, 25, "성경미션 · 선물 점수 · 가족팀", "확인6 · 줄마다 응원하기", "s10", "학생 s10(가족팀)", "성경미션 › 팀보기", "가족 줄마다 「응원하기」 버튼 · 누르면 아래 창 · 보내면 「응원함 ✓」"),
    (9, 26, "365축복기도 · 부서 넘는 가족팀", "확인7 · 주인공 정하기(방장)", "p05", "엄마 p05(방장)", "가족팀 › 초대 화면 맨 아래", "팀원 초대하기 › 맨 아래 「주인공 정하기 방장만」 · 영아부 아이 둘(허경빈 ★ · 다른 아이 「주인공으로」)"),
    (4, 24, "생일 · 선물", "부서 넘는 가족팀(아이)", "s18", "유년부 아이 s18(장년부 엄마 팀)", "팀보기", "영아부 팀보기로 안내 · 함께 보이나"),
]


def q(v: str) -> str:
    return "N''" + v.replace("'", "''''") + "''"   # EXEC 문자열 안의 N'...'


def build() -> str:
    rows = ",\n            ".join(
        f"({dk}, {no}, {q(topic)}, {q(title)}, ''{code}'', {q(who)}, {q(screen)}, {q(check)})"
        for dk, no, topic, title, code, who, screen, check in SCENARIOS)
    kind = " ".join(f"WHEN t.[Name] LIKE N''%{n}%'' THEN {k}" for k, n in DEPTS.items())
    return f"""-- migrate-test-scenario.sql : 테스트 시나리오 표(app.TestScenario) + 기본 시나리오 {len(SCENARIOS)}개 (생성기 tools/sql/gen-test-scenario.py, 2026-12-04)
-- 플랫폼 「SQL 실행」 화면용: COMMIT · BEGIN TRAN · GO 없음(화면이 묶어서 저장/되돌림). 여러 번 실행해도 안전.
-- 표가 이미 있고 줄이 있으면 아무것도 넣지 않는다. 확인 SELECT 는 저장 뒤 따로 실행: SELECT * FROM app.TestScenario ORDER BY TenantId, No
IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'{MIGRATION}')
    CREATE TABLE [app].[TestScenario] (
        [Id] int NOT NULL IDENTITY,
        [No] int NOT NULL,
        [TenantId] int NOT NULL,
        [Topic] nvarchar(50) NOT NULL,
        [Title] nvarchar(100) NOT NULL,
        [UserName] nvarchar(256) NOT NULL,
        [Who] nvarchar(100) NULL,
        [Screen] nvarchar(200) NULL,
        [CheckText] nvarchar(500) NULL,
        [IsActive] bit NOT NULL,
        CONSTRAINT [PK_TestScenario] PRIMARY KEY ([Id])
    );
IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'{MIGRATION}')
    EXEC(N'CREATE INDEX [IX_TestScenario_TenantId_No] ON [app].[TestScenario] ([TenantId], [No])');
IF NOT EXISTS (SELECT 1 FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'{MIGRATION}')
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion]) VALUES (N'{MIGRATION}', N'9.0.10');
-- 기본 시나리오(표가 비어 있을 때만). 계정 = 부서 주소(소문자) + "-" + 코드, admin = 그 부서의 진짜 관리자 계정
EXEC(N'IF NOT EXISTS (SELECT 1 FROM [app].[TestScenario])
    INSERT INTO [app].[TestScenario] ([No], [TenantId], [Topic], [Title], [UserName], [Who], [Screen], [CheckText], [IsActive])
    SELECT s.[No], t.[Id], s.[Topic], s.[Title], LOWER(t.[Slug]) + N''-'' + s.[Code], s.[Who], s.[Screen], s.[CheckText], 1
    FROM (VALUES
            {rows}
         ) s([Dk], [No], [Topic], [Title], [Code], [Who], [Screen], [CheckText])
    CROSS APPLY (SELECT TOP 1 t.[Id], t.[Slug] FROM [app].[Tenant] t
                 WHERE t.[IsLobby] = 0 AND CASE {kind} ELSE 0 END = s.[Dk] ORDER BY t.[Id]) t');
"""


if __name__ == "__main__":
    path = os.path.join(HERE, "migrate-test-scenario.sql")
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(build())
    print("wrote", os.path.relpath(path, os.path.join(HERE, "..", "..")))
