# -*- coding: utf-8 -*-
# 「응원 한 통이 모임 전체로」(추상 · 별이 번진다) 시안 3종(P2 풍): 동심원 번짐 · 폰에서 퍼지는 물결 · 릴레이 전달. 이모지 · 점수 없음.
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_s9_link.py'), encoding='utf-8').read().split('\nTITLES = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_s9_link.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]
exec(src, g)
bg, T, av, MINT, church_node, pill = (g[k] for k in ('bg', 'T', 'av', 'MINT', 'church_node', 'pill'))

def star(x, y, r, fill='#ffd95a'):
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5; rr = r if i % 2 == 0 else r * .45
        pts.append(f'{x + rr*math.cos(a):.1f},{y + rr*math.sin(a):.1f}')
    return f'<circle cx="{x}" cy="{y}" r="{r*1.9}" fill="#ffd95a" opacity=".16"/><polygon points="{" ".join(pts)}" fill="{fill}" stroke="#fff3b8" stroke-width="2" stroke-linejoin="round"/>'

def left(sub):
    return ('<rect x="40" y="46" width="152" height="40" rx="20" fill="none" stroke="#e5fff3" stroke-width="2.4"/>'
            '<text x="116" y="73" font-size="19" font-weight="800" fill="#fff" text-anchor="middle" letter-spacing="1.5">CHEER</text>'
            '<text x="40" y="160" font-size="52" font-weight="900" fill="#fff"><tspan fill="#3ee7a8">응원</tspan> 한 통이</text>'
            '<text x="40" y="224" font-size="52" font-weight="900" fill="#fff">모임 <tspan fill="#3ee7a8">전체로</tspan></text>'
            f'<text x="40" y="276" font-size="19" font-weight="800" fill="#ffe6a0">{sub}</text>')

def dline(x1, y1, x2, y2):
    return (f'<path d="M{x1} {y1} L{x2} {y2}" stroke="#6ee7b7" stroke-width="10" opacity=".14" stroke-linecap="round"/>'
            f'<path d="M{x1} {y1} L{x2} {y2}" stroke="#d9fff0" stroke-width="2.6" stroke-dasharray="2 9" stroke-linecap="round"/>')

# 시안 1: 동심원 — 별에서 가족 → 친구 → 부서로 번지고 바깥일수록 사람이 늘어남
def b1():
    o = [bg('1'), left('가족, 친구, 부서로 번져요')]
    cx, cy = 690, 275
    for r, op in ((205, .35), (140, .6), (75, .95)):
        o.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#6ee7b7" opacity="{op*.08:.3f}"/><circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="#6ee7b7" stroke-width="3" opacity="{op}"/>')
    o.append(star(cx, cy, 24))
    def ring(r, names, a0):
        s = ''
        for i, n in enumerate(names):
            a = math.radians(a0 + i * 360 / len(names))
            x, y = cx + r * math.cos(a), cy + r * math.sin(a)
            s += church_node(round(x), round(y), 26, 'r1') if n == '교회' else av(round(x), round(y), 26 if r < 200 else 28, n)
        return s
    o.append(ring(75, ['엄마', '동생'], -160)); o.append(ring(140, ['친구', '유년부', '청소년'], -70)); o.append(ring(205, ['청년', '할머니', '아빠', '교회'], -110))
    for r, t, ang in ((75, '가족', 90), (140, '친구', 105), (205, '부서', 125)):
        a = math.radians(ang); o.append(pill(round(cx + r * math.cos(a)), round(cy + r * math.sin(a)) + 6, t, 70))
    return ''.join(o)

