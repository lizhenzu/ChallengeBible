#!/bin/bash
# 확인본(저해상도) 오른쪽 위에 「장 번호 · 분:초」(디버그용)를 단다. 최종 영상은 FINAL=1 로 건너뛴다(2026-12-09 사용자).
# 사용: ./overlay.sh 입력.mp4 출력.mp4 장번호
if [ "$FINAL" = "1" ]; then cp "$1" "$2"; exit 0; fi
F=$(fc-list | grep -i -E "nanum|noto.*cjk" | head -1 | cut -d: -f1)
ffmpeg -v error -y -i "$1" -vf "drawtext=fontfile=$F:text='$3  %{pts\\:gmtime\\:0\\:%M}\:%{pts\\:gmtime\\:0\\:%S}':x=w-tw-20:y=16:fontsize=28:fontcolor=white:box=1:boxcolor=black@0.5:boxborderw=6" -c:v libx264 -crf 20 -preset slow -c:a copy "$2"
