// 본문 글자 크기(R-167, ADR 0162): 성경미션 · 성경통독 · 성경필사 · 365축복기도가 이 파일 하나를 같이 쓴다.
// 80% ~ 130%, 10%씩. 가운데 비율을 누르면 100%(= 본문 16px). 고른 비율은 이 기기에 하나만 기억해 네 곳이 같이 바뀐다.
(() => {
  const KEY = 'cb.fs.pct', MIN = 80, MAX = 130, STEP = 10, BASE = 100;
  const read = () => {
    try {
      const n = Number(localStorage.getItem(KEY) ?? BASE);
      return n >= MIN && n <= MAX && n % STEP === 0 ? n : BASE;
    } catch { return BASE; }
  };
  let now = BASE;
  const show = (n) => {
    now = n;
    document.documentElement.style.setProperty('--fs', String(n / 100));
    document.querySelectorAll('[data-fs="0"]').forEach((b) => { b.textContent = `${n}%`; });
  };
  document.querySelectorAll('[data-fs]').forEach((b) => b.addEventListener('click', () => {
    const v = Number(b.dataset.fs);
    show(v === 0 ? BASE : Math.max(MIN, Math.min(MAX, now + v * STEP)));
    try { localStorage.setItem(KEY, String(now)); } catch { /* 저장 못 해도 화면은 된다 */ }
  }));
  show(read());
  // 뒤로 가기로 되살아난 화면 · 다른 탭도 마지막에 고른 크기로 맞춘다
  window.addEventListener('pageshow', (e) => { if (e.persisted) show(read()); });
  window.addEventListener('storage', (e) => { if (e.key === KEY) show(read()); });
})();
