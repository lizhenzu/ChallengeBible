# -*- coding: utf-8 -*-
"""막별 합체본: 장면 mp4 이어 붙이기 + 이음 무음에 낮은 울림(1~3막) + 오른쪽 위 「번호 분:초」.
사용: python3 mk_act.py <막번호 1-4> <장면 폴더> <출력 제N막_합체본.mp4>
출력 이름에 「합체본」이 있으면 번호 있는 확인용 + 「최종」(번호 없음)을 함께 만든다. 장면 mp4 는 build_hi.sh 로 먼저 만든다."""
import sys, os, json, subprocess, wave, tempfile
import numpy as np
act, D, OUT = int(sys.argv[1]), sys.argv[2], sys.argv[3]
HERE = '/home/user/ChallengeBible/docs/video/promo/final'
tim = json.JSONDecoder().raw_decode(open(os.environ.get('TIMF', HERE + '/timing.js'), encoding='utf-8').read().split('=', 1)[1].strip())[0]   # timing.js 끝에 붙은 window.TIM.<이름> = ... 줄은 무시
ORDER = {
 1: [('c00_intro', '00'), ('c01_greet', '01'), ('c02q', '02'), ('c03q', '03'), ('c04q', '04'), ('c05m', '05a'), ('c05q', '05b'), ('c05e', '06'), ('c06b', '06b'), ('c06w', '07a'), ('c07w', '07b'), ('c08w', '07c'), ('c0910a', '09')],
 2: [('opA', '11'), ('c12n_mg', '12'), ('c13n_mt', '13'), ('c14n_mt', '14'), ('c15n_mt', '15'), ('c15f_tf', '15f')],
 3: [('c1617', '16'), ('c18k_1', '18-1'), ('c18k_2', '18-2'), ('c18k_3', '18-3'), ('c18k_4', '18-4'), ('c18k_5', '18-5'), ('c18k_6', '18-6'), ('c19k_4', '19-4'), ('c20_curve', '20'), ('c21x_c', '21'), ('c22_final', '22')],
 4: [('c29_all', '29'), ('c30s_a', '30'), ('c3132', '31'), ('c36_b', '36')],
}[act]
dur = lambda f: float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], text=True))
T = tempfile.mkdtemp(prefix='act')
lst = open(T + '/l.txt', 'w'); starts = []; t = 0.0
for n, lab in ORDER:
    D = os.path.abspath(D); f = f'{D}/{n}.mp4'; assert os.path.exists(f), f
    vd = float(subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', f], text=True).strip())
    lst.write(f"file '{f}'\nduration {vd:.6f}\n"); starts.append(t); t += vd   # 컨테이너 길이(소리 패딩)로 붙이면 이음마다 화면이 밀림
lst.close(); total = t
# 8단계(2026-12-12): 장면 mp4 의 소리를 그대로 이어 붙이면(-c copy) 장면마다 AAC 빈 구간(약 42ms)이 쌓여 막 끝에서 소리가 0.5초 가까이 늦어진다.
# → 영상만 이어 붙이고, 장면별 소리를 풀어 「영상 길이」에 정확히 맞춘 뒤 이어서 한 번만 압축한다(실험: 0.5 · 3.5 · 6.5초 정확).
def _vdur(f): return float(subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', f], text=True).strip())
subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', T + '/l.txt', '-c', 'copy', '-an', T + '/v_only.mp4'])
_SR = 44100; _parts = []
for n, lab in ORDER:
    f = f'{os.path.abspath(D)}/{n}.mp4'; need = int(round(_vdur(f) * _SR))
    pcm = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-vn', '-ar', str(_SR), '-ac', '2', '-f', 's16le', '-'], capture_output=True, check=True).stdout, '<i2').reshape(-1, 2)
    pcm = pcm[:need] if len(pcm) >= need else np.vstack([pcm, np.zeros((need - len(pcm), 2), '<i2')])
    _parts.append(pcm)
open(T + '/a_all.pcm', 'wb').write(np.vstack(_parts).astype('<i2').tobytes())
subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(_SR), '-ac', '2', '-i', T + '/a_all.pcm', '-c:a', 'aac', '-b:a', '192k', T + '/a_all.m4a'])
subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', T + '/v_only.mp4', '-i', T + '/a_all.m4a', '-c', 'copy', '-map', '0:v', '-map', '1:a', T + '/raw.mp4'])
# 이음 무음 찾기(1~3막): 무음 >= 1.5초 가 이음 경계 앞뒤 0.5초 안에 걸리면 낮은 울림
sw = []
if act != 4:
    out = subprocess.run(['ffmpeg', '-v', 'info', '-nostats', '-i', T + '/raw.mp4', '-af', 'silencedetect=n=-45dB:d=1.5', '-f', 'null', '-'], capture_output=True, text=True).stderr
    import re
    sil = [(float(a), float(b)) for a, b in re.findall(r'silence_start: ([0-9.]+)[\s\S]*?silence_end: ([0-9.]+)', out)]
    for b in starts[1:]:
        if act == 1 and b == starts[1]: continue   # 9단계 12-14: 첫 화면(c00_h) 끝은 조용히 빛 점으로 이음 — 울림을 넣지 않음
        for a0, a1 in sil:
            if a0 > 0.1 and a0 - .5 <= b <= a1 + 1.0: sw.append(b); break
