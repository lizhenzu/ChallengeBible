# -*- coding: utf-8 -*-
# P2 「하나의 말씀」 v2: 같은 말씀이 여러 곳에 동시에 닿는 3가지 표현. 이모지 없음.
import sys, os, base64, math
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
ns = {'__file__': os.path.join(HERE, 'make_church_home.py')}
sys.argv = ['x', os.devnull]
exec(open(os.path.join(HERE, 'make_church_home.py'), encoding='utf-8').read(), ns)
church, house, halo_def = ns['church'], ns['house'], ns['halo_def']
exec(open(os.path.join(HERE, 'make_book_variants.py'), encoding='utf-8').read().split('def left_text')[0].split("church, house, halo_def, tree = ns[")[0] if False else '')
MINT = '#3ee7a8'
VERSE = '여호와는 나의 목자시니'

def left_text():
    return ('<rect x="40" y="46" width="152" height="40" rx="20" fill="none" stroke="#e5fff3" stroke-width="2.4"/>'
            '<text x="116" y="73" font-size="19" font-weight="800" fill="#fff" text-anchor="middle" letter-spacing="1.5">ONE WORD</text>'
            '<text x="40" y="170" font-size="66" font-weight="900" fill="#fff"><tspan fill="#3ee7a8">하나의</tspan> 말씀</text>'
            '<text x="40" y="236" font-size="26" font-weight="700" fill="#fff">교회도 가정도, <tspan fill="#3ee7a8">같은 말씀으로</tspan></text>')

def bg(uid, c1='#04241c', c2='#0c4a3a'):
    o = f'<defs><radialGradient id="bg{uid}" cx=".7" cy=".5" r=".9"><stop offset="0" stop-color="{c2}"/><stop offset="1" stop-color="{c1}"/></radialGradient>{halo_def("g"+uid,"#ffe6a0",.7)}{halo_def("m"+uid,"#6ee7b7",.55)}</defs>'
    o += f'<rect width="960" height="540" fill="url(#bg{uid})"/>'
    for x in range(0, 960, 48):
        o += f'<line x1="{x}" y1="0" x2="{x}" y2="540" stroke="#1f7a5e" stroke-width="1" opacity=".12"/>'
    for y in range(0, 540, 48):
        o += f'<line x1="0" y1="{y}" x2="960" y2="{y}" stroke="#1f7a5e" stroke-width="1" opacity=".12"/>'
    return o

def card(x, y, w=84, h=46, label='시 23:1'):
    return (f'<g transform="translate({x},{y})"><rect x="{-w/2-5}" y="{-h/2-5}" width="{w+10}" height="{h+10}" rx="12" fill="#ffe6a0" opacity=".22"/>'
            f'<rect x="{-w/2}" y="{-h/2}" width="{w}" height="{h}" rx="7" fill="#fffaf0" stroke="#e8c77a" stroke-width="2"/>'
            f'<text x="0" y="{-h/2+17}" font-size="13" font-weight="900" fill="#0e5a44" text-anchor="middle">{label}</text>'
            f'<rect x="{-w/2+10}" y="{-h/2+25}" width="{w-20}" height="4" rx="2" fill="{MINT}"/><rect x="{-w/2+10}" y="{-h/2+33}" width="{(w-20)*.6}" height="4" rx="2" fill="#9c8a63" opacity=".6"/></g>')

def beam(x1, y1, x2, y2, bend=0):
    mx, my = (x1+x2)/2 + bend, (y1+y2)/2
    d = f'M{x1} {y1} Q{mx} {my} {x2} {y2}'
    return (f'<path d="{d}" fill="none" stroke="#6ee7b7" stroke-width="12" opacity=".16" stroke-linecap="round"/>'
            f'<path d="{d}" fill="none" stroke="#d9fff0" stroke-width="2.6" stroke-dasharray="2 8" stroke-linecap="round"/>')

