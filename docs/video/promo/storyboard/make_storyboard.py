# -*- coding: utf-8 -*-
# 어른용 영상 스토리보드 시안 생성기 (추상 = 초록 테두리, 구체 = 주황 점선 · 촬영 뒤 실화면으로 교체)
import html, sys
BG = '<defs><linearGradient id="g{n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c3b2e"/><stop offset="1" stop-color="#06201a"/></linearGradient></defs><rect width="480" height="270" fill="url(#g{n})"/>'
STARS = ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#bff5dd" opacity=".55"/>' for x,y,r in [(40,30,1.5),(120,60,1),(420,40,1.8),(380,110,1),(60,200,1.2),(450,210,1.4),(250,20,1)])
SKIN = ['#f6d3b3','#e9b98f','#f3c9a4','#d9a577','#fbe0c8']
def person(cx, cy, s=1.0, shirt='#2fbf8f', skin='#f6d3b3', hair='#3a2a20', eyes='open', kind='adult', extra=''):
    h = {'adult':1.0,'kid':0.72,'grand':0.95}[kind]; s *= h
    head = 17*s; bw=36*s; bh=40*s
    ey = cy-bh-head*0.05
    if eyes=='open':
        e = f'<circle cx="{cx-6*s}" cy="{ey}" r="{2.6*s}" fill="#222"/><circle cx="{cx+6*s}" cy="{ey}" r="{2.6*s}" fill="#222"/>'
    elif eyes=='wide':
        e = f'<circle cx="{cx-6*s}" cy="{ey}" r="{4.4*s}" fill="#fff"/><circle cx="{cx+6*s}" cy="{ey}" r="{4.4*s}" fill="#fff"/><circle cx="{cx-6*s}" cy="{ey}" r="{2.2*s}" fill="#222"/><circle cx="{cx+6*s}" cy="{ey}" r="{2.2*s}" fill="#222"/>'
    else:
        e = f'<path d="M{cx-9*s} {ey} q{3*s} {3*s} {6*s} 0 M{cx+3*s} {ey} q{3*s} {3*s} {6*s} 0" stroke="#222" stroke-width="{1.6*s}" fill="none" stroke-linecap="round"/>'
    hairp = f'<path d="M{cx-head} {cy-bh-head*0.2} a{head} {head} 0 0 1 {2*head} 0 q{-head} {-head*0.55} {-2*head} 0z" fill="{hair}"/>'
    if kind=='grand': hairp = f'<path d="M{cx-head} {cy-bh-head*0.2} a{head} {head} 0 0 1 {2*head} 0 q{-head} {-head*0.55} {-2*head} 0z" fill="#e8e8e8"/><circle cx="{cx-6*s}" cy="{ey}" r="{5.4*s}" fill="none" stroke="#555" stroke-width="{1*s}"/><circle cx="{cx+6*s}" cy="{ey}" r="{5.4*s}" fill="none" stroke="#555" stroke-width="{1*s}"/>'
    mouth = f'<path d="M{cx-4*s} {ey+8*s} q{4*s} {4*s} {8*s} 0" stroke="#a5523c" stroke-width="{1.4*s}" fill="none" stroke-linecap="round"/>'
    return (f'<rect x="{cx-bw/2}" y="{cy-bh}" width="{bw}" height="{bh}" rx="{12*s}" fill="{shirt}"/>'
            f'<circle cx="{cx}" cy="{cy-bh-head*0.1}" r="{head}" fill="{skin}"/>{hairp}{e}{mouth}{extra}')
def txt(x,y,t,size=16,fill='#fff',w=700,anchor='middle',extra=''):
    return f'<text x="{x}" y="{y}" font-size="{size}" fill="{fill}" font-weight="{w}" text-anchor="{anchor}" {extra}>{html.escape(t)}</text>'
def star(x,y,r=8,c='#ffd95a'):
    pts=[]
    import math
    for i in range(10):
        a=math.pi/5*i-math.pi/2; rr=r if i%2==0 else r*0.45
        pts.append(f'{x+rr*math.cos(a):.1f},{y+rr*math.sin(a):.1f}')
    return f'<polygon points="{" ".join(pts)}" fill="{c}"/>'
