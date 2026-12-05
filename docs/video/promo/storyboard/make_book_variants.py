# -*- coding: utf-8 -*-
# P2 「하나의 말씀」 펼친 책 시안 3종. 이모지 없음.
import sys, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
ns = {'__file__': os.path.join(HERE, 'make_church_home.py')}
sys.argv = ['x', os.devnull]
exec(open(os.path.join(HERE, 'make_church_home.py'), encoding='utf-8').read(), ns)
church, house, halo_def, tree = ns['church'], ns['house'], ns['halo_def'], ns['tree']

def book(cx, cy, s=1.0, cover='#3a2418', gold='#d9b36a', ribbon='#c0392b', tilt=0, uid='b'):
    g = f'<g transform="translate({cx},{cy}) rotate({tilt}) scale({s})">'
    # 바닥 그림자
    g += '<ellipse cx="0" cy="118" rx="230" ry="22" fill="#000" opacity=".35"/>'
    # 표지(두께)
    g += f'<path d="M-200 82 C-124 72 -44 82 0 104 C44 82 124 72 200 82 L206 104 C124 94 44 106 0 128 C-44 106 -124 94 -206 104 Z" fill="{cover}"/>'
    g += f'<path d="M-200 82 C-124 72 -44 82 0 104 C44 82 124 72 200 82" fill="none" stroke="{gold}" stroke-width="2" opacity=".8"/>'
    g += f'<path d="M-206 104 C-124 94 -44 106 0 128 C44 106 124 94 206 104" fill="none" stroke="#000" stroke-width="2" opacity=".3"/>'
    # 쪽 두께(옆면)
    for sx in (-1, 1):
        g += f'<path d="M{sx*184} 80 C{sx*112} 72 {sx*40} 78 0 94 L0 106 C{sx*40} 90 {sx*112} 84 {sx*188} 92 Z" fill="#efe3c8"/>'
        for k in range(1, 5):
            g += f'<path d="M{sx*184} {80+k*2.4} C{sx*112} {72+k*2.4} {sx*40} {78+k*2.4} 0 {94+k*2.4}" fill="none" stroke="#c9b88f" stroke-width=".9" opacity=".8"/>'
        g += f'<path d="M{sx*184} 80 C{sx*112} 72 {sx*40} 78 0 94" fill="none" stroke="{gold}" stroke-width="1.6"/>'
    # 쪽(왼 · 오)
    g += f'<defs><linearGradient id="pgl{uid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fffaf0"/><stop offset=".7" stop-color="#f6ecd5"/><stop offset="1" stop-color="#cdbf9f"/></linearGradient><linearGradient id="pgr{uid}" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fffaf0"/><stop offset=".7" stop-color="#f6ecd5"/><stop offset="1" stop-color="#cdbf9f"/></linearGradient></defs>'
    g += f'<path d="M0 -14 C-40 -30 -110 -36 -172 -26 L-182 80 C-110 70 -40 76 0 94 Z" fill="url(#pgl{uid})"/>'
    g += f'<path d="M0 -14 C40 -30 110 -36 172 -26 L182 80 C110 70 40 76 0 94 Z" fill="url(#pgr{uid})"/>'
    g += f'<path d="M0 -14 C-40 -30 -110 -36 -172 -26 M0 -14 C40 -30 110 -36 172 -26" fill="none" stroke="{gold}" stroke-width="1.6"/>'
    # 본문 줄
    for i in range(7):
        w = 1 if i not in (6,) else .6
        yl = -8 + i * 11.5
        g += f'<path d="M-156 {yl-4} C-112 {yl-10} -58 {yl-8} -16 {yl+4}" fill="none" stroke="#9c8a63" stroke-width="2" stroke-linecap="round" opacity=".7" stroke-dasharray="{70*w} 3 22 3 36 3"/>'
        g += f'<path d="M156 {yl-4} C112 {yl-10} 58 {yl-8} 16 {yl+4}" fill="none" stroke="#9c8a63" stroke-width="2" stroke-linecap="round" opacity=".7" stroke-dasharray="{70*w} 3 22 3 36 3"/>'
    g += '<path d="M-156 -22 h40" stroke="#b9954f" stroke-width="3.4" stroke-linecap="round" opacity=".8"/><path d="M156 -22 h-40" stroke="#b9954f" stroke-width="3.4" stroke-linecap="round" opacity=".8"/>'
    # 가운데 접힘
    g += '<path d="M0 -14 L0 94" stroke="#7a6a48" stroke-width="2" opacity=".5"/><rect x="-14" y="-18" width="28" height="112" fill="#000" opacity=".06"/>'
    # 책갈피 리본
    g += f'<path d="M-5 96 L-9 150 L-1 140 L7 152 L5 96 Z" fill="{ribbon}"/><path d="M5 96 L7 152 L-1 140 Z" fill="#000" opacity=".15"/>'
    g += '</g>'
    return g