def mini_book(cx, cy, s):
    return (f'<g transform="translate({cx},{cy}) scale({s})"><ellipse cx="0" cy="62" rx="120" ry="12" fill="#000" opacity=".35"/>'
            '<path d="M-110 40 L0 52 L110 40 L112 54 L0 68 L-112 54 Z" fill="#3a2418"/>'
            '<path d="M0 -20 C-30 -34 -80 -38 -108 -30 L-112 40 C-80 34 -30 40 0 52 Z" fill="#fffaf0"/>'
            '<path d="M0 -20 C30 -34 80 -38 108 -30 L112 40 C80 34 30 40 0 52 Z" fill="#f2e7cd"/>'
            '<path d="M0 -20 V52" stroke="#7a6a48" stroke-width="2" opacity=".5"/>'
            + ''.join(f'<path d="M{-96} {-14+i*10} C-60 {-20+i*10} -30 {-18+i*10} -10 {-8+i*10}" stroke="#9c8a63" stroke-width="2" fill="none" opacity=".6"/>' for i in range(4))
            + f'<path d="M20 -8 C50 -18 80 -18 96 -14" stroke="{MINT}" stroke-width="4" fill="none" stroke-linecap="round"/>'
            '</g>')

# ---- 시안 1: 밤 마을 — 같은 구절이 교회 · 가정 · 학교 · 병원 · 일터에 동시에 ----
def v1():
    o = [bg('1')]
    o.append(left_text())
    o.append('<path d="M410 430 C560 418 720 424 960 416 L960 540 L410 540 Z" fill="#0a3b2e"/>')
    xs = [490, 590, 690, 790, 890]
    names = ['교회', '가정', '학교', '병원', '일터']
    o.append('<circle cx="690" cy="110" r="110" fill="url(#hg1)" opacity=".7"/>')
    for x in xs:
        o.append(beam(690, 150, x, 258, (x-690)*.25))
    o.append(mini_book(690, 100, .34))
    # 건물
    o.append(church(490, 432, .42, '#e8e1cf', '#bdb59f', '#3b4a63', '#27324a', '#ffd98a', uid='c1', halo=False))
    o.append(house(590, 432, .62, '#efe6d2', '#c3b9a2', '#6b3b2c', '#4c281d', '#ffd98a', uid='h1', halo=False))
    # 학교
    o.append('<g transform="translate(690,432)"><rect x="-40" y="-46" width="80" height="46" fill="#e9dcc0"/><rect x="14" y="-46" width="26" height="46" fill="#c9bb9c"/><polygon points="-46,-46 0,-70 46,-46" fill="#8a4b3a"/>'
             '<rect x="-1.5" y="-96" width="3" height="28" fill="#cfd8d4"/><polygon points="1.5,-96 22,-90 1.5,-82" fill="#3ee7a8"/>'
             + ''.join(f'<rect x="{wx}" y="-36" width="12" height="14" fill="#ffd98a"/>' for wx in (-32, -14, 4)) + '<rect x="22" y="-22" width="12" height="22" fill="#5a3a28"/></g>')
    # 병원
    o.append('<g transform="translate(790,432)"><rect x="-32" y="-64" width="64" height="64" fill="#e4ece8"/><rect x="8" y="-64" width="24" height="64" fill="#c3cfc9"/>'
             '<rect x="-4" y="-56" width="8" height="24" fill="#d94b4b"/><rect x="-12" y="-48" width="24" height="8" fill="#d94b4b"/>'
             + ''.join(f'<rect x="{wx}" y="{wy}" width="10" height="9" fill="#ffd98a"/>' for wx in (-24, -6) for wy in (-24, -10)) + '<rect x="10" y="-22" width="14" height="22" fill="#5a7a70"/></g>')
    # 일터(사무실)
    o.append('<g transform="translate(890,432)"><rect x="-26" y="-92" width="52" height="92" fill="#cfd6e2"/><rect x="6" y="-92" width="20" height="92" fill="#a9b3c4"/>'
             + ''.join(f'<rect x="{wx}" y="{wy}" width="9" height="8" fill="#ffd98a"/>' for wx in (-18, -4) for wy in range(-82, -14, 16)) + '<rect x="-8" y="-16" width="16" height="16" fill="#5a6a82"/></g>')
    for x, n in zip(xs, names):
        o.append(card(x, 258, 74, 42))
        o.append(f'<line x1="{x}" y1="282" x2="{x}" y2="312" stroke="#d9fff0" stroke-width="2" stroke-dasharray="2 6" opacity=".7"/>')
        o.append(f'<text x="{x}" y="470" font-size="17" font-weight="800" fill="#d9fff0" text-anchor="middle">{n}</text>')
    o.append('<text x="690" y="512" font-size="19" font-weight="800" fill="#ffe6a0" text-anchor="middle">같은 시간, 같은 구절</text>')
    return ''.join(o)

