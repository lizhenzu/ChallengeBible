// 영상 2-2 초반 15초 시안 — 카드(시안 A) → 왼쪽 인디케이터(시안 B 링) 변신 3가지(a · b · c). 이모지 · 기호 글자 · 그림 아이콘 없음.
(function () {
  const V = new URLSearchParams(location.search).get('v') || 'a';
  const C = ['#86CDB0', '#93B8EA', '#E7A9BE', '#E8CD94'];                 // 민트 · 하늘 · 장미 · 모래
  const PXM = 1310, PY = 80;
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
  put('c-title', [1], .6); put('c-in', [1, 2], .9); put('c-toc', [2], 2.0); put('c-s1', [1], 1.2);   // 중복 문장(m01_1 · m02_2)은 뺐다
  window.TOTAL = AB['c-s1'][1].s + 1.25 + 3.4; window.VOICES = VOICES;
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
      const st = $(`<div style="position:absolute;left:${STX}px;top:${y + 7}px;height:84px;line-height:84px;font:700 26px Pre;color:${C[i]};opacity:0;z-index:12"></div>`);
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
      // 2026-12-12 검수: 카드 몸통이 사라지는 동안 링 · 이름이 같은 자리에 겹쳐 나타나던 것(약 0.3초)을, 몸통이 먼저 사라진 뒤 링 · 이름이 나오게 시간을 나눔
      master.to(c.body, { opacity: 0, duration: .22 }, t + .8);
      master.set(r.ring, { opacity: 0 }, 0); master.set(r.nm, { opacity: 0 }, 0);
      master.fromTo(r.ring, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .35, ease: 'back.out(2)', immediateRender: false }, t + 1.0);
      master.fromTo(r.nm, { x: -24, opacity: 0 }, { x: 0, opacity: 1, duration: .4, ease: 'power2.out', immediateRender: false }, t + 1.05);
      rowOn(i, t + 1.05, i === 0);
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
    if (i === 0) sfx(t + .2, 'whoosh', .4); if (i === 3) sfx(t + .9, 'pop', .6, 1.3);
  }

  // ───────── 폰 · 글 ─────────
  let LT;
  const head = (t, html) => { master.call(() => { document.getElementById('ht').innerHTML = html; const h2 = document.getElementById('ht2'); if (h2) h2.innerHTML = ''; }, null, t); master.fromTo('#ht', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .35, ease: 'power2.out', immediateRender: false }, t); };
  const set = (t, html) => master.call(() => { document.getElementById('ht2').innerHTML = html; }, null, t);
  const tagH = (s, c = C[0]) => `<span class=tag style="--c:${c}"><i></i>${s}</span>`;
  const homeR = ph => { const q = id => ph.el.querySelector('#' + id), gr = q('gr'); return { rc: id => { const e = q(id); return [gr.offsetLeft + e.offsetLeft, q('sc').offsetTop + gr.offsetTop + e.offsetTop, e.offsetWidth, e.offsetHeight]; }, q }; };

  // ───────── 2-1 추가 부품: 동그라미 · 카드 등장 · 완료 표시 ─────────
  const CXS_ = i => CL(i) + CW / 2;
  function mkCircle(i) { return $(`<div style="position:absolute;left:${CXS_(i) - 60}px;top:${480}px;width:120px;height:120px;border-radius:50%;border:6px solid ${C[i]};box-shadow:0 0 28px ${C[i]}66;display:grid;place-items:center;font:800 62px Pre;color:#fff;opacity:0;z-index:18;background:rgba(10,13,18,.9)">${i + 1}</div>`); }
  function circIn(i, circ, t) {
    if (V === 'a') {            // a: 톡 하고 튀어나온다
      master.fromTo(circ, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: .55, ease: 'back.out(2.2)', immediateRender: false }, t);
    } else if (V === 'b') {     // b: 가는 줄이 그어졌다가 동그라미로 펼쳐진다
      const ln = $(`<div style="position:absolute;left:${CXS_(i) - 60}px;top:537px;width:120px;height:6px;border-radius:3px;background:${C[i]};box-shadow:0 0 24px ${C[i]};opacity:0;z-index:18"></div>`);
      master.fromTo(ln, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: .35, ease: 'power2.out', immediateRender: false }, t);
      master.to(ln, { opacity: 0, duration: .1 }, t + .45);
      master.set(circ, { opacity: 1 }, t + .35);
      master.fromTo(circ, { scaleY: .05 }, { scaleY: 1, duration: .5, ease: 'back.out(1.6)', immediateRender: false }, t + .35);
    } else {                    // c: 작은 조각이 모여 동그라미가 된다
      for (let k = 0; k < 6; k++) { const a = k * 1.05 + i, d = 160 + k * 22;
        const f = $(`<i style="position:absolute;left:${CXS_(i) - 8}px;top:${532}px;width:16px;height:16px;border-radius:4px;background:${C[i]};opacity:0;z-index:19"></i>`);
        master.fromTo(f, { x: Math.cos(a) * d, y: Math.sin(a) * d, opacity: 0, rotation: 0 }, { x: 0, y: 0, opacity: 1, rotation: 180, duration: .55, ease: 'power2.in', immediateRender: false }, t + k * .03);
        master.to(f, { opacity: 0, duration: .1 }, t + .62); }
      master.fromTo(circ, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .35, ease: 'back.out(2)', immediateRender: false }, t + .55);
    }
    sfx(t + .1, 'pop', .6, 1 + i * .12);
  }
  // 동그라미 → 카드 변신(느리게)
  function cardIn(i, circ, t) {
    const c = cards[i], R = (a, b) => a + Math.sin((i + 1) * b) * 300;
    if (V === 'a') {            // a: 뒤집힌다
      gsap.set(c.all, { transformPerspective: 1000, rotationY: -90, opacity: 0 });
      master.to(circ, { rotationY: 90, transformPerspective: 1000, duration: .35, ease: 'power2.in' }, t);
      master.set(circ, { opacity: 0 }, t + .36); master.set(c.all, { opacity: 1 }, t + .35);
      master.fromTo(c.all, { rotationY: -90 }, { rotationY: 0, duration: .9, ease: 'back.out(1.3)', immediateRender: false }, t + .35);
    } else if (V === 'b') {     // b: 동그라미가 가로선으로 접혔다가 카드로 펼쳐진다
      gsap.set(c.body, { scaleY: .03, scaleX: .36 });
      master.to(circ, { scaleY: .05, duration: .4, ease: 'power2.in' }, t);
      master.set(circ, { opacity: 0 }, t + .41); master.set(c.body, { opacity: 1 }, t + .41);
      master.to(c.body, { scaleY: 1, scaleX: 1, duration: .9, ease: 'back.out(1.2)' }, t + .41);
      master.fromTo([c.dv, c.num, c.nm, c.st], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .6, stagger: .1, ease: 'power2.out', immediateRender: false }, t + 1.0);
    } else {                    // c: 번호 · 이름 · 상태 조각이 날아와 조립된다
      master.to(circ, { scale: 1.3, opacity: 0, duration: .4 }, t);
      master.fromTo(c.body, { opacity: 0 }, { opacity: 1, duration: .6, immediateRender: false }, t + .3);
      [c.dv, c.num, c.nm, c.st].forEach((e, k) => { gsap.set(e, { opacity: 0 });
        master.fromTo(e, { x: R(0, 7 + k), y: R(0, 3 + k) * .6, rotation: (k - 1.5) * 22, opacity: 0 }, { x: 0, y: 0, rotation: 0, opacity: 1, duration: 1.0, ease: 'power3.out', immediateRender: false }, t + .25 + k * .1); });
    }
    sfx(t + .6, 'pop', .55, 1 + i * .15);
  }
  const badges = [];
  function buildBadges() {
    for (let i = 0; i < 4; i++) {
      const bd = $(`<div style="position:absolute;left:${CL(i) + CW - 22 - 88}px;top:${CTOP + 20}px;width:88px;height:88px;opacity:0;z-index:23"><svg width="88" height="88" viewBox="0 0 88 88" style="position:absolute;left:0;top:0;transform:rotate(-90deg)"><circle class=bgc cx="44" cy="44" r="38" fill="${C[i]}22" stroke="${C[i]}" stroke-width="5" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg><div style="position:absolute;inset:0;display:grid;place-items:center;font:800 28px Pre;color:${C[i]}">완료</div></div>`);
      badges.push({ bd, ring: bd.querySelector('.bgc') });
    }
  }
  function stamp(i, t) {
    const c = cards[i], b = badges[i];
    master.set(b.bd, { opacity: 1 }, t);
    master.fromTo(b.ring, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .6, ease: 'power2.out', immediateRender: false }, t);
    master.fromTo(b.bd.lastChild, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(2.2)', immediateRender: false }, t + .45);
    master.call(() => { c.st.textContent = '완료'; }, null, t + .5);
    master.to(c.st, { color: C[i], duration: .3 }, t + .5);
    master.to(c.body, { backgroundColor: C[i] + '30', duration: .4 }, t + .5);
    master.fromTo(c.body, { y: 0 }, { y: -12, duration: .22, yoyo: true, repeat: 1, immediateRender: false }, t + .5);
    sfx(t + .5, 'ding', .55, 1 + i * .12);
  }

  window.buildAll = function () {
    buildCards(); buildRail(); buildBadges();
    LT = null;
    // 제목(0~5.4초) — 옛 영상과 같다
    const h = 150, bw = h * .2;
    const logo = $(`<div id=lg style="position:absolute;left:0;width:1920px;top:300px;display:flex;justify-content:center;align-items:flex-end;font:900 ${h}px/1 Pre;letter-spacing:-.04em;white-space:nowrap;z-index:6"><span id=l2>성경미션</span></div>`);
    const T0_ = .6;
    // 앞 장면 「준비 끝」의 세 걸음 점이 모여 제목이 된다
    const ln0 = $(`<div style="position:absolute;left:260px;top:537px;width:1400px;height:6px;border-radius:3px;z-index:8;background:linear-gradient(90deg,transparent,#3B82F6,#F59E0B,#8B5CF6,#14B8A6,#EC4899,transparent);box-shadow:0 0 40px rgba(255,255,255,.5)"></div>`);   // 앞 장면 끝의 빛 줄에서 이어진다
    master.fromTo(ln0, { opacity: 1, scaleX: 1 }, { opacity: 0, scaleX: .55, duration: .45, ease: 'power2.in', immediateRender: false }, 0);
    // 네 미션 동그라미(0:11 과 같은 모양)가 납작해지며 빛 줄이 되고, 그 줄에서 제목이 펼쳐진다(2026-12-30 v12 C2)
    ['말씀', '퀴즈', '기도', '암송'].forEach((wd, i) => { const x0 = 525 + i * 270;
      const d = $(`<i style="position:absolute;left:${x0 - 16}px;top:494px;width:92px;height:92px;box-sizing:border-box;border:5px solid #fff;border-radius:50%;background:${['#10B981', '#3B82F6', '#EC4899', '#F59E0B'][i]};display:grid;place-items:center;font:900 30px Pre;font-style:normal;color:#fff;opacity:0;z-index:7;white-space:nowrap"><span>${wd}</span></i>`);
      master.fromTo(d, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .28, ease: 'back.out(1.8)', immediateRender: false }, .12 + i * .07);
      master.to(d, { scaleX: 1.25, scaleY: .8, duration: .2, ease: 'sine.inOut' }, 1.15);
      master.to(d.firstChild, { opacity: 0, duration: .15 }, 1.35);
      master.to(d, { x: (720 + i * 160) - (555 + i * 270), scaleX: 2.6, scaleY: .06, borderWidth: 0, duration: .45, ease: 'power1.inOut' }, 1.3);
      master.to(d, { opacity: 0, duration: .08 }, 1.72); });
    const ln = $('<div style="position:absolute;left:560px;top:537px;width:800px;height:6px;border-radius:3px;z-index:8;opacity:0;background:linear-gradient(90deg,transparent,#10B981,#3B82F6,#EC4899,#F59E0B,transparent);box-shadow:0 0 40px rgba(255,255,255,.55)"></div>');
    master.fromTo(ln, { opacity: 0, scaleX: .7 }, { opacity: 1, scaleX: 1.2, duration: .14, immediateRender: false }, 1.66);
    master.to(ln, { y: -75, scaleX: 1, duration: .25, ease: 'sine.inOut' }, 1.85);
    master.to(ln, { opacity: 0, duration: .2 }, 2.18);
    master.fromTo('#l2', { scaleY: .02, opacity: 0 }, { scaleY: 1, opacity: 1, duration: .42, ease: 'back.out(1.8)' }, 2.1);
    sfx(T0_ - .1, 'whoosh', .6); sfx(1.3, 'whoosh', .4, 1.2); sfx(2.15, 'pop', .8);
    master.to(logo, { scale: 1.04, duration: .35, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 1.9);
    const sub = $(`<div class=dim style="position:absolute;left:0;width:1920px;top:520px;text-align:center;font:600 44px Pre;color:#94A3B8;opacity:0;z-index:6"><b style="font-weight:900;color:#fff">도전<i style="font-style:normal;color:#10B981">!</i><i style="font-style:normal;color:#3B82F6">!</i><i style="font-style:normal;color:#EC4899">!</i>성경말씀</b>의 첫 번째 도전</div>`);
    master.fromTo(sub, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: 'power2.out' }, 2.8);
    // 동그라미가 나오기 전에는 제목을 화면 가운데에 둔다(v9)
    gsap.set([logo, sub], { marginTop: 90 }); master.to([logo, sub], { marginTop: 0, duration: .55, ease: 'power2.inOut' }, AB['c-toc'][2].s - 1.95);
    const chips = [['w', 360], ['q', 760], ['p', 1160], ['r', 1560]].map(([k, cx], i) => {
      const t = $(`<div style="position:absolute;left:${cx - 150}px;top:650px;width:300px;opacity:0;text-align:center;z-index:6">
        <div style="width:96px;height:96px;margin:0 auto;border-radius:50%;border:6px solid ${C[i]};box-shadow:0 0 28px ${C[i]}55;display:grid;place-items:center;font:800 52px Pre;color:#fff">${i + 1}</div>
        <div style="margin-top:20px;font:800 64px Pre;color:#fff">${NM[i]}</div></div>`);
      const CT = AB['c-toc'][2].s - 1.5;   // 4가지 미션 소개 바로 앞에 나온다(제목 장면에는 없다)
      master.fromTo(t, { y: 60, opacity: 0, scale: .8 }, { y: 0, opacity: 1, scale: 1, duration: .5, ease: 'back.out(1.8)' }, CT + i * .25); if (i % 2 === 0) sfx(CT + i * .25 + .1, 'pop', .6, 1 + i * .12);
      return t; });
    master.to([logo, sub], { y: -140, opacity: 0, duration: .8, ease: 'power2.in' }, AB['c-title'][1].e + .1);
    // 제목의 4가지 미션 동그라미 박스는 사라지지 않고, 카드 자리(가운데 줄)로 미끄러져 자리를 잡는다
    chips.forEach((ch, i) => { const cx0 = [360, 760, 1160, 1560][i], cx1 = CL(i) + CW / 2;
      master.to(ch, { x: cx1 - cx0, y: 492 - 650, duration: .7, ease: 'power2.inOut' }, AB['c-toc'][2].s - .6 + i * .05);
      master.to(ch, { scale: 1.07, duration: .9, yoyo: true, repeat: 5, ease: 'sine.inOut', transformOrigin: '50% 50%' }, AB['c-toc'][2].s + i * .25); });


    // ───── 들어가기: 제목 다음 — 첫 화면에서 성경미션을 눌러 오늘의 미션으로 들어간다(음성 m00_2a · m00_2b) ─────
    const I1 = L('c-in', 1), I2 = L('c-in', 2);
    const HT = (html, t0, t1) => { const e = $(`<div style="position:absolute;left:150px;top:440px;width:1100px;font:800 64px/1.2 Pre;letter-spacing:-.035em;color:#fff;opacity:0;z-index:12">${html}</div>`);
      master.fromTo(e, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: 'power3.out', immediateRender: false }, t0); master.to(e, { opacity: 0, duration: .3 }, t1); return e; };
    const TG = (txt, c, t0, t1) => { const e = $(`<div style="position:absolute;left:150px;top:540px;opacity:0;z-index:12"><div style="display:inline-flex;align-items:center;gap:14px;height:76px;padding:0 34px;border-radius:38px;font:800 40px Pre;background:rgba(255,255,255,.08);border:1.5px solid rgba(255,255,255,.14)"><i style="width:16px;height:16px;border-radius:50%;background:${c}"></i>${txt}</div></div>`);
      master.fromTo(e, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: .45, ease: 'power2.out', immediateRender: false }, t0); master.to(e, { opacity: 0, duration: .3 }, t1); return e; };
    HT('홈에서 성경미션을 눌러요', I1.s - .05, I2.s - .35); TG('홈', '#10B981', I1.s + .3, I2.s - .35);
    HT('오늘의 미션이 나와요', I2.s - .05, I2.e + .3); TG('미션홈', '#10B981', I2.s + .3, I2.e + .3);
    const PI = phone(PXM, PY, A2.html('home4n'), 0);
    PI.el.querySelectorAll('.st').forEach(e => e.style.display = 'none');   // 제2막 폰은 상태 줄이 따로 있어 그림 안 것은 감춘다(두 번 보이던 것)
    const vw = PI.el.querySelector('.view'), vr = vw.getBoundingClientRect(), mr = PI.el.querySelector('#m1').getBoundingClientRect();
    const m1 = [mr.left - vr.left, mr.top - vr.top, mr.width, mr.height];
    gsap.set(PI.el, { rotateY: -8, x: 1500 });
    master.fromTo(PI.el, { x: 1500, filter: 'blur(10px)' }, { x: 0, filter: 'blur(0px)', duration: 1.0, ease: 'power3.out', immediateRender: false }, I1.s - .7); sfx(I1.s - .7, 'whoosh', .5);
    PI.spot(I1.s + 2.4, m1, .45);
    const pp = PI.pt(m1); tap(pp[0] + 90, pp[1], I1.s + 3.3);
    PI.off(I2.s - .4, .2); const hw = PI.swapHTML(I2.s - .15, A2.html('homeTop', [0, 0, 0, 0]), .4); sfx(I2.s - .15, 'whoosh', .5);
    // 미션홈은 맨 위에서 열리고, 「오늘의 미션」 카드까지 내려간다(실제 앱과 같게)
    const sc = hw.querySelector('#sc'); master.to(sc, { top: 58 - +sc.dataset.sc, duration: 1.1, ease: 'power2.inOut' }, I2.s + .75); sfx(I2.s + .8, 'whoosh', .25, 1.2);
    master.to(PI.el, { x: 1500, filter: 'blur(10px)', duration: .7, ease: 'power3.in' }, I2.e + .2); sfx(I2.e + .25, 'whoosh', .3);
    const c2 = L('c-toc', 2), s1 = L('c-s1', 1), cue = [.15, .95, 1.71, 2.75];   // 2026-12-23 서연 m01_2 의 낱말 시작 시각
    kwAt(s1.s, '말씀');
    const circs = chips;   // 새 동그라미 대신 제목의 동그라미 박스를 그대로 카드로 변신시킨다
    // 「말씀, 퀴즈, 기도, 그리고 암송」 — 동그라미가 카드로 변신(한 장씩 천천히)
    [0, 1, 2, 3].forEach(i => cardIn(i, circs[i], c2.s + cue[i] - .2));
    // ───── 2-2 초반: 먼저, 말씀 미션이에요 → 카드가 인디케이터로 변신 → 폰 ─────
    master.call(() => { cards[0].st.textContent = '진행 중'; }, null, s1.s + .2);
    master.to(cards[0].st, { color: C[0], duration: .3 }, s1.s + .2);
    master.to(cards[0].body, { backgroundColor: C[0] + '26', borderColor: C[0], boxShadow: '0 0 40px ' + C[0] + '55', duration: .5 }, s1.s + .2);
    [1, 2, 3].forEach(i => master.to(cards[i].all, { opacity: .55, duration: .5 }, s1.s + .3));
    sfx(s1.s + .25, 'ding', .5, 1.2);
    const T0 = s1.s + 1.25;
    master.set(rows.ln, { opacity: 0 }, 0); master.to(rows.ln, { opacity: 1, duration: .6 }, T0 + 1.2);
    master.to(cards.slice(1).map(c => c.all).flat(), { opacity: 1, duration: .15 }, T0 - .05);
    cards.forEach((c, i) => morph(i, T0 + i * .15));
    const PH = phone(PXM, PY, A2.html('home', [0, 0, 0, 0]), 0); gsap.set(PH.el, { rotateY: -8, x: 1500 });
    master.fromTo(PH.el, { x: 1500, filter: 'blur(10px)' }, { x: 0, filter: 'blur(0px)', duration: 1.1, ease: 'power3.out', immediateRender: false }, T0 + .9); sfx(T0 + .9, 'whoosh', .5);
  };
})();
