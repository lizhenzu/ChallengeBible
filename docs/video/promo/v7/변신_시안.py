from PIL import Image, ImageDraw, ImageChops, ImageFilter
import numpy as np, subprocess
S='/tmp/claude-0/s/782261908354/scratchpad/v7/m'
L=lambda n: Image.open(f'{S}/{n}.png').convert('RGB')
A,B=L('166.2'),L('168.0')
bg=Image.fromarray(np.minimum.reduce([np.array(x) for x in (A,B,L('161'),L('162'),L('empty'))]))
def cut(img,box,solid=0):
    c=img.crop(box).convert('RGBA')
    if solid:
        m=Image.new('L',c.size,0); ImageDraw.Draw(m).rounded_rectangle((0,0,c.width-1,c.height-1),solid,fill=255)
    else:
        d=np.array(ImageChops.difference(img.crop(box),bg.crop(box))).max(axis=2).astype(float)
        m=Image.fromarray(np.clip((d-8)*4,0,255).astype(np.uint8))
    c.putalpha(m); return c
# 조각: (그림, 왼쪽, 위)
P=lambda img,box,s=0:(cut(img,box,s),box)
bookA=P(A,(403,153,573,408),7); titleA=P(A,(395,100,700,140)); capA=P(A,(395,420,700,455))
bookB=P(B,(282,217,404,400),5); phone=P(B,(569,148,722,468),22); titleB=P(B,(420,102,660,142)); ref=P(B,(420,240,550,306)); line=P(B,(403,300,562,316)); kid=P(B,(740,236,836,352))
tagA=P(A,(780,28,945,56)); tagB=P(B,(780,570-540,945,56+8))
def base():
    im=bg.copy().convert('RGBA'); return im
keep=[(0,0,240,80),(100,185,230,360),(870,505,960,540)]
def fixed(im):
    for b in keep: im.paste(A.crop(b),b[:2])
def put(im,p,cx=None,cy=None,sx=1,sy=1,a=1.0,w=None,h=None):
    c,box=p
    if a<=0: return
    W=w if w is not None else c.width*sx; H=h if h is not None else c.height*sy
    if W<2 or H<2: return
    cx=(box[0]+box[2])/2 if cx is None else cx; cy=(box[1]+box[3])/2 if cy is None else cy
    r=c.resize((max(1,round(W)),max(1,round(H))),Image.LANCZOS)
    if a<1: r.putalpha(r.getchannel('A').point(lambda v:int(v*a)))
    im.alpha_composite(r,(round(cx-r.width/2),round(cy-r.height/2)))
cl=lambda t:max(0,min(1,t))
ease=lambda t:(lambda t:t*t*(3-2*t))(cl(t))
back=lambda t:(lambda t:1+2.7*(t-1)**3+1.7*(t-1)**2)(cl(t))
lerp=lambda a,b,t:a+(b-a)*t
ctr=lambda p:((p[1][0]+p[1][2])/2,(p[1][1]+p[1][3])/2)
def textA(im,t):
    k=ease(t/.35); put(im,titleA,cy=ctr(titleA)[1]-30*k,a=1-k); put(im,capA,cy=ctr(capA)[1]+30*k,a=1-k); put(im,tagA,a=1-ease(t/.5))
def textB(im,u,lx=True):
    put(im,tagB,a=ease(u)); 
    k=ease((u-.55)/.45); put(im,titleB,cy=ctr(titleB)[1]+24*(1-k),a=k)
def linkB(im,u):
    k=ease((u-.6)/.3)
    if k>0:
        c,box=line; cr=(c.crop((0,0,max(2,int(c.width*k)),c.height)),(box[0],box[1],box[0]+max(2,int(c.width*k)),box[3])); put(im,cr)
    put(im,ref,a=ease((u-.72)/.25))
    q=(u-.7)/.3
    if q>0: put(im,kid,sx=back(q),sy=back(q),a=ease(q*2))
