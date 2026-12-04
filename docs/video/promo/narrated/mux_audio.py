# 문장별 mp3 → 1.333배속(atempo) + 시작 시각(adelay) → narr.m4a. plan.json 의 sent 목록 사용.
# 경로 S 는 작업 폴더에 맞게 바꾼다. mp3 는 tts_in/ (m00_1.mp3 …) 에 풀어 둔다.
import json,subprocess
S='.'  # 작업 폴더
SP=1.2/0.9
p=json.load(open(S+'/plan.json'))
ins=[];fl=[];lab=[]
for i,(k,t) in enumerate(p['sent']):
    ins+=['-i',f'{S}/tts_in/{k}.mp3']; ms=int(t*1000)
    fl.append(f'[{i}:a]atempo={SP:.5f},adelay={ms}|{ms}[a{i}]'); lab.append(f'[a{i}]')
T=p['total']+0.5
fc=';'.join(fl)+';'+''.join(lab)+f'amix=inputs={len(lab)}:normalize=0,apad=whole_dur={T:.2f},atrim=0:{T:.2f}[o]'
subprocess.run(['ffmpeg','-y']+ins+['-filter_complex',fc,'-map','[o]','-c:a','aac','-b:a','192k',S+'/narr.m4a'],check=True)
