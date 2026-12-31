// 플랫폼 › 계정 찾기 › 성경미션 하루 기록 삭제(R-421): 고른 개수와 빠질 점수를 바로 보여 주고, 고른 것이 없으면 버튼을 막는다
(() => {
  const f = document.querySelector('[data-mday]');
  if (!f) return;
  const count = f.querySelector('[data-count]'), sum = f.querySelector('[data-sum]'), go = f.querySelector('[type=submit]');
  const sync = () => {
    const on = [...f.querySelectorAll('[name=pick]:checked')];
    count.textContent = `고른 미션 ${on.length}개`;
    sum.textContent = `${on.reduce((n, x) => n + Number(x.dataset.points), 0)}점 빠짐`;
    go.disabled = on.length === 0;
  };
  f.addEventListener('change', sync);
  window.addEventListener('pageshow', sync);   // 뒤로 가기로 돌아왔을 때
  sync();
})();