# ---- 시안 2: 같은 글자, 다른 매체 ----
def media_phone(x, y):
    return (f'<g transform="translate({x},{y})"><rect x="-38" y="-62" width="76" height="124" rx="12" fill="#10231d" stroke="#9fd5c1" stroke-width="3"/><rect x="-31" y="-50" width="62" height="100" rx="5" fill="#f4fff9"/>'
            f'<rect x="-24" y="-42" width="48" height="8" rx="4" fill="{MINT}"/><text x="0" y="-12" font-size="10" font-weight="900" fill="#0e5a44" text-anchor="middle">{VERSE[:6]}</text><text x="0" y="4" font-size="10" font-weight="900" fill="#0e5a44" text-anchor="middle">{VERSE[6:]}</text>'
            f'<rect x="-20" y="26" width="40" height="14" rx="7" fill="{MINT}"/></g>')
def media_bible(x, y):
    return (f'<g transform="translate({x},{y})"><path d="M-64 -40 C-40 -52 -14 -50 0 -40 L0 46 C-14 36 -40 34 -64 46 Z" fill="#fffaf0"/><path d="M64 -40 C40 -52 14 -50 0 -40 L0 46 C14 36 40 34 64 46 Z" fill="#f2e7cd"/>'
            '<path d="M-68 48 L0 38 L68 48 L68 56 L0 46 L-68 56 Z" fill="#3a2418"/>'
            f'<text x="-32" y="-14" font-size="10" font-weight="900" fill="#0e5a44" text-anchor="middle">{VERSE[:6]}</text><text x="-32" y="2" font-size="10" font-weight="900" fill="#0e5a44" text-anchor="middle">{VERSE[6:]}</text>'
            + ''.join(f'<rect x="-56" y="{16+i*8}" width="48" height="2.6" rx="1.3" fill="#9c8a63" opacity=".6"/>' for i in range(3))
            + ''.join(f'<rect x="10" y="{-30+i*10}" width="46" height="2.6" rx="1.3" fill="#9c8a63" opacity=".6"/>' for i in range(5)) + '</g>')
def media_note(x, y):
    return (f'<g transform="translate({x},{y})"><rect x="-56" y="-50" width="112" height="100" rx="6" fill="#fff7e0" stroke="#d6c08a" stroke-width="2"/>'
            + ''.join(f'<circle cx="-56" cy="{-38+i*14}" r="3.4" fill="#7a6a48"/>' for i in range(7))
            + f'<text x="4" y="-18" font-size="8.5" font-weight="700" fill="#cbbf9d" text-anchor="middle">{VERSE}</text>'
            f'<text x="4" y="2" font-size="9.5" font-weight="900" fill="#0e5a44" text-anchor="middle">{VERSE}</text>'
            '<path d="M18 22 L48 -2 L54 4 L24 28 L16 30 Z" fill="#e0a63a"/><path d="M16 30 L18 22 L24 28 Z" fill="#3a2418"/></g>')
def media_board(x, y):
    return (f'<g transform="translate({x},{y})"><rect x="-66" y="-46" width="132" height="92" rx="4" fill="#8a5a38"/><rect x="-60" y="-40" width="120" height="80" fill="#1d4a3a"/>'
            f'<text x="0" y="-6" font-size="11.5" font-weight="900" fill="#f4fff9" text-anchor="middle">{VERSE}</text><path d="M-40 6 H40" stroke="#f4fff9" stroke-width="2" opacity=".6" stroke-linecap="round"/>'
            '<rect x="-60" y="40" width="120" height="6" fill="#6e4528"/><rect x="-22" y="34" width="22" height="6" rx="2" fill="#f4fff9"/></g>')