def env(x,y,w=46,c='#ffd95a'):
    h=w*0.66
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="4" fill="{c}"/><path d="M{x} {y} L{x+w/2} {y+h*0.58} L{x+w} {y}" stroke="#a37a00" stroke-width="2" fill="none"/>')
def phone(x,y,w,h,inner,fill='#fbfaf6'):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="14" fill="#10241d" stroke="#6ee7b7" stroke-width="2"/>'
            f'<rect x="{x+5}" y="{y+9}" width="{w-10}" height="{h-14}" rx="9" fill="{fill}"/><rect x="{x+w/2-14}" y="{y+3}" width="28" height="4" rx="2" fill="#333"/>{inner}')
def bar(x,y,w,t,c='#1f8f6b',tc='#fff'):
    return f'<rect x="{x}" y="{y}" width="{w}" height="16" fill="{c}"/>'+txt(x+8,y+12,t,9,tc,700,'start')
def row(x,y,w,l,r='',rc='#1f8f6b',h=18,fill='#fff'):
    s=f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="4" fill="{fill}" stroke="#d6e4dc"/>'+txt(x+6,y+12,l,8.5,'#222',600,'start')
    if r: s+=f'<rect x="{x+w-54}" y="{y+3}" width="50" height="{h-6}" rx="7" fill="none" stroke="{rc}"/>'+txt(x+w-29,y+12,r,7.5,rc,700)
    return s
def S(n, inner): return f'<svg viewBox="0 0 480 270" xmlns="http://www.w3.org/2000/svg" font-family="Pretendard,sans-serif">{BG.format(n=n)}{STARS}{inner}</svg>'


# ---- 사용자 제공 캐릭터 그림 사용(2026-12-04) ----
import os as _os
AV_IDS = {'할아버지':'av0','할머니':'av1','아빠':'av2','엄마':'av3','나':'av4','동생':'av5','친구':'av6','청소년':'av7','청년':'av8','어린이':'av9','영아':'av10'}
_MAP = {'#3b82c4':'아빠','#e86a8a':'엄마','#f2a03d':'청년','#8b6fd6':'할머니','#2fbf8f':'어린이'}
def avimg(name, cx, cy, r, rot=0):
    k = 2*r/180
    t = f'translate({cx-r:.1f},{cy-r:.1f})' + (f' rotate({rot} {r:.1f} {r:.1f})' if rot else '') + f' scale({k:.4f})'
    return f'<use href="#{AV_IDS[name]}" transform="{t}"/>'
def person(cx, cy, s=1.0, shirt='#2fbf8f', skin=None, hair=None, eyes='open', kind='adult', extra='', who=None):
    name = who or _MAP.get(shirt, '어린이')
    r = 32*s*(0.9 if kind=='kid' else 1.0); cyc = cy - r*0.95
    o = f'<ellipse cx="{cx}" cy="{cyc+r+3:.1f}" rx="{r*0.8:.1f}" ry="{r*0.14:.1f}" fill="#000" opacity=".3"/>'
    if eyes == 'wide':
        o += f'<circle cx="{cx}" cy="{cyc:.1f}" r="{r+7:.1f}" fill="none" stroke="#ffd95a" stroke-width="4"/>' + ''.join(f'<line x1="{cx+(r+9)*__import__("math").cos(a):.1f}" y1="{cyc+(r+9)*__import__("math").sin(a):.1f}" x2="{cx+(r+19)*__import__("math").cos(a):.1f}" y2="{cyc+(r+19)*__import__("math").sin(a):.1f}" stroke="#ffd95a" stroke-width="3.5" stroke-linecap="round"/>' for a in (-2.2,-1.57,-0.94))
    o += avimg(name, cx, cyc, r, -9 if eyes=='closed' else 0)
    return o + extra

family = lambda y=205, eyes='closed': (
    person(120,y,1.05,'#8b6fd6',SKIN[1],'#e8e8e8',eyes,'grand')+person(190,y,1,'#e86a8a',SKIN[0],'#2b1d15','open')+
    person(255,y,1.05,'#3b82c4',SKIN[2],'#2b1d15',eyes,'adult')+person(325,y,0.95,'#f2a03d',SKIN[3],'#1c1c1c','open')+person(385,y,1,'#2fbf8f',SKIN[4],'#4a2f1f','open','kid'))

scenes=[]
def add(t0,t1,title,mood,panels,effect,narr,note=''):
    scenes.append(dict(t0=t0,t1=t1,title=title,mood=mood,panels=panels,effect=effect,narr=narr,note=note))
