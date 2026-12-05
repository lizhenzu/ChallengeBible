# -*- coding: utf-8 -*-
# S10 「시작은 이렇게 쉬워요」(참여 방법 5단계) 시안 3종(P2 풍): 카드 목록 · 길 위의 5걸음 · 폰 체크리스트. 이모지 없음.
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_s9_link.py'), encoding='utf-8').read().split('\nTITLES = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_s9_link.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]
exec(src, g)
bg, T, av, MINT, church, CH = (g[k] for k in ('bg', 'T', 'av', 'MINT', 'church', 'CH'))

STEPS = [('01', '회원가입', ''), ('02', '폰에 바로가기 설치', '크롬 · 사파리'), ('03', '자녀가 속한 부서에 참여', ''), ('04', '오늘 첫 미션 시작', ''), ('05', '자녀와 가족팀 만들기', '')]

def title(x=40, y=92, sz=44, anchor='start'):
    return f'<text x="{x}" y="{y}" font-size="{sz}" font-weight="900" fill="#fff" text-anchor="{anchor}">시작은 <tspan fill="#3ee7a8">이렇게</tspan> 쉬워요</text>'

def icon(i, x, y, s=1.0, col='#0e5a44'):
    """단계별 간단한 아이콘 (중심 x,y)"""
    o = f'<g transform="translate({x},{y}) scale({s})" fill="none" stroke="{col}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'
    if i == 0:   # 회원가입: 사람 + 더하기
        o += f'<circle cx="-4" cy="-8" r="7"/><path d="M-16 14 C-16 2 8 2 8 14"/><path d="M14 -10 v12 M8 -4 h12"/>'
    elif i == 1: # 설치: 폰 + 아래 화살표
        o += f'<rect x="-9" y="-16" width="18" height="30" rx="4"/><path d="M0 -9 v13 M-5 0 l5 5 l5 -5"/>'
    elif i == 2: # 부서 참여: 작은 교회
        o += f'<path d="M-14 14 V-2 L0 -12 L14 -2 V14 Z"/><path d="M0 -12 v-9 M-4 -17 h8"/><path d="M-4 14 v-9 h8 v9"/>'
    elif i == 3: # 첫 미션: 깃발
        o += f'<path d="M-8 16 V-16"/><path d="M-8 -16 L14 -9 L-8 -2 Z" fill="{col}"/>'
    else:        # 가족팀: 두 사람
        o += f'<circle cx="-7" cy="-8" r="6"/><circle cx="8" cy="-4" r="5"/><path d="M-18 14 C-18 3 4 3 4 14"/><path d="M2 14 C2 6 17 6 17 14"/>'
    return o + '</g>'

def qr(x, y, w=240, h=230, small=False):
    o = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="22" fill="#0b3b2e" stroke="#6ee7b7" stroke-width="3" stroke-dasharray="9 8"/>'
    sz = int(min(w, h) * .54); ix, iy = x + w/2 - sz/2, y + (24 if h > 200 else 16)
    # QR 느낌의 모서리 표식 + 흐린 점들
    for dx, dy in ((0, 0), (sz-34, 0), (0, sz-34)):
        k = sz * .27; o += f'<rect x="{ix+dx*sz/124}" y="{iy+dy*sz/124}" width="{k}" height="{k}" rx="5" fill="none" stroke="#9fd5c1" stroke-width="4" opacity=".7"/><rect x="{ix+dx*sz/124+k*.29}" y="{iy+dy*sz/124+k*.29}" width="{k*.42}" height="{k*.42}" rx="2" fill="#9fd5c1" opacity=".7"/>'
    import random; r = random.Random(7)
    for _ in range(26):
        o += f'<rect x="{ix+sz*.36+r.randint(0,int(sz*.48))}" y="{iy+sz*.36+r.randint(0,int(sz*.48))}" width="{sz*.07:.1f}" height="{sz*.07:.1f}" fill="#9fd5c1" opacity=".35"/>'
    o += f'<text x="{x+w/2}" y="{y+h-(28 if h > 200 else 16)}" font-size="{22 if h > 200 else 17}" font-weight="900" fill="#fff" text-anchor="middle">QR 넣을 자리</text>'
    return o

