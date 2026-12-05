# -*- coding: utf-8 -*-
# S5 성경미션: 왼쪽에 「도전!!!성경미션」 제목을 크게 보이게 하는 시안 3종.
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
full = open(os.path.join(HERE, 'make_real_set.py'), encoding='utf-8').read()
src = full.split('\n# S5 성경미션')[0]
g = {'__file__': os.path.join(HERE, 'make_real_set.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]; exec(src, g)
mc_line = [l for l in full.split('\n') if l.startswith('mc = lambda')][0]; exec(mc_line, g)
scene, L5, CSS, mc, stamp = g['scene'], g['L5'], g['CSS'], g['mc'], g['stamp']
EXC = '<span style="color:#22c55e">!</span><span style="color:#5b9bff">!</span><span style="color:#ff6fae">!</span>'
G = '#3ee7a8'
def sub(y, big=34):
    return (f'<div style="position:absolute;left:44px;top:{y}px;color:#fff;font-weight:900;font-size:{big}px;line-height:1.25;text-shadow:0 3px 12px #000a">매일 새로운 <span style="color:{G}">미션 도착!</span></div>'
            f'<div style="position:absolute;left:44px;top:{y+big*1.5:.0f}px;color:#e5fff3;font-size:20px;font-weight:700;text-shadow:0 2px 8px #000">말씀 · 퀴즈 · 기도 · 암송</div>')
OV = {
 1: f'<div style="position:absolute;left:36px;top:46px;font-weight:900;font-size:62px;line-height:1.1;color:#fff;text-shadow:0 4px 16px #000b;white-space:nowrap">도전{EXC}<span style="color:{G}">성경미션</span></div>' + sub(150),
 2: f'<div style="position:absolute;left:40px;top:44px;font-weight:900;font-size:86px;line-height:1.02;color:#fff;text-shadow:0 5px 18px #000b">도전{EXC}</div><div style="position:absolute;left:40px;top:136px;font-weight:900;font-size:100px;line-height:1.02;color:{G};text-shadow:0 5px 18px #000b">성경미션</div>' + sub(262, 32),
 3: f'<div style="position:absolute;left:-20px;top:50px;width:560px;padding:14px 0 14px 56px;background:#0f7d63;transform:rotate(-4deg);box-shadow:0 14px 30px #0009;border-top:4px solid #3ee7a8;border-bottom:4px solid #3ee7a8"><span style="font-weight:900;font-size:50px;color:#fff;white-space:nowrap">도전{EXC}<span style="color:#ffe9a8">성경미션</span></span></div>' + sub(170),
}
LAY = {1: dict(L5, pl=470, bible=(70, 330, -8, .75, 2), cup=(60, 60, .0, 0), stars=((880, 470, .8),)), 2: dict(L5, pl=520, bible=(130, 360, -6, .7, 2), cup=(60, 60, .0, 0), stars=((880, 470, .8),)), 3: dict(L5, pl=520, bible=(70, 330, -8, .75, 2), cup=(60, 60, .0, 0), stars=((880, 470, .8),))}
panels = []
for k in (1, 2, 3):
    html = scene('도전!!!성경미션', mc(), [stamp(96, 144, -14), stamp(218, 144, 10), stamp(96, 252, 8), stamp(218, 252, -10)], LAY[k], overlay=OV[k])
    panels.append(html.replace('class="panel"', f'class="panel" id="v{k}"', 1))
open(OUT, 'w', encoding='utf-8').write('<html><head><meta charset="utf-8"><style>' + CSS + '</style></head><body style="background:#06201a">' + ''.join(panels) + '</body></html>')
