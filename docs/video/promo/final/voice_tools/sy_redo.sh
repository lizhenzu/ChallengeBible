#!/bin/bash
# 효과음이 두 번 섞인 서연 장면을 원본 wav 에서 다시 만든다
cd /home/user/ChallengeBible/docs/video/promo/final
B30=/tmp/fin34_base_v30; B31=/tmp/fin34_base_v31
redo(){ # 막 모델 장면 EXTRA
 ACT=$1; M=$2; N=$3; EX=$4; A=/tmp/fin34_audio_v$M; B=/tmp/fin34_base_v$M; H=/tmp/hi4k${ACT}_v$M
 cp $B/$N.wav $A/$N.wav; rm -f $A/${N:?}_voice.wav
 git checkout -q timing.js; python3 /tmp/sy34_timing.py $M $ACT
 EXTRA="$EX" python3 sfx.py $N $A >/dev/null
 EXTRA="$EX" SCALE=2 CRF=14 ./make_scene.sh $N $A $H/a$ACT
 git checkout -q timing.js
}
remix(){ ACT=$1; M=$2; H=/tmp/hi4k${ACT}_v$M
 git checkout -q timing.js; python3 /tmp/sy34_timing.py $M $ACT
 python3 mk_act.py $ACT $H/a$ACT $H/제${ACT}막_합체본.mp4 >/dev/null 2>&1
 git checkout -q timing.js
 ./bgm_mix_act.sh $H/제${ACT}막_최종.mp4 ../bgm/${ACT}막.mp3 $H/제${ACT}막_최종_서연_ssfm-v$M.mp4 >/dev/null 2>&1
 echo "remix $ACT $M done"
}
redo 3 30 c18k_6 "&sy=1"; remix 3 30
redo 4 30 c3132 "&sy=1&tw=.1,1.12,2.05,3.36"; remix 4 30
for N in c29_all c30s_a c36_b; do redo 4 31 $N ""; done
redo 4 31 c3132 "&sy=1&tw=.1,1.13,2.25,3.45"; remix 4 31
echo "sy redo done"
