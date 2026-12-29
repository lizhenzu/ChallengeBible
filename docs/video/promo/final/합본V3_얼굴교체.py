import subprocess,glob,numpy as np
from PIL import Image, ImageFilter
S='/tmp/claude-0/s/782261908354/scratchpad'; V=S+'/v3f'; w,h=960,540
def nf(f): return int(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=nb_frames','-of','csv=p=0',f],text=True))
def off(d,names,n): 
    t=0
    for x in names.split():
        if x==n: return t
        t+=nf(f'{S}/{d}/{x}.mp4')
JOBS={'c07w':150+off('h7','c00_intro c01_greet c02q c03q c04q c05m c05q c05e c06b c06w c07w c08w c0910a','c07w'),
 'c0910a':150+off('h7','c00_intro c01_greet c02q c03q c04q c05m c05q c05e c06b c06w c07w c08w c0910a','c0910a'),

 'c1617':7759,'c22_final':7759+off('h41','c1617 c18k_1 c18k_2 c18k_4 c18k_5 c18k_3 c18k_6 c19k_4 c20_curve c21x_c c22_final','c22_final'),
 'c20_curve':10019, 'c3132':11775+728}
class Base:
    def load(self,a,b):
        self.a=max(0,a); raw=subprocess.run(['ffmpeg','-nostdin','-v','error','-ss',str(max(0,self.a-.5)/30),'-i',S+'/v2w/base.mp4','-frames:v',str(b-self.a),'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True,check=True).stdout
        self.f=np.frombuffer(raw,np.uint8).reshape(-1,h,w,3)
base=Base()
B=lambda i:base.f[i-base.a].astype(np.int16)
patched={}
for n,o0 in JOBS.items():
    K=30 if n=='c3132' else 8
    files=sorted(glob.glob(f'{V}/full/orig_{n}/*.jpg')); N=len(files)
    base.load(o0-K,o0+N+K)
    A=[np.asarray(Image.open(f)) for f in files]; D=[]; MK=[]
    for i,f in enumerate(files):
        d=np.asarray(Image.open(f.replace('/orig_','/new_')),np.int16)-A[i]; m=np.abs(d).max(2)>24
        if m.sum()<30: MK.append(None); D.append(None); continue
        M=np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)))>0
        MK.append(np.nonzero(M)); D.append(d[M].astype(np.int16))
    errs=[]; ks=[]; prev=0; cnt=0
    # 영상의 프레임마다 가장 잘 맞는 렌더 프레임 하나만 골라 한 번만 입힘
    for j in range(max(base.a,o0-K),min(base.a+len(base.f),o0+N+K)):
        cand=[i for i in range(max(0,j-o0-K),min(N,j-o0+K+1)) if MK[i] is not None]
        if not cand: continue
        bj=B(j)
        def err(i):
            mi=MK[i] if MK[i] is not None else next(MK[x] for x in sorted(cand,key=lambda x:abs(x-i)) if MK[x] is not None)
            return float(np.abs(bj[mi]-A[i][mi]).mean())+abs((j-o0-i)-prev)*.05
        e,i=min((err(i),i) for i in cand); prev=j-o0-i
        if MK[i] is None or e>(20 if n in ('c07w','c0910a') else 45): continue
        if n=='c07w' and j>=3450: continue
        cur=bj.copy(); cur[MK[i]]=np.clip(bj[MK[i]]+D[i],0,255); patched[j]=cur.astype(np.uint8); errs.append(e); ks.append(prev); cnt+=1
    print(n,'face frames',cnt,'offsets',(min(ks),max(ks)),'err median %.1f p95 %.1f max %.1f'%(np.median(errs),np.percentile(errs,95),max(errs)),flush=True)
    del A,D,MK
enc=subprocess.Popen(['ffmpeg','-nostdin','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','960x540','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','8','-g','15','-pix_fmt','yuv444p',V+'/base3.mp4'],stdin=subprocess.PIPE)
base.f=None
dec=subprocess.Popen(['ffmpeg','-nostdin','-v','error','-i',S+'/v2w/base.mp4','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
i=0
while True:
    r=dec.stdout.read(w*h*3)
    if len(r)<w*h*3: break
    enc.stdin.write(patched[i].tobytes() if i in patched else r); i+=1
enc.stdin.close(); enc.wait(); dec.wait(); print('frames',i,'patched',len(patched),enc.returncode)
