// 참여자 현황(필사 · 통독 공통): 구분 거르기 · 정렬 · 보기(리스트/격자)를 서로 독립으로, 함께 적용한다(확정 시안 2026-11-28).
// 서버가 처음 모양(전체 · 진도율 높은 순 · 리스트)을 이미 그려 두므로 스크립트가 없어도 보인다. 순위는 「진도율 높은 순」일 때만, 걸러진 목록 안에서 매긴다.
(() => {
  const root = document.querySelector('[data-cb]');
  if (!root) return;
  const list = root.querySelector('[data-cb-list]'), grid = root.querySelector('[data-cb-grid]');
  const hint = root.querySelector('[data-cb-hint]'), empty = root.querySelector('[data-cb-empty]');
  const state = { role: '전체', sort: 'progress', view: 'list' };
  const HINTS = { progress: '진도율이 높은 순서예요.', recent: root.dataset.hintRecent };
  const num = (el, k) => Number(el.dataset[k]);
  const cmp = {
    progress: (a, b) => num(b, 'total') - num(a, 'total') || num(a, 'i') - num(b, 'i'),
    recent: (a, b) => num(a, 'ago') - num(b, 'ago') || num(b, 'total') - num(a, 'total') || num(a, 'i') - num(b, 'i'),
  };

  function apply() {
    let shown = 0;
    for (const box of [list, grid]) {
      const items = [...box.children].sort(cmp[state.sort]);
      let rank = 0;
      for (const li of items) {
        const on = state.role === '전체' || li.dataset.kind === state.role;
        li.hidden = !on;
        if (on) rank++;
        li.querySelector('.cb-rank').textContent = on && state.sort === 'progress' ? rank + '위' : '';
        box.appendChild(li);
      }
      shown = rank;
    }
    list.hidden = state.view !== 'list';
    grid.hidden = state.view !== 'grid';
    hint.textContent = HINTS[state.sort];
    if (empty) { if (list.children.length > 0) empty.textContent = '해당하는 사람이 없어요.'; empty.hidden = shown > 0; }
    for (const [attr, key] of [['data-role', 'role'], ['data-sort', 'sort'], ['data-view', 'view']])
      root.querySelectorAll(`[${attr}]`).forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute(attr) === state[key])));
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-role], button[data-sort], button[data-view]');
    if (!b) return;
    if (b.dataset.role) state.role = b.dataset.role;
    if (b.dataset.sort) state.sort = b.dataset.sort;
    if (b.dataset.view) state.view = b.dataset.view;
    apply();
  });
})();
