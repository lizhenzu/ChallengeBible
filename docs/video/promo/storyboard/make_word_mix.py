# -*- coding: utf-8 -*-
# P2 「하나의 말씀」 v3: 2안(여러 매체) + 3안(세대별 사람) 혼합 3종. 칠판 -> 교회 새벽기도. 이모지 없음.
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_word_variants.py'), encoding='utf-8').read().split('TITLES = ')[0]
g = {'__file__': os.path.join(HERE, 'make_word_variants.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]
exec(src, g)
globals().update({k: g[k] for k in ('church','bg','left_text','beam','card','media_phone','media_bible','media_note','b64','VERSE','MINT')})

def dawn(x, y):
    return (f'<g transform="translate({x},{y})"><defs><linearGradient id="dwn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2a5a"/><stop offset=".6" stop-color="#d9826a"/><stop offset="1" stop-color="#ffd98a"/></linearGradient></defs>'
            '<rect x="-66" y="-46" width="132" height="92" rx="6" fill="url(#dwn)" stroke="#9fd5c1" stroke-width="2"/>'
            '<circle cx="0" cy="22" r="18" fill="#fff2b8" opacity=".9"/>'
            + church(0, 40, .3, '#e8e1cf', '#bdb59f', '#3b4a63', '#27324a', '#ffd98a', uid='dw', halo=False)
            + f'<rect x="-58" y="-40" width="116" height="16" rx="8" fill="#fffaf0" opacity=".95"/><text x="0" y="-28.5" font-size="9.5" font-weight="900" fill="#0e5a44" text-anchor="middle">{VERSE}</text></g>')

def av(x, y, r, name):
    return (f'<circle cx="{x}" cy="{y}" r="{r+2}" fill="#0b3b2e"/><image href="{b64(name)}" x="{x-r}" y="{y-r}" width="{2*r}" height="{2*r}"/>'
            f'<circle cx="{x}" cy="{y}" r="{r+1}" fill="none" stroke="#9fd5c1" stroke-width="3"/>')

def T(x, y, s, t, fill='#d9fff0', fs=15):
    return f'<text x="{x}" y="{y}" font-size="{fs}" font-weight="800" fill="{fill}" text-anchor="middle">{t}</text>'

MEDIA = [(media_phone, '성경미션 · 앱', '청소년'), (media_bible, '성경통독 · 종이 성경', '할아버지'), (media_note, '성경필사 · 노트', '엄마'), (dawn, '교회 · 새벽기도', '나')]

# 시안 1: 가운데 구절 + 네 매체, 각 매체 옆에 그 사람
def m1():
    o = [bg('1', '#04241c', '#0e5a44'), left_text()]
    cx, cy = 690, 270
    pos = [(560, 135, 480, 175), (830, 135, 912, 175), (560, 405, 480, 445), (830, 405, 912, 445)]
    o.append(f'<circle cx="{cx}" cy="{cy}" r="120" fill="url(#g1)" opacity=".8"/>')
    for (x, y, ax, ay) in pos: o.append(beam(cx, cy, x, y))
    o.append(f'<rect x="{cx-112}" y="{cy-34}" width="224" height="68" rx="34" fill="#fffaf0" stroke="#e8c77a" stroke-width="3"/>'
             f'<text x="{cx}" y="{cy-6}" font-size="15" font-weight="900" fill="#0e5a44" text-anchor="middle">시편 23:1</text>'
             f'<text x="{cx}" y="{cy+18}" font-size="16" font-weight="900" fill="#0e5a44" text-anchor="middle">{VERSE}</text>')
    for (fn, lab, who), (x, y, ax, ay) in zip(MEDIA, pos):
        o.append(fn(x, y)); o.append(av(ax, ay, 27, who))
        o.append(T((x+ax)/2, (y if y < 300 else y) + 84, 0, lab, fs=14))
    return ''.join(o)

# 시안 2: 큰 말씀 카드가 네 갈래로, 매체 아래에 사람
def m2():
    o = [bg('2', '#04241c', '#0e5a44'), left_text()]
    xs = [510, 630, 750, 870]
    o.append('<circle cx="690" cy="112" r="120" fill="url(#g2)" opacity=".8"/>')
    for x in xs: o.append(beam(690, 156, x, 232, (x-690)*.3))
    o.append(f'<g transform="translate(690,108)"><rect x="-120" y="-44" width="240" height="88" rx="12" fill="#fffaf0" stroke="#e8c77a" stroke-width="3"/>'
             f'<text x="0" y="-14" font-size="15" font-weight="900" fill="#b9954f" text-anchor="middle">오늘의 말씀 · 시편 23:1</text>'
             f'<text x="0" y="16" font-size="20" font-weight="900" fill="#0e5a44" text-anchor="middle">{VERSE}</text><rect x="-60" y="28" width="120" height="4" rx="2" fill="{MINT}"/></g>')
    for x, (fn, lab, who) in zip(xs, MEDIA):
        o.append(f'<g transform="translate({x},295) scale(.78)">{fn(0, 0)}</g>')
        o.append(f'<line x1="{x}" y1="350" x2="{x}" y2="378" stroke="#d9fff0" stroke-width="2" stroke-dasharray="2 6" opacity=".7"/>')
        o.append(av(x, 420, 38, who)); o.append(T(x, 482, 0, lab.split(' · ')[1] if False else lab, fs=13))
    o.append(T(690, 518, 0, '같은 말씀, 다른 자리, 다른 사람', '#ffe6a0', 19))
    return ''.join(o)

# 시안 3: 하루의 흐름(새벽 · 아침 · 낮 · 밤) 같은 말씀
def m3():
    o = [bg('3', '#04241c', '#0e5a44'), left_text()]
    xs = [500, 620, 740, 860]
    cols = [('#3a2a5a', '#d9826a'), ('#2e6a8a', '#bfe8ff'), ('#2f7a63', '#e6ffb8'), ('#0a1f3a', '#27406a')]
    order = [3, 0, 1, 2]  # 새벽기도 -> 앱 -> 종이 성경 -> 노트
    times = ['새벽', '아침', '낮', '밤']
    for i, (x, k) in enumerate(zip(xs, order)):
        c1, c2 = cols[i]
        o.append(f'<defs><linearGradient id="tp{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}" stop-opacity=".55"/></linearGradient></defs>')
        o.append(f'<rect x="{x-54}" y="64" width="108" height="396" rx="16" fill="url(#tp{i})" stroke="#9fd5c1" stroke-width="2" opacity=".95"/>')
        o.append(T(x, 96, 0, times[i], '#fff', 20))
        fn, lab, who = MEDIA[k]
        o.append(f'<g transform="translate({x},205) scale(.74)">{fn(0, 0)}</g>')
        o.append(T(x, 282, 0, lab.split(' · ')[1], fs=13))
        o.append(f'<line x1="{x}" y1="296" x2="{x}" y2="332" stroke="#d9fff0" stroke-width="2" stroke-dasharray="2 6" opacity=".7"/>')
        o.append(av(x, 380, 36, who))
        o.append(T(x, 446, 0, who, fs=14))
    o.append(f'<path d="M446 478 H914" stroke="{MINT}" stroke-width="4" stroke-linecap="round"/>')
    o.append(T(680, 512, 0, '하루 종일, 같은 말씀 · 시편 23:1', '#ffe6a0', 19))
    return ''.join(o)

TITLES = [('혼합 1 · 가운데 구절 + 네 자리의 사람', '2안 구도 그대로, 매체마다 그 사람이 함께 있음 (청소년-앱 · 할아버지-종이 성경 · 엄마-노트 · 나-새벽기도)'),
          ('혼합 2 · 큰 말씀 카드가 네 갈래로', '3안 구도에 2안의 매체를 얹음. 카드에서 갈라진 빛이 매체와 사람에게 차례로 닿음'),
          ('혼합 3 · 하루의 흐름 (새벽 · 아침 · 낮 · 밤)', '같은 말씀이 새벽기도 → 앱 → 종이 성경 → 노트로 하루 종일 이어짐 (시간 순서로 보여 주는 새 구도)')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">P2 「하나의 말씀」 · 혼합 시안 3종 (2안 + 3안)</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">칠판 → 교회 새벽기도로 교체 · 핸드폰 포함 · 이모지 없음 · v3</text>')
for i, (fn, (t, sub)) in enumerate(zip([m1, m2, m3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
