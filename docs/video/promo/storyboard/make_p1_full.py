# -*- coding: utf-8 -*-
# P1 전체 컷(질문 + 교회 · 가정 + 답) 새 디자인 3종. P2 풍. 이모지 없음.
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_p1_alt.py'), encoding='utf-8').read().split('\nTITLES = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_p1_alt.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]
exec(src, g)
bg, T, av, c_, h_, MINT = (g[k] for k in ('bg', 'T', 'av', 'c_', 'h_', 'MINT'))
ns = {'__file__': os.path.join(HERE, 'make_church_home.py')}
exec(open(os.path.join(HERE, 'make_church_home.py'), encoding='utf-8').read(), ns)
house = ns['house']

def head():
    return ('<rect x="378" y="22" width="204" height="34" rx="17" fill="none" stroke="#9fd5c1" stroke-width="1.8"/>'
            '<text x="480" y="45" font-size="15" font-weight="700" fill="#d9fff0" text-anchor="middle">함께 말씀을 읽는 이유</text>'
            '<text x="480" y="106" font-size="36" font-weight="900" fill="#fff" text-anchor="middle">아이의 신앙, 교회에서만 <tspan fill="#3ee7a8">머물고</tspan> 있지 않나요?</text>')
def foot():
    return '<text x="480" y="510" font-size="26" font-weight="900" fill="#fff" text-anchor="middle">교회에서 배우고, <tspan fill="#3ee7a8">가정에서 잇습니다</tspan></text>'
def ground(y, x1=110, x2=850): return f'<path d="M{x1} {y} H{x2}" stroke="#3fd1a0" stroke-width="2.5" opacity=".7"/>'
def vcard(x, y):
    return (f'<g transform="translate({x},{y})"><circle r="56" fill="url(#g1)" opacity=".9"/><rect x="-46" y="-28" width="92" height="56" rx="9" fill="#fffaf0" stroke="#e8c77a" stroke-width="2.5"/>'
            '<text x="0" y="-6" font-size="12" font-weight="900" fill="#b9954f" text-anchor="middle">오늘의 말씀</text>'
            f'<text x="0" y="14" font-size="14" font-weight="900" fill="#0e5a44" text-anchor="middle">시편 23:1</text></g>')

# 시안 1: 끊어진 길을 말씀 한 장이 잇는다
def f1():
    o = [bg('1'), head(), ground(412)]
    o.append(c_(250, 412, .8, 'c1')); o.append(h_(712, 412, 1.05, 'h1'))
    o.append('<path d="M310 372 Q360 330 420 322" fill="none" stroke="#3ee7a8" stroke-width="5" stroke-linecap="round"/>')
    o.append('<path d="M540 322 Q600 330 650 372" fill="none" stroke="#9fd5c1" stroke-width="4" stroke-linecap="round" stroke-dasharray="3 10" opacity=".55"/>')
    o.append(vcard(480, 312))
    for x, y in ((430, 262), (536, 270), (470, 248), (524, 360)):
        o.append(f'<circle cx="{x}" cy="{y}" r="2.6" fill="#fff6c8"/><circle cx="{x}" cy="{y}" r="8" fill="#fff6c8" opacity=".2"/>')
    o.append(av(330, 454, 22, '어린이')); o.append(av(640, 454, 22, '엄마')); o.append(av(790, 454, 22, '아빠'))
    o.append(T(480, 400, 0, '말씀 한 장이 길을 잇습니다', '#ffe6a0', 15))
    o.append(foot())
    return ''.join(o)

# 시안 2: 환한 교회, 불 꺼진 집 — 빛이 집으로 건너가기 시작
def f2():
    o = [bg('2'), head(), ground(412)]
    o.append('<defs><linearGradient id="lp" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffe6a0"/><stop offset=".75" stop-color="#ffe6a0" stop-opacity=".5"/><stop offset="1" stop-color="#ffe6a0" stop-opacity="0"/></linearGradient></defs>')
    o.append('<circle cx="250" cy="300" r="150" fill="url(#g2)" opacity=".95"/>')
    o.append(c_(250, 412, .85, 'c2'))
    o.append(house(712, 412, 1.1, '#5e6b66', '#47524e', '#3e3a3a', '#2c2929', '#26332f', uid='hd', halo=False))
    o.append('<path d="M330 360 Q480 270 650 356" fill="none" stroke="url(#lp)" stroke-width="18" opacity=".35" stroke-linecap="round"/>'
             '<path d="M330 360 Q480 270 650 356" fill="none" stroke="url(#lp)" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"/>')
    o.append(av(150, 456, 22, '어린이'))
    o.append(f'<g opacity=".55">{av(630, 456, 22, "엄마")}{av(800, 456, 22, "아빠")}</g>')
    o.append(T(260, 440, 0, '일요일, 환한 교회', '#ffe6a0', 15)); o.append(T(715, 440, 0, '평일, 조용한 집', '#9fbfb4', 15))
    o.append(foot())
    return ''.join(o)

