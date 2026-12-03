import json
S='/tmp/claude-0/-home-user-ChallengeBible/42c3d485-0b43-53ef-b0dd-101ea2aa6a30/scratchpad'
SP=1.2/0.9
dur=json.load(open(S+'/tts_in/dur.json'))
starts=[0,6,11,16,21,24,27.4,33.4,39.7,46,52.3,58.6,64.6,70.6,83.1]
LEAD,GAP,TAIL=0.5,0.3,0.7
segs=[];t=0;sent=[]
for i in range(14):
    ks=sorted(k for k in dur if k.startswith('m%02d_'%i))
    orig=starts[i+1]-starts[i]
    L=LEAD+sum(dur[k]/SP for k in ks)+GAP*(len(ks)-1)+TAIL
    new=max(L,orig)
    f=min(new/orig,1.6)
    segs.append(dict(src0=starts[i],src1=starts[i+1]-0.04,out0=t,out1=t+new,play=orig*f))
    c=t+LEAD+(new-L)/2
    for k in ks:
        sent.append((k,c)); c+=dur[k]/SP+GAP
    print(i,round(orig,1),round(new,1),round(new/orig,2))
    t+=new
print('total',t)
json.dump(dict(segs=segs,sent=sent,total=t),open(S+'/full/plan.json','w'))
