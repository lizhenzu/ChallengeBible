#!/bin/bash
# V8 조립 폴더를 새 작업 폴더에 되살린다. 사용: bash restore.sh <빈 작업 폴더의 절대 경로>
# 그 뒤: bash <폴더>/v8f/render.sh && bash <폴더>/v8f/asm.sh && (cd <폴더>/v8f && python3 v6.py)
# 필요: ffmpeg, python3(numpy, pillow), node playwright
set -e
D=$1; [ -n "$D" ] || { echo "폴더를 주세요"; exit 1; }
SRC=$(cd "$(dirname "$0")" && pwd); mkdir -p "$D"; cp -r "$SRC"/. "$D"/; rm "$D"/restore.sh
grep -rlI "scratchpad" "$D" | xargs sed -i "s#/tmp/claude-0/s/782261908354/scratchpad#$D#g"
for f in "$D"/v8f/a?/*.flac; do ffmpeg -nostdin -v error -y -i "$f" -c:a pcm_s16le "${f%.flac}.wav"; rm "$f"; done
mkdir -p "$D"/v8f/{h1,h2,h3,h4,out}; cp "$D"/v8f/jobs.txt "$D"/v8f/jobs_r.txt
echo "준비됨: $D/v8f (jobs_r.txt 는 전체 장면. 처음 한 번은 전부 렌더해야 함)"
