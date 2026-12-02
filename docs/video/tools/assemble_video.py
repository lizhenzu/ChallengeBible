# 장면별 mp4(out/<id>.mp4) + 음성을 합쳐 한 편으로 만든다. 사용: 렌더링이 끝난 폴더에서 python assemble_video.py units.json tl.json 최종.mp4 [배속]
import json, subprocess, sys
units, tl, final = sys.argv[1], sys.argv[2], sys.argv[3]; speed = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
U = json.load(open(units, encoding='utf-8')); TL = json.load(open(tl, encoding='utf-8')); lst = []
for u in U:
    t = TL[u['id']]; ins = ['-i', f"out/{u['id']}.mp4"]; fl = []; mix = []
    for j, l in enumerate(t['lines']):
        ins += ['-i', l['file']]; ms = int(l['start'] * 1000)
        fl.append(f"[{j+1}:a]aresample=44100,adelay={ms}|{ms}[a{j}]"); mix.append(f"[a{j}]")
    fl.append(''.join(mix) + f"amix=inputs={len(mix)}:normalize=0,apad[a]")
    o = f"out/m-{u['id']}.mp4"
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error'] + ins + ['-filter_complex', ';'.join(fl), '-map', '0:v', '-map', '[a]', '-t', str(t['D']), '-c:v', 'copy', '-c:a', 'aac', '-ar', '44100', '-ac', '2', o], check=True)
    lst.append(f"file 'm-{u['id']}.mp4'\n")
open('out/list.txt', 'w').writelines(lst)
subprocess.run(f'cd out && ffmpeg -y -loglevel error -f concat -safe 0 -i list.txt -c:v libx264 -pix_fmt yuv420p -crf 20 -c:a aac ../{final}', shell=True, check=True)
if speed != 1.0:
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', final, '-filter_complex', f'[0:v]setpts=PTS/{speed},fps=30[v];[0:a]atempo={speed}[a]', '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-c:a', 'aac', '-b:a', '192k', final.replace('.mp4', f'_{speed}배속.mp4')], check=True)