n=[0]
def nid(): n[0]+=1; return n[0]

# 1 오프닝
add('0:00','0:20','오프닝 · 졸고 있는 가족','일요일 오후의 고요함',
 [('추상',S(nid(),family()+txt(240,60,'일요일에 들은 말씀,',18,'#fff')+txt(240,86,'월요일 아침에도 기억할까요?',18,'#6ee7b7')+txt(215,116,'쿨…',13,'#bff5dd',500)+txt(300,124,'쿨…',13,'#bff5dd',500)))],
 '가족이 졸고 있고 「쿨…」 글자가 천천히 떠올랐다 사라진다. 화면 위쪽 문장이 한 글자씩 켜진다.',
 '일요일에 들은 말씀, 월요일 아침에도 기억하고 계신가요? 어른도 아이도, 말씀은 금방 졸음 속으로 흘러가곤 해요.','캐릭터(졸다 눈 뜨는 아빠)를 처음 소개')
# 2 왜
add('0:20','0:45','왜 · 혼자는 작심삼일','도전은 늘 혼자라서 멈춘다',
 [('추상',S(nid(),'<path d="M30 200 H450" stroke="#3a6a58" stroke-width="3" stroke-dasharray="6 8"/>'+person(110,198,1.05,'#3b82c4',SKIN[2],'#2b1d15','open')+txt(110,120,'1일',14)+txt(200,120,'2일',14)+txt(290,120,'3일',14)+'<path d="M330 200 H450" stroke="#06201a" stroke-width="6"/>'+txt(395,170,'멈춤',16,'#ff9b9b')+txt(240,52,'혼자는 작심삼일',22,'#fff')))],
 '길 위의 「1일 · 2일 · 3일」 글자가 하나씩 켜지고 4일째 길이 끊긴다. 끊긴 곳에서 글자들이 흩어져 가라앉는다.',
 '성경을 읽겠다고 마음먹은 날, 사흘은 잘 갑니다. 그런데 혼자 걷는 길은 어디선가 끊기고 말아요. 마음이 약해서가 아니라, 곁에 아무도 없어서예요.')
# 3 철학 개요
add('0:45','1:10','철학 · 하나의 말씀 · 하나의 팀 · 하나의 도전','한 문장씩 켜진다',
 [('추상',S(nid(),f'<circle cx="95" cy="130" r="48" fill="none" stroke="#6ee7b7" stroke-width="3"/>'+txt(95,126,'하나의',13)+txt(95,146,'말씀',20,'#6ee7b7')+f'<circle cx="240" cy="130" r="48" fill="none" stroke="#6ee7b7" stroke-width="3"/>'+txt(240,126,'하나의',13)+txt(240,146,'팀',20,'#6ee7b7')+f'<circle cx="385" cy="130" r="48" fill="none" stroke="#6ee7b7" stroke-width="3"/>'+txt(385,126,'하나의',13)+txt(385,146,'도전',20,'#6ee7b7')+txt(240,240,'ONE WORD · ONE TEAM · ONE CHALLENGE',10,'#bff5dd',500)))],
 '세 원이 차례로 켜지며 중심으로 모여 「도전!!! 성경말씀」 로고로 합쳐진다(큰 제목만 3색, 작은 글씨는 흰색).',
 '그래서 약속이 셋 있어요. 하나의 말씀을 함께 보고, 하나의 팀으로 걷고, 하나의 도전을 오늘 한 걸음씩 해 보는 거예요.')
# 4 도전 4종
def mini(n_,col,name,sub,phone_inner):
    return f'<g>{txt(60,20,name,11,col,800)}{txt(60,34,sub,8,"#bff5dd",500)}'+phone(18,42,84,150,phone_inner)+'</g>'
