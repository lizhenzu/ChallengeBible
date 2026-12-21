// 이관 명단 로그인(임시, ADR 0156): 이름 · 아이디 찾기 + 부서 칩
(() => {
  const s = document.querySelector('[data-il]');
  if (!s) return;
  const q = s.querySelector('[data-il-q]');
  const none = s.querySelector('[data-il-none]');
  const rows = [...s.querySelectorAll('[data-il-dept]')];
  const chips = [...s.querySelectorAll('[data-il-d]')];
  let dept = '';
  const show = () => {
    const t = (q.value || '').trim().toLowerCase();
    let n = 0;
    rows.forEach(r => { const ok = (!dept || r.dataset.ilDept === dept) && (!t || r.dataset.ilText.includes(t)); r.hidden = !ok; if (ok) n++; });
    none.hidden = n > 0;
  };
  q.addEventListener('input', show);
  q.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
  chips.forEach(c => c.addEventListener('click', () => {
    dept = c.dataset.ilD; chips.forEach(x => x.classList.toggle('on', x === c)); show();
  }));
})();
