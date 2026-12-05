# -*- coding: utf-8 -*-
# 호기심 전환 컷 B0 — 첨부 시안과 같은 소재(잠긴 문 · 선물 상자 · 폰 속 잠긴 카드)를 더 정교하게(입체 · 빛 · 질감). 이모지 없음.
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_b0_secret.py'), encoding='utf-8').read().split('\nTITLES = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_b0_secret.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]; exec(src, g)
bg, av, pill, star, head, LAB, Y = (g[k] for k in ('bg', 'av', 'pill', 'star', 'head', 'LAB', 'Y'))
DEFS = ('<defs><filter id="bl8" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter><filter id="bl3" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>'
        '<linearGradient id="dr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14594a"/><stop offset=".55" stop-color="#0a3a2f"/><stop offset="1" stop-color="#062820"/></linearGradient>'
        '<linearGradient id="st" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9fd8c4"/><stop offset=".5" stop-color="#dff7ec"/><stop offset="1" stop-color="#7fbfa9"/></linearGradient>'
        '<linearGradient id="seam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4b8" stop-opacity="0"/><stop offset=".5" stop-color="#ffe27a"/><stop offset="1" stop-color="#fff4b8" stop-opacity=".9"/></linearGradient>'
        '<linearGradient id="gb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#27a07f"/><stop offset="1" stop-color="#0b5d49"/></linearGradient>'
        '<linearGradient id="gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34c19a"/><stop offset="1" stop-color="#0f7d63"/></linearGradient>'
        '<linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a0"/><stop offset="1" stop-color="#e0a92a"/></linearGradient>'
        '<linearGradient id="beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff3b0" stop-opacity=".75"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></linearGradient>'
        '<linearGradient id="ph" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b959c"/><stop offset=".25" stop-color="#2a2f33"/><stop offset=".6" stop-color="#0f1215"/><stop offset="1" stop-color="#5f6a71"/></linearGradient></defs>')
def qmark(x, y, s=1.0, col=Y):
    return f'<text x="{x}" y="{y}" font-size="{110*s:.0f}" font-weight="900" fill="{col}" text-anchor="middle" filter="url(#bl3)" opacity=".9">?</text><text x="{x}" y="{y}" font-size="{110*s:.0f}" font-weight="900" fill="#fff6c8" text-anchor="middle">?</text>'
def lockic(x, y, s=1.0, col='#bff5dd'):
    return f'<g transform="translate({x},{y}) scale({s})" fill="none" stroke="{col}" stroke-width="4" stroke-linecap="round"><rect x="-15" y="-4" width="30" height="24" rx="6" fill="{col}" fill-opacity=".25"/><path d="M-10 -4 V-13 a10 10 0 0 1 20 0 V-4"/><circle cx="0" cy="9" r="3" fill="{col}"/></g>'

def k1():  # 석재 아치 문: 문틈의 금빛 빛, 바닥에 번지는 빛
    o = [bg('1'), DEFS, head(480, 52, 100, 'middle', 30, 42)]
    for i, cx in enumerate((200, 480, 760)):
        x, y, w, h = cx - 92, 150, 184, 290
        o.append(f'<ellipse cx="{cx}" cy="{y+h+6}" rx="170" ry="30" fill="#ffd95a" opacity=".28" filter="url(#bl8)"/><ellipse cx="{cx}" cy="{y+h+4}" rx="100" ry="13" fill="#fff6c8" opacity=".6"/>')
        o.append(f'<path d="M{x-12} {y+h} V{y+88} a{w/2+12} {w/2+12} 0 0 1 {w+24} 0 V{y+h} Z" fill="url(#st)" opacity=".95"/>')   # 돌 틀
        o.append(f'<path d="M{x} {y+h} V{y+86} a{w/2} {w/2} 0 0 1 {w} 0 V{y+h} Z" fill="url(#dr)"/>')                                  # 문짝
        o.append(f'<path d="M{x+14} {y+h-6} V{y+90} a{w/2-14} {w/2-14} 0 0 1 {w-28} 0 V{y+h-6}" fill="none" stroke="#1f8a70" stroke-width="2.5" opacity=".8"/>')
        o.append(f'<rect x="{cx-3}" y="{y+40}" width="6" height="{h-44}" rx="3" fill="url(#seam)" filter="url(#bl3)"/><rect x="{cx-1.5}" y="{y+44}" width="3" height="{h-52}" fill="#fff6c8"/>')   # 문틈 빛
        o.append(f'<path d="M{cx-4} {y+h} L{cx-70} {y+h+50} H{cx+70} L{cx+4} {y+h}Z" fill="#ffe27a" opacity=".18"/>')
        o.append(qmark(cx, y + 128, .78) + lockic(cx, y + 212, 1.05) + f'<circle cx="{x+w-26}" cy="{y+190}" r="8" fill="url(#gd)"/>')
        o.append(pill(cx, y + h + 50, LAB[i], 128))
    o.append(av(890, 470, 36, '나')); o.append(star(60, 120, 10)); o.append(star(900, 150, 9))
    return ''.join(o)

