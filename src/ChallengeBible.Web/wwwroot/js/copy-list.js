// 도전!!!성경필사 구약/신약 필사: 「이미 필사한 장 표시하기」(R-309). 표시 모드에서 장 번호를 누르면 그 장의 모든 절을 필사함으로 표시 · 취소한다.
(() => {
  const panel = document.querySelector('.rl-panel[data-book]');
  if (!panel) return;
  const token = document.querySelector('input[name="__RequestVerificationToken"]')?.value ?? '';
  const toast = document.getElementById('toast');
  let tt;
  const say = (msg) => { if (!toast) return; toast.textContent = msg; toast.hidden = false; clearTimeout(tt); tt = setTimeout(() => (toast.hidden = true), 2600); };
  const wait = (b, on) => { b.disabled = on; b.classList.toggle('wait', on); b.setAttribute('aria-busy', String(on)); };
  const book = panel.dataset.book;
  const unit = book === '19' ? '편' : '장';
  const count = panel.querySelector('[data-panel-count]');
  const total = panel.querySelectorAll('.ch').length;
  const post = async (chapter, on) => {
    const body = new URLSearchParams({ __RequestVerificationToken: token, book, chapter, on: String(on) });
    const res = await fetch('?handler=Mark', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
    return { ok: res.ok, json: await res.json().catch(() => ({})) };
  };
  panel.addEventListener('click', async (e) => {
    const b = e.target.closest('button.ch');
    if (!b || b.disabled) return;
    const on = b.getAttribute('aria-pressed') !== 'true';
    wait(b, true);
    const job = post(b.dataset.ch, on);
    const { ok, json } = window.cbWait
      ? await window.cbWait.during(on ? '필사함으로 표시하고 있어요' : '필사함 표시를 취소하고 있어요', job)
      : await job;
    window.cbWait?.hide();
    wait(b, false);
    if (!ok || !json.ok) { say('잠시 뒤에 다시 해 주세요.'); return; }
    b.setAttribute('aria-pressed', String(on));
    b.classList.toggle('done', on);
    const n = panel.querySelectorAll('.ch.done').length;
    const pct = Math.floor(n * 100 / total);
    if (count) count.textContent = `${n} / ${total}${unit} · ${pct}%`;
    const bar = panel.querySelector('[data-panel-bar]'); if (bar) bar.style.width = pct + '%';
    const cell = document.querySelector('.rh-books > a.sel .c'); if (cell) cell.textContent = `${n}/${total}`;
    say(json.newlyDone ? '성경을 다 필사했어요! 필사홈에서 선물을 확인해 보세요' : on ? `${b.dataset.ch}${unit}을 필사함으로 표시했어요` : `${b.dataset.ch}${unit} 표시를 뺐어요`);
  });
})();
