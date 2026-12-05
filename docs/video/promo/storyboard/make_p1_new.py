# -*- coding: utf-8 -*-
# P1 「교회에서 배우고, 가정에서 잇습니다」 새 시안 3종(P2 풍): 씨앗→나무 · 등불 나눔 · 말씀 다리. 이모지 없음.
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_p1_alt.py'), encoding='utf-8').read().split('\nTITLES = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_p1_alt.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]
exec(src, g)
bg, T, av, left, c_, h_, MINT = (g[k] for k in ('bg', 'T', 'av', 'left', 'c_', 'h_', 'MINT'))

def ground(y): return f'<path d="M440 {y} H960" stroke="#3fd1a0" stroke-width="2.5" opacity=".7"/>'
def dots(x1, y1, x2, y2, bend=-30):
    mx, my = (x1+x2)/2, (y1+y2)/2 + bend
    d = f'M{x1} {y1} Q{mx} {my} {x2} {y2}'
    return (f'<path d="{d}" fill="none" stroke="#6ee7b7" stroke-width="10" opacity=".15" stroke-linecap="round"/>'
            f'<path d="{d}" fill="none" stroke="#d9fff0" stroke-width="2.6" stroke-dasharray="2 8" stroke-linecap="round"/>')
def pot(x, y, s=1):
    return f'<g transform="translate({x},{y}) scale({s})"><path d="M-22 -30 H22 L16 0 H-16 Z" fill="#b8643f"/><rect x="-25" y="-36" width="50" height="9" rx="3" fill="#cf7a52"/></g>'
def leafcard(x, y):
    return f'<g transform="translate({x},{y})"><rect x="-11" y="-8" width="22" height="16" rx="3" fill="#fffaf0" stroke="#e8c77a" stroke-width="1.5"/><rect x="-6" y="-3" width="12" height="2.6" rx="1.3" fill="{MINT}"/><rect x="-6" y="2" width="8" height="2.6" rx="1.3" fill="#9c8a63" opacity=".6"/></g>'

# 시안 1: 씨앗 → 새싹 → 나무
def n1():
    o = [bg('1'), left(), ground(400)]
    # 교회 + 씨앗
    o.append(c_(486, 400, .42, 'c1'))
    o.append('<circle cx="560" cy="346" r="26" fill="url(#g1)"/>')
    o.append(pot(560, 400)); o.append('<ellipse cx="560" cy="356" rx="8" ry="10" fill="#ffe6a0"/><ellipse cx="558" cy="353" rx="3" ry="4" fill="#fff"/>')
    o.append(T(523, 434, 0, '교회에서 심고', '#fff', 15))
    # 새싹
    o.append(pot(690, 400))
    o.append('<path d="M690 364 V326" stroke="#3ee7a8" stroke-width="4" stroke-linecap="round"/><path d="M690 340 C670 336 662 322 666 312 C680 314 690 326 690 340 Z" fill="#3ee7a8"/><path d="M690 332 C708 328 716 314 712 304 C698 306 690 318 690 332 Z" fill="#6ee7b7"/>')
    for i, d in enumerate('월화수목금토'):
        o.append(f'<circle cx="{640+i*20}" cy="286" r="9" fill="#fffaf0" opacity=".95"/><text x="{640+i*20}" y="290.5" font-size="11" font-weight="900" fill="#0e5a44" text-anchor="middle">{d}</text>')
    o.append(T(690, 434, 0, '날마다 물 주고', '#fff', 15))
    # 나무 + 가족
    o.append('<circle cx="860" cy="240" r="110" fill="url(#g1)" opacity=".6"/>')
    o.append('<path d="M852 400 L854 300 C846 282 826 272 812 268 M856 300 C866 280 886 270 902 266 M856 330 L858 290" stroke="#6b4a2e" stroke-width="12" fill="none" stroke-linecap="round"/>')
    for cx, cy, r, c in ((860, 230, 62, '#1f8a62'), (810, 256, 44, '#25996d'), (912, 256, 44, '#25996d'), (836, 196, 44, '#2fae7d'), (888, 196, 44, '#2fae7d'), (862, 176, 36, '#3ec08b')):
        o.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{c}"/>')
    for x, y in ((830, 210), (880, 186), (900, 250), (816, 262), (860, 240), (846, 168)):
        o.append(leafcard(x, y))
    o.append(av(816, 370, 24, '엄마')); o.append(av(900, 370, 24, '어린이'))
    o.append(T(858, 434, 0, '가정에서 자랍니다', '#fff', 15))
    o.append(dots(580, 330, 660, 330)); o.append(dots(718, 320, 790, 300))
    o.append(T(700, 488, 0, '말씀의 씨앗이, 가정에서 나무가 됩니다', '#ffe6a0', 18))
    return ''.join(o)

# 시안 2: 등불 나눔 — 교회의 불이 집집마다
def flame(x, y, s=1):
    return (f'<g transform="translate({x},{y}) scale({s})"><circle cx="0" cy="-6" r="22" fill="#ffe6a0" opacity=".25"/>'
            '<path d="M0 -22 C8 -12 9 -4 0 4 C-9 -4 -8 -12 0 -22 Z" fill="#ffc04a"/><path d="M0 -12 C4 -7 4 -2 0 2 C-4 -2 -4 -7 0 -12 Z" fill="#fff6c8"/></g>')
