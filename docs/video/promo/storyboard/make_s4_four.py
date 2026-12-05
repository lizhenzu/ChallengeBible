# -*- coding: utf-8 -*-
# S4 「4가지 성경 도전」 시안 3종(P2 풍): 얼굴이 있는 카드 · 기울어진 폰 네 대 · 교회를 둘러싼 네 카드. 이모지 없음.
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_s11_cheer.py'), encoding='utf-8').read().split('\nTITLES = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_s11_cheer.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]; exec(src, g)
bg, av, pill, star, church_node, MINT = (g[k] for k in ('bg', 'av', 'pill', 'star', 'church_node', 'MINT'))
C = [('01', '성경미션', '말씀 · 퀴즈 · 기도 · 암송', '도전!!!', '유년부'), ('02', '성경통독', '함께 읽고 장 체크', '도전!!!', '할아버지'), ('03', '성경필사', '한 절씩 따라 쓰기', '도전!!!', '초등부'), ('04', '365축복기도', '부모님의 도전', '자녀를 위한', '엄마')]
FOOT = '우리 아이 성경 도전, <tspan fill="#3ee7a8">이렇게 시작해요</tspan>'

def ic(i, x, y, s=1.0, col='#9ff0cf', sw=4):
    o = f'<g transform="translate({x},{y}) scale({s})" fill="none" stroke="{col}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">'
    if i == 0: o += '<rect x="-24" y="-24" width="48" height="48" rx="9"/><path d="M-12 0 l9 10 l17 -20"/>'
    elif i == 1: o += '<path d="M-26 -16 Q-12 -22 0 -14 Q12 -22 26 -16 V18 Q12 12 0 20 Q-12 12 -26 18 Z"/><path d="M0 -14 V20"/>'
    elif i == 2: o += '<path d="M-26 -14 h20 M-26 -2 h16 M-26 10 h12"/><path d="M4 18 l4 -14 l22 -22 l10 10 l-22 22 z" fill="' + col + '" fill-opacity=".25"/>'
    else: o += '<rect x="-24" y="-20" width="48" height="42" rx="8"/><path d="M-12 -28 v10 M12 -28 v10"/><path d="M0 16 C-18 4 -10 -8 0 0 C10 -8 18 4 0 16 Z" fill="#ff6fa8" stroke="#ff6fa8"/>'
    return o + '</g>'
def title(x=480, y=80, fs=44, anchor='middle'):
    return f'<text x="{x}" y="{y}" font-size="{fs}" font-weight="900" fill="#fff" text-anchor="{anchor}"><tspan fill="#3ee7a8">4가지</tspan> 성경 도전</text>'
def foot(y=500, fs=28): return f'<text x="480" y="{y}" font-size="{fs}" font-weight="900" fill="#fff" text-anchor="middle">{FOOT}</text>'

def d1():
    o = [bg('1'), title()]
    w, h, gap = 200, 290, 26; x0 = (960 - (4 * w + 3 * gap)) / 2
    for i, (n, name, sub, pre, who) in enumerate(C):
        x = x0 + i * (w + gap); y = 130
        o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="26" fill="#0f6a50" stroke="#6fd7b0" stroke-width="2.5" opacity=".96"/>')
        o.append(f'<text x="{x+22}" y="{y+44}" font-size="21" font-weight="900" fill="#9ff0cf">{n}</text>')
        o.append(av(round(x + w - 46), y + 40, 28, who))
        o.append(ic(i, x + 56, y + 116, 1.25))
        o.append(f'<text x="{x+22}" y="{y+190}" font-size="16" font-weight="800" fill="#bff5dd">{pre}</text><text x="{x+22}" y="{y+224}" font-size="{30 if i<3 else 25}" font-weight="900" fill="#fff">{name}</text>')
        o.append(f'<rect x="{x+18}" y="{y+240}" width="{w-36}" height="30" rx="15" fill="#10231d" opacity=".55"/><text x="{x+w/2}" y="{y+260}" font-size="13.5" font-weight="800" fill="#d9fff0" text-anchor="middle">{sub}</text>')
    o.append(foot())
    return ''.join(o)

