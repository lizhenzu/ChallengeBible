// 1막 v2 (2026-12-27 사용자: 무겁지 않게, 재미있게, 몰입감 있게). scenes.html?s=<장면>&v2=1 일 때만 v1 장면을 대신한다.
// 원칙: 글자는 덩어리째 한 번에 나타나고, 움직임은 도형과 그림에만. 장면 끝 모양이 다음 장면 첫 모양으로 이어진다. 빛 입자는 중간 세기.
(() => {
  if (!/[?&]v2=1/.test(location.search)) return;
  const V4 = /[?&]v4=1/.test(location.search);
  const L8 = /[?&]l80=1/.test(location.search);   // v6(2026-12-30): 화면 80% 기준. 55~80초 장면과 팀 장면 배치 조정
  const DN = L8 ? 40 : 0, TS = L8 ? .875 : 1;
  const KG = '#22b35e', KB = '#3b7cf0', KP = '#e8458f';   // 말씀 · 팀 · 도전 = 느낌표 세 색(2026-12-27 사용자)
  const F = 'Pretendard, sans-serif', PK = '#ff4fa3', YL = '#ffd25a', MT = '#6fe0b8', BL = '#6aa8ff', OR = '#ff9d4d', PU = '#b49cff', CR = '#fdf8ea', C4 = [PK, OR, BL, MT];
  const span = (c, t) => '<span style="color:' + c + '">' + t + '</span>';

  function kit(tl, T, tags) {
    const S = $('#stage'); S.style.overflow = 'hidden';
    const cam = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '960px 540px' }); S.appendChild(cam);
    const glow = el('div', '', { position: 'absolute', left: '210px', top: '-210px', width: '1500px', height: '1500px', borderRadius: '50%', background: 'radial-gradient(circle,rgba(120,150,255,.10),rgba(120,150,255,0) 65%)' }); cam.appendChild(glow);
    tl.fromTo(cam, { scale: 1 }, { scale: 1.035, duration: T.total, ease: 'none', immediateRender: false }, 0);
    let marks = []; if (tags !== false) { const b = brandTag(S, '성경말씀', 'L', 50), c = churchTag(S); gsap.set([b, c], { opacity: 1 }); marks = [b, c]; }
    const box = (x, y, w, h, css, html, par) => { const d = el('div', '', Object.assign({ position: 'absolute', left: (x - w / 2) + 'px', top: (y - h / 2) + 'px', width: w + 'px', height: h + 'px', boxSizing: 'border-box' }, css || {}), html || ''); (par || cam).appendChild(d); return d; };
    const txt = (y, fs, html, x, w) => { const d = el('div', '', { position: 'absolute', left: ((x || 960) - (w || 1800) / 2) + 'px', width: (w || 1800) + 'px', top: y + 'px', textAlign: 'center', font: '900 ' + fs + 'px ' + F, color: '#fff', lineHeight: 1.28, letterSpacing: '-2px', opacity: 0 }, html); cam.appendChild(d); return d; };
    const show = (e, t, d) => tl.fromTo(e, { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: d || .55, ease: 'power3.out', immediateRender: false }, t);
    const hide = (e, t, d) => tl.to(e, { opacity: 0, duration: d || .3 }, t);
    const pop = (e, t, k) => { gsap.set(e, { opacity: 0 }); tl.fromTo(e, { opacity: 0, scale: k == null ? .3 : k }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.9)', immediateRender: false }, t); };
    const face = (name, x, y, r, col, par) => box(x, y, 2 * r, 2 * r, { borderRadius: '50%', overflow: 'hidden', background: CR, border: Math.max(5, r * .06) + 'px solid ' + (col || '#fff'), boxShadow: '0 14px 40px rgba(0,0,0,.5)' }, '<img src="assets/' + name + '.png" style="width:100%;height:100%;object-fit:cover;display:block">', par);
    const burst = (x, y, t, n, r) => { for (let k = 0; k < (n || 16); k++) { const a = k / (n || 16) * 6.283 + (k % 3) * .25, d = (r || 190) * (.7 + (k * 53 % 100) / 140), c = [YL, PK, MT, BL, '#fff'][k % 5];
      const e = box(x, y, 14, 14, { borderRadius: '50%', background: c, boxShadow: '0 0 16px ' + c, opacity: 0, zIndex: 40 });
      tl.fromTo(e, { opacity: 1, x: 0, y: 0, scale: 1 }, { x: Math.cos(a) * d, y: Math.sin(a) * d * .8, scale: .2, opacity: 0, duration: .95, ease: 'power2.out', immediateRender: false }, t); } };
    const vec = (tag, attr, par) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.keys(attr).forEach(k => e.setAttribute(k, attr[k])); par.appendChild(e); return e; };
    const sheet = () => { const s = vec('svg', { width: 1920, height: 1080 }, cam); Object.assign(s.style, { position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }); return s; };
    const link = (svg, x1, y1, x2, y2, col, t, d) => { const len = Math.hypot(x2 - x1, y2 - y1), l = vec('line', { x1: x1, y1: y1, x2: x2, y2: y2, stroke: col, 'stroke-width': 9, 'stroke-linecap': 'round', opacity: 0 }, svg); l.style.strokeDasharray = len; tl.set(l, { attr: { opacity: 1 } }, t); tl.fromTo(l, { strokeDashoffset: len }, { strokeDashoffset: 0, duration: d || .5, ease: 'power2.out', immediateRender: false }, t); return l; };
    return { S, marks, cam, box, txt, show, hide, pop, face, burst, sheet, link, vec };
  }
  // 펼친 책(두 쪽). 쪽 넘김용 낱장을 함께 돌려줌
  function openBook(k, x, y, w, h) {
    const g = k.box(x, y, w, h, { perspective: '1800px' });
    const page = (left, rad) => { const p = el('div', '', { position: 'absolute', left: left, top: 0, width: '50%', height: '100%', background: CR, borderRadius: rad, boxSizing: 'border-box', padding: '12% 9%', boxShadow: '0 24px 60px rgba(0,0,0,.55)' }, ['92%', '76%', '86%', '64%', '80%', '55%'].map((v, i) => '<div style="height:' + (h * .035) + 'px;border-radius:9px;margin-bottom:' + (h * .075) + 'px;width:' + v + ';background:' + (i == 2 ? '#ffb7d5' : '#d9ceb4') + '"></div>').join('')); g.appendChild(p); return p; };
    const L = page('0', '26px 6px 6px 26px'), R = page('50%', '6px 26px 26px 6px'), leaf = page('50%', '6px 26px 26px 6px'); leaf.style.transformOrigin = '0 50%'; leaf.style.opacity = 0;
    return { g, L, R, leaf };
  }
  const envelope = (k, x, y, w, h) => { const g = k.box(x, y, w, h, {}), body = el('div', '', { position: 'absolute', inset: 0, background: '#efe3c4', borderRadius: '18px', boxShadow: '0 30px 70px rgba(0,0,0,.55)' }), back = el('div', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '62%', background: '#d9c79c', clipPath: 'polygon(0 0,100% 0,50% 100%)', transformOrigin: '50% 0', zIndex: 3 }),
    paper = el('div', '', { position: 'absolute', left: '8%', top: '10%', width: '84%', height: '82%', background: '#fffdf7', borderRadius: '12px', zIndex: 1, boxSizing: 'border-box', padding: '7% 8%' }, [PK, BL, MT, OR, PU].map((c, i) => '<div style="height:' + (h * .045) + 'px;border-radius:8px;margin-bottom:' + (h * .07) + 'px;width:' + [78, 92, 66, 86, 50][i] + '%;background:' + c + '"></div>').join('')),
    front = el('div', '', { position: 'absolute', inset: 0, background: '#f7eed6', borderRadius: '18px', clipPath: 'polygon(0 0,50% 58%,100% 0,100% 100%,0 100%)', zIndex: 2 }); [body, paper, front, back].forEach(e => g.appendChild(e)); return { g, paper, back }; };
  const PEOPLE = ['영아부', '유아부', '유치부', '유년부', '초등부', '청소년', '청년', '엄마', '할머니'];

  // 0) 오프닝(6초): 네 색 점이 날아와 돌며 네잎 클로버가 피고, 제목. 끝은 빛 점
  BUILDERS.c00_v2 = (tl, T) => { const k = kit(tl, T, false);
    const dots = C4.map((c, i) => k.box(960, 430, 70, 70, { borderRadius: '50%', background: c, boxShadow: '0 0 60px ' + c }));
    const from = [[-900, -500], [900, -500], [-900, 560], [900, 560]];
    dots.forEach((d, i) => { tl.fromTo(d, { x: from[i][0], y: from[i][1], scale: .5 }, { x: Math.cos(i * 1.571) * 190, y: Math.sin(i * 1.571) * 190, scale: 1, duration: .9, ease: 'power3.out', immediateRender: false }, .1 + i * .08); sfx(.1 + i * .08, 'whoosh', .35); });
    const o = { a: 0 }; tl.to(o, { a: 1, duration: .9, ease: 'power2.in', onUpdate: () => dots.forEach((d, i) => { const q = i * 1.571 + o.a * 4.7, r = 190 * (1 - o.a); gsap.set(d, { x: Math.cos(q) * r, y: Math.sin(q) * r }); }) }, 1.15);
    tl.to(dots, { opacity: 0, scale: 2.4, duration: .25 }, 2.02); k.burst(960, 430, 2.05, 28, 420); sfx(2.05, 'bell', .7);
    const cl = cloverEl(k.cam, 960, 410, 440); bloomClover(tl, cl, 2.05, .12, .55);
    const t = k.txt(690, 130, '도전' + span('#22b35e', '!') + span('#3b7cf0', '!') + span('#e8458f', '!') + ' 성경말씀'); k.show(t, 2.7); sfx(2.7, 'ding', .8);
    const ch = k.txt(890, 40, span('#aab4c8', '잠실새내교회')); k.show(ch, 3.1);
    k.hide(t, 4.9); k.hide(ch, 4.9);
    tl.to(cl.root, { scale: .06, y: 130, duration: .75, ease: 'power3.in' }, 4.95); tl.to(cl.root, { opacity: 0, duration: .15 }, 5.65);
    const dot = k.box(960, 540, 60, 60, { borderRadius: '50%', background: '#fff', boxShadow: '0 0 60px #ff4fa3', opacity: 0 }); tl.to(dot, { opacity: 1, duration: .15 }, 5.65); sfx(5.0, 'whoosh', .4);
  };

  // 1) 인사: 점이 얼굴이 되고, 아홉 사람이 뛰어 들어와 함께 섬 → 모두 모여 책
  BUILDERS.c01_greet = (tl, T) => { const k = kit(tl, T), a = LN('g01'), b = LN('w01_02');
    const me = k.face('나', 960, 430, 230, PK);
    if (/[?&]v3=1/.test(location.search)) {   // v3: v1 인트로 끝의 빛 점(500,540)이 그대로 날아와 얼굴이 됨
      const dot = txDot($('#stage'), 500, 540); gsap.set(dot, { opacity: 1, scale: 1 });
      tl.to(dot, { x: 460, y: -110, duration: .75, ease: 'power2.inOut' }, 0); tl.to(dot, { opacity: 0, duration: .2, ease: 'power1.out' }, .3);
      tl.fromTo(k.marks, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: true }, 0);
      tl.fromTo(me, { x: -460, y: 110, scale: .1, opacity: 0 }, { x: -276, y: 66, scale: .25, opacity: 1, duration: .3, ease: 'power1.in', immediateRender: true }, 0);
      tl.to(me, { x: 0, y: 0, scale: 1, duration: .65, ease: 'back.out(1.4)' }, .3); k.burst(960, 430, .8, 20, 360); sfx(.05, 'whoosh', .5); sfx(.8, 'pop', .9);
    } else { tl.fromTo(me, { scale: .12, opacity: 1 }, { scale: 1, duration: .8, ease: 'back.out(1.6)', immediateRender: true }, 0); k.burst(960, 430, .5, 20, 360); sfx(.1, 'pop', .9); }
    tl.fromTo(me, { rotation: 0 }, { rotation: 6, duration: .25, yoyo: true, repeat: 3, ease: 'sine.inOut', immediateRender: false }, a.s + .3);
    const h = k.txt(700, 110, '안녕하세요'), h2 = k.txt(850, 56, span(MT, '잠실새내교회 성도 여러분')); k.show(h, a.s - .1); k.show(h2, a.s + 1.2);
    k.hide(h, b.s - .5); k.hide(h2, b.s - .5);
    tl.to(me, { x: 0, y: 330, scale: .42, duration: .7, ease: 'power3.inOut' }, b.s - .45); sfx(b.s - .45, 'whoosh', .5);
    const ring = PEOPLE.map((n, i) => { const x = 160 + i * 200, y = 760 - Math.sin(i / 8 * Math.PI) * 90, f = k.face(n, x, y, 82, [YL, MT, BL, PK, OR, PU][i % 6]); gsap.set(f, { opacity: 0 });
      tl.fromTo(f, { opacity: 0, y: 420, rotation: -180 }, { opacity: 1, y: 0, rotation: 0, duration: .7, ease: 'back.out(1.5)', immediateRender: false }, b.s + .1 + i * .16); sfx(b.s + .1 + i * .16, 'tick', 1.3); return [f, x, y]; });
    tl.to(me, { opacity: 0, scale: .1, duration: .3 }, b.s + .1);
    const s1 = k.txt(190, 66, span('#cfd8ea', '우리 모두가 함께 성경을 읽는')), s2 = k.txt(300, 170, span(PK, '말씀의 여정')); k.show(s1, b.s + .1); k.show(s2, b.s + 2.2); sfx(b.s + 2.2, 'bell', .6);
    ring.forEach(([f], i) => tl.to(f, { y: -34, duration: .22, yoyo: true, repeat: 1, ease: 'power2.out' }, b.s + 2.4 + i * .06));
    const t0 = T.total - 1.0; k.hide(s1, t0); k.hide(s2, t0);
    ring.forEach(([f, x, y], i) => tl.to(f, { x: 960 - x, y: 560 - y, scale: .3, opacity: 0, duration: .6, ease: 'power3.in' }, t0 + i * .02)); sfx(t0, 'whoosh', .6);
    const bk = openBook(k, 960, 560, 620, 400); pop(k, tl, bk.g, t0 + .55, .2); k.burst(960, 560, t0 + .6, 16, 320);
  };
  function pop(k, tl, e, t, s) { gsap.set(e, { opacity: 0 }); tl.fromTo(e, { opacity: 0, scale: s }, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(1.8)', immediateRender: false }, t); }

  // 2) 왜 읽어야 할까요: 책장이 휙휙 넘어가고 → 책이 봉투로
  BUILDERS.c02q = (tl, T) => { const k = kit(tl, T), a = LN('w02q_01');
    const bk = openBook(k, 960, 560, 620, 400);
    tl.to(bk.g, { y: 90, scale: 1.25, duration: .7, ease: 'power3.inOut' }, .1);
    for (let i = 0; i < 6; i++) { const t = .7 + i * .55; tl.fromTo(bk.leaf, { opacity: 1, rotationY: 0 }, { rotationY: -180, duration: .5, ease: 'power1.inOut', immediateRender: false }, t); sfx(t, 'page', .7); }
    tl.to(bk.leaf, { opacity: 0, duration: .1 }, .7 + 6 * .55);
    const q = k.txt(130, 124, '성경을, ' + span(PK, '왜') + ' 읽어야 할까요?'); k.show(q, a.s - .1); sfx(a.s, 'ding', .7);
    [['영아부', 250, 560], ['청년', 1670, 520], ['할머니', 330, 850], ['유년부', 1590, 850]].forEach(([n, x, y], i) => { const f = k.face(n, x, y, 80, [YL, BL, PU, MT][i]); k.pop(f, a.s + .5 + i * .2); tl.to(f, { y: -18, duration: .4, yoyo: true, repeat: 5, ease: 'sine.inOut' }, a.s + 1.1 + i * .2); tl.to(f, { opacity: 0, scale: .3, duration: .3 }, T.total - 1.1); });
    const t0 = T.total - .8; k.hide(q, t0 - .1); tl.to(bk.g, { scaleX: .68, scaleY: .7, y: 40, opacity: 0, duration: .5, ease: 'power3.in' }, t0); sfx(t0, 'whoosh', .6);
    const ev = envelope(k, 960, 600, 420, 280); gsap.set(ev.g, { opacity: 0 }); tl.to(ev.g, { opacity: 1, duration: .25 }, t0 + .35);
  };

  // 3) 편지 · 대화
  BUILDERS.c03q = (tl, T) => { const k = kit(tl, T), a = LN('w03q_01'), b = LN('w03q_02');
    const ev = envelope(k, 960, 600, 420, 280);
    tl.fromTo(ev.g, { scale: 1, rotationY: 0, transformPerspective: 1500 }, { scale: 1.6, rotationY: 360, y: 205, duration: 1.3, ease: 'power3.inOut', immediateRender: false }, .2); sfx(.2, 'whoosh', .7);
    const h = k.txt(40, 62, span('#cfd8ea', '성경은, 하나님이 우리에게 보내신')), h2 = k.txt(118, 150, span(PK, '편지') + '입니다'); k.show(h, a.s); k.show(h2, a.s + 1.9); sfx(a.s + 1.9, 'bell', .6);
    tl.to(ev.back, { rotationX: 180, duration: .5, ease: 'power2.inOut' }, a.s + 1.6); tl.set(ev.back, { zIndex: 0 }, a.s + 1.85);
    tl.to(ev.paper, { y: -120, duration: .8, ease: 'back.out(1.4)' }, a.s + 2.1); tl.set(ev.paper, { zIndex: 4 }, a.s + 2.55); k.burst(960, 560, a.s + 2.3, 20, 520); sfx(a.s + 2.1, 'page');
    k.hide(h, b.s - .4); k.hide(h2, b.s - .4);
    const d = k.txt(110, 110, '읽는 순간, ' + span(PK, '대화') + '가 시작됩니다'); k.show(d, b.s - .05);
    [['하나님의 말씀', 300, 470, PK, '#fff'], ['네, 듣고 있어요', 1620, 600, MT, '#062016'], ['', 330, 760, BL, '#fff'], ['', 1590, 850, YL, '#2a1d00']].forEach(([s, x, y, c, tc], i) => {
      const w = s ? 440 : 220, bb = k.box(x, y, w, 130, { borderRadius: i % 2 ? '60px 60px 14px 60px' : '60px 60px 60px 14px', background: c, color: tc, font: '900 46px/130px ' + F, textAlign: 'center', whiteSpace: 'nowrap' }, s || '<span style="display:inline-block;width:22px;height:22px;border-radius:50%;background:currentColor;margin:0 9px"></span>'.repeat(3));
      const t = b.s + .25 + i * .55; k.pop(bb, t, .2); sfx(t, 'pop', .8); tl.to(bb, { y: -22, duration: .45, yoyo: true, repeat: 3, ease: 'sine.inOut' }, t + .6); tl.to(bb, { opacity: 0, scale: .3, duration: .3 }, T.total - 1.1); });
    const t0 = T.total - .9; k.hide(d, t0); tl.to(ev.g, { scaleY: .02, y: 265, opacity: 0, duration: .55, ease: 'power3.in' }, t0); sfx(t0, 'whoosh', .5);
    const ln = k.box(960, 760, 1400, 14, { borderRadius: '7px', background: 'linear-gradient(90deg,#ff4fa3,#fff,#34d399)', boxShadow: '0 0 40px rgba(255,255,255,.5)', opacity: 0 }); tl.fromTo(ln, { opacity: 1, scaleX: .15 }, { scaleX: 1, duration: .45, ease: 'power2.out', immediateRender: false }, t0 + .4);
  };

  // 4) 길을 밝히는 말씀: 긴 길을 따라가며 등이 켜지고, 말씀이 빛처럼 드러남
  BUILDERS.c04q = (tl, T) => { const k = kit(tl, T), a = LN('w04q_01'), b = LN('w04q_02');
    const world = el('div', '', { position: 'absolute', left: 0, top: 0, width: '3400px', height: '1080px' }); k.cam.appendChild(world);
    k.box(2200, 800, 4000, 12, { borderRadius: '6px', background: '#232b38' }, '', world);
    const lit = k.box(2200, 800, 4000, 12, { borderRadius: '6px', background: 'linear-gradient(90deg,#ffd25a,#fff3c4)', boxShadow: '0 0 30px #ffd25a', transformOrigin: '0 50%' }, '', world);
    const X = [360, 960, 1560, 2160, 2760], t1 = a.s + .2, step = (T.total - 2.0 - t1) / 4;
    const me = k.face('나', 360, 690, 100, YL, world);
    X.forEach((x, i) => { const cone = k.box(x, 700, 340, 360, { background: 'linear-gradient(180deg,rgba(255,225,130,.55),rgba(255,225,130,0))', clipPath: 'polygon(42% 0,58% 0,100% 100%,0 100%)', opacity: 0 }, '', world), lamp = k.box(x, 520, 76, 92, { borderRadius: '38px 38px 14px 14px', background: '#2b3442' }, '', world);
      const t = t1 + i * step; tl.to(cone, { opacity: 1, duration: .35 }, t); tl.to(lamp, { backgroundColor: YL, boxShadow: '0 0 60px #ffd25a', scale: 1.18, duration: .3 }, t); sfx(t, 'ding', .6); k.burst(x, 520, t, 8, 90);
      world.insertBefore(cone, me); world.insertBefore(lamp, me); });
    tl.fromTo(lit, { scaleX: 0 }, { scaleX: .64, duration: step * 4, ease: 'none', immediateRender: true }, t1);
    for (let i = 1; i < 5; i++) { const t = t1 + (i - 1) * step + .25; tl.to(me, { x: X[i] - 360, duration: step - .35, ease: 'power1.inOut' }, t); tl.fromTo(me, { y: 0 }, { y: -46, duration: (step - .35) / 4, yoyo: true, repeat: 3, ease: 'sine.out', immediateRender: false }, t); }
    tl.to(world, { x: -(X[4] - 960), duration: step * 3.4, ease: 'sine.inOut' }, t1 + step * .6);
    const h = k.txt(110, 62, span('#cfd8ea', '말씀은 오늘 하루를 걸어갈')), h2 = k.txt(196, 140, span(YL, '길') + '을 밝혀 줍니다'); k.show(h, a.s); k.show(h2, a.s + 1.3);
    k.hide(h, b.s - .35); k.hide(h2, b.s - .35);
    const v1 = k.txt(105, 100, '주의 말씀은 내 발에 ' + span(YL, '등') + '이요'), v2 = k.txt(230, 100, '내 길에 ' + span(YL, '빛') + '이니이다'), ref = k.txt(372, 40, span('#aab4c8', '시편 119:105'));
    [[v1, b.s], [v2, b.s + 2.4]].forEach(([v, t]) => { tl.set(v, { opacity: 1 }, t); tl.fromTo(v, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: 'power2.inOut', immediateRender: true }, t); sfx(t, 'swell', .35); }); k.show(ref, b.s + 3.6);
    const t0 = T.total - .9; [v1, v2, ref].forEach(e => k.hide(e, t0)); tl.to(world, { opacity: 0, duration: .5 }, t0 + .25);
    const big = k.face('나', 960, 690, 100, YL); gsap.set(big, { opacity: 0 }); tl.set(big, { opacity: 1 }, t0 + .2); tl.to(me, { opacity: 0, duration: .1 }, t0 + .2); tl.to(big, { y: -270, scale: 1.1, duration: .65, ease: 'power3.inOut' }, t0 + .2); sfx(t0 + .2, 'whoosh', .6);
  };

  // 5) 주일 말씀, 월요일에도 기억: 달력 두 장이 뒤집히고 월요일은 백지
  const DX = i => 960 + (i - 3) * 236, DAY = ['일', '월', '화', '수', '목', '금', '토'];
  const TX = i => 960 + (DX(i) - 960) * TS;
  const dayTile = (k, i, on) => k.box(TX(i), 760, 200 * TS, 200 * TS, { borderRadius: 36 * TS + 'px', background: on ? MT : '#1d2532', border: '5px solid ' + (on ? MT : '#3a465a'), color: on ? '#05221a' : '#aab4c8', font: '900 ' + 92 * TS + 'px/' + 190 * TS + 'px ' + F, textAlign: 'center' }, DAY[i]);
  BUILDERS.c05m = (tl, T) => { const k = kit(tl, T), a = LN('w03_01');
    k.cam.style.top = DN + 'px';
    const me = k.face('나', 960, 420, 100, YL); if (L8) tl.fromTo(me, { y: -40 }, { y: 0, duration: .6, ease: 'sine.inOut', immediateRender: true }, .05); tl.fromTo(me, { scale: 1.1 }, { scale: 1.45, duration: .5, ease: 'back.out(1.8)', immediateRender: true }, .05);
    const card = (x, head, body, c) => k.box(x, 420, 440 * TS, 420 * TS, { borderRadius: '40px', background: '#111a27', border: '6px solid ' + c, textAlign: 'center', boxShadow: '0 0 50px ' + c + '55' }, '<div style="font:900 ' + 110 * TS + 'px/1.2 ' + F + ';color:' + c + ';margin-top:' + 66 * TS + 'px">' + head + '</div><div style="font:800 ' + 52 * TS + 'px/1.4 ' + F + ';color:#fff;margin-top:' + 26 * TS + 'px">' + body + '</div>');
    const s = card(380, '주일', '말씀을 듣고', YL), m = card(1540, '월요일', '아침에도?', BL);
    tl.fromTo(s, { opacity: 0, rotationY: -100, x: 400, transformPerspective: 1500 }, { opacity: 1, rotationY: 0, x: 0, duration: .8, ease: 'back.out(1.4)', immediateRender: true }, a.s - .1); sfx(a.s - .1, 'page');
    tl.fromTo(m, { opacity: 0, rotationY: 100, x: -400, transformPerspective: 1500 }, { opacity: 1, rotationY: 0, x: 0, duration: .8, ease: 'back.out(1.4)', immediateRender: true }, a.s + 1.4); sfx(a.s + 1.4, 'page');
    const q = k.txt(730, L8 ? 112 : 150, '기억하고 ' + span(PK, '계신가요?')); k.show(q, a.s + 2.3); sfx(a.s + 2.3, 'pop', .9);
    tl.to(m, { rotationZ: 7, duration: .12, yoyo: true, repeat: 5 }, a.s + 2.4); tl.to(me, { rotation: -12, duration: .3 }, a.s + 2.3); tl.to(me, { rotation: 10, duration: .3 }, a.s + 2.9);
    const t0 = T.total - .9; k.hide(q, t0); tl.to([s, m], { x: i => i ? -580 : 580, y: 340, scale: .1, opacity: 0, duration: .55, ease: 'power3.in' }, t0); tl.to(me, { y: -130, rotation: 0, duration: .55, ease: 'power3.inOut' }, t0); sfx(t0, 'whoosh', .6);
    DAY.forEach((_, i) => k.pop(dayTile(k, i), t0 + .35 + i * .05));
  };

  // 6) 작심삼일: 셋까지 켜지고 넷째부터 도미노
  BUILDERS.c05q = (tl, T) => { const k = kit(tl, T), a = LN('w05q_01'), b = LN('w05_01');
    k.cam.style.top = DN + 'px';
    const me = k.face('나', 960, 290, 145, YL), sl = k.face('나_졸음', 960, 290, 145, YL); gsap.set(sl, { opacity: 0 });
    const tiles = DAY.map((_, i) => dayTile(k, i));
    const h = k.txt(L8 ? 485 : 470, L8 ? 112 : 130, '그런데, 마음처럼 ' + span(PK, '쉽지 않죠')); k.show(h, a.s); tl.set(sl, { opacity: 1 }, a.s + 1.2); tl.set(me, { opacity: 0 }, a.s + 1.2); tl.to(sl, { rotation: -10, duration: .5, yoyo: true, repeat: 1 }, a.s + 1.2);
    k.hide(h, b.s - .3); tl.set(me, { opacity: 1 }, b.s - .1); tl.set(sl, { opacity: 0 }, b.s - .1);
    const h2 = k.txt(L8 ? 485 : 470, L8 ? 112 : 150, span(PK, '작심삼일') + ', 해 보셨죠?'); k.show(h2, b.s);
    [0, 1, 2].forEach(i => { const t = b.s + .1 + i * .42; tl.to(tiles[i], { backgroundColor: MT, borderColor: MT, color: '#05221a', duration: .2 }, t); tl.fromTo(tiles[i], { rotationX: 0 }, { rotationX: 360, duration: .45, immediateRender: false }, t); sfx(t, 'ding', .6 + i * .15); });
    const tf = b.s + 1.55; [3, 4, 5, 6].forEach((i, n) => { const t = tf + n * .18; tl.to(tiles[i], { rotation: 76, x: 22, y: 44, transformOrigin: '50% 50%', duration: .42, ease: 'power3.in' }, t); sfx(t + .38, 'stamp', .7 - n * .08); });
    tl.to(me, { x: 14, duration: .06, yoyo: true, repeat: 13 }, tf + .4); tl.to(me, { scale: 1.14, duration: .2, yoyo: true, repeat: 1 }, tf + .4);
    tl.to([h2], { opacity: 0, duration: .3 }, T.total - .35);
  };

  // 7) 괜찮아요: 쓰러진 칸이 가족 얼굴로 뒤집힘
  const EQ = /[?&]e7=1/.test(location.search), AX = i => !EQ ? DX(i) : 960 + Math.sign(i - 3) * (i == 3 ? 0 : 268 + (Math.abs(i - 3) - 1) * 220), AY = i => 690 - Math.sin(i / 6 * Math.PI) * 130, FAM = ['청소년', '엄마', '유년부', '나', '청년', '아빠', '할머니'];
  BUILDERS.c05e = (tl, T) => { const k = kit(tl, T), a = LN('w05_02');
    k.cam.style.top = DN + 'px';
    const me = k.face('나', 960, 290, 145, YL);
    const tiles = DAY.map((_, i) => { const d = dayTile(k, i, i < 3); if (i > 2) gsap.set(d, { rotation: 76, x: 22, y: 44, transformOrigin: '50% 50%' }); return d; });
    tl.to(me, { y: AY(3) - 290, scale: 1.035, duration: .55, ease: 'power3.inOut' }, .15);
    const faces = FAM.map((n, i) => { const t = .35 + Math.abs(i - 3) * .17; const f = i == 3 ? me : k.face(n, AX(i), AY(i), 100, [YL, PK, MT, '#fff', BL, OR, PU][i]); if (i != 3) gsap.set(f, { opacity: 0 });
      tl.to(tiles[i], { rotationY: 90, rotation: 0, x: AX(i) - TX(i), y: AY(i) - 760, transformOrigin: '50% 50%', opacity: 0, duration: .3, ease: 'power2.in' }, t); if (i != 3) { tl.fromTo(f, { opacity: 1, rotationY: -90, transformPerspective: 1200 }, { rotationY: 0, duration: .45, ease: 'back.out(2)', immediateRender: false }, t + .3); sfx(t + .3, 'pop', .6); } return f; });
    const h = k.txt(150, L8 ? 140 : 190, span(YL, '괜찮아요')), h2 = k.txt(850, 100, '우리 ' + span(PK, '모두') + ' 그랬어요'); k.show(h, a.s - .05); k.show(h2, a.s + 1.2); sfx(a.s, 'bell', .6); k.burst(960, 260, a.s + .2, 22, 520);
    faces.forEach((f, i) => tl.to(f, { y: (i == 3 ? AY(3) - 290 : 0) - 40, duration: .25, yoyo: true, repeat: 3, ease: 'sine.out' }, a.s + 1.3 + i * .07));
    k.hide(h, T.total - .5); k.hide(h2, T.total - .5);
  };

  // 8) 함께라면 → 세 가지 키워드
  const KEY = [['말씀', KG, '#0c2917'], ['팀', KB, '#0f1f3d'], ['도전', KP, '#2f0f1f']], KX = i => 960 + (i - 1) * 480;
  BUILDERS.c06b = (tl, T) => { const k = kit(tl, T), a = LN('w06b_01'), b = LN('w06b_02'), w = ['w09s_1', 'w09s_2', 'w09s_3'].map(LN);
    k.cam.style.top = DN + 'px';
    const svg = k.sheet(), faces = FAM.map((n, i) => k.face(n, AX(i), AY(i), i == 3 ? 150 : 100, [YL, PK, MT, '#fff', BL, OR, PU][i]));
    faces.forEach((f, i) => { if (i != 3) tl.to(f, { opacity: .15, scale: .7, duration: .5 }, a.s); });
    const h = k.txt(150, 100, span('#cfd8ea', '혼자서는 쉽게 멈춰도,')), h2 = k.txt(850, L8 ? 112 : 140, span(PK, '함께') + '라면 이어집니다'); k.show(h, a.s);
    const tj = a.s + 1.8; faces.forEach((f, i) => { if (i != 3) { tl.to(f, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(2)' }, tj + Math.abs(i - 3) * .14); sfx(tj + Math.abs(i - 3) * .14, 'pop', .5); } });
    const lines = []; for (let i = 0; i < 6; i++) lines.push(k.link(svg, AX(i), AY(i), AX(i + 1), AY(i + 1), PK, tj + .3 + i * .09, .3)); k.show(h2, tj + .2); sfx(tj + .9, 'bell', .6);
    const t1 = b.s - .35; k.hide(h, t1); k.hide(h2, t1); lines.forEach(l => tl.to(l, { opacity: 0, duration: .25 }, t1));
    faces.forEach((f, i) => { const g = i < 2 ? 0 : i < 5 ? 1 : 2; tl.to(f, { x: KX(g) - AX(i), y: 640 - AY(i), scale: .35, duration: .65, ease: 'power3.inOut' }, t1); tl.to(f, { opacity: 0, duration: .2 }, t1 + .55); }); sfx(t1, 'whoosh', .7);
    const orbs = KEY.map(([n, c], i) => { const o = k.box(KX(i), 640, 200, 200, { borderRadius: '50%', background: c, border: '8px solid rgba(255,255,255,.9)' }); gsap.set(o, { opacity: 0 }); tl.fromTo(o, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(2)', immediateRender: false }, t1 + .5); tl.to(o, { y: -36, duration: .4, yoyo: true, repeat: 5, ease: 'sine.inOut' }, t1 + .95 + i * .13); return o; });
    const q = k.txt(200, L8 ? 112 : 130, span(YL, '세 가지') + ' 키워드'); k.show(q, b.s);
    KEY.forEach(([n, c, bg], i) => { const t = w[i].s - .08, card = k.box(KX(i), 620, 400 * TS, 320 * TS, { borderRadius: '48px', background: bg, border: '8px solid ' + c, color: '#fff', font: '900 ' + 140 * TS + 'px/' + 300 * TS + 'px ' + F, textAlign: 'center', boxShadow: '0 0 60px ' + c + '66' }, n); gsap.set(card, { opacity: 0 });
      tl.to(orbs[i], { opacity: 0, scale: 1.8, duration: .2 }, t); tl.fromTo(card, { opacity: 0, scale: .4, rotationY: 90, transformPerspective: 1200 }, { opacity: 1, scale: 1, rotationY: 0, duration: .4, ease: 'back.out(2)', immediateRender: false }, t); k.burst(KX(i), 620, t + .1, 14, 280); sfx(t, 'stamp', .7);
      if (i) tl.to(card, { opacity: 0, scale: .4, duration: .2, ease: 'power3.in' }, T.total - .65); else tl.to(card, { x: 480, y: -60 - DN, scale: L8 ? 1.03 : .9, duration: .55, ease: 'power3.inOut' }, T.total - .6); });
    k.hide(q, T.total - .65);
  };

  // 9) 하나의 말씀: 카드가 책으로, 교회와 가정이 같은 본문
  BUILDERS.c06w = (tl, T) => { const k = kit(tl, T), a = LN('w07a_01'), b = LN('w07a_02');
    const card = k.box(960, 560, 360, 288, { borderRadius: '44px', background: '#0c2917', border: '8px solid ' + KG, color: '#fff', font: '900 126px/268px ' + F, textAlign: 'center' }, '말씀');
    tl.to(card, { rotationY: 90, scale: 1.3, transformPerspective: 1400, duration: .35, ease: 'power2.in' }, .15); tl.set(card, { opacity: 0 }, .52); sfx(.15, 'page');
    const bk = openBook(k, 960, 650, 620, 400); gsap.set(bk.g, { opacity: 0 }); tl.fromTo(bk.g, { opacity: 1, rotationY: -90, transformPerspective: 1600 }, { rotationY: 0, duration: .55, ease: 'back.out(1.5)', immediateRender: false }, .5); k.burst(960, 650, .7, 24, 520);
    const h = k.txt(130, 66, span('#cfd8ea', '첫째')), h2 = k.txt(220, 150, '하나의 ' + span(KG, '말씀')); k.show(h, a.s - .1); k.show(h2, a.s + .3); sfx(a.s + .3, 'bell', .6);
    for (let i = 0; i < 4; i++) { const t = 1.4 + i * 1.9; tl.fromTo(bk.leaf, { opacity: 1, rotationY: 0 }, { rotationY: -180, duration: .5, immediateRender: false }, t); tl.to(bk.leaf, { opacity: 0, duration: .1 }, t + .52); sfx(t, 'page', .5); }
    k.hide(h, b.s - .3); k.hide(h2, b.s - .3);
    const s1 = k.txt(130, 100, '아이부터 어른까지'), s2 = k.txt(260, 100, '교회와 가정이 ' + span(YL, '같은 본문')); k.show(s1, b.s); k.show(s2, b.s + 2.0); sfx(b.s + 2.0, 'ding', .7);
    const house = (x, c, label, kids) => { const g = k.box(x, 660, 380, 420, {}); g.innerHTML = '<div style="width:100%;height:300px;background:' + c + ';clip-path:polygon(50% 0,100% 38%,100% 100%,0 100%,0 38%);border-radius:14px"></div><div style="font:900 70px/1.6 ' + F + ';color:' + c + ';text-align:center">' + label + '</div>'; kids.forEach((n, i) => { const f = k.face(n, 100 + i * 180, 200, 76, '#fff', g); k.pop(f, b.s + 1.0 + i * .25); }); return g; };
    const church = house(300, MT, '교회', ['유년부', '청년']), home = house(1620, OR, '가정', ['엄마', '아빠']);
    tl.fromTo(church, { opacity: 0, x: -600 }, { opacity: 1, x: 0, duration: .7, ease: 'back.out(1.3)', immediateRender: true }, b.s + .4); tl.fromTo(home, { opacity: 0, x: 600 }, { opacity: 1, x: 0, duration: .7, ease: 'back.out(1.3)', immediateRender: true }, b.s + .7); sfx(b.s + .4, 'whoosh', .5); sfx(b.s + .7, 'whoosh', .5);
    const svg = k.sheet(); const l1 = k.link(svg, 500, 660, 640, 640, YL, b.s + 2.2), l2 = k.link(svg, 1420, 660, 1280, 640, YL, b.s + 2.2);
    const t0 = T.total - .85; [s1, s2].forEach(e => k.hide(e, t0)); tl.to([church, home], { x: i => i ? -660 : 660, scale: .15, opacity: 0, duration: .5, ease: 'power3.in' }, t0); tl.to([l1, l2], { opacity: 0, duration: .2 }, t0); tl.to(bk.g, { scale: .25, y: -130, opacity: 0, duration: .55, ease: 'power3.in' }, t0 + .15); sfx(t0, 'whoosh', .6);
    const orb = k.box(960, 560, 260, 260, { borderRadius: '50%', background: KB, border: '8px solid rgba(255,255,255,.9)', boxSizing: 'border-box', opacity: 0 }); tl.fromTo(orb, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .17, immediateRender: false }, t0 + .68);
  };

  // 10) 하나의 팀: 빛에서 얼굴이 갈라져 나와 손을 잡고 돔
  BUILDERS.c07w = (tl, T) => { const k = kit(tl, T), a = LN('w07b_01'), b = LN('w07b_02');
    const orb = k.box(960, 560, 260, 260, { borderRadius: '50%', background: KB, border: '8px solid rgba(255,255,255,.9)', boxSizing: 'border-box' });
    const h = k.txt(130, 66, span('#cfd8ea', '둘째')), h2 = k.txt(220, 150, '하나의 ' + span(KB, '팀')); k.show(h, .15); k.show(h2, .4); sfx(.4, 'bell', .6);
    const svg = k.sheet(), CY = 620, T4 = [['나', '나', '#fff'], ['엄마', '가족', PK], ['청소년', '친구', BL], ['청년', '선생님', YL]];
    const POS = [[960, CY], [960 - 520, CY], [960 + 520, CY], [960, CY + 290]];
    const fs = T4.map(([n, label, c], i) => { const [x, y] = POS[i], g = k.box(x, y, 2, 2, { overflow: 'visible' }), f = k.face(n, 1, 1, i ? 115 : 150, c, g); if (i) g.insertAdjacentHTML('beforeend', '<div style="position:absolute;left:' + (i == 3 ? 140 : -150) + 'px;top:' + (i == 3 ? -34 : 126) + 'px;width:300px;text-align:' + (i == 3 ? 'left' : 'center') + ';font:900 56px ' + F + ';color:' + c + '">' + label + '</div>'); gsap.set(g, { opacity: 0 }); return g; });
    tl.to(orb, { y: 100, scale: .2, opacity: 0, duration: .4, ease: 'power3.in' }, a.s + 1.2); tl.fromTo(fs[0], { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(2)', immediateRender: false }, a.s + 1.45); k.burst(960, CY, a.s + 1.5, 22, 480); sfx(a.s + 1.5, 'pop');
    k.hide(h, b.s - .25); k.hide(h2, b.s - .25);
    const s1 = k.txt(140, 92, '가족과 친구, 선생님이'), s2 = k.txt(266, 120, span(MT, '한 팀') + '이 되어'); k.show(s1, b.s); k.show(s2, b.s + 2.0);
    const lines = []; [1, 2, 3].forEach((i, n) => { const [x, y] = POS[i], t = b.s + .1 + n * .65; tl.fromTo(fs[i], { opacity: 0, x: 960 - x, y: CY - y, scale: .2 }, { opacity: 1, x: 0, y: 0, scale: 1, duration: .6, ease: 'back.out(1.5)', immediateRender: false }, t); sfx(t, 'pop', .7); const l = k.link(svg, 960, CY, x, y, PK, t + .35, .35); lines.push(l); svg.parentNode.insertBefore(svg, fs[0]); });
    const s3 = k.txt(140, 92, span('#cfd8ea', '서로의 곁에서')), s4 = k.txt(266, 120, span(PK, '힘') + '이 되어 줍니다'); const tm = b.s + 3.4;
    k.hide(s1, tm - .25); k.hide(s2, tm - .25); k.show(s3, tm); k.show(s4, tm + .2); sfx(tm, 'bell', .6);
    fs.forEach((g, i) => tl.to(g, { y: -30, duration: .3, yoyo: true, repeat: 3, ease: 'sine.out' }, tm + .2 + i * .1)); k.burst(960, CY, tm + .3, 26, 700);
    const t0 = T.total - .8; [s3, s4].forEach(e => k.hide(e, t0)); lines.forEach(l => tl.to(l, { opacity: 0, duration: .2 }, t0));
    fs.forEach((g, i) => { const [x, y] = POS[i]; tl.to(g, { x: 270 + i * 105 - x, y: 850 - y, scale: .5, duration: .6, ease: 'power3.inOut' }, t0); tl.to(g.lastElementChild && i ? g.lastElementChild : g, { opacity: i ? 0 : 1, duration: .2 }, t0); }); sfx(t0, 'whoosh', .6);
  };

  // 11) 하나의 도전: 계단을 통통 올라 말씀에 닿음 → 세 카드
  const CARD = (k, i) => { const [n, c, bg] = KEY[i]; return k.box(KX(i), 560, 360, 280, { borderRadius: '44px', background: bg, border: '8px solid ' + c, color: '#fff', font: '900 124px/260px ' + F, textAlign: 'center', boxShadow: '0 0 60px ' + c + '66' }, n); };
  BUILDERS.c08w = (tl, T) => { const k = kit(tl, T), a = LN('w07c_01'), b = LN('w07c_02');
    const grp = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); k.cam.appendChild(grp);
    const h = k.txt(130, 66, span('#cfd8ea', '셋째')), h2 = k.txt(220, 150, '하나의 ' + span(KP, '도전')); k.show(h, .15); k.show(h2, .4); sfx(.4, 'bell', .6);
    const ST = [[620, 900, '읽고', YL], [960, 780, '쓰고', MT], [1300, 660, '기도하며', PK]];
    const fs = (V4 ? ['유년부', '엄마', '초등부', '아빠'] : ['나', '엄마', '청소년', '청년']).map((n, i) => k.face(n, 270 + i * 105, 850, i ? 56 : 66, ['#fff', PK, BL, YL][i], grp));
    const stairs = ST.map(([x, y, s, c], i) => { const H = L8 ? 1210 : 1080, d = k.box(x, (y + H) / 2, 320, H - y, { borderRadius: '30px 30px 0 0', background: 'linear-gradient(180deg,' + c + ',' + c + '22)', color: '#10161c', font: '900 74px/130px ' + F, textAlign: 'center', transformOrigin: '50% 100%' }, s, grp); grp.insertBefore(d, fs[0]); gsap.set(d, { opacity: 0 }); return d; });
    k.hide(h, b.s - .25); k.hide(h2, b.s - .25);
    ST.forEach(([x, y, s, c], i) => { const t = b.s - .1 + i * 1.15, t2 = a.s + .9 + i * .25; tl.fromTo(stairs[i], { opacity: .28, scaleY: 0 }, { scaleY: 1, duration: .45, ease: 'back.out(1.4)', immediateRender: false }, t2); tl.to(stairs[i], { opacity: 1, duration: .2 }, t); tl.fromTo(stairs[i], { scaleY: 1.14 }, { scaleY: 1, duration: .5, ease: 'back.out(3)', immediateRender: false }, t); sfx(t, 'pop', .8);
      fs.forEach((f, j) => { const tx = x - 150 + j * 100 - (270 + j * 105), ty = y - 78 - 850; tl.to(f, { x: tx, duration: .55, ease: 'power1.inOut' }, t + .3 + (3 - j) * .08); tl.to(f, { keyframes: [{ y: ty - 110, duration: .28, ease: 'power2.out' }, { y: ty, duration: .27, ease: 'power2.in' }] }, t + .3 + (3 - j) * .08); }); sfx(t + .8, 'tick', 1.5); });
    const s = k.txt(170, 130, '매일 ' + span(YL, '한 걸음씩')); k.show(s, b.s + 3.5); sfx(b.s + 3.5, 'bell', .6); k.burst(1300, 560, b.s + 3.6, 24, 520);
    const t0 = T.total - .85; k.hide(s, t0); tl.to(grp, { x: 300, scale: .2, opacity: 0, transformOrigin: '960px 700px', duration: .55, ease: 'power3.in' }, t0); sfx(t0, 'whoosh', .6);
    KEY.forEach((_, i) => { const c = CARD(k, i); gsap.set(c, { opacity: 0 }); tl.fromTo(c, { opacity: 0, scale: .3, y: 200 }, { opacity: 1, scale: 1, y: 0, duration: .4, ease: 'back.out(1.7)', immediateRender: false }, t0 + .3 + i * .08); });
  };

  // 12) 셋을 하나로: 세 카드가 느낌표 셋이 되어 제목에 꽂히고, 모두 모임
  BUILDERS.c0910a = (tl, T) => { const k = kit(tl, T), a = LN('w09_01'), b = LN('w10_01'), c = LN('w10_02');
    const cards = [0, 1, 2].map(i => CARD(k, i));
    const q = k.txt(170, 110, '이 세 가지를 ' + span(YL, '하나로')); k.show(q, a.s + 1.6);
    cards.forEach((e, i) => tl.to(e, { y: -34, duration: .25, yoyo: true, repeat: 1, ease: 'power2.out' }, a.s + i * .45));
    const tm = a.s + 2.3; cards.forEach((e, i) => tl.to(e, { x: (1 - i) * 100, scale: .95, duration: .7, ease: 'power3.inOut' }, tm)); sfx(tm, 'swell', .5);
    k.hide(q, b.s - .6);
    // 제목(느낌표 자리는 막대와 점으로 만들어 카드가 그 막대로 변함)
    const title = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '420px', textAlign: 'center', font: '900 180px/1.2 ' + F, color: '#fff', whiteSpace: 'nowrap', letterSpacing: '-4px' }); k.cam.appendChild(title);
    const COL = ['#22b35e', '#3b7cf0', '#e8458f'];
    title.innerHTML = '<span>도전</span>' + COL.map(() => '<span style="display:inline-block;width:56px;height:1px"></span>').join('') + '<span>성경말씀</span>';
    const sp = [...title.children], head = sp[0], tail = sp[4]; gsap.set([head, tail], { opacity: 0 });
    const marks = [1, 2, 3].map((n, i) => { const x = sp[n].offsetLeft + 28; const bar = k.box(x, 505, 34, 118, { borderRadius: '17px', background: COL[i], boxShadow: '0 0 30px ' + COL[i] }), dot = k.box(x, 596, 36, 36, { borderRadius: '50%', background: COL[i], boxShadow: '0 0 30px ' + COL[i] }); gsap.set([bar, dot], { opacity: 0 }); return [bar, dot, x]; });
    const t1 = b.s - .55; cards.forEach((e, i) => { const [bar, dot, x] = marks[i];
      tl.to(e, { x: x - KX(i), y: -55, scaleX: .1, scaleY: .42, rotation: 0, color: 'rgba(0,0,0,0)', backgroundColor: COL[i], borderColor: COL[i], duration: .5, ease: 'power3.in' }, t1 + i * .12); tl.set(e, { opacity: 0 }, t1 + .5 + i * .12);
      tl.set(bar, { opacity: 1 }, t1 + .5 + i * .12); tl.fromTo(dot, { opacity: 1, y: -700 }, { y: 0, duration: .35, ease: 'bounce.out', immediateRender: false }, t1 + .5 + i * .12); sfx(t1 + .5 + i * .12, 'stamp', .8); });
    tl.fromTo([head, tail], { opacity: 0, x: i => i ? 260 : -260 }, { opacity: 1, x: 0, duration: .5, ease: 'power3.out', immediateRender: false }, b.s + .25); k.burst(960, 520, b.s + .4, 34, 800); sfx(b.s + .4, 'bell', .8);
    const D7 = /[?&]d7=1/.test(location.search), P = PEOPLE.concat(D7 ? ['아빠', '나'] : ['아빠', '나', '친구']);   // v7: 친구 그림은 청소년과 같아서 뺌
    P.forEach((n, i) => { const top = i < 6, x = 230 + (i % 6) * 292 + (D7 && !top ? 146 : 0), y = top ? 250 : 800, f = k.face(n, x, y, 82, [YL, MT, BL, PK, OR, PU][i % 6]); gsap.set(f, { opacity: 0 });
      const t = c.s - .3 + (i % 6) * .08 + (top ? 0 : .12); tl.fromTo(f, { opacity: 0, x: 0, y: top ? -70 : 70, scale: .3 }, { opacity: 1, x: 0, y: 0, scale: 1, duration: .6, ease: 'back.out(1.4)', immediateRender: false }, t); sfx(t, 'tick', 1.1); tl.to(f, { y: -20, duration: .35, yoyo: true, repeat: 3, ease: 'sine.inOut' }, c.s + 1.0 + (i % 6) * .1); });
    const p = k.txt(910, 62, '하루에 하나씩, ' + span(PK, '함께 도전')); k.show(p, c.s + .4); sfx(c.s + .4, 'ding', .8);
    tl.to(k.cam, { opacity: 0, duration: .6 }, T.total - .6);
  };

  // ===== v4: 새 대사 두 줄(2026-12-27 사용자 확정) =====
  if (!V4) return;
  // 하나의 말씀: 새벽기도회 · 부모님 큐티 · 아이 성경미션이 매일성경 한 권으로
  BUILDERS.c06w = (tl, T) => { const k = kit(tl, T), a = LN('w07a_01'), b = LN('w07a_02n');
    const card = k.box(960, 560, 360, 288, { borderRadius: '44px', background: '#0c2917', border: '8px solid ' + KG, color: '#fff', font: '900 126px/268px ' + F, textAlign: 'center' }, '말씀');
    tl.to(card, { rotationY: 90, scale: 1.3, transformPerspective: 1400, duration: .35, ease: 'power2.in' }, .15); tl.set(card, { opacity: 0 }, .52); sfx(.15, 'page');
    const svg = k.sheet();
    const bk = k.box(960, 700, 300, 450, { borderRadius: '6px 16px 16px 6px', overflow: 'hidden', boxShadow: '0 30px 70px #000c, 0 0 60px #7ec8ff55' }, '<img src="stills/m12_book.png" style="width:100%;height:100%;object-fit:cover">'); gsap.set(bk, { opacity: 0 });
    tl.fromTo(bk, { opacity: 1, rotationY: -90, transformPerspective: 1600 }, { rotationY: 0, duration: .55, ease: 'back.out(1.5)', immediateRender: false }, .5); k.burst(960, 700, .7, 24, 520);
    const h = k.txt(130, 66, span('#cfd8ea', '첫째')), h2 = k.txt(220, 150, '하나의 ' + span(KG, '말씀')); k.show(h, a.s - .1); k.show(h2, a.s + .3); sfx(a.s + .3, 'bell', .6);
    k.hide(h, b.s - .45); k.hide(h2, b.s - .45);
    tl.to(bk, { y: -400, scale: .76, duration: .6, ease: 'power3.inOut' }, b.s - .4); sfx(b.s - .4, 'whoosh', .5);
    const church = '<svg viewBox="0 0 200 200" width="100%" height="100%"><rect width="200" height="200" fill="#14213d"/><circle cx="100" cy="150" r="70" fill="#ffd25a" opacity=".85"/><path d="M50 175V112L100 76L150 112V175Z" fill="#fdfbf5"/><rect x="94" y="30" width="12" height="48" rx="3" fill="#fdfbf5"/><rect x="80" y="42" width="40" height="12" rx="3" fill="#fdfbf5"/><path d="M86 175V142Q100 126 114 142V175Z" fill="#14213d"/><rect y="173" width="200" height="27" fill="#0b1326"/></svg>';
    const img = (src, css) => '<img src="' + src + '" style="' + css + '">';
    const pic = [church, img('stills/m12_parents.png', 'position:absolute;width:106%;left:-6%;bottom:-4%;max-width:none'), img('assets/유년부.png', 'width:100%;height:100%;object-fit:cover')];
    const X = [380, 960, 1540], C = [KG, YL, PK], L = [['새벽기도회', '말씀'], ['부모님', '큐티'], ['자녀', '성경미션']], at = [b.s + .1, b.s + 1.7, b.s + 3.0];
    const nodes = [], lines = [];
    X.forEach((x, i) => { const g = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: x + 'px 700px' }); k.cam.appendChild(g);
      k.box(x, 690, 300, 300, { borderRadius: '50%', overflow: 'hidden', background: CR, border: '9px solid ' + C[i], boxShadow: '0 20px 50px #000a, 0 0 50px ' + C[i] + '66' }, pic[i], g);
      const lb = k.txt(862, 62, L[i][0] + ' ' + span(C[i], L[i][1]), x, 540); gsap.set(lb, { opacity: 1 }); g.appendChild(lb); gsap.set(g, { opacity: 0 });
      lines.push(k.link(svg, 960, 450, x, 540, C[i], at[i] - .15, .35));
      tl.fromTo(g, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(1.8)', immediateRender: false }, at[i]); sfx(at[i], 'pop', .8); k.burst(x, 690, at[i] + .1, 12, 230); nodes.push(g); });
    const s = k.txt(955, 74, span(KG, '매일성경 한 권') + '으로 이어집니다'); k.show(s, b.s + 4.4); sfx(b.s + 4.4, 'bell', .7);
    tl.to(bk, { scale: .88, duration: .3, yoyo: true, repeat: 1, ease: 'sine.inOut' }, b.s + 4.4); k.burst(960, 300, b.s + 4.5, 26, 560);
    lines.forEach(l => tl.to(l, { attr: { 'stroke-width': 16 }, duration: .3, yoyo: true, repeat: 1 }, b.s + 4.4));
    const t0 = T.total - .85; k.hide(s, t0); lines.forEach(l => tl.to(l, { opacity: 0, duration: .15 }, t0));
    nodes.forEach((g, i) => tl.to(g, { x: 960 - X[i], y: -180, scale: .05, opacity: 0, duration: .5, ease: 'power3.in' }, t0 + .05)); tl.to(bk, { y: -180, scale: .1, opacity: 0, duration: .5, ease: 'power3.in' }, t0 + .15); sfx(t0, 'whoosh', .6);
    const orb = k.box(960, 560, 260, 260, { borderRadius: '50%', background: KB, border: '8px solid rgba(255,255,255,.9)', boxSizing: 'border-box', opacity: 0 }); tl.fromTo(orb, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .17, immediateRender: false }, t0 + .65);
  };
  // 하나의 팀: 가족팀 · 친구팀
  BUILDERS.c07w = (tl, T) => { const k = kit(tl, T), a = LN('w07b_01'), b = LN('w07b_02n');
    const orb = k.box(960, 560, 260, 260, { borderRadius: '50%', background: KB, border: '8px solid rgba(255,255,255,.9)', boxSizing: 'border-box' });
    const h = k.txt(130, 66, span('#cfd8ea', '둘째')), h2 = k.txt(220, 150, '하나의 ' + span(KB, '팀')); k.show(h, .15); k.show(h2, .4); sfx(.4, 'bell', .6);
    k.hide(h, b.s - .35); k.hide(h2, b.s - .35);
    const svg = k.sheet(), P = [[0, -130], [-145, 90], [145, 90]], CY = L8 ? 710 : 640;   // v6: 팀 상자를 내려 제목과 띄움
    const TEAM = [{ x: 530, col: PK, name: '가족팀', m: [['유년부', '#fff'], ['엄마', PK], ['아빠', YL]], at: b.s }, { x: 1390, col: BL, name: '친구팀', m: [['친구', BL], ['초등부', PU]], P: [[-130, 0], [130, 0]], at: b.s + 2.25 }];
    const all = [], extra = [];
    tl.to(orb, { x: 530 - 960, y: CY - 520, scale: .2, opacity: 0, duration: .45, ease: 'power3.in' }, b.s - .35); sfx(b.s - .35, 'whoosh', .5);
    TEAM.forEach(tm => { const ring = k.box(tm.x, L8 ? CY - 22 : CY, 600, L8 ? 644 : 600, { borderRadius: L8 ? '56px' : '50%', border: '8px solid ' + tm.col, background: tm.col + '14', boxShadow: '0 0 60px ' + tm.col + '55' }); gsap.set(ring, { opacity: 0 });
      tl.fromTo(ring, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(1.6)', immediateRender: false }, tm.at); k.burst(tm.x, CY, tm.at + .15, 18, 380); extra.push(ring);
      const Q = tm.P || P; if (L8 && !tm.P) {   // v6: 가족팀은 세 사람을 지나는 하나의 원
        const c = k.vec('circle', { cx: tm.x, cy: CY + 27.8, r: 157.8, fill: 'none', stroke: tm.col, 'stroke-width': 9, opacity: 0 }, svg), len = 2 * Math.PI * 157.8; c.style.strokeDasharray = len; tl.set(c, { attr: { opacity: 1 } }, tm.at + .55); tl.fromTo(c, { strokeDashoffset: len }, { strokeDashoffset: 0, duration: .7, ease: 'power2.inOut', immediateRender: false }, tm.at + .55); extra.push(c); }
      Q.forEach(([dx, dy], i) => { if (Q.length == 2 && i || L8 && !tm.P) return; const [ex, ey] = Q[(i + 1) % Q.length]; extra.push(k.link(svg, tm.x + dx, CY + dy, tm.x + ex, CY + ey, tm.col, tm.at + .55 + i * .1, .3)); });
      tm.m.forEach(([n, c], i) => { const x = tm.x + Q[i][0], y = CY + Q[i][1], f = k.face(n, x, y, 105, c); gsap.set(f, { opacity: 0 }); tl.fromTo(f, { opacity: 0, x: tm.x - x, y: CY - y, scale: .2 }, { opacity: 1, x: 0, y: 0, scale: 1, duration: .55, ease: 'back.out(1.6)', immediateRender: false }, tm.at + .15 + i * .2); sfx(tm.at + .15 + i * .2, 'pop', .7); all.push({ f, n, x, y }); });
      const lb = L8 ? k.txt(CY - 386, 65, '<span style="color:' + tm.col + ';background:#0b0f18;padding:0 36px;border-radius:44px">' + tm.name + '</span>', tm.x, 500) : k.txt(948, 80, span(tm.col, tm.name), tm.x, 500); k.show(lb, tm.at + (tm.x < 960 ? 1.5 : .9)); sfx(tm.at + (tm.x < 960 ? 1.5 : .9), 'ding', .7); extra.push(lb); });
    all.forEach(o => svg.parentNode.insertBefore(svg, all[0].f));
    const s1 = k.txt(L8 ? 110 : 160, 100, '부모님과 자녀는 ' + span(PK, '가족팀')), s2 = k.txt(L8 ? 110 : 160, 100, '친구끼리는 ' + span(BL, '친구팀')), s3 = k.txt(L8 ? 90 : 150, L8 ? 112 : 120, '서로에게 ' + span(YL, '힘') + '이 됩니다');
    k.show(s1, b.s); k.hide(s1, b.s + 2.05, .2); k.show(s2, b.s + 2.3); k.hide(s2, b.s + 3.9, .2); k.show(s3, b.s + 4.15); sfx(b.s + 4.15, 'bell', .7);
    all.forEach((o, i) => tl.to(o.f, { y: -30, duration: .25, yoyo: true, repeat: 3, ease: 'sine.out' }, b.s + 4.2 + (i % 3) * .1)); k.burst(960, CY, b.s + 4.3, 30, 780);
    const t0 = T.total - .8; k.hide(s3, t0); extra.forEach(e => tl.to(e, { opacity: 0, duration: .25 }, t0));
    const GO = ['유년부', '엄마', '초등부', '아빠'];   // 다음 장면(도전)의 왼쪽 아래 네 얼굴 자리로
    all.forEach(o => { const i = GO.indexOf(o.n); if (i < 0) { tl.to(o.f, { opacity: 0, scale: .3, duration: .35 }, t0); return; } tl.to(o.f, { x: 270 + i * 105 - o.x, y: 850 - o.y, scale: (i ? 56 : 66) / 105, duration: .6, ease: 'power3.inOut' }, t0 + .1); }); sfx(t0, 'whoosh', .6);
  };
})();
