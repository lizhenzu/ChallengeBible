# -*- coding: utf-8 -*-
# P2 「하나의 말씀」 v4: 하루의 흐름 + 위쪽 「오늘의 말씀」 카드 연결. 이모지 없음.
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_word_mix.py'), encoding='utf-8').read().split('\nTITLES = [')[0]
g = {'__file__': os.path.join(HERE, 'make_word_mix.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]
exec(src, g)
bg, beam, av, T, MEDIA, VERSE, MINT = (g[k] for k in ('bg', 'beam', 'av', 'T', 'MEDIA', 'VERSE', 'MINT'))

def left():
    return ('<rect x="40" y="46" width="152" height="40" rx="20" fill="none" stroke="#e5fff3" stroke-width="2.4"/>'
            '<text x="116" y="73" font-size="19" font-weight="800" fill="#fff" text-anchor="middle" letter-spacing="1.5">ONE WORD</text>'
            '<text x="40" y="170" font-size="66" font-weight="900" fill="#fff"><tspan fill="#3ee7a8">하나의</tspan> 말씀</text>'
            '<text x="40" y="226" font-size="26" font-weight="700" fill="#fff">교회도 가정도, <tspan fill="#3ee7a8">같은 말씀.</tspan></text>'
            '<text x="40" y="262" font-size="26" font-weight="700" fill="#fff">새벽부터 밤까지.</text>')

o = [bg('3', '#04241c', '#0e5a44'), left()]
xs = [500, 620, 740, 860]
cols = [('#3a2a5a', '#d9826a'), ('#2e6a8a', '#bfe8ff'), ('#2f7a63', '#e6ffb8'), ('#0a1f3a', '#27406a')]
order = [3, 0, 1, 2]
times = ['새벽', '아침', '낮', '밤']
o.append('<circle cx="680" cy="70" r="120" fill="url(#g3)" opacity=".8"/>')
for x in xs:
    o.append(beam(680, 108, x, 208, (x-680)*.25))
o.append(f'<g transform="translate(680,64)"><rect x="-120" y="-44" width="240" height="88" rx="12" fill="#fffaf0" stroke="#e8c77a" stroke-width="3"/>'
         f'<text x="0" y="-14" font-size="15" font-weight="900" fill="#b9954f" text-anchor="middle">오늘의 말씀 · 시편 23:1</text>'
         f'<text x="0" y="16" font-size="20" font-weight="900" fill="#0e5a44" text-anchor="middle">{VERSE}</text><rect x="-60" y="28" width="120" height="4" rx="2" fill="{MINT}"/></g>')
o.append('<g transform="translate(0,56)">')
for i, (x, k) in enumerate(zip(xs, order)):
    c1, c2 = cols[i]
    o.append(f'<defs><linearGradient id="tp{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}" stop-opacity=".55"/></linearGradient></defs>')
    o.append(f'<rect x="{x-54}" y="152" width="108" height="254" rx="16" fill="url(#tp{i})" stroke="#9fd5c1" stroke-width="2"/>')
    o.append(T(x, 182, 0, times[i], '#fff', 20))
    fn, lab, who = MEDIA[k]
    o.append(f'<g transform="translate({x},234) scale(.64)">{fn(0, 0)}</g>')
    o.append(T(x, 296, 0, lab.split(' · ')[1], fs=13))
    o.append(f'<line x1="{x}" y1="304" x2="{x}" y2="318" stroke="#d9fff0" stroke-width="2" stroke-dasharray="2 6" opacity=".7"/>')
    o.append(av(x, 350, 28, who))
    o.append(T(x, 398, 0, who, fs=14))
o.append('</g>')
o.append(f'<path d="M446 494 H914" stroke="{MINT}" stroke-width="4" stroke-linecap="round"/>')
o.append(T(680, 526, 0, '하루 종일, 같은 말씀 · 시편 23:1', '#ffe6a0', 18))
svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" width="1440" height="810" font-family="Pretendard,sans-serif">'
       + ''.join(o) + '<text x="940" y="30" font-size="13" fill="#7fbfa8" text-anchor="end">v7</text></svg>')
open(OUT, 'w', encoding='utf-8').write(svg)
