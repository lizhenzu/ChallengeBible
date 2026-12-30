#!/bin/bash
# 미션 수행법 영상 전체 렌더 + 잇기 + 음악(2026-12-30).
# 사용: ./render_all.sh <배율 0.5|1|2> <작업 폴더> [다시 렌더할 조각 번호...]
#   ./render_all.sh 1 /tmp/fhd          조각 1~4 모두 렌더(1080p)
#   ./render_all.sh 1 /tmp/fhd 2        2번 조각만 다시 렌더(1·3·4번은 작업 폴더의 것을 그대로 잇는다)
#   ./render_all.sh 2 /tmp/uhd          4K
# 결과: <작업 폴더>/미션수행_최신본.mp4  →  확인 뒤 미션수행_최종_<해상도>_서연/ 에 복사한다.
# 조각 시간(분:초): 1번 0:00~1:16 · 2번 1:16~3:12 · 3번 3:12~4:22 · 4번 4:22~끝
# 필요한 것: Playwright(NODE_PATH=/opt/node-tools/node_modules), ffmpeg, python3
[ $# -ge 2 ] || { sed -n 2,8p "$0"; exit 1; }
SCALE_=$1; mkdir -p "$2" || exit 1; O="$(cd "$2" && pwd)"; shift 2
PARTS="${*:-1 2 3 4}"
cd "$(dirname "$0")" || exit 1
export SCALE=$SCALE_ TLDIR=$PWD/tl_seoyeon NODE_PATH=/opt/node-tools/node_modules   # 서연 목소리 시간표(반드시)
pids=""
for n in $PARTS; do ( ./make_act$n.sh "$O/p$n.mp4" > "$O/act$n.log" 2>&1 ) & pids="$pids $!:$n"; done
bad=0
for x in $pids; do wait "${x%:*}" || { echo "조각 ${x#*:} 실패"; tail -20 "$O/act${x#*:}.log"; bad=1; }; done
[ $bad = 0 ] || exit 1
A=(); F=""; C=""; : > "$O/list.txt"; i=1
for n in 1 2 3 4; do
  [ -f "$O/p$n.mp4" ] && [ -f "$O/p$n.ref.wav" ] || { echo "조각 p$n(.mp4 · .ref.wav)이 없다: 번호 없이 실행해 모두 렌더한다"; exit 1; }
  echo "file '$O/p$n.mp4'" >> "$O/list.txt"; d=$(ffprobe -v error -select_streams v -show_entries stream=duration -of csv=p=0 "$O/p$n.mp4")
  A+=(-i "$O/p$n.mp4"); F+="[$i:a]apad,atrim=0:$d[a$i];"; C+="[a$i]"; i=$((i+1))
done
ffmpeg -v error -y -f concat -safe 0 -i "$O/list.txt" "${A[@]}" -filter_complex "${F}${C}concat=n=4:v=0:a=1[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k "$O/nomusic.mp4" || exit 1
python3 bgm_all.py "$O/nomusic.mp4" "$O/미션수행_최신본.mp4" "$O/p1.mp4" "$O/p2.mp4" "$O/p3.mp4" "$O/p4.mp4" || exit 1
echo "ALLDONE $O/미션수행_최신본.mp4"
