# 사용: python3 audio.py <장번호> <sfx.json> <출력 wav>
# 음성(tl_video2.json 시점) + 효과음(합성)을 섞어 장면 wav 를 만든다. 음성보다 효과음을 작게.
import json, sys, subprocess, numpy as np, wave, pathlib, os
S = int(sys.argv[1]); sfx = json.load(open(sys.argv[2])); out = sys.argv[3]
HERE = pathlib.Path(__file__).parent; R = HERE.parent.parent.parent
IDS = {i + 1: [k] for i, k in enumerate(['c-title','c-toc','2-1','c-s1','2-2','2-3','c-s2','2-4','2-5','2-6','c-s3','2-7','2-8','2-9','c-s4','2-10','2-11','2-12','c-s5','2-13','2-14','c-sum'])}
TL = json.load(open(R / 'docs/video/tools/tl_video2.json'))
SR = 44100; D = TL[IDS[S][0]]['D']; N = int(SR * D)
mix = np.zeros(N, dtype=np.float32)
def put(sig, t, g):
    i = int(t * SR); sig = sig[: max(0, N - i)]
    if i < N: mix[i:i + len(sig)] += sig * g
rng = np.random.default_rng(7)
def env(n, a, d): t = np.arange(n) / SR; return np.minimum(t / a, 1) * np.exp(-t / d)
def lp(s, k):
    y = np.copy(s)
    for i in range(1, len(y)): y[i] = y[i - 1] + k * (s[i] - y[i - 1])
    return y
# 홍보 영상(docs/video/promo/final/sfx.py)과 같은 효과음. tick(괄호) → 똑, tap → 똑
def make(k):
    if k == 'whoosh':
        n = int(.9 * SR); t = np.arange(n) / SR; e = np.sin(np.pi * t / .9) ** 2
        return lp(rng.standard_normal(n), .05) * e * .5
    if k == 'ding':
        n = int(1.4 * SR); t = np.arange(n) / SR
        return (np.sin(2 * np.pi * 1318.5 * t) + .4 * np.sin(2 * np.pi * 2637 * t)) * env(n, .003, .35) * .10
    if k == 'pop':
        n = int(.35 * SR); t = np.arange(n) / SR
        return np.sin(2 * np.pi * (260 + 520 * np.exp(-t * 30)) * t) * env(n, .002, .09) * .5
    if k == 'tick':
        n = int(.05 * SR); s = rng.standard_normal(n); return (s - lp(s, .3)) * env(n, .0003, .004) * .08
    if k == 'tok':
        n = int(.12 * SR); t = np.arange(n) / SR
        return (np.sin(2 * np.pi * (520 - 1500 * t) * t) * env(n, .001, .03) * .35 + rng.standard_normal(n) * env(n, .0005, .004) * .03)
    raise SystemExit('모르는 효과음 ' + k)
MAP = {'tap': 'tok'}
ev = [dict(e, type=MAP.get(e['type'], e['type'])) for e in sfx]
ev = [e for e in ev if not (e['type'] == 'tok' and any(d['type'] == 'ding' and abs(d['t'] - e['t']) < .41 for d in ev))]   # 딩이 나는 곳은 똑을 뺀다(홍보와 같은 규칙)
for e in ev: put(make(e['type']), e['t'], e['vol'])
tmp = []
for L in TL[IDS[S][0]]['lines']:
    f = R / L['file']; w = f'/tmp/_v_{S}_{L["k"]}.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(f), '-ar', str(SR), '-ac', '1', w], check=True)
    with wave.open(w) as wf: a = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    put(a, L['start'], 1.0)
mix = np.clip(mix, -1, 1)
with wave.open(out, 'wb') as wf: wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(SR); wf.writeframes((mix * 32767).astype(np.int16).tobytes())
print(out, D)
