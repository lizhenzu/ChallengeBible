// AI 퀴즈 출제 · AI 출제 설정(ADR 0164). 서버가 그린 화면에 상태 확인 · 단추 글자 · 확인 창만 더한다.
(function () {
  var $ = function (id) { return document.getElementById(id); };

  // 만드는 중: 3초마다 묻고 끝나면 화면을 새로 연다. 잠깐 끊겨도 계속 묻는다.
  var url = document.querySelector('.qai').getAttribute('data-status');
  if (url) (function ask() {
    setTimeout(function () {
      fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' })
        .then(function (r) { return r.redirected || !r.ok ? null : r.json(); })
        .then(function (s) { if (s && !s.running) location.reload(); else ask(); }, ask);
    }, 3000);
  })();

  var again = document.querySelector('form[data-again]');
  if (again) again.addEventListener('submit', function (e) {
    if (!confirm('지금 문제를 지우고 새로 만들까요? AI 비용이 한 번 더 들어요.')) e.preventDefault();
  });

  var form = $('qaiForm');
  if (form) {
    var go = $('qaiGo'), dlg = $('qaiDlg');
    var picked = function () { return form.querySelector('input[name=item]:checked'); };
    var draw = function () {
      var p = picked();
      go.disabled = !p;
      go.textContent = p ? (+p.value + 1) + '번 문제로 등록' : '문제를 골라 주세요';
      if (dlg && p) $('qaiNew').textContent = p.closest('.qai-q').querySelector('.qai-qq').textContent;
    };
    form.addEventListener('change', draw);
    draw();
    if (dlg) {
      go.addEventListener('click', function (e) { e.preventDefault(); dlg.showModal(); });
      $('qaiNo').addEventListener('click', function () { dlg.close(); });
      if (form.getAttribute('data-ask') && picked()) dlg.showModal();
    }
    form.addEventListener('submit', function (e) {   // 두 번 눌러도 한 번만 보낸다
      if (form.getAttribute('data-sent')) { e.preventDefault(); return; }
      form.setAttribute('data-sent', '1');
    });
    window.addEventListener('pageshow', function () { form.removeAttribute('data-sent'); draw(); });
  }

  var reset = $('qaiReset');
  if (reset) reset.addEventListener('click', function () { $('qaiPrompt').value = $('qaiDefault').content.textContent; });
})();
