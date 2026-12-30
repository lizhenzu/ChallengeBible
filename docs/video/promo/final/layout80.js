// v6(2026-12-30 사용자): 화면 내용을 80%로 줄여 가운데에 두고, 왼쪽 위 제목 · 오른쪽 위 표시 · 오른쪽 아래 교회 이름은 구석 그대로. &l80=1 일 때만.
(() => {
  if (!/[?&]l80=1/.test(location.search)) return;
  const orig = BUILDERS[window.SCENE]; if (!orig) return;
  BUILDERS[window.SCENE] = (tl, T) => {
    orig(tl, T);
    const S = document.getElementById('stage');
    const tags = [...S.querySelectorAll('div')].filter(d => d.style.zIndex === '80' && (d.style.top === '52px' || d.style.top === '64px' || d.textContent.startsWith('잠실새내')));
    const ov = document.createElement('div'); ov.id = 'ov'; Object.assign(ov.style, { position: 'absolute', left: S.offsetLeft + 'px', top: S.offsetTop + 'px', width: '1920px', height: '1080px', zIndex: 200, pointerEvents: 'none' }); document.body.appendChild(ov); tags.forEach(d => ov.appendChild(d));
    document.body.style.background = BG_STD;   // 장면 코드가 뒤에서 배경을 다시 칠해도 가장자리 경계가 안 생기게 규칙으로 투명 처리
    const st = document.createElement('style'); st.textContent = '#stage{background:transparent!important;overflow:visible!important}html,body{overflow:hidden!important}'; document.head.appendChild(st);
    S.style.transformOrigin = '960px 580px'; S.style.scale = '0.8';
  };
})();
