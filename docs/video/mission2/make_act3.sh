#!/bin/bash
# 미션 수행법 제3막 고해상도 최신본 조립(2026-12-13): 장면 0~6 프레임 + 효과음/음성 wav 를 장면별로 만들어 한 번에 잇고,
# 영상은 한 번만 인코딩하고 소리는 장면 길이에 맞춰 이은 뒤 loudnorm(-16 LUFS · -1.5 dBTP)으로 한 번만 압축한다(AAC 빈 구간이 쌓이지 않게).
# 사용: ./make_act1.sh <출력 mp4>      (FINAL=1 고정: 디버그 번호 없음 · 고해상도)
set -e; O=${1:-/tmp/act3.mp4}; HERE="$(cd "$(dirname "$0")" && pwd)"; W=/tmp/act3_build; rm -rf $W; mkdir -p $W/frames $W/wav
export TLDIR="${TLDIR:-$HERE/tl_seoyeon}"   # 단독 실행 때도 서연 목소리 시간표(옛 tl 의 음성 폴더는 삭제됨)
export FINAL=1; unset LOW
n=0; : > $W/wavs.txt; : > $W/refs.txt
for S in 0 1 2 3 4 5 6; do
  F=$W/s$S
  NODE_PATH=/opt/node-tools/node_modules node "$HERE/render3n.js" $S $F
  VBOOST=1 python3 "$HERE/audio3n.py" $S $F/sfx.json $W/wav/s$S.wav
  python3 "$HERE/audio3n.py" $S $F/sfx.json $W/wav/ref_s$S.wav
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
