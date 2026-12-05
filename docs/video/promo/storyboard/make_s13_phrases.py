# -*- coding: utf-8 -*-
# 응원 문구 예시(말풍선 3개 + 「무슨 말을 보낼지 몰라도 괜찮아요」) 시안 3종(P2 풍): 폰 채팅 · 아바타 말풍선 · 문구 고르기 앱 화면. 이모지 · 점수 없음.
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_s11_cheer.py'), encoding='utf-8').read().split('\nTITLES = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_s11_cheer.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]
exec(src, g)
bg, av, pill, star, MINT = (g[k] for k in ('bg', 'av', 'pill', 'star', 'MINT'))
P = [('오늘도 한 장, 같이 읽어요', '#fff1cf', '청년'), ('멈춰도 괜찮아요, 내일 같이 해요', '#e8f3ec', '친구'), ('당신이 자랑스럽습니다', '#fbe3ea', '엄마')]
CAP = '무슨 말을 보낼지 몰라도 괜찮아요'

def bubble(x, y, w, h, text, col, fs=20, tail=None):
    s = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{h/2.4:.0f}" fill="{col}"/>'
    if tail == 'l': s += f'<path d="M{x+8} {y+h-14} L{x-12} {y+h+4} L{x+30} {y+h-2} Z" fill="{col}"/>'
    if tail == 'r': s += f'<path d="M{x+w-8} {y+h-14} L{x+w+12} {y+h+4} L{x+w-30} {y+h-2} Z" fill="{col}"/>'
    return s + f'<text x="{x+w/2}" y="{y+h/2+fs*.35:.0f}" font-size="{fs}" font-weight="900" fill="#1c2a24" text-anchor="middle">{text}</text>'

def cap(x, y, fs=24, anchor='middle'):
    return f'<text x="{x}" y="{y}" font-size="{fs}" font-weight="800" fill="#bff5dd" text-anchor="{anchor}">{CAP}</text>'

# 시안 1: 폰 채팅 화면 — 한 화면에 세 응원이 차례로 도착
def h1():
    o = [bg('1')]
    px, py, pw, ph = 300, 24, 360, 452
    o.append(f'<rect x="{px}" y="{py}" width="{pw}" height="{ph}" rx="30" fill="#10231d" stroke="#9fd5c1" stroke-width="4"/><rect x="{px+12}" y="{py+14}" width="{pw-24}" height="{ph-28}" rx="20" fill="#f4fff9"/>')
    o.append(f'<rect x="{px+12}" y="{py+14}" width="{pw-24}" height="48" rx="20" fill="#0e5a44"/><rect x="{px+12}" y="{py+40}" width="{pw-24}" height="22" fill="#0e5a44"/><text x="{px+pw/2}" y="{py+46}" font-size="18" font-weight="900" fill="#fff" text-anchor="middle">응원 도착</text>')
    for i, (t, col, who) in enumerate(P):
        y = py + 84 + i * 112
        o.append(av(px + 52, y + 34, 24, who))
        o.append(bubble(px + 86, y, 250, 64, t, col, 14, 'l'))
    o.append(cap(480, 512, 22))
    for x, y, s in ((120, 120, 9), (150, 330, 6), (840, 150, 7), (800, 380, 10)):
        o.append(star(x, y, s))
    return ''.join(o)

# 시안 2: 아바타 말풍선 — 원래 지그재그를 보낸 사람 얼굴과 함께
def h2():
    o = [bg('2')]
    rows = [(60, 52, 'l'), (190, 168, 'r'), (60, 284, 'l')]
    for (t, col, who), (x, y, side) in zip(P, rows):
        w = 470
        if side == 'l':
            o.append(av(x + 40, y + 44, 38, who)); o.append(bubble(x + 96, y + 6, w, 76, t, col, 22, 'l'))
        else:
            bx = 960 - 60 - 96 - w + 56
            o.append(bubble(bx - 56 + 20, y + 6, w, 76, t, col, 22, 'r')); o.append(av(960 - 60 - 40, y + 44, 38, who))
    o.append(star(120, 470, 11)); o.append(star(840, 470, 11))
    o.append(cap(480, 480, 28))
    return ''.join(o)

