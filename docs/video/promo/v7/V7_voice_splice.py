import json, subprocess, wave, os
V='/tmp/claude-0/s/782261908354/scratchpad/v7f'; D='/home/user/challengebible/docs/video/promo/tts/audio_seoyeon_v31_1230'
tim=json.JSONDecoder().raw_decode(open(V+'/timing.js',encoding='utf-8').read().split('=',1)[1].strip())[0]
for act,scene,lid,f,text in [(1,'c06w','w07a_02n','w07a_02v7_ssfm-v31','새벽기도회의 말씀, 부모님의 큐티, 자녀의 성경미션이 매일성경 한 권으로 이어집니다.'),(2,'c12n_mq','m12n_03','m12n_03v7_ssfm-v31','자녀도 성경미션에서, 같은 본문을 읽습니다.'),(3,'c18k_5','w18t_05','w18w_05v7_ssfm-v31','예를 들어, 장년부 엄마와 유년부 자녀가 한 가족팀이 돼요.')]:
    new=subprocess.run(['ffmpeg','-v','error','-i',f'{D}/{f}.wav','-ar','44100','-ac','2','-f','s16le','-'],capture_output=True,check=True).stdout
    p=f'{V}/a{act}/{scene}_voice.wav'; w=wave.open(p,'rb'); pcm=w.readframes(w.getnframes()); w.close()
    L=next(l for l in tim[scene]['lines'] if l['id']==lid); old=L['e']; b=lambda t:int(round(t*44100))*4
    out=pcm[:b(L['s'])]+new+pcm[b(old):]; L['e']=round(L['s']+len(new)/176400,3); L['text']=text; d=L['e']-old
    for l in tim[scene]['lines']:
        if l['s']>=old-1e-3 and l['id']!=lid: l['s']=round(l['s']+d,3); l['e']=round(l['e']+d,3)
    tim[scene]['total']=round(tim[scene]['total']+d,3)
    for q in (p,f'{V}/a{act}/{scene}.wav'):
        w=wave.open(q,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(44100); w.writeframes(out); w.close()
    print(scene,round(d,3),tim[scene]['total'])
open(V+'/timing.js','w',encoding='utf-8').write('window.TIM = '+json.dumps(tim,ensure_ascii=False)+';')
