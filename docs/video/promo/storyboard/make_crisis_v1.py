# -*- coding: utf-8 -*-
# 17 「위기」 컷 개선 시안 3종(각 3컷 스토리보드): 무엇을 말하는지 처음 보는 사람도 알 수 있게 — 이어가던 날들 → 멈춘 날 → 곁의 한마디.
import sys, os, base64
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
def b64(n, d='chars_v2'):
    return 'data:image/png;base64,' + base64.b64encode(open(os.path.join(HERE, d, n + '.png'), 'rb').read()).decode()
G, Y, W = '#3af0a8', '#ffd95a', '#fff'
CP = 'M20 38C6 28 0 20 0 12C0 5 5 0 11 0C15 0 18 2 20 6C22 2 25 0 29 0C35 0 40 5 40 12C40 20 34 28 20 38Z'
BG = '<defs><radialGradient id="bgg" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#0f4a3a"/><stop offset=".6" stop-color="#0a2f25"/><stop offset="1" stop-color="#04150f"/></radialGradient><filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter></defs><rect width="960" height="540" fill="url(#bgg)"/>'
def pic(n, x, y, r, gray=False):
    f = ' style="filter:grayscale(1) brightness(.8)"' if gray else ''
    return f'<circle cx="{x}" cy="{y}" r="{r+3}" fill="#fff" opacity=".95"/><image href="{b64(n)}" x="{x-r}" y="{y-r}" width="{2*r}" height="{2*r}"{f}/>'
def cap(t, y=500, sz=34, col=W): return f'<text x="480" y="{y}" font-size="{sz}" font-weight="900" fill="{col}" text-anchor="middle" style="filter:drop-shadow(0 3px 8px #000a)">{t}</text>'
def step(n, t): return f'<rect x="24" y="22" width="150" height="40" rx="20" fill="#10231d" stroke="{G}" stroke-width="2"/><text x="99" y="49" font-size="20" font-weight="900" fill="{G}" text-anchor="middle">{n} · {t}</text>'
def bubble(x, y, w, txt, sub=''):
    return (f'<g><rect x="{x}" y="{y}" width="{w}" height="86" rx="22" fill="#fff4cf" stroke="#e0b94a" stroke-width="4"/><path d="M{x+30} {y+86} l-12 24 l34 -24Z" fill="#fff4cf" stroke="#e0b94a" stroke-width="4"/><rect x="{x+4}" y="{y+82}" width="46" height="8" fill="#fff4cf"/>'
            f'<text x="{x+w/2}" y="{y+38}" font-size="23" font-weight="900" fill="#3a2f12" text-anchor="middle">{txt}</text><text x="{x+w/2}" y="{y+66}" font-size="16" font-weight="800" fill="#8a6a12" text-anchor="middle">{sub}</text></g>')
def clover_s(cx, cy, s):
    cols = ['#fd638d', '#33b26c', '#f89d26', '#3589f5']; pos = [('47 47', -45), ('53 47', 45), ('47 53', -135), ('53 53', 135)]
    sc = s / 100; o = f'<g transform="translate({cx-50*sc:.1f} {cy-50*sc:.1f}) scale({sc:.3f})">'
    for (t, r), c in zip(pos, cols): o += f'<g transform="translate({t}) rotate({r}) scale(.95) translate(-20 -38)"><path d="{CP}" fill="{c}"/></g>'
    return o + '</g>'
def check(x, y, on, now=False):
    if on: return f'<rect x="{x}" y="{y}" width="66" height="66" rx="14" fill="#0f7d63"/><path d="M{x+16} {y+34} l13 13 l24 -28" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>'
    st = f'stroke="{Y}" stroke-width="5" stroke-dasharray="9 7"' if now else 'stroke="#5b7f73" stroke-width="3" stroke-dasharray="6 6"'
    return f'<rect x="{x}" y="{y}" width="66" height="66" rx="14" fill="#0b2c24" {st}/>'
# ---------- 시안 A: 달력(체크가 이어지다 멈춤) ----------
def cal(n_on, now=None, bright=None):
    o = ''
    for i in range(7):
        x = 150 + i * 96; on = i < n_on
        o += f'<text x="{x+33}" y="170" font-size="20" font-weight="800" fill="#9fd5c1" text-anchor="middle">{["월","화","수","목","금","토","일"][i]}</text>' + check(x, 190, on, now == i)
    return o
