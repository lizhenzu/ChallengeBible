# -*- coding: utf-8 -*-
"""미션 수행법 제1~4막 최신본에 배경 음악을 깐 사본을 만든다(원본은 건드리지 않는다).

사용: python3 bgm_mix.py [--rel 10] [--duck 4] [--acts 1,2] [--out 폴더] [--samples]
  --rel  : 곡을 목소리보다 몇 dB 아래로 둘지(기본 10 dB). 작을수록 곡이 크게 들린다.
  --duck : 목소리가 나올 때 곡을 얼마나 더 낮출지(비율, 기본 4). 클수록 목소리에 양보.

입력  미션수행_최종/미션수행_제N막_최신본.mp4   (1920x1080 · 30fps · 음성 44.1k 모노)
곡    ../promo/final/bgm/bgm1~4.mp3  (제1막 Soft Beginnings · 제2막 First Light
                                    · 제3막 Bright Morning · 제4막 Warm Resolve)
처리  ① 곡마다 원래 크기가 달라서, 목소리 크기를 기준으로 삼아 곡의 음량을 맞춘다
         (곡 자체 중앙값 → 목표 중앙값 = 목소리 중앙값 − rel)
      ② 영상 길이에 맞춰 자름(짧으면 반복) · 앞 0.8초 페이드인 · 끝 2.5초 페이드아웃
      ③ 목소리 구간에서는 사이드체인으로 곡을 더 낮춤(말이 묻히지 않게)
      ④ 정점만 −1.5 dBTP 로 제한. 목소리 크기는 원본 그대로 둔다
      ⑤ 영상은 다시 인코딩하지 않는다(−c:v copy)
출력  미션수행_최종_bgm/미션수행_제N막_최신본_배경음악.mp4

두 가지 함정(실측으로 확인)
 · 모노 음성을 aformat 으로 스테레오로 바꾸면 −3 dB 가 빠진다(−16.4 → −19.4 dB).
   → pan 으로 같은 소리를 두 채널에 복사한다(−16.3 dB, 손실 없음).
 · 전체를 −16 LUFS 로 다시 맞추면 목소리가 같이 내려가 안 들린다.
   → 목소리는 그대로 두고 정점만 제한한다.
"""
import os, sys, subprocess, json, struct, math

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '미션수행_최종')
OUT = os.path.join(HERE, '미션수행_최종_bgm')
BGM = os.path.abspath(os.path.join(HERE, '..', 'promo', 'final', 'bgm'))
TMP = '/tmp/missionbgm'
os.makedirs(TMP, exist_ok=True)
os.makedirs(OUT, exist_ok=True)

SONG = {1: 'bgm1.mp3', 2: 'bgm3.mp3', 3: 'bgm2.mp3', 4: 'bgm4.mp3'}
REL = 10.0        # 곡을 목소리 아래로 두는 거리(dB)
DUCK = 4.0        # 목소리 구간에서 곡을 낮추는 비율
LIMIT_DB = -1.5   # 정점 상한(dBTP)
FADE_IN, FADE_OUT = 0.8, 2.5

ACTS = (1, 2, 3, 4)
SAMPLES = False
for i, a in enumerate(sys.argv):
    if a == '--rel':
        REL = float(sys.argv[i + 1])
    if a == '--duck':
        DUCK = float(sys.argv[i + 1])
    if a == '--acts':
        ACTS = tuple(int(x) for x in sys.argv[i + 1].split(','))
    if a == '--out':
        OUT = os.path.abspath(sys.argv[i + 1]); os.makedirs(OUT, exist_ok=True)
    if a == '--samples':          # 확인용 이름(파일 이름에 dB 값을 붙임)
        SAMPLES = True


def sh(args):
    subprocess.check_call(args)


def probe(path, entries):
    return subprocess.check_output(
        ['ffprobe', '-v', 'error', '-show_entries', entries, '-of', 'csv=p=0', path]
    ).decode().strip().splitlines()[0]


def dur(path):
    return float(probe(path, 'format=duration'))


def channels(path):
    return int(probe(path, 'stream=channels').split(',')[0])


