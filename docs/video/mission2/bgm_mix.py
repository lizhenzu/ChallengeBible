# -*- coding: utf-8 -*-
"""미션 수행법 제1~4막 최신본에 배경 음악을 깐 사본을 만든다(원본은 건드리지 않는다).
사용: python3 bgm_mix.py
 - 입력: 미션수행_최종/미션수행_제N막_최신본.mp4 (1920x1080 · 음성 -16 LUFS · 44.1k 모노)
 - 곡:   ../promo/final/bgm/bgm1~4.mp3 (저장소에 이미 있는 Suno 곡)
         제1막 Soft Beginnings · 제2막 First Light · 제3막 Bright Morning · 제4막 Warm Resolve
 - 처리: 곡을 영상 길이에 맞춰 자름(짧으면 반복) → 앞 0.8초 페이드인 · 끝 2.5초 페이드아웃
         → 목소리보다 -18 dB 아래로 → 사이드체인 덕킹(목소리 구간에서 곡을 더 낮춤)
         → 정점만 -1.5 dBTP 로 제한(목소리 크기는 원본 그대로)
         → 영상은 다시 인코딩하지 않는다(-c:v copy)
 - 출력: 미션수행_최종_bgm/미션수행_제N막_최신본_배경음악.mp4
주의: 모노 음성을 aformat 으로 스테레오로 바꾸면 -3 dB 가 빠진다(실측 -16.4 → -19.4 dB).
      그래서 pan 으로 같은 소리를 두 채널에 그대로 복사한다(실측 -16.3 dB, 손실 없음).
"""
import os, subprocess, json

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '미션수행_최종')
OUT = os.path.join(HERE, '미션수행_최종_bgm')
BGM = os.path.abspath(os.path.join(HERE, '..', 'promo', 'final', 'bgm'))
TMP = '/tmp/missionbgm'
os.makedirs(TMP, exist_ok=True)
os.makedirs(OUT, exist_ok=True)

SONG = {1: 'bgm1.mp3', 2: 'bgm3.mp3', 3: 'bgm2.mp3', 4: 'bgm4.mp3'}
MUSIC_DB = -18.0      # 곡을 목소리 아래로 내리는 값(저장소 규칙 -18 dB 안팎)
LIMIT = -1.5          # dBTP


def sh(args):
    subprocess.check_call(args)


def probe(path, entries):
    out = subprocess.check_output(
        ['ffprobe', '-v', 'error', '-show_entries', entries, '-of', 'csv=p=0', path]).decode().strip()
    return out.splitlines()[0]


def dur(path):
    return float(probe(path, 'format=duration'))


def channels(path):
    return int(probe(path, 'stream=channels').split(',')[0] if ',' in probe(path, 'stream=channels') else probe(path, 'stream=channels'))


def integrated(path):
    err = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af',
                          'loudnorm=print_format=json', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    js = err[err.rindex('{'):]
    js = js[:js.rindex('}') + 1]
    return json.loads(js)


for act in (1, 2, 3, 4):
    src = os.path.join(SRC, f'미션수행_제{act}막_최신본.mp4')
    song = os.path.join(BGM, SONG[act])
    dst = os.path.join(OUT, f'미션수행_제{act}막_최신본_배경음악.mp4')
    D = dur(src)
    ch = channels(src)
    mix = f'{TMP}/act{act}_mix.wav'
    norm = f'{TMP}/act{act}_norm.wav'

    # 모노 → 스테레오: 같은 소리를 두 채널에 복사(손실 없음)
    voice = 'pan=stereo|c0=c0|c1=c0' if ch == 1 else 'aformat=channel_layouts=stereo'
    flt = (
        f"[1:a]aformat=sample_rates=44100:channel_layouts=stereo,"
        f"atrim=0:{D:.3f},asetpts=PTS-STARTPTS,"
        f"volume={10 ** (MUSIC_DB / 20):.4f},"
        f"afade=t=in:st=0:d=0.8,afade=t=out:st={max(D - 2.5, 0):.3f}:d=2.5[bg];"
        f"[0:a]aformat=sample_rates=44100,{voice},apad=whole_dur={D:.3f},asplit=2[voice][sc];"
        f"[bg][sc]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=400[bgd];"
        f"[bgd][voice]amix=inputs=2:normalize=0:duration=first[pre]"
    )
    sh(['ffmpeg', '-v', 'error', '-y', '-i', src, '-stream_loop', '-1', '-i', song,
        '-filter_complex', flt, '-map', '[pre]', '-c:a', 'pcm_f32le', '-ar', '44100', '-ac', '2', mix])

    # 목소리 크기는 원본 그대로 둔다. 전체 음량을 -16 LUFS 로 다시 맞추면 목소리가 3 dB 작아진다.
    # 정점(-1.5 dBTP)만 넘지 않게 필요한 만큼만 줄인다.
    m = integrated(mix)
    peak_db = float(m['input_tp'])
    gain = min(0.0, LIMIT - peak_db)
    sh(['ffmpeg', '-v', 'error', '-y', '-i', mix, '-af',
        f"volume={gain:.2f}dB,alimiter=limit={10 ** (LIMIT / 20):.4f}:level=false", '-c:a', 'pcm_f32le', norm])

    sh(['ffmpeg', '-v', 'error', '-y', '-i', src, '-i', norm,
        '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy',
        '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-ac', '2',
        '-movflags', '+faststart', '-t', f'{D:.3f}', dst])

    o = integrated(dst)
    print(f'제{act}막  {D:.2f}s  음성 {ch}ch  곡 {SONG[act]}  게인 {gain:+.2f}dB  '
          f'결과 {float(o["input_i"]):.1f} LUFS / {float(o["input_tp"]):.1f} dBTP  '
          f'{os.path.getsize(dst) / 1048576:.1f}MB')
print('완료:', OUT)
