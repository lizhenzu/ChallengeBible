# 학부모용 홍보영상 — Typecast 음성 생성

`docs/video/tts/GUIDE.md`(다른 브랜치 `ccr-f72a8099-nge9ja`)와 같은 방식입니다. 이 폴더의 `promo_lines.csv`는 **홍보영상 학부모용 38문장**(영상 장면 14개).

파일 이름 `m장면번호_문장번호.mp3` — 장면번호는 영상 순서(0부터):
m00 왜(P1) · m01 하나의 말씀 · m02 하나의 팀 · m03 하나의 도전 · m04 전환 · m05 슬로건 · m06 4가지 도전 · m07 성경미션 · m08 성경통독 · m09 성경필사 · m10 365축복기도 · m11 연계 · m12 참여 방법 · m13 엔딩

```
pip install requests
$env:TYPECAST_API_KEY = "키"           # PowerShell (키는 이 PC 에서만)
python typecast_promo.py test tc_600697fd8a8ea9b977284703 --tempo 0.9
python typecast_promo.py make tc_600697fd8a8ea9b977284703 --tempo 0.9
```
`out_promo/` 폴더를 zip 으로 묶어 채팅에 올립니다(`--only m07_2` 로 한 개만 다시 가능).