p4 = lambda: S(nid(),
 f'<g transform="translate(0,4)">'
 f'<rect x="14" y="28" width="100" height="22" rx="11" fill="#e8923a"/>{txt(64,43,"성경미션",11)}'
 +phone(20,56,88,170,bar(26,70,76,'오늘의 미션')+row(26,92,76,'말씀','완료')+row(26,114,76,'퀴즈','완료')+row(26,136,76,'기도','')+row(26,158,76,'암송',''))+
 f'<rect x="130" y="28" width="100" height="22" rx="11" fill="#3b82c4"/>{txt(180,43,"성경통독",11)}'
 +phone(136,56,88,170,bar(142,70,76,'창세기 24장','#3f7a55')+''.join(f'<rect x="{146+(i%4)*17}" y="{96+(i//4)*17}" width="14" height="14" rx="3" fill="#3f7a55"/>' for i in range(12))+txt(180,190,'진도 체크',8,'#555'))+
 f'<rect x="246" y="28" width="100" height="22" rx="11" fill="#b07a2a"/>{txt(296,43,"성경필사",11)}'
 +phone(252,56,88,170,bar(258,70,76,'요한복음 3장','#8a5a1e')+row(258,92,76,'따라 쓰기','',h=26)+row(258,124,76,'절 진도','',h=18))+
 f'<rect x="362" y="28" width="104" height="22" rx="11" fill="#8b5cf6"/>{txt(414,43,"365축복기도",11)}'
 +phone(368,56,88,170,bar(374,70,76,'365축복기도','#6d49c4')+row(374,92,76,'오늘의 기도문','',h=40)+row(374,138,76,'하루 한 편','',h=18))+
 txt(240,248,'말씀 · 통독 · 필사 · 기도, 도전마다 폰 하나씩',11,'#bff5dd',500))
add('1:10','1:55','도전 4종 · 추상 → 구체(짝 4번)','네 도전을 한 컷씩 짝으로',
 [('추상 → 구체 짝',p4())],
 '각 도전마다 「추상 아이콘 + 한 줄 설명」이 먼저 뜨고 같은 도형이 폰 화면으로 커지며 실화면으로 전환(4번 반복). 도전 이름 알약이 박진감 있게 쾅 찍힌다. 부서마다 켜고 끌 수 있다는 점은 사용법 영상으로.',
 '네 가지 도전이 있어요. 말씀과 퀴즈로 하루를 여는 성경미션, 장마다 체크하며 끝까지 읽는 성경통독, 한 글자씩 손으로 새기는 성경필사, 그리고 자녀를 위해 기도하는 365축복기도예요. 어른 모임도 함께 쓸 수 있어요.','실화면 4개는 기존 캡처 재사용 가능')
# 5 협업 가족팀
add('1:55','2:30','협업 1 · 가족팀 · 글자가 모여 한 팀','글자들이 모여 한 팀이 된다',
 [('추상',S(nid(),'<g opacity=".9">'+''.join(txt(x,y,t,15,'#6ee7b7',700) for x,y,t in [(80,70,'함'),(150,50,'께'),(330,60,'읽'),(400,80,'고'),(250,40,'쓰')])+'</g><path d="M80 70 C150 120 200 150 240 175 M150 50 C190 100 220 140 240 175 M330 60 C300 110 270 150 245 175 M400 80 C350 120 290 155 248 175" stroke="#6ee7b7" stroke-width="1.5" fill="none" stroke-dasharray="3 5"/>'+family(215,'open')+txt(240,248,'우리 가족팀',16,'#ffd95a'))),
  ('구체',S(nid(),phone(160,20,160,240,bar(170,36,140,'가족팀 · 팀보기방')+row(170,60,140,'김영희(엄마)','오늘 완료')+row(170,82,140,'홍길동(유년부)','오늘 완료')+row(170,104,140,'홍성호(아빠)','아직')+row(170,126,140,'할머니','오늘 완료')+txt(240,170,'이번 주 체크 · 연속일',8,'#555'))))],
 '흩어진 글자(함 · 께 · 읽 · 고 · 쓰)가 가족 쪽으로 날아와 한 팀이 된다 → 같은 도형이 폰 화면(팀보기방)으로 커지며 전환. 실화면은 팀원 카드가 차례로 켜지듯 박진감 있게.',
 '혼자는 멈추던 길도, 가족이 같이 걸으면 달라져요. 엄마도 아빠도 할머니도, 아이와 같은 팀이 되어 서로의 오늘을 지켜 봐 줘요.','가족팀은 가족이 스스로 만든다(규칙) · 점수 숫자 · 시상은 넣지 않음')
