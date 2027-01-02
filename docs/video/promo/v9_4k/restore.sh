#!/bin/bash
# 최종 4K 배포판(2026-12-31) 조립 폴더를 되살린다. 사용: bash restore.sh <빈 작업 폴더의 절대 경로>
# 그 뒤 차례로: bash <폴더>/v9f/render.sh        (없는 장면만 4K 렌더, 처음은 전부)
#               cd <폴더>/v9f && bash asm.sh && python3 v6.py
#               bash <폴더>/v9f/encode.sh       (결과: <폴더>/v9f/full4k.mp4)
# 필요: ffmpeg, python3(numpy, pillow), node playwright. 저장소는 /home/user/challengebible 기준.
set -e
D=$1; [ -n "$D" ] || { echo "폴더를 주세요"; exit 1; }
SRC=$(cd "$(dirname "$0")" && pwd)
bash "$SRC"/../v8/build/restore.sh "$D" >/dev/null
mv "$D"/v8f "$D"/v9f; cp "$SRC"/build/* "$D"/v9f/; rm -f "$D"/v9f/jobs_r.txt
sed -i "s#/tmp/claude-0/s/782261908354/scratchpad#$D#g" "$D"/v9f/{render.sh,asm.sh,v6.py,warp.py}
cat > "$D"/v9f/encode.sh <<'F'
cd "$(dirname "$0")" && ffmpeg -nostdin -v error -y -i mid.mp4 -i out/base6.mp4 -map 0:v -map 1:a -c:v libx264 -preset medium -crf 18 -maxrate 8M -bufsize 16M -g 60 -pix_fmt yuv420p -c:a copy -movflags +faststart full4k.mp4
F
echo "준비됨: $D/v9f"
