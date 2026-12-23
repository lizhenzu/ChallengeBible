#!/bin/bash
# 사용: splice.sh <sojin|yeonhwa> <소진|연화> <30|31>  — 2막 마지막 장면(c15f_tf) 영상만 새로 렌더해 끼워 넣고 소리는 그대로
V=$1; N=$2; M=$3; F=/home/user/ChallengeBible/docs/video/promo/final; O="$F/확인본/$N/v$M/${N}_최종_제2막_ssfm_v$M.mp4"; W=/tmp/sp/$V$M; mkdir -p $W; cd $F
cp "$O" $W/orig.mp4
TOT=$(python3 /tmp/mktim.py $V $M /tmp/timX_$V$M.js)
cp /tmp/timX_$V$M.js timing.js
EXTRA="&pv=4&ac=a&dm=b&fin=1&tr=1&tk=1&sj=1" SCALE=2 CRF=14 ./make_scene.sh c15f_tf /tmp/sp/silA $W
git checkout -q timing.js
python3 - $W "$TOT" <<'P'
import sys,subprocess,json
W,tot=sys.argv[1],float(sys.argv[2])
o=W+'/orig.mp4'
q=lambda f,e:subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries',e,'-of','csv=p=0',f],text=True)
d=float(q(o,'stream=duration')); nf=int(round(float(q(W+'/c15f_tf.mp4','stream=duration'))*30)); Fd=int(round(d*30)); st=Fd-nf
ks=[float(l.split(',')[0]) for l in subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','packet=pts_time,flags','-of','csv=p=0',o],text=True).splitlines() if 'K' in l]
kp=max(k for k in ks if round(k*30)<=st-1); kf=int(round(kp*30))
json.dump({'st':st,'kf':kf,'kp':kp,'n1':st-kf,'nf':nf,'Fd':Fd},open(W+'/p.json','w')); print(open(W+'/p.json').read())
P
KP=$(python3 -c "import json;print(json.load(open('$W/p.json'))['kp'])"); N1=$(python3 -c "import json;print(json.load(open('$W/p.json'))['n1'])")
ffmpeg -v error -y -i $W/orig.mp4 -t $KP -c copy -an $W/p1.mp4
ffmpeg -v error -y -ss $KP -i $W/orig.mp4 -frames:v $N1 -an -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -r 30 $W/a.mp4
ffmpeg -v error -y -i $W/c15f_tf.mp4 -an -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -r 30 $W/b.mp4
printf "file '$W/a.mp4'\nfile '$W/b.mp4'\n" > $W/l2.txt
ffmpeg -v error -y -f concat -safe 0 -i $W/l2.txt -c copy $W/p2.mp4
printf "file '$W/p1.mp4'\nfile '$W/p2.mp4'\n" > $W/l.txt
ffmpeg -v error -y -f concat -safe 0 -i $W/l.txt -c copy $W/v.mp4
ffmpeg -v error -y -i $W/v.mp4 -i $W/orig.mp4 -map 0:v -map 1:a -c copy $W/out.mp4
for f in orig v out; do echo $f $(ffprobe -v error -show_entries format=duration -of csv=p=0 $W/$f.mp4) $(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 $W/$f.mp4); done
echo "splice $V $M done"
