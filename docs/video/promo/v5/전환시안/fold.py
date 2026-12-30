import numpy as np, os, shutil
from PIL import Image
A=np.array(Image.open('o1/f0000.png').convert('RGB'),float); B=np.array(Image.open('o1/f0164.png').convert('RGB'),float)
os.makedirs('o4',exist_ok=True); T0,T1=2.0,3.4; y0,y1=0,540
for i in range(165):
    p=min(1,max(0,(i/30-T0)/(T1-T0))); p=4*p**3 if p<.5 else 1-(-2*p+2)**3/2
    f=(A if p<.5 else B).copy()
    if 0<p<1:
        f=A.copy(); x=int(round(960*(1-p))); w=int(round(150*np.sin(np.pi*p)))
        f[y0:y1,x:]=B[y0:y1,x:]
        n=min(60,960-x)                      # 접힌 선이 새 화면에 드리우는 그림자
        if n>0: f[y0:y1,x:x+n]*=np.linspace(.45,1,n)[None,:,None]
        a=max(0,x-w); m=x-a
        if m>0:                              # 접혀 넘어온 종이 뒷면
            src=A[y0:y1,x:min(960,x+m)][:,::-1]
            src=np.pad(src,((0,0),(m-src.shape[1],0),(0,0)),mode='edge') if src.shape[1] else A[y0:y1,a:x]
            shade=np.interp(np.linspace(0,1,m),[0,.55,.9,1],[.10,.22,.42,.18])[None,:,None]
            f[y0:y1,a:x]=(src*.06+np.array([28,32,46.]))*(1-shade)+np.array([215,220,232.])*shade
            k=min(30,a)
            if k>0: f[y0:y1,a-k:a]*=np.linspace(1,.6,k)[None,:,None]
        if w>8: f[y0:y1,max(0,x-2):min(960,x+1)]=[235,238,248]
    Image.fromarray(np.clip(f,0,255).astype(np.uint8)).save('o4/f%04d.png'%i)
