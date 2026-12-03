S='/tmp/claude-0/-home-user-ChallengeBible/42c3d485-0b43-53ef-b0dd-101ea2aa6a30/scratchpad'
# 포스터 이름 통일
for f in ['gen5.py','gen6.py']:
    p=S+'/poster/'+f; s=open(p,encoding='utf-8').read()
    s=s.replace("('r','#3B82F6','성경통독'","('r','#3B82F6','도전!!!성경통독'").replace("('w','#B7791F','성경필사'","('w','#B7791F','도전!!!성경필사'")
    open(p,'w',encoding='utf-8').write(s)
# 영상 대본 6곳
p=S+'/full/assemble_full.py'; s=open(p,encoding='utf-8').read()
add=open(S+'/full/patch_block.txt',encoding='utf-8').read()
key="open(S+'/full/index.html','w'"
assert key in s and 'def R(a,b)' not in s
s=s.replace(key,add+key,1)
open(p,'w',encoding='utf-8').write(s)
print('patched')
