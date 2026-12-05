# -*- coding: utf-8 -*-
# P1 「교회에서 배우고, 가정에서 잇습니다」 v4: 표현 방식 자체를 바꾼 3종 — 장면 분할 · 큰 글자 포스터 · 앱 화면. 이모지 없음.
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_p1_alt.py'), encoding='utf-8').read().split('\nTITLES = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_p1_alt.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]
exec(src, g)
bg, T, av, left, c_, h_, MINT = (g[k] for k in ('bg', 'T', 'av', 'left', 'c_', 'h_', 'MINT'))

def chip(x, y, t, w):
    return f'<rect x="{x}" y="{y}" width="{w}" height="28" rx="14" fill="#10231d" opacity=".9"/><text x="{x+w/2}" y="{y+19}" font-size="14" font-weight="800" fill="#ffe6a0" text-anchor="middle">{t}</text>'
def vcard(x, y, w=150, h=62, sub='같은 말씀'):
    return (f'<g transform="translate({x},{y})"><rect x="{-w/2-8}" y="{-h/2-8}" width="{w+16}" height="{h+16}" rx="16" fill="#ffe6a0" opacity=".25"/>'
            f'<rect x="{-w/2}" y="{-h/2}" width="{w}" height="{h}" rx="10" fill="#fffaf0" stroke="#e8c77a" stroke-width="2.5"/>'
            f'<text x="0" y="-6" font-size="13" font-weight="900" fill="#b9954f" text-anchor="middle">{sub}</text>'
            f'<text x="0" y="16" font-size="15" font-weight="900" fill="#0e5a44" text-anchor="middle">시편 23:1</text></g>')

# 시안 1: 한 화면을 비스듬히 나눈 두 장면 — 교회 예배실 / 집 거실
def s1():
    o = [bg('1'), left()]
    A = '440,40 724,40 664,500 440,500'; B = '724,40 952,40 952,500 664,500'
    o.append(f'<defs><clipPath id="ca"><polygon points="{A}"/></clipPath><clipPath id="cb"><polygon points="{B}"/></clipPath>'
             '<linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1f4a"/><stop offset="1" stop-color="#6a4a6a"/></linearGradient>'
             '<linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3dba8"/><stop offset="1" stop-color="#e6c48a"/></linearGradient></defs>')
    a = [f'<polygon points="{A}" fill="url(#ga)"/>']
    # 스테인드글라스 창
    a.append('<path d="M520 230 V150 A36 36 0 0 1 592 150 V230 Z" fill="#1b1430" stroke="#e8c77a" stroke-width="3"/>')
    for i, c in enumerate(('#e0a63a', '#3ee7a8', '#6aa8e8', '#d9826a')):
        a.append(f'<rect x="{524+(i%2)*34}" y="{156+(i//2)*36}" width="30" height="32" fill="{c}" opacity=".85"/>')
    a.append('<path d="M556 116 V230 M520 192 H592" stroke="#e8c77a" stroke-width="3"/>')
    a.append('<rect x="640" y="130" width="6" height="56" fill="#ffd98a"/><rect x="626" y="146" width="34" height="6" fill="#ffd98a"/>')
    for k in range(3):
        y = 400 + k * 30
        a.append(f'<rect x="450" y="{y}" width="220" height="12" rx="3" fill="#6b4a2e"/><rect x="450" y="{y+12}" width="220" height="6" fill="#4c3420"/>')
    a.append(av(512, 352, 28, '어린이')); a.append(av(590, 352, 28, '청소년'))
    a.append(chip(452, 52, '일요일 · 교회', 112))
    o.append(f'<g clip-path="url(#ca)">{"".join(a)}</g>')
    b = [f'<polygon points="{B}" fill="url(#gb)"/>', '<rect x="640" y="410" width="320" height="100" fill="#b07a4a"/>']
    b.append('<rect x="830" y="96" width="92" height="96" rx="4" fill="#1c2a5a" stroke="#fffaf0" stroke-width="5"/><path d="M876 96 V192 M830 144 H922" stroke="#fffaf0" stroke-width="4"/><circle cx="902" cy="118" r="10" fill="#fff6c8"/>')
    b.append('<path d="M760 120 h40 l-8 -26 h-24 Z" fill="#fff2b8"/><rect x="778" y="120" width="4" height="70" fill="#6b4a2e"/><circle cx="780" cy="118" r="40" fill="#fff6c8" opacity=".25"/>')
    b.append(av(752, 356, 26, '아빠')); b.append(av(820, 346, 26, '엄마')); b.append(av(888, 356, 26, '어린이'))
    b.append('<ellipse cx="820" cy="412" rx="110" ry="22" fill="#8a5a38"/><ellipse cx="820" cy="406" rx="110" ry="20" fill="#a8703f"/>')
    b.append(f'<g transform="translate(820,400)"><rect x="-20" y="-10" width="40" height="22" rx="3" fill="#fffaf0" stroke="#e8c77a" stroke-width="2"/><rect x="-11" y="-3" width="22" height="3" rx="1.5" fill="{MINT}"/></g>')
    b.append(chip(824, 52, '평일 · 집', 92))
    o.append(f'<g clip-path="url(#cb)">{"".join(b)}</g>')
    o.append('<path d="M724 40 L664 500" stroke="#3ee7a8" stroke-width="5"/><path d="M724 40 L664 500" stroke="#3ee7a8" stroke-width="16" opacity=".2"/>')
    o.append(f'<polygon points="440,40 952,40 952,500 440,500" fill="none" stroke="#9fd5c1" stroke-width="2"/>')
    o.append(vcard(694, 266))
    o.append(T(696, 528, 0, '같은 말씀, 두 자리', '#ffe6a0', 17))
    return ''.join(o)

