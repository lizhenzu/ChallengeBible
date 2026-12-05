# -*- coding: utf-8 -*-
# INTRO: 검은 배경 + 앱 클로버 모양 그대로, 더 예쁘게 3종. 이모지 · 점수 없음.
import sys, math, random
OUT = sys.argv[1]
P = 'M20 38C6 28 0 20 0 12C0 5 5 0 11 0C15 0 18 2 20 6C22 2 25 0 29 0C35 0 40 5 40 12C40 20 34 28 20 38Z'
L = [('47 47', -45, 'a', '#ff6fb0', '#c92b73'), ('53 47', 45, 'b', '#58e08c', '#14994d'),
     ('47 53', -135, 'c', '#ffa04d', '#d9540f'), ('53 53', 135, 'd', '#6fa8ff', '#2557d6')]
def defs():
    d = '<defs>'
    for _, _, k, c1, c2 in L:
        d += f'<linearGradient id="lg{k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient>'
    d += '<linearGradient id="st" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3ee89a"/><stop offset="1" stop-color="#14994d"/></linearGradient>'
    d += '<radialGradient id="gl"><stop offset="0" stop-color="#3ee7a8" stop-opacity=".35"/><stop offset="1" stop-color="#3ee7a8" stop-opacity="0"/></radialGradient>'
    d += '<radialGradient id="hl"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>'
    d += '<filter id="bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter></defs>'
    return d
def clover(cx, cy, s, mode='grad', glow=True):
    o = f'<g transform="translate({cx-50*s} {cy-50*s}) scale({s})">'
    if glow:
        o += '<g filter="url(#bl)" opacity=".85">' + ''.join(f'<path transform="translate({t}) rotate({r}) scale(.95) translate(-20 -38)" d="{P}" fill="{c1}"/>' for t, r, k, c1, c2 in L) + '</g>'
    for t, r, k, c1, c2 in L:
        fill = f'url(#lg{k})' if mode != 'flat' else c1
        o += f'<g transform="translate({t}) rotate({r}) scale(.95) translate(-20 -38)"><path d="{P}" fill="{fill}"/>'
        if mode in ('grad', 'neon'):
            o += f'<path d="M20 34C9 26 4 19 4 12C4 8 7 4 11 4" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/>'
            o += '<ellipse cx="11" cy="9" rx="5" ry="3" fill="url(#hl)"/>'
            o += '<path d="M20 36V10" stroke="#000" stroke-opacity=".18" stroke-width=".9"/>'
        if mode == 'neon':
            o += f'<path d="{P}" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="1.1"/>'
        o += '</g>'
    o += '<path d="M49.5 50Q50 74 61 92" fill="none" stroke="url(#st)" stroke-width="3.4" stroke-linecap="round"/></g>'
    return o
def sparkle(x, y, r, op=.9):
    return f'<path d="M{x} {y-r} Q{x} {y} {x+r} {y} Q{x} {y} {x} {y+r} Q{x} {y} {x-r} {y} Q{x} {y} {x} {y-r}Z" fill="#fff" opacity="{op}"/>'
def name(y, fs=42, glow=True):
    f = ' style="filter:drop-shadow(0 0 12px #3ee7a8aa)"' if glow else ''
    return f'<text x="480" y="{y}" font-size="{fs}" font-weight="900" fill="#fff" text-anchor="middle" letter-spacing="3"{f}>잠실새내교회</text>'
def v1():  # 광택 잎 + 부드러운 초록 빛 + 반짝이
    o = ['<rect width="960" height="540" fill="#000"/><circle cx="480" cy="215" r="230" fill="url(#gl)"/>']
    o.append(clover(480, 215, 3.3, 'grad'))
    for x, y, r in ((330, 120, 9), (640, 100, 12), (690, 260, 8), (290, 280, 7), (560, 60, 6)): o.append(sparkle(x, y, r))
    o.append(name(440)); o.append('<rect x="415" y="458" width="130" height="3" rx="2" fill="#3ee7a8" opacity=".85"/>')
    return ''.join(o)
