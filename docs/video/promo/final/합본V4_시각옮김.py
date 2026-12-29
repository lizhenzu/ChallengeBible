# v1 시각 -> v4 시각 (장면 시작·끝과 문장 시작·끝을 기준점으로 잇기)
import json as _j, subprocess as _sp, numpy as _np
_S='/tmp/claude-0/s/782261908354/scratchpad'; _V=_S+'/v4f'
_c={}; exec(open(_S+'/v3f/conf.py').read(),_c)
def _ld(p): 
    s=open(p,encoding='utf-8').read(); return _j.JSONDecoder().raw_decode(s.split('=',1)[1].strip())[0]
def _fr(p): return int(_sp.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=nb_frames','-of','csv=p=0',p],text=True))
_new=_ld(_V+'/timing.js'); _ox=[0.0,5.0]; _ny=[0.0,5.0]; _o={1:5.0,2:138.767,3:258.633,4:392.5}; _n=5.0
for _a in (1,2,3,4):
    _old=_ld(_c['TIMF'][_a]); _to=_o[_a]; _tn=_n
    for _s in _c['ACTS'][_a]:
        _do=_old[_s]['total']; _dn=_fr(f'{_V}/h{_a}/{_s}.mp4')/30; _do=_np.ceil(_do*30-1e-6)/30
        _pts=[(0,0)]
        if _s!='c00_intro':
            _nl={l['id']:l for l in _new[_s]['lines']}
            for l in _old[_s]['lines']:
                if l['id'] in _nl: _pts+=[(l['s'],_nl[l['id']]['s']),(l['e'],_nl[l['id']]['e'])]
        _pts.append((_do,_dn))
        for x,y in _pts:
            if _to+x>_ox[-1]+1e-3: _ox.append(_to+x); _ny.append(max(_tn+y,_ny[-1]))
        _to+=_do; _tn+=_dn
    _n=_tn
def T(t): return float(_np.interp(t,_ox,_ny))
