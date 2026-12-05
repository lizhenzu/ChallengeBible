# -*- coding: utf-8 -*-
# P1 「교회에서 배우고, 가정에서 잇습니다」 완전히 다른 시안 3종(P2와 같은 풍): 릴레이 · 퍼즐 · 두 컷 만화. 이모지 없음.
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_p1_style.py'), encoding='utf-8').read().split('\nTITLES = [')[0]
g = {'__file__': os.path.join(HERE, 'make_p1_style.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]
exec(src, g)
bg, T, av, left, c_, h_, MINT = (g[k] for k in ('bg', 'T', 'av', 'left', 'c_', 'h_', 'MINT'))

def pnl(x, y, w, h, c1, c2, uid, rx=16):
    return (f'<defs><linearGradient id="q{uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}" stop-opacity=".6"/></linearGradient></defs>'
            f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="url(#q{uid})" stroke="#9fd5c1" stroke-width="2"/>')

def baton(x, y, rot=-18):
    return (f'<g transform="translate({x},{y}) rotate({rot})"><ellipse cx="0" cy="0" rx="40" ry="20" fill="#ffe6a0" opacity=".28"/>'
            '<rect x="-30" y="-6" width="60" height="12" rx="6" fill="#fffaf0" stroke="#e8c77a" stroke-width="2"/>'
            f'<rect x="-8" y="-6" width="16" height="12" fill="{MINT}"/><rect x="-30" y="-6" width="9" height="12" rx="5" fill="#e0a63a"/><rect x="21" y="-6" width="9" height="12" rx="5" fill="#e0a63a"/></g>')

# 시안 1: 바통 릴레이 — 교회에서 받은 말씀을 아이가 달려 가정에 전한다
def a1():
    o = [bg('1'), left()]
    o.append(pnl(445, 140, 150, 250, '#3a2a5a', '#d9826a', 'a'))
    o.append(pnl(620, 140, 150, 250, '#2e6a8a', '#bfe8ff', 'b'))
    o.append(pnl(795, 140, 150, 250, '#2f7a63', '#e6ffb8', 'c'))
    o.append(T(520, 174, 0, '교회', '#fff', 20)); o.append(T(695, 174, 0, '아이', '#fff', 20)); o.append(T(870, 174, 0, '가정', '#fff', 20))
    o.append(c_(520, 322, .46, 'c1')); o.append(T(520, 366, 0, '말씀을 받고', '#fff', 15))
    o.append(f'<g transform="rotate(-8 695 268)">{av(695, 268, 44, "어린이")}</g>')
    o.append(T(695, 366, 0, '달려서 전하고', '#fff', 15))
    o.append(h_(870, 280, .62, 'h1')); o.append(av(842, 328, 22, '엄마')); o.append(av(898, 328, 22, '아빠'))
    o.append(T(870, 366, 0, '식탁에서 잇습니다', '#fff', 14))
    o.append(baton(607, 250, -20)); o.append(baton(782, 250, -20))
    o.append('<path d="M470 430 H920" stroke="#3ee7a8" stroke-width="3.5" stroke-linecap="round"/><path d="M906 420 l14 10 l-14 10" stroke="#3ee7a8" stroke-width="3.5" fill="none" stroke-linecap="round"/>')
    o.append(T(695, 480, 0, '배운 말씀을 들고, 가정까지 달립니다', '#ffe6a0', 18))
    return ''.join(o)

# 시안 2: 퍼즐 — 교회와 가정이 맞춰져 한 그림이 된다
def a2():
    o = [bg('2'), left()]
    o.append('<circle cx="690" cy="270" r="170" fill="url(#g2)" opacity=".55"/>')
    # 왼쪽 조각(교회) : 오른쪽에 튀어나온 매듭
    o.append('<defs><linearGradient id="pz1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a3a7a"/><stop offset="1" stop-color="#d9826a" stop-opacity=".8"/></linearGradient>'
             '<linearGradient id="pz2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f7a63"/><stop offset="1" stop-color="#e6ffb8" stop-opacity=".8"/></linearGradient></defs>')
    o.append('<path d="M448 130 H656 V228 A32 32 0 1 1 656 292 V400 H448 Z" fill="url(#pz1)" stroke="#d9fff0" stroke-width="3"/>')
    o.append('<path d="M706 130 H914 V400 H706 V292 A32 32 0 1 0 706 228 Z" fill="url(#pz2)" stroke="#d9fff0" stroke-width="3" transform="translate(22,0)"/>')
    o.append(c_(548, 300, .44, 'c2')); o.append(T(548, 172, 0, '교회', '#fff', 22)); o.append(av(548, 340, 26, '어린이')); o.append(T(548, 392, 0, '배움', '#ffe6a0', 15))
    o.append(h_(842, 262, .6, 'h2')); o.append(T(842, 170, 0, '가정', '#fff', 22)); o.append(av(842, 340, 26, '엄마')); o.append(T(842, 392, 0, '잇기', '#0e5a44', 16))
    o.append(f'<g transform="translate(712,206)"><rect x="-32" y="-22" width="64" height="44" rx="7" fill="#fffaf0" stroke="#e8c77a" stroke-width="2.5"/><text x="0" y="-4" font-size="13" font-weight="900" fill="#0e5a44" text-anchor="middle">말씀</text><rect x="-20" y="6" width="40" height="4" rx="2" fill="{MINT}"/></g>')
    o.append('<path d="M712 236 V256 M702 248 l10 10 l10 -10" stroke="#3ee7a8" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
    o.append(T(690, 454, 0, '두 조각이 맞춰지면, 말씀이 삶이 됩니다', '#ffe6a0', 18))
    return ''.join(o)

# 시안 3: 두 컷 만화 — 일요일 교회 / 월요일 아침 식탁
def bubble(x, y, w, h, tip):
    tx = tip[0]
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="14" fill="#fffaf0" stroke="#e8c77a" stroke-width="2.5"/>'
            f'<path d="M{tx-9} {y+h-1} L{tip[0]} {tip[1]} L{tx+11} {y+h-1}" fill="#fffaf0" stroke="#e8c77a" stroke-width="2.5" stroke-linejoin="round"/>'
            f'<path d="M{tx-7} {y+h-1.5} H{tx+9}" stroke="#fffaf0" stroke-width="4"/>')
def a3():
    o = [bg('3'), left()]
    o.append(pnl(440, 100, 236, 340, '#3a2a5a', '#d9826a', 'a'))
    o.append(pnl(700, 100, 236, 340, '#2f7a63', '#e6ffb8', 'b'))
    o.append(f'<rect x="458" y="114" width="110" height="28" rx="14" fill="#10231d"/><text x="513" y="134" font-size="15" font-weight="800" fill="#ffe6a0" text-anchor="middle">일요일 · 교회</text>')
    o.append(f'<rect x="718" y="114" width="142" height="28" rx="14" fill="#10231d"/><text x="789" y="134" font-size="15" font-weight="800" fill="#ffe6a0" text-anchor="middle">월요일 아침 · 집</text>')
    o.append(bubble(456, 164, 204, 42, (600, 238)))
    o.append('<text x="558" y="190" font-size="15" font-weight="900" fill="#0e5a44" text-anchor="middle">오늘 말씀 꼭 기억할게요!</text>')
    o.append(c_(512, 410, .6, 'c3')); o.append(av(602, 290, 38, '어린이'))
    o.append(bubble(714, 164, 208, 64, (884, 266)))
    o.append('<text x="818" y="190" font-size="15" font-weight="900" fill="#0e5a44" text-anchor="middle">어제 교회에서 배운</text><text x="818" y="212" font-size="15" font-weight="900" fill="#0e5a44" text-anchor="middle">말씀, 같이 읽어요</text>')
    o.append('<ellipse cx="818" cy="396" rx="104" ry="26" fill="#8a5a38"/><ellipse cx="818" cy="390" rx="104" ry="24" fill="#a8703f"/>')
    o.append(f'<g transform="translate(818,384)"><rect x="-22" y="-12" width="44" height="26" rx="4" fill="#fffaf0" stroke="#e8c77a" stroke-width="2"/><rect x="-12" y="-4" width="24" height="3.5" rx="1.7" fill="{MINT}"/><rect x="-12" y="3" width="16" height="3.5" rx="1.7" fill="#9c8a63" opacity=".6"/></g>')
    o.append(av(750, 346, 30, '아빠')); o.append(av(818, 336, 30, '엄마')); o.append(av(886, 346, 30, '어린이'))
    o.append('<path d="M681 270 l12 0 M688 261 l9 9 l-9 9" stroke="#3ee7a8" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
    o.append(T(688, 480, 0, '일요일에 배우고, 월요일 식탁에서 잇습니다', '#ffe6a0', 18))
    return ''.join(o)


TITLES = [('시안 1 · 바통 릴레이', '교회에서 받은 말씀(바통)을 아이가 들고 달려 가정에 전함. 건물 대신 「전달하는 사람」이 주인공'),
          ('시안 2 · 두 조각 퍼즐', '교회 조각과 가정 조각이 맞물려 하나가 됨. 가운데에 말씀 카드가 딸깍 끼워짐'),
          ('시안 3 · 두 컷 만화', '일요일 교회에서 아이가 다짐 → 월요일 아침 식탁에서 가족이 같은 말씀을 읽음 (말풍선으로 이야기를 보여 줌)')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">P1 「교회에서 배우고, 가정에서 잇습니다」 · 완전히 다른 시안 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">P2(하나의 말씀)와 같은 풍 · 이모지 없음 · v2</text>')
for i, (fn, (t, sub)) in enumerate(zip([a1, a2, a3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
