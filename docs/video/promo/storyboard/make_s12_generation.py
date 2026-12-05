# -*- coding: utf-8 -*-
# 「영아부부터 장년부까지 누구나, 함께」(세대 행진) 시안 3종(P2 풍): 계단 행진 · 교회를 둘러싼 아치 · 둥글게 둘러선 원. 이모지 · 점수 없음.
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_s11_cheer.py'), encoding='utf-8').read().split('\nTITLES = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_s11_cheer.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]
exec(src, g)
bg, T, av, church_node, pill, star = (g[k] for k in ('bg', 'T', 'av', 'church_node', 'pill', 'star'))
PEOPLE = [('영아부', '영아부'), ('유아부', '유아부'), ('유치부', '유치부'), ('유년부', '유년부'), ('초등부', '초등부'), ('청소년', '중등부'), ('나', '고등부'), ('청년', '청년부'), ('아빠', '장년부')]

def title(x, y1, y2, anchor='middle', s1=34, s2=44):
    return (f'<text x="{x}" y="{y1}" font-size="{s1}" font-weight="900" fill="#fff" text-anchor="{anchor}">영아부부터 장년부까지</text>'
            f'<text x="{x}" y="{y2}" font-size="{s2}" font-weight="900" fill="#ffd95a" text-anchor="{anchor}">누구나, 함께</text>')

# 시안 1: 계단 행진 — 어린 부서부터 한 칸씩 올라가며 한 줄로
def g1():
    o = [bg('1'), title(480, 84, 140)]
    o.append('<defs><linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2fae7d"/><stop offset="1" stop-color="#0b3b2e"/></linearGradient></defs>')
    for i, (n, lab) in enumerate(PEOPLE):
        x = 80 + i * 100; y = 395 - i * 20
        o.append(f'<rect x="{x-48}" y="{y+40}" width="98" height="{540-y-40}" fill="url(#gs)" stroke="#9fd5c1" stroke-width="2" opacity="{.5+i*.05:.2f}"/>')
        o.append(av(x, y, 34 if i else 30, n)); o.append(pill(x, y + 68, lab, 80))
    o.append('<text x="480" y="210" font-size="19" font-weight="800" fill="#bff5dd" text-anchor="middle">한 칸씩 올라가며, 모두 같은 길 위에</text>')
    return ''.join(o)

# 시안 2: 아치 — 교회를 둘러싸고 아홉 부서가 무지개처럼
def g2():
    o = [bg('2')]
    cx, cy, R = 480, 470, 300
    o.append(f'<path d="M{cx-R} {cy} A{R} {R} 0 0 1 {cx+R} {cy}" fill="none" stroke="#6ee7b7" stroke-width="12" opacity=".14" stroke-linecap="round"/><path d="M{cx-R} {cy} A{R} {R} 0 0 1 {cx+R} {cy}" fill="none" stroke="#d9fff0" stroke-width="2.6" stroke-dasharray="2 9" stroke-linecap="round"/>')
    for i, (n, lab) in enumerate(PEOPLE):
        a = math.radians(180 - i * 22.5 - 0)
        x, y = cx + R * math.cos(a), cy - R * math.sin(a)
        o.append(av(round(x), round(y), 34 if i else 30, n))
        lx, ly = cx + (R + 58) * math.cos(a), cy - (R + 58) * math.sin(a)
        o.append(pill(round(lx), round(ly) + 4, lab, 72))
    o.append(title(480, 270, 322, s1=30, s2=40))
    o.append(church_node(480, 408, 46, 'g2')); o.append(pill(480, 478, '우리 교회', 96))
    return ''.join(o)

# 시안 3: 둥글게 — 부서가 둘러서서 한 원을 만듦
def g3():
    o = [bg('3'), title(40, 150, 210, 'start', 40, 52)]
    o.append('<rect x="40" y="46" width="152" height="40" rx="20" fill="none" stroke="#e5fff3" stroke-width="2.4"/><text x="116" y="73" font-size="19" font-weight="800" fill="#fff" text-anchor="middle" letter-spacing="1.5">TOGETHER</text>')
    o.append('<text x="40" y="262" font-size="19" font-weight="800" fill="#ffe6a0">둥글게 둘러서서, 모두 한 원으로</text>')
    cx, cy, R = 690, 276, 150
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="#6ee7b7" opacity=".06"/><circle cx="{cx}" cy="{cy}" r="{R}" fill="none" stroke="#6ee7b7" stroke-width="10" opacity=".16"/><circle cx="{cx}" cy="{cy}" r="{R}" fill="none" stroke="#d9fff0" stroke-width="2.6" stroke-dasharray="2 9"/>')
    for i, (n, lab) in enumerate(PEOPLE):
        a = math.radians(-90 + i * 40)
        x, y = cx + R * math.cos(a), cy + R * math.sin(a)
        o.append(av(round(x), round(y), 33, n))
        lx, ly = cx + (R + 56) * math.cos(a), cy + (R + 56) * math.sin(a)
        o.append(pill(round(lx), round(ly) + 4, lab, 68))
    o.append(star(cx, cy, 20))
    return ''.join(o)

TITLES = [('시안 1 · 계단 행진', '아홉 부서가 한 칸씩 올라가는 계단 위에 한 줄로 섬 (원래 컷의 한 줄을 입체로)'),
          ('시안 2 · 교회를 두른 아치', '교회를 가운데 두고 영아부에서 장년부까지 무지개 아치로 둘러섬. 문구는 아치 안쪽'),
          ('시안 3 · 둥글게 둘러선 원', '아홉 부서가 둥글게 손잡은 듯 한 원을 만들고 가운데 별. 문구는 왼쪽')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">「영아부부터 장년부까지, 누구나 함께」 · 시안 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">세대 행진 컷 · P2 풍 · 새 사진(영아부 · 유아부 · 유치부 · 유년부 · 초등부) 사용, 영아 · 어린이 사진 뺌 · 숫자 · 점수 없음 · v2</text>')
for i, (fn, (t, sub)) in enumerate(zip([g1, g2, g3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
