# -*- coding: utf-8 -*-
# 캐릭터 시트 샘플(가족 5명 + 아빠 표정 3종). 시안용 벡터 일러스트. 이모지 없음.
import sys

def char(cx, by, s=1.0, skin='#f6d3b3', skin2='#e9b98f', hair='#3a2a20', hair_style='short', top='#3b82c4', top2='#2d6aa3',
         bottom='#34405a', glasses=False, eyes='open', mouth='smile', brows='soft', head=1.0, extra='', arm_pose='down', ear=True,
         cheek='#f19a8a'):
    o = []
    o.append(f'<g transform="translate({cx},{by}) scale({s})">')
    o.append('<ellipse cx="0" cy="4" rx="62" ry="10" fill="#000" opacity=".28"/>')
    # 다리
    o.append(f'<rect x="-27" y="-64" width="24" height="64" rx="11" fill="{bottom}"/><rect x="3" y="-64" width="24" height="64" rx="11" fill="{bottom}"/>')
    o.append('<ellipse cx="-17" cy="-1" rx="17" ry="8" fill="#26231f"/><ellipse cx="17" cy="-1" rx="17" ry="8" fill="#26231f"/>')
    # 팔(뒤)
    if arm_pose == 'phone':
        o.append(f'<path d="M-36 -128 C-62 -108 -48 -84 -22 -92" stroke="{top2}" stroke-width="20" fill="none" stroke-linecap="round"/>')
        o.append(f'<circle cx="-20" cy="-94" r="10" fill="{skin}"/>')
    else:
        o.append(f'<path d="M-38 -128 C-52 -104 -50 -84 -48 -66" stroke="{top2}" stroke-width="20" fill="none" stroke-linecap="round"/><circle cx="-48" cy="-60" r="10" fill="{skin}"/>')
    # 몸통
    o.append(f'<rect x="-40" y="-150" width="80" height="94" rx="30" fill="{top}"/>')
    o.append(f'<rect x="-40" y="-150" width="80" height="94" rx="30" fill="url(#shade)"/>')
    # 팔(앞)
    if arm_pose == 'phone':
        o.append(f'<path d="M38 -128 C60 -108 50 -86 26 -94" stroke="{top2}" stroke-width="20" fill="none" stroke-linecap="round"/><circle cx="24" cy="-96" r="10" fill="{skin}"/>')
        o.append('<rect x="8" y="-128" width="22" height="38" rx="5" fill="#1b1f24" stroke="#6ee7b7" stroke-width="2" transform="rotate(-12 19 -109)"/><rect x="11" y="-124" width="16" height="28" rx="3" fill="#fff4cf" transform="rotate(-12 19 -109)"/>')
    else:
        o.append(f'<path d="M38 -128 C52 -104 50 -84 48 -66" stroke="{top2}" stroke-width="20" fill="none" stroke-linecap="round"/><circle cx="48" cy="-60" r="10" fill="{skin}"/>')
    # 목
    o.append(f'<rect x="-11" y="-160" width="22" height="20" rx="8" fill="{skin2}"/>')
    # 머리
    hs = head
    o.append(f'<g transform="translate(0,-196) scale({hs})">')
    if hair_style == 'long':
        o.append(f'<path d="M-46 -6 C-52 -60 -30 -70 0 -70 C30 -70 52 -60 46 -6 L50 46 C40 56 28 40 28 20 L-28 20 C-28 40 -40 56 -50 46 Z" fill="{hair}"/>')
    if hair_style == 'bun':
        o.append(f'<circle cx="0" cy="-68" r="20" fill="{hair}"/>')
    if hair_style == 'pigtails':
        o.append(f'<circle cx="-48" cy="-4" r="17" fill="{hair}"/><circle cx="48" cy="-4" r="17" fill="{hair}"/>')
    if ear:
        o.append(f'<ellipse cx="-42" cy="4" rx="8" ry="10" fill="{skin2}"/><ellipse cx="42" cy="4" rx="8" ry="10" fill="{skin2}"/>')
    o.append(f'<ellipse cx="0" cy="0" rx="42" ry="44" fill="{skin}"/>')
    # 머리카락
    if hair_style in ('short', 'bun', 'long', 'pigtails', 'grand'):
        o.append(f'<path d="M-43 -8 C-46 -50 -22 -58 0 -58 C24 -58 46 -50 43 -8 C34 -30 18 -34 0 -32 C-18 -34 -34 -30 -43 -8 Z" fill="{hair}"/>')
    if hair_style == 'messy':
        o.append(f'<path d="M-44 -6 C-50 -48 -28 -62 -6 -56 C0 -70 22 -66 24 -54 C44 -52 52 -26 44 -6 C36 -28 22 -34 4 -28 C-12 -36 -32 -30 -44 -6 Z" fill="{hair}"/><path d="M-20 -52 l-6 -14 l14 8 z M16 -56 l8 -14 l2 16 z" fill="{hair}"/>')
    # 볼
    o.append(f'<ellipse cx="-26" cy="14" rx="9" ry="6" fill="{cheek}" opacity=".55"/><ellipse cx="26" cy="14" rx="9" ry="6" fill="{cheek}" opacity=".55"/>')
    # 눈썹
    if brows == 'soft':
        o.append('<path d="M-26 -14 q10 -7 18 -2 M8 -16 q10 -5 18 2" stroke="#3a2a20" stroke-width="3.2" fill="none" stroke-linecap="round"/>')
    elif brows == 'up':
        o.append('<path d="M-28 -24 q10 -10 20 -4 M8 -28 q10 -6 20 4" stroke="#3a2a20" stroke-width="3.4" fill="none" stroke-linecap="round"/>')
    elif brows == 'sleepy':
        o.append('<path d="M-28 -12 q10 3 20 0 M8 -12 q10 3 20 0" stroke="#3a2a20" stroke-width="3" fill="none" stroke-linecap="round"/>')
    # 눈
    if eyes == 'open':
        for x in (-17, 17):
            o.append(f'<ellipse cx="{x}" cy="0" rx="8" ry="9.5" fill="#fff"/><circle cx="{x}" cy="1" r="5.4" fill="#2a1a12"/><circle cx="{x+2}" cy="-2" r="1.9" fill="#fff"/>')
    elif eyes == 'wide':
        for x in (-17, 17):
            o.append(f'<ellipse cx="{x}" cy="-1" rx="11.5" ry="13.5" fill="#fff" stroke="#3a2a20" stroke-width="1.6"/><circle cx="{x}" cy="0" r="5" fill="#2a1a12"/><circle cx="{x+2}" cy="-3" r="2" fill="#fff"/>')
    elif eyes == 'closed':
        o.append('<path d="M-27 2 q10 9 20 0 M7 2 q10 9 20 0" stroke="#3a2a20" stroke-width="3.4" fill="none" stroke-linecap="round"/>')
    elif eyes == 'happy':
        o.append('<path d="M-27 4 q10 -11 20 0 M7 4 q10 -11 20 0" stroke="#3a2a20" stroke-width="3.4" fill="none" stroke-linecap="round"/>')
    if glasses:
        o.append('<circle cx="-17" cy="0" r="14" fill="none" stroke="#4a4a4a" stroke-width="2.6"/><circle cx="17" cy="0" r="14" fill="none" stroke="#4a4a4a" stroke-width="2.6"/><path d="M-3 0 h6" stroke="#4a4a4a" stroke-width="2.6"/>')
    # 입
    if mouth == 'smile':
        o.append('<path d="M-11 22 q11 11 22 0" stroke="#a5523c" stroke-width="3.2" fill="none" stroke-linecap="round"/>')
    elif mouth == 'o':
        o.append('<ellipse cx="0" cy="26" rx="8" ry="10" fill="#8a2f2f"/><ellipse cx="0" cy="30" rx="5" ry="4" fill="#e66"/>')
    elif mouth == 'sleep':
        o.append('<path d="M-8 26 q8 5 16 0" stroke="#a5523c" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="14" cy="30" r="6" fill="#bfe9ff" opacity=".85"/>')
    elif mouth == 'grin':
        o.append('<path d="M-15 20 q15 20 30 0 z" fill="#8a2f2f"/><path d="M-12 21 h24" stroke="#fff" stroke-width="3"/>')
    o.append('</g>')
    o.append(extra)
    o.append('</g>')
    return ''.join(o)

