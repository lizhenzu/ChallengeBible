# 도장 0~4개 상태 그림(u1~u5.png)에서 도장 조각 4장을 잘라 저장한다. 사용: python make_s5_stamp_crop.py <상태그림 폴더> <저장 폴더>
import sys, json, numpy as np
from collections import deque
from PIL import Image, ImageFilter
W, S = sys.argv[1] + '/', sys.argv[2] + '/'
ims = [Image.open(W + f'u{i}.png').convert('RGB') for i in range(1, 6)]
ims[0].save(S + 'S5_base.png')
def comps_of(m, step=4):
    sm = m[::step, ::step].copy(); H, Wd = sm.shape; dil = sm.copy()
    for _ in range(2):
        t = dil.copy(); t[1:] |= dil[:-1]; t[:-1] |= dil[1:]; t[:, 1:] |= dil[:, :-1]; t[:, :-1] |= dil[:, 1:]; dil = t
    seen = np.zeros_like(dil, bool); out = []
    for y in range(H):
        for x in range(Wd):
            if dil[y, x] and not seen[y, x]:
                q = deque([(y, x)]); seen[y, x] = True; pts = []
                while q:
                    cy, cx = q.popleft(); pts.append((cy, cx))
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < H and 0 <= nx < Wd and dil[ny, nx] and not seen[ny, nx]: seen[ny, nx] = True; q.append((ny, nx))
                out.append(pts)
    return out
info = []
for k in range(1, 5):
    d = np.abs(np.asarray(ims[k], dtype=int) - np.asarray(ims[k - 1], dtype=int)).sum(axis=2)
    m = d > 40; m[:60] = False; m[-60:] = False; m[:, :60] = False; m[:, -60:] = False
    cs = comps_of(m); cs.sort(key=len, reverse=True); c = cs[0]
    ys = [p[0] * 4 for p in c]; xs = [p[1] * 4 for p in c]
    x0, x1, y0, y1 = min(xs), max(xs) + 4, min(ys), max(ys) + 4
    pad = 10; X0 = max(0, x0 - pad); Y0 = max(0, y0 - pad); X1 = min(1919, x1 + pad); Y1 = min(1079, y1 + pad)
    mk = np.zeros_like(m); mk[Y0:Y1 + 1, X0:X1 + 1] = m[Y0:Y1 + 1, X0:X1 + 1]
    crop = ims[k].crop((X0, Y0, X1 + 1, Y1 + 1)).convert('RGBA')
    mm = Image.fromarray((mk[Y0:Y1 + 1, X0:X1 + 1] * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.6))
    crop.putalpha(mm); crop.save(S + f'S5_stamp{k}.png'); info.append([int(X0), int(Y0), int(X1 - X0 + 1), int(Y1 - Y0 + 1)])
json.dump(info, open(S + 'S5_stamps.json', 'w')); print(info)
