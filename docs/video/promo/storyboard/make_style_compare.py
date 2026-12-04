# -*- coding: utf-8 -*-
# 같은 장면(응원이 도착 → 아빠 번쩍)을 세 스타일로: A 벡터 일러스트 / B 순한 만화 / C 굵은 선 웹툰
import sys, os, math
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
ns = {'__file__': os.path.join(HERE, 'make_charsheet.py')}
sys.argv = ['x', os.devnull]
exec(open(os.path.join(HERE, 'make_charsheet.py'), encoding='utf-8').read(), ns)
char = ns['char']

def star4(x, y, r, c='#fff'):
    return f'<path d="M{x} {y-r} Q{x+r*.18} {y-r*.18} {x+r} {y} Q{x+r*.18} {y+r*.18} {x} {y+r} Q{x-r*.18} {y+r*.18} {x-r} {y} Q{x-r*.18} {y-r*.18} {x} {y-r} Z" fill="{c}"/>'
def star5(x, y, r, c='#ffd95a', st=''):
    pts = []
    for i in range(10):
        a = math.pi / 5 * i - math.pi / 2; rr = r if i % 2 == 0 else r * .45
        pts.append(f'{x + rr * math.cos(a):.1f},{y + rr * math.sin(a):.1f}')
    return f'<polygon points="{" ".join(pts)}" fill="{c}" {st}/>'
def phone(x, y, rot=-14, st='#6ee7b7', w=3, txtc='#8a6a12'):
    return (f'<g transform="translate({x},{y}) rotate({rot})"><rect x="-32" y="-56" width="64" height="112" rx="10" fill="#1b1f24" stroke="{st}" stroke-width="{w}"/>'
            f'<rect x="-26" y="-48" width="52" height="96" rx="6" fill="#fff4cf"/><rect x="-20" y="-34" width="40" height="22" rx="7" fill="#ffd95a"/>'
            f'<text x="0" y="-18" font-size="9" font-weight="800" fill="{txtc}" text-anchor="middle">응원</text><rect x="-20" y="-4" width="30" height="8" rx="4" fill="#e8d9a0"/><rect x="-20" y="10" width="38" height="8" rx="4" fill="#e8d9a0"/></g>')

# ---------- A. 벡터 일러스트 ----------
def panel_A():
    o = ['<rect width="500" height="640" fill="#0a2f25"/><circle cx="250" cy="260" r="230" fill="url(#glow)"/>']
    for x, y, r in [(70, 100, 20), (430, 80, 26), (60, 260, 12), (450, 270, 16), (130, 40, 12)]:
        o.append(star5(x, y, r))
    o.append(char(250, 790, 2.45, skin='#f3c9a4', hair='#2b1d15', hair_style='short', top='#3b82c4', top2='#2d6aa3', bottom='#34405a', glasses=True, eyes='wide', mouth='o', brows='up', arm_pose='phone'))
    return ''.join(o)

