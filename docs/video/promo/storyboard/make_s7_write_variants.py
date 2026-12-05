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
# 시안 1: 위 구절(맞은 글자 초록) · 아래 쓰는 칸
b1 = HEAD + prog(2) + LBL('성경 구절') + verse(vline('하나님이 세상을 이처', '럼 사랑하사'), vline('', V2)) + LBL('직접 써 보세요') + typed('하나님이 세상을 이처')
# 시안 2: + 키보드, 구절은 크게 두 줄, 쓰는 칸 짧게
b2 = HEAD + verse(vline('하나님이 세상을 이처럼 사랑', '하사'), vline('', V2), 14) + typed('하나님이 세상을 이처럼 사랑', 38) + keyboard()
# 시안 3: 틀린 글자는 빨간 표시, 현재 글자는 노란 밑줄, 다 맞으면 구절 전체가 초록
b3 = HEAD + prog(3) + LBL('성경 구절') + verse(vline('하나님이 세상을 이', '처럼 사랑하사'), vline('', V2)) + LBL('직접 써 보세요') + typed(f'하나님이 세상을 이<span style="color:{BAD};text-decoration:underline">치</span>', 70) + f'<div style="margin:6px 16px 0;font-size:10px;font-weight:900;color:{BAD}">틀린 글자는 빨갛게 보여요</div>'
CAPS = {1: ('시안 1 · 구절 아래에 쓰는 칸', '위 구절은 맞게 쓴 글자만 초록으로 변함(나머지는 회색). 아래 칸에 직접 쓰는 글과 커서'),
        2: ('시안 2 · 키보드가 올라온 쓰기 화면', '실제로 폰에서 쓰는 모습: 구절 아래 쓰는 칸 + 한글 키보드. 구절은 쓴 만큼 초록'),
        3: ('시안 3 · 틀린 글자 빨간 표시까지', '맞게 쓴 글자 초록, 틀린 글자 빨강(앱의 실제 기능), 쓰는 칸에는 노란 테두리')}
panels = []
for k, body in ((1, b1), (2, b2), (3, b3)):
    html = scene('도전!!!성경필사', body, [], LAY,
                 overlay=title(f'도전{EXC}', '성경필사', f'한 구절, 한 글자씩 {g_("직접")} 쓰는 말씀', '따라 쓰기 · 절 진도'))
    panels.append(html.replace('class="panel"', f'class="panel" id="w{k}"', 1))
open(OUT, 'w', encoding='utf-8').write('<html><head><meta charset="utf-8"><style>' + g['CSS'] + '</style></head><body style="background:#06201a">' + ''.join(panels) + '</body></html>')
open(OUT + '.caps', 'w', encoding='utf-8').write('\n'.join(f'{k}|{v[0]}|{v[1]}' for k, v in CAPS.items()))
