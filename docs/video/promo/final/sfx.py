# -*- coding: utf-8 -*-
"""효과음을 코드로 만들어 장면 음성 wav 에 섞는다(배경 음악 없음).
사용: python3 sfx.py <장면이름> <음성폴더>   → <음성폴더>/<장면>.wav 를 덮어씀(원본은 <장면>_voice.wav)"""
import sys, os, json, wave, subprocess, shutil
import numpy as np
N, A = sys.argv[1], sys.argv[2]; HERE = os.path.dirname(os.path.abspath(__file__)); SR = 44100
src = f'{A}/{N}_voice.wav'
if not os.path.exists(src): shutil.copy(f'{A}/{N}.wav', src)
w = wave.open(src, 'rb'); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(np.float32) / 32768; w.close()
ev = json.loads(subprocess.check_output(['node', f'{HERE}/sfx_list.js', N], text=True).strip().splitlines()[-1])
rng = np.random.default_rng(7)
ev = [e for e in ev if not (e['k'] == 'tok' and any(d['k'] in ('ding', 'bell') and abs(d['t'] - e['t']) < .4 for d in ev))]   # 딩이 나는 곳은 똑을 뺀다
def env(n, a, d): t = np.arange(n) / SR; return np.minimum(t / a, 1) * np.exp(-t / d)
def lp(s, k):  # 간단한 저역 통과
    y = np.copy(s)
    for i in range(1, len(y)): y[i] = y[i - 1] + k * (s[i] - y[i - 1])
    return y
def make(k):
    if k == 'swell':   # 낮은 울림이 천천히 커졌다 사라짐
        n = int(3.0 * SR); t = np.arange(n) / SR; e = np.sin(np.pi * t / 3.0) ** 2
        # 10단계(2026-12-16 외부 의견): 이어폰에서 「웅~」이 크게 들린다 → 기본 35% 로 줄임. 예전 크기는 환경변수 SWELL_GAIN=1
        return (.10 * np.sin(2 * np.pi * 55 * t) + .05 * np.sin(2 * np.pi * 82.5 * t) + .03 * np.sin(2 * np.pi * 110 * t)) * e * float(os.environ.get('SWELL_GAIN', '0.35'))
    if k == 'whoosh':  # 부드러운 바람
        n = int(.9 * SR); t = np.arange(n) / SR; e = np.sin(np.pi * t / .9) ** 2
        return lp(rng.standard_normal(n), .05) * e * .5
    if k == 'page':    # 종이 넘김
        n = int(.28 * SR); s = rng.standard_normal(n); s = s - lp(s, .15)
        return s * env(n, .01, .06) * .12
    if k == 'stamp':   # 도장 「콩」
        n = int(.35 * SR); t = np.arange(n) / SR
        b = np.sin(2 * np.pi * (140 - 60 * t) * t) * env(n, .002, .07) * .45
        c = rng.standard_normal(n) * env(n, .0005, .006) * .15
        return b + c
    if k == 'tick':    # 시계 초침
        n = int(.05 * SR); s = rng.standard_normal(n); return (s - lp(s, .3)) * env(n, .0003, .004) * .08
    if k == 'ding':    # 맑은 알림음
        n = int(1.4 * SR); t = np.arange(n) / SR
        return (np.sin(2 * np.pi * 1318.5 * t) + .4 * np.sin(2 * np.pi * 2637 * t)) * env(n, .003, .35) * .10
    if k == 'bell':    # 마지막 맑은 종소리
        n = int(3.5 * SR); t = np.arange(n) / SR
        return sum(a * np.sin(2 * np.pi * f * t) for f, a in ((880, 1), (1760, .35), (2637, .18), (1108.7, .25))) * env(n, .004, 1.1) * .09
    if k == 'pop':     # 「뽕」: 통통 튀는 낮은 소리
        n = int(.35 * SR); t = np.arange(n) / SR
        return np.sin(2 * np.pi * (260 + 520 * np.exp(-t * 30)) * t) * env(n, .002, .09) * .5
    if k == 'tok':     # 사각 괄호 「똑」: 짧고 부드러운 클릭
        n = int(.12 * SR); t = np.arange(n) / SR
        return (np.sin(2 * np.pi * (520 - 1500 * t) * t) * env(n, .001, .03) * .35 + rng.standard_normal(n) * env(n, .0005, .004) * .03)
    raise SystemExit('모르는 효과음 ' + k)
GAIN = {'c3132': 3.0}.get(N, 1.0)   # 12-12 사용자: 4막 31 효과음은 예전에 승인한 크기(3배)로 유지
y = x.copy()
for e in ev:
    s = make(e['k']) * e.get('v', 1) * GAIN; i = int(e['t'] * SR)
    if i >= len(y): continue
    s = s[:len(y) - i]; y[i:i + len(s), 0] += s; y[i:i + len(s), 1] += s
y = np.clip(y, -1, 1)
o = wave.open(f'{A}/{N}.wav', 'wb'); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((y * 32767).astype(np.int16).tobytes()); o.close()
print(N, '효과음', len(ev), '개')
