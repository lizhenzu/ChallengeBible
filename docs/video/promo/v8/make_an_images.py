# v8(&an=1)에서 쓰는 그림을 만든다: 필사 캡처(아래 버튼과 여백), 끝 장면 폰 4대(안드로이드 모양), 끝 문구 점
import os
from PIL import Image, ImageDraw
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'final', 'stills'))

# 1) 필사 캡처: 빈 줄을 빼서 위로 당기고, 잘린 버튼 끝(10px)을 윗모양을 뒤집어 채운 뒤 여백
for i in range(7):
    im = Image.open('app_cw_s%d.png' % i).convert('RGB'); W, H = im.size
    parts = [im.crop((0, 0, W, 200)), im.crop((0, 245, W, 745)), im.crop((0, 795, W, H)),
             im.crop((0, 2394, W, 2404)).transpose(Image.FLIP_TOP_BOTTOM), im.crop((0, 2380, W, 2381)).resize((W, 85))]
    out = Image.new('RGB', (W, H)); y = 0
    for p in parts: out.paste(p, (0, y)); y += p.height
    # 버튼 아래 모서리는 같은 버튼의 윗모서리를 뒤집어 붙여 이음 자국이 없게
    top = next(r for r in range(2270, 2340) if out.getpixel((300, r)) != out.getpixel((300, 2270)))
    cap = out.crop((0, top - 1, W, top + 35)).transpose(Image.FLIP_TOP_BOTTOM)
    bot = 2446
    ImageDraw.Draw(out)
    fill = out.crop((0, 2500, W, 2501))
    out.paste(cap, (0, bot - 35))
    out.paste(fill.resize((W, H - bot - 1)), (0, bot + 1))
    assert y == H; out.save('app_cw_s%d_an.png' % i)
    if i == 0: print('button', top, bot)

# 2) 끝 문구: 첫 점이 조각 경계에서 잘려 있던 것을 온전히. 각 점은 뒤 문구와 함께 나온다
full = Image.open('poster/tag.png').convert('RGBA')
def box(x0, x1): return (x0, 1620, x1, 1722)
D1, D2 = (1333, 1382), (1824, 1872)   # 두 점이 있는 세로 띠
empty = lambda im, a: im.paste(Image.new('RGBA', (a[1] - a[0], 102), (0, 0, 0, 0)), (a[0], 1620))
put = lambda im, a: im.paste(full.crop(box(*a)), (a[0], 1620))
t1, t2, t3 = [Image.open('poster/tag%d.png' % i).convert('RGBA') for i in (1, 2, 3)]
empty(t1, D1); put(t2, D1); empty(t2, D2); put(t3, D2)
for i, t in enumerate((t1, t2, t3)): t.save('poster/tag%d_an.png' % (i + 1))

# 3) 끝 장면 폰 4대: 위의 검은 알약(아이폰)을 없애고 모서리를 줄인 안드로이드 모양
SX0, SY0, SX1, SY1 = 79, 77, 961, 1965   # 원본 그림 속 화면 자리
HEAD = {2: 'app_read_chapter', 3: 'app_cw_s0', 4: 'app_p365_a'}
for i in range(1, 5):
    src = Image.open('poster/p%d.png' % i).convert('RGBA')
    scr = src.crop((SX0, SY0, SX1, SY1)).convert('RGB'); W, H = scr.size
    if i in HEAD:   # 알약에 가려 있던 머리줄은 앱 화면에서 다시 가져온다
        app = Image.open(HEAD[i] + '.png').convert('RGB'); app = app.resize((W, round(app.height * W / app.width)), Image.LANCZOS)
        scr.paste(app.crop((0, 0, W, 150)), (0, 0))
    else:
        ImageDraw.Draw(scr).rectangle((W // 2 - 130, 0, W // 2 + 130, 125), fill=scr.getpixel((W // 2 - 150, 60)))
    # 옛 둥근 모서리 자리(검정 테)를 같은 줄의 안쪽 색으로 채움
    px = scr.load(); R = 140
    for y in range(H):
        cy = R if y < R else (H - 1 - R if y > H - 1 - R else None)
        if cy is None or (y < 150 and i in HEAD): continue
        dy = abs(y - cy); q = R - 14
        x_in = R - int((q * q - dy * dy) ** .5) if dy < q else R
        for x in range(x_in): px[x, y] = px[x_in, y]; px[W - 1 - x, y] = px[W - 1 - x_in, y]
    S = 4
    def rr(box_, r, fill):
        m = Image.new('L', (src.width * S, src.height * S), 0)
        ImageDraw.Draw(m).rounded_rectangle([v * S for v in box_], r * S, fill=255)
        out.paste(Image.new('RGBA', src.size, fill), (0, 0), m.resize(src.size, Image.LANCZOS))
        return m.resize(src.size, Image.LANCZOS)
    out = Image.new('RGBA', src.size, (0, 0, 0, 0))
    rr((46, 44, 994, 1998), 84, (190, 197, 210, 255))        # 은색 테
    rr((55, 53, 985, 1989), 76, (12, 14, 18, 255))           # 검은 테
    m = Image.new('L', (W * S, H * S), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, W * S - 1, H * S - 1), 52 * S, fill=255)
    out.paste(scr, (SX0, SY0), m.resize((W, H), Image.LANCZOS))
    out.save('poster/p%d_an.png' % i)
