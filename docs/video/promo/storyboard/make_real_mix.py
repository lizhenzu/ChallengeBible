# -*- coding: utf-8 -*-
# 「받은 응원」 합작 시안(기울어진 3D 폰 + 책상 위 장면) 3종. 이모지 없음.
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_real_phone.py'), encoding='utf-8').read().split('\nT = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_real_phone.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]; exec(src, g)
CSS, phone, YOUNG = g['CSS'], g['phone'], g['YOUNG']
WOOD = 'repeating-linear-gradient(92deg,#6b4527 0 3px,#5e3b21 3px 7px,#73492a 7px 9px),linear-gradient(#5e3b21,#4a2e19)'
def desk(light='78% 30%'):
    return (f'<div style="position:absolute;inset:0;background:{WOOD}"></div>'
            f'<div style="position:absolute;inset:0;background:radial-gradient(circle at {light},#ffd98a66,#0000 45%),linear-gradient(#0000,#0009)"></div>')
def bible(x, y, rot=-8, s=1.0, blur=0):
    return (f'<div style="position:absolute;left:{x}px;top:{y}px;transform:rotate({rot}deg) scale({s});transform-origin:top left;filter:blur({blur}px)">'
            '<div style="position:absolute;left:0;top:0;width:300px;height:230px;border-radius:6px 14px 14px 6px;background:linear-gradient(90deg,#2a1a12,#3a2519 8%,#2f1d14);box-shadow:0 22px 40px #000a,10px 0 0 #e9dfc6 inset"></div>'
            '<div style="position:absolute;left:38px;top:12px;width:262px;height:214px;border-radius:4px 12px 12px 4px;background:linear-gradient(90deg,#d9cfae,#f3ecd6 6%,#efe6cb);box-shadow:0 6px 18px #0006"></div>'
            '<div style="position:absolute;left:100px;top:30px;width:150px;font-size:11px;line-height:1.7;color:#4b4030;font-weight:700">태초에 하나님이 천지를 창조하시니라<br>땅이 혼돈하고 공허하며<br>흑암이 깊음 위에 있고<br>하나님의 영은 수면 위에 운행하시니라</div></div>')
def cup(x, y, s=1.0, blur=0):
    return (f'<div style="position:absolute;left:{x}px;top:{y}px;transform:scale({s});transform-origin:top left;filter:blur({blur}px)">'
            '<div style="position:absolute;left:-8px;top:-8px;width:112px;height:112px;border-radius:50%;background:radial-gradient(#f4efe6 55%,#d8d0c2);box-shadow:0 14px 24px #0009"></div>'
            '<div style="position:absolute;left:0;top:0;width:96px;height:96px;border-radius:50%;background:radial-gradient(circle,#2a160c 0 42%,#f4efe6 44% 100%)"></div>'
            '<div style="position:absolute;left:84px;top:34px;width:30px;height:28px;border:7px solid #f4efe6;border-left:0;border-radius:0 18px 18px 0"></div></div>')
def tilted(x, y, rot, sc, glow=True):
    pop = (f'<div style="position:absolute;left:150px;top:130px;width:290px;background:#fff1cf;border:2px solid #f1cf80;border-radius:20px;padding:16px;transform:translateZ(90px);box-shadow:0 30px 50px #0009,0 0 40px #3ee7a855">'
           f'<div class="who"><img src="{YOUNG}" style="width:40px;height:40px"><b style="font-size:14px">교사</b><i style="font-size:11px">방금</i></div><div class="msg" style="font-size:20px">고마워요, 오늘도 해요!</div></div>')
    sh = f'<div style="position:absolute;left:{x-30}px;top:{y+330}px;width:360px;height:140px;border-radius:50%;background:radial-gradient(#3ee7a855,#0000 70%)"></div>' if glow else ''
    return (sh + f'<div style="position:absolute;left:0;top:0;width:960px;height:540px;perspective:1300px"><div style="position:absolute;left:{x}px;top:{y}px;width:290px;height:560px;transform-style:preserve-3d;transform:{rot} scale({sc});transform-origin:center">'
            + phone('left:0;top:0;box-shadow:0 0 90px #3ee7a866,0 40px 70px #000a') + pop + '</div></div>')
def stars(*pts):
    return ''.join(f'<div class="star" style="left:{x}px;top:{y}px;transform:scale({s})"></div>' for x, y, s in pts)
def tag(t, left=40, style=''):
    return f'<div class="tag" style="left:{left}px;bottom:14px;text-align:left;font-size:24px;color:#fff;text-shadow:0 2px 8px #000;width:auto;{style}">{t}</div>'
def a():  # 책상 위에서 비스듬히 선 폰, 오른쪽. 성경책 왼쪽
    return ('<div class="panel" style="top:180px;background:#3b2412">' + desk() + bible(70, 130) + cup(80, 390, .85)
            + tilted(520, -10, 'rotateY(-24deg) rotateX(10deg) rotateZ(5deg)', .78) + stars((470, 70, 1), (850, 80, .7)) + tag('말씀 옆에서, <span style="color:#3ee7a8">응원이 화면 밖으로</span> 도착해요') + '</div>')
def b():  # 폰이 가운데 크게, 성경책 · 컵은 뒤에서 흐리게(초점)
    return ('<div class="panel" style="top:796px;background:#3b2412">' + desk('50% 20%') + bible(20, 60, -10, 1.1, 5) + cup(780, 330, 1.1, 5)
            + tilted(335, -20, 'rotateY(-20deg) rotateX(8deg) rotateZ(3deg)', .86) + stars((250, 120, 1), (730, 110, .8), (700, 400, .7)) + tag('응원이<br><span style="color:#3ee7a8">도착했어요</span>', 700, 'font-size:30px;bottom:50px') + '</div>')
def c():  # 폰을 위에서 내려다본 구도 + 큰 카드 튀어나옴, 스탠드 조명
    return ('<div class="panel" style="top:1412px;background:#3b2412">' + desk('20% 15%') + bible(520, 250, -5, .9) + cup(790, 60, .8)
            + tilted(150, -30, 'rotateY(18deg) rotateX(12deg) rotateZ(-8deg)', .84) + stars((70, 90, .9), (480, 70, .7), (860, 480, .8)) + tag('오늘도, 말씀 옆에 응원이 도착했어요', 40) + '</div>')
T = [('합작 1 · 오른쪽에 선 3D 폰, 왼쪽에 성경책', '시안 2의 기울어진 폰과 튀어나온 카드를 책상 장면(시안 3) 위에 올림'),
     ('합작 2 · 가운데 큰 폰, 뒤는 흐리게', '폰이 중심이고 성경책 · 커피잔은 초점이 나간 뒤 배경(영화 같은 깊이감)'),
     ('합작 3 · 왼쪽에 선 3D 폰, 오른쪽에 성경책', '폰을 왼쪽으로 옮긴 반대 구도. 책상 조명이 왼쪽 위에서 비침')]
h = f'<html><head><meta charset="utf-8"><style>{CSS}</style></head><body><div class="h1">「받은 응원」 컷 · 합작 시안 3종</div><div class="h2">시안 2(기울어진 3D 폰) + 시안 3(책상 장면) · 사진처럼 보이게 그린 그림 · 앱 문구는 원래 그대로 · v2</div>'
for i, (t, s) in enumerate(T):
    y = 110 + i * 616
    h += f'<div class="tt" style="top:{y}px">{t}</div><div class="ss" style="top:{y+38}px">{s}</div>'
h += a() + b() + c() + '</body></html>'
open(OUT, 'w', encoding='utf-8').write(h)
