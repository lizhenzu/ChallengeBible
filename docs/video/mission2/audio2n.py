# 사용: python3 audio2n.py <프레임 폴더(voices.json · sfx.json)> <출력 wav> <총 길이(초)>  — 영상 2 개편판 소리
import os, voicefx, json, sys, subprocess, numpy as np, wave, pathlib
F = pathlib.Path(sys.argv[1]); out = sys.argv[2]; D = float(sys.argv[3])
HERE = pathlib.Path(__file__).parent; R = HERE.parent.parent.parent
sfx = json.load(open(F / 'sfx.json')); voices = json.load(open(F / 'voices.json'))
SR = 44100; N = int(SR * D)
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
        return (np.sin(2 * np.pi * 1318.5 * t) + .4 * np.sin(2 * np.pi * 2637 * t)) * env(n, .003, .35) * .20
    if k == 'pop':
        n = int(.35 * SR); t = np.arange(n) / SR
        return np.sin(2 * np.pi * (260 + 520 * np.exp(-t * 30)) * t) * env(n, .002, .09) * .5
    if k == 'tick':
        n = int(.05 * SR); s = rng.standard_normal(n); return (s - lp(s, .3)) * env(n, .0003, .004) * .22
    if k == 'tok':
        n = int(.12 * SR); t = np.arange(n) / SR
        return (np.sin(2 * np.pi * (520 - 1500 * t) * t) * env(n, .001, .03) * .24 + rng.standard_normal(n) * env(n, .0005, .004) * .03)
    raise SystemExit('모르는 효과음 ' + k)
MAP = {'tap': 'tok'}
ev = [dict(e, type=MAP.get(e['type'], e['type'])) for e in sfx]
ev = [e for e in ev if not (e['type'] == 'tok' and any(d['type'] == 'ding' and abs(d['t'] - e['t']) < .41 for d in ev))]   # 딩이 나는 곳은 똑을 뺀다(홍보와 같은 규칙)
for e in ev: put(make(e['type']), e['t'], e['vol'])
for n, v in enumerate(voices):
    f = R / v['file']; w = f'/tmp/_v2n_{os.getpid()}_{n}.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(f), *voicefx.args(), '-ar', str(SR), '-ac', '1', w], check=True)
    with wave.open(w) as wf: a = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    put(a, v['start'], 1.0)
pk = float(np.abs(mix).max())
if voicefx.args(): mix = np.clip(mix, -.97, .97)   # 목소리를 올린 판은 효과음이 같이 줄지 않게 넘치는 곳만 자른다
elif pk > .97: mix = mix * (.97 / pk)
with wave.open(out, 'wb') as wf: wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(SR); wf.writeframes((mix * 32767).astype(np.int16).tobytes())
print(out, D, 'peak', round(pk, 3))
