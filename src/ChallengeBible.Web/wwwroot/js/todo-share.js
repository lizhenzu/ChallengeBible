// 챙길 아이 · 선물 링크(디자인 확정 2026-12-02): 카드의 노란 버튼 [카톡으로 선물선택링크보내기]를 누르면 서버에서 링크 · 안내글을 받아(링크가 없으면 만듦)
// 선물 링크 팝업(gift-flow.js 의 openLinkModal)을 연다. 복사 · 카톡 · 안내글은 모두 팝업에서 하고, 「링크 보냄」은 팝업에서 처리했을 때만 남는다.
(() => {
  const root = document.querySelector('[data-td]');
  if (!root) return;
  const token = root.querySelector('input[name=__RequestVerificationToken]')?.value ?? '';
  const cache = new Map();
  const load = async (id) => {
    if (cache.has(id)) return cache.get(id);
    const r = await fetch(location.pathname + '?handler=Share', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'RequestVerificationToken': token },
      body: new URLSearchParams({ id, __RequestVerificationToken: token }),
    });
    if (!r.ok) throw new Error('share');
    const d = await r.json();
    cache.set(id, d);
    return d;
  };
  root.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-share="open"]');
    if (!b || document.querySelector('[data-cf-modal]')) return;
    const id = b.closest('[data-td-share]').dataset.tdShare;
    let d;
    try { d = await load(id); } catch { alert('선물 링크를 만들 수 없어요. 화면을 새로 고쳐 주세요.'); return; }
    window.openLinkModal({ id, name: b.dataset.name, kind: b.dataset.kind, until: b.dataset.until, url: d.url, text: d.text,
      sentUrl: location.pathname + '?handler=Sent', backUrl: location.pathname + location.search });
  });
})();
