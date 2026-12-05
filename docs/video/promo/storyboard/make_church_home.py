# -*- coding: utf-8 -*-
# P1 「교회에서 배우고, 가정에서 잇습니다」 배경 시안 3종(조금 더 리얼한 일러스트). 이모지 없음.
import sys, math, random

def tree(x, y, s, c1, c2, trunk='#3a2a1e'):
    return (f'<g transform="translate({x},{y}) scale({s})"><rect x="-4" y="-26" width="8" height="28" fill="{trunk}"/>'
            f'<circle cx="0" cy="-48" r="22" fill="{c1}"/><circle cx="-14" cy="-36" r="16" fill="{c1}"/><circle cx="14" cy="-36" r="16" fill="{c1}"/>'
            f'<path d="M4 -70 A22 22 0 0 1 22 -48 A16 16 0 0 1 28 -34 A16 16 0 0 1 14 -22 Q10 -40 4 -70 Z" fill="{c2}" opacity=".85"/></g>')

def church(x, y, s, wall, wall2, roof, roof2, glow, door='#5a3a28', halo=True, uid='c'):
    g = f'<g transform="translate({x},{y}) scale({s})">'
    if halo:
        g += f'<circle cx="0" cy="-30" r="120" fill="url(#halo{uid})"/>'
    g += f'<rect x="-62" y="-72" width="124" height="72" fill="{wall}"/><rect x="18" y="-72" width="44" height="72" fill="{wall2}"/>'
    g += f'<polygon points="-72,-72 0,-122 72,-72" fill="{roof}"/><polygon points="0,-122 72,-72 20,-72" fill="{roof2}"/>'
    g += f'<rect x="-24" y="-152" width="48" height="84" fill="{wall}"/><rect x="6" y="-152" width="18" height="84" fill="{wall2}"/>'
    g += f'<polygon points="-30,-152 0,-200 30,-152" fill="{roof}"/><polygon points="0,-200 30,-152 8,-152" fill="{roof2}"/>'
    g += f'<rect x="-2.5" y="-232" width="5" height="34" fill="{glow}"/><rect x="-12" y="-220" width="24" height="5" fill="{glow}"/>'
    g += f'<circle cx="0" cy="-118" r="10" fill="{glow}"/><path d="M-10 -118 H10 M0 -128 V-108" stroke="{wall}" stroke-width="2"/>'
    for wx in (-44, 36):
        g += f'<path d="M{wx} -12 V-40 A8 8 0 0 1 {wx+16} -40 V-12 Z" fill="{glow}"/><path d="M{wx+8} -48 V-12" stroke="{wall}" stroke-width="1.6" opacity=".6"/>'
    g += f'<path d="M-15 0 V-30 A15 15 0 0 1 15 -30 V0 Z" fill="{door}"/><path d="M-9 0 V-27 A9 9 0 0 1 9 -27 V0 Z" fill="{glow}" opacity=".5"/>'
    g += f'<rect x="-26" y="0" width="52" height="5" fill="{wall2}"/></g>'
    return g

def house(x, y, s, wall, wall2, roof, roof2, glow, door='#5a3a28', halo=True, uid='h'):
    g = f'<g transform="translate({x},{y}) scale({s})">'
    if halo:
        g += f'<circle cx="0" cy="-26" r="100" fill="url(#halo{uid})"/>'
    g += f'<rect x="28" y="-96" width="14" height="36" fill="{roof2}"/>'
    g += f'<rect x="-44" y="-50" width="88" height="50" fill="{wall}"/><rect x="14" y="-50" width="30" height="50" fill="{wall2}"/>'
    g += f'<polygon points="-56,-50 0,-96 56,-50" fill="{roof}"/><polygon points="0,-96 56,-50 18,-50" fill="{roof2}"/>'
    g += f'<rect x="-9" y="-30" width="18" height="30" rx="2" fill="{door}"/><circle cx="4" cy="-14" r="1.6" fill="{glow}"/>'
    for wx in (-36, 20):
        g += f'<rect x="{wx}" y="-40" width="16" height="16" fill="{glow}"/><path d="M{wx+8} -40 V-24 M{wx} -32 H{wx+16}" stroke="{wall}" stroke-width="1.6" opacity=".7"/>'
    g += '</g>'
    return g

def halo_def(uid, color, op=.55):
    return f'<radialGradient id="halo{uid}"><stop offset="0" stop-color="{color}" stop-opacity="{op}"/><stop offset="1" stop-color="{color}" stop-opacity="0"/></radialGradient>'

