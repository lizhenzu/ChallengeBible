// AI 퀴즈 출제 · AI 출제 설정(ADR 0164). 서버가 그린 화면에 상태 확인 · 단추 글자 · 확인 창만 더한다.
(function () {
  var $ = function (id) { return document.getElementById(id); };

  // 등록을 보냈으면 그 이동을 끊지 않고, 바꾸기 창을 읽는 중이면 닫힌 뒤에 새로 연다
  function fresh() {
    var f = $('qaiForm'), d = $('qaiDlg');
    if (f && f.getAttribute('data-sent')) return;
    if (d && d.open) { d.addEventListener('close', fresh, { once: true }); return; }
    location.reload();
  }

  // 만드는 중: 3초마다 묻고 끝나면 화면을 새로 연다. 잠깐 끊겨도 계속 묻는다.
  var url = document.querySelector('.qai').getAttribute('data-status');
  if (url) (function ask() {
    setTimeout(function () {
      fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' })
        .then(function (r) { return r.redirected || !r.ok ? null : r.json(); })
        .then(function (s) { if (s && !s.running) fresh(); else ask(); }, ask);
    }, 3000);
  })();

  var again = document.querySelector('form[data-again]');
  if (again) again.addEventListener('submit', function (e) {
    if (!confirm('만든 문제를 모두 지우고 첫 유형부터 다시 만들까요?')) e.preventDefault();
  });

  var form = $('qaiForm');
  if (form) {
    var go = $('qaiGo'), dlg = $('qaiDlg'), asked = form.getAttribute('data-ask');
    var saved = 'qai' + new URLSearchParams(location.search).get('date');   // 문제를 추가하는 동안에도 고른 문제를 기억한다
    var keep = function (v) { try { if (v === undefined) return sessionStorage.getItem(saved); sessionStorage.setItem(saved, v); } catch (e) { } };
    var picked = function () { return form.querySelector('input[name=item]:checked'); };
    var draw = function () {
      var p = picked();
      go.disabled = !p;
      go.textContent = p ? p.getAttribute('data-no') + '번 문제로 등록' : '문제를 골라 주세요';
      if (dlg && p) $('qaiNew').textContent = p.closest('.qai-q').querySelector('.qai-qq').textContent;
    };
    form.addEventListener('change', function () { var p = picked(); if (p) keep(p.value); draw(); });
    if (!picked()) form.querySelectorAll('input[name=item]').forEach(function (r) { if (r.value === keep()) r.checked = true; });
    draw();
    if (dlg) {
      go.addEventListener('click', function (e) { e.preventDefault(); dlg.showModal(); });
      $('qaiNo').addEventListener('click', function () { dlg.close(); });
      dlg.addEventListener('close', function () {   // 취소한 창이 새로 고침 뒤에 다시 열리지 않게
        if (asked) history.replaceState(null, '', location.href.replace(/&pick=[^&#]*/, ''));
      });
      if (asked && picked()) { picked().closest('.qai-q').scrollIntoView({ block: 'center' }); dlg.showModal(); }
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
