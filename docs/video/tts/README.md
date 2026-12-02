# Typecast 음성 일괄 생성 (영상 2)

PC에서 직접 실행합니다. **API 키는 이 PC에서만 쓰이고 채팅이나 작업 환경에 올리지 않습니다.**

## 준비
1. 파이썬 3 설치(없으면 python.org 에서 설치) 후 터미널에서 `pip install requests`
2. 이 폴더(`typecast_make.py`, `lines.csv`)를 한 곳에 둡니다.
3. 키를 환경 변수에 넣습니다.
   - Windows PowerShell: `$env:TYPECAST_API_KEY = "여기에_키"`
   - Mac / Linux: `export TYPECAST_API_KEY="여기에_키"`

## 순서
1. `python typecast_make.py voices` — 목소리 목록(이름 | voice_id)이 나옵니다. 쓸 성우의 voice_id 를 고릅니다.
2. `python typecast_make.py test VOICE_ID --tempo 0.9` — `test.mp3` 한 개를 만들어 들어 봅니다.
3. 마음에 들면 `python typecast_make.py make VOICE_ID --tempo 0.9` — 54문장이 `out/` 폴더에 `m00_1.mp3` 형식으로 만들어집니다. (요금은 문장 수만큼 듭니다.)
4. `out/` 폴더의 mp3 파일들을 올려 주세요. 길이에 맞춰 영상을 최종 합성합니다.

## 알아 둘 점
- 파일 이름 규칙: `m장면번호_문장번호.mp3`. 한 장면 안에서 단계 1→2→3이 문장 순서대로 켜집니다.
- 실패하면 서버가 보낸 오류 글이 그대로 나옵니다. 그 글을 알려 주시면 요청 모양을 고칩니다.