A = [
 BG + step('1', '이어가던 날') + cal(4) + pic('나', 130, 400, 58) + cap('매일 한 장씩, 잘 읽고 있었어요', 500) + '<text x="480" y="100" font-size="36" font-weight="900" fill="#fff" text-anchor="middle">성경 읽기 체크 달력</text>',
 BG + step('2', '멈춘 날') + cal(4, 4) + pic('나_졸음', 130, 400, 58, True) + '<text x="480" y="100" font-size="36" font-weight="900" fill="#fff" text-anchor="middle">성경 읽기 체크 달력</text>'
   + f'<text x="640" y="400" font-size="26" font-weight="900" fill="#ff9d9d" text-anchor="middle">바쁘고 · 지치고 · 깜빡 놓친 날</text><text x="640" y="436" font-size="20" font-weight="800" fill="#cfeee0" text-anchor="middle">하루 건너뛰면 길이 끊긴 것 같아요</text>' + cap('누구나 멈추는 날이 있어요', 505, 30, Y),
 BG + step('3', '곁의 한마디') + cal(4, 4) + f'<rect x="{150+4*96}" y="190" width="66" height="66" rx="14" fill="#e8a21a"/><path d="M{150+4*96+16} 224 l13 13 l24 -28" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>' + bubble(300, 300, 360, '오늘도 한 장, 같이 읽어요', '곁에서 보낸 응원') + pic('엄마', 760, 420, 54) + pic('나', 130, 400, 58) + '<text x="480" y="100" font-size="36" font-weight="900" fill="#fff" text-anchor="middle">성경 읽기 체크 달력</text>' + f'<path d="M520 262 v-6" />' + cap('다시 한 걸음이면 돼요', 505, 32, G)]
# ---------- 시안 B: 길(끊겼다 이어짐) ----------
def road(gap=False, bridge=False):
    o = '<path d="M60 380 C250 330 330 330 430 340" fill="none" stroke="#6ee7b7" stroke-width="10" stroke-dasharray="2 22" stroke-linecap="round"/>'
    o += '<path d="M560 340 C660 330 760 320 900 280" fill="none" stroke="#6ee7b7" stroke-width="10" stroke-dasharray="2 22" stroke-linecap="round" opacity="%s"/>' % ('1' if not gap or bridge else '.35')
    if bridge: o += '<path d="M430 340 C470 330 520 336 560 340" fill="none" stroke="#ffd95a" stroke-width="10" stroke-dasharray="2 22" stroke-linecap="round"/>'
    if gap and not bridge: o += '<path d="M430 340 L560 340" stroke="#ff9d9d" stroke-width="5" stroke-dasharray="8 10" opacity=".8"/><path d="M470 300 l40 80 M510 300 l-40 80" stroke="#ff9d9d" stroke-width="8" stroke-linecap="round"/>'
    return o
B = [
 BG + step('1', '걷던 길') + road() + pic('나', 300, 300, 56) + cap('혼자서도 한 걸음씩 잘 걷고 있었어요', 480, 32) + '<text x="880" y="250" font-size="20" font-weight="800" fill="#9fd5c1" text-anchor="end">성경 읽기의 길</text>',
 BG + step('2', '멈춘 날') + road(True) + pic('나_졸음', 420, 288, 56, True) + f'<text x="480" y="440" font-size="32" font-weight="900" fill="#ff9d9d" text-anchor="middle">바쁘고, 지치고, 놓친 날 길이 끊겨요</text>' + cap('마음이 약해서가 아니에요 · 누구나 그래요', 495, 24, Y),
 BG + step('3', '곁의 한마디') + road(True, True) + pic('나', 420, 288, 56) + pic('엄마', 600, 286, 54) + bubble(430, 120, 380, '같이 가요, 오늘도 한 장', '곁에서 건넨 응원') + cap('다시 한 걸음이면 돼요', 495, 32, G)]
