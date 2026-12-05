# -*- coding: utf-8 -*-
# P4 「하나의 도전」 시안 3종(P2 풍): 발자국 계단 · 산 정상 깃발 · 팀 도전 앱 화면. 이모지 없음.
import sys, os, math, base64
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_p3_team.py'), encoding='utf-8').read().split('\nTITLES = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_p3_team.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]
exec(src, g)
bg, T, av, MINT, b64 = (g[k] for k in ('bg', 'T', 'av', 'MINT', 'b64'))
# 인물 바꿔 쓰기(CB_SWAP='어린이=초등부,친구=청소년'): av 가 쓰는 b64 를 감싸서 이름을 바꿔 준다
_SW = dict(x.split('=') for x in os.environ.get('CB_SWAP', '').split(',') if x)
_ob = av.__globals__['b64']
av.__globals__['b64'] = lambda n: _ob(_SW.get(n, n))

def left():
    return ('<rect x="40" y="46" width="214" height="40" rx="20" fill="none" stroke="#e5fff3" stroke-width="2.4"/>'
            '<text x="147" y="73" font-size="18" font-weight="800" fill="#fff" text-anchor="middle" letter-spacing="1.5">ONE CHALLENGE</text>'
            '<text x="40" y="170" font-size="66" font-weight="900" fill="#fff"><tspan fill="#3ee7a8">하나의</tspan> 도전</text>'
            '<text x="40" y="236" font-size="26" font-weight="700" fill="#fff">오늘 하루, <tspan fill="#3ee7a8">한 걸음씩</tspan></text>')

def foot(x, y, on=True, s=1, rot=0):
    c = '#ffe6a0' if on else '#3d6658'
    return (f'<g transform="translate({x},{y}) rotate({rot}) scale({s})"><ellipse cx="0" cy="6" rx="7" ry="10" fill="{c}"/>'
            + ''.join(f'<circle cx="{dx}" cy="{dy}" r="2.6" fill="{c}"/>' for dx, dy in ((-6, -8), (-2, -11), (3, -11), (7, -8))) + '</g>')

def pair(x, y, n1, n2, r=26):
    return av(x - r + 6, y, r, n1) + av(x + r - 6, y + 4, r, n2)

def label(x, y, t, w=78):
    return f'<rect x="{x-w/2}" y="{y-14}" width="{w}" height="26" rx="13" fill="#10231d" opacity=".92"/><text x="{x}" y="{y+5}" font-size="15" font-weight="900" fill="#ffe6a0" text-anchor="middle">{t}</text>'

def flag(x, y, s=1):
    return (f'<g transform="translate({x},{y}) scale({s})"><circle cx="0" cy="-30" r="50" fill="url(#g1)"/><rect x="-2" y="-74" width="4" height="78" fill="#fffaf0"/>'
            f'<path d="M2 -74 L44 -62 L2 -48 Z" fill="{MINT}"/><circle cx="0" cy="-78" r="5" fill="#ffe6a0"/></g>')

# 시안 1: 발자국 계단 — 한 칸씩 올라가는 두 팀
def c1():
    o = [bg('1'), left()]
    steps = 6; x0, y0, w, h = 470, 440, 78, 46
    for i in range(steps):
        x = x0 + i * w; y = y0 - i * h
        o.append(f'<rect x="{x}" y="{y}" width="{w+2}" height="{540-y}" fill="url(#st{i%2})"/>' if False else '')
    o.append('<defs><linearGradient id="st" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2fae7d"/><stop offset="1" stop-color="#0b3b2e"/></linearGradient></defs>')
    for i in range(steps):
        x = x0 + i * w; y = y0 - i * h
        o.append(f'<rect x="{x}" y="{y}" width="{w+1}" height="{540-y}" fill="url(#st)" stroke="#9fd5c1" stroke-width="2" opacity="{.55+i*.08:.2f}"/>')
        o.append(foot(x + w / 2, y - 14, i <= 3, .9, 12))
    o.append(flag(x0 + 5 * w + w / 2, y0 - 5 * h - 6, .9))
    o.append(pair(x0 + 1 * w + w / 2 - 6, y0 - 1 * h - 52, '엄마', '동생'))
    o.append(label(x0 + 1 * w + w / 2 - 6, y0 - 1 * h - 100, '가족팀'))
    o.append(pair(x0 + 3 * w + w / 2 - 6, y0 - 3 * h - 52, '친구', '어린이'))
    o.append(label(x0 + 3 * w + w / 2 - 6, y0 - 3 * h - 100, '친구팀'))
    o.append('<text x="40" y="310" font-size="19" font-weight="800" fill="#ffe6a0">두 팀이, 한 칸씩 올라갑니다</text>')
    return ''.join(o)

