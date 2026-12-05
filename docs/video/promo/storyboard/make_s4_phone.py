# -*- coding: utf-8 -*-
# S4 시안 1을 폰 프레임으로: 네 도전이 각각 폰 한 대 안의 카드. 가지런히 · 엇갈려 · 바닥 반사 3종. 이모지 없음.
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_s4_four.py'), encoding='utf-8').read().split('\nTITLES = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_s4_four.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]; exec(src, g)
bg, av, ic, title, foot, C = (g[k] for k in ('bg', 'av', 'ic', 'title', 'foot', 'C'))
DEFS = ('<defs><linearGradient id="bz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7b848b"/><stop offset=".2" stop-color="#2a2f33"/><stop offset=".55" stop-color="#0f1215"/><stop offset="1" stop-color="#5a6268"/></linearGradient>'
        '<linearGradient id="scr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b8a69"/><stop offset="1" stop-color="#0b4a39"/></linearGradient>'
        '<linearGradient id="gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient>'
        '<linearGradient id="rf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3ee7a8" stop-opacity=".28"/><stop offset="1" stop-color="#3ee7a8" stop-opacity="0"/></linearGradient>'
        '<filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="10"/></filter></defs>')
PW, PH = 196, 310
def phone(i, cx, y, rot=0, refl=False):
    n, name, sub, pre, who = C[i]; x = cx - PW / 2
    o = f'<g transform="rotate({rot} {cx} {y+PH/2})">'
    o += f'<ellipse cx="{cx+10}" cy="{y+PH+8}" rx="{PW*.46}" ry="13" fill="#000" opacity=".5" filter="url(#sh)"/>'
    o += f'<rect x="{x}" y="{y}" width="{PW}" height="{PH}" rx="32" fill="url(#bz)"/><rect x="{x+6}" y="{y+6}" width="{PW-12}" height="{PH-12}" rx="27" fill="#050607"/>'
    sx, sy, sw, sh_ = x + 11, y + 11, PW - 22, PH - 22
    o += f'<rect x="{sx}" y="{sy}" width="{sw}" height="{sh_}" rx="22" fill="url(#scr)" stroke="#6fd7b0" stroke-width="1.5"/>'
    o += f'<rect x="{cx-26}" y="{sy+7}" width="52" height="14" rx="7" fill="#000"/>'
    o += f'<text x="{sx+16}" y="{sy+54}" font-size="20" font-weight="900" fill="#9ff0cf">{n}</text>'
    o += av(round(sx + sw - 38), sy + 50, 24, who)
    o += f'<g>{ic(i, cx - 22, sy + 112, 1.35)}</g>'
    o += f'<text x="{sx+16}" y="{sy+176}" font-size="14" font-weight="800" fill="#bff5dd">{pre}</text><text x="{sx+16}" y="{sy+206}" font-size="{28 if i<3 else 22}" font-weight="900" fill="#fff">{name}</text>'
    o += f'<rect x="{sx+12}" y="{sy+224}" width="{sw-24}" height="28" rx="14" fill="#10231d" opacity=".55"/><text x="{cx}" y="{sy+243}" font-size="12.5" font-weight="800" fill="#d9fff0" text-anchor="middle">{sub}</text>'
    o += f'<path d="M{x+8} {y+PH-8} L{x+8} {y+34} Q{x+8} {y+8} {x+36} {y+8} L{x+PW-40} {y+8} Z" fill="url(#gl)"/></g>'
    if refl:
        o += f'<rect x="{x+10}" y="{y+PH+4}" width="{PW-20}" height="60" rx="20" fill="url(#rf)"/>'
    return o
def a():
    o = [bg('1'), DEFS, title(480, 72, 42)]
    for i in range(4): o.append(phone(i, 143 + i * 224, 112))
    o.append(foot(504, 27)); return ''.join(o)
def b():
    o = [bg('2'), DEFS, title(480, 72, 42)]
    for i in range(4): o.append(phone(i, 143 + i * 224, 112 + (-14 if i % 2 else 22), (-3, 2, -2, 3)[i]))
    o.append(foot(504, 27)); return ''.join(o)
def c():
    o = [bg('3'), DEFS, title(480, 72, 42)]
    for i in range(4): o.append(phone(i, 143 + i * 224, 100, 0, True))
    o.append('<rect x="30" y="418" width="900" height="3" fill="#6ee7b7" opacity=".25"/>')
    o.append(foot(500, 27)); return ''.join(o)
TITLES = [('폰 프레임 1 · 가지런히 네 대', '시안 1의 네 카드를 폰 한 대씩으로. 크기 · 간격 모두 같음'),
          ('폰 프레임 2 · 엇갈려 살짝 기울임', '위아래로 엇갈리고 조금씩 기울어 생동감. 크기는 같음'),
          ('폰 프레임 3 · 바닥에 비치는 빛', '네 대가 같은 선 위에 서고 화면 빛이 바닥에 번짐')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">S4 시안 1 · 폰 프레임 버전 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">문구는 원래 컷 그대로 · 숫자 · 점수 없음 · 이모지 없음 · v2</text>')
for i, (fn, (t, sub)) in enumerate(zip([a, b, c], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
