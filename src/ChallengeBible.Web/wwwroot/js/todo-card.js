// 오늘 할 일 카드(확정 시안 K2): 「기록 전체 보기 ▾」 ↔ 「기록 접기 ▴」 — 누르면 세로 타임라인을 펼치고 닫는다.
(() => {
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tn-more]');
    if (!b) return;
    const box = document.getElementById(b.getAttribute('aria-controls'));
    if (!box) return;
    const open = box.hidden;   // 닫혀 있으면 연다
    box.hidden = !open;
    b.setAttribute('aria-expanded', String(open));
    b.textContent = open ? b.dataset.open : b.dataset.shut;
  });
})();
