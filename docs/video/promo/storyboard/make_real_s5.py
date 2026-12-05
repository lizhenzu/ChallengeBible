# -*- coding: utf-8 -*-
# S5 도전!!!성경미션 컷 실감 샘플(구체 컷 확장 예시): 책상 위 기울어진 폰, 「완료」 도장이 화면 밖으로 튀어나옴. 이모지 없음.
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_real_all.py'), encoding='utf-8').read().split('\nGREEN = ')[0]
g = {'__file__': os.path.join(HERE, 'make_real_all.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]; exec(src, g)
CSS, desk, bible, cup, stars, phone2 = (g[k] for k in ('CSS', 'desk', 'bible', 'cup', 'stars', 'phone2'))
CSS += '.m{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:8px 14px 0}.mc{height:98px;border-radius:16px;background:#0f7d63;position:relative;color:#fff;font-weight:900;font-size:16px;padding:12px}.mc b{display:inline-block;width:24px;height:24px;border-radius:50%;background:#fff;color:#0f7d63;font-size:11px;text-align:center;line-height:24px}.mc span{position:absolute;left:12px;bottom:12px}.bar{margin:12px 14px 0;height:10px;border-radius:5px;background:linear-gradient(90deg,#22b866,#3ee7a8)}'
def cards():
    return '<div style="display:flex;justify-content:space-between;margin:14px 16px 0;font-weight:900;font-size:15px;color:#1b2a24"><span>오늘의 미션</span><span style="font-size:12px;color:#555">4 / 4 완료</span></div><div class="m">' + ''.join(f'<div class="mc"><b>0{i+1}</b><span>{t}</span></div>' for i, t in enumerate(['말씀', '퀴즈', '기도', '암송'])) + '</div><div class="bar"></div><div style="margin:10px 16px;font-size:11px;font-weight:900;color:#0e8f66;line-height:1.5">점수가 쌓여요<br>성장 단계가 올라가요</div>'
def stamp(x, y, rot, d=70):
    return f'<div style="position:absolute;left:{x}px;top:{y}px;width:{d}px;height:{d}px;border-radius:50%;border:4px solid #ffe27a;background:#0f7d6399;color:#ffe27a;font-weight:900;font-size:{d*.28:.0f}px;display:flex;align-items:center;justify-content:center;transform:translateZ(80px) rotate({rot}deg);box-shadow:0 18px 30px #0009,0 0 24px #ffe27a55">완료</div>'
body = ('<div class="panel" id="p0" style="background:#3b2412">' + desk('20% 20%') + bible(520, 270, -6, .75, 2) + cup(840, 60, .7)
        + '<div style="position:absolute;left:0;top:0;width:960px;height:540px;perspective:1300px"><div style="position:absolute;left:250px;top:-6px;width:290px;height:560px;transform-style:preserve-3d;transform:rotateY(-18deg) rotateX(8deg) rotateZ(-4deg) scale(.82);transform-origin:center">'
        + phone2('도전!!!성경미션', cards()) + stamp(96, 144, -14, 54) + stamp(218, 144, 10, 54) + stamp(96, 252, 8, 54) + stamp(218, 252, -10, 54) + '</div></div>'
        '<div style="position:absolute;left:600px;top:70px;width:340px"><div style="display:inline-block;padding:9px 18px;border-radius:12px;background:#fffaf0;color:#0e5a44;font-weight:900;font-size:19px">도전!!!성경미션</div>'
        '<div style="margin-top:16px;color:#fff;font-weight:900;font-size:38px;line-height:1.25;text-shadow:0 3px 12px #000a">매일 새로운<br><span style="color:#3ee7a8">미션 도착!</span></div><div style="margin-top:14px;color:#e5fff3;font-size:20px;font-weight:700;text-shadow:0 2px 8px #000">말씀 · 퀴즈 · 기도 · 암송</div></div>'
        + stars((200, 70, .9), (560, 420, .7)) + '</div>')
open(OUT, 'w', encoding='utf-8').write('<html><head><meta charset="utf-8"><style>' + CSS + '</style></head><body style="background:#06201a">' + body + '</body></html>')