# 시안 3: 문구 고르기 앱 화면 — 고르기만 하면 되는 추천 응원
def h3():
    o = [bg('3')]
    o.append(f'<text x="40" y="150" font-size="44" font-weight="900" fill="#fff">무슨 말을 보낼지</text><text x="40" y="206" font-size="44" font-weight="900" fill="#fff">몰라도 <tspan fill="#3ee7a8">괜찮아요</tspan></text>')
    o.append(av(110, 360, 52, '나'))
    o.append(bubble(176, 318, 250, 64, '골라서 보내면 돼요', '#e8f3ec', 19, 'l'))
    o.append('<rect x="40" y="46" width="152" height="40" rx="20" fill="none" stroke="#e5fff3" stroke-width="2.4"/><text x="116" y="73" font-size="19" font-weight="800" fill="#fff" text-anchor="middle" letter-spacing="1.5">CHEER</text>')
    px, py, pw, ph = 520, 24, 360, 492
    o.append(f'<rect x="{px}" y="{py}" width="{pw}" height="{ph}" rx="30" fill="#10231d" stroke="#9fd5c1" stroke-width="4"/><rect x="{px+12}" y="{py+14}" width="{pw-24}" height="{ph-28}" rx="20" fill="#f4fff9"/>')
    o.append(f'<rect x="{px+12}" y="{py+14}" width="{pw-24}" height="48" rx="20" fill="#0e5a44"/><rect x="{px+12}" y="{py+40}" width="{pw-24}" height="22" fill="#0e5a44"/><text x="{px+pw/2}" y="{py+46}" font-size="18" font-weight="900" fill="#fff" text-anchor="middle">응원 보내기</text>')
    o.append(f'<text x="{px+32}" y="{py+92}" font-size="14" font-weight="800" fill="#4d7a69">마음에 드는 말을 골라 보세요</text>')
    for i, (t, col, who) in enumerate(P):
        y = py + 108 + i * 84; sel = (i == 1)
        o.append(f'<rect x="{px+28}" y="{y}" width="{pw-56}" height="64" rx="16" fill="{col}" stroke="{MINT if sel else "#cfe6db"}" stroke-width="{3 if sel else 1.5}"/>')
        o.append(f'<text x="{px+pw/2-8}" y="{y+37}" font-size="14.5" font-weight="900" fill="#1c2a24" text-anchor="middle">{t}</text>')
        if sel: o.append(f'<circle cx="{px+pw-52}" cy="{y+32}" r="12" fill="{MINT}"/><path d="M{px+pw-58} {y+32} l5 5 l9 -10" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
    o.append(f'<rect x="{px+72}" y="{py+ph-96}" width="{pw-144}" height="46" rx="23" fill="{MINT}"/><text x="{px+pw/2}" y="{py+ph-66}" font-size="18" font-weight="900" fill="#fff" text-anchor="middle">보내기</text>')
    return ''.join(o)

TITLES = [('시안 1 · 폰 채팅 화면', '한 화면 안에 세 응원이 차례로 도착(보낸 사람 얼굴 포함). 아래에 「무슨 말을 보낼지 몰라도 괜찮아요」'),
          ('시안 2 · 얼굴이 보이는 말풍선', '원래 지그재그 말풍선을 그대로, 보낸 사람 얼굴을 옆에 붙임. 큰 글씨로 읽기 쉬움'),
          ('시안 3 · 문구 고르기 화면', '「몰라도 괜찮아요」를 앱 기능으로: 추천 응원 문구를 고르고 보내기. 「골라서 보내면 돼요」는 새 문구(임시)')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">응원 문구 예시 컷 · 시안 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">문구는 원래 컷 그대로 · P2 풍 · 숫자 · 점수 없음 · 이모지 없음 · v1</text>')
for i, (fn, (t, sub)) in enumerate(zip([h1, h2, h3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
