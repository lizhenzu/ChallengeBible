import json
S='/tmp/claude-0/-home-user-ChallengeBible/42c3d485-0b43-53ef-b0dd-101ea2aa6a30/scratchpad/poster'
BASE='''<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><style>
@font-face{font-family:P;font-weight:100 900;src:url("PretendardVariable.woff2") format("woff2")}
*{margin:0;padding:0;box-sizing:border-box}body{width:1920px;height:1080px;overflow:hidden;font-family:P,'Noto Sans KR',sans-serif;color:#FBFBF8;background:#04201A}
.neon{color:#3DF2A6;text-shadow:0 0 26px rgba(61,242,166,.5)}.mint{color:#8FD9B6}
.ex{display:inline-flex;gap:.09em;margin:0 .06em;vertical-align:-0.02em}.ex i{position:relative;display:inline-block;width:.2em;height:.78em}
.ex i::before{content:'';position:absolute;left:0;top:0;width:.2em;height:.54em;border-radius:.1em;background:currentColor}
.ex i::after{content:'';position:absolute;left:0;bottom:0;width:.2em;height:.2em;border-radius:50%;background:currentColor}
.ex i:nth-child(1){color:#22B35E}.ex i:nth-child(2){color:#6FA0FF}.ex i:nth-child(3){color:#FF6FAE}
.abs{position:absolute}.grid{position:absolute;inset:0;opacity:.07;background-image:linear-gradient(#8FD9B6 1px,transparent 1px),linear-gradient(90deg,#8FD9B6 1px,transparent 1px);background-size:120px 120px}
.qr{position:absolute;width:170px;height:170px;border-radius:18px;border:4px dashed #8FD9B6;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:27px;font-weight:800;color:#8FD9B6;text-align:center;line-height:1.3;background:rgba(4,32,26,.5)}
.phone{position:absolute;filter:drop-shadow(0 30px 40px rgba(0,0,0,.5))}
</style></head><body>'''
ST='stroke="#8FD9B6" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"'
def icon(k,s=64):
    d={'m':'<rect x="14" y="8" width="72" height="84" rx="12" fill="none" '+ST+'/><path d="M32 52 l14 14 l26 -30" fill="none" stroke="#3DF2A6" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>',
     'r':'<path d="M50 24 C38 15 22 15 10 19 V84 C22 80 38 80 50 90 C62 80 78 80 90 84 V19 C78 15 62 15 50 24 Z" fill="none" '+ST+'/><path d="M50 24 V90" stroke="#3DF2A6" stroke-width="7"/>',
     'w':'<path d="M14 28 H62 M14 48 H52 M14 68 H40" '+ST+'/><path d="M56 88 L62 68 L86 44 L96 54 L72 78 Z" fill="#3DF2A6"/>',
     'p':'<rect x="10" y="16" width="80" height="76" rx="12" fill="none" '+ST+'/><path d="M10 38 H90 M32 8 V24 M68 8 V24" '+ST+'/><path d="M50 82 C35 72 28 64 28 57 C28 50 34 47 39 47 C44 47 48 50 50 53 C52 50 56 47 61 47 C66 47 72 50 72 57 C72 64 65 72 50 82 Z" fill="#FF6FAE"/>',
     'f':'<circle cx="50" cy="26" r="14" fill="#8FD9B6"/><circle cx="22" cy="62" r="13" fill="#3DF2A6"/><circle cx="78" cy="62" r="13" fill="#FF6FAE"/><path d="M50 40 L24 52 M50 40 L76 52 M35 66 H65" '+ST+'/>'}[k]
    return f'<svg width="{s}" height="{s}" viewBox="0 0 100 100">{d}</svg>'
PROG=[('m','도전!!!성경미션','말씀 · 퀴즈 · 기도 · 암송'),('r','성경통독','장마다 체크 · 진도율'),('w','성경필사','본문 따라 쓰기 · 절 진도'),('p','자녀를 위한 365축복기도','부모님의 도전'),('f','가족팀','가족이 함께 모아요')]
def book(x,y,s):
    L=''.join(f'<path d="M-235 {-10+i*36} H-45 M45 {-10+i*36} H235" stroke="#C9D6D0" stroke-width="6" stroke-linecap="round"/>' for i in range(5))
    return f'<g transform="translate({x},{y}) scale({s})"><path d="M0 -40 C-80 -80 -190 -85 -280 -60 V190 C-190 170 -80 175 0 215 Z" fill="#F2F6F4" {ST}/><path d="M0 -40 C80 -80 190 -85 280 -60 V190 C190 170 80 175 0 215 Z" fill="#F2F6F4" {ST}/>{L}<path d="M0 -40 V215" {ST}/></g>'
TITLE='도전<span class="ex"><i></i><i></i><i></i></span> 성경말씀'

