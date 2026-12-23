#!/bin/bash
# 미션 수행법 조각 4개를 하나의 영상으로 잇는다(화면은 다시 인코딩하지 않음). 사용: ./join_all.sh
set -e; cd "$(dirname "$0")/미션수행_최종_1080p_서연"; L=$(mktemp); A=(); F=""; C=""; i=1
for n in 1 2 3 4; do f="$PWD/미션수행_제${n}막_최신본_서연.mp4"; echo "file '$f'" >> "$L"; d=$(ffprobe -v error -select_streams v -show_entries stream=duration -of csv=p=0 "$f"); A+=(-i "$f"); F+="[$i:a]apad,atrim=0:$d[a$i];"; C+="[a$i]"; i=$((i+1)); done
ffmpeg -v error -y -f concat -safe 0 -i "$L" "${A[@]}" -filter_complex "${F}${C}concat=n=4:v=0:a=1[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -movflags +faststart 미션수행_최신본.mp4; rm "$L"
