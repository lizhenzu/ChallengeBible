// 영상 2-2 본편(말씀 · 퀴즈 · 기도 · 암송 설명) — 앞부분(m2c)과 같은 상태로 시작해서 끝부분(m2e)과 이어진다.
// 카드 시안 A · 인디케이터 시안 B(링) · 파스텔 4색 · 앱 화면은 실제 앱 초록. 미션 이음은 접히는 가로선. 이모지 · 기호 글자 · 그림 아이콘 없음.
(function () {
  const C = ['#86CDB0', '#93B8EA', '#E7A9BE', '#E8CD94'], NMS = ['말씀', '퀴즈', '기도', '암송'];
  const PXM = 1310, PY = 80, BXK = n => window.BX[n], R1 = (n, k, i = 0) => BXK(n)[k][i];
  const UN = (a, b) => { const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), x2 = Math.max(a[0] + a[2], b[0] + b[2]), y2 = Math.max(a[1] + a[3], b[1] + b[3]); return [x, y, x2 - x, y2 - y]; };
  ['w', 'q', 'p', 'r'].forEach(k => A2.M[k].splice(0, 3, '#0E7C66', '#0A5F4E', '#E3F2EE'));
  let curI = 0; const CUR = () => C[curI];
  const TJ = window.TL2N, AB = {}, VOICES = []; let END = 0;
  function put(id, ks, gap) {
    AB[id] = AB[id] || {}; let prev = null;
    ks.forEach(k => { const l = TJ[id].lines[k - 1]; let s;
      if (prev === null) s = END + gap; else { const pl = TJ[id].lines[prev - 1]; s = END + (l.s - (pl.s + pl.d)); }
      AB[id][k] = { s, e: s + l.d, d: l.d }; VOICES.push({ file: l.file, start: s }); END = s + l.d; prev = k; });
  }
  const DROP = { '2-3': [1], '2-7': [3], '2-8': [1], '2-10': [3], '2-11': [1], '2-12': [1] };   // 중복 문장(22 · 23 · 33 · 36번)은 뺐다
  [['2-2', .6], ['2-3', .75], ['c-s2', .9], ['2-4', .75], ['2-5', .75], ['c-s3', .9], ['2-7', .75], ['2-8', .75], ['2-9', .75], ['c-s4', .9], ['2-10', .75], ['2-11', .75], ['2-12', .75]]
    .forEach(([id, g]) => put(id, TJ[id].lines.map(l => l.k).filter(k => !(DROP[id] || []).includes(k)), g));
  const L = (id, k) => AB[id][k];
  const lastE = AB['2-12'][3].e;
  window.TOTAL = lastE + 1.9; window.VOICES = VOICES;
  // ───────── 인디케이터(시안 B 링): 지금 하는 미션만 켜진다(완료 표시는 끝부분에서) ─────────
  const RXs = 100, RYs = 330, SPs = 100, RR = 34, RL = 2 * Math.PI * RR, NMX = RXs + 84 + 24, STX = NMX + 108 + 20, rows = [];
  function buildRail() {
    for (let i = 0; i < 4; i++) {
      const y = RYs + i * SPs;
      const ring = $(`<div style="position:absolute;left:${RXs}px;top:${y}px;width:84px;height:84px;z-index:12"><svg width="84" height="84" viewBox="0 0 84 84" style="position:absolute;left:0;top:0;transform:rotate(-90deg)"><circle cx="42" cy="42" r="${RR}" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="6"/><circle class=arc cx="42" cy="42" r="${RR}" fill="none" stroke="${C[i]}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${RL}" stroke-dashoffset="${RL}"/></svg><div class=rn style="position:absolute;inset:0;display:grid;place-items:center;font:800 36px Pre;color:rgba(255,255,255,.45)">${i + 1}</div></div>`);
      const nm = $(`<div style="position:absolute;left:${NMX}px;top:${y}px;height:84px;line-height:84px;font:800 54px Pre;color:rgba(255,255,255,.4);z-index:12">${NMS[i]}</div>`);
      const st = $(`<div style="position:absolute;left:${STX}px;top:${y}px;height:84px;line-height:84px;font:700 26px Pre;color:${C[i]};opacity:0;z-index:12">진행 중</div>`);
      rows.push({ ring, nm, st, arc: ring.querySelector('.arc'), rn: ring.querySelector('.rn'), cx: RXs + 42, cy: y + 42 });
    }
    const r = rows[0]; gsap.set(r.arc, { strokeDashoffset: RL * .65 }); gsap.set([r.nm, r.rn], { color: '#fff' }); gsap.set(r.ring, { filter: `drop-shadow(0 0 12px ${C[0]}aa)` }); gsap.set(r.st, { opacity: 1 });
  }
  const rowAct = (i, t) => { const r = rows[i];
    master.fromTo(r.arc, { strokeDashoffset: RL }, { strokeDashoffset: RL * .65, duration: .7, ease: 'power2.out', immediateRender: false }, t);
    master.to([r.nm, r.rn], { color: '#fff', duration: .3 }, t); master.to(r.ring, { filter: `drop-shadow(0 0 12px ${C[i]}aa)`, duration: .4 }, t);
    master.fromTo(r.st, { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: .35, immediateRender: false }, t + .1); };
  const rowIdle = (i, t) => { const r = rows[i];
    master.to(r.arc, { strokeDashoffset: 0, duration: .5 }, t); master.to(r.nm, { color: 'rgba(255,255,255,.65)', duration: .4 }, t); master.to(r.rn, { color: '#fff', duration: .4 }, t);
    master.to(r.ring, { filter: `drop-shadow(0 0 0px ${C[i]}00)`, duration: .4 }, t); master.to(r.st, { opacity: 0, duration: .3 }, t); };
  const rowDone = () => {};     // 완료 표시는 끝부분에서만
  // 점수가 올라갈 때: 빛 알갱이가 인디케이터 링으로 날아가 링이 반짝인다(완료 표시는 아님)
  function starFly(row, t, fx, fy) {
    const r = rows[row], el = $(`<div style="position:absolute;left:${fx - 20}px;top:${fy - 20}px;width:40px;height:40px;border-radius:50%;opacity:0;z-index:40;background:radial-gradient(circle,#fff 0%,${C[row]} 50%,transparent 74%);box-shadow:0 0 26px ${C[row]}"></div>`);
    master.fromTo(el, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1.2, duration: .25, ease: 'back.out(2)', immediateRender: false }, t);
    master.to(el, { left: r.cx - 20, top: r.cy - 20, scale: .5, duration: .8, ease: 'power2.inOut' }, t + .3);
    master.to(el, { opacity: 0, duration: .12 }, t + 1.1); sfx(t + .05, 'pop', .6, 1.2);
    master.fromTo(r.ring, { scale: 1 }, { scale: 1.14, duration: .2, yoyo: true, repeat: 1, immediateRender: false }, t + 1.1); sfx(t + 1.1, 'ding', .5, 1.1);
    const pl = $(`<div style="position:absolute;left:${fx - 50}px;top:${fy - 80}px;height:56px;padding:0 22px;border-radius:28px;background:${C[row]};color:#0a0d12;font:900 34px/56px Pre;white-space:nowrap;opacity:0;z-index:41">+1점</div>`);
    master.fromTo(pl, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .3, ease: 'back.out(2)', immediateRender: false }, t);
    master.to(pl, { left: STX + 130, top: r.cy - 28, duration: .8, ease: 'power2.inOut' }, t + .3);
    master.to(pl, { opacity: 0, duration: .4 }, t + 2.0);
  }
  // ───────── 글 · 폰 도우미 ─────────
  let LT;
  const head = (t, html) => { master.call(() => { document.getElementById('ht').innerHTML = html; const h2 = document.getElementById('ht2'); if (h2) h2.innerHTML = ''; }, null, t); master.fromTo('#ht', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .35, ease: 'power2.out', immediateRender: false }, t); };
  const set = (t, html) => master.call(() => { document.getElementById('ht2').innerHTML = html; }, null, t);
  const tagH = (s, c) => `<span class=tag style="--c:${c || CUR()}"><i></i>${s}</span>`;
  const mkPhone = (x, img, scroll) => { const ph = phone(x, PY, img, scroll || 0); gsap.set(ph.el, { rotateY: -8 }); return ph; };
  const homeHTML = (dn, wv) => A2.html('home', dn, wv);
  function homeR(ph) {
    const q = id => ph.el.querySelector('#' + id), gr = q('gr');
    const rc = id => { const e = q(id); return [gr.offsetLeft + e.offsetLeft, q('sc').offsetTop + gr.offsetTop + e.offsetTop, e.offsetWidth, e.offsetHeight]; };
    return { rc, q };
  }
  const tapAt = (ph, t, r) => { ph.quiet && ph.quiet(t - .1); const p = ph.pt(r); tap(p[0], p[1], t); return p; };
  const pill = () => {};
  // 말씀 (2-2, 2-3)
  function m_word(PH, hrP) {
    const A = L('2-2', 1), A2_ = L('2-2', 2), A3 = L('2-2', 3);
    master.set('#LT', { opacity: 1 }, A.s - .6);
    // 홈 화면에서 말씀 카드를 누른다
    head(A.s - .05, '말씀 카드를 눌러요');
    PH.spot(A.s + .2, hrP.rc('c0'), .45); set(A.s + .2, tagH('말씀 카드'));
    tapAt(PH, A.s + .95, hrP.rc('c0')); master.to(hrP.q('c0'), { scale: .95, duration: .12, yoyo: true, repeat: 1 }, A.s + 1.25);
    PH.off(A.s + 1.3, .2); PH.swap(A.s + 1.55, '07-말씀_pre', 0, .4); sfx(A.s + 1.55, 'whoosh', .5);
    head(A2_.s - .05, '오늘 이야기를 읽어요');
    PH.spot(A2_.s + .1, R1('07-말씀', '이야기'), .45); set(A2_.s + .1, tagH('오늘 이야기'));
    head(A3.s - .05, '성경 본문도 읽어요');
    PH.spot(A3.s + .3, R1('07-말씀', '성경'), .5); set(A3.s + .3, tagH('성경 읽기'));
    PH.off(A3.e + .15);
    const L2 = L('2-3', 2), L3 = L('2-3', 3);
    const b1 = R1('07-말씀', '혼자'), b2 = R1('07-말씀', '부모'), nav = BXK('_x').tab[0];
    head(L2.s - .05, '둘 중 하나를 눌러요');
    PH.spot(L2.s + .3, b1, .4, true); set(L2.s + .3, tagH('혼자 읽었어요'));
    PH.spot(L2.s + 1.9, b2, .45, true); set(L2.s + 1.9, tagH('부모님께 읽어드렸어요'));
    head(L3.s + 1.15, '미션 완료!');
    PH.spot(L3.s - .05, b1, .3);
    const p = tapAt(PH, L3.s + .2, b1); set(L3.s + .2, tagH('혼자 읽었어요'));
    PH.swap(L3.s + .55, '07-말씀_done', 0, .35); PH.off(L3.s + .6); sfx(L3.s + 1.2, 'ding', .5);
    PH.spot(L3.s + 1.4, nav, .45); set(L3.s + 1.4, tagH('완료 표시'));
    starFly(0, L3.s + 2.6, p[0], p[1]);
    PH.off(L3.e + .1);
  }
  // 퀴즈 (2-4, 2-5, 2-6)
  function m_quiz(PH) {
    const X = BXK('_x');
    let a = L('2-4', 1), b = L('2-4', 2), c = L('2-4', 3);
    head(a.s - .05, '문제를 잘 읽어요');
    PH.spot(a.s + .1, R1('08-퀴즈', '문제'), .5); set(a.s + .1, tagH('문제'));
    head(b.s - .05, '알맞은 답을 골라요');
    PH.spot(b.s + .1, R1('08-퀴즈', '보기'), .45); set(b.s + .1, tagH('보기 세 개'));
    PH.spot(b.s + 1.3, X.opt[1], .4); set(b.s + 1.3, tagH('하나 고르기'));
    tapAt(PH, b.s + 1.9, X.opt[1]); PH.swap(b.s + 2.2, '08-퀴즈_sel', 0, .3);
    head(c.s - .05, '제출하기를 눌러요');
    PH.spot(c.s - .05, X.go[0], .4, true);
    tapAt(PH, c.s + 1.9, X.go[0]); PH.off(c.e + .1);
    a = L('2-5', 1); b = L('2-5', 2); c = L('2-5', 3);
    PH.swap(a.s - .35, '08b-퀴즈-정답_first', 0, .35);
    head(a.s - .05, '정답!');
    PH.spot(a.s + .7, R1('08b-퀴즈-정답', '정답'), .4);
    master.fromTo('#ht', { scale: .6 }, { scale: 1, duration: .5, ease: 'back.out(2)', transformOrigin: '0 50%', immediateRender: false }, a.s + .7); sfx(a.s + .7, 'ding', .7);
    head(b.s - .05, '점수가 올라가요');
    PH.off(b.s - .1);
    const p = PH.pt(R1('08b-퀴즈-정답', '정답')); starFly(1, b.s + .1, p[0], p[1]);
    head(c.s - .05, '그 아래 해설을 읽어요');
    PH.spot(c.s + .1, R1('08b-퀴즈-정답', '해설'), .5); set(c.s + .1, tagH('해설'));
    master.fromTo('#ht', { x: 0 }, { x: 8, duration: .25, yoyo: true, repeat: 3, ease: 'sine.inOut', immediateRender: false }, c.s + .5);
    PH.off(c.e + .1);
  }
  // 기도 (2-7, 2-8, 2-9)
  function m_pray(PH) {
    let a = L('2-7', 1), b = L('2-7', 2), c;
    head(a.s - .05, '기도문을 읽어요');
    PH.spot(a.s + .1, R1('09-기도', '기도문'), .5); set(a.s + .1, tagH('오늘의 기도문'));
    head(b.s - .05, '마음을 모아요');
    const gw = $(`<div style="position:absolute;left:700px;top:520px;width:440px;height:440px;border-radius:50%;background:radial-gradient(circle,${CUR()}66,${CUR()}00 68%);opacity:0;z-index:11"></div>`);
    master.fromTo(gw, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .8, ease: 'sine.inOut', immediateRender: false }, b.s + .1);
    master.to(gw, { scale: 1.12, duration: .9, yoyo: true, repeat: 1, ease: 'sine.inOut' }, b.s + .9); master.to(gw, { opacity: 0, duration: .4 }, b.e + .1);
    set(b.s + .1, tagH('마음 모으기'));
    PH.off(b.e + .15);
    b = L('2-8', 2); c = L('2-8', 3);
    const b0 = R1('09-기도', '버튼', 0), b1 = R1('09-기도', '버튼', 1);
    head(b.s - .05, '두 버튼 중에서');
    PH.spot(b.s + .3, b0, .4, true); set(b.s + .3, tagH('나를 위해'));
    PH.spot(b.s + 2.0, b1, .45, true); set(b.s + 2.0, tagH('가족 · 친구를 위해'));
    head(c.s - .05, '누구를 위해 기도했어요?');
    PH.spot(c.s + .9, b0, .4);
    PH.off(c.e + .1);
    a = L('2-9', 1); b = L('2-9', 2); c = L('2-9', 3);
    const nav = BXK('_x').tab[2];
    head(a.s - .05, '버튼을 누르면');
    PH.spot(a.s + .1, b0, .4); tapAt(PH, a.s + .3, b0); PH.swap(a.s + .65, '09b-기도-완료_s', 0, .12);
    PH.spot(a.s + 1.0, UN(R1('09b-기도-완료', '버튼', 0), R1('09b-기도-완료', '버튼', 1)), .5);
    head(b.s - .05, '완료 표시가 붙어요');
    PH.spot(b.s + .1, nav, .5); sfx(b.s + .3, 'ding', .6);
    head(c.s - .05, '점수가 올라가요');
    PH.off(c.s - .1);
    const p = PH.pt(nav); starFly(2, c.s + .15, p[0], p[1]);
    PH.off(c.e + .1);
  }
  // 암송 (2-10, 2-11, 2-12)
  function m_recite(PH) {
    let a = L('2-10', 1), b = L('2-10', 2), c;
    head(a.s - .05, '이번 주 구절');
    PH.spot(a.s + .1, R1('10-암송', '구절'), .5); set(a.s + .1, tagH('외울 구절'));
    head(b.s - .05, '소리 내어 외워요');
    const eq = $(`<div style="position:absolute;left:620px;top:560px;height:120px;display:flex;align-items:center;gap:12px;opacity:0;z-index:12">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(() => `<i style="display:block;width:16px;height:30px;border-radius:8px;background:${CUR()}"></i>`).join('')}</div>`);
    master.to(eq, { opacity: 1, duration: .3 }, b.s + .1);
    eq.querySelectorAll('i').forEach((bar, k) => master.to(bar, { height: 110, duration: .28 + (k % 3) * .06, yoyo: true, repeat: 9, ease: 'sine.inOut' }, b.s + .1 + k * .05));
    master.to(eq, { opacity: 0, duration: .3 }, b.e + .1); set(b.s + .1, tagH('소리 내어 외우기'));
    PH.off(b.e + .15);
    b = L('2-11', 2); c = L('2-11', 3);
    const bb = R1('10-암송', '암송');
    head(b.s - .05, '암송했어요를 눌러요'); PH.spot(b.s + .1, bb, .5, true);
    const p = tapAt(PH, b.s + .9, bb); PH.off(b.s + 1.0); PH.swap(b.s + 1.2, '10b-암송-완료_s', 0, .3);
    head(c.s - .05, '점수가 올라가요');
    PH.off(c.s - .1);
    starFly(3, c.s + .1, p[0], p[1]);
    b = L('2-12', 2); c = L('2-12', 3);
    const nav = BXK('_x').tab[3];
    head(b.s - .05, '암송 점수는 한 주에 한 번만');
    PH.spot(b.s + .1, R1('10b-암송-완료', '주1'), .5); set(b.s + .1, tagH('암송 점수'));
    head(c.s - .05, '<span style="font-size:52px">이미 암송한 주에는 그대로</span>');
    const again = R1('10b-암송-완료', '암송'); PH.spot(c.s + .3, again, .5); tapAt(PH, c.s + 1.1, again); set(c.s + 1.6, tagH('점수는 그대로'));
    const days = ['월', '화', '수', '목', '금', '토', '일'];
    const cal = $(`<div style="position:absolute;left:620px;top:560px;display:flex;gap:8px;opacity:0;z-index:12">${days.map((d, k) => `<div class=glass style="width:80px;height:112px;border-radius:22px;text-align:center;padding-top:14px"><div class=dim style="font:700 24px Pre">${d}</div></div>`).join('')}</div>`);
    master.fromTo(cal, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .5, immediateRender: false }, b.s + .1); sfx(b.s + .2, 'pop', .6);
    const cells = cal.children, hit = cells[1];
    master.to([...cells].filter((x, k) => k !== 1), { opacity: .6, duration: .3 }, b.s + 1.2);
    master.to(hit, { y: -16, scale: 1.08, borderColor: '#E8CD94', backgroundColor: '#E8CD9430', boxShadow: '0 0 28px #E8CD9470', duration: .35, ease: 'back.out(2)', immediateRender: false }, b.s + 1.2);
    hit.style.border = '3px solid transparent';
    master.to(hit.firstChild, { color: '#E8CD94', fontWeight: 800, fontSize: 28, duration: .3 }, b.s + 1.2); sfx(b.s + 1.45, 'pop', .6);
    master.to(cal, { opacity: 0, duration: .3 }, c.e + .1);
    PH.off(c.e + .1);
  }

  // 미션 사이 이음(미션마다 딱 한 번) — 접히는 가로선: 옛 폰이 가로선으로 접혀 사라지고, 새 폰이 같은 자리 선에서 펼쳐진다
  function trans(i, Tc, oldPh, newPh, nm) {
    const t0 = Tc - .5, cy = PY + 469;
    master.to('#LT', { opacity: 0, duration: .3 }, t0);
    oldPh.off(t0 - .15);
    master.to(oldPh.el, { scaleY: .03, duration: .5, ease: 'power2.in' }, t0);
    master.to(oldPh.el, { opacity: 0, duration: .12 }, t0 + .5);
    const ln = $(`<div style="position:absolute;left:${PXM}px;top:${cy - 3}px;width:438px;height:6px;border-radius:3px;opacity:0;z-index:30;background:linear-gradient(90deg,transparent,${C[i]},#fff,${C[i]},transparent);box-shadow:0 0 36px ${C[i]}99"></div>`);
    master.fromTo(ln, { opacity: 0, scaleX: .5 }, { opacity: 1, scaleX: 1, duration: .25, immediateRender: false }, t0 + .42);
    master.to(ln, { opacity: 0, duration: .2 }, t0 + 1.0);
    sfx(t0 + .1, 'whoosh', .5);
    gsap.set(newPh.el, { scaleY: .03, opacity: 0 });
    master.set(newPh.el, { opacity: 1 }, t0 + .95);
    master.to(newPh.el, { scaleY: 1, duration: .6, ease: 'power2.out' }, t0 + .95);
    rowIdle(i - 1, t0 + .1); rowAct(i, t0 + .5);
    master.set('#LT', { opacity: 1 }, Tc + .5);
    head(Tc + .5, `<span style="color:${C[i]}">${nm}</span>`); set(Tc + .5, '');
  }
  window.buildAll = function () {
    buildRail();
    LT = $(`<div id=LT style="position:absolute;left:620px;top:340px;width:650px;opacity:0;z-index:12"><div id=ht class=h1 style="font-size:58px;white-space:nowrap"></div><div id=ht2 class=sub style="margin-top:30px;min-height:90px"></div></div>`);
    // 앞부분이 끝난 모습 그대로 시작: 미션홈 폰 + 말씀 칸 켜짐
    const PH = mkPhone(PXM, homeHTML([0, 0, 0, 0]), 0), hrP = homeR(PH);
    curI = 0; m_word(PH, hrP);
    const P2 = mkPhone(PXM, '08-퀴즈_pre', 0);
    kwAt(L('c-s2', 1).s, '퀴즈'); kwAt(L('c-s3', 1).s, '기도'); kwAt(L('c-s4', 1).s, '암송');
    trans(1, L('c-s2', 1).s, PH, P2, '퀴즈'); curI = 1; m_quiz(P2);
    const P3 = mkPhone(PXM, '09-기도_s', 0);
    trans(2, L('c-s3', 1).s, P2, P3, '기도'); curI = 2; m_pray(P3);
    const P4 = mkPhone(PXM, '10-암송_pre', 0);
    trans(3, L('c-s4', 1).s, P3, P4, '암송'); curI = 3; m_recite(P4);
    // 끝: 마지막 폰이 접혀 사라지고, 인디케이터는 쉰다(끝부분으로 이어짐)
    const tE = lastE + .3, cy = PY + 469;
    master.to('#LT', { opacity: 0, duration: .3 }, tE);
    master.to(P4.el, { scaleY: .03, duration: .5, ease: 'power2.in' }, tE); master.to(P4.el, { opacity: 0, duration: .12 }, tE + .5);
    const ln = $(`<div style="position:absolute;left:${PXM}px;top:${cy - 3}px;width:438px;height:6px;border-radius:3px;opacity:0;z-index:30;background:linear-gradient(90deg,transparent,${C[3]},#fff,${C[3]},transparent);box-shadow:0 0 36px ${C[3]}99"></div>`);
    master.fromTo(ln, { opacity: 0, scaleX: .5 }, { opacity: 1, scaleX: 1, duration: .25, immediateRender: false }, tE + .42); master.to(ln, { opacity: 0, scaleX: .1, duration: .35 }, tE + .8);
    sfx(tE + .1, 'whoosh', .5); rowIdle(3, tE + .2);
  };
})();