# 6 부서 넘는 + 친구팀
add('2:30','2:45','협업 2 · 부서가 달라도 한 팀 · 친구팀','짧게 두 컷',
 [('추상',S(nid(),person(110,190,1,'#e86a8a',SKIN[0],'#2b1d15')+txt(110,215,'영아부 교사',11,'#bff5dd',600)+person(370,190,0.9,'#2fbf8f',SKIN[4],'#4a2f1f','open','kid')+txt(370,215,'유년부 아이',11,'#bff5dd',600)+'<path d="M140 150 C210 90 280 90 345 150" stroke="#ffd95a" stroke-width="3" fill="none" stroke-dasharray="4 6"/>'+txt(240,90,'부서가 달라도 한 가족팀',14,'#ffd95a'))),
  ('구체',S(nid(),phone(170,20,140,240,bar(178,36,124,'친구팀')+row(178,60,124,'바다와 사랑','같은 부서')+txt(240,110,'친구 둘이 같이',9,'#555')+txt(240,126,'걸어요',9,'#555'))))],
 '점선이 부서 사이를 이어 한 팀이 된다. 친구팀은 같은 부서 친구 둘이 이어 가는 모습 한 컷(친구팀은 부서 안에서만).',
 '엄마는 영아부 교사, 아이는 유년부라도 한 팀이 될 수 있어요. 친구 둘이 짝이 되어 서로를 이끌어 주는 친구팀도 있고요.','규칙: 가족팀은 부서를 넘고(R-388) 친구팀은 같은 부서만(R-221)')
# 7 소통 쪽지
add('2:45','3:15','소통 · 쪽지 보내기 (봉투가 날아간다)','글자가 봉투가 되어 상대 폰에 도착',
 [('추상',S(nid(),person(70,205,0.95,'#3b82c4',SKIN[2],'#2b1d15')+person(410,205,0.95,'#e86a8a',SKIN[0],'#2b1d15')+env(180,80,46)+'<path d="M90 120 C170 40 330 40 395 120" stroke="#ffd95a" stroke-width="1.5" fill="none" stroke-dasharray="3 5"/>'+txt(203,70,'오늘 잘했어요',10,'#fff',600)+txt(240,248,'쪽지 한 장, 마음 한 칸',14,'#ffd95a'))),
  ('구체',S(nid(),phone(165,16,150,248,bar(173,32,134,'1:1 대화')+'<rect x="178" y="58" width="90" height="28" rx="10" fill="#e8f3ee"/>'+txt(223,76,'오늘 말씀 같이 읽자',8.5,'#222',600)+'<rect x="212" y="94" width="94" height="28" rx="10" fill="#1f8f6b"/>'+txt(259,112,'좋아요, 지금 읽어요',8.5,'#fff',600)+txt(240,230,'메시지는 30일 후 자동으로 지워져요',7,'#888',500))))],
 '입력한 글자가 봉투로 접혀 상대 폰으로 날아가 도착하면 머리줄 편지 아이콘에 빨간 점이 켜진다 → 쪽지함 대화 말풍선으로 전환(귀엽게). 실화면은 말풍선이 연달아 박진감 있게 쌓인다.',
 '말씀을 읽다 보면 건네고 싶은 말이 생기죠. 쪽지 한 장이면 돼요. 봉투가 날아가 상대 폰에 도착하고, 대화가 말풍선으로 쌓여요.','실화면: 쪽지함 대화형(R-380) 촬영 필요 · 쪽지 30일 삭제는 사용법 영상으로')
# 8 응원 - 멈춤
add('3:15','3:35','응원 1 · 멈춘 자리 · 졸고 있는 한 사람','킬링 포인트의 시작',
 [('추상',S(nid(),'<rect x="40" y="40" width="200" height="110" rx="10" fill="#0c2a22" stroke="#2f6f59"/>'+''.join(f'<rect x="{52+(i%6)*30}" y="{54+(i//6)*30}" width="24" height="24" rx="5" fill="{"#2fbf8f" if i<7 else "#16382e"}"/>' for i in range(18))+txt(140,175,'어제까지는 잘 왔는데…',12,'#ff9b9b')+person(350,215,1.5,'#3b82c4',SKIN[2],'#2b1d15','closed')+txt(350,70,'쿨…',20,'#bff5dd',500))),
  ('구체',S(nid(),phone(165,16,150,248,bar(173,32,134,'성경통독 참여자')+row(178,56,124,'이바다','응원하기','#e07a1f')+row(178,78,124,'박사랑','응원하기','#e07a1f')+row(178,100,124,'홍성호','응원하기','#e07a1f')+row(178,122,124,'오기쁨','응원함','#999'))))],
 '체크 달력이 7칸에서 멈춘 채 식어 간다. 졸고 있는 아빠 옆에서 폰 화면(참여자 목록)으로 전환, 이름 옆 「응원하기」 알약만 반짝인다.',
 '그런데 사람은 누구나 멈추는 날이 있어요. 바쁘고, 지치고, 잠깐 놓치고. 그럴 때 필요한 건 잔소리가 아니라 응원 한마디예요.','실화면: 참여자 목록의 응원하기(R-383, 부서 안 사람만)')
