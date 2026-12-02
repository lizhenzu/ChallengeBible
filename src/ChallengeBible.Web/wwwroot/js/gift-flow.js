// 선물 링크 팝업(디자인 캔버스 대지 03 · 팝업 ①): [복사] → 「복사됨」 2초 뒤 복귀, 같은 내용을 복사하는 버튼은 함께 표시,
// [카톡으로 보내기] = 휴대폰 공유 창(안 되면 안내글 복사), 오버레이 · ESC · [닫기] = 닫힘.
// 2026-12-02 사용자: 「링크 보냄」은 팝업 안에서 카톡 · 복사를 했을 때만 남긴다(data-cf-sent 주소로 알림). 챙길 아이는 이 팝업을 스크립트로 만든다(openLinkModal).
(() => {
  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      try {
        const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
        document.body.appendChild(t); t.select(); t.setSelectionRange(0, text.length); const ok = document.execCommand('copy'); t.remove(); return ok;
      } catch { return false; }
    }
  };
  const say = (modal, msg) => { const p = modal?.querySelector('.cf-toast'); if (p) { p.textContent = msg; p.hidden = false; } };
  const token = () => document.querySelector('input[name=__RequestVerificationToken]')?.value ?? '';
  // 팝업 안에서 처리했을 때 한 번만 「링크 보냄」으로 알린다
  const markSent = (modal) => {
    const url = modal?.dataset.cfSent;
    if (!url || modal.dataset.cfMarked) return;
    modal.dataset.cfMarked = '1';
    const tok = token();
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'RequestVerificationToken': tok },
      body: new URLSearchParams({ id: modal.dataset.cfId, gift: modal.dataset.cfId, __RequestVerificationToken: tok }) }).catch(() => { delete modal.dataset.cfMarked; });
  };
  const close = (modal) => {
    const a = modal.querySelector('[data-cf-close]');
    const wrap = modal.parentElement?.dataset.cfTmp ? modal.parentElement : modal;   // 스크립트로 만든 팝업은 감싼 상자까지
    wrap.remove();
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
        // 같은 내용을 복사하는 버튼은 함께 「복사됨」으로(위 [복사] ↔ 아래 [링크만 복사])
        const same = [...(modal ?? document).querySelectorAll('[data-cf-copy]')].filter((el) => el.dataset.cfCopy === c.dataset.cfCopy);
        for (const el of same) {
          const label = el.dataset.label ?? (el.dataset.label = el.textContent);
          el.textContent = '복사됨'; el.classList.add('on');
          clearTimeout(el._t); el._t = setTimeout(() => { el.textContent = label; el.classList.remove('on'); }, 2000);
        }
        markSent(modal);
      } else say(modal, '복사가 안 돼요. 링크를 길게 눌러 복사해 주세요.');
      return;
    }
    const k = e.target.closest('[data-cf-kk]');
    if (k) {
      const text = k.dataset.cfKk;
      if (navigator.share) {
        try { await navigator.share({ text }); say(modal, '공유 창을 열었어요. 카카오톡을 골라 보내 주세요.'); markSent(modal); return; }
        catch (err) { if (err && err.name === 'AbortError') return; }
      }
      if (await copy(text)) { say(modal, '안내글을 복사했어요 · 카톡에 붙여 넣어 보내 주세요'); markSent(modal); }
      else say(modal, '복사가 안 돼요. 다시 눌러 주세요.');
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const m = document.querySelector('[data-cf-modal]');
    if (m) close(m);
  });

  // 챙길 아이: 카드의 노란 버튼 → 서버에서 받은 링크 · 안내글로 같은 팝업을 만든다
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  window.openLinkModal = ({ id, name, kind, until, url, text, sentUrl, backUrl }) => {
    const wrap = document.createElement('div');
    wrap.className = 'ds'; wrap.dataset.cfTmp = '1';
    wrap.innerHTML = `<div class="cf-scrim" data-cf-modal data-cf-sent="${esc(sentUrl)}" data-cf-id="${esc(id)}">
      <div class="cf-modal" role="dialog" aria-modal="true" aria-labelledby="cfLinkT">
        <p class="cf-m-title" id="cfLinkT">선물 링크</p>
        <p class="cf-m-who"><b>${esc(name)}</b>${kind ? ' · ' + esc(kind) : ''}${until ? ' · ' + esc(until) + '까지' : ''}</p>
        <div class="cf-url"><code>${esc(url)}</code><button type="button" class="cf-cp" data-cf-copy="${esc(url)}" data-cf-flip>복사</button></div>
        <p class="cf-m-hint">카톡으로 보내면 <b>부모님이 로그인 없이</b> 아이와 함께 고를 수 있어요. 안내글에는 기한이 함께 들어갑니다.</p>
        <details class="cf-acc"><summary><span>보낼 안내글 미리 보기</span><span aria-hidden="true">▾</span></summary><pre>${esc(text)}</pre></details>
        <button type="button" class="cf-m-kk" data-cf-kk="${esc(text)}"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3C6.9 3 2.8 6.2 2.8 10.1c0 2.5 1.5 4.7 3.8 6.1l-.9 3.2c-.1.4.3.7.6.5l3.8-2.4c.6.1 1.2.2 1.9.2 5.1 0 9.2-3.2 9.2-7.1S17.1 3 12 3z"/></svg>카톡으로 보내기</button>
        <div class="cf-m-row"><button type="button" data-cf-copy="${esc(url)}">링크만 복사</button><button type="button" data-cf-copy="${esc(text)}">안내글 복사</button></div>
        <a class="cf-m-close" href="${esc(backUrl)}" data-cf-close>닫기</a>
        <p class="cf-toast" role="status" hidden></p>
      </div></div>`;
    document.body.appendChild(wrap);
  };
})();
