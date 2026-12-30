// 3막 v2 (2026-12-27 사용자: 지루하지 않고 몰입감 있게, 일곱 가지). scenes.html?s=<장면>&v2=1 일 때만 v1 장면을 대신한다.
// 원칙: 가로선 전환 없이 얼굴 · 원이 다음 장면으로 이어짐, 흐린 빈 도형 없음, 팀 = 파랑 · 가족팀 = 분홍 · 친구팀 = 파랑(1막 v7 과 같음), 선생님 · 교사 표기 없음.
(() => {
  if (!/[?&]v2=1/.test(location.search)) return;
  const F = 'Pretendard, sans-serif', PK = '#ff4fa3', YL = '#ffd25a', MT = '#6fe0b8', BL = '#6aa8ff', OR = '#ff9d4d', PU = '#b49cff', CR = '#fdf8ea';
  const KG = '#22b35e', TB = '#3b7cf0', KP = '#e8458f';
  // v7(2026-12-28 배치 · 여백 여덟 가지). &v7=1
  const V7 = /[?&]v7=1/.test(location.search);
  // v8(2026-12-28 작업 목록): 교단 이름 삭제, 바닥선 위 얼굴 간격, 둘 중 한 팀 확정 시안 7. &v8=1
  const V8 = /[?&]v8=1/.test(location.search), FOOT = 890;
  // v9(2026-12-28): 하나의 팀 시안 10, 친구팀 시안 13, 가족팀 대사에서 「도」 뺌. &v9=1
  const V9 = /[?&]v9=1/.test(location.search);
  // v10(2026-12-30 V5 작업 목록): 함께 걷는 길 오른쪽 청소년을 아빠로, 응원 문자는 들어가서 확인. &v10=1
  const V10 = /[?&]v10=1/.test(location.search);
  const Y7 = { c1617: { 230: 120, 160: 120, 190: 120, 330: 260, 280: 240, 170: 120, 310: 260 }, c18k_1: { 55: 100, 125: 172 }, c18k_2: { 110: 120 }, c18k_3: { 80: 120, 130: 120 }, c18k_4: { 80: 120 }, c18k_5: { 130: 120 }, c18k_6: { 130: 120 }, c20_curve: { 110: 140, 160: 120, 290: 250 } };
  const span = (c, t) => '<span style="color:' + c + '">' + t + '</span>';

  function kit(tl, T) {
    const S = $('#stage'); S.style.overflow = 'hidden';
    const cam = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '960px 540px' }); S.appendChild(cam);
    el('div', '', {}); const glow = el('div', '', { position: 'absolute', left: '210px', top: '-210px', width: '1500px', height: '1500px', borderRadius: '50%', background: 'radial-gradient(circle,rgba(120,150,255,.10),rgba(120,150,255,0) 65%)' }); cam.appendChild(glow);
    tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total / 2 - .02, ease: 'sine.inOut', yoyo: true, repeat: 1, immediateRender: false }, 0);
    const b = brandTag(S, '성경말씀', 'L', 50), c = churchTag(S); gsap.set([b, c], { opacity: 1 }); if (V7 && !V10) Object.assign(c.style, { fontSize: '30px', color: 'rgba(255,255,255,.75)', bottom: '36px' }); if (V8) c.textContent = '잠실새내교회';
    const box = (x, y, w, h, css, html, par) => { const d = el('div', '', Object.assign({ position: 'absolute', left: (x - w / 2) + 'px', top: (y - h / 2) + 'px', width: w + 'px', height: h + 'px', boxSizing: 'border-box' }, css || {}), html || ''); (par || cam).appendChild(d); return d; };
    const txt = (y, fs, html, x, w) => { const d = el('div', '', { position: 'absolute', left: ((x || 960) - (w || 1800) / 2) + 'px', width: (w || 1800) + 'px', top: y + 'px', textAlign: 'center', font: '900 ' + fs + 'px ' + F, color: '#fff', lineHeight: 1.28, letterSpacing: '-2px', opacity: 0, zIndex: 30 }, html); cam.appendChild(d); return d; };
    const show = (e, t, d) => tl.fromTo(e, { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: d || .5, ease: 'power3.out', immediateRender: false }, t);
    const hide = (e, t, d) => tl.to(e, { opacity: 0, duration: d || .25 }, t);
    const line = (y, fs, html, t0, t1) => { const e = txt(V7 && (Y7[window.SCENE] || {})[y] || y, fs, html); show(e, t0); if (t1) hide(e, t1); return e; };
    const pop = (e, t, k, d) => { gsap.set(e, { opacity: 0 }); tl.fromTo(e, { opacity: 0, scale: k == null ? .3 : k }, { opacity: 1, scale: 1, duration: d || .55, ease: 'back.out(1.9)', immediateRender: false }, t); };
    const face = (name, x, y, r, col, par) => box(x, y, 2 * r, 2 * r, { borderRadius: '50%', overflow: 'hidden', background: CR, border: Math.max(5, r * .06) + 'px solid ' + (col || '#fff'), boxShadow: '0 14px 40px rgba(0,0,0,.5)', zIndex: 10 }, '<img src="assets/' + name + '.png" style="width:100%;height:100%;object-fit:cover;display:block' + (V9 && name === '유년부' ? ';transform:scale(1.07)' : '') + '">', par);
    const burst = (x, y, t, n, r) => { for (let k = 0; k < (n || 16); k++) { const a = k / (n || 16) * 6.283 + (k % 3) * .25, d = (r || 190) * (.7 + (k * 53 % 100) / 140), cc = [YL, PK, MT, BL, '#fff'][k % 5];
      const e = box(x, y, 14, 14, { borderRadius: '50%', background: cc, opacity: 0, zIndex: 40 });
      tl.fromTo(e, { opacity: 1, x: Math.cos(a) * d * .4, y: Math.sin(a) * d * .32, scale: 1 }, { x: Math.cos(a) * d, y: Math.sin(a) * d * .8, scale: .2, opacity: 0, duration: .8, ease: 'power2.out', immediateRender: false }, t + .05); } };
    const vec = (tag, attr, par) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.keys(attr).forEach(k => e.setAttribute(k, attr[k])); par.appendChild(e); return e; };
    const sheet = () => { const s = vec('svg', { width: 1920, height: 1080 }, cam); Object.assign(s.style, { position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }); return s; };
    const link = (svg, x1, y1, x2, y2, col, t, d, w) => { const len = Math.hypot(x2 - x1, y2 - y1), l = vec('line', { x1: x1, y1: y1, x2: x2, y2: y2, stroke: col, 'stroke-width': w || 9, 'stroke-linecap': 'round', opacity: 0 }, svg); l.style.strokeDasharray = len; tl.set(l, { attr: { opacity: 1 } }, t); tl.fromTo(l, { strokeDashoffset: len }, { strokeDashoffset: 0, duration: d || .45, ease: 'power2.out', immediateRender: false }, t); return l; };
    const ring = (x, y, r, col, par) => box(x, y, 2 * r, 2 * r, { borderRadius: r >= 250 && /[?&]v6=1/.test(location.search) ? '64px' : '50%', border: '9px solid ' + col, background: col + '1c', zIndex: 2 }, '', par);
    const bubble = (x, y, w, text, bg, col, tail) => box(x, y, w, 104, { borderRadius: tail == 'r' ? '52px 52px 12px 52px' : '52px 52px 52px 12px', background: bg || '#fff', color: col || '#15202e', font: '900 46px/104px ' + F, textAlign: 'center', whiteSpace: 'nowrap', zIndex: 25, boxShadow: '0 14px 36px rgba(0,0,0,.45)' }, text);
    const pill = (x, y, w, text, bg, col) => box(x, y, w, 66, { borderRadius: '33px', background: bg, color: col || '#fff', font: '900 36px/66px ' + F, textAlign: 'center', whiteSpace: 'nowrap', zIndex: 20 }, text);
    const hop = (e, base, t, h, d) => tl.to(e, { keyframes: [{ y: base - (h || 40), duration: (d || .5) / 2, ease: 'power2.out' }, { y: base, duration: (d || .5) / 2, ease: 'power2.in' }] }, t);
    return { S, cam, box, txt, show, hide, line, pop, face, burst, sheet, link, vec, ring, bubble, pill, hop };
  }
  const HEART = col => '<svg viewBox="0 0 100 90" width="100%" height="100%"><path d="M50 86C14 60 4 44 4 28C4 13 15 4 28 4C38 4 46 10 50 19C54 10 62 4 72 4C85 4 96 13 96 28C96 44 86 60 50 86Z" fill="' + col + '"/></svg>';
  if (/^(c1617|c18k_[1-6]|c19k_4|c20_curve|c21x_c|c22_final)$/.test(window.SCENE)) build = (tl, T) => { BUILDERS[window.SCENE](tl, T); $('#stage').style.background = BG_STD; };
  const orbCss = { borderRadius: '50%', background: TB, border: '8px solid rgba(255,255,255,.9)' };

  // 1) 함께 걷는 길 → 멈춤 → 한마디 → 다시 한 걸음
  BUILDERS.c1617 = (tl, T) => { const k = kit(tl, T), L = id => LN(id);
    const a = L('act_3n'), w1 = L('w16_01'), w2 = L('w16_02'), m1 = L('w17_01'), m2 = L('w17_02'), m3 = L('w17_03t'), m4 = L('w17_04'), m5 = L('w17_05');
    const svg = k.sheet(), RY = 800;
    const L8 = /[?&]l80=1/.test(location.search), road = k.box(960, RY + 118, L8 ? 2440 : 1920, 14, { borderRadius: '7px', background: '#2a3446', zIndex: 1 }); tl.fromTo(road, { scaleX: 0 }, { scaleX: 1, duration: .8, ease: 'power2.out', immediateRender: true }, 0);
    const EQ = /[?&]e7=1/.test(location.search), WX = EQ ? [421, 678.5, 960, 1241.5, 1499] : [420, 700, 960, 1220, 1500];   // v7: 틈 같게
    const walk = [['청소년', WX[0], BL], ['엄마', WX[1], PK], ['나', WX[2], YL], ['할머니', WX[3], PU], [V10 ? '아빠' : '친구', WX[4], MT]];
    const fs = walk.map(([n, x, c], i) => { const f = k.face(n, x, V8 ? FOOT - (i == 2 ? 120 : 96) : RY, i == 2 ? 120 : 96, c); tl.fromTo(f, { x: -1700, rotation: -360 }, { x: 0, rotation: 0, duration: 1.0, ease: 'power2.out', immediateRender: true }, .1 + (4 - i) * .14); sfx(.3 + (4 - i) * .14, 'tick', 1.2); return f; });
    for (let t = 1.6, n = 0; t < w1.s - .5; t += .42, n++) fs.forEach((f, i) => { if ((i + n) % 2 == 0) k.hop(f, 0, t, 34, .4); });
    k.line(250, 170, span(PK, '함께') + ' 걷는 길', a.s, w1.s - .3); sfx(a.s, 'bell', .6);
    // 혼자 → 함께
    const others = fs.filter((_, i) => i != 2);
    others.forEach((f, i) => tl.to(f, { y: 330, opacity: 0, duration: .45, ease: 'power2.in' }, w1.s - .2 + i * .05)); tl.to(fs[2], { y: -90, scale: 1.3, duration: .5, ease: 'back.out(1.6)' }, w1.s - .1); sfx(w1.s - .1, 'whoosh', .5);
    k.line(230, 100, '시작은 ' + span(YL, '혼자서도') + ' 할 수 있어요', w1.s, w2.s - .2);
    [w1.s + .55, w1.s + 1.3].forEach(t => k.hop(fs[2], -90, t, 45, .5));
    tl.to(fs[2], { y: 0, scale: 1, duration: .5, ease: 'power3.inOut' }, w2.s - .1);
    others.forEach((f, i) => { tl.to(f, { y: 0, opacity: 1, duration: .5, ease: 'back.out(2)' }, w2.s + .1 + i * .14); sfx(w2.s + .1 + i * .14, 'pop', .6); });
    const links = walk.slice(0, 4).map(([n, x], i) => k.link(svg, x, RY, walk[i + 1][1], RY, PK, w2.s + .8 + i * .1, .25));
    k.line(230, 110, '끝까지는, ' + span(PK, '함께') + '여야 해요', w2.s, w2.s + 2.4);
    // 말 없는 구간: 요일 칸이 하루씩 채워지며 함께 걷기
    const DAY = ['일', '월', '화', '수', '목', '금', '토'], DX = i => 960 + (i - 3) * 190;
    const tiles = DAY.map((d, i) => { const e = k.box(DX(i), 420, 160, 160, { borderRadius: '30px', background: '#1d2532', border: '5px solid #3a465a', color: '#aab4c8', font: '900 70px/150px ' + F, textAlign: 'center' }, d); k.pop(e, 10.2 + i * .07); return e; });
    [0, 1, 2, 3].forEach(i => { const t = 11.0 + i * .75; tl.to(tiles[i], { backgroundColor: KG, borderColor: KG, color: '#fff', duration: .2 }, t); tl.fromTo(tiles[i], { rotationY: 0 }, { rotationY: 360, duration: .45, immediateRender: false }, t); sfx(t, 'ding', .5 + i * .1); fs.forEach((f, j) => k.hop(f, 0, t + j * .04, 46, .5)); });
    k.line(160, 90, '하루 또 하루, ' + span(MT, '같이 걸어요'), 10.4, m1.s - .25);
    // 바쁜 날 · 지친 날 · 놓친 날: 카드가 말에 맞춰 떨어짐
    tl.to(tiles, { opacity: 0, y: -80, duration: .3, stagger: .03 }, m1.s - .45); links.forEach(l => tl.to(l, { opacity: 0, duration: .3 }, m1.s - .4));
    others.forEach(f => tl.to(f, { y: 340, opacity: 0, duration: .4 }, m1.s - .45)); tl.to(fs[2], { x: 0, duration: .4 }, m1.s - .45);
    const pics = [
      '<svg viewBox="0 0 100 100" width="180" height="180"><circle cx="50" cy="52" r="40" fill="#fff"/><path d="M50 28V52L68 62" stroke="#15202e" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="50" cy="52" r="40" stroke="#ff9d4d" stroke-width="7" fill="none"/></svg>',
      '<svg viewBox="0 0 100 100" width="180" height="180"><rect x="12" y="30" width="68" height="40" rx="9" fill="none" stroke="#fff" stroke-width="7"/><rect x="84" y="42" width="8" height="16" rx="3" fill="#fff"/><rect x="21" y="39" width="13" height="22" rx="3" fill="#ff4fa3"/></svg>',
      '<svg viewBox="0 0 100 100" width="180" height="180"><path d="M26 66C8 66 8 40 28 40C30 20 62 18 68 38C92 36 94 66 72 66Z" fill="#cfd8ea"/><circle cx="34" cy="82" r="5" fill="#6aa8ff"/><circle cx="52" cy="88" r="5" fill="#6aa8ff"/><circle cx="70" cy="82" r="5" fill="#6aa8ff"/></svg>'];
    const cards = [['바쁜 날', OR], ['지친 날', PK], ['놓친 날', BL]].map(([n, c], i) => { const t = m1.s + i * .95, e = k.box(450 + i * 510, 390, 420, 420, { borderRadius: '46px', background: '#131c2b', border: '7px solid ' + c, textAlign: 'center', paddingTop: '40px' }, pics[i] + '<div style="font:900 74px/1.5 ' + F + ';color:#fff">' + n + '</div>'); gsap.set(e, { opacity: 0 });
      tl.fromTo(e, { opacity: 1, y: -700, rotation: (i - 1) * 25 }, { y: 0, rotation: (i - 1) * 4, duration: .5, ease: 'bounce.out', immediateRender: false }, t - .1); sfx(t + .25, 'stamp', .7); tl.to(k.cam, { y: 12, duration: .06, yoyo: true, repeat: 3 }, t + .25); return e; });
    const sl = k.face('나_졸음', 960, V8 ? FOOT - 120 : RY, 120, YL); gsap.set(sl, { opacity: 0 }); tl.set(sl, { opacity: 1 }, m1.s + 1.0); tl.set(fs[2], { opacity: 0 }, m1.s + 1.0); tl.to(sl, { rotation: -9, duration: .6, yoyo: true, repeat: 5, ease: 'sine.inOut' }, m1.s + 1.0);
    // 하루 건너뛰면 길이 끊김
    if (V7) tl.to(cards, { opacity: 0, duration: .2 }, m2.s - .3); cards.forEach((e, i) => tl.to(e, { y: -700, rotation: (i - 1) * 40, duration: .45, ease: 'power3.in' }, m2.s - .35 + i * .05)); sfx(m2.s - .35, 'whoosh', .6);
    tl.to(road, { opacity: 0, duration: .15 }, m2.s - .1);
    const segs = [...Array(8)].map((_, i) => { const e = k.box(120 + i * 240, RY + 118, 220, 14, { borderRadius: '7px', background: '#8290a8', zIndex: 1 }); gsap.set(e, { opacity: 0 }); tl.set(e, { opacity: 1 }, m2.s - .1); return e; });
    if (L8) [-1, 8].forEach(i => { const e = k.box(120 + i * 240, RY + 118, 220, 14, { borderRadius: '7px', background: '#8290a8', zIndex: 1 }); gsap.set(e, { opacity: 0 }); tl.set(e, { opacity: 1 }, m2.s - .1); segs.push(e); });   // 80% 배치: 길이 화면 끝까지
    const gap = segs[5]; tl.to(gap, { y: 220, rotation: 38, opacity: 0, duration: .7, ease: 'power2.in' }, m2.s + .9); sfx(m2.s + 1.0, 'stamp', 1); tl.to(k.cam, { x: 16, duration: .05, yoyo: true, repeat: 7 }, m2.s + 1.55);
    k.line(190, 100, '하루만 건너뛰어도,', m2.s, m3.s - .2); const br = k.line(330, 140, '길이 ' + span(PK, '끊긴 것') + ' 같아요', m2.s + .9, m3.s - .2);
    const lab = k.pill(1320, V8 ? 975 : V7 ? 955 : RY + 205, 300, '하루 멈춤', PK); k.pop(lab, m2.s + 1.5); k.hide(lab, m4.s - .3);
    // 누구나 그래요
    const who = [['청소년', 330, 530], ['아빠', 650, 495], ['청년', 1270, 495], ['초등부', 1590, 530]].map(([n, x, y], i) => { const f = k.face(n, x, y, 100, [BL, OR, MT, YL][i]); k.pop(f, m3.s + i * .12); sfx(m3.s + i * .12, 'pop', .5); tl.to(f, { rotation: i % 2 ? 12 : -12, duration: .4, yoyo: true, repeat: 3 }, m3.s + .4); tl.to(f, { y: -500, opacity: 0, duration: .4, ease: 'power3.in' }, m4.s - .35 + i * .04); return f; });
    k.line(160, 150, span(YL, '누구나') + ' 그래요', m3.s, m4.s - .3);
    // 곁에서 건네는 한마디
    const mom = k.face('엄마', 420, V8 ? FOOT - 100 : RY, 100, PK); gsap.set(mom, { opacity: 0 }); tl.fromTo(mom, { opacity: 1, x: -700 }, { x: 0, duration: .8, ease: 'back.out(1.4)', immediateRender: false }, m4.s - .1); sfx(m4.s - .1, 'whoosh', .5);
    k.line(160, 90, '그럴 때 필요한 건,', m4.s, m5.s - .25); k.line(280, 130, '곁에서 건네는 ' + span(PK, '한마디'), m4.s + 1.1, m5.s - .25);
    const bb = k.bubble(520, 620, 640, '오늘도 같이 읽어요', '#fff', '#15202e'); k.pop(bb, m4.s + .9, .2); sfx(m4.s + .9, 'pop', 1);
    tl.to(bb, { x: 440, y: 40, scale: .3, opacity: 0, duration: .55, ease: 'power3.in' }, m5.s - .5); k.burst(960, RY, m5.s, 24, 380); sfx(m5.s, 'bell', .8);
    // 다시 한 걸음
    tl.set(fs[2], { opacity: 1 }, m5.s); tl.set(sl, { opacity: 0 }, m5.s); tl.set(gap, { y: 220, rotation: 38 }, m5.s); tl.to(gap, { y: 0, rotation: 0, opacity: 1, backgroundColor: KG, duration: .5, ease: 'back.out(2)' }, m5.s + .9); sfx(m5.s + .9, 'ding', .8); k.hop(fs[2], 0, m5.s + .2, 90, .6);
    k.line(170, 110, '멈춰도 ' + span(MT, '괜찮아요'), m5.s, T.total - 1.0); k.line(310, 150, '다시 ' + span(YL, '한 걸음'), m5.s + 1.6, T.total - 1.0);
    if (/[?&]st=1/.test(location.search)) [1, 2, 3].forEach(n => { const t = m5.s + 1.45 + (n - 1) * .55; tl.to([fs[2], mom], { x: i => (i ? 400 : 260) * n / 3, duration: .42, ease: 'power1.inOut' }, t); k.hop(fs[2], 0, t, 70, .42); k.hop(mom, 0, t + .05, 40, .38); sfx(t + .4, 'tick', 1.2); });
    else { tl.to([fs[2], mom], { x: i => i ? 400 : 260, duration: .7, ease: 'power1.inOut' }, m5.s + 1.6); k.hop(fs[2], 0, m5.s + 1.6, 100, .7); }
    const t0 = T.total - .85; segs.forEach(e => tl.to(e, { opacity: 0, duration: .25 }, t0));
    tl.to(fs[2], { x: 0, y: 560 - (V8 ? FOOT - 120 : RY), scale: .4, opacity: 0, duration: .55, ease: 'power3.in' }, t0); tl.to(mom, { x: 540, y: 560 - (V8 ? FOOT - 100 : RY), scale: .4, opacity: 0, duration: .55, ease: 'power3.in' }, t0); sfx(t0, 'whoosh', .6);
    const orb = k.box(960, 560, 260, 260, orbCss); if (/[?&]v6=1/.test(location.search)) orb.style.borderRadius = '48px'; k.pop(orb, t0 + .45, .2, .35);
  };

  // 2) 하나의 팀 → 두 갈래
  BUILDERS.c18k_1 = (tl, T) => { const k = kit(tl, T), a = LN('w18u_01');
    const V6 = /[?&]v6=1/.test(location.search); const orb = k.box(960, 560, 260, 260, orbCss); if (V6) orb.style.borderRadius = '48px';
    const CY1 = V7 ? RY2 + 20 : RY2; const ring = k.ring(960, CY1, 330, TB); gsap.set(ring, { opacity: 0 }); tl.fromTo(ring, { opacity: 1, scale: .4 }, { scale: 1, duration: .6, ease: 'back.out(1.5)', immediateRender: false }, .25); tl.to(orb, { scale: 2.4, opacity: 0, duration: .4 }, .25); sfx(.25, 'whoosh', .6);
    const fc = ['나', '엄마', '청년', '아빠', '친구', '유년부'].map((n, i) => { const f = k.face(n, 960, CY1, 92, [YL, PK, BL, OR, MT, PU][i]); gsap.set(f, { opacity: 0 }); const q = i / 6 * 6.283 - 1.571, o = { a: 0 };
      tl.set(f, { opacity: 1 }, .4 + i * .09); tl.to(o, { a: 1, duration: T.total - 1.2 - i * .02, ease: 'none', onUpdate: () => { const r = (V6 ? 205 : 240) * Math.min(1, o.a * 5); gsap.set(f, { x: Math.cos(q + o.a * 3) * r, y: Math.sin(q + o.a * 3) * r }); } }, .4 + i * .09); sfx(.4 + i * .09, 'pop', .4); return f; });
    k.line(55, 52, span('#cfd8ea', '이제 소개해 드릴게요'), a.s - .1, T.total - .7); const h = k.line(125, 110, '하나의 ' + span(TB, '팀'), a.s + .4, T.total - .6); sfx(a.s + .4, 'bell', .6);
    const t0 = T.total - .7; fc.forEach(f => tl.to(f, { opacity: 0, duration: .2 }, t0));
    const r2 = k.ring(960, CY1, 330, KP); gsap.set(r2, { opacity: 0 }); tl.set(r2, { opacity: 1 }, t0); if (V7) tl.to([ring, r2], { y: -20, duration: .4 }, t0 + .08); tl.to(ring, { x: V6 ? 400 : -400, scale: .84, duration: .55, ease: 'power3.inOut' }, t0 + .08); tl.to(r2, { x: V6 ? -400 : 400, scale: .84, duration: .55, ease: 'power3.inOut' }, t0 + .08); sfx(t0, 'whoosh', .6);
  };
  const RL = 560, RR = 1360, RY2 = 640, RR0 = 277;
  BUILDERS.c18k_2 = (tl, T) => { const k = kit(tl, T), a = LN('w18u_02');
    const fr = k.ring(RL, RY2, RR0, TB), fam = k.ring(RR, RY2, RR0, KP);
    const F1 = [['친구', RL - 120], ['청년', RL + 120]].map(([n, x], i) => k.face(n, x, RY2, 105, TB));
    const F2 = [['유년부', RR, RY2 - 110], ['엄마', RR - 130, RY2 + 90], ['아빠', RR + 130, RY2 + 90]].map(([n, x, y]) => k.face(n, x, y, 100, KP));
    F1.forEach((f, i) => { gsap.set(f, { opacity: 0 }); tl.fromTo(f, { opacity: 1, x: -800 }, { x: 0, duration: .6, ease: 'back.out(1.4)', immediateRender: false }, .2 + i * .15); sfx(.2 + i * .15, 'pop', .6); });
    F2.forEach((f, i) => { gsap.set(f, { opacity: 0 }); tl.fromTo(f, { opacity: 1, x: 800 }, { x: 0, duration: .6, ease: 'back.out(1.4)', immediateRender: false }, .6 + i * .15); sfx(.6 + i * .15, 'pop', .6); });
    k.line(160, 110, '하나의 ' + span(TB, '팀') + '은 두 가지', a.s - .1, T.total - .7);
    const n1 = k.txt(935, 76, span(TB, '친구팀'), RL, 500), n2 = k.txt(935, 76, span(KP, '가족팀'), RR, 500); k.show(n1, a.s + 2.2); k.show(n2, a.s + 3.0); sfx(a.s + 2.2, 'ding', .6); sfx(a.s + 3.0, 'ding', .6);
    const t0 = T.total - .7; k.hide(n1, t0); k.hide(n2, t0); [fam, ...F2].forEach(e => tl.to(e, { x: 900, duration: .5, ease: 'power3.in' }, t0)); F1.forEach((f, i) => tl.to(f, { x: i ? 1120 - (RL + 120) : 800 - (RL - 120), y: 610 - RY2, scale: 140 / 105, duration: .55, ease: 'power3.inOut' }, t0 + .1)); F1.forEach((f, i) => k.hop(f, 0, 2.2 + i * .15, 40)); F2.forEach((f, i) => k.hop(f, 0, 3.0 + i * .15, 40)); tl.to(fr, { x: 960 - RL, scale: 330 / RR0, duration: .55, ease: 'power3.inOut' }, t0 + .1); sfx(t0, 'whoosh', .6);
  };
  BUILDERS.c18k_3 = (tl, T) => { const k = kit(tl, T), a = LN('w18t_03');
    const fr = k.ring(960, RY2, 330, TB);
    const A = k.face('친구', 800, 610, 140, TB), B = k.face('청년', 1120, 610, 140, TB);
    tl.to(A, { x: -90, rotation: -25, duration: .55, ease: 'power2.out' }, .2); tl.to(B, { x: 90, rotation: 25, duration: .55, ease: 'power2.out' }, .2); tl.to([A, B], { x: 0, rotation: 0, duration: .25, ease: 'power3.in' }, .75);
    k.burst(960, 610, 1.0, 22, 420); sfx(1.0, 'stamp', .8); tl.to(fr, { scale: 1.06, duration: .12, yoyo: true, repeat: 1 }, 1.0); tl.to(A, { x: -26, duration: .15, yoyo: true, repeat: 1 }, 1.0); tl.to(B, { x: 26, duration: .15, yoyo: true, repeat: 1 }, 1.0);
    const h = k.line(80, 110, span(TB, '친구팀'), a.s - .1, T.total - .6);
    const p1 = k.pill(800, 790, 210, '청년부', OR), p2 = k.pill(1120, 790, 210, '청년부', OR), same = k.pill(960, 885, 340, '같은 부서', KG);
    k.pop(p1, a.s + 1.6); k.pop(p2, a.s + 1.8); k.pop(same, a.s + 2.2); sfx(a.s + 1.6, 'pop'); sfx(a.s + 2.2, 'ding', .7);
    const heart = k.box(960, 610, 90, 80, { zIndex: 15 }, HEART(KP)); k.pop(heart, a.s + 3.4); tl.to(heart, { scale: 1.35, duration: .3, yoyo: true, repeat: 5 }, a.s + 3.9); sfx(a.s + 3.4, 'bell', .7);
    const s2 = k.line(222, 60, '둘이서 ' + span(YL, '하나의 팀'), a.s + 3.4, T.total - .6); k.hop(A, 0, a.s + 3.6, 40); k.hop(B, 0, a.s + 3.75, 40);
    const t0 = T.total - .65; [p1, p2, same, heart].forEach(e => tl.to(e, { opacity: 0, duration: .2 }, t0)); tl.to(A, { x: -1100, duration: .45, ease: 'power3.in' }, t0 + .1); tl.to(B, { x: 1100, duration: .45, ease: 'power3.in' }, t0 + .1); tl.to(fr, { borderColor: KP, backgroundColor: KP + '1c', duration: .45 }, t0 + .1); sfx(t0, 'whoosh', .6);
  };
  BUILDERS.c18k_4 = (tl, T) => { const k = kit(tl, T), a = LN('w18t_04');
    const fr = k.ring(960, RY2, 330, KP);
    const svg = k.sheet(), house = k.vec('path', { d: V7 ? 'M460 660 L960 370 L1460 660 L1460 990 L460 990 Z' : 'M460 640 L960 340 L1460 640 L1460 990 L460 990 Z', fill: KP + '1c', stroke: KP, 'stroke-width': 14, 'stroke-linejoin': 'round' }, svg);
    const len = 3300; house.style.strokeDasharray = len; tl.fromTo(house, { strokeDashoffset: len, fillOpacity: 0 }, { strokeDashoffset: 0, fillOpacity: 1, duration: 1.0, ease: 'power2.inOut', immediateRender: true }, .15); tl.to(fr, { scale: /[?&]v6=1/.test(location.search) ? 1 : 1.4, opacity: 0, duration: .5 }, .15); sfx(.15, 'whoosh', .6);
    const y1 = V7 ? 680 : 710, y2 = V7 ? 860 : 890, P = [['엄마', 800, y1, '장년부', OR], ['유년부', 1120, y1, '유년부', '#b98a00'], ['아빠', 800, y2, '장년부', OR], ['할머니', 1120, y2, '장년부', OR]];
    const fs = P.map(([n, x, y], i) => { const f = k.face(n, x, y, 82, KP); gsap.set(f, { opacity: 0 }); const t = .25 + i * .3; if (/[?&]v6=1/.test(location.search)) k.pop(f, t); else tl.fromTo(f, { opacity: 1, y: -900 }, { y: 0, duration: .5, ease: 'bounce.out', immediateRender: false }, t); sfx(t + .25, 'stamp', .5); return f; });
    const h = k.line(80, 110, (/[?&]v6=1/.test(location.search) ? '먼저 ' : '') + span(KP, '가족팀'), a.s - .1, T.total - .65); const h2 = k.txt(560, 62, V9 ? '부서가 ' + span(YL, '서로 달라요') : '부서가 달라도 ' + span(YL, '괜찮아요')); h2.style.top = V7 ? '262px' : '228px'; k.show(h2, a.s + 2.6); sfx(a.s + 2.6, 'bell', .7); k.hide(h2, T.total - .65);
    const pl = P.map(([n, x, y, d, c], i) => { const p = k.pill(x + (x < 960 ? -1 : 1) * (V7 ? 198 : 162), y, V7 ? 188 : 150, d, c); p.style.fontSize = V7 ? '42px' : '32px'; k.pop(p, a.s + 2.7 + i * .12); sfx(a.s + 2.7 + i * .12, 'tick', 1.2); return p; });
    [0, 1, 2, 3].forEach(i => k.hop(fs[i], 0, a.s + 3.6 + i * .1, /[?&]v6=1/.test(location.search) ? 12 : 30));
    if (/[?&]v6=1/.test(location.search)) [0, 1, 2, 3].forEach(i => k.hop(fs[i], 0, 2.3 + i * .12, 12));
    const t0 = T.total - .65; pl.forEach(p => tl.to(p, { opacity: 0, duration: .2 }, t0)); tl.to(house, { opacity: 0, duration: .3 }, t0); [fs[2], fs[3]].forEach(f => tl.to(f, { opacity: 0, scale: .3, duration: .3 }, t0));
    tl.to(fs[0], { x: 480 - 800, y: 640 - y1, scale: 125 / 82, duration: .55, ease: 'power3.inOut' }, t0 + .05); tl.to(fs[1], { x: 1440 - 1120, y: 640 - y1, scale: 125 / 82, duration: .55, ease: 'power3.inOut' }, t0 + .05); sfx(t0, 'whoosh', .5);
  };
  BUILDERS.c18k_5 = (tl, T) => { const k = kit(tl, T), a = LN('w18t_05');
    const zl = k.box(480, 650, 620, 640, { borderRadius: '50px', background: BL + '22', border: '7px solid ' + BL }), zr = k.box(1440, 650, 620, 640, { borderRadius: '50px', background: YL + '22', border: '7px solid ' + YL });
    const mom = k.face('엄마', 480, 640, 125, KP), kid = k.face('유년부', 1440, 640, 125, KP);
    tl.fromTo(zl, { opacity: 0, x: -500 }, { opacity: 1, x: 0, duration: .5, ease: 'power3.out', immediateRender: true }, 0); tl.fromTo(zr, { opacity: 0, x: 500 }, { opacity: 1, x: 0, duration: .5, ease: 'power3.out', immediateRender: true }, 0);
    const l1 = k.pill(480, 860, 240, '장년부', OR), l2 = k.pill(1440, 860, 240, '유년부', '#b98a00'); k.pop(l1, a.s + .5); k.pop(l2, a.s + 1.4); sfx(a.s + .5, 'ding', .6); sfx(a.s + 1.4, 'ding', .6); k.hop(mom, 0, a.s + .5, 40); k.hop(kid, 0, a.s + 1.4, 40);
    k.line(130, 100, '예를 들어', a.s - .1, a.s + 2.4);
    const t1 = a.s + 2.5; const ring = k.ring(960, RY2, 330, KP); gsap.set(ring, { opacity: 0 }); tl.to([zl, zr], { scaleX: .2, x: i => i ? -480 : 480, opacity: 0, duration: .55, ease: 'power3.in' }, t1);
    tl.to(mom, { x: 300, duration: .7, ease: 'power3.inOut' }, t1); tl.to(kid, { x: -300, duration: .7, ease: 'power3.inOut' }, t1); tl.fromTo(ring, { opacity: 1, scale: 2 }, { scale: 1, duration: .6, ease: 'power3.out', immediateRender: false }, t1 + .35); sfx(t1, 'whoosh', .6); k.burst(960, RY2, t1 + .7, 24, 480); sfx(t1 + .7, 'bell', .8);
    tl.to(l1, { x: 300, y: 0, duration: .7, ease: 'power3.inOut' }, t1); tl.to(l2, { x: -300, duration: .7, ease: 'power3.inOut' }, t1);
    k.line(130, 110, '한 ' + span(KP, '가족팀') + '이 될 수 있어요', t1 + .5, T.total - .6);
    const t0 = T.total - .6; [l1, l2].forEach(e => tl.to(e, { opacity: 0, duration: .25 }, t0));
  };
  BUILDERS.c18k_6 = (tl, T) => { const k = kit(tl, T), a = LN('w18v_06');
    const ring = k.ring(960, RY2, 330, KP);
    const mom = k.face('엄마', 780, 640, 125, KP), kid = k.face('유년부', 1140, 640, 125, KP);
    const b1 = k.bubble(420, 450, 420, '오늘도 힘내요', PK, '#fff', 'r'), b2 = k.bubble(1500, 450, 320, '같이 가요', TB, '#fff'); k.pop(b1, a.s + 1.6, .2); k.pop(b2, a.s + 2.3, .2); sfx(a.s + 1.6, 'pop'); sfx(a.s + 2.3, 'pop');
    for (let t = .4, n = 0; t < T.total - 1.0; t += .5, n++) k.hop(n % 2 ? kid : mom, 0, t, 30, .46);
    for (let i = 0; i < 9; i++) { const h = k.box(960 + (i % 3 - 1) * 90, 640, 64, 58, { zIndex: 15, opacity: 0 }, HEART([KP, YL, MT][i % 3])); tl.fromTo(h, { opacity: 1, y: 60, scale: .4 }, { opacity: 0, y: -330, scale: 1.1, duration: 1.4, ease: 'power1.out', immediateRender: false }, a.s + 1.2 + i * .42); }
    k.line(130, 100, '서로 ' + span(TB, '지켜보며'), a.s - .1, a.s + 1.5); k.line(130, 100, span(PK, '격려하고'), a.s + 1.7, a.s + 3.0); k.line(130, 120, '함께 ' + span(YL, '걸어가요'), a.s + 3.2, T.total - .65); sfx(a.s + 3.2, 'bell', .7);
    const t0 = T.total - .65; [b1, b2].forEach(e => tl.to(e, { opacity: 0, duration: .2 }, t0)); [mom, kid].forEach(f => tl.to(f, { opacity: 0, scale: .3, duration: .3 }, t0));
    const r2 = k.ring(960, RY2, 330, KP); gsap.set(r2, { opacity: 0 }); tl.set(r2, { opacity: 1 }, t0 + .05); tl.to(r2, { x: RL - 960, scale: RR0 / 330, duration: .5, ease: 'power3.inOut' }, t0 + .1); tl.to(ring, { x: RR - 960, scale: RR0 / 330, borderColor: TB, backgroundColor: TB + '1c', duration: .5, ease: 'power3.inOut' }, t0 + .1); sfx(t0, 'whoosh', .6);
  };
  BUILDERS.c19k_4 = (tl, T) => { const k = kit(tl, T), a = LN('w19_04');
    const fam = k.ring(RL, RY2 + 40, RR0, KP), fr = k.ring(RR, RY2 + 40, RR0, TB); tl.fromTo([fam, fr], { y: -40 }, { y: 0, duration: .3, immediateRender: true }, 0);
    const F1 = [['엄마', RL - 140, RY2 - 40], ['아빠', RL + 140, RY2 - 40], ['유년부', RL, RY2 + 205]].map(([n, x, y], i) => { const f = k.face(n, x, y, 90, KP); k.pop(f, .2 + i * .1); return f; });
    const F2 = [['친구', RR + 115, RY2 + 40]].map(([n, x, y]) => { const f = k.face(n, x, y, 100, TB); k.pop(f, .5); return f; });
    const me = k.face('나', 960, 430, 110, YL); tl.fromTo(me, { scale: 0 }, { scale: 1, duration: .45, ease: 'back.out(2)', immediateRender: true }, .3);
    const n1 = k.txt(975, 70, span(KP, '가족팀'), RL, 500), n2 = k.txt(975, 70, span(TB, '친구팀'), RR, 500); k.show(n1, a.s); k.show(n2, a.s + .7); sfx(a.s, 'ding', .5); sfx(a.s + .7, 'ding', .5);
    k.line(120, 100, '둘 중 ' + span(YL, '한 팀'), a.s + 1.5, T.total - .7); sfx(a.s + 1.5, 'bell', .5);
    [[-400, a.s + .1], [400, a.s + .9], [-400, a.s + 1.7]].forEach(([x, t]) => { tl.to(me, { x: x, y: 20, scale: .72, duration: .55, ease: 'power2.inOut' }, t); sfx(t, 'tick', 1.2); });
    tl.to(me, { x: RR - 115 - 960, y: RY2 + 40 - 430, scale: 100 / 110, duration: .5, ease: 'back.out(1.5)' }, a.s + 2.5); sfx(a.s + 2.9, 'stamp', .9); k.burst(RR, RY2 + 40, a.s + 2.9, 24, 420); tl.to(fr, { scale: 1.08, borderWidth: '18px', duration: .2, yoyo: true, repeat: 3 }, a.s + 2.9);
    const t0 = T.total - .65; k.hide(n1, t0); k.hide(n2, t0); [fam, fr, ...F1, ...F2].forEach(e => tl.to(e, { opacity: 0, scale: .4, duration: .35 }, t0));
    tl.to(me, { x: 0, y: 130, scale: 150 / 110, duration: .55, ease: 'power3.inOut' }, t0 + .05); sfx(t0, 'whoosh', .5);
  };

  // 3) 떠오르는 사람 → 응원 도착 → 다시 한 걸음
  const phoneBody = (k, x, y, w, h) => k.box(x, y, w, h, { borderRadius: '70px', background: '#0f1826', border: '16px solid #3a475e', overflow: 'hidden', zIndex: 8 });
  BUILDERS.c20_curve = (tl, T) => { const k = kit(tl, T), a = LN('w23_01'), b = LN('w23_02'), c = LN('w24_01n'), d = LN('w24_02'), e = LN('w24_03m');
    const me = k.face('엄마', 960, 560, 150, PK);
    const was = k.face('나', 960, 560, 150, YL); tl.to(was, { scaleX: 0, duration: .18, ease: 'power2.in' }, .02); tl.set(was, { opacity: 0 }, .2); gsap.set(me, { scaleX: 0 }); tl.to(me, { scaleX: 1, duration: .18, ease: 'power2.out' }, .2); sfx(.05, 'whoosh', .5);
    // 떠오르는 사람: 생각 풍선 속 얼굴이 빠르게 바뀌다 멈춤
    const th = k.box(1420, 440, 340, 340, { borderRadius: '50%', background: '#fff', zIndex: 6 }), d1 = k.box(1210, 520, 60, 60, { borderRadius: '50%', background: '#fff' }), d2 = k.box(1140, 580, 34, 34, { borderRadius: '50%', background: '#fff' });
    [d2, d1, th].forEach((x, i) => k.pop(x, .3 + i * .18));
    const pool = ['친구', '청소년', '아빠', '할머니', '청년', '나'].map(n => { const f = k.face(n, 1420, 440, 130, '#fff'); gsap.set(f, { opacity: 0 }); return f; });
    for (let i = 0; i < 12; i++) { const t = .9 + i * (.08 + i * .012); pool.forEach((f, j) => tl.set(f, { opacity: j == i % 6 ? 1 : 0 }, t)); sfx(t, 'tick', 1); }
    k.line(120, 100, '지금, ' + span(PK, '떠오르는 사람') + '이 있나요?', a.s - .1, b.s - .25);
    // 그 사람도 기다림
    const sl = k.face('나_졸음', 960, 560, 150, YL); gsap.set(sl, { opacity: 0 });
    pool.slice(0, 5).forEach(f => tl.to(f, { opacity: 0, duration: .15 }, b.s - .5)); tl.to(pool[5], { x: 960 - 1420, y: 560 - 440, scale: 150 / 130, duration: .5, ease: 'power3.inOut' }, b.s - .45); tl.to(me, { x: -760, opacity: 0, duration: .4, ease: 'power3.in' }, b.s - .5); tl.set(pool[5], { opacity: 0 }, b.s + .05); [th, d1, d2].forEach(x => tl.to(x, { opacity: 0, scale: .3, duration: .25 }, b.s - .3)); tl.set(sl, { opacity: 1 }, b.s + .05); tl.to(sl, { y: 30, rotation: -10, duration: .9, yoyo: true, repeat: 3, ease: 'sine.inOut' }, b.s + .1);
    k.line(120, 80, '그 사람도, 누군가의 ' + span(YL, '한마디') + '를', b.s, c.s - .3); k.line(230, 100, '기다리고 있을지 몰라요', b.s + 1.4, c.s - .3);
    const dots = [0, 1, 2].map(i => { const x = k.box(1190 + i * 80, 560, 50, 50, { borderRadius: '50%', background: '#8290a8' }); k.pop(x, b.s + .9 + i * .25); tl.to(x, { y: -34, duration: .3, yoyo: true, repeat: 5 }, b.s + 1.3 + i * .2); return x; });
    // 폰이 울림 (v10: 울리지 않고, 「나」가 들어가서 문자를 확인)
    dots.forEach(x => tl.to(x, { opacity: 0, duration: .2 }, c.s - .35)); tl.to(sl, { x: -560, y: 100, scale: .8, rotation: 0, duration: .55, ease: 'power3.inOut', overwrite: 'auto' }, c.s - .35);
    const ph = phoneBody(k, 1120, V7 ? 665 : 640, 560, V7 ? 710 : 740); gsap.set(ph, { opacity: 0 }); tl.fromTo(ph, { opacity: 1, y: 800 }, { y: 0, duration: .55, ease: 'back.out(1.3)', immediateRender: false }, c.s - .2); sfx(c.s - .2, 'whoosh', .6);
    if (!V10) { tl.to(ph, { rotation: 4, duration: .05, yoyo: true, repeat: 17 }, c.s + .5); sfx(c.s + .5, 'bell', 1); sfx(c.s + .9, 'bell', .8); }
    else {   // 눈을 뜬 「나」가 편지 그림을 눌러 연다
      const up = k.face('나', 960, 560, 150, YL); gsap.set(up, { x: -560, y: 100, scale: .8, opacity: 0 }); tl.to(up, { opacity: 1, duration: .25 }, c.s); tl.set(sl, { opacity: 0 }, c.s + .26); tl.set(up, { opacity: 0 }, d.s + .2);
      const mail = k.box(1120, 640, 260, 190, { borderRadius: '28px', background: PK, zIndex: 20 }, '<svg viewBox="0 0 40 40" width="260" height="190"><rect x="5" y="8" width="30" height="24" rx="4" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M6 11l14 12 14-12" fill="none" stroke="#fff" stroke-width="2.4"/></svg>'); k.pop(mail, c.s + .25, .5);
      const tip = k.box(1180, 700, 90, 90, { borderRadius: '50%', background: 'rgba(255,255,255,.75)', zIndex: 26, opacity: 0 }); tl.fromTo(tip, { opacity: 0, scale: 1.4, y: 60 }, { opacity: 1, scale: 1, y: 0, duration: .35, immediateRender: false }, c.s + .55); tl.to(tip, { scale: .55, duration: .12, yoyo: true, repeat: 1 }, c.s + .9); sfx(c.s + .95, 'tick', 1.6);
      tl.to([mail, tip], { opacity: 0, duration: .2 }, c.s + 1.1); }
    const waves = V7 || V10 ? [] : [0, 1, 2].map(i => { const w = k.box(1120, 640, 640, 640, { borderRadius: '50%', border: '8px solid ' + PK, opacity: 0, zIndex: 4 }); tl.fromTo(w, { opacity: .9, scale: .7 }, { opacity: 0, scale: 1.55, duration: .9, immediateRender: false }, c.s + .5 + i * .4); return w; });
    const av = k.face('엄마', 1120, V7 ? 455 : 430, 80, PK), msg = k.bubble(1120, V7 ? 645 : 620, 470, '오늘도 같이 읽어요', PK, '#fff'), msg2 = k.bubble(1120, V7 ? 775 : 750, 300, '기다릴게', '#fff', '#15202e'); msg.style.fontSize = '40px';
    k.pop(av, c.s + (V10 ? 1.2 : 1.0)); k.pop(msg, c.s + 1.4, .2); k.pop(msg2, c.s + 2.1, .2); sfx(c.s + 1.4, 'pop'); sfx(c.s + 2.1, 'pop');
    k.line(110, 100, V10 ? span(PK, '응원 문자') : '폰이 울리고 ' + span(PK, '응원') + '이 도착합니다', c.s, d.s - .25);
    // 눈이 번쩍
    const wow = k.face('나_번쩍', 960, 560, 150, YL); gsap.set(wow, { opacity: 0 });
    [av, msg, msg2].forEach(x => tl.to(x, { opacity: 0, duration: .25 }, d.s - .3)); tl.to(ph, { y: 900, duration: .45, ease: 'power3.in' }, d.s - .3); tl.set(wow, { opacity: 1 }, d.s + .2); tl.set(sl, { opacity: 0 }, d.s + .2); tl.fromTo(wow, { x: -560, y: 100, scale: .8 }, { x: 0, y: 0, scale: 1.4, duration: .55, ease: 'back.out(2)', immediateRender: false }, d.s + .2); k.burst(960, 560, d.s + .55, 30, 600); tl.to(wow, { scale: 1.52, duration: .28, yoyo: true, repeat: 5 }, d.s + .85); sfx(d.s + .4, 'bell', 1);
    k.line(120, 110, '눈이 ' + span(YL, '번쩍') + ' 뜨이고', d.s, d.s + 2.3); k.line(120, 110, '멈췄던 걸음이 ' + span(MT, '다시'), d.s + 2.5, e.s - .3);
    for (let i = 0; i < 8; i++) { const f = k.box(230 + i * 210, 905 - (i % 2) * 60, 96, 46, {}, '<svg viewBox="0 0 96 46" width="96" height="46"><ellipse cx="62" cy="23" rx="32" ry="20" fill="' + MT + '"/><ellipse cx="14" cy="23" rx="13" ry="14" fill="' + MT + '"/></svg>'); k.pop(f, d.s + 2.5 + i * .2); sfx(d.s + 2.5 + i * .2, 'tick', 1.2); tl.to(f, { opacity: 0, duration: .25 }, e.s - .35); }
    // 멈춘 자리 → 응원 한마디 → 다시 한 걸음
    const X = [420, 960, 1500], Y = [970, 890, 810];
    const st = [['멈춘 자리', '#5b6b86'], ['응원 한마디', KP], ['다시 한 걸음', KG]].map(([n, col], i) => { const s = k.box(X[i], Y[i], 430, 120, { borderRadius: '30px', background: col, color: '#fff', font: '900 56px/120px ' + F, textAlign: 'center' }, n); k.pop(s, e.s - .3 + i * .1); return s; });
    const me3 = k.face('나', X[0], Y[0] - 180, 110, YL); gsap.set(me3, { opacity: 0 });
    tl.to(wow, { x: X[0] - 960, y: Y[0] - 180 - 560, scale: 110 / 150, duration: .45, ease: 'power3.inOut' }, e.s - .35); tl.set(me3, { opacity: 1 }, e.s + .1); tl.set(wow, { opacity: 0 }, e.s + .1);
    [[1, e.s + 1.1], [2, e.s + 2.2]].forEach(([i, t]) => { tl.to(me3, { x: X[i] - X[0], duration: .55, ease: 'power1.inOut' }, t); tl.to(me3, { keyframes: [{ y: Y[i] - Y[0] - 60, duration: .28, ease: 'power2.out' }, { y: Y[i] - Y[0], duration: .27, ease: 'power2.in' }] }, t); tl.to(st[i], { scale: 1.12, duration: .15, yoyo: true, repeat: 1 }, t + .55); sfx(t + .55, 'stamp', .7); });
    k.line(160, 100, '멈춘 자리에서, 응원 한마디에,', e.s, T.total - .7); k.line(290, 140, '다시 ' + span(YL, '한 걸음'), e.s + 2.2, T.total - .7); k.burst(X[2], Y[2] - 180, e.s + 2.8, 24, 380); sfx(e.s + 2.8, 'bell', .7); [3.2, 3.9, 4.6].forEach(d => k.hop(me3, Y[2] - Y[0], e.s + d, 40, .5));
    const t0 = T.total - .65; st.forEach(s => tl.to(s, { opacity: 0, y: 200, duration: .35 }, t0)); tl.to(me3, { x: 960 - X[0], y: 600 - (Y[0] - 180), scale: 130 / 110, duration: .55, ease: 'power3.inOut' }, t0 + .05); sfx(t0, 'whoosh', .5);
  };

  // 4) 가족이 깨어남 → 답장 → 주고받을수록 커짐
  BUILDERS.c21x_c = (tl, T) => { const k = kit(tl, T), a = LN('w25_01'), b = LN('w26_01n'), c = LN('w26_02'), d = LN('w26_03');
    const svg = k.sheet(), me = k.face('나', 960, 600, 130, YL);
    const P = [['엄마', 480, 500, PK], ['아빠', 1440, 500, PK], ['할머니', 960, 920, PK]];
    const fs = [], ls = [];
    P.forEach(([n, x, y, col], i) => { const t = .35 + i * .5, l = k.link(svg, 960, 600, x, y, col, t - .3, .35); const f = k.face(n, x, y, 105, col); k.pop(f, t, .1); sfx(t, 'pop', .9); k.burst(x, y, t + .05, 14, 240); tl.fromTo(f, { rotation: -20 }, { rotation: 0, duration: .5, ease: 'elastic.out(1,.4)', immediateRender: false }, t + .2); fs.push(f); ls.push(l); });
    k.line(120, 90, '한 사람이 ' + span(YL, '깨어나면,'), a.s - .1, b.s - .3); k.line(230, 100, '곁의 ' + span(PK, '가족') + '도 함께 깨어나요', a.s + 1.6, b.s - .3); k.hop(me, 0, a.s, 60);
    // 답장
    const r1 = k.bubble(960, 470, 260, '고마워요', YL, '#2a1d00'); gsap.set(r1, { opacity: 0 }); tl.fromTo(r1, { opacity: 1, x: 0, scale: .4 }, { x: -480, y: 190, scale: 1, duration: .9, ease: 'power2.inOut', immediateRender: false }, b.s + .5); sfx(b.s + .5, 'whoosh', .6); k.hop(fs[0], 0, b.s + 1.4, 50); sfx(b.s + 1.4, 'ding', .8); tl.to(r1, { opacity: 0, duration: .3 }, c.s - .2);
    k.line(120, 100, '받은 응원은, ' + span(MT, '바로 답장'), b.s, c.s - .25);
    // 주고받을수록 커짐
    const seq = [[0, '힘내요', PK], [1, '멋져요', OR], [2, '같이 가요', PU], [0, '최고예요', TB], [1, '응원해요', KG]];
    const way = [[[760, 790], [500, 790]], [[1420, 790], [1160, 790]], [[1170, 800], [1250, 930]], [[760, 790], [500, 790]], [[1420, 790], [1160, 790]]];
    seq.forEach(([j, s, col], i) => { const [p, q] = way[i], t = c.s + i * .42, bb = k.bubble(960, 600, 270, s, col, '#fff'); gsap.set(bb, { opacity: 0 }); const sc = V7 ? 1 + i * .05 : .7 + i * .09;
      tl.fromTo(bb, { opacity: 1, x: p[0] - 960, y: p[1] - 600, scale: sc * .6 }, { x: q[0] - 960, y: q[1] - 600, scale: sc, duration: .5, ease: 'power1.inOut', immediateRender: false }, t); tl.to(bb, { opacity: 0, duration: .15 }, t + .5); sfx(t, 'pop', .6 + i * .1); });
    ls.forEach((l, i) => tl.to(l, { attr: { 'stroke-width': 24 }, duration: 2.0, ease: 'power1.in' }, c.s)); tl.to(me, { scale: 1.18, duration: 2.0 }, c.s); tl.to(me, { scale: 1, duration: .4 }, d.s - .3);
    k.line(120, 110, '응원은 주고받을수록 ' + span(PK, '커져요'), c.s, d.s - .25);
    // 잘하는 사람 · 멈춘 사람
    const glow = k.ring(480, 500, 150, YL); gsap.set(glow, { opacity: 0 }); if (V7) k.burst(480, 500, d.s + .5, 20, 300); else tl.fromTo(glow, { opacity: 1, scale: .7 }, { opacity: 0, scale: 1.8, duration: .8, repeat: 2, immediateRender: false }, d.s + .5); k.hop(fs[0], 0, d.s + .5, V7 ? 60 : 90); k.hop(fs[0], 0, d.s + 1.2, V7 ? 75 : 110); sfx(d.s + .5, 'bell', .8);
    tl.to(fs[1], { rotation: 80, y: 90, duration: .5, ease: 'bounce.out' }, d.s + 1.3); const up = k.bubble(1440, V7 ? 280 : 330, 260, '다시 가요', KG, '#fff'); k.pop(up, d.s + 2.3, .2); tl.to(fs[1], { rotation: 0, y: 0, duration: .5, ease: 'back.out(2.5)' }, d.s + 2.8); sfx(d.s + 2.8, 'ding', .9); k.hop(fs[1], 0, d.s + 3.4, 70); k.burst(1440, 500, d.s + 3.0, 20, 300);
    k.line(120, 90, '잘하는 사람은 ' + span(YL, '더 힘') + '을 얻고', d.s, d.s + 2.0); k.line(120, 90, '멈춘 사람은 ' + span(MT, '다시 일어나요'), d.s + 2.2, T.total - .7);
    [[fs[0], 3.9], [me, 4.3], [fs[1], 4.7], [fs[2], 5.0], [fs[0], 5.3]].forEach(([f, dt]) => k.hop(f, 0, d.s + dt, 55, .5));
    // 가족은 사라지지 않고 다음 장면 자리로 옮겨 감
    const t0 = T.total - .65; k.hide(up, t0); ls.forEach(l => tl.to(l, { opacity: 0, duration: .2 }, t0)); [[620, 460], [450, 650], [620, 800]].forEach(([x, y], i) => tl.to(fs[i], { x: x - P[i][1], y: y - P[i][2], scale: 88 / 105, duration: .55, ease: 'power3.inOut' }, t0 + .05)); tl.to(me, { y: 20, duration: .5 }, t0 + .05); sfx(t0, 'whoosh', .6);
  };

  // 5) 번져 가는 응원 → 모두 함께 → 제목
  BUILDERS.c22_final = (tl, T) => { const k = kit(tl, T), a = LN('w27_02'), b = LN('w27_03'), c = LN('w28_01');
    const CY = 620, me = k.face('나', 960, CY, 130, YL);
    const ALL = [['엄마', 0, PK], ['아빠', 0, PK], ['할머니', 0, PK], ['친구', 1, TB], ['청년', 1, TB], ['청소년', 1, TB], ['초등부', 2, YL], ['유년부', 2, MT], ['유치부', 2, OR], ['유아부', 2, PU], ['영아부', 2, PK]];
    const D7 = /[?&]d7=1/.test(location.search); if (D7) ALL.splice(ALL.findIndex(x => x[0] == '친구'), 1);   // v7: 친구 그림은 청소년과 같아서 뺌
    const pos = []; [0, 1, 2].forEach(g => { const list = ALL.filter(x => x[1] == g); list.forEach((x, i) => { if (g < 2) { const q = (g ? -.5 : 2.6) + i * .5; pos.push([960 + Math.cos(q) * 330, CY + Math.sin(q) * 270]); } else pos.push([250 + i * 355, 925]); }); });
    [0, 1].forEach(g => { pos[g * 3] = [g ? 1300 : 620, CY - 160]; pos[g * 3 + 1] = [g ? 1470 : 450, CY + 30]; pos[g * 3 + 2] = [g ? 1300 : 620, CY + 180]; });
    if (D7) { pos[3] = [1340, CY - 90]; pos[4] = [1340, CY + 110]; pos.splice(5, 1); }
    [0, 1, 2, 3, 4].forEach(i => { pos[(D7 ? 5 : 6) + i] = i < 2 ? [190 + i * 40, i ? 920 : 380] : i < 3 ? [960, 930] : [1730 + (i - 3) * -40, i == 3 ? 380 : 920]; });
    const wave = (t, r, col) => { if (V7) { sfx(t, 'swell', .35); return; } const w = k.box(960, CY, 2 * r, 2 * r, { borderRadius: '50%', border: '10px solid ' + col, opacity: 0, zIndex: 3 }); tl.fromTo(w, { opacity: 1, scale: .2 }, { opacity: 0, scale: 1.1, duration: 1.0, ease: 'power2.out', immediateRender: false }, t); sfx(t, 'swell', .35); };
    const svg = k.sheet(); const at = [a.s + 1.4, a.s + 2.6, a.s + 3.8]; wave(a.s + .2, 260, YL); wave(at[0], 420, PK); wave(at[1], 620, TB); wave(at[2], 960, MT);
    const fs = ALL.map(([n, g, col], i) => { const [x, y] = pos[i], f = k.face(n, x, y, g < 2 ? 88 : 82, col); gsap.set(f, { opacity: g ? 0 : 1 }); const t = at[g] + (i % 5) * .1; const LM = +(new URLSearchParams(location.search).get('ln') || 0);   // v7 시안: 1 선이 얼굴을 따라감, 2 얼굴 먼저, 3 선 먼저 천천히
      const l = k.link(svg, 960, CY, x, y, col, !g || !LM ? t - .15 : LM == 1 ? t : LM == 2 ? t + .5 : t - .55, !g || !LM ? .3 : LM == 2 ? .35 : .55, 7);
      if (g && LM == 1) { l.style.strokeDasharray = 'none'; me.style.zIndex = 30; tl.fromTo(l, { attr: { x2: 960, y2: CY } }, { attr: { x2: x, y2: y }, duration: 1.15, ease: 'power2.inOut', immediateRender: false }, t); }   // 시안 1: 천천히, 새 얼굴은 가운데 얼굴 뒤에서
      tl.to(l, { opacity: 0, duration: .5 }, b.s + .2);
      if (LM == 1) { me.style.zIndex = 30; f.style.zIndex = g == 2 ? 20 : g ? 22 : 25; }
      if (g && LM == 3) tl.fromTo(f, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(2)', immediateRender: false }, t); else if (g) tl.fromTo(f, { opacity: 1, x: 960 - x, y: CY - y, scale: .2 }, { x: 0, y: 0, scale: 1, duration: /[?&]ln=1/.test(location.search) ? 1.15 : .55, ease: /[?&]ln=1/.test(location.search) ? 'power2.inOut' : 'back.out(1.5)', immediateRender: false }, t); else { k.hop(f, 0, .3 + i * .12, 45); k.hop(f, 0, t, 60); } sfx(t, 'pop', .5); return f; });
    k.line(110, 80, '한 사람에게 간 ' + span(YL, '응원') + '이', a.s - .1, b.s - .25);
    const who = [['가족에게,', PK, at[0]], ['친구에게,', TB, at[1]], ['우리 모임 전체로', MT, at[2]]];
    who.forEach(([s, col, t], i) => k.line(210, 120, span(col, s), t, i < 2 ? who[i + 1][2] - .35 : b.s - .25));
    // 길이 넓어짐: 모두 두 줄로 걸어 들어옴
    const edges = [575, 900].map(y => { const e = k.box(960, 700, 1920, 12, { borderRadius: '6px', background: MT, zIndex: 1 }); gsap.set(e, { opacity: 0 }); tl.fromTo(e, { opacity: .8, y: 0, scaleX: .1 }, { y: y - 700, scaleX: 1, duration: 1.4, ease: 'power2.out', immediateRender: false }, b.s); return e; });
    const NAMES = ['영아부', '유아부', '유치부', '유년부', '초등부', '청소년', '청년', '장년부'], WHO = ['영아부', '유아부', '유치부', '유년부', '초등부', '청소년', '청년', '아빠'];
    const ORDER = WHO.map(n => ALL.findIndex(x => x[0] == n)), XX = i => 225 + i * 210, rest = [...Array(ALL.length).keys()].filter(i => !ORDER.includes(i)).concat([-1]);
    ORDER.forEach((j, i) => tl.to(fs[j], { x: XX(i) - pos[j][0], y: 700 - pos[j][1], duration: .8, ease: 'power2.inOut' }, b.s + i * .09));
    rest.forEach((j, i) => { const f = j < 0 ? me : fs[j], p = j < 0 ? [960, CY] : pos[j]; tl.to(f, { x: (D7 ? 640 : 480) + i * 320 - p[0], y: 440 - p[1], scale: j < 0 ? .7 : 1, duration: .8, ease: 'power2.inOut' }, b.s + i * .06); });
    const FEW = +(new URLSearchParams(location.search).get('few') || 0);   // v7 시안: 혼잡 줄이기. 1 윗줄과 초록 선 없앰, 3 아래 길 선만 남김
    if (FEW) { edges.forEach((e, i) => { if (FEW == 1 || i == 0) e.style.visibility = 'hidden'; }); rest.forEach(j => tl.to(j < 0 ? me : fs[j], { opacity: 0, duration: .35 }, b.s)); }
    k.line(130, 100, '함께 걷는 길은, ' + span(MT, '넓어집니다'), b.s, c.s - .25); sfx(b.s, 'whoosh', .6);
    // 영아부부터 장년부까지: 차례로 켜짐
    const me4 = [me].concat(rest.filter(j => j >= 0).map(j => fs[j]));
    const lbs = NAMES.map((n, i) => { const t = c.s + i * .24, j = ORDER[i], x = XX(i); const p = k.pill(x, 830, 190, n, [KP, OR, '#b98a00', KG, '#13867a', TB, '#6a58d6', '#8a5a2b'][i]); if (V7) p.style.fontSize = '42px'; k.pop(p, t); tl.to(fs[j], { keyframes: [{ y: 700 - pos[j][1] - 70, scale: 1.15, duration: .18 }, { y: 700 - pos[j][1], scale: 1, duration: .2 }] }, t); sfx(t, 'ding', .35 + i * .05); return p; });
    k.line(130, 100, '영아부부터 ' + span(YL, '장년부까지'), c.s, c.e + .2); k.line(250, 76, span('#cfd8ea', '누구나 함께할 수 있어요'), c.s + 2.0, c.e + .2);
    [2.3, 3.2].forEach(dt => ORDER.forEach((j, i) => k.hop(fs[j], 700 - pos[j][1], c.s + dt + i * .07, 36, .4)));
    // 마지막: 제목 둘레에 모두
    const t1 = c.e + .35; lbs.forEach(p => tl.to(p, { opacity: 0, duration: .25 }, t1)); if (FEW) rest.forEach(j => tl.to(j < 0 ? me : fs[j], { opacity: 1, duration: .35 }, t1 + .2));
    const final = [me, ...fs]; const RING = final.map((_, i) => { const top = i < 6; const n = 6; return [185 + (i % n) * 310 + (D7 && !top ? 155 : 0), top ? (V7 ? 242 : 210) : 895]; });
    final.forEach((f, i) => { const base = i == 0 ? [960, CY] : pos[i - 1]; tl.to(f, { x: RING[i][0] - base[0], y: RING[i][1] - base[1], scale: i == 0 ? .65 : 1, duration: .8, ease: 'power3.inOut' }, t1 + (i % 6) * .04); }); tl.to(edges, { opacity: 0, duration: .3 }, t1); sfx(t1, 'whoosh', .6);
    const title = k.txt(400, 180, span(PK, '함께') + ' 걷는 길'), sub = k.txt(660, 70, '도전' + span(KG, '!') + span(TB, '!') + span(KP, '!') + '성경말씀'); k.show(title, t1 + .5); k.show(sub, t1 + 1.0); sfx(t1 + .5, 'bell', .9); k.burst(960, 540, t1 + .8, 34, 800);
    final.forEach((f, i) => { const base = i == 0 ? [960, CY] : pos[i - 1]; k.hop(f, RING[i][1] - base[1], t1 + 1.7 + (i % 6) * .12, 26); });
    tl.to(k.cam, { opacity: 0, duration: .6 }, T.total - .6);
  };

  // v3(2026-12-28 사용자 확정 시안 3): 사각 틀 안에 원 아바타 둘, 선으로 잇고 가운데 「가족팀」 명판. 하트 없음. &v3=1
  if (!/[?&]v3=1/.test(location.search)) return;
  const famSet = k => {
    const card = k.box(960, V7 ? 645 : 650, 1780, V7 ? 650 : 640, { borderRadius: '56px', background: 'linear-gradient(#2e1a35,#171021)', border: '8px solid ' + KP, boxShadow: '0 20px 60px rgba(0,0,0,.5)', zIndex: 1 });
    const line = k.box(960, 600, V7 ? 680 : 600, 10, { borderRadius: '5px', background: KP, zIndex: 2 });
    const plate = k.box(960, 600, 380, 210, { borderRadius: '44px', background: '#e8458f', color: '#fff', font: '900 76px/210px ' + F, textAlign: 'center', zIndex: 12 }, '가족팀');
    const R = V7 ? 190 : 220, mom = k.face('엄마', 440, 600, R, KP), kid = k.face('유년부', 1480, 600, R, KP);
    const p1 = k.pill(440, V7 ? 868 : 895, 340, '장년부 엄마', '#c4367c'), p2 = k.pill(1480, V7 ? 868 : 895, 340, '유년부 자녀', '#c4367c'); [p1, p2].forEach(p => { p.style.height = '84px'; p.style.lineHeight = '84px'; p.style.fontSize = '46px'; p.style.borderRadius = '42px'; });
    return { card, line, plate, mom, kid, p1, p2 };
  };
  BUILDERS.c18k_5 = (tl, T) => { const k = kit(tl, T), a = LN('w18t_05n'), m = famSet(k), D = V9 ? .6 : 0;
    tl.fromTo(m.mom, { x: 40, y: 40, scale: 125 / (V7 ? 190 : 220) }, { x: 0, y: 0, scale: 1, duration: .7, ease: 'back.out(1.4)', immediateRender: true }, .1); tl.fromTo(m.kid, { x: -40, y: 40, scale: 125 / (V7 ? 190 : 220) }, { x: 0, y: 0, scale: 1, duration: .7, ease: 'back.out(1.4)', immediateRender: true }, .1); sfx(.1, 'whoosh', .5);
    k.line(130, 100, '예를 들어', a.s - .1, a.s + (V9 ? 2.3 : 2.9));
    k.pop(m.p1, a.s + 1.1); sfx(a.s + 1.1, 'ding', .6); k.hop(m.mom, 0, a.s + 1.1, 40);
    k.pop(m.p2, a.s + 2.1); sfx(a.s + 2.1, 'ding', .6); k.hop(m.kid, 0, a.s + 2.1, 40);
    gsap.set([m.card, m.line, m.plate], { opacity: 0 });
    tl.fromTo(m.card, { opacity: 0, scale: .97 }, { opacity: 1, scale: 1, duration: .55, ease: 'back.out(1.3)', immediateRender: false }, a.s + 3.0 - D); sfx(a.s + 3.0 - D, 'whoosh', .6);
    tl.fromTo(m.line, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .45, ease: 'power2.out', immediateRender: false }, a.s + 3.25 - D);
    k.pop(m.plate, a.s + 3.45 - D, .2); sfx(a.s + 3.55 - D, 'bell', .8); k.burst(960, 600, a.s + 3.55 - D, 24, 420);
    k.line(130, 110, '한 ' + span(KP, '가족팀') + (V9 ? '이 돼요' : '이 될 수 있어요'), a.s + 3.2 - D, T.total - .3);
    k.hop(m.mom, 0, a.s + 4.4 - D, 30); k.hop(m.kid, 0, a.s + 4.6 - D, 30); tl.to(m.plate, { scale: 1.08, duration: .25, yoyo: true, repeat: 1 }, a.s + 5.2 - D);
  };
  BUILDERS.c18k_6 = (tl, T) => { const k = kit(tl, T), a = LN('w18v_06'), m = famSet(k); if (window.PRE6) window.PRE6(tl, k, m);
    const b1 = k.bubble(960, V7 ? 428 : 420, 420, '오늘도 힘내요', PK, '#fff'), b2 = k.bubble(960, 785, 320, '같이 가요', TB, '#fff', 'r'); k.pop(b1, a.s + 1.6, .2); k.pop(b2, a.s + 2.3, .2); sfx(a.s + 1.6, 'pop'); sfx(a.s + 2.3, 'pop');
    for (let t = .4, n = 0; t < T.total - 1.2; t += .5, n++) k.hop(n % 2 ? m.kid : m.mom, 0, t, 30, .46);
    [a.s + 3.3, a.s + 4.1].forEach(t => tl.to(m.plate, { scale: 1.1, duration: .25, yoyo: true, repeat: 1 }, t));
    k.line(130, 100, '서로 ' + span(TB, '지켜보며'), a.s - .6, a.s + 1.5); k.line(130, 100, span(PK, '격려하고'), a.s + 1.7, a.s + 3.0); k.line(130, 120, '함께 ' + span(YL, '걸어가요'), a.s + 3.2, T.total - .65); sfx(a.s + 3.2, 'bell', .7);
    const t0 = T.total - .65; [b1, b2, m.p1, m.p2, m.plate, m.line, m.card, m.mom, m.kid].forEach(e => tl.to(e, { opacity: 0, duration: .25 }, t0));
    const ring = k.ring(960, RY2, 330, KP), r2 = k.ring(960, RY2, 330, KP); gsap.set([ring, r2], { opacity: 0 }); tl.to([ring, r2], { opacity: 1, duration: .1 }, t0 + .24);
    tl.to(r2, { x: RL - 960, scale: RR0 / 330, duration: .36, ease: 'power3.inOut' }, t0 + .28); tl.to(ring, { x: RR - 960, scale: RR0 / 330, borderColor: TB, backgroundColor: TB + '1c', duration: .36, ease: 'power3.inOut' }, t0 + .28); sfx(t0, 'whoosh', .6);
  };

  // v4(2026-12-28 사용자 「친구팀 장면도 사각형 틀로」): 가족팀과 같은 틀, 파랑. &v4=1
  if (!/[?&]v4=1/.test(location.search)) return;
  BUILDERS.c18k_3 = (tl, T) => { const k = kit(tl, T), a = LN('w18t_03'), BC = '#3b7cf0';
    const old = k.ring(960, RY2, 330, TB);
    const card = k.box(960, V7 ? 645 : 650, 1780, V7 ? 650 : 640, { borderRadius: '56px', background: 'linear-gradient(#17284a,#0f182c)', border: '8px solid ' + BC, boxShadow: '0 20px 60px rgba(0,0,0,.5)', zIndex: 1 });
    const line = k.box(960, 600, V7 ? 680 : 600, 10, { borderRadius: '5px', background: BC, zIndex: 2 });
    const plate = k.box(960, 600, 380, 210, { borderRadius: '44px', background: BC, color: '#fff', font: '900 76px/210px ' + F, textAlign: 'center', zIndex: 12 }, '친구팀');
    const R = V7 ? 190 : 220, A = k.face(V9 ? '나' : '친구', 440, 600, R, V9 ? YL : BC), B = k.face(V9 ? '유년부' : '청년', 1480, 600, R, BC);
    const pl = [440, 1480].map((x, i) => { const p = k.pill(x, V7 ? 868 : 895, V9 && !i ? 160 : 340, V9 ? ['나', '유년부 친구'][i] : '청년부 친구', V9 && !i ? '#b98a00' : '#2d5fc0'); p.style.height = '84px'; p.style.lineHeight = '84px'; p.style.fontSize = '46px'; p.style.borderRadius = '42px'; return p; });
    // 앞 장면의 두 얼굴(800 · 1120, 반지름 140)이 양쪽 자리로 벌어지고 원이 사각 틀로 바뀜
    tl.fromTo(A, { x: 360, y: 10, scale: 140 / 220 }, { x: 0, y: 0, scale: 1, duration: .7, ease: 'back.out(1.3)', immediateRender: true }, .15); tl.fromTo(B, { x: -360, y: 10, scale: 140 / 220 }, { x: 0, y: 0, scale: 1, duration: .7, ease: 'back.out(1.3)', immediateRender: true }, .15); sfx(.15, 'whoosh', .6);
    tl.to(old, { opacity: 0, duration: .3 }, .15);
    tl.fromTo(card, { opacity: 0, scale: .97 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(1.3)', immediateRender: true }, .4);
    gsap.set(line, { opacity: 0 }); tl.fromTo(line, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .45, ease: 'power2.out', immediateRender: false }, .75);
    k.pop(plate, 1.0, .2); sfx(1.05, 'bell', .7); k.burst(960, 600, 1.05, 22, 420);
    pl.forEach((p, i) => { const t = a.s + 2.0 + i * .4; k.pop(p, t); sfx(t, 'ding', .6); k.hop(i ? B : A, 0, t, 22); });
    k.line(80, 110, '먼저 ' + span(TB, '친구팀'), a.s - .1, a.s + 1.7);
    k.line(130, 100, span(YL, '같은 부서') + ' 친구와 짝', a.s + 1.9, a.s + 3.6);
    k.line(130, 110, '둘이서 ' + span(YL, '하나의 팀'), a.s + 3.8, T.total - .6);
    [a.s + 3.8, a.s + 4.6].forEach(t => { k.hop(A, 0, t, 22); k.hop(B, 0, t + .15, 22); tl.to(plate, { scale: 1.1, duration: .25, yoyo: true, repeat: 1 }, t); });
    // 다음 장면(가족팀)은 분홍 원에서 시작
    const t0 = T.total - .6; [...pl, plate, line, card].forEach(e => tl.to(e, { opacity: 0, duration: .22 }, t0)); tl.to(A, { x: -760, duration: .4, ease: 'power3.in' }, t0); tl.to(B, { x: 760, duration: .4, ease: 'power3.in' }, t0);
    const nx = k.ring(960, RY2, 330, KP); gsap.set(nx, { opacity: 0 }); tl.fromTo(nx, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .34, ease: 'back.out(1.4)', immediateRender: false }, t0 + .24); sfx(t0, 'whoosh', .6);
  };

  // v5(2026-12-28 사용자 확정 시안 1): 사각 틀, 여백 넓게, 가족팀이 먼저(왼쪽). &v5=1
  if (!/[?&]v5=1/.test(location.search)) return;
  BUILDERS.c18k_2 = (tl, T) => { const k = kit(tl, T), a = LN('w18u_02'), BC = '#3b7cf0'; const V6 = /[?&]v6=1/.test(location.search);
    // 앞 장면의 두 원은 바로 옅어지고 그 자리에 사각 틀이 펼쳐짐
    const rb = k.ring(V6 ? RR : RL, RY2, RR0, TB), rp = k.ring(V6 ? RL : RR, RY2, RR0, KP); tl.to([rb, rp], { opacity: 0, duration: .3 }, .1); sfx(.1, 'whoosh', .6);
    const card = (x, w, col, g, t) => { const c = k.box(x, 680, w, 560, { borderRadius: '56px', background: 'linear-gradient(' + g + ')', border: '8px solid ' + col, boxShadow: '0 20px 60px rgba(0,0,0,.5)', zIndex: 4 }); gsap.set(c, { opacity: 0 }); tl.fromTo(c, { opacity: 0, scale: .9 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(1.3)', immediateRender: false }, t); return c; };
    const plate = (x, col, text, t) => { const p = k.pill(x, 399, 380, text, col); p.style.height = '84px'; p.style.lineHeight = '84px'; p.style.fontSize = '46px'; p.style.borderRadius = '42px'; k.pop(p, t); return p; };
    const fam = card(V7 ? 600 : 595, V7 ? 1060 : 1090, KP, '#2e1a35,#171021', .2), fn = plate(V7 ? 600 : 595, KP, '가족팀', .35); sfx(.35, 'ding', .7);
    const F = [['엄마', V7 ? 276 : 267], ['아빠', V7 ? 600 : 595], [V9 ? '할머니' : '유년부', V7 ? 924 : 923]].map(([n, x], i) => { const f = k.face(n, x, 690, 125, KP); k.pop(f, .45 + i * .15); sfx(.45 + i * .15, 'pop', .6); return f; });
    const fr = card(V7 ? 1520 : 1535, V7 ? 660 : 670, BC, '#17284a,#0f182c', 1.2), rn = plate(V7 ? 1520 : 1535, BC, '친구팀', 1.4); sfx(1.4, 'ding', .7);
    const G = [[V9 ? '나' : '친구', V7 ? 1370 : 1385], [V9 ? '유년부' : '청년', V7 ? 1670 : 1685]].map(([n, x], i) => { const f = k.face(n, x, 690, 125, V9 && n === '나' ? YL : BC); k.pop(f, 1.5 + i * .15); sfx(1.5 + i * .15, 'pop', .6); return f; });
    k.line(110, 120, '하나의 ' + span(TB, '팀') + '은 두 가지', a.s - .1, T.total - .7);
    // 이름을 부를 때 다시 한 번
    F.forEach((f, i) => k.hop(f, 0, a.s + 2.7 + i * .12, 34)); G.forEach((f, i) => k.hop(f, 0, a.s + 3.3 + i * .12, 34)); tl.to(fn, { scale: 1.12, duration: .22, yoyo: true, repeat: 1 }, a.s + 2.7); tl.to(rn, { scale: 1.12, duration: .22, yoyo: true, repeat: 1 }, a.s + 3.3);
    // 다음 장면(친구팀): 두 친구가 가운데 파란 원으로
    const t0 = T.total - .7; [fn, rn, fam, fr].forEach(e => tl.to(e, { opacity: 0, duration: .25 }, t0));
    if (V6) { [...F, ...G].forEach(f => tl.to(f, { opacity: 0, scale: .4, duration: .3 }, t0)); const ny = k.ring(960, RY2, 330, KP); gsap.set(ny, { opacity: 0 }); tl.fromTo(ny, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .4, ease: 'power3.out', immediateRender: false }, t0 + .25); sfx(t0, 'whoosh', .6); return; }
    F.forEach(f => tl.to(f, { x: -1000, duration: .45, ease: 'power3.in' }, t0));
    G.forEach((f, i) => tl.to(f, { x: (i ? 1120 : 800) - (i ? 1685 : 1385), y: 610 - 690, scale: 140 / 125, duration: .55, ease: 'power3.inOut' }, t0 + .1));
    const nx = k.ring(960, RY2, 330, TB); gsap.set(nx, { opacity: 0 }); tl.fromTo(nx, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .4, ease: 'power3.out', immediateRender: false }, t0 + .25); sfx(t0, 'whoosh', .6);
  };

  // v6(2026-12-28 새 음성): 가족팀 → 예시 → 친구팀 → 함께. 같은 사각 틀이 뒤집히며 바뀜. &v6=1
  if (!/[?&]v6=1/.test(location.search)) return;
  const friendSet = k => { const BC = '#3b7cf0';
    const card = k.box(960, V7 ? 645 : 650, 1780, V7 ? 650 : 640, { borderRadius: '56px', background: 'linear-gradient(#17284a,#0f182c)', border: '8px solid ' + BC, boxShadow: '0 20px 60px rgba(0,0,0,.5)', zIndex: 1 });
    const line = k.box(960, 600, V7 ? 680 : 600, 10, V9 ? { background: 'repeating-linear-gradient(90deg,' + BC + ' 0 26px,transparent 26px 42px)', zIndex: 2 } : { borderRadius: '5px', background: BC, zIndex: 2 });
    const plate = k.box(960, 600, 380, 210, { borderRadius: '44px', background: BC, color: '#fff', font: '900 76px/210px ' + F, textAlign: 'center', zIndex: 12 }, '친구팀');
    const R = V7 ? 190 : 220, A = k.face(V9 ? '나' : '친구', 440, 600, R, V9 ? YL : BC), B = k.face(V9 ? '유년부' : '청년', 1480, 600, R, BC);
    const pl = [440, 1480].map((x, i) => { const p = k.pill(x, V7 ? 868 : 895, V9 && !i ? 160 : 340, V9 ? ['나', '유년부 친구'][i] : '청년부 친구', V9 && !i ? '#b98a00' : '#2d5fc0'); p.style.height = '84px'; p.style.lineHeight = '84px'; p.style.fontSize = '46px'; p.style.borderRadius = '42px'; return p; });
    return { card, line, plate, A, B, pl, all: [card, line, plate, A, B, ...pl] };
  };
  const wrap = (k, list) => { const w = document.createElement('div'); Object.assign(w.style, { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '960px 650px' }); k.cam.appendChild(w); list.forEach(e => w.appendChild(e)); return w; };
  const flip = (tl, from, to) => { gsap.set(to, { scaleX: 0 }); tl.to(from, { scaleX: 0, duration: .22, ease: 'power2.in' }, .05); tl.set(from, { opacity: 0 }, .27); tl.to(to, { scaleX: 1, duration: .28, ease: 'back.out(1.4)' }, .27); sfx(.05, 'whoosh', .6); };
  const famList = m => [m.card, m.line, m.plate, m.mom, m.kid, m.p1, m.p2];
  BUILDERS.c18k_3 = (tl, T) => { const k = kit(tl, T), a = LN('w18t_03');
    const fam = famSet(k), wa = wrap(k, famList(fam)), fr = friendSet(k), wb = wrap(k, fr.all); flip(tl, wa, wb);
    fr.pl.forEach((p, i) => { const t = a.s + 2.0 + i * .4; k.pop(p, t); sfx(t, 'ding', .6); k.hop(i ? fr.B : fr.A, 0, t, 22); });
    k.line(80, 110, '다음은 ' + span(TB, '친구팀'), a.s - .1, a.s + 1.7);
    k.line(130, 100, span(YL, '같은 부서') + ' 친구와 짝', a.s + 1.9, a.s + 3.6);
    k.line(130, 110, '둘이서 ' + span(YL, '하나의 팀'), a.s + 3.8, T.total - .3);
    [a.s + 3.8, a.s + 4.6].forEach(t => { k.hop(fr.A, 0, t, 22); k.hop(fr.B, 0, t + .15, 22); tl.to(fr.plate, { scale: 1.1, duration: .25, yoyo: true, repeat: 1 }, t); });
  };
  window.PRE6 = (tl, k, m) => { const wb = wrap(k, famList(m)), fr = friendSet(k), wa = wrap(k, fr.all); flip(tl, wa, wb); };
  // 둘 중 한 팀: 사각 틀 둘, 「나」가 위에서 오가다 친구팀으로
  BUILDERS.c19k_4 = (tl, T) => { const k = kit(tl, T), a = LN('w19_04'), BC = '#3b7cf0';
    const o1 = k.ring(RL, RY2, RR0, KP), o2 = k.ring(RR, RY2, RR0, TB); tl.to([o1, o2], { opacity: 0, duration: .3 }, .1);
    const card = (x, col, g) => { const c = k.box(x, 735, 760, 470, { borderRadius: '56px', background: 'linear-gradient(' + g + ')', border: '8px solid ' + col, boxShadow: '0 20px 60px rgba(0,0,0,.5)', zIndex: 4 }); tl.fromTo(c, { opacity: 0, scale: .92 }, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(1.3)', immediateRender: true }, .12); return c; };
    const fam = card(560, KP, '#2e1a35,#171021'), fr = card(1380, BC, '#17284a,#0f182c');
    const plate = (x, col, text) => { const p = k.pill(x, 499, 340, text, col); p.style.height = '84px'; p.style.lineHeight = '84px'; p.style.fontSize = '46px'; p.style.borderRadius = '42px'; k.pop(p, .3); return p; };
    const n1 = plate(560, KP, '가족팀'), n2 = plate(1380, BC, '친구팀'); sfx(a.s, 'ding', .5);
    const F1 = [['엄마', 420, 660], ['아빠', 700, 660], ['유년부', 560, 850]].map(([n, x, y], i) => { const f = k.face(n, x, y, 85, KP); k.pop(f, .35 + i * .1); return f; });
    const G = k.face('친구', V7 ? 1380 : 1500, 740, 110, BC); k.pop(G, .65); if (V7) tl.to(G, { x: 120, duration: .4, ease: 'power2.inOut' }, a.s + 2.2);
    const me = k.face('나', 960, 370, 76, YL); me.style.zIndex = 30; tl.fromTo(me, { scale: 0 }, { scale: 1, duration: .45, ease: 'back.out(2)', immediateRender: true }, .3);
    k.line(120, 100, '둘 중 ' + span(YL, '한 팀'), a.s + .1, T.total - .7); sfx(a.s + .1, 'bell', .5);
    [[-400, a.s + .2], [420, a.s + 1.0], [-400, a.s + 1.8]].forEach(([x, t]) => { tl.to(me, { x: x, duration: .55, ease: 'power2.inOut' }, t); sfx(t, 'tick', 1.2); });
    tl.to(me, { x: 1260 - 960, y: 740 - 370, scale: 110 / 76, duration: .55, ease: 'back.out(1.4)' }, a.s + 2.6);
    const tag = k.pill(1060, 370, 120, '나', '#b98a00'); tag.style.zIndex = 31; k.pop(tag, .5);
    [[-400, a.s + .2], [420, a.s + 1.0], [-400, a.s + 1.8]].forEach(([x, t]) => tl.to(tag, { x: x, duration: .55, ease: 'power2.inOut' }, t));
    tl.to(tag, { x: 1260 - 1060, y: 848 - 370, duration: .55, ease: 'back.out(1.4)' }, a.s + 2.6); sfx(a.s + 3.0, 'stamp', .9); k.burst(1380, 740, a.s + 3.05, 24, 420); tl.to(fr, { scale: 1.06, duration: .2, yoyo: true, repeat: 1 }, a.s + 3.05); k.hop(G, 0, a.s + 3.2, 30);
    const t0 = T.total - .65; [fam, fr, n1, n2, G, tag, ...F1].forEach(e => tl.to(e, { opacity: 0, scale: .6, duration: .3 }, t0));
    tl.to(me, { x: 0, y: 560 - 370, scale: 150 / 76, duration: .55, ease: 'power3.inOut' }, t0 + .05); sfx(t0, 'whoosh', .5);
  };

  // v8: 둘 중 한 팀(확정 시안 7). 「나」는 가운데, 두 팀에는 상대와 빈 「나의 자리」
  if (!V8) return;
  BUILDERS.c19k_4 = (tl, T) => { const k = kit(tl, T), a = LN('w19_04'), BC = '#3b7cf0';
    const o1 = k.ring(RL, RY2, RR0, KP), o2 = k.ring(RR, RY2, RR0, TB); tl.to([o1, o2], { opacity: 0, duration: .16, ease: 'none' }, 0); sfx(.1, 'whoosh', .5);
    const card = (x, col, g, t) => { const c = k.box(x, 700, 640, 520, { borderRadius: '56px', background: 'linear-gradient(' + g + ')', border: '8px solid ' + col, boxShadow: '0 20px 60px rgba(0,0,0,.5)', zIndex: 4 }); gsap.set(c, { opacity: 0 }); tl.fromTo(c, { opacity: 0, scale: .92 }, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(1.3)', immediateRender: false }, t); return c; };
    const pill = (x, y, w, text, col, t) => { const p = k.pill(x, y, w, text, col); p.style.height = '84px'; p.style.lineHeight = '84px'; p.style.fontSize = '46px'; p.style.borderRadius = '42px'; k.pop(p, t); return p; };
    const face = (n, x, r, col, t) => { const f = k.face(n, x, 660, r, col); k.pop(f, t); return f; };
    const seat = (x, col, t) => { const e = k.box(x, 660, 240, 240, { borderRadius: '50%', border: '7px dashed ' + col, color: '#cfd8ea', font: '900 40px/226px ' + F, textAlign: 'center', zIndex: 10 }, '나의 자리'); k.pop(e, t); return e; };
    const dash = (x, col, t) => { const e = k.box(x, 660, 80, 8, { borderTop: '8px dashed ' + col, zIndex: 3 }); tl.fromTo(e, { scaleX: 0 }, { scaleX: 1, duration: .3, immediateRender: true }, t); return e; };
    const fam = card(400, KP, '#2e1a35,#171021', .18), fr = card(1520, BC, '#17284a,#0f182c', .22);
    const n1 = pill(400, 440, 340, '가족팀', KP, .35), n2 = pill(1520, 440, 340, '친구팀', BC, .45);
    const F1 = face('엄마', 250, 120, KP, .45), S1 = seat(550, KP, .6), F2 = face('유년부', 1370, 120, BC, .55), S2 = seat(1670, BC, .7);
    const p1 = pill(250, 850, 240, '엄마', '#c4367c', .75), p2 = pill(1370, 850, 260, '또래 친구', '#2d5fc0', .85);
    const me = k.face('나', 960, 660, 140, YL); k.pop(me, .3); const tag = pill(960, 850, 120, '나', '#b98a00', .5);
    const d1 = dash(775, KP, a.s), d2 = dash(1145, BC, a.s + .8);
    const t1 = k.line(120, 100, '둘 중 ' + span(YL, '한 팀'), a.s + .1, T.total - .7); t1.style.wordSpacing = '14px'; sfx(a.s + .1, 'bell', .5);
    const or = k.txt(408, 60, span('#cfd8ea', '또는')); k.show(or, a.s + .8); sfx(a.s + .8, 'tick', 1.2);
    // 말에 맞춰 가족팀, 친구팀이 차례로 커졌다 돌아오고, 「나」는 두 쪽을 번갈아 봄
    [[fam, n1, S1, -34, a.s], [fr, n2, S2, 34, a.s + .9], [fam, n1, S1, -34, a.s + 2.0], [fr, n2, S2, 34, a.s + 2.7]].forEach(([c, n, st, dx, t]) => { tl.to([n, st], { scale: 1.12, duration: .22, yoyo: true, repeat: 1 }, t); tl.to(c, { scale: 1.03, duration: .22, yoyo: true, repeat: 1 }, t); tl.to(me, { x: dx, rotation: dx / 5, duration: .3 }, t); sfx(t, 'ding', .45); });
    tl.to(me, { x: 0, rotation: 0, duration: .25 }, a.s + 3.25); k.hop(me, 0, a.s + 3.55, 36); k.hop(F1, 0, a.s + 3.6, 26); k.hop(F2, 0, a.s + 3.7, 26);
    const t0 = T.total - .65; [fam, fr, n1, n2, F1, F2, S1, S2, p1, p2, tag, d1, d2].forEach(e => tl.to(e, { opacity: 0, duration: .25 }, t0)); k.hide(or, t0);
    tl.to(me, { y: -100, scale: 150 / 140, duration: .55, ease: 'power3.inOut' }, t0 + .05); sfx(t0, 'whoosh', .5);
  };

  // v9: 하나의 팀(확정 시안 10) 엄마 · 나 · 아빠가 한 틀
  if (!V9) return;
  BUILDERS.c18k_1 = (tl, T) => { const k = kit(tl, T), a = LN('w18u_01');
    const orb = k.box(960, 560, 260, 260, orbCss); orb.style.borderRadius = '48px';
    const card = k.box(960, 700, 1340, 540, { borderRadius: '56px', background: 'linear-gradient(#17284a,#0f182c)', border: '8px solid ' + TB, boxShadow: '0 20px 60px rgba(0,0,0,.5)', zIndex: 4 }); gsap.set(card, { opacity: 0 });
    tl.fromTo(card, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .55, ease: 'back.out(1.4)', immediateRender: false }, .25); tl.to(orb, { scale: 2.4, opacity: 0, duration: .35 }, .25); sfx(.25, 'whoosh', .6);
    const P = [['엄마', 560, KP, 200, '#c4367c'], ['나', 960, YL, 160, '#b98a00'], ['아빠', 1360, KP, 200, '#c4367c']];
    const fs = [], ps = [];
    P.forEach(([n, x, col, w, pc], i) => { const t = .55 + i * .18, f = k.face(n, x, 665, 160, col); k.pop(f, t); sfx(t, 'pop', .5); fs.push(f);
      const p = k.pill(x, 880, w, n, pc); p.style.height = '84px'; p.style.lineHeight = '84px'; p.style.fontSize = '46px'; p.style.borderRadius = '42px'; k.pop(p, t + .12); ps.push(p); });
    k.line(55, 52, span('#cfd8ea', '이제 소개해 드릴게요'), a.s - .1, T.total - .7); k.line(125, 110, '하나의 ' + span(TB, '팀'), a.s + .4, T.total - .6); sfx(a.s + .4, 'bell', .6);
    [1.3, 2.5].forEach((d, n) => fs.forEach((f, i) => k.hop(f, 0, a.s + d + i * .12, 30)));
    const t0 = T.total - .7; [...fs, ...ps].forEach(e => tl.to(e, { opacity: 0, duration: .2 }, t0)); tl.to(card, { opacity: 0, duration: .2 }, t0);
    const ring = k.ring(960, RY2, 330, TB), r2 = k.ring(960, RY2, 330, KP); gsap.set([ring, r2], { opacity: 0 }); tl.to([ring, r2], { opacity: 1, duration: .1 }, t0 + .1);
    tl.to(ring, { x: 400, scale: .84, duration: .5, ease: 'power3.inOut' }, t0 + .16); tl.to(r2, { x: -400, scale: .84, duration: .5, ease: 'power3.inOut' }, t0 + .16); sfx(t0, 'whoosh', .6);
  };
})();
