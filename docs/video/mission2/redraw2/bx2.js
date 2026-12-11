// 영상 2: 다시 그린 폰 화면(A2)용 이름표 + 가리킬 곳 좌표(BX). 좌표는 화면(410 x 864) 기준 CSS px — 실제로 그려 보고 잰다.
(function () {
  window.A2MAP = { '07-말씀_pre': 'wordPre', '07-말씀_done': 'wordDone', '08-퀴즈_pre': 'quizPre', '08-퀴즈_sel': 'quizSel', '08b-퀴즈-정답_first': 'quizOk', '08-퀴즈_wrong': 'quizBad',
    '09-기도_s': 'prayPre', '09b-기도-완료_s': 'prayDone', '10-암송_pre': 'recitePre', '10b-암송-완료_s': 'reciteDone', '06c-미션홈-지난날-할수있음': 'past' };
  const st = document.createElement('style'); st.textContent = A2.css + '.scr .m2{position:absolute;inset:0}'; document.head.appendChild(st);
  const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:-6000px;top:0;width:410px;height:864px;overflow:hidden'; document.body.appendChild(box);
  const rc = (root, el) => { const a = el.getBoundingClientRect(), b = root.getBoundingClientRect(); return [Math.round(a.left - b.left), Math.round(a.top - b.top), Math.round(a.width), Math.round(a.height)]; };
  const mk = n => { box.innerHTML = A2.html(n); return box.firstElementChild; };
  const sec = (r, i) => r.querySelectorAll('.sec')[i];
  function run() {
    const B = window.BX = window.BX || {};
    let r = mk('wordPre'); B['07-말씀'] = { H: 864, '이야기': [rc(r, sec(r, 0))], '성경': [rc(r, sec(r, 1))], '혼자': [rc(r, r.querySelector('#b1'))], '부모': [rc(r, r.querySelector('#b2'))] };
    r = mk('quizBad'); const nm = rc(r, sec(r, 1).querySelector('.sh span')), wr = rc(r, r.querySelector('#o1')); const q0 = mk('quizPre');
    B['08-퀴즈'] = { H: 864, '문제': [rc(q0, sec(q0, 0))], '보기': [rc(q0, sec(q0, 1))], '남음': [nm], '오답': [wr] };
    r = mk('quizOk'); B['08b-퀴즈-정답'] = { H: 864, '정답': [rc(r, sec(r, 1))], '해설': [rc(r, sec(r, 2))] };
    r = mk('prayPre'); B['09-기도'] = { H: 864, '기도문': [rc(r, sec(r, 1).querySelector('.cd'))], '버튼': [rc(r, r.querySelector('#b1')), rc(r, r.querySelector('#b2'))] };
    r = mk('prayDone'); B['09b-기도-완료'] = { H: 864, '버튼': [rc(r, r.querySelector('#b1')), rc(r, r.querySelector('#b2'))] };
    r = mk('recitePre'); B['10-암송'] = { H: 864, '구절': [rc(r, sec(r, 0).querySelector('.cd'))], '암송': [rc(r, r.querySelector('#b1'))] };
    r = mk('reciteDone'); const nts = r.querySelectorAll('.nt'); B['10b-암송-완료'] = { H: 864, '암송': [rc(r, r.querySelector('#b1'))], '주1': [rc(r, nts[nts.length - 1])] };
    r = mk('past'); B['06c-미션홈-지난날-할수있음'] = { H: 864, '안내': [rc(r, r.querySelector('#bn'))] };
    r = mk('quizSel'); const tabs = [...r.querySelectorAll('.nv > div')].map(e => { const t = rc(r, e); return [t[0] + 6, t[1] + 8, t[2] - 12, t[3] - 26]; });
    B['_x'] = { opt: [1, 2, 3].map(i => rc(r, r.querySelector('#o' + i))), go: [rc(r, r.querySelector('#sb'))], tab: tabs };
    box.innerHTML = '';
  }
  run(); window.BXRUN = run;   // 글꼴이 다 불러와진 뒤 다시 잰다(글꼴 전에 재면 아래쪽 대상 좌표가 어긋남)
})();