def box(cx, y, w, h, i):
    x = cx - w / 2
    o = f'<ellipse cx="{cx}" cy="{y+h+10}" rx="{w*.72}" ry="14" fill="#000" opacity=".45"/>'
    o += f'<path d="M{cx-26} {y-6} L{cx-72} {y-120} L{cx+72} {y-120} L{cx+26} {y-6}Z" fill="url(#beam)"/>'   # 뚜껑 틈에서 솟는 빛
    o += f'<rect x="{x}" y="{y+34}" width="{w}" height="{h-34}" rx="12" fill="url(#gb)"/><rect x="{x}" y="{y+34}" width="{w}" height="12" fill="#000" opacity=".15"/>'
    o += f'<rect x="{x-8}" y="{y}" width="{w+16}" height="44" rx="12" fill="url(#gl)"/><rect x="{x-8}" y="{y+36}" width="{w+16}" height="7" fill="#06382d" opacity=".5"/>'
    o += f'<rect x="{x-4}" y="{y+2}" width="{w+8}" height="9" rx="4" fill="#fff" opacity=".22"/>'
    o += f'<rect x="{cx-13}" y="{y}" width="26" height="{h}" fill="url(#gd)"/><rect x="{cx-13}" y="{y}" width="8" height="{h}" fill="#fff" opacity=".25"/>'
    o += f'<path d="M{cx} {y} C{cx-50} {y-40} {cx-72} {y-4} {cx-8} {y+2}Z" fill="url(#gd)"/><path d="M{cx} {y} C{cx+50} {y-40} {cx+72} {y-4} {cx+8} {y+2}Z" fill="url(#gd)"/><circle cx="{cx}" cy="{y}" r="9" fill="#e0a92a"/>'
    o += f'<circle cx="{cx}" cy="{y+h*.62}" r="30" fill="#0b3b2e" stroke="url(#gd)" stroke-width="4"/>' + f'<text x="{cx}" y="{y+h*.62+14}" font-size="40" font-weight="900" fill="{Y}" text-anchor="middle">?</text>'
    return o

def k2():  # 광택 선물 상자 + 별가루
    o = [bg('2'), DEFS, head(480, 52, 100, 'middle', 30, 42)]
    o.append('<rect x="0" y="470" width="960" height="70" fill="#04180f" opacity=".55"/>')
    for i, cx in enumerate((200, 480, 760)):
        o.append(box(cx, 300, 190, 160, i))
        for dx, dy, s in ((-48, -110, 10), (6, -140, 12), (54, -104, 8)): o.append(star(cx + dx, 300 + dy, s))
        o.append(pill(cx, 482, LAB[i], 128))
    o.append(av(890, 470, 36, '나'))
    return ''.join(o)

def card(x, y, w, h, i, pop=False):
    sh = f'<rect x="{x+4}" y="{y+12}" width="{w}" height="{h}" rx="22" fill="#000" opacity=".28" filter="url(#bl8)"/>' if pop else ''
    o = sh + f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="22" fill="#eef7f2" stroke="{"#ffd95a" if pop else "#c3ddd0"}" stroke-width="{4 if pop else 2.5}"/>'
    o += f'<rect x="{x+10}" y="{y+10}" width="{w-20}" height="{h/2-10}" rx="14" fill="#fff" opacity=".7"/>'
    o += f'<circle cx="{x+44}" cy="{y+h/2}" r="26" fill="#0f7d63"/>' + lockic(x + 44, y + h / 2 - 2, .85, '#fff')
    o += f'<text x="{x+78}" y="{y+h/2-6}" font-size="17" font-weight="900" fill="#1b2a24">{LAB[i]}</text><text x="{x+78}" y="{y+h/2+16}" font-size="12" font-weight="800" fill="#6a8f80">아직 비밀이에요</text>'
    o += f'<text x="{x+w-28}" y="{y+h/2+14}" font-size="40" font-weight="900" fill="#e8a21a" text-anchor="middle">?</text>'
    return o

