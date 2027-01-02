"""홍보 영상 2분 축약본 v2(저해상도). v1 은 git 기록에 있다.  사용: python3 build.py <작업 폴더>
작업 폴더는 v8/build/restore.sh 로 되살린 폴더이며 full/f4k.mp4(최종 4K 를 join 한 것)가 있어야 한다.
화면은 완성본에서 문장 단위로 골라 쓰고, 목소리는 장면별 음성, 배경음악은 새로 깐다."""
import sys, os, subprocess, wave
import numpy as np
D = sys.argv[1]; PROMO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H, FPS, SR = 960, 540, 30, 48000
# 장면 시작 시각(초): 완성본 소리와 장면 음성을 대조해 찾은 값. c18k_3~5 는 영상 순서(3, 4, 5)
OFF = {'c06w': 91.11, 'c08w': 115.48, 'c07w': 104.04, 'c18k_6': 330.40, 'c03q': 32.98, 'c29_all': 401.63, 'c01_greet': 16.58, 'c05q': 63.31, 'c05e': 71.48, 'c06b': 77.44, 'opA': 139.78, 'c12n_mq': 158.71, 'c13n_mt': 201.71,
       'c14n_mt': 216.64, 'c15n_mt': 231.88, 'c1617': 267.73, 'c18k_2': 302.63, 'c18k_4': 316.76, 'c20_curve': 343.60,
       'c21x_c': 365.23, 'c22_final': 383.40, 'c3132': 425.99, 'c36_b': 457.79}
ACT = {'c08': 1, 'c07': 1, 'c03': 1, 'c29': 4, 'c01': 1, 'c05': 1, 'c06': 1, 'opA': 2, 'c12': 2, 'c13': 2, 'c14': 2, 'c15': 2, 'c16': 3, 'c18': 3, 'c20': 3, 'c21': 3, 'c22': 3, 'c31': 4, 'c36': 4}
# (장면, 장면 안 시작, 끝)
SEG = [('c01_greet', .65, 8.95),
       ('c05q', .65, 6.65), ('c05e', .7, 3.85), ('c06b', .7, 4.85),
       ('bridge', 0, 5.0),                                  # 연결 문장(w38_01.wav, bridge.js)
       ('opA', 6.3, 13.2),
       ('c12n_mq', .35, 3.1), ('c12n_mq', 11.8, 15.6),     # 성경미션: 제목, 퀴즈
       ('c13n_mt', .35, 8.55), ('c14n_mt', .35, 7.65), ('c15n_mt', .35, 9.25),
       ('c06w', 1.75, 10.55),                               # 하나의 말씀 ("첫째," 는 뺌)
       ('c1617', 4.85, 9.75), ('c07w', 1.76, 9.1), ('c18k_6', .7, 6.0),   # 함께, 하나의 팀, 팀 안에서 격려
       ('c08w', 1.76, 7.8),                                 # 하나의 도전 ("셋째," 는 뺌)
       ('c3132', 22.4, 28.75),
       ('card', 0, 5.2),                                   # 끝 초대(w37_01.wav, card.js)
       ('c36_b', .9, 3.7)]
HOLD = int(2.0 * FPS)   # 끝 주소 화면을 멈춰 더 보여 줌(목소리 없음)
N = [round((b - a) * FPS) for _, a, b in SEG]
total = (sum(N) + HOLD) / FPS; print('길이', round(total, 2))
os.makedirs(D + '/short', exist_ok=True); O = D + '/short'
HERE = os.path.dirname(os.path.abspath(__file__))
NEW = {'card': ('card.js', 'w37_01.wav', .4), 'bridge': ('bridge.js', 'w38_01.wav', .3)}   # 새로 만든 장면: (화면, 음성, 음성 시작)
def card(n, kind='card'):   # 끝 화면(c36_b)의 로고와 교회명을 남긴 빈 배경 위에 초대 화면을 얹음
    from PIL import Image
    subprocess.run(['node', HERE + '/' + NEW[kind][0], O + '/' + kind, str(n)], check=True)
    src = frames('c36_b', .9, 1)[0]; base = np.empty_like(src); base[:] = np.median(src[75:500, :40].reshape(-1, 3), 0).astype(np.uint8)
    for y0, y1, x0, x1 in ((0, 75, 480, 960), (500, 540, 780, 960)):   # 오른쪽 위 표시와 교회명(밝은 글자만)
        p = src[y0:y1, x0:x1]; base[y0:y1, x0:x1] = np.where(p.max(2, keepdims=True) > 28, p, base[y0:y1, x0:x1])
    out = []
    for j in range(n):
        im = Image.fromarray(base).convert('RGBA'); im.alpha_composite(Image.open(f'{O}/{kind}/{j:04d}.png').convert('RGBA')); out.append(np.asarray(im.convert('RGB')))
    return np.stack(out)
