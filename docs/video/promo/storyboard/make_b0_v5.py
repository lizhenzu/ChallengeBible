# -*- coding: utf-8 -*-
# 호기심 전환 컷 B0 — 같은 소재의 추가 시안 3종(v5): 원근 복도의 문 · 열리는 큰 선물 상자 · 책상 위 폰에서 떠오르는 잠긴 카드.
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_b0_v4.py'), encoding='utf-8').read().split('\ndef k1():')[0]
g = {'__file__': os.path.join(HERE, 'make_b0_v4.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]; exec(src, g)
bg, av, pill, star, head, LAB, Y, DEFS, qmark, lockic = (g[k] for k in ('bg', 'av', 'pill', 'star', 'head', 'LAB', 'Y', 'DEFS', 'qmark', 'lockic'))

def k1():  # 복도: 양쪽 벽에 문이 줄지어 있고 끝의 문에서 빛이 쏟아짐
    o = [bg('1'), DEFS, head(480, 50, 98, 'middle', 28, 40)]
    o.append('<path d="M0 130 L330 215 V400 L0 540Z" fill="#0b3a2f"/><path d="M960 130 L630 215 V400 L960 540Z" fill="#0b3a2f"/><path d="M330 215 H630 V400 H330Z" fill="#fff3b0" opacity=".9"/>')
    o.append('<rect x="330" y="215" width="300" height="185" fill="url(#seam)" opacity=".35"/><path d="M0 540 L330 400 H630 L960 540Z" fill="#06241d"/><path d="M330 400 L630 400 L760 540 H200Z" fill="#fff3b0" opacity=".22"/>')
    o.append('<path d="M0 130 H960 L630 215 H330Z" fill="#0a2f26"/>')
    # 왼쪽 벽 문 두 개 · 오른쪽 벽 문 한 개 → 첫 · 두 · 세
    def door(x, y, w, h, sk, lab, side):
        t = f'<path d="M{x} {y} L{x+w} {y+sk} V{y+h-sk*0.2} L{x} {y+h+sk*0.9}Z" fill="url(#dr)" stroke="#9fd8c4" stroke-width="3"/>'
        cx = x + w / 2; cy = y + h / 2 + sk * .45
        t += f'<path d="M{x+w-4} {y+sk+8} V{y+h-sk*0.2-8}" stroke="#ffe27a" stroke-width="4" opacity=".9"/>' if side == 'l' else f'<path d="M{x+4} {y+8} V{y+h+sk*0.9-8}" stroke="#ffe27a" stroke-width="4" opacity=".9"/>'
        t += f'<text x="{cx}" y="{cy+16}" font-size="54" font-weight="900" fill="{Y}" text-anchor="middle">?</text>' + pill(cx, y + h + sk + 30, lab, 112)
        return t
    o.append(door(40, 150, 110, 270, 30, LAB[0], 'l'))
    o.append(door(190, 195, 100, 200, 16, LAB[1], 'l'))
    o.append('<path d="M810 150 L920 180 V420 L810 450Z" fill="url(#dr)" stroke="#9fd8c4" stroke-width="3"/>')
    o.append(f'<text x="865" y="320" font-size="54" font-weight="900" fill="{Y}" text-anchor="middle">?</text>' + pill(865, 482, LAB[2], 112))
    o.append(av(480, 470, 40, '나')); o.append(star(110, 90, 9)); o.append(star(880, 90, 8))
    return ''.join(o)

def k2():  # 큰 선물 상자 하나가 열리며 세 장의 잠긴 초대장 카드가 솟는다
    o = [bg('2'), DEFS, head(480, 50, 98, 'middle', 28, 40)]
    o.append('<ellipse cx="480" cy="512" rx="250" ry="18" fill="#000" opacity=".45"/>')
    o.append('<path d="M370 385 L340 170 H620 L590 385Z" fill="url(#beam)"/>')
    for i, (cx, cy, r) in enumerate(((290, 262, -10), (480, 222, 0), (670, 262, 10))):
        o.append(f'<g transform="rotate({r} {cx} {cy})"><rect x="{cx-72}" y="{cy-52}" width="144" height="104" rx="14" fill="#fffdf3" stroke="#e3c97a" stroke-width="4"/><path d="M{cx-72} {cy-40} L{cx} {cy+8} L{cx+72} {cy-40}" fill="none" stroke="#e3c97a" stroke-width="3"/>')
        o.append(f'<circle cx="{cx}" cy="{cy+6}" r="22" fill="#0f7d63"/>{lockic(cx, cy+4, .7, "#fff")}</g>')
        o.append(f'<text x="{cx}" y="{cy-62}" font-size="42" font-weight="900" fill="{Y}" text-anchor="middle">?</text>')
        o.append(pill(cx, cy + 74, LAB[i], 116))
    o.append('<rect x="345" y="395" width="270" height="110" rx="16" fill="url(#gb)"/><rect x="345" y="395" width="270" height="12" fill="#000" opacity=".15"/>')
    o.append('<g transform="rotate(-12 345 395)"><rect x="330" y="360" width="290" height="40" rx="14" fill="url(#gl)"/><rect x="334" y="363" width="282" height="8" rx="4" fill="#fff" opacity=".22"/><rect x="465" y="360" width="30" height="40" fill="url(#gd)"/></g>')
    o.append('<rect x="465" y="395" width="30" height="110" fill="url(#gd)"/>')
    for dx, dy, s in ((-200, 140, 10), (205, 130, 12), (-250, 250, 8), (255, 240, 9)): o.append(star(480 + dx, 230 + dy, s))
    o.append(av(860, 470, 36, '나'))
    return ''.join(o)

def k3():  # 나무 책상 위 폰: 화면 밖으로 잠긴 카드가 위로 떠오름(구체 컷과 같은 결)
    o = ['<defs><linearGradient id="wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a37"/><stop offset="1" stop-color="#3b2314"/></linearGradient></defs>', '<rect width="960" height="540" fill="url(#wd)"/>', DEFS]
    for xx in range(0, 960, 48): o.append(f'<rect x="{xx}" y="0" width="2" height="540" fill="#2a170c" opacity=".35"/>')
    o.append('<rect width="960" height="540" fill="#000" opacity=".18"/><circle cx="640" cy="260" r="340" fill="#3ee7a8" opacity=".10" filter="url(#bl8)"/>')
    o.append('<text x="50" y="170" font-size="40" font-weight="900" fill="#fff" style="filter:drop-shadow(0 4px 10px #000a)">그런데, 이 도전의</text><text x="50" y="222" font-size="40" font-weight="900" fill="#fff" style="filter:drop-shadow(0 4px 10px #000a)">진짜 힘은</text><text x="50" y="290" font-size="56" font-weight="900" fill="%s" style="filter:drop-shadow(0 4px 10px #000a)">따로 있어요.</text>' % Y)
    o.append('<g transform="rotate(-9 640 300)"><ellipse cx="640" cy="528" rx="150" ry="14" fill="#000" opacity=".5" filter="url(#bl8)"/>')
    x, y, w, h = 520, 120, 250, 410
    o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="40" fill="url(#ph)"/><rect x="{x+7}" y="{y+7}" width="{w-14}" height="{h-14}" rx="34" fill="#050607"/><rect x="{x+13}" y="{y+13}" width="{w-26}" height="{h-26}" rx="28" fill="#f4fff9"/>')
    o.append(f'<rect x="{x+13}" y="{y+13}" width="{w-26}" height="54" rx="28" fill="#0e5a44"/><rect x="{x+13}" y="{y+40}" width="{w-26}" height="27" fill="#0e5a44"/><rect x="{x+w/2-30}" y="{y+20}" width="60" height="17" rx="8" fill="#000"/>')
    o.append('</g>')
    # 화면 밖으로 떠오른 카드 세 장(원근 · 그림자)
    for i, (cx, cy, r) in enumerate(((590, 340, -12), (690, 250, -6), (770, 160, 2))):
        o.append(f'<g transform="rotate({r} {cx} {cy})"><rect x="{cx-100+6}" y="{cy-38+14}" width="200" height="76" rx="16" fill="#000" opacity=".4" filter="url(#bl8)"/>')
        o.append(f'<rect x="{cx-100}" y="{cy-38}" width="200" height="76" rx="16" fill="#fff4cf" stroke="#e0b94a" stroke-width="3.5"/><circle cx="{cx-66}" cy="{cy}" r="22" fill="#0f7d63"/>{lockic(cx-66, cy-2, .7, "#fff")}')
        o.append(f'<text x="{cx-34}" y="{cy-3}" font-size="18" font-weight="900" fill="#3a2f12">{LAB[i]}</text><text x="{cx-34}" y="{cy+18}" font-size="12" font-weight="800" fill="#8a6a12">아직 비밀이에요</text><text x="{cx+80}" y="{cy+14}" font-size="38" font-weight="900" fill="#e8a21a" text-anchor="middle">?</text></g>')
    o.append(av(110, 440, 52, '나')); o.append(star(520, 70, 10)); o.append(star(900, 60, 9))
    return ''.join(o)

TITLES = [('시안 4 · 복도에 줄지은 문 (원근)', '복도 양쪽 벽에 잠긴 문 세 개, 끝에서 빛이 쏟아짐. 가운데 앞에 「나」가 서서 바라봄'),
          ('시안 5 · 열리는 큰 선물 상자 하나', '상자 하나가 열리며 잠긴 초대장 카드 세 장이 솟아오름(첫 · 두 · 세 번째 비밀)'),
          ('시안 6 · 책상 위 폰에서 떠오르는 카드', '나무 책상 위 기울어진 폰, 화면 밖으로 잠긴 카드 세 장이 떠오름(앞의 실감 컷들과 같은 결)')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">호기심 전환 컷 B0 · 추가 시안 3종 (v5)</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">같은 소재(문 · 선물 상자 · 폰 속 잠긴 카드)의 다른 구도 · 문구 그대로 · 이모지 없음</text>')
for i, (fn, (t, sub)) in enumerate(zip([k1, k2, k3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
