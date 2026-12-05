# -*- coding: utf-8 -*-
# 첫 화면 INTRO(네잎 클로버 + 잠실새내교회) 시안 3종. 이모지 · 점수 없음.
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_s11_cheer.py'), encoding='utf-8').read().split('\nTITLES = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_s11_cheer.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]; exec(src, g)
bg, av, star = (g[k] for k in ('bg', 'av', 'star'))
COL = {'TL': '#ec4899', 'TR': '#22c55e', 'BL': '#f97316', 'BR': '#3b82f6'}
ANG = {'TL': -135, 'TR': -45, 'BL': 135, 'BR': 45}
HEART = 'M0 30 C-46 -4 -32 -42 0 -18 C32 -42 46 -4 0 30 Z'
def leaf_pos(cx, cy, s, k):
    a = math.radians(ANG[k]); d = 30 * s + 3 * s
    return cx + d * math.cos(a), cy + d * math.sin(a), ANG[k] + 90
def clover(cx, cy, s=2.0, stem='#16a34a', opacity=1.0, shadow=True):
    o = ''
    if shadow: o += f'<ellipse cx="{cx+6*s}" cy="{cy+82*s}" rx="{44*s}" ry="{6*s}" fill="#000" opacity=".14"/>'
    for k in ('TL', 'TR', 'BL', 'BR'):
        x, y, r = leaf_pos(cx, cy, s, k)
        o += f'<path d="{HEART}" transform="translate({x:.1f},{y:.1f}) rotate({r}) scale({s})" fill="{COL[k]}" opacity="{opacity}"/>'
    o += f'<path d="M{cx+2*s} {cy+6*s} Q{cx+4*s} {cy+40*s} {cx+24*s} {cy+78*s}" fill="none" stroke="{stem}" stroke-width="{3.6*s}" stroke-linecap="round"/>'
    return o
def name(x, y, fs=40, fill='#15803d', extra=''):
    return f'<text x="{x}" y="{y}" font-size="{fs}" font-weight="900" fill="{fill}" text-anchor="middle" letter-spacing="2" {extra}>잠실새내교회</text>'

def i1():  # 원래 느낌: 흰 배경, 잎이 차례로 피어남(연한 잔상)
    o = ['<rect width="960" height="540" fill="#ffffff"/><rect y="380" width="960" height="160" fill="#f6fbf8"/>']
    o.append(clover(480, 185, 1.7))
    o.append(name(480, 372, 40))
    o.append('<text x="480" y="470" font-size="15" font-weight="800" fill="#9bb5a8" text-anchor="middle">① 잎 4장이 차례로 피어나고 ② 교회 이름이 올라옴</text>')
    return ''.join(o)
def i2():  # 영상 풍: 어두운 초록 배경, 빛나는 클로버
    o = [bg('2')]
    o.append('<circle cx="480" cy="230" r="190" fill="url(#g2)" opacity=".9"/><circle cx="480" cy="230" r="150" fill="#3ee7a8" opacity=".06"/>')
    o.append(clover(480, 190, 1.9, '#3ee7a8', 1.0, False))
    for x, y, s in ((300, 110, 8), (660, 120, 10), (330, 330, 7), (640, 320, 8)): o.append(star(x, y, s))
    o.append(name(480, 396, 42, '#ffffff', 'style="filter:drop-shadow(0 0 14px #3ee7a8aa)"'))
    o.append('<rect x="410" y="418" width="140" height="3" rx="2" fill="#3ee7a8" opacity=".8"/>')
    return ''.join(o)
def i3():  # 네 잎이 사람을 품음: 부모님 · 친구 · 아이 · 교사
    o = [bg('3')]
    s = 2.4; cx, cy = 480, 190
    o.append(f'<circle cx="{cx}" cy="{cy}" r="170" fill="url(#g3)" opacity=".7"/>')
    o.append(clover(cx, cy, s, '#6ee7b7', 1.0, False))
    for k, who in (('TL', '엄마'), ('TR', '친구'), ('BL', '유년부'), ('BR', '청년')):
        x, y, _ = leaf_pos(cx, cy, s, k); x += (10 if x > cx else -10); y += (6 if y > cy else -6) * .0
        o.append(av(round(x), round(y - 4), 24, who))
    o.append(name(480, 430, 42, '#ffffff', 'style="filter:drop-shadow(0 0 14px #3ee7a8aa)"'))
    o.append('<text x="480" y="472" font-size="15" font-weight="800" fill="#bff5dd" text-anchor="middle">부모님 · 친구 · 아이 · 교사, 네 잎이 한 클로버</text>')
    return ''.join(o)
TITLES = [('시안 1 · 흰 배경 그대로, 잎이 피어남', '보내 주신 화면 그대로(흰 배경 + 클로버 + 교회 이름). 점 세 개만 뺌'),
          ('시안 2 · 영상 풍 어두운 초록 + 빛나는 클로버', '다음 컷들(어두운 초록)과 이어지게 배경을 맞춤. 클로버가 빛나고 이름이 켜짐'),
          ('시안 3 · 네 잎에 사람을 품음', '잎마다 부모님 · 친구 · 아이 · 교사 얼굴. 원본 그림에 얼굴을 더한 안')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">첫 화면 INTRO · 시안 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">네잎 클로버(분홍 · 초록 · 주황 · 파랑) + 잠실새내교회 · 점 세 개 뺌 · 숫자 · 이모지 없음 · v1</text>')
for i, (fn, (t, sub)) in enumerate(zip([i1, i2, i3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
