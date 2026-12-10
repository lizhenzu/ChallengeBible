# 새 대화(영상 3)에 붙여 넣을 지시서

```
도전!!!성경미션 사용법 영상 3(가족팀 · 친구팀)을 새로 만든다. 먼저 저장소의 docs/video/tools/HANDOFF.md(특히 8장 「새 디자인」)와 docs/video/tools/NEW_SESSION_PROMPT_영상3.md 를 끝까지 읽고 따른다. 브랜치는 ccr-f72a8099-nge9ja (docs/video/ 아래에 대본 · 도구가 있다). 영상 2는 다른 대화에서 계속하니 건드리지 않는다.

[목표]
- 영상 3: 가족팀 · 친구팀 — 만들기 · 초대 · 수락(참여) · 팀 화면 · 팀 선물을 친절하게 자세히
- 순서: 구성안 PPT → 사용자 검토 · 확정 → TypeCast 문장 파일 → (사용자 PC에서 음성 생성) → 영상 → 맨 마지막 배경 음악

[PPT 디자인 — 영상 2와 똑같이, 내용만 바꾼다]
- 영상 2 PPT 도구를 그대로 복사해 쓴다: docs/video/tools/ppt_build_v3.js(PPT 만들기) · ppt_gen_assets_v3.js(실제 앱 화면 캡처) · VideoDump.cs.txt(화면 저장). 장면 내용은 ppt_content_video2.js 형식(장면 id · kind · chip · head · steps · lines)으로 ppt_content_video3.js 를 새로 만든다
- 디자인(확정): 아이보리 배경, 오른쪽 베이지 면 + 아이폰 틀 안에 실제 앱 화면 + 빨간 강조 테두리. 왼쪽은 위에서 아래로 ① 작은 로고 「도전!!!성경말씀」 ② 제품 이름 「도전!!!성경미션」 크게 ③ 키워드 칩 2개 ④ 세로 타임라인(완료 체크 · 지금 굵은 버건디 · 대기 회색) ⑤ 나레이션 아주 작게. 가장자리 액자 선 없음
- 장면 종류: 제목 · 목차 · 대표장(가운데 큰 글자, 양옆 선 없음) · 단계별 화면(단계마다 슬라이드 1장) · 요약
- 폰 화면은 임시 그림 금지 — 반드시 실제 앱 화면(시험 데이터로 저장). 빨간 테두리는 그 단계 문장이 가리키는 곳에 정확히(단계 순서와 테두리 위치가 어긋나지 않게 장마다 확인)
- 낭독 용어: 「눌러요」(「클릭」 · 「그래프」 쓰지 않음), 「도전 성경미션」으로 읽음(느낌표 없음), 점수 숫자는 말하지 않음, 버튼 이름은 화면 글자 그대로 「」, 영상 길이는 장면당 문장 1~3개(문장 1개 = 단계 1개)

[실제 앱 화면 만드는 법(이 클라우드 환경)]
1. apt-get install -y dotnet-sdk-10.0
2. git worktree add <폴더> origin/main (최신 소스·CSS), 그 폴더의 global.json 삭제, DOTNET_ROLL_FORWARD=Major
3. docs/video/tools/VideoDump.cs.txt 를 tests/ChallengeBible.Tests/Web/VideoDump.cs 로 복사 → 팀 화면 장면을 추가 → CB_SCREENS_DIR 를 주고 dotnet test --filter "FullyQualifiedName~VideoDump"
4. 팀 관련 화면 코드: src/ChallengeBible.Web/Pages/Mission/ 의 FamilyTeam · FamilyInvite · FamilyJoin · TeamGift · _TeamMine · _TeamOthers · _TeamGiftCard · GiftBoard, 개념 문서 docs/concept/03 · 04 (가족팀 · 친구팀 용어와 규칙을 먼저 읽을 것)
5. 캡처: SC(화면 HTML 폴더) · WWW(wwwroot) · OUT(출력)을 환경 변수로 주고 ppt_gen_assets_v3.js 실행 → CONTENT · OUT 을 주고 ppt_build_v3.js 실행. NODE_PATH=/opt/node-tools/node_modules(playwright) + pptxgenjs · pretendard 를 별도 폴더에 npm i, OTF 를 ~/.fonts 에 복사
6. PPT 확인: soffice --headless --convert-to pdf → pdftoppm 으로 그림(장 수가 많으면 한 장에 15개씩 모아서 확인). 큰 pptx 는 저장소에 올리지 말고 SendUserFile 로 전달

[할 일 순서]
1. 영상 3 구성안 질문: 사용자에게 한 번에 하나씩 묻는다(누구에게 보여 주나 · 길이 · 가족팀과 친구팀을 나눌지 · 팀 선물 범위 · 화면 순서). 추천을 먼저 말하고 선택지는 2~3개
2. 팀 화면 장면 목록 초안(만들기 → 초대 → 수락 → 팀 화면 → 팀 선물)을 표로 보여 주고 확정
3. 시험 데이터에 팀 장면을 추가해 화면 저장 → PPT 만들기 → 사용자 검토 → 수정은 사용자가 「고쳐」라고 할 때까지 모아 두기만 한다
4. 확정 후 tts/lines_video3.csv(형식: file,text 파일명 m장면번호_문장번호.mp3) 와 안내 작성. 사용자 PC에서 typecast_make.py 로 생성(속도 1.0, 목소리는 영상 2와 같게, voice_id 는 사용자와 정함)
5. make_timeline.py → video_render.js → assemble_video.py 로 영상 만들기, 속도는 사용자와 정함(영상 2는 1.2배속). 마지막에 배경 음악

[사용자 선호]
- 한국어, 핵심만 짧게, 휴대폰으로 확인. 질문은 하나씩. 「기억만 해」 · 「하라고 할 때까지 하지 마」라고 하면 아무것도 고치지 않고 수정 목록에만 모은다. 커밋 · 푸시도 그때는 하지 않는다
- 작업 시작 전에 먼저 묻는다(모델 추천 포함). 「만들어줘」 · 「고쳐」처럼 분명히 시키면 바로 한다
- 키 · 비밀번호는 채팅에 받지 않는다. 만든 도구 · 문서는 docs/video/tools/ 에 커밋하고 푸시한다
- 폰 안 앱 화면은 건드리지 않는다. 주황 · 붉은 면이 많은 것은 싫어함. 깔끔하고 고급스러운 스타일
```