# 시안 1: 카드 목록 (원래 구조를 P2 풍으로) + 스캔하는 QR
def a1():
    o = [bg('1'), title()]
    for i, (n, t, sub) in enumerate(STEPS):
        y = 128 + i * 76
        o.append(f'<rect x="40" y="{y}" width="590" height="62" rx="16" fill="#0e3a2e" stroke="#3fd1a0" stroke-width="2"/>')
        o.append(f'<circle cx="82" cy="{y+31}" r="25" fill="{MINT}"/><text x="82" y="{y+39}" font-size="22" font-weight="900" fill="#04241a" text-anchor="middle">{n}</text>')
        o.append(f'<text x="124" y="{y+39}" font-size="25" font-weight="800" fill="#fff">{t}' + (f' <tspan font-size="15" font-weight="700" fill="#9fd5c1">({sub})</tspan>' if sub else '') + '</text>')
        o.append(f'<circle cx="590" cy="{y+31}" r="22" fill="#fffaf0"/>' + icon(i, 590, y + 31, .75))
    o.append(qr(690, 128, 240, 230))
    o.append(av(900, 400, 0, '나') if False else '')
    o.append('<path d="M740 410 l16 -16 h24 v-12" fill="none" stroke="none"/>')
    o.append(T(810, 396, 0, '휴대폰으로 찍어서', '#fff', 19)); o.append(T(810, 424, 0, '시작해요', '#3ee7a8', 21))
    return ''.join(o)

# 시안 2: 길 위의 5걸음 → 도착 QR
def a2():
    o = [bg('2'), title(480, 84, 42, 'middle')]
    pts = [(86, 330), (236, 250), (386, 330), (536, 250), (686, 330)]
    path = 'M' + f'{pts[0][0]} {pts[0][1]}' + ''.join(f' Q{(pts[i][0]+pts[i+1][0])/2:.0f} {(pts[i][1]+pts[i+1][1])/2 + (-60 if i%2==0 else 60):.0f} {pts[i+1][0]} {pts[i+1][1]}' for i in range(4))
    path += ' Q780 300 810 290'
    o.append(f'<path d="{path}" fill="none" stroke="#6ee7b7" stroke-width="14" opacity=".16" stroke-linecap="round"/><path d="{path}" fill="none" stroke="#d9fff0" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>')
    for i, ((x, y), (n, t, sub)) in enumerate(zip(pts, STEPS)):
        o.append(f'<circle cx="{x}" cy="{y}" r="40" fill="url(#g2)"/><circle cx="{x}" cy="{y}" r="34" fill="#fffaf0" stroke="#3ee7a8" stroke-width="4"/>' + icon(i, x, y + 1, 1.05))
        o.append(f'<circle cx="{x-30}" cy="{y-30}" r="14" fill="{MINT}"/><text x="{x-30}" y="{y-25}" font-size="14" font-weight="900" fill="#04241a" text-anchor="middle">{n}</text>')
        ly = y + 66
        words = t.split(' ')
        if len(t) > 7:
            mid = len(words) // 2 or 1
            l1, l2 = ' '.join(words[:mid]), ' '.join(words[mid:])
            o.append(T(x, ly, 0, l1, '#fff', 16)); o.append(T(x, ly + 22, 0, l2, '#fff', 16))
            if sub: o.append(T(x, ly + 42, 0, f'({sub})', '#9fd5c1', 13))
        else:
            o.append(T(x, ly, 0, t, '#fff', 17))
    o.append(qr(780, 150, 170, 170))
    o.append(T(865, 350, 0, '휴대폰으로 찍어서', '#fff', 15)); o.append(T(865, 372, 0, '시작해요', '#3ee7a8', 17))
    o.append(T(480, 510, 0, '다섯 걸음이면, 오늘부터 도전', '#ffe6a0', 18))
    return ''.join(o)

