import subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFilter
W='/tmp/claude-0/s/782261908354/scratchpad/v9f'; BASE=W+'/out/base6.mp4'; FPS=30; w,h=3840,2160; K=4
F=lambda t:int(round(t*FPS))
def still(t):
    r=subprocess.run(['ffmpeg','-nostdin','-v','error','-ss',f'{(F(t))/FPS-0.001:.4f}','-i',BASE,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True,check=True).stdout
    return np.frombuffer(r,np.uint8).reshape(h,w,3).astype(np.float32)
exec(open(W+'/warp.py').read())
ease=lambda x: 0 if x<=0 else 1 if x>=1 else x*x*(3-2*x)
# 1) 앞뒤 화면을 겹쳐 바꾸기: (시작, 끝, 겹치는 시간)
DIS=[(327.62,329.2,.5),(138.35,140.8,.5),(177.5,178.6,.45),(182.5,183.65,.45),
     (43.35,44.05,.4),(189.0,191.7,.6),(156.1,159.6,.6),(206.95,209.5,.6),(222.0,225.0,.6),(415.9,418.1,.6),(447.4,449.6,.5),
     (312.93,313.2,.22),(321.2,321.6,.3),(333.95,334.4,.3),(288.65,290.45,.5),(381.0,382.25,.5),(72.75,73.6,.3)]
DIS=[(T(a),T(b),d) for a,b,d in DIS if a not in (206.95,43.35,288.65,312.93,321.2,327.62,333.95)]   # v5: U1 로 바꾼 장면의 옛 보정은 뺌
dis=[(F(a),F(b),d*FPS,still(a),still(b)) for a,b,d in DIS]
THRU={F(T(x)) for x in (138.35,299.4,189.0,222.0,415.9,447.4,327.62)}
# 2) 왼쪽 목록이 사라졌다 다시 생기지 않게
menu=still(T(242.9))[166*K:358*K,96*K:216*K].copy()
# 3) 제목만 멈춘 곳: 아주 느린 확대 후 제자리
ZOOM=[(T(a),T(b),x) for a,b,x in [(140.85,144.15,(240,170,720,370)),(225.1,227.5,(300,170,690,370)),(156.7,159.6,(300,170,690,370))]]
# 4) 카운트다운 점: 정중앙에서 나타나 인트로 자리로 올라가 그대로 이어짐
blank=still(5.2); real=still(6.3)
reg=real[160*K:240*K,440*K:520*K]; lum=(reg-blank[160*K:240*K,440*K:520*K]).clip(0).mean(2)
ys,xs=np.nonzero(lum>lum.max()*.6); cy=160*K+ys.mean(); cx=440*K+xs.mean()
R=28*K; gy,gx=int(round(cy)),int(round(cx))
glow=(real[gy-R:gy+R,gx-R:gx+R]-blank[gy-R:gy+R,gx-R:gx+R]).clip(0)
ox,oy=cx-gx,cy-gy
yy,xx=np.mgrid[-R:R,-R:R]; glow=glow*np.clip((R-4*K-np.hypot(xx-ox,yy-oy))/(10*K),0,1)[...,None]; glow=(glow-1.5).clip(0)
def put(img,x,y,sc,al):
    n=max(4*K,int(round(2*R*sc))); g=np.asarray(Image.fromarray(glow.astype(np.uint8)).resize((n,n),Image.BILINEAR),np.float32)*al
    x0,y0=int(round(x-(R+ox)*sc)),int(round(y-(R+oy)*sc)); img[y0:y0+n,x0:x0+n]=np.clip(img[y0:y0+n,x0:x0+n]+g,0,255)
ring=still(4.6)
def dot(t):
    k=ease((t-4.62)/.2); img=ring*(1-k)+blank*k
    a=ease((t-4.62)/.25); sc=3-2*ease((t-4.62)/.3); m=ease((t-5.1)/.65)
    put(img,480*K+(cx-480*K)*m,270*K+(cy-270*K)*m,sc,a); return img
# 5) 분홍 점이 그대로 커져 인물이 됨
face_f=still(17.0); diff=np.abs(face_f-blank).sum(2); diff[:80*K]=0; diff[470*K:]=0; diff[:,:200*K]=0; diff[:,760*K:]=0
ys,xs=np.nonzero(diff>120); fx,fy=(xs.min()+xs.max())/2,(ys.min()+ys.max())/2; fr=(xs.max()-xs.min())/2+K
crop=Image.fromarray(face_f[int(fy-fr):int(fy+fr),int(fx-fr):int(fx+fr)].astype(np.uint8))
d0=still(16.4); dd=(d0-blank).sum(2); dd[:150*K]=0; dd[420*K:]=0
ys,xs=np.nonzero(dd>dd.max()*.6); px,py=xs.mean(),ys.mean(); pink=d0[int(py),int(px)].copy()
print('dot',round(cx),round(cy),'pink',round(px),round(py),'face',round(fx),round(fy),round(fr))
def grow(img,t):
    img=img.copy(); x0,x1=int(min(px,fx)-fr-30*K),int(max(px,fx)+fr+30*K); y0,y1=int(min(py,fy)-fr-30*K),int(max(py,fy)+fr+30*K)
    D=img[y0:y1,x0:x1]-blank[y0:y1,x0:x1]; hh_,ww_=D.shape[:2]; u=np.linspace(0,1,ww_)[None,:,None]; v=np.linspace(0,1,hh_)[:,None,None]
    T_,Bt,L,Rt=D[0:1],D[-1:],D[:,0:1],D[:,-1:]
    E=(1-v)*T_+v*Bt+(1-u)*L+u*Rt-((1-u)*(1-v)*D[0,0]+u*(1-v)*D[0,-1]+(1-u)*v*D[-1,0]+u*v*D[-1,-1])
    img[y0:y1,x0:x1]=np.clip(blank[y0:y1,x0:x1]+E,0,255)
    m=ease((t-16.55)/.45); x=px+(fx-px)*m; y=py+(fy-py)*m; r=5*K+(fr-5*K)*m; n=max(4,int(round(2*r)))
    S4=4; mask=Image.new('L',(n*S4,n*S4),0); ImageDraw.Draw(mask).ellipse((0,0,n*S4-1,n*S4-1),fill=255); al=np.asarray(mask.resize((n,n),Image.LANCZOS),np.float32)[...,None]/255
    c=ease((m-.15)/.5); col=np.asarray(crop.resize((n,n),Image.LANCZOS),np.float32)*c+pink*(1-c)
    a,b=int(round(y-r)),int(round(x-r)); img[a:a+n,b:b+n]=img[a:a+n,b:b+n]*(1-al)+col*al
    return img
dec=subprocess.Popen(['ffmpeg','-nostdin','-v','error','-i',BASE,'-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
enc=subprocess.Popen(['ffmpeg','-nostdin','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','3840x2160','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','12','-pix_fmt','yuv420p',W+'/mid.mp4'],stdin=subprocess.PIPE)
n=0
while True:
    r=dec.stdout.read(w*h*3)
    if len(r)<w*h*3: break
    t=n/FPS; out=None
    for i0,i1,d,A,B in dis:
        if i0<=n<i1:
            k=ease((n-(i0 if i0==F(T(156.1)) else (i0+i1)/2-d/2))/d)
            if i0 in THRU:
                out=(A*(1-2*k)+blank*2*k) if k<.5 else (blank*(2-2*k)+B*(2*k-1))
                for y0,y1,x0,x1 in ((0,75*K,0,230*K),(488*K,540*K,740*K,960*K))+(((166*K,358*K,96*K,216*K),) if i0 in {F(T(x)) for x in (165.6,189.0,222.0)} else ()):
                    out[y0:y1,x0:x1]=A[y0:y1,x0:x1]*(1-k)+B[y0:y1,x0:x1]*k
            else: out=A*(1-k)+B*k
            if i0==F(T(156.1)): out[166*K:358*K,96*K:216*K]=(A if k<.5 else B)[166*K:358*K,96*K:216*K]   # 왼쪽 목록 글자가 이중으로 겹치지 않게
    if F(T(243.0))<=n<F(T(245.5)):
        out=np.frombuffer(r,np.uint8).reshape(h,w,3).astype(np.float32) if out is None else out.copy()
        reg_=out[166*K:358*K,96*K:216*K].copy(); mk_=Image.fromarray(((reg_.max(2)>110)*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(37)).filter(ImageFilter.MinFilter(37)); mk2=np.asarray(mk_)>0; mk2[:,:50*K]=False; out[166*K:358*K,96*K:216*K]=np.where(mk2[...,None],reg_,menu)
    ZOOM=ZOOM[:2]+[(157.8,161.1,(300,170,690,370))]
    for a,b,(X0,Y0,X1,Y1) in ZOOM:
        X0,X1,Y0,Y1=int(96+.8*X0)*K,int(96+.8*X1)*K,int(58+.8*Y0)*K,int(58+.8*Y1)*K
        if a<=t<b:
            f=np.frombuffer(r,np.uint8).reshape(h,w,3).copy() if out is None else np.clip(out+.5,0,255).astype(np.uint8); z=1+.06*np.sin(np.pi*(t-a)/(b-a))
            cw,ch=X1-X0,Y1-Y0
            im=Image.fromarray(f[Y0:Y1,X0:X1]).transform((cw,ch),Image.AFFINE,(1/z,0,cw/2*(1-1/z),0,1/z,ch/2*(1-1/z)),Image.BICUBIC)
            f[Y0:Y1,X0:X1]=np.asarray(im); out=f.astype(np.float32)
    if 4.62<=t<6.35:
        o=dot(min(t,6.2))
        if t>=6.2: k=ease((t-6.2)/.15); o=o*(1-k)+np.frombuffer(r,np.uint8).reshape(h,w,3)*k
        out=o
    if 16.55<=t<17.0:
        out=grow(np.frombuffer(r,np.uint8).reshape(h,w,3).astype(np.float32),t)
    enc.stdin.write(r if out is None else np.clip(out+.5,0,255).astype(np.uint8).tobytes()); n+=1
enc.stdin.close(); enc.wait(); dec.wait(); print('frames',n,enc.returncode)
