# -*- coding: utf-8 -*-
# 호기심 전환 컷 B0 — 완전히 다른 시안 3종(v2): 빙산 · 보물 지도 · 클로버의 숨은 세 잎. 이모지 없음 · 점수 없음.
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_b0_secret.py'), encoding='utf-8').read().split('\nTITLES = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_b0_secret.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]; exec(src, g)
bg, av, pill, star, head, q, lock, LAB, Y = (g[k] for k in ('bg', 'av', 'pill', 'star', 'head', 'q', 'lock', 'LAB', 'Y'))
P = 'M20 38C6 28 0 20 0 12C0 5 5 0 11 0C15 0 18 2 20 6C22 2 25 0 29 0C35 0 40 5 40 12C40 20 34 28 20 38Z'
COL = ['#fd638d', '#33b26c', '#f89d26', '#3589f5']
POS = [('47 47', -45), ('53 47', 45), ('47 53', -135), ('53 53', 135)]
def clover(cx, cy, size, fills=None, op=None):
    s = size / 100; o = f'<g transform="translate({cx-50*s:.1f} {cy-50*s:.1f}) scale({s:.3f})">'
    for i, (t, r) in enumerate(POS):
        f = (fills or COL)[i]; a = 1 if op is None else op[i]
        o += f'<g transform="translate({t}) rotate({r}) scale(.95) translate(-20 -38)" opacity="{a}"><path d="{P}" fill="{f}"/><path d="M20 34C9 26 4 19 4 12C4 8 7 4 11 4" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round"/></g>'
    return o + '<path d="M49.5 50Q50 74 61 92" fill="none" stroke="#2fbf8f" stroke-width="3.4" stroke-linecap="round"/></g>'

def k1():  # 빙산: 물 위는 작은 「4가지 도전」, 물속에 훨씬 큰 세 가지 비밀
    o = [bg('1'), head(480, 54, 100, 'middle', 30, 40)]
    o.append('<g transform="translate(0 46) scale(1 .92)">'); o.append('<defs><linearGradient id="wt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d5b6e"/><stop offset="1" stop-color="#042a33"/></linearGradient></defs>')
    o.append('<rect x="0" y="190" width="960" height="350" fill="url(#wt)"/>')
    o.append('<path d="M0 190 Q60 180 120 190 T240 190 T360 190 T480 190 T600 190 T720 190 T840 190 T960 190" fill="none" stroke="#8fe8ff" stroke-width="3" opacity=".7"/>')
    # 물 위 봉우리(작다)
    o.append('<path d="M400 190 L440 128 L470 150 L500 118 L540 190Z" fill="#eaf8ff"/><path d="M440 128 L470 150 L460 190 L430 190Z" fill="#bfe3f2"/>')
    o.append('<text x="470" y="112" font-size="20" font-weight="800" fill="#fff" text-anchor="middle">4가지 도전</text>')
    # 물속 몸통(크다) + 세 칸
    o.append('<path d="M330 190 L610 190 L760 300 L720 430 L560 520 L380 520 L220 430 L190 300Z" fill="#7fd0e6" opacity=".30" stroke="#8fe8ff" stroke-width="3" stroke-dasharray="9 8"/>')
    for i, (cx, cy) in enumerate(((330, 330), (480, 400), (630, 330))):
        o.append(f'<circle cx="{cx}" cy="{cy}" r="62" fill="#ffd95a" opacity=".16"/>' + q(cx, cy + 22, .62) + lock(cx, cy + 56, .8))
        o.append(pill(cx, cy + 86 if i == 1 else cy + 86, LAB[i], 116))
    o.append('</g>'); o.append(av(880, 478, 34, '나')); o.append(star(70, 90, 9)); o.append(star(890, 60, 8))
    return ''.join(o)

