import re,random
from av import av,family,friends
src=open('gen.py',encoding='utf-8').read()
BASE=re.search(r"BASE='''(.*?)'''",src,re.S).group(1)
exec(src[src.index("ST='stroke"):src.index("PROG=")])
random.seed(11)
TITLE='도전<span class="ex"><i></i><i></i><i></i></span> 성경말씀'
progs=[('m','#F59E0B','도전!!!성경미션','pp_m','','말씀 · 퀴즈 · 기도 · 암송'),('r','#3B82F6','도전!!!성경통독','pp_r','','장마다 체크 · 진도율'),('w','#B7791F','도전!!!성경필사','pp_w','','본문 따라 쓰기 · 절 진도'),('p','#8B5CF6','365축복기도','pp_p','자녀를 위한','부모님의 도전 · 하루 한 편')]
cx=[285,735,1185,1635]
PT=282; VIS=440; PW=400   # 폰 윗면 y, 보이는 높이, 폭
H=BASE+'''<style>.tag{position:absolute;display:flex;align-items:center;gap:10px;padding:8px 24px 8px 12px;border-radius:44px;font-weight:900;letter-spacing:-0.03em;white-space:nowrap;box-shadow:0 8px 24px rgba(0,0,0,.45);transform:translateX(-50%);font-size:35px}
.tag small{display:block;font-size:17px;font-weight:700;opacity:.92;margin-bottom:-4px}.gn{position:absolute;text-align:center;font-weight:800;transform:translateX(-50%)}
.ds{position:absolute;transform:translateX(-50%);font-size:25px;font-weight:600;color:#d8efe5;white-space:nowrap}</style>
<div class="abs" style="inset:0;background:radial-gradient(ellipse at 50% 42%,#0E6B52 0%,#07382B 40%,#020F0C 100%)"></div><div class="grid"></div>'''
# 작은 별
H+='<!--G:stars-->'
for _ in range(150):
    x=random.randint(10,1910);y=random.randint(8,1070);r=random.choice([2,2,3,3,4])
    H+=f'<div class="abs" style="left:{x}px;top:{y}px;width:{r*2}px;height:{r*2}px;border-radius:50%;background:#C9FFE5;opacity:{random.uniform(.25,.85):.2f};box-shadow:0 0 {r*4}px #3DF2A6"></div>'
H+='<!--E--><!--G:svg-->'
S='<svg class="abs" style="inset:0" width="1920" height="1080" viewBox="0 0 1920 1080"><defs><radialGradient id="gl"><stop offset="0" stop-color="#3DF2A6" stop-opacity=".6"/><stop offset="1" stop-color="#3DF2A6" stop-opacity="0"/></radialGradient><radialGradient id="mn"><stop offset="0" stop-color="#FFF3C4" stop-opacity=".7"/><stop offset="1" stop-color="#FFF3C4" stop-opacity="0"/></radialGradient><linearGradient id="bm" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#3DF2A6" stop-opacity=".0"/><stop offset=".6" stop-color="#9DFFD3" stop-opacity=".28"/><stop offset="1" stop-color="#9DFFD3" stop-opacity="0"/></linearGradient></defs>'
S+='<circle cx="1500" cy="110" r="300" fill="url(#mn)"/>'
for x in cx:
    S+=f'<path d="M{x-60} 740 L{x-150} 200 L{x+150} 200 L{x+60} 740Z" fill="url(#bm)"/><circle cx="{x}" cy="{PT+240}" r="330" fill="url(#gl)"/>'
S+=f'<line x1="{cx[0]}" y1="190" x2="{cx[-1]}" y2="190" stroke="#C9FFE5" stroke-width="3" stroke-dasharray="3 12" stroke-linecap="round" opacity=".6"/>'
def star(x,y,r,op=1):
    return f'<g transform="translate({x},{y})" opacity="{op}"><circle r="{r*1.3}" fill="#3DF2A6" opacity=".22"/><path d="M0 {-r*1.6} L{r*.22} {-r*.22} L{r*1.6} 0 L{r*.22} {r*.22} L0 {r*1.6} L{-r*.22} {r*.22} L{-r*1.6} 0 L{-r*.22} {-r*.22}Z" fill="#fff"/></g>'
