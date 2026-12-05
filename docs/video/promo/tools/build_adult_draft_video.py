import os, sys, csv, wave, subprocess, json
from PIL import Image

W = '/tmp/claude-0/s/640784173880/scratchpad/vid'
TTS = '/tmp/claude-0/s/640784173880/scratchpad/tts_adult/out_adult'
S = '/home/user/ChallengeBible/docs/video/promo/storyboard'
C = S + '/confirmed'; R = S + '/real'; CUTS = '/home/user/ChallengeBible/docs/video/promo/full/cuts'
I = W + '/img'
TEXT = {r['file'][:-4]: r['text'] for r in csv.DictReader(open('/home/user/ChallengeBible/docs/video/promo/tts/promo_lines_adult_v1.csv', encoding='utf-8-sig'))}
FPS = 30; OW, OH = 1280, 720
LEAD, TAIL, GAP = 0.35, 0.6, 0.35

# (이미지, [음성 ID], 옵션)
SEG = [
 (C + '/INTRO_확정_v2.png', [], dict(dur=4.0)),
 (I + '/greet1.png', ['g01'], dict(fin=1, fout=0, tail=0.35)),
 (I + '/greet2.png', ['g02'], dict(fin=0, fout=0, lead=0, tail=0.35)),
 (I + '/greet3.png', ['g03'], dict(fin=0, fout=0, lead=0, tail=0.35)),
 (I + '/greet4.png', ['g04'], dict(fin=0, fout=0, lead=0, tail=0.35)),
 (I + '/greet5.png', ['g05'], dict(fin=0, fout=0, lead=0, tail=0.35)),
 (I + '/greet6.png', ['g06'], dict(fin=0, fout=1, lead=0, tail=0.8)),
 (I + '/hook.png', ['h01', 'h02'], dict(gap_after={'h01': 1.8})),
 (C + '/P1_확정_v2.png', ['m00_1', 'm00_2'], {}),
 (I + '/fore.png', ['a01', 'a02'], {}),
 (I + '/emp.png', ['c01', 'c02', 'c03'], {}),
 (C + '/P2_확정_v1.png', ['m01_1', 'm01_2'], {}),
 (C + '/P3_확정_v2.png', ['m02_1', 'm02_2'], {}),
 (C + '/P4_확정_v2.png', ['m03_1', 'm03_2'], {}),
 (C + '/T_전환_확정_v1.png', ['m04_1'], {}),
 (C + '/S3_슬로건_확정_v1.png', ['m05_1', 'm05_2'], {}),
 (C + '/S4_확정_v1.png', ['m06_1', 'm06_2', 'm06_3'], {}),
 (R + '/S5_성경미션.png', ['m07_1', 'm07_2', 'm07_3'], {}),
 (R + '/S6_성경통독.png', ['m08_1', 'm08_2'], {}),
 (R + '/S7_성경필사.png', ['m09_1', 'm09_2', 'm09_3'], {}),
 (R + '/S8_365축복기도.png', ['m10_1', 'm10_2'], {}),
 (C + '/B0_호기심_확정_v1.png', ['b01', 'b02'], {}),
 (R + '/B_통독참여자_응원하기.png', ['k01', 'k02', 'k03', 'k04', 'k05'], {}),
 (R + '/C_가족팀_팀보기방.png', ['s01', 's02'], {}),
 (R + '/D_친구팀.png', ['s03', 's04'], {}),
 (R + '/E_쪽지_1대1대화.png', ['s05', 's06'], {}),
 (C + '/S13_확정_v1.png', ['x01', 'x02', 'x03'], {}),
 (R + '/X_응원보내기.png', ['y01', 'y02'], {}),
 (I + '/pause.png', ['z01'], dict(gap_after={'z01': 2.0})),
 (R + '/F_응원도착_1대1대화.png', ['f01', 'f02', 'f03'], {}),
 (I + '/wake.png', ['w01'], {}),
 (C + '/G_받은응원_확정_v1.png', ['r01', 'r02'], {}),
 (C + '/S11_확정_v1.png', ['p01', 'p02'], {}),
 (C + '/S12_확정_v1.png', ['q01', 'q02'], {}),
 (C + '/S9_확정_v2.png', ['m11_1', 'm11_2', 'm11_3'], {}),
 (C + '/S10_확정_v1.png', ['m12_1', 'm12_2', 'm12_3', 'm12_4', 'm12_5'], {}),
 (CUTS + '/19_S12_0.jpg', ['m13_1'], {}),
 (CUTS + '/20_S12_1.jpg', ['m13_2', 'm13_3'], {}),
 (CUTS + '/21_S12_2.jpg', ['m13_4'], {}),
 (CUTS + '/22_S12_3.jpg', ['m13_5'], {}),
 (I + '/endnew.png', ['e01', 'e02'], {}),
 (CUTS + '/23_S12_4.jpg', ['m13_6'], {}),
 (I + '/act.png', ['i01', 'i02'], {}),
 (CUTS + '/23_S12_4.jpg', ['n01'], dict(tail=2.2)),
]