# ---------- B. 순한 만화 ----------
def panel_B():
    o = ['<rect width="500" height="640" fill="#0a2f25"/>']
    for i in range(48):
        a = 2 * math.pi * i / 48
        o.append(f'<line x1="{250+120*math.cos(a):.1f}" y1="{300+120*math.sin(a):.1f}" x2="{250+420*math.cos(a):.1f}" y2="{300+420*math.sin(a):.1f}" stroke="#bff5dd" stroke-width="{2 if i%2 else 4}" opacity="{.16 if i%2 else .26}"/>')
    o.append('<circle cx="250" cy="300" r="200" fill="url(#glow)"/>')
    # 어깨 · 몸
    o.append('<path d="M40 650 C40 520 120 478 200 466 L300 466 C380 478 460 520 460 650 Z" fill="#3b82c4"/><path d="M200 466 L250 520 L300 466" fill="#2d6aa3"/><path d="M40 650 C40 520 120 478 200 466 L120 650 Z" fill="#000" opacity=".1"/>')
    o.append('<rect x="222" y="410" width="56" height="70" rx="22" fill="#e9b98f"/>')
    # 귀
    o.append('<ellipse cx="156" cy="318" rx="14" ry="22" fill="#e9b98f"/><ellipse cx="344" cy="318" rx="14" ry="22" fill="#e9b98f"/>')
    # 얼굴(턱선이 살짝 뾰족)
    o.append('<path d="M250 168 C170 168 150 248 158 316 C166 384 214 440 250 444 C286 440 334 384 342 316 C350 248 330 168 250 168 Z" fill="#f8d9bb"/>')
    o.append('<path d="M342 316 C334 384 286 440 250 444 C300 430 330 380 336 330 Z" fill="#000" opacity=".06"/>')
    # 머리카락
    o.append('<path d="M150 300 C124 170 196 118 258 122 C326 118 384 176 350 300 C338 240 306 206 252 206 C198 206 166 244 150 300 Z" fill="#2b1d15"/>')
    o.append('<path d="M196 150 C220 132 252 130 274 136" stroke="#6b4a36" stroke-width="7" fill="none" stroke-linecap="round" opacity=".7"/><path d="M290 146 C312 154 330 170 338 190" stroke="#6b4a36" stroke-width="6" fill="none" stroke-linecap="round" opacity=".6"/>')
    o.append('<path d="M168 214 C176 190 200 176 214 182 C206 196 196 208 188 228 Z M300 190 C318 186 340 200 346 222 C330 214 316 204 300 190 Z" fill="#2b1d15"/>')
    # 볼 터치
    for cx in (190, 310):
        o.append(f'<ellipse cx="{cx}" cy="360" rx="24" ry="12" fill="#f19a8a" opacity=".55"/>')
        for k in range(3):
            o.append(f'<line x1="{cx-14+k*10}" y1="352" x2="{cx-20+k*10}" y2="368" stroke="#e57f70" stroke-width="2.5" opacity=".8"/>')
    # 눈(크고 반짝)
    for cx in (210, 290):
        o.append(f'<ellipse cx="{cx}" cy="300" rx="25" ry="31" fill="#fff" stroke="#2a1a12" stroke-width="3.5"/>')
        o.append(f'<ellipse cx="{cx}" cy="304" rx="17" ry="23" fill="#5a3724"/><ellipse cx="{cx}" cy="306" rx="9.5" ry="14" fill="#160c08"/>')
        o.append(f'<circle cx="{cx+7}" cy="293" r="7.5" fill="#fff"/><circle cx="{cx-6}" cy="316" r="3.8" fill="#fff"/>')
        o.append(f'<path d="M{cx-27} 292 Q{cx} 262 {cx+27} 292" stroke="#2a1a12" stroke-width="5" fill="none" stroke-linecap="round"/>')
    # 눈썹 (치켜올림)
    o.append('<path d="M176 244 Q206 218 238 238 M262 238 Q294 218 324 244" stroke="#2b1d15" stroke-width="7" fill="none" stroke-linecap="round"/>')
    # 안경
    o.append('<circle cx="210" cy="300" r="40" fill="#fff" opacity=".07" stroke="#5a5a5a" stroke-width="5"/><circle cx="290" cy="300" r="40" fill="#fff" opacity=".07" stroke="#5a5a5a" stroke-width="5"/><path d="M250 296 h0 M248 296 q2 -4 4 0" stroke="#5a5a5a" stroke-width="5" fill="none"/>')
    o.append('<path d="M186 276 l22 -14 M194 292 l14 -9" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/><path d="M270 276 l22 -14 M278 292 l14 -9" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>')
    # 코 · 입
    o.append('<path d="M250 336 q-7 10 3 14" stroke="#c98d68" stroke-width="3.5" fill="none" stroke-linecap="round"/>')
    o.append('<ellipse cx="250" cy="392" rx="15" ry="21" fill="#7d2626"/><ellipse cx="250" cy="402" rx="9" ry="9" fill="#e86a6a"/>')
    # 땀방울
    o.append('<path d="M366 240 C376 262 380 272 366 280 C352 272 356 262 366 240 Z" fill="#bfe9ff" stroke="#8ccbe8" stroke-width="2"/>')
    # 반짝
    o.append(star4(110, 190, 22) + star4(400, 150, 28, '#ffe98a') + star4(90, 400, 16) + star4(420, 410, 20, '#ffe98a') + star5(70, 90, 18) + star5(440, 60, 22))
    o.append(phone(390, 540, -16))
    return ''.join(o)

