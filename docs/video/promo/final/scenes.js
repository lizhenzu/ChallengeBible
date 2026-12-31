// 영상 제작 표준 배경(4단계, 2026-12-07 사용자 확정): 거의 검정. 모든 장면은 마지막에 이 배경으로 통일된다(옛 장면도). 예외가 필요하면 주소에 &keepbg=1
// 8단계(2026-12-12): 위아래 검은 띠(레터박스) 제거 — 화면 꽉 채움. 0 이면 띠 없음.
const BAND_H = 0;
const CINE_FIT = 1;   // 1 = 줄이지 않음(2026-12-12 사용자: 검은 줄 자리까지 위아래로 넓게 쓴다)
const BG_STD = 'radial-gradient(ellipse at 50% 38%, #0a0d12 0%, #05080c 60%, #020406 100%)';
const HY = /[?&]hy=1/.test(location.search);
const AN = /[?&]an=1/.test(location.search);   // v8: 폰 모서리를 안드로이드처럼 · 필사 캡처 아래 여백 · 끝 문구 점
const V11 = /[?&]v11=1/.test(location.search);   // 2막 v11 고침(2026-12-27 사용자): 기호 없는 앱 화면 · 폰 확대 맞춤 · 큰 핵심 글 · 끝 구간 줄임
const SJ = /[?&]sj=1/.test(location.search);   // 12-22 소진 새 음성(ssfm) 전용 고침: 다른 목소리 렌더는 그대로
if (SJ) { document.documentElement.style.background = '#020406'; if (document.body) document.body.style.background = '#020406'; }
const HN = /[?&]hn=1/.test(location.search);   // 12-17 하늘 음성 전용 시각 조정(소진과 길이가 비슷해 필요한 곳만)   // 12-17 혜리 음성(말이 짧음)에서만 켜는 시각 조정. 소진 · 연화 렌더는 기존 그대로
const SY = /[?&]sy=1/.test(location.search);
const SYTW = (() => { const v = (new URLSearchParams(location.search).get('tw') || '').split(',').map(Number); return v.length === 4 && v.every(x => x >= 0) ? v : null; })();   // 12-22 서연 c3132 단어 시각(목소리마다 silencedetect 로 잰 값)   // 12-22 서연 음성 전용(c18k_6 마지막 문구 유지)
// 2차 장면(P2 ~ 엔딩): 확정 그림(고해상도)을 바탕으로, 말하는 문장에 맞춰 카메라가 이동 · 확대하고 강조 테두리가 켜진다.
// 좌표는 모두 1920×1080 그림 기준. 카메라 {id: 문장 ID, off: 문장 시작 후 몇 초, cx/cy: 보여 줄 중심, z: 확대, d: 이동 시간}
const BUILDERS = {};
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const pose = (cx, cy, z) => ({ x: clamp(960 - cx * z, 1920 - 1920 * z, 0), y: clamp(540 - cy * z, 1080 - 1080 * z, 0), scale: z });
function ambient(S, tl, T, list) {
  twinkle(stars(S, list || [[80, 70, 1.3], [1820, 90, 1.5], [60, 980, 1.2], [1840, 960, 1.4]]));
  const v = el('div', '', { position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 62%, rgba(0,0,0,.38) 100%)', zIndex: 30 }); S.appendChild(v);
  tl.fromTo(S, { opacity: 0 }, { opacity: 1, duration: .5 }, 0);
  tl.to(S, { opacity: 0, duration: .5 }, T.total - .5);
}
function camScene(spec) {
  return (tl, T) => {
    const S = $('#stage'), cam = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '0 0' }); S.appendChild(cam);
    const img = el('img', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); img.src = 'stills/' + spec.img; cam.appendChild(img);
    gsap.set(cam, pose(960, 540, spec.z0 || 1.03));
    spec.cam.forEach(k => tl.to(cam, Object.assign(pose(k.cx, k.cy, k.z), { duration: k.d || 1.1, ease: 'power2.inOut' }), Math.max(0, LN(k.id).s + (k.off || 0) - .1)));
    (spec.rings || []).forEach(r => { const e = el('div', '', { position: 'absolute', left: r.r[0] + 'px', top: r.r[1] + 'px', width: r.r[2] + 'px', height: r.r[3] + 'px', border: '7px dashed #ffd95a', borderRadius: '30px', boxShadow: '0 0 40px rgba(255,217,90,.55)', opacity: 0 }); cam.appendChild(e);
      tl.fromTo(e, { opacity: 0, scale: .95 }, { opacity: 1, scale: 1, duration: .4, immediateRender: false }, LN(r.id).s + (r.off || 0)); tl.to(e, { opacity: 0, duration: .3 }, LN(r.id).e + (r.end || 0)); });
    if (spec.banner) { const b = spec.banner, L = LN(b.id), bn = el('div', '', { position: 'absolute', left: 0, width: '1920px', bottom: '60px', textAlign: 'center', zIndex: 40, opacity: 0 }, '<span style="display:inline-block;padding:22px 64px;border-radius:70px;background:rgba(6,32,26,.9);border:5px solid #3af0a8;color:#fff;font-size:76px;font-weight:900;white-space:nowrap;box-shadow:0 0 50px rgba(58,240,168,.45)"><span style="color:#ffd95a">' + b.a + '</span> ' + b.b + '</span>'); S.appendChild(bn);
      tl.fromTo(bn, { opacity: 0, y: 50, scale: .92 }, { opacity: 1, y: 0, scale: 1, duration: .6, ease: 'back.out(1.6)', immediateRender: false }, L.s); tl.to(bn, { opacity: 0, y: 30, duration: .4 }, L.e + .15); }
    if (spec.fx) spec.fx(tl, cam, S, T);
    ambient(S, tl, T);
  };
}
// 카메라 장면 정의
const CAMS = {
  n01_p2: { img: 'P2.png', cam: [{ id: 'm01_1', cx: 430, cy: 380, z: 1.4 }, { id: 'm01_2', off: 0, cx: 1360, cy: 520, z: 1.1 }, { id: 'm01_2', off: 1.6, cx: 1360, cy: 700, z: 1.4 }, { id: 'm01_2', off: 3.3, cx: 1360, cy: 180, z: 1.55 }], rings: [{ id: 'm01_1', r: [60, 225, 740, 330] }, { id: 'm01_2', off: 1.5, end: -1.2, r: [880, 405, 960, 530] }, { id: 'm01_2', off: 3.3, r: [1105, 25, 510, 205] }] },
  n02_p3: { img: 'P3.png', cam: [{ id: 'm02_1', cx: 380, cy: 330, z: 1.4 }, { id: 'm02_2', cx: 1330, cy: 560, z: 1.15 }, { id: 'm02_2', off: 2.6, cx: 1740, cy: 520, z: 1.5 }], rings: [{ id: 'm02_1', r: [60, 220, 640, 270] }, { id: 'm02_2', off: 2.6, r: [1630, 410, 250, 200] }] },
  n03_p4: { img: 'P4.png', cam: [{ id: 'm03_1', cx: 420, cy: 330, z: 1.4 }, { id: 'm03_2', cx: 1160, cy: 660, z: 1.3 }, { id: 'm03_2', off: 2.0, cx: 1470, cy: 480, z: 1.4 }, { id: 'm03_2', off: 3.6, cx: 1790, cy: 330, z: 1.6 }], rings: [{ id: 'm03_2', off: 0, end: -3.0, r: [1050, 560, 230, 200] }, { id: 'm03_2', off: 2.0, end: -1.6, r: [1370, 380, 210, 200] }] },
  n04_t: { img: 'T.png', cam: [{ id: 'm04_1', cx: 960, cy: 540, z: 1.1, d: 3 }] },
  n05_s3: { img: 'S3.png', cam: [{ id: 'm05_1', cx: 800, cy: 540, z: 1.25 }, { id: 'm05_2', cx: 1450, cy: 540, z: 1.2 }] },
  n06_s4: { img: 'S4.png', cam: [{ id: 'm06_1', cx: 960, cy: 140, z: 1.4 }, { id: 'm06_2', off: 0, cx: 285, cy: 510, z: 1.55 }, { id: 'm06_2', off: 1.6, cx: 735, cy: 510, z: 1.55 }, { id: 'm06_2', off: 3.2, cx: 1185, cy: 510, z: 1.55 }, { id: 'm06_2', off: 4.9, cx: 1635, cy: 510, z: 1.55 }, { id: 'm06_3', cx: 960, cy: 980, z: 1.5 }], rings: [{ id: 'm06_2', off: 0, end: -5.4, r: [80, 200, 410, 620] }, { id: 'm06_2', off: 1.6, end: -3.8, r: [530, 200, 410, 620] }, { id: 'm06_2', off: 3.2, end: -2.2, r: [980, 200, 410, 620] }, { id: 'm06_2', off: 4.9, end: 0, r: [1430, 200, 410, 620] }] },
};

// 프로그램 4종(12~15번) 공통: 도입 문장에서 제목에 동그라미를 치고 「확~」 퍼지는 효과
function programFx(o) {
  return (tl, cam, S, T) => {
    const NS = 'http://www.w3.org/2000/svg', CX = o.cx, CY = o.cy, svg = document.createElementNS(NS, 'svg'), L = LN(o.id);
    svg.setAttribute('width', 1920); svg.setAttribute('height', 1080); svg.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;overflow:visible;z-index:20'; cam.appendChild(svg);
    const sv = (tag, at, st) => { const e = document.createElementNS(NS, tag); Object.keys(at).forEach(k => e.setAttribute(k, at[k])); if (st) e.style.cssText = st; svg.appendChild(e); return e; };
    const ring = (rx, ry, rot, w, col) => sv('ellipse', { cx: CX, cy: CY, rx, ry, transform: 'rotate(' + rot + ' ' + CX + ' ' + CY + ')', fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linecap': 'round', pathLength: 1 }, 'stroke-dasharray:1;stroke-dashoffset:1;');
    const m1 = ring(o.rx + 14, o.ry + 12, -3, 10, '#ff4fa3');
    const t0 = L.s + o.t0, tb = L.s + o.tb;
    tl.to(m1, { strokeDashoffset: 0, duration: 1.3, ease: 'power2.inOut' }, t0);
    tl.to(m1, { opacity: 0, duration: .8 }, L.e + .3);
    const R0 = Math.max(o.rx, o.ry) * .62;
    for (let k = 0; k < 2; k++) { const c = sv('circle', { cx: CX, cy: CY, r: R0, fill: 'none', stroke: ['#ff4fa3', '#3af0a8'][k], 'stroke-width': 7 }, 'opacity:0;'); tl.fromTo(c, { opacity: .9, svgOrigin: CX + ' ' + CY, scale: .8 }, { opacity: 0, scale: 3.0, duration: 1.8, ease: 'power2.out', immediateRender: false }, tb + k * .3); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * 360, r0 = o.rx * .8, ln = sv('line', { x1: CX + r0, y1: CY, x2: CX + r0 + 60, y2: CY, stroke: k % 2 ? '#ff4fa3' : '#3af0a8', 'stroke-width': 7, 'stroke-linecap': 'round', transform: 'rotate(' + a + ' ' + CX + ' ' + CY + ')' }, 'opacity:0;'); tl.fromTo(ln, { opacity: 1, svgOrigin: CX + ' ' + CY, scale: .8 }, { opacity: 0, scale: 1.9, duration: 1.4, ease: 'power3.out', immediateRender: false }, tb + .1); }
  };
}
const TITLE_C = { cx: 350, cy: 196, rx: 330, ry: 150 };
CAMS.n07_s5 = { img: 'S5_성경미션.png', z0: 1.0, banner: { id: 'm07_0', a: '첫 번째 도전', b: '성경미션' }, fx: programFx(Object.assign({ id: 'm07_0', t0: 1.15, tb: 2.15 }, TITLE_C)),
  cam: [{ id: 'm07_0', cx: 960, cy: 540, z: 1.04, d: 3 }, { id: 'm07_1', cx: 600, cy: 330, z: 1.25 }, { id: 'm07_2', cx: 1300, cy: 420, z: 1.35 }, { id: 'm07_3', cx: 1300, cy: 430, z: 1.5 }] };
CAMS.n08_s6 = { img: 'S6_성경통독.png', z0: 1.0, banner: { id: 'm08_0', a: '두 번째 도전', b: '성경통독' }, fx: (tl, cam, S, T) => { programFx(Object.assign({ id: 'm08_0', t0: 1.5, tb: 2.45 }, TITLE_C))(tl, cam, S, T); const L2 = LN('m08_2'); focusA(tl, cam, { box: [1085, 300, 1510, 750], w: 11, g: 70, t: L2.s + .1, tOut: L2.s + 1.9 }); focusA(tl, cam, { box: [1100, 735, 1400, 835], w: 11, g: 70, t: L2.s + 2.1, tOut: L2.e - .3 }); },
  cam: [{ id: 'm08_0', cx: 960, cy: 540, z: 1.04, d: 3 }, { id: 'm08_1', cx: 600, cy: 330, z: 1.25 }, { id: 'm08_2', cx: 1300, cy: 480, z: 1.4 }] };
CAMS.n10_s8 = { img: 'S8_365축복기도.png', z0: 1.0, banner: { id: 'm10_0', a: '네 번째 도전', b: '365축복기도' }, fx: (tl, cam, S, T) => { programFx({ id: 'm10_0', t0: 1.8, tb: 3.55, cx: 420, cy: 196, rx: 430, ry: 150 })(tl, cam, S, T); const L1 = LN('m10_1'); focusA(tl, cam, { box: [1085, 255, 1500, 506], w: 11, g: 70, t: L1.s + .1, tOut: LN('m10_2').s - .2 }); },
  cam: [{ id: 'm10_0', cx: 960, cy: 540, z: 1.04, d: 4 }, { id: 'm10_1', cx: 600, cy: 330, z: 1.25 }, { id: 'm10_2', cx: 1300, cy: 520, z: 1.35 }] };
// 14번 성경필사: 폰 화면에서 글자가 한 글자씩 써지고, 맞게 쓴 만큼 위 구절이 초록으로 바뀐다(상태 그림 13장을 차례로 바꿈)
CAMS.n09_s7 = { img: 'S7_state00.png', z0: 1.0, banner: { id: 'm09_0', a: '세 번째 도전', b: '성경필사' }, fx: (tl, cam, S, T) => {
    const imgs = [];
    for (let i = 0; i < 13; i++) { const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', opacity: i == 0 ? 1 : 0 }); im.src = 'stills/S7_state' + String(i).padStart(2, '0') + '.png'; cam.appendChild(im); imgs.push(im); }
    const show = (t, j) => imgs.forEach((im, i) => tl.set(im, { opacity: i == j ? 1 : 0 }, t));
    const a = LN('m09_1').s + .3, b = LN('m09_2').e - .3, n = 10;   // 글자 수가 늘어나는 상태 1~10(4번째에서 한 번 틀렸다가 고침)
    for (let i = 1; i <= n; i++) show(a + (b - a) * (i - 1) / (n - 1), i);
    show(LN('m09_2').e - .2, 11); show(LN('m09_3').s + .2, 11); show(LN('m09_3').s + 1.6, 12);
    programFx({ id: 'm09_0', t0: 1.45, tb: 2.35, cx: 350, cy: 196, rx: 330, ry: 150 })(tl, cam, S, T);
    focusA(tl, cam, { box: [1085, 530, 1515, 700], w: 11, g: 70, t: LN('m09_2').s + .1, tOut: LN('m09_2').e - .3 });
    focusA(tl, cam, { box: [1085, 312, 1500, 368], w: 11, g: 70, t: LN('m09_3').s + .1, tOut: LN('m09_3').e - .3 });
  },
  cam: [{ id: 'm09_0', cx: 960, cy: 540, z: 1.04, d: 3 }, { id: 'm09_1', cx: 600, cy: 330, z: 1.2 }, { id: 'm09_1', off: 1.5, cx: 1300, cy: 450, z: 1.3 }, { id: 'm09_2', cx: 1300, cy: 450, z: 1.4 }, { id: 'm09_3', cx: 1300, cy: 400, z: 1.4 }] };
Object.keys(CAMS).forEach(k => BUILDERS[k] = camScene(CAMS[k]));

// 엔딩 컷 연속(기존 엔딩 캡처 5장을 문장에 맞춰 이어 붙임)

// 지금, 떠오르는 사람이 있나요? — 어두운 화면에 질문과 2초 차오르는 막대
BUILDERS.n18_pause = (tl, T) => {
  // 23번 정지 질문(시안 2): 질문 글자 + 아래에 떠오르는 사람 얼굴이 하나씩 나타남. 분홍 강조, 번짐 없음.
  const S = $('#stage'), z = LN('z01'); S.style.background = '#050f0c';
  const a = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '230px', textAlign: 'center', fontSize: '108px', fontWeight: 900, color: '#fff', opacity: 0 }, '지금,');
  const b = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '380px', textAlign: 'center', fontSize: '128px', fontWeight: 900, color: '#fff', opacity: 0, whiteSpace: 'nowrap' }, '<span style="color:#ff4fa3">떠오르는 사람</span>이 있나요?');
  S.appendChild(a); S.appendChild(b);
  twinkle(stars(S, [[300, 220, 1.5], [1600, 300, 1.8], [420, 800, 1.2], [1500, 780, 1.4], [960, 120, 1]]));
  tl.fromTo(a, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .5 }, z.s); tl.fromTo(b, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .6 }, z.s + .5);
  const X = [524, 724, 924, 1124, 1324], NM = ['엄마', '친구', '할머니'], R = 168;
  X.forEach((x, i) => {
    const d0 = el('div', '', { position: 'absolute', left: x + 'px', top: '660px', width: R + 'px', height: R + 'px', borderRadius: '50%', border: '6px dashed #2c6b58', boxSizing: 'border-box', opacity: 0 }); S.appendChild(d0);
    tl.fromTo(d0, { opacity: 0 }, { opacity: i == 4 ? .5 : 1, duration: .6, immediateRender: false }, z.s + 1.0);
    if (i < 3) { const im = el('img', '', { position: 'absolute', left: x + 'px', top: '660px', width: R + 'px', height: R + 'px', borderRadius: '50%', border: '6px solid #9fd5c1', background: '#fff', objectFit: 'cover', boxSizing: 'border-box', opacity: 0 }); im.src = 'assets/' + NM[i] + '.png'; S.appendChild(im);
      tl.fromTo(im, { opacity: 0, scale: .75 }, { opacity: 1, scale: 1, duration: .7, ease: 'back.out(1.8)', immediateRender: false }, z.e + .1 + i * .65); }

  });
  tl.to(S.querySelectorAll('img, div'), { opacity: 0, duration: .4 }, T.total - .45);
};

// 한마디에 눈이 번쩍 — 졸던 「나」가 눈을 뜨고, 곁의 가족이 차례로 깨어난다(천천히)
BUILDERS.n20_wake = (tl, T) => {
  const S = $('#stage'), w = LN('w01'), P = [['할머니', 420], ['엄마', 740], ['나_졸음', 1060], ['청년', 1380], ['유년부', 1700]], D = [];
  S.style.background = 'radial-gradient(ellipse at 50% 55%, #0c3a2e, #04150f)';
  twinkle(stars(S, [[260, 190, 1.4], [1650, 240, 1.6], [180, 790, 1.2], [1760, 820, 1.4], [1000, 90, 1]]));
  const open = av(S, '나_번쩍', 1060, 560, 150); open.style.opacity = 0;
  P.forEach(([n, x], i) => { const d = av(S, n, x, 560, i == 2 ? 150 : 124); D.push(d); gsap.set(d, { filter: 'brightness(.5) saturate(.5)', opacity: 0 }); tl.fromTo(d, { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: .6, immediateRender: false }, .2 + i * .12); });
  const t1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '800px', textAlign: 'center', fontSize: '88px', fontWeight: 900, color: '#fff', opacity: 0, whiteSpace: 'nowrap' }, '곁에 있던 <span style="color:#ff4fa3">가족</span>도 함께 눈을 떴습니다'); S.appendChild(t1);
  tl.to(D[2], { filter: 'brightness(1) saturate(1)', duration: .5 }, w.s + .3); tl.set(D[2], { opacity: 0 }, w.s + .55); tl.set(open, { opacity: 1 }, w.s + .55);
  tl.fromTo(open, { scale: 1 }, { scale: 1.12, duration: .4, yoyo: true, repeat: 1, immediateRender: false }, w.s + .55);
  for (let k = 0; k < 14; k++) { const s = el('div', 'star', { left: '1050px', top: '550px', opacity: 0 }); S.appendChild(s); const a = k / 14 * Math.PI * 2, d = 360 + (k % 3) * 90; tl.fromTo(s, { x: 0, y: 0, scale: .4, opacity: 1 }, { x: Math.cos(a) * d, y: Math.sin(a) * d, scale: 1.6, rotation: 160, opacity: 0, duration: 1.6, ease: 'power2.out', immediateRender: false }, w.s + .6); }
  [0, 1, 3, 4].forEach((i, k) => tl.to(D[i], { filter: 'brightness(1) saturate(1)', duration: .9, ease: 'power1.inOut' }, w.s + 1.2 + k * .55));
  tl.fromTo(t1, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .7 }, w.s + 2.6);
  focusA(tl, S, { box: [250, 372, 1870, 742], w: 14, g: 90, t: w.s + 1.0, tOut: T.total - 1.0 });
  tl.to(S, { opacity: 0, duration: .5 }, T.total - .5);
};

// 멈춘 자리에서, 응원이 도착했습니다. 다시 한 걸음. / 우리 가족. 우리 모임. 우리 말씀.

// 오늘, 누구에게 응원 한마디 보낼까요?

// 다음 영상에서 차근차근 알려 드릴게요
BUILDERS.n30_next = (tl, T) => {
  const S = $('#stage'), n = LN('n01'), G = '#3af0a8';
  const clv = cloverEl(S, 960, 250, 300);
  const a = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '480px', textAlign: 'center', fontSize: '120px', fontWeight: 900, color: G, opacity: 0, textShadow: '0 0 40px rgba(58,240,168,.45)' }, '다음 영상'), b = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '650px', textAlign: 'center', fontSize: '86px', fontWeight: 900, color: '#fff', opacity: 0 }, '차근차근 알려 드릴게요'); S.appendChild(a); S.appendChild(b);
  bloomClover(tl, clv, .2, .15);
  tl.fromTo(a, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .6, ease: 'power3.out', immediateRender: false }, n.s); tl.fromTo(b, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .6, ease: 'power3.out', immediateRender: false }, n.s + 1.1);
  twinkle(stars(S, [[260, 200, 1.5], [1650, 240, 1.7], [200, 860, 1.3], [1740, 840, 1.5]])); tl.to(S, { opacity: 0, duration: .8 }, T.total - .8);
};

// INTRO: 검은 화면 → 맑은 색 네 원(클로버)이 차례로 피어남 → 빛 + 반짝임 → 「잠실새내교회」 → 어두운 초록 배경으로 전환 (4초, 소리 없음)
BUILDERS.s00_intro = (tl, T) => {
  const S = $('#stage'); S.style.background = '#000'; S.style.overflow = 'hidden';
  const CX = 960, CY = 430;
  const content = el('div', '', { position: 'absolute', inset: 0 }); S.appendChild(content);
  const halo = el('div', '', { position: 'absolute', left: (CX - 520) + 'px', top: (CY - 520) + 'px', width: '1040px', height: '1040px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(58,240,168,.34), rgba(58,240,168,0) 68%)', opacity: 0 }); content.appendChild(halo);
  const clv = cloverEl(content, CX, CY, 560);
  const name = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '790px', textAlign: 'center', fontSize: '110px', fontWeight: 900, letterSpacing: '6px', color: '#fff', opacity: 0, textShadow: '0 0 30px rgba(58,240,168,.5)' }, '잠실새내교회');
  const bar = el('div', '', { position: 'absolute', left: '780px', top: '925px', width: '360px', height: '10px', borderRadius: '5px', background: '#3af0a8', transformOrigin: 'center', opacity: 0 }); content.appendChild(name); content.appendChild(bar);
  bloomClover(tl, clv, .1, .3);
  tl.fromTo(content, { rotation: -6, transformOrigin: CX + 'px ' + CY + 'px' }, { rotation: 0, duration: 1.4, ease: 'power2.out', immediateRender: false }, .1);
  tl.fromTo(halo, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .9, ease: 'power2.out', immediateRender: false }, 1.2);
  const sp = stars(content, [[560, 170, 1.6], [1380, 150, 1.9], [440, 520, 1.3], [1500, 560, 1.6], [820, 80, 1.1], [1130, 700, 1.2]]);
  sp.forEach(e => { e.style.opacity = 0; });
  sp.forEach((e, i) => tl.fromTo(e, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1.2, duration: .35, yoyo: true, repeat: 1, immediateRender: false }, 1.2 + i * .13));
  tl.fromTo(name, { opacity: 0, y: 70 }, { opacity: 1, y: 0, duration: .8, ease: 'power3.out', immediateRender: false }, 2.0);
  tl.fromTo(bar, { opacity: 0, scaleX: 0 }, { opacity: 1, scaleX: 1, duration: .6, ease: 'power2.out', immediateRender: false }, 2.5);
  // 3.5~4.0초: 어두운 초록 배경(다음 장면)으로 서서히 전환
  const green = el('div', '', { position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 38%, #0f4a3a 0%, #0a2f25 48%, #04150f 100%)', opacity: 0, zIndex: 1 }); S.insertBefore(green, content);
  tl.to(green, { opacity: 1, duration: .5 }, 3.5); tl.to(content, { opacity: 0, duration: .45 }, 3.55);
};

// 16번 B0 호기심(시안 v5-5): 큰 선물 상자 하나가 열리며 잠긴 초대장 카드 세 장이 차례로 솟아오른다
BUILDERS.n11_b0 = (tl, T) => {
  const S = $('#stage'), b1 = LN('b01'), b2 = LN('b02'), Y = '#ff4fa3';
  const LABS = ['첫 번째 비밀', '두 번째 비밀', '세 번째 비밀'];
  const lock = (x, y, s) => '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"><rect x="-15" y="-4" width="30" height="24" rx="6" fill="#fff" fill-opacity=".25"/><path d="M-10 -4 V-13 a10 10 0 0 1 20 0 V-4"/><circle cx="0" cy="9" r="3" fill="#fff"/></g>';
  const CARDS = [[290, 272, -10], [480, 240, 0], [670, 272, 10]];
  let h = '<svg viewBox="0 0 960 540" width="1920" height="1080" style="position:absolute;left:0;top:0;overflow:visible" font-family="Pretendard,sans-serif"><defs>'
    + '<filter id="b3" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>'
    + '<linearGradient id="gb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#27a07f"/><stop offset="1" stop-color="#0b5d49"/></linearGradient><linearGradient id="gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34c19a"/><stop offset="1" stop-color="#0f7d63"/></linearGradient><linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9fcf"/><stop offset="1" stop-color="#ff4fa3"/></linearGradient><linearGradient id="beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffc2e0" stop-opacity=".8"/><stop offset="1" stop-color="#ffc2e0" stop-opacity="0"/></linearGradient></defs>'
    + '<ellipse cx="480" cy="512" rx="250" ry="18" fill="#000" opacity=".45"/>'
    + '<path id="bm" d="M370 385 L340 170 H620 L590 385Z" fill="url(#beam)" opacity="0"/>';
  CARDS.forEach(([cx, cy, r], i) => { h += '<g id="cd' + i + '" opacity="0"><g id="cm' + i + '" style="transform-box:fill-box;transform-origin:50% 100%"><g id="cb' + i + '"><g transform="rotate(' + r + ' ' + cx + ' ' + cy + ')"><rect x="' + (cx - 72) + '" y="' + (cy - 52) + '" width="144" height="104" rx="14" fill="#fffdf3" stroke="#ff9fcf" stroke-width="4"/><path d="M' + (cx - 72) + ' ' + (cy - 40) + ' L' + cx + ' ' + (cy + 8) + ' L' + (cx + 72) + ' ' + (cy - 40) + '" fill="none" stroke="#ff9fcf" stroke-width="3"/><circle cx="' + cx + '" cy="' + (cy + 6) + '" r="22" fill="#0f7d63"/>' + lock(cx, cy + 4, .7) + '</g>'
    + '<text x="' + cx + '" y="' + (cy - 60) + '" font-size="38" font-weight="900" fill="' + Y + '" text-anchor="middle">?</text>'
    + '<rect x="' + (cx - 58) + '" y="' + (cy + 61) + '" width="116" height="26" rx="13" fill="#10231d" opacity=".92"/><text x="' + cx + '" y="' + (cy + 79) + '" font-size="15" font-weight="900" fill="#ffc2e0" text-anchor="middle">' + LABS[i] + '</text></g></g></g>'; });
  h += '<g id="box"><rect x="345" y="395" width="270" height="110" rx="16" fill="url(#gb)"/><rect x="345" y="395" width="270" height="12" fill="#000" opacity=".15"/><rect x="465" y="395" width="30" height="110" fill="url(#gd)"/></g>'
    + '<g id="lid" transform="rotate(0 345 395)"><rect x="330" y="360" width="290" height="40" rx="14" fill="url(#gl)"/><rect x="334" y="363" width="282" height="8" rx="4" fill="#fff" opacity=".22"/><rect x="465" y="360" width="30" height="40" fill="url(#gd)"/></g></svg>';
  const wrap = el('div', '', { position: 'absolute', inset: 0 }, h); S.appendChild(wrap);
  const head = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '60px', textAlign: 'center', zIndex: 5 }, '<div style="font-size:78px;font-weight:900;color:#fff">그런데, 이 도전의 진짜 힘은</div><div style="font-size:108px;font-weight:900;color:#ff4fa3;text-shadow:0 0 30px rgba(255,79,163,.5);margin-top:6px">따로 있어요.</div>'); S.appendChild(head);
  const me = av(S, '나', 1720, 940, 72); me.style.opacity = 0;
  twinkle(stars(S, [[230, 560, 1.4], [1700, 300, 1.6], [180, 880, 1.2], [1500, 820, 1.4]]));
  const q = id => wrap.querySelector(id);
  // b01: 제목이 먼저, 상자는 아래에서 올라와 살짝 흔들린다
  tl.fromTo(head.children[0], { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .5 }, b1.s); tl.fromTo(head.children[1], { opacity: 0, y: 30, scale: .9 }, { opacity: 1, y: 0, scale: 1, duration: .6, ease: 'back.out(1.7)' }, b1.s + 1.0);
  tl.fromTo([q('#box'), q('#lid')], { y: 160, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: 'back.out(1.4)' }, b1.s + .2);
  tl.fromTo(me, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(2)' }, b1.s + 1.4);
  tl.to([q('#box'), q('#lid')], { x: 5, duration: .06, yoyo: true, repeat: 7 }, b1.e - 1.0);   // 안에서 두근두근
  // b02: 뚜껑이 열리고 빛 → 카드가 차례로 솟아오른다
  tl.to(q('#lid'), { rotation: -14, svgOrigin: '345 395', duration: .5, ease: 'back.out(2)' }, b2.s);
  tl.fromTo(q('#bm'), { opacity: 0 }, { opacity: 1, duration: .5 }, b2.s + .1);
  const step = (b2.e - b2.s - .6) / 3;
  CARDS.forEach(([cx, cy], i) => { const d = q('#cd' + i), m = q('#cm' + i), t0 = b2.s + .35 + i * step;
    tl.fromTo(d, { opacity: 0, y: 150 }, { opacity: 1, y: 0, duration: .7, ease: 'back.out(1.6)', immediateRender: false }, t0);
    tl.fromTo(m, { scale: .5 }, { scale: 1, duration: .7, ease: 'back.out(1.6)', immediateRender: false }, t0);
    tl.fromTo(q('#cb' + i), { y: 0 }, { y: -8, duration: 1.2, yoyo: true, repeat: 3, ease: 'sine.inOut', immediateRender: false }, t0 + .9); });
  for (let k = 0; k < 14; k++) { const s2 = el('div', 'star', { left: '960px', top: '700px', opacity: 0, zIndex: 6 }); S.appendChild(s2); const a = -Math.PI * (.15 + k / 14 * .7), d = 500 + (k % 3) * 120; tl.fromTo(s2, { x: 0, y: 0, scale: .4, opacity: 1 }, { x: Math.cos(a) * d, y: Math.sin(a) * d * .8, scale: 1.5, rotation: 180, opacity: 0, duration: 1.2, ease: 'power2.out', immediateRender: false }, b2.s + .2); }
  tl.to(S, { opacity: 0, duration: .5 }, T.total - .5);
};

// 17번 위기(시안 C v2): 이어가던 날 → 멈춘 날 → 곁의 한마디 → 다시 한 걸음
BUILDERS.n12_crisis = (tl, T) => {
  const S = $('#stage'), L = id => LN(id), k1 = L('k01'), k2 = L('k02'), k3 = L('k03'), k4 = L('k04'), k5 = L('k05');
  const cam = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '0 0' }); S.appendChild(cam);
  const mk = (f, op) => { const i = el('img', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', opacity: op }); i.src = 'stills/' + f + '.png'; cam.appendChild(i); return i; };
  const c1 = mk('c1', 1), c2 = mk('c2', 0), c3a = mk('c3a', 0), c3 = mk('c3', 0), bub = mk('bubble', 0);
  const pz = (cx, cy, z) => Object.assign(pose(cx, cy, z));
  gsap.set(cam, pose(960, 540, 1.0));
  // k01: 이어가던 날(밝고 반짝임)
  tl.fromTo(c1, { opacity: 0 }, { opacity: 1, duration: .6 }, 0);
  tl.to(cam, Object.assign(pose(960, 540, 1.0), { duration: k1.e - k1.s + .6, ease: 'sine.inOut' }), k1.s);
  const sp = stars(S, [[1500, 250, 1.5], [1560, 360, 1.2], [1440, 160, 1.1]]); twinkle(sp);
  // k02: 멈춘 날 — 화면이 어두워지며 c2 로 바뀐다
  const dim = el('div', '', { position: 'absolute', inset: 0, background: '#000', opacity: 0, zIndex: 12 }); S.appendChild(dim);
  tl.to(dim, { opacity: .55, duration: .35 }, k2.s - .05); tl.set(c2, { opacity: 1 }, k2.s + .3); tl.set(c1, { opacity: 0 }, k2.s + .3); tl.to(dim, { opacity: 0, duration: .5 }, k2.s + .3);
  tl.set(sp.map(e => e), { opacity: 0 }, k2.s + .3);
  tl.fromTo(cam, { x: -10 }, { x: 10, duration: .06, yoyo: true, repeat: 5 }, k2.s + .35);   // 툭 멈추는 흔들림
  tl.to(cam, Object.assign(pose(960, 540, 1.0), { duration: k2.e - k2.s - .6, ease: 'sine.inOut' }), k2.s + .9);
  // k03: 「나」에게 다가감(마음이 약해서가 아니에요)
  tl.to(cam, Object.assign(pose(560, 560, 1.32), { duration: 1.4, ease: 'power2.inOut' }), k3.s);
  tl.to(cam, Object.assign(pose(820, 540, 1.12), { duration: k3.e - k3.s - 1.4 }), k3.s + 1.4);
  // k04: 곁의 한마디 — 엄마가 오고, 말풍선이 톡 올라온다
  tl.to(cam, Object.assign(pose(960, 540, 1.0), { duration: .8, ease: 'power2.inOut' }), k4.s - .1);
  tl.set(c3a, { opacity: 1 }, k4.s + .1); tl.set(c2, { opacity: 0 }, k4.s + .1);
  tl.fromTo(bub, { opacity: 0, y: 40, scale: .7, svgOrigin: '1560 300' }, { opacity: 1, y: 0, scale: 1, duration: .6, ease: 'back.out(2)', immediateRender: false }, k4.s + 1.0);
  const flash = el('div', '', { position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,.7), rgba(255,79,163,.25) 50%, rgba(255,255,255,0) 75%)', opacity: 0, zIndex: 13 }); S.appendChild(flash);
  tl.set(c3, { opacity: 1 }, k4.s + 3.3); tl.set(c3a, { opacity: 0 }, k4.s + 3.3);
  tl.fromTo(flash, { opacity: 0 }, { opacity: 1, duration: .15 }, k4.s + 3.3); tl.to(flash, { opacity: 0, duration: .6 }, k4.s + 3.45);
  tl.to(cam, Object.assign(pose(960, 520, 1.06), { duration: k4.e - k4.s - 2.2, ease: 'sine.inOut' }), k4.s + 1.8);
  for (let k = 0; k < 16; k++) { const st = el('div', 'star', { left: '960px', top: '520px', opacity: 0, zIndex: 14 }); S.appendChild(st); const a = k / 16 * Math.PI * 2, d = 500 + (k % 3) * 120; tl.fromTo(st, { x: 0, y: 0, scale: .4, opacity: 1 }, { x: Math.cos(a) * d * 1.3, y: Math.sin(a) * d * .8, scale: 1.6, rotation: 200, opacity: 0, duration: 1.1, ease: 'power2.out', immediateRender: false }, k4.s + 3.35); }
  // k05: 멈춰도 괜찮아요 · 다시 한 걸음 — 따뜻하게 천천히 가까이
  tl.to(cam, Object.assign(pose(960, 520, 1.08), { duration: k5.e - k5.s + .8, ease: 'sine.inOut' }), k5.s);
  tl.to(bub, { opacity: .0, duration: .5 }, k5.s + 1.6);
  ambient(S, tl, T);
};

// 12번 성경미션 상세 설명(1분): 개론 이미지 → 말씀 · 퀴즈 · 기도 · 암송을 실제 앱 화면으로 설명 → 도장 마무리
BUILDERS.n07_s5 = (tl, T) => {
  const S = $('#stage'), G = '#3af0a8', Y = '#ff4fa3', L = id => LN(id), m0 = L('m07_0'), m2 = L('m07_2'), m3 = L('m07_3');
  // ---- A: 개론 이미지(처음 · 끝) ----
  const A = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '0 0' }); S.appendChild(A);
  const img = el('img', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); img.src = 'stills/S5_base.png'; A.appendChild(img);
  const STAMPS = [[1146, 274, 149, 141], [1350, 250, 157, 149], [1146, 458, 145, 145], [1370, 438, 153, 149]];
  gsap.set(A, pose(960, 540, 1.0));
  // 미션 종류를 말할 때 도장이 팍팍 찍힌다: 말씀 · 퀴즈 · 기도 · 암송
  const ST_T = [.2, .95, 1.75, 2.45];
  STAMPS.forEach((r, i) => {
    const cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2, im = el('img', '', { position: 'absolute', left: r[0] + 'px', top: r[1] + 'px', width: r[2] + 'px', height: r[3] + 'px', opacity: 0, zIndex: 8 }); im.src = 'stills/S5_stamp' + (i + 1) + '.png'; A.appendChild(im);
    const t = m2.s + ST_T[i];
    tl.fromTo(im, { opacity: 0, scale: 1.9, rotation: -8, svgOrigin: cx + ' ' + cy, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, rotation: 0, duration: .65, ease: 'power3.out', immediateRender: false }, t);
    const ring = el('div', '', { position: 'absolute', left: (cx - 72) + 'px', top: (cy - 72) + 'px', width: '144px', height: '144px', borderRadius: '50%', border: '6px solid #ff4fa3', opacity: 0, zIndex: 9 }); A.appendChild(ring);
    tl.fromTo(ring, { opacity: .9, scale: .8 }, { opacity: 0, scale: 2.0, duration: 1.1, ease: 'power2.out', immediateRender: false }, t + .45);
  });
  const bn = el('div', '', { position: 'absolute', left: 0, width: '1920px', bottom: '60px', textAlign: 'center', zIndex: 40, opacity: 0 }, '<span style="display:inline-block;padding:22px 64px;border-radius:70px;background:rgba(6,32,26,.9);border:5px solid #3af0a8;color:#fff;font-size:76px;font-weight:900;white-space:nowrap;box-shadow:0 0 50px rgba(58,240,168,.45)"><span style="color:#ff4fa3">첫 번째 도전</span> 성경미션</span>'); S.appendChild(bn);
  tl.fromTo(bn, { opacity: 0, y: 50, scale: .92 }, { opacity: 1, y: 0, scale: 1, duration: .9, ease: 'power3.out', immediateRender: false }, m0.s); tl.to(bn, { opacity: 0, y: 30, duration: .6 }, m0.e + .15);
  programFx(Object.assign({ id: 'm07_0', t0: 1.15, tb: 2.15 }, TITLE_C))(tl, A, S, T);
  tl.to(A, Object.assign(pose(960, 540, 1.04), { duration: 3, ease: 'sine.inOut' }), m0.s);
  tl.to(A, Object.assign(pose(600, 330, 1.25), { duration: 1.7, ease: 'power2.inOut' }), L('m07_1').s - .3);
  tl.to(A, Object.assign(pose(1300, 420, 1.3), { duration: 1.7, ease: 'power2.inOut' }), m2.s - .3);
  // ---- B: 실제 앱 화면 설명 ----
  const first = L('m07_4'), lastB = L('m07_9');
  const B = el('div', '', { position: 'absolute', inset: 0, opacity: 0, zIndex: 4 }); S.appendChild(B);
  tl.to(A, { opacity: 0, duration: .8 }, first.s - .5); tl.to(B, { opacity: 1, duration: .8 }, first.s - .5);
  tl.to(B, { opacity: 0, duration: .8 }, lastB.e + .2); tl.fromTo(A, { opacity: 0 }, { opacity: 1, duration: .9, immediateRender: false }, m3.s - .4);
  tl.to(A, Object.assign(pose(1300, 430, 1.5), { duration: 2.2, ease: 'power2.inOut' }), m3.s);
  // 폰(오른쪽): 베젤 + 앱 화면 4장
  const PX = 1560, PY = 540, SW = 430, SH = 931, K = SW / 390;
  const phone = el('div', '', { position: 'absolute', left: (PX - SW / 2 - 14) + 'px', top: (PY - SH / 2 - 14) + 'px', width: (SW + 28) + 'px', height: (SH + 28) + 'px', borderRadius: '66px', background: '#11171a', boxShadow: '0 0 0 5px #6ee7b7, 0 0 90px rgba(58,240,168,.45), 0 40px 80px rgba(0,0,0,.6)' }); B.appendChild(phone);
  const scr = el('div', '', { position: 'absolute', left: '14px', top: '14px', width: SW + 'px', height: SH + 'px', borderRadius: '52px', overflow: 'hidden', background: '#fff' }); phone.appendChild(scr);
  const shots = { word: 'app_word', quiz: 'app_quiz', prayer: 'app_prayer', recite: 'app_recite' }, im = {};
  Object.keys(shots).forEach(k => { const e = el('img', '', { position: 'absolute', left: 0, top: 0, width: SW + 'px', height: SH + 'px', opacity: 0 }); e.src = 'stills/' + shots[k] + '.png'; scr.appendChild(e); im[k] = e; });
  phone.appendChild(el('div', '', { position: 'absolute', left: '50%', top: '26px', width: '110px', height: '30px', marginLeft: '-55px', borderRadius: '15px', background: '#000', zIndex: 3 }));
  tl.fromTo(phone, { opacity: 0, x: 120 }, { opacity: 1, x: 0, duration: 1.0, ease: 'power3.out', immediateRender: false }, first.s - .5);
  // 강조 테두리(앱 화면 좌표 → 영상 좌표)
  const hl = (x, y, w, h) => { const e = el('div', '', { position: 'absolute', left: (PX - SW / 2 + x * K - 18) + 'px', top: (PY - SH / 2 + y * K - 18) + 'px', width: (w * K + 36) + 'px', height: (h * K + 36) + 'px', border: '5px solid ' + Y, borderRadius: '28px', boxShadow: '0 0 0 4000px rgba(2,12,9,.58)', opacity: 0, zIndex: 6 }); B.appendChild(e); return e; };
  // 왼쪽 큰 글: 단계 번호 · 제목 · 부제
  const SEC = { word: ['01', '말씀', '새벽기도 매일성경'], quiz: ['02', '퀴즈', '읽은 본문에서 출제'], prayer: ['03', '기도', '엠아이피 성품기도'], recite: ['04', '암송', '성경 전체의 대표 구절'] };
  const grp = {};
  Object.keys(SEC).forEach(k => { const g = el('div', '', { position: 'absolute', left: '90px', top: '190px', width: '1000px', opacity: 0, zIndex: 8 }, '<div style="display:inline-block;padding:10px 34px;border-radius:50px;border:5px solid ' + G + ';color:' + G + ';font-size:58px;font-weight:900">' + SEC[k][0] + '</div><div style="font-size:190px;font-weight:900;color:#fff;line-height:1.05;margin-top:14px;text-shadow:0 8px 30px rgba(0,0,0,.5)">' + SEC[k][1] + '</div><div style="font-size:60px;font-weight:800;color:' + G + ';margin-top:8px">' + SEC[k][2] + '</div>'); B.appendChild(g); grp[k] = g; });
  const chipEl = txt => { const c = el('div', '', { position: 'absolute', left: '90px', top: '720px', width: '1000px', padding: '24px 40px', borderRadius: '30px', background: 'rgba(6,32,26,.88)', border: '4px solid rgba(58,240,168,.6)', fontSize: '58px', fontWeight: 900, color: '#fff', lineHeight: 1.3, opacity: 0, zIndex: 8 }, txt); B.appendChild(c); return c; };
  const hi = t => '<span style="color:' + Y + '">' + t + '</span>';
  // 문장별: [구역, 앱 화면, 강조 상자(앱 화면 좌표), 설명 칩]
  const LINES = [
    ['m07_4', 'word', 'word', [16, 112, 360, 90], '새벽기도에서 나누는 ' + hi('매일성경 본문')],
    ['m07_5', 'word', 'word', [16, 308, 360, 152], hi('미션의 중심') + ' · 퀴즈도 이 본문에서'],
    ['m07_6', 'quiz', 'quiz', [16, 216, 360, 78], '읽은 본문에서 ' + hi('문제') + '가 나와요'],
    ['m07_7', 'quiz', 'quiz', [16, 322, 360, 232], hi('정답') + '을 맞히면 점수가 쌓여요'],
    ['m07_8', 'prayer', 'prayer', [16, 122, 360, 76], hi('엠아이피 성품기도') + ' 중심'],
    ['m07_9', 'recite', 'recite', [16, 246, 360, 108], '오늘 본문이 아닌 ' + hi('성경 전체의 대표 구절')]];
  const secStart = { m07_4: 'word', m07_6: 'quiz', m07_8: 'prayer', m07_9: 'recite' };
  LINES.forEach(([id, sec, shot, box, txt], i) => {
    const l = L(id), h = hl.apply(null, box), c = chipEl(txt), prev = i > 0 ? LINES[i - 1] : null;
    if (secStart[id]) { Object.keys(grp).forEach(k => tl.to(grp[k], { opacity: k === sec ? 1 : 0, y: k === sec ? 0 : -20, duration: .7 }, l.s - .3)); tl.fromTo(grp[sec], { y: 40 }, { y: 0, duration: .9, ease: 'power3.out', immediateRender: false }, l.s - .3); }
    Object.keys(im).forEach(k => tl.set(im[k], { opacity: k === shot ? 1 : 0 }, l.s - .15));
    tl.fromTo(c, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .8, ease: 'power3.out', immediateRender: false }, l.s); tl.to(c, { opacity: 0, y: -10, duration: .5 }, l.e);
    tl.fromTo(h, { opacity: 0 }, { opacity: 1, duration: 1.3, ease: 'sine.inOut', immediateRender: false }, l.s + .2); tl.fromTo(h, { scale: .9 }, { scale: 1, duration: 1.3, ease: 'back.out(2.2)', immediateRender: false }, l.s + .35); tl.to(h, { opacity: 0, duration: .9, ease: 'sine.inOut' }, l.e);
  });
  twinkle(stars(S, [[80, 70, 1.3], [1820, 90, 1.5], [60, 980, 1.2], [1840, 960, 1.4]]));
  const v = el('div', '', { position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 62%, rgba(0,0,0,.38) 100%)', zIndex: 30 }); S.appendChild(v);
  tl.fromTo(S, { opacity: 0 }, { opacity: 1, duration: .5 }, 0); tl.to(S, { opacity: 0, duration: .5 }, T.total - .5);
};

// 강화 A 집중 표시: box=[x0,y0,x1,y1] (1920×1080 좌표)
function focusA(tl, S, o) {
  sfx(o.t, 'tok', .9);
  const D = o.dur || 1.3, NS = 'http://www.w3.org/2000/svg', C = '#ff4fa3', L = o.L || 52, W = o.w || 15, G = o.g || 92, [x0, y0, x1, y1] = o.box;
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', 1920); svg.setAttribute('height', 1080); svg.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;overflow:visible;z-index:20'; S.appendChild(svg);
  const mk = (d, extra) => { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); e.setAttribute('stroke', C); e.setAttribute('stroke-width', W); e.setAttribute('stroke-linecap', o.cap || 'round'); e.setAttribute('stroke-linejoin', o.cap ? 'miter' : 'round'); e.setAttribute('fill', 'none'); if (extra) Object.keys(extra).forEach(k => e.setAttribute(k, extra[k])); e.style.opacity = 0; svg.appendChild(e); return e; };
  const HL = L * (o.hr || 1), cs = [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].map(c => ({ e: mk('M' + c[0] + ' ' + (c[1] + c[3] * L) + ' L' + c[0] + ' ' + c[1] + ' L' + (c[0] + c[2] * HL) + ' ' + c[1]), dx: c[2], dy: c[3] }));
  cs.forEach(c => { tl.fromTo(c.e, { x: -c.dx * G, y: -c.dy * G, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: D, ease: 'back.out(2.2)', immediateRender: false }, o.t); });
  const UO = o.ul == null ? 22 : o.ul, ul = mk('M' + (x0 + 20) + ' ' + (y1 + UO) + ' L' + (x1 - 20) + ' ' + (y1 + UO), Object.assign({ pathLength: 1, stroke: '#1f6bff' }, o.ulw ? { 'stroke-width': o.ulw } : {})); ul.style.strokeDasharray = '1'; ul.style.strokeDashoffset = '1';
  tl.set(ul, { opacity: 1 }, o.t + D - .3); tl.to(ul, { strokeDashoffset: 0, duration: D * .6, ease: 'power2.inOut' }, o.t + D - .3);
  tl.to(svg, { opacity: 0, duration: o.fade || 1.0, ease: 'sine.inOut' }, o.tOut);
}

// 18번 가족팀: 왼쪽 제목·설명 카드(시안 2-B) + 폰 오른쪽. 「오늘 완료」 카드는 코너 괄호 + 밑줄로 짚는다(강화 A)
BUILDERS.n13_family = (tl, T) => {
  const S = $('#stage'), Y = '#ff4fa3', s1 = LN('s01'), s2 = LN('s02');
  const cam = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '0 0' }); S.appendChild(cam);
  const img = el('img', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); img.src = 'stills/C_가족팀_B.png'; cam.appendChild(img);
  gsap.set(cam, pose(960, 540, 1.0));
  // 제목 카드
  const card = el('div', '', { position: 'absolute', left: '96px', top: '288px', width: '824px', height: '524px', borderRadius: '44px', background: 'rgba(11,42,34,.93)', border: '4px solid rgba(62,231,168,.35)', opacity: 0, zIndex: 8 });
  const bar = el('div', '', { position: 'absolute', left: '36px', top: '40px', width: '16px', height: '444px', borderRadius: '8px', background: Y, transformOrigin: '50% 0' });
  const t1 = el('div', '', { position: 'absolute', left: '84px', top: '34px', fontSize: '44px', fontWeight: 900, color: '#ffd0e6', whiteSpace: 'nowrap' }, '우리 팀 · 가족팀');
  const t2 = el('div', '', { position: 'absolute', left: '84px', top: '102px', fontSize: '128px', fontWeight: 900, color: '#3ee7a8', whiteSpace: 'nowrap', textShadow: '0 6px 20px rgba(0,0,0,.6)' }, '가족팀');
  const t3 = el('div', '', { position: 'absolute', left: '84px', top: '278px', fontSize: '56px', fontWeight: 900, color: '#fff', lineHeight: 1.35, whiteSpace: 'nowrap' }, '가족이 한 팀이 되어<br>서로의 오늘을 지켜봐요');
  [bar, t1, t2, t3].forEach(e => card.appendChild(e)); S.appendChild(card);
  tl.fromTo(card, { opacity: 0, x: -60 }, { opacity: 1, x: 0, duration: 1.0, ease: 'power3.out', immediateRender: false }, .3);
  tl.fromTo(bar, { scaleY: 0 }, { scaleY: 1, duration: .9, ease: 'power2.out', immediateRender: false }, .6);
  [t1, t2, t3].forEach((e, i) => tl.fromTo(e, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .8, ease: 'power2.out', immediateRender: false }, .7 + i * .35));
  // 집중 표시(강화 A): 코너 괄호가 바깥에서 조여들며 살짝 튕기듯 멈추고, 이어 분홍 밑줄이 그어진다(번짐 · 이중선 없음)
  focusA(tl, S, { box: [1280, 266, 1768, 514], t: s2.s + .1, tOut: LN('s02b').e - .5 });
  ambient(S, tl, T);
};

// 19번 친구팀: 왼쪽 제목 카드(시안 1) + 폰 오른쪽. 친구 둘 카드를 코너 괄호 + 밑줄로 짚고, 둘째 문장에서 「같은 부서 안에서만 가능」이 분홍으로 뜬다
BUILDERS.n14_friend = (tl, T) => {
  const S = $('#stage'), Y = '#ff4fa3', s3 = LN('s03'), s4 = LN('s04');
  const cam = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '0 0' }); S.appendChild(cam);
  const img = el('img', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); img.src = 'stills/D_친구팀_B.png'; cam.appendChild(img);
  const card = el('div', '', { position: 'absolute', left: '96px', top: '212px', width: '824px', height: '624px', borderRadius: '44px', background: 'rgba(11,42,34,.93)', border: '4px solid rgba(62,231,168,.35)', opacity: 0, zIndex: 8 });
  const bar = el('div', '', { position: 'absolute', left: '36px', top: '40px', width: '16px', height: '544px', borderRadius: '8px', background: Y, transformOrigin: '50% 0' });
  const t1 = el('div', '', { position: 'absolute', left: '84px', top: '34px', fontSize: '44px', fontWeight: 900, color: '#ffd0e6', whiteSpace: 'nowrap' }, '우리 팀 · 친구팀');
  const t2 = el('div', '', { position: 'absolute', left: '84px', top: '102px', fontSize: '128px', fontWeight: 900, color: '#3ee7a8', whiteSpace: 'nowrap', textShadow: '0 6px 20px rgba(0,0,0,.6)' }, '친구팀');
  const t3 = el('div', '', { position: 'absolute', left: '84px', top: '278px', fontSize: '56px', fontWeight: 900, color: '#fff', lineHeight: 1.35, whiteSpace: 'nowrap' }, '친구 둘이 짝이 되어<br>서로를 이끌어 줘요');
  const t4 = el('div', '', { position: 'absolute', left: '84px', top: '470px', fontSize: '56px', fontWeight: 900, color: '#ff7fbc', whiteSpace: 'nowrap', opacity: 0 }, '같은 부서 안에서만 가능');
  [bar, t1, t2, t3, t4].forEach(e => card.appendChild(e)); S.appendChild(card);
  tl.fromTo(card, { opacity: 0, x: -60 }, { opacity: 1, x: 0, duration: 1.0, ease: 'power3.out', immediateRender: false }, .3);
  tl.fromTo(bar, { scaleY: 0 }, { scaleY: 1, duration: .9, ease: 'power2.out', immediateRender: false }, .6);
  [t1, t2, t3].forEach((e, i) => tl.fromTo(e, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .8, ease: 'power2.out', immediateRender: false }, .7 + i * .35));
  tl.fromTo(t4, { opacity: 0, y: 24, scale: .96 }, { opacity: 1, y: 0, scale: 1, duration: .9, ease: 'back.out(1.6)', immediateRender: false }, s4.s + 1.2);
  // 집중 표시(강화 A): 폰 위 친구 둘 카드
  focusA(tl, S, { box: [1275, 266, 1770, 524], t: s3.s + .1, tOut: s4.e - .5 });
  ambient(S, tl, T);
};

// 20번 쪽지: 왼쪽 제목 카드(시안 3) + 폰 오른쪽. 첫 문장에서 폰 위 쪽지 카드를 코너 괄호 + 밑줄로 짚고, 둘째 문장에서 「대화가 말풍선으로 쌓여요」가 분홍으로 뜬다
BUILDERS.n15_note = (tl, T) => {
  const S = $('#stage'), Y = '#ff4fa3', s5 = LN('s05'), s6 = LN('s06');
  const cam = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '0 0' }); S.appendChild(cam);
  const img = el('img', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); img.src = 'stills/E_쪽지_B.png'; cam.appendChild(img);
  const card = el('div', '', { position: 'absolute', left: '96px', top: '212px', width: '824px', height: '624px', borderRadius: '44px', background: 'rgba(11,42,34,.93)', border: '4px solid rgba(62,231,168,.35)', opacity: 0, zIndex: 8 });
  const bar = el('div', '', { position: 'absolute', left: '36px', top: '40px', width: '16px', height: '544px', borderRadius: '8px', background: Y, transformOrigin: '50% 0' });
  const t1 = el('div', '', { position: 'absolute', left: '84px', top: '34px', fontSize: '44px', fontWeight: 900, color: '#ffd0e6', whiteSpace: 'nowrap' }, '소통');
  const t2 = el('div', '', { position: 'absolute', left: '84px', top: '102px', fontSize: '128px', fontWeight: 900, color: '#3ee7a8', whiteSpace: 'nowrap', textShadow: '0 6px 20px rgba(0,0,0,.6)' }, '쪽지');
  const t3 = el('div', '', { position: 'absolute', left: '84px', top: '278px', fontSize: '56px', fontWeight: 900, color: '#fff', lineHeight: 1.35, whiteSpace: 'nowrap' }, '쪽지 한 장이면 돼요<br>상대 폰에 바로 도착해요');
  const t4 = el('div', '', { position: 'absolute', left: '84px', top: '470px', fontSize: '56px', fontWeight: 900, color: '#ff7fbc', whiteSpace: 'nowrap', opacity: 0 }, '대화가 말풍선으로 쌓여요');
  [bar, t1, t2, t3, t4].forEach(e => card.appendChild(e)); S.appendChild(card);
  tl.fromTo(card, { opacity: 0, x: -60 }, { opacity: 1, x: 0, duration: 1.0, ease: 'power3.out', immediateRender: false }, .3);
  tl.fromTo(bar, { scaleY: 0 }, { scaleY: 1, duration: .9, ease: 'power2.out', immediateRender: false }, .6);
  [t1, t2, t3].forEach((e, i) => tl.fromTo(e, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .8, ease: 'power2.out', immediateRender: false }, .7 + i * .35));
  tl.fromTo(t4, { opacity: 0, y: 24, scale: .96 }, { opacity: 1, y: 0, scale: 1, duration: .9, ease: 'back.out(1.6)', immediateRender: false }, s6.s + 4.4);
  // 집중 표시(강화 A): 폰 위 쪽지 카드
  focusA(tl, S, { box: [1280, 276, 1740, 514], t: s5.s + .1, tOut: s6.e - .5 });
  ambient(S, tl, T);
};

// 21번 응원 문구 예시: 왼쪽 위 제목 카드(시안 3) + 원래 캐릭터 말풍선 유지, 말풍선 세 개를 문장 순서대로 짚는다(분홍 괄호 + 파랑 밑줄)
BUILDERS.n16_cheer = (tl, T) => {
  const S = $('#stage'), Y = '#ff4fa3', x2 = LN('x02');
  const img = el('img', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); img.src = 'stills/S13.png'; S.appendChild(img);
  const card = el('div', '', { position: 'absolute', left: '56px', top: '88px', width: '864px', height: '464px', borderRadius: '44px', background: '#0b2a22', border: '4px solid rgba(62,231,168,.35)', opacity: 0, zIndex: 8 });
  const bar = el('div', '', { position: 'absolute', left: '76px', top: '40px', width: '16px', height: '384px', borderRadius: '8px', background: Y, transformOrigin: '50% 0' });
  const t1 = el('div', '', { position: 'absolute', left: '124px', top: '34px', fontSize: '44px', fontWeight: 900, color: '#ffd0e6', whiteSpace: 'nowrap' }, '소통 · 응원');
  const t2 = el('div', '', { position: 'absolute', left: '124px', top: '102px', fontSize: '120px', fontWeight: 900, color: '#3ee7a8', whiteSpace: 'nowrap', textShadow: '0 6px 20px rgba(0,0,0,.6)' }, '응원 문구');
  const t3 = el('div', '', { position: 'absolute', left: '124px', top: '262px', fontSize: '56px', fontWeight: 900, color: '#fff', lineHeight: 1.35, whiteSpace: 'nowrap' }, '무슨 말을 보낼지<br>몰라도 괜찮아요');
  [bar, t1, t2, t3].forEach(e => card.appendChild(e)); S.appendChild(card);
  tl.fromTo(card, { opacity: 0, x: -60 }, { opacity: 1, x: 0, duration: 1.0, ease: 'power3.out', immediateRender: false }, .3);
  tl.fromTo(bar, { scaleY: 0 }, { scaleY: 1, duration: .9, ease: 'power2.out', immediateRender: false }, .6);
  [t1, t2, t3].forEach((e, i) => tl.fromTo(e, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .8, ease: 'power2.out', immediateRender: false }, .7 + i * .35));
  // 말풍선 세 개: 「오늘도 한 장…」 → 「멈춰도 괜찮아요…」 → 「당신이 자랑스럽습니다」
  const B = [[1236, 244, 1724, 396], [1236, 468, 1724, 620], [1236, 692, 1724, 844]], TT = [.1, 2.5, 4.9];
  B.forEach((b, i) => focusA(tl, S, { box: b, w: 13, g: 80, t: x2.s + TT[i], tOut: i < 2 ? x2.s + TT[i + 1] - .2 : x2.e - .1 }));
  ambient(S, tl, T);
};

// 22번 보내는 마음: 왼쪽 제목 카드(시안 2) + 폰 오른쪽. 첫 문장에서 응원 문구 카드, 둘째 문장에서 보내기 버튼을 짚는다(분홍 괄호 + 파랑 밑줄)
BUILDERS.n17_send = (tl, T) => {
  const S = $('#stage'), Y = '#ff4fa3', y1 = LN('y01'), y2 = LN('y02');
  const img = el('img', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); img.src = 'stills/X_응원보내기_B.png'; S.appendChild(img);
  const card = el('div', '', { position: 'absolute', left: '96px', top: '228px', width: '824px', height: '624px', borderRadius: '44px', background: 'rgba(11,42,34,.93)', border: '4px solid rgba(62,231,168,.35)', opacity: 0, zIndex: 8 });
  const bar = el('div', '', { position: 'absolute', left: '36px', top: '40px', width: '16px', height: '544px', borderRadius: '8px', background: Y, transformOrigin: '50% 0' });
  const t1 = el('div', '', { position: 'absolute', left: '84px', top: '34px', fontSize: '44px', fontWeight: 900, color: '#ffd0e6', whiteSpace: 'nowrap' }, '소통 · 응원');
  const t2 = el('div', '', { position: 'absolute', left: '84px', top: '102px', fontSize: '120px', fontWeight: 900, color: '#3ee7a8', whiteSpace: 'nowrap', textShadow: '0 6px 20px rgba(0,0,0,.6)' }, '응원 보내기');
  const t3 = el('div', '', { position: 'absolute', left: '84px', top: '270px', fontSize: '56px', fontWeight: 900, color: '#fff', lineHeight: 1.35, whiteSpace: 'nowrap' }, '한 줄이면 돼요<br>보내는 마음이 시작이에요');
  const t4 = el('div', '', { position: 'absolute', left: '84px', top: '460px', fontSize: '56px', fontWeight: 900, color: '#ff7fbc', whiteSpace: 'nowrap', opacity: 0 }, '보내는 쪽도 용기가 필요해요');
  [bar, t1, t2, t3, t4].forEach(e => card.appendChild(e)); S.appendChild(card);
  tl.fromTo(card, { opacity: 0, x: -60 }, { opacity: 1, x: 0, duration: 1.0, ease: 'power3.out', immediateRender: false }, .3);
  tl.fromTo(bar, { scaleY: 0 }, { scaleY: 1, duration: .9, ease: 'power2.out', immediateRender: false }, .6);
  [t1, t2, t3].forEach((e, i) => tl.fromTo(e, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .8, ease: 'power2.out', immediateRender: false }, .7 + i * .35));
  tl.fromTo(t4, { opacity: 0, y: 24, scale: .96 }, { opacity: 1, y: 0, scale: 1, duration: .9, ease: 'back.out(1.6)', immediateRender: false }, y1.s + 1.2);
  focusA(tl, S, { box: [1290, 250, 1712, 424], w: 13, g: 80, t: y1.s + .1, tOut: y2.s + 1.9 });
  focusA(tl, S, { box: [1186, 424, 1512, 540], w: 13, g: 80, t: y2.s + 2.4, tOut: y2.e - .3 });
  ambient(S, tl, T);
};

// 24번 응원 도착: 왼쪽 제목 카드(시안 2) + 폰 오른쪽. 첫 문장에서 도착한 응원 카드를 짚고(분홍 괄호 + 파랑 밑줄), 마지막 문장에서 분홍 「멈춘 자리에서, 다시 한 걸음」이 뜬다
BUILDERS.n19_arrive = (tl, T) => {
  const S = $('#stage'), Y = '#ff4fa3', f1 = LN('f01'), f2 = LN('f02'), f3 = LN('f03');
  const img = el('img', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); img.src = 'stills/F_응원도착_B.png'; S.appendChild(img);
  const card = el('div', '', { position: 'absolute', left: '96px', top: '228px', width: '824px', height: '624px', borderRadius: '44px', background: 'rgba(11,42,34,.93)', border: '4px solid rgba(62,231,168,.35)', opacity: 0, zIndex: 8 });
  const bar = el('div', '', { position: 'absolute', left: '36px', top: '40px', width: '16px', height: '544px', borderRadius: '8px', background: Y, transformOrigin: '50% 0' });
  const t1 = el('div', '', { position: 'absolute', left: '84px', top: '34px', fontSize: '44px', fontWeight: 900, color: '#ffd0e6', whiteSpace: 'nowrap' }, '소통 · 응원');
  const t2 = el('div', '', { position: 'absolute', left: '84px', top: '102px', fontSize: '120px', fontWeight: 900, color: '#3ee7a8', whiteSpace: 'nowrap', textShadow: '0 6px 20px rgba(0,0,0,.6)' }, '응원 도착');
  const t3 = el('div', '', { position: 'absolute', left: '84px', top: '270px', fontSize: '56px', fontWeight: 900, color: '#fff', lineHeight: 1.35, whiteSpace: 'nowrap' }, '폰이 울리고<br>응원이 도착해요');
  const t4 = el('div', '', { position: 'absolute', left: '84px', top: '460px', fontSize: '56px', fontWeight: 900, color: '#ff7fbc', whiteSpace: 'nowrap', opacity: 0 }, '멈춘 자리에서, 다시 한 걸음');
  [bar, t1, t2, t3, t4].forEach(e => card.appendChild(e)); S.appendChild(card);
  tl.fromTo(card, { opacity: 0, x: -60 }, { opacity: 1, x: 0, duration: 1.0, ease: 'power3.out', immediateRender: false }, .3);
  tl.fromTo(bar, { scaleY: 0 }, { scaleY: 1, duration: .9, ease: 'power2.out', immediateRender: false }, .6);
  [t1, t2, t3].forEach((e, i) => tl.fromTo(e, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .8, ease: 'power2.out', immediateRender: false }, .7 + i * .35));
  tl.fromTo(t4, { opacity: 0, y: 24, scale: .96 }, { opacity: 1, y: 0, scale: 1, duration: .9, ease: 'back.out(1.6)', immediateRender: false }, f3.s + .1);
  focusA(tl, S, { box: [1282, 226, 1768, 516], w: 13, g: 80, t: f1.s + .1, tOut: f2.e - .3 });
  ambient(S, tl, T);
};

// 26번 답장 응원: 왼쪽 제목 카드(시안 2) + 폰 오른쪽. 받은 응원 카드 → 「답장 응원」 버튼 순서로 짚고, 둘째 문장에서 분홍 「주고받을수록 커져요」가 뜬다
BUILDERS.n21_reply = (tl, T) => {
  const S = $('#stage'), Y = '#ff4fa3', r1 = LN('r01'), r2 = LN('r02');
  const img = el('img', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); img.src = 'stills/G_B.png'; S.appendChild(img);
  const card = el('div', '', { position: 'absolute', left: '96px', top: '228px', width: '824px', height: '624px', borderRadius: '44px', background: 'rgba(11,42,34,.93)', border: '4px solid rgba(62,231,168,.35)', opacity: 0, zIndex: 8 });
  const bar = el('div', '', { position: 'absolute', left: '36px', top: '40px', width: '16px', height: '544px', borderRadius: '8px', background: Y, transformOrigin: '50% 0' });
  const t1 = el('div', '', { position: 'absolute', left: '84px', top: '34px', fontSize: '44px', fontWeight: 900, color: '#ffd0e6', whiteSpace: 'nowrap' }, '소통 · 응원');
  const t2 = el('div', '', { position: 'absolute', left: '84px', top: '102px', fontSize: '120px', fontWeight: 900, color: '#3ee7a8', whiteSpace: 'nowrap', textShadow: '0 6px 20px rgba(0,0,0,.6)' }, '답장 응원');
  const t3 = el('div', '', { position: 'absolute', left: '84px', top: '270px', fontSize: '56px', fontWeight: 900, color: '#fff', lineHeight: 1.35, whiteSpace: 'nowrap' }, '받은 응원에<br>바로 돌려줄 수 있어요');
  const t4 = el('div', '', { position: 'absolute', left: '84px', top: '460px', fontSize: '56px', fontWeight: 900, color: '#ff7fbc', whiteSpace: 'nowrap', opacity: 0 }, '주고받을수록 커져요');
  [bar, t1, t2, t3, t4].forEach(e => card.appendChild(e)); S.appendChild(card);
  tl.fromTo(card, { opacity: 0, x: -60 }, { opacity: 1, x: 0, duration: 1.0, ease: 'power3.out', immediateRender: false }, .3);
  tl.fromTo(bar, { scaleY: 0 }, { scaleY: 1, duration: .9, ease: 'power2.out', immediateRender: false }, .6);
  [t1, t2, t3].forEach((e, i) => tl.fromTo(e, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .8, ease: 'power2.out', immediateRender: false }, .7 + i * .35));
  tl.fromTo(t4, { opacity: 0, y: 24, scale: .96 }, { opacity: 1, y: 0, scale: 1, duration: .9, ease: 'back.out(1.6)', immediateRender: false }, r2.s + .1);
  focusA(tl, S, { box: [1290, 222, 1768, 424], w: 13, g: 80, t: r1.s + .1, tOut: r1.s + 1.9 });
  focusA(tl, S, { box: [1252, 424, 1444, 514], w: 11, L: 34, g: 60, t: r1.s + 2.1, tOut: r2.s + .4 });
  ambient(S, tl, T);
};

// 나비 한 마리(분홍 날개, 흰 몸 · 더듬이): 1920 좌표 기준 크기 약 120px
function butterflyEl(parent, col) {
  const NS = 'http://www.w3.org/2000/svg', d = el('div', '', { position: 'absolute', left: '-60px', top: '-60px', width: '120px', height: '120px', opacity: 0, zIndex: 25, pointerEvents: 'none' });
  d.innerHTML = '<svg viewBox="-30 -30 60 60" width="120" height="120"><g class="wg"><ellipse cx="-12" cy="-9" rx="13" ry="11" fill="' + col + '"/><ellipse cx="12" cy="-9" rx="13" ry="11" fill="' + col + '"/><ellipse cx="-9" cy="9" rx="9.5" ry="8.5" fill="' + col + '" opacity=".85"/><ellipse cx="9" cy="9" rx="9.5" ry="8.5" fill="' + col + '" opacity=".85"/></g><rect x="-2" y="-14" width="4" height="30" rx="2" fill="#fff"/><path d="M-1 -14 Q-7 -26 -13 -26 M1 -14 Q7 -26 13 -26" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>';
  parent.appendChild(d); return d;
}
// 나비가 (x0,y0)에서 (x1,y1)로 날아가(dur초, 곡선) 앉아 날개를 펴고, tOut 에 사라진다
function butterflyFly(tl, S, o) {
  const b = butterflyEl(S, '#ff4fa3'), wg = b.querySelector('.wg');
  gsap.set(b, { x: o.x0, y: o.y0, rotation: o.r0 || 0, scale: .8 });
  tl.set(b, { opacity: 1 }, o.t);
  tl.to(b, { x: o.x1, duration: o.dur, ease: 'sine.inOut' }, o.t);
  tl.to(b, { y: o.y1, duration: o.dur, ease: o.yEase || 'power2.out' }, o.t);
  tl.to(b, { rotation: o.r1 || 20, scale: 1, duration: o.dur, ease: 'sine.inOut' }, o.t);
  tl.fromTo(wg, { scaleX: 1 }, { scaleX: .45, duration: .16, repeat: Math.floor(o.dur / .16) + 4, yoyo: true, svgOrigin: '0 0', ease: 'sine.inOut', immediateRender: false }, o.t);
  tl.to(b, { opacity: 0, duration: 1.0, ease: 'sine.inOut' }, o.tOut);
  return b;
}
// 27번 파문(나비효과): 왼쪽 제목 카드 + 오른쪽 파문 그림. 나비가 폰에서 날아가 앉고, 앉은 자리에 분홍 괄호 + 파랑 밑줄(가족 → 친구 → 부서)
BUILDERS.n22_ripple = (tl, T) => {
  const S = $('#stage'), Y = '#ff4fa3', p1 = LN('p01'), p2 = LN('p02');
  const img = el('img', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); img.src = 'stills/S11.png'; S.appendChild(img);
  const card = el('div', '', { position: 'absolute', left: '48px', top: '72px', width: '744px', height: '600px', borderRadius: '44px', background: '#0b2a22', border: '4px solid rgba(62,231,168,.35)', opacity: 0, zIndex: 8 });
  const bar = el('div', '', { position: 'absolute', left: '40px', top: '40px', width: '16px', height: '520px', borderRadius: '8px', background: Y, transformOrigin: '50% 0' });
  const mk = (top, size, color, txt, extra) => el('div', '', Object.assign({ position: 'absolute', left: '96px', top: top + 'px', fontSize: size + 'px', fontWeight: 900, color, whiteSpace: 'nowrap' }, extra || {}), txt);
  const t1 = mk(32, 44, '#ffd0e6', '소통 · 응원'), a1 = mk(96, 68, '#fff', '응원이'), a2 = mk(176, 88, '#3ee7a8', '나비효과처럼', { textShadow: '0 6px 20px rgba(0,0,0,.6)' }), a3 = mk(296, 68, '#fff', '퍼져 가요'), a4 = mk(452, 56, '#ff7fbc', '우리 모임 전체로', { opacity: 0 });
  [bar, t1, a1, a2, a3, a4].forEach(e => card.appendChild(e)); S.appendChild(card);
  tl.fromTo(card, { opacity: 0, x: -60 }, { opacity: 1, x: 0, duration: 1.0, ease: 'power3.out', immediateRender: false }, .3);
  tl.fromTo(bar, { scaleY: 0 }, { scaleY: 1, duration: .9, ease: 'power2.out', immediateRender: false }, .6);
  [t1, a1, a2, a3].forEach((e, i) => tl.fromTo(e, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .8, ease: 'power2.out', immediateRender: false }, .7 + i * .3));
  tl.fromTo(a4, { opacity: 0, y: 24, scale: .96 }, { opacity: 1, y: 0, scale: 1, duration: .9, ease: 'back.out(1.6)', immediateRender: false }, p2.s + 4.4);
  // 점선 길(나비가 지나갈 곳)
  const NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg'); sv.setAttribute('width', 1920); sv.setAttribute('height', 1080); sv.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;overflow:visible;z-index:18'; S.appendChild(sv);
  const trail = (d, t, tOut) => { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); e.setAttribute('stroke', '#ff4fa3'); e.setAttribute('stroke-width', 6); e.setAttribute('stroke-dasharray', '4 18'); e.setAttribute('stroke-linecap', 'round'); e.setAttribute('fill', 'none'); e.style.opacity = 0; sv.appendChild(e); tl.fromTo(e, { opacity: 0 }, { opacity: .8, duration: .6, immediateRender: false }, t); tl.to(e, { opacity: 0, duration: 1.0 }, tOut); };
  const X0 = 1076, Y0 = 600;
  // 가족(엄마 · 아이) — 문장 「그 사람의 가족에게」
  const tf = p2.s + .6, tF = p2.s + 3.5;
  focusA(tl, S, { box: [1188, 512, 1376, 756], w: 13, L: 44, g: 70, t: tf + 1.3, tOut: tF });
  focusA(tl, S, { box: [1396, 768, 1584, 1000], w: 13, L: 44, g: 70, t: tf + 1.3, tOut: tF });
  butterflyFly(tl, S, { x0: X0, y0: Y0, x1: 1376, y1: 512, t: tf, dur: 1.3, tOut: tF, r1: 25 }); trail('M' + X0 + ' ' + Y0 + ' C1160 600 1260 580 1376 540', tf, tF);
  butterflyFly(tl, S, { x0: X0, y0: Y0, x1: 1584, y1: 768, t: tf, dur: 1.3, tOut: tF, r1: 20 }); trail('M' + X0 + ' ' + Y0 + ' C1200 700 1400 740 1584 790', tf, tF);
  // 친구 — 「친구에게」
  const tg = p2.s + 2.3, tG = p2.s + 4.5;
  focusA(tl, S, { box: [1396, 296, 1584, 524], w: 13, L: 44, g: 70, t: tg + 1.3, tOut: tG });
  butterflyFly(tl, S, { x0: X0, y0: Y0, x1: 1584, y1: 296, t: tg, dur: 1.3, tOut: tG, r1: 30 }); trail('M' + X0 + ' ' + Y0 + ' C1200 430 1380 330 1584 320', tg, tG);
  // 모임(부서) — 「우리 모임 전체로」
  const th = p2.s + 3.9;
  focusA(tl, S, { box: [1626, 512, 1818, 766], w: 13, L: 44, g: 70, t: th + 1.3, tOut: T.total - .6 });
  butterflyFly(tl, S, { x0: X0, y0: Y0, x1: 1818, y1: 512, t: th, dur: 1.5, tOut: T.total - .6, r1: 25, yEase: 'sine.inOut' }); trail('M' + X0 + ' ' + Y0 + ' C1250 200 1600 220 1818 540', th, T.total - 1.0);
  ambient(S, tl, T);
};

// 28번 세대 행진(시안 1): 글자 분홍(번짐 없음) + 영아부 → 장년부 순서로 한 부서씩 분홍 괄호 + 파랑 밑줄. 총 길이는 나레이션 기준 그대로.
BUILDERS.n23_gen = (tl, T) => {
  const S = $('#stage'), q1 = LN('q01'), q2 = LN('q02');
  const img = el('img', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); img.src = 'stills/S12g.png'; S.appendChild(img);
  const cover = el('div', '', { position: 'absolute', left: '640px', top: '482px', width: '640px', height: '190px', background: '#0c4838', boxShadow: '0 0 44px 34px #0c4838', zIndex: 4, opacity: 0 }); S.appendChild(cover);
  const a1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '480px', textAlign: 'center', fontSize: '66px', fontWeight: 900, color: '#fff', opacity: 0, zIndex: 5, whiteSpace: 'nowrap' }, '영아부부터 장년부까지');
  const a2 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '566px', textAlign: 'center', fontSize: '100px', fontWeight: 900, color: '#ff4fa3', opacity: 0, zIndex: 5, whiteSpace: 'nowrap' }, '누구나, 함께');
  S.appendChild(a1); S.appendChild(a2);
  tl.set(cover, { opacity: 1 }, 0);
  tl.fromTo(a1, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .7, ease: 'power2.out', immediateRender: false }, .5);
  tl.fromTo(a2, { opacity: 0, y: 24, scale: .96 }, { opacity: 1, y: 0, scale: 1, duration: .8, ease: 'back.out(1.6)', immediateRender: false }, q1.e - 1.2);
  const G = { 영아부: [360, 940], 유아부: [405, 710], 유치부: [535, 515], 유년부: [730, 385], 초등부: [960, 340], 중등부: [1190, 385], 고등부: [1385, 515], 청년부: [1515, 710], 장년부: [1560, 940] };
  const box = n => [G[n][0] - 92, G[n][1] - 92, G[n][0] + 92, G[n][1] + 66];
  const names = ['영아부', '유아부', '유치부', '유년부', '초등부', '중등부', '고등부', '청년부', '장년부'];
  names.forEach((n, i) => { const t0 = q1.s + .1 + i * .42; focusA(tl, S, { box: box(n), w: 11, L: 36, g: 60, dur: .7, fade: .5, t: t0, tOut: t0 + 1.0 }); });
  // 둘째 문장: 아이(유년부) → 청년부 → 어른(장년부)
  [['유년부', .2], ['청년부', 1.3], ['장년부', 2.4]].forEach(([n, d], k) => { const t0 = q2.s + d; focusA(tl, S, { box: box(n), w: 11, L: 36, g: 60, dur: .8, fade: k == 2 ? .6 : .5, t: t0, tOut: k == 2 ? T.total - .9 : t0 + 1.2 }); });
  ambient(S, tl, T);
};

// 29번 S9 연계(시안 A, 미드나이트 블루): 세 원(하늘 · 인디고 · 민트)이 차례로 떠오르고, 첫 문장 끝에 가운데 「하나로」를 분홍 괄호 + 링으로 강조, 마지막 문장에서 알약 「폰에 바로가기」
BUILDERS.n24_s9 = (tl, T) => {
  const S = $('#stage'), m1 = LN('m11_1'), m2 = LN('m11_2'), m3 = LN('m11_3'), PK = '#ff4fa3';
  S.style.background = 'radial-gradient(ellipse at 50% 45%, #16406b, #0a1e36 75%)';
  const grid = el('div', '', { position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(255,255,255,.04) 2px,transparent 2px),linear-gradient(90deg,rgba(255,255,255,.04) 2px,transparent 2px)', backgroundSize: '96px 96px' }); S.appendChild(grid);
  const title = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '110px', textAlign: 'center', fontSize: '96px', fontWeight: 900, color: '#fff', whiteSpace: 'nowrap', opacity: 0 }, '아이도 어른도, <span style="color:#34d399">교회</span>가 하나로');
  S.appendChild(title); tl.fromTo(title, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .7, ease: 'power2.out', immediateRender: false }, .3);
  const circ = (cx, cy, col) => { const d = el('div', '', { position: 'absolute', left: (cx - 194) + 'px', top: (cy - 194) + 'px', width: '388px', height: '388px', borderRadius: '50%', background: col, opacity: 0, mixBlendMode: 'screen' }); S.appendChild(d); return d; };
  const cA = circ(840, 525, '#38bdf8'), cB = circ(1080, 525, '#818cf8'), cC = circ(960, 710, '#34d399');
  const pop = (d, t, to) => tl.fromTo(d, { opacity: 0, scale: .6 }, { opacity: to, scale: 1, duration: .8, ease: 'back.out(1.6)', immediateRender: false }, t);
  pop(cA, m1.s + .1, .42); pop(cB, m1.s + .8, .42); pop(cC, m1.s + 1.5, .42);
  const face = (img, cx, cy, r, t, crop) => { const d = el('div', '', { position: 'absolute', left: (cx - r) + 'px', top: (cy - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', border: '6px solid rgba(255,255,255,.85)', boxSizing: 'border-box', overflow: 'hidden', background: '#fdfcf7', opacity: 0, zIndex: 3, boxShadow: '0 14px 28px rgba(0,0,0,.35)' });
    if (crop) { d.style.backgroundImage = 'url(stills/S9.png)'; d.style.backgroundSize = '1920px 1080px'; d.style.backgroundPosition = '-' + (cx - r) + 'px -' + (cy - r) + 'px'; } else d.innerHTML = '<img src="assets/' + img + '.png" style="width:100%;height:100%;display:block">';
    S.appendChild(d); tl.fromTo(d, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, t); return d; };
  face('유년부', 724, 456, 76, m1.s + .3); face('엄마', 1196, 456, 76, m1.s + 1.0); face('', 960, 820, 76, m1.s + 1.7, true);
  const lab = (x, y, a, b, t) => { const d = el('div', '', { position: 'absolute', left: (x - 200) + 'px', top: y + 'px', width: '400px', textAlign: 'center', opacity: 0, zIndex: 4 }, '<div style="font-size:46px;font-weight:900;color:#fff">' + a + '</div><div style="font-size:34px;font-weight:700;color:#cfe3f5;margin-top:6px">' + b + '</div>'); S.appendChild(d); tl.fromTo(d, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .6, immediateRender: false }, t); };
  lab(580, 520, '아이', '함께 도전해요', m2.s + .1); lab(1340, 520, '어른', '곁에서 응원해요', m2.s + 1.6); lab(1250, 790, '교회', '주일학교가 함께해요', m2.s + 3.1);
  const ctr = el('div', '', { position: 'absolute', left: '844px', top: '468px', width: '232px', height: '232px', borderRadius: '50%', background: '#fff', color: '#0b3a5e', fontSize: '56px', fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 12px 30px rgba(0,0,0,.3)', opacity: 0, zIndex: 3 }, '하나로');
  S.appendChild(ctr); tl.fromTo(ctr, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .7, ease: 'back.out(1.6)', immediateRender: false }, m1.e - 1.1);
  // 첫 문장 끝: 가운데 「하나로」 분홍 괄호 + 퍼지는 링
  const NS = 'http://www.w3.org/2000/svg';
  [0, .35].forEach((d0, k) => { const sv = document.createElementNS(NS, 'svg'); sv.setAttribute('width', 1920); sv.setAttribute('height', 1080); sv.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;overflow:visible;z-index:6'; const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', 960); c.setAttribute('cy', 584); c.setAttribute('r', 150); c.setAttribute('fill', 'none'); c.setAttribute('stroke', PK); c.setAttribute('stroke-width', 6); c.style.opacity = 0; sv.appendChild(c); S.appendChild(sv);
    tl.fromTo(c, { opacity: .7, svgOrigin: '960 584', scale: .8 }, { opacity: 0, scale: 1.7, duration: 1.8, ease: 'power2.out', immediateRender: false }, m1.e - .5 + d0); });
  focusA(tl, S, { box: [820, 444, 1100, 724], w: 11, L: 46, g: 70, t: m1.e - .5, tOut: m2.s + 1.2 });
  const pill = el('div', '', { position: 'absolute', left: '620px', top: '936px', width: '680px', height: '104px', borderRadius: '52px', border: '6px solid #38bdf8', background: '#0f2f4d', color: '#fff', fontSize: '50px', fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', whiteSpace: 'nowrap', opacity: 0, zIndex: 5 }, '하루 5분 · <span style="color:' + PK + ';margin-left:12px">폰에 바로가기</span>');
  S.appendChild(pill); tl.fromTo(pill, { opacity: 0, y: 30, scale: .94 }, { opacity: 1, y: 0, scale: 1, duration: .8, ease: 'back.out(1.5)', immediateRender: false }, m3.s + .1);
  ambient(S, tl, T);
};

// 30번 참여 5단계(시안 3 가로 카드 + 아이콘 시안 1): 다섯 카드를 화면 가득 균일하게 놓고, 말하는 걸음의 카드가 흰색으로 떠오르며 분홍 괄호 + 파랑 밑줄
BUILDERS.n25_s10 = (tl, T) => {
  const S = $('#stage'), PK = '#ff4fa3', L = id => LN(id);
  S.style.background = 'radial-gradient(ellipse at 50% 45%, #16406b, #0a1e36 75%)';
  S.appendChild(el('div', '', { position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(255,255,255,.04) 2px,transparent 2px),linear-gradient(90deg,rgba(255,255,255,.04) 2px,transparent 2px)', backgroundSize: '96px 96px' }));
  const title = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '96px', textAlign: 'center', fontSize: '104px', fontWeight: 900, color: '#fff', whiteSpace: 'nowrap', opacity: 0 }, '시작은 <span style="color:#34d399">이렇게</span> 쉬워요');
  S.appendChild(title); tl.fromTo(title, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .7, ease: 'power2.out', immediateRender: false }, L('m12_1').s);
  const ICON = [
    '<circle cx="24" cy="19" r="8"/><path d="M9 42c1-9 7-13 15-13s14 4 15 13"/><path d="M38 9v10M33 14h10"/>',
    '<rect x="14" y="5" width="20" height="38" rx="5"/><path d="M24 15v13M18 23l6 6 6-6"/><path d="M22 37h4"/>',
    '<path d="M24 4v8M20 8h8"/><path d="M8 24l16-12 16 12"/><path d="M12 22v20h24V22"/><path d="M21 42V32h6v10"/>',
    '<path d="M14 6v38"/><path d="M14 8h22l-5 8 5 8H14"/>',
    '<circle cx="17" cy="17" r="7"/><circle cx="33" cy="19" r="6"/><path d="M4 42c1-8 6-12 13-12s12 4 13 12"/><path d="M30 31c6-1 12 2 14 11"/>'];
  const NAMES = ['회원가입', '폰에 바로가기 설치', '내가 속한<br>부서에 참여', '오늘 첫<br>미션 시작', '가족과<br>가족팀 만들기'];
  const W = 300, GAP = 60, X0 = (1920 - (5 * W + 4 * GAP)) / 2, TOP = 352, H = 400, cards = [];
  NAMES.forEach((nm, i) => {
    const x = X0 + i * (W + GAP);
    const box = el('div', '', { position: 'absolute', left: x + 'px', top: TOP + 'px', width: W + 'px', height: H + 'px', borderRadius: '36px', background: 'rgba(255,255,255,.1)', border: '4px solid rgba(255,255,255,.3)', boxSizing: 'border-box', opacity: 0, zIndex: 3 });
    const pill = el('div', '', { position: 'absolute', left: '26px', top: '24px', padding: '4px 22px', borderRadius: '26px', background: 'rgba(255,255,255,.18)', color: '#fff', fontWeight: 900, fontSize: '30px' }, '0' + (i + 1));
    const tile = el('div', '', { position: 'absolute', left: ((W - 150) / 2) + 'px', top: '92px', width: '150px', height: '150px', borderRadius: '42px', background: 'linear-gradient(135deg,#38bdf8,#34d399)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 14px 28px rgba(0,0,0,.28)' }, '<svg width="92" height="92" viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">' + ICON[i] + '</svg>');
    const lab = el('div', '', { position: 'absolute', left: 0, top: '272px', width: W + 'px', textAlign: 'center', color: '#fff', fontWeight: 900, fontSize: '36px', lineHeight: 1.3 }, nm + (i == 1 ? '<div style="font-size:24px;font-weight:700;opacity:.85;margin-top:4px">(크롬 · 사파리)</div>' : ''));
    [pill, tile, lab].forEach(e => box.appendChild(e)); S.appendChild(box); cards.push({ box, pill, lab, x });
    tl.fromTo(box, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .7, ease: 'power2.out', immediateRender: false }, L('m12_1').e - .3 + i * .15);
  });
  // 걸음마다: [시작 시각, 끝 시각]
  const t = [L('m12_2').s + .1, L('m12_2').s + 1.5, L('m12_3').s + .1, L('m12_4').s + .1, L('m12_5').s + .1];
  t.forEach((t0, i) => {
    const c = cards[i], tEnd = i < 4 ? t[i + 1] : T.total - .6;
    tl.to(c.box, { backgroundColor: '#ffffff', borderColor: PK, y: -28, duration: .6, ease: 'power2.out' }, t0);
    tl.to(c.pill, { backgroundColor: PK, duration: .6 }, t0); tl.to(c.lab, { color: '#0e3a5e', duration: .6 }, t0);
    if (i < 4) { tl.to(c.box, { backgroundColor: 'rgba(255,255,255,.1)', borderColor: 'rgba(255,255,255,.3)', y: 0, duration: .6 }, tEnd + .1); tl.to(c.pill, { backgroundColor: 'rgba(255,255,255,.18)', duration: .6 }, tEnd + .1); tl.to(c.lab, { color: '#ffffff', duration: .6 }, tEnd + .1); }
    focusA(tl, S, { box: [c.x - 24, TOP - 76, c.x + W + 24, TOP + H + 28], w: 12, L: 46, g: 70, dur: .9, fade: .5, t: t0, tOut: i < 4 ? tEnd - .1 : T.total - .9 });
  });
  const bt = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '900px', textAlign: 'center', fontSize: '52px', fontWeight: 900, color: PK, opacity: 0 }, '다섯 걸음이면, 오늘부터 도전');
  S.appendChild(bt); tl.fromTo(bt, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .8, ease: 'power2.out', immediateRender: false }, L('m12_5').s + 1.2);
  ambient(S, tl, T);
};

// 31번 엔딩(포스터 레이어 연출 3종): stills/poster/ 의 레이어(폰 4 · 알약 4 · 배경 · 별빛 · 빛줄기 …)를 나레이션에 맞춰 쌓는다. v1 순차 점등 · v2 카메라 무빙 · v3 3D 회전
const PX4 = [285, 735, 1185, 1635];
function endScene(variant) {
  return (tl, T) => {
    const S = $('#stage'), m1 = LN('m13_1'), m2 = LN('m13_2'), m3 = LN('m13_3'), m4 = LN('m13_4'), m5 = LN('m13_5');
    S.style.background = '#020f0c';
    const cam = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '0 0' }); S.appendChild(cam);
    const lay = (k, x, y, w, h, css) => { const im = el('img', '', Object.assign({ position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', opacity: 0 }, css || {})); im.src = 'stills/poster/' + k + (k == 'bg' ? '.jpg' : '.png'); cam.appendChild(im); return im; };
    const FADE = 'linear-gradient(#000 38%, transparent 56%)';
    const bg = lay('bg', 0, 0, 1920, 1080), grid = lay('grid', 0, 0, 1920, 1080), stars = lay('stars', 0, 0, 1920, 1080), moon = lay('moon', 0, 0, 1920, 1080), beam = lay('beam', 0, 0, 1920, 1080), dots = lay('dots', 0, 0, 1920, 1080), spark = lay('spark', 0, 0, 1920, 1080), meteor = lay('meteor', 0, 0, 1920, 1080);
    const ph = [], pl = [], ds = [];
    for (let i = 0; i < 4; i++) { ph.push(lay('p' + (i + 1), PX4[i] - 200, 282, 400, 784, { transformOrigin: '50% 100%', webkitMaskImage: FADE, maskImage: FADE })); pl.push(lay('a' + (i + 1), PX4[i] - 158.5, 150, 317, 80, { transformOrigin: '50% 50%' })); ds.push(lay('d' + (i + 1), PX4[i] - 118, 230, 236, 38)); }
    const band = lay('band', 586, 700, 748, 128), kids = lay('kids', 0, 0, 1920, 1080), title = lay('title', 517, 0, 892, 134, { transformOrigin: '50% 50%' }), church = lay('church', 60, 30, 192, 74), tag = lay('tag', 0, 0, 1920, 1080);
    const to = (e, o, t, d) => tl.to(e, Object.assign({ duration: d || .8, ease: 'power2.out' }, o), t);
    gsap.set(cam, { x: 0, y: 0, scale: 1 });
    // 공통 배경: 어둠에서 별빛이 켜지고 유성이 흐른다
    to(bg, { opacity: 1 }, 0, 1.2); to(grid, { opacity: .5 }, .4, 1.2); to(stars, { opacity: 1 }, .3, 1.5); to(moon, { opacity: 1 }, .8, 2.0);
    tl.fromTo(meteor, { x: -240, y: 80, opacity: 0 }, { x: 260, y: -20, opacity: .9, duration: 2.2, ease: 'power1.out' }, .3); tl.to(meteor, { opacity: 0, duration: .8 }, 2.2);
    tl.fromTo(meteor, { x: 300, y: 120, opacity: 0 }, { x: -200, y: 60, opacity: .8, duration: 2.0, ease: 'power1.out', immediateRender: false }, m3.s); tl.to(meteor, { opacity: 0, duration: .8 }, m3.s + 1.6);
    tl.fromTo(spark, { scale: .9, transformOrigin: '50% 50%' }, { scale: 1.04, duration: 3, yoyo: true, repeat: 6, ease: 'sine.inOut' }, 0);
    const tIn = [m1.s + .2, m1.s + 1.7, m1.s + 3.2, m1.s + 4.7];
    to(beam, { opacity: 1 }, m1.s + .1, 1.4); to(spark, { opacity: 1 }, m1.s + 1.0, 1.2);
    if (variant == 1) {
      // 순차 점등: 편마다 알약이 터지듯 켜지고 폰이 아래에서 떠오른다
      tIn.forEach((t, i) => {
        tl.fromTo(pl[i], { opacity: 0, scale: .7, y: -30 }, { opacity: 1, scale: 1, y: 0, duration: .9, ease: 'back.out(1.8)', immediateRender: false }, t);
        tl.fromTo(ds[i], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .7, ease: 'power2.out', immediateRender: false }, t + .35);
        tl.fromTo(ph[i], { opacity: 0, y: 110, scale: .92 }, { opacity: 1, y: 0, scale: 1, duration: 1.1, ease: 'power3.out', immediateRender: false }, t + .15);
        tl.fromTo(ph[i], { filter: 'brightness(1.8)' }, { filter: 'brightness(1)', duration: .9, ease: 'power2.out', immediateRender: false }, t + .15);
      });
      tl.to(cam, { scale: 1.06, x: -57, y: -32, duration: m1.e - m1.s + 1.0, ease: 'sine.inOut' }, m1.s);
      to(dots, { opacity: 1 }, m1.e - 1.3, 1.4);
      tl.to(cam, { scale: 1, x: 0, y: 0, duration: 1.4, ease: 'power2.inOut' }, m1.e + .3);
    } else if (variant == 2) {
      // 카메라 무빙: 폰마다 바짝 다가갔다가 마지막에 크게 물러난다
      const poseAt = (cx, cy, z) => ({ x: 960 - cx * z, y: 460 - cy * z, scale: z });
      gsap.set(cam, poseAt(285, 560, 2.1));
      tIn.forEach((t, i) => {
        tl.fromTo(pl[i], { opacity: 0, scale: .75 }, { opacity: 1, scale: 1, duration: .9, ease: 'back.out(1.8)', immediateRender: false }, t);
        tl.fromTo(ds[i], { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .7, immediateRender: false }, t + .35);
        tl.fromTo(ph[i], { opacity: 0, y: 70 }, { opacity: 1, y: 0, duration: 1.0, ease: 'power3.out', immediateRender: false }, t + .1);
        if (i > 0) tl.to(cam, Object.assign(poseAt(PX4[i], 560, 2.1), { duration: 1.3, ease: 'power2.inOut' }), t - .5);
      });
      tl.to(cam, Object.assign(poseAt(960, 540, 1.0), { duration: 2.4, ease: 'power3.inOut' }), m1.e - .6);
      to(dots, { opacity: 1 }, m1.e - .4, 1.4);
    } else {
      // 3D 회전: 옆으로 비스듬히 서 있던 폰이 차례로 정면으로 돌아선다
      const wrap = (e, a) => { const w = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', perspective: '1500px', pointerEvents: 'none' }); return w; };
      ph.forEach((p, i) => { gsap.set(p, { opacity: 0, rotationY: i < 2 ? -75 : 75, x: i < 2 ? -80 : 80, scale: .85, transformPerspective: 1300 }); });
      tIn.forEach((t, i) => {
        tl.to(ph[i], { opacity: 1, duration: .6 }, t - .6);
        tl.to(ph[i], { rotationY: 0, x: 0, scale: 1, duration: 1.4, ease: 'power3.inOut' }, t);
        tl.fromTo(pl[i], { opacity: 0, y: -60, scale: .8 }, { opacity: 1, y: 0, scale: 1, duration: .9, ease: 'back.out(1.6)', immediateRender: false }, t + .5);
        tl.fromTo(ds[i], { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .7, immediateRender: false }, t + .8);
      });
      tl.to(cam, { scale: 1.04, x: -38, y: -22, duration: m1.e - m1.s, ease: 'sine.inOut' }, m1.s); tl.to(cam, { scale: 1, x: 0, y: 0, duration: 1.4, ease: 'power2.inOut' }, m1.e);
      to(dots, { opacity: 1 }, m1.e - .6, 1.4);
    }
    // 이후 문장: 가족팀 · 친구팀 → 영아부~장년부 → 제목 → 표어
    const rise = (e, t, d) => tl.fromTo(e, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: d || .9, ease: 'power3.out', immediateRender: false }, t);
    rise(band, m2.s + .1); rise(kids, m3.s + .1, 1.1);
    tl.fromTo(title, { opacity: 0, scale: 1.25 }, { opacity: 1, scale: 1, duration: 1.1, ease: 'power3.out', immediateRender: false }, m4.s + .1); to(church, { opacity: 1 }, m4.s + .3, 1.0);
    tl.fromTo(tag, { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out', immediateRender: false }, m5.s + .1);
    tl.fromTo(spark, { opacity: 1 }, { opacity: 1, duration: .1 }, m5.s);
    tl.fromTo(cam, { scale: 1 }, { scale: 1.025, x: -24, y: 0, duration: 4.4, ease: 'sine.inOut', immediateRender: false }, m4.s);
    ambient(S, tl, T, [[80, 70, 1.3]]);
  };
}
BUILDERS.n26_end_v1 = endScene(1); BUILDERS.n26_end_v2 = endScene(2); BUILDERS.n26_end_v3 = endScene(3);

// 31번 엔딩 확정판(시안 1 순차 점등 + 배치 개선 안 3): 제목 위 여백, 폰 0.54배, 가족팀 · 친구팀 카드(캐릭터 얼굴 조합), 표어 위로. 레이어는 stills/poster/.
BUILDERS.n26_end = (tl, T) => {
  const S = $('#stage'), m1 = LN('m13_1'), m2 = LN('m13_2'), m3 = LN('m13_3'), m4 = LN('m13_4'), m5 = LN('m13_5');
  S.style.background = '#020f0c';
  const cam = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '0 0' }); S.appendChild(cam);
  const lay = (k, x, y, w, h, css, par) => { const im = el('img', '', Object.assign({ position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', opacity: 0 }, css || {})); im.src = (window.POSTER_DIR || 'stills/poster/') + k + (k == 'bg' ? '.jpg' : '.png'); (par || cam).appendChild(im); return im; };
  const wrapT = (css) => { const d = el('div', '', Object.assign({ position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }, css)); cam.appendChild(d); return d; };
  const FADE = 'linear-gradient(#000 38%, transparent 56%)', PX4 = [285, 735, 1185, 1635];
  const bg = lay('bg', 0, 0, 1920, 1080), grid = lay('grid', 0, 0, 1920, 1080), stars = lay('stars', 0, 0, 1920, 1080), moon = lay('moon', 0, 0, 1920, 1080), beam = lay('beam', 0, 0, 1920, 1080), spark = lay('spark', 0, 0, 1920, 1080), meteor = lay('meteor', 0, 0, 1920, 1080);
  // 폰 묶음: 0.54배로 줄여 제목 아래에 둔다
  const grp = wrapT({ transformOrigin: '960px 150px', transform: 'translateY(85px) scale(.54)' });
  const dots = lay('dots', 0, 0, 1920, 1080, {}, grp), ph = [], pl = [], ds = [];
  for (let i = 0; i < 4; i++) { ph.push(lay('p' + (i + 1), PX4[i] - 200, 282, 400, 784, { transformOrigin: '50% 100%', webkitMaskImage: FADE, maskImage: FADE }, grp)); pl.push(lay('a' + (i + 1), PX4[i] - 158.5, 150, 317, 80, {}, grp)); ds.push(lay('d' + (i + 1), PX4[i] - 118, 230, 236, 38, {}, grp)); }
  // 가족팀 · 친구팀 카드
  const BY = 557, cards = [];
  const mkCard = (x, names, label) => {
    const c = el('div', '', { position: 'absolute', left: x + 'px', top: BY + 'px', width: '470px', height: '176px', borderRadius: '32px', border: '5px solid #3df2a6', background: 'rgba(6,50,40,.88)', boxSizing: 'border-box', opacity: 0, zIndex: 6 });
    const n = names.length, gap = 70, x0 = 235 - (n - 1) * gap / 2;
    names.forEach((nm, i) => { const a = el('img', '', { position: 'absolute', left: (x0 + i * gap - 46) + 'px', top: '14px', width: '92px', height: '92px', borderRadius: '50%', border: '4px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', zIndex: i + 1 }); a.src = 'assets/' + nm + '.png'; c.appendChild(a); });
    c.appendChild(el('div', '', { position: 'absolute', left: 0, width: '470px', top: '112px', textAlign: 'center', fontSize: '38px', fontWeight: 900, color: '#fbfbf8', whiteSpace: 'nowrap' }, label));
    cam.appendChild(c); return c;
  };
  const cardF = mkCard(430, ['엄마', '유년부', '아빠'], '가족팀'), cardP = mkCard(1020, ['친구', '초등부'], '친구팀');
  const kidsW = wrapT({ transform: 'translateY(-60.7px)' }), tagW = wrapT({ transformOrigin: '960px 926px', transform: 'translateY(-56.7px) scale(1.2)' });
  const kids = lay('kids', 0, 0, 1920, 1080, {}, kidsW), tag = lay('tag', 0, 0, 1920, 1080, {}, tagW), church = lay('church', 30, 24, 150, 58);
  const title = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '70px', textAlign: 'center', fontWeight: 900, fontSize: '130px', lineHeight: 1.1, color: '#fbfbf8', whiteSpace: 'nowrap', opacity: 0, zIndex: 8 }, '도전<span style="color:#22c55e">!</span><span style="color:#5b9bff">!</span><span style="color:#ff6fae">!</span> <span style="color:#3df2a6">성경말씀</span> 플랫폼');
  cam.appendChild(title);

  // 2차 표준 시안(?v=A/B/C): 12번 남색 배경 · 위아래 검은 띠 · 내용 90% 축소. 값이 없으면 1차 그대로
  const V31 = new URLSearchParams(location.search).get('v');
  if (V31) {
    S.style.background = BG_STD;
    bg.style.display = 'none'; grid.style.display = 'none';
    gsap.set(cam, { scale: .9, transformOrigin: '960px 540px' });
    ['top', 'bottom'].forEach(k => S.appendChild(el('div', '', { position: 'absolute', left: 0, [k]: 0, width: '1920px', height: BAND_H + 'px', background: '#000', zIndex: 90 })));
    [cardF, cardP].forEach(c => { c.style.background = 'rgba(10,28,58,.88)'; c.style.borderColor = '#34d399'; });
    if (V31 === 'A') beam.style.filter = 'hue-rotate(-125deg) saturate(.75) brightness(.95)';
    if (V31 !== 'A') { beam.style.display = 'none'; const pl2 = pool(cam, 960, 420, 760); tl.fromTo(pl2, { opacity: 0 }, { opacity: 1, duration: 2.4 }, 0); spark.style.filter = 'hue-rotate(-125deg) saturate(.6)'; if (V31 === 'E' || V31 === 'F') { pl2.style.display = 'none'; moon.style.display = 'none'; } }
    if (V31 === 'D') { const bl = brandTag(S, '성경말씀', 'L', 50); tl.to(bl, { opacity: 1, duration: .8 }, .3); church.remove(); const ch2 = el('img', '', { position: 'absolute', right: '64px', bottom: '92px', width: '210px', height: '81px', zIndex: 80, opacity: 0 }); ch2.src = (window.POSTER_DIR || 'stills/poster/') + 'church.png'; S.appendChild(ch2); tl.to(ch2, { opacity: 1, duration: 1.0 }, .8); }
    if (V31 === 'F') { const bl = brandTag(S, '성경말씀', 'L', 50); tl.to(bl, { opacity: 1, duration: .8 }, .3); church.remove(); const ct2 = churchTag(S); tl.to(ct2, { opacity: 1, duration: .8 }, .8); }
    if (V31 === 'C') { church.style.left = '64px'; church.style.top = '84px'; title.style.fontSize = '112px'; title.style.top = '96px'; }
  }  const to = (e, o, t, d) => tl.to(e, Object.assign({ duration: d || .8, ease: 'power2.out' }, o), t);
  to(bg, { opacity: 1 }, 0, 1.2); to(grid, { opacity: .5 }, .4, 1.2); to(stars, { opacity: 1 }, .3, 1.5); to(moon, { opacity: 1 }, .8, 2.0);
  tl.fromTo(meteor, { x: -240, y: 80, opacity: 0 }, { x: 260, y: -20, opacity: .9, duration: 2.2, ease: 'power1.out' }, .3); tl.to(meteor, { opacity: 0, duration: .8 }, 2.2);
  tl.fromTo(meteor, { x: 300, y: 120, opacity: 0 }, { x: -200, y: 60, opacity: .8, duration: 2.0, ease: 'power1.out', immediateRender: false }, m3.s); tl.to(meteor, { opacity: 0, duration: .8 }, m3.s + 1.6);
  tl.fromTo(spark, { scale: .9, transformOrigin: '50% 50%' }, { scale: 1.04, duration: 3, yoyo: true, repeat: 6, ease: 'sine.inOut' }, 0);
  to(beam, { opacity: 1 }, m1.s + .1, 1.4); to(spark, { opacity: 1 }, m1.s + 1.0, 1.2);
  // 제목: 위 여백을 두고 처음에 먼저 떠오른다
  tl.fromTo(title, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', immediateRender: false }, .5); to(church, { opacity: 1 }, .8, 1.0);
  // 편마다 알약 + 폰 순차 점등
  [m1.s + .2, m1.s + 1.7, m1.s + 3.2, m1.s + 4.7].forEach((t, i) => {
    tl.fromTo(pl[i], { opacity: 0, scale: .7, y: -30 }, { opacity: 1, scale: 1, y: 0, duration: .9, ease: 'back.out(1.8)', immediateRender: false }, t);
    tl.fromTo(ds[i], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .7, ease: 'power2.out', immediateRender: false }, t + .35);
    tl.fromTo(ph[i], { opacity: 0, y: 110, scale: .92 }, { opacity: 1, y: 0, scale: 1, duration: 1.1, ease: 'power3.out', immediateRender: false }, t + .15);
    tl.fromTo(ph[i], { filter: 'brightness(1.8)' }, { filter: 'brightness(1)', duration: .9, ease: 'power2.out', immediateRender: false }, t + .15);
  });
  to(dots, { opacity: 1 }, m1.e - 1.3, 1.4);
  const rise = (e, t, d) => tl.fromTo(e, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: d || .9, ease: 'power3.out', immediateRender: false }, t);
  rise(cardF, m2.s + .1); rise(cardP, m2.s + .6); rise(kids, m3.s + .1, 1.1);
  rise(tag, m5.s + .1, 1.2);
  ambient(S, tl, T, [[80, 70, 1.3]]);
};

// 32번 엔딩 대표 문구(시안 C 곡선 길): 첫 문장 = 멈춤 → 도착 → 걸음 곡선 길, 둘째 문장 = 가족 · 모임 · 말씀 세 원이 가운데 클로버로 모임. 밝은 남색 배경.
BUILDERS.n27_endmsg = (tl, T) => {
  const S = $('#stage'), e1 = LN('e01'), e2 = LN('e02'), PK = '#ff4fa3', NS = 'http://www.w3.org/2000/svg';
  S.style.background = 'radial-gradient(ellipse at 50% 38%, #1a4a7c, #0a1e36 78%)';
  S.appendChild(el('div', '', { position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(255,255,255,.04) 2px,transparent 2px),linear-gradient(90deg,rgba(255,255,255,.04) 2px,transparent 2px)', backgroundSize: '96px 96px' }));
  const ICO = { pause: '<rect x="9" y="7" width="7" height="26" rx="2"/><rect x="24" y="7" width="7" height="26" rx="2"/>', mail: '<rect x="5" y="9" width="30" height="22" rx="4"/><path d="M6 12l14 11 14-11"/>', step: '<path d="M8 30h10l3-8h11"/><path d="M26 16l6 6-6 6"/>', people: '<circle cx="14" cy="14" r="5"/><circle cx="27" cy="16" r="4.5"/><path d="M4 33c1-7 5-10 10-10s9 3 10 10"/><path d="M25 24c6-1 10 2 11 9"/>', home: '<path d="M5 19L20 6l15 13"/><path d="M9 17v16h22V17"/><path d="M17 33V24h6v9"/>', book: '<path d="M5 9c5-2 10-2 15 2 5-4 10-4 15-2v22c-5-2-10-2-15 2-5-4-10-4-15-2z"/><path d="M20 11v22"/>' };
  const svgIco = (k, sz) => '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 40 40" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' + ICO[k] + '</svg>';
  const node = (cx, cy, r, k, fill, bd, lab, labc) => { const d = el('div', '', { position: 'absolute', left: (cx - r) + 'px', top: (cy - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', background: fill, border: '6px solid ' + bd, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0, zIndex: 5 }, svgIco(k, r * 1.0));
    S.appendChild(d); let l = null; if (lab) { l = el('div', '', { position: 'absolute', left: (cx - 200) + 'px', width: '400px', textAlign: 'center', top: (cy + r + 18) + 'px', fontSize: '40px', fontWeight: 700, color: labc, opacity: 0, zIndex: 5 }, lab); S.appendChild(l); } return [d, l]; };
  const clv = cloverEl(S, 960, 96, 130);
  tl.add(() => {}, 0); bloomClover(tl, clv, .2, .15);
  const head = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '236px', textAlign: 'center', fontSize: '88px', fontWeight: 900, color: '#fff', whiteSpace: 'nowrap', opacity: 0 }, '멈춘 자리에서, <span style="color:#34d399">응원이 도착했습니다.</span>');
  S.appendChild(head); tl.fromTo(head, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .7, ease: 'power2.out', immediateRender: false }, e1.s);
  const sv = document.createElementNS(NS, 'svg'); sv.setAttribute('width', 1920); sv.setAttribute('height', 1080); sv.style.cssText = 'position:absolute;left:0;top:0;overflow:visible;z-index:3'; S.appendChild(sv);
  const path = (d, col, w, dash, op) => { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); e.setAttribute('fill', 'none'); e.setAttribute('stroke', col); e.setAttribute('stroke-width', w); e.setAttribute('stroke-linecap', 'round'); if (dash) e.setAttribute('stroke-dasharray', dash); e.style.opacity = 0; sv.appendChild(e); return e; };
  const track = path('M600 660 C760 460 1160 460 1320 660', 'rgba(255,255,255,.3)', 8, '4 22'), done = path('M600 660 C680 540 800 490 960 490', '#34d399', 10);
  done.setAttribute('pathLength', 1); done.style.strokeDasharray = '1'; done.style.strokeDashoffset = '1';
  const dur = e1.e - e1.s, t1 = e1.s + .1, t2 = e1.s + dur / 3, t3 = e1.s + dur * 2 / 3;
  const [n1, l1] = node(600, 660, 72, 'pause', '#1f3a63', '#5b7fb5', '멈춘 자리', '#cfe3f5');
  const [n2, l2] = node(960, 492, 84, 'mail', '#0e8f66', '#34d399', '응원 도착', '#bff5df');
  const [n3, l3] = node(1320, 660, 80, 'step', PK, '#ffd0e6', '다시 한 걸음', '#ffd0e6');
  const pop = (e, t) => tl.fromTo(e, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .7, ease: 'back.out(1.7)', immediateRender: false }, t);
  tl.to(track, { opacity: 1, duration: .6 }, t1); pop(n1, t1); tl.fromTo(l1, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, t1 + .3);
  tl.set(done, { opacity: 1 }, t2 - .5); tl.to(done, { strokeDashoffset: 0, duration: .9, ease: 'power2.inOut' }, t2 - .5); pop(n2, t2); tl.fromTo(l2, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, t2 + .3);
  pop(n3, t3); tl.fromTo(l3, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, t3 + .3);
  const big = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '830px', textAlign: 'center', fontSize: '112px', fontWeight: 900, color: PK, opacity: 0 }, '다시 한 걸음.');
  S.appendChild(big); tl.fromTo(big, { opacity: 0, y: 30, scale: .94 }, { opacity: 1, y: 0, scale: 1, duration: .8, ease: 'power3.out', immediateRender: false }, t3 + .2);
  const first = [head, track, done, n1, l1, n2, l2, n3, l3, big, clv.root];
  tl.to(first, { opacity: 0, y: -20, duration: .5 }, e1.e + .3);
  // 둘째 문장: 세 원에서 점선이 클로버로 모인다
  const CX = 960, CY = 560, pts = [[640, 380, 'people', '#0ea5e9', '#7dd3fc', '우리 가족.', 0], [1280, 380, 'home', '#6366f1', '#a5b4fc', '우리 모임.', 1], [960, 860, 'book', '#10b981', '#6ee7b7', '우리 말씀.', 2]];
  const clv2 = cloverEl(S, CX, CY, 200); const c2 = [...clv2.leaves, clv2.stem]; tl.fromTo(clv2.root, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .8, ease: 'back.out(1.6)', immediateRender: false, svgOrigin: CX + ' ' + CY }, e2.s - .1);
  clv2.leaves.forEach(g => tl.set(g, { opacity: 1 }, e2.s - .1)); tl.set(clv2.stem, { opacity: 1 }, e2.s - .1);
  const sv2 = document.createElementNS(NS, 'svg'); sv2.setAttribute('width', 1920); sv2.setAttribute('height', 1080); sv2.style.cssText = 'position:absolute;left:0;top:0;overflow:visible;z-index:2'; S.appendChild(sv2);
  const stp = (e2.e - e2.s) / 3;
  pts.forEach(([x, y, k, f, b, txt, i]) => {
    const t = e2.s + i * stp; const r = 120;
    const ln = document.createElementNS(NS, 'path'); ln.setAttribute('d', 'M' + x + ' ' + y + ' L' + CX + ' ' + CY); ln.setAttribute('stroke', 'rgba(255,255,255,.32)'); ln.setAttribute('stroke-width', 6); ln.setAttribute('stroke-dasharray', '4 20'); ln.setAttribute('stroke-linecap', 'round'); ln.style.opacity = 0; sv2.appendChild(ln);
    const d = el('div', '', { position: 'absolute', left: (x - r) + 'px', top: (y - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', background: f, border: '6px solid ' + b, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0, zIndex: 5 }, svgIco(k, 120));
    S.appendChild(d);
    const left = (x < CX), lx = left ? x - r - 20 - 520 : (x > CX ? x + r + 20 : x + r + 20);
    const lb = el('div', '', { position: 'absolute', left: lx + 'px', width: '520px', top: (y - 40) + 'px', textAlign: left ? 'right' : 'left', fontSize: '76px', fontWeight: 900, color: '#fff', whiteSpace: 'nowrap', opacity: 0, zIndex: 5 }, txt); S.appendChild(lb);
    tl.fromTo(d, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .7, ease: 'back.out(1.7)', immediateRender: false }, t);
    tl.to(ln, { opacity: 1, duration: .6 }, t + .2); tl.fromTo(lb, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .6, ease: 'power2.out', immediateRender: false }, t + .25);
  });
  twinkle(stars(S, [[200, 120, 1.5], [1700, 160, 1.7], [160, 880, 1.3], [1760, 900, 1.5]]));
  tl.to(S, { opacity: 0, duration: .5 }, T.total - .5);
};

// 32번 2차 대표 문구: n27_endmsg 를 2차 표준(남색 배경 · 검은 띠 · 교회 표시)으로 옮긴 판. 첫 문장 w32_01(새 음성), 둘째 문장 e02(기존).
BUILDERS.c32_msg = (tl, T) => {
  const S = $('#stage'), e1 = LN('w32_01'), e2 = LN('e02'), PK = '#ff4fa3', NS = 'http://www.w3.org/2000/svg';
  S.style.background = BG_STD; ['top', 'bottom'].forEach(k => S.appendChild(el('div', '', { position: 'absolute', left: 0, [k]: 0, width: '1920px', height: BAND_H + 'px', background: '#000', zIndex: 90 }))); const ct = churchTag(S); tl.to(ct, { opacity: 1, duration: .8 }, .1); const bl32 = brandTag(S, '성경말씀', 'L', 50); tl.to(bl32, { opacity: 1, duration: .8 }, .1);
  S.appendChild(el('div', '', { position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(255,255,255,.04) 2px,transparent 2px),linear-gradient(90deg,rgba(255,255,255,.04) 2px,transparent 2px)', backgroundSize: '96px 96px' }));
  const ICO = { pause: '<rect x="9" y="7" width="7" height="26" rx="2"/><rect x="24" y="7" width="7" height="26" rx="2"/>', mail: '<rect x="5" y="9" width="30" height="22" rx="4"/><path d="M6 12l14 11 14-11"/>', step: '<path d="M8 30h10l3-8h11"/><path d="M26 16l6 6-6 6"/>', people: '<circle cx="14" cy="14" r="5"/><circle cx="27" cy="16" r="4.5"/><path d="M4 33c1-7 5-10 10-10s9 3 10 10"/><path d="M25 24c6-1 10 2 11 9"/>', home: '<path d="M5 19L20 6l15 13"/><path d="M9 17v16h22V17"/><path d="M17 33V24h6v9"/>', book: '<path d="M5 9c5-2 10-2 15 2 5-4 10-4 15-2v22c-5-2-10-2-15 2-5-4-10-4-15-2z"/><path d="M20 11v22"/>' };
  const svgIco = (k, sz) => '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 40 40" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' + ICO[k] + '</svg>';
  const node = (cx, cy, r, k, fill, bd, lab, labc) => { const d = el('div', '', { position: 'absolute', left: (cx - r) + 'px', top: (cy - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', background: fill, border: '6px solid ' + bd, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0, zIndex: 5 }, svgIco(k, r * 1.0));
    S.appendChild(d); let l = null; if (lab) { l = el('div', '', { position: 'absolute', left: (cx - 200) + 'px', width: '400px', textAlign: 'center', top: (cy + r + 18) + 'px', fontSize: '40px', fontWeight: 700, color: labc, opacity: 0, zIndex: 5 }, lab); S.appendChild(l); } return [d, l]; };
  const clv = cloverEl(S, 960, 156, 130);
  tl.add(() => {}, 0); bloomClover(tl, clv, .2, .15);
  const head = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '236px', textAlign: 'center', fontSize: '88px', fontWeight: 900, color: '#fff', whiteSpace: 'nowrap', opacity: 0 }, '멈춘 자리에서, <span style="color:#34d399">응원이 도착합니다.</span>');
  S.appendChild(head); tl.fromTo(head, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .7, ease: 'power2.out', immediateRender: false }, e1.s);
  const sv = document.createElementNS(NS, 'svg'); sv.setAttribute('width', 1920); sv.setAttribute('height', 1080); sv.style.cssText = 'position:absolute;left:0;top:0;overflow:visible;z-index:3'; S.appendChild(sv);
  const path = (d, col, w, dash, op) => { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); e.setAttribute('fill', 'none'); e.setAttribute('stroke', col); e.setAttribute('stroke-width', w); e.setAttribute('stroke-linecap', 'round'); if (dash) e.setAttribute('stroke-dasharray', dash); e.style.opacity = 0; sv.appendChild(e); return e; };
  const track = path('M600 660 C760 460 1160 460 1320 660', 'rgba(255,255,255,.3)', 8, '4 22'), done = path('M600 660 C680 540 800 490 960 490', '#34d399', 10);
  done.setAttribute('pathLength', 1); done.style.strokeDasharray = '1'; done.style.strokeDashoffset = '1';
  const dur = e1.e - e1.s, t1 = e1.s + .1, t2 = e1.s + dur / 3, t3 = e1.s + dur * 2 / 3;
  const [n1, l1] = node(600, 660, 72, 'pause', '#1f3a63', '#5b7fb5', '멈춘 자리', '#cfe3f5');
  const [n2, l2] = node(960, 492, 84, 'mail', '#0e8f66', '#34d399', '응원 도착', '#bff5df');
  const [n3, l3] = node(1320, 660, 80, 'step', PK, '#ffd0e6', '다시 한 걸음', '#ffd0e6');
  const pop = (e, t) => tl.fromTo(e, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .7, ease: 'back.out(1.7)', immediateRender: false }, t);
  tl.to(track, { opacity: 1, duration: .6 }, t1); pop(n1, t1); tl.fromTo(l1, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, t1 + .3);
  tl.set(done, { opacity: 1 }, t2 - .5); tl.to(done, { strokeDashoffset: 0, duration: .9, ease: 'power2.inOut' }, t2 - .5); pop(n2, t2); tl.fromTo(l2, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, t2 + .3);
  pop(n3, t3); tl.fromTo(l3, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, t3 + .3);
  const big = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '830px', textAlign: 'center', fontSize: '112px', fontWeight: 900, color: PK, opacity: 0 }, '그래서 다시, 한 걸음.');
  S.appendChild(big); tl.fromTo(big, { opacity: 0, y: 30, scale: .94 }, { opacity: 1, y: 0, scale: 1, duration: .8, ease: 'power3.out', immediateRender: false }, t3 + .2);
  const first = [head, track, done, n1, l1, n2, l2, n3, l3, big, clv.root];
  tl.to(first, { opacity: 0, y: -20, duration: .5 }, e1.e + .3);
  // 둘째 문장: 세 원에서 점선이 클로버로 모인다
  const CX = 960, CY = 560, pts = [[640, 380, 'people', '#0ea5e9', '#7dd3fc', '우리 가족.', 0], [1280, 380, 'home', '#6366f1', '#a5b4fc', '우리 모임.', 1], [960, 860, 'book', '#10b981', '#6ee7b7', '우리 말씀.', 2]];
  const clv2 = cloverEl(S, CX, CY, 200); const c2 = [...clv2.leaves, clv2.stem]; tl.fromTo(clv2.root, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .8, ease: 'back.out(1.6)', immediateRender: false, svgOrigin: CX + ' ' + CY }, e2.s - .1);
  clv2.leaves.forEach(g => tl.set(g, { opacity: 1 }, e2.s - .1)); tl.set(clv2.stem, { opacity: 1 }, e2.s - .1);
  const sv2 = document.createElementNS(NS, 'svg'); sv2.setAttribute('width', 1920); sv2.setAttribute('height', 1080); sv2.style.cssText = 'position:absolute;left:0;top:0;overflow:visible;z-index:2'; S.appendChild(sv2);
  const stp = (e2.e - e2.s) / 3;
  pts.forEach(([x, y, k, f, b, txt, i]) => {
    const t = e2.s + i * stp; const r = 120;
    const ln = document.createElementNS(NS, 'path'); ln.setAttribute('d', 'M' + x + ' ' + y + ' L' + CX + ' ' + CY); ln.setAttribute('stroke', 'rgba(255,255,255,.32)'); ln.setAttribute('stroke-width', 6); ln.setAttribute('stroke-dasharray', '4 20'); ln.setAttribute('stroke-linecap', 'round'); ln.style.opacity = 0; sv2.appendChild(ln);
    const d = el('div', '', { position: 'absolute', left: (x - r) + 'px', top: (y - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', background: f, border: '6px solid ' + b, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0, zIndex: 5 }, svgIco(k, 120));
    S.appendChild(d);
    const left = (x < CX), lx = left ? x - r - 20 - 520 : (x > CX ? x + r + 20 : x + r + 20);
    const lb = el('div', '', { position: 'absolute', left: lx + 'px', width: '520px', top: (y - 40) + 'px', textAlign: left ? 'right' : 'left', fontSize: '76px', fontWeight: 900, color: '#fff', whiteSpace: 'nowrap', opacity: 0, zIndex: 5 }, txt); S.appendChild(lb);
    tl.fromTo(d, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .7, ease: 'back.out(1.7)', immediateRender: false }, t);
    tl.to(ln, { opacity: 1, duration: .6 }, t + .2); tl.fromTo(lb, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .6, ease: 'power2.out', immediateRender: false }, t + .25);
  });
  sfx(0, 'swell', .7); [t1, t2, t3].forEach(t => sfx(t, 'tick', 1.2)); sfx(t3 + .3, 'ding', .8); sfx(e2.s, 'whoosh', .7); sfx(e2.e + .2, 'bell', .7);
  twinkle(stars(S, [[200, 120, 1.5], [1700, 160, 1.7], [160, 880, 1.3], [1760, 900, 1.5]]));
  tl.to(S, { opacity: 0, duration: .5 }, T.total - .5);
};

// 33번 오늘부터 여기서(안 1): 31번 완성 포스터가 위쪽(0.62배)에 보이고, 아래 어두운 띠 위에 큰 문구가 단어마다 떠오른다. QR 없음.
BUILDERS.n28_cta = (tl, T) => {
  const S = $('#stage'), c = LN('m13_6'), PX4 = [285, 735, 1185, 1635], FADE = 'linear-gradient(#000 38%, transparent 56%)';
  S.style.background = '#020f0c';
  const cam = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '960px 0', transform: 'scale(.62)' }); S.appendChild(cam);
  const lay = (k, x, y, w, h, css, par) => { const im = el('img', '', Object.assign({ position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }, css || {})); im.src = 'stills/poster/' + k + (k == 'bg' ? '.jpg' : '.png'); (par || cam).appendChild(im); return im; };
  // 배경은 화면 전체(스케일 밖)에 깔고, 포스터 내용만 0.62배
  const bgwrap = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); S.insertBefore(bgwrap, cam);
  [['bg', 1], ['grid', .5], ['stars', 1], ['moon', 1], ['beam', 1], ['spark', 1]].forEach(([k, o]) => { const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', opacity: o }); im.src = 'stills/poster/' + k + (k == 'bg' ? '.jpg' : '.png'); bgwrap.appendChild(im); if (k == 'spark') tl.fromTo(im, { scale: .94, transformOrigin: '50% 50%' }, { scale: 1.04, duration: 3, yoyo: true, repeat: 2, ease: 'sine.inOut' }, 0); });
  const grp = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '960px 150px', transform: 'translateY(85px) scale(.54)' }); cam.appendChild(grp);
  lay('dots', 0, 0, 1920, 1080, {}, grp);
  for (let i = 0; i < 4; i++) { lay('p' + (i + 1), PX4[i] - 200, 282, 400, 784, { transformOrigin: '50% 100%', webkitMaskImage: FADE, maskImage: FADE }, grp); lay('a' + (i + 1), PX4[i] - 158.5, 150, 317, 80, {}, grp); lay('d' + (i + 1), PX4[i] - 118, 230, 236, 38, {}, grp); }
  const mkCard = (x, names, label) => { const d = el('div', '', { position: 'absolute', left: x + 'px', top: '557px', width: '470px', height: '176px', borderRadius: '32px', border: '5px solid #3df2a6', background: 'rgba(6,50,40,.88)', boxSizing: 'border-box', zIndex: 6 }); const n = names.length, gap = 70, x0 = 235 - (n - 1) * gap / 2;
    names.forEach((nm, i) => { const a = el('img', '', { position: 'absolute', left: (x0 + i * gap - 46) + 'px', top: '14px', width: '92px', height: '92px', borderRadius: '50%', border: '4px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', zIndex: i + 1 }); a.src = 'assets/' + nm + '.png'; d.appendChild(a); });
    d.appendChild(el('div', '', { position: 'absolute', left: 0, width: '470px', top: '112px', textAlign: 'center', fontSize: '38px', fontWeight: 900, color: '#fbfbf8', whiteSpace: 'nowrap' }, label)); cam.appendChild(d); };
  mkCard(430, ['엄마', '유년부', '아빠'], '가족팀'); mkCard(1020, ['친구', '초등부'], '친구팀');
  const kw = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transform: 'translateY(-60.7px)' }); cam.appendChild(kw); lay('kids', 0, 0, 1920, 1080, {}, kw);
  const tw = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '960px 926px', transform: 'translateY(-56.7px) scale(1.2)' }); cam.appendChild(tw); lay('tag', 0, 0, 1920, 1080, {}, tw);
  cam.appendChild(el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '70px', textAlign: 'center', fontWeight: 900, fontSize: '130px', lineHeight: 1.1, color: '#fbfbf8', whiteSpace: 'nowrap', zIndex: 8 }, '도전<span style="color:#22c55e">!</span><span style="color:#5b9bff">!</span><span style="color:#ff6fae">!</span> <span style="color:#3df2a6">성경말씀</span> 플랫폼'));
  lay('church', 30, 24, 150, 58);
  tl.fromTo(cam, { opacity: 0 }, { opacity: 1, duration: .6, immediateRender: false }, 0); tl.fromTo(bgwrap, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, 0);
  // 어두운 띠 + 문구(단어마다)
  const band = el('div', '', { position: 'absolute', left: 0, top: '700px', width: '1920px', height: '300px', background: 'rgba(2,15,12,.82)', opacity: 0, zIndex: 20 }); S.appendChild(band);
  tl.fromTo(band, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .6, ease: 'power3.out', immediateRender: false }, c.s - .2);
  const words = [['오늘부터,', '#fbfbf8'], ['여기서', '#fbfbf8'], ['도전하세요', '#3df2a6']], row = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '770px', textAlign: 'center', fontWeight: 900, fontSize: '150px', whiteSpace: 'nowrap', zIndex: 21 }); S.appendChild(row);
  const ws = words.map(([t, col], i) => { const w = el('span', '', { color: col, display: 'inline-block', opacity: 0, marginRight: i < 2 ? '36px' : 0 }, t); row.appendChild(w); return w; });
  const dd = (c.e - c.s) / 3;
  ws.forEach((w, i) => tl.fromTo(w, { opacity: 0, y: 50, scale: .9 }, { opacity: 1, y: 0, scale: 1, duration: .6, ease: 'back.out(1.5)', immediateRender: false }, c.s + i * dd * .9));
  tl.to(S, { opacity: 0, duration: .5 }, T.total - .5);
  twinkle(stars(S, [[1800, 90, 1.4]]));
};

// 33번 2차 행동 안내: n28_cta 를 2차 표준(검은 띠)으로 옮긴 판. 큰 글씨 「지금, 여기서 도전하세요」
BUILDERS.c33_cta = (tl, T) => {
  const S = $('#stage'), c = LN('w33_01'), PX4 = [285, 735, 1185, 1635], FADE = 'linear-gradient(#000 38%, transparent 56%)';
  S.style.background = BG_STD;
  const cam = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '960px 0', transform: 'translateY(72px) scale(.58)' }); S.appendChild(cam);
  const lay = (k, x, y, w, h, css, par) => { const im = el('img', '', Object.assign({ position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }, css || {})); im.src = 'stills/poster/' + k + (k == 'bg' ? '.jpg' : '.png'); (par || cam).appendChild(im); return im; };
  // 배경은 화면 전체(스케일 밖)에 깔고, 포스터 내용만 0.62배
  const bgwrap = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); S.insertBefore(bgwrap, cam);
  [['stars', 1], ['spark', 1]].forEach(([k, o]) => { const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', opacity: o }); im.src = 'stills/poster/' + k + (k == 'bg' ? '.jpg' : '.png'); bgwrap.appendChild(im); if (k == 'beam') im.style.filter = 'hue-rotate(-125deg) saturate(.75) brightness(.95)'; if (k == 'spark') tl.fromTo(im, { scale: .94, transformOrigin: '50% 50%' }, { scale: 1.04, duration: 3, yoyo: true, repeat: 2, ease: 'sine.inOut' }, 0); });
  const grp = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '960px 150px', transform: 'translateY(85px) scale(.54)' }); cam.appendChild(grp);
  lay('dots', 0, 0, 1920, 1080, {}, grp);
  for (let i = 0; i < 4; i++) { lay('p' + (i + 1), PX4[i] - 200, 282, 400, 784, { transformOrigin: '50% 100%', webkitMaskImage: FADE, maskImage: FADE }, grp); lay('a' + (i + 1), PX4[i] - 158.5, 150, 317, 80, {}, grp); lay('d' + (i + 1), PX4[i] - 118, 230, 236, 38, {}, grp); }
  const mkCard = (x, names, label) => { const d = el('div', '', { position: 'absolute', left: x + 'px', top: '557px', width: '470px', height: '176px', borderRadius: '32px', border: '5px solid #34d399', background: 'rgba(10,28,58,.88)', boxSizing: 'border-box', zIndex: 6 }); const n = names.length, gap = 70, x0 = 235 - (n - 1) * gap / 2;
    names.forEach((nm, i) => { const a = el('img', '', { position: 'absolute', left: (x0 + i * gap - 46) + 'px', top: '14px', width: '92px', height: '92px', borderRadius: '50%', border: '4px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', zIndex: i + 1 }); a.src = 'assets/' + nm + '.png'; d.appendChild(a); });
    d.appendChild(el('div', '', { position: 'absolute', left: 0, width: '470px', top: '112px', textAlign: 'center', fontSize: '38px', fontWeight: 900, color: '#fbfbf8', whiteSpace: 'nowrap' }, label)); cam.appendChild(d); };
  mkCard(430, ['엄마', '유년부', '아빠'], '가족팀'); mkCard(1020, ['친구', '초등부'], '친구팀');
  const kw = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transform: 'translateY(-60.7px)' }); cam.appendChild(kw); lay('kids', 0, 0, 1920, 1080, {}, kw);
  const tw = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '960px 926px', transform: 'translateY(-56.7px) scale(1.2)' }); cam.appendChild(tw); lay('tag', 0, 0, 1920, 1080, {}, tw);
  cam.appendChild(el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '70px', textAlign: 'center', fontWeight: 900, fontSize: '130px', lineHeight: 1.1, color: '#fbfbf8', whiteSpace: 'nowrap', zIndex: 8 }, '도전<span style="color:#22c55e">!</span><span style="color:#5b9bff">!</span><span style="color:#ff6fae">!</span> <span style="color:#3df2a6">성경말씀</span> 플랫폼'));
  const church33 = lay('church', 30, 24, 150, 58);
  if (new URLSearchParams(location.search).get('v') === 'F') { church33.remove(); const bl = brandTag(S, '성경말씀', 'L', 50); tl.to(bl, { opacity: 1, duration: .8 }, .3); const ct2 = churchTag(S); tl.to(ct2, { opacity: 1, duration: .8 }, .8); }
  tl.fromTo(cam, { opacity: 0 }, { opacity: 1, duration: .6, immediateRender: false }, 0); tl.fromTo(bgwrap, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, 0);
  // 어두운 띠 + 문구(단어마다)
  const band = el('div', '', { position: 'absolute', left: 0, top: '700px', width: '1920px', height: '300px', background: 'rgba(3,8,18,.84)', opacity: 0, zIndex: 20 }); S.appendChild(band);
  tl.fromTo(band, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .6, ease: 'power3.out', immediateRender: false }, c.s - .2);
  const words = [['지금,', '#fbfbf8'], ['여기서', '#fbfbf8'], ['도전하세요', '#3df2a6']], row = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '770px', textAlign: 'center', fontWeight: 900, fontSize: '150px', whiteSpace: 'nowrap', zIndex: 21 }); S.appendChild(row);
  const ws = words.map(([t, col], i) => { const w = el('span', '', { color: col, display: 'inline-block', opacity: 0, marginRight: i < 2 ? '36px' : 0 }, t); row.appendChild(w); return w; });
  const dd = (c.e - c.s) / 3;
  ws.forEach((w, i) => tl.fromTo(w, { opacity: 0, y: 50, scale: .9 }, { opacity: 1, y: 0, scale: 1, duration: .6, ease: 'back.out(1.5)', immediateRender: false }, c.s + i * dd * .9));
  ['top', 'bottom'].forEach(k => S.appendChild(el('div', '', { position: 'absolute', left: 0, [k]: 0, width: '1920px', height: BAND_H + 'px', background: '#000', zIndex: 90 })));
  sfx(c.s, 'whoosh', .7); [0, 1, 2].forEach(i => sfx(c.s + i * dd * .9, 'tick', 1.2)); sfx(c.s + 2 * dd * .9 + .2, 'ding', .8); sfx(c.e, 'bell', .7);
  tl.to(S, { opacity: 0, duration: .8 }, T.total - .8);
  twinkle(stars(S, [[1800, 90, 1.4]]));
};


// 폰 화면 바꾸기: 앱에서 화면이 넘어가듯 새 화면이 오른쪽에서 밀려 들어와 덮는다(반투명 겹침 없음)
let _shotZ = 1;
function swapShot(tl, a, b, t) { const z = ++_shotZ; tl.set(b, { zIndex: z, opacity: 1 }, t); tl.fromTo(b, { xPercent: 100 }, { xPercent: 0, duration: .45, ease: 'power3.out', immediateRender: false }, t); tl.set(a, { opacity: 0 }, t + .46); }
// 화면 위 로고 글씨: 「도전!!!」 + 이름. 느낌표 셋은 앱 로고 색(초록 · 파랑 · 분홍)
function brandTag(S, name, side, size) {
  const bang = '<span style="color:#22b35e">!</span><span style="color:#3b7cf0">!</span><span style="color:#e8458f">!</span>';
  const d = el('div', '', Object.assign({ position: 'absolute', top: '52px', font: '800 ' + size + 'px Pretendard, sans-serif', color: '#fff', letterSpacing: '-.5px', whiteSpace: 'nowrap', zIndex: 80, opacity: 0 }, side === 'L' ? { left: '64px' } : { right: '64px' }), '도전' + bang + name); S.appendChild(d); return d;
}
// 오른쪽 위 위치 표시(인덱스): 「기능 이름 · 01 단계」, 왼쪽 로고보다 작고 살짝 흐리게
// 2막 오른쪽 위 키워드(12-13 사용자: 화면이 바뀔 때마다 빠짐없이, 미션 시리즈 chrome.js 와 같은 모양 — 700 · 30px · #94A3B8). window.KWM 이 켜진 장면은 옛 indexTag 를 숨기고 kwTrack 으로 대신한다.
function kwTrack(S, tl, name, segs, tEnd) {
  segs.forEach(([t, label], i) => {
    const d = el('div', '', { position: 'absolute', top: '64px', right: '60px', font: '700 30px Pretendard, sans-serif', color: '#94A3B8', whiteSpace: 'nowrap', zIndex: 80, opacity: 0 }, name + '<span style="opacity:.55;margin:0 10px">·</span><span style="color:#fff">' + label + '</span>'); S.appendChild(d);
    tl.to(d, { opacity: 1, duration: .35 }, t);
    tl.to(d, { opacity: 0, duration: .3 }, i < segs.length - 1 ? segs[i + 1][0] - .35 : tEnd - .4);
  });
}
function indexTag(S, name, no, step) {
  const d = el('div', '', { position: 'absolute', top: '64px', right: '64px', font: '700 26px Pretendard, sans-serif', color: 'rgba(255,255,255,.70)', whiteSpace: 'nowrap', zIndex: 80, opacity: 0 }, name + (no ? ' <span style="opacity:.5;margin:0 6px">·</span> <span style="color:#ff4fa3">' + no + '</span> ' + step : '')); if (window.KWM) d.style.display = 'none'; S.appendChild(d); return d;
}
// 오른쪽 아래 교회 이름(작고 조용하게): 검은 띠 바로 위, 22px, 흰색 50%
function churchTag(S) { const d = el('div', '', { position: 'absolute', right: '24px', bottom: /[?&]l80=1/.test(location.search) ? '26px' : '48px', font: '600 22px Pretendard, sans-serif', color: 'rgba(255,255,255,.5)', letterSpacing: '1px', whiteSpace: 'nowrap', zIndex: 80, opacity: 0 }, '잠실새내교회'); S.appendChild(d); return d; }
// ===== 2차 시네마틱(색감 B · 깊은 밤의 빛) 공통 =====
window.SFX = [];   // 효과음 [{t, k}] — sfx.py 가 읽어 음성에 섞는다
const sfx = (t, k, v) => window.SFX.push({ t: +t.toFixed(3), k, v: v || 1 });
const CB = { pk: '#ff4fa3', sub: '#e8eefc', light: 'rgba(255,190,120,.42)' };
function cineBase(S) {   // 배경 + 따뜻한 빛 웅덩이 + 위아래 검은 띠. 반환: 카메라 층
  S.style.background = BG_STD; S.style.overflow = 'hidden';   // 거의 검정(2026-12-07 사용자 확정)
  // 8단계: 띠를 없앤 대신 카메라 층 전체를 CINE_FIT 배로 줄여 위아래(와 양옆) 여백을 균형 있게 넓힌다(카메라 층 안의 움직임은 그대로).
  const fit = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '50% 50%', transform: 'scale(' + CINE_FIT + ')' }); S.appendChild(fit);
  const cam = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '50% 50%' }); fit.appendChild(cam);
  ['top', 'bottom'].forEach(k => S.appendChild(el('div', '', { position: 'absolute', left: 0, [k]: 0, width: '1920px', height: BAND_H + 'px', background: '#000', zIndex: 90 })));
  return cam;
}
const pool = (P, x, y, r) => { const d = el('div', '', { position: 'absolute', left: (x - r) + 'px', top: (y - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', background: 'radial-gradient(circle, ' + CB.light + ' 0%, rgba(0,0,0,0) 70%)', opacity: 0 }); if (!new URLSearchParams(location.search).has('keepbg')) d.style.display = 'none'; P.appendChild(d); return d; };   // 표준: 따뜻한 빛 웅덩이 없음
const pkT = t => '<span style="color:' + CB.pk + '">' + t + '</span>';
const soft = (tl, e, t, d, y) => (gsap.set(e, { opacity: 0 }), tl.fromTo(e, { opacity: 0, y: y == null ? 24 : y }, { opacity: 1, y: 0, duration: d || 1.0, ease: 'power2.out', immediateRender: false }, t));
// 1막 장면 이음 변신(2026-12-09 확정): 앞 장면 끝과 다음 장면 시작을 같은 「다리 모양」(빛 점 · 빛 줄 · 얼굴 · 진행 표시)으로 맞춰 검정 없이 이어짐
const TX1 = new URLSearchParams(location.search).get('tx') != '0';   // 2026-12-09 사용자 확정: 기본 켬, 옛 모습은 &tx=0
const txLine = (S, cx, cy, w) => { const d = el('div', '', { position: 'absolute', left: (cx - w / 2) + 'px', top: (cy - 6) + 'px', width: w + 'px', height: '12px', borderRadius: '6px', background: 'linear-gradient(90deg,#ff4fa3,#fff,#34d399)', boxShadow: '0 0 40px rgba(255,255,255,.6)', zIndex: 60, opacity: 0 }); S.appendChild(d); return d; };
const txDot = (S, cx, cy) => { const d = el('div', '', { position: 'absolute', left: (cx - 22) + 'px', top: (cy - 22) + 'px', width: '44px', height: '44px', borderRadius: '50%', background: 'radial-gradient(circle,#fff 0%,#ffb3d6 45%,#ff4fa3 100%)', boxShadow: '0 0 30px #ff4fa3,0 0 70px rgba(255,79,163,.55)', zIndex: 60, opacity: 0 }); S.appendChild(d); return d; };
const txFace = (S, img, cx, cy, r, bd) => { const d = el('div', '', { position: 'absolute', left: (cx - r) + 'px', top: (cy - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: (bd || 6) + 'px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 18px 40px rgba(0,0,0,.45)', zIndex: 60, opacity: 0 }, '<img src="assets/' + img + '.png" style="width:100%;height:100%;display:block">'); S.appendChild(d); return d; };
const txUnfold = (tl, e, t) => { gsap.set(e, { opacity: 0 }); tl.fromTo(e, { opacity: 1, scaleY: .03, transformOrigin: '50% 50%' }, { scaleY: 1, duration: .6, ease: 'expo.out', immediateRender: false }, t); };

// 2차 ② 발견: 하루의 시작을, 말씀으로
BUILDERS.c2_find = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), a = LN('v2_1'), b = LN('v2_2'), c = LN('v2_3');
  const lp = pool(cam, 1440, 520, 600);
  // 폰(실제 앱 화면 4장)
  const ph = el('div', '', { position: 'absolute', left: '1250px', top: '120px', width: '390px', height: '845px', borderRadius: '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', transform: 'rotate(6deg)', boxShadow: '0 50px 90px rgba(0,0,0,.45)', opacity: 0 }); cam.appendChild(ph);
  const scr = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: '44px', overflow: 'hidden', background: '#fff' }); ph.appendChild(scr);
  const shots = ['app_word', 'app_quiz', 'app_prayer', 'app_recite'].map((n, i) => { const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', opacity: i ? 0 : 1 }); im.src = 'stills/' + n + '.png'; scr.appendChild(im); return im; });
  // 큰 제목
  const h1 = el('div', '', { position: 'absolute', left: '184px', top: '300px', font: '800 112px Pretendard, sans-serif', color: '#fff', letterSpacing: '-2px', lineHeight: 1.2, whiteSpace: 'nowrap' }, '<div>하루의 시작을,</div><div style="color:' + CB.pk + '">말씀으로.</div>'); cam.appendChild(h1);
  // 둘째 문장: 한 구절씩
  const W = ['한 장 읽고,', '한 문제 풀고,', '한 줄 기도하고,', '한 구절 외우고.'], OFF = [.16, .8, 1.92, 3.66];
  const lines = W.map((w, i) => { const d = el('div', '', { position: 'absolute', left: '188px', top: (650 + i * 66) + 'px', font: '600 46px Pretendard, sans-serif', color: CB.sub, opacity: 0, whiteSpace: 'nowrap' }, w); cam.appendChild(d); return d; });
  // 셋째 문장 + 도장
  const fin = el('div', '', { position: 'absolute', left: '184px', top: '640px', font: '700 58px Pretendard, sans-serif', color: '#fff', lineHeight: 1.35, opacity: 0, whiteSpace: 'nowrap' }, '작은 한 걸음이 매일 쌓여,<br>' + pkT('믿음') + '이 자랍니다.'); cam.appendChild(fin);
  const stamps = [1, 2, 3, 4].map(i => { const im = el('img', '', { position: 'absolute', left: (188 + (i - 1) * 150) + 'px', top: '820px', width: '128px', height: '128px', objectFit: 'contain', opacity: 0 }); im.src = 'stills/S5_stamp' + i + '.png'; cam.appendChild(im); return im; });
  // 흐름
  tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.4, ease: 'sine.inOut' }, 0); sfx(0, 'swell');
  soft(tl, h1.children[0], a.s - .1, 1.1); soft(tl, h1.children[1], a.s + .9, 1.1);
  tl.fromTo(ph, { opacity: 0, x: 140, rotation: 10 }, { opacity: 1, x: 0, rotation: 6, duration: 1.8, ease: 'power3.out', immediateRender: false }, a.s + .3); sfx(a.s + .3, 'whoosh', .6);
  lines.forEach((d, i) => { const t = b.s + OFF[i]; soft(tl, d, t - .05, .7, 16); if (i) { tl.to(shots[i - 1], { opacity: 0, duration: .45 }, t - .1); tl.to(shots[i], { opacity: 1, duration: .45 }, t - .1); sfx(t - .1, 'page'); } });
  tl.to(lines, { opacity: 0, y: -12, duration: .6, stagger: .05 }, c.s - .7);
  tl.to(h1, { opacity: .35, duration: 1.0 }, c.s - .4);
  soft(tl, fin, c.s - .1, 1.0);
  stamps.forEach((im, i) => { const t = c.s + 1.6 + i * .32; tl.fromTo(im, { opacity: 0, scale: 1.6 }, { opacity: 1, scale: 1, duration: .35, ease: 'power3.out', immediateRender: false }, t); sfx(t + .25, 'stamp'); });
  tl.to(shots[3], { opacity: 0, duration: .5 }, c.s); tl.to(shots[0], { opacity: 1, duration: .5 }, c.s);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.045, duration: T.total, ease: 'none', immediateRender: false }, 0);   // 느린 카메라 밀기
  tl.to(S, { opacity: 0, duration: .9 }, T.total - .9);
};


// 2차 12번 성경미션(B안: 가운데 폰 + 양옆 글 + 분홍 괄호·파랑 밑줄)
BUILDERS.c12_mission = (tl, T) => {
  const QV = new URLSearchParams(location.search).get('q') || 'b', S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif';
  const l1 = L('w12_01'), l2 = L('w12_02'), l3 = L('w12_03'), l10 = L('w12_10'), l11 = L('w12_11');
  const blogo = brandTag(S, '성경말씀', 'L', 50); tl.to(blogo, { opacity: 1, duration: .8 }, l1.s - .2);
  if (new URLSearchParams(location.search).get('ch') !== '0') { const ct = churchTag(S); tl.to(ct, { opacity: 1, duration: .8 }, l1.s + .3); }
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.4, ease: 'sine.inOut' }, 0); sfx(0, 'swell');
  // ---- 도입: 제목 → 미션 도착 → 4가지 ----
  const t1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '360px', textAlign: 'center', font: '800 120px ' + F, color: '#fff', letterSpacing: '-2px', lineHeight: 1.25 }, '<div style="font:700 46px ' + F + ';color:' + CB.pk + ';letter-spacing:6px;margin-bottom:18px">첫 번째 도전</div><div>성경미션</div>'); cam.appendChild(t1);
  soft(tl, t1.children[0], l1.s - .1, 1.0); soft(tl, t1.children[1], l1.s + .7, 1.2);
  tl.to(t1, { opacity: 0, y: -30, duration: .8 }, l2.s - .3);
  // 폰(가운데)
  const PX = 765, PY = 110, ph = el('div', '', { position: 'absolute', left: PX + 'px', top: PY + 'px', width: '390px', height: '845px', borderRadius: '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)', opacity: 0 }); cam.appendChild(ph);
  const scr = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: '44px', overflow: 'hidden', background: '#fff' }); ph.appendChild(scr);
  const SH = {}; ['app_word_v2', 'app_quiz_v2' + QV + '0', 'app_quiz_v2' + QV, 'app_prayer', 'app_recite_v2'].forEach((n, i) => { const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', opacity: i ? 0 : 1 }); im.src = 'stills/' + n + '.png'; scr.appendChild(im); SH[n] = im; });
  tl.fromTo(ph, { opacity: 0, y: 160 }, { opacity: 1, y: 0, duration: 1.8, ease: 'power3.out', immediateRender: false }, l2.s + .2); sfx(l2.s + .2, 'whoosh', .6);
  const arrive = el('div', '', { position: 'absolute', left: '1240px', top: '430px', font: '600 48px ' + F, color: CB.sub, lineHeight: 1.45, opacity: 0 }, '매일 아침,<br>' + pkT('새로운 미션') + ' 도착'); cam.appendChild(arrive);
  soft(tl, arrive, l2.s + .9, 1.0); sfx(l2.s + 1.4, 'ding', .7); tl.to(arrive, { opacity: 0, duration: .6 }, l3.s - .4);
  const KW = ['말씀', '퀴즈', '기도', '암송'], KO = [.21, 1.0, 1.79, 2.47];
  const kws = KW.map((k, i) => { const d = el('div', '', { position: 'absolute', left: (i < 2 ? 330 : 1250) + 'px', width: '340px', textAlign: i < 2 ? 'right' : 'left', top: (360 + (i % 2) * 170) + 'px', font: '800 110px ' + F, color: '#fff', opacity: 0 }, k); cam.appendChild(d); return d; });
  kws.forEach((d, i) => { soft(tl, d, l3.s + KO[i] - .05, .7, 18); sfx(l3.s + KO[i], 'page', .8); });
  tl.to(kws, { opacity: 0, y: -16, duration: .6, stagger: .04 }, l3.e + .1);
  // ---- 단계 설명 ----
  const X = u => PX + 14 - 7.75 + u * .968, Y = v => PY + 14 + v * .968, BX = (u0, v0, u1, v1) => [X(u0) - 8, Y(v0) - 8, X(u1) + 8, Y(v1) + 8];
  const ST = [['w12_04', '01', '말씀', 'app_word_v2', [12, 345, 380, 462], '새벽기도에서 나누는<br>' + pkT('매일성경 본문')],
    ['w12_05', '01', '말씀', 'app_word_v2', [12, 125, 380, 190], '오늘 읽은 말씀이<br>' + pkT('미션의 중심')],
    ['w12_06', '02', '퀴즈', 'app_quiz_v2' + QV + '0', [12, 222, 380, 290], '방금 읽은 본문에서<br>' + pkT('문제') + '가 나와요'],
    ['w12_07', '02', '퀴즈', 'app_quiz_v2' + QV, [12, 362, 380, QV == 'b' ? 548 : 486], '맞힐 때마다<br>' + pkT('점수') + '가 쌓여요'],
    ['w12_08', '03', '기도', 'app_prayer', [12, 328, 380, 452], pkT('MIP') + '<br>성품기도'],
    ['w12_09', '04', '암송', 'app_recite_v2', [12, 290, 380, 376], '성경 전체의<br>' + pkT('대표 구절')]];
  let curT = null, curShot = 'app_word_v2';
  ST.forEach(([id, no, name, shot, box, txt], i) => {
    const l = L(id), next = ST[i + 1], endT = next ? L(next[0]).s - .35 : l10.s - .5;
    if (!next || next[1] !== no) { } 
    { const fst = ST.findIndex(r => r[1] === no) === i; if (fst) { const it = indexTag(S, '성경미션', no, name); tl.to(it, { opacity: 1, duration: .5 }, l.s - .3); const nx = ST.slice(i).find(r => r[1] !== no); tl.to(it, { opacity: 0, duration: .4 }, nx ? L(nx[0]).s - .85 : l10.s - .5); } }
    if (!curT || curT.dataset.n !== no) {
      const ttl = el('div', '', { position: 'absolute', left: '120px', top: '380px', width: '560px', textAlign: 'right', opacity: 0 }, '<div style="font:700 44px ' + F + ';color:' + CB.pk + ';letter-spacing:4px">' + no + '</div><div style="font:800 140px ' + F + ';color:#fff">' + name + '</div>'); ttl.dataset.n = no; cam.appendChild(ttl);
      if (curT) tl.to(curT, { opacity: 0, y: -20, duration: .45 }, l.s - .85);
      soft(tl, ttl, l.s - .3, .9); curT = ttl;
      const lastSame = ST.filter(r => r[1] === no).pop(), nx = ST[ST.indexOf(lastSame) + 1];
      if (!nx) tl.to(ttl, { opacity: 0, duration: .6 }, l10.s - .5);
    }
    if (shot !== curShot && id === 'w12_07') { tl.set(SH[curShot], { opacity: 0 }, l.s + .6); tl.set(SH[shot], { opacity: 1 }, l.s + .6); sfx(l.s + .6, 'ding', .8); curShot = shot; }
    if (shot !== curShot) { swapShot(tl, SH[curShot], SH[shot], l.s - .35); sfx(l.s - .35, 'page'); curShot = shot; }
    const d = el('div', '', { position: 'absolute', left: '1240px', top: '430px', width: '620px', font: '600 50px ' + F, color: CB.sub, lineHeight: 1.45, opacity: 0 }, txt); cam.appendChild(d);
    soft(tl, d, l.s + .1, .8, 16); tl.to(d, { opacity: 0, duration: .45 }, endT);
    focusA(tl, cam, { box: BX.apply(null, box), t: l.s + .1, tOut: l.e - .5, w: 8, L: 34, g: 60, fade: .6, cap: 'butt', hr: .5, ul: 4, ulw: 6 });
  });
  // ---- 마무리: 도장 · 점수 · 성장 단계 → 믿음이 자랍니다 ----
  tl.to(ph, { opacity: 0, scale: .92, duration: .9, ease: 'power2.in' }, l10.s - .5);
  const stamps = [1, 2, 3, 4].map(i => { const d = el('div', '', { position: 'absolute', left: (620 + (i - 1) * 190) + 'px', top: '340px', width: '150px', height: '150px', borderRadius: '50%', border: '7px solid #34d399', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 44px ' + F, color: '#34d399', background: 'rgba(52,211,153,.10)', opacity: 0 }, '완료'); cam.appendChild(d); return d; });
  stamps.forEach((im, i) => { const t = l10.s + 1.7 + i * .22; tl.fromTo(im, { opacity: 0, scale: 1.6 }, { opacity: 1, scale: 1, duration: .3, ease: 'power3.out', immediateRender: false }, t); sfx(t + .22, 'stamp', .8); });
  const W3 = [['도장', 1.7], ['점수', 3.0], ['성장 단계', 4.26]];
  const w3 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '600px', textAlign: 'center', font: '700 64px ' + F, color: '#fff' }); cam.appendChild(w3);
  W3.forEach(([w, o], i) => { const sp = el('span', '', { display: 'inline-block', margin: '0 34px', opacity: 0 }, i == 2 ? pkT(w) : w); w3.appendChild(sp); soft(tl, sp, l10.s + o, .7, 14); });
  sfx(l10.s + 4.4, 'ding', .8);
  tl.to([w3, ...stamps], { opacity: 0, y: -20, duration: .7 }, l11.s - .6);
  const fin = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '400px', textAlign: 'center', font: '800 92px ' + F, color: '#fff', lineHeight: 1.3, letterSpacing: '-2px' }, '<div>작은 한 걸음이 매일 쌓여,</div><div>' + pkT('믿음') + '이 자랍니다.</div>'); cam.appendChild(fin);
  soft(tl, fin.children[0], l11.s - .1, 1.1); soft(tl, fin.children[1], l11.s + 1.3, 1.2);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.04, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 3단계 12번 성경미션(새 대사 A안). V='a' 2차 배경 · V='t' 청록 어두운 배경(비교용). 폰 한 대 + 분홍 괄호 + 화면 넘김
function c12n(tl, T, V) {
  window.KWM = true;
  const S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif';
  if (V == 't') S.style.background = 'radial-gradient(circle at 50% 45%, #16353a, #0c1a22 70%)';
  const l1 = L('w12_01'), l2 = L('w12n_02'), l3 = L('w12n_03'), l4 = L('w12n_04'), l5 = L('w12n_05'), l6 = L('w12n_06');
  const blogo = brandTag(S, '성경말씀', 'L', 50); tl.to(blogo, { opacity: 1, duration: .8 }, l1.s - .2);
  const ct = churchTag(S); tl.to(ct, { opacity: 1, duration: .8 }, l1.s + .3);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.4, ease: 'sine.inOut' }, 0); sfx(0, 'swell');
  // 제목
  const t1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '360px', textAlign: 'center', font: '800 120px ' + F, color: '#fff', letterSpacing: '-2px', lineHeight: 1.25 }, '<div style="font:700 46px ' + F + ';color:' + CB.pk + ';letter-spacing:6px;margin-bottom:18px">첫 번째 도전</div><div>성경미션</div>'); cam.appendChild(t1);
  if (new URLSearchParams(location.search).get('h1') == '2') gsap.set(t1.children, { opacity: 1 });   // 12-10 h1=2: 11 의 카드가 변신해 만든 제목이 첫 프레임부터 그대로 있음
  else { soft(tl, t1.children[0], l1.s - .1, V == 'n' ? .6 : 1.0); soft(tl, t1.children[1], l1.s + (V == 'n' ? .35 : .7), V == 'n' ? .7 : 1.2); }
  tl.to(t1, { opacity: 0, y: -30, duration: V == 'n' ? .5 : .8 }, l2.s - .3);
  const H1 = new URLSearchParams(location.search).get('h1');
  if (V == 'g' || V == 'F') { const cd = el('div', '', { position: 'absolute', left: '100px', top: '300px', width: '400px', height: '420px', borderRadius: '36px', background: 'rgba(255,210,90,.16)', border: '5px solid #ffd25a', boxSizing: 'border-box', textAlign: 'center', boxShadow: '0 0 80px rgba(255,210,90,.7)', opacity: 1, zIndex: 2 }, '<div style="width:84px;height:84px;display:flex;align-items:center;justify-content:center;padding-top:5px;margin:44px auto 0;border-radius:50%;background:#ffd25a;color:#10161c;font:900 52px ' + F + '">1</div><div style="height:80px;line-height:80px;font:900 62px/80px ' + F + ';color:#fff;margin-top:36px;white-space:nowrap">성경미션</div><div style="font:600 30px ' + F + ';color:#cfe3f5;margin-top:22px">말씀 · 퀴즈 · 기도 · 암송</div>'); cam.appendChild(cd); gsap.set(cd, { scale: 1.06, opacity: 1 });
    if (H1) { gsap.set(cd, { left: '760px', scale: 1 }); tl.to(cd, { opacity: 0, duration: .8 }, .6); }
    else if (V == 'F') { tl.to(cd, { x: 560, scale: .95, duration: 1.0, ease: 'power2.inOut' }, .1); tl.to(cd, { opacity: 0, duration: .5 }, 1.25); } else { tl.to(cd, { x: 560, scale: .9, duration: .8, ease: 'power2.inOut' }, .1); tl.to(cd, { opacity: 0, duration: .5 }, .6); } }   // 가: 11b의 1번 카드가 가운데로 와서 제목이 됨
  // 폰(가운데)
  const PX = 765, PY = 110, ph = el('div', '', { position: 'absolute', left: PX + 'px', top: PY + 'px', width: '390px', height: '845px', borderRadius: '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)', opacity: 0 }); cam.appendChild(ph);
  const scr = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: '44px', overflow: 'hidden', background: '#fff' }); ph.appendChild(scr);
  const SH = {}; ['app_mission_family', 'app_word_v2', 'app_quiz_v2b0', 'app_prayer', 'app_recite_v2'].forEach((n, i) => { const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', opacity: i ? 0 : 1 }); im.src = 'stills/' + n + '.png'; scr.appendChild(im); SH[n] = im; });
  tl.fromTo(ph, { opacity: 0, y: 160 }, { opacity: 1, y: 0, duration: (V == 'm' || V == 'k' || V == 'F' || V == 'T') ? 1.2 : 1.8, ease: 'power3.out', immediateRender: false }, l2.s + .2); sfx(l2.s + .2, 'whoosh', .6);
  const X = u => PX + 14 - 7.75 + u * .968, Y = v => PY + 14 + v * .968, BX = (u0, v0, u1, v1) => [X(u0) - 8, Y(v0) - 8, X(u1) + 8, Y(v1) + 8];
  const FO = { w: 8, L: 34, g: 60, fade: .4, cap: 'butt', hr: .5, ul: 4, ulw: 6, dur: .8 };
  // 2) 미션 4가지 도착
  const arrive = el('div', '', { position: 'absolute', left: '1240px', top: '430px', font: '600 48px ' + F, color: CB.sub, lineHeight: 1.45, opacity: 0 }, '매일 아침,<br>' + pkT('오늘의 미션 4가지') + '<br>도착'); cam.appendChild(arrive);
  soft(tl, arrive, l2.s + .9, 1.0); sfx(l2.s + 1.4, 'ding', .7); tl.to(arrive, { opacity: 0, duration: .5 }, l3.s - .5);
  focusA(tl, cam, Object.assign({ box: BX(8, 150, 382, 565), t: l2.s + 1.6, tOut: l3.s - .7 }, FO));
  // 3~4) 단계: [시작, 끝, 번호, 이름, 화면, 괄호, 설명]
  const ST = [[l3.s, l3.s + 1.65, '01', '말씀', 'app_word_v2', [12, 345, 380, 462], '오늘의 ' + pkT('말씀') + '을<br>읽고'],
    [l3.s + 1.68, l4.s - .7, '02', '퀴즈', 'app_quiz_v2b0', [12, 222, 380, 290], '그 ' + pkT('본문') + '으로<br>퀴즈를 풀어요'],
    [l4.s, l4.s + (HY ? 1.95 : 2.25), '03', '기도', 'app_prayer', [12, 328, 380, 452], pkT('MIP') + '<br>성품기도'],
    [l4.s + (HY ? 2.0 : 2.3), l5.s - (HY ? 0 : .6), '04', '암송', 'app_recite_v2', [12, 290, 380, 376], pkT('대표 구절') + '<br>암송']];
  let cur = 'app_mission_family';
  ST.forEach(([t0, t1e, no, name, shot, box, txt], i) => {
    swapShot(tl, SH[cur], SH[shot], t0 - .3); sfx(t0 - .3, 'page'); cur = shot;
    const ttl = el('div', '', { position: 'absolute', left: '120px', top: '380px', width: '560px', textAlign: 'right', opacity: 0 }, '<div style="font:700 44px ' + F + ';color:' + CB.pk + ';letter-spacing:4px">' + no + '</div><div style="font:800 140px ' + F + ';color:#fff">' + name + '</div>'); cam.appendChild(ttl);
    const outT = i < ST.length - 1 ? ST[i + 1][0] - .65 : t1e - .3; soft(tl, ttl, t0 - .3, .7); tl.to(ttl, { opacity: 0, y: -20, duration: .3 }, outT);
    if (V == 'k') { const dots = el('div', '', { position: 'absolute', left: '120px', top: '585px', width: '560px', textAlign: 'right', opacity: 0, whiteSpace: 'nowrap' }, ST.map((r, j) => '<span style="display:inline-block;margin-left:14px;padding:4px 16px;border-radius:20px;font:700 26px ' + F + ';' + (j == i ? 'background:' + CB.pk + ';color:#10161c' : 'background:rgba(255,255,255,.10);color:rgba(255,255,255,.55)') + '">' + r[3] + '</span>').join('')); cam.appendChild(dots); soft(tl, dots, t0 - .3, .7, 10); tl.to(dots, { opacity: 0, duration: .3 }, outT); }   // 단계 표시 「말씀 퀴즈 기도 암송」(지금 단계만 분홍)
    { const it = indexTag(S, '성경미션', no, name); tl.to(it, { opacity: 1, duration: .5 }, t0 - .3); tl.to(it, { opacity: 0, duration: .3 }, outT); }
    const d = el('div', '', { position: 'absolute', left: '1240px', top: '430px', width: '620px', font: '600 50px ' + F, color: CB.sub, lineHeight: 1.45, opacity: 0 }, txt); cam.appendChild(d);
    soft(tl, d, t0 + .05, .6, 16); tl.to(d, { opacity: 0, duration: .3 }, outT);
    focusA(tl, cam, Object.assign({ box: BX.apply(null, box), t: t0 + .1, tOut: t1e - .3 }, FO));
  });
  kwTrack(S, tl, '성경미션', [[l2.s + .2, '오늘의 미션']].concat(ST.map((r, i) => [r[0] - .3, r[3]]), [[l5.s - .4, '점수']]), T.total);
  const MG = new URLSearchParams(location.search).get('mg');
  if (!MG) {
  // 5) 도장 · 점수
  tl.to(ph, { opacity: 0, scale: .92, duration: .9, ease: 'power2.in' }, l5.s - (HY && !SJ ? .1 : .4));
  const stamps = [1, 2, 3, 4].map(i => { const d = el('div', '', { position: 'absolute', left: (620 + (i - 1) * 190) + 'px', top: '340px', width: '150px', height: '150px', borderRadius: '50%', border: '7px solid #34d399', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 44px ' + F, color: '#34d399', background: 'rgba(52,211,153,.10)', opacity: 0 }, '완료'); cam.appendChild(d); return d; });
  stamps.forEach((im, i) => { const t = l5.s + 1.5 + i * .2; tl.fromTo(im, { opacity: 0, scale: 1.6 }, { opacity: 1, scale: 1, duration: .3, ease: 'power3.out', immediateRender: false }, t); sfx(t + .2, 'stamp', .8); });
  const w3 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '600px', textAlign: 'center', font: '700 64px ' + F, color: '#fff' }); cam.appendChild(w3);
  [['도장', 1.7], ['점수', 3.1]].forEach(([w, o], i) => { const sp = el('span', '', { display: 'inline-block', margin: '0 34px', opacity: 0 }, i == 1 ? pkT(w) : w); w3.appendChild(sp); soft(tl, sp, l5.s + o, .7, 14); });
  sfx(l5.s + 3.2, 'ding', .8);
  tl.to([w3, ...stamps], { opacity: 0, y: -20, duration: .6 }, l6.s - .5);
  // 6) 마무리
  const fin = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '400px', textAlign: 'center', font: '800 92px ' + F, color: '#fff', lineHeight: 1.3, letterSpacing: '-2px' }, '<div>이렇게 매일,</div><div>' + pkT('믿음') + '이 자랍니다.</div>'); cam.appendChild(fin);
  soft(tl, fin.children[0], l6.s - .1, 1.0); soft(tl, fin.children[1], l6.s + 1.2, 1.1); sfx(l6.s + 1.3, 'ding', .6);
  }
  if (MG) { tl.to(ph, { opacity: 0, scale: .92, duration: .9, ease: 'power2.in' }, l5.s - (HY && !SJ ? .1 : .4)); c12x(tl, T, 'k', { S, cam }); }   // 12-10: 도장 → 줄기 대신 「다1-가」(날아오는 점수 · 계단 · 색종이)
  tl.fromTo(cam, { scale: 1 }, { scale: 1.04, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
}
BUILDERS.c12n_mg = (tl, T) => c12n(tl, T, 't');
// 15단계(2026-12-26 사용자 확정 시안): 성경미션 = 새벽의 말씀이 가정의 말씀. 옛 c12n_mg 는 남겨 두고 2막에서는 c12n_mq 를 씀.
BUILDERS.c12n_mq = (tl, T) => {
  window.KWM = true;
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', PK = '#ff4fa3', YL = '#ffd25a', MT = '#6fe0b8', BL = '#6aa8ff', OR = '#ff9d4d';
  const L = ['w12_01', 'm12n_02', 'm12n_03', 'm12n_04', 'm12n_05', 'm12n_06', 'm12n_07'].map(LN), [l1, l2, l3, l4, l5, l6, l7] = L;
  const bl = brandTag(S, '성경말씀', 'L', 50); tl.to(bl, { opacity: 1, duration: .8 }, l1.s - .2);
  const ct = churchTag(S); tl.to(ct, { opacity: 1, duration: .8 }, l1.s + .3);
  const span = (c, t) => '<span style="color:' + c + '">' + t + '</span>';
  const add = (css, html) => { const d = el('div', '', Object.assign({ position: 'absolute', opacity: 0 }, css), html); cam.appendChild(d); return d; };
  const txt = (x, y, w, fs, html, al) => add({ left: x + 'px', top: y + 'px', width: w + 'px', textAlign: al || 'center', font: '800 ' + fs + 'px ' + F, color: '#fff', lineHeight: 1.3, letterSpacing: '-1px', whiteSpace: 'nowrap' }, html);
  const pop = (e, t, k) => tl.fromTo(e, { opacity: 0, scale: k || .7 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.7)', immediateRender: false }, t);
  const off = (es, t) => tl.to(es, { opacity: 0, duration: .35, ease: 'power2.in' }, t);
  const face = (n, x, y, r, c, label) => { const d = add({ left: (x - r) + 'px', top: (y - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px' }, '<div style="width:100%;height:100%;border-radius:50%;overflow:hidden;background:#fdfbf5;border:8px solid ' + c + ';box-sizing:border-box"><img src="assets/' + n + '.png" style="width:100%;height:100%;object-fit:cover"></div><div style="position:absolute;left:-100px;right:-100px;top:' + (2 * r + 14) + 'px;text-align:center;font:800 38px ' + F + ';color:' + c + '">' + label + '</div>'); return d; };
  const book = (x, y, w) => add({ left: x + 'px', top: y + 'px', width: w + 'px', height: w * 1.5 + 'px', borderRadius: '6px 16px 16px 6px', overflow: 'hidden', boxShadow: '0 30px 70px #000c, 0 0 60px #7ec8ff33' }, '<img src="stills/m12_book.png" style="width:100%;height:100%;object-fit:cover">');
  const beam = (x, y, w) => add({ left: x + 'px', top: (y - 5) + 'px', width: w + 'px', height: '10px', borderRadius: '5px', background: 'linear-gradient(90deg,#ff4fa3,#fff,#34d399)', boxShadow: '0 0 30px #fff8', transformOrigin: '0 50%' });
  const grow = (e, t) => { tl.fromTo(e, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .8, ease: 'power2.inOut', immediateRender: false }, t); sfx(t, 'whoosh', .4); };
  const pill = (x, y, c, t) => add({ left: (x - 210) + 'px', width: '420px', top: y + 'px', textAlign: 'center' }, '<span style="display:inline-block;padding:14px 38px;border-radius:44px;border:5px solid ' + c + ';color:' + c + ';font:800 40px ' + F + ';white-space:nowrap">' + t + '</span>');
  // 폰: 앱 화면의 기호 · 빈 이름 자리는 덧대어 가림(영상에 기호 글자 금지)
  const patch = (u, v, w, h, bg, t, fs, col) => '<div style="position:absolute;left:' + u * 100 + '%;top:' + v * 100 + '%;width:' + w * 100 + '%;height:' + h * 100 + '%;background:' + bg + ';color:' + (col || '#000') + ';font:500 ' + (fs || 1) + 'px ' + F + ';display:flex;align-items:center;white-space:nowrap">' + (t || '') + '</div>';
  const phone = (img, x, y, w) => { const h = Math.round(w * 2532 / 1170), fx = img == 'app_word_v2' ? patch(.728, .657, .042, .024, '#0e7a68') : img == 'app_recite_v2' ? patch(.728, .663, .042, .024, '#0e7a68') : img == 'app_prayer' ? patch(.089, .452, .83, .032, '#f3f8f7', '하나님, 제가 하나님을 온 마음으로 믿게 해', w * .039, '#1d2b28') : '';
    const d = add({ left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', borderRadius: (AN ? '30px' : '52px'), border: '12px solid #1c2630', background: '#fff', boxSizing: 'content-box' }, '<div style="position:relative;width:100%;height:100%;border-radius:' + (AN ? 18 : 40) + 'px;overflow:hidden"><img src="stills/' + img + (V11 ? '_ns' : '') + '.png" style="width:100%;height:100%;object-fit:cover;object-position:top">' + fx + '</div>'); d._b = { x: x, y: y + 12, w: w, h: h }; return d; };
  const rise = (e, t) => { tl.fromTo(e, { opacity: 0, y: 140 }, { opacity: 1, y: 0, duration: .9, ease: 'power3.out', immediateRender: false }, t); sfx(t, 'whoosh', .5); };
  const mark = (ph, a, b, t, tOut) => { const q = ph._b; focusA(tl, cam, { box: [q.x - 8, q.y + q.h * a, q.x + q.w + 32, q.y + q.h * b], t: t, tOut: tOut, w: 12, L: 40, g: 60, fade: .35, cap: 'butt', hr: .6, ul: 4, ulw: .001, dur: .8 }); };
  const MX = +(new URLSearchParams(location.search).get('mx') || 0), MID = MX == 1 || MX == 3 || MX == 4;
  const burst = (x, y, t, n) => { if (MX != 3 && MX != 4) return; const N = MX == 4 ? Math.ceil((n || 26) / 2) : (n || 26), q = MX == 4 ? .7 : 1; for (let k = 0; k < N; k++) { const ang = k / N * 6.283 + (k % 3) * .2, r = (130 + (k * 53 % 190)) * q, c = ['#ffd25a', '#ff4fa3', '#6fe0b8', '#6aa8ff', '#fff'][k % 5];
      const d = el('div', '', { position: 'absolute', left: (x - 7) + 'px', top: (y - 7) + 'px', width: '14px', height: '14px', borderRadius: '50%', background: c, boxShadow: '0 0 18px ' + c, opacity: 0, zIndex: 40 }); cam.appendChild(d);
      tl.fromTo(d, { opacity: 1, x: 0, y: 0, scale: 1 }, { x: Math.cos(ang) * r * 1.5, y: Math.sin(ang) * r, scale: .2, opacity: 0, duration: 1.0, ease: 'power2.out', immediateRender: false }, t); } };
  // 빛나는 조각 하나가 한 모양에서 다른 모양으로 바뀜: [x, y, w, h, 둥글기, 배경, 테두리색]
  const morph = (from, to, t, d, o) => { o = o || {}; const css = v => ({ left: v[0], top: v[1], width: v[2], height: v[3], borderRadius: v[4], backgroundColor: v[5], borderColor: v[6] });
    const g = el('div', '', { position: 'absolute', border: '8px solid', boxSizing: 'border-box', opacity: 0, zIndex: 20, boxShadow: '0 0 45px ' + (o.glow || 'rgba(255,255,255,.45)') }); cam.appendChild(g);
    tl.set(g, { opacity: 1 }, t); tl.fromTo(g, css(from), Object.assign(css(to), { duration: d, ease: o.ease || 'power3.inOut', immediateRender: false }), t);
    tl.to(g, { opacity: 0, duration: o.out || .2 }, t + d); sfx(t, 'whoosh', .45); return g; };
  // 1) 제목: 첫 번째 도전, 성경미션
  const t1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '360px', textAlign: 'center', font: '800 120px ' + F, color: '#fff', letterSpacing: '-2px', lineHeight: 1.25 }, '<div style="font:700 46px ' + F + ';color:' + YL + ';letter-spacing:6px;margin-bottom:18px">첫 번째 도전</div><div>성경미션</div>'); cam.appendChild(t1);
  soft(tl, t1.children[0], l1.s - .1, 1.0); soft(tl, t1.children[1], l1.s + .7, 1.2);
  if (!MX) off(t1, l2.s - .35); else { const t0 = l2.s - 1.0;
    tl.to(t1, { scaleY: .02, opacity: 0, duration: .35, ease: 'power2.in' }, t0);
    const sp = beam(510, 440, 900); sp.style.transformOrigin = '50% 50%'; tl.set(sp, { opacity: 1 }, t0 + .3); sfx(t0 + .3, 'whoosh', .5);
    tl.to(sp, { rotation: 90, x: 770 - 960, y: 555 - 440, scaleX: .7, duration: .65, ease: 'power3.inOut' }, t0 + .35); tl.to(sp, { opacity: 0, duration: .3 }, l2.s + .35); }
  // 2) 새벽기도회의 교재, 부모님의 큐티 책
  const a1 = txt(372, 110, 1500, 76, '새벽기도회의 교재이자'), bk = book(770, 240, 420), a2 = txt(372, 905, 1500, 60, span('#cfd8ea', '부모님의 큐티 책, ') + span(YL, '매일성경'));
  // 부모(엄마 · 아빠 한 그림) 원이 책 오른쪽 아래에 걸침(2026-12-26 사용자 선택: 부모시안2)
  const parents = (cx, cy, r) => { const d = 2 * r, w = d * 1.06, h = w * 560 / 760;
    return add({ left: (cx - r) + 'px', top: (cy - r) + 'px', width: d + 'px', height: d + 'px', zIndex: 3 }, '<div style="position:relative;width:100%;height:100%;border-radius:50%;overflow:hidden;background:#fdfbf5;border:8px solid ' + MT + ';box-sizing:border-box;box-shadow:0 20px 50px #000a"><img src="stills/m12_parents.png" style="position:absolute;left:' + (r - 8 - w * 401 / 760) + 'px;top:' + (d - 16 - h + d * .015) + 'px;width:' + w + 'px;height:' + h + 'px;max-width:none"></div><div style="position:absolute;left:-100px;right:-100px;top:' + (d + 14) + 'px;text-align:center;font:800 44px ' + F + ';color:' + MT + '">부모</div>'); };
  const par = parents(1300, 650, 180);
  if (!MX) pop(bk, l2.s - .05, .5); else { tl.fromTo(bk, { opacity: 0, rotationY: -92, transformOrigin: '0% 50%', transformPerspective: 1800 }, { opacity: 1, rotationY: 0, duration: .8, ease: 'power3.out', immediateRender: false }, l2.s); burst(980, 555, l2.s + .35); }
  sfx(l2.s, 'ding', .7); soft(tl, a1, l2.s + .1, .7); if (!MX) tl.fromTo(par, { opacity: 0, y: 160 }, { opacity: 1, y: 0, duration: .7, ease: 'back.out(1.6)', immediateRender: false }, l2.s + 2.0);
  else { tl.fromTo(par, { opacity: 0, x: -320, scale: .35, rotation: -25 }, { opacity: 1, x: 0, scale: 1, rotation: 0, duration: .85, ease: 'back.out(1.4)', immediateRender: false }, l2.s + 2.0); burst(1300, 650, l2.s + 2.4, 18);
    tl.to(par, { x: -320, scale: .25, rotation: -25, duration: .45, ease: 'power2.in' }, l3.s - .85); } sfx(l2.s + 2.0, 'pop', .7); soft(tl, a2, l2.s + 2.1, .7);
  off([a1, a2, par], l3.s - .45);
  { const sh = el('div', '', { position: 'absolute', left: '-260px', top: '-60px', width: '200px', height: '760px', background: 'linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.75),rgba(255,255,255,0))', transform: 'rotate(18deg)', opacity: 0 }); bk.appendChild(sh);   // 「매일성경」을 말할 때 책이 살짝 커지고 빛이 스침
    const tm = l2.e - 1.25; tl.to(bk, { scale: 1.06, duration: .5, yoyo: true, repeat: 1, ease: 'sine.inOut' }, tm); tl.fromTo(sh, { opacity: 1, x: 0 }, { x: 800, duration: .9, ease: 'power1.inOut', immediateRender: false }, tm); tl.set(sh, { opacity: 0 }, tm + .95); }
  // 3) 아이도 같은 본문: 책이 왼쪽으로 옮겨 가고 빛 줄이 폰으로 이어짐
  tl.to(bk, { x: 470 - 770, y: 400 - 240, scale: 300 / 420, transformOrigin: '0 0', duration: .9, ease: 'power3.inOut' }, l3.s - .4);
  const b1 = txt(360, 110, 1500, 80, '자녀도 ' + span(PK, '같은 본문')), ln = beam(775, 625, 385), p1 = phone('app_word_v2', 1180, 225, 360), kid = face('유년부', 1745, 560, 105, YL, '자녀');
  const ref = txt(775, 448, 385, 50, '요한복음<br>' + span(YL, '<span style="font-size:74px">3장 16절</span>'));
  soft(tl, b1, l3.s, .7); grow(ln, l3.s + .45); sfx(l3.s + 1.1, 'ding', .5);
  if (/[?&]mv=1/.test(location.search)) {   // v7 시안 1 확정
    bk.style.zIndex = 6; p1.style.zIndex = 5;
    tl.fromTo(p1, { opacity: 0, x: 980 - 1372, y: 505 - 626, scale: .65, transformOrigin: '50% 50%' }, { opacity: 1, x: 0, y: 0, scale: 1, duration: 1.0, ease: 'power3.inOut', immediateRender: false }, l3.s - .3); sfx(l3.s - .3, 'whoosh', .45);
    tl.fromTo(ref, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .5, ease: 'power3.out', immediateRender: false }, l3.s + .9); pop(kid, l3.s + 1.0);
  } else if (!MX) { pop(ref, l3.s + 1.1, .5); rise(p1, l3.s + .5); pop(kid, l3.s + 1.0); } else {
    morph([770, 240, 420, 630, 14, '#eef8ff', '#7ec8ff'], [1180, 225, 384, 803, 56, '#ffffff', '#1c2630'], l3.s - .1, .85);
    tl.fromTo(p1, { opacity: 0 }, { opacity: 1, duration: .25, immediateRender: false }, l3.s + .65); burst(1370, 620, l3.s + .65);
    tl.fromTo(ref, { opacity: 1, clipPath: 'inset(100% 0 0 0)', y: 60 }, { clipPath: 'inset(0% 0 0 0)', y: 0, duration: .6, ease: 'power3.out', immediateRender: false }, l3.s + 1.1);
    tl.fromTo(kid, { opacity: 0, x: -250, rotation: -200 }, { opacity: 1, x: 0, rotation: 0, duration: .9, ease: 'power3.out', immediateRender: false }, l3.s + .95); } mark(p1, .398, .57, l3.s + 1.5, l4.s - (MID ? 1.0 : .5));
  if (!MID) off([b1, ln, p1, kid, bk, ref], l4.s - .5); else { const t0 = l4.s - .75;
    off([b1], t0); tl.to(ref, { opacity: 0, duration: .15 }, t0 - .12); tl.to([bk, ln, ref, kid], { x: '+=520', scale: .05, opacity: 0, duration: .45, ease: 'power3.in', stagger: .04 }, t0);
    tl.to(p1, { x: 708 - 1180, y: 135 - 225, scale: 424 / 384, transformOrigin: '0 0', duration: .55, ease: 'power3.inOut' }, t0 + .1); sfx(t0 + .1, 'whoosh', .5);
    tl.to(p1, { rotationY: 90, transformOrigin: '50% 50%', x: 708 - 1180 + 20, duration: .2, ease: 'power2.in' }, t0 + .65); tl.set(p1, { opacity: 0 }, t0 + .86); }
  // 4) 퀴즈
  const p2 = phone('app_quiz_v2b', 700, 135, 400), c1 = txt(1200, 420, 640, 90, '말씀의 뜻을<br>' + span(YL, '한 번 더'), 'left');
  if (!MID) { rise(p2, l4.s - .1); soft(tl, c1, l4.s + 1.4, .8); } else {
    tl.fromTo(p2, { opacity: 1, rotationY: -90, transformPerspective: 1600 }, { rotationY: 0, duration: .35, ease: 'power2.out', immediateRender: false }, l4.s + .11); sfx(l4.s + .11, 'page'); burst(912, 570, l4.s + .2, 18);
    tl.fromTo(c1, { opacity: 0, rotationX: -95, transformOrigin: '50% 0%', transformPerspective: 900, x: -240, scale: .5 }, { opacity: 1, rotationX: 0, x: 0, scale: 1, duration: .8, ease: 'back.out(1.5)', immediateRender: false }, l4.s + 1.4); } mark(p2, .256, .351, l4.s + .6, l5.s - (MID ? .85 : .5)); if (!MID) off([p2, c1], l5.s - .4); else { off([c1], l5.s - .55); tl.to(p2, { x: 558 - 700, y: 110, scale: 364 / 424, transformOrigin: '0 0', duration: .4, ease: 'power3.inOut' }, l5.s - .55); tl.to(p2, { opacity: 0, duration: .15 }, l5.s - .15); }
  // 5) 성품기도 · 암송
  const p3 = phone('app_prayer', 560, 245, 340), p4 = phone('app_recite_v2', 1240, 245, 340), q1 = pill(730, 125, MT, '매일 성품기도'), q2 = pill(1410, 125, YL, '한 주에 한 번 암송');
  const tR = l5.s + 1.55;
  if (!MID) rise(p3, l5.s - .2); else { tl.fromTo(p3, { opacity: 0, rotationY: -90, transformPerspective: 1600 }, { opacity: 1, rotationY: 0, duration: .4, ease: 'power2.out', immediateRender: false }, l5.s - .2); sfx(l5.s - .2, 'page'); burst(730, 600, l5.s, 16); }
  if (!MID) pop(q1, l5.s); else tl.fromTo(q1, { opacity: 1, clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0 0% 0 0%)', duration: .6, ease: 'power3.out', immediateRender: false }, l5.s); mark(p3, .416, .553, l5.s + .5, l6.s - (MX ? .9 : .5)); if (!MID) { rise(p4, tR); pop(q2, tR + .2); } else { tl.fromTo(p4, { opacity: 0, x: 560 - 1240, scale: .9 }, { opacity: 1, x: 0, scale: 1, duration: .75, ease: 'power3.inOut', immediateRender: false }, tR - .1); sfx(tR - .1, 'whoosh', .5); burst(1410, 600, tR + .5, 16);
    tl.fromTo(q2, { opacity: 1, clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0 0% 0 0%)', duration: .6, ease: 'power3.out', immediateRender: false }, tR + .45); } mark(p4, .33, .472, tR + .7, l6.s - (MX ? .9 : .5)); if (!MX) off([p3, p4, q1, q2], l6.s - .4); else { const t0 = l6.s - .7; off([q1, q2], t0);
    tl.set([p3, p4], { opacity: 0 }, t0 + .02);
    morph([560, 245, 364, 760, 56, '#ffffff', '#1c2630'], [580, 490, 340, 340, 170, '#fdfbf5', MT], t0, .75, { glow: MT });
    morph([1240, 245, 364, 760, 56, '#ffffff', '#1c2630'], [1300, 490, 340, 340, 170, '#fdfbf5', YL], t0, .75, { glow: YL }); burst(750, 660, t0 + .7, 16); burst(1470, 660, t0 + .7, 16); }
  // 6) 가정에서 물어보기
  const bub = add({ left: '520px', top: '170px', width: '1180px', height: '180px' }, '<div style="height:180px;border-radius:60px;background:#fff;color:#14202e;font:900 68px/180px ' + F + ';text-align:center;white-space:nowrap">오늘 말씀에서 ' + span('#e0357f', '무엇을 느꼈니?') + '</div><div style="position:absolute;left:200px;top:178px;border:34px solid transparent;border-top:60px solid #fff"></div>');
  const m2 = parents(750, 660, 170), k2 = face('유년부', 1470, 660, 170, YL, '자녀'), tQ = l6.s + 1.7;
  if (!MX) { pop(m2, l6.s - .1); pop(k2, l6.s + .2); } else tl.fromTo([m2, k2], { opacity: 0 }, { opacity: 1, duration: .2, immediateRender: false }, l6.s + .02);
  gsap.set(bub, { transformOrigin: '230px 260px' });
  if (!MID) pop(bub, tQ, .2); else { const g = morph([750, 255, 0, 10, 5, '#ffffff', '#ff4fa3'], [750, 255, 720, 10, 5, '#ffffff', '#ff4fa3'], tQ - .85, .45, { out: .01 });
    morph([750, 255, 720, 10, 5, '#ffffff', '#ff4fa3'], [520, 170, 1180, 180, 60, '#ffffff', '#ffffff'], tQ - .4, .42, { ease: 'back.out(1.4)', out: .15 });
    tl.fromTo(bub, { opacity: 0 }, { opacity: 1, duration: .15, immediateRender: false }, tQ); burst(1110, 260, tQ + .1); }
  sfx(tQ, 'pop', .9);
  tl.fromTo(k2, { y: 0 }, { y: -22, duration: .28, yoyo: true, repeat: 3, ease: 'sine.out', immediateRender: false }, tQ + 1.6);
  if (!MID) off([bub, m2, k2], l7.s - .45); else { const t0 = l7.s - .7; tl.set([bub, m2, k2], { opacity: 0 }, t0 + .02);
    morph([520, 170, 1180, 180, 60, '#ffffff', '#ffffff'], [985, 465, 220, 330, 14, '#eef8ff', '#7ec8ff'], t0, .75);
    morph([580, 490, 340, 340, 170, '#fdfbf5', MT], [440, 588, 300, 80, 40, '#0a1016', MT], t0, .75, { glow: MT });
    morph([1300, 490, 340, 340, 170, '#fdfbf5', YL], [1450, 588, 300, 80, 40, '#0a1016', OR], t0, .75, { glow: OR }); }
  // 7) 한 말씀으로 이어짐
  const d1 = txt(360, 140, 1500, 72, span('#cfd8ea', '교회의 새벽과 가정의 하루')), d2 = txt(360, 250, 1500, 100, span(PK, '한 말씀') + '으로 이어집니다');
  const bk2 = book(985, 465, 220), _z = (bk2.style.zIndex = 5), r1 = pill(590, 588, MT, '교회의 새벽'), r2 = pill(1600, 588, OR, '가정의 하루'), g1 = beam(745, 625, 240), g2 = beam(1205, 625, 240);
  if (!MID) { soft(tl, d1, l7.s - .1, .8); pop(r1, l7.s + .2); pop(r2, l7.s + 1.0); pop(bk2, l7.s + 1.5, .4); } else {
    tl.fromTo([r1, r2, bk2], { opacity: 0 }, { opacity: 1, duration: .25, immediateRender: false }, l7.s + .02);
    tl.fromTo(d1, { opacity: 1, clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.0, ease: 'power2.inOut', immediateRender: false }, l7.s);
    tl.fromTo(bk2, { scale: 1 }, { scale: 1.12, duration: .35, yoyo: true, repeat: 1, immediateRender: false }, l7.s + 2.5); burst(1095, 630, l7.s + 2.6, 32); } grow(g1, l7.s + 1.9); gsap.set(g2, { transformOrigin: '100% 50%' }); grow(g2, l7.s + 1.9); soft(tl, d2, l7.s + 2.4, .9); sfx(l7.s + 2.4, 'bell', .5);
  const SC = new URLSearchParams(location.search).get('sc');
  if (SC) {   // V5: 매일성경 책이 네 칸으로 갈라져 점수 계단이 됨(U1 의 점수 막대를 이어 붙임)
    const s1 = LN('w12n_05'), t0 = s1.s - .6, CC = ['#EC4899', '#22C55E', '#F97316', '#3B82F6'], SX = [645, 855, 1065, 1275], HK = [70, 140, 210, 280];
    tl.to([d1, d2, r1, r2, g1, g2], { opacity: 0, y: -24, duration: .45, ease: 'power2.in' }, t0);
    tl.to(bk2, { opacity: 0, duration: .25 }, t0 + .2); sfx(t0 + .2, 'whoosh', .5);
    SX.forEach((x, i) => { const g = el('div', '', { position: 'absolute', border: '5px solid ' + CC[i], borderRadius: '14px 14px 0 0', boxSizing: 'border-box', opacity: 0, zIndex: 2, boxShadow: '0 0 24px ' + CC[i] + '66' }); cam.appendChild(g);
      tl.fromTo(g, { left: 985 + i * 55, top: 465, width: 55, height: 330, opacity: 1 }, { left: x - 85, top: 800 - HK[i], width: 170, height: HK[i], opacity: .55, duration: .8, ease: 'power3.inOut', immediateRender: false }, t0 + .2);
      tl.to(g, { opacity: 0, duration: .3 }, s1.s + 1.1 + i * .85); });
    c12x(tl, T, 'k', { S, cam });
  }
  kwTrack(S, tl, '성경미션', [[l2.s, '매일성경'], [l3.s, '말씀'], [l4.s, '퀴즈'], [l5.s, '기도'], [tR, '암송'], [l6.s, '가정에서']].concat(SC ? [[LN('w12n_05').s, '점수']] : []), SC ? T.total - 1.0 : l7.s - .1);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.04, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};
BUILDERS.c12n_a = (tl, T) => c12n(tl, T, 'a');
BUILDERS.c12n_g = (tl, T) => c12n(tl, T, 'g');
BUILDERS.c12n_n = (tl, T) => c12n(tl, T, 'n');
BUILDERS.c12n_s = (tl, T) => c12n(tl, T, 'a');
BUILDERS.c12n_t = (tl, T) => c12n(tl, T, 'T');   // 변신 시안용 12 시작(카드 없이 진행 표시에서 이어짐)
BUILDERS.c12n_f = (tl, T) => c12n(tl, T, 'F');   // 2막 최종: 11b 카드가 가운데에서 머문 뒤 제목이 됨 + 원래 속도
BUILDERS.c12n_m3 = (tl, T) => c12n(tl, T, 'k');   // 가+나 + 단계 표시, 음성 원래 속도
BUILDERS.c12n_m2 = (tl, T) => c12n(tl, T, 'm');   // 가+나 더 줄인 안: 음성 1.12배속 + 폰 등장 빠르게
BUILDERS.c12n_m = (tl, T) => c12n(tl, T, 'a');   // 가+나 합친 안: 쉼은 줄이되 암송 뒤 도장 앞에서 한 번 쉼(build_audio 의 c12n_m)   // 12 줄이기 시안: 음성 사이 쉼만 줄임(build_audio 의 c12n_s)
BUILDERS.c12br = (tl, T) => {   // 12 나누기 시안: 숨 고르기 화면
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); gsap.set([bl, ct], { opacity: 1 });
  const t = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '400px', textAlign: 'center', opacity: 0 }, '<div style="font:700 46px ' + F + ';color:' + CB.pk + ';letter-spacing:6px;margin-bottom:18px">성경미션</div><div style="font:800 100px ' + F + ';color:#fff">이어서, 기도와 암송</div>'); cam.appendChild(t);
  tl.fromTo(t, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .5, immediateRender: false }, .15); tl.to(t, { opacity: 0, duration: .4 }, T.total - .45);
};
BUILDERS.c12n_t = (tl, T) => c12n(tl, T, 't');


// 3단계 13번 성경통독(새 대사 C안): 2차 배경 · 폰 한 대 · 분홍 괄호 · 화면 넘김
BUILDERS.c13n = BUILDERS.c13n_mt = (tl, T) => {
  window.KWM = true;
  const S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif';
  const l1 = L('w13_01'), l2 = L('w13n_02'), l3 = L('w13n_03'), NO4 = !window.TIM[window.SCENE].lines.some(x => x.id == 'w13_07'), l4 = NO4 ? { s: T.total - .2, e: T.total } : L('w13_07');   // 2026-12-29 w13_07 을 뺀 음성
  const blogo = brandTag(S, '성경말씀', 'L', 50); tl.to(blogo, { opacity: 1, duration: .8 }, l1.s - .2);
  const ct = churchTag(S); tl.to(ct, { opacity: 1, duration: .8 }, l1.s + .3);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.4, ease: 'sine.inOut' }, 0); sfx(0, 'swell');
  const t1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '360px', textAlign: 'center', font: '800 120px ' + F, color: '#fff', letterSpacing: '-2px', lineHeight: 1.25 }, '<div style="font:700 46px ' + F + ';color:' + CB.pk + ';letter-spacing:6px;margin-bottom:18px">두 번째 도전</div><div>성경통독</div>'); cam.appendChild(t1);
  soft(tl, t1.children[0], l1.s - .1, 1.0); soft(tl, t1.children[1], l1.s + .7, 1.2);
  tl.to(t1, { opacity: 0, y: -30, duration: .8 }, l2.s - .3);
  const LO = window.SCENE == 'c13n_mt' ? new URLSearchParams(location.search).get('lo') : null, PX2 = 1165; const PX = LO ? 945 : 765, PY = 110, ph = el('div', '', { position: 'absolute', left: PX + 'px', top: PY + 'px', width: '390px', height: '845px', borderRadius: AN ? '30px' : '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)', opacity: 0 }); cam.appendChild(ph);
  const scr = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: AN ? '18px' : '44px', overflow: 'hidden', background: '#f4f6f0' }); ph.appendChild(scr);
  const SH = {}; ['app_read_list', 'app_read_chapter', 'app_read_home'].forEach((n, i) => { const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', opacity: i ? 0 : 1 }); im.src = 'stills/' + n + (V11 ? '_ns' : '') + '.png'; scr.appendChild(im); SH[n] = im; });
  tl.fromTo(ph, { opacity: 0, y: 160 }, { opacity: 1, y: 0, duration: 1.8, ease: 'power3.out', immediateRender: false }, l2.s + .2); sfx(l2.s + .2, 'whoosh', .6);
  const X = u => PX + 14 - 7.75 + u * .968, Y = v => PY + 14 + v * .968, BX = (u0, v0, u1, v1) => [X(u0) - 8, Y(v0) - 8, X(u1) + 8, Y(v1) + 8];
  const FO = { w: 8, L: 34, g: 60, fade: .4, cap: 'butt', hr: .5, ul: 4, ulw: 6, dur: .8 };
  const _S2 = HY ? Math.min(l2.s + 2.9, l3.s - 1.9) : Math.max(l2.s + 2.9, Math.min(l2.s + 3.24, l3.s - 2.0));   // 10단계(소진): 짧아진 음성에서도 02 단계가 1.3초 이상 보이게
  const ST = [[l2.s, _S2 - .14, '01', '읽기', 'app_read_list', [12, 82, 378, 140], '창세기부터<br>요한계시록까지<br>' + pkT('내 속도로'), .9],
    [_S2, l3.s - .7, '02', '체크', 'app_read_chapter', [12, 268, 378, 540], '읽은 장은<br>' + pkT('하나씩 체크'), .1],
    [l3.s, l3.s + 1.3, '03', '진도율', 'app_read_home', [12, 118, 378, 300], pkT('진도율') + '이<br>차오르고', .1],
    [l3.s + 1.6, l4.s - .7, '04', '이어 읽기', 'app_read_home', [12, 575, 378, 740], '멈춘 곳에서<br>' + pkT('다시 이어 읽기'), .1]];
  let cur = 'app_read_list';
  ST.forEach(([t0, t1e, no, name, shot, box, txt, bo], i) => {
    if (shot !== cur) { swapShot(tl, SH[cur], SH[shot], t0 - .3); sfx(t0 - .3, 'page'); cur = shot; }
    const outT = i < ST.length - 1 ? Math.max(t0 + .8, ST[i + 1][0] - .65) : t1e - .3;
    const ttl = el('div', '', { position: 'absolute', left: '60px', top: '380px', width: '620px', textAlign: 'right', opacity: 0 }, '<div style="font:700 44px ' + F + ';color:' + CB.pk + ';letter-spacing:4px">' + no + '</div><div style="font:800 ' + (name.length > 3 ? 112 : 140) + 'px ' + F + ';color:#fff;white-space:nowrap">' + name + '</div>'); cam.appendChild(ttl);
    soft(tl, ttl, t0 - (i ? .3 : 0), .7); tl.to(ttl, { opacity: 0, y: -20, duration: .3 }, outT);
    { const it = indexTag(S, '성경통독', no, name); tl.to(it, { opacity: 1, duration: .5 }, t0 - .3); tl.to(it, { opacity: 0, duration: .3 }, outT); }
    const d = el('div', '', { position: 'absolute', left: '1240px', top: '430px', width: '620px', font: '600 50px ' + F, color: CB.sub, lineHeight: 1.45, opacity: 0 }, txt); cam.appendChild(d);
    soft(tl, d, t0 + (i ? .05 : .7), .6, 16); tl.to(d, { opacity: 0, duration: .3 }, outT);
    focusA(tl, cam, Object.assign({ box: BX.apply(null, box).map((v, j) => (j % 2 == 0 && LO && i >= 1) ? v + (PX2 - PX) : v), t: t0 + bo, tOut: t1e - .3 }, FO));
  });
  if (V11) [[l2.s, _S2 - .5, '창세기부터<br>' + pkT('요한계시록')], [_S2, l3.s - .7, '장마다<br>' + pkT('체크')]].forEach(([a, b, h], k) => { const e = el('div', '', { position: 'absolute', left: k ? '370px' : '1400px', width: '480px', top: '420px', font: '900 ' + (k ? 92 : 80) + 'px ' + F, color: '#fff', lineHeight: 1.3, whiteSpace: 'nowrap', letterSpacing: '-2px', opacity: 0, zIndex: 40 }, h); cam.appendChild(e); soft(tl, e, a + (k ? -.8 : .3), .5, 24); tl.to(e, { opacity: 0, duration: .25 }, b + (k ? .5 : -.3)); });
  if (LO) tl.to(ph, { x: PX2 - PX, duration: 1.0, ease: 'power3.inOut' }, ST[1][0] - .3);   // 링이 나올 때 폰이 오른쪽으로 슬라이드
  kwTrack(S, tl, '성경통독', ST.map((r, i) => [r[0] - .3, r[3]]), T.total);
  const MT = window.SCENE == 'c13n_mt' ? new URLSearchParams(location.search).get('mt') : null;
  if (MT >= '2' && MT <= '7') {   // 통독 변신: 진도율 원이 폰에서 떠올라 차오른 뒤 돌아감(3안은 장 체크 점들이 날아와 원을 채움)
    const RC = LO ? [875, 540] : [500, 540], RS = 300, DX = LO ? PX2 - 765 : 0, W = MT == '5' || MT == '7', R6 = MT == '6' || MT == '7', o = { p: 0 }, tA = MT != '2' ? l2.s + 3.9 : l3.s - .3, tF = MT != '2' ? l2.s + 4.4 : l3.s + .1, tB = LO ? l4.s - 1.05 : l3.s + 2.5;
    const ring = el('div', '', { position: 'absolute', left: (RC[0] - RS / 2) + 'px', top: (RC[1] - RS / 2) + 'px', width: RS + 'px', height: RS + 'px', borderRadius: '50%', opacity: 0, zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 80px rgba(111,224,184,.35)' }); cam.appendChild(ring);
    const inn = el('div', '', { width: (RS - 70) + 'px', height: (RS - 70) + 'px', borderRadius: '50%', background: '#07120d', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', font: '900 76px ' + F, color: '#fff' }); ring.appendChild(inn);
    const num = el('div', '', {}, '0%'), lab = el('div', '', { font: '700 30px ' + F, color: '#fff', whiteSpace: 'nowrap' }, '창세기 진도율'); inn.appendChild(num); inn.appendChild(lab);
    let paint = () => { ring.style.background = 'conic-gradient(#6fe0b8 ' + o.p + '%, rgba(255,255,255,.14) 0)'; num.textContent = Math.round(o.p) + '%'; }; paint();
    const FX0 = LO ? 395 : 370, FY0 = -305;   // 폰 안 진도율 원이 있는 자리(근사값)
    tl.fromTo(ring, { opacity: 0, scale: .25, x: FX0, y: FY0 }, { opacity: 1, scale: 1, x: 0, y: 0, duration: 1.0, ease: 'back.out(1.4)', immediateRender: false }, tA); sfx(tA, 'whoosh', .7);
    if (MT == '3') for (let k = 0; k < 6; k++) { const d = el('div', '', { position: 'absolute', left: (820 + DX + (k % 3) * 62) + 'px', top: (420 + Math.floor(k / 3) * 70) + 'px', width: '30px', height: '30px', borderRadius: '50%', background: '#6fe0b8', boxShadow: '0 0 18px #6fe0b8', opacity: 0, zIndex: 61, font: '900 20px ' + F, color: '#07120d', display: 'flex', alignItems: 'center', justifyContent: 'center' }, V11 ? '' : '✓'); cam.appendChild(d); const t = tA + .5 + k * .2;
      tl.fromTo(d, { opacity: 1, x: 0, y: 0, scale: 1 }, { x: RC[0] - (820 + DX + (k % 3) * 62) - 15, y: RC[1] - (420 + Math.floor(k / 3) * 70) - 15, scale: .5, duration: .9, ease: 'power2.inOut', immediateRender: false }, t); tl.to(d, { opacity: 0, duration: .15 }, t + .85); sfx(t + .8, 'tick', 1.6); }
    if (MT >= '4') {   // 더 화려한 변신 3종: 4 별빛 소용돌이 · 5 물이 차오름 · 6 마법진 + 폭죽
      const cols = ['#ffd25a', '#ff4fa3', '#6aa8ff', '#6fe0b8', '#fff'], sp = k => [820 + DX + (k % 4) * 55, 400 + Math.floor(k / 4) * 60], rnd = k => (Math.sin(k * 127.1) * 43758.5453) % 1;
      let wat = null;
      if (W) { inn.style.position = 'relative'; inn.style.overflow = 'hidden'; wat = el('div', '', { position: 'absolute', left: '-10%', bottom: 0, width: '120%', height: '0%', background: 'linear-gradient(180deg,rgba(111,224,184,.55),rgba(52,211,153,.8))', borderRadius: '45% 55% 0 0 / 14% 14% 0 0', zIndex: 0 }); inn.insertBefore(wat, inn.firstChild); [num, lab].forEach(e => { e.style.position = 'relative'; e.style.zIndex = 2; }); const _p = paint; paint = () => { _p(); wat.style.height = (o.p * 1.5) + '%'; }; paint(); }
      if (R6) { const rn = el('div', '', { position: 'absolute', left: (RC[0] - RS / 2 - 40) + 'px', top: (RC[1] - RS / 2 - 40) + 'px', width: (RS + 80) + 'px', height: (RS + 80) + 'px', borderRadius: '50%', border: '4px dashed #ffe98a', opacity: 0, zIndex: 59 }); cam.appendChild(rn); tl.set(rn, { opacity: .9 }, tA + .2); tl.fromTo(rn, { rotation: 0, scale: 1.4 }, { rotation: 360, scale: 1, duration: 3.6, ease: 'power1.out', immediateRender: false }, tA + .2); tl.to(rn, { opacity: 0, duration: .5 }, tB - .6); }   // 12-17: 나타남 tween 이 opacity 를 계속 .9 로 써서, 짧은 음성(혜리)에서 사라짐 tween 과 겹치면 링이 남던 문제 → opacity 는 set 으로만
      for (let k = 0; k < 12; k++) { const [sx, sy] = sp(k), d = el('div', '', { position: 'absolute', left: sx + 'px', top: sy + 'px', width: '24px', height: '24px', borderRadius: '50%', background: MT == '4' ? cols[k % 5] : '#6fe0b8', boxShadow: '0 0 20px ' + (MT == '4' ? cols[k % 5] : '#6fe0b8'), opacity: 0, zIndex: 61, display: 'flex', alignItems: 'center', justifyContent: 'center', font: '900 16px ' + F, color: '#07120d' }, MT == '4' || V11 ? '' : '✓'); cam.appendChild(d); const t = tA + .5 + k * .15, q = { e: 0 }, amp = (k % 2 ? 1 : -1) * (MT == '4' ? 160 : R6 ? 110 : 40), dx = RC[0] - sx - 12, dy = RC[1] - sy - 12, L = Math.hypot(dx, dy) || 1;
        tl.fromTo(d, { opacity: 0 }, { opacity: 1, duration: .15, immediateRender: false }, t);
        tl.fromTo(q, { e: 0 }, { e: 1, duration: MT == '4' ? 1.3 : 1.0, ease: W ? 'power2.in' : 'power2.inOut', immediateRender: false, onUpdate: () => { const w = Math.sin(q.e * Math.PI) * amp; gsap.set(d, { x: dx * q.e - dy / L * w, y: dy * q.e + dx / L * w, scale: 1 - .5 * q.e }); } }, t);
        tl.to(d, { opacity: 0, duration: .15 }, t + (MT == '4' ? 1.25 : .95)); sfx(t + (MT == '4' ? 1.2 : .95), 'tick', 1.6);
        if (W) { const rp = el('div', '', { position: 'absolute', left: (RC[0] - 40) + 'px', top: (RC[1] + 30 - 12) + 'px', width: '80px', height: '24px', borderRadius: '50%', border: '3px solid #e8fff6', opacity: 0, zIndex: 62 }); cam.appendChild(rp); tl.fromTo(rp, { opacity: .9, scale: .3 }, { opacity: 0, scale: 2.2, duration: .7, ease: 'power2.out', immediateRender: false }, t + .95); } }
      const tb = tF + 1.9;   // 46% 에 닿는 순간(옆 앱 화면의 창세기 진도와 같게, 12-26)
      tl.fromTo(ring, { scale: 1 }, { scale: 1.12, duration: .22, yoyo: true, repeat: 1, ease: 'power2.out', immediateRender: false }, tb);
      if (MT == '4') for (let r = 0; r < 16; r++) { const ry = el('div', '', { position: 'absolute', left: (RC[0] - 3) + 'px', top: (RC[1] - 190) + 'px', width: '6px', height: '110px', borderRadius: '3px', background: 'linear-gradient(180deg,#fff7c8,rgba(255,233,138,0))', transformOrigin: '50% 190px', rotation: r * 22.5, opacity: 0, zIndex: 58 }); cam.appendChild(ry); tl.fromTo(ry, { opacity: 1, scaleY: .2 }, { opacity: 0, scaleY: 1.3, duration: .9, ease: 'power2.out', immediateRender: false }, tb); }
      if (R6) for (let r = 0; r < 28; r++) { const a = r / 28 * 6.283 + rnd(r) * .3, rr = 230 + Math.abs(rnd(r + 5)) * 140, cf = el('div', '', { position: 'absolute', left: (RC[0] - 7) + 'px', top: (RC[1] - 4) + 'px', width: '14px', height: '8px', borderRadius: '2px', background: cols[r % 5], opacity: 0, zIndex: 63 }); cam.appendChild(cf); tl.fromTo(cf, { opacity: 1, x: 0, y: 0, rotation: 0 }, { x: Math.cos(a) * rr, y: Math.sin(a) * rr + 60, rotation: 540 + r * 20, opacity: 0, duration: 1.4, ease: 'power2.out', immediateRender: false }, tb); }
      sfx(tb, R6 ? 'bell' : 'ding', .9); if (W) sfx(tF, 'swell', .5); }
    tl.to(o, { p: 46, duration: MT != '2' ? 2.0 : 1.6, ease: 'power2.out', onUpdate: paint }, tF); sfx(tF + 1.5, 'ding', .8);
    tl.to(ring, { opacity: 0, scale: .25, x: FX0, y: FY0, duration: .9, ease: 'power2.in' }, tB); }
  sfx(l2.s + .9, 'ding', .7);
  tl.to(ph, { opacity: 0, scale: .92, duration: .9, ease: 'power2.in' }, l4.s - .5);
  const fin = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '400px', textAlign: 'center', font: '800 92px ' + F, color: '#fff', lineHeight: 1.3, letterSpacing: '-2px' }, '<div>읽은 만큼 쌓이고,</div><div>멈춘 곳에서 ' + pkT('이어집니다') + '.</div>'); cam.appendChild(fin);
  if (NO4) fin.style.display = 'none'; soft(tl, fin.children[0], l4.s - .1, 1.1); soft(tl, fin.children[1], l4.s + (HY ? .8 : 1.1), HY ? 1.0 : 1.2); sfx(l4.s + (HY ? .9 : 1.2), 'bell', .7);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.04, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 2차 13번 성경통독(12번과 같은 B안, 실제 통독 화면)
BUILDERS.c13_reading = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif';
  const l1 = L('w13_01'), l2 = L('w13_02'), l7 = L('w13_07');
  const blogo = brandTag(S, '성경말씀', 'L', 50); tl.to(blogo, { opacity: 1, duration: .8 }, l1.s - .2); const ct = churchTag(S); tl.to(ct, { opacity: 1, duration: .8 }, l1.s + .3);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.4, ease: 'sine.inOut' }, 0); sfx(0, 'swell');
  const t1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '360px', textAlign: 'center', font: '800 120px ' + F, color: '#fff', letterSpacing: '-2px', lineHeight: 1.25 }, '<div style="font:700 46px ' + F + ';color:' + CB.pk + ';letter-spacing:6px;margin-bottom:18px">두 번째 도전</div><div>성경통독</div>'); cam.appendChild(t1);
  soft(tl, t1.children[0], l1.s - .1, 1.0); soft(tl, t1.children[1], l1.s + .7, 1.2);
  tl.to(t1, { opacity: 0, y: -30, duration: .8 }, l2.s - .3);
  const PX = 765, PY = 110, ph = el('div', '', { position: 'absolute', left: PX + 'px', top: PY + 'px', width: '390px', height: '845px', borderRadius: AN ? '30px' : '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)', opacity: 0 }); cam.appendChild(ph);
  const scr = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: AN ? '18px' : '44px', overflow: 'hidden', background: '#f4f6f0' }); ph.appendChild(scr);
  const SH = {}; ['app_read_list', 'app_read_chapter', 'app_read_home', 'app_read_people'].forEach((n, i) => { const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', opacity: i ? 0 : 1 }); im.src = 'stills/' + n + '.png'; scr.appendChild(im); SH[n] = im; });
  tl.fromTo(ph, { opacity: 0, y: 160 }, { opacity: 1, y: 0, duration: 1.8, ease: 'power3.out', immediateRender: false }, l2.s + .2); sfx(l2.s + .2, 'whoosh', .6);
  const a2 = el('div', '', { position: 'absolute', left: '1240px', top: '430px', font: '600 48px ' + F, color: CB.sub, lineHeight: 1.45 }, '창세기부터 요한계시록까지,<br>' + pkT('내 속도로')); cam.appendChild(a2);
  soft(tl, a2, l2.s + .9, 1.0); tl.to(a2, { opacity: 0, duration: .5 }, l2.e + .2);
  const X = u => PX + 14 - 7.75 + u * .968, Y = v => PY + 14 + v * .968, BX = (u0, v0, u1, v1) => [X(u0) - 8, Y(v0) - 8, X(u1) + 8, Y(v1) + 8];
  const ST = [['w13_03', '01', '장 체크', 'app_read_chapter', [14, 262, 378, 440], '다 읽은 장은<br>' + pkT('하나씩 체크')],
    ['w13_04', '02', '진도율', 'app_read_home', [12, 120, 378, 300], '진도율이 차오르고<br>' + pkT('연속 읽은 날')],
    ['w13_05', '03', '이어 읽기', 'app_read_home', [12, 575, 378, 740], '멈춘 곳에서<br>' + pkT('다시 한 장')],
    ['w13_06', '04', '함께', 'app_read_people', [24, 348, 110, 382], '진도를 보며<br>' + pkT('응원 한마디'), { L: 16, w: 7, ul: 7, g: 40 }]];
  let cur = 'app_read_list';
  ST.forEach(([id, no, name, shot, box, txt, fo], i) => {
    const l = L(id), next = ST[i + 1], endT = next ? L(next[0]).s - .8 : l7.s - .5;
    { const it = indexTag(S, '성경통독', no, name); tl.to(it, { opacity: 1, duration: .5 }, l.s - .3); tl.to(it, { opacity: 0, duration: .4 }, endT); }
    const ttl = el('div', '', { position: 'absolute', left: '60px', top: '380px', width: '620px', textAlign: 'right' }, '<div style="font:700 44px ' + F + ';color:' + CB.pk + ';letter-spacing:4px">' + no + '</div><div style="font:800 ' + (name.length > 3 ? 112 : 140) + 'px ' + F + ';color:#fff;white-space:nowrap">' + name + '</div>'); cam.appendChild(ttl);
    soft(tl, ttl, l.s - .3, .9); tl.to(ttl, { opacity: 0, y: -20, duration: .5 }, endT);
    if (shot !== cur) { swapShot(tl, SH[cur], SH[shot], l.s - .35); sfx(l.s - .35, 'page'); cur = shot; }
    const d = el('div', '', { position: 'absolute', left: '1240px', top: '430px', width: '620px', font: '600 50px ' + F, color: CB.sub, lineHeight: 1.45 }, txt); cam.appendChild(d);
    soft(tl, d, l.s + .1, .8, 16); tl.to(d, { opacity: 0, duration: .45 }, endT);
    focusA(tl, cam, Object.assign({ box: BX.apply(null, box), t: l.s + .1, tOut: l.e - .5, w: 8, L: 34, g: 60, fade: .6, cap: 'butt', hr: .5, ul: 4, ulw: 6 }, fo || {}));
  });
  sfx(L('w13_03').s + 1.6, 'ding', .7);
  tl.to(ph, { opacity: 0, scale: .92, duration: .9, ease: 'power2.in' }, l7.s - .5);
  const fin = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '400px', textAlign: 'center', font: '800 92px ' + F, color: '#fff', lineHeight: 1.3, letterSpacing: '-2px' }, '<div>각자 읽지만,</div><div>' + pkT('함께') + ' 걷는 길입니다.</div>'); cam.appendChild(fin);
  soft(tl, fin.children[0], l7.s - .1, 1.1); soft(tl, fin.children[1], l7.s + 1.1, 1.2); sfx(l7.s + 1.2, 'bell', .7);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.04, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 2차 14번 성경필사(B안, 실제 필사 화면 · 한 글자씩 쳐 가는 단계 그림)
BUILDERS.c14_copy = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif';
  const l1 = L('w14_01'), l2 = L('w14_02'), l6 = L('w14_06'), V3 = new URLSearchParams(location.search).get('v') !== '0';
  if (V3) { const bl = brandTag(S, '성경말씀', 'L', 50); tl.to(bl, { opacity: 1, duration: .8 }, l1.s - .2); const ct = churchTag(S); tl.to(ct, { opacity: 1, duration: .8 }, l1.s + .3); }
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.4, ease: 'sine.inOut' }, 0); sfx(0, 'swell');
  const t1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '360px', textAlign: 'center', font: '800 120px ' + F, color: '#fff', letterSpacing: '-2px', lineHeight: 1.25 }, '<div style="font:700 46px ' + F + ';color:' + CB.pk + ';letter-spacing:6px;margin-bottom:18px">세 번째 도전</div><div>성경필사</div>'); cam.appendChild(t1);
  soft(tl, t1.children[0], l1.s - .1, 1.0); soft(tl, t1.children[1], l1.s + .7, 1.2);
  tl.to(t1, { opacity: 0, y: -30, duration: .8 }, l2.s - .5);
  const PX = 765, PY = 110, ph = el('div', '', { position: 'absolute', left: PX + 'px', top: PY + 'px', width: '390px', height: '845px', borderRadius: AN ? '30px' : '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)', opacity: 0 }); cam.appendChild(ph);
  const scr = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: AN ? '18px' : '44px', overflow: 'hidden', background: '#f7f3ea' }); ph.appendChild(scr);
  const SH = {}; ['cw_s0', 'cw_s1', 'cw_s2', 'cw_s3', 'cw_s4', 'cw_s5', 'cw_s6', 'copy_books'].forEach((n, i) => { const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', opacity: i ? 0 : 1 }); im.src = 'stills/app_' + n + '.png'; scr.appendChild(im); SH[n] = im; });
  tl.fromTo(ph, { opacity: 0, y: 160 }, { opacity: 1, y: 0, duration: 1.6, ease: 'power3.out', immediateRender: false }, l2.s - .4); sfx(l2.s - .4, 'whoosh', .6);
  let cur = 'cw_s0';
  const go = (n, t, soft2) => { if (n === cur) return; if (soft2) { swapShot(tl, SH[cur], SH[n], t); sfx(t, 'page'); } else { tl.set(SH[n], { opacity: 1 }, t); tl.set(SH[cur], { opacity: 0 }, t + .02); sfx(t, 'tick', 1.5); } cur = n; };
  const X = u => PX + 14 - 7.75 + u * .968, Y = v => PY + 14 + v * .968, BX = (u0, v0, u1, v1) => [X(u0) - 8, Y(v0) - 8, X(u1) + 8, Y(v1) + 8];
  // [음성, 번호, 이름, 화면 순서[[화면, 문장 시작 뒤 초]], 짚을 곳, 오른쪽 글]
  const ST = [['w14_02', '01', '따라 쓰기', [['cw_s1', 1.0], ['cw_s2', 2.4]], [30, 600, 360, 726], '한 글자씩<br>' + pkT('말씀을 따라'), { ul: 1 }],
    ['w14_03', '02', '빨간 글자', [['cw_s3', .2], ['cw_s4', 2.6]], [30, 452, 360, 562], '틀린 글자는<br>' + pkT('빨갛게 알려 줘요'), { ul: 3 }],
    ['w14_04', '03', '다음 절', [['cw_s5', .1], ['cw_s6', 1.9]], [28, 392, 362, 434], '다 맞게 쓰면<br>' + pkT('저절로 다음 절')],
    ['w14_05', '04', '기록', [['copy_books', -.35]], [28, 528, 362, 738], '필사한 장이<br>' + pkT('차곡차곡'), { ul: 1 }]];
  ST.forEach(([id, no, name, seq, box, txt, fo], i) => {
    if (V3) { const it = indexTag(S, '성경필사', no, name); tl.to(it, { opacity: 1, duration: .5 }, L(id).s - .3); tl.to(it, { opacity: 0, duration: .4 }, (ST[i + 1] ? L(ST[i + 1][0]).s - .8 : l6.s - .5)); }
    const l = L(id), next = ST[i + 1], endT = next ? L(next[0]).s - .8 : l6.s - .5;
    const ttl = el('div', '', { position: 'absolute', left: '60px', top: '380px', width: '620px', textAlign: 'right' }, '<div style="font:700 44px ' + F + ';color:' + CB.pk + ';letter-spacing:4px">' + no + '</div><div style="font:800 ' + (name.length > 3 ? 112 : 140) + 'px ' + F + ';color:#fff;white-space:nowrap">' + name + '</div>'); cam.appendChild(ttl);
    soft(tl, ttl, l.s - .3, .9); tl.to(ttl, { opacity: 0, y: -20, duration: .5 }, endT);
    seq.forEach(([n, o]) => go(n, l.s + o, n === 'copy_books'));
    const d = el('div', '', { position: 'absolute', left: '1240px', top: '430px', width: '620px', font: '600 50px ' + F, color: CB.sub, lineHeight: 1.45 }, txt); cam.appendChild(d);
    soft(tl, d, l.s + .1, .8, 16); tl.to(d, { opacity: 0, duration: .45 }, endT);
    focusA(tl, cam, Object.assign({ box: BX.apply(null, box), t: l.s + .1, tOut: l.e - .5, w: 8, L: 34, g: 60, fade: .6, cap: 'butt', hr: V3 ? .5 : 1, ul: V3 ? 4 : 22, ulw: V3 ? 6 : 0 }, V3 && fo ? fo : {}));
  });
  sfx(L('w14_04').s + 1.9, 'ding', .7);
  tl.to(ph, { opacity: 0, scale: .92, duration: .9, ease: 'power2.in' }, l6.s - .5);
  const fin = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '400px', textAlign: 'center', font: '800 92px ' + F, color: '#fff', lineHeight: 1.3, letterSpacing: '-2px' }, '<div>천천히 쓴 말씀이,</div><div>' + pkT('마음') + '에 새겨집니다.</div>'); cam.appendChild(fin);
  soft(tl, fin.children[0], l6.s - .1, 1.1); soft(tl, fin.children[1], l6.s + 1.1, 1.2); sfx(l6.s + 1.2, 'bell', .7);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.04, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 3단계 14번 성경필사(새 대사 A안: 기존 녹음 3줄)
BUILDERS.c14n = BUILDERS.c14n_mt = (tl, T) => {
  window.KWM = true;
  const PV = window.SCENE == 'c14n_mt' ? new URLSearchParams(location.search).get('pv') : null;
  const S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif';
  const l1 = L('w14_01'), l2 = L('w14_02'), l6 = { s: L('w14_03').e + .8 }, V3 = new URLSearchParams(location.search).get('v') !== '0';
  if (V3) { const bl = brandTag(S, '성경말씀', 'L', 50); tl.to(bl, { opacity: 1, duration: .8 }, l1.s - .2); const ct = churchTag(S); tl.to(ct, { opacity: 1, duration: .8 }, l1.s + .3); }
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.4, ease: 'sine.inOut' }, 0); sfx(0, 'swell');
  const t1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '360px', textAlign: 'center', font: '800 120px ' + F, color: '#fff', letterSpacing: '-2px', lineHeight: 1.25 }, '<div style="font:700 46px ' + F + ';color:' + CB.pk + ';letter-spacing:6px;margin-bottom:18px">세 번째 도전</div><div>성경필사</div>'); cam.appendChild(t1);
  soft(tl, t1.children[0], l1.s - .1, 1.0); soft(tl, t1.children[1], l1.s + .7, 1.2);
  tl.to(t1, { opacity: 0, y: -30, duration: .8 }, l2.s - .5);
  const PX = PV ? 945 : 765, PY = 110, ph = el('div', '', { position: 'absolute', left: PX + 'px', top: PY + 'px', width: '390px', height: '845px', borderRadius: AN ? '30px' : '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)', opacity: 0 }); cam.appendChild(ph);
  const scr = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: AN ? '18px' : '44px', overflow: 'hidden', background: '#f7f3ea' }); ph.appendChild(scr);
  const SH = {}; ['cw_s0', 'cw_s1', 'cw_s2', 'cw_s3', 'cw_s4', 'cw_s5', 'cw_s6', 'copy_books'].forEach((n, i) => { const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', opacity: i ? 0 : 1 }); im.src = 'stills/app_' + n + (AN && n.startsWith('cw_') ? '_an' : V11 && n != 'copy_books' ? '_ns' : '') + '.png'; scr.appendChild(im); SH[n] = im; });
  tl.fromTo(ph, { opacity: 0, y: 160 }, { opacity: 1, y: 0, duration: 1.6, ease: 'power3.out', immediateRender: false }, l2.s - .4); sfx(l2.s - .4, 'whoosh', .6);
  let cur = 'cw_s0';
  const go = (n, t, soft2) => { if (n === cur) return; if (soft2) { swapShot(tl, SH[cur], SH[n], t); sfx(t, 'page'); } else { tl.set(SH[n], { opacity: 1 }, t); tl.set(SH[cur], { opacity: 0 }, t + .02); sfx(t, 'tick', 1.5); } cur = n; };
  const X = u => PX + 14 - 7.75 + u * .968, Y = v => PY + 14 + v * .968, BX = (u0, v0, u1, v1) => [X(u0) - 8, Y(v0) - 8, X(u1) + 8, Y(v1) + 8];
  // [음성, 번호, 이름, 화면 순서[[화면, 문장 시작 뒤 초]], 짚을 곳, 오른쪽 글]
  const ST = [['w14_02', '01', '따라 쓰기', [['cw_s1', 1.0], ['cw_s2', 2.4]], [30, AN ? 578 : 600, 360, AN ? 694 : 726], '한 글자씩<br>' + pkT('말씀을 따라'), { ul: 1 }],
    ['w14_03', '02', '빨간 글자', [['cw_s3', .2], ['cw_s4', 2.6]], [30, AN ? 420 : 452, 360, AN ? 530 : 562], '틀린 글자는<br>' + pkT('빨갛게 알려 줘요'), { ul: 3 }]];
  ST.forEach(([id, no, name, seq, box, txt, fo], i) => {
    if (V3) { const it = indexTag(S, '성경필사', no, name); tl.to(it, { opacity: 1, duration: .5 }, L(id).s - .3); tl.to(it, { opacity: 0, duration: .4 }, (ST[i + 1] ? L(ST[i + 1][0]).s - .8 : l6.s - .5)); }
    const l = L(id), next = ST[i + 1], endT = next ? L(next[0]).s - .8 : l6.s - .5;
    const ttl = el('div', '', { position: 'absolute', left: '60px', top: '380px', width: '620px', textAlign: 'right' }, '<div style="font:700 44px ' + F + ';color:' + CB.pk + ';letter-spacing:4px">' + no + '</div><div style="font:800 ' + (name.length > 3 ? 112 : 140) + 'px ' + F + ';color:#fff;white-space:nowrap">' + name + '</div>'); cam.appendChild(ttl);
    soft(tl, ttl, l.s - .3, .9); tl.to(ttl, { opacity: 0, y: -20, duration: .5 }, endT);
    seq.forEach(([n, o]) => go(n, l.s + o, n === 'copy_books'));
    const d = el('div', '', { position: 'absolute', left: '1240px', top: '430px', width: '620px', font: '600 50px ' + F, color: CB.sub, lineHeight: 1.45 }, txt); cam.appendChild(d);
    soft(tl, d, l.s + .1, .8, 16); tl.to(d, { opacity: 0, duration: .45 }, endT);
    focusA(tl, cam, Object.assign({ box: BX.apply(null, box).map((v, j) => (j % 2 == 0 && PV && PV != '1' && i == 1) ? v + (420 - PX) : v), t: l.s + .1, tOut: (PV == '1' && i == 1) ? l.s + .5 : l.e - .5, w: 8, L: 34, g: 60, fade: .6, cap: 'butt', hr: V3 ? .5 : 1, ul: V3 ? 4 : 22, ulw: V3 ? 6 : 0 }, V3 && fo ? fo : {}));
  });
  if (V11) { const e = el('div', '', { position: 'absolute', left: '1430px', width: '460px', top: '420px', font: '900 86px ' + F, color: '#fff', lineHeight: 1.3, whiteSpace: 'nowrap', letterSpacing: '-2px', opacity: 0, zIndex: 40 }, '말씀을<br>' + pkT('한 글자씩')); cam.appendChild(e); soft(tl, e, l2.s + .3, .6, 24); tl.to(e, { opacity: 0, duration: .3 }, L('w14_03').s - .4); }
  kwTrack(S, tl, '성경필사', ST.map((r, i) => [L(r[0]).s - .3, r[2]]), T.total);
  if (PV) {   // 필사 개선: 1 폰이 예시 화면으로 변신 · 2 폰이 왼쪽으로, 오른쪽에 예시 · 3 지시선 + 예시를 쓰는 효과
    const l3 = L('w14_03'), PXL = 420, c = PV == '1' ? [1140, 540, 1100, 420, 80] : [1370, 540, 900, 420, 62], [cx, cy, pw, phh, fs] = c, tp = l3.s;
    const panel = el('div', '', { position: 'absolute', left: (cx - pw / 2) + 'px', top: (cy - phh / 2) + 'px', width: pw + 'px', height: phh + 'px', borderRadius: '36px', background: 'rgba(255,255,255,.07)', border: '4px solid rgba(255,255,255,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 ' + fs + 'px ' + F, color: '#fff', whiteSpace: 'nowrap', opacity: 0, zIndex: 30 }); cam.appendChild(panel);
    const mk = (t, st) => { const e = el('span', '', Object.assign({ display: 'inline-block', whiteSpace: 'pre' }, st || {}), t); panel.appendChild(e); return e; };
    const pre = '하나님이 세상'.split('').map(ch => mk(ch)), slot = mk('', { position: 'relative', width: (fs * .95) + 'px', height: (fs * 1.2) + 'px' }), post = ' 사랑하사'.split('').map(ch => mk(ch));
    const bad = el('span', '', { position: 'absolute', left: 0, top: 0, width: '100%', textAlign: 'center', color: '#ff3b3b', opacity: 0 }, '늘'), good = el('span', '', { position: 'absolute', left: 0, top: 0, width: '100%', textAlign: 'center', opacity: 0 }, '을'); slot.appendChild(bad); slot.appendChild(good);
    const cap = el('div', '', { position: 'absolute', left: (cx - 450) + 'px', width: '900px', top: (cy + phh / 2 + 36) + 'px', textAlign: 'center', font: '800 54px ' + F, color: '#fff', opacity: 0, zIndex: 30 }, '틀린 글자는 <span style="color:#ff3b3b">빨갛게</span> 알려 줘요'); cam.appendChild(cap);
    const tBad = tp + 1.8, tFix = tp + 3.6, typed = PV == '3';
    if (PV == '1') { tl.to(ph, { opacity: 0, scale: .9, duration: 1.0, ease: 'power2.in' }, tp + .2); tl.fromTo(panel, { opacity: 0, scale: .35, y: 75 }, { opacity: 1, scale: 1, y: 0, duration: 1.1, ease: 'power3.out', immediateRender: false }, tp + .3); sfx(tp + .3, 'whoosh', .6); }
    else { tl.to(ph, { x: PXL - PX, duration: 1.0, ease: 'power3.inOut' }, tp - .4); tl.fromTo(panel, { opacity: 0, scale: .85 }, { opacity: 1, scale: 1, duration: .7, ease: 'back.out(1.4)', immediateRender: false }, tp + .6); sfx(tp + .6, 'whoosh', .6);
      const NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg'); sv.setAttribute('width', 1920); sv.setAttribute('height', 1080); Object.assign(sv.style, { position: 'absolute', left: 0, top: 0, zIndex: 29, pointerEvents: 'none' }); cam.appendChild(sv);
      const lines = PV == '3' ? [[800, 561, 920, 330], [800, 668, 920, 750], [800, 615, 920, 540]] : PV == '2' ? [] : [[800, 615, 920, 540]];   // 필사 2안은 지시선 없음(사용자 12-08)
      lines.forEach(([x0, y0, x1, y1], k) => { const ln = document.createElementNS(NS, 'line'), len = Math.hypot(x1 - x0, y1 - y0); ln.setAttribute('x1', x0); ln.setAttribute('y1', y0); ln.setAttribute('x2', x1); ln.setAttribute('y2', y1); ln.setAttribute('stroke', '#6aa8ff'); ln.setAttribute('stroke-width', 4); ln.setAttribute('stroke-linecap', 'round'); ln.style.strokeDasharray = len; ln.style.strokeDashoffset = len; sv.appendChild(ln);
        tl.fromTo(ln, { strokeDashoffset: len }, { strokeDashoffset: 0, duration: .6, ease: 'power2.out', immediateRender: false }, tp + .5 + k * .12); tl.to(ln, { opacity: 0, duration: .5 }, tp + 4.5); }); }
    if (typed) { pre.forEach((e, k) => { gsap.set(e, { opacity: 0 }); tl.to(e, { opacity: 1, duration: .08 }, tp + 1.0 + k * .09); sfx(tp + 1.0 + k * .09, 'tick', 2.2); }); post.forEach((e, k) => { gsap.set(e, { opacity: 0 }); tl.to(e, { opacity: 1, duration: .08 }, tFix + .5 + k * .1); sfx(tFix + .5 + k * .1, 'tick', 2.2); }); }
    tl.fromTo(bad, { opacity: 0, scale: 1.4 }, { opacity: 1, scale: 1, duration: .3, ease: 'power3.out', immediateRender: false }, tBad); sfx(tBad + .1, 'stamp', .6); tl.to(bad, { x: 6, duration: .06, yoyo: true, repeat: 5 }, tBad + .3); tl.to(panel, { borderColor: '#ff3b3b', duration: .3 }, tBad);
    soft(tl, cap, tBad + .1, .6, 12);
    tl.to(bad, { opacity: 0, duration: .25 }, tFix); tl.fromTo(good, { opacity: 0, scale: 1.3 }, { opacity: 1, scale: 1, duration: .35, ease: 'back.out(2)', immediateRender: false }, tFix + .05); tl.to(panel, { borderColor: 'rgba(255,255,255,.2)', duration: .4 }, tFix); sfx(tFix + .1, 'ding', .8);
    if (new URLSearchParams(location.search).get('tx') == '0') tl.to([panel, cap], { opacity: 0, duration: .6 }, l6.s - .5); }   // 12-09: 접히는 가로선 이음이면 남겨 두었다가 그대로 접힘
  if (new URLSearchParams(location.search).get('tx') == '0') tl.to(ph, { opacity: 0, scale: .92, duration: .9, ease: 'power2.in' }, l6.s - .5);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.04, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};

// 2차 15번 365축복기도(2차 표준, 실제 365축복기도 화면)
BUILDERS.c15_prayer = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif';
  const l1 = L('w15_01'), l2 = L('w15_02'), l7 = L('w15_07');
  const blogo = brandTag(S, '성경말씀', 'L', 50); tl.to(blogo, { opacity: 1, duration: .8 }, l1.s - .2); const ct = churchTag(S); tl.to(ct, { opacity: 1, duration: .8 }, l1.s + .3);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.4, ease: 'sine.inOut' }, 0); sfx(0, 'swell');
  const t1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '360px', textAlign: 'center', font: '800 120px ' + F, color: '#fff', letterSpacing: '-2px', lineHeight: 1.25 }, '<div style="font:700 46px ' + F + ';color:' + CB.pk + ';letter-spacing:6px;margin-bottom:18px">네 번째 도전</div><div>365축복기도</div>'); cam.appendChild(t1);
  soft(tl, t1.children[0], l1.s - .1, 1.0); soft(tl, t1.children[1], l1.s + .7, 1.2);
  tl.to(t1, { opacity: 0, y: -30, duration: .8 }, l2.s - .3);
  const PX = 765, PY = 110, ph = el('div', '', { position: 'absolute', left: PX + 'px', top: PY + 'px', width: '390px', height: '845px', borderRadius: AN ? '30px' : '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)', opacity: 0 }); cam.appendChild(ph);
  const scr = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: AN ? '18px' : '44px', overflow: 'hidden', background: '#fff' }); ph.appendChild(scr);
  const SH = {}; ['app_p365_a', 'app_p365_b'].forEach((n, i) => { const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', opacity: i ? 0 : 1 }); im.src = 'stills/' + n + '.png'; scr.appendChild(im); SH[n] = im; });
  tl.fromTo(ph, { opacity: 0, y: 160 }, { opacity: 1, y: 0, duration: 1.8, ease: 'power3.out', immediateRender: false }, l2.s + .2); sfx(l2.s + .2, 'whoosh', .6);
  const a2 = el('div', '', { position: 'absolute', left: '1240px', top: '430px', font: '600 48px ' + F, color: CB.sub, lineHeight: 1.45 }, '자녀를 위한<br>' + pkT('하루 한 편의 축복 기도')); cam.appendChild(a2);
  soft(tl, a2, l2.s + .9, 1.0); tl.to(a2, { opacity: 0, duration: .5 }, l2.e + .2);
  const X = u => PX + 14 - 7.75 + u * .968, Y = v => PY + 14 + v * .968, BX = (u0, v0, u1, v1) => [X(u0) - 8, Y(v0) - 8, X(u1) + 8, Y(v1) + 8];
  const ST = [['w15_03', '01', '기도문', 'app_p365_a', [14, 300, 376, 566], '말씀과 기도문을<br>' + pkT('마음을 담아')],
    ['w15_04', '02', '오늘 기도', 'app_p365_a', [100, 604, 290, 662], '한 번 눌러<br>' + pkT('오늘 기도했어요')],
    ['w15_05', '03', '기록', 'app_p365_b', [10, 380, 380, 640], '기도한 날이<br>' + pkT('달력에 차곡차곡')],
    ['w15_06', '04', '함께', 'app_p365_b', [20, 85, 370, 158], '함께 기도한 사람에게<br>' + pkT('응원 한마디')]];
  let cur = 'app_p365_a';
  ST.forEach(([id, no, name, shot, box, txt, fo], i) => {
    const l = L(id), next = ST[i + 1], endT = next ? L(next[0]).s - .8 : l7.s - .5;
    { const it = indexTag(S, '365축복기도', no, name); tl.to(it, { opacity: 1, duration: .5 }, l.s - .3); tl.to(it, { opacity: 0, duration: .4 }, endT); }
    const ttl = el('div', '', { position: 'absolute', left: '60px', top: '380px', width: '620px', textAlign: 'right' }, '<div style="font:700 44px ' + F + ';color:' + CB.pk + ';letter-spacing:4px">' + no + '</div><div style="font:800 ' + (name.length > 3 ? 112 : 140) + 'px ' + F + ';color:#fff;white-space:nowrap">' + name + '</div>'); cam.appendChild(ttl);
    soft(tl, ttl, l.s - .3, .9); tl.to(ttl, { opacity: 0, y: -20, duration: .5 }, endT);
    if (shot !== cur) { swapShot(tl, SH[cur], SH[shot], l.s - .35); sfx(l.s - .35, 'page'); cur = shot; }
    const d = el('div', '', { position: 'absolute', left: '1240px', top: '430px', width: '620px', font: '600 50px ' + F, color: CB.sub, lineHeight: 1.45 }, txt); cam.appendChild(d);
    soft(tl, d, l.s + .1, .8, 16); tl.to(d, { opacity: 0, duration: .45 }, endT);
    focusA(tl, cam, Object.assign({ box: BX.apply(null, box), t: l.s + .1, tOut: l.e - .5, w: 8, L: 34, g: 60, fade: .6, cap: 'butt', hr: .5, ul: 4, ulw: 6 }, fo || {}));
  });
  sfx(L('w15_04').s + 1.0, 'ding', .7);
  tl.to(ph, { opacity: 0, scale: .92, duration: .9, ease: 'power2.in' }, l7.s - .5);
  const fin = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '400px', textAlign: 'center', font: '800 92px ' + F, color: '#fff', lineHeight: 1.3, letterSpacing: '-2px' }, '<div>부모의 기도가,</div><div>아이의 ' + pkT('길') + '이 됩니다.</div>'); cam.appendChild(fin);
  soft(tl, fin.children[0], l7.s - .1, 1.1); soft(tl, fin.children[1], l7.s + 1.1, 1.2); sfx(l7.s + 1.2, 'bell', .7);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.04, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};

// 3단계 15번 365축복기도(새 대사 A안: 기존 녹음 3줄)
BUILDERS.c15n = BUILDERS.c15n_mt = (tl, T) => {
  window.KWM = true;
  const PV = window.SCENE == 'c15n_mt' ? new URLSearchParams(location.search).get('pv') : null;
  const S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif';
  const l1 = L('w15_01'), l2 = L('w15_02'), l7 = { s: L('w15_03').e + .8 };
  const blogo = brandTag(S, '성경말씀', 'L', 50); tl.to(blogo, { opacity: 1, duration: .8 }, l1.s - .2); const ct = churchTag(S); tl.to(ct, { opacity: 1, duration: .8 }, l1.s + .3);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.4, ease: 'sine.inOut' }, 0); sfx(0, 'swell');
  const t1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '360px', textAlign: 'center', font: '800 120px ' + F, color: '#fff', letterSpacing: '-2px', lineHeight: 1.25 }, '<div style="font:700 46px ' + F + ';color:' + CB.pk + ';letter-spacing:6px;margin-bottom:18px">네 번째 도전</div><div>365축복기도</div>'); cam.appendChild(t1);
  soft(tl, t1.children[0], l1.s - .1, 1.0); soft(tl, t1.children[1], l1.s + .7, 1.2);
  tl.to(t1, { opacity: 0, y: -30, duration: .8 }, l2.s - .3);
  const PX = PV ? 945 : 765, PY = 110, ph = el('div', '', { position: 'absolute', left: PX + 'px', top: PY + 'px', width: '390px', height: '845px', borderRadius: AN ? '30px' : '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)', opacity: 0 }); cam.appendChild(ph);
  const scr = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: AN ? '18px' : '44px', overflow: 'hidden', background: '#fff' }); ph.appendChild(scr);
  const SH = {}; ['app_p365_a', 'app_p365_b'].forEach((n, i) => { const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', opacity: i ? 0 : 1 }); im.src = 'stills/' + n + (V11 && n == 'app_p365_a' ? '_ns' : '') + '.png'; scr.appendChild(im); SH[n] = im; });
  tl.fromTo(ph, { opacity: 0, y: 160 }, { opacity: 1, y: 0, duration: 1.8, ease: 'power3.out', immediateRender: false }, l2.s + .2); sfx(l2.s + .2, 'whoosh', .6);
  const a2 = el('div', '', { position: 'absolute', left: '1240px', top: '430px', font: '600 48px ' + F, color: CB.sub, lineHeight: 1.45 }, '자녀를 위한<br>' + pkT('하루 한 편의 축복 기도')); cam.appendChild(a2);
  soft(tl, a2, l2.s + .9, 1.0); tl.to(a2, { opacity: 0, duration: .5 }, l2.e + .2);
  const X = u => PX + 14 - 7.75 + u * .968, Y = v => PY + 14 + v * .968, BX = (u0, v0, u1, v1) => [X(u0) - 8, Y(v0) - 8, X(u1) + 8, Y(v1) + 8];
  const ST = [['w15_03', '01', '기도문', 'app_p365_a', [14, 300, 376, 566], '말씀과 기도문을<br>' + pkT('마음을 담아')]];
  let cur = 'app_p365_a';
  ST.forEach(([id, no, name, shot, box, txt, fo], i) => {
    const l = L(id), next = ST[i + 1], endT = next ? L(next[0]).s - .8 : l7.s - .5;
    { const it = indexTag(S, '365축복기도', no, name); tl.to(it, { opacity: 1, duration: .5 }, l.s - .3); tl.to(it, { opacity: 0, duration: .4 }, endT); }
    const ttl = el('div', '', { position: 'absolute', left: '60px', top: '380px', width: '620px', textAlign: 'right' }, '<div style="font:700 44px ' + F + ';color:' + CB.pk + ';letter-spacing:4px">' + no + '</div><div style="font:800 ' + (name.length > 3 ? 112 : 140) + 'px ' + F + ';color:#fff;white-space:nowrap">' + name + '</div>'); cam.appendChild(ttl);
    soft(tl, ttl, l.s - .3, .9); tl.to(ttl, { opacity: 0, y: -20, duration: .5 }, endT);
    if (shot !== cur) { swapShot(tl, SH[cur], SH[shot], l.s - .35); sfx(l.s - .35, 'page'); cur = shot; }
    const d = el('div', '', { position: 'absolute', left: '1240px', top: '430px', width: '620px', font: '600 50px ' + F, color: CB.sub, lineHeight: 1.45 }, txt); cam.appendChild(d);
    soft(tl, d, l.s + .1, .8, 16); tl.to(d, { opacity: 0, duration: .45 }, endT);
    focusA(tl, cam, Object.assign({ box: BX.apply(null, box).map((v, j) => (j % 2 == 0 && PV) ? v + (420 - PX) : v), t: l.s + .1, tOut: l.e - .5, w: 8, L: 34, g: 60, fade: .6, cap: 'butt', hr: .5, ul: 4, ulw: 6 }, fo || {}));
  });
  kwTrack(S, tl, '365축복기도', [[l2.s + .2, '축복 기도'], [L('w15_03').s - .3, '기도문']].concat(PV ? [[L('w15_03').s + .6, '하루 한 편']] : []), T.total);
  if (PV) {   // 365 개선: 폰이 왼쪽으로, 오른쪽에 예시 + 지시선. 1 기도문 카드 · 2 기도문 + 축복의 빛 · 3 365일 점이 켜짐
    const l3 = L('w15_03'), tp = l3.s, PXL = 420, cx = 1370, cy = 540, pw = 900, phh = 560, P3 = '#ff4fa3';
    const panel = el('div', '', { position: 'absolute', left: (cx - pw / 2) + 'px', top: (cy - phh / 2) + 'px', width: pw + 'px', height: phh + 'px', borderRadius: '36px', background: 'rgba(255,255,255,.07)', border: '4px solid rgba(255,79,163,.45)', boxSizing: 'border-box', padding: '40px 56px', opacity: 0, zIndex: 30, boxShadow: '0 0 60px rgba(255,79,163,.18)' }); cam.appendChild(panel);
    tl.to(ph, { x: PXL - PX, duration: 1.0, ease: 'power3.inOut' }, tp - .4); if (PV <= '3') { tl.fromTo(panel, { opacity: 0, scale: .85 }, { opacity: 1, scale: 1, duration: .7, ease: 'back.out(1.4)', immediateRender: false }, tp + .6); sfx(tp + .6, 'whoosh', .6); }
    if (PV <= '3') { const NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg'); sv.setAttribute('width', 1920); sv.setAttribute('height', 1080); Object.assign(sv.style, { position: 'absolute', left: 0, top: 0, zIndex: 29, pointerEvents: 'none' }); cam.appendChild(sv);
      const ln = document.createElementNS(NS, 'line'), len = 120; ln.setAttribute('x1', 800); ln.setAttribute('y1', 543); ln.setAttribute('x2', 920); ln.setAttribute('y2', 540); ln.setAttribute('stroke', '#6aa8ff'); ln.setAttribute('stroke-width', 4); ln.setAttribute('stroke-linecap', 'round'); ln.style.strokeDasharray = len; ln.style.strokeDashoffset = len; sv.appendChild(ln);
      tl.fromTo(ln, { strokeDashoffset: len }, { strokeDashoffset: 0, duration: .6, ease: 'power2.out', immediateRender: false }, tp + .5); tl.to(ln, { opacity: 0, duration: .5 }, tp + 4.0); }
    if (PV == '1' || PV == '2') { const bl = (t, st, tx) => { const e = el('div', '', Object.assign({ opacity: 0 }, st), tx); panel.appendChild(e); return e; };
      const b1 = bl(0, { font: '700 30px ' + F, color: P3, letterSpacing: '3px' }, '오늘의 말씀'), b2 = bl(0, { font: '800 56px ' + F, color: '#fff', marginTop: '14px', lineHeight: 1.3 }, '여호와는 너를<br>지키시는 이시라'), b3 = bl(0, { font: '600 28px ' + F, color: '#cfe3f5', marginTop: '8px' }, '시편 121:5'), b4 = bl(0, { font: '700 30px ' + F, color: P3, letterSpacing: '3px', marginTop: '34px' }, '기도문'), b5 = bl(0, { font: '700 44px ' + F, color: '#fff', marginTop: '10px', lineHeight: 1.35 }, '하나님, 오늘도 우리 아이와<br>함께해 주세요.');
      [b1, b2, b3, b4, b5].forEach((e, k) => { soft(tl, e, tp + 1.2 + k * .55, .6, 10); }); sfx(tp + 1.3, 'tick', 1.4); sfx(tp + 3.5, 'ding', .7); }
    if (PV == '2') for (let k = 0; k < 22; k++) { const hx = cx - 360 + (k * 163) % 720, h = el('div', '', { position: 'absolute', left: hx + 'px', top: (cy + 240) + 'px', font: '900 ' + (28 + (k % 4) * 8) + 'px ' + F, color: k % 3 ? '#ff7fb8' : '#ffd25a', textShadow: '0 0 14px currentColor', opacity: 0, zIndex: 31 }, k % 3 ? '♥' : '✦'); cam.appendChild(h); const t = tp + 2.6 + k * .18;
      tl.fromTo(h, { opacity: 0, y: 0 }, { opacity: 1, y: -120, duration: .6, ease: 'power1.out', immediateRender: false }, t); tl.to(h, { y: -420 - (k % 5) * 40, x: ((k % 7) - 3) * 22, opacity: 0, duration: 1.6, ease: 'power1.in' }, t + .6); }
    if (PV == '3') { const gw = 73, gh = 5, cw = 10, gap = 2.6, gx = (pw - 112 - gw * (cw + gap)) / 2; const grid = el('div', '', { position: 'relative', width: (gw * (cw + gap)) + 'px', height: (gh * (cw + gap)) + 'px', margin: '30px 0 0 ' + Math.max(0, gx) + 'px' }); panel.appendChild(grid);
      const lab = el('div', '', { font: '700 30px ' + F, color: P3, letterSpacing: '3px', opacity: 0 }, '365일 · 하루 한 편'); panel.insertBefore(lab, grid); soft(tl, lab, tp + 1.0, .6, 10);
      const dots = []; for (let k = 0; k < 365; k++) { const d = el('div', '', { position: 'absolute', left: ((k % gw) * (cw + gap)) + 'px', top: (Math.floor(k / gw) * (cw + gap)) + 'px', width: cw + 'px', height: cw + 'px', borderRadius: '50%', background: 'rgba(255,255,255,.16)' }); grid.appendChild(d); dots.push(d); }
      tl.to(dots, { backgroundColor: P3, duration: .12, stagger: { each: .0075 } }, tp + 1.6);
      const big = el('div', '', { position: 'absolute', left: ((gw - 1) * (cw + gap) / 2 - 20) + 'px', top: (-70) + 'px', width: '60px', height: '60px', borderRadius: '50%', border: '5px solid #ffd25a', boxShadow: '0 0 30px #ffd25a', opacity: 0 }); grid.appendChild(big); tl.fromTo(big, { opacity: 0, scale: 2.4 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(2)', immediateRender: false }, tp + 4.4); sfx(tp + 4.5, 'stamp', .6);
      const sub = el('div', '', { font: '800 52px ' + F, color: '#fff', marginTop: '46px', opacity: 0 }, '오늘 하루, <span style="color:' + P3 + '">한 편</span>의 기도'); panel.appendChild(sub); soft(tl, sub, tp + 4.0, .7, 12); sfx(tp + 1.6, 'swell', .4); }
    if (PV <= '3') tl.to(panel, { opacity: 0, duration: .6 }, l7.s - .5);
    if (PV >= '4') {   // 3안 강화: 폰 속 강조 칸에서 오른쪽 사각틀이 쭉 펼쳐지고, 365일 점이 안에서 켜짐. 4 물결 · 5 비처럼 떨어짐 · 6 열두 달
      Object.assign(panel.style, { left: '802px', top: '406px', width: '16px', height: '274px', borderRadius: '8px', overflow: 'hidden', padding: '40px 56px' });
      tl.fromTo(panel, { opacity: 0 }, { opacity: 1, duration: .25, immediateRender: false }, tp + .5);
      tl.to(panel, { left: cx - pw / 2, top: cy - phh / 2, width: pw, height: phh, borderRadius: 36, duration: 1.2, ease: 'power3.inOut' }, tp + .6); sfx(tp + .6, 'whoosh', .7);
      const lab = el('div', '', { font: '700 30px ' + F, color: P3, letterSpacing: '3px', opacity: 0, whiteSpace: 'nowrap' }, '365일 · 하루 한 편'); panel.appendChild(lab); soft(tl, lab, tp + 1.6, .6, 10);
      const GW = 788, grid = el('div', '', { position: 'relative', width: GW + 'px', height: (PV == '6' ? 120 : 64) + 'px', marginTop: '40px' }); panel.appendChild(grid);
      const RN = PV == '5' || PV == '7' || PV == '8', dots = [], pos = [], cw = 8, st = 10.6;
      if (PV == '6') { const md = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; md.forEach((n, m) => { for (let d = 0; d < n; d++) pos.push([m * 65 + (d % 5) * st, Math.floor(d / 5) * st, m]); }); }
      else for (let k = 0; k < 365; k++) pos.push([(k % 73) * st, Math.floor(k / 73) * st, 0]);
      pos.forEach(([x, y], k) => { const d = el('div', '', { position: 'absolute', left: x + 'px', top: y + 'px', width: cw + 'px', height: cw + 'px', borderRadius: '50%', background: RN ? P3 : 'rgba(255,255,255,.16)', opacity: RN ? 0 : 1 }); grid.appendChild(d); dots.push(d); });
      const [tx, ty] = pos[4], ring = el('div', '', { position: 'absolute', left: (tx + cw / 2 - 16) + 'px', top: (ty + cw / 2 - 16) + 'px', width: '32px', height: '32px', borderRadius: '50%', border: '4px solid #ffd25a', boxShadow: '0 0 24px #ffd25a', opacity: 0, zIndex: 3 }); grid.appendChild(ring);
      const t0 = tp + (HY ? 1.8 : 2.2), ST = (each, from) => ({ each, grid: [5, 73], from }); let endE = t0 + 4;
      if (PV == '4') { tl.fromTo(ring, { opacity: 0, scale: 2.6 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(2)', immediateRender: false }, t0 - .2); sfx(t0 - .1, 'stamp', .6); sfx(t0, 'swell', .5);
        tl.to(dots, { backgroundColor: '#fff', scale: 1.8, duration: .25, stagger: ST(.05, 4) }, t0); tl.to(dots, { backgroundColor: P3, scale: 1, duration: .5, stagger: ST(.05, 4) }, t0 + .25); endE = t0 + 4.3; }
      const DV = +(new URLSearchParams(location.search).get('dv') || 0);   // v8 시안: 점 하나가 기도문 한 편. 1 점이 펼쳐짐 · 2 기도문이 접혀 점 · 3 폰에서 날아와 점
      if (DV) {
        gsap.set(dots, { opacity: 0 }); if (DV == 1) gsap.set(dots, { backgroundColor: P3 }); else gsap.set(dots, { backgroundColor: P3 });
        const bar = w => '<div style="height:16px;width:' + w + '%;border-radius:8px;background:#d9cfc4;margin-top:20px"></div>';
        const full = d => '<div style="font:800 28px ' + F + ';color:' + P3 + ';letter-spacing:2px">' + d + ' 기도문</div><div style="font:800 42px ' + F + ';color:#1c2630;margin-top:10px">말씀을 사랑하게 하소서</div><div style="font:600 30px ' + F + ';color:#47525e;margin-top:14px;line-height:1.5">사랑의 하나님,<br>오늘도 우리 아이들을 지켜 주셔서 감사합니다.</div>';
        const blank = d => '<div style="font:800 28px ' + F + ';color:' + P3 + ';letter-spacing:2px">' + d + ' 기도문</div>' + bar(72) + bar(90) + bar(84) + bar(52);
        const card = (host, html) => { const c = el('div', '', { position: 'absolute', overflow: 'hidden', background: '#fffdf7', opacity: 0, zIndex: 40, boxShadow: '0 20px 50px rgba(0,0,0,.45)' }); const in_ = el('div', '', { position: 'absolute', left: '40px', top: '30px', width: '620px' }, html); c.appendChild(in_); host.appendChild(c); c._in = in_; return c; };
        const dotBox = (x, y) => ({ left: x, top: y, width: cw, height: cw, borderRadius: 4 }), big = (x, y) => ({ left: x, top: y, width: 700, height: 250, borderRadius: 28 });
        const lit = (i, t) => tl.fromTo(dots[i], { opacity: 0, scale: 3.2 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(2)', immediateRender: false }, t);
        const rain = (list, t, sp) => tl.fromTo(list, { y: -170, opacity: 0 }, { y: 0, opacity: 1, duration: .7, ease: 'bounce.out', stagger: { each: sp, from: 'random' }, immediateRender: false }, t);
        const open = (c, from, to, t, d) => { tl.fromTo(c, Object.assign({ opacity: 1 }, from), Object.assign({ opacity: 1, duration: d, ease: 'power3.inOut', immediateRender: false }, to), t); tl.fromTo(c._in, { opacity: 0 }, { opacity: 1, duration: d * .4, immediateRender: false }, t + d * .65); };
        const close = (c, from, to, t, d) => { tl.to(c._in, { opacity: 0, duration: d * .3 }, t); tl.fromTo(c, from, Object.assign({ duration: d, ease: 'power3.inOut', immediateRender: false }, to), t); tl.set(c, { opacity: 0 }, t + d); };
        const ringAt = (t) => tl.fromTo(ring, { opacity: 0, scale: 2.6 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(2)', immediateRender: false }, t);
        if (DV == 1) { rain(dots, 11.2, .002); ringAt(13.0); const c = card(grid, full('1월 5일')), at = dotBox(tx, ty), to = big(44, 96);
          tl.to(dots.filter((_, i) => i != 4), { opacity: .3, duration: .5 }, 13.3); open(c, at, to, 13.4, .9); close(c, to, at, 16.0, .7); tl.to(dots, { opacity: 1, duration: .5 }, 16.4); }
        if (DV == 2) { [0, 1, 2, 3].forEach(i => lit(i, 11.3)); const seq = [[4, 11.3, .5, 1.3], [5, 13.6, .35, .35], [6, 14.45, .25, .12], [7, 14.95, .2, .05], [8, 15.3, .18, .03]];
          seq.forEach(([k, t, d, hold], n) => { const c = card(grid, n ? blank('1월 ' + (k + 1) + '일') : full('1월 5일')), [x, y] = pos[k], at = dotBox(x, y), to = big(44, 96);
            open(c, dotBox(372, 210), to, t, d); close(c, to, at, t + d + hold, d + .15); lit(k, t + d + hold + d + .1); });
          ringAt(13.45); tl.to(ring, { opacity: 0, duration: .3 }, 14.2); rain(dots.slice(9), 15.8, .0012); }
        if (DV == 3) { const gx = cx - pw / 2 + 4 + grid.offsetLeft, gy = cy - phh / 2 + 4 + grid.offsetTop, from = { left: 440, top: 340, width: 350, height: 230, borderRadius: 16 };
          const hl = el('div', '', { position: 'absolute', left: '436px', top: '336px', width: '358px', height: '238px', border: '6px solid ' + P3, borderRadius: '18px', opacity: 0, zIndex: 39 }); cam.appendChild(hl);
          tl.fromTo(hl, { opacity: 0, scale: 1.15 }, { opacity: 1, scale: 1, duration: .4, immediateRender: false }, 11.0); tl.to(hl, { opacity: 0, duration: .3 }, 15.0);
          [0, 1, 2, 3].forEach(i => lit(i, 11.2));
          [[4, 11.4, .8, 1.2], [5, 14.0, .4, .15], [6, 14.7, .3, .1]].forEach(([k, t, d, hold], n) => { const c = card(cam, n ? blank('1월 ' + (k + 1) + '일') : full('1월 5일')), [x, y] = pos[k], mid = { left: 640, top: 395, width: 700, height: 250, borderRadius: 28 };
            open(c, from, mid, t, d); close(c, mid, dotBox(gx + x, gy + y), t + d + hold, d + .1); lit(k, t + d + hold + d + .08); });
          ringAt(13.45); tl.to(ring, { opacity: 0, duration: .3 }, 14.2); rain(dots.slice(7), 15.4, .0014); }
        endE = T.total - 3.8;
      }
      if (RN && !DV) { tl.fromTo(dots, { y: -170, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: 'bounce.out', stagger: { each: .008, from: 'random' }, immediateRender: false }, t0); for (let k = 0; k < 18; k++) sfx(t0 + .4 + k * .17, 'tick', 1.2 + (k % 3) * .3); endE = t0 + (HY ? 4.2 : 4.7);
        tl.fromTo(ring, { opacity: 0, scale: 2.6 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(2)', immediateRender: false }, t0 + (HY ? 3.8 : 4.0)); sfx(t0 + (HY ? 3.9 : 4.1), 'stamp', .6); }
      if (PV == '6') { const mn = el('div', '', { position: 'absolute', left: 0, top: '84px', width: GW + 'px', height: '30px' }); grid.appendChild(mn); for (let m = 0; m < 12; m++) { const l2 = el('div', '', { position: 'absolute', left: (m * 65) + 'px', width: '53px', textAlign: 'center', font: '700 20px ' + F, color: '#cfe3f5', opacity: 0 }, (m + 1) + '월'); mn.appendChild(l2); soft(tl, l2, t0 + m * .55, .4, 6); }
        tl.fromTo(ring, { opacity: 0, scale: 2.6 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(2)', immediateRender: false }, t0 - .2); sfx(t0 - .1, 'stamp', .6);
        for (let m = 0; m < 12; m++) { const md2 = dots.filter((_, k) => pos[k][2] == m), t = t0 + m * .55; tl.to(md2, { backgroundColor: '#fff', scale: 1.7, duration: .18, stagger: .016 }, t); tl.to(md2, { backgroundColor: P3, scale: 1, duration: .4, stagger: .016 }, t + .18); sfx(t, 'tick', 1.1 + m * .06); } endE = t0 + 7.2; }
      if (PV == '7' || PV == '8') {   // 12-10 365 상자 시안: 7 점 사이로 실제 기도문이 한 글자씩 써짐 · 8 흩어진 점이 모여 기도문 글자가 됨 (앱 화면의 실제 기도문)
        const PL1 = '사랑의 하나님,', PL2 = '오늘도 우리 아이들을 지켜 주셔서 감사합니다.', tt = t0 + 4.9;
        const pr = el('div', '', { position: 'absolute', left: '56px', top: '236px', width: '788px', height: '130px', zIndex: 5 }); panel.appendChild(pr);
        tl.to(dots, { opacity: .22, duration: .7 }, tt - .2);
        if (PV == '7') { const ch = (t, st) => '<div style="' + st + '">' + [...t].map(c => '<span style="opacity:0">' + (c == ' ' ? '&nbsp;' : c) + '</span>').join('') + '</div>';
          pr.innerHTML = ch(PL1, 'font:800 40px ' + F + ';color:' + P3) + ch(PL2, 'font:700 34px ' + F + ';color:#fff;margin-top:10px;white-space:nowrap');
          const sp = pr.querySelectorAll('span'); tl.to(sp, { opacity: 1, duration: .05, stagger: .07 }, tt); for (let k = 0; k < sp.length; k += 3) sfx(tt + k * .07, 'tick', 1.2); endE += 3.2; }
        if (PV == '8') { const cv = document.createElement('canvas'); cv.width = 788; cv.height = 130; const c2 = cv.getContext('2d'); c2.textBaseline = 'middle'; c2.fillStyle = '#fff'; c2.font = '800 40px Pretendard, sans-serif'; c2.fillText(PL1, 0, 30); c2.font = '700 34px Pretendard, sans-serif'; c2.fillText(PL2, 0, 92);
          const im = c2.getImageData(0, 0, 788, 130).data, pts = []; for (let y = 0; y < 130; y += 3) for (let x = 0; x < 788; x += 3) if (im[(y * 788 + x) * 4 + 3] > 140) pts.push([x, y]);
          let z = 5; const rr = () => (z = (z * 16807) % 2147483647) / 2147483647, pick = pts.length > 1100 ? pts.filter(() => rr() < 1100 / pts.length) : pts, mine = [];
          pick.forEach(([x, y]) => { const d = el('div', '', { position: 'absolute', left: (x - 2) + 'px', top: (y - 2) + 'px', width: '5px', height: '5px', borderRadius: '50%', background: y < 60 ? P3 : '#fff', opacity: 0 }); pr.appendChild(d); mine.push(d); const st = tt + (x / 788) * .9 + rr() * .25;
            tl.set(d, { opacity: 1, x: (rr() - .5) * 700 - x + 394, y: -110 - rr() * 60 - y }, st); tl.to(d, { x: 0, y: 0, duration: .9, ease: 'power3.out' }, st); });
          sfx(tt, 'whoosh', .6); sfx(tt + 1.4, 'ding', .6);
          const real = el('div', '', { position: 'absolute', left: 0, top: 0, opacity: 0 }, '<div style="font:800 40px ' + F + ';color:' + P3 + ';line-height:60px">' + PL1 + '</div><div style="font:700 34px ' + F + ';color:#fff;line-height:62px;white-space:nowrap">' + PL2 + '</div>'); pr.appendChild(real);
          tl.to(real, { opacity: 1, duration: .5 }, tt + 1.7); tl.to(mine, { opacity: 0, duration: .5 }, tt + 2.0); endE += 3.2; } }
      const sub = el('div', '', { font: '800 52px ' + F, color: '#fff', marginTop: PV == '6' ? '26px' : (PV == '7' || PV == '8') ? '170px' : '60px', opacity: 0, whiteSpace: 'nowrap' }, (DV ? '점 하나가, <span style="color:' + P3 + '">하루의 기도문</span> 한 편' : '오늘 하루, <span style="color:' + P3 + '">한 편</span>의 기도')); if (DV) Object.assign(sub.style, { position: 'absolute', left: 0, width: '100%', top: '244px', marginTop: 0, textAlign: 'center', fontSize: '56px' }); panel.appendChild(sub);
      soft(tl, sub, endE + .3, .7, 12); sfx(endE + .4, 'ding', .8);
      const _eq = Math.min(endE + 2.6, T.total - (HY ? .9 : 1.2)); tl.to(panel, { opacity: 0, duration: .6 }, _eq); tl.to(ph, { opacity: 0, scale: .92, duration: .9, ease: 'power2.in' }, _eq); window.__tSweep = Math.min(endE + 2.2, T.total - 2.3); }   // 10단계(소진 음성): 장면이 짧아져도 마무리가 끝 안에 들어오게 상한   // 12-10: 불 켜짐을 앞당겨 마무리로 바로 이어짐(빈 구간 줄임)
  }
  sfx(L('w15_03').s + .2, 'ding', .7);
  if (!(PV >= '4')) tl.to(ph, { opacity: 0, scale: .92, duration: .9, ease: 'power2.in' }, l7.s - .5);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.04, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 2차 덩어리 표지(12번 제목 화면 모양): 작은 분홍 윗글 + 큰 흰 제목, 빛이 밝아지며 떠오름. 왼쪽 로고 · 교회 이름만
const ACTS = { c_act1s: null, c_act3s: null, c_act4s: null, c_act1: ['act_1', '이야기를 시작하며', '왜, 함께 읽을까요?'], c_act2: ['act_2', '도전!!! 성경말씀', '4가지 도전'], c_act3: ['act_3', '끝까지 가는 힘', '함께 걷는 길'], c_act4: ['act_4', '지금 시작해요', '오늘부터, 여기서'] };
Object.keys(ACTS).forEach(k => { BUILDERS[k] = (tl, T) => {
  const [id, up, big] = ACTS[k.replace(/s$/, '')], S = $('#stage'), cam = cineBase(S), l = LN(id), F = 'Pretendard, sans-serif';
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 520, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0, ease: 'sine.inOut' }, 0); sfx(0, 'swell');
  const t = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '400px', textAlign: 'center' }, '<div style="font:700 46px ' + F + ';color:' + CB.pk + ';letter-spacing:6px;margin-bottom:18px">' + up + '</div><div style="font:800 120px ' + F + ';color:#fff;letter-spacing:-2px">' + big + '</div>'); cam.appendChild(t);
  soft(tl, t.children[0], l.s - .3, 1.0); soft(tl, t.children[1], l.s + .2, 1.2); sfx(l.s + .3, 'bell', .5);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.035, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: .7 }, T.total - .7);
}; });


// 2차 16번 혼자 → 함께(A안): 「나」 혼자 짧은 길 → 가족 · 친구가 긴 민트 길에 → 「나」가 그 빈자리로 걸어가 함께 선다
BUILDERS.c16_together = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), a = LN('w16_01'), b = LN('w16_02'), c = LN('w16_03'), F = 'Pretendard, sans-serif';
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 1400, 640, 520); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0 }, b.s); sfx(0, 'swell', .7);
  const svg = el('div', '', { position: 'absolute', inset: 0 }, '<svg width="1920" height="1080" style="position:absolute;left:0;top:0"><path id="p1" d="M300 760 H700" stroke="rgba(255,255,255,.35)" stroke-width="6" stroke-dasharray="2 18" stroke-linecap="round" fill="none"/><path id="p2" d="M1060 760 H1700" stroke="#34d399" stroke-width="6" stroke-dasharray="2 18" stroke-linecap="round" fill="none"/></svg>'); cam.appendChild(svg);
  const p1 = svg.querySelector("#p1"), p2 = svg.querySelector("#p2"); gsap.set([p1, p2], { opacity: 0 });
  const AV = (n, x, y, r) => { const d = el('div', '', { position: 'absolute', left: (x - r) + 'px', top: (y - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: '5px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 20px 40px rgba(0,0,0,.4)', opacity: 0 }, '<img src="assets/' + n + '.png" style="width:100%;height:100%">'); cam.appendChild(d); return d; };
  const lab = (t, x, w, col) => { const d = el('div', '', { position: 'absolute', left: x + 'px', top: '800px', width: w + 'px', textAlign: 'center', font: '600 30px ' + F, color: col, opacity: 0 }, t); cam.appendChild(d); return d; };
  const txt = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '250px', textAlign: 'center', font: '800 76px ' + F, lineHeight: 1.35, letterSpacing: '-1px', color: '#fff' }, '<div>시작은 혼자서도 할 수 있어요.</div><div><span style="color:' + CB.pk + '">끝까지는, 함께</span>여야 해요.</div>'); cam.appendChild(txt);
  // w16_01: 「나」 혼자, 짧은 회색 길
  const me = AV('나', 300, 700, 80), l1 = lab('시작', 220, 160, 'rgba(255,255,255,.7)');
  soft(tl, txt.children[0], a.s - .1, 1.0);
  tl.fromTo(me, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .7, ease: 'back.out(1.8)', immediateRender: false }, a.s + .3); sfx(a.s + .4, 'tick', 2);
  tl.fromTo(p1, { opacity: 0, clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, clipPath: 'inset(0 0% 0 0)', duration: 1.2, immediateRender: false }, a.s + .7); soft(tl, l1, a.s + .8, .6, 10);
  // w16_02: 오른쪽에 가족 · 친구, 긴 민트 길(가운데 빈자리 하나)
  soft(tl, txt.children[1], b.s - .1, 1.1);
  const G = [['엄마', 1150], ['친구', 1470], ['할머니', 1630]].map(([n, x]) => AV(n, x, 700, 74));
  const slot = el('div', '', { position: 'absolute', left: (1310 - 74) + 'px', top: (700 - 74) + 'px', width: '148px', height: '148px', borderRadius: '50%', border: '5px dashed rgba(52,211,153,.7)', boxSizing: 'border-box', opacity: 0 }); cam.appendChild(slot);
  tl.fromTo(p2, { opacity: 0, clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, clipPath: 'inset(0 0% 0 0)', duration: 1.2, immediateRender: false }, b.s + .2);
  G.forEach((g, i) => { tl.fromTo(g, { opacity: 0, scale: .7, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, b.s + .5 + i * .3); sfx(b.s + .6 + i * .3, 'tick', 2); });
  tl.fromTo(slot, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, b.s + 1.4);
  const l2 = lab('끝까지', 1060, 640, '#34d399'); soft(tl, l2, b.s + 1.3, .6, 10);
  // w16_03: 「나」가 빈자리로 걸어가 함께 선다
  tl.to([l1, p1], { opacity: 0, duration: .5 }, c.s);
  tl.to(me, { x: 1010, scale: 148 / 160, duration: 1.8, ease: 'power2.inOut' }, c.s + .1); sfx(c.s + .1, 'whoosh', .6);
  tl.to(slot, { opacity: 0, duration: .3 }, c.s + 1.8); sfx(c.s + 1.9, 'ding', .7);
  tl.to(lp, { scale: 1.15, duration: 1.5 }, c.s + 1.6);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.035, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: .8 }, T.total - .8);
};

BUILDERS.c16_g = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), a = LN('w16_01'), b = LN('w16_02'), c = LN('w16_03'), F = 'Pretendard, sans-serif';
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 700, 560); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0 }, b.s); sfx(0, 'swell', .7);
  const p1 = el('div'), p2 = el('div');
  const AV = (n, x, y, r) => { const d = el('div', '', { position: 'absolute', left: (x - r) + 'px', top: (y - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: '5px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 20px 40px rgba(0,0,0,.4)', opacity: 0 }, '<img src="assets/' + n + '.png" style="width:100%;height:100%">'); cam.appendChild(d); return d; };
  const lab = (t, x, w, col) => { const d = el('div', '', { position: 'absolute', left: x + 'px', top: '800px', width: w + 'px', textAlign: 'center', font: '600 30px ' + F, color: col, opacity: 0 }, t); cam.appendChild(d); return d; };
  const txt = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '250px', textAlign: 'center', font: '800 76px ' + F, lineHeight: 1.35, letterSpacing: '-1px', color: '#fff' }, '<div>시작은 혼자서도 할 수 있어요.</div><div><span style="color:' + CB.pk + '">끝까지는, 함께</span>여야 해요.</div>'); cam.appendChild(txt);
  // w16_01: 「나」 혼자, 짧은 회색 길
  const me = AV('나', 420, 760, 80), l1 = el('div');
  soft(tl, txt.children[0], a.s - .1, 1.0);
  tl.fromTo(me, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .7, ease: 'back.out(1.8)', immediateRender: false }, a.s + .3); sfx(a.s + .4, 'tick', 2);
  // w16_02: 오른쪽에 가족 · 친구, 긴 민트 길(가운데 빈자리 하나)
  soft(tl, txt.children[1], b.s - .1, 1.1);
  const G = [['엄마', 660], ['친구', 1060], ['할머니', 1260]].map(([n, x]) => AV(n, x, 760, 74));
  const slot = el('div', '', { position: 'absolute', left: (860 - 74) + 'px', top: (760 - 74) + 'px', width: '148px', height: '148px', borderRadius: '50%', border: '5px dashed rgba(52,211,153,.7)', boxSizing: 'border-box', opacity: 0 }); cam.appendChild(slot);
  G.forEach((g, i) => { tl.fromTo(g, { opacity: 0, scale: .7, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, b.s + .5 + i * .3); sfx(b.s + .6 + i * .3, 'tick', 2); });
  tl.fromTo(slot, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, b.s + 1.4);
  // w16_03: 「나」가 빈자리로 걸어가 함께 선다
    tl.to(me, { x: 440, scale: 148 / 160, duration: 1.8, ease: 'power2.inOut' }, c.s + .1); sfx(c.s + .1, 'whoosh', .6);
  tl.to(slot, { opacity: 0, duration: .3 }, c.s + 1.8); sfx(c.s + 1.9, 'ding', .7);
  tl.to(lp, { scale: 1.15, duration: 1.5 }, c.s + 1.6);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.035, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: .8 }, T.total - .8);
};


// 3막 16번 개선 시안(2026-12-08): ③ 대사를 빼고 「나」가 빈자리로 걸어가는 동작을 ② 말할 때로 당김
const BG_ACT3 = 'radial-gradient(ellipse at 50% 38%, #12284d 0%, #071226 60%, #030812 100%)';   // 3막 배경(남색, 옛 3막 영상과 같음 · 2026-12-08 사용자)
function c16core(tl, T, S) {
  const b = LN('w16_02'); b.s -= .5; TI.lines.push({ id: 'w16_03', text: '', s: b.s + .9, e: b.s + .9 });   // 말 쉼 동안 화면이 멈추지 않게 그림을 .5초 먼저
  BUILDERS.c16_together(tl, T);
  S.querySelectorAll('div').forEach(d => { if (d.style.font && d.style.font.indexOf('76px') >= 0) { const k = d.children; if (k.length > 2) k[2].style.display = 'none'; } });
}
// 가: 표지는 따로(컷), 16번만 고침
BUILDERS.c16v_a = (tl, T) => { c16core(tl, T, $('#stage')); };
// 나: 표지 글귀 「함께 걷는 길」이 위로 올라가 16번의 제목 줄로 이어짐
BUILDERS.c16v_b = (tl, T) => {
  const S = $('#stage'), F = 'Pretendard, sans-serif', c = LN('act_3'), a = LN('w16_01');
  const big = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '400px', textAlign: 'center', zIndex: 60, opacity: 0 }, '<div style="font:700 46px ' + F + ';color:' + CB.pk + ';letter-spacing:6px;margin-bottom:18px">끝까지 가는 힘</div><div style="font:800 120px ' + F + ';color:#fff;letter-spacing:-2px">함께 걷는 길</div>'); S.appendChild(big);
  tl.fromTo(big, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1.0, immediateRender: false }, c.s - .2); sfx(c.s + .2, 'bell', .5);
  tl.to(big.children[0], { opacity: 0, duration: .5 }, a.s - 1.0);
  tl.to(big, { y: -330, scale: .34, duration: 1.0, ease: 'power2.inOut', transformOrigin: '50% 50%' }, a.s - .9);
  c16core(tl, T, S);
};
// 다: 표지 없이 시작 — 2막 끝의 네 칸 표시(미션 · 통독 · 필사 · 365)가 모여 「나」 한 사람이 되며 16번 시작
BUILDERS.c16v_c = (tl, T) => {
  const S = $('#stage'), F = 'Pretendard, sans-serif', c = LN('act_3'), a = LN('w16_01'), col = ['#ffd25a', '#6fe0b8', '#6aa8ff', '#ff4fa3'], nm = ['미션', '통독', '필사', '365'];
  const hd = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '110px', textAlign: 'center', zIndex: 60, opacity: 0, font: '700 44px ' + F, color: CB.pk, letterSpacing: '4px' }, '끝까지 가는 힘 · <span style="color:#fff">함께 걷는 길</span>'); S.appendChild(hd);
  tl.fromTo(hd, { opacity: 0 }, { opacity: 1, duration: .9, immediateRender: false }, c.s); sfx(c.s + .2, 'bell', .5);
  const ds = col.map((cc, i) => { const d = el('div', '', { position: 'absolute', left: '40px', top: (300 + i * 80) + 'px', zIndex: 60, opacity: 0, font: '800 34px ' + F, color: cc, whiteSpace: 'nowrap' }, '● ' + nm[i]); S.appendChild(d); return d; });
  ds.forEach((d, i) => { tl.fromTo(d, { opacity: 0 }, { opacity: 1, duration: .4, immediateRender: false }, .1 + i * .1);
    tl.to(d, { left: 300, top: 690, scale: .5, duration: 1.4, ease: 'power2.inOut' }, c.s + .6 + i * .12); tl.to(d, { opacity: 0, duration: .3 }, c.s + 1.9 + i * .12); });
  c16core(tl, T, S);
};


// 16번 변신 시안 3종(2026-12-08)
const c16av = cam => [...cam.querySelectorAll('div')].filter(d => d.querySelector('img') && /^(160|148)px$/.test(d.style.width) && d.style.borderRadius == '50%');
// 1: 표지 글귀 → 알약 → 「나」 아바타로 변신
BUILDERS.c16t_1 = (tl, T) => {
  const S = $('#stage'), F = 'Pretendard, sans-serif', c = LN('act_3'), a = LN('w16_01');
  const big = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '400px', textAlign: 'center', zIndex: 60, opacity: 0 }, '<div style="font:700 46px ' + F + ';color:' + CB.pk + ';letter-spacing:6px;margin-bottom:18px">끝까지 가는 힘</div><div style="font:800 120px ' + F + ';color:#fff;letter-spacing:-2px">함께 걷는 길</div>'); S.appendChild(big);
  tl.fromTo(big, { opacity: 0, y: 20 }, { opacity: 1, duration: 1.0, immediateRender: false }, c.s - .2); sfx(c.s + .2, 'bell', .5);
  c16core(tl, T, S);
  const t0 = a.s - 1.0, pill = el('div', '', { position: 'absolute', left: '700px', top: '470px', width: '520px', height: '120px', borderRadius: '60px', border: '4px solid ' + CB.pk, background: 'rgba(255,79,163,.18)', zIndex: 61, opacity: 0, boxSizing: 'border-box', color: '#fff', font: '800 56px ' + F, textAlign: 'center', lineHeight: '112px', boxShadow: '0 0 40px rgba(255,79,163,.5)' }, '함께 걷는 길'); S.appendChild(pill);
  tl.to(big, { opacity: 0, duration: .4 }, t0); tl.fromTo(pill, { opacity: 0 }, { opacity: 1, duration: .4, immediateRender: false }, t0); sfx(t0, 'whoosh', .6);
  tl.to(pill, { left: 220, top: 620, width: 160, height: 160, borderRadius: 80, fontSize: 0, duration: 1.0, ease: 'power2.inOut' }, t0 + .45);
  tl.to(pill, { opacity: 0, duration: .35 }, a.s + .45); sfx(a.s + .35, 'ding', .6);
};
// 2: 가족 · 친구가 빛 알갱이로 모여 사람으로 변신
BUILDERS.c16t_2 = (tl, T) => {
  const S = $('#stage'); c16core(tl, T, S); const cam = S.firstElementChild, b = LN('w16_02'), av = c16av(cam), G = av.filter(d => d.style.width == '148px');
  G.forEach((g, i) => { const cx = parseFloat(g.style.left) + 74, cy = parseFloat(g.style.top) + 74, t1 = b.s + .5 + i * .3;
    for (let k = 0; k < 9; k++) { const an = k / 9 * 6.283 + i, d = el('div', '', { position: 'absolute', left: (cx - 7) + 'px', top: (cy - 7) + 'px', width: '14px', height: '14px', borderRadius: '50%', background: k % 2 ? '#34d399' : '#fff', boxShadow: '0 0 16px #34d399', opacity: 0, zIndex: 40 }); cam.appendChild(d);
      tl.fromTo(d, { x: Math.cos(an) * 190, y: Math.sin(an) * 190, opacity: 0, scale: .6 }, { x: 0, y: 0, opacity: 1, scale: 1, duration: .55, ease: 'power2.in', immediateRender: false }, t1 - .55); tl.to(d, { opacity: 0, duration: .2 }, t1); }
    const ring = el('div', '', { position: 'absolute', left: (cx - 74) + 'px', top: (cy - 74) + 'px', width: '148px', height: '148px', borderRadius: '50%', border: '4px solid #34d399', opacity: 0, zIndex: 40 }); cam.appendChild(ring);
    tl.fromTo(ring, { opacity: .9, scale: .8 }, { opacity: 0, scale: 1.8, duration: .6, immediateRender: false }, t1); });
};
// 3: 「나」가 한 팀이 된 뒤 네 사람이 빛으로 모여 「함께」 글자로 변신
BUILDERS.c16t_3 = (tl, T) => {
  const S = $('#stage'), F = 'Pretendard, sans-serif'; c16core(tl, T, S); const cam = S.firstElementChild, b = LN('w16_02'), av = c16av(cam), te = b.s + .9 + 2.1;
  [...cam.children].forEach(d => { if (!av.includes(d)) tl.to(d, { opacity: 0, duration: .5 }, te); });
  av.forEach(d => { const cx = parseFloat(d.style.left) + parseFloat(d.style.width) / 2, cy = parseFloat(d.style.top) + parseFloat(d.style.width) / 2, isMe = d.style.width == '160px';
    tl.to(d, { x: (isMe ? 1010 : 0) + 960 - cx, y: 700 - cy, scale: .25, opacity: 0, duration: .8, ease: 'power2.in' }, te + .1); });
  const glow = el('div', '', { position: 'absolute', left: '810px', top: '550px', width: '300px', height: '300px', borderRadius: '50%', background: 'radial-gradient(circle,rgba(255,255,255,.9),rgba(52,211,153,.5) 40%,transparent 70%)', opacity: 0, zIndex: 40 }); cam.appendChild(glow);
  const w = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '610px', textAlign: 'center', font: '800 150px ' + F, color: '#fff', letterSpacing: '-2px', opacity: 0, zIndex: 41 }, '<span style="color:' + CB.pk + '">함께</span>'); cam.appendChild(w);
  tl.fromTo(glow, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1.4, duration: .6, ease: 'power2.out', immediateRender: false }, te + .6); tl.to(glow, { opacity: 0, duration: .6 }, te + 1.3);
  tl.fromTo(w, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(2)', immediateRender: false }, te + .9); sfx(te + .9, 'ding', .8);
};


// 16번 합본 시안(2026-12-08): 표지 글자(「함께」 분홍)가 그대로 내려와 알약 → 원 → 「나」, 끝은 네 사람이 모여 「함께」 글자(3가지 끝맺음)
function c16m(tl, T, kind) {
  const S = $('#stage'), F = 'Pretendard, sans-serif', c = LN('act_3'), a = LN('w16_01');
  c16core(tl, T, S); const cam = S.firstElementChild, b = LN('w16_02'), av = c16av(cam);
  const tg = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '440px', textAlign: 'center', font: '800 120px ' + F, letterSpacing: '-2px', color: '#fff', zIndex: 60, opacity: 0, transformOrigin: '50% 50%' }, '<span style="color:' + CB.pk + '">함께</span> 걷는 길'); S.appendChild(tg);
  tl.fromTo(tg, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1.0, immediateRender: false }, c.s - .2); sfx(c.s + .2, 'bell', .5);
  const t0 = a.s - 1.5;   // 가운데에서 충분히 보여 준 뒤, 같은 글자가 그대로 내려감
  // 모래알: 가운데 글자가 그 모양 그대로 알갱이로 흩어져 아래(「나」 자리)로 흘러내려 원을 그리고, 원 안에 「나」가 나타남
  const probe = el('span', '', { display: 'inline-block', width: '0', height: '0' }); tg.appendChild(probe);
  const base = probe.getBoundingClientRect().top, rg = document.createRange(); rg.selectNodeContents(tg); const tr = rg.getBoundingClientRect();
  const r1 = document.createRange(); r1.selectNodeContents(tg.firstChild); const pinkW = r1.getBoundingClientRect().width;
  const cv = document.createElement('canvas'); cv.width = 1000; cv.height = 260; const cx2 = cv.getContext('2d'); cx2.font = '800 120px Pretendard, sans-serif'; if ('letterSpacing' in cx2) cx2.letterSpacing = '-2px'; cx2.fillStyle = '#fff'; cx2.textBaseline = 'alphabetic'; cx2.fillText('함께 걷는 길', 20, 190);
  const px = cx2.getImageData(0, 0, 1000, 260).data, grains = [], rnd = (() => { let z = 7; return () => (z = (z * 16807) % 2147483647) / 2147483647; })();
  for (let y = 0; y < 260; y += 5) for (let x = 0; x < 1000; x += 5) if (px[(y * 1000 + x) * 4 + 3] > 128) grains.push([x - 20, y - 190]);
  const gl = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', zIndex: 59, opacity: 0 }); S.appendChild(gl);
  const n = grains.length, ringR = 80, ringC = [300, 700];
  const gs = grains.map((g, k) => { const pink = g[0] < pinkW, d = el('div', '', { position: 'absolute', left: (tr.left + g[0] - 3) + 'px', top: (base + g[1] - 3) + 'px', width: '7px', height: '7px', borderRadius: '50%', background: pink ? CB.pk : '#fff', boxShadow: pink ? '0 0 8px ' + CB.pk : 'none' }); gl.appendChild(d); return [d, g]; });
  tl.set(gl, { opacity: 1 }, t0); tl.to(tg, { opacity: 0, duration: .15 }, t0); sfx(t0, 'whoosh', .6);
  gs.forEach(([d, g], k) => { const an = (k / n) * 6.2832 * 3.0 % 6.2832, tx = ringC[0] + Math.cos(an) * ringR - (tr.left + g[0] - 3 + 3), ty = ringC[1] + Math.sin(an) * ringR - (base + g[1] - 3 + 3), dl = rnd() * .55 + (g[0] / 1000) * .25;
    tl.to(d, { x: tx + (rnd() - .5) * 8, y: ty + (rnd() - .5) * 8, duration: .85 + rnd() * .35, delay: 0, ease: 'power2.in' }, t0 + .1 + dl); });
  const ring = el('div', '', { position: 'absolute', left: '220px', top: '620px', width: '160px', height: '160px', borderRadius: '50%', border: '5px solid ' + CB.pk, background: 'rgba(255,79,163,.16)', zIndex: 58, opacity: 0 }); S.appendChild(ring);
  tl.fromTo(ring, { opacity: 0 }, { opacity: 1, duration: .4, immediateRender: false }, a.s - .2); tl.to(gl, { opacity: 0, duration: .35 }, a.s + .1); tl.to(ring, { opacity: 0, duration: .4 }, a.s + .5); sfx(a.s + .2, 'ding', .6);
  // 끝맺음: 「나」가 한 팀이 된 뒤
  const te = b.s + .9 + 2.1, grp = av.filter(d => d.style.width == '148px').concat(av.filter(d => d.style.width == '160px'));
  [...cam.children].forEach(d => { if (!av.includes(d)) tl.to(d, { opacity: 0, duration: .5 }, te); });
  const ctr = d => ({ x: parseFloat(d.style.left) + parseFloat(d.style.width) / 2, y: parseFloat(d.style.top) + parseFloat(d.style.width) / 2, me: d.style.width == '160px' });
  const w = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '610px', textAlign: 'center', font: '800 150px ' + F, color: CB.pk, letterSpacing: '-2px', opacity: 0, zIndex: 41 }, '함께'); cam.appendChild(w);
  if (kind == 'a') {   // 네 사람을 가운데(지금보다 약간 아래)에 겹치지 않게 놓고 → 「나」를 위로 → 가운데로 합쳐지며 「뽕」 하고 「함께」
    const mv = (d, tx, ty, at, du, sc) => { const p = ctr(d); tl.to(d, { x: tx - p.x, y: ty - p.y, scale: sc == null ? 1 : sc, duration: du, ease: 'power2.inOut' }, at); };
    const row = [...av].sort((p, q) => ctr(p).x + (ctr(p).me ? 1010 : 0) - ctr(q).x - (ctr(q).me ? 1010 : 0)), xs = [660, 860, 1060, 1260], me = av.find(d => ctr(d).me), fam = row.filter(d => d !== me), fx = [760, 960, 1160];
    row.forEach((d, i) => mv(d, xs[i], 770, te + .1, .9));
    mv(me, 960, 520, te + 1.3, .8); fam.forEach((d, i) => mv(d, fx[i], 790, te + 1.3, .8)); sfx(te + 1.3, 'whoosh', .5);
    const tm = te + 2.4, glow = el('div', '', { position: 'absolute', left: '790px', top: '500px', width: '340px', height: '340px', borderRadius: '50%', background: 'radial-gradient(circle,rgba(255,255,255,.95),rgba(255,79,163,.5) 40%,transparent 70%)', opacity: 0, zIndex: 40 }); cam.appendChild(glow);
    av.forEach(d => { mv(d, 960, 650, tm, .55, .35); tl.to(d, { opacity: 0, duration: .15 }, tm + .5); });
    tl.fromTo(glow, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1.3, duration: .25, ease: 'power2.out', immediateRender: false }, tm + .5); tl.to(glow, { opacity: 0, duration: .5 }, tm + .8);
    w.style.top = '580px'; tl.fromTo(w, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .55, ease: 'back.out(3)', immediateRender: false }, tm + .55); sfx(tm + .55, 'pop', 1.0);
  } else if (kind == 'b') {   // 네 원이 하나의 큰 분홍 원으로 이어지고 그 안에 글자
    av.forEach(d => { const p = ctr(d); tl.to(d, { x: 960 - p.x, y: 700 - p.y, scale: .3, opacity: 0, duration: .9, ease: 'power2.inOut' }, te + .1); });
    const ring = el('div', '', { position: 'absolute', left: '780px', top: '520px', width: '360px', height: '360px', borderRadius: '50%', border: '6px solid ' + CB.pk, background: 'rgba(255,79,163,.14)', boxShadow: '0 0 60px rgba(255,79,163,.5)', opacity: 0, zIndex: 40 }); cam.appendChild(ring);
    tl.fromTo(ring, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .8, ease: 'power2.out', immediateRender: false }, te + .4);
    tl.fromTo(w, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(2)', immediateRender: false }, te + 1.0);
  } else {   // 네 사람은 가운데에 나란히 남고, 글자는 위에서 내려와 앉음
    const xs = [660, 860, 1060, 1260], order = [...av].sort((p, q) => ctr(p).x + (ctr(p).me ? 1010 : 0) - ctr(q).x - (ctr(q).me ? 1010 : 0));
    order.forEach((d, i) => { const p = ctr(d); tl.to(d, { x: xs[i] - p.x, y: 760 - p.y, duration: .9, ease: 'power2.inOut' }, te + .1); });
    tl.fromTo(w, { opacity: 0, y: -260, top: '420px' }, { opacity: 1, y: 0, duration: .7, ease: 'bounce.out', immediateRender: false }, te + .8); sfx(te + .8, 'ding', .8);
  }
}
function c16core2(tl, T, S) {
  const b = LN('w16_02'); b.s -= .5; TI.lines.push({ id: 'w16_03', text: '', s: b.s + .9, e: b.s + .9 });
  BUILDERS.c16_g(tl, T);
  S.querySelectorAll('div').forEach(d => { if (d.style.font && d.style.font.indexOf('76px') >= 0) { const k = d.children; if (k.length > 2) k[2].style.display = 'none'; } });
}
function c16m2(tl, T, kind) {
  const S = $('#stage'), F = 'Pretendard, sans-serif', c = LN('act_3'), a = LN('w16_01');
  c16core2(tl, T, S); const cam = S.firstElementChild, b = LN('w16_02'), av = c16av(cam);
  const tg = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '440px', textAlign: 'center', font: '800 120px ' + F, letterSpacing: '-2px', color: '#fff', zIndex: 60, opacity: 0, transformOrigin: '50% 50%' }, '<span style="color:' + CB.pk + '">함께</span> 걷는 길'); S.appendChild(tg);
  tl.fromTo(tg, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1.0, immediateRender: false }, c.s - .2); sfx(c.s + .2, 'bell', .5);
  const t0 = a.s - 1.5;   // 가운데에서 충분히 보여 준 뒤, 같은 글자가 그대로 내려감
  // 모래알: 가운데 글자가 그 모양 그대로 알갱이로 흩어져 아래(「나」 자리)로 흘러내려 원을 그리고, 원 안에 「나」가 나타남
  const probe = el('span', '', { display: 'inline-block', width: '0', height: '0' }); tg.appendChild(probe);
  const base = probe.getBoundingClientRect().top, rg = document.createRange(); rg.selectNodeContents(tg); const tr = rg.getBoundingClientRect();
  const r1 = document.createRange(); r1.selectNodeContents(tg.firstChild); const pinkW = r1.getBoundingClientRect().width;
  const cv = document.createElement('canvas'); cv.width = 1000; cv.height = 260; const cx2 = cv.getContext('2d'); cx2.font = '800 120px Pretendard, sans-serif'; if ('letterSpacing' in cx2) cx2.letterSpacing = '-2px'; cx2.fillStyle = '#fff'; cx2.textBaseline = 'alphabetic'; cx2.fillText('함께 걷는 길', 20, 190);
  const px = cx2.getImageData(0, 0, 1000, 260).data, grains = [], rnd = (() => { let z = 7; return () => (z = (z * 16807) % 2147483647) / 2147483647; })();
  for (let y = 0; y < 260; y += 5) for (let x = 0; x < 1000; x += 5) if (px[(y * 1000 + x) * 4 + 3] > 128) grains.push([x - 20, y - 190]);
  const gl = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', zIndex: 59, opacity: 0 }); S.appendChild(gl);
  const n = grains.length, ringR = 80, ringC = [420, 760];
  const gs = grains.map((g, k) => { const pink = g[0] < pinkW, d = el('div', '', { position: 'absolute', left: (tr.left + g[0] - 3) + 'px', top: (base + g[1] - 3) + 'px', width: '7px', height: '7px', borderRadius: '50%', background: pink ? CB.pk : '#fff', boxShadow: pink ? '0 0 8px ' + CB.pk : 'none' }); gl.appendChild(d); return [d, g]; });
  tl.set(gl, { opacity: 1 }, t0); tl.to(tg, { opacity: 0, duration: .15 }, t0); sfx(t0, 'whoosh', .6);
  gs.forEach(([d, g], k) => { const an = (k / n) * 6.2832 * 3.0 % 6.2832, tx = ringC[0] + Math.cos(an) * ringR - (tr.left + g[0] - 3 + 3), ty = ringC[1] + Math.sin(an) * ringR - (base + g[1] - 3 + 3), dl = rnd() * .55 + (g[0] / 1000) * .25;
    tl.to(d, { x: tx + (rnd() - .5) * 8, y: ty + (rnd() - .5) * 8, duration: .85 + rnd() * .35, delay: 0, ease: 'power2.in' }, t0 + .1 + dl); });
  const ring = el('div', '', { position: 'absolute', left: '340px', top: '680px', width: '160px', height: '160px', borderRadius: '50%', border: '5px solid ' + CB.pk, background: 'rgba(255,79,163,.16)', zIndex: 58, opacity: 0 }); S.appendChild(ring);
  tl.fromTo(ring, { opacity: 0 }, { opacity: 1, duration: .4, immediateRender: false }, a.s - .2); tl.to(gl, { opacity: 0, duration: .35 }, a.s + .1); tl.to(ring, { opacity: 0, duration: .4 }, a.s + .5); sfx(a.s + .2, 'ding', .6);
  // 끝맺음: 「나」가 한 팀이 된 뒤
  const te = b.s + .9 + 2.1, grp = av.filter(d => d.style.width == '148px').concat(av.filter(d => d.style.width == '160px'));
  [...(SJ ? av[0].parentElement : cam).children].forEach(d => { if (!av.includes(d)) tl.to(d, { opacity: 0, duration: .5 }, te); });
  const ctr = d => ({ x: parseFloat(d.style.left) + parseFloat(d.style.width) / 2, y: parseFloat(d.style.top) + parseFloat(d.style.width) / 2, me: d.style.width == '160px' });
  const w = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '610px', textAlign: 'center', font: '800 150px ' + F, color: CB.pk, letterSpacing: '-2px', opacity: 0, zIndex: 41 }, '함께'); cam.appendChild(w); window.__w16 = w;
  if (kind == 'a') {   // 네 사람을 가운데(지금보다 약간 아래)에 겹치지 않게 놓고 → 「나」를 위로 → 가운데로 합쳐지며 「뽕」 하고 「함께」
    const mv = (d, tx, ty, at, du, sc) => { const p = ctr(d); tl.to(d, { x: tx - p.x, y: ty - p.y, scale: sc == null ? 1 : sc, duration: du, ease: 'power2.inOut' }, at); };
    const row = [...av].sort((p, q) => ctr(p).x + (ctr(p).me ? 440 : 0) - ctr(q).x - (ctr(q).me ? 440 : 0)), xs = [660, 860, 1060, 1260], me = av.find(d => ctr(d).me), fam = row.filter(d => d !== me), fx = [760, 960, 1160];
    row.forEach((d, i) => mv(d, xs[i], 770, te + .1, .6));
    mv(me, 960, 520, te + 1.3, .8); fam.forEach((d, i) => mv(d, fx[i], 790, te + 1.3, .8)); sfx(te + 1.3, 'whoosh', .5);
    const tm = te + (HY ? 2.1 : 2.4), glow = el('div', '', { position: 'absolute', left: '790px', top: '370px', width: '340px', height: '340px', borderRadius: '50%', background: 'radial-gradient(circle,rgba(255,255,255,.95),rgba(255,79,163,.5) 40%,transparent 70%)', opacity: 0, zIndex: 40 }); cam.appendChild(glow);
    av.forEach(d => { mv(d, 960, 540, tm, .55, .35); tl.to(d, { opacity: 0, duration: .15 }, tm + .5); });
    tl.fromTo(glow, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1.3, duration: .25, ease: 'power2.out', immediateRender: false }, tm + .5); tl.to(glow, { opacity: 0, duration: .5 }, tm + .8);
    w.style.top = '450px'; tl.fromTo(w, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .55, ease: 'back.out(3)', immediateRender: false }, tm + .55); sfx(tm + .55, 'pop', 1.0);
  } else if (kind == 'b') {   // 네 원이 하나의 큰 분홍 원으로 이어지고 그 안에 글자
    av.forEach(d => { const p = ctr(d); tl.to(d, { x: 960 - p.x, y: 700 - p.y, scale: .3, opacity: 0, duration: .9, ease: 'power2.inOut' }, te + .1); });
    const ring = el('div', '', { position: 'absolute', left: '780px', top: '520px', width: '360px', height: '360px', borderRadius: '50%', border: '6px solid ' + CB.pk, background: 'rgba(255,79,163,.14)', boxShadow: '0 0 60px rgba(255,79,163,.5)', opacity: 0, zIndex: 40 }); cam.appendChild(ring);
    tl.fromTo(ring, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .8, ease: 'power2.out', immediateRender: false }, te + .4);
    tl.fromTo(w, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(2)', immediateRender: false }, te + 1.0);
  } else {   // 네 사람은 가운데에 나란히 남고, 글자는 위에서 내려와 앉음
    const xs = [660, 860, 1060, 1260], order = [...av].sort((p, q) => ctr(p).x + (ctr(p).me ? 440 : 0) - ctr(q).x - (ctr(q).me ? 440 : 0));
    order.forEach((d, i) => { const p = ctr(d); tl.to(d, { x: xs[i] - p.x, y: 760 - p.y, duration: .9, ease: 'power2.inOut' }, te + .1); });
    tl.fromTo(w, { opacity: 0, y: -260, top: '420px' }, { opacity: 1, y: 0, duration: .7, ease: 'bounce.out', immediateRender: false }, te + .8); sfx(te + .8, 'ding', .8);
  }
}
BUILDERS.c16g_a = (tl, T) => c16m2(tl, T, 'a');
BUILDERS.c16m_a = (tl, T) => c16m(tl, T, 'a'); BUILDERS.c16m_b = (tl, T) => c16m(tl, T, 'b'); BUILDERS.c16m_c = (tl, T) => c16m(tl, T, 'c');


// 2차 17번 멈춤과 다시 한 걸음: 졸린 「나」 + 이번 주 읽은 날 카드(4일 → 3일째 멈춤) → 엄마의 한마디 → 다시 시작
BUILDERS.c17_pause = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif', l1 = L('w17_01'), l2 = L('w17_02'), l3 = L('w17_03'), l4 = L('w17_04'), l5 = L('w17_05');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 600, 520, 520); tl.fromTo(lp, { opacity: 0 }, { opacity: .8, duration: 2.0 }, 0); sfx(0, 'swell', .6);
  const face = (n, op) => { const d = el('div', '', { position: 'absolute', left: '340px', top: '260px', width: '520px', height: '520px', borderRadius: '50%', overflow: 'hidden', boxShadow: '0 30px 60px rgba(0,0,0,.45)', opacity: op }, '<img src="assets/' + n + '.png" style="width:100%;height:100%">'); cam.appendChild(d); return d; };
  const sleepy = face('나_졸음', 0), awake = face('나', 0);
  const clock = el('div', '', { position: 'absolute', left: '1135px', top: '230px', font: '500 34px ' + F, color: 'rgba(255,255,255,.7)', letterSpacing: '2px' }, '밤 11:40'); cam.appendChild(clock);
  const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
  let h = '<div style="font:700 30px ' + F + ';color:#e8eefc;margin:0 0 26px 10px">이번 주 읽은 날</div><div style="display:flex">';
  DAYS.forEach((k, i) => { h += '<div style="width:64px;margin:0 4px;text-align:center"><div style="font:600 22px ' + F + ';color:rgba(232,238,252,.6);margin-bottom:10px">' + k + '</div><div class="dy" style="width:52px;height:52px;margin:auto;border-radius:14px;border:4px dashed #3a4a6a;box-sizing:border-box;position:relative"><div class="ck" style="position:absolute;inset:-4px;border-radius:14px;background:#34d399;opacity:0;display:flex;align-items:center;justify-content:center;color:#06261c;font:900 30px ' + F + '">✓</div></div></div>'; });
  h += '</div><div style="position:relative;height:56px;margin:30px 0 0 10px"><div class="st1" style="position:absolute;font:800 40px ' + F + ';color:' + CB.pk + ';opacity:0">3일째 멈춤</div><div class="st2" style="position:absolute;font:800 40px ' + F + ';color:#34d399;opacity:0">다시 시작</div></div>';
  const card = el('div', '', { position: 'absolute', left: '1130px', top: '300px', width: '620px', padding: '40px 30px', borderRadius: '40px', background: '#0e1a30', border: '2px solid #1c2c4c', boxShadow: '0 40px 80px rgba(0,0,0,.35)', boxSizing: 'border-box', opacity: 0 }, h); cam.appendChild(card);
  const cks = [...card.querySelectorAll('.ck')], st1 = card.querySelector('.st1'), st2 = card.querySelector('.st2');
  const KW = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '860px', height: '80px', textAlign: 'center' }); cam.appendChild(KW);
  const kw = (t, s, e) => { const d = el('div', '', { position: 'absolute', left: 0, width: '1920px', font: '700 52px ' + F, color: '#fff' }, t); KW.appendChild(d); soft(tl, d, s, .8, 14); tl.to(d, { opacity: 0, duration: .4 }, e); };
  // w17_01
  tl.fromTo(sleepy, { opacity: 0, scale: .94 }, { opacity: 1, scale: 1, duration: 1.0, immediateRender: false }, l1.s - .4);
  soft(tl, clock, l1.s, .8, 0); soft(tl, card, l1.s + .1, .9);
  cks.slice(0, 4).forEach((c, i) => { tl.to(c, { opacity: 1, duration: .2 }, l1.s + .8 + i * .3); sfx(l1.s + .8 + i * .3, 'tick', 1.6); });
  kw('바쁜 날 · 지친 날 · 깜빡 놓친 날', l1.s + .1, l2.s - .25);
  // w17_02
  tl.to(st1, { opacity: 1, duration: .5 }, l2.s + .9); kw('길이 끊긴 것 같아요', l2.s + .1, l3.s - .25);
  tl.fromTo(card, { x: -8 }, { x: 8, duration: .06, yoyo: true, repeat: 5, immediateRender: false }, l2.s + .9);
  // w17_03
  kw('누구나 그래요', l3.s + .2, l4.s - .25); tl.to(cam, { scale: 1.05, duration: 2.5, ease: 'sine.inOut' }, l3.s);
  // w17_04: 엄마의 한마디
  const mom = el('div', '', { position: 'absolute', left: '1590px', top: '640px', width: '150px', height: '150px', borderRadius: '50%', overflow: 'hidden', border: '5px solid #fbfbf8', boxSizing: 'border-box', boxShadow: '0 20px 40px rgba(0,0,0,.4)', opacity: 0 }, '<img src="assets/엄마.png" style="width:100%;height:100%">'); cam.appendChild(mom);
  const bub = el('div', '', { position: 'absolute', left: '1060px', top: '660px', padding: '18px 26px', borderRadius: '24px', background: '#fffdf7', color: '#0f1f3a', font: '700 32px ' + F, boxShadow: '0 20px 40px rgba(0,0,0,.35)', whiteSpace: 'nowrap', opacity: 0 }, '오늘도 한 장, 같이 읽어요'); cam.appendChild(bub);
  tl.fromTo(mom, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, l4.s + .3);
  tl.fromTo(bub, { opacity: 0, y: 20, scale: .9 }, { opacity: 1, y: 0, scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, l4.s + 1.0); sfx(l4.s + 1.0, 'ding', .8);
  kw('곁에서 건네는 ' + pkT('한마디'), l4.s + .2, l5.s - .25);
  // w17_05: 다시 한 걸음
  tl.to(sleepy, { opacity: 0, duration: .5 }, l5.s + .2); tl.to(awake, { opacity: 1, duration: .5 }, l5.s + .2);
  tl.to(st1, { opacity: 0, duration: .3 }, l5.s + .9); tl.to(cks[4], { opacity: 1, duration: .25 }, l5.s + 1.0); sfx(l5.s + 1.0, 'stamp', .7); tl.to(st2, { opacity: 1, duration: .5 }, l5.s + 1.1);
  tl.to(clock, { opacity: 0, duration: .5 }, l5.s);
  kw('멈춰도 괜찮아요. 다시 ' + pkT('한 걸음'), l5.s + .2, T.total);
  tl.to(S, { opacity: 0, duration: .9 }, T.total - .9);
};

BUILDERS.c17g = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif', l1 = L('w17_01'), l2 = L('w17_02'), l3 = L('w17_03t'), l4 = L('w17_04'), l5 = L('w17_05');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 600, 520, 520); tl.fromTo(lp, { opacity: 0 }, { opacity: .8, duration: 2.0 }, 0); sfx(0, 'swell', .6);
  const face = (n, op) => { const d = el('div', '', { position: 'absolute', left: '340px', top: '260px', width: '520px', height: '520px', borderRadius: '50%', overflow: 'hidden', boxShadow: '0 30px 60px rgba(0,0,0,.45)', opacity: op }, '<img src="assets/' + n + '.png" style="width:100%;height:100%">'); cam.appendChild(d); return d; };
  const sleepy = face('나_졸음', 0), awake = face('나', 0);
  const clock = el('div', '', { position: 'absolute', left: '1135px', top: '230px', font: '500 34px ' + F, color: 'rgba(255,255,255,.7)', letterSpacing: '2px' }, '밤 11:40'); cam.appendChild(clock);
  const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
  let h = '<div style="font:700 30px ' + F + ';color:#e8eefc;margin:0 0 26px 10px">이번 주 읽은 날</div><div style="display:flex">';
  DAYS.forEach((k, i) => { h += '<div style="width:64px;margin:0 4px;text-align:center"><div style="font:600 22px ' + F + ';color:rgba(232,238,252,.6);margin-bottom:10px">' + k + '</div><div class="dy" style="width:52px;height:52px;margin:auto;border-radius:14px;border:4px dashed #3a4a6a;box-sizing:border-box;position:relative"><div class="ck" style="position:absolute;inset:-4px;border-radius:14px;background:#34d399;opacity:0;display:flex;align-items:center;justify-content:center;color:#06261c;font:900 30px ' + F + '">✓</div></div></div>'; });
  h += '</div><div style="position:relative;height:56px;margin:30px 0 0 10px"><div class="st1" style="position:absolute;font:800 40px ' + F + ';color:' + CB.pk + ';opacity:0">3일째 멈춤</div><div class="st2" style="position:absolute;font:800 40px ' + F + ';color:#34d399;opacity:0">다시 시작</div></div>';
  const card = el('div', '', { position: 'absolute', left: '1130px', top: '300px', width: '620px', padding: '40px 30px', borderRadius: '40px', background: '#0e1a30', border: '2px solid #1c2c4c', boxShadow: '0 40px 80px rgba(0,0,0,.35)', boxSizing: 'border-box', opacity: 0 }, h); cam.appendChild(card);
  const cks = [...card.querySelectorAll('.ck')], st1 = card.querySelector('.st1'), st2 = card.querySelector('.st2');
  const KW = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '860px', height: '80px', textAlign: 'center' }); cam.appendChild(KW);
  const kw = (t, s, e) => { const d = el('div', '', { position: 'absolute', left: 0, width: '1920px', font: '700 52px ' + F, color: '#fff' }, t); KW.appendChild(d); soft(tl, d, s, .8, 14); tl.to(d, { opacity: 0, duration: .4 }, e); };
  // 이음: 16번 끝 「함께」(정중앙) → 알갱이 → 졸린 「나」
  { const hk = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '450px', textAlign: 'center', font: '800 150px ' + F, lineHeight: '180px', color: CB.pk, zIndex: 59 }, '함께'); S.appendChild(hk);
    const probe = el('span', '', { display: 'inline-block', width: '0', height: '0' }); hk.appendChild(probe); const base = probe.getBoundingClientRect().top, rg = document.createRange(); rg.selectNodeContents(hk); const tr = rg.getBoundingClientRect();
    const cv = document.createElement('canvas'); cv.width = 520; cv.height = 300; const c2 = cv.getContext('2d'); c2.font = '800 150px Pretendard, sans-serif'; c2.fillStyle = '#fff'; c2.fillText('함께', 20, 215);
    const px = c2.getImageData(0, 0, 520, 300).data, pts = []; for (let y = 0; y < 300; y += 5) for (let x = 0; x < 520; x += 5) if (px[(y * 520 + x) * 4 + 3] > 128) pts.push([x - 20, y - 215]);
    const gl = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', zIndex: 59, opacity: 0 }); S.appendChild(gl); let z = 11; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647;
    const fc = [600, 520], fr = 262;
    pts.forEach((g, k) => { const d = el('div', '', { position: 'absolute', left: (tr.left + g[0] - 3) + 'px', top: (base + g[1] - 3) + 'px', width: '8px', height: '8px', borderRadius: '50%', background: CB.pk, boxShadow: '0 0 10px ' + CB.pk }); gl.appendChild(d);
      const an = (k / pts.length) * 6.2832 * 2 % 6.2832, tx = fc[0] + Math.cos(an) * fr - (tr.left + g[0]), ty = fc[1] + Math.sin(an) * fr - (base + g[1]);
      tl.to(d, { x: tx + (rnd() - .5) * 10, y: ty + (rnd() - .5) * 10, duration: .7 + rnd() * .3, ease: 'power2.inOut' }, .35 + rnd() * .25); });
    tl.set(gl, { opacity: 1 }, .3); tl.to(hk, { opacity: 0, duration: .15 }, .3); sfx(.3, 'whoosh', .6);
    const ring = el('div', '', { position: 'absolute', left: '338px', top: '258px', width: '524px', height: '524px', borderRadius: '50%', border: '6px solid ' + CB.pk, boxSizing: 'border-box', opacity: 0, zIndex: 58 }); S.appendChild(ring);
    tl.fromTo(ring, { opacity: 0 }, { opacity: 1, duration: .3, immediateRender: false }, 1.15); tl.to(gl, { opacity: 0, duration: .3 }, 1.3); tl.to(ring, { opacity: 0, duration: .5 }, l1.s + .1); }
  // w17_01
  tl.fromTo(sleepy, { opacity: 0, scale: .94 }, { opacity: 1, scale: 1, duration: 1.0, immediateRender: false }, l1.s - .4);
  soft(tl, clock, l1.s, .8, 0); soft(tl, card, l1.s + .1, .9);
  cks.slice(0, 4).forEach((c, i) => { tl.to(c, { opacity: 1, duration: .2 }, l1.s + .8 + i * .3); sfx(l1.s + .8 + i * .3, 'tick', 1.6); });
  kw('바쁜 날 · 지친 날 · 깜빡 놓친 날', l1.s + .1, l2.s - .25);
  // w17_02
  tl.to(st1, { opacity: 1, duration: .5 }, l2.s + .9); kw('길이 끊긴 것 같아요', l2.s + .1, l3.s - .25);
  tl.fromTo(card, { x: -8 }, { x: 8, duration: .06, yoyo: true, repeat: 5, immediateRender: false }, l2.s + .9);
  // w17_03
  kw('누구나 그래요', l3.s + .2, l4.s - .25); tl.to(cam, { scale: 1.05, duration: 2.5, ease: 'sine.inOut' }, l3.s);
  // w17_04: 엄마의 한마디
  const mom = el('div', '', { position: 'absolute', left: '1590px', top: '640px', width: '150px', height: '150px', borderRadius: '50%', overflow: 'hidden', border: '5px solid #fbfbf8', boxSizing: 'border-box', boxShadow: '0 20px 40px rgba(0,0,0,.4)', opacity: 0 }, '<img src="assets/엄마.png" style="width:100%;height:100%">'); cam.appendChild(mom);
  const bub = el('div', '', { position: 'absolute', left: '1060px', top: '660px', padding: '18px 26px', borderRadius: '24px', background: '#fffdf7', color: '#0f1f3a', font: '700 32px ' + F, boxShadow: '0 20px 40px rgba(0,0,0,.35)', whiteSpace: 'nowrap', opacity: 0 }, '오늘도 한 장, 같이 읽어요'); cam.appendChild(bub);
  tl.fromTo(mom, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, l4.s + .3);
  tl.fromTo(bub, { opacity: 0, y: 20, scale: .9 }, { opacity: 1, y: 0, scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, l4.s + 1.0); sfx(l4.s + 1.0, 'ding', .8);
  kw('곁에서 건네는 ' + pkT('한마디'), l4.s + .2, l5.s - .25);
  // w17_05: 다시 한 걸음
  tl.to(sleepy, { opacity: 0, duration: .5 }, l5.s + .2); tl.to(awake, { opacity: 1, duration: .5 }, l5.s + .2);
  { const bur = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', zIndex: 57 }); cam.appendChild(bur); let z2 = 5; const r2 = () => (z2 = (z2 * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 28; k++) { const an = k / 28 * 6.2832, d = el('div', '', { position: 'absolute', left: '596px', top: '516px', width: '10px', height: '10px', borderRadius: '50%', background: k % 2 ? '#ffd25a' : '#fff', boxShadow: '0 0 12px #ffd25a', opacity: 0 }); bur.appendChild(d);
      tl.fromTo(d, { x: Math.cos(an) * 260, y: Math.sin(an) * 260, opacity: 0, scale: .6 }, { x: Math.cos(an) * 340, y: Math.sin(an) * 340, opacity: 1, scale: 1, duration: .35, immediateRender: false }, l5.s + .15 + r2() * .1); tl.to(d, { opacity: 0, duration: .45 }, l5.s + .55); }
    sfx(l5.s + .2, 'ding', .7); }
  tl.to(st1, { opacity: 0, duration: .3 }, l5.s + .9); tl.to(cks[4], { opacity: 1, duration: .25 }, l5.s + 1.0); sfx(l5.s + 1.0, 'stamp', .7); tl.to(st2, { opacity: 1, duration: .5 }, l5.s + 1.1);
  tl.to(clock, { opacity: 0, duration: .5 }, l5.s);
  kw('멈춰도 괜찮아요. 다시 ' + pkT('한 걸음'), l5.s + .2, T.total);
  tl.to(S, { opacity: 0, duration: .9 }, T.total - .9);
};

BUILDERS.c1617 = (tl, T) => {
  c16m2(tl, T, 'a'); const S = $('#stage'), cam = S.firstElementChild, L = id => LN(id), F = 'Pretendard, sans-serif', l1 = L('w17_01'), l2 = L('w17_02'), l3 = L('w17_03t'), l4 = L('w17_04'), l5 = L('w17_05');
  // 이음: 16번의 「함께」(정중앙)가 알갱이로 흩어져 졸린 「나」 얼굴 둘레로 모임
  { const hk = window.__w16, ts = l1.s - (HY ? 0 : .3); const probe = el('span', '', { display: 'inline-block', width: '0', height: '0' }); hk.appendChild(probe); const base = probe.getBoundingClientRect().top, rg = document.createRange(); rg.selectNodeContents(hk); const tr = rg.getBoundingClientRect();
    const cv = document.createElement('canvas'); cv.width = 520; cv.height = 300; const c2 = cv.getContext('2d'); c2.font = '800 150px Pretendard, sans-serif'; c2.fillStyle = '#fff'; c2.fillText('함께', 20, 215);
    const px = c2.getImageData(0, 0, 520, 300).data, pts = []; for (let y = 0; y < 300; y += 5) for (let x = 0; x < 520; x += 5) if (px[(y * 520 + x) * 4 + 3] > 128) pts.push([x - 20, y - 215]);
    const gl = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', zIndex: 59, opacity: 0 }); cam.appendChild(gl); let z = 11; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647;
    const fc = [600, 520], fr = 262;
    pts.forEach((g, k) => { const d = el('div', '', { position: 'absolute', left: (tr.left + g[0] - 3) + 'px', top: (base + g[1] - 3) + 'px', width: '8px', height: '8px', borderRadius: '50%', background: CB.pk, boxShadow: '0 0 10px ' + CB.pk }); gl.appendChild(d);
      const an = (k / pts.length) * 6.2832 * 2 % 6.2832, tx = fc[0] + Math.cos(an) * fr - (tr.left + g[0]), ty = fc[1] + Math.sin(an) * fr - (base + g[1]);
      tl.to(d, { x: tx + (rnd() - .5) * 10, y: ty + (rnd() - .5) * 10, duration: .7 + rnd() * .3, ease: 'power2.inOut' }, ts + .05 + rnd() * .25); });
    tl.set(gl, { opacity: 1 }, ts); tl.to(hk, { opacity: 0, duration: .15 }, ts); sfx(ts, 'whoosh', .6);
    const ring = el('div', '', { position: 'absolute', left: '338px', top: '258px', width: '524px', height: '524px', borderRadius: '50%', border: '6px solid ' + CB.pk, boxSizing: 'border-box', opacity: 0, zIndex: 58 }); cam.appendChild(ring);
    tl.fromTo(ring, { opacity: 0 }, { opacity: 1, duration: .3, immediateRender: false }, ts + .85); tl.to(gl, { opacity: 0, duration: .3 }, ts + 1.0); tl.to(ring, { opacity: 0, duration: .5 }, Math.max(l1.s + .1, ts + 1.3)); }
  const face = (n, op) => { const d = el('div', '', { position: 'absolute', left: '340px', top: '260px', width: '520px', height: '520px', borderRadius: '50%', overflow: 'hidden', boxShadow: '0 30px 60px rgba(0,0,0,.45)', opacity: op }, '<img src="assets/' + n + '.png" style="width:100%;height:100%">'); cam.appendChild(d); return d; };
  const sleepy = face('나_졸음', 0), awake = face('나', 0);
  const clock = el('div', '', { position: 'absolute', left: '1135px', top: '230px', font: '500 34px ' + F, color: 'rgba(255,255,255,.7)', letterSpacing: '2px' }, '밤 11:40'); cam.appendChild(clock);
  const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
  let h = '<div style="font:700 30px ' + F + ';color:#e8eefc;margin:0 0 26px 10px">이번 주 읽은 날</div><div style="display:flex">';
  DAYS.forEach((k, i) => { h += '<div style="width:64px;margin:0 4px;text-align:center"><div style="font:600 22px ' + F + ';color:rgba(232,238,252,.6);margin-bottom:10px">' + k + '</div><div class="dy" style="width:52px;height:52px;margin:auto;border-radius:14px;border:4px dashed #3a4a6a;box-sizing:border-box;position:relative"><div class="ck" style="position:absolute;inset:-4px;border-radius:14px;background:#34d399;opacity:0;display:flex;align-items:center;justify-content:center;color:#06261c;font:900 30px ' + F + '">✓</div></div></div>'; });
  h += '</div><div style="position:relative;height:56px;margin:30px 0 0 10px"><div class="st1" style="position:absolute;font:800 40px ' + F + ';color:' + CB.pk + ';opacity:0">3일째 멈춤</div><div class="st2" style="position:absolute;font:800 40px ' + F + ';color:#34d399;opacity:0">다시 시작</div></div>';
  const card = el('div', '', { position: 'absolute', left: '1130px', top: '300px', width: '620px', padding: '40px 30px', borderRadius: '40px', background: '#0e1a30', border: '2px solid #1c2c4c', boxShadow: '0 40px 80px rgba(0,0,0,.35)', boxSizing: 'border-box', opacity: 0 }, h); cam.appendChild(card);
  const cks = [...card.querySelectorAll('.ck')], st1 = card.querySelector('.st1'), st2 = card.querySelector('.st2');
  const KW = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '860px', height: '80px', textAlign: 'center' }); cam.appendChild(KW);
  const kw = (t, s, e) => { return; // 2026-12-09 사용자: 화면 아래 글자 뺌(자막 금지)
    const d = el('div', '', { position: 'absolute', left: 0, width: '1920px', font: '700 52px ' + F, color: '#fff' }, t); KW.appendChild(d); soft(tl, d, s, .8, 14); tl.to(d, { opacity: 0, duration: .4 }, e); };
  // w17_01
  tl.fromTo(sleepy, { opacity: 0, scale: .94 }, { opacity: 1, scale: 1, duration: 1.0, immediateRender: false }, l1.s - .4);
  soft(tl, clock, l1.s, .8, 0); soft(tl, card, l1.s + .1, .9);
  cks.slice(0, 4).forEach((c, i) => { tl.to(c, { opacity: 1, duration: .2 }, l1.s + .8 + i * .3); sfx(l1.s + .8 + i * .3, 'tick', 1.6); });
  kw('바쁜 날 · 지친 날 · 깜빡 놓친 날', l1.s + .1, l2.s - .25);
  // w17_02
  tl.to(st1, { opacity: 1, duration: .5 }, l2.s + .9); kw('길이 끊긴 것 같아요', l2.s + .1, l3.s - .25);
  tl.fromTo(card, { x: -8 }, { x: 8, duration: .06, yoyo: true, repeat: 5, immediateRender: false }, l2.s + .9);
  // w17_03
  kw('누구나 그래요', l3.s + .2, l4.s - .25); 
  // w17_04: 엄마의 한마디
  const mom = el('div', '', { position: 'absolute', left: '1590px', top: '640px', width: '150px', height: '150px', borderRadius: '50%', overflow: 'hidden', border: '5px solid #fbfbf8', boxSizing: 'border-box', boxShadow: '0 20px 40px rgba(0,0,0,.4)', opacity: 0 }, '<img src="assets/엄마.png" style="width:100%;height:100%">'); cam.appendChild(mom);
  const bub = el('div', '', { position: 'absolute', left: '1060px', top: '660px', padding: '18px 26px', borderRadius: '24px', background: '#fffdf7', color: '#0f1f3a', font: '700 32px ' + F, boxShadow: '0 20px 40px rgba(0,0,0,.35)', whiteSpace: 'nowrap', opacity: 0 }, '오늘도 한 장, 같이 읽어요'); cam.appendChild(bub);
  tl.fromTo(mom, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, l4.s + .3);
  tl.fromTo(bub, { opacity: 0, y: 20, scale: .9 }, { opacity: 1, y: 0, scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, l4.s + 1.0); sfx(l4.s + 1.0, 'ding', .8);
  kw('곁에서 건네는 ' + pkT('한마디'), l4.s + .2, l5.s - .25);
  // w17_05: 다시 한 걸음
  tl.set(sleepy, { opacity: 0 }, l5.s + .2); tl.set(awake, { opacity: 1 }, l5.s + .2);   // 12-09: 겹쳐 바뀌지 않고 즉시 교체(체크리스트 B)
  { const bur = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', zIndex: 57 }); cam.appendChild(bur); let z2 = 5; const r2 = () => (z2 = (z2 * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 28; k++) { const an = k / 28 * 6.2832, d = el('div', '', { position: 'absolute', left: '596px', top: '516px', width: '10px', height: '10px', borderRadius: '50%', background: k % 2 ? '#ffd25a' : '#fff', boxShadow: '0 0 12px #ffd25a', opacity: 0 }); bur.appendChild(d);
      tl.fromTo(d, { x: Math.cos(an) * 260, y: Math.sin(an) * 260, opacity: 0, scale: .6 }, { x: Math.cos(an) * 340, y: Math.sin(an) * 340, opacity: 1, scale: 1, duration: .35, immediateRender: false }, l5.s + .15 + r2() * .1); tl.to(d, { opacity: 0, duration: .45 }, l5.s + .55); }
    sfx(l5.s + .2, 'ding', .7); }
  tl.to(st1, { opacity: 0, duration: .3 }, l5.s + .9); tl.to(cks[4], { opacity: 1, duration: .25 }, l5.s + 1.0); sfx(l5.s + 1.0, 'stamp', .7); tl.to(st2, { opacity: 1, duration: .5 }, l5.s + 1.1);
  tl.to(clock, { opacity: 0, duration: .5 }, l5.s);
  kw('멈춰도 괜찮아요. 다시 ' + pkT('한 걸음'), l5.s + .2, T.total);
};

BUILDERS.c161718 = (tl, T) => {
  c16m2(tl, T, 'a'); const S = $('#stage'), cam = S.firstElementChild, L = id => LN(id), F = 'Pretendard, sans-serif', l1 = L('w17_01'), l2 = L('w17_02'), l3 = L('w17_03t'), l4 = L('w17_04'), l5 = L('w17_05');
  // 이음: 16번의 「함께」(정중앙)가 알갱이로 흩어져 졸린 「나」 얼굴 둘레로 모임
  { const hk = window.__w16, ts = l1.s - 1.2; const probe = el('span', '', { display: 'inline-block', width: '0', height: '0' }); hk.appendChild(probe); const base = probe.getBoundingClientRect().top, rg = document.createRange(); rg.selectNodeContents(hk); const tr = rg.getBoundingClientRect();
    const cv = document.createElement('canvas'); cv.width = 520; cv.height = 300; const c2 = cv.getContext('2d'); c2.font = '800 150px Pretendard, sans-serif'; c2.fillStyle = '#fff'; c2.fillText('함께', 20, 215);
    const px = c2.getImageData(0, 0, 520, 300).data, pts = []; for (let y = 0; y < 300; y += 5) for (let x = 0; x < 520; x += 5) if (px[(y * 520 + x) * 4 + 3] > 128) pts.push([x - 20, y - 215]);
    const gl = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', zIndex: 59, opacity: 0 }); cam.appendChild(gl); let z = 11; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647;
    const fc = [600, 520], fr = 262;
    pts.forEach((g, k) => { const d = el('div', '', { position: 'absolute', left: (tr.left + g[0] - 3) + 'px', top: (base + g[1] - 3) + 'px', width: '8px', height: '8px', borderRadius: '50%', background: CB.pk, boxShadow: '0 0 10px ' + CB.pk }); gl.appendChild(d);
      const an = (k / pts.length) * 6.2832 * 2 % 6.2832, tx = fc[0] + Math.cos(an) * fr - (tr.left + g[0]), ty = fc[1] + Math.sin(an) * fr - (base + g[1]);
      tl.to(d, { x: tx + (rnd() - .5) * 10, y: ty + (rnd() - .5) * 10, duration: .7 + rnd() * .3, ease: 'power2.inOut' }, ts + .05 + rnd() * .25); });
    tl.set(gl, { opacity: 1 }, ts); tl.to(hk, { opacity: 0, duration: .15 }, ts); sfx(ts, 'whoosh', .6);
    const ring = el('div', '', { position: 'absolute', left: '338px', top: '258px', width: '524px', height: '524px', borderRadius: '50%', border: '6px solid ' + CB.pk, boxSizing: 'border-box', opacity: 0, zIndex: 58 }); cam.appendChild(ring);
    tl.fromTo(ring, { opacity: 0 }, { opacity: 1, duration: .3, immediateRender: false }, ts + .85); tl.to(gl, { opacity: 0, duration: .3 }, ts + 1.0); tl.to(ring, { opacity: 0, duration: .5 }, l1.s + .1); }
  const face = (n, op) => { const d = el('div', '', { position: 'absolute', left: '340px', top: '260px', width: '520px', height: '520px', borderRadius: '50%', overflow: 'hidden', boxShadow: '0 30px 60px rgba(0,0,0,.45)', opacity: op }, '<img src="assets/' + n + '.png" style="width:100%;height:100%">'); cam.appendChild(d); return d; };
  const sleepy = face('나_졸음', 0), awake = face('나', 0);
  const clock = el('div', '', { position: 'absolute', left: '1135px', top: '230px', font: '500 34px ' + F, color: 'rgba(255,255,255,.7)', letterSpacing: '2px' }, '밤 11:40'); cam.appendChild(clock);
  const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
  let h = '<div style="font:700 30px ' + F + ';color:#e8eefc;margin:0 0 26px 10px">이번 주 읽은 날</div><div style="display:flex">';
  DAYS.forEach((k, i) => { h += '<div style="width:64px;margin:0 4px;text-align:center"><div style="font:600 22px ' + F + ';color:rgba(232,238,252,.6);margin-bottom:10px">' + k + '</div><div class="dy" style="width:52px;height:52px;margin:auto;border-radius:14px;border:4px dashed #3a4a6a;box-sizing:border-box;position:relative"><div class="ck" style="position:absolute;inset:-4px;border-radius:14px;background:#34d399;opacity:0;display:flex;align-items:center;justify-content:center;color:#06261c;font:900 30px ' + F + '">✓</div></div></div>'; });
  h += '</div><div style="position:relative;height:56px;margin:30px 0 0 10px"><div class="st1" style="position:absolute;font:800 40px ' + F + ';color:' + CB.pk + ';opacity:0">3일째 멈춤</div><div class="st2" style="position:absolute;font:800 40px ' + F + ';color:#34d399;opacity:0">다시 시작</div></div>';
  const card = el('div', '', { position: 'absolute', left: '1130px', top: '300px', width: '620px', padding: '40px 30px', borderRadius: '40px', background: '#0e1a30', border: '2px solid #1c2c4c', boxShadow: '0 40px 80px rgba(0,0,0,.35)', boxSizing: 'border-box', opacity: 0 }, h); cam.appendChild(card);
  const cks = [...card.querySelectorAll('.ck')], st1 = card.querySelector('.st1'), st2 = card.querySelector('.st2');
  const KW = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '860px', height: '80px', textAlign: 'center' }); cam.appendChild(KW);
  const kw = (t, s, e) => { const d = el('div', '', { position: 'absolute', left: 0, width: '1920px', font: '700 52px ' + F, color: '#fff' }, t); KW.appendChild(d); soft(tl, d, s, .8, 14); tl.to(d, { opacity: 0, duration: .4 }, e); };
  // w17_01
  tl.fromTo(sleepy, { opacity: 0, scale: .94 }, { opacity: 1, scale: 1, duration: 1.0, immediateRender: false }, l1.s - .4);
  soft(tl, clock, l1.s, .8, 0); soft(tl, card, l1.s + .1, .9);
  cks.slice(0, 4).forEach((c, i) => { tl.to(c, { opacity: 1, duration: .2 }, l1.s + .8 + i * .3); sfx(l1.s + .8 + i * .3, 'tick', 1.6); });
  kw('바쁜 날 · 지친 날 · 깜빡 놓친 날', l1.s + .1, l2.s - .25);
  // w17_02
  tl.to(st1, { opacity: 1, duration: .5 }, l2.s + .9); kw('길이 끊긴 것 같아요', l2.s + .1, l3.s - .25);
  tl.fromTo(card, { x: -8 }, { x: 8, duration: .06, yoyo: true, repeat: 5, immediateRender: false }, l2.s + .9);
  // w17_03
  kw('누구나 그래요', l3.s + .2, l4.s - .25); 
  // w17_04: 엄마의 한마디
  const mom = el('div', '', { position: 'absolute', left: '1590px', top: '640px', width: '150px', height: '150px', borderRadius: '50%', overflow: 'hidden', border: '5px solid #fbfbf8', boxSizing: 'border-box', boxShadow: '0 20px 40px rgba(0,0,0,.4)', opacity: 0 }, '<img src="assets/엄마.png" style="width:100%;height:100%">'); cam.appendChild(mom);
  const bub = el('div', '', { position: 'absolute', left: '1060px', top: '660px', padding: '18px 26px', borderRadius: '24px', background: '#fffdf7', color: '#0f1f3a', font: '700 32px ' + F, boxShadow: '0 20px 40px rgba(0,0,0,.35)', whiteSpace: 'nowrap', opacity: 0 }, '오늘도 한 장, 같이 읽어요'); cam.appendChild(bub);
  tl.fromTo(mom, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, l4.s + .3);
  tl.fromTo(bub, { opacity: 0, y: 20, scale: .9 }, { opacity: 1, y: 0, scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, l4.s + 1.0); sfx(l4.s + 1.0, 'ding', .8);
  kw('곁에서 건네는 ' + pkT('한마디'), l4.s + .2, l5.s - .25);
  // w17_05: 다시 한 걸음
  tl.to(sleepy, { opacity: 0, duration: .5 }, l5.s + .2); tl.to(awake, { opacity: 1, duration: .5 }, l5.s + .2);
  { const bur = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', zIndex: 57 }); cam.appendChild(bur); let z2 = 5; const r2 = () => (z2 = (z2 * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 28; k++) { const an = k / 28 * 6.2832, d = el('div', '', { position: 'absolute', left: '596px', top: '516px', width: '10px', height: '10px', borderRadius: '50%', background: k % 2 ? '#ffd25a' : '#fff', boxShadow: '0 0 12px #ffd25a', opacity: 0 }); bur.appendChild(d);
      tl.fromTo(d, { x: Math.cos(an) * 260, y: Math.sin(an) * 260, opacity: 0, scale: .6 }, { x: Math.cos(an) * 340, y: Math.sin(an) * 340, opacity: 1, scale: 1, duration: .35, immediateRender: false }, l5.s + .15 + r2() * .1); tl.to(d, { opacity: 0, duration: .45 }, l5.s + .55); }
    sfx(l5.s + .2, 'ding', .7); }
  tl.to(st1, { opacity: 0, duration: .3 }, l5.s + .9); tl.to(cks[4], { opacity: 1, duration: .25 }, l5.s + 1.0); sfx(l5.s + 1.0, 'stamp', .7); tl.to(st2, { opacity: 1, duration: .5 }, l5.s + 1.1);
  tl.to(clock, { opacity: 0, duration: .5 }, l5.s);
  kw('멈춰도 괜찮아요. 다시 ' + pkT('한 걸음'), l5.s + .2, T.total);

  // ---- 18번(가족팀 · 친구팀 한 장면): 17번 끝의 엄마 아바타가 폰 화면으로 변신 ----
  const l0 = L('w18n_01'), tm0 = l5.e + .4;
  const PX = 765, PY = 110, ph = el('div', '', { position: 'absolute', left: PX + 'px', top: PY + 'px', width: '390px', height: '845px', borderRadius: '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)', opacity: 0 }); cam.appendChild(ph);
  const scr = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: '44px', overflow: 'hidden', background: '#fff' }); ph.appendChild(scr);
  const SH = {}; ['app_family_a', 'app_friend_a'].forEach((n, i) => { const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', opacity: i ? 0 : 1 }); im.src = 'stills/' + n + '.png'; scr.appendChild(im); SH[n] = im; });
  let cur = 'app_family_a';
  const PHX = 765, PHY = 110;
  tl.to(mom, { left: PHX, top: PHY, width: 390, height: 845, borderRadius: 56, duration: 1.0, ease: 'power3.inOut' }, tm0); tl.to(mom.firstChild, { opacity: 0, duration: .45 }, tm0 + .45); sfx(tm0, 'whoosh', .7);
  tl.to(ph, { opacity: 1, duration: .5 }, tm0 + .55); tl.to(mom, { opacity: 0, duration: .3 }, tm0 + 1.0); sfx(tm0 + 1.0, 'pop', .7);
  [sleepy, awake, card, bub, clock].forEach(d => tl.to(d, { opacity: 0, scale: .8, x: 160, duration: .55, ease: 'power2.in' }, tm0)); tl.to(KW, { opacity: 0, duration: .4 }, tm0);
  const X = u => PX + 14 - 7.75 + u * .968, Y = v => PY + 14 + v * .968, BX = (u0, v0, u1, v1) => [X(u0) - 8, Y(v0) - 8, X(u1) + 8, Y(v1) + 8];
  const ST = [['w18n_01', '01', '한 팀', 'app_family_a', [16, 408, 376, 726], '혼자 걷던 길<br>' + pkT('이제 팀으로 걷습니다')],
    ['w18n_02', '02', '가족팀', 'app_family_a', [16, 408, 376, 552], '엄마도 아빠도 할머니도<br>' + pkT('가족팀이 됩니다')],
    ['w18_04t', '02', '부서 달라도', 'app_family_a', [16, 408, 376, 552], '부서가 달라도<br>' + pkT('괜찮아요')],
    ['w18n_03', '03', '짝', 'app_friend_a', [16, 408, 376, 590], '친구와 짝이 되어<br>' + pkT('서로를 이끌어 줍니다')],
    ['w18n_04', '04', '한눈에', 'app_family_a', [252, 440, 284, 690], '누가 오늘 읽었는지<br>' + pkT('한눈에 보입니다'), { L: 18, hr: .5 }]];
  ST.forEach(([id, no, name, shot, box, txt, fo], i) => {
    const l = L(id), next = ST[i + 1], endT = next ? L(next[0]).s - .8 : T.total - 1.0;
    const ttl = el('div', '', { position: 'absolute', left: '60px', top: '380px', width: '620px', textAlign: 'right' }, '<div style="font:700 44px ' + F + ';color:' + CB.pk + ';letter-spacing:4px">' + no + '</div><div style="font:800 ' + (name.length > 3 ? 112 : 140) + 'px ' + F + ';color:#fff;white-space:nowrap">' + name + '</div>'); cam.appendChild(ttl);
    soft(tl, ttl, l.s - .3, .9); tl.to(ttl, { opacity: 0, y: -20, duration: .45 }, endT);
    const it = indexTag(S, '함께 걷는 길', no, name); tl.to(it, { opacity: 1, duration: .5 }, l.s - .3); tl.to(it, { opacity: 0, duration: .4 }, endT);
    if (shot !== cur) { swapShot(tl, SH[cur], SH[shot], l.s - .35); sfx(l.s - .35, 'page'); cur = shot; }
    const d = el('div', '', { position: 'absolute', left: '1240px', top: '430px', width: '640px', font: '600 50px ' + F, color: CB.sub, lineHeight: 1.45 }, txt); cam.appendChild(d);
    soft(tl, d, l.s + .1, .8, 16); tl.to(d, { opacity: 0, duration: .45 }, endT);
    focusA(tl, cam, Object.assign({ box: BX.apply(null, box), t: l.s + .1, tOut: l.e - .5, w: 8, L: 34, g: 60, fade: .6, cap: 'butt', hr: .5, ul: 4, ulw: 6 }, fo || {}));
  });
  sfx(L('w18n_04').s + .3, 'ding', .6);
};


// 2차 18번 가족팀(2차 표준, 실제 팀보기 화면에 가족 네 명)
BUILDERS.c18_family = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif', l1 = L('w18_01'), l4 = L('w18_04');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0 }, 0); sfx(0, 'swell', .7);
  const t1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '380px', textAlign: 'center' }, '<div style="font:700 46px ' + F + ';color:' + CB.pk + ';letter-spacing:6px;margin-bottom:18px">함께 걷는 길</div><div style="font:800 120px ' + F + ';color:#fff;letter-spacing:-2px">가족팀</div>'); cam.appendChild(t1);
  soft(tl, t1.children[0], l1.s - .2, 1.0); soft(tl, t1.children[1], l1.s + .5, 1.1); tl.to(t1, { opacity: 0, y: -30, duration: .7 }, l1.e + .1);
  const PX = 765, PY = 110, ph = el('div', '', { position: 'absolute', left: PX + 'px', top: PY + 'px', width: '390px', height: '845px', borderRadius: '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)', opacity: 0 }); cam.appendChild(ph);
  const scr = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: '44px', overflow: 'hidden', background: '#fff' }); ph.appendChild(scr);
  const SH = {}; ['app_mission_family', 'app_family_a'].forEach((n, i) => { const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', opacity: i ? 0 : 1 }); im.src = 'stills/' + n + '.png'; scr.appendChild(im); SH[n] = im; });
  let cur = 'app_mission_family';
  tl.fromTo(ph, { opacity: 0, y: 160 }, { opacity: 1, y: 0, duration: 1.4, ease: 'power3.out', immediateRender: false }, l1.e + .2); sfx(l1.e + .2, 'whoosh', .6);
  const X = u => PX + 14 - 7.75 + u * .968, Y = v => PY + 14 + v * .968, BX = (u0, v0, u1, v1) => [X(u0) - 8, Y(v0) - 8, X(u1) + 8, Y(v1) + 8];
  const ST = [['w18_05', '00', '들어가는 곳', [16, 588, 376, 770], '성경미션 화면 아래<br>' + pkT('우리 가족팀'), null, 'app_mission_family'],
    ['w18_02', '01', '한 팀', [16, 408, 376, 726], '엄마도 아빠도 할머니도<br>' + pkT('아이와 한 팀')],
    ['w18_03', '02', '오늘 확인', [252, 440, 284, 690], '누가 오늘 읽었는지<br>' + pkT('한눈에'), { L: 18, hr: .5 }],
    ['w18_04', '03', '부서 달라도', [16, 408, 376, 552], '엄마는 영아부 교사<br>아이는 유년부라도 ' + pkT('한 팀')]];
  ST.forEach(([id, no, name, box, txt, fo, shot], i) => {
    shot = shot || 'app_family_a';
    const l = L(id), next = ST[i + 1], endT = next ? L(next[0]).s - .8 : T.total - 1.0;
    const ttl = el('div', '', { position: 'absolute', left: '60px', top: '380px', width: '620px', textAlign: 'right' }, '<div style="font:700 44px ' + F + ';color:' + CB.pk + ';letter-spacing:4px">' + no + '</div><div style="font:800 ' + (name.length > 4 ? 100 : name.length > 3 ? 112 : 140) + 'px ' + F + ';color:#fff;white-space:nowrap">' + name + '</div>'); cam.appendChild(ttl);
    soft(tl, ttl, l.s - .3, .9); tl.to(ttl, { opacity: 0, y: -20, duration: .45 }, endT);
    const it = indexTag(S, '함께 걷는 길', no, name); tl.to(it, { opacity: 1, duration: .5 }, l.s - .3); tl.to(it, { opacity: 0, duration: .4 }, endT);
    if (shot !== cur) { swapShot(tl, SH[cur], SH[shot], L(id).s - .35); sfx(L(id).s - .35, 'page'); cur = shot; }
    const d = el('div', '', { position: 'absolute', left: '1240px', top: '430px', width: '640px', font: '600 50px ' + F, color: CB.sub, lineHeight: 1.45 }, txt); cam.appendChild(d);
    soft(tl, d, l.s + .1, .8, 16); tl.to(d, { opacity: 0, duration: .45 }, endT);
    focusA(tl, cam, Object.assign({ box: BX.apply(null, box), t: l.s + .1, tOut: l.e - .5, w: 8, L: 34, g: 60, fade: .6, cap: 'butt', hr: .5, ul: 4, ulw: 6 }, fo || {}));
  });
  sfx(L('w18_03').s + 1.2, 'ding', .6);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.04, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 2차 19번 친구팀(2차 표준) + 끝에 「가족팀 또는 친구팀, 둘 중 한 팀」 카드 정리
BUILDERS.c19_friend = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif', l1 = L('w19_01'), l4 = L('w19_04');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0 }, 0); sfx(0, 'swell', .7);
  const t1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '380px', textAlign: 'center' }, '<div style="font:700 46px ' + F + ';color:' + CB.pk + ';letter-spacing:6px;margin-bottom:18px">함께 걷는 길</div><div style="font:800 120px ' + F + ';color:#fff;letter-spacing:-2px">친구팀</div>'); cam.appendChild(t1);
  soft(tl, t1.children[0], l1.s - .2, 1.0); soft(tl, t1.children[1], l1.s + .4, 1.0); tl.to(t1, { opacity: 0, y: -30, duration: .7 }, l1.e + .1);
  const PX = 765, PY = 110, ph = el('div', '', { position: 'absolute', left: PX + 'px', top: PY + 'px', width: '390px', height: '845px', borderRadius: '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)', opacity: 0 }, '<div style="position:relative;width:100%;height:100%;border-radius:44px;overflow:hidden;background:#fff"><img src="stills/app_friend_a.png" style="width:100%;height:100%;object-fit:cover;object-position:top"></div>'); cam.appendChild(ph);
  tl.fromTo(ph, { opacity: 0, y: 160 }, { opacity: 1, y: 0, duration: 1.4, ease: 'power3.out', immediateRender: false }, l1.e + .2); sfx(l1.e + .2, 'whoosh', .6);
  const X = u => PX + 14 - 7.75 + u * .968, Y = v => PY + 14 + v * .968, BX = (u0, v0, u1, v1) => [X(u0) - 8, Y(v0) - 8, X(u1) + 8, Y(v1) + 8];
  const ST = [['w19_02', '01', '짝', [16, 408, 376, 590], '친구와 짝이 되어<br>' + pkT('서로를 이끌어 줘요')],
    ['w19_03', '02', '같은 부서', [16, 408, 376, 590], '친구팀은<br>' + pkT('같은 부서 안에서')]];
  ST.forEach(([id, no, name, box, txt], i) => {
    const l = L(id), next = ST[i + 1], endT = next ? L(next[0]).s - .8 : l4.s - .6;
    const ttl = el('div', '', { position: 'absolute', left: '60px', top: '380px', width: '620px', textAlign: 'right' }, '<div style="font:700 44px ' + F + ';color:' + CB.pk + ';letter-spacing:4px">' + no + '</div><div style="font:800 ' + (name.length > 3 ? 112 : 140) + 'px ' + F + ';color:#fff;white-space:nowrap">' + name + '</div>'); cam.appendChild(ttl);
    soft(tl, ttl, l.s - .3, .9); tl.to(ttl, { opacity: 0, y: -20, duration: .45 }, endT);
    const it = indexTag(S, '함께 걷는 길', no, name); tl.to(it, { opacity: 1, duration: .5 }, l.s - .3); tl.to(it, { opacity: 0, duration: .4 }, endT);
    const d = el('div', '', { position: 'absolute', left: '1240px', top: '430px', width: '640px', font: '600 50px ' + F, color: CB.sub, lineHeight: 1.45 }, txt); cam.appendChild(d);
    soft(tl, d, l.s + .1, .8, 16); tl.to(d, { opacity: 0, duration: .45 }, endT);
    focusA(tl, cam, { box: BX.apply(null, box), t: l.s + .1, tOut: l.e - .5, w: 8, L: 34, g: 60, fade: .6, cap: 'butt', hr: .5, ul: 4, ulw: 6 });
  });
  // w19_04: 폰을 내리고 카드 두 장 — 가족팀 또는 친구팀, 둘 중 한 팀
  tl.to(ph, { opacity: 0, scale: .92, duration: .7, ease: 'power2.in' }, l4.s - .6);
  const it3 = indexTag(S, '함께 걷는 길', '03', '둘 중 한 팀'); tl.to(it3, { opacity: 1, duration: .5 }, l4.s - .3);
  const card = (x, names, label) => { const c = el('div', '', { position: 'absolute', left: x + 'px', top: '420px', width: '520px', height: '240px', borderRadius: '36px', border: '5px solid #34d399', background: 'rgba(10,28,58,.88)', boxSizing: 'border-box', opacity: 0 }); const n = names.length, gap = 96, x0 = 260 - (n - 1) * gap / 2;
    names.forEach((nm, i) => c.appendChild(el('div', '', { position: 'absolute', left: (x0 + i * gap - 56) + 'px', top: '26px', width: '112px', height: '112px', borderRadius: '50%', overflow: 'hidden', border: '4px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7' }, '<img src="assets/' + nm + '.png" style="width:100%;height:100%">')));
    c.appendChild(el('div', '', { position: 'absolute', left: 0, width: '520px', top: '160px', textAlign: 'center', font: '800 48px ' + F, color: '#fff' }, label)); cam.appendChild(c); return c; };
  const cf = card(330, ['엄마', '유년부', '아빠'], '가족팀'), cp = card(1070, ['유년부', '친구'], '친구팀');
  const or = el('div', '', { position: 'absolute', left: '850px', top: '500px', width: '220px', textAlign: 'center', font: '800 56px ' + F, color: CB.pk, opacity: 0 }, '또는'); cam.appendChild(or);
  const cap = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '740px', textAlign: 'center', font: '700 60px ' + F, color: '#fff', opacity: 0 }, '둘 중 ' + pkT('한 팀') + '에 함께해요'); cam.appendChild(cap);
  soft(tl, cf, l4.s - .1, .8); soft(tl, or, l4.s + .5, .6, 0); soft(tl, cp, l4.s + .8, .8); soft(tl, cap, l4.s + 1.6, .8); sfx(l4.s + 1.6, 'ding', .7);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.04, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 3단계 18+19 합본(가족팀 · 친구팀, 폰 1대): 한 팀 → 가족팀 → 짝(친구팀 화면) → 한눈에
BUILDERS.c18n = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif';
  const IDS = ['w18n_01', 'w18n_02', 'w18n_03', 'w18n_04'], l0 = L(IDS[0]);
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0 }, 0); sfx(0, 'swell', .7);
  const PX = 765, PY = 110, ph = el('div', '', { position: 'absolute', left: PX + 'px', top: PY + 'px', width: '390px', height: '845px', borderRadius: '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)', opacity: 0 }); cam.appendChild(ph);
  const scr = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: '44px', overflow: 'hidden', background: '#fff' }); ph.appendChild(scr);
  const SH = {}; ['app_family_a', 'app_friend_a'].forEach((n, i) => { const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', opacity: i ? 0 : 1 }); im.src = 'stills/' + n + '.png'; scr.appendChild(im); SH[n] = im; });
  let cur = 'app_family_a';
  tl.fromTo(ph, { opacity: 0, y: 160 }, { opacity: 1, y: 0, duration: 1.4, ease: 'power3.out', immediateRender: false }, l0.s - .5); sfx(l0.s - .5, 'whoosh', .6);
  const X = u => PX + 14 - 7.75 + u * .968, Y = v => PY + 14 + v * .968, BX = (u0, v0, u1, v1) => [X(u0) - 8, Y(v0) - 8, X(u1) + 8, Y(v1) + 8];
  const ST = [['w18n_01', '01', '한 팀', 'app_family_a', [16, 408, 376, 726], '혼자 걷던 길<br>' + pkT('이제 팀으로 걷습니다')],
    ['w18n_02', '02', '가족팀', 'app_family_a', [16, 408, 376, 552], '엄마도 아빠도 할머니도<br>' + pkT('가족팀이 됩니다')],
    ['w18n_03', '03', '짝', 'app_friend_a', [16, 408, 376, 590], '친구와 짝이 되어<br>' + pkT('서로를 이끌어 줍니다')],
    ['w18n_04', '04', '한눈에', 'app_family_a', [252, 440, 284, 690], '누가 오늘 읽었는지<br>' + pkT('한눈에 보입니다'), { L: 18, hr: .5 }]];
  ST.forEach(([id, no, name, shot, box, txt, fo], i) => {
    const l = L(id), next = ST[i + 1], endT = next ? L(next[0]).s - .8 : T.total - 1.0;
    const ttl = el('div', '', { position: 'absolute', left: '60px', top: '380px', width: '620px', textAlign: 'right' }, '<div style="font:700 44px ' + F + ';color:' + CB.pk + ';letter-spacing:4px">' + no + '</div><div style="font:800 ' + (name.length > 3 ? 112 : 140) + 'px ' + F + ';color:#fff;white-space:nowrap">' + name + '</div>'); cam.appendChild(ttl);
    soft(tl, ttl, l.s - .3, .9); tl.to(ttl, { opacity: 0, y: -20, duration: .45 }, endT);
    const it = indexTag(S, '함께 걷는 길', no, name); tl.to(it, { opacity: 1, duration: .5 }, l.s - .3); tl.to(it, { opacity: 0, duration: .4 }, endT);
    if (shot !== cur) { swapShot(tl, SH[cur], SH[shot], l.s - .35); sfx(l.s - .35, 'page'); cur = shot; }
    const d = el('div', '', { position: 'absolute', left: '1240px', top: '430px', width: '640px', font: '600 50px ' + F, color: CB.sub, lineHeight: 1.45 }, txt); cam.appendChild(d);
    soft(tl, d, l.s + .1, .8, 16); tl.to(d, { opacity: 0, duration: .45 }, endT);
    focusA(tl, cam, Object.assign({ box: BX.apply(null, box), t: l.s + .1, tOut: l.e - .5, w: 8, L: 34, g: 60, fade: .6, cap: 'butt', hr: .5, ul: 4, ulw: 6 }, fo || {}));
  });
  sfx(L('w18n_04').s + .3, 'ding', .6);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.04, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};

BUILDERS.c18s = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif';
  const IDS = ['w18n_01', 'w18n_02', 'w18_04t', 'w18n_03', 'w18n_04'], l0 = L(IDS[0]);
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0 }, 0); sfx(0, 'swell', .7);
  const PX = 765, PY = 110, ph = el('div', '', { position: 'absolute', left: PX + 'px', top: PY + 'px', width: '390px', height: '845px', borderRadius: '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)', opacity: 0 }); cam.appendChild(ph);
  const scr = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: '44px', overflow: 'hidden', background: '#fff' }); ph.appendChild(scr);
  const SH = {}; ['app_family_a', 'app_friend_a'].forEach((n, i) => { const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', opacity: i ? 0 : 1 }); im.src = 'stills/' + n + '.png'; scr.appendChild(im); SH[n] = im; });
  let cur = 'app_family_a';
  // 이음: 17번 마지막 화면(그림)에서 엄마 아바타가 폰 화면으로 변신
  const plate = el('img', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', zIndex: 70, transformOrigin: '50% 50%' }); plate.src = 'stills/plate_17end.jpg'; S.appendChild(plate);
  const mom = el('div', '', { position: 'absolute', left: '1590px', top: '640px', width: '150px', height: '150px', borderRadius: '50%', overflow: 'hidden', border: '5px solid #fbfbf8', boxSizing: 'border-box', zIndex: 71 }, '<img src="assets/엄마.png" style="width:100%;height:100%">'); S.appendChild(mom);
  const tm0 = .3;
  tl.to(plate, { opacity: 0, scale: .9, x: 120, duration: .7, ease: 'power2.in' }, tm0);
  tl.to(mom, { left: PX, top: PY, width: 390, height: 845, borderRadius: 56, duration: 1.0, ease: 'power3.inOut' }, tm0); tl.to(mom.firstChild, { opacity: 0, duration: .45 }, tm0 + .45); sfx(tm0, 'whoosh', .7);
  tl.to(ph, { opacity: 1, duration: .5 }, tm0 + .55); tl.to(mom, { opacity: 0, duration: .3 }, tm0 + 1.0); sfx(tm0 + 1.0, 'pop', .7);
  const X = u => PX + 14 - 7.75 + u * .968, Y = v => PY + 14 + v * .968, BX = (u0, v0, u1, v1) => [X(u0) - 8, Y(v0) - 8, X(u1) + 8, Y(v1) + 8];
  const ST = [['w18n_01', '01', '한 팀', 'app_family_a', [16, 408, 376, 726], '혼자 걷던 길<br>' + pkT('이제 팀으로 걷습니다')],
    ['w18n_02', '02', '가족팀', 'app_family_a', [16, 408, 376, 552], '엄마도 아빠도 할머니도<br>' + pkT('가족팀이 됩니다')],
    ['w18_04t', '02', '부서 달라도', 'app_family_a', [16, 408, 376, 552], '부서가 달라도<br>' + pkT('괜찮아요')],
    ['w18n_03', '03', '짝', 'app_friend_a', [16, 408, 376, 590], '친구와 짝이 되어<br>' + pkT('서로를 이끌어 줍니다')],
    ['w18n_04', '04', '한눈에', 'app_family_a', [252, 440, 284, 690], '누가 오늘 읽었는지<br>' + pkT('한눈에 보입니다'), { L: 18, hr: .5 }]];
  ST.forEach(([id, no, name, shot, box, txt, fo], i) => {
    const l = L(id), next = ST[i + 1], endT = next ? L(next[0]).s - .8 : T.total - 1.0;
    const ttl = el('div', '', { position: 'absolute', left: '60px', top: '380px', width: '620px', textAlign: 'right' }, '<div style="font:700 44px ' + F + ';color:' + CB.pk + ';letter-spacing:4px">' + no + '</div><div style="font:800 ' + (name.length > 3 ? 112 : 140) + 'px ' + F + ';color:#fff;white-space:nowrap">' + name + '</div>'); cam.appendChild(ttl);
    soft(tl, ttl, l.s - .3, .9); tl.to(ttl, { opacity: 0, y: -20, duration: .45 }, endT);
    const it = indexTag(S, '함께 걷는 길', no, name); tl.to(it, { opacity: 1, duration: .5 }, l.s - .3); tl.to(it, { opacity: 0, duration: .4 }, endT);
    if (shot !== cur) { swapShot(tl, SH[cur], SH[shot], l.s - .35); sfx(l.s - .35, 'page'); cur = shot; }
    const d = el('div', '', { position: 'absolute', left: '1240px', top: '430px', width: '640px', font: '600 50px ' + F, color: CB.sub, lineHeight: 1.45 }, txt); cam.appendChild(d);
    soft(tl, d, l.s + .1, .8, 16); tl.to(d, { opacity: 0, duration: .45 }, endT);
    focusA(tl, cam, Object.assign({ box: BX.apply(null, box), t: l.s + .1, tOut: l.e - .5, w: 8, L: 34, g: 60, fade: .6, cap: 'butt', hr: .5, ul: 4, ulw: 6 }, fo || {}));
  });
  sfx(L('w18n_04').s + .3, 'ding', .6);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.04, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 18번 새 구성(2026-12-08): 개요(팀 두 종류) → 친구팀(같은 부서, 나 포함 2명) → 가족팀(부서 달라도) → 한눈에. 변신 방식 3가지(split · sand · burst)
function c18x(tl, T, style) {
  const S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif', PKc = CB.pk, MT = '#34d399', YL = '#ffd25a';
  const l1 = L('w18x_01'), l2 = L('w18x_02'), l3 = L('w18_04t'), l3b = L('w18x_03'), l4 = L('w18n_04');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0 }, 0); sfx(0, 'swell', .7);
  let z = 3; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647;
  const grp = () => { const d = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', opacity: 0, transformOrigin: '50% 50%' }); cam.appendChild(d); return d; };
  const AV = (p, n, x, y, r) => { const d = el('div', '', { position: 'absolute', left: (x - r) + 'px', top: (y - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: '6px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 20px 40px rgba(0,0,0,.4)' }, '<img src="assets/' + n + '.png" style="width:100%;height:100%">'); p.appendChild(d); return d; };
  const TAG = (p, t, x, y, c) => { const d = el('div', '', { position: 'absolute', left: (x - 110) + 'px', top: y + 'px', width: '220px', textAlign: 'center', padding: '8px 0', borderRadius: '30px', background: c, color: '#06261c', font: '800 30px ' + F }, t); p.appendChild(d); return d; };
  const TX = (p, t, x, y, sz, c) => { const d = el('div', '', { position: 'absolute', left: (x - 600) + 'px', top: y + 'px', width: '1200px', textAlign: 'center', font: '800 ' + sz + 'px ' + F, color: c, letterSpacing: '-2px', whiteSpace: 'nowrap' }, t); p.appendChild(d); return d; };
  const CARD = (p, x, y, w, h, t, c) => { const d = el('div', '', { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', borderRadius: '40px', border: '6px solid ' + c, background: 'rgba(255,255,255,.08)', boxSizing: 'border-box', textAlign: 'center', font: '800 84px ' + F, color: '#fff', paddingTop: (h / 2 - 60) + 'px', boxShadow: '0 0 40px ' + c + '55' }, t); p.appendChild(d); return d; };
  const confetti = (cx, cy, t, n) => { const cols = [PKc, MT, YL, '#fff', '#6aa8ff']; for (let k = 0; k < n; k++) { const an = rnd() * 6.2832, r = 160 + rnd() * 240, d = el('div', '', { position: 'absolute', left: cx + 'px', top: cy + 'px', width: '14px', height: '14px', borderRadius: rnd() > .5 ? '50%' : '3px', background: cols[k % 5], opacity: 0, zIndex: 80 }); cam.appendChild(d);
      tl.fromTo(d, { x: 0, y: 0, opacity: 1, rotation: 0 }, { x: Math.cos(an) * r, y: Math.sin(an) * r + 80, opacity: 0, rotation: rnd() * 540, duration: .9 + rnd() * .3, ease: 'power2.out', immediateRender: false }, t); } };
  // 장면 바꾸기: 같은 화면에서 모양이 변신해 다음 화면이 됨(방식 3가지)
  const swap = (a, ra, b, rb, t, kind) => {
    if (style == 'sand') {
      const n = 240, cols = [PKc, MT, YL, '#fff'], g = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', zIndex: 70 }); cam.appendChild(g);
      tl.to(a, { opacity: 0, duration: .25 }, t);
      for (let k = 0; k < n; k++) { const sx = ra[0] + rnd() * ra[2], sy = ra[1] + rnd() * ra[3], ex = rb[0] + rnd() * rb[2], ey = rb[1] + rnd() * rb[3], d = el('div', '', { position: 'absolute', left: sx + 'px', top: sy + 'px', width: '9px', height: '9px', borderRadius: '50%', background: cols[k % 4], boxShadow: '0 0 8px ' + cols[k % 4], opacity: 0 }); g.appendChild(d);
        tl.fromTo(d, { x: 0, y: 0, opacity: 0 }, { opacity: 1, duration: .1, immediateRender: false }, t + rnd() * .25); tl.to(d, { x: ex - sx, y: ey - sy, duration: .7 + rnd() * .3, ease: 'power2.inOut' }, t + rnd() * .25); tl.to(d, { opacity: 0, duration: .25 }, t + 1.0 + rnd() * .15); }
      tl.fromTo(b, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, t + .85);
    } else if (style == 'burst') {
      tl.to(a, { scale: .15, opacity: 0, duration: .35, ease: 'back.in(2.5)' }, t);
      tl.fromTo(b, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(2.8)', immediateRender: false }, t + .3); confetti(rb[0] + rb[2] / 2, rb[1] + rb[3] / 2, t + .35, 26);
    } else {
      tl.to(a, { opacity: 0, x: -260, rotation: -6, scale: .85, duration: .5, ease: 'power2.in' }, t);
      tl.fromTo(b, { opacity: 0, x: 260, rotation: 6, scale: .85 }, { opacity: 1, x: 0, rotation: 0, scale: 1, duration: .65, ease: 'power3.out', immediateRender: false }, t + .35);
      const fl = el('div', '', { position: 'absolute', left: '930px', top: '200px', width: '60px', height: '680px', background: 'linear-gradient(#fff0,#fff,#fff0)', filter: 'blur(14px)', opacity: 0, zIndex: 70 }); cam.appendChild(fl); tl.fromTo(fl, { opacity: 0 }, { opacity: .9, duration: .15, yoyo: true, repeat: 1, immediateRender: false }, t + .3);
    }
    sfx(t + .35, 'pop', .7);
  };
  const plate = el('img', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', zIndex: 75, transformOrigin: '50% 50%' }); plate.src = 'stills/plate_17end.jpg'; S.appendChild(plate);
  const cap = (t, s, e) => { const d = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '930px', textAlign: 'center', font: '700 54px ' + F, color: '#fff', opacity: 0, zIndex: 60 }, t); cam.appendChild(d); soft(tl, d, s, .6, 12); tl.to(d, { opacity: 0, duration: .35 }, e); };
  const idx = (no, name, s, e) => { const it = indexTag(S, '함께 걷는 길', no, name); tl.to(it, { opacity: 1, duration: .5 }, s); tl.to(it, { opacity: 0, duration: .4 }, e); };
  // 1. 개요
  const g1 = grp(), R1 = [740, 360, 440, 360]; const big = TX(g1, '<span style="color:' + PKc + '">팀</span>', 960, 330, 320, '#fff');
  tl.to(plate, { opacity: 0, scale: .9, duration: .6, ease: 'power2.in' }, .15); tl.fromTo(g1, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .7, ease: 'back.out(2.6)', immediateRender: false }, .5); sfx(.55, 'pop', .8);
  cap('팀은 두 가지로 만들 수 있어요. 가족팀, 친구팀.', l1.s, l2.s - .3); idx('01', '팀', l1.s - .3, l2.s - .3);
  // 2. 두 카드
  const g2 = grp(), R2 = [260, 330, 1400, 420]; const cF = CARD(g2, 260, 330, 600, 420, '가족팀', MT), cU = CARD(g2, 1060, 330, 600, 420, '친구팀', PKc);
  const ic = [AV(g2, '엄마', 460, 330, 70), AV(g2, '유년부', 660, 330, 70), AV(g2, '나', 1260, 330, 70), AV(g2, '청소년', 1460, 330, 70)]; ic.forEach(d => gsap.set(d, { opacity: 0 }));
  swap(g1, R1, g2, R2, l1.s + 1.0);
  ic.forEach((d, i) => { tl.fromTo(d, { opacity: 0, scale: .3, y: 40 }, { opacity: 1, scale: 1, y: 0, duration: .5, ease: 'back.out(3)', immediateRender: false }, l1.s + 2.4 + i * .18); sfx(l1.s + 2.5 + i * .18, 'tick', 1.6); });
  // 3. 친구팀
  const g3 = grp(), R3 = [520, 380, 880, 380]; const pa = AV(g3, '나', 600, 540, 130), pb = AV(g3, '청소년', 1320, 540, 130), ta = TAG(g3, '유년부', 600, 700, YL), tb = TAG(g3, '유년부', 1320, 700, YL);
  const jj = TX(g3, '짝!', 960, 200, 150, PKc); gsap.set(jj, { opacity: 0 });
  const stp = el('div', '', { position: 'absolute', left: '1230px', top: '260px', width: '290px', height: '290px', border: '12px solid ' + MT, borderRadius: '50%', color: MT, font: '800 72px ' + F, textAlign: 'center', paddingTop: '78px', boxSizing: 'border-box', opacity: 0, background: 'rgba(52,211,153,.12)' }, '같은<br>부서'); g3.appendChild(stp);
  swap(g2, R2, g3, R3, l2.s - .3); cap('친구팀은 같은 부서 친구와 짝이 되어 만들어요.', l2.s, l3.s - .3); idx('02', '친구팀', l2.s - .3, l3.s - .3);
  tl.to(pa, { x: 220, duration: .9, ease: 'power3.inOut' }, l2.s + 2.0); tl.to(pb, { x: -220, duration: .9, ease: 'power3.inOut' }, l2.s + 2.0); tl.to([ta, tb], { x: 0, opacity: 0, duration: .3 }, l2.s + 2.0);
  tl.fromTo(jj, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(3)', immediateRender: false }, l2.s + 2.7); sfx(l2.s + 2.8, 'ding', .7); if (style == 'burst') confetti(960, 540, l2.s + 2.8, 22);
  tl.fromTo(stp, { opacity: 0, scale: 3, rotation: -30 }, { opacity: 1, scale: 1, rotation: -14, duration: .35, ease: 'power4.in', immediateRender: false }, l2.s + 3.3); sfx(l2.s + 3.6, 'stamp', .9);
  tl.fromTo(g3, { x: 0 }, { x: 8, duration: .05, yoyo: true, repeat: 3, immediateRender: false }, l2.s + 3.62);
  // 4. 가족팀
  const g4 = grp(), R4 = [380, 360, 1160, 380]; const fa = AV(g4, '엄마', 400, 540, 130), fb = AV(g4, '유년부', 1520, 540, 130), tfa = TAG(g4, '영아부 교사', 400, 700, PKc), tfb = TAG(g4, '유년부 아이', 1520, 700, YL);
  const ring = el('div', '', { position: 'absolute', left: '400px', top: '340px', width: '1120px', height: '400px', borderRadius: '200px', border: '8px solid ' + MT, boxShadow: '0 0 50px ' + MT + '88', opacity: 0 }); g4.appendChild(ring);
  const fam = TX(g4, '한 가족!', 960, 150, 130, MT); gsap.set(fam, { opacity: 0 });
  const fc = [AV(g4, '아빠', 960, 540, 110), AV(g4, '할머니', 960, 540, 110)]; fc.forEach(d => gsap.set(d, { opacity: 0 }));
  swap(g3, R3, g4, R4, l3.s - .3); cap('가족팀은 부서가 달라도 괜찮아요.', l3.s, l3b.s - .3); cap('예를 들어 영아부 교사와 유년부 아이도 한 가족이에요.', l3b.s, l4.s - .5); idx('03', '가족팀', l3.s - .3, l4.s - .5);
  tl.fromTo(fa, { x: -500 }, { x: 0, duration: .8, ease: 'back.out(1.6)', immediateRender: false }, l3.s + .1); tl.fromTo(fb, { x: 500 }, { x: 0, duration: .8, ease: 'back.out(1.6)', immediateRender: false }, l3.s + .1);
  tl.to(fa, { x: 360, duration: .9, ease: 'power3.inOut' }, l3b.s + 1.6); tl.to(fb, { x: -360, duration: .9, ease: 'power3.inOut' }, l3b.s + 1.6); tl.to([tfa, tfb], { x: 0, opacity: 0, duration: .3 }, l3b.s + 1.6);
  tl.fromTo(ring, { opacity: 0, scaleX: .3 }, { opacity: 1, scaleX: 1, duration: .7, ease: 'power3.out', immediateRender: false }, l3b.s + 2.3); sfx(l3b.s + 2.4, 'ding', .7);
  fc.forEach((d, i) => { tl.fromTo(d, { opacity: 0, scale: .2, x: 0 }, { opacity: 1, scale: 1, x: i ? 410 : -410, duration: .6, ease: 'back.out(3)', immediateRender: false }, l3b.s + 2.9 + i * .2); sfx(l3b.s + 3.0 + i * .2, 'tick', 1.6); });
  tl.fromTo(fam, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(3)', immediateRender: false }, l3b.s + 3.2); if (style == 'burst') confetti(960, 540, l3b.s + 3.3, 26);
  // 5. 한눈에(폰 화면)
  const PX = 765, PY = 110, g5 = grp(), R5 = [PX, PY, 390, 845]; const ph = el('div', '', { position: 'absolute', left: PX + 'px', top: PY + 'px', width: '390px', height: '845px', borderRadius: '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)' }); g5.appendChild(ph);
  const scr = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: '44px', overflow: 'hidden', background: '#fff' }); ph.appendChild(scr); const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }); im.src = 'stills/app_family_a.png'; scr.appendChild(im);
  swap(g4, R4, g5, R5, l4.s - .6); cap('누가 오늘 읽었는지, 한눈에 보입니다.', l4.s, T.total - 1.0); idx('04', '한눈에', l4.s - .5, T.total - 1.0);
  const X = u => PX + 14 - 7.75 + u * .968, Y = v => PY + 14 + v * .968, BX = (u0, v0, u1, v1) => [X(u0) - 8, Y(v0) - 8, X(u1) + 8, Y(v1) + 8];
  const hz = el('div', '', { position: 'absolute', left: '60px', top: '430px', width: '620px', textAlign: 'right', font: '800 130px ' + F, color: '#fff', opacity: 0 }, '한눈에'); cam.appendChild(hz); soft(tl, hz, l4.s + .1, .7, 20); tl.to(hz, { opacity: 0, duration: .4 }, T.total - 1.0);
  focusA(tl, cam, { box: BX(252, 440, 284, 690), t: l4.s + .3, tOut: l4.e - .3, w: 8, L: 18, hr: .5, g: 60, fade: .6, cap: 'butt', ul: 4, ulw: 6 }); sfx(l4.s + .4, 'ding', .6);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
}
BUILDERS.c18x_a = (tl, T) => c18x(tl, T, 'split'); BUILDERS.c18x_b = (tl, T) => c18x(tl, T, 'sand'); BUILDERS.c18x_c = (tl, T) => c18x(tl, T, 'burst');


// 18번 재구성(2026-12-08 사용자 피드백): 천천히 · 「하나의 팀」 용어 · 안내 문장 · 서로 확인. 변신: iris(원이 퍼지며 열림) · flip(뒤집힘) · zoom(확대 통과)
function c18y(tl, T, style) {
  const S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif', PKc = CB.pk, MT = '#34d399', YL = '#ffd25a';
  const l1 = L('w18t_01'), l2 = L('w18t_02'), l3 = L('w18t_03'), l4 = L('w18t_04'), l5 = L('w18t_05'), l6 = L('w18t_06');
  const at = (l, f) => l.s + f * (l.e - l.s);
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0 }, 0); sfx(0, 'swell', .7);
  const grp = () => { const d = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', opacity: 0, transformOrigin: '50% 50%' }); cam.appendChild(d); return d; };
  const AV = (p, n, x, y, r) => { const d = el('div', '', { position: 'absolute', left: (x - r) + 'px', top: (y - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: '6px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 20px 40px rgba(0,0,0,.4)', opacity: 0 }, '<img src="assets/' + n + '.png" style="width:100%;height:100%">'); p.appendChild(d); return d; };
  const TAG = (p, t, x, y, c) => { const d = el('div', '', { position: 'absolute', left: (x - 120) + 'px', top: y + 'px', width: '240px', textAlign: 'center', padding: '8px 0', borderRadius: '30px', background: c, color: '#06261c', font: '800 32px ' + F, opacity: 0 }, t); p.appendChild(d); return d; };
  const TX = (p, t, x, y, sz, c) => { const d = el('div', '', { position: 'absolute', left: (x - 700) + 'px', top: y + 'px', width: '1400px', textAlign: 'center', font: '800 ' + sz + 'px ' + F, color: c, letterSpacing: '-2px', whiteSpace: 'nowrap', opacity: 0 }, t); p.appendChild(d); return d; };
  const CARD = (p, x, y, w, h, t, c) => { const d = el('div', '', { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', borderRadius: '40px', border: '6px solid ' + c, background: 'rgba(255,255,255,.08)', boxSizing: 'border-box', textAlign: 'center', font: '800 84px ' + F, color: '#fff', paddingTop: (h / 2 - 60) + 'px', boxShadow: '0 0 40px ' + c + '55', opacity: 0 }, t); p.appendChild(d); return d; };
  const gentle = (d, t, du = .8, y = 24) => tl.fromTo(d, { opacity: 0, y }, { opacity: 1, y: 0, duration: du, ease: 'power2.out', immediateRender: false }, t);
  // 화면 바꾸기: 천천히(1.1초) — iris: 가운데에서 원이 퍼지며 다음 화면이 열림 · flip: 뒤집힘 · zoom: 앞 화면을 통과해 들어감
  const swap = (a, b, t) => {
    if (style == 'flip') { tl.to(a, { rotationY: 90, opacity: 0, duration: .7, ease: 'power2.in', transformPerspective: 1400 }, t); tl.fromTo(b, { rotationY: -90, opacity: 0, transformPerspective: 1400 }, { rotationY: 0, opacity: 1, duration: .8, ease: 'power2.out', immediateRender: false }, t + .65); }
    else if (style == 'zoom') { tl.to(a, { scale: 1.7, opacity: 0, duration: 1.0, ease: 'power2.in' }, t); tl.fromTo(b, { scale: .6, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.0, ease: 'power2.out', immediateRender: false }, t + .5); }
    else {
      tl.set(b, { opacity: 1, clipPath: 'circle(0% at 50% 50%)' }, t); tl.to(b, { clipPath: 'circle(95% at 50% 50%)', duration: 1.2, ease: 'power2.inOut' }, t); tl.to(a, { opacity: 0, duration: .5 }, t + .9);
      const rg = el('div', '', { position: 'absolute', left: '810px', top: '390px', width: '300px', height: '300px', borderRadius: '50%', border: '6px solid ' + PKc, opacity: 0, zIndex: 70, boxShadow: '0 0 40px ' + PKc }); cam.appendChild(rg);
      tl.fromTo(rg, { opacity: .9, scale: .3 }, { opacity: 0, scale: 6, duration: 1.2, ease: 'power2.out', immediateRender: false }, t);
    }
    sfx(t, 'whoosh', .6);
  };
  const plate = el('img', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', zIndex: 75, transformOrigin: '50% 50%' }); plate.src = 'stills/plate_17end.jpg'; S.appendChild(plate);
  const cap = (t, s, e) => { const d = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '930px', textAlign: 'center', font: '700 ' + (t.length > 38 ? 46 : 54) + 'px ' + F, color: '#fff', opacity: 0, zIndex: 60 }, t); cam.appendChild(d); soft(tl, d, s, .8, 12); tl.to(d, { opacity: 0, duration: .5 }, e); };
  const idx = (no, name, s, e) => { const it = indexTag(S, '함께 걷는 길', no, name); tl.to(it, { opacity: 1, duration: .6 }, s); tl.to(it, { opacity: 0, duration: .5 }, e); };
  // 1. 안내: 「하나의 팀」
  const g1 = grp(); const t1 = TX(g1, '<span style="color:' + PKc + '">하나의</span> 팀', 960, 360, 200, '#fff'); const t1b = TX(g1, '만드는 방법', 960, 620, 80, 'rgba(255,255,255,.85)');
  tl.to(plate, { opacity: 0, scale: .94, duration: 1.0, ease: 'power2.inOut' }, .3); tl.set(g1, { opacity: 1 }, 0); gentle(t1, .9, 1.0); gentle(t1b, 1.8, .9);
  cap('이제 하나의 팀을 만드는 방법을 알려 드릴게요.', l1.s, l2.s - .4); idx('01', '하나의 팀', l1.s, l2.s - .4);
  // 2. 두 가지
  const g2 = grp(); const cF = CARD(g2, 260, 330, 600, 420, '가족팀', MT), cU = CARD(g2, 1060, 330, 600, 420, '친구팀', PKc);
  const ic = [AV(g2, '엄마', 460, 330, 70), AV(g2, '유년부', 660, 330, 70), AV(g2, '나', 1260, 330, 70), AV(g2, '청소년', 1460, 330, 70)];
  swap(g1, g2, l2.s - .5); gentle(cF, l2.s + .8, .8); gentle(cU, at(l2, .55), .8);
  ic.forEach((d, i) => tl.fromTo(d, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, at(l2, .75) + i * .22));
  cap('하나의 팀은 두 가지로 만들 수 있어요. 가족팀과 친구팀이에요.', l2.s, l3.s - .4); idx('02', '두 가지', l2.s, l3.s - .4);
  // 3. 친구팀
  const g3 = grp(); const pa = AV(g3, '나', 600, 520, 130), pb = AV(g3, '청소년', 1320, 520, 130), ta = TAG(g3, '유년부', 600, 680, YL), tb = TAG(g3, '유년부', 1320, 680, YL);
  const ttl3 = TX(g3, '친구팀', 960, 130, 110, PKc); const jj = TX(g3, '둘이서 하나의 팀', 960, 760, 76, MT);
  const stp = el('div', '', { position: 'absolute', left: '1240px', top: '230px', width: '270px', height: '270px', border: '12px solid ' + MT, borderRadius: '50%', color: MT, font: '800 66px ' + F, textAlign: 'center', paddingTop: '70px', boxSizing: 'border-box', opacity: 0, background: 'rgba(52,211,153,.12)' }, '같은<br>부서'); g3.appendChild(stp);
  const rg3 = el('div', '', { position: 'absolute', left: '620px', top: '330px', width: '680px', height: '380px', borderRadius: '190px', border: '8px solid ' + MT, boxShadow: '0 0 50px ' + MT + '88', opacity: 0 }); g3.appendChild(rg3);
  swap(g2, g3, l3.s - .5); gentle(ttl3, l3.s + .6, .9);
  [pa, pb].forEach((d, i) => gentle(d, at(l3, .3) + i * .4, .9, 30)); [ta, tb].forEach((d, i) => gentle(d, at(l3, .3) + .6 + i * .4, .7, 10));
  tl.fromTo(stp, { opacity: 0, scale: 2.2, rotation: -30 }, { opacity: 1, scale: 1, rotation: -14, duration: .5, ease: 'power3.in', immediateRender: false }, at(l3, .52)); sfx(at(l3, .52) + .45, 'stamp', .9);
  tl.to(pa, { x: 220, duration: 1.0, ease: 'power2.inOut' }, at(l3, .72)); tl.to(pb, { x: -220, duration: 1.0, ease: 'power2.inOut' }, at(l3, .72)); tl.to([ta, tb], { opacity: 0, duration: .4 }, at(l3, .72));
  tl.fromTo(rg3, { opacity: 0, scaleX: .4 }, { opacity: 1, scaleX: 1, duration: .8, ease: 'power2.out', immediateRender: false }, at(l3, .8)); gentle(jj, at(l3, .86), .8, 10); sfx(at(l3, .84), 'ding', .7);
  cap('먼저 친구팀이에요. 같은 부서 친구와 짝이 되어, 둘이서 하나의 팀을 만들어요.', l3.s, l4.s - .4); idx('03', '친구팀', l3.s, l4.s - .4);
  // 4. 가족팀
  const g4 = grp(); const ttl4 = TX(g4, '가족팀', 960, 130, 110, MT); const fa = AV(g4, '엄마', 420, 520, 130), fb = AV(g4, '유년부', 1500, 520, 130), tfa = TAG(g4, '영아부 교사', 420, 680, PKc), tfb = TAG(g4, '유년부 아이', 1500, 680, YL);
  const ok = TX(g4, '부서가 달라도 괜찮아요', 960, 770, 70, '#fff');
  const ring = el('div', '', { position: 'absolute', left: '400px', top: '340px', width: '1120px', height: '400px', borderRadius: '200px', border: '8px solid ' + MT, boxShadow: '0 0 50px ' + MT + '88', opacity: 0 }); g4.appendChild(ring);
  const fam = TX(g4, '한 가족팀!', 960, 150, 120, MT); const fc = [AV(g4, '아빠', 960, 520, 110), AV(g4, '할머니', 960, 520, 110)];
  swap(g3, g4, l4.s - .5); gentle(ttl4, l4.s + .6, .9);
  tl.fromTo(fa, { opacity: 0, x: -300 }, { opacity: 1, x: 0, duration: 1.0, ease: 'power2.out', immediateRender: false }, at(l4, .45)); tl.fromTo(fb, { opacity: 0, x: 300 }, { opacity: 1, x: 0, duration: 1.0, ease: 'power2.out', immediateRender: false }, at(l4, .45));
  [tfa, tfb].forEach((d, i) => gentle(d, at(l4, .45) + 1.0, .7, 10)); gentle(ok, at(l4, .72), .9, 10);
  cap('다음은 가족팀이에요. 가족팀은 부서가 달라도 괜찮아요.', l4.s, l5.s - .4); idx('04', '가족팀', l4.s, l5.e + 1.0);
  tl.to(ok, { opacity: 0, duration: .5 }, l5.s - .2);
  tl.to(fa, { x: 360, duration: 1.0, ease: 'power2.inOut' }, at(l5, .5)); tl.to(fb, { x: -360, duration: 1.0, ease: 'power2.inOut' }, at(l5, .5)); tl.to([tfa, tfb], { opacity: 0, duration: .4 }, at(l5, .5));
  tl.fromTo(ring, { opacity: 0, scaleX: .4 }, { opacity: 1, scaleX: 1, duration: .9, ease: 'power2.out', immediateRender: false }, at(l5, .72)); sfx(at(l5, .75), 'ding', .7);
  fc.forEach((d, i) => { tl.fromTo(d, { opacity: 0, scale: .4, x: 0 }, { opacity: 1, scale: 1, x: i ? 410 : -410, duration: .8, ease: 'back.out(1.8)', immediateRender: false }, l5.e + .3 + i * .3); sfx(l5.e + .4 + i * .3, 'tick', 1.6); });
  gentle(fam, l5.e + .5, .9, 10);
  cap('예를 들어, 영아부 교사와 유년부 아이도 한 가족팀이 될 수 있어요.', l5.s, l6.s - .6);
  // 5. 서로 확인(폰 화면)
  const PX = 765, PY = 110, g5 = grp(); const ph = el('div', '', { position: 'absolute', left: PX + 'px', top: PY + 'px', width: '390px', height: '845px', borderRadius: '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)' }); g5.appendChild(ph);
  const scr = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: '44px', overflow: 'hidden', background: '#fff' }); ph.appendChild(scr); const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }); im.src = 'stills/app_family_a.png'; scr.appendChild(im);
  const hz = el('div', '', { position: 'absolute', left: '60px', top: '380px', width: '640px', textAlign: 'right', opacity: 0 }, '<div style="font:800 120px ' + F + ';color:#fff;line-height:1.1">서로 확인</div><div style="font:600 46px ' + F + ';color:' + MT + ';margin-top:14px">읽었는지 · 아직인지</div>'); g5.appendChild(hz);
  swap(g4, g5, l6.s - .6); gentle(hz, l6.s + .5, 1.0, 20);
  const X = u => PX + 14 - 7.75 + u * .968, Y = v => PY + 14 + v * .968, BX = (u0, v0, u1, v1) => [X(u0) - 8, Y(v0) - 8, X(u1) + 8, Y(v1) + 8];
  focusA(tl, cam, { box: BX(16, 440, 376, 690), t: at(l6, .45), tOut: l6.e - .3, w: 8, L: 34, g: 60, fade: .6, cap: 'butt', hr: .5, ul: 4, ulw: 6 }); sfx(at(l6, .45), 'ding', .6);
  cap('이렇게 만든 하나의 팀 안에서는, 서로 오늘 읽었는지 아직 안 읽었는지 확인할 수 있어요.', l6.s, T.total - 1.0); idx('05', '서로 확인', l6.s - .4, T.total - 1.0);
  tl.to(hz, { opacity: 0, duration: .5 }, T.total - 1.2);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.02, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
}
BUILDERS.c18y_a = (tl, T) => c18y(tl, T, 'iris'); BUILDERS.c18y_b = (tl, T) => c18y(tl, T, 'flip'); BUILDERS.c18y_c = (tl, T) => c18y(tl, T, 'zoom');


// 18번 확정 대응표(2026-12-08): 문장마다 화면 하나, 앞 화면이 완전히 사라진 뒤 다음 화면(겹침 없음), 단어 순간에 그림이 나옴
BUILDERS.c18z = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif', PKc = CB.pk, MT = '#34d399', YL = '#ffd25a';
  const l1 = L('w18u_01'), l2 = L('w18u_02'), l3 = L('w18t_03'), l4 = L('w18t_04'), l5 = L('w18t_05'), l6 = L('w18u_06');
  const at = (l, f) => l.s + f * (l.e - l.s);
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0 }, 0); sfx(0, 'swell', .7);
  const grp = (l, last) => { const d = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', opacity: 0 }); cam.appendChild(d); tl.fromTo(d, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, l.s - .1); if (!last) tl.to(d, { opacity: 0, duration: .5 }, l.e + .2); return d; };
  const hid = d => { d.style.opacity = 0; return d; };
  const gentle = (d, t, du = .8, y = 24) => tl.fromTo(d, { opacity: 0, y }, { opacity: 1, y: 0, duration: du, ease: 'power2.out', immediateRender: false }, t);
  const AV = (p, n, x, y, r) => hid(p.appendChild(el('div', '', { position: 'absolute', left: (x - r) + 'px', top: (y - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: '6px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 20px 40px rgba(0,0,0,.4)' }, '<img src="assets/' + n + '.png" style="width:100%;height:100%">')));
  const TAG = (p, t, x, y, c) => hid(p.appendChild(el('div', '', { position: 'absolute', left: (x - 120) + 'px', top: y + 'px', width: '240px', textAlign: 'center', padding: '8px 0', borderRadius: '30px', background: c, color: '#06261c', font: '800 32px ' + F }, t)));
  const TX = (p, t, x, y, sz, c, al = 'center', w = 1400) => hid(p.appendChild(el('div', '', { position: 'absolute', left: (al == 'center' ? x - w / 2 : x) + 'px', top: y + 'px', width: w + 'px', textAlign: al, font: '800 ' + sz + 'px ' + F, color: c, letterSpacing: '-2px', whiteSpace: 'nowrap' }, t)));
  const CARD = (p, x, y, w, h, c) => { const d = hid(p.appendChild(el('div', '', { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', borderRadius: '40px', border: '6px solid ' + c, background: 'rgba(255,255,255,.08)', boxSizing: 'border-box', textAlign: 'center', font: '800 84px ' + F, color: '#fff', paddingTop: (h / 2 - 60) + 'px', boxShadow: '0 0 40px ' + c + '55' }))); return d; };
  const PX = 1200, PY = 110, X = u => PX + 14 - 7.75 + u * .968, Y = v => PY + 14 + v * .968, BX = (u0, v0, u1, v1) => [X(u0) - 8, Y(v0) - 8, X(u1) + 8, Y(v1) + 8];
  const PH = (p, shot) => { const ph = hid(p.appendChild(el('div', '', { position: 'absolute', left: PX + 'px', top: PY + 'px', width: '390px', height: '845px', borderRadius: '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)' }))); const scr = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: '44px', overflow: 'hidden', background: '#fff' }); ph.appendChild(scr); const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }); im.src = 'stills/' + shot + '.png'; scr.appendChild(im); return ph; };
  const TTL = (p, no, name, c) => hid(p.appendChild(el('div', '', { position: 'absolute', left: '60px', top: '350px', width: '780px', textAlign: 'right' }, '<div style="font:700 44px ' + F + ';color:' + c + ';letter-spacing:4px">' + no + '</div><div style="font:800 130px ' + F + ';color:#fff;white-space:nowrap">' + name + '</div>')));
  const cap = () => {};   // 자막 없음(2026-12-08 사용자)
  const pk = t => '<span style="color:' + PKc + '">' + t + '</span>';
  // ① 안내
  { const g = grp(l1); const a = TX(g, pk('하나의') + ' 팀', 960, 360, 200, '#fff'), b = TX(g, '소개', 960, 620, 80, 'rgba(255,255,255,.85)'); gentle(a, at(l1, .3), 1.0); gentle(b, at(l1, .65), .9); cap('', l1); }
  // ② 두 가지
  { const g = grp(l2); const t = TX(g, pk('하나의') + ' 팀', 960, 120, 110, '#fff'), cF = CARD(g, 260, 330, 600, 420, PKc), cU = CARD(g, 1060, 330, 600, 420, MT);
    const nF = TX(g, '친구팀', 560, 480, 84, '#fff', 'center', 600), nU = TX(g, '가족팀', 1360, 480, 84, '#fff', 'center', 600), ic = [AV(g, '나', 460, 330, 70), AV(g, '청소년', 660, 330, 70), AV(g, '엄마', 1260, 330, 70), AV(g, '유년부', 1460, 330, 70)];
    gentle(t, l2.s + .1, .7); gentle(cF, at(l2, .25), .7); gentle(cU, at(l2, .3), .7); gentle(nF, at(l2, .6), .6, 10); ic.slice(0, 2).forEach((d, i) => tl.fromTo(d, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, at(l2, .62) + i * .2)); gentle(nU, at(l2, .8), .6, 10); ic.slice(2).forEach((d, i) => tl.fromTo(d, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, at(l2, .82) + i * .2)); sfx(at(l2, .62), 'tick', 1.6); sfx(at(l2, .82), 'tick', 1.6); cap('하나의 팀은 두 가지로 만들 수 있어요. 가족팀과 친구팀이에요.', l2); }
  // ③ 친구팀
  { const g = grp(l3); const ti = TTL(g, '02', '친구팀', PKc), ph = PH(g, 'app_friend_a'), a = AV(g, '나', 440, 750, 100), b = AV(g, '청소년', 700, 750, 100);
    const stp = hid(g.appendChild(el('div', '', { position: 'absolute', left: '860px', top: '70px', width: '250px', height: '250px', border: '12px solid ' + MT, borderRadius: '50%', color: MT, font: '800 60px ' + F, textAlign: 'center', paddingTop: '64px', boxSizing: 'border-box', background: 'rgba(52,211,153,.12)' }, '같은<br>부서')));
    const ring = hid(g.appendChild(el('div', '', { position: 'absolute', left: '300px', top: '600px', width: '540px', height: '300px', borderRadius: '150px', border: '8px solid ' + MT, boxShadow: '0 0 40px ' + MT + '88' })));
    gentle(ti, l3.s + .3, .8); gentle(ph, l3.s + .5, .9, 30);
    focusA(tl, cam, { box: BX(16, 408, 376, 590), t: at(l3, .45), tOut: l3.e - .1, w: 8, L: 34, g: 60, fade: .6, cap: 'butt', hr: .5, ul: 4, ulw: 6 });
    tl.fromTo(stp, { opacity: 0, scale: 2.2, rotation: -30 }, { opacity: 1, scale: 1, rotation: -14, duration: .5, ease: 'power3.in', immediateRender: false }, at(l3, .5)); sfx(at(l3, .5) + .45, 'stamp', .9);
    [a, b].forEach((d, i) => tl.fromTo(d, { opacity: 0, scale: .6, y: 30 }, { opacity: 1, scale: 1, y: 0, duration: .7, ease: 'back.out(1.8)', immediateRender: false }, at(l3, .72) + i * .2)); sfx(at(l3, .74), 'tick', 1.6);
    [TAG(g, '유년부', 440, 905, YL), TAG(g, '유년부', 700, 905, YL)].forEach((d, i) => gentle(d, at(l3, .72) + .5 + i * .2, .6, 10));
    tl.fromTo(ring, { opacity: 0, scaleX: .4 }, { opacity: 1, scaleX: 1, duration: .8, ease: 'power2.out', immediateRender: false }, at(l3, .88)); sfx(at(l3, .9), 'ding', .7); cap('먼저 친구팀이에요. 같은 부서 친구와 짝이 되어, 둘이서 하나의 팀을 만들어요.', l3); }
  // ④ 가족팀
  { const g = grp(l4); const ti = TTL(g, '03', '가족팀', MT), ph = PH(g, 'app_family_a'); const t1 = TX(g, '부서가 달라도', 60, 600, 64, '#fff', 'right', 780), t2 = TX(g, '괜찮아요', 60, 690, 64, MT, 'right', 780);
    gentle(ti, l4.s + .3, .8); gentle(ph, l4.s + .5, .9, 30);
    focusA(tl, cam, { box: BX(16, 408, 376, 552), t: at(l4, .5), tOut: l4.e - .1, w: 8, L: 34, g: 60, fade: .6, cap: 'butt', hr: .5, ul: 4, ulw: 6 });
    gentle(t1, at(l4, .62), .7, 10); gentle(t2, at(l4, .8), .7, 10); cap('다음은 가족팀이에요. 가족팀은 부서가 달라도 괜찮아요.', l4); }
  // ⑤ 예: 영아부 교사 + 유년부 아이
  { const g = grp(l5); const ph = PH(g, 'app_family_a'), fa = AV(g, '엄마', 330, 430, 130), fb = AV(g, '유년부', 640, 430, 130), tfa = TAG(g, '영아부 교사', 330, 590, PKc), tfb = TAG(g, '유년부 아이', 640, 590, YL);
    const ring = hid(g.appendChild(el('div', '', { position: 'absolute', left: '130px', top: '250px', width: '700px', height: '420px', borderRadius: '210px', border: '8px solid ' + MT, boxShadow: '0 0 50px ' + MT + '88' }))); const fam = TX(g, '한 가족팀!', 480, 130, 100, MT, 'center', 700);
    gentle(ph, l5.s + .3, .9, 30); tl.fromTo(fa, { opacity: 0, x: -200 }, { opacity: 1, x: 0, duration: .9, ease: 'power2.out', immediateRender: false }, at(l5, .3)); gentle(tfa, at(l5, .3) + .6, .6, 10);
    tl.fromTo(fb, { opacity: 0, x: 200 }, { opacity: 1, x: 0, duration: .9, ease: 'power2.out', immediateRender: false }, at(l5, .55)); gentle(tfb, at(l5, .55) + .6, .6, 10);
    tl.fromTo(ring, { opacity: 0, scaleX: .4 }, { opacity: 1, scaleX: 1, duration: .9, ease: 'power2.out', immediateRender: false }, at(l5, .78)); gentle(fam, at(l5, .85), .7, 10); sfx(at(l5, .8), 'ding', .7);
    cap('예를 들어, 영아부 교사와 유년부 아이도 한 가족팀이 될 수 있어요.', l5); }
  // ⑥ 서로 확인
  { const g = grp(l6, true); const ti = TTL(g, '04', '하나의 팀', PKc), ti2 = TTL(g, '04', '서로 확인', PKc), ph = PH(g, 'app_family_a'); const r1 = TX(g, '읽었어요 ✓', 60, 600, 64, MT, 'right', 780), r2 = TX(g, '아직이에요', 60, 600, 64, 'rgba(255,255,255,.85)', 'right', 780), r3 = TX(g, '읽었는지 · 아직인지', 60, 600, 54, MT, 'right', 780);
    gentle(ti, l6.s + .2, .8); gentle(ph, l6.s + .4, .9, 30);
    focusA(tl, cam, { box: BX(252, 440, 284, 690), t: at(l6, .45), tOut: l6.e - .2, w: 8, L: 18, g: 60, fade: .6, cap: 'butt', hr: .5, ul: 4, ulw: 6 });
    gentle(r1, at(l6, .5), .6, 10); tl.to(r1, { opacity: 0, duration: .4 }, at(l6, .66)); gentle(r2, at(l6, .7), .6, 10); tl.to(r2, { opacity: 0, duration: .4 }, at(l6, .86));
    tl.to(ti, { opacity: 0, duration: .4 }, at(l6, .82)); gentle(ti2, at(l6, .86), .6, 10); gentle(r3, at(l6, .88), .6, 10); sfx(at(l6, .86), 'ding', .7);
    cap('이렇게 만든 하나의 팀 안에서는, 서로 오늘 읽었는지 아직 안 읽었는지 확인할 수 있어요.', l6); tl.to(g, { opacity: 0, duration: 1.0 }, T.total - 1.0); }
  tl.fromTo(cam, { scale: 1 }, { scale: 1.02, duration: T.total, ease: 'none', immediateRender: false }, 0);
 
};


// 18번 인포그래픽판(2026-12-08): 폰 화면 없이 개념 그림 · 나레이션 그대로 · 변신 3가지(morph 도형 변신 · draw 선 그리기 · flip 타일 뒤집기)
function c18i(tl, T, style) {
  const S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif', PKc = CB.pk, MT = '#34d399', YL = '#ffd25a', BL = '#6aa8ff', OR = '#fb923c', PU = '#c084fc';
  const l1 = L('w18u_01'), l2 = L('w18u_02'), l3 = L('w18t_03'), l4 = L('w18t_04'), l5 = L('w18t_05'), l6 = L('w18u_06');
  const at = (l, f) => l.s + f * (l.e - l.s);
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0 }, 0); sfx(0, 'swell', .7);
  const grp = (l, last) => { const d = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', opacity: 0 }); cam.appendChild(d);
    tl.set(d, { transformPerspective: 1200 }, 0);
    if (style == 'flip') tl.fromTo(d, { opacity: 0, rotationY: -80 }, { opacity: 1, rotationY: 0, duration: .7, ease: 'power2.out', immediateRender: false }, l.s - .1);
    else if (style == 'morph') tl.fromTo(d, { opacity: 0, scale: .9 }, { opacity: 1, scale: 1, duration: .6, ease: 'power2.out', immediateRender: false }, l.s - .1);
    else tl.fromTo(d, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, l.s - .1);
    if (!last) { if (style == 'flip') tl.to(d, { opacity: 0, rotationY: 80, duration: .5, ease: 'power2.in' }, l.e + .2); else if (style == 'morph') tl.to(d, { opacity: 0, scale: .6, duration: .5, ease: 'power2.in' }, l.e + .2); else tl.to(d, { opacity: 0, duration: .5 }, l.e + .2); }
    return d; };
  const hid = d => { d.style.opacity = 0; return d; };
  // 등장: 방식별 변신
  const pop = (d, t, kind) => {
    if (style == 'flip') tl.fromTo(d, { opacity: 0, rotationY: -90, transformPerspective: 900 }, { opacity: 1, rotationY: 0, duration: .7, ease: 'power2.out', immediateRender: false }, t);
    else if (style == 'draw') { if (kind == 'box') tl.fromTo(d, { opacity: 1, clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: .8, ease: 'power2.out', immediateRender: false }, t); else tl.fromTo(d, { opacity: 0, scale: .85 }, { opacity: 1, scale: 1, duration: .6, ease: 'power2.out', immediateRender: false }, t); }
    else tl.fromTo(d, { opacity: 0, scale: .2, rotation: -25 }, { opacity: 1, scale: 1, rotation: 0, duration: .8, ease: 'back.out(1.8)', immediateRender: false }, t);
  };
  const AV = (p, n, x, y, r) => hid(p.appendChild(el('div', '', { position: 'absolute', left: (x - r) + 'px', top: (y - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: '6px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 16px 36px rgba(0,0,0,.45)' }, '<img src="assets/' + n + '.png" style="width:100%;height:100%">')));
  const PILL = (p, t, x, y, c) => hid(p.appendChild(el('div', '', { position: 'absolute', left: (x - 100) + 'px', top: y + 'px', width: '200px', textAlign: 'center', padding: '6px 0', borderRadius: '28px', background: c, color: '#06261c', font: '800 30px ' + F }, t)));
  const TX = (p, t, x, y, sz, c, w = 1400) => hid(p.appendChild(el('div', '', { position: 'absolute', left: (x - w / 2) + 'px', top: y + 'px', width: w + 'px', textAlign: 'center', font: '800 ' + sz + 'px ' + F, color: c, letterSpacing: '-2px', whiteSpace: 'nowrap' }, t)));
  const BOX = (p, x, y, w, h, c) => hid(p.appendChild(el('div', '', { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', borderRadius: '44px', border: '6px solid ' + c, background: 'rgba(255,255,255,.07)', boxSizing: 'border-box', boxShadow: '0 0 40px ' + c + '55' })));
  const SV = p => { const d = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }, '<svg width="1920" height="1080" style="position:absolute;left:0;top:0;overflow:visible"></svg>'); p.appendChild(d); return d.firstChild; };
  const mk = (svg, tag, attrs) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.keys(attrs).forEach(k => e.setAttribute(k, attrs[k])); svg.appendChild(e); return e; };
  // 선 · 테두리: draw 는 그려지고, 나머지는 번쩍 나타나며 퍼짐
  const line = (svg, x1, y1, x2, y2, c, t, w = 8) => { const e = mk(svg, 'line', { x1, y1, x2, y2, stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', opacity: 0 }); const len = Math.hypot(x2 - x1, y2 - y1); e.setAttribute('stroke-dasharray', len); e.setAttribute('stroke-dashoffset', len);
    tl.set(e, { opacity: 1 }, t); tl.to(e, { attr: { 'stroke-dashoffset': 0 }, duration: style == 'draw' ? 1.0 : .6, ease: 'power2.inOut' }, t);
    if (style == 'draw') { const dot = mk(svg, 'circle', { r: 11, fill: '#fff', cx: x1, cy: y1, opacity: 0 }); tl.set(dot, { opacity: 1 }, t); tl.to(dot, { attr: { cx: x2, cy: y2 }, duration: 1.0, ease: 'power2.inOut' }, t); tl.to(dot, { opacity: 0, duration: .2 }, t + 1.0); } return e; };
  const ring = (svg, cx, cy, rx, ry, c, t, rect) => { const e = rect ? mk(svg, 'rect', { x: cx - rx, y: cy - ry, width: 2 * rx, height: 2 * ry, rx: Math.min(rx, ry), fill: c + '14', stroke: c, 'stroke-width': 8, opacity: 0 }) : mk(svg, 'ellipse', { cx, cy, rx, ry, fill: c + '14', stroke: c, 'stroke-width': 8, opacity: 0 });
    const len = rect ? 2 * (2 * rx + 2 * ry) : 2 * Math.PI * Math.max(rx, ry); if (style == 'draw') { e.setAttribute('stroke-dasharray', len); e.setAttribute('stroke-dashoffset', len); tl.set(e, { opacity: 1 }, t); tl.to(e, { attr: { 'stroke-dashoffset': 0 }, duration: 1.2, ease: 'power2.inOut' }, t); }
    else if (style == 'flip') tl.fromTo(e, { opacity: 0, rotationX: 90, transformOrigin: cx + 'px ' + cy + 'px' }, { opacity: 1, rotationX: 0, duration: .8, ease: 'power2.out', immediateRender: false }, t);
    else tl.fromTo(e, { opacity: 0, scale: .3, transformOrigin: cx + 'px ' + cy + 'px' }, { opacity: 1, scale: 1, duration: .9, ease: 'back.out(1.6)', immediateRender: false }, t); return e; };
  const pk = t => '<span style="color:' + PKc + '">' + t + '</span>';
  // ① 하나의 팀
  { const g = grp(l1); const sv = SV(g); const tx = TX(g, pk('하나의') + ' 팀', 960, 140, 150, '#fff'); const av = [AV(g, '엄마', 960, 440, 75), AV(g, '나', 1190, 640, 75), AV(g, '할머니', 960, 840, 75), AV(g, '청소년', 730, 640, 75)];
    pop(tx, l1.s + .1, 'box'); ring(sv, 960, 640, 230, 230, PKc, at(l1, .35)); av.forEach((d, i) => pop(d, at(l1, .5) + i * .15, 'node')); sfx(at(l1, .5), 'tick', 1.6); }
  // ② 두 가지: 친구팀 · 가족팀
  { const g = grp(l2); const sv = SV(g); const t = TX(g, pk('하나의') + ' 팀', 960, 90, 100, '#fff');
    const bF = BOX(g, 240, 280, 620, 560, PKc), bU = BOX(g, 1060, 280, 620, 560, MT), nF = TX(g, '친구팀', 550, 310, 84, '#fff', 560), nU = TX(g, '가족팀', 1370, 310, 84, '#fff', 560);
    const f = [AV(g, '나', 460, 560, 90), AV(g, '청소년', 640, 560, 90)], u = [AV(g, '엄마', 1170, 540, 70), AV(g, '유년부', 1320, 540, 70), AV(g, '아빠', 1470, 540, 70), AV(g, '할머니', 1245, 700, 70), AV(g, '나', 1395, 700, 70)];
    pop(t, l2.s + .05, 'box'); pop(bF, at(l2, .2), 'box'); pop(bU, at(l2, .25), 'box'); pop(nF, at(l2, .52), 'box'); f.forEach((d, i) => pop(d, at(l2, .56) + i * .12, 'node')); line(sv, 490, 560, 610, 560, PKc, at(l2, .66), 8);
    pop(nU, at(l2, .78), 'box'); u.forEach((d, i) => pop(d, at(l2, .82) + i * .08, 'node')); sfx(at(l2, .56), 'tick', 1.6); sfx(at(l2, .8), 'tick', 1.6); }
  // ③ 친구팀: 같은 부서 + 짝
  { const g = grp(l3); const sv = SV(g); const t = TX(g, '친구팀', 960, 100, 110, PKc); const a = AV(g, '나', 640, 520, 140), b = AV(g, '청소년', 1280, 520, 140), pa = PILL(g, '유년부', 640, 690, YL), pb = PILL(g, '유년부', 1280, 690, YL);
    const badge = TX(g, '같은 부서', 960, 800, 74, MT, 800), two = TX(g, '둘이서 하나의 팀', 960, 880, 56, '#fff', 900);
    pop(t, l3.s + .15, 'box'); pop(a, at(l3, .22), 'node'); pop(b, at(l3, .3), 'node'); pop(pa, at(l3, .46), 'node'); pop(pb, at(l3, .5), 'node'); pop(badge, at(l3, .54), 'box'); sfx(at(l3, .54), 'stamp', .8);
    line(sv, 790, 520, 1130, 520, PKc, at(l3, .66), 10); ring(sv, 960, 520, 520, 210, MT, at(l3, .78), true); pop(two, at(l3, .84), 'box'); sfx(at(l3, .84), 'ding', .7); }
  // ④ 가족팀: 부서가 달라도
  { const g = grp(l4); const sv = SV(g); const t = TX(g, '가족팀', 960, 100, 110, MT); const xs = [440, 800, 1160, 1520];
    const av = [AV(g, '엄마', xs[0], 500, 110), AV(g, '유년부', xs[1], 500, 110), AV(g, '아빠', xs[2], 500, 110), AV(g, '할머니', xs[3], 500, 110)];
    const pl = [PILL(g, '영아부', xs[0], 640, BL), PILL(g, '유년부', xs[1], 640, YL), PILL(g, '청년부', xs[2], 640, OR), PILL(g, '장년부', xs[3], 640, PU)]; const ok = TX(g, '부서가 달라도 괜찮아요', 960, 800, 80, '#fff', 1500);
    pop(t, l4.s + .15, 'box'); av.forEach((d, i) => pop(d, at(l4, .22) + i * .1, 'node')); pl.forEach((d, i) => pop(d, at(l4, .5) + i * .1, 'node')); pop(ok, at(l4, .7), 'box'); sfx(at(l4, .5), 'tick', 1.6);
    ring(sv, 960, 560, 780, 230, MT, at(l4, .62), true); }
  // ⑤ 예: 영아부 교사 + 유년부 아이
  { const g = grp(l5); const sv = SV(g); const t = TX(g, '예를 들어', 960, 90, 90, '#fff'); const a = AV(g, '엄마', 640, 500, 140), b = AV(g, '유년부', 1280, 500, 140), pa = PILL(g, '영아부 교사', 640, 670, BL), pb = PILL(g, '유년부 아이', 1280, 670, YL); const fam = TX(g, '한 가족팀', 960, 790, 100, MT);
    pop(t, l5.s + .1, 'box'); pop(a, at(l5, .26), 'node'); pop(pa, at(l5, .3), 'node'); pop(b, at(l5, .52), 'node'); pop(pb, at(l5, .56), 'node'); line(sv, 790, 500, 1130, 500, MT, at(l5, .72), 10); ring(sv, 960, 500, 520, 200, MT, at(l5, .78), true); pop(fam, at(l5, .84), 'box'); sfx(at(l5, .8), 'ding', .7); }
  // ⑥ 서로 확인
  { const g = grp(l6, true); const sv = SV(g); const t = TX(g, '하나의 팀', 960, 90, 100, '#fff'); const pos = [[760, 470], [1160, 470], [760, 700], [1160, 700]], nm = ['엄마', '유년부', '아빠', '할머니'];
    const av = pos.map((p, i) => AV(g, nm[i], p[0], p[1], 90)); const mkc = (x, y, ok) => hid(g.appendChild(el('div', '', { position: 'absolute', left: (x + 40) + 'px', top: (y - 130) + 'px', width: '78px', height: '78px', borderRadius: '50%', background: ok ? MT : 'rgba(255,255,255,.1)', border: ok ? 'none' : '5px dashed rgba(255,255,255,.55)', color: '#06261c', font: '900 46px ' + F, textAlign: 'center', lineHeight: '78px' }, ok ? '✓' : '')));
    const ck = [mkc(760, 470, true), mkc(1160, 470, false), mkc(760, 700, false), mkc(1160, 700, true)]; const lab = TX(g, '서로 확인', 960, 880, 84, MT);
    pop(t, l6.s + .15, 'box'); ring(sv, 960, 585, 340, 270, PKc, at(l6, .2), true); av.forEach((d, i) => pop(d, at(l6, .26) + i * .1, 'node'));
    line(sv, 850, 470, 1070, 470, '#fff', at(l6, .5), 6); line(sv, 760, 570, 760, 600, '#fff', at(l6, .5), 6); line(sv, 1160, 570, 1160, 600, '#fff', at(l6, .5), 6); line(sv, 850, 700, 1070, 700, '#fff', at(l6, .52), 6);
    pop(ck[0], at(l6, .6), 'node'); pop(ck[3], at(l6, .66), 'node'); pop(ck[1], at(l6, .78), 'node'); pop(ck[2], at(l6, .82), 'node'); pop(lab, at(l6, .84), 'box'); sfx(at(l6, .6), 'ding', .6); sfx(at(l6, .66), 'ding', .6); tl.to(g, { opacity: 0, duration: 1.0 }, T.total - 1.0); }
  tl.fromTo(cam, { scale: 1 }, { scale: 1.02, duration: T.total, ease: 'none', immediateRender: false }, 0);
}
BUILDERS.c18i_a = (tl, T) => c18i(tl, T, 'morph'); BUILDERS.c18i_b = (tl, T) => c18i(tl, T, 'draw'); BUILDERS.c18i_c = (tl, T) => c18i(tl, T, 'flip');


// 18번 ② 장면 디자인 기준판(2026-12-08): 유리 카드 · 빛 테두리 얼굴 원 · 이어지는 변신 3가지(a 빛 조각이 날아와 얼굴이 됨 · b 빛 줄기가 이어졌다 갈라짐 · c 접힌 빛이 카드로 펼쳐짐)
function c18d(tl, T, v) {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', PKc = CB.pk, MT = '#34d399', YL = '#ffd25a', BL = '#6aa8ff', OR = '#fb923c';
  const l = LN('w18u_02'), at = f => l.s + f * (l.e - l.s);
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0 }, 0); sfx(0, 'swell', .7);
  const g = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); cam.appendChild(g);
  let z = 9; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647;
  const hid = d => { d.style.opacity = 0; return d; };
  const css = (d, o) => Object.assign(d.style, o);
  // 얼굴 원: 중심 (0,0) 기준, left/top 은 배치용, 크기는 scale 로
  const ORB = (n, x, y, r, c) => { const w = el('div', '', { position: 'absolute', left: (x - r) + 'px', top: (y - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', opacity: 0 }); w.innerHTML = '<div style="position:absolute;left:-60%;top:-60%;width:220%;height:220%;border-radius:50%;background:' + c + ';opacity:.32;filter:blur(40px)"></div><div style="position:absolute;inset:0;border-radius:50%;background:#fdfcf7 url(assets/' + n + '.png) center/cover;border:5px solid ' + c + ';box-shadow:0 0 0 8px ' + c + '33,0 24px 40px rgba(0,0,0,.55)"></div>'; g.appendChild(w); return w; };
  const GLASS = (x, y, w, h) => { const d = el('div', '', { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', borderRadius: '48px', background: 'linear-gradient(160deg,rgba(255,255,255,.17),rgba(255,255,255,.04))', border: '2px solid rgba(255,255,255,.24)', boxShadow: '0 30px 70px rgba(0,0,0,.5),inset 0 2px 0 rgba(255,255,255,.35)', overflow: 'hidden', opacity: 0 }); d.innerHTML = '<div class=sw style="position:absolute;top:-20%;left:-60%;width:40%;height:140%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.35),transparent);transform:skewX(-18deg)"></div>'; g.appendChild(d); return d; };
  const LAB = (t, x, y, c) => { const d = el('div', '', { position: 'absolute', left: (x - 280) + 'px', top: y + 'px', width: '560px', textAlign: 'center', font: '800 84px ' + F, color: c, letterSpacing: '-2px', textShadow: '0 0 30px ' + c + '88', opacity: 0 }, t); g.appendChild(d); return d; };
  const txt = el('div', '', { position: 'absolute', left: '160px', top: '400px', width: '1600px', textAlign: 'center', font: '800 200px ' + F, color: '#fff', letterSpacing: '-2px', textShadow: '0 0 60px ' + PKc + '88', opacity: 0, transformOrigin: '50% 55%' }, '<span style="color:' + PKc + '">하나의</span> 팀'); g.appendChild(txt);
  const glowbg = el('div', '', { position: 'absolute', left: '480px', top: '240px', width: '960px', height: '600px', borderRadius: '50%', background: MT, opacity: 0, filter: 'blur(120px)' }); g.insertBefore(glowbg, g.firstChild);
  // 요소: 얼굴 5개(나 · 청소년 | 엄마 · 유년부 · 아빠), 카드 2장, 이름
  const rowX = [560, 760, 960, 1160, 1360];
  const o = [ORB('나', rowX[0], 540, 85, YL), ORB('청소년', rowX[1], 540, 85, YL), ORB('엄마', rowX[2], 540, 85, BL), ORB('유년부', rowX[3], 540, 85, YL), ORB('아빠', rowX[4], 540, 85, OR)];
  const fx = [460, 660, 1180, 1360, 1540], fy = 560, fs = [80 / 85, 80 / 85, 70 / 85, 70 / 85, 70 / 85];
  const cL = GLASS(240, 260, 640, 560), cR = GLASS(1040, 260, 640, 560), nL = LAB('친구팀', 560, 290, PKc), nR = LAB('가족팀', 1360, 290, MT);
  tl.fromTo(glowbg, { opacity: 0 }, { opacity: .16, duration: 1.2 }, l.s - .3);
  tl.fromTo(txt, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .9, ease: 'expo.out', immediateRender: false }, l.s - .3);
  const tk = at(.26);
  const toCards = (t, du) => {   // 얼굴 원이 두 무리로 나뉘어 자리로, 유리 카드가 열림
    o.forEach((d, i) => tl.to(d, { x: fx[i] - rowX[i], y: fy - 540, scale: fs[i], duration: du, ease: 'power3.inOut' }, t + (i < 2 ? 0 : .08)));
    [cL, cR].forEach((c, i) => { tl.fromTo(c, { opacity: 0, scale: .88, y: 24 }, { opacity: 1, scale: 1, y: 0, duration: .9, ease: 'expo.out', immediateRender: false }, t + .25 + i * .12); tl.fromTo(c.firstChild, { left: '-60%' }, { left: '140%', duration: 1.3, ease: 'power2.inOut', immediateRender: false }, t + .7 + i * .12); });
    tl.fromTo(nL, { opacity: 0, y: -20, scale: .8 }, { opacity: 1, y: 0, scale: 1, duration: .7, ease: 'back.out(1.8)', immediateRender: false }, at(.66)); sfx(at(.66), 'ding', .6);
    tl.fromTo(nR, { opacity: 0, y: -20, scale: .8 }, { opacity: 1, y: 0, scale: 1, duration: .7, ease: 'back.out(1.8)', immediateRender: false }, at(.86)); sfx(at(.86), 'ding', .6); };
  if (v == 'a') {   // 글자가 빛 조각으로 부서져 곡선을 그리며 날아가 얼굴 원이 됨
    tl.to(txt, { scale: .94, duration: .25, ease: 'power2.out' }, tk - .28); tl.to(txt, { opacity: 0, scale: 1.08, duration: .35, ease: 'power2.in' }, tk);
    o.forEach((d, i) => { const ax = 960 + (rnd() - .5) * 700, ay = 540 + (rnd() - .5) * 120;
      for (let k = 0; k < 12; k++) { const sx = ax + (rnd() - .5) * 140, sy = ay + (rnd() - .5) * 90, p = el('div', '', { position: 'absolute', left: sx + 'px', top: sy + 'px', width: '12px', height: '12px', borderRadius: '50%', background: k % 3 ? PKc : '#fff', boxShadow: '0 0 18px ' + PKc, opacity: 0 }); g.appendChild(p);
        const mx = (sx + rowX[i]) / 2 + (rnd() - .5) * 240, my = Math.min(sy, 540) - 140 - rnd() * 120, st = tk + .05 + rnd() * .15;
        tl.set(p, { opacity: 1 }, st); tl.to(p, { x: mx - sx, y: my - sy, duration: .45, ease: 'power2.out' }, st); tl.to(p, { x: rowX[i] - sx, y: 540 - sy, duration: .45, ease: 'power2.in' }, st + .45); tl.to(p, { opacity: 0, duration: .15 }, st + .85); }
      tl.fromTo(d, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(2)', immediateRender: false }, tk + .75 + i * .07); });
    sfx(tk, 'whoosh', .6); sfx(tk + .8, 'tick', 1.6); toCards(tk + 1.55, 1.0);
  } else if (v == 'b') {   // 글자가 빛 줄기가 되어 얼굴 원 5개를 잇고, 줄기가 갈라지며 카드가 열림
    const svg = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }, '<svg width="1920" height="1080" style="position:absolute;left:0;top:0;overflow:visible"><defs><linearGradient id="lg" x1="0" x2="1"><stop offset="0" stop-color="' + YL + '"/><stop offset=".5" stop-color="' + BL + '"/><stop offset="1" stop-color="' + OR + '"/></linearGradient></defs><line id="ln" x1="560" y1="540" x2="1360" y2="540" stroke="url(#lg)" stroke-width="10" stroke-linecap="round" style="filter:drop-shadow(0 0 14px #fff8)"/></svg>'); g.insertBefore(svg, g.children[1]);
    const ln = svg.querySelector('#ln'); ln.setAttribute('stroke-dasharray', 800); ln.setAttribute('stroke-dashoffset', 800); tl.set(ln, { opacity: 0 }, 0);
    tl.to(txt, { opacity: 0, letterSpacing: '40px', filter: 'blur(14px)', duration: .6, ease: 'power2.in' }, tk - .1);
    tl.set(ln, { opacity: 1 }, tk + .2); tl.to(ln, { attr: { 'stroke-dashoffset': 0 }, duration: 1.0, ease: 'power2.inOut' }, tk + .2);
    o.forEach((d, i) => tl.fromTo(d, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(2)', immediateRender: false }, tk + .3 + i * .17)); sfx(tk + .3, 'tick', 1.6);
    tl.to(ln, { opacity: 0, duration: .5 }, tk + 1.55); toCards(tk + 1.6, 1.0);
  } else {   // 글자가 얇은 빛 줄로 접혔다가, 위아래로 펼쳐지며 유리 카드가 되고 얼굴 원이 튀어나옴
    tl.to(txt, { scaleY: .03, scaleX: 1.15, duration: .55, ease: 'power3.in' }, tk - .1); tl.to(txt, { opacity: 0, duration: .2 }, tk + .42);
    const bar = el('div', '', { position: 'absolute', left: '420px', top: '534px', width: '1080px', height: '12px', borderRadius: '6px', background: 'linear-gradient(90deg,' + PKc + ',#fff,' + MT + ')', boxShadow: '0 0 40px #fff9', opacity: 0, transformOrigin: '50% 50%' }); g.appendChild(bar);
    tl.fromTo(bar, { opacity: 0, scaleX: .3 }, { opacity: 1, scaleX: 1, duration: .4, ease: 'expo.out', immediateRender: false }, tk + .4);
    tl.to(bar, { scaleX: .55, x: -300, duration: .5, ease: 'power3.inOut' }, tk + .95); const bar2 = bar.cloneNode(); g.appendChild(bar2); tl.fromTo(bar2, { opacity: 0, scaleX: .55, x: 0 }, { opacity: 1, x: 300, duration: .5, ease: 'power3.inOut', immediateRender: false }, tk + .95);
    [cL, cR].forEach((c, i) => { c.style.transformOrigin = '50% 50%'; tl.fromTo(c, { opacity: 0, scaleY: .02 }, { opacity: 1, scaleY: 1, duration: .8, ease: 'expo.out', immediateRender: false }, tk + 1.35 + i * .1); tl.fromTo(c.firstChild, { left: '-60%' }, { left: '140%', duration: 1.3, ease: 'power2.inOut', immediateRender: false }, tk + 1.9 + i * .1); });
    tl.to([bar, bar2], { opacity: 0, duration: .4 }, tk + 1.5);
    o.forEach((d, i) => { tl.set(d, { x: fx[i] - rowX[i], y: fy - 540, scale: fs[i] }, 0); tl.fromTo(d, { opacity: 0, scale: .1 }, { opacity: 1, scale: fs[i], duration: .6, ease: 'back.out(2)', immediateRender: false }, tk + 1.7 + i * .12); });
    tl.fromTo(nL, { opacity: 0, y: -20, scale: .8 }, { opacity: 1, y: 0, scale: 1, duration: .7, ease: 'back.out(1.8)', immediateRender: false }, at(.66)); sfx(at(.66), 'ding', .6);
    tl.fromTo(nR, { opacity: 0, y: -20, scale: .8 }, { opacity: 1, y: 0, scale: 1, duration: .7, ease: 'back.out(1.8)', immediateRender: false }, at(.86)); sfx(at(.86), 'ding', .6); sfx(tk, 'whoosh', .6);
  }
  tl.fromTo(cam, { scale: 1 }, { scale: 1.02, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(g, { opacity: 0, duration: .9 }, T.total - .9);
}
BUILDERS.c18d_a = (tl, T) => c18d(tl, T, 'a'); BUILDERS.c18d_b = (tl, T) => c18d(tl, T, 'b'); BUILDERS.c18d_c = (tl, T) => c18d(tl, T, 'c');


// 18번 장면 ① ③ ④ ⑤ ⑥ (사용자가 「다 · 접힌 빛이 펼쳐짐」 확정, 2026-12-08): 빛 줄 → 유리 카드 펼침 · 빛 테두리 얼굴 원 · 광택 이름표
function c18k(tl, T, k) {
  const V10c = /[?&]v10=1/.test(location.search);   // v5: 1막과 같은 팀 색(팀·친구팀 파랑, 가족팀 분홍)
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', PKc = CB.pk, MT = '#34d399', YL = '#ffd25a', BL = '#6aa8ff', OR = '#fb923c', PU = '#c084fc';
  const IDS = { 1: 'w18u_01', 2: 'w18u_02', 3: 'w18t_03', 4: 'w18t_04', 5: 'w18t_05', 6: 'w18v_06' }, l = LN(IDS[k]), at = f => l.s + f * (l.e - l.s);
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); if (k == 2) gsap.set([bl, ct], { opacity: 1 }); else tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 540, 640); if (k == 2) gsap.set(lp, { opacity: 1 }); else { tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0 }, 0); sfx(0, 'swell', .7); }
  const g = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); cam.appendChild(g);
  const hid = d => { d.style.opacity = 0; return d; };
  const gbg = (c) => { if (!new URLSearchParams(location.search).has('halo')) return; /* 12-12 사용자: 후광 없앤 안이 기본(옛 모습 &halo=1) */ const d = hid(el('div', '', { position: 'absolute', left: '480px', top: '240px', width: '960px', height: '600px', borderRadius: '50%', background: k == 2 ? PKc : c, filter: 'blur(120px)' })); g.insertBefore(d, g.firstChild); if (k == 2) { gsap.set(d, { opacity: .14 }); tl.to(d, { backgroundColor: c, duration: 1.2 }, l.s + .4); } else tl.fromTo(d, { opacity: 0 }, { opacity: .14, duration: 1.2 }, l.s - .3); };
  const ORB = (n, x, y, r, c) => { const w = hid(el('div', '', { position: 'absolute', left: (x - r) + 'px', top: (y - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px' })); w.innerHTML = '<div style="position:absolute;left:-60%;top:-60%;width:220%;height:220%;border-radius:50%;background:' + c + ';opacity:' + (new URLSearchParams(location.search).has('halo') ? .28 : 0) + ';filter:blur(40px)"></div><div style="position:absolute;inset:0;border-radius:50%;background:#fdfcf7 url(assets/' + n + '.png) center/cover;border:5px solid ' + c + ';box-shadow:0 0 0 8px ' + c + '33,0 24px 40px rgba(0,0,0,.55)"></div>'; g.appendChild(w); return w; };
  const GLASS = (x, y, w, h) => { const d = hid(el('div', '', { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', borderRadius: '48px', background: 'linear-gradient(160deg,rgba(255,255,255,.15),rgba(255,255,255,.04))', border: '2px solid rgba(255,255,255,.22)', boxShadow: '0 30px 70px rgba(0,0,0,.5),inset 0 2px 0 rgba(255,255,255,.3)' })); g.appendChild(d); return d; };
  const TXT = (t, x, y, sz, c, w = 1500) => hid(g.appendChild(el('div', '', { position: 'absolute', left: (x - w / 2) + 'px', top: y + 'px', width: w + 'px', textAlign: 'center', font: '800 ' + sz + 'px ' + F, color: c, letterSpacing: '-2px', whiteSpace: 'nowrap', textShadow: '0 0 34px ' + c + '66', transformOrigin: '50% 55%' }, t)));
  const PILL = (t, x, y, c) => hid(g.appendChild(el('div', '', { position: 'absolute', left: (x - 105) + 'px', top: y + 'px', width: '210px', textAlign: 'center', padding: '8px 0', borderRadius: '30px', background: 'linear-gradient(' + c + ',' + c + 'cc)', color: '#06261c', font: '800 30px ' + F, boxShadow: '0 8px 20px rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.45)' }, t)));
  const BAR = (x, y, w) => hid(g.appendChild(el('div', '', { position: 'absolute', left: x + 'px', top: (y - 6) + 'px', width: w + 'px', height: '12px', borderRadius: '6px', background: 'linear-gradient(90deg,' + PKc + ',#fff,' + MT + ')', boxShadow: '0 0 40px #fff9', transformOrigin: '50% 50%' })));
  const LINE = (x1, x2, y, c, t) => { const d = hid(g.appendChild(el('div', '', { position: 'absolute', left: x1 + 'px', top: (y - 4) + 'px', width: (x2 - x1) + 'px', height: '8px', borderRadius: '4px', background: 'linear-gradient(90deg,' + c + ',#fff,' + c + ')', boxShadow: '0 0 22px ' + c, transformOrigin: '0 50%' }))); tl.fromTo(d, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .8, ease: 'power2.inOut', immediateRender: false }, t); return d; };
  const orb = (d, t, sc = 1) => tl.fromTo(d, { opacity: 0, scale: .1 }, { opacity: 1, scale: sc, duration: .6, ease: 'back.out(2)', immediateRender: false }, t);
  const rise = (d, t, y = 22) => tl.fromTo(d, { opacity: 0, y }, { opacity: 1, y: 0, duration: .7, ease: 'expo.out', immediateRender: false }, t);
  // 빛 줄이 먼저 나타났다 사라진 뒤(겹치지 않게), 위아래로 펼쳐지며 카드가 됨
  // 접힌 줄 = 카드(글자) 자신: 줄이 카드와 같은 폭 · 같은 자리에 나타나 그 자리에서 위아래로 펼쳐짐
  const unfold = (c, cx, cy, w, t, fromX = 0) => { c.style.transformOrigin = '50% 50%'; const b = BAR(cx - w / 2, cy, w); tl.fromTo(b, { opacity: 0, scaleX: .3, x: fromX }, { opacity: 1, scaleX: 1, x: 0, duration: .5, ease: 'expo.out', immediateRender: false }, t); sfx(t, 'whoosh', .5);
    tl.set(c, { opacity: 1, scaleY: .02, x: 0 }, t + .5); tl.to(c, { scaleY: 1, duration: .8, ease: 'expo.out' }, t + .5); tl.to(b, { opacity: 0, duration: .45 }, t + .55); };
  const foldText = (tx, t) => { const r = document.createRange(); r.selectNodeContents(tx); const w = Math.max(300, r.getBoundingClientRect().width), bx = tx.getBoundingClientRect(); const cy = bx.top + bx.height * .55; unfold(tx, bx.left + bx.width / 2, cy, w, t); };
  if (k == 1) {
    gbg(PKc); const tx = TXT(V10c ? '하나의 <span style="color:' + BL + '">팀</span>' : '<span style="color:' + PKc + '">하나의</span> 팀', 960, 300, 210, '#fff'); const xs = [720, 880, 1040, 1200], nm = ['엄마', '나', '청소년', '할머니'], dc = [BL, YL, PKc, PU];
    foldText(tx, l.s - .6); const ob = nm.map((n, i) => ORB(n, xs[i], 760, 72, dc[i])); ob.forEach((d, i) => orb(d, at(.6) + i * .1)); sfx(at(.6), 'tick', 1.6);
    ob.forEach(d => tl.to(d, { opacity: 0, scale: .3, duration: .4, ease: 'power2.in' }, l.e + .15));
    const r = document.createRange(); r.selectNodeContents(tx); const bx = tx.getBoundingClientRect(), w = Math.max(300, r.getBoundingClientRect().width), cy = bx.top + bx.height * .55;
    const fb = BAR(bx.left + bx.width / 2 - w / 2, cy, w); tl.to(tx, { scaleY: .03, duration: .5, ease: 'power3.in' }, l.e + .55); tl.set(fb, { opacity: 1 }, l.e + .95); tl.to(tx, { opacity: 0, duration: .01 }, l.e + .95); window.__c18w = w; window.__c18y = cy;
  } else if (k == 2) {
    gbg(MT); const cL = GLASS(230, 250, 640, 580), cR = GLASS(1050, 250, 640, 580), nL = TXT('친구팀', 550, 300, 84, V10c ? BL : PKc, 560), nR = TXT('가족팀', 1370, 300, 84, V10c ? PKc : MT, 560);
    const fl = [ORB('청년', 460, 590, 80, OR), ORB('친구', 640, 590, 80, OR)], fr = [ORB('엄마', 1180, 590, 70, BL), ORB('유년부', 1370, 590, 70, YL), ORB('아빠', 1560, 590, 70, OR)];
    const m = TXT(V10c ? '하나의 <span style="color:' + BL + '">팀</span>' : '<span style="color:' + PKc + '">하나의</span> 팀', 960, 300, 210, '#fff'); const r = document.createRange(); r.selectNodeContents(m); const bx = m.getBoundingClientRect(), w0 = Math.max(300, r.getBoundingClientRect().width), cy0 = bx.top + bx.height * .55; m.remove();
    const split = (c, cx, w, dx, t) => { const b = BAR(cx - w / 2, 540, w); gsap.set(b, { opacity: 1, x: dx, y: cy0 - 540, scaleX: w0 / w }); tl.to(b, { x: 0, y: 0, scaleX: 1, duration: .7, ease: 'expo.out' }, t); c.style.transformOrigin = '50% 50%'; tl.set(c, { opacity: 1, scaleY: .02, x: 0 }, t + .7); tl.to(c, { scaleY: 1, duration: .8, ease: 'expo.out' }, t + .7); tl.to(b, { opacity: 0, duration: .45 }, t + .75); sfx(t, 'whoosh', .5); };
    split(cL, 550, 640, 410, l.s - .2); split(cR, 1370, 640, -410, l.s - .2);
    rise(nL, at(V10c ? .2 : .66), 14); fl.forEach((d, i) => orb(d, at(V10c ? .18 : .62) + i * .12)); sfx(at(V10c ? .2 : .66), 'ding', .6); rise(nR, at(V10c ? .36 : SJ ? .76 : .86), 14); fr.forEach((d, i) => orb(d, at(V10c ? .34 : SJ ? .72 : .82) + i * .1)); sfx(at(V10c ? .36 : SJ ? .76 : .86), 'ding', .6);
  } else if (k == 3) {
    gbg(PKc); const card = GLASS(560, 230, 800, 620), lab = TXT('친구팀', 960, 262, 88, V10c ? BL : PKc, 700), a = ORB('청년', 760, 520, 100, OR), bb = ORB('친구', 1160, 520, 100, OR), pa = PILL('청년부', 760, 650, OR), pb = PILL('청년부', 1160, 650, OR);
    const bd = hid(el('div', '', { position: 'absolute', left: '780px', top: '740px', width: '360px', textAlign: 'center', padding: '8px 0', borderRadius: '34px', background: 'linear-gradient(' + MT + ',' + MT + 'cc)', color: '#06261c', font: '800 42px ' + F, boxShadow: '0 10px 24px rgba(0,0,0,.4),inset 0 2px 0 rgba(255,255,255,.5)' }, '같은 부서')); g.appendChild(bd);
    unfold(card, 960, 540, 800, l.s - .6); rise(lab, l.s + .3); orb(a, at(.22)); orb(bb, at(.3)); sfx(at(.22), 'tick', 1.6); rise(pa, at(.46), 12); rise(pb, at(.5), 12);
    tl.fromTo(bd, { opacity: 0, scale: 2.2, rotation: -10 }, { opacity: 1, scale: 1, rotation: 0, duration: .45, ease: 'power3.in', immediateRender: false }, at(.56)); sfx(at(.56) + .4, 'stamp', .8); LINE(860, 1060, 520, V10c ? BL : PKc, at(.7)); sfx(at(.7), 'ding', .6);
  } else if (k == 4) {
    gbg(MT); const card = GLASS(240, 230, 1440, 620), lab = TXT('가족팀', 960, 262, 88, V10c ? PKc : MT, 700); const xs = [500, 790, 1130, 1420], nm = ['엄마', '유년부', '청년', '할머니'], dc = [BL, YL, OR, PU], dn = ['영아부', '유년부', '청년부', '장년부'];
    const orbs = nm.map((n, i) => ORB(n, xs[i], 530, 95, dc[i])), pills = dn.map((t, i) => PILL(t, xs[i], 665, dc[i]));
    unfold(card, 960, 540, 1440, l.s - .6); rise(lab, l.s + .3); orbs.forEach((d, i) => orb(d, at(.22) + i * .1)); sfx(at(.22), 'tick', 1.6); pills.forEach((d, i) => rise(d, at(.5) + i * .12, 12)); sfx(at(.5), 'ding', .6);
  } else if (k == 5) {
    gbg(MT); const a = ORB('엄마', 640, 500, 140, BL), b = ORB('유년부', 1280, 500, 140, YL), JN = /[?&]jn=1/.test(location.search), pa = PILL(JN ? '장년부 엄마' : '영아부 교사', 640, 670, BL), pb = PILL(JN ? '유년부 자녀' : '유년부 아이', 1280, 670, YL);   // v7: 새 음성에 맞춤
    const ring = hid(g.appendChild(el('div', '', { position: 'absolute', left: '300px', top: '270px', width: '1320px', height: '540px', borderRadius: '70px', border: '4px solid ' + (V10c ? PKc : MT) + 'cc', background: (V10c ? PKc : MT) + '10', boxShadow: '0 0 40px ' + (V10c ? PKc : MT) + '44' })));
    orb(a, at(.26)); rise(pa, at(.32), 12); orb(b, at(.52)); rise(pb, at(.58), 12); sfx(at(.26), 'tick', 1.6); sfx(at(.52), 'tick', 1.6); LINE(790, 1130, 500, V10c ? PKc : MT, at(.7)); tl.fromTo(ring, { opacity: 0, scale: .85 }, { opacity: 1, scale: 1, duration: .9, ease: 'expo.out', immediateRender: false }, at(.76)); sfx(at(.78), 'ding', .7);   // 12-10: 두 사람 사이 ♥ 없앰(선만)
  } else {
    gbg(MT); const grpc = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '50% 50%' }); g.appendChild(grpc);
    const BAL = /[?&]bal=1/.test(location.search), card = BAL ? GLASS(440, 160, 1040, 780) : GLASS(540, 230, 840, 620), lab = TXT('하나의 팀', 960, BAL ? 205 : 262, BAL ? 92 : 80, '#fff', 800); const P = BAL ? [[680, 455], [1240, 455], [680, 730], [1240, 730]] : [[760, 500], [1160, 500], [760, 730], [1160, 730]]   /* v8 균형 시안 */, nm = ['엄마', '유년부', '청년', '할머니'], dc = [BL, YL, OR, PU];
    const orbs = P.map((p, i) => ORB(nm[i], p[0], p[1], BAL ? 100 : 85, dc[i]));
    const bub = (t, x, y) => hid(g.appendChild(el('div', '', { position: 'absolute', left: x + 'px', top: y + 'px', padding: '14px 30px', borderRadius: '36px', background: '#fffdf7', color: '#0f1f3a', font: '700 38px ' + F, boxShadow: '0 14px 30px rgba(0,0,0,.4)', whiteSpace: 'nowrap' }, t)));
    const b1 = bub('오늘도 힘내요', 590, 345), b2 = bub('같이 가요!', 1060, 805); if (BAL) [[b1, 362], [b2, 757]].forEach(([b, y]) => Object.assign(b.style, { left: '810px', width: '300px', padding: '14px 0', textAlign: 'center', top: y + 'px' })); const fin = TXT('끝까지 <span style="color:' + PKc + '">함께</span>', 960, 400, 190, '#fff');
    unfold(card, 960, 540, 840, l.s - .6); rise(lab, l.s + .3); orbs.forEach((d, i) => orb(d, at(.25) + i * .1)); sfx(at(.25), 'tick', 1.6);
    const ln1 = LINE(BAL ? 795 : 850, BAL ? 1125 : 1070, BAL ? 455 : 500, '#fff', at(.45)), ln2 = LINE(BAL ? 795 : 850, BAL ? 1125 : 1070, 730, '#fff', at(.49)); tl.fromTo(b1, { opacity: 0, scale: .3, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: .6, ease: 'back.out(2)', immediateRender: false }, at((HY || HN || SY) ? .46 : .6)); tl.fromTo(b2, { opacity: 0, scale: .3, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: .6, ease: 'back.out(2)', immediateRender: false }, at((HY || HN || SY) ? .54 : .7)); sfx(at((HY || HN || SY) ? .46 : .6), 'pop', .7); sfx(at((HY || HN || SY) ? .54 : .7), 'pop', .7);
    [card, lab, ...orbs, b1, b2, ln1, ln2].forEach(d => grpc.appendChild(d));
    tl.to(grpc, { opacity: 0, scale: .9, duration: .6, ease: 'power2.in' }, at((HY || HN || SY) ? .68 : .84)); foldText(fin, at((HY || HN || SY) ? .68 : .84) + ((HY || HN || SY) ? .1 : .3)); sfx(at((HY || HN || SY) ? .68 : .84) + ((HY || HN || SY) ? .75 : .95), 'ding', .8);
  }
  if (k != 1) { tl.fromTo(cam, { scale: 1 }, { scale: 1.02, duration: T.total, ease: 'none', immediateRender: false }, 0); tl.to(g, { opacity: 0, duration: .9 }, T.total - .9); }
}
[1, 2, 3, 4, 5, 6].forEach(k => { BUILDERS['c18k_' + k] = (tl, T) => c18k(tl, T, k); });


// 19번(쪽지) ① 장면 샘플 3가지(2026-12-09): a 접힌 줄이 펼쳐져 봉투 · b 빛 조각이 모여 봉투 · c 하트가 커지며 봉투
function c19s(tl, T, v) {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', PKc = CB.pk, MT = '#34d399';
  const l = LN('w19_01'), at = f => l.s + f * (l.e - l.s);
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0 }, 0); sfx(0, 'swell', .7);
  const g = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); cam.appendChild(g);
  const glow = el('div', '', { position: 'absolute', left: '480px', top: '240px', width: '960px', height: '600px', borderRadius: '50%', background: PKc, filter: 'blur(120px)', opacity: 0 }); g.appendChild(glow); tl.fromTo(glow, { opacity: 0 }, { opacity: .16, duration: 1.2 }, l.s - .3);
  // 봉투(쪽지): 크림색 종이 + 덮개 + 하트
  const W = 480, H = 320, ENV = el('div', '', { position: 'absolute', left: (960 - W / 2) + 'px', top: (500 - H / 2) + 'px', width: W + 'px', height: H + 'px', borderRadius: '36px', background: 'linear-gradient(160deg,#fffdf7,#f4ead6)', boxShadow: '0 24px 50px rgba(0,0,0,.55),0 0 60px ' + PKc + '77', opacity: 0, transformOrigin: '50% 50%', overflow: 'hidden' });
  ENV.innerHTML = '<div style="position:absolute;inset:0;clip-path:polygon(0 0,50% 58%,100% 0,100% 11%,50% 70%,0 11%);background:' + PKc + '55"></div><div style="position:absolute;left:50%;top:52%;transform:translate(-50%,-50%);font:900 120px ' + F + ';color:' + PKc + ';line-height:1">♥</div>'; g.appendChild(ENV);
  const lab = el('div', '', { position: 'absolute', left: '560px', top: '730px', width: '800px', textAlign: 'center', font: '800 110px ' + F, color: PKc, letterSpacing: '-2px', textShadow: '0 0 34px ' + PKc + '77', opacity: 0 }, '쪽지'); g.appendChild(lab);
  const rise = (d, t, y = 22) => tl.fromTo(d, { opacity: 0, y }, { opacity: 1, y: 0, duration: .7, ease: 'expo.out', immediateRender: false }, t);
  let z = 5; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647;
  if (v == 'a') {   // 접힌 줄이 그 자리에서 위아래로 펼쳐져 봉투가 됨(18번과 같은 방식)
    const bar = el('div', '', { position: 'absolute', left: (960 - W / 2) + 'px', top: '494px', width: W + 'px', height: '12px', borderRadius: '6px', background: 'linear-gradient(90deg,' + PKc + ',#fff,' + MT + ')', boxShadow: '0 0 40px #fff9', opacity: 0, transformOrigin: '50% 50%' }); g.appendChild(bar);
    tl.fromTo(bar, { opacity: 0, scaleX: .3 }, { opacity: 1, scaleX: 1, duration: .5, ease: 'expo.out', immediateRender: false }, l.s - .5); sfx(l.s - .5, 'whoosh', .5);
    tl.set(ENV, { opacity: 1, scaleY: .02 }, l.s); tl.to(ENV, { scaleY: 1, duration: .85, ease: 'expo.out' }, l.s); tl.to(bar, { opacity: 0, duration: .45 }, l.s + .05);
    tl.to(ENV, { y: -14, duration: .9, ease: 'sine.inOut', yoyo: true, repeat: 1 }, at(.6)); rise(lab, at(.55)); sfx(at(.55), 'ding', .6);
  } else if (v == 'b') {   // 분홍 · 흰 빛 조각이 사방에서 날아와 봉투 모양으로 모임
    const pts = []; for (let k = 0; k < 90; k++) pts.push([960 - W / 2 + rnd() * W, 500 - H / 2 + rnd() * H]);
    pts.forEach((p, k) => { const sx = p[0] + (rnd() - .5) * 1400, sy = p[1] + (rnd() - .5) * 800, d = el('div', '', { position: 'absolute', left: p[0] + 'px', top: p[1] + 'px', width: '12px', height: '12px', borderRadius: '50%', background: k % 3 ? PKc : '#fff', boxShadow: '0 0 16px ' + PKc, opacity: 0 }); g.appendChild(d);
      const st = l.s - .35 + rnd() * .5; tl.set(d, { opacity: 1, x: sx - p[0], y: sy - p[1] }, st); tl.to(d, { x: 0, y: 0, duration: .8, ease: 'power3.out' }, st); tl.to(d, { opacity: 0, duration: .3 }, st + .85); });
    tl.fromTo(ENV, { opacity: 0, scale: .9 }, { opacity: 1, scale: 1, duration: .6, ease: 'power2.out', immediateRender: false }, l.s + .75); sfx(l.s - .2, 'whoosh', .5); sfx(l.s + .8, 'ding', .6);
    tl.to(ENV, { y: -14, duration: .9, ease: 'sine.inOut', yoyo: true, repeat: 1 }, at(.6)); rise(lab, at(.62));
  } else {   // 작은 하트가 맥박처럼 뛰다가 커지며 봉투로 변신
    const h = el('div', '', { position: 'absolute', left: '710px', top: '400px', width: '500px', textAlign: 'center', font: '900 230px ' + F, color: PKc, lineHeight: 1, textShadow: '0 0 60px ' + PKc, opacity: 0, transformOrigin: '50% 55%' }, '♥'); g.appendChild(h);
    tl.fromTo(h, { opacity: 0, scale: .2 }, { opacity: 1, scale: .7, duration: .5, ease: 'back.out(2)', immediateRender: false }, l.s - .5); tl.to(h, { scale: .95, duration: .25, yoyo: true, repeat: 3, ease: 'sine.inOut' }, l.s - .05); sfx(l.s - .1, 'tick', 1.6);
    tl.to(h, { scale: 2.2, opacity: 0, duration: .5, ease: 'power3.in' }, at(.3)); tl.fromTo(ENV, { opacity: 0, scale: .2, rotation: -12 }, { opacity: 1, scale: 1, rotation: 0, duration: .8, ease: 'back.out(1.8)', immediateRender: false }, at(.3) + .25); sfx(at(.3) + .3, 'pop', .7);
    rise(lab, at(.62)); tl.to(ENV, { y: -14, duration: .9, ease: 'sine.inOut', yoyo: true, repeat: 1 }, at(.7));
  }
  tl.fromTo(cam, { scale: 1 }, { scale: 1.02, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(g, { opacity: 0, duration: .9 }, T.total - .9);
}
BUILDERS.c19s_a = (tl, T) => c19s(tl, T, 'a'); BUILDERS.c19s_b = (tl, T) => c19s(tl, T, 'b'); BUILDERS.c19s_c = (tl, T) => c19s(tl, T, 'c');


// 19번(쪽지) 확정 방식 「가」(접힌 줄이 펼쳐짐) — 장면 ① ~ ⑤ (2026-12-09)
function c19k(tl, T, k) {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', PKc = CB.pk, MT = '#34d399', YL = '#ffd25a', BL = '#6aa8ff', OR = '#fb923c', PU = '#c084fc';
  const IDS = { 1: 'w19_01', 2: 'w19_02', 3: 'w19_03', 4: 'w19_04', 5: 'w19_05' }, l = LN(IDS[k]), at = f => l.s + f * (l.e - l.s);
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0 }, 0); sfx(0, 'swell', .7);
  const g = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); cam.appendChild(g);
  const hid = d => { d.style.opacity = 0; return d; };
  const gbg = c => { if (!new URLSearchParams(location.search).has('halo')) return; /* 12-12 사용자: 후광 없앤 안이 기본(옛 모습 &halo=1) */ const d = hid(el('div', '', { position: 'absolute', left: '480px', top: '240px', width: '960px', height: '600px', borderRadius: '50%', background: c, filter: 'blur(120px)' })); g.insertBefore(d, g.firstChild); tl.fromTo(d, { opacity: 0 }, { opacity: .15, duration: 1.2 }, l.s - .3); };
  const ORB = (n, x, y, r, c) => { const w = hid(el('div', '', { position: 'absolute', left: (x - r) + 'px', top: (y - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px' })); w.innerHTML = '<div style="position:absolute;left:-60%;top:-60%;width:220%;height:220%;border-radius:50%;background:' + c + ';opacity:' + (new URLSearchParams(location.search).has('halo') ? .28 : 0) + ';filter:blur(40px)"></div><div style="position:absolute;inset:0;border-radius:50%;background:#fdfcf7 url(assets/' + n + '.png) center/cover;border:5px solid ' + c + ';box-shadow:0 0 0 8px ' + c + '33,0 24px 40px rgba(0,0,0,.55)"></div>'; g.appendChild(w); return w; };
  const GLASS = (x, y, w, h) => { const d = hid(el('div', '', { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', borderRadius: '48px', background: 'linear-gradient(160deg,rgba(255,255,255,.15),rgba(255,255,255,.04))', border: '2px solid rgba(255,255,255,.22)', boxShadow: '0 30px 70px rgba(0,0,0,.5),inset 0 2px 0 rgba(255,255,255,.3)' })); g.appendChild(d); return d; };
  const TXT = (t, x, y, sz, c, w = 1500) => hid(g.appendChild(el('div', '', { position: 'absolute', left: (x - w / 2) + 'px', top: y + 'px', width: w + 'px', textAlign: 'center', font: '800 ' + sz + 'px ' + F, color: c, letterSpacing: '-2px', whiteSpace: 'nowrap', textShadow: '0 0 34px ' + c + '66', transformOrigin: '50% 55%' }, t)));
  const BAR = (x, y, w) => hid(g.appendChild(el('div', '', { position: 'absolute', left: x + 'px', top: (y - 6) + 'px', width: w + 'px', height: '12px', borderRadius: '6px', background: 'linear-gradient(90deg,' + PKc + ',#fff,' + MT + ')', boxShadow: '0 0 40px #fff9', transformOrigin: '50% 50%' })));
  const BUB = (t, x, y, sz = 44) => hid(g.appendChild(el('div', '', { position: 'absolute', left: x + 'px', top: y + 'px', padding: '18px 38px', borderRadius: '44px', background: '#fffdf7', color: '#0f1f3a', font: '700 ' + sz + 'px ' + F, boxShadow: '0 14px 30px rgba(0,0,0,.4)', whiteSpace: 'nowrap', transformOrigin: '50% 50%' }, t)));
  const W = 480, H = 320, ENV = (cx, cy, sc = 1) => { const e = hid(el('div', '', { position: 'absolute', left: (cx - W / 2) + 'px', top: (cy - H / 2) + 'px', width: W + 'px', height: H + 'px', borderRadius: '36px', background: 'linear-gradient(160deg,#fffdf7,#f4ead6)', boxShadow: '0 24px 50px rgba(0,0,0,.55),0 0 60px ' + PKc + '77', transformOrigin: '50% 50%', overflow: 'hidden' })); e.innerHTML = '<div style="position:absolute;inset:0;clip-path:polygon(0 0,50% 58%,100% 0,100% 11%,50% 70%,0 11%);background:' + PKc + '55"></div>'; g.appendChild(e); if (sc != 1) gsap.set(e, { scale: sc }); return e; };
  const orb = (d, t, sc = 1) => tl.fromTo(d, { opacity: 0, scale: .1 }, { opacity: 1, scale: sc, duration: .6, ease: 'back.out(2)', immediateRender: false }, t);
  const rise = (d, t, y = 22) => tl.fromTo(d, { opacity: 0, y }, { opacity: 1, y: 0, duration: .7, ease: 'expo.out', immediateRender: false }, t);
  const pop = (d, t, sc = 1) => tl.fromTo(d, { opacity: 0, scale: .3, y: 20 }, { opacity: 1, scale: sc, y: 0, duration: .6, ease: 'back.out(2)', immediateRender: false }, t);
  const unfold = (c, cx, cy, w, t, sc = 1) => { c.style.transformOrigin = '50% 50%'; const b = BAR(cx - w / 2, cy, w); tl.fromTo(b, { opacity: 0, scaleX: .3 }, { opacity: 1, scaleX: 1, duration: .5, ease: 'expo.out', immediateRender: false }, t); sfx(t, 'whoosh', .5); tl.set(c, { opacity: 1, scaleY: .02 * sc }, t + .5); tl.to(c, { scaleY: sc, duration: .8, ease: 'expo.out' }, t + .5); tl.to(b, { opacity: 0, duration: .45 }, t + .55); };
  const foldText = (tx, t) => { const r = document.createRange(); r.selectNodeContents(tx); const w = Math.max(300, r.getBoundingClientRect().width), bx = tx.getBoundingClientRect(), cy = bx.top + bx.height * .55; unfold(tx, bx.left + bx.width / 2, cy, w, t); };
  const flight = (e, pts, t) => { let tt = t; pts.forEach((p, i) => { tl.to(e, { x: p[0], y: p[1], rotation: p[2] || 0, duration: p[3], ease: i ? 'power2.in' : 'power2.out' }, tt); tt += p[3]; }); };
  if (k == 1) {
    gbg(PKc); const e = ENV(960, 500), lab = TXT('쪽지', 960, 730, 110, PKc, 800); unfold(e, 960, 500, W, l.s - .6);
    tl.to(e, { y: -14, duration: .9, ease: 'sine.inOut', yoyo: true, repeat: 1 }, at(.6)); rise(lab, at(.55)); sfx(at(.55), 'ding', .6);
  } else if (k == 2) {
    gbg(MT); const card = GLASS(480, 270, 960, 580), me = ORB('나', 720, 580, 105, YL), book = TXT('📖', 1180, 480, 190, '#fff', 300), th = BUB('…', 760, 330, 52), env = ENV(1160, 470, .42);
    unfold(card, 960, 560, 960, l.s - .6); orb(me, at(.2)); pop(book, at(.32)); pop(th, at(.6), 1); sfx(at(.6), 'pop', .7);
    tl.to(th, { scale: .3, opacity: 0, duration: .35, ease: 'power2.in' }, at(.82)); tl.fromTo(env, { opacity: 0, scale: .1 }, { opacity: 1, scale: .42, duration: .5, ease: 'back.out(2)', immediateRender: false }, at(.84)); sfx(at(.84), 'ding', .6);
  } else if (k == 3) {
    gbg(PKc); const a = ORB('나', 420, 560, 110, YL), b = ORB('엄마', 1500, 560, 110, BL), e = ENV(640, 500, .34);
    orb(a, l.s + .1); orb(b, l.s + .25); tl.fromTo(e, { opacity: 0, scale: .1 }, { opacity: 1, scale: .34, duration: .5, ease: 'back.out(2)', immediateRender: false }, at(.28)); sfx(at(.28), 'pop', .7);
    for (let i = 0; i < 6; i++) { const d = hid(g.appendChild(el('div', '', { position: 'absolute', left: '630px', top: '490px', width: (16 - i * 2) + 'px', height: (16 - i * 2) + 'px', borderRadius: '50%', background: PKc, boxShadow: '0 0 14px ' + PKc }))); const t0 = at(.4) + .05 * (i + 1); tl.set(d, { opacity: .8 - i * .1 }, t0); flight(d, [[360, -190, 0, .45], [640, 10, 0, .45]], t0); tl.to(d, { opacity: 0, duration: .2 }, t0 + .9); }
    flight(e, [[360, -190, -8, .45], [640, 10, 0, .45]], at(.4)); tl.to(e, { scale: .3, opacity: 0, duration: .3 }, at(.4) + .95); sfx(at(.74), 'ding', .7);
  } else if (k == 4) {
    gbg(YL); const q = BUB('?', 900, 420, 110), m1 = BUB('오늘도 한 장, 같이 읽어요', 480, 330, 50), m2 = BUB('당신이 자랑스러워요', 880, 560, 50), ck = TXT('✓', 1560, 330, 190, MT, 300);
    if (!/[?&]v10=1/.test(location.search)) pop(q, l.s + .1); tl.to(q, { rotation: 8, duration: .12, yoyo: true, repeat: 5, ease: 'sine.inOut' }, at(.08)); tl.to(q, { scale: .3, opacity: 0, duration: .3, ease: 'power2.in' }, at(.26)); pop(m1, at(.30)); sfx(at(.30), 'pop', .7); pop(m2, at(.46)); sfx(at(.46), 'pop', .7); pop(ck, at(.58)); sfx(at(.58), 'ding', .7);   // 10단계(소진): 마지막 문구 유지 0.9 → 1.6초
  } else {
    gbg(PKc); const m1 = BUB('오늘도 한 장, 같이 읽어요', 480, 330, 50), m2 = BUB('당신이 자랑스러워요', 880, 560, 50);
    const road = hid(g.appendChild(el('div', '', { position: 'absolute', left: '400px', top: '534px', width: '1120px', height: '12px', borderRadius: '6px', background: 'linear-gradient(90deg,' + YL + ',' + PKc + ',' + MT + ')', boxShadow: '0 0 40px #fff9', transformOrigin: '0 50%' })));
    const xs = [520, 760, 1000, 1240], nm = ['나', '엄마', '청년', '할머니'], dc = [YL, BL, OR, PU], os = nm.map((n, i) => ORB(n, xs[i], 450, 70, dc[i])); const fin = TXT('<span style="color:' + PKc + '">함께</span> 걷는 길', 960, 400, 170, '#fff');
    if (!TX1) gsap.set([m1, m2], { opacity: 1 });   // 12-09: 접히는 가로선 이음이면 앞 장면 말풍선을 다시 띄우지 않음
    tl.to([m1, m2], { opacity: 0, scale: .2, duration: .5, ease: 'power2.in' }, l.s + .1); sfx(l.s + .1, 'whoosh', .5);
    tl.fromTo(road, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .9, ease: 'power2.inOut', immediateRender: false }, at(.1)); os.forEach((d, i) => orb(d, at(.3) + i * .12)); sfx(at(.3), 'tick', 1.6);
    tl.to([road, ...os], { opacity: 0, duration: .4 }, at(.78)); foldText(fin, at(.8)); sfx(at(.9), 'ding', .8);
  }
  tl.fromTo(cam, { scale: 1 }, { scale: 1.02, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(g, { opacity: 0, duration: .9 }, T.total - .9);
}
[1, 2, 3, 4, 5].forEach(k => { BUILDERS['c19k_' + k] = (tl, T) => c19k(tl, T, k); });


// 20번 ① 장면 샘플 3가지(2026-12-09): a 접힌 줄이 펼쳐지며 희미한 얼굴들 · b 빛 알갱이가 모여 얼굴 · c 물결이 퍼지며 얼굴이 하나씩 켜짐 → 한 사람(엄마)이 밝아짐
function c20s(tl, T, v) {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', PKc = CB.pk, MT = '#34d399', YL = '#ffd25a', BL = '#6aa8ff', OR = '#fb923c', PU = '#c084fc';
  const l = LN('w23_01'), at = f => l.s + f * (l.e - l.s);
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0 }, 0); sfx(0, 'swell', .7);
  const g = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); cam.appendChild(g);
  const glow = el('div', '', { position: 'absolute', left: '480px', top: '240px', width: '960px', height: '600px', borderRadius: '50%', background: MT, filter: 'blur(120px)', opacity: 0 }); g.appendChild(glow); tl.fromTo(glow, { opacity: 0 }, { opacity: .14, duration: 1.2 }, l.s - .3); tl.to(glow, { backgroundColor: BL, duration: .8 }, at(.5));
  const xs = [500, 730, 960, 1190, 1420], nm = ['나', '청년', '엄마', '유년부', '할머니'], dc = [YL, OR, BL, YL, PU];
  const row = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '50% 50%' }); g.appendChild(row);
  const faces = nm.map((n, i) => { const r = 75, w = el('div', '', { position: 'absolute', left: (xs[i] - r) + 'px', top: (540 - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', opacity: 0 }); w.innerHTML = '<div style="position:absolute;left:-60%;top:-60%;width:220%;height:220%;border-radius:50%;background:' + dc[i] + ';opacity:.28;filter:blur(40px)"></div><div style="position:absolute;inset:0;border-radius:50%;background:#fdfcf7 url(assets/' + n + '.png) center/cover;border:5px solid ' + dc[i] + ';box-shadow:0 0 0 8px ' + dc[i] + '33,0 24px 40px rgba(0,0,0,.55)"></div>'; row.appendChild(w); return w; });
  const bar = el('div', '', { position: 'absolute', left: '480px', top: '534px', width: '960px', height: '12px', borderRadius: '6px', background: 'linear-gradient(90deg,' + PKc + ',#fff,' + MT + ')', boxShadow: '0 0 40px #fff9', opacity: 0, transformOrigin: '50% 50%' }); g.appendChild(bar);
  const DIM = .38; let z = 3; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647;
  if (v == 'a') {   // 접힌 줄 → 그 자리에서 위아래로 펼쳐져 얼굴 줄이 나타남
    tl.fromTo(bar, { opacity: 0, scaleX: .3 }, { opacity: 1, scaleX: 1, duration: .5, ease: 'expo.out', immediateRender: false }, l.s - .5); sfx(l.s - .5, 'whoosh', .5);
    tl.set(row, { scaleY: .02 }, 0); faces.forEach(f => tl.set(f, { opacity: DIM }, l.s)); tl.to(row, { scaleY: 1, duration: .85, ease: 'expo.out' }, l.s); tl.to(bar, { opacity: 0, duration: .45 }, l.s + .05);
  } else if (v == 'b') {   // 빛 알갱이가 모여 얼굴 하나하나가 됨
    faces.forEach((f, i) => { for (let k = 0; k < 22; k++) { const sx = xs[i] + (rnd() - .5) * 900, sy = 540 + (rnd() - .5) * 700, ex = xs[i] + (rnd() - .5) * 120, ey = 540 + (rnd() - .5) * 120, d = el('div', '', { position: 'absolute', left: ex + 'px', top: ey + 'px', width: '11px', height: '11px', borderRadius: '50%', background: k % 3 ? dc[i] : '#fff', boxShadow: '0 0 14px ' + dc[i], opacity: 0 }); g.appendChild(d);
        const st = l.s - .45 + i * .08 + rnd() * .3; tl.set(d, { opacity: 1, x: sx - ex, y: sy - ey }, st); tl.to(d, { x: 0, y: 0, duration: .7, ease: 'power3.out' }, st); tl.to(d, { opacity: 0, duration: .25 }, st + .72); }
      tl.fromTo(f, { opacity: 0, scale: .4 }, { opacity: DIM, scale: 1, duration: .55, ease: 'back.out(2)', immediateRender: false }, l.s + .35 + i * .08); }); sfx(l.s - .3, 'whoosh', .5);
  } else {   // 가운데에서 물결이 퍼지고, 얼굴이 가운데부터 좌우로 하나씩 켜짐
    for (let k = 0; k < 3; k++) { const rg = el('div', '', { position: 'absolute', left: '810px', top: '390px', width: '300px', height: '300px', borderRadius: '50%', border: '5px solid ' + MT, opacity: 0 }); g.appendChild(rg); tl.fromTo(rg, { opacity: .8, scale: .3 }, { opacity: 0, scale: 6, duration: 1.2, ease: 'power2.out', immediateRender: false }, l.s - .4 + k * .3); }
    sfx(l.s - .4, 'whoosh', .5); [2, 1, 3, 0, 4].forEach((i, o) => tl.fromTo(faces[i], { opacity: 0, scale: .2 }, { opacity: DIM, scale: 1, duration: .55, ease: 'back.out(2)', immediateRender: false }, l.s + .1 + o * .15));
  }
  // 한 사람(엄마)이 가운데에서 밝아짐, 나머지는 사라짐
  const star = faces[2]; tl.to(star, { opacity: 1, scale: 1.9, duration: .8, ease: 'power3.out' }, at(.55)); faces.forEach((f, i) => { if (i != 2) tl.to(f, { opacity: 0, scale: .6, duration: .5, ease: 'power2.in' }, at(.72)); }); sfx(at(.6), 'ding', .7);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.02, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(g, { opacity: 0, duration: .9 }, T.total - .9);
}
BUILDERS.c20s_a = (tl, T) => c20s(tl, T, 'a'); BUILDERS.c20s_b = (tl, T) => c20s(tl, T, 'b'); BUILDERS.c20s_c = (tl, T) => c20s(tl, T, 'c');


// 20번 확정 방식 「나」(빛 알갱이가 모여 만들어짐) — ① ~ ⑤, 마지막 글자만 접힌 줄에서 펼쳐짐 (2026-12-09)
function c32poster(tl, S, O, TMp) {
  const cam = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '960px 540px' }); S.insertBefore(cam, S.firstChild); gsap.set(cam, { opacity: 0 }); tl.set(cam, { opacity: 1 }, 0);
  const lay = (k, x, y, w, h, css) => { const im = el('img', '', Object.assign({ position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', opacity: 0 }, css || {})); im.src = (window.POSTER_DIR || 'stills/poster/') + k + (AN && /^(p[1-4]|tag[1-3])$/.test(k) ? '_an' : '') + (k == 'bg' ? '.jpg' : '.png'); cam.appendChild(im); return im; };
  const FADE = 'linear-gradient(#000 30%, transparent 46%)', PX4 = [285, 735, 1185, 1635], V = ({ A: [.8, 1.15, 1.1, 1.1, 1.2], B: [.76, 1.28, 1.2, 1.2, 1.35], C: [.78, 1.22, 1.15, 1.3, 1.28] })[new URLSearchParams(location.search).get('pv') || 'B'], K = V[0], sP = V[1], sT = V[2], sG = V[3], sB = V[4];
  const stars = lay('stars', 0, 0, 1920, 1080), spark = lay('spark', 0, 0, 1920, 1080, { filter: 'hue-rotate(-125deg) saturate(.6)' }), dots = lay('dots', 0, 0, 1920, 1080), ph = [], pl = [], ds = [];
  for (let i = 0; i < 4; i++) { ph.push(lay('p' + (i + 1), PX4[i] - 200, 346, 400, 784, { transformOrigin: '50% 100%', webkitMaskImage: FADE, maskImage: FADE })); pl.push(lay('a' + (i + 1), PX4[i] - 158.5, 201, 317, 80)); ds.push(lay('d' + (i + 1), PX4[i] - 118, 264, 236, 38)); }

  const PD = (window.POSTER_DIR || 'stills/poster/'), FF = 'Pretendard, sans-serif', DN = ['영아부', '유아부', '유치부', '유년부', '초등부', '중등부', '고등부', '청년부', '장년부'], DXs = [312, 484, 655, 827, 998, 1169, 1341, 1513, 1683], DCs = ['#f5b942', '#f59e0b', '#f0693f', '#e53e3e', '#b84aa0', '#8b5cf6', '#3b6fe0', '#18a9c2', '#22b35a'];
  const mkBand = () => { const w = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', opacity: 0 }); cam.appendChild(w);
    w.appendChild(el('div', '', { position: 'absolute', left: '615px', top: '771px', width: '690px', height: '66px', borderRadius: '33px', border: '5px solid #3df2a6', boxSizing: 'border-box', background: 'rgba(8,60,48,.55)' }));
    [['엄마', 676], ['친구', 872]].forEach(([n, x]) => { const i = el('img', '', { position: 'absolute', left: (x - 25) + 'px', top: '779px', width: '50px', height: '50px', borderRadius: '50%', border: '3px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7' }); i.src = 'assets/' + n + '.png'; w.appendChild(i); });
    [['가족팀', 758, 36, '#fff', 800], ['친구팀', 954, 36, '#fff', 800], ['직접 만들어 함께 모아요', 1146, 24, '#cfe3df', 600]].forEach(([tx, x, fs, c, fw]) => w.appendChild(el('div', '', { position: 'absolute', left: (x - 160) + 'px', width: '320px', top: (804 - fs * .62) + 'px', textAlign: 'center', font: fw + ' ' + fs + 'px ' + FF, color: c, whiteSpace: 'nowrap' }, tx)));
    return w; };
  const mkKids = () => { const w = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', opacity: 0 }); cam.appendChild(w);
    kwPill(w, '<b>누구나</b>, 함께', '#ffd25a', 836 + (sB - 1) * 70 + 13, 26, true);   // 12-13 사용자: 위(가족팀 줄)와 아래(하나의 말씀 · 하나의 팀) 사이 가운데로 — 이전엔 위 줄에 붙어 있었음
    /* 연령대 사진 삭제 */ [].forEach((x, i) => { const cx = x * .96; const im = el('img', '', { position: 'absolute', left: (cx - 31) + 'px', top: '835px', width: '62px', height: '62px', borderRadius: '50%', border: '4px solid ' + DCs[i], boxSizing: 'border-box', background: '#fdfcf7' }); im.src = 'assets/' + ['영아부', '유아부', '유치부', '유년부', '초등부', '청소년', '친구', '청년', '할머니'][i] + '.png'; w.appendChild(im);
      w.appendChild(el('div', '', { position: 'absolute', left: (cx - 60) + 'px', width: '120px', top: '902px', textAlign: 'center', font: '800 24px ' + FF, color: '#fff', whiteSpace: 'nowrap' }, DN[i])); });
    return w; };
  ds.forEach(d => { d.style.display = 'none'; }); gsap.set(dots, { y: 17 });
  // 12-13 사용자: 가운데 큰 「성경말씀」이 뿌옇게 보임 → 그림(title.png, 번짐이 구워져 있고 확대하면 흐려짐) 대신 글자로 그려 또렷하게(번짐 없음)
  const title = (() => { const d = el('div', '', { position: 'absolute', left: '573px', top: '20px', width: '773px', height: '116px', lineHeight: '116px', textAlign: 'center', whiteSpace: 'nowrap', font: '900 60px Pretendard, sans-serif', color: '#fbfbf8', letterSpacing: '-1px', opacity: 0 }); const sp = el('span', '', { display: 'inline-block' }, '도전<span style="color:#22b35e">!</span><span style="color:#3b7cf0">!</span><span style="color:#ff6fae">!</span> <span style="color:#3df2a6">성경말씀</span> 플랫폼'); d.appendChild(sp); cam.appendChild(d); const w = sp.offsetWidth; if (w) d.style.fontSize = (60 * 773 / w) + 'px'; return d; })(), band = mkBand(), kids = mkKids(), tags = [637, 959, 1284].map((cx, i) => lay('tag' + (i + 1), 0, 0, 1920, 1080, { transformOrigin: cx + 'px 990px' }));
  const tagW = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '960px 990px' }); cam.appendChild(tagW); tags.forEach(e => tagW.appendChild(e));
  const low = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); cam.appendChild(low); [].concat(ph, pl, ds, [dots, band, kids, tagW]).forEach(e => low.appendChild(e)); cam.__low = low; cam.__title = title;   // 12-10 끝 장면 시안(&ed=1): 아래쪽을 한 묶음으로(모래처럼 사라짐)
  const to = (e, o, t, d, ease) => tl.to(e, Object.assign({ duration: d || .8, ease: ease || 'power2.out' }, o), t);
  // 카메라: 한 번만 물러남(1.18 → 1.0), 이후 아주 느린 푸시
  tl.set(cam, { scale: K }, 0);
  to(stars, { opacity: 1 }, 0, 2.6); to(spark, { opacity: 1 }, .4, 2.6); tl.fromTo(spark, { scale: .96, transformOrigin: '50% 50%' }, { scale: 1.05, duration: 3, yoyo: true, repeat: 4, ease: 'sine.inOut', immediateRender: false }, 0);
  // 1) 폰 · 알약 · 설명
  if (!(TMp && TMp.noPh)) ph.forEach((p, i) => tl.fromTo(p, { opacity: 0 }, { opacity: 1, duration: .35, immediateRender: false }, 3.0 + i * .08));   // noPh: 상자 → 폰 전환 시안이 폰을 직접 드러냄
  cam.__ph = ph;
  const PLT = i => (TMp && TMp.titleAt != null) ? 4.6 + i * .65 : 3.3 + i * .5;
  pl.forEach((p, i) => { tl.fromTo(p, { opacity: 0, scaleX: .08 * sP, scaleY: .5 * sP }, { opacity: 1, scaleX: sP, scaleY: sP, duration: .7, ease: 'back.out(1.7)', immediateRender: false }, PLT(i));  });
  to(dots, { opacity: 1 }, 5.5, 1.0); if (!(TMp && TMp.noTitle)) { if (TMp && TMp.titleAt != null) { tl.fromTo(title, { opacity: 0, scaleX: sT, scaleY: .03 }, { opacity: 1, scaleX: sT, scaleY: sT, duration: .9, ease: 'expo.out', immediateRender: false }, TMp.titleAt); sfx(O + TMp.titleAt + .1, 'ding', .7); } else tl.fromTo(title, { opacity: 0, scaleX: .3, scaleY: .3 * 1 }, { opacity: 1, scaleX: sT, scaleY: sT, duration: .9, ease: 'back.out(1.6)', immediateRender: false }, 5.7); }   // 12-10: 제목이 제일 먼저(접힌 줄에서 펼침)   // noTitle: 제목은 끝(m13_4)에 한 번만
  // 2) 가족팀 · 친구팀 띠
  tl.fromTo(band, { opacity: 0, scaleX: .1 * sB, scaleY: .4 * sB }, { opacity: 1, scaleX: sB, scaleY: sB, duration: .8, ease: 'back.out(1.7)', immediateRender: false }, (TMp ? TMp.band : 5.0));
  // 3) 얼굴 줄
  tl.fromTo(kids, { opacity: 0, scaleX: .1 * sB, scaleY: .4 * sB }, { opacity: 1, scaleX: sB, scaleY: sB, duration: .8, ease: 'back.out(1.7)', immediateRender: false }, (TMp ? TMp.kids : 7.0));
  // 4) 하나의 말씀 · 하나의 팀 · 하나의 도전
  tags.forEach((e, i) => { tl.fromTo(e, AN ? { opacity: 0, y: 22 } : { opacity: 0, scale: .3 }, Object.assign({ opacity: 1, duration: .5, immediateRender: false }, AN ? { y: 0, ease: 'power2.out' } : { scale: 1, ease: 'back.out(3)' }), (TMp ? TMp.tag[i] : 9.4 + i * .7)); sfx(O + (TMp ? TMp.tag[i] : 9.4 + i * .7), 'pop', .5); });   // 8단계: 목소리(「하나의 말씀 · 팀 · 도전」)와 겹쳐 효과음이 17dB 크게 튐 → .9 에서 .5 로
  gsap.set(tagW, { scale: sG }); gsap.set(title, { scale: sT, transformOrigin: '387px 58px' }); gsap.set(band, { scale: sB, transformOrigin: '960px 804px' }); gsap.set(kids, { scale: sB, transformOrigin: '960px ' + (865 + (sB - 1) * 70) + 'px' });
  // 완성 뒤 숨쉬기
  tl.to(pl, { y: -8, duration: .9, yoyo: true, repeat: 5, ease: 'sine.inOut', stagger: .1 }, 8.6); tl.to(kids, { y: -8, duration: 1.0, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 8.2);
  sfx(O, 'swell', .5); sfx(O + .5, 'whoosh', .6); sfx(O + 7.0, 'pop', .7); [0, 1, 2, 3].forEach(i => sfx(O + PLT(i), 'pop', .6)); if (!(TMp && TMp.titleAt != null)) sfx(O + 5.7, 'ding', .7); sfx(O + 5.0, 'ding', .7);  sfx(O + 11.6, 'bell', .6);
  return cam;
}
function c20k(tl, T, k) {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', PKc = CB.pk, MT = '#34d399', YL = '#ffd25a', BL = '#6aa8ff', OR = '#fb923c', PU = '#c084fc';
  const IDS = { 1: 'w23_01', 2: 'w23_02', 3: 'w24_01', 4: 'w24_02', 5: 'w24_03', 45: 'w24_02', 23: 'w23_02', 100: 'w23_01', 201: 'w25_01', 202: 'w25_01', 203: 'w25_01', 300: 'w25_01', 401: 'w27_02', 402: 'w27_02', 403: 'w27_02', 500: 'w27_02', 600: 'w27_02', 701: 'w29_01t', 702: 'w29_01t', 703: 'w29_01t', 800: 'w29_01t', 901: 'w30_01', 902: 'w30_01', 903: 'w30_01', 1001: 'm13_1t', 1002: 'm13_1t', 1003: 'm13_1t', 1101: 'w32_01', 1500: 'm13_1t', 1301: 'w33_01', 1401: 'w35_01', 1402: 'w35_01', 1403: 'w35_01', 1302: 'w33_01', 1303: 'w33_01', 1200: 'w23_01', 1102: 'w32_01', 1103: 'w32_01' }, l = (LN(IDS[k]) || LN('m13_1n')), at = f => l.s + f * (l.e - l.s);
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: k == 4 || k == 45 ? 1 : 0 }, { opacity: 1, duration: 2.0 }, 0); sfx(0, 'swell', .7);
  const g = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); cam.appendChild(g);
  const hid = d => { d.style.opacity = 0; return d; }; let keep = null; const TAIL = '<div style="position:absolute;left:50%;bottom:-10px;width:26px;height:26px;background:#fffdf7;transform:translateX(-50%) rotate(45deg);border-radius:0 0 6px 0"></div>';
  let z = 11; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647;
  const gbg = c => { const d = hid(el('div', '', { position: 'absolute', left: '480px', top: '240px', width: '960px', height: '600px', borderRadius: '50%', background: c, filter: 'blur(120px)' })); g.insertBefore(d, g.firstChild); tl.fromTo(d, { opacity: 0 }, { opacity: .04, duration: 1.2 }, l.s - .3); return d; };
  const ORB = (n, x, y, r, c) => { const w = hid(el('div', '', { position: 'absolute', left: (x - r) + 'px', top: (y - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px' })); w.innerHTML = '<div style="position:absolute;left:-60%;top:-60%;width:220%;height:220%;border-radius:50%;background:' + c + ';opacity:.015;filter:blur(40px)"></div><div style="position:absolute;inset:0;border-radius:50%;background:#fdfcf7 url(assets/' + n + '.png) center/cover;border:5px solid ' + c + ';box-shadow:0 24px 40px rgba(0,0,0,.55)"></div>'; g.appendChild(w); return w; };
  const PHONE = (cx, cy) => { const e = hid(el('div', '', { position: 'absolute', left: (cx - 99) + 'px', top: (cy - 187) + 'px', width: '198px', height: '374px', borderRadius: '40px', background: 'linear-gradient(160deg,#1b2740,#0d1526)', border: '7px solid #e8eefc', boxShadow: '0 20px 40px rgba(0,0,0,.5),0 0 50px ' + PKc + '66', transformOrigin: '50% 50%' })); e.innerHTML = '<div style="position:absolute;left:15px;top:26px;right:15px;bottom:26px;border-radius:24px;background:linear-gradient(160deg,#143a3a,#0c2230)"></div>'; g.appendChild(e); return e; };
  const BUB = (t, x, y, sz = 50) => hid(g.appendChild(el('div', '', { position: 'absolute', left: x + 'px', top: y + 'px', padding: '16px 36px', borderRadius: '40px', background: '#fffdf7', color: '#0f1f3a', font: '700 ' + sz + 'px ' + F, boxShadow: '0 14px 30px rgba(0,0,0,.4)', whiteSpace: 'nowrap', transformOrigin: '50% 50%' }, t)));
  const ENV = (cx, cy, sc) => { const e = hid(el('div', '', { position: 'absolute', left: (cx - 240) + 'px', top: (cy - 160) + 'px', width: '480px', height: '320px', borderRadius: '36px', background: 'linear-gradient(160deg,#fffdf7,#f4ead6)', boxShadow: '0 24px 50px rgba(0,0,0,.55),0 0 60px ' + PKc + '77', transformOrigin: '50% 50%', overflow: 'hidden' })); e.innerHTML = '<div style="position:absolute;inset:0;clip-path:polygon(0 0,50% 58%,100% 0,100% 11%,50% 70%,0 11%);background:' + PKc + '55"></div><div style="position:absolute;left:50%;top:64%;transform:translate(-50%,-50%);font:900 58px ' + F + ';color:' + PKc + ';line-height:1"></div><div style="position:absolute;inset:6px;border-radius:30px;border:4px solid ' + PKc + '66"></div>'; g.appendChild(e); gsap.set(e, { scale: sc }); return e; };
  const TXT = (t, x, y, sz, c, w = 1500) => hid(g.appendChild(el('div', '', { position: 'absolute', left: (x - w / 2) + 'px', top: y + 'px', width: w + 'px', textAlign: 'center', font: '800 ' + sz + 'px ' + F, color: c, letterSpacing: '-2px', whiteSpace: 'nowrap', textShadow: '0 0 34px ' + c + '66', transformOrigin: '50% 55%' }, t)));
  const BAR = (x, y, w) => hid(g.appendChild(el('div', '', { position: 'absolute', left: x + 'px', top: (y - 6) + 'px', width: w + 'px', height: '12px', borderRadius: '6px', background: 'linear-gradient(90deg,' + YL + ',' + PKc + ',' + MT + ')', boxShadow: '0 0 40px #fff9', transformOrigin: '0 50%' })));
  const STEP = (x, y, c) => hid(g.appendChild(el('div', '', { position: 'absolute', left: (x - 26) + 'px', top: (y - 40) + 'px', width: '52px', height: '80px', borderRadius: '30px', background: c, boxShadow: '0 0 30px ' + c })));
  // 빛 알갱이가 사방에서 모여 (cx,cy) 에 요소가 만들어짐
  const dust = (cx, cy, n, t, cols) => { for (let i = 0; i < n; i++) { const ex = cx + (rnd() - .5) * 160, ey = cy + (rnd() - .5) * 160, sx = ex + (rnd() - .5) * 1200, sy = ey + (rnd() - .5) * 700, d = el('div', '', { position: 'absolute', left: ex + 'px', top: ey + 'px', width: '11px', height: '11px', borderRadius: '50%', background: i % 3 ? cols[i % cols.length] : '#fff', boxShadow: '0 0 14px ' + cols[i % cols.length], opacity: 0 }); g.appendChild(d); const st = t + rnd() * .3; tl.set(d, { opacity: 1, x: sx - ex, y: sy - ey }, st); tl.to(d, { x: 0, y: 0, duration: .7, ease: 'power3.out' }, st); tl.to(d, { opacity: 0, duration: .25 }, st + .72); } sfx(t, 'whoosh', .4); };
  const make = (d, cx, cy, t, cols, sc = 1, n = 40) => { dust(cx, cy, n, t, cols); tl.fromTo(d, { opacity: 0, scale: .4 * sc }, { opacity: 1, scale: sc, duration: .55, ease: 'back.out(2)', immediateRender: false }, t + .45); };
  const pop = (d, t, sc = 1) => tl.fromTo(d, { opacity: 0, scale: .3, y: 20 }, { opacity: 1, scale: sc, y: 0, duration: .6, ease: 'back.out(2)', immediateRender: false }, t);
  const rings = (cx, cy, t, c, n = 3) => { for (let i = 0; i < n; i++) { const rg = el('div', '', { position: 'absolute', left: (cx - 150) + 'px', top: (cy - 150) + 'px', width: '300px', height: '300px', borderRadius: '50%', border: '5px solid ' + c, opacity: 0 }); g.appendChild(rg); tl.fromTo(rg, { opacity: .8, scale: .3 }, { opacity: 0, scale: 3.6, duration: 1.1, ease: 'power2.out', immediateRender: false }, t + i * .28); } };
  const unfold = (c, cx, cy, w, t) => { c.style.transformOrigin = '50% 50%'; const b = el('div', '', { position: 'absolute', left: (cx - w / 2) + 'px', top: (cy - 6) + 'px', width: w + 'px', height: '12px', borderRadius: '6px', background: 'linear-gradient(90deg,' + PKc + ',#fff,' + MT + ')', boxShadow: '0 0 40px #fff9', opacity: 0, transformOrigin: '50% 50%' }); g.appendChild(b); tl.fromTo(b, { opacity: 0, scaleX: .3 }, { opacity: 1, scaleX: 1, duration: .5, ease: 'expo.out', immediateRender: false }, t); sfx(t, 'whoosh', .5); tl.set(c, { opacity: 1, scaleY: .02 }, t + .5); tl.to(c, { scaleY: 1, duration: .8, ease: 'expo.out' }, t + .5); tl.to(b, { opacity: 0, duration: .45 }, t + .55); };
  const foldText = (tx, t) => { const r = document.createRange(); r.selectNodeContents(tx); const w = Math.max(300, r.getBoundingClientRect().width), bx = tx.getBoundingClientRect(); unfold(tx, bx.left + bx.width / 2, bx.top + bx.height * .55, w, t); };
  if (k == 1) {
    gbg(YL); const xs = [500, 730, 960, 1190, 1420], nm = ['엄마', '청년', '나_졸음', '유년부', '할머니'], dc = [BL, OR, YL, YL, PU], fs = nm.map((n, i) => ORB(n, xs[i], 540, 75, dc[i]));
    fs.forEach((f, i) => { dust(xs[i], 540, 22, l.s - .45 + i * .08, [dc[i]]); tl.fromTo(f, { opacity: 0, scale: .4 }, { opacity: .38, scale: 1, duration: .55, ease: 'back.out(2)', immediateRender: false }, l.s + .3 + i * .08); });
    tl.to(fs[2], { opacity: 1, scale: 1.9, duration: .8, ease: 'power3.out' }, at(.55)); fs.forEach((f, i) => { if (i != 2) tl.to(f, { opacity: 0, scale: .6, duration: .5, ease: 'power2.in' }, at(.72)); }); sfx(at(.6), 'ding', .7);
  } else if (k == 2) {
    gbg(YL); const me2 = ORB('나_졸음', 960, 540, 130, YL), mm = ORB('엄마', 1320, 560, 105, BL), ph = PHONE(960, 540), dots = hid(g.appendChild(el('div', '', { position: 'absolute', left: '1245px', top: '340px', width: '150px', height: '86px', borderRadius: '43px', background: '#fffdf7', boxShadow: '0 14px 30px rgba(0,0,0,.4)', transformOrigin: '50% 100%' }, TAIL + '<div class="dd" style="position:absolute;left:33px;top:34px;width:18px;height:18px;border-radius:50%;background:#0f1f3a"></div><div class="dd" style="position:absolute;left:66px;top:34px;width:18px;height:18px;border-radius:50%;background:#0f1f3a"></div><div class="dd" style="position:absolute;left:99px;top:34px;width:18px;height:18px;border-radius:50%;background:#0f1f3a"></div>')));
    make(me2, 960, 540, l.s - .35, [YL], 1, 36); tl.to(me2, { x: -360, duration: .75, ease: 'power3.inOut' }, at(.12)); make(ph, 960, 540, at(.22), [PKc], 1, 36); make(mm, 1320, 560, at(.5), [BL], 1, 28);
    pop(dots, at(.74)); dots.querySelectorAll('.dd').forEach((d, q) => { gsap.set(d, { opacity: .3 }); tl.to(d, { opacity: 1, y: -9, duration: .26, yoyo: true, repeat: 7, ease: 'sine.inOut' }, at(.86) + q * .2); }); sfx(at(.74), 'pop', .6);
  } else if (k == 3) {
    gbg(PKc); const me2 = ORB('나_졸음', 600, 540, 130, YL), mm = ORB('엄마', 1320, 560, 105, BL), ph = PHONE(960, 540), nb = hid(g.appendChild(el('div', '', { position: 'absolute', left: '1160px', top: '325px', padding: '16px 36px', borderRadius: '40px', background: '#fffdf7', color: '#0f1f3a', font: '700 50px ' + F, boxShadow: '0 14px 30px rgba(0,0,0,.4)', whiteSpace: 'nowrap', transformOrigin: '50% 100%' }, '힘내요' + TAIL))), env = ENV(1320, 380, .5), env2 = ENV(960, 330, .5), hh = TXT('♥', 600, 290, 120, PKc, 200);
    keep = me2; make(me2, 600, 540, l.s - .35, [YL], 1, 24); make(mm, 1320, 560, l.s - .3, [BL], 1, 18); make(ph, 960, 540, l.s - .3, [PKc], 1, 24);
    pop(nb, at(.12)); sfx(at(.12), 'pop', .7); tl.to(nb, { scale: .3, opacity: 0, duration: .25, ease: 'power2.in' }, at(.3)); tl.to(mm, { y: -14, duration: .25, yoyo: true, repeat: 3, ease: 'sine.inOut' }, at(.14));
    const e1 = at(.32); tl.fromTo(env, { opacity: 0, scale: .1 }, { opacity: 1, scale: .5, duration: .3, ease: 'back.out(2)', immediateRender: false }, e1); tl.to(env, { x: -170, y: -70, rotation: -10, duration: .3, ease: 'power2.out' }, e1 + .3); tl.to(env, { x: -360, y: 130, rotation: 0, duration: .3, ease: 'power2.in' }, e1 + .6); tl.to(env, { scale: .15, opacity: 0, duration: .2 }, e1 + .9);
    const t1 = e1 + 1.0; tl.to(ph, { rotation: 5, duration: .07, yoyo: true, repeat: 9, ease: 'sine.inOut', transformOrigin: '50% 50%' }, t1); rings(960, 540, t1, PKc); sfx(t1, 'tick', 1.6);
    const t2 = t1 + .5; tl.fromTo(env2, { opacity: 0, scale: .1 }, { opacity: 1, scale: .5, duration: .3, ease: 'back.out(2)', immediateRender: false }, t2); tl.to(env2, { x: -190, y: -70, rotation: -10, duration: .3, ease: 'power2.out' }, t2 + .3); tl.to(env2, { x: -360, y: 200, rotation: 0, duration: .3, ease: 'power2.in' }, t2 + .6); tl.to(env2, { scale: .2, opacity: 0, duration: .25 }, t2 + .9); pop(hh, t2 + .95); sfx(t2 + .95, 'ding', .7); dust(600, 300, 16, t2 + .85, [PKc]);
  } else if ((k >= 201 && k <= 203) || k == 300) {
    // 21번 ① 「한 사람이 깨어나면, 곁에 있던 가족도 함께 깨어나요」 시안 3가지(2026-12-09): 201 빛줄기(옆 사람으로 이어 켜짐) · 202 접힌 줄이 열림 · 203 빛 알갱이
    const xs = [400, 690, 960, 1230, 1520], nm = ['엄마', '아빠', '나_졸음', '할머니', '유년부'], dc = [BL, OR, YL, PU, YL], fam = [1, 3, 0, 4], pairs = [[2, 1], [2, 3], [1, 0], [3, 4]], RR = i => i == 2 ? 115 : 85;
    gbg(YL); const bars = [], rk = i => fam.indexOf(i);
    if (k == 201 || k == 300) pairs.forEach(([sI, dI]) => { const lf = xs[dI] < xs[sI], x0 = lf ? xs[dI] + 85 : xs[sI] + RR(sI), x1 = lf ? xs[sI] - RR(sI) : xs[dI] - 85, d = hid(g.appendChild(el('div', '', { position: 'absolute', left: x0 + 'px', top: '536px', width: (x1 - x0) + 'px', height: '8px', borderRadius: '4px', background: 'linear-gradient(90deg,' + (lf ? dc[dI] + ',#fff' : '#fff,' + dc[dI]) + ')', boxShadow: '0 0 22px ' + dc[dI], transformOrigin: lf ? '100% 50%' : '0 50%' }))); bars.push(d); });
    const line = k == 202 ? hid(g.appendChild(el('div', '', { position: 'absolute', left: '300px', top: '534px', width: '1320px', height: '12px', borderRadius: '6px', background: 'linear-gradient(90deg,' + BL + ',#fff,' + PU + ')', boxShadow: '0 0 40px #fff9', transformOrigin: '50% 50%' }))) : null;
    const os = nm.map((n, i) => ORB(n, xs[i], 540, RR(i), dc[i])), c0 = os[2], a2 = ORB(k == 300 ? '나' : '나_번쩍', 960, 540, 115, YL);
    make(c0, 960, 540, l.s - .35, [YL], 1, 40);
    const tw = at(.3); tl.set(a2, { opacity: 1 }, tw); tl.set(c0, { opacity: 0 }, tw); tl.fromTo(a2, { scale: 1.18 }, { scale: 1, duration: .45, ease: 'back.out(2)', immediateRender: false }, tw); sfx(tw, 'ding', .8); tl.to(a2, { scale: 1.05, duration: .6, yoyo: true, repeat: k == 300 ? 3 : 5, ease: 'sine.inOut' }, tw + .5);
    const wake = (f, t) => { tl.to(f, { opacity: 1, duration: .3 }, t); tl.fromTo(f, { scale: 1 }, { scale: 1.12, duration: .2, yoyo: true, repeat: 1, ease: 'sine.out', immediateRender: false }, t); sfx(t, 'pop', .6); };
    fam.forEach(i => {
      const m = rk(i), t0 = at(.34) + m * (k == 201 || k == 300 ? .24 : .15);
      if (k == 201 || k == 300) { tl.fromTo(os[i], { opacity: 0, scale: .5 }, { opacity: .3, scale: 1, duration: .45, ease: 'back.out(2)', immediateRender: false }, at(.1) + m * .07); tl.fromTo(bars[m], { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .4, ease: 'power2.inOut', immediateRender: false }, t0); wake(os[i], t0 + .35); tl.to(bars[m], { opacity: 0, duration: .4 }, t0 + .8); }
      else if (k == 202) { tl.fromTo(os[i], { opacity: 0, scaleY: .02 }, { opacity: 1, scaleY: 1, duration: .7, ease: 'expo.out', immediateRender: false }, t0 + .1); sfx(t0 + .1, 'pop', .6); }
      else { for (let q = 0; q < 16; q++) { const p = el('div', '', { position: 'absolute', left: (960 + (rnd() - .5) * 30) + 'px', top: (540 + (rnd() - .5) * 30) + 'px', width: '11px', height: '11px', borderRadius: '50%', background: q % 3 ? dc[i] : '#fff', boxShadow: '0 0 14px ' + dc[i], opacity: 0 }); g.appendChild(p); const st = t0 + rnd() * .2; tl.set(p, { opacity: 1 }, st); tl.to(p, { x: xs[i] - 960 + (rnd() - .5) * 50, y: (rnd() - .5) * 90, duration: .5, ease: 'power2.out' }, st); tl.to(p, { opacity: 0, duration: .12 }, st + .5); } tl.fromTo(os[i], { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(2)', immediateRender: false }, t0 + .55); sfx(t0 + .55, 'pop', .6); }
    });
    if (k == 202) { tl.fromTo(line, { opacity: 0, scaleX: .1 }, { opacity: 1, scaleX: 1, duration: .6, ease: 'expo.out', immediateRender: false }, at(.34)); tl.to(line, { opacity: 0, duration: .5 }, at(.34) + 1.0); sfx(at(.34), 'whoosh', .5); }
    if (k == 300) {
      // 21번(2026-12-09 사용자 수정): 서로 주고받음(여러 쌍이 동시에 오감) → 옆으로 번져 감, 놀란 얼굴 대신 일반 얼굴, 받으면 표정이 환해짐(홍조 · 반짝이)
      const L2 = LN('w26_01n'), L3 = LN('w26_02'), L4 = LN('w26_03'), A2 = f => L2.s + f * (L2.e - L2.s), A4 = f => L4.s + f * (L4.e - L4.s);
      const faces = [os[0], os[1], a2, os[3], os[4]], dec = new Map(), done = new Set();
      faces.forEach(f => { const r = parseFloat(f.style.width) / 2; f.insertAdjacentHTML('beforeend', '<div style="position:absolute;left:10%;top:58%;width:30%;height:19%;border-radius:50%;background:radial-gradient(#ff6f91,#ff6f9100 70%);opacity:0"></div><div style="position:absolute;left:60%;top:58%;width:30%;height:19%;border-radius:50%;background:radial-gradient(#ff6f91,#ff6f9100 70%);opacity:0"></div><div style="position:absolute;left:74%;top:-14%;font:900 ' + Math.round(r * .8) + 'px ' + F + ';color:#ffe28a;text-shadow:0 0 14px #ffd25a;opacity:0;line-height:1">✦</div>'); const ch = f.children; dec.set(f, [ch[ch.length - 3], ch[ch.length - 2], ch[ch.length - 1]]); });
      const glad = (f, t) => { if (done.has(f)) return; done.add(f); const [b1, b2, sp] = dec.get(f); tl.to(f, { opacity: 1, duration: .25 }, t); tl.to([b1, b2], { opacity: .85, duration: .35 }, t); tl.fromTo(f, { scale: 1 }, { scale: 1.14, duration: .2, yoyo: true, repeat: 1, ease: 'sine.out', immediateRender: false }, t); sfx(t, 'ding', .6); };
      // 봉투: x0 → x1, 얼굴 줄 위 호(apex 높이 다르게), 받는 얼굴은 도착 때 환해짐
      const arc = (x0, x1, t, sc, ap, rcv) => { const e = ENV(x0, 335, sc), dx = x1 - x0, dr = dx < 0 ? -1 : 1; tl.set(e, { opacity: 1 }, t); tl.fromTo(e, { scale: sc * .6 }, { scale: sc, duration: .15, ease: 'power2.out', immediateRender: false }, t); tl.to(e, { x: dx / 2, y: ap, rotation: dr * 10, duration: .22, ease: 'power2.out' }, t + .12); tl.to(e, { x: dx, y: 15, rotation: 0, duration: .22, ease: 'power2.in' }, t + .34); tl.to(e, { scale: sc * .6, duration: .1 }, t + .56); tl.set(e, { opacity: 0 }, t + .66); sfx(t, 'pop', .6); if (rcv) glad(rcv, t + .6); };
      tl.to(os[0], { y: -12, duration: .5, yoyo: true, repeat: 5, ease: 'sine.inOut' }, L2.s); tl.to(a2, { y: -8, duration: .55, yoyo: true, repeat: 5, ease: 'sine.inOut' }, L2.s);
      // ② 답장: 나 → 엄마
      arc(960, 400, A2(.05), .42, -90, os[0]);
      // ③ 주고받을수록: 서로 동시에 오가고, 점점 넓게
      const t3 = L3.s - .05;
      arc(400, 960, t3, .4, -10, a2); arc(960, 400, t3 + .65, .4, -190, os[0]);
      arc(690, 1230, t3 + 1.1, .4, -10, os[3]); arc(1230, 690, t3 + 1.75, .4, -190, os[1]);
      // ④ 번져 감: 나는 힘을 얻고, 빛이 양옆으로 퍼지며 모두 환해짐, 멈춘 사람(유년부)이 일어남
      tl.to(os[4], { opacity: .3, y: 25, duration: .8 }, L3.s - .2);
      tl.to(a2, { scale: 1.15, duration: .5, ease: 'back.out(2)' }, A4(.08)); dust(960, 540, 18, A4(.05), [YL]); sfx(A4(.1), 'ding', .8);
      [[0, A4(.48)], [1, A4(.48)], [2, A4(.62)]].forEach(([m, t]) => { tl.fromTo(bars[m], { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .35, ease: 'power2.inOut', immediateRender: false }, t); tl.to(bars[m], { opacity: 0, duration: .4 }, t + .8); });
      glad(os[1], A4(.48) + .3); glad(os[0], A4(.62) + .3);
      // 멈춘 사람(유년부): 할머니가 보낸 봉투를 받고, 어둡던 얼굴이 제 자리(얼굴 줄 높이)로 부드럽게 돌아와 환해짐
      const tR = A4(.7); arc(1230, 1520, tR, .4, -10, os[4]); tl.to(os[4], { opacity: 1, y: 0, duration: .7, ease: 'back.out(1.3)' }, tR + .6);
      // 끝 구간: 얼굴이 살짝 위아래로 흔들림
      [os[0], os[1], os[3], a2].forEach(f => tl.to(f, { y: '-=8', duration: .7, yoyo: true, repeat: 5, ease: 'sine.inOut' }, tR + .2)); tl.to(os[4], { y: '-=8', duration: .7, yoyo: true, repeat: 3, ease: 'sine.inOut' }, tR + 1.5);
    }
  } else if (k >= 401 && k <= 403) {
    // 22번 ① 「한 사람에게 간 응원이, 가족에게, 친구에게, 우리 모임 전체로 번져 가요」 시안 3가지(2026-12-09): 401 빛 알갱이 · 402 빛줄기 가지치기 · 403 봉투 갈라짐
    const NS = [
      { n: '엄마', x: 630, y: 540, r: 62, c: BL, p: -1 }, { n: '할머니', x: 1290, y: 540, r: 62, c: PU, p: -1 }, { n: '아빠', x: 960, y: 330, r: 62, c: OR, p: -1 },
      { n: '친구', x: 400, y: 380, r: 55, c: MT, p: 0 }, { n: '청년', x: 1520, y: 380, r: 55, c: PKc, p: 1 }, { n: '청소년', x: 400, y: 700, r: 55, c: OR, p: 0 }, { n: '유년부', x: 1520, y: 700, r: 55, c: YL, p: 1 },
      { n: '영아부', x: 700, y: 170, r: 48, c: YL, p: 3 }, { n: '유아부', x: 1220, y: 170, r: 48, c: YL, p: 4 }, { n: '유치부', x: 700, y: 910, r: 48, c: YL, p: 5 }, { n: '초등부', x: 1220, y: 910, r: 48, c: YL, p: 6 }];
    gbg(YL); const me = ORB('나', 960, 540, 85, YL); make(me, 960, 540, l.s - .35, [YL], 1, 40);
    const fs = NS.map(o => ORB(o.n, o.x, o.y, o.r, o.c)), bls = fs.map(f => { f.insertAdjacentHTML('beforeend', '<div style="position:absolute;left:10%;top:58%;width:30%;height:19%;border-radius:50%;background:radial-gradient(#ff6f91,#ff6f9100 70%);opacity:0"></div><div style="position:absolute;left:60%;top:58%;width:30%;height:19%;border-radius:50%;background:radial-gradient(#ff6f91,#ff6f9100 70%);opacity:0"></div>'); const ch = f.children; return [ch[ch.length - 2], ch[ch.length - 1]]; });
    const arrive = (idx, t) => { t += .12; tl.fromTo(fs[idx], { opacity: 0 }, { opacity: 1, duration: .18, immediateRender: false }, t); tl.fromTo(fs[idx], { scale: .5 }, { scale: 1, duration: .45, ease: 'back.out(2)', immediateRender: false }, t); tl.to(bls[idx], { opacity: .85, duration: .35 }, t + .25); sfx(t, 'pop', .6); };
    const P = idx => NS[idx].p < 0 ? [960, 540] : [NS[NS[idx].p].x, NS[NS[idx].p].y];
    NS.forEach((o, idx) => {
      const ring = idx < 3 ? 0 : idx < 7 ? 1 : 2, t0 = at(ring == 0 ? .15 + idx * .07 : ring == 1 ? .42 + (idx - 3) * .06 : .7 + (idx - 7) * .05), [px, py] = P(idx), pr = o.p < 0 ? 85 : NS[o.p].r, ddx = o.x - px, ddy = o.y - py, ll = Math.hypot(ddx, ddy), ux = ddx / ll, uy = ddy / ll;
      if (k == 401) { for (let q = 0; q < 14; q++) { const d = el('div', '', { position: 'absolute', left: (px + (rnd() - .5) * 20) + 'px', top: (py + (rnd() - .5) * 20) + 'px', width: '10px', height: '10px', borderRadius: '50%', background: q % 3 ? o.c : '#fff', boxShadow: '0 0 12px ' + o.c, opacity: 0 }); g.appendChild(d); const st = t0 + rnd() * .15; tl.set(d, { opacity: 1 }, st); tl.to(d, { x: o.x - px + (rnd() - .5) * 40, y: o.y - py + (rnd() - .5) * 40, duration: .5, ease: 'power2.out' }, st); tl.to(d, { opacity: 0, duration: .12 }, st + .5); } arrive(idx, t0 + .5); }
      else if (k == 402) { const sx = px + ux * (pr + 6), sy = py + uy * (pr + 6), len = ll - pr - o.r - 12, d = hid(g.appendChild(el('div', '', { position: 'absolute', left: sx + 'px', top: (sy - 3) + 'px', width: len + 'px', height: '6px', borderRadius: '3px', background: 'linear-gradient(90deg,#fff,' + o.c + ')', boxShadow: '0 0 18px ' + o.c, transformOrigin: '0 50%' }))); gsap.set(d, { rotation: Math.atan2(ddy, ddx) * 180 / Math.PI }); tl.fromTo(d, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .38, ease: 'power2.inOut', immediateRender: false }, t0); arrive(idx, t0 + .42); }
      else { const sc = [.2, .17, .15][ring], ew = 240 * sc, sx = px + ux * (pr + ew + 16), sy = py + uy * (pr + ew + 16), ex = o.x - ux * (o.r + ew + 16), ey = o.y - uy * (o.r + ew + 16), sg = idx % 2 ? 1 : -1, mx = (sx + ex) / 2 - uy * 70 * sg - sx, my = (sy + ey) / 2 + ux * 70 * sg - sy, e = ENV(sx, sy, sc); tl.set(e, { opacity: 1 }, t0); tl.to(e, { x: mx, y: my, rotation: sg * 14, duration: .25, ease: 'power1.out' }, t0); tl.to(e, { x: ex - sx, y: ey - sy, rotation: 0, duration: .25, ease: 'power1.in' }, t0 + .25); tl.set(e, { opacity: 0 }, t0 + .52); arrive(idx, t0 + .5); }
    });
    [me].concat(fs).forEach((f, q) => tl.to(f, { y: '-=' + (k == 402 ? 6 : 14), duration: .8, yoyo: true, repeat: 5, ease: 'sine.inOut' }, at(.9) + (q % 4) * .12));
    [0, 1].forEach(w => [me].concat(fs).forEach((f, q) => tl.to(f, { scale: 1.1, duration: .3, yoyo: true, repeat: 1, ease: 'sine.inOut' }, at(.95) + w * 1.3 + (q == 0 ? 0 : q < 4 ? .25 : q < 8 ? .5 : .75))));
  } else if (k == 500) {
    // 22번 전체(2026-12-09): ① 번져 감(2안 · 선 유지) → ② 길이 넓어짐(화면이 물러나며 더 바깥 사람들이 이어짐) → ③ 영아부부터 장년부까지 누구나(빛의 물결)
    const L2 = LN('w27_03'), L3 = LN('w28_01'), A2 = f => L2.s + f * (L2.e - L2.s), A3 = f => L3.s + f * (L3.e - L3.s);
    const NS = [
      { n: '엄마', x: 630, y: 540, r: 62, c: BL, p: -1 }, { n: '할머니', x: 1290, y: 540, r: 62, c: PU, p: -1 }, { n: '아빠', x: 960, y: 330, r: 62, c: OR, p: -1 },
      { n: '친구', x: 400, y: 380, r: 55, c: MT, p: 0 }, { n: '청년', x: 1520, y: 380, r: 55, c: PKc, p: 1 }, { n: '청소년', x: 400, y: 700, r: 55, c: OR, p: 0 }, { n: '유년부', x: 1520, y: 700, r: 55, c: YL, p: 1 },
      { n: '영아부', x: 700, y: 170, r: 48, c: YL, p: 3 }, { n: '유아부', x: 1220, y: 170, r: 48, c: YL, p: 4 }, { n: '유치부', x: 700, y: 910, r: 48, c: YL, p: 5 }, { n: '초등부', x: 1220, y: 910, r: 48, c: YL, p: 6 }];
    const world = g.appendChild(el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '50% 50%' })), net = world.appendChild(el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '50% 50%' })), sky = g.insertBefore(el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }), world);
    const me = ORB('나', 960, 540, 85, YL); net.appendChild(me); make(me, 960, 540, l.s - .35, [YL], 1, 40);
    const blushHTML = '<div style="position:absolute;left:10%;top:58%;width:30%;height:19%;border-radius:50%;background:radial-gradient(#ff6f91,#ff6f9100 70%);opacity:0"></div><div style="position:absolute;left:60%;top:58%;width:30%;height:19%;border-radius:50%;background:radial-gradient(#ff6f91,#ff6f9100 70%);opacity:0"></div>';
    const mkFace = (n, x, y, r, c, host) => { const f = ORB(n, x, y, r, c); if (host) host.appendChild(f); f.insertAdjacentHTML('beforeend', blushHTML); const ch = f.children; return { f, bl: [ch[ch.length - 2], ch[ch.length - 1]] }; };
    const fs = NS.map(o => mkFace(o.n, o.x, o.y, o.r, o.c, net));
    const arrive = (F, t) => { t += .12; tl.fromTo(F.f, { opacity: 0 }, { opacity: 1, duration: .18, immediateRender: false }, t); tl.fromTo(F.f, { scale: .5 }, { scale: 1, duration: .45, ease: 'back.out(2)', immediateRender: false }, t); tl.to(F.bl, { opacity: .85, duration: .35 }, t + .25); sfx(t, 'pop', .6); };
    const branch = (host, px, py, pr, x, y, r, c, t0) => { const dx = x - px, dy = y - py, ll = Math.hypot(dx, dy), ux = dx / ll, uy = dy / ll, sx = px + ux * (pr + 6), sy = py + uy * (pr + 6), len = ll - pr - r - 12, d = hid(host.appendChild(el('div', '', { position: 'absolute', left: sx + 'px', top: (sy - 3) + 'px', width: len + 'px', height: '6px', borderRadius: '3px', background: 'linear-gradient(90deg,#fff,' + c + ')', boxShadow: '0 0 18px ' + c, transformOrigin: '0 50%' }))); gsap.set(d, { rotation: Math.atan2(dy, dx) * 180 / Math.PI }); tl.fromTo(d, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .38, ease: 'power2.inOut', immediateRender: false }, t0); };
    NS.forEach((o, idx) => { const ring = idx < 3 ? 0 : idx < 7 ? 1 : 2, t0 = at(ring == 0 ? .15 + idx * .07 : ring == 1 ? .42 + (idx - 3) * .06 : .7 + (idx - 7) * .05), pp = o.p < 0 ? [960, 540, 85] : [NS[o.p].x, NS[o.p].y, NS[o.p].r]; branch(net, pp[0], pp[1], pp[2], o.x, o.y, o.r, o.c, t0); arrive(fs[idx], t0 + .42); });
    // ② 길이 넓어짐: 지금까지의 그림이 물러나고(0.62배), 바깥에 더 많은 사람이 이어짐
    const SC = .78, S = (x, y) => [960 + (x - 960) * SC, 540 + (y - 540) * SC];
    tl.to(net, { scale: SC, duration: 1.1, ease: 'power2.inOut' }, A2(.02));
    const NM = ['아빠', '청년', '할머니', '엄마', '청소년', '친구', '영아부', '유아부'], CL = [OR, PKc, PU, BL, OR, MT, YL, YL];
    const OUT = NM.map((n, q) => { const par = NS[3 + q], sp = S(par.x, par.y), dx = sp[0] - 960, dy = sp[1] - 540, dl = Math.hypot(dx, dy); return { n, x: Math.max(80, Math.min(1840, sp[0] + dx / dl * 210)), y: Math.max(130, Math.min(950, sp[1] + dy / dl * 210)), p: 3 + q, c: CL[q], sp, pr: par.r * SC }; });
    const outF = OUT.map((o, q) => { const F = mkFace(o.n, o.x, o.y, 38, o.c, world), t0 = A2(.45) + q * .07; branch(world, o.sp[0], o.sp[1], o.pr, o.x, o.y, 38, o.c, t0); arrive(F, t0 + .42); return F; });
    // ③ 우주(2026-12-09 사용자 「나」 확정): 10초부터 화면이 확 물러나 나무가 가운데 작은 별무리가 되고, 작은 점(별)이 사방으로 늘어남
    const all = fs.map((F, q) => ({ F, x: S(NS[q].x, NS[q].y)[0] })).concat([{ F: { f: me }, x: 960 }]).concat(outF.map((F, q) => ({ F, x: OUT[q].x })));
    const tZ = L3.s - .1; tl.to(world, { scale: .3, duration: 2.7, ease: 'power3.inOut' }, tZ); sfx(tZ, 'whoosh', .8); sfx(tZ + .3, 'swell', .6);
    const PALS = ['#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffe28a', '#ffaacd', '#82f0c3', '#a0c8ff', '#ffc88c'];
    const stars = []; const gs = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd()); for (let q = 0; q < 2600; q++) { const uni = rnd() < .5, x = uni ? 60 + rnd() * 1800 : 960 + gs() * 520, y = uni ? 100 + rnd() * 880 : 520 + gs() * 250; if (!(50 < x && x < 1870 && 100 < y && y < 980)) continue; { const dd = Math.hypot((x - 960) / 420, (y - 520) / 270); if (dd < 1 && rnd() > dd * dd) continue; } stars.push({ x, y, d: Math.hypot((x - 960) / 1.55, (y - 520) / .58), r: [1.4, 1.4, 1.8, 1.8, 2.3, 2.9, 3.8][Math.floor(rnd() * 7)], c: PALS[Math.floor(rnd() * PALS.length)], a: .35 + rnd() * .65 }); }
    stars.sort((p, q) => p.d - q.d); stars.forEach((st, q) => { const dEl = el('div', '', { position: 'absolute', left: (st.x - st.r) + 'px', top: (st.y - st.r) + 'px', width: 2 * st.r + 'px', height: 2 * st.r + 'px', borderRadius: '50%', background: st.c, opacity: 0 }); sky.appendChild(dEl); const t0 = tZ + .3 + Math.pow(q / stars.length, .8) * 2.2; tl.fromTo(dEl, { opacity: 0, scale: .2 }, { opacity: st.a, scale: 1, duration: .35, ease: 'back.out(2)', immediateRender: false }, t0); if (q % 4 == 0) tl.to(dEl, { opacity: st.a * .3, duration: .7 + (q % 7) * .1, yoyo: true, repeat: 7, ease: 'sine.inOut' }, t0 + .6); if (q % 5 == 0) tl.fromTo(dEl, { scale: 1 }, { scale: 1.6, duration: .3, yoyo: true, repeat: 1, ease: 'sine.inOut', immediateRender: false }, A3(.5) + st.x / 1920 * 1.2); });
    all.forEach((o, q) => tl.to(o.F.f, { y: '-=6', duration: .8, yoyo: true, repeat: 5, ease: 'sine.inOut' }, A3(.85) + (q % 5) * .1));
    // ④ 마무리(2026-12-09 사용자): 15초부터 나무와 별이 한 점으로 줄고, 점에서 동서남북으로 접힌 선이 쏘아지며(위아래 짧게 · 좌우 길게) 모두 사라져 검은 화면으로 끝남
    const tE = L3.e + .6; tl.to(world, { scale: .012, duration: 1.3, ease: 'power3.in' }, tE); tl.to(sky, { scale: .04, opacity: 0, duration: 1.3, ease: 'power3.in' }, tE); sfx(tE, 'whoosh', .7);
    const dot = hid(g.appendChild(el('div', '', { position: 'absolute', left: '950px', top: '530px', width: '20px', height: '20px', borderRadius: '50%', background: '#fff', transformOrigin: '50% 50%' }))); const tB = tE + 1.25;
    tl.set(world, { opacity: 0 }, tB); tl.fromTo(dot, { opacity: 1, scale: .3 }, { scale: 1.2, duration: .25, ease: 'back.out(3)', immediateRender: false }, tB - .05); tl.to(dot, { opacity: 0, scale: .2, duration: .25 }, tB + .3); sfx(tB, 'ding', .9);
    const FL = (x, y, w, h, vert, org, c) => { const d = hid(g.appendChild(el('div', '', { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', borderRadius: '5px', background: 'linear-gradient(' + (vert ? '180deg' : '90deg') + ',' + c + ')', boxShadow: '0 0 30px #fff9', transformOrigin: org }))); tl.fromTo(d, { opacity: 1, [vert ? 'scaleY' : 'scaleX']: 0 }, { [vert ? 'scaleY' : 'scaleX']: 1, duration: .38, ease: 'expo.out', immediateRender: false }, tB); tl.to(d, { opacity: 0, duration: .45, ease: 'power2.in' }, tB + .5); return d; };
    FL(60, 536, 900, 8, false, '100% 50%', PKc + ',#fff'); FL(960, 536, 900, 8, false, '0 50%', '#fff,' + MT); FL(956, 270, 8, 270, true, '50% 100%', PKc + ',#fff'); FL(956, 540, 8, 270, true, '50% 0', '#fff,' + MT); sfx(tB, 'whoosh', .6);
  } else if (k == 600) {
    // 22번 최종(2026-12-09): 풍선 다발 디자인(시안 다) + 10초부터 우주처럼 물러남 + 한 점 → 접힌 선 4갈래 → 검은 화면 마무리
    const L2 = LN('w27_03'), L3 = LN('w28_01'), A2 = f => L2.s + f * (L2.e - L2.s), A3 = f => L3.s + f * (L3.e - L3.s);
    const world = g.appendChild(el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '50% 50%' })), sky = g.insertBefore(el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }), world), strs = world.appendChild(el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }));
    const H0 = [960, 735], blushHTML = '<div style="position:absolute;left:10%;top:58%;width:30%;height:19%;border-radius:50%;background:radial-gradient(#ff6f91,#ff6f9100 70%);opacity:0"></div><div style="position:absolute;left:60%;top:58%;width:30%;height:19%;border-radius:50%;background:radial-gradient(#ff6f91,#ff6f9100 70%);opacity:0"></div>';
    const me = ORB('나', 960, 830, 92, YL); world.appendChild(me); make(me, 960, 830, l.s - .35, [YL], 1, 40);
    const balloon = (n, x, y, r, c, t0, al = 1) => { const f = ORB(n, x, y, r, c); world.appendChild(f); f.insertAdjacentHTML('beforeend', blushHTML + '<div style="position:absolute;left:50%;top:100%;margin-top:2px;transform:translateX(-50%);width:0;height:0;border-left:9px solid transparent;border-right:9px solid transparent;border-bottom:14px solid ' + c + '"></div>'); const ch = f.children, bl = [ch[ch.length - 3], ch[ch.length - 2]]; const tx = x, ty = y + r + 16, len = Math.hypot(tx - H0[0], ty - H0[1]), ang = Math.atan2(ty - H0[1], tx - H0[0]) * 180 / Math.PI;
      const sd = hid(strs.appendChild(el('div', '', { position: 'absolute', left: H0[0] + 'px', top: (H0[1] - 1.5) + 'px', width: len + 'px', height: '3px', borderRadius: '2px', background: 'linear-gradient(90deg,#ffffffaa,' + c + ')', transformOrigin: '0 50%' }))); gsap.set(sd, { rotation: ang });
      tl.set(f, { opacity: 1 }, t0); tl.fromTo(f, { x: H0[0] - x, y: H0[1] - r - 16 - y, scale: .3 }, { x: 0, y: 0, scale: 1, duration: .65, ease: 'power2.out', immediateRender: false }, t0); tl.set(sd, { opacity: al }, t0); tl.fromTo(sd, { scaleX: 0 }, { scaleX: 1, duration: .65, ease: 'power2.out', immediateRender: false }, t0); tl.to(bl, { opacity: .85, duration: .35 }, t0 + .55); sfx(t0 + .45, 'pop', .6); return f; };
    const R1 = [['엄마', 690, 540, 66, BL], ['아빠', 960, 420, 66, OR], ['할머니', 1230, 540, 66, PU]], R2 = [['친구', 470, 560, 58, MT], ['청소년', 760, 250, 58, OR], ['청년', 1160, 250, 58, PKc], ['유년부', 1450, 560, 58, YL]], R3 = [['영아부', 300, 390, 50, YL], ['유아부', 560, 210, 50, YL], ['유치부', 1360, 210, 50, YL], ['초등부', 1620, 390, 50, YL]], R4 = [['아빠', 170, 640, 44, OR], ['엄마', 1750, 640, 44, BL], ['할머니', 350, 800, 44, PU], ['청년', 1570, 800, 44, PKc]];
    R1.forEach((o, q) => balloon(o[0], o[1], o[2], o[3], o[4], at(.2) + q * .08)); R2.forEach((o, q) => balloon(o[0], o[1], o[2], o[3], o[4], at(.45) + q * .06)); R3.forEach((o, q) => balloon(o[0], o[1], o[2], o[3], o[4], at(.7) + q * .05, .75)); R4.forEach((o, q) => balloon(o[0], o[1], o[2], o[3], o[4], at(.85) + q * .04, .6));
    // ② 넓어짐: 화면이 0.78배로 물러나고 바깥에 풍선이 더 이어짐
    tl.to(world, { scale: .78, duration: 1.1, ease: 'power2.inOut' }, A2(.02));
    [['엄마', -20, 430, BL], ['아빠', -50, 760, OR], ['할머니', 190, 960, PU], ['청년', 1940, 430, PKc], ['청소년', 1970, 760, OR], ['친구', 1730, 960, MT], ['영아부', 420, 30, YL], ['유아부', 1500, 30, YL]].forEach((o, q) => balloon(o[0], o[1], o[2], 44, o[3], A2(.45) + q * .07, .5));
    const tZ = L3.s - .1; tl.to(world, { scale: .3, duration: 2.7, ease: 'power3.inOut' }, tZ); sfx(tZ, 'whoosh', .8); sfx(tZ + .3, 'swell', .6);
    const PALS = ['#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffe28a', '#ffaacd', '#82f0c3', '#a0c8ff', '#ffc88c'];
    const stars = []; const gs = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd()); for (let q = 0; q < 2600; q++) { const uni = rnd() < .5, x = uni ? 60 + rnd() * 1800 : 960 + gs() * 520, y = uni ? 100 + rnd() * 880 : 520 + gs() * 250; if (!(50 < x && x < 1870 && 100 < y && y < 980)) continue; { const dd = Math.hypot((x - 960) / 420, (y - 520) / 270); if (dd < 1 && rnd() > dd * dd) continue; } stars.push({ x, y, d: Math.hypot((x - 960) / 1.55, (y - 520) / .58), r: [1.4, 1.4, 1.8, 1.8, 2.3, 2.9, 3.8][Math.floor(rnd() * 7)], c: PALS[Math.floor(rnd() * PALS.length)], a: .35 + rnd() * .65 }); }
    stars.sort((p, q) => p.d - q.d); stars.forEach((st, q) => { const dEl = el('div', '', { position: 'absolute', left: (st.x - st.r) + 'px', top: (st.y - st.r) + 'px', width: 2 * st.r + 'px', height: 2 * st.r + 'px', borderRadius: '50%', background: st.c, opacity: 0 }); sky.appendChild(dEl); const t0 = tZ + .3 + Math.pow(q / stars.length, .8) * 2.2; tl.fromTo(dEl, { opacity: 0, scale: .2 }, { opacity: st.a, scale: 1, duration: .35, ease: 'back.out(2)', immediateRender: false }, t0); if (q % 4 == 0) tl.to(dEl, { opacity: st.a * .3, duration: .7 + (q % 7) * .1, yoyo: true, repeat: 7, ease: 'sine.inOut' }, t0 + .6); if (q % 5 == 0) tl.fromTo(dEl, { scale: 1 }, { scale: 1.6, duration: .3, yoyo: true, repeat: 1, ease: 'sine.inOut', immediateRender: false }, A3(.5) + st.x / 1920 * 1.2); });
    // ④ 마무리(2026-12-09 사용자): 15초부터 나무와 별이 한 점으로 줄고, 점에서 동서남북으로 접힌 선이 쏘아지며(위아래 짧게 · 좌우 길게) 모두 사라져 검은 화면으로 끝남
    const tE = L3.e + .6; tl.to(world, { scale: .012, duration: 1.3, ease: 'power3.in' }, tE); tl.to(sky, { scale: .04, opacity: 0, duration: 1.3, ease: 'power3.in' }, tE); sfx(tE, 'whoosh', .7);
    const dot = hid(g.appendChild(el('div', '', { position: 'absolute', left: '950px', top: '530px', width: '20px', height: '20px', borderRadius: '50%', background: '#fff', transformOrigin: '50% 50%' }))); const tB = tE + 1.25;
    tl.set(world, { opacity: 0 }, tB); tl.fromTo(dot, { opacity: 1, scale: .3 }, { scale: 1.2, duration: .25, ease: 'back.out(3)', immediateRender: false }, tB - .05); tl.to(dot, { opacity: 0, scale: .2, duration: .25 }, tB + .3); sfx(tB, 'ding', .9);
    const FL = (x, y, w, h, vert, org, c) => { const d = hid(g.appendChild(el('div', '', { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', borderRadius: '5px', background: 'linear-gradient(' + (vert ? '180deg' : '90deg') + ',' + c + ')', boxShadow: '0 0 30px #fff9', transformOrigin: org }))); tl.fromTo(d, { opacity: 1, [vert ? 'scaleY' : 'scaleX']: 0 }, { [vert ? 'scaleY' : 'scaleX']: 1, duration: .38, ease: 'expo.out', immediateRender: false }, tB); tl.to(d, { opacity: 0, duration: .45, ease: 'power2.in' }, tB + .5); return d; };
    FL(60, 536, 900, 8, false, '100% 50%', PKc + ',#fff'); FL(960, 536, 900, 8, false, '0 50%', '#fff,' + MT); FL(956, 270, 8, 270, true, '50% 100%', PKc + ',#fff'); FL(956, 540, 8, 270, true, '50% 0', '#fff,' + MT); sfx(tB, 'whoosh', .6); tl.to([bl, ct], { opacity: 0, duration: .5 }, tB);
    const cov = hid(g.appendChild(el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', background: '#000', zIndex: 85 }))); if (SJ) keep = cov; tl.to(cov, { opacity: 1, duration: .7 }, tB + .5);
  } else if (k >= 701 && k <= 703) {
    // 29번(4막 시작) 앞부분 시안 3가지(2026-12-09): 22번 끝 검은 화면에서 「도전!!!성경말씀」이 나타남 — 701 점에서 접힌 선이 펼쳐져 글자 · 702 별빛이 모여 글자 · 703 네 갈래 선이 가운데로 모여 글자
    const TT = '도전<span style="color:#22b35e">!</span><span style="color:#3b7cf0">!</span><span style="color:#e8458f">!</span>성경말씀', fin = TXT(TT, 960, 440, 190, '#fff', 1700);
    if (k == 701) {
      const dot = hid(g.appendChild(el('div', '', { position: 'absolute', left: '950px', top: '530px', width: '20px', height: '20px', borderRadius: '50%', background: '#fff', transformOrigin: '50% 50%' })));
      tl.fromTo(dot, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(3)', immediateRender: false }, l.s - .5); tl.to(dot, { scale: 1.6, duration: .35, yoyo: true, repeat: 1, ease: 'sine.inOut' }, l.s - .05); tl.to(dot, { opacity: 0, duration: .25 }, l.s + .45); sfx(l.s - .5, 'pop', .8);
      foldText(fin, l.s + .15); sfx(l.s + .2, 'whoosh', .6);
    } else if (k == 702) {
      // 글자 모양 그대로 모래가 모임(2026-12-09 사용자): 획 자리로 알갱이가 날아가 모래 글씨가 되고, 같은 자리에서 단단한 글자로 바뀜
      const cvW = 1700, cvH = 300, cv = document.createElement('canvas'); cv.width = cvW; cv.height = cvH; const cx = cv.getContext('2d'); cx.font = '800 190px Pretendard, sans-serif'; cx.textBaseline = 'middle'; try { cx.letterSpacing = '-2px'; } catch (e) { }
      const segs = [['도전', '#ffffff'], ['!', '#22b35e'], ['!', '#3b7cf0'], ['!', '#e8458f'], ['성경말씀', '#ffffff']], ws = segs.map(sg => cx.measureText(sg[0]).width), tw = ws.reduce((p, q) => p + q, 0); let xx = (cvW - tw) / 2; segs.forEach((sg, q) => { cx.fillStyle = sg[1]; cx.fillText(sg[0], xx, cvH / 2); xx += ws[q]; });
      const img = cx.getImageData(0, 0, cvW, cvH).data, px = []; for (let y = 0; y < cvH; y += 3) for (let x = 0; x < cvW; x += 3) { const o = (y * cvW + x) * 4; if (img[o + 3] > 140) px.push([x, y, 'rgb(' + img[o] + ',' + img[o + 1] + ',' + img[o + 2] + ')']); }
      cv.style.cssText = 'position:absolute;left:110px;top:' + (440 + 95 - cvH / 2) + 'px;width:' + cvW + 'px;height:' + cvH + 'px;opacity:0'; g.appendChild(cv); window.__cv29 = cv;
      const pick = px.length > 2200 ? px.filter((_, q) => rnd() < 2200 / px.length) : px;
      pick.forEach(([x, y, col]) => { const tx = 110 + x, ty = 440 + 95 - cvH / 2 + y, sx = 960 + (rnd() - .5) * 2200, sy = 540 + (rnd() - .5) * 740, d = el('div', '', { position: 'absolute', left: (tx - 2.5) + 'px', top: (ty - 2.5) + 'px', width: '5px', height: '5px', borderRadius: '50%', background: col, opacity: 0 }); g.appendChild(d); const st = l.s - .5 + (x / cvW) * .9 + rnd() * .3; tl.set(d, { opacity: 1, x: sx - tx, y: sy - ty }, st); tl.to(d, { x: 0, y: 0, duration: .85, ease: 'power3.out' }, st); tl.to(d, { opacity: 0, duration: .45 }, l.s + 1.75); });
      sfx(l.s - .5, 'whoosh', .6); tl.fromTo(cv, { opacity: 0 }, { opacity: 1, duration: .6, ease: 'power1.out', immediateRender: false }, l.s + 1.6); sfx(l.s + 1.7, 'ding', .7);
    } else {
      const LN4 = (x, y, w, h, vert, c, fx, fy) => { const d = hid(g.appendChild(el('div', '', { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', borderRadius: '5px', background: 'linear-gradient(' + (vert ? '180deg' : '90deg') + ',' + c + ')', boxShadow: '0 0 30px #fff9' }))); tl.set(d, { opacity: 1 }, l.s - .55); tl.fromTo(d, { x: fx, y: fy }, { x: 0, y: 0, duration: .75, ease: 'power3.out', immediateRender: false }, l.s - .55); tl.to(d, { opacity: 0, duration: .3 }, l.s + .35); return d; };
      LN4(60, 536, 900, 8, false, CB.pk + ',#fff', -1000, 0); LN4(960, 536, 900, 8, false, '#fff,#34d399', 1000, 0); LN4(956, 270, 8, 270, true, CB.pk + ',#fff', 0, -520); LN4(956, 540, 8, 270, true, '#fff,#34d399', 0, 520);
      sfx(l.s - .55, 'whoosh', .7); foldText(fin, l.s + .25); sfx(l.s + .25, 'ding', .8);
    }
    tl.to(k == 702 ? window.__cv29 : fin, { scale: 1.04, duration: 1.2, yoyo: true, repeat: 2, ease: 'sine.inOut' }, l.s + 2.2);
  } else if (k == 800) {
    // 29번 전체(2026-12-09 「나」 확정): ① 글자 모양 모래 → 「도전!!!성경말씀」 ② 하루 5분(타이머 고리) · 폰 바로가기(아이콘이 홈 화면에 들어감)
    const L2 = LN('w29_02'), A2 = f => L2.s + f * (L2.e - L2.s);
      // 글자 모양 그대로 모래가 모임(2026-12-09 사용자): 획 자리로 알갱이가 날아가 모래 글씨가 되고, 같은 자리에서 단단한 글자로 바뀜
      const cvW = 1700, cvH = 300, cv = document.createElement('canvas'); cv.width = cvW; cv.height = cvH; const cx = cv.getContext('2d'); cx.font = '800 190px Pretendard, sans-serif'; cx.textBaseline = 'middle'; try { cx.letterSpacing = '-2px'; } catch (e) { }
      const segs = [['도전', '#ffffff'], ['!', '#22b35e'], ['!', '#3b7cf0'], ['!', '#e8458f'], ['성경말씀', '#ffffff']], ws = segs.map(sg => cx.measureText(sg[0]).width), tw = ws.reduce((p, q) => p + q, 0); let xx = (cvW - tw) / 2; segs.forEach((sg, q) => { cx.fillStyle = sg[1]; cx.fillText(sg[0], xx, cvH / 2); xx += ws[q]; });
      const img = cx.getImageData(0, 0, cvW, cvH).data, px = []; for (let y = 0; y < cvH; y += 3) for (let x = 0; x < cvW; x += 3) { const o = (y * cvW + x) * 4; if (img[o + 3] > 140) px.push([x, y, 'rgb(' + img[o] + ',' + img[o + 1] + ',' + img[o + 2] + ')']); }
      cv.style.cssText = 'position:absolute;left:110px;top:' + (440 + 95 - cvH / 2) + 'px;width:' + cvW + 'px;height:' + cvH + 'px;opacity:0'; g.appendChild(cv); window.__cv29 = cv;
      const pick = px.length > 2200 ? px.filter((_, q) => rnd() < 2200 / px.length) : px;
      pick.forEach(([x, y, col]) => { const tx = 110 + x, ty = 440 + 95 - cvH / 2 + y, sx = 960 + (rnd() - .5) * 2200, sy = 540 + (rnd() - .5) * 740, d = el('div', '', { position: 'absolute', left: (tx - 2.5) + 'px', top: (ty - 2.5) + 'px', width: '5px', height: '5px', borderRadius: '50%', background: col, opacity: 0 }); g.appendChild(d); const st = l.s - .5 + (x / cvW) * .9 + rnd() * .3; tl.set(d, { opacity: 1, x: sx - tx, y: sy - ty }, st); tl.to(d, { x: 0, y: 0, duration: .85, ease: 'power3.out' }, st); tl.to(d, { opacity: 0, duration: .35 }, Math.max(st + 1.0, l.s + .75 + .9 * x / cvW)); });   // 12-10: 알갱이가 도착하는 대로 그 자리에서 글자로 바뀜(멈춤 없음)
      sfx(l.s - .5, 'whoosh', .6); cv.style.setProperty('--m', '0%'); cv.style.webkitMaskImage = cv.style.maskImage = 'linear-gradient(90deg,#000 calc(var(--m) - 12%),transparent var(--m))'; tl.set(cv, { opacity: 1 }, l.s + .55); tl.fromTo(cv, { '--m': '0%' }, { '--m': '112%', duration: 1.15, ease: 'none', immediateRender: false }, l.s + .55); sfx(l.s + 1.6, 'ding', .7);   // 12-10: 모래가 모이는 물결을 따라 왼쪽부터 단단한 글자로
      const tt = window.__cv29;
      // ② 하루 5분이면 충분해요
      tl.to(tt, { opacity: 0, scale: .9, duration: .4, ease: 'power2.in' }, L2.s - (SJ ? .15 : .5));
      const RC = [620, 540], ring = hid(g.appendChild(el('div', '', { position: 'absolute', left: (RC[0] - 170) + 'px', top: (RC[1] - 170) + 'px', width: '340px', height: '340px' }))); ring.innerHTML = '<svg width="340" height="340" viewBox="0 0 340 340"><circle cx="170" cy="170" r="140" fill="none" stroke="#ffffff22" stroke-width="18"/><circle id="r5" cx="170" cy="170" r="140" fill="none" stroke="#ff4fa3" stroke-width="18" stroke-linecap="round" stroke-dasharray="880" stroke-dashoffset="880" transform="rotate(-90 170 170)"/></svg><div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:800 120px ' + F + ';color:#fff;letter-spacing:-3px">5<span style="font-size:64px;margin-left:6px">분</span></div>';
      const r5 = ring.querySelector('#r5');
      tl.fromTo(ring, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(2)', immediateRender: false }, L2.s + (SJ ? .3 : .1)); tl.to(r5, { strokeDashoffset: 0, duration: 1.6, ease: 'power1.inOut' }, L2.s + .35); sfx(L2.s + .1, 'pop', .7); sfx(L2.s + 2.0, 'ding', .7);
      // 폰에 바로가기만 만들어 두세요
      const PH = hid(g.appendChild(el('div', '', { position: 'absolute', left: '1130px', top: '250px', width: '300px', height: '560px', borderRadius: AN ? '24px' : '48px', background: 'linear-gradient(160deg,#1b2740,#0d1526)', border: '8px solid #e8eefc', boxShadow: '0 24px 50px rgba(0,0,0,.5)' })));
      const ICC = ['#6aa8ff', '#fb923c', '#c084fc', '#34d399', '#ffd25a', '#ff4fa3', '#6aa8ff', '#fb923c', '#c084fc', '#34d399'], slots = []; for (let q = 0; q < 12; q++) { const cx = q % 3, cy = Math.floor(q / 3), x = 26 + cx * 90, y = 60 + cy * 100; slots.push([x, y]); if (q == 7) continue; PH.appendChild(el('div', '', { position: 'absolute', left: x + 'px', top: y + 'px', width: '64px', height: '64px', borderRadius: '16px', background: ICC[q % ICC.length], opacity: .38 })); }
      const ICO = hid(PH.appendChild(el('div', '', { position: 'absolute', left: '0px', top: '0px', width: '64px', height: '64px', borderRadius: '16px', background: '#0a1020', border: '3px solid #fff', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 18px ' + F, color: '#fff', textAlign: 'center', lineHeight: '1.1' }, '도전<span style="color:#22b35e">!</span><span style="color:#3b7cf0">!</span><span style="color:#e8458f">!</span>'))), slot = slots[7], tx = slot[0], ty = slot[1];
      tl.to(ring, { x: -120, duration: .8, ease: 'power2.inOut' }, A2(.45)); tl.fromTo(PH, { opacity: 0, x: 220, scale: 1.35 }, { opacity: 1, x: 0, scale: 1.35, duration: .8, ease: 'power3.out', immediateRender: false }, A2(.45)); sfx(A2(.45), 'whoosh', .6);
      gsap.set(ICO, { left: tx + 'px', top: ty + 'px', transformOrigin: '50% 50%' }); tl.fromTo(ICO, { opacity: 0, scale: 1.8, y: -90 }, { opacity: 1, scale: 1, y: 0, duration: .55, ease: 'bounce.out', immediateRender: false }, A2(.66)); sfx(A2(.66) + .45, 'pop', .9); tl.fromTo(ICO, { scale: 1 }, { scale: 1.18, duration: .22, yoyo: true, repeat: 1, ease: 'sine.out', immediateRender: false }, A2(.66) + .75);
      tl.to([ring, PH, ICO], { y: '-=8', duration: .8, yoyo: true, repeat: 3, ease: 'sine.inOut' }, A2(.9));
  } else if (k >= 901 && k <= 903) {
    // 30번 「시작은 다섯 걸음이면 돼요」 시안 3가지(2026-12-09): 901 걷는 길 · 902 계단 · 903 징검다리 — 「나」가 다섯 걸음을 하나씩 밟을 때마다 단계가 켜짐
    const Ls = LN('w30_01'), L2 = LN('w30_02n'), L3 = LN('w30_05t'), LB = ['회원가입', '바로가기 설치', '부서 참여', '첫 미션 시작', '가족팀 만들기'], CC = [BL, OR, PU, MT, PKc];
    const TS = [.034, .174, .457, .765].map(f => L2.s + f * (L2.e - L2.s) - .15).concat([L3.s + .52 * (L3.e - L3.s) - .15]);   // 10단계(소진): 문장 길이에 비례(연화 값과 같은 비율)
    if (new URLSearchParams(location.search).has('halo')) gbg(YL); const nd = [];
    if (k == 901) { for (let q = 0; q < 5; q++) nd.push({ x: 300 + q * 340, y: 600, my: 500, ly: 705 }); const road = BAR(150, 600, 1620); road.dataset.self = 1; tl.fromTo(road, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .9, ease: 'power2.inOut', immediateRender: false }, Ls.s - .1); }
    else if (k == 902) { for (let q = 0; q < 5; q++) { const top = 720 - q * 80; nd.push({ x: 300 + q * 330, y: top + 70, top, my: top - 75, ly: top + 70 }); } }
    else { const ys = [730, 650, 730, 650, 730]; for (let q = 0; q < 5; q++) nd.push({ x: 300 + q * 330, y: ys[q], my: ys[q] - 120, ly: ys[q] + 112 }); const rv = hid(g.appendChild(el('div', '', { position: 'absolute', left: '130px', top: '300px', width: '1660px', height: '560px' }))); const pts = [[-130, ys[0] - 300]].concat(ys.map((y, q) => [300 + q * 330 - 130, y - 300])).concat([[1660, ys[4] - 300]]); let d = 'M' + pts[0][0] + ' ' + (pts[0][1] - 0); for (let q = 1; q < pts.length - 1; q++) { const mx = (pts[q][0] + pts[q + 1][0]) / 2, my = (pts[q][1] + pts[q + 1][1]) / 2; d += ' Q' + pts[q][0] + ' ' + pts[q][1] + ' ' + mx + ' ' + my; } d += ' T' + pts[pts.length - 1][0] + ' ' + pts[pts.length - 1][1]; rv.innerHTML = '<svg width="1660" height="560" viewBox="0 0 1660 560"><path d="' + d + '" fill="none" stroke="#6aa8ff" stroke-width="86" stroke-linecap="round" opacity=".22"/></svg>'; tl.fromTo(rv, { opacity: 0 }, { opacity: 1, duration: .8, immediateRender: false }, Ls.s - .1); }
    const els = nd.map((o, q) => { let n; if (k == 902) { n = hid(g.appendChild(el('div', '', { position: 'absolute', left: (o.x - 125) + 'px', top: o.top + 'px', width: '250px', height: (860 - o.top) + 'px', borderRadius: '24px 24px 0 0', background: CC[q] + '55', border: '4px solid ' + CC[q], boxSizing: 'border-box' }))); n.innerHTML = '<div style="position:absolute;left:0;right:0;top:12px;text-align:center;font:800 62px ' + F + ';color:#fff;line-height:1">' + (q + 1) + '</div>'; } else { n = hid(g.appendChild(el('div', '', { position: 'absolute', left: (o.x - 58) + 'px', top: (o.y - 58) + 'px', width: '116px', height: '116px', borderRadius: '50%', background: CC[q] + '55', border: '5px solid ' + CC[q], boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 64px ' + F, color: '#fff' }, String(q + 1)))); }
      const lb = hid(g.appendChild(el('div', '', { position: 'absolute', left: (o.x - 190) + 'px', top: (k == 902 ? o.top + 84 : o.ly - 30) + 'px', width: '380px', textAlign: 'center', font: '800 ' + (k == 902 ? 36 : 46) + 'px ' + F, color: '#fff', whiteSpace: 'nowrap', transformOrigin: '50% 50%' }, LB[q]))); return { n, lb }; });
    els.forEach((e, q) => tl.fromTo(e.n, { opacity: 0, scale: .4 }, { opacity: .45, scale: 1, duration: .4, ease: 'back.out(2)', immediateRender: false }, Ls.s + .1 + q * .28)); sfx(Ls.s + .1, 'tick', 1.6);
    const me = ORB('나', nd[0].x, nd[0].my, 60, YL); tl.fromTo(me, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(2)', immediateRender: false }, Ls.s + 1.0);
    TS.forEach((t, q) => { if (q > 0) { const dx = nd[q].x - nd[q - 1].x, dy = nd[q].my - nd[q - 1].my; tl.to(me, { x: '+=' + dx, duration: .44, ease: 'power1.inOut' }, t - .3); tl.to(me, { y: '+=' + (dy - 90), duration: .22, ease: 'sine.out' }, t - .3); tl.to(me, { y: '+=90', duration: .22, ease: 'sine.in' }, t - .08); }
      const e = els[q]; tl.to(e.n, { opacity: 1, duration: .25 }, t + .12); tl.fromTo(e.n, { scale: 1 }, { scale: 1.14, duration: .2, yoyo: true, repeat: 1, ease: 'sine.out', immediateRender: false }, t + .12); tl.fromTo(e.lb, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .45, ease: 'expo.out', immediateRender: false }, t + .15); sfx(t + .12, 'ding', .7); });
    { let AD = new URLSearchParams(location.search).get('ad'); if (!AD && window.SCENE == 'c30s_a') AD = 'mid'; if (AD == 'none') AD = null;   // 30번 본편: 길 + 주소 알약을 화면 가운데 덩어리로(2026-12-12 사용자 확정, 끄기 &ad=none)
        // 6단계: 30번에 주소 알약(시안: ad=top 위쪽 가운데 · ad=bot 아래쪽 가운데)
      if (AD == 'mid') gsap.set(g, { y: -120 });   // 길 + 주소를 한 덩어리로 화면 가운데로(시안)
      if (AD) { const pill = hid(g.appendChild(el('div', '', { position: 'absolute', left: '480px', top: (AD == 'top' ? 280 : 840) + 'px', width: '960px', height: '110px', borderRadius: '55px', border: '5px solid #6fe0b8', background: 'rgba(111,224,184,.12)', boxSizing: 'border-box', textAlign: 'center', font: '800 56px/100px ' + F, color: '#fff', whiteSpace: 'nowrap', boxShadow: '0 0 50px rgba(111,224,184,.3)' }, '<span style="color:rgba(255,255,255,.55);font-weight:600">https://</span>wordcamp.co.kr')));
        tl.fromTo(pill, { opacity: 0, y: AD == 'top' ? -16 : 16 }, { opacity: 1, y: 0, duration: .7, ease: 'power2.out', immediateRender: false }, TS[0] + .1); sfx(TS[0] + .1, 'ding', .7); } }
    const tF = TS[4] + .4; [me].concat(els.map(e => e.n)).forEach((f, q) => tl.to(f, { y: '-=14', duration: .7, yoyo: true, repeat: 5, ease: 'sine.inOut' }, tF + (q % 3) * .1));
  } else if (k >= 1401 && k <= 1403) {
    // 35번 「지금까지 시청해 주셔서 감사합니다.」 시안 3가지(2026-12-09): 1401 클로버 + 교회 이름(수미상관) · 1402 얼굴 열 명 한 줄 · 1403 큰 「나」가 인사
    const O = t => l.s + t, PK2 = '#ff4fa3';
    gbg(MT);
    const t1 = TXT('지금까지 시청해 주셔서', 960, k == 1402 ? 210 : (k == 1403 ? 520 : 540), 64, '#cfe3f5', 1500), t2 = TXT('감사합니다', 960, k == 1402 ? 300 : (k == 1403 ? 600 : 620), 150, '#fff', 1500);
    tl.fromTo(t1, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .7, ease: 'power3.out', immediateRender: false }, O(.15));
    foldText(t2, O(1.2)); sfx(O(1.3), 'stamp', .8);
    if (k == 1401) {
      const co = cloverEl(g, 960, 300, 330), t3 = TXT('잠실새내교회', 960, 820, 56, '#6fe0b8', 1500); t3.style.letterSpacing = '6px';
      co.stem.style.strokeDasharray = '70'; co.stem.style.strokeDashoffset = '70'; tl.set(co.stem, { opacity: 1 }, .2); tl.to(co.stem, { strokeDashoffset: 0, duration: .8, ease: 'power1.inOut' }, .2); sfx(.2, 'whoosh', .4);   // 12-10: 줄기가 먼저 그려지고 그 끝에서 잎이 하나씩 붙음
      co.leaves.forEach((g2, i) => tl.fromTo(g2, { scale: 0, opacity: 0, svgOrigin: g2.dataset.o }, { scale: 1, opacity: 1, svgOrigin: g2.dataset.o, duration: .6, ease: 'back.out(2)', immediateRender: false }, 1.0 + i * .28)); [0, 1, 2, 3].forEach(i => sfx(1.05 + i * .28, 'ding', .5 + i * .08));
      tl.fromTo(t3, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .8, ease: 'power2.out', immediateRender: false }, O(2.4)); sfx(O(2.4), 'bell', .6);
      tl.to(co.root, { scale: 1.09, rotation: 5, duration: 1.0, yoyo: true, repeat: 5, ease: 'sine.inOut', svgOrigin: '960 300' }, O(1.6));
    } else if (k == 1402) {
      const NM = ['영아부', '유아부', '유치부', '유년부', '초등부', '청소년', '청년', '엄마', '아빠', '할머니'], CC2 = [YL, MT, BL, OR, PU, PKc, YL, BL, OR, PU], X0 = 960 - 4.5 * 170;
      const fs = NM.map((n, i) => ORB(n, X0 + i * 170, 760, 64, CC2[i]));
      fs.forEach((f, i) => { const t = O(1.5) + i * .12; tl.fromTo(f, { opacity: 0, scale: .5, y: 30 }, { opacity: 1, scale: 1, y: 0, duration: .5, ease: 'back.out(1.8)', immediateRender: false }, t); tl.to(f, { y: -18, duration: .5, yoyo: true, repeat: 3, ease: 'sine.inOut' }, O(2.9) + i * .1); });
      sfx(O(1.5), 'pop', .7);
    } else {
      const me = ORB('나', 960, 330, 130, YL), t3 = TXT('잠실새내교회', 960, 820, 56, '#6fe0b8', 1500); t3.style.letterSpacing = '6px';
      tl.fromTo(me, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(2)', immediateRender: false }, O(.1));
      tl.to(me, { y: 28, rotation: 14, duration: .5, ease: 'power2.inOut' }, O(1.2)); tl.to(me, { y: 0, rotation: 0, duration: .6, ease: 'back.out(2)' }, O(1.75)); sfx(O(1.2), 'ding', .7);
      tl.to(me, { y: -26, rotation: 6, duration: .8, yoyo: true, repeat: 5, ease: 'sine.inOut' }, O(2.6));
      tl.fromTo(t3, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .8, ease: 'power2.out', immediateRender: false }, O(2.4)); sfx(O(2.4), 'bell', .6);
    }
  } else if (k >= 1101 && k <= 1103) {
    // 32번 「멈춘 자리에서, 응원이 도착합니다. 그래서 다시, 한 걸음.」 시안 3가지(2026-12-09): 1101 「나」 길 위 쪽지 · 1102 곡선 길 세 칸 · 1103 곁에 모이는 얼굴들
    const O = t => l.s + t, tA = 1.4, tB = 3.16, tC = 4.2, PK2 = '#ff4fa3';
    gbg(YL);
    const A1 = TXT('멈춘 자리에서,', 960, 130, 100, '#fff'), A2 = TXT('응원이 도착합니다.', 960, 130, 100, MT), A3 = TXT('그래서 다시, <span style="color:' + PK2 + '">한 걸음.</span>', 960, 800, 124, '#fff', 1700);
    tl.fromTo(A1, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .6, ease: 'power3.out', immediateRender: false }, O(.2));
    // 앞 구절은 위로 올라가며 작아지고, 뒤 구절이 같은 자리로 들어온다
    tl.to(A1, { y: -20, opacity: 0, duration: .3, ease: 'power2.in' }, O(tA - .1));
    tl.fromTo(A2, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .6, ease: 'power3.out', immediateRender: false }, O(tA + .1));
    tl.to(A2, { y: -20, opacity: 0, duration: .4 }, O(tB - .2));
    foldText(A3, O(tB)); sfx(O(tB + .1), 'ding', .8);
    if (k == 1101) {
      // 나 가 길 위에 멈춰 있다 → 쪽지가 날아와 앉고 → 나가 폴짝 한 걸음씩
      const road = BAR(250, 640, 1420), me = ORB('나', 560, 520, 95, YL), env = ENV(1500, 440, .2), sps = [];
      tl.fromTo(road, { opacity: .5, scaleX: 0 }, { scaleX: 1, duration: .8, ease: 'power2.out', immediateRender: false }, O(0));
      tl.fromTo(me, { opacity: 0, scale: .3 }, { opacity: .8, scale: 1, duration: .5, ease: 'back.out(2)', immediateRender: false }, O(.2));
      tl.to(me, { y: 14, duration: .9, yoyo: true, repeat: 1, ease: 'sine.inOut' }, O(.7));
      tl.fromTo(env, { opacity: 0, scale: .15, rotation: 12 }, { opacity: 1, scale: .4, duration: .3, ease: 'back.out(2)', immediateRender: false }, O(tA)); sfx(O(tA), 'whoosh', .6);
      tl.to(env, { x: -720, y: 60, rotation: -8, duration: .7, ease: 'power2.inOut' }, O(tA + .25));
      tl.to(env, { scale: .05, opacity: 0, duration: .3, ease: 'power2.in' }, O(tA + .95)); tl.to(me, { opacity: 1, scale: 1.1, duration: .2, yoyo: true, repeat: 1, ease: 'sine.out' }, O(tA + .95)); sfx(O(tA + .95), 'pop', .7);
      [0, 1, 2, 3].forEach(q => { const t0 = O(tB + .1) + q * .55, sp = STEP(760 + q * 200, 650, PK2); tl.to(me, { x: 200 * (q + 1), duration: .46, ease: 'power2.inOut' }, t0); tl.to(me, { y: -40, duration: .23, yoyo: true, repeat: 1, ease: 'sine.out' }, t0); tl.fromTo(sp, { opacity: 0, scale: .4 }, { opacity: .9, scale: 1, duration: .25, immediateRender: false }, t0 + .4); sps.push(sp); sfx(t0 + .4, 'tick', 1.2); });
      tl.to(me, { y: '-=12', duration: .6, yoyo: true, repeat: 3, ease: 'sine.inOut' }, O(tB + 2.5));
    } else if (k == 1102) {
      // 곡선 길: 멈춤 ‖ → 쪽지 → 걸음, 나가 호를 따라 간다
      const NS = 'http://www.w3.org/2000/svg', P = [[560, 620], [960, 500], [1360, 620]], IC = ['<rect x="9" y="7" width="7" height="26" rx="2"/><rect x="24" y="7" width="7" height="26" rx="2"/>', '<rect x="5" y="9" width="30" height="22" rx="4"/><path d="M6 12l14 11 14-11"/>', '<path d="M8 30h10l3-8h11"/><path d="M26 16l6 6-6 6"/>'], FL = ['#1f3a63', '#0e8f66', PK2], BD = ['#5b7fb5', MT, '#ffd0e6'], LB = ['멈춘 자리', '응원 도착', '출발'];
      const sv = hid(g.appendChild(el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }))); sv.innerHTML = '<svg width="1920" height="1080"><path d="M560 620 C660 500 810 440 960 500" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="8" stroke-dasharray="4 22" stroke-linecap="round"/></svg>'; const sv2 = hid(g.appendChild(el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }))); sv2.innerHTML = '<svg width="1920" height="1080"><path d="M960 500 C1110 440 1260 500 1360 620" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="8" stroke-dasharray="4 22" stroke-linecap="round"/></svg>'; tl.to(sv, { opacity: 1, duration: .6 }, O(tA + .4)); tl.to(sv2, { opacity: 1, duration: .6 }, O(tB + .1));
      const nds = P.map((p, q) => { const d = hid(g.appendChild(el('div', '', { position: 'absolute', left: (p[0] - 78) + 'px', top: (p[1] - 78) + 'px', width: '156px', height: '156px', borderRadius: '50%', background: FL[q], border: '6px solid ' + BD[q], boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center' }, '<svg width="84" height="84" viewBox="0 0 40 40" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' + IC[q] + '</svg>'))); const lb = hid(g.appendChild(el('div', '', { position: 'absolute', left: (p[0] - 200) + 'px', width: '400px', top: (p[1] + 94) + 'px', textAlign: 'center', font: '700 52px ' + F, color: BD[q] }, LB[q]))); return { d, lb }; });
      const me = ORB('나', P[0][0], P[0][1] - 150, 60, YL);
      tl.fromTo(nds[0].d, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.7)', immediateRender: false }, O(.25)); tl.fromTo(nds[0].lb, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, O(.5));
      tl.fromTo(me, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(2)', immediateRender: false }, O(.5));
      tl.fromTo(nds[1].d, { opacity: 0, scale: .3, y: -80 }, { opacity: 1, scale: 1, y: 0, duration: .65, ease: 'back.out(1.8)', immediateRender: false }, O(tA + .1)); tl.fromTo(nds[1].lb, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, O(tA + .4)); sfx(O(tA + .1), 'pop', .7);
      tl.to(me, { x: P[1][0] - P[0][0], y: -120, duration: .8, ease: 'power2.inOut' }, O(tA + .8));
      tl.fromTo(nds[2].d, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.7)', immediateRender: false }, O(tB + .05)); tl.fromTo(nds[2].lb, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, O(tB + .3));
      tl.to(me, { x: P[2][0] - P[0][0], y: 0, duration: .8, ease: 'power2.inOut' }, O(tB + .35)); sfx(O(tB + .35), 'tick', 1.3);
      tl.to(me, { y: '-=14', duration: .6, yoyo: true, repeat: 3, ease: 'sine.inOut' }, O(tB + 1.3)); tl.to(nds[2].d, { scale: 1.1, duration: .5, yoyo: true, repeat: 3, ease: 'sine.inOut' }, O(tB + 1.3));
    } else {
      // 곁에 모이는 얼굴들: 나 혼자 → 엄마 · 아빠 · 친구가 하나씩 곁에 앉고 → 모두 함께 한 걸음
      const FC = [['엄마', 330, 470, BL], ['아빠', 330, 740, OR], ['친구', 330, 600, PU]], me = ORB('나', 960, 560, 110, YL);
      const fs = FC.map(f => ORB(f[0], 960, 560, 78, f[3]));
      tl.fromTo(me, { opacity: 0, scale: .3 }, { opacity: .85, scale: 1, duration: .5, ease: 'back.out(2)', immediateRender: false }, O(.2)); tl.to(me, { y: 16, duration: .9, yoyo: true, repeat: 1, ease: 'sine.inOut' }, O(.7));
      const PS = [[640, 470], [1280, 470], [960, 800]];
      PS[2] = [1280, 700]; PS[1] = [640, 700]; PS[0] = [640, 470];
      fs.forEach((f, q) => { const t = O(tA + .1 + q * .42); gsap.set(f, { x: [-340, -320, 320][q] }); gsap.set(f, { y: [-90, 140, 140][q] }); tl.fromTo(f, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .55, ease: 'back.out(2)', immediateRender: false }, t); tl.fromTo(f, { y: '+=' + 0 }, { y: '-=18', duration: .22, yoyo: true, repeat: 1, ease: 'sine.out', immediateRender: false }, t + .55); sfx(t, 'pop', .65); });
      tl.to(me, { opacity: 1, scale: 1.1, duration: .25, yoyo: true, repeat: 1, ease: 'sine.out' }, O(tA + 1.1));
      const grp = [me].concat(fs); grp.forEach((f, q) => { [0, 1, 2, 3, 4, 5].forEach(s => tl.to(f, { x: '+=75', duration: .4, ease: 'power2.inOut' }, O(tB + .15) + s * .5 + q * .05)); [0, 1, 2, 3, 4, 5].forEach(s => tl.to(f, { y: '-=30', duration: .2, yoyo: true, repeat: 1, ease: 'sine.out' }, O(tB + .15) + s * .5 + q * .05)); });
      sfx(O(tB + .3), 'tick', 1.2);
    }
  } else if ((k >= 1001 && k <= 1003) || k == 1500) {
    // 31번 엔딩 첫 장면 시안 3가지(2026-12-09, 새 문구): 「말씀, 통독, 필사, 365축복기도.」가 하나씩 켜지고 → 「하나의 플랫폼에서, 네 가지 도전을 함께해요」에서 네 도전이 하나로 합쳐지고 → 제목 「도전!!! 성경말씀 플랫폼」 — 1001 폰 네 대가 큰 폰 하나로 · 1002 카드 네 장이 하나의 화면으로 · 1003 네잎 클로버
    const ED = k == 1500 && new URLSearchParams(location.search).get('ed') != '0', L1 = LN('m13_1n') || LN('m13_1t'), L2 = LN('w31_02n'), L4 = LN('m13_4'), TW = LN('m13_1n') && SYTW ? SYTW.map(x => L1.s + x) : SJ && LN('m13_1n') ? [.12, 1.0, 1.85, 2.97].map(x => L1.s + x * (L1.e - L1.s) / 4.696) : LN('m13_1n') ? (HY ? [L1.s + .1, L1.s + .75, L1.s + 1.55, L1.s + 2.4] : [L1.s + .12, L1.s + 1.0, L1.s + 1.85, L1.s + 2.97]) : [L1.s + .22, L1.s + 1.02, L1.s + 1.5, L1.s + 2.36], TM = L2.s + .2, TF = HY ? L2.s + 1.4 : L2.s + 1.62, CCL = ['#ffd25a', '#6fe0b8', '#6aa8ff', '#ff4fa3'], NMS = ['성경미션', '성경통독', '성경필사', '365축복기도'], GLY = ['미션', '통독', '필사', '365'];   // 12-12 사용자: 2막과 같은 색 · 「성경」 이름
    gbg(YL); const title = TXT('도전<span style="color:#22b35e">!</span><span style="color:#3b7cf0">!</span><span style="color:#e8458f">!</span> <span style="color:#3df2a6">성경말씀</span> 플랫폼', 960, k == 1003 ? 690 : 400, 150, '#fff', 1800);
    if (k == 1003) {
      const co = cloverEl(g, 960, 470, 560), clo = co.root;
      co.leaves.forEach((gq, q) => tl.fromTo(gq, { scale: 0, opacity: 0, svgOrigin: gq.dataset.o }, { scale: 1, opacity: 1, svgOrigin: gq.dataset.o, duration: .6, ease: 'back.out(2)', immediateRender: false }, TW[q] - .1)); if (co.stem) tl.fromTo(co.stem, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, TW[3] + .3);
      const LP = [[690, 290], [1230, 290], [690, 700], [1230, 700]], lbs = NMS.map((n, q) => { const lb = hid(g.appendChild(el('div', '', { position: 'absolute', left: (LP[q][0] - 200) + 'px', top: (LP[q][1] - 30) + 'px', width: '400px', textAlign: 'center', font: '800 54px ' + F, color: CCL[q], whiteSpace: 'nowrap' }, n))); tl.fromTo(lb, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .45, ease: 'expo.out', immediateRender: false }, TW[q] + .2); sfx(TW[q], 'pop', .7); return lb; });
      tl.to(clo, { y: '-=10', duration: .5, yoyo: true, repeat: 3, ease: 'sine.inOut' }, TW[3] + .5);
      // 하나의 플랫폼에서: 이름들이 클로버 가운데로 모여 들어가고, 클로버가 한 번 커지며 하나가 됨
      lbs.forEach((lb, q) => { tl.to(lb, { opacity: 0, duration: .35, ease: 'power2.in' }, TM - .05 + q * .04); }); sfx(TM, 'whoosh', .6); co.leaves.forEach((gq, q) => tl.fromTo(gq, { scale: 1, svgOrigin: gq.dataset.o }, { scale: 1.22, svgOrigin: gq.dataset.o, duration: .3, yoyo: true, repeat: 1, ease: 'sine.inOut', immediateRender: false }, TF + q * .32));
      tl.fromTo(clo, { scale: 1 }, { scale: 1.12, duration: .5, yoyo: true, repeat: 1, ease: 'sine.inOut', immediateRender: false }, TM + .1); sfx(TF, 'ding', .8);
      tl.to(clo, { y: -130, scale: .7, duration: .8, ease: 'power2.inOut' }, L4.s - .3); sfx(L4.s - .3, 'whoosh', .6);
      foldText(title, L4.s + .1); sfx(L4.s + .15, 'ding', .8);
    } else {
      let bigEl = null;
      const PX = [330, 750, 1170, 1590], phs = PX.map((x, q) => { const ph = hid(g.appendChild(el('div', '', { position: 'absolute', left: (x - 115) + 'px', top: '330px', width: '230px', height: '420px', borderRadius: AN ? '26px' : '44px', background: 'linear-gradient(160deg,' + CCL[q] + '44,#0d1526)', border: '7px solid ' + CCL[q], boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 ' + (q == 3 ? 56 : 70) + 'px ' + F, color: '#fff', textAlign: 'center', transformOrigin: '50% 50%' }, GLY[q]))), lb = hid(g.appendChild(el('div', '', { position: 'absolute', left: (x - 220) + 'px', top: '790px', width: '440px', textAlign: 'center', font: '800 50px ' + F, color: CCL[q], whiteSpace: 'nowrap' }, NMS[q]))); return { ph, lb }; });
      phs.forEach((o, q) => { tl.fromTo(o.ph, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .55, ease: 'back.out(2)', immediateRender: false }, TW[q] - .1); tl.fromTo(o.lb, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .45, ease: 'expo.out', immediateRender: false }, TW[q] + .25); sfx(TW[q], 'pop', .7); tl.to(o.ph, { y: '-=10', duration: .5, yoyo: true, repeat: 3, ease: 'sine.inOut' }, TW[3] + .5 + q * .1); });
      // 하나의 플랫폼에서: 네 개가 가운데로 모여 하나가 됨
      phs.forEach(o => tl.to(o.lb, { opacity: 0, duration: .4 }, TM - .05)); phs.forEach(o => tl.to(o.ph, { color: 'rgba(255,255,255,0)', duration: .25 }, TM - .05)); sfx(TM, 'whoosh', .7);
      if (k == 1001 || k == 1500) {
        const big = hid(g.appendChild(el('div', '', { position: 'absolute', left: '780px', top: '250px', width: '360px', height: '580px', borderRadius: AN ? '28px' : '56px', background: 'linear-gradient(160deg,#1b2740,#0d1526)', border: '9px solid #e8eefc', boxSizing: 'border-box', transformOrigin: '50% 50%' })));
        bigEl = big;
        const tiles = [0, 1, 2, 3].map(q => { const t = el('div', '', { position: 'absolute', left: (22 + (q % 2) * 154) + 'px', top: (70 + Math.floor(q / 2) * 210) + 'px', width: '136px', height: '190px', borderRadius: '26px', background: CCL[q] + '66', border: '4px solid ' + CCL[q], boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 ' + (q == 3 ? 34 : 44) + 'px ' + F, color: '#fff', opacity: .35 }, GLY[q]); big.appendChild(t); return t; });
        phs.forEach((o, q) => { tl.to(o.ph, { x: 960 - PX[q], scale: .55, opacity: 0, duration: .75, ease: 'power2.in' }, TM + q * .05); });
        tl.fromTo(big, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1.25, duration: .6, ease: 'back.out(2)', immediateRender: false }, TM + .6);
        tiles.forEach((t, q) => { tl.to(t, { opacity: 1, duration: .3 }, TF + q * .3); tl.fromTo(t, { scale: 1 }, { scale: 1.12, duration: .25, yoyo: true, repeat: 1, ease: 'sine.out', immediateRender: false }, TF + q * .3); }); sfx(TF, 'ding', .8);
        if (k != 1500) tl.to(big, { opacity: 0, duration: .3, ease: 'power2.in' }, L4.s - .35);
      } else {
        const CP = [[760, 440], [1160, 440], [760, 740], [1160, 740]];
        phs.forEach((o, q) => { tl.to(o.ph, { width: 340, height: 270, left: CP[q][0] - 170 + (q % 2 ? 6 : -6), top: CP[q][1] - 135 + (q > 1 ? 6 : -6), borderRadius: 30, duration: .8, ease: 'power2.inOut' }, TM + q * .05); });
        const frame = hid(g.appendChild(el('div', '', { position: 'absolute', left: '560px', top: '280px', width: '800px', height: '620px', borderRadius: '60px', border: '8px solid #e8eefc', boxSizing: 'border-box', transformOrigin: '50% 50%' })));
        phs.forEach(o => tl.to(o.ph, { color: '#ffffff', duration: .3 }, TM + .75)); tl.fromTo(frame, { opacity: 0, scale: .85 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, TM + .75); phs.forEach((o, q) => { tl.fromTo(o.ph, { scale: 1 }, { scale: 1.16, duration: .25, yoyo: true, repeat: 1, ease: 'sine.out', immediateRender: false }, TF + q * .3); tl.to(frame, { borderColor: CCL[q], duration: .2, yoyo: true, repeat: 1 }, TF + q * .3); }); sfx(TF, 'ding', .8);
        tl.to([frame].concat(phs.map(o => o.ph)), { opacity: 0, scale: .7, duration: .45, ease: 'power2.in' }, L4.s - .35);
      }
      if (!ED) foldText(title, L4.s + .1); sfx(L4.s + .15, 'ding', .8);
      if (k == 1500) { const P0 = L2.e + .1, sub = gsap.timeline(), Lb = LN('w32p_01'), Lk = LN('w32p_02'), Lt = LN('w32p_03'), PT = new URLSearchParams(location.search).get('pt') || (TX1 ? 'b' : ''), pc = c32poster(sub, S, P0, { noPh: !!PT, noTitle: TX1 && !ED, titleAt: .7, band: Lb.s + .05 - P0, kids: Lk.s + .05 - P0, tag: /[?&]sq=1/.test(location.search) ? [Lt.s + .2 - P0, Lt.s + .9 - P0, Lt.s + 1.5 - P0] : HY ? [Lt.s + .2 - P0, Lt.s + 1.1 - P0, Lt.s + 1.7 - P0] : [Lt.s + .2 - P0, Lt.s + 1.3 - P0, Lt.s + 2.1 - P0] }); tl.add(sub, P0); if (!TX1) tl.to(bl, { opacity: 0, duration: .6 }, P0);   // 12-09: 로고는 끊기지 않게 유지
        // 변신(9~12초): 큰 폰이 천천히 포스터의 네 폰으로 바뀐다 — a 큰 폰이 흔들리며 네 폰으로 회전하며 갈라짐 · c 큰 폰이 네 줄기 빛 알갱이로 흘러 폰이 됨
        const TV = new URLSearchParams(location.search).get('tv') || 'a', KS = .76, PXp = [285, 735, 1185, 1635], tx = q => 960 + (PXp[q] - 960) * KS, ty = 540 + (738 - 540) * KS;
        const mkPh = (q, w, h, br) => hid(g.appendChild(el('div', '', { position: 'absolute', left: (960 - w / 2) + 'px', top: (540 - h / 2) + 'px', width: w + 'px', height: h + 'px', borderRadius: br + 'px', background: 'linear-gradient(160deg,' + CCL[q] + '44,#0d1526)', border: '7px solid ' + CCL[q], boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 ' + (q == 3 ? 56 : 70) + 'px ' + F, color: '#fff', textAlign: 'center', transformOrigin: '50% 50%' }, GLY[q])));
        if (TV == 'a') {
          // 큰 폰이 천천히 옅어지며 네 대로 갈라져, 한 대씩 제자리로 부드럽게 간다(회전 · 떨림 없음)
          tl.to(bigEl, PT ? { opacity: 0, duration: .3, ease: 'power1.in' } : { scale: 1.2, opacity: 0, duration: 1.5, ease: 'power1.inOut' }, P0 + .2);   // 12-10: 상자 테두리는 칸이 움직이기 전에 사라짐(겹침 없음)
          PXp.forEach((x, q) => { const cl = mkPh(q, 230, 420, 44); if (PT) {   // 12-10: 가운데에 새 카드를 만들지 않음 — 상자 안 네 칸이 제자리에서 그대로 나와 ① 줄마다 옆으로 벌어지고 ② 아래로 내려가 폰 크기가 됨(서로 겹치지 않음)
              const BS = 1.25, dx = (-81 + 154 * (q % 2)) * BS, dy = (-116 + 210 * Math.floor(q / 2)) * BS;
              cl.style.background = CCL[q] + '66'; cl.innerHTML = '<span style="display:inline-block;transform-origin:50% 50%">' + cl.innerHTML + '</span>'; const gq = cl.firstChild, SX = 136 * BS / 230, SY = 190 * BS / 420, BW = 4 * BS, FS = (q == 3 ? 34 : 44) * BS / SX;   // 12-10: 바뀌기 직전 칸과 화면에서 똑같은 모양(크기 · 테두리 · 모서리 · 글자) — 즉시 바뀌어도 튐 없음
              tl.set(cl, { opacity: 1, x: dx, y: dy, scaleX: SX, scaleY: SY, borderLeftWidth: BW / SX, borderRightWidth: BW / SX, borderTopWidth: BW / SY, borderBottomWidth: BW / SY, borderRadius: (26 * BS / SX) + 'px / ' + (26 * BS / SY) + 'px', fontSize: FS }, P0 + .15); tl.set(gq, { scaleY: SX / SY }, P0 + .15); if (bigEl && bigEl.children[q]) tl.set(bigEl.children[q], { opacity: 0 }, P0 + .15);
              tl.to(cl, { borderLeftWidth: 7, borderRightWidth: 7, borderTopWidth: 7, borderBottomWidth: 7, borderRadius: AN ? '26px / 26px' : '44px / 44px', fontSize: q == 3 ? 56 : 70, duration: 1.3, ease: 'power2.inOut' }, P0 + 1.5); tl.to(gq, { scaleY: 1, duration: 1.3, ease: 'power2.inOut' }, P0 + 1.5);
              tl.to(cl, { x: tx(q) - 960, duration: 1.1, ease: 'power2.inOut' }, P0 + .5);
              tl.to(cl, { y: 5, scaleX: 1, scaleY: 1, duration: 1.3, ease: 'power2.inOut' }, P0 + 1.5);   // 12-12 미세조정: 33초 카드(230×420) 모양 그대로, 늘이지 않음
            } else { tl.fromTo(cl, { opacity: 0, scale: .55, x: 0, y: 0 }, { opacity: 1, scale: .55, duration: .6, immediateRender: false }, P0 + .2 + q * .12);
            tl.to(cl, { x: tx(q) - 960, y: ty - 540, scale: 1.39, duration: 2.3, ease: 'power2.inOut' }, P0 + .5 + q * .12); }
            if (!PT) { tl.to(cl, { opacity: 0, duration: .5 }, P0 + 2.8 + q * .12); return; }
            // 12-09 상자 → 실제 폰 전환 시안(&pt=a|b|c): 상자가 먼저 실제 폰 보이는 자리 · 크기로 맞춰진 뒤 천천히 바뀜(폰마다 0.3초 차례)
            const ph = pc.__ph[q], t = P0 + 3.5 + q * .65, cx = tx(q), VY = 545, PW = 304, VH = 300;
            tl.to(cl, { y: VY - 540, scaleX: 1, scaleY: 1, duration: .5, ease: 'power2.inOut' }, P0 + 3.0);   // 네 상자를 동시에 폰 자리 · 크기로 맞춘 뒤 차례로 변신
            if (PT == 'a') {   // 가: 카드처럼 뒤집히며 뒷면이 실제 폰
              tl.to(cl, { rotationY: 90, duration: .45, ease: 'power2.in', transformPerspective: 2600 }, t + .1); tl.set(cl, { opacity: 0 }, t + .55);
              tl.fromTo(ph, { opacity: 1, rotationY: -90, transformPerspective: 2600, transformOrigin: '50% 23%' }, { rotationY: 0, duration: .55, ease: 'power2.out', immediateRender: false }, t + .55); sfx(t + .1, 'whoosh', .35); sfx(t + .55, 'tick', .8);
            } else if (PT == 'b') {   // 나: 위아래로 접혀 빛 줄 → 그 줄에서 실제 폰이 펼쳐짐
              const ln = hid(g.appendChild(el('div', '', { position: 'absolute', left: (cx - PW / 2) + 'px', top: (VY - 6) + 'px', width: PW + 'px', height: '12px', borderRadius: '6px', background: 'linear-gradient(90deg,' + CCL[q] + ',#fff,' + CCL[q] + ')', boxShadow: '0 0 30px ' + CCL[q], zIndex: 6 })));
              tl.to(cl, { scaleY: .01, duration: .6, ease: 'power2.in' }, t + .1); tl.set(cl, { opacity: 0 }, t + .7); tl.fromTo(ln, { opacity: 0, scaleX: .8 }, { opacity: 1, scaleX: 1, duration: .25, immediateRender: false }, t + .6);
              tl.fromTo(ph, { opacity: 1, scaleY: .02, transformOrigin: '50% 23%' }, { scaleY: 1, duration: .9, ease: 'expo.out', immediateRender: false }, t + .85); tl.to(ln, { opacity: 0, scaleX: 1.1, duration: .3 }, t + .9); sfx(t + .1, 'whoosh', .35);
            } else {   // 다: 트랜스포머 — 상자가 폰 모양으로(모서리 · 노치), 글자가 빠지고 화면이 아래에서 위로 채워짐
              const notch = hid(g.appendChild(el('div', '', { position: 'absolute', left: (cx - 40) + 'px', top: (VY - VH / 2 + 12) + 'px', width: '80px', height: '20px', borderRadius: '10px', background: '#05080c', zIndex: 6 })));
              tl.to(cl, { borderRadius: 30, color: 'rgba(255,255,255,0)', duration: .5, ease: 'power2.inOut' }, t + .1); tl.to(notch, { opacity: 1, duration: .2 }, t + .45); sfx(t + .1, 'whoosh', .35);
              tl.fromTo(ph, { opacity: 1, clipPath: 'inset(46% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: .7, ease: 'power2.inOut', immediateRender: false }, t + .6); sfx(t + .6, 'tick', .8);
              tl.to([cl, notch], { opacity: 0, duration: .3 }, t + .95);
            } });
        } else {
          // 큰 폰이 천천히 녹아 네 줄기 빛 알갱이가 되어 흘러가 각자 폰 자리에서 모여 폰이 된다
          tl.to(bigEl, { scale: .6, opacity: 0, duration: 1.8, ease: 'power2.inOut' }, P0 + .3);
          PXp.forEach((x, q) => { const cl = mkPh(q, 230, 420, 44); gsap.set(cl, { x: tx(q) - 960, y: ty - 540, scale: 1.39 });
            for (let d = 0; d < 12; d++) { const dot = hid(g.appendChild(el('div', '', { position: 'absolute', left: '950px', top: '530px', width: '20px', height: '20px', borderRadius: '50%', background: d % 3 ? CCL[q] : '#fff', boxShadow: '0 0 10px ' + CCL[q] }))); const t0 = P0 + .5 + q * .1 + d * .05, ex = tx(q) - 960 + (rnd() - .5) * 90, ey = ty - 540 + (rnd() - .5) * 200;
              tl.fromTo(dot, { opacity: 0, x: (rnd() - .5) * 60, y: (rnd() - .5) * 80, scale: .6 }, { opacity: 1, scale: 1, duration: .3, immediateRender: false }, t0); tl.to(dot, { x: ex, duration: 1.9, ease: 'power2.out' }, t0); tl.to(dot, { y: ey, duration: 1.9, ease: 'power1.in' }, t0); tl.to(dot, { opacity: 0, scale: .3, duration: .4 }, t0 + 1.9); }
            tl.fromTo(cl, { opacity: 0, scale: .9 }, { opacity: 1, scale: 1.39, duration: .9, ease: 'back.out(1.6)', immediateRender: false }, P0 + 2.3 + q * .1); tl.to(cl, { opacity: 0, duration: .6 }, P0 + 3.4 + q * .1); });
        }
        if (!ED) tl.to(pc, { opacity: .18, duration: .7 }, L4.s - .4); tl.to(pc, { opacity: 0, duration: .9 }, T.total - .9);
        if (ED) {   // 12-10 끝 장면 시안: 아래쪽(앱 띠 · 폰 · 팀 띠 · 글줄)이 왼쪽부터 모래로 부서져 흩어지고, 위쪽 제목이 가운데로 내려오며 커짐 — 모래 일부는 제목으로 빨려 들어감
          const low = pc.__low, ttl = pc.__title, W0 = L4.s - .8, WD = 1.1, K = .76, cs = v => 960 + (v - 960) * K, ys = v => 540 + (v - 540) * K;
          low.style.setProperty('--m', '-12%'); low.style.webkitMaskImage = low.style.maskImage = 'linear-gradient(90deg,transparent var(--m),#000 calc(var(--m) + 12%))';
          tl.fromTo(low, { '--m': '-12%' }, { '--m': '100%', duration: WD, ease: 'none', immediateRender: false }, W0); sfx(W0, 'whoosh', .6);
          const r = document.createRange(); r.selectNodeContents(title); const tb = r.getBoundingClientRect(), TCX = tb.left + tb.width / 2, TCY = tb.top + tb.height * .52, TW = tb.width, PW0 = 773 * 1.2 * K, PCY = ys(78);
          tl.to(ttl, { x: (TCX - 960) / K, y: (TCY - PCY) / K, scale: 1.2 * TW / PW0, duration: 1.1, ease: 'power2.inOut' }, W0 + WD + .05); sfx(W0 + WD, 'swell', .5); sfx(W0 + WD + 1.1, 'ding', .8);   // 아래쪽이 다 흩어진 뒤 내려옴(겹침 없음)
          tl.to(ttl, { y: '-=' + (10 / K), duration: 1.0, yoyo: true, repeat: 2, ease: 'sine.inOut' }, W0 + WD + 1.2);
          const RG = [[201, 281, 126, 1794, ['#f5a623', '#4f8ff7', '#d08a3a', '#8b5cf6', '#ffffff'], 1], [346, 700, 85, 1835, ['#e8eefc', '#ffffff', '#3d7a5a', '#a0612e', '#cfd8e8'], 4], [771, 837, 615, 1305, ['#3df2a6', '#ffffff', '#3df2a6'], 1], [850, 895, 700, 1220, ['#ffffff', '#ffd25a'], .6], [930, 1040, 450, 1470, ['#ffffff', '#ffd25a', '#6fe0b8', '#ff4fa3'], 1.4]], tot = RG.reduce((a, q) => a + q[5], 0);
          for (let n = 0; n < 1500; n++) { let u = rnd() * tot, R = RG[0]; for (const q of RG) { if ((u -= q[5]) <= 0) { R = q; break; } } const x = cs(R[2] + rnd() * (R[3] - R[2])), y = ys(R[0] + rnd() * (R[1] - R[0])), col = R[4][Math.floor(rnd() * R[4].length)];
            const d = g.appendChild(el('div', '', { position: 'absolute', left: (x - 2.5) + 'px', top: (y - 2.5) + 'px', width: '5px', height: '5px', borderRadius: '50%', background: col, opacity: 0 })), t0 = W0 + WD * ((x + 230) / 1920) * .88 + rnd() * .08;
            tl.set(d, { opacity: 1 }, t0);
            if (rnd() < .3) { const ex = TCX + (rnd() - .5) * TW * .9 - x, ey = TCY + (rnd() - .5) * 90 - y; tl.to(d, { x: ex, y: ey, duration: .9 + rnd() * .4, ease: 'power2.in' }, t0 + .05); tl.to(d, { opacity: 0, duration: .25 }, t0 + .95 + rnd() * .3); }
            else { tl.to(d, { x: (rnd() - .3) * 140, duration: 1.4, ease: 'power1.out' }, t0); tl.to(d, { y: 90 + rnd() * 220, duration: 1.4, ease: 'power2.in' }, t0); tl.to(d, { opacity: 0, duration: .6 }, t0 + .7 + rnd() * .5); } }
        } }
    }
    if (!ED) tl.to(title, { scale: 1.04, duration: 1.1, yoyo: true, repeat: 3, ease: 'sine.inOut' }, L4.e - .3);
  } else if (k == 100) {
    // 20번 전체를 한 장면으로(2026-12-09 사용자): 어두워짐 · 장면 끊김 없이, 혼자 있던 얼굴이 그대로 문자 장면 → 깨어남 → 걸음으로 이어짐
    const L1 = LN('w23_01'), L2 = LN('w23_02'), L3 = LN('w24_01'), L4 = LN('w24_02'), L5 = LN('w24_03'), A = (L, f) => L.s + f * (L.e - L.s);
    const xs = [500, 730, 960, 1190, 1420], nm = ['엄마', '청년', '나_졸음', '유년부', '할머니'], dc = [BL, OR, YL, YL, PU];
    gbg(YL); const fs = nm.map((n, i) => ORB(n, xs[i], 540, 75, dc[i])), face = fs[2];
    fs.forEach((f, i) => { dust(xs[i], 540, 22, L1.s - .45 + i * .08, [dc[i]]); tl.fromTo(f, { opacity: 0, scale: .4 }, { opacity: .38, scale: 1, duration: .55, ease: 'back.out(2)', immediateRender: false }, L1.s + .3 + i * .08); });
    tl.to(face, { opacity: 1, scale: 1.9, duration: .8, ease: 'power3.out' }, A(L1, .55)); fs.forEach((f, i) => { if (i != 2) tl.to(f, { opacity: 0, scale: .6, duration: .5, ease: 'power2.in' }, A(L1, .72)); }); sfx(A(L1, .6), 'ding', .7);
    const mm = ORB('엄마', 1320, 560, 105, BL), ph = PHONE(960, 540);
    const dots = hid(g.appendChild(el('div', '', { position: 'absolute', left: '1245px', top: '340px', width: '150px', height: '86px', borderRadius: '43px', background: '#fffdf7', boxShadow: '0 14px 30px rgba(0,0,0,.4)', transformOrigin: '50% 100%' }, TAIL + '<div class="dd" style="position:absolute;left:33px;top:34px;width:18px;height:18px;border-radius:50%;background:#0f1f3a"></div><div class="dd" style="position:absolute;left:66px;top:34px;width:18px;height:18px;border-radius:50%;background:#0f1f3a"></div><div class="dd" style="position:absolute;left:99px;top:34px;width:18px;height:18px;border-radius:50%;background:#0f1f3a"></div>')));
    const nb = hid(g.appendChild(el('div', '', { position: 'absolute', left: '1160px', top: '325px', padding: '16px 36px', borderRadius: '40px', background: '#fffdf7', color: '#0f1f3a', font: '700 50px ' + F, boxShadow: '0 14px 30px rgba(0,0,0,.4)', whiteSpace: 'nowrap', transformOrigin: '50% 100%' }, '힘내요' + TAIL))), env = ENV(1320, 380, .5), env2 = ENV(960, 330, .5);
    // ② 얼굴이 그 자리에서 폰 왼쪽 자리로 변신하듯 옮겨 가고, 폰 · 엄마가 생김
    const SC = 130 / 75; tl.to(face, { x: -360, scale: SC, duration: .85, ease: 'power3.inOut' }, A(L2, .1)); make(ph, 960, 540, A(L2, .22), [PKc], 1, 36); make(mm, 1320, 560, A(L2, .5), [BL], 1, 28);
    pop(dots, A(L2, .74)); dots.querySelectorAll('.dd').forEach((d, q) => { gsap.set(d, { opacity: .3 }); tl.to(d, { opacity: 1, y: -9, duration: .26, yoyo: true, repeat: 7, ease: 'sine.inOut' }, A(L2, .86) + q * .2); }); sfx(A(L2, .74), 'pop', .6);
    // ③ 엄마가 문자를 보냄: 봉투가 엄마 → 폰 → 아이
    tl.to(dots, { scale: .3, opacity: 0, duration: .25, ease: 'power2.in' }, A(L3, .04));
    pop(nb, A(L3, .12)); sfx(A(L3, .12), 'pop', .7); tl.to(nb, { scale: .3, opacity: 0, duration: .25, ease: 'power2.in' }, A(L3, .3)); tl.to(mm, { y: -14, duration: .25, yoyo: true, repeat: 3, ease: 'sine.inOut' }, A(L3, .14));
    const e1 = A(L3, .32); tl.fromTo(env, { opacity: 0, scale: .1 }, { opacity: 1, scale: .5, duration: .3, ease: 'back.out(2)', immediateRender: false }, e1); tl.to(env, { x: -170, y: -70, rotation: -10, duration: .3, ease: 'power2.out' }, e1 + .3); tl.to(env, { x: -360, y: 130, rotation: 0, duration: .3, ease: 'power2.in' }, e1 + .6); tl.to(env, { scale: .15, opacity: 0, duration: .2 }, e1 + .9);
    const t1 = e1 + 1.0; tl.to(ph, { rotation: 5, duration: .07, yoyo: true, repeat: 9, ease: 'sine.inOut', transformOrigin: '50% 50%' }, t1); tl.to(ph, { boxShadow: '0 20px 40px rgba(0,0,0,.5),0 0 70px ' + PKc + 'aa', duration: .3, yoyo: true, repeat: 1 }, t1); sfx(t1, 'tick', 1.6);
    const t2 = t1 + .5; tl.fromTo(env2, { opacity: 0, scale: .1 }, { opacity: 1, scale: .5, duration: .3, ease: 'back.out(2)', immediateRender: false }, t2); tl.to(env2, { x: -190, y: -70, rotation: -10, duration: .3, ease: 'power2.out' }, t2 + .3); tl.to(env2, { x: -360, y: 200, rotation: 0, duration: .3, ease: 'power2.in' }, t2 + .6); tl.to(env2, { scale: .2, opacity: 0, duration: .25 }, t2 + .9); tl.to(face, { scale: SC * 1.08, duration: .22, yoyo: true, repeat: 1, ease: 'sine.out' }, t2 + .9); sfx(t2 + .95, 'ding', .7);
    // ④ 같은 얼굴이 중앙으로 커지며 눈을 뜸 → 작은 「나」 자리에 그대로 내려앉음 → 그 발밑에서 길이 펼쳐짐
    const aw = hid(el('div', '', { position: 'absolute', left: '740px', top: '320px', width: '440px', height: '440px', borderRadius: '50%', background: 'url(assets/나_번쩍.png) center/cover', border: '6px solid #fff', boxShadow: '0 24px 40px rgba(0,0,0,.55)', transformOrigin: '50% 50%' })); g.appendChild(aw);
    const fl = hid(el('div', '', { position: 'absolute', left: '560px', top: '140px', width: '800px', height: '800px', borderRadius: '50%', background: '#fff', filter: 'blur(70px)' })); g.appendChild(fl);
    const road = BAR(300, 664, 1320), me = ORB('나', 760, 560, 95, YL), sps = [], fin = TXT('다시 <span style="color:' + MT + '">한 걸음</span>', 960, 400, 170, '#fff'); gsap.set(road, { transformOrigin: '50% 50%' });
    tl.to([mm, ph], { opacity: 0, duration: .5 }, L4.s - .35); tl.to(face, { x: 0, scale: 440 / 150, duration: .85, ease: 'power3.inOut' }, L4.s - .3); sfx(L4.s - .3, 'whoosh', .6);
    tl.fromTo(fl, { opacity: 0, scale: .4 }, { opacity: .05, scale: .9, duration: .15, ease: 'power2.out', immediateRender: false }, A(L4, .2)); tl.to(fl, { opacity: 0, duration: .2 }, A(L4, .2) + .15); tl.set(aw, { opacity: 1 }, A(L4, .22)); tl.set(face, { opacity: 0 }, A(L4, .22)); sfx(A(L4, .2), 'ding', .8);
    const tl0 = A(L4, .52); tl.to(aw, { x: -200, y: 20, scale: 190 / 440, duration: .7, ease: 'power3.inOut' }, tl0); tl.set(me, { opacity: 1 }, tl0 + .7); tl.set(aw, { opacity: 0 }, tl0 + .7);
    tl.fromTo(road, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .8, ease: 'power2.out', immediateRender: false }, tl0 + .7); sfx(tl0 + .72, 'tick', 1.6);
    // ⑤ 걷는다(발자국 3개) → 「다시 한 걸음」
    [0, 1, 2].forEach(q => { const t0 = A(L5, .15) + q * .78, sp = STEP(880 + q * 180, 700, '#fff'); tl.to(me, { x: 180 * (q + 1), duration: .66, ease: 'power2.inOut' }, t0); tl.to(me, { y: -30, duration: .33, yoyo: true, repeat: 1, ease: 'sine.out' }, t0); tl.fromTo(sp, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(2)', immediateRender: false }, t0 + .5); sfx(t0 + .5, 'tick', 1.6); sps.push(sp); });
    const tE = L5.s + 2.75; tl.to([road, me].concat(sps), { opacity: 0, duration: .5 }, tE); foldText(fin, tE + .35); sfx(tE + .45, 'ding', .8);
  } else if (k == 1200) {
    // 20번 전체를 한 장면으로(2026-12-09 사용자): 어두워짐 · 장면 끊김 없이, 혼자 있던 얼굴이 그대로 문자 장면 → 깨어남 → 걸음으로 이어짐
    const L1 = LN('w23_01'), L2 = LN('w23_02'), L3 = LN('w24_01'), L4 = LN('w24_02'), L5 = LN('w24_03m'), A = (L, f) => L.s + f * (L.e - L.s);
    const xs = [500, 730, 960, 1190, 1420], nm = ['엄마', '청년', '나_졸음', '유년부', '할머니'], dc = [BL, OR, YL, YL, PU];
    gbg(YL); const fs = nm.map((n, i) => ORB(n, xs[i], 540, 75, dc[i])), face = fs[2];
    fs.forEach((f, i) => { dust(xs[i], 540, 22, L1.s - .45 + i * .08, [dc[i]]); tl.fromTo(f, { opacity: 0, scale: .4 }, { opacity: .38, scale: 1, duration: .55, ease: 'back.out(2)', immediateRender: false }, L1.s + .3 + i * .08); });
    tl.to(face, { opacity: 1, scale: 1.9, duration: .8, ease: 'power3.out' }, A(L1, .55)); fs.forEach((f, i) => { if (i != 2) tl.to(f, { opacity: 0, scale: .6, duration: .5, ease: 'power2.in' }, A(L1, .72)); }); sfx(A(L1, .6), 'ding', .7);
    const mm = ORB('엄마', 1320, 560, 105, BL), ph = PHONE(960, 540);
    const dots = hid(g.appendChild(el('div', '', { position: 'absolute', left: '1245px', top: '340px', width: '150px', height: '86px', borderRadius: '43px', background: '#fffdf7', boxShadow: '0 14px 30px rgba(0,0,0,.4)', transformOrigin: '50% 100%' }, TAIL + '<div class="dd" style="position:absolute;left:33px;top:34px;width:18px;height:18px;border-radius:50%;background:#0f1f3a"></div><div class="dd" style="position:absolute;left:66px;top:34px;width:18px;height:18px;border-radius:50%;background:#0f1f3a"></div><div class="dd" style="position:absolute;left:99px;top:34px;width:18px;height:18px;border-radius:50%;background:#0f1f3a"></div>')));
    const nb = hid(g.appendChild(el('div', '', { position: 'absolute', left: '1160px', top: '325px', padding: '16px 36px', borderRadius: '40px', background: '#fffdf7', color: '#0f1f3a', font: '700 50px ' + F, boxShadow: '0 14px 30px rgba(0,0,0,.4)', whiteSpace: 'nowrap', transformOrigin: '50% 100%' }, '힘내요' + TAIL))), env = ENV(1320, 380, .5), env2 = ENV(960, 330, .5);
    // ② 얼굴이 그 자리에서 폰 왼쪽 자리로 변신하듯 옮겨 가고, 폰 · 엄마가 생김
    const SC = 130 / 75; tl.to(face, { x: -360, scale: SC, duration: .85, ease: 'power3.inOut' }, A(L2, .1)); make(ph, 960, 540, A(L2, .22), [PKc], 1, 36); make(mm, 1320, 560, A(L2, .5), [BL], 1, 28);
    pop(dots, A(L2, .74)); dots.querySelectorAll('.dd').forEach((d, q) => { gsap.set(d, { opacity: .3 }); tl.to(d, { opacity: 1, y: -9, duration: .26, yoyo: true, repeat: 7, ease: 'sine.inOut' }, A(L2, .86) + q * .2); }); sfx(A(L2, .74), 'pop', .6);
    // ③ 엄마가 문자를 보냄: 봉투가 엄마 → 폰 → 아이
    tl.to(dots, { scale: .3, opacity: 0, duration: .25, ease: 'power2.in' }, A(L3, .04));
    pop(nb, A(L3, .12)); sfx(A(L3, .12), 'pop', .7); tl.to(nb, { scale: .3, opacity: 0, duration: .25, ease: 'power2.in' }, A(L3, SJ ? .44 : .3)); tl.to(mm, { y: -14, duration: .25, yoyo: true, repeat: 3, ease: 'sine.inOut' }, A(L3, .14));
    const u = SJ ? .55 : HY ? .65 : 1, e1 = A(L3, SJ ? .44 : HY ? .22 : .32) + (SJ ? .2 : 0); tl.fromTo(env, { opacity: 0, scale: .1 }, { opacity: 1, scale: .5, duration: .3 * u, ease: 'back.out(2)', immediateRender: false }, e1); tl.to(env, { x: -170, y: -70, rotation: -10, duration: .3 * u, ease: 'power2.out' }, e1 + .3 * u); tl.to(env, { x: -360, y: 130, rotation: 0, duration: .3 * u, ease: 'power2.in' }, e1 + .6 * u); tl.to(env, { scale: .15, opacity: 0, duration: .2 * u }, e1 + .9 * u);   // 12-17 혜리: 문장이 짧아 봉투 이동을 .65배로
    const t1 = e1 + 1.0 * u; tl.to(ph, { rotation: 5, duration: .07, yoyo: true, repeat: 9, ease: 'sine.inOut', transformOrigin: '50% 50%' }, t1); tl.to(ph, { boxShadow: '0 20px 40px rgba(0,0,0,.5),0 0 70px ' + PKc + 'aa', duration: .3, yoyo: true, repeat: 1 }, t1); sfx(t1, 'tick', 1.6);
    const t2 = t1 + .5 * u; tl.fromTo(env2, { opacity: 0, scale: .1 }, { opacity: 1, scale: .5, duration: .3 * u, ease: 'back.out(2)', immediateRender: false }, t2); tl.to(env2, { x: -190, y: -70, rotation: -10, duration: .3 * u, ease: 'power2.out' }, t2 + .3 * u); tl.to(env2, { x: -360, y: 200, rotation: 0, duration: .3 * u, ease: 'power2.in' }, t2 + .6 * u); tl.to(env2, { scale: .2, opacity: 0, duration: .25 * u }, t2 + .9 * u); /* 10단계(소진): 확대 tween 과 겹쳐 튀던 yoyo 제거 */ sfx(t2 + .95 * u, 'ding', .7);
    // ④ 같은 얼굴이 중앙으로 커지며 눈을 뜸 → 작은 「나」 자리에 그대로 내려앉음 → 그 발밑에서 길이 펼쳐짐
    const aw = hid(el('div', '', { position: 'absolute', left: '740px', top: '320px', width: '440px', height: '440px', borderRadius: '50%', background: 'url(assets/나_번쩍.png) center/cover', border: '6px solid #fff', boxShadow: '0 24px 40px rgba(0,0,0,.55)', transformOrigin: '50% 50%' })); g.appendChild(aw);
    const fl = hid(el('div', '', { position: 'absolute', left: '560px', top: '140px', width: '800px', height: '800px', borderRadius: '50%', background: '#fff', filter: 'blur(70px)' })); g.appendChild(fl);
    const me = ORB('나', 560, 470, 70, YL), sps = [], fin = TXT('다시 <span style="color:' + MT + '">한 걸음</span>', 960, 400, 170, '#fff');
    const PS = [[560, 620], [960, 500], [1360, 620]], FC = ['#1f3a63', '#0e8f66', '#ff4fa3'], BC = ['#5b7fb5', MT, '#ffd0e6'], LBS = ['멈춘 자리', (new URLSearchParams(location.search).has('mj') ? '문자 도착' : '응원 도착'), '출발']   /* 12-12: 「문자」→「응원」(옛 &mj=1) */, IC = ['<rect x="9" y="7" width="7" height="26" rx="2"/><rect x="24" y="7" width="7" height="26" rx="2"/>', '<rect x="5" y="9" width="30" height="22" rx="4"/><path d="M6 12l14 11 14-11"/>', '<path d="M8 30h10l3-8h11"/><path d="M26 16l6 6-6 6"/>'];
    const sgA = hid(g.appendChild(el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }))); sgA.innerHTML = '<svg width="1920" height="1080"><path d="M560 620 C660 500 810 440 960 500" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="8" stroke-dasharray="4 22" stroke-linecap="round"/></svg>';
    const sgB = hid(g.appendChild(el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }))); sgB.innerHTML = '<svg width="1920" height="1080"><path d="M960 500 C1110 440 1260 500 1360 620" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="8" stroke-dasharray="4 22" stroke-linecap="round"/></svg>';
    const nds = PS.map((q, i) => { const d = hid(g.appendChild(el('div', '', { position: 'absolute', left: (q[0] - 78) + 'px', top: (q[1] - 78) + 'px', width: '156px', height: '156px', borderRadius: '50%', background: FC[i], border: '6px solid ' + BC[i], boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center' }, '<svg width="84" height="84" viewBox="0 0 40 40" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' + IC[i] + '</svg>'))); const lb = hid(g.appendChild(el('div', '', { position: 'absolute', left: (q[0] - 200) + 'px', width: '400px', top: (q[1] + 94) + 'px', textAlign: 'center', font: '700 52px ' + F, color: BC[i] }, LBS[i]))); return { d, lb }; });
    const popN = (n, t) => { tl.fromTo(n.d, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.7)', immediateRender: false }, t); tl.fromTo(n.lb, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, t + .25); sfx(t, 'pop', .7); };
    tl.to([mm, ph], { opacity: 0, duration: .5 }, L4.s - .35); tl.to(face, { x: 0, scale: 440 / 150, duration: .85, ease: 'power3.inOut' }, L4.s - .3); sfx(L4.s - .3, 'whoosh', .6);
    tl.fromTo(fl, { opacity: 0, scale: .4 }, { opacity: .05, scale: .9, duration: .15, ease: 'power2.out', immediateRender: false }, A(L4, .2)); tl.to(fl, { opacity: 0, duration: .2 }, A(L4, .2) + .15); tl.set(aw, { opacity: 1 }, A(L4, .22)); tl.set(face, { opacity: 0 }, A(L4, .22)); sfx(A(L4, .2), 'ding', .8);
    const tl0 = A(L4, .52); tl.to(aw, { x: -400, y: -70, scale: 140 / 440, duration: .7, ease: 'power3.inOut' }, tl0); tl.set(me, { opacity: 1 }, tl0 + .7); tl.set(aw, { opacity: 0 }, tl0 + .7);
    popN(nds[0], tl0 + .7);
    // ⑤ 곡선 길(32번 나안): 응원 도착 칸 → 출발 칸으로 「나」가 옮겨 간다
    tl.to(me, { y: '-=14', duration: .5, yoyo: true, repeat: HY ? 1 : 3, ease: 'sine.inOut' }, tl0 + 1.0); tl.to(nds[0].d, { scale: .94, duration: .5, yoyo: true, repeat: HY ? 1 : 3, ease: 'sine.inOut' }, tl0 + 1.0);
    const W5 = Math.min(1, (T.total - (SJ ? 4.7 : 3.9) - L5.s) / 3.6);   /* 10단계(소진): 짧아진 장면에서 「다시 한 걸음」 유지 1.5초 확보 */
    tl.to(sgA, { opacity: 1, duration: .6 }, L5.s + 1.3 * W5); popN(nds[1], L5.s + 1.4 * W5); tl.to(me, { x: 400, y: -120, duration: .8 * W5, ease: 'power2.inOut' }, L5.s + 1.5 * W5);
    tl.to(sgB, { opacity: 1, duration: .6 }, L5.s + 2.6 * W5); popN(nds[2], L5.s + 2.65 * W5); tl.to(me, { x: 800, y: 0, duration: .8 * W5, ease: 'power2.inOut' }, L5.s + 2.75 * W5); sfx(L5.s + 2.75 * W5, 'tick', 1.3);
    const tE = L5.s + 3.6 * W5 + (SJ ? .8 : 0); tl.to([me, sgA, sgB].concat(nds.map(n => n.d), nds.map(n => n.lb)), { opacity: 0, duration: .5 }, tE); foldText(fin, tE + .35); sfx(tE + .45, 'ding', .8);
  } else if (k == 23) {
    // ② 엄마가 입력 중 + ③ 문자 보냄을 한 장면으로(2026-12-09 사용자): 어두워짐 없이 이어짐, 아이 머리 위 하트 없음
    const l3 = LN('w24_01'), at3 = f => l3.s + f * (l3.e - l3.s);
    gbg(YL); const me2 = ORB('나_졸음', 960, 540, 130, YL), mm = ORB('엄마', 1320, 560, 105, BL), ph = PHONE(960, 540);
    const dots = hid(g.appendChild(el('div', '', { position: 'absolute', left: '1245px', top: '340px', width: '150px', height: '86px', borderRadius: '43px', background: '#fffdf7', boxShadow: '0 14px 30px rgba(0,0,0,.4)', transformOrigin: '50% 100%' }, TAIL + '<div class="dd" style="position:absolute;left:33px;top:34px;width:18px;height:18px;border-radius:50%;background:#0f1f3a"></div><div class="dd" style="position:absolute;left:66px;top:34px;width:18px;height:18px;border-radius:50%;background:#0f1f3a"></div><div class="dd" style="position:absolute;left:99px;top:34px;width:18px;height:18px;border-radius:50%;background:#0f1f3a"></div>')));
    const nb = hid(g.appendChild(el('div', '', { position: 'absolute', left: '1160px', top: '325px', padding: '16px 36px', borderRadius: '40px', background: '#fffdf7', color: '#0f1f3a', font: '700 50px ' + F, boxShadow: '0 14px 30px rgba(0,0,0,.4)', whiteSpace: 'nowrap', transformOrigin: '50% 100%' }, '힘내요' + TAIL))), env = ENV(1320, 380, .5), env2 = ENV(960, 330, .5);
    keep = me2;
    make(me2, 960, 540, l.s - .35, [YL], 1, 36); tl.to(me2, { x: -360, duration: .75, ease: 'power3.inOut' }, at(.12)); make(ph, 960, 540, at(.22), [PKc], 1, 36); make(mm, 1320, 560, at(.5), [BL], 1, 28);
    pop(dots, at(.74)); dots.querySelectorAll('.dd').forEach((d, q) => { gsap.set(d, { opacity: .3 }); tl.to(d, { opacity: 1, y: -9, duration: .26, yoyo: true, repeat: 7, ease: 'sine.inOut' }, at(.86) + q * .2); }); sfx(at(.74), 'pop', .6);
    tl.to(dots, { scale: .3, opacity: 0, duration: .25, ease: 'power2.in' }, at3(.04));
    pop(nb, at3(.12)); sfx(at3(.12), 'pop', .7); tl.to(nb, { scale: .3, opacity: 0, duration: .25, ease: 'power2.in' }, at3(.3)); tl.to(mm, { y: -14, duration: .25, yoyo: true, repeat: 3, ease: 'sine.inOut' }, at3(.14));
    const e1 = at3(.32); tl.fromTo(env, { opacity: 0, scale: .1 }, { opacity: 1, scale: .5, duration: .3, ease: 'back.out(2)', immediateRender: false }, e1); tl.to(env, { x: -170, y: -70, rotation: -10, duration: .3, ease: 'power2.out' }, e1 + .3); tl.to(env, { x: -360, y: 130, rotation: 0, duration: .3, ease: 'power2.in' }, e1 + .6); tl.to(env, { scale: .15, opacity: 0, duration: .2 }, e1 + .9);
    const t1 = e1 + 1.0; tl.to(ph, { rotation: 5, duration: .07, yoyo: true, repeat: 9, ease: 'sine.inOut', transformOrigin: '50% 50%' }, t1); rings(960, 540, t1, PKc); sfx(t1, 'tick', 1.6);
    const t2 = t1 + .5; tl.fromTo(env2, { opacity: 0, scale: .1 }, { opacity: 1, scale: .5, duration: .3, ease: 'back.out(2)', immediateRender: false }, t2); tl.to(env2, { x: -190, y: -70, rotation: -10, duration: .3, ease: 'power2.out' }, t2 + .3); tl.to(env2, { x: -360, y: 200, rotation: 0, duration: .3, ease: 'power2.in' }, t2 + .6); tl.to(env2, { scale: .2, opacity: 0, duration: .25 }, t2 + .9); tl.to(me2, { scale: 1.08, duration: .22, yoyo: true, repeat: 1, ease: 'sine.out' }, t2 + .9); sfx(t2 + .95, 'ding', .7);
  } else if (k == 45) {
    // ④ 깨어남 + ⑤ 다시 한 걸음을 한 장면으로(2026-12-09 사용자): 어두워짐 없이 길 위의 「나」가 그대로 걷는다
    const l5 = LN('w24_03'), at5 = f => l5.s + f * (l5.e - l5.s);
    gbg(YL); const mk2 = (img, c) => { const d = hid(el('div', '', { position: 'absolute', left: '740px', top: '320px', width: '440px', height: '440px', borderRadius: '50%', background: 'url(assets/' + img + '.png) center/cover', border: '6px solid ' + c, boxShadow: '0 24px 40px rgba(0,0,0,.55)', transformOrigin: '50% 50%' })); g.appendChild(d); return d; };
    const sl = ORB('나_졸음', 600, 540, 130, YL), aw = mk2('나_번쩍', '#fff'), fl = hid(el('div', '', { position: 'absolute', left: '560px', top: '140px', width: '800px', height: '800px', borderRadius: '50%', background: '#fff', filter: 'blur(70px)' })); g.appendChild(fl);
    const road = BAR(300, 700, 1320), me = ORB('나', 760, 560, 95, YL), sps = [], fin = TXT('다시 <span style="color:' + MT + '">한 걸음</span>', 960, 400, 170, '#fff');
    gsap.set(sl, { opacity: 1 }); tl.to(sl, { x: 360, scale: 440 / 260, duration: .85, ease: 'power3.inOut' }, .25); sfx(.3, 'whoosh', .6);
    tl.fromTo(fl, { opacity: 0, scale: .4 }, { opacity: .22, scale: 1.2, duration: .35, ease: 'power2.out', immediateRender: false }, at(.2)); tl.to(fl, { opacity: 0, duration: .5 }, at(.2) + .35); tl.set(aw, { opacity: 1 }, at(.22)); tl.set(sl, { opacity: 0 }, at(.22)); sfx(at(.2), 'ding', .8);
    tl.to(aw, { x: -100, y: 160, scale: 95 / 220, duration: .7, ease: 'power3.inOut' }, at(.52)); tl.fromTo(me, { opacity: 0, scale: 95 / 95 }, { opacity: 1, duration: .15, immediateRender: false }, at(.52) + .6); tl.set(aw, { opacity: 0 }, at(.52) + .62); tl.fromTo(road, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .7, ease: 'power2.inOut', immediateRender: false }, at(.5)); sfx(at(.56), 'tick', 1.6);
    [0, 1, 2].forEach(q => { const t0 = at5(.15) + q * .46, sp = STEP(880 + q * 180, 665, '#fff'); tl.to(me, { x: 180 * (q + 1), duration: .42, ease: 'power2.inOut' }, t0); tl.to(me, { y: -26, duration: .21, yoyo: true, repeat: 1, ease: 'sine.out' }, t0); tl.fromTo(sp, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .3, ease: 'back.out(2)', immediateRender: false }, t0 + .3); sfx(t0 + .3, 'tick', 1.6); sps.push(sp); });
    tl.to([road, me].concat(sps), { opacity: 0, duration: .4 }, at5(.8)); foldText(fin, at5(.82)); sfx(at5(.92), 'ding', .8);
  } else if (k == 4) {
    gbg(YL); const mk2 = (img, c) => { const d = hid(el('div', '', { position: 'absolute', left: '740px', top: '320px', width: '440px', height: '440px', borderRadius: '50%', background: 'url(assets/' + img + '.png) center/cover', border: '6px solid ' + c, boxShadow: '0 24px 40px rgba(0,0,0,.55)', transformOrigin: '50% 50%' })); g.appendChild(d); return d; };
    const sl = ORB('나_졸음', 600, 540, 130, YL), aw = mk2('나_번쩍', '#fff'), fl = hid(el('div', '', { position: 'absolute', left: '560px', top: '140px', width: '800px', height: '800px', borderRadius: '50%', background: '#fff', filter: 'blur(70px)' })); g.appendChild(fl);
    const road = BAR(300, 700, 1320), me = ORB('나', 760, 560, 95, YL);
    gsap.set(sl, { opacity: 1 }); tl.to(sl, { x: 360, scale: 440 / 260, duration: .85, ease: 'power3.inOut' }, .25); rings(600, 540, .3, YL, 2); sfx(.3, 'whoosh', .6); tl.fromTo(fl, { opacity: 0, scale: .4 }, { opacity: .22, scale: 1.2, duration: .35, ease: 'power2.out', immediateRender: false }, at(.2)); tl.to(fl, { opacity: 0, duration: .5 }, at(.2) + .35); tl.set(aw, { opacity: 1 }, at(.22)); tl.set(sl, { opacity: 0 }, at(.22)); sfx(at(.2), 'ding', .8); rings(960, 540, at(.22), '#fff', 2);
    tl.to(aw, { scale: .05, opacity: 0, duration: .5, ease: 'power3.in' }, at(.52)); tl.fromTo(me, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .55, ease: 'back.out(2)', immediateRender: false }, at(.56)); tl.fromTo(road, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .7, ease: 'power2.inOut', immediateRender: false }, at(.5)); sfx(at(.56), 'tick', 1.6);
  } else {
    gbg(MT); const road = BAR(300, 700, 1320), me = ORB('나', 760, 560, 95, YL); const sps = [], fin = TXT('다시 <span style="color:' + MT + '">한 걸음</span>', 960, 400, 170, '#fff');
    tl.fromTo(road, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .6, ease: 'power2.inOut', immediateRender: false }, l.s - .4); tl.fromTo(me, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .55, ease: 'back.out(2)', immediateRender: false }, l.s - .1);
    [0, 1, 2].forEach(i => { const t0 = at(.15) + i * .46, sp = STEP(880 + i * 180, 665, '#fff'); tl.to(me, { x: 180 * (i + 1), duration: .42, ease: 'power2.inOut' }, t0); tl.to(me, { y: -26, duration: .21, yoyo: true, repeat: 1, ease: 'sine.out' }, t0); tl.fromTo(sp, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .3, ease: 'back.out(2)', immediateRender: false }, t0 + .3); sfx(t0 + .3, 'tick', 1.6); sps.push(sp); });
    tl.to([road, me].concat(sps), { opacity: 0, duration: .4 }, at(.8)); foldText(fin, at(.82)); sfx(at(.92), 'ding', .8);
  }
  tl.fromTo(cam, { scale: k == 4 || k == 45 ? 1.02 : 1 }, { scale: k == 4 || k == 45 ? 1.04 : 1.02, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(keep ? Array.from(g.children).filter(c => c !== keep) : g, { opacity: 0, duration: .9 }, T.total - .9);
}
[1, 2, 3, 4, 5, 23, 45].forEach(k => { BUILDERS['c20k_' + k] = (tl, T) => c20k(tl, T, k); });
BUILDERS.c20_all = (tl, T) => c20k(tl, T, 100);
BUILDERS.c20_curve = (tl, T) => c20k(tl, T, 1200);
BUILDERS.c21_all = (tl, T) => c20k(tl, T, 300);
BUILDERS.c22_all = (tl, T) => c20k(tl, T, 500);
BUILDERS.c22_final = (tl, T) => c20k(tl, T, 600);
BUILDERS.c29_all = (tl, T) => c20k(tl, T, 800);
['a', 'b', 'c'].forEach((v, q) => { BUILDERS['c35s_' + v] = (tl, T) => c20k(tl, T, 1401 + q); });
['a', 'b', 'c'].forEach((v, q) => { BUILDERS['c32s_' + v] = (tl, T) => c20k(tl, T, 1101 + q); });
['a', 'b', 'c'].forEach((v, q) => { BUILDERS['c31s_' + v] = (tl, T) => c20k(tl, T, 1001 + q); });
['a', 'b', 'c'].forEach((v, q) => { BUILDERS['c30s_' + v] = (tl, T) => c20k(tl, T, 901 + q); });
['a', 'b', 'c'].forEach((v, q) => { BUILDERS['c29s_' + v] = (tl, T) => c20k(tl, T, 701 + q); });
['a', 'b', 'c'].forEach((v, q) => { BUILDERS['c22s_' + v] = (tl, T) => c20k(tl, T, 401 + q); });
['a', 'b', 'c'].forEach((v, q) => { BUILDERS['c21s_' + v] = (tl, T) => c20k(tl, T, 201 + q); });


// 2차 20번 쪽지(1:1, 실제 쪽지함 · 대화 화면, 말풍선이 하나씩 쌓임)
BUILDERS.c20_note = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif', l1 = L('w20_01');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0 }, 0); sfx(0, 'swell', .7);
  const t1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '380px', textAlign: 'center' }, '<div style="font:700 46px ' + F + ';color:' + CB.pk + ';letter-spacing:6px;margin-bottom:18px">함께 걷는 길</div><div style="font:800 120px ' + F + ';color:#fff;letter-spacing:-2px">쪽지</div>'); cam.appendChild(t1);
  soft(tl, t1.children[0], l1.s - .2, 1.0); soft(tl, t1.children[1], l1.s + .4, 1.0); tl.to(t1, { opacity: 0, y: -30, duration: .7 }, l1.e + .1);
  const PX = 765, PY = 110, ph = el('div', '', { position: 'absolute', left: PX + 'px', top: PY + 'px', width: '390px', height: '845px', borderRadius: '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)', opacity: 0 }); cam.appendChild(ph);
  const scr = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: '44px', overflow: 'hidden', background: '#eef6f3' }); ph.appendChild(scr);
  const SH = {}; ['app_msg_list', 'app_msg_c1', 'app_msg_c2', 'app_msg_c3'].forEach((n, i) => { const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', opacity: i ? 0 : 1 }); im.src = 'stills/' + n + '.png'; scr.appendChild(im); SH[n] = im; });
  tl.fromTo(ph, { opacity: 0, y: 160 }, { opacity: 1, y: 0, duration: 1.4, ease: 'power3.out', immediateRender: false }, l1.e + .2); sfx(l1.e + .2, 'whoosh', .6);
  let cur = 'app_msg_list';
  const go = (n, t, slide) => { if (n === cur) return; if (slide) { swapShot(tl, SH[cur], SH[n], t); sfx(t, 'page'); } else { tl.set(SH[n], { opacity: 1, zIndex: 50 }, t); tl.set(SH[cur], { opacity: 0 }, t + .02); sfx(t, 'ding', .6); } cur = n; };
  const X = u => PX + 14 - 7.75 + u * .968, Y = v => PY + 14 + v * .968, BX = (u0, v0, u1, v1) => [X(u0) - 8, Y(v0) - 8, X(u1) + 8, Y(v1) + 8];
  const ST = [['w20_02', '01', '쪽지 쓰기', [['app_msg_list', 0, 1]], [16, 790, 376, 822], '건네고 싶은 말이 생기면<br>' + pkT('쪽지 쓰기')],
    ['w20_03', '02', '바로 도착', [['app_msg_c1', -.35, 1]], [12, 206, 218, 258], '쪽지 한 장이<br>' + pkT('상대 폰에 바로')],
    ['w20_04', '03', '대화', [['app_msg_c2', .3], ['app_msg_c3', 1.6]], [12, 190, 378, 470], '주고받은 말이<br>' + pkT('대화처럼 차곡차곡')]];
  ST.forEach(([id, no, name, seq, box, txt], i) => {
    const l = L(id), next = ST[i + 1], endT = next ? L(next[0]).s - .8 : T.total - 1.0;
    const ttl = el('div', '', { position: 'absolute', left: '60px', top: '380px', width: '620px', textAlign: 'right' }, '<div style="font:700 44px ' + F + ';color:' + CB.pk + ';letter-spacing:4px">' + no + '</div><div style="font:800 ' + (name.length > 3 ? 112 : 140) + 'px ' + F + ';color:#fff;white-space:nowrap">' + name + '</div>'); cam.appendChild(ttl);
    soft(tl, ttl, l.s - .3, .9); tl.to(ttl, { opacity: 0, y: -20, duration: .45 }, endT);
    const it = indexTag(S, '함께 걷는 길', no, name); tl.to(it, { opacity: 1, duration: .5 }, l.s - .3); tl.to(it, { opacity: 0, duration: .4 }, endT);
    seq.forEach(([n, o, slide]) => go(n, l.s + o, slide));
    const d = el('div', '', { position: 'absolute', left: '1240px', top: '430px', width: '640px', font: '600 50px ' + F, color: CB.sub, lineHeight: 1.45 }, txt); cam.appendChild(d);
    soft(tl, d, l.s + .1, .8, 16); tl.to(d, { opacity: 0, duration: .45 }, endT);
    focusA(tl, cam, { box: BX.apply(null, box), t: l.s + .1, tOut: l.e - .5, w: 8, L: 34, g: 60, fade: .6, cap: 'butt', hr: .5, ul: 4, ulw: 6 });
  });
  tl.fromTo(cam, { scale: 1 }, { scale: 1.04, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 2차 21번 응원 한마디(실제 응원하기 쓰기 화면: 기본 문구가 채워져 있음 → 고쳐 씀 → 보내기)
BUILDERS.c21_cheerword = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif', l1 = L('w21_01'), l2 = L('w21_02'), l3 = L('w21_03'), l4 = L('w21_04'), l5 = L('w21_05');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0 }, 0); sfx(0, 'swell', .7);
  const t1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '380px', textAlign: 'center' }, '<div style="font:700 46px ' + F + ';color:' + CB.pk + ';letter-spacing:6px;margin-bottom:18px">함께 걷는 길</div><div style="font:800 120px ' + F + ';color:#fff;letter-spacing:-2px">응원 한마디</div>'); cam.appendChild(t1);
  soft(tl, t1.children[0], .3, .9); soft(tl, t1.children[1], .7, 1.0); tl.to(t1, { opacity: 0, y: -30, duration: .6 }, l1.s - .5);
  const PX = 765, PY = 110, ph = el('div', '', { position: 'absolute', left: PX + 'px', top: PY + 'px', width: '390px', height: '845px', borderRadius: '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)', opacity: 0 }); cam.appendChild(ph);
  const scr = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: '44px', overflow: 'hidden', background: '#f1f7f5' }); ph.appendChild(scr);
  const SH = {}; ['0', '1', '2', '3'].forEach((k, i) => { const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', opacity: i ? 0 : 1 }); im.src = 'stills/app_cheer_' + k + '.png'; scr.appendChild(im); SH[k] = im; });
  tl.fromTo(ph, { opacity: 0, y: 160 }, { opacity: 1, y: 0, duration: 1.3, ease: 'power3.out', immediateRender: false }, l1.s - .3); sfx(l1.s - .3, 'whoosh', .6);
  const X = u => PX + 14 - 7.75 + u * .968, Y = v => PY + 14 + v * .968, BX = (u0, v0, u1, v1) => [X(u0) - 8, Y(v0) - 8, X(u1) + 8, Y(v1) + 8];
  const step = (no, name, t0, t1x, txt, box, fo) => {
    const ttl = el('div', '', { position: 'absolute', left: '60px', top: '380px', width: '620px', textAlign: 'right' }, '<div style="font:700 44px ' + F + ';color:' + CB.pk + ';letter-spacing:4px">' + no + '</div><div style="font:800 ' + (name.length > 3 ? 112 : 140) + 'px ' + F + ';color:#fff;white-space:nowrap">' + name + '</div>'); cam.appendChild(ttl);
    soft(tl, ttl, t0 - .2, .9); tl.to(ttl, { opacity: 0, y: -20, duration: .45 }, t1x);
    const it = indexTag(S, '함께 걷는 길', no, name); tl.to(it, { opacity: 1, duration: .5 }, t0 - .2); tl.to(it, { opacity: 0, duration: .4 }, t1x);
    if (txt) { const d = el('div', '', { position: 'absolute', left: '1240px', top: '430px', width: '640px', font: '600 50px ' + F, color: CB.sub, lineHeight: 1.45 }, txt); cam.appendChild(d); soft(tl, d, t0 + .1, .8, 16); tl.to(d, { opacity: 0, duration: .45 }, t1x); }
    if (box) focusA(tl, cam, Object.assign({ box: BX.apply(null, box), t: t0 + .1, tOut: t1x - .1, w: 8, L: 34, g: 60, fade: .6, cap: 'butt', hr: .5, ul: 4, ulw: 6 }, fo || {}));
  };
  const TA = [16, 124, 374, 236];
  step('01', '기본 문구', l1.s, l2.s - .5, '몰라도 괜찮아요<br>' + pkT('기본 문구가 채워져 있어요'), TA);
  // 02 고쳐 쓰기: 예시 문구 셋이 글 칸에 차례로 바뀌고, 오른쪽에 크게
  step('02', '고쳐 쓰기', l2.s, l5.s - .5, null, TA);
  [[l2, '1'], [l3, '2'], [l4, '3']].forEach(([l, k], i) => {
    tl.set(SH[k], { opacity: 1, zIndex: 10 + i }, l.s); sfx(l.s, 'tick', 1.6);
    const big = el('div', '', { position: 'absolute', left: '1230px', top: '440px', width: '660px', font: '800 58px ' + F, color: '#fff', lineHeight: 1.35 }, '<span style="color:' + CB.pk + '">“</span>' + LN('w21_0' + (i + 2)).text.replace(', ', ',<br>') + '<span style="color:' + CB.pk + '">”</span>'); cam.appendChild(big);
    soft(tl, big, l.s + .05, .5, 12); tl.to(big, { opacity: 0, duration: .35 }, l.e + .15);
  });
  step('03', '보내기', l5.s, T.total - 1.0, '짧은 한마디면<br>' + pkT('충분해요'), [16, 282, 374, 334]);
  sfx(l5.s + 1.2, 'ding', .7);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.04, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 2차 22번 용기(감정 장면): 망설이는 「나」 → 떠오르는 얼굴 → 보내기, 봉투가 빛 속으로
BUILDERS.c22_courage = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), a = LN('w22_01'), b = LN('w22_02'), c = LN('w22_03'), F = 'Pretendard, sans-serif';
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 1450, 420, 560); sfx(0, 'swell', .6);
  const face = el('div', '', { position: 'absolute', left: '360px', top: '330px', width: '420px', height: '420px', borderRadius: '50%', overflow: 'hidden', boxShadow: '0 30px 60px rgba(0,0,0,.45)', opacity: 0 }, '<img src="assets/나.png" style="width:100%;height:100%">'); cam.appendChild(face);
  const btn = el('div', '', { position: 'absolute', left: '440px', top: '800px', width: '260px', height: '76px', borderRadius: '16px', background: '#0d7a68', color: '#fff', font: '800 34px ' + F, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 16px 30px rgba(0,0,0,.35)', opacity: 0 }, '응원 보내기'); cam.appendChild(btn);
  const txt = (h, top, sz) => { const d = el('div', '', { position: 'absolute', left: '960px', top: top + 'px', width: '900px', font: '800 ' + sz + 'px ' + F, color: '#fff', lineHeight: 1.35 }, h); cam.appendChild(d); return d; };
  // w22_01: 망설임
  tl.fromTo(face, { opacity: 0, scale: .94 }, { opacity: 1, scale: 1, duration: 1.0, immediateRender: false }, a.s - .5);
  const t1 = txt('그 한마디를 보내는 데도,<br>' + pkT('용기') + '가 필요해요.', 380, 72); soft(tl, t1, a.s, 1.0);
  tl.fromTo(btn, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .7, immediateRender: false }, a.s + .8);
  tl.to(face, { x: -14, duration: .8, yoyo: true, repeat: 1, ease: 'sine.inOut' }, a.s + 1.4);   // 망설이며 살짝 기울기
  tl.to(t1, { opacity: 0, y: -20, duration: .6 }, b.s - .4);
  // w22_02: 떠오르는 얼굴들
  const T2 = txt('누군가를 떠올리고,<br>한 줄 적어 보내는 ' + pkT('마음'), 380, 72); soft(tl, T2, b.s, 1.0);
  const MEM = [['엄마', 1060, 220], ['친구', 1300, 170], ['할머니', 1540, 230]].map(([n, x, y], i) => { const d = el('div', '', { position: 'absolute', left: x + 'px', top: y + 'px', width: '110px', height: '110px', borderRadius: '50%', overflow: 'hidden', border: '4px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', opacity: 0 }, '<img src="assets/' + n + '.png" style="width:100%;height:100%">'); cam.appendChild(d); tl.fromTo(d, { opacity: 0, y: 20 }, { opacity: .95, y: 0, duration: .7, immediateRender: false }, b.s + .4 + i * .35); return d; });
  tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.6, immediateRender: false }, b.s + .4);
  tl.to(T2, { opacity: 0, y: -20, duration: .6 }, c.s - .4);
  // w22_03: 보내기 → 봉투가 빛 속으로
  tl.to(btn, { scale: .92, duration: .12, yoyo: true, repeat: 1 }, c.s - .2); sfx(c.s - .2, 'tick', 2);
  // 봉투 세 장이 차례로 엄마 → 친구 → 할머니에게 날아가 닿는다
  const ENV = '<svg viewBox="0 0 100 70" width="100" height="70"><rect x="2" y="2" width="96" height="66" rx="8" fill="#fffdf7" stroke="#ff4fa3" stroke-width="4"/><path d="M4 6 L50 40 L96 6" fill="none" stroke="#ff4fa3" stroke-width="4"/></svg>';
  const TG = [[1060, 220], [1300, 170], [1540, 230]];
  TG.forEach(([tx, ty], i) => {
    const t0 = c.s + i * .75, env = el('div', '', { position: 'absolute', left: '520px', top: '760px', width: '100px', height: '70px', opacity: 0 }, ENV); cam.appendChild(env);
    if (i) { tl.to(btn, { scale: .92, duration: .12, yoyo: true, repeat: 1 }, t0 - .2); }
    tl.set(env, { opacity: 1 }, t0);
    tl.to(env, { x: tx + 5 - 520, y: ty + 20 - 760, rotation: 10, scale: .55, duration: 1.0, ease: 'power2.inOut' }, t0); sfx(t0, 'whoosh', .5);
    tl.to(env, { opacity: 0, scale: .3, duration: .25 }, t0 + 1.0); sfx(t0 + 1.0, 'ding', .55);
    tl.to(MEM[i], { scale: 1.18, duration: .2, yoyo: true, repeat: 1 }, t0 + 1.0);
    tl.to(MEM[i], { boxShadow: '0 0 0 6px #ff4fa3', duration: .2 }, t0 + 1.0);
  });
  tl.to(lp, { scale: 1.25, duration: 1.2 }, c.s + 2.5);
  const T3 = txt('그 마음이,<br>' + pkT('함께 걷는 길') + '의 시작이에요.', 480, 76); soft(tl, T3, c.s + .4, 1.0);
  tl.to(MEM, { y: -10, duration: 1.0, yoyo: true, repeat: 1, ease: 'sine.inOut' }, c.s + 2.6);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.04, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 2차 23번 질문(감정 장면): 어둠 속 질문 하나 + 정적 → 멀리 조용히 빛나는 폰 하나(누군가 기다리는)
BUILDERS.c23_question = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), a = LN('w23_01'), b = LN('w23_02'), F = 'Pretendard, sans-serif';
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  sfx(0, 'swell', .5);
  const q = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '420px', textAlign: 'center', font: '800 96px ' + F, color: '#fff', letterSpacing: '-1px' }, '지금, 떠오르는 ' + pkT('사람') + '이 있나요?'); cam.appendChild(q);
  soft(tl, q, a.s - .2, 1.4, 10);
  tl.to(q, { y: -170, scale: .72, opacity: .85, duration: 1.2, ease: 'power2.inOut' }, b.s - .6);
  // 멀리 폰 하나, 화면이 조용히 숨 쉬듯 빛난다
  const lp = pool(cam, 960, 690, 330);
  const ph = el('div', '', { position: 'absolute', left: '895px', top: '560px', width: '130px', height: '250px', borderRadius: '22px', background: '#11171a', padding: '6px', boxSizing: 'border-box', boxShadow: '0 20px 40px rgba(0,0,0,.5)', opacity: 0 }); cam.appendChild(ph);
  const sc = el('div', '', { width: '100%', height: '100%', borderRadius: '17px', background: 'linear-gradient(180deg,#1d3a63,#0f2140)' }); ph.appendChild(sc);
  tl.fromTo([ph, lp], { opacity: 0 }, { opacity: 1, duration: 1.2, immediateRender: false }, b.s - .2);
  tl.fromTo(sc, { filter: 'brightness(.8)' }, { filter: 'brightness(1.6)', duration: 1.1, yoyo: true, repeat: 3, ease: 'sine.inOut', immediateRender: false }, b.s + .3);
  const t2 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '850px', textAlign: 'center', font: '700 52px ' + F, color: CB.sub }, '그 사람도, 누군가의 ' + pkT('한마디') + '를 기다리고 있을지 몰라요.'); cam.appendChild(t2);
  soft(tl, t2, b.s + .1, 1.0, 12);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.05, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 2차 24번 응원 도착(절정 시작): 졸던 「나」 옆 폰에 응원 알림 「띵」 → 눈 번쩍 → 「멈춘 자리에서, 다시 한 걸음」
BUILDERS.c24_arrive = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), a = LN('w24_01'), b = LN('w24_02'), c = LN('w24_03'), F = 'Pretendard, sans-serif';
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 1240, 520, 520); sfx(0, 'swell', .5);
  const face = n => { const d = el('div', '', { position: 'absolute', left: '300px', top: '270px', width: '480px', height: '480px', borderRadius: '50%', overflow: 'hidden', boxShadow: '0 30px 60px rgba(0,0,0,.45)', opacity: 0 }, '<img src="assets/' + n + '.png" style="width:100%;height:100%">'); cam.appendChild(d); return d; };
  const sleepy = face('나_졸음'), wake = face('나_번쩍');
  tl.fromTo(sleepy, { opacity: 0 }, { opacity: 1, duration: .8, immediateRender: false }, .2);
  // 폰(23번의 그 폰)
  const ph = el('div', '', { position: 'absolute', left: '1060px', top: '180px', width: '360px', height: '700px', borderRadius: '50px', background: '#11171a', padding: '12px', boxSizing: 'border-box', boxShadow: '0 40px 80px rgba(0,0,0,.5)', opacity: 0 }); cam.appendChild(ph);
  const sc = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: '40px', overflow: 'hidden', background: 'linear-gradient(180deg,#1d3a63,#0f2140)' }); ph.appendChild(sc);
  const clock = el('div', '', { position: 'absolute', left: 0, width: '100%', top: '90px', textAlign: 'center', font: '300 92px ' + F, color: 'rgba(255,255,255,.85)' }, '7:10'); sc.appendChild(clock);
  tl.fromTo(ph, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.0, immediateRender: false }, .3);
  // 응원 알림 카드
  const card = el('div', '', { position: 'absolute', left: '14px', right: '14px', top: '250px', padding: '18px 18px 20px', borderRadius: '22px', background: '#fffdf7', boxShadow: '0 16px 30px rgba(0,0,0,.35)', opacity: 0 },
    '<div style="display:flex;align-items:center;gap:10px"><div style="width:44px;height:44px;border-radius:50%;overflow:hidden;border:2px solid #fff"><img src="assets/엄마.png" style="width:100%;height:100%"></div><div><div style="font:800 20px ' + F + ';color:#0f1f3a">엄마</div><div style="font:700 15px ' + F + ';color:#0d7a68">성경통독 응원</div></div><div style="margin-left:auto;font:600 14px ' + F + ';color:#8a97a8">지금</div></div><div style="font:700 24px ' + F + ';color:#0f1f3a;margin-top:12px;line-height:1.35">오늘도 한 장,<br>같이 읽어요</div>'); sc.appendChild(card);
  tl.fromTo(card, { opacity: 0, y: -60, scale: .9 }, { opacity: 1, y: 0, scale: 1, duration: .6, ease: 'back.out(1.7)', immediateRender: false }, a.s + 1.2); sfx(a.s + 1.2, 'ding', 1.0);
  tl.fromTo(ph, { rotation: -2 }, { rotation: 2, duration: .07, yoyo: true, repeat: 7, immediateRender: false }, a.s + 1.2);   // 진동
  tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.0, immediateRender: false }, a.s + 1.2);
  const txt = (h, s, e) => { const d = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '880px', textAlign: 'center', font: '700 54px ' + F, color: '#fff' }, h); cam.appendChild(d); soft(tl, d, s, .8, 12); if (e) tl.to(d, { opacity: 0, duration: .4 }, e); return d; };
  txt('폰이 울리고, ' + pkT('응원이 도착'), a.s + .2, b.s - .3);
  // w24_02: 눈이 번쩍
  tl.to(sleepy, { opacity: 0, duration: .15 }, b.s + .4); tl.to(wake, { opacity: 1, duration: .15 }, b.s + .4); sfx(b.s + .4, 'stamp', .8);
  tl.fromTo(wake, { scale: 1 }, { scale: 1.08, duration: .25, yoyo: true, repeat: 1, immediateRender: false }, b.s + .4);
  for (let k = 0; k < 12; k++) { const st = el('div', 'star', { left: '540px', top: '510px', opacity: 0, zIndex: 14 }); cam.appendChild(st); const ang = k / 12 * Math.PI * 2, d = 300 + (k % 3) * 80; tl.fromTo(st, { x: 0, y: 0, scale: .4, opacity: 1 }, { x: Math.cos(ang) * d, y: Math.sin(ang) * d * .8, scale: 1.4, rotation: 180, opacity: 0, duration: 1.0, ease: 'power2.out', immediateRender: false }, b.s + .45); }
  txt('한마디에 ' + pkT('눈이 번쩍'), b.s + .2, c.s - .4);
  // w24_03: 크게 남기기
  tl.to([ph, wake], { opacity: .08, duration: .8 }, c.s - .3);
  const fin = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '420px', textAlign: 'center', font: '800 104px ' + F, color: '#fff', letterSpacing: '-2px' }, '멈춘 자리에서,<br>' + pkT('다시 한 걸음') + '.'); fin.style.lineHeight = 1.3; cam.appendChild(fin);
  soft(tl, fin, c.s, 1.2); sfx(c.s + .6, 'bell', .7);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.04, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 2차 25번 절정: 어둠 속 가족 넷 — 「나」부터 차례로 빛을 받아 깨어나고, 넷이 함께 빛난다
BUILDERS.c25_wake = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), a = LN('w25_01'), b = LN('w25_02'), F = 'Pretendard, sans-serif';
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  sfx(0, 'swell', .7);
  const M = [['나_번쩍', 480], ['엄마', 800], ['아빠', 1120], ['할머니', 1440]], Y = 500, R = 130;
  const lights = [], faces = M.map(([n, x], i) => {
    const lp = pool(cam, x, Y, 260); lights.push(lp);
    const d = el('div', '', { position: 'absolute', left: (x - R) + 'px', top: (Y - R) + 'px', width: 2 * R + 'px', height: 2 * R + 'px', borderRadius: '50%', overflow: 'hidden', border: '6px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 30px 60px rgba(0,0,0,.45)', filter: 'brightness(.25) saturate(.3)', opacity: 0 }, '<img src="assets/' + n + '.png" style="width:100%;height:100%">'); cam.appendChild(d); return d; });
  tl.to(faces, { opacity: 1, duration: 1.2 }, .2);
  // w25_01: 「나」부터 차례로 깨어남
  const step = (a.e - a.s - .4) / 4;
  faces.forEach((f, i) => { const t = a.s + .2 + i * step;
    tl.to(f, { filter: 'brightness(1) saturate(1)', duration: .5 }, t); tl.fromTo(f, { scale: 1 }, { scale: 1.1, duration: .25, yoyo: true, repeat: 1, immediateRender: false }, t);
    tl.fromTo(lights[i], { opacity: 0 }, { opacity: 1, duration: .6, immediateRender: false }, t); sfx(t, 'ding', .45 + i * .1); });
  const t1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '780px', textAlign: 'center', font: '700 56px ' + F, color: '#fff' }, '한 사람이 깨어나면, 곁의 ' + pkT('가족도 함께')); cam.appendChild(t1);
  soft(tl, t1, a.s + .1, .9, 12); tl.to(t1, { opacity: 0, duration: .4 }, b.s - .3);
  // w25_02: 넷이 함께 빛나며 이어지는 민트 선
  const line = el('div', '', { position: 'absolute', left: '480px', top: (Y + R + 30) + 'px', width: '960px', height: '8px', borderRadius: '4px', background: '#34d399', transformOrigin: '0 50%', opacity: 0 }); cam.appendChild(line);
  tl.fromTo(line, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: 1.0, ease: 'power2.inOut', immediateRender: false }, b.s); sfx(b.s + .9, 'bell', .8);
  tl.to(faces, { y: -14, duration: .6, yoyo: true, repeat: 1, ease: 'sine.inOut', stagger: .12 }, b.s + .2);
  const t2 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '780px', textAlign: 'center', font: '800 72px ' + F, color: '#fff' }, pkT('함께라서') + ', 다시 걸을 수 있어요.'); cam.appendChild(t2);
  soft(tl, t2, b.s + .1, 1.0, 12);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.05, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 2차 26번 답장 응원(실제 대화 화면: 받은 응원 → 답장 응원 → 응원함) → 두 사람 사이 응원이 커짐
BUILDERS.c26_reply = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), L = id => LN(id), F = 'Pretendard, sans-serif', l1 = L('w26_01'), l2 = L('w26_02'), l3 = L('w26_03');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0 }, 0); sfx(0, 'swell', .7);
  const t1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '380px', textAlign: 'center' }, '<div style="font:700 46px ' + F + ';color:' + CB.pk + ';letter-spacing:6px;margin-bottom:18px">함께 걷는 길</div><div style="font:800 120px ' + F + ';color:#fff;letter-spacing:-2px">답장 응원</div>'); cam.appendChild(t1);
  soft(tl, t1.children[0], .3, .9); soft(tl, t1.children[1], .7, 1.0); tl.to(t1, { opacity: 0, y: -30, duration: .6 }, l1.s - .5);
  const PX = 765, PY = 110, ph = el('div', '', { position: 'absolute', left: PX + 'px', top: PY + 'px', width: '390px', height: '845px', borderRadius: '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)', opacity: 0 }); cam.appendChild(ph);
  const scr = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: '44px', overflow: 'hidden', background: '#eef6f3' }); ph.appendChild(scr);
  const SH = {}; ['1', '2', '3'].forEach((k, i) => { const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', opacity: i ? 0 : 1 }); im.src = 'stills/app_reply_' + k + '.png'; scr.appendChild(im); SH[k] = im; });
  tl.fromTo(ph, { opacity: 0, y: 160 }, { opacity: 1, y: 0, duration: 1.3, ease: 'power3.out', immediateRender: false }, l1.s - .4); sfx(l1.s - .4, 'whoosh', .6);
  const X = u => PX + 14 - 7.75 + u * .968, Y = v => PY + 14 + v * .968, BX = (u0, v0, u1, v1) => [X(u0) - 8, Y(v0) - 8, X(u1) + 8, Y(v1) + 8];
  const step = (no, name, t0, t1x, txt, box) => {
    const ttl = el('div', '', { position: 'absolute', left: '60px', top: '380px', width: '620px', textAlign: 'right' }, '<div style="font:700 44px ' + F + ';color:' + CB.pk + ';letter-spacing:4px">' + no + '</div><div style="font:800 ' + (name.length > 3 ? 112 : 140) + 'px ' + F + ';color:#fff;white-space:nowrap">' + name + '</div>'); cam.appendChild(ttl);
    soft(tl, ttl, t0 - .2, .9); tl.to(ttl, { opacity: 0, y: -20, duration: .45 }, t1x);
    const it = indexTag(S, '함께 걷는 길', no, name); tl.to(it, { opacity: 1, duration: .5 }, t0 - .2); tl.to(it, { opacity: 0, duration: .4 }, t1x);
    const d = el('div', '', { position: 'absolute', left: '1240px', top: '430px', width: '640px', font: '600 50px ' + F, color: CB.sub, lineHeight: 1.45 }, txt); cam.appendChild(d); soft(tl, d, t0 + .1, .8, 16); tl.to(d, { opacity: 0, duration: .45 }, t1x);
    focusA(tl, cam, { box: BX.apply(null, box), t: t0 + .1, tOut: t1x - .1, w: 8, L: 34, g: 60, fade: .6, cap: 'butt', hr: .5, ul: 4, ulw: 6 });
  };
  // 01 받은 응원 → 답장 응원 버튼
  step('01', '답장 응원', l1.s, l1.e + .2, '받은 응원을<br>' + pkT('바로 돌려줘요'), [12, 302, 96, 340]);
  tl.set(SH['2'], { opacity: 1, zIndex: 5 }, l1.s + 2.2); sfx(l1.s + 2.2, 'tick', 1.6);
  tl.set(SH['3'], { opacity: 1, zIndex: 6 }, l1.e - .2); sfx(l1.e - .2, 'ding', .8);
  // 02 응원은 커진다: 폰을 내리고 두 사람 사이에 하트가 오가며 커짐
  tl.to(ph, { opacity: 0, scale: .92, duration: .7, ease: 'power2.in' }, l2.s - .5);
  const AV = (n, x) => { const d = el('div', '', { position: 'absolute', left: (x - 120) + 'px', top: '300px', width: '240px', height: '240px', borderRadius: '50%', overflow: 'hidden', border: '6px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 30px 60px rgba(0,0,0,.45)', opacity: 0 }, '<img src="assets/' + n + '.png" style="width:100%;height:100%">'); cam.appendChild(d); return d; };
  const A1 = AV('엄마', 560), A2 = AV('나', 1360);
  soft(tl, A1, l2.s - .2, .7, 0); soft(tl, A2, l2.s - .2, .7, 0);
  const HP = 'M20 36C6 26 0 18 0 11C0 5 5 0 11 0C15 0 18 2 20 6C22 2 25 0 29 0C35 0 40 5 40 11C40 18 34 26 20 36Z';
  [0, 1, 2, 3].forEach(k => { const h = el('div', '', { position: 'absolute', left: '940px', top: '400px', width: '40px', height: '36px', opacity: 0 }, '<svg viewBox="0 0 40 36" width="40" height="36"><path d="' + HP + '" fill="#ff4fa3"/></svg>'); cam.appendChild(h);
    const t = l2.s + .3 + k * .75, dir = k % 2 ? -1 : 1, sc = 1 + k * .55;
    tl.fromTo(h, { x: -320 * dir, opacity: 1, scale: sc }, { x: 320 * dir, scale: sc + .5, duration: .7, ease: 'sine.inOut', immediateRender: false }, t); tl.to(h, { opacity: 0, duration: .15 }, t + .7); sfx(t + .65, 'ding', .35 + k * .12);
    tl.to(k % 2 ? A1 : A2, { scale: 1.08, duration: .15, yoyo: true, repeat: 1 }, t + .65); });
  const t2 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '640px', textAlign: 'center', font: '800 76px ' + F, color: '#fff' }, '응원은 ' + pkT('주고받을수록') + ' 커져요'); cam.appendChild(t2); soft(tl, t2, l2.s + .1, .8, 12); tl.to(t2, { opacity: 0, duration: .4 }, l3.s - .3);
  // 03 마무리 문장
  const big = el('div', '', { position: 'absolute', left: '960px', top: '330px', width: '170px', height: '153px', marginLeft: '-85px', opacity: 0 }, '<svg viewBox="0 0 40 36" width="170" height="153"><path d="' + HP + '" fill="#ff4fa3"/></svg>'); cam.appendChild(big);
  tl.fromTo(big, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .8, ease: 'back.out(1.8)', immediateRender: false }, l3.s); sfx(l3.s + .3, 'bell', .7);
  const t3 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '640px', textAlign: 'center', font: '700 58px ' + F, color: '#fff', lineHeight: 1.4 }, '잘하는 사람은 ' + pkT('더 힘을') + ',<br>멈춘 사람은 ' + pkT('다시 일어나요')); cam.appendChild(t3); soft(tl, t3, l3.s + .1, .9, 12);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.04, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 2차 27번 파문(3막 마무리): 가운데 한 사람 → 물결이 퍼지며 가족 · 친구 · 모임 얼굴이 고리마다 밝아짐
BUILDERS.c27_ripple = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), a = LN('w27_01'), b = LN('w27_02'), c = LN('w27_03'), F = 'Pretendard, sans-serif';
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const CX = 960, CY = 500, lp = pool(cam, CX, CY, 420); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.6 }, 0); sfx(0, 'swell', .7);
  const AV = (n, x, y, r) => { const d = el('div', '', { position: 'absolute', left: (x - r) + 'px', top: (y - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: '4px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 16px 30px rgba(0,0,0,.4)', opacity: 0 }, '<img src="assets/' + n + '.png" style="width:100%;height:100%">'); cam.appendChild(d); return d; };
  const ring = (r, col) => { const d = el('div', '', { position: 'absolute', left: (CX - r) + 'px', top: (CY - r * .82) + 'px', width: 2 * r + 'px', height: 2 * r * .82 + 'px', borderRadius: '50%', border: '4px solid ' + col, boxSizing: 'border-box', opacity: 0 }); cam.appendChild(d); return d; };
  const me = AV('나', CX, CY, 90); tl.fromTo(me, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .7, ease: 'back.out(1.8)', immediateRender: false }, a.s);
  const heart = el('div', '', { position: 'absolute', left: (CX - 30) + 'px', top: (CY - 150) + 'px', width: '60px', height: '54px', opacity: 0 }, '<svg viewBox="0 0 40 36" width="60" height="54"><path d="M20 36C6 26 0 18 0 11C0 5 5 0 11 0C15 0 18 2 20 6C22 2 25 0 29 0C35 0 40 5 40 11C40 18 34 26 20 36Z" fill="#ff4fa3"/></svg>'); cam.appendChild(heart);
  tl.fromTo(heart, { opacity: 0, y: -200 }, { opacity: 1, y: 0, duration: .7, ease: 'power2.out', immediateRender: false }, a.s + .6); sfx(a.s + 1.2, 'ding', .8);
  const t1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '860px', textAlign: 'center', font: '700 56px ' + F, color: '#fff' }, '응원은, ' + pkT('한 번으로 끝나지 않아요')); cam.appendChild(t1); soft(tl, t1, a.s + .1, .8, 12); tl.to(t1, { opacity: 0, duration: .4 }, b.s - .3);
  // w27_02: 고리 셋 — 가족 · 친구 · 모임
  const RINGS = [[175, '#34d399', ['엄마', '아빠', '할머니'], '가족'], [275, '#38bdf8', ['친구', '청소년', '청년'], '친구'], [375, '#818cf8', ['영아부', '유아부', '유치부', '유년부', '초등부'], '모임']];
  const seg = (b.e - b.s - .6) / 3;
  RINGS.forEach(([r, col, ppl, lab], k) => { const t = b.s + .3 + k * seg, rg = ring(r, col);
    tl.fromTo(rg, { opacity: 0, scale: .4 }, { opacity: .9, scale: 1, duration: .9, ease: 'power2.out', immediateRender: false }, t); sfx(t, 'whoosh', .4);
    ppl.forEach((n, i) => { const ang = -Math.PI / 2 + (i + .5 + k * .3) / ppl.length * Math.PI * 2, x = CX + Math.cos(ang) * r, y = CY + Math.sin(ang) * r * .82;
      const d = AV(n, x, y, 44 - k * 4); tl.fromTo(d, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(1.8)', immediateRender: false }, t + .3 + i * .08); });
    const tg = el('div', '', { position: 'absolute', left: '1420px', top: (400 + k * 64) + 'px', font: '800 36px ' + F, color: col, opacity: 0 }, '<span style="display:inline-block;width:40px;height:6px;border-radius:3px;background:' + col + ';vertical-align:middle;margin-right:14px"></span>' + lab); cam.appendChild(tg); soft(tl, tg, t + .4, .5, 8); sfx(t + .5, 'ding', .35 + k * .12);
  });
  const t2 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '940px', textAlign: 'center', font: '700 44px ' + F, color: CB.sub }, '가족에게, 친구에게, ' + pkT('우리 모임 전체로')); cam.appendChild(t2); soft(tl, t2, b.s + .3, .8, 10); tl.to(t2, { opacity: 0, duration: .4 }, c.s - .3);
  // w27_03: 3막 마무리 — 전체가 살짝 물러나며 문장
  tl.to(cam, { scale: .9, duration: 1.6, ease: 'power2.inOut' }, c.s - .4);
  const t3 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '900px', textAlign: 'center', font: '800 64px ' + F, color: '#fff' }, pkT('함께 걷는 길') + '은, 이렇게 넓어집니다.'); S.appendChild(t3); soft(tl, t3, c.s + .1, 1.0, 12); sfx(c.s + .8, 'bell', .8);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 3단계 27+28 합본: 번짐(고리 셋) → 세대 행진(누구나, 함께). 앞부분(cam1)이 사라지며 뒷부분(cam2)이 떠오름
BUILDERS.c27n = (tl, T) => {
  const S = $('#stage'), camR = cineBase(S), F = 'Pretendard, sans-serif';
  const L1 = LN('w27n_01'), L2 = LN('w27n_02'), L3 = LN('w27n_03');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const cam1 = el('div', '', { position: 'absolute', inset: 0 }); camR.appendChild(cam1);
  const cam2 = el('div', '', { position: 'absolute', inset: 0, opacity: 0 }); camR.appendChild(cam2);
  { const a = L1, b = L2, c = { s: L3.s - .6 };
  const CX = 960, CY = 500, lp = pool(cam1, CX, CY, 420); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.6 }, 0); sfx(0, 'swell', .7);
  const AV = (n, x, y, r) => { const d = el('div', '', { position: 'absolute', left: (x - r) + 'px', top: (y - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: '4px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 16px 30px rgba(0,0,0,.4)', opacity: 0 }, '<img src="assets/' + n + '.png" style="width:100%;height:100%">'); cam1.appendChild(d); return d; };
  const ring = (r, col) => { const d = el('div', '', { position: 'absolute', left: (CX - r) + 'px', top: (CY - r * .82) + 'px', width: 2 * r + 'px', height: 2 * r * .82 + 'px', borderRadius: '50%', border: '4px solid ' + col, boxSizing: 'border-box', opacity: 0 }); cam1.appendChild(d); return d; };
  const me = AV('나', CX, CY, 90); tl.fromTo(me, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .7, ease: 'back.out(1.8)', immediateRender: false }, a.s);
  const heart = el('div', '', { position: 'absolute', left: (CX - 30) + 'px', top: (CY - 150) + 'px', width: '60px', height: '54px', opacity: 0 }, '<svg viewBox="0 0 40 36" width="60" height="54"><path d="M20 36C6 26 0 18 0 11C0 5 5 0 11 0C15 0 18 2 20 6C22 2 25 0 29 0C35 0 40 5 40 11C40 18 34 26 20 36Z" fill="#ff4fa3"/></svg>'); cam1.appendChild(heart);
  tl.fromTo(heart, { opacity: 0, y: -200 }, { opacity: 1, y: 0, duration: .7, ease: 'power2.out', immediateRender: false }, a.s + .6); sfx(a.s + 1.2, 'ding', .8);
  const t1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '860px', textAlign: 'center', font: '700 56px ' + F, color: '#fff' }, '응원은, ' + pkT('한 번으로 끝나지 않습니다')); cam1.appendChild(t1); soft(tl, t1, a.s + .1, .8, 12); tl.to(t1, { opacity: 0, duration: .4 }, b.s - .3);
  // w27_02: 고리 셋 — 가족 · 친구 · 모임
  const RINGS = [[175, '#34d399', ['엄마', '아빠', '할머니'], '가족'], [275, '#38bdf8', ['친구', '청소년', '청년'], '친구'], [375, '#818cf8', ['영아부', '유아부', '유치부', '유년부', '초등부'], '모임']];
  const seg = (b.e - b.s - .6) / 3;
  RINGS.forEach(([r, col, ppl, lab], k) => { const t = b.s + .3 + k * seg, rg = ring(r, col);
    tl.fromTo(rg, { opacity: 0, scale: .4 }, { opacity: .9, scale: 1, duration: .9, ease: 'power2.out', immediateRender: false }, t); sfx(t, 'whoosh', .4);
    ppl.forEach((n, i) => { const ang = -Math.PI / 2 + (i + .5 + k * .3) / ppl.length * Math.PI * 2, x = CX + Math.cos(ang) * r, y = CY + Math.sin(ang) * r * .82;
      const d = AV(n, x, y, 44 - k * 4); tl.fromTo(d, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(1.8)', immediateRender: false }, t + .3 + i * .08); });
    const tg = el('div', '', { position: 'absolute', left: '1420px', top: (400 + k * 64) + 'px', font: '800 36px ' + F, color: col, opacity: 0 }, '<span style="display:inline-block;width:40px;height:6px;border-radius:3px;background:' + col + ';vertical-align:middle;margin-right:14px"></span>' + lab); cam1.appendChild(tg); soft(tl, tg, t + .4, .5, 8); sfx(t + .5, 'ding', .35 + k * .12);
  });
  const t2 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '940px', textAlign: 'center', font: '700 44px ' + F, color: CB.sub }, '가족에게, 친구에게, ' + pkT('우리 모임 전체로')); cam1.appendChild(t2); soft(tl, t2, b.s + .3, .8, 10); tl.to(t2, { opacity: 0, duration: .4 }, c.s - .3);
  }
  tl.to(cam1, { opacity: 0, duration: .6 }, L3.s - .9); tl.to(cam2, { opacity: 1, duration: .6 }, L3.s - .7);
  { const a = { s: L3.s - .5, e: L3.s + 1.4 }, b = { s: L3.s + .3, e: L3.e };
  const lp = pool(cam2, 960, 560, 560); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.6 }, 0); 
  const P = [['영아부', '영아부'], ['유아부', '유아부'], ['유치부', '유치부'], ['유년부', '유년부'], ['초등부', '초등부'], ['청소년', '청소년'], ['청년', '청년'], ['엄마', '장년'], ['할머니', '어르신']];
  const N = P.length, CX = 960, CY = 900, RX = 760, RY = 560;
  let path = ''; for (let i = 0; i <= 60; i++) { const ang = Math.PI + i / 60 * Math.PI, x = CX + Math.cos(ang) * RX, y = CY + Math.sin(ang) * RY; path += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
  const svg = el('div', '', { position: 'absolute', inset: 0 }, '<svg width="1920" height="1080" style="position:absolute;left:0;top:0"><path d="' + path + '" fill="none" stroke="rgba(52,211,153,.7)" stroke-width="5" stroke-dasharray="2 16" stroke-linecap="round"/></svg>'); cam2.appendChild(svg);
  const pth = svg.querySelector('path'); gsap.set(pth, { opacity: 0 }); tl.fromTo(pth, { opacity: 0, clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, clipPath: 'inset(0 0% 0 0)', duration: 2.0, ease: 'none', immediateRender: false }, a.s);
  const span = (a.e - a.s) + .6, pos = [];
  P.forEach(([img, lab], i) => { const ang = Math.PI + (i + .5) / N * Math.PI, x = CX + Math.cos(ang) * RX, y = CY + Math.sin(ang) * RY, r = 56;
    const d = el('div', '', { position: 'absolute', left: (x - r) + 'px', top: (y - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: '5px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 16px 30px rgba(0,0,0,.4)', opacity: 0 }, '<img src="assets/' + img + '.png" style="width:100%;height:100%">'); cam2.appendChild(d);
    const tg = el('div', '', { position: 'absolute', left: (x - 80) + 'px', top: (y + r + 22) + 'px', width: '160px', textAlign: 'center', font: '700 26px ' + F, color: CB.sub, opacity: 0 }, lab); cam2.appendChild(tg);
    const t = a.s + .2 + i * span / N; tl.fromTo(d, { opacity: 0, scale: .5, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: .5, ease: 'back.out(1.8)', immediateRender: false }, t); soft(tl, tg, t + .1, .4, 6); sfx(t, 'tick', 1.3);
    focusA(tl, cam2, { box: [x - r - 14, y - r - 14, x + r + 14, y + r + 14], w: 7, L: 26, g: 34, cap: 'butt', hr: .5, ul: 5, ulw: 5, dur: .6, fade: .5, t: t + .05, tOut: t + 1.0 }); pos.push([x, y]); });
  [[3, .25], [6, 1.05], [8, 1.85]].forEach(([i, d], k) => { const [x, y] = pos[i], r = 56, t0 = b.s + d; focusA(tl, cam2, { box: [x - r - 24, y - r - (i == 8 ? 0 : 24), x + r + 24, y + r + 62], w: 9, L: 34, g: 48, cap: 'butt', hr: .5, ul: 8, ulw: 6, dur: .8, fade: k == 2 ? .6 : .5, t: t0, tOut: k == 2 ? b.e + .3 : t0 + .7 }); });
  const t1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '560px', textAlign: 'center' }, '<div style="font:700 50px ' + F + ';color:#fff">영아부부터 장년부까지</div><div style="font:800 110px ' + F + ';color:' + CB.pk + ';margin-top:10px">누구나, 함께</div>'); cam2.appendChild(t1);
  soft(tl, t1.children[0], a.s + .3, .8, 12); soft(tl, t1.children[1], a.s + 1.4, 1.0, 12); sfx(a.s + 1.6, 'ding', .7);
  const t2 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '850px', textAlign: 'center', font: '700 50px ' + F, color: '#fff' }, '아이도, 청년도, 어르신도. ' + pkT('우리 모임 모두')); cam2.appendChild(t2);
  soft(tl, t2, b.s - .3, .8, 10); sfx(b.e, 'bell', .7);
  }
  tl.fromTo(camR, { scale: 1 }, { scale: 1.035, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 3단계 03+04 합본: 일요일/월요일 → 함께라면 이어집니다 → 「함께 읽는 데에는」 세 가지 비밀 카드. 앞(cam1)이 사라지며 뒤(cam2)가 떠오름
BUILDERS.c03n = (tl, T) => {
  const S = $('#stage'), camR = cineBase(S), F = 'Pretendard, sans-serif';
  const a = LN('w03_01'), b = LN('w03_02'), L3 = LN('w03n_03');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const cam1 = el('div', '', { position: 'absolute', inset: 0 }); camR.appendChild(cam1);
  const cam2 = el('div', '', { position: 'absolute', inset: 0, opacity: 0 }); camR.appendChild(cam2);
  {
  const lp = pool(cam1, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.5 }, 0);
  const circ = (img, cx, cy, r, bd) => el('div', '', { position: 'absolute', left: (cx - r) + 'px', top: (cy - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: (bd || 6) + 'px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 18px 40px rgba(0,0,0,.45)', opacity: 0 }, '<img src="assets/' + img + '.png" style="width:100%;height:100%;display:block">');
  const day = (txt, x, col, bg) => el('div', '', { position: 'absolute', left: (x - 190) + 'px', top: '330px', width: '380px', height: '300px', borderRadius: '32px', background: bg, border: '4px solid ' + col, boxSizing: 'border-box', textAlign: 'center', opacity: 0 }, '<div style="font:800 96px ' + F + ';color:' + col + ';margin-top:60px">' + txt + '</div><div style="font:700 40px ' + F + ';color:#e8eef5;margin-top:14px">' + (txt == '일요일' ? '말씀을 듣고' : '아침에도 기억?') + '</div>');
  const d1 = day('일요일', 440, '#ffd25a', 'rgba(255,210,90,.14)'), d2 = day('월요일', 1480, '#9fb8d4', 'rgba(150,180,210,.10)'); cam1.appendChild(d1); cam1.appendChild(d2);
  const me = circ('나_졸음', 960, 480, 130); cam1.appendChild(me);
  soft(tl, d1, a.s + .1, .7, 14); tl.fromTo(me, { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .6, immediateRender: false }, a.s + .1);
  soft(tl, d2, a.s + 1.75, .7, 14); sfx(a.s + 1.75, 'tick', .8);
  const q = el('div', '', { position: 'absolute', left: '1590px', top: '300px', font: '900 120px ' + F, color: '#ff4fa3', opacity: 0 }, '?'); cam1.appendChild(q); soft(tl, q, a.s + 2.7, .5, 10);
  // 둘째 문장
  tl.to([d1, d2, q, me], { opacity: 0, duration: .5 }, b.s - .2);
  const lone = circ('나', 560, 500, 150), T1 = el('div', '', { position: 'absolute', left: '360px', width: '400px', top: '690px', textAlign: 'center', font: '800 56px ' + F, color: '#aab6c4', opacity: 0 }, '혼자서는'); cam1.appendChild(lone); cam1.appendChild(T1);
  tl.fromTo(lone, { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .6, immediateRender: false }, b.s + .1); soft(tl, T1, b.s + .3, .6, 10);
  tl.to(lone, { filter: 'grayscale(1)', duration: .8 }, b.s + .8);
  tl.to(lone, { filter: 'grayscale(0)', duration: .5 }, b.s + 1.9);
  const others = [['엄마', 880, 380], ['아빠', 1120, 380], ['친구', 1360, 380], ['할머니', 1000, 640], ['유년부', 1240, 640]], fs = [];
  others.forEach(([n, x, y], i) => { const f = circ(n, x, y, 100, 5); cam1.appendChild(f); fs.push(f); tl.fromTo(f, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(1.8)', immediateRender: false }, b.s + 1.95 + i * .22); });
  tl.to(T1, { opacity: 0, duration: .4 }, b.s + 1.8);
  const T2 = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '850px', textAlign: 'center', font: '800 84px ' + F, color: '#fff', opacity: 0 }, '함께라면 <span style="color:#ff4fa3">이어집니다</span>'); cam1.appendChild(T2); soft(tl, T2, b.s + 2.1, .7, 14); sfx(b.s + 2.1, 'swell', .7);
  }
  tl.to(cam1, { opacity: 0, duration: .5 }, L3.s - .5); tl.to(cam2, { opacity: 1, duration: .5 }, L3.s - .4);
  { const a = { s: L3.s - .9 }, b = { s: L3.e + .2 };
  const lp = pool(cam2, 960, 500, 600); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.5 }, 0);
  const T0 = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '170px', textAlign: 'center', font: '700 62px ' + F, color: '#cfe3f5', opacity: 0 }, '함께 읽는 데에는'); cam2.appendChild(T0);
  soft(tl, T0, a.s + .9, .7, 12);
  const cards = [], XS = [480, 960, 1440];
  XS.forEach((x, i) => { const c = el('div', '', { position: 'absolute', left: (x - 150) + 'px', top: '330px', width: '300px', height: '360px', borderRadius: '30px', background: 'rgba(150,180,210,.10)', border: '4px solid #9fb8d4', boxSizing: 'border-box', textAlign: 'center', opacity: 0 }, '<div style="font:700 40px ' + F + ';color:#9fb8d4;margin-top:50px">비밀 ' + (i + 1) + '</div><div class="q" style="font:900 150px ' + F + ';color:#fff;margin-top:20px">?</div>'); cam2.appendChild(c); cards.push(c);
    tl.fromTo(c, { opacity: 0, y: 30, scale: .9 }, { opacity: 1, y: 0, scale: 1, duration: .5, ease: 'back.out(1.6)', immediateRender: false }, a.s + 2.4 + i * .3); sfx(a.s + 2.4 + i * .3, 'tick', .7); });
  const T1 = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '800px', textAlign: 'center', font: '800 80px ' + F, color: '#fff', opacity: 0 }, '세 가지 <span style="color:#ff4fa3">비밀</span>이 있습니다'); cam2.appendChild(T1); soft(tl, T1, a.s + 2.45, .7, 14);
  // 둘째 문장: 열린다
  tl.to(T1, { opacity: 0, duration: .4 }, b.s - .15);
  cards.forEach((c, i) => { tl.to(c, { borderColor: '#ffd25a', backgroundColor: 'rgba(255,210,90,.16)', boxShadow: '0 0 60px rgba(255,210,90,.55)', duration: .5 }, b.s + .35 + i * .25); sfx(b.s + .35 + i * .25, 'ding', .6); });
  }
  tl.fromTo(camR, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 3단계 20~22 합본: 폰 1대(쪽지 쓰기 → 바로 도착 → 한마디) → 마음(봉투가 세 사람에게 날아감). 폰 장면(cam1)이 사라지며 마음 장면(cam2)이 떠오름
BUILDERS.c20n = (tl, T) => {
  const S = $('#stage'), camR = cineBase(S), F = 'Pretendard, sans-serif', L = id => LN(id);
  const L1 = L('w20n_01'), L2 = L('w20n_02'), L3 = L('w20n_03'), L4 = L('w20n_04');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const cam1 = el('div', '', { position: 'absolute', inset: 0 }); camR.appendChild(cam1);
  const cam2 = el('div', '', { position: 'absolute', inset: 0, opacity: 0 }); camR.appendChild(cam2);
  { const cam = cam1;
    const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0 }, 0); sfx(0, 'swell', .7);
    const PX = 765, PY = 110, ph = el('div', '', { position: 'absolute', left: PX + 'px', top: PY + 'px', width: '390px', height: '845px', borderRadius: '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)', opacity: 0 }); cam.appendChild(ph);
    const scr = el('div', '', { position: 'relative', width: '100%', height: '100%', borderRadius: '44px', overflow: 'hidden', background: '#eef6f3' }); ph.appendChild(scr);
    const SH = {}; ['app_msg_list', 'app_msg_c1', 'app_cheer_0', 'app_cheer_3'].forEach((n, i) => { const im = el('img', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', opacity: i ? 0 : 1 }); im.src = 'stills/' + n + '.png'; scr.appendChild(im); SH[n] = im; });
    tl.fromTo(ph, { opacity: 0, y: 160 }, { opacity: 1, y: 0, duration: 1.4, ease: 'power3.out', immediateRender: false }, L1.s - .5); sfx(L1.s - .5, 'whoosh', .6);
    let cur = 'app_msg_list';
    const go = (n, t) => { if (n === cur) return; swapShot(tl, SH[cur], SH[n], t); sfx(t, 'page'); cur = n; };
    const X = u => PX + 14 - 7.75 + u * .968, Y = v => PY + 14 + v * .968, BX = (u0, v0, u1, v1) => [X(u0) - 8, Y(v0) - 8, X(u1) + 8, Y(v1) + 8];
    const ST = [[L1, '01', '쪽지 쓰기', 'app_msg_list', [16, 790, 376, 822], '말씀을 읽다 보면, 건네고<br>' + pkT('싶은 말이 생깁니다')],
      [L2, '02', '바로 도착', 'app_msg_c1', [12, 206, 218, 258], '쪽지 한 장<br>' + pkT('상대 폰에 바로')],
      [L3, '03', '한마디', 'app_cheer_0', [16, 124, 374, 236], '무슨 말을 보낼지 몰라도<br>' + pkT('짧은 한마디면 충분합니다')]];
    ST.forEach(([l, no, name, shot, box, txt], i) => {
      const next = ST[i + 1], endT = next ? next[0].s - .8 : L3.e + .3;
      const ttl = el('div', '', { position: 'absolute', left: '60px', top: '380px', width: '620px', textAlign: 'right' }, '<div style="font:700 44px ' + F + ';color:' + CB.pk + ';letter-spacing:4px">' + no + '</div><div style="font:800 ' + (name.length > 3 ? 112 : 140) + 'px ' + F + ';color:#fff;white-space:nowrap">' + name + '</div>'); cam.appendChild(ttl);
      soft(tl, ttl, l.s - .3, .9); tl.to(ttl, { opacity: 0, y: -20, duration: .45 }, endT);
      const it = indexTag(S, '함께 걷는 길', no, name); tl.to(it, { opacity: 1, duration: .5 }, l.s - .3); tl.to(it, { opacity: 0, duration: .4 }, endT);
      go(shot, l.s - .35);
      const d = el('div', '', { position: 'absolute', left: '1240px', top: '430px', width: '640px', font: '600 50px ' + F, color: CB.sub, lineHeight: 1.45 }, txt); cam.appendChild(d);
      soft(tl, d, l.s + .1, .8, 16); tl.to(d, { opacity: 0, duration: .45 }, endT);
      focusA(tl, cam, { box: BX.apply(null, box), t: l.s + .1, tOut: i == 2 ? L3.s + 2.5 : l.e - .5, w: 8, L: 34, g: 60, fade: .6, cap: 'butt', hr: .5, ul: 4, ulw: 6 });
    });
    // 한마디 끝: 보내기 버튼으로
    go('app_cheer_3', L3.s + 2.6); focusA(tl, cam, { box: BX(16, 282, 374, 334), t: L3.s + 2.7, tOut: L3.e - .2, w: 8, L: 34, g: 60, fade: .5, cap: 'butt', hr: .5, ul: 4, ulw: 6 }); sfx(L3.s + 3.2, 'ding', .6);
  }
  tl.to(cam1, { opacity: 0, duration: .6 }, L4.s - .8); tl.to(cam2, { opacity: 1, duration: .6 }, L4.s - .7);
  { const cam = cam2, a = L4;
    const lp = pool(cam, 1450, 420, 560); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.6, immediateRender: false }, a.s - .3);
    const face = el('div', '', { position: 'absolute', left: '360px', top: '330px', width: '420px', height: '420px', borderRadius: '50%', overflow: 'hidden', boxShadow: '0 30px 60px rgba(0,0,0,.45)', opacity: 0 }, '<img src="assets/나.png" style="width:100%;height:100%">'); cam.appendChild(face);
    const btn = el('div', '', { position: 'absolute', left: '440px', top: '800px', width: '260px', height: '76px', borderRadius: '16px', background: '#0d7a68', color: '#fff', font: '800 34px ' + F, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 16px 30px rgba(0,0,0,.35)', opacity: 0 }, '응원 보내기'); cam.appendChild(btn);
    tl.fromTo(face, { opacity: 0, scale: .94 }, { opacity: 1, scale: 1, duration: .8, immediateRender: false }, a.s - .5);
    tl.fromTo(btn, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .6, immediateRender: false }, a.s - .1);
    const T3 = el('div', '', { position: 'absolute', left: '960px', top: '480px', width: '900px', font: '800 76px ' + F, color: '#fff', lineHeight: 1.35 }, '그 마음이,<br>' + pkT('함께 걷는 길') + '의 시작입니다.'); cam.appendChild(T3); soft(tl, T3, a.s + .1, 1.0);
    const MEM = [['엄마', 1060, 220], ['친구', 1300, 170], ['할머니', 1540, 230]].map(([n, x, y], i) => { const d = el('div', '', { position: 'absolute', left: x + 'px', top: y + 'px', width: '110px', height: '110px', borderRadius: '50%', overflow: 'hidden', border: '4px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', opacity: 0 }, '<img src="assets/' + n + '.png" style="width:100%;height:100%">'); cam.appendChild(d); tl.fromTo(d, { opacity: 0, y: 20 }, { opacity: .95, y: 0, duration: .6, immediateRender: false }, a.s - .1 + i * .25); return d; });
    const ENV = '<svg viewBox="0 0 100 70" width="100" height="70"><rect x="2" y="2" width="96" height="66" rx="8" fill="#fffdf7" stroke="#ff4fa3" stroke-width="4"/><path d="M4 6 L50 40 L96 6" fill="none" stroke="#ff4fa3" stroke-width="4"/></svg>';
    [[1060, 220], [1300, 170], [1540, 230]].forEach(([tx, ty], i) => {
      const t0 = a.s + .5 + i * .55, env = el('div', '', { position: 'absolute', left: '520px', top: '760px', width: '100px', height: '70px', opacity: 0 }, ENV); cam.appendChild(env);
      tl.to(btn, { scale: .92, duration: .12, yoyo: true, repeat: 1 }, t0 - .2);
      tl.set(env, { opacity: 1 }, t0);
      tl.to(env, { x: tx + 5 - 520, y: ty + 20 - 760, rotation: 10, scale: .55, duration: .9, ease: 'power2.inOut' }, t0); sfx(t0, 'whoosh', .5);
      tl.to(env, { opacity: 0, scale: .3, duration: .25 }, t0 + .9); sfx(t0 + .9, 'ding', .55);
      tl.to(MEM[i], { scale: 1.18, duration: .2, yoyo: true, repeat: 1 }, t0 + .9);
      tl.to(MEM[i], { boxShadow: '0 0 0 6px #ff4fa3', duration: .2 }, t0 + .9);
    });
    tl.to(lp, { scale: 1.25, duration: 1.2 }, a.s + 2.0);
  }
  tl.fromTo(camR, { scale: 1 }, { scale: 1.035, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 2차 28번 세대 행진: 곡선 길을 따라 영아부 → 할머니까지 얼굴이 하나씩, 가운데 「누구나, 함께」
BUILDERS.c28_gen = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), a = LN('w28_01'), b = LN('w28_02'), F = 'Pretendard, sans-serif';
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 560, 560); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.6 }, 0); sfx(0, 'swell', .7);
  const P = [['영아부', '영아부'], ['유아부', '유아부'], ['유치부', '유치부'], ['유년부', '유년부'], ['초등부', '초등부'], ['청소년', '청소년'], ['청년', '청년'], ['엄마', '장년'], ['할머니', '어르신']];
  const N = P.length, CX = 960, CY = 900, RX = 760, RY = 560;
  let path = ''; for (let i = 0; i <= 60; i++) { const ang = Math.PI + i / 60 * Math.PI, x = CX + Math.cos(ang) * RX, y = CY + Math.sin(ang) * RY; path += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
  const svg = el('div', '', { position: 'absolute', inset: 0 }, '<svg width="1920" height="1080" style="position:absolute;left:0;top:0"><path d="' + path + '" fill="none" stroke="rgba(52,211,153,.7)" stroke-width="5" stroke-dasharray="2 16" stroke-linecap="round"/></svg>'); cam.appendChild(svg);
  const pth = svg.querySelector('path'); gsap.set(pth, { opacity: 0 }); tl.fromTo(pth, { opacity: 0, clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, clipPath: 'inset(0 0% 0 0)', duration: 2.0, ease: 'none', immediateRender: false }, a.s);
  const span = (a.e - a.s) + .6, pos = [];
  P.forEach(([img, lab], i) => { const ang = Math.PI + (i + .5) / N * Math.PI, x = CX + Math.cos(ang) * RX, y = CY + Math.sin(ang) * RY, r = 56;
    const d = el('div', '', { position: 'absolute', left: (x - r) + 'px', top: (y - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: '5px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 16px 30px rgba(0,0,0,.4)', opacity: 0 }, '<img src="assets/' + img + '.png" style="width:100%;height:100%">'); cam.appendChild(d);
    const tg = el('div', '', { position: 'absolute', left: (x - 80) + 'px', top: (y + r + 22) + 'px', width: '160px', textAlign: 'center', font: '700 26px ' + F, color: CB.sub, opacity: 0 }, lab); cam.appendChild(tg);
    const t = a.s + .2 + i * span / N; tl.fromTo(d, { opacity: 0, scale: .5, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: .5, ease: 'back.out(1.8)', immediateRender: false }, t); soft(tl, tg, t + .1, .4, 6); sfx(t, 'tick', 1.3);
    focusA(tl, cam, { box: [x - r - 14, y - r - 14, x + r + 14, y + r + 14], w: 7, L: 26, g: 34, cap: 'butt', hr: .5, ul: 5, ulw: 5, dur: .6, fade: .5, t: t + .05, tOut: t + 1.0 }); pos.push([x, y]); });
  [[3, .25], [6, 1.05], [8, 1.85]].forEach(([i, d], k) => { const [x, y] = pos[i], r = 56, t0 = b.s + d; focusA(tl, cam, { box: [x - r - 24, y - r - (i == 8 ? 0 : 24), x + r + 24, y + r + 62], w: 9, L: 34, g: 48, cap: 'butt', hr: .5, ul: 8, ulw: 6, dur: .8, fade: k == 2 ? .6 : .5, t: t0, tOut: k == 2 ? b.e + .3 : t0 + .7 }); });
  const t1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '560px', textAlign: 'center' }, '<div style="font:700 50px ' + F + ';color:#fff">영아부부터 장년부까지</div><div style="font:800 110px ' + F + ';color:' + CB.pk + ';margin-top:10px">누구나, 함께</div>'); cam.appendChild(t1);
  soft(tl, t1.children[0], a.s + .3, .8, 12); soft(tl, t1.children[1], a.s + 1.4, 1.0, 12); sfx(a.s + 1.6, 'ding', .7);
  const t2 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '850px', textAlign: 'center', font: '700 50px ' + F, color: '#fff' }, '아이도, 청년도, 어르신도. ' + pkT('우리 모임 모두')); cam.appendChild(t2);
  soft(tl, t2, b.s + .1, .8, 10); sfx(b.e, 'bell', .7);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.04, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};

// 3단계 29+30 합본: 하나로(세 원) → 시작은 다섯 단계(카드 01~05 차례로) → 하루 5분. 앞 장면(cam1)이 사라지며 뒤 장면(cam2)이 떠오름
BUILDERS.c29n = (tl, T) => {
  const S = $('#stage'), camR = cineBase(S), F = 'Pretendard, sans-serif', NS = 'http://www.w3.org/2000/svg';
  const L1 = LN('w29n_01'), L2 = LN('w29n_02'), L3 = LN('w29n_03'), L4 = LN('w29n_04');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const cam1 = el('div', '', { position: 'absolute', inset: 0 }); camR.appendChild(cam1);
  const cam2 = el('div', '', { position: 'absolute', inset: 0, opacity: 0 }); camR.appendChild(cam2);
  { const a = L1;
  const lp = pool(cam1, 960, 560, 600); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.6 }, 0); sfx(0, 'swell', .7);
  const R = 190, G = [['나', '나', 790, 402, '#38bdf8', [0, 0], .2], ['우리 가족', '엄마', 1130, 402, '#818cf8', [0, 0], 1.1], ['우리 모임', '친구', 960, 696, '#34d399', [0, 0], 2.1]];
  G.forEach(([lab, img, cx, cy, col, off, dt]) => {
    const t = a.s + dt, c = el('div', '', { position: 'absolute', left: (cx - R) + 'px', top: (cy - R) + 'px', width: 2 * R + 'px', height: 2 * R + 'px', borderRadius: '50%', background: col, opacity: 0, mixBlendMode: 'screen' }); cam1.appendChild(c);
    tl.fromTo(c, { opacity: 0, scale: .6 }, { opacity: .42, scale: 1, duration: .8, ease: 'back.out(1.6)', immediateRender: false }, t);
    const fx = cx + off[0], fy = cy + off[1], r = 62;
    const f = el('div', '', { position: 'absolute', left: (fx - r) + 'px', top: (fy - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: '5px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 14px 28px rgba(0,0,0,.4)', opacity: 0 }, '<img src="assets/' + img + '.png" style="width:100%;height:100%;display:block">'); cam1.appendChild(f);
    tl.fromTo(f, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .55, ease: 'back.out(1.8)', immediateRender: false }, t + .1);
    const tg = el('div', '', { position: 'absolute', left: (fx - 120) + 'px', top: (fy + r + 12) + 'px', width: '240px', textAlign: 'center', font: '800 40px ' + F, color: '#fff', textShadow: '0 3px 10px rgba(0,0,0,.5)', opacity: 0 }, lab); cam1.appendChild(tg);
    soft(tl, tg, t + .2, .5, 8); sfx(t, 'tick', 1.3); });
  const ctr = el('div', '', { position: 'absolute', left: '875px', top: '415px', width: '170px', height: '170px', borderRadius: '50%', background: '#fff', color: '#0b3a5e', font: '900 46px ' + F, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 12px 30px rgba(0,0,0,.3)', opacity: 0, zIndex: 3 }, '하나로'); cam1.appendChild(ctr);
  tl.fromTo(ctr, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .7, ease: 'back.out(1.6)', immediateRender: false }, a.s + 3.3); sfx(a.s + 5.6, 'ding', .8);
  [0, .35].forEach(d0 => { const sv = document.createElementNS(NS, 'svg'); sv.setAttribute('width', 1920); sv.setAttribute('height', 1080); sv.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;overflow:visible;z-index:6'; const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', 960); c.setAttribute('cy', 500); c.setAttribute('r', 150); c.setAttribute('fill', 'none'); c.setAttribute('stroke', CB.pk); c.setAttribute('stroke-width', 6); c.style.opacity = 0; sv.appendChild(c); cam1.appendChild(sv);
    tl.fromTo(c, { opacity: .7, svgOrigin: '960 500', scale: .8 }, { opacity: 0, scale: 1.7, duration: 1.8, ease: 'power2.out', immediateRender: false }, a.s + 3.45 + d0); });
  focusA(tl, cam1, { box: [850, 390, 1070, 610], w: 8, L: 34, g: 60, cap: 'butt', hr: .5, ul: 4, ulw: 6, t: a.s + 3.35, tOut: a.e + .4 });
  }
  tl.to(cam1, { opacity: 0, duration: .6 }, L2.s - .9); tl.to(cam2, { opacity: 1, duration: .6 }, L2.s - .7);
  {
  const F = 'Pretendard, sans-serif', PK = CB.pk, L = id => LN(id), a = L2;
  const lp = pool(cam2, 960, 560, 600); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.6 }, 0); 
  const title = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '150px', textAlign: 'center', font: '800 84px ' + F, color: '#fff', opacity: 0 }, '시작은 ' + '<span style="color:#34d399">다섯 단계</span>'); cam2.appendChild(title); soft(tl, title, a.s + .2, .8, 12);
  const ICON = [
    '<circle cx="24" cy="19" r="8"/><path d="M9 42c1-9 7-13 15-13s14 4 15 13"/><path d="M38 9v10M33 14h10"/>',
    '<rect x="14" y="5" width="20" height="38" rx="5"/><path d="M24 15v13M18 23l6 6 6-6"/><path d="M22 37h4"/>',
    '<path d="M24 4v8M20 8h8"/><path d="M8 24l16-12 16 12"/><path d="M12 22v20h24V22"/><path d="M21 42V32h6v10"/>',
    '<path d="M14 6v38"/><path d="M14 8h22l-5 8 5 8H14"/>',
    '<circle cx="17" cy="17" r="7"/><circle cx="33" cy="19" r="6"/><path d="M4 42c1-8 6-12 13-12s12 4 13 12"/><path d="M30 31c6-1 12 2 14 11"/>'];
  const NAMES = ['회원가입', '폰에 바로가기 설치', '내가 속한<br>부서에 참여', '오늘 첫<br>미션 시작', '가족과<br>가족팀 만들기'];
  const W = 300, GAP = 60, X0 = (1920 - (5 * W + 4 * GAP)) / 2, TOP = 340, H = 400, cards = [];
  NAMES.forEach((nm, i) => {
    const x = X0 + i * (W + GAP);
    const box = el('div', '', { position: 'absolute', left: x + 'px', top: TOP + 'px', width: W + 'px', height: H + 'px', borderRadius: '36px', background: 'rgba(255,255,255,.1)', border: '4px solid rgba(255,255,255,.3)', boxSizing: 'border-box', opacity: 0, zIndex: 3 });
    const pill = el('div', '', { position: 'absolute', left: '26px', top: '24px', padding: '4px 22px', borderRadius: '26px', background: 'rgba(255,255,255,.18)', color: '#fff', fontWeight: 900, fontSize: '30px' }, '0' + (i + 1));
    const tile = el('div', '', { position: 'absolute', left: ((W - 150) / 2) + 'px', top: '92px', width: '150px', height: '150px', borderRadius: '42px', background: 'linear-gradient(135deg,#38bdf8,#34d399)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 14px 28px rgba(0,0,0,.28)' }, '<svg width="92" height="92" viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">' + ICON[i] + '</svg>');
    const lab = el('div', '', { position: 'absolute', left: 0, top: '272px', width: W + 'px', textAlign: 'center', color: '#fff', fontWeight: 900, fontSize: '36px', lineHeight: 1.3, fontFamily: F }, nm + (i == 1 ? '<div style="font-size:24px;font-weight:700;opacity:.85;margin-top:4px">(크롬 · 사파리)</div>' : ''));
    [pill, tile, lab].forEach(e => box.appendChild(e)); cam2.appendChild(box); cards.push({ box, pill, lab, x });
    tl.fromTo(box, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .7, ease: 'power2.out', immediateRender: false }, a.e - .3 + i * .15); sfx(a.e - .3 + i * .15, 'tick', 1.1);
  });
  const t = [.1, 1.0, 2.2, 3.4, 4.45].map(d => L3.s + d - .05);
  t.forEach((t0, i) => {
    const c = cards[i], tEnd = i < 4 ? t[i + 1] : T.total - .6;
    tl.to(c.box, { backgroundColor: '#ffffff', borderColor: PK, y: -28, duration: .6, ease: 'power2.out' }, t0);
    tl.to(c.pill, { backgroundColor: PK, duration: .6 }, t0); tl.to(c.lab, { color: '#0e3a5e', duration: .6 }, t0);
    if (i < 4) { tl.to(c.box, { backgroundColor: 'rgba(255,255,255,.1)', borderColor: 'rgba(255,255,255,.3)', y: 0, duration: .6 }, tEnd + .1); tl.to(c.pill, { backgroundColor: 'rgba(255,255,255,.18)', duration: .6 }, tEnd + .1); tl.to(c.lab, { color: '#ffffff', duration: .6 }, tEnd + .1); }
    focusA(tl, cam2, { box: [c.x - 24, TOP - 76, c.x + W + 24, TOP + H + 28], w: 8, L: 34, g: 60, cap: 'butt', hr: .5, ul: 4, ulw: 6, dur: .9, fade: .5, t: t0, tOut: i < 4 ? tEnd - .1 : T.total - 1.2 });
  });
  const bt = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '850px', textAlign: 'center', font: '800 56px ' + F, color: PK, opacity: 0 }, '하루 5분이면 충분합니다'); cam2.appendChild(bt); soft(tl, bt, L4.s - .1, .8, 12); sfx(L4.s, 'bell', .7);
  }
  tl.fromTo(camR, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 29번 2차 S9 연계: 나 · 우리 가족 · 우리 모임 세 원이 차례로 떠올라 겹치고, 가운데 「하나로」(분홍 괄호 + 링), 끝에 알약 「하루 5분 · 폰에 바로가기」
BUILDERS.c29_s9 = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), a = LN('w29_01'), b = LN('w29_02'), F = 'Pretendard, sans-serif', NS = 'http://www.w3.org/2000/svg';
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 560, 600); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.6 }, 0); sfx(0, 'swell', .7);
  const R = 190, G = [['나', '나', 790, 402, '#38bdf8', [0, 0], .3], ['우리 가족', '엄마', 1130, 402, '#818cf8', [0, 0], 1.75], ['우리 모임', '친구', 960, 696, '#34d399', [0, 0], 3.4]];
  G.forEach(([lab, img, cx, cy, col, off, dt]) => {
    const t = a.s + dt, c = el('div', '', { position: 'absolute', left: (cx - R) + 'px', top: (cy - R) + 'px', width: 2 * R + 'px', height: 2 * R + 'px', borderRadius: '50%', background: col, opacity: 0, mixBlendMode: 'screen' }); cam.appendChild(c);
    tl.fromTo(c, { opacity: 0, scale: .6 }, { opacity: .42, scale: 1, duration: .8, ease: 'back.out(1.6)', immediateRender: false }, t);
    const fx = cx + off[0], fy = cy + off[1], r = 62;
    const f = el('div', '', { position: 'absolute', left: (fx - r) + 'px', top: (fy - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: '5px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 14px 28px rgba(0,0,0,.4)', opacity: 0 }, '<img src="assets/' + img + '.png" style="width:100%;height:100%;display:block">'); cam.appendChild(f);
    tl.fromTo(f, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .55, ease: 'back.out(1.8)', immediateRender: false }, t + .1);
    const tg = el('div', '', { position: 'absolute', left: (fx - 120) + 'px', top: (fy + r + 12) + 'px', width: '240px', textAlign: 'center', font: '800 40px ' + F, color: '#fff', textShadow: '0 3px 10px rgba(0,0,0,.5)', opacity: 0 }, lab); cam.appendChild(tg);
    soft(tl, tg, t + .2, .5, 8); sfx(t, 'tick', 1.3); });
  const ctr = el('div', '', { position: 'absolute', left: '875px', top: '415px', width: '170px', height: '170px', borderRadius: '50%', background: '#fff', color: '#0b3a5e', font: '900 46px ' + F, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 12px 30px rgba(0,0,0,.3)', opacity: 0, zIndex: 3 }, '하나로'); cam.appendChild(ctr);
  tl.fromTo(ctr, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .7, ease: 'back.out(1.6)', immediateRender: false }, a.s + 5.55); sfx(a.s + 5.6, 'ding', .8);
  [0, .35].forEach(d0 => { const sv = document.createElementNS(NS, 'svg'); sv.setAttribute('width', 1920); sv.setAttribute('height', 1080); sv.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;overflow:visible;z-index:6'; const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', 960); c.setAttribute('cy', 500); c.setAttribute('r', 150); c.setAttribute('fill', 'none'); c.setAttribute('stroke', CB.pk); c.setAttribute('stroke-width', 6); c.style.opacity = 0; sv.appendChild(c); cam.appendChild(sv);
    tl.fromTo(c, { opacity: .7, svgOrigin: '960 500', scale: .8 }, { opacity: 0, scale: 1.7, duration: 1.8, ease: 'power2.out', immediateRender: false }, a.s + 5.7 + d0); });
  focusA(tl, cam, { box: [850, 390, 1070, 610], w: 8, L: 34, g: 60, cap: 'butt', hr: .5, ul: 4, ulw: 6, t: a.s + 5.6, tOut: b.s + 1.6 });
  const pill = el('div', '', { position: 'absolute', left: '620px', top: '902px', width: '680px', height: '84px', borderRadius: '42px', border: '6px solid #38bdf8', background: '#0f2f4d', font: '900 44px ' + F, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', whiteSpace: 'nowrap', opacity: 0, zIndex: 5 }, '하루 5분 · <span style="margin-left:14px">' + pkT('폰에 바로가기') + '</span>'); cam.appendChild(pill);
  tl.fromTo(pill, { opacity: 0, y: 30, scale: .94 }, { opacity: 1, y: 0, scale: 1, duration: .8, ease: 'back.out(1.5)', immediateRender: false }, b.s + 2.1); sfx(b.s + 2.2, 'bell', .7);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};

// 30번 2차 참여 5단계: 카드 다섯 장을 가로로 놓고, 말하는 걸음의 카드가 흰색으로 떠오르며 분홍 괄호 + 파랑 밑줄(12번 표준 집중 표시)
BUILDERS.c30_steps = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', PK = CB.pk, L = id => LN(id), a = L('w30_01'), e5 = L('w30_05');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 560, 600); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.6 }, 0); sfx(0, 'swell', .7);
  const title = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '150px', textAlign: 'center', font: '800 84px ' + F, color: '#fff', opacity: 0 }, '시작은 ' + '<span style="color:#34d399">다섯 걸음</span>'); cam.appendChild(title); soft(tl, title, a.s + .2, .8, 12);
  const ICON = [
    '<circle cx="24" cy="19" r="8"/><path d="M9 42c1-9 7-13 15-13s14 4 15 13"/><path d="M38 9v10M33 14h10"/>',
    '<rect x="14" y="5" width="20" height="38" rx="5"/><path d="M24 15v13M18 23l6 6 6-6"/><path d="M22 37h4"/>',
    '<path d="M24 4v8M20 8h8"/><path d="M8 24l16-12 16 12"/><path d="M12 22v20h24V22"/><path d="M21 42V32h6v10"/>',
    '<path d="M14 6v38"/><path d="M14 8h22l-5 8 5 8H14"/>',
    '<circle cx="17" cy="17" r="7"/><circle cx="33" cy="19" r="6"/><path d="M4 42c1-8 6-12 13-12s12 4 13 12"/><path d="M30 31c6-1 12 2 14 11"/>'];
  const NAMES = ['회원가입', '폰에 바로가기 설치', '내가 속한<br>부서에 참여', '오늘 첫<br>미션 시작', '가족과<br>가족팀 만들기'];
  const W = 300, GAP = 60, X0 = (1920 - (5 * W + 4 * GAP)) / 2, TOP = 340, H = 400, cards = [];
  NAMES.forEach((nm, i) => {
    const x = X0 + i * (W + GAP);
    const box = el('div', '', { position: 'absolute', left: x + 'px', top: TOP + 'px', width: W + 'px', height: H + 'px', borderRadius: '36px', background: 'rgba(255,255,255,.1)', border: '4px solid rgba(255,255,255,.3)', boxSizing: 'border-box', opacity: 0, zIndex: 3 });
    const pill = el('div', '', { position: 'absolute', left: '26px', top: '24px', padding: '4px 22px', borderRadius: '26px', background: 'rgba(255,255,255,.18)', color: '#fff', fontWeight: 900, fontSize: '30px' }, '0' + (i + 1));
    const tile = el('div', '', { position: 'absolute', left: ((W - 150) / 2) + 'px', top: '92px', width: '150px', height: '150px', borderRadius: '42px', background: 'linear-gradient(135deg,#38bdf8,#34d399)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 14px 28px rgba(0,0,0,.28)' }, '<svg width="92" height="92" viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">' + ICON[i] + '</svg>');
    const lab = el('div', '', { position: 'absolute', left: 0, top: '272px', width: W + 'px', textAlign: 'center', color: '#fff', fontWeight: 900, fontSize: '36px', lineHeight: 1.3, fontFamily: F }, nm + (i == 1 ? '<div style="font-size:24px;font-weight:700;opacity:.85;margin-top:4px">(크롬 · 사파리)</div>' : ''));
    [pill, tile, lab].forEach(e => box.appendChild(e)); cam.appendChild(box); cards.push({ box, pill, lab, x });
    tl.fromTo(box, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .7, ease: 'power2.out', immediateRender: false }, a.e - .3 + i * .15); sfx(a.e - .3 + i * .15, 'tick', 1.1);
  });
  const t = [L('m12_2').s + .1, L('m12_2').s + 1.5, L('m12_3').s + .1, L('m12_4').s + .1, e5.s + .1], idx = [0, 1, 2, 3, 4];
  t.forEach((t0, i) => {
    const c = cards[i], tEnd = i < 4 ? t[i + 1] : T.total - .6;
    tl.to(c.box, { backgroundColor: '#ffffff', borderColor: PK, y: -28, duration: .6, ease: 'power2.out' }, t0);
    tl.to(c.pill, { backgroundColor: PK, duration: .6 }, t0); tl.to(c.lab, { color: '#0e3a5e', duration: .6 }, t0);
    if (i < 4) { tl.to(c.box, { backgroundColor: 'rgba(255,255,255,.1)', borderColor: 'rgba(255,255,255,.3)', y: 0, duration: .6 }, tEnd + .1); tl.to(c.pill, { backgroundColor: 'rgba(255,255,255,.18)', duration: .6 }, tEnd + .1); tl.to(c.lab, { color: '#ffffff', duration: .6 }, tEnd + .1); }
    focusA(tl, cam, { box: [c.x - 24, TOP - 76, c.x + W + 24, TOP + H + 28], w: 8, L: 34, g: 60, cap: 'butt', hr: .5, ul: 4, ulw: 6, dur: .9, fade: .5, t: t0, tOut: i < 4 ? tEnd - .1 : T.total - 1.2 });
  });
  const bt = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '850px', textAlign: 'center', font: '800 56px ' + F, color: PK, opacity: 0 }, '오늘부터, 한 걸음씩'); cam.appendChild(bt); soft(tl, bt, e5.s + 2.7, .8, 12); sfx(e5.s + 2.8, 'bell', .7);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};

// 31번 2차 엔딩(1안): 12번 표준 남색 배경 + 위아래 검은 띠. 첫 문장 동안 폰 네 대가 순차 점등, 둘째 문장에서 제목 「도전!!! 성경말씀 플랫폼」이 한 번 더 커지며 빛난다. 왼쪽 위 표준 로고 · 오른쪽 표시 없음.
BUILDERS.c31_end = (tl, T) => {
  const S = $('#stage'), cam0 = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '960px 540px' }), m1 = LN('m13_1'), m4 = LN('m13_4');
  S.style.background = BG_STD; S.appendChild(cam0);
  const cam = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '0 0' }); cam0.appendChild(cam); gsap.set(cam0, { scale: .9 });
  ['top', 'bottom'].forEach(k => S.appendChild(el('div', '', { position: 'absolute', left: 0, [k]: 0, width: '1920px', height: BAND_H + 'px', background: '#000', zIndex: 90 })));
  const lay = (k, x, y, w, h, css, par) => { const im = el('img', '', Object.assign({ position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', opacity: 0 }, css || {})); im.src = (window.POSTER_DIR || 'stills/poster/') + k + (k == 'bg' ? '.jpg' : '.png'); (par || cam).appendChild(im); return im; };
  const wrapT = css => { const d = el('div', '', Object.assign({ position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }, css)); cam.appendChild(d); return d; };
  const FADE = 'linear-gradient(#000 38%, transparent 56%)', PX4 = [285, 735, 1185, 1635];
  const stars = lay('stars', 0, 0, 1920, 1080), moon = lay('moon', 0, 0, 1920, 1080), beam = lay('beam', 0, 0, 1920, 1080), spark = lay('spark', 0, 0, 1920, 1080), meteor = lay('meteor', 0, 0, 1920, 1080);
  beam.style.filter = 'hue-rotate(-125deg) saturate(.75) brightness(.95)';
  const grp = wrapT({ transformOrigin: '960px 150px', transform: 'translateY(112px) scale(.82)' });
  const dots = lay('dots', 0, 0, 1920, 1080, {}, grp), ph = [], pl = [], ds = [];
  for (let i = 0; i < 4; i++) { ph.push(lay('p' + (i + 1), PX4[i] - 200, 282, 400, 784, { transformOrigin: '50% 100%', webkitMaskImage: FADE, maskImage: FADE }, grp)); pl.push(lay('a' + (i + 1), PX4[i] - 158.5, 150, 317, 80, {}, grp)); ds.push(lay('d' + (i + 1), PX4[i] - 118, 230, 236, 38, {}, grp)); }
  const church = lay('church', 70, 90, 150, 58);
  const title = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '70px', textAlign: 'center', fontWeight: 900, fontSize: '130px', lineHeight: 1.1, color: '#fbfbf8', whiteSpace: 'nowrap', opacity: 0, zIndex: 8 }, '도전<span style="color:#22c55e">!</span><span style="color:#5b9bff">!</span><span style="color:#ff6fae">!</span> <span style="color:#3df2a6">성경말씀</span> 플랫폼');
  cam.appendChild(title);
  const to = (e, o, t, d) => tl.to(e, Object.assign({ duration: d || .8, ease: 'power2.out' }, o), t);
  const lp = pool(cam, 960, 440, 760); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.4 }, 0); sfx(0, 'swell', .7);
  to(stars, { opacity: 1 }, .3, 1.5); to(moon, { opacity: 1 }, .8, 2.0);
  tl.fromTo(meteor, { x: -240, y: 80, opacity: 0 }, { x: 260, y: -20, opacity: .9, duration: 2.2, ease: 'power1.out' }, .3); tl.to(meteor, { opacity: 0, duration: .8 }, 2.2);
  tl.fromTo(spark, { scale: .9, transformOrigin: '50% 50%' }, { scale: 1.04, duration: 3, yoyo: true, repeat: 6, ease: 'sine.inOut' }, 0);
  to(beam, { opacity: 1 }, m1.s + .1, 1.4); to(spark, { opacity: 1 }, m1.s + 1.0, 1.2);
  tl.fromTo(title, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', immediateRender: false }, .5); to(church, { opacity: 1 }, .8, 1.0);
  const step = (m1.e - m1.s - .6) / 4;
  [0, 1, 2, 3].forEach(i => { const t = m1.s + .2 + i * step;
    tl.fromTo(pl[i], { opacity: 0, scale: .7, y: -30 }, { opacity: 1, scale: 1, y: 0, duration: .9, ease: 'back.out(1.8)', immediateRender: false }, t);
    tl.fromTo(ds[i], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .7, ease: 'power2.out', immediateRender: false }, t + .35);
    tl.fromTo(ph[i], { opacity: 0, y: 110, scale: .92 }, { opacity: 1, y: 0, scale: 1, duration: 1.1, ease: 'power3.out', immediateRender: false }, t + .15);
    tl.fromTo(ph[i], { filter: 'brightness(1.8)' }, { filter: 'brightness(1)', duration: .9, ease: 'power2.out', immediateRender: false }, t + .15); sfx(t, 'tick', 1.2); });
  to(dots, { opacity: 1 }, m1.e - 1.0, 1.4);
  // 둘째 문장: 제목이 한 번 더 커지며 빛난다
  tl.fromTo(title, { scale: 1, transformOrigin: '50% 50%' }, { scale: 1.1, duration: 1.4, ease: 'power2.out', immediateRender: false }, m4.s + .1); tl.to(title, { textShadow: '0 0 40px rgba(61,242,166,.7)', duration: 1.2 }, m4.s + .1); sfx(m4.s + .2, 'ding', .8); sfx(m4.e, 'bell', .7);
  tl.fromTo(cam0, { scale: .9 }, { scale: .93, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};

// 01번 2차 첫인사: 「나」 얼굴이 왼쪽에서 인사하고 오른쪽에 큰 글씨. 둘째 문장에서 세대 얼굴이 한 줄로 늘어서고, 마지막 문장에서 「천천히 보여 드릴게요」.
BUILDERS.c01_greet = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('g01'), b = LN('w01_02'), c = LN('g06q') || { s: b.e + .8, e: b.e + .8 }, NOC = !LN('g06q');   // 12-12 사용자: 01 끝 「먼저, 왜 성경을 읽어야 하는지 이야기해 볼게요」 뺌(02 질문과 중복)
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  sfx(0, 'swell', .7);
  const R = 220, me = el('div', '', { position: 'absolute', left: (500 - R) + 'px', top: (540 - R) + 'px', width: 2 * R + 'px', height: 2 * R + 'px', borderRadius: '50%', overflow: 'hidden', border: '8px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 22px 50px rgba(0,0,0,.45)', opacity: 0 }, '<img src="assets/나.png" style="width:100%;height:100%;display:block">'); cam.appendChild(me);
  if (TX1) { const dot = txDot(S, 500, 540); gsap.set(dot, { opacity: 1 }); tl.fromTo(me, { opacity: 0, scale: .1 }, { opacity: 1, scale: 1, duration: .8, ease: 'back.out(1.7)', immediateRender: false }, .1); tl.to(dot, { scale: 5, opacity: 0, duration: .5 }, .1); sfx(.1, 'ding', .7); }   // 이음 ①: 빛 점에서 얼굴이 피어남
  else { tl.fromTo(me, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .8, ease: 'back.out(1.7)', immediateRender: false }, .3); sfx(.3, 'ding', .7); }
  const T1 = el('div', '', { position: 'absolute', left: '825px', width: '1000px', textAlign: 'center', top: '350px', font: '800 150px ' + F, color: '#fff', whiteSpace: 'nowrap', opacity: 0 }, '안녕하세요'), T2 = el('div', '', { position: 'absolute', left: '825px', width: '1000px', textAlign: 'center', top: '545px', font: '800 76px ' + F, color: '#12d49a', whiteSpace: 'nowrap', opacity: 0 }, '잠실새내교회 성도 여러분'); cam.appendChild(T1); cam.appendChild(T2);
  soft(tl, T1, a.s + .1, .8, 14); soft(tl, T2, a.s + 1.3, .8, 12);
  // 둘째 문장
  tl.to([T1, T2], { opacity: 0, y: -24, duration: .5 }, b.s - .15);
  const U1 = el('div', '', { position: 'absolute', left: '825px', width: '1000px', textAlign: 'center', top: '225px', font: '700 78px ' + F, color: '#cfe3f5', whiteSpace: 'nowrap', opacity: 0 }, '우리 모두가 함께 성경을 읽는'), U2 = el('div', '', { position: 'absolute', left: '825px', width: '1000px', textAlign: 'center', top: '325px', font: '800 150px ' + F, color: CB.pk, whiteSpace: 'nowrap', opacity: 0 }, '말씀의 여정'); cam.appendChild(U1); cam.appendChild(U2);
  soft(tl, U1, b.s + .1, .7, 12); soft(tl, U2, b.s + 1.3, .9, 14); sfx(b.s + 1.4, 'tick', 1.1);
  const FV = new URLSearchParams(location.search).get('fv') || 'a';   // 가족 아이콘 배치: a 두 줄+이름 · b 6명 한 줄 · c 아래 전체 폭 한 줄
  const ALL = ['영아부', '유아부', '유치부', '유년부', '초등부', '청소년', '청년', '엄마', '할머니'];
  const NM = FV == 'b' ? ['영아부', '유년부', '청소년', '청년', '엄마', '할머니'] : ALL;
  const SZ = FV == 'a' ? 140 : FV == 'b' ? 150 : 130;
  const POS = NM.map((_, i) => FV == 'a' ? (i < 5 ? [850 + 95 + i * 190, 595] : [850 + 95 + (i - 5) * 190 + 95, 595 + 175]) : FV == 'b' ? [850 + 85 + i * 170, 720] : [150 + i * 205, 800]);
  const faces = [];
  NM.forEach((n, i) => { const [cx, ty] = POS[i];
    const f = el('div', '', { position: 'absolute', left: (cx - SZ / 2) + 'px', top: ty + 'px', width: SZ + 'px', height: (SZ + 34) + 'px', opacity: 0, textAlign: 'center' }, '<div style="width:' + SZ + 'px;height:' + SZ + 'px;border-radius:50%;overflow:hidden;border:5px solid #fbfbf8;box-sizing:border-box;background:#fdfcf7;box-shadow:0 10px 22px rgba(0,0,0,.4)"><img src="assets/' + n + '.png" style="width:100%;height:100%;display:block"></div>' + (FV == 'b' ? '' : '<div style="margin-top:6px;font:700 26px ' + F + ';color:#cfe3f5;white-space:nowrap">' + n + '</div>')); cam.appendChild(f); faces.push(f);
    const t = b.s + .3 + i * ((b.e - b.s) * .8 / NM.length); tl.fromTo(f, { opacity: 0, scale: .6, y: 16 }, { opacity: 1, scale: 1, y: 0, duration: .45, ease: 'back.out(1.8)', immediateRender: false }, t); });
  // 셋째 문장
  if (!NOC) tl.to([U1, U2, ...faces], { opacity: 0, y: -20, duration: .5 }, c.s - .2);
  const V1 = el('div', '', { position: 'absolute', left: '850px', top: '360px', font: '700 70px ' + F, color: '#cfe3f5', whiteSpace: 'nowrap', opacity: 0 }, '먼저, 왜 성경을 읽어야 하는지'), V2 = el('div', '', { position: 'absolute', left: '846px', top: '470px', font: '800 116px ' + F, color: '#fff', whiteSpace: 'nowrap', opacity: 0 }, pkT('이야기해 볼게요')); cam.appendChild(V1); cam.appendChild(V2);
  if (!NOC) { soft(tl, V1, c.s + .1, .7, 12); soft(tl, V2, c.s + 1.0, .9, 14); sfx(c.e, 'bell', .7); }
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  if (TX1) {   // 이음 ②: 얼굴이 작아지고 글자가 접혀 빛 줄 하나 → 02 질문 자리(가운데 374)로
    const t0 = T.total - 1.5, ln = txLine(S, 1300, 495, 900);
    tl.to(me, { scale: 0, opacity: 0, duration: .7, ease: 'back.in(1.4)' }, t0 - .2);
    tl.to(V1, { y: 93, scaleY: .03, duration: .4, ease: 'power2.in', transformOrigin: '50% 50%' }, t0 + .2); tl.to(V2, { y: -45, scaleY: .03, duration: .4, ease: 'power2.in', transformOrigin: '50% 50%' }, t0 + .2);
    tl.to([V1, V2], { opacity: 0, duration: .08 }, t0 + .58);
    if (NOC) { tl.to([U1, U2, ...faces], { scaleY: .03, duration: .4, ease: 'power2.in', transformOrigin: '50% 50%' }, t0 + .2); tl.to([U1, U2, ...faces], { opacity: 0, duration: .08 }, t0 + .58); }
    tl.fromTo(ln, { opacity: 0, scaleX: .6 }, { opacity: 1, scaleX: 1, duration: .2, immediateRender: false }, t0 + .52);
    tl.to(ln, { left: 960 - 650, width: 1300, top: 374 - 6, duration: .7, ease: 'power2.inOut' }, t0 + .75); sfx(t0 + .5, 'whoosh', .5);
  } else { const blk = el('div', '', { position: 'absolute', inset: 0, background: '#000', opacity: 0, zIndex: 100 }); S.appendChild(blk); tl.to(blk, { opacity: 1, duration: 1.0 }, T.total - 1.0); }   // 검정으로 사라짐
};

BUILDERS.c02_hook = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('h01'), b = LN('w02_02');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.5 }, 0);
  const PW = 380, PH = 690, PX = 560, PY = 490;
  const ph = el('div', '', { position: 'absolute', left: (PX - PW / 2) + 'px', top: (PY - PH / 2) + 'px', width: PW + 'px', height: PH + 'px', borderRadius: '56px', background: '#10161c', border: '6px solid #6fe0b8', boxSizing: 'border-box', boxShadow: '0 30px 70px rgba(0,0,0,.5)', opacity: 0 }); cam.appendChild(ph);
  ph.appendChild(el('div', '', { position: 'absolute', left: '14px', top: '14px', right: '14px', bottom: '14px', borderRadius: '42px', background: '#fffcf3' }));
  ph.appendChild(el('div', '', { position: 'absolute', left: '50%', top: '26px', width: '110px', height: '30px', marginLeft: '-55px', borderRadius: '15px', background: '#000' }));
  tl.fromTo(ph, { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: .7, ease: 'power3.out', immediateRender: false }, .2);
  const card = el('div', '', { position: 'absolute', left: '34px', top: '90px', width: (PW - 80) + 'px', padding: '22px 0', borderRadius: '22px', background: '#fdf0c8', border: '3px solid #e5bf4c', textAlign: 'center', opacity: 0 }, '<div style="font:700 26px ' + F + ';color:#8a6a10">성경통독 응원</div><div style="font:800 38px ' + F + ';color:#1a1a1a;margin-top:6px">오늘도 한 장, 같이!</div>'); ph.appendChild(card);
  tl.fromTo(card, { y: -200, opacity: 0 }, { y: 0, opacity: 1, duration: .55, ease: 'bounce.out', immediateRender: false }, a.s - .05); sfx(a.s - .05, 'ding', .9);
  tl.to(ph, { x: 8, duration: .05, yoyo: true, repeat: 7 }, a.s + .1);
  const R = 190, me = el('div', '', { position: 'absolute', left: (1330 - R) + 'px', top: (540 - R) + 'px', width: 2 * R + 'px', height: 2 * R + 'px', borderRadius: '50%', overflow: 'hidden', border: '8px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 22px 50px rgba(0,0,0,.45)', opacity: 0 }, '<img src="assets/나_번쩍.png" style="width:100%;height:100%;display:block">'); cam.appendChild(me);
  tl.fromTo(me, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.7)', immediateRender: false }, a.s + .15);
  const T1 = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '900px', textAlign: 'center', font: '800 72px ' + F, color: '#ffe27a', textShadow: '0 0 24px rgba(255,210,80,.6)', opacity: 0 }, '응원이 도착했습니다');
  cam.appendChild(T1); soft(tl, T1, a.s + .2, .7, 14);
  // 둘째 문장
  tl.to([ph, me, T1], { opacity: 0, duration: .5 }, b.s - .2);
  const Q = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '440px', textAlign: 'center', font: '800 110px ' + F, color: '#fff', opacity: 0 }, '무슨 일이 있었던 걸까요?');
  cam.appendChild(Q); soft(tl, Q, b.s + .1, .8, 14); sfx(b.s, 'swell', .7);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};

BUILDERS.c03_why = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w03_01'), b = LN('w03_02');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 540, 640); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.5 }, 0);
  const circ = (img, cx, cy, r, bd) => el('div', '', { position: 'absolute', left: (cx - r) + 'px', top: (cy - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: (bd || 6) + 'px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 18px 40px rgba(0,0,0,.45)', opacity: 0 }, '<img src="assets/' + img + '.png" style="width:100%;height:100%;display:block">');
  const day = (txt, x, col, bg) => el('div', '', { position: 'absolute', left: (x - 190) + 'px', top: '330px', width: '380px', height: '300px', borderRadius: '32px', background: bg, border: '4px solid ' + col, boxSizing: 'border-box', textAlign: 'center', opacity: 0 }, '<div style="font:800 96px ' + F + ';color:' + col + ';margin-top:60px">' + txt + '</div><div style="font:700 40px ' + F + ';color:#e8eef5;margin-top:14px">' + (txt == '일요일' ? '말씀을 듣고' : '아침에도 기억?') + '</div>');
  const d1 = day('일요일', 440, '#ffd25a', 'rgba(255,210,90,.14)'), d2 = day('월요일', 1480, '#9fb8d4', 'rgba(150,180,210,.10)'); cam.appendChild(d1); cam.appendChild(d2);
  const me = circ('나_졸음', 960, 480, 130); cam.appendChild(me);
  soft(tl, d1, a.s + .1, .7, 14); tl.fromTo(me, { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .6, immediateRender: false }, a.s + .1);
  soft(tl, d2, a.s + 1.75, .7, 14); sfx(a.s + 1.75, 'tick', .8);
  const q = el('div', '', { position: 'absolute', left: '1590px', top: '300px', font: '900 120px ' + F, color: '#ff4fa3', opacity: 0 }, '?'); cam.appendChild(q); soft(tl, q, a.s + 2.7, .5, 10);
  // 둘째 문장
  tl.to([d1, d2, q, me], { opacity: 0, duration: .5 }, b.s - .2);
  const lone = circ('나', 560, 500, 150), T1 = el('div', '', { position: 'absolute', left: '360px', width: '400px', top: '690px', textAlign: 'center', font: '800 56px ' + F, color: '#aab6c4', opacity: 0 }, '혼자서는'); cam.appendChild(lone); cam.appendChild(T1);
  tl.fromTo(lone, { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .6, immediateRender: false }, b.s + .1); soft(tl, T1, b.s + .3, .6, 10);
  tl.to(lone, { filter: 'grayscale(1)', duration: .8 }, b.s + .8);
  tl.to(lone, { filter: 'grayscale(0)', duration: .5 }, b.s + 1.9);
  const others = [['엄마', 880, 380], ['아빠', 1120, 380], ['친구', 1360, 380], ['할머니', 1000, 640], ['유년부', 1240, 640]], fs = [];
  others.forEach(([n, x, y], i) => { const f = circ(n, x, y, 100, 5); cam.appendChild(f); fs.push(f); tl.fromTo(f, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(1.8)', immediateRender: false }, b.s + 1.95 + i * .22); });
  tl.to(T1, { opacity: 0, duration: .4 }, b.s + 1.8);
  const T2 = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '850px', textAlign: 'center', font: '800 84px ' + F, color: '#fff', opacity: 0 }, '함께라면 <span style="color:#ff4fa3">이어집니다</span>'); cam.appendChild(T2); soft(tl, T2, b.s + 2.1, .7, 14); sfx(b.s + 2.1, 'swell', .7);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};

BUILDERS.c04_secret = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w04_01'), b = LN('w04_02');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 500, 600); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.5 }, 0);
  const T0 = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '170px', textAlign: 'center', font: '700 62px ' + F, color: '#cfe3f5', opacity: 0 }, '함께 읽는 데에는'); cam.appendChild(T0);
  soft(tl, T0, a.s + .9, .7, 12);
  const cards = [], XS = [480, 960, 1440];
  XS.forEach((x, i) => { const c = el('div', '', { position: 'absolute', left: (x - 150) + 'px', top: '330px', width: '300px', height: '360px', borderRadius: '30px', background: 'rgba(150,180,210,.10)', border: '4px solid #9fb8d4', boxSizing: 'border-box', textAlign: 'center', opacity: 0 }, '<div style="font:700 40px ' + F + ';color:#9fb8d4;margin-top:50px">비밀 ' + (i + 1) + '</div><div class="q" style="font:900 150px ' + F + ';color:#fff;margin-top:20px">?</div>'); cam.appendChild(c); cards.push(c);
    tl.fromTo(c, { opacity: 0, y: 30, scale: .9 }, { opacity: 1, y: 0, scale: 1, duration: .5, ease: 'back.out(1.6)', immediateRender: false }, a.s + 2.4 + i * .3); sfx(a.s + 2.4 + i * .3, 'tick', .7); });
  const T1 = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '800px', textAlign: 'center', font: '800 80px ' + F, color: '#fff', opacity: 0 }, '세 가지 <span style="color:#ff4fa3">비밀</span>이 있어요'); cam.appendChild(T1); soft(tl, T1, a.s + 2.45, .7, 14);
  // 둘째 문장: 열린다
  tl.to(T1, { opacity: 0, duration: .4 }, b.s - .15);
  cards.forEach((c, i) => { tl.to(c, { borderColor: '#ffd25a', backgroundColor: 'rgba(255,210,90,.16)', boxShadow: '0 0 60px rgba(255,210,90,.55)', duration: .5 }, b.s + .35 + i * .25); sfx(b.s + .35 + i * .25, 'ding', .6); });
  const T2 = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '800px', textAlign: 'center', font: '800 84px ' + F, color: '#ffe27a', textShadow: '0 0 24px rgba(255,210,80,.55)', opacity: 0 }, '하나씩 열어 볼게요'); cam.appendChild(T2); soft(tl, T2, b.s + .1, .6, 14);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};

BUILDERS.c05_empathy = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w05_01'), b = LN('w05_02');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 520, 620); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.5 }, 0);
  const circ = (img, cx, cy, r, bd) => el('div', '', { position: 'absolute', left: (cx - r) + 'px', top: (cy - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: (bd || 6) + 'px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 18px 40px rgba(0,0,0,.45)', opacity: 0 }, '<img src="assets/' + img + '.png" style="width:100%;height:100%;display:block">');
  const H = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '200px', textAlign: 'center', font: '800 130px ' + F, color: '#ffd25a', textShadow: '0 0 30px rgba(255,210,80,.45)', opacity: 0 }, '작심삼일'); cam.appendChild(H);
  soft(tl, H, a.s + .15, .7, 16); sfx(a.s + .2, 'stamp', .8);
  // 세 번쯤: 3일 칩 3줄
  const chips = [];
  for (let k = 0; k < 3; k++) { const row = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: (420 + k * 130) + 'px', textAlign: 'center', opacity: 0 }); let h = ''; for (let d = 0; d < 3; d++) h += '<span style="display:inline-block;width:150px;height:92px;line-height:92px;margin:0 14px;border-radius:20px;background:rgba(255,210,90,.16);border:3px solid #ffd25a;color:#fff;font:800 46px ' + F + '">' + (d + 1) + '일 ✓</span>'; h += '<span style="display:inline-block;width:150px;height:92px;line-height:92px;margin:0 14px;border-radius:20px;border:3px dashed #6b7a8c;color:#6b7a8c;font:800 46px ' + F + '">멈춤</span>'; row.innerHTML = h; cam.appendChild(row); chips.push(row);
    tl.fromTo(row, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .45, immediateRender: false }, a.s + 1.45 + k * .5); sfx(a.s + 1.45 + k * .5, 'tick', .7); }
  tl.to([H, ...chips], { opacity: 0, duration: .5 }, b.s - .2);
  // 둘째 문장
  const me = circ('나', 960, 470, 150); cam.appendChild(me);
  tl.fromTo(me, { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.6)', immediateRender: false }, b.s + .1);
  const T1 = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '700px', textAlign: 'center', font: '800 84px ' + F, color: '#fff', opacity: 0 }, '괜찮아요.'); cam.appendChild(T1); soft(tl, T1, b.s + .2, .6, 12);
  const ring = [['엄마', 560, 470], ['아빠', 1360, 470], ['친구', 360, 560], ['할머니', 1560, 560], ['유년부', 700, 600], ['청년', 1220, 600]], fs = [];
  ring.forEach(([n, x, y], i) => { const f = circ(n, x, y, 90, 5); cam.appendChild(f); fs.push(f); tl.fromTo(f, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(1.8)', immediateRender: false }, b.s + 1.4 + i * .15); });
  const T2 = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '850px', textAlign: 'center', font: '800 72px ' + F, color: '#fff', opacity: 0 }, '우리 <span style="color:#ff4fa3">모두</span> 그랬어요'); cam.appendChild(T2); soft(tl, T2, b.s + 1.5, .6, 12);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};
// 05_공감에서 「작심삼일」 앞부분을 잘라 낸 06_공감(4단계): 「괜찮아요. 우리 모두 그랬어요.」만
BUILDERS.c05e = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', b = LN('w05_02');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const circ = (img, cx, cy, r, bd) => el('div', '', { position: 'absolute', left: (cx - r) + 'px', top: (cy - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: (bd || 6) + 'px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 18px 40px rgba(0,0,0,.45)', opacity: 0 }, '<img src="assets/' + img + '.png" style="width:100%;height:100%;display:block">');
  // 둘째 문장
  const me = circ('나', 960, 470, 150); cam.appendChild(me);
  if (TX1) { gsap.set([me, bl, ct], { opacity: 1 }); const m0 = circ('나_졸음', 960, 470, 150); cam.appendChild(m0); gsap.set(m0, { opacity: 1 }); tl.to(m0, { opacity: 0, duration: .6 }, b.s + .1); }   // 이음 ⑦: 졸린 얼굴이 「괜찮아요」에서 밝아짐
  else tl.fromTo(me, { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.6)', immediateRender: false }, b.s + .1);
  const T1 = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '700px', textAlign: 'center', font: '800 84px ' + F, color: '#fff', opacity: 0 }, '괜찮아요.'); cam.appendChild(T1); soft(tl, T1, b.s + .2, .6, 12);
  const ring = [['엄마', 560, 470], ['아빠', 1360, 470], ['청소년', 360, 560], ['할머니', 1560, 560], ['유년부', 700, 600], ['청년', 1220, 600]], fs = [];
  ring.forEach(([n, x, y], i) => { const f = circ(n, x, y, 90, 5); cam.appendChild(f); fs.push(f); tl.fromTo(f, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(1.8)', immediateRender: false }, b.s + 1.4 + i * .15); });
  const T2 = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '850px', textAlign: 'center', font: '800 72px ' + F, color: '#fff', opacity: 0 }, '우리 <span style="color:#ff4fa3">모두</span> 그랬어요'); cam.appendChild(T2); soft(tl, T2, b.s + 1.0, .6, 12);   // 12-17 혜리: 글자가 말보다 늦지 않게 .5초 당김
  sfx(b.s + .1, 'ding', .45); ring.forEach((r, i) => sfx(b.s + 1.4 + i * .15, 'ding', .3));
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to([T1, T2], { opacity: 0, duration: .5 }, T.total - .5);   // 06b 로 이어짐(12-08): 사람 그룹은 그대로 두고 글자만 사라짐
};


BUILDERS.c06_word = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w06_01'), b = LN('w06_02');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 520, 620); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.5 }, 0);
  // 첫 문장: 비밀 1 열림 + 제목
  const card = el('div', '', { position: 'absolute', left: '810px', top: '230px', width: '300px', height: '200px', borderRadius: '30px', background: 'rgba(255,210,90,.16)', border: '4px solid #ffd25a', boxShadow: '0 0 60px rgba(255,210,90,.55)', boxSizing: 'border-box', textAlign: 'center', opacity: 0 }, '<div style="font:800 64px ' + F + ';color:#ffd25a;margin-top:56px">비밀 1</div>'); cam.appendChild(card);
  tl.fromTo(card, { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.6)', immediateRender: false }, a.s + .1); sfx(a.s + .1, 'ding', .8);
  const H = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '540px', textAlign: 'center', font: '900 150px ' + F, color: '#fff', textShadow: '0 0 36px rgba(255,255,255,.35)', opacity: 0 }, '하나의 <span style="color:#ff4fa3">말씀</span>'); cam.appendChild(H);
  soft(tl, H, a.s + 1.55, .8, 18); sfx(a.s + 1.6, 'stamp', .8);
  // 둘째 문장
  tl.to([card, H], { opacity: 0, duration: .5 }, b.s - .2);
  const book = el('div', '', { position: 'absolute', left: '810px', top: '370px', width: '300px', height: '220px', borderRadius: '18px', background: 'linear-gradient(135deg,#e6b94a,#c4932a)', border: '5px solid #fff2c4', boxSizing: 'border-box', textAlign: 'center', boxShadow: '0 0 0 rgba(255,210,90,0)', opacity: 0 }, '<div style="font:800 76px ' + F + ';color:#3a2a08;margin-top:62px">말씀</div>'); cam.appendChild(book);
  tl.fromTo(book, { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.6)', immediateRender: false }, b.s + .1);
  const side = (txt, x, c) => el('div', '', { position: 'absolute', left: (x - 190) + 'px', top: '400px', width: '380px', height: '160px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '80px', font: '800 72px ' + F, color: '#fff', background: c, border: '4px solid rgba(255,255,255,.55)', boxSizing: 'border-box', opacity: 0 }, txt);
  const ch = side('교회', 380, 'rgba(111,224,184,.22)'), hm = side('가정', 1540, 'rgba(255,162,120,.22)'); cam.appendChild(ch); cam.appendChild(hm);
  soft(tl, ch, b.s + .3, .6, 12); soft(tl, hm, b.s + .9, .6, 12);
  // 같은 말씀을 바라볼 때: 책이 빛나고 양쪽 선이 이어진다
  const ln = (x1, x2) => { const l = el('div', '', { position: 'absolute', left: x1 + 'px', top: '478px', width: (x2 - x1) + 'px', height: '6px', borderRadius: '3px', background: 'linear-gradient(90deg,#ffd25a,#ff4fa3)', transformOrigin: x1 < 900 ? 'left center' : 'right center', opacity: 0 }); cam.appendChild(l); return l; };
  const l1 = ln(570, 810), l2 = ln(1110, 1350);
  tl.fromTo([l1, l2], { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .5, immediateRender: false }, b.s + 2.45);
  tl.to(book, { boxShadow: '0 0 80px rgba(255,210,90,.8)', duration: .5 }, b.s + 2.45);
  const T1 = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '780px', textAlign: 'center', font: '800 88px ' + F, color: '#fff', opacity: 0 }, '신앙은 더욱 <span style="color:#ff4fa3">단단</span>해집니다'); cam.appendChild(T1); soft(tl, T1, b.s + 3.05, .8, 14); sfx(b.s + 3.1, 'swell', .7);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};

BUILDERS.c07_team = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w07_01'), b = LN('w07_02');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 520, 620); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.5 }, 0);
  const circ = (img, cx, cy, r, bd) => el('div', '', { position: 'absolute', left: (cx - r) + 'px', top: (cy - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: (bd || 6) + 'px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 18px 40px rgba(0,0,0,.45)', opacity: 0 }, '<img src="assets/' + img + '.png" style="width:100%;height:100%;display:block">');
  const card = el('div', '', { position: 'absolute', left: '810px', top: '230px', width: '300px', height: '200px', borderRadius: '30px', background: 'rgba(255,210,90,.16)', border: '4px solid #ffd25a', boxShadow: '0 0 60px rgba(255,210,90,.55)', boxSizing: 'border-box', textAlign: 'center', opacity: 0 }, '<div style="font:800 64px ' + F + ';color:#ffd25a;margin-top:56px">비밀 2</div>'); cam.appendChild(card);
  tl.fromTo(card, { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.6)', immediateRender: false }, a.s + .1); sfx(a.s + .1, 'ding', .8);
  const H = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '540px', textAlign: 'center', font: '900 150px ' + F, color: '#fff', textShadow: '0 0 36px rgba(255,255,255,.35)', opacity: 0 }, '하나의 <span style="color:#ff4fa3">팀</span>'); cam.appendChild(H);
  soft(tl, H, a.s + 1.5, .8, 18); sfx(a.s + 1.55, 'stamp', .8);
  tl.to([card, H], { opacity: 0, duration: .5 }, b.s - .2);
  const me = circ('나', 960, 400, 130, 8); cam.appendChild(me);
  tl.fromTo(me, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.7)', immediateRender: false }, b.s + 2.45);
  const lab = (t, x, y) => el('div', '', { position: 'absolute', left: (x - 120) + 'px', width: '240px', top: y + 'px', textAlign: 'center', font: '800 44px ' + F, color: '#ffe27a', opacity: 0 }, t);
  const hp = [['엄마', '가족', 480, 420, .16], ['친구', '친구', 1440, 420, .5], ['청년', '교사', 960, 690, 1.3]], items = [];
  hp.forEach(([img, t, x, y, d]) => { const f = circ(img, x, y, 100, 5), l = lab(t, x, y + 108); cam.appendChild(f); cam.appendChild(l); items.push(f, l);
    tl.fromTo(f, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(1.8)', immediateRender: false }, b.s + d); soft(tl, l, b.s + d + .15, .5, 8); });
  // 곁에서: 나와 이어지는 선
  const ln = (x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), l = el('div', '', { position: 'absolute', left: x1 + 'px', top: y1 + 'px', width: len + 'px', height: '6px', borderRadius: '3px', background: 'linear-gradient(90deg,#ffd25a,#ff4fa3)', transformOrigin: '0 50%', transform: 'rotate(' + Math.atan2(dy, dx) + 'rad)', opacity: 0 }); cam.appendChild(l); return l; };
  const ls = [ln(590, 417, 825, 417), ln(1350, 417, 1095, 417)];
  const vl = el('div', '', { position: 'absolute', left: '957px', top: '545px', width: '6px', height: '45px', borderRadius: '3px', background: 'linear-gradient(180deg,#ffd25a,#ff4fa3)', transformOrigin: '50% 0', opacity: 0 }); cam.appendChild(vl);
  tl.fromTo([ls[0], ls[1]], { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .5, immediateRender: false }, b.s + 2.65);
  tl.fromTo(vl, { opacity: 1, scaleY: 0 }, { scaleY: 1, duration: .4, immediateRender: false }, b.s + 2.85);
  const T1 = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '880px', textAlign: 'center', font: '800 80px ' + F, color: '#fff', opacity: 0 }, '서로의 곁에서 <span style="color:#ff4fa3">힘</span>이 되어 줍니다'); cam.appendChild(T1); soft(tl, T1, b.s + 3.15, .8, 14); sfx(b.s + 3.2, 'swell', .7);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};

BUILDERS.c08_challenge = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w08_01'), b = LN('w08_02');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 520, 620); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.5 }, 0);
  const circ = (img, cx, cy, r, bd) => el('div', '', { position: 'absolute', left: (cx - r) + 'px', top: (cy - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: (bd || 6) + 'px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 14px 30px rgba(0,0,0,.45)', opacity: 0 }, '<img src="assets/' + img + '.png" style="width:100%;height:100%;display:block">');
  const card = el('div', '', { position: 'absolute', left: '810px', top: '230px', width: '300px', height: '200px', borderRadius: '30px', background: 'rgba(255,210,90,.16)', border: '4px solid #ffd25a', boxShadow: '0 0 60px rgba(255,210,90,.55)', boxSizing: 'border-box', textAlign: 'center', opacity: 0 }, '<div style="font:800 64px ' + F + ';color:#ffd25a;margin-top:56px">비밀 3</div>'); cam.appendChild(card);
  tl.fromTo(card, { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.6)', immediateRender: false }, a.s + .1); sfx(a.s + .1, 'ding', .8);
  const H = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '540px', textAlign: 'center', font: '900 150px ' + F, color: '#fff', textShadow: '0 0 36px rgba(255,255,255,.35)', opacity: 0 }, '하나의 <span style="color:#ff4fa3">도전</span>'); cam.appendChild(H);
  soft(tl, H, a.s + 1.5, .8, 18); sfx(a.s + 1.55, 'stamp', .8);
  tl.to([card, H], { opacity: 0, duration: .5 }, b.s - .2);
  // 둘째 문장: 오늘 하루 → 계단 → 말씀
  const day = el('div', '', { position: 'absolute', left: '120px', top: '190px', padding: '10px 36px', borderRadius: '40px', background: 'rgba(255,210,90,.16)', border: '4px solid #ffd25a', font: '800 64px ' + F, color: '#ffd25a', opacity: 0 }, '오늘 하루'); cam.appendChild(day);
  tl.fromTo(day, { opacity: 0, y: -16 }, { opacity: 1, y: 0, duration: .5, immediateRender: false }, b.s + .15);
  const N = 5, X0 = 430, DX = 230, BY = 790, SH = 60, steps = [];
  for (let i = 0; i < N; i++) { const st = el('div', '', { position: 'absolute', left: (X0 + i * DX - 100) + 'px', top: (BY - (i + 1) * SH) + 'px', width: '200px', height: ((i + 1) * SH) + 'px', borderRadius: '14px 14px 0 0', background: 'linear-gradient(180deg,rgba(255,210,90,.55),rgba(255,210,90,.14))', border: '3px solid #ffd25a', borderBottom: '0', boxSizing: 'border-box', opacity: 0 }); cam.appendChild(st); steps.push(st);
    tl.fromTo(st, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .4, immediateRender: false }, b.s + 1.0 + i * .12); }
  const book = el('div', '', { position: 'absolute', left: (X0 + 4 * DX + 130) + 'px', top: (BY - 5 * SH - 120) + 'px', width: '180px', height: '130px', borderRadius: '14px', background: 'linear-gradient(135deg,#e6b94a,#c4932a)', border: '4px solid #fff2c4', boxSizing: 'border-box', textAlign: 'center', boxShadow: '0 0 60px rgba(255,210,90,.7)', opacity: 0 }, '<div style="font:800 52px ' + F + ';color:#3a2a08;margin-top:34px">말씀</div>'); cam.appendChild(book);
  tl.fromTo(book, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(1.7)', immediateRender: false }, b.s + 1.1);
  const px = i => X0 + i * DX, py = i => BY - (i + 1) * SH - 70, who = [['나', 0], ['친구', 1], ['엄마', 2]], fs = [];
  who.forEach(([img, off], k) => { const f = circ(img, 0, 0, 62, 5); f.style.left = (px(0) - 62 - off * 90) + 'px'; f.style.top = (py(0) - 62) + 'px'; cam.appendChild(f); fs.push(f);
    tl.fromTo(f, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(1.8)', immediateRender: false }, b.s + .9 + k * .12);
    for (let i = 1; i < N; i++) tl.to(f, { x: px(i) - px(0), y: py(i) - py(0), duration: .38, ease: 'power2.out' }, b.s + 1.25 + (i - 1) * .5 + k * .09); });
  const T1 = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '880px', textAlign: 'center', font: '800 74px ' + F, color: '#fff', opacity: 0 }, '<span style="color:#ff4fa3">한 걸음씩</span> 함께 나아갑니다'); cam.appendChild(T1); soft(tl, T1, b.s + 1.6, .8, 14); sfx(b.s + 1.6, 'swell', .7);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};

BUILDERS.c09_bind = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w09_01'), t0 = a.s;
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 500, 620); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.5 }, 0);
  const defs = [['말씀', 560, '#ffd25a', 'rgba(255,210,90,.18)', .0], ['팀', 960, '#6fe0b8', 'rgba(111,224,184,.18)', .8], ['도전', 1360, '#ff4fa3', 'rgba(255,79,163,.18)', 1.35]], chips = [];
  defs.forEach(([t, x, c, bg, d]) => { const e = el('div', '', { position: 'absolute', left: (x - 150) + 'px', top: '340px', width: '300px', height: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '36px', background: bg, border: '5px solid ' + c, boxSizing: 'border-box', font: '900 96px ' + F, color: '#fff', boxShadow: '0 0 40px ' + bg, opacity: 0 }, t); cam.appendChild(e); chips.push(e);
    tl.fromTo(e, { opacity: 0, y: 30, scale: .85 }, { opacity: 1, y: 0, scale: 1, duration: .5, ease: 'back.out(1.7)', immediateRender: false }, t0 + .05 + d); sfx(t0 + .05 + d, 'tick', .8); });
  const T0 = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '720px', textAlign: 'center', font: '700 64px ' + F, color: '#cfe3f5', opacity: 0 }, '이 세 가지를'); cam.appendChild(T0); soft(tl, T0, t0 + 2.15, .6, 12);
  // 하나로 묶는다: 가운데로 모이며 하나의 링
  chips.forEach((e, i) => tl.to(e, { x: 960 - [560, 960, 1360][i], scale: .8, opacity: 0, duration: .7, ease: 'power3.inOut' }, t0 + 3.5));
  const ring = el('div', '', { position: 'absolute', left: '780px', top: '270px', width: '360px', height: '360px', borderRadius: '50%', border: '10px solid #ffd25a', boxShadow: '0 0 80px rgba(255,210,90,.6), inset 0 0 60px rgba(255,79,163,.25)', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '900 130px ' + F, color: '#fff', opacity: 0 }, '하나'); cam.appendChild(ring);
  tl.fromTo(ring, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, t0 + 3.9); sfx(t0 + 3.9, 'stamp', .9);
  const T1 = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '800px', textAlign: 'center', font: '800 86px ' + F, color: '#fff', opacity: 0 }, '<span style="color:#ff4fa3">하나</span>로 묶었습니다'); cam.appendChild(T1); soft(tl, T1, t0 + 3.6, .7, 14);
  tl.to(T0, { opacity: 0, duration: .4 }, t0 + 3.4);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};

BUILDERS.c10_slogan = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w10_01'), b = LN('w10_02');
  const ct = churchTag(S); tl.to(ct, { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 470, 700); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.6 }, 0); sfx(0, 'swell', .8);
  const lg = brandTag(S, '성경말씀', 'L', 200); Object.assign(lg.style, { left: '0', right: 'auto', width: '1920px', textAlign: 'center', top: '330px' });
  tl.fromTo(lg, { opacity: 0, scale: .85 }, { opacity: 1, scale: 1, duration: .9, ease: 'back.out(1.4)', immediateRender: false }, a.s + .05); sfx(a.s + .05, 'stamp', 1);
  const L1 = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '650px', textAlign: 'center', font: '800 84px ' + F, color: '#fff', opacity: 0 }, '하루에 <span style="color:#ff4fa3">하나씩</span>'), L2 = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '650px', textAlign: 'center', font: '800 84px ' + F, color: '#fff', opacity: 0 }, '함께 <span style="color:#ff4fa3">도전</span>해요');
  cam.appendChild(L1); cam.appendChild(L2);
  soft(tl, L1, b.s + .1, .6, 14); tl.to(L1, { opacity: 0, y: -12, duration: .35 }, b.s + 1.15);
  soft(tl, L2, b.s + 1.3, .7, 14); sfx(b.s + 1.35, 'ding', .8);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};

function c11f(tl, T, V) {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w11_01'), t0 = a.s;
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 520, 700); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.5 }, 0);
  const defs = [['성경미션', '말씀 · 퀴즈 · 기도 · 암송', '#ffd25a', 'rgba(255,210,90,.16)', 0, 62], ['성경통독', '내 속도로 읽기', '#6fe0b8', 'rgba(111,224,184,.16)', 1.2, 62], ['성경필사', '말씀 따라 쓰기', '#6aa8ff', 'rgba(106,168,255,.16)', 2.5, 62], ['365축복기도', '자녀를 위한 기도', '#ff4fa3', 'rgba(255,79,163,.16)', 4.5, 54]], cards = [];
  defs.forEach(([t, sub, c, bg, d, fs], i) => { const x = 300 + i * 440;
    const e = el('div', '', { position: 'absolute', left: (x - 200) + 'px', top: '300px', width: '400px', height: '420px', borderRadius: '36px', background: bg, border: '5px solid ' + c, boxSizing: 'border-box', textAlign: 'center', boxShadow: '0 0 40px ' + bg, opacity: 0 }, '<div style="width:84px;height:84px;display:flex;align-items:center;justify-content:center;padding-top:5px;margin:44px auto 0;border-radius:50%;background:' + c + ';color:#10161c;font:900 52px ' + F + '">' + (i + 1) + '</div><div style="height:80px;line-height:80px;font:900 ' + fs + 'px/80px ' + F + ';color:#fff;margin-top:36px;white-space:nowrap">' + t + '</div><div style="font:600 30px ' + F + ';color:#cfe3f5;margin-top:22px">' + sub + '</div>'); cam.appendChild(e); cards.push(e);
    tl.fromTo(e, { opacity: 0, y: 40, scale: .9 }, { opacity: 1, y: 0, scale: 1, duration: .55, ease: 'back.out(1.6)', immediateRender: false }, t0 + d + .05); sfx(t0 + d + .05, 'ding', .7); });
  if (window.__PRE) window.__PRE({ S, cam, F, t0, cards, defs });
  // 끝: 네 장이 함께 빛남
  cards.forEach((e, q) => tl.to(e, { boxShadow: '0 0 70px ' + e.style.borderColor.replace('rgb(', 'rgba(').replace(')', ', .55)'), y: -8, duration: .6 }, t0 + 6.0 + q * .08));   // 12-09: 노란 빛 일색 → 카드마다 자기 색
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  if (V == 'g') { const k = T.total - 1.6; tl.to(cards.slice(1), { opacity: .22, duration: .6 }, k); tl.to(cards[0], { scale: 1.06, boxShadow: '0 0 80px rgba(255,210,90,.7)', duration: .6 }, k); }   // 가: 1번 카드만 남기고 12로 이어짐(검게 꺼지지 않음)
  else if (V && V[0] == 'T') {   // 변신 시안: 네 카드가 왼쪽 진행 표시 네 칸(번호 원 + 알약)으로 바뀐다. a=빛 알갱이, b=차례로 날아감, c=물결처럼 한꺼번에
    const C4 = ['#ffd25a', '#6fe0b8', '#6aa8ff', '#ff4fa3'], N4 = ['미션', '통독', '필사', '365'], Y0 = 374, DY = 104, X = 100, R = 23, kind = V[1], t1 = T.total - (kind == 'a' ? 5.0 : 2.6);
    const tg = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', zIndex: 80 }); S.appendChild(tg);
    tg.appendChild(el('div', '', { position: 'absolute', left: (X - 3.5) + 'px', top: Y0 + 'px', width: '7px', height: DY * 3 + 'px', borderRadius: '4px', background: 'rgba(255,255,255,.22)', opacity: 0 }));
    const circ = [], pill = [];
    for (let i = 0; i < 4; i++) { const y = Y0 + i * DY, on = false;
      const c = el('div', '', Object.assign({ position: 'absolute', left: (X - R) + 'px', top: (y - R) + 'px', width: 2 * R + 'px', height: 2 * R + 'px', borderRadius: '50%', background: on ? C4[i] : '#2a3340', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '900 ' + R + 'px ' + F, color: '#10161c', paddingTop: '2px', opacity: 0 }, on ? { boxShadow: '0 0 26px ' + C4[i] } : {}), String(i + 1)); tg.appendChild(c); circ.push(c);
      const p = el('div', '', Object.assign({ position: 'absolute', left: (X + 40) + 'px', top: (y - 32) + 'px', width: '189px', height: '65px', borderRadius: '17px', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '900 47px ' + F, opacity: 0 }, on ? { background: C4[i], color: '#10161c', boxShadow: '0 0 26px ' + C4[i] + '88' } : { background: 'transparent', color: 'rgba(255,255,255,.75)', border: '3px solid ' + C4[i] + '99' }), N4[i]); if (new URLSearchParams(location.search).get('tk') == '1') Object.assign(p.style, { width: '142px', height: '50px', left: (X + 34) + 'px', top: (y - 25) + 'px', font: '900 36px ' + F, borderRadius: '13px' }); tg.appendChild(p); pill.push(p); }
    const line = tg.firstChild; tl.to(line, { opacity: 1, duration: .8 }, t1 + (kind == 'a' ? 2.2 : 1.6));
    sfx(t1, 'whoosh', .7);
    const H1 = new URLSearchParams(location.search).get('h1');   // 성경미션 카드는 남겨 가운데로 → 12 제목으로 이어짐(2막 결정 1번)
    cards.forEach((e, i) => { const cx = 300 + i * 440, cy = 510, px = X + (new URLSearchParams(location.search).get('tk') == '1' ? 105 : 134.5), py = Y0 + i * DY, kids = [...e.children];
      if (H1 && i == 0) { tl.to(e, { x: 660, y: 0, duration: 1.0, ease: 'power2.inOut' }, t1 + .2);
        if (H1 == '2') {   // 12-10: 가운데 카드가 그 자리에서 12 제목으로 변신 — 번호 · 설명 · 테두리가 사라지고 「성경미션」이 커지며 「첫 번째 도전」이 위에 뜸
          const tm = T.total - 1.7, nm = e.children[1], lab = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '360px', textAlign: 'center', font: '700 46px/57.5px ' + F, color: CB.pk, letterSpacing: '6px', opacity: 0 }, '첫 번째 도전'); cam.appendChild(lab);
          tl.to([e.children[0], e.children[2]], { opacity: 0, duration: .4 }, tm); tl.to(e, { backgroundColor: 'rgba(0,0,0,0)', borderColor: 'rgba(0,0,0,0)', boxShadow: '0 0 0px #0000', duration: .6 }, tm);
          tl.to(nm, { scale: 120 / 62, y: 6, duration: .9, ease: 'power2.inOut' }, tm + .2); tl.fromTo(lab, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .6, ease: 'power2.out', immediateRender: false }, tm + .6); sfx(tm + .2, 'whoosh', .5); } } else {
      tl.to(kids, { opacity: 0, duration: .3 }, t1 + (kind == 'b' ? i * .35 : 0));
      if (kind == 'a') {
        tl.to(e, { scale: .12, opacity: 0, duration: 1.1, ease: 'power2.in' }, t1 + .2 + i * .25);
        for (let k = 0; k < 8; k++) { const pt = el('div', '', { position: 'absolute', left: cx + 'px', top: cy + 'px', width: '16px', height: '16px', borderRadius: '50%', background: C4[i], boxShadow: '0 0 20px ' + C4[i], opacity: 0, zIndex: 85 }); cam.appendChild(pt);
          const a = k * 1.05 + i, ox = Math.cos(a) * 90, oy = Math.sin(a) * 90, d0 = t1 + .4 + i * .25 + k * .05;
          tl.fromTo(pt, { x: ox, y: oy, opacity: 0, scale: .4 }, { x: ox, y: oy, opacity: 1, scale: 1, duration: .25, immediateRender: false }, d0);
          tl.to(pt, { x: px - cx, y: py - cy, scale: .6, duration: 1.5, ease: 'power3.inOut' }, d0 + .25); tl.to(pt, { opacity: 0, duration: .25 }, d0 + 1.7); }
      } else if (kind == 'b') {
        const d0 = t1 + .2 + i * .35;
        tl.to(e, { x: px - cx, y: py - cy, scaleX: 189 / 400, scaleY: 65 / 420, duration: .9, ease: 'power3.inOut', boxShadow: '0 0 90px ' + C4[i] }, d0); tl.to(e, { opacity: 0, duration: .25 }, d0 + .8);
      } else {
        tl.to(e, { left: X + 40, top: py - 32, width: 189, height: 65, borderRadius: 17, duration: 1.1, ease: 'power3.inOut' }, t1 + .3 + i * .14); tl.to(e, { opacity: 0, duration: .25 }, t1 + 1.3 + i * .14);
      }
      }
      const arr = kind == 'a' ? t1 + 2.3 + i * .25 : kind == 'b' ? t1 + .95 + i * .35 : t1 + 1.25 + i * .14;
      tl.fromTo(pill[i], { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .3, ease: 'back.out(1.6)', immediateRender: false }, arr); tl.fromTo(circ[i], { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .35, ease: 'back.out(2)', immediateRender: false }, arr + .1); sfx(arr, 'ding', .6); });
    if (!H1 && !new URLSearchParams(location.search).get('ul')) { const tl0 = t1 + (kind == 'a' ? 3.6 : 2.2), c0 = C4[0];   // 변신이 다 끝난 뒤에야 맨 위 미션에 불이 켜진다
      tl.to(circ[0], { backgroundColor: c0, boxShadow: '0 0 26px ' + c0, duration: .35 }, tl0);
      tl.to(pill[0], { backgroundColor: c0, color: '#10161c', borderColor: c0, boxShadow: '0 0 26px ' + c0 + '88', duration: .35 }, tl0); sfx(tl0, 'ding', .9); }
    tl.to(cards, { boxShadow: '0 0 0px #0000', duration: .1 }, T.total);
  }
  else tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
}
BUILDERS.c11_four_ta = (tl, T) => c11f(tl, T, 'Ta');
BUILDERS.c11_four_tb = (tl, T) => c11f(tl, T, 'Tb');
BUILDERS.c11_four_tc = (tl, T) => c11f(tl, T, 'Tc');
BUILDERS.c11_four = (tl, T) => c11f(tl, T);
BUILDERS.c11_four_g = (tl, T) => c11f(tl, T, 'g');

function c0910(tl, T, V) {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w09_01'), c = LN('w10_01'), d = LN('w10_02'), t0 = a.s;
  const ct = churchTag(S), bl = brandTag(S, '성경말씀', 'L', 50); if (TX1) gsap.set([ct, bl], { opacity: 1 }); else { tl.to(ct, { opacity: 1, duration: .8 }, .1); tl.to(bl, { opacity: 1, duration: .8 }, .1); } 
  const lp = pool(cam, 960, 520, 700); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.5 }, 0);
  const defs = [['말씀', 560, '#ffd25a', 'rgba(255,210,90,.18)', .0], ['팀', 960, '#6fe0b8', 'rgba(111,224,184,.18)', .8], ['도전', 1360, '#ff4fa3', 'rgba(255,79,163,.18)', 1.35]], chips = [];
  defs.forEach(([t, x, col, bg, dd]) => { const e = el('div', '', { position: 'absolute', left: (x - 150) + 'px', top: '340px', width: '300px', height: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '36px', background: bg, border: '5px solid ' + col, boxSizing: 'border-box', font: '900 96px ' + F, color: '#fff', boxShadow: '0 0 40px ' + bg, opacity: 0 }, t); cam.appendChild(e); chips.push(e);
    if (TX1) { gsap.set(e, { opacity: 1 }); tl.to(e, { scale: 1.06, duration: .25, yoyo: true, repeat: 1 }, t0 + .05 + dd); sfx(t0 + .05 + dd, 'tick', .8); }   // 이음 ⑫: 07c 에서 온 세 카드가 처음부터 있고 말할 때 하나씩 반짝
    else { tl.fromTo(e, { opacity: 0, y: 30, scale: .85 }, { opacity: 1, y: 0, scale: 1, duration: .5, ease: 'back.out(1.7)', immediateRender: false }, t0 + .05 + dd); sfx(t0 + .05 + dd, 'tick', .8); } });
  const T0 = kwPill(cam, '말씀 · 팀 · 도전, <b>하나로</b>', '#ffd25a', 790, 54); soft(tl, T0, a.e - 1.25, .6, 12);
  chips.forEach((e, i) => tl.to(e, { x: 960 - [560, 960, 1360][i], scale: .8, opacity: 0, duration: .7, ease: 'power3.inOut' }, a.e - 1.3));   // 10단계: 첫 문장 끝(a.e) 기준 — 음성 길이가 목소리마다 달라서(혜리 4.3 · 소진 4.7 · 희수 6.0)
  const ring = el('div', '', { position: 'absolute', left: '780px', top: '270px', width: '360px', height: '360px', borderRadius: '50%', border: '10px solid #ffd25a', boxShadow: '0 0 80px rgba(255,210,90,.6), inset 0 0 60px rgba(255,79,163,.25)', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '900 130px ' + F, color: '#fff', opacity: 0, transformOrigin: '50% 50%' }, '하나'); cam.appendChild(ring);
  tl.fromTo(ring, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, a.e - .9); sfx(a.e - .9, 'stamp', .9);   // 10단계: 첫 문장 끝 기준
  const T1 = el('div', '', { opacity: 0 });   /* 12-12: 「하나로 묶었습니다」 아래 문장 삭제 — 키워드 알약이 이어서 남음 */
  
  // 위로 올라가며 작아진다
  const up = c.s - .35;
  tl.to(T0, { opacity: 0, y: -30, duration: .4 }, up);
  tl.to(ring, { y: -250, scale: .42, duration: .9, ease: 'power3.inOut' }, up);
  // 로고가 아래에서 올라온다
  const lg = brandTag(S, '성경말씀', 'L', 200); Object.assign(lg.style, { left: '0', right: 'auto', width: '1920px', textAlign: 'center', top: '420px' });
  tl.fromTo(lg, { opacity: 0, y: 90 }, { opacity: 1, y: 0, duration: .9, ease: 'power3.out', immediateRender: false }, c.s - .05); sfx(c.s - .05, 'stamp', 1);
  const DX = [722, 785, 850], DC = ['#22b35e', '#3b7cf0', '#e8458f'], DY = 548;
  if (V == 'a') { const ln = el('div', '', { position: 'absolute', left: '957px', top: '236px', width: '6px', height: '170px', borderRadius: '3px', background: 'linear-gradient(180deg,#ffd25a,rgba(255,79,163,0))', transformOrigin: '50% 0', opacity: 0 }); cam.appendChild(ln); tl.fromTo(ln, { opacity: 1, scaleY: 0 }, { scaleY: 1, duration: .5, immediateRender: false }, c.s + .1); tl.to(ln, { opacity: 0, duration: .5 }, c.s + .8); }
  else { DX.forEach((x, i) => { const gl = el('div', '', { position: 'absolute', left: (x - 55) + 'px', top: (DY - 55) + 'px', width: '110px', height: '110px', borderRadius: '50%', background: 'radial-gradient(circle,' + DC[i] + ' 0%,rgba(0,0,0,0) 70%)', opacity: 0, zIndex: 1 }); cam.appendChild(gl);
      tl.fromTo(gl, { opacity: 0, scale: .3 }, { opacity: .95, scale: 1.7, duration: .45, ease: 'power2.out', immediateRender: false }, c.s + .75 + i * .22); tl.to(gl, { opacity: 0, duration: .5 }, c.s + 1.2 + i * .22); sfx(c.s + .75 + i * .22, 'ding', .6);
      const x1 = 960, y1 = 250, dx = x - x1, dy = DY - 70 - y1, len = Math.hypot(dx, dy), l = el('div', '', { position: 'absolute', left: x1 + 'px', top: y1 + 'px', width: len + 'px', height: '5px', borderRadius: '3px', background: 'linear-gradient(90deg,#ffd25a,' + DC[i] + ')', transformOrigin: '0 50%', transform: 'rotate(' + Math.atan2(dy, dx) + 'rad)', opacity: 0 }); cam.appendChild(l);
      tl.fromTo(l, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .4, immediateRender: false }, c.s + .55 + i * .22); tl.to(l, { opacity: 0, duration: .5 }, c.s + 1.3 + i * .22); }); }
  const L1 = kwPill(cam, '하루에 <b>하나씩</b>', '#6fe0b8', 726, 54), L2 = kwPill(cam, '함께 <b>도전</b>', '#ff4fa3', 726, 54);   // 12-12: 아래 문장 → 키워드 알약(함께 도전)

  soft(tl, L1, d.s + .1, .6, 14); tl.to(L1, { opacity: 0, y: -12, duration: .35 }, d.s + 1.15);
  soft(tl, L2, d.s + 1.3, .7, 14); sfx(d.s + 1.35, 'ding', .8);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  document.body.style.background = document.documentElement.style.background = '#020406';   /* 끝 페이드가 초록(common.css 바탕)이 아니라 표준 검정으로 */
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
}
BUILDERS.c0910a = (tl, T) => c0910(tl, T, 'a');
BUILDERS.c0910b = (tl, T) => c0910(tl, T, 'b');

function c11x(tl, T, V) {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w11_01'), b = LN('act_2'), t0 = a.s;
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 520, 700); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.5 }, 0);
  const defs = [['성경미션', '말씀 · 퀴즈 · 기도 · 암송', '#ffd25a', 'rgba(255,210,90,.16)', 0, 62], ['성경통독', '내 속도로 읽기', '#6fe0b8', 'rgba(111,224,184,.16)', 1.2, 62], ['성경필사', '말씀 따라 쓰기', '#6aa8ff', 'rgba(106,168,255,.16)', 2.5, 62], ['365축복기도', '자녀를 위한 기도', '#ff4fa3', 'rgba(255,79,163,.16)', 4.5, 54]], cards = [], subs = [];
  defs.forEach(([t, sub, c, bg, d, fs], i) => { const x = 300 + i * 440;
    const e = el('div', '', { position: 'absolute', left: (x - 200) + 'px', top: '300px', width: '400px', height: '420px', borderRadius: '36px', background: bg, border: '5px solid ' + c, boxSizing: 'border-box', textAlign: 'center', boxShadow: '0 0 40px ' + bg, opacity: 0 }, '<div style="width:84px;height:84px;display:flex;align-items:center;justify-content:center;padding-top:5px;margin:44px auto 0;border-radius:50%;background:' + c + ';color:#10161c;font:900 52px ' + F + '">' + (i + 1) + '</div><div style="height:80px;line-height:80px;font:900 ' + fs + 'px/80px ' + F + ';color:#fff;margin-top:36px;white-space:nowrap">' + t + '</div><div class="sb" style="font:600 30px ' + F + ';color:#cfe3f5;margin-top:22px">' + sub + '</div>'); cam.appendChild(e); cards.push(e); subs.push(e.querySelector('.sb'));
    tl.fromTo(e, { opacity: 0, y: 40, scale: .9 }, { opacity: 1, y: 0, scale: 1, duration: .55, ease: 'back.out(1.6)', immediateRender: false }, t0 + d + .05); sfx(t0 + d + .05, 'ding', .7); });
  cards.forEach((e, q) => tl.to(e, { boxShadow: '0 0 70px ' + e.style.borderColor.replace('rgb(', 'rgba(').replace(')', ', .55)'), y: -8, duration: .6 }, t0 + 6.0 + q * .08));   // 12-09: 노란 빛 일색 → 카드마다 자기 색
  const up = b.s - .4;
  const small = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '480px', textAlign: 'center', font: '800 54px ' + F, color: '#ff4fa3', letterSpacing: '2px', opacity: 0 }, '도전!!! 성경말씀');
  const big = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '560px', textAlign: 'center', font: '900 150px ' + F, color: '#fff', textShadow: '0 0 36px rgba(255,255,255,.3)', opacity: 0 }, '4가지 도전'); cam.appendChild(small); cam.appendChild(big);
  if (V == 'a') {
    cards.forEach((e, i) => { tl.to(e, { x: (960 + (i - 1.5) * 230) - (300 + i * 440), y: -300, scale: .5, boxShadow: '0 0 30px rgba(255,210,90,.35)', duration: .9, ease: 'power3.inOut' }, up); tl.to(subs[i], { opacity: 0, duration: .3 }, up); });
    soft(tl, small, b.s + .15, .6, 10); soft(tl, big, b.s + .35, .8, 18); sfx(b.s + .35, 'stamp', .9);
    cards.forEach((e, i) => tl.to(e, { boxShadow: '0 0 60px rgba(255,255,255,.7)', duration: .3, yoyo: true, repeat: 1 }, b.s + 2.0 + i * .18));
  } else {
    cards.forEach((e, i) => { tl.to(e, { x: 960 - (300 + i * 440), y: -20, scale: .6, opacity: 0, duration: .8, ease: 'power3.inOut' }, up); });
    soft(tl, small, b.s + .3, .6, 10); tl.fromTo(big, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .8, ease: 'back.out(1.6)', immediateRender: false }, b.s + .2); sfx(b.s + .25, 'stamp', .9);
  }
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
}
BUILDERS.c11xa = (tl, T) => c11x(tl, T, 'a');
BUILDERS.c11xb = (tl, T) => c11x(tl, T, 'b');

BUILDERS.c11y = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('act_2'), b = LN('w11_01'), t0 = b.s;
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const lp = pool(cam, 960, 520, 700); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.5 }, 0);
  // 1) 표지
  const small = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '440px', textAlign: 'center', font: '800 54px ' + F, color: '#ff4fa3', letterSpacing: '2px', opacity: 0 }, '도전!!! 성경말씀');
  const big = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '520px', height: '180px', lineHeight: '180px', textAlign: 'center', font: '900 150px/180px ' + F, color: '#fff', textShadow: '0 0 36px rgba(255,255,255,.3)', opacity: 0, transformOrigin: '50% 50%' }, '4가지 도전'); cam.appendChild(small); cam.appendChild(big);
  soft(tl, small, a.s + .1, .6, 10); soft(tl, big, a.s + .3, .8, 18); sfx(a.s + .3, 'stamp', .9);
  // 2) 작게 위로
  const up = a.e + .15;
  tl.to(small, { opacity: 0, duration: .4 }, up);
  tl.to(big, { y: -420, scale: .5, duration: .9, ease: 'power3.inOut' }, up);
  // 3) 카드 4장(조금 작게)
  const defs = [['성경미션', '말씀 · 퀴즈 · 기도 · 암송', '#ffd25a', 'rgba(255,210,90,.16)', 0, 62], ['성경통독', '내 속도로 읽기', '#6fe0b8', 'rgba(111,224,184,.16)', 1.2, 62], ['성경필사', '말씀 따라 쓰기', '#6aa8ff', 'rgba(106,168,255,.16)', 2.5, 62], ['365축복기도', '자녀를 위한 기도', '#ff4fa3', 'rgba(255,79,163,.16)', 4.5, 54]], cards = [], SC = .86;
  defs.forEach(([t, sub, c, bg, d, fs], i) => { const x = 300 + i * 440;
    const e = el('div', '', { position: 'absolute', left: (x - 200) + 'px', top: '330px', width: '400px', height: '420px', borderRadius: '36px', background: bg, border: '5px solid ' + c, boxSizing: 'border-box', textAlign: 'center', boxShadow: '0 0 40px ' + bg, opacity: 0, transformOrigin: '50% 50%' }, '<div style="width:84px;height:84px;display:flex;align-items:center;justify-content:center;padding-top:5px;margin:44px auto 0;border-radius:50%;background:' + c + ';color:#10161c;font:900 52px ' + F + '">' + (i + 1) + '</div><div style="height:80px;line-height:80px;font:900 ' + fs + 'px/80px ' + F + ';color:#fff;margin-top:36px;white-space:nowrap">' + t + '</div><div style="font:600 30px ' + F + ';color:#cfe3f5;margin-top:22px">' + sub + '</div>'); cam.appendChild(e); cards.push(e);
    tl.fromTo(e, { opacity: 0, y: 40, scale: SC - .08 }, { opacity: 1, y: 0, scale: SC, duration: .55, ease: 'back.out(1.6)', immediateRender: false }, t0 + d + .05); sfx(t0 + d + .05, 'ding', .7); });
  cards.forEach((e, q) => tl.to(e, { boxShadow: '0 0 70px ' + e.style.borderColor.replace('rgb(', 'rgba(').replace(')', ', .55)'), y: -8, duration: .6 }, t0 + 6.0 + q * .08));   // 12-09: 노란 빛 일색 → 카드마다 자기 색
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};

BUILDERS.c00_intro_old = (tl, T) => {   // 8단계 이전 오프닝(클로버가 피어남 + 교회 이름, 5.7초) — 기록용
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', CX = 960, CY = 440;
  const VV = new URLSearchParams(location.search).get('v') || 'e';   // e: 앱 로고 색 + 반짝선 또렷(확정, 2026-12-07)
    if (new URLSearchParams(location.search).get('bg') == 'k') S.style.background = '#000';   // 검은 배경 시안
  const clv = cloverEl(cam, CX, CY, 500);
  bloomClover(tl, clv, .4, .5, .9);
  if (VV == 'd' || VV == 'e') clv.root.querySelectorAll('.lf > g > path:first-child').forEach((e, k) => e.setAttribute('fill', ['#EC4899', '#22C55E', '#F97316', '#3B82F6'][k]));   // 앱 로고 색
  if (VV == 'e') clv.root.querySelectorAll('.lf > g > path:nth-child(2)').forEach(e => e.setAttribute('stroke-opacity', '.85'));
  if (VV == 'b') clv.root.style.filter = 'drop-shadow(0 0 16px rgba(255,255,255,.38))';
  tl.fromTo(cam, { rotation: -5, transformOrigin: CX + 'px ' + CY + 'px' }, { rotation: 0, duration: 2.0, ease: 'power2.out', immediateRender: false }, .4);
  const sp = stars(cam, [[560, 190, 1.6], [1380, 170, 1.9], [440, 520, 1.3], [1500, 560, 1.6], [820, 100, 1.1], [1130, 720, 1.2]]);
  sp.forEach(e => { e.style.opacity = 0; });
  sp.forEach((e, i) => { tl.fromTo(e, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1.2, duration: .35, yoyo: true, repeat: 1, immediateRender: false }, 2.8 + i * .13); });
  const name = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '740px', textAlign: 'center', font: '900 104px ' + F, letterSpacing: '6px', color: '#fff', opacity: 0, textShadow: '0 0 30px rgba(111,224,184,.5)' }, '<span id="c00nm">잠실새내교회</span>');
  const bar = el('div', '', { position: 'absolute', left: '0px', top: '872px', width: '640px', height: '16px', borderRadius: '0px', background: CB.pk, transformOrigin: 'center', opacity: 0 }); cam.appendChild(name); cam.appendChild(bar);
  { const r = document.getElementById('c00nm').getBoundingClientRect(); bar.style.left = (r.left + 3) + 'px'; bar.style.width = (r.width - 6) + 'px'; }
  tl.fromTo(name, { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: .8, ease: 'power3.out', immediateRender: false }, 3.6);
  tl.fromTo(bar, { opacity: 0, scaleX: 0 }, { opacity: 1, scaleX: 1, duration: .6, ease: 'power2.out', immediateRender: false }, 4.1);
  if (TX1) {   // 이음 ①: 클로버가 빛 점으로 줄어들어 01 얼굴 자리(500,540)로 날아감
    const t0 = T.total - 1.2, dot = txDot(S, CX, CY);
    tl.to([name, bar], { opacity: 0, y: -24, duration: .4 }, t0);
    tl.to(clv.root, { scale: .05, opacity: 0, duration: .6, ease: 'power3.in', transformOrigin: '50% 50%' }, t0 + .1);
    tl.fromTo(dot, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .25, immediateRender: false }, t0 + .5);
    tl.to(dot, { x: 500 - CX, y: 540 - CY, duration: .55, ease: 'power2.inOut' }, t0 + .6); sfx(t0 + .5, 'whoosh', .5);
  } else tl.to(cam, { opacity: 0, duration: .4 }, T.total - .4);
};


// 02 화두(새 스토리 시안, 2026-12-07): 「성경을, 왜 읽어야 할까요?」 — 거의 검정 배경에 큰 질문 하나, 이어서 책이 떠오름
BUILDERS.c02q = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', q = LN('w02q_01');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const Q = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '300px', textAlign: 'center', font: '800 124px ' + F, color: '#fff', whiteSpace: 'nowrap', opacity: 0 }, '성경을, ' + pkT('왜') + ' 읽어야 할까요?'); cam.appendChild(Q);
  if (TX1) { gsap.set([bl, ct], { opacity: 1 }); const ln = txLine(S, 960, 374, 1300); gsap.set(ln, { opacity: 1 }); txUnfold(tl, Q, q.s - .35); tl.to(ln, { opacity: 0, scaleX: 1.08, duration: .18 }, q.s - .35); sfx(q.s - .35, 'whoosh', .4); }   // 이음 ②: 빛 줄이 질문으로 펼쳐짐
  else soft(tl, Q, q.s, 1.0, 16);
  const BK = new URLSearchParams(location.search).get('bk') || 'c';   // 책 아이콘: a 닫힌 성경 배지 · b 선 아이콘 · c 펼친 책 + 빛 + 색 탭
  const ICON = {
    a: '<svg viewBox="0 0 320 320" width="320" height="320"><circle cx="160" cy="160" r="150" fill="#0f1822" stroke="#22c55e" stroke-width="8"/>'
      + '<rect x="96" y="62" width="142" height="198" rx="12" fill="#1d4ed8"/><rect x="82" y="54" width="142" height="198" rx="12" fill="#3b82f6"/><rect x="82" y="54" width="22" height="198" rx="10" fill="#2563eb"/>'
      + '<rect x="146" y="92" width="14" height="76" rx="3" fill="#ffd95a"/><rect x="124" y="114" width="58" height="14" rx="3" fill="#ffd95a"/><rect x="108" y="206" width="94" height="8" rx="4" fill="#bfdbfe"/><path d="M190 252L190 292L204 280L218 292L218 252Z" fill="#ff4fa3"/></svg>',
    b: '<svg viewBox="0 0 320 320" width="320" height="320"><circle cx="160" cy="160" r="150" fill="none" stroke="#ff4fa3" stroke-width="8"/>'
      + '<g fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"><path d="M160 108C130 86 92 84 62 96L62 220C92 208 130 210 160 232Z"/><path d="M160 108C190 86 228 84 258 96L258 220C228 208 190 210 160 232Z"/><path d="M92 128C108 126 124 128 138 134"/><path d="M92 158C108 156 124 158 138 164"/><path d="M182 134C196 128 212 126 228 128"/><path d="M182 164C196 158 212 156 228 158"/></g>'
      + '<path d="M222 96L222 152L234 142L246 152L246 92Z" fill="#ff4fa3"/></svg>',
    c: '<svg viewBox="0 0 400 320" width="400" height="320"><g stroke="#ffd95a" stroke-width="9" stroke-linecap="round"><path d="M200 70L200 22"/><path d="M146 84L120 46"/><path d="M254 84L280 46"/><path d="M104 112L68 94"/><path d="M296 112L332 94"/></g>'
      + '<path d="M200 136C158 108 90 108 42 128L42 262C90 242 158 242 200 272Z" fill="#f6f0e2"/><path d="M200 136C242 108 310 108 358 128L358 262C310 242 242 242 200 272Z" fill="#fffaf0"/><path d="M200 136L200 272" stroke="#d8cdb3" stroke-width="4"/>'
      + '<rect x="28" y="140" width="14" height="30" rx="4" fill="#ec4899"/><rect x="28" y="176" width="14" height="30" rx="4" fill="#22c55e"/><rect x="28" y="212" width="14" height="30" rx="4" fill="#f97316"/><rect x="358" y="140" width="14" height="30" rx="4" fill="#3b82f6"/>'
      + '<g stroke="#d9cfba" stroke-width="6" stroke-linecap="round"><path d="M70 160C100 152 134 154 170 168"/><path d="M70 190C100 182 134 184 170 198"/><path d="M230 168C266 154 300 152 330 160"/><path d="M230 198C266 184 300 182 330 190"/></g></svg>'
  };
  const bw = BK == 'c' ? 400 : 320, bk = el('div', '', { position: 'absolute', left: (960 - bw / 2) + 'px', top: '520px', width: bw + 'px', height: '320px', opacity: 0 }, ICON[BK]); cam.appendChild(bk);
  tl.fromTo(bk, { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 1.0, ease: 'power2.out', immediateRender: false }, q.e + .5);
  sfx(0, 'swell', .6); sfx(q.e + .5, 'page', 1);   // 효과음
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  if (TX1) {   // 이음 ③: 책이 위아래로 접혀 빛 줄 → 03 봉투가 그 줄에서 펼쳐짐(가운데 680)
    const t0 = T.total - 1.1, ln = txLine(S, 960, 680, 420);
    tl.to(Q, { opacity: 0, y: -20, duration: .4 }, t0); tl.to(bk, { scaleY: .03, duration: .4, ease: 'power2.in', transformOrigin: '50% 50%' }, t0 + .1); tl.to(bk, { opacity: 0, duration: .08 }, t0 + .48);
    tl.fromTo(ln, { opacity: 0, scaleX: .7 }, { opacity: 1, scaleX: 1, duration: .2, immediateRender: false }, t0 + .42); sfx(t0 + .1, 'page', .7);
  } else { const blk = el('div', '', { position: 'absolute', inset: 0, background: '#000', opacity: 0, zIndex: 100 }); S.appendChild(blk); tl.to(blk, { opacity: 1, duration: .6 }, T.total - .6); }
};


// 03 만남(새 스토리 시안): 성경은 하나님이 보내신 편지 → 읽는 순간 대화가 시작됨
BUILDERS.c03q = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w03q_01'), b = LN('w03q_02');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const mk = (txt, top) => { const e = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: top + 'px', textAlign: 'center', font: '800 100px ' + F, color: '#fff', whiteSpace: 'nowrap', opacity: 0 }, txt); cam.appendChild(e); return e; };
  const A1 = mk(pkT('편지') + '입니다', 230), A2 = mk('성경은, 하나님이 우리에게 보내신', 120);
  A2.style.font = '700 70px ' + F; A2.style.color = '#cfe3f5'; A2.style.top = '170px'; A1.style.font = '800 130px ' + F; A1.style.top = '250px';
  const B1 = mk('읽는 순간, ' + pkT('대화') + '가 시작됩니다', 240);
  soft(tl, A2, a.s, .8, 12); soft(tl, A1, a.s + .9, .9, 14);
  tl.to([A1, A2], { opacity: 0, y: -20, duration: .5 }, b.s - .2); soft(tl, B1, b.s + .1, .9, 14);
  // 편지 봉투 (인포그래픽)
  const ev = el('div', '', { position: 'absolute', left: '750px', top: '520px', width: '420px', height: '300px', opacity: 0 }); cam.appendChild(ev);
  const layer = (css, html) => { const d = el('div', '', Object.assign({ position: 'absolute' }, css), html); ev.appendChild(d); return d; };
  const back = layer({ left: 0, top: '40px', width: '420px', height: '260px', borderRadius: '10px', background: '#e2d6bb', zIndex: 1 });
  const flapOpen = layer({ left: 0, top: '40px', width: '420px', height: '150px', zIndex: 2, transformOrigin: '50% 0%' }, '<svg viewBox="0 0 420 150" width="420" height="150"><path d="M0 0L420 0L210 150Z" fill="#cdbf9f"/></svg>');
  gsap.set(flapOpen, { scaleY: -1, opacity: 0 });
  const letter = layer({ left: '40px', top: '70px', width: '340px', height: '230px', borderRadius: '8px', background: '#fff', zIndex: 3, boxShadow: '0 6px 18px rgba(0,0,0,.3)' },
    '<svg viewBox="0 0 340 230" width="340" height="230"><g stroke-width="8" stroke-linecap="round"><path d="M40 62L200 62" stroke="#ec4899"/><path d="M40 96L300 96" stroke="#22c55e"/><path d="M40 130L270 130" stroke="#f97316"/><path d="M40 164L230 164" stroke="#3b82f6"/></g><path d="M276 46C276 36 264 32 258 40C252 32 240 36 240 46C240 56 258 68 258 68C258 68 276 56 276 46Z" fill="#ff4fa3"/></svg>');
  const front = layer({ left: 0, top: '40px', width: '420px', height: '260px', zIndex: 4 }, '<svg viewBox="0 0 420 260" width="420" height="260" style="filter:drop-shadow(0 8px 14px rgba(0,0,0,.35))"><path d="M0 18Q0 0 18 0L18 0L210 120L402 0Q420 0 420 18L420 242Q420 260 402 260L18 260Q0 260 0 242Z" fill="#fffaf0"/><path d="M0 242L190 132" stroke="#e8dcc0" stroke-width="3"/><path d="M420 242L230 132" stroke="#e8dcc0" stroke-width="3"/></svg>');
  const flapClosed = layer({ left: 0, top: '40px', width: '420px', height: '150px', zIndex: 5, transformOrigin: '50% 0%' }, '<svg viewBox="0 0 420 150" width="420" height="150"><path d="M0 0L420 0L210 150Z" fill="#f6f0e2" stroke="#e8dcc0" stroke-width="3"/></svg>');
  if (TX1) { gsap.set([bl, ct], { opacity: 1 }); const ln0 = txLine(S, 960, 680, 420); gsap.set(ln0, { opacity: 1 }); txUnfold(tl, ev, .2); tl.to(ln0, { opacity: 0, scaleX: 1.08, duration: .18 }, .2); sfx(.2, 'whoosh', .4); }   // 이음 ③: 빛 줄이 봉투로 펼쳐짐
  else tl.fromTo(ev, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1.0, ease: 'power2.out', immediateRender: false }, a.s + 1.6);
  const to = a.e + .2;   // 편지가 열림
  tl.to(flapClosed, { scaleY: -1, duration: .5, ease: 'power2.inOut' }, to); tl.set(flapClosed, { opacity: 0 }, to + .26); tl.set(flapOpen, { opacity: 1 }, to + .26);
  tl.fromTo(letter, { y: 0 }, { y: -170, duration: .9, ease: 'power2.out', immediateRender: false }, to + .35);
  // 대화 말풍선
  const bub = (x, y, col, tail) => { const d = el('div', '', { position: 'absolute', left: x + 'px', top: y + 'px', width: '210px', height: '120px', opacity: 0 }, '<svg viewBox="0 0 210 120" width="210" height="120"><rect x="0" y="0" width="210" height="96" rx="42" fill="' + col + '"/><path d="' + tail + '" fill="' + col + '"/><g fill="#fff"><circle cx="70" cy="48" r="9"/><circle cx="105" cy="48" r="9"/><circle cx="140" cy="48" r="9"/></g></svg>'); cam.appendChild(d); return d; };
  const bl1 = bub(470, 560, '#ec4899', 'M40 90L30 118L72 92Z'), br1 = bub(1240, 640, '#22c55e', 'M170 90L180 118L138 92Z');
  tl.fromTo(bl1, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(2)', immediateRender: false, transformOrigin: '20% 90%' }, b.s + .8);
  tl.fromTo(br1, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(2)', immediateRender: false, transformOrigin: '80% 90%' }, b.s + 1.6);
  sfx(0, 'swell', .5); sfx(a.s + 1.6, 'whoosh', .5); sfx(to, 'page', 1); sfx(to + .35, 'whoosh', .5); sfx(b.s + .8, 'ding', .4); sfx(b.s + 1.6, 'ding', .4);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  if (TX1) {   // 이음 ④: 봉투가 접혀 빛 줄 → 아래로 내려가 길어지며 04 의 길(가운데 849)이 됨
    const t0 = T.total - 1.4, ln = txLine(S, 960, 684, 420);
    tl.to([B1, bl1, br1], { opacity: 0, duration: .4 }, t0); tl.to(ev, { scaleY: .03, duration: .4, ease: 'power2.in', transformOrigin: '50% 50%' }, t0 + .1); tl.to(ev, { opacity: 0, duration: .08 }, t0 + .48);
    tl.fromTo(ln, { opacity: 0, scaleX: .7 }, { opacity: 1, scaleX: 1, duration: .2, immediateRender: false }, t0 + .42);
    tl.to(ln, { left: 240, width: 1440, top: 849 - 6, duration: .8, ease: 'power2.inOut' }, t0 + .55); sfx(t0 + .45, 'whoosh', .5);
  } else { const blk = el('div', '', { position: 'absolute', inset: 0, background: '#000', opacity: 0, zIndex: 100 }); S.appendChild(blk); tl.to(blk, { opacity: 1, duration: .6 }, T.total - .6); }
};


// 04 길(새 스토리 시안): 말씀은 오늘 하루를 걸어갈 길을 밝혀 줌 — 등불이 하나씩 켜지고 「나」가 한 걸음씩 걸어감, 시 119:105
BUILDERS.c04q = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w04q_01'), b = LN('w04q_02');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const mk = (txt, top, css) => { const e = el('div', '', Object.assign({ position: 'absolute', left: 0, width: '1920px', top: top + 'px', textAlign: 'center', whiteSpace: 'nowrap', opacity: 0 }, css), txt); cam.appendChild(e); return e; };
  const A1 = mk('말씀은, 오늘 하루를 걸어갈', 150, { font: '700 70px ' + F, color: '#cfe3f5' }), A2 = mk(pkT('길') + '을 밝혀 줍니다', 235, { font: '800 128px ' + F, color: '#fff' });
  const GOLD = '#ffd95a', gT = t => '<span style="color:' + GOLD + '">' + t + '</span>';
  const B1 = mk('주의 말씀은 내 발에 ' + gT('등') + '이요', 170, { font: '800 100px ' + F, color: '#fff' }), B2 = mk('내 길에 ' + gT('빛') + '이니이다', 300, { font: '800 100px ' + F, color: '#fff' }), B3 = mk('시편 119:105', 440, { font: '600 40px ' + F, color: '#9fb2c8' });
  soft(tl, A1, a.s, .8, 12); soft(tl, A2, a.s + .8, .9, 14);
  tl.to([A1, A2], { opacity: 0, y: -20, duration: .5 }, b.s - .2); soft(tl, B1, b.s + .1, .8, 14); soft(tl, B2, b.s + .9, .8, 14); soft(tl, B3, b.s + 2.2, .8, 10);
  // 길: 디딤돌 다섯 + 등불 다섯
  const XS = [360, 660, 960, 1260, 1560], GY = 800, lamps = [], cones = [];
  const _MVR = (T.total - 3.4) / 10.8;   // 10단계(혜리 음성, 1막 4번 장면 14.6 → 11.1초): 걸음 시각을 장면 길이에 비례해 줄임(예전 고정 값은 이음 뒤로 밀림)
  const MV = [3.0, 5.6, 8.2, 10.8].map(v => v * _MVR), LT = i => i == 0 ? a.s + .7 : MV[i - 1] + .4;   // 12-08: 불이 하나씩 켜지고 「나」가 바로 뒤따라 도착(불이 먼저 · 사람이 뒤에서)
  const road = el('div', '', { position: 'absolute', left: '240px', top: (GY + 44) + 'px', width: '1440px', height: '10px', borderRadius: '5px', background: '#1e2a38' }); cam.appendChild(road);
  const STN = [], LPS = [];
  XS.forEach((x, i) => {
    const st = el('div', '', { position: 'absolute', left: (x - 40) + 'px', top: (GY - 8) + 'px', width: '80px', height: '80px', borderRadius: '50%', background: '#1b2533', border: '5px solid #2c3a4d', boxSizing: 'border-box' }); cam.appendChild(st);
    const cone = el('div', '', { position: 'absolute', left: (x - 110) + 'px', top: (GY - 170) + 'px', width: '220px', height: '190px', opacity: 0 }, '<svg viewBox="0 0 220 190" width="220" height="190"><path d="M92 0L128 0L220 190L0 190Z" fill="rgba(255,217,90,.16)"/></svg>'); cam.appendChild(cone); cones.push(cone);
    const lp = el('div', '', { position: 'absolute', left: (x - 34) + 'px', top: (GY - 236) + 'px', width: '68px', height: '90px' }, '<svg viewBox="0 0 68 90" width="68" height="90"><path d="M34 0L34 12" stroke="#4a5a70" stroke-width="6" stroke-linecap="round"/><rect x="14" y="12" width="40" height="10" rx="4" fill="#4a5a70"/><path d="M18 22L50 22L58 62Q58 70 50 70L18 70Q10 70 10 62Z" fill="#2b3748" class="gl"/><rect x="22" y="70" width="24" height="10" rx="3" fill="#4a5a70"/></svg>'); cam.appendChild(lp); lamps.push(lp);
    const t = LT(i); STN.push(st); LPS.push(lp);
    tl.to(lp.querySelector('.gl'), { attr: { fill: GOLD }, duration: .3 }, t); tl.fromTo(cone, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, t);
  });
  if (TX1) {   // 이음 ④ + 04 등장 수정(12-09 사용자: 말이 나온 뒤에 길 · 등불): 처음엔 빛 줄만, 말이 시작되면 길 · 디딤돌 · 등불이 차례로
    gsap.set([bl, ct], { opacity: 1 }); const ln0 = txLine(S, 960, 849, 1440); gsap.set(ln0, { opacity: 1 }); gsap.set([road, ...STN, ...LPS], { opacity: 0 });
    tl.to(road, { opacity: 1, duration: .3 }, a.s - .1); tl.to(ln0, { opacity: 0, duration: .5 }, a.s);
    STN.forEach((e, i) => { tl.fromTo(e, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .35, ease: 'back.out(2)', immediateRender: false }, a.s + i * .1); sfx(a.s + i * .1, 'tick', .6); });
    LPS.forEach((e, i) => tl.fromTo(e, { opacity: 0, y: -30 }, { opacity: 1, y: 0, duration: .4, ease: 'power2.out', immediateRender: false }, a.s + .25 + i * .1));
  }
  // 「나」가 한 걸음씩
  const R = 58, me = el('div', '', { position: 'absolute', left: (XS[0] - R) + 'px', top: (GY - 8 - 2 * R + 6) + 'px', width: 2 * R + 'px', height: 2 * R + 'px', borderRadius: '50%', overflow: 'hidden', border: '6px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', opacity: 0 }, '<img src="assets/나.png" style="width:100%;height:100%;display:block">'); cam.appendChild(me);
  tl.fromTo(me, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(1.7)', immediateRender: false }, a.s + .4);
  // 「나」는 이야기 전체(음성 끝까지)에 걸쳐 천천히 한 칸씩 걸어감
  XS.slice(1).forEach((x, i) => { tl.to(me, { x: x - XS[0], duration: 1.5, ease: 'power1.inOut' }, MV[i]); sfx(MV[i] + 1.5, 'stamp', .3); });
  // 12-08 강화안 시안(주소 &v4=a|b|c, 없으면 지금 모습): a 빛이 이어진 길 · b 내 등불 · c 하루의 길
  const V4 = new URLSearchParams(location.search).get('v4') || 'a';   // 기본 a(12-08 승인), 옛 모습은 &v4=x
  if (V4 == 'a') {   // 걸어온 길이 금빛으로 이어지고 지나온 디딤돌이 켜짐 + 등불 둘레에 빛무리
    XS.forEach((x, i) => { const hl = el('div', '', { position: 'absolute', left: (x - 190) + 'px', top: (GY - 330) + 'px', width: '380px', height: '380px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,217,90,.30) 0%, rgba(255,217,90,0) 68%)', opacity: 0 }); cam.appendChild(hl); tl.fromTo(hl, { opacity: 0 }, { opacity: 1, duration: .6, immediateRender: false }, LT(i));
      const ring = el('div', '', { position: 'absolute', left: (x - 40) + 'px', top: (GY - 8) + 'px', width: '80px', height: '80px', borderRadius: '50%', border: '5px solid ' + GOLD, boxSizing: 'border-box', background: 'rgba(255,217,90,.35)', boxShadow: '0 0 30px rgba(255,217,90,.8)', opacity: 0 }); cam.appendChild(ring); tl.fromTo(ring, { opacity: 0 }, { opacity: 1, duration: .4, immediateRender: false }, i == 0 ? a.s + .9 : MV[i - 1] + 1.3);
      if (i < 4) { const seg = el('div', '', { position: 'absolute', left: (x + 40) + 'px', top: (GY + 28) + 'px', width: (XS[i + 1] - x - 80) + 'px', height: '14px', borderRadius: '7px', background: 'linear-gradient(90deg,' + GOLD + ',#fff3b0)', boxShadow: '0 0 26px rgba(255,217,90,.9)', transformOrigin: '0 50%', opacity: 0 }); cam.appendChild(seg); tl.fromTo(seg, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'power1.inOut', immediateRender: false }, MV[i] + .1); } });
  } else if (V4 == 'b') {   // 「나」가 등불을 들고 걷고, 내 둘레만 환하게 따라다님
    const glow = el('div', '', { position: 'absolute', left: (XS[0] - 330) + 'px', top: (GY - 380) + 'px', width: '660px', height: '660px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,217,90,.42) 0%, rgba(255,217,90,.12) 45%, rgba(255,217,90,0) 70%)', opacity: 0 }); cam.appendChild(glow);
    const lan = el('div', '', { position: 'absolute', left: (XS[0] + 52) + 'px', top: (GY - 108) + 'px', width: '56px', height: '84px', opacity: 0 }, '<svg viewBox="0 0 56 84" width="56" height="84"><path d="M28 0L28 10" stroke="#8a97ab" stroke-width="5" stroke-linecap="round"/><rect x="12" y="10" width="32" height="8" rx="3" fill="#8a97ab"/><path d="M14 18L42 18L48 60L8 60Z" fill="#ffd95a" opacity=".95"/><rect x="10" y="60" width="36" height="9" rx="3" fill="#8a97ab"/><circle cx="28" cy="40" r="12" fill="#fff6c8"/></svg>'); cam.appendChild(lan);
    tl.fromTo([glow, lan], { opacity: 0 }, { opacity: 1, duration: .6, immediateRender: false }, a.s + .5);
    XS.slice(1).forEach((x, i) => tl.to([glow, lan], { x: x - XS[0], duration: 1.5, ease: 'power1.inOut' }, MV[i]));
    const sh = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', background: 'radial-gradient(ellipse at 50% 70%, rgba(0,0,0,0) 40%, rgba(0,0,0,.35) 100%)', pointerEvents: 'none' }); cam.appendChild(sh);
  } else if (V4 == 'c') {   // 「오늘 하루」 — 디딤돌마다 아침 · 낮 · 오후 · 저녁 · 밤, 지나온 칸은 금빛으로
    ['아침', '낮', '오후', '저녁', '밤'].forEach((n, i) => { const lb = el('div', '', { position: 'absolute', left: (XS[i] - 100) + 'px', top: (GY + 72) + 'px', width: '200px', textAlign: 'center', font: '800 42px ' + F, color: '#4a5a70' }, n); cam.appendChild(lb);
      tl.to(lb, { color: GOLD, textShadow: '0 0 20px rgba(255,217,90,.8)', duration: .4 }, i == 0 ? a.s + .9 : MV[i - 1] + 1.3); });
    const day = el('div', '', { position: 'absolute', left: (XS[0] - 40) + 'px', top: (GY + 134) + 'px', width: (XS[4] - XS[0] + 80) + 'px', height: '10px', borderRadius: '5px', background: 'linear-gradient(90deg,#ffd95a,#ff9d4f,#7a6bd8,#27305a)', opacity: .85 }); cam.appendChild(day);
    const cap = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: (GY + 148) + 'px', textAlign: 'center', font: '700 38px ' + F, color: '#cfe3f5', opacity: 0 }, '오늘 하루, 말씀이 밝혀 주는 길'); cam.appendChild(cap); tl.to(cap, { opacity: 1, duration: .8 }, MV[3] + 1.2);
  }
  sfx(0, 'swell', .5); XS.forEach((x, i) => sfx(LT(i), 'ding', .3)); sfx(b.s + .1, 'whoosh', .4);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  if (TX1) {   // 이음 ⑤: 길 끝의 「나」만 남아 05a 얼굴 자리(960,400 r130)로 커지며 이동
    const t0 = T.total - 1.3, k = 1 + .03 * t0 / T.total, f = txFace(S, '나', 960 + 600 * k, 540 + 200 * k, 58 * k, 6);
    tl.set(f, { opacity: 1 }, t0); tl.set(me, { opacity: 0 }, t0); tl.to(cam, { opacity: 0, duration: .5 }, t0 + .05);
    tl.to(f, { left: 960 - 130, top: 400 - 130, width: 260, height: 260, duration: 1.0, ease: 'power2.inOut' }, t0 + .2); sfx(t0 + .2, 'whoosh', .5);
  } else { const blk = el('div', '', { position: 'absolute', inset: 0, background: '#000', opacity: 0, zIndex: 100 }); S.appendChild(blk); tl.to(blk, { opacity: 1, duration: .6 }, T.total - .6); }
};


// 05 현실(새 스토리 시안): 마음처럼 쉽지 않죠 — 일요일엔 들었는데 월요일엔 흐려지고, 작심삼일
// 4단계 07a~c 단조로움 개선(시안 v7): 진행 표시 + 장면 색 (말씀 노랑 · 팀 청록 · 도전 분홍). 기본 켬(12-08 승인), 옛 모습은 &v7=0
const V7 = new URLSearchParams(location.search).get('v7') != '0', V7C = ['#ffd25a', '#6fe0b8', '#ff4fa3'];
const stepTag = (S, k, tl, t0, prev) => { if (!V7) return null; const F = 'Pretendard, sans-serif', names = ['말씀', '팀', '도전'], st = prev == null ? k : prev, it = [];
  const w = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '118px', display: 'flex', justifyContent: 'center', gap: '44px', font: '800 46px ' + F, opacity: prev == null ? 0 : 1, zIndex: 5 });
  names.forEach((n, i) => { const e = el('span', '', { position: 'relative', color: i == st ? V7C[i] : '#8c99ab', textShadow: 'none' }, '<span class="d1" style="position:absolute;left:0;opacity:' + (i == st ? 1 : 0) + '">●</span><span class="d0" style="opacity:' + (i == st ? 0 : 1) + '">○</span> ' + n); w.appendChild(e); it.push(e); });
  S.appendChild(w);
  if (prev == null) tl.to(w, { opacity: 1, duration: .6 }, t0);
  else if (prev != k) { const sw = (i, on) => { tl.to(it[i], { color: on ? V7C[i] : '#8c99ab', duration: .45 }, t0); tl.to(it[i].querySelector('.d1'), { opacity: on ? 1 : 0, duration: .45 }, t0); tl.to(it[i].querySelector('.d0'), { opacity: on ? 0 : 1, duration: .45 }, t0); }; sw(prev, false); sw(k, true); }
  return w; };

// 4단계: 옛 03_함께읽는이유 앞부분(일요일/월요일 카드) + 글자 두 줄 → 05 앞 새 조각 (사용자 2026-12-08)
BUILDERS.c05m = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w03_01');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const circ = (img, cx, cy, r, bd) => el('div', '', { position: 'absolute', left: (cx - r) + 'px', top: (cy - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: (bd || 6) + 'px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 18px 40px rgba(0,0,0,.45)', opacity: 0 }, '<img src="assets/' + img + '.png" style="width:100%;height:100%;display:block">');
  const day = (txt, x, col, bg) => el('div', '', { position: 'absolute', left: (x - 190) + 'px', top: '250px', width: '380px', height: '300px', borderRadius: '32px', background: bg, border: '4px solid ' + col, boxSizing: 'border-box', textAlign: 'center', opacity: 0 }, '<div style="font:800 96px ' + F + ';color:' + col + ';margin-top:60px">' + txt + '</div><div style="font:700 40px ' + F + ';color:#e8eef5;margin-top:14px">' + (txt == '주일' ? '말씀을 듣고' : '아침에도 기억?') + '</div>');
  const d1 = day('주일', 440, '#ffd25a', 'rgba(255,210,90,.14)'), d2 = day('월요일', 1480, '#9fb8d4', 'rgba(150,180,210,.10)'); cam.appendChild(d1); cam.appendChild(d2);
  const me = circ('나_졸음', 960, 400, 130); cam.appendChild(me);
  soft(tl, d1, a.s + .1, .7, 14);
  if (TX1) { gsap.set([bl, ct], { opacity: 1 }); gsap.set(me, { opacity: 1 }); const m0 = circ('나', 960, 400, 130); cam.appendChild(m0); gsap.set(m0, { opacity: 1 }); tl.to(m0, { opacity: 0, duration: .7 }, a.s + .2); }   // 이음 ⑤: 「나」 얼굴에서 졸린 얼굴로
  else tl.fromTo(me, { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .6, immediateRender: false }, a.s + .1);
  soft(tl, d2, a.s + 1.75, .7, 14); sfx(a.s + 1.75, 'tick', .8);
  const q = el('div', '', { position: 'absolute', left: '1590px', top: '220px', font: '900 120px ' + F, color: '#ff4fa3', opacity: 0 }, '?'); cam.appendChild(q); soft(tl, q, a.s + 2.7, .5, 10);
  const B1 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '640px', textAlign: 'center', font: '800 120px ' + F, color: '#fff', whiteSpace: 'nowrap', opacity: 0 }, '주일 말씀');   // 12-12 사용자 확정: 키워드 두 줄
  const B2 = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '790px', textAlign: 'center', font: '800 120px ' + F, color: '#fff', whiteSpace: 'nowrap', opacity: 0 }, '월요일 아침, ' + pkT('기억') + '?');
  cam.appendChild(B1); cam.appendChild(B2); soft(tl, B1, a.s + .1, .8, 12); soft(tl, B2, a.s + 1.0, .9, 14);
  sfx(0, 'swell', .5);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  if (TX1) {   // 이음 ⑥: 졸린 「나」만 남아 왼쪽으로 옮겨 가며 커져 05b 의 「나」(480,540 r200)가 됨
    const t0 = T.total - 1.3, k = 1 + .03 * t0 / T.total, f = txFace(S, '나_졸음', 960, 540 - 140 * k, 130 * k, 6);
    tl.set(f, { opacity: 1 }, t0); tl.set(me, { opacity: 0 }, t0); tl.to(cam, { opacity: 0, duration: .5 }, t0 + .05);
    tl.to(f, { left: 480 - 200, top: 540 - 200, width: 400, height: 400, borderWidth: 8, duration: 1.0, ease: 'power2.inOut' }, t0 + .2); sfx(t0 + .2, 'whoosh', .5);
  } else { const blk = el('div', '', { position: 'absolute', inset: 0, background: '#000', opacity: 0, zIndex: 100 }); S.appendChild(blk); tl.to(blk, { opacity: 1, duration: .6 }, T.total - .6); }
};

BUILDERS.c05q = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w05q_01'), OLD5 = new URLSearchParams(location.search).get('c5') == 'old', b = OLD5 ? LN('w03_01') : null, c = LN('w05_01'), CX = 1345;
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const R = 200, me = el('div', '', { position: 'absolute', left: (480 - R) + 'px', top: (540 - R) + 'px', width: 2 * R + 'px', height: 2 * R + 'px', borderRadius: '50%', overflow: 'hidden', border: '8px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 22px 50px rgba(0,0,0,.45)', opacity: 0 }, '<img src="assets/나_졸음.png" style="width:100%;height:100%;display:block">'); cam.appendChild(me);
  if (TX1) gsap.set([me, bl, ct], { opacity: 1 });   // 이음 ⑥: 앞 장면에서 온 「나」가 처음부터 있음
  else tl.fromTo(me, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .8, ease: 'back.out(1.7)', immediateRender: false }, a.s - .5);
  const mk = (txt, top, css) => { const e = el('div', '', Object.assign({ position: 'absolute', left: (CX - 600) + 'px', width: '1200px', top: top + 'px', textAlign: 'center', whiteSpace: 'nowrap', opacity: 0 }, css), txt); cam.appendChild(e); return e; };
  const A1 = mk('그런데, 마음처럼', 250, { font: '800 96px ' + F, color: '#fff' }), A2 = mk(pkT('쉽지 않죠'), 370, { font: '800 120px ' + F, color: '#fff' });
  const B1 = mk('일요일에 들은 말씀,', 230, { font: '700 76px ' + F, color: '#cfe3f5' }), B2 = mk('월요일 아침에도 ' + pkT('기억') + '하고 계신가요?', 330, { font: '800 64px ' + F, color: '#fff' });
  const C1 = mk(pkT('작심삼일') + ',', 230, { font: '800 120px ' + F, color: '#fff' }), C2 = mk('세 번쯤 해 보셨죠?', 380, { font: '700 76px ' + F, color: '#cfe3f5' });
  soft(tl, A1, a.s, .8, 12); soft(tl, A2, a.s + .7, .9, 14);
  // 05 통일(2026-12-07): 「기억(월요일)」 빼고 「작심삼일」 하나로. 옛 모습은 &c5=old
  if (OLD5) { tl.to([A1, A2], { opacity: 0, y: -20, duration: .5 }, b.s - .2); soft(tl, B1, b.s + .1, .8, 12); soft(tl, B2, b.s + 1.0, .9, 14); }
  tl.to(OLD5 ? [B1, B2] : [A1, A2], { opacity: 0, y: -20, duration: .5 }, c.s - .2); soft(tl, C1, c.s + .1, .8, 14); soft(tl, C2, c.s + .9, .8, 12);
  // 이번 주 칸 (일 ~ 토)
  const DAYS = ['일', '월', '화', '수', '목', '금', '토'], XS = DAYS.map((_, i) => 940 + i * 135), YC = 700, circ = [];
  DAYS.forEach((d, i) => {
    const e = el('div', '', { position: 'absolute', left: (XS[i] - 50) + 'px', top: (YC - 50) + 'px', width: '100px', height: '100px', borderRadius: '50%', border: '5px solid #2c3a4d', boxSizing: 'border-box', background: '#121a24', opacity: 0, textAlign: 'center' }, '<div style="font:700 34px/90px ' + F + ';color:#7e90a8" class="dl">' + d + '</div>'); cam.appendChild(e); circ.push(e);
  });
  tl.fromTo(circ, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .5, stagger: .08, immediateRender: false }, a.s + 1.4);
  const lit = (i, t, col) => { tl.to(circ[i], { backgroundColor: col, borderColor: col, duration: .35 }, t); tl.to(circ[i].querySelector('.dl'), { color: '#fff', duration: .35 }, t); tl.fromTo(circ[i], { scale: 1 }, { scale: 1.12, duration: .22, yoyo: true, repeat: 1 }, t); };
  if (OLD5) { lit(0, b.s + 1.6, '#22c55e'); tl.to(circ[1], { borderStyle: 'dashed', borderColor: '#ff4fa3', duration: .4 }, b.s + 2.6); } else lit(0, c.s + .4, '#22c55e');
  lit(1, c.s + .9, '#22c55e'); lit(2, c.s + 1.4, '#22c55e');
  tl.to(circ.slice(3), { opacity: .25, duration: .8 }, c.s + 1.4);   // 12-17 혜리: 목소리가 짧아 「3일째 멈춤」이 이음 전에 충분히 보이도록 .5초 당김
  const stop = el('div', '', { position: 'absolute', left: (XS[3] - 90) + 'px', width: '300px', top: (YC + 70) + 'px', textAlign: 'center', font: '800 44px ' + F, color: '#ff4fa3', opacity: 0 }, '3일째 멈춤'); cam.appendChild(stop);
  tl.fromTo(stop, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .6, immediateRender: false }, c.s + 1.5);
  DAYS.forEach((d, i) => sfx(a.s + 1.4 + i * .08, 'tick', 1)); [OLD5 ? b.s + 1.6 : c.s + .4, c.s + .9, c.s + 1.4].forEach(t => sfx(t, 'stamp', .35)); sfx(c.s + 1.5, 'stamp', .5);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  if (TX1) {   // 이음 ⑦: 「나」만 남아 가운데로 와서 06 의 「나」(960,470 r150)가 됨
    const t0 = T.total - 1.3, k = 1 + .03 * t0 / T.total, f = txFace(S, '나_졸음', 960 - 480 * k, 540, 200 * k, 8);
    tl.set(f, { opacity: 1 }, t0); tl.set(me, { opacity: 0 }, t0); tl.to(cam, { opacity: 0, duration: .5 }, t0 + .05);
    tl.to(f, { left: 960 - 150, top: 470 - 150, width: 300, height: 300, borderWidth: 6, duration: 1.0, ease: 'power2.inOut' }, t0 + .2); sfx(t0 + .2, 'whoosh', .5);
  } else { const blk = el('div', '', { position: 'absolute', inset: 0, background: '#000', opacity: 0, zIndex: 100 }); S.appendChild(blk); tl.to(blk, { opacity: 1, duration: .6 }, T.total - .6); }
};


// 06 함께(새 스토리 시안): 괜찮아요, 우리 모두 그랬어요 → 혼자서는 잊혀도 함께라면 이어집니다 → 그래서 세 가지를 준비했습니다
BUILDERS.c06q = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w05_02'), b = LN('w03_02'), c = LN('w06q_03');
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const mk = (txt, top, css) => { const e = el('div', '', Object.assign({ position: 'absolute', left: 0, width: '1920px', top: top + 'px', textAlign: 'center', whiteSpace: 'nowrap', opacity: 0 }, css), txt); cam.appendChild(e); return e; };
  const A1 = mk('괜찮아요.', 150, { font: '800 120px ' + F, color: '#fff' }), A2 = mk('우리 모두 그랬어요.', 300, { font: '700 76px ' + F, color: '#cfe3f5' });
  const B1 = mk('혼자서는 금방 잊혀도,', 160, { font: '700 76px ' + F, color: '#cfe3f5' }), B2 = mk(pkT('함께') + '라면 이어집니다', 260, { font: '800 120px ' + F, color: '#fff' });
  const C1 = mk('그래서, ' + pkT('세 가지') + '를', 170, { font: '800 110px ' + F, color: '#fff' }), C2 = mk('준비했습니다', 300, { font: '700 76px ' + F, color: '#cfe3f5' });
  soft(tl, A1, a.s, .8, 12); soft(tl, A2, a.s + .8, .8, 12);
  tl.to([A1, A2], { opacity: 0, y: -20, duration: .5 }, b.s - .2); soft(tl, B1, b.s + .1, .8, 12); soft(tl, B2, b.s + .9, .9, 14);
  tl.to([B1, B2], { opacity: 0, y: -20, duration: .5 }, c.s - .2); soft(tl, C1, c.s + .1, .8, 14); soft(tl, C2, c.s + .9, .8, 12);
  // 사람들: 나 · 친구 · 엄마 · 아빠 · 할머니, 가운데로 이어지는 선
  const NM = ['나', '친구', '엄마', '아빠', '할머니'], XS = [360, 660, 960, 1260, 1560], YC = 640, RR = 84, ppl = [];
  const line = el('div', '', { position: 'absolute', left: XS[0] + 'px', top: (YC - 5) + 'px', width: (XS[4] - XS[0]) + 'px', height: '10px', borderRadius: '5px', background: '#ff4fa3', transformOrigin: '0 50%', opacity: 0 }); cam.appendChild(line);
  NM.forEach((n, i) => { const f = el('div', '', { position: 'absolute', left: (XS[i] - RR) + 'px', top: (YC - RR) + 'px', width: 2 * RR + 'px', height: 2 * RR + 'px', borderRadius: '50%', overflow: 'hidden', border: '6px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 10px 22px rgba(0,0,0,.4)', opacity: 0, zIndex: 2 }, '<img src="assets/' + n + '.png" style="width:100%;height:100%;display:block">'); cam.appendChild(f); ppl.push(f);
    tl.fromTo(f, { opacity: 0, scale: .6, y: 16 }, { opacity: 1, scale: 1, y: 0, duration: .5, ease: 'back.out(1.8)', immediateRender: false }, a.s + 1.0 + i * .35); });
  tl.fromTo(line, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: 2.0, ease: 'power1.inOut', immediateRender: false }, b.s + .9);
  // 세 가지 (말씀 · 팀 · 도전)
  tl.to([...ppl, line], { opacity: 0, duration: .5 }, c.s + .9);
  [['말씀', '#22c55e', 560], ['팀', '#3b82f6', 960], ['도전', '#f97316', 1360]].forEach(([w, col, x], i) => {
    const d = el('div', '', { position: 'absolute', left: (x - 115) + 'px', top: (YC - 115) + 'px', width: '230px', height: '230px', borderRadius: '50%', background: col, textAlign: 'center', font: '800 72px/230px ' + F, color: '#fff', opacity: 0 }, w); cam.appendChild(d);
    tl.fromTo(d, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, c.s + 1.5 + i * .5); });
  NM.forEach((n, i) => sfx(a.s + 1.0 + i * .35, 'ding', .4)); sfx(b.s + .9, 'whoosh', .5); sfx(c.s + .9, 'whoosh', .4); [0, 1, 2].forEach(i => sfx(c.s + 1.5 + i * .5, 'stamp', .45));
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  const blk = el('div', '', { position: 'absolute', inset: 0, background: '#000', opacity: 0, zIndex: 100 }); S.appendChild(blk); tl.to(blk, { opacity: 1, duration: .6 }, T.total - .6);
};


// 07 셋(새 스토리 시안): 하나의 말씀 · 하나의 팀 · 하나의 도전 — 06~08을 한 장면으로 합침
BUILDERS.c07q = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', L = [LN('w07q_01'), LN('w07q_02'), LN('w07q_03')];
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  const XC = [350, 960, 1570], COL = ['#22c55e', '#3b82f6', '#f97316'], TT = ['하나의 말씀', '하나의 팀', '하나의 도전'], SUB = ['교회와 가정이<br>같은 말씀을 바라봅니다', '가족 · 친구 · 교사가<br>서로의 곁에 섭니다', '오늘 하루,<br>한 걸음씩 함께 나아갑니다'];
  const ICON = [
    // 말씀: 교회 · 가정이 하나의 책을 바라봄
    '<svg viewBox="0 0 400 260" width="400" height="260"><path d="M200 120C170 100 130 100 100 112L100 200C130 190 170 190 200 210Z" fill="#f6f0e2"/><path d="M200 120C230 100 270 100 300 112L300 200C270 190 230 190 200 210Z" fill="#fffaf0"/><path d="M200 120L200 210" stroke="#d8cdb3" stroke-width="4"/><path d="M212 120L212 168L222 158L232 168L232 114Z" fill="#ff4fa3"/>'
      + '<g fill="#cfe3f5"><path d="M30 120L60 90L90 120L90 190L30 190Z"/><rect x="56" y="64" width="8" height="26" rx="2"/><rect x="46" y="74" width="28" height="8" rx="2"/></g><g fill="#cfe3f5"><path d="M310 130L350 96L390 130L390 190L310 190Z"/></g><g stroke="#22c55e" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 12"><path d="M90 150L140 150"/><path d="M310 150L260 150"/></g></svg>',
    // 팀: 가족 · 친구 · 교사 얼굴이 서로 이어짐
    '<svg viewBox="0 0 400 260" width="400" height="260"><g stroke="#3b82f6" stroke-width="8" stroke-linecap="round"><path d="M110 150L200 90"/><path d="M290 150L200 90"/><path d="M110 150L290 150"/></g><g stroke="#fbfbf8" stroke-width="6"><circle cx="110" cy="150" r="42" fill="#cfe3f5"/><circle cx="290" cy="150" r="42" fill="#cfe3f5"/><circle cx="200" cy="90" r="42" fill="#cfe3f5"/></g>'
      + '<g fill="#10161c"><circle cx="110" cy="140" r="12"/><path d="M86 178Q110 152 134 178Z"/><circle cx="290" cy="140" r="12"/><path d="M266 178Q290 152 314 178Z"/><circle cx="200" cy="80" r="12"/><path d="M176 118Q200 92 224 118Z"/></g></svg>',
    // 도전: 계단을 한 칸씩 오르는 걸음
    '<svg viewBox="0 0 400 260" width="400" height="260"><path d="M40 220L40 190L130 190L130 150L220 150L220 110L310 110L310 70L380 70L380 220Z" fill="#2b3748"/><path d="M40 190L130 190L130 150L220 150L220 110L310 110L310 70L380 70" fill="none" stroke="#f97316" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/><circle cx="345" cy="38" r="20" fill="#ffd95a"/><path d="M345 22L345 54M329 38L361 38" stroke="#2b3748" stroke-width="0"/><path d="M330 60L345 24L360 60" fill="none" stroke="#ffd95a" stroke-width="0"/></svg>'
  ];
  const cols = XC.map((x, i) => {
    const g = el('div', '', { position: 'absolute', left: (x - 290) + 'px', top: '230px', width: '580px', height: '640px', opacity: 0 }); cam.appendChild(g);
    g.appendChild(el('div', '', { position: 'absolute', left: '70px', top: '0px', width: '440px', height: '112px', borderRadius: '56px', background: COL[i], textAlign: 'center', font: '800 60px/112px ' + F, color: '#fff' }, TT[i]));
    g.appendChild(el('div', '', { position: 'absolute', left: '40px', top: '160px', width: '500px', height: '325px' }, ICON[i].replace('width="400" height="260"', 'width="500" height="325"')));
    g.appendChild(el('div', '', { position: 'absolute', left: 0, top: '505px', width: '580px', textAlign: 'center', font: '700 44px/1.45 ' + F, color: '#e8eefc', whiteSpace: 'nowrap' }, SUB[i]));
    tl.fromTo(g, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .9, ease: 'power2.out', immediateRender: false }, L[i].s + .1);
    return g; });
  // 지금 말하는 열을 또렷하게, 나머지는 살짝 흐리게
  cols.forEach((g, i) => { if (i > 0) tl.to(cols[i - 1], { opacity: .45, duration: .6 }, L[i].s); });
  tl.to(cols, { opacity: 1, duration: .8 }, L[2].e + .3);
  L.forEach(l => sfx(l.s + .1, 'whoosh', .5)); sfx(L[2].e + .3, 'ding', .4);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  const blk = el('div', '', { position: 'absolute', inset: 0, background: '#000', opacity: 0, zIndex: 100 }); S.appendChild(blk); tl.to(blk, { opacity: 1, duration: .6 }, T.total - .6);
};


// 「비밀」 단어를 뺀 c06w (4단계): 첫 문장은 「하나의 ○○.」만
BUILDERS.c06w = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w07a_01'), b = LN('w07a_02');
  if (TX1) stepTag(S, 0, tl, a.s + .25); else stepTag(S, 0, tl, a.s - .3);   // 12-12: 줄이 펼쳐진 뒤(제목 등장 a.s) 진행 표시가 나타남
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); if (TX1) gsap.set([bl, ct], { opacity: 1 }); else tl.to([bl, ct], { opacity: 1, duration: .8 }, .1);
  // 첫 문장: 비밀 1 열림 + 제목
  const H = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '366px', textAlign: 'center', font: '900 150px ' + F, color: '#fff', opacity: 0 }, '<div style="font:700 60px ' + F + ';color:#cfe3f5;text-shadow:none;margin-bottom:14px">첫째</div>하나의 <span style="color:' + (V7 ? V7C[0] : '#ff4fa3') + '">말씀</span>'); cam.appendChild(H);
  if (TX1) { const ln0 = txLine(S, 960, 498, 1000); gsap.set(ln0, { opacity: 1 }); txUnfold(tl, H, a.s); tl.to(ln0, { opacity: 0, scaleX: 1.08, duration: .18 }, a.s); sfx(a.s + .05, 'stamp', .8); }   // 이음 ⑨: 빛 줄이 제목으로 펼쳐짐
  else { soft(tl, H, a.s + .15, .8, 18); sfx(a.s + .2, 'stamp', .8); }
  // 둘째 문장
  tl.to([H], { opacity: 0, duration: .5 }, b.s - .2);
  const book = el('div', '', { position: 'absolute', left: '810px', top: '370px', width: '300px', height: '220px', borderRadius: '18px', background: 'linear-gradient(135deg,#e6b94a,#c4932a)', border: '8px solid #fff2c4', boxSizing: 'border-box', textAlign: 'center', boxShadow: '0 0 0 rgba(255,210,90,0)', opacity: 0 }, '<div style="font:800 76px ' + F + ';color:#3a2a08;margin-top:62px">말씀</div>'); cam.appendChild(book);
  tl.fromTo(book, { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.6)', immediateRender: false }, b.s + .1);
  const side = (txt, x, c) => el('div', '', { position: 'absolute', left: (x - 190) + 'px', top: '400px', width: '380px', height: '160px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '80px', font: '800 72px ' + F, color: '#fff', background: c, border: '4px solid rgba(255,255,255,.55)', boxSizing: 'border-box', opacity: 0 }, txt);
  const ch = side('교회', 380, 'rgba(111,224,184,.22)'), hm = side('가정', 1540, 'rgba(255,162,120,.22)'); cam.appendChild(ch); cam.appendChild(hm);
  soft(tl, ch, b.s + .3, .6, 12); soft(tl, hm, b.s + .9, .6, 12);
  // 같은 말씀을 바라볼 때: 책이 빛나고 양쪽 선이 이어진다
  const ln = (x1, x2) => { const l = el('div', '', { position: 'absolute', left: x1 + 'px', top: '478px', width: (x2 - x1) + 'px', height: '6px', borderRadius: '3px', background: 'linear-gradient(90deg,#ffd25a,#ff4fa3)', transformOrigin: x1 < 900 ? 'left center' : 'right center', opacity: 0 }); cam.appendChild(l); return l; };
  const l1 = ln(570, 810), l2 = ln(1110, 1350);
  tl.fromTo([l1, l2], { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .5, immediateRender: false }, b.s + 2.45);
  // 12-12 사용자: 말씀 박스가 뿌옇게 보임 → 번지는 빛(boxShadow 80px) 제거, 교회·가정 박스처럼 선명하게
  const T1 = kwPill(cam, '같은 <b>말씀</b>, 같은 마음', '#ffd25a', 800, 54); soft(tl, T1, b.s + 3.05, .8, 14); sfx(b.s + 3.1, 'swell', .7);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  if (TX1) {   // 이음 ⑩: 교회 · 가정이 말씀으로 모여들고 말씀 카드가 접혀 빛 줄 → 07b 제목 자리(가운데 498)
    const t0 = T.total - 1.5, ln = txLine(S, 960, 498, 500);
    tl.to(T1, { opacity: 0, y: 20, duration: .4 }, t0); tl.to([l1, l2], { opacity: 0, duration: .3 }, t0);
    tl.to(ch, { x: 960 - 380, opacity: 0, scale: .5, duration: .55, ease: 'power2.in' }, t0 + .05); tl.to(hm, { x: 960 - 1540, opacity: 0, scale: .5, duration: .55, ease: 'power2.in' }, t0 + .05);
    tl.to(book, { y: 18, scaleY: .03, scaleX: 1.6, duration: .4, ease: 'power2.in' }, t0 + .55); tl.to(book, { opacity: 0, duration: .1 }, t0 + .9);
    tl.fromTo(ln, { opacity: 0 }, { opacity: 1, duration: .15, immediateRender: false }, t0 + .85); tl.to(ln, { left: 960 - 500, width: 1000, duration: .5, ease: 'power2.out' }, t0 + .95); sfx(t0 + .55, 'whoosh', .5);
  } else tl.to(cam, { opacity: 0, duration: .4 }, T.total - .4);   // 다음 장면으로 이어짐(상표 · 진행 표시는 그대로)
};

// 「비밀」 단어를 뺀 c07w (4단계): 첫 문장은 「하나의 ○○.」만
BUILDERS.c07w = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w07b_01'), b = LN('w07b_02');
  stepTag(S, 1, tl, 0.05, 0);
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); gsap.set([bl, ct], { opacity: 1 });   // 이어붙임(12-08): 앞 장면에서 이어져 처음부터 켜져 있음
  const circ = (img, cx, cy, r, bd) => el('div', '', { position: 'absolute', left: (cx - r) + 'px', top: (cy - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: (bd || 6) + 'px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 18px 40px rgba(0,0,0,.45)', opacity: 0 }, '<img src="assets/' + img + '.png" style="width:100%;height:100%;display:block">');
  const H = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '366px', textAlign: 'center', font: '900 150px ' + F, color: '#fff', opacity: 0 }, '<div style="font:700 60px ' + F + ';color:#cfe3f5;text-shadow:none;margin-bottom:14px">둘째</div>하나의 <span style="color:' + (V7 ? V7C[1] : '#ff4fa3') + '">팀</span>'); cam.appendChild(H);
  if (TX1) { const ln = txLine(S, 960, 498, 1000); gsap.set(ln, { opacity: 1 }); txUnfold(tl, H, a.s); tl.to(ln, { opacity: 0, scaleX: 1.08, duration: .18 }, a.s); sfx(a.s + .05, 'stamp', .8); }   // 이음 ⑩: 빛 줄이 제목으로 펼쳐짐
  else { soft(tl, H, a.s + .15, .8, 18); sfx(a.s + .2, 'stamp', .8); }
  tl.to([H], { opacity: 0, duration: .5 }, b.s - .2);
  const me = circ('나', 960, 400, 130, 8); cam.appendChild(me);
  tl.fromTo(me, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.7)', immediateRender: false }, b.s + 2.45);
  const lab = (t, x, y) => el('div', '', { position: 'absolute', left: (x - 120) + 'px', width: '240px', top: y + 'px', textAlign: 'center', font: '800 44px ' + F, color: '#ffe27a', opacity: 0 }, t);
  const hp = [['엄마', '가족', 480, 420, .16], ['청소년', '친구', 1440, 420, .5], ['청년', '선생님', 960, 690, 1.3]], items = [];
  hp.forEach(([img, t, x, y, d]) => { const f = circ(img, x, y, 100, 5), l = lab(t, x, y + 108); cam.appendChild(f); cam.appendChild(l); items.push(f, l);
    tl.fromTo(f, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(1.8)', immediateRender: false }, b.s + d); soft(tl, l, b.s + d + .15, .5, 8); });
  // 곁에서: 나와 이어지는 선
  const ln = (x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), l = el('div', '', { position: 'absolute', left: x1 + 'px', top: y1 + 'px', width: len + 'px', height: '6px', borderRadius: '3px', background: 'linear-gradient(90deg,#ffd25a,#ff4fa3)', transformOrigin: '0 50%', transform: 'rotate(' + Math.atan2(dy, dx) + 'rad)', opacity: 0 }); cam.appendChild(l); return l; };
  const ls = [ln(590, 417, 825, 417), ln(1350, 417, 1095, 417)];
  const vl = el('div', '', { position: 'absolute', left: '957px', top: '545px', width: '6px', height: '45px', borderRadius: '3px', background: 'linear-gradient(180deg,#ffd25a,#ff4fa3)', transformOrigin: '50% 0', opacity: 0 }); cam.appendChild(vl);
  tl.fromTo([ls[0], ls[1]], { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .5, immediateRender: false }, b.s + 2.65);
  tl.fromTo(vl, { opacity: 1, scaleY: 0 }, { scaleY: 1, duration: .4, immediateRender: false }, b.s + 2.85);
  const T1 = kwPill(cam, '함께라서 <b>끝까지</b>', '#6fe0b8', 876, 50); soft(tl, T1, b.s + 3.15, .8, 14); sfx(b.s + 3.2, 'swell', .7);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  if (TX1) {   // 이음 ⑪: 팀 얼굴들이 가운데 한 줄로 모여 빛 줄 → 07c 제목이 그 줄에서 펼쳐짐(가운데 498)
    const t0 = T.total - 1.5, ln = txLine(S, 960, 498, 400);
    tl.to(T1, { opacity: 0, y: 20, duration: .4 }, t0); tl.to([...ls, vl, ...items.filter((_, q) => q % 2)], { opacity: 0, duration: .3 }, t0);
    [me, ...items.filter((_, q) => q % 2 == 0)].forEach((f, q) => { const r = f.getBoundingClientRect(), dx = 960 - (r.left + r.width / 2), dy = 498 - (r.top + r.height / 2); tl.to(f, { x: dx, y: dy, scale: .15, duration: .6, ease: 'power2.in' }, t0 + .1 + q * .05); tl.to(f, { opacity: 0, duration: .12 }, t0 + .62 + q * .05); });
    tl.fromTo(ln, { opacity: 0, scaleX: .3 }, { opacity: 1, scaleX: 1, duration: .25, immediateRender: false }, t0 + .7); tl.to(ln, { left: 960 - 500, width: 1000, duration: .5, ease: 'power2.out' }, t0 + .9); sfx(t0 + .1, 'whoosh', .5);
  } else tl.to(cam, { opacity: 0, duration: .4 }, T.total - .4);   // 다음 장면으로 이어짐(상표 · 진행 표시는 그대로)
};

// 「비밀」 단어를 뺀 c08w (4단계): 첫 문장은 「하나의 ○○.」만
BUILDERS.c08w = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w07c_01'), b = LN('w07c_02');
  const TG = stepTag(S, 2, tl, 0.05, 1);
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); gsap.set([bl, ct], { opacity: 1 });   // 이어붙임(12-08): 앞 장면에서 이어져 처음부터 켜져 있음
  const circ = (img, cx, cy, r, bd) => el('div', '', { position: 'absolute', left: (cx - r) + 'px', top: (cy - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: (bd || 6) + 'px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 14px 30px rgba(0,0,0,.45)', opacity: 0 }, '<img src="assets/' + img + '.png" style="width:100%;height:100%;display:block">');
  const H = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '366px', textAlign: 'center', font: '900 150px ' + F, color: '#fff', opacity: 0 }, '<div style="font:700 60px ' + F + ';color:#cfe3f5;text-shadow:none;margin-bottom:14px">셋째</div>하나의 <span style="color:' + (V7 ? V7C[2] : '#ff4fa3') + '">도전</span>'); cam.appendChild(H);
  if (TX1) { const ln0 = txLine(S, 960, 498, 1000); gsap.set(ln0, { opacity: 1 }); txUnfold(tl, H, a.s); tl.to(ln0, { opacity: 0, scaleX: 1.08, duration: .18 }, a.s); sfx(a.s + .05, 'stamp', .8); }   // 이음 ⑪: 빛 줄이 제목으로 펼쳐짐
  else { soft(tl, H, a.s + .15, .8, 18); sfx(a.s + .2, 'stamp', .8); }
  tl.to([H], { opacity: 0, duration: .5 }, b.s - .2);
  // 둘째 문장: 오늘 하루 → 계단 → 말씀
  const day = el('div', '', { position: 'absolute', left: '120px', top: '190px', padding: '10px 36px', borderRadius: '40px', background: 'rgba(255,210,90,.16)', border: '4px solid #ffd25a', font: '800 64px ' + F, color: '#ffd25a', opacity: 0 }, '읽고 · 쓰고 · 기도하며'); cam.appendChild(day);
  tl.fromTo(day, { opacity: 0, y: -16 }, { opacity: 1, y: 0, duration: .5, immediateRender: false }, b.s + .15);
  const DZv = new URLSearchParams(location.search).get('dz') || 'a2', N = 5, X0 = 430, DX = 230, BY = /^a[123]$/.test(DZv) ? 800 : 790, SH = DZv == 'a1' ? 45 : DZv == 'a2' ? 44 : DZv == 'a3' ? 40 : 60, steps = [];   // a1~a3: 계단을 낮춘 A 강화 시안
  for (let i = 0; i < N; i++) { const st = el('div', '', { position: 'absolute', left: (X0 + i * DX - 100) + 'px', top: (BY - (i + 1) * SH) + 'px', width: '200px', height: ((i + 1) * SH) + 'px', borderRadius: '14px 14px 0 0', background: 'linear-gradient(180deg,rgba(255,210,90,.55),rgba(255,210,90,.14))', border: '3px solid #ffd25a', borderBottom: '0', boxSizing: 'border-box', opacity: 0 }); cam.appendChild(st); steps.push(st);
    tl.fromTo(st, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .4, immediateRender: false }, b.s + 1.0 + i * .12); }
  const book = el('div', '', { position: 'absolute', left: (X0 + 4 * DX + (new URLSearchParams(location.search).get('fc') != '0' ? 200 : 130)) + 'px', top: (BY - 5 * SH - 120) + 'px', width: '180px', height: '130px', borderRadius: '14px', background: 'linear-gradient(135deg,#e6b94a,#c4932a)', border: '4px solid #fff2c4', boxSizing: 'border-box', textAlign: 'center', boxShadow: '0 0 60px rgba(255,210,90,.7)', opacity: 0 }, '<div style="font:800 52px ' + F + ';color:#3a2a08;margin-top:34px">말씀</div>'); cam.appendChild(book);
  tl.fromTo(book, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(1.7)', immediateRender: false }, b.s + 1.1);
  // 12-09: 「읽고 · 쓰고 · 기도하며」 배치 + 은은한 여러 색. 확정 a2(기본), 다른 시안 &dz=a|a1|a3|b|c, 옛 모습 &dz=x
  { const DZ = new URLSearchParams(location.search).get('dz') || 'a2';   // 12-09 사용자 확정: A2(기본), 옛 모습은 &dz=x
    if (DZ != 'x') {
      const PAL = ['#ffd25a', '#6fe0b8', '#7cb4ff', '#b49cff', '#ff7eb8'], A = (h, a) => h + Math.round(a * 255).toString(16).padStart(2, '0');
      const ICO = { r: c => '<svg viewBox="0 0 40 40" width="46" height="46" fill="none" stroke="' + c + '" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"><path d="M20 10C15 7 9 7 5 9V32C9 30 15 30 20 33C25 30 31 30 35 32V9C31 7 25 7 20 10Z"/><path d="M20 10V33"/></svg>',
        w: c => '<svg viewBox="0 0 40 40" width="46" height="46" fill="none" stroke="' + c + '" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"><path d="M8 32L10 25L27 8L32 13L15 30Z"/><path d="M24 11L29 16"/><path d="M8 32L14 30"/></svg>',
        p: c => '<svg viewBox="0 0 40 40" width="46" height="46" fill="none" stroke="' + c + '" stroke-width="3.8" stroke-linejoin="round" stroke-linecap="round"><path d="M20 5V35"/><path d="M10 14H30"/></svg>' };
      const ACT = [['읽고', 'r', PAL[0]], ['쓰고', 'w', PAL[1]], ['기도하며', 'p', PAL[4]]];
      gsap.set(day, { display: 'none' });
      // 계단: 왼쪽부터 노랑 → 청록 → 하늘 → 보라 → 분홍, 옅은 채움 + 색 테두리
      steps.forEach((st, q) => { const c = PAL[q]; Object.assign(st.style, DZ == 'c'
        ? { background: 'linear-gradient(180deg,' + A(c, .22) + ',' + A(c, .04) + ')', border: '2px solid rgba(255,255,255,.18)', borderTop: '8px solid ' + c, borderBottom: '0', boxShadow: '0 -10px 30px ' + A(c, .35) }
        : { background: 'linear-gradient(180deg,' + A(c, .42) + ',' + A(c, .08) + ')', border: '3px solid ' + A(c, .9), borderBottom: '0', boxShadow: '0 -8px 28px ' + A(c, .25) }); });
      Object.assign(book.style, { background: 'linear-gradient(135deg,#fff3c4,#ffd25a)', border: '4px solid #fff', boxShadow: '0 0 50px rgba(255,210,90,.6)' });
      if (DZ[0] == 'a') {       // 가: 세 동작 알약(색 · 아이콘), 차례로 등장. a1 가운데 한 줄(조금 아래) · a2 계단처럼 비스듬히 올라감 · a3 세로 카드(아이콘 위 · 글자 아래)
        const pill = (t, ic, c, css, vert) => el('div', '', Object.assign({ display: 'flex', flexDirection: vert ? 'column' : 'row', alignItems: 'center', gap: vert ? '6px' : '14px', padding: vert ? '18px 30px 14px' : '12px 34px 12px 24px', borderRadius: vert ? '30px' : '44px', background: A(c, .14), border: '3px solid ' + A(c, .85), font: '800 ' + (vert ? 46 : 54) + 'px ' + F, color: c, opacity: 0 }, css), ICO[ic](c) + '<span>' + t + '</span>');
        const show = (p, q) => { tl.fromTo(p, { opacity: 0, y: -14 }, { opacity: 1, y: 0, duration: .45, ease: 'back.out(1.8)', immediateRender: false }, b.s + .15 + q * .25); sfx(b.s + .15 + q * .25, 'tick', .6); };
        if (DZ == 'a2') ACT.forEach(([t, ic, c], q) => { const p = pill(t, ic, c, { position: 'absolute', left: [400, 720, 1000][q] + 'px', top: [470, 395, 300][q] + 'px' }); cam.appendChild(p); show(p, q); });
        else { const row = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: DZ == 'a' ? '205px' : DZ == 'a3' ? '295px' : '300px', display: 'flex', justifyContent: 'center', gap: DZ == 'a3' ? '40px' : '28px' }); cam.appendChild(row);
          ACT.forEach(([t, ic, c], q) => { const p = pill(t, ic, c, {}, DZ == 'a3'); row.appendChild(p); show(p, q); }); }
      } else if (DZ == 'b') {   // 나: 계단 아래 바닥에 세 동작이 길처럼(왼쪽 → 오른쪽), 색 띠로 이어짐
        const road = el('div', '', { position: 'absolute', left: (X0 - 100) + 'px', top: (BY + 6) + 'px', width: (4 * DX + 200) + 'px', height: '8px', borderRadius: '4px', background: 'linear-gradient(90deg,' + PAL.join(',') + ')', opacity: 0 }); cam.appendChild(road);
        tl.fromTo(road, { opacity: 1, scaleX: 0, transformOrigin: '0 50%' }, { scaleX: 1, duration: .8, immediateRender: false }, b.s + .2);
        [[0, 0], [1, 2], [2, 4]].forEach(([q, si]) => { const [t, ic, c] = ACT[q], lb = el('div', '', { position: 'absolute', left: (X0 + si * DX - 150) + 'px', width: '300px', top: (BY + 18) + 'px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', font: '800 42px ' + F, color: c, opacity: 0 }, ICO[ic](c) + '<span>' + t + '</span>'); cam.appendChild(lb);
          tl.fromTo(lb, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .45, immediateRender: false }, b.s + .3 + q * .3); sfx(b.s + .3 + q * .3, 'tick', .6); });
      } else {                  // 다: 왼쪽 위에 아이콘 카드 세 장(유리 카드 + 색 원), 점선으로 이어짐
        ACT.forEach(([t, ic, c], q) => { const x = 110 + q * 340, cd = el('div', '', { position: 'absolute', left: x + 'px', top: '205px', width: '300px', height: '118px', borderRadius: '28px', background: 'linear-gradient(160deg,rgba(255,255,255,.12),rgba(255,255,255,.04))', border: '2px solid ' + A(c, .6), boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: '14px', padding: '0 22px', font: '800 46px ' + F, color: '#fff', opacity: 0 },
            '<div style="width:66px;height:66px;border-radius:50%;background:' + A(c, .22) + ';border:3px solid ' + c + ';display:flex;align-items:center;justify-content:center;flex:none">' + ICO[ic](c) + '</div><span style="white-space:nowrap">' + t + '</span>'); cam.appendChild(cd);
          tl.fromTo(cd, { opacity: 0, x: -20 }, { opacity: 1, x: 0, duration: .45, ease: 'power2.out', immediateRender: false }, b.s + .15 + q * .25); sfx(b.s + .15 + q * .25, 'tick', .6);
          if (q < 2) { const dl = el('div', '', { position: 'absolute', left: (x + 302) + 'px', top: '262px', width: '36px', height: '0', borderTop: '4px dotted ' + A(c, .8), opacity: 0 }); cam.appendChild(dl); tl.to(dl, { opacity: 1, duration: .3 }, b.s + .3 + q * .25); } });
      }
    } }
  const px = i => X0 + i * DX, py = i => BY - (i + 1) * SH - 70, FC = new URLSearchParams(location.search).get('fc') != '0', who = FC ? [['나', 0], ['청소년', -1], ['엄마', 1]] : [['나', 0], ['청소년', 1], ['엄마', 2]], fs = [];   // 기본 켬(12-08 승인): 얼굴 3명이 마지막 막대 위 가운데(엄마 · 나 · 청소년). 옛 모습은 &fc=0
  who.forEach(([img, off], k) => { const f = circ(img, 0, 0, 62, 5); f.style.left = (px(0) - 62 - off * 90) + 'px'; f.style.top = (py(0) - 62) + 'px'; cam.appendChild(f); fs.push(f);
    tl.fromTo(f, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(1.8)', immediateRender: false }, b.s + .9 + k * .12);
    for (let i = 1; i < N; i++) tl.to(f, { x: px(i) - px(0), y: py(i) - py(0), duration: .38, ease: 'power2.out' }, b.s + 1.25 + (i - 1) * .5 + k * .09); });
  const T1 = kwPill(cam, '오늘, <b>한 걸음</b>', '#ff4fa3', 860, 54); soft(tl, T1, b.s + 1.6, .8, 14); sfx(b.s + 1.6, 'swell', .7);
  if (new URLSearchParams(location.search).get('dz') == 'b') Object.assign(T1.style, { top: '935px', fontSize: '58px' });   // 나 시안: 바닥 이름표 자리
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  if (TX1 && TG) {   // 이음 ⑫: 위 진행 표시 세 칸이 내려오며 커져 09 의 세 카드(말씀 · 팀 · 도전)가 됨
    const t0 = T.total - 1.4, X = [560, 960, 1360], CL = [['#ffd25a', 'rgba(255,210,90,.18)'], ['#6fe0b8', 'rgba(111,224,184,.18)'], ['#ff4fa3', 'rgba(255,79,163,.18)']];
    tl.to(cam, { opacity: 0, duration: .5 }, t0);
    [...TG.children].forEach((sp, i) => { const r = sp.getBoundingClientRect(), c = el('div', '', { position: 'absolute', left: (X[i] - 150) + 'px', top: '340px', width: '300px', height: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '36px', background: CL[i][1], border: '5px solid ' + CL[i][0], boxSizing: 'border-box', font: '900 96px Pretendard, sans-serif', color: '#fff', boxShadow: '0 0 40px ' + CL[i][1], zIndex: 60, opacity: 0 }, ['말씀', '팀', '도전'][i]); S.appendChild(c);
      gsap.set(c, { x: r.left + r.width / 2 - X[i], y: r.top + r.height / 2 - 440, scale: .3 }); tl.to(c, { opacity: 1, duration: .2 }, t0 + .15 + i * .08); tl.to(c, { x: 0, y: 0, scale: 1, duration: .8, ease: 'power3.inOut' }, t0 + .15 + i * .08); });
    tl.to(TG, { opacity: 0, duration: .3 }, t0 + .2); sfx(t0 + .15, 'whoosh', .5);
  } else tl.to(S, { opacity: 0, duration: 1.0 }, T.total - 1.0);
};


// 06→07a 연결(시안): 혼자서는 금방 잊혀도, 함께라면 이어집니다 → 그래서, 세 가지를 준비했습니다. 변형 bv=a(사람들 이어짐) · bv=b(일~토 칸 되돌아보기)
BUILDERS.c06b = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w06b_01'), b = LN('w06b_02'), BV = new URLSearchParams(location.search).get('bv') || 'a', KW = new URLSearchParams(location.search).get('kw') || 'b';   // 12-08 「3가지」 숫자 · 색 변형 a 노랑+분홍 · b 청록+분홍 · c 노랑+흰색
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); gsap.set([bl, ct], { opacity: 1 });   // 06 에서 이어짐
  const mk = (txt, top, css) => { const e = el('div', '', Object.assign({ position: 'absolute', left: 0, width: '1920px', top: top + 'px', textAlign: 'center', whiteSpace: 'nowrap', opacity: 0 }, css), txt); cam.appendChild(e); return e; };
  const S1 = mk('혼자서는 쉽게 멈춰도,', BV == 'c' ? 110 : 150, { font: '700 76px ' + F, color: '#cfe3f5' }), S2 = mk(pkT('함께') + '라면 이어집니다', BV == 'c' ? 200 : 250, { font: '800 120px ' + F, color: '#fff' });
  const C1 = mk('그래서,', 140, { font: '700 76px ' + F, color: '#cfe3f5' }), C2 = mk((KW == 'a' ? '<span style="color:#ffd25a">3가지</span> ' + pkT('키워드') : KW == 'b' ? '<span style="color:#6fe0b8">3가지</span> ' + pkT('키워드') : '<span style="color:#ffd25a">3가지</span> 키워드') + '로 말씀드릴게요', 235, { font: '800 100px ' + F, color: '#fff' });
  soft(tl, S1, a.s + .1, .7, 12); soft(tl, S2, a.s + 1.9, .8, 14);
  tl.to([S1, S2], { opacity: 0, y: -20, duration: .5 }, b.s - .2); soft(tl, C1, b.s + .1, .7, 12); soft(tl, C2, b.s + .7, .8, 14);
  const grp = [];   // 앞부분 그림(b.s 에서 사라짐)
  if (BV == 'c') {
    const circ = (img, cx, cy, r, bd) => { const d = el('div', '', { position: 'absolute', left: (cx - r) + 'px', top: (cy - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: (bd || 6) + 'px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 10px 22px rgba(0,0,0,.4)', zIndex: 2 }, '<img src="assets/' + img + '.png" style="width:100%;height:100%;display:block">'); cam.appendChild(d); return d; };
    const CY = 520, me = circ('나', 960, CY, 92, 6), ring = [['엄마', 640, CY], ['아빠', 1280, CY], ['청소년', 470, CY + 80], ['할머니', 1450, CY + 80], ['유년부', 780, CY + 100], ['청년', 1140, CY + 100]], fs = ring.map(([n, x, y]) => circ(n, x, y, 62, 5)), lines = [];
    ring.forEach(([n, x, y]) => { const dx = x - 960, dy = y - CY, len = Math.hypot(dx, dy), l = el('div', '', { position: 'absolute', left: '960px', top: (CY - 4) + 'px', width: len + 'px', height: '8px', borderRadius: '4px', background: '#ff4fa3', transformOrigin: '0 50%', transform: 'rotate(' + (Math.atan2(dy, dx) * 180 / Math.PI) + 'deg)', opacity: 0, zIndex: 1 }); cam.appendChild(l); lines.push(l); });
    const DAYS = ['일', '월', '화', '수', '목', '금', '토'], XS = DAYS.map((_, i) => 480 + i * 160), YC = 830, cs = [];
    DAYS.forEach((d, i) => { const e = el('div', '', { position: 'absolute', left: (XS[i] - 46) + 'px', top: (YC - 46) + 'px', width: '92px', height: '92px', borderRadius: '50%', border: '5px solid ' + (i < 3 ? '#22c55e' : '#2c3a4d'), boxSizing: 'border-box', background: i < 3 ? '#22c55e' : '#121a24', textAlign: 'center', opacity: 0 }, '<div style="font:700 32px/82px ' + F + ';color:' + (i < 3 ? '#fff' : '#7e90a8') + '">' + d + '</div>'); cam.appendChild(e); cs.push(e); });
    const bar = el('div', '', { position: 'absolute', left: XS[0] + 'px', top: (YC + 68) + 'px', width: (XS[6] - XS[0]) + 'px', height: '9px', borderRadius: '5px', background: '#ff4fa3', transformOrigin: '0 50%', opacity: 0 }); cam.appendChild(bar);
    const all = [me, ...fs]; tl.fromTo([...all, ...cs], { opacity: 0 }, { opacity: 1, duration: .6, immediateRender: false }, .2);
    tl.to([...fs, ...cs.slice(3)], { opacity: .15, duration: .6 }, a.s + .5);                      // 혼자서는: 「나」만 남고 3일에 멈춤
    tl.to(fs, { opacity: 1, duration: .6, stagger: .12 }, a.s + 1.9); tl.fromTo(lines, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .7, stagger: .12, immediateRender: false }, a.s + 2.0);   // 함께라면: 이어짐
    cs.slice(3).forEach((e, k) => { tl.to(e, { opacity: 1, backgroundColor: '#22c55e', borderColor: '#22c55e', duration: .35 }, a.s + 2.0 + k * .18); tl.to(e.firstChild, { color: '#fff', duration: .3 }, a.s + 2.0 + k * .18); sfx(a.s + 2.0 + k * .18, 'stamp', .35); });
    tl.fromTo(bar, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .9, ease: 'power1.inOut', immediateRender: false }, a.s + 2.2);
    tl.to([...all, ...lines, ...cs, bar], { opacity: 0, duration: .5 }, b.s - .2);
    sfx(a.s + 1.9, 'whoosh', .5); fs.forEach((f, i) => sfx(a.s + 1.9 + i * .12, 'ding', .3));
  } else if (BV == 'a') {
    // 12-08 이어붙임: 06 공감 끝 모습(「나」 960,470 r150 + 둘레 6명 r90)에서 그대로 시작 → 아래로 내려가며 작아짐 → 끝까지 하단에 계속 보임(사라지지 않음)
    const G = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '960px 470px' }); cam.appendChild(G);
    const circ = (img, cx, cy, r, bd) => { const d = el('div', '', { position: 'absolute', left: (cx - r) + 'px', top: (cy - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: (bd || 6) + 'px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 18px 40px rgba(0,0,0,.45)', zIndex: 2 }, '<img src="assets/' + img + '.png" style="width:100%;height:100%;display:block">'); G.appendChild(d); return d; };
    const CY = 470, me = circ('나', 960, CY, 150), ring = [['엄마', 560, 470], ['아빠', 1360, 470], ['청소년', 360, 560], ['할머니', 1560, 560], ['유년부', 700, 600], ['청년', 1220, 600]], fs = ring.map(([n, x, y]) => circ(n, x, y, 90, 5)), lines = [];
    ring.forEach(([n, x, y]) => { const dx = x - 960, dy = y - CY, len = Math.hypot(dx, dy), l = el('div', '', { position: 'absolute', left: '960px', top: (CY - 4) + 'px', width: len + 'px', height: '8px', borderRadius: '4px', background: '#ff4fa3', transformOrigin: '0 50%', transform: 'rotate(' + (Math.atan2(dy, dx) * 180 / Math.PI) + 'deg)', opacity: 0, zIndex: 1 }); G.appendChild(l); lines.push(l); });
    tl.to(G, { y: 190, scale: .85, duration: .8, ease: 'power2.inOut' }, 0.05);                                       // 글자 자리를 만들려 아래로
    tl.to(fs, { opacity: .5, duration: .8 }, a.s + .5);                                                               // 혼자서는: 둘레가 살짝 흐려짐(깜박이지 않게 완만하게)
    tl.to(fs, { opacity: 1, duration: .6, stagger: .12 }, a.s + 1.9); tl.fromTo(lines, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .7, stagger: .12, immediateRender: false }, a.s + 2.0);   // 함께라면: 이어짐
    tl.to(G, { opacity: 0, y: 40, duration: .7, ease: 'power2.inOut' }, b.s - .3);                                  // 12-08: 하단에 남기면 산만 → 「3가지 키워드」 나올 때 부드럽게 사라짐
    sfx(a.s + 1.9, 'whoosh', .5); fs.forEach((f, i) => sfx(a.s + 1.9 + i * .12, 'ding', .3));
  } else {
    const DAYS = ['일', '월', '화', '수', '목', '금', '토'], XS = DAYS.map((_, i) => 480 + i * 160), YC = 640, cs = [];
    DAYS.forEach((d, i) => { const e = el('div', '', { position: 'absolute', left: (XS[i] - 56) + 'px', top: (YC - 56) + 'px', width: '112px', height: '112px', borderRadius: '50%', border: '5px solid ' + (i < 3 ? '#22c55e' : '#2c3a4d'), boxSizing: 'border-box', background: i < 3 ? '#22c55e' : '#121a24', textAlign: 'center', opacity: 0 }, '<div style="font:700 38px/102px ' + F + ';color:' + (i < 3 ? '#fff' : '#7e90a8') + '">' + d + '</div>'); cam.appendChild(e); cs.push(e); });
    const bar = el('div', '', { position: 'absolute', left: XS[0] + 'px', top: (YC + 90) + 'px', width: (XS[6] - XS[0]) + 'px', height: '10px', borderRadius: '5px', background: '#ff4fa3', transformOrigin: '0 50%', opacity: 0 }); cam.appendChild(bar);
    tl.fromTo(cs, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .5, stagger: .08, immediateRender: false }, .2);
    tl.to(cs.slice(3), { opacity: .3, duration: .6 }, a.s + .5);                                  // 혼자서는: 3일에 멈춤
    cs.slice(3).forEach((e, k) => { tl.to(e, { opacity: 1, backgroundColor: '#22c55e', borderColor: '#22c55e', duration: .35 }, a.s + 1.9 + k * .18); tl.to(e.firstChild, { color: '#fff', duration: .3 }, a.s + 1.9 + k * .18); sfx(a.s + 1.9 + k * .18, 'stamp', .35); });
    tl.fromTo(bar, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .9, ease: 'power1.inOut', immediateRender: false }, a.s + 2.0);   // 함께라면: 이어짐
    tl.to([...cs, bar], { opacity: 0, duration: .5 }, b.s - .2);
  }
  const KC = [];
  // 세 가지 (말씀 · 팀 · 도전): 옛 09번 카드 모양 그대로
  [['말씀', 560, '#ffd25a', 'rgba(255,210,90,.18)', 0], ['팀', 960, '#6fe0b8', 'rgba(111,224,184,.18)', .5], ['도전', 1360, '#ff4fa3', 'rgba(255,79,163,.18)', 1.0]].forEach(([t, x, c, bg, d], i) => {
    const e = el('div', '', { position: 'absolute', left: (x - 150) + 'px', top: '540px', width: '300px', height: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '36px', background: bg, border: '5px solid ' + c, boxSizing: 'border-box', font: '900 96px ' + F, color: '#fff', boxShadow: '0 0 40px ' + bg, opacity: 0 }, t); cam.appendChild(e);
    KC.push(e); tl.fromTo(e, { opacity: 0, y: 30, scale: .85 }, { opacity: 1, y: 0, scale: 1, duration: .5, ease: 'back.out(1.7)', immediateRender: false }, LN('w09s_' + (i + 1)).s); sfx(LN('w09s_' + (i + 1)).s, 'stamp', .8); sfx(LN('w09s_' + (i + 1)).s, 'ding', .4); });   // 읽을 때마다 카드 + 효과음
  gsap.set(cam, { scale: 1.03 });   // 12-09: 첫 프레임부터 06 끝과 같은 크기(첫 프레임 떨림 방지)
  tl.fromTo(cam, { scale: 1.03 }, { scale: 1.05, duration: T.total, ease: 'none', immediateRender: false }, 0);
  if (TX1 && V7) {   // 이음 ⑨ (12-12 사용자 수정): 세 카드가 같은 순간에 제자리에서 접혀 줄이 되고, 세 줄이 함께 가운데 빛 줄로 모임 → 07a 제목이 그 줄에서 펼쳐짐. 진행 표시는 07a 에서 줄이 펼쳐진 뒤에 나타남
    const t0 = T.total - 1.4, k = 1.05;
    tl.to([C1, C2], { opacity: 0, y: -20, duration: .4 }, t0);
    tl.to(KC, { scaleY: .03, scaleX: 1.3, duration: .4, ease: 'power2.in' }, t0);   // 세 카드 동시에 접힘
    const ln = txLine(S, 960, 498, 500);
    KC.forEach((e, i) => tl.to(e, { x: 960 - [560, 960, 1360][i], y: 540 + (498 - 540) / k - 640, duration: .45, ease: 'power2.inOut' }, t0 + .4));   // 세 줄이 함께 가운데로
    tl.to(KC, { opacity: 0, duration: .08 }, t0 + .85);
    tl.fromTo(ln, { opacity: 0 }, { opacity: 1, duration: .12, immediateRender: false }, t0 + .85); tl.to(ln, { left: 960 - 500, width: 1000, duration: .4, ease: 'power2.out' }, t0 + .98);
    sfx(t0, 'whoosh', .5); sfx(t0 + .8, 'ding', .5);
  } else { const blk = el('div', '', { position: 'absolute', inset: 0, background: '#000', opacity: 0, zIndex: 100 }); S.appendChild(blk); tl.to(blk, { opacity: 1, duration: .6 }, T.total - .6); }
};

function c35(tl, T, V) {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif';
  const ct = churchTag(S); tl.to(ct, { opacity: 1, duration: .8 }, .1);
  const circ = (img, cx, cy, r, bd) => { const e = el('div', '', { position: 'absolute', left: (cx - r) + 'px', top: (cy - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: (bd || 5) + 'px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 14px 30px rgba(0,0,0,.45)', opacity: 0 }, '<img src="assets/' + img + '.png" style="width:100%;height:100%;display:block">'); cam.appendChild(e); return e; };
  const TXT = (html, top, css) => { const e = el('div', '', Object.assign({ position: 'absolute', left: '0', width: '1920px', top: top + 'px', textAlign: 'center', color: '#fff', opacity: 0 }, css), html); cam.appendChild(e); return e; };
  const lp = pool(cam, 960, 500, 720); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.5 }, 0); sfx(0, 'swell', .8);
  if (V == 'a') {            // 수미상관: 인트로의 클로버 + 교회 이름
    const halo = el('div', '', { position: 'absolute', left: '500px', top: '40px', width: '920px', height: '920px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(111,224,184,.26), rgba(111,224,184,0) 68%)', opacity: 0 }); cam.appendChild(halo); tl.fromTo(halo, { opacity: 0 }, { opacity: 1, duration: 1.2 }, .3);
    const lg35 = brandTag(S, '성경말씀', 'L', 50); tl.to(lg35, { opacity: 1, duration: .8 }, .1);
    const clv = cloverEl(cam, 960, 300, 330); bloomClover(tl, clv, .3, .25);
    const t1 = TXT('지금까지 시청해 주셔서', 520, { font: '700 64px ' + F, color: '#cfe3f5' }), t2 = TXT('감사합니다', 600, { font: '900 150px ' + F, textShadow: '0 0 36px rgba(255,255,255,.3)' }), t3 = TXT('잠실새내교회', 800, { font: '800 56px ' + F, color: '#6fe0b8', letterSpacing: '6px' });
    soft(tl, t1, 1.6, .7, 14); soft(tl, t2, 2.0, .8, 18); soft(tl, t3, 3.0, .7, 12); sfx(2.0, 'stamp', .8); sfx(3.0, 'bell', .6);
  } else if (V == 'b') {     // 얼굴 한 줄: 함께한 사람들
    const t1 = TXT('지금까지 시청해 주셔서', 230, { font: '700 68px ' + F, color: '#cfe3f5' }), t2 = TXT('<span style="color:#ff4fa3">감사</span>합니다', 330, { font: '900 168px ' + F, textShadow: '0 0 36px rgba(255,255,255,.3)' });
    soft(tl, t1, .5, .7, 14); soft(tl, t2, 1.0, .8, 18); sfx(1.0, 'stamp', .8);
    const NM = ['영아부', '유아부', '유치부', '유년부', '초등부', '청소년', '청년', '엄마', '아빠', '할머니'], X0 = 960 - 4.5 * 170;
    NM.forEach((n, i) => { const f = circ(n, X0 + i * 170, 720, 70, 5); tl.fromTo(f, { opacity: 0, scale: .6, y: 16 }, { opacity: 1, scale: 1, y: 0, duration: .45, ease: 'back.out(1.8)', immediateRender: false }, 1.8 + i * .14); });
    const lg = brandTag(S, '성경말씀', 'L', 50); tl.to(lg, { opacity: 1, duration: .8 }, .1);
    const t3 = TXT('함께 걸어 주셔서 고맙습니다', 860, { font: '700 44px ' + F, color: '#ffe27a' }); soft(tl, t3, 3.4, .7, 10);
  } else {                   // 큰 로고 + 별빛
    const lg = brandTag(S, '성경말씀', 'L', 150); Object.assign(lg.style, { left: '0', right: 'auto', width: '1920px', textAlign: 'center', top: '230px' });
    tl.fromTo(lg, { opacity: 0, scale: .9 }, { opacity: 1, scale: 1, duration: .9, ease: 'back.out(1.4)', immediateRender: false }, .4); sfx(.4, 'stamp', .9);
    const t1 = TXT('지금까지 시청해 주셔서', 520, { font: '700 70px ' + F, color: '#cfe3f5' }), t2 = TXT('<span style="color:#ffd25a">감사</span>합니다', 620, { font: '900 156px ' + F, textShadow: '0 0 36px rgba(255,255,255,.3)' });
    soft(tl, t1, 1.4, .7, 14); soft(tl, t2, 1.9, .8, 18); sfx(1.9, 'ding', .8);
    const sp = stars(cam, [[300, 220, 2], [1580, 200, 2.2], [220, 640, 1.6], [1700, 600, 1.8], [560, 880, 1.4], [1320, 900, 1.6], [960, 160, 1.4]]); sp.forEach((e, i) => { e.style.opacity = 0; tl.fromTo(e, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1.2, duration: .5, yoyo: true, repeat: 1, immediateRender: false }, 2.2 + i * .15); });
    const t3 = TXT('오늘부터, 함께 도전해요', 880, { font: '800 52px ' + F, color: '#6fe0b8' }); soft(tl, t3, 3.2, .7, 12);
  }
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
}
BUILDERS.c35a = (tl, T) => c35(tl, T, 'a'); BUILDERS.c35b = (tl, T) => c35(tl, T, 'b'); BUILDERS.c35c = (tl, T) => c35(tl, T, 'c');

BUILDERS.c35f = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w35_01'), t0 = a.s;
  const ct = churchTag(S), lg = brandTag(S, '성경말씀', 'L', 50); tl.to([ct, lg], { opacity: 1, duration: .8 }, .1);
  const TXT = (html, top, css) => { const e = el('div', '', Object.assign({ position: 'absolute', left: '0', width: '1920px', top: top + 'px', textAlign: 'center', color: '#fff', opacity: 0 }, css), html); cam.appendChild(e); return e; };
  const lp = pool(cam, 960, 500, 720); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.5 }, 0); sfx(0, 'swell', .8);
  const halo = el('div', '', { position: 'absolute', left: '500px', top: '40px', width: '920px', height: '920px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(111,224,184,.26), rgba(111,224,184,0) 68%)', opacity: 0 }); cam.appendChild(halo); tl.fromTo(halo, { opacity: 0 }, { opacity: 1, duration: 1.2 }, .3);
  const clv = cloverEl(cam, 960, 300, 330); bloomClover(tl, clv, .4, .5); [0, 1, 2, 3].forEach(i => sfx(.4 + i * .5, 'ding', .5 + i * .08));
  const t1 = TXT('지금까지 시청해 주셔서', 520, { font: '700 64px ' + F, color: '#cfe3f5' }), t2 = TXT('감사합니다', 600, { font: '900 150px ' + F, textShadow: '0 0 36px rgba(255,255,255,.3)' }), t3 = TXT('잠실새내교회', 800, { font: '800 56px ' + F, color: '#6fe0b8', letterSpacing: '6px' });
  soft(tl, t1, t0 + .05, 1.1, 14); soft(tl, t2, t0 + 1.3, 1.2, 18); sfx(t0 + 1.3, 'stamp', .8); soft(tl, t3, t0 + 3.2, 1.1, 12); sfx(t0 + 3.2, 'bell', .6);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 2 }, T.total - 2);
};


// 12번 시안: 15 끝에 네 도전 카드가 다시 켜지는 마무리. c15f_g = 글자 한 줄 포함(음성은 재녹음 필요, 지금은 글자만), c15f_n = 카드만
function c15fin(tl, T, cap, vid) {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); gsap.set([bl, ct], { opacity: 1 });
  const defs = [['성경미션', '말씀 · 퀴즈 · 기도 · 암송', '#ffd25a', 'rgba(255,210,90,.16)', 62], ['성경통독', '내 속도로 읽기', '#6fe0b8', 'rgba(111,224,184,.16)', 62], ['성경필사', '말씀 따라 쓰기', '#6aa8ff', 'rgba(106,168,255,.16)', 62], ['365축복기도', '자녀를 위한 기도', '#ff4fa3', 'rgba(255,79,163,.16)', 54]], cards = [];
  defs.forEach(([t, sub, c, bg, fs], i) => { const x = 300 + i * 440;
    const e = el('div', '', { position: 'absolute', left: (x - 200) + 'px', top: cap ? '250px' : '300px', width: '400px', height: '420px', borderRadius: '36px', background: bg, border: '5px solid ' + c, boxSizing: 'border-box', textAlign: 'center', boxShadow: '0 0 70px rgba(255,210,90,.45)', opacity: 0 }, '<div style="width:84px;height:84px;display:flex;align-items:center;justify-content:center;padding-top:5px;margin:44px auto 0;border-radius:50%;background:' + c + ';color:#10161c;font:900 52px ' + F + '">' + (i + 1) + '</div><div style="height:80px;line-height:80px;font:900 ' + fs + 'px/80px ' + F + ';color:#fff;margin-top:36px;white-space:nowrap">' + t + '</div><div style="font:600 30px ' + F + ';color:#cfe3f5;margin-top:22px">' + sub + '</div>'); cam.appendChild(e); cards.push(e);
    tl.fromTo(e, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .8, ease: 'power2.out', immediateRender: false }, .3 + i * .9); sfx(.3 + i * .9, 'ding', .8); });
  if (cap) { const c = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '740px', textAlign: 'center', font: '800 74px ' + F, color: '#fff', opacity: 0 }, (vid ? '4가지 도전, 이제 <span style="color:#ff4fa3">같이</span> 해 보면 어떨까요?' : '4가지 도전, 이제 <span style="color:#ff4fa3">함께</span> 걸어갑니다.')); cam.appendChild(c); soft(tl, c, vid ? LN(vid).s : 4.0, .8, 14); }
  tl.fromTo(cam, { scale: 1 }, { scale: 1.03, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(cam, { opacity: 0, duration: .4 }, T.total - .4);
}
BUILDERS.c15f_g = (tl, T) => c15fin(tl, T, true);
BUILDERS.c15f_n = (tl, T) => c15fin(tl, T, false);
BUILDERS.c15f = (tl, T) => c15fin(tl, T, true, 'w15_end');   // 2막 최종 마무리(새 녹음 w15_end)



// ---- 마무리 카드 개선 시안(왼쪽 표시 네 칸 점등 유지): 1 표시에서 카드가 나옴 · 2 카드가 차례로 떠오른 뒤 빛이 훑고 감 · 3 네 원이 이어져 함께 모임 ----
function c15fm(tl, T, V) { const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); gsap.set([bl, ct], { opacity: 1 });
  const defs = [['성경미션', '말씀 · 퀴즈 · 기도 · 암송', '#ffd25a', 'rgba(255,210,90,.16)', 56], ['성경통독', '내 속도로 읽기', '#6fe0b8', 'rgba(111,224,184,.16)', 56], ['성경필사', '말씀 따라 쓰기', '#6aa8ff', 'rgba(106,168,255,.16)', 56], ['365축복기도', '자녀를 위한 기도', '#ff4fa3', 'rgba(255,79,163,.16)', 44]], vo = LN('w15_end'), CX = i => 395 + i * 370 + 170, Y0 = 374, DY = 104;
  const lp = pool(cam, 1140, 520, 700); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.5 }, 0);
  const cap = el('div', '', { position: 'absolute', left: '360px', width: '1560px', top: '790px', textAlign: 'center', font: '800 70px ' + F, color: '#fff', opacity: 0 }, '4가지 도전, 이제 <span style="color:#ff4fa3">같이</span> 해 보면 어떨까요?'); cam.appendChild(cap);
  if (V != '3') { const cards = defs.map(([t, sub, c, bg, fs], i) => { const e = el('div', '', { position: 'absolute', left: (CX(i) - 170) + 'px', top: '300px', width: '340px', height: '400px', borderRadius: '34px', background: bg, border: '5px solid ' + c, boxSizing: 'border-box', textAlign: 'center', boxShadow: '0 0 40px ' + bg, opacity: 0 }, '<div style="width:80px;height:80px;display:flex;align-items:center;justify-content:center;padding-top:5px;margin:42px auto 0;border-radius:50%;background:' + c + ';color:#10161c;font:900 50px ' + F + '">' + (i + 1) + '</div><div style="height:76px;line-height:76px;font:900 ' + fs + 'px/76px ' + F + ';color:#fff;margin-top:34px;white-space:nowrap">' + t + '</div><div style="font:600 28px ' + F + ';color:#cfe3f5;margin-top:20px">' + sub + '</div>'); cam.appendChild(e); return e; });
    cards.forEach((e, i) => { const t = .6 + i * 1.3;
      if (V == '1') { const px = 134 + 71, py = Y0 + i * DY; tl.fromTo(e, { opacity: 0, x: px - CX(i), y: py - 500, scale: .12 }, { opacity: 1, x: 0, y: 0, scale: 1, duration: 1.1, ease: 'power3.inOut', immediateRender: false }, t); sfx(t, 'whoosh', .5); sfx(t + 1.0, 'ding', .8); }
      else { tl.fromTo(e, { opacity: 0, y: 70 }, { opacity: 1, y: 0, duration: 1.0, ease: 'power2.out', immediateRender: false }, t); sfx(t + .3, 'ding', .8); } });
    if (V == '2') { const sw = el('div', '', { position: 'absolute', left: '380px', top: '270px', width: '120px', height: '460px', background: 'linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.55),rgba(255,255,255,0))', opacity: 0, zIndex: 5, filter: 'blur(6px)' }); cam.appendChild(sw); const ts = 5.8; sfx(ts, 'whoosh', .6);
      tl.fromTo(sw, { opacity: 1, x: 0 }, { x: 1400, duration: 1.4, ease: 'power1.inOut', immediateRender: false }, ts); tl.to(sw, { opacity: 0, duration: .2 }, ts + 1.4); tl.to(cards, { boxShadow: '0 0 70px rgba(255,210,90,.5)', y: -8, duration: .6, stagger: .12 }, ts); sfx(ts + 1.0, 'bell', .6); } }
  else { const cs = defs.map(([t, sub, c], i) => { const e = el('div', '', { position: 'absolute', left: (CX(i) - 70) + 'px', top: '380px', width: '140px', height: '140px', borderRadius: '50%', background: c, color: '#10161c', display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: '6px', font: '900 70px ' + F, opacity: 0, boxShadow: '0 0 40px ' + c + '88' }, String(i + 1)); cam.appendChild(e); return e; });
    const nm = defs.map(([t, sub, c], i) => { const e = el('div', '', { position: 'absolute', left: (CX(i) - 150) + 'px', top: '545px', width: '300px', textAlign: 'center', font: '800 40px ' + F, color: '#fff', opacity: 0 }, t); cam.appendChild(e); return e; });
    cs.forEach((e, i) => { const t = .6 + i * 1.0; tl.fromTo(e, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .7, ease: 'back.out(1.8)', immediateRender: false }, t); soft(tl, nm[i], t + .2, .6, 10); sfx(t, 'ding', .8); });
    const NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg'); sv.setAttribute('width', 1920); sv.setAttribute('height', 1080); Object.assign(sv.style, { position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }); cam.appendChild(sv); sv.style.zIndex = 0;
    const ln = []; for (let i = 0; i < 3; i++) { const l = document.createElementNS(NS, 'line'); l.setAttribute('x1', CX(i) + 70); l.setAttribute('x2', CX(i + 1) - 70); l.setAttribute('y1', 450); l.setAttribute('y2', 450); l.setAttribute('stroke', '#fff'); l.setAttribute('stroke-width', 6); l.setAttribute('stroke-linecap', 'round'); l.style.strokeDasharray = 160; l.style.strokeDashoffset = 160; sv.appendChild(l); ln.push(l); tl.fromTo(l, { strokeDashoffset: 160 }, { strokeDashoffset: 0, duration: .5, immediateRender: false }, 4.6 + i * .35); }
    sfx(4.6, 'swell', .5); const tj = 6.0;   // 네 원이 가운데로 모여 이어짐
    cs.forEach((e, i) => { tl.to(e, { x: (1140 + (i - 1.5) * 170) - CX(i), duration: 1.3, ease: 'power3.inOut' }, tj); tl.to(nm[i], { opacity: 0, duration: .5 }, tj); });
    ln.forEach((l, i) => { tl.to(l, { attr: { x1: 1140 + (i - 1.5) * 170 + 70, x2: 1140 + (i - .5) * 170 - 70 }, duration: 1.3, ease: 'power3.inOut' }, tj); }); sfx(tj + 1.2, 'bell', .7);
    tl.to(cs, { boxShadow: '0 0 90px rgba(255,255,255,.7)', duration: .6 }, tj + 1.3); }
  soft(tl, cap, vo.s, .9, 14);
  tl.fromTo(cam, { scale: 1 }, { scale: 1.02, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(cam, { opacity: 0, duration: .5 }, T.total - .5); }
BUILDERS.c15f_mt = (tl, T) => c15fm(tl, T, new URLSearchParams(location.search).get('pv'));
// 마무리 카드 「트랜스포머」 안: 왼쪽 표시가 가로로 펼쳐져 큰 카드로 변신 → 사라지고 가운데 글귀가 「뽕」(2026-12-08 사용자)
BUILDERS.c15f_tf = (tl, T) => { const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); gsap.set([bl, ct], { opacity: 1 }); const vo = LN('w15_end');
  const lp = pool(cam, 960, 540, 800); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.5 }, 0);
  const cap = el('div', '', { position: 'absolute', left: '0px', width: '1920px', top: '360px', textAlign: 'center', font: '900 104px/1.35 ' + F, color: '#fff', opacity: 0, transformOrigin: '50% 50%' }, '<span style="color:#ff4fa3">4</span>가지 도전,<br>이제 <span style="color:#ff4fa3">같이</span> 해 보면 어떨까요?'); cam.appendChild(cap);
  const ring = el('div', '', { position: 'absolute', left: '760px', top: '340px', width: '400px', height: '400px', borderRadius: '50%', border: '8px solid #fff', boxSizing: 'border-box', opacity: 0 }); cam.appendChild(ring);
  const tp = Math.max(vo.s - .15, V11 ? 4.3 : 5.2), PVN = +(new URLSearchParams(location.search).get('pv') || 0);
  window.__C15 = { cap, ring, tp };   // 12-12: 변신 새 시안(pv=4·5·6)이 글자를 직접 움직임. 퍼지는 고리는 새 시안에서 없앰(규칙: 퍼지는 원 금지)
  if (PVN >= 4) { ring.style.display = 'none'; }
  else {
  tl.fromTo(cap, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(2.6)', immediateRender: false }, tp); sfx(tp, 'pop', 1.0); sfx(tp + .05, 'bell', .5);
  tl.fromTo(ring, { opacity: .9, scale: .2 }, { opacity: 0, scale: 3.4, duration: .9, ease: 'power2.out', immediateRender: false }, tp); }
  tl.fromTo(cam, { scale: 1 }, { scale: 1.02, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(cam, { opacity: 0, duration: .5 }, T.total - .5); };


// ---- 2막 변신 효과 시안 6가지(fx1~fx6): 사용자 요청 2026-12-08, 저해상도 확인용 ----
function fxBase() { const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); gsap.set([bl, ct], { opacity: 1 }); return { S, cam, F }; }
const fxPhone = (cam, img, o) => { const ph = el('div', '', Object.assign({ position: 'absolute', left: '765px', top: '110px', width: '390px', height: '845px', borderRadius: '56px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)' }, o || {})), sc = el('div', '', { width: '100%', height: '100%', borderRadius: '44px', overflow: 'hidden' }), im = el('img', '', { width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }); im.src = 'stills/' + img + '.png'; sc.appendChild(im); ph.appendChild(sc); cam.appendChild(ph); return ph; };
const FXC = ['#ffd25a', '#6fe0b8', '#6aa8ff', '#ff4fa3'], FXN = ['미션', '통독', '필사', '365'];
// fx1: 이음새 — 진행 표시의 불이 빛줄기로 다음 칸에 흘러 옮겨 감
BUILDERS.fx1 = (tl, T) => { const { S, cam, F } = fxBase(); fxPhone(cam, 'app_read_home', { opacity: .55 });
  const Y0 = 374, DY = 104, X = 100, R = 23, circ = [], pill = [];
  cam.appendChild(el('div', '', { position: 'absolute', left: (X - 3.5) + 'px', top: Y0 + 'px', width: '7px', height: DY * 3 + 'px', borderRadius: '4px', background: 'rgba(255,255,255,.22)' }));
  for (let i = 0; i < 4; i++) { const y = Y0 + i * DY, on = i == 0, c = FXC[i];
    const a = el('div', '', { position: 'absolute', left: (X - R) + 'px', top: (y - R) + 'px', width: 2 * R + 'px', height: 2 * R + 'px', borderRadius: '50%', background: on ? c : '#2a3340', boxShadow: on ? '0 0 26px ' + c : '0 0 0px ' + c + '00', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '900 ' + R + 'px ' + F, color: '#10161c', paddingTop: '2px' }, String(i + 1)); cam.appendChild(a); circ.push(a);
    const p = el('div', '', { position: 'absolute', left: (X + 40) + 'px', top: (y - 32) + 'px', width: '189px', height: '65px', borderRadius: '17px', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '900 47px ' + F, background: on ? c : c + '00', color: on ? '#10161c' : 'rgba(255,255,255,.75)', border: '3px solid ' + (on ? c : c + '99'), boxShadow: on ? '0 0 26px ' + c + '88' : '0 0 0px ' + c + '00' }, FXN[i]); cam.appendChild(p); pill.push(p); }
  const sw = (t, i, on) => { const c = FXC[i]; tl.to(circ[i], { background: on ? c : '#2a3340', boxShadow: on ? '0 0 26px ' + c : '0 0 0px ' + c + '00', duration: .35 }, t); tl.to(pill[i], { background: on ? c : c + '00', color: on ? '#10161c' : 'rgba(255,255,255,.75)', borderColor: on ? c : c + '99', boxShadow: on ? '0 0 26px ' + c + '88' : '0 0 0px ' + c + '00', duration: .35 }, t); };
  [[0, 1, 1.0], [1, 2, 3.0]].forEach(([a, b, t]) => { const y0 = Y0 + a * DY, y1 = Y0 + b * DY;
    const tr = el('div', '', { position: 'absolute', left: (X - 5) + 'px', top: y0 + 'px', width: '10px', height: DY + 'px', borderRadius: '5px', background: 'linear-gradient(180deg,' + FXC[a] + ',' + FXC[b] + ')', transformOrigin: '50% 0', opacity: 0 }); cam.appendChild(tr);
    const cm = el('div', '', { position: 'absolute', left: (X - 13) + 'px', top: (y0 - 13) + 'px', width: '26px', height: '26px', borderRadius: '50%', background: '#fff', boxShadow: '0 0 40px 14px ' + FXC[b], opacity: 0, zIndex: 5 }); cam.appendChild(cm);
    tl.fromTo(tr, { opacity: 1, scaleY: 0 }, { scaleY: 1, duration: 1.0, ease: 'power2.inOut', immediateRender: false }, t); tl.fromTo(cm, { opacity: 1, y: 0 }, { y: DY, duration: 1.0, ease: 'power2.inOut', immediateRender: false }, t); sfx(t, 'whoosh', .6);
    sw(t + .1, a, false); sw(t + 1.0, b, true); tl.to([tr, cm], { opacity: 0, duration: .3 }, t + 1.1); sfx(t + 1.0, 'ding', .8); }); };
// fx2: 11a 표지 글자 「4가지 도전」이 네 조각으로 쪼개져 네 카드가 됨
BUILDERS.fx2 = (tl, T) => { const { S, cam, F } = fxBase(); const parts = ['4', '가지', '도', '전'], defs = [['성경미션', '말씀 · 퀴즈 · 기도 · 암송', 62], ['성경통독', '내 속도로 읽기', 62], ['성경필사', '말씀 따라 쓰기', 62], ['365축복기도', '자녀를 위한 기도', 54]];
  const row = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '440px', textAlign: 'center', font: '900 150px ' + F, color: '#fff', whiteSpace: 'nowrap' }); cam.appendChild(row);
  const sp = parts.map((t, i) => { const e = el('span', '', { display: 'inline-block', margin: '0 22px', opacity: 0 }, t); row.appendChild(e); return e; }); sp.forEach((e, i) => soft(tl, e, .3 + i * .15, .7, 16));
  const cards = defs.map(([t, sub, fs], i) => { const x = 300 + i * 440, c = FXC[i], e = el('div', '', { position: 'absolute', left: (x - 200) + 'px', top: '300px', width: '400px', height: '420px', borderRadius: '36px', background: c + '29', border: '5px solid ' + c, boxSizing: 'border-box', textAlign: 'center', boxShadow: '0 0 40px ' + c + '29', opacity: 0 }, '<div style="width:84px;height:84px;display:flex;align-items:center;justify-content:center;padding-top:5px;margin:44px auto 0;border-radius:50%;background:' + c + ';color:#10161c;font:900 52px ' + F + '">' + (i + 1) + '</div><div style="height:80px;line-height:80px;font:900 ' + fs + 'px/80px ' + F + ';color:#fff;margin-top:36px;white-space:nowrap">' + t + '</div><div style="font:600 30px ' + F + ';color:#cfe3f5;margin-top:22px">' + sub + '</div>'); cam.appendChild(e); return e; });
  const RB = row.getBoundingClientRect ? null : null;
  sp.forEach((e, i) => { const cx = 300 + i * 440, ox = e.offsetLeft + e.offsetWidth / 2 + 0, oy = 440 + 90; tl.to(e, { x: cx - (e.offsetLeft + e.offsetWidth / 2), y: 510 - 530, scale: .5, opacity: 0, duration: 1.1, ease: 'power3.inOut' }, 2.0 + i * .2); sfx(2.0 + i * .2, 'whoosh', .5); });
  cards.forEach((e, i) => { tl.fromTo(e, { opacity: 0, scale: .55 }, { opacity: 1, scale: 1, duration: .8, ease: 'back.out(1.5)', immediateRender: false }, 2.7 + i * .2); sfx(2.9 + i * .2, 'ding', .7); }); };
// fx3: 12 폰의 미션 네 칸이 네 개의 「완료」 도장으로 변신
BUILDERS.fx3 = (tl, T) => { const { S, cam, F } = fxBase(); const ph = fxPhone(cam, 'app_mission_family');
  const pos = [[782, 272], [970, 272], [782, 472], [970, 472]], tiles = pos.map(([x, y], i) => { const e = el('div', '', { position: 'absolute', left: x + 'px', top: y + 'px', width: '178px', height: '198px', borderRadius: '22px', background: 'rgba(52,211,153,.22)', border: '5px solid #34d399', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 44px ' + F, color: '#34d399', opacity: 0, zIndex: 5 }, ''); cam.appendChild(e); return e; });
  tiles.forEach((e, i) => tl.fromTo(e, { opacity: 0, scale: .9 }, { opacity: 1, scale: 1, duration: .5, immediateRender: false }, .6 + i * .25));
  tl.to(ph, { opacity: 0, scale: .94, duration: 1.0, ease: 'power2.in' }, 2.2);
  tiles.forEach((e, i) => { const t = 2.4 + i * .25; tl.to(e, { left: 620 + i * 190, top: 340, width: 150, height: 150, borderRadius: 75, duration: 1.0, ease: 'power3.inOut', background: 'rgba(52,211,153,.10)' }, t); tl.call(() => { e.textContent = '완료'; }, null, t + 1.0); tl.fromTo(e, { scale: 1.5 }, { scale: 1, duration: .3, ease: 'power3.out', immediateRender: false }, t + 1.0); sfx(t + 1.0, 'stamp', .8); });
  const w = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '600px', textAlign: 'center', font: '700 64px ' + F, color: '#fff' }, '도장'); cam.appendChild(w); soft(tl, w, 4.3, .7, 14); };
// fx4: 도장 네 개가 새싹으로 자람(믿음이 자랍니다)
BUILDERS.fx4 = (tl, T) => { const { S, cam, F } = fxBase(); const st = [0, 1, 2, 3].map(i => { const e = el('div', '', { position: 'absolute', left: (620 + i * 190) + 'px', top: '440px', width: '150px', height: '150px', borderRadius: '50%', border: '7px solid #34d399', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 44px ' + F, color: '#34d399', background: 'rgba(52,211,153,.10)' }, '완료'); cam.appendChild(e); return e; });
  st.forEach((e, i) => { const cx = 695 + i * 190, t = 1.0 + i * .35;
    tl.to(e, { scale: .3, duration: .6, ease: 'power2.in', color: 'rgba(52,211,153,0)', background: '#34d399' }, t);
    const stem = el('div', '', { position: 'absolute', left: (cx - 5) + 'px', top: '515px', width: '10px', height: '0px', borderRadius: '5px', background: 'linear-gradient(180deg,#6fe0b8,#34d399)', transformOrigin: '50% 100%' }); cam.appendChild(stem);
    tl.to(stem, { top: 515 - 150, height: 150, duration: .9, ease: 'power2.out' }, t + .5);
    [-1, 1].forEach(sd => { const lf = el('div', '', { position: 'absolute', left: (cx + (sd < 0 ? -62 : 4)) + 'px', top: (515 - 150 + 22) + 'px', width: '58px', height: '30px', borderRadius: '30px 0 30px 0', background: '#6fe0b8', transformOrigin: sd < 0 ? '100% 100%' : '0 100%', opacity: 0, transform: sd < 0 ? 'scaleX(-1)' : 'none' }); cam.appendChild(lf);
      tl.fromTo(lf, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(2)', immediateRender: false }, t + 1.2); }); sfx(t + 1.2, 'ding', .6); });
  const f = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '700px', textAlign: 'center', font: '800 92px ' + F, color: '#fff' }, '<span style="color:#6fe0b8">믿음</span>이 자랍니다.'); cam.appendChild(f); soft(tl, f, 3.6, 1.0, 16); };
// fx5: 13 진도율 원이 폰에서 화면 가운데로 떠올라 차오른 뒤 돌아감
BUILDERS.fx5 = (tl, T) => { const { S, cam, F } = fxBase(); const ph = fxPhone(cam, 'app_read_home');
  const ring = el('div', '', { position: 'absolute', left: (960 - 170) + 'px', top: (540 - 170) + 'px', width: '340px', height: '340px', borderRadius: '50%', opacity: 0, zIndex: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 80px rgba(111,224,184,.35)' }); cam.appendChild(ring);
  const inner = el('div', '', { width: '270px', height: '270px', borderRadius: '50%', background: '#07120d', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', font: '900 90px ' + F, color: '#fff' }); ring.appendChild(inner);
  const lab = el('div', '', { font: '700 34px ' + F, color: '#6fe0b8' }, '진도율'); inner.appendChild(lab); const num = el('div', '', {}, '0%'); inner.insertBefore(num, lab);
  const o = { p: 0 }; const paint = () => { ring.style.background = 'conic-gradient(#6fe0b8 ' + o.p + '%, rgba(255,255,255,.14) 0)'; num.textContent = Math.round(o.p) + '%'; }; paint();
  tl.to(ph, { opacity: .25, duration: .8 }, .4);
  tl.fromTo(ring, { opacity: 0, scale: .25, x: -128, y: -250 }, { opacity: 1, scale: 1, x: 0, y: 0, duration: 1.0, ease: 'back.out(1.4)', immediateRender: false }, .5); sfx(.5, 'whoosh', .7);
  tl.to(o, { p: 24, duration: 1.8, ease: 'power2.out', onUpdate: paint }, 1.5); sfx(3.4, 'ding', .8);
  tl.to(ring, { opacity: 0, scale: .25, x: -128, y: -250, duration: .9, ease: 'power2.in' }, 4.0); tl.to(ph, { opacity: 1, duration: .8 }, 4.2); };
// fx6: 14 틀린 글자가 빨갛게 변하고, 고치면 원래 색으로 돌아옴
BUILDERS.fx6 = (tl, T) => { const { S, cam, F } = fxBase(); const box = el('div', '', { position: 'absolute', left: '260px', top: '380px', width: '1400px', height: '260px', borderRadius: '36px', background: 'rgba(255,255,255,.06)', border: '4px solid rgba(255,255,255,.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 108px ' + F, color: '#fff', whiteSpace: 'nowrap', gap: '0' }); cam.appendChild(box);
  const pre = el('span', '', { opacity: 0 }, '하나님이 세상'), slot = el('span', '', { position: 'relative', display: 'inline-block', width: '110px', height: '130px' }), post = el('span', '', { opacity: 0 }, ' 사랑하사');
  const bad = el('span', '', { position: 'absolute', left: 0, top: 0, width: '110px', textAlign: 'center', color: '#ff3b3b', opacity: 0 }, '늘'), good = el('span', '', { position: 'absolute', left: 0, top: 0, width: '110px', textAlign: 'center', color: '#fff', opacity: 0 }, '을'); slot.appendChild(bad); slot.appendChild(good); [pre, slot, post].forEach(e => box.appendChild(e));
  soft(tl, pre, .4, .6, 10); soft(tl, post, .4, .6, 10);
  tl.fromTo(bad, { opacity: 0, scale: 1.4 }, { opacity: 1, scale: 1, duration: .3, ease: 'power3.out', immediateRender: false }, 1.2); sfx(1.3, 'stamp', .6);
  tl.to(bad, { x: 6, duration: .06, yoyo: true, repeat: 5 }, 1.5); tl.to(box, { borderColor: '#ff3b3b', duration: .3 }, 1.2);
  const cap = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '720px', textAlign: 'center', font: '800 72px ' + F, color: '#fff', opacity: 0 }, '틀린 글자는 <span style="color:#ff3b3b">빨갛게</span> 알려 줘요'); cam.appendChild(cap); soft(tl, cap, 1.8, .7, 12);
  tl.to(bad, { opacity: 0, duration: .25 }, 3.2); tl.fromTo(good, { opacity: 0, scale: 1.3 }, { opacity: 1, scale: 1, duration: .35, ease: 'back.out(2)', immediateRender: false }, 3.25); tl.to(box, { borderColor: 'rgba(255,255,255,.18)', duration: .4 }, 3.2); sfx(3.3, 'ding', .8); };


// ---- 도장 → 새싹 이어 붙인 변신 시안 3가지(mA 빛 알갱이 · mB 땅에 심기 · mC 덩굴 한 줄기) ----
function mergeM(tl, T, V) { const { S, cam, F } = fxBase(); const ph = fxPhone(cam, 'app_mission_family'), G = '#34d399', G2 = '#6fe0b8';
  const pos = [[782, 272], [970, 272], [782, 472], [970, 472]], cx = i => 645 + i * 210, cy = V == 'B' ? 360 : 440;
  const tiles = pos.map(([x, y]) => { const e = el('div', '', { position: 'absolute', left: x + 'px', top: y + 'px', width: '178px', height: '198px', borderRadius: '22px', background: 'rgba(52,211,153,.22)', border: '5px solid ' + G, boxSizing: 'border-box', opacity: 0, zIndex: 5 }); cam.appendChild(e); return e; });
  tiles.forEach((e, i) => tl.fromTo(e, { opacity: 0, scale: .9 }, { opacity: 1, scale: 1, duration: .4, immediateRender: false }, .3 + i * .15));
  tl.to(ph, { opacity: 0, duration: 1.2, ease: 'power2.in' }, 1.2);
  const stamps = [0, 1, 2, 3].map(i => { const e = el('div', '', { position: 'absolute', left: (cx(i) - 75) + 'px', top: (cy - 75) + 'px', width: '150px', height: '150px', borderRadius: '50%', border: '7px solid ' + G, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 44px ' + F, color: G, background: 'rgba(52,211,153,.10)', opacity: 0, zIndex: 6 }, '완료'); cam.appendChild(e); return e; });
  const glow = el('div', '', { position: 'absolute', left: '360px', top: '200px', width: '1200px', height: '700px', borderRadius: '50%', background: 'radial-gradient(closest-side,rgba(111,224,184,.30),rgba(111,224,184,0))', opacity: 0, zIndex: 1 }); cam.appendChild(glow);
  tl.to(glow, { opacity: 1, duration: 2.0 }, 3.0);
  // 1) 미션 네 칸 → 빛 알갱이 → 도장
  tiles.forEach((e, i) => { const t = 1.6 + i * .2; tl.to(e, { opacity: 0, scale: .4, duration: .8, ease: 'power2.in', left: cx(i) - 89, top: cy - 99 }, t);
    for (let k = 0; k < (V == 'A' ? 10 : 5); k++) { const a = k * 2.4 + i, p = el('div', '', { position: 'absolute', left: (pos[i][0] + 89) + 'px', top: (pos[i][1] + 99) + 'px', width: '14px', height: '14px', borderRadius: '50%', background: G2, boxShadow: '0 0 18px ' + G2, opacity: 0, zIndex: 7 }); cam.appendChild(p);
      tl.fromTo(p, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .2, immediateRender: false }, t + .1 + k * .04);
      tl.to(p, { x: cx(i) - pos[i][0] - 89 + Math.cos(a) * 60, y: cy - pos[i][1] - 99 + Math.sin(a) * 60, duration: 1.1, ease: 'power3.inOut' }, t + .2 + k * .04); tl.to(p, { opacity: 0, duration: .25 }, t + 1.3 + k * .04); }
    tl.fromTo(stamps[i], { opacity: 0, scale: 1.6 }, { opacity: 1, scale: 1, duration: .35, ease: 'power3.out', immediateRender: false }, t + 1.3); sfx(t + 1.3, 'stamp', .7); });
  // 2) 도장 → 새싹(끊김 없이)
  const ts = 3.8;
  if (V == 'B') { const gy = 700, soil = el('div', '', { position: 'absolute', left: '420px', top: gy + 'px', width: '1080px', height: '8px', borderRadius: '4px', background: 'linear-gradient(90deg,rgba(120,85,50,0),#8a6a45,rgba(120,85,50,0))', opacity: 0, zIndex: 2 }); cam.appendChild(soil); tl.to(soil, { opacity: 1, duration: .6 }, ts - .4); }
  if (V == 'C') { const vn = el('div', '', { position: 'absolute', left: (cx(0) - 40) + 'px', top: '690px', width: (cx(3) - cx(0) + 80) + 'px', height: '7px', borderRadius: '4px', background: 'linear-gradient(90deg,' + G + ',' + G2 + ')', boxShadow: '0 0 20px ' + G2, transformOrigin: '0 50%', opacity: 0, zIndex: 2 }); cam.appendChild(vn); tl.fromTo(vn, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: 1.4, ease: 'power2.inOut', immediateRender: false }, ts - .3); sfx(ts - .3, 'whoosh', .6); }
  [0, 1, 2, 3].forEach(i => { const t = ts + i * .3, x = cx(i), base = V == 'A' ? cy + 70 : 700, H = V == 'A' ? 190 : 220;
    if (V == 'B') { tl.to(stamps[i], { y: base - cy, scale: .35, duration: .8, ease: 'power2.in' }, t); sfx(t + .8, 'stamp', .6);
      const rp = el('div', '', { position: 'absolute', left: (x - 20) + 'px', top: (base - 8) + 'px', width: '40px', height: '16px', borderRadius: '50%', border: '3px solid ' + G2, opacity: 0, zIndex: 3 }); cam.appendChild(rp); tl.fromTo(rp, { opacity: 1, scale: .3 }, { opacity: 0, scale: 3.2, duration: .8, ease: 'power2.out', immediateRender: false }, t + .8); }
    else if (V == 'C') tl.to(stamps[i], { y: base - cy - 40, scale: .3, duration: .9, ease: 'power2.inOut' }, t);
    else tl.to(stamps[i], { scale: .3, duration: .8, ease: 'power2.in' }, t);
    const t2 = t + (V == 'B' ? .8 : .6), top = base - H;
    const stem = el('div', '', { position: 'absolute', left: (x - 5) + 'px', top: base + 'px', width: '10px', height: '0px', borderRadius: '5px', background: 'linear-gradient(180deg,' + G2 + ',' + G + ')', zIndex: 4 }); cam.appendChild(stem);
    tl.to(stem, { top: top, height: H, duration: 1.1, ease: 'power2.out' }, t2);
    if (V != 'B') tl.to(stamps[i], { y: (top - cy) + (V == 'A' ? 0 : 0), duration: 1.1, ease: 'power2.out' }, t + .6);
    [-1, 1].forEach(sd => { const lf = el('div', '', { position: 'absolute', left: (x + (sd < 0 ? -68 : 4)) + 'px', top: (top + 26) + 'px', width: '64px', height: '34px', borderRadius: '34px 0 34px 0', background: G2, boxShadow: '0 0 16px ' + G2, transformOrigin: sd < 0 ? '100% 100%' : '0 100%', opacity: 0, zIndex: 4, transform: sd < 0 ? 'scaleX(-1)' : 'none' }); cam.appendChild(lf);
      tl.fromTo(lf, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(2)', immediateRender: false }, t2 + 1.0); });
    tl.to(stamps[i], { opacity: 0, duration: .4 }, t2 + 1.1); sfx(t2 + 1.0, 'ding', .5);
    for (let k = 0; k < 4; k++) { const sp = el('div', '', { position: 'absolute', left: (x - 5 + (k - 1.5) * 18) + 'px', top: (top + 10) + 'px', width: '8px', height: '8px', borderRadius: '50%', background: '#fff7c8', boxShadow: '0 0 14px #ffe98a', opacity: 0, zIndex: 5 }); cam.appendChild(sp);
      tl.fromTo(sp, { opacity: 0, y: 0 }, { opacity: 1, y: -70 - k * 14, duration: .8, ease: 'power1.out', immediateRender: false }, t2 + 1.2 + k * .1); tl.to(sp, { opacity: 0, duration: .5 }, t2 + 1.8 + k * .1); } });
  const f = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '830px', textAlign: 'center', font: '800 84px ' + F, color: '#fff', zIndex: 9 }, '<span style="color:' + G2 + '">믿음</span>이 자랍니다.'); cam.appendChild(f); soft(tl, f, ts + 3.0, 1.0, 16); }
BUILDERS.mA = (tl, T) => mergeM(tl, T, 'A'); BUILDERS.mB = (tl, T) => mergeM(tl, T, 'B'); BUILDERS.mC = (tl, T) => mergeM(tl, T, 'C');


// ---- 도장 → 새싹 이어 붙인 변신 2차 시안(실제 폰 화면에서 도장 → 까매짐 → 도장이 똑똑 떨어져 한 줄 → 마법 변신) nA 별가루 · nB 빛 기둥 · nC 회전 섬광 ----
const sfx0 = (...a) => sfx(...a);
function mergeN(tl, T, V, o) { o = o || {}; const O = o.O || 0, { S, cam, F } = o.S ? o : fxBase(), G = '#34d399', G2 = '#6fe0b8'; const sfx = (t, ...a) => sfx0(t + O, ...a);
  if (O) tl = new Proxy(tl, { get(t, k) { if (k == 'to' || k == 'fromTo') return (...a) => { a[a.length - 1] += O; return t[k](...a); }; const f = t[k]; return typeof f == 'function' ? f.bind(t) : f; } });
  let ph, ov, P;
  if (o.ph) { ph = o.ph; ov = el('div', '', { position: 'absolute', left: '779px', top: '124px', width: '362px', height: '817px', borderRadius: '44px', overflow: 'hidden', opacity: 0, zIndex: 6 }); const im2 = el('img', '', { width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top' }); im2.src = 'stills/app_mission_today.png'; ov.appendChild(im2); cam.appendChild(ov); tl.to(ov, { opacity: 1, duration: .8 }, .1);
    const Kk = 817 / 2093, xo = (1080 * Kk - 362) / 2; P = [[410, 496], [904, 496], [410, 1061], [904, 1061]].map(([x, y]) => [779 + x * Kk - xo, 124 + y * Kk]); }
  else { ph = el('div', '', { position: 'absolute', left: '765px', top: '175px', width: '390px', height: '729px', borderRadius: '50px', background: '#11171a', padding: '14px', boxSizing: 'border-box', boxShadow: '0 50px 90px rgba(0,0,0,.45)', opacity: 0 }); const sc = el('div', '', { width: '100%', height: '100%', borderRadius: '38px', overflow: 'hidden' }), im = el('img', '', { width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }); im.src = 'stills/app_mission_today.png'; sc.appendChild(im); ph.appendChild(sc); cam.appendChild(ph);
    tl.to(ph, { opacity: 1, duration: .7 }, .1); const K = 362 / 1080; P = [[410, 496], [904, 496], [410, 1061], [904, 1061]].map(([x, y]) => [779 + x * K, 189 + y * K]); }
  const row = i => [645 + i * 210, 640], D = 52;
  const stamps = P.map(([x, y], i) => { const e = el('div', '', { position: 'absolute', left: (x - D / 2) + 'px', top: (y - D / 2) + 'px', width: D + 'px', height: D + 'px', borderRadius: '50%', border: '4px solid ' + G, boxSizing: 'border-box', background: '#f4fbf8', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 15px ' + F, color: '#0f7b63', opacity: 0, zIndex: 8 }, '완료'); cam.appendChild(e); return e; });
  stamps.forEach((e, i) => { const t = 1.2 + i * .55; tl.fromTo(e, { opacity: 0, scale: 2.2 }, { opacity: 1, scale: 1, duration: .22, ease: 'power3.in', immediateRender: false }, t); sfx(t + .15, 'stamp', .9); });
  tl.to(ph, { opacity: 0, duration: 1.0, ease: 'power2.in' }, 3.9);   // 나머지 화면은 사라지고 도장만 남음
  if (ov) tl.to(ov, { opacity: 0, duration: 1.0, ease: 'power2.in' }, 3.9);
  const glow = el('div', '', { position: 'absolute', left: '360px', top: '300px', width: '1200px', height: '700px', borderRadius: '50%', background: 'radial-gradient(closest-side,rgba(111,224,184,.26),rgba(111,224,184,0))', opacity: 0, zIndex: 1 }); cam.appendChild(glow); tl.to(glow, { opacity: 1, duration: 2 }, 7.0);
  const td = 5.2;   // 똑똑똑 떨어져 한 줄로
  stamps.forEach((e, i) => { const [rx, ry] = row(i), [px, py] = P[i], t = td + i * .45;
    tl.to(e, { x: rx - px, scale: 150 / D, duration: .5, ease: 'power2.out' }, t); tl.to(e, { y: ry - py, duration: .6, ease: 'bounce.out' }, t + .1); sfx(t + .35, 'tick', 1.8); sfx(t + .6, 'stamp', .35); });
  const t0 = 8.0, spark = (x, y, t, n, r, cols) => { for (let k = 0; k < n; k++) { const a = k / n * 6.283, p = el('div', '', { position: 'absolute', left: (x - 6) + 'px', top: (y - 6) + 'px', width: '12px', height: '12px', borderRadius: '50%', background: cols[k % cols.length], boxShadow: '0 0 16px ' + cols[k % cols.length], opacity: 0, zIndex: 12 }); cam.appendChild(p);
    tl.fromTo(p, { opacity: 1, x: 0, y: 0, scale: 1 }, { x: Math.cos(a) * r, y: Math.sin(a) * r, scale: .2, opacity: 0, duration: .9, ease: 'power2.out', immediateRender: false }, t); } };
  stamps.forEach((e, i) => { const [x, y] = row(i), t = t0 + i * .6, base = y + 80, H = 230, top = base - H;
    if (V == 'A') { spark(x, y, t, 14, 130, ['#fff7c8', '#ffe98a', G2]); const rg = el('div', '', { position: 'absolute', left: (x - 80) + 'px', top: (y - 80) + 'px', width: '160px', height: '160px', borderRadius: '50%', border: '4px solid #ffe98a', opacity: 0, zIndex: 11 }); cam.appendChild(rg); tl.fromTo(rg, { opacity: 1, scale: .6 }, { opacity: 0, scale: 2.4, duration: .9, ease: 'power2.out', immediateRender: false }, t); tl.to(e, { scale: .5, duration: .6, ease: 'power2.in' }, t); sfx(t, 'ding', .7); }
    if (V == 'B') { const bm = el('div', '', { position: 'absolute', left: (x - 75) + 'px', top: '0px', width: '150px', height: (y + 75) + 'px', background: 'linear-gradient(180deg,rgba(255,247,200,0),rgba(255,233,138,.55))', opacity: 0, zIndex: 3 }); cam.appendChild(bm); tl.fromTo(bm, { opacity: 0 }, { opacity: 1, duration: .35, yoyo: true, repeat: 1, immediateRender: false }, t - .1);
      const rn = el('div', '', { position: 'absolute', left: (x - 95) + 'px', top: (y - 95) + 'px', width: '190px', height: '190px', borderRadius: '50%', border: '4px dashed #ffe98a', opacity: 0, zIndex: 11 }); cam.appendChild(rn); tl.fromTo(rn, { opacity: 1, scale: 1.3, rotation: 0 }, { opacity: 0, scale: .4, rotation: 300, duration: 1.0, ease: 'power2.in', immediateRender: false }, t); tl.to(e, { scale: .5, duration: .9, ease: 'power2.in' }, t + .1); sfx(t, 'swell', .5); }
    if (V == 'C') { const fl = el('div', '', { position: 'absolute', left: (x - 60) + 'px', top: (y - 60) + 'px', width: '120px', height: '120px', borderRadius: '50%', background: 'radial-gradient(#fff,rgba(255,255,255,0) 70%)', opacity: 0, zIndex: 12 }); cam.appendChild(fl);
      tl.to(e, { rotation: 360, scale: .5, duration: .8, ease: 'power2.inOut' }, t); tl.fromTo(fl, { opacity: 1, scale: .3 }, { opacity: 0, scale: 3.5, duration: .7, ease: 'power2.out', immediateRender: false }, t + .7); spark(x, y, t + .75, 10, 150, ['#ffd25a', '#ff4fa3', '#6aa8ff', G2, '#fff']); sfx(t + .7, 'whoosh', .6); sfx(t + .8, 'ding', .7); }
    const t2 = t + (V == 'A' ? .5 : V == 'B' ? .9 : .8), stem = el('div', '', { position: 'absolute', left: (x - 5) + 'px', top: base + 'px', width: '10px', height: '0px', borderRadius: '5px', background: 'linear-gradient(180deg,' + G2 + ',' + G + ')', boxShadow: '0 0 14px ' + G2, zIndex: 4 }); cam.appendChild(stem);
    tl.to(stem, { top: top, height: H, duration: 1.2, ease: 'power2.out' }, t2); tl.to(e, { y: (top - y), duration: 1.2, ease: 'power2.out' }, t2);
    for (let k = 0; k < 5; k++) { const sp = el('div', '', { position: 'absolute', left: (x - 4 + (k % 2 ? 14 : -14)) + 'px', top: (base) + 'px', width: '8px', height: '8px', borderRadius: '50%', background: '#fff7c8', boxShadow: '0 0 12px #ffe98a', opacity: 0, zIndex: 5 }); cam.appendChild(sp); tl.fromTo(sp, { opacity: 1, y: 0 }, { y: -H + k * 20, opacity: 0, duration: 1.0, ease: 'power1.out', immediateRender: false }, t2 + k * .12); }
    [-1, 1].forEach(sd => { const lf = el('div', '', { position: 'absolute', left: (x + (sd < 0 ? -68 : 4)) + 'px', top: (top + 26) + 'px', width: '64px', height: '34px', borderRadius: '34px 0 34px 0', background: G2, boxShadow: '0 0 16px ' + G2, transformOrigin: sd < 0 ? '100% 100%' : '0 100%', opacity: 0, zIndex: 4, transform: sd < 0 ? 'scaleX(-1)' : 'none' }); cam.appendChild(lf); tl.fromTo(lf, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(2)', immediateRender: false }, t2 + 1.0); });
    tl.to(e, { opacity: 0, duration: .4 }, t2 + 1.1); sfx(t2 + 1.0, 'ding', .5); });
  const f = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '850px', textAlign: 'center', font: '800 84px ' + F, color: '#fff', zIndex: 9 }, '<span style="color:' + G2 + '">믿음</span>이 자랍니다.'); cam.appendChild(f); soft(tl, f, o.O ? LN('w12n_06').s + 1.3 - O : t0 + 3.9, 1.0, 16); }
BUILDERS.nA = (tl, T) => mergeN(tl, T, 'A'); BUILDERS.nA2 = (tl, T) => mergeN(tl, T, 'A'); BUILDERS.nB = (tl, T) => mergeN(tl, T, 'B'); BUILDERS.nC = (tl, T) => mergeN(tl, T, 'C');


// ---- 2막 처음 0~20초 개선 시안(2막 제목 + 4가지 도전 소개를 한 장면으로): opA 글자가 상자로 · opB 글자 없이 상자 세기 · opC 제목이 머리글로 남음 ----
function opening(tl, T, V) { const C4 = ['#ffd25a', '#6fe0b8', '#6aa8ff', '#ff4fa3'], DL = [0, 1.2, 2.5, 3.8];
  window.__PRE = ({ S, cam, F, t0, cards, defs }) => { const a2 = LN('act_2'), ghosts = [0, 1, 2, 3].map(i => { const g = el('div', '', { position: 'absolute', left: (300 + i * 440 - 200) + 'px', top: '300px', width: '400px', height: '420px', borderRadius: '36px', border: '5px dashed ' + C4[i] + 'aa', boxSizing: 'border-box', opacity: 0 }); cam.appendChild(g); return g; });
    ghosts.forEach((g, i) => tl.to(g, { opacity: 0, duration: .4 }, t0 + DL[i] + .3));
    if (V == 'A') { const row = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '440px', textAlign: 'center', font: '900 150px ' + F, color: '#fff', whiteSpace: 'nowrap' }); cam.appendChild(row);
      const sp = ['4', '가지', '도', '전'].map((t, i) => { const e = el('span', '', { display: 'inline-block', margin: ['0 4px 0 22px', '0 22px 0 4px', '0 0 0 22px', '0 22px 0 0'][i], color: i == 0 ? '#ff4fa3' : '', opacity: 0 }, t); row.appendChild(e); return e; }); sp.forEach((e, i) => soft(tl, e, a2.s + .2 + i * .15, .7, 16));
      sp.forEach((e, i) => { const tx = 300 + i * 440 - (e.offsetLeft + e.offsetWidth / 2); tl.to(e, { x: tx, y: 510 - 530, scale: .5, opacity: 0, duration: 1.1, ease: 'power3.inOut' }, t0 - 1.3 + i * .2); sfx(t0 - 1.3 + i * .2, 'whoosh', .5); tl.fromTo(ghosts[i], { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.5)', immediateRender: false }, t0 - .5 + i * .2); }); }
    if (V == 'B') ghosts.forEach((g, i) => { const t = a2.s + .6 + i * .6; tl.fromTo(g, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(1.6)', immediateRender: false }, t); sfx(t, 'tick', 1.5); });
    if (V == 'C') { const h = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '440px', textAlign: 'center', font: '900 150px ' + F, color: '#fff', transformOrigin: '50% 50%', opacity: 0 }, '4가지 도전'); cam.appendChild(h); soft(tl, h, a2.s + .2, 1.0, 16); sfx(a2.s + .3, 'bell', .5);
      tl.to(h, { y: -300, scale: .5, duration: 1.2, ease: 'power3.inOut' }, t0 - 1.0); tl.to(h, { opacity: 0, duration: .6 }, T.total - 5.0); } };
  c11f(tl, T, 'Ta'); window.__PRE = null; }
BUILDERS.opA = (tl, T) => opening(tl, T, 'A'); BUILDERS.opB = (tl, T) => opening(tl, T, 'B'); BUILDERS.opC = (tl, T) => opening(tl, T, 'C');

// 12-09 3막 21번 쪽지 주고받기 새 디자인 시안: 가(c21x_a) 시계 원 · 나(c21x_b) 메신저 핑퐁 · 다(c21x_c) 종이비행기 릴레이
function c21x(tl, T, V) {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', a = LN('w25_01'), b = LN('w26_01n'), c = LN('w26_02'), d = LN('w26_03');
  const PK = '#ff4fa3', YL = '#ffd25a', MT = '#6fe0b8', BL = '#6aa8ff', OR = '#ffa66b', PU = '#b49cff';
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); gsap.set([bl, ct], { opacity: 1 });
  const lp = pool(cam, 960, 520, 700); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.5 }, 0);
  const face = (img, x, y, r, col) => { const e = el('div', '', { position: 'absolute', left: (x - r) + 'px', top: (y - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', borderRadius: '50%', overflow: 'hidden', border: '6px solid ' + col, boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 0 26px ' + col + '66', opacity: 0 }, '<img src="assets/' + img + '.png" style="width:100%;height:100%;display:block">'); cam.appendChild(e); return e; };
  const dim = e => gsap.set(e, { filter: 'grayscale(1) brightness(.45)' }), wake = (e, t) => { tl.to(e, { filter: 'grayscale(0) brightness(1)', duration: .4 }, t); tl.fromTo(e, { scale: 1 }, { scale: 1.12, duration: .2, yoyo: true, repeat: 1, immediateRender: false }, t); sfx(t, 'ding', .35); };
  const env = (col, s) => { const e = el('div', '', { position: 'absolute', left: (-40 * s) + 'px', top: (-28 * s) + 'px', width: 80 * s + 'px', height: 56 * s + 'px', borderRadius: '10px', background: '#fffdf7', boxShadow: '0 0 22px ' + col + 'aa', opacity: 0, zIndex: 5 }, '<svg viewBox="0 0 80 56" width="' + 80 * s + '" height="' + 56 * s + '"><path d="M4 6 L40 32 L76 6" fill="none" stroke="' + col + '" stroke-width="4"/></svg>'); cam.appendChild(e); return e; };
  const fly = (e, x1, y1, x2, y2, t, du, arc) => { const o = { p: 0 }; tl.set(e, { opacity: 1 }, t); tl.to(o, { p: 1, duration: du, ease: 'power1.inOut', onUpdate: () => { const p = o.p, mx = (x1 + x2) / 2 + (arc || 0) * (y2 - y1), my = (y1 + y2) / 2 - (arc || 0) * (x2 - x1), q = 1 - p; e.style.transform = 'translate(' + (q * q * x1 + 2 * q * p * mx + p * p * x2) + 'px,' + (q * q * y1 + 2 * q * p * my + p * p * y2) + 'px) rotate(' + (Math.atan2(2 * q * (my - y1) + 2 * p * (y2 - my), 2 * q * (mx - x1) + 2 * p * (x2 - mx)) * 57.3) + 'deg)'; } }, t); tl.to(e, { opacity: 0, duration: .15 }, t + du - .05); sfx(t, 'whoosh', .35); };
  const cap = (html, t, t2) => { if (!new URLSearchParams(location.search).has('cap')) return;   /* 12-12 사용자: 21번 아래 글자 아예 안 보임(되살리려면 &cap=1) */ const e = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '880px', textAlign: 'center', font: '800 64px ' + F, color: '#fff', opacity: 0 }, html); cam.appendChild(e); soft(tl, e, t, .6, 12); if (t2) tl.to(e, { opacity: 0, y: -14, duration: .35 }, t2); return e; };
  const pk = (t, col) => '<span style="color:' + (col || PK) + '">' + t + '</span>';
  cap('한 사람이 ' + pk('깨어나면', YL) + ',', a.s + .1, b.s - .3); cap('받은 응원은, 바로 ' + pk('답장', BL) + '으로', b.s + .1, c.s - .3); cap('주고받을수록 ' + pk('커져요'), c.s + .1, d.s - .3); const D2 = d.s + (HY ? 1.2 : 1.6); cap('잘하는 사람은 더 ' + pk('힘', YL) + '을 얻고', d.s + .1, D2 - .2); cap('멈춘 사람은 ' + pk('다시 일어나요', MT), D2 + .1);
  const boost = (fs, t) => { tl.to(fs, { boxShadow: '0 0 60px #ffd25acc', scale: 1.12, duration: .4, stagger: .05, ease: 'back.out(2)' }, t); tl.to(fs, { scale: 1, boxShadow: '0 0 0px rgba(0,0,0,0)', duration: .5 }, t + 1.2); sfx(t, 'swell', .5); };   // 잘하는 사람이 힘을 얻음(후광은 잠깐만, 14초 전 꺼짐)
  if (V == 'a') {   // 가: 시계 원
    const CX = 960, CY = 470, R = 270, P = [['엄마', BL], ['아빠', OR], ['청소년', MT], ['할머니', PU], ['유년부', YL], ['청년', PK], ['유아부', MT], ['친구', BL]];
    const pt = (i, r) => { const q = -Math.PI / 2 + i * Math.PI / 4; return [CX + r * Math.cos(q), CY + r * Math.sin(q)]; };
    const fs = P.map(([n, col], i) => { const [x, y] = pt(i, R), f = face(n, x, y, 56, col); dim(f); tl.to(f, { opacity: 1, duration: .5 }, .2 + i * .05); return f; });
    const me = face('나', CX, CY, 92, YL); tl.fromTo(me, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.7)', immediateRender: false }, .3);
    const track = el('div', '', { position: 'absolute', left: (CX - R) + 'px', top: (CY - R) + 'px', width: 2 * R + 'px', height: 2 * R + 'px', borderRadius: '50%', border: '3px dashed rgba(255,255,255,.16)', boxSizing: 'border-box', opacity: 0 }); cam.insertBefore(track, cam.firstChild.nextSibling); tl.to(track, { opacity: 1, duration: .6 }, .3);
    const hand = el('div', '', { position: 'absolute', left: CX + 'px', top: (CY - 4) + 'px', width: (R - 150) + 'px', height: '8px', borderRadius: '4px', background: 'linear-gradient(90deg,' + YL + ',' + PK + ')', boxShadow: '0 0 18px ' + PK, transformOrigin: '0 50%', opacity: 0 }); cam.insertBefore(hand, me);
    const t0 = a.s + .5, t1 = a.e - .1; tl.set(hand, { opacity: 1, rotation: -90 }, t0); tl.to(hand, { rotation: 270, duration: t1 - t0, ease: 'none' }, t0); tl.to(hand, { opacity: 0, duration: .3 }, t1);
    P.forEach((_, i) => { if (i == 5) return; const t = t0 + (t1 - t0) * i / 8 + .05, e = env(P[i][1], .55), [x2, y2] = pt(i, R - 80); fly(e, CX, CY, x2, y2, t - .02, .35, 0); wake(fs[i], t + .3); });
    P.forEach((p, i) => { if (i == 5) return; const e = env(p[1], .55), [x1, y1] = pt(i, R - 80), t = b.s + .3 + i * .28; fly(e, x1, y1, CX + (x1 - CX) * .45, CY + (y1 - CY) * .45, t, .5, 0); tl.fromTo(me, { scale: 1 }, { scale: 1.06, duration: .12, yoyo: true, repeat: 1, immediateRender: false }, t + .45); });
    const ring = el('div', '', { position: 'absolute', left: (CX - R - 95) + 'px', top: (CY - R - 95) + 'px', width: 2 * (R + 95) + 'px', height: 2 * (R + 95) + 'px', borderRadius: '50%', padding: '8px', boxSizing: 'border-box', background: 'conic-gradient(' + [YL, MT, BL, PU, PK, YL].join(',') + ')', WebkitMask: 'linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude', opacity: 0 }); cam.insertBefore(ring, track);
    tl.fromTo(ring, { opacity: 0, rotation: -120, scale: .9 }, { opacity: .9, rotation: 0, scale: 1, duration: 1.2, ease: 'power2.out', immediateRender: false }, c.s); sfx(c.s, 'swell', .6);
    tl.to(fs.filter((_, i) => i != 5), { scale: 1.08, duration: .5, ease: 'back.out(2)' }, c.s + .3); tl.to(ring, { opacity: 0, scale: 1.06, duration: .6 }, d.s - .1); boost([me, ...fs.filter((_, i) => i != 5)], d.s + .3);
    const e5 = env(PK, .7), [x5, y5] = pt(5, R - 80); fly(e5, CX, CY, x5, y5, D2, .6, .2); wake(fs[5], D2 + .6); tl.to(fs[5], { y: -24, duration: .35, yoyo: true, repeat: 1, ease: 'power2.out' }, D2 + .7); tl.to(fs[5], { scale: 1.08, duration: .3 }, D2 + 1.4);
  } else if (V == 'b') {   // 나: 메신저 핑퐁(말풍선 꼬리는 말하는 사람 쪽)
    const me = face('나_졸음', 330, 480, 110, YL), mom = face('엄마', 1590, 480, 110, BL), meA = face('나', 330, 480, 110, YL); dim(mom);
    tl.fromTo(me, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.7)', immediateRender: false }, .3); tl.to(mom, { opacity: 1, duration: .6 }, .5); tl.set(me, { opacity: 0 }, a.s + .8); tl.set(meA, { opacity: 1 }, a.s + .8); sfx(a.s + .8, 'ding', .5);
    const col = el('div', '', { position: 'absolute', left: '480px', top: 0, width: '960px', height: '1080px' }); cam.appendChild(col);
    let y = 230; const bub = (side, html, bg, t) => { const L = side == 'L', e = el('div', '', { position: 'absolute', [L ? 'left' : 'right']: '0px', top: y + 'px', padding: '18px 32px', borderRadius: L ? '30px 30px 30px 6px' : '30px 30px 6px 30px', background: bg, color: '#0f1f3a', font: '800 46px ' + F, whiteSpace: 'nowrap', boxShadow: '0 10px 24px rgba(0,0,0,.35)', opacity: 0, transformOrigin: L ? '0% 100%' : '100% 100%' }, html + '<svg width="26" height="22" style="position:absolute;bottom:-2px;' + (L ? 'left:-20px' : 'right:-20px') + '"><path d="' + (L ? 'M26 2 L0 20 L22 20 Z' : 'M0 2 L26 20 L4 20 Z') + '" fill="' + bg + '"/></svg>'); col.appendChild(e);
      const dots = el('div', '', { position: 'absolute', [L ? 'left' : 'right']: '0px', top: y + 'px', padding: '18px 30px', borderRadius: '30px', background: 'rgba(255,255,255,.14)', color: '#fff', font: '900 46px ' + F, opacity: 0 }, '• • •'); col.appendChild(dots); tl.to(dots, { opacity: 1, duration: .15 }, t - .55); tl.to(dots, { opacity: 0, duration: .1 }, t - .05);
      tl.fromTo(e, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(2.2)', immediateRender: false }, t); sfx(t, 'pop', .6); y += 115; return e; };
    const m1 = bub('L', '오늘도 한 장, 같이 읽어요', YL, a.s + 1.6); wake(mom, a.s + 2.6);
    const m2 = bub('R', '👍 좋아요! 지금 읽는 중', '#fffdf7', b.s + .4), m3 = bub('L', '🙏 고마워요', YL, b.s + 2.0), m4 = bub('R', '✨ 우리 내일도!', '#fffdf7', c.s + .2);
    const cnt = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: '730px', textAlign: 'center', font: '900 96px ' + F, color: PK, opacity: 0 }, '응원 × 4'); cam.appendChild(cnt); tl.fromTo(cnt, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(2.4)', immediateRender: false }, c.s + .6); sfx(c.s + .6, 'stamp', .7);
    tl.to([m1, m2, m3, m4], { scale: 1.06, duration: .3, stagger: .08, yoyo: true, repeat: 1 }, c.s + .4);
    tl.to(col, { y: -120, opacity: 0, duration: .6, ease: 'power2.inOut' }, d.s - .2);   // 앞 대화는 위로 밀려 사라지고 새 대화
    tl.to(cnt, { opacity: 0, y: -20, duration: .3, overwrite: false }, d.s - .2); tl.set(cnt, { autoAlpha: 0 }, d.s + .15);
    boost([meA, mom], d.s + .3); const yg = face('청년', 960, 600, 90, PK); dim(yg); tl.to(yg, { opacity: 1, duration: .5 }, D2 - .4);
    const hb = el('div', '', { position: 'absolute', left: '440px', top: '560px', padding: '18px 32px', borderRadius: '30px 30px 30px 6px', background: YL, color: '#0f1f3a', font: '800 46px ' + F, whiteSpace: 'nowrap', opacity: 0, transformOrigin: '0% 100%' }, '💬 힘내! 같이 하자'); cam.appendChild(hb); tl.fromTo(hb, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(2.2)', immediateRender: false }, D2); sfx(D2, 'pop', .6);
    wake(yg, D2 + .7); tl.to(yg, { y: -90, duration: .7, ease: 'back.out(1.6)' }, D2 + .8); tl.to(hb, { opacity: 0, duration: .3 }, D2 + .8);
    const ar = el('div', '', { position: 'absolute', left: '1075px', top: '420px', font: '900 90px ' + F, color: MT, opacity: 0 }, '↑'); cam.appendChild(ar); tl.fromTo(ar, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .5, immediateRender: false }, D2 + .9);
  } else {   // 다: 종이비행기 릴레이 → 빛 그물(별자리)
    const N = [['나', 960, 460, 92, YL], ['엄마', 560, 300, 66, BL], ['아빠', 1360, 300, 66, OR], ['할머니', 480, 650, 66, PU], ['청소년', 1440, 650, 66, MT], ['유년부', 960, 200, 60, YL], ['청년', 960, 740, 60, PK]];
    const fs = N.map(([n, x, y, r, col], i) => { const f = face(n, x, y, r, col); if (i) dim(f); tl.to(f, { opacity: 1, duration: .5 }, .2 + i * .06); return f; });
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('width', 1920); svg.setAttribute('height', 1080); svg.style.cssText = 'position:absolute;left:0;top:0'; cam.insertBefore(svg, fs[0]);
    const plane = col => { const e = el('div', '', { position: 'absolute', left: '-40px', top: '-30px', width: '80px', height: '60px', opacity: 0, zIndex: 6 }, '<svg viewBox="0 0 80 60" width="80" height="60"><path d="M2 30 L78 4 L50 56 L38 36 Z" fill="#fffdf7" stroke="' + col + '" stroke-width="3"/><path d="M38 36 L78 4" stroke="' + col + '" stroke-width="2"/></svg>'); cam.appendChild(e); return e; };
    const made = {}; const link = (i, j, col, t, du) => { const key = Math.min(i, j) + '-' + Math.max(i, j), rev = made[key] && made[key][0] != i; if (rev) { const tt = i; i = j; j = tt; } const [, x1, y1, r1] = N[i], [, x2, y2, r2] = N[j], L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, sx = x1 + ux * (r1 + 24), sy = y1 + uy * (r1 + 24), ex = x2 - ux * (r2 + 24), ey = y2 - uy * (r2 + 24), mx = (sx + ex) / 2 + (ey - sy) * .22, my = (sy + ey) / 2 - (ex - sx) * .22;
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', 'M' + sx + ' ' + sy + ' Q' + mx + ' ' + my + ' ' + ex + ' ' + ey); p.setAttribute('fill', 'none'); p.setAttribute('stroke', col); p.setAttribute('stroke-width', '6'); p.setAttribute('stroke-linecap', 'round'); const old = made[key]; if (!old) { svg.appendChild(p); made[key] = [i, p]; } const len = p.getTotalLength(); if (!old) { p.style.strokeDasharray = len; p.style.strokeDashoffset = len; }
      const pl = plane(col), o = { p: 0 }; tl.set(pl, { opacity: 1 }, t); tl.to(o, { p: 1, duration: du, ease: 'power1.inOut', onUpdate: () => { const q = 1 - o.p, k = o.p, x = q * q * sx + 2 * q * k * mx + k * k * ex, y = q * q * sy + 2 * q * k * my + k * k * ey, dx = 2 * q * (mx - sx) + 2 * k * (ex - mx), dy = 2 * q * (my - sy) + 2 * k * (ey - my); const kk = rev ? 1 - o.p : o.p, q2 = 1 - kk, X = q2 * q2 * sx + 2 * q2 * kk * mx + kk * kk * ex, Y2 = q2 * q2 * sy + 2 * q2 * kk * my + kk * kk * ey, DX = (2 * q2 * (mx - sx) + 2 * kk * (ex - mx)) * (rev ? -1 : 1), DY = (2 * q2 * (my - sy) + 2 * kk * (ey - my)) * (rev ? -1 : 1); pl.style.transform = 'translate(' + X + 'px,' + Y2 + 'px) rotate(' + (Math.atan2(DY, DX) * 57.3 + 20) + 'deg)'; if (!old) p.style.strokeDashoffset = len * (1 - o.p); } }, t);
      tl.to(pl, { opacity: 0, duration: .15 }, t + du - .05); sfx(t, 'whoosh', .35); };
    link(0, 1, BL, a.s + 1.0, 1.0); fs[1] && wake(fs[1], a.s + 2.0); link(1, 3, PU, a.s + 2.4, .9); wake(fs[3], a.s + 3.3);
    link(3, 0, PU, b.s + .2, .9); link(0, 2, OR, b.s + 1.1, .9); wake(fs[2], b.s + 2.0); link(2, 4, MT, b.s + 2.1, .9); wake(fs[4], b.s + 3.0);
    link(4, 0, MT, c.s + .0, .6); link(1, 0, BL, c.s + .3, .6); link(2, 0, OR, c.s + .5, .6); sfx(c.s + .4, 'swell', .5); tl.to(svg, { filter: 'drop-shadow(0 0 10px #fff)', duration: .6 }, c.s + .8); tl.to(svg.childNodes, { attr: { 'stroke-width': 10 }, duration: .6, stagger: .05 }, c.s + .8);
    boost(fs.filter((_, i) => i < 5 && i != 0).concat([fs[0]]), d.s + .3);
    link(0, 5, YL, D2, .6); wake(fs[5], D2 + .6); tl.to(fs[5], { y: -22, duration: .3, yoyo: true, repeat: 1 }, D2 + .7); link(0, 6, PK, D2 + .7, .6); wake(fs[6], D2 + 1.3); tl.to(fs[6], { y: -22, duration: .3, yoyo: true, repeat: 1 }, D2 + 1.4);
    link(5, 1, YL, D2 + 1.6, .5); link(6, 4, PK, D2 + 1.8, .5);
  }
  tl.fromTo(cam, { scale: 1 }, { scale: 1.02, duration: T.total, ease: 'none', immediateRender: false }, 0);
}
BUILDERS.c21x_a = (tl, T) => c21x(tl, T, 'a'); BUILDERS.c21x_b = (tl, T) => c21x(tl, T, 'b'); BUILDERS.c21x_c = (tl, T) => c21x(tl, T, 'c');


// ---- 6단계 4막 끝 안내 시안(2026-12-12 사용자): 「여기서 만나요」 + 실제 주소 → 감사 인사. 음성 w36_01~03 + w35_01. 주소는 사용자 지시로 화면 글자 예외 ----
function c36(tl, T, V) {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', URL = 'https://wordcamp.co.kr';
  const ct = churchTag(S), lg = brandTag(S, '성경말씀', 'L', 50); tl.to([ct, lg], { opacity: 1, duration: .8 }, .1);
  const g = LN({ a: 'w36_01', b: 'w36_02', c: 'w36_03' }[V]), th = LN('w35_01'), tg = th.s - .05;
  const MO = /[?&]mo=1/.test(location.search) && V === 'b';   // 시안: 끝 화면 배치
  const TXT = (html, top, css) => { const e = el('div', '', Object.assign({ position: 'absolute', left: '0', width: '1920px', top: top + 'px', textAlign: 'center', color: '#fff', opacity: 0 }, css), html); cam.appendChild(e); return e; };
  const addr = (top, fs) => TXT('<span style="color:rgba(255,255,255,.55);font-weight:600">https://</span>wordcamp.co.kr/platform', top, { font: '800 ' + fs + 'px ' + F, textShadow: '0 0 30px rgba(111,224,184,.35)', transformOrigin: '50% 50%' });
  const lp = pool(cam, 960, 500, 720); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.5 }, 0); sfx(0, 'swell', .8);
  const t1 = TXT('지금까지 시청해 주셔서', MO ? 265 : 340, { font: '700 58px ' + F, color: '#cfe3f5' }), t2 = TXT('감사합니다', MO ? 340 : 415, { font: '900 140px ' + F, textShadow: '0 0 36px rgba(255,255,255,.3)' }), t3 = TXT('잠실새내교회', MO ? 575 : 610, { font: '800 52px ' + F, color: '#6fe0b8', letterSpacing: '6px' });
  const thanks = () => { soft(tl, t1, tg, .8, 14); soft(tl, t2, tg + .5, .9, 18); sfx(tg + .5, 'stamp', .8); soft(tl, t3, tg + 1.6, .8, 12); sfx(tg + 1.6, 'bell', .6); };
  const toBottom = (e, t, y) => tl.to(e, { y: y, scale: .62, duration: .9, ease: 'power2.inOut' }, t);
  if (V == 'a') {            // 큰 주소 + 「여기서 만나요」
    const clv = cloverEl(cam, 960, 250, 250); bloomClover(tl, clv, .3, .25);
    const ad = addr(430, 86); tl.fromTo(ad, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .9, ease: 'power2.out', immediateRender: false }, Math.max(g.s - .5, .6)); sfx(Math.max(g.s - .5, .6), 'ding', .7);
    const m = TXT('<span style="color:#ff4fa3">여기서</span> 만나요', 600, { font: '900 128px ' + F, textShadow: '0 0 34px rgba(255,255,255,.28)' }); tl.fromTo(m, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .55, ease: 'back.out(2.2)', immediateRender: false }, g.s); sfx(g.s, 'pop', .9);
    tl.to([m, clv.root], { opacity: 0, duration: .6 }, tg - .7); tl.to(ad, { y: 420, scale: .7, duration: .9, ease: 'power2.inOut' }, tg - .5); thanks();
  } else if (V == 'b') {     // 주소창에 한 글자씩 써짐
    const m = TXT('오늘부터, <span style="color:#ff4fa3">여기서</span> 함께 만나요', MO ? 450 : 250, { font: '900 96px ' + F, textShadow: '0 0 34px rgba(255,255,255,.28)' }); soft(tl, m, g.s - .1, .8, 14); sfx(g.s - .1, 'pop', .8);
    const bar = el('div', '', { position: 'absolute', left: '230px', top: '470px', width: '1460px', height: '150px', borderRadius: '75px', background: 'rgba(255,255,255,.08)', border: '5px solid rgba(255,255,255,.85)', boxSizing: 'border-box', opacity: 0, boxShadow: '0 0 50px rgba(111,224,184,.25)' }); cam.appendChild(bar);
    tl.fromTo(bar, { opacity: 0, scaleX: MO ? 1 : .5 }, { opacity: 1, scaleX: 1, duration: .7, ease: 'power2.out', immediateRender: false }, .4);
    const row = el('div', '', { position: 'absolute', left: '0', width: '1460px', top: '0', height: '140px', lineHeight: '140px', textAlign: 'center', font: '800 72px/140px ' + F, color: '#fff', whiteSpace: 'nowrap' }); bar.appendChild(row);
    const chars = URL.split(''); chars.forEach((ch, i) => { const sp = el('span', '', { opacity: 0, color: i < 8 ? 'rgba(255,255,255,.55)' : '#fff' }, ch); row.appendChild(sp); tl.set(sp, { opacity: 1 }, g.s + .35 + i * .055); });
    sfx(g.s + .35, 'tok', .6); sfx(g.s + .9, 'tok', .6); sfx(g.s + 1.4, 'tok', .6);
    tl.to(bar, { borderColor: '#6fe0b8', boxShadow: '0 0 70px rgba(111,224,184,.6)', duration: .5 }, g.s + .35 + chars.length * .055); sfx(g.s + .4 + chars.length * .055, 'ding', .8);
    if (MO) { Object.assign(bar.style, { left: '580px', width: '760px', top: '655px', height: '100px', borderWidth: '4px' }); Object.assign(row.style, { width: '752px', height: '92px', lineHeight: '92px', fontSize: '50px' }); tl.to(bar, { boxShadow: '0 0 24px rgba(111,224,184,.3)', duration: .6 }, tg - .5); tl.to(ct, { opacity: 0, duration: .5 }, tg - .6); }
    tl.to(m, { opacity: 0, duration: .6 }, tg - .7); if (!MO) tl.to(bar, { y: 225, scale: .72, duration: .9, ease: 'power2.inOut' }, tg - .5); thanks();
  } else {                   // 함께한 얼굴들이 모여 걸어가고, 주소 카드
    const NM = ['영아부', '유아부', '유치부', '유년부', '초등부', '청소년', '청년', '엄마', '아빠', '할머니'], X0 = 960 - 4.5 * 150, faces = [];
    NM.forEach((n, i) => { const e = el('div', '', { position: 'absolute', left: (X0 + i * 150 - 56) + 'px', top: '190px', width: '112px', height: '112px', borderRadius: '50%', overflow: 'hidden', border: '5px solid #fbfbf8', boxSizing: 'border-box', background: '#fdfcf7', boxShadow: '0 14px 30px rgba(0,0,0,.45)', opacity: 0 }, '<img src="assets/' + n + '.png" style="width:100%;height:100%;display:block">'); cam.appendChild(e); faces.push(e);
      tl.fromTo(e, { opacity: 0, x: (i < 5 ? -1 : 1) * 700, y: 40 }, { opacity: 1, x: 0, y: 0, duration: .9, ease: 'power3.out', immediateRender: false }, .3 + i * .1); });
    const m = TXT('이제, <span style="color:#ff4fa3">여기서</span> 만나요', 360, { font: '900 112px ' + F, textShadow: '0 0 34px rgba(255,255,255,.28)' }); tl.fromTo(m, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .55, ease: 'back.out(2.2)', immediateRender: false }, g.s); sfx(g.s, 'pop', .9);
    const card = el('div', '', { position: 'absolute', left: '300px', top: '560px', width: '1320px', height: '140px', borderRadius: '70px', border: '5px solid #6fe0b8', background: 'rgba(111,224,184,.12)', boxSizing: 'border-box', opacity: 0, textAlign: 'center', font: '800 70px/130px ' + F, color: '#fff', whiteSpace: 'nowrap', boxShadow: '0 0 60px rgba(111,224,184,.35)' }, '<span style="color:rgba(255,255,255,.55);font-weight:600">https://</span>wordcamp.co.kr/platform'); cam.appendChild(card);
    tl.fromTo(card, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .8, ease: 'power2.out', immediateRender: false }, g.s + .5); sfx(g.s + .5, 'ding', .8);
    const w2 = g.s + (g.e - g.s) * .55; faces.forEach((e, i) => tl.to(e, { y: -16, duration: .3, yoyo: true, repeat: 3, ease: 'sine.inOut' }, w2 + i * .03)); sfx(w2, 'whoosh', .5);
    tl.to(m, { opacity: 0, duration: .6 }, tg - .7); tl.to(card, { y: 300, scale: .75, duration: .9, ease: 'power2.inOut' }, tg - .5); tl.to(faces, { y: 14, scale: .8, duration: .9, ease: 'power2.inOut' }, tg - .5); thanks();
  }
  tl.fromTo(cam, { scale: 1 }, { scale: 1.02, duration: T.total, ease: 'none', immediateRender: false }, 0);
  tl.to(S, { opacity: 0, duration: 1.5 }, T.total - 1.5);
}
BUILDERS.c36_a = (tl, T) => c36(tl, T, 'a'); BUILDERS.c36_b = (tl, T) => c36(tl, T, 'b'); BUILDERS.c36_c = (tl, T) => c36(tl, T, 'c');


// 6단계(12-12 사용자): 아래 문장 자막 대신 「대표 키워드 알약」. <b> 안은 분홍. show=true 면 처음부터 보임
function kwPill(parent, html, col, top, fs, show) {
  const w = el('div', '', { position: 'absolute', left: '0', width: '1920px', top: top + 'px', textAlign: 'center', opacity: show ? 1 : 0, zIndex: 9 });
  w.innerHTML = '<span style="display:inline-block;padding:' + Math.round(fs * .22) + 'px ' + Math.round(fs * .8) + 'px;border:' + Math.max(3, Math.round(fs / 9)) + 'px solid ' + col + ';border-radius:' + fs + 'px;background:rgba(10,12,16,.88);color:#fff;font:800 ' + fs + 'px Pretendard, sans-serif;white-space:nowrap;box-shadow:0 0 36px ' + col + '44">' + html.replace(/<b>/g, '<b style="color:#ff4fa3">') + '</span>';
  parent.appendChild(w); return w;
}
function build(tl, T) {
  { const TX3_OUT = { c1617: 1, c18k_2: 1, c18k_3: 1, c18k_4: 1, c18k_5: 1, c18k_6: 1, c19k_1: 1, c19k_2: 1, c19k_3: 1, c19k_4: 1, c19k_5: 1, c20_curve: 1, c21_all: 1, c21x_c: 1, c29_all: 1, c30s_a: 1, c3132: 1 },
      TX3_IN = { c18k_1: 1, c18k_3: 1, c18k_4: 1, c18k_5: 1, c18k_6: 1, c19k_1: 1, c19k_2: 1, c19k_3: 1, c19k_4: 1, c19k_5: 1, c20_curve: 1, c21_all: 1, c21x_c: 1, c22_final: 1, c30s_a: 1, c3132: 1, c35s_a: 1, c36_b: 1 }, sc = window.SCENE, ACT4 = { c29_all: 1, c30s_a: 1, c3132: 1, c35s_a: 1, c36_b: 1 };
    if (TX1 && (TX3_OUT[sc] || TX3_IN[sc])) {   // 12-09: 3막 이음을 접히는 가로선으로(옛 모습 &tx=0). 18-1→18-2 는 원래 이어짐이라 제외, 16 시작 · 22 끝은 막 경계라 그대로
      const _b = BUILDERS[sc];
      BUILDERS[sc] = (tl2, T2) => { _b(tl2, T2); const S = $('#stage'), cam = S.firstElementChild, Y = 540, W = 900;
        const fw = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '960px 540px' });
        if (ACT4[sc]) { [...S.children].filter(d => d.style.zIndex != '80' && d.style.zIndex != '90').forEach(d => fw.appendChild(d)); S.insertBefore(fw, S.firstChild); }   // 4막: 포스터 층까지 함께 접힘
        else { while (cam.firstChild) fw.appendChild(cam.firstChild); cam.appendChild(fw); }
        const tw = tl2.getChildren(true, true, false), tgs = t => (t.targets ? t.targets() : []);
        const tags = [...S.children].filter(d => d.style.zIndex == '80'); gsap.set(tags, { opacity: 1 });   // 상표 · 교회 이름은 앞 장면에서 이어져 처음부터 켜짐
        if (TX3_OUT[sc]) {   // 끝의 화면 · 내용 페이드를 없애고 내용 전체를 빛 줄로 접음
          tw.forEach(t => { if (t.startTime() >= T2.total - 1.3 && t.vars && t.vars.opacity === 0 && tgs(t).some(e => e === S || e === cam || (e.parentNode === fw && e.style && e.style.width == '1920px') || (ACT4[sc] && e.style && e.style.width == '1920px' && fw.contains(e)))) t.kill(); });
          const t0 = T2.total - 1.0, ln = txLine(S, 960, Y, W); tl2.to(fw, { scaleY: .02, duration: .45, ease: 'power2.in' }, t0); tl2.to(fw, { opacity: 0, duration: .08 }, t0 + .42);
          tl2.fromTo(ln, { opacity: 0, scaleX: .7 }, { opacity: 1, scaleX: 1, duration: .2, immediateRender: false }, t0 + .38); sfx(t0 + .1, 'whoosh', .5); if (ACT4[sc]) { sfx(t0 + .5, 'swell', .5); sfx(t0 - 1.0, 'swell', .35); if (sc == 'c3132') sfx(t0 - 2.0, 'bell', .4); } }   // 4막: 이음 무음 구간을 빛 줄 소리로 채움
        const SELF = { c18k_1: 1, c19k_1: 1, c19k_2: 1, c30s_a: 1 };   // 12-09: 자기 접힌 줄로 시작하는 장면 — 이음 줄이 그 줄 자리로 미끄러져 그대로 넘겨줌(줄이 두 개 보이지 않게)
        let selfDone = false;
        if (TX3_IN[sc] && SELF[sc]) {
          let bar = null, ta = 99, bt = null; const mk = fw.querySelector('[data-self]');   // 장면이 넘겨받을 줄을 직접 지정했으면 그것을 씀
          if (mk) tw.forEach(t => { if (tgs(t).includes(mk) && t.startTime() < ta) { bar = mk; ta = t.startTime(); bt = t; } });
          if (!mk) tw.forEach(t => { const v = t.vars || {}; if (v.opacity > 0 && t.startTime() < ta) tgs(t).forEach(e => { if (e.style && e.style.height == '12px' && /linear-gradient/.test(e.style.background || e.style.backgroundImage || '') && fw.contains(e) && t.startTime() < ta) { bar = e; ta = t.startTime(); bt = t; } }); });
          if (bar) { const r = bar.getBoundingClientRect(), ln = txLine(S, 960, Y, W); gsap.set(ln, { opacity: 1 }); bt.kill();
            tw.forEach(t => { if (t !== bt && tgs(t).includes(bar) && Math.abs(t.startTime() - ta) < .05 && (t.vars || {}).scaleX != null) t.kill(); });
            const te = Math.max(ta, .75); gsap.set(bar, { opacity: 0 }); tl2.to(ln, { left: r.left, top: r.top + r.height / 2 - 6, width: r.width, duration: te - .05, ease: 'sine.inOut' }, .05);   // 0.7초 이상 천천히 미끄러짐
            tl2.set(bar, { opacity: 1, scaleX: 1 }, te); tl2.set(ln, { opacity: 0 }, te); selfDone = true; if (ACT4[sc]) sfx(.05, 'swell', .45); }
        }
        if (TX3_IN[sc] && !selfDone) {   // 첫 그림이 나오는 순간 빛 줄에서 펼침(그 전까지 빛 줄이 살짝 숨 쉼)
          const glow = e => e.style && (/blur/.test(e.style.filter || '') || /radial-gradient/.test(e.style.background || e.style.backgroundImage || ''));   // 배경 번짐 · 빛 웅덩이는 「첫 그림」으로 치지 않음
          let tf = 99; tw.forEach(t => { const v = t.vars || {}; if (v.opacity > 0 && t.startTime() > .02 && tgs(t).some(e => e !== fw && fw.contains(e) && !glow(e))) tf = Math.min(tf, t.startTime()); });
          tf = Math.min(Math.max(tf, .3), 3); const ln = txLine(S, 960, Y, W); gsap.set(ln, { opacity: 1 }); gsap.set(fw, { scaleY: .03 });
          if (tf > .9) tl2.to(ln, { scaleX: 1.06, duration: .45, yoyo: true, repeat: Math.max(1, Math.floor((tf - .2) / .45) - 1) | 1, ease: 'sine.inOut' }, .1);
          tl2.to(fw, { scaleY: 1, duration: .6, ease: 'expo.out' }, tf); tl2.to(ln, { opacity: 0, scaleX: 1.08, duration: .25 }, tf + .15); sfx(tf, 'whoosh', .4); }
      }; } }
  if (new URLSearchParams(location.search).get('fin')) {   // 2막 최종 적용: 왼쪽 진행 표시(번호 원 + 카드) · 오른쪽 키워드만 · 왼쪽 큰 단계 글자 숨김
    const _b = BUILDERS[window.SCENE], K = { c12n_f: 0, c12n_t: 0, c12n_mg: 0, c12n_mq: 0, c13n: 1, c13n_mt: 1, c14n_mt: 2, c15n_mt: 3, c15f_mt: 3, c15f_tf: 3, c14n: 2, c15n: 3 }[window.SCENE], TR = new URLSearchParams(location.search).get('tr');
    const KW = { c15n_mt: ['자녀를 위한<br><b>축복 기도</b>', '<b>오늘의 말씀</b><br>기도문<br><b>마음을 담아</b>'], c14n_mt: ['<b>한 글자씩</b>', '틀린 글자는<br><b>빨갛게</b>'], c13n_mt: ['창세기부터<br><b>요한계시록</b>', '<b>장마다</b><br>체크', '<b>진도율</b>', '멈춘 곳에서<br><b>이어서</b>'], c12n_mg: ['오늘의 미션<br><b>4가지</b>', '<b>읽기</b><br>미션의 중심', '<b>본문 퀴즈</b><br>점수', '<b>MIP</b><br>성품기도', '<b>대표 구절</b>'], c12n_t: ['오늘의 미션<br><b>4가지</b>', '<b>읽기</b><br>미션의 중심', '<b>본문 퀴즈</b><br>점수', '<b>MIP</b><br>성품기도', '<b>대표 구절</b>'], c12n_f: ['오늘의 미션<br><b>4가지</b>', '<b>읽기</b><br>미션의 중심', '<b>본문 퀴즈</b><br>점수', '<b>MIP</b><br>성품기도', '<b>대표 구절</b>'], c13n: ['창세기부터<br><b>요한계시록</b>', '<b>장마다</b><br>체크', '<b>진도율</b>', '멈춘 곳에서<br><b>이어서</b>'], c14n: ['<b>한 글자씩</b>', '틀린 글자는<br><b>빨갛게</b>'], c15n: ['자녀를 위한<br><b>축복 기도</b>', '<b>오늘의 말씀</b><br>기도문<br><b>마음을 담아</b>'] }[window.SCENE];
    BUILDERS[window.SCENE] = (tl2, T2) => { _b(tl2, T2); const S = $('#stage'), F = 'Pretendard, sans-serif', C = ['#ffd25a', '#6fe0b8', '#6aa8ff', '#ff4fa3'], N = ['미션', '통독', '필사', '365'];
      const all = [...S.querySelectorAll('div')];
      all.forEach(d => { if (d.style.textAlign == 'right' && (d.innerHTML || '').includes('font:700 44px')) d.style.display = 'none'; if ((d.innerHTML || '').includes('padding:4px 16px') && d.style.width == '560px') d.style.display = 'none'; });
      all.filter(d => /600 (50|48)px/.test(d.style.font || '')).forEach((d, i) => { const h = KW[i]; if (!h) return; const n = h.split('<br>').length; d.innerHTML = h.replace(/<b>/g, '<span style="color:' + CB.pk + '">').replace(/<\/b>/g, '</span>'); Object.assign(d.style, { font: '800 ' + (n > 2 ? 80 : 92) + 'px ' + F, lineHeight: 1.25, color: '#fff', top: (530 - n * 58) + 'px', left: '1290px', width: '600px' }); });
      const Y0 = 374, DY = 104, X = 100, R = 23, g = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', zIndex: 80, opacity: (K || TR) ? 1 : 0 }); S.appendChild(g);
      g.appendChild(el('div', '', { position: 'absolute', left: (X - 3.5) + 'px', top: Y0 + 'px', width: '7px', height: DY * 3 + 'px', borderRadius: '4px', background: 'rgba(255,255,255,.22)' }));
      if (K) g.appendChild(el('div', '', { position: 'absolute', left: (X - 3.5) + 'px', top: Y0 + 'px', width: '7px', height: DY * K + 'px', borderRadius: '5px', background: 'linear-gradient(180deg,' + C[0] + ',' + C[K] + ')' }));
      for (let i = 0; i < 4; i++) { const on = i == K, y = Y0 + i * DY;
        g.appendChild(el('div', '', Object.assign({ position: 'absolute', left: (X - R) + 'px', top: (y - R) + 'px', width: 2 * R + 'px', height: 2 * R + 'px', borderRadius: '50%', background: i <= K ? C[i] : '#2a3340', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '900 ' + R + 'px ' + F, color: '#10161c', paddingTop: '2px' }, on ? { boxShadow: '0 0 26px ' + C[i] } : {}), String(i + 1)));
        g.appendChild(el('div', '', Object.assign({ position: 'absolute', left: (X + 40) + 'px', top: (y - 32) + 'px', width: '189px', height: '65px', borderRadius: '17px', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '900 47px ' + F }, on ? { background: C[i], color: '#10161c', boxShadow: '0 0 26px ' + C[i] + '88' } : { background: 'transparent', color: 'rgba(255,255,255,.75)', border: '3px solid ' + C[i] + '99' }), N[i])); }
      if (!K && !TR) tl2.fromTo(g, { opacity: 0 }, { opacity: 1, duration: .6, immediateRender: false }, 1.9);
      const LOV = new URLSearchParams(location.search).get('lo');   // 1 키워드 없음 · 2 앞 단계만 폰 아래 작게 · 3 앞 단계만 오른쪽 그대로(원 단계는 없음)
      if (LOV && window.SCENE == 'c13n_mt') { const kd = [...S.querySelectorAll('div')].filter(d => d.style.left == '1290px');
        kd.forEach((d, i) => { if (LOV == '1' || i >= 1 && i != 0 && i > 1) { d.style.display = 'none'; return; }
          if (LOV == '2') Object.assign(d.style, { left: '350px', width: '500px', textAlign: 'right', top: '440px', font: '800 54px ' + F, lineHeight: 1.25 });
          if (LOV == '3') Object.assign(d.style, { left: '1400px', width: '500px', font: '800 76px ' + F }); }); }
      if (window.SCENE == 'c14n_mt' || window.SCENE == 'c15n_mt') { const kd = [...S.querySelectorAll('div')].filter(d => d.style.left == '1290px'); kd.forEach((d, i) => { if (i >= 1 || V11 && window.SCENE == 'c14n_mt') d.style.display = 'none'; else Object.assign(d.style, { left: '1520px', width: '380px', font: '800 62px ' + F }); }); }
      const TKV = new URLSearchParams(location.search).get('tk');   // 1 알약 작게 · 2 지금 단계 이름만 · 3 번호 원만(지금 단계 크게)
      if (TKV && (window.SCENE == 'c13n_mt' || window.SCENE == 'c14n_mt' || window.SCENE == 'c15n_mt' || window.SCENE == 'c15f_mt' || window.SCENE == 'c15f_tf' || window.SCENE == 'c12n_mg' || window.SCENE == 'c12n_mq')) { const ch = [...g.children], oo = K ? 2 : 1;
        for (let i = 0; i < 4; i++) { const cr = ch[oo + 2 * i], pl = ch[oo + 1 + 2 * i], y = Y0 + i * DY; if (cr) cr.style.zIndex = 6;
          if (TKV == '1') Object.assign(pl.style, { width: '142px', height: '50px', left: (X + 34) + 'px', top: (y - 25) + 'px', font: '900 36px ' + F, borderRadius: '13px' });
          if (TKV == '2' && i != K) pl.style.opacity = 0;
          if (TKV == '3') { pl.style.opacity = 0; if (i == K) gsap.set(cr, { scale: 1.5 }); } } }
      const MTV = new URLSearchParams(location.search).get('mt');
      if (MTV && window.SCENE == 'c13n_mt') { const ch = [...g.children], cr = i => ch[2 + 2 * i], pl = i => ch[3 + 2 * i], tE = window.TIM.c13n_mt.lines.some(x => x.id == 'w13_07') ? LN('w13_07').e - .9 : LN('w13n_03').e - .3;
        const sw = (t, i, on) => { tl2.to(pl(i), Object.assign({ backgroundColor: on ? C[i] : 'rgba(0,0,0,0)', color: on ? '#10161c' : 'rgba(255,255,255,.75)', borderColor: on ? C[i] : C[i] + '99', borderWidth: '3px', borderStyle: 'solid', boxShadow: on ? '0 0 26px ' + C[i] + '88' : '0 0 0px #0000', duration: .4 }, TKV == '2' ? { opacity: on ? 1 : 0 } : {}), t); tl2.to(cr(i), Object.assign({ backgroundColor: on || i < 2 ? C[i] : '#2a3340', boxShadow: on ? '0 0 26px ' + C[i] : '0 0 0px #0000', duration: .4 }, TKV == '3' ? { scale: on ? 1.5 : 1 } : {}), t); };
        const tr = el('div', '', { position: 'absolute', left: (X - 5) + 'px', top: (Y0 + DY) + 'px', width: '10px', height: DY + 'px', borderRadius: '5px', background: 'linear-gradient(180deg,' + C[1] + ',' + C[2] + ')', transformOrigin: '50% 0', opacity: 0 }), cm = el('div', '', { position: 'absolute', left: (X - 13) + 'px', top: (Y0 + DY - 13) + 'px', width: '26px', height: '26px', borderRadius: '50%', background: '#fff', boxShadow: '0 0 40px 14px ' + C[2], opacity: 0, zIndex: 5 }); g.appendChild(tr); g.appendChild(cm);
        const dur = MTV == '1' ? 1.8 : 1.0; sfx(tE, MTV == '1' ? 'swell' : 'whoosh', .5);
        tl2.fromTo(tr, { opacity: 1, scaleY: 0 }, { scaleY: 1, duration: dur, ease: MTV == '1' ? 'sine.inOut' : 'power2.inOut', immediateRender: false }, tE);
        if (MTV != '1') tl2.fromTo(cm, { opacity: 1, y: 0 }, { y: DY, duration: dur, ease: 'power2.inOut', immediateRender: false }, tE);
        sw(tE + .1, 1, false); sw(tE + dur, 2, true); if (MTV != '1') tl2.to([tr, cm], { opacity: 0, duration: .3 }, tE + dur + .1); sfx(tE + dur, 'ding', .8); }
      if (window.SCENE == 'c14n_mt') { const ch = [...g.children], cr = i => ch[2 + 2 * i], pl = i => ch[3 + 2 * i], tE = LN('w14_03').e + .3;
        const sw = (t, i, on) => { tl2.to(pl(i), { backgroundColor: on ? C[i] : 'rgba(0,0,0,0)', color: on ? '#10161c' : 'rgba(255,255,255,.75)', borderColor: on ? C[i] : C[i] + '99', borderWidth: '3px', borderStyle: 'solid', boxShadow: on ? '0 0 26px ' + C[i] + '88' : '0 0 0px #0000', duration: .4 }, t); tl2.to(cr(i), { backgroundColor: on || i < 3 ? C[i] : '#2a3340', boxShadow: on ? '0 0 26px ' + C[i] : '0 0 0px #0000', duration: .4 }, t); };
        const tr = el('div', '', { position: 'absolute', left: (X - 5) + 'px', top: (Y0 + 2 * DY) + 'px', width: '10px', height: DY + 'px', borderRadius: '5px', background: 'linear-gradient(180deg,' + C[2] + ',' + C[3] + ')', transformOrigin: '50% 0', opacity: 0 }), cm = el('div', '', { position: 'absolute', left: (X - 13) + 'px', top: (Y0 + 2 * DY - 13) + 'px', width: '26px', height: '26px', borderRadius: '50%', background: '#fff', boxShadow: '0 0 40px 14px ' + C[3], opacity: 0, zIndex: 5 }); g.appendChild(tr); g.appendChild(cm);
        sfx(tE, 'whoosh', .6); tl2.fromTo(tr, { opacity: 1, scaleY: 0 }, { scaleY: 1, duration: 1.0, ease: 'power2.inOut', immediateRender: false }, tE); tl2.fromTo(cm, { opacity: 1, y: 0 }, { y: DY, duration: 1.0, ease: 'power2.inOut', immediateRender: false }, tE);
        sw(tE + .1, 2, false); sw(tE + 1.0, 3, true); tl2.to([tr, cm], { opacity: 0, duration: .3 }, tE + 1.1); sfx(tE + 1.0, 'ding', .8); }
      if (window.SCENE == 'c15n_mt') { const ch = [...g.children], cr = i => ch[2 + 2 * i], pl = i => ch[3 + 2 * i], tE = window.__tSweep || (LN('w15_03').e + .4);   // 네 도전을 모두 마침: 미션 · 통독 · 필사가 차례로 켜져 네 칸이 모두 빛남
        [0, 1, 2].forEach((i, k) => { const t = tE + k * .45; tl2.to(pl(i), { backgroundColor: C[i], color: '#10161c', borderColor: C[i], boxShadow: '0 0 26px ' + C[i] + '88', duration: .35 }, t); tl2.to(cr(i), { backgroundColor: C[i], boxShadow: '0 0 26px ' + C[i], duration: .35 }, t); sfx(t, 'ding', .6 + k * .15); }); sfx(tE + 1.4, 'bell', .6); }
      if (window.SCENE == 'c15f_mt') { const ch = [...g.children]; for (let i = 0; i < 3; i++) { Object.assign(ch[3 + 2 * i].style, { background: C[i], color: '#10161c', borderColor: C[i], boxShadow: '0 0 26px ' + C[i] + '88' }); Object.assign(ch[2 + 2 * i].style, { background: C[i], boxShadow: '0 0 26px ' + C[i] }); } }
      if (window.SCENE == 'c15f_tf') { const ch = [...g.children], PV = new URLSearchParams(location.search).get('pv') || '1';
        for (let i = 0; i < 3; i++) { Object.assign(ch[3 + 2 * i].style, { background: C[i], color: '#10161c', borderColor: C[i], boxShadow: '0 0 26px ' + C[i] + '88' }); Object.assign(ch[2 + 2 * i].style, { background: C[i], boxShadow: '0 0 26px ' + C[i] }); }
        // 12-22 사용자: 왼쪽 진행 표시는 2막 끝까지 사라지면 안 된다 → 가로로 펼쳐지는 동안 비워진 왼쪽에 같은 표시(네 칸 모두 켜짐, 365 현재)를 다시 켜서 끝 페이드까지 둔다
        { const keepG = g.cloneNode(true); keepG.style.opacity = 0; keepG.style.zIndex = 80; keepG.style.pointerEvents = 'none'; S.appendChild(keepG); if (V11) keepG.style.opacity = 1; else tl2.fromTo(keepG, { opacity: 0 }, { opacity: 1, duration: .6, immediateRender: false }, 2.2); }
        const FN = ['성경미션', '성경통독', '성경필사', '365축복기도'], SUB = ['말씀 · 퀴즈 · 기도 · 암송', '내 속도로 읽기', '말씀 따라 쓰기', '자녀를 위한 기도'], TN = ['rgba(255,210,90,.16)', 'rgba(111,224,184,.16)', 'rgba(106,168,255,.16)', 'rgba(255,79,163,.16)'], FS = [56, 56, 56, 44], CXf = i => 395 + i * 370 + 170, CY = 500;
        const wr = [0, 1, 2, 3].map(i => { const w = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: CXf(i) + 'px ' + CY + 'px', pointerEvents: 'none' }); g.appendChild(w); w.appendChild(ch[3 + 2 * i]); return w; });
        const pill = i => ch[3 + 2 * i], circ = i => ch[2 + 2 * i];
        const num = [0, 1, 2, 3].map(i => { const e = el('div', '', { position: 'absolute', left: (CXf(i) - 40) + 'px', top: '342px', width: '80px', height: '80px', borderRadius: '50%', background: C[i], color: '#10161c', display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: '5px', font: '900 50px ' + F, opacity: 0 }, String(i + 1)); wr[i].appendChild(e); return e; });
        const sub = [0, 1, 2, 3].map(i => { const e = el('div', '', { position: 'absolute', left: (CXf(i) - 170) + 'px', width: '340px', top: '575px', textAlign: 'center', font: '600 28px ' + F, color: '#cfe3f5', opacity: 0 }, SUB[i]); wr[i].appendChild(e); return e; });
        // 1) 세로 표시가 가로로 펼쳐짐: 선·원은 사라지고 알약이 가로 한 줄로
        const tU = V11 ? .15 : .5; ch[0].style.transformOrigin = '50% 0'; tl2.to([ch[0], ch[1]], { opacity: 0, duration: .5 }, tU); sfx(tU, 'whoosh', .7);
        for (let i = 0; i < 4; i++) { tl2.to(circ(i), { opacity: 0, scale: .3, duration: .5 }, tU + i * .08);
          tl2.to(pill(i), { left: CXf(i) - 71, top: CY - 25, duration: V11 ? .65 : 1.5, ease: 'power3.inOut' }, tU + i * (V11 ? .05 : .2)); }
        // 2) 알약이 차례로 큰 카드로 변신
        const tM = V11 ? .85 : 2.9, gap = V11 ? .3 : .9;
        if (PV == '2') { const bar = el('div', '', { position: 'absolute', left: (CXf(0) - 71) + 'px', top: (CY - 25) + 'px', width: '0px', height: '50px', borderRadius: '25px', background: 'linear-gradient(90deg,#ffd25a,#6fe0b8,#6aa8ff,#ff4fa3)', opacity: 0, boxShadow: '0 0 50px rgba(255,255,255,.5)' }); g.insertBefore(bar, wr[0]);
          tl2.fromTo(bar, { opacity: 1, width: 142 }, { width: CXf(3) - CXf(0) + 142, duration: .9, ease: 'power2.inOut', immediateRender: false }, tM - .5); sfx(tM - .5, 'swell', .35); tl2.to(bar, { opacity: 0, duration: .4 }, tM + .4); }
        for (let i = 0; i < 4; i++) { const t = tM + i * gap, c = C[i];
          tl2.call(() => { pill(i).textContent = FN[i]; }, null, t + .35);
          tl2.to(pill(i), { left: CXf(i) - 170, top: 300, width: 340, height: 400, borderRadius: 34, backgroundColor: TN[i], color: '#ffffff', borderWidth: 5, borderColor: c, fontSize: FS[i], boxShadow: '0 0 40px ' + TN[i], duration: V11 ? .7 : 1.2, ease: PV == '3' ? 'back.out(1.4)' : 'power3.inOut' }, t);
          if (PV == '3') tl2.fromTo(pill(i), { rotationY: 90 }, { rotationY: 0, duration: .5, ease: 'power2.out', immediateRender: false }, t);
          tl2.fromTo(num[i], { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(2)', immediateRender: false }, t + .5); tl2.fromTo(sub[i], { opacity: 0 }, { opacity: 1, duration: .45, immediateRender: false }, t + .55);
          sfx(t, 'whoosh', .4); sfx(t + .6, 'ding', .8); }
        // 3) 카드가 사라짐
        const tV = tM + 3 * gap + (V11 ? 1.25 : 2.0);
        if (PV == '1') wr.forEach((w, i) => { tl2.to(w, { opacity: 0, y: -60, scale: .85, duration: .6, ease: 'power2.in' }, tV + i * .12); }); 
        if (PV == '2') { wr.forEach((w, i) => { tl2.to(w, { x: (960 - CXf(i)), y: 40, scale: .05, opacity: 0, duration: 1.2, ease: 'power3.in' }, tV + i * .1); }); const fl = el('div', '', { position: 'absolute', left: '860px', top: '440px', width: '200px', height: '200px', borderRadius: '50%', background: 'radial-gradient(circle,#fff,rgba(255,255,255,0) 70%)', opacity: 0 }); g.appendChild(fl); tl2.fromTo(fl, { opacity: 0, scale: .2 }, { opacity: 1, scale: 2.2, duration: .35, yoyo: true, repeat: 1, immediateRender: false }, tV + 1.1); sfx(tV + 1.15, 'tick', 2); }
        if (PV == '3') { const sw = el('div', '', { position: 'absolute', left: '300px', top: '270px', width: '160px', height: '460px', background: 'linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.8),rgba(255,255,255,0))', filter: 'blur(8px)', opacity: 0, zIndex: 5 }); g.appendChild(sw); tl2.fromTo(sw, { opacity: 1, x: 0 }, { x: 1500, duration: 1.0, ease: 'power1.inOut', immediateRender: false }, tV); tl2.to(sw, { opacity: 0, duration: .15 }, tV + 1.0); sfx(tV, 'whoosh', .6); wr.forEach((w, i) => { tl2.to(w, { opacity: 0, scale: 1.15, duration: .4, ease: 'power2.in' }, tV + .1 + i * .22); }); }
        if (+PV >= 4) {   // 12-12 사용자 요청: 네 카드 → 글자 「4가지 도전, 이제 같이…」 새 변신 시안 3가지(pv=4 접힘 · pv=5 합쳐 뒤집힘 · pv=6 뚫고 지나감)
          const { cap, tp } = window.__C15, pill4 = i => ch[3 + 2 * i], T0 = tV, rr = (() => { let z = 7; return () => (z = (z * 16807) % 2147483647) / 2147483647; })();
          const fade = els => tl2.to(els, { opacity: 0, duration: .5 }, T2.total - .5);
          if (PV == '4') {   // 4: 네 카드가 동시에 접혀 네 색 줄이 되고, 줄이 이어져 하나의 빛 줄이 된 뒤 글자가 펼쳐짐(밑줄로 남음)
            wr.forEach((w, i) => { tl2.to(pill4(i), { backgroundColor: C[i], borderColor: C[i], boxShadow: '0 0 30px ' + C[i], duration: .35 }, T0); tl2.to(w, { scaleY: .03, duration: .5, ease: 'power2.in' }, T0); tl2.to(w, { x: 1140 + (i - 1.5) * 285 - CXf(i), scaleX: 285 / 340, duration: .75, ease: 'power3.inOut' }, T0 + .55); }); sfx(T0, 'whoosh', .6);
            const gl = el('div', '', { position: 'absolute', left: '490px', top: '480px', width: '160px', height: '40px', background: 'linear-gradient(90deg,rgba(255,255,255,0),#fff,rgba(255,255,255,0))', filter: 'blur(6px)', opacity: 0, zIndex: 9 }); g.appendChild(gl);
            tl2.fromTo(gl, { opacity: 1, x: 0 }, { x: 1140, duration: .7, ease: 'power1.inOut', immediateRender: false }, T0 + 1.45); tl2.to(gl, { opacity: 0, duration: .1 }, T0 + 2.1); sfx(T0 + 1.45, 'tick', 1.4);
            gsap.set(cap, { x: 180 }); tl2.fromTo(cap, { opacity: 0, scaleY: .04, scaleX: 1.08 }, { opacity: 1, scaleY: 1, scaleX: 1, duration: .6, ease: 'power3.out', immediateRender: false }, tp); sfx(tp, 'bell', .5);
            wr.forEach(w => tl2.to(w, { y: 215, duration: .6, ease: 'power3.out' }, tp));
            fade(wr); }
          if (PV == '5') {   // 5: 네 카드가 붙어 하나의 네 색 판이 되고, 판이 옆으로 돌아 사라지며 뒷면에서 글자가 돌아 나옴
            const grp = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '960px 500px' }); g.appendChild(grp); wr.forEach(w => grp.appendChild(w)); gsap.set(grp, { transformPerspective: 2200 });
            wr.forEach((w, i) => { tl2.to(w, { x: 960 + (i - 1.5) * 342 - CXf(i), duration: .8, ease: 'power3.inOut' }, T0); tl2.to(pill4(i), { borderRadius: 8, backgroundColor: C[i], color: '#10161c', duration: .6 }, T0 + .2); }); sfx(T0, 'whoosh', .6);
            tl2.to(grp, { rotationY: -90, duration: .55, ease: 'power2.in' }, T0 + 1.1); sfx(T0 + 1.1, 'whoosh', .5); tl2.set(grp, { opacity: 0 }, T0 + 1.66);
            gsap.set(cap, { transformPerspective: 2200 }); tl2.fromTo(cap, { opacity: 0, rotationY: 90 }, { opacity: 1, rotationY: 0, duration: .65, ease: 'power2.out', immediateRender: false }, tp - .1); sfx(tp, 'bell', .5);
            C.forEach((c, i) => { const u = el('div', '', { position: 'absolute', left: (960 - 680 + i * 340) + 'px', top: '720px', width: '340px', height: '10px', background: c, boxShadow: '0 0 20px ' + c, opacity: 0, transformOrigin: '50% 50%' }); g.appendChild(u); tl2.fromTo(u, { opacity: 0, scaleX: .2 }, { opacity: 1, scaleX: 1, duration: .5, ease: 'power3.out', immediateRender: false }, tp + .5 + i * .08); fade(u); }); }
          if (PV == '6') {   // 6: 카메라가 카드 사이를 뚫고 들어가 카드가 바깥으로 흩어지고, 멀리서 빛이 다가오며 글자가 선명하게 나타남
            wr.forEach((w, i) => { gsap.set(w, { transformOrigin: '960px 500px' }); tl2.to(w, { scale: 7, duration: 1.25, ease: 'power3.in' }, T0 + i * .14); tl2.to(w, { opacity: 0, duration: .35 }, T0 + i * .14 + .9); }); sfx(T0, 'whoosh', .7); sfx(T0 + .5, 'swell', .5);
            const far = el('div', '', { position: 'absolute', left: '800px', top: '340px', width: '320px', height: '320px', borderRadius: '50%', background: 'radial-gradient(circle,rgba(255,255,255,.95),rgba(190,220,255,.35) 40%,rgba(255,255,255,0) 70%)', opacity: 0, zIndex: 2 }); g.appendChild(far);
            tl2.fromTo(far, { opacity: 0, scale: .1 }, { opacity: 1, scale: 1.1, duration: 1.4, ease: 'power2.in', immediateRender: false }, T0 + .6); tl2.to(far, { opacity: 0, scale: 2.2, duration: .6, ease: 'power2.out' }, tp + .05);
            for (let k = 0; k < 26; k++) { const a = rr() * Math.PI * 2, r0 = 70 + rr() * 90, r1 = 700 + rr() * 500, L = 90 + rr() * 150, st = el('div', '', { position: 'absolute', left: (960 - L / 2) + 'px', top: '499px', width: L + 'px', height: '2px', background: 'linear-gradient(90deg,rgba(255,255,255,0),#fff)', opacity: 0, rotation: a * 180 / Math.PI, zIndex: 3 }); g.appendChild(st); gsap.set(st, { rotation: a * 180 / Math.PI });
              const t = T0 + .55 + rr() * .7; tl2.fromTo(st, { opacity: .9, x: Math.cos(a) * r0, y: Math.sin(a) * r0 }, { opacity: 0, x: Math.cos(a) * r1, y: Math.sin(a) * r1, duration: .55 + rr() * .3, ease: 'power2.in', immediateRender: false }, t); }
            tl2.fromTo(cap, { opacity: 0, scale: .15, filter: 'blur(16px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: .75, ease: 'power3.out', immediateRender: false }, tp - .15); sfx(tp, 'bell', .5); }
        }
      }
      if (/^c12n_m[gq]$/.test(window.SCENE) && new URLSearchParams(location.search).get('ul')) { const ch = [...g.children], c0 = C[0], tl0 = LN('w12_01').s + .5;   // 미션 불은 12 에서 「성경미션」 말할 때 켜짐(첫 20초는 네 칸 모두 꺼진 채 끝)
        Object.assign(ch[1].style, { background: '#2a3340', boxShadow: '0 0 0px #0000' }); Object.assign(ch[2].style, { background: 'rgba(0,0,0,0)', color: 'rgba(255,255,255,.75)', border: '3px solid ' + c0 + '99', boxShadow: '0 0 0px #0000' });
        tl2.to(ch[1], { backgroundColor: c0, boxShadow: '0 0 26px ' + c0, duration: .4 }, tl0); tl2.to(ch[2], { backgroundColor: c0, color: '#10161c', borderColor: c0, boxShadow: '0 0 26px ' + c0 + '88', duration: .4 }, tl0); }
      const MGV = new URLSearchParams(location.search).get('mg');
      if (MGV && /^c12n_m[gq]$/.test(window.SCENE)) { const ch = [...g.children], cr = i => ch[1 + 2 * i], pl = i => ch[2 + 2 * i], tE = window.SCENE == 'c12n_mq' ? (/[?&]sc=1/.test(location.search) ? LN('w12n_06').e + .2 : LN('m12n_07').e + .5) : LN('w12n_06').s + (MGV == '2' ? 3.0 : 5.0);
        const sw = (t, i, on) => { tl2.to(pl(i), { backgroundColor: on ? C[i] : 'rgba(0,0,0,0)', color: on ? '#10161c' : 'rgba(255,255,255,.75)', borderColor: on ? C[i] : C[i] + '99', borderWidth: '3px', borderStyle: 'solid', boxShadow: on ? '0 0 26px ' + C[i] + '88' : '0 0 0px #0000', duration: .4 }, t); tl2.to(cr(i), { backgroundColor: on || i == 0 ? C[i] : '#2a3340', boxShadow: on ? '0 0 26px ' + C[i] : '0 0 0px #0000', duration: .4 }, t); };
        const cm = el('div', '', { position: 'absolute', left: (X - 13) + 'px', top: (Y0 - 13) + 'px', width: '26px', height: '26px', borderRadius: '50%', background: '#fff', boxShadow: '0 0 40px 14px ' + C[1], opacity: 0, zIndex: 5 }), tr = el('div', '', { position: 'absolute', left: (X - 5) + 'px', top: Y0 + 'px', width: '10px', height: DY + 'px', borderRadius: '5px', background: 'linear-gradient(180deg,' + C[0] + ',' + C[1] + ')', transformOrigin: '50% 0', opacity: 0 }); g.appendChild(tr); g.appendChild(cm); if (window.SCENE == 'c12n_mq') [cr(0), cr(1)].forEach(e => { e.style.zIndex = '6'; });   // 내려가는 선이 원 안 숫자를 덮지 않게
       
        let t = tE;
        if (MGV == '2') { const mp = [0, 1, 2, 3].map(i => { const x = 645 + i * 210, o2 = el('div', '', { position: 'absolute', left: (x - 12) + 'px', top: '478px', width: '24px', height: '24px', borderRadius: '50%', background: '#fff7c8', boxShadow: '0 0 30px 8px #ffe98a', opacity: 0, zIndex: 90 }); S.appendChild(o2); return [o2, x]; });
          mp.forEach(([o2, x], i) => { const t1 = tE + i * .25; tl2.fromTo(o2, { opacity: 1, x: 0, y: 0, scale: 1 }, { x: (X + (TKV == '1' ? 105 : 135)) - x, y: Y0 - 490, scale: .5, duration: 1.0, ease: 'power2.inOut', immediateRender: false }, t1); tl2.to(o2, { opacity: 0, duration: .2 }, t1 + 1.0); sfx(t1, 'tick', 1.4); });
          tl2.call(() => { pl(0).textContent = '✓ 미션'; }, null, tE + 1.5); tl2.fromTo(pl(0), { scale: 1 }, { scale: 1.18, duration: .25, yoyo: true, repeat: 1 }, tE + 1.5); sfx(tE + 1.5, 'ding', .9); t = tE + 2.4; }
        if (MGV != '3') { sfx(t, 'whoosh', .6); tl2.fromTo(tr, { opacity: 1, scaleY: 0 }, { scaleY: 1, duration: 1.0, ease: 'power2.inOut', immediateRender: false }, t); tl2.fromTo(cm, { opacity: 1, y: 0 }, { y: DY, duration: 1.0, ease: 'power2.inOut', immediateRender: false }, t); sw(t + .1, 0, false); sw(t + 1.0, 1, true); tl2.to([tr, cm], { opacity: 0, duration: .3 }, t + 1.1); sfx(t + 1.0, 'ding', .8); }
        else { tl2.fromTo(tr, { opacity: 1, scaleY: 0 }, { scaleY: 1, duration: 1.8, ease: 'sine.inOut', immediateRender: false }, t); sw(t + .2, 0, false); sw(t + 1.5, 1, true); sfx(t + 1.5, 'ding', .6); } }
      if (K == 3 && window.SCENE != 'c15n_mt' && window.SCENE != 'c15f_mt' && window.SCENE != 'c15f_tf') tl2.to(g, { opacity: 0, duration: .5 }, T2.total - .5); }; }
  const MP = new URLSearchParams(location.search).get('mp');   // 12 「MIP 성품기도」 설명 시안: a=한 줄 설명 추가, b=문구를 풀어 씀(음성은 그대로)
  if (MP) { const _b = BUILDERS[window.SCENE], pk = '<span style="color:#ff4fa3">MIP</span>';
    BUILDERS[window.SCENE] = (tl2, T2) => { _b(tl2, T2); [...$('#stage').querySelectorAll('div')].forEach(d => { if (/600 50px/.test(d.style.font || '') && (d.innerHTML || '').includes('MIP')) d.innerHTML = MP == 'a' ? pk + '<br>성품기도<div style="font:500 34px Pretendard,sans-serif;color:rgba(255,255,255,.7);margin-top:12px;line-height:1.3">성품을 닮아 가는 기도</div>' : '성품을 닮아 가는<br>' + pk + ' 기도'; }); }; }
  const DM = new URLSearchParams(location.search).get('dm');   // 2막 글자 밝기 시안: a=제목만, b=제목+설명. 사라질 때까지 밝게 두고 어두운 구간을 짧게
  if (DM) { const _b = BUILDERS[window.SCENE], hit = tg => tg && tg.nodeType == 1 && tg.tagName == 'DIV' && ((tg.innerHTML || '').includes('140px') || (DM == 'b' && /600 (50|48)px/.test(tg.style.font || '')));
    BUILDERS[window.SCENE] = (tl2, T2) => _b(new Proxy(tl2, { get(t, k) { if (k == 'fromTo') return (tg, f, v, p) => hit(tg) && v && v.opacity === 1 && f && f.opacity === 0 ? t.fromTo(tg, f, Object.assign({}, v, { duration: Math.min(v.duration || .6, .4), ease: 'power3.out' }), p) : t.fromTo(tg, f, v, p);
      if (k == 'to') return (tg, v, p) => hit(tg) && v && v.opacity === 0 ? t.to(tg, Object.assign({}, v, { duration: Math.min(v.duration || .4, .25), ease: 'power3.in' }), (typeof p == 'number' ? p + .1 : p)) : t.to(tg, v, p);
      const f = t[k]; return typeof f == 'function' ? f.bind(t) : f; } }), T2); }
  const PZ = new URLSearchParams(location.search).get('pz');   // 2막 폰 시안: a=폰 1.25배로 키움, b=강조 부분마다 폰이 확대
  if (PZ) { const _b = BUILDERS[window.SCENE], _f = focusA, fl = []; focusA = (t, S, o) => { fl.push(o); return _f(t, S, o); };
    BUILDERS[window.SCENE] = (tl2, T2) => { _b(tl2, T2); const S = $('#stage'), phs = [...S.querySelectorAll('div')].filter(d => d.style.width == '390px' && d.style.height == '845px'), svgs = [...S.querySelectorAll('svg')];
      if (!phs.length) return; const cam = phs[0].parentNode, G = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '0 0' }); cam.appendChild(G); phs.concat(svgs).forEach(e => G.appendChild(e));
      if (PZ == 'a') gsap.set(G, { scale: 1.25, x: 960 * -.25, y: 560 * -.25 });
      else { const Z = V11 ? (window.SCENE == 'c13n_mt' ? 1.1 : 1.18) : 1.4, PL = parseFloat(phs[0].style.left) || 765; fl.sort((p, q) => p.t - q.t).forEach((o, i) => { const cx = (o.box[0] + o.box[2]) / 2, cy = (o.box[1] + o.box[3]) / 2, nx = fl[i + 1], cl = cx * (1 - Z) < 410 - (o.box[0] - 30) * Z, Zi = cl && !V11 ? 1.28 : Z; tl2.to(G, { scale: Zi, x: Math.max(cx * (1 - Zi), 410 - (o.box[0] - 30) * Zi), y: V11 ? Math.min((window.SCENE == 'c13n_mt' ? 995 : 1050) - 955 * Zi, Math.max(30 - 110 * Zi, cy * (1 - Zi))) : cy * (1 - Zi), duration: .8, ease: 'power2.inOut' }, o.t - .2); tl2.to(G, { scale: 1, x: 0, y: 0, duration: .6, ease: 'power2.inOut' }, o.tOut - .2); }); } }; }
  if (/[?&]tg=1/.test(location.search) && window.SCENE == 'c13n_mt') { const _b = BUILDERS[window.SCENE];   // 12-22 확대된 폰과 겹치는 오른쪽 위 「이어 읽기」 표시에 어두운 바탕
    BUILDERS[window.SCENE] = (tl2, T2) => { _b(tl2, T2); $('#stage').querySelectorAll('div').forEach(d => { if (d.style.zIndex == '80' && d.textContent.includes('이어 읽기')) Object.assign(d.style, { background: '#05090c', padding: '10px 18px', borderRadius: '999px', top: '54px', right: '46px', boxShadow: '0 6px 24px rgba(0,0,0,.45)' }); if (d.style.zIndex == '80' && d.textContent.startsWith('잠실새내')) Object.assign(d.style, { background: '#05090c', color: 'rgba(255,255,255,.6)', padding: '6px 14px', borderRadius: '999px', right: '50px', bottom: '42px' }); }); }; }
  if (/^c(1[6-9]|2[0-8])(_|n|v|t|m|g|\d|i|d|k)/.test(window.SCENE)) {   // 3막: 「친구」 얼굴은 청소년.png(교복 남학생)로(2026-12-08 사용자)
    const _f = BUILDERS[window.SCENE];
    BUILDERS[window.SCENE] = (tl2, T2) => { _f(tl2, T2); const sw = () => { document.querySelectorAll('#stage img').forEach(i => { if (/%EC%B9%9C%EA%B5%AC\.png|친구\.png/.test(i.src)) i.src = i.src.replace(/%EC%B9%9C%EA%B5%AC\.png|친구\.png/, '청소년.png'); });
      document.querySelectorAll('#stage *').forEach(d => { const b = d.style.backgroundImage; if (b && /친구\.png|%EC%B9%9C%EA%B5%AC\.png/.test(b)) d.style.backgroundImage = b.replace(/친구\.png|%EC%B9%9C%EA%B5%AC\.png/, '청소년.png'); }); }; sw(); };
  }
  const AC = new URLSearchParams(location.search).get('ac');   // 2막 도전별 색 시안: a=제목·강조 모두, b=제목·단계 번호만
  if (AC) { const _b = BUILDERS[window.SCENE], col = { c12n_t: '#ffd25a', c12n_f: '#ffd25a', c12n_m3: '#ffd25a', c13n: '#6fe0b8', c14n: '#6aa8ff', c15n: '#ff4fa3', c12n_mg: '#ffd25a', c13n_mt: '#6fe0b8', c14n_mt: '#6aa8ff', c15n_mt: '#ff4fa3', c15f_mt: '#ff4fa3', c15f_tf: '#ff4fa3', c12n_mq: '#ffd25a' }[window.SCENE];
    BUILDERS[window.SCENE] = (tl2, T2) => { if (AC == 'a') { CB.pk = col; } _b(tl2, T2);
      if (AC == 'b') $('#stage').querySelectorAll('div').forEach(d => { if (d.style.color == 'rgb(255, 79, 163)' && d.style.letterSpacing) d.style.color = col; }); }; }
  const PG = new URLSearchParams(location.search).get('pg');   // 2막 진행 표시 시안: a=상단 왼쪽(로고 아래), b=왼쪽 중앙 세로, c=상단 오른쪽
  if (PG) { const _b = BUILDERS[window.SCENE], K = { c12n_m3: 0, c13n: 1, c14n: 2, c15n: 3 }[window.SCENE];
    BUILDERS[window.SCENE] = (tl2, T2) => { _b(tl2, T2); const S = $('#stage'), F = 'Pretendard, sans-serif', C = ['#ffd25a', '#6fe0b8', '#6aa8ff', '#ff4fa3'], N = ['미션', '통독', '필사', '365'], V = PG == 'b';
      const pos = { a: { left: '64px', top: '172px' }, b: { left: '40px', top: '400px' }, c: { right: '64px', top: '168px' } }[PG];
      const d = el('div', '', Object.assign({ position: 'absolute', zIndex: 80, whiteSpace: 'nowrap', opacity: 0, display: 'flex', flexDirection: V ? 'column' : 'row', gap: V ? '16px' : '30px', font: '800 ' + (V ? 34 : 36) + 'px ' + F }, pos),
        N.map((n, j) => '<span style="color:' + (j == K ? C[j] : 'rgba(255,255,255,.55)') + ';' + (j == K ? 'text-shadow:0 0 18px ' + C[j] + '99' : '') + '">' + (j == K ? '●' : '○') + ' ' + n + '</span>').join('')); S.appendChild(d);
      tl2.fromTo(d, { opacity: 0 }, { opacity: 1, duration: .6, immediateRender: false }, .4); }; }
  const TX2 = new URLSearchParams(location.search).get('tx') != '0', TX2_OUT = { c12n_mq: 1, c12n_mg: 1, c13n_mt: 1, c14n_mt: 1 }, TX2_IN = { c12n_mq: 'w12_01', c12n_mg: 'w12_01', c13n_mt: 'w13_01', c14n_mt: 'w14_01', c15n_mt: 'w15_01' }, TX2_FORCE = new URLSearchParams(location.search).get('h1') ? {} : { opA: 1 }; if (new URLSearchParams(location.search).get('h1') == '2') delete TX2_IN.c12n_mg;   // opA: 끝이 비어 있어 빛 줄이 가운데서 자라나 12 제목으로   // 12-09: 2막 이음 12→13 · 13→14 · 14→15 를 접히는 가로선으로(옛 모습 &tx=0)
  let foldOut = TX2 && (!!TX2_FORCE[window.SCENE] || (new URLSearchParams(location.search).get('h1') == '1' && window.SCENE == 'opA'));   // 12-10: 1번 소개 중복 — 11 의 「성경미션」 카드가 가운데로 와서 접혀 빛 줄이 되고 12 제목으로 펼쳐짐
  if (new URLSearchParams(location.search).get('xf')) {   // 겹쳐 넘기기: 끝에서 화면 전체가 검게 꺼지지 않고 내용만 옅어지며, 로고 · 교회 이름은 계속 남는다
    const S = $('#stage'), tags = [], bt = brandTag, ct = churchTag; brandTag = (...a) => { const d = bt(...a); tags.push(d); return d; }; churchTag = (...a) => { const d = ct(...a); tags.push(d); return d; };
    const tlp = new Proxy(tl, { get(t, k) { if (k == 'to') return (tg, v, pos) => (tg === S && v && v.opacity === 0) ? (TX2 && TX2_OUT[window.SCENE] ? (foldOut = true, t) : ((new URLSearchParams(location.search).get('h1') == '2' && window.SCENE == 'opA') ? t : t.to(S.firstElementChild, { opacity: 0, duration: .5 }, T.total - .5))) : t.to(tg, v, pos); const f = t[k]; return typeof f == 'function' ? f.bind(t) : f; } });
    BUILDERS[window.SCENE](tlp, T); gsap.set(tags, { opacity: 1 }); $('#stage').style.background = BG_STD;
    if (TX2 && (foldOut || TX2_IN[window.SCENE])) {   // 내용 전체를 한 겹(fw)으로 묶어 빛 줄(가운데 470, 폭 900)로 접고 · 펼친다. 카메라 확대(1→1.04)를 빼고 계산
      const cam = S.firstElementChild, Y2 = 470, W2 = 900, fw = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); while (cam.firstChild) fw.appendChild(cam.firstChild); cam.appendChild(fw);
      const yc = t => 540 + (Y2 - 540) / (1 + .04 * t / T.total);
      if (TX2_IN[window.SCENE]) { const t = LN(TX2_IN[window.SCENE]).s + (V11 && window.SCENE == 'c12n_mq' ? .05 : .45), ln = txLine(S, 960, Y2, W2); gsap.set(ln, { opacity: 1 }); gsap.set(fw, { scaleY: .03, transformOrigin: '960px ' + yc(t) + 'px' }); tl.to(fw, { scaleY: 1, duration: .6, ease: 'expo.out' }, t); tl.to(ln, { opacity: 0, scaleX: 1.08, duration: .18 }, t); sfx(t, 'whoosh', .4); }
      if (foldOut && TX2_FORCE[window.SCENE]) { const ln = txLine(S, 960, Y2, W2); tl.fromTo(ln, { opacity: 0, scaleX: .02 }, { opacity: 1, scaleX: 1, duration: V11 ? .55 : 1.0, ease: 'power2.out', immediateRender: false }, T.total - (V11 ? .7 : 1.6)); sfx(T.total - (V11 ? .7 : 1.6), 'whoosh', .4); }
      else if (foldOut) { const t0 = T.total - 1.0, ln = txLine(S, 960, Y2, W2); tl.set(fw, { transformOrigin: '960px ' + yc(t0) + 'px' }, t0); tl.to(fw, { scaleY: .02, duration: .45, ease: 'power2.in' }, t0); tl.to(fw, { opacity: 0, duration: .08 }, t0 + .42); tl.fromTo(ln, { opacity: 0, scaleX: .7 }, { opacity: 1, scaleX: 1, duration: .2, immediateRender: false }, t0 + .38); sfx(t0 + .1, 'whoosh', .5); }
    }
    return;
  }
  BUILDERS[window.SCENE](tl, T); if (!new URLSearchParams(location.search).has('keepbg')) $('#stage').style.background = BG_STD; }

// 32번(새) 포스터 영화 연출(2026-12-09, 음성 없이 먼저): 포스터 레이어를 카메라 이동(돌리 인 → 틸트 → 풀백 → 푸시) · 시차 · 초점 흐림 · 폰→알약 변신 · 접힌 줄 글자로 살아 움직이게 보여 준다.
BUILDERS.c32p = (tl, T) => {
  const S = $('#stage'), F = 'Pretendard, sans-serif', MT = '#34d399';
  S.style.background = BG_STD;
  const cam = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '960px 540px' }); S.appendChild(cam);
  const lay = (k, x, y, w, h, css, par) => { const im = el('img', '', Object.assign({ position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', opacity: 0 }, css || {})); im.src = (window.POSTER_DIR || 'stills/poster/') + k + (k == 'bg' ? '.jpg' : '.png'); (par || cam).appendChild(im); return im; };
  const wrap = (css, par) => { const d = el('div', '', Object.assign({ position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }, css)); (par || cam).appendChild(d); return d; };
  ['top', 'bottom'].forEach(k => S.appendChild(el('div', '', { position: 'absolute', left: 0, [k]: 0, width: '1920px', height: BAND_H + 'px', background: '#000', zIndex: 90 })));
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .2);
  const FADE = 'linear-gradient(#000 38%, transparent 56%)', PX4 = [285, 735, 1185, 1635];
  // 먼 층(별 · 빛) / 중간 층(폰 · 알약 · 설명) / 앞 층(띠 · 얼굴 줄 · 문구)
  const far = wrap({}), mid = wrap({}), front = wrap({});
  const stars = lay('stars', 0, 0, 1920, 1080, {}, far), spark = lay('spark', 0, 0, 1920, 1080, { filter: 'hue-rotate(-125deg) saturate(.6)' }, far), moon = lay('moon', 0, 0, 1920, 1080, {}, far), beam = lay('beam', 0, 0, 1920, 1080, { filter: 'hue-rotate(-125deg) saturate(.75) brightness(.9)' }, far), meteor = lay('meteor', 0, 0, 1920, 1080, {}, far);
  const dots = lay('dots', 0, 0, 1920, 1080, {}, mid), ph = [], pl = [], ds = [];
  for (let i = 0; i < 4; i++) { ph.push(lay('p' + (i + 1), PX4[i] - 200, 298, 400, 784, { transformOrigin: '50% 100%', webkitMaskImage: FADE, maskImage: FADE }, mid)); pl.push(lay('a' + (i + 1), PX4[i] - 158.5, 150, 317, 80, { transformOrigin: '50% 50%' }, mid)); ds.push(lay('d' + (i + 1), PX4[i] - 118, 230, 236, 38, {}, mid)); }
  const title = lay('title', 573, 24, 773, 116, {}, front), band = lay('band', 614, 704, 692, 118, { transformOrigin: '50% 50%' }, front), kids = lay('kids', 0, 0, 1920, 1080, {}, front), tag = lay('tag', 0, 0, 1920, 1080, { transformOrigin: '960px 926px' }, front);
  
  const to = (e, o, t, d, ease) => tl.to(e, Object.assign({ duration: d || .8, ease: ease || 'power2.out' }, o), t);
  const K = .88;   // 위아래 검은 띠 안에 포스터가 다 들어오게 하는 기본 배율
  // ── 카메라: 돌리 인 → 틸트(얼굴 줄) → 띠 → 문구 → 풀백 → 푸시
  const camTo = (t, d, sc, y, x) => tl.to(cam, { scale: sc * K, y: y, x: x || 0, duration: d, ease: 'power2.inOut' }, t);
  tl.set(cam, { scale: 1.5 * K, y: -40 });
  camTo(0, 2.0, 1.62, -50); camTo(2.0, 3.6, 1.36, -300); camTo(6.0, 3.4, 1.30, -250); camTo(10.0, 2.6, 1.32, -330, 0); camTo(13.0, 2.0, 1.0, 0); camTo(15.0, 4.2, 1.0, 0);
  tl.to(cam, { scale: 1.04 * K, duration: 3.6, ease: 'none' }, 19.0);
  // ── 0~2초: 별가루와 폰 실루엣
  to(stars, { opacity: 1 }, 0, 1.4); to(spark, { opacity: 1 }, .4, 1.6); to(moon, { opacity: .8 }, .8, 1.6);
  tl.fromTo(meteor, { x: -240, y: 80, opacity: 0 }, { x: 260, y: -20, opacity: .8, duration: 2.2, ease: 'power1.out' }, .5); tl.to(meteor, { opacity: 0, duration: .8 }, 2.4);
  tl.fromTo(spark, { scale: .94, transformOrigin: '50% 50%' }, { scale: 1.05, duration: 3, yoyo: true, repeat: 6, ease: 'sine.inOut' }, 0);
  tl.set(mid, { filter: 'blur(9px)', y: 34 });
  ph.forEach((p, i) => { tl.fromTo(p, { opacity: 0, y: 90 }, { opacity: .45, y: 0, duration: 1.3, ease: 'power3.out', immediateRender: false }, .2 + i * .22); });
  to(beam, { opacity: .6 }, 1.0, 1.4);
  // ── 2~6초: 얼굴 줄이 왼쪽에서 오른쪽으로 물결치듯 열림, 폰은 뒤로 흐려짐
  tl.fromTo(kids, { opacity: 0, x: -260 }, { opacity: 1, x: 0, duration: 2.6, ease: 'power3.out', immediateRender: false }, 2.4);
    to(mid, { filter: 'blur(11px)' }, 2.0, 1.2); tl.to(ph, { opacity: .25, duration: 1.2 }, 2.0);
  // ── 6~10초: 폰 네 알약이 가운데로 모이며 가족팀 · 친구팀 띠로 변신
  pl.forEach((p, i) => { tl.fromTo(p, { opacity: 0, scale: .6 }, { opacity: .9, scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, 5.6 + i * .12); });
  pl.forEach((p, i) => { const cx = PX4[i], dx = 960 - cx, dy = 763 - 190 - 34; tl.to(p, { x: dx, y: dy, scale: .5, duration: 1.0, ease: 'power3.inOut' }, 6.6 + i * .05); tl.to(p, { opacity: 0, duration: .35 }, 7.4 + i * .05); });
  tl.set(band, { opacity: 0, scaleX: .15 }); tl.to(band, { opacity: 1, duration: .3 }, 7.2); tl.to(band, { scaleX: 1, duration: .9, ease: 'back.out(1.4)' }, 7.2);
  tl.fromTo(beam, { opacity: .6 }, { opacity: 1, duration: .5, yoyo: true, repeat: 1 }, 7.6);
  // ── 10~13초: 「하나의 말씀 · 하나의 팀 · 하나의 도전」이 세 마디로 열림, 폰이 다시 또렷해짐
  tl.fromTo(tag, { opacity: 0, scale: 1.1 }, { opacity: 1, scale: 1, duration: 1.4, ease: 'power3.out', immediateRender: false }, 10.4);
  [[0, 10.4], [1, 11.4], [2, 12.4]].forEach(([i, t]) => { to(ph[i], { opacity: .85 }, t, .8); });
  to(ph[3], { opacity: .85 }, 12.4, .8);
  to(mid, { filter: 'blur(0px)' }, 12.6, 1.2);
  // ── 13~15초: 풀백으로 포스터 전체, 제목 · 폰 · 알약 · 설명이 켜짐
  tl.to(ph, { opacity: 1, duration: 1.0 }, 13.2);
  to(title, { opacity: 1, y: 0 }, 13.4, 1.0); tl.fromTo(title, { y: -24 }, { y: 0, duration: 1.0, ease: 'power3.out', immediateRender: false }, 13.4);
  pl.forEach((p, i) => { tl.set(p, { x: 0, y: 0, scale: 1 }, 13.0); tl.fromTo(p, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, 13.6 + i * .15); tl.fromTo(ds[i], { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .6, ease: 'power2.out', immediateRender: false }, 13.9 + i * .15); });
  to(dots, { opacity: 1 }, 14.0, 1.0); to(beam, { opacity: 1 }, 13.4, 1.2);
  // 빛줄기 한 번 훑고 지나감
  const sw = el('div', '', { position: 'absolute', left: '200px', top: '120px', width: '160px', height: '840px', background: 'linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.35),rgba(255,255,255,0))', opacity: 0, filter: 'blur(8px)', zIndex: 5 }); cam.appendChild(sw);
  tl.fromTo(sw, { opacity: .9, x: 0 }, { x: 1400, duration: 1.8, ease: 'power1.inOut', immediateRender: false }, 15.4); tl.to(sw, { opacity: 0, duration: .3 }, 17.0);
  // ── 15~19초: 제자리에서 살아 숨 쉬듯 움직임(알약 · 얼굴 줄 · 띠)
  tl.to(pl, { y: -8, duration: .9, yoyo: true, repeat: 4, ease: 'sine.inOut', stagger: .12 }, 15.0);
  tl.to(kids, { y: -8, duration: 1.1, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 15.2);
  tl.to(band, { scale: 1.04, duration: 1.0, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 15.0);
  tl.to(tag, { y: -6, duration: 1.2, yoyo: true, repeat: 2, ease: 'sine.inOut' }, 15.4);
  // 4~13초 정지 구간에 움직임: 얼굴 줄 물결 · 흐린 폰 천천히 흐름 · 띠 숨쉬기 · 별가루 흐름
  tl.to(kids, { y: -10, duration: .9, yoyo: true, repeat: 9, ease: 'sine.inOut' }, 5.2);
  tl.to(mid, { x: -40, duration: 9, ease: 'none' }, 3.0); tl.to(mid, { x: 0, duration: 1.6, ease: 'power2.inOut' }, 12.6); tl.to(far, { x: 30, duration: 10, ease: 'none' }, 3.0);
  tl.to(band, { y: -6, duration: .8, yoyo: true, repeat: 5, ease: 'sine.inOut' }, 8.4);
  tl.to(tag, { y: -6, duration: .9, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 11.8);
  sfx(0, 'swell', .8); sfx(2.4, 'whoosh', .7); sfx(7.2, 'whoosh', .8); sfx(7.9, 'ding', .8); [10.4, 11.4, 12.4].forEach(t => sfx(t + .1, 'ding', .8)); sfx(13.6, 'bell', .7);
  tl.to(cam, { opacity: 0, duration: 1.2 }, T.total - 1.2);
};

// 32번(새) 단순판(2026-12-09 사용자 「스케치 수준, 검증 없이」): 카메라는 한 번만 물러나고, 포스터 요소가 차례로 켜진다. 알약 변신 · 빛줄기 · 틸트 없음.
BUILDERS.c32q = (tl, T) => {
  const S = $('#stage'); S.style.background = BG_STD;
  const cam = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '960px 540px' }); S.appendChild(cam);
  const lay = (k, x, y, w, h, css) => { const im = el('img', '', Object.assign({ position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', opacity: 0 }, css || {})); im.src = (window.POSTER_DIR || 'stills/poster/') + k + (k == 'bg' ? '.jpg' : '.png'); cam.appendChild(im); return im; };
  ['top', 'bottom'].forEach(k => S.appendChild(el('div', '', { position: 'absolute', left: 0, [k]: 0, width: '1920px', height: BAND_H + 'px', background: '#000', zIndex: 90 })));
  const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); tl.to([bl, ct], { opacity: 1, duration: .8 }, .2);
  const FADE = 'linear-gradient(#000 38%, transparent 56%)', PX4 = [285, 735, 1185, 1635], K = .88;
  const stars = lay('stars', 0, 0, 1920, 1080), spark = lay('spark', 0, 0, 1920, 1080, { filter: 'hue-rotate(-125deg) saturate(.6)' }), dots = lay('dots', 0, 0, 1920, 1080), ph = [], pl = [], ds = [];
  for (let i = 0; i < 4; i++) { ph.push(lay('p' + (i + 1), PX4[i] - 200, 332, 400, 784, { transformOrigin: '50% 100%', webkitMaskImage: FADE, maskImage: FADE })); pl.push(lay('a' + (i + 1), PX4[i] - 158.5, 184, 317, 80)); ds.push(lay('d' + (i + 1), PX4[i] - 118, 264, 236, 38)); }
  const title = lay('title', 573, 24, 773, 116), band = lay('band', 614, 704, 692, 118), kids = lay('kids', 0, 0, 1920, 1080), tag = lay('tag', 0, 0, 1920, 1080);
  const to = (e, o, t, d, ease) => tl.to(e, Object.assign({ duration: d || .8, ease: ease || 'power2.out' }, o), t);
  // 카메라: 한 번만 물러남(1.18 → 1.0), 이후 아주 느린 푸시
  tl.fromTo(cam, { scale: 1.18 * K }, { scale: K, duration: 8.0, ease: 'power2.inOut', immediateRender: false }, 0); tl.to(cam, { scale: 1.03 * K, duration: 5.0, ease: 'none' }, 8.0);
  to(stars, { opacity: 1 }, 0, 1.4); to(spark, { opacity: 1 }, .4, 1.6); tl.fromTo(spark, { scale: .96, transformOrigin: '50% 50%' }, { scale: 1.05, duration: 3, yoyo: true, repeat: 4, ease: 'sine.inOut', immediateRender: false }, 0);
  // 1) 폰 · 알약 · 설명
  ph.forEach((p, i) => tl.fromTo(p, { opacity: 0, y: 80 }, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', immediateRender: false }, .5 + i * .3));
  pl.forEach((p, i) => { tl.fromTo(p, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, .9 + i * .3); tl.fromTo(ds[i], { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .6, immediateRender: false }, 1.2 + i * .3); });
  to(dots, { opacity: 1 }, 2.2, 1.0); tl.fromTo(title, { opacity: 0, y: -24 }, { opacity: 1, y: 0, duration: 1.0, ease: 'power3.out', immediateRender: false }, 2.4);
  // 2) 가족팀 · 친구팀 띠
  tl.fromTo(band, { opacity: 0, scaleX: .2 }, { opacity: 1, scaleX: 1, duration: .9, ease: 'back.out(1.4)', immediateRender: false }, 4.4);
  // 3) 얼굴 줄
  tl.fromTo(kids, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.4, ease: 'power3.out', immediateRender: false }, 5.8);
  // 4) 하나의 말씀 · 하나의 팀 · 하나의 도전
  tl.fromTo(tag, { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 1.4, ease: 'power3.out', immediateRender: false }, 7.6);
  // 완성 뒤 숨쉬기
  tl.to(pl, { y: -8, duration: .9, yoyo: true, repeat: 5, ease: 'sine.inOut', stagger: .1 }, 8.6); tl.to(kids, { y: -8, duration: 1.0, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 9.0);
  sfx(0, 'swell', .8); sfx(.5, 'whoosh', .6); sfx(4.4, 'ding', .7); sfx(5.8, 'pop', .7); sfx(7.6, 'bell', .8);
  tl.to(cam, { opacity: 0, duration: 1.2 }, T.total - 1.2);
};
BUILDERS.c3132 = (tl, T) => c20k(tl, T, 1500);

// 12-10 2막 「점수가 쌓여서 믿음이 자란다」 표현 시안(12번 끝, 도장 · 점수 → 믿음이 자랍니다): 가(c12x_a) 새싹 → 나무 → 숲 · 나(c12x_b) 별 모으기 → 별자리 · 다(c12x_c) 점수 계단 → 깃발
function c12x(tl, T, V, ctx) {   // ctx 가 있으면 12번 본편 안에서 쓰는 끝 부분(로고 · 배경 · 끝 페이드는 본편 것)
  const S = ctx ? ctx.S : $('#stage'), cam = ctx ? ctx.cam : cineBase(S), F = 'Pretendard, sans-serif', l1 = LN('w12n_05'), l2 = LN('w12n_06'), G = '#34d399', G2 = '#6fe0b8', YL = '#ffd25a';
  const CC = ['#EC4899', '#22C55E', '#F97316', '#3B82F6']; if (!ctx) { const bl = brandTag(S, '성경말씀', 'L', 50), ct = churchTag(S); gsap.set([bl, ct], { opacity: 1 }); }
  let z = 11; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647, put = (css, html) => cam.appendChild(el('div', '', Object.assign({ position: 'absolute' }, css), html));
  const SX = [645, 855, 1065, 1275], SY = 640, D = 110, tG = l1.e + .15, HK = [70, 140, 210, 280], BYK = 800;   // HK: V=='k' 계단 기둥 높이(12-12 사용자: 기둥을 조금씩 낮춤)
  // 점수 표시
  const sc = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '150px', textAlign: 'center', font: '800 84px ' + F, color: '#fff', opacity: 0 }, (V == 'k' ? '<span style="color:' + YL + '">점수</span>가 쌓여요' : '점수 <span style="color:' + YL + '">0</span>')); cam.appendChild(sc); const sn = sc.querySelector('span'), cnt = { v: 0 };   // V=='k'(12-12 사용자 확정 3번): 점수 숫자 없이 「점수가 쌓여요」 글자와 도장 4개만
  soft(tl, sc, l1.s + .2, .6, 12);
  // 도장 4개 찍힘
  const stamps = SX.map((x, i) => { const e = put({ left: (x - D / 2) + 'px', top: ((V == 'k' ? BYK - HK[i] - 70 : SY) - D / 2) + 'px', width: D + 'px', height: D + 'px', borderRadius: '50%', border: '7px solid ' + CC[i], boxSizing: 'border-box', background: 'rgba(255,255,255,.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 34px ' + F, color: '#fff', opacity: 0, zIndex: 8, boxShadow: '0 0 30px ' + CC[i] + '88' }, '완료'); return cam.lastChild; });
  stamps.forEach((e, i) => { const t = l1.s + .8 + i * .85; tl.fromTo(e, { opacity: 0, scale: 2.2 }, { opacity: 1, scale: 1, duration: .25, ease: 'power3.in', immediateRender: false }, t); sfx(t + .15, 'stamp', .9);
    if (V != 'k') { tl.to(cnt, { v: (i + 1) * 10, duration: .3, ease: 'none', onUpdate: () => { sn.textContent = Math.round(cnt.v); } }, t + .2); tl.fromTo(sc, { scale: 1 }, { scale: 1.12, duration: .15, yoyo: true, repeat: 1, immediateRender: false }, t + .2); } });
  if (V == 'k') {   // 12-12 사용자 확정(2·3번 합작 1안): 「점수가 쌓여요」 + 도장이 얹힌 낮은 계단(1점~4점)
    SX.forEach((x, i) => { const t = l1.s + .8 + i * .85; put({ left: (x - 85) + 'px', top: (BYK - HK[i]) + 'px', width: '170px', height: (HK[i] + (V == 'k' ? 30 : 0)) + 'px', borderRadius: '14px 14px 0 0', background: V == 'k' ? 'linear-gradient(180deg,' + CC[i] + ' 0%,' + CC[i] + 'cc 55%,' + CC[i] + '00 100%)' : 'linear-gradient(180deg,' + CC[i] + ',' + CC[i] + 'cc)', boxShadow: '0 0 24px ' + CC[i] + '55', opacity: 0, zIndex: 3, transformOrigin: '50% 100%', font: '800 52px ' + F, color: '#fff', textAlign: 'center', paddingTop: '14px', boxSizing: 'border-box' }, (i + 1) + '점'); tl.fromTo(cam.lastChild, { opacity: 0, scaleY: 0 }, { opacity: 1, scaleY: 1, duration: .4, ease: 'back.out(1.5)', immediateRender: false }, t - .1); });
  }
  const cap = kwPill(cam, '<b>믿음</b>이 자랍니다', '#6fe0b8', 862, 54); soft(tl, cap, l2.s + 1.2, 1.0, 16); sfx(l2.s + 1.3, 'ding', .6);
  const GY = 800;   // 땅 높이
  if (V == 'a') {   // 가: 새싹 → 나무 → 숲
    const gr = put({ left: '0px', top: GY + 'px', width: '1920px', height: '10px', background: 'linear-gradient(90deg,transparent,#2f6f4f 20%,#3fa070 50%,#2f6f4f 80%,transparent)', opacity: 0, transformOrigin: '50% 50%' }); const gl = cam.lastChild; tl.fromTo(gl, { opacity: 0, scaleX: .1 }, { opacity: 1, scaleX: 1, duration: .8, ease: 'power2.out', immediateRender: false }, tG - .1);
    const tree = (x, s, col, t, dur) => { const g = el('div', '', { position: 'absolute', left: x + 'px', top: GY + 'px', width: '0px', height: '0px', opacity: 0, zIndex: 5 }); cam.appendChild(g);
      g.appendChild(el('div', '', { position: 'absolute', left: (-9 * s) + 'px', top: (-130 * s) + 'px', width: 18 * s + 'px', height: 130 * s + 'px', borderRadius: 8 * s + 'px', background: 'linear-gradient(90deg,#7a4b2a,#a8693a)' }));
      [[0, -170, 78], [-52, -135, 56], [52, -135, 56], [0, -215, 52]].forEach(([dx, dy, r]) => g.appendChild(el('div', '', { position: 'absolute', left: ((dx - r) * s) + 'px', top: ((dy - r) * s) + 'px', width: 2 * r * s + 'px', height: 2 * r * s + 'px', borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%,' + col + ',' + col + 'cc 60%,#1d5a3d)', boxShadow: '0 0 24px ' + col + '66' })));
      gsap.set(g, { transformOrigin: '0px 0px', scale: 0 }); tl.fromTo(g, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: dur, ease: 'back.out(1.4)', immediateRender: false }, t); return g; };
    SX.forEach((x, i) => { const t0 = tG + i * .25;   // ① 도장이 씨앗으로 떨어짐 → 새싹
      tl.to(stamps[i], { y: GY - SY - 20, scale: .3, duration: .6, ease: 'power2.in' }, t0); tl.to(stamps[i], { opacity: 0, duration: .2 }, t0 + .55); sfx(t0 + .55, 'tick', 1.2);
      const st = el('div', '', { position: 'absolute', left: (x - 4) + 'px', top: GY + 'px', width: '8px', height: '0px', borderRadius: '4px', background: G2, boxShadow: '0 0 12px ' + G2, zIndex: 4 }); cam.appendChild(st);
      tl.to(st, { top: GY - 90, height: 90, duration: .7, ease: 'power2.out' }, t0 + .7);
      [-1, 1].forEach(sd => { const lf = el('div', '', { position: 'absolute', left: (x + (sd < 0 ? -46 : 2)) + 'px', top: (GY - 96) + 'px', width: '44px', height: '24px', borderRadius: '24px 0 24px 0', background: G2, boxShadow: '0 0 12px ' + G2, zIndex: 4, opacity: 0, transform: sd < 0 ? 'scaleX(-1)' : 'none', transformOrigin: sd < 0 ? '100% 100%' : '0 100%' }); cam.appendChild(lf); tl.fromTo(lf, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(2)', immediateRender: false }, t0 + 1.1); tl.to(lf, { opacity: 0, duration: .3 }, t0 + 2.0); });
      tl.to(st, { opacity: 0, duration: .3 }, t0 + 2.0); sfx(t0 + 1.1, 'pop', .6);
      tree(x, 1, ['#3fbf7f', '#34d399', '#5fd08a', '#2fb2a0'][i], t0 + 2.0, 1.1); sfx(t0 + 2.0, 'ding', .5); });
    // ③ 숲: 카메라가 물러나며 뒤에 나무가 줄줄이 늘어남
    const f0 = l2.s - .6; const trees = [];
    for (let k = 0; k < 16; k++) { const x = 140 + k * 108 + (rnd() - .5) * 40, s = .45 + rnd() * .3; if (Math.abs(x - 960) < 360 && Math.abs(x - 960) % 210 < 110) { } trees.push([x, s, ['#2f9e6b', '#3fbf7f', '#27865a', '#34d399'][k % 4]]); }
    trees.sort((a, b) => Math.abs(a[0] - 960) - Math.abs(b[0] - 960)); trees.forEach(([x, s, col], k) => { const g = tree(x, s, col, f0 + .15 + k * .12, .8); g.style.zIndex = 2; sfx(f0 + .15 + k * .12, 'pop', .25); });
    tl.to(cam, { scale: .86, transformOrigin: '960px 760px', duration: 2.4, ease: 'power2.inOut' }, f0);
    for (let k = 0; k < 26; k++) { const fx = 100 + rnd() * 1720, fy = 380 + rnd() * 400, d = el('div', '', { position: 'absolute', left: fx + 'px', top: fy + 'px', width: '8px', height: '8px', borderRadius: '50%', background: '#fff7c8', boxShadow: '0 0 14px #ffe98a', opacity: 0, zIndex: 7 }); cam.appendChild(d); const t = f0 + 1.0 + rnd() * 1.6; tl.fromTo(d, { opacity: 0, y: 0 }, { opacity: 1, y: -40 - rnd() * 50, duration: 1.6, yoyo: true, repeat: 1, ease: 'sine.inOut', immediateRender: false }, t); }
  }
  if (V == 'b') {   // 나: 별 모으기 → 별자리
    const PT = [[730, 510], [905, 410], [1075, 500], [1250, 400]], star = (c, sz) => '<div style="font:900 ' + sz + 'px ' + F + ';color:' + c + ';text-shadow:0 0 30px ' + c + ';line-height:1">✦</div>';
    const svg = put({ left: 0, top: 0, width: '1920px', height: '1080px', zIndex: 3 }, '<svg width="1920" height="1080">' + PT.slice(1).map((p, i) => '<line id="cl' + i + '" x1="' + PT[i][0] + '" y1="' + PT[i][1] + '" x2="' + p[0] + '" y2="' + p[1] + '" stroke="#ffe98a" stroke-width="4" stroke-linecap="round" stroke-dasharray="400" stroke-dashoffset="400" opacity=".85"/>').join('') + '</svg>');
    const sv = cam.lastChild;
    const sp = PT.map(([x, y], i) => { const e = put({ left: (x - 40) + 'px', top: (y - 40) + 'px', width: '80px', height: '80px', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0, zIndex: 6 }, star(CC[i] == '#3B82F6' ? '#6aa8ff' : CC[i], 80)); return cam.lastChild; });
    SX.forEach((x, i) => { const t0 = tG + i * .45, [px, py] = PT[i];   // 도장이 별이 되어 하늘로
      tl.to(stamps[i], { y: py - SY, x: px - x, scale: .4, duration: 1.0, ease: 'power2.inOut' }, t0); tl.to(stamps[i], { opacity: 0, duration: .25 }, t0 + .8);
      tl.fromTo(sp[i], { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(2.5)', immediateRender: false }, t0 + .8); sfx(t0 + .8, 'ding', .5);
      tl.fromTo(sp[i], { rotation: 0 }, { rotation: 90, duration: 3, ease: 'none', immediateRender: false }, t0 + .8);
      if (i) { const ln = sv.querySelector('#cl' + (i - 1)); tl.to(ln, { strokeDashoffset: 0, duration: .5, ease: 'power1.out' }, t0 + 1.0); } });
    // 작은 별들이 하나둘 켜지며 하늘이 채워짐
    for (let k = 0; k < 70; k++) { const x = 80 + rnd() * 1760, y = 90 + rnd() * 600, sz = 8 + rnd() * 14, d = put({ left: x + 'px', top: y + 'px', width: sz + 'px', height: sz + 'px', borderRadius: '50%', background: '#fff', boxShadow: '0 0 ' + sz + 'px #fff', opacity: 0, zIndex: 2 }); const e = cam.lastChild, t = tG + 1.5 + k * .055 + rnd() * .3; tl.fromTo(e, { opacity: 0, scale: .2 }, { opacity: .35 + rnd() * .6, scale: 1, duration: .5, immediateRender: false }, t); tl.to(e, { opacity: .2, duration: 1 + rnd(), yoyo: true, repeat: 3, ease: 'sine.inOut' }, t + .6); }
    sfx(tG + 1.6, 'swell', .5);
    const m0 = l2.s - .4; sp.forEach((e, i) => { tl.to(e, { scale: 1.9, duration: 1.4, ease: 'sine.inOut' }, m0 + i * .15); }); tl.to(sv, { opacity: .5, duration: 1 }, m0);
    const halo = put({ left: '660px', top: '180px', width: '640px', height: '400px', borderRadius: '50%', background: 'radial-gradient(closest-side,rgba(255,233,138,.28),rgba(255,233,138,0))', opacity: 0, zIndex: 1 }); tl.fromTo(cam.lastChild, { opacity: 0 }, { opacity: 1, duration: 1.8 }, m0); sfx(m0, 'whoosh', .5);
  }
  if (V == 'c') {   // 다: 점수 계단 → 깃발
    const BX = [610, 800, 990, 1180], BW = 180, BH = [90, 190, 290, 390], BY = 830, ST = i => BY - BH[i];
    const blk = BX.map((x, i) => { const b = put({ left: x + 'px', top: ST(i) + 'px', width: BW + 'px', height: BH[i] + 'px', borderRadius: '14px 14px 0 0', background: 'linear-gradient(180deg,' + CC[i] + ',' + CC[i] + '77)', boxShadow: '0 0 30px ' + CC[i] + '66', opacity: 0, zIndex: 3, transformOrigin: '50% 100%' }); return cam.lastChild; });
    const hero = put({ left: '0px', top: '0px', width: '84px', height: '84px', borderRadius: '50%', background: '#fff3b8', border: '5px solid ' + YL, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 34px ' + F, color: '#0f1f3a', zIndex: 9, opacity: 0, boxShadow: '0 0 30px ' + YL + 'aa' }, '나'); const hr = cam.lastChild;
    const hx = i => BX[i] + BW / 2 - 42, hy = i => ST(i) - 84 - 4;
    gsap.set(hr, { x: 470, y: BY - 84 }); tl.fromTo(hr, { opacity: 0 }, { opacity: 1, duration: .4, immediateRender: false }, tG - .1);
    BX.forEach((x, i) => { const t0 = tG + i * .8;   // 도장 하나 = 계단 한 칸
      tl.to(stamps[i], { y: (ST(i) + 40) - SY, x: (x + BW / 2) - SX[i], scale: .6, duration: .7, ease: 'power2.in' }, t0 - .2); tl.to(stamps[i], { opacity: 0, duration: .2 }, t0 + .5);
      tl.fromTo(blk[i], { opacity: 0, scaleY: 0 }, { opacity: 1, scaleY: 1, duration: .55, ease: 'back.out(1.5)', immediateRender: false }, t0 + .45); sfx(t0 + .5, 'stamp', .6);
      tl.to(hr, { x: hx(i), duration: .55, ease: 'power1.inOut' }, t0 + .8); tl.to(hr, { y: hy(i), duration: .55, ease: 'bounce.out' }, t0 + .85); sfx(t0 + 1.1, 'tick', 1.4); });
    const fx = BX[3] + BW - 30, ftop = ST(3) - 260;   // 꼭대기 깃발
    const pole = put({ left: fx + 'px', top: ftop + 'px', width: '8px', height: '0px', borderRadius: '4px', background: '#e8eefc', zIndex: 4 }); const pl = cam.lastChild; const flag = put({ left: (fx + 8) + 'px', top: (ftop + 6) + 'px', width: '170px', height: '100px', background: 'linear-gradient(90deg,#ff4fa3,#ff7ec0)', clipPath: 'polygon(0 0,100% 12%,82% 50%,100% 88%,0 100%)', transformOrigin: '0 50%', opacity: 0, zIndex: 4 }); const fl = cam.lastChild;
    const tF = l2.s - .5; tl.to(pl, { height: 260, duration: .7, ease: 'power2.out' }, tF); tl.fromTo(fl, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .8, ease: 'back.out(1.6)', immediateRender: false }, tF + .6); sfx(tF + .6, 'whoosh', .5); sfx(tF + 1.2, 'ding', .7);
    tl.to(fl, { scaleX: .88, duration: .4, yoyo: true, repeat: 6, ease: 'sine.inOut' }, tF + 1.5);
    for (let k = 0; k < 24; k++) { const a = rnd() * 6.283, r = 80 + rnd() * 200, d = put({ left: fx + 'px', top: ftop + 'px', width: '12px', height: '12px', borderRadius: '2px', background: [CC[0], CC[1], CC[2], CC[3], YL][k % 5], opacity: 0, zIndex: 10 }); tl.fromTo(cam.lastChild, { opacity: 1, x: 0, y: 0, rotation: 0 }, { x: Math.cos(a) * r, y: Math.sin(a) * r * .6 + 90, rotation: 360 * rnd(), opacity: 0, duration: 1.4, ease: 'power2.out', immediateRender: false }, tF + 1.2 + rnd() * .2); }
    tl.to(hr, { y: '-=18', duration: .35, yoyo: true, repeat: 5, ease: 'sine.out' }, tF + 1.3);
  }
  if (V == 'c1' || V == 'c2' || V == 'c3' || V == 'c1a' || V == 'c1b' || V == 'c1c') {   // 다 개선(깃발 없음): c1 빛나는 계단(칸마다 +10, 꼭대기에서 빛이 터짐) · c2 계단이 계속 이어짐(카메라가 물러나 별 하늘까지) · c3 「나」가 올라갈수록 커짐
    const BX = [610, 800, 990, 1180], BW = 180, BH = [90, 190, 290, 390], BY = 830, ST = i => BY - BH[i], sc4 = [10, 20, 30, 40];
    const blk = BX.map((x, i) => { put({ left: x + 'px', top: ST(i) + 'px', width: BW + 'px', height: BH[i] + 'px', borderRadius: '14px 14px 0 0', background: 'linear-gradient(180deg,' + CC[i] + ',' + CC[i] + '77)', boxShadow: '0 0 30px ' + CC[i] + '66', opacity: 0, zIndex: 3, transformOrigin: '50% 100%', font: '800 54px ' + F, color: '#fff', textAlign: 'center', paddingTop: '14px', boxSizing: 'border-box' }, V[1] == '1' ? '+' + sc4[i] : ''); return cam.lastChild; });
    const HS = V == 'c3' ? [1, 1.35, 1.8, 2.4] : [1, 1, 1, 1];
    put({ left: '0px', top: '0px', width: '84px', height: '84px', borderRadius: '50%', background: '#fff3b8', border: '5px solid ' + YL, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '800 34px ' + F, color: '#0f1f3a', zIndex: 9, opacity: 0, boxShadow: '0 0 30px ' + YL + 'aa', transformOrigin: '50% 100%' }, '나'); const hr = cam.lastChild;
    const hx = i => V == 'c1c' ? BX[i] + 14 : BX[i] + BW / 2 - 42, hy = i => ST(i) - 84 - 4;
    gsap.set(hr, { x: 470, y: BY - 84 }); tl.fromTo(hr, { opacity: 0 }, { opacity: 1, duration: .4, immediateRender: false }, tG - .1);
    const ring = (x, y, t, col, r) => { put({ left: (x - 40) + 'px', top: (y - 40) + 'px', width: '80px', height: '80px', borderRadius: '50%', border: '5px solid ' + col, boxSizing: 'border-box', opacity: 0, zIndex: 8 }); tl.fromTo(cam.lastChild, { opacity: .9, scale: .4 }, { opacity: 0, scale: r || 3, duration: .9, ease: 'power2.out', immediateRender: false }, t); };
    BX.forEach((x, i) => { const t0 = tG + i * .8;
      tl.to(stamps[i], { y: (ST(i) + 40) - SY, x: (x + BW / 2) - SX[i], scale: .6, duration: .7, ease: 'power2.in' }, t0 - .2); tl.to(stamps[i], { opacity: 0, duration: .2 }, t0 + .5);
      tl.fromTo(blk[i], { opacity: 0, scaleY: 0 }, { opacity: 1, scaleY: 1, duration: .55, ease: 'back.out(1.5)', immediateRender: false }, t0 + .45); sfx(t0 + .5, 'stamp', .6);
      tl.to(hr, { x: hx(i), duration: .55, ease: 'power1.inOut' }, t0 + .8); tl.to(hr, { y: hy(i), duration: .55, ease: 'bounce.out' }, t0 + .85); sfx(t0 + 1.1, 'tick', 1.4);
      if (V[1] == '1') { ring(x + BW / 2, ST(i) + 6, t0 + 1.35, CC[i], 3.2); tl.fromTo(blk[i], { filter: 'brightness(1)' }, { filter: 'brightness(1.6)', duration: .2, yoyo: true, repeat: 1, immediateRender: false }, t0 + 1.35);
        for (let k = 0; k < 5; k++) { put({ left: (hx(i) + 34 - k * 10) + 'px', top: (hy(i) + 30 + k * 6) + 'px', width: '8px', height: '8px', borderRadius: '50%', background: '#fff7c8', boxShadow: '0 0 12px #ffe98a', opacity: 0, zIndex: 8 }); tl.fromTo(cam.lastChild, { opacity: 1, y: 0 }, { opacity: 0, y: 30 + k * 6, duration: .7, immediateRender: false }, t0 + .95 + k * .05); } }
      if (V == 'c3') { tl.to(hr, { scale: HS[i], duration: .5, ease: 'back.out(2)' }, t0 + 1.2); tl.to(hr, { boxShadow: '0 0 ' + (30 + i * 28) + 'px ' + YL + 'cc', duration: .5 }, t0 + 1.2); } });
    const tF = l2.s - .5;
    if (V == 'c1') {   // 꼭대기에서 빛이 터지고 계단이 왼쪽부터 차례로 켜짐
      const cx = BX[3] + BW / 2, cy = ST(3) - 46;
      for (let k = 0; k < 10; k++) { put({ left: (cx - 4) + 'px', top: (cy - 300) + 'px', width: '8px', height: '300px', background: 'linear-gradient(180deg,rgba(255,233,138,0),rgba(255,233,138,.7))', transformOrigin: '50% 100%', rotation: 0, opacity: 0, zIndex: 1 }); tl.fromTo(cam.lastChild, { opacity: 0, rotation: k * 36, scaleY: .2 }, { opacity: .8, scaleY: 1, duration: .8, ease: 'power2.out', immediateRender: false }, tF + .1); tl.to(cam.lastChild, { opacity: 0, duration: 1.0 }, tF + 1.4); }
      [0, .3, .6].forEach(d => ring(cx, cy, tF + .2 + d, YL, 5)); sfx(tF + .2, 'whoosh', .6); sfx(tF + .5, 'ding', .8); tl.to(hr, { scale: 1.5, duration: .5, ease: 'back.out(2)' }, tF + .3);
      blk.forEach((b, i) => tl.fromTo(b, { filter: 'brightness(1)' }, { filter: 'brightness(1.7)', duration: .25, yoyo: true, repeat: 1, immediateRender: false }, tF + .4 + i * .18));
    }
    if (V == 'c2') {   // 카메라가 물러나며 계단이 위로 계속 이어지고 하늘에 별이 켜짐
      const EX = [1370, 1560, 1750], EH = [490, 590, 690], ext = EX.map((x, i) => { put({ left: x + 'px', top: (BY - EH[i]) + 'px', width: BW + 'px', height: EH[i] + 'px', borderRadius: '14px 14px 0 0', background: 'linear-gradient(180deg,#8fb0ff,rgba(143,176,255,.12))', boxShadow: '0 0 24px #8fb0ff55', opacity: 0, zIndex: 3, transformOrigin: '50% 100%' }); return cam.lastChild; });
      tl.to(cam, { scale: .74, transformOrigin: '1060px 600px', duration: 2.2, ease: 'power2.inOut' }, tF); sfx(tF, 'whoosh', .5);
      ext.forEach((b, i) => { tl.fromTo(b, { opacity: 0, scaleY: 0 }, { opacity: 1, scaleY: 1, duration: .6, ease: 'back.out(1.4)', immediateRender: false }, tF + .8 + i * .55); tl.to(hr, { x: EX[i] + BW / 2 - 42, duration: .5, ease: 'power1.inOut' }, tF + 1.2 + i * .55); tl.to(hr, { y: BY - EH[i] - 88, duration: .5, ease: 'bounce.out' }, tF + 1.25 + i * .55); sfx(tF + 1.6 + i * .55, 'tick', 1.4); });
      for (let k = 0; k < 40; k++) { const x = 200 + rnd() * 1700, y = -250 + rnd() * 520, sz = 6 + rnd() * 12; put({ left: x + 'px', top: y + 'px', width: sz + 'px', height: sz + 'px', borderRadius: '50%', background: '#fff', boxShadow: '0 0 ' + sz + 'px #fff', opacity: 0, zIndex: 1 }); tl.fromTo(cam.lastChild, { opacity: 0 }, { opacity: .3 + rnd() * .6, duration: .8, immediateRender: false }, tF + 1.0 + rnd() * 2); }
    }
    if (V == 'c3') {   // 가장 높은 칸에서 「나」가 가장 크고 환하게
      const cx = BX[3] + BW / 2, cy = ST(3) - 90 * HS[3] / 1.2;
      [0, .35, .7].forEach(d => ring(cx, cy, tF + .2 + d, YL, 6)); sfx(tF + .2, 'whoosh', .6); sfx(tF + .5, 'ding', .8);
      const sun = put({ left: (cx - 300) + 'px', top: (cy - 300) + 'px', width: '600px', height: '600px', borderRadius: '50%', background: 'radial-gradient(closest-side,rgba(255,233,138,.45),rgba(255,233,138,0))', opacity: 0, zIndex: 1 }); tl.fromTo(cam.lastChild, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: 1.4, ease: 'power2.out', immediateRender: false }, tF + .2);
      tl.to(hr, { y: '-=14', duration: .45, yoyo: true, repeat: 5, ease: 'sine.out' }, tF + .8);
    }
    if (V == 'c1a') {   // 다1-가: 점수 숫자가 위에서 날아와 칸에 내려앉음, 꼭대기에서는 색종이
      BX.forEach((x, i) => { const t0 = tG + i * .8; gsap.set(blk[i], { color: 'rgba(255,255,255,0)' });
        put({ left: '900px', top: '250px', font: '800 54px ' + F, color: CC[i] == '#3B82F6' ? '#8fb0ff' : CC[i], textShadow: '0 0 20px ' + CC[i], opacity: 0, zIndex: 12 }, '+' + sc4[i]); const tk = cam.lastChild;
        tl.fromTo(tk, { opacity: 0, x: 0, y: 0, scale: 1.3 }, { opacity: 1, duration: .15, immediateRender: false }, t0 + .1); tl.to(tk, { x: (x + 40) - 900, y: (ST(i) + 14) - 250, scale: 1, duration: .6, ease: 'power2.in' }, t0 + .25);
        tl.to(tk, { opacity: 0, duration: .1 }, t0 + .85); tl.to(blk[i], { color: '#fff', duration: .15 }, t0 + .85); sfx(t0 + .85, 'pop', .5); });
      const cx = BX[3] + BW / 2, cy = ST(3) - 60; sfx(tF + .2, 'ding', .8); sfx(tF + .2, 'whoosh', .5); tl.to(hr, { scale: 1.3, duration: .4, ease: 'back.out(2)' }, tF + .3);
      for (let k = 0; k < 40; k++) { const col = [CC[0], CC[1], CC[2], CC[3], YL][k % 5]; put({ left: cx + 'px', top: cy + 'px', width: '12px', height: '18px', borderRadius: '2px', background: col, opacity: 0, zIndex: 11 }); const e = cam.lastChild, vx = (rnd() - .5) * 700, up = 160 + rnd() * 220;
        tl.fromTo(e, { opacity: 1, x: 0, y: 0, rotation: 0 }, { x: vx * .6, y: -up, rotation: 180 * rnd(), duration: .7, ease: 'power2.out', immediateRender: false }, tF + .2 + rnd() * .15); tl.to(e, { x: vx, y: 260 + rnd() * 120, rotation: 540 * rnd(), duration: 1.5, ease: 'power1.in' }, tF + .9 + rnd() * .15); tl.to(e, { opacity: 0, duration: .4 }, tF + 2.0 + rnd() * .3); }
    }
    if (V == 'c1b') {   // 다1-나: 칸마다 별이 하나씩 켜지고, 꼭대기에서 네 별이 모여 큰 별 하나가 됨
      const stars = BX.map((x, i) => { put({ left: (x + BW / 2 - 36) + 'px', top: (ST(i) - 190) + 'px', width: '72px', height: '72px', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '900 64px ' + F, color: CC[i] == '#3B82F6' ? '#6aa8ff' : CC[i], textShadow: '0 0 26px ' + CC[i], opacity: 0, zIndex: 6 }, '✦'); return cam.lastChild; });
      BX.forEach((x, i) => { const t0 = tG + i * .8; tl.fromTo(stars[i], { opacity: 0, scale: .2, y: 40 }, { opacity: 1, scale: 1, y: 0, duration: .5, ease: 'back.out(2.5)', immediateRender: false }, t0 + 1.4); sfx(t0 + 1.45, 'ding', .35); tl.to(stars[i], { rotation: 90, duration: 3, ease: 'none' }, t0 + 1.4); });
      const tx = BX[3] + BW / 2 - 36, ty = ST(3) - 270;   // 꼭대기 위 큰 별 자리
      stars.forEach((e, i) => { tl.to(e, { x: tx - (BX[i] + BW / 2 - 36), y: ty - (ST(i) - 190), duration: .9, ease: 'power2.inOut' }, tF + i * .12); tl.to(e, { opacity: 0, duration: .2 }, tF + .95 + i * .12); });
      put({ left: tx + 'px', top: ty + 'px', width: '72px', height: '72px', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '900 64px ' + F, color: '#ffe98a', textShadow: '0 0 40px #ffe98a', opacity: 0, zIndex: 7 }, '✦'); const big = cam.lastChild;
      tl.fromTo(big, { opacity: 0, scale: .5 }, { opacity: 1, scale: 2.6, duration: 1.2, ease: 'back.out(1.6)', immediateRender: false }, tF + 1.0); tl.to(big, { rotation: 180, duration: 5, ease: 'none' }, tF + 1.0); sfx(tF + 1.0, 'ding', .8); sfx(tF, 'whoosh', .5); ring(tx + 36, ty + 36, tF + 1.1, YL, 6);
    }
    if (V == 'c1c') {   // 다1-다: 칸 위에 씨앗 → 새싹 → 작은 나무 → 큰 나무(가안과 합침)
      const mini = (xc, yb, st, t) => { const g = el('div', '', { position: 'absolute', left: xc + 'px', top: yb + 'px', width: '0px', height: '0px', opacity: 0, zIndex: 5 }); cam.appendChild(g);
        if (st == 0) g.appendChild(el('div', '', { position: 'absolute', left: '-9px', top: '-16px', width: '18px', height: '18px', borderRadius: '50%', background: '#a8693a', boxShadow: '0 0 12px #a8693a88' }));
        if (st == 1) { g.appendChild(el('div', '', { position: 'absolute', left: '-4px', top: '-52px', width: '8px', height: '52px', borderRadius: '4px', background: G2 })); [-1, 1].forEach(sd => g.appendChild(el('div', '', { position: 'absolute', left: (sd < 0 ? -44 : 2) + 'px', top: '-58px', width: '42px', height: '24px', borderRadius: '24px 0 24px 0', background: G2, transform: sd < 0 ? 'scaleX(-1)' : 'none' }))); }
        if (st >= 2) { const k = st == 2 ? .42 : .65, col = st == 2 ? '#3fbf7f' : '#34d399'; g.appendChild(el('div', '', { position: 'absolute', left: (-9 * k) + 'px', top: (-130 * k) + 'px', width: 18 * k + 'px', height: 130 * k + 'px', borderRadius: '6px', background: 'linear-gradient(90deg,#7a4b2a,#a8693a)' }));
          [[0, -170, 78], [-52, -135, 56], [52, -135, 56], [0, -215, 52]].forEach(([dx, dy, r]) => g.appendChild(el('div', '', { position: 'absolute', left: ((dx - r) * k) + 'px', top: ((dy - r) * k) + 'px', width: 2 * r * k + 'px', height: 2 * r * k + 'px', borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%,' + col + ',' + col + 'cc 60%,#1d5a3d)', boxShadow: st == 3 ? '0 0 30px ' + col : 'none' }))); }
        gsap.set(g, { transformOrigin: '0px 0px' }); tl.fromTo(g, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.8)', immediateRender: false }, t); return g; };
      BX.forEach((x, i) => { const t0 = tG + i * .8; mini(x + BW - 34, ST(i), i, t0 + 1.35); sfx(t0 + 1.4, 'pop', .5); });
      const cx = BX[3] + BW - 34; [0, .4].forEach(d => ring(cx, ST(3) - 90, tF + .2 + d, G2, 5)); sfx(tF + .2, 'ding', .8);
    }
  }
  if (!ctx) tl.to(S, { opacity: 0, duration: .8 }, T.total - .8);
}
BUILDERS.c12x_k = (tl, T) => c12x(tl, T, 'k'); BUILDERS.c12x_c1a = (tl, T) => c12x(tl, T, 'c1a'); BUILDERS.c12x_c1b = (tl, T) => c12x(tl, T, 'c1b'); BUILDERS.c12x_c1c = (tl, T) => c12x(tl, T, 'c1c'); BUILDERS.c12x_c1 = (tl, T) => c12x(tl, T, 'c1'); BUILDERS.c12x_c2 = (tl, T) => c12x(tl, T, 'c2'); BUILDERS.c12x_c3 = (tl, T) => c12x(tl, T, 'c3'); BUILDERS.c12x_a = (tl, T) => c12x(tl, T, 'a'); BUILDERS.c12x_b = (tl, T) => c12x(tl, T, 'b'); BUILDERS.c12x_c = (tl, T) => c12x(tl, T, 'c');

// ===== 1막 처음 5초 새 시안 3가지(12-12 사용자: 클로버 무시, 처음부터 몰입) — 길이 5.7초, 끝은 기존처럼 빛 점이 01 얼굴 자리로 =====
const opRng = s => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
const opTitle = (cam, top, fs) => { const d = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: top + 'px', textAlign: 'center', font: '900 ' + fs + 'px Pretendard, sans-serif', color: '#fff', whiteSpace: 'nowrap', opacity: 0, textShadow: '0 0 40px rgba(61,242,166,.35)', zIndex: 20 }, '도전<span style="color:#22c55e">!</span><span style="color:#3b82f6">!</span><span style="color:#ec4899">!</span> <span style="color:#3df2a6">성경말씀</span>'); cam.appendChild(d); return d; };
const opName = (cam, top) => { const d = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: top + 'px', textAlign: 'center', font: '800 60px Pretendard, sans-serif', letterSpacing: '10px', color: '#e8eefc', opacity: 0, zIndex: 20 }, '잠실새내교회'); cam.appendChild(d); return d; };
const opBridge = (tl, S, cam, T, CX, CY) => { const t0 = T.total - 1.2, dot = txDot(S, CX, CY); tl.to(cam, { opacity: 0, duration: .4 }, t0); tl.fromTo(dot, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .25, immediateRender: false }, t0 + .5); tl.to(dot, { x: 500 - CX, y: 540 - CY, duration: .55, ease: 'power2.inOut' }, t0 + .6); sfx(t0 + .5, 'whoosh', .5); };
const opRing = (tl, cam, cx, cy, t, col) => { const r = el('div', '', { position: 'absolute', left: (cx - 120) + 'px', top: (cy - 120) + 'px', width: '240px', height: '240px', borderRadius: '50%', border: '5px solid ' + (col || 'rgba(255,255,255,.8)'), boxShadow: '0 0 40px rgba(255,255,255,.4)', opacity: 0, zIndex: 15 }); cam.appendChild(r); tl.fromTo(r, { opacity: .9, scale: .2 }, { opacity: 0, scale: 5, duration: 1.1, ease: 'power2.out', immediateRender: false }, t); };
const opDots = (cam, R, n, y0, y1, col) => Array.from({ length: n }, () => { const s = 1.5 + R() * 2.6, d = el('div', '', { position: 'absolute', left: (R() * 1920) + 'px', top: (y0 + R() * (y1 - y0)) + 'px', width: 2 * s + 'px', height: 2 * s + 'px', borderRadius: '50%', background: col || '#fff', boxShadow: '0 0 ' + (6 * s) + 'px rgba(255,255,255,.8)', opacity: 0 }); cam.appendChild(d); return d; });

// 가안: 별빛이 모여 큰 글자 「말씀」이 되었다가 흩어지며 제목
BUILDERS.c00_a = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), R = opRng(11), CX = 960, CY = 480;
  const lp = pool(cam, CX, CY, 700); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.2 }, 0); sfx(0, 'swell', .7);
  opDots(cam, R, 90, 100, 980).forEach(d => { const t = R() * 1.0, o = .3 + R() * .7; tl.fromTo(d, { opacity: 0 }, { opacity: o, duration: .6, immediateRender: false }, t); tl.to(d, { opacity: o * .35, duration: .9, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 1.3 + R() * .4); });
  const cv = document.createElement('canvas'); cv.width = 1920; cv.height = 1080; const cx = cv.getContext('2d'); cx.font = '900 400px Pretendard, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#fff'; cx.fillText('말씀', CX, CY);
  const im = cx.getImageData(0, 0, 1920, 1080).data, pts = []; for (let y = 0; y < 1080; y += 6) for (let x = 0; x < 1920; x += 6) if (im[(y * 1920 + x) * 4 + 3] > 128) pts.push([x, y]);
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
  const N = Math.min(pts.length, 340), COL = ['#fff', '#fff', '#ffd25a', '#6fe0b8', '#ff6fae', '#6aa8ff'];
  const glyph = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: (CY - 250) + 'px', height: '500px', lineHeight: '500px', textAlign: 'center', font: '900 400px Pretendard, sans-serif', color: '#fff', opacity: 0, textShadow: '0 0 60px rgba(255,255,255,.55)', zIndex: 12 }, '말씀'); cam.appendChild(glyph);
  const ps = []; for (let i = 0; i < N; i++) { const d = el('div', '', { position: 'absolute', left: 0, top: 0, width: '9px', height: '9px', borderRadius: '50%', background: COL[i % COL.length], boxShadow: '0 0 14px ' + COL[i % COL.length], opacity: 0, zIndex: 14 }); cam.appendChild(d); ps.push(d);
    const t0 = 1.0 + R() * .5, sx = R() * 1920, sy = 100 + R() * 880;
    tl.set(d, { x: sx, y: sy }, 0); tl.fromTo(d, { opacity: 0 }, { opacity: 1, duration: .2, immediateRender: false }, t0 - .1);
    tl.to(d, { x: pts[i][0] - 4, y: pts[i][1] - 4, duration: 1.3, ease: 'power3.inOut' }, t0);
    tl.to(d, { x: pts[i][0] - 4 + (R() - .5) * 1500, y: pts[i][1] - 4 + (R() - .5) * 900, opacity: 0, duration: .8, ease: 'power2.out' }, 3.0 + R() * .15); }
  sfx(1.0, 'whoosh', .6); tl.fromTo(glyph, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, 2.3); sfx(2.5, 'ding', .8);
  tl.to(glyph, { scale: 1.3, opacity: 0, duration: .45, ease: 'power2.in', transformOrigin: '50% 50%' }, 2.95); sfx(3.0, 'whoosh', .6);
  const title = opTitle(cam, 380, 170), nm = opName(cam, 600);
  tl.fromTo(title, { opacity: 0, scale: .6, y: 30 }, { opacity: 1, scale: 1, y: 0, duration: .8, ease: 'back.out(1.6)', immediateRender: false }, 3.45); tl.fromTo(title, { textShadow: '0 0 90px rgba(255,255,255,.9)' }, { textShadow: '0 0 40px rgba(61,242,166,.35)', duration: 1.0, immediateRender: false }, 3.45); sfx(3.5, 'ding', .8);
  soft(tl, nm, 4.0, .6, 20);
  opBridge(tl, S, cam, T, CX, 480);
};

// 나안: 어두운 방에서 폰에 알림이 뜨고, 카메라가 알림 안으로 들어가 빛이 번지며 제목
BUILDERS.c00_b = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), R = opRng(22), CX = 960, CY = 480;
  cam.style.transformOrigin = '960px 790px';
  const lp = pool(cam, CX, 760, 760); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.6 }, 0); sfx(0, 'swell', .6);
  opDots(cam, R, 40, 100, 600, '#9fb3d8').forEach(d => { tl.fromTo(d, { opacity: 0 }, { opacity: .25 + R() * .4, duration: 1.0 }, R() * 1.0); });
  const ph = el('div', '', { position: 'absolute', left: (CX - 230) + 'px', top: '640px', width: '460px', height: '900px', border: '5px solid #3a4560', borderRadius: '64px', background: 'linear-gradient(180deg,#0b1224,#05080f)', boxShadow: '0 0 90px rgba(90,130,255,.35)', opacity: 0 }); cam.appendChild(ph);
  const notch = el('div', '', { position: 'absolute', left: (CX - 70) + 'px', top: '662px', width: '140px', height: '34px', borderRadius: '17px', background: '#000', opacity: 0 }); cam.appendChild(notch);
  tl.fromTo([ph, notch], { opacity: 0, y: 160 }, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', immediateRender: false }, .2);
  const pill = el('div', '', { position: 'absolute', left: (CX - 190) + 'px', top: '730px', width: '380px', height: '120px', borderRadius: '30px', background: 'rgba(32,44,78,.92)', border: '3px solid #3df2a6', boxShadow: '0 0 50px rgba(61,242,166,.6)', boxSizing: 'border-box', padding: '20px 28px', zIndex: 10, opacity: 0 }, '<div style="font:900 34px Pretendard,sans-serif;color:#fff;white-space:nowrap">도전<span style="color:#22c55e">!</span><span style="color:#3b82f6">!</span><span style="color:#ec4899">!</span> 성경말씀</div><div style="font:800 28px Pretendard,sans-serif;color:#3df2a6;margin-top:8px">오늘의 말씀</div>'); cam.appendChild(pill);
  tl.fromTo(pill, { opacity: 0, y: -50, scale: .85 }, { opacity: 1, y: 0, scale: 1, duration: .6, ease: 'back.out(2)', immediateRender: false }, 1.3); sfx(1.3, 'ding', .8); tl.fromTo(pill, { boxShadow: '0 0 110px rgba(61,242,166,.95)' }, { boxShadow: '0 0 50px rgba(61,242,166,.6)', duration: .9, immediateRender: false }, 1.35);
  tl.to(pill, { x: 6, duration: .08, yoyo: true, repeat: 5, ease: 'sine.inOut' }, 1.5);
  const fl = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', background: 'radial-gradient(circle at 50% 50%, #ffffff 0%, #bff7e0 35%, #3df2a6 100%)', opacity: 0, zIndex: 70 }); S.appendChild(fl);
  tl.to(cam, { scale: 8, y: -250, duration: 1.2, ease: 'power3.in' }, 2.2); sfx(2.2, 'whoosh', .8);
  tl.to(fl, { opacity: 1, duration: .35, ease: 'power2.in' }, 3.1); tl.to(cam, { opacity: 0, duration: .1 }, 3.45);
  const g = el('div', '', { position: 'absolute', left: '210px', top: '120px', width: '1500px', height: '840px', background: 'radial-gradient(circle, rgba(61,242,166,.3), transparent 62%)', opacity: 0, zIndex: 5 }); const cam2 = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); S.appendChild(cam2); cam2.appendChild(g);
  const title = opTitle(cam2, 380, 170), nm = opName(cam2, 600);
  tl.to(fl, { opacity: 0, duration: .7, ease: 'power2.out' }, 3.45); tl.fromTo(g, { opacity: 0 }, { opacity: 1, duration: .8, immediateRender: false }, 3.45);
  tl.fromTo(title, { opacity: 0, scale: 1.25 }, { opacity: 1, scale: 1, duration: .8, ease: 'power3.out', immediateRender: false }, 3.45); sfx(3.4, 'ding', .8);
  soft(tl, nm, 4.0, .6, 20);
  opBridge(tl, S, cam2, T, CX, 480);
};

// 다안: 어둠 속 길 끝의 빛을 향해 카메라가 나아가고, 빛이 화면을 채우면 제목
BUILDERS.c00_c = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), R = opRng(33), CX = 960, CY = 480, HZ = 520;
  const plane = el('div', '', { position: 'absolute', left: '-1040px', top: HZ + 'px', width: '4000px', height: '2600px', transformOrigin: '50% 0%', transform: 'perspective(560px) rotateX(78deg)', backgroundImage: 'repeating-linear-gradient(90deg, rgba(110,190,255,.7) 0 3px, transparent 3px 120px), repeating-linear-gradient(0deg, rgba(110,190,255,.55) 0 3px, transparent 3px 120px)', webkitMaskImage: 'linear-gradient(to bottom, transparent 0%, #000 28%)', maskImage: 'linear-gradient(to bottom, transparent 0%, #000 28%)', opacity: 0 }); cam.appendChild(plane);
  tl.fromTo(plane, { opacity: 0 }, { opacity: 1, duration: 1.0, immediateRender: false }, .1);
  tl.fromTo(plane, { backgroundPosition: '0px 0px' }, { backgroundPosition: '0px 1920px', duration: 3.6, ease: 'power2.in' }, .3);
  opDots(cam, R, 60, 100, 520).forEach(d => tl.fromTo(d, { opacity: 0 }, { opacity: .3 + R() * .6, duration: .8 }, R() * .8));
  const far = el('div', '', { position: 'absolute', left: (CX - 120) + 'px', top: (HZ - 150) + 'px', width: '240px', height: '240px', borderRadius: '50%', background: 'radial-gradient(circle,#fff 0%,rgba(170,235,255,.75) 30%,rgba(120,200,255,0) 70%)', opacity: 0, zIndex: 8 }); cam.appendChild(far);
  tl.fromTo(far, { opacity: 0, scale: .25 }, { opacity: 1, scale: .6, duration: 1.0, ease: 'power2.out', immediateRender: false }, .2); sfx(0, 'swell', .8);
  tl.to(far, { scale: 16, duration: 3.3, ease: 'power3.in' }, .9);
  for (let i = 0; i < 70; i++) { const th = R() * Math.PI * 2, r0 = 90 + R() * 120, L = 900 + R() * 900, d = el('div', '', { position: 'absolute', left: CX + 'px', top: CY + 'px', width: '4px', height: (16 + R() * 18) + 'px', borderRadius: '2px', background: '#dff4ff', boxShadow: '0 0 10px #aee', opacity: 0, zIndex: 6 }); cam.appendChild(d); gsap.set(d, { rotation: th * 180 / Math.PI - 90 });
    tl.fromTo(d, { x: Math.cos(th) * r0, y: Math.sin(th) * r0, opacity: 0 }, { x: Math.cos(th) * L, y: Math.sin(th) * L, opacity: .9, duration: 1.0 + R() * .8, ease: 'power2.in', repeat: 3, immediateRender: false }, .6 + R() * 1.2); }
  const fl = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', background: 'radial-gradient(circle at 50% 46%, #ffffff 0%, #cdeeff 40%, #7cc4ff 100%)', opacity: 0, zIndex: 70 }); S.appendChild(fl);
  tl.to(fl, { opacity: 1, duration: .3, ease: 'power2.in' }, 3.5); sfx(3.0, 'whoosh', .8); tl.to(cam, { opacity: 0, duration: .1 }, 3.8);
  const cam2 = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); S.appendChild(cam2);
  const g = el('div', '', { position: 'absolute', left: '210px', top: '120px', width: '1500px', height: '840px', background: 'radial-gradient(circle, rgba(120,200,255,.28), transparent 62%)', opacity: 0 }); cam2.appendChild(g);
  const title = opTitle(cam2, 380, 170), nm = opName(cam2, 600);
  tl.to(fl, { opacity: 0, duration: .55, ease: 'power2.out' }, 3.8); tl.fromTo(g, { opacity: 0 }, { opacity: 1, duration: .8, immediateRender: false }, 3.8);
  tl.fromTo(title, { opacity: 0, scale: 1.2, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: .8, ease: 'power3.out', immediateRender: false }, 3.85); sfx(3.75, 'ding', .8);
  soft(tl, nm, 4.2, .5, 20);
  opBridge(tl, S, cam2, T, CX, 480);
};

// 다안 개선(12-12 사용자 승인): 길 위의 네 문(미션 · 통독 · 필사 · 365)을 지나 푸른 빛으로 도착 — 길이 10.4초
BUILDERS.c00_d = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), R = opRng(44), CX = 960, CY = 480, HZ = 520;
  const plane = el('div', '', { position: 'absolute', left: '-1040px', top: HZ + 'px', width: '4000px', height: '2600px', transformOrigin: '50% 0%', transform: 'perspective(560px) rotateX(78deg)', backgroundImage: 'repeating-linear-gradient(90deg, rgba(110,190,255,.7) 0 3px, transparent 3px 120px), repeating-linear-gradient(0deg, rgba(110,190,255,.55) 0 3px, transparent 3px 120px)', webkitMaskImage: 'linear-gradient(to bottom, transparent 0%, #000 28%)', maskImage: 'linear-gradient(to bottom, transparent 0%, #000 28%)', opacity: 0 }); cam.appendChild(plane);
  tl.fromTo(plane, { opacity: 0 }, { opacity: 1, duration: 1.2, immediateRender: false }, .2);
  tl.fromTo(plane, { backgroundPosition: '0px 0px' }, { backgroundPosition: '0px 3400px', duration: 7.2, ease: 'power2.in' }, .3);
  opDots(cam, R, 70, 100, 520).forEach(d => tl.fromTo(d, { opacity: 0 }, { opacity: .3 + R() * .6, duration: .9 }, R() * 1.0));
  const far = el('div', '', { position: 'absolute', left: (CX - 120) + 'px', top: (HZ - 150) + 'px', width: '240px', height: '240px', borderRadius: '50%', background: 'radial-gradient(circle,#fff 0%,rgba(170,235,255,.75) 30%,rgba(120,200,255,0) 70%)', opacity: 0, zIndex: 4 }); cam.appendChild(far);
  tl.fromTo(far, { opacity: 0, scale: .2 }, { opacity: 1, scale: .5, duration: 1.4, ease: 'power2.out', immediateRender: false }, .3); sfx(0, 'swell', .8);
  tl.to(far, { scale: 1.3, duration: 5.2, ease: 'power1.in' }, 1.5); tl.to(far, { scale: 18, duration: 1.5, ease: 'power3.in' }, 6.1);
  for (let i = 0; i < 80; i++) { const th = R() * Math.PI * 2, r0 = 90 + R() * 120, L = 900 + R() * 900, d = el('div', '', { position: 'absolute', left: CX + 'px', top: CY + 'px', width: '4px', height: (16 + R() * 18) + 'px', borderRadius: '2px', background: '#dff4ff', boxShadow: '0 0 10px #aee', opacity: 0, zIndex: 6 }); cam.appendChild(d); gsap.set(d, { rotation: th * 180 / Math.PI - 90 });
    tl.fromTo(d, { x: Math.cos(th) * r0, y: Math.sin(th) * r0, opacity: 0 }, { x: Math.cos(th) * L, y: Math.sin(th) * L, opacity: .9, duration: 1.0 + R() * .8, ease: 'power2.in', repeat: 4, immediateRender: false }, 1.5 + R() * 1.2); }
  // 네 문: 길 위에서 가까워지며(소실점 기준 확대) 차례로 지나감. 글자는 문과 따로 일정한 크기로 문 위에 떠서 항상 읽힘
  const GT = [['미션', '#ffd25a', 2.3], ['통독', '#6fe0b8', 3.3], ['필사', '#6aa8ff', 4.3], ['365', '#ff4fa3', 5.3]], GD = 1.9, S1 = 2.2, S0 = .1;
  GT.forEach(([w, c, t0]) => {
    const g = el('div', '', { position: 'absolute', left: (CX - 300) + 'px', top: (HZ + 380 - 500) + 'px', width: '600px', height: '500px', boxSizing: 'border-box', border: '13px solid ' + c, borderBottom: 'none', borderRadius: '20px 20px 0 0', boxShadow: '0 0 40px ' + c + ', inset 0 0 40px ' + c + '55', background: 'linear-gradient(180deg,' + c + '22,transparent 70%)', transformOrigin: '300px 120px', opacity: 0, zIndex: 9 }); cam.appendChild(g);
    const lb = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '0px', textAlign: 'center', font: '900 76px Pretendard,sans-serif', color: c, textShadow: '0 0 24px ' + c + ', 0 0 6px #000', opacity: 0, zIndex: 12 }, w); cam.appendChild(lb);
    const P = { p: 0 }, place = () => { const sc = S0 + (S1 - S0) * P.p; gsap.set(g, { scale: sc }); gsap.set(lb, { y: HZ - 120 * sc - 92 }); };
    tl.fromTo(P, { p: 0 }, { p: 1, duration: GD, ease: 'power2.in', onUpdate: place, immediateRender: false }, t0);
    tl.fromTo([g, lb], { opacity: 0 }, { opacity: 1, duration: .35, immediateRender: false }, t0); tl.to([g, lb], { opacity: 0, duration: .3 }, t0 + GD - .3);
    sfx(t0 + GD - .5, 'whoosh', .5); sfx(t0 + .1, 'tick', 1.6); });
  tl.fromTo(cam, { rotation: -.8, transformOrigin: '960px 540px' }, { rotation: .8, duration: 3.5, yoyo: true, repeat: 1, ease: 'sine.inOut', immediateRender: false }, 0);
  sfx(6.0, 'swell', .8);
  const fl = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', background: 'radial-gradient(circle at 50% 44%, #ffffff 0%, #cdeeff 32%, #5fa8e8 66%, #0b1d3a 100%)', opacity: 0, zIndex: 70 }); S.appendChild(fl);
  tl.to(fl, { opacity: 1, duration: .7, ease: 'power2.in' }, 6.9); sfx(6.9, 'whoosh', .8); tl.to(cam, { opacity: 0, duration: .1 }, 7.6);
  const cam2 = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px' }); S.appendChild(cam2);
  const g2 = el('div', '', { position: 'absolute', left: '210px', top: '120px', width: '1500px', height: '840px', background: 'radial-gradient(circle, rgba(120,200,255,.3), transparent 62%)', opacity: 0 }); cam2.appendChild(g2);
  opDots(cam2, R, 30, 100, 980).forEach(d => tl.fromTo(d, { opacity: 0 }, { opacity: .25 + R() * .45, duration: 1.0 }, 7.7 + R() * .6));
  const title = opTitle(cam2, 380, 170), nm = opName(cam2, 600);
  tl.to(fl, { opacity: 0, duration: .8, ease: 'power2.out' }, 7.6); tl.fromTo(g2, { opacity: 0 }, { opacity: 1, duration: .9, immediateRender: false }, 7.6);
  tl.fromTo(title, { opacity: 0, scale: 1.2, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: .9, ease: 'power3.out', immediateRender: false }, 7.85); sfx(7.8, 'ding', .8);
  soft(tl, nm, 8.4, .6, 20);
  opBridge(tl, S, cam2, T, CX, 480);
};

// ===== 3막 오른쪽 위 키워드(12-13 사용자: 3막에 누락됨). 「함께 걷는 길 · 지금 하는 일」 — 2막과 같은 모양(kwTrack: 700 · 30px · #94A3B8).
// 장면이 바뀌어도 같은 키워드면 끊기지 않게: 앞 장면 끝 키워드와 같으면 처음부터 켜 두고, 뒤 장면 첫 키워드와 같으면 끝까지 켜 둔다.
const KW3_DATA = [['c1617', [['w16_01', '혼자와 함께'], ['w17_01', '멈추는 날'], ['w17_04', '응원 한마디'], ['w17_05', '다시 한 걸음']]],
    ['c18k_1', [['w18u_01', '하나의 팀']]], ['c18k_2', [['w18u_02', '하나의 팀']]], ['c18k_3', [['w18t_03', '친구팀']]], ['c18k_4', [['w18t_04', '가족팀']]],
    ['c18k_5', [['w18t_05', '가족팀 예시']]], ['c18k_6', [['w18v_06', '팀 안에서']]],
    ['c19k_1', [['w19_01', '친구팀']]], ['c19k_2', [['w19_02', '친구팀']]], ['c19k_3', [['w19_03', '친구팀']]], ['c19k_4', [['w19_04', '팀 고르기']]],
    ['c20_curve', [['w23_01', '응원 한마디'], ['w24_01n', /[?&]v10=1/.test(location.search) ? '응원 문자' : '응원 도착'], ['w24_02', '다시 움직여요'], ['w24_03m', '다시 한 걸음']]],
    ['c21x_c', [['w25_01', '함께 깨어나요'], ['w26_01n', '답장'], ['w26_02', '주고받기'], ['w26_03', '힘을 얻어요']]],
    ['c22_final', [['w27_02', '번져 가요'], ['w27_03', '넓어지는 길'], ['w28_01', '누구나 함께']]]];
// 4막 오른쪽 위 키워드(12-13 사용자 「네」): 「함께 시작해요 · 지금 하는 일」 — 3막과 같은 방식. 렌더는 「렌더해」 때.
const KW4_DATA = [['c29_all', [['w29_01t', '5분이면 시작']]], ['c30s_a', [['w30_01', '시작 5걸음']]],
  ['c3132', [['m13_1n', '네 가지 도전'], ['w31_02n', '하나의 플랫폼'], ['w32p_01n', '가족팀 · 친구팀'], ['w32p_02n', '누구나, 함께'], ['w32p_03', '하나의 말씀 · 하나의 팀'], ['m13_4', '하나의 플랫폼']]], ['c36_b', [['w36_02', '오늘부터'], ['w35_01', '감사합니다']]]];
const kwChain = (KW3, SER) => {
  KW3.forEach(([n, segs], i) => {
    const orig = BUILDERS[n]; if (!orig) return;
    const prevLast = i ? KW3[i - 1][1].slice(-1)[0][1] : null, nextFirst = i < KW3.length - 1 ? KW3[i + 1][1][0][1] : null;
    BUILDERS[n] = (tl, T) => {
      orig(tl, T);
      const S = $('#stage'), L = id => LN(id), last = segs[segs.length - 1][1];
      [...S.children].forEach(c => { if (c.style.top === '108px' && c.style.right === '64px') c.style.display = 'none'; });   // 옛 indexTag(26px 흐린 글씨) 숨김 — 새 키워드가 대신함
      const items = segs.map(([id, label], j) => {
        const inst = j == 0 && prevLast === label, keep = j == segs.length - 1 && nextFirst === last;
        const d = el('div', '', { position: 'absolute', top: '64px', right: '60px', font: '700 30px Pretendard, sans-serif', color: '#94A3B8', whiteSpace: 'nowrap', zIndex: 80, opacity: 0 }, SER + '<span style="opacity:.55;margin:0 10px">·</span><span style="color:#fff">' + label + '</span>'); S.appendChild(d);
        return { d, a: inst ? -1 : Math.max(.1, L(id).s - .3), b: keep ? 1e9 : (j < segs.length - 1 ? L(segs[j + 1][0]).s - .65 : (SJ && n === 'c22_final' ? L('w28_01').e + 1.85 : T.total - .5)) };
      });
      // 시각만으로 투명도를 정한다(seek 로 건너뛰어도 항상 같은 결과): 들어옴 .35초 · 나감 .3초
      const upd = function () { const t = this.time(); items.forEach(it => { const i1 = Math.min(1, Math.max(0, (t - it.a) / .35)), o1 = 1 - Math.min(1, Math.max(0, (t - it.b) / .3)); it.d.style.opacity = it.a < 0 ? o1 : Math.min(i1, o1); }); };
      items.forEach(it => tl.set(it.d, { opacity: it.a < 0 ? 1 : 0 }, 0));
      Promise.resolve().then(() => items.forEach(it => { it.d.style.opacity = it.a < 0 ? 1 : 0; }));   // 첫 장면(0초)에서 켜진 채로 남지 않게
      tl.to({}, { duration: T.total, ease: 'none', onUpdate: upd, onReverseComplete: upd, onStart: upd }, 0);
    };
  });
};
// 1막 오른쪽 위 키워드(12-13 사용자 요청): 「말씀의 여정 · 지금 하는 일」 — 3 · 4막과 같은 방식. 렌더는 「렌더해」 때.
const KW1_DATA = [['c01_greet', [['g01', '인사']]], ['c02q', [['w02q_01', '왜 읽을까요?']]], ['c03q', [['w03q_01', '하나님의 편지'], ['w03q_02', '대화의 시작']]], ['c04q', [['w04q_01', '길을 밝히는 말씀']]],
  ['c05m', [['w03_01', '주일 말씀']]], ['c05q', [['w05q_01', '쉽지 않죠'], ['w05_01', '작심삼일']]], ['c05e', [['w05_02', '괜찮아요']]], ['c06b', [['w06b_01', '함께라면 이어져요'], ['w06b_02', '세 가지 키워드']]],
  ['c06w', [['w07a_01', '하나의 말씀']]], ['c07w', [['w07b_01', '하나의 팀']]], ['c08w', [['w07c_01', '하나의 도전']]], ['c0910a', [['w09_01', '하나로 묶었어요'], ['w10_01', '도전, 성경말씀'], ['w10_02', '함께 도전해요']]]];
kwChain(KW3_DATA, '함께 걷는 길'); kwChain(KW4_DATA, '함께 시작해요'); kwChain(KW1_DATA, '말씀의 여정');

// ===== 8단계(2026-12-12): 기호 글자 → 그림(SVG) 자동 교체 =====
// 규칙(CLAUDE.md): 영상에 이모지 · 기호 글자(✓ ● ○ ↑ → ♥ ✦ 등)를 쓰지 않는다. 장면 코드 곳곳에 글자로 들어간 것들을
// 화면에 나타나는 순간 같은 크기(1em)의 도형으로 바꾼다(글자색 = currentColor). 장면 코드를 고치지 않아도 빠짐없이 잡는다.
(function glyphToSvg() {
  const S = (d, extra) => '<svg viewBox="0 0 24 24" width="1em" height="1em" style="display:block" ' + (extra || '') + '>' + d + '</svg>';
  const G = {
    '✓': S('<path d="M4.5 12.8l5 5L19.8 6.6" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>'),
    '✔': null, '●': S('<circle cx="12" cy="12" r="8" fill="currentColor"/>'),
    '○': S('<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="3"/>'),
    '↑': S('<path d="M12 20V5M5.5 11.5L12 5l6.5 6.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
    '→': S('<path d="M4 12h15M12.5 5.5L19 12l-6.5 6.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
    '♥': S('<path d="M12 20.5C5 15.2 3 11.8 3 8.8 3 6.2 5 4.5 7.3 4.5c1.8 0 3.6 1 4.7 2.8 1.1-1.8 2.9-2.8 4.7-2.8C19 4.5 21 6.2 21 8.8c0 3-2 6.4-9 11.7z" fill="currentColor"/>'),
    '✦': S('<path d="M12 2.5c.7 5.2 4.3 8.8 9.5 9.5-5.2.7-8.8 4.3-9.5 9.5-.7-5.2-4.3-8.8-9.5-9.5 5.2-.7 8.8-4.3 9.5-9.5z" fill="currentColor"/>')
  };
  G['✔'] = G['✓'];
  const RE = new RegExp('[' + Object.keys(G).join('') + ']');
  const RE_G = new RegExp('([' + Object.keys(G).join('') + '])', 'g');
  const fix = n => {
    if (n.nodeType === 3) {
      if (!RE.test(n.nodeValue) || !n.parentNode || /^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) return;
      const html = n.nodeValue.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(RE_G, (m, c) => '<span class="gsvg" style="display:inline-block;width:1em;height:1em;vertical-align:-.14em">' + G[c] + '</span>');
      const sp = document.createElement('span'); sp.style.display = 'contents'; sp.innerHTML = html; n.parentNode.replaceChild(sp, n);
    } else if (n.nodeType === 1 && !/^(SCRIPT|STYLE|SVG)$/i.test(n.nodeName) && !(n.classList && n.classList.contains('gsvg'))) { Array.from(n.childNodes).forEach(fix); }
  };
  const st = document.getElementById('stage'); if (!st || /noglyph=1/.test(location.search)) return;
  new MutationObserver(ms => ms.forEach(m => { m.addedNodes.forEach(fix); if (m.type === 'characterData') fix(m.target); })).observe(st, { childList: true, subtree: true, characterData: true });
  window.__glyphFix = () => fix(st);
})();

// ===== 8단계(2026-12-12) 1막 처음 5초 새 오프닝 시안 2가지 (소리 없음, 5.0초, 끝은 기존처럼 빛 점이 01 얼굴 자리(500,540)로 날아감) =====
// 1안: 클로버가 피어남 → 빛 줄이 펼쳐져 「도전!!! 성경말씀」 → 교회 이름
BUILDERS.c00_p1 = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', CX = 960, CY = 390;
  const clv = cloverEl(cam, CX, CY, 420); bloomClover(tl, clv, .3, .5, .9);
  clv.root.querySelectorAll('.lf > g > path:first-child').forEach((e, k) => e.setAttribute('fill', ['#EC4899', '#22C55E', '#F97316', '#3B82F6'][k]));
  clv.root.querySelectorAll('.lf > g > path:nth-child(2)').forEach(e => e.setAttribute('stroke-opacity', '.85'));
  const title = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '610px', textAlign: 'center', font: '900 120px ' + F, color: '#fff', whiteSpace: 'nowrap', opacity: 0 }, '도전<span style="color:#22b35e">!</span><span style="color:#3b7cf0">!</span><span style="color:#e8458f">!</span> <span style="color:#3df2a6">성경말씀</span>'); cam.appendChild(title);
  const nm = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '790px', textAlign: 'center', font: '700 52px ' + F, color: 'rgba(255,255,255,.82)', letterSpacing: '4px', opacity: 0 }, '잠실새내교회'); cam.appendChild(nm);
  const ln = txLine(S, 960, 674, 900); gsap.set(ln, { opacity: 0 });
  tl.fromTo(ln, { opacity: 0, scaleX: .5 }, { opacity: 1, scaleX: 1, duration: .35, immediateRender: false }, 1.45); txUnfold(tl, title, 1.85); tl.to(ln, { opacity: 0, scaleX: 1.08, duration: .2 }, 1.9);
  tl.fromTo(nm, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .6, ease: 'power2.out', immediateRender: false }, 2.9);
  const t0 = T.total - 1.2, dot = txDot(S, CX, CY);
  tl.to([title, nm], { opacity: 0, y: -24, duration: .4 }, t0);
  tl.to(clv.root, { scale: .05, opacity: 0, duration: .6, ease: 'power3.in', transformOrigin: '50% 50%' }, t0 + .1);
  tl.fromTo(dot, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .25, immediateRender: false }, t0 + .5);
  tl.to(dot, { x: 500 - CX, y: 540 - CY, duration: .55, ease: 'power2.inOut' }, t0 + .6);
};
// 2안: 펼친 성경책이 떠오름 → 책에서 빛이 올라가 「도전!!! 성경말씀」 → 교회 이름
BUILDERS.c00_p2 = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', CX = 960, CY = 660;
  const lp = pool(cam, CX, CY - 60, 520); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.2 }, .2);
  const BOOK = '<svg viewBox="0 0 400 320" width="400" height="320"><g stroke="#ffd95a" stroke-width="9" stroke-linecap="round"><path d="M200 70L200 22"/><path d="M146 84L120 46"/><path d="M254 84L280 46"/><path d="M104 112L68 94"/><path d="M296 112L332 94"/></g>'
    + '<path d="M200 136C158 108 90 108 42 128L42 262C90 242 158 242 200 272Z" fill="#f6f0e2"/><path d="M200 136C242 108 310 108 358 128L358 262C310 242 242 242 200 272Z" fill="#fffaf0"/><path d="M200 136L200 272" stroke="#d8cdb3" stroke-width="4"/>'
    + '<rect x="28" y="140" width="14" height="30" rx="4" fill="#ec4899"/><rect x="28" y="176" width="14" height="30" rx="4" fill="#22c55e"/><rect x="28" y="212" width="14" height="30" rx="4" fill="#f97316"/><rect x="358" y="140" width="14" height="30" rx="4" fill="#3b82f6"/>'
    + '<g stroke="#d9cfba" stroke-width="6" stroke-linecap="round"><path d="M70 160C100 152 134 154 170 168"/><path d="M70 190C100 182 134 184 170 198"/><path d="M230 168C266 154 300 152 330 160"/><path d="M230 198C266 184 300 182 330 190"/></g></svg>';
  const book = el('div', '', { position: 'absolute', left: (CX - 200) + 'px', top: (CY - 160) + 'px', width: '400px', height: '320px', opacity: 0 }, BOOK); cam.appendChild(book);
  tl.fromTo(book, { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 1.0, ease: 'power2.out', immediateRender: false }, .3);
  const beam = el('div', '', { position: 'absolute', left: (CX - 6) + 'px', top: '380px', width: '12px', height: '210px', borderRadius: '6px', background: 'linear-gradient(0deg,#ffd95a,#fff)', boxShadow: '0 0 30px rgba(255,217,90,.8)', transformOrigin: '50% 100%', opacity: 0 }); cam.appendChild(beam);
  tl.fromTo(beam, { opacity: 0, scaleY: 0 }, { opacity: 1, scaleY: 1, duration: .55, ease: 'power2.out', immediateRender: false }, 1.5); tl.to(beam, { opacity: 0, duration: .3 }, 2.2);
  const title = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '250px', textAlign: 'center', font: '900 120px ' + F, color: '#fff', whiteSpace: 'nowrap', opacity: 0 }, '도전<span style="color:#22b35e">!</span><span style="color:#3b7cf0">!</span><span style="color:#e8458f">!</span> <span style="color:#3df2a6">성경말씀</span>'); cam.appendChild(title);
  txUnfold(tl, title, 2.05);
  const nm = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '880px', textAlign: 'center', font: '700 52px ' + F, color: 'rgba(255,255,255,.82)', letterSpacing: '4px', opacity: 0 }, '잠실새내교회'); cam.appendChild(nm);
  tl.fromTo(nm, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .6, ease: 'power2.out', immediateRender: false }, 3.0);
  const t0 = T.total - 1.2, dot = txDot(S, CX, CY);
  tl.to([title, nm], { opacity: 0, y: -24, duration: .4 }, t0);
  tl.to([book, lp], { scale: .05, opacity: 0, duration: .6, ease: 'power3.in', transformOrigin: '50% 50%' }, t0 + .1);
  tl.fromTo(dot, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .25, immediateRender: false }, t0 + .5);
  tl.to(dot, { x: 500 - CX, y: 540 - CY, duration: .55, ease: 'power2.inOut' }, t0 + .6);
};

// 1안 수정판(2026-12-12 사용자): 네 모서리에서 모래바람이 빠르게 날아와 클로버 모양을 만들고, 그 자리에 잎이 적당한 속도로 하나씩 피어남 → 이후는 1안과 같음 (5.6초)
BUILDERS.c00_q1 = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', CX = 960, CY = 390, SZ = 420, R = opRng(77);
  const clv = cloverEl(cam, CX, CY, SZ);
  const LC = [[34.2, 34.2], [65.8, 34.2], [34.2, 65.8], [65.8, 65.8]];   // 잎 중심(그림 안 좌표 100 기준): 분홍 · 초록 · 주황 · 파랑
  const COL = ['#FF2E93', '#10D45A', '#FF7A00', '#2E7BFF'], SRC = [[-200, 260, -120, 120], [1720, 260, -120, 120], [-200, 260, 1000, 1200], [1720, 260, 1000, 1200]];   // 날아오는 곳(x 시작 · 폭 · y 시작 · 높이)
  const BT = 1.2, BG = .33, BD = .6;   // 잎 피어나는 시작 · 간격 · 길이 (적당한 속도)
  bloomClover(tl, clv, BT, BG, BD);
  clv.root.querySelectorAll('.lf > g > path:nth-child(2)').forEach(e => e.setAttribute('stroke-opacity', '.85'));
  const sand = [];
  for (let i = 0; i < 4; i++) {
    const tcx = CX + (LC[i][0] - 50) * SZ / 100, tcy = CY + (LC[i][1] - 50) * SZ / 100;
    const sx0 = SRC[i][0], sw = SRC[i][1], sy0 = i < 2 ? -140 : 1020, sh = 130;
    for (let k = 0; k < 64; k++) {
      const a = R() * Math.PI * 2, rr = Math.sqrt(R()), tx = tcx + Math.cos(a) * rr * 66, ty = tcy + Math.sin(a) * rr * 58;
      const sx = (i % 2 ? 1720 : -200) + R() * 260, sy = sy0 + R() * sh, sz = 5 + R() * 7, d0 = .15 + R() * .35, dur = .65 + R() * .35;
      const p = el('div', '', { position: 'absolute', left: 0, top: 0, width: sz + 'px', height: sz + 'px', borderRadius: R() < .5 ? '50%' : '2px', background: R() < .3 ? '#ecdcb0' : COL[i], opacity: 0, boxShadow: '0 0 8px ' + COL[i] }); cam.appendChild(p);
      gsap.set(p, { x: sx, y: sy });
      tl.to(p, { opacity: .95, duration: .12 }, d0);
      tl.to(p, { x: tx, duration: dur, ease: 'power2.out' }, d0); tl.to(p, { y: ty, duration: dur, ease: 'sine.inOut' }, d0);   // x · y 움직임을 다르게 해서 바람에 휘는 길
      tl.to(p, { x: '+=' + ((R() - .5) * 8), y: '+=' + ((R() - .5) * 8), duration: .3, yoyo: true, repeat: 1, ease: 'sine.inOut' }, d0 + dur);
      tl.to(p, { opacity: 0, duration: .3 }, BT + i * BG + .15);   // 그 잎이 피어나기 시작하면 모래는 사라짐
      sand.push(p);
    }
  }
  const title = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '610px', textAlign: 'center', font: '900 120px ' + F, color: '#fff', whiteSpace: 'nowrap', opacity: 0 }, '도전<span style="color:#22b35e">!</span><span style="color:#3b7cf0">!</span><span style="color:#e8458f">!</span> <span style="color:#3df2a6">성경말씀</span>'); cam.appendChild(title);
  const nm = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '790px', textAlign: 'center', font: '700 52px ' + F, color: 'rgba(255,255,255,.82)', letterSpacing: '4px', opacity: 0 }, '잠실새내교회'); cam.appendChild(nm);
  const ln = txLine(S, 960, 674, 900); gsap.set(ln, { opacity: 0 });
  tl.fromTo(ln, { opacity: 0, scaleX: .5 }, { opacity: 1, scaleX: 1, duration: .35, immediateRender: false }, 2.55); txUnfold(tl, title, 2.95); tl.to(ln, { opacity: 0, scaleX: 1.08, duration: .2 }, 3.0);
  tl.fromTo(nm, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .6, ease: 'power2.out', immediateRender: false }, 3.6);
  const t0 = T.total - 1.2, dot = txDot(S, CX, CY);
  tl.to([title, nm], { opacity: 0, y: -24, duration: .4 }, t0);
  tl.to(clv.root, { scale: .05, opacity: 0, duration: .6, ease: 'power3.in', transformOrigin: '50% 50%' }, t0 + .1);
  tl.fromTo(dot, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .25, immediateRender: false }, t0 + .5);
  tl.to(dot, { x: 500 - CX, y: 540 - CY, duration: .55, ease: 'power2.inOut' }, t0 + .6);
};

// 1안 수정판 2(2026-12-12 사용자: 직선으로 날아오는 모래가 어색함): 빛 가루가 네 곳에서 소용돌이치며 모이고, 그 빛이 잎 모양으로 서서히 굳어짐 → 이후는 1안과 같음 (5.6초)
BUILDERS.c00_q2 = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), F = 'Pretendard, sans-serif', CX = 960, CY = 390, SZ = 420, R = opRng(91);
  const clv = cloverEl(cam, CX, CY, SZ);
  clv.root.querySelectorAll('.lf > g > path:nth-child(2)').forEach(e => e.setAttribute('stroke-opacity', '.85'));
  const LC = [[34.2, 34.2], [65.8, 34.2], [34.2, 65.8], [65.8, 65.8]], COL = ['#FF2E93', '#10D45A', '#FF7A00', '#2E7BFF'], LA = [-2.356, -.785, 2.356, .785];
  const LS = [.9, 1.18, 1.46, 1.74];   // 잎이 서서히 굳어지는 시작(적당한 속도: 0.28초 간격)
  clv.leaves.forEach((g, i) => tl.fromTo(g, { opacity: 0, scale: .88, svgOrigin: g.dataset.o }, { opacity: 1, scale: 1, svgOrigin: g.dataset.o, duration: .85, ease: 'sine.inOut', immediateRender: false }, LS[i]));
  tl.fromTo(clv.stem, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, 2.2);
  for (let i = 0; i < 4; i++) {
    const tcx = CX + (LC[i][0] - 50) * SZ / 100, tcy = CY + (LC[i][1] - 50) * SZ / 100;
    for (let k = 0; k < 56; k++) {
      const a = R() * Math.PI * 2, rr = Math.sqrt(R()), tx = tcx + Math.cos(a) * rr * 64, ty = tcy + Math.sin(a) * rr * 56;
      const dx = tx - CX, dy = ty - CY, rt = Math.hypot(dx, dy), at = Math.atan2(dy, dx);
      const r0 = 700 + R() * 380, a0 = LA[i] + (R() - .5) * 1.3, sw = 1.6 + R() * .9, d0 = .1 + R() * .45, dur = 1.0 + R() * .45, sz = 3 + R() * 5;
      const p = el('div', '', { position: 'absolute', left: 0, top: 0, width: sz + 'px', height: sz + 'px', borderRadius: '50%', background: R() < .35 ? '#fff' : COL[i], opacity: 0, boxShadow: '0 0 ' + (6 + sz) + 'px ' + COL[i] }); cam.appendChild(p);
      const o = { p: 0 };
      tl.to(p, { opacity: .9, duration: .2 }, d0);
      tl.to(o, { p: 1, duration: dur, ease: 'power3.out', onUpdate: () => { const q = 1 - o.p, r = rt + (r0 - rt) * q, an = at + (a0 - at) * q + sw * q * q; p.style.transform = 'translate(' + (CX + Math.cos(an) * r - sz / 2) + 'px,' + (CY + Math.sin(an) * r - sz / 2) + 'px)'; } }, d0);
      tl.to(p, { opacity: 0, duration: .55 }, LS[i] + .5);   // 잎이 굳어지는 동안 서서히 사라짐
    }
  }
  const title = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '610px', textAlign: 'center', font: '900 120px ' + F, color: '#fff', whiteSpace: 'nowrap', opacity: 0 }, '도전<span style="color:#22b35e">!</span><span style="color:#3b7cf0">!</span><span style="color:#e8458f">!</span> <span style="color:#3df2a6">성경말씀</span>'); cam.appendChild(title);
  const nm = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '790px', textAlign: 'center', font: '700 52px ' + F, color: 'rgba(255,255,255,.82)', letterSpacing: '4px', opacity: 0 }, '잠실새내교회'); cam.appendChild(nm);
  const ln = txLine(S, 960, 674, 900); gsap.set(ln, { opacity: 0 });
  tl.fromTo(ln, { opacity: 0, scaleX: .5 }, { opacity: 1, scaleX: 1, duration: .35, immediateRender: false }, 2.6); txUnfold(tl, title, 3.0); tl.to(ln, { opacity: 0, scaleX: 1.08, duration: .2 }, 3.05);
  tl.fromTo(nm, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .6, ease: 'power2.out', immediateRender: false }, 3.65);
  const t0 = T.total - 1.2, dot = txDot(S, CX, CY);
  tl.to([title, nm], { opacity: 0, y: -24, duration: .4 }, t0);
  tl.to(clv.root, { scale: .05, opacity: 0, duration: .6, ease: 'power3.in', transformOrigin: '50% 50%' }, t0 + .1);
  tl.fromTo(dot, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .25, immediateRender: false }, t0 + .5);
  tl.to(dot, { x: 500 - CX, y: 540 - CY, duration: .55, ease: 'power2.inOut' }, t0 + .6);
};

// 8단계(2026-12-12 사용자 확정): 1막 처음 5.6초 = 빛 가루가 소용돌이치며 모여 클로버 → 「도전!!! 성경말씀」 → 교회 이름
// 9단계(12-14)에서 c00_h 로 바뀜 — 아래 파일 끝 줄 참고(되돌리려면 그 줄을 지움)
BUILDERS.c00_intro = BUILDERS.c00_q2;

// ===== 9단계 첫 화면 새 시안 3가지(2026-12-14, 승인 전) — 모두 끝은 첫 인사 얼굴 자리로 빛 점이 날아감(기존 이음 유지) =====
const OP9 = (() => {
  const F = 'Pretendard, sans-serif', CX = 960, CY = 390, SZ = 420;
  const COL = ['#FF2E93', '#10D45A', '#FF7A00', '#2E7BFF'];
  const LC = [[34.2, 34.2], [65.8, 34.2], [34.2, 65.8], [65.8, 65.8]];
  const leafXY = i => [CX + (LC[i][0] - 50) * SZ / 100, CY + (LC[i][1] - 50) * SZ / 100];
  const TITLE = '도전<span style="color:#22b35e">!</span><span style="color:#3b7cf0">!</span><span style="color:#e8458f">!</span> <span style="color:#3df2a6">성경말씀</span>';
  const mkTitle = cam => { const t = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '610px', textAlign: 'center', font: '900 120px ' + F, color: '#fff', whiteSpace: 'nowrap', opacity: 0 }, TITLE); cam.appendChild(t); return t; };
  const mkName = cam => { const n = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '790px', textAlign: 'center', font: '700 52px ' + F, color: 'rgba(255,255,255,.82)', letterSpacing: '4px', opacity: 0 }, '잠실새내교회'); cam.appendChild(n); return n; };
  const mkClover = (cam) => { const clv = cloverEl(cam, CX, CY, SZ); clv.root.querySelectorAll('.lf > g > path:nth-child(2)').forEach(e => e.setAttribute('stroke-opacity', '.85')); gsap.set(clv.leaves, { opacity: 0 }); gsap.set(clv.stem, { opacity: 0 }); return clv; };
  const flash = (S, tl, t, peak, dur) => { const f = el('div', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', background: '#fff', opacity: 0, zIndex: 80, pointerEvents: 'none' }); S.appendChild(f); tl.fromTo(f, { opacity: 0 }, { opacity: peak, duration: .07, immediateRender: false }, t); tl.to(f, { opacity: 0, duration: dur || .45, ease: 'power2.out' }, t + .07); };
  const end = (tl, S, T, items, clvRoot, extra) => {   // 마지막 1.2초: 글자 사라짐 → 클로버 작아짐 → 빛 점이 첫 인사 얼굴 자리(500,540)로
    const t0 = T.total - 1.2, dot = txDot(S, CX, CY);
    tl.to(items, { opacity: 0, y: -24, duration: .4 }, t0);
    tl.to([clvRoot].concat(extra || []), { scale: .05, opacity: 0, duration: .6, ease: 'power3.in', transformOrigin: '50% 50%' }, t0 + .1);
    tl.fromTo(dot, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .25, immediateRender: false }, t0 + .5);
    tl.to(dot, { x: 500 - CX, y: 540 - CY, duration: .55, ease: 'power2.inOut' }, t0 + .6);
    return t0;
  };
  const leafOn = (tl, clv, i, t, d, sc) => tl.fromTo(clv.leaves[i], { opacity: 0, scale: sc == null ? .88 : sc, svgOrigin: clv.leaves[i].dataset.o }, { opacity: 1, scale: 1, svgOrigin: clv.leaves[i].dataset.o, duration: d || .5, ease: 'sine.out', immediateRender: false }, t);
  return { F, CX, CY, SZ, COL, leafXY, mkTitle, mkName, mkClover, flash, end, leafOn };
})();

// 시안 1 「설렘 · 호기심」: 어둠 속 심장 박동 빛 하나 → 네 가지 색 빛으로 갈라짐 → 「네 가지 도전」 → 한 점으로 모여 클로버 → 제목 (8.6초)
BUILDERS.c00_n1 = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), { F, CX, CY, COL, leafXY, mkTitle, mkName, mkClover, flash, end, leafOn } = OP9, R = opRng(5);
  const clv = mkClover(cam), title = mkTitle(cam), nm = mkName(cam);
  const glow = c => '0 0 22px ' + c + ',0 0 60px ' + c;
  const hd = el('div', '', { position: 'absolute', left: (CX - 14) + 'px', top: (CY - 14) + 'px', width: '28px', height: '28px', borderRadius: '50%', background: '#fff', boxShadow: glow('#fff'), opacity: 0 }); cam.appendChild(hd);
  tl.fromTo(hd, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .5, immediateRender: false }, .8);
  [1.2, 1.65].forEach(t => { tl.to(hd, { scale: 1.9, duration: .1, ease: 'power2.out' }, t); tl.to(hd, { scale: 1, duration: .25, ease: 'power2.in' }, t + .1); sfx(t, 'stamp', .55); });
  tl.to(hd, { scale: 3.2, opacity: 0, duration: .3, ease: 'power2.out' }, 2.1);
  const dots = COL.map((c, i) => { const d = el('div', '', { position: 'absolute', left: 0, top: 0, width: '44px', height: '44px', borderRadius: '50%', background: c, boxShadow: glow(c), opacity: 0 }); cam.appendChild(d); gsap.set(d, { x: CX - 22, y: CY - 22 }); return d; });
  const OUT = [[-430, -230], [430, -230], [-430, 230], [430, 230]];
  dots.forEach((d, i) => {
    const t = 2.1 + i * .13; sfx(t, 'pop', .6);
    tl.to(d, { opacity: 1, duration: .1 }, t);
    tl.to(d, { x: CX + OUT[i][0] - 22, y: CY + OUT[i][1] - 22, duration: .55, ease: 'back.out(1.8)' }, t);
    tl.to(d, { y: '+=16', duration: .6, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 2.9 + i * .1);
  });
  const q = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: (CY - 50) + 'px', textAlign: 'center', font: '900 92px ' + F, color: '#fff', opacity: 0, letterSpacing: '2px' }, '네 가지 도전'); cam.appendChild(q);
  tl.fromTo(q, { opacity: 0, scale: .85 }, { opacity: 1, scale: 1, duration: .55, ease: 'power2.out', immediateRender: false }, 3.0); sfx(3.0, 'ding', .5);
  tl.to(q, { opacity: 0, scale: 1.08, duration: .35 }, 4.0);
  dots.forEach((d, i) => { const [tx, ty] = leafXY(i), t = 4.1 + i * .04; tl.to(d, { x: tx - 22, duration: .7, ease: 'power2.in' }, t); tl.to(d, { y: ty - 22, duration: .7, ease: 'power3.in' }, t); });
  sfx(4.1, 'whoosh', .6);
  const TB = 4.82;
  dots.forEach((d, i) => { tl.to(d, { scale: 2.2, opacity: 0, duration: .35, ease: 'power2.out' }, TB); leafOn(tl, clv, i, TB, .35, .85); });
  tl.fromTo(clv.stem, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, TB + .2);
  flash(S, tl, TB, .26); sfx(TB, 'ding', .9);
  const ln = txLine(S, 960, 674, 900); gsap.set(ln, { opacity: 0 });
  tl.fromTo(ln, { opacity: 0, scaleX: .5 }, { opacity: 1, scaleX: 1, duration: .35, immediateRender: false }, 5.5); txUnfold(tl, title, 5.9); tl.to(ln, { opacity: 0, scaleX: 1.08, duration: .2 }, 5.95); sfx(5.9, 'whoosh', .6);
  tl.fromTo(nm, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .6, ease: 'power2.out', immediateRender: false }, 6.6);
  end(tl, S, T, [title, nm], clv.root);
};

// 시안 2 「웅장 · 감동」: 어둠 속 빛줄기 + 떠오르는 먼지, 천천히 다가가며(밀어 들어감) 네 잎이 묵직한 울림과 함께 하나씩 켜짐 → 큰 섬광과 함께 제목이 모임 (8.8초)
BUILDERS.c00_n2 = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), { F, CX, CY, COL, mkTitle, mkName, mkClover, flash, end, leafOn } = OP9, R = opRng(33);
  const rays = [[420, 16, .55], [900, 10, .8], [1380, 4, .5]].map(([x, rot, o]) => { const d = el('div', '', { position: 'absolute', left: (x - 140) + 'px', top: '-260px', width: '280px', height: '1700px', background: 'linear-gradient(180deg,rgba(255,236,190,.36),rgba(255,236,190,0))', filter: 'blur(26px)', transform: 'rotate(' + rot + 'deg)', transformOrigin: '50% 0%', opacity: 0 }); cam.appendChild(d); return [d, o, rot]; });
  rays.forEach(([d, o, rot], i) => { tl.to(d, { opacity: o, duration: 2.2, ease: 'power1.out' }, .5 + i * .3); tl.to(d, { rotation: rot + (i % 2 ? -4 : 4), duration: 7.5, ease: 'sine.inOut' }, .5); });
  const dust = [];
  for (let k = 0; k < 40; k++) { const sz = 3 + R() * 4, x = R() * 1920, y = 300 + R() * 760; const p = el('div', '', { position: 'absolute', left: 0, top: 0, width: sz + 'px', height: sz + 'px', borderRadius: '50%', background: '#fff3d0', opacity: 0, boxShadow: '0 0 8px rgba(255,243,208,.8)' }); cam.appendChild(p); gsap.set(p, { x, y });
    tl.to(p, { opacity: .35 + R() * .5, duration: 1.2 }, .3 + R() * 2.5); tl.to(p, { y: y - 240 - R() * 160, x: x + (R() - .5) * 80, duration: 8, ease: 'none' }, .3); dust.push(p); }
  sfx(.2, 'swell', .9);
  const clv = mkClover(cam), title = mkTitle(cam), nm = mkName(cam);
  const lp = pool(cam, CX, CY, 560); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 2.0 }, 2.0);
  const LT = [2.2, 2.75, 3.3, 3.85];
  LT.forEach((t, i) => { leafOn(tl, clv, i, t, .35, 1.14); flash(S, tl, t, .12, .35); sfx(t, 'stamp', .9); });
  tl.fromTo(clv.stem, { opacity: 0 }, { opacity: 1, duration: .6, immediateRender: false }, 4.2);
  const TT = 4.9;
  flash(S, tl, TT, .5, .6); sfx(TT, 'bell', .9); sfx(TT, 'swell', .7);
  tl.fromTo(title, { opacity: 0, letterSpacing: '50px' }, { opacity: 1, letterSpacing: '0px', duration: 1.6, ease: 'power3.out', immediateRender: false }, TT);
  tl.fromTo(nm, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .8, ease: 'power2.out', immediateRender: false }, 6.5);
  const t0 = T.total - 1.2;
  tl.fromTo(cam, { scale: 1 }, { scale: 1.07, duration: t0, ease: 'none', transformOrigin: '50% 40%' }, 0);
  end(tl, S, T, [title, nm], clv.root, [lp]);
  tl.to(cam, { scale: 1, duration: .3, ease: 'power2.out' }, t0 + .45);
};

// 시안 3 「밝고 즐거운」: 네 가지 색 공이 통통 튀며 떨어짐 → 색종이가 터짐 → 공이 날아 클로버 잎이 됨 → 제목 글자가 하나씩 통통 튀며 나옴 (7.4초)
BUILDERS.c00_n3 = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), { F, CX, CY, COL, leafXY, mkTitle, mkName, mkClover, flash, end } = OP9, R = opRng(12);
  const clv = mkClover(cam), nm = mkName(cam);
  const BX = [CX - 390, CX - 130, CX + 130, CX + 390], FY = 760, D = 96;
  const balls = COL.map((c, i) => { const b = el('div', '', { position: 'absolute', left: 0, top: 0, width: D + 'px', height: D + 'px', borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%,#fff 0%,' + c + ' 38%,' + c + ' 100%)', boxShadow: '0 0 30px ' + c, opacity: 0 }); cam.appendChild(b); gsap.set(b, { x: BX[i] - D / 2, y: -160 }); return b; });
  balls.forEach((b, i) => { const t = .4 + i * .28;
    tl.to(b, { opacity: 1, duration: .05 }, t);
    tl.to(b, { y: FY - D / 2, duration: 1.0, ease: 'bounce.out' }, t);
    tl.fromTo(b, { scaleX: 1, scaleY: 1 }, { scaleX: 1.3, scaleY: .74, duration: .07, transformOrigin: '50% 100%', immediateRender: false }, t + .36); tl.to(b, { scaleX: 1, scaleY: 1, duration: .14, transformOrigin: '50% 100%' }, t + .43);
    sfx(t + .36, 'pop', .6); });
  const conf = [];
  for (let k = 0; k < 64; k++) { const c = R() < .2 ? '#fff6c8' : COL[k % 4], w = 10 + R() * 8, x0 = CX + (R() - .5) * 200, dx = (R() - .5) * 1300, up = 260 + R() * 360;
    const p = el('div', '', { position: 'absolute', left: 0, top: 0, width: w + 'px', height: (w * .55) + 'px', background: c, opacity: 0 }); cam.appendChild(p); gsap.set(p, { x: x0, y: 700 });
    const t = 1.95 + R() * .12;
    tl.to(p, { opacity: 1, duration: .05 }, t); tl.to(p, { x: x0 + dx, duration: 1.7, ease: 'power1.out' }, t);
    tl.to(p, { y: 700 - up, duration: .55, ease: 'power2.out' }, t); tl.to(p, { y: 1150, duration: 1.15, ease: 'power1.in' }, t + .55);
    tl.to(p, { rotation: (R() - .5) * 1400, duration: 1.7, ease: 'none' }, t); tl.to(p, { opacity: 0, duration: .25 }, t + 1.45); conf.push(p); }
  sfx(1.95, 'whoosh', .7); sfx(1.97, 'pop', .8);
  balls.forEach((b, i) => { const [tx, ty] = leafXY(i), t = 2.45 + i * .05;
    tl.to(b, { x: tx - D / 2, duration: .75, ease: 'sine.inOut' }, t); tl.to(b, { y: ty - D / 2, duration: .75, ease: 'power2.out' }, t); });
  sfx(2.45, 'whoosh', .5);
  const TB = 3.25;
  balls.forEach((b, i) => { tl.to(b, { scale: 1.5, opacity: 0, duration: .22, ease: 'power2.out' }, TB + i * .08);
    tl.fromTo(clv.leaves[i], { opacity: 0, scale: .2, svgOrigin: clv.leaves[i].dataset.o }, { opacity: 1, scale: 1, svgOrigin: clv.leaves[i].dataset.o, duration: .8, ease: 'elastic.out(1,.5)', immediateRender: false }, TB + i * .08); sfx(TB + i * .08, 'pop', .7); });
  tl.fromTo(clv.stem, { opacity: 0 }, { opacity: 1, duration: .4, immediateRender: false }, TB + .4);
  // 제목: 글자 하나씩 통통
  const TC = ['도', '전', '!', '!', '!', ' ', '성', '경', '말', '씀'], TCOL = ['#fff', '#fff', '#22b35e', '#3b7cf0', '#e8458f', '#fff', '#3df2a6', '#3df2a6', '#3df2a6', '#3df2a6'];
  const trow = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '610px', display: 'flex', justifyContent: 'center', font: '900 120px ' + F, whiteSpace: 'pre' }); cam.appendChild(trow);
  const chars = TC.map((ch, k) => { const s = el('span', '', { display: 'inline-block', color: TCOL[k], opacity: 0 }, ch === ' ' ? '&nbsp;' : ch); trow.appendChild(s); return s; });
  const T3 = 4.1;
  chars.forEach((s, k) => { const t = T3 + k * .075; tl.fromTo(s, { opacity: 0, y: 80, scale: .3 }, { opacity: 1, y: 0, scale: 1, duration: .75, ease: 'elastic.out(1,.55)', immediateRender: false }, t); if (k % 2 === 0 && TC[k] !== ' ') sfx(t, 'pop', .5); });
  const STAR = c => '<svg viewBox="0 0 40 40" width="44" height="44"><path d="M20 0L24 16L40 20L24 24L20 40L16 24L0 20L16 16Z" fill="' + c + '"/></svg>';
  [[400, 590, '#ffd95a'], [560, 760, '#ff4fa3'], [1420, 600, '#3df2a6'], [1520, 750, '#ffd95a'], [330, 700, '#3b7cf0'], [1230, 570, '#ff4fa3']].forEach(([x, y, c], k) => {
    const s = el('div', '', { position: 'absolute', left: (x - 22) + 'px', top: (y - 22) + 'px', width: '44px', height: '44px', opacity: 0 }, STAR(c)); cam.appendChild(s);
    tl.fromTo(s, { opacity: 0, scale: 0, rotation: -40 }, { opacity: 1, scale: 1, rotation: 0, duration: .35, ease: 'back.out(2)', immediateRender: false }, 4.9 + k * .12); tl.to(s, { opacity: 0, scale: .2, duration: .4 }, 5.7 + k * .08); });
  tl.fromTo(nm, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .6, ease: 'power2.out', immediateRender: false }, 5.2);
  end(tl, S, T, [trow, nm], clv.root);
};

// 시안 1 개선판(2026-12-14 사용자 선택): 모래 효과(색 빛이 지나가며 모래를 흘리고, 클로버가 모이는 순간 모래가 흩어져 내림) + 문구 「말씀 속 4가지 도전」 + 교회 이름은 오른쪽 아래에 따로 서서히 (9.2초)
BUILDERS.c00_n1b = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), { F, CX, CY, COL, leafXY, mkTitle, mkClover, flash, end, leafOn } = OP9, R = opRng(21);
  const clv = mkClover(cam), title = mkTitle(cam);
  const glow = c => '0 0 22px ' + c + ',0 0 60px ' + c, SAND = '#ecdcb0';
  const grain = (t, x, y, col, o) => {   // 모래 한 알: 나타나서 아래로 흘러내리며 사라짐
    o = o || {}; const sz = 5 + R() * 7, g = el('div', '', { position: 'absolute', left: 0, top: 0, width: sz + 'px', height: sz + 'px', borderRadius: R() < .5 ? '50%' : '1px', background: R() < .4 ? SAND : col, opacity: 0, boxShadow: '0 0 6px ' + col }); cam.appendChild(g); gsap.set(g, { x: x - sz / 2, y: y - sz / 2 });
    const d = (o.dur || .9) + R() * .6;
    tl.fromTo(g, { opacity: 0 }, { opacity: .9, duration: .12, immediateRender: false }, t);
    tl.to(g, { x: '+=' + ((R() - .5) * (o.sx || 40) + (o.vx || 0)), duration: d, ease: 'power1.out' }, t); tl.to(g, { y: '+=' + ((o.fall || 50) + R() * (o.fall || 50)) + (o.vy || 0), duration: d, ease: o.ease || 'power1.in' }, t);
    tl.to(g, { opacity: 0, duration: d * .6 }, t + d * .4);
  };
  const hd = el('div', '', { position: 'absolute', left: (CX - 14) + 'px', top: (CY - 14) + 'px', width: '28px', height: '28px', borderRadius: '50%', background: '#fff', boxShadow: glow('#fff'), opacity: 0 }); cam.appendChild(hd);
  tl.fromTo(hd, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .5, immediateRender: false }, .8);
  [1.2, 1.65].forEach(t => { tl.to(hd, { scale: 1.9, duration: .1, ease: 'power2.out' }, t); tl.to(hd, { scale: 1, duration: .25, ease: 'power2.in' }, t + .1); sfx(t, 'stamp', .55); });
  tl.to(hd, { scale: 3.2, opacity: 0, duration: .3, ease: 'power2.out' }, 2.1);
  for (let k = 0; k < 16; k++) grain(2.05 + R() * .15, CX + (R() - .5) * 30, CY + (R() - .5) * 30, '#fff', { fall: 30, sx: 160 });   // 갈라질 때 모래 가루가 튐
  const dots = COL.map((c, i) => { const d = el('div', '', { position: 'absolute', left: 0, top: 0, width: '44px', height: '44px', borderRadius: '50%', background: c, boxShadow: glow(c), opacity: 0 }); cam.appendChild(d); gsap.set(d, { x: CX - 22, y: CY - 22 }); return d; });
  const OUT = [[-430, -230], [430, -230], [-430, 230], [430, 230]];
  dots.forEach((d, i) => {
    const t = 2.1 + i * .13; sfx(t, 'pop', .6);
    tl.to(d, { opacity: 1, duration: .1 }, t);
    tl.to(d, { x: CX + OUT[i][0] - 22, y: CY + OUT[i][1] - 22, duration: .55, ease: 'back.out(1.8)' }, t);
    tl.to(d, { y: '+=16', duration: .6, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 2.9 + i * .1);
    for (let k = 0; k < 28; k++) { const tk = t + .04 + k * (.5 / 28), p = Math.min(1, (tk - t) / .55), e = 1 - Math.pow(1 - p, 3); grain(tk, CX + OUT[i][0] * e, CY + OUT[i][1] * e, COL[i], { fall: 40 }); }   // 날아가는 길에 모래를 흘림
    for (let k = 0; k < 14; k++) grain(2.95 + i * .1 + k * .07, CX + OUT[i][0] + (R() - .5) * 14, CY + OUT[i][1] + 14 + 8, COL[i], { fall: 70, sx: 14, dur: .8 });   // 떠 있는 동안 모래시계처럼 흘러내림
  });
  const q = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: (CY - 50) + 'px', textAlign: 'center', font: '900 92px ' + F, color: '#fff', opacity: 0, letterSpacing: '2px' }, '말씀 속 4가지 도전'); cam.appendChild(q);
  tl.fromTo(q, { opacity: 0, scale: .85 }, { opacity: 1, scale: 1, duration: .55, ease: 'power2.out', immediateRender: false }, 3.0); sfx(3.0, 'ding', .5);
  tl.to(q, { opacity: 0, scale: 1.08, duration: .35 }, 4.0);
  dots.forEach((d, i) => { const [tx, ty] = leafXY(i), t = 4.1 + i * .04, sx = CX + OUT[i][0], sy = CY + OUT[i][1];
    tl.to(d, { x: tx - 22, duration: .7, ease: 'power2.in' }, t); tl.to(d, { y: ty - 22, duration: .7, ease: 'power3.in' }, t);
    for (let k = 0; k < 36; k++) { const tk = t + .05 + k * (.62 / 36), p = Math.min(1, (tk - t) / .7); grain(tk, sx + (tx - sx) * p * p, sy + (ty - sy) * p * p * p, COL[i], { fall: 36, dur: .7 }); }   // 모일 때도 휘어진 길에 모래를 흘림
  });
  sfx(4.1, 'whoosh', .6);
  const TB = 4.82;
  dots.forEach((d, i) => { tl.to(d, { scale: 2.2, opacity: 0, duration: .35, ease: 'power2.out' }, TB); leafOn(tl, clv, i, TB, .35, .85); });
  tl.fromTo(clv.stem, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, TB + .2);
  flash(S, tl, TB, .26); sfx(TB, 'ding', .9);
  for (let k = 0; k < 70; k++) { const a = R() * Math.PI * 2, r = 20 + R() * 160, i = k % 4, [lx, ly] = leafXY(i); grain(TB + R() * .12, lx + Math.cos(a) * r * .3, ly + Math.sin(a) * r * .3, COL[i], { sx: 260, vx: Math.cos(a) * 80, fall: 90, dur: 1.0, ease: 'power2.in' }); }   // 클로버가 켜지는 순간 모래가 흩어져 내림
  const ln = txLine(S, 960, 674, 900); gsap.set(ln, { opacity: 0 });
  tl.fromTo(ln, { opacity: 0, scaleX: .5 }, { opacity: 1, scaleX: 1, duration: .35, immediateRender: false }, 5.5); txUnfold(tl, title, 5.9); tl.to(ln, { opacity: 0, scaleX: 1.08, duration: .2 }, 5.95); sfx(5.9, 'whoosh', .6);
  // 교회 이름: 오른쪽 아래, 제목과 따로 천천히
  const nm = el('div', '', { position: 'absolute', left: 0, width: '1830px', top: '948px', textAlign: 'right', font: '700 44px ' + F, color: 'rgba(255,255,255,.85)', letterSpacing: '3px', opacity: 0 }, '잠실새내교회'); cam.appendChild(nm);
  tl.fromTo(nm, { opacity: 0 }, { opacity: 1, duration: 1.8, ease: 'sine.inOut', immediateRender: false }, 6.6);
  const t0 = end(tl, S, T, [title], clv.root);
  tl.to(nm, { opacity: 0, duration: .4 }, t0);
};

// 시안 1 개선판의 변신 강화 3가지(2026-12-14 사용자): 같은 흐름(모래 포함)에 서로 다른 변신을 더함. 교회 이름은 더 일찍(5.6초) 오른쪽 아래에 서서히 (9.2초)
//  v1 글자 변신: 「말씀 속 4가지 도전」 글자가 모래로 흩어져 클로버로 빨려 들어감
//  v2 아이콘 변신: 네 빛이 4가지 도전 그림(깃발 · 책 · 연필 · 두 손)으로 변했다가 클로버로 모임
//  v3 카드 변신: 네 빛이 돌며 카드가 되고, 날아와 뒤집히며 클로버 잎이 됨
const N1X = mode => (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), { F, CX, CY, COL, leafXY, mkTitle, mkClover, flash, end, leafOn } = OP9, R = opRng(21 + mode.length * 7 + mode.charCodeAt(1));
  const clv = mkClover(cam), title = mkTitle(cam);
  const glow = c => '0 0 22px ' + c + ',0 0 60px ' + c, SAND = '#ecdcb0';
  const grain = (t, x, y, col, o) => {
    o = o || {}; const sz = 5 + R() * 7, g = el('div', '', { position: 'absolute', left: 0, top: 0, width: sz + 'px', height: sz + 'px', borderRadius: R() < .5 ? '50%' : '1px', background: R() < .4 ? SAND : col, opacity: 0, boxShadow: '0 0 6px ' + col }); cam.appendChild(g); gsap.set(g, { x: x - sz / 2, y: y - sz / 2 });
    const d = (o.dur || .9) + R() * .6;
    tl.fromTo(g, { opacity: 0 }, { opacity: .9, duration: .12, immediateRender: false }, t);
    tl.to(g, { x: '+=' + ((R() - .5) * (o.sx || 40) + (o.vx || 0)), duration: d, ease: 'power1.out' }, t); tl.to(g, { y: '+=' + ((o.fall || 50) + R() * (o.fall || 50)), duration: d, ease: o.ease || 'power1.in' }, t);
    tl.to(g, { opacity: 0, duration: d * .6 }, t + d * .4);
  };
  const hd = el('div', '', { position: 'absolute', left: (CX - 14) + 'px', top: (CY - 14) + 'px', width: '28px', height: '28px', borderRadius: '50%', background: '#fff', boxShadow: glow('#fff'), opacity: 0 }); cam.appendChild(hd);
  tl.fromTo(hd, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .5, immediateRender: false }, .8);
  [1.2, 1.65].forEach(t => { tl.to(hd, { scale: 1.9, duration: .1, ease: 'power2.out' }, t); tl.to(hd, { scale: 1, duration: .25, ease: 'power2.in' }, t + .1); sfx(t, 'stamp', .55); });
  tl.to(hd, { scale: 3.2, opacity: 0, duration: .3, ease: 'power2.out' }, 2.1);
  for (let k = 0; k < 16; k++) grain(2.05 + R() * .15, CX + (R() - .5) * 30, CY + (R() - .5) * 30, '#fff', { fall: 30, sx: 160 });
  const dots = COL.map((c, i) => { const d = el('div', '', { position: 'absolute', left: 0, top: 0, width: '44px', height: '44px', borderRadius: '50%', background: c, boxShadow: glow(c), opacity: 0 }); cam.appendChild(d); gsap.set(d, { x: CX - 22, y: CY - 22 }); return d; });
  const OUT = [[-430, -230], [430, -230], [-430, 230], [430, 230]];
  dots.forEach((d, i) => {
    const t = 2.1 + i * .13; sfx(t, 'pop', .6);
    tl.to(d, { opacity: 1, duration: .1 }, t);
    tl.to(d, { x: CX + OUT[i][0] - 22, y: CY + OUT[i][1] - 22, duration: .55, ease: 'back.out(1.8)' }, t);
    if (mode === 'v1') tl.to(d, { y: '+=16', duration: .6, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 2.9 + i * .1);
    for (let k = 0; k < 28; k++) { const tk = t + .04 + k * (.5 / 28), p = Math.min(1, (tk - t) / .55), e = 1 - Math.pow(1 - p, 3); grain(tk, CX + OUT[i][0] * e, CY + OUT[i][1] * e, COL[i], { fall: 40 }); }
    if (mode !== 'v2') for (let k = 0; k < 14; k++) grain(2.95 + i * .1 + k * .07, CX + OUT[i][0] + (R() - .5) * 14, CY + OUT[i][1] + 22, COL[i], { fall: 70, sx: 14, dur: .8 });
  });
  const q = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: (CY - 50) + 'px', textAlign: 'center', font: '900 92px ' + F, color: '#fff', opacity: 0, letterSpacing: '2px' }, '말씀 속 4가지 도전'); cam.appendChild(q);
  tl.fromTo(q, { opacity: 0, scale: .85 }, { opacity: 1, scale: 1, duration: .55, ease: 'power2.out', immediateRender: false }, 3.0); sfx(3.0, 'ding', .5);
  const half = mode === 'v3' ? 60 : (mode === 'v2' ? 55 : 22);
  const GT = 4.1;   // 클로버 자리로 모이기 시작
  let movers = dots;
  if (mode === 'v1') {   // 글자가 모래로 흩어져 클로버로 빨려 듦
    tl.to(q, { opacity: 0, scale: 1.12, letterSpacing: '30px', filter: 'blur(8px)', duration: .75, ease: 'power2.in' }, 3.95);
    for (let k = 0; k < 90; k++) { const u = R(), x0 = CX + (u - .5) * 760, y0 = CY + (R() - .5) * 70, i = k % 4, [lx, ly] = leafXY(i), t = 3.95 + R() * .45, dur = .75 + R() * .3, col = COL[Math.floor(u * 4)];
      const sz = 5 + R() * 7, g = el('div', '', { position: 'absolute', left: 0, top: 0, width: sz + 'px', height: sz + 'px', borderRadius: R() < .5 ? '50%' : '1px', background: R() < .45 ? SAND : col, opacity: 0, boxShadow: '0 0 6px ' + col }); cam.appendChild(g); gsap.set(g, { x: x0, y: y0 });
      tl.fromTo(g, { opacity: 0 }, { opacity: .95, duration: .1, immediateRender: false }, t); tl.to(g, { x: lx + (R() - .5) * 60, duration: dur, ease: 'power2.in' }, t); tl.to(g, { y: ly + (R() - .5) * 60, duration: dur, ease: 'power3.in' }, t); tl.to(g, { opacity: 0, duration: .2 }, t + dur - .1); }
    sfx(3.95, 'whoosh', .6);
  } else tl.to(q, { opacity: 0, scale: 1.08, duration: .35 }, 4.0);
  let icons = [], labels = [];
  if (mode === 'v2') {   // 빛이 4가지 도전 그림으로 변함
    const GL = [
      '<rect x="36" y="24" width="6" height="52" rx="3" fill="#fff"/><path d="M42 26L74 36L42 48Z" fill="#fff"/>',
      '<path d="M50 34C41 28 30 28 22 32L22 70C30 66 41 66 50 72Z" fill="#fff"/><path d="M50 34C59 28 70 28 78 32L78 70C70 66 59 66 50 72Z" fill="#fff" opacity=".85"/>',
      '<g transform="rotate(45 50 50)"><rect x="42" y="18" width="16" height="46" rx="3" fill="#fff"/><path d="M42 66L58 66L50 82Z" fill="#fff"/></g>',
      '<path d="M50 22C41 33 35 46 35 60L35 78L50 78Z" fill="#fff"/><path d="M50 22C59 33 65 46 65 60L65 78L50 78Z" fill="#fff" opacity=".85"/>'];
    const LB = ['성경미션', '성경통독', '성경필사', '365축복기도'];
    dots.forEach((d, i) => { const t = 3.25 + i * .12;
      const ic = el('div', '', { position: 'absolute', left: 0, top: 0, width: '110px', height: '110px', borderRadius: '50%', boxShadow: glow(COL[i]), opacity: 0 }, '<svg viewBox="0 0 100 100" width="110" height="110"><circle cx="50" cy="50" r="49" fill="' + COL[i] + '"/>' + GL[i] + '</svg>'); cam.appendChild(ic); gsap.set(ic, { x: CX + OUT[i][0] - 55, y: CY + OUT[i][1] - 55 });
      const lb = el('div', '', { position: 'absolute', left: (CX + OUT[i][0] - 150) + 'px', width: '300px', top: (CY + OUT[i][1] + 66) + 'px', textAlign: 'center', font: '800 38px ' + F, color: '#fff', opacity: 0 }, LB[i]); cam.appendChild(lb);
      tl.to(d, { opacity: 0, scale: .3, duration: .15 }, t); tl.fromTo(ic, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(2.2)', immediateRender: false }, t); sfx(t, 'pop', .6);
      tl.fromTo(lb, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .25, immediateRender: false }, t + .15); tl.to(lb, { opacity: 0, duration: .25 }, 4.05);
      icons.push(ic); labels.push(lb); });
    movers = icons;
  }
  if (mode === 'v3') {   // 빛 → 돌며 카드로 변함
    dots.forEach((d, i) => { const t = 3.2 + i * .08;
      tl.to(d, { width: 120, height: 120, borderRadius: '24%', x: CX + OUT[i][0] - 60, y: CY + OUT[i][1] - 60, rotation: 360, duration: .55, ease: 'back.out(1.5)' }, t); sfx(t, 'pop', .6);
      tl.to(d, { background: 'linear-gradient(145deg,#fff 0%,' + COL[i] + ' 55%)', duration: .3 }, t); });
  }
  movers.forEach((d, i) => { const [tx, ty] = leafXY(i), t = GT + i * .04, sx = CX + OUT[i][0], sy = CY + OUT[i][1];
    tl.to(d, { x: tx - half, duration: .7, ease: 'power2.in' }, t); tl.to(d, { y: ty - half, duration: .7, ease: 'power3.in' }, t);
    if (mode === 'v3') tl.to(d, { rotation: 720, scale: 1.1, duration: .7, ease: 'power2.in' }, t);
    for (let k = 0; k < 36; k++) { const tk = t + .05 + k * (.62 / 36), p = Math.min(1, (tk - t) / .7); grain(tk, sx + (tx - sx) * p * p, sy + (ty - sy) * p * p * p, COL[i], { fall: 36, dur: .7 }); }
  });
  sfx(GT, 'whoosh', .6);
  const TB = 4.82;
  movers.forEach((d, i) => {
    if (mode === 'v3') { tl.to(d, { scaleX: 0, duration: .16, ease: 'power2.in' }, TB - .02); tl.fromTo(clv.leaves[i], { opacity: 0, scaleX: 0, svgOrigin: clv.leaves[i].dataset.o }, { opacity: 1, scaleX: 1, svgOrigin: clv.leaves[i].dataset.o, duration: .3, ease: 'back.out(2)', immediateRender: false }, TB + .12); tl.to(d, { opacity: 0, duration: .01 }, TB + .15); sfx(TB + .12 + i * .02, 'pop', .6); }
    else { tl.to(d, { scale: 2.2, opacity: 0, duration: .35, ease: 'power2.out' }, TB); leafOn(tl, clv, i, TB, .35, .85); } });
  tl.fromTo(clv.stem, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, TB + .2);
  flash(S, tl, TB, .26); sfx(TB, 'ding', .9);
  for (let k = 0; k < 70; k++) { const a = R() * Math.PI * 2, r = 20 + R() * 160, i = k % 4, [lx, ly] = leafXY(i); grain(TB + R() * .12, lx + Math.cos(a) * r * .3, ly + Math.sin(a) * r * .3, COL[i], { sx: 260, vx: Math.cos(a) * 80, fall: 90, dur: 1.0, ease: 'power2.in' }); }
  const ln = txLine(S, 960, 674, 900); gsap.set(ln, { opacity: 0 });
  tl.fromTo(ln, { opacity: 0, scaleX: .5 }, { opacity: 1, scaleX: 1, duration: .35, immediateRender: false }, 5.5); txUnfold(tl, title, 5.9); tl.to(ln, { opacity: 0, scaleX: 1.08, duration: .2 }, 5.95); sfx(5.9, 'whoosh', .6);
  const nm = el('div', '', { position: 'absolute', left: 0, width: '1830px', top: '948px', textAlign: 'right', font: '700 44px ' + F, color: 'rgba(255,255,255,.85)', letterSpacing: '3px', opacity: 0 }, '잠실새내교회'); cam.appendChild(nm);
  tl.fromTo(nm, { opacity: 0 }, { opacity: 1, duration: 1.4, ease: 'sine.inOut', immediateRender: false }, 5.6);   // 더 일찍(전: 6.6초)
  const t0 = end(tl, S, T, [title], clv.root);
  tl.to(nm, { opacity: 0, duration: .4 }, t0);
};
BUILDERS.c00_v1 = N1X('v1'); BUILDERS.c00_v2 = N1X('v2'); BUILDERS.c00_v3 = N1X('v3');

// ===== 9단계 시안 1 변신 방식 완전히 다른 3가지(2026-12-14 사용자): 모두 모래 효과 · 문구 「말씀 속 4가지 도전」 · 교회 이름 오른쪽 아래(5.6초~) 포함 =====
//  a 성경책 변신: 책이 펼쳐지고 색 리본(책갈피) 네 줄이 솟아 → 빛이 되어 클로버
//  b 글자 변신: 「4」 글자가 네 조각으로 쪼개져 클로버
//  c 폰 변신: 폰 화면의 네 카드가 튀어나와 클로버
const N2X = mode => (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), { F, CX, CY, COL, leafXY, mkTitle, flash, end, leafOn, mkClover } = OP9, R = opRng(40 + mode.charCodeAt(0));
  const clv = mkClover(cam), title = mkTitle(cam);
  const glow = c => '0 0 22px ' + c + ',0 0 60px ' + c, SAND = '#ecdcb0';
  const grain = (t, x, y, col, o) => {
    o = o || {}; const sz = 5 + R() * 7, g = el('div', '', { position: 'absolute', left: 0, top: 0, width: sz + 'px', height: sz + 'px', borderRadius: R() < .5 ? '50%' : '1px', background: R() < .4 ? SAND : col, opacity: 0, boxShadow: '0 0 6px ' + col }); cam.appendChild(g); gsap.set(g, { x: x - sz / 2, y: y - sz / 2 });
    const d = (o.dur || .9) + R() * .6;
    tl.fromTo(g, { opacity: 0 }, { opacity: .9, duration: .12, immediateRender: false }, t);
    tl.to(g, { x: '+=' + ((R() - .5) * (o.sx || 40) + (o.vx || 0)), duration: d, ease: 'power1.out' }, t); tl.to(g, { y: '+=' + (o.up ? -((o.fall || 50) + R() * (o.fall || 50)) : ((o.fall || 50) + R() * (o.fall || 50))), duration: d, ease: o.ease || (o.up ? 'power1.out' : 'power1.in') }, t);
    tl.to(g, { opacity: 0, duration: d * .6 }, t + d * .4);
  };
  const phrase = (y, tIn, tOut, size) => { const q = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: (y - 50) + 'px', textAlign: 'center', font: '900 ' + (size || 92) + 'px ' + F, color: '#fff', opacity: 0, letterSpacing: '2px' }, '말씀 속 4가지 도전'); cam.appendChild(q);
    tl.fromTo(q, { opacity: 0, scale: .85 }, { opacity: 1, scale: 1, duration: .55, ease: 'power2.out', immediateRender: false }, tIn); sfx(tIn, 'ding', .5); return q; };
  let TB = 4.82, TT = 5.9;
  const trailTo = (t, sx, sy, tx, ty, col, n, dur) => { for (let k = 0; k < n; k++) { const tk = t + .05 + k * ((dur - .08) / n), p = Math.min(1, (tk - t) / dur); grain(tk, sx + (tx - sx) * p * p, sy + (ty - sy) * p * p * p, col, { fall: 36, dur: .7 }); } };
  let movers = [], half = 22, moveT = 4.1;
  if (mode === 'a') {   // ===== 성경책 =====
    const BY = 700;
    const CLOSED = '<svg viewBox="0 0 240 320" width="240" height="320"><rect x="10" y="10" width="220" height="300" rx="16" fill="#1e3a8a"/><rect x="10" y="10" width="34" height="300" rx="14" fill="#172c6b"/><rect x="70" y="60" width="120" height="14" rx="7" fill="#ffd95a"/><rect x="90" y="86" width="80" height="10" rx="5" fill="#ffd95a" opacity=".7"/><rect x="192" y="10" width="14" height="150" rx="3" fill="#ec4899"/></svg>';
    const OPEN = '<svg viewBox="0 0 520 330" width="520" height="330"><path d="M260 70C200 30 100 30 30 62L30 290C100 258 200 258 260 296Z" fill="#f6f0e2"/><path d="M260 70C320 30 420 30 490 62L490 290C420 258 320 258 260 296Z" fill="#fffaf0"/><path d="M260 70L260 296" stroke="#d8cdb3" stroke-width="5"/><g stroke="#d9cfba" stroke-width="7" stroke-linecap="round"><path d="M70 110C110 98 170 100 225 124"/><path d="M70 150C110 138 170 140 225 164"/><path d="M70 190C110 178 170 180 225 204"/><path d="M295 124C350 100 410 98 450 110"/><path d="M295 164C350 140 410 138 450 150"/><path d="M295 204C350 180 410 178 450 190"/></g></svg>';
    const lp = pool(cam, CX, BY - 40, 440); tl.fromTo(lp, { opacity: 0 }, { opacity: 1, duration: 1.0 }, 1.6);
    const closed = el('div', '', { position: 'absolute', left: (CX - 120) + 'px', top: (BY - 160) + 'px', width: '240px', height: '320px', opacity: 0, transformOrigin: '50% 50%' }, CLOSED); cam.appendChild(closed);
    const open = el('div', '', { position: 'absolute', left: (CX - 260) + 'px', top: (BY - 165) + 'px', width: '520px', height: '330px', opacity: 0, transformOrigin: '50% 50%' }, OPEN); cam.appendChild(open);
    tl.fromTo(closed, { opacity: 0, y: 80 }, { opacity: 1, y: 0, duration: .9, ease: 'power2.out', immediateRender: false }, .5); sfx(.5, 'swell', .8);
    tl.to(closed, { scaleX: 0, duration: .22, ease: 'power2.in' }, 1.55); tl.fromTo(open, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: .5, ease: 'back.out(1.4)', immediateRender: false }, 1.74); sfx(1.6, 'page', 1.5);
    for (let k = 0; k < 40; k++) grain(1.9 + R() * .8, CX + (R() - .5) * 360, BY - 10 + (R() - .5) * 40, R() < .5 ? '#ffd95a' : '#fff', { up: true, fall: 120, sx: 80, dur: 1.1, ease: 'power1.out' });   // 책에서 모래빛이 피어오름
    const RX = [-90, -30, 30, 90];
    const rb = COL.map((c, i) => { const d = el('div', '', { position: 'absolute', left: 0, top: 0, width: '44px', height: '44px', borderRadius: '50%', background: c, boxShadow: glow(c), opacity: 0 }); cam.appendChild(d); gsap.set(d, { x: CX + RX[i] - 22, y: BY - 70, scaleX: .4, scaleY: 3 }); return d; });
    const OUT = [[-430, -230], [430, -230], [-430, 230], [430, 230]], OY = i => CY + OUT[i][1] + (OUT[i][1] > 0 ? 150 : 0);   // 아래쪽 둘은 책 위쪽에 떠 있게
    rb.forEach((d, i) => { const t = 2.45 + i * .14; sfx(t, 'pop', .6);
      tl.to(d, { opacity: 1, duration: .15 }, t);
      tl.to(d, { x: CX + OUT[i][0] - 22, y: OY(i) - 22, duration: .85, ease: 'power2.out' }, t);
      tl.to(d, { scaleX: 1, scaleY: 1, duration: .5, ease: 'back.out(1.6)' }, t + .5);   // 리본이 둥근 빛으로 변함
      for (let k = 0; k < 24; k++) { const tk = t + .04 + k * (.8 / 24), p = Math.min(1, (tk - t) / .85), e = 1 - Math.pow(1 - p, 3); grain(tk, CX + RX[i] + OUT[i][0] * e, BY - 70 + (OY(i) - BY + 70) * e, COL[i], { fall: 40 }); } });
    phrase(CY - 10, 3.2, 4.0); const ph = cam.lastChild; tl.to(ph, { opacity: 0, scale: 1.08, duration: .35 }, 4.05);
    movers = rb; moveT = 4.15; OUT.forEach((o, i) => { OUT[i] = [o[0], OY(i) - CY]; });
    tl.to([open, closed], { y: '+=70', opacity: 0, duration: .8, ease: 'power2.in' }, 4.4); tl.to(lp, { opacity: 0, duration: .8 }, 4.4);
    movers.OUT = OUT;
  }
  if (mode === 'b') {   // ===== 글자 「4」 =====
    TB = 5.2; TT = 6.1;
    for (let k = 0; k < 30; k++) grain(.5 + R() * 1.2, 200 + R() * 1520, 300 + R() * 600, k % 3 ? '#fff' : COL[k % 4], { up: true, fall: 100, sx: 90, dur: 1.4, ease: 'power1.out' });   // 모래가 떠다니다
    const q = phrase(CY - 10, 1.3, 3.0);
    tl.to(q, { opacity: 0, scale: 1.12, letterSpacing: '30px', filter: 'blur(8px)', duration: .8, ease: 'power2.in' }, 3.1);
    for (let k = 0; k < 90; k++) { const u = R(), x0 = CX + (u - .5) * 760, y0 = CY - 10 + (R() - .5) * 70, t = 3.1 + R() * .5, dur = .7 + R() * .3, col = COL[Math.floor(u * 4)];
      const sz = 5 + R() * 7, g = el('div', '', { position: 'absolute', left: 0, top: 0, width: sz + 'px', height: sz + 'px', borderRadius: R() < .5 ? '50%' : '1px', background: R() < .45 ? SAND : col, opacity: 0, boxShadow: '0 0 6px ' + col }); cam.appendChild(g); gsap.set(g, { x: x0, y: y0 });
      tl.fromTo(g, { opacity: 0 }, { opacity: .95, duration: .1, immediateRender: false }, t); tl.to(g, { x: CX + (R() - .5) * 60, duration: dur, ease: 'power2.in' }, t); tl.to(g, { y: CY + (R() - .5) * 60, duration: dur, ease: 'power3.in' }, t); tl.to(g, { opacity: 0, duration: .2 }, t + dur - .1); }
    sfx(3.1, 'whoosh', .6);
    const GS = '<div style="font:900 520px/420px Pretendard,sans-serif;text-align:center;width:420px;height:420px">4</div>';
    const four = el('div', '', { position: 'absolute', left: (CX - 210) + 'px', top: (CY - 210) + 'px', width: '420px', height: '420px', color: '#fff', textShadow: '0 0 40px rgba(255,255,255,.7)', opacity: 0 }, GS); cam.appendChild(four);
    tl.fromTo(four, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.7)', immediateRender: false }, 3.7); sfx(3.7, 'stamp', 1.0);
    tl.to(four, { opacity: 0, duration: .02 }, 4.35);
    const CL = ['inset(0 50% 50% 0)', 'inset(0 0 50% 50%)', 'inset(50% 50% 0 0)', 'inset(50% 0 0 50%)'], OX = [[-1, -1], [1, -1], [-1, 1], [1, 1]], ps = COL.map((c, i) => { const p = el('div', '', { position: 'absolute', left: (CX - 210) + 'px', top: (CY - 210) + 'px', width: '420px', height: '420px', clipPath: CL[i], color: c, textShadow: '0 0 30px ' + c, opacity: 0 }, GS); cam.appendChild(p); return p; });
    flash(S, tl, 4.35, .22, .4);
    ps.forEach((p, i) => { const [sx, sy] = OX[i], [lx, ly] = leafXY(i);
      tl.to(p, { opacity: 1, duration: .02 }, 4.35);
      tl.to(p, { x: sx * 300, y: sy * 190, rotation: sx * sy * 24, duration: .5, ease: 'power3.out' }, 4.4); sfx(4.4 + i * .03, 'pop', .6);
      for (let k = 0; k < 22; k++) grain(4.4 + k * .018, CX + sx * 105 + sx * 195 * (k / 22), CY + sy * 105 + sy * 85 * (k / 22), COL[i], { fall: 40 });
      tl.to(p, { x: (lx - CX) - sx * 105 * .4, y: (ly - CY) - sy * 105 * .4, scale: .4, rotation: 0, duration: .55, ease: 'power3.in' }, 4.75);
      for (let k = 0; k < 28; k++) { const tk = 4.8 + k * (.5 / 28), pp = (tk - 4.75) / .55; grain(tk, CX + sx * (105 + 195) * (1 - pp * pp) + (lx - CX) * pp * pp, CY + sy * (105 + 85) * (1 - pp * pp * pp) + (ly - CY) * pp * pp * pp, COL[i], { fall: 36, dur: .7 }); }
      tl.to(p, { opacity: 0, scale: .2, duration: .2 }, TB); leafOn(tl, clv, i, TB, .35, .85); });
  }
  if (mode === 'c') {   // ===== 폰 =====
    const PY = 650, PW = 340, PH = 700;
    const phone = el('div', '', { position: 'absolute', left: (CX - PW / 2) + 'px', top: (PY - PH / 2) + 'px', width: PW + 'px', height: PH + 'px', borderRadius: '46px', background: 'linear-gradient(160deg,#1b2733,#0b1119)', border: '5px solid rgba(255,255,255,.85)', boxShadow: '0 0 60px rgba(255,255,255,.18)', opacity: 0 }); cam.appendChild(phone);
    phone.appendChild(el('div', '', { position: 'absolute', left: '125px', top: '16px', width: '80px', height: '14px', borderRadius: '7px', background: 'rgba(255,255,255,.25)' }));
    phone.appendChild(el('div', '', { position: 'absolute', left: '40px', top: '66px', width: '150px', height: '16px', borderRadius: '8px', background: 'rgba(255,255,255,.3)' }));
    phone.appendChild(el('div', '', { position: 'absolute', left: '40px', top: '98px', width: '240px', height: '12px', borderRadius: '6px', background: 'rgba(255,255,255,.14)' }));
    tl.fromTo(phone, { opacity: 0, y: 420 }, { opacity: 1, y: 0, duration: 1.0, ease: 'power3.out', immediateRender: false }, .7); sfx(.7, 'whoosh', .7);
    const CP = [[-72, -62], [72, -62], [-72, 78], [72, 78]], cards = COL.map((c, i) => { const d = el('div', '', { position: 'absolute', left: 0, top: 0, width: '128px', height: '128px', borderRadius: '24%', background: '#26333f', opacity: 0 }); cam.appendChild(d); gsap.set(d, { x: CX + CP[i][0] - 64, y: PY + CP[i][1] + 40 - 64 }); return [d, c]; });
    cards.forEach(([d, c], i) => { const t = 1.85 + i * .22; tl.fromTo(d, { opacity: 0, y: '+=60' }, { opacity: 1, y: '-=60', duration: .35, ease: 'power2.out', immediateRender: false }, t - .1); sfx(t, 'pop', .6);
      tl.to(d, { background: 'linear-gradient(145deg,#fff 0%,' + c + ' 55%)', boxShadow: glow(c), duration: .25 }, t);
      for (let k = 0; k < 14; k++) grain(t + k * .02, CX + CP[i][0] + (R() - .5) * 90, PY + CP[i][1] + 40 - 40, c, { up: true, fall: 60, sx: 60, dur: .8 }); });
    phrase(170, 3.0, 3.8, 84); const ph = cam.lastChild; tl.to(ph, { opacity: 0, scale: 1.08, duration: .35 }, 3.85);
    const lighten = cards.map(([d]) => d);
    cards.forEach(([d, c], i) => { const [lx, ly] = leafXY(i);
      tl.to(d, { scale: 1.2, duration: .3, ease: 'back.out(2)' }, 3.7 + i * .06); sfx(3.7 + i * .06, 'pop', .6);
      tl.to(d, { x: lx - 64, duration: .75, ease: 'power2.in' }, 4.1 + i * .04); tl.to(d, { y: ly - 64, duration: .75, ease: 'power3.in' }, 4.1 + i * .04); tl.to(d, { rotation: 360, scale: 1.12, duration: .75, ease: 'power2.in' }, 4.1 + i * .04);
      trailTo(4.1 + i * .04, CX + CP[i][0], PY + CP[i][1] + 40, lx, ly, c, 34, .75);
      tl.to(d, { opacity: 0, scale: 1.5, duration: .3, ease: 'power2.out' }, TB); leafOn(tl, clv, i, TB, .35, .85); });
    sfx(4.1, 'whoosh', .6);
    tl.to(phone, { y: '+=140', opacity: 0, duration: .8, ease: 'power2.in' }, 4.3);
  }
  if (mode === 'd') {   // ===== 폰 개선판: 실제 앱 첫 화면처럼 + 카드에 그림 · 이름 + 문구가 카드와 같이 + 빈자리 =====
    const PY = 590, PW = 400, PH = 800, PL = CX - PW / 2, PT = PY - PH / 2;
    const phone = el('div', '', { position: 'absolute', left: PL + 'px', top: PT + 'px', width: PW + 'px', height: PH + 'px', boxSizing: 'border-box', borderRadius: '52px', background: 'linear-gradient(160deg,#18232e,#0a1017)', border: '5px solid rgba(255,255,255,.88)', boxShadow: '0 0 70px rgba(255,255,255,.18)', opacity: 0 }); cam.appendChild(phone);
    phone.appendChild(el('div', '', { position: 'absolute', left: '150px', top: '16px', width: '90px', height: '14px', borderRadius: '7px', background: 'rgba(255,255,255,.25)' }));
    phone.appendChild(el('div', '', { position: 'absolute', left: 0, width: '390px', top: '58px', textAlign: 'center', font: '900 32px ' + F, color: '#fff' }, '도전<span style="color:#22b35e">!</span><span style="color:#3b7cf0">!</span><span style="color:#e8458f">!</span>성경말씀'));
    phone.appendChild(el('div', '', { position: 'absolute', left: 0, width: '390px', top: '108px', textAlign: 'center', font: '600 17px ' + F, color: 'rgba(255,255,255,.62)' }, '4가지 도전, 어느 것부터 해도 좋아요'));
    phone.appendChild(el('div', '', { position: 'absolute', left: '95px', width: '200px', top: '722px', height: '42px', borderRadius: '21px', background: 'rgba(255,255,255,.1)', textAlign: 'center', font: '600 15px/42px ' + F, color: 'rgba(255,255,255,.5)' }, '메인 화면으로 가기'));
    const CWm = 164, CHm = 150, GAP = 14, CC = [[-(CWm + GAP) / 2, -80], [(CWm + GAP) / 2, -80], [-(CWm + GAP) / 2, -80 + CHm + GAP], [(CWm + GAP) / 2, -80 + CHm + GAP]];   // 카드 중심(폰 중심 기준)
    const slots = CC.map(([dx, dy]) => { const s = el('div', '', { position: 'absolute', left: (CX + dx - CWm / 2) + 'px', top: (PY + dy - CHm / 2) + 'px', width: CWm + 'px', height: CHm + 'px', borderRadius: '24px', background: 'rgba(255,255,255,.04)', border: '2px solid rgba(255,255,255,.08)', opacity: 0 }); cam.appendChild(s); return s; });
    tl.fromTo(phone, { opacity: 0, y: 500 }, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', immediateRender: false }, .6); sfx(.6, 'whoosh', .7);
    slots.forEach((s, i) => tl.fromTo(s, { opacity: 0, y: 500 }, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', immediateRender: false }, .6));
    const GL = [
      '<rect x="36" y="22" width="7" height="56" rx="3" fill="#fff"/><path d="M43 24L78 35L43 49Z" fill="#fff"/>',
      '<path d="M50 32C40 25 27 25 18 30L18 72C27 67 40 67 50 74Z" fill="#fff"/><path d="M50 32C60 25 73 25 82 30L82 72C73 67 60 67 50 74Z" fill="#fff" opacity=".85"/>',
      '<g transform="rotate(45 50 50)"><rect x="41" y="14" width="18" height="52" rx="3" fill="#fff"/><path d="M41 68L59 68L50 86Z" fill="#fff"/></g>',
      '<path d="M50 18C40 31 33 46 33 62L33 82L50 82Z" fill="#fff"/><path d="M50 18C60 31 67 46 67 62L67 82L50 82Z" fill="#fff" opacity=".85"/>'];
    const LB = ['성경미션', '성경통독', '성경필사', '365축복기도'];
    const cards = COL.map((c, i) => { const d = el('div', '', { position: 'absolute', left: 0, top: 0, width: CWm + 'px', height: CHm + 'px', borderRadius: '24px', background: '#26333f', opacity: 0, overflow: 'hidden' });
      const col = el('div', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', background: 'linear-gradient(145deg,' + c + ' 0%,' + c + 'cc 100%)', opacity: 0 }); d.appendChild(col);
      const inner = el('div', '', { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', opacity: .35 }, '<div style="position:absolute;left:50px;top:18px;width:64px;height:64px"><svg viewBox="0 0 100 100" width="64" height="64">' + GL[i] + '</svg></div><div style="position:absolute;left:0;width:100%;top:98px;text-align:center;font:800 ' + (i === 3 ? 23 : 27) + 'px ' + F + ';color:#fff">' + LB[i] + '</div>'); d.appendChild(inner);
      cam.appendChild(d); gsap.set(d, { x: CX + CC[i][0] - CWm / 2, y: PY + CC[i][1] - CHm / 2 }); return { d, col, inner, c }; });
    cards.forEach(({ d }) => tl.fromTo(d, { opacity: 0, y: '+=500' }, { opacity: 1, y: '-=500', duration: 1.1, ease: 'power3.out', immediateRender: false }, .6));
    const q = el('div', '', { position: 'absolute', left: 0, width: '1920px', top: '62px', textAlign: 'center', font: '900 100px ' + F, color: '#fff', opacity: 0, letterSpacing: '2px' }, '말씀 속 4가지 도전'); cam.appendChild(q);
    tl.fromTo(q, { opacity: 0, scale: .85 }, { opacity: 1, scale: 1, duration: .55, ease: 'power2.out', immediateRender: false }, 2.2); sfx(2.2, 'ding', .5);
    cards.forEach(({ d, col, inner, c }, i) => { const t = 2.2 + i * .3;
      tl.to(col, { opacity: 1, duration: .25 }, t); tl.to(inner, { opacity: 1, duration: .25 }, t); tl.to(d, { boxShadow: glow(c), duration: .25 }, t); sfx(t, 'pop', .6);
      for (let k = 0; k < 14; k++) grain(t + k * .02, CX + CC[i][0] + (R() - .5) * 120, PY + CC[i][1] - CHm / 2, c, { up: true, fall: 60, sx: 60, dur: .8 }); });
    tl.fromTo(cam, { scale: 1 }, { scale: 1.07, duration: 3.6, ease: 'sine.inOut', transformOrigin: '50% 58%' }, .5);   // 폰으로 천천히 다가감
    tl.to(cam, { scale: 1, duration: .6, ease: 'power2.out' }, 4.0);
    // 문구: 카드 변신과 같이 모래로 흩어짐
    tl.to(q, { opacity: 0, scale: 1.12, letterSpacing: '30px', filter: 'blur(8px)', duration: .75, ease: 'power2.in' }, 3.95);
    for (let k = 0; k < 90; k++) { const u = R(), x0 = CX + (u - .5) * 800, y0 = 112 + (R() - .5) * 70, i = k % 4, [lx, ly] = leafXY(i), t = 3.95 + R() * .45, dur = .8 + R() * .3, col = COL[Math.floor(u * 4)];
      const sz = 5 + R() * 7, g = el('div', '', { position: 'absolute', left: 0, top: 0, width: sz + 'px', height: sz + 'px', borderRadius: R() < .5 ? '50%' : '1px', background: R() < .45 ? SAND : col, opacity: 0, boxShadow: '0 0 6px ' + col }); cam.appendChild(g); gsap.set(g, { x: x0, y: y0 });
      tl.fromTo(g, { opacity: 0 }, { opacity: .95, duration: .1, immediateRender: false }, t); tl.to(g, { x: lx + (R() - .5) * 60, duration: dur, ease: 'power2.in' }, t); tl.to(g, { y: ly + (R() - .5) * 60, duration: dur, ease: 'power3.in' }, t); tl.to(g, { opacity: 0, duration: .2 }, t + dur - .1); }
    // 카드가 화면에서 튀어나와 클로버 자리로
    cards.forEach(({ d, c }, i) => { const [lx, ly] = leafXY(i), t = 3.95 + i * .05;
      tl.to(d, { scale: 1.22, duration: .3, ease: 'back.out(2.2)' }, t); sfx(t, 'pop', .7);
      for (let k = 0; k < 26; k++) grain(t + k * .01, CX + CC[i][0] + (R() - .5) * 150, PY + CC[i][1] + (R() - .5) * 120, c, { sx: 240, vx: CC[i][0] * .6, fall: 80, dur: .9, ease: 'power2.in' });   // 화면에서 튀어나올 때 모래가 폭죽처럼
      tl.to(d, { x: lx - CWm / 2, duration: .75, ease: 'power2.in' }, 4.3 + i * .04); tl.to(d, { y: ly - CHm / 2, duration: .75, ease: 'power3.in' }, 4.3 + i * .04); tl.to(d, { rotation: 360, scale: .8, duration: .75, ease: 'power2.in' }, 4.3 + i * .04);
      trailTo(4.3 + i * .04, CX + CC[i][0], PY + CC[i][1], lx, ly, c, 34, .75);
      tl.to(d, { opacity: 0, scale: 1.3, duration: .3, ease: 'power2.out' }, TB + .3); leafOn(tl, clv, i, TB + .3, .35, .85); });
    sfx(4.3, 'whoosh', .6);
    TB += .3;
    tl.to(phone, { y: '+=80', opacity: 0, duration: .8, ease: 'power2.in' }, 4.75); slots.forEach(s => tl.to(s, { y: '+=80', opacity: 0, duration: .8, ease: 'power2.in' }, 4.75));
  }
  if (mode === 'a') {   // a: 둥근 빛이 클로버 자리로
    const OUT = movers.OUT;
    movers.forEach((d, i) => { const [tx, ty] = leafXY(i), t = moveT + i * .04, sx = CX + OUT[i][0], sy = CY + OUT[i][1];
      tl.to(d, { x: tx - half, duration: .7, ease: 'power2.in' }, t); tl.to(d, { y: ty - half, duration: .7, ease: 'power3.in' }, t);
      trailTo(t, sx, sy, tx, ty, COL[i], 36, .7);
      tl.to(d, { scale: 2.2, opacity: 0, duration: .35, ease: 'power2.out' }, TB); leafOn(tl, clv, i, TB, .35, .85); });
    sfx(moveT, 'whoosh', .6);
  }
  tl.fromTo(clv.stem, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, TB + .2);
  flash(S, tl, TB, .26); sfx(TB, 'ding', .9);
  for (let k = 0; k < 70; k++) { const a = R() * Math.PI * 2, r = 20 + R() * 160, i = k % 4, [lx, ly] = leafXY(i); grain(TB + R() * .12, lx + Math.cos(a) * r * .3, ly + Math.sin(a) * r * .3, COL[i], { sx: 260, vx: Math.cos(a) * 80, fall: 90, dur: 1.0, ease: 'power2.in' }); }
  const ln = txLine(S, 960, 674, 900); gsap.set(ln, { opacity: 0 });
  tl.fromTo(ln, { opacity: 0, scaleX: .5 }, { opacity: 1, scaleX: 1, duration: .35, immediateRender: false }, TT - .4); txUnfold(tl, title, TT); tl.to(ln, { opacity: 0, scaleX: 1.08, duration: .2 }, TT + .05); sfx(TT, 'whoosh', .6);
  const nm = el('div', '', { position: 'absolute', left: 0, width: '1830px', top: '948px', textAlign: 'right', font: '700 44px ' + F, color: 'rgba(255,255,255,.85)', letterSpacing: '3px', opacity: 0 }, '잠실새내교회'); cam.appendChild(nm);
  tl.fromTo(nm, { opacity: 0 }, { opacity: 1, duration: 1.4, ease: 'sine.inOut', immediateRender: false }, TT - .3);
  const t0 = end(tl, S, T, [title], clv.root);
  tl.to(nm, { opacity: 0, duration: .4 }, t0);
};
BUILDERS.c00_d = N2X('d'); BUILDERS.c00_a = N2X('a'); BUILDERS.c00_b = N2X('b'); BUILDERS.c00_c = N2X('c');

// 9단계 새 시안 「흰 점 → 수평 4점 → 클로버」(2026-12-14 사용자): 가운데 흰 점은 그대로 두고, 그 점에서 수평선을 따라 4개의 색 점이 양옆으로 갈라져 나옴 →
// 네 점이 각 잎 자리로 날아가 잎으로 변신해 클로버가 됨(가운데 흰 점은 클로버 한가운데) → 그 아래 「도전!!! 성경말씀」(접히는 가로선으로 펼침) → 교회 이름 오른쪽 아래 (8.4초)
BUILDERS.c00_e = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), { F, CX, CY, COL, leafXY, mkTitle, mkClover, flash, end } = OP9, R = opRng(77);
  const clv = mkClover(cam), title = mkTitle(cam);
  const glow = c => '0 0 22px ' + c + ',0 0 60px ' + c, SAND = '#ecdcb0';
  const grain = (t, x, y, col, o) => {
    o = o || {}; const sz = 5 + R() * 6, g = el('div', '', { position: 'absolute', left: 0, top: 0, width: sz + 'px', height: sz + 'px', borderRadius: R() < .5 ? '50%' : '1px', background: R() < .4 ? SAND : col, opacity: 0, boxShadow: '0 0 6px ' + col }); cam.appendChild(g); gsap.set(g, { x: x - sz / 2, y: y - sz / 2 });
    const d = (o.dur || .9) + R() * .5;
    tl.fromTo(g, { opacity: 0 }, { opacity: .85, duration: .12, immediateRender: false }, t);
    tl.to(g, { x: '+=' + ((R() - .5) * (o.sx || 40) + (o.vx || 0)), duration: d, ease: 'power1.out' }, t); tl.to(g, { y: '+=' + ((o.fall || 50) + R() * (o.fall || 50)), duration: d, ease: o.ease || 'power1.in' }, t);
    tl.to(g, { opacity: 0, duration: d * .6 }, t + d * .4);
  };
  // 1) 가운데 흰 점: 나타나 두 번 두근
  const HD = 36, hd = el('div', '', { position: 'absolute', left: (CX - HD / 2) + 'px', top: (CY - HD / 2) + 'px', width: HD + 'px', height: HD + 'px', borderRadius: '50%', background: '#fff', boxShadow: glow('#fff'), opacity: 0, zIndex: 5 }); cam.appendChild(hd);
  tl.fromTo(hd, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .5, immediateRender: false }, .6);
  [1.1, 1.5].forEach(t => { tl.to(hd, { scale: 1.6, duration: .1, ease: 'power2.out' }, t); tl.to(hd, { scale: 1, duration: .25, ease: 'power2.in' }, t + .1); sfx(t, 'stamp', .55); });
  // 2) 수평선을 따라 4점이 양옆으로 갈라짐(가운데 점은 그대로)
  const TS = 1.9, XS = [-420, -210, 210, 420], LEAF = [0, 2, 3, 1];   // 왼쪽부터: 분홍(왼위) · 주황(왼아래) · 파랑(오른아래) · 초록(오른위)
  const hl = el('div', '', { position: 'absolute', left: (CX - 470) + 'px', top: (CY - 1.5) + 'px', width: '940px', height: '3px', borderRadius: '2px', background: 'linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.55) 20%,rgba(255,255,255,.55) 80%,rgba(255,255,255,0))', opacity: 0, zIndex: 1 }); cam.appendChild(hl);
  tl.fromTo(hl, { opacity: 0, scaleX: 0 }, { opacity: 1, scaleX: 1, duration: .55, ease: 'power3.out', immediateRender: false }, TS);
  tl.to(hl, { opacity: 0, duration: .5 }, 3.1);
  tl.to(hd, { scale: 1.5, duration: .1 }, TS - .05); tl.to(hd, { scale: 1, duration: .3, ease: 'power2.out' }, TS + .05);
  const dots = LEAF.map(li => { const c = COL[li], d = el('div', '', { position: 'absolute', left: 0, top: 0, width: '44px', height: '44px', borderRadius: '50%', background: c, boxShadow: glow(c), opacity: 0, zIndex: 4 }); cam.appendChild(d); gsap.set(d, { x: CX - 22, y: CY - 22, scale: .4 }); return d; });
  dots.forEach((d, k) => {
    const t = TS + (Math.abs(XS[k]) > 300 ? .0 : .08), c = COL[LEAF[k]];
    tl.to(d, { opacity: 1, scale: 1, duration: .15 }, t);
    tl.to(d, { x: CX + XS[k] - 22, duration: .6, ease: 'back.out(1.6)' }, t);
    for (let j = 0; j < 10; j++) { const p = (j + 1) / 10; grain(t + .03 + j * .045, CX + XS[k] * (1 - Math.pow(1 - p, 3)), CY, c, { fall: 30, sx: 20 }); }
    tl.to(d, { y: CY - 22 - 14, duration: .25, ease: 'sine.out' }, 2.6 + k * .08); tl.to(d, { y: CY - 22, duration: .25, ease: 'sine.in' }, 2.85 + k * .08);   // 왼쪽부터 물결처럼 한 번씩 뜀
  });
  sfx(TS, 'whoosh', .6); [0, 1, 2, 3].forEach(k => sfx(TS + .1 + k * .06, 'pop', .45));
  tl.to(hd, { y: -14, duration: .3, ease: 'sine.out' }, 2.68); tl.to(hd, { y: 0, duration: .3, ease: 'sine.in' }, 2.98);
  // 3) 네 점이 잎 자리로 날아가 잎으로 변신(제자리에서 돌며 커짐), 흰 점은 클로버 한가운데
  const TM = 3.4, TB = 4.05;
  dots.forEach((d, k) => {
    const li = LEAF[k], [tx, ty] = leafXY(li), sx = CX + XS[k];
    tl.to(d, { x: tx - 22, duration: .65, ease: 'power2.inOut' }, TM); tl.to(d, { y: ty - 22, duration: .65, ease: 'back.in(1.4)' }, TM);
    for (let j = 0; j < 14; j++) { const p = (j + 1) / 14; grain(TM + .05 + j * .042, sx + (tx - sx) * p, CY + (ty - CY) * p * p, COL[li], { fall: 30, dur: .7 }); }
    tl.to(d, { scale: .5, opacity: 0, duration: .25, ease: 'power2.in' }, TB);
    const lf = clv.leaves[li], o = LC9[li];
    tl.fromTo(lf, { opacity: 0, scale: .12, rotation: li % 3 ? 70 : -70, svgOrigin: o }, { opacity: 1, scale: 1, rotation: 0, svgOrigin: o, duration: .75, ease: 'back.out(1.7)', immediateRender: false }, TB);
  });
  sfx(TM, 'whoosh', .6);
  tl.to(hd, { scale: 1.8, duration: .12, ease: 'power2.out' }, TB); tl.to(hd, { scale: .5, opacity: 0, duration: .55, ease: 'power2.in' }, TB + .12);
  tl.fromTo(clv.stem, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, TB + .3);
  flash(S, tl, TB, .14); sfx(TB, 'ding', .9);
  for (let k = 0; k < 56; k++) { const a = R() * Math.PI * 2, r = 20 + R() * 150, i = k % 4, [lx, ly] = leafXY(i); grain(TB + R() * .12, lx + Math.cos(a) * r * .3, ly + Math.sin(a) * r * .3, COL[i], { sx: 240, vx: Math.cos(a) * 70, fall: 80, dur: 1.0, ease: 'power2.in' }); }
  // 4) 클로버 아래 제목: 접히는 가로선에서 펼침
  const TT = 5.15, ln = txLine(S, 960, 674, 900); gsap.set(ln, { opacity: 0 });
  tl.fromTo(ln, { opacity: 0, scaleX: .5 }, { opacity: 1, scaleX: 1, duration: .35, immediateRender: false }, TT - .4); txUnfold(tl, title, TT); tl.to(ln, { opacity: 0, scaleX: 1.08, duration: .2 }, TT + .05); sfx(TT, 'whoosh', .6);
  const nm = el('div', '', { position: 'absolute', left: 0, width: '1830px', top: '948px', textAlign: 'right', font: '700 44px ' + F, color: 'rgba(255,255,255,.85)', letterSpacing: '3px', opacity: 0 }, '잠실새내교회'); cam.appendChild(nm);
  tl.fromTo(nm, { opacity: 0 }, { opacity: 1, duration: 1.4, ease: 'sine.inOut', immediateRender: false }, TT - .2);
  const t0 = end(tl, S, T, [title], clv.root);
  tl.to(nm, { opacity: 0, duration: .4 }, t0);
};
const LC9 = ['34.2 34.2', '65.8 34.2', '34.2 65.8', '65.8 65.8'];   // 잎 가운데(클로버 그림 좌표) — 잎이 제자리에서 커지게

// 9단계 시안 c00_e 변형(2026-12-14 사용자): 네 점이 그대로 잎이 되지 않고, 모래로 흩어졌다가 다시 모여 네잎 클로버로 변신 (9.1초)
BUILDERS.c00_f = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), { F, CX, CY, COL, leafXY, mkTitle, mkClover, flash, end } = OP9, R = opRng(77);
  const clv = mkClover(cam), title = mkTitle(cam);
  const glow = c => '0 0 22px ' + c + ',0 0 60px ' + c, SAND = '#ecdcb0';
  const grain = (t, x, y, col, o) => {
    o = o || {}; const sz = 5 + R() * 6, g = el('div', '', { position: 'absolute', left: 0, top: 0, width: sz + 'px', height: sz + 'px', borderRadius: R() < .5 ? '50%' : '1px', background: R() < .4 ? SAND : col, opacity: 0, boxShadow: '0 0 6px ' + col }); cam.appendChild(g); gsap.set(g, { x: x - sz / 2, y: y - sz / 2 });
    const d = (o.dur || .9) + R() * .5;
    tl.fromTo(g, { opacity: 0 }, { opacity: .85, duration: .12, immediateRender: false }, t);
    tl.to(g, { x: '+=' + ((R() - .5) * (o.sx || 40) + (o.vx || 0)), duration: d, ease: 'power1.out' }, t); tl.to(g, { y: '+=' + ((o.fall || 50) + R() * (o.fall || 50)), duration: d, ease: o.ease || 'power1.in' }, t);
    tl.to(g, { opacity: 0, duration: d * .6 }, t + d * .4);
  };
  // 1) 가운데 흰 점: 나타나 두 번 두근
  const HD = 36, hd = el('div', '', { position: 'absolute', left: (CX - HD / 2) + 'px', top: (CY - HD / 2) + 'px', width: HD + 'px', height: HD + 'px', borderRadius: '50%', background: '#fff', boxShadow: glow('#fff'), opacity: 0, zIndex: 5 }); cam.appendChild(hd);
  tl.fromTo(hd, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .5, immediateRender: false }, .6);
  [1.1, 1.5].forEach(t => { tl.to(hd, { scale: 1.6, duration: .1, ease: 'power2.out' }, t); tl.to(hd, { scale: 1, duration: .25, ease: 'power2.in' }, t + .1); sfx(t, 'stamp', .55); });
  // 2) 수평선을 따라 4점이 양옆으로 갈라짐(가운데 점은 그대로)
  const TS = 1.9, XS = [-420, -210, 210, 420], LEAF = [0, 2, 3, 1];   // 왼쪽부터: 분홍(왼위) · 주황(왼아래) · 파랑(오른아래) · 초록(오른위)
  const hl = el('div', '', { position: 'absolute', left: (CX - 470) + 'px', top: (CY - 1.5) + 'px', width: '940px', height: '3px', borderRadius: '2px', background: 'linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.55) 20%,rgba(255,255,255,.55) 80%,rgba(255,255,255,0))', opacity: 0, zIndex: 1 }); cam.appendChild(hl);
  tl.fromTo(hl, { opacity: 0, scaleX: 0 }, { opacity: 1, scaleX: 1, duration: .55, ease: 'power3.out', immediateRender: false }, TS);
  tl.to(hl, { opacity: 0, duration: .5 }, 3.1);
  tl.to(hd, { scale: 1.5, duration: .1 }, TS - .05); tl.to(hd, { scale: 1, duration: .3, ease: 'power2.out' }, TS + .05);
  const dots = LEAF.map(li => { const c = COL[li], d = el('div', '', { position: 'absolute', left: 0, top: 0, width: '44px', height: '44px', borderRadius: '50%', background: c, boxShadow: glow(c), opacity: 0, zIndex: 4 }); cam.appendChild(d); gsap.set(d, { x: CX - 22, y: CY - 22, scale: .4 }); return d; });
  dots.forEach((d, k) => {
    const t = TS + (Math.abs(XS[k]) > 300 ? .0 : .08), c = COL[LEAF[k]];
    tl.to(d, { opacity: 1, scale: 1, duration: .15 }, t);
    tl.to(d, { x: CX + XS[k] - 22, duration: .6, ease: 'back.out(1.6)' }, t);
    for (let j = 0; j < 10; j++) { const p = (j + 1) / 10; grain(t + .03 + j * .045, CX + XS[k] * (1 - Math.pow(1 - p, 3)), CY, c, { fall: 30, sx: 20 }); }
    tl.to(d, { y: CY - 22 - 14, duration: .25, ease: 'sine.out' }, 2.6 + k * .08); tl.to(d, { y: CY - 22, duration: .25, ease: 'sine.in' }, 2.85 + k * .08);   // 왼쪽부터 물결처럼 한 번씩 뜀
  });
  sfx(TS, 'whoosh', .6); [0, 1, 2, 3].forEach(k => sfx(TS + .1 + k * .06, 'pop', .45));
  tl.to(hd, { y: -14, duration: .3, ease: 'sine.out' }, 2.68); tl.to(hd, { y: 0, duration: .3, ease: 'sine.in' }, 2.98);
  // 3) 네 점이 모래로 흩어졌다가(3.4~4.0) 각 잎 자리로 모래가 모여들어(4.1~4.75) 네잎 클로버로 변신, 흰 점은 클로버 한가운데
  const TM = 3.4, TG = 4.1, TB = 4.75;
  dots.forEach((d, k) => {
    const li = LEAF[k], c = COL[li], [tx, ty] = leafXY(li), sx = CX + XS[k];
    tl.to(d, { scale: 1.5, duration: .1, ease: 'power2.out' }, TM - .1); tl.to(d, { scale: .2, opacity: 0, duration: .18, ease: 'power2.in' }, TM);
    for (let j = 0; j < 46; j++) {
      const sz = 5 + R() * 6, g = el('div', '', { position: 'absolute', left: 0, top: 0, width: sz + 'px', height: sz + 'px', borderRadius: R() < .5 ? '50%' : '1px', background: R() < .35 ? SAND : c, boxShadow: '0 0 6px ' + c, opacity: 0, zIndex: 3 }); cam.appendChild(g);
      const a = R() * Math.PI * 2, r = 50 + R() * 120, mx = sx + Math.cos(a) * r, my = CY + Math.sin(a) * r * .6 + 40 + R() * 60;   // 흩어져 살짝 흘러내린 자리
      const ga = R() * Math.PI * 2, gr = Math.sqrt(R()) * 62, ex = tx + Math.cos(ga) * gr, ey = ty + Math.sin(ga) * gr;   // 잎 자리 안의 한 점
      gsap.set(g, { x: sx - sz / 2, y: CY - sz / 2 });
      tl.fromTo(g, { opacity: 0 }, { opacity: .9, duration: .08, immediateRender: false }, TM);
      tl.to(g, { x: mx - sz / 2, y: my - sz / 2, duration: .6, ease: 'power2.out' }, TM);
      tl.to(g, { x: ex - sz / 2, y: ey - sz / 2, duration: .6 + R() * .05, ease: 'power3.inOut' }, TG + R() * .05);
      tl.to(g, { opacity: 0, duration: .25 }, TB);
    }
    const lf = clv.leaves[li], o = LC9[li];
    tl.fromTo(lf, { opacity: 0, scale: .55, svgOrigin: o }, { opacity: 1, scale: 1, svgOrigin: o, duration: .55, ease: 'back.out(1.8)', immediateRender: false }, TB - .05);
  });
  sfx(TM, 'whoosh', .7); sfx(TG, 'whoosh', .6);
  tl.to(hd, { scale: 1.8, duration: .12, ease: 'power2.out' }, TB); tl.to(hd, { scale: .5, opacity: 0, duration: .55, ease: 'power2.in' }, TB + .12);
  tl.fromTo(clv.stem, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, TB + .3);
  flash(S, tl, TB, .14); sfx(TB, 'ding', .9);
  for (let k = 0; k < 30; k++) { const a = R() * Math.PI * 2, r = 20 + R() * 150, i = k % 4, [lx, ly] = leafXY(i); grain(TB + R() * .12, lx + Math.cos(a) * r * .3, ly + Math.sin(a) * r * .3, COL[i], { sx: 240, vx: Math.cos(a) * 70, fall: 80, dur: 1.0, ease: 'power2.in' }); }
  // 4) 클로버 아래 제목: 접히는 가로선에서 펼침
  const TT = 5.85, ln = txLine(S, 960, 674, 900); gsap.set(ln, { opacity: 0 });
  tl.fromTo(ln, { opacity: 0, scaleX: .5 }, { opacity: 1, scaleX: 1, duration: .35, immediateRender: false }, TT - .4); txUnfold(tl, title, TT); tl.to(ln, { opacity: 0, scaleX: 1.08, duration: .2 }, TT + .05); sfx(TT, 'whoosh', .6);
  const nm = el('div', '', { position: 'absolute', left: 0, width: '1830px', top: '948px', textAlign: 'right', font: '700 44px ' + F, color: 'rgba(255,255,255,.85)', letterSpacing: '3px', opacity: 0 }, '잠실새내교회'); cam.appendChild(nm);
  tl.fromTo(nm, { opacity: 0 }, { opacity: 1, duration: 1.4, ease: 'sine.inOut', immediateRender: false }, TT - .2);
  const t0 = end(tl, S, T, [title], clv.root);
  tl.to(nm, { opacity: 0, duration: .4 }, t0);
};

// 9단계 시안 c00_f 부드럽게(2026-12-14 사용자 「물 흘러가듯 · 딱딱 · 휙휙 없이」): 같은 흐름, 튕김(back)·섬광·급한 크기 변화를 빼고
// 느린 sine 움직임, 단계 사이 숨 고르기, 흩어짐 → 모임 → 잎이 서서히 겹쳐 나타남 (10.1초)
BUILDERS.c00_g = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), { F, CX, CY, COL, leafXY, mkTitle, mkClover } = OP9, R = opRng(91);
  const clv = mkClover(cam), title = mkTitle(cam);
  const glow = c => '0 0 22px ' + c + ',0 0 60px ' + c, SAND = '#ecdcb0';
  // 1) 가운데 흰 점: 천천히 떠올라 부드럽게 두 번 숨쉼
  const HD = 36, hd = el('div', '', { position: 'absolute', left: (CX - HD / 2) + 'px', top: (CY - HD / 2) + 'px', width: HD + 'px', height: HD + 'px', borderRadius: '50%', background: '#fff', boxShadow: glow('#fff'), opacity: 0, zIndex: 5 }); cam.appendChild(hd);
  tl.fromTo(hd, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .6, ease: 'sine.out', immediateRender: false }, .4);
  [1.0, 1.55].forEach(t => { tl.to(hd, { scale: 1.3, duration: .18, ease: 'sine.out' }, t); tl.to(hd, { scale: 1, duration: .32, ease: 'sine.inOut' }, t + .18); sfx(t, 'stamp', .65); });
  // 2) 수평선을 따라 4점이 천천히 미끄러지듯 갈라짐(가운데 점은 그대로)
  const TS = 2.0, XS = [-420, -210, 210, 420], LEAF = [0, 2, 3, 1];
  const hl = el('div', '', { position: 'absolute', left: (CX - 470) + 'px', top: (CY - 1.5) + 'px', width: '940px', height: '3px', borderRadius: '2px', background: 'linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.5) 20%,rgba(255,255,255,.5) 80%,rgba(255,255,255,0))', opacity: 0, zIndex: 1 }); cam.appendChild(hl);
  tl.fromTo(hl, { opacity: 0, scaleX: 0 }, { opacity: 1, scaleX: 1, duration: 1.25, ease: 'sine.inOut', immediateRender: false }, TS);
  tl.to(hl, { opacity: 0, duration: .9, ease: 'sine.inOut' }, 3.4);
  const dots = LEAF.map(li => { const c = COL[li], d = el('div', '', { position: 'absolute', left: 0, top: 0, width: '44px', height: '44px', borderRadius: '50%', background: c, boxShadow: glow(c), opacity: 0, zIndex: 4 }); cam.appendChild(d); gsap.set(d, { x: CX - 22, y: CY - 22, scale: .3 }); return d; });
  dots.forEach((d, k) => {
    tl.to(d, { opacity: 1, scale: 1, duration: .5, ease: 'sine.out' }, TS);
    tl.to(d, { x: CX + XS[k] - 22, duration: Math.abs(XS[k]) > 300 ? 1.25 : 1.05, ease: 'sine.inOut' }, TS);
    tl.to(d, { y: CY - 22 - 10, duration: .5, ease: 'sine.inOut' }, 2.75 + k * .1); tl.to(d, { y: CY - 22, duration: .5, ease: 'sine.inOut' }, 3.25 + k * .1);   // 물결처럼 살며시 출렁
  });
  sfx(TS, 'whoosh', .7);
  tl.to(hd, { y: -8, duration: .5, ease: 'sine.inOut' }, 2.9); tl.to(hd, { y: 0, duration: .5, ease: 'sine.inOut' }, 3.4);
  // 3) 네 점이 모래로 스르르 풀려 흩날림 → 잎 자리로 천천히 모여듦 → 잎이 모래 속에서 서서히 떠오름
  const TM = 3.8, TG = 4.75, TB = 5.45;
  dots.forEach((d, k) => {
    const li = LEAF[k], c = COL[li], [tx, ty] = leafXY(li), sx = CX + XS[k];
    tl.to(d, { opacity: 0, scale: .6, duration: .6, ease: 'sine.inOut' }, TM);
    for (let j = 0; j < 46; j++) {
      const sz = 5 + R() * 6, g = el('div', '', { position: 'absolute', left: 0, top: 0, width: sz + 'px', height: sz + 'px', borderRadius: R() < .5 ? '50%' : '1px', background: R() < .35 ? SAND : c, boxShadow: '0 0 6px ' + c, opacity: 0, zIndex: 3 }); cam.appendChild(g);
      const a = R() * Math.PI * 2, r = 30 + R() * 90, mx = sx + Math.cos(a) * r, my = CY + Math.sin(a) * r * .5 + 20 + R() * 40;
      const ga = R() * Math.PI * 2, gr = Math.sqrt(R()) * 62, ex = tx + Math.cos(ga) * gr, ey = ty + Math.sin(ga) * gr;
      const s0 = TM + R() * .25;
      gsap.set(g, { x: sx - sz / 2 + (R() - .5) * 14, y: CY - sz / 2 + (R() - .5) * 14 });
      tl.fromTo(g, { opacity: 0 }, { opacity: .9, duration: .35, ease: 'sine.out', immediateRender: false }, s0);
      tl.to(g, { x: mx - sz / 2, y: my - sz / 2, duration: TG - s0, ease: 'sine.out' }, s0);
      tl.to(g, { x: ex - sz / 2, y: ey - sz / 2, duration: 1.0 + R() * .15, ease: 'sine.inOut' }, TG);
      tl.to(g, { opacity: 0, duration: .55, ease: 'sine.in' }, TB + .35 + R() * .1);
    }
    const lf = clv.leaves[li], o = LC9[li];
    tl.fromTo(lf, { opacity: 0, scale: .85, svgOrigin: o }, { opacity: 1, scale: 1, svgOrigin: o, duration: .9, ease: 'sine.out', immediateRender: false }, TB);
  });
  sfx(TM, 'whoosh', .65); sfx(TG, 'whoosh', .6); sfx(TB + .4, 'ding', .9);
  tl.to(hd, { opacity: 0, scale: .6, duration: .8, ease: 'sine.inOut' }, TB + .1);
  tl.fromTo(clv.stem, { opacity: 0 }, { opacity: 1, duration: .7, ease: 'sine.out', immediateRender: false }, TB + .5);
  // 4) 클로버 아래 제목: 접히는 가로선에서 펼침(기본 이음)
  const TT = 6.6, ln = txLine(S, 960, 674, 900); gsap.set(ln, { opacity: 0 });
  tl.fromTo(ln, { opacity: 0, scaleX: .3 }, { opacity: 1, scaleX: 1, duration: .5, ease: 'sine.out', immediateRender: false }, TT - .55); txUnfold(tl, title, TT); tl.to(ln, { opacity: 0, scaleX: 1.06, duration: .3, ease: 'sine.out' }, TT + .05); sfx(TT, 'whoosh', .7);
  const nm = el('div', '', { position: 'absolute', left: 0, width: '1830px', top: '948px', textAlign: 'right', font: '700 44px ' + F, color: 'rgba(255,255,255,.85)', letterSpacing: '3px', opacity: 0 }, '잠실새내교회'); cam.appendChild(nm);
  tl.fromTo(nm, { opacity: 0 }, { opacity: 1, duration: 1.4, ease: 'sine.inOut', immediateRender: false }, TT + .1);
  // 5) 부드러운 끝(1.7초): 글자 스르르 → 클로버가 천천히 작아짐 → 그 자리에서 빛 점이 이어 나와 첫 인사 얼굴 자리(500,540)로 흘러감
  const t0 = T.total - 1.7, dot = txDot(S, CX, CY);
  tl.to([title, nm], { opacity: 0, y: -16, duration: .7, ease: 'sine.inOut' }, t0);
  tl.to(clv.root, { scale: .05, opacity: 0, duration: .9, ease: 'sine.inOut', transformOrigin: '50% 50%' }, t0 + .2);
  tl.fromTo(dot, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .4, ease: 'sine.out', immediateRender: false }, t0 + .75);
  tl.to(dot, { x: 500 - CX, y: 540 - CY, duration: .65, ease: 'sine.inOut' }, t0 + 1.0);
};

// 12-14 사용자 채택(1막 첫 화면, 되돌릴 때는 c00_g): c00_g 에 네 점 위 프로그램 이름을 더하고 뒤를 1초 미룸 (11.6초)
BUILDERS.c00_h = (tl, T) => {
  const S = $('#stage'), cam = cineBase(S), { F, CX, CY, COL, leafXY, mkTitle, mkClover } = OP9, R = opRng(91);
  const clv = mkClover(cam), title = mkTitle(cam);
  const glow = c => '0 0 22px ' + c + ',0 0 60px ' + c, SAND = '#ecdcb0';
  // 1) 가운데 흰 점: 천천히 떠올라 부드럽게 두 번 숨쉼
  const HD = 36, hd = el('div', '', { position: 'absolute', left: (CX - HD / 2) + 'px', top: (CY - HD / 2) + 'px', width: HD + 'px', height: HD + 'px', borderRadius: '50%', background: '#fff', boxShadow: glow('#fff'), opacity: 0, zIndex: 5 }); cam.appendChild(hd);
  tl.fromTo(hd, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .6, ease: 'sine.out', immediateRender: false }, .4);
  [1.0, 1.55].forEach(t => { tl.to(hd, { scale: 1.3, duration: .18, ease: 'sine.out' }, t); tl.to(hd, { scale: 1, duration: .32, ease: 'sine.inOut' }, t + .18); sfx(t, 'stamp', .65); });
  // 2) 수평선을 따라 4점이 천천히 미끄러지듯 갈라짐(가운데 점은 그대로)
  const TS = 2.0, XS = [-420, -210, 210, 420], LEAF = [0, 2, 3, 1];
  const hl = el('div', '', { position: 'absolute', left: (CX - 470) + 'px', top: (CY - 1.5) + 'px', width: '940px', height: '3px', borderRadius: '2px', background: 'linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.5) 20%,rgba(255,255,255,.5) 80%,rgba(255,255,255,0))', opacity: 0, zIndex: 1 }); cam.appendChild(hl);
  tl.fromTo(hl, { opacity: 0, scaleX: 0 }, { opacity: 1, scaleX: 1, duration: 1.25, ease: 'sine.inOut', immediateRender: false }, TS);
  tl.to(hl, { opacity: 0, duration: .9, ease: 'sine.inOut' }, 4.4);
  const dots = LEAF.map(li => { const c = COL[li], d = el('div', '', { position: 'absolute', left: 0, top: 0, width: '44px', height: '44px', borderRadius: '50%', background: c, boxShadow: glow(c), opacity: 0, zIndex: 4 }); cam.appendChild(d); gsap.set(d, { x: CX - 22, y: CY - 22, scale: .3 }); return d; });
  dots.forEach((d, k) => {
    tl.to(d, { opacity: 1, scale: 1, duration: .5, ease: 'sine.out' }, TS);
    tl.to(d, { x: CX + XS[k] - 22, duration: Math.abs(XS[k]) > 300 ? 1.25 : 1.05, ease: 'sine.inOut' }, TS);
    tl.to(d, { y: CY - 22 - 10, duration: .5, ease: 'sine.inOut' }, 2.75 + k * .1); tl.to(d, { y: CY - 22, duration: .5, ease: 'sine.inOut' }, 3.25 + k * .1);   // 물결처럼 살며시 출렁
  });
  sfx(TS, 'whoosh', .7);
  tl.to(hd, { y: -8, duration: .5, ease: 'sine.inOut' }, 2.9); tl.to(hd, { y: 0, duration: .5, ease: 'sine.inOut' }, 3.4);
  // 시험(12-14 사용자): 네 점 위에 프로그램 이름 「미션 · 통독 · 필사 · 365」가 살며시 떠오름 → 흩어지기 전에 사라짐
  ['미션', '통독', '필사', '365'].forEach((w, k) => {
    const lb = el('div', '', { position: 'absolute', left: (CX + XS[k] - 150) + 'px', width: '300px', top: (CY - 96) + 'px', textAlign: 'center', font: '800 46px ' + F, color: 'rgba(255,255,255,.92)', letterSpacing: '1px', opacity: 0 }, w); cam.appendChild(lb);
    tl.fromTo(lb, { opacity: 0 }, { opacity: 1, duration: .6, ease: 'sine.out', immediateRender: false }, 2.9 + k * .1);   // 넷 다 보임 3.8~4.4
    tl.to(lb, { y: -10, duration: .5, ease: 'sine.inOut' }, 2.75 + k * .1); tl.to(lb, { y: 0, duration: .5, ease: 'sine.inOut' }, 3.25 + k * .1);   // 점과 같은 박자로 함께 출렁
    tl.to(lb, { opacity: 0, y: -10, duration: .45, ease: 'sine.inOut' }, 4.4);
  });
  // 3) 네 점이 모래로 스르르 풀려 흩날림 → 잎 자리로 천천히 모여듦 → 잎이 모래 속에서 서서히 떠오름
  const TM = 4.8, TG = 5.75, TB = 6.45;
  dots.forEach((d, k) => {
    const li = LEAF[k], c = COL[li], [tx, ty] = leafXY(li), sx = CX + XS[k];
    tl.to(d, { opacity: 0, scale: .6, duration: .6, ease: 'sine.inOut' }, TM);
    for (let j = 0; j < 46; j++) {
      const sz = 5 + R() * 6, g = el('div', '', { position: 'absolute', left: 0, top: 0, width: sz + 'px', height: sz + 'px', borderRadius: R() < .5 ? '50%' : '1px', background: R() < .35 ? SAND : c, boxShadow: '0 0 6px ' + c, opacity: 0, zIndex: 3 }); cam.appendChild(g);
      const a = R() * Math.PI * 2, r = 30 + R() * 90, mx = sx + Math.cos(a) * r, my = CY + Math.sin(a) * r * .5 + 20 + R() * 40;
      const ga = R() * Math.PI * 2, gr = Math.sqrt(R()) * 62, ex = tx + Math.cos(ga) * gr, ey = ty + Math.sin(ga) * gr;
      const s0 = TM + R() * .25;
      gsap.set(g, { x: sx - sz / 2 + (R() - .5) * 14, y: CY - sz / 2 + (R() - .5) * 14 });
      tl.fromTo(g, { opacity: 0 }, { opacity: .9, duration: .35, ease: 'sine.out', immediateRender: false }, s0);
      tl.to(g, { x: mx - sz / 2, y: my - sz / 2, duration: TG - s0, ease: 'sine.out' }, s0);
      tl.to(g, { x: ex - sz / 2, y: ey - sz / 2, duration: 1.0 + R() * .15, ease: 'sine.inOut' }, TG);
      tl.to(g, { opacity: 0, duration: .55, ease: 'sine.in' }, TB + .35 + R() * .1);
    }
    const lf = clv.leaves[li], o = LC9[li];
    tl.fromTo(lf, { opacity: 0, scale: .85, svgOrigin: o }, { opacity: 1, scale: 1, svgOrigin: o, duration: .9, ease: 'sine.out', immediateRender: false }, TB);
  });
  sfx(TM, 'whoosh', .65); sfx(TG, 'whoosh', .6); sfx(TB + .4, 'ding', .9);
  tl.to(hd, { opacity: 0, scale: .6, duration: .8, ease: 'sine.inOut' }, TB + .1);
  tl.fromTo(clv.stem, { opacity: 0 }, { opacity: 1, duration: .7, ease: 'sine.out', immediateRender: false }, TB + .5);
  // 4) 클로버 아래 제목: 접히는 가로선에서 펼침(기본 이음)
  const TT = 7.6, ln = txLine(S, 960, 674, 900); gsap.set(ln, { opacity: 0 });
  tl.fromTo(ln, { opacity: 0, scaleX: .3 }, { opacity: 1, scaleX: 1, duration: .5, ease: 'sine.out', immediateRender: false }, TT - .55); txUnfold(tl, title, TT); tl.to(ln, { opacity: 0, scaleX: 1.06, duration: .3, ease: 'sine.out' }, TT + .05); sfx(TT, 'whoosh', .7);
  const nm = el('div', '', { position: 'absolute', left: 0, width: '1896px', top: '948px', textAlign: 'right', font: '700 44px ' + F, color: 'rgba(255,255,255,.85)', letterSpacing: '3px', opacity: 0 }, '잠실새내교회'); cam.appendChild(nm);
  if (/[?&]cn=1/.test(location.search)) Object.assign(nm.style, { width: 'auto', left: '', right: '24px', top: '', bottom: '26px', font: '600 22px Pretendard, sans-serif', color: 'rgba(255,255,255,.5)', letterSpacing: '1px', whiteSpace: 'nowrap' });   // v7
  tl.fromTo(nm, { opacity: 0 }, { opacity: 1, duration: 1.4, ease: 'sine.inOut', immediateRender: false }, TT + .1);
  // 5) 부드러운 끝(1.7초): 글자 스르르 → 클로버가 천천히 작아짐 → 그 자리에서 빛 점이 이어 나와 첫 인사 얼굴 자리(500,540)로 흘러감
  const t0 = T.total - 1.7, dot = txDot(S, CX, CY);
  tl.to([title, nm], { opacity: 0, y: -16, duration: .7, ease: 'sine.inOut' }, t0);
  tl.to(clv.root, { scale: .05, opacity: 0, duration: .9, ease: 'sine.inOut', transformOrigin: '50% 50%' }, t0 + .2);
  tl.fromTo(dot, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .4, ease: 'sine.out', immediateRender: false }, t0 + .75);
  tl.to(dot, { x: 500 - CX, y: 540 - CY, duration: .65, ease: 'sine.inOut' }, t0 + 1.0);
};

// 9단계(2026-12-14 사용자 확정): 1막 첫 화면 = c00_h(흰 점 → 수평 4점 + 미션 · 통독 · 필사 · 365 → 모래 → 클로버 → 제목, 11.6초, 효과음은 sfx_opening.py DH)
BUILDERS.c00_intro = BUILDERS.c00_h;

// v5: U1 에서 가져온 장면도 앞뒤와 같게, 오른쪽 위 작은 단계 제목을 숨김. &v10=1
if (/[?&]v10=1/.test(location.search) && /^(c0[234]q|c18k_\d|c19k_4)$/.test(window.SCENE)) { const st = document.createElement('style'); st.textContent = '#stage div[style*="top: 64px"][style*="right: 6"], #ov div[style*="top: 64px"][style*="right: 6"]{display:none!important}'; document.head.appendChild(st); }

// 시안(&mo=1): 왼쪽 위 로고가 가운데 제목 자리로 옮겨 가며 커지고, 그 뒤 왼쪽 위는 비움 (7분 17초 마무리)
if (/[?&]mo=1/.test(location.search) && /^(c3132|c36_b)$/.test(window.SCENE)) {
  const _mo = BUILDERS[window.SCENE];
  BUILDERS[window.SCENE] = (tl, T) => { _mo(tl, T);
    const brand = () => [...document.querySelectorAll('#stage div')].filter(d => d.style.zIndex == '80' && d.textContent.replace(/\s/g, '') === '도전!!!성경말씀');
    if (window.SCENE === 'c36_b') { brand().forEach(b => { b.style.visibility = 'hidden'; }); return; }
    const sp = [...document.querySelectorAll('#stage span')].find(s => s.textContent === '도전!!! 성경말씀 플랫폼'), d = sp.parentNode, b = brand()[0];
    const tw = tl.getChildren(true, true, false).filter(t => t.targets && t.targets().includes(d) && t.vars.opacity === 1), tA = (() => { let t = tw[0].startTime(), p = tw[0].parent; while (p && p !== tl) { t = p.startTime() + t / p.timeScale(); p = p.parent; } return t; })();
    tl.seek(tA + 1.5, false);
    const St = document.getElementById('stage'); const B0 = document.createRange(); B0.selectNodeContents(b); const B = B0.getBoundingClientRect(); if (/[?&]l80=1/.test(location.search)) { St.style.transformOrigin = '960px 580px'; St.style.scale = '0.8'; }
    const R = sp.getBoundingClientRect(), k = R.width / sp.offsetWidth, sx = gsap.getProperty(d, 'scaleX'), sy = gsap.getProperty(d, 'scaleY');
    const rg = document.createRange(); rg.setStart(sp, 0); rg.setEndAfter(sp.lastElementChild); const P = rg.getBoundingClientRect();
    St.style.scale = ''; tl.seek(0, false); tw.forEach(t => t.kill()); gsap.set(d, { opacity: 0 });
    const cs = getComputedStyle(d), f = document.createElement('div');
    Object.assign(f.style, { position: 'fixed', left: R.left + 'px', top: R.top + 'px', height: R.height + 'px', lineHeight: R.height + 'px', whiteSpace: 'nowrap', fontFamily: cs.fontFamily, fontWeight: cs.fontWeight, fontSize: (parseFloat(cs.fontSize) * k) + 'px', letterSpacing: (-1 * k) + 'px', color: '#fbfbf8', opacity: 0, zIndex: 999, transformOrigin: '0 50%' });
    f.innerHTML = sp.innerHTML.replace(' 플랫폼', '<span class="pf"> 플랫폼</span>').replace(' <span style', '<span class="gap" style="display:inline-block;white-space:pre"> </span><span style'); document.body.appendChild(f);
    const gap = f.querySelector('.gap'), gw = gap.getBoundingClientRect().width;
    const word = gap.nextElementSibling, pf = f.querySelector('.pf'); f.style.width = 'auto';
    const s0 = B.width / (P.width - gw), t0 = tA - 1.0, dur = /[?&]ms=3/.test(location.search) ? 2.0 : /[?&]ms=2/.test(location.search) ? 1.5 : 1.3; pf.style.opacity = 0;
    const veil = document.createElement('div'); Object.assign(veil.style, { position: 'fixed', left: 0, top: 0, width: '1920px', height: '1080px', background: BG_STD, opacity: 0, zIndex: 150 }); document.body.appendChild(veil);
    tl.fromTo(veil, { opacity: 0 }, { opacity: 1, duration: .45, ease: 'power1.inOut', immediateRender: false }, t0 - .45);
    tl.fromTo(veil, { opacity: 1 }, { opacity: 0, duration: .7, ease: 'power1.inOut', immediateRender: false }, t0 + dur + .45); word.style.color = '#fbfbf8';
    gap.style.width = '0px'; if (!/[?&]ms=3/.test(location.search)) tl.fromTo(gap, { width: 0 }, { width: gw, duration: dur, ease: 'power2.inOut', immediateRender: false }, t0); else gap.style.width = gw + 'px'; tl.set(b, { visibility: 'hidden' }, t0); tl.set(f, { opacity: 1 }, t0);
    const MS = new URLSearchParams(location.search).get('ms') || '1';   // 앞부분 시안: 1 곡선 이동 · 2 빛 줄 변신 · 3 글자 하나씩
    const dy0 = (B.top + B.height / 2) - (R.top + R.height / 2);
    if (MS === '1') {
    tl.fromTo(f, { x: B.left - R.left }, { x: 0, duration: dur, ease: 'sine.inOut', immediateRender: false }, t0);
    tl.fromTo(f, { y: (B.top + B.height / 2) - (R.top + R.height / 2), scale: s0 }, { y: 0, scale: 1, duration: dur, ease: 'power2.inOut', immediateRender: false }, t0);
    tl.fromTo(word, { color: '#fbfbf8' }, { color: '#3df2a6', duration: .5, immediateRender: false }, t0 + dur - .3);
    tl.fromTo(pf, { opacity: 0 }, { opacity: 1, duration: .35, immediateRender: false }, t0 + dur - .1);
    } else if (MS === '2') {
      const g = f.cloneNode(true); document.body.appendChild(g); g.querySelector('.pf').style.opacity = 0; g.querySelector('.gap').style.width = '0px';
      const ln = document.createElement('div'); Object.assign(ln.style, { position: 'fixed', left: B.left + 'px', top: (B.top + B.height / 2 - 4) + 'px', width: B.width + 'px', height: '8px', borderRadius: '4px', background: 'linear-gradient(90deg,#ff4fa3,#ffffff,#3df2a6)', boxShadow: '0 0 30px rgba(255,255,255,.8)', opacity: 0, zIndex: 998 }); document.body.appendChild(ln);
      tl.set(f, { opacity: 0 }, t0); tl.set(g, { opacity: 1 }, t0); gap.style.width = gw + 'px';
      tl.fromTo(g, { x: B.left - R.left, y: dy0, scaleX: s0, scaleY: s0 }, { x: B.left - R.left, y: dy0, scaleX: s0, scaleY: .03, duration: .3, ease: 'power2.in', immediateRender: false }, t0);
      tl.set(g, { opacity: 0 }, t0 + .3); tl.set(ln, { opacity: 1 }, t0 + .28);
      tl.to(ln, { x: R.left - B.left, width: R.width, duration: .65, ease: 'power2.inOut' }, t0 + .32); tl.to(ln, { y: (R.top + R.height / 2) - (B.top + B.height / 2), duration: .65, ease: 'power3.inOut' }, t0 + .32);
      tl.set(word, { color: '#3df2a6' }, t0 + .9); tl.set(pf, { opacity: 1 }, t0 + .9); tl.set(f, { opacity: 1 }, t0 + .95);
      tl.fromTo(f, { scaleY: .35 }, { scaleY: 1, duration: .45, ease: 'back.out(1.8)', immediateRender: false }, t0 + .95); tl.set(ln, { opacity: 0 }, t0 + .95);
    } else {
      gap.style.width = gw + 'px'; const chars = [];
      [...f.childNodes].forEach(n => { const host = n.nodeType === 3 ? f : n; if (host === gap || host === pf) return; const txt = n.textContent; const frag = document.createDocumentFragment();
        [...txt].forEach(c => { if (c === ' ') { frag.appendChild(document.createTextNode(c)); return; } const e = document.createElement('span'); e.textContent = c; e.style.display = 'inline-block'; e.style.transformOrigin = '0 50%'; frag.appendChild(e); chars.push([e, n]); });
        if (n.nodeType === 3) n.replaceWith(frag); else { n.textContent = ''; n.appendChild(frag); } });
      const fr = f.getBoundingClientRect(), pos = chars.map(([e]) => e.getBoundingClientRect());
      tl.set(f, { x: 0, y: 0, scale: 1 }, t0);
      chars.forEach(([e, n], i) => { const r = pos[i], inGreen = n === word, sxp = B.left + (r.left - fr.left - (inGreen ? gw : 0)) * s0, t = t0 + (chars.length - 1 - i) * .1;
        tl.set(e, { x: sxp - r.left, y: dy0, scale: s0 }, t0);
        tl.to(e, { x: 0, duration: 1.0, ease: 'sine.inOut' }, t); tl.to(e, { y: 0, scale: 1, duration: 1.0, ease: 'back.inOut(1.4)' }, t); });
      tl.fromTo(word, { color: '#fbfbf8' }, { color: '#3df2a6', duration: .5, immediateRender: false }, t0 + 1.6);
      tl.fromTo(pf, { opacity: 0 }, { opacity: 1, duration: .35, immediateRender: false }, t0 + 1.85);
    }
    tl.set(d, { opacity: 1, scaleX: sx, scaleY: sy }, t0 + dur + 1.2); tl.set(f, { opacity: 0 }, t0 + dur + 1.2);
    console.log('mo', tA.toFixed(2), JSON.stringify([B.left, B.top, B.width, P.left, P.top, P.width].map(Math.round)));
  };
}