os.makedirs(W + '/wav', exist_ok=True); os.makedirs(W + '/seg', exist_ok=True); os.makedirs(W + '/frame', exist_ok=True)
def wavpath(i): return f'{W}/wav/{i}.wav'
for i in TEXT:
    if not os.path.exists(wavpath(i)):
        subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', f'{TTS}/{i}.mp3', '-ar', '44100', '-ac', '2', '-c:a', 'pcm_s16le', wavpath(i)])
def rd(p):
    w = wave.open(p, 'rb'); d = w.readframes(w.getnframes()); w.close(); return d
def sil(sec): return b'\x00' * (int(sec * 44100) * 4)
def padimg(src, dst):
    im = Image.open(src).convert('RGB'); canvas = Image.new('RGB', (1920, 1080), (6, 32, 26))
    r = min(1920 / im.width, 1080 / im.height); nw, nh = int(im.width * r), int(im.height * r)
    im = im.resize((nw, nh), Image.LANCZOS); canvas.paste(im, ((1920 - nw) // 2, (1080 - nh) // 2)); canvas.save(dst, quality=95)

t = 0.0; subs = []; clips = []; meta = []
for n, (img, ids, o) in enumerate(SEG):
    lead = o.get('lead', LEAD if ids else 0); tail = o.get('tail', TAIL if ids else 0)
    pcm = sil(lead); pos = lead
    for k, i in enumerate(ids):
        d = rd(wavpath(i)); dur = len(d) / (44100 * 4)
        subs.append((t + pos, t + pos + dur, TEXT[i])); pcm += d; pos += dur
        g = o.get('gap_after', {}).get(i, GAP if k < len(ids) - 1 else 0)
        pcm += sil(g); pos += g
    pcm += sil(tail); pos += tail
    if 'dur' in o:
        pcm = sil(o['dur']); pos = o['dur']
    seg_w = f'{W}/seg/s{n:02d}.wav'
    w = wave.open(seg_w, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(44100); w.writeframes(pcm); w.close()
    fr = f'{W}/frame/f{n:02d}.jpg'; padimg(img, fr)
    dur = pos; nfr = int(round(dur * FPS))
    fin = o.get('fin', 1); fout = o.get('fout', 1)
    vf = f"zoompan=z='1+0.00035*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={nfr}:s={OW}x{OH}:fps={FPS}"
    if fin: vf += ',fade=t=in:st=0:d=0.25'
    if fout: vf += f',fade=t=out:st={dur-0.25:.3f}:d=0.25'
    af = ''
    if fin: af += 'afade=t=in:st=0:d=0.15,'
    if fout: af += f'afade=t=out:st={dur-0.2:.3f}:d=0.2,'
    af = af.rstrip(',') or 'anull'
    out = f'{W}/seg/s{n:02d}.mp4'
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-loop', '1', '-framerate', str(FPS), '-i', fr, '-i', seg_w, '-vf', vf, '-af', af,
        '-frames:v', str(nfr), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-ar', '44100', '-shortest', out])
    clips.append(out); meta.append((n, os.path.basename(img), ids, round(t, 2), round(dur, 2))); t += dur
open(f'{W}/list.txt', 'w').write(''.join(f"file '{c}'\n" for c in clips))
def ts(x): h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60; return f'{h}:{m:02d}:{s:05.2f}'
ass = ['[Script Info]', 'ScriptType: v4.00+', 'PlayResX: 1280', 'PlayResY: 720', '', '[V4+ Styles]',
 'Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding',
 'Style: D,WenQuanYi Zen Hei,34,&H00FFFFFF,&H00FFFFFF,&H00000000,&H99000000,1,0,0,0,100,100,0,0,3,3,0,2,60,60,28,1', '', '[Events]',
 'Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text']
for a, b, tx in subs: ass.append(f'Dialogue: 0,{ts(a)},{ts(b)},D,,0,0,0,,{tx}')
open(f'{W}/sub.ass', 'w', encoding='utf-8').write('\n'.join(ass) + '\n')
json.dump(dict(total=t, meta=meta), open(f'{W}/meta.json', 'w'), ensure_ascii=False)
print('total', round(t, 1), 'sec', len(clips), 'clips')
