# v1 시각 -> v5 시각 (장면별 시작 · 끝, 문장 시작 · 끝을 기준점으로)
import json as _j, subprocess as _sp, numpy as _np
_S='/tmp/claude-0/s/782261908354/scratchpad'; _V=_S+"/v9f"
_c={}; exec(open(_S+'/v3f/conf.py').read(),_c)
def _ld(p): return _j.JSONDecoder().raw_decode(open(p,encoding='utf-8').read().split('=',1)[1].strip())[0]
def _fr(p): return int(_sp.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=nb_frames','-of','csv=p=0',p],text=True))
_new=_ld(_V+'/timing.js'); _o={1:5.0,2:138.767,3:258.633,4:392.5}
_ORD=dict(_c['ACTS']); _ORD[3]=['c1617','c18k_1','c18k_2','c18k_3','c18k_4','c18k_5','c18k_6','c19k_4','c20_curve','c21x_c','c22_final']
NEWSTART={}; NEWDUR={}; _n=5.0
for _a in (1,2,3,4):
    for _s in _ORD[_a]:
        NEWSTART[_s]=_n; NEWDUR[_s]=_fr(f'{_V}/h{_a}/{_s}.mp4')/30; _n+=NEWDUR[_s]
_segs=[]
for _a in (1,2,3,4):
    _old=_ld(_c['TIMF'][_a]); _to=_o[_a]
    for _s in _c['ACTS'][_a]:
        _do=_np.ceil(_old[_s]['total']*30-1e-6)/30; _pts=[(0,0)]
        if _s!='c00_intro':
            _nl={l['id']:l for l in _new[_s]['lines']}
            for l in _old[_s]['lines']:
                if l['id'] in _nl: _pts+=[(l['s'],_nl[l['id']]['s']),(l['e'],_nl[l['id']]['e'])]
        _segs.append((_to,_do,_s,_pts)); _to+=_do
def T(x):
    if x<5: return float(x)
    for o0,do,s,pts in _segs:
        if o0-1e-6<=x<o0+do:
            u=x-o0; dn=NEWDUR[s]
            if len(pts)>1 and u>pts[-1][0]: return NEWSTART[s]+max(pts[-1][1], dn-(do-u))
            p=pts+[(do,dn)]; return NEWSTART[s]+float(_np.interp(u,[a for a,b in p],[b for a,b in p]))
    return NEWSTART['c36_b']+NEWDUR['c36_b']-(_segs[-1][0]+_segs[-1][1]-x)
