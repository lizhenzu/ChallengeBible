# -*- coding: utf-8 -*-
# 성경미션 · 성경통독 · 성경필사 · 365축복기도(같은 급의 네 프로그램) 장면을 같은 틀로: 제목 왼쪽 위, 같은 글꼴 · 크기, 폰 오른쪽.
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
full = open(os.path.join(HERE, 'make_real_set.py'), encoding='utf-8').read()
g = {'__file__': os.path.join(HERE, 'make_real_set.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]; exec(full.split('\n# S5 성경미션')[0], g)
scene, L5, CSS, cp, stamp = g['scene'], g['L5'], g['CSS'], g['cp'], g['stamp']
mc_line = [l for l in full.split('\n') if l.startswith('mc = lambda')][0]; exec(mc_line, g); mc = g['mc']
G = '#3ee7a8'
EXC = '<span style="color:#22c55e">!</span><span style="color:#5b9bff">!</span><span style="color:#ff6fae">!</span>'
LAY = dict(L5, pl=500, bible=(70, 350, -8, .72, 2), cup=(60, 60, .0, 0), stars=((890, 480, .8),))
def title(l1, l2, head, cap):
    """왼쪽 위 통일 제목: 윗줄(흰색) + 아랫줄(초록, 더 크게) + 한 줄 설명 + 작은 안내"""
    return (f'<div style="position:absolute;left:40px;top:34px;font-weight:900;font-size:56px;line-height:1.02;color:#fff;text-shadow:0 4px 14px #000b;white-space:nowrap">{l1}</div>'
            f'<div style="position:absolute;left:40px;top:96px;font-weight:900;font-size:66px;line-height:1.02;color:{G};text-shadow:0 4px 14px #000b;white-space:nowrap">{l2}</div>'
            f'<div style="position:absolute;left:42px;top:186px;color:#fff;font-weight:900;font-size:28px;line-height:1.25;text-shadow:0 3px 10px #000a">{head}</div>'
            f'<div style="position:absolute;left:42px;top:{186 + 44}px;color:#e5fff3;font-size:18px;font-weight:700;text-shadow:0 2px 8px #000">{cap}</div>')
g_ = lambda t: f'<span style="color:{G}">{t}</span>'
P = []
# S5
P.append(('성경미션', scene('도전!!!성경미션', mc(), [stamp(96, 144, -14), stamp(218, 144, 10), stamp(96, 252, 8), stamp(218, 252, -10)], LAY,
    overlay=title(f'도전{EXC}', '성경미션', f'매일 새로운 {g_("미션 도착!")}', '말씀 · 퀴즈 · 기도 · 암송'))))
# S6
chs = ''.join(f'<i class="{"" if i < 19 else "o"}">{i+1}</i>' for i in range(30))
body6 = '<div style="display:flex;justify-content:space-between;margin:14px 16px 0;font-weight:900;font-size:14px;color:#1b2a24"><span>오늘까지 읽은 장</span><span style="font-size:12px;color:#0e8f66">진도율</span></div><div class="ch">' + chs + '</div><div class="bar" style="width:63%"></div><div style="margin:10px 16px;font-size:11px;font-weight:900;color:#0e8f66">함께 읽으면 더 즐거워요</div>'
pops6 = [(98, 292, '19', -8, 'width:50px;height:50px;border-radius:50%;background:#0f7d63;border:3px solid #fff;color:#fff;font-weight:900;font-size:20px;display:flex;align-items:center;justify-content:center;box-shadow:0 18px 30px #0009,0 0 24px #3ee7a8aa'), (160, 330, '체크', 6, 'padding:7px 16px;border-radius:16px;background:#ffe27a;color:#4a3a00;font-weight:900;font-size:15px;box-shadow:0 14px 24px #0009')]
P.append(('성경통독', scene('도전!!!성경통독', body6, pops6, LAY, overlay=title(f'도전{EXC}', '성경통독', f'각자 읽고, {g_("함께")} 격려하는 성경', '장 체크 · 진도율'))))
# S7
body7 = '<div style="display:flex;justify-content:space-between;margin:14px 16px 0;font-weight:900;font-size:14px;color:#1b2a24"><span>오늘의 필사</span><span style="font-size:11px;color:#0e8f66">요한복음 3:16</span></div><div style="margin:12px 14px;border:2px solid #dbe7e1;border-radius:14px;padding:6px 12px;background:#fff"><div style="font-size:15px;font-weight:900;padding:9px 0;border-bottom:2px solid #e6efe9">하나님이 세상을</div><div style="font-size:15px;font-weight:900;padding:9px 0;border-bottom:2px solid #e6efe9">이처럼 사랑하사</div><div style="height:26px"></div></div><div style="display:flex;gap:6px;margin:6px 14px"><i style="flex:1;height:12px;border-radius:6px;background:#0f7d63"></i><i style="flex:1;height:12px;border-radius:6px;background:#0f7d63"></i><i style="flex:1;height:12px;border-radius:6px;background:#0f7d63"></i><i style="flex:1;height:12px;border-radius:6px;background:#0f7d63"></i><i style="flex:1;height:12px;border-radius:6px;background:#8fc7b4"></i></div><div style="margin:8px 16px;font-size:11px;font-weight:900;color:#0e8f66">절 진도가 차올라요</div>'
pops7 = [cp(20, 168, '<div class="msg" style="font-size:20px">하나님이 세상을<br>이처럼 사랑하사</div>', 240, -2)]
P.append(('성경필사', scene('도전!!!성경필사', body7, pops7, LAY, overlay=title(f'도전{EXC}', '성경필사', f'한 구절, 한 글자씩 {g_("직접")} 쓰는 말씀', '따라 쓰기 · 절 진도')
    + '<div style="position:absolute;left:300px;top:470px;width:230px;height:10px;border-radius:5px;transform:rotate(-20deg);background:linear-gradient(90deg,#d9b25a,#f3d98a,#b88a2e);box-shadow:0 8px 14px #0008"></div>')))
# S8
heart = '<svg width="46" height="42" viewBox="0 0 46 42"><path d="M23 40 C-6 20 4 -4 23 10 C42 -4 52 20 23 40Z" fill="#ff6fa8"/></svg>'
body8 = '<div class="sq">' + '<i></i>' * 54 + '</div><div style="margin:14px 16px;font-size:44px;font-weight:900;color:#0e8f66;display:flex;align-items:center;gap:10px">365' + heart + '</div>'
pops8 = [(150, 392, '365' + heart, 6, 'padding:10px 20px;border-radius:24px;background:#0f7d63ee;border:3px solid #3ee7a8;color:#fff;font-weight:900;font-size:30px;display:flex;align-items:center;gap:8px;box-shadow:0 18px 30px #0009,0 0 24px #3ee7a8aa')]
P.append(('365축복기도', scene('나의 365일', body8, pops8, LAY, overlay=title('부모님의 도전', '365축복기도', f'365일, 부모의 {g_("축복")} 기도', '부모님이 매일 한 편씩'))))
html = '<html><head><meta charset="utf-8"><style>' + CSS + '</style></head><body style="background:#06201a">' + ''.join(p[1].replace('class="panel"', f'class="panel" id="u{i}"', 1) for i, p in enumerate(P)) + '</body></html>'
open(OUT, 'w', encoding='utf-8').write(html)
print(','.join(p[0] for p in P))
