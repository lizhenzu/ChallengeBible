# -*- coding: utf-8 -*-
"""[이력용 · 재실행 불가 — 2026-12-12 입력 영상 폴더 out_v2 · out_v3 를 삭제함. 지금은 build_hi.sh + mk_act.py 를 쓴다]
본편 이어붙이기 + 막별 배경음악 섞기.
사용: python3 mix_bgm.py <bgm 폴더(bgm1~4.mp3)> <출력 mp4> [--low]
 - 순서는 SEQ(새 순서표). 새 장면은 out_v3, 나머지는 out_v2(둘 다 삭제됨).
 - 막 경계: 02b 표지(1막 시작은 00), 11(2막), 15b(3막), 28b(4막). 곡은 막 길이에 맞춰 자르거나 반복.
 - 목소리 아래로 낮춤(사이드체인 덕킹), 25번 직전 +3dB 정점, 정점 직후 약 1초 줄임, 35번에서 페이드아웃. 마지막에 -16 LUFS.
 --low: 960x540 낮은 화질(확인용)."""
import sys, os, glob, subprocess, json
BGM, OUT = sys.argv[1], sys.argv[2]; LOW = '--low' in sys.argv
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
TMP = '/tmp/mixbgm'; os.makedirs(TMP, exist_ok=True)
SEQ = [('00',0),('01',0),('02',0),('02b',1),('03',1),('05',0),('06',0),('07',0),('08',0),('09',0),('11',1),('12',1),('13',1),('14',1),('15',1),('15b',1),('16',0),('17',0),('18',1),('20',1),('23',0),('24',0),('25',0),('26',0),('27',1),('28b',1),('29',1),('31',1),('33',1),('35',0)]
ACT_START = {'00': 1, '11': 2, '15b': 3, '28b': 4}
XF = 1.5; BASE_DB = -20
def sh(*a): subprocess.check_call(a)
def dur(p): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p]).decode())
files = [glob.glob(f'out_v3/{k}_*.mp4')[0] for k, v in SEQ]   # 최종 조각 30개는 모두 out_v3 에 있다(out_v2 는 원본 보관)
# 1) 이어붙이기
parts = []
for i, (f, (k, v)) in enumerate(zip(files, SEQ)):
    if LOW:
        o = f'{TMP}/{i:02d}.mp4'
        sh('ffmpeg','-v','error','-y','-i',f,'-vf','scale=960:540,fps=30','-c:v','libx264','-preset','veryfast','-crf','27','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-ar','44100','-ac','2',o)
    else:
        o = f'{TMP}/{i:02d}.mp4'
        sh('ffmpeg','-v','error','-y','-i',f,'-vf','fps=30','-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','44100','-ac','2',o)
    parts.append(o)
open(f'{TMP}/list.txt','w').write('\n'.join(f"file '{p}'" for p in parts))
sh('ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',f'{TMP}/list.txt','-c','copy',f'{TMP}/full.mp4')
# 2) 막 시작 시각
t = 0; start = {}; ds = []
for (k, v), p in zip(SEQ, parts): start[k] = t; d = dur(p); ds.append(d); t += d
total = t
acts = {1: (0, start['11'])}; acts[2] = (start['11'], start['15b']); acts[3] = (start['15b'], start['28b']); acts[4] = (start['28b'], total)
print('막 길이', {a: round(e - s, 1) for a, (s, e) in acts.items()}, '총', round(total, 1))
# 3) 막별 곡 만들기(길이 맞춤 + 앞뒤 겹침)
inp = []; flt = []; labs = []
for a, (s, e) in acts.items():
    cand = glob.glob(f'{BGM}/bgm{a}.*')
    if not cand: sys.exit(f'bgm{a} 파일이 없습니다')
    L = (e - s) + (XF if a < 4 else 0) + (XF if a > 1 else 0)
    fin = XF if a > 1 else 0.05; fo = XF if a < 4 else 4.0
    inp += ['-stream_loop', '-1', '-i', cand[0]]
    d0 = max(s - (XF if a > 1 else 0), 0)
    flt.append(f'[{a-1}:a]aformat=sample_rates=44100:channel_layouts=stereo,atrim=0:{L:.3f},asetpts=PTS-STARTPTS,afade=t=in:d={fin},afade=t=out:st={L-fo:.3f}:d={fo},adelay={int(d0*1000)}|{int(d0*1000)}[m{a}]')
    labs.append(f'[m{a}]')
t25 = start['25']
climax = f"if(between(t,{t25-6:.2f},{t25+4:.2f}),1.41,if(between(t,{t25+4:.2f},{t25+5:.2f}),0.15,1))"
flt.append(''.join(labs) + f'amix=inputs=4:normalize=0:duration=longest,volume={10**(BASE_DB/20):.4f},volume=\'{climax}\':eval=frame[bgm]')
flt.append('[4:a]asplit=2[v1][v2]')
flt.append('[bgm][v1]sidechaincompress=threshold=0.03:ratio=6:attack=30:release=500[duck]')
flt.append('[duck][v2]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-16:TP=-1.5:LRA=11[aout]')
sh('ffmpeg','-v','error','-y',*inp,'-i',f'{TMP}/full.mp4','-filter_complex',';'.join(flt),'-map','4:v','-map','[aout]','-c:v','copy','-c:a','aac','-b:a','192k','-t',f'{total:.3f}',OUT)
print('완료', OUT, round(dur(OUT), 1))