# 9 응원 - 도착 (킬링)
add('3:35','4:05','응원 2 · 응원이 도착했습니다 (킬링 컷)','글자가 별처럼 쏟아져 눈을 번쩍 뜬다',
 [('추상',S(nid(),''.join(star(x,y,r) for x,y,r in [(70,40,9),(130,80,7),(200,30,10),(280,70,8),(350,40,11),(420,90,7),(40,120,6),(460,150,6)])+''.join(txt(x,y,t,13,'#ffd95a',800) for x,y,t in [(90,70,'힘'),(160,50,'내'),(240,45,'요'),(320,85,'!'),(395,60,'응원')])+person(240,225,1.7,'#3b82c4',SKIN[2],'#2b1d15','wide')+txt(240,262,'응원이 도착했습니다',15,'#ffd95a'))),
  ('구체',S(nid(),phone(165,16,150,248,'<circle cx="290" cy="30" r="6" fill="#ef4444"/>'+bar(173,32,134,'1:1 대화 · 응원')+'<rect x="178" y="58" width="116" height="52" rx="10" fill="#fff4cf" stroke="#e0b94a"/>'+txt(236,74,'성경통독 응원',8,'#8a6a12',700)+txt(236,92,'오늘도 한 장, 같이 읽어요!',8.5,'#222',700)+txt(236,104,'응원하는 마음으로 보냅니다',7,'#777',500))))],
 '글자들이 별처럼 쏟아져 졸던 아빠의 눈이 번쩍 뜨인다(귀엽게). 곧바로 같은 도형이 폰 화면으로 커지며 머리줄 편지에 빨간 점, 응원 말풍선이 도착(박진감). 「응원이 도착했습니다」 대표 한 줄이 쾅 찍힌다.',
 '그 순간이에요. 폰이 울리고, 응원이 도착합니다. 한마디에 눈이 번쩍 뜨이고, 멈췄던 걸음이 다시 움직여요. 멈춘 자리에서, 다시 한 걸음.','킬링 컷 · 대표 한 줄 첫 등장 · 같은 사람에게 하루 1번(R-385)')
# 10 답장 응원
add('4:05','4:20','응원 3 · 답장 응원 · 서로 독려','주고받는 별의 고리',
 [('추상',S(nid(),person(100,200,1.1,'#3b82c4',SKIN[2],'#2b1d15','open')+person(380,200,1.1,'#e86a8a',SKIN[0],'#2b1d15','open')+star(240,70,14)+'<path d="M130 140 C200 70 280 70 350 140" stroke="#ffd95a" stroke-width="2" fill="none"/><path d="M350 160 C280 220 200 220 130 160" stroke="#6ee7b7" stroke-width="2" fill="none"/>'+txt(240,248,'잘하는 사람은 더 독려, 멈춘 사람은 다시 일으켜',11,'#bff5dd',600))),
  ('구체',S(nid(),phone(165,16,150,248,bar(173,32,134,'받은 응원')+'<rect x="178" y="58" width="124" height="44" rx="10" fill="#fff4cf" stroke="#e0b94a"/>'+txt(240,80,'고마워요, 오늘도 해요!',8.5,'#222',700)+'<rect x="206" y="116" width="96" height="22" rx="11" fill="none" stroke="#e07a1f"/>'+txt(254,131,'답장 응원',9,'#e07a1f',800))))],
 '받은 응원 말풍선 아래 「답장 응원」 알약이 눌리면 별이 반대편으로 날아가 고리가 이어진다.',
 '받은 응원에는 답장 응원으로 바로 돌려줄 수 있어요. 응원은 주고받을수록 커져요. 잘하는 사람은 더 힘을 얻고, 멈춘 사람은 다시 일어나요.','실화면: 답장 응원(ADR 0154 시안 있음)')
