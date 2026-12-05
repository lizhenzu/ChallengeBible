# -*- coding: utf-8 -*-
"""장면별 음성 합성: Typecast 음성(out_adult/*.mp3) → 장면마다 wav 한 개 + timing.js(문장 시작 · 끝 시각).
사용: python build_audio.py <음성폴더(out_adult)> <출력폴더>
"""
import os, sys, csv, wave, json, subprocess

TTS, OUT = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
TEXT = {r['file'][:-4]: r['text'] for r in csv.DictReader(open(os.path.join(HERE, '..', 'tts', 'promo_lines_adult_v1.csv'), encoding='utf-8-sig'))}
GAP = 0.35
# 장면: (이름, 음성 ID, 앞 여백, 뒤 여백, 문장 뒤 쉼(초))
SCENES = [
    ('s01_greet', ['g01', 'g02', 'g03', 'g04', 'g05', 'g06'], 1.0, 1.0, {}),
    ('s02_hook', ['h01', 'h02'], 0.6, 1.2, {'h01': 3.4}),
    ('s03_p1', ['m00_1', 'm00_2'], 0.6, 1.0, {}),
    ('s04_fore', ['a01', 'a02'], 0.6, 1.0, {}),
    ('s05_emp', ['c01', 'c02', 'c03'], 0.6, 1.2, {}),
]
os.makedirs(OUT, exist_ok=True)
def rd(p):
    w = wave.open(p, 'rb'); d = w.readframes(w.getnframes()); w.close(); return d
def sil(s): return b'\x00' * (int(s * 44100) * 4)
tim = {}
for name, ids, lead, tail, gaps in SCENES:
    pcm = sil(lead); pos = lead; lines = []
    for k, i in enumerate(ids):
        wv = f'{OUT}/_{i}.wav'
        if not os.path.exists(wv):
            subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', f'{TTS}/{i}.mp3', '-ar', '44100', '-ac', '2', '-c:a', 'pcm_s16le', wv])
        d = rd(wv); dur = len(d) / (44100 * 4)
        lines.append(dict(id=i, text=TEXT[i], s=round(pos, 3), e=round(pos + dur, 3))); pcm += d; pos += dur
        g = gaps.get(i, GAP if k < len(ids) - 1 else 0); pcm += sil(g); pos += g
    pcm += sil(tail); pos += tail
    w = wave.open(f'{OUT}/{name}.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(44100); w.writeframes(pcm); w.close()
    tim[name] = dict(total=round(pos, 3), lines=lines)
open(f'{OUT}/timing.js', 'w', encoding='utf-8').write('window.TIM = ' + json.dumps(tim, ensure_ascii=False) + ';')
for n, v in tim.items(): print(n, v['total'], [(l['id'], l['s'], l['e']) for l in v['lines']])
