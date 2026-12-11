// 영상 2 개편판 — 한 흐름(장면 이음 없음). scenes2n.html 이 부른다. 이모지 · 기호 글자 없이 SVG 그림만 쓴다.
// 규칙: 폰 화면 색은 실제 앱 색 그대로 · 화면 바깥(인디케이터 · 강조)은 홍보영상 성경미션 금색 · 괄호는 분홍 고정
(function () {
  const GOLD = '#ffd25a', GOLDA = 'rgba(255,210,90,', MC = ['#10B981', '#3B82F6', '#EC4899', '#F59E0B'];
  const PXM = 1180, PY = 80, CXL = 741;                    // 미션 폰 x · 가운데 폰 x
  const RX = 70, RY = 290, RW = 320, RH = 104, RGAP = 24;  // 왼쪽 세로 인디케이터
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

  // ───────── 시간표(부분별): 음성을 한 줄로 이어 붙인다 ─────────
  const QS = new URLSearchParams(location.search), PT = +(QS.get('part') || 1), V = QS.get('v') || 'a';
  const TJ = window.TL2N, AB = {}, VOICES = []; let END = 0;
  function put(id, ks, gap) {
    AB[id] = AB[id] || {}; let prev = null;
    ks.forEach(k => { const l = TJ[id].lines[k - 1]; let s;
      if (prev === null) s = END + gap; else { const pl = TJ[id].lines[prev - 1]; s = END + (l.s - (pl.s + pl.d)); }
      AB[id][k] = { s, e: s + l.d, d: l.d }; VOICES.push({ file: l.file, start: s }); END = s + l.d; prev = k; });
  }
  let TAIL;
  if (PT === 1) { put('c-title', [1], .6); put('c-toc', [1, 2], .5); put('2-1', [2, 3], .6); TAIL = 3.4; }
  else if (PT === 2) {
    [['c-s1', .8], ['2-2', .75], ['2-3', .75], ['c-s2', .9], ['2-4', .75], ['2-5', .75], ['c-s3', .9], ['2-7', .75], ['2-8', .75], ['2-9', .75], ['c-s4', .9], ['2-10', .75], ['2-11', .75], ['2-12', .75]]
      .forEach(([id, g]) => put(id, TJ[id].lines.map(l => l.k), g)); TAIL = 1.8;
  } else { put('c-sum', [1, 2, 3], .8); TAIL = 2.6; }
  window.TOTAL = END + TAIL; window.VOICES = VOICES; window.AB = AB;
  const L = (id, k) => AB[id][k];
  const PINK = '#ff4fa3';   // 홍보영상 「4」 색

  // ───────── 왼쪽 세로 인디케이터(4칸) ─────────
  const rows = [];
  function buildRail(init) {
    for (let i = 0; i < 4; i++) {
      const box = $(`<div style="position:absolute;left:${RX}px;top:${rowY(i)}px;width:${RW}px;height:${RH}px;border-radius:30px;border:2px solid rgba(255,255,255,.14);background:#0a0d12;opacity:${init === 'hide' ? 0 : 1};z-index:12"><div class=tint style="position:absolute;inset:0;border-radius:28px;background:rgba(255,255,255,.05)"></div>
        <div class=bdg style="position:absolute;left:22px;top:24px;width:56px;height:56px;border-radius:50%;display:grid;place-items:center;font:800 30px Pre;background:rgba(255,255,255,.12);color:#cbd5e1">${i + 1}</div>
        <div class=nmx style="position:absolute;left:98px;top:0;height:${RH}px;line-height:${RH}px;font:800 46px Pre;color:#8a95a6;letter-spacing:-.03em">${NM[i]}</div>
        <svg class=ck viewBox="0 0 48 48" style="position:absolute;right:22px;top:30px;width:44px;height:44px;opacity:0" fill="none" stroke="${GOLD}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 25l9 9 19-20" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg></div>`);
      const r = { tint: box.querySelector('.tint'), box, bdg: box.querySelector('.bdg'), nm: box.querySelector('.nmx'), ck: box.querySelector('.ck'), path: box.querySelector('.ck path') };
      rows.push(r);
      if (init === 'done') { gsap.set(r.box, { borderColor: GOLDA + '.55)' }); gsap.set(r.tint, { backgroundColor: GOLDA + '.06)' }); gsap.set(r.nm, { color: '#fff' }); gsap.set(r.bdg, { backgroundColor: GOLD, color: '#1b1405' }); gsap.set(r.ck, { opacity: 1 }); gsap.set(r.path, { strokeDashoffset: 0 }); }
    }
  }
  const rowAct = (i, t) => { const r = rows[i]; master.to(r.box, { borderColor: GOLD, boxShadow: '0 0 36px ' + GOLDA + '.32)', duration: .45 }, t); master.to(r.tint, { backgroundColor: GOLDA + '.14)', duration: .45 }, t); master.to(r.nm, { color: '#ffffff', duration: .4 }, t); master.to(r.bdg, { backgroundColor: GOLD, color: '#1b1405', duration: .4 }, t); };
  const rowDone = (i, t) => { const r = rows[i]; master.to(r.box, { borderColor: GOLDA + '.55)', boxShadow: '0 0 0 rgba(0,0,0,0)', duration: .5 }, t); master.to(r.tint, { backgroundColor: GOLDA + '.06)', duration: .5 }, t);
    master.set(r.ck, { opacity: 1 }, t); master.fromTo(r.path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .5, ease: 'power2.out', immediateRender: false }, t);
    master.fromTo(r.box, { scale: 1 }, { scale: 1.06, duration: .2, yoyo: true, repeat: 1, immediateRender: false }, t); sfx(t, 'ding', .6, 1.1); };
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
  // ═════════════ 미션 사이 이음(미션마다 딱 한 번) — 시안 a · b · c ═════════════
  function ringPulse(x, y, t, big = 2.6) {
    const r = $(`<div style="position:absolute;left:${x - 30}px;top:${y - 30}px;width:60px;height:60px;border-radius:50%;border:6px solid ${GOLD};opacity:0;z-index:30;box-shadow:0 0 30px ${GOLDA}.6)"></div>`);
    master.fromTo(r, { opacity: .9, scale: .5 }, { opacity: 0, scale: big * 3, duration: 1.1, ease: 'power2.out', immediateRender: false }, t);
  }
  function trans(i, Tc, oldPh, newPh, nm) {
    const t0 = Tc - .5, rx = RX + RW / 2, ry = rowY(i) + RH / 2;
    master.to('#LT', { opacity: 0, duration: .3 }, t0);
    rowAct(i, Tc - .3); sfx(t0 + .1, 'whoosh', .6);
    if (oldPh) oldPh.off(t0 - .15);
    if (V === 'a') {            // a: 흐름 — 옛 폰은 왼쪽으로 흘러 나가고 큰 글자 · 빛줄이 쓸고 지나가고 새 폰이 오른쪽에서 흘러 들어온다
      if (oldPh) master.to(oldPh.el, { x: -2000, filter: 'blur(10px)', duration: .9, ease: 'power3.in' }, t0);
      const gw = $(`<div style="position:absolute;left:0;top:250px;font:900 560px/1 Pre;letter-spacing:-.05em;white-space:nowrap;color:transparent;-webkit-text-stroke:3px ${GOLDA}.22);opacity:0">${nm}</div>`); W.insertBefore(gw, W.children[1]);
      master.fromTo(gw, { x: 1960, opacity: 1 }, { x: -1900, duration: 2.6, ease: 'none', immediateRender: false }, t0 + .1);
      const ln = $(`<div style="position:absolute;left:0;top:536px;width:700px;height:6px;border-radius:3px;opacity:0;z-index:30;background:linear-gradient(90deg,transparent,${GOLD},#fff,${GOLD},transparent);box-shadow:0 0 40px ${GOLDA}.7)"></div>`);
      master.fromTo(ln, { x: 2000, opacity: 1 }, { x: -800, duration: 1.1, ease: 'power2.inOut', immediateRender: false }, t0 + .15); master.to(ln, { opacity: 0, duration: .1 }, t0 + 1.3);
      master.fromTo(newPh.el, { x: 1500, filter: 'blur(10px)' }, { x: 0, filter: 'blur(0px)', duration: 1.1, ease: 'power3.out', immediateRender: false }, Tc - .1);
    } else if (V === 'b') {     // b: 포털 — 인디케이터 칸에서 금빛 원이 퍼지며 새 미션 화면이 열린다
      const wr = $(`<div style="position:absolute;inset:0;overflow:hidden;pointer-events:none;clip-path:circle(0px at ${rx}px ${ry}px)"></div>`);
      wr.appendChild(newPh.el); gsap.set(newPh.el, { x: 0 });
      master.fromTo(wr, { clipPath: `circle(0px at ${rx}px ${ry}px)` }, { clipPath: `circle(2500px at ${rx}px ${ry}px)`, duration: 1.3, ease: 'power2.in', immediateRender: false }, Tc - .3);
      [0, .25, .5].forEach(d => ringPulse(rx, ry, Tc - .3 + d, 4));
      if (oldPh) master.set(oldPh.el, { opacity: 0 }, Tc + 1.05);
    } else {                    // c: 3D 회전 — 옛 폰이 옆으로 돌아 사라지고 새 폰이 돌아 들어온다
      gsap.set(newPh.el, { x: 0, opacity: 0, transformPerspective: 1400 });
      if (oldPh) master.to(oldPh.el, { rotationY: -85, transformPerspective: 1400, opacity: 0, duration: .75, ease: 'power2.in' }, t0 + .05);
      master.fromTo(newPh.el, { rotationY: 85, opacity: 0 }, { rotationY: -8, opacity: 1, duration: 1.1, ease: 'power3.out', immediateRender: false }, Tc - .1);
      ringPulse(rx, ry, Tc - .3, 3);
      const fl = $(`<div style="position:absolute;left:${PXM + 20}px;top:930px;width:400px;height:60px;border-radius:50%;opacity:0;background:radial-gradient(ellipse,${GOLDA}.45),transparent 70%)"></div>`);
      master.fromTo(fl, { opacity: 0 }, { opacity: 1, duration: .8, immediateRender: false }, Tc); master.to(fl, { opacity: 0, duration: .8 }, Tc + 1.6);
    }
    master.set('#LT', { opacity: 1 }, Tc + .15);
    head(Tc + .15, bigName(nm)); set(Tc + .15, '');
    if (V === 'b') master.fromTo('#ht', { scale: .4 }, { scale: 1, transformOrigin: '0 50%', duration: .7, ease: 'back.out(2)', immediateRender: false }, Tc + .15);
    if (V === 'c') master.fromTo('#ht', { rotationX: -90, transformPerspective: 800 }, { rotationX: 0, duration: .8, ease: 'power3.out', immediateRender: false }, Tc + .15);
  }

  // ═════════════ 미션 카드(그린 카드 · 화면 이미지 아님) · 동그라미 · 「4」 흩어짐 ═════════════
  const CD = [['오늘 이야기와<br>성경 본문 읽기', '+1점'], ['문제를 읽고<br>답 고르기', '+1점'], ['기도문을 읽고<br>마음 모아 기도', '+2점'], ['이번 주 구절<br>소리 내어 외우기', '+1점']];
  const CW = 340, CH = 420, CT = 351, CXS = [653, 995, 1337, 1679];
  function mkCard(i, geo) {
    geo = geo || { cx: CXS[i], top: CT, k: .9 }; const k = geo.k, w = CW * k, h = CH * k;
    const cd = $(`<div style="position:absolute;left:${geo.cx - w / 2}px;top:${geo.top}px;width:${w}px;height:${h}px;border-radius:${36 * k}px;background:linear-gradient(160deg,${MC[i]},color-mix(in srgb,${MC[i]} 55%,#000));opacity:0;z-index:20;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.5)">
      <div class=ct style="position:absolute;left:0;top:0;width:${CW}px;height:${CH}px;padding:30px;transform:scale(${k});transform-origin:0 0">
        <div style="width:96px;height:96px;border-radius:26px;background:rgba(255,255,255,.2);padding:16px">${ICON[KS[i]]('#fff')}</div>
        <div style="font:800 84px/1.1 Pre;margin-top:22px;color:#fff">${NM[i]}</div>
        <div style="font:600 30px/1.4 Pre;margin-top:12px;color:rgba(255,255,255,.9)">${CD[i][0]}</div>
        <div style="position:absolute;right:28px;bottom:24px;font:800 36px Pre;color:#fff">${CD[i][1]}</div>
        <div class=dn style="position:absolute;left:30px;bottom:22px;padding:8px 24px;border-radius:26px;background:${GOLD};color:#1b1405;font:800 32px Pre;opacity:0">완료</div></div>
      <div class=cnm style="position:absolute;inset:0;display:grid;place-items:center;font:800 30px Pre;color:#fff;opacity:0">${NM[i]}</div>
      <svg class=stp viewBox="0 0 80 80" style="position:absolute;right:${22 * k}px;top:${22 * k}px;width:${84 * k}px;height:${84 * k}px;opacity:0"><circle class=rg cx="40" cy="40" r="30" fill="rgba(255,255,255,.18)" stroke="#fff" stroke-width="6" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/><path class=ch d="M26 41l10 10 18-22" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg></div>`);
    return { cd, ct: cd.querySelector('.ct'), cnm: cd.querySelector('.cnm'), stp: cd.querySelector('.stp'), rg: cd.querySelector('.rg'), ch: cd.querySelector('.ch'), dn: cd.querySelector('.dn'), geo, k };
  }
  function mkCircle(i) { return $(`<div style="position:absolute;left:${CXS[i] - 60}px;top:${540 - 60}px;width:120px;height:120px;border-radius:50%;border:6px solid ${MC[i]};box-shadow:0 0 28px ${MC[i]}66;display:grid;place-items:center;font:800 62px Pre;color:#fff;opacity:0;z-index:18;background:rgba(10,13,18,.9)">${i + 1}</div>`); }
  function burst(x, y, t, n = 10, col = GOLD) {
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + .3, d = 90 + (k % 3) * 40;
      const p = $(`<i style="position:absolute;left:${x - 6}px;top:${y - 6}px;width:12px;height:12px;border-radius:50%;background:${col};opacity:0;z-index:35;box-shadow:0 0 14px ${col}"></i>`);
      master.fromTo(p, { opacity: 1, x: 0, y: 0, scale: 1 }, { x: Math.cos(a) * d, y: Math.sin(a) * d, opacity: 0, scale: .3, duration: .8, ease: 'power2.out', immediateRender: false }, t); }
  }
  // 동그라미 → 카드 변신
  function cardIn(c, circ, i, t) {
    const g = c.geo;
    if (V === 'a') {            // a: 뒤집기
      gsap.set(c.cd, { rotationY: -90, transformPerspective: 1000 });
      master.to(circ, { rotationY: 90, transformPerspective: 1000, duration: .25, ease: 'power2.in' }, t);
      master.set(circ, { opacity: 0 }, t + .26); master.set(c.cd, { opacity: 1 }, t + .26);
      master.fromTo(c.cd, { rotationY: -90 }, { rotationY: 0, duration: .55, ease: 'back.out(1.5)', immediateRender: false }, t + .26);
    } else if (V === 'b') {     // b: 액체처럼 퍼지기
      const cw = 120;
      master.set(c.cd, { left: g.cx - cw / 2, top: 540 - cw / 2, width: cw, height: cw, borderRadius: cw / 2, opacity: 1 }, t);
      master.set(circ, { opacity: 0 }, t + .01); gsap.set(c.ct, { opacity: 0 });
      master.to(c.cd, { left: g.cx - CW * g.k / 2, top: g.top, width: CW * g.k, height: CH * g.k, borderRadius: 36 * g.k, duration: .85, ease: 'elastic.out(1,.55)' }, t);
      master.to(c.ct, { opacity: 1, duration: .3 }, t + .35);
      ringPulse(g.cx, 540, t, 3);
    } else {                    // c: 빛 줄이 훑고 내려가며 그려진다
      gsap.set(c.cd, { clipPath: 'inset(0 0 100% 0)' });
      master.to(circ, { scale: 1.4, opacity: 0, duration: .3 }, t);
      master.set(c.cd, { opacity: 1 }, t + .1);
      master.fromTo(c.cd, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: .7, ease: 'power2.inOut', immediateRender: false }, t + .1);
      const sc = $(`<div style="position:absolute;left:${g.cx - CW * g.k / 2 - 20}px;top:${g.top}px;width:${CW * g.k + 40}px;height:6px;border-radius:3px;background:#fff;box-shadow:0 0 30px ${GOLD};opacity:0;z-index:25"></div>`);
      master.fromTo(sc, { opacity: 1, y: 0 }, { y: CH * g.k, duration: .7, ease: 'power2.inOut', immediateRender: false }, t + .1); master.to(sc, { opacity: 0, duration: .1 }, t + .8);
    }
    sfx(t + .1, 'pop', .7, 1 + i * .15);
  }
  // 카드 → 인디케이터 칸으로 변신해 들어간다
  function cardDock(c, i, t, row = true) {
    const T = { left: RX, top: rowY(i), width: RW, height: RH, borderRadius: 30 };
    master.to(c.ct, { opacity: 0, duration: .25 }, t); master.to(c.cnm, { opacity: 1, duration: .3 }, t + .25);
    if (V === 'a') {            // 호를 그리며
      master.to(c.cd, { left: RX, width: RW, height: RH, borderRadius: 30, duration: .85, ease: 'power2.inOut' }, t);
      master.to(c.cd, { top: rowY(i), duration: .85, ease: 'power3.in' }, t);
    } else if (V === 'b') {     // 쭉 늘었다 줄며
      master.to(c.cd, Object.assign({ duration: .85, ease: 'back.inOut(1.3)' }, T), t);
      master.to(c.cd, { scaleX: 1.1, scaleY: .92, duration: .25, yoyo: true, repeat: 1 }, t + .15);
    } else {                    // 접히는 가로선(홍보영상 기본)으로 접혀 날아가 펼쳐진다
      master.to(c.cd, { scaleY: .03, duration: .3, ease: 'power2.in' }, t);
      master.to(c.cd, { left: RX, width: RW, top: rowY(i) + RH / 2 - CH * c.geo.k / 2, duration: .6, ease: 'power2.inOut' }, t + .3);
    }
    const tEnd = t + .95;
    if (row) { master.set(rows[i].box, { opacity: 1 }, tEnd - .05); if (V === 'c') master.fromTo(rows[i].box, { scaleY: .03 }, { scaleY: 1, duration: .35, ease: 'back.out(1.6)', immediateRender: false }, tEnd - .05); }
    master.to(c.cd, { opacity: 0, duration: .2 }, tEnd);
    sfx(t + .5, 'tok', .6);
  }
  // 인디케이터 칸에서 카드가 다시 나타난다
  function cardSpawn(c, i, t) {
    const g = c.geo;
    master.set(c.cd, { left: RX, top: rowY(i), width: RW, height: RH, borderRadius: 30, opacity: 0, scaleX: 1, scaleY: 1, rotationY: 0, clipPath: 'none' }, t);
    master.set(c.ct, { opacity: 0 }, t); master.set(c.cnm, { opacity: 1 }, t);
    master.to(c.cd, { opacity: 1, duration: .15 }, t + .01);
    master.to(c.cd, { left: g.cx - CW * g.k / 2, top: g.top, width: CW * g.k, height: CH * g.k, borderRadius: 36 * g.k, duration: .95, ease: V === 'b' ? 'elastic.out(1,.6)' : 'power3.inOut' }, t + .02);
    master.to(c.cnm, { opacity: 0, duration: .25 }, t + .4); master.to(c.ct, { opacity: 1, duration: .35 }, t + .5);
    if (V === 'a') master.fromTo(c.cd, { rotationY: 180, transformPerspective: 1000 }, { rotationY: 360, duration: .95, ease: 'power2.inOut', immediateRender: false }, t + .02);
    sfx(t + .5, 'pop', .6, 1 + i * .12);
  }
  // 카드에 완료 동그라미가 쳐지고 완료 표시가 붙는다
  function cardStamp(c, i, t) {
    master.set(c.stp, { opacity: 1 }, t);
    master.to(c.rg, { strokeDashoffset: 0, duration: .5, ease: 'power2.out' }, t); master.to(c.ch, { strokeDashoffset: 0, duration: .35, ease: 'power2.out' }, t + .45);
    master.fromTo(c.dn, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(2.4)', transformOrigin: '0 100%', immediateRender: false }, t + .7);
    master.to(c.cd, { boxShadow: `0 0 0 5px ${GOLD},0 24px 60px rgba(0,0,0,.5)`, duration: .4 }, t + .7);
    master.fromTo(c.cd, { y: 0 }, { y: -14, duration: .25, yoyo: true, repeat: 1, immediateRender: false }, t + .7);
    sfx(t + .75, 'ding', .6, 1 + i * .12);
    if (V !== 'a') burst(c.geo.cx + CW * c.k / 2 - 50, c.geo.top + 50, t + .5, V === 'b' ? 10 : 14);
  }
  // 「4」 글자 모양 알갱이가 모였다가 흩어져 4가지 미션 동그라미가 된다
  function glyph4(cx, cy, s) {
    const pts = [], seg = (x0, y0, x1, y1, n) => { for (let k = 0; k < n; k++) { const u = k / n; pts.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u]); } };
    seg(150, 0, 0, 190, 14); seg(0, 190, 210, 190, 12); seg(150, 0, 150, 320, 16);
    return pts.map(p => [cx + (p[0] - 105) * s, cy + (p[1] - 160) * s]);
  }
  function fourScatter(tg, ts, circs) {
    const pts = glyph4(960, 520, 1.5), n = pts.length, rnd = k => (Math.sin(k * 12.9898) * 43758.5453) % 1;
    pts.forEach((p, k) => {
      const tgt = CXS[k % 4] + (rnd(k) - .5) * 70, tgy = 540 + (rnd(k + 9) - .5) * 70, a = rnd(k + 3) * Math.PI * 2, rad = 240 + Math.abs(rnd(k + 5)) * 220;
      const sty = V === 'a' ? 'width:24px;height:24px;border-radius:50%' : V === 'b' ? 'width:22px;height:22px;border-radius:4px' : 'width:44px;height:7px;border-radius:4px';
      const el = $(`<i style="position:absolute;left:${p[0] - 12}px;top:${p[1] - 12}px;${sty};background:${PINK};box-shadow:0 0 16px ${PINK};opacity:0;z-index:30"></i>`);
      const sx = 960 + Math.cos(a) * 1300, sy = 520 + Math.sin(a) * 800;
      master.fromTo(el, { x: sx - p[0], y: sy - p[1], opacity: 0, rotation: 0 }, { x: 0, y: 0, opacity: 1, duration: .9, ease: 'power3.out', immediateRender: false }, tg + (k % 7) * .02);
      master.to(el, { x: Math.cos(a) * rad + (p[0] - 960) * 1.3, y: Math.sin(a) * rad * .8 + (p[1] - 520) * 1.3, rotation: V === 'b' ? 360 : 0, duration: .5, ease: 'power2.out' }, ts);
      master.to(el, { x: tgt - p[0], y: tgy - p[1], duration: .85, ease: 'power2.inOut' }, ts + .5);
      master.to(el, { opacity: 0, scale: .3, duration: .25 }, ts + 1.35);
    });
    circs.forEach((c, i) => { master.fromTo(c, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(2.2)', immediateRender: false }, ts + 1.25 + i * .06); sfx(ts + 1.3 + i * .06, 'pop', .6, 1 + i * .12); });
    sfx(tg + .7, 'whoosh', .5); sfx(ts, 'pop', .8, .7);
  }

  // ═════════════ 2-1: 4가지 미션이 있다는 장면 ═════════════
  function part1() {
    // 제목(0~5.4초) — 옛 영상과 같다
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
    master.to([logo, sub], { y: -140, opacity: 0, duration: .8, ease: 'power2.in' }, 5.4);
    master.to(chips, { y: 120, opacity: 0, duration: .7, ease: 'power2.in', stagger: .04 }, 5.4);

    const c1 = L('c-toc', 1), c2 = L('c-toc', 2), B = L('2-1', 2), D = L('2-1', 3), cue = [.26, 1.56, 2.81, 4.16];
    const circs = [0, 1, 2, 3].map(mkCircle), cards = [0, 1, 2, 3].map(i => mkCard(i));
    // 「4」 → 4가지 미션 동그라미
    fourScatter(c1.s + .4, c1.s + 2.75, circs);
    const lab = $(`<div style="position:absolute;left:0;width:1920px;top:110px;text-align:center;opacity:0;z-index:22"><div id=lb style="display:inline-block;font:900 130px/1.1 Pre;letter-spacing:-.04em;color:#fff"></div><div style="width:260px;height:10px;border-radius:5px;margin:4px auto 0;background:${GOLD};box-shadow:0 0 24px ${GOLDA}.6)"></div></div>`);
    const lbl = (t, html) => { master.call(() => { document.getElementById('lb').innerHTML = html; }, null, t); master.fromTo(lab, { opacity: 0, y: 24, scale: .9 }, { opacity: 1, y: 0, scale: 1, duration: .5, ease: 'back.out(1.8)', immediateRender: false }, t); };
    lbl(c1.s + 4.0, `<span style="color:${PINK}">4</span>가지 미션`);
    // 말씀 · 퀴즈 · 기도 · 암송 — 카드로 변신했다가 왼쪽 인디케이터 칸으로 들어간다
    cards.forEach((c, i) => { const tc = c2.s + cue[i] - .15; cardIn(c, circs[i], i, tc); cardDock(c, i, tc + 1.15, true); });
    master.to(lab, { opacity: 0, y: -20, duration: .4 }, c2.s + cue[0] + .8);
    // 카드가 다시 나타난다 · 눌러서 시작
    const Tsp = Math.max(B.s - .15, c2.s + cue[3] + 2.0);
    cards.forEach((c, i) => cardSpawn(c, i, Tsp + i * .13));
    master.call(() => { document.getElementById('lb').innerHTML = '카드를 누르면 <span style="color:' + GOLD + '">시작</span>'; }, null, Tsp + .5);
    master.fromTo(lab, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .5, immediateRender: false }, Tsp + .5);
    const Tt = Tsp + 1.7;
    const p1 = [CXS[1], 540]; tap(p1[0] + 40, p1[1] + 40, Tt); master.to(cards[1].cd, { scale: .94, duration: .12, yoyo: true, repeat: 1 }, Tt + .3);
    ringPulse(p1[0], p1[1], Tt + .3, 2);
    // 완료 표시
    master.call(() => { document.getElementById('lb').innerHTML = '끝낸 미션은 <span style="color:' + GOLD + '">완료 표시</span>'; }, null, D.s + .05);
    master.fromTo(lab, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .5, immediateRender: false }, D.s + .05);
    { const t1 = Math.max(D.s + .2, Tt + 1.2); [0, 1, 2, 3].forEach(i => cardStamp(cards[i], i, t1 + i * .8)); }
    const Tz = D.e + .35;
    master.to(lab, { opacity: 0, duration: .3 }, Tz - .1);
    cards.forEach((c, i) => cardDock(c, i, Tz + i * .1, false));
    cards.forEach((c, i) => { master.fromTo(rows[i].box, { scale: 1 }, { scale: 1.08, duration: .25, yoyo: true, repeat: 1, immediateRender: false }, Tz + i * .1 + .9); });
  }

  // ═════════════ 2-3: 마무리 ═════════════
  function part3() {
    const s1 = L('c-sum', 1), s2 = L('c-sum', 2), s3 = L('c-sum', 3), off = [.0, 1.25, 2.4, 3.6], ver = ['읽고', '풀고', '기도하고', '외워요'];
    const sm = $(`<div style="position:absolute;left:450px;width:1400px;top:400px;text-align:center;opacity:0;z-index:12"><div class=h1 style="font-size:112px;white-space:nowrap">오늘 알아본 <span style="color:${PINK}">4</span>가지 미션</div><div style="width:240px;height:10px;border-radius:5px;background:${GOLD};margin:24px auto 0;box-shadow:0 0 24px ${GOLDA}.6)"></div></div>`);
    master.fromTo(sm, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'power3.out', immediateRender: false }, s1.s + .1);
    master.to(sm, { opacity: 0, y: -30, duration: .4 }, s2.s - .35);
    const fin = $(`<div style="position:absolute;left:450px;width:1400px;top:380px;text-align:center;opacity:0;z-index:12"><div class=h1 style="font-size:132px;white-space:nowrap">말씀과 함께 자라요</div><div style="width:260px;height:10px;border-radius:5px;background:${GOLD};margin:26px auto 0;box-shadow:0 0 26px ${GOLDA}.6)"></div></div>`);
    const verLab = (i, x, y, t) => { const e = $(`<div style="position:absolute;left:${x - 170}px;width:340px;top:${y}px;text-align:center;font:800 62px Pre;color:${GOLD};opacity:0;z-index:12;text-shadow:0 0 30px ${GOLDA}.4)">${ver[i]}</div>`); master.fromTo(e, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: 'back.out(1.6)', immediateRender: false }, t); return e; };
    const hit = (i, t) => { master.fromTo(rows[i].box, { scale: 1 }, { scale: 1.07, duration: .3, yoyo: true, repeat: 1, immediateRender: false }, t); sfx(t + .1, 'ding', .5, 1 + i * .12); };
    const finIn = (fx) => { master.fromTo(fin, { scale: .75, opacity: 0 }, { scale: 1, opacity: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, s3.s); sfx(s3.s + .05, 'pop', .8, .9); };
    const sweep = () => { [0, 1, 2, 3].forEach(i => master.fromTo(rows[i].box, { scale: 1 }, { scale: 1.06, duration: .25, yoyo: true, repeat: 1, immediateRender: false }, s3.s + .3 + i * .08)); sfx(s3.s + .4, 'ding', .6, 1.5); };
    if (V === 'a') {            // a: 네 미션 화면이 흘러 들어오는 모음
      const shots = ['07-말씀_done', '08b-퀴즈-정답_first', '09b-기도-완료_s', '10b-암송-완료_s'], cx = [640, 980, 1320, 1660], mp = [], vs = [];
      ver.forEach((v, i) => { const q = phone(cx[i] - 219, PY, shots[i], 0); gsap.set(q.el, { rotateY: -8, scale: .56, x: 1500, opacity: 0 }); mp.push(q.el);
        master.set(q.el, { opacity: 1 }, s2.s + off[i] - .5); master.to(q.el, { x: 0, duration: .9, ease: 'power3.out' }, s2.s + off[i] - .5);
        master.fromTo(q.el, { scale: .56 }, { scale: .64, duration: .35, yoyo: true, repeat: 1, ease: 'sine.inOut', immediateRender: false }, s2.s + off[i] + .2);
        vs.push(verLab(i, cx[i], 150, s2.s + off[i])); hit(i, s2.s + off[i]); });
      master.to([...vs, ...mp], { opacity: 0, duration: .45 }, s3.s - .2);
    } else if (V === 'b') {     // b: 그린 카드 4장이 올라와 완료 표시 → 한 점으로 모여 터지고 제목이 된다
      const geo = i => ({ cx: [650, 990, 1330, 1670][i], top: 300, k: .8 }), cs = [], vs = [];
      ver.forEach((v, i) => { const c = mkCard(i, geo(i)); cs.push(c);
        master.fromTo(c.cd, { opacity: 0, y: 120, scale: .85 }, { opacity: 1, y: 0, scale: 1, duration: .7, ease: 'back.out(1.5)', immediateRender: false }, s2.s + off[i] - .2);
        cardStamp(c, i, s2.s + off[i] + .5); vs.push(verLab(i, geo(i).cx, 190, s2.s + off[i])); hit(i, s2.s + off[i]); });
      master.to(vs, { opacity: 0, duration: .3 }, s3.s - .5);
      cs.forEach((c, i) => master.to(c.cd, { x: 1150 - geo(i).cx, y: 540 - (300 + 168), scale: .2, opacity: 0, duration: .7, ease: 'power3.in' }, s3.s - .45));
      burst(1150, 540, s3.s + .2, 18); burst(1150, 540, s3.s + .25, 12, PINK);
    } else {                    // c: 새싹이 자란다 — 읽고 풀고 기도하고 외울 때마다 잎이 하나씩 나고, 끝에 제목
      const cx = 1150, base = 880, top = 400, g = $(`<svg viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;z-index:11;overflow:visible"></svg>`);
      const NS = 'http://www.w3.org/2000/svg', mkp = (d, st, w, f) => { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); if (st) { e.setAttribute('stroke', st); e.setAttribute('stroke-width', w); e.setAttribute('stroke-linecap', 'round'); } e.setAttribute('fill', f || 'none'); g.appendChild(e); return e; };
      const stem = mkp(`M${cx} ${base} C ${cx - 20} ${base - 150} ${cx + 20} ${base - 300} ${cx} ${top}`, GOLD, 14); stem.setAttribute('pathLength', 1); stem.style.strokeDasharray = 1; stem.style.strokeDashoffset = 1;
      mkp(`M${cx - 150} ${base + 6} L${cx + 150} ${base + 6}`, 'rgba(255,255,255,.25)', 6);
      master.to(stem, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.out' }, s1.s + .6);
      const labs = [], lv = [[-1, 720], [1, 650], [-1, 570], [1, 500]];
      lv.forEach(([sd, y], i) => { const x0 = cx + (sd * -3), l = mkp(`M${x0} ${y} C ${x0 + sd * 80} ${y - 70} ${x0 + sd * 170} ${y - 50} ${x0 + sd * 200} ${y - 10} C ${x0 + sd * 130} ${y + 20} ${x0 + sd * 60} ${y + 20} ${x0} ${y} Z`, null, 0, MC[i]);
        l.style.transformOrigin = `${x0}px ${y}px`; gsap.set(l, { scale: 0, opacity: 0 });
        master.to(l, { scale: 1, opacity: 1, duration: .7, ease: 'back.out(2)' }, s2.s + off[i] + .15);
        labs.push(verLab(i, cx + sd * 330, y - 60, s2.s + off[i])); hit(i, s2.s + off[i]); });
      const bud = mkp(`M${cx} ${top - 8} m -34 0 a34 34 0 1 0 68 0 a34 34 0 1 0 -68 0`, null, 0, GOLD); bud.style.transformOrigin = `${cx}px ${top - 8}px`; gsap.set(bud, { scale: 0, opacity: 0 });
      master.to(bud, { scale: 1.2, opacity: 1, duration: .6, ease: 'back.out(2.4)' }, s3.s - .6);
      master.to([g, ...labs], { opacity: 0, duration: .5 }, s3.s - .25);
      burst(cx, top, s3.s - .1, 16);
    }
    if (V === 'a') finIn(); else if (V === 'b') master.fromTo(fin, { scale: .3, opacity: 0 }, { scale: 1, opacity: 1, duration: .7, ease: 'back.out(2)', immediateRender: false }, s3.s + .35); else master.fromTo(fin, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: 'power3.out', immediateRender: false }, s3.s + .3);
    sweep();
  }

  // ═════════════ 전체 조립 ═════════════
  window.buildAll = function () {
    buildText();
    if (PT === 1) { buildRail('hide'); part1(); return; }
    if (PT === 3) { buildRail('done'); part3(); return; }
    buildRail('idle');
    const PH = mkPhone(PXM, homeHTML([0, 0, 0, 0]), 0), hrP = homeR(PH); gsap.set(PH.el, { x: 1500 });
    trans(0, L('c-s1', 1).s, null, PH, '말씀'); m_word(PH, hrP);
    const P2 = mkPhone(PXM, '08-퀴즈_pre', 0); gsap.set(P2.el, { x: 1500 });
    trans(1, L('c-s2', 1).s, PH, P2, '퀴즈'); m_quiz(P2);
    const P3 = mkPhone(PXM, '09-기도_s', 0); gsap.set(P3.el, { x: 1500 });
    trans(2, L('c-s3', 1).s, P2, P3, '기도'); m_pray(P3);
    const P4 = mkPhone(PXM, '10-암송_pre', 0); gsap.set(P4.el, { x: 1500 });
    trans(3, L('c-s4', 1).s, P3, P4, '암송'); m_recite(P4);
  };
})();
