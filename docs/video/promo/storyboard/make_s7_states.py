# -*- coding: utf-8 -*-
# S7 성경필사: 폰 화면을 실제 쓰기 화면처럼 — 위에 성경 구절(요한복음 3:16), 아래에 직접 쓰는 칸. 맞게 쓴 글자만 구절 글자색이 바뀐다. 시안 3종.
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_programs_unified.py'), encoding='utf-8').read().split('P = []')[0]
g = {'__file__': os.path.join(HERE, 'make_programs_unified.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]; exec(src, g)
scene, LAY, title, EXC, g_, G, cp = g['scene'], g['LAY'], g['title'], g['EXC'], g['g_'], g['G'], g['cp']
V1 = '하나님이 세상을 이처럼 사랑하사'
V2 = '독생자를 주셨으니'
OK, TODO, CUR, BAD = '#0f7d63', '#b9c4be', '#e8a21a', '#e5484d'
def vline(done, rest, bad=''):
    s = f'<span style="color:{OK}">{done}</span>'
    if bad: s += f'<span style="color:{BAD};text-decoration:underline">{bad}</span>'
    return s + f'<span style="color:{TODO}">{rest}</span>'
HEAD = '<div style="display:flex;justify-content:space-between;margin:14px 16px 0;font-weight:900;font-size:13px;color:#1b2a24"><span>오늘의 필사</span><span style="font-size:11px;color:#0e8f66">요한복음 3:16</span></div>'
def prog(n):  # 절 진행 점
    return '<div style="display:flex;gap:5px;margin:8px 16px 0">' + ''.join(f'<i style="flex:1;height:7px;border-radius:4px;background:{OK if i < n else "#dfe9e4"}"></i>' for i in range(5)) + '</div>'
def verse(l1, l2, size=13):
    return f'<div style="margin:10px 14px 0;padding:10px 12px;border-radius:12px;background:#f4f8f6;border:2px solid #dbe7e1;font-size:{size}px;font-weight:900;line-height:1.7;letter-spacing:-.4px;white-space:nowrap"><div>{l1}</div><div>{l2}</div></div>'
def typed(txt, h=70, cur=True, extra=''):
    c = f'<span style="display:inline-block;width:2px;height:15px;background:{CUR};vertical-align:-2px;margin-left:1px"></span>' if cur else ''
    return f'<div style="margin:10px 14px 0;padding:9px 12px;border-radius:12px;background:#fff;border:3px solid {CUR};min-height:{h}px;font-size:15px;font-weight:900;color:#1b2a24;line-height:1.6;box-shadow:0 0 0 4px #f6e2b0">{txt}{c}{extra}</div>'
LBL = lambda t: f'<div style="margin:10px 16px 0;font-size:10px;font-weight:900;color:#6a8f80">{t}</div>'
def keyboard():
    rows = ['ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ', 'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ', 'ㅋㅌㅊㅍㅠㅜㅡ']
    k = '<div style="margin:8px 6px 0;padding:6px 4px;border-radius:10px;background:#dfe5e2">'
    for r in rows: k += '<div style="display:flex;gap:3px;justify-content:center;margin-bottom:3px">' + ''.join(f'<i style="width:18px;height:20px;border-radius:5px;background:#fff;font-style:normal;font-size:10px;font-weight:700;text-align:center;line-height:20px;color:#333">{c}</i>' for c in r) + '</div>'
    return k + '<div style="height:16px;margin:0 28px;border-radius:5px;background:#fff"></div></div>'
FULL = V1 + ' ' + V2
def state_body(n, bad=False, dots=2):
    ok_n = n - 1 if bad else n
    l1 = len(V1)
    d1 = FULL[:min(ok_n, l1)]; r1 = V1[len(d1):]
    d2 = FULL[l1 + 1:ok_n] if ok_n > l1 + 1 else ''; r2 = V2[len(d2):]
    t = FULL[:ok_n] + (f'<span style="color:{BAD};text-decoration:underline">치</span>' if bad else '')
    return (HEAD + prog(dots) + LBL('성경 구절') + verse(vline(d1, r1), vline(d2, r2)) + LBL('직접 써 보세요') + typed(t, 70)
            + (f'<div style="margin:6px 16px 0;font-size:10px;font-weight:900;color:{BAD}">틀린 글자는 빨갛게 보여요</div>' if bad else ''))
# (글자 수, 틀린 글자 표시, 진행 점 수)
STATES = [(0, False, 2), (3, False, 2), (6, False, 2), (8, True, 2), (8, False, 2), (11, False, 2), (14, False, 2), (17, False, 2), (20, False, 2), (24, False, 2), (28, False, 2), (len(FULL), False, 3), (len(FULL), False, 4)]
panels = []
for k, (n, bad, dots) in enumerate(STATES):
    html = scene('도전!!!성경필사', state_body(n, bad, dots), [], LAY, overlay=title(f'도전{EXC}', '성경필사', f'한 구절, 한 글자씩 {g_("직접")} 쓰는 말씀', '따라 쓰기 · 절 진도'))
    panels.append(html.replace('class="panel"', f'class="panel" id="w{k}"', 1))
open(OUT, 'w', encoding='utf-8').write('<html><head><meta charset="utf-8"><style>' + g['CSS'] + '</style></head><body style="background:#06201a">' + ''.join(panels) + '</body></html>')
