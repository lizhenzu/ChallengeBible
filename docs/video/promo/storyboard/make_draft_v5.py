# -*- coding: utf-8 -*-
# 어른용 개편 초안(HTML): 기존 1-A 2차 개선본 뼈대 100% 유지 + 새 컷만 삽입. 기존 컷은 full/cuts 의 실제 캡처.
import sys, os, io, base64, json, html
HERE = os.path.dirname(os.path.abspath(__file__))
ns = {'__file__': os.path.join(HERE, 'make_storyboard.py')}
sys.argv = ['x', os.devnull]
_src = open(os.path.join(HERE, 'make_storyboard.py'), encoding='utf-8').read()
for _a, _b in [
    ("'영아':'av10'}", "'영아':'av10','나_졸음':'av11','나_번쩍':'av12'}"),
    ("_MAP = {'#3b82c4':'아빠'", "_MAP = {'#3b82c4':'나'"),
    ("name = who or _MAP.get(shirt, '어린이')", "name = who or _MAP.get(shirt, '어린이')\n    if name == '나': name = {'closed':'나_졸음','wide':'나_번쩍'}.get(eyes, '나')"),
    ('졸다 눈 뜨는 아빠', '졸다 눈 뜨는 나(안경 쓴 주인공)'),
    ('졸고 있는 아빠 옆에서', '졸고 있는 주인공(나) 옆에서'),
    ('졸던 아빠의 눈이', '졸던 주인공(나)의 눈이')]:
    assert _a in _src, _a
    _src = _src.replace(_a, _b)
exec(_src, ns)
SC = ns['scenes']; CSS0 = ns['CSS']
from PIL import Image
CUTS = os.path.join(HERE, '..', 'full', 'cuts')
meta = json.load(open(os.path.join(CUTS, 'meta.json'), encoding='utf-8'))
def img(fn):
    im = Image.open(os.path.join(CUTS, fn)).convert('RGB'); im = im.resize((520, int(520*im.height/im.width)))
    b = io.BytesIO(); im.save(b, 'JPEG', quality=70)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
byscene = {}
for m in meta['marks']: byscene.setdefault(m['id'], []).append(m)
E = html.escape
NAMES = {'P1':'P1 · 왜 함께 읽을까','P2':'P2 · 하나의 말씀','P3':'P3 · 하나의 팀','P4':'P4 · 하나의 도전','T':'T · 전환','S3':'S3 · 슬로건','S4':'S4 · 4가지 도전','S5':'S5 · 성경미션','S6':'S6 · 성경통독','S7':'S7 · 성경필사','S8':'S8 · 365축복기도','S9':'S9 · 연계','S10':'S10 · 참여 방법 5단계','S12':'S12 · 엔딩(확정 포스터 G)'}
# 글 다듬기: 장면 → (전, 후)
EDIT = {
 'P1': ('교회와 가정이 말씀으로 이어져요', '교회와 가정, 우리 모임이 말씀으로 이어져요'),
 'P3': ('교사 · 부모 · 자녀가 한 팀이에요', '가족 · 친구 · 교사가 한 팀이에요'),
 'S9': ('아이 → 부모님 → 교회가 이어져요 · 하루 5분', '아이 · 어른 → 교회가 이어져요 · 하루 5분'),
 'S10': ('자녀가 속한 부서에 참여 · 자녀와 가족팀 만들기', '내가 속한 부서에 참여 · 가족과 가족팀 만들기'),
}
def keep_row(sid):
    th = ''.join(f'<figure><img src="{img(m["file"])}"><figcaption>{E(m["cap"])}</figcaption></figure>' for m in byscene[sid])
    ed = ''
    if sid in EDIT:
        a, b = EDIT[sid]
        ed = f'<div class="edit"><span class="bd b-edit">글 다듬기</span> <s>{E(a)}</s> → <b>{E(b)}</b><div class="small">화면 속 글자와 나레이션만 바꾸고, 그림 구조는 그대로 둡니다.</div></div>'
    cls = 'row edit-row' if sid in EDIT else 'row'
    tag = '<span class="bd b-edit">글만 다듬기</span>' if sid in EDIT else '<span class="bd b-keep">그대로</span>'
    return f'<div class="{cls}"><div class="rh"><span class="nm">{NAMES[sid]}</span>{tag}</div><div class="th n{len(byscene[sid])}">{th}</div>{ed}</div>'
def new_row(sc, label, extra=''):
    ps = ''.join(f'<div class="pn {"c" if p[0].startswith("구체") else "a"}"><span class="tag">{E(p[0])}</span>{p[1]}</div>' for p in sc['panels'])
    return (f'<div class="row new"><div class="rh"><span class="nm">{E(label)}</span><span class="bd b-new">새로 넣는 컷</span></div>'
            f'<div class="panels">{ps}</div><div class="eff"><b class="k">움직임</b> {E(sc["effect"])}</div><div class="narr"><b class="n">나레이션 초안</b> {E(sc["narr"])}</div>'
            + (f'<div class="note">메모: {E(sc["note"])}</div>' if sc['note'] else '') + extra + '</div>')
def _cimg(fn, w=760):
    im = Image.open(os.path.join(HERE, 'confirmed', fn)).convert('RGB'); im = im.resize((w, int(w*im.height/im.width)))
    b = io.BytesIO(); im.save(b, 'JPEG', quality=82)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
def conf_row(sid, fn, note):
    old = ''.join(f'<figure><img src="{img(m["file"])}"><figcaption>기존 컷 · {E(m["cap"])}</figcaption></figure>' for m in byscene[sid][:1])
    return (f'<div class="row conf"><div class="rh"><span class="nm">{NAMES[sid]}</span><span class="bd b-conf">새 디자인 확정 (2026-12-05)</span></div>'
            f'<div class="cmp">{old}<figure><img src="{_cimg(fn)}"><figcaption>확정 그림 · 이 그림으로 교체</figcaption></figure></div><div class="cnote">{note}</div></div>')
