# 지금 합본(v3)에 쓰는 대사를 막별 엑셀로 뽑음. 막별 timing.js 4개를 차례로 넘김.
# 사용(tts 폴더에서): python3 TTS_대본_엑셀/만드는_스크립트_v3.py tim1.js tim2.js tim3.js tim4.js
import sys, json, glob
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
SCENES = {1: 'c01_greet c02q c03q c04q c05m c05q c05e c06b c06w c07w c08w c0910a', 2: 'opA c12n_mq c13n_mt c14n_mt c15n_mt c15f_tf',
          3: 'c1617 c18k_1 c18k_2 c18k_4 c18k_5 c18k_3 c18k_6 c19k_4 c20_curve c21x_c c22_final', 4: 'c29_all c30s_a c3132 c36_b'}
FULL = {}   # 따옴표 없는 CSV 줄은 쉼표에서 잘리므로 첫 쉼표로만 나눈 전체 문장
for p in sorted(glob.glob('promo_lines*.csv')):
    for ln in open(p, encoding='utf-8-sig').read().splitlines()[1:]:
        if ',' not in ln: continue
        a, b = ln.split(',', 1)
        if len(b) > 1 and b[0] == b[-1] == '"': b = b[1:-1].replace('""', '"')
        FULL.setdefault(a.removesuffix('.mp3'), set()).add(b)
# 3막 네 줄은 build_audio.py 가 읽는 실제 음성 파일 이름이 다름
REAL = {'w18u_02': 'w18u_02n', 'w18t_04': 'w18w_04', 'w18t_05n': 'w18w_05', 'w18t_03': 'w18t_03n'}
for act in (1, 2, 3, 4):
    tim = json.JSONDecoder().raw_decode(open(sys.argv[act], encoding='utf-8').read().split('=', 1)[1].strip())[0]
    wb = Workbook(); ws = wb.active; ws.title = f'제{act}막'; ws.append(['번호', '파일명', '대사', '장면']); n = 0
    for scene in SCENES[act].split():
        for l in tim[scene]['lines']:
            i, t = l['id'], l['text']
            longer = [x for x in FULL.get(i, ()) if x.startswith(t + ',')]
            if longer: t = max(longer, key=len); print('전체 문장 사용', i, t)
            if i == 'w13_07': continue   # 2026-12-29 사용자: 앞 문장과 겹쳐 뺌
            n += 1; ws.append([n, REAL.get(i, i) + '.mp3', t, scene])
    for k, w in zip('ABCD', (6, 16, 80, 12)): ws.column_dimensions[k].width = w
    line = Side(style='thin', color='BBBBBB')
    for c in ws[1]: c.font = Font(bold=True, color='FFFFFF'); c.fill = PatternFill('solid', fgColor='1F4E79')
    for r in ws.iter_rows(min_row=2):
        for c in r: c.alignment = Alignment(wrap_text=True, vertical='top'); c.border = Border(top=line, bottom=line, left=line, right=line)
    ws.freeze_panes = 'A2'; wb.save(f'TTS_대본_엑셀/v3_제{act}막_대사.xlsx'); print(act, '막', n, '줄')
