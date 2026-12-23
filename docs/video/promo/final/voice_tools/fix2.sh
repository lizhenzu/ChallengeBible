#!/bin/bash
# 사용: fix2.sh <서연|혜리|하늘캐스터> <30|31>  2막 마지막 장면(c15f_tf)만 다시 렌더 → 2막 다시 합치고 음악
V=$1; M=$2; cd /home/user/ChallengeBible/docs/video/promo/final
case $V in
서연) H=/tmp/hi4k2_v$M; S=$H/a2; A=/tmp/fin2_audio_v$M; X=""; OUT=$H/제2막_최종_서연_ssfm-v$M.mp4
  python3 - $M <<'P'
import json,sys,subprocess
m=sys.argv[1]
s=subprocess.check_output(['git','show','HEAD:docs/video/promo/final/timing.js'],text=True); h,r=s.split('=',1); r=r.strip(); base,i=json.JSONDecoder().raw_decode(r); tail=r[i:]
s2=open(f'/tmp/fin2_audio_v{m}/timing.js',encoding='utf-8').read().split('=',1)[1].strip(); new,_=json.JSONDecoder().raw_decode(s2)
for n in ['opA','c12n_mg','c13n_mt','c14n_mt','c15n_mt','c15f_tf']: base[n]=new[n]
open(f'/tmp/timS_2_{m}.js','w',encoding='utf-8').write(h+'= '+json.dumps(base,ensure_ascii=False)+tail)
P
  TF=/tmp/timS_2_$M.js ;;
혜리) H=/tmp/hiH2_v$M; S=$H/a2; A=/tmp/finH_audio_v$M; X="&hy=1"; OUT=$H/제2막_최종_혜리_ssfm-v$M.mp4; TF=/tmp/timH_2_$M.js ;;
하늘캐스터) H=/tmp/hc2_v$M; S=$H/a2; A=/tmp/hc_audio_v$M; X=""; OUT=$H/제2막_최종_하늘캐스터_ssfm-v$M.mp4; TF=/tmp/timC_2_$M.js ;;
esac
cp $TF timing.js
rm -f $S/c15f_tf.mp4
EXTRA="&pv=4&ac=a&dm=b&fin=1&tr=1&tk=1$X" SCALE=2 CRF=14 ./make_scene.sh c15f_tf $A $S
git checkout -q timing.js
TIMF=$TF python3 /tmp/mk_act_t.py 2 $S $H/제2막_합체본.mp4 >/dev/null 2>&1
./bgm_mix_act.sh $H/제2막_최종.mp4 ../bgm/2막.mp3 $OUT >/dev/null 2>&1
echo "fix2 $V $M done"