def conf_new(label, fn, note, eff='', narr=''):
    extra = (f'<div class="eff"><b class="k">움직임</b> {E(eff)}</div>' if eff else '') + (f'<div class="narr"><b class="n">나레이션 초안</b> {E(narr)}</div>' if narr else '')
    return (f'<div class="row conf"><div class="rh"><span class="nm">{E(label)}</span><span class="bd b-conf">새 컷 · 디자인 확정 (2026-12-05)</span></div>'
            f'<div class="cmp1"><figure><img src="{_cimg(fn)}"><figcaption>확정 그림 · 이 그림으로 제작</figcaption></figure></div>{extra}<div class="cnote">{note}</div></div>')
def _rimg(rel, w=560):
    im = Image.open(os.path.join(HERE, rel)).convert('RGB'); im = im.resize((w, int(w*im.height/im.width)))
    b = io.BytesIO(); im.save(b, 'JPEG', quality=80)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
def swap_real(sc, rel):
    sc = dict(sc); sc['panels'] = [p if not p[0].startswith('구체') else (p[0], f'<img src="{_rimg(rel)}" style="width:100%;display:block;border-radius:6px">') for p in sc['panels']]
    return sc
def sec(t, s=''): return f'<div class="sec"><div class="st">{E(t)}</div><div class="ss">{E(s)}</div></div>'
CRISIS = dict(SC[7]); CRISIS['effect'] = '체크 달력이 7칸에서 멈춘 채 식어 간다. 졸고 있는 가족(복선에서 본 그 사람) 옆에서 폰 화면(참여자 목록)으로 전환, 이름 옆 「응원하기」 알약만 반짝인다.'
CRISIS['narr'] = '그런데 사람은 누구나 멈추는 날이 있어요. 바쁘고, 지치고, 잠깐 놓치고. 혼자 걷던 길이 끊기는 건 마음이 약해서가 아니에요. 그럴 때 필요한 건 잔소리가 아니라, 곁의 사람이에요.'
FORE = dict(SC[0]); FORE['effect'] = 'P1 첫 컷 뒤에 짧게 붙인다. 가족이 졸고 「쿨…」 글자가 떠올랐다 사라지고, 위 문장이 켜진다(이 가족이 마지막 응원 장면에서 다시 나온다).'
FORE['narr'] = '일요일에 들은 말씀, 월요일 아침에도 기억하고 계신가요? 말씀은 금방 졸음 속으로 흘러가곤 해요.'; FORE['note'] = '복선 · 캐릭터 첫 등장(할머니 · 엄마 · 나 · 청년 · 아이)'
END_NEW = dict(SC[12]); END_NEW['effect'] = '엔딩 ④(표어 3줄)와 ⑤(「오늘부터, 여기서 도전하세요」) 사이에 끼운다. 줄마다 한 번씩 쾅 쌓인다(핵심 순간이라 화면 흔들림 허용). ⑤ 맨 아래에 「다음 영상에서 차근차근 알려 드릴게요」 한 줄을 더한다.'
END_NEW['panels'] = [(SC[12]['panels'][0][0], SC[12]['panels'][0][1])]
END_NEW['note'] = '표어 · 포스터 G는 그대로 · 주소 · 시상 · 점수 숫자 없음'

S_=ns['S']; person=ns['person']; txt=ns['txt']; star=ns['star']; phone=ns['phone']; bar=ns['bar']; rowf=ns['row']; family=ns['family']; nid=ns['nid']; SKIN=ns['SKIN']
def mk(panels, effect, narr, note=''): return dict(panels=panels, effect=effect, narr=narr, note=note)
# 0. 오프닝 훅
HOOK = mk([
 ('추상 · 0~3초 미리보기', S_(nid(), '<rect width="480" height="270" fill="#050f0c"/>'+phone(185,24,110,222,'<rect x="196" y="60" width="88" height="40" rx="8" fill="#fff4cf" stroke="#e0b94a"/>'+txt(240,76,'성경통독 응원',7.5,'#8a6a12',700)+txt(240,92,'오늘도 한 장, 같이!',8,'#222',700))+star(95,60,10)+star(390,80,12)+star(70,170,7)+star(410,190,8)+txt(240,258,'응원이 도착했습니다.',15,'#ffd95a'))),
 ('추상 · 3~5초 되감기', S_(nid(), person(240,200,1.8,'#3b82c4',SKIN[2],'#2b1d15','wide')+txt(240,34,'무슨 일이 있었던 걸까요?',16,'#fff')+txt(240,58,'처음부터 이야기해 볼게요.',12,'#6ee7b7',600)+'<path d="M60 130 l-18 10 l18 10 z M100 130 l-18 10 l18 10 z" fill="#bff5dd" opacity=".8"/>'+'<path d="M420 130 l18 10 l-18 10 z" fill="none"/>'))],
 '검은 화면에서 폰이 「띠링」 울린다 → 졸던 주인공(나)이 눈을 번쩍 뜨고 별이 터진다(3초). 곧바로 화면이 거꾸로 감기며(되감기 효과, 소리도 거꾸로) 「무슨 일이 있었던 걸까요? 처음부터 이야기해 볼게요.」가 켜지고 P1로 이어진다.',
 '응원이 도착했습니다. … 무슨 일이 있었던 걸까요? 처음부터 이야기해 볼게요.',
 '궁금증 + 대표 문구 예고편 · 이 장면은 절정(새 컷 F)에서 같은 모습으로 회수된다 · 첫 5초가 승부처')
