// 영상 2 개편판 — 한 흐름(장면 이음 없음). scenes2n.html 이 부른다. 이모지 · 기호 글자 없이 SVG 그림만 쓴다.
// 규칙: 폰 화면 색은 실제 앱 색 그대로 · 화면 바깥(인디케이터 · 강조)은 홍보영상 성경미션 금색 · 괄호는 분홍 고정
(function () {
  const GOLD = '#ffd25a', GOLDA = 'rgba(255,210,90,', MC = ['#10B981', '#3B82F6', '#EC4899', '#F59E0B'];
  const PXM = 1180, PY = 80, CXL = 741;                    // 미션 폰 x · 가운데 폰 x
  const RX = 70, RY = 210, RW = 320, RH = 104, RGAP = 24;  // 왼쪽 세로 인디케이터
  const rowY = i => RY + i * (RH + RGAP);
  const BXK = n => window.BX[n], R1 = (n, k, i = 0) => BXK(n)[k][i];
  const UN = (a, b) => { const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), x2 = Math.max(a[0] + a[2], b[0] + b[2]), y2 = Math.max(a[1] + a[3], b[1] + b[3]); return [x, y, x2 - x, y2 - y]; };
  const svg = (inner, c, w = 3.4) => `<svg viewBox="0 0 48 48" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${inner}</svg>`;
  const IC = {
    retry: c => svg('<path d="M38 24a14 14 0 1 1-4.5-10.3"/><path d="M36 6v9h-9"/>', c),
    one: c => svg('<circle cx="24" cy="15" r="7"/><path d="M10 40c0-8 6-13 14-13s14 5 14 13"/>', c),
    three: c => svg('<circle cx="24" cy="15" r="6"/><path d="M13 38c0-7 5-11 11-11s11 4 11 11"/><circle cx="9" cy="20" r="4.5"/><path d="M2 36c0-5 3-8 7-8"/><circle cx="39" cy="20" r="4.5"/><path d="M46 36c0-5-3-8-7-8"/>', c),
    help: c => svg('<circle cx="24" cy="24" r="18"/><path d="M18.5 19a5.5 5.5 0 1 1 7.6 5.1c-1.4.6-2.1 1.6-2.1 3v1.4"/><circle cx="24" cy="34" r=".8" fill="' + c + '"/>', c),
    check: c => svg('<path d="M10 25l9 9 19-20"/>', c, 5)
  };

  // ───────── 시간표: 음성을 한 줄로 이어 붙인다(장면 이음이 없어서 앞뒤 빈 시간을 줄임) ─────────
  const TJ = window.TL2N, AB = {}, VOICES = []; let END = 0;
  function put(id, ks, gap) {
    AB[id] = AB[id] || {}; let prev = null;
    ks.forEach(k => { const l = TJ[id].lines[k - 1]; let s;
      if (prev === null) s = END + gap; else { const pl = TJ[id].lines[prev - 1]; s = END + (l.s - (pl.s + pl.d)); }
      AB[id][k] = { s, e: s + l.d, d: l.d }; VOICES.push({ file: l.file, start: s }); END = s + l.d; prev = k; });
  }
  put('c-title', [1], .6); put('c-toc', [1, 2], .5); put('2-1', [2, 3], .6);
  const SEQ = [['c-s1', .9], ['2-2', .75], ['2-3', .75], ['c-s2', .9], ['2-4', .75], ['2-5', .75], ['2-6', .75], ['c-s3', .9], ['2-7', .75], ['2-8', .75], ['2-9', .75], ['c-s4', .9], ['2-10', .75], ['2-11', .75], ['2-12', .75], ['c-s5', .9], ['2-13', .75], ['2-14', .75], ['c-sum', 1.0]];
  SEQ.forEach(([id, g]) => put(id, TJ[id].lines.map(l => l.k), g));
  const TOTAL_N = END + 1.8;
  window.TOTAL = TOTAL_N; window.VOICES = VOICES; window.AB = AB;
  const L = (id, k) => AB[id][k];

  // ───────── 왼쪽 세로 인디케이터 ─────────
  const rows = [];
  function buildRail() {
    for (let i = 0; i < 5; i++) {
      const past = i === 4, name = past ? '지난 날' : NM[i];
      const box = $(`<div style="position:absolute;left:${RX}px;top:${rowY(i)}px;width:${RW}px;height:${RH}px;border-radius:30px;border:2px ${past ? 'dashed' : 'solid'} rgba(255,255,255,.14);background:#0a0d12;opacity:0;z-index:12"><div class=tint style="position:absolute;inset:0;border-radius:28px;background:rgba(255,255,255,.05)"></div>
        <div class=bdg style="position:absolute;left:22px;top:24px;width:56px;height:56px;border-radius:50%;display:grid;place-items:center;font:800 30px Pre;background:rgba(255,255,255,.12);color:#cbd5e1">${past ? '' : i + 1}</div>
        <div class=nmx style="position:absolute;left:98px;top:0;height:${RH}px;line-height:${RH}px;font:800 ${past ? 40 : 46}px Pre;color:#8a95a6;letter-spacing:-.03em">${name}</div>
        <svg class=ck viewBox="0 0 48 48" style="position:absolute;right:22px;top:30px;width:44px;height:44px;opacity:0" fill="none" stroke="${GOLD}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 25l9 9 19-20" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg></div>`);
      rows.push({ tint: box.querySelector('.tint'), box, bdg: box.querySelector('.bdg'), nm: box.querySelector('.nmx'), ck: box.querySelector('.ck'), path: box.querySelector('.ck path') });
    }
  }
  const rowAct = (i, t) => { const r = rows[i]; master.to(r.box, { borderColor: GOLD, boxShadow: '0 0 36px ' + GOLDA + '.32)', duration: .45 }, t); master.to(r.tint, { backgroundColor: GOLDA + '.14)', duration: .45 }, t); master.to(r.nm, { color: '#ffffff', duration: .4 }, t); master.to(r.bdg, { backgroundColor: GOLD, color: '#1b1405', duration: .4 }, t); };
  const rowDone = (i, t) => { const r = rows[i]; master.to(r.box, { borderColor: GOLDA + '.55)', boxShadow: '0 0 0 rgba(0,0,0,0)', duration: .5 }, t); master.to(r.tint, { backgroundColor: GOLDA + '.06)', duration: .5 }, t);
    master.set(r.ck, { opacity: 1 }, t); master.fromTo(r.path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .5, ease: 'power2.out', immediateRender: false }, t);
    master.fromTo(r.box, { scale: 1 }, { scale: 1.06, duration: .2, yoyo: true, repeat: 1, immediateRender: false }, t); sfx(t, 'ding', .6, 1.1); };
  // 빛 알갱이가 날아가 해당 칸에 완료 표시를 채운다
  function starFly(row, t, fx, fy) {
    const tx = RX + RW - 44, ty = rowY(row) + RH / 2;
    const el = $(`<div style="position:absolute;left:${fx - 26}px;top:${fy - 26}px;width:52px;height:52px;border-radius:50%;opacity:0;z-index:40;background:radial-gradient(circle,#fff 0%,${GOLD} 45%,transparent 72%);box-shadow:0 0 30px ${GOLD}"></div>`);
    master.fromTo(el, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1.3, duration: .3, ease: 'back.out(2)', immediateRender: false }, t);
    master.to(el, { left: tx - 26, top: ty - 26, scale: .5, duration: .8, ease: 'power2.inOut' }, t + .35);
    master.to(el, { opacity: 0, duration: .12 }, t + 1.13); sfx(t + .05, 'pop', .7, 1.2);
    rowDone(row, t + 1.15);
  }

  // ───────── 왼쪽 글(제목 + 짧은 표시) ─────────
  let LT;
  function buildText() {
    LT = $(`<div id=LT style="position:absolute;left:450px;top:290px;width:640px;opacity:0;z-index:12"><div id=ht class=h1 style="font-size:68px"></div><div id=ht2 class=sub style="margin-top:30px;min-height:90px"></div></div>`);
  }
  const head = (t, html) => { master.call(() => { document.getElementById('ht').innerHTML = html; }, null, t); master.fromTo('#ht', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .35, ease: 'power2.out', immediateRender: false }, t); };
  const set = (t, html) => master.call(() => { document.getElementById('ht2').innerHTML = html; }, null, t);
  const tagH = (s, c = GOLD) => `<span class=tag style="--c:${c}"><i></i>${s}</span>`;
  const bigName = nm => `<div style="font:900 150px/1.05 Pre;letter-spacing:-.04em;background:linear-gradient(180deg,#fff 45%,#ffe7a3);-webkit-background-clip:text;color:transparent">${nm}</div><div style="width:220px;height:10px;border-radius:5px;background:${GOLD};margin-top:18px;box-shadow:0 0 24px ${GOLDA}.6)"></div>`;

  // ───────── 폰 한 대 만들기(멀리서 날아 들어오게 오른쪽 밖에 둔다) ─────────
  const mkPhone = (x, img, scroll) => { const ph = phone(x, PY, img, scroll || 0); gsap.set(ph.el, { rotateY: -8 }); return ph; };
  const homeHTML = (dn, wv) => A2.html('home', dn, wv);
  function homeR(ph) {
    const q = id => ph.el.querySelector('#' + id), gr = q('gr');
    const rc = id => { const e = q(id); return [gr.offsetLeft + e.offsetLeft, gr.offsetTop + e.offsetTop, e.offsetWidth, e.offsetHeight]; };
    const wk = ph.el.querySelector('.wk'), bars = ph.el.querySelector('.bars'), cols = ph.el.querySelectorAll('.bars .bc');
    const col = i => { const c = cols[i]; return [wk.offsetLeft + bars.offsetLeft + c.offsetLeft, wk.offsetTop + bars.offsetTop + c.offsetTop, c.offsetWidth, c.offsetHeight]; };
    return { rc, wk: [wk.offsetLeft, wk.offsetTop, wk.offsetWidth, wk.offsetHeight], col, grid: [gr.offsetLeft, gr.offsetTop, gr.offsetWidth, gr.offsetHeight], q, gr };
  }
  const tapAt = (ph, t, r) => { const p = ph.pt(r); tap(p[0], p[1], t); return p; };
  const pill = (txt, x, t0, t1) => { const e = $(`<div style="position:absolute;left:${x + 14}px;top:24px;width:410px;display:flex;justify-content:center;opacity:0"><span class=glass style="padding:8px 22px;border-radius:30px;font:700 24px Pre;color:#CBD5E1">${txt}</span></div>`); master.to(e, { opacity: 1, duration: .5 }, t0); if (t1) master.to(e, { opacity: 0, duration: .4 }, t1); return e; };

  // 미션 사이 이음(미션마다 딱 한 번): 옛 폰은 왼쪽으로 흘러 나가고, 큰 글자와 빛줄이 쓸고 지나가고, 새 폰이 오른쪽에서 흘러 들어온다
  function trans(i, Tc, oldPh, newPh, nm, skipPh) {
    const t0 = Tc - .5;
    if (oldPh) { oldPh.off(t0 - .15); master.to(oldPh.el, { x: -2000, filter: 'blur(10px)', duration: .9, ease: 'power3.in' }, t0); }
    master.to('#LT', { opacity: 0, duration: .3 }, t0);
    const gw = $(`<div style="position:absolute;left:0;top:250px;font:900 560px/1 Pre;letter-spacing:-.05em;white-space:nowrap;color:transparent;-webkit-text-stroke:3px ${GOLDA}.22);opacity:0">${nm}</div>`); W.insertBefore(gw, W.children[1]);
    master.fromTo(gw, { x: 1960, opacity: 1 }, { x: -1900, duration: 2.6, ease: 'none', immediateRender: false }, t0 + .1);
    const ln = $(`<div style="position:absolute;left:0;top:536px;width:700px;height:6px;border-radius:3px;opacity:0;z-index:30;background:linear-gradient(90deg,transparent,${GOLD},#fff,${GOLD},transparent);box-shadow:0 0 40px ${GOLDA}.7)"></div>`);
    master.fromTo(ln, { x: 2000, opacity: 1 }, { x: -800, duration: 1.1, ease: 'power2.inOut', immediateRender: false }, t0 + .15);
    master.to(ln, { opacity: 0, duration: .1 }, t0 + 1.3);
    sfx(t0 + .1, 'whoosh', .6);
    if (!skipPh) master.fromTo(newPh.el, { x: 1500, filter: 'blur(10px)' }, { x: 0, filter: 'blur(0px)', duration: 1.1, ease: 'power3.out', immediateRender: false }, Tc - .1);
    if (i === 4) master.fromTo(rows[4].box, { opacity: 0, x: -50 }, { opacity: 1, x: 0, duration: .5, ease: 'power2.out', immediateRender: false }, Tc - .4);
    rowAct(i, Tc - .2);
    master.set('#LT', { opacity: 1 }, Tc + .15);
    head(Tc + .15, bigName(nm)); set(Tc + .15, '');
  }

  // ═════════════ 시작: 제목 → 파노라마 → 인디케이터 ═════════════
  function opening() {
    // 제목(옛 1장면과 같은 모양)
    const h = 150, bw = h * .2;
    const logo = $(`<div id=lg style="position:absolute;left:0;width:1920px;top:300px;display:flex;justify-content:center;align-items:flex-end;gap:${h * .06}px;font:900 ${h}px/1 Pre;letter-spacing:-.04em;white-space:nowrap;z-index:6">
     <span id=l1>도전</span>
     <span style="display:inline-flex;gap:${h * .07}px;margin:0 ${h * .04}px ${h * .04}px">${[C.w, C.q, C.p].map(c => `<span class=bar style="display:flex;flex-direction:column;align-items:center;gap:${h * .08}px"><i style="width:${bw}px;height:${h * .6}px;border-radius:${bw}px;background:${c}"></i><i style="width:${bw}px;height:${bw}px;border-radius:50%;background:${c}"></i></span>`).join('')}</span>
     <span id=l2>성경미션</span></div>`);
    const T0_ = .6;
    master.from('#l1', { y: 70, opacity: 0, duration: .5, ease: 'back.out(1.6)' }, T0_);
    master.from('.bar', { y: -520, opacity: 0, duration: .8, ease: 'bounce.out', stagger: .14 }, T0_ + .12);
    master.from('#l2', { y: 70, opacity: 0, duration: .5, ease: 'back.out(1.6)' }, T0_ + .4);
    [0, 2].forEach(i => sfx(T0_ + .12 + i * .14 + .38, 'pop', .8, 1 + i * .25)); sfx(T0_ - .1, 'whoosh', .6);
    master.to(logo, { scale: 1.04, duration: .35, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 1.9);
    const sub = $(`<div class=dim style="position:absolute;left:0;width:1920px;top:520px;text-align:center;font:600 44px Pre;color:#CBD5E1;opacity:0;z-index:6">도전 성경말씀의 첫 번째 도전</div>`);
    master.fromTo(sub, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: 'power2.out' }, 2.8);
    const chips = [['w', 360], ['q', 760], ['p', 1160], ['r', 1560]].map(([k, cx], i) => {
      const t = $(`<div style="position:absolute;left:${cx - 150}px;top:650px;width:300px;opacity:0;text-align:center;z-index:6">
        <div style="width:96px;height:96px;margin:0 auto;border-radius:50%;border:6px solid ${C[k]};box-shadow:0 0 28px ${C[k]}55;display:grid;place-items:center;font:800 52px Pre;color:#fff">${i + 1}</div>
        <div style="margin-top:20px;font:800 64px Pre;color:#fff">${NM[i]}</div></div>`);
      master.fromTo(t, { y: 60, opacity: 0, scale: .8 }, { y: 0, opacity: 1, scale: 1, duration: .5, ease: 'back.out(1.8)' }, 3.7 + i * .25); if (i % 2 === 0) sfx(3.7 + i * .25 + .1, 'pop', .6, 1 + i * .12);
      return t; });
    // 제목이 위로 흘러 사라지고, 미션홈 폰이 아래에서 솟아오른다(5.4초부터)
    master.to([logo, sub], { y: -140, opacity: 0, duration: .8, ease: 'power2.in' }, 5.4);
    master.to(chips, { y: 120, opacity: 0, duration: .7, ease: 'power2.in', stagger: .04 }, 5.4);

    // ── 파노라마 흐름 ──
    const tFlow = L('c-toc', 2).s, T0c = tFlow + .26, cueOff = [.26, 1.56, 2.81, 4.16];
    const SP = 700, V = 538, R = .8, TOTD = 5 * SP, Tc = (TOTD - V * R) / V, Dp = Tc + 2 * R;
    const Fq = tau => tau <= 0 ? 0 : tau < R ? V * tau * tau / (2 * R) : tau < R + Tc ? V * R / 2 + V * (tau - R) : (x => V * R / 2 + V * Tc + V * x - V * x * x / (2 * R))(Math.min(tau - R - Tc, R));
    const easeF = u => Fq(u * Dp) / TOTD;
    const tA = T0c - (R + (SP - V * R / 2) / V);               // 말씀 폰이 가운데에 오는 순간 = 「말씀」 소리
    // 배경: 흐르는 큰 글자 + 금빛 줄기(깊이가 다른 속도)
    const ghost = $(`<div style="position:absolute;left:0;top:300px;white-space:nowrap;font:900 440px/1 Pre;letter-spacing:-.04em;color:rgba(255,255,255,.045);opacity:0">${NM.join('<span style="display:inline-block;width:260px"></span>')}</div>`);
    master.set(ghost, { opacity: 1 }, tA - 1.2); master.fromTo(ghost, { x: 1700 }, { x: 1700 - .5 * TOTD - 1100, duration: Dp, ease: easeF, immediateRender: false }, tA);
    const streaks = [];
    for (let k = 0; k < 9; k++) { const w = 260 + (k * 97) % 480, y = 90 + (k * 113) % 900, sp = .75 + (k % 4) * .22;
      const s = $(`<div style="position:absolute;left:0;top:${y}px;width:${w}px;height:3px;border-radius:2px;background:linear-gradient(90deg,transparent,${GOLD},transparent);opacity:0"></div>`); streaks.push(s);
      master.set(s, { opacity: .22 + (k % 3) * .07 }, tA - .3);
      master.fromTo(s, { x: 2100 + (k * 190) % 700 }, { x: 2100 + (k * 190) % 700 - sp * TOTD - 1500, duration: Dp, ease: easeF, immediateRender: false }, tA); }
    // 폰 6대: 미션홈(앞) · 말씀 · 퀴즈 · 기도 · 암송 · 미션홈(뒤)
    const mk = (img, i) => { const p = phone(CXL, PY, img, 0); gsap.set(p.el, { rotateY: -8, x: i * SP, scale: i === 0 ? 1 : .72, opacity: i === 0 || i === 5 ? 1 : 1 }); return p; };
    const h1 = phone(CXL, PY, homeHTML([0, 0, 0, 0]), 0); gsap.set(h1.el, { rotateY: -8, opacity: 0, y: 1100 });
    const strip = ['07-말씀_pre', '08-퀴즈_pre', '09-기도_s', '10-암송_pre'].map((n, i) => mk(n, i + 1));
    const h2 = phone(CXL, PY, homeHTML([1, 0, 0, 1]), 0); gsap.set(h2.el, { rotateY: -8, x: 5 * SP, scale: .72 });
    // 첫 미션홈 폰 등장 + 말
    master.fromTo(h1.el, { y: 1100, opacity: 1 }, { y: 0, duration: 1.0, ease: 'power3.out', immediateRender: false }, 5.9); sfx(5.95, 'whoosh', .7);
    const tgL = $(`<div id=ptag style="position:absolute;left:130px;top:430px;width:560px;opacity:0;z-index:12"><div id=pt1 class=h1 style="font-size:72px"></div><div id=pt2 class=sub style="margin-top:26px;min-height:80px"></div></div>`);
    const ph1 = txt => master.call(() => { document.getElementById('pt1').innerHTML = txt; }, null, 0);
    master.to(tgL, { opacity: 1, duration: .5 }, 6.4);
    const c1 = L('c-toc', 1);
    master.call(() => { document.getElementById('pt1').innerHTML = '오늘의 미션<br>카드 4장'; }, null, 6.4);
    master.fromTo('#pt1', { opacity: 0, x: -40 }, { opacity: 1, x: 0, duration: .6, ease: 'power3.out', immediateRender: false }, 6.4);
    const hr1 = homeR(h1);
    h1.spot(c1.s + 1.7, hr1.grid, .6); master.call(() => { document.getElementById('pt2').innerHTML = tagH('4가지 미션'); }, null, c1.s + 1.7);
    h1.off(tA - .5);
    master.to(tgL, { opacity: 0, x: -60, duration: .4 }, tA - .4);
    // 흐름: 모두 같은 느린 · 빠른 · 느린 움직임으로 왼쪽으로
    master.to(h1.el, { scale: .72, duration: R, ease: 'sine.inOut' }, tA);
    master.fromTo(h1.el, { x: 0 }, { x: -TOTD, duration: Dp, ease: easeF, immediateRender: false }, tA);
    strip.forEach((p, i) => master.fromTo(p.el, { x: (i + 1) * SP }, { x: (i + 1) * SP - TOTD, duration: Dp, ease: easeF, immediateRender: false }, tA));
    master.fromTo(h2.el, { x: 5 * SP }, { x: 0, duration: Dp, ease: easeF, immediateRender: false }, tA);
    master.to(h2.el, { scale: 1, duration: .9, ease: 'power2.out' }, tA + Dp - .9);
    strip.forEach(p => gsap.set(p.el, { opacity: 0 })); gsap.set(h2.el, { opacity: 0 });
    master.set([...strip.map(p => p.el), h2.el], { opacity: 1 }, tA - .4);
    master.to(strip.map(p => p.el), { opacity: 0, duration: .8 }, tA + Dp - 1.4);
    // 가운데에 온 폰은 살짝 커지고, 이름표가 바뀐다
    const subs = ['오늘 이야기와 성경 본문 읽기', '문제를 읽고 답 고르기', '기도문을 읽고 마음 모아 기도', '이번 주 구절 소리 내어 외우기'];
    strip.forEach((p, i) => { const Tm = tFlow + cueOff[i]; master.to(p.el, { scale: .88, duration: .6, ease: 'sine.inOut', yoyo: true, repeat: 1 }, Tm - .6); });
    NM.forEach((nm, i) => { const Tm = tFlow + cueOff[i];
      const lab = $(`<div style="position:absolute;left:0;width:1920px;top:16px;text-align:center;opacity:0;z-index:14"><div style="display:inline-block;font:900 104px/1.1 Pre;letter-spacing:-.04em;color:#fff">${nm}</div><div style="width:200px;height:9px;border-radius:5px;margin:2px auto 0;background:${GOLD};box-shadow:0 0 22px ${GOLDA}.6)"></div></div>`);
      master.fromTo([lab], { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .4, ease: 'power2.out', immediateRender: false }, Tm - .15);
      master.to([lab], { opacity: 0, duration: .35 }, Tm + 1.0); sfx(Tm, 'pop', .7, 1 + i * .15); });
    // 뒤쪽 미션홈: 카드를 누르면 시작 / 완료 표시
    const hr2 = homeR(h2), B = L('2-1', 2), D = L('2-1', 3);
    const tx2 = $(`<div id=ptag2 style="position:absolute;left:130px;top:430px;width:560px;opacity:0;z-index:12"><div id=pu1 class=h1 style="font-size:72px"></div><div id=pu2 class=sub style="margin-top:26px;min-height:80px"></div></div>`);
    const tp = (t, a, b) => { master.call(() => { document.getElementById('pu1').innerHTML = a; document.getElementById('pu2').innerHTML = b || ''; }, null, t); master.fromTo(['#pu1', '#pu2'], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .35, immediateRender: false }, t); };
    master.to(tx2, { opacity: 1, duration: .4 }, Math.max(B.s - .2, tA + Dp));
    const c1r = hr2.rc('c1'), mx = h2.o.x + c1r[0], my = h2.o.y + c1r[1];
    const Tar = Math.max(B.s + .05, tA + Dp + .1);
    h2.spot(Tar, c1r, .45); tp(Tar, '카드를 눌러서<br>시작해요', tagH('카드를 누르면 시작'));
    tap(h2.o.x + c1r[0] + c1r[2] / 2, h2.o.y + c1r[1] + c1r[3] / 2, Tar + .95);
    master.to(hr2.q('c1'), { scale: .95, duration: .12, yoyo: true, repeat: 1 }, Tar + 1.25);
    h2.spot(B.e + .2, hr2.rc('c0'), .4); tp(B.e + .2, '끝낸 미션은<br>완료 표시', tagH('끝낸 미션'));
    h2.spot(D.s + .15, (() => { const c = hr2.rc('c0'), b = hr2.q('b0'); return [c[0] + b.offsetLeft - 4, c[1] + b.offsetTop - 4, b.offsetWidth + 8, b.offsetHeight + 8]; })(), .4);
    master.fromTo(hr2.q('b0'), { scale: 1 }, { scale: 1.25, duration: .25, yoyo: true, repeat: 1, immediateRender: false }, D.s + .5); sfx(D.s + .5, 'ding', .5);
    h2.spot(D.s + 1.7, (() => { const c = hr2.rc('c3'), b = hr2.q('b3'); return [c[0] + b.offsetLeft - 4, c[1] + b.offsetTop - 4, b.offsetWidth + 8, b.offsetHeight + 8]; })(), .45);
    master.fromTo(hr2.q('b3'), { scale: 1 }, { scale: 1.25, duration: .25, yoyo: true, repeat: 1, immediateRender: false }, D.s + 2.1); sfx(D.s + 2.1, 'ding', .5, 1.12);
    h2.off(D.e + .05);

    // ── 변신: 카드 4장이 날아가 왼쪽 세로 인디케이터가 된다 ──
    const Tm0 = D.e + .15;
    master.to([ghost, ...streaks], { opacity: 0, duration: .5 }, Tm0 - .3);
    master.to(tx2, { opacity: 0, duration: .3 }, Tm0 - .1);
    const PH = mkPhone(PXM, homeHTML([0, 0, 0, 0]), 0); gsap.set(PH.el, { x: 1500 });
    const hrP = homeR(PH);
    // 카드 복제본: 가운데 폰의 카드 자리 → 인디케이터 칸 자리
    [0, 1, 2, 3].forEach(i => { const r = hr2.rc('c' + i), sx = h2.o.x + r[0], sy = h2.o.y + r[1];
      const cl = $(`<div style="position:absolute;left:${sx}px;top:${sy}px;width:${r[2]}px;height:${r[3]}px;border-radius:26px;background:${MC[i]};opacity:0;z-index:40;display:grid;place-items:center;font:800 30px Pre;color:#fff;overflow:hidden">${NM[i]}</div>`);
      master.set(cl, { opacity: 1 }, Tm0 + i * .1);
      master.to(cl, { left: RX, top: rowY(i), width: RW, height: RH, borderRadius: 30, backgroundColor: '#12161d', fontSize: 46, duration: 1.0, ease: 'power3.inOut' }, Tm0 + i * .1);
      master.set(rows[i].box, { opacity: 1 }, Tm0 + i * .1 + 1.0); master.to(cl, { opacity: 0, duration: .15 }, Tm0 + i * .1 + 1.0);
    });
    sfx(Tm0, 'whoosh', .6);
    master.to(h2.el, { x: -2000, filter: 'blur(10px)', duration: .9, ease: 'power3.in' }, Tm0 + .05);
    master.fromTo(PH.el, { x: 1500, filter: 'blur(10px)' }, { x: 0, filter: 'blur(0px)', duration: 1.1, ease: 'power3.out', immediateRender: false }, Tm0 + .55);
    return { PH, hrP, Tm0 };
  }

  // ═════════════ 미션별 ═════════════
  // 말씀 (2-2, 2-3)
  function m_word(PH, hrP) {
    const A = L('2-2', 1), A2_ = L('2-2', 2), A3 = L('2-2', 3);
    master.set('#LT', { opacity: 1 }, A.s - .6);
    // 홈 화면에서 말씀 카드를 누른다
    head(A.s - .05, '말씀 카드를<br>눌러요');
    PH.spot(A.s + .2, hrP.rc('c0'), .45); set(A.s + .2, tagH('말씀 카드'));
    tapAt(PH, A.s + .95, hrP.rc('c0')); master.to(hrP.q('c0'), { scale: .95, duration: .12, yoyo: true, repeat: 1 }, A.s + 1.25);
    PH.off(A.s + 1.55); PH.swap(A.s + 1.55, '07-말씀_pre', 0, .4); sfx(A.s + 1.55, 'whoosh', .5);
    head(A2_.s - .05, '오늘 이야기를<br>읽어요');
    PH.spot(A2_.s + .1, R1('07-말씀', '이야기'), .45); set(A2_.s + .1, tagH('오늘 이야기'));
    head(A3.s - .05, '성경 본문도<br>읽어요');
    PH.spot(A3.s + .3, R1('07-말씀', '성경'), .5); set(A3.s + .3, tagH('성경 읽기'));
    PH.off(A3.e + .15);
    const L1 = L('2-3', 1), L2 = L('2-3', 2), L3 = L('2-3', 3);
    head(L1.s - .05, '아래 버튼을<br>봐요');
    const b1 = R1('07-말씀', '혼자'), b2 = R1('07-말씀', '부모'), nav = BXK('_x').tab[0];
    PH.spot(L1.s + .7, UN(b1, b2), .5); set(L1.s + .7, tagH('둘 중 하나'));
    head(L2.s - .05, '둘 중 하나를<br>눌러요');
    PH.spot(L2.s + .3, b1, .4); set(L2.s + .3, tagH('혼자 읽었어요'));
    PH.spot(L2.s + 1.9, b2, .45); set(L2.s + 1.9, tagH('부모님께 읽어드렸어요'));
    head(L3.s - .05, '미션 완료!');
    PH.spot(L3.s - .05, b1, .3);
    const p = tapAt(PH, L3.s + .2, b1); set(L3.s + .2, tagH('혼자 읽었어요'));
    PH.swap(L3.s + .55, '07-말씀_done', 0, .35); PH.off(L3.s + .6); sfx(L3.s + .6, 'ding', .5);
    PH.spot(L3.s + 1.4, nav, .45); set(L3.s + 1.4, tagH('완료 표시'));
    starFly(0, L3.s + 2.6, p[0], p[1]);
    PH.off(L3.e + .1);
  }
  // 퀴즈 (2-4, 2-5, 2-6)
  function m_quiz(PH) {
    const X = BXK('_x');
    let a = L('2-4', 1), b = L('2-4', 2), c = L('2-4', 3);
    head(a.s - .05, '문제를<br>잘 읽어요');
    PH.spot(a.s + .1, R1('08-퀴즈', '문제'), .5); set(a.s + .1, tagH('문제'));
    head(b.s - .05, '알맞은 답을<br>골라요');
    PH.spot(b.s + .1, R1('08-퀴즈', '보기'), .45); set(b.s + .1, tagH('보기 세 개'));
    PH.spot(b.s + 1.3, X.opt[1], .4); set(b.s + 1.3, tagH('하나 고르기'));
    tapAt(PH, b.s + 1.9, X.opt[1]); PH.swap(b.s + 2.2, '08-퀴즈_sel', 0, .3);
    head(c.s - .05, '제출하기를<br>눌러요');
    PH.spot(c.s - .05, X.go[0], .4); set(c.s - .05, tagH('제출하기'));
    tapAt(PH, c.s + 1.9, X.go[0]); PH.off(c.e + .1);
    a = L('2-5', 1); b = L('2-5', 2); c = L('2-5', 3);
    PH.swap(a.s - .35, '08b-퀴즈-정답_first', 0, .35);
    head(a.s - .05, '정답!');
    PH.spot(a.s + .7, R1('08b-퀴즈-정답', '정답'), .4); set(a.s + .7, tagH('정답!'));
    master.fromTo('#ht', { scale: .6 }, { scale: 1, duration: .5, ease: 'back.out(2)', transformOrigin: '0 50%', immediateRender: false }, a.s + .7); sfx(a.s + .7, 'ding', .7);
    head(b.s - .05, '해설도<br>읽어요');
    PH.spot(b.s + .1, R1('08b-퀴즈-정답', '해설'), .5); set(b.s + .1, tagH('해설'));
    head(c.s - .05, '점수도<br>올라가요');
    const p = PH.pt(R1('08b-퀴즈-정답', '정답')); starFly(1, c.s + .1, p[0], p[1]);
    PH.off(c.e + .1);
    a = L('2-6', 1); b = L('2-6', 2); c = L('2-6', 3);
    PH.swap(a.s - .35, '08-퀴즈_wrong', 0, .35);
    pill('틀렸을 때 예시', PXM, a.s - .3, c.e + .1);
    head(a.s - .05, '오답');
    PH.spot(a.s + .6, R1('08-퀴즈', '오답'), .4); set(a.s + .6, tagH('틀리면 오답', '#EF4444'));
    master.fromTo('#ht', { x: 0 }, { x: 14, duration: .06, yoyo: true, repeat: 7, immediateRender: false }, a.s + .65);
    PH.spot(b.s + .1, R1('08-퀴즈', '남음'), .5); head(b.s - .05, '1번<br>남았어요'); set(b.s + .1, tagH('1번 남았어요'));
    head(c.s - .05, '한 번 더<br>도전!');
    const ic = $(`<div style="position:absolute;left:450px;top:700px;width:110px;height:110px;opacity:0">${IC.retry(GOLD)}</div>`);
    master.fromTo(ic, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(2)', immediateRender: false }, c.s + .1);
    master.to(ic, { rotation: -360, duration: 1.2, ease: 'power2.inOut' }, c.s + .5); sfx(c.s + .5, 'ding', .5, 1.2);
    master.to(ic, { opacity: 0, duration: .3 }, c.e + .1);
    PH.pulse(c.s + .4, 2); PH.off(c.e + .1);
  }
  // 기도 (2-7, 2-8, 2-9)
  function m_pray(PH) {
    let a = L('2-7', 1), b = L('2-7', 2), c = L('2-7', 3);
    head(a.s - .05, '기도문을<br>읽어요');
    PH.spot(a.s + .1, R1('09-기도', '기도문'), .5); set(a.s + .1, tagH('오늘의 기도문'));
    head(b.s - .05, '마음을<br>모아요');
    for (let k = 0; k < 14; k++) { const x = 1220 + (k * 53) % 380, d = 3 + (k % 4) * .5, sz = 8 + k % 3 * 4;
      const o = $(`<i style="position:absolute;left:${x}px;top:960px;width:${sz}px;height:${sz}px;border-radius:50%;background:${GOLD};opacity:0;z-index:25"></i>`);
      master.fromTo(o, { y: 0, opacity: 0 }, { y: -560, opacity: .8, duration: d, ease: 'none', immediateRender: false }, b.s + .1 + k * .12); master.to(o, { opacity: 0, duration: .5 }, b.s + .1 + k * .12 + d - .5); }
    set(b.s + .1, tagH('마음 모으기'));
    head(c.s - .05, '아래에<br>버튼이 있어요');
    PH.spot(c.s + .3, UN(R1('09-기도', '버튼', 0), R1('09-기도', '버튼', 1)), .5); set(c.s + .3, tagH('기도를 마치면'));
    PH.pulse(c.s + 1.4, 2); PH.off(c.e + .1);
    a = L('2-8', 1); b = L('2-8', 2); c = L('2-8', 3);
    const b0 = R1('09-기도', '버튼', 0), b1 = R1('09-기도', '버튼', 1);
    head(a.s - .05, '기도를<br>마쳤어요');
    PH.spot(a.s + .2, UN(b0, b1), .5); set(a.s + .2, tagH('버튼 두 개'));
    head(b.s - .05, '두 버튼<br>중에서');
    PH.spot(b.s + .3, b0, .4); set(b.s + .3, tagH('나를 위해'));
    PH.spot(b.s + 1.7, b1, .45); set(b.s + 1.7, tagH('가족 · 친구를 위해'));
    head(c.s - .05, '누구를 위해<br>기도했어요?');
    const chips = $(`<div style="position:absolute;left:450px;top:690px;display:flex;gap:26px;opacity:0;z-index:12"><div class=glass style="width:200px;padding:22px 0;border-radius:28px;text-align:center"><div style="width:84px;height:84px;margin:0 auto">${IC.one(GOLD)}</div><div style="font:700 30px Pre;margin-top:10px">나</div></div><div class=glass style="width:240px;padding:22px 0;border-radius:28px;text-align:center"><div style="width:84px;height:84px;margin:0 auto">${IC.three(GOLD)}</div><div style="font:700 30px Pre;margin-top:10px">가족 · 친구</div></div></div>`);
    master.fromTo(chips, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: 'back.out(1.6)', immediateRender: false }, c.s + .1); sfx(c.s + .15, 'pop', .6);
    master.to(chips, { opacity: 0, duration: .3 }, c.e + .1);
    PH.spot(c.s + .9, b0, .4); tapAt(PH, c.s + 1.3, b0);
    PH.off(c.e - .35); PH.swap(c.e - .3, '09b-기도-완료_s', 0, .3);
    a = L('2-9', 1); b = L('2-9', 2); c = L('2-9', 3);
    const nav = BXK('_x').tab[2];
    head(a.s - .05, '버튼을<br>누르면');
    PH.spot(a.s + .15, UN(R1('09b-기도-완료', '버튼', 0), R1('09b-기도-완료', '버튼', 1)), .5); set(a.s + .15, tagH('버튼을 누르면'));
    head(b.s - .05, '완료 표시가<br>붙어요');
    PH.spot(b.s + .1, nav, .5); set(b.s + .1, tagH('완료 표시')); sfx(b.s + .3, 'ding', .6);
    head(c.s - .05, '점수가<br>올라가요');
    const p = PH.pt(nav); starFly(2, c.s + .15, p[0], p[1]);
    PH.off(c.e + .1);
  }
  // 암송 (2-10, 2-11, 2-12)
  function m_recite(PH) {
    let a = L('2-10', 1), b = L('2-10', 2), c = L('2-10', 3);
    head(a.s - .05, '이번 주<br>구절');
    PH.spot(a.s + .1, R1('10-암송', '구절'), .5); set(a.s + .1, tagH('외울 구절'));
    head(b.s - .05, '소리 내어<br>외워요');
    const eq = $(`<div style="position:absolute;left:450px;top:720px;height:120px;display:flex;align-items:center;gap:12px;opacity:0;z-index:12">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(() => `<i style="display:block;width:16px;height:30px;border-radius:8px;background:${GOLD}"></i>`).join('')}</div>`);
    master.to(eq, { opacity: 1, duration: .3 }, b.s + .1);
    eq.querySelectorAll('i').forEach((bar, k) => master.to(bar, { height: 110, duration: .28 + (k % 3) * .06, yoyo: true, repeat: 9, ease: 'sine.inOut' }, b.s + .1 + k * .05));
    master.to(eq, { opacity: 0, duration: .3 }, c.s - .1); set(b.s + .1, tagH('소리 내어 외우기'));
    head(c.s - .05, '다 외웠으면<br>아래 버튼');
    PH.spot(c.s + .9, R1('10-암송', '암송'), .5); set(c.s + .9, tagH('암송했어요'));
    PH.off(c.e + .1);
    a = L('2-11', 1); b = L('2-11', 2); c = L('2-11', 3);
    const bb = R1('10-암송', '암송');
    head(a.s - .05, '다 외웠으면');
    PH.spot(a.s + .15, bb, .5);
    head(b.s - .05, '암송했어요를<br>눌러요'); set(b.s + .1, tagH('암송했어요'));
    const p = tapAt(PH, b.s + .9, bb); PH.off(b.s + 1.0); PH.swap(b.s + 1.2, '10b-암송-완료_s', 0, .3);
    head(c.s - .05, '점수가<br>올라가요');
    starFly(3, c.s + .1, p[0], p[1]);
    a = L('2-12', 1); b = L('2-12', 2); c = L('2-12', 3);
    const nav = BXK('_x').tab[3];
    head(a.s - .05, '완료 표시가<br>붙어요');
    PH.spot(a.s + .15, nav, .5); set(a.s + .15, tagH('완료 표시')); sfx(a.s + .3, 'ding', .5);
    head(b.s - .05, '암송 점수는');
    PH.spot(b.s + .1, R1('10b-암송-완료', '주1'), .5); set(b.s + .1, tagH('암송 점수'));
    head(c.s - .05, '한 주에<br>한 번만');
    const days = ['월', '화', '수', '목', '금', '토', '일'];
    const cal = $(`<div style="position:absolute;left:450px;top:690px;display:flex;gap:12px;opacity:0;z-index:12">${days.map((d, k) => `<div class=glass style="width:86px;height:112px;border-radius:22px;text-align:center;padding-top:14px"><div class=dim style="font:700 24px Pre">${d}</div><div class=stamp style="width:48px;height:48px;margin:12px auto 0;border-radius:50%;opacity:0">${k === 1 ? IC.check(GOLD) : ''}</div></div>`).join('')}</div>`);
    master.fromTo(cal, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .5, immediateRender: false }, c.s + .1); sfx(c.s + .2, 'pop', .6);
    master.fromTo(cal.querySelectorAll('.stamp')[1], { opacity: 0, scale: 2.4 }, { opacity: 1, scale: 1, duration: .3, ease: 'power3.in', immediateRender: false }, c.s + 1.2); sfx(c.s + 1.45, 'tap', .9);
    master.to(cal, { opacity: 0, duration: .3 }, c.e + .1);
    PH.off(c.e + .1);
  }
  // 지난 날 (2-13, 2-14)
  function m_past(PH) {
    let a = L('2-13', 1), b = L('2-13', 2), c = L('2-13', 3);
    const hr = homeR(PH);
    pill('예시 화면', PXM, a.s - .3, L('2-14', 3).e + .1);
    head(a.s - .05, '깜빡한<br>날이 있나요?');
    const q = $(`<div style="position:absolute;left:450px;top:690px;width:110px;height:110px;opacity:0;z-index:12">${IC.help(GOLD)}</div>`);
    master.fromTo(q, { opacity: 0, scale: .4, rotation: -20 }, { opacity: 1, scale: 1, rotation: 0, duration: .5, ease: 'back.out(2)', immediateRender: false }, a.s + .3);
    master.to(q, { rotation: 12, duration: .5, yoyo: true, repeat: 3, ease: 'sine.inOut' }, a.s + .9);
    master.to(q, { opacity: 0, duration: .3 }, b.s - .1);
    head(b.s - .05, '최근 7일<br>막대에서');
    PH.spot(b.s + .2, hr.wk, .5); set(b.s + .2, tagH('최근 7일'));
    PH.spot(b.s + 2.4, hr.col(5), .45); set(b.s + 2.4, tagH('어제 날짜'));
    tapAt(PH, b.s + 3.4, hr.col(5));
    head(c.s - .05, '어제 미션도<br>할 수 있어요');
    PH.pulse(c.s + .3, 3); PH.off(c.e + .1);
    a = L('2-14', 1); b = L('2-14', 2); c = L('2-14', 3);
    PH.swap(a.s - .35, '06c-미션홈-지난날-할수있음', 0, .4);
    const an = R1('06c-미션홈-지난날-할수있음', '안내');
    head(a.s - .05, '어제 미션<br>화면이 열려요');
    PH.spot(b.s + .1, an, .5); head(b.s - .05, '위의 안내<br>카드를 읽어요'); set(b.s + .1, tagH('안내 카드'));
    head(c.s - .05, '어제까지는<br>이어서 할 수 있어요');
    const clock = $(`<div style="position:absolute;left:450px;top:700px;width:130px;height:130px;opacity:0;z-index:12"><svg viewBox="0 0 48 48" fill="none" stroke="${GOLD}" stroke-width="3.4" stroke-linecap="round"><circle cx="24" cy="24" r="18"/><g id="hand" style="transform-origin:24px 24px"><path d="M24 24V11"/></g><path d="M24 24l7 4"/></svg></div>`);
    master.fromTo(clock, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(2)', immediateRender: false }, c.s + .1);
    master.fromTo(clock.querySelector('#hand'), { rotation: 0 }, { rotation: -330, duration: 1.4, ease: 'power2.inOut', immediateRender: false }, c.s + .6); sfx(c.s + .6, 'tick', 1.6); sfx(c.s + 1.1, 'tick', 1.6); sfx(c.s + 1.6, 'tick', 1.6); sfx(c.s + 2.0, 'ding', .6);
    master.to(clock, { opacity: 0, duration: .3 }, c.e + .1);
    PH.off(c.e + .1);
  }
  // 맺음
  function ending(PH) {
    const s1 = L('c-sum', 1), s2 = L('c-sum', 2), s3 = L('c-sum', 3);
    master.to(PH.el, { x: -2000, filter: 'blur(10px)', duration: .9, ease: 'power3.in' }, s1.s - .5); sfx(s1.s - .5, 'whoosh', .6);
    master.to('#LT', { opacity: 0, duration: .3 }, s1.s - .5);
    rowDone(4, s1.s + .4);
    // 첫 문장: 네 칸이 모두 금색으로 켜진다
    [0, 1, 2, 3].forEach(i => master.to(rows[i].nm, { color: '#fff', duration: .4 }, s1.s + .3 + i * .15));
    const sm = $(`<div style="position:absolute;left:450px;width:1400px;top:400px;text-align:center;opacity:0;z-index:12"><div class=h1 style="font-size:112px;white-space:nowrap">오늘 알아본 네 가지 미션</div><div style="width:240px;height:10px;border-radius:5px;background:${GOLD};margin:24px auto 0;box-shadow:0 0 24px ${GOLDA}.6)"></div></div>`);
    master.fromTo(sm, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'power3.out', immediateRender: false }, s1.s + .1);
    master.to(sm, { opacity: 0, y: -30, duration: .4 }, s2.s - .35);
    const ver = ['읽고', '풀고', '기도하고', '외워요'], off = [.0, 1.25, 2.4, 3.6], vs = [], mp = [];
    const shots = ['07-말씀_done', '08b-퀴즈-정답_first', '09b-기도-완료_s', '10b-암송-완료_s'], cx = [640, 980, 1320, 1660];
    ver.forEach((v, i) => { const q = phone(cx[i] - 219, PY, shots[i], 0); gsap.set(q.el, { rotateY: -8, scale: .56, x: 1500, opacity: 0 }); mp.push(q.el);
      master.set(q.el, { opacity: 1 }, s2.s + off[i] - .5);
      master.to(q.el, { x: 0, duration: .9, ease: 'power3.out' }, s2.s + off[i] - .5);
      master.fromTo(q.el, { scale: .56 }, { scale: .64, duration: .35, yoyo: true, repeat: 1, ease: 'sine.inOut', immediateRender: false }, s2.s + off[i] + .2);
      const e = $(`<div style="position:absolute;left:${cx[i] - 170}px;width:340px;top:150px;text-align:center;font:800 62px Pre;color:${GOLD};opacity:0;z-index:12;text-shadow:0 0 30px ${GOLDA}.4)">${v}</div>`); vs.push(e);
      master.fromTo(e, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: 'back.out(1.6)', immediateRender: false }, s2.s + off[i]);
      master.fromTo(rows[i].box, { scale: 1 }, { scale: 1.07, duration: .3, yoyo: true, repeat: 1, immediateRender: false }, s2.s + off[i]); sfx(s2.s + off[i] + .1, 'ding', .5, 1 + i * .12); });
    master.to([...vs, ...mp], { opacity: 0, duration: .45 }, s3.s - .2);
    const fin = $(`<div style="position:absolute;left:450px;width:1400px;top:380px;text-align:center;opacity:0;z-index:12"><div class=h1 style="font-size:132px;white-space:nowrap">말씀과 함께 자라요</div><div style="width:260px;height:10px;border-radius:5px;background:${GOLD};margin:26px auto 0;box-shadow:0 0 26px ${GOLDA}.6)"></div></div>`);
    master.fromTo(fin, { scale: .75, opacity: 0 }, { scale: 1, opacity: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, s3.s); sfx(s3.s + .05, 'pop', .8, .9);
    [0, 1, 2, 3, 4].forEach(i => master.fromTo(rows[i].box, { scale: 1 }, { scale: 1.06, duration: .25, yoyo: true, repeat: 1, immediateRender: false }, s3.s + .3 + i * .08)); sfx(s3.s + .4, 'ding', .6, 1.5);
  }

  // ═════════════ 전체 조립 ═════════════
  window.buildAll = function () {
    buildRail(); buildText();
    const { PH, hrP, Tm0 } = opening();
    // 말씀
    const Tw = L('c-s1', 1).s; trans(0, Tw, null, PH, '말씀', true);
    // 말씀 폰은 변신 끝에서 들어오므로 이음의 폰 이동은 opening 이 맡는다(중복 방지)
    m_word(PH, hrP);
    // 퀴즈
    const P2 = mkPhone(PXM, '08-퀴즈_pre', 0); gsap.set(P2.el, { x: 1500 });
    trans(1, L('c-s2', 1).s, PH, P2, '퀴즈');
    m_quiz(P2);
    const P3 = mkPhone(PXM, '09-기도_s', 0); gsap.set(P3.el, { x: 1500 });
    trans(2, L('c-s3', 1).s, P2, P3, '기도'); m_pray(P3);
    const P4 = mkPhone(PXM, '10-암송_pre', 0); gsap.set(P4.el, { x: 1500 });
    trans(3, L('c-s4', 1).s, P3, P4, '암송'); m_recite(P4);
    const P5 = mkPhone(PXM, homeHTML([1, 1, 1, 1], [0, 0, 0, 0, 0, 0, 5]), 0); gsap.set(P5.el, { x: 1500 });
    trans(4, L('c-s5', 1).s, P4, P5, '지난 날'); m_past(P5);
    ending(P5);
  };
})();