def stars(seed, n, color='#d9fff0', ymax=240):
    r = random.Random(seed); o = ''
    for _ in range(n):
        x, y, rr = r.uniform(10, 950), r.uniform(8, ymax), r.uniform(.8, 2.2)
        o += f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{rr:.1f}" fill="{color}" opacity="{r.uniform(.35,.95):.2f}"/>'
    return o

# ---------------- 시안 1: 기존 초록 밤 톤을 살린 입체 일러스트 ----------------
def scene1():
    u = '1'
    d = ('<defs><linearGradient id="s1sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#04201a"/><stop offset=".6" stop-color="#0a4a3a"/><stop offset="1" stop-color="#14735a"/></linearGradient>'
         '<linearGradient id="s1h1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b6b52"/><stop offset="1" stop-color="#0b3b2e"/></linearGradient>'
         '<linearGradient id="s1h2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f5240"/><stop offset="1" stop-color="#06261f"/></linearGradient>'
         + halo_def('c1', '#ffd98a') + halo_def('h1', '#ffd98a') +
         '<radialGradient id="s1moon"><stop offset="0" stop-color="#e9fff6" stop-opacity=".9"/><stop offset="1" stop-color="#e9fff6" stop-opacity="0"/></radialGradient>'
         '<filter id="s1b"><feGaussianBlur stdDeviation="5"/></filter></defs>')
    o = [d, '<rect width="960" height="540" fill="url(#s1sky)"/>', stars(3, 70, '#d9fff0', 250)]
    o.append('<circle cx="760" cy="90" r="70" fill="url(#s1moon)"/><circle cx="760" cy="90" r="26" fill="#effff8"/><circle cx="770" cy="84" r="22" fill="#cfeee0" opacity=".5"/>')
    o.append('<path d="M0 330 C140 290 300 300 420 340 C560 380 700 330 960 300 L960 540 L0 540 Z" fill="url(#s1h2)"/>')
    o.append('<path d="M0 360 C120 320 250 330 360 370 C480 410 640 380 960 350 L960 540 L0 540 Z" fill="url(#s1h1)"/>')
    o.append('<path d="M0 360 C120 320 250 330 360 370 C480 410 640 380 960 350" fill="none" stroke="#3fd1a0" stroke-width="2" opacity=".5"/>')
    # 길 + 빛
    o.append('<path d="M262 372 C340 470 520 500 700 392" fill="none" stroke="#6ee7b7" stroke-width="34" stroke-linecap="round" opacity=".28" filter="url(#s1b)"/>')
    o.append('<path d="M262 372 C340 470 520 500 700 392" fill="none" stroke="#0a3d30" stroke-width="22" stroke-linecap="round"/>')
    o.append('<path d="M262 372 C340 470 520 500 700 392" fill="none" stroke="#9ff5d3" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 12"/>')
    for x, y, s in [(70, 360, 1.3), (110, 380, 1), (420, 392, 0.9), (880, 372, 1.2), (850, 392, .9), (520, 340, .7)]:
        o.append(tree(x, y, s, '#0b4a38', '#06281f', '#1c1410'))
    o.append(church(240, 372, 1.18, '#e8e1cf', '#bdb59f', '#3b4a63', '#27324a', '#ffd98a', uid='c1'))
    o.append(house(720, 395, 1.25, '#efe6d2', '#c3b9a2', '#6b3b2c', '#4c281d', '#ffd98a', uid='h1'))
    for x, y in [(300, 300), (340, 260), (610, 300), (650, 262), (480, 220), (560, 180)]:
        o.append(f'<circle cx="{x}" cy="{y}" r="2.6" fill="#ffe9a8" opacity=".85"/><circle cx="{x}" cy="{y}" r="7" fill="#ffe9a8" opacity=".18"/>')
    return ''.join(o)

