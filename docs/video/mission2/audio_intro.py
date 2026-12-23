# 사용: python3 audio_intro.py <sfx.json> <길이 초> <출력 wav>  — 인트로 시안 효과음(audio1.py 와 같은 합성 효과음, 음성 없음)
import json, sys, numpy as np, wave
sfx = json.load(open(sys.argv[1])); D = float(sys.argv[2]); out = sys.argv[3]
SR = 44100; N = int(SR * D); mix = np.zeros(N, dtype=np.float32); rng = np.random.default_rng(7)
def put(sig, t, g):
    i = int(t * SR); sig = sig[: max(0, N - i)]
    if i < N: mix[i:i + len(sig)] += sig * g
def env(n, a, d): t = np.arange(n) / SR; return np.minimum(t / a, 1) * np.exp(-t / d)
def lp(s, k):
    y = np.copy(s)
    for i in range(1, len(y)): y[i] = y[i - 1] + k * (s[i] - y[i - 1])
    return y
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
    raise SystemExit('모르는 효과음 ' + k)
for e in sfx: put(make(e['type']), e['t'], e['vol'])
mix = np.clip(mix, -1, 1)
with wave.open(out, 'wb') as wf: wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(SR); wf.writeframes((mix * 32767).astype(np.int16).tobytes())
