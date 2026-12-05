# -*- coding: utf-8 -*-
# 「구체」 컷 전체(10장)를 확정 스타일로, 컷마다 구도를 달리해서 만든다. 이모지 · 점수 숫자 없음.
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_real_all.py'), encoding='utf-8').read().split('\nGREEN = ')[0]
g = {'__file__': os.path.join(HERE, 'make_real_all.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]; exec(src, g)
CSS, desk, bible, cup, stars, tag, phone2, who, row, b64 = (g[k] for k in ('CSS', 'desk', 'bible', 'cup', 'stars', 'tag', 'phone2', 'who', 'row', 'b64'))
CSS += '.m{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:8px 14px 0}.mc{height:98px;border-radius:16px;background:#0f7d63;position:relative;color:#fff;font-weight:900;font-size:16px;padding:12px}.mc b{display:inline-block;width:24px;height:24px;border-radius:50%;background:#fff;color:#0f7d63;font-size:11px;text-align:center;line-height:24px}.mc span{position:absolute;left:12px;bottom:12px}.bar{margin:12px 14px 0;height:10px;border-radius:5px;background:linear-gradient(90deg,#22b866,#3ee7a8)}.ch{display:grid;grid-template-columns:repeat(5,1fr);gap:7px;margin:10px 14px 0}.ch i{height:36px;border-radius:50%;background:#0f7d63;color:#fff;font-style:normal;font-size:11px;font-weight:900;text-align:center;line-height:36px}.ch i.o{background:#dbe7e1;color:#7b8a83}.sq{display:grid;grid-template-columns:repeat(9,1fr);gap:4px;margin:12px 14px 0}.sq i{height:20px;border-radius:5px;background:#3ee7a8;box-shadow:0 0 8px #3ee7a866}'
GREEN = 'color:#3ee7a8'
SH = '<div style="position:absolute;left:{l}px;top:330px;width:360px;height:140px;border-radius:50%;background:radial-gradient(#3ee7a855,#0000 70%)"></div>'
def scene(title, body, pops, lay, overlay='', cap=''):
    """pops: [(x,y,html,kind)] — 폰 좌표계에서 화면 밖으로 튀어나오는 것들"""
    pp = ''.join(f'<div style="position:absolute;left:{x}px;top:{y}px;transform:translateZ(90px) rotate({r}deg);{st}">{h}</div>' for x, y, h, r, st in pops)
    pl = lay['pl']
    return ('<div class="panel" style="background:#3b2412">' + desk(lay.get('light', '78% 30%')) + bible(*lay['bible']) + cup(*lay['cup']) + SH.format(l=pl - 30)
            + f'<div style="position:absolute;left:0;top:0;width:960px;height:540px;perspective:1300px"><div style="position:absolute;left:{pl}px;top:{lay.get("pt", -10)}px;width:290px;height:560px;transform-style:preserve-3d;transform:{lay["rot"]} scale({lay["sc"]});transform-origin:center">'
            + phone2(title, body) + pp + '</div></div>' + overlay + stars(*lay.get('stars', ((470, 70, 1), (850, 80, .7)))) + cap + '</div>')
CARD = 'width:{w}px;background:#fff1cf;border:2px solid #f1cf80;border-radius:20px;padding:14px;box-shadow:0 30px 50px #0009,0 0 40px #3ee7a855'
def card(html, w=250): return CARD.format(w=w), html
def cp(x, y, html, w=250, r=0): return (x, y, html, r, CARD.format(w=w))
def stamp(x, y, rot, d=54, t='완료'): return (x, y, t, rot, f'width:{d}px;height:{d}px;border-radius:50%;border:4px solid #ffe27a;background:#0f7d6399;color:#ffe27a;font-weight:900;font-size:{d*.28:.0f}px;display:flex;align-items:center;justify-content:center;box-shadow:0 18px 30px #0009,0 0 24px #ffe27a55')
def txtbox(x, y, w, tagt, h1, sub, extra=''):
    return (f'<div style="position:absolute;left:{x}px;top:{y}px;width:{w}px"><div style="display:inline-block;padding:9px 18px;border-radius:12px;background:#fffaf0;color:#0e5a44;font-weight:900;font-size:19px">{tagt}</div>{extra}'
            f'<div style="margin-top:16px;color:#fff;font-weight:900;font-size:36px;line-height:1.25;text-shadow:0 3px 12px #000a">{h1}</div><div style="margin-top:14px;color:#e5fff3;font-size:20px;font-weight:700;text-shadow:0 2px 8px #000">{sub}</div></div>')
def capb(t, left=40, extra=''): return tag(t, left, extra)
# 구도 5종
L1 = dict(pl=520, rot='rotateY(-24deg) rotateX(10deg) rotateZ(5deg)', sc=.78, bible=(70, 130, -8, 1.0, 0), cup=(80, 390, .85, 0))
L2 = dict(pl=120, rot='rotateY(22deg) rotateX(9deg) rotateZ(-5deg)', sc=.8, bible=(470, 250, -6, .95, 0), cup=(820, 70, .8, 0), light='20% 25%', stars=((70, 80, 1), (820, 430, .8)))
L3 = dict(pl=335, rot='rotateY(-20deg) rotateX(8deg) rotateZ(3deg)', sc=.84, bible=(20, 60, -10, 1.1, 5), cup=(780, 330, 1.1, 5), light='50% 20%', stars=((250, 120, 1), (730, 110, .8), (700, 400, .7)))
L4 = dict(pl=430, rot='rotateY(-12deg) rotateX(14deg) rotateZ(-7deg)', sc=.86, bible=(40, 300, -12, .8, 3), cup=(80, 60, .75, 0), light='85% 10%', stars=((300, 90, .9), (860, 450, .8)))
L5 = dict(pl=250, rot='rotateY(-18deg) rotateX(8deg) rotateZ(-4deg)', sc=.82, bible=(520, 270, -6, .75, 2), cup=(840, 60, .7, 0), light='20% 20%', stars=((200, 70, .9), (560, 420, .7)))
P = []
def add(name, html): P.append((name, html.replace('class="panel"', f'class="panel" id="p{len(P)}"', 1)))
# C 가족팀
add('C_가족팀_팀보기방', scene('가족팀 · 팀보기방', row('엄마', '김영희(엄마)', '오늘 완료') + row('유년부', '홍길동(유년부)', '오늘 완료') + row('아빠', '홍성호(아빠)', '아직') + row('할머니', '할머니', '오늘 완료') + '<div style="margin:14px;font-size:11px;color:#6a7f75;font-weight:700">이번 주 체크 · 연속일</div>',
    [cp(150, 140, who('유년부', '홍길동(유년부)', '오늘') + '<div class="msg" style="font-size:20px">오늘 완료</div>', 250)], L1, cap=capb(f'한 가족이, <span style="{GREEN}">한 팀으로</span>')))
# D 친구팀 (왼쪽 폰)
add('D_친구팀', scene('친구팀', row('친구', '바다와 사랑', '같은 부서') + '<div style="margin:22px 14px;text-align:center;font-size:14px;font-weight:900;color:#2b3a33;line-height:1.5">친구 둘이 같이<br>걸어요</div>',
    [cp(-60, 150, '<div style="display:flex;gap:10px;align-items:center;margin-bottom:8px"><img src="' + b64('청소년') + '" style="width:44px;height:44px;border-radius:50%;border:2px solid #9fd5c1"><img src="' + b64('초등부') + '" style="width:44px;height:44px;border-radius:50%;border:2px solid #9fd5c1"></div><div class="msg" style="font-size:19px">친구 둘이 같이 걸어요</div>', 240)], L2,
    cap=capb(f'부서가 달라도, <span style="{GREEN}">친구와 한 팀</span>', 560, 'width:360px;font-size:26px')))
# E 쪽지 (가운데, 뒤 흐림)
add('E_쪽지_1대1대화', scene('1:1 대화', '<div class="bub" style="background:#e8f3ee">오늘 말씀 같이 읽자</div><div class="bub" style="background:#0e8f66;color:#fff;margin-left:auto;margin-right:14px">좋아요, 지금 읽어요</div><div style="margin:18px 14px;font-size:10px;color:#8a9a92;font-weight:700">메시지는 30일 후 자동으로 지워져요</div>',
    [cp(160, 120, who('청년', '교사') + '<div class="msg" style="font-size:19px">오늘 말씀 같이 읽자</div>', 230)], L3, cap=capb(f'말을 건네면, <span style="{GREEN}">함께 읽어요</span>', 40, 'bottom:30px;font-size:26px')))
# B 통독 참여자 (L4)
add('B_통독참여자_응원하기', scene('성경통독 참여자', row('친구', '이바다', '<span class="pill">응원하기</span>') + row('엄마', '박사랑', '<span class="pill">응원하기</span>') + row('아빠', '홍성호', '<span class="pill">응원하기</span>') + row('나', '오기쁨', '응원함'),
    [cp(150, 150, who('친구', '이바다', '오늘 멈춤') + '<span class="pill" style="font-size:16px;padding:9px 22px">응원하기</span>', 240)], L4, cap=capb(f'멈춘 사람 옆에 <span style="{GREEN}">응원하기</span>', 40, 'bottom:30px;font-size:26px')))
# F 응원 도착 (L2 변형, 폰 가운데-왼쪽 + 큰 글씨 오른쪽)
add('F_응원도착_1대1대화', scene('1:1 대화 · 응원', '<div class="card" style="margin-top:14px"><div style="font-size:10px;font-weight:900;color:#8a6a12;margin-bottom:6px">성경통독 응원</div><div class="msg">오늘도 한 장, 같이 읽어요!</div></div><div style="margin:12px 16px;font-size:10px;color:#777;font-weight:700">응원하는 마음으로 보냅니다</div>',
    [cp(-50, 110, '<div style="font-size:12px;font-weight:900;color:#8a6a12;margin-bottom:6px">성경통독 응원</div>' + who('청년', '교사') + '<div class="msg" style="font-size:19px">오늘도 한 장, 같이 읽어요!</div>', 250, -3)], dict(L2, pl=180, bible=(560, 300, -4, .85, 0)),
    overlay='<div style="position:absolute;left:600px;top:90px;width:330px;color:#fff;font-weight:900;font-size:40px;line-height:1.25;text-shadow:0 3px 12px #000a">응원이<br><span style="color:#3ee7a8">도착했습니다</span></div>'))
# X 응원 보내기 (L3 변형)
add('X_응원보내기', scene('응원하기 · 이바다', '<div class="card" style="margin-top:16px;background:#fff;border-color:#c8d6ce"><div class="msg" style="text-align:center">오늘도 한 장,<br>같이 읽어요</div></div><div style="margin:22px 40px;text-align:center"><span style="display:block;padding:11px;border-radius:22px;background:#0e8f66;color:#fff;font-weight:900;font-size:14px">보내기</span></div>',
    [cp(150, 130, '<div class="msg" style="font-size:19px;text-align:center">오늘도 한 장,<br>같이 읽어요</div>', 220)], dict(L3, pl=300, bible=(600, 280, -8, .9, 4), cup=(60, 330, 1.0, 5)),
    cap=capb(f'<span style="{GREEN}">한 마디</span>면 충분해요', 40, 'bottom:30px;font-size:28px')))
# S5 성경미션
mc = lambda: '<div style="display:flex;justify-content:space-between;margin:14px 16px 0;font-weight:900;font-size:15px;color:#1b2a24"><span>오늘의 미션</span><span style="font-size:12px;color:#555">4 / 4 완료</span></div><div class="m">' + ''.join(f'<div class="mc"><b>0{i+1}</b><span>{t}</span></div>' for i, t in enumerate(['말씀', '퀴즈', '기도', '암송'])) + '</div><div class="bar"></div><div style="margin:10px 16px;font-size:11px;font-weight:900;color:#0e8f66;line-height:1.5">점수가 쌓여요<br>성장 단계가 올라가요</div>'
add('S5_성경미션', scene('도전!!!성경미션', mc(), [stamp(96, 144, -14), stamp(218, 144, 10), stamp(96, 252, 8), stamp(218, 252, -10)], L5,
    overlay=txtbox(600, 70, 340, '도전!!!성경미션', '매일 새로운<br><span style="color:#3ee7a8">미션 도착!</span>', '말씀 · 퀴즈 · 기도 · 암송')))
# S6 성경통독
chs = ''.join(f'<i class="{"" if i < 19 else "o"}">{i+1}</i>' for i in range(30))
add('S6_성경통독', scene('도전!!!성경통독', '<div style="display:flex;justify-content:space-between;margin:14px 16px 0;font-weight:900;font-size:14px;color:#1b2a24"><span>오늘까지 읽은 장</span><span style="font-size:12px;color:#0e8f66">진도율</span></div><div class="ch">' + chs + '</div><div class="bar" style="width:63%"></div><div style="margin:10px 16px;font-size:11px;font-weight:900;color:#0e8f66">함께 읽으면 더 즐거워요</div>',
    [(98, 292, '19', -8, 'width:50px;height:50px;border-radius:50%;background:#0f7d63;border:3px solid #fff;color:#fff;font-weight:900;font-size:20px;display:flex;align-items:center;justify-content:center;box-shadow:0 18px 30px #0009,0 0 24px #3ee7a8aa'), (160, 330, '체크', 6, 'padding:7px 16px;border-radius:16px;background:#ffe27a;color:#4a3a00;font-weight:900;font-size:15px;box-shadow:0 14px 24px #0009')], dict(L1, bible=(40, 330, -8, .62, 0), cup=(380, 400, .65, 0)),
    overlay=txtbox(40, 70, 440, '도전!!!성경통독', '각자 읽고, <span style="color:#3ee7a8">함께</span><br>격려하는 성경', '장 체크 · 진도율')))
# S7 성경필사
add('S7_성경필사', scene('도전!!!성경필사', '<div style="display:flex;justify-content:space-between;margin:14px 16px 0;font-weight:900;font-size:14px;color:#1b2a24"><span>오늘의 필사</span><span style="font-size:11px;color:#0e8f66">요한복음 3:16</span></div><div style="margin:12px 14px;border:2px solid #dbe7e1;border-radius:14px;padding:6px 12px;background:#fff"><div style="font-size:15px;font-weight:900;padding:9px 0;border-bottom:2px solid #e6efe9">하나님이 세상을</div><div style="font-size:15px;font-weight:900;padding:9px 0;border-bottom:2px solid #e6efe9">이처럼 사랑하사</div><div style="height:26px"></div></div><div style="display:flex;gap:6px;margin:6px 14px"><i style="flex:1;height:12px;border-radius:6px;background:#0f7d63"></i><i style="flex:1;height:12px;border-radius:6px;background:#0f7d63"></i><i style="flex:1;height:12px;border-radius:6px;background:#0f7d63"></i><i style="flex:1;height:12px;border-radius:6px;background:#0f7d63"></i><i style="flex:1;height:12px;border-radius:6px;background:#8fc7b4"></i></div><div style="margin:8px 16px;font-size:11px;font-weight:900;color:#0e8f66">절 진도가 차올라요</div>',
    [cp(20, 168, '<div class="msg" style="font-size:20px">하나님이 세상을<br>이처럼 사랑하사</div>', 240, -2)], dict(L4, pl=150, bible=(560, 280, -8, .85, 0), cup=(850, 70, .7, 0), light='25% 20%'),
    overlay=txtbox(560, 60, 380, '도전!!!성경필사', '한 구절, 한 글자씩<br><span style="color:#3ee7a8">직접</span> 쓰는 말씀', '따라 쓰기 · 절 진도')
    + '<div style="position:absolute;left:560px;top:430px;width:230px;height:10px;border-radius:5px;transform:rotate(-20deg);background:linear-gradient(90deg,#d9b25a,#f3d98a,#b88a2e);box-shadow:0 8px 14px #0008"></div>'))
# S8 365축복기도
heart = '<svg width="46" height="42" viewBox="0 0 46 42"><path d="M23 40 C-6 20 4 -4 23 10 C42 -4 52 20 23 40Z" fill="#ff6fa8"/></svg>'
add('S8_365축복기도', scene('나의 365일', '<div class="sq">' + '<i></i>' * 54 + '</div><div style="margin:14px 16px;font-size:44px;font-weight:900;color:#0e8f66;display:flex;align-items:center;gap:10px">365' + heart + '</div>',
    [(150, 392, '365' + heart, 6, 'padding:10px 20px;border-radius:24px;background:#0f7d63ee;border:3px solid #3ee7a8;color:#fff;font-weight:900;font-size:30px;display:flex;align-items:center;gap:8px;box-shadow:0 18px 30px #0009,0 0 24px #3ee7a8aa')], dict(L1, bible=(40, 320, -9, .7, 0), cup=(380, 410, .65, 0)),
    overlay='<div style="position:absolute;left:30px;top:50px;width:470px"><div style="display:inline-block;padding:9px 18px;border-radius:12px;background:#fffaf0;color:#0e5a44;font-weight:900;font-size:17px">자녀를 위한 365축복기도</div> <div style="display:inline-block;padding:7px 14px;border-radius:12px;border:2px solid #3ee7a8;color:#3ee7a8;font-weight:900;font-size:15px">부모님의 도전</div>'
    '<div style="margin-top:16px;color:#fff;font-weight:900;font-size:36px;line-height:1.25;text-shadow:0 3px 12px #000a">365일, 부모의<br><span style="color:#3ee7a8">축복</span> 기도</div><div style="margin-top:14px;color:#e5fff3;font-size:20px;font-weight:700;text-shadow:0 2px 8px #000">부모님이 매일 한 편씩</div></div>'))
open(OUT, 'w', encoding='utf-8').write('<html><head><meta charset="utf-8"><style>' + CSS + '</style></head><body style="background:#06201a">' + ''.join(p[1] for p in P) + '</body></html>')
print(','.join(p[0] for p in P))
