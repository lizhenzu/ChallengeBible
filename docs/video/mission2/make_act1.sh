#!/bin/bash
# 미션 수행법 제1막 고해상도 최신본 조립(2026-12-13): 장면 1~8 프레임 + 효과음/음성 wav 를 장면별로 만들어 한 번에 잇고,
# 영상은 한 번만 인코딩하고 소리는 장면 길이에 맞춰 이은 뒤 loudnorm(-16 LUFS · -1.5 dBTP)으로 한 번만 압축한다(AAC 빈 구간이 쌓이지 않게).
# 사용: ./make_act1.sh <출력 mp4>      (FINAL=1 고정: 디버그 번호 없음 · 고해상도)
set -e; O=${1:-/tmp/act1.mp4}; HERE="$(cd "$(dirname "$0")" && pwd)"; W=/tmp/act1_build; rm -rf $W; mkdir -p $W/frames $W/wav
export FINAL=1; unset LOW
n=0; : > $W/wavs.txt
for S in 1 2 3 4 5 6 7 8; do
  F=$W/s$S
  NODE_PATH=/opt/node-tools/node_modules node "$HERE/render1.js" $S $F
  python3 "$HERE/audio1.py" $S $F/sfx.json $W/wav/s$S.wav
  cnt=$(ls $F/*.jpg | wc -l)
  for f in $F/*.jpg; do ln -s "$f" $W/frames/$(printf %06d $n).jpg; n=$((n+1)); done
  # 장면 소리를 프레임 수에 맞춰 자르거나 채운다
  ffmpeg -v error -y -i $W/wav/s$S.wav -af "apad,atrim=0:$(python3 -c "print($cnt/30)")" -ar 44100 -ac 1 $W/wav/p$S.wav
  echo "file '$W/wav/p$S.wav'" >> $W/wavs.txt
  echo "scene $S frames $cnt (누계 $n)"
done
ffmpeg -v error -y -f concat -safe 0 -i $W/wavs.txt -c copy $W/all.wav
# loudnorm 2패스
M=$(ffmpeg -hide_banner -i $W/all.wav -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | python3 -c "import sys,json;t=sys.stdin.read();j=json.loads(t[t.rindex('{'):t.rindex('}')+1]);print(f\"measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}\")")
ffmpeg -v error -y -i $W/all.wav -af "loudnorm=I=-16:TP=-1.5:LRA=11:$M:linear=true,alimiter=limit=0.84" -ar 44100 -ac 1 $W/final.wav
ffmpeg -v error -y -framerate 30 -i $W/frames/%06d.jpg -i $W/final.wav -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k -shortest "$O"
echo "done $O frames $n"
