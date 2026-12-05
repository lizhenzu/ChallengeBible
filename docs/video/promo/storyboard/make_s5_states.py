# -*- coding: utf-8 -*-
# S5 폰 장면: 도장 0~4개가 차례로 찍힌 상태 5장(차이로 도장 조각을 잘라 영상에서 팍팍 찍히게 한다).
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_programs_unified.py'), encoding='utf-8').read().split('P = []')[0]
g = {'__file__': os.path.join(HERE, 'make_programs_unified.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]; exec(src, g)
full = open(os.path.join(HERE, 'make_real_set.py'), encoding='utf-8').read()
mc_line = [l for l in full.split('\n') if l.startswith('mc = lambda')][0]; exec(mc_line, g)
scene, LAY, CSS, mc, stamp, title, EXC, g_ = (g[k] for k in ('scene', 'LAY', 'CSS', 'mc', 'stamp', 'title', 'EXC', 'g_'))
def stamp(x, y, rot, d=54, t='완료'):   # 분홍 도장(흰 바탕 + 분홍 테두리 · 번짐 없음)
    return (x, y, t, rot, f'width:{d}px;height:{d}px;border-radius:50%;border:5px solid #ff4fa3;background:#ffffffee;color:#d81b7a;font-weight:900;font-size:{d*.28:.0f}px;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 14px #0006')
ST = [(96, 144, -14), (218, 144, 10), (96, 252, 8), (218, 252, -10)]
panels = []
for n in range(5):
    h = scene('도전!!!성경미션', mc(), [stamp(*s) for s in ST[:n]], LAY, overlay=title(f'도전{EXC}', '성경미션', f'매일 새로운 {g_("미션 도착!")}', '말씀 · 퀴즈 · 기도 · 암송'))
    panels.append(h.replace('class="panel"', f'class="panel" id="s{n}"', 1))
open(OUT, 'w', encoding='utf-8').write('<html><head><meta charset="utf-8"><style>' + CSS + '</style></head><body style="background:#06201a">' + ''.join(panels) + '</body></html>')