def left_text():
    return ('<rect x="40" y="46" width="152" height="40" rx="20" fill="none" stroke="#e5fff3" stroke-width="2.4"/>'
            '<text x="116" y="73" font-size="19" font-weight="800" fill="#fff" text-anchor="middle" letter-spacing="1.5">ONE WORD</text>'
            '<text x="40" y="170" font-size="66" font-weight="900" fill="#fff"><tspan fill="#3ee7a8">하나의</tspan> 말씀</text>'
            '<text x="40" y="236" font-size="26" font-weight="700" fill="#fff">교회도 가정도, <tspan fill="#3ee7a8">같은 말씀으로</tspan></text>')

def bg(uid, c1='#04241c', c2='#0c4a3a'):
    o = f'<defs><radialGradient id="bg{uid}" cx=".72" cy=".62" r=".85"><stop offset="0" stop-color="{c2}"/><stop offset="1" stop-color="{c1}"/></radialGradient>' + halo_def('hc' + uid, '#ffe6a0', .6) + halo_def('hh' + uid, '#ffe6a0', .6) + '</defs>'
    o += f'<rect width="960" height="540" fill="url(#bg{uid})"/>'
    for x in range(0, 960, 48):
        o += f'<line x1="{x}" y1="0" x2="{x}" y2="540" stroke="#1f7a5e" stroke-width="1" opacity=".13"/>'
    for y in range(0, 540, 48):
        o += f'<line x1="0" y1="{y}" x2="960" y2="{y}" stroke="#1f7a5e" stroke-width="1" opacity=".13"/>'
    return o

# ---- 시안 1: 입체 성경 + 빛의 곡선이 교회 · 가정으로 ----
def v1():
    o = [bg('1')]
    o.append('<circle cx="716" cy="380" r="240" fill="url(#hc1)" opacity=".55"/>')
    o.append(left_text())
    o.append(church(610, 232, 0.5, '#e8e1cf', '#bdb59f', '#3b4a63', '#27324a', '#ffd98a', uid='c1', halo=False))
    o.append(house(850, 232, 0.62, '#efe6d2', '#c3b9a2', '#6b3b2c', '#4c281d', '#ffd98a', uid='h1', halo=False))
    o.append('<path d="M690 312 C662 282 640 266 618 246" fill="none" stroke="#bff5dd" stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round"/><path d="M750 312 C796 284 834 268 846 248" fill="none" stroke="#bff5dd" stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round"/>')
    o.append('<path d="M690 312 C662 282 640 266 618 246" fill="none" stroke="#6ee7b7" stroke-width="14" opacity=".18" stroke-linecap="round"/><path d="M750 312 C796 284 834 268 846 248" fill="none" stroke="#6ee7b7" stroke-width="14" opacity=".18" stroke-linecap="round"/>')
    o.append(book(716, 352, 0.96, uid='1'))
    return ''.join(o)

