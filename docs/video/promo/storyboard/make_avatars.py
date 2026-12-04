# -*- coding: utf-8 -*-
# 정면 프로필(아바타) 스타일: 둥근 얼굴 · 갈색 외곽선 · 셀 음영 · 활짝 웃는 표정. 전 연령대 8명. 이모지 없음.
import sys
L = '#3a2620'          # 외곽선
SW = 3.6
def st(w=SW): return f'stroke="{L}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"'

HEAD = 'M-80 -6 C-80 -64 -44 -88 0 -88 C44 -88 80 -64 80 -6 C80 46 46 86 0 88 C-46 86 -80 46 -80 -6 Z'

def eyes(kind, brow_c, brows='happy', lash=False):
    o = ''
    if kind == 'happy':      # ^ ^ 활짝 웃는 눈
        o += f'<path d="M-52 6 Q-33 -16 -14 6" fill="none" {st(5)}/><path d="M14 6 Q33 -16 52 6" fill="none" {st(5)}/>'
    elif kind == 'open':
        for x in (-33, 33):
            o += (f'<ellipse cx="{x}" cy="2" rx="14" ry="18" fill="#2a1a14" {st(3)}/><circle cx="{x+4}" cy="-5" r="5.6" fill="#fff"/><circle cx="{x-5}" cy="10" r="2.8" fill="#fff"/>'
                  f'<path d="M{x-17} -6 Q{x} -24 {x+17} -6" fill="none" {st(4.5)}/>')
    elif kind == 'bigopen':  # 아기: 큰 눈
        for x in (-34, 34):
            o += (f'<ellipse cx="{x}" cy="4" rx="17" ry="21" fill="#2a1a14" {st(3)}/><circle cx="{x+5}" cy="-5" r="7" fill="#fff"/><circle cx="{x-6}" cy="12" r="3.4" fill="#fff"/>')
    # 눈썹
    if brows == 'happy':
        o += f'<path d="M-52 -26 Q-34 -36 -16 -28 M16 -28 Q34 -36 52 -26" fill="none" stroke="{brow_c}" stroke-width="5.5" stroke-linecap="round"/>'
    elif brows == 'bushy':
        o += f'<path d="M-54 -26 Q-34 -40 -12 -28 M12 -28 Q34 -40 54 -26" fill="none" stroke="{brow_c}" stroke-width="10" stroke-linecap="round"/>'
    elif brows == 'thin':
        o += f'<path d="M-52 -28 Q-34 -34 -16 -28 M16 -28 Q34 -34 52 -28" fill="none" stroke="{brow_c}" stroke-width="3.6" stroke-linecap="round"/>'
    elif brows == 'none':
        pass
    return o

def mouth(kind):
    if kind == 'grin':   # 활짝 + 치아 + 혀
        return (f'<path d="M-30 34 Q0 76 30 34 Z" fill="#7d2b2b" {st(3.4)}/><path d="M-26 35 L26 35 L22 46 L-22 46 Z" fill="#fff"/>'
                f'<ellipse cx="0" cy="58" rx="13" ry="7" fill="#f08a8a"/>')
    if kind == 'smile':
        return f'<path d="M-24 38 Q0 62 24 38" fill="none" {st(4)}/>'
    if kind == 'baby':
        return (f'<path d="M-16 40 Q0 64 16 40 Z" fill="#7d2b2b" {st(3)}/><rect x="-8" y="41" width="7" height="8" rx="2" fill="#fff"/><rect x="1" y="41" width="7" height="8" rx="2" fill="#fff"/>')
    if kind == 'gap':    # 아이: 앞니 빠짐
        return (f'<path d="M-32 34 Q0 80 32 34 Z" fill="#7d2b2b" {st(3.4)}/><path d="M-28 35 L28 35 L24 46 L-24 46 Z" fill="#fff"/><rect x="-5" y="35" width="10" height="11" fill="#7d2b2b"/>'
                f'<ellipse cx="0" cy="60" rx="14" ry="7" fill="#f08a8a"/>')

