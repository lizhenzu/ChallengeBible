# -*- coding: utf-8 -*-
# 17 「위기」 시안 C(폰 진도 막대) 개선 v2: 1컷(이어가던 날)과 2컷(멈춘 날)이 한눈에 다르게. 3컷 스토리보드.
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
g = {'__file__': os.path.join(HERE, 'make_crisis_v1.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]; exec(open(os.path.join(HERE, 'make_crisis_v1.py'), encoding='utf-8').read().split('\nA = [')[0], g)
BG, pic, cap, step, bubble, G, Y, W = (g[k] for k in ('BG', 'pic', 'cap', 'step', 'bubble', 'G', 'Y', 'W'))
DAYS = ['월', '화', '수', '목', '금', '토', '일']
def phone(bar, chips, dim=False, glow=False, title='도전!!!성경통독', ex=''):
    x, y, w, h = 330, 30, 300, 470
    o = ''
    if glow: o += f'<circle cx="{x+w/2}" cy="{y+h/2}" r="250" fill="#3af0a8" opacity=".16"/>'
    o += f'<ellipse cx="{x+w/2}" cy="{y+h+8}" rx="130" ry="12" fill="#000" opacity=".45"/><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="42" fill="#1a1f23"/><rect x="{x+8}" y="{y+8}" width="{w-16}" height="{h-16}" rx="35" fill="#f4fff9"/><rect x="{x+8}" y="{y+8}" width="{w-16}" height="62" rx="35" fill="#0e5a44"/><rect x="{x+8}" y="{y+40}" width="{w-16}" height="30" fill="#0e5a44"/><rect x="{x+w/2-34}" y="{y+20}" width="68" height="18" rx="9" fill="#000"/><text x="{x+w/2}" y="{y+64}" font-size="19" font-weight="900" fill="#fff" text-anchor="middle">{title}</text>'
    o += f'<text x="{x+28}" y="{y+112}" font-size="19" font-weight="900" fill="#1b2a24">나의 진도</text><rect x="{x+28}" y="{y+126}" width="{w-56}" height="22" rx="11" fill="#dfe9e4"/><rect x="{x+28}" y="{y+126}" width="{(w-56)*bar}" height="22" rx="11" fill="#0f7d63"/>'
    o += f'<text x="{x+28}" y="{y+184}" font-size="15" font-weight="800" fill="#6a8f80">이번 주 읽은 날</text>'
    for i, st in enumerate(chips):    # st: 'on' 읽음 · 'miss' 못 읽음 · 'cur' 오늘(응원으로 다시) · 'todo' 아직
        cx = x + 28 + i * 35
        o += f'<text x="{cx+14}" y="{y+208}" font-size="12" font-weight="800" fill="#6a8f80" text-anchor="middle">{DAYS[i]}</text>'
        if st == 'on': o += f'<rect x="{cx}" y="{y+216}" width="29" height="29" rx="8" fill="#0f7d63"/><path d="M{cx+7} {y+231} l6 6 l10 -13" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>'
        elif st == 'cur': o += f'<rect x="{cx}" y="{y+216}" width="29" height="29" rx="8" fill="#e8a21a"/><path d="M{cx+7} {y+231} l6 6 l10 -13" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>'
        elif st == 'miss': o += f'<rect x="{cx}" y="{y+216}" width="29" height="29" rx="8" fill="#fdeaea" stroke="#e5484d" stroke-width="2.5" stroke-dasharray="4 4"/><path d="M{cx+9} {y+225} l11 11 M{cx+20} {y+225} l-11 11" stroke="#e5484d" stroke-width="3" stroke-linecap="round"/>'
        else: o += f'<rect x="{cx}" y="{y+216}" width="29" height="29" rx="8" fill="#e8efeb"/>'
    o += ex
    if dim: o += f'<rect x="{x+8}" y="{y+70}" width="{w-16}" height="{h-78}" rx="0" fill="#0b2c24" opacity=".28"/>'
    return o
# 1컷: 7일 모두 읽음 · 진도 막대 길게 · 환하게 · 반짝임
P1 = BG + step('1', '이어가던 날') + phone(.82, ['on'] * 7, glow=True, ex='<text x="480" y="372" font-size="24" font-weight="900" fill="#0f7d63" text-anchor="middle">7일 연속!</text>') + pic('나', 170, 340, 66) + '<text x="170" y="440" font-size="22" font-weight="900" fill="#fff" text-anchor="middle">매일 읽는 중</text>' + cap('하루하루 진도가 쌓여요', 520, 30, G) + '<path d="M740 150 l12 -26 l12 26 l26 12 l-26 12 l-12 26 l-12 -26 l-26 -12Z" fill="#ffd95a"/>'
# 2컷: 앞 4일만 읽음, 뒤 3일은 빨간 ✕, 진도 막대는 중간에서 멈춤, 화면 어둡게, 쉬는 중 배지
P2 = BG + step('2', '멈춘 날') + phone(.38, ['on', 'on', 'on', 'on', 'miss', 'miss', 'miss'], dim=True, ex='<rect x="372" y="368" width="216" height="44" rx="22" fill="#e5484d"/><text x="480" y="398" font-size="22" font-weight="900" fill="#fff" text-anchor="middle">3일째 멈춤</text>') + pic('나_졸음', 170, 340, 66, True) + '<text x="170" y="440" font-size="22" font-weight="900" fill="#ff9d9d" text-anchor="middle">바쁘고 · 지치고 · 놓침</text>' + '<text x="800" y="210" font-size="30" font-weight="900" fill="#ff9d9d" text-anchor="middle">진도가 멈췄어요</text><text x="800" y="246" font-size="20" font-weight="800" fill="#cfeee0" text-anchor="middle">누구나 멈추는 날이 있어요</text>' + cap('하루만 건너뛰어도 길이 끊긴 것 같아요', 520, 28, Y)
# 3컷: 응원이 도착해 오늘 칸이 노랗게 켜지고 진도 막대가 다시 움직임
P3 = BG + step('3', '곁의 한마디') + phone(.5, ['on', 'on', 'on', 'on', 'miss', 'miss', 'cur'], glow=True, ex='<path d="M{0} 140 h60" stroke="#e8a21a" stroke-width="0"/>') + bubble(540, 100, 380, '오늘도 한 장, 같이 읽어요', '곁에서 도착한 응원') + pic('나', 170, 340, 66) + pic('엄마', 800, 380, 56) + '<text x="170" y="440" font-size="22" font-weight="900" fill="#fff" text-anchor="middle">다시 시작</text>' + cap('다시 한 걸음이면 돼요', 520, 30, G)
T = [('1 · 이어가던 날', '7일 모두 체크 · 막대 길게 · 환한 화면'), ('2 · 멈춘 날', '뒤 3일 빨간 ✕ · 막대 멈춤 · 어두운 화면'), ('3 · 곁의 한마디', '응원 도착 → 오늘 칸이 노랗게 켜짐')]
Wd = 1400
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {Wd} 800" width="{Wd}" height="800" font-family="Pretendard,sans-serif"><rect width="{Wd}" height="800" fill="#06201a"/>']
o.append('<text x="700" y="44" font-size="32" font-weight="800" fill="#fff" text-anchor="middle">17 「위기」 · 시안 C(폰 진도 막대) 개선 v2</text><text x="700" y="76" font-size="17" fill="#9fd5c1" text-anchor="middle">1컷과 2컷이 한눈에 다르게: 체크 · 막대 · 화면 밝기 · 표정 · 배지</text>')
for c, p in enumerate([P1, P2, P3]):
    x = 20 + c * 460
    o.append(f'<text x="{x}" y="116" font-size="22" font-weight="800" fill="{Y}">{T[c][0]}</text><text x="{x}" y="140" font-size="13" fill="#bff5dd">{T[c][1]}</text>')
    o.append(f'<svg x="{x}" y="152" width="440" height="248" viewBox="0 0 960 540" overflow="hidden"><g>{p}</g></svg><rect x="{x}" y="152" width="440" height="248" fill="none" stroke="#2f6f59" stroke-width="2"/>')
# 아래에 1컷 · 2컷 나란히 크게
for c, p in enumerate([P1, P2]):
    x = 20 + c * 690
    o.append(f'<text x="{x}" y="440" font-size="20" font-weight="800" fill="{Y}">{"1컷" if c == 0 else "2컷"} 크게</text><svg x="{x}" y="452" width="670" height="338" viewBox="0 0 960 540" overflow="hidden"><g>{p}</g></svg><rect x="{x}" y="452" width="670" height="338" fill="none" stroke="#2f6f59" stroke-width="2"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
