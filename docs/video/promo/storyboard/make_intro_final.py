# -*- coding: utf-8 -*-
# 확정 INTRO: 앱의 실제 클로버(_GuestClover.cshtml) 그대로 + 검은 배경 + 시안 1 흐름(잎이 차례로 피어남 → 이름).
import sys
P = 'M20 38C6 28 0 20 0 12C0 5 5 0 11 0C15 0 18 2 20 6C22 2 25 0 29 0C35 0 40 5 40 12C40 20 34 28 20 38Z'
L = [('47 47', -45, '#e8458f'), ('53 47', 45, '#22b35e'), ('47 53', -135, '#ea6a1c'), ('53 53', 135, '#3b7cf0')]
c = ''.join(f'<path transform="translate({t}) rotate({r}) scale(.95) translate(-20 -38)" d="{P}" fill="{f}"/>' for t, r, f in L)
c += '<path d="M49.5 50Q50 74 61 92" fill="none" stroke="#1f9d55" stroke-width="3.4" stroke-linecap="round"/>'
s = 3.4
o = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" width="960" height="540" font-family="Pretendard,sans-serif"><rect width="960" height="540" fill="#000"/>']
o.append(f'<g transform="translate({480-50*s} {70}) scale({s})">{c}</g>')
o.append('<text x="480" y="440" font-size="42" font-weight="900" fill="#fff" text-anchor="middle" letter-spacing="2">잠실새내교회</text>')
o.append('<text x="480" y="500" font-size="15" font-weight="800" fill="#6b7f77" text-anchor="middle">① 잎 4장이 차례로 피어나고 ② 교회 이름이 올라옴</text></svg>')
open(sys.argv[1], 'w', encoding='utf-8').write(''.join(o))
