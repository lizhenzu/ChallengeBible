# -*- coding: utf-8 -*-
# 「받은 응원」 실감 목업 시안 3종(HTML + CSS 3D): 정면 고급 폰 · 기울어진 3D 폰 · 책상 위 폰. 이모지 없음.
import sys, os, base64
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
def b64(n): return 'data:image/png;base64,' + base64.b64encode(open(os.path.join(HERE, 'chars', n + '.png'), 'rb').read()).decode()
YOUNG = b64('청년')
CSS = '''
*{box-sizing:border-box;margin:0}body{width:1400px;height:1960px;background:#06201a;font-family:Pretendard,"Noto Sans KR","Noto Sans CJK KR",sans-serif;position:relative;overflow:hidden}
.h1{position:absolute;top:22px;left:0;width:1400px;text-align:center;color:#fff;font-size:34px;font-weight:800}.h2{position:absolute;top:70px;left:0;width:1400px;text-align:center;color:#9fd5c1;font-size:18px}
.tt{position:absolute;left:60px;color:#ffd95a;font-size:28px;font-weight:800}.ss{position:absolute;left:60px;color:#bff5dd;font-size:17px}
.panel{position:absolute;left:220px;width:960px;height:540px;overflow:hidden;border:3px solid #2f6f59;background:radial-gradient(circle at 70% 50%,#0e5a44,#04241c)}
.grid{position:absolute;inset:0;background-image:linear-gradient(#1f7a5e22 1px,transparent 1px),linear-gradient(90deg,#1f7a5e22 1px,transparent 1px);background-size:48px 48px}
/* 폰 */
.phone{position:absolute;width:290px;height:560px;border-radius:50px;padding:5px;background:linear-gradient(145deg,#6b737a 0%,#2a2f33 18%,#0f1215 50%,#3a4046 82%,#7b848b 100%);box-shadow:0 0 0 1.5px #aab3ba55 inset,0 40px 70px #000a,0 10px 22px #0008}
.phone:before{content:"";position:absolute;left:-4px;top:120px;width:4px;height:44px;border-radius:2px 0 0 2px;background:#4b5258;box-shadow:0 62px 0 #4b5258}
.phone:after{content:"";position:absolute;right:-4px;top:150px;width:4px;height:76px;border-radius:0 2px 2px 0;background:#4b5258}
.bez{width:100%;height:100%;border-radius:45px;background:#050607;padding:9px;position:relative}
.scr{width:100%;height:100%;border-radius:37px;background:#f6fbf8;overflow:hidden;position:relative}
.isl{position:absolute;top:10px;left:50%;margin-left:-44px;width:88px;height:25px;border-radius:13px;background:#000;z-index:5}
.sb{height:46px;display:flex;justify-content:space-between;align-items:flex-end;padding:0 26px 6px;font-size:12px;font-weight:700;color:#fff;background:#0e5a44}
.hd{background:#0e5a44;color:#fff;font-size:17px;font-weight:900;padding:6px 20px 14px}
.card{margin:16px 14px 0;background:#fff1cf;border:1.5px solid #f1cf80;border-radius:18px;padding:14px;position:relative}
.who{display:flex;align-items:center;gap:8px;margin-bottom:8px}.who img{width:34px;height:34px;border-radius:50%;border:2px solid #9fd5c1}.who b{font-size:12px;color:#5a4a1a}.who i{font-style:normal;font-size:10px;color:#9a8650;margin-left:auto}
.msg{font-size:16px;font-weight:900;color:#2b2a22;line-height:1.35}
.rep{margin:16px 14px 0;text-align:right}.rep span{display:inline-block;padding:9px 20px;border-radius:20px;border:2px solid #e0833a;color:#c9692a;font-size:13px;font-weight:900;background:#fff}
.list{margin:18px 14px 0;display:grid;gap:8px}.list div{height:34px;border-radius:12px;background:#e6f2ec}
.glass{position:absolute;inset:0;background:linear-gradient(115deg,#fff3 0%,#fff0 28%,#fff0 60%,#fff2 100%);pointer-events:none;z-index:6}
.star{position:absolute;width:22px;height:22px;background:#ffd95a;clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%);filter:drop-shadow(0 0 8px #ffd95a)}
.tag{position:absolute;bottom:14px;left:0;width:100%;text-align:center;font-size:20px;font-weight:800;color:#bff5dd}
'''
def phone(style='', extra=''):
    return (f'<div class="phone" style="{style}"><div class="bez"><div class="scr"><div class="isl"></div><div class="sb"><span>9:41</span><span>5G</span></div><div class="hd">받은 응원</div>'
            f'<div class="card"><div class="who"><img src="{YOUNG}"><b>교사</b><i>방금</i></div><div class="msg">고마워요, 오늘도 해요!</div></div>'
            f'<div class="rep"><span>답장 응원</span></div><div class="list"><div></div><div style="width:80%"></div></div><div class="glass"></div></div></div></div>')
def v1():
    return ('<div class="panel" style="top:180px"><div class="grid"></div>'
            '<div style="position:absolute;left:330px;top:-40px;width:300px;height:300px;border-radius:50%;background:radial-gradient(circle,#3ee7a855,#0000 70%);top:120px;transform:scale(1.8)"></div>'
            '<div style="position:absolute;left:350px;top:478px;width:260px;height:30px;border-radius:50%;background:#000a;filter:blur(14px)"></div>'
            + phone('left:335px;top:22px;transform:scale(.8);transform-origin:top center')
            + '<div class="star" style="left:250px;top:90px"></div><div class="star" style="left:690px;top:150px;transform:scale(.7)"></div><div class="star" style="left:220px;top:330px;transform:scale(.6)"></div><div class="star" style="left:730px;top:360px;transform:scale(.8)"></div>'
            + '<div class="tag">응원이 도착했어요</div></div>')
