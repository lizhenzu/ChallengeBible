/* 음성 만들기: 줄마다(텍스트 + 출력 파일명) 동시에 요청하고, 줄별 내려받기 + zip 한 번에 받기. 최대 줄 수는 data-max */
(function () {
  var form = document.getElementById('vc-form'); if (!form) return;
  var rowsEl = document.getElementById('vc-rows'), tpl = document.getElementById('vc-tpl'), addBtn = document.getElementById('vc-add'),
      countEl = document.getElementById('vc-count'), errEl = document.getElementById('vc-err'), runBtn = document.getElementById('vc-run'), zipEl = document.getElementById('vc-zip');
  var max = parseInt(form.dataset.max, 10) || 10, url = form.dataset.url, running = false, blobs = [];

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

  form.addEventListener('submit', function (e) {
    e.preventDefault(); if (running) return; showErr(''); zipEl.hidden = true;
    var list = filled(); if (!list.length) return showErr('텍스트와 파일명을 입력해 주세요.');
    var seen = {}, jobs = [];
    for (var i = 0; i < list.length; i++) {
      var r = list[i], t = r.querySelector('.vc-t').value.trim(), n = cleanName(r.querySelector('.vc-n').value);
      if (!t) return showErr((rows().indexOf(r) + 1) + '번 줄의 텍스트가 비었어요.');
      if (!n) return showErr((rows().indexOf(r) + 1) + '번 줄의 파일명이 비었거나 쓸 수 없는 글자가 있어요.');
      if (seen[n.toLowerCase()]) return showErr('파일명이 겹쳐요: ' + n);
      seen[n.toLowerCase()] = 1; jobs.push({ row: r, text: t, name: n });
    }
    running = true; runBtn.disabled = true; addBtn.disabled = true; blobs.forEach(function (b) { URL.revokeObjectURL(b); }); blobs = [];
    var token = form.querySelector('input[name="__RequestVerificationToken"]').value;
    Promise.all(jobs.map(function (j) {
      setSt(j.row, '… 만드는 중');
      var body = new URLSearchParams({ text: j.text, name: j.name, __RequestVerificationToken: token });
      return fetch(url, { method: 'POST', body: body, credentials: 'same-origin' }).then(function (res) {
        if (!res.ok) return res.json().catch(function () { return {}; }).then(function (d) { throw new Error(d.error || '만들지 못했어요(오류 ' + res.status + ').'); });
        return res.blob().then(function (b) {
          var file = j.name + '.' + extOf(res.headers.get('Content-Type') || ''), link = document.createElement('a');
          link.href = URL.createObjectURL(b); blobs.push(link.href); link.download = file; link.textContent = '내려받기 · ' + file;
          setSt(j.row, link, 'ok'); return { name: file, blob: b };
        });
      }).catch(function (err) { setSt(j.row, '✕ ' + (err.message || '만들지 못했어요.'), 'er'); return null; });
    })).then(function (res) {
      res = res.filter(Boolean);
      if (res.length) buildZip(res).then(function (z) { var u = URL.createObjectURL(z); blobs.push(u); zipEl.href = u; zipEl.download = 'voice-' + stamp() + '.zip'; zipEl.hidden = false; });
      running = false; runBtn.disabled = false; refresh();
    });
  });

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
