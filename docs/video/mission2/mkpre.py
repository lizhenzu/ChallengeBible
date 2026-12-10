# 이야기 순서에 맞는 앱 화면 상태 만들기.
# 앱 소스(_PickSection · Recite · Quiz.cshtml, wwwroot/js/mission.js)가 그 상태에서 내보내는 화면과 같게 마크업 글자만 바꾼다.
# 사용: python3 mkpre.py <screens_video2 폴더> <출력 폴더>
import re, sys, pathlib
S = pathlib.Path(sys.argv[1]); O = pathlib.Path(sys.argv[2]); O.mkdir(exist_ok=True)
KEYS = ['word', 'quiz', 'prayer', 'recite']

def nav(h, st):
    """아래 미션 탭: st = {'word':'완료'|'진행중'|'아직', ...} (완료면 a.dn + S.done)"""
    def rep(m):
        k = m.group(3); v = st.get(k)
        if v is None: return m.group(0)
        a = 'dn' if v == '완료' else ''; sc = 'done' if v == '완료' else ''
        return f'<a href="{m.group(1)}" class="{a}" aria-current="{m.group(2)}" data-nav="{k}"><span class="L">{m.group(4)}</span><span class="S {sc}">{v}</span>'
    return re.sub(r'<a href="([^"]*)" class="(?:dn)?" aria-current="([^"]*)" data-nav="(word|quiz|prayer|recite)"><span class="L">([^<]*)</span><span class="S (?:done)?\s*">[^<]*</span>', rep, h)

def pick_pre(h, done_label):
    h = h.replace('<section class="sec done" data-pickbox>', '<section class="sec " data-pickbox>')
    h = h.replace(f'<small data-pickstate>{done_label}</small>', '<small data-pickstate>눌러서 알려 주세요</small>')
    # 버튼 줄의 aria-pressed 만 바꾼다(CSS 속 [aria-pressed="true"] 규칙은 건드리지 않음)
    h = re.sub(r'(<button type="button" class="pick"[^>]*?)aria-pressed="true"', r'\1aria-pressed="false"', h)
    h = h.replace('<span class="pt">✓ 완료 &#x2B;1점</span>', '<span class="pt">1점</span>')
    # 아무것도 안 눌렀으면 취소 안내는 숨김(_PickSection.cshtml)
    h = re.sub(r'<p class="uhint" data-uhint>', '<p class="uhint" data-uhint hidden="hidden">', h)
    return h

def w(name, h): (O / f'{name}.html').write_text(h); return h

A = '아직'; D = '완료'; P = '진행중'
word = (S / '07-말씀.html').read_text()
w('07-말씀_pre', nav(pick_pre(word, '미션 완료'), dict(word=P, quiz=A, prayer=A, recite=A)))
w('07-말씀_done', nav(word, dict(word=D, quiz=A, prayer=A, recite=A)))

q = (S / '08-퀴즈.html').read_text()
q0 = q.replace('data-used="1"', 'data-used="0"').replace('<small id="tries" class="warn">1번 남았어요</small>', '<small id="tries" class="">기회 2번</small>')
q0 = q0.replace('<label class="qopt bad fixed" data-choice="13">', '<label class="qopt " data-choice="13">').replace('value="13" disabled="disabled" />', 'value="13" />')
q0 = re.sub(r'물을 마셨어요\s*<small>내가 고른 답 · 오답</small>\s*</span>', '물을 마셨어요</span>', q0)
q0 = nav(q0, dict(word=D, quiz=P, prayer=A, recite=A))
w('08-퀴즈_pre', q0)
q1 = q0.replace('<label class="qopt " data-choice="14">', '<label class="qopt sel" data-choice="14">').replace('value="14" />', 'value="14" checked />')
q1 = q1.replace('<button type="button" class="qgo" id="qgo" disabled>', '<button type="button" class="qgo" id="qgo">')
q1 = q1.replace('<p class="qnote" id="qnote">답을 먼저 골라 주세요</p>', '<p class="qnote" id="qnote">고른 답을 확인하고 제출해 주세요</p>')  # mission.js
w('08-퀴즈_sel', q1)
w('08-퀴즈_wrong', nav(q, dict(word=D, quiz=P, prayer=A, recite=A)))

b = (S / '08b-퀴즈-정답.html').read_text()
b1 = b.replace('data-used="2"', 'data-used="1"').replace('<label class="qopt bad fixed" data-choice="13">', '<label class="qopt dim fixed" data-choice="13">')
b1 = re.sub(r'물을 마셨어요\s*<small>내가 고른 답 · 오답</small>\s*', '물을 마셨어요', b1)
w('08b-퀴즈-정답_first', nav(b1, dict(word=D, quiz=D, prayer=A, recite=A)))

pr = (S / '09-기도.html').read_text(); w('09-기도_s', nav(pr, dict(word=D, quiz=D, prayer=P, recite=A)))
pd = (S / '09b-기도-완료.html').read_text(); w('09b-기도-완료_s', nav(pd, dict(word=D, quiz=D, prayer=D, recite=A)))
r = (S / '10-암송.html').read_text()
w('10-암송_pre', nav(pick_pre(r, '이번 주 완료'), dict(word=D, quiz=D, prayer=D, recite=P)))
rd = (S / '10b-암송-완료.html').read_text(); w('10b-암송-완료_s', nav(rd, dict(word=D, quiz=D, prayer=D, recite=D)))

for f in sorted(O.glob('*.html')):
    t = f.read_text(); tabs = re.findall(r'data-nav="(word|quiz|prayer|recite)"><span class="L">[^<]*</span><span class="S [^"]*">([^<]*)<', t)
    print(f.stem, ' '.join(v for _, v in tabs), '| CSS pressed규칙', t.count('[aria-pressed="true"]'), '| 1점버튼', t.count('<span class="pt">1점</span>'))