# 공감 한 방
EMP = mk([('추상', S_(nid(), ''.join(person(x,205,1.0,c,SKIN[i%5],'#2b1d15','open',who=('청소년' if c=='#8b6fd6' else None)) for i,(x,c) in enumerate([(100,'#3b82c4'),(190,'#e86a8a'),(280,'#f2a03d'),(370,'#8b6fd6')]))+'<g>'+txt(100,100,'1일',13)+txt(190,100,'2일',13)+txt(280,100,'3일',13)+txt(370,100,'멈춤',13,'#ff9b9b')+'</g>'+txt(240,52,'작심삼일, 세 번쯤 해 보셨죠?',19,'#fff')+txt(240,252,'괜찮아요. 우리 모두 그랬어요.',13,'#6ee7b7',600)))],
 '질문 글자가 켜지고, 서로 다른 어른 · 청년 네 명이 각자 3일째에 「멈춤」 글자가 뜬다. 고개를 끄덕이듯 가볍게 흔들린 뒤 「우리 모두 그랬어요」로 위로한다(공감).',
 '작심삼일, 세 번쯤 해 보셨죠? 괜찮아요. 우리 모두 그랬어요. 혼자서는 누구나 그래요.',
 '시청자가 「내 얘기다」 하고 느끼게 하는 컷 · 철학(P2~P4) 앞에서 마음을 연다')
# 호기심 전환
CURI = mk([('추상', S_(nid(), ''.join(f'<rect x="{x}" y="90" width="96" height="120" rx="10" fill="#0c2a22" stroke="#6ee7b7" stroke-dasharray="5 5"/>'+txt(x+48,150,'?',46,'#ffd95a',800)+txt(x+48,230,t,13,'#bff5dd',700) for x,t in [(50,'첫 번째 비밀'),(192,'두 번째 비밀'),(334,'세 번째 비밀')])+txt(240,48,'그런데, 이 도전의 진짜 힘은',17)+txt(240,72,'따로 있어요.',20,'#ffd95a',800)))],
 '도전 4종을 다 보여 준 직후, 별빛이 잠깐 꺼진다. 「?」가 적힌 문 세 개가 차례로 떠오른다(아직 열지 않음) → 다음 컷부터 문이 하나씩 열리며 협업 · 소통 · 응원이 나온다.',
 '그런데요, 이 도전의 진짜 힘은 따로 있어요. 세 가지 비밀을, 하나씩 열어 볼게요.',
 '호기심 전환 컷(S8 뒤) · 세 개의 문 = 협업 · 소통 · 응원')
# 절정 강화 (가족 모두 눈을 뜸)
WAKE = mk([('추상 · 슬로모션 마지막 컷', S_(nid(), ''.join(star(x,y,r) for x,y,r in [(60,40,9),(150,70,7),(240,30,11),(330,70,8),(420,40,10),(90,120,6),(400,130,6)])+family(215,'wide')+txt(240,262,'함께 눈을 떴습니다',15,'#ffd95a')))],
 '응원 말풍선이 폰에 닿는 순간 0.5배속(슬로모션). 별이 쏟아지고 주인공(나)이 눈을 뜬 뒤, 옆의 가족이 차례로 눈을 뜬다. 박진감 있는 실화면(알림 · 빨간 점 · 말풍선)이 먼저 지나가고 마지막에 이 컷에서 숨을 고른다. 팡 하는 소리 한 번 + 짧은 정적.',
 '한마디에 눈이 번쩍 뜨이고, 곁에 있던 가족도 함께 깨어나요.',
 '절정 강화 · 오프닝 미리보기 장면의 회수')
# 행동 유발 엔딩
ACT = mk([('추상', S_(nid(), person(240,210,1.5,'#2fbf8f',SKIN[4],'#4a2f1f','open',who='나')+txt(240,48,'오늘,',20,'#fff')+txt(240,80,'누구에게 응원 한마디',22,'#ffd95a',800)+txt(240,108,'보낼까요?',20,'#fff')+'<rect x="175" y="226" width="130" height="26" rx="13" fill="none" stroke="#e07a1f"/>'+txt(240,244,'응원하기',12,'#e07a1f',800)))],
 '표어 · 대표 문구 뒤, 잠시 멈추고 질문이 던져진다. 이름 하나가 떠올라 「응원하기」 알약이 반짝인다. 화면은 조용히, 말은 천천히.',
 '오늘, 누구에게 응원 한마디 보낼까요? 떠오르는 그 사람이, 오늘의 첫 번째 도전이에요.',
 '행동 유발 · 영상을 보고 바로 할 일을 하나 준다 · 끝에 「다음 영상」 안내가 따라온다')

# ---- 2차 강화(7가지) ----
CRISIS['effect'] += ' 화면 아래에 작게 「멈춰도 괜찮아요. 다시 한 걸음이면 돼요.」 한 줄이 켜진다(부담 덜기).'
CRISIS['narr'] += ' 멈춰도 괜찮아요. 다시 한 걸음이면 돼요.'
CRISIS['panels'] = [(CRISIS['panels'][0][0], CRISIS['panels'][0][1].replace('</svg>', txt(240,262,'멈춰도 괜찮아요. 다시 한 걸음이면 돼요.',11,'#6ee7b7',600)+'</svg>')), CRISIS['panels'][1]]
EXA = mk([('추상 · 말풍선이 차례로', S_(nid(),
  ''.join(f'<rect x="{x}" y="{y}" width="{w}" height="38" rx="14" fill="{c}"/>'+txt(x+w/2,y+24,t,11.5,'#1a1a1a',700) for x,y,w,c,t in [(30,50,240,'#fff4cf','오늘도 한 장, 같이 읽어요'),(190,110,260,'#e8f3ee','멈춰도 괜찮아요, 내일 같이 해요'),(50,170,230,'#fde7ef','당신이 자랑스럽습니다')])
  +txt(240,252,'무슨 말을 보낼지 몰라도 괜찮아요',12,'#bff5dd',600)))],
 '말풍선 세 개가 위에서 아래로 차례로 톡톡 올라온다(귀엽게). 마지막 줄 「무슨 말을 보낼지 몰라도 괜찮아요」가 켜진다.',
 '무슨 말을 보낼지 몰라도 괜찮아요. 오늘도 한 장, 같이 읽어요. 멈춰도 괜찮아요, 내일 같이 해요. 당신이 자랑스럽습니다. 짧은 한마디면 충분해요.',
 '실제 앱의 도전별 기본 문구는 시안에서 정하는 중이라 영상용 예시는 따로 다듬는다')
