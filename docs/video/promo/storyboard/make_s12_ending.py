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

PPL = ['영아부', '유아부', '유치부', '유년부', '초등부', '청소년', '나', '청년', '아빠']
def slog(x, y, s=44, anchor='middle'):
    return (f'<text x="{x}" y="{y}" font-size="{s}" font-weight="900" fill="#fff" text-anchor="{anchor}">하나의 <tspan fill="{G}">말씀</tspan> · 하나의 <tspan fill="#ffd95a">팀</tspan> · 하나의 <tspan fill="#ff8fbf">도전</tspan></text>'
            f'<text x="{x}" y="{y+26}" font-size="14" font-weight="800" fill="#9fd5c1" text-anchor="{anchor}" letter-spacing="4">ONE WORD · ONE TEAM · ONE CHALLENGE</text>')
def church(x, y, anchor='start'):
    return f'<text x="{x}" y="{y}" font-size="16" font-weight="800" fill="#fff" text-anchor="{anchor}">잠실새내교회</text><rect x="{x if anchor=="start" else x-48}" y="{y+6}" width="96" height="3" rx="1.5" fill="{G}"/>'
def qr(x, y):
    return f'<rect x="{x}" y="{y}" width="64" height="64" rx="8" fill="none" stroke="#9fd5c1" stroke-width="2" stroke-dasharray="5 4"/><text x="{x+32}" y="{y+38}" font-size="12" font-weight="800" fill="#9fd5c1" text-anchor="middle">QR 자리</text>'
def cta(x, y, s=34, anchor='middle'):
    return f'<text x="{x}" y="{y}" font-size="{s}" font-weight="900" fill="#fff" text-anchor="{anchor}">오늘부터, 여기서 <tspan fill="{G}" style="filter:drop-shadow(0 0 10px {G}88)">도전하세요</tspan></text>'

def s1():  # 클로버 포스터: 제목 + 가운데 클로버 + 표어 + 한 줄 문구
    o = [bg('1'), church(40, 44), qr(856, 24), title(480, 92, 52)]
    o.append(f'<circle cx="480" cy="230" r="110" fill="{G}" opacity=".13"/>' + clover(480, 230, 1.9))
    for k in range(12):
        a = math.radians(k * 30 + 8); o.append(f'<line x1="{480+math.cos(a)*118:.0f}" y1="{230+math.sin(a)*118:.0f}" x2="{480+math.cos(a)*136:.0f}" y2="{230+math.sin(a)*136:.0f}" stroke="#fff6c8" stroke-width="3" stroke-linecap="round" opacity=".5"/>')
    o.append(slog(480, 392, 44)); o.append(cta(480, 490, 36)); o.append(star(150, 220, 9)); o.append(star(820, 190, 8))
    return ''.join(o)

def s2():  # 네 폰 + 세대 얼굴 + 표어 + 문구 (원래 엔딩 구성을 정돈)
    o = [bg('2'), church(40, 44), qr(856, 24), title(480, 80, 44)]
    cols = [('#f5a623', '성경미션'), ('#4a8df0', '성경통독'), ('#c98a45', '성경필사'), ('#8b5cf6', '365축복기도')]
    for i, (c, nm) in enumerate(cols):
        cx = 150 + i * 220
        o.append(f'<rect x="{cx-52}" y="112" width="104" height="30" rx="15" fill="{c}"/><text x="{cx}" y="133" font-size="14" font-weight="900" fill="#fff" text-anchor="middle">{nm}</text>')
        o.append(f'<ellipse cx="{cx}" cy="300" rx="62" ry="9" fill="{c}" opacity=".35"/><rect x="{cx-48}" y="150" width="96" height="150" rx="16" fill="#1a1f23"/><rect x="{cx-43}" y="155" width="86" height="140" rx="12" fill="#f4fff9"/><rect x="{cx-43}" y="155" width="86" height="30" rx="12" fill="{c}"/><rect x="{cx-33}" y="198" width="66" height="14" rx="4" fill="#d6e6de"/><rect x="{cx-33}" y="220" width="66" height="14" rx="4" fill="#d6e6de"/><rect x="{cx-33}" y="242" width="40" height="14" rx="4" fill="#d6e6de"/>')
    for i, n in enumerate(PPL):
        o.append(av(110 + i * 92, 352, 24, n))
    o.append('<text x="480" y="400" font-size="15" font-weight="800" fill="#cfeee0" text-anchor="middle">영아부부터 장년부까지, 누구나 함께</text>')
    o.append(slog(480, 440, 36)); o.append(cta(480, 512, 28))
    return ''.join(o)

def s3():  # 한 가족이 폰 하나를 함께 봄 + 왼쪽 표어 + 다음 영상 안내
    o = [bg('3'), church(40, 44), qr(856, 24)]
    o.append(title(40, 130, 42, 'start'))
    o.append(f'<text x="40" y="214" font-size="40" font-weight="900" fill="#fff">하나의 <tspan fill="{G}">말씀</tspan></text><text x="40" y="264" font-size="40" font-weight="900" fill="#fff">하나의 <tspan fill="#ffd95a">팀</tspan></text><text x="40" y="314" font-size="40" font-weight="900" fill="#fff">하나의 <tspan fill="#ff8fbf">도전</tspan></text><text x="40" y="344" font-size="13" font-weight="800" fill="#9fd5c1" letter-spacing="4">ONE WORD · ONE TEAM · ONE CHALLENGE</text>')
    o.append(cta(40, 420, 30, 'start'))
    o.append(pill(205, 480, '다음 영상에서 차근차근 알려 드릴게요', 290))
    x, y, w, h = 640, 90, 170, 300
    o.append(f'<ellipse cx="{x+w/2}" cy="{y+h+8}" rx="90" ry="10" fill="#000" opacity=".45"/><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="28" fill="#1a1f23"/><rect x="{x+6}" y="{y+6}" width="{w-12}" height="{h-12}" rx="23" fill="#0e5a44"/>' + clover(x + w / 2, y + 120, .8) + title(x + w / 2, y + 190, 17) + f'<circle cx="{x+w/2}" cy="{y+120}" r="75" fill="{G}" opacity=".12"/>')
    for i, (n, px, py) in enumerate((('엄마', 600, 440), ('나', 700, 470), ('유년부', 800, 440), ('할머니', 560, 360), ('아빠', 850, 360))):
        o.append(av(px, py, 40 if i == 1 else 34, n))
    o.append(star(560, 120, 9)); o.append(star(900, 250, 8))
    return ''.join(o)

TITLES = [('시안 1 · 클로버 포스터', '제목 아래 클로버가 빛나고, 가운데 표어와 「오늘부터, 여기서 도전하세요」. 가장 단정한 엔딩'),
          ('시안 2 · 네 폰과 모든 세대', '원래 엔딩 구성(네 도전 폰 · 영아부~장년부 얼굴 · 표어 · 문구)을 한 장으로 정돈'),
          ('시안 3 · 한 가족이 폰 하나를 함께', '가족이 폰 하나를 함께 봄. 왼쪽에 표어와 문구, 아래에 「다음 영상에서 차근차근 알려 드릴게요」')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">S12 엔딩 컷 · 시안 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">문구는 원래 엔딩 컷 그대로 + 「다음 영상에서…」 · QR은 자리표시(주소 없음) · 숫자 · 점수 없음 · 이모지 없음 · v1</text>')
for i, (fn, (t, sb)) in enumerate(zip([s1, s2, s3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sb}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