def avatar(cfg):
    sk, sk2 = cfg['skin'], cfg['skin2']
    o = []
    o.append(f'<circle cx="150" cy="150" r="150" fill="{cfg["bg"]}"/>')
    o.append('<g clip-path="url(#clip)">')
    o.append(f'<g transform="translate(150,128)">')
    o.append(cfg.get('back', ''))
    # 몸 · 옷
    o.append(f'<rect x="-22" y="70" width="44" height="50" fill="{sk2}" {st(3.2)}/>')
    o.append(cfg['body'])
    # 귀
    o.append(f'<ellipse cx="-80" cy="6" rx="13" ry="17" fill="{sk}" {st(3.2)}/><ellipse cx="80" cy="6" rx="13" ry="17" fill="{sk}" {st(3.2)}/>')
    o.append(cfg.get('earrings', ''))
    # 얼굴
    o.append(f'<path d="{HEAD}" fill="{sk}" {st()}/>')
    o.append(f'<clipPath id="hc{cfg["id"]}"><path d="{HEAD}"/></clipPath><g clip-path="url(#hc{cfg["id"]})"><path d="M44 -90 C70 -40 70 40 30 92 L100 92 L100 -90 Z" fill="{sk2}" opacity=".55"/></g>')
    o.append(f'<path d="{HEAD}" fill="none" {st()}/>')
    o.append(cfg.get('face_extra', ''))
    # 볼
    o.append('<ellipse cx="-52" cy="28" rx="17" ry="10" fill="#f4a39a" opacity=".62"/><ellipse cx="52" cy="28" rx="17" ry="10" fill="#f4a39a" opacity=".62"/>')
    o.append(f'<path d="M-4 24 q4 6 9 0" fill="none" stroke="#b47a5e" stroke-width="3" stroke-linecap="round"/>')
    o.append(eyes(cfg['eyes'], cfg['brow'], cfg.get('brows', 'happy')))
    o.append(mouth(cfg['mouth']))
    o.append(cfg.get('front', ''))
    o.append(cfg.get('glasses', ''))
    o.append(cfg.get('acc', ''))
    o.append('</g></g>')
    o.append(f'<circle cx="150" cy="150" r="149" fill="none" stroke="#e9e2d6" stroke-width="3"/>')
    return ''.join(o)

def hair(c, d, hl='#fff'):
    return f'<path d="{d}" fill="{c}" {st()}/>'
GLASS_R = '<g fill="#fff" fill-opacity=".14" stroke="#3a2620" stroke-width="4"><rect x="-58" y="-18" width="44" height="40" rx="14"/><rect x="14" y="-18" width="44" height="40" rx="14"/></g><path d="M-14 -4 h28" stroke="#3a2620" stroke-width="4"/><path d="M-46 -8 l16 -6 M26 -8 l16 -6" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>'
GLASS_O = '<g fill="#fff" fill-opacity=".14" stroke="#3a2620" stroke-width="4"><circle cx="-34" cy="2" r="24"/><circle cx="34" cy="2" r="24"/></g><path d="M-10 0 h20" stroke="#3a2620" stroke-width="4"/><path d="M-50 -10 l14 -8 M18 -10 l14 -8" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>'

def shirt(c, c2, collar='#fff'):
    return (f'<path d="M-130 178 C-130 134 -80 108 0 108 C80 108 130 134 130 178 L130 200 L-130 200 Z" fill="{c}" {st()}/>'
            f'<path d="M-130 178 C-130 134 -80 108 0 108 C-60 120 -80 150 -80 200 L-130 200 Z" fill="{c2}" opacity=".35"/>')

