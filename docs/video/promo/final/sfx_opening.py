# -*- coding: utf-8 -*-
"""1막 첫 화면 시안 c00_g 전용 새 효과음 3가지(2026-12-14 사용자 「효과음을 새롭게」). 영상은 그대로 두고 소리만 바꿔 입힌다.
사용: python3 sfx_opening.py <A|B|C|D> <출력 wav>   (길이 10.6초, DH 는 11.6초, 스테레오 44100)
 A 반짝 마법: 맑은 유리 · 오르골 · 반짝이는 모래
 B 따뜻한 나무: 마림바 · 칼림바 · 부드러운 모래 바람
 C 영화 같은 웅장함: 낮은 울림 · 올라가는 소리 · 큰 화음
 D 심플 · 부드럽게: 임팩트 있는 곳 4번만 작고 둥근 소리"""
import sys, wave, numpy as np
SET, OUT = sys.argv[1], sys.argv[2]; SR = 44100; L = 11.6 if SET == 'DH' else 10.6
SH = 1.0 if SET == 'DH' else 0.0   # DH: 시험판 c00_h(프로그램 이름 때문에 3.4초 뒤를 1초 미룸)에 맞춘 D
y = np.zeros((int(L * SR), 2), np.float32); rng = np.random.default_rng(11)
T = lambda d: np.arange(int(d * SR)) / SR
def env(d, a, r): t = T(d); return np.minimum(t / a, 1) * np.exp(-t / r)
def put(t0, s, pan=0.0, g=1.0):
    i = int(t0 * SR); s = s[:len(y) - i] * g; l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    y[i:i + len(s), 0] += s * l * 1.414; y[i:i + len(s), 1] += s * r * 1.414
def tone(f, d, a=.004, r=.5, harm=((1, 1),)): t = T(d); return sum(h * np.sin(2 * np.pi * f * m * t) for m, h in harm) * env(d, a, r)
def lp(s, k):
    o = np.copy(s); 
    for i in range(1, len(o)): o[i] = o[i - 1] + k * (s[i] - o[i - 1])
    return o
def noise_swell(d, k, up=True):   # 부드러운 바람: 커졌다 작아짐(up=False 는 거꾸로 빨려 들어감)
    t = T(d); e = np.sin(np.pi * t / d) ** 2 if up else (t / d) ** 2 * np.exp(-0) 
    return lp(rng.standard_normal(len(t)), k) * e
def sand(t0, d, n, f0, f1, pan0, pan1, g, rise=False):   # 모래 알갱이 소리: 아주 짧은 반짝임 여러 개
    for j in range(n):
        p = j / n if not rise else (j / n) ** .7
        tt = t0 + p * d + rng.random() * .03; f = f0 + (f1 - f0) * p + rng.random() * 600
        e = np.sin(np.pi * p) ** .8 if not rise else p ** 1.2
        put(tt, tone(f, .08, .001, .018), pan0 + (pan1 - pan0) * p + (rng.random() - .5) * .5, g * (.35 + .65 * e) * (.5 + rng.random() * .5))
def verb(x, g=.28):   # 간단한 울림(여러 지연)
    o = x.copy()
    for d, a in ((.031, .5), (.047, .42), (.071, .35), (.113, .28), (.167, .2), (.241, .14)):
        k = int(d * SR); o[k:] += x[:-k] * a * g / .28
    return o
C5, E5, G5, A5, C6, D6, E6, G6 = 523.25, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5, 1567.98
PANS = [-.8, -.4, .4, .8]   # 4점 자리(왼쪽 바깥부터)
if SET == 'A':
    for t in (1.0, 1.55): put(t, tone(C5, 1.2, .002, .35, ((1, 1), (2, .3), (3.01, .12))), 0, .10)   # 흰 점 숨: 맑은 유리 「팅」
    for k, (f, dt) in enumerate(zip((G5, E6, A5, D6)[::1], (0, .1, .2, .3))): put(2.05 + dt, tone(f, 1.4, .003, .45, ((1, 1), (2, .25))), PANS[[0, 3, 1, 2][k]], .07)   # 갈라짐: 네 음이 양옆으로
    put(2.0, noise_swell(1.3, .03), 0, .10)
    sand(3.8, .9, 70, 3200, 2200, -.2, .2, .028)                       # 흩어짐: 반짝이는 모래
    sand(4.75, 1.0, 80, 2000, 3600, .3, -.3, .028, rise=True)          # 모임: 거꾸로 빨려 드는 모래
    for k, f in enumerate((C6, E6, G6, C6 * 2)): put(5.75 + k * .07, tone(f, 2.2, .002, .7, ((1, 1), (2.76, .12))), (k - 1.5) * .3, .06)   # 클로버: 오르골 화음
    put(6.05, noise_swell(.6, .08), 0, .06); sand(6.6, .5, 24, 4200, 5200, -.6, .6, .02)   # 제목: 반짝 휘리릭
    sand(9.8, .7, 22, 3000, 4200, 0, -.7, .018)                       # 빛 점이 떠남
