# 새 대화(교사 · 관리자 영상)에 붙여 넣을 지시서

```
도전!!!성경미션 「총무 업무(교사 및 관리자) 설명 영상」을 새로 만든다. 먼저 저장소의 docs/video/tools/HANDOFF.md(특히 8장) 와 docs/video/tools/PPT_작성표준.md 를 끝까지 읽고 그 양식 그대로 PPT를 만든다. 브랜치는 ccr-f72a8099-nge9ja (docs/video/ 아래에 대본 · 도구가 있다). 영상 2(4가지 미션) · 영상 3(가족팀 · 친구팀)은 다른 대화에서 하니 건드리지 않는다.

[목표]
- 부서 총무(교사 · 관리자)가 해야 할 업무를 처음 보는 사람도 따라 하게 보여 주는 영상. 대상은 교사 · 부서 관리자(어른)이다
- 순서: 구성안 질문 → 장면 표 확정 → PPT 검토 → TypeCast 문장 파일 → (사용자 PC에서 음성 생성) → 영상 → 맨 마지막 배경 음악
- 용어 주의: 사용자는 「총무 업무」라고 부르지만 앱 · 개념 문서에는 「총무」라는 말이 없고 「교사 · 부서 관리자(Admin)」 로 나온다. 첫 질문에서 「총무 업무」가 구체적으로 어떤 일(예: 가입 승인 · 반 배정 · 출석 · 선물 처리 · 진급 · 말씀 관리 등)인지, 영상에서 무엇이라 부를지 사용자에게 확인한다

[알아야 할 것]
- 개념 문서: docs/concept/ 02(용어집) · 03(업무 규칙) · 04(화면 흐름)를 먼저 읽는다. CLAUDE.md 용어 규칙(「홈」 · 「메인화면」 · 「생일자 보기」 · 「선물 처리(구매)」 · 「365축복기도」 등)을 어기지 않는다
- 관리 화면 코드: src/ChallengeBible.Web/Pages/Admin/ (Index · Members · Member · Teachers · Classes · Class · ClassMove · Unassigned · Promotions · Gifts · GiftOrder · GiftEdit · Awards · WeeklyWord · Content · Season · Worship · Teams · Officers 등) 와 Pages/Mission/Roster · GiftBoard · BirthdayGift 등. 어느 것이 「총무 업무」인지는 사용자와 정한다
- 관리자 계정은 절대 지우지 않는다(CLAUDE.md). 시험 데이터로 화면을 만들 때도 관리자 계정을 지우거나 비밀번호 · 역할을 바꾸지 않는다
- 화면 속 아이 이름은 샘플(예: 김철수)만 쓴다. 실제 개인정보 금지

[PPT · 영상 양식]
- PPT_작성표준.md 를 그대로 따른다(색 · 글꼴 · 장 종류 · 단계별 슬라이드 1장 · 실제 앱 화면 + 빨간 테두리 · 나레이션 아주 작게 · 액자 선 없음)
- 내용 파일은 ppt_content_video2.js 형식으로 ppt_content_교사관리자.js 를 새로 만든다. 도구는 ppt_build_v3.js · ppt_gen_assets_v3.js · VideoDump.cs.txt 를 복사해 쓴다(영상 3 방이 만든 ppt_build_video3.js 등은 참고만)
- 교사 · 관리자 화면은 로그인 역할이 달라서 시험 데이터에 교사 · 관리자 로그인 장면을 추가해 화면을 저장한다(VideoDump.cs.txt 의 SignUp · SeedMembership 사용, eunhye = 교사 + 부서 관리자)
- 낭독: 「눌러요」(「클릭」 · 「그래프」 쓰지 않음), 「도전 성경미션」으로 읽음, 점수 숫자 말하지 않음, 버튼 이름은 화면 글자 그대로 「」
- 환경(닷넷 설치 · worktree · NODE_PATH · 글꼴 · soffice)은 HANDOFF.md 5장 · 8장과 PPT_작성표준.md 8장

[할 일 순서]
1. 질문은 한 번에 하나씩, 추천을 먼저 말하고 선택지는 2~3개: 「총무 업무」 범위 → 영상을 한 편으로 할지 업무별로 나눌지 → 길이 → 화면 순서
2. 장면 표 초안을 보여 주고 확정 → 화면 저장 → PPT(15장씩 모아 점검) → 사용자 검토
3. 수정은 사용자가 「고쳐」라고 할 때까지 목록에만 모은다. 「기억만 해」 · 「하라고 할 때까지 하지 마」면 커밋 · 푸시도 하지 않는다
4. 확정 후 tts/lines_교사관리자.csv(file,text, 파일명 m장면번호_문장번호.mp3) → 사용자 PC에서 typecast_make.py(속도 1.0, 목소리 영상 2와 같게, voice_id 는 사용자와 정함)
5. make_timeline.py → video_render.js → assemble_video.py, 속도는 사용자와 정함. 마지막에 배경 음악

[사용자 선호]
- 한국어, 핵심만 짧게, 휴대폰으로 확인. 작업 시작 전에 먼저 묻는다(모델 추천 포함). 「만들어줘」 · 「고쳐」처럼 분명히 시키면 바로 한다
- 키 · 비밀번호는 채팅에 받지 않는다. 큰 pptx · mp4는 저장소에 올리지 말고 채팅으로 전달. 도구 · 문서만 docs/video/tools/ 에 커밋 · 푸시
- 푸시가 거절되면 git fetch 후 merge 해서 다시 푸시(다른 방이 같은 브랜치를 씀). 다른 방 파일은 건드리지 않는다
```
