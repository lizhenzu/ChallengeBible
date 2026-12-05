# -*- coding: utf-8 -*-
# S3 「도전!!! 성경말씀 · 하루에 하나씩, 함께」 슬로건 컷 시안 3종. 이모지 · 숫자 없음.
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_s11_cheer.py'), encoding='utf-8').read().split('\nTITLES = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_s11_cheer.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]; exec(src, g)
bg, av, pill, star = (g[k] for k in ('bg', 'av', 'pill', 'star'))
G = '#3af0a8'; EX = ['#1fae5b', '#6b9cff', '#ff6fae']
def title(x, y, s, anchor='middle'):
    ex = ''.join(f'<tspan fill="{c}">!</tspan>' for c in EX)
    return (f'<text x="{x}" y="{y}" font-size="{s}" font-weight="900" fill="#fff" text-anchor="{anchor}">도전{ex} <tspan fill="{G}" style="filter:drop-shadow(0 0 12px {G}88)">성경말씀</tspan></text>')
def sub(x, y, s=26, anchor='middle'):
    return f'<text x="{x}" y="{y}" font-size="{s}" font-weight="800" fill="#cfeee0" text-anchor="{anchor}">하루에 하나씩, 함께</text>'
def clover(cx, cy, r=1.0):
    P = 'M20 38C6 28 0 20 0 12C0 5 5 0 11 0C15 0 18 2 20 6C22 2 25 0 29 0C35 0 40 5 40 12C40 20 34 28 20 38Z'
    cols = ['#fd638d', '#33b26c', '#f89d26', '#3589f5']; pos = [('47 47', -45), ('53 47', 45), ('47 53', -135), ('53 53', 135)]
    s = r * 0.62
    o = f'<g transform="translate({cx-50*s:.1f} {cy-50*s:.1f}) scale({s:.3f})">'
    for (t, rot), c in zip(pos, cols):
        o += f'<g transform="translate({t}) rotate({rot}) scale(.95) translate(-20 -38)"><path d="{P}" fill="{c}"/><path d="M20 34C9 26 4 19 4 12C4 8 7 4 11 4" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round"/></g>'
    return o + '<path d="M49.5 50Q50 74 61 92" fill="none" stroke="#2fbf8f" stroke-width="3.4" stroke-linecap="round"/></g>'

def s1():  # 클로버가 피고 그 아래로 제목이 커지며 들어옴(파워줌 직전 프레임)
    o = [bg('1')]
    o.append(f'<circle cx="480" cy="160" r="120" fill="{G}" opacity=".12"/>' + clover(480, 160, 1.6))
    for k in range(12):
        a = math.radians(k * 30 + 8); o.append(f'<line x1="{480+math.cos(a)*92:.0f}" y1="{160+math.sin(a)*92:.0f}" x2="{480+math.cos(a)*112:.0f}" y2="{160+math.sin(a)*112:.0f}" stroke="#fff6c8" stroke-width="3" stroke-linecap="round" opacity=".5"/>')
    o.append(title(480, 360, 92)); o.append(sub(480, 430, 30))
    o.append(star(150, 120, 9)); o.append(star(830, 90, 8)); o.append(star(860, 300, 7))
    return ''.join(o)

def s2():  # 폰 앱 화면에서 제목이 화면 밖으로 튀어나오며 커짐(파워줌)
    o = [bg('2')]
    x, y, w, h = 600, 40, 260, 440
    o.append(f'<ellipse cx="{x+w/2}" cy="{y+h+8}" rx="120" ry="12" fill="#000" opacity=".45"/><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="38" fill="#1a1f23"/><rect x="{x+7}" y="{y+7}" width="{w-14}" height="{h-14}" rx="32" fill="#0e5a44"/><rect x="{x+w/2-30}" y="{y+18}" width="60" height="15" rx="8" fill="#000"/>')
    o.append(clover(x + w / 2, y + 150, .9)); o.append(title(x + w / 2, y + 250, 30)); o.append(sub(x + w / 2, y + 285, 15))
    for r_ in (200, 270, 340): o.append(f'<circle cx="{x+w/2}" cy="{y+250}" r="{r_}" fill="none" stroke="{G}" stroke-width="2" opacity="{.5-(r_-200)/400:.2f}"/>')
    o.append(title(40, 260, 70, 'start')); o.append(sub(44, 320, 28, 'start'))
    o.append(av(110, 440, 46, '나')); o.append(star(520, 100, 9)); o.append(star(900, 490, 8))
    return ''.join(o)

def s3():  # 제목 아래 세 사람, 느낌표 세 개 색 위에 한 명씩(하루에 하나씩, 함께)
    o = [bg('3'), title(480, 150, 84)]
    for i, (n, cx) in enumerate((('할머니', 240), ('엄마', 480), ('유년부', 720))):
        o.append(f'<rect x="{cx-6}" y="215" width="12" height="46" rx="6" fill="{EX[i]}"/><circle cx="{cx}" cy="282" r="7" fill="{EX[i]}"/>')
        o.append(f'<circle cx="{cx}" cy="360" r="62" fill="{EX[i]}" opacity=".25"/>' + av(cx, 360, 48, n))
    o.append(pill(480, 470, '하루에 하나씩, 함께', 230)); o.append(star(110, 130, 9)); o.append(star(860, 150, 8))
    return ''.join(o)

TITLES = [('시안 1 · 클로버가 피고 제목이 커짐', '클로버가 위에서 빛나고 아래에 제목이 들어옴(INTRO 클로버와 이어짐). 느낌표 세 개가 차례로 켜짐'),
          ('시안 2 · 폰에서 튀어나오는 제목', '폰 앱 화면의 제목이 물결과 함께 화면 밖으로 크게 튀어나옴(파워줌). 왼쪽에 큰 제목과 「나」'),
          ('시안 3 · 느낌표 하나에 한 사람', '느낌표 세 개 색 아래에 할머니 · 엄마 · 유년부가 한 명씩. 「하루에 하나씩, 함께」')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">S3 슬로건 컷 · 시안 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">문구는 원래 컷 그대로 「도전!!! 성경말씀 · 하루에 하나씩, 함께」 · 숫자 · 점수 없음 · 이모지 없음 · v1</text>')
for i, (fn, (t, sb)) in enumerate(zip([s1, s2, s3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sb}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
