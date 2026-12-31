#!/bin/bash
# 미션 수행법 제2막 고해상도 최신본 조립(2026-12-13): 앞부분(2c) · 본편(2b) · 끝(2e, 변형 v=2: 링 → 「말씀과 함께 자라요」) 프레임과 소리를 이어
# 영상은 한 번만 인코딩, 소리는 -16 LUFS 로 한 번만 맞춘다. FINAL=1 고정(디버그 번호 없음) · 고해상도.
# 사용: ./make_act2.sh <출력 mp4>
set -e; O=${1:-/tmp/act2.mp4}; HERE="$(cd "$(dirname "$0")" && pwd)"; W=/tmp/act2_build; rm -rf $W; mkdir -p $W/frames $W/wav
export TLDIR="${TLDIR:-$HERE/tl_seoyeon}"   # 단독 실행 때도 서연 목소리 시간표
export FINAL=1; unset LOW
n=0; : > $W/wavs.txt; : > $W/refs.txt
for P in c b e; do
  F=$W/$P; V=a; [ $P = e ] && V=2
  VAR=$V NODE_PATH=/opt/node-tools/node_modules node "$HERE/render2$P.js" 1 $F
  cnt=$(ls $F/*.jpg | wc -l)
  VBOOST=1 python3 "$HERE/audio2n.py" $F $W/wav/$P.wav $(python3 -c "print($cnt/30)")
  python3 "$HERE/audio2n.py" $F $W/wav/ref_$P.wav $(python3 -c "print($cnt/30)")
  for f in $F/*.jpg; do ln -s "$f" $W/frames/$(printf %06d $n).jpg; n=$((n+1)); done
  ffmpeg -v error -y -i $W/wav/$P.wav -af "apad,atrim=0:$(python3 -c "print($cnt/30)")" -ar 44100 -ac 1 $W/wav/p$P.wav
  echo "file '$W/wav/p$P.wav'" >> $W/wavs.txt
  ffmpeg -v error -y -i $W/wav/ref_$P.wav -af "apad,atrim=0:$(python3 -c "print($cnt/30)")" -ar 44100 -ac 1 $W/wav/ref_p$P.wav
  echo "file '$W/wav/ref_p$P.wav'" >> $W/refs.txt
  echo "part $P frames $cnt (누계 $n)"
done
ffmpeg -v error -y -f concat -safe 0 -i $W/wavs.txt -c copy $W/all.wav
ffmpeg -v error -y -f concat -safe 0 -i $W/refs.txt -c copy $W/ref.wav
I=$(ffmpeg -nostats -i $W/ref.wav -af ebur128 -f null - 2>&1 | grep -A12 Summary | grep " I:" | awk '{print $2}')
G=$(python3 -c "print(round(-16.0 - ($I), 2))")
ffmpeg -v error -y -i $W/all.wav -af "volume=${G}dB,alimiter=limit=0.84:level=disabled" -ar 44100 -ac 1 $W/final.wav
ffmpeg -v error -y -i $W/ref.wav -af "volume=${G}dB,alimiter=limit=0.84:level=disabled" -ar 44100 -ac 1 "${O%.mp4}.ref.wav"
echo "소리 이득 ${G} dB (측정 ${I} LUFS)"
ffmpeg -v error -y -framerate 30 -i $W/frames/%06d.jpg -i $W/final.wav -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k -shortest "$O"
echo "done $O frames $n"
