// 선물 처리 팝업(디자인 캔버스 대지 03): [복사] → 「복사됨」 2초 뒤 복귀, [카톡으로 보내기] = 휴대폰 공유 창(안 되면 안내글 복사), 오버레이 · ESC · [닫기] = 닫힘.
(() => {
  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } t.remove(); return ok;
    }
  };
  const say = (modal, msg) => { const p = modal?.querySelector('.cf-toast'); if (p) { p.textContent = msg; p.hidden = false; } };
  const close = (modal) => {
    const a = modal.querySelector('[data-cf-close]');
    modal.remove();
    if (a) history.replaceState(null, '', a.getAttribute('href'));
  };
  document.addEventListener('click', async (e) => {
    const modal = e.target.closest('[data-cf-modal]');
    if (e.target.matches('[data-cf-modal]')) { close(e.target); return; }   // 오버레이
    const x = e.target.closest('[data-cf-close]');
    if (x && modal) { e.preventDefault(); close(modal); return; }
    const c = e.target.closest('[data-cf-copy]');
    if (c) {
      const ok = await copy(c.dataset.cfCopy);
      if (ok) {
        // 같은 내용을 복사하는 버튼은 함께 「복사됨」으로(위 [복사] ↔ 아래 [링크만 복사], 2026-12-02 사용자)
        const same = [...(modal ?? document).querySelectorAll('[data-cf-copy]')].filter((el) => el.dataset.cfCopy === c.dataset.cfCopy);
        for (const el of same) {
          const label = el.dataset.label ?? (el.dataset.label = el.textContent);
          el.textContent = '복사됨'; el.classList.add('on');
          clearTimeout(el._t); el._t = setTimeout(() => { el.textContent = label; el.classList.remove('on'); }, 2000);
        }
      } else say(modal, '복사가 안 돼요. 링크를 길게 눌러 복사해 주세요.');
      return;
    }
    const k = e.target.closest('[data-cf-kk]');
    if (k) {
      const text = k.dataset.cfKk;
      if (navigator.share) {
        try { await navigator.share({ text }); say(modal, '공유 창을 열었어요. 카카오톡을 골라 보내 주세요.'); return; }
        catch (err) { if (err && err.name === 'AbortError') return; }
      }
      say(modal, (await copy(text)) ? '안내글을 복사했어요 · 카톡에 붙여 넣어 보내 주세요' : '복사가 안 돼요. 다시 눌러 주세요.');
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const m = document.querySelector('[data-cf-modal]');
    if (m) close(m);
  });
})();