SEND = mk([
 ('추상 · 망설임', S_(nid(), person(170,215,1.6,'#e86a8a',SKIN[0],'#2b1d15','open')+phone(290,70,86,150,rowf(298,104,70,'이바다','응원하기','#e07a1f')+rowf(298,128,70,'오기쁨','응원하기','#e07a1f'))+txt(170,60,'보낼까…',16,'#bff5dd',600)+txt(250,40,'말까…',14,'#bff5dd',500)+'<circle cx="318" cy="112" r="9" fill="none" stroke="#ffd95a" stroke-width="2"/>'+txt(240,258,'한마디 보내는 데도 용기가 필요해요',11,'#6ee7b7',600))),
 ('구체', S_(nid(), phone(165,16,150,248,bar(173,32,134,'응원하기 · 이바다')+'<rect x="178" y="58" width="124" height="64" rx="8" fill="#fff" stroke="#c8d6ce"/>'+txt(240,82,'오늘도 한 장,',9,'#222',700)+txt(240,98,'같이 읽어요',9,'#222',700)+'<rect x="206" y="136" width="96" height="24" rx="12" fill="#1f8f6b"/>'+txt(254,152,'보내기',10,'#fff',800))))],
 '엄마가 폰 앞에서 「보낼까… 말까…」 망설이다가 엄지가 「응원하기」 알약을 누른다 → 같은 도형이 폰 화면(응원 쓰기 창)으로 커지고 기본 문구가 채워진 채 「보내기」를 누른다. 띠링 소리가 처음 작게 난다.',
 '그 한마디를 보내는 쪽도 용기가 필요해요. 그래도 누군가를 떠올리고, 한 줄 적어 보내는 마음이 이 도전의 시작이에요.',
 '실화면: 응원 쓰기 창(R-383, 도전별 기본 문구 채움) · 보내는 기쁨 컷')
PAUSE = mk([('추상 · 2초 정지', S_(nid(), '<rect width="480" height="270" fill="#050f0c"/>'+txt(240,128,'지금,',20,'#fff')+txt(240,162,'떠오르는 사람이 있나요?',24,'#ffd95a',800)+'<rect x="150" y="204" width="180" height="4" rx="2" fill="#16382e"/><rect x="150" y="204" width="110" height="4" rx="2" fill="#6ee7b7"/>'))],
 '음악이 한 박 쉬고 화면이 어두워지며 2초 정지. 질문 글자만 켜져 있고, 아래 가는 막대가 2초 동안 차오른다. 바로 이어 폰이 울린다(띠링).',
 '지금, 떠오르는 사람이 있나요? (2초 쉼)',
 '엔딩 「오늘, 누구에게 응원 한마디 보낼까요?」와 짝 · 질문 → 응원 도착 → 엔딩 질문')
RIP = mk([('추상 · 별이 번진다', S_(nid(), ''.join(f'<circle cx="240" cy="140" r="{r}" fill="none" stroke="#6ee7b7" stroke-width="1.5" opacity="{o}"/>' for r,o in [(40,.9),(85,.65),(130,.4)])+star(240,140,16)+''.join(f'<circle cx="{x}" cy="{y}" r="7" fill="{c}"/>' for x,y,c in [(240,100,'#3b82c4'),(285,155,'#e86a8a'),(195,160,'#f2a03d'),(240,60,'#8b6fd6'),(330,100,'#2fbf8f'),(150,110,'#ffd95a'),(240,225,'#3b82c4'),(360,185,'#e86a8a'),(120,200,'#f2a03d')])+txt(240,152,'',10)+txt(240,25,'응원 한 통이 모임 전체로',15,'#fff')+txt(395,148,'가족',10,'#bff5dd',600)+txt(425,100,'친구',10,'#bff5dd',600)+txt(446,60,'부서',10,'#bff5dd',600)))],
 '가운데 별에서 동그라미가 퍼지듯 가족 → 친구 → 부서 순으로 불이 켜진다. 불이 켜진 점들 사이로 작은 별이 오간다.',
 '응원은 한 번으로 끝나지 않아요. 한 사람에게 간 응원이 그 사람의 가족에게, 친구에게, 우리 모임 전체로 번져 가요.',
 '숫자 · 점수 없이 그림으로만 · 답장 응원 컷 바로 뒤')
avimg=ns['avimg']
PAR = mk([('추상 · 세대 행진', S_(nid(), ''.join(avimg(n, 40+i*50, 190, 22 if n in ('영아',) else 24) + txt(40+i*50, 232, lab, 8.5, '#bff5dd', 700) for i,(n,lab) in enumerate([('영아','영아부'),('어린이','유아부'),('동생','유치부'),('어린이','유년부'),('동생','초등부'),('청소년','중등부'),('나','고등부'),('청년','청년부'),('아빠','장년부')]))+txt(240,70,'영아부부터 장년부까지',17)+txt(240,98,'누구나, 함께',20,'#ffd95a',800)))],
 '부서별 인물이 왼쪽에서 한 명씩 걸어 들어와 한 줄로 선다(귀엽게). 마지막에 「누구나, 함께」가 켜진다. 엔딩 포스터 G와 같은 부서 구성이라 뒤에서 자연스럽게 이어진다.',
 '영아부부터 장년부까지, 누구나 함께할 수 있어요. 아이도, 청년도, 어른도, 우리 모임 모두가요.',
 '모든 교인 대상 · 엔딩 포스터 G와 겹치는 느낌이라 길이를 줄여야 하면 가장 먼저 압축할 컷')
