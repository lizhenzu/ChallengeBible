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
    // v7: 확대된 폰(통독 · 필사)이 화면 위아래에서 잘리지 않게, 매 프레임 폰이 든 겹을 위아래로 밀어 줌
    if (/^c1[34]n_mt$/.test(window.SCENE)) {
      const ph = [...S.querySelectorAll('div')].find(d => d.style.width === '390px' && d.style.height === '845px'), G = ph && ph.parentElement;
      // 확대(폰 높이가 커짐)될수록 위아래 여백이 같아지는 자리로
      if (G) { const fit = () => { G.style.translate = 'none'; const c = ph.getBoundingClientRect(), w = Math.min(1, Math.max(0, (c.height - 790) / 150)), d = (1080 - c.top - c.bottom) / 2 * w;
          if (d) G.style.translate = '0px ' + d / .83 + 'px'; };   // 0.83 = 80% 와 카메라 확대
        const prev = master.eventCallback('onUpdate'); master.eventCallback('onUpdate', () => { if (prev) prev(); fit(); }); }
    }
  };
})();