def d2():
    o = [bg('2'), title(480, 70, 40)]
    o.append('<defs><linearGradient id="bz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7b848b"/><stop offset=".2" stop-color="#2a2f33"/><stop offset=".55" stop-color="#0f1215"/><stop offset="1" stop-color="#5a6268"/></linearGradient><filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter></defs>')
    rots = [-6, 3, -3, 6]; ys = [120, 100, 120, 100]
    for i, (n, name, sub, pre, who) in enumerate(C):
        cx = 150 + i * 220; y = ys[i]; r = rots[i]
        o.append(f'<g transform="rotate({r} {cx} {y+130})"><ellipse cx="{cx+8}" cy="{y+262}" rx="78" ry="14" fill="#000" opacity=".5" filter="url(#sh)"/>'
                 f'<rect x="{cx-76}" y="{y}" width="152" height="262" rx="26" fill="url(#bz)"/><rect x="{cx-70}" y="{y+6}" width="140" height="250" rx="21" fill="#050607"/>'
                 f'<rect x="{cx-65}" y="{y+11}" width="130" height="240" rx="17" fill="#f6fbf8"/><rect x="{cx-65}" y="{y+11}" width="130" height="44" rx="17" fill="#0e5a44"/><rect x="{cx-65}" y="{y+36}" width="130" height="19" fill="#0e5a44"/>'
                 f'<rect x="{cx-22}" y="{y+14}" width="44" height="12" rx="6" fill="#000"/><text x="{cx}" y="{y+48}" font-size="11" font-weight="900" fill="#fff" text-anchor="middle">{pre if i==3 else "도전!!!"}{name if i<3 else ""}</text>'
                 f'<g transform="translate({cx},{y+128})">{ic(i,0,0,1.5,"#0f7d63")}</g>'
                 f'<text x="{cx}" y="{y+192}" font-size="{16 if i<3 else 13}" font-weight="900" fill="#1b2a24" text-anchor="middle">{name}</text><text x="{cx}" y="{y+214}" font-size="9.5" font-weight="800" fill="#3d7d68" text-anchor="middle">{sub}</text>'
                 '</g>')
        o.append(f'<text x="{cx}" y="{y+300}" font-size="18" font-weight="900" fill="#9ff0cf" text-anchor="middle">{n}</text>')
        o.append(av(cx, y + 340, 24, who) if False else '')
    o.append(foot(510, 26))
    return ''.join(o)

def d3():
    o = [bg('3'), title(480, 70, 38)]
    cx, cy = 480, 290
    pos = [(50, 112), (610, 112), (50, 322), (610, 322)]
    for i, ((x, y), (n, name, sub, pre, who)) in enumerate(zip(pos, C)):
        ex = x + 300 if x < 480 else x; ey = y + 55
        o.append(f'<path d="M{ex} {ey} L{cx + (-54 if x < 480 else 54)} {cy + (-20 if y < 200 else 20)}" stroke="#6ee7b7" stroke-width="10" opacity=".14" stroke-linecap="round"/><path d="M{ex} {ey} L{cx + (-54 if x < 480 else 54)} {cy + (-20 if y < 200 else 20)}" stroke="#d9fff0" stroke-width="2.4" stroke-dasharray="2 9" stroke-linecap="round"/>')
        o.append(f'<rect x="{x}" y="{y}" width="300" height="110" rx="22" fill="#0f6a50" stroke="#6fd7b0" stroke-width="2.5"/>')
        o.append(ic(i, x + 52, y + 56, 1.1) + f'<text x="{x+98}" y="{y+38}" font-size="14" font-weight="800" fill="#bff5dd">{n} · {pre}</text><text x="{x+98}" y="{y+68}" font-size="{25 if i<3 else 21}" font-weight="900" fill="#fff">{name}</text><text x="{x+98}" y="{y+92}" font-size="13" font-weight="800" fill="#9ff0cf">{sub}</text>')
        o.append(av(round(x + 268), y + 26, 20, who))
    o.append(church_node(cx, cy, 46, 's4'))
    o.append(foot(500, 26))
    return ''.join(o)

TITLES = [('시안 1 · 얼굴이 있는 네 카드', '원래 네 카드를 같은 크기로 가지런히, 카드마다 함께하는 사람 얼굴을 붙임'),
          ('시안 2 · 기울어진 폰 네 대', '도전마다 폰 한 대: 미션 · 통독 · 필사 · 365축복기도 화면 아이콘 (실감 컷과 같은 결)'),
          ('시안 3 · 교회를 둘러싼 네 카드', '가운데 교회에서 네 도전이 뻗어 나가는 구도 (세대 행진 · 파문과 같은 결)')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">S4 「4가지 성경 도전」 · 시안 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">문구는 원래 컷 그대로(어른용 문구는 확정 뒤 반영) · P2 풍 · 숫자 · 점수 없음 · 이모지 없음 · v1</text>')
for i, (fn, (t, sub)) in enumerate(zip([d1, d2, d3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
