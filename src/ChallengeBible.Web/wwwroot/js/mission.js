// 미션 버튼 → JSON API(ADR 0034). 프레임워크 없이 화면 일부만 바꾼다.
(() => {
  const main = document.querySelector('main[data-slug]');
  if (!main) return;
  const slug = main.dataset.slug, date = main.dataset.date;
  const token = document.querySelector('input[name="__RequestVerificationToken"]')?.value ?? '';
  const toast = document.getElementById('toast');
  let tt;
  const say = (msg) => { if (!toast) return; toast.textContent = msg; toast.hidden = false; clearTimeout(tt); tt = setTimeout(() => (toast.hidden = true), 2600); };

  async function post(path, body) {
    // 연결이 끊겨도 버튼이 멈춘 채 남지 않게 실패로 돌려준다
    const res = await fetch(`/api/${slug}/missions/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', RequestVerificationToken: token },
      body: JSON.stringify(body),
      credentials: 'same-origin',
    }).catch(() => null);
    if (!res) return { ok: false, json: { message: '잠시 뒤에 다시 해 주세요.' } };
    const json = await res.json().catch(() => ({ message: '잠시 뒤에 다시 해 주세요.' }));
    return { ok: res.ok, json };
  }

  // apply = 누른 버튼을 완료 모양으로 바꾸는 일. 점수 창이 사라지자마자 한다(2026-12-31 사용자)
  function after(json, label, apply) {
    const season = document.querySelector('[data-season]');
    if (season && typeof json.seasonTotal === 'number' && json.seasonTotal > 0) season.textContent = json.seasonTotal.toLocaleString('ko-KR');
    const day = document.querySelector('[data-daypoints]');
    if (day && json.pointsEarned > 0) day.textContent = String(Number(day.textContent) + json.pointsEarned);
    // 완료 안내(5초) → 개인 축하 → 가족 축하 순서(시안 가족축하 ①)
    const fam = json.familyMilestone ? () => celebrateFamily(json.familyMilestone) : null;
    const rest = json.milestonesReached?.length ? () => celebrate(json.milestonesReached.at(-1), json, fam) : fam;
    okPopup(label, json, () => { apply?.(); rest?.(); });
  }

  // 미션 완료 안내 창(확정 시안 미션완료안내 ②안 "새 카드", 2026-10-31). 5초 뒤 저절로 닫힌다(확인 · 바깥 · Esc 로도, 2027-01-01 사용자: 10초에서 줄임, 모든 미션 공통).
  const OK_SECONDS = 5;
  function okPopup(label, json, then) {
    const fmt = (n) => Number(n ?? 0).toLocaleString('ko-KR');
    const mission = document.querySelector('.mnav a[aria-current="page"] .L')?.textContent.trim() || (main.dataset.word === '1' ? '말씀' : '미션');
    const kind = document.querySelector('.mhead .k')?.textContent.trim() || (main.dataset.word === '1' ? '오늘의 말씀' : '');
    const dlg = document.createElement('div');
    dlg.className = 'okpop-bg';
    dlg.innerHTML = `<section class="okpop" role="dialog" aria-modal="true" aria-labelledby="okT">
      <div class="seal" aria-hidden="true"><span><span data-m></span><br />완료</span></div>
      <div class="what" data-k></div>
      <h2 id="okT" data-l></h2>
      <span class="pill num">+${Number(json.pointsEarned ?? 0)}점</span>
      <div class="tot">올해 모은 포인트<b class="num">${fmt(json.seasonTotal)}<u>점</u></b></div>
      <button type="button" class="okpop-close" data-close><i aria-hidden="true"></i><span>확인</span></button>
      <div class="cd"><span data-cd>${OK_SECONDS}</span>초 뒤 저절로 닫혀요</div>
    </section>`;
    // 이름 · 문구는 글자로만 넣는다
    dlg.querySelector('[data-m]').textContent = mission;
    dlg.querySelector('[data-k]').textContent = kind;
    dlg.querySelector('[data-l]').textContent = label || `${mission} 미션을 했어요`;
    // 0075 의 "다음: ○○ →" 버튼은 지웠다(2026-11-03 사용자) — 확인 버튼 하나
    let left = OK_SECONDS;
    const cd = dlg.querySelector('[data-cd]');
    const bar = dlg.querySelector('.okpop-close i');
    bar.style.transitionDuration = `${OK_SECONDS}s`;
    requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = '0%'; }));   // 확인 버튼이 닫힐 때까지 진한 색 → 흐린 색(2026-11-03 시안)
    const timer = setInterval(() => { left -= 1; cd.textContent = String(left); if (left <= 0) close(); }, 1000);
    function esc(e) { if (e.key === 'Escape') close(); }
    function close() {
      if (!dlg.isConnected) return;
      clearInterval(timer);
      document.removeEventListener('keydown', esc);
      dlg.remove();
      then?.();
    }
    dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', esc);
    document.body.appendChild(dlg);
    dlg.querySelector('[data-close]').focus();
  }

  // 가족 축하 창(R-96, 확정 시안: 가족축하 ①). 내 점수로 가족 합계가 단계를 처음 넘을 때만 뜬다.
  function celebrateFamily(f) {
    const fmt = (n) => n.toLocaleString('ko-KR');
    const dlg = document.createElement('div');
    dlg.className = 'scrim';
    dlg.innerHTML = `<section class="dlg fam-dlg" role="dialog" aria-modal="true" aria-labelledby="fT">
      <span class="who"></span>
      <div class="medal fam ${f.kind === 'Applause' ? 'clap' : ''}"><div><span class="e"></span><b class="num">${fmt(f.points)}</b><small>가족 점수 돌파</small></div></div>
      <h2 id="fT">우리 가족이 ${fmt(f.points)}점을 넘었어요!</h2>
      <p class="msg"></p>
      <div class="famchips"></div>
      ${f.next ? `<div class="next"><div class="l"><span>다음 가족 축하 <b>${fmt(f.next)}점</b></span><span>${fmt(f.next - f.total)}점 남음</span></div>
        <div class="bar"><i style="width:${Math.min(100, f.total / f.next * 100)}%"></i></div></div>` : ''}
      <button type="button" class="btn p" data-close>함께 기뻐해요</button>
      <a class="btn t" href="/${location.pathname.split('/')[1]}">우리 가족팀 보기</a>
    </section>`;
    // 이름 · 문구는 글자로만 넣는다
    dlg.querySelector('.who').textContent = f.by ? `${f.team} · ${f.by}님이 넘겼어요` : `${f.team} · 가족 합계 ${fmt(f.total)}점`;
    dlg.querySelector('.e').textContent = f.emoji;
    dlg.querySelector('.msg').textContent = f.message;
    const chips = dlg.querySelector('.famchips');
    for (const m of f.members) { const s = document.createElement('span'); s.textContent = `${m.name} ${fmt(m.points)}`; chips.appendChild(s); }
    const close = () => dlg.remove();
    dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); } });
    document.body.appendChild(dlg);
    dlg.querySelector('[data-close]').focus();
  }

  // 축하 창(R-101, 확정 시안: 말씀-축하팝업). 단계를 처음 넘을 때만 뜬다.
  function celebrate(m, json, then) {
    const box = document.getElementById('cb-ms');
    const steps = (box?.dataset.milestones ?? '').split(',').map(Number).filter(Boolean);
    const next = steps.find((s) => s > m);
    const total = json.seasonTotal;
    const fmt = (n) => n.toLocaleString('ko-KR');
    const last = steps.length && m === steps.at(-1);
    const dlg = document.createElement('div');
    dlg.className = 'scrim';
    dlg.innerHTML = `<section class="dlg" role="dialog" aria-modal="true" aria-labelledby="cT">
      <span class="who"></span>
      <div class="medal"><div><b class="num">${fmt(m)}</b><small>점 돌파</small></div></div>
      <h2 id="cT">${last ? '올해 목표를 이뤘어요!' : `${fmt(m)}점을 넘었어요!`}</h2>
      <div class="got"><span>+${json.pointsEarned}점</span><span>올해 총 ${fmt(total)}점</span></div>
      <p>${last ? '한 해 동안 말씀과 함께해 줘서 고마워요.' : '매일 말씀과 함께한 시간이 쌓였어요.'}</p>
      ${next ? `<div class="next"><div class="l"><span>다음 목표 <b>${fmt(next)}점</b></span><span>${fmt(next - total)}점 남음</span></div>
        <div class="bar"><i style="width:${Math.min(100, total / steps.at(-1) * 100)}%"></i></div></div>` : ''}
      <button type="button" class="btn p" data-close>고마워요</button>
      <a class="btn t" href="${box?.dataset.points ?? '#'}">내 점수 보기</a>
    </section>`;
    dlg.querySelector('.who').textContent = box?.dataset.who ?? '';
    const close = () => { if (!dlg.isConnected) return; dlg.remove(); then?.(); };
    dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); } });
    document.body.appendChild(dlg);
    dlg.querySelector('[data-close]').focus();
  }

  // 아래 미션 메뉴의 지금 화면 상태 글자(완료 · 끝남)
  function navState(text, done) {
    const nav = document.querySelector('.mnav a[aria-current="page"]');
    if (!nav) return;
    nav.classList.toggle('dn', done);
    const s = nav.querySelector('.S');
    if (s) { s.textContent = text; s.classList.toggle('done', done); }
  }

  // 성경 읽기: 절 읽음 ✓ · 책갈피 ★ · 이 페이지 모두 읽음(R-112). 켜기 PUT · 끄기 DELETE(X-17), 점수와 무관(R-113)
  const verses = document.querySelector('.rdv[data-book], .rv-verses[data-book]');
  if (verses) {
    const book = verses.dataset.book;
    // 통독 본문(data-api="reading")은 ✓ 를 회차 절 읽음(R-160)으로, 말씀 본문은 성경 읽음 표시(R-112)로 보낸다. ★ 는 둘 다 책갈피
    const reading = verses.dataset.api === 'reading', chapter = verses.dataset.chapter;
    const call = async (method, url, body) => {
      const res = await fetch(url, {
        method, credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', RequestVerificationToken: token },
        body: body ? JSON.stringify(body) : undefined,
      });
      return { ok: res.ok, json: await res.json().catch(() => ({})) };
    };
    const doneFlag = document.querySelector('[data-chapterdone]');
    const doneBanner = document.querySelector('[data-donebanner]');   // 옛 Bible2: 맨 위 "이 장을 다 읽었어요" 띠
    const afterReading = (json) => {
      if (!reading) return;
      if (doneFlag) doneFlag.hidden = !json.chapterDone;
      if (doneBanner) doneBanner.hidden = !json.chapterDone;
      const ca = document.querySelector('[data-chapterall]');   // 절을 눌러 장이 다 차거나 풀리면 큰 버튼도 맞춘다
      if (ca && ca.getAttribute('aria-pressed') !== String(!!json.chapterDone)) {
        ca.setAttribute('aria-pressed', String(!!json.chapterDone));
        ca.classList.toggle('done', !!json.chapterDone);
        // 문구는 버튼의 data-t-on/off · data-d-on/off 에서(없으면 예전 문구). 화살표 ↔ 체크 아이콘은 .done 클래스로 CSS 가 바꾼다
        ca.querySelector('.t').textContent = json.chapterDone ? (ca.dataset.tOn ?? '이 장 읽음 표시를 취소할까요?') : (ca.dataset.tOff ?? '이 장 읽음으로 표시');
        const dd = ca.querySelector('.d');
        const dtxt = json.chapterDone ? ca.dataset.dOn : ca.dataset.dOff;
        if (dd && dtxt !== undefined) dd.textContent = dtxt;
        else dd?.toggleAttribute('hidden', !!json.chapterDone);
      }
      if (json.roundCompleted) say(`성경을 다 읽었어요! ${json.newRoundNo}회차를 시작해요`);
      else if (json.chapterDone) say(`${chapter}장을 다 읽었어요`);
    };
    // 저장 중(확정 시안 v2): 누른 동그라미 안에서 파란 원이 돌고, 그 절 줄이 은은하게 반짝인다
    const busy = (el, on) => {
      el.disabled = on;
      el.classList.toggle('wait', on);
      el.setAttribute('aria-busy', String(on));
      el.closest('[data-ch]')?.classList.toggle('busy', on);
    };
    const setMark = (b, on) => {
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('on', on);
      b.closest('[data-ch]')?.classList.toggle(b.dataset.mark === 'read' ? 'read' : 'bm', on);
    };
    const prog = document.querySelector('.rdprog');
    const total = Number(prog?.dataset.total ?? 0);
    const count = document.querySelector('[data-readcount]'), pctEl = document.querySelector('[data-readpct]'), bar = document.querySelector('[data-readbar]');
    const bump = (delta) => {
      if (!count) return;
      const n = Math.max(0, Math.min(total, Number(count.textContent) + delta));
      count.textContent = String(n);
      const pct = total === 0 ? 0 : Math.round(n * 100 / total);
      if (pctEl) pctEl.textContent = `${pct}%`;
      if (bar) bar.style.width = `${pct}%`;
      cardRing(total, n);   // 읽음 표시 카드의 진행 링
    };
    const all = document.querySelector('[data-pageall]');
    const readBtns = () => [...verses.querySelectorAll('[data-mark="read"]')];
    const isOn = (b) => b.getAttribute('aria-pressed') === 'true';
    const refreshAll = () => {
      if (!all) return;
      const n = readBtns().filter(isOn).length, done = n === readBtns().length;
      cardMark(done);   // 큰 버튼: 읽음 표시 완료 ✓ + [읽음 표시 취소]
    };
    // 「혼자 읽었어요」를 누르거나 취소하면 서버가 오늘 범위 전체의 읽음을 바꾼다 — 보이는 절 · 진도를 맞춘다
    window.cbReadHooks = {
      markAll(on) {
        readBtns().forEach((x) => { if (isOn(x) !== on) setMark(x, on); });
        const n = on ? total : 0;
        if (count) count.textContent = String(n);
        const pct = total === 0 ? 0 : Math.round(n * 100 / total);
        if (pctEl) pctEl.textContent = `${pct}%`;
        if (bar) bar.style.width = `${pct}%`;
        cardRing(total, n);
        refreshAll();
      },
    };
    verses.addEventListener('click', async (e) => {
      const b = e.target.closest('button[data-mark]');
      if (!b || b.disabled) return;
      const row = b.closest('[data-ch]');
      const on = !isOn(b);
      const kind = b.dataset.mark === 'read' ? 'read' : 'bookmarks';
      busy(b, true);   // 서버가 느려도 눌렸다는 것을 보이게: 끝날 때까지 동그라미가 돈다
      const url = reading && kind === 'read'
        ? `/api/me/reading/verses/${book}/${row.dataset.ch}/${row.dataset.v}`
        : `/api/me/bible/${kind}/${book}/${row.dataset.ch}/${row.dataset.v}`;
      const { ok, json } = await call(on ? 'PUT' : 'DELETE', url);
      busy(b, false);
      if (!ok) { say('잠시 뒤에 다시 해 주세요.'); return; }
      setMark(b, on);
      if (kind === 'read') {
        bump(on ? 1 : -1); refreshAll(); afterReading(json);
        const td = document.querySelector('[data-chapterall] .c');   // "오늘 읽은 절 N"
        if (td) td.textContent = `오늘 읽은 절 ${Math.max(0, Number(td.textContent.replace(/\D/g, '')) + (on ? 1 : -1))}`;
      }
      else say(on ? '책갈피에 넣었어요' : '책갈피를 뺐어요');
    });
    // 큰 읽음 버튼의 대기 카드(ADR 0082)
    const withCard = (message, work) => window.cbWait.during(message, work);
    const cardText = (on) => (on ? '읽음으로 표시하고 있어요' : '읽음 표시를 취소하고 있어요');
    // 통독 본문 큰 버튼(옛 Bible2, ADR 0072): 이 장 전체 읽음 · 다시 누르면 취소. 절 · 진도가 모두 바뀌므로 다시 불러온다
    const chAll = document.querySelector('[data-chapterall]');
    chAll?.addEventListener('click', async () => {
      if (chAll.disabled) return;
      const on = chAll.getAttribute('aria-pressed') !== 'true';
      busy(chAll, true);
      const { ok } = await withCard(cardText(on), call(on ? 'PUT' : 'DELETE', `/api/me/reading/chapters/${chAll.dataset.book}/${chAll.dataset.chapter}`));
      if (!ok) { window.cbWait.hide(); busy(chAll, false); say('잠시 뒤에 다시 해 주세요.'); return; }
      location.reload();   // 새 화면이 열릴 때까지 카드를 그대로 둔다
    });
    all?.addEventListener('click', async () => {
      if (all.disabled) return;
      const on = !all.classList.contains('done');
      const r = { book: Number(book), startChapter: Number(all.dataset.sc), startVerse: Number(all.dataset.sv), endChapter: Number(all.dataset.ec), endVerse: Number(all.dataset.ev) };
      const viaMission = !reading && main.dataset.word === '1' && rcard?.querySelector('button.pick');   // 오늘 말씀으로 연 화면: 읽음 + 미션을 같이
      if (!on && viaMission && !(await guardCancel())) return;
      const changing = readBtns().filter((x) => isOn(x) !== on);
      busy(all, true);
      changing.forEach((x) => busy(x, true));
      let missionJson = null;
      const { ok, json } = await withCard(cardText(on), viaMission
        ? (async () => { missionJson = await missionRead(on, { book: r.book, startChapter: r.startChapter, startVerse: r.startVerse, endChapter: r.endChapter, endVerse: r.endVerse }); return { ok: !!missionJson, json: {} }; })()
        : reading
          ? call(on ? 'PUT' : 'DELETE', `/api/me/reading/verses/${r.book}/${r.startChapter}?from=${r.startVerse}&to=${r.endVerse}`)
          : on
            ? call('PUT', '/api/me/bible/read-range', r)
            : call('DELETE', `/api/me/bible/read-range?book=${r.book}&startChapter=${r.startChapter}&startVerse=${r.startVerse}&endChapter=${r.endChapter}&endVerse=${r.endVerse}`));
      window.cbWait.hide();
      busy(all, false);
      changing.forEach((x) => busy(x, false));
      if (!ok) { if (!viaMission) say('잠시 뒤에 다시 해 주세요.'); return; }
      changing.forEach((x) => setMark(x, on));
      bump(on ? changing.length : -changing.length);
      if (missionJson) cardRing(missionJson.readTotal, missionJson.readCount);   // 다른 쪽(페이지)에서 읽은 절까지 센 숫자
      afterReading(json);
      if (missionJson) missionRead_done(on, missionJson, refreshAll);   // +1점 팝업. 큰 버튼 모양은 창이 사라질 때
      else refreshAll();
    });
  }

  // 접었다 펴는 구역(암송 요점 등): data-fold = 펼칠 칸의 id
  document.querySelectorAll('[data-fold]').forEach((b) => b.addEventListener('click', () => {
    const box = document.getElementById(b.dataset.fold);
    if (!box) return;
    box.hidden = !box.hidden;
    b.textContent = box.hidden ? b.dataset.more : b.dataset.less;
    b.setAttribute('aria-expanded', String(!box.hidden));
  }));

  // 말씀: 이야기 3줄 접기. 넘칠 때만 "더 보기", 펼치면 01 번호가 초록(시안)
  const story = document.getElementById('story'), more = document.getElementById('storyMore');
  if (story && more) {
    if (story.scrollHeight > story.clientHeight + 2) more.hidden = false;
    else document.getElementById('storySec')?.classList.add('done');
    more.addEventListener('click', () => {
      const open = story.classList.toggle('clip') === false;
      more.textContent = open ? '이야기 접기 －' : '이야기 더 보기 ＋';
      more.setAttribute('aria-expanded', String(open));
      document.getElementById('storySec')?.classList.add('done');
    });
  }

  // 완료 취소 확인 창(확정 시안 미션완료취소 ①, R-24). 고르면 true
  function confirmUndo(label, pt) {
    return new Promise((done) => {
      const dlg = document.createElement('div');
      dlg.className = 'okpop-bg';
      dlg.innerHTML = `<section class="okpop undo" role="alertdialog" aria-modal="true" aria-labelledby="unT" aria-describedby="unD">
        <h2 id="unT">완료를 취소할까요?</h2>
        <p id="unD"><span data-l></span> · <b>-${Number(pt) || 0}점</b><br>그 점수로 받은 축하도 함께 없어져요.</p>
        <div class="bt"><button type="button" data-keep>그대로 두기</button><button type="button" class="no" data-undo>취소하기</button></div>
      </section>`;
      dlg.querySelector('[data-l]').textContent = label;   // 이름은 글자로만
      function close(v) { document.removeEventListener('keydown', esc); dlg.remove(); done(v); }
      function esc(e) { if (e.key === 'Escape') close(false); }
      dlg.addEventListener('click', (e) => {
        if (e.target.closest('[data-undo]')) close(true);
        else if (e.target === dlg || e.target.closest('[data-keep]')) close(false);
      });
      document.addEventListener('keydown', esc);
      document.body.appendChild(dlg);
      dlg.querySelector('[data-keep]').focus();
    });
  }

  // 읽음 표시 카드(2026-11-28 사용자 시안 「읽음 표시 카드 B」): 말씀 미션 · 성경 읽기가 같은 카드, 같은 읽음 · 같은 미션 기록.
  // 큰 버튼 = 페이지 전체 읽음 → 오늘 범위가 모두 읽히면 「혼자 읽었어요」 자동 +1점. 「부모님께」는 직접 눌러 +1점. 취소하면 읽음 · 점수가 함께 되돌아간다.
  const rcard = document.querySelector('[data-readcard]');
  const CIRC = 213.63;
  const markBtn = () => rcard?.querySelector('[data-pageall],[data-wordread]');
  const meBtn = () => rcard?.querySelector('button.pick[data-item="Word.Me"]');
  function cardRing(total, read) {
    if (!rcard || typeof total !== 'number') return;
    const bar = rcard.querySelector('[data-rc-bar]');
    const pct = total > 0 ? Math.min(1, read / total) : 0;
    if (bar) bar.setAttribute('stroke-dashoffset', String(CIRC * (1 - pct)));
    const complete = total > 0 && read >= total;
    rcard.classList.toggle('all', complete);
    const n = rcard.querySelector('[data-rc-n]'), of = rcard.querySelector('[data-rc-of]');
    if (n) { n.textContent = complete ? '다 읽었어요!' : String(read); n.classList.toggle('small', complete); }
    if (of) of.textContent = complete ? '' : `/ ${total}절`;
  }
  // 큰 버튼은 하나의 토글(2026-11-28): 켜짐 = 진한 민트 + 「✓ 표시됨」, 꺼짐 = 연한 민트 + 「→」. 안내 문구는 꺼진 상태에서만
  function cardMark(done) {
    const b = markBtn();
    if (!b) return;
    b.classList.toggle('done', done);
    b.setAttribute('aria-pressed', String(done));
    const em = b.querySelector('[data-rc-aux]');
    if (em) em.textContent = done ? '✓ 표시됨' : '→';
    const hint = rcard.querySelector('[data-rc-hint]');
    if (hint) hint.hidden = done;
  }
  // 점수 · 도장 · 안내 · 2단계 표시를 지금 켜진 항목에 맞춘다
  function cardPicks() {
    if (!rcard) return;
    const picks = [...rcard.querySelectorAll('button.pick')];
    if (picks.length === 0) return;
    const on = picks.filter((x) => x.getAttribute('aria-pressed') === 'true');
    const total = picks.reduce((a, x) => a + Number(x.dataset.pt || 0), 0), earned = on.reduce((a, x) => a + Number(x.dataset.pt || 0), 0);
    rcard.querySelector('[data-rc-stamp]')?.toggleAttribute('hidden', on.length === 0);
    rcard.querySelector('[data-rc-step2]')?.classList.toggle('on', on.length > 0);
    const note = rcard.querySelector('[data-rc-note]');
    if (note) {
      note.classList.toggle('ok', on.length > 0);
      note.textContent = on.length === 0 ? (picks.length > 1 ? `둘 중 하나만 눌러도 미션 완료예요` : `누르면 미션 완료예요`) : `말씀 미션 완료 · ${earned}점을 모았어요 · 미션홈에도 반영돼요`;
    }
  }
  function setPick(b, on) {
    b.setAttribute('aria-pressed', String(on));
    const pt = b.querySelector('.pt');
    if (pt) pt.textContent = on ? (pt.textContent.startsWith('✓') ? pt.textContent : '✓ 완료 +' + pt.textContent) : pt.textContent.replace('✓ 완료 +', '');
    const box = b.closest('.picks');
    b.disabled = on ? box?.dataset.undo !== '1' : false;
  }
  // 「혼자 읽었어요」가 켜지고 꺼질 때 읽음 표시도 따라간다(서버가 이미 바꿨다 — 화면만 맞춘다)
  function cardFollow(json, meOn) {
    if (!rcard) return;
    if (typeof json.readTotal === 'number') cardRing(json.readTotal, json.readCount);
    const all = typeof json.readTotal === 'number' && json.readTotal > 0 && json.readCount >= json.readTotal;
    window.cbReadHooks?.markAll(meOn ? true : all);
    if (!window.cbReadHooks) cardMark(meOn || all);
  }
  async function guardCancel() {
    const on = [...(rcard?.querySelectorAll('button.pick[aria-pressed="true"]') ?? [])];
    if (on.length === 0) return true;
    return confirmUndo('읽음 표시와 읽은 방법', on.reduce((a, x) => a + Number(x.dataset.pt || 0), 0));   // 두 버튼의 선택도 함께 꺼진다
  }
  // 읽음 표시 / 취소 → 서버(읽음 + 미션). 범위가 없으면 오늘 말씀 범위 전체
  async function missionRead(on, range) {
    const { ok, json } = await post('word/read', { date, on, ...(range ?? {}) });
    if (!ok || json.ok === false) { say(json.message ?? '잠시 뒤에 다시 해 주세요.'); return null; }
    cardRing(json.readTotal, json.readCount);
    json.apply = () => {
      rcard?.querySelectorAll('button.pick').forEach((x) => setPick(x, (json.completedItems ?? []).includes(x.dataset.item)));
      const box = rcard?.querySelector('.picks');
      if (box) pickState(box); else cardPicks();
    };
    return json;
  }
  function missionRead_done(on, json, mark) {
    const apply = () => { json.apply(); mark?.(); };
    if (on && json.pointsEarned > 0) { after(json, '혼자 읽었어요', apply); return; }
    apply();
    if (!on && json.message) say(json.message);
  }
  // 말씀 미션 화면의 큰 버튼(오늘 말씀 범위 전체)
  const wordBtn = document.querySelector('[data-wordread]');
  wordBtn?.addEventListener('click', async () => {
    const on = !wordBtn.classList.contains('done');
    if (wordBtn.dataset.busy) return;   // 두 번 눌러도 한 번만 보낸다(흐려지지 않게 disabled 는 쓰지 않음)
    if (!on && !(await guardCancel())) return;
    wordBtn.dataset.busy = '1';
    const json = await missionRead(on, null);
    delete wordBtn.dataset.busy;
    if (!json) return;
    missionRead_done(on, json, () => cardMark(json.readTotal > 0 && json.readCount >= json.readTotal));
  });

  // 구역 번호 · 상태 글자 · 아래 메뉴 · 안내를 지금 켜진 항목 수에 맞춘다
  function pickState(box) {
    const api = box.dataset.api;
    const sec = box.closest('[data-pickbox]');
    const all = box.querySelectorAll('button.pick').length, on = box.querySelectorAll('button.pick[aria-pressed="true"]').length;
    sec?.classList.toggle('done', on > 0);
    const st = sec?.querySelector('[data-pickstate]');
    if (st) st.textContent = on === 0 ? '눌러서 알려 주세요' : api === 'recite' ? '이번 주 완료' : on === all ? '모두 했어요' : '미션 완료';
    navState(on > 0 ? '완료' : '진행중', on > 0);   // 이 화면 메뉴 칸: 안 했으면 "진행중"(_MissionNav)
    cardPicks();
    const hint = sec?.querySelector('[data-uhint]');
    if (hint) hint.hidden = on === 0;
  }

  async function undo(box, b) {
    const label = b.querySelector('b')?.textContent.trim() ?? '';
    if (!(await confirmUndo(label, b.dataset.pt))) return;
    b.disabled = true;
    const { ok, json } = await post('undo', { date, item: b.dataset.item });
    b.disabled = false;
    if (!ok || json.ok === false) { say(json.message ?? '잠시 뒤에 다시 해 주세요.'); return; }
    b.setAttribute('aria-pressed', 'false');
    const pt = b.querySelector('.pt');
    if (pt) pt.textContent = pt.textContent.replace('✓ 완료 +', '');
    pickState(box);
    if (b.dataset.item === 'Word.Me') cardFollow(json, false);   // 읽음 표시도 함께 되돌린다(2026-11-28)
    const season = document.querySelector('[data-season]');
    if (season && typeof json.seasonTotal === 'number') season.textContent = json.seasonTotal.toLocaleString('ko-KR');
    const day = document.querySelector('[data-daypoints]');
    if (day && json.pointsEarned < 0) day.textContent = String(Math.max(0, Number(day.textContent) + json.pointsEarned));
    say(json.message ?? '취소했어요');
  }

  // 말씀 · 기도 · 암송 항목
  document.querySelectorAll('.picks[data-api]').forEach((box) => box.addEventListener('click', async (e) => {
    const b = e.target.closest('button.pick');
    if (!b || b.disabled || box.dataset.busy) return;   // busy = 저장하는 동안 두 번 누름 막기
    if (b.getAttribute('aria-pressed') === 'true') { if (box.dataset.undo === '1') await undo(box, b); return; }
    box.dataset.busy = '1';
    const api = box.dataset.api;
    const { ok, json } = await post(api, api === 'recite' ? { date } : { date, items: [b.dataset.item] });
    delete box.dataset.busy;
    if (ok && json.ok !== false) {
      after(json, b.querySelector('b')?.textContent.trim(), () => {
        setPick(b, true);   // 옛 모양: "✓ 완료 +1점". 오늘이면 다시 눌러 취소(R-24)
        pickState(box);
        if (b.dataset.item === 'Word.Me') cardFollow(json, true);   // 읽음 표시도 오늘 범위 전체가 된다(2026-11-28)
      });
    } else {
      say(json.message ?? '잠시 뒤에 다시 해 주세요.');
    }
  }));

  // 퀴즈(확정 시안): 보기를 고른 뒤 "답 제출하기". 판정 · 남은 기회는 서버가 알려 준다(R-43).
  const quiz = document.getElementById('quiz');
  if (quiz) {
    const msg = document.getElementById('qmsg'), go = document.getElementById('qgo'), tries = document.getElementById('tries');
    const text = document.getElementById('answerText');
    const max = Number(quiz.dataset.max), pts = Number(quiz.dataset.points);
    const picked = () => quiz.querySelector('input[type="radio"]:checked');
    const tag = (label, t) => {
      const box = label.querySelector('.t');
      box.querySelector('small')?.remove();
      const sm = document.createElement('small'); sm.textContent = t; box.appendChild(sm);
    };
    const tell = (t, cls) => { msg.textContent = t; msg.className = `msg ${cls}`; };
    const refresh = () => {
      quiz.querySelectorAll('.qopt').forEach((l) => l.classList.toggle('sel', !!l.querySelector('input:checked')));
      go.disabled = quiz.dataset.finished === '1' || (text ? text.disabled || !text.value.trim() : !picked());
      const note = document.getElementById('qnote');   // 2026-11-27 민트 시안: 답을 먼저 골라 주세요 → 고른 답을 확인하고 제출해 주세요
      if (note) { note.hidden = quiz.dataset.finished === '1'; note.textContent = go.disabled ? '답을 먼저 골라 주세요' : '고른 답을 확인하고 제출해 주세요'; }
    };
    const finish = (json, solved) => {
      quiz.dataset.finished = '1';
      quiz.querySelectorAll('input').forEach((x) => { x.disabled = true; if (x.type === 'radio') x.checked = false; });
      quiz.querySelectorAll('.qopt').forEach((l) => { l.classList.remove('sel'); if (!l.classList.contains('bad') && !l.classList.contains('ans')) l.classList.add('dim', 'fixed'); });
      const ans = json.correctChoiceId && quiz.querySelector(`.qopt[data-choice="${json.correctChoiceId}"]`);
      if (ans) { ans.classList.remove('dim', 'bad'); ans.classList.add('ans', 'fixed'); tag(ans, solved ? '정답' : '정답은 이것'); }
      if (!solved && ans) { const at = ans.querySelector('.t')?.firstChild?.textContent?.trim(); if (at) tell(`오늘은 ${max}번 도전했어요. 정답은 「${at}」이에요`, 'bad'); }
      if (!solved && json.correctText) { const qa = document.getElementById('qans'); if (qa) { qa.querySelector('b').textContent = json.correctText; qa.hidden = false; } }
      go.innerHTML = `${solved ? '정답을 맞혔어요' : `오늘은 ${max}번 도전했어요`} <em aria-hidden="true">✓</em>`;
      go.disabled = true;
      navState(solved ? '완료' : '끝남', solved);
      const ex = document.getElementById('explain');
      if (ex && json.explanation) {
        ex.querySelector('p').textContent = json.explanation;
        const r = document.getElementById('resTag');
        if (r) { r.textContent = solved ? `정답 +${pts}점` : '점수 없음'; r.className = solved ? 'ok' : 'warn'; }
        ex.hidden = false;
        ex.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    };
    quiz.addEventListener('change', refresh);
    text?.addEventListener('input', refresh);
    text?.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !go.disabled) go.click(); });
    go.addEventListener('click', async () => {
      const r = picked(), v = text?.value.trim();
      if (!r && !v || quiz.dataset.busy) return;
      quiz.dataset.busy = '1';
      const { ok, json } = await post('quiz/attempts', { date, ...(r ? { choiceId: Number(r.value) } : { answerText: v }) });
      delete quiz.dataset.busy;
      if (!ok || json.ok === false) { tell(json.message ?? '잠시 뒤에 다시 해 주세요.', 'bad'); refresh(); return; }
      const label = r?.closest('.qopt');
      const left = json.attemptsLeft ?? 0;
      if (json.isCorrect) {
        quiz.classList.add('done');
        tries.textContent = '정답!'; tries.className = 'ok';
        tell(`정답! +${pts}점`, 'ok');
        if (label) { label.classList.add('ans', 'fixed'); tag(label, '정답'); }
        after(json, '정답을 맞혔어요', () => finish(json, true));   // 버튼은 점수 창이 사라질 때 회색으로
        return;
      }
      if (label) { label.classList.remove('sel'); label.classList.add('bad', 'fixed'); tag(label, '내가 고른 답 · 오답'); r.checked = false; r.disabled = true; }
      tries.className = 'warn';
      if (left > 0) {
        tries.textContent = `${left}번 남았어요`;
        tell(`오답이에요 (${max - left}/${max}) 한 번 더 도전해 보세요`, 'bad');
        if (text) text.value = '';
        refresh();
      } else {
        tries.textContent = '오늘은 끝';
        tell(`오늘은 ${max}번 도전했어요. 내일 새 퀴즈에 도전해요`, 'bad');
        finish(json, false);
      }
    });
    refresh();
  }
})();

// 통독 본문 도구 줄(확정 시안 보기설정 ㄴ안): 누른 버튼의 판만 펼치고, 다시 누르면 접는다. 처음엔 모두 접힘
document.querySelectorAll('[data-rnv]').forEach((nv) => {
  nv.classList.add('js');
  const btns = nv.querySelectorAll('[data-rnv-open]');
  btns.forEach((b) => b.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') !== 'true';
    btns.forEach((x) => x.setAttribute('aria-expanded', String(x === b && open)));
    nv.querySelectorAll('[data-rnv-pan]').forEach((p) => p.classList.toggle('open', open && p.dataset.rnvPan === b.dataset.rnvOpen));
  }));
});

// 책 개요 카드(R-116): 간략본 · 상세본 탭 바꾸기
document.querySelectorAll('.bov .tabs button').forEach((b) => b.addEventListener('click', () => {
  const box = b.closest('.bov');
  box.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
  box.querySelectorAll('dl[data-pane]').forEach((d) => { d.hidden = d.dataset.pane !== b.dataset.p; });
}));

// 듣기 · 영상(R-166, ADR 0063): 화면 안 재생 창. 처음부터 재생, 끝나면 다시 처음부터(loop + playlist). 정지 = 영상을 내림, 닫기 = 창도 닫음
(() => {
  const box = document.getElementById('ytm');
  if (!box) return;
  const host = box.querySelector('[data-yt-host]');
  const title = box.querySelector('#ytmT');
  const status = box.querySelector('[data-yt-status]');
  const loop = box.querySelector('.ft em');
  const forever = loop.innerHTML;
  const ROUNDS = 5;   // 그날 구간은 5번만 반복한다(R-425)
  let last = null;
  let run = 0;      // 구간 재생 차례 번호: 유튜브 API 를 기다리는 사이 정지 · 닫기 · 다른 버튼을 누르면 옛 재생을 버린다
  let player = null;
  let watch = 0;    // 구간 지킴이(R-425)
  const VIDEO = /^[A-Za-z0-9_-]{11}$/;
  // 상태 글 앞의 그림(Services/Glyph.cs 와 같은 모양). 글은 textContent 로만 넣는다
  const svg = (d) => '<svg class="gl" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' + d + '"/></svg>';
  const GL = { play: svg('M7 4l13 8-13 8z'), stop: svg('M6 6h12v12H6z'), warn: svg('M12 3l10 18H2zm-1 6v6h2V9zm0 8v2h2v-2z') };
  function say(icon, text) { status.innerHTML = GL[icon]; status.append(' ' + text); }

  function clear() {
    run++;
    clearInterval(watch);
    if (player) { try { player.destroy(); } catch { /* 이미 내려간 영상 */ } player = null; }
    host.replaceChildren();
  }

  // 유튜브 플레이어 API 는 그날 구간을 재생할 때만 부른다
  let ytWaiting = null;
  function youtubeApi() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (!ytWaiting) {
      ytWaiting = new Promise((ok, fail) => {
        const before = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => { if (before) before(); ok(window.YT); };
        const s = document.createElement('script');
        s.src = 'https://www.youtube.com/iframe_api';
        s.onerror = () => { ytWaiting = null; s.remove(); fail(new Error('youtube api')); };
        document.head.appendChild(s);
      });
    }
    return ytWaiting;
  }

  // 그날 구간(R-127, ADR 0081): 구간 끝에 닿으면 다음 구간의 시작으로, 마지막 뒤에는 처음부터, 모두 5번 듣고 멈춘다(R-425)
  function playClips(text) {
    let clips;
    try { clips = JSON.parse(text).filter((c) => VIDEO.test(c.v)); } catch { return false; }
    if (clips.length === 0) return false;
    clear();
    const mine = run;
    const slot = document.createElement('div');
    host.replaceChildren(slot);
    say('play', '영상을 불러오는 중');
    loop.textContent = ROUNDS + '번 반복';
    let round = 1;
    const shown = (i) => { status.textContent = '재생 중 · ' + round + '번째' + (clips.length > 1 ? ' · 구간 ' + (i + 1) + ' / ' + clips.length : ''); };
    const settings = (c) => { const o = { videoId: c.v, startSeconds: c.s }; if (c.e) o.endSeconds = c.e; return o; };
    youtubeApi().then((YT) => {
      if (mine !== run) return;
      let at = 0;
      let failed = 0;     // 모든 구간이 재생되지 않으면 돌지 않고 멈춘다
      let begun = false;  // 유튜브는 새 영상을 부르자마자 "끝남"을 한 번 보낸다 — 이 구간이 재생된 뒤의 "끝남"만 믿는다
      let outside = 0;    // 구간 밖을 이어서 본 횟수
      let inside = false; // 이 구간 안을 재생한 적이 있는가 — 다시 부른 직후에는 앞 시각이 잠깐 남아 있다
      let back = 0;       // 이어서 시작으로 되돌린 횟수: 3번 해도 안 되면 그대로 둔다
      const go = (i) => {
        if (i >= clips.length && ++round > ROUNDS) { clear(); status.textContent = ROUNDS + '번 모두 들었어요 · 정지를 누르면 처음부터'; return; }
        at = i % clips.length; begun = false; inside = false; outside = 0; back = 0; shown(at); player.loadVideoById(settings(clips[at]));
      };
      const vars = { autoplay: 1, rel: 0, playsinline: 1, start: clips[0].s };
      if (clips[0].e) vars.end = clips[0].e;
      player = new YT.Player(slot, {
        host: 'https://www.youtube-nocookie.com',
        width: '100%', height: '100%',
        videoId: clips[0].v,
        playerVars: vars,
        events: {
          onReady: (e) => { if (mine === run) { shown(0); e.target.playVideo(); } },
          onStateChange: (e) => {
            if (mine !== run) return;
            if (e.data === YT.PlayerState.PLAYING) { failed = 0; begun = true; }
            if (e.data !== YT.PlayerState.ENDED) return;
            if (begun) { go(at + 1); return; }
            // 재생도 안 되고 끝난 채면(시작 시간이 영상 길이를 넘는 구간 등) 다음 구간으로
            const was = at;
            setTimeout(() => {
              if (mine === run && !begun && at === was && player.getPlayerState() === YT.PlayerState.ENDED) go(at + 1);
            }, 3000);
          },
          onError: () => {
            if (mine !== run) return;
            if (++failed >= clips.length) say('warn', '영상을 재생할 수 없어요');
            else go(at + 1);
          },
        },
      });
      // 유튜브는 재생 막대를 옮기면 끝 시간을 잊는다. 시각을 직접 보고 끝을 지나면 다음 구간으로, 시작보다 앞이면 시작으로 보낸다(R-425)
      watch = setInterval(() => {
        if (mine !== run || !begun || !player.getCurrentTime || player.getPlayerState() !== YT.PlayerState.PLAYING) return;
        const c = clips[at], t = player.getCurrentTime();
        const early = t < c.s - 1, late = !!c.e && t >= c.e;
        if (!early && !late) { inside = true; outside = 0; back = 0; return; }
        if (!inside && ++outside < 8) return;   // 2초 동안 자리를 못 잡으면 옮긴다
        if (late) { go(at + 1); return; }
        if (back++ >= 3) return;
        inside = false; outside = 0;
        player.seekTo(c.s, true);
      }, 250);
    }).catch(() => { if (mine === run) say('warn', '영상을 불러오지 못했어요'); });
    return true;
  }

  function start(b) {
    if (b.dataset.ytClips && playClips(b.dataset.ytClips)) return;
    play(b.dataset.yt);
  }

  function play(id) {
    if (!VIDEO.test(id)) return;
    clear();
    const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&loop=1&playlist=' + id + '&rel=0&playsinline=1';
    f.title = title.textContent;
    f.allow = 'autoplay; encrypted-media; picture-in-picture';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    host.replaceChildren(f);
    loop.innerHTML = forever;
    say('play', '재생 중');
  }
  function stop() { clear(); say('stop', '정지됨 · 정지를 다시 누르면 처음부터'); }
  function close() { clear(); box.hidden = true; if (last) last.focus(); }
  document.querySelectorAll('[data-yt]').forEach((b) => b.addEventListener('click', () => {
    last = b;
    title.textContent = b.dataset.ytTitle;
    box.hidden = false;
    start(b);
    box.querySelector('[data-yt-close]').focus();
  }));
  box.querySelector('[data-yt-stop]').addEventListener('click', () => {
    if (host.firstChild) stop(); else if (last) start(last);
  });
  box.querySelector('[data-yt-close]').addEventListener('click', close);
  box.addEventListener('click', (e) => { if (e.target === box) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) close(); });
})();