PEOPLE = []
# 1 영아(아기)
PEOPLE.append(dict(id=1, name='영아', sub='영아부', bg='#fdebd6', skin='#fbdcc0', skin2='#efbf9c', brow='#6b4a36', eyes='bigopen', mouth='baby', brows='thin',
    body=shirt('#bfe3f5', '#7fb9d6')+f'<path d="M-52 112 Q0 150 52 112 L44 170 Q0 190 -44 170 Z" fill="#fff" {st()}/><circle cx="0" cy="140" r="8" fill="#ffd95a" {st(2.6)}/>',
    front=f'<path d="M-8 -86 C-8 -112 16 -112 12 -94 C10 -86 2 -84 -2 -90" fill="none" {st(4)}/><path d="M-14 -80 C-30 -92 -36 -76 -26 -70" fill="#5a3d2b" {st(3)}/>'))
# 2 아이(남, 유년)
PEOPLE.append(dict(id=2, name='어린이', sub='유치부 · 유년부', bg='#e8f4d9', skin='#f7d4b0', skin2='#e8b88f', brow='#2e1f18', eyes='happy', mouth='gap', brows='happy',
    body=shirt('#2fbf8f', '#1f8f6b')+f'<path d="M-30 112 Q0 130 30 112" fill="none" stroke="#fff" stroke-width="6"/>',
    front=hair('#3a2a20', 'M-84 -10 C-96 -86 -36 -108 6 -104 C58 -108 96 -80 84 -10 C76 -44 52 -62 20 -62 C-8 -52 -54 -50 -84 -10 Z')+f'<path d="M-30 -80 C-8 -92 14 -90 34 -82" fill="none" stroke="#7a5a44" stroke-width="5" stroke-linecap="round" opacity=".7"/>'))
# 3 청소년(여, 중고등)
PEOPLE.append(dict(id=3, name='청소년', sub='중등부 · 고등부', bg='#e4e9fb', skin='#f6d3b3', skin2='#e5b38c', brow='#2b1d15', eyes='open', mouth='smile', brows='thin',
    back=hair('#2b1d15', 'M-88 -20 C-92 -96 -30 -112 14 -108 C70 -104 96 -70 88 -20 L92 70 C80 92 60 80 62 52 L-62 52 C-60 80 -80 92 -92 70 Z'),
    body=shirt('#f4f4f6', '#c8c8d0')+f'<path d="M-30 108 L0 150 L30 108 Z" fill="#26356b" {st(3)}/><path d="M-14 134 L0 124 L14 134 L0 166 Z" fill="#e0405a" {st(3)}/>',
    front=hair('#2b1d15', 'M-84 -8 C-92 -86 -34 -106 8 -102 C60 -106 94 -74 84 -8 C70 -40 50 -56 22 -58 C-6 -48 -50 -44 -84 -8 Z')+f'<path d="M-66 -52 l22 -10 M-54 -42 l22 -10" stroke="#ffd95a" stroke-width="6" stroke-linecap="round"/>'))
# 4 청년(남)
PEOPLE.append(dict(id=4, name='청년', sub='청년부', bg='#fde8dc', skin='#e0b08a', skin2='#c98f66', brow='#161616', eyes='happy', mouth='grin', brows='happy',
    body=shirt('#f2a03d', '#d98322')+f'<path d="M-44 110 Q0 148 44 110" fill="none" stroke="#d98322" stroke-width="10"/><path d="M-16 132 v48 M16 132 v48" stroke="#fff" stroke-width="4"/>',
    front=hair('#161616', 'M-86 -8 C-98 -80 -52 -112 -10 -104 C6 -122 40 -112 44 -98 C80 -96 98 -56 84 -8 C74 -40 56 -52 30 -54 C8 -64 -22 -50 -42 -38 C-62 -30 -78 -20 -86 -8 Z')+hair('#161616', 'M-40 -100 L-52 -122 L-24 -108 Z M20 -108 L34 -130 L40 -102 Z'),
    acc=f'<path d="M-92 -10 C-100 -60 -64 -100 0 -96 C64 -100 100 -60 92 -10" fill="none" stroke="#222" stroke-width="10" stroke-linecap="round"/><rect x="-104" y="-20" width="22" height="40" rx="10" fill="#222"/><rect x="82" y="-20" width="22" height="40" rx="10" fill="#222"/>'))
