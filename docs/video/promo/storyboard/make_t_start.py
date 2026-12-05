# -*- coding: utf-8 -*-
# 전환 컷 T(「그래서, 오늘부터 시작합니다」) 시안 3종: 첫 걸음 길 · 폰 바로가기 · 오늘 칸. 이모지 · 숫자 없음.
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_s11_cheer.py'), encoding='utf-8').read().split('\nTITLES = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_s11_cheer.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]; exec(src, g)
bg, av, pill, star = (g[k] for k in ('bg', 'av', 'pill', 'star'))
G = '#3af0a8'
def head(x=480, y1=92, y2=0, anchor='middle', s=46):
    return (f'<text x="{x}" y="{y1}" font-size="{s}" font-weight="900" fill="#fff" text-anchor="{anchor}">그래서, 오늘부터 <tspan fill="{G}" style="filter:drop-shadow(0 0 10px {G}88)">시작합니다</tspan></text>')
def clover(cx, cy, r=1.0):
    P = 'M20 38C6 28 0 20 0 12C0 5 5 0 11 0C15 0 18 2 20 6C22 2 25 0 29 0C35 0 40 5 40 12C40 20 34 28 20 38Z'
    cols = ['#fd638d', '#33b26c', '#f89d26', '#3589f5']; pos = [('47 47', -45), ('53 47', 45), ('47 53', -135), ('53 53', 135)]
    s = r * 0.62
    o = f'<g transform="translate({cx-50*s:.1f} {cy-50*s:.1f}) scale({s:.3f})">'
    for (t, rot), c in zip(pos, cols):
        o += f'<g transform="translate({t}) rotate({rot}) scale(.95) translate(-20 -38)"><path d="{P}" fill="{c}"/><path d="M20 34C9 26 4 19 4 12C4 8 7 4 11 4" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round"/></g>'
    return o + '<path d="M49.5 50Q50 74 61 92" fill="none" stroke="#2fbf8f" stroke-width="3.4" stroke-linecap="round"/></g>'

def k1():  # 첫 걸음: 새벽빛이 오는 길 위, 첫 발자국에 「나」
    o = [bg('1'), head(480, 80)]
    o.append(f'<ellipse cx="480" cy="330" rx="420" ry="150" fill="{G}" opacity=".12"/><ellipse cx="480" cy="330" rx="230" ry="80" fill="#fff6c8" opacity=".18"/>')
    o.append('<path d="M120 520 C300 420 420 440 480 330 C520 270 620 260 840 300" fill="none" stroke="#7fe3bd" stroke-width="10" stroke-linecap="round" stroke-dasharray="2 22" opacity=".75"/>')
    for i, (x, y) in enumerate(((190, 470), (290, 440), (380, 410), (450, 360), (540, 300), (650, 275), (760, 285))):
        a = 0.95 - i * .1
        o.append(f'<g transform="translate({x},{y})" opacity="{max(a,.3):.2f}"><ellipse cx="0" cy="0" rx="12" ry="18" fill="{G}"/><circle cx="-8" cy="-24" r="4" fill="{G}"/><circle cx="0" cy="-27" r="4" fill="{G}"/><circle cx="8" cy="-24" r="4" fill="{G}"/></g>')
    o.append(av(130, 440, 44, '나')); o.append(star(820, 230, 10)); o.append(star(300, 250, 8)); o.append(star(880, 420, 7))
    o.append(pill(480, 500, '오늘이 첫 걸음', 170))
    return ''.join(o)

