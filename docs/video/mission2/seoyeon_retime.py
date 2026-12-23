# -*- coding: utf-8 -*-
"""서연 목소리(Typecast ssfm-v30, 2026-12-23 사용자 올림) 로 제1~4막 시간표를 다시 만든다.

사용: python3 seoyeon_retime.py <압축 푼 폴더> [목소리 이름, 기본 seoyeon] [목소리 이름: seoyeon 기본 | yeonhwa]   (폴더 안에 1/ 2/ 3/ 4/ 막별 *_ssfm-v30.wav)
결과: tts_seoyeon/<막>/<id>.mp3 (wav 를 mp3 로)  +  tl_seoyeon/{tl1.js,tl1.json,tl2n.js,tl3n.js,tl3n.json,tl4.js,tl4.json}

방법: 옛 시간표의 줄 순서 · 앞 여유 · 줄 사이 틈 · 장면 끝 여유(꼬리)를 그대로 두고, 서연 음성이 있는 줄만 파일 · 길이(d)를 바꾼 뒤
      시작 시각(s)을 다시 이어 붙인다. 서연 음성이 없는 줄(영상에서 안 쓰는 옛 줄)은 그대로 둔다.
렌더: TLDIR=docs/video/mission2/tl_seoyeon SCALE=2 ./make_actN.sh  (TLDIR 가 없으면 옛 시간표 · 연화 목소리)
"""
import json, os, subprocess, sys, glob, pathlib
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parent.parent.parent
NAME = sys.argv[2] if len(sys.argv) > 2 else 'seoyeon'   # 목소리 이름: seoyeon(기본) · yeonhwa
SRC = pathlib.Path(sys.argv[1]); OUT = HERE / ('tl_' + NAME); VO = HERE / ('tts_' + NAME)
OUT.mkdir(exist_ok=True)

def dur(p):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(p)]).decode())

def load_js(p):
    s = open(p, encoding='utf-8').read(); a, b = s.index('{'), s.rindex('}') + 1
    return s[:a], json.loads(s[a:b]), s[b:]

def retime(tl, new):
    """tl: {장면: {lines:[{k,s,d,file}], D?}}, new: {id: (새 경로, 새 길이)} → 새 시간표(원본은 건드리지 않음)."""
    out = json.loads(json.dumps(tl)); n = 0
    for sc, v in out.items():
        old = tl[sc]['lines']; ln = v['lines']
        for i, l in enumerate(ln):
            i0 = os.path.basename(l['file'])[:-4]
            if i0 in new: l['file'], l['d'] = new[i0]; n += 1
        # 시작 시각 다시 잇기: 앞 여유 · 줄 사이 틈은 옛 값 그대로
        for i, l in enumerate(ln):
            if i == 0: l['s'] = old[0]['s']
            else:
                gap = old[i]['s'] - (old[i - 1]['s'] + old[i - 1]['d'])
                l['s'] = round(ln[i - 1]['s'] + ln[i - 1]['d'] + gap, 3)
            l['d'] = round(l['d'], 3)
        if 'D' in v:
            tail = tl[sc]['D'] - (old[-1]['s'] + old[-1]['d'])
            v['D'] = round(ln[-1]['s'] + ln[-1]['d'] + tail, 3)
    return out, n

new_all = {}
for act in (1, 2, 3, 4):
    (VO / str(act)).mkdir(parents=True, exist_ok=True); new = {}
    for w in sorted(glob.glob(str(SRC / str(act) / '*_ssfm-v30.wav'))):
        i0 = os.path.basename(w).replace('_ssfm-v30.wav', ''); m = VO / str(act) / (i0 + '.mp3')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-c:a', 'libmp3lame', '-b:a', '192k', str(m)], check=True)
        new[i0] = (str(m.relative_to(ROOT)), dur(m))
    new_all[act] = new

for act, js, jsn in ((1, 'tl1.js', 'tl1.json'), (3, 'tl3n.js', 'tl3n.json'), (4, 'tl4.js', 'tl4.json'), (2, 'tl2n.js', None)):
    pre, tl, suf = load_js(HERE / js)
    out, n = retime(tl, new_all[act])
    open(OUT / js, 'w', encoding='utf-8').write(pre + json.dumps(out, ensure_ascii=False, indent=1) + suf)
    if jsn: json.dump(out, open(OUT / jsn, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    tot = sum(v.get('D', 0) for v in out.values())
    print(f'제{act}막 줄 {n}/{len(new_all[act])} 바꿈' + (f', 장면 길이 합 옛 {sum(v["D"] for v in tl.values()):.2f} 새 {tot:.2f}' if act != 2 else ''))
