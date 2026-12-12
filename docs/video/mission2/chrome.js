// 제1·2·3막 공통 틀(2026-12-12 결정 1~6): 왼쪽 위 「도전!!!성경말씀」 · 오른쪽 위 큰 맥 키워드(작은 회색) · 오른쪽 아래 교회 이름(홍보 영상 churchTag 와 같은 글꼴).
// 장면이 접혀도 사라지지 않게 #W 바깥(body)에 둔다. 사용: <script src="chrome.js" data-kw="시작 준비"></script> — 키워드를 바꿀 때는 kwAt(시각, '말씀').
(function () {
  const me = document.currentScript, kw0 = me.getAttribute('data-kw') || '';
  const mk = (css, html, id) => { const d = document.createElement('div'); if (id) d.id = id; d.style.cssText = 'position:absolute;z-index:95;pointer-events:none;white-space:nowrap;font-family:Pre,Pretendard,sans-serif;' + css; d.innerHTML = html; document.body.appendChild(d); return d; };
  const bang = '<i style="font-style:normal;color:#10B981">!</i><i style="font-style:normal;color:#3B82F6">!</i><i style="font-style:normal;color:#EC4899">!</i>';
  mk('left:48px;top:30px;font-weight:900;font-size:38px;letter-spacing:-.03em;color:#fff', '도전' + bang + '성경말씀', 'CH_brand');
  mk('right:64px;bottom:32px;font-weight:600;font-size:22px;letter-spacing:1px;color:rgba(255,255,255,.5)', '대한예수교장로회 잠실새내교회', 'CH_church');
  const k = mk('right:60px;top:38px;font-weight:700;font-size:30px;color:#94A3B8', kw0, 'CH_kw');
  // 키워드는 큰 맥이 바뀔 때만 바뀐다(살짝 흐려졌다가 바뀜)
  window.kwAt = (t, text) => { const m = window.master; if (!m) return;
    m.to(k, { opacity: 0, duration: .25 }, t - .1);
    m.call(() => { k.textContent = text; }, null, t + .15);
    m.to(k, { opacity: 1, duration: .3 }, t + .16); };
})();