SOUND = ('<div class="card"><div class="tt">소리 지도 · 「띠링」 모티프</div><table class="sum">'
 '<tr><td><b>오프닝 훅</b></td><td>띠링(처음 울림) → 되감기 소리 → 정적</td></tr>'
 '<tr><td><b>위기</b></td><td>소리가 사라진다(음악만 낮게). 멈춤 느낌</td></tr>'
 '<tr><td><b>보내는 컷</b></td><td>띠링이 작게 한 번(누르는 순간)</td></tr>'
 '<tr><td><b>정지 질문</b></td><td>음악이 한 박 쉼 → 2초 정적</td></tr>'
 '<tr><td><b>절정</b></td><td>띠링 크게 → 피아노 한 음씩 쌓임 → 슬로모션에서 저음 한 번</td></tr>'
 '<tr><td><b>엔딩</b></td><td>띠링 조용히 한 번 + 피아노 마무리(끝에 페이드)</td></tr>'
 '<tr><td><b>음악 규칙</b></td><td>음성 − 18 dB 안팎, 음성을 덮지 않는다. 음악 파일은 사용자가 주면 합성</td></tr></table></div>')

out = []
import base64 as _b64, io as _io
from PIL import Image as _Im
def _uri(fn, w):
    _alt = {'어린이.png': ('chars','유년부.png'), '영아.png': ('chars','영아부.png')}.get(fn, ('chars_v2', fn)); im=_Im.open(os.path.join(HERE,_alt[0],_alt[1])).convert('RGBA'); im=im.resize((w,w),_Im.LANCZOS); b=_io.BytesIO(); im.save(b,'PNG',optimize=True); return 'data:image/png;base64,'+_b64.b64encode(b.getvalue()).decode()
AVDEFS = '<svg width="0" height="0" style="position:absolute"><defs>' + ''.join(f'<image id="{i}" width="180" height="180" href="{_uri(n+".png",220)}"/>' for n,i in ns['AV_IDS'].items()) + '</defs></svg>'