# 시안 3: 일주일 막대 — 지금은 하루, 함께하면 일주일 내내
def tile(x, y, d, state):
    if state == 'sun':
        return (f'<rect x="{x-8}" y="{y-8}" width="80" height="76" rx="16" fill="#ffe6a0" opacity=".25"/><rect x="{x}" y="{y}" width="64" height="60" rx="12" fill="#ffe6a0"/>'
                f'<text x="{x+32}" y="{y+40}" font-size="26" font-weight="900" fill="#0e5a44" text-anchor="middle">{d}</text>')
    if state == 'off':
        return (f'<rect x="{x}" y="{y}" width="64" height="60" rx="12" fill="#0f2f27" stroke="#2f5a4c" stroke-width="2"/>'
                f'<text x="{x+32}" y="{y+40}" font-size="26" font-weight="900" fill="#3d6658" text-anchor="middle">{d}</text>')
    return (f'<rect x="{x}" y="{y}" width="64" height="60" rx="12" fill="#fffaf0" stroke="#3ee7a8" stroke-width="2.5"/>'
            f'<text x="{x+32}" y="{y+40}" font-size="26" font-weight="900" fill="#0e5a44" text-anchor="middle">{d}</text>'
            f'<circle cx="{x+54}" cy="{y+10}" r="9" fill="{MINT}"/><path d="M{x+49} {y+10} l4 4 l6 -7" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
def f3():
    o = [bg('3'), head()]
    days = '일월화수목금토'
    x0 = 214
    o.append('<text x="196" y="196" font-size="18" font-weight="800" fill="#9fbfb4" text-anchor="end">지금</text>')
    o.append('<text x="196" y="318" font-size="18" font-weight="800" fill="#3ee7a8" text-anchor="end">함께하면</text>')
    for i, d in enumerate(days):
        x = x0 + i * 78
        o.append(tile(x, 156, d, 'sun' if i == 0 else 'off'))
    o.append(f'<path d="M{x0+32} 308 H{x0+6*78+32}" stroke="#3ee7a8" stroke-width="16" opacity=".18" stroke-linecap="round"/>')
    for i, d in enumerate(days):
        x = x0 + i * 78
        o.append(tile(x, 278, d, 'sun' if i == 0 else 'on'))
    o.append('<text x="770" y="194" font-size="20" font-weight="800" fill="#9fbfb4">일주일에 하루</text>')
    o.append('<text x="770" y="316" font-size="20" font-weight="900" fill="#3ee7a8">일주일 내내</text>')
    for i, n in enumerate(('할아버지', '엄마', '아빠', '어린이')):
        o.append(av(390 + i * 60, 412, 25, n))
    o.append(T(660, 418, 0, '가족이 함께', '#ffe6a0', 16))
    o.append(foot())
    return ''.join(o)

TITLES = [('시안 1 · 끊어진 길을 잇는 말씀 한 장', '교회 쪽 길은 환하고 집 쪽 길은 끊겨 흐림. 가운데 「오늘의 말씀」 카드가 끊긴 곳을 이어 줌'),
          ('시안 2 · 환한 교회, 불 꺼진 집', '질문을 그림으로: 교회만 빛나고 집은 어두움. 빛이 집으로 건너가기 시작 (영상에서는 집 창문이 켜지며 답 문구로)'),
          ('시안 3 · 일주일 막대', '지금: 일요일 하루만 켜짐 → 함께하면: 일주일 내내 켜짐. 그림 대신 한눈에 들어오는 표')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">P1 「함께 말씀을 읽는 이유」 컷 · 새 디자인 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">질문 · 답 문구는 원래 컷 그대로, 가운데 그림만 다름 · P2와 같은 풍 · 이모지 없음 · v5</text>')
for i, (fn, (t, sub)) in enumerate(zip([f1, f2, f3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