def v2():
    o = [bg('2', '#04241c', '#0e5a44')]
    o.append(left_text())
    cx, cy = 690, 270
    pts = [(520, 140, '성경미션 · 앱'), (860, 140, '성경통독 · 종이 성경'), (520, 410, '성경필사 · 노트'), (860, 410, '교회 · 공과 칠판')]
    o.append(f'<circle cx="{cx}" cy="{cy}" r="130" fill="url(#gg 2)" opacity=".0"/>'.replace('gg 2', 'g2'))
    o.append(f'<circle cx="{cx}" cy="{cy}" r="120" fill="url(#g2)" opacity=".8"/>')
    for (x, y, _) in pts:
        o.append(beam(cx, cy, x, y, 0))
    o.append(f'<rect x="{cx-112}" y="{cy-34}" width="224" height="68" rx="34" fill="#fffaf0" stroke="#e8c77a" stroke-width="3"/>'
             f'<text x="{cx}" y="{cy-6}" font-size="15" font-weight="900" fill="#0e5a44" text-anchor="middle">시편 23:1</text>'
             f'<text x="{cx}" y="{cy+18}" font-size="16" font-weight="900" fill="#0e5a44" text-anchor="middle">{VERSE}</text>')
    o.append(media_phone(520, 140)); o.append(media_bible(860, 140)); o.append(media_note(520, 410)); o.append(media_board(860, 410))
    for (x, y, n) in pts:
        ly = y + 82 if y < 300 else y + 70
        o.append(f'<text x="{x}" y="{ly}" font-size="15" font-weight="800" fill="#d9fff0" text-anchor="middle">{n}</text>')
    return ''.join(o)

# ---- 시안 3: 말씀 카드 하나가 세대별 사람에게 퍼짐 ----
def b64(n):
    return 'data:image/png;base64,' + base64.b64encode(open(os.path.join(HERE, 'chars', n + '.png'), 'rb').read()).decode()

def v3():
    o = [bg('3', '#04241c', '#0e5a44')]
    o.append(left_text())
    xs = [490, 590, 690, 790, 890]
    who = [('할아버지', '할아버지'), ('엄마', '엄마'), ('나', '나'), ('청소년', '청소년'), ('어린이', '어린이')]
    o.append('<circle cx="690" cy="120" r="120" fill="url(#g3)" opacity=".8"/>')
    for x in xs:
        o.append(beam(690, 160, x, 292, (x-690)*.3))
    # 큰 말씀 카드
    o.append(f'<g transform="translate(690,112)"><rect x="-120" y="-44" width="240" height="88" rx="12" fill="#fffaf0" stroke="#e8c77a" stroke-width="3"/>'
             f'<text x="0" y="-14" font-size="15" font-weight="900" fill="#b9954f" text-anchor="middle">오늘의 말씀 · 시편 23:1</text>'
             f'<text x="0" y="16" font-size="20" font-weight="900" fill="#0e5a44" text-anchor="middle">{VERSE}</text>'
             f'<rect x="-60" y="28" width="120" height="4" rx="2" fill="{MINT}"/></g>')
    for x, (img, nm) in zip(xs, who):
        o.append(card(x, 300, 74, 42))
        o.append(f'<circle cx="{x}" cy="410" r="46" fill="#0b3b2e"/><image href="{b64(img)}" x="{x-44}" y="366" width="88" height="88"/>'
                 f'<circle cx="{x}" cy="410" r="45" fill="none" stroke="#9fd5c1" stroke-width="3"/>')
        o.append(f'<line x1="{x}" y1="324" x2="{x}" y2="362" stroke="#d9fff0" stroke-width="2" stroke-dasharray="2 6" opacity=".7"/>')
        o.append(f'<text x="{x}" y="482" font-size="17" font-weight="800" fill="#d9fff0" text-anchor="middle">{nm}</text>')
    o.append('<text x="690" y="518" font-size="19" font-weight="800" fill="#ffe6a0" text-anchor="middle">한 장의 말씀, 모든 세대에게</text>')
    return ''.join(o)

TITLES = [('시안 1 · 같은 구절이 여러 창에 (밤 마을)', '교회 · 가정 · 학교 · 병원 · 일터 위에 같은 말씀 카드가 동시에 켜짐. 한 권의 책에서 빛이 나뉨'),
          ('시안 2 · 같은 글자, 다른 매체', '앱 · 종이 성경 · 필사 노트 · 교회 칠판에 똑같은 구절. 도전 세 프로그램(미션 · 통독 · 필사)과 이어짐'),
          ('시안 3 · 한 장의 말씀 카드가 모든 세대에게', '큰 말씀 카드가 다섯 장으로 나뉘어 할아버지 · 엄마 · 나 · 청소년 · 어린이에게 하나씩 (내 아바타 사용)')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">P2 「하나의 말씀」 · 새 시안 3종 (같은 말씀이 여러 곳에)</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">왼쪽 글자는 기존과 같고, 오른쪽 그림만 다릅니다 · 이모지 없음 · v2</text>')
for i, (fn, (t, sub)) in enumerate(zip([v1, v2, v3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
