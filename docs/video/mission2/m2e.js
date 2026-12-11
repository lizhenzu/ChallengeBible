// 영상 2-3 끝부분 시안 3가지(v=1 · 2 · 3) — 4가지 설명이 모두 끝난 뒤: 카드 다시 나옴 → 완료 처리 → 접히는 가로선으로 「뿅」 끝.
// 카드 시안 A · 인디케이터 시안 B(링) · 파스텔 4색. 이모지 · 기호 글자 · 그림 아이콘 없음.
(function () {
  const V = +(new URLSearchParams(location.search).get('v') || 1);
  const C = ['#86CDB0', '#93B8EA', '#E7A9BE', '#E8CD94'], NMS = ['말씀', '퀴즈', '기도', '암송'];
  // ───────── 시간표: 4가지 설명이 끝난 뒤 ─────────
  const TJ = window.TL2N, AB = {}, VOICES = []; let END = 0;
  function put(id, ks, gap) {
    AB[id] = AB[id] || {}; let prev = null;
    ks.forEach(k => { const l = TJ[id].lines[k - 1]; let s;
      if (prev === null) s = END + gap; else { const pl = TJ[id].lines[prev - 1]; s = END + (l.s - (pl.s + pl.d)); }
      AB[id][k] = { s, e: s + l.d, d: l.d }; VOICES.push({ file: l.file, start: s }); END = s + l.d; prev = k; });
  }
  put('2-1', [3], 1.4); put('c-sum', [4, 3], 2.4);     // 설명이 끝난 뒤 곧바로 카드 → 완료 설명(네 가지 다시 설명하는 문장은 뺐다)
  const E = AB['2-1'][3], s3 = AB['c-sum'][3], a4 = AB['c-sum'][4];
  window.TOTAL = s3.e + 3.0; window.VOICES = VOICES;
  // ───────── 인디케이터(시안 B 링) ─────────
  const RXs = 100, RYs = 330, SPs = 100, RR = 34, RL = 2 * Math.PI * RR, NMX = RXs + 84 + 24, STX = NMX + 108 + 20, rows = [];
  function buildRail() {
    for (let i = 0; i < 4; i++) {
      const y = RYs + i * SPs;
      const ring = $(`<div style="position:absolute;left:${RXs}px;top:${y}px;width:84px;height:84px;opacity:0;z-index:12"><svg width="84" height="84" viewBox="0 0 84 84" style="position:absolute;left:0;top:0;transform:rotate(-90deg)"><circle cx="42" cy="42" r="${RR}" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="6"/><circle class=arc cx="42" cy="42" r="${RR}" fill="none" stroke="${C[i]}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${RL}" stroke-dashoffset="${RL}"/></svg><div class=rn style="position:absolute;inset:0;display:grid;place-items:center;font:800 36px Pre;color:rgba(255,255,255,.45)">${i + 1}</div></div>`);
      const nm = $(`<div style="position:absolute;left:${NMX}px;top:${y}px;height:84px;line-height:84px;font:800 54px Pre;color:rgba(255,255,255,.4);opacity:0;z-index:12">${NMS[i]}</div>`);
      const st = $(`<div style="position:absolute;left:${STX}px;top:${y}px;height:84px;line-height:84px;font:700 26px Pre;color:${C[i]};opacity:0;z-index:12"></div>`);
      rows.push({ ring, nm, st, arc: ring.querySelector('.arc'), rn: ring.querySelector('.rn'), cx: RXs + 42, cy: y + 42 });
    }
  }
  function ringFull(i, t) {
    const r = rows[i];
    master.to(r.arc, { strokeDashoffset: 0, duration: .6, ease: 'power2.out' }, t);
    master.to([r.nm, r.rn], { color: '#fff', duration: .3 }, t);
    master.to(r.ring, { filter: `drop-shadow(0 0 12px ${C[i]}aa)`, duration: .3 }, t);
    master.to(r.ring, { filter: `drop-shadow(0 0 0px ${C[i]}00)`, duration: .6 }, t + .7);
    master.call(() => { r.st.textContent = '완료'; }, null, t + .3);
    master.fromTo(r.st, { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: .35, immediateRender: false }, t + .3);
    master.fromTo(r.ring, { scale: 1 }, { scale: 1.12, duration: .2, yoyo: true, repeat: 1, immediateRender: false }, t + .1);
  }
  // ───────── 카드(시안 A, 작게) ─────────
  const K = 250 / 330, CWk = 250, CHk = Math.round(430 * K), TOPk = Math.round((1080 - CHk) / 2), LK = i => 700 + i * 270, cards = [], fold = [];
  const reg = (el, top) => { fold.push({ el, top }); return el; };
  function buildCards() {
    for (let i = 0; i < 4; i++) {
      const L0 = LK(i);
      const body = reg($(`<div style="position:absolute;left:${L0}px;top:${TOPk}px;width:${CWk}px;height:${CHk}px;border-radius:29px;background:${C[i]}14;border:2px solid ${C[i]}88;opacity:0;z-index:20"></div>`), TOPk);
      const dv = reg($(`<div style="position:absolute;left:${L0 + 33}px;width:${CWk - 66}px;top:${TOPk + CHk - 65}px;height:2px;background:${C[i]}55;opacity:0;z-index:21"></div>`), TOPk + CHk - 65);
      const num = reg($(`<div style="position:absolute;left:${L0}px;width:${CWk}px;top:${TOPk + 33}px;text-align:center;font:800 27px/1 Pre;color:${C[i]};letter-spacing:.08em;opacity:0;z-index:22">0${i + 1}</div>`), TOPk + 33);
      const nm = reg($(`<div style="position:absolute;left:${L0}px;width:${CWk}px;top:${TOPk + 114}px;text-align:center;font:800 79px/1 Pre;color:#fff;opacity:0;z-index:22">${NMS[i]}</div>`), TOPk + 114);
      const st = reg($(`<div style="position:absolute;left:${L0}px;width:${CWk}px;top:${TOPk + CHk - 50}px;text-align:center;font:800 26px/1 Pre;color:rgba(255,255,255,.5);opacity:0;z-index:22">아직</div>`), TOPk + CHk - 50);
      const bd = reg($(`<div style="position:absolute;left:${L0 + CWk - 17 - 67}px;top:${TOPk + 15}px;width:67px;height:67px;opacity:0;z-index:23"><svg width="67" height="67" viewBox="0 0 88 88" style="position:absolute;left:0;top:0;transform:rotate(-90deg)"><circle class=bgc cx="44" cy="44" r="38" fill="${C[i]}22" stroke="${C[i]}" stroke-width="5" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg><div style="position:absolute;inset:0;display:grid;place-items:center;font:800 21px Pre;color:${C[i]}">완료</div></div>`), TOPk + 15);
      cards.push({ body, dv, num, nm, st, bd, ring: bd.querySelector('.bgc'), all: [body, dv, num, nm, st], cx: L0 + CWk - 17 - 33, cy: TOPk + 15 + 33 });
    }
  }
  const burst = (x, y, t, n = 10, col = '#fff') => { for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + .3, d = 80 + (k % 3) * 36;
    const p = $(`<i style="position:absolute;left:${x - 5}px;top:${y - 5}px;width:10px;height:10px;border-radius:50%;background:${col};opacity:0;z-index:35;box-shadow:0 0 12px ${col}"></i>`);
    master.fromTo(p, { opacity: 1, x: 0, y: 0, scale: 1 }, { x: Math.cos(a) * d, y: Math.sin(a) * d, opacity: 0, scale: .3, duration: .8, ease: 'power2.out', immediateRender: false }, t); } };
  // 카드 조각이 날아와 조립된다
  function cardIn(i, t) {
    const c = cards[i], R = (b, k) => Math.sin((i + 1) * b + k) * 280;
    master.fromTo(c.body, { opacity: 0 }, { opacity: 1, duration: .6, immediateRender: false }, t + .2);
    [c.dv, c.num, c.nm, c.st].forEach((e, k) => master.fromTo(e, { x: R(7, k), y: R(3, k) * .55, rotation: (k - 1.5) * 22, opacity: 0 }, { x: 0, y: 0, rotation: 0, opacity: 1, duration: .9, ease: 'power3.out', immediateRender: false }, t + .15 + k * .09));
    sfx(t + .3, 'whoosh', .35); sfx(t + .6, 'pop', .6, 1 + i * .15);
  }
  // 완료 표시 그리기(공통)
  function stampCard(i, t) {
    const c = cards[i];
    master.set(c.bd, { opacity: 1 }, t);
    master.fromTo(c.ring, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .6, ease: 'power2.out', immediateRender: false }, t);
    master.fromTo(c.bd.lastChild, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(2.2)', immediateRender: false }, t + .45);
    master.call(() => { c.st.textContent = '완료'; }, null, t + .5);
    master.to(c.st, { color: C[i], duration: .3 }, t + .5);
    master.to(c.body, { backgroundColor: C[i] + '30', duration: .4 }, t + .5);
    master.fromTo(c.body, { y: 0 }, { y: -10, duration: .22, yoyo: true, repeat: 1, immediateRender: false }, t + .5);
    sfx(t + .5, 'ding', .55, 1 + i * .12);
  }
  // 접히는 가로선으로 접혀 4색 빛 줄이 되고, 줄이 모이며 「뿅」 하고 끝난다
  function foldEnd(t, extra) {
    const all = fold.concat(extra || []);
    all.forEach(f => master.to(f.el, { scaleY: .03, transformOrigin: `50% ${540 - f.top}px`, duration: .55, ease: 'power2.inOut' }, t));
    sfx(t, 'whoosh', .6, .8);
    const ln = $(`<div style="position:absolute;left:650px;top:537px;width:1100px;height:6px;border-radius:3px;opacity:0;z-index:40;background:linear-gradient(90deg,${C[0]},${C[1]},${C[2]},${C[3]});box-shadow:0 0 36px ${C[1]}99"></div>`);
    master.fromTo(ln, { opacity: 0, scaleX: .7 }, { opacity: 1, scaleX: 1, duration: .3, ease: 'power2.out', immediateRender: false }, t + .45);
    master.to(all.map(f => f.el), { opacity: 0, duration: .12 }, t + .6);
    master.to(ln, { scaleX: .02, duration: .55, ease: 'power3.in' }, t + 1.15);
    master.to(ln, { opacity: 0, duration: .12 }, t + 1.65);
    sfx(t + 1.6, 'pop', .8, 1.3); sfx(t + 1.62, 'ding', .5, 1.5);
    burst(1200, 540, t + 1.65, 14, '#fff');
  }
  const title = () => reg($(`<div style="position:absolute;left:650px;width:1100px;top:150px;text-align:center;font:800 104px/1.1 Pre;letter-spacing:-.035em;white-space:nowrap;opacity:0;z-index:12">말씀과 함께 자라요</div>`), 150);

  window.buildAll = function () {
    buildRail(); buildCards();
    // 인디케이터는 앞 장면에서 그대로 이어져 처음부터 보인다(사라졌다 나타나지 않는다)
    rows.forEach(r => gsap.set([r.ring, r.nm], { opacity: 1 }));
    // 카드 4장이 가로선에서 위아래로 펼쳐진다(접히는 가로선 이음) — 바로 완료 설명으로 이어진다
    cards.forEach((c, i) => { const t = .25 + i * .22;
      gsap.set(c.all, { scaleY: .03, opacity: 0 });
      master.set(c.all, { opacity: 1 }, t);
      master.to(c.all, { scaleY: 1, duration: .6, ease: 'back.out(1.3)' }, t);
      sfx(t, 'pop', .55, 1 + i * .12); });
    sfx(.2, 'whoosh', .5);
    // 「끝낸 미션에는 완료 표시가 붙어요」 — 카드마다 완료 표시 → 인디케이터 링이 가득 찬다
    [0, 1, 2, 3].forEach(i => { const t = E.s + .1 + i * .8; stampCard(i, t);
      if (V === 1) {            // 1: 완료 표시에서 빛 알갱이가 날아가 링을 채운다
        const c = cards[i], r = rows[i], el = $(`<div style="position:absolute;left:${c.cx - 16}px;top:${c.cy - 16}px;width:32px;height:32px;border-radius:50%;opacity:0;z-index:40;background:radial-gradient(circle,#fff 0%,${C[i]} 50%,transparent 74%);box-shadow:0 0 24px ${C[i]}"></div>`);
        master.fromTo(el, { opacity: 0, x: 0, y: 0, scale: .4 }, { opacity: 1, scale: 1.2, duration: .2, immediateRender: false }, t + .6);
        master.to(el, { x: r.cx - c.cx, y: r.cy - c.cy, scale: .6, duration: .75, ease: 'power2.inOut' }, t + .8);
        master.to(el, { opacity: 0, duration: .1 }, t + 1.55);
        ringFull(i, t + 1.5);
      } else ringFull(i, t + .6);
    });
    const tEnd = E.e + 2.0;     // 마지막 링이 찬 뒤
    const tt = title();
    if (V === 1) {              // 1: 카드와 제목이 접혀 4색 빛 줄이 된다
      master.fromTo(tt, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'power3.out', immediateRender: false }, s3.s + .1);
      foldEnd(s3.e + .25);
    } else if (V === 2) {       // 2(수정): 카드가 모여 4색 큰 「완료」 링 → 잠시 뒤 링이 변신해 「말씀과 함께 자라요」와 4색 밑줄이 되고, 접힌다
      const T2 = reg($(`<div style="position:absolute;left:600px;width:1100px;top:470px;text-align:center;font:800 104px/1.1 Pre;letter-spacing:-.035em;white-space:nowrap;opacity:0;z-index:12">말씀과 함께 자라요</div>`), 470);
      tt.remove(); fold.splice(fold.findIndex(f => f.el === tt), 1);
      const tR = E.e + .3;                                           // 카드가 모이고 링이 그려지는 시작
      cards.forEach((c, i) => master.to([c.bd, ...c.all], { x: 1150 - (LK(i) + CWk / 2), y: 0, scale: .25, opacity: 0, duration: .8, ease: 'power3.in' }, tR + i * .04));
      const L = 2 * Math.PI * 110, ring = $(`<div style="position:absolute;left:1000px;top:390px;width:300px;height:300px;opacity:0;z-index:25"><svg width="300" height="300" viewBox="0 0 300 300">${[0, 1, 2, 3].map(i => `<circle class=q cx="150" cy="150" r="110" fill="none" stroke="${C[i]}" stroke-width="20" stroke-linecap="round" stroke-dasharray="${L / 4 - 26} ${L}" stroke-dashoffset="${L / 4 - 26}" transform="rotate(${-90 + i * 90 + 8} 150 150)"/>`).join('')}</svg><div class=rt style="position:absolute;inset:0;display:grid;place-items:center;font:800 56px Pre;color:#fff">완료</div></div>`);
      master.set(ring, { opacity: 1 }, tR + .6);
      ring.querySelectorAll('.q').forEach((q, i) => master.to(q, { strokeDashoffset: 0, duration: .5, ease: 'power2.out' }, tR + .6 + i * .3));
      master.fromTo(ring, { scale: .6 }, { scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, tR + .6);
      sfx(tR + .6, 'pop', .7, .9); sfx(tR + 1.8, 'ding', .6, 1.4); burst(1150, 540, tR + 1.85, 14, C[1]);
      master.fromTo(ring, { scale: 1 }, { scale: 1.08, duration: .25, yoyo: true, repeat: 1, immediateRender: false }, tR + 1.85);
      // 점수 안내(새 음성 「점수는 첫 화면의 동그라미 숫자로 볼 수 있어요」): 완료 링이 잠시 물러나고 점수 동그라미가 나온다
      const DN = $(`<div style="position:absolute;left:1000px;top:390px;width:300px;height:300px;opacity:0;z-index:26"><svg width="300" height="300" viewBox="0 0 300 300" style="transform:rotate(-90deg)"><circle cx="150" cy="150" r="110" fill="none" stroke="#2A3340" stroke-width="22"/><circle id=dnarc cx="150" cy="150" r="110" fill="none" stroke="#10B981" stroke-width="22" stroke-linecap="round" stroke-dasharray="${2 * Math.PI * 110}" stroke-dashoffset="${2 * Math.PI * 110 * .62}"/></svg><div style="position:absolute;inset:0;display:grid;place-items:center;font:900 124px/1 Pre;color:#fff;padding-bottom:6px">7</div><div style="position:absolute;left:0;width:300px;top:214px;text-align:center;font:800 38px/1 Pre;color:#10B981">점</div></div>`);
      const DT = $(`<div style="position:absolute;left:0;width:2300px;top:300px;text-align:center;opacity:0;z-index:26"><span style="display:inline-flex;align-items:center;gap:14px;height:76px;padding:0 34px;border-radius:38px;font:800 40px Pre;background:rgba(255,255,255,.08);border:1.5px solid rgba(255,255,255,.14)"><i style="width:16px;height:16px;border-radius:50%;background:#10B981"></i>첫 화면</span></div>`);
      master.to(ring, { opacity: 0, scale: .7, duration: .35 }, a4.s - .15);
      master.fromTo(DN, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(1.8)', immediateRender: false }, a4.s + .1);
      master.fromTo(DT, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .5, ease: 'power2.out', immediateRender: false }, a4.s + .2);
      sfx(a4.s + .15, 'pop', .6, 1.1);
      master.to([DN, DT], { opacity: 0, duration: .35 }, a4.e + .1);
      master.to(ring, { opacity: 1, scale: 1, duration: .4 }, a4.e + .25);
      // 잠시 뒤 — 링이 풀려 4색 밑줄이 되고, 「완료」는 「말씀과 함께 자라요」로 변신한다
      const tM = Math.max(tR + 2.7, s3.s + 1.5);
      master.to(ring, { scale: 1.5, opacity: 0, duration: .55, ease: 'power2.in' }, tM);
      const UL = 760, seg = (UL - 30) / 4, ux = 1150 - UL / 2, uy = 600, bars = [];
      [0, 1, 2, 3].forEach(i => { const ang = (-90 + i * 90 + 45) * Math.PI / 180, bx = 1150 + 110 * Math.cos(ang), by = 540 + 110 * Math.sin(ang);
        const bar = reg($(`<div style="position:absolute;left:${ux + i * (seg + 10)}px;top:${uy}px;width:${seg}px;height:10px;border-radius:5px;background:${C[i]};box-shadow:0 0 18px ${C[i]}88;opacity:0;z-index:13"></div>`), uy); bars.push(bar);
        master.set(bar, { opacity: 1 }, tM);
        master.fromTo(bar, { x: bx - (ux + i * (seg + 10) + seg / 2), y: by - uy - 5, rotation: ang * 180 / Math.PI + 90, scaleX: .25 }, { x: 0, y: 0, rotation: 0, scaleX: 1, duration: .9, ease: 'power3.inOut', immediateRender: false }, tM); });
      master.fromTo(T2, { scale: .3, opacity: 0, y: 13, filter: 'blur(12px)' }, { scale: 1, opacity: 1, y: 0, filter: 'blur(0px)', duration: .9, ease: 'power3.out', immediateRender: false }, tM + .15);
      sfx(tM + .1, 'whoosh', .5, 1.1); sfx(tM + .95, 'pop', .6, 1.2);
      foldEnd(Math.max(s3.e + .25, tM + 2.4));
    } else {                    // 3: 새싹이 자라며 잎이 4장 나고, 새싹과 제목이 접힌다
      cards.forEach(c => master.to([c.bd, ...c.all], { opacity: 0, y: 40, duration: .5 }, s3.s - .2));
      const cx = 1150, base = 900, top = 430, NS = 'http://www.w3.org/2000/svg';
      const g = reg($(`<svg viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;width:1920px;height:1080px;z-index:11;overflow:visible"></svg>`), 0);
      const mk = (d, st, w, f) => { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); if (st) { e.setAttribute('stroke', st); e.setAttribute('stroke-width', w); e.setAttribute('stroke-linecap', 'round'); } e.setAttribute('fill', f || 'none'); g.appendChild(e); return e; };
      mk(`M${cx - 160} ${base + 6} L${cx + 160} ${base + 6}`, 'rgba(255,255,255,.25)', 6);
      const stem = mk(`M${cx} ${base} C ${cx - 20} ${base - 150} ${cx + 20} ${base - 300} ${cx} ${top}`, '#cfe9dc', 12); stem.setAttribute('pathLength', 1); stem.style.strokeDasharray = 1; stem.style.strokeDashoffset = 1;
      gsap.set(g, { opacity: 0 }); master.set(g, { opacity: 1 }, s3.s + .15);
      master.to(stem, { strokeDashoffset: 0, duration: 1.0, ease: 'power2.out' }, s3.s + .2);
      [[-1, 770], [1, 700], [-1, 630], [1, 560]].forEach(([sd, y], i) => { const x0 = cx + sd * -3, l = mk(`M${x0} ${y} C ${x0 + sd * 80} ${y - 70} ${x0 + sd * 170} ${y - 50} ${x0 + sd * 200} ${y - 10} C ${x0 + sd * 130} ${y + 20} ${x0 + sd * 60} ${y + 20} ${x0} ${y} Z`, null, 0, C[i]);
        l.style.transformOrigin = `${x0}px ${y}px`; gsap.set(l, { scale: 0, opacity: 0 });
        master.to(l, { scale: 1, opacity: 1, duration: .6, ease: 'back.out(2)' }, s3.s + .7 + i * .55); sfx(s3.s + .8 + i * .55, 'pop', .6, 1 + i * .15); });
      master.fromTo(tt, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'power3.out', immediateRender: false }, s3.s + 1.2);
      foldEnd(s3.e + .25);
    }
  };
})();