# 시안 1: 책이 옮겨 가며, 책 뒤에서 폰이 나옴
def v1(u):
    im=base(); textA(im,u); textB(im,u)
    k=ease(u/.7); (ax,ay),(bx,by)=ctr(bookA),ctr(bookB); x=lerp(ax,bx,k); y=lerp(ay,by,k); w=lerp(170,122,k); h=lerp(255,183,k)
    q=ease((u-.15)/.65); px,py=ctr(phone)
    put(im,phone,cx=lerp(x,px,q),cy=lerp(y,py,q),w=lerp(w*.9,153,q),h=lerp(h,320,q),a=cl(q*2.5))
    put(im,bookA,cx=x,cy=y,w=w,h=h,a=1-ease((u-.1)/.4)) if False else None
    put(im,bookB,cx=x,cy=y,w=w,h=h); put(im,bookA,cx=x,cy=y,w=w,h=h,a=1-ease(u/.45))
    linkB(im,u); fixed(im); return im
# 시안 2: 책이 뒤집히며 폰으로 바뀌고, 책은 왼쪽으로 갈라져 나옴
def v2(u):
    im=base(); textA(im,u); textB(im,u); (ax,ay)=ctr(bookA); px,py=ctr(phone)
    if u<.3: put(im,bookA,sx=max(.02,np.cos(ease(u/.3)*np.pi/2)),sy=1+.06*ease(u/.3))
    else:
        o=ease((u-.3)/.25); m=ease((u-.55)/.35)
        x=lerp(ax,px,m); y=lerp(280,py,o)
        bx,by=ctr(bookB); put(im,bookB,cx=lerp(ax,bx,m),cy=by,a=cl(m*3))
        put(im,phone,cx=x,cy=y,w=max(3,153*np.sin(o*np.pi/2)),h=lerp(270,320,o))
    linkB(im,u); fixed(im); return im
# 시안 3: 빛 줄로 접었다가 펼침
def v3(u):
    box=(240,80,900,500); Y=282
    def squeeze(src,s):
        im=base(); c=src.crop(box); h=max(2,int(c.height*s)); r=c.resize((c.width,h),Image.LANCZOS); b0=bg.crop((box[0],Y-h//2,box[2],Y-h//2+h)); im.paste(r,(box[0],Y-h//2)); return im
    if u<.4: im=squeeze(A,1-.985*ease(u/.4))
    elif u<.55: im=squeeze(A if u<.47 else B,.015)
    else: im=squeeze(B,.015+.985*ease((u-.55)/.45))
    g=cl((u-.2)/.2)*cl((.8-u)/.2)
    if g>0:
        x0,x1=290,850; n=x1-x0; t=np.linspace(0,1,n)[None,:,None]
        col=np.where(t<.5,np.array([255,79,163])+(255-np.array([255,79,163]))*(t*2),255+(np.array([80,240,170])-255)*((t-.5)*2))
        ln=Image.fromarray(np.repeat(col,5,axis=0).astype(np.uint8)).convert('RGBA'); ln.putalpha(int(255*g))
        glow=Image.new('RGBA',(960,540),(0,0,0,0)); glow.alpha_composite(ln,(x0,Y-2)); im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(9))); im.alpha_composite(glow)
    im.paste(A.crop((780,28,945,56)) if u<.5 else B.crop((780,28,945,64)),(780,28)); fixed(im); return im
FPS=30
for n,(fn,dur) in enumerate([(v1,1.2),(v2,1.4),(v3,1.2)],1):
    p=subprocess.Popen(['ffmpeg','-nostdin','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','960x540','-r',str(FPS),'-i','-','-c:v','libx264','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',f'{S}/변신_시안{n}.mp4'],stdin=subprocess.PIPE)
    frames=[A]*36
    for i in range(int(dur*FPS)+1): frames.append(fn(i/(dur*FPS)).convert('RGB'))
    frames+= [B]*48
    for f in frames: p.stdin.write(f.tobytes())
    p.stdin.close(); p.wait()
    mids=[fn(u).convert('RGB').resize((480,270)) for u in (.15,.35,.55,.75,.95)]
    W=Image.new('RGB',(2420,270),(255,0,0)); [W.paste(m,(i*485,0)) for i,m in enumerate(mids)]; W.save(f'{S}/strip{n}.png')
W=Image.new('RGB',(2420,830),(255,255,255)); [W.paste(Image.open(f'{S}/strip{n}.png'),(0,(n-1)*280)) for n in (1,2,3)]; W.save(f'{S}/strips.png')