# ── A: 한 권의 말씀 ──
cards=[(80,400),(390,310),(815,275),(1240,310),(1550,400)]
A=BASE+'''<div class="abs" style="inset:0;background:radial-gradient(ellipse at 50% 62%,#12684F 0%,#04201A 72%)"></div><div class="grid"></div>
<div class="abs" style="left:90px;top:64px;font-size:34px;font-weight:800;letter-spacing:.14em;color:#8FD9B6">잠실새내교회</div>
<div class="qr" style="right:70px;top:50px">QR<br>넣을 자리</div>
<div class="abs" style="left:0;right:0;top:50px;text-align:center;font-size:130px;font-weight:900;letter-spacing:-0.05em;line-height:1.1">'''+TITLE.replace('성경말씀','<span class="neon">성경말씀</span>')+'''</div>
<div class="abs" style="left:0;right:0;top:206px;text-align:center;font-size:34px;font-weight:800;letter-spacing:.2em;color:#8FD9B6">ONE POINT · ONE TEAM · ONE MISSION</div>
<svg class="abs" style="inset:0" width="1920" height="1080" viewBox="0 0 1920 1080"><defs><radialGradient id="g"><stop offset="0" stop-color="#3DF2A6" stop-opacity=".55"/><stop offset="1" stop-color="#3DF2A6" stop-opacity="0"/></radialGradient></defs>
<circle cx="960" cy="700" r="520" fill="url(#g)"/>'''
for (x,y) in cards: A+=f'<path d="M{x+145} {y+210} C{x+145} 580 960 580 960 650" fill="none" stroke="#8FD9B6" stroke-width="5" stroke-dasharray="4 14" stroke-linecap="round" opacity=".7"/>'
A+=book(960,700,.9)+'</svg>'
for (x,y),(k,n,d) in zip(cards,PROG):
    sz=40 if len(n)<10 else 33
    pre=''
    if k=='p': pre='<div style="font-size:24px;font-weight:700;color:#8FD9B6;margin-top:6px">자녀를 위한</div>'; n='365축복기도'; sz=40
    A+=f'<div class="abs" style="left:{x}px;top:{y}px;width:290px;height:210px;border-radius:30px;background:linear-gradient(160deg,#136B55,#0E5A48);border:3px solid rgba(143,217,182,.55);padding:26px 24px;box-shadow:0 20px 50px rgba(0,0,0,.4)">{icon(k,64)}{pre}<div style="margin-top:{4 if pre else 14}px;font-size:{sz}px;font-weight:900;letter-spacing:-0.04em;white-space:nowrap">{n}</div><div style="margin-top:8px;font-size:26px;font-weight:600;color:#CFE6DD;white-space:nowrap">{d}</div></div>'
A+='''<img class="phone" src="ph_home.png" style="left:-40px;top:640px;width:330px;transform:rotate(-9deg)"><img class="phone" src="ph_word.png" style="right:-40px;top:640px;width:330px;transform:rotate(9deg)">
<div class="abs" style="left:330px;right:330px;top:930px;text-align:center;font-size:50px;font-weight:900;letter-spacing:-0.04em;line-height:1.28">하나의 말씀으로, 하나의 공동체가 되어,<br><span class="neon">하나의 사명을 향해.</span></div></body></html>'''
open(S+'/poster_A.html','w',encoding='utf-8').write(A)

