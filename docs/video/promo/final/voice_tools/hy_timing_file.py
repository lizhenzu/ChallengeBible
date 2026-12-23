import json,subprocess,sys
m=sys.argv[1]; act=int(sys.argv[2]); out=sys.argv[3]
A={1:['c01_greet','c02q','c03q','c04q','c05m','c05q','c05e','c06b','c06w','c07w','c08w','c0910a'],2:['opA','c12n_mg','c13n_mt','c14n_mt','c15n_mt','c15f_tf'],3:['c1617','c18k_1','c18k_2','c18k_3','c18k_4','c18k_5','c18k_6','c19k_4','c20_curve','c21x_c','c22_final'],4:['c29_all','c30s_a','c3132','c36_b']}
s=subprocess.check_output(['git','show','HEAD:docs/video/promo/final/timing.js'],cwd='/home/user/ChallengeBible',text=True)
h,r=s.split('=',1); r=r.strip(); base,i=json.JSONDecoder().raw_decode(r); tail=r[i:]
s2=open(f'/tmp/finH_audio_v{m}/timing.js',encoding='utf-8').read().split('=',1)[1].strip(); new,_=json.JSONDecoder().raw_decode(s2)
for n in A[act]:
    base[n]=new[n]
    if n=='c06b': base[n]['total']=round(base[n]['total']+0.9,3)
open(out,'w',encoding='utf-8').write(h+'= '+json.dumps(base,ensure_ascii=False)+tail)
