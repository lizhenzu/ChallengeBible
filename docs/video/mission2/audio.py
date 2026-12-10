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
def tone(f0, f1, d, dec=8):
    t = np.linspace(0, d, int(SR * d), False); f = np.linspace(f0, f1, len(t)); ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) * np.exp(-dec * t)).astype(np.float32)
def noise(d, lo, hi):
    n = np.random.RandomState(1).randn(int(SR * d)); sp = np.fft.rfft(n); fr = np.fft.rfftfreq(len(n), 1 / SR)
    sp[(fr < lo) | (fr > hi)] = 0; x = np.fft.irfft(sp, len(n)); x /= np.abs(x).max() + 1e-9
    t = np.linspace(0, 1, len(x)); return (x * np.sin(np.pi * t) ** 2).astype(np.float32)
def make(tp, f):
    if tp == 'pop': return tone(500 * f, 900 * f, .14, 18) * .8
    if tp == 'tick': return tone(1200, 900, .07, 45) * .55
    if tp == 'tap': return tone(260, 120, .12, 30) * .9
    if tp == 'ding':
        a, b = tone(1318, 1318, .6, 6), tone(1976, 1976, .5, 7) * .5; a[:len(b)] += b; return a * .5
    if tp == 'whoosh': return noise(.55, 400 * f, 3500 * f) * .55
    return tone(440, 440, .1)
for e in sfx: put(make(e['type'], e['f']), e['t'], .28 * e['vol'])
tmp = []
for L in TL[IDS[S][0]]['lines']:
    f = R / L['file']; w = f'/tmp/_v_{S}_{L["k"]}.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(f), '-ar', str(SR), '-ac', '1', w], check=True)
    with wave.open(w) as wf: a = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    put(a, L['start'], 1.0)
mix = np.clip(mix, -1, 1)
with wave.open(out, 'wb') as wf: wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(SR); wf.writeframes((mix * 32767).astype(np.int16).tobytes())
print(out, D)