# 시안 2: 큰 글자 포스터 — 글자가 주인공
def s2():
    o = [bg('2')]
    o.append('<rect x="60" y="40" width="200" height="38" rx="19" fill="none" stroke="#e5fff3" stroke-width="2.2"/><text x="160" y="66" font-size="16" font-weight="800" fill="#fff" text-anchor="middle" letter-spacing="1.5">CHURCH + HOME</text>')
    o.append('<text x="64" y="150" font-size="36" font-weight="800" fill="#d9fff0">교회에서</text>')
    o.append('<text x="56" y="272" font-size="132" font-weight="900" fill="#fff" letter-spacing="-2">배우고,</text>')
    o.append(c_(640, 276, .52, 'c2s'))
    o.append('<text x="920" y="350" font-size="36" font-weight="800" fill="#d9fff0" text-anchor="end">가정에서</text>')
    o.append('<text x="920" y="478" font-size="132" font-weight="900" fill="#3ee7a8" text-anchor="end" letter-spacing="-2">잇습니다</text>')
    o.append(h_(150, 476, .8, 'h2s'))
    o.append('<path d="M640 290 C640 380 160 330 152 396" fill="none" stroke="#6ee7b7" stroke-width="14" opacity=".15" stroke-linecap="round"/>'
             '<path d="M640 290 C640 380 160 330 152 396" fill="none" stroke="#d9fff0" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>')
    o.append(vcard(400, 346, 130, 56, '오늘의 말씀'))
    return ''.join(o)

# 시안 3: 앱 화면 두 대 — 교회에서 올린 말씀이 집의 미션으로
def phone(x, y, head, sub):
    return (f'<g transform="translate({x},{y})"><rect x="-82" y="-176" width="164" height="330" rx="22" fill="#10231d" stroke="#9fd5c1" stroke-width="3"/>'
            '<rect x="-72" y="-160" width="144" height="298" rx="12" fill="#f4fff9"/><rect x="-22" y="-170" width="44" height="6" rx="3" fill="#2a3d36"/>'
            f'<rect x="-72" y="-160" width="144" height="46" rx="12" fill="#0e5a44"/><rect x="-72" y="-126" width="144" height="12" fill="#0e5a44"/>'
            f'<text x="0" y="-140" font-size="13" font-weight="900" fill="#fff" text-anchor="middle">{head}</text><text x="0" y="-122" font-size="10" fill="#bff5dd" text-anchor="middle">{sub}</text></g>')
