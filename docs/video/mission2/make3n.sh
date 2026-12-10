#!/bin/bash
# 사용: LOW=1 ./make3n.sh <장번호> <출력 폴더>   (저해상도 확인본 기본)
set -e; N=$1; O=${2:-out_low}; HERE="$(cd "$(dirname "$0")" && pwd)"; mkdir -p "$O"; F=/tmp/mf3n_${BG:-x}_$N; rm -rf $F
NODE_PATH=/opt/node-tools/node_modules node "$HERE/render3n.js" $N $F
python3 "$HERE/audio3n.py" $N $F/sfx.json $F.wav
if [ -n "$LOW" ]; then P=veryfast; C=28; else P=medium; C=17; fi
ffmpeg -v error -y -framerate 30 -i $F/%05d.jpg -i $F.wav -c:v libx264 -preset $P -crf $C -pix_fmt yuv420p -c:a aac -b:a 192k -shortest "$O/$(printf %02d $N).mp4"
rm -rf $F; echo "$O/$(printf %02d $N).mp4"
