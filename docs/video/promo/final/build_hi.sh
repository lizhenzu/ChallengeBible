#!/bin/bash
# 고해상도(1080p) 장면 렌더 일괄: 소리 → 효과음 → mp4. 사용: ./build_hi.sh <출력 폴더>   (예: /tmp/hi)
# 먼저 `python3 build_audio.py ../tts/audio /tmp/fin_audio` 를 돌리고 `cp /tmp/fin_audio/timing.js timing.js` 는 하지 말 것
# (timing.js 는 바뀐 장면만 따로 갱신한다 — 인수인계서 참고). 효과음: 장면마다 <장면>_voice.wav 를 지우고 sfx.py.
H=${1:?출력 폴더}; mkdir -p "$H/a1" "$H/a2" "$H/a3" "$H/a4"
cat > "$H/jobs.txt" <<'J'
a1|c00_intro|
a1|c01_greet|
a1|c02q|
a1|c03q|
a1|c04q|
a1|c05m|
a1|c05q|
a1|c05e|
a1|c06b|
a1|c06w|
a1|c07w|
a1|c08w|
a1|c0910a|
a2|opA|&xf=1&ul=1&v11=1
a2|c12n_mq|&mg=3&ul=1&xf=1&ac=a&dm=b&fin=1&tr=1&tk=1&mx=4&v11=1
a2|c13n_mt|&mt=7&tk=1&lo=1&xf=1&ac=a&pz=b&dm=b&fin=1&tr=1&v11=1
a2|c14n_mt|&pv=2&xf=1&ac=a&pz=b&dm=b&fin=1&tr=1&tk=1&v11=1
a2|c15n_mt|&pv=5&xf=1&ac=a&dm=b&fin=1&tr=1&tk=1&v11=1
a2|c15f_tf|&pv=4&ac=a&dm=b&fin=1&tr=1&tk=1&v11=1
a3|c1617|
a3|c18k_1|
a3|c18k_2|
a3|c18k_3|
a3|c18k_4|
a3|c18k_5|
a3|c18k_6|
a3|c19k_1|
a3|c19k_2|
a3|c19k_3|
a3|c19k_4|
a3|c20_curve|
a3|c21x_c|
a3|c22_final|
a4|c29_all|
a4|c30s_a|
a4|c3132|
a4|c36_b|
J
cd "$(dirname "$0")"; HERE=$(pwd)
one() { IFS='|' read -r ACT N EX <<< "$1"
  if [ "$N" != "c00_intro" ]; then rm -f "/tmp/fin_audio/${N:?}_voice.wav"; EXTRA="$EX" python3 sfx.py "$N" /tmp/fin_audio; fi
  if [ "$N" = "c00_intro" ]; then python3 sfx_opening.py DH /tmp/fin_audio/c00_intro_dh.wav && ffmpeg -v error -y -i /tmp/fin_audio/c00_intro_dh.wav -af volume=4dB -ar 44100 -ac 2 /tmp/fin_audio/c00_intro.wav || { echo '첫 화면 효과음 만들기 실패'; exit 1; }; fi   # 9단계: 첫 화면 효과음(심플 · 부드럽게)
  EXTRA="$EX" CRF=14 ./make_scene.sh "$N" /tmp/fin_audio "$H/$ACT"; }
export -f one; export H
xargs -a "$H/jobs.txt" -P 3 -I{} bash -c 'one "{}"'
echo "장면 렌더 끝. 다음: for a in 1 2 3 4; do python3 mk_act.py \$a $H/a\$a $H/제\${a}막_합체본.mp4; done"