# ── B: 자라는 길 ──
B=BASE+'''<div class="abs" style="inset:0;background:linear-gradient(180deg,#05241D 0%,#0B4A3B 58%,#12684F 100%)"></div><div class="grid"></div>
<div class="abs" style="left:1260px;top:-100px;width:900px;height:900px;border-radius:50%;background:radial-gradient(circle,rgba(61,242,166,.38) 0%,rgba(61,242,166,0) 62%)"></div>
<div class="abs" style="left:100px;top:70px;font-size:34px;font-weight:800;letter-spacing:.14em;color:#8FD9B6">잠실새내교회</div>
<div class="abs" style="left:100px;top:120px;font-size:150px;font-weight:900;letter-spacing:-0.05em;line-height:1.1">'''+TITLE.replace('성경말씀','<span class="neon">성경말씀</span>')+'''</div>
<div class="abs" style="left:100px;top:310px;font-size:56px;font-weight:900;letter-spacing:-0.04em;line-height:1.35;width:1100px">하나의 말씀으로, 하나의 공동체가 되어,<br><span class="neon">하나의 사명을 향해.</span></div>
<div class="abs" style="left:100px;top:490px;font-size:32px;font-weight:800;letter-spacing:.18em;color:#8FD9B6">ONE POINT · ONE TEAM · ONE MISSION</div>
<img class="phone" src="ph_home.png" style="left:1190px;top:90px;width:420px;transform:rotate(5deg)">
<svg class="abs" style="inset:0" width="1920" height="1080" viewBox="0 0 1920 1080">
<path d="M0 760 C 300 690 520 780 820 740 S 1400 660 1920 720 V1080 H0 Z" fill="#0E5A48"/>
<path d="M0 860 C 360 800 700 900 1020 850 S 1560 790 1920 840 V1080 H0 Z" fill="#0B4A3B"/>
<path id="road" d="M-20 960 C 360 1000 520 880 800 905 S 1180 960 1420 880 S 1740 800 1960 850" fill="none" stroke="#8FD9B6" stroke-width="16" stroke-linecap="round" opacity=".55"/>
<path d="M-20 960 C 360 1000 520 880 800 905 S 1180 960 1420 880 S 1740 800 1960 850" fill="none" stroke="#3DF2A6" stroke-width="5" stroke-dasharray="3 26" stroke-linecap="round"/></svg>
<div id="ms"></div>
<div class="qr" style="right:60px;top:50px">QR<br>넣을 자리</div>
<script>
const P=''' + json.dumps([{'k':k,'n':n,'d':d} for k,n,d in PROG],ensure_ascii=False) + ''';
const ICON=''' + json.dumps({k:icon(k,62) for k,_,_ in PROG},ensure_ascii=False) + ''';
const road=document.getElementById('road'),L=road.getTotalLength(),ms=document.getElementById('ms');
[.12,.31,.5,.69,.88].forEach((f,i)=>{const pt=road.getPointAtLength(L*f),p=P[i],sz=p.n.length<10?34:28;
 const el=document.createElement('div');el.style.cssText=`position:absolute;left:${pt.x-130}px;top:${pt.y-190}px;width:260px;text-align:center`;
 el.innerHTML=`<div style="width:110px;height:110px;margin:0 auto;border-radius:50%;background:linear-gradient(160deg,#136B55,#0E5A48);border:4px solid #8FD9B6;display:flex;align-items:center;justify-content:center;box-shadow:0 14px 34px rgba(0,0,0,.45)">${ICON[p.k]}</div><div style="margin-top:14px;font-size:${sz}px;font-weight:900;letter-spacing:-0.04em;white-space:nowrap">${p.n}</div><div style="margin-top:4px;font-size:23px;font-weight:600;color:#CFE6DD;white-space:nowrap">${p.d}</div>`;
 ms.appendChild(el);});
</script></body></html>'''
open(S+'/poster_B.html','w',encoding='utf-8').write(B)

# ── C: 슬로건 중심 + 폰 팬 ──
C=BASE+'''<div class="abs" style="inset:0;background:radial-gradient(ellipse at 76% 45%,#14735A 0%,#0B4A3B 40%,#04201A 85%)"></div><div class="grid"></div>
<div class="abs" style="left:90px;top:64px;font-size:34px;font-weight:800;letter-spacing:.14em;color:#8FD9B6">잠실새내교회</div>
<div class="abs" style="left:90px;top:112px;font-size:78px;font-weight:900;letter-spacing:-0.05em">'''+TITLE.replace('성경말씀','<span class="neon">성경말씀</span>')+'''</div>
<div class="abs" style="left:90px;top:250px;width:1000px">'''
for t,tag in [('하나의 <span class="neon">말씀</span>으로,','ONE POINT'),('하나의 <span class="neon">공동체</span>가 되어,','ONE TEAM'),('하나의 <span class="neon">사명</span>을 향해.','ONE MISSION')]:
    C+=f'<div style="display:flex;align-items:center;gap:30px;margin-bottom:6px"><div style="font-size:92px;font-weight:900;letter-spacing:-0.05em;line-height:1.16;white-space:nowrap">{t}</div></div><div style="margin:-6px 0 22px 6px;display:inline-block;padding:6px 22px;border-radius:999px;border:3px solid #8FD9B6;color:#8FD9B6;font-size:27px;font-weight:800;letter-spacing:.14em">{tag}</div><br>'
C+='''</div>
<img class="phone" src="ph_done.png" style="left:1180px;top:130px;width:360px;transform:rotate(-8deg)"><img class="phone" src="ph_word.png" style="left:1400px;top:60px;width:420px;z-index:2"><img class="phone" src="ph_home.png" style="left:1620px;top:190px;width:340px;transform:rotate(8deg)">
<div class="abs" style="left:60px;right:60px;bottom:48px;height:210px;border-radius:34px;background:rgba(14,90,72,.72);border:3px solid rgba(143,217,182,.45);display:flex;align-items:center;padding:0 40px;gap:26px;z-index:5">'''
for k,n,d in PROG:
    sz=34 if len(n)<10 else 28
    C+=f'<div style="flex:1;display:flex;flex-direction:column;align-items:flex-start;gap:6px">{icon(k,56)}<div style="font-size:{sz}px;font-weight:900;letter-spacing:-0.04em;white-space:nowrap;margin-top:4px">{n}</div><div style="font-size:23px;font-weight:600;color:#CFE6DD;white-space:nowrap">{d}</div></div>'
C+='''<div class="qr" style="position:relative;width:150px;height:150px;font-size:24px;flex:none">QR<br>넣을 자리</div></div></body></html>'''
open(S+'/poster_C.html','w',encoding='utf-8').write(C)
print('ok')
