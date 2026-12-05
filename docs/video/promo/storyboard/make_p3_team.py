# -*- coding: utf-8 -*-
# P3 「하나의 팀」 시안 3종(P2 풍): 돌아가는 고리 · 같은 길 행진 · 팀 앱 화면. 이모지 없음.
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_p1_alt.py'), encoding='utf-8').read().split('\nTITLES = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_p1_alt.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]
exec(src, g)
bg, T, av, MINT = (g[k] for k in ('bg', 'T', 'av', 'MINT'))
import base64
def b64(n):
    n = dict(x.split('=') for x in os.environ.get('CB_SWAP', '').split(',') if x).get(n, n)
    return 'data:image/png;base64,' + base64.b64encode(open(os.path.join(HERE, 'chars', n + '.png'), 'rb').read()).decode()

def left():
    return ('<rect x="40" y="46" width="152" height="40" rx="20" fill="none" stroke="#e5fff3" stroke-width="2.4"/>'
            '<text x="116" y="73" font-size="19" font-weight="800" fill="#fff" text-anchor="middle" letter-spacing="1.5">ONE TEAM</text>'
            '<text x="40" y="170" font-size="66" font-weight="900" fill="#fff"><tspan fill="#3ee7a8">하나의</tspan> 팀</text>'
            '<text x="40" y="236" font-size="26" font-weight="700" fill="#fff">교사 · 부모 · 아이, <tspan fill="#3ee7a8">한 팀으로</tspan></text>')

def mini_book(cx, cy, s=1):
    return (f'<g transform="translate({cx},{cy}) scale({s})"><ellipse cx="0" cy="34" rx="70" ry="8" fill="#000" opacity=".3"/>'
            '<path d="M0 -14 C-20 -24 -52 -26 -68 -20 L-70 26 C-52 22 -20 26 0 34 Z" fill="#fffaf0"/><path d="M0 -14 C20 -24 52 -26 68 -20 L70 26 C52 22 20 26 0 34 Z" fill="#f2e7cd"/>'
            '<path d="M0 -14 V34" stroke="#7a6a48" stroke-width="2" opacity=".5"/>'
            + ''.join(f'<path d="M-60 {-8+i*8} h44" stroke="#9c8a63" stroke-width="2" opacity=".5"/><path d="M16 {-8+i*8} h44" stroke="#9c8a63" stroke-width="2" opacity=".5"/>' for i in range(4)) + '</g>')

# 시안 1: 돌아가는 고리 — 세 사람이 서로에게 이어 줌
def t1():
    o = [bg('1'), left()]
    cx, cy, R = 700, 282, 128
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{R+10}" fill="url(#g1)" opacity=".75"/>')
    o.append(mini_book(cx, cy - 6, .9))
    P = lambda a, r=R: (cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a)))
    segs = [(-114, -186, '소식을 전하고', (-150, 'end')), (126, 54, '함께 읽고', (90, 'middle')), (6, -66, '응원해요', (-30, 'start'))]
    for a1, a2, lab, (am, anc) in segs:
        x1, y1 = P(a1); x2, y2 = P(a2)
        o.append(f'<path d="M{x1:.1f} {y1:.1f} A{R} {R} 0 0 0 {x2:.1f} {y2:.1f}" fill="none" stroke="#6ee7b7" stroke-width="12" opacity=".18" stroke-linecap="round"/>'
                 f'<path d="M{x1:.1f} {y1:.1f} A{R} {R} 0 0 0 {x2:.1f} {y2:.1f}" fill="none" stroke="#d9fff0" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>')
        tx, ty = math.sin(math.radians(a2)), -math.cos(math.radians(a2)); nx, ny = -ty, tx
        o.append(f'<polygon points="{x2+tx*12:.1f},{y2+ty*12:.1f} {x2+nx*8:.1f},{y2+ny*8:.1f} {x2-nx*8:.1f},{y2-ny*8:.1f}" fill="#3ee7a8"/>')
        lx, ly = P(am, R + 44)
        o.append(f'<text x="{lx:.0f}" y="{ly+5:.0f}" font-size="15" font-weight="800" fill="#ffe6a0" text-anchor="{anc}">{lab}</text>')
    who = [(-90, '청년', '교사'), (150, '엄마', '부모님'), (30, '어린이', '아이')]
    for a, n, lab in who:
        x, y = P(a)
        o.append(av(round(x), round(y), 36, n))
        ly = y - 50 if a == -90 else y + 62
        o.append(T(round(x), round(ly), 0, lab, '#fff', 17))
    o.append(T(700, 512, 0, '세 사람이 돌아가며, 한 팀이 됩니다', '#ffe6a0', 18))
    return ''.join(o)