# 5 엄마(중년 여)
PEOPLE.append(dict(id=5, name='어머니', sub='장년부', bg='#fbe3ec', skin='#f6d6b8', skin2='#e6b592', brow='#3a2a20', eyes='happy', mouth='grin', brows='happy',
    back=hair('#4a3226', 'M-92 -16 C-100 -100 -30 -116 10 -112 C68 -108 100 -72 92 -16 L98 76 C84 100 56 84 64 52 L-64 52 C-56 84 -84 100 -98 76 Z'),
    body=shirt('#e86a8a', '#c4486a')+f'<path d="M-36 108 Q0 140 36 108" fill="none" stroke="#fff" stroke-width="6" opacity=".85"/><circle cx="0" cy="150" r="9" fill="#fff" {st(2.6)}/>',
    front=hair('#4a3226', 'M-82 -6 C-90 -86 -30 -104 10 -100 C60 -102 92 -72 82 -6 C74 -34 54 -50 30 -56 C6 -44 -36 -44 -52 -10 C-62 -30 -74 -22 -82 -6 Z')+f'<path d="M-28 -90 C-4 -100 20 -96 40 -86" fill="none" stroke="#8a6650" stroke-width="5" stroke-linecap="round" opacity=".7"/>',
    earrings=f'<circle cx="-82" cy="30" r="6" fill="#fff" {st(2.6)}/><circle cx="82" cy="30" r="6" fill="#fff" {st(2.6)}/>',
    face_extra='<path d="M-60 34 q-6 8 0 16 M60 34 q6 8 0 16" fill="none" stroke="#c9967a" stroke-width="3" stroke-linecap="round" opacity=".7"/>'))
# 6 아버지(중년 남, 샘플 스타일: 안경 · 정장 · 넥타이)
PEOPLE.append(dict(id=6, name='아버지', sub='장년부', bg='#e3f1f5', skin='#f4cfae', skin2='#e2ac84', brow='#2a1d17', eyes='happy', mouth='grin', brows='happy',
    body=shirt('#26344f', '#141c2e')+f'<path d="M-34 108 L0 160 L34 108 Z" fill="#fff" {st(3.2)}/><path d="M-8 128 L8 128 L12 190 L0 200 L-12 190 Z" fill="#2f7fd6" {st(3)}/><path d="M-34 108 L-8 128 M34 108 L8 128" {st(3)} fill="none"/>',
    front=hair('#2a1d17', 'M-84 -8 C-92 -86 -34 -106 8 -102 C60 -106 94 -74 84 -8 C74 -40 52 -56 20 -60 C-14 -50 -54 -52 -84 -8 Z')+f'<path d="M-22 -92 C4 -100 28 -92 44 -80" fill="none" stroke="#7a5a44" stroke-width="5" stroke-linecap="round" opacity=".65"/>',
    glasses=GLASS_R,
    face_extra='<path d="M-62 30 q-6 8 0 16 M62 30 q6 8 0 16" fill="none" stroke="#c9967a" stroke-width="3" stroke-linecap="round" opacity=".7"/>'))