def label(x, y, t, sub=''):
    r = f'<text x="{x}" y="{y}" font-size="30" font-weight="800" fill="#fff" text-anchor="middle">{t}</text>'
    if sub:
        r += f'<text x="{x}" y="{y+26}" font-size="19" fill="#9fd5c1" text-anchor="middle">{sub}</text>'
    return r

defs = ('<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c3b2e"/><stop offset="1" stop-color="#06201a"/></linearGradient>'
        '<linearGradient id="shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>'
        '<radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd95a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd95a" stop-opacity="0"/></radialGradient></defs>')
out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1080" width="1600" height="1080" font-family="Pretendard,sans-serif">{defs}<rect width="1600" height="1080" fill="url(#bg)"/>']
out.append('<text x="800" y="62" font-size="38" font-weight="800" fill="#fff" text-anchor="middle">캐릭터 시트 샘플 · 한 가족 다섯 명</text>')
out.append('<text x="800" y="96" font-size="19" fill="#9fd5c1" text-anchor="middle">직접 그린 일러스트 · 이모지 없음 · 구도와 순서는 그대로, 그림 수준만 올린 샘플입니다</text>')
base = 470
out.append(char(190, base, 0.92, skin='#f1c9a5', skin2='#dfae86', hair='#e6e6e6', hair_style='bun', top='#8b6fd6', top2='#7358c0', bottom='#4a4560', glasses=True, brows='soft', head=1.0, extra='<path d="M-18 -140 q18 14 36 0" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>'))
out.append(char(500, base, 1.0, skin='#f6d3b3', hair='#3a2a20', hair_style='long', top='#e86a8a', top2='#d4567a', bottom='#4a3a5a'))
out.append(char(810, base, 1.06, skin='#f3c9a4', hair='#2b1d15', hair_style='short', top='#3b82c4', top2='#2d6aa3', bottom='#34405a', glasses=True))
out.append(char(1120, base, 1.04, skin='#d9a577', skin2='#c18d5f', hair='#161616', hair_style='messy', top='#f2a03d', top2='#da8a2a', bottom='#3a4250', arm_pose='phone',
                extra='<path d="M-44 -200 a44 44 0 0 1 88 0" stroke="#222" stroke-width="7" fill="none"/><circle cx="-44" cy="-196" r="10" fill="#222"/><circle cx="44" cy="-196" r="10" fill="#222"/>'))
out.append(char(1400, base, 0.8, skin='#fbe0c8', hair='#4a2f1f', hair_style='pigtails', top='#2fbf8f', top2='#25a67c', bottom='#5b6b9a', head=1.18, eyes='open', mouth='grin'))
for x, n, s in [(190, '할머니', '시니어 · 안경 · 카디건'), (500, '엄마', '긴 머리 · 분홍 블라우스'), (810, '아빠', '안경 · 파란 스웨터 · 주인공'), (1120, '청년', '헤드폰 · 주황 후디'), (1400, '아이', '양갈래 · 초록 티셔츠')]:
    out.append(label(x, 530, n, s))
out.append('<rect x="60" y="610" width="1480" height="1" fill="#2f6f59"/>')
out.append('<text x="800" y="652" font-size="30" font-weight="800" fill="#ffd95a" text-anchor="middle">주인공 아빠 · 표정 세 가지 (졸음 → 번쩍 → 미소)</text>')
b2 = 975
out.append(char(380, b2, 0.98, skin='#f3c9a4', hair='#2b1d15', hair_style='short', top='#3b82c4', top2='#2d6aa3', bottom='#34405a', glasses=True, eyes='closed', mouth='sleep', brows='sleepy',
                extra='<text x="-112" y="-206" font-size="28" fill="#bff5dd" font-weight="700">쿨…</text><text x="-146" y="-246" font-size="21" fill="#bff5dd" font-weight="700">쿨…</text>'))
out.append('<circle cx="800" cy="760" r="170" fill="url(#glow)"/>')
for (x, y, r) in [(690, 740, 18), (930, 730, 22), (640, 840, 13), (980, 830, 15), (800, 725, 15)]:
    import math
    pts = []
    for i in range(10):
        a = math.pi / 5 * i - math.pi / 2; rr = r if i % 2 == 0 else r * .45
        pts.append(f'{x + rr * math.cos(a):.1f},{y + rr * math.sin(a):.1f}')
    out.append(f'<polygon points="{" ".join(pts)}" fill="#ffd95a"/>')
out.append(char(800, b2, 1.04, skin='#f3c9a4', hair='#2b1d15', hair_style='short', top='#3b82c4', top2='#2d6aa3', bottom='#34405a', glasses=True, eyes='wide', mouth='o', brows='up', arm_pose='phone'))
out.append(char(1220, b2, 0.98, skin='#f3c9a4', hair='#2b1d15', hair_style='short', top='#3b82c4', top2='#2d6aa3', bottom='#34405a', glasses=True, eyes='happy', mouth='grin', brows='soft', arm_pose='phone'))
out.append(label(380, 1022, '졸음', '「쿨…」 오프닝 · 공감 컷'))
out.append(label(800, 1022, '번쩍', '응원이 도착했습니다 · 절정'))
out.append(label(1220, 1022, '미소', '다시 한 걸음 · 엔딩'))
out.append('</svg>')
open(sys.argv[1], 'w', encoding='utf-8').write(''.join(out))