# 11 한 가족의 하루
def day_card(x,label,body):
    return f'<rect x="{x}" y="36" width="108" height="190" rx="10" fill="#0c2a22" stroke="#2f6f59"/>'+txt(x+54,58,label,12,'#ffd95a',800)+body
add('4:20','4:40','한 가족의 하루 · 이야기로 묶기','아침 → 낮 → 저녁 → 밤',
 [('추상 · 4컷',S(nid(),day_card(6,'아침',person(60,172,0.9,'#3b82c4',SKIN[2],'#2b1d15','open')+txt(60,190,'오늘의 미션',9,'#bff5dd'))+day_card(124,'낮',env(150,108,52)+txt(150,160,'쪽지 도착',9,'#bff5dd'))+day_card(242,'저녁',person(296,172,0.9,'#e86a8a',SKIN[0],'#2b1d15','open')+star(286,100,9)+txt(296,190,'응원',9,'#bff5dd'))+day_card(360,'밤',family(205,'open').replace('translate','')+'')))],
 '하루 네 컷이 차례로 켜진다. 아침에 도전 → 낮에 쪽지 → 저녁에 응원 → 밤에 가족이 함께 눈을 맞춘다. 앞에 보여 준 장면들의 요약 복습.',
 '아침엔 오늘의 미션을 열고, 낮엔 쪽지 한 장을 받고, 저녁엔 응원이 도착하고, 밤엔 가족이 함께 하루를 마무리해요. 그렇게 한 걸음, 또 한 걸음.','분량이 길면 이 장면은 줄일 수 있음')
# 12 참여 5단계
steps=['회원가입','폰에 바로가기 설치','내가 속한 부서에 참여','오늘 첫 미션 시작','가족팀 만들기']
add('4:40','4:55','참여 5단계','발자국이 계단이 되어 오른다',
 [('추상',S(nid(),''.join(f'<rect x="{30+i*88}" y="{190-i*28}" width="80" height="{40+i*28}" rx="6" fill="#1b6b52" stroke="#6ee7b7"/>'+txt(70+i*88,{0:178,1:150,2:122,3:94,4:66}[i]+6,str(i+1),20,'#ffd95a',800)+txt(70+i*88,222-i*0+6,steps[i],8.5,'#fff',600) for i in range(5))))],
 '계단이 한 칸씩 올라가며 각 칸에 단계 이름이 켜진다. 마지막 칸에서 가족팀이 한 팀으로 모인다. 폰에 바로가기 설치는 크롬 · 사파리 모두 가능하다는 한 줄.',
 '시작은 쉬워요. 회원가입, 폰에 바로가기 설치, 내가 속한 부서에 참여, 오늘 첫 미션, 그리고 가족팀 만들기. 다섯 걸음이면 준비 끝이에요.','5단계는 1-A와 같음(회원가입 · 바로가기 설치 · 부서 참여 · 첫 미션 · 가족팀)')
# 13 엔딩
add('4:55','5:15','엔딩 · 긴 문구 + 표어 + 다음 영상 안내','줄로 천천히 쌓이는 포스터형',
 [('추상',S(nid(),txt(240,56,'멈춘 자리에서,',20,'#fff')+txt(240,92,'응원이 도착했습니다.',22,'#ffd95a',800)+txt(240,124,'다시 한 걸음.',20,'#fff')+txt(240,160,'우리 가족. 우리 모임. 우리 말씀.',15,'#6ee7b7')+txt(240,206,'하나의 말씀 · 하나의 팀 · 하나의 도전',15,'#fff',800)+txt(240,226,'ONE WORD · ONE TEAM · ONE CHALLENGE',8.5,'#bff5dd',500)+txt(240,252,'다음 영상에서 차근차근 알려 드릴게요',10,'#bff5dd',500)+txt(60,22,'잠실새내교회',9,'#fff',700,'start')))],
 '문구가 줄마다 한 번씩 쾅 하고 쌓인다(핵심 순간이라 화면 흔들림 허용). 표어 3줄 뒤 별빛 속에서 포스터 G가 조립되고, 맨 끝에 다음 영상 안내 한 줄. 충분히 머문다.',
 '멈춘 자리에서, 응원이 도착했습니다. 다시 한 걸음. 우리 가족, 우리 모임, 우리 말씀. 하나의 말씀, 하나의 팀, 하나의 도전. 다음 영상에서 차근차근 알려 드릴게요.','홈페이지 주소 · 시상 · 점수 숫자 없음 · 이모지 없음')

