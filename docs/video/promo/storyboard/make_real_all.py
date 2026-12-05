# -*- coding: utf-8 -*-
# 「구체」 컷 전체를 확정 스타일(책상 위 기울어진 3D 폰 + 튀어나온 카드 + 성경책 · 커피잔)로 만든다. 이모지 · 점수 없음.
import sys, os, base64
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
src = open(os.path.join(HERE, 'make_real_mix.py'), encoding='utf-8').read().split('\nT = [(')[0]
g = {'__file__': os.path.join(HERE, 'make_real_mix.py'), '__name__': 'x'}
sys.argv = ['x', os.devnull]; exec(src, g)
CSS, desk, bible, cup, stars, tag, YOUNG = (g[k] for k in ('CSS', 'desk', 'bible', 'cup', 'stars', 'tag', 'YOUNG'))
def b64(n): return 'data:image/png;base64,' + base64.b64encode(open(os.path.join(HERE, 'chars', n + '.png'), 'rb').read()).decode()
CSS += '.panel{position:relative!important;left:0!important;top:0!important;margin:0 0 24px 20px}body{height:auto!important;width:1000px!important}.rowc{display:flex;align-items:center;gap:8px;margin:8px 14px 0;padding:8px 10px;border-radius:12px;background:#e6f2ec;font-size:12px;font-weight:800;color:#2b3a33}.rowc i{font-style:normal;margin-left:auto;font-size:11px;color:#0e8f66}.rowc img{width:26px;height:26px;border-radius:50%}.bub{margin:10px 14px 0;padding:9px 12px;border-radius:14px;font-size:13px;font-weight:800;max-width:80%;color:#222}.pill{display:inline-block;padding:5px 12px;border-radius:14px;border:2px solid #e0833a;color:#c9692a;font-size:11px;font-weight:900;background:#fff}'

def phone2(title, body):
    return (f'<div class="phone" style="left:0;top:0;box-shadow:0 0 90px #3ee7a866,0 40px 70px #000a"><div class="bez"><div class="scr"><div class="isl"></div><div class="sb"><span>9:41</span><span>5G</span></div><div class="hd">{title}</div>{body}<div class="glass"></div></div></div></div>')
def scene(title, body, pop, cap, top):
    sh = '<div style="position:absolute;left:490px;top:320px;width:360px;height:140px;border-radius:50%;background:radial-gradient(#3ee7a855,#0000 70%)"></div>'
    pp = f'<div style="position:absolute;left:150px;top:140px;width:290px;background:#fff1cf;border:2px solid #f1cf80;border-radius:20px;padding:16px;transform:translateZ(90px);box-shadow:0 30px 50px #0009,0 0 40px #3ee7a855">{pop}</div>'
    return ('<div class="panel" style="background:#3b2412">' + desk() + bible(70, 130) + cup(80, 390, .85) + sh
            + '<div style="position:absolute;left:0;top:0;width:960px;height:540px;perspective:1300px"><div style="position:absolute;left:520px;top:-10px;width:290px;height:560px;transform-style:preserve-3d;transform:rotateY(-24deg) rotateX(10deg) rotateZ(5deg) scale(.78);transform-origin:center">'
            + phone2(title, body) + pp + '</div></div>' + stars((470, 70, 1), (850, 80, .7)) + tag(cap) + '</div>')
def who(n, name, t='방금'): return f'<div class="who"><img src="{b64(n)}" style="width:40px;height:40px"><b style="font-size:14px">{name}</b><i style="font-size:11px">{t}</i></div>'
def row(n, name, st): return f'<div class="rowc"><img src="{b64(n)}">{name}<i>{st}</i></div>'
GREEN = 'color:#3ee7a8'
P = []
# C 가족팀
P.append(('C_가족팀_팀보기방', scene('가족팀 · 팀보기방', row('엄마', '김영희(엄마)', '오늘 완료') + row('유년부', '홍길동(유년부)', '오늘 완료') + row('아빠', '홍성호(아빠)', '아직') + row('할머니', '할머니', '오늘 완료') + '<div style="margin:14px;font-size:11px;color:#6a7f75;font-weight:700">이번 주 체크 · 연속일</div>',
    who('유년부', '홍길동(유년부)', '오늘') + '<div class="msg" style="font-size:20px">오늘 완료</div>', f'한 가족이, <span style="{GREEN}">한 팀으로</span>', 0)))
