# TypeCast 음성(mp3) 길이로 장면 타임라인(tl.json)을 만든다. 사용: python make_timeline.py <음성폴더> <units.json> <출력 tl.json>
import json, subprocess, sys
vdir, units, out = sys.argv[1].rstrip('/') + '/', sys.argv[2], sys.argv[3]
U = json.load(open(units, encoding='utf-8')); TL = {}
for n, u in enumerate(U):
    shot = u['kind'] == 'shot'; lead = 1.0 if shot else 0.6; gap = 0.35 if shot else 0.3; t = lead; items = []
    for k, l in enumerate(u['lines'], 1):
        f = f'{vdir}m{n:02d}_{k}.mp3'
        d = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).strip())
        items.append(dict(k=k, start=round(t, 2), dur=round(d, 2), file=f, text=l)); t += d + gap
    D = t - gap + (0.9 if shot else 1.1)
    TL[u['id']] = dict(n=n, lines=items, D=round(max(D, 4.5 if shot else 3.5), 2))
json.dump(TL, open(out, 'w'), ensure_ascii=False, indent=1)
print(round(sum(v['D'] for v in TL.values()), 1), '초')
