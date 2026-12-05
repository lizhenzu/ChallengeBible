# -*- coding: utf-8 -*-
# 호기심 전환 컷(「그런데, 이 도전의 진짜 힘은 따로 있어요.」 + 세 개의 비밀) 시안 3종(P2 풍): 잠긴 문 · 선물 상자 · 폰 속 잠긴 카드. 이모지 없음.
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_s11_cheer.py'), encoding='utf-8').read().split('\nTITLES = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_s11_cheer.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]; exec(src, g)
bg, av, pill, star = (g[k] for k in ('bg', 'av', 'pill', 'star'))
LAB = ['첫 번째 비밀', '두 번째 비밀', '세 번째 비밀']
Y = '#ffd95a'
def q(x, y, s=1.0):
    return f'<text x="{x}" y="{y}" font-size="{110*s:.0f}" font-weight="900" fill="{Y}" text-anchor="middle" style="filter:drop-shadow(0 0 12px #ffd95a88)">?</text>'
def head(x=480, y1=62, y2=112, anchor='middle', s1=34, s2=46):
    return (f'<text x="{x}" y="{y1}" font-size="{s1}" font-weight="900" fill="#fff" text-anchor="{anchor}">그런데, 이 도전의 진짜 힘은</text>'
            f'<text x="{x}" y="{y2}" font-size="{s2}" font-weight="900" fill="{Y}" text-anchor="{anchor}">따로 있어요.</text>')
def lock(x, y, s=1.0, col='#9ff0cf'):
    return f'<g transform="translate({x},{y}) scale({s})" fill="none" stroke="{col}" stroke-width="4" stroke-linecap="round"><rect x="-14" y="-4" width="28" height="22" rx="5" fill="{col}" fill-opacity=".2"/><path d="M-9 -4 V-12 a9 9 0 0 1 18 0 V-4"/></g>'

def k1():  # 잠긴 문 세 개 + 문틈으로 새는 빛
    o = [bg('1'), head()]
    for i, cx in enumerate((215, 480, 745)):
        x, y, w, h = cx - 88, 150, 176, 260
        o.append(f'<ellipse cx="{cx}" cy="{y+h+4}" rx="{w*.62}" ry="20" fill="{Y}" opacity=".28"/><ellipse cx="{cx}" cy="{y+h+4}" rx="{w*.38}" ry="9" fill="#fff6c8" opacity=".6"/>')
        o.append(f'<path d="M{x} {y+h} V{y+70} a{w/2} 70 0 0 1 {w} 0 V{y+h} Z" fill="#0f2a22" stroke="#6ee7b7" stroke-width="3" stroke-dasharray="9 8"/>')
        o.append(f'<path d="M{x+14} {y+h-4} V{y+74} a{w/2-14} 56 0 0 1 {w-28} 0 V{y+h-4}" fill="none" stroke="#1f7a5e" stroke-width="2" opacity=".7"/>')
        o.append(q(cx, y + 150) + lock(cx, y + 190, 1.0) + f'<circle cx="{x+w-24}" cy="{y+170}" r="6" fill="{Y}"/>')
        o.append(pill(cx, y + h + 46, LAB[i], 126))
    o.append(av(880, 470, 34, '나')); o.append(star(60, 480, 8)); o.append(star(900, 150, 9))
    return ''.join(o)

def k2():  # 선물 상자 세 개 — 뚜껑 틈에서 별빛
    o = [bg('2'), head()]
    for i, cx in enumerate((215, 480, 745)):
        x, y, w, h = cx - 90, 250, 180, 150
        for dx, dy, s in ((-50, -34, 9), (6, -80, 12), (58, -40, 8)): o.append(star(cx + dx, y + dy + i * 6, s))
        o.append(f'<ellipse cx="{cx}" cy="{y+h+8}" rx="105" ry="16" fill="#000" opacity=".4"/>')
        o.append(f'<rect x="{x}" y="{y+34}" width="{w}" height="{h-34}" rx="12" fill="#0f6a50" stroke="#6fd7b0" stroke-width="3"/><rect x="{x-8}" y="{y}" width="{w+16}" height="44" rx="12" fill="#128265" stroke="#9fd5c1" stroke-width="3"/>')
        o.append(f'<rect x="{cx-12}" y="{y}" width="24" height="{h}" fill="{Y}" opacity=".9"/><path d="M{cx} {y} C{cx-36} {y-34} {cx-50} {y-6} {cx} {y} C{cx+50} {y-6} {cx+36} {y-34} {cx} {y}Z" fill="{Y}"/>')
        o.append(f'<circle cx="{cx}" cy="{y+96}" r="26" fill="#0b3b2e" stroke="{Y}" stroke-width="3"/>' + q(cx, y + 118, .4))
        o.append(pill(cx, y + h + 54, LAB[i], 126))
    o.append(av(880, 470, 34, '나'))
    return ''.join(o)