# D 친구팀
P.append(('D_친구팀', scene('친구팀', row('친구', '바다와 사랑', '같은 부서') + '<div style="margin:22px 14px;text-align:center;font-size:14px;font-weight:900;color:#2b3a33;line-height:1.5">친구 둘이 같이<br>걸어요</div>',
    '<div style="display:flex;gap:10px;align-items:center;margin-bottom:10px"><img src="' + b64('친구') + '" style="width:44px;height:44px;border-radius:50%;border:2px solid #9fd5c1"><img src="' + b64('유년부') + '" style="width:44px;height:44px;border-radius:50%;border:2px solid #9fd5c1"><b style="font-size:14px;color:#5a4a1a;margin-left:auto">같은 부서</b></div><div class="msg" style="font-size:20px">친구 둘이 같이 걸어요</div>', f'부서가 달라도, <span style="{GREEN}">친구와 한 팀</span>', 0)))
# E 1:1 대화
P.append(('E_쪽지_1대1대화', scene('1:1 대화', '<div class="bub" style="background:#e8f3ee">오늘 말씀 같이 읽자</div><div class="bub" style="background:#0e8f66;color:#fff;margin-left:auto;margin-right:14px">좋아요, 지금 읽어요</div><div style="margin:18px 14px;font-size:10px;color:#8a9a92;font-weight:700">메시지는 30일 후 자동으로 지워져요</div>',
    who('청년', '교사') + '<div class="msg" style="font-size:20px">오늘 말씀 같이 읽자</div>', f'말을 건네면, <span style="{GREEN}">함께 읽어요</span>', 0)))
# B 성경통독 참여자(응원하기 알약)
P.append(('B_통독참여자_응원하기', scene('성경통독 참여자', row('친구', '이바다', '<span class="pill">응원하기</span>') + row('엄마', '박사랑', '<span class="pill">응원하기</span>') + row('아빠', '홍성호', '<span class="pill">응원하기</span>') + row('나', '오기쁨', '응원함'),
    who('친구', '이바다', '오늘 멈춤') + '<span class="pill" style="font-size:16px;padding:9px 22px">응원하기</span>', f'멈춘 사람 옆에 <span style="{GREEN}">응원하기</span>', 0)))
# F 응원 도착
P.append(('F_응원도착_1대1대화', scene('1:1 대화 · 응원', '<div class="card" style="margin-top:14px">' + '<div style="font-size:10px;font-weight:900;color:#8a6a12;margin-bottom:6px">성경통독 응원</div><div class="msg">오늘도 한 장, 같이 읽어요!</div></div><div style="margin:12px 16px;font-size:10px;color:#777;font-weight:700">응원하는 마음으로 보냅니다</div>',
    '<div style="font-size:12px;font-weight:900;color:#8a6a12;margin-bottom:6px">성경통독 응원</div>' + who('청년', '교사') + '<div class="msg" style="font-size:20px">오늘도 한 장, 같이 읽어요!</div>', f'응원이 <span style="{GREEN}">도착했습니다</span>', 0)))
# EXA 응원 보내기
P.append(('X_응원보내기', scene('응원하기 · 이바다', '<div class="card" style="margin-top:16px;background:#fff;border-color:#c8d6ce"><div class="msg" style="text-align:center">오늘도 한 장,<br>같이 읽어요</div></div><div style="margin:22px 40px;text-align:center"><span style="display:block;padding:11px;border-radius:22px;background:#0e8f66;color:#fff;font-weight:900;font-size:14px">보내기</span></div>',
    '<div class="msg" style="font-size:20px;text-align:center">오늘도 한 장,<br>같이 읽어요</div>', f'<span style="{GREEN}">한 마디</span>면 충분해요', 0)))
G = '<html><head><meta charset="utf-8"><style>' + CSS + '</style></head><body style="background:#06201a">' + ''.join(p[1].replace('class="panel"', f'class="panel" id="p{i}"', 1) for i, p in enumerate(P)) + '</body></html>'
open(OUT, 'w', encoding='utf-8').write(G)
print(','.join(p[0] for p in P))
