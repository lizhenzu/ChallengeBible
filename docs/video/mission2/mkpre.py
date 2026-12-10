# 완료 전 상태 화면 만들기: 앱 소스(_PickSection · Recite · Quiz.cshtml)의 상태별 출력과 같게 글자만 바꾼다
import re, sys, pathlib
S = pathlib.Path(sys.argv[1]); O = pathlib.Path(sys.argv[2])
def nav_pending(h, key):
    return re.sub(r'<a href="([^"]*/%s)" class="dn" aria-current="page" data-nav="%s"><span class="L">([^<]*)</span><span class="S done">완료</span>' % (key, key),
                  r'<a href="\1" class="" aria-current="page" data-nav="%s"><span class="L">\2</span><span class="S ">진행중</span>' % key, h)
def pick_pre(h, done_label):
    h = h.replace('<section class="sec done" data-pickbox>', '<section class="sec " data-pickbox>')
    h = h.replace('<small data-pickstate>%s</small>' % done_label, '<small data-pickstate>눌러서 알려 주세요</small>')
    h = h.replace('aria-pressed="true"', 'aria-pressed="false"').replace('<span class="pt">✓ 완료 &#x2B;1점</span>', '<span class="pt">1점</span>')
    return h
w = (S/'07-말씀.html').read_text(); (O/'07-말씀_pre.html').write_text(nav_pending(pick_pre(w, '미션 완료'), 'word'))
r = (S/'10-암송.html').read_text(); (O/'10-암송_pre.html').write_text(nav_pending(pick_pre(r, '이번 주 완료'), 'recite'))
q = (S/'08-퀴즈.html').read_text()
q0 = q.replace('data-used="1"', 'data-used="0"').replace('<small id="tries" class="warn">1번 남았어요</small>', '<small id="tries" class="">기회 2번</small>')
q0 = q0.replace('<label class="qopt bad fixed" data-choice="13">', '<label class="qopt " data-choice="13">').replace('value="13" disabled="disabled" />', 'value="13" />')
q0 = q0.replace('물을 마셨어요 <small>내가 고른 답 · 오답</small> </span>', '물을 마셨어요</span>')
(O/'08-퀴즈_pre.html').write_text(q0)
q1 = q0.replace('<label class="qopt " data-choice="14">', '<label class="qopt sel" data-choice="14">').replace('value="14" />', 'value="14" checked />').replace('<button type="button" class="qgo" id="qgo" disabled>', '<button type="button" class="qgo" id="qgo">')
(O/'08-퀴즈_sel.html').write_text(q1)
for n in ['07-말씀_pre', '10-암송_pre', '08-퀴즈_pre', '08-퀴즈_sel']:
    t = (O/(n+'.html')).read_text(); print(n, '진행중' in t or '기회 2번' in t, t.count('aria-pressed="true"'))