# ---------------- 시안 2: 노을 골든아워(따뜻한 저녁) ----------------
def scene2():
    d = ('<defs><linearGradient id="s2sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a63"/><stop offset=".38" stop-color="#b24f6b"/><stop offset=".68" stop-color="#ff9a5a"/><stop offset="1" stop-color="#ffd58a"/></linearGradient>'
         '<linearGradient id="s2h1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6b3a"/><stop offset="1" stop-color="#2b3a22"/></linearGradient>'
         '<linearGradient id="s2h2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f4f33"/><stop offset="1" stop-color="#1e2a1c"/></linearGradient>'
         + halo_def('c2', '#ffd27a', .5) + halo_def('h2', '#ffd27a', .5) +
         '<radialGradient id="s2sun"><stop offset="0" stop-color="#fff6cf"/><stop offset=".25" stop-color="#ffe08a" stop-opacity=".95"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>'
         '<filter id="s2b"><feGaussianBlur stdDeviation="4"/></filter></defs>')
    o = [d, '<rect width="960" height="540" fill="url(#s2sky)"/>']
    o.append(stars(9, 26, '#ffeedd', 150))
    o.append('<circle cx="480" cy="330" r="230" fill="url(#s2sun)"/><circle cx="480" cy="340" r="42" fill="#fff3c4"/>')
    # 구름
    for x, y, w in [(150, 130, 160), (700, 110, 200), (470, 190, 170)]:
        o.append(f'<ellipse cx="{x}" cy="{y}" rx="{w}" ry="14" fill="#ffd2a8" opacity=".38"/><ellipse cx="{x+30}" cy="{y-9}" rx="{w*.6}" ry="10" fill="#fff0d8" opacity=".35"/>')
    o.append('<path d="M0 350 C160 320 300 330 430 360 C570 392 720 340 960 330 L960 540 L0 540 Z" fill="url(#s2h2)"/>')
    o.append('<path d="M0 380 C140 350 260 360 380 392 C500 426 660 396 960 372 L960 540 L0 540 Z" fill="url(#s2h1)"/>')
    o.append('<path d="M0 380 C140 350 260 360 380 392 C500 426 660 396 960 372" fill="none" stroke="#ffd58a" stroke-width="2.5" opacity=".7"/>')
    # 길
    o.append('<path d="M260 392 C340 480 540 510 710 410" fill="none" stroke="#ffc477" stroke-width="30" stroke-linecap="round" opacity=".35" filter="url(#s2b)"/>')
    o.append('<path d="M260 392 C340 480 540 510 710 410" fill="none" stroke="#c78a52" stroke-width="20" stroke-linecap="round"/>')
    o.append('<path d="M260 392 C340 480 540 510 710 410" fill="none" stroke="#f3c88f" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 12"/>')
    # 긴 그림자
    o.append('<path d="M262 394 L420 420 L400 432 L248 404 Z" fill="#000" opacity=".16"/><path d="M722 414 L590 440 L604 452 L736 424 Z" fill="#000" opacity=".16"/>')
    for x, y, s in [(70, 380, 1.4), (115, 398, 1), (430, 410, .9), (890, 392, 1.2), (850, 410, .9)]:
        o.append(tree(x, y, s, '#2f4a2a', '#1b2d1a', '#241710'))
    o.append(church(240, 392, 1.18, '#f1e4cf', '#c9b79b', '#5a3b44', '#3d2630', '#ffd27a', uid='c2'))
    o.append(house(720, 414, 1.25, '#f6e7cf', '#cdb899', '#8a4a33', '#613223', '#ffd27a', uid='h2'))
    # 새
    for x, y in [(330, 140), (365, 120), (610, 150), (644, 133)]:
        o.append(f'<path d="M{x} {y} q8 -9 16 0 q8 -9 16 0" fill="none" stroke="#3a2230" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>')
    return ''.join(o)

