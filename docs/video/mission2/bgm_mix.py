# -*- coding: utf-8 -*-
"""미션 수행법 제1~4막 최신본에 배경 음악을 깐 사본을 만든다(원본은 건드리지 않는다).

사용: python3 bgm_mix.py [--rel 10] [--duck 12] [--acts 1,2] [--out 폴더] [--samples]

  --rel  : 나레이터가 없을 때 곡을 목소리보다 몇 dB 아래로 둘지(기본 10).
  --duck : 나레이터가 이야기할 때 곡을 얼마나 더 내릴지(기본 12 dB, 폭은 항상 일정).

입력  미션수행_최종/미션수행_제N막_최신본.mp4   (1920x1080 · 30fps · 음성 44.1k 모노)
곡    ../promo/final/bgm/bgm1~4.mp3  (제1막 Soft Beginnings · 제2막 First Light
                                    · 제3막 Bright Morning · 제4막 Warm Resolve)

곡 크기    곡마다 원래 크기가 달라서, 목소리 크기를 기준으로 곡 음량을 맞춘다
           (곡 중앙값 → 목표 = 목소리 중앙값 − rel).
나레이터 감지  목소리 파형을 50ms 조각으로 재어 임계값(-45 dB, 바닥 소음 기준으로 자동 조정)을
           넘으면 '이야기 중'으로 본다. 말이 끝난 뒤 0.15초는 더 유지하고,
           내려가는 데 0.08초 · 돌아오는 데 0.2초를 써서 부드럽게 움직인다.
덕킹       이야기 중에는 곡을 정확히 --duck dB 내린다(13~23 dB 로 들쭉날쭉하던 압축기 방식을
           버리고, 미리 만든 음량 곡선을 amultiply 로 곱한다 → 폭이 막마다 똑같다).
마무리     앞 0.8초 페이드인 · 끝 2.5초 페이드아웃 · 정점만 −1.5 dBTP 로 제한.
           목소리 크기는 원본 그대로 둔다(전체를 −16 LUFS 로 다시 맞추면 목소리가 작아진다).
영상       다시 인코딩하지 않는다(−c:v copy).

출력  미션수행_최종_bgm/미션수행_제N막_최신본_배경음악.mp4

함정 메모
 · 모노 음성을 aformat 으로 스테레오로 바꾸면 −3 dB 가 빠진다(−16.4 → −19.4 dB).
   → pan 으로 같은 소리를 두 채널에 복사한다(−16.3 dB, 손실 없음).
"""
import os, sys, subprocess, json, math
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '미션수행_최종')
OUT = os.path.join(HERE, '미션수행_최종_bgm')
BGM = os.path.join(HERE, 'bgm')   # 2026-12-13: 사용자가 새로 만든 곡(제1~4막.mp3). 옛 곡(promo/final/bgm)은 쓰지 않는다
TMP = '/tmp/missionbgm'
os.makedirs(TMP, exist_ok=True)
os.makedirs(OUT, exist_ok=True)

SONG = {n: f'제{n}막.mp3' for n in (1, 2, 3, 4)}
SR = 44100
REL = 10.0         # 나레이터가 없을 때 곡을 목소리 아래로 두는 거리(dB)
DUCK_DB = 12.0     # 나레이터가 이야기할 때 더 내리는 폭(dB) — 항상 일정
LIMIT_DB = -1.5    # 정점 상한(dBTP)
FADE_IN, FADE_OUT = 0.8, 2.5
FRAME = 0.05       # 목소리 감지 조각 길이(초)
HOLD = 0.15        # 말이 끝난 뒤 계속 내려 두는 시간(초)
ATK, REL_T = 0.08, 0.20   # 내려가는 시간 / 돌아오는 시간(초)
                          # 돌아오는 시간이 길면 짧은 틈에서 곡이 다 되돌아오지 못한다
                          # (0.5초로 두었을 때 2초 틈에서도 −2 dB 가 남았다 → 0.2초로 줄임)

