#!/bin/bash
# 사용: run_n.sh <1|2|3|4> [장면 ...]
cd /home/user/ChallengeBible/docs/video/promo/final
ACT=$1; shift; A=/tmp/fin_audio_n; H=/tmp/hi_n; mkdir -p $H/a$ACT
declare -A EX=( [opA]='&xf=1&ul=1' [c12n_mg]='&mg=2&ul=1&xf=1&ac=a&pz=b&dm=b&fin=1&tr=1&tk=1' [c13n_mt]='&mt=7&tk=1&lo=1&xf=1&ac=a&pz=b&dm=b&fin=1&tr=1' [c14n_mt]='&pv=2&xf=1&ac=a&pz=b&dm=b&fin=1&tr=1&tk=1' [c15n_mt]='&pv=5&xf=1&ac=a&dm=b&fin=1&tr=1&tk=1' [c15f_tf]='&pv=4&ac=a&dm=b&fin=1&tr=1&tk=1' )
L=("$@")
if [ ${#L[@]} -eq 0 ]; then case $ACT in
 1) L=(c00_intro c01_greet c02q c03q c04q c05m c05q c05e c06b c06w c07w c08w c0910a);;
 2) L=(opA c12n_mg c13n_mt c14n_mt c15n_mt c15f_tf);;
 3) L=(c1617 c18k_1 c18k_2 c18k_3 c18k_4 c18k_5 c18k_6 c19k_4 c20_curve c21x_c c22_final);;
 4) L=(c29_all c30s_a c3132 c36_b);; esac; fi
for N in "${L[@]}"; do
  ( if [ "$N" = "c00_intro" ]; then python3 sfx_opening.py DH $A/c00_intro_dh.wav && ffmpeg -v error -y -i $A/c00_intro_dh.wav -af volume=4dB -ar 44100 -ac 2 $A/c00_intro.wav || exit 1
    else EXTRA="${EX[$N]}" python3 sfx.py "$N" $A || exit 1; fi
    EXTRA="${EX[$N]}" CRF=14 ./make_scene.sh "$N" $A $H/a$ACT ) &
  while [ $(jobs -r | wc -l) -ge 3 ]; do sleep 2; done
done; wait; echo DONE_A$ACT
