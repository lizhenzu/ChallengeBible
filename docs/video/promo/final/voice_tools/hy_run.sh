#!/bin/bash
# 사용: hy_run.sh <막> <30|31>   새 혜리(ssfm) 4K 장면 렌더
ACT=$1; M=$2; A=/tmp/finH_audio_v$M; H=/tmp/hiH${ACT}_v$M; mkdir -p $H/a$ACT
cd /home/user/ChallengeBible/docs/video/promo/final
git checkout -q timing.js; python3 /tmp/hy_timing.py $M $ACT
[ $M = 30 ] && TW=".05,.9,1.82,2.76" || TW=".05,.98,1.81,2.71"
case $ACT in
1) cat > $H/jobs.txt <<'J'
c01_greet|
c02q|
c03q|
c04q|
c05m|
c05q|
c05e|
c06b|
c06w|
c07w|
c08w|
c0910a|
J
;;
2) cat > $H/jobs.txt <<'J'
opA|&xf=1&ul=1
c12n_mg|&mg=2&ul=1&xf=1&ac=a&pz=b&dm=b&fin=1&tr=1&tk=1
c13n_mt|&mt=7&tk=1&lo=1&xf=1&ac=a&pz=b&dm=b&fin=1&tr=1
c14n_mt|&pv=2&xf=1&ac=a&pz=b&dm=b&fin=1&tr=1&tk=1
c15n_mt|&pv=5&xf=1&ac=a&dm=b&fin=1&tr=1&tk=1
c15f_tf|&pv=4&ac=a&dm=b&fin=1&tr=1&tk=1
J
;;
3) printf '%s|\n' c1617 c18k_1 c18k_2 c18k_3 c18k_4 c18k_5 c18k_6 c19k_4 c20_curve c21x_c c22_final > $H/jobs.txt ;;
4) printf '%s|\n' c29_all c30s_a c3132 c36_b > $H/jobs.txt ;;
esac
sed -i 's/|\(.*\)$/|\1\&hy=1/' $H/jobs.txt
sed -i "s/^c3132|\(.*\)$/c3132|\1\&tw=$TW/" $H/jobs.txt
# 항상 섞기 전의 원본 wav 에서 시작한다(효과음 두 번 섞임 방지): 원본 폴더에서 이 막 장면만 복사
B=/tmp/finH_base_v$M
while IFS='|' read -r N EX; do cp $B/$N.wav $A/$N.wav; rm -f $A/${N:?}_voice.wav; done < $H/jobs.txt
if [ $ACT = 1 ]; then ffmpeg -v error -y -i $A/c06b.wav -af "apad=pad_dur=0.9" $A/_c06b_pad.wav && mv $A/_c06b_pad.wav $A/c06b.wav; fi
while IFS='|' read -r N EX; do EXTRA="$EX" python3 sfx.py $N $A >/dev/null; done < $H/jobs.txt
echo "$ACT $M sfx done"
one(){ IFS='|' read -r N EX <<< "$1"; [ -s $H/a$ACT/$N.mp4 ] && ffprobe -v error $H/a$ACT/$N.mp4 2>/dev/null && { echo "건너뜀 $N"; return; }; EXTRA="$EX" SCALE=2 CRF=14 ./make_scene.sh $N $A $H/a$ACT; }
export -f one; export A H ACT
xargs -a $H/jobs.txt -P 3 -I{} bash -c 'one "{}"'
echo "$ACT $M render done"
git checkout -q timing.js
