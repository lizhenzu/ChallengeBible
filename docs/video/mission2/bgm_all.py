# -*- coding: utf-8 -*-
"""합친 영상(음악 없음)에 배경 음악 네 곡을 한 번에 깐다. 곡이 바뀌는 곳은 끊지 않고 겹쳐 넘긴다.

사용: python3 bgm_all.py <음악 없는 합친 영상> <출력 mp4> <조각1> <조각2> <조각3> <조각4>
      조각 4개는 길이(곡이 바뀌는 시각)를 재는 데만 쓴다.

곡 크기 · 덕킹 · 정점 제한은 bgm_mix.py 와 같은 규칙(값 · 함수를 그대로 가져다 쓴다).
첫 곡은 9.1초에 시작하고 곡 앞 3초를 건너뛴다(기존 인트로 규칙).
"""
import os, sys, subprocess, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
argv, sys.argv = sys.argv, [sys.argv[0]]
code = open(os.path.join(HERE, 'bgm_mix.py'), encoding='utf-8').read().split('for act in ACTS:')[0]
exec(code)
src, dst, pieces = argv[1], argv[2], argv[3:7]

OVER = 2.0                       # 곡이 겹치는 시간(초)
DELAY1, SKIP1, FIN1 = 14.1, 3.0, 1.5   # v7: 카운트다운 5초만큼 늦춤
D = dur(src)
starts = [0.0]
for p in pieces[:-1]:
    starts.append(starts[-1] + dur(p))
ends = starts[1:] + [D]
N = int(round(D * SR))


def stereo(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2)


voice = pcm_mono(src)[:N]
voice = np.pad(voice, (0, N - voice.size))
# 기준 소리(목소리를 올리기 전 크기): 조각마다 <조각>.ref.wav 를 그 조각 길이에 맞춰 잇는다
ref = np.zeros(N, dtype=np.float32)
for p_, a_, b_ in zip(pieces, starts, ends):
    assert os.path.exists(p_[:-4] + '.ref.wav'), '기준 소리 없음: ' + p_[:-4] + '.ref.wav'
    x = pcm_mono(p_[:-4] + '.ref.wav')
    i0 = int(a_ * SR); n_ = min(len(x), int(b_ * SR) - i0, N - i0)
    ref[i0:i0 + n_] = x[:n_]
REF = f'{TMP}/ref_all.wav'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'pcm_s16le', REF],
               input=ref.tobytes(), check=True)
music = np.zeros((N, 2), dtype=np.float32)
for i, (a, b) in enumerate(zip(starts, ends)):
    t0 = DELAY1 if i == 0 else a - OVER / 2
    t1 = D if i == 3 else b + OVER / 2
    if i == 3:
        t0 = max(t0, D - len(stereo(os.path.join(BGM, SONG[4]))) / SR)   # 끝 곡은 반복되지 않게 시작을 늦춘다
    i0, i1 = int(t0 * SR), min(N, int(t1 * SR))
    n = i1 - i0
    song = stereo(os.path.join(BGM, SONG[i + 1]))
    if i == 0:
        song = song[int(SKIP1 * SR):]
    song = np.tile(song, (n // len(song) + 1, 1))[:n].copy()

    wav = f'{TMP}/seg{i}.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a:.3f}', '-t', f'{b - a:.3f}', '-i', REF, '-vn',
                    '-c:a', 'pcm_s16le', wav], check=True)
    gain = 10 ** ((median_rms(wav) - REL - median_rms(os.path.join(BGM, SONG[i + 1]))) / 20)

    env = np.ones(n, dtype=np.float32)
    fi = int((FIN1 if i == 0 else OVER) * SR)
    env[:fi] *= np.sin(np.linspace(0, np.pi / 2, fi)) ** (2 if i == 0 else 1)   # 겹침은 같은 크기(equal power)
    fo = int((FADE_OUT if i == 3 else OVER) * SR)
    env[-fo:] *= np.cos(np.linspace(0, np.pi / 2, fo))
    music[i0:i1] += song * (env * gain)[:, None]
    print(f'곡 {i + 1}: {t0:.1f}s ~ {t1:.1f}s')

duck, thresh, floor = voice_gain_curve(REF, D)
bed = music * duck[:N, None]
# v14: 끝 인사 음성이 끝난 뒤 배경음악을 올리고(+13dB) 마지막 1.2초에 줄인다
t_ = np.arange(N) / SR
up_ = 10 ** (13.0 * np.clip((t_ - (D - 3.36)) / 0.7, 0, 1) / 20)
up_ *= np.clip((D - 0.06 - t_) / 1.2, 0, 1)
bed = bed * up_[:, None].astype(np.float32)
mix = bed + voice[:, None]
raw = f'{TMP}/all_mix.wav'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                '-c:a', 'pcm_f32le', raw], input=mix.astype(np.float32).tobytes(), check=True)
LIMIT_DB -= 0.7   # AAC 인코딩에서 정점이 약 0.6dB 넘친다
raw_ref = f'{TMP}/all_ref.wav'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                '-c:a', 'pcm_f32le', raw_ref], input=(bed + ref[:, None]).astype(np.float32).tobytes(), check=True)
gain2 = min(0.0, LIMIT_DB - float(integrated(raw_ref)['input_tp']))   # 음악 · 효과음이 예전 크기 그대로이게
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-i', raw, '-map', '0:v:0', '-map', '1:a:0',
                '-af', f'volume={gain2:.2f}dB,alimiter=limit={10 ** ((LIMIT_DB - 1.0) / 20):.4f}:level=false',
                '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', str(SR), '-ac', '2',
                '-movflags', '+faststart', '-t', f'{D:.3f}', dst], check=True)
o = integrated(dst)
print(f'{D:.2f}s  {float(o["input_i"]):.1f}LUFS / {float(o["input_tp"]):.1f}dBTP')