def k2():  # 보물 지도: 점선 길을 따라 세 곳의 X(?)
    o = [bg('2'), head(480, 54, 104, 'middle', 30, 40)]
    o.append('<g transform="rotate(-1.5 480 330)"><path d="M90 150 Q130 138 180 148 T290 144 T400 150 T520 144 T640 150 T760 144 T870 152 L880 480 Q840 494 780 484 T660 490 T540 482 T420 490 T300 484 T180 490 T100 482Z" fill="#f2e2b8" stroke="#c9a85c" stroke-width="5"/>')
    o.append('<path d="M120 190 H840 M120 440 H840" stroke="#e3cc92" stroke-width="2"/>')
    o.append('<path d="M150 410 C240 330 280 400 350 330 C420 260 470 340 540 300 C610 260 640 330 720 280 C770 250 800 270 830 230" fill="none" stroke="#a5651e" stroke-width="7" stroke-dasharray="3 16" stroke-linecap="round"/>')
    for i, (x, y) in enumerate(((330, 330), (540, 300), (770, 262))):
        o.append(f'<g><circle cx="{x}" cy="{y}" r="36" fill="#fff6d8" stroke="#a5651e" stroke-width="4"/><text x="{x}" y="{y+22}" font-size="58" font-weight="900" fill="#d3541a" text-anchor="middle">?</text>')
        o.append(f'<rect x="{x-62}" y="{y+44}" width="124" height="30" rx="15" fill="#10231d"/><text x="{x}" y="{y+65}" font-size="16" font-weight="800" fill="#ffe6a0" text-anchor="middle">{LAB[i]}</text></g>')
    o.append('</g>')
    o.append(f'<g transform="translate(120 360)"><rect x="-3" y="-60" width="6" height="64" fill="#7a3b2b"/><path d="M3 -60 L58 -42 L3 -24Z" fill="#fd638d"/></g>')
    o.append(av(130, 438, 34, '나')); o.append(star(70, 120, 9)); o.append(star(900, 120, 8))
    return ''.join(o)

def k3():  # 클로버: 도전 한 잎만 밝고, 나머지 세 잎은 가려진 비밀
    o = [bg('3'), '<text x="40" y="150" font-size="38" font-weight="900" fill="#fff">그런데, 이 도전의</text><text x="40" y="200" font-size="38" font-weight="900" fill="#fff">진짜 힘은</text><text x="40" y="262" font-size="52" font-weight="900" fill="%s" style="filter:drop-shadow(0 0 12px #ffd95a88)">따로 있어요.</text>' % Y]
    o.append('<circle cx="660" cy="280" r="250" fill="#3af0a8" opacity=".12"/>')
    o.append(clover(660, 275, 400, ['#fd638d', '#2c6e60', '#2c6e60', '#2c6e60'], [1, .55, .55, .55]))
    for (x, y, i) in ((775, 160, 0), (790, 395, 2), (535, 395, 1)):
        o.append(f'<text x="{x}" y="{y+22}" font-size="64" font-weight="900" fill="{Y}" text-anchor="middle" style="filter:drop-shadow(0 0 10px #ffd95a99)">?</text>')
    o.append(pill(535, 200, '4가지 도전', 118)); 
    o.append(pill(775, 120, LAB[0], 118)); o.append(pill(790, 450, LAB[1], 118)); o.append(pill(520, 450, LAB[2], 118))
    o.append(av(100, 430, 54, '나')); o.append(star(60, 80, 9)); o.append(star(900, 70, 8))
    return ''.join(o)

TITLES = [('시안 A · 빙산', '물 위로 보이는 것은 「4가지 도전」뿐. 물속에 훨씬 큰 세 가지 비밀이 숨어 있음(진짜 힘은 따로 있어요)'),
          ('시안 B · 보물 지도', '점선 길을 따라 세 곳의 X 표시(?)를 찾아가는 지도. 출발점 깃발에 「나」'),
          ('시안 C · 클로버의 숨은 세 잎', '네잎 클로버에서 분홍 잎(4가지 도전)만 밝고, 나머지 세 잎은 가려진 채 ? — 비밀을 하나씩 켜는 구성')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">호기심 전환 컷 B0 · 완전히 새로운 시안 3종 (v2)</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">문구는 그대로 「그런데, 이 도전의 진짜 힘은 따로 있어요.」 + 첫 · 두 · 세 번째 비밀 · 숫자 · 점수 · 이모지 없음</text>')
for i, (fn, (t, sub)) in enumerate(zip([k1, k2, k3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