print('swell at', [round(x, 1) for x in sw])
if sw:
    SR = 44100; n = int(3.0 * SR); tt = np.arange(n) / SR; e = np.sin(np.pi * tt / 3.0) ** 2
    # 10단계(2026-12-16 외부 의견): 이어폰에서 「웅~」이 크게 들린다 → 기본 35% 로 줄임. 예전 크기는 환경변수 SWELL_GAIN=1
    s = ((.10 * np.sin(2 * np.pi * 55 * tt) + .05 * np.sin(2 * np.pi * 82.5 * tt) + .03 * np.sin(2 * np.pi * 110 * tt)) * e) * float(os.environ.get('SWELL_GAIN', '0.35'))
    L = int((total + 4) * SR); buf = np.zeros(L, np.float32)
    for b in sw:
        i = max(0, int((b - 1.5) * SR)); buf[i:i + n] += s[:max(0, min(n, L - i))]
    pcm = (np.clip(buf, -1, 1) * 32767).astype('<i2')
    w = wave.open(T + '/sw.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes()); w.close()
# 번호 오버레이
segs = []
for i, (n, lab) in enumerate(ORDER):
    a = starts[i]; b = starts[i + 1] if i + 1 < len(ORDER) else total + 1
    if act == 3 and n == 'c1617':
        sp = a + tim['c1617']['lines'][3]['s'] - .34   # w17_01 시작 직전: 16 → 17
        segs += [('16', a, sp), ('17', sp, b)]
    elif act == 4 and n == 'c3132':
        sp = a + tim['c3132']['lines'][1]['s'] + 3.4   # 31 → 32
        segs += [('31', a, sp), ('32', sp, b)]
    else: segs.append((lab, a, b))
fl = ','.join(f"drawtext=text='{lab}  %{{pts\\:gmtime\\:0\\:%M}}\\:%{{pts\\:gmtime\\:0\\:%S}}':x=w-tw-20:y=16:fontsize=28:fontcolor=white:box=1:boxcolor=black@0.5:boxborderw=6:enable='between(t,{a:.3f},{b:.3f})'" for lab, a, b in segs)
FINAL = OUT.replace('합체본', '최종')
cmd = ['ffmpeg', '-v', 'error', '-y', '-i', T + '/raw.mp4']
if sw: cmd += ['-i', T + '/sw.wav', '-filter_complex', '[0:a][1:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.89:level=disabled[a]', '-map', '0:v', '-map', '[a]']
else: cmd += ['-af', 'alimiter=limit=0.89:level=disabled', '-map', '0:v', '-map', '0:a']
cmd += ['-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', FINAL]
subprocess.check_call(cmd)
if os.environ.get('NO_NUM'):
    print('total', round(total, 2), 'final', dur(FINAL)); sys.exit(0)
subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', FINAL, '-vf', fl, '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'copy', OUT])
print('total', round(total, 2), 'final', dur(FINAL), 'out', dur(OUT))
