#!/bin/bash
# 사용: LOW=1 FINAL=1 ./make2p.sh <출력 mp4>   (영상 2 개편판 · 한 흐름 · 저해상도 확인본 기본)
set -e; O=${1:-out2n.mp4}; HERE="$(cd "$(dirname "$0")" && pwd)"; F=/tmp/mf2p_${PART}${VAR}
rm -rf $F
NODE_PATH=/opt/node-tools/node_modules node "$HERE/render2p.js" 1 $F
D=$(python3 -c "import json;print(max(v['start'] for v in json.load(open('$F/voices.json'))))")
TOT=$(ls $F/*.jpg | wc -l); DUR=$(python3 -c "print($TOT/30)")
python3 "$HERE/audio2n.py" $F $F.wav $DUR
if [ -n "$LOW" ]; then P=veryfast; C=28; else P=medium; C=17; fi
ffmpeg -v error -y -framerate 30 -i $F/%05d.jpg -i $F.wav -c:v libx264 -preset $P -crf $C -pix_fmt yuv420p -c:a aac -b:a 192k -shortest "$O"
rm -rf $F; echo "$O"
