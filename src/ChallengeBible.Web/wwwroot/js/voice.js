/* 음성 만들기: 줄마다(텍스트 + 출력 파일명) 동시에 요청하고, 줄별 내려받기 + zip 한 번에 받기. 최대 줄 수는 data-max */
(function () {
  var form = document.getElementById('vc-form'); if (!form) return;
  var rowsEl = document.getElementById('vc-rows'), tpl = document.getElementById('vc-tpl'), addBtn = document.getElementById('vc-add'),
      countEl = document.getElementById('vc-count'), errEl = document.getElementById('vc-err'), runBtn = document.getElementById('vc-run'), zipEl = document.getElementById('vc-zip');
  var max = parseInt(form.dataset.max, 10) || 10, url = form.dataset.url, running = false, blobs = [], acts = '';   // acts: 올린 엑셀에서 찾은 막(압축 파일 이름용)

  function rows() { return Array.prototype.slice.call(rowsEl.children); }
  function refresh() {
    rows().forEach(function (r, i) { r.querySelector('.vc-no').textContent = i + 1; r.querySelector('.vc-x').hidden = rows().length === 1; });
    countEl.textContent = rows().length + ' / ' + max + '개'; addBtn.disabled = rows().length >= max;
    runBtn.textContent = '모두 만들기 (' + filled().length + '개)';
  }
  function filled() { return rows().filter(function (r) { return r.querySelector('.vc-t').value.trim() || r.querySelector('.vc-n').value.trim(); }); }
  function addRow() { if (rows().length >= max) return; rowsEl.appendChild(tpl.content.firstElementChild.cloneNode(true)); refresh(); }
  function showErr(m) { errEl.textContent = m || ''; errEl.hidden = !m; }
  function setSt(r, html, cls) { var s = r.querySelector('.vc-st'); s.className = 'vc-st' + (cls ? ' ' + cls : ''); s.textContent = ''; if (typeof html === 'string') s.textContent = html; else s.appendChild(html); }

  addBtn.addEventListener('click', addRow);
  rowsEl.addEventListener('click', function (e) { var x = e.target.closest('.vc-x'); if (x && !running && rows().length > 1) { x.closest('.vc-row').remove(); refresh(); } });
  rowsEl.addEventListener('input', refresh);

  function extOf(type) { return /mpeg/.test(type) ? 'mp3' : /wav/.test(type) ? 'wav' : form.dataset.ext; }
  var bad = /[\\/:*?"<>|\u0000-\u001f]/;
  function cleanName(n) { n = n.trim().replace(/\.(mp3|wav)$/i, '').trim(); return (!n || n.length > 50 || /^\./.test(n) || /\.$/.test(n) || bad.test(n)) ? null : n; }

  /* 진행 막대: 「3 / 5 완료」 → 끝나면 「모두 끝났어요 · 성공 · 실패」. 실패한 줄만 다시 만들 수 있다 */
  var progEl = document.getElementById('vc-prog'), progTxt = document.getElementById('vc-prog-txt'), progBar = document.getElementById('vc-prog-bar'), retryBtn = document.getElementById('vc-retry');
  var okMap = new Map(), failed = new Set(), total = 0, lastJobs = [], token = '';
  function bump(finished) {
    var ok = okMap.size, bad = failed.size, done = ok + bad;
    progEl.hidden = false; progEl.classList.toggle('done', finished && !bad); progEl.classList.toggle('warn', finished && bad > 0);
    progBar.style.width = (total ? Math.round(done * 100 / total) : 0) + '%';
    progTxt.textContent = finished ? (bad ? '끝났어요 · 성공 ' + ok + ' · 실패 ' + bad : '✓ 모두 끝났어요 · 성공 ' + ok) : done + ' / ' + total + ' 완료' + (bad ? ' · 실패 ' + bad : '');
    retryBtn.hidden = !(finished && bad > 0);
  }
  function collect() {   // 입력을 검사해 줄 목록을 만든다. 문제가 있으면 null
    var list = filled(); if (!list.length) { showErr('텍스트와 파일명을 입력해 주세요.'); return null; }
    var seen = {}, jobs = [];
    for (var i = 0; i < list.length; i++) {
      var r = list[i], t = r.querySelector('.vc-t').value.trim(), n = cleanName(r.querySelector('.vc-n').value), no = rows().indexOf(r) + 1;
      if (!t) { showErr(no + '번 줄의 텍스트가 비었어요.'); return null; }
      if (!n) { showErr(no + '번 줄의 파일명이 비었거나 쓸 수 없는 글자가 있어요.'); return null; }
      if (seen[n.toLowerCase()]) { showErr('파일명이 겹쳐요: ' + n); return null; }
      seen[n.toLowerCase()] = 1; jobs.push({ row: r, text: t, name: n });
    }
    return jobs;
  }
  function start(jobs, fresh) {
    running = true; upBtn.disabled = true; runBtn.disabled = true; retryBtn.disabled = true; addBtn.disabled = true; zipEl.hidden = true;
    if (fresh) { okMap.clear(); failed.clear(); lastJobs = jobs; total = jobs.length; blobs.forEach(function (b) { URL.revokeObjectURL(b); }); blobs = []; }
    token = form.querySelector('input[name="__RequestVerificationToken"]').value;
    jobs.forEach(function (j) { failed.delete(j.row); j.row.classList.add('wait'); setSt(j.row, '', 'wait'); });
    bump(false);
    runQueue(jobs, token).then(function () {
      /* 음성이 하나라도 만들어지면 새로고침 전까지 「모두 만들기」는 잠그고 내려받기만(2026-12-22 사용자). 모두 실패하면 그대로 켠다 */
      var files = lastJobs.map(function (j) { return okMap.get(j.row); }).filter(Boolean);
      if (files.length) buildZip(files).then(function (z) { var u = URL.createObjectURL(z); blobs.push(u); zipEl.href = u; zipEl.download = zipName(files); zipEl.hidden = false; });
      running = false; runBtn.disabled = okMap.size > 0; upBtn.disabled = okMap.size > 0; retryBtn.disabled = false; refresh(); bump(true);
    });
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault(); if (running) return; showErr('');
    var jobs = collect(); if (jobs) start(jobs, true);
  });
  retryBtn.addEventListener('click', function () {   // 실패한 줄만, 지금 적힌 내용으로 다시
    if (running) return; showErr('');
    var all = collect(); if (!all) return;
    var again = all.filter(function (j) { return failed.has(j.row); });
    lastJobs = all; total = all.length;
    if (again.length) start(again, false);
  });
  /* 엑셀 올리기: 파일명 · 대사 엑셀을 읽어 칸을 늘리고 자동으로 채운다(서버는 읽기만 하고 저장하지 않는다) */
  var upBtn = document.getElementById('vc-up'), fileEl = document.getElementById('vc-file'), xlMsg = document.getElementById('vc-xl-msg');
  function xlNote(m, bad) { xlMsg.textContent = m || ''; xlMsg.hidden = !m; xlMsg.classList.toggle('er', !!bad); }
  upBtn.addEventListener('click', function () { if (!running) fileEl.click(); });
  fileEl.addEventListener('change', function () {
    var f = fileEl.files[0]; if (!f || running) return; showErr(''); xlNote('');
    if (filled().length && !confirm('지금 입력한 내용은 지워지고 엑셀 내용으로 바뀌어요. 계속할까요?')) { fileEl.value = ''; return; }
    var fd = new FormData(); fd.append('file', f); fd.append('__RequestVerificationToken', form.querySelector('input[name="__RequestVerificationToken"]').value);
    upBtn.disabled = true; upBtn.textContent = '읽는 중…';
    fetch(form.dataset.sheet, { method: 'POST', body: fd, credentials: 'same-origin' })
      .then(function (res) { return res.json().catch(function () { return {}; }).then(function (d) { if (!res.ok) throw new Error(d.error || '엑셀을 읽지 못했어요(오류 ' + res.status + ').'); return d; }); })
      .then(function (d) {
        rowsEl.textContent = ''; acts = d.acts || ''; okMap.clear(); failed.clear(); lastJobs = []; total = 0; progEl.hidden = true; zipEl.hidden = true;
        d.rows.forEach(function (r) { addRow(); var row = rowsEl.lastElementChild; row.querySelector('.vc-n').value = r.name; row.querySelector('.vc-t').value = r.text; });
        refresh(); xlNote('✓ ' + d.rows.length + '줄을 채웠어요. 확인하고 「모두 만들기」를 눌러 주세요.' + (d.note ? ' ' + d.note : ''));
      })
      .catch(function (err) { xlNote('✕ ' + err.message, true); })
      .then(function () { upBtn.disabled = false; upBtn.textContent = '엑셀 올리기'; fileEl.value = ''; });
  });

  /* 한 줄 입력: 엔터는 텍스트 → 파일명 → 다음 줄(마지막이면 줄 추가)로 옮긴다. 보내지는 않는다 */
  rowsEl.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.isComposing) return;
    var el = e.target; if (!el.classList || !(el.classList.contains('vc-t') || el.classList.contains('vc-n'))) return;
    e.preventDefault();
    if (el.classList.contains('vc-t')) return el.closest('.vc-row').querySelector('.vc-n').focus();
    var row = el.closest('.vc-row'), nx = row.nextElementSibling;
    if (!nx && rows().length < max) { addRow(); nx = row.nextElementSibling; }
    if (nx) nx.querySelector('.vc-t').focus();
  });

  /* 서버(Typecast)가 바쁘지 않게: 동시에 conc 개만, 시작 사이에 gap 밀리초, 429 면 기다렸다 다시(최대 tries 번). 기다리는 줄은 대기 카드로 보인다 */
  var conc = parseInt(form.dataset.conc, 10) || 2, gap = parseInt(form.dataset.gap, 10) || 1500, retryMs = parseInt(form.dataset.retry, 10) || 6000, tries = parseInt(form.dataset.tries, 10) || 4;
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function setWait(j, text) { j.row.classList.add('wait'); setSt(j.row, text, 'wait'); }
  function setRun(j, text) { j.row.classList.remove('wait'); setSt(j.row, text); }
  function runQueue(jobs, token) {
    var next = 0, lastStart = 0, results = [];
    function showQueue() { for (var k = next; k < jobs.length; k++) setWait(jobs[k], '⏳ 대기 중 · 앞에 ' + (k - next) + '개'); }
    function one(j) {
      var attempt = 0;
      function go() {
        attempt++; setRun(j, attempt === 1 ? '… 만드는 중' : '… 다시 만드는 중 (' + attempt + '/' + tries + ')');
        var body = new URLSearchParams({ text: j.text, name: j.name, __RequestVerificationToken: token });
        return fetch(url, { method: 'POST', body: body, credentials: 'same-origin' }).then(function (res) {
          if (res.status === 429 && attempt < tries) return pause(attempt * retryMs).then(go);
          if (!res.ok) return res.json().catch(function () { return {}; }).then(function (d) { throw new Error(d.error || '만들지 못했어요(오류 ' + res.status + ').'); });
          return res.blob().then(function (b) {
            var model = (res.headers.get('X-Voice-Model') || '').replace(/[\\\/:*?"<>|\u0000-\u001f]/g, '');
            var file = j.name + (model ? '_' + model : '') + '.' + extOf(res.headers.get('Content-Type') || ''), link = document.createElement('a');
            link.href = URL.createObjectURL(b); blobs.push(link.href); link.download = file; link.textContent = '내려받기 · ' + file;
            setSt(j.row, link, 'ok'); j.row.classList.remove('wait'); var made = { name: file, blob: b, model: model }; okMap.set(j.row, made); failed.delete(j.row); bump(false); return made;
          });
        });
      }
      function pause(ms) {   // 서버가 몰렸다고 하면 숫자를 세며 쉰다
        var left = Math.ceil(ms / 1000), end = Date.now() + ms;
        function tick() { var s = Math.ceil((end - Date.now()) / 1000); if (s <= 0) return Promise.resolve(); setWait(j, '⏳ 서버가 바빠요 · ' + s + '초 뒤 다시 보내요 (' + attempt + '/' + (tries - 1) + ')'); return sleep(Math.min(1000, end - Date.now())).then(tick); }
        return tick();
      }
      return go().catch(function (err) { setRun(j, ''); setSt(j.row, '✕ ' + (err.message || '만들지 못했어요.'), 'er'); okMap.delete(j.row); failed.add(j.row); bump(false); return null; });
    }
    function worker() {
      var j = jobs[next]; if (!j) return Promise.resolve();
      var idx = next++, wait = Math.max(0, lastStart + gap - Date.now()); lastStart = Date.now() + wait; showQueue();
      return sleep(wait).then(function () { return one(j); }).then(function (r) { results[idx] = r; return worker(); });
    }
    showQueue();
    var ws = []; for (var w = 0; w < Math.min(conc, jobs.length); w++) ws.push(worker());
    return Promise.all(ws).then(function () { return results; });
  }

  /* TTS_목소리한글명_모델_막_월일_시분.zip (모르는 칸은 뺀다, 파일명에 못 쓰는 글자는 뺀다). 모델은 실제로 만든 것, 섞이면 + 로 잇는다 */
  function zipName(files) {
    var models = [];
    files.forEach(function (f) { f.model.split('+').forEach(function (m) { if (m && models.indexOf(m) < 0) models.push(m); }); });
    models.sort().reverse();
    var d = new Date(), p = function (n) { return ('0' + n).slice(-2); },
        t = p(d.getMonth() + 1) + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes()),
        who = ((form && form.dataset.who) || '').replace(/[\\\/:*?"<>|\u0000-\u001f]/g, '').trim();
    return 'TTS_' + (who ? who + '_' : '') + (models.length ? models.join('+') + '_' : '') + (acts ? acts + '_' : '') + t + '.zip';
  }
  function stamp() { var d = new Date(), p = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()); }

  /* 압축 없이 묶기만 하는 zip(음성 파일은 이미 압축돼 있다) */
  var crcT = (function () { var t = [], c, n, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = crcT[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function buildZip(files) {
    return Promise.all(files.map(function (f) { return f.blob.arrayBuffer().then(function (b) { return { name: new TextEncoder().encode(f.name), data: new Uint8Array(b) }; }); })).then(function (fs) {
      var parts = [], central = [], offset = 0;
      function u16(n) { return new Uint8Array([n & 255, (n >>> 8) & 255]); }
      function u32(n) { return new Uint8Array([n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255]); }
      fs.forEach(function (f) {
        var crc = crc32(f.data), head = [u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(f.data.length), u32(f.data.length), u16(f.name.length), u16(0), f.name];
        central.push([u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(f.data.length), u32(f.data.length), u16(f.name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset), f.name]);
        head.forEach(function (p) { parts.push(p); offset += p.length; }); parts.push(f.data); offset += f.data.length;
      });
      var cdStart = offset, cdSize = 0;
      central.forEach(function (c) { c.forEach(function (p) { parts.push(p); cdSize += p.length; }); });
      [u32(0x06054b50), u16(0), u16(0), u16(fs.length), u16(fs.length), u32(cdSize), u32(cdStart), u16(0)].forEach(function (p) { parts.push(p); });
      return new Blob(parts, { type: 'application/zip' });
    });
  }

  addRow();
})();