def lamp(x, y, s=1):
    return (f'<g transform="translate({x},{y}) scale({s})"><path d="M-18 0 C-18 -14 18 -14 18 0 C14 8 -14 8 -18 0 Z" fill="#e0a63a"/><path d="M14 -4 C26 -8 30 0 22 4" stroke="#e0a63a" stroke-width="4" fill="none"/>'
            '<rect x="-3" y="-16" width="6" height="6" fill="#6b4a2e"/></g>' + flame(x, y - 20, s))
def n2():
    o = [bg('2'), left(), ground(410)]
    o.append('<circle cx="510" cy="300" r="120" fill="url(#g2)" opacity=".8"/>')
    o.append(c_(510, 410, .66, 'c2'))
    o.append(flame(510, 238, 1.4))
    o.append(dots(536, 250, 650, 268, -40))
    o.append(av(660, 320, 32, '어린이')); o.append(lamp(712, 360, .9))
    xs = [770, 850, 925]
    for i, x in enumerate(xs):
        o.append(h_(x, 410, .55, f'h2{i}'))
        o.append(flame(x, 340, .9))
        o.append(dots(700, 318, x, 334, -50 - i * 10))
    o.append(T(510, 444, 0, '교회의 불', '#fff', 15)); o.append(T(850, 444, 0, '집집마다 켜진 불', '#fff', 15))
    o.append(T(700, 492, 0, '한 등불에서, 집집마다 불이 켜집니다', '#ffe6a0', 18))
    return ''.join(o)

# 시안 3: 말씀 다리 — 일주일의 판자
def n3():
    o = [bg('3'), left()]
    o.append('<defs><linearGradient id="wt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14735a"/><stop offset="1" stop-color="#04241c"/></linearGradient></defs>')
    o.append('<rect x="440" y="390" width="520" height="150" fill="url(#wt)" opacity=".7"/>')
    for k in range(4):
        o.append(f'<path d="M{560+k*20} {420+k*22} q20 -8 40 0 t40 0 t40 0 t40 0 t40 0" stroke="#6ee7b7" stroke-width="2" fill="none" opacity=".35"/>')
    o.append('<path d="M440 330 H548 L560 360 L534 540 H440 Z" fill="#0b3b2e" stroke="#3fd1a0" stroke-width="2"/>')
    o.append('<path d="M960 330 H852 L840 360 L866 540 H960 Z" fill="#0b3b2e" stroke="#3fd1a0" stroke-width="2"/>')
    o.append(c_(492, 330, .4, 'c3')); o.append(h_(906, 330, .58, 'h3'))
    # 다리
    x1, x2, y0, peak = 552, 848, 334, 64
    pts = []
    for i in range(7):
        t = (i + .5) / 7
        x = x1 + (x2 - x1) * t; y = y0 - 4 * peak * t * (1 - t)
        ang = math.degrees(math.atan2(-4 * peak * (1 - 2 * t), (x2 - x1)))
        pts.append((x, y, ang))
    o.append(f'<path d="M{x1} {y0} Q700 {y0-2*peak} {x2} {y0}" fill="none" stroke="#e8c77a" stroke-width="2" opacity=".6" transform="translate(0,16)"/>')
    for (x, y, a), d in zip(pts, '일월화수목금토'):
        fill = '#ffe6a0' if d == '일' else '#fffaf0'
        o.append(f'<g transform="translate({x:.1f},{y:.1f}) rotate({a:.1f})"><rect x="-19" y="-11" width="38" height="22" rx="4" fill="{fill}" stroke="#b9954f" stroke-width="2"/><text x="0" y="5" font-size="13" font-weight="900" fill="#0e5a44" text-anchor="middle">{d}</text></g>')
    o.append(av(700, 226, 30, '어린이'))
    o.append(f'<g transform="translate(742,230) rotate(-8)"><rect x="-16" y="-11" width="32" height="22" rx="4" fill="#fffaf0" stroke="#e8c77a" stroke-width="2"/><rect x="-9" y="-4" width="18" height="3" rx="1.5" fill="{MINT}"/><rect x="-9" y="2" width="12" height="3" rx="1.5" fill="#9c8a63" opacity=".6"/></g>')
    o.append(T(494, 372, 0, '교회에서 배우고', '#fff', 14)); o.append(T(906, 372, 0, '가정에서 잇고', '#fff', 14))
    o.append(T(700, 496, 0, '일주일, 말씀으로 놓는 다리', '#ffe6a0', 18))
    return ''.join(o)

TITLES = [('시안 1 · 씨앗 → 새싹 → 나무', '교회에서 말씀 씨앗을 심고, 한 주 동안 물을 주어, 가정에서 열매(말씀 카드)가 달린 나무로 자람'),
          ('시안 2 · 등불 나눔', '교회의 큰 불을 아이가 등잔에 옮겨 담아, 집집마다 불이 켜짐 (빛이 퍼지는 연출과 잘 맞음)'),
          ('시안 3 · 말씀 다리', '교회 언덕과 가정 언덕 사이에 「일 · 월 · 화 · 수 · 목 · 금 · 토」 판자로 놓인 다리를 아이가 말씀 카드를 들고 건넘')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">P1 「교회에서 배우고, 가정에서 잇습니다」 · 새 시안 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">P2(하나의 말씀)와 같은 풍 · 이모지 없음 · v3</text>')
for i, (fn, (t, sub)) in enumerate(zip([n1, n2, n3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