# 시안 2: 같은 길 행진 — 한 줄로 같은 방향
def t2():
    o = [bg('2'), left()]
    P0, P1, P2 = (470, 450), (700, 440), (850, 220)
    B = lambda t: ((1-t)**2*P0[0] + 2*(1-t)*t*P1[0] + t*t*P2[0], (1-t)**2*P0[1] + 2*(1-t)*t*P1[1] + t*t*P2[1])
    d = f'M{P0[0]} {P0[1]} Q{P1[0]} {P1[1]} {P2[0]} {P2[1]}'
    o.append(f'<path d="{d}" fill="none" stroke="#0b3b2e" stroke-width="46" stroke-linecap="round"/><path d="{d}" fill="none" stroke="#3fd1a0" stroke-width="3" stroke-dasharray="14 12" stroke-linecap="round" opacity=".8"/>')
    o.append('<circle cx="850" cy="150" r="90" fill="url(#g2)"/>')
    o.append(mini_book(850, 150, .85))
    for x, y in ((810, 80), (900, 96), (900, 190), (800, 130)):
        o.append(f'<circle cx="{x}" cy="{y}" r="3" fill="#fff6c8"/><circle cx="{x}" cy="{y}" r="9" fill="#fff6c8" opacity=".2"/>')
    pts = []
    for t, n, lab in ((.18, '어린이', '아이'), (.46, '엄마', '부모님'), (.74, '청년', '교사')):
        x, y = B(t); pts.append((x, y - 6))
    o.append('<path d="' + ' '.join(('M' if i == 0 else 'L') + f'{x:.0f} {y:.0f}' for i, (x, y) in enumerate(pts)) + '" fill="none" stroke="#ffe6a0" stroke-width="4" stroke-dasharray="1 8" stroke-linecap="round"/>')
    for (x, y), (n, lab) in zip(pts, (('어린이', '아이'), ('엄마', '부모님'), ('청년', '교사'))):
        o.append(av(round(x), round(y), 34, n)); o.append(T(round(x), round(y + 58), 0, lab, '#fff', 16))
    o.append(T(690, 516, 0, '같은 길을, 같은 걸음으로', '#ffe6a0', 18))
    return ''.join(o)

# 시안 3: 팀 앱 화면 — 세 사람의 한마디가 한 화면에
def bub(y, n, t, heart=False):
    s = f'<circle cx="-52" cy="{y}" r="15" fill="#fff"/><image href="{b64(n)}" x="-65" y="{y-13}" width="26" height="26"/><circle cx="-52" cy="{y}" r="15" fill="none" stroke="#9fd5c1" stroke-width="1.5"/>'
    s += f'<rect x="-32" y="{y-15}" width="98" height="30" rx="10" fill="#e9f8f1"/><text x="17" y="{y+4}" font-size="11.5" font-weight="800" fill="#0e5a44" text-anchor="middle">{t}</text>'
    if heart:
        s += f'<circle cx="62" cy="{y+14}" r="9" fill="#ff6f91"/><path d="M62 {y+19} l-5 -5 a3 3 0 0 1 5 -4 a3 3 0 0 1 5 4 Z" fill="#fff"/>'
    return s
def t3():
    o = [bg('3'), left()]
    px, py = 690, 270
    o.append(f'<g transform="translate({px},{py})"><rect x="-82" y="-176" width="164" height="330" rx="22" fill="#10231d" stroke="#9fd5c1" stroke-width="3"/><rect x="-72" y="-160" width="144" height="298" rx="12" fill="#f4fff9"/>'
             '<rect x="-72" y="-160" width="144" height="46" rx="12" fill="#0e5a44"/><rect x="-72" y="-126" width="144" height="12" fill="#0e5a44"/>'
             '<text x="0" y="-140" font-size="13" font-weight="900" fill="#fff" text-anchor="middle">우리 팀</text><text x="0" y="-122" font-size="10" fill="#bff5dd" text-anchor="middle">3명 · 오늘의 말씀</text>'
             + bub(-70, '청년', '말씀 올렸어요') + bub(-8, '엄마', '함께 읽었어요', True) + bub(54, '어린이', '다 했어요!', True)
             + f'<rect x="-56" y="100" width="112" height="9" rx="4.5" fill="#d6ece3"/><rect x="-56" y="100" width="112" height="9" rx="4.5" fill="{MINT}"/>'
             '<text x="0" y="126" font-size="11" font-weight="900" fill="#0e5a44" text-anchor="middle">오늘 3 / 3 완료</text></g>')
    for y, n, lab in ((160, '청년', '교사'), (270, '엄마', '부모님'), (380, '어린이', '아이')):
        o.append(av(520, y, 32, n)); o.append(T(520, y + 54, 0, lab, '#fff', 16))
    o.append('<path d="M556 160 Q590 160 612 200 M556 270 Q590 270 610 262 M556 380 Q590 380 612 324" fill="none" stroke="#d9fff0" stroke-width="2.6" stroke-dasharray="2 8" stroke-linecap="round"/>')
    o.append(f'<g transform="translate(870,230)"><circle r="68" fill="url(#g3)"/><circle r="46" fill="#0e5a44" stroke="#3ee7a8" stroke-width="5"/><text x="0" y="-2" font-size="30" font-weight="900" fill="#fff" text-anchor="middle">3/3</text><text x="0" y="22" font-size="13" font-weight="800" fill="#bff5dd" text-anchor="middle">한 팀 완료</text></g>')
    o.append(T(870, 330, 0, '서로 응원하며', '#ffe6a0', 15)); o.append(T(870, 352, 0, '함께 완성해요', '#ffe6a0', 15))
    o.append(T(690, 516, 0, '한 화면에서, 한 팀으로', '#ffe6a0', 18))
    return ''.join(o)

TITLES = [('시안 1 · 돌아가는 고리', '교사 → 부모님 → 아이 → 교사로 이어 주고 응원이 돌아오는 순환. 가운데 말씀 책 (원래 삼각형을 고리로 바꾼 안)'),
          ('시안 2 · 같은 길을 걷는 행진', '아이 · 부모님 · 교사가 한 줄로 같은 방향의 길을 걸어 말씀의 빛으로 향함. 서로 이어진 점선이 팀의 연결'),
          ('시안 3 · 팀 앱 화면', '교사 · 부모님 · 아이의 한마디가 한 화면에 모이고 「3/3 한 팀 완료」. 협업 · 소통 · 응원 장면과 이어짐')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">P3 「하나의 팀」 · 시안 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">P2(하나의 말씀)와 같은 풍 · 교사는 청년 아바타로 임시 표시 · 이모지 없음 · v1</text>')
for i, (fn, (t, sub)) in enumerate(zip([t1, t2, t3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