# ---------- C. 굵은 선 웹툰 ----------
def panel_C():
    K = '#111'
    o = ['<defs><pattern id="ht" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="3" fill="#f1c40f"/></pattern></defs>']
    o.append('<rect width="500" height="640" fill="#ffe96a"/><rect width="500" height="640" fill="url(#ht)" opacity=".6"/>')
    # 집중선
    for i in range(40):
        a = 2 * math.pi * i / 40 + .03
        x1, y1 = 250 + 150 * math.cos(a), 300 + 150 * math.sin(a)
        xa, ya = 250 + 560 * math.cos(a - .04), 300 + 560 * math.sin(a - .04)
        xb, yb = 250 + 560 * math.cos(a + .04), 300 + 560 * math.sin(a + .04)
        o.append(f'<polygon points="{x1:.1f},{y1:.1f} {xa:.1f},{ya:.1f} {xb:.1f},{yb:.1f}" fill="{K}" opacity=".9"/>')
    o.append('<circle cx="250" cy="300" r="150" fill="#fff6c4"/>')
    # 몸
    o.append(f'<path d="M30 650 C30 520 110 480 200 468 L300 468 C390 480 470 520 470 650 Z" fill="#2f7fd6" stroke="{K}" stroke-width="7" stroke-linejoin="round"/><path d="M200 468 L250 524 L300 468" fill="#ffffff" stroke="{K}" stroke-width="6" stroke-linejoin="round"/>')
    o.append(f'<rect x="220" y="410" width="60" height="70" rx="20" fill="#e6b68c" stroke="{K}" stroke-width="6"/>')
    # 귀
    o.append(f'<ellipse cx="152" cy="318" rx="15" ry="24" fill="#f6d3b3" stroke="{K}" stroke-width="6"/><ellipse cx="348" cy="318" rx="15" ry="24" fill="#f6d3b3" stroke="{K}" stroke-width="6"/>')
    # 얼굴(각진 턱)
    o.append(f'<path d="M250 166 C168 166 150 240 156 312 C160 380 190 440 250 446 C310 440 340 380 344 312 C350 240 332 166 250 166 Z" fill="#f6d3b3" stroke="{K}" stroke-width="7" stroke-linejoin="round"/>')
    # 머리(뾰족 삐침)
    o.append(f'<path d="M146 300 L132 210 L170 190 L176 136 L224 150 L252 108 L284 146 L334 134 L342 188 L372 214 L354 300 C340 240 306 206 250 206 C196 206 160 244 146 300 Z" fill="#1a1a1a" stroke="{K}" stroke-width="6" stroke-linejoin="round"/>')
    o.append('<path d="M200 160 L222 190 M290 158 L306 188" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>')
    # 눈(작은 점 눈동자 = 충격)
    for cx in (208, 292):
        o.append(f'<circle cx="{cx}" cy="300" r="31" fill="#fff" stroke="{K}" stroke-width="6"/><circle cx="{cx}" cy="300" r="7" fill="{K}"/>')
    # 눈썹(굵게)
    o.append(f'<path d="M168 238 L236 214 M264 214 L332 238" stroke="{K}" stroke-width="11" stroke-linecap="round"/>')
    # 안경 (굵은 테 + 번쩍 반사)
    o.append(f'<circle cx="208" cy="300" r="42" fill="none" stroke="{K}" stroke-width="8"/><circle cx="292" cy="300" r="42" fill="none" stroke="{K}" stroke-width="8"/><path d="M248 292 h4" stroke="{K}" stroke-width="8"/>')
    o.append('<path d="M174 270 l20 -14 M184 288 l12 -8" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M262 270 l20 -14 M272 288 l12 -8" stroke="#fff" stroke-width="7" stroke-linecap="round"/>')
    # 큰 입
    o.append(f'<path d="M196 366 Q250 470 304 366 Z" fill="#7a1111" stroke="{K}" stroke-width="7" stroke-linejoin="round"/><path d="M204 370 H296 L292 388 H208 Z" fill="#fff" stroke="{K}" stroke-width="4"/><path d="M222 430 Q250 410 278 430 Q250 448 222 430 Z" fill="#ff7a8a"/>')
    # 효과 글자 · 표시
    o.append('<text x="86" y="120" font-size="74" font-weight="900" fill="#e11d48" stroke="#111" stroke-width="7" paint-order="stroke" transform="rotate(-12 86 120)">!!</text>')
    o.append('<text x="392" y="560" font-size="54" font-weight="900" fill="#fff" stroke="#111" stroke-width="7" paint-order="stroke" transform="rotate(8 392 560)">띠링!</text>')
    o.append(f'<path d="M380 224 C392 250 396 262 380 272 C364 262 368 250 380 224 Z" fill="#9be1ff" stroke="{K}" stroke-width="4"/>')
    return ''.join(o)

W, H = 1600, 900
svg = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif">']
svg.append(ns['defs'])
svg.append(f'<rect width="{W}" height="{H}" fill="#06201a"/>')
svg.append('<text x="800" y="58" font-size="38" font-weight="800" fill="#fff" text-anchor="middle">캐릭터 스타일 비교 · 같은 장면 「응원이 도착했습니다」</text>')
svg.append('<text x="800" y="92" font-size="19" fill="#9fd5c1" text-anchor="middle">아빠가 폰 알림에 눈을 번쩍 뜨는 순간 · 같은 구도 · 스타일만 다릅니다</text>')
panels = [('A · 부드러운 벡터 일러스트', '차분하고 단정함 · 교회 톤에 가장 안전', panel_A), ('B · 순한 만화풍 (추천)', '눈 · 표정 연기가 크다 · 졸음 → 번쩍이 가장 극적', panel_B), ('C · 굵은 선 웹툰풍', '재미와 임팩트가 크다 · 교회 톤에는 가벼울 수 있음', panel_C)]
for i, (t, sub, fn) in enumerate(panels):
    x = 40 + i * 520
    svg.append(f'<text x="{x+250}" y="150" font-size="27" font-weight="800" fill="{"#ffd95a" if i == 1 else "#fff"}" text-anchor="middle">{t}</text>')
    svg.append(f'<svg x="{x}" y="170" width="500" height="640" viewBox="0 0 500 640" overflow="hidden"><rect width="500" height="640" rx="18" fill="#0a2f25"/>{fn()}</svg>')
    svg.append(f'<rect x="{x}" y="170" width="500" height="640" rx="18" fill="none" stroke="{"#ffd95a" if i == 1 else "#2f6f59"}" stroke-width="{5 if i == 1 else 3}"/>')
    svg.append(f'<text x="{x+250}" y="850" font-size="19" fill="#bff5dd" text-anchor="middle">{sub}</text>')
svg.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(svg))
