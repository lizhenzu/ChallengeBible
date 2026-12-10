// 영상 3(가족팀 · 친구팀) — 25장면. scenes3.html 이 부른다. 이모지 · 기호 글자 없이 SVG 그림만 쓴다.
(function () {
  const MC = ['#10B981', '#3B82F6', '#EC4899', '#F59E0B', '#8B5CF6'];            // 5걸음 색
  const CN = ['팀 만들기', '초대하기', '초대 받기', '가족팀 화면', '친구팀'];     // 표지 레일 이름
  const HN = ['만들기', '초대', '받기', '가족팀', '친구팀'];                      // 왼쪽 진행 표시(짧게)
  const PX = 1250, PY = 80;
  document.head.insertAdjacentHTML('beforeend', '<style>.hud{gap:6px}.hud .s{padding:14px 16px;gap:8px}</style>');
  const CHK = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10.5"/><path d="M7 12.5l3.5 3.5 6.5-7.5"/></svg>';
  const CHKB = c => `<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M7.5 12.5l3 3 6-7"/></svg>`;
  // 왼쪽 진행 표시(5칸). 한 번 나온 뒤 사라지지 않는다.
  function hud3(cur, done) {
    return $H(`<div class="hud glass">${HN.map((nm, i) => `<span class="s ${i === cur ? 'on' : ''} ${i < done ? 'done' : ''}" style="--c:${MC[i]}"><i></i>${nm}<u>${CHK}</u></span>`).join('')}</div>`);
  }
  // 폰 속 그림 요소의 위치 [x,y,w,h] (phone 의 .view 기준). tg: {t:'글자',e:1(정확히),i:순번,up:위로 n단계} 또는 {c:'css',i:순번}
  const NORM = s => s.replace(/\s+/g, ' ').trim();
  function rectOf(root, tg, sy) {
    let el;
    if (tg.c) el = root.querySelectorAll(tg.c)[tg.i || 0];
    else {
      const all = [...root.querySelectorAll('*')].filter(e => { const x = NORM(e.textContent); return tg.e ? x === tg.t : x.includes(tg.t); });
      const deep = all.filter(e => ![...e.children].some(c => { const x = NORM(c.textContent); return tg.e ? x === tg.t : x.includes(tg.t); }));
      el = deep[tg.i || 0];
    }
    if (!el) throw new Error('대상 없음 ' + JSON.stringify(tg));
    for (let k = 0; k < (tg.up || 0); k++) el = el.parentElement;
    let x = 0, y = 0, e = el;
    while (e && !e.classList.contains('view')) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    const r = [x, y - (sy || 0), el.offsetWidth, el.offsetHeight], a = tg.a || [0, 0, 0, 0];
    return [r[0] + a[0], r[1] + a[1], r[2] + a[2], r[3] + a[3]];
  }
  const UN = (a, b) => { const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), x2 = Math.max(a[0] + a[2], b[0] + b[2]), y2 = Math.max(a[1] + a[3], b[1] + b[3]); return [x, y, x2 - x, y2 - y]; };

  // 폰 장면 틀. steps: [{l:음성줄, f:줄 안 비율, o:초, h:큰글, g:작은글, fx:대상|[대상,대상], tp:대상(탭), sw:화면이름, sy:스크롤, off:1}]
  function phoneScene(n, ch, eb, head0, init, steps, o = {}) {
    unfold();
    blobs([[MC[ch], 1500, 300, 330], [MC[ch], 1500, 900, 260], [MC[ch], 300, 900, 240]]);
    const h = hud3(ch, ch);
    const ph = phone(PX, PY, A3.html(init), 0); gsap.set(ph.el, { rotateY: -8 });
    master.fromTo(ph.el, { y: 70, opacity: 0 }, { y: 0, opacity: 1, duration: .55, ease: 'power3.out' }, .2);
    const ex = $(`<div style="position:absolute;left:${PX + 14}px;top:24px;width:410px;display:flex;justify-content:center;opacity:0"><span class=glass style="padding:8px 22px;border-radius:30px;font:700 24px Pre;color:#CBD5E1">예시 화면</span></div>`);
    master.to(ex, { opacity: 1, duration: .5 }, 1.0);
    const left = $(`<div style="position:absolute;left:150px;top:150px;width:1000px;--c:${MC[ch]}">
      <span class=eyebrow style="--c:#475569"><b style="font:800 36px Pre;color:${MC[ch]};width:auto;min-width:60px;padding:0 18px;height:64px;display:grid;place-items:center">${eb}</b></span>
      <div id=ht class=h1 style="margin-top:30px;font-size:104px;line-height:1.14">${head0}</div>
      <div id=ht2 class=sub style="margin-top:24px;min-height:70px"></div></div>`);
    master.from(left, { x: -60, opacity: 0, duration: .6, ease: 'power3.out' }, .3);
    const view = ph.el.querySelector('.view');
    let root = view.querySelector('.a3'), sy = 0, curName = init, zc = null;
    // 확대 카드: 같은 화면을 한 벌 더 그려, 괄호 친 곳이 카드에 크게 보이게 맞춘다
    const ZX = 150, ZY = 610, ZW = 1000, ZH = 410, ZP = 26;
    const zoom = (t, name, r, ssy) => {
      let z = Math.min((ZW - 2 * ZP) / r[2], (ZH - 2 * ZP) / r[3]); z = Math.max(1, Math.min(2.0, z));
      const cw = r[2] * z, ch = r[3] * z, ox = 410 * z <= ZW - 2 * ZP ? (ZW - 410 * z) / 2 : (ZW - cw) / 2 - r[0] * z, oy = ch > ZH - 2 * ZP ? ZP - r[1] * z : (ZH - ch) / 2 - r[1] * z;
      const el = $(`<div style="position:absolute;left:${ZX}px;top:${ZY}px;width:${ZW}px;height:${ZH}px;border-radius:34px;overflow:hidden;background:#F1F7F5;border:4px solid #ff4fa3;box-shadow:0 30px 70px rgba(0,0,0,.6);opacity:0;z-index:10">
        <div style="position:absolute;inset:0;-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 44px,#000 calc(100% - 44px),transparent 100%)"><div style="position:absolute;inset:0;-webkit-mask-image:linear-gradient(to right,transparent 0,#000 44px,#000 calc(100% - 44px),transparent 100%)">
        <div class=zs style="position:absolute;left:0;top:0;width:410px;height:864px;transform-origin:0 0;transform:translate(${ox}px,${oy}px) scale(${z})">${A3.html(name)}</div>
        <div style="position:absolute;left:${ox + r[0] * z - 10}px;top:${oy + r[1] * z - 10}px;width:${cw + 20}px;height:${ch + 20}px;border-radius:18px;box-shadow:0 0 0 2000px rgba(15,23,42,.38)"></div></div></div></div>`);
      if (ssy) { const sc = el.querySelector('.sc'); sc.style.top = -ssy + 'px'; }
      if (zc) master.to(zc, { opacity: 0, duration: .12 }, t);
      master.fromTo(el, { opacity: 0, y: 20, scale: .97 }, { opacity: 1, y: 0, scale: 1, duration: .3, ease: 'power3.out', immediateRender: false }, t + (zc ? .13 : 0));
      zc = el;
    };
    const tagH = s => `<span class=tag style="--c:${MC[ch]};font-size:40px;padding:18px 28px"><i style="width:18px;height:18px"></i>${s}</span>`;
    const setT = (t, id, html) => master.call(() => { document.getElementById(id).innerHTML = html; }, null, t);
    const tOf = st => LN(n, st.l || 1).s + (st.f ? st.f * LN(n, st.l || 1).d : 0) + (st.o === undefined ? .2 : st.o);
    steps.forEach((st, si) => {
      const L = LN(n, st.l || 1), t = L.s + (st.f ? st.f * L.d : 0) + (st.o === undefined ? .2 : st.o);
      if (st.sw) { const w = ph.swapHTML(t, A3.html(st.sw)); root = w.firstChild; sy = 0; curName = st.sw; }
      if (st.sy !== undefined) { const sc = root.querySelector('.sc'); master.to(sc, { top: -st.sy, duration: .8, ease: 'power2.inOut' }, t); sy = st.sy; }
      if (st.h) setT(t, 'ht', st.h);
      if (st.g) setT(t, 'ht2', tagH(st.g));
      const rc = tg => Array.isArray(tg) ? tg.map(x => rectOf(root, x, sy)).reduce(UN) : rectOf(root, tg, sy);
      const dly = st.sw ? .35 : 0;
      if (st.fx) { const rr = rc(st.fx); ph.spot(t + dly + (st.sy !== undefined ? .8 : 0), rr, .45); zoom(zc ? t + dly + (st.sy !== undefined ? .8 : 0) + .1 : Math.min(.7, t + dly), curName, rr, sy);
        const nx = steps[si + 1] ? tOf(steps[si + 1]) : TOT[n] - .6, gap = nx - t; if (gap > 3.2) ph.pulse(t + dly + 1.7, Math.min(3, Math.floor((gap - 1.7) / .9))); }
      if (st.tp) { const r = rc(st.tp), p = ph.pt(r); tap(p[0], p[1], t + dly + (st.to || .9)); }
      if (st.ding) sfx(t + dly + .6, 'ding', .5);
      if (st.off) { ph.off(t); if (zc) master.to(zc, { opacity: 0, duration: .3 }, t); }
    });
    fold(TOT[n] - .58);
  }

  // 표지: 다섯 걸음 레일이 접히며 이름이 열린다(영상 2 표지새안A와 같은 방식)
  function cover(n, i, title, sub) {
    return () => {
      unfold();
      const prev = i >= 1 ? i - 1 : 0, hh = hud3(prev, i);
      if (prev !== i) master.call(() => { hh.children[prev].classList.remove('on'); hh.children[i].classList.add('on'); }, null, .3);
      const c = MC[i], SX = 210, ST = 300, BW = 260;
      const lab = $(`<div style="position:absolute;left:${SX}px;top:240px;font:700 56px Pre;color:#CBD5E1;opacity:0">5걸음 중 ${i + 1}번째</div>`);
      master.to(lab, { opacity: 1, duration: .35 }, .1);
      const segs = CN.map((nm, k) => { const col = MC[k];
        const sg = $(`<div style="position:absolute;left:${SX + k * ST}px;top:330px;width:${BW}px;height:24px;border-radius:24px;background:${k <= i ? col : '#27303d'};transform-origin:0 50%"></div>`);
        master.fromTo(sg, { scaleX: 0 }, { scaleX: 1, duration: .4, ease: 'power3.out' }, .15 + k * .1); return sg; });
      const lbs = CN.map((nm, k) => { const l = $(`<div style="position:absolute;left:${SX + k * ST}px;top:370px;width:${BW}px;text-align:center;font:700 38px Pre;color:${k === i ? '#fff' : '#64748B'};opacity:0">${nm}</div>`);
        master.to(l, { opacity: 1, duration: .3 }, .45 + k * .08); return l; });
      sfx(.2, 'pop', .7, .9);
      master.to(segs[i], { boxShadow: `0 0 36px ${c}`, duration: .3 }, .75); sfx(.8, 'ding', .6, 1);
      master.to([...segs.filter((_, k) => k !== i), ...lbs], { opacity: 0, y: 16, duration: .3, stagger: .03 }, 1.0);
      master.to(segs[i], { left: 300, width: 1320, top: 820, height: 20, duration: .65, ease: 'power3.inOut' }, 1.2);
      const fs = title.length >= 6 ? 230 : title.length >= 4 ? 300 : 400;
      const mask = $(`<div style="position:absolute;left:0;top:380px;width:1920px;height:440px;overflow:hidden"><div style="position:absolute;left:0;width:1920px;top:0;text-align:center;font:900 ${fs}px/1.1 Pre;letter-spacing:-.03em;background:linear-gradient(180deg,#fff 45%,color-mix(in srgb,${c} 55%,#fff));-webkit-background-clip:text;color:transparent;opacity:0">${title}</div></div>`);
      master.fromTo(mask.firstChild, { y: 460, opacity: 1 }, { y: fs === 230 ? 80 : 0, duration: .7, ease: 'expo.out' }, 1.4); sfx(1.45, 'pop', .8, .8);
      const ss = $(`<div class=sub style="position:absolute;left:0;width:1920px;top:880px;text-align:center;opacity:0;font-size:62px">${sub}</div>`);
      master.fromTo(ss, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: .5 }, 2.0);
      fold(TOT[n] - .58);
    };
  }

  const M = {};
  // ── 1 제목 ──
  M[1] = () => {
    blobs([[MC[0], 360, 800, 230], [MC[1], 760, 850, 230], [MC[2], 1180, 850, 230], [MC[3], 1580, 800, 230]]);
    const h = 150, bw = h * .2;
    const logo = $(`<div style="position:absolute;left:0;width:1920px;top:260px;display:flex;justify-content:center;align-items:flex-end;gap:${h * .06}px;font:900 ${h}px/1 Pre;letter-spacing:-.04em;white-space:nowrap">
      <span id=l1>도전</span><span style="display:inline-flex;gap:${h * .07}px;margin:0 ${h * .04}px ${h * .04}px">${[C.w, C.q, C.p].map(c => `<span class=bar style="display:flex;flex-direction:column;align-items:center;gap:${h * .08}px"><i style="width:${bw}px;height:${h * .6}px;border-radius:${bw}px;background:${c};display:block"></i><i style="width:${bw}px;height:${bw}px;border-radius:50%;background:${c};display:block"></i></span>`).join('')}</span>
      <span id=l2>성경미션</span></div>`);
    master.from('#l1', { y: 70, opacity: 0, duration: .5, ease: 'back.out(1.6)' }, T0);
    master.from('.bar', { y: -520, opacity: 0, duration: .8, ease: 'bounce.out', stagger: .14 }, T0 + .12);
    master.from('#l2', { y: 70, opacity: 0, duration: .5, ease: 'back.out(1.6)' }, T0 + .4);
    [0, 2].forEach(i => sfx(T0 + .12 + i * .14 + .38, 'pop', .8, 1 + i * .25)); sfx(T0 - .1, 'whoosh', .6);
    // 이번에는 가족팀과 친구팀
    const L1 = LN(1, 1), L2 = LN(1, 2);
    const mk = (txt, c, x) => $(`<div style="position:absolute;left:${x}px;top:560px;width:420px;height:150px;border-radius:30px;background:rgba(255,255,255,.07);border:3px solid ${c};box-shadow:0 0 30px ${c}44;display:grid;place-items:center;font:900 90px Pre;color:#fff;opacity:0">${txt}</div>`);
    const a = mk('가족팀', MC[2], 440), b = mk('친구팀', MC[1], 1060);
    master.fromTo(a, { y: 50, opacity: 0, scale: .85 }, { y: 0, opacity: 1, scale: 1, duration: .55, ease: 'back.out(1.8)' }, L1.s + 1.6); sfx(L1.s + 1.7, 'pop', .8);
    master.fromTo(b, { y: 50, opacity: 0, scale: .85 }, { y: 0, opacity: 1, scale: 1, duration: .55, ease: 'back.out(1.8)' }, L1.s + 2.3); sfx(L1.s + 2.4, 'pop', .8, 1.2);
    const sub = $(`<div class=dim style="position:absolute;left:0;width:1920px;top:810px;text-align:center;font:700 68px Pre;color:#CBD5E1;opacity:0">팀을 만드는 방법</div>`);
    master.fromTo(sub, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .5 }, L2.s + .2);
    fold(TOT[1] - .58);
  };
  // ── 2 목차 ──
  M[2] = () => {
    unfold();
    blobs([[MC[0], 300, 600, 220], [MC[1], 780, 640, 220], [MC[2], 1180, 620, 220], [MC[3], 1640, 600, 220]]);
    const title = $(`<div style="position:absolute;left:0;width:1920px;top:170px;text-align:center;opacity:0"><div class=h1 style="font-size:84px">오늘의 순서</div></div>`);
    master.fromTo(title, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'power3.out' }, .9);
    const L1 = LN(2, 1), L2 = LN(2, 2);
    const cue = [.9, 2.3, 4.0, 5.6, 7.0].map(x => L1.s + x);   // 「팀 만들기, 팀원 초대하기, 초대 받고 들어가기, 가족팀 화면, 그리고 친구팀」
    CN.forEach((nm, i) => {
      const x = 80 + i * 350;
      const e = $(`<div style="position:absolute;left:${x}px;top:400px;width:330px;text-align:center;opacity:0">
        <div style="width:150px;height:150px;margin:0 auto;border-radius:50%;border:8px solid ${MC[i]};box-shadow:0 0 30px ${MC[i]}55;display:grid;place-items:center;font:800 80px Pre;color:#fff">${i + 1}</div>
        <div style="margin-top:30px;font:800 58px/1.2 Pre;color:#fff">${nm}</div></div>`);
      master.fromTo(e, { y: 60, opacity: 0, scale: .8 }, { y: 0, opacity: 1, scale: 1, duration: .5, ease: 'back.out(1.8)' }, cue[i]); sfx(cue[i] + .1, 'pop', .7, 1 + i * .1);
      master.to(e, { y: -14, duration: .5, yoyo: true, repeat: 1, ease: 'sine.inOut' }, L2.s + .3 + i * .45);
    });
    const sub = $(`<div class=sub style="position:absolute;left:0;width:1920px;top:800px;text-align:center;opacity:0;font-size:68px">하나씩 같이 해 봐요</div>`);
    master.fromTo(sub, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: .5 }, L2.s + .1);
    fold(TOT[2] - .58);
  };
  // ── 3 팀이란 ──
  M[3] = () => {
    unfold();
    blobs([[MC[0], 1500, 300, 330], [MC[2], 400, 900, 260]]);
    const h = hud3(-1, 0); master.from(h, { y: -140, opacity: 0, duration: .55, ease: 'back.out(1.4)' }, 1.0); sfx(1.05, 'ding', .6);
    const L = k => LN(3, k);
    const av = (txt, c, x, y, s = 1) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${110 * s}px;height:${110 * s}px;border-radius:50%;background:${c};display:grid;place-items:center;font:800 ${46 * s}px Pre;color:#fff;box-shadow:0 10px 24px rgba(0,0,0,.45)">${txt}</div>`;
    const stage = (t0, t1, html) => { const e = $(`<div style="position:absolute;inset:0;opacity:0">${html}</div>`); master.to(e, { opacity: 1, duration: .45 }, t0); if (t1) master.to(e, { opacity: 0, duration: .35 }, t1); return e; };
    const cap = (txt, big = 0) => `<div style="position:absolute;left:0;width:1920px;top:${big ? 800 : 780}px;text-align:center;font:800 ${big ? 66 : 62}px Pre;color:#fff">${txt}</div>`;
    // 1 같은 부서 사람들이 함께
    const s1 = stage(L(1).s - .1, L(2).s - .1, `
      <div style="position:absolute;left:660px;top:230px;width:600px;height:480px;border-radius:50%;border:5px dashed #3A4557"></div>
      <div style="position:absolute;left:0;width:1920px;top:410px;text-align:center;font:900 150px Pre;color:#fff">팀</div>
      ${av('김', '#10B981', 660, 250)}${av('이', '#3B82F6', 1150, 250)}${av('박', '#EC4899', 640, 560)}${av('최', '#F59E0B', 1170, 560)}
      ${cap('같은 부서 사람들이 함께 미션을 해요')}`);
    // 2 가족팀 / 친구팀
    const pills = (a, c) => a.map(x => `<span style="display:inline-block;margin:6px;padding:12px 26px;border-radius:30px;background:${c[x] || '#10B981'};font:800 40px Pre;color:#fff">${x}</span>`).join('');
    const RC = { 학생: '#10B981', 엄마: '#EC4899', 아빠: '#3B82F6', 할머니: '#F59E0B' };
    const s2 = stage(L(2).s - .1, L(3).s - .1, `
      <div style="position:absolute;left:230px;top:250px;width:640px;height:420px;border-radius:40px;background:rgba(255,255,255,.07);border:3px solid ${MC[2]};text-align:center;padding-top:50px"><div style="font:900 100px Pre;color:#fff">가족팀</div><div style="margin-top:34px">${pills(['엄마', '아빠', '학생', '할머니'], RC)}</div></div>
      <div style="position:absolute;left:1050px;top:250px;width:640px;height:420px;border-radius:40px;background:rgba(255,255,255,.07);border:3px solid ${MC[1]};text-align:center;padding-top:50px"><div style="font:900 100px Pre;color:#fff">친구팀</div><div style="margin-top:34px">${pills(['학생', '학생'], RC)}</div><div style="margin-top:20px;font:700 42px Pre;color:#CBD5E1">학생 두 명</div></div>
      ${cap('함께하는 사람에 따라 두 가지예요')}`);
    // 3 한 사람은 한 곳에만
    const s3 = stage(L(3).s - .1, L(4).s - .1, `
      ${av('나', '#10B981', 905, 250, 1.1)}
      <div style="position:absolute;left:300px;top:470px;width:520px;height:190px;border-radius:36px;background:rgba(255,255,255,.07);border:3px solid ${MC[2]};display:grid;place-items:center;font:900 80px Pre;color:#fff">가족팀</div>
      <div style="position:absolute;left:1100px;top:470px;width:520px;height:190px;border-radius:36px;background:rgba(255,255,255,.07);border:3px solid ${MC[1]};display:grid;place-items:center;font:900 80px Pre;color:#fff">친구팀</div>
      <svg style="position:absolute;left:0;top:0" width="1920" height="1080" fill="none" stroke-width="8" stroke-linecap="round"><path d="M900 380 L640 460" stroke="#10B981"/><path d="M1020 380 L1280 460" stroke="#64748B" stroke-dasharray="14 16"/><path d="M1110 370 L1200 460 M1200 370 L1110 460" stroke="#EF4444"/></svg>
      ${cap('한 사람은 한 곳에만 들어갈 수 있어요')}`);
    // 4 들어가는 길 두 가지
    const way = (x, n, t1, t2, c) => `<div style="position:absolute;left:${x}px;top:240px;width:640px;height:430px;border-radius:40px;background:rgba(255,255,255,.07);border:3px solid ${c};text-align:center;padding-top:40px"><div style="display:inline-grid;place-items:center;width:90px;height:90px;border-radius:50%;border:6px solid ${c};font:800 50px Pre;color:#fff">${n}</div><div style="margin-top:30px;font:900 78px/1.2 Pre;color:#fff">${t1}</div><div style="margin-top:20px;font:700 44px/1.35 Pre;color:#CBD5E1">${t2}</div></div>`;
    const s4 = stage(L(4).s - .1, 0, `${way(230, 1, '새 팀 만들기', '내가 직접<br>새 팀을 만들어요', MC[0])}${way(1050, 2, '초대 · 신청', '초대를 받거나<br>신청해서 들어가요', MC[2])}${cap('들어가는 길은 두 가지예요')}`);
    [[s1, L(1).s], [s2, L(2).s], [s3, L(3).s], [s4, L(4).s]].forEach(([e, t]) => { master.from(e, { y: 30, duration: .5, ease: 'power3.out' }, t - .1); sfx(t, 'pop', .6); });
    master.fromTo(s4.children[0], { x: -80 }, { x: 0, duration: .5, ease: 'back.out(1.6)' }, L(4).s + 1.6);
    master.fromTo(s4.children[1], { x: 80 }, { x: 0, duration: .5, ease: 'back.out(1.6)' }, L(4).s + 3.6);
    fold(TOT[3] - .58);
  };
  M[4] = cover(4, 0, '팀 만들기', '내 팀을 새로 만들어요');
  // ── 5 팀 찾기 ──
  M[5] = () => phoneScene(5, 0, '1-1  팀 찾기', '팀 찾기부터<br>시작해요', 'find', [
    { l: 1, o: .5, h: '아래 팀보기를<br>눌러요', g: '아래 탭', fx: { t: '팀보기', e: 1 }, tp: { t: '팀보기', e: 1 }, to: 1.1 },
    { l: 2, o: .3, h: '가족팀 · 친구팀<br>하나를 골라요', g: '둘 중 하나', fx: { c: '.seg' } },
    { l: 2, f: .55, fx: { c: '.seg>div', i: 0 } },
    { l: 2, f: .85, fx: { c: '.seg>div', i: 1 } },
    { l: 3, o: .6, h: '찾는 팀이 없으면<br>새 팀 만들기', g: '새 가족팀 만들기', fx: { t: '새 가족팀 만들기' }, tp: { t: '새 가족팀 만들기' }, to: 2.2 }]);
  // ── 6 가족팀 만들기 ──
  M[6] = () => phoneScene(6, 0, '1-2  가족팀 만들기', '재미있는 이름을<br>지어요', 'newFamily', [
    { l: 1, o: .4, g: '이름 쓰기', fx: { c: '#nm' } },
    { l: 1, f: .62, g: '비우면 내 이름으로', fx: { t: '이름을 비우면' } },
    { l: 2, o: .1, h: '내 역할을<br>골라요', g: '나는 누구인가요?', fx: [{ t: '나는 누구인가요?' }, { c: '.rl' }] },
    { l: 3, o: .7, h: '처음 만든 사람이<br>방장이에요', g: '만들고 학생으로 시작하기', fx: { t: '만들고 학생으로 시작하기' }, tp: { t: '만들고 학생으로 시작하기' }, to: 1.6 },
    { l: 3, f: .8, sw: 'family0n', fx: { t: '웃음폭탄네' }, ding: 1 }]);
  // ── 7 친구팀 만들기 ──
  M[7] = () => phoneScene(7, 0, '1-3  친구팀 만들기', '친구와 함께라면<br>친구팀', 'find', [
    { l: 1, o: .2, g: '친구팀 누르기', fx: { c: '.seg>div', i: 1 }, tp: { c: '.seg>div', i: 1 }, to: .9 },
    { l: 1, f: .8, sw: 'findFriend', fx: { c: '.seg>div', i: 1 } },
    { l: 2, o: .5, h: '찾는 팀이 없으면<br>새 친구팀 만들기', g: '새 친구팀 만들기', fx: { t: '새 친구팀 만들기' }, tp: { t: '새 친구팀 만들기' }, to: 1.5 },
    { l: 3, o: .1, sw: 'newFriend', h: '친구팀은<br>학생 두 명까지', g: '두 명까지', fx: { c: '.chips' } },
    { l: 3, f: .35, g: '이름 쓰기', fx: { c: '#nm' } },
    { l: 3, f: .7, g: '만들고 시작하기', fx: { t: '만들고 시작하기' }, tp: { t: '만들고 시작하기' }, to: 1.2 }]);
  M[8] = cover(8, 1, '팀원 초대하기', '함께할 사람을 불러요');
  // ── 9 사람 찾기 ──
  M[9] = () => phoneScene(9, 1, '2-1  사람 찾기', '팀원 초대하기를<br>눌러요', 'family0', [
    { l: 1, o: .5, g: '팀원 초대하기', fx: { t: '팀원 초대하기', up: 2 }, tp: { t: '팀원 초대하기', up: 2 }, to: 1.9 },
    { l: 2, o: .1, sw: 'invFind', h: '이름을 쓰고<br>찾기를 눌러요', g: '이름으로 찾기', fx: { c: '.row' } },
    { l: 2, f: .6, g: '찾기', fx: { t: '찾기', e: 1 }, tp: { t: '찾기', e: 1 }, to: .6 },
    { l: 3, o: .4, h: '찾은 사람을<br>눌러 골라요', g: '찾은 사람 고르기', fx: { c: '.card', i: 0 } }]);
  // ── 10 초대 보내기 ──
  M[10] = () => phoneScene(10, 1, '2-2  초대 보내기', '이 가족의<br>누구인지 골라요', 'invFind', [
    { l: 1, o: .4, g: '역할 고르기', fx: [{ t: '님은 이 가족의 누구인가요?' }, { c: '.rl' }] },
    { l: 2, o: .3, h: '역할이 적힌<br>버튼을 눌러요', g: '엄마로 보내기', fx: { t: '엄마로 보내기' }, tp: { t: '엄마로 보내기' }, to: 2.0 },
    { l: 3, o: .3, h: '상대가 수락해야<br>같은 팀이 돼요', g: '수락을 기다려요', fx: { t: '상대가 수락해야' }, ding: 1 }]);
  M[11] = cover(11, 2, '초대 받기', '초대를 받고 들어가요');
  // ── 12 초대 도착 ──
  M[12] = () => phoneScene(12, 2, '3-1  초대 도착', '홈 맨 위에<br>초대가 와요', 'homeBand', [
    { l: 1, o: .3, g: '가족팀 초대가 왔어요!', fx: { c: '#bd' } },
    { l: 2, o: .3, h: '초대 확인하기를<br>눌러요', g: '초대 확인하기', fx: { t: '초대 확인하기' }, tp: { t: '초대 확인하기' }, to: .9 },
    { l: 3, o: .3, h: '어려우면<br>다음에 해도 돼요', g: '다음에 할래요', fx: { t: '다음에 할래요' } }]);
  // ── 13 수락 ──
  M[13] = () => phoneScene(13, 2, '3-2  수락', '초대한 사람과<br>팀 이름 확인', 'received', [
    { l: 1, o: .3, g: '팀 이름 · 초대한 사람', fx: [{ c: '#tn' }, { c: '.card .li', i: 0 }] },
    { l: 2, o: .3, h: '내 역할이 다르면<br>바꿔요', g: '나는 누구인가요?', fx: [{ t: '나는 누구인가요?' }, { c: '.rl' }] },
    { l: 3, o: .3, h: '마음이 정해지면<br>수락해요', g: '엄마로 수락', fx: { t: '엄마로 수락' }, tp: { t: '엄마로 수락' }, to: 1.4 }]);
  // ── 14 합류 완료 ──
  M[14] = () => phoneScene(14, 2, '3-3  합류 완료', '이제 한 팀이에요', 'joined', [
    { l: 1, o: .3, g: '팀에 합류했어요', fx: { c: '#jn' }, ding: 1 },
    { l: 2, o: .3, h: '홈으로 가서<br>미션을 시작해요', g: '오른쪽 위 홈으로', fx: { t: '홈으로', e: 1 }, tp: { t: '홈으로', e: 1 }, to: 1.0 }]);
  // ── 15 합류 신청 ──
  M[15] = () => phoneScene(15, 2, '3-4  합류 신청', '초대가 없어도<br>들어갈 수 있어요', 'find', [
    { l: 1, o: .4, g: '팀을 찾아서', fx: { c: '.row' } },
    { l: 2, o: .1, sw: 'findResult', h: '찾기를 누른 뒤<br>합류 신청', g: '팀 이름 쓰고 찾기', fx: { c: '.row' } },
    { l: 2, f: .55, g: '합류 신청', fx: { t: '합류 신청' }, tp: { t: '합류 신청' }, to: .8 },
    { l: 3, o: .1, sw: 'reqJoin', h: '내 역할을 골라<br>신청해요', g: '내 역할 고르기', fx: { c: '.rl' } },
    { l: 3, f: .55, g: '학생으로 합류 신청', fx: { t: '학생으로 합류 신청' }, tp: { t: '학생으로 합류 신청' }, to: .9 }]);
  // ── 16 신청 수락 ──
  M[16] = () => phoneScene(16, 2, '3-5  신청 수락', '팀원이<br>신청을 받아요', 'reqIn', [
    { l: 1, o: .4, g: '합류 신청이 와 있어요', fx: { c: '#rb' } },
    { l: 2, o: .3, h: '수락을 누르면<br>바로 팀원이 돼요', g: '수락', fx: { t: '수락', e: 1 }, tp: { t: '수락', e: 1 }, to: .8 },
    { l: 2, f: .75, sw: 'reqDone', g: '박민지가 팀원이 됐어요', fx: { t: '박민지', up: 2, a: [0, -10, 0, 14] }, ding: 1 }]);
  M[17] = cover(17, 3, '가족팀 화면', '우리 팀을 살펴봐요');
  // ── 18 팀 화면 ──
  M[18] = () => phoneScene(18, 3, '4-1  팀 화면', '우리 팀을<br>한눈에', 'family', [
    { l: 1, o: .4, g: '팀 이름 · 점수', fx: { c: '.card', i: 0 } },
    { l: 2, o: .3, h: '멤버별 기록', g: '팀원 이름과 점수', fx: { c: '.card', i: 1 } },
    { l: 3, o: .3, h: '팀원을<br>응원해요', g: '응원하기', fx: { t: '응원하기' }, tp: { t: '응원하기' }, to: 1.4 }]);
  // ── 19 다른 팀 ──
  M[19] = () => phoneScene(19, 3, '4-2  다른 팀', '다른 팀도<br>구경해요', 'family', [
    { l: 1, o: .2, sy: 170, g: '맨 아래', fx: { t: '다른 팀 보기' }, tp: { t: '다른 팀 보기' }, to: 1.9 },
    { l: 2, o: .1, sw: 'others', h: '순서를<br>바꿔 봐요', g: '점수순 · 수행날짜순', fx: { c: '.sort' } },
    { l: 2, f: .45, fx: { t: '점수순' } },
    { l: 2, f: .75, fx: { t: '수행날짜순' } },
    { l: 3, o: .3, h: '다른 팀의<br>점수 구경', g: '팀 이름 · 점수', fx: { t: '2위', up: 1 } }]);
  // ── 20 방장 ──
  M[20] = () => phoneScene(20, 3, '4-3  방장', '방장에게만<br>있는 일', 'family', [
    { l: 1, o: .3, g: '구성원 관리', fx: { t: '구성원 관리', up: 2 }, tp: { t: '구성원 관리', up: 2 }, to: .9 },
    { l: 2, o: .1, sw: 'manage', h: '방장만<br>내보낼 수 있어요', g: '처음 만든 사람이 방장', fx: { t: '방장', e: 1 } },
    { l: 2, f: .7, fx: { t: '내보내기', e: 1 } },
    { l: 3, o: .3, h: '방장 넘긴 뒤<br>나갈 수 있어요', g: '방장 넘기기', fx: { c: '#hd2', a: [-10, -8, 20, 16] } },
    { l: 3, f: .62, sw: 'manage2', fx: { c: '#lv2', a: [-10, -8, 20, 16] } }]);
  // ── 21 이름 바꾸기와 나가기 ──
  M[21] = () => phoneScene(21, 3, '4-4  이름 · 나가기', '팀 이름을<br>바꿔요', 'manage', [
    { l: 1, o: .3, g: '이름 바꾸기', fx: { c: '#rn2', a: [-10, -8, 20, 16] }, tp: { c: '#rn2' }, to: .9 },
    { l: 2, o: .1, sw: 'manage2', h: '팀을 나가요', g: '팀 나가기', fx: { c: '#lv2', a: [-10, -8, 20, 16] }, tp: { c: '#lv2' }, to: 1.1 },
    { l: 2, f: .55, g: '내 점수는 그대로', fx: [{ t: '구성원 2명' }, { c: '.card', i: 1 }] },
    { l: 3, o: .2, sw: 'find', h: '마지막 한 명이<br>나가면 팀이 사라져요', g: '팀 사라짐', fx: { t: '팀 찾기', e: 1, i: 0 } }]);
  M[22] = cover(22, 4, '친구팀', '친구와 둘이서 함께해요');
  // ── 23 친구 초대 ──
  M[23] = () => phoneScene(23, 4, '5-1  친구 초대', '친구를<br>초대해요', 'invFriend', [
    { l: 1, o: .3, g: '친구 초대하기', fx: { t: '친구 초대하기', e: 1, i: 0, a: [-6, 0, 12, 0] } },
    { l: 2, o: .3, h: '팀이 없는 친구를<br>이름으로 찾아요', g: '같은 부서 학생', fx: { c: '.row' } },
    { l: 3, o: .3, h: '친구를 골라<br>초대를 보내요', g: '친구 고르기', fx: { c: '.card', i: 0 } },
    { l: 3, f: .55, g: '친구 초대 보내기', fx: { t: '친구 초대 보내기' }, tp: { t: '친구 초대 보내기' }, to: .9 }]);
  // ── 24 친구 수락 ──
  M[24] = () => phoneScene(24, 4, '5-2  친구 수락', '초대를<br>받은 친구', 'friendIn', [
    { l: 1, o: .4, g: '팀 이름 · 초대한 친구', fx: { c: '.card', i: 0 } },
    { l: 2, o: .3, h: '수락하면<br>친구팀이 돼요', g: '수락', fx: { t: '수락', e: 1 }, tp: { t: '수락', e: 1 }, to: 1.0 },
    { l: 2, f: .8, g: '친구팀은 두 명까지', fx: { c: '.seg>div', i: 1 } }]);
  // ── 25 정리 ──
  M[25] = () => {
    unfold();
    blobs([[MC[0], 300, 300, 260], [MC[2], 1600, 800, 260], [MC[4], 1500, 250, 240]]);
    hud3(-1, 5);
    const L = k => LN(25, k);
    const t0 = $(`<div style="position:absolute;left:0;width:1920px;top:190px;text-align:center;opacity:0"><div class=h1 style="font-size:92px">오늘 알아본 팀 이야기</div></div>`);
    master.fromTo(t0, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'power3.out' }, .9);
    const rows = [['팀을 만들고', 0], ['초대하고', 1], ['초대를 받아 들어가요', 2], ['다른 팀의 점수도 구경해요', 3]];
    rows.forEach(([txt, i], k) => {
      const e = $(`<div class=glass style="position:absolute;left:560px;top:${360 + k * 118}px;width:800px;height:100px;border-radius:26px;display:flex;align-items:center;gap:26px;padding:0 36px;opacity:0"><span style="display:inline-block;width:44px;height:44px">${CHKB(MC[i])}</span><span style="font:800 50px Pre;color:#fff">${txt}</span></div>`);
      master.fromTo(e, { x: -60, opacity: 0 }, { x: 0, opacity: 1, duration: .5, ease: 'power3.out' }, L(2).s + [.0, 1.6, 2.6, 4.9][k]); sfx(L(2).s + [.0, 1.6, 2.6, 4.9][k] + .15, 'ding', .45, 1 + k * .12);
    });
    const end = $(`<div class=h1 style="position:absolute;left:0;width:1920px;top:870px;text-align:center;opacity:0;font-size:80px">함께하면 더 즐거워요</div>`);
    master.fromTo(end, { y: 30, opacity: 0, scale: .94 }, { y: 0, opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.5)' }, L(3).s + .1); sfx(L(3).s + .15, 'pop', .8);
    fold(TOT[25] - .58);
  };

  // ══════ 영상 1 · 다섯 걸음 도입 (장면 번호 101~103) ══════
  const S5 = ['회원가입', '바로가기<br>설치', '부서<br>참여', '첫 미션<br>시작', '가족팀<br>만들기'], SC5 = ['#3B82F6', '#F59E0B', '#8B5CF6', '#14B8A6', '#EC4899'];
  const NX = i => 280 + i * 340, NY = 520;
  // 다섯 걸음 길(가로): 마디 5개 + 이름. 반환: 마디 · 이름 · 진행선
  function path5(top) {
    const out = { nodes: [], names: [] };
    const base = $(`<div style="position:absolute;left:${NX(0)}px;top:${top + NY - 8 - 520 + 520 - 0}px;width:${NX(4) - NX(0)}px;height:12px;border-radius:12px;background:#27303d;opacity:0"></div>`);
    base.style.top = top + 'px';
    const fill = $(`<div style="position:absolute;left:${NX(0)}px;top:${top}px;width:${NX(4) - NX(0)}px;height:12px;border-radius:12px;background:linear-gradient(90deg,${SC5.join(',')});transform-origin:0 50%;transform:scaleX(0);opacity:0"></div>`);
    out.base = base; out.fill = fill;
    S5.forEach((nm, i) => {
      const nd = $(`<div style="position:absolute;left:${NX(i) - 95}px;top:${top + 6 - 95}px;width:190px;height:190px;border-radius:50%;z-index:1;border:10px solid ${SC5[i]};background:#0d1117;box-shadow:0 0 34px ${SC5[i]}55;display:grid;place-items:center;font:900 100px Pre;color:#fff;opacity:0"><span class=nn>${i + 1}</span><svg class=ck viewBox="0 0 48 48" width="100" height="100" fill="none" stroke="${SC5[i]}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" style="position:absolute;opacity:0"><path d="M11 25l9 9 18-20"/></svg></div>`);
      const na = $(`<div style="position:absolute;left:${NX(i) - 165}px;top:${top + 125}px;width:330px;text-align:center;font:800 64px/1.2 Pre;color:#fff;opacity:0">${nm}</div>`);
      out.nodes.push(nd); out.names.push(na);
    });
    return out;
  }
  const lightOn = (P, i, t) => {
    master.fromTo(P.nodes[i], { opacity: 0, scale: .6, y: 30 }, { opacity: 1, scale: 1, y: 0, duration: .5, ease: 'back.out(1.8)', immediateRender: false }, t);
    master.fromTo(P.names[i], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .45, ease: 'power3.out', immediateRender: false }, t + .12);
    master.to(P.fill, { scaleX: i / 4, duration: .6, ease: 'power2.inOut' }, t);
    sfx(t + .1, 'pop', .7, 1 + i * .12);
  };
  M[101] = () => {
    blobs([[SC5[0], 360, 800, 230], [SC5[1], 760, 850, 230], [SC5[2], 1180, 850, 230], [SC5[4], 1580, 800, 230]]);
    const h = 150, bw = h * .2;
    const logo = $(`<div style="position:absolute;left:0;width:1920px;top:300px;display:flex;justify-content:center;align-items:flex-end;gap:${h * .06}px;font:900 ${h}px/1 Pre;letter-spacing:-.04em;white-space:nowrap">
      <span id=l1>도전</span><span style="display:inline-flex;gap:${h * .07}px;margin:0 ${h * .04}px ${h * .04}px">${[C.w, C.q, C.p].map(c => `<span class=bar style="display:flex;flex-direction:column;align-items:center;gap:${h * .08}px"><i style="width:${bw}px;height:${h * .6}px;border-radius:${bw}px;background:${c};display:block"></i><i style="width:${bw}px;height:${bw}px;border-radius:50%;background:${c};display:block"></i></span>`).join('')}</span>
      <span id=l2>성경미션</span></div>`);
    master.from('#l1', { y: 70, opacity: 0, duration: .5, ease: 'back.out(1.6)' }, T0);
    master.from('.bar', { y: -520, opacity: 0, duration: .8, ease: 'bounce.out', stagger: .14 }, T0 + .12);
    master.from('#l2', { y: 70, opacity: 0, duration: .5, ease: 'back.out(1.6)' }, T0 + .4);
    [0, 2].forEach(i => sfx(T0 + .12 + i * .14 + .38, 'pop', .8, 1 + i * .25)); sfx(T0 - .1, 'whoosh', .6);
    master.to(logo, { scale: 1.04, duration: .35, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 1.9);
    const L = LN(101, 1);
    const sub = $(`<div class=dim style="position:absolute;left:0;width:1920px;top:560px;text-align:center;font:800 96px Pre;color:#fff;opacity:0">시작은 <span style="color:#3B82F6">다</span><span style="color:#F59E0B">섯</span> <span style="color:#8B5CF6">걸</span><span style="color:#14B8A6">음</span>이면 돼요</div>`);
    master.fromTo(sub, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'power3.out' }, L.s + 1.6);
    SC5.forEach((c, i) => { const d = $(`<div style="position:absolute;left:${960 + (i - 2) * 110 - 26}px;top:800px;width:64px;height:64px;border-radius:50%;background:${c};box-shadow:0 0 24px ${c}88;opacity:0"></div>`);
      master.fromTo(d, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(2.2)' }, L.s + 2.3 + i * .2); sfx(L.s + 2.35 + i * .2, 'tick', .8);
      master.to(d, { y: -26, duration: .25, yoyo: true, repeat: 1, ease: 'power2.out' }, L.s + 3.5 + (4 - i) * .18); });
    fold(TOT[101] - .58);
  };
  M[102] = () => {
    unfold();
    blobs([[SC5[0], 300, 300, 240], [SC5[2], 1500, 800, 250], [SC5[4], 1620, 250, 220]]);
    const title = $(`<div style="position:absolute;left:0;width:1920px;top:150px;text-align:center;opacity:0"><div class=h1 style="font-size:96px">시작은 다섯 걸음</div></div>`);
    master.fromTo(title, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'power3.out' }, .8);
    const P = path5(560);
    const A = LN(102, 1), B = LN(102, 2), D = LN(102, 3);
    master.to([P.base], { opacity: 1, duration: .5 }, A.s + .1);
    master.set(P.fill, { opacity: 1 }, A.s + .1);
    // 「첫 번째는 회원가입, 두 번째는 바로가기 설치, 세 번째는 부서 참여예요.」
    [A.s + .1, A.s + 1.7, A.s + 3.7].forEach((t, i) => lightOn(P, i, t));
    // 「네 번째는 첫 미션 시작, 다섯 번째는 가족팀 만들기예요.」
    [B.s + .1, B.s + 2.8].forEach((t, i) => lightOn(P, i + 3, t));
    // 「하나씩 차근차근 따라오면 돼요.」 — 빛 점이 1번부터 5번까지 걸어간다
    const dot = $(`<div style="position:absolute;left:${NX(0) - 26}px;top:${560 + 6 - 26}px;width:52px;height:52px;border-radius:50%;background:radial-gradient(circle,#fff 0%,#fff 35%,#ff4fa3 70%,transparent 75%);box-shadow:0 0 40px #ff4fa3;opacity:0;z-index:5"></div>`);
    master.set(dot, { opacity: 1 }, D.s + .1);
    master.to(dot, { left: NX(4) - 26, duration: D.d - .1, ease: 'power1.inOut' }, D.s + .1);
    master.to(dot, { opacity: 0, duration: .25 }, D.s + .1 + (D.d - .1) * .86);
    P.nodes.forEach((n, i) => master.to(n, { scale: 1.12, duration: .22, yoyo: true, repeat: 1 }, D.s + .1 + (D.d - .1) * i / 4));
    P.nodes.forEach((n, i) => master.to(n, { y: -9, duration: 1.1, yoyo: true, repeat: 5, ease: 'sine.inOut' }, [A.s + .6, A.s + 2.2, A.s + 4.2, B.s + .6, B.s + 3.3][i]));
    fold(TOT[102] - .58);
  };
  M[103] = () => {
    unfold();
    blobs([[SC5[3], 300, 300, 260], [SC5[3], 1500, 800, 260]]);
    const P = path5(300);
    master.to([P.base], { opacity: 1, duration: .3 }, .1);
    master.set(P.fill, { opacity: 1 }, .1);
    // 1~3번은 이미 끝난 걸음(체크), 4번이 지금 걸음
    P.nodes.forEach((n, i) => { master.fromTo(n, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .4, immediateRender: false }, .15 + i * .08); master.fromTo(P.names[i], { opacity: 0 }, { opacity: 1, duration: .4 }, .25 + i * .08); });
    master.to(P.fill, { scaleX: .75, duration: .8, ease: 'power2.out' }, .2);
    [0, 1, 2].forEach(i => { master.to(P.nodes[i], { filter: 'brightness(.6)', duration: .4 }, .9); master.to(P.nodes[i].querySelector('.nn'), { opacity: 0, duration: .3 }, .9); master.to(P.nodes[i].querySelector('.ck'), { opacity: 1, duration: .4 }, 1.0); master.to(P.names[i], { opacity: .5, duration: .4 }, .9); });
    const L = LN(103, 1);
    const big = $(`<div style="position:absolute;left:0;width:1920px;top:640px;text-align:center;opacity:0"><div style="font:900 190px/1.1 Pre;background:linear-gradient(180deg,#fff 45%,color-mix(in srgb,${SC5[3]} 60%,#fff));-webkit-background-clip:text;color:transparent">네 번째 걸음</div><div class=sub style="margin-top:20px;font-size:64px">첫 미션 시작</div></div>`);
    master.fromTo(big, { y: 60, opacity: 0, scale: .94 }, { y: 0, opacity: 1, scale: 1, duration: .7, ease: 'expo.out' }, L.s + .1); sfx(L.s + .15, 'pop', .8, .9);
    master.to(P.nodes[3], { scale: 1.3, boxShadow: `0 0 60px ${SC5[3]}`, duration: .6, ease: 'back.out(1.8)' }, L.s + .2); sfx(L.s + .3, 'ding', .6);
    master.to(P.nodes[3], { scale: 1.4, duration: .9, yoyo: true, repeat: 5, ease: 'sine.inOut' }, L.s + 1.0);
    const lt = $(`<div style="position:absolute;left:${NX(2) - 20}px;top:${300 + 6 - 20}px;width:40px;height:40px;border-radius:50%;background:radial-gradient(circle,#fff,${SC5[3]} 55%,transparent 72%);box-shadow:0 0 30px ${SC5[3]};opacity:0;z-index:0"></div>`);
    [0, 1, 2].forEach(k => { master.set(lt, { opacity: 1, left: NX(2) - 20 }, L.s + .6 + k * 1.3); master.to(lt, { left: NX(3) - 20, duration: .8, ease: 'power1.in' }, L.s + .6 + k * 1.3); master.to(lt, { opacity: 0, duration: .15 }, L.s + 1.4 + k * 1.3); });
    master.to(big, { y: -8, duration: 1.2, yoyo: true, repeat: 3, ease: 'sine.inOut' }, L.s + .9);
    fold(TOT[103] - .58);
  };
  window.M3 = M;
})();