# ---------------- 시안 3: 월요일 아침(맑고 따뜻한 동화풍) ----------------
def scene3():
    d = ('<defs><linearGradient id="s3sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc6f5"/><stop offset=".7" stop-color="#cfeefc"/><stop offset="1" stop-color="#fff4d6"/></linearGradient>'
         '<linearGradient id="s3h1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd36a"/><stop offset="1" stop-color="#4fa045"/></linearGradient>'
         '<linearGradient id="s3h2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b6e48a"/><stop offset="1" stop-color="#6fb85a"/></linearGradient>'
         + halo_def('c3', '#fff2b0', .0) + halo_def('h3', '#fff2b0', .0) +
         '<radialGradient id="s3sun"><stop offset="0" stop-color="#fffbe0"/><stop offset=".3" stop-color="#ffec9a" stop-opacity=".85"/><stop offset="1" stop-color="#ffec9a" stop-opacity="0"/></radialGradient>'
         '<filter id="s3b"><feGaussianBlur stdDeviation="3"/></filter></defs>')
    o = [d, '<rect width="960" height="540" fill="url(#s3sky)"/>', '<circle cx="800" cy="110" r="150" fill="url(#s3sun)"/><circle cx="800" cy="110" r="38" fill="#fff6c8"/>']
    # 햇살 줄기
    for a in range(-20, 80, 12):
        x2 = 800 + 700 * math.cos(math.radians(a + 90)); y2 = 110 + 700 * math.sin(math.radians(a + 90))
        o.append(f'<path d="M800 110 L{x2:.0f} {y2:.0f}" stroke="#fff6c8" stroke-width="22" opacity=".10"/>')
    for x, y, s in [(140, 120, 1), (460, 80, .8), (620, 170, .9)]:
        o.append(f'<g transform="translate({x},{y}) scale({s})" opacity=".95"><ellipse cx="0" cy="0" rx="70" ry="20" fill="#fff"/><ellipse cx="-28" cy="-14" rx="34" ry="22" fill="#fff"/><ellipse cx="22" cy="-18" rx="38" ry="26" fill="#fff"/><ellipse cx="0" cy="8" rx="68" ry="12" fill="#e6f1fa" opacity=".7"/></g>')
    o.append('<path d="M0 340 C150 300 300 316 430 350 C570 386 740 330 960 318 L960 540 L0 540 Z" fill="url(#s3h2)"/>')
    o.append('<path d="M0 372 C130 338 260 350 380 384 C510 420 690 386 960 360 L960 540 L0 540 Z" fill="url(#s3h1)"/>')
    # 꽃
    r = random.Random(4)
    for _ in range(46):
        x, y = r.uniform(20, 940), r.uniform(430, 530)
        c = r.choice(['#fff', '#ffd95a', '#ff9bb0'])
        o.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="2.4" fill="{c}"/>')
    # 길
    o.append('<path d="M262 386 C340 476 530 508 706 404" fill="none" stroke="#e8c58c" stroke-width="26" stroke-linecap="round"/>')
    o.append('<path d="M262 386 C340 476 530 508 706 404" fill="none" stroke="#f7e2b8" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 12"/>')
    o.append('<path d="M262 388 L400 418 L384 428 L250 398 Z" fill="#2f6a2b" opacity=".18"/>')
    for x, y, s in [(70, 376, 1.4), (118, 394, 1.05), (440, 404, .9), (880, 388, 1.2), (842, 406, .95)]:
        o.append(tree(x, y, s, '#4fae4a', '#2f8a38', '#6b4a2e'))
    o.append(church(240, 388, 1.18, '#fbf3e4', '#d9cbb0', '#c1573f', '#9a3f2e', '#ffe9a0', halo=False, uid='c3'))
    o.append(house(720, 410, 1.25, '#fff3dc', '#dccaa6', '#e2833d', '#b96325', '#ffe9a0', halo=False, uid='h3'))
    # 책 · 빛 (가운데)
    o.append('<g transform="translate(480,452)"><path d="M-34 0 Q-17 -9 0 0 Q17 -9 34 0 L34 20 Q17 11 0 20 Q-17 11 -34 20 Z" fill="#fff" stroke="#d9b36a" stroke-width="2"/><path d="M0 0 V20" stroke="#d9b36a" stroke-width="2"/></g>')
    for x, y, rr in [(430, 420, 4), (520, 410, 3), (560, 440, 3), (470, 400, 2.5)]:
        o.append(f'<circle cx="{x}" cy="{y}" r="{rr}" fill="#fff6c8"/>')
    for x, y in [(300, 160), (334, 145), (586, 130), (620, 150)]:
        o.append(f'<path d="M{x} {y} q7 -8 14 0 q7 -8 14 0" fill="none" stroke="#456" stroke-width="2" stroke-linecap="round" opacity=".6"/>')
    return ''.join(o)

TITLES = [('시안 1 · 밤하늘 입체형', '기존 영상의 초록 밤 톤을 그대로 두고, 입체감 · 창문 불빛 · 빛의 길을 더함 (영상 톤과 가장 잘 맞음)'),
          ('시안 2 · 노을 골든아워형', '해질녘 따뜻한 빛 · 긴 그림자 · 새. 감성은 가장 깊지만 앞뒤 초록 밤 톤과 색이 달라짐'),
          ('시안 3 · 월요일 아침 동화형', '맑은 아침 · 꽃 · 책이 놓인 길. 「월요일 아침에도」 문장과 가장 잘 이어지나 영상 톤과 가장 다름')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">P1 배경 시안 3종 · 교회에서 배우고, 가정에서 잇습니다</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">같은 구도(왼쪽 교회 · 오른쪽 가정 · 가운데 이어지는 길), 분위기만 다름 · 이모지 없음 · v1</text>')
for i, (fn, (t, sub)) in enumerate(zip([scene1, scene2, scene3], TITLES)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden"><g>{fn()}</g></svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(sys.argv[1], 'w', encoding='utf-8').write(''.join(o))