# ---------- 시안 C: 폰(진도가 멈췄다 응원으로 다시) ----------
def phone(bar, state):
    x, y, w, h = 330, 40, 300, 440
    o = f'<ellipse cx="{x+w/2}" cy="{y+h+8}" rx="130" ry="12" fill="#000" opacity=".45"/><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="42" fill="#1a1f23"/><rect x="{x+8}" y="{y+8}" width="{w-16}" height="{h-16}" rx="35" fill="#f4fff9"/><rect x="{x+8}" y="{y+8}" width="{w-16}" height="62" rx="35" fill="#0e5a44"/><rect x="{x+8}" y="{y+40}" width="{w-16}" height="30" fill="#0e5a44"/><rect x="{x+w/2-34}" y="{y+20}" width="68" height="18" rx="9" fill="#000"/><text x="{x+w/2}" y="{y+64}" font-size="19" font-weight="900" fill="#fff" text-anchor="middle">도전!!!성경통독</text>'
    o += f'<text x="{x+30}" y="{y+112}" font-size="19" font-weight="900" fill="#1b2a24">나의 진도</text><rect x="{x+30}" y="{y+126}" width="{w-60}" height="20" rx="10" fill="#dfe9e4"/><rect x="{x+30}" y="{y+126}" width="{(w-60)*bar}" height="20" rx="10" fill="#0f7d63"/>'
    for i in range(7):
        on = i < (4 if state else 4); cx = x + 42 + i * 36
        o += f'<rect x="{cx-14}" y="{y+176}" width="30" height="30" rx="8" fill="{"#0f7d63" if i < 4 else "#e8efeb"}"/>'
    return o
C = [
 BG + step('1', '이어가던 날') + phone(.55, 1) + pic('나', 170, 360, 62) + f'<text x="170" y="456" font-size="22" font-weight="900" fill="#fff" text-anchor="middle">매일 읽는 중</text>' + cap('진도가 하루하루 쌓여요', 515, 28, G),
 BG + step('2', '멈춘 날') + phone(.55, 0) + pic('나_졸음', 170, 360, 62, True) + f'<text x="170" y="456" font-size="22" font-weight="900" fill="#ff9d9d" text-anchor="middle">며칠째 멈춤</text>' + f'<text x="800" y="200" font-size="30" font-weight="900" fill="#ff9d9d" text-anchor="middle">진도가 멈췄어요</text><text x="800" y="238" font-size="20" font-weight="800" fill="#cfeee0" text-anchor="middle">바쁘고 · 지치고 · 놓친 날</text>' + cap('누구나 멈추는 날이 있어요', 515, 28, Y),
 BG + step('3', '곁의 한마디') + phone(.55, 0) + bubble(540, 120, 380, '오늘도 한 장, 같이 읽어요', '곁에서 도착한 응원') + pic('나', 170, 360, 62) + pic('엄마', 790, 380, 56) + f'<text x="170" y="456" font-size="22" font-weight="900" fill="#fff" text-anchor="middle">다시 시작</text>' + cap('다시 한 걸음이면 돼요', 515, 28, G)]
SETS = [('시안 A · 체크 달력', '체크가 이어지던 달력이 어느 날 멈추고(바쁘고 · 지치고 · 놓친 날), 곁의 사람이 보낸 한마디로 다시 이어짐', A),
        ('시안 B · 걷던 길', '혼자 걷던 길이 끊기고 주저앉았을 때, 곁의 사람이 와서 「같이 가요」 — 길이 다시 이어짐', B),
        ('시안 C · 진도 막대(폰)', '앱의 진도 막대가 멈춘 상태에서 응원 말풍선이 도착해 다시 움직임(앱 화면과 이어짐)', C)]
Wd, H = 1400, 1160
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {Wd} {H}" width="{Wd}" height="{H}" font-family="Pretendard,sans-serif"><rect width="{Wd}" height="{H}" fill="#06201a"/>']
o.append('<text x="700" y="44" font-size="32" font-weight="800" fill="#fff" text-anchor="middle">17 「위기」 컷 개선 시안 · 3컷 스토리보드 3종</text><text x="700" y="76" font-size="17" fill="#9fd5c1" text-anchor="middle">이어가던 날 → 멈춘 날 → 곁의 한마디 : 처음 보는 사람도 「무슨 이야기인지」 알 수 있게 · 이모지 없음 · 숫자 · 점수 없음</text>')
for r, (t, sub, panels) in enumerate(SETS):
    y0 = 96 + r * 345
    o.append(f'<text x="40" y="{y0+26}" font-size="26" font-weight="800" fill="{Y}">{t}</text><text x="40" y="{y0+52}" font-size="16" fill="#bff5dd">{sub}</text>')
    for c, p in enumerate(panels):
        x = 30 + c * 455
        o.append(f'<svg x="{x}" y="{y0+66}" width="440" height="248" viewBox="0 0 960 540" overflow="hidden"><g>{p}</g></svg><rect x="{x}" y="{y0+66}" width="440" height="248" fill="none" stroke="#2f6f59" stroke-width="2"/>')
o.append('</svg>')
open(OUT, 'w', encoding='utf-8').write(''.join(o))