# 7 할머니
PEOPLE.append(dict(id=7, name='할머니', sub='장년부 · 시니어', bg='#efe6fb', skin='#f4d6bd', skin2='#e0b595', brow='#9a9aa2', eyes='happy', mouth='grin', brows='thin',
    back=''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#e6e6ec" {st(3.4)}/>' for x, y, r in [(-76, -52, 26), (-48, -80, 28), (-10, -92, 30), (30, -88, 29), (62, -66, 27), (82, -30, 24), (-86, -16, 22)]),
    body=shirt('#8b6fd6', '#5f45b0')+f'<path d="M-30 110 L0 190 L30 110" fill="none" stroke="#fff" stroke-width="5" opacity=".8"/><circle cx="0" cy="136" r="7" fill="#ffd95a" {st(2.4)}/>',
    front=''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#e6e6ec" {st(3.2)}/>' for x, y, r in [(-60, -62, 20), (-30, -76, 22), (4, -80, 22), (40, -72, 21), (66, -52, 18)]),
    earrings=f'<circle cx="-82" cy="30" r="6" fill="#fff" {st(2.6)}/><circle cx="82" cy="30" r="6" fill="#fff" {st(2.6)}/>',
    glasses=GLASS_O,
    face_extra='<path d="M-62 28 q-8 10 0 20 M62 28 q8 10 0 20 M-30 -44 q30 -8 60 0" fill="none" stroke="#c9967a" stroke-width="3" stroke-linecap="round" opacity=".7"/>'))
# 8 할아버지
PEOPLE.append(dict(id=8, name='할아버지', sub='장년부 · 시니어', bg='#e6f2ff', skin='#f1cba6', skin2='#dba87e', brow='#cfcfd6', eyes='happy', mouth='grin', brows='bushy',
    back=f'<circle cx="-70" cy="-8" r="26" fill="#e6e6ec" {st(3.2)}/><circle cx="70" cy="-8" r="26" fill="#e6e6ec" {st(3.2)}/>',
    body=shirt('#6f8f6a', '#4a6a46')+f'<path d="M-30 108 L0 190 L30 108 Z" fill="#fff" {st(3)}/><path d="M-30 108 L0 190 L30 108" fill="none" {st(3)}/>',
    front=f'<path d="M-40 -60 C-20 -70 20 -70 40 -60" fill="none" stroke="#fff" stroke-width="3" opacity=".6"/><path d="M-20 -78 q20 -10 40 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>',
    glasses=GLASS_R.replace('rx="14"', 'rx="8"'),
    acc=f'<path d="M-30 44 Q0 52 30 44 Q20 58 0 58 Q-20 58 -30 44 Z" fill="#e6e6ec" {st(3)}/>',
    face_extra='<path d="M-64 24 q-8 10 0 20 M64 24 q8 10 0 20 M-30 -44 q30 -8 60 0" fill="none" stroke="#c9967a" stroke-width="3" stroke-linecap="round" opacity=".7"/>'))

W, H = 1600, 1000
svg = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Pretendard,sans-serif">',
       '<defs><clipPath id="clip"><circle cx="150" cy="150" r="149"/></clipPath></defs>',
       f'<rect width="{W}" height="{H}" fill="#f6f1e7"/>',
       '<text x="800" y="62" font-size="38" font-weight="800" fill="#3a2620" text-anchor="middle">캐릭터 시트 · 정면 프로필 · 전 연령대 여덟 명</text>',
       '<text x="800" y="96" font-size="19" fill="#7a6a5e" text-anchor="middle">보여 주신 샘플의 화풍(둥근 얼굴 · 갈색 외곽선 · 셀 음영 · 활짝 웃음)을 참고한 오리지널 · 이모지 없음</text>']
for i, p in enumerate(PEOPLE):
    cx = 200 + (i % 4) * 400; cy = 330 + (i // 4) * 400
    svg.append(f'<g transform="translate({cx-150},{cy-150})">{avatar(p)}</g>')
    svg.append(f'<text x="{cx}" y="{cy+192}" font-size="28" font-weight="800" fill="#3a2620" text-anchor="middle">{p["name"]}</text><text x="{cx}" y="{cy+222}" font-size="18" fill="#7a6a5e" text-anchor="middle">{p["sub"]}</text>')
svg.append('</svg>')
open(sys.argv[1], 'w', encoding='utf-8').write(''.join(svg))
