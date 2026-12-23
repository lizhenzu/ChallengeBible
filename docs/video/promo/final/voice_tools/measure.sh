#!/bin/bash
# 사용: measure.sh <파일...>
for f in "$@"; do echo "== $f"; ffprobe -v error -show_entries stream=codec_type,width,height,duration -of csv=p=0 "$f" | tr '\n' ' '; echo; ffmpeg -nostats -i "$f" -af ebur128=peak=true -f null - 2>&1 | tail -12 | grep -E "I:|Peak:" | tr '\n' ' '; echo; ffmpeg -nostats -i "$f" -af silencedetect=n=-45dB:d=0.5 -f null - 2>&1 | grep silence_end; done