CSS='''
@font-face{font-family:Pretendard;src:url(../assets/fonts_libs/PretendardVariable.woff2);font-weight:100 900}
*{box-sizing:border-box}body{margin:0;background:#0a1a15;color:#e8fff6;font-family:Pretendard,sans-serif;padding:16px}
h1{font-size:22px;margin:0 0 4px}.sub{color:#9fd5c1;font-size:13px;margin-bottom:12px}
.legend{font-size:12px;margin:8px 0 18px;line-height:1.9}.lg{display:inline-block;padding:2px 8px;border-radius:6px;margin-right:6px}
.lg1{border:2px solid #34d399}.lg2{border:2px dashed #f59e0b}.lg3{border:2px solid #a78bfa}
.card{background:#10241d;border-radius:14px;padding:14px;margin:0 0 22px;max-width:920px}
.hd{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}.no{font-size:20px;font-weight:800;color:#ffd95a}
.tm{font-size:12px;color:#9fd5c1}.tt{font-size:16px;font-weight:800}
.mood{font-size:12px;color:#9fd5c1;margin:2px 0 10px}
.panels{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:10px}
.pn{position:relative;border-radius:10px;overflow:hidden}.pn.a{border:3px solid #34d399}.pn.c{border:3px dashed #f59e0b}
.pn svg{display:block;width:100%;height:auto}.pn .tag{position:absolute;left:6px;top:6px;font-size:11px;font-weight:800;padding:1px 8px;border-radius:6px;background:#0a1a15;color:#fff}
.eff,.narr,.note{font-size:13px;line-height:1.65;margin-top:10px;padding:8px 10px;border-radius:8px}
.eff{border:2px solid #a78bfa;background:#1b1633}.narr{background:#0c1f19;border-left:4px solid #6ee7b7}.note{color:#b7c9c0;font-size:12px}
b.k{color:#c4b5fd}b.n{color:#6ee7b7}
'''
def render():
    out=['<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>어른용 홍보영상 스토리보드 시안</title><style>'+CSS+'</style></head><body>']
    out.append('<h1>도전!!! 성경말씀 · 어른용 홍보영상 스토리보드 시안</h1><div class="sub">약 5분 · 13장면 · 시안 1차(2026-12-04). 확정 뒤에 실화면을 촬영합니다.</div>')
    out.append('<div class="legend"><span class="lg lg1">초록 실선</span>추상(인포그래픽 · 일러스트) 컷 &nbsp; <span class="lg lg2">주황 점선</span>구체(실제 앱 화면) 자리표시 — 촬영 뒤 실화면으로 교체 &nbsp; <span class="lg lg3">보라 테두리</span>움직임 · 효과 설명</div>')
    out.append('<div class="card"><div class="tt">대표 문구</div><div class="narr"><b class="n">대표 한 줄</b> 멈춘 자리, 응원이 도착했습니다. 다시 한 걸음.<br><b class="n">엔딩 긴 문구</b> 멈춘 자리에서, / 응원이 도착했습니다. / 다시 한 걸음. / 우리 가족. 우리 모임. 우리 말씀.<br><b class="n">흐름</b> 왜(추상) → 개요 → 도전 4종 → 협업 · 소통 · 응원 → 한 가족의 하루 → 참여 5단계 → 엔딩</div></div>')
    for i,s in enumerate(scenes,1):
        ps=''.join(f'<div class="pn {"c" if p[0].startswith("구체") else "a"}"><span class="tag">{html.escape(p[0])}</span>{p[1]}</div>' for p in s['panels'])
        out.append(f'<div class="card"><div class="hd"><span class="no">{i:02d}</span><span class="tt">{html.escape(s["title"])}</span><span class="tm">{s["t0"]} ~ {s["t1"]}</span></div><div class="mood">{html.escape(s["mood"])}</div><div class="panels">{ps}</div><div class="eff"><b class="k">움직임</b> {html.escape(s["effect"])}</div><div class="narr"><b class="n">나레이션</b> {html.escape(s["narr"])}</div>'+(f'<div class="note">메모: {html.escape(s["note"])}</div>' if s['note'] else '')+'</div>')
    out.append('</body></html>')
    return ''.join(out)
open(sys.argv[1],'w',encoding='utf-8').write(render())
