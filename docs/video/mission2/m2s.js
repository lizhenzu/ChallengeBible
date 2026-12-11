// 영상 2-2 초반 15초 시안 — 카드(시안 A) → 왼쪽 인디케이터(시안 B 링) 변신 3가지(a · b · c). 이모지 · 기호 글자 · 그림 아이콘 없음.
(function () {
  const V = new URLSearchParams(location.search).get('v') || 'a';
  const C = ['#86CDB0', '#93B8EA', '#E7A9BE', '#E8CD94'];                 // 민트 · 하늘 · 장미 · 모래
  const PXM = 1180, PY = 80;
  const BXK = n => window.BX[n], R1 = (n, k, i = 0) => BXK(n)[k][i];
  // 앱 화면은 실제 앱의 초록 한 가지
  ['w', 'q', 'p', 'r'].forEach(k => A2.M[k].splice(0, 3, '#0E7C66', '#0A5F4E', '#E3F2EE'));

  // ───────── 시간표 ─────────
  const TJ = window.TL2N, AB = {}, VOICES = []; let END = 0;
  function put(id, ks, gap) {
    AB[id] = AB[id] || {}; let prev = null;
    ks.forEach(k => { const l = TJ[id].lines[k - 1]; let s;
      if (prev === null) s = END + gap; else { const pl = TJ[id].lines[prev - 1]; s = END + (l.s - (pl.s + pl.d)); }
      AB[id][k] = { s, e: s + l.d, d: l.d }; VOICES.push({ file: l.file, start: s }); END = s + l.d; prev = k; });
  }
  put('c-s1', [1], 1.8); put('2-2', [1, 2, 3], .75);
  window.TOTAL = END + 1.9; window.VOICES = VOICES;
  const L = (id, k) => AB[id][k];

  // ───────── 카드(시안 A) ─────────
  const NMS = ['말씀', '퀴즈', '기도', '암송'], CW = 330, CH = 430, CTOP = 325, CL = i => 261 + i * 356;
  const cards = [];
  function buildCards() {
    for (let i = 0; i < 4; i++) {
      const body = $(`<div style="position:absolute;left:${CL(i)}px;top:${CTOP}px;width:${CW}px;height:${CH}px;border-radius:38px;background:${C[i]}14;border:2px solid ${C[i]}88;opacity:0;z-index:20"></div>`);
      const dv = $(`<div style="position:absolute;left:${CL(i) + 44}px;width:${CW - 88}px;top:${CTOP + CH - 86}px;height:2px;background:${C[i]}55;opacity:0;z-index:21"></div>`);
      const num = $(`<div style="position:absolute;left:${CL(i)}px;width:${CW}px;top:${CTOP + 44}px;text-align:center;font:800 36px/1 Pre;color:${C[i]};letter-spacing:.08em;opacity:0;z-index:22">0${i + 1}</div>`);
      const nm = $(`<div style="position:absolute;left:${CL(i)}px;width:${CW}px;top:${CTOP + 150}px;text-align:center;font:800 104px/1 Pre;color:#fff;opacity:0;z-index:22">${NMS[i]}</div>`);
      const st = $(`<div style="position:absolute;left:${CL(i)}px;width:${CW}px;top:${CTOP + CH - 66}px;text-align:center;font:800 34px/1 Pre;color:rgba(255,255,255,.5);opacity:0;z-index:22">아직</div>`);
      cards.push({ body, dv, num, nm, st, all: [body, dv, num, nm, st] });
    }
  }
  // ───────── 인디케이터(시안 B 링) ─────────
  const RXs = 100, RYs = 330, SPs = 100, RR = 34, RL = 2 * Math.PI * RR, rows = [];
  const NMX = RXs + 84 + 24, STX = NMX + 108 + 20;
  function buildRail() {
    for (let i = 0; i < 4; i++) {
      const y = RYs + i * SPs;
      const ring = $(`<div style="position:absolute;left:${RXs}px;top:${y}px;width:84px;height:84px;opacity:0;z-index:12"><svg width="84" height="84" viewBox="0 0 84 84" style="position:absolute;left:0;top:0;transform:rotate(-90deg)"><circle cx="42" cy="42" r="${RR}" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="6"/><circle class=arc cx="42" cy="42" r="${RR}" fill="none" stroke="${C[i]}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${RL}" stroke-dashoffset="${RL}"/></svg><div class=rn style="position:absolute;inset:0;display:grid;place-items:center;font:800 36px Pre;color:rgba(255,255,255,.45)">${i + 1}</div></div>`);
      const nm = $(`<div style="position:absolute;left:${NMX}px;top:${y}px;height:84px;line-height:84px;font:800 54px Pre;color:rgba(255,255,255,.4);opacity:0;z-index:12">${NMS[i]}</div>`);
      const st = $(`<div style="position:absolute;left:${STX}px;top:${y}px;height:84px;line-height:84px;font:700 26px Pre;color:${C[i]};opacity:0;z-index:12"></div>`);
      rows.push({ ring, nm, st, arc: ring.querySelector('.arc'), rn: ring.querySelector('.rn'), wrap: [ring, nm, st], y });
    }
    // 가는 연결 선
    const ln = $(`<div style="position:absolute;left:${RXs + 41}px;top:${RYs + 84}px;width:3px;height:${3 * SPs - 84}px;background:rgba(255,255,255,.12);opacity:0;z-index:11"></div>`);
    rows.ln = ln;
  }
  // 행이 나타난 뒤의 상태(말씀만 진행 중)
  function rowOn(i, t, active) {
    const r = rows[i];
    master.fromTo(r.arc, { strokeDashoffset: RL }, { strokeDashoffset: active ? RL * .65 : RL, duration: .7, ease: 'power2.out', immediateRender: false }, t);
    if (active) { master.to(r.nm, { color: '#fff', duration: .3 }, t); master.to(r.rn, { color: '#fff', duration: .3 }, t); master.to(r.ring, { filter: `drop-shadow(0 0 12px ${C[i]}aa)`, duration: .4 }, t);
      master.call(() => { r.st.textContent = '진행 중'; }, null, t); master.fromTo(r.st, { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: .35, immediateRender: false }, t + .1); }
  }
  // 카드 → 인디케이터 칸 변신 (시안 a · b · c)
  function morph(i, t) {
    const r = rows[i], c = cards[i], tx = RXs, ty = r.y, cx = CL(i);
    const show = t2 => { master.set([r.ring, r.nm], { opacity: 1 }, t2); };
    if (V === 'a') {            // a: 카드가 줄어들며 링 속으로 빨려 들어간다
      master.to([c.dv, c.num, c.nm, c.st], { opacity: 0, duration: .3 }, t);
      master.to(c.body, { left: tx, top: ty, width: 84, height: 84, borderRadius: 42, duration: .95, ease: 'power3.inOut' }, t);
      show(t + .95); master.to(c.body, { opacity: 0, duration: .25 }, t + .95);
      master.fromTo(r.nm, { x: -24, opacity: 0 }, { x: 0, opacity: 1, duration: .4, ease: 'power2.out', immediateRender: false }, t + .95);
      master.set(r.ring, { opacity: 0 }, 0); master.set(r.nm, { opacity: 0 }, 0);
      master.fromTo(r.ring, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .35, ease: 'back.out(2)', immediateRender: false }, t + .95);
      rowOn(i, t + 1.0, i === 0);
    } else if (V === 'b') {     // b: 카드가 접히는 가로선이 되어 날아가 인디케이터 행으로 펼쳐진다(홍보영상 이음 방식)
      master.to([c.dv, c.num, c.nm, c.st], { opacity: 0, duration: .2 }, t);
      master.to(c.body, { scaleY: .03, duration: .32, ease: 'power2.in' }, t + .05);
      master.to(c.body, { left: tx, width: 480, top: ty + 42 - CH / 2, duration: .6, ease: 'power2.inOut' }, t + .37);
      master.to(c.body, { opacity: 0, duration: .15 }, t + 1.0);
      master.fromTo([r.ring, r.nm], { opacity: 1, scaleY: .03 }, { opacity: 1, scaleY: 1, duration: .45, ease: 'back.out(1.6)', immediateRender: false }, t + .95);
      master.set([r.ring, r.nm], { opacity: 0 }, 0);
      master.set([r.ring, r.nm], { opacity: 1 }, t + .95);
      rowOn(i, t + 1.1, i === 0);
    } else {                    // c: 카드가 분해되어 번호는 링으로, 이름은 이름 자리로, 상태는 상태 자리로 날아가 조립된다
      master.to([c.dv], { opacity: 0, duration: .25 }, t);
      master.to(c.body, { left: tx, top: ty, width: 84, height: 84, borderRadius: 42, duration: .9, ease: 'power3.inOut' }, t);
      master.to(c.body, { opacity: 0, duration: .25 }, t + .85);
      const D = .95;
      master.to(c.num, { left: tx + 42 - CW / 2, top: ty + 25, duration: D, ease: 'power3.inOut', letterSpacing: '0em' }, t);
      master.call(() => { c.num.textContent = String(i + 1); }, null, t + D * .8);
      master.to(c.nm, { left: NMX + 54 - CW / 2, top: ty + 14, fontSize: 54, duration: D, ease: 'power3.inOut' }, t);
      master.to(c.st, { left: STX + 40 - CW / 2, top: ty + 28, fontSize: 26, duration: D, ease: 'power3.inOut' }, t);
      master.set([r.ring], { opacity: 0 }, 0); master.set([r.nm], { opacity: 0 }, 0);
      master.fromTo(r.ring, { opacity: 0 }, { opacity: 1, duration: .25, immediateRender: false }, t + D * .7);
      master.set(r.nm, { opacity: 1 }, t + D); master.to([c.num, c.nm, c.st], { opacity: 0, duration: .15 }, t + D);
      rowOn(i, t + D, i === 0);
    }
    sfx(t + .2, 'whoosh', .4); sfx(t + .9, 'pop', .6, 1 + i * .15);
  }

  // ───────── 폰 · 글 ─────────
  let LT;
  const head = (t, html) => { master.call(() => { document.getElementById('ht').innerHTML = html; }, null, t); master.fromTo('#ht', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .35, ease: 'power2.out', immediateRender: false }, t); };
  const set = (t, html) => master.call(() => { document.getElementById('ht2').innerHTML = html; }, null, t);
  const tagH = (s, c = C[0]) => `<span class=tag style="--c:${c}"><i></i>${s}</span>`;
  const homeR = ph => { const q = id => ph.el.querySelector('#' + id), gr = q('gr'); return { rc: id => { const e = q(id); return [gr.offsetLeft + e.offsetLeft, gr.offsetTop + e.offsetTop, e.offsetWidth, e.offsetHeight]; }, q }; };

  window.buildAll = function () {
    buildCards(); buildRail();
    LT = $(`<div id=LT style="position:absolute;left:600px;top:340px;width:540px;opacity:0;z-index:12"><div id=ht class=h1 style="font-size:68px"></div><div id=ht2 class=sub style="margin-top:30px;min-height:90px"></div></div>`);
    const c1 = L('c-s1', 1), A = L('2-2', 1), B = L('2-2', 2), D = L('2-2', 3);
    // 카드 4장이 가운데에 나타난다
    cards.forEach((c, i) => { master.fromTo(c.all, { y: 70, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'back.out(1.5)', immediateRender: false }, .25 + i * .15); sfx(.3 + i * .15, 'pop', .6, 1 + i * .1); });
    // 「먼저, 말씀 미션이에요」 — 말씀 카드가 켜진다
    master.call(() => { cards[0].st.textContent = '진행 중'; }, null, c1.s + .2);
    master.to(cards[0].st, { color: C[0], duration: .3 }, c1.s + .2);
    master.to(cards[0].body, { backgroundColor: C[0] + '26', borderColor: C[0], boxShadow: '0 0 40px ' + C[0] + '55', duration: .5 }, c1.s + .2);
    [1, 2, 3].forEach(i => master.to(cards[i].all, { opacity: .55, duration: .5 }, c1.s + .3));
    sfx(c1.s + .25, 'ding', .5, 1.2);
    // 변신
    const T0 = c1.s + 1.25;
    master.set(rows.ln, { opacity: 0 }, 0); master.to(rows.ln, { opacity: 1, duration: .6 }, T0 + 1.2);
    master.to(cards.slice(1).map(c => c.all).flat(), { opacity: 1, duration: .15 }, T0 - .05);
    cards.forEach((c, i) => morph(i, T0 + i * .15));
    // 폰이 들어온다
    const PH = phone(PXM, PY, A2.html('home', [0, 0, 0, 0]), 0); gsap.set(PH.el, { rotateY: -8, x: 1500 });
    master.fromTo(PH.el, { x: 1500, filter: 'blur(10px)' }, { x: 0, filter: 'blur(0px)', duration: 1.1, ease: 'power3.out', immediateRender: false }, T0 + .9); sfx(T0 + .9, 'whoosh', .5);
    master.set('#LT', { opacity: 1 }, A.s - .1);
    const hr = homeR(PH);
    head(A.s - .05, '말씀 카드를<br>눌러요');
    PH.spot(A.s + .2, hr.rc('c0'), .45); set(A.s + .2, tagH('말씀 카드'));
    { const p = PH.pt(hr.rc('c0')); tap(p[0], p[1], A.s + .95); }
    master.to(hr.q('c0'), { scale: .95, duration: .12, yoyo: true, repeat: 1 }, A.s + 1.25);
    PH.off(A.s + 1.55); PH.swap(A.s + 1.55, '07-말씀_pre', 0, .4); sfx(A.s + 1.55, 'whoosh', .5);
    head(B.s - .05, '오늘 이야기를<br>읽어요');
    PH.spot(B.s + .1, R1('07-말씀', '이야기'), .45); set(B.s + .1, tagH('오늘 이야기'));
    head(D.s - .05, '성경 본문도<br>읽어요');
    PH.spot(D.s + .3, R1('07-말씀', '성경'), .5); set(D.s + .3, tagH('성경 읽기'));
    PH.off(D.e + .15);
  };
})();
