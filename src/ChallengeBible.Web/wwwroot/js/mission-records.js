// 성경미션 기록 관리(R-422): 고른 개수와 빠질 점수를 버튼에 바로 보여 주고, 고른 것이 없으면 버튼을 막는다
(() => {
  const f = document.querySelector('[data-records]');
  if (!f) return;
  const go = f.querySelector('[data-go]');
  const sync = () => {
    const on = [...f.querySelectorAll('[name=pick]:checked')];
    go.disabled = on.length === 0;
    go.textContent = on.length === 0 ? '지울 미션을 골라 주세요' : `고른 기록 ${on.length}개 삭제, ${on.reduce((n, x) => n + Number(x.dataset.points), 0)}점 빠짐`;
  };
  f.addEventListener('change', sync);
  window.addEventListener('pageshow', sync);   // 뒤로 가기로 돌아왔을 때
  sync();
})();