# 시안 3: 폰 속 체크리스트 + 「나」
def a3():
    o = [bg('3'), title()]
    px, py = 330, 322
    o.append(f'<circle cx="{px}" cy="{py}" r="190" fill="url(#g3)" opacity=".5"/>')
    o.append(f'<g transform="translate({px},{py}) scale(.9)"><rect x="-96" y="-190" width="192" height="360" rx="24" fill="#10231d" stroke="#9fd5c1" stroke-width="3.5"/><rect x="-86" y="-174" width="172" height="328" rx="14" fill="#f4fff9"/>'
             '<rect x="-86" y="-174" width="172" height="44" rx="14" fill="#0e5a44"/><rect x="-86" y="-146" width="172" height="16" fill="#0e5a44"/>'
             '<text x="0" y="-146" font-size="15" font-weight="900" fill="#fff" text-anchor="middle">시작 5단계</text>')
    for i, (n, t, sub) in enumerate(STEPS):
        y = -112 + i * 54
        done = i < 2; cur = i == 2
        fill = '#eaf9f2' if not cur else '#fff4cf'
        stroke = '#d6ece3' if not cur else '#e0b94a'
        o.append(f'<rect x="-76" y="{y}" width="152" height="44" rx="10" fill="{fill}" stroke="{stroke}" stroke-width="{2.5 if cur else 1.5}"/>')
        if done:
            o.append(f'<circle cx="-54" cy="{y+22}" r="12" fill="{MINT}"/><path d="M-60 {y+22} l4 4 l8 -9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
        else:
            o.append(f'<circle cx="-54" cy="{y+22}" r="12" fill="none" stroke="{"#e0a63a" if cur else "#9fd5c1"}" stroke-width="2.5"/><text x="-54" y="{y+27}" font-size="12" font-weight="900" fill="{"#8a6a12" if cur else "#4c7d6b"}" text-anchor="middle">{n[1]}</text>')
        label = t if len(t) <= 9 else t[:9] + '…'
        o.append(f'<text x="-34" y="{y+27}" font-size="12.5" font-weight="800" fill="#0e5a44"' + (' textLength="104" lengthAdjust="spacingAndGlyphs"' if len(t) > 9 else '') + f'>{t}</text>')
    o.append('</g>')
    o.append(av(120, 410, 62, '나'))
    o.append('<g><rect x="60" y="250" width="132" height="44" rx="14" fill="#fffaf0" stroke="#e8c77a" stroke-width="2.5"/><path d="M104 293 l12 18 l8 -18" fill="#fffaf0" stroke="#e8c77a" stroke-width="2.5" stroke-linejoin="round"/><path d="M106 292 H122" stroke="#fffaf0" stroke-width="4"/><text x="126" y="278" font-size="15" font-weight="900" fill="#0e5a44" text-anchor="middle">생각보다 쉽네!</text></g>')
    o.append('<path d="M446 300 H560" stroke="#6ee7b7" stroke-width="12" opacity=".18" stroke-linecap="round"/><path d="M446 300 H560" stroke="#d9fff0" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/><path d="M552 290 l12 10 l-12 10" stroke="#3ee7a8" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
    o.append(qr(600, 190, 250, 230))
    o.append(T(725, 458, 0, '휴대폰으로 찍어서', '#fff', 19)); o.append(T(725, 486, 0, '시작해요', '#3ee7a8', 21))
    return ''.join(o)

TITLES = [('시안 1 · 카드 목록 + 스캔 QR', '원래 구조(5단계 목록 + QR)를 P2 풍으로: 단계마다 아이콘 카드, 오른쪽에 점선 QR 칸 (문구는 원래 그대로)'),
          ('시안 2 · 길 위의 다섯 걸음', '다섯 단계를 지그재그 길의 정거장으로 놓고, 길 끝에서 QR로 도착. 「다섯 걸음이면, 오늘부터 도전」'),
          ('시안 3 · 폰 속 체크리스트', '폰 화면에 5단계가 체크되고(2단계 완료 · 3단계 진행 중) 「나」가 「생각보다 쉽네!」. 점선이 QR로 이어짐')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">S10 「시작은 이렇게 쉬워요」 · 시안 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">5단계 문구는 원래 컷 그대로(어른용 문구는 확정 뒤 반영) · QR 칸은 자리표시(주소 없음) · P2~P4와 같은 풍 · v1</text>')
for i, (fn, (t, sub)) in enumerate(zip([a1, a2, a3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