def v2():
    pop = (f'<div style="position:absolute;left:150px;top:150px;width:290px;background:#fff1cf;border:2px solid #f1cf80;border-radius:20px;padding:16px;transform:translateZ(90px);box-shadow:0 30px 50px #0009,0 0 40px #3ee7a855">'
           f'<div class="who"><img src="{YOUNG}" style="width:40px;height:40px"><b style="font-size:14px">교사</b><i style="font-size:11px">방금</i></div><div class="msg" style="font-size:20px">고마워요, 오늘도 해요!</div></div>')
    return ('<div class="panel" style="top:796px"><div class="grid"></div>'
            '<div style="position:absolute;left:340px;top:400px;width:520px;height:90px;border-radius:50%;background:radial-gradient(#3ee7a844,#0000 70%);transform:rotate(-6deg)"></div>'
            '<div style="position:absolute;left:0;top:0;width:960px;height:540px;perspective:1300px"><div style="position:absolute;left:360px;top:-30px;width:290px;height:560px;transform-style:preserve-3d;transform:rotateY(-24deg) rotateX(10deg) rotateZ(5deg) scale(.88);transform-origin:center">'
            + phone('left:0;top:0') + pop + '</div></div>'
            '<div class="star" style="left:260px;top:110px"></div><div class="star" style="left:790px;top:120px;transform:scale(.7)"></div><div class="star" style="left:820px;top:380px;transform:scale(.9)"></div>'
            '<div class="tag" style="text-align:left;left:60px;bottom:40px;font-size:26px;color:#fff">응원이<br><span style="color:#3ee7a8">화면 밖으로</span> 도착해요</div></div>')
def v3():
    wood = 'repeating-linear-gradient(92deg,#6b4527 0 3px,#5e3b21 3px 7px,#73492a 7px 9px),linear-gradient(#5e3b21,#4a2e19)'
    return ('<div class="panel" style="top:1412px;background:#3b2412"><div style="position:absolute;inset:0;background:' + wood + '"></div>'
            '<div style="position:absolute;inset:0;background:radial-gradient(circle at 78% 30%,#ffd98a66,#0000 45%),radial-gradient(circle at 60% 55%,#3ee7a844,#0000 40%),linear-gradient(#0000,#0008)"></div>'
            # 성경책
            '<div style="position:absolute;left:90px;top:120px;width:300px;height:230px;transform:rotate(-8deg);border-radius:6px 14px 14px 6px;background:linear-gradient(90deg,#2a1a12,#3a2519 8%,#2f1d14);box-shadow:0 22px 40px #000a,10px 0 0 #e9dfc6 inset"></div>'
            '<div style="position:absolute;left:128px;top:132px;width:262px;height:214px;transform:rotate(-8deg);border-radius:4px 12px 12px 4px;background:linear-gradient(90deg,#d9cfae,#f3ecd6 6%,#efe6cb);box-shadow:0 6px 18px #0006"></div>'
            '<div style="position:absolute;left:190px;top:150px;width:150px;transform:rotate(-8deg);font-size:11px;line-height:1.7;color:#4b4030;font-weight:700">태초에 하나님이 천지를 창조하시니라<br>땅이 혼돈하고 공허하며<br>흑암이 깊음 위에 있고<br>하나님의 영은 수면 위에 운행하시니라</div>'
            # 커피잔
            '<div style="position:absolute;left:80px;top:380px;width:80px;height:80px;border-radius:50%;background:radial-gradient(circle,#2a160c 0 42%,#f4efe6 44% 100%);box-shadow:0 14px 24px #0009"></div>'
            + phone('left:560px;top:-20px;transform:rotate(-12deg) scale(.7);box-shadow:0 0 90px #3ee7a866,0 40px 70px #000a')
            + '<div class="star" style="left:470px;top:80px"></div><div class="star" style="left:840px;top:90px;transform:scale(.7)"></div>'
            '<div class="tag" style="left:40px;bottom:12px;text-align:left;font-size:22px;color:#fff;text-shadow:0 2px 8px #000">말씀 옆에서, 응원이 도착했어요</div></div>')
T = [('시안 1 · 정면 고급 폰', '금속 테두리 · 유리 반사 · 부드러운 그림자, 뒤에서 민트 빛이 번짐'), ('시안 2 · 기울어진 3D 폰', '폰을 비스듬히 세우고 응원 카드가 화면 밖으로 튀어나옴'), ('시안 3 · 책상 위 폰', '성경책 · 커피 옆에 놓인 폰, 화면 빛이 책상에 번짐(위에서 본 장면)')]
h = f'<html><head><meta charset="utf-8"><style>{CSS}</style></head><body><div class="h1">「받은 응원」 컷 · 실감 목업 시안 3종</div><div class="h2">실제 사진이 아니라 사진처럼 보이게 그린 그림 · 앱 문구는 원래 그대로 · 이모지 없음 · v1</div>'
for i, (t, s) in enumerate(T):
    y = 110 + i * 616
    h += f'<div class="tt" style="top:{y}px">{t}</div><div class="ss" style="top:{y+38}px">{s}</div>'
h += v1() + v2() + v3() + '</body></html>'
open(OUT, 'w', encoding='utf-8').write(h)
