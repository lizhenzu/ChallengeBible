# -*- coding: utf-8 -*-
# 어른용 개편 초안(HTML): 기존 1-A 2차 개선본 뼈대 100% 유지 + 새 컷만 삽입. 기존 컷은 full/cuts 의 실제 캡처.
import sys, os, io, base64, json, html
HERE = os.path.dirname(os.path.abspath(__file__))
ns = {'__file__': os.path.join(HERE, 'make_storyboard.py')}
sys.argv = ['x', os.devnull]
exec(open(os.path.join(HERE, 'make_storyboard.py'), encoding='utf-8').read(), ns)
SC = ns['scenes']; CSS0 = ns['CSS']
from PIL import Image
CUTS = os.path.join(HERE, '..', 'full', 'cuts')
meta = json.load(open(os.path.join(CUTS, 'meta.json'), encoding='utf-8'))
def img(fn):
    im = Image.open(os.path.join(CUTS, fn)).convert('RGB'); im = im.resize((520, int(520*im.height/im.width)))
    b = io.BytesIO(); im.save(b, 'JPEG', quality=70)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
byscene = {}
for m in meta['marks']: byscene.setdefault(m['id'], []).append(m)
E = html.escape
NAMES = {'P1':'P1 · 왜 함께 읽을까','P2':'P2 · 하나의 말씀','P3':'P3 · 하나의 팀','P4':'P4 · 하나의 도전','T':'T · 전환','S3':'S3 · 슬로건','S4':'S4 · 4가지 도전','S5':'S5 · 성경미션','S6':'S6 · 성경통독','S7':'S7 · 성경필사','S8':'S8 · 365축복기도','S9':'S9 · 연계','S10':'S10 · 참여 방법 5단계','S12':'S12 · 엔딩(확정 포스터 G)'}
# 글 다듬기: 장면 → (전, 후)
EDIT = {
 'P1': ('교회와 가정이 말씀으로 이어져요', '교회와 가정, 우리 모임이 말씀으로 이어져요'),
 'P3': ('교사 · 부모 · 자녀가 한 팀이에요', '가족 · 친구 · 교사가 한 팀이에요'),
 'S9': ('아이 → 부모님 → 교회가 이어져요 · 하루 5분', '아이 · 어른 → 교회가 이어져요 · 하루 5분'),
 'S10': ('자녀가 속한 부서에 참여', '내가 속한 부서에 참여'),
}
def keep_row(sid):
    th = ''.join(f'<figure><img src="{img(m["file"])}"><figcaption>{E(m["cap"])}</figcaption></figure>' for m in byscene[sid])
    ed = ''
    if sid in EDIT:
        a, b = EDIT[sid]
        ed = f'<div class="edit"><span class="bd b-edit">글 다듬기</span> <s>{E(a)}</s> → <b>{E(b)}</b><div class="small">화면 속 글자와 나레이션만 바꾸고, 그림 구조는 그대로 둡니다.</div></div>'
    cls = 'row edit-row' if sid in EDIT else 'row'
    tag = '<span class="bd b-edit">글만 다듬기</span>' if sid in EDIT else '<span class="bd b-keep">그대로</span>'
    return f'<div class="{cls}"><div class="rh"><span class="nm">{NAMES[sid]}</span>{tag}</div><div class="th n{len(byscene[sid])}">{th}</div>{ed}</div>'
def new_row(sc, label, extra=''):
    ps = ''.join(f'<div class="pn {"c" if p[0].startswith("구체") else "a"}"><span class="tag">{E(p[0])}</span>{p[1]}</div>' for p in sc['panels'])
    return (f'<div class="row new"><div class="rh"><span class="nm">{E(label)}</span><span class="bd b-new">새로 넣는 컷</span></div>'
            f'<div class="panels">{ps}</div><div class="eff"><b class="k">움직임</b> {E(sc["effect"])}</div><div class="narr"><b class="n">나레이션 초안</b> {E(sc["narr"])}</div>'
            + (f'<div class="note">메모: {E(sc["note"])}</div>' if sc['note'] else '') + extra + '</div>')
