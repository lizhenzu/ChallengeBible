# -*- coding: utf-8 -*-
# P1 「교회에서 배우고, 가정에서 잇습니다」 시안 3종 — P2(하나의 말씀)와 같은 풍. 이모지 없음.
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_word_mix.py'), encoding='utf-8').read().split('\nTITLES = [')[0]
g = {'__file__': os.path.join(HERE, 'make_word_mix.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]
exec(src, g)
bg, beam, card, av, T, church, MINT = (g[k] for k in ('bg', 'beam', 'card', 'av', 'T', 'church', 'MINT'))
ns = {'__file__': os.path.join(HERE, 'make_church_home.py')}
exec(open(os.path.join(HERE, 'make_church_home.py'), encoding='utf-8').read(), ns)
house = ns['house']
CH = ('#e8e1cf', '#bdb59f', '#3b4a63', '#27324a', '#ffd98a')
HO = ('#efe6d2', '#c3b9a2', '#6b3b2c', '#4c281d', '#ffd98a')

def left():
    return ('<rect x="40" y="46" width="200" height="40" rx="20" fill="none" stroke="#e5fff3" stroke-width="2.4"/>'
            '<text x="140" y="73" font-size="17" font-weight="800" fill="#fff" text-anchor="middle" letter-spacing="1.5">CHURCH + HOME</text>'
            '<text x="40" y="152" font-size="46" font-weight="900" fill="#fff">교회에서 배우고,</text>'
            '<text x="40" y="210" font-size="46" font-weight="900" fill="#3ee7a8">가정에서 잇습니다</text>'
            '<text x="40" y="262" font-size="22" font-weight="700" fill="#d9fff0">일요일의 말씀이, 월요일의 집으로.</text>')

def ground(y, x1=440):
    return f'<path d="M{x1} {y} H960" stroke="#3fd1a0" stroke-width="2.5" opacity=".7"/>'

def c_(x, y, s, uid): return church(x, y, s, *CH, uid=uid, halo=False)
def h_(x, y, s, uid): return house(x, y, s, *HO, uid=uid, halo=False)

# 시안 1: 빛의 다리 위로 말씀 카드가 교회에서 가정으로
def p1():
    o = [bg('1'), left()]
    o.append(ground(410))
    o.append('<circle cx="700" cy="250" r="130" fill="url(#g1)" opacity=".7"/>')
    o.append('<path d="M565 290 Q700 130 835 290" fill="none" stroke="#6ee7b7" stroke-width="14" opacity=".18" stroke-linecap="round"/>'
             '<path d="M565 290 Q700 130 835 290" fill="none" stroke="#d9fff0" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>')
    o.append(c_(530, 410, .72, 'c1')); o.append(h_(860, 410, .85, 'h1'))
    o.append(card(700, 200, 110, 58, '시 23:1'))
    o.append('<path d="M752 205 l14 0 M760 198 l8 7 l-8 7" stroke="#3ee7a8" stroke-width="3" fill="none" stroke-linecap="round"/>')
    o.append(av(500, 462, 28, '어린이')); o.append(av(836, 462, 28, '엄마')); o.append(av(896, 462, 28, '아빠'))
    o.append(T(560, 520, 0, '일요일 · 배움', '#ffe6a0', 16)); o.append(T(870, 520, 0, '월~토 · 잇기', '#ffe6a0', 16))
    return ''.join(o)

# 시안 2: 일요일 교회 칸 → 월~토 가정 칸, 다시 일요일로 이어지는 한 주
def panel(x, y, w, h, c1, c2, uid):
    return (f'<defs><linearGradient id="pn{uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}" stop-opacity=".6"/></linearGradient></defs>'
            f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="16" fill="url(#pn{uid})" stroke="#9fd5c1" stroke-width="2"/>')
def p2():
    o = [bg('2'), left()]
    o.append(panel(450, 100, 210, 330, '#3a2a5a', '#d9826a', 'a'))
    o.append(T(555, 134, 0, '일요일', '#fff', 22)); o.append(c_(555, 262, .5, 'c2'))
    o.append(av(520, 340, 26, '어린이')); o.append(av(590, 340, 26, '청소년'))
    o.append(T(555, 400, 0, '교회에서 배움', '#fff', 15))
    o.append(panel(740, 100, 210, 330, '#2f7a63', '#e6ffb8', 'b'))
    o.append(T(845, 134, 0, '월 ~ 토', '#fff', 22)); o.append(h_(845, 232, .62, 'h2'))
    for i, d in enumerate('월화수목금토'):
        x = 790 + (i % 3) * 55; y = 252 + (i // 3) * 36
        o.append(f'<rect x="{x-20}" y="{y}" width="40" height="26" rx="13" fill="#fffaf0" stroke="#e8c77a" stroke-width="2"/><text x="{x}" y="{y+18}" font-size="14" font-weight="900" fill="#0e5a44" text-anchor="middle">{d}</text>')
    o.append(av(845, 358, 24, '엄마')); o.append(T(845, 410, 0, '가정에서 잇기', '#fff', 15))
    o.append('<path d="M668 265 H730 M716 251 l16 14 l-16 14" stroke="#3ee7a8" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
    o.append(card(700, 200, 74, 42)[:0])
    o.append(f'<path d="M845 436 Q700 500 555 436" fill="none" stroke="#6ee7b7" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>')
    o.append(T(700, 516, 0, '한 주가 지나면, 다시 교회로', '#ffe6a0', 17))
    return ''.join(o)

# 시안 3: 한 장의 말씀 카드가 교회와 가정 양쪽에, 각각 사람과 함께
def p3():
    o = [bg('3'), left()]
    o.append(ground(400))
    o.append('<circle cx="700" cy="120" r="120" fill="url(#g3)" opacity=".8"/>')
    o.append(beam(700, 156, 530, 240, -40)); o.append(beam(700, 156, 860, 308, 40))
    o.append(f'<g transform="translate(700,112)"><rect x="-110" y="-42" width="220" height="84" rx="12" fill="#fffaf0" stroke="#e8c77a" stroke-width="3"/>'
             '<text x="0" y="-14" font-size="14" font-weight="900" fill="#b9954f" text-anchor="middle">오늘의 말씀 · 시편 23:1</text>'
             f'<text x="0" y="14" font-size="19" font-weight="900" fill="#0e5a44" text-anchor="middle">여호와는 나의 목자시니</text><rect x="-56" y="26" width="112" height="4" rx="2" fill="{MINT}"/></g>')
    o.append(c_(530, 400, .66, 'c3')); o.append(h_(850, 400, .8, 'h3'))
    o.append(av(480, 452, 26, '어린이')); o.append(av(550, 452, 26, '청소년'))
    for x, n in ((790, '아빠'), (850, '엄마'), (910, '영아')): o.append(av(x, 452, 26, n))
    o.append(T(515, 512, 0, '교회에서 배우고', '#ffe6a0', 16)); o.append(T(850, 512, 0, '가정에서 잇습니다', '#ffe6a0', 16))
    return ''.join(o)

TITLES = [('시안 1 · 빛의 다리 위로 말씀 카드', '교회에서 가정으로 말씀 카드가 건너감 (원래 컷의 「이어지는 선」을 살린 안). 어린이는 교회, 부모는 가정'),
          ('시안 2 · 한 주의 흐름 (일요일 → 월~토)', '일요일 교회 칸과 월~토 가정 칸을 나란히. 한 주가 지나면 다시 교회로 이어짐 (P2 하루의 흐름과 같은 구도)'),
          ('시안 3 · 한 장의 카드가 양쪽에', '위의 「오늘의 말씀」 카드에서 빛이 교회와 가정으로 갈라짐 (P2 위 카드 구도와 같음)')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">P1 「교회에서 배우고, 가정에서 잇습니다」 · 시안 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">P2(하나의 말씀)와 같은 풍 · 이모지 없음 · v1</text>')
for i, (fn, (t, sub)) in enumerate(zip([p1, p2, p3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
