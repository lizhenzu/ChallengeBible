import sys, json, os, re
sys.argv = ['x', 'a', 'b']
src = open('build_audio.py', encoding='utf-8').read().split('\n')
__file__ = os.path.abspath('build_audio.py') if 'os' in dir() else None
import os; __file__ = os.path.abspath('build_audio.py'); exec('\n'.join(src[:12]))
tim = json.JSONDecoder().raw_decode(open('timing.js', encoding='utf-8').read().split('=', 1)[1].strip())[0]
mk = open('mk_act.py', encoding='utf-8').read()
ORD = eval(re.search(r'ORDER = (\{.*?\})\[act\]', mk, re.S).group(1))
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
NAME = {1: '제1막 말씀의 여정', 2: '제2막 네 가지 도전', 3: '제3막 함께 걷는 길', 4: '제4막 마무리'}
for act in (1, 2, 3, 4):
    wb = Workbook(); ws = wb.active; ws.title = f'제{act}막'
    ws.append(['번호', '파일명', '대사', '장면', '비고'])
    seen = {}; n = 0; miss = []
    for scene, lab in ORD[act]:
        for l in tim[scene]['lines']:
            i = l['id']; t = TEXT.get(i)
            if t is None: miss.append((scene, i)); continue
            if i in seen: continue
            n += 1; seen[i] = n
            ws.append([n, i + '.mp3', t, f'{lab} ({scene})', ''])
    print(act, '문장', n, '없는 대사', miss)
    ws.column_dimensions['A'].width = 6; ws.column_dimensions['B'].width = 16; ws.column_dimensions['C'].width = 70; ws.column_dimensions['D'].width = 18; ws.column_dimensions['E'].width = 14
    hf = PatternFill('solid', fgColor='1F4E79'); thin = Side(style='thin', color='BBBBBB')
    for c in ws[1]: c.font = Font(bold=True, color='FFFFFF'); c.fill = hf; c.alignment = Alignment(horizontal='center')
    for r in ws.iter_rows(min_row=2):
        for c in r: c.alignment = Alignment(wrap_text=True, vertical='top'); c.border = Border(top=thin, bottom=thin, left=thin, right=thin)
        r[2].font = Font(size=12)
    ws.freeze_panes = 'A2'
    out = f'../tts/TTS_대본_엑셀/제{act}막_TTS_대본.xlsx'; wb.save(out)
