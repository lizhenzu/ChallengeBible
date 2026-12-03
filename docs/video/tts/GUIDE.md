# Typecast(TypeCast) 음성 생성 가이드 — 도전!!!성경미션 영상용

다른 대화방에서도 그대로 따라 할 수 있도록 정리한 가이드입니다. **키는 채팅 · 작업 환경에 넣지 않고 사용자 PC에서만 씁니다.**

## 0. 한눈에 보기
- 방식: 사용자 PC에서 파이썬 스크립트를 실행 → Typecast REST API로 문장마다 mp3 생성 → `out/` 폴더를 채팅에 올림 → Claude가 영상에 합성
- 이유: 클라우드 작업 환경에서는 키 입력 카드가 막히는 경우가 있고(「입력 일시 중지」 보안 메시지), 키를 환경에 두지 않는 편이 안전함
- 파일(저장소 `docs/video/tts/`): `typecast_make.py`(스크립트), `lines.csv`(문장 목록), `README.md`(요약), 이 `GUIDE.md`

## 1. Typecast API 요약(2026-12 확인)
- 주소: `https://api.typecast.ai/v1/text-to-speech` (POST), 인증 머리글 `X-API-KEY: 키`
- 본문(JSON): `voice_id`, `text`(1~2000자), `model`(`ssfm-v30` 또는 `ssfm-v31`), `language`(`kor`), `output`(`audio_format: mp3`, `audio_tempo`)
- 목소리 목록: `GET /v3/voices`(없으면 v2, v1). 항목에 이름(영문 · 한글), `voice_id`(`tc_…`), 성별, 나이대(child · teenager · young_adult · middle_age · elder), 지원 모델과 감정
- 무료 요금제는 분량 제한 · 상업적 이용 제한이 있을 수 있음 → 공개 영상이면 약관 확인

## 2. 준비(한 번만)
1. 파이썬 3 설치(python.org, 「Add Python to PATH」 체크), 터미널에서 `pip install requests`
2. `typecast_make.py`, `lines.csv` 를 같은 폴더에 둠
3. Typecast 사이트 API 콘솔에서 **API 키** 발급
4. 터미널에 키 넣기(같은 터미널 창에서 계속 실행)
   - Windows PowerShell: `$env:TYPECAST_API_KEY = "키"`
   - Mac / Linux: `export TYPECAST_API_KEY="키"`

## 3. 실행 순서
1. 목소리 목록: `python typecast_make.py voices`
   - 파일로 저장하려면 PowerShell에서 `python typecast_make.py voices | Out-File -Encoding utf8 voices.txt` (그냥 `>` 로 저장하면 UTF-16 으로 저장돼 읽기 어려움)
2. 성우 고르기: 이름 · 나이대 · 성별을 보고 `voice_id` 복사. 어린이 대상 안내 영상은 또렷한 방송 톤의 어른 목소리가 무난함(이름만 보고 고르지 말고 반드시 시험 한 문장을 들어 볼 것)
3. 시험(한 문장, 요금 거의 없음): `python typecast_make.py test 성우ID --tempo 0.9` → `test.mp3` 청취
4. 전체 생성: `python typecast_make.py make 성우ID --tempo 0.9` → `out/` 에 `m00_1.mp3` … 생성
   - 이미 만든 파일은 건너뜀. 중간에 멈추면 같은 명령을 다시 실행
   - 한 파일만 다시: `--only m05_2`
5. `out/` 폴더를 zip 으로 묶어 채팅에 올림

## 4. 새 영상용 `lines.csv` 만드는 법(Claude 가 함)
- 형식: `file,text` 두 칸. 파일 이름은 `m장면번호_문장번호.mp3`(장면번호는 영상 장면 순서 0부터 두 자리, 문장번호는 1부터)
- 한 장면의 문장 수 = 화면의 단계 수(설명 장면은 보통 3문장). **문장 파일 1개 = 화면 단계 1개**이므로 문장마다 따로 만든다
- 읽는 글 규칙: 「」 · 따옴표는 읽지 않음, 「도전!!!성경미션」은 「도전 성경미션」으로 적음, 느낌표 제거, 문장은 짧게(한 문장 50자 안팎)
- 영상 2 의 예: `lines.csv`(54문장). 만드는 코드는 `docs/video/tools/` 의 `ppt_content_video2.js` 형식 참고

## 5. 속도 · 목소리 규칙
- 생성 속도는 `--tempo 0.9`(보통의 90%)로 만들고, 영상 완성 후 **1.2배속**으로 전체를 빠르게 하는 방식을 씀(TypeCast 를 다시 돌리지 않고 속도 조절 가능)
- 한 영상 안에서는 같은 성우 · 같은 속도 유지. 영상 1 · 2 · 3 도 같은 성우로 통일하는 것을 권장
- 영상 2 는 사용자가 이미 만든 54개 mp3 로 완성됨(성우를 바꾸면 전부 다시 생성해야 함)

## 6. 문제 해결
- 환경 변수가 비어 있다는 메시지 → 키를 넣은 **같은 터미널**인지 확인
- `422` 오류 → 스크립트가 최소 요청으로 한 번 더 시도함. 그래도 실패하면 터미널에 나온 오류 글을 Claude 에게 그대로 전달
- `429` / 크레딧 부족 → 무료 분량 소진. 요금제 확인 후 이어서 실행(이미 만든 파일은 건너뜀)
- 목록 파일이 이상한 글자로 보임 → PowerShell 의 `>` 저장(UTF-16) 때문. `Out-File -Encoding utf8` 사용
- 목소리를 바꾸고 싶음 → 같은 `test` 로 한 문장씩 비교한 뒤 결정(전체를 바꾸면 요금 다시 듦)

## 7. 보내 줄 것(Claude 에게)
- `out/` 폴더 zip(또는 mp3 전체)
- 사용한 성우 이름 / `voice_id`, 속도 값
- 오류가 있었다면 터미널의 마지막 몇 줄