def frames(scene, a, n):
    if scene in NEW:
        out = card(n, scene)
        if scene == 'bridge': out[:, :75, 480:] = out[:, :1, 480:481]   # 오른쪽 위 표시는 끝 장면에만
        return out
    r = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-ss', f'{OFF[scene] + a:.3f}', '-i', D + '/full/f4k.mp4', '-frames:v', str(n),
                        '-vf', f'scale={W}:{H}:flags=lanczos', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.uint8).reshape(-1, H, W, 3)
BG = None
LOGO, CHURCH, RAIL = (20, 55, 16, 195), (505, 540, 860, 960), (180, 370, 95, 245)   # (y0, y1, x0, x1) 접지 않고 그대로 두는 곳
def keep(out, src, boxes):
    for y0, y1, x0, x1 in boxes:   # 밝은 부분(글자, 테두리)만 옮겨 네모 자국이 남지 않게
        s, o = src[y0:y1, x0:x1], out[y0:y1, x0:x1]; m = s.max(2, keepdims=True) > 28; out[y0:y1, x0:x1] = np.where(m, s, o)
    return out
def clear(img, boxes, bg):   # 고정해 둘 곳은 접는 화면에서 지워 눌린 겹침 글자가 남지 않게
    o = img.copy()
    for y0, y1, x0, x1 in boxes: o[y0:y1, x0:x1] = bg.astype(np.uint8)
    return o