for sx,sy,r in [(70,330,20),(500,230,13),(960,240,16),(1410,235,13),(1850,330,22),(60,640,16),(1860,640,14),(960,720,12),(200,150,12),(1760,175,12),(1080,120,10)]: S+=star(sx,sy,r,.9)
S+='<path d="M1250 40 L1100 130" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/><path d="M330 70 L230 130" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".4"/></svg>'
H+=S+'<!--E-->'
for i,((k,c,n,im,pre,ds),x) in enumerate(zip(progs,cx)):
    H+=f'<!--G:ph{i}-->'
    H+=f'<div class="tag" style="left:{x}px;top:{190-34-(10 if pre else 0)}px;background:{c}"><span style="display:flex;width:52px;height:52px;border-radius:50%;background:rgba(255,255,255,.22);align-items:center;justify-content:center">{icon(k,36)}</span><span>{"<small>"+pre+"</small>" if pre else ""}{n}</span></div>'
    H+=f'<div class="ds" style="left:{x}px;top:{190+44}px">{ds}</div>'
    H+=f'<div class="abs" style="left:{x-PW/2}px;top:{PT}px;width:{PW}px;height:{VIS}px;overflow:hidden;-webkit-mask-image:linear-gradient(#000 70%,transparent 100%);mask-image:linear-gradient(#000 70%,transparent 100%)"><img src="{im}.png" style="width:{PW}px;display:block;filter:drop-shadow(0 20px 28px rgba(0,0,0,.5))"></div><!--E-->'
H+='<!--G:title-->'
H+='''<div class="abs" style="left:62px;top:30px;font-size:19px;font-weight:700;letter-spacing:.08em;color:#cfe5db">대한예수교장로회</div>
<div class="abs" style="left:60px;top:56px;font-size:30px;font-weight:800;letter-spacing:.14em;color:#F6C453">잠실새내교회</div>
<div class="abs" style="left:0;right:0;top:20px;text-align:center;font-size:104px;font-weight:900;letter-spacing:-0.05em;line-height:1.1">'''+TITLE.replace('성경말씀','<span class="neon">성경말씀</span>')+''' 플랫폼</div>
<div class="qr" style="right:50px;top:18px;width:112px;height:112px;font-size:18px;background:rgba(3,26,20,.55)">QR<br>넣을 자리</div>'''
H+='<!--E--><!--G:team-->'
H+='<div class="abs" style="left:50%;top:730px;transform:translateX(-50%);display:flex;align-items:center;gap:18px;padding:6px 32px;border-radius:50px;background:rgba(61,242,166,.12);border:3px solid #3DF2A6;box-shadow:0 0 36px rgba(61,242,166,.35);white-space:nowrap"><span style="display:flex">'+family(50)+'</span><b style="font-size:34px;letter-spacing:-0.03em">가족팀</b><span style="font-size:28px;color:#8FD9B6">·</span><span style="display:flex">'+friends(50)+'</span><b style="font-size:34px;letter-spacing:-0.03em">친구팀</b><span style="font-size:26px;font-weight:600;color:#cfe5db;margin-left:8px">직접 만들어 함께 모아요</span></div>'
H+='<!--E--><!--G:gens-->'
gens=[('영아부','baby'),('유아부','toddler'),('유치부','pre'),('유년부','kid'),('초등부','ele'),('중등부','mid'),('고등부','high'),('청년부','young'),('장년부','adult')]
cols=['#F6C453','#F59E0B','#F2784B','#EF4444','#C94BA0','#8B5CF6','#4F7BE8','#2BA3C9','#22B35E']
H+='<div class="abs" style="left:0;right:0;top:806px;text-align:center;font-size:26px;font-weight:900;letter-spacing:-0.03em">영아부터 장년까지, <span style="color:#F6C453">누구나 함께</span></div>'
H+='<svg class="abs" style="inset:0" width="1920" height="1080"><defs><linearGradient id="lg"><stop offset="0" stop-color="#F6C453"/><stop offset=".5" stop-color="#C94BA0"/><stop offset="1" stop-color="#22B35E"/></linearGradient></defs><line x1="300" y1="866" x2="1620" y2="866" stroke="url(#lg)" stroke-width="5" opacity=".9"/></svg>'
for i,((n,e),c) in enumerate(zip(gens,cols)):
    x=300+i*165; d=54
    H+=f'<div class="abs" style="left:{x-d/2}px;top:{866-d/2}px;width:{d}px;height:{d}px;border-radius:50%;border:4px solid {c};overflow:hidden;background:#E6FAF0">{av(e,d-8)}</div><div class="gn" style="left:{x}px;top:{866+d/2+3}px;font-size:19px">{n}</div>'
H+='<!--E--><!--G:slogan-->'
H+='''<div class="abs" style="left:0;right:0;top:948px;text-align:center;font-size:72px;font-weight:900;letter-spacing:-0.04em;line-height:1.1;text-shadow:0 0 30px rgba(61,242,166,.3)">하나의 <span class="neon">말씀</span> · 하나의 <span class="neon">팀</span> · 하나의 <span class="neon">도전</span></div>
<div class="abs" style="left:0;right:0;top:1036px;text-align:center;font-size:24px;font-weight:800;letter-spacing:.32em;color:#8FD9B6">ONE WORD · ONE TEAM · ONE CHALLENGE</div><!--E--></body></html>'''
H=H.replace('도전!!!','도전<span class="ex"><i></i><i></i><i></i></span>')  # EX3: 느낌표 3색
open('poster_G.html','w',encoding='utf-8').write(H)
