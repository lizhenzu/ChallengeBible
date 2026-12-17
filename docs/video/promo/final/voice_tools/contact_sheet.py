import sys,subprocess,json,re
from PIL import Image,ImageDraw
A=int(sys.argv[1]); SC='/tmp/claude-0/s/833539933795/scratchpad'
f=f'/tmp/hi_n/out{A}/제{A}막_최종_하늘.mp4'
dec=json.JSONDecoder(); t=open('/home/user/ChallengeBible/docs/video/promo/final/timing.js',encoding='utf-8').read(); tim,_=dec.raw_decode(t.split('=',1)[1].strip())
mk=open('/home/user/ChallengeBible/docs/video/promo/final/mk_act.py',encoding='utf-8').read(); ORD=eval(re.search(r'ORDER = (\{.*?\})\[act\]',mk,re.S).group(1))[A]
d=subprocess.check_output
import os; os.makedirs(f'{SC}/csn{A}',exist_ok=True)
t0=0; rows=[]
for n,_ in ORD:
    dur=float(d(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'/tmp/hi_n/a{A}/{n}.mp4'])); ims=[]
    for k,fr in enumerate((0.08,0.3,0.5,0.7,0.93)):
        out=f'{SC}/csn{A}/{n}_{k}.jpg'; subprocess.check_call(['ffmpeg','-v','error','-y','-ss',f'{t0+dur*fr:.2f}','-i',f,'-frames:v','1','-vf','scale=384:216',out]); ims.append(Image.open(out))
    rows.append((n,t0,ims)); t0+=dur
per=4; k=0
for i in range(0,len(rows),per):
    part=rows[i:i+per]; W=Image.new('RGB',(384*5,238*len(part)),(20,20,20)); dr=ImageDraw.Draw(W)
    for j,(n,t,ims) in enumerate(part):
        dr.text((6,j*238+4),f'{n}  (영상 {int(t//60)}:{int(t%60):02d} 부터)',fill=(255,255,0))
        for kk,im in enumerate(ims): W.paste(im,(kk*384,j*238+22))
    k+=1; W.save(f'{SC}/csn{A}/sheet{k}.png')
print(A,'막 시트',k,'장')
