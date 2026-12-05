# -*- coding: utf-8 -*-
# S9 「아이와 부모님과 교회가 하나로」 시안 3종(P2 풍): 이어진 세 원 · 겹친 세 원 · 폰이 잇는 세 곳. 이모지 없음.
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_p3_team.py'), encoding='utf-8').read().split('\nTITLES = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_p3_team.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]
exec(src, g)
bg, T, av, MINT = (g[k] for k in ('bg', 'T', 'av', 'MINT'))
ns = {'__file__': os.path.join(HERE, 'make_church_home.py')}
exec(open(os.path.join(HERE, 'make_church_home.py'), encoding='utf-8').read(), ns)
church = ns['church']
CH = ('#e8e1cf', '#bdb59f', '#3b4a63', '#27324a', '#ffd98a')

def head():
    return '<text x="480" y="98" font-size="38" font-weight="900" fill="#fff" text-anchor="middle">아이와 부모님과 <tspan fill="#3ee7a8">교회</tspan>가 하나로</text>'
def btn(y=500):
    return (f'<rect x="318" y="{y-26}" width="324" height="46" rx="23" fill="#0e5a44" stroke="#3ee7a8" stroke-width="3"/>'
            f'<rect x="338" y="{y-17}" width="16" height="28" rx="4" fill="none" stroke="#fff" stroke-width="2.4"/><circle cx="346" cy="{y+6}" r="1.6" fill="#fff"/>'
            f'<text x="490" y="{y+4}" font-size="22" font-weight="900" fill="#fff" text-anchor="middle">하루 5분 · <tspan fill="#ffe6a0">폰에 바로가기</tspan></text>')
def church_node(x, y, r, uid):
    return (f'<circle cx="{x}" cy="{y}" r="{r+2}" fill="#0b3b2e"/><circle cx="{x}" cy="{y}" r="{r}" fill="#1f5a49"/>'
            + church(x, y + r * .5, r / 130, *CH, uid=uid, halo=False) + f'<circle cx="{x}" cy="{y}" r="{r+1}" fill="none" stroke="#9fd5c1" stroke-width="3"/>')
def pill(x, y, t, w=88):
    return f'<rect x="{x-w/2}" y="{y-15}" width="{w}" height="30" rx="15" fill="#10231d"/><text x="{x}" y="{y+6}" font-size="17" font-weight="900" fill="#ffe6a0" text-anchor="middle">{t}</text>'

