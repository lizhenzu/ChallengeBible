#!/bin/bash
V=$1; W=/tmp/sp/$V; KP=$(python3 -c "import json;print(json.load(open('$W/p.json'))['kp'])")
T=$(python3 -c "print($KP-0.07)")
ffmpeg -v error -y -i $W/orig.mp4 -t $T -c copy -an $W/p1.mp4
printf "file '$W/p1.mp4'\nfile '$W/p2.mp4'\n" > $W/l.txt
ffmpeg -v error -y -f concat -safe 0 -i $W/l.txt -c copy $W/v.mp4
ffmpeg -v error -y -i $W/v.mp4 -i $W/orig.mp4 -map 0:v -map 1:a -c copy $W/out.mp4
echo $V $(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 $W/out.mp4) orig $(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 $W/orig.mp4)
