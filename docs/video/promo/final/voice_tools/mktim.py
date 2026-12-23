import json,sys,subprocess
v,m,out=sys.argv[1],sys.argv[2],sys.argv[3]
s=subprocess.check_output(['git','show','HEAD:docs/video/promo/final/timing.js'],cwd='/home/user/ChallengeBible',text=True); h,r=s.split('=',1); r=r.strip(); base,i=json.JSONDecoder().raw_decode(r); tail=r[i:]
t=json.load(open(f'/home/user/ChallengeBible/docs/video/promo/tts/audio_{v}_v{m}/timing_2막.json',encoding='utf-8'))
base['c15f_tf']=t['c15f_tf']
open(out,'w',encoding='utf-8').write(h+'= '+json.dumps(base,ensure_ascii=False)+tail)
print(t['c15f_tf']['total'])
