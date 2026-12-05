# -*- coding: utf-8 -*-
# P3 「하나의 팀」 v2: 시안 1(돌아가는 고리) + 가운데 핸드폰 + 3/3 한 팀 완료. 이모지 없음.
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_p3_team.py'), encoding='utf-8').read().split('\nTITLES = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_p3_team.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]
exec(src, g)
bg, T, av, MINT, left, bub = (g[k] for k in ('bg', 'T', 'av', 'MINT', 'left', 'bub'))

def phone(cx, cy, s):
    return (f'<g transform="translate({cx},{cy}) scale({s})"><rect x="-82" y="-176" width="164" height="330" rx="22" fill="#10231d" stroke="#9fd5c1" stroke-width="3.5"/><rect x="-72" y="-160" width="144" height="298" rx="12" fill="#f4fff9"/>'
            '<rect x="-72" y="-160" width="144" height="46" rx="12" fill="#0e5a44"/><rect x="-72" y="-126" width="144" height="12" fill="#0e5a44"/>'
            '<text x="0" y="-140" font-size="14" font-weight="900" fill="#fff" text-anchor="middle">우리 팀</text><text x="0" y="-122" font-size="10" fill="#bff5dd" text-anchor="middle">3명 · 오늘의 말씀</text>'
            + bub(-70, '청년', '말씀 올렸어요') + bub(-8, '엄마', '함께 읽었어요', True) + bub(54, '어린이', '다 했어요!', True)
            + f'<rect x="-56" y="100" width="112" height="9" rx="4.5" fill="#d6ece3"/><rect x="-56" y="100" width="112" height="9" rx="4.5" fill="{MINT}"/>'
            '<text x="0" y="126" font-size="11" font-weight="900" fill="#0e5a44" text-anchor="middle">오늘 3 / 3 완료</text></g>')

def badge(x, y, s=1, text=True, uid='g1'):
    o = (f'<g transform="translate({x},{y}) scale({s})"><circle r="68" fill="url(#{uid})"/><circle r="46" fill="#0e5a44" stroke="#3ee7a8" stroke-width="5"/>'
         '<text x="0" y="-2" font-size="30" font-weight="900" fill="#fff" text-anchor="middle">3/3</text><text x="0" y="22" font-size="13" font-weight="800" fill="#bff5dd" text-anchor="middle">한 팀 완료</text></g>')
    if text:
        o += T(x, y + 84 * s, 0, '서로 응원하며', '#ffe6a0', 15) + T(x, y + 106 * s, 0, '함께 완성해요', '#ffe6a0', 15)
    return o

def ring(cx, cy, R, ar=34, label_r=44, lab_sz=15):
    o = []
    P = lambda a, r=R: (cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a)))
    segs = [(-114, -186, '소식을 전하고', (-150, 'end')), (126, 54, '함께 읽고', (90, 'middle')), (6, -66, '응원해요', (-30, 'start'))]
    for a1, a2, lab, (am, anc) in segs:
        x1, y1 = P(a1); x2, y2 = P(a2)
        o.append(f'<path d="M{x1:.1f} {y1:.1f} A{R} {R} 0 0 0 {x2:.1f} {y2:.1f}" fill="none" stroke="#6ee7b7" stroke-width="12" opacity=".18" stroke-linecap="round"/>'
                 f'<path d="M{x1:.1f} {y1:.1f} A{R} {R} 0 0 0 {x2:.1f} {y2:.1f}" fill="none" stroke="#d9fff0" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>')
        tx, ty = math.sin(math.radians(a2)), -math.cos(math.radians(a2)); nx, ny = -ty, tx
        o.append(f'<polygon points="{x2+tx*12:.1f},{y2+ty*12:.1f} {x2+nx*8:.1f},{y2+ny*8:.1f} {x2-nx*8:.1f},{y2-ny*8:.1f}" fill="#3ee7a8"/>')
        lx, ly = P(am, R + label_r)
        o.append(f'<text x="{lx:.0f}" y="{ly+5:.0f}" font-size="{lab_sz}" font-weight="800" fill="#ffe6a0" text-anchor="{anc}">{lab}</text>')
    for a, n, lab in ((-90, '청년', '교사'), (150, '엄마', '부모님'), (30, '어린이', '아이')):
        x, y = P(a)
        o.append(av(round(x), round(y), ar, n))
        ly = y - ar - 14 if a == -90 else y + ar + 26
        o.append(T(round(x), round(ly), 0, lab, '#fff', 17))
    return ''.join(o)