# 시안 2: 산 정상 깃발
def c2():
    o = [bg('2'), left()]
    o.append('<defs><linearGradient id="mt1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f7a5e"/><stop offset="1" stop-color="#06261f"/></linearGradient><linearGradient id="mt2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14573f"/><stop offset="1" stop-color="#04241c"/></linearGradient></defs>')
    o.append('<polygon points="440,540 440,360 520,300 600,360 680,260 800,420 900,330 960,380 960,540" fill="url(#mt2)" opacity=".9"/>')
    o.append('<polygon points="470,540 640,330 760,160 880,330 960,420 960,540" fill="url(#mt1)"/>')
    o.append('<polygon points="760,160 720,214 745,206 760,226 778,204 802,212" fill="#e8fff4" opacity=".85"/>')
    trail = 'M600 520 C690 500 560 450 640 420 C720 390 640 350 710 322 C780 296 730 250 758 214'
    o.append(f'<path d="{trail}" fill="none" stroke="#6ee7b7" stroke-width="10" opacity=".16" stroke-linecap="round"/><path d="{trail}" fill="none" stroke="#d9fff0" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>')
    o.append(flag(760, 168, .8))
    o.append(pair(630, 438, '엄마', '동생', 26)); o.append(label(630, 484, '가족팀'))
    o.append(pair(722, 318, '친구', '어린이', 26)); o.append(label(722, 364, '친구팀'))
    for x, y in ((540, 120), (880, 110), (900, 220), (480, 220)):
        o.append(f'<circle cx="{x}" cy="{y}" r="2.6" fill="#fff6c8"/><circle cx="{x}" cy="{y}" r="8" fill="#fff6c8" opacity=".2"/>')
    o.append('<text x="40" y="310" font-size="19" font-weight="800" fill="#ffe6a0">정상까지, 한 걸음씩 함께 오릅니다</text>')
    return ''.join(o)

# 시안 3: 팀 도전 앱 화면 — 두 팀의 진도 막대
def trow(y, n1, n2, name, done):
    s = f'<rect x="-66" y="{y-34}" width="132" height="68" rx="10" fill="#fff" stroke="#d6ece3"/>'
    s += f'<circle cx="-46" cy="{y-2}" r="15" fill="#fff"/><image href="{b64(n1)}" x="-59" y="{y-15}" width="26" height="26"/><circle cx="-46" cy="{y-2}" r="15" fill="none" stroke="#9fd5c1" stroke-width="1.5"/>'
    s += f'<circle cx="-24" cy="{y+2}" r="15" fill="#fff"/><image href="{b64(n2)}" x="-37" y="{y-11}" width="26" height="26"/><circle cx="-24" cy="{y+2}" r="15" fill="none" stroke="#9fd5c1" stroke-width="1.5"/>'
    s += f'<text x="30" y="{y-6}" font-size="13" font-weight="900" fill="#0e5a44" text-anchor="middle">{name}</text>'
    for i in range(7):
        c = MINT if i < done else '#d6ece3'
        s += f'<rect x="{-58+i*17.4:.1f}" y="{y+16}" width="14" height="9" rx="3" fill="{c}"/>'
    s += f'<text x="-58" y="{y+14}" font-size="0" fill="none"></text>'
    return s
def c3():
    o = [bg('3'), left()]
    px, py = 690, 268
    o.append(f'<circle cx="{px}" cy="{py}" r="170" fill="url(#g3)" opacity=".6"/>')
    o.append(f'<g transform="translate({px},{py}) scale(1.05)"><rect x="-82" y="-176" width="164" height="330" rx="22" fill="#10231d" stroke="#9fd5c1" stroke-width="3.5"/><rect x="-72" y="-160" width="144" height="298" rx="12" fill="#f4fff9"/>'
             '<rect x="-72" y="-160" width="144" height="46" rx="12" fill="#0e5a44"/><rect x="-72" y="-126" width="144" height="12" fill="#0e5a44"/>'
             '<text x="0" y="-140" font-size="14" font-weight="900" fill="#fff" text-anchor="middle">오늘의 도전</text><text x="0" y="-122" font-size="10" fill="#bff5dd" text-anchor="middle">두 팀이 함께 가요</text>'
             + trow(-62, '엄마', '동생', '가족팀', 5) + trow(18, '친구', '어린이', '친구팀', 6)
             + f'<rect x="-56" y="76" width="112" height="30" rx="15" fill="{MINT}"/><text x="0" y="96" font-size="13" font-weight="900" fill="#fff" text-anchor="middle">오늘 한 걸음</text>'
             + foot(0, 124, True, .8) + '</g>')
    for i, (x, y) in enumerate(((470, 470), (510, 438), (548, 400), (584, 362), (612, 322))):
        o.append(foot(x, y, True, 1.25, 28))
    o.append('<text x="40" y="310" font-size="19" font-weight="800" fill="#ffe6a0">두 팀이 함께, 매일 한 칸씩</text>')
    return ''.join(o)

TITLES = [('시안 1 · 발자국 계단', '막대 그래프를 계단으로: 발자국이 한 칸씩 켜지고, 가족팀과 친구팀이 다른 칸에서 같은 깃발을 향해 오름'),
          ('시안 2 · 산 정상 깃발', '구불구불한 길을 따라 두 팀이 서로 다른 높이에서 정상의 깃발로 향함 (도전의 느낌이 가장 큼)'),
          ('시안 3 · 팀 도전 앱 화면', '두 팀의 일주일 진도 칸이 한 화면에 보임. 점수 숫자 없이 7칸 진도로 표시 (앱을 직접 보여 주는 안)')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">P4 「하나의 도전」 · 시안 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">P2 · P3와 같은 풍 · 가족팀 = 엄마 + 동생 · 친구팀 = 친구 + 어린이(임시) · 점수 숫자 없음 · 이모지 없음 · v1</text>')
for i, (fn, (t, sub)) in enumerate(zip([c1, c2, c3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
