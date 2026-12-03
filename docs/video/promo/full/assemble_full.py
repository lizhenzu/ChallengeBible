import re,sys
S='/tmp/claude-0/-home-user-ChallengeBible/42c3d485-0b43-53ef-b0dd-101ea2aa6a30/scratchpad'
sys.path.insert(0,S+'/poster')
from av import family,friends
par=open(S+'/parent/index.html',encoding='utf-8').read()
extra=open(S+'/intro/extra.css',encoding='utf-8').read()
body=open(S+'/intro/body.html',encoding='utf-8').read()
isc=open(S+'/intro/scenes.js',encoding='utf-8').read()
pg=open(S+'/poster/poster_G.html',encoding='utf-8').read()

# ── 포스터 조각 ──
styles=re.findall(r'<style>(.*?)</style>',pg,re.S)
css=''.join(styles)
keep=[]
for sel,decl in re.findall(r'([^{}]+)\{([^{}]*)\}',css):
    sel=sel.strip()
    if re.match(r'^\.(abs|grid|qr|tag|ds|gn)\b',sel):
        for a in ['abs','grid','qr','tag','ds','gn']: sel=re.sub(r'\.'+a+r'\b','.pg'+a,sel)
        keep.append(sel+'{'+decl+'}')
pgcss='\n'.join(keep)+'''
#pg .pgabs{position:absolute} #pg{overflow:hidden}
.pgG{position:absolute;inset:0}
#pgcta{position:absolute;left:0;right:0;top:360px;height:230px;background:linear-gradient(90deg,rgba(2,15,12,0),rgba(2,15,12,.9) 12%,rgba(2,15,12,.9) 88%,rgba(2,15,12,0));display:flex;align-items:center;justify-content:center;opacity:0;z-index:30}
#pgcta .h1{font-size:92px;font-weight:900;letter-spacing:-0.04em}
'''
frag=pg.split('<body>')[1].split('</body>')[0]
frag=re.sub(r'<!--G:(\w+)-->',lambda m:f'<div class="pgG" id="pg_{m.group(1)}">',frag)
frag=frag.replace('<!--E-->','</div>')
for a in ['abs','grid','qr','tag','ds','gn']: frag=re.sub(r'class="'+a+r'"','class="pg'+a+'"',frag)
pgsec='<section class="scene" id="pg">'+frag+'<div id="pgcta"><div class="h1" id="pgct"></div></div></section>'

# ── 도입 장면 본문 ──
body=body.replace('ONE POINT','ONE WORD').replace('ONE MISSION','ONE CHALLENGE')
body=re.sub(r'<div class="pq" id="p4q">.*?</div>','<div class="pq" id="p4q">오늘 하루, 가족과 친구와 함께<br>말씀 앞에 한 걸음씩 <b>나아갑니다.</b></div>',body,flags=re.S)
html=par
html=html.replace('</style>',extra+'\n'+pgcss+'\n</style>',1)
html=html.replace('flash: i === 2 }','flash: i === 4 }',1)
html=html.replace('<div class="glow" id="glow"></div>','<div class="glow" id="glow"></div>\n'+body,1)
html=html.replace('<div class="st"><span class="n">03</span><span class="x">오늘 첫 미션 시작</span></div>','<div class="st"><span class="n">03</span><span class="x">오늘 첫 미션 시작</span></div>\n        <div class="st"><span class="n">04</span><span class="x">자녀와 가족팀 만들기</span></div>',1)
html=re.sub(r'<!-- S11 엔딩 -->.*?</section>',lambda m:pgsec,html,count=1,flags=re.S)
html=html.replace("mk(.45, '원형 확장 전환')","mk(1.3, '원형 확장 전환 · 미션 카드 등장')")
html=html.replace('홍보영상 1-A 학부모용 (민트)','홍보영상 1-A 학부모용 (전체)')