# 안 A: 고리 + 작은 핸드폰, 오른쪽에 3/3
def p_a():
    o = [bg('1'), left()]
    cx, cy = 640, 290
    o.append(f'<circle cx="{cx}" cy="{cy}" r="140" fill="url(#g1)" opacity=".7"/>')
    o.append(ring(cx, cy, 124, 32, 42, 14))
    o.append(phone(cx, cy + 6, .58))
    o.append(badge(884, 250, 1))
    o.append('<path d="M772 250 H826" stroke="#3ee7a8" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/><path d="M820 242 l10 8 l-10 8" stroke="#3ee7a8" stroke-width="3" fill="none" stroke-linecap="round"/>')
    return ''.join(o)

# 안 B: 큰 핸드폰 + 바깥 고리, 아래에 3/3 띠
def p_b():
    o = [bg('2'), left()]
    cx, cy = 690, 268
    o.append(f'<circle cx="{cx}" cy="{cy}" r="170" fill="url(#g2)" opacity=".6"/>')
    o.append(ring(cx, cy, 160, 32, 40, 14))
    o.append(phone(cx, cy + 8, .78))
    o.append(badge(76, 356, .5, False, 'g2'))
    o.append('<text x="118" y="352" font-size="17" font-weight="800" fill="#ffe6a0">서로 응원하며</text><text x="118" y="376" font-size="17" font-weight="800" fill="#ffe6a0">함께 완성해요</text>')
    return ''.join(o)

# 안 C: 핸드폰 위에 3/3 알림이 떠오름
def p_c():
    o = [bg('3'), left()]
    cx, cy = 690, 286
    o.append(f'<circle cx="{cx}" cy="{cy}" r="170" fill="url(#g3)" opacity=".6"/>')
    o.append(ring(cx, cy, 140, 32, 42, 14))
    o.append(phone(cx, cy + 4, .66))
    o.append(f'<g transform="translate(868,112)"><rect x="-66" y="-26" width="132" height="52" rx="14" fill="#fffaf0" stroke="#3ee7a8" stroke-width="3"/><circle cx="-38" cy="0" r="17" fill="#0e5a44"/><text x="-38" y="5" font-size="13" font-weight="900" fill="#fff" text-anchor="middle">3/3</text>'
             '<text x="14" y="-3" font-size="13" font-weight="900" fill="#0e5a44" text-anchor="middle">한 팀 완료</text><text x="14" y="14" font-size="10.5" font-weight="700" fill="#4c7d6b" text-anchor="middle">서로 응원해요</text></g>')
    o.append(T(690, 512, 0, '서로 응원하며 함께 완성해요', '#ffe6a0', 18))
    return ''.join(o)

TITLES = [('안 A · 고리 + 작은 핸드폰, 옆에 3/3', '고리 한가운데에 핸드폰(우리 팀 화면). 오른쪽에 「3/3 한 팀 완료 · 서로 응원하며 함께 완성해요」가 이어짐'),
          ('안 B · 큰 핸드폰 + 바깥 고리', '핸드폰을 크게 보여 주고 고리는 바깥에서 돎. 왼쪽 아래에 3/3 완료 문구'),
          ('안 C · 3/3 알림이 핸드폰 위로 떠오름', '핸드폰 화면에 「한 팀 완료」 알림이 팝업으로 뜨고, 아래에 응원 문구')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">P3 「하나의 팀」 · 고리 + 핸드폰 시안 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">시안 1(돌아가는 고리)을 바탕으로 가운데를 핸드폰으로 · 3/3 한 팀 완료 추가 · 이모지 없음 · v2</text>')
for i, (fn, (t, sub)) in enumerate(zip([p_a, p_b, p_c], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
