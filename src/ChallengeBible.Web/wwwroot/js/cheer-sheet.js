// 응원 쓰기 아래 창(ADR 0154 확정 시안 ③): 목록의 [응원하기]를 누르면 화면을 넘기지 않고 아래에서 쓰기 창이 올라온다.
// 스크립트가 없으면 예전처럼 /{slug}/cheer 화면으로 간다(같은 서버 응답의 .chr-bd 를 창에 담는다).
(() => {
  const isCheer = f => f instanceof HTMLFormElement && /\/cheer$/.test(new URL(f.action, location.href).pathname);
  let box = null, sent = false;
  const count = root => root.querySelectorAll('.chr-ta').forEach(ta => {
    const out = ta.parentElement.querySelector('[data-chr-cnt]');
    if (!out) return;
    const fmt = n => n.toLocaleString('ko-KR');
    const up = () => { out.textContent = fmt(ta.value.length) + ' / ' + fmt(+ta.maxLength || 1000); };
    ta.addEventListener('input', up); up();
  });
  count(document);
  const close = () => {
    if (!box) return;
    box.remove(); box = null; document.body.style.overflow = '';
    if (sent) location.reload();
  };
  const show = html => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const bd = doc.querySelector('.chr-bd');
    if (!bd) return false;
    const css = doc.querySelector('link[href*="cheer"]');   // 목록 화면에 응원 쓰기 모양(cheer.css)이 없으면 가져온다
    if (css && !document.querySelector('link[href*="/css/cheer"]')) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: css.getAttribute('href') }));
    if (!box) {
      box = document.createElement('div');
      box.className = 'chs';
      box.innerHTML = '<div class="chs-dim" data-chs-close></div><div class="chs-sheet" role="dialog" aria-modal="true" aria-label="응원하기"><div class="chs-grab" aria-hidden="true"></div><div class="chs-in"></div></div>';
      document.body.appendChild(box);
      document.body.style.overflow = 'hidden';
    }
    const inner = box.querySelector('.chs-in');
    inner.innerHTML = bd.innerHTML;
    if (inner.querySelector('.chr-done')) sent = true;
    count(inner);
    (inner.querySelector('.chr-ta') || inner.querySelector('.chr-btn'))?.focus();
    return true;
  };
  const post = async f => {
    if (f.dataset.busy) return;   // 빠르게 두 번 눌러도 한 번만 보낸다
    f.dataset.busy = '1';
    try {
      const r = await fetch(f.action, { method: 'POST', body: new FormData(f), credentials: 'same-origin' });
      if (!r.ok || !show(await r.text())) { close(); f.submit(); }
    } finally { delete f.dataset.busy; }
  };
  document.addEventListener('submit', e => {
    const f = e.target;
    if (!isCheer(f) || f.closest('.chr')) return;   // 응원 쓰기 화면 자체는 그대로
    e.preventDefault();
    if (e.submitter?.name) { const h = document.createElement('input'); h.type = 'hidden'; h.name = e.submitter.name; h.value = e.submitter.value; f.appendChild(h); }
    post(f).catch(() => f.submit());
  });
  document.addEventListener('click', e => {
    if (!box) return;
    const a = e.target.closest('[data-chs-close], .chs-in a.chr-btn');
    if (a) { e.preventDefault(); close(); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();
