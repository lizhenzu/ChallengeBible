import json,sys
m=sys.argv[1]; act=int(sys.argv[2])
A={3:['c1617','c18k_1','c18k_2','c18k_3','c18k_4','c18k_5','c18k_6','c19k_4','c20_curve','c21x_c','c22_final'],4:['c29_all','c30s_a','c3132','c36_b']}
def load(p):
    s=open(p,encoding='utf-8').read(); h,r=s.split('=',1); r=r.strip(); o,i=json.JSONDecoder().raw_decode(r); return h,o,r[i:]
h,base,tail=load('timing.js'); _,new,_=load(f'/tmp/fin34_audio_v{m}/timing.js')
for n in A[act]: base[n]=new[n]
open('timing.js','w',encoding='utf-8').write(h+'= '+json.dumps(base,ensure_ascii=False)+tail)
