# -*- coding: utf-8 -*-
# 호기심 전환 컷 B0 — 또 다른 새 시안 3종(v3): 책에서 새는 빛 · 구름 사이 세 줄기 햇살 · 빠진 세 조각 퍼즐.
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_b0_v2.py'), encoding='utf-8').read().split('\ndef k1():')[0]
g = {'__file__': os.path.join(HERE, 'make_b0_v2.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]; exec(src, g)
bg, av, pill, star, head, q, lock, LAB, Y = (g[k] for k in ('bg', 'av', 'pill', 'star', 'head', 'q', 'lock', 'LAB', 'Y'))

def k1():  # 닫힌 책: 표지 틈에서 세 줄기 빛이 위로, 끝에 ?
    o = [bg('1'), head(480, 54, 104, 'middle', 30, 40)]
    o.append('<defs><linearGradient id="bm" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".9"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></linearGradient></defs>')
    for i, (x0, x1) in enumerate(((280, 190), (480, 480), (680, 770))):
        o.append(f'<path d="M{x0-26} 420 L{x0+26} 420 L{x1+60} 190 L{x1-60} 190Z" fill="url(#bm)"/>')
        o.append(q(x1, 262, .7) + pill(x1, 312, LAB[i], 120))
    # 책(닫힘): 윗면 · 책등 · 쪽
    o.append('<path d="M250 430 L710 430 L740 520 L220 520Z" fill="#f4e6c0" stroke="#c9a85c" stroke-width="4"/><path d="M220 520 L740 520 L740 538 L220 538Z" fill="#8a5a2b"/>')
    o.append('<rect x="250" y="420" width="460" height="14" rx="4" fill="#ffe9a0"/>')
    o.append('<path d="M250 436 L710 436" stroke="#e0b94a" stroke-width="3"/><path d="M262 450 L698 450 M270 464 L690 464 M278 478 L682 478" stroke="#d6bd85" stroke-width="2"/>')
    o.append(av(860, 470, 34, '나')); o.append(star(80, 120, 9)); o.append(star(890, 110, 8))
    return ''.join(o)

def k2():  # 구름이 걷히며 세 줄기 햇살, 닿는 자리마다 ?
    o = [bg('2')]
    o.append('<defs><linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0" stop-opacity=".85"/><stop offset="1" stop-color="#fff3b0" stop-opacity=".05"/></linearGradient><radialGradient id="cl" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#5f8f86"/><stop offset="1" stop-color="#2d5a52"/></radialGradient></defs>')
    for x0, x1 in ((420, 190), (480, 480), (540, 770)):
        o.append(f'<path d="M{x0-28} 110 L{x0+28} 110 L{x1+85} 470 L{x1-85} 470Z" fill="url(#sun)"/>')
    o.append('<g fill="url(#cl)"><ellipse cx="130" cy="70" rx="190" ry="70"/><ellipse cx="330" cy="40" rx="170" ry="62"/><ellipse cx="480" cy="86" rx="140" ry="40" opacity=".0"/><ellipse cx="640" cy="40" rx="170" ry="62"/><ellipse cx="840" cy="70" rx="190" ry="70"/><ellipse cx="260" cy="110" rx="140" ry="40"/><ellipse cx="700" cy="110" rx="140" ry="40"/></g>')
    o.append('<rect x="0" y="0" width="960" height="132" fill="#06201a" opacity=".62"/>')
    o.append('<text x="480" y="62" font-size="32" font-weight="900" fill="#fff" text-anchor="middle">그런데, 이 도전의 진짜 힘은</text><text x="480" y="112" font-size="44" font-weight="900" fill="%s" text-anchor="middle" style="filter:drop-shadow(0 0 12px #ffd95a88)">따로 있어요.</text>' % Y)
    for i, x in enumerate((190, 480, 770)):
        o.append(f'<ellipse cx="{x}" cy="440" rx="95" ry="24" fill="#fff3b0" opacity=".45"/><ellipse cx="{x}" cy="440" rx="60" ry="14" fill="#fffbe0" opacity=".7"/>')
        o.append(q(x, 360, .85) + pill(x, 488, LAB[i], 124))
    o.append(av(900, 490, 34, '나')); o.append(star(70, 250, 9)); o.append(star(890, 250, 8))
    return ''.join(o)

def k3():  # 퍼즐: 윗줄 4가지 도전 조각이 맞춰져 있고, 아랫줄 세 조각이 비어 있다
    o = [bg('3'), head(480, 54, 104, 'middle', 30, 40)]
    cols = ['#f5a623', '#4a8df0', '#c98a45', '#8b5cf6']; nm = ['성경미션', '성경통독', '성경필사', '365축복기도']
    for i in range(4):
        x = 130 + i * 175; y = 150
        o.append(f'<g><path d="M{x} {y} h60 q-12 18 12 18 q24 0 12 -18 h60 v110 h-60 q12 -18 -12 -18 q-24 0 -12 18 h-60Z" fill="{cols[i]}" stroke="#fff" stroke-opacity=".5" stroke-width="3"/><text x="{x+72}" y="{y+84}" font-size="{19 if i < 3 else 15}" font-weight="900" fill="#fff" text-anchor="middle">{nm[i]}</text></g>')
    o.append('<text x="480" y="305" font-size="18" font-weight="800" fill="#9fd5c1" text-anchor="middle">4가지 도전은 여기까지. 그런데 아직 비어 있는 조각이 있어요</text>')
    for i, x in enumerate((215, 480, 745)):
        y = 330
        px = x - 72
        o.append(f'<path d="M{px} {y} h60 q-12 18 12 18 q24 0 12 -18 h60 v110 h-60 q12 -18 -12 -18 q-24 0 -12 18 h-60Z" fill="#ffd95a" fill-opacity=".08" stroke="#ffd95a" stroke-width="4" stroke-dasharray="10 8"/>')
        o.append(q(x, y + 84, .62) + pill(x, y + 138, LAB[i], 116))
    o.append(av(900, 480, 34, '나')); o.append(star(70, 120, 9)); o.append(star(890, 100, 8))
    return ''.join(o)

TITLES = [('시안 D · 닫힌 책에서 새는 빛', '말씀책 표지 틈에서 세 줄기 빛이 솟고, 빛 끝마다 ? 와 「첫 · 두 · 세 번째 비밀」'),
          ('시안 E · 구름 사이 세 줄기 햇살', '구름이 갈라지며 세 줄기 햇살이 내려와 닿는 자리마다 ? (하늘이 열리는 느낌)'),
          ('시안 F · 빠진 세 조각 퍼즐', '위에는 4가지 도전 퍼즐 조각이 맞춰져 있고, 아래에 점선으로 비어 있는 세 조각(?)')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">호기심 전환 컷 B0 · 새 시안 3종 (v3)</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">문구는 그대로 「그런데, 이 도전의 진짜 힘은 따로 있어요.」 + 첫 · 두 · 세 번째 비밀 · 문 · 선물 · 빙산 · 지도 · 클로버 잎은 쓰지 않음</text>')
for i, (fn, (t, sub)) in enumerate(zip([k1, k2, k3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
