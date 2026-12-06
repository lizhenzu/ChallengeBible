# 어른용 홍보영상 완성본(B) — 장면 단위 제작 방법

- **결과물:** `final/out/00_INTRO.mp4` ~ `34_행동유발.mp4` (35개, 1920×1080 · 30fps · 해당 장면 음성 포함 · 자막 없음). 번호 순서가 영상 순서. 사용자가 직접 이어 붙인다.
- **음성:** `tts/audio/*.mp3` 89개(대본 `tts/promo_lines_adult_v1.csv` 의 한 줄 = 파일 하나, 파일 이름 = ID). 새 문장은 사용자가 Typecast 로 만든다(`tts/typecast_promo.py`, 속도 1.0, 목소리 ID `tc_600697fd8a8ea9b977284703`). **CSV 는 쉼표가 있는 문장에 반드시 따옴표 — csv 모듈로만 고친다.**
- **장면 틀:** `final/scenes.js`(장면별 `BUILDERS` · `CAMS`), `scenes.html?s=<장면 이름>`, 개별 html(`s01_greet.html` ~ `s05_emp.html`), 공통 `common.js · common.css`, 그림 `final/stills/`, 인물 `final/assets/`.
- **장면 이름 ↔ 번호:** `build_audio.py` 의 `SCENES` 순서(s00_intro, s01_greet … n30_next). 영상 번호 = 순서.

## 다시 만들기 (작업 폴더는 `docs/video/promo/final`)
```
# 1) 음성을 장면별 wav 로 합치고 시각표(timing.js) 만들기  (이미 있는 wav 캐시는 지우고 다시 만들 것: 음성이 바뀐 경우 <출력폴더>/_<ID>.wav 삭제)
python3 build_audio.py ../tts/audio /tmp/fin_audio && cp /tmp/fin_audio/timing.js .
# 2) 장면 하나 렌더(프레임 → mp4)   예: 17번 위기 = n12_crisis
./make_scene.sh n12_crisis /tmp/fin_audio /tmp/fin_out
# 3) 결과를 final/out/<번호>_<이름>.mp4 로 복사
```
- 필요한 것: node + playwright(chromium), ffmpeg, python3(Pillow, numpy). 글꼴은 `final/assets/PretendardVariable.woff2`.
- 프레임 확인만: `node render.js "$(pwd)/scenes.html?s=<장면>" <출력폴더> "1.0,3.5,6"` (시각 목록)
- main 에 합칠 때: 이 저장소의 작업 브랜치와 main 은 이력이 달라 일반 병합이 안 된다 → main 최신을 `git worktree add <폴더> origin/main --detach` 로 받아 `docs/video/promo` 만 복사해 커밋 · `git push origin HEAD:main`.

## 지켜야 할 규칙(자세한 내용은 `팀구성/시나리오개편_요구사항.md`)
- 화면에는 문장 전체 대신 **핵심 키워드**만, 자막 없음. 클로버는 항상 **하트 모양 잎 넷 + 줄기, 맑은 색**(동그라미 4개 금지). 이모지 · 점수 숫자 · 주소 금지.
- 새 문구 · 새 컷은 **시안 3가지 → 번호 선택 → 영상** 순서. 고친 영상은 같은 번호로 덮어쓰고 main 에도 합친다.
