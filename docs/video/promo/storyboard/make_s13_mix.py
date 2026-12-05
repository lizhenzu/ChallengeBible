# -*- coding: utf-8 -*-
# 응원 문구 컷 합작 시안(시안 1의 폰 채팅 + 시안 3의 「나」와 말풍선) 3종. 이모지 · 점수 없음.
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_s13_phrases.py'), encoding='utf-8').read().split('\nTITLES = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_s13_phrases.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]
exec(src, g)
bg, av, star, bubble, cap, P, MINT = (g[k] for k in ('bg', 'av', 'star', 'bubble', 'cap', 'P', 'MINT'))

def chat(px, py, pw=340, ph=452, fs=13.5):
    o = f'<rect x="{px}" y="{py}" width="{pw}" height="{ph}" rx="30" fill="#10231d" stroke="#9fd5c1" stroke-width="4"/><rect x="{px+12}" y="{py+14}" width="{pw-24}" height="{ph-28}" rx="20" fill="#f4fff9"/>'
    o += f'<rect x="{px+12}" y="{py+14}" width="{pw-24}" height="48" rx="20" fill="#0e5a44"/><rect x="{px+12}" y="{py+40}" width="{pw-24}" height="22" fill="#0e5a44"/><text x="{px+pw/2}" y="{py+46}" font-size="18" font-weight="900" fill="#fff" text-anchor="middle">응원 도착</text>'
    for i, (t, col, who) in enumerate(P):
        y = py + 84 + i * 112
        o += av(px + 50, y + 34, 24, who) + bubble(px + 84, y, pw - 108, 64, t, col, fs, 'l')
    return o

def me(x, y, r, text, w=250, side='r'):
    return av(x, y, r, '나') + (bubble(x + r + 14, y - 34, w, 64, text, '#e8f3ec', 19, 'l') if side == 'r' else bubble(x - r - 14 - w, y - 34, w, 64, text, '#e8f3ec', 19, 'r'))

def head(x, y, fs=44, anchor='start'):
    return (f'<text x="{x}" y="{y}" font-size="{fs}" font-weight="900" fill="#fff" text-anchor="{anchor}">무슨 말을 보낼지</text>'
            f'<text x="{x}" y="{y+fs*1.27:.0f}" font-size="{fs}" font-weight="900" fill="#fff" text-anchor="{anchor}">몰라도 <tspan fill="#3ee7a8">괜찮아요</tspan></text>')

# 시안 1: 왼쪽 문구 + 「나」, 오른쪽 폰 채팅
def m1():
    o = [bg('1'), head(40, 150)]
    o.append('<rect x="40" y="46" width="152" height="40" rx="20" fill="none" stroke="#e5fff3" stroke-width="2.4"/><text x="116" y="73" font-size="19" font-weight="800" fill="#fff" text-anchor="middle" letter-spacing="1.5">CHEER</text>')
    o.append(me(110, 360, 52, '골라서 보내면 돼요', 250))
    o.append(chat(540, 44, 340, 452))
    o.append(star(500, 120, 9)); o.append(star(920, 90, 7))
    return ''.join(o)

# 시안 2: 가운데 폰 채팅, 「나」가 왼쪽 아래에서 말풍선, 문구는 아래
def m2():
    o = [bg('2')]
    o.append(chat(500, 24, 340, 430))
    o.append(me(110, 330, 52, '골라서 보내면 돼요', 210))
    o.append(star(900, 130, 9)); o.append(star(920, 330, 7)); o.append(star(260, 150, 8))
    o.append(cap(480, 510, 26))
    return ''.join(o)

# 시안 3: 폰 채팅을 왼쪽에, 「나」와 큰 문구는 오른쪽
def m3():
    o = [bg('3')]
    o.append(chat(60, 44, 340, 452))
    o.append(head(470, 150, 42))
    o.append(av(560, 370, 54, '나')); o.append(bubble(630, 336, 250, 64, '골라서 보내면 돼요', '#e8f3ec', 19, 'l'))
    o.append(star(440, 84, 8)); o.append(star(900, 90, 8)); o.append(star(920, 470, 9))
    return ''.join(o)

TITLES = [('합작 1 · 왼쪽 문구와 「나」, 오른쪽 폰', '시안 3의 큰 문구와 「나」 말풍선 + 시안 1의 폰 채팅(세 응원 도착)'),
          ('합작 2 · 가운데 폰, 「나」는 아래 왼쪽', '폰이 가운데에서 응원을 보여 주고, 「나」가 옆에서 말풍선. 문구는 아래 한 줄'),
          ('합작 3 · 왼쪽 폰, 오른쪽 문구와 「나」', '폰 채팅을 왼쪽에 두고, 오른쪽에 큰 문구와 「나」 말풍선')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">응원 문구 컷 · 합작 시안 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">시안 1의 폰 채팅 + 시안 3의 「나」 · 말풍선 · 「골라서 보내면 돼요」는 새 문구(임시) · v2</text>')
for i, (fn, (t, sub)) in enumerate(zip([m1, m2, m3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
