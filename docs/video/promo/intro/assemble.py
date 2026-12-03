import re
S='/tmp/claude-0/-home-user-ChallengeBible/42c3d485-0b43-53ef-b0dd-101ea2aa6a30/scratchpad'
src=open(S+'/parent/index.html',encoding='utf-8').read()
style=src.split('<style>')[1].split('</style>')[0]
helpers=src.split("const $ = s")[1].split("// ── 장면 기록(PPT 검토용) ──")[0]
helpers="const $ = s"+helpers
helpers='\n'.join(l for l in helpers.split('\n') if not l.startswith('for (let i = 1; i <= 30') and not l.startswith('for (let i = 0; i < 72'))
extra=open(S+'/intro/extra.css',encoding='utf-8').read()
body=open(S+'/intro/body.html',encoding='utf-8').read()
scenes=open(S+'/intro/scenes.js',encoding='utf-8').read()
html=f'''<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>도입 철학 장면(민트)</title><style>{style}\n{extra}</style></head><body>
<div id="view"><div id="stage"><div id="cam">
<div class="bg" id="bg"></div><div class="grid" id="grid"></div><div class="glow" id="glow"></div>
{body}
<svg id="ring" viewBox="0 0 1920 1080"><circle id="ringc" cx="960" cy="540" r="0" fill="none" stroke="#3DF2A6" stroke-width="8"/><circle id="pulsec" cx="960" cy="540" r="0" fill="none" stroke="#3DF2A6" stroke-width="8" opacity="0"/></svg>
<div id="flash"></div></div></div></div>
<script src="gsap.min.js"></script><script>{helpers}\n{scenes}</script></body></html>'''
open(S+'/intro/index.html','w',encoding='utf-8').write(html)
print('ok',len(html))