elif SET == 'B':
    mar = lambda f: tone(f, .9, .001, .18, ((1, 1), (4, .25), (9.9, .05)))
    for t in (1.0, 1.55): put(t, mar(196), 0, .13)                     # 흰 점 숨: 낮은 마림바 「통」
    for k, (f, dt) in enumerate(zip((392, 440, 523.25, 587.33), (0, .12, .24, .36))): put(2.05 + dt, mar(f), PANS[[1, 2, 0, 3][k]], .14)   # 갈라짐: 마림바 네 음
    put(2.0, noise_swell(1.3, .025), 0, .07)                          # 미끄러지는 동안 부드러운 바람
    put(3.8, noise_swell(.9, .02), 0, .14); sand(3.85, .8, 40, 1500, 900, -.3, .3, .02)   # 흩어짐: 모래 바람
    put(4.75, noise_swell(1.1, .015), 0, .12); sand(4.8, 1.0, 45, 900, 1700, .3, -.3, .02, rise=True)   # 모임
    kal = lambda f: tone(f, 1.6, .001, .4, ((1, 1), (5.4, .08)))
    for k, f in enumerate((523.25, 659.25, 783.99, 987.77)): put(5.75 + k * .09, kal(f), (k - 1.5) * .3, .09)   # 클로버: 칼림바 화음
    put(6.1, noise_swell(.7, .04), 0, .08); put(6.6, mar(784), 0, .08)   # 제목
    put(9.8, noise_swell(.8, .03), -.5, .06)                          # 빛 점이 떠남
elif SET == 'C':
    boom = lambda f, d: tone(f, d, .003, .25, ((1, 1), (2, .3)))
    for t in (1.0, 1.55): put(t, boom(55, 1.2), 0, .10)               # 흰 점 숨: 낮은 심장 울림
    t = T(1.4); rs = np.sin(2 * np.pi * (110 * t + 60 * t * t)) * (t / 1.4) ** 2 * np.exp(-0); put(2.0, rs, 0, .06)   # 갈라짐: 올라가는 소리
    put(2.0, noise_swell(1.4, .04), 0, .10)
    put(3.8, noise_swell(1.0, .025), 0, .14); sand(3.85, .8, 45, 2400, 1600, -.4, .4, .02)   # 흩어짐
    t = T(1.0); rv = lp(rng.standard_normal(len(t)), .03) * (t / 1.0) ** 3; put(4.75, rv, 0, .28)   # 모임: 거꾸로 빨려 드는 소리
    put(5.75, boom(41, 2.5), 0, .24)                                  # 클로버: 큰 울림 + 화음
    for k, f in enumerate((261.63, 392.0, 523.25, 659.25)): put(5.75, tone(f, 3.0, .02, 1.1, ((1, 1), (2, .2))), (k - 1.5) * .4, .045)
    put(6.1, noise_swell(.7, .05), 0, .09)                            # 제목
    put(9.75, tone(1318.5, .8, .003, .15), -.5, .04)                  # 빛 점이 떠남
elif SET in ('D', 'DH'):   # 12-14 사용자 「요란하지 않게 · 임팩트 있는 곳만 · 간단하고 부드럽게」: 소리 4번만, 모두 작고 둥근 소리
    soft = lambda f, d, r: tone(f, d, .012, r, ((1, 1), (2, .15)))
    put(1.0, soft(110, .6, .12), 0, .035)                               # 흰 점 첫 숨: 아주 작은 「툭」(한 번만)
    put(2.0, noise_swell(1.2, .02), 0, .07)                           # 점이 갈라짐: 살짝 스치는 바람
    put(5.75 + SH, soft(523.25, 2.0, .6), 0, .028); put(5.75 + SH, soft(783.99, 2.0, .5), 0, .014)   # 클로버 완성: 부드러운 종 한 번
    put(6.1 + SH, noise_swell(.8, .025), 0, .05)                           # 제목 펼침: 작은 바람
y[:, 0] = verb(y[:, 0]); y[:, 1] = verb(y[:, 1])
n = int(.15 * SR); y[-n:] *= np.linspace(1, 0, n)[:, None]   # 끝 0.15초 페이드(딸깍 방지)
pk = np.abs(y).max(); y = y / pk * .5 if pk > .5 else y
o = wave.open(OUT, 'wb'); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes()); o.close()
print(OUT)
