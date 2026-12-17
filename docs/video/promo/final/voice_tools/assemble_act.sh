#!/bin/bash
# 사용: asm_n.sh <막>  -> /tmp/hi_n/out<막>/제<막>막_최종_하늘.mp4 + 측정
cd /home/user/ChallengeBible/docs/video/promo/final
A=$1; O=/tmp/hi_n/out$A; mkdir -p $O
for n in $(python3 - $A <<'P'
import re,sys
mk=open('mk_act.py',encoding='utf-8').read(); ORD=eval(re.search(r'ORDER = (\{.*?\})\[act\]',mk,re.S).group(1))
print(' '.join(s for s,_ in ORD[int(sys.argv[1])]))
P
); do echo "$n $(ffprobe -v error -show_entries format=duration -of csv=p=0 /tmp/hi_n/a$A/$n.mp4) $(node -e "global.window={};require('./timing.js');console.log(window.TIM['$n'].total)")"; done | awk '{d=$2-$3; if(d<0)d=-d; if(d>0.02) print "길이 다름:",$0}'
python3 mk_act.py $A /tmp/hi_n/a$A $O/제${A}막_합체본.mp4 2>&1 | tail -2
if [ "$A" = 1 ]; then MDROP=20:4:3 LN2=1 DELAY=7.6 FADEIN=2.5 FCURVE=hsin ATT=15 REL=500 RATIO=2 ./bgm_mix_act.sh $O/제${A}막_최종.mp4 ../bgm/${A}막.mp3 $O/제${A}막_최종_하늘.mp4 2>&1 | tail -2
else ./bgm_mix_act.sh $O/제${A}막_최종.mp4 ../bgm/${A}막.mp3 $O/제${A}막_최종_하늘.mp4 2>&1 | tail -2; fi
f=$O/제${A}막_최종_하늘.mp4
echo "$A막:" $(ffprobe -v error -show_entries format=duration:stream=nb_frames,width,height -of default=nw=1 $f | tr '\n' ' ')
ffmpeg -nostats -i $f -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | tr '\n' ' '; echo
ffmpeg -nostats -i $f -af silencedetect=n=-45dB:d=0.5 -f null - 2>&1 | grep -E "silence_(start|end)" | sed 's/\[silencedetect[^]]*\] //' | head -6