def k2():  # 폰 홈 화면에 바로가기가 켜짐 (손가락이 누름)
    o = [bg('2'), '<text x="40" y="150" font-size="44" font-weight="900" fill="#fff">그래서, 오늘부터</text><text x="40" y="214" font-size="56" font-weight="900" fill="%s" style="filter:drop-shadow(0 0 10px %s88)">시작합니다</text>' % (G, G)]
    x, y, w, h = 520, 28, 290, 484
    o.append('<defs><linearGradient id="bz2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7b848b"/><stop offset=".2" stop-color="#2a2f33"/><stop offset=".55" stop-color="#0f1215"/><stop offset="1" stop-color="#5a6268"/></linearGradient></defs>')
    o.append(f'<ellipse cx="{x+w/2+8}" cy="{y+h+4}" rx="130" ry="14" fill="#000" opacity=".45"/><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="42" fill="url(#bz2)"/><rect x="{x+7}" y="{y+7}" width="{w-14}" height="{h-14}" rx="36" fill="#050607"/><rect x="{x+14}" y="{y+14}" width="{w-28}" height="{h-28}" rx="30" fill="#1b4a63"/><rect x="{x+w/2-34}" y="{y+22}" width="68" height="18" rx="9" fill="#000"/>')
    for r in range(3):
        for c in range(3):
            if (r, c) == (1, 1): continue
            o.append(f'<rect x="{x+44+c*72}" y="{y+90+r*100}" width="56" height="56" rx="14" fill="#fff" opacity=".18"/>')
    cx, cy = x + 44 + 72 + 28, y + 90 + 100 + 28
    o.append(f'<circle cx="{cx}" cy="{cy}" r="64" fill="{G}" opacity=".22"/><circle cx="{cx}" cy="{cy}" r="44" fill="{G}" opacity=".25"/><rect x="{cx-30}" y="{cy-30}" width="60" height="60" rx="16" fill="#0e2f26" stroke="{G}" stroke-width="3"/>' + clover(cx, cy, .62))
    o.append(f'<path d="M{cx+62} {cy+120} q-6 -40 6 -62 q10 -14 18 2 l2 24" fill="#f2c9a5" stroke="#c99a74" stroke-width="2"/>')
    o.append(f'<rect x="{x+44}" y="{y+h-90}" width="{w-88}" height="34" rx="17" fill="#fff" opacity=".2"/><text x="{x+w/2}" y="{y+h-67}" font-size="14" font-weight="800" fill="#fff" text-anchor="middle">폰에 바로가기</text>')
    o.append(av(110, 420, 54, '나')); o.append(star(480, 120, 9)); o.append(star(880, 90, 8))
    return ''.join(o)

def k3():  # 오늘 칸에 불이 켜지는 달력(숫자 없음)
    o = [bg('3'), head(480, 80)]
    x0, y0, cw, ch = 210, 150, 90, 66
    o.append(f'<rect x="{x0-24}" y="{y0-24}" width="{cw*7+48}" height="{ch*4+48}" rx="26" fill="#0b3328" stroke="#2f8a6c" stroke-width="3"/>')
    for r in range(4):
        for c in range(7):
            x, y = x0 + c * cw + 8, y0 + r * ch + 6
            if (r, c) == (2, 3):
                o.append(f'<rect x="{x-8}" y="{y-8}" width="{cw-8}" height="{ch-4}" rx="14" fill="{G}" opacity=".25"/>')
                o.append(f'<rect x="{x}" y="{y}" width="{cw-24}" height="{ch-20}" rx="12" fill="#0e4a38" stroke="{G}" stroke-width="4"/>')
                o.append(f'<path d="M{x+20} {y+24} l12 12 l24 -26" fill="none" stroke="{G}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>')
            else:
                dim = .35 if (r < 2 or (r == 2 and c < 3)) else .16
                o.append(f'<rect x="{x}" y="{y}" width="{cw-24}" height="{ch-20}" rx="12" fill="#fff" opacity="{dim}"/>')
    o.append(pill(480 + 5, 448, '오늘', 90)); o.append(av(840, 440, 40, '나'))
    o.append(star(150, 120, 9)); o.append(star(860, 130, 8))
    return ''.join(o)

TITLES = [('시안 1 · 첫 걸음의 길', '새벽빛이 오는 길 위로 발자국이 켜지고, 「나」가 출발선에 섬. 「오늘이 첫 걸음」'),
          ('시안 2 · 폰 바로가기가 켜짐', '폰 홈 화면에 클로버 바로가기가 빛남(S10 설치 단계와 이어짐). 왼쪽에 문구와 「나」'),
          ('시안 3 · 달력의 오늘 칸', '빈 달력에서 오늘 칸만 초록 테두리 + 체크. 날짜 숫자 없음')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">전환 컷 T · 시안 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">문구는 원래 컷 그대로 「그래서, 오늘부터 시작합니다」 · 숫자 · 점수 없음 · 이모지 없음 · v1</text>')
for i, (fn, (t, sub)) in enumerate(zip([k1, k2, k3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