def median_rms(path, win=0.25, floor=-60.0):
    """활성 구간(무음이 아닌 구간)의 프레임 RMS 중앙값(dB). 목소리 · 곡 크기 비교 기준."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', '44100',
                          '-f', 's16le', '-'], capture_output=True).stdout
    n = int(44100 * win)
    vals = []
    for i in range(0, len(raw) - n * 2 + 1, n * 2):
        c = struct.unpack('<%dh' % n, raw[i:i + n * 2])
        s = math.sqrt(sum(v * v for v in c) / n) / 32768
        if s > 0:
            db = 20 * math.log10(s)
            if db > floor:
                vals.append(db)
    if not vals:
        return -120.0
    vals.sort()
    return vals[len(vals) // 2]


def integrated(path):
    err = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af',
                          'loudnorm=print_format=json', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    js = err[err.rindex('{'):]
    js = js[:js.rindex('}') + 1]
    return json.loads(js)


for act in ACTS:
    src = os.path.join(SRC, f'미션수행_제{act}막_최신본.mp4')
    song = os.path.join(BGM, SONG[act])
    tag = f'_음악{REL:.0f}dB' if SAMPLES else ''
    dst = os.path.join(OUT, f'미션수행_제{act}막_최신본_배경음악{tag}.mp4')
    D = dur(src)
    ch = channels(src)
    mix = f'{TMP}/act{act}_mix.wav'
    norm = f'{TMP}/act{act}_norm.wav'

    voice_db = median_rms(src)
    song_db = median_rms(song)
    target_db = voice_db - REL
    gain_db = target_db - song_db        # 곡마다 다른 원래 크기를 목표에 맞춤

    voice = 'pan=stereo|c0=c0|c1=c0' if ch == 1 else 'aformat=channel_layouts=stereo'
    flt = (
        f"[1:a]aformat=sample_rates=44100:channel_layouts=stereo,"
        f"atrim=0:{D:.3f},asetpts=PTS-STARTPTS,"
        f"volume={gain_db:.2f}dB,"
        f"afade=t=in:st=0:d={FADE_IN},afade=t=out:st={max(D - FADE_OUT, 0):.3f}:d={FADE_OUT}[bg];"
        f"[0:a]aformat=sample_rates=44100,{voice},apad=whole_dur={D:.3f},asplit=2[voice][sc];"
        f"[bg][sc]sidechaincompress=threshold=0.05:ratio={DUCK}:attack=15:release=350[bgd];"
        f"[bgd][voice]amix=inputs=2:normalize=0:duration=first[pre]"
    )
    sh(['ffmpeg', '-v', 'error', '-y', '-i', src, '-stream_loop', '-1', '-i', song,
        '-filter_complex', flt, '-map', '[pre]', '-c:a', 'pcm_f32le', '-ar', '44100', '-ac', '2', mix])

    m = integrated(mix)
    peak_db = float(m['input_tp'])
    gain = min(0.0, LIMIT_DB - peak_db)          # 정점만 넘지 않게
    sh(['ffmpeg', '-v', 'error', '-y', '-i', mix, '-af',
        f"volume={gain:.2f}dB,alimiter=limit={10 ** (LIMIT_DB / 20):.4f}:level=false",
        '-c:a', 'pcm_f32le', norm])

    sh(['ffmpeg', '-v', 'error', '-y', '-i', src, '-i', norm,
        '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy',
        '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-ac', '2',
        '-movflags', '+faststart', '-t', f'{D:.3f}', dst])

    o = integrated(dst)
    print(f'제{act}막  {D:.2f}s  목소리 {voice_db:.1f}dB · 곡 {song_db:.1f}dB '
          f'→ 곡 보정 {gain_db:+.1f}dB (목표 {target_db:.1f}dB, 거리 {REL:.0f}dB)  '
          f'정점보정 {gain:+.2f}dB  결과 {float(o["input_i"]):.1f}LUFS/{float(o["input_tp"]):.1f}dBTP  '
          f'{os.path.getsize(dst) / 1048576:.1f}MB')
print('완료:', OUT)
