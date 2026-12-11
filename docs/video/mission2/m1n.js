// 영상 1 개편판 — 영상 2의 새 디자인 틀(시안 A 카드 · 시안 B 인디케이터 · 파스텔 4색 · 새 분홍 괄호 · 접히는 가로선 이음)로 다시 만든다.
// 이모지 · 기호 글자 없음. 앱 화면은 다시 그린 그림(A2). 음성은 기존 tts1 그대로.
(function () {
  const P = new URLSearchParams(location.search);
  const SC = P.get('s') || '1'; if (P.get('final')) document.getElementById('sid').style.display = 'none';
  const C = ['#86CDB0', '#93B8EA', '#E7A9BE', '#E8CD94'];                 // 민트 · 하늘 · 장미 · 모래
  const NMS = ['접속', '설치', '회원가입', '부서 참여'], ORD = ['첫 번째', '두 번째', '세 번째', '네 번째'];
  ['w', 'q', 'p', 'r'].forEach(k => A2.M[k] && A2.M[k].splice(0, 3, '#0E7C66', '#0A5F4E', '#E3F2EE'));
  document.getElementById('a1css').textContent = A2.css;

  const TLS = TL1[SC], D = TLS.D;
  const LN = k => { const l = TLS.lines[k - 1]; return { s: l.s, e: l.s + l.d, d: l.d } };
  window.SFX = []; const sfx = (t, type, vol = 1, f = 1) => SFX.push({ t, type, vol, f });
  const master = gsap.timeline({ paused: true }); window.master = master; window.TOTAL = D;
  const W = document.getElementById('W'), HL = document.getElementById('HL');
  const $ = h => { const d = document.createElement('div'); d.innerHTML = h.trim(); const e = d.firstChild; W.appendChild(e); return e; };

  // 접히는 가로선 이음(기본 방식)
  function unfold() { gsap.set(W, { scaleY: .004 }); gsap.set('#line', { opacity: 1 });
    master.to('#line', { opacity: 0, duration: .14, ease: 'power1.in' }, .06);
    master.to(W, { scaleY: 1, duration: .55, ease: 'power2.inOut' }, .16); sfx(0, 'whoosh', .6); }
  function fold(t) {
    master.to(W, { scaleY: .004, duration: .5, ease: 'power2.inOut' }, t);
    master.fromTo('#line', { opacity: 0 }, { opacity: 1, duration: .1, ease: 'power1.out', immediateRender: false }, t + .47);
    sfx(t, 'whoosh', .6, .8); }

  // ───────── 인디케이터(시안 B 링): 지금 하는 걸음만 켜진다 ─────────
  const RXs = 100, RYs = 330, SPs = 100, RR = 34, RL = 2 * Math.PI * RR, NMX = RXs + 84 + 24, rows = [];
  function buildRail(active) {
    for (let i = 0; i < 4; i++) {
      const y = RYs + i * SPs;
      const ring = $(`<div style="position:absolute;left:${RXs}px;top:${y}px;width:84px;height:84px;z-index:12"><svg width="84" height="84" viewBox="0 0 84 84" style="position:absolute;left:0;top:0;transform:rotate(-90deg)"><circle cx="42" cy="42" r="${RR}" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="6"/><circle class=arc cx="42" cy="42" r="${RR}" fill="none" stroke="${C[i]}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${RL}" stroke-dashoffset="${RL}"/></svg><div class=rn style="position:absolute;inset:0;display:grid;place-items:center;font:800 36px Pre;color:rgba(255,255,255,.45)">${i + 1}</div></div>`);
      const nm = $(`<div style="position:absolute;left:${NMX}px;top:${y}px;height:84px;line-height:84px;font:800 54px Pre;color:rgba(255,255,255,.4);white-space:nowrap;z-index:12">${NMS[i]}</div>`);
      const st = $(`<div style="position:absolute;left:${NMX + nm.offsetWidth + 20}px;top:${y}px;height:84px;line-height:84px;font:700 26px Pre;color:${C[i]};opacity:0;white-space:nowrap;z-index:12">진행 중</div>`);
      rows.push({ ring, nm, st, arc: ring.querySelector('.arc'), rn: ring.querySelector('.rn') });
    }
    if (active >= 0) { const r = rows[active]; gsap.set(r.arc, { strokeDashoffset: RL * .65 }); gsap.set([r.nm, r.rn], { color: '#fff' }); gsap.set(r.ring, { filter: `drop-shadow(0 0 12px ${C[active]}aa)` }); gsap.set(r.st, { opacity: 1 }); }
    rows.forEach((r2, i) => master.fromTo([r2.ring, r2.nm], { x: -30, opacity: 0 }, { x: 0, opacity: 1, duration: .5, ease: 'power2.out', immediateRender: false }, .55 + i * .08));
  }

  // 끝 장면: 인디케이터는 계속 보이고, 카드에 완료 표시가 붙을 때 그 걸음의 링이 가득 찬다
  const rowFull = (i, t) => { const r = rows[i];
    master.to(r.arc, { strokeDashoffset: 0, duration: .6, ease: 'power2.out' }, t); master.to([r.nm, r.rn], { color: '#fff', duration: .3 }, t);
    master.to(r.ring, { filter: `drop-shadow(0 0 12px ${C[i]}aa)`, duration: .4 }, t); };

  // ───────── 글 · 폰 ─────────
  const head = (t, html) => { master.call(() => { document.getElementById('ht').innerHTML = html; }, null, t); master.fromTo('#ht', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .35, ease: 'power2.out', immediateRender: false }, t); };
  const set = (t, html) => master.call(() => { document.getElementById('ht2').innerHTML = html; }, null, t);
  const tagH = (s, c) => `<span class=tag style="--c:${c}"><i></i>${s}</span>`;
  const mkLT = () => $(`<div id=LT style="position:absolute;left:620px;top:340px;width:650px;z-index:12"><div id=ht class=h1 style="font-size:56px;white-space:nowrap;opacity:0"></div><div id=ht2 class=sub style="margin-top:30px;min-height:90px"></div></div>`);

  const PX = 1310, PY = 80, PHB = PY + 14 + 887 - 10;
  function phone(x, y, key) {
    const p = $(`<div class=phone style="left:${x}px;top:${y}px"><div class=scr><div class=notch></div></div></div>`), scr = p.querySelector('.scr');
    const layers = {}; let cur = null;
    const mk = k => { const l = document.createElement('div'); l.className = 'layer'; l.innerHTML = A2.S[k](); scr.insertBefore(l, scr.querySelector('.notch')); gsap.set(l, { opacity: 0 }); layers[k] = l; return l; };
    const show = (t, k, d = .12) => { const l = layers[k] || mk(k); if (cur) master.to(layers[cur], { opacity: 0, duration: d }, t); master.to(l, { opacity: 1, duration: d }, t); cur = k; };
    return { el: p, scr, mk, show, layers };
  }
  const rectOf = el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  const byText = (root, txt, tag) => { let best = null; root.querySelectorAll(tag || '*').forEach(e => { if (e.textContent.trim() === txt && (!best || best.contains(e))) best = e; }); return best; };
  const union = rs => [Math.min(...rs.map(r => r[0])), Math.min(...rs.map(r => r[1])), Math.max(...rs.map(r => r[2])), Math.max(...rs.map(r => r[3]))];
  const rc = (ph, k, sel) => rectOf(ph.layers[k].querySelector(sel));

  // 홍보 영상 · 영상 2와 같은 강조 사각 괄호(확정안): 변 길이 절반 · 두께 0.7배 · 끝 각지게, 분홍 #ff4fa3 고정 + 파란 밑줄(폰 안쪽에서 멈춤)
  let curF = null;
  function focus(t, rcc, pad = 12) {
    const [x0, y0, x1, y1] = [rcc[0] - pad, rcc[1] - pad, rcc[2] + pad, rcc[3] + pad];
    if (curF) master.to(curF, { opacity: 0, duration: .3 }, t);
    const NS = 'http://www.w3.org/2000/svg', mn = Math.min(x1 - x0, y1 - y0), L = (mn >= 104 ? 52 : Math.max(22, mn * .4)) * .5, Wd = (mn > 120 ? 10 : 8) * .7, G = 92, Dd = .9;
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', 1920); svg.setAttribute('height', 1080); svg.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;overflow:visible;opacity:0'; HL.appendChild(svg);
    const mkp = (d, st) => { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); e.setAttribute('stroke', st || '#ff4fa3'); e.setAttribute('stroke-width', Wd); e.setAttribute('stroke-linecap', 'butt'); e.setAttribute('stroke-linejoin', 'miter'); e.setAttribute('fill', 'none'); e.style.opacity = 0; svg.appendChild(e); return e; };
    [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].forEach(c => {
      const e = mkp('M' + c[0] + ' ' + (c[1] + c[3] * L) + ' L' + c[0] + ' ' + c[1] + ' L' + (c[0] + c[2] * L) + ' ' + c[1]);
      master.fromTo(e, { x: -c[2] * G, y: -c[3] * G, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: Dd, ease: 'back.out(2.2)', immediateRender: false }, t); });
    const uy = Math.min(y1 + 14, PHB);
    const ul = mkp('M' + (x0 + 20) + ' ' + uy + ' L' + (x1 - 20) + ' ' + uy, '#1f6bff'); ul.setAttribute('pathLength', 1); ul.style.strokeDasharray = '1'; ul.style.strokeDashoffset = '1';
    master.set(ul, { opacity: 1 }, t + Dd - .3); master.to(ul, { strokeDashoffset: 0, duration: Dd * .6, ease: 'power2.inOut' }, t + Dd - .3);
    master.set(svg, { opacity: 1 }, t); sfx(t, 'tok', .9); curF = svg; return svg;
  }
  const unfocus = t => { if (curF) master.to(curF, { opacity: 0, duration: .4 }, t); curF = null; };

  // ───────── 카드(시안 A) ─────────
  let CW = 330, CH = 430, CTOP = 325, CL = i => 261 + i * 356, NFS = i => (i === 3 ? 66 : 76); const cards = [];
  function buildCards() {
    for (let i = 0; i < 4; i++) {
      const body = $(`<div style="position:absolute;left:${CL(i)}px;top:${CTOP}px;width:${CW}px;height:${CH}px;border-radius:38px;background:${C[i]}14;border:2px solid ${C[i]}88;opacity:0;z-index:20"></div>`);
      const dv = $(`<div style="position:absolute;left:${CL(i) + 44}px;width:${CW - 88}px;top:${CTOP + CH - 86}px;height:2px;background:${C[i]}55;opacity:0;z-index:21"></div>`);
      const num = $(`<div style="position:absolute;left:${CL(i)}px;width:${CW}px;top:${CTOP + 44}px;text-align:center;font:800 36px/1 Pre;color:${C[i]};letter-spacing:.08em;opacity:0;z-index:22">0${i + 1}</div>`);
      const nm = $(`<div style="position:absolute;left:${CL(i)}px;width:${CW}px;top:${CTOP + 160}px;text-align:center;font:800 ${NFS(i)}px/1 Pre;color:#fff;white-space:nowrap;opacity:0;z-index:22">${NMS[i]}</div>`);
      const st = $(`<div style="position:absolute;left:${CL(i)}px;width:${CW}px;top:${CTOP + CH - 66}px;text-align:center;font:800 34px/1 Pre;color:rgba(255,255,255,.5);opacity:0;z-index:22">${ORD[i]}</div>`);
      cards.push({ body, dv, num, nm, st, all: [body, dv, num, nm, st] });
    }
  }
  // 카드가 가로선에서 펼쳐진다
  function cardUnfold(i, t) {
    const c = cards[i];
    master.set(c.body, { opacity: 1 }, t);
    master.fromTo(c.body, { scaleY: .03 }, { scaleY: 1, duration: .6, ease: 'back.out(1.3)', immediateRender: false }, t);
    master.fromTo([c.dv, c.num, c.nm, c.st], { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: .5, stagger: .08, ease: 'power2.out', immediateRender: false }, t + .35);
    sfx(t + .1, 'pop', .6, 1 + i * .12);
  }
  // 둥근 「완료」 표시 + 링 가득
  const badges = [];
  function buildBadges() {
    for (let i = 0; i < 4; i++) {
      const bd = $(`<div style="position:absolute;left:${CL(i) + CW - 22 - 88}px;top:${CTOP + 20}px;width:88px;height:88px;opacity:0;z-index:23"><svg width="88" height="88" viewBox="0 0 88 88" style="position:absolute;left:0;top:0;transform:rotate(-90deg)"><circle class=bgc cx="44" cy="44" r="38" fill="${C[i]}22" stroke="${C[i]}" stroke-width="5" stroke-dasharray="1" pathLength="1" stroke-dashoffset="1" stroke-linecap="round"/></svg><div style="position:absolute;inset:0;display:grid;place-items:center;font:800 26px Pre;color:${C[i]}">완료</div></div>`);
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

  // ───────── 폰 장면 공통 ─────────
  function stepScene(idx, key) {
    buildRail(idx); mkLT();
    const ph = phone(PX, PY, key); ph.show(0, key, .01);
    const enter = () => master.fromTo(ph.el, { x: 140, opacity: 0 }, { x: 0, opacity: 1, duration: .75, ease: 'power3.out' }, .35);
    return { ph, enter };
  }
  // 이 장면의 걸음 이름이 크게 보이는 제목(첫 문장)
  const stepHead = (idx, t, label) => { head(t, `${ORD[idx]}, ${label}`); sfx(t + .1, 'ding', .5); };

  // ───────── 장면 ─────────
  function s1() {
    const h = 170, L1 = LN(1);
    $(`<div style="position:absolute;left:0;width:1920px;top:300px;display:flex;justify-content:center;align-items:flex-end;gap:${h * .06}px;font:900 ${h}px/1 Pre;letter-spacing:-.04em;white-space:nowrap;z-index:6">
     <span id=l1>도전</span><span style="display:inline-flex;gap:${h * .07}px;margin:0 ${h * .04}px ${h * .04}px">${['#10B981', '#3B82F6', '#EC4899'].map(c => `<span class=bar style="display:block;width:${h * .2}px;height:${h * .62}px;border-radius:${h * .1}px;background:${c}"></span>`).join('')}</span><span id=l2>성경미션</span></div>`);
    master.from('#l1', { y: 70, opacity: 0, duration: .5, ease: 'back.out(1.6)' }, .5);
    master.from('.bar', { y: -520, opacity: 0, duration: .8, ease: 'bounce.out', stagger: .14 }, .62);
    master.from('#l2', { y: 70, opacity: 0, duration: .5, ease: 'back.out(1.6)' }, .9);
    [0, 2].forEach(i => sfx(.62 + i * .14 + .38, 'pop', .8, 1 + i * .25)); sfx(.4, 'whoosh', .6);
    const sub = $(`<div class=sub style="position:absolute;left:0;width:1920px;top:560px;text-align:center;font:700 62px Pre;color:#F1F5F9;opacity:0">다음과 같이 <span style="color:${C[1]}">진행</span>돼요</div>`);
    master.fromTo(sub, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'power2.out' }, L1.s + 1.3);
    const circ = [0, 1, 2, 3].map(i => $(`<div style="position:absolute;left:${960 - 4 * 54 - 3 * 22 + i * 130 + 22}px;top:730px;width:108px;height:108px;border-radius:50%;border:6px solid ${C[i]};box-shadow:0 0 28px ${C[i]}66;display:grid;place-items:center;font:800 56px Pre;color:#fff;background:rgba(10,13,18,.9)">${i + 1}</div>`));
    master.from(circ, { scale: 0, opacity: 0, duration: .45, ease: 'back.out(2.4)', stagger: .22 }, L1.s + 2.2);
    [0, 2].forEach(i => sfx(L1.s + 2.2 + i * .22, 'pop', .5, 1 + i * .12));
    unfold(); fold(D - .55);
  }
  function s2() {
    buildCards(); const L1 = LN(1), cue = [.35, 1.4, 2.55, 3.6];
    const t = $(`<div style="position:absolute;left:0;width:1920px;top:150px;text-align:center;font:800 76px Pre;color:#F1F5F9;opacity:0">진행 순서</div>`);
    master.fromTo(t, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'power3.out' }, .5);
    cards.forEach((c, i) => {
      cardUnfold(i, L1.s + cue[i] - .1);
      master.to(c.body, { backgroundColor: C[i] + '26', borderColor: C[i], boxShadow: '0 0 40px ' + C[i] + '55', duration: .5 }, L1.s + cue[i] + .3);
      if (i < 3) master.to(c.body, { backgroundColor: C[i] + '14', borderColor: C[i] + '88', boxShadow: '0 0 0 ' + C[i] + '00', duration: .5 }, L1.s + cue[i + 1] + .2);
    });
    unfold(); fold(D - .55);
  }
  function s3() {
    const { ph, enter } = stepScene(0, 'addr'), L1 = LN(1), L2 = LN(2);
    stepHead(0, L1.s - .05, '접속'); set(L1.s + .1, tagH('사이트', C[0]));
    head(L2.s - .05, '주소창에 써요'); set(L2.s, tagH('인터넷 주소창', C[0]));
    const addr = $(`<div style="position:absolute;left:620px;top:560px;font:900 54px Pre;color:${C[0]};white-space:nowrap;opacity:0;text-shadow:0 0 40px ${C[0]}66;z-index:12">www.wordcamp.co.kr</div>`);
    master.fromTo(addr, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'power3.out', immediateRender: false }, L2.s + .3);
    focus(L2.s + .3, rectOf(ph.layers.addr.querySelector('span[style*="800 21px"]').parentElement), 12);
    unfocus(D - 1.9); enter(); unfold(); fold(D - .55);
  }
  function s4() {
    const { ph, enter } = stepScene(1, 'andr'), L1 = LN(1), L2 = LN(2), L3 = LN(3);
    ph.mk('ios');
    stepHead(1, L1.s - .05, '바로가기 설치');
    head(L2.s - .05, '안드로이드는 이 버튼'); set(L2.s, tagH('바로가기 설치하기', C[1]));
    focus(L2.s + .6, rc(ph, 'andr', '#ib'), 12); unfocus(L3.s - .3);
    head(L3.s - .05, '아이폰은 공유 버튼'); set(L3.s, tagH('아이폰', C[1]));
    ph.show(L3.s - .1, 'ios', .12);
    focus(L3.s + .4, rectOf(ph.layers.ios.querySelector('#ibar span')), 12);
    master.call(() => { document.getElementById('ht2').innerHTML = tagH('홈 화면에 추가', C[1]); }, null, L3.s + 2.7);
    focus(L3.s + 2.7, rectOf(byText(ph.layers.ios, '홈 화면에 추가', 'span')), 10);
    unfocus(D - 1.9); enter(); unfold(); fold(D - .55);
  }
  function s5() {
    const { ph, enter } = stepScene(2, 'signup'), L1 = LN(1), L2 = LN(2);
    stepHead(2, L1.s - .05, '회원가입');
    head(L2.s - .05, '이름, 이메일, 비밀번호'); set(L2.s, tagH('세 가지를 써요', C[2]));
    focus(L2.s + .1, union([...ph.layers.signup.querySelectorAll('.in')].map(rectOf)), 10);
    head(L2.s + 3.1, '가입하기를 눌러요'); set(L2.s + 3.2, tagH('가입하기', C[2]));
    focus(L2.s + 3.2, rectOf(byText(ph.layers.signup, '가입하기')), 12);
    unfocus(D - 1.9); enter(); unfold(); fold(D - .55);
  }
  function s6() {
    const { ph, enter } = stepScene(3, 'onboard'), L1 = LN(1), L2 = LN(2);
    stepHead(3, L1.s - .05, '부서 참여');
    const L = ph.layers.onboard;
    head(L2.s - .05, '부서와 역할을 골라요'); set(L2.s, tagH('부서 · 역할', C[3]));
    focus(L2.s + .1, union([...L.querySelectorAll('.cp')].map(rectOf)), 10);
    master.call(() => { document.getElementById('ht2').innerHTML = tagH('다음', C[3]); }, null, L2.s + 1.5);
    focus(L2.s + 1.5, rectOf(byText(L, '다음')), 12);
    unfocus(D - 1.9); enter(); unfold(); fold(D - .55);
  }
  function s7() {
    buildRail(-1);
    CW = 270; CH = 400; CTOP = 360; CL = i => 640 + i * 292; NFS = i => (i === 3 ? 56 : 62);
    buildCards(); buildBadges(); const L1 = LN(1);
    const t = $(`<div style="position:absolute;left:640px;width:1146px;top:190px;text-align:center;font:900 96px Pre;color:#F1F5F9;opacity:0">준비 끝</div>`);
    master.fromTo(t, { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'power3.out' }, L1.s + .1);
    cards.forEach((c, i) => { cardUnfold(i, .55 + i * .12); stamp(i, L1.s + .7 + i * .75); rowFull(i, L1.s + 1.0 + i * .75); });
    unfold(); fold(D - .55);
  }
  Promise.all([500, 700, 800, 900].map(w => document.fonts.load(w + ' 30px Pre', '가나다 0123 도전 성경'))).then(() => document.fonts.ready).then(() => {
    ({ 1: s1, 2: s2, 3: s3, 4: s4, 5: s5, 6: s6, 7: s7 })[SC]();
    window.READY = true;
  });
})();