def k3():  # 기울어진 프리미엄 폰 + 화면 밖으로 살짝 나온 잠긴 카드
    o = [bg('3'), DEFS]
    o.append('<text x="50" y="170" font-size="40" font-weight="900" fill="#fff">그런데, 이 도전의</text><text x="50" y="222" font-size="40" font-weight="900" fill="#fff">진짜 힘은</text><text x="50" y="290" font-size="56" font-weight="900" fill="%s" style="filter:drop-shadow(0 0 14px #ffd95a88)">따로 있어요.</text>' % Y)
    o.append('<rect x="50" y="52" width="170" height="42" rx="21" fill="none" stroke="#e5fff3" stroke-width="2.4"/><text x="135" y="80" font-size="20" font-weight="800" fill="#fff" text-anchor="middle" letter-spacing="2">SECRET</text>')
    o.append(av(110, 430, 56, '나'))
    o.append('<g transform="rotate(5 640 280)">')
    o.append('<ellipse cx="650" cy="520" rx="150" ry="16" fill="#000" opacity=".5" filter="url(#bl8)"/>')
    x, y, w, h = 500, 20, 290, 498
    o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="46" fill="url(#ph)"/><rect x="{x+8}" y="{y+8}" width="{w-16}" height="{h-16}" rx="39" fill="#050607"/><rect x="{x+15}" y="{y+15}" width="{w-30}" height="{h-30}" rx="32" fill="#f4fff9"/>')
    o.append(f'<rect x="{x+15}" y="{y+15}" width="{w-30}" height="64" rx="32" fill="#0e5a44"/><rect x="{x+15}" y="{y+50}" width="{w-30}" height="29" fill="#0e5a44"/><rect x="{x+w/2-36}" y="{y+24}" width="72" height="20" rx="10" fill="#000"/><text x="{x+w/2}" y="{y+72}" font-size="18" font-weight="900" fill="#fff" text-anchor="middle">세 가지 비밀</text>')
    for i in range(3):
        o.append(card(x + 32, y + 100 + i * 132, w - 64, 112, i, False))
    o.append(f'<rect x="{x+15}" y="{y+15}" width="{w-30}" height="{h-30}" rx="32" fill="url(#ph)" opacity=".06"/>')
    o.append('</g>')
    o.append(f'<g transform="rotate(-5 840 150)">{card(742, 66, 190, 100, 0, True).replace("font-size=\"21\"", "font-size=\"17\"")}</g>' if False else '')
    o.append(star(520, 110, 10)); o.append(star(900, 90, 9)); o.append(star(60, 520, 8))
    return ''.join(o)

TITLES = [('시안 1 · 잠긴 문 세 개 (석재 아치 · 문틈의 금빛)', '문틈에서 금빛이 새고 바닥에 빛이 번짐. 돌 틀 · 입체 문짝 · 빛나는 물음표 · 자물쇠'),
          ('시안 2 · 선물 상자 세 개 (광택 · 뚜껑 틈의 빛)', '광택 상자 + 금색 리본 · 뚜껑 틈에서 솟는 빛 · 별가루 · 앞면에 ? 배지'),
          ('시안 3 · 폰 속 잠긴 카드 (기울어진 폰)', '기울어진 프리미엄 폰 화면에 잠긴 카드 세 장(유리 느낌). 왼쪽에 큰 문구와 「나」')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">호기심 전환 컷 B0 · 같은 소재를 더 정교하게 (v4)</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">문구 그대로 「그런데, 이 도전의 진짜 힘은 따로 있어요.」 + 첫 · 두 · 세 번째 비밀 · 숫자 · 점수 · 이모지 없음</text>')
for i, (fn, (t, sub)) in enumerate(zip([k1, k2, k3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