# ── 스크립트 ──
head=isc.split('// ── 장면(차분한 톤) ──')[0]
head=head.split("let spr = '';")[0]
fam=family(250).replace('`','').replace('"cf"','"cf4"').replace('#cf)','#cf4)');frd=friends(250).replace('`','').replace('"cg"','"cg4"').replace('#cg)','#cg4)')
p4svg='''
const FAM = `%s`, FRD = `%s`;
let stairs = '';
for (let i = 0; i < 5; i++) { const h = 80 + i * 62; stairs += `<rect class="stp s5" x="${70 + i * 128}" y="${780 - h}" width="122" height="${h}" rx="14" fill="${['#0E5A48','#12684F','#157A5D','#1A8C6A','#22B35E'][i]}" stroke="#8FD9B6" stroke-width="4" style="transform-origin:${70 + i * 128 + 61}px 780px;transform-box:view-box"/>`; }
$('#p4svg').innerHTML = `${glow(400, 420, 330)}<path d="M40 790 H760" stroke="#8FD9B6" stroke-width="6" stroke-linecap="round" opacity=".6"/>${stairs}
  <g id="a4f" transform="translate(150,230)">${FAM}</g><g id="a4g" transform="translate(440,130)">${FRD}</g>
  <text id="a4fl" x="275" y="520" text-anchor="middle" font-size="40" font-weight="800" fill="#FBFBF8" font-family="inherit">가족팀</text>
  <text id="a4gl" x="565" y="420" text-anchor="middle" font-size="40" font-weight="800" fill="#FBFBF8" font-family="inherit">친구팀</text>
  <path id="a4ar" d="M120 740 L690 250" fill="none" stroke="#3DF2A6" stroke-width="7" stroke-dasharray="14 18" stroke-linecap="round" opacity="0"/>`;
''' % (fam,frd)
funcs='const rise ='+isc.split('const rise =')[1].split('function p5(')[0]
funcs=re.sub(r'function p4\(tl, t\) \{[^\n]*\n','',funcs,count=1)
funcs=funcs.replace('One Point ·','One Word ·').replace('[하나의] 공동체','[하나의] 팀')
pt='function pt('+isc.split('function pt(')[1].split('function pe(')[0]
newp4='''function p4(tl, t) { return pv(tl, t, 'p4', 'One Challenge · 가족팀 · 친구팀과 함께 한 걸음씩', '[하나의] 도전', t => {
  $$('#p4svg .s5').forEach((r, i) => tl.fromTo(r, { scaleY: .02, opacity: 0 }, { scaleY: 1, opacity: 1, duration: .5, ease: 'back.out(1.5)' }, t + 1.0 + i * .22));
  rise(tl, '#a4f', t + 2.0, 40); rise(tl, '#a4g', t + 2.5, 40);
  tl.fromTo('#a4fl', { opacity: 0 }, { opacity: 1, duration: .4 }, t + 2.4); tl.fromTo('#a4gl', { opacity: 0 }, { opacity: 1, duration: .4 }, t + 2.9);
  tl.to('#a4ar', { opacity: .7, duration: .5 }, t + 3.2); }); }
'''
pgjs=open(S+'/full/scene12.js',encoding='utf-8').read()
key='const hold = (tl, from, to) => tl.set({}, {}, to);'
assert key in html
html=html.replace(key,key+'\n'+head+p4svg+funcs+newp4+pt+pgjs,1)
html=html.replace("[scene1, scene2, scene3, scene4, scene5, scene6, scene7, scene8, scene9, scene10, scene11]","[p1, p2, p3, p4, pt, scene3, scene4, scene5, scene6, scene7, scene8, scene9, scene10, scene12]")

def R(a,b):
    global html
    assert a in html,a
    html=html.replace(a,b,1)
R('<div class="ptxt">점수가 쌓여요</div>','<div class="ptxt">점수가 쌓여요<br>성장 단계가 올라가요</div>')
R("혼자가 아니라, [함께] 읽는 성경","각자 읽고, [함께] 격려하는 성경")
R("부모님이 매일 자녀를 위해<br>짧은 축복 기도를 올려요.","부모님이 매일 자녀를 위한<br>축복 기도문을 읽고 기도해요.")
R('<span class="neon">앱에서 언제 어디서나.</span>','<span class="neon">폰에 바로가기를 만들어 언제 어디서나.</span>')
R('<div class="st"><span class="n">02</span><span class="x">자녀가 속한 부서에 참여</span></div>','<div class="st"><span class="n">02</span><span class="x">폰에 바로가기 설치 <small>(크롬 · 사파리)</small></span></div>\n        <div class="st"><span class="n">03</span><span class="x">자녀가 속한 부서에 참여</span></div>')
R('<div class="st"><span class="n">03</span><span class="x">오늘 첫 미션 시작</span></div>','<div class="st"><span class="n">04</span><span class="x">오늘 첫 미션 시작</span></div>')
R('<div class="st"><span class="n">04</span><span class="x">자녀와 가족팀 만들기</span></div>','<div class="st"><span class="n">05</span><span class="x">자녀와 가족팀 만들기</span></div>')
R("mk(3.4, '참여 방법 3단계 · QR 자리')","mk(5.0, '참여 방법 5단계 · QR 자리')")
html=html.replace('</style>','.steps{margin-top:34px!important;gap:16px!important}.st{padding:18px 40px!important}.st .n{font-size:46px!important}.st .x{font-size:42px!important}.st small{font-size:30px;font-weight:600;color:#4A5A53}.mt{height:236px!important}.mt .k{margin-top:36px!important}\n</style>',1)
_h,_b=html.split('<body>',1)
_b,_sc=_b.split('<script src=',1)
_b=_b.replace('도전!!!','도전<span class="ex"><i></i><i></i><i></i></span>')  # EX3
html=_h+'<body>'+_b+'<script src='+_sc
open(S+'/full/index.html','w',encoding='utf-8').write(html)
print('ok',len(html))