def fold(img, k, bg):
    """k 0: 원래 화면, 1: 가로 빛 줄"""
    from PIL import Image
    h = max(2, int(round(H * (1 - k) ** 2)))
    sm = np.asarray(Image.fromarray(img).resize((W, h), Image.BILINEAR), np.float32)
    out = np.empty((H, W, 3), np.float32); out[:] = bg
    y = (H - h) // 2; out[y:y + h] = sm * (1 - k)  + bg * k
    x = np.linspace(-1, 1, W); line = np.clip(1.35 - np.abs(x) * 1.35, 0, 1) * k ** 2
    out[H // 2 - 1:H // 2 + 1] += line[None, :, None] * np.array([255, 235, 245], np.float32)
    return np.clip(out, 0, 255).astype(np.uint8)
enc = subprocess.Popen(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                        '-c:v', 'libx264', '-crf', '23', '-preset', 'medium', '-pix_fmt', 'yuv420p', O + '/v.mp4'], stdin=subprocess.PIPE)
OUT_N, IN_N = 8, 10
for i, ((s, a, b), n) in enumerate(zip(SEG, N)):
    F = frames(s, a, n); assert len(F) == n, (s, len(F), n)
    if s == 'opA':   # 처음 0.5초에 남는 앞 제목 글자 조각 대신, 네 칸이 다 놓인 화면에서 시작
        F = F.copy(); F[:15] = F[15]
    if s in ('c06w', 'c07w', 'c08w'):   # 음성에서 뺀 "첫째, 둘째, 셋째" 글자도 지움(제목이 떠 있는 동안만)
        F = F.copy(); k = min(n, 80 if s == 'c08w' else 56); y0, y1, x0, x1 = 104, 146, 430, 530
        L = F[:k, y0:y1, x0 - 8:x0].mean(2, keepdims=True); R_ = F[:k, y0:y1, x1:x1 + 8].mean(2, keepdims=True)
        t_ = np.linspace(0, 1, x1 - x0)[None, None, :, None]
        F[:k, y0:y1, x0:x1] = (F[:k, y0:y1, x0 - 8:x0].mean(2, keepdims=True) * (1 - t_) + F[:k, y0:y1, x1:x1 + 8].mean(2, keepdims=True) * t_).astype(np.uint8)
    bg = np.median(F[0][:20, :20].reshape(-1, 3), 0).astype(np.float32)
    for j in range(n):
        f = F[j]
        # 2막 왼쪽 진행 표시는 접을 때도 사라지지 않게(앞뒤가 모두 표시 있는 장면일 때, 그리고 2막이 끝나는 곳)
        rail = lambda k: k < len(SEG) and SEG[k][0][:3] in ('c12', 'c13', 'c14', 'c15')
        raw = F[j]
        if i > 0 and j < IN_N:
            bx = [LOGO, CHURCH] + ([RAIL] if rail(i) and rail(i - 1) else [])
            f = keep(fold(clear(raw, bx, bg), 1 - (j + 1) / IN_N, bg), raw, bx)
        if i < len(SEG) - 1 and j >= n - OUT_N:
            bx = [LOGO, CHURCH] + ([RAIL] if rail(i) else [])
            f = keep(fold(clear(raw, bx, bg), (j - (n - OUT_N) + 1) / OUT_N, bg), raw, bx)
        if j < 15 and i == 0: f = (f * ((j + 1) / 15)).astype(np.uint8)
        enc.stdin.write(f.tobytes())
    if i == len(SEG) - 1:
        for j in range(HOLD): enc.stdin.write((F[-1] * min(1, (HOLD - 1 - j) / 20)).astype(np.uint8).tobytes())
enc.stdin.close(); assert enc.wait() == 0
# 목소리
voice = []
for (s, a, b), n in zip(SEG, N):
    if s in NEW:
        v = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', HERE + '/' + NEW[s][1], '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout, '<i2').astype(np.float32)
        c = np.zeros(n * SR // FPS, np.float32); k = int(NEW[s][2] * SR); m = min(len(v), len(c) - k); c[k:k + m] = v[:m]; voice.append(c); continue
    act = ACT[s[:3]]; p = f'{D}/v8f/a{act}/{s}_voice.wav'
    v = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout, '<i2').astype(np.float32)
    need = n * SR // FPS; c = v[int(a * SR):int(a * SR) + need]; c = np.pad(c, (0, need - len(c)))
    r = int(.03 * SR); c[:r] *= np.linspace(0, 1, r); c[-r:] *= np.linspace(1, 0, r); voice.append(c)
w = wave.open(O + '/voice.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
voice.append(np.zeros(HOLD * SR // FPS, np.float32))
w.writeframes(np.concatenate(voice).astype('<i2').tobytes()); w.close()
# 배경음악: 목소리가 나올 때 낮춤, 끝 2.5초 페이드
fc = (f'[1:a]aformat=sample_rates={SR}:channel_layouts=stereo,loudnorm=I=-16:TP=-1.5,asplit=2[v1][key];'
      f'[2:a]aformat=sample_rates={SR}:channel_layouts=stereo,atrim=0:{total:.3f},loudnorm=I=-22:TP=-2,aresample={SR},afade=t=in:d=1,afade=t=out:st={total-2.5:.3f}:d=2.5[m];'
      f'[m][key]sidechaincompress=threshold=0.02:ratio=4:attack=20:release=400[duck];'
      f'[v1][duck]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.89:level=disabled[a]')
subprocess.check_call(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', O + '/v.mp4', '-i', O + '/voice.wav', '-stream_loop', '-1', '-i', PROMO + '/bgm/1막.mp3',
                       '-filter_complex', fc, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', f'{total:.3f}', '-movflags', '+faststart',
                       O + '/short.mp4'])
