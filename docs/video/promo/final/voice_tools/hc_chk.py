import json,subprocess,glob,os,sys
act,m=sys.argv[1],sys.argv[2]
s=open(f'/tmp/timC_{act}_{m}.js',encoding='utf-8').read().split('=',1)[1].strip(); t,_=json.JSONDecoder().raw_decode(s)
bad=0
for f in sorted(glob.glob(f'/tmp/hc{act}_v{m}/a{act}/*.mp4')):
    n=os.path.basename(f)[:-4]
    d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]))
    T=t.get(n,{}).get('total')
    if T and abs(d-T)>0.3: print('BAD',n,round(d,2),T);bad+=1
print(act,m,'bad',bad)