def v2():  # 잎이 피어나는 순간: 빛줄기 + 퍼지는 고리 + 떠오르는 입자
    random.seed(7)
    o = ['<rect width="960" height="540" fill="#000"/>']
    for i in range(16):
        a = math.radians(i * 22.5); x2 = 480 + 520 * math.cos(a); y2 = 215 + 520 * math.sin(a)
        o.append(f'<path d="M480 215 L{x2:.0f} {y2:.0f}" stroke="#3ee7a8" stroke-opacity=".06" stroke-width="26"/>')
    for r, op in ((120, .5), (170, .3), (225, .16)): o.append(f'<circle cx="480" cy="215" r="{r}" fill="none" stroke="#3ee7a8" stroke-opacity="{op}" stroke-width="2"/>')
    o.append('<circle cx="480" cy="215" r="200" fill="url(#gl)"/>')
    o.append(clover(480, 215, 3.0, 'grad'))
    for _ in range(26):
        x = random.randint(120, 840); y = random.randint(40, 420); r = random.choice((1.8, 2.4, 3.2))
        o.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#bff5dd" opacity="{random.choice((.35,.55,.8))}"/>')
    o.append(name(440)); o.append('<text x="480" y="492" font-size="15" font-weight="800" fill="#6b7f77" text-anchor="middle">잎이 피어날 때 빛이 퍼지고, 이름이 올라옴</text>')
    return ''.join(o)
def v3():  # 네온 윤곽: 어두운 배경에 선이 빛남, 아래 은은한 바닥 반사
    o = ['<rect width="960" height="540" fill="#000"/><circle cx="480" cy="215" r="210" fill="url(#gl)" opacity=".7"/>']
    o.append(f'<g transform="translate(0 {2*(215+160)}) scale(1 -1)" opacity=".12">{clover(480, 215, 3.0, "flat", False)}</g>')
    o.append('<rect x="0" y="372" width="960" height="168" fill="#000" opacity=".82"/>')
    o.append(clover(480, 215, 3.0, 'neon'))
    for x, y, r in ((380, 70, 8), (610, 150, 10), (350, 300, 6)): o.append(sparkle(x, y, r, .8))
    o.append(name(440, 42)); o.append('<text x="480" y="492" font-size="15" font-weight="800" fill="#6b7f77" text-anchor="middle">윤곽이 빛나며 잎이 켜지고, 이름이 올라옴</text>')
    return ''.join(o)
T = [('시안 1 · 광택 잎 + 초록 빛 + 반짝임', '잎에 입체감(밝은 윗면 · 하이라이트)을 주고 뒤에서 은은히 빛남. 가장 깔끔한 안'),
     ('시안 2 · 피어나는 순간(빛줄기 + 퍼지는 고리)', '잎이 열릴 때 빛줄기와 고리가 퍼지고 입자가 떠오름. 움직임이 가장 화려한 안'),
     ('시안 3 · 네온 윤곽 + 바닥 반사', '잎 윤곽이 빛나고 바닥에 옅게 비침. 영상 오프닝 같은 안')]
W, H = 1400, 1960
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{W}" height="{H}" fill="#06201a"/>{defs()}']
o.append('<text x="700" y="52" font-size="34" font-weight="800" fill="#fff" text-anchor="middle">첫 화면 INTRO · 검은 배경 · 더 예쁜 클로버 3종</text>')
o.append('<text x="700" y="84" font-size="18" fill="#9fd5c1" text-anchor="middle">클로버 모양은 앱 그대로(잎 4장 · 줄기) · 색과 빛만 더함 · v2</text>')
for i, (fn, (t, sub)) in enumerate(zip([v1, v2, v3], T)):
    y = 110 + i * 616
    o.append(f'<text x="60" y="{y+28}" font-size="28" font-weight="800" fill="#ffd95a">{t}</text><text x="60" y="{y+56}" font-size="17" fill="#bff5dd">{sub}</text>')
    o.append(f'<svg x="220" y="{y+70}" width="960" height="540" viewBox="0 0 960 540" overflow="hidden">{fn()}</svg>')
    o.append(f'<rect x="220" y="{y+70}" width="960" height="540" fill="none" stroke="#2f6f59" stroke-width="3"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
