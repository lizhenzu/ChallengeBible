#!/bin/bash
# 사용: sy34_run.sh <막 3|4> <30|31>
ACT=$1; M=$2; A=/tmp/fin34_audio_v$M; H=/tmp/hi4k${ACT}_v$M; mkdir -p $H/a$ACT
cd /home/user/ChallengeBible/docs/video/promo/final
git checkout -q timing.js; python3 /tmp/sy34_timing.py $M $ACT
if [ $ACT = 3 ]; then S="c1617 c18k_1 c18k_2 c18k_3 c18k_4 c18k_5 c18k_6 c19k_4 c20_curve c21x_c c22_final"; else S="c29_all c30s_a c3132 c36_b"; fi
for N in $S; do rm -f $A/${N:?}_voice.wav; X=""; [ $N = c18k_6 ] && X="&sy=1"; EXTRA="$X" python3 sfx.py $N $A >/dev/null; done
echo "$ACT $M sfx done"
one(){ X=""; [ $1 = c18k_6 ] && X="&sy=1"; EXTRA="$X" SCALE=2 CRF=14 ./make_scene.sh $1 $A $H/a$ACT; }
export -f one; export A H ACT
printf '%s\n' $S | xargs -P 3 -I{} bash -c 'one {}'
echo "$ACT $M render done"
git checkout -q timing.js
