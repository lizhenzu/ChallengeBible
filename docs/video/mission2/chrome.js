// 제1·2·3막 공통 틀(2026-12-12 결정 1~6): 왼쪽 위 「도전!!!성경말씀」 · 오른쪽 위 큰 맥 키워드(작은 회색) · 오른쪽 아래 교회 이름(홍보 영상 churchTag 와 같은 글꼴).
// 장면이 접혀도 사라지지 않게 #W 바깥(body)에 둔다. 사용: <script src="chrome.js" data-kw="시작 준비"></script> — 키워드를 바꿀 때는 kwAt(시각, '말씀').
(function () {
  const me = document.currentScript, kw0 = me.getAttribute('data-kw') || '';
  const mk = (css, html, id) => { const d = document.createElement('div'); if (id) d.id = id; d.style.cssText = 'position:absolute;z-index:95;pointer-events:none;white-space:nowrap;font-family:Pre,Pretendard,sans-serif;' + css; d.innerHTML = html; document.body.appendChild(d); return d; };
  const bang = '<i style="font-style:normal;color:#10B981">!</i><i style="font-style:normal;color:#3B82F6">!</i><i style="font-style:normal;color:#EC4899">!</i>';
  mk('left:48px;top:30px;font-weight:900;font-size:38px;letter-spacing:-.03em;color:#fff', '도전' + bang + '성경말씀', 'CH_brand');
  // 2026-12-30 v8: 오른쪽 아래에는 「잠실새내교회」만. 가운데에 교회 이름이 있는 마지막 화면(scenes4 s=2)에는 두지 않는다
  if (!(/scenes4\.html/.test(location.pathname) && /[?&]s=2(&|$)/.test(location.search)))
    mk('right:29px;bottom:28px;font-weight:600;font-size:22px;letter-spacing:1px;color:rgba(255,255,255,.5)', '잠실새내교회', 'CH_church');
  let k = mk('right:60px;top:38px;font-weight:700;font-size:30px;color:#94A3B8', kw0, 'CH_kw');
  const kwCss = 'right:60px;top:38px;font-weight:700;font-size:30px;color:#94A3B8';
  // 키워드는 큰 맥이 바뀔 때만 바뀐다. 2026-12-12 검수 결정: 사라졌다 나타나지 않고, 앞 글자는 위로 밀려 나가며 새 글자가 같은 자리에서 올라온다(항상 글자가 보임).
  window.kwAt = (t, text) => { const m = window.master; if (!m) return;
    const old = k, nw = mk(kwCss, text, 'CH_kw' + Math.round(t * 100)); k = nw;
    m.to(old, { opacity: 0, y: -30, duration: .22, ease: 'power2.in' }, t - .05);   // 옛 글자가 먼저 빨리 나가고
    m.fromTo(nw, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .4, ease: 'power2.out', immediateRender: true }, t + .12); };   // 새 글자가 그 뒤에 올라온다(두 글자가 겹쳐 읽기 어려운 순간 없게)
  // 영상 맨 끝에서 대표 문구 · 키워드 · 교회 이름이 함께 사라진다(제4막, 2026-12-12 검수 결정). 사용: chromeEnd(시작 시각, 길이)
  window.chromeEnd = (t, d = .5) => { const m = window.master; if (!m) return;
    m.to([document.getElementById('CH_church') ? '#CH_church' : '#CH_brand', '#CH_brand', k], { opacity: 0, duration: d, ease: 'power1.inOut' }, t); };
})();
