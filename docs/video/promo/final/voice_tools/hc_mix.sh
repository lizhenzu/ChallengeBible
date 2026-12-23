#!/bin/bash
ACT=$1; M=$2; H=/tmp/hc${ACT}_v$M; cd /home/user/ChallengeBible/docs/video/promo/final
python3 /tmp/hc_timing_file.py $M $ACT /tmp/timC_${ACT}_$M.js
TIMF=/tmp/timC_${ACT}_$M.js python3 /tmp/mk_act_t.py $ACT $H/a$ACT $H/제${ACT}막_합체본.mp4 >/dev/null 2>&1
if [ $ACT = 1 ]; then export MDROP=20:4:3 LN2=1 DELAY=7.6 FADEIN=2.5 FCURVE=hsin ATT=15 REL=500 RATIO=2; fi
./bgm_mix_act.sh $H/제${ACT}막_최종.mp4 ../bgm/${ACT}막.mp3 $H/제${ACT}막_최종_하늘캐스터_ssfm-v$M.mp4 >/dev/null 2>&1
echo "mix $ACT $M done"