def sec(t, s=''): return f'<div class="sec"><div class="st">{E(t)}</div><div class="ss">{E(s)}</div></div>'
CRISIS = dict(SC[7]); CRISIS['effect'] = '체크 달력이 7칸에서 멈춘 채 식어 간다. 졸고 있는 가족(복선에서 본 그 사람) 옆에서 폰 화면(참여자 목록)으로 전환, 이름 옆 「응원하기」 알약만 반짝인다.'
CRISIS['narr'] = '그런데 사람은 누구나 멈추는 날이 있어요. 바쁘고, 지치고, 잠깐 놓치고. 혼자 걷던 길이 끊기는 건 마음이 약해서가 아니에요. 그럴 때 필요한 건 잔소리가 아니라, 곁의 사람이에요.'
FORE = dict(SC[0]); FORE['effect'] = 'P1 첫 컷 뒤에 짧게 붙인다. 가족이 졸고 「쿨…」 글자가 떠올랐다 사라지고, 위 문장이 켜진다(이 가족이 마지막 응원 장면에서 다시 나온다).'
FORE['narr'] = '일요일에 들은 말씀, 월요일 아침에도 기억하고 계신가요? 말씀은 금방 졸음 속으로 흘러가곤 해요.'; FORE['note'] = '복선 · 캐릭터 첫 등장(할머니 · 엄마 · 아빠 · 청년 · 아이)'
END_NEW = dict(SC[12]); END_NEW['effect'] = '엔딩 ④(표어 3줄)와 ⑤(「오늘부터, 여기서 도전하세요」) 사이에 끼운다. 줄마다 한 번씩 쾅 쌓인다(핵심 순간이라 화면 흔들림 허용). ⑤ 맨 아래에 「다음 영상에서 차근차근 알려 드릴게요」 한 줄을 더한다.'
END_NEW['panels'] = [(SC[12]['panels'][0][0], SC[12]['panels'][0][1])]
END_NEW['note'] = '표어 · 포스터 G는 그대로 · 주소 · 시상 · 점수 숫자 없음'

out = []
CSS = CSS0 + '''
.top{max-width:920px}.sec{max-width:920px;margin:26px 0 10px;padding:10px 14px;border-radius:10px;background:#12392d;border-left:6px solid #34d399}.st{font-size:17px;font-weight:800}.ss{font-size:12px;color:#9fd5c1;margin-top:3px}
.row{max-width:920px;background:#10241d;border-radius:12px;padding:12px;margin:0 0 12px;border-left:6px solid #4b5f57}
.row.edit-row{border-left-color:#60a5fa}.row.new{border-left-color:#34d399;box-shadow:0 0 0 2px #34d39955;background:#0e2d23}
.rh{display:flex;gap:8px;align-items:center;justify-content:space-between;margin-bottom:8px}.nm{font-weight:800;font-size:15px}
.bd{font-size:11px;font-weight:800;padding:2px 9px;border-radius:99px;white-space:nowrap}.b-keep{background:#2a3a34;color:#bcd}.b-edit{background:#1d3a66;color:#bcd9ff}.b-new{background:#34d399;color:#04241a}
.th{display:grid;gap:8px}.th.n1{grid-template-columns:1fr}.th.n2,.th.n3,.th.n4{grid-template-columns:repeat(2,1fr)}.th.n5{grid-template-columns:repeat(2,1fr)}
figure{margin:0}figure img{width:100%;border-radius:8px;display:block}figcaption{font-size:11px;color:#9fd5c1;margin-top:3px}
.edit{margin-top:8px;font-size:13px;line-height:1.6;padding:8px 10px;border-radius:8px;background:#0f2038;border:2px solid #60a5fa}.edit s{color:#8fa3b8}.small{font-size:11px;color:#8fa3b8;margin-top:2px}
.sum td{padding:3px 10px 3px 0;font-size:13px;vertical-align:top}
'''
out.append('<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>어른용 홍보영상 초안(기존 뼈대 + 함께하는 힘)</title><style>'+CSS+'</style></head><body>')
out.append('<div class="top"><h1>어른용 홍보영상 · 초안 (기존 뼈대 100% 유지 + 새 컷 삽입)</h1><div class="sub">기존 학부모용 2차 개선본(컷은 실제 캡처)에 협업 · 소통 · 응원을 얹은 초안입니다. 2026-12-04</div>')
out.append('<div class="legend"><span class="lg" style="background:#2a3a34">회색 띠</span>기존 그대로 &nbsp; <span class="lg" style="background:#1d3a66">파란 띠</span>글만 다듬음(그림 구조 그대로) &nbsp; <span class="lg" style="background:#34d399;color:#04241a">초록 빛 띠</span>새로 넣는 컷 &nbsp; <span class="lg lg1">초록 실선</span>추상 &nbsp; <span class="lg lg2">주황 점선</span>구체(실화면 자리표시, 촬영 뒤 교체)</div>')
out.append('<div class="card"><div class="tt">한눈에</div><table class="sum">'
 '<tr><td><b>이야기 곡선</b></td><td>발단(P1) → 약속(P2~S3) → 전개(S4~S8 도전 4종) → <b>위기(새)</b> → <b>해결(새: 협업 · 소통 · 응원)</b> → 결말(S9 · S10 · S12)</td></tr>'
 '<tr><td><b>그대로</b></td><td>기존 14장면 · 컷 24장의 그림과 순서. 새 컷은 끼워 넣기만 함</td></tr>'
 '<tr><td><b>새로</b></td><td>복선 1 · 위기 1 · 협업 2 · 소통 1 · 응원 2 · 엔딩 대표 문구 1 = 컷 8장</td></tr>'
 '<tr><td><b>글만 다듬음</b></td><td>P1 · P3 · S9 · S10 (아이 · 부모 중심 → 가족 · 모임)</td></tr>'
 '<tr><td><b>길이</b></td><td>기존 화면 83초 + 새 컷 약 100초 → 나레이션 포함 약 4분</td></tr>'
 '<tr><td><b>대표 문구</b></td><td>한 줄: 멈춘 자리, 응원이 도착했습니다. 다시 한 걸음.</td></tr></table></div></div>')
