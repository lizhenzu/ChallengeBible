// 영상 1 개편판 · 한 흐름 — 영상 2와 같은 표준: 제목의 이름 있는 동그라미 → 카드로 변신 → 카드가 왼쪽 인디케이터로 변신 → 폰만 접혔다 펼쳐지며 걸음이 바뀜(인디케이터는 계속 남음)
// → 끝: 카드가 펼쳐져 완료 표시 → 4색 링 → 밑줄 + 「준비 끝」 → 접히는 가로선. 폰이 나올 때 괄호 순간 어둡게. 이모지 · 기호 글자 없음. 음성은 기존 tts1 그대로.
(function () {
  const C = ['#86CDB0', '#93B8EA', '#E7A9BE', '#E8CD94'];                 // 민트 · 하늘 · 장미 · 모래
  const NMS = ['접속', '설치', '회원가입', '부서 참여'], ORD = ['첫 번째', '두 번째', '세 번째', '네 번째'];
  ['w', 'q', 'p', 'r'].forEach(k => A2.M[k] && A2.M[k].splice(0, 3, '#0E7C66', '#0A5F4E', '#E3F2EE'));
  document.getElementById('a1css').textContent = A2.css;
  window.SFX = []; const sfx = (t, type, vol = 1, f = 1) => SFX.push({ t, type, vol, f });
  const master = gsap.timeline({ paused: true }); window.master = master;
  const W = document.getElementById('W'), HL = document.getElementById('HL');
  const $ = h => { const d = document.createElement('div'); d.innerHTML = h.trim(); const e = d.firstChild; W.appendChild(e); return e; };
  const PX = 1310, PY = 80, PHB = PY + 14 + 887 - 10;

  // ───────── 시간표(음성) ─────────
  const TJ = TL1, AB = {}, VOICES = []; let END = 0;
  function put(id, ks, gap) {
    AB[id] = AB[id] || {}; let prev = null;
    ks.forEach(k => { const l = TJ[id].lines[k - 1]; let s;
      if (prev === null) s = END + gap; else { const pl = TJ[id].lines[prev - 1]; s = END + (l.s - (pl.s + pl.d)); }
      AB[id][k] = { s, e: s + l.d, d: l.d }; VOICES.push({ file: l.file, start: s }); END = s + l.d; prev = k; });
  }
  put('1', [1], .6); put('2', [1], .5); put('3', [1, 2], 1.4); put('4', [1, 2, 3], 1.1); put('5', [1, 2], 1.1); put('6', [1, 2], 1.1); put('7', [1], 1.6);
  const L = (id, k) => AB[id][k];
  window.VOICES = VOICES; window.TOTAL = L('7', 1).e + 2.6;

  // ───────── 카드(시안 A) ─────────
  let CW = 330, CH = 430, CTOP = 325, CL = i => 261 + i * 356, NFS = i => (i === 3 ? 66 : 76);
  const cards = [];
  function buildCards() {
    cards.length = 0;
    for (let i = 0; i < 4; i++) {
      const body = $(`<div style="position:absolute;left:${CL(i)}px;top:${CTOP}px;width:${CW}px;height:${CH}px;border-radius:38px;background:${C[i]}14;border:2px solid ${C[i]}88;opacity:0;z-index:20"></div>`);
      const dv = $(`<div style="position:absolute;left:${CL(i) + 44}px;width:${CW - 88}px;top:${CTOP + CH - 86}px;height:2px;background:${C[i]}55;opacity:0;z-index:21"></div>`);
      const num = $(`<div style="position:absolute;left:${CL(i)}px;width:${CW}px;top:${CTOP + 44}px;text-align:center;font:800 36px/1 Pre;color:${C[i]};letter-spacing:.08em;opacity:0;z-index:22">0${i + 1}</div>`);
      const nm = $(`<div style="position:absolute;left:${CL(i)}px;width:${CW}px;top:${CTOP + 160}px;text-align:center;font:800 ${NFS(i)}px/1 Pre;color:#fff;white-space:nowrap;opacity:0;z-index:22">${NMS[i]}</div>`);
      const st = $(`<div style="position:absolute;left:${CL(i)}px;width:${CW}px;top:${CTOP + CH - 66}px;text-align:center;font:800 34px/1 Pre;color:rgba(255,255,255,.5);opacity:0;z-index:22">${ORD[i]}</div>`);
      cards.push({ body, dv, num, nm, st, all: [body, dv, num, nm, st] });
    }
  }
  // ───────── 인디케이터(시안 B 링) ─────────
  const RXs = 100, RYs = 330, SPs = 100, RR = 34, RL = 2 * Math.PI * RR, NMX = RXs + 84 + 24, rows = [];
  function buildRail() {
    for (let i = 0; i < 4; i++) {
      const y = RYs + i * SPs;
      const ring = $(`<div style="position:absolute;left:${RXs}px;top:${y}px;width:84px;height:84px;opacity:0;z-index:12"><svg width="84" height="84" viewBox="0 0 84 84" style="position:absolute;left:0;top:0;transform:rotate(-90deg)"><circle cx="42" cy="42" r="${RR}" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="6"/><circle class=arc cx="42" cy="42" r="${RR}" fill="none" stroke="${C[i]}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${RL}" stroke-dashoffset="${RL}"/></svg><div class=rn style="position:absolute;inset:0;display:grid;place-items:center;font:800 36px Pre;color:rgba(255,255,255,.45)">${i + 1}</div></div>`);
      const nm = $(`<div style="position:absolute;left:${NMX}px;top:${y}px;height:84px;line-height:84px;font:800 54px Pre;color:rgba(255,255,255,.4);white-space:nowrap;opacity:0;z-index:12">${NMS[i]}</div>`);
      const STX = NMX + nm.offsetWidth + 20;
      const st = $(`<div style="position:absolute;left:${STX}px;top:${y}px;height:84px;line-height:84px;font:700 26px Pre;color:${C[i]};opacity:0;white-space:nowrap;z-index:12"></div>`);
      rows.push({ ring, nm, st, STX, y, arc: ring.querySelector('.arc'), rn: ring.querySelector('.rn'), cx: RXs + 42, cy: y + 42 });
    }
  }
  const rowAct = (i, t) => { const r = rows[i];
    master.fromTo(r.arc, { strokeDashoffset: RL }, { strokeDashoffset: RL * .65, duration: .7, ease: 'power2.out', immediateRender: false }, t);
    master.to([r.nm, r.rn], { color: '#fff', duration: .3 }, t); master.to(r.ring, { filter: `drop-shadow(0 0 12px ${C[i]}aa)`, duration: .4 }, t);
    master.call(() => { r.st.textContent = '진행 중'; }, null, t); master.fromTo(r.st, { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: .35, immediateRender: false }, t + .1); };
  const rowIdle = (i, t) => { const r = rows[i];
    master.to(r.arc, { strokeDashoffset: RL, duration: .5 }, t); master.to(r.nm, { color: 'rgba(255,255,255,.4)', duration: .4 }, t); master.to(r.rn, { color: 'rgba(255,255,255,.45)', duration: .4 }, t);
    master.to(r.ring, { filter: `drop-shadow(0 0 0px ${C[i]}00)`, duration: .4 }, t); master.to(r.st, { opacity: 0, duration: .3 }, t); };
  const rowFull = (i, t) => { const r = rows[i];
    master.to(r.arc, { strokeDashoffset: 0, duration: .6, ease: 'power2.out' }, t); master.to([r.nm, r.rn], { color: '#fff', duration: .3 }, t);
    master.to(r.ring, { filter: `drop-shadow(0 0 12px ${C[i]}aa)`, duration: .4 }, t); master.to(r.st, { opacity: 0, duration: .3 }, t); };

  // ───────── 글 · 폰 도우미 ─────────
  const head = (t, html) => { master.call(() => { document.getElementById('ht').innerHTML = html; }, null, t); master.fromTo('#ht', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .35, ease: 'power2.out', immediateRender: false }, t); };
  const set = (t, html) => master.call(() => { document.getElementById('ht2').innerHTML = html; }, null, t);
  const tagH = (s, c) => `<span class=tag style="--c:${c}"><i></i>${s}</span>`;
  function phone(key) {
    const p = $(`<div class=phone style="left:${PX}px;top:${PY}px;opacity:0"><div class=scr><div class=notch></div></div></div>`), scr = p.querySelector('.scr');
    const layers = {}; let cur = null;
    const mk = k => { const l = document.createElement('div'); l.className = 'layer'; l.innerHTML = A2.S[k](); scr.insertBefore(l, scr.querySelector('.notch')); gsap.set(l, { opacity: 0 }); layers[k] = l; return l; };
    const show = (t, k, d = .12) => { const l = layers[k] || mk(k); if (cur) master.to(layers[cur], { opacity: 0, duration: d }, t); master.to(l, { opacity: 1, duration: d }, t); cur = k; };
    const o = { el: p, scr, mk, show, layers }; show(0, key, .01); gsap.set(layers[key], { opacity: 1 }); return o;
  }
  const rectOf = el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  const byText = (root, txt, tag) => { let best = null; root.querySelectorAll(tag || '*').forEach(e => { if (e.textContent.trim() === txt && (!best || best.contains(e))) best = e; }); return best; };
  const union = rs => [Math.min(...rs.map(r => r[0])), Math.min(...rs.map(r => r[1])), Math.max(...rs.map(r => r[2])), Math.max(...rs.map(r => r[3]))];
  // 분홍 사각 괄호(확정안: 변 절반 · 두께 0.7배 · 끝 각짐) + 파란 밑줄(폰 안쪽) + 폰이 순간 어두워졌다 밝아짐(알파 .12 · 약 .5초)
  let curF = null, curPH = null;
  function focus(t, rcc, pad = 12) {
    const [x0, y0, x1, y1] = [rcc[0] - pad, rcc[1] - pad, rcc[2] + pad, rcc[3] + pad];
    if (curF) master.to(curF, { opacity: 0, duration: .3 }, t);
    const NS = 'http://www.w3.org/2000/svg', mn = Math.min(x1 - x0, y1 - y0), Lm = (mn >= 104 ? 52 : Math.max(22, mn * .4)) * .5, Wd = (mn > 120 ? 10 : 8) * .7, G = 92, Dd = .9;
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', 1920); svg.setAttribute('height', 1080); svg.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;overflow:visible;opacity:0'; HL.appendChild(svg);
    const mkp = (d, st) => { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); e.setAttribute('stroke', st || '#ff4fa3'); e.setAttribute('stroke-width', Wd); e.setAttribute('stroke-linecap', 'butt'); e.setAttribute('stroke-linejoin', 'miter'); e.setAttribute('fill', 'none'); e.style.opacity = 0; svg.appendChild(e); return e; };
    [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].forEach(c => {
      const e = mkp('M' + c[0] + ' ' + (c[1] + c[3] * Lm) + ' L' + c[0] + ' ' + c[1] + ' L' + (c[0] + c[2] * Lm) + ' ' + c[1]);
      master.fromTo(e, { x: -c[2] * G, y: -c[3] * G, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: Dd, ease: 'back.out(2.2)', immediateRender: false }, t); });
    const uy = Math.min(y1 + 14, PHB);
    const ul = mkp('M' + (x0 + 20) + ' ' + uy + ' L' + (x1 - 20) + ' ' + uy, '#1f6bff'); ul.setAttribute('pathLength', 1); ul.style.strokeDasharray = '1'; ul.style.strokeDashoffset = '1';
    master.set(ul, { opacity: 1 }, t + Dd - .3); master.to(ul, { strokeDashoffset: 0, duration: Dd * .6, ease: 'power2.inOut' }, t + Dd - .3);
    master.set(svg, { opacity: 1 }, t); sfx(t, 'tok', .9); curF = svg;
    if (curPH) {   // 폰 안만 순간 어둡게(구멍이 괄호 자리)
      const sc = curPH.scr.getBoundingClientRect(), sp = document.createElement('div');
      sp.style.cssText = `position:absolute;left:${x0 - sc.left}px;top:${y0 - sc.top}px;width:${x1 - x0}px;height:${y1 - y0}px;border-radius:14px;box-shadow:0 0 0 2000px rgba(0,0,0,.12);opacity:0;pointer-events:none;z-index:9`; curPH.scr.appendChild(sp);
      master.to(sp, { opacity: 1, duration: .3 }, t); master.to(sp, { opacity: 0, duration: .45, ease: 'power1.inOut' }, t + Dd + .5);
    }
    return svg;
  }
  const unfocus = t => { if (curF) master.to(curF, { opacity: 0, duration: .4 }, t); curF = null; };

  // 카드 · 완료 표시 · 변신 부품(영상 2와 같은 방식)
  const badges = [];
  function buildBadges() {
    badges.length = 0;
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
  // 동그라미(제목의 이름 있는 박스) → 카드: 조각이 날아와 조립(시안 c)
  function cardIn(i, circ, t) {
    const c = cards[i], R = (a, b) => a + Math.sin((i + 1) * b) * 300;
    master.to(circ, { scale: 1.3, opacity: 0, duration: .4 }, t);
    master.fromTo(c.body, { opacity: 0 }, { opacity: 1, duration: .6, immediateRender: false }, t + .3);
    [c.dv, c.num, c.nm, c.st].forEach((e, k) => { gsap.set(e, { opacity: 0 });
      master.fromTo(e, { x: R(0, 7 + k), y: R(0, 3 + k) * .6, rotation: (k - 1.5) * 22, opacity: 0 }, { x: 0, y: 0, rotation: 0, opacity: 1, duration: 1.0, ease: 'power3.out', immediateRender: false }, t + .25 + k * .1); });
    sfx(t + .4, 'whoosh', .35); sfx(t + .6, 'pop', .6, 1 + i * .15);
  }
  // 카드 → 인디케이터 칸(조각이 날아가 조립)
  function morph(i, t) {
    const r = rows[i], c = cards[i], tx = RXs, ty = r.y, D = .95;
    master.to([c.dv], { opacity: 0, duration: .25 }, t);
    master.to(c.body, { left: tx, top: ty, width: 84, height: 84, borderRadius: 42, duration: .9, ease: 'power3.inOut' }, t);
    master.to(c.body, { opacity: 0, duration: .25 }, t + .85);
    master.to(c.num, { left: tx + 42 - CW / 2, top: ty + 25, duration: D, ease: 'power3.inOut', letterSpacing: '0em' }, t);
    master.call(() => { c.num.textContent = String(i + 1); }, null, t + D * .8);
    master.to(c.nm, { left: NMX + r.nm.offsetWidth / 2 - CW / 2, top: ty + 14, fontSize: 54, duration: D, ease: 'power3.inOut' }, t);
    master.to(c.st, { left: r.STX + 40 - CW / 2, top: ty + 28, fontSize: 26, duration: D, ease: 'power3.inOut' }, t);
    master.fromTo(r.ring, { opacity: 0 }, { opacity: 1, duration: .25, immediateRender: false }, t + D * .7);
    master.set(r.nm, { opacity: 1 }, t + D); master.to([c.num, c.nm, c.st], { opacity: 0, duration: .15 }, t + D);
    sfx(t + .2, 'whoosh', .4); sfx(t + .9, 'pop', .6, 1 + i * .15);
  }

  // ───────── 전체 조립 ─────────
  window.buildAll = function () {
    buildCards(); buildRail();
    const PHs = { addr: phone('addr'), andr: phone('andr'), signup: phone('signup'), onboard: phone('onboard') };
    PHs.andr.mk('ios');
    // 괄호 좌표는 폰이 제자리에 있을 때 미리 잰다
    const RC = {
      addr: rectOf(PHs.addr.layers.addr.querySelector('span[style*="800 21px"]').parentElement),
      andr: rectOf(PHs.andr.layers.andr.querySelector('#ib')),
      ios1: null, ios2: null,
      signupF: union([...PHs.signup.layers.signup.querySelectorAll('.in')].map(rectOf)), signupB: rectOf(byText(PHs.signup.layers.signup, '가입하기')),
      onbC: union([...PHs.onboard.layers.onboard.querySelectorAll('.cp')].map(rectOf)), onbN: rectOf(byText(PHs.onboard.layers.onboard, '다음'))
    };
    gsap.set(PHs.andr.layers.ios, { opacity: 1 }); RC.ios1 = rectOf(PHs.andr.layers.ios.querySelector('#ibar span')); RC.ios2 = rectOf(byText(PHs.andr.layers.ios, '홈 화면에 추가', 'span')); gsap.set(PHs.andr.layers.ios, { opacity: 0 });

    $(`<div id=LT style="position:absolute;left:620px;top:340px;width:650px;z-index:12"><div id=ht class=h1 style="font-size:58px;white-space:nowrap;opacity:0"></div><div id=ht2 class=sub style="margin-top:30px;min-height:90px"></div></div>`);

    // ───── 제목(영상 2와 같은 방식) ─────
    const L1 = L('1', 1), h = 150, bw = h * .2;
    const logo = $(`<div style="position:absolute;left:0;width:1920px;top:300px;display:flex;justify-content:center;align-items:flex-end;gap:${h * .06}px;font:900 ${h}px/1 Pre;letter-spacing:-.04em;white-space:nowrap;z-index:6">
     <span id=l1>도전</span><span style="display:inline-flex;gap:${h * .07}px;margin:0 ${h * .04}px ${h * .04}px">${['#10B981', '#3B82F6', '#EC4899'].map(c => `<span class=bar style="display:block;width:${bw}px;height:${h * .62}px;border-radius:${bw / 2}px;background:${c}"></span>`).join('')}</span><span id=l2>성경미션</span></div>`);
    const T0 = .6;
    master.from('#l1', { y: 70, opacity: 0, duration: .5, ease: 'back.out(1.6)' }, T0);
    master.from('.bar', { y: -520, opacity: 0, duration: .8, ease: 'bounce.out', stagger: .14 }, T0 + .12);
    master.from('#l2', { y: 70, opacity: 0, duration: .5, ease: 'back.out(1.6)' }, T0 + .4);
    [0, 2].forEach(i => sfx(T0 + .12 + i * .14 + .38, 'pop', .8, 1 + i * .25)); sfx(T0 - .1, 'whoosh', .6);
    const sub = $(`<div class=sub style="position:absolute;left:0;width:1920px;top:520px;text-align:center;font:700 56px Pre;color:#F1F5F9;opacity:0;z-index:6">다음과 같이 <span style="color:${C[1]}">진행</span>돼요</div>`);
    master.fromTo(sub, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: 'power2.out' }, L1.s + 1.2);
    const chips = [360, 760, 1160, 1560].map((cx, i) => {
      const t = $(`<div style="position:absolute;left:${cx - 150}px;top:650px;width:300px;opacity:0;text-align:center;z-index:6">
        <div style="width:96px;height:96px;margin:0 auto;border-radius:50%;border:6px solid ${C[i]};box-shadow:0 0 28px ${C[i]}55;display:grid;place-items:center;font:800 52px Pre;color:#fff">${i + 1}</div>
        <div style="margin-top:20px;font:800 56px Pre;color:#fff;white-space:nowrap">${NMS[i]}</div></div>`);
      master.fromTo(t, { y: 60, opacity: 0, scale: .8 }, { y: 0, opacity: 1, scale: 1, duration: .5, ease: 'back.out(1.8)' }, L1.s + 2.2 + i * .22); if (i % 2 === 0) sfx(L1.s + 2.2 + i * .22 + .1, 'pop', .6, 1 + i * .12);
      return t; });
    const tG = L1.e + .5;
    master.to([logo, sub], { y: -140, opacity: 0, duration: .8, ease: 'power2.in' }, tG);
    chips.forEach((ch, i) => { const cx0 = [360, 760, 1160, 1560][i], cx1 = CL(i) + CW / 2;
      master.to(ch, { x: cx1 - cx0, y: 492 - 650, duration: 1.0, ease: 'power2.inOut' }, tG + i * .06);
      master.to(ch, { scale: 1.07, duration: .9, yoyo: true, repeat: 5, ease: 'sine.inOut', transformOrigin: '50% 50%' }, tG + 1.3 + i * .25); });

    // ───── 진행 순서: 동그라미가 카드로 변신 ─────
    const c2 = L('2', 1), cue = [.35, 1.4, 2.55, 3.6];
    cards.forEach((c, i) => cardIn(i, chips[i], c2.s + cue[i] - .2));

    // ───── 첫 번째 걸음 시작: 카드가 인디케이터로 변신 + 폰 ─────
    const s3 = L('3', 1), TM = s3.s + .2;
    master.to(cards.slice(1).map(c => c.all).flat(), { opacity: 1, duration: .15 }, TM - .05);
    cards.forEach((c, i) => morph(i, TM + i * .15));
    rowAct(0, TM + 1.0);
    const P1 = PHs.addr; gsap.set(P1.el, { rotateY: -8, x: 1500, opacity: 1 });
    master.fromTo(P1.el, { x: 1500, filter: 'blur(10px)' }, { x: 0, rotateY: 0, filter: 'blur(0px)', duration: 1.1, ease: 'power3.out', immediateRender: false }, TM + .9); sfx(TM + .9, 'whoosh', .5);

    // 폰 이음: 옛 폰이 위아래로 접혀 빛 줄이 되고, 새 폰이 같은 자리 빛 줄에서 펼쳐진다. 인디케이터는 그대로.
    function trans(from, to, t, col) {
      const ln = $(`<div style="position:absolute;left:${PX}px;top:${PY + 457 - 3}px;width:438px;height:6px;border-radius:3px;background:${col};box-shadow:0 0 28px ${col};opacity:0;z-index:30"></div>`);
      master.to(from.el, { scaleY: .03, duration: .4, ease: 'power2.in' }, t);
      master.fromTo(ln, { opacity: 0 }, { opacity: 1, duration: .1, immediateRender: false }, t + .36);
      master.set(from.el, { opacity: 0 }, t + .45);
      master.set(to.el, { opacity: 1, scaleY: .03 }, t + .45);
      master.to(to.el, { scaleY: 1, duration: .5, ease: 'power2.out' }, t + .5);
      master.to(ln, { opacity: 0, duration: .15 }, t + .55);
      sfx(t, 'whoosh', .5, .9);
    }
    gsap.set([PHs.andr.el, PHs.signup.el, PHs.onboard.el], { opacity: 0 });

    // ───── 3 접속 ─────
    curPH = P1;
    const a1 = L('3', 1), a2 = L('3', 2);
    head(a1.s + 1.0, '첫 번째, 접속'); set(a1.s + 1.1, tagH('사이트', C[0]));
    head(a2.s - .05, '주소창에 써요'); set(a2.s, tagH('인터넷 주소창', C[0]));
    const addr = $(`<div style="position:absolute;left:620px;top:560px;font:900 54px Pre;color:${C[0]};white-space:nowrap;opacity:0;text-shadow:0 0 40px ${C[0]}66;z-index:12">www.wordcamp.co.kr</div>`);
    master.fromTo(addr, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'power3.out', immediateRender: false }, a2.s + .3);
    focus(a2.s + .3, RC.addr, 12); unfocus(a2.e + .2); master.to(addr, { opacity: 0, duration: .3 }, a2.e + .3);

    // ───── 4 설치 ─────
    const b1 = L('4', 1), b2 = L('4', 2), b3 = L('4', 3), tB = b1.s - 1.0;
    trans(PHs.addr, PHs.andr, tB, C[1]); rowIdle(0, tB + .1); rowAct(1, tB + .5);
    head(tB + .1, '두 번째, 바로가기 설치'); set(tB + .1, '');
    curPH = PHs.andr;
    head(b2.s - .05, '안드로이드는 이 버튼'); set(b2.s, tagH('바로가기 설치하기', C[1]));
    focus(b2.s + .6, RC.andr, 12); unfocus(b3.s - .3);
    head(b3.s - .05, '아이폰은 공유 버튼'); set(b3.s, tagH('아이폰', C[1]));
    PHs.andr.show(b3.s - .1, 'ios', .12);
    focus(b3.s + .4, RC.ios1, 12);
    master.call(() => { document.getElementById('ht2').innerHTML = tagH('홈 화면에 추가', C[1]); }, null, b3.s + 2.7);
    focus(b3.s + 2.7, RC.ios2, 10); unfocus(b3.e + .2);

    // ───── 5 회원가입 ─────
    const c1 = L('5', 1), c2b = L('5', 2), tC = c1.s - 1.0;
    trans(PHs.andr, PHs.signup, tC, C[2]); rowIdle(1, tC + .1); rowAct(2, tC + .5);
    head(tC + .1, '세 번째, 회원가입'); set(tC + .1, '');
    curPH = PHs.signup;
    head(c2b.s - .05, '이름, 이메일, 비밀번호'); set(c2b.s, tagH('세 가지를 써요', C[2]));
    focus(c2b.s + .1, RC.signupF, 10);
    head(c2b.s + 3.1, '가입하기를 눌러요'); set(c2b.s + 3.2, tagH('가입하기', C[2]));
    focus(c2b.s + 3.2, RC.signupB, 12); unfocus(c2b.e + .2);

    // ───── 6 부서 참여 ─────
    const d1 = L('6', 1), d2 = L('6', 2), tD = d1.s - 1.0;
    trans(PHs.signup, PHs.onboard, tD, C[3]); rowIdle(2, tD + .1); rowAct(3, tD + .5);
    head(tD + .1, '네 번째, 부서 참여'); set(tD + .1, '');
    curPH = PHs.onboard;
    head(d2.s - .05, '부서와 역할을 골라요'); set(d2.s, tagH('부서 · 역할', C[3]));
    focus(d2.s + .1, RC.onbC, 10);
    master.call(() => { document.getElementById('ht2').innerHTML = tagH('다음', C[3]); }, null, d2.s + 1.5);
    focus(d2.s + 1.5, RC.onbN, 12); unfocus(d2.e + .2);

    // ───── 7 맺음: 폰이 접히고 카드 4장이 펼쳐져 완료 → 4색 링 → 밑줄 + 「준비 끝」 → 접히는 가로선 ─────
    const e1 = L('7', 1), tE = e1.s - 1.3;
    curPH = null;
    const lnE = $(`<div style="position:absolute;left:${PX}px;top:${PY + 457 - 3}px;width:438px;height:6px;border-radius:3px;background:${C[3]};box-shadow:0 0 28px ${C[3]};opacity:0;z-index:30"></div>`);
    master.to(PHs.onboard.el, { scaleY: .03, duration: .4, ease: 'power2.in' }, tE);
    master.fromTo(lnE, { opacity: 0 }, { opacity: 1, duration: .1, immediateRender: false }, tE + .36);
    master.set(PHs.onboard.el, { opacity: 0 }, tE + .45); master.to(lnE, { opacity: 0, duration: .3 }, tE + .55);
    master.to('#LT', { opacity: 0, duration: .3 }, tE); sfx(tE, 'whoosh', .5, .9);
    // 끝 카드 배치(인디케이터 오른쪽)
    CW = 270; CH = 400; CTOP = 360; CL = i => 640 + i * 292; NFS = i => (i === 3 ? 56 : 62);
    buildCards(); buildBadges();
    const cardsE = cards.slice(-4);
    cardsE.forEach((c, i) => { const t = tE + .6 + i * .12;
      master.set(c.body, { opacity: 1 }, t);
      master.fromTo(c.body, { scaleY: .03 }, { scaleY: 1, duration: .6, ease: 'back.out(1.3)', immediateRender: false }, t);
      master.fromTo([c.dv, c.num, c.nm, c.st], { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: .5, stagger: .08, ease: 'power2.out', immediateRender: false }, t + .35);
      sfx(t + .1, 'pop', .6, 1 + i * .12); });
    cardsE.forEach((c, i) => { const t = e1.s + .5 + i * .6; stamp(i, t); rowFull(i, t + .6); });
    // 카드가 모여 4색 큰 링 → 링이 풀려 4색 밑줄 + 「준비 끝」
    const tR = e1.s + .5 + 4 * .6 + .5, CX = 1213, NS = 'http://www.w3.org/2000/svg';
    cardsE.forEach((c, i) => master.to([c.body, ...c.all, badges[i].bd], { x: CX - (CL(i) + CW / 2), y: 0, scale: .25, opacity: 0, duration: .8, ease: 'power3.in' }, tR + i * .04));
    const LR = 2 * Math.PI * 110, ring = $(`<div style="position:absolute;left:${CX - 150}px;top:390px;width:300px;height:300px;opacity:0;z-index:25"><svg width="300" height="300" viewBox="0 0 300 300">${[0, 1, 2, 3].map(i => `<circle class=q cx="150" cy="150" r="110" fill="none" stroke="${C[i]}" stroke-width="20" stroke-linecap="round" stroke-dasharray="${LR / 4 - 26} ${LR}" stroke-dashoffset="${LR / 4 - 26}" transform="rotate(${-90 + i * 90 + 13} 150 150)"/>`).join('')}</svg></div>`);
    master.set(ring, { opacity: 1 }, tR + .6);
    ring.querySelectorAll('.q').forEach((q, i) => master.to(q, { strokeDashoffset: 0, duration: .5, ease: 'power2.out' }, tR + .6 + i * .3));
    master.fromTo(ring, { scale: .6 }, { scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, tR + .6);
    sfx(tR + .6, 'pop', .7, .9); sfx(tR + 1.8, 'ding', .6, 1.4);
    const tM = tR + 2.2;
    master.to(ring, { scale: 1.5, opacity: 0, duration: .55, ease: 'power2.in' }, tM);
    const T2 = $(`<div style="position:absolute;left:${CX - 550}px;width:1100px;top:470px;text-align:center;font:800 104px/1.1 Pre;letter-spacing:-.035em;white-space:nowrap;opacity:0;z-index:12">준비 끝</div>`);
    const UL = 560, seg = (UL - 30) / 4, ux = CX - UL / 2, uy = 600;
    [0, 1, 2, 3].forEach(i => { const bar = $(`<div style="position:absolute;left:${ux + i * (seg + 10)}px;top:${uy}px;width:${seg}px;height:10px;border-radius:5px;background:${C[i]};box-shadow:0 0 18px ${C[i]}88;opacity:0;z-index:13"></div>`);
      master.set(bar, { opacity: 1 }, tM); master.fromTo(bar, { scaleX: .25, y: -40 }, { scaleX: 1, y: 0, duration: .9, ease: 'power3.inOut', immediateRender: false }, tM); });
    master.fromTo(T2, { scale: .3, opacity: 0, y: 13, filter: 'blur(12px)' }, { scale: 1, opacity: 1, y: 0, filter: 'blur(0px)', duration: .9, ease: 'power3.out', immediateRender: false }, tM + .15);
    sfx(tM + .1, 'whoosh', .5, 1.1); sfx(tM + .95, 'pop', .6, 1.2);
    // 마지막: 접히는 가로선으로 「뿅」
    const tF = Math.max(e1.e + .3, tM + 2.4);
    master.to(W, { scaleY: .004, duration: .5, ease: 'power2.inOut' }, tF);
    master.fromTo('#line', { opacity: 0 }, { opacity: 1, duration: .1, ease: 'power1.out', immediateRender: false }, tF + .47);
    master.to('#line', { opacity: 0, duration: .2 }, tF + 1.2);
    sfx(tF, 'whoosh', .6, .8); window.TOTAL = Math.max(window.TOTAL, tF + 1.6);
  };
  (async () => {
    await Promise.all([500, 700, 800, 900].map(w => document.fonts.load(w + ' 30px Pre', '가나다 0123 도전 성경')));
    await document.fonts.ready;
    buildAll();
    master.set({}, {}, window.TOTAL);
    const sid = document.getElementById('sid'); if (new URLSearchParams(location.search).get('final')) sid.style.display = 'none'; else master.eventCallback('onUpdate', () => { const t = master.time(); sid.textContent = '1 · ' + Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); });
    window.READY = true;
  })();
})();