# 시안 2: 폰에서 퍼지는 물결 — 응원 알림이 오른쪽으로 번짐
def b2():
    o = [bg('2'), left('한 사람에게 간 응원이 번져요')]
    px, py = 470, 300
    o.append(f'<g transform="translate({px},{py}) scale(.72)"><rect x="-82" y="-176" width="164" height="330" rx="22" fill="#10231d" stroke="#9fd5c1" stroke-width="3.5"/><rect x="-72" y="-160" width="144" height="298" rx="12" fill="#f4fff9"/><rect x="-72" y="-160" width="144" height="46" rx="12" fill="#0e5a44"/><rect x="-72" y="-126" width="144" height="12" fill="#0e5a44"/><text x="0" y="-132" font-size="15" font-weight="900" fill="#fff" text-anchor="middle">응원 도착</text>'
             '<rect x="-62" y="-100" width="124" height="64" rx="12" fill="#e6f8ef" stroke="#9fd5c1"/><text x="-8" y="-72" font-size="14" font-weight="900" fill="#0e5a44" text-anchor="middle">오늘도</text><text x="-8" y="-52" font-size="14" font-weight="900" fill="#0e5a44" text-anchor="middle">힘내요!</text></g>')
    o.append(f'<g transform="translate({px+34},{py-72})">{star(0, 0, 10)}</g>')
    o.append(av(px, py + 40, 34, '청년')); o.append(pill(px, py + 138, '응원 보낸 사람', 120))
    for r, op in ((120, .9), (200, .6), (280, .35)):
        o.append(f'<path d="M{px+60 + r*math.cos(math.radians(-55)):.0f} {py + r*math.sin(math.radians(-55)):.0f} A{r} {r} 0 0 1 {px+60 + r*math.cos(math.radians(55)):.0f} {py + r*math.sin(math.radians(55)):.0f}" fill="none" stroke="#6ee7b7" stroke-width="4" opacity="{op}" stroke-linecap="round"/>')
    o.append(av(640, 300, 30, '엄마')); o.append(pill(640, 352, '가족', 66))
    o.append(av(745, 190, 30, '친구')); o.append(pill(745, 242, '친구', 66))
    o.append(av(745, 420, 30, '유년부')); o.append(pill(745, 472, '가족', 66))
    o.append(church_node(860, 300, 34, 'r2')); o.append(pill(860, 360, '부서', 66))
    return ''.join(o)

# 시안 3: 릴레이 — 한 사람 → 가족 → 친구 → 부서, 별이 건너가며 사람이 늘어남
def b3():
    o = [bg('3'), left('한 사람에서 모두에게')]
    xs = [410, 575, 735, 875]; y = 330
    for a, b in zip(xs, xs[1:]):
        o.append(dline(a + 34, y, b - 34, y))
    for i, x in enumerate(xs[:-1]):
        o.append(f'<g transform="translate({(x + xs[i+1]) / 2 + (6 if i==2 else 0)},{y})">{star(0, 0, 11)}</g>')
    o.append(av(xs[0], y, 34, '나')); o.append(pill(xs[0], y + 62, '한 사람', 78))
    o.append(av(xs[1] - 28, y - 16, 26, '엄마')); o.append(av(xs[1] + 28, y + 14, 26, '동생')); o.append(pill(xs[1], y + 62, '가족', 66))
    o.append(av(xs[2] - 30, y - 28, 22, '친구')); o.append(av(xs[2] + 30, y - 28, 22, '유년부')); o.append(av(xs[2], y + 22, 22, '청소년')); o.append(pill(xs[2], y + 70, '친구', 66))
    o.append(church_node(xs[3], y, 44, 'r3')); o.append(pill(xs[3], y + 72, '부서', 66))
    o.append(f'<path d="M{xs[0]} {y-52} C{xs[0]} {y-150} {xs[3]} {y-150} {xs[3]} {y-62}" fill="none" stroke="#ffe6a0" stroke-width="2.4" stroke-dasharray="3 8" stroke-linecap="round" opacity=".75"/>')
    return ''.join(o)

TITLES = [('시안 1 · 별에서 번지는 세 겹의 원', '원래 구조(동심원)를 아바타로: 가운데 별에서 가족, 친구, 부서로 갈수록 사람이 늘어남'),
          ('시안 2 · 폰의 응원이 물결로', '폰에 도착한 응원 한 통이 물결처럼 퍼져 가족, 친구, 부서에게 닿음'),
          ('시안 3 · 별이 건너가는 릴레이', '한 사람에서 가족, 친구, 부서로 별이 건너가고, 칸마다 사람이 늘어남. 위의 점선 호는 전체로 이어짐')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">「응원 한 통이 모임 전체로」 · 시안 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">추상 · 별이 번진다 컷 · P2 풍 · 숫자 · 점수 없음 · 이모지 없음 · v1</text>')
for i, (fn, (t, sub)) in enumerate(zip([b1, b2, b3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