# 시안 1: 이어진 세 원 (원래 구조를 아바타로)
def s1():
    o = [bg('1'), head()]
    xs = [190, 480, 770]; y = 280; r = 78
    o.append(f'<circle cx="480" cy="{y}" r="250" fill="url(#g1)" opacity=".5"/>')
    for a, b in ((xs[0], xs[1]), (xs[1], xs[2])):
        o.append(f'<path d="M{a+r+6} {y} H{b-r-6}" stroke="#6ee7b7" stroke-width="14" opacity=".2" stroke-linecap="round"/><path d="M{a+r+6} {y} H{b-r-6}" stroke="#d9fff0" stroke-width="3.5" stroke-dasharray="2 9" stroke-linecap="round"/>')
        mx = (a + b) / 2
        o.append(f'<path d="M{mx-8} {y-10} l-10 10 l10 10 M{mx+8} {y-10} l10 10 l-10 10" stroke="#3ee7a8" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
    o.append(av(xs[0], y, r, '어린이')); o.append(av(xs[1], y, r, '엄마')); o.append(church_node(xs[2], y, r, 's1'))
    for x, lab, cap in zip(xs, ('아이', '부모님', '교회'), ('함께 도전해요', '곁에서 응원해요', '주일학교가 함께해요')):
        o.append(pill(x, y + r + 6, lab)); o.append(T(x, y + r + 54, 0, cap, '#d9fff0', 19))
    o.append(btn(494))
    return ''.join(o)

# 시안 2: 겹친 세 원 — 가운데가 「하나로」
def s2():
    o = [bg('2'), head()]
    cs = [(420, 262, '#3b82c4'), (540, 262, '#e86a8a'), (480, 352, '#f2a03d')]
    o.append('<circle cx="480" cy="290" r="200" fill="url(#g2)" opacity=".5"/>')
    for x, y, c in cs:
        o.append(f'<circle cx="{x}" cy="{y}" r="96" fill="{c}" opacity=".22" stroke="{c}" stroke-width="3"/>')
    o.append('<circle cx="480" cy="292" r="46" fill="#fffaf0" opacity=".95"/><circle cx="480" cy="292" r="58" fill="none" stroke="#ffe6a0" stroke-width="3" opacity=".7"/>'
             '<text x="480" y="300" font-size="24" font-weight="900" fill="#0e5a44" text-anchor="middle">하나로</text>')
    o.append(av(362, 228, 36, '어린이')); o.append(av(598, 228, 36, '엄마')); o.append(church_node(480, 410, 36, 's2'))
    o.append(T(300, 280, 0, '아이', '#fff', 20)); o.append(T(300, 306, 0, '함께 도전해요', '#d9fff0', 16))
    o.append(T(660, 280, 0, '부모님', '#fff', 20)); o.append(T(660, 306, 0, '곁에서 응원해요', '#d9fff0', 16))
    o.append(T(620, 412, 0, '교회', '#fff', 20)); o.append(T(620, 438, 0, '주일학교가 함께해요', '#d9fff0', 16))
    o.append(btn(500))
    return ''.join(o)

# 시안 3: 폰 한 대가 세 곳을 잇는다
def s3():
    o = [bg('3'), head()]
    cx, cy = 480, 312
    o.append(f'<circle cx="{cx}" cy="{cy}" r="190" fill="url(#g3)" opacity=".6"/>')
    nodes = [(190, 300, '어린이', '아이', '함께 도전해요'), (770, 300, '엄마', '부모님', '곁에서 응원해요')]
    for x, y, n, lab, cap in nodes:
        o.append(f'<path d="M{x} {y} Q{(x+cx)/2} {y-70} {cx} {cy-50}" fill="none" stroke="#6ee7b7" stroke-width="12" opacity=".18" stroke-linecap="round"/><path d="M{x} {y} Q{(x+cx)/2} {y-70} {cx} {cy-50}" fill="none" stroke="#d9fff0" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>')
        o.append(av(x, y, 62, n)); o.append(pill(x, y + 62, lab)); o.append(T(x, y + 112, 0, cap, '#d9fff0', 18))
    o.append(f'<path d="M{cx} 190 V{cy-40}" stroke="#d9fff0" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>')
    o.append(church_node(cx, 164, 44, 's3')); o.append(pill(cx + 100, 168, '교회', 74)); o.append(T(cx + 100, 202, 0, '주일학교가 함께해요', '#d9fff0', 15).replace('text-anchor="middle"', 'text-anchor="start"').replace(f'x="{cx+100}"', f'x="{cx+62}"'))
    o.append(f'<g transform="translate({cx},{cy+34}) scale(.76)"><rect x="-82" y="-176" width="164" height="330" rx="22" fill="#10231d" stroke="#9fd5c1" stroke-width="3.5"/><rect x="-72" y="-160" width="144" height="298" rx="12" fill="#f4fff9"/>'
             '<rect x="-72" y="-160" width="144" height="46" rx="12" fill="#0e5a44"/><rect x="-72" y="-126" width="144" height="12" fill="#0e5a44"/>'
             '<text x="0" y="-140" font-size="14" font-weight="900" fill="#fff" text-anchor="middle">도전!!! 성경말씀</text><text x="0" y="-122" font-size="10" fill="#bff5dd" text-anchor="middle">우리 모임</text>'
             f'<circle cx="0" cy="-30" r="52" fill="none" stroke="#d6ece3" stroke-width="12"/><circle cx="0" cy="-30" r="52" fill="none" stroke="{MINT}" stroke-width="12" stroke-dasharray="230 330" transform="rotate(-90 0 -30)" stroke-linecap="round"/>'
             '<text x="0" y="-26" font-size="26" font-weight="900" fill="#0e5a44" text-anchor="middle">5분</text><text x="0" y="-8" font-size="11" font-weight="800" fill="#4c7d6b" text-anchor="middle">하루</text>'
             f'<rect x="-52" y="52" width="104" height="30" rx="15" fill="{MINT}"/><text x="0" y="72" font-size="13" font-weight="900" fill="#fff" text-anchor="middle">바로가기</text>'
             '<text x="0" y="112" font-size="11" font-weight="800" fill="#0e5a44" text-anchor="middle">아이 · 부모님 · 교회</text></g>')
    o.append(T(480, 506, 0, '하루 5분, 폰 하나로 하나가 됩니다', '#ffe6a0', 19))
    return ''.join(o)

TITLES = [('시안 1 · 이어진 세 원', '원래 구조(아이 — 부모님 — 교회)를 그대로 살리고 원을 아바타로 교체. 양방향 화살표와 「폰에 바로가기」 버튼으로 마무리'),
          ('시안 2 · 겹친 세 원', '세 원이 겹쳐 가운데가 「하나로」로 빛남. 제목의 「하나로」를 그림으로 보여 주는 안'),
          ('시안 3 · 폰 한 대가 세 곳을 잇는다', '가운데 폰(하루 5분 링)에서 점선이 아이 · 부모님 · 교회로 이어짐. 앱을 직접 보여 주는 안')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">S9 「아이와 부모님과 교회가 하나로」 · 시안 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">문구는 원래 컷 그대로(어른용 문구는 확정 뒤 반영) · P2~P4와 같은 풍 · 이모지 없음 · v1</text>')
for i, (fn, (t, sub)) in enumerate(zip([s1, s2, s3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
