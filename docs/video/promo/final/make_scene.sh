#!/bin/bash
# 사용: ./make_scene.sh s01_greet <음성 wav 폴더> <출력 폴더>
# 장면 html → 프레임(JPEG) → 음성과 합쳐 장면 mp4 (1920x1080, 30fps, 자막 없음)
set -e
N=$1; A=$2; O=$3; HERE="$(cd "$(dirname "$0")" && pwd)"; mkdir -p "$O"
rm -rf "$O/_f_$N"; if [ -f "$HERE/$N.html" ]; then SRC="$HERE/$N.html"; else SRC="$HERE/scenes.html?s=$N"; fi; node "$HERE/render.js" "$SRC" "$O/_f_$N"
ffmpeg -v error -y -framerate 30 -i "$O/_f_$N/%05d.jpg" -i "$A/$N.wav" -c:v libx264 -preset medium -crf ${CRF:-17} -pix_fmt yuv420p -c:a aac -b:a 192k -ar 44100 -shortest "$O/$N.mp4"
rm -rf "$O/_f_$N"
echo "$O/$N.mp4"
