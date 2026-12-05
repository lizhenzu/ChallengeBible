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

HELLO = '<text x="480" y="54" font-size="22" font-weight="800" fill="#cfeee0" text-anchor="middle">안녕하세요, 잠실새내교회 가족 여러분</text>'
def s1():  # 클로버 + 큰 한 줄
    o = [bg('1'), HELLO, church(40, 44)]
    o.append(f'<circle cx="480" cy="190" r="100" fill="{G}" opacity=".13"/>' + clover(480, 190, 1.7))
    for k in range(12):
        a = math.radians(k * 30 + 8); o.append(f'<line x1="{480+math.cos(a)*106:.0f}" y1="{190+math.sin(a)*106:.0f}" x2="{480+math.cos(a)*124:.0f}" y2="{190+math.sin(a)*124:.0f}" stroke="#fff6c8" stroke-width="3" stroke-linecap="round" opacity=".5"/>')
    o.append(f'<text x="480" y="370" font-size="62" font-weight="900" fill="#fff" text-anchor="middle">우리 모두의</text><text x="480" y="445" font-size="72" font-weight="900" fill="{G}" text-anchor="middle" style="filter:drop-shadow(0 0 12px {G}88)">말씀의 여정</text>')
    o.append(pill(480, 500, '함께해 주시면 어떨까요?', 220)); o.append(star(150, 200, 9)); o.append(star(820, 170, 8))
    return ''.join(o)

def s2():  # 길 위의 모든 세대
    o = [bg('2'), HELLO, church(40, 44)]
    o.append(f'<text x="480" y="118" font-size="42" font-weight="900" fill="#fff" text-anchor="middle">아이도, 어른도,</text><text x="480" y="172" font-size="46" font-weight="900" fill="{G}" text-anchor="middle" style="filter:drop-shadow(0 0 10px {G}88)">우리 모두의 말씀의 여정</text>')
    o.append(f'<path d="M60 500 C260 420 420 440 520 360 C600 300 760 300 900 250" fill="none" stroke="#7fe3bd" stroke-width="12" stroke-linecap="round" stroke-dasharray="2 24" opacity=".7"/>')
    pts = [(110, 455), (200, 430), (290, 420), (380, 415), (470, 385), (560, 345), (650, 318), (745, 300), (840, 268)]
    for (x, y), n in zip(pts, PPL):
        o.append(f'<ellipse cx="{x}" cy="{y+34}" rx="26" ry="6" fill="#000" opacity=".35"/>' + av(x, y, 30, n))
    o.append(star(150, 250, 9)); o.append(star(780, 215, 8)); o.append(pill(480, 515, '아이도 어른도, 함께', 190))
    return ''.join(o)

def s3():  # 자막처럼 한 줄씩, 지금 말하는 문장만 밝게
    o = [bg('3'), church(40, 44)]
    L = ['안녕하세요, 잠실새내교회 가족 여러분.', '우리 모두가 함께 성경을 읽는, 말씀의 여정을 시작해 보면 어떨까요?', '아이도, 어른도, 우리 모두가 함께 성경을 읽는 말씀의 여정입니다.', '그 길을 조금 더 쉽게 걸으실 수 있도록, 플랫폼으로 준비해 보았습니다.', '함께해 주시면 어떨까요?', '먼저 어떤 모습인지, 천천히 보여 드릴게요.']
    for i, t in enumerate(L):
        cur = i == 2
        y = 100 + i * 66
        if cur: o.append(f'<rect x="30" y="{y-34}" width="610" height="52" rx="14" fill="{G}" opacity=".18"/><rect x="30" y="{y-34}" width="6" height="52" rx="3" fill="{G}"/>')
        o.append(f'<text x="52" y="{y}" font-size="{22 if cur else 19}" font-weight="{900 if cur else 700}" fill="{"#fff" if cur else "#7fb3a0"}" opacity="{1 if cur else .6}">{t}</text>')
    o.append(f'<circle cx="800" cy="250" r="100" fill="{G}" opacity=".13"/>' + clover(800, 250, 1.5))
    o.append(av(800, 430, 44, '나')); o.append(star(700, 120, 9)); o.append(star(900, 140, 8))
    o.append('<text x="480" y="520" font-size="13" font-weight="800" fill="#9fd5c1" text-anchor="middle">말하는 문장이 밝게 켜지고 나머지는 흐려짐(예: 3번째 문장)</text>')
    return ''.join(o)

TITLES = [('시안 1 · 클로버와 큰 한 줄', '위에 인사, 가운데 클로버, 큰 글씨 「우리 모두의 말씀의 여정」, 아래 「함께해 주시면 어떨까요?」'),
          ('시안 2 · 길 위의 모든 세대', '영아부에서 장년부까지 아홉 얼굴이 길 위에 선 채 「우리 모두의 말씀의 여정」으로 걸어감'),
          ('시안 3 · 자막처럼 한 줄씩', '확정 6문장을 말하는 순서대로 보여 줌(지금 말하는 문장만 밝게). 오른쪽에 클로버와 「나」')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">첫 인사 슬라이드 · 시안 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">확정된 인사 6문장 기반 · 숫자 · 점수 없음 · 이모지 없음 · v1</text>')
for i, (fn, (t, sb)) in enumerate(zip([s1, s2, s3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sb}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