def k3():  # 폰 속 잠긴 카드 세 장 + 왼쪽에 문구와 「나」
    o = [bg('3'), head(40, 150, 208, 'start', 36, 50)]
    o.append('<rect x="40" y="46" width="152" height="40" rx="20" fill="none" stroke="#e5fff3" stroke-width="2.4"/><text x="116" y="73" font-size="19" font-weight="800" fill="#fff" text-anchor="middle" letter-spacing="1.5">SECRET</text>')
    o.append(av(100, 400, 54, '나'))
    x, y, w, h = 560, 28, 290, 484
    o.append('<defs><linearGradient id="bz3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7b848b"/><stop offset=".2" stop-color="#2a2f33"/><stop offset=".55" stop-color="#0f1215"/><stop offset="1" stop-color="#5a6268"/></linearGradient></defs>')
    o.append(f'<ellipse cx="{x+w/2+8}" cy="{y+h+4}" rx="130" ry="14" fill="#000" opacity=".45"/><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="42" fill="url(#bz3)"/><rect x="{x+7}" y="{y+7}" width="{w-14}" height="{h-14}" rx="36" fill="#050607"/><rect x="{x+14}" y="{y+14}" width="{w-28}" height="{h-28}" rx="30" fill="#f4fff9"/>')
    o.append(f'<rect x="{x+14}" y="{y+14}" width="{w-28}" height="62" rx="30" fill="#0e5a44"/><rect x="{x+14}" y="{y+50}" width="{w-28}" height="26" fill="#0e5a44"/><rect x="{x+w/2-34}" y="{y+22}" width="68" height="18" rx="9" fill="#000"/><text x="{x+w/2}" y="{y+68}" font-size="17" font-weight="900" fill="#fff" text-anchor="middle">세 가지 비밀</text>')
    for i in range(3):
        ry = y + 100 + i * 120
        o.append(f'<rect x="{x+30}" y="{ry}" width="{w-60}" height="102" rx="18" fill="#e6f2ec" stroke="#b9d9cb" stroke-width="2" stroke-dasharray="7 6"/>')
        o.append(lock(x + 66, ry + 50, 1.2, '#0f7d63') + f'<text x="{x+108}" y="{ry+44}" font-size="17" font-weight="900" fill="#1b2a24">{LAB[i]}</text><text x="{x+108}" y="{ry+70}" font-size="12" font-weight="800" fill="#6a8f80">아직 비밀이에요</text>' + f'<text x="{x+w-62}" y="{ry+66}" font-size="44" font-weight="900" fill="#e8b92a" text-anchor="middle">?</text>')
    o.append(f'<path d="M{x+40} {y+h-28} L{x+120} {y+h-48}" stroke="#fff" stroke-opacity="0"/>')
    o.append(star(520, 120, 9)); o.append(star(900, 90, 8))
    return ''.join(o)

TITLES = [('시안 1 · 잠긴 문 세 개', '원래 세 상자를 문으로: 문틈으로 빛이 새고 큰 물음표와 자물쇠. 오른쪽 아래에서 「나」가 지켜봄'),
          ('시안 2 · 선물 상자 세 개', '뚜껑 틈에서 별빛이 새는 상자. 열어 보고 싶은 궁금함'),
          ('시안 3 · 폰 속 잠긴 카드', '앱 화면에 잠긴 카드 세 장이 줄지어 있음(실감 컷과 같은 결). 왼쪽에 문구와 「나」')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">호기심 전환 컷 · 시안 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">문구는 원래 컷 그대로 · 숫자 · 점수 없음 · 이모지 없음 · v1</text>')
for i, (fn, (t, sub)) in enumerate(zip([k1, k2, k3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
