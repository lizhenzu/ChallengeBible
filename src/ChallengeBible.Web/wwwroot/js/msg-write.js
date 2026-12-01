// 쪽지 쓰기(2026-12-01 시안): 글자 수 · 이름 찾기 자동 검색(2글자 이상 + 마지막 입력 뒤 2초) · 부서 명단 부서 바꾸기 · 단체쪽지 부서 체크(N개 부서 · M명)
(() => {
  const form = document.getElementById('ms-w');
  if (!form) return;
  const body = form.querySelector('[data-ms-body]');
  const n = form.querySelector('[data-ms-n]');
  if (body && n) { const f = () => n.textContent = body.value.length.toLocaleString('ko-KR'); body.addEventListener('input', f); f(); }

  const box = form.querySelector('[data-mt-res]');
  const q = form.querySelector('[data-mt-q]');
  const spin = form.querySelector('[data-mt-spin]');
  const wait = form.querySelector('[data-mt-wait]');
  if (q && box) {
    let t = 0, seq = 0;
    const hint = '<p class="mt-hint" data-mt-hint>2글자 이상 입력하면 2초 뒤 자동으로 찾아요</p>';
    const run = async (v) => {
      const my = ++seq;
      try {
        const r = await fetch('/messages/write?handler=Find&q=' + encodeURIComponent(v), { credentials: 'same-origin' });
        if (my !== seq) return;
        box.innerHTML = await r.text();
      } catch { if (my === seq) box.innerHTML = hint; }
      if (my === seq) { spin.hidden = true; wait.hidden = true; box.hidden = false; }
    };
    q.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
    q.addEventListener('input', () => {
      clearTimeout(t); seq++;
      const v = q.value.trim();
      spin.hidden = true; wait.hidden = true; box.hidden = false;
      if (v.replace(/\s/g, '').length < 2) { box.innerHTML = hint; return; }
      box.hidden = true; spin.hidden = false; wait.hidden = false;   // 칠 때마다 2초를 다시 센다
      t = setTimeout(() => run(v), 2000);
    });
  }

  const rd = form.querySelector('[data-mt-rd]');
  if (rd && box) rd.addEventListener('change', async () => { box.innerHTML = await (await fetch('/messages/write?handler=Roster&rd=' + rd.value, { credentials: 'same-origin' })).text(); });

  const depts = form.querySelector('[data-mt-depts]');
  if (depts) {
    const all = depts.querySelector('[data-mt-all]');
    const items = [...depts.querySelectorAll('input[name="Tids"]')];
    const line = form.querySelector('[data-mt-count]');
    const err = form.querySelector('[data-mt-deptErr]');
    const send = form.querySelector('[data-ms-send]');
    let seq = 0;
    const sync = async () => {
      const ids = items.filter(i => i.checked).map(i => i.value);
      if (all) all.checked = ids.length === items.length && items.length > 0;
      send.disabled = ids.length === 0; send.classList.toggle('off', ids.length === 0);
      if (err) err.hidden = ids.length > 0;
      if (line) line.hidden = ids.length === 0;
      if (ids.length === 0) return;
      const my = ++seq;
      const p = new URLSearchParams({ handler: 'Count' }); ids.forEach(i => p.append('tids', i));
      try { const { n: c } = await (await fetch('/messages/write?' + p, { credentials: 'same-origin' })).json(); if (my === seq) line.textContent = `${ids.length}개 부서 · ${c.toLocaleString('ko-KR')}명에게 가요`; } catch { /* 안내만 못 바꿈 */ }
    };
    if (all) all.addEventListener('change', () => { items.forEach(i => i.checked = all.checked); sync(); });
    items.forEach(i => i.addEventListener('change', sync));
    sync();
  }
})();