# ---- 시안 2: 책에서 글자가 솟아올라 흩날림 ----
def v2():
    o = [bg('2', '#04241c', '#0e5a44')]
    o.append('<defs><linearGradient id="bm2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#9ff5d3" stop-opacity=".6"/><stop offset="1" stop-color="#9ff5d3" stop-opacity="0"/></linearGradient></defs>')
    o.append('<polygon points="620,390 810,390 900,40 560,40" fill="url(#bm2)" opacity=".5"/>')
    o.append(left_text())
    o.append(church(590, 190, 0.42, '#e8e1cf', '#bdb59f', '#3b4a63', '#27324a', '#ffd98a', uid='c2', halo=False))
    o.append(house(880, 196, 0.52, '#efe6d2', '#c3b9a2', '#6b3b2c', '#4c281d', '#ffd98a', uid='h2', halo=False))
    r = random.Random(11)
    words = ['말씀', '빛', '길', '진리', '생명', '사랑', '소망', '평안', '은혜', '믿음']
    slots = [(660,330),(740,318),(810,336),(700,286),(780,276),(850,292),(640,250),(720,236),(800,226),(870,240),(680,190),(760,176),(830,186),(700,130),(790,118),(860,140)]
    for i,(x,y) in enumerate(slots):
        t = (330 - y) / 220
        sz = 26 - t * 10
        op = 1 - t * .65
        o.append(f'<text x="{x+r.randint(-8,8)}" y="{y}" font-size="{sz:.0f}" font-weight="800" fill="#d9fff0" opacity="{op:.2f}" text-anchor="middle" transform="rotate({r.randint(-14,14)} {x} {y})">{words[i % len(words)]}</text>')
    for i in range(26):
        o.append(f'<circle cx="{r.uniform(580,900):.0f}" cy="{r.uniform(60,380):.0f}" r="{r.uniform(1,2.6):.1f}" fill="#fff6c8" opacity="{r.uniform(.3,.9):.2f}"/>')
    o.append(book(716, 392, 0.98, cover='#16342a', gold='#e8c77a', ribbon='#e0a63a', uid='2'))
    return ''.join(o)

# ---- 시안 3: 풍경 속 큰 성경(교회 · 가정이 양쪽에서 같은 책을 바라봄) ----
def v3():
    o = [bg('3', '#031d17', '#10503e')]
    # 햇살 부채
    for a in range(-70, 71, 14):
        x2 = 724 + 600 * math.sin(math.radians(a)); y2 = 330 - 600 * math.cos(math.radians(a))
        o.append(f'<polygon points="724,330 {x2-26:.0f},{y2:.0f} {x2+26:.0f},{y2:.0f}" fill="#d9fff0" opacity=".07"/>')
    o.append(left_text())
    o.append('<path d="M470 400 C560 372 640 384 730 396 C830 408 900 380 960 372 L960 540 L470 540 Z" fill="#0c3b2e"/>')
    o.append('<path d="M470 400 C560 372 640 384 730 396 C830 408 900 380 960 372" fill="none" stroke="#3fd1a0" stroke-width="2" opacity=".5"/>')
    o.append(tree(480, 414, .7, '#0b4a38', '#06281f', '#1c1410'))
    o.append(church(530, 404, 0.6, '#e8e1cf', '#bdb59f', '#3b4a63', '#27324a', '#ffd98a', uid='c3', halo=False))
    o.append(house(910, 396, 0.7, '#efe6d2', '#c3b9a2', '#6b3b2c', '#4c281d', '#ffd98a', uid='h3', halo=False))
    o.append('<circle cx="724" cy="380" r="150" fill="url(#hc3)" opacity=".6"/>')
    o.append(book(724, 404, 0.62, cover='#4a2a1a', gold='#f0cf86', uid='3', tilt=-2))
    for x, y in [(650, 300), (810, 292), (700, 260), (770, 250), (730, 220)]:
        o.append(f'<circle cx="{x}" cy="{y}" r="3" fill="#fff6c8" opacity=".85"/><circle cx="{x}" cy="{y}" r="9" fill="#fff6c8" opacity=".18"/>')
    return ''.join(o)

TITLES = [('시안 1 · 입체 성경 + 빛의 곡선', '가죽 표지 · 쪽 두께 · 금박 · 책갈피 리본이 있는 입체 책. 빛줄기가 교회와 가정으로 이어짐'),
          ('시안 2 · 말씀이 솟아오르는 책', '책에서 「말씀 · 빛 · 길 · 진리」 같은 글자가 빛기둥을 타고 솟아 흩날림(글자가 날아가는 연출과 잘 맞음)'),
          ('시안 3 · 풍경 속 큰 성경', '교회와 가정이 지평선 양쪽에서 같은 책을 바라보는 구도. 햇살이 부채꼴로 퍼짐 (P1 풍경 시안과 이어짐)')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">P2 「하나의 말씀」 · 펼친 책 시안 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">왼쪽 글자는 기존과 같고, 오른쪽 그림만 다릅니다 · 이모지 없음 · v1</text>')
for i, (fn, (t, sub)) in enumerate(zip([v1, v2, v3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