ACTS = (1, 2, 3, 4)
SAMPLES = False
# 2026-12-15 인트로 대응(음악 감독 추천, 홍보 bgm_mix_act.sh 의 DELAY 방식): 음악 시작을 늦추고 곡 앞부분을 건너뛴다.
#   --delay 초 (영상 기준 음악 시작) · --skip 초 (곡 앞부분 건너뛰기) · --fadein 초 · --fcurve 곡선(tri · hsin …)
#   --src 파일 · --dst 파일 (한 막만, 시험본용) · --vref 파일 (목소리 크기 기준으로 잴 영상, 기본은 src) · --fadeout 초
DELAY, SKIP, FCURVE = 0.0, 0.0, 'tri'
SRC_ONE = DST_ONE = VREF = None
for i, a in enumerate(sys.argv):
    if a == '--rel':
        REL = float(sys.argv[i + 1])
    if a == '--duck':
        DUCK_DB = float(sys.argv[i + 1])
    if a == '--acts':
        ACTS = tuple(int(x) for x in sys.argv[i + 1].split(','))
    if a == '--out':
        OUT = os.path.abspath(sys.argv[i + 1]); os.makedirs(OUT, exist_ok=True)
    if a == '--samples':
        SAMPLES = True
    if a == '--delay': DELAY = float(sys.argv[i + 1])
    if a == '--skip': SKIP = float(sys.argv[i + 1])
    if a == '--fadein': FADE_IN = float(sys.argv[i + 1])
    if a == '--fadeout': FADE_OUT = float(sys.argv[i + 1])
    if a == '--fcurve': FCURVE = sys.argv[i + 1]
    if a == '--src': SRC_ONE = os.path.abspath(sys.argv[i + 1])
    if a == '--dst': DST_ONE = os.path.abspath(sys.argv[i + 1])
    if a == '--vref': VREF = os.path.abspath(sys.argv[i + 1])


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


def pcm_mono(path):
    """44.1kHz 모노 float32 배열로 읽는다(모든 계산은 −1.0 ~ 1.0 기준)."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR),
                          '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def pcm_mono_i16(path):
    """크기 기준값 측정용. 16비트로 읽는다(승인된 음량 기준과 같은 자로 재기 위해)."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR),
                          '-f', 's16le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768.0