out.append(sec('1막 · 발단 · 약속','왜 → 하나의 말씀 · 팀 · 도전 → 슬로건'))
out.append(keep_row('P1')); out.append(new_row(FORE, '새 컷 A · P1 뒤 복선(졸고 있는 가족)'))
for s in ['P2','P3','P4','T','S3']: out.append(keep_row(s))
out.append(sec('2막 · 전개 · 도전 4종','기존 컷 그대로'))
for s in ['S4','S5','S6','S7','S8']: out.append(keep_row(s))
out.append(sec('3막 · 위기와 해결 · 함께하는 힘 (새 블록)','S8 뒤, S9 앞. 협업 → 소통 → 응원(절정). 추상 → 실화면 짝'))
out.append(new_row(CRISIS, '새 컷 B · 위기 — 그래도 사람은 멈춥니다'))
out.append(new_row(SC[4], '새 컷 C · 협업 1 — 가족팀'))
out.append(new_row(SC[5], '새 컷 D · 협업 2 — 부서가 달라도 한 팀 · 친구팀'))
out.append(new_row(SC[6], '새 컷 E · 소통 — 쪽지'))
out.append(new_row(SC[8], '새 컷 F · 응원 1 — 응원이 도착했습니다 (절정)'))
out.append(new_row(SC[9], '새 컷 G · 응원 2 — 답장 응원'))
out.append(sec('4막 · 결말','연계 → 참여 5단계 → 엔딩'))
for s in ['S9','S10']: out.append(keep_row(s))
out.append(keep_row('S12'))
out.append(new_row(END_NEW, '새 컷 H · 엔딩 ④와 ⑤ 사이 — 대표 문구'))
out.append('<div class="card" style="margin-top:24px"><div class="tt">확인해 주실 것</div><div class="narr">1. 새 컷의 순서(위기 → 협업 → 소통 → 응원)와 위치가 맞는지<br>2. 글만 다듬은 4곳(P1 · P3 · S9 · S10)이 괜찮은지<br>3. 새 컷 그림(캐릭터 · 인포그래픽)의 느낌이 「최고의 작품」에 맞는지 — 확정 뒤에 더 정교하게 다듬습니다<br>4. 5분이 아니라 약 4분인데 더 늘릴 곳이 있는지</div></div></body></html>')
open(sys.argv[0] if False else os.path.join(HERE, '어른용_초안_기존뼈대+함께하는힘.html'), 'w', encoding='utf-8').write(''.join(out))
print('ok')