def row(x, y, t, done):
    c = (f'<circle cx="{x+16}" cy="{y}" r="9" fill="{MINT}"/><path d="M{x+11} {y} l4 4 l7 -8" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
         if done else f'<circle cx="{x+16}" cy="{y}" r="9" fill="none" stroke="#9fd5c1" stroke-width="2"/>')
    return (f'<rect x="{x}" y="{y-16}" width="128" height="32" rx="8" fill="#fff" stroke="#d6ece3"/>{c}'
            f'<text x="{x+34}" y="{y+5}" font-size="13" font-weight="800" fill="#0e5a44">{t}</text>')
def s3():
    o = [bg('3'), left()]
    o.append(phone(560, 260, '교회 · 이번 주 말씀', '선생님이 올렸어요'))
    o.append(f'<g transform="translate(560,180)"><rect x="-62" y="-50" width="124" height="100" rx="10" fill="#fffaf0" stroke="#e8c77a" stroke-width="2"/>'
             '<text x="0" y="-26" font-size="11" font-weight="900" fill="#b9954f" text-anchor="middle">시편 23:1</text>'
             '<text x="0" y="-4" font-size="13" font-weight="900" fill="#0e5a44" text-anchor="middle">여호와는</text><text x="0" y="16" font-size="13" font-weight="900" fill="#0e5a44" text-anchor="middle">나의 목자시니</text>'
             f'<rect x="-34" y="30" width="68" height="4" rx="2" fill="{MINT}"/></g>')
    o.append('<rect x="500" y="300" width="120" height="34" rx="17" fill="#0e5a44"/><text x="560" y="322" font-size="13" font-weight="800" fill="#fff" text-anchor="middle">가정으로 보내기</text>')
    o.append(phone(820, 260, '도전!!!성경미션', '오늘의 미션'))
    for i, (t, d) in enumerate((('말씀 읽기', 1), ('퀴즈', 1), ('기도', 0), ('암송', 0))):
        o.append(row(756, 166 + i * 38, t, d))
    o.append(f'<rect x="756" y="322" width="128" height="10" rx="5" fill="#d6ece3"/><rect x="756" y="322" width="64" height="10" rx="5" fill="{MINT}"/>')
    o.append('<path d="M648 250 C690 220 720 220 732 250" fill="none" stroke="#d9fff0" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/><path d="M724 240 l9 11 l-13 3" fill="none" stroke="#d9fff0" stroke-width="3" stroke-linecap="round"/>')
    o.append(av(486, 380, 26, '청년')); o.append(av(880, 392, 26, '엄마')); o.append(av(926, 404, 22, '어린이'))
    o.append(T(560, 456, 0, '교회에서 배우고', '#fff', 16)); o.append(T(820, 456, 0, '가정에서 잇습니다', '#fff', 16))
    o.append(T(690, 500, 0, '교회의 말씀이, 집에서 오늘의 미션으로', '#ffe6a0', 18))
    return ''.join(o)

TITLES = [('시안 1 · 한 화면, 두 장면', '화면을 비스듬히 나눠 왼쪽은 일요일 예배실(스테인드글라스), 오른쪽은 평일 저녁 거실. 가운데 같은 말씀 카드'),
          ('시안 2 · 큰 글자 포스터', '그림 대신 「배우고, / 잇습니다」 큰 글자가 주인공. 교회에서 집으로 내려오는 빛줄기 위에 말씀 카드'),
          ('시안 3 · 앱 화면 두 대', '교회 화면에 올린 이번 주 말씀이, 집의 「도전!!!성경미션」 오늘의 미션이 됨 (앱을 직접 보여 주는 안)')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">P1 「교회에서 배우고, 가정에서 잇습니다」 · 표현 방식을 바꾼 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">장면 분할 · 큰 글자 포스터 · 앱 화면 · 이모지 없음 · v4</text>')
for i, (fn, (t, sub)) in enumerate(zip([s1, s2, s3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