def median_rms(path, floor_db=-60.0):
    """활성 구간의 프레임 RMS 중앙값(dB). 목소리 · 곡 크기 비교 기준.

    주의: 16비트로 읽어야 ffmpeg astats 로 잰 값과 같은 자가 된다.
          float32 로 읽으면 −3 dB 어긋나 곡이 3 dB 작아진다(실측 −19.7 → −16.7).
    """
    full = os.path.join(BGM, path) if not os.path.isabs(path) else path
    x = pcm_mono_i16(full)
    n = int(SR * 0.25)
    if len(x) < n:
        return -120.0
    frames = x[:len(x) // n * n].reshape(-1, n)
    db = 20 * np.log10(np.sqrt((frames ** 2).mean(axis=1)) + 1e-12)
    keep = db[db > floor_db]
    if keep.size == 0:
        return -120.0
    return float(np.median(keep))


def voice_gain_curve(src, D):
    """목소리를 재어 곡에 곱할 음량 곡선(0~1)을 만든다. 이야기 중이면 duck 값, 아니면 1."""
    x = pcm_mono(src)
    n = int(SR * FRAME)
    nf = len(x) // n
    frames = x[:nf * n].reshape(nf, n).astype(np.float64)
    db = 20 * np.log10(np.sqrt((frames ** 2).mean(axis=1)) + 1e-12)

    floor = float(np.percentile(db, 10))          # 바닥 소음
    thresh = max(-45.0, floor + 10.0)             # 이보다 크면 이야기 중
    active = db > thresh

    # 말이 끝난 뒤 HOLD 초는 계속 내려 둔다
    hold_frames = max(1, int(round(HOLD / FRAME)))
    if active.any():
        idx = np.flatnonzero(active)
        for i in idx:
            active[i:i + hold_frames] = True

    duck_amp = 10 ** (-DUCK_DB / 20.0)
    target = np.where(active, duck_amp, 1.0).astype(np.float64)

    # 샘플 단위로 늘리고, 내려갈 때/올라올 때 시간을 다르게 해 부드럽게 만든다
    total = int(round(D * SR))
    per = np.repeat(target, n)[:total]
    if per.size < total:
        per = np.pad(per, (0, total - per.size), constant_values=1.0)

    a_down = math.exp(-1.0 / (ATK * SR))      # 내려갈 때
    a_up = math.exp(-1.0 / (REL_T * SR))      # 올라올 때
    out = np.empty_like(per)
    cur = 1.0
    for i in range(total):
        t = per[i]
        cur = t + (cur - t) * (a_down if t < cur else a_up)
        out[i] = cur
    return out.astype(np.float32), thresh, floor


def write_ctrl_wav(gain, path):
    """음량 곡선을 스테레오 float32 WAV 로 저장한다(amultiply 입력용)."""
    st = np.repeat(gain, 2)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2',
                    '-i', '-', '-c:a', 'pcm_f32le', path], input=st.tobytes(), check=True)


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
    if SRC_ONE: src = SRC_ONE
    if DST_ONE: dst = DST_ONE
    D = dur(src)
    ch = channels(src)
    mix = f'{TMP}/act{act}_mix.wav'
    norm = f'{TMP}/act{act}_norm.wav'
    ctrl = f'{TMP}/act{act}_ctrl.wav'

    voice_db = median_rms(VREF or src)
    song_db = median_rms(song)
    target_db = voice_db - REL
    gain_db = target_db - song_db

    gain, thresh, floor = voice_gain_curve(src, D)
    write_ctrl_wav(gain, ctrl)
    ducked_ratio = float(gain[int(len(gain) * 0.5)])  # 참고용

    voice = 'pan=stereo|c0=c0|c1=c0' if ch == 1 else 'aformat=channel_layouts=stereo'
    flt = (
        f"[1:a]aformat=sample_rates={SR}:channel_layouts=stereo,"
        f"atrim={SKIP:.3f}:{SKIP + D - DELAY:.3f},asetpts=PTS-STARTPTS,"
        f"volume={gain_db:.2f}dB,"
        f"afade=t=in:st=0:d={FADE_IN}:curve={FCURVE}"
        + (f",afade=t=out:st={max(D - DELAY - FADE_OUT, 0):.3f}:d={FADE_OUT}" if FADE_OUT > 0 else "")
        + "[bg];"
        f"[2:a]aformat=sample_rates={SR}:channel_layouts=stereo,atrim={DELAY:.3f}:{D:.3f},asetpts=PTS-STARTPTS[ctrl];"
        # 덕킹을 먼저 곱한 뒤 늦춘다(adelay 를 amultiply 앞에 두면 결과가 곡 길이에서 끊긴다)
        f"[bg][ctrl]amultiply,adelay={int(round(DELAY * 1000))}:all=1,apad=whole_dur={D:.3f}[ducked];"
        f"[0:a]aformat=sample_rates={SR},{voice},apad=whole_dur={D:.3f}[v];"
        f"[v][ducked]amix=inputs=2:normalize=0:duration=first,atrim=0:{D:.3f}[pre]"
    )
    sh(['ffmpeg', '-v', 'error', '-y', '-i', src, '-stream_loop', '-1', '-i', song, '-i', ctrl,
        '-filter_complex', flt, '-map', '[pre]', '-c:a', 'pcm_f32le', '-ar', str(SR), '-ac', '2', mix])

    m = integrated(mix)
    peak_db = float(m['input_tp'])
    gain2 = min(0.0, LIMIT_DB - peak_db)
    sh(['ffmpeg', '-v', 'error', '-y', '-i', mix, '-af',
        f"volume={gain2:.2f}dB,alimiter=limit={10 ** (LIMIT_DB / 20):.4f}:level=false",
        '-c:a', 'pcm_f32le', norm])

    sh(['ffmpeg', '-v', 'error', '-y', '-i', src, '-i', norm,
        '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy',
        '-c:a', 'aac', '-b:a', '192k', '-ar', str(SR), '-ac', '2',
        '-movflags', '+faststart', '-t', f'{D:.3f}', dst])

    o = integrated(dst)
    print(f'제{act}막  {D:.2f}s  목소리 {voice_db:.1f}dB · 곡 {song_db:.1f}dB '
          f'→ 곡 보정 {gain_db:+.1f}dB  감지 임계값 {thresh:.0f}dB(바닥 {floor:.0f}dB)  '
          f'덕킹 -{DUCK_DB:.0f}dB  정점보정 {gain2:+.2f}dB  '
          f'{float(o["input_i"]):.1f}LUFS/{float(o["input_tp"]):.1f}dBTP  '
          f'{os.path.getsize(dst) / 1048576:.1f}MB')
print('완료:', OUT)
