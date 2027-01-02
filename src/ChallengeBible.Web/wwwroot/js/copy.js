// 성경필사 따라 치기(ADR 0099, 확정 시안 성경필사 ②, 화면은 2026-11-28 시안 「필사 쓰기 화면」): 글자만 비교한다(띄어쓰기 · 문장 부호 · 대소문자 무시, R-306 — 서버 CopyService.Letters 와 같다).
// 맞은 글자 초록 · 틀린 글자 빨강 · 남은 글자 회색. 다 맞게 치면 저장(?handler=Save)하고 아직 안 쓴 다음 절로 넘어간다.
(() => {
  const root = document.querySelector('[data-bc-write]');
  if (!root) return;
  const data = JSON.parse(root.querySelector('[data-bc-data]').textContent);
  const $ = s => root.querySelector(s);
  const verseEl = $('[data-bc-verse]'), input = $('[data-bc-input]'), err = $('[data-bc-err]');
  const mirror = $('[data-bc-mirror]'), wrongEl = $('[data-bc-wrong]');
  const prevBtn = $('[data-bc-prev]'), nextBtn = $('[data-bc-next]'), doneBox = $('[data-bc-done]');
  const dotsEl = $('[data-bc-dots]'), trEl = document.querySelector('[data-bc-tr]');   // 번역 칸은 따라 쓰기 영역 밖(ADR 0105 통독 틀의 번역 줄)
  const posEl = document.querySelector('[data-bc-pos]');   // 절 진행 "n / m절"(지금 보는 절)
  const token = root.querySelector('input[name="__RequestVerificationToken"]').value;
  const done = new Set(data.done);
  const verses = data.verses;   // [{ v, t: { KRV, KLB, NIV } }]
  const isLetter = c => /[\p{L}\p{Nd}]/u.test(c);
  const letters = s => Array.from((s || '').normalize('NFC')).filter(isLetter).map(c => c.toLowerCase());
  let tr = null;
  try { tr = localStorage.getItem('bc-tr'); } catch { }
  if (!data.codes.includes(tr)) tr = data.codes[0];
  let idx = Math.max(0, verses.findIndex(x => x.v === data.start));
  let saving = false;

  const text = () => verses[idx].t[tr];
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

  function drawChips() {
    // 번역 탭(3분할 button, 선택 = aria-pressed)
    // 처음에만 만들고 그 뒤로는 선택만 바꾼다 — 누른 단추를 새로 그리면 누름 효과가 사라진다(ADR 0195)
    if (!trEl.childElementCount) trEl.innerHTML = data.codes.map((c, i) => `<button type="button" data-tr="${c}">${data.names[i]}</button>`).join('');
    trEl.querySelectorAll('[data-tr]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tr === tr)));
  }
  function drawDots() {
    // 절 진행 칸(시안: 높이 12px · 간격 3px · 한 줄에 최대 40칸)
    dotsEl.style.gridTemplateColumns = `repeat(${Math.min(verses.length, 40)}, minmax(0, 1fr))`;
    dotsEl.innerHTML = verses.map((x, i) => `<button type="button" class="${i === idx ? 'c' : done.has(x.v) ? 'd' : ''}" data-i="${i}" aria-label="${x.v}절${done.has(x.v) ? ' · 필사함' : ''}"></button>`).join('');
    if (posEl) posEl.textContent = `${idx + 1} / ${verses.length}절`;
    // 진행 카드: 필사한 절 수 · 막대 · 퍼센트
    const pct = verses.length ? Math.floor(done.size * 100 / verses.length) : 0;
    document.querySelectorAll('[data-bc-count]').forEach((el) => { el.textContent = done.size; });
    const pc = document.querySelector('[data-bc-pct]'), bar = document.querySelector('[data-bc-bar]');
    if (pc) pc.textContent = pct + '%'; if (bar) bar.style.width = pct + '%';
  }
  function paint() {
    const src = text();
    err.hidden = true;
    if (!src) {
      mirror.innerHTML = ''; wrongEl.hidden = true;
      verseEl.innerHTML = `<span class="cw-vno">${verses[idx].v}</span><span class="todo">이 번역에는 이 절이 없어요. 다른 번역을 골라 주세요.</span>`;
      input.disabled = true;
      nextBtn.disabled = !done.has(verses[idx].v);
      nextBtn.textContent = '다음 절';
      prevBtn.disabled = idx === 0;
      return;
    }
    input.disabled = false;
    const typed = letters(input.value);
    const chars = Array.from(src.normalize('NFC'));
    let k = 0, html = '', cur = false, lastCls = 'todo';
    for (const c of chars) {
      let cls;
      if (isLetter(c)) {
        cls = k < typed.length ? (typed[k] === c.toLowerCase() ? 'ok' : 'bad') : 'todo';
        if (cls === 'todo' && !cur) { cls += ' cur'; cur = true; }
        k++;
      } else cls = k <= typed.length && k > 0 ? (lastCls === 'bad' ? 'ok' : lastCls.replace(' cur', '')) : 'todo';
      lastCls = cls;
      html += `<span class="${cls}">${esc(c)}</span>`;
    }
    verseEl.innerHTML = `<span class="cw-vno">${verses[idx].v}</span>${html}`;
    const need = letters(src);
    markWrong(need);
    const left = need.length - typed.length;
    if (left < 0) { err.textContent = `글자가 ${-left}개 더 많아요.`; err.hidden = false; }
    const isDone = done.has(verses[idx].v);
    nextBtn.disabled = !isDone;
    nextBtn.innerHTML = isDone ? '다음 절' : `다음 절 <span>· 남은 글자 ${Math.max(0, left)}</span>`;
    prevBtn.disabled = idx === 0;
    if (typed.length === need.length && typed.every((c, i) => c === need[i]) && !saving) save(src);
  }
  function go(i, keep) {
    idx = Math.min(Math.max(0, i), verses.length - 1);
    if (!keep) input.value = '';
    drawDots();
    paint();
  }
  function nextUnwritten() {
    for (let j = idx + 1; j < verses.length; j++) if (!done.has(verses[j].v)) return j;
    for (let j = 0; j < idx; j++) if (!done.has(verses[j].v)) return j;
    return -1;
  }
  async function save(src) {
    saving = true;
    const v = verses[idx].v;
    const body = new URLSearchParams({ __RequestVerificationToken: token, book: data.book, chapter: data.chapter, verse: v, translation: tr, typed: input.value });
    try {
      const res = await fetch(root.dataset.save, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
      const r = await res.json();
      if (!r.ok) { err.textContent = r.error || '저장하지 못했어요. 다시 해 주세요.'; err.hidden = false; return; }
      done.add(v);
      clearDraft();
      doneBox.hidden = false;
      doneBox.querySelector('b').textContent = r.newlyDone ? `${v}절 필사했어요 · 축하해요! 필사홈에서 선물을 확인해 보세요` : `${v}절 필사했어요`;
      doneBox.querySelector('p').textContent = src;
      const n = nextUnwritten();
      if (n >= 0) go(n);
      else {
        input.value = '';
        drawDots(); paint();
        doneBox.querySelector('b').textContent = `이 장을 다 필사했어요${data.nextName ? ` · 다음은 ${data.nextName}` : ''}`;
        const nx = document.querySelector('[data-bc-nextch]');   // 다음 장 링크는 영역 밖(장 이동 줄)
        if (nx) nx.classList.add('p');
      }
    } catch {
      err.textContent = '연결이 끊겼어요. 잠시 뒤 다시 해 주세요.'; err.hidden = false;
    } finally { saving = false; }
  }

  // 틀린 글자 표시(ADR 0163): 입력 칸 뒤에 같은 글자를 투명하게 깔고, 틀린 글자 밑에만 빨간 물결선을 그린다. 한글을 조립하는 중인 마지막 글자는 틀렸다고 하지 않는다.
  let composing = false;
  function markWrong(need) {
    const chars = Array.from((input.value || '').normalize('NFC'));
    let k = 0, firstBad = -1, html = '';
    let lastLetter = -1;
    chars.forEach((c, i) => { if (isLetter(c)) lastLetter = i; });
    chars.forEach((c, i) => {
      let bad = false;
      if (isLetter(c)) {
        bad = k >= need.length || need[k] !== c.toLowerCase();
        if (bad && composing && i === lastLetter) bad = false;
        if (bad && firstBad < 0) firstBad = k + 1;
        k++;
      }
      html += bad ? `<span class="w">${esc(c)}</span>` : esc(c);
    });
    mirror.innerHTML = html + '\u200b';
    mirror.scrollTop = input.scrollTop;
    if (firstBad > 0) { wrongEl.textContent = `${firstBad}번째 글자를 고쳐 주세요`; wrongEl.hidden = false; } else wrongEl.hidden = true;
  }
  input.addEventListener('scroll', () => { mirror.scrollTop = input.scrollTop; });
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; });

  // 쓰던 글 저장(ADR 0163): 이 폰(localStorage)에만 둔다. 절을 다 쓰면 지우고, 7일이 지나도 지운다. 이름 · 점수와 무관.
  const DRAFT_KEY = 'bc-draft:' + (root.dataset.draft || location.pathname);
  const DRAFT_DAYS = 7;
  const readDraft = () => {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      if (!d || !d.text || Date.now() - d.ts > DRAFT_DAYS * 864e5) { localStorage.removeItem(DRAFT_KEY); return null; }
      return d;
    } catch { return null; }
  };
  const clearDraft = () => { try { localStorage.removeItem(DRAFT_KEY); } catch { } };
  let draftTimer = 0;
  function saveDraft() {
    try {
      if (!letters(input.value).length || done.has(verses[idx].v)) return;   // 비어 있다고 지우지 않는다(이어 쓰기 카드가 떠 있을 때 지켜야 함). 지우는 곳: 저장 성공 · 처음부터 · 사용자가 직접 다 지웠을 때
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ v: verses[idx].v, tr, text: input.value, ts: Date.now() }));
    } catch { }
  }
  const queueDraft = () => { clearTimeout(draftTimer); if (!letters(input.value).length) { clearDraft(); return; } draftTimer = setTimeout(saveDraft, 400); };

  // 키보드가 열리면(쓰는 중) 큰 칸을 줄이고 쓰는 영역을 화면 위로 올린다(ADR 0163)
  const lift = () => setTimeout(() => root.scrollIntoView({ block: 'start', behavior: 'smooth' }), 250);
  input.addEventListener('focus', () => { root.classList.add('cw-typing'); lift(); });
  input.addEventListener('blur', () => { root.classList.remove('cw-typing'); saveDraft(); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => { if (document.activeElement === input) lift(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { clearTimeout(draftTimer); saveDraft(); } });
  window.addEventListener('pagehide', () => { clearTimeout(draftTimer); saveDraft(); });

  function showResume() {
    const d = readDraft();
    if (!d) return;
    const j = verses.findIndex(x => x.v === d.v);
    if (j < 0 || done.has(d.v)) { clearDraft(); return; }
    const box = document.createElement('div');
    box.className = 'cw-resume';
    box.setAttribute('role', 'group'); box.setAttribute('aria-label', '쓰던 글 이어 쓰기');
    const t = document.createElement('b'); t.textContent = '쓰던 글이 있어요';
    const p = document.createElement('p');
    const head = Array.from(d.text.trim()).slice(0, 14).join('');
    p.textContent = `${d.v}절에 「${head}」까지 썼어요. 이어서 쓸까요?`;
    const row = document.createElement('div');
    const no = document.createElement('button'); no.type = 'button'; no.className = 'no'; no.textContent = '처음부터';
    const go2 = document.createElement('button'); go2.type = 'button'; go2.className = 'go'; go2.textContent = '이어 쓰기';
    row.append(no, go2); box.append(t, p, row);
    dotsEl.parentNode.insertBefore(box, dotsEl.nextSibling);
    no.addEventListener('click', () => { clearDraft(); box.remove(); });
    go2.addEventListener('click', () => {
      box.remove();
      if (data.codes.includes(d.tr)) { tr = d.tr; try { localStorage.setItem('bc-tr', tr); } catch { } drawChips(); }
      idx = j; input.value = d.text; drawDots(); paint(); input.focus();
    });
  }

  input.addEventListener('input', () => { paint(); queueDraft(); });
  input.addEventListener('compositionend', () => { paint(); queueDraft(); });
  // 복사 · 붙여넣기 막기(2026-11-16 사용자, ADR 0105): 본문은 고를 · 복사할 수 없고, 쓰는 칸에는 붙여넣기 · 끌어 놓기를 받지 않는다(직접 따라 쓰기)
  const noPaste = (e) => { e.preventDefault(); err.textContent = '붙여넣기는 할 수 없어요. 본문을 보고 직접 따라 써 주세요.'; err.hidden = false; };
  input.addEventListener('paste', noPaste);
  input.addEventListener('drop', noPaste);
  input.addEventListener('beforeinput', (e) => { if (e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop' || e.inputType === 'insertFromPasteAsQuotation') noPaste(e); });
  for (const ev of ['copy', 'cut', 'contextmenu', 'dragstart', 'selectstart']) verseEl.addEventListener(ev, (e) => e.preventDefault());
  input.addEventListener('copy', (e) => e.preventDefault());
  input.addEventListener('cut', (e) => e.preventDefault());
  prevBtn.addEventListener('click', () => go(idx - 1));
  nextBtn.addEventListener('click', () => go(idx + 1));
  dotsEl.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) go(+b.dataset.i); });
  trEl.addEventListener('click', e => {
    const b = e.target.closest('[data-tr]'); if (!b) return;
    e.preventDefault();
    tr = b.dataset.tr;
    try { localStorage.setItem('bc-tr', tr); } catch { }
    drawChips(); paint();
  });
  drawChips();
  go(idx);
  showResume();
})();
