# -*- coding: utf-8 -*-
# INTRO v3: 검은 배경 + 납작하고 맑은 색 네 원(사용자가 준 클로버 그림) + 「잠실새내교회」.
import sys
OUT = sys.argv[1]
C = ['#fd638d', '#33b26c', '#f89d26', '#3589f5']
o = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" width="1920" height="1080" font-family="Pretendard,sans-serif"><rect width="960" height="540" fill="#000"/>',
     '<defs><radialGradient id="gl"><stop offset="0" stop-color="#3ee7a8" stop-opacity=".30"/><stop offset="1" stop-color="#3ee7a8" stop-opacity="0"/></radialGradient></defs><circle cx="480" cy="225" r="230" fill="url(#gl)"/>']
for (dx, dy), c in zip(((-1, -1), (1, -1), (-1, 1), (1, 1)), C):
    o.append(f'<circle cx="{480+dx*58}" cy="{225+dy*58}" r="54" fill="{c}"/>')
o.append('<text x="480" y="430" font-size="46" font-weight="900" fill="#fff" text-anchor="middle" letter-spacing="3">잠실새내교회</text><rect x="400" y="446" width="160" height="5" rx="2.5" fill="#3ee7a8"/>')
for x, y, r in ((300, 120, 7), (680, 140, 9), (250, 330, 5), (720, 320, 6)):
    o.append(f'<path d="M{x} {y-r} Q{x} {y} {x+r} {y} Q{x} {y} {x} {y+r} Q{x} {y} {x-r} {y} Q{x} {y} {x} {y-r}Z" fill="#fff" opacity=".9"/>')
o.append('</svg>'); open(OUT, 'w', encoding='utf-8').write(''.join(o))
