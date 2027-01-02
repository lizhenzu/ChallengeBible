#!/bin/bash
# 미션 수행법 제1막 고해상도 최신본 조립(2026-12-13): 장면 1~7 프레임 + 효과음/음성 wav 를 장면별로 만들어 한 번에 잇고,
# 영상은 한 번만 인코딩하고 소리는 장면 길이에 맞춰 이은 뒤 loudnorm(-16 LUFS · -1.5 dBTP)으로 한 번만 압축한다(AAC 빈 구간이 쌓이지 않게).
# 2026-12-15: 맨 앞에 인트로(intro_sian.html?v=A)를 붙인다. 음악은 bgm_mix.py --acts 1 --delay 9.1 --skip 3.0 --fadein 1.5 --fcurve hsin
# 사용: ./make_act1.sh <출력 mp4>      (FINAL=1 고정: 디버그 번호 없음 · 고해상도)
set -e; O=${1:-/tmp/act1.mp4}; HERE="$(cd "$(dirname "$0")" && pwd)"; W=/tmp/act1_build; rm -rf $W; mkdir -p $W/frames $W/wav
export TLDIR="${TLDIR:-$HERE/tl_seoyeon}"   # 단독 실행 때도 서연 목소리 시간표
export FINAL=1; unset LOW
n=0; : > $W/wavs.txt; : > $W/refs.txt
# 00) 맨 앞 5초 카운트다운(2026-12-30 v7, 시안 A): 효과음만
F=$W/cd; NODE_PATH=/opt/node-tools/node_modules node "$HERE/render_countdown.js" A $F
cnt=$(ls $F/*.jpg | wc -l); python3 "$HERE/audio_intro.py" $F/sfx.json $(python3 -c "print($cnt/30)") $W/wav/pcd.wav
for f in $F/*.jpg; do ln -s "$f" $W/frames/$(printf %06d $n).jpg; n=$((n+1)); done
echo "file '$W/wav/pcd.wav'" >> $W/wavs.txt; echo "file '$W/wav/pcd.wav'" >> $W/refs.txt; echo "countdown frames $cnt (누계 $n)"
# 0) 인트로(2026-12-14 사용자 확정 시안 A, 약 9.1초): 효과음만, 소리는 아래에서 본편과 함께 한 번에 크기를 맞춘다
F=$W/s0; NODE_PATH=/opt/node-tools/node_modules node "$HERE/render_intro.js" A $F
cnt=$(ls $F/*.jpg | wc -l); python3 "$HERE/audio_intro.py" $F/sfx.json $(python3 -c "print($cnt/30)") $W/wav/p0.wav
for f in $F/*.jpg; do ln -s "$f" $W/frames/$(printf %06d $n).jpg; n=$((n+1)); done
echo "file '$W/wav/p0.wav'" >> $W/wavs.txt; echo "file '$W/wav/p0.wav'" >> $W/refs.txt; echo "intro frames $cnt (누계 $n)"
for S in 1 2 3 4 5 6 7; do   # 8번 장면은 제1막에서 뺀다(2026-12-13 사용자 결정, 제2막 들어가기가 같은 동작을 이어받음)
  F=$W/s$S
  NODE_PATH=/opt/node-tools/node_modules node "$HERE/render1.js" $S $F
  VBOOST=1 python3 "$HERE/audio1.py" $S $F/sfx.json $W/wav/s$S.wav
  python3 "$HERE/audio1.py" $S $F/sfx.json $W/wav/ref_s$S.wav
  cnt=$(ls $F/*.jpg | wc -l)
  for f in $F/*.jpg; do ln -s "$f" $W/frames/$(printf %06d $n).jpg; n=$((n+1)); done
  # 장면 소리를 프레임 수에 맞춰 자르거나 채운다
  ffmpeg -v error -y -i $W/wav/s$S.wav -af "apad,atrim=0:$(python3 -c "print($cnt/30)")" -ar 44100 -ac 1 $W/wav/p$S.wav
  echo "file '$W/wav/p$S.wav'" >> $W/wavs.txt
  ffmpeg -v error -y -i $W/wav/ref_s$S.wav -af "apad,atrim=0:$(python3 -c "print($cnt/30)")" -ar 44100 -ac 1 $W/wav/ref_p$S.wav
  echo "file '$W/wav/ref_p$S.wav'" >> $W/refs.txt
  echo "scene $S frames $cnt (누계 $n)"
done
ffmpeg -v error -y -f concat -safe 0 -i $W/wavs.txt -c copy $W/all.wav
ffmpeg -v error -y -f concat -safe 0 -i $W/refs.txt -c copy $W/ref.wav
# 소리 크기: 이어 붙인 소리를 -16 LUFS 로 맞추는 단순 이득 + 정점 -1.5 dBTP 리미터(loudnorm 2패스는 이 소리에서 오히려 더 커져서 쓰지 않는다)
I=$(ffmpeg -nostats -i $W/ref.wav -af ebur128 -f null - 2>&1 | grep -A12 Summary | grep " I:" | awk '{print $2}')
G=$(python3 -c "print(round(-16.0 - ($I), 2))")
ffmpeg -v error -y -i $W/all.wav -af "volume=${G}dB,alimiter=limit=0.84:level=disabled" -ar 44100 -ac 1 $W/final.wav
ffmpeg -v error -y -i $W/ref.wav -af "volume=${G}dB,alimiter=limit=0.84:level=disabled" -ar 44100 -ac 1 "${O%.mp4}.ref.wav"
echo "소리 이득 ${G} dB (측정 ${I} LUFS)"
ffmpeg -v error -y -framerate 30 -i $W/frames/%06d.jpg -i $W/final.wav -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k -shortest "$O"
echo "done $O frames $n"