def _build_sheet():
    from PIL import ImageDraw, ImageFont
    names = ['할아버지','할머니','아빠','엄마','나','동생','친구','청소년','청년']
    extra = [('나_졸음','나 · 졸음'),('나_번쩍','나 · 번쩍'),('나','나 · 미소'),('영아부','영아부'),('유아부','유아부'),('유치부','유치부'),('유년부','유년부'),('초등부','초등부')]
    cell = 150; cols = 7
    items = [(n, n) for n in names] + extra
    rows = (len(items)+cols-1)//cols
    sh = _Im.new('RGB', (cols*cell, rows*(cell+26)), '#fffdf6')
    dr = ImageDraw.Draw(sh)
    try: ft = ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', 16)
    except Exception: ft = ImageFont.load_default()
    for i,(f,lab) in enumerate(items):
        _d = 'chars' if f in ('영아부','유아부','유치부','유년부','초등부') else 'chars_v2'
        _r = _Im.open(os.path.join(HERE,_d,f+'.png')).convert('RGBA').resize((cell-10,cell-10), _Im.LANCZOS); im = _Im.new('RGB', _r.size, '#fffdf6'); im.paste(_r, (0,0), _r)
        x=(i%cols)*cell+5; y=(i//cols)*(cell+26)+4
        sh.paste(im,(x,y)); tw = dr.textlength(lab, font=ft); dr.text((x+(cell-10-tw)/2, y+cell-8), lab, fill='#124', font=ft)
    bb = _io.BytesIO(); sh.save(bb,'JPEG',quality=82); return bb.getvalue()
SHEET = '<div class="card"><div class="tt">캐릭터 시트 v3 (부서별 새 사진 적용 · 영아 · 어린이 그림은 뺌)</div><img src="data:image/jpeg;base64,'+_b64.b64encode(_build_sheet()).decode()+'" style="width:100%;border-radius:10px;margin-top:8px"><div class="note">아홉 명 + 부서별 새 사진 5장(영아부~초등부) + 주인공 「나」(안경 쓴 직장인) 표정 3종(졸음 · 번쩍 · 미소). 이번 초안부터 <b>주인공은 「나」</b>입니다: 복선에서 졸고, 훅과 절정에서 번쩍 눈을 뜨고, 공감 · 행동 컷에서 웃습니다. 교사용 그림은 아직 없어 청년 아바타로 임시 표시합니다. 그림 파일은 <code>storyboard/chars_v2/</code>.</div></div>'

CSS = CSS0 + '''
.top{max-width:920px}.sec{max-width:920px;margin:26px 0 10px;padding:10px 14px;border-radius:10px;background:#12392d;border-left:6px solid #34d399}.st{font-size:17px;font-weight:800}.ss{font-size:12px;color:#9fd5c1;margin-top:3px}
.row{max-width:920px;background:#10241d;border-radius:12px;padding:12px;margin:0 0 12px;border-left:6px solid #4b5f57}
.row.edit-row{border-left-color:#60a5fa}.row.new{border-left-color:#34d399;box-shadow:0 0 0 2px #34d39955;background:#0e2d23}
.rh{display:flex;gap:8px;align-items:center;justify-content:space-between;margin-bottom:8px}.nm{font-weight:800;font-size:15px}
.bd{font-size:11px;font-weight:800;padding:2px 9px;border-radius:99px;white-space:nowrap}.b-keep{background:#2a3a34;color:#bcd}.b-edit{background:#1d3a66;color:#bcd9ff}.b-new{background:#34d399;color:#04241a}
.th{display:grid;gap:8px}.th.n1{grid-template-columns:1fr}.th.n2,.th.n3,.th.n4{grid-template-columns:repeat(2,1fr)}.th.n5{grid-template-columns:repeat(2,1fr)}
figure{margin:0}figure img{width:100%;border-radius:8px;display:block}figcaption{font-size:11px;color:#9fd5c1;margin-top:3px}
.edit{margin-top:8px;font-size:13px;line-height:1.6;padding:8px 10px;border-radius:8px;background:#0f2038;border:2px solid #60a5fa}.edit s{color:#8fa3b8}.small{font-size:11px;color:#8fa3b8;margin-top:2px}
.sum td{padding:3px 10px 3px 0;font-size:13px;vertical-align:top}
.cmp{display:grid;grid-template-columns:1fr 1.7fr;gap:10px;align-items:start}.cmp figcaption{font-size:11px;color:#9fd5c1;margin-top:3px}.b-conf{background:#ffd95a;color:#2b2200}.row.conf{border-left-color:#ffd95a;box-shadow:0 0 0 2px #ffd95a66;background:#1d2a1a}.cmp1{max-width:760px}.cmp1 figcaption{font-size:11px;color:#9fd5c1;margin-top:3px}.cnote{font-size:12px;line-height:1.6;color:#ffe9a8;margin-top:8px;padding:8px 10px;border-radius:8px;background:#2a2410;border:1px solid #6b5a1a}
'''
out.append('<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>어른용 홍보영상 초안 v5(기존 뼈대 + 함께하는 힘)</title><style>'+CSS+'</style></head><body>'+AVDEFS)
out.append('<div class="top"><h1>어른용 홍보영상 · 초안 v5 (기존 뼈대 유지 + 새 컷 삽입 + 확정 디자인 반영)</h1><div class="sub">기존 학부모용 2차 개선본(컷은 실제 캡처)에 협업 · 소통 · 응원을 얹은 초안입니다. 2026-12-05 · v4: 「구체」 컷(실제 앱 화면 자리)을 실감 그림으로 교체 · S5~S8 도전 4종 새 디자인 · 어린이/영아 아바타를 유년부/영아부 새 사진으로 교체</div>')
out.append('<div class="legend"><span class="lg" style="background:#ffd95a;color:#2b2200">노란 띠</span>새 디자인 확정(P1~P4 · S9 · S10 · 새 컷 3장) &nbsp; <span class="lg" style="background:#2a3a34">회색 띠</span>기존 그대로 &nbsp; <span class="lg" style="background:#1d3a66">파란 띠</span>글만 다듬음(그림 구조 그대로) &nbsp; <span class="lg" style="background:#34d399;color:#04241a">초록 빛 띠</span>새로 넣는 컷 &nbsp; <span class="lg lg1">초록 실선</span>추상 &nbsp; <span class="lg lg2">주황 점선</span>구체(실화면 자리표시, 촬영 뒤 교체)</div>')
out.append('<div class="card"><div class="tt">한눈에</div><table class="sum">'
 '<tr><td><b>이야기 곡선</b></td><td><b>훅(새)</b> → 발단(P1) + <b>공감(새)</b> → 약속(P2~S3) → 전개(S4~S8) → <b>호기심(새)</b> → <b>위기(새)</b> → <b>세 가지 비밀(새: 협업 · 소통 · 응원[문구 예시 → 보내는 마음 → 정지 질문 → 도착 → 파문])</b> → 결말(S9 · S10 · S12) → <b>행동(새)</b></td></tr><tr><td><b>강화 장치</b></td><td>① 오프닝 훅(되감기) ② 공감 한 방 ③ 호기심 전환(세 개의 문) ④ 세 가지 비밀 ⑤ 절정 슬로모션 ⑥ 행동 유발 질문 ⑦ 소리 모티프(띠링) ⑧ 보내는 마음 ⑨ 응원 문구 예시 ⑩ 정지 질문 ⑪ 파문 ⑫ 부담 덜기 ⑬ 세대 행진</td></tr>'
 '<tr><td><b>새 디자인 확정</b></td><td>P1 · P2 · P3 · P4 · S5 ~ S8 · S9 · S10, 새 컷 3장(응원 문구 예시 · 파문 · 세대 행진), 「구체」 컷 7장(책상 위 폰 실감 그림). 모든 컷 디자인 확정(T · S3 · S4 · INTRO · 첫 인사 슬라이드 · B0 포함). S12 엔딩만 기존 컷 그대로 유지</td></tr>'
 '<tr><td><b>그대로</b></td><td>기존 S12(엔딩) 컷의 그림과 순서(그대로 간다고 확정). 새 컷은 끼워 넣기만 함</td></tr>'
 '<tr><td><b>새로</b></td><td>오프닝 훅 1 · 복선 1 · 공감 1 · 호기심 전환 1 · 위기 1 · 협업 2 · 소통 1 · 응원 문구 예시 1 · 보내는 시점 1 · 정지 질문 1 · 응원 3 · 파문 1 · 세대 행진 1 · 엔딩 문구 1 · 행동 유발 1 = 컷 18장</td></tr>'
 '<tr><td><b>글만 다듬음</b></td><td>S9 · S10 은 새 디자인으로 대체됐고 문구는 원래 그대로(어른용 문구는 미정). P1 · P3도 새 디자인</td></tr>'
 '<tr><td><b>길이</b></td><td>기존 화면 83초 + 새 컷 약 200초 → 나레이션 포함 약 5분 20초. 줄일 곳 우선순위: 세대 행진 → 파문</td></tr>'
 '<tr><td><b>대표 문구</b></td><td>한 줄: 멈춘 자리, 응원이 도착했습니다. 다시 한 걸음.</td></tr></table></div></div>')
out.append(SHEET)
out.append(SOUND)
out.append(sec('도입 · INTRO와 첫 인사','검은 배경 클로버 → 인사 슬라이드(6문장 자막)'))
out.append(conf_new('INTRO · 클로버와 「잠실새내교회」(약 4초)', 'INTRO_확정_v2.png', '검은 배경에 광택 클로버 4잎이 차례로 피어나고 흰색 「잠실새내교회」가 올라옵니다. 끝에서 어두운 초록 배경으로 전환. 소리 없음.'))
out.append(conf_new('첫 인사 슬라이드(약 15~17초)', '인사슬라이드_확정_v1.png', '시안 3 「자막처럼 한 줄씩」: 확정 6문장을 말하는 순서대로 쌓고 지금 말하는 문장만 밝게(그림은 3번째 문장이 켜진 프레임). 오른쪽에 클로버 · 「나」.', '문장마다 초록 띠가 아래로 한 칸씩 넘어간다. 마지막 문장 뒤 0.5초 쉬고 다음 컷으로.', '안녕하세요, 잠실새내교회 가족 여러분. 우리 모두가 함께 성경을 읽는, 말씀의 여정을 시작해 보면 어떨까요? 아이도, 어른도, 우리 모두가 함께 성경을 읽는 말씀의 여정입니다. 그 길을 조금 더 쉽게 걸으실 수 있도록, 플랫폼으로 준비해 보았습니다. 함께해 주시면 어떨까요? 먼저 어떤 모습인지, 천천히 보여 드릴게요.'))
out.append(sec('0막 · 오프닝 훅','궁금증 먼저 · 되감기'))
out.append(new_row(HOOK, '새 컷 0 · 오프닝 훅 — 응원이 도착했습니다(미리보기) → 되감기'))
out.append(sec('1막 · 발단 · 약속','왜 → 공감 → 하나의 말씀 · 팀 · 도전 → 슬로건'))
out.append(conf_row('P1', 'P1_확정_v2.png', '시안 1 「끊어진 길을 잇는 말씀 한 장」. 질문 · 답 문구는 원래 컷 그대로입니다. <b>확인 필요:</b> 어른용이라 「아이의 신앙」을 「우리의 신앙」 같은 말로 다듬을지.')); out.append(new_row(FORE, '새 컷 A · P1 뒤 복선(졸고 있는 가족)'))
out.append(new_row(EMP, '새 컷 A2 · 공감 한 방 — 작심삼일, 세 번쯤 해 보셨죠?'))
out.append(conf_row('P2', 'P2_확정_v1.png', '「하루의 흐름」: 위의 「오늘의 말씀」 카드에서 새벽기도 · 앱 · 종이 성경 · 노트로 같은 말씀이 이어집니다. 문구 「교회도 가정도, 같은 말씀. 새벽부터 밤까지.」 구절(시편 23:1)은 임시입니다.'))
out.append(conf_row('P3', 'P3_확정_v2.png', '안 A 「고리 + 작은 핸드폰, 옆에 3/3」. 교사 → 부모님 → 아이 → 교사로 돌아가는 고리. 교사 아바타는 청년으로 임시 표시, 아이는 새 유년부 사진. <b>확인 필요:</b> 어른용 문구 「가족 · 친구 · 교사가 한 팀이에요」를 그림에 어떻게 넣을지(지금은 원래 문구 그대로).'))
out.append(conf_row('P4', 'P4_확정_v2.png', '시안 1 「발자국 계단」. 가족팀(엄마 + 동생)과 친구팀(친구 + 유년부 아이)이 다른 칸에서 같은 깃발을 향해 오릅니다. 아이는 새 유년부 사진으로 교체. 아바타 조합은 임시.'))
out.append(conf_row('T', 'T_전환_확정_v1.png', '시안 6 「아침 알림」: 아침 폰에 「오늘의 도전 · 지금 시작해요」 알림이 도착하고 물결이 퍼집니다. 문구 「그래서, 오늘부터 시작합니다」는 원래 그대로.'))
out.append(conf_row('S3', 'S3_슬로건_확정_v1.png', '시안 2 「폰에서 튀어나오는 제목」: 폰 앱 화면의 제목이 물결과 함께 화면 밖으로 크게 튀어나옵니다(파워줌). 문구 「도전!!! 성경말씀 · 하루에 하나씩, 함께」 · 느낌표 색은 원래 그대로.'))
out.append(sec('2막 · 전개 · 도전 4종','기존 컷 그대로'))
out.append(conf_row('S4', 'S4_확정_v1.png', '폰 프레임 3 「바닥에 비치는 빛」: 네 폰이 같은 선 위에 서고 화면 빛이 바닥에 번집니다. 얼굴 배정(미션 유년부 · 통독 할아버지 · 필사 초등부 · 365축복기도 엄마)은 원래 그대로. <b>확인 필요:</b> 아래 문구 「우리 아이 성경 도전, 이렇게 시작해요」의 어른용 문구.'))
for _id, _fn, _lab, _nt in [('S5','S5_성경미션.png','S5 · 도전!!!성경미션','오늘의 미션 4개 완료. 「완료」 도장이 카드에서 튀어나옵니다. 문구는 기존 영상 그대로.'),
    ('S6','S6_성경통독.png','S6 · 도전!!!성경통독','장 체크와 진도율. 원래 컷의 「진도율 63%」 숫자는 점수 숫자 금지 규칙에 따라 막대로만 표시했습니다.'),
    ('S7','S7_성경필사.png','S7 · 도전!!!성경필사','본문 따라 쓰기와 절 진도. 본문 「요한복음 3:16」 원문 대조는 사용자 확인 대기.'),
    ('S8','S8_365축복기도.png','S8 · 365축복기도','부모님의 도전. 365 하트 배지가 튀어나옵니다(하트는 그린 그림).')]:
    out.append(conf_new(_lab, '../real/'+_fn, _nt))
out.append(sec('3막 · 위기와 세 가지 비밀 · 함께하는 힘 (새 블록)','S8 뒤, S9 앞. 호기심 → 위기 → 비밀 1 협업 → 비밀 2 소통 → 비밀 3 응원(절정)'))
out.append(conf_new('새 컷 B0 · 호기심 전환 — 진짜 힘은 따로 있어요', 'B0_호기심_확정_v1.png', '시안 1 「잠긴 문 세 개」: 문 세 개에 큰 물음표 · 자물쇠, 문틈으로 빛이 새고 오른쪽 아래에서 「나」가 지켜봅니다. 문구는 원래 그대로.', CURI['effect'], CURI['narr']))
out.append(new_row(swap_real(CRISIS, 'real/B_통독참여자_응원하기.png'), '새 컷 B · 위기 — 그래도 사람은 멈춥니다'))
out.append(new_row(swap_real(SC[4], 'real/C_가족팀_팀보기방.png'), '새 컷 C · 비밀 1 · 곁에 있어 줍니다(협업 1) — 가족팀'))
out.append(new_row(swap_real(SC[5], 'real/D_친구팀.png'), '새 컷 D · 비밀 1 · 곁에 있어 줍니다(협업 2) — 부서가 달라도 한 팀 · 친구팀'))
out.append(new_row(swap_real(SC[6], 'real/E_쪽지_1대1대화.png'), '새 컷 E · 비밀 2 · 말을 건넵니다(소통) — 쪽지'))
out.append(conf_new('새 컷 X · 응원 문구 예시 — 무슨 말을 보낼지 몰라도 괜찮아요', 'S13_확정_v1.png', '합작 1: 왼쪽에 큰 문구와 「나」, 오른쪽에 폰 채팅(응원 세 개 도착). <b>확인 필요:</b> 「골라서 보내면 돼요」는 원래 컷에 없는 새 문구(임시)입니다. 쓸지 알려 주세요.', EXA['effect'], EXA['narr']))
out.append(new_row(swap_real(SEND, 'real/X_응원보내기.png'), '새 컷 Y · 보내는 사람 시점 — 보내는 마음'))
out.append(new_row(PAUSE, '새 컷 Z · 정지 질문 — 지금, 떠오르는 사람이 있나요?'))
out.append(new_row(swap_real(SC[8], 'real/F_응원도착_1대1대화.png'), '새 컷 F · 비밀 3 · 깨워 줍니다(응원 1) — 응원이 도착했습니다 (절정)'))
out.append(new_row(WAKE, '새 컷 F2 · 절정 강화 — 함께 눈을 떴습니다(슬로모션)'))
out.append(new_row(swap_real(SC[9], 'confirmed/G_받은응원_확정_v1.png'), '새 컷 G · 비밀 3 · 깨워 줍니다(응원 2) — 답장 응원'))
out.append(conf_new('새 컷 R · 파문 — 응원이 모임 전체로 번집니다', 'S11_확정_v1.png', '시안 2 「폰의 응원이 물결로」: 폰에 응원이 도착하고 물결처럼 가족 · 친구 · 부서(교회)로 퍼집니다. 숫자 · 점수 없음.', RIP['effect'], RIP['narr']))
out.append(conf_new('새 컷 P · 세대 행진 — 영아부부터 장년부까지', 'S12_확정_v1.png', '시안 2 「교회를 두른 아치」: 영아부~장년부 아홉 부서가 교회를 둘러섭니다. 영아부 · 유아부 · 유치부 · 유년부 · 초등부는 새 사진, 중등부(청소년) · 고등부(나) · 청년부(청년) · 장년부(아빠)는 기존 인물.', PAR['effect'], PAR['narr']))
out.append(sec('4막 · 결말','연계 → 참여 5단계 → 엔딩 → 행동'))
out.append(conf_row('S9', 'S9_확정_v2.png', '시안 2 「겹친 세 원」: 세 원이 겹쳐 가운데가 「하나로」로 빛나고, 아래에 「하루 5분 · 폰에 바로가기」 버튼. 문구는 원래 컷 그대로. <b>확인 필요:</b> 어른용 문구(아이 · 어른 → 교회).'))
out.append(conf_row('S10', 'S10_확정_v1.png', '시안 2 「길 위의 다섯 걸음」: 지그재그 길의 5개 정류장(회원가입 · 폰에 바로가기 설치 · 부서 참여 · 첫 미션 · 가족팀 만들기) 끝에 QR. 단계 문구는 원래 그대로, QR은 자리표시(주소 없음 규칙). <b>확인 필요:</b> 어른용 문구와 QR 처리.'))
out.append(keep_row('S12'))  # S12 엔딩은 기존 컷 그대로 유지(사용자 확정 2026-12-05)
out.append(new_row(END_NEW, '새 컷 H · 엔딩 ④와 ⑤ 사이 — 대표 문구'))
out.append(new_row(ACT, '새 컷 I · 행동 유발 — 오늘, 누구에게 응원 한마디 보낼까요?'))
out.append('<div class="card" style="margin-top:24px"><div class="tt">확인해 주실 것</div><div class="narr">1. 새 컷의 순서(위기 → 협업 → 소통 → 응원)와 위치가 맞는지<br>2. 확정 그림 속 문구(P1 「아이의 신앙」 · P3 교사 · 부모 · 아이 · S9 · S10 5단계)를 어른용으로 바꿀지, S10의 QR 자리를 어떻게 둘지, S13의 새 문구 「골라서 보내면 돼요」를 쓸지<br>3. 새 컷 그림(캐릭터 · 인포그래픽)의 느낌이 「최고의 작품」에 맞는지 — 확정 뒤에 더 정교하게 다듬습니다<br>4. 약 5분 20초가 적당한지(길면 세대 행진 · 파문부터 줄임)</div></div></body></html>')
open(sys.argv[0] if False else os.path.join(HERE, '어른용_초안_v5_기존뼈대+함께하는힘.html'), 'w', encoding='utf-8').write(''.join(out))
print('ok')
