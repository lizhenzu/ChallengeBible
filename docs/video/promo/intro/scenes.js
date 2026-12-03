// ── 아이콘 ──
const ST = 'stroke="#8FD9B6" stroke-width="6" stroke-linejoin="round"';
const church = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})"><rect x="-90" y="-170" width="180" height="170" rx="10" fill="#0E5A48" ${ST}/><polygon points="-102,-170 0,-250 102,-170" fill="#0E5A48" ${ST}/><rect x="-16" y="-330" width="32" height="90" fill="#0E5A48" ${ST}/><path d="M0 -405 v75 M-26 -378 h52" stroke="#3DF2A6" stroke-width="10" stroke-linecap="round"/><rect x="-26" y="-85" width="52" height="85" rx="26" fill="#0B3A2E" ${ST}/></g>`;
const house = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})"><rect x="-82" y="-130" width="164" height="130" rx="8" fill="#0E5A48" ${ST}/><polygon points="-98,-130 0,-212 98,-130" fill="#0E5A48" ${ST}/><rect x="-20" y="-72" width="40" height="72" rx="6" fill="#0B3A2E" ${ST}/><rect x="-62" y="-108" width="30" height="30" rx="4" fill="#FFE66D"/><rect x="32" y="-108" width="30" height="30" rx="4" fill="#FFE66D"/></g>`;
const book = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M0 -40 C-80 -80 -190 -85 -280 -60 V190 C-190 170 -80 175 0 215 Z" fill="#F2F6F4" ${ST}/><path d="M0 -40 C80 -80 190 -85 280 -60 V190 C190 170 80 175 0 215 Z" fill="#F2F6F4" ${ST}/>${[0,1,2,3,4].map(i => `<path d="M-235 ${-10 + i * 36} H-45 M45 ${-10 + i * 36} H235" stroke="#C9D6D0" stroke-width="6" stroke-linecap="round"/>`).join('')}<path d="M0 -40 V215" stroke="#8FD9B6" stroke-width="6"/></g>`;
const person = (x, y, label, col) => `<g transform="translate(${x},${y})"><circle r="82" fill="#0E5A48" stroke="${col}" stroke-width="7"/><circle cy="-18" r="24" fill="${col}"/><path d="M-42 42 C-42 12 42 12 42 42" fill="${col}"/><text y="138" text-anchor="middle" font-size="40" font-weight="800" fill="#FBFBF8" font-family="inherit">${label}</text></g>`;
const glow = (x, y, r) => `<defs><radialGradient id="gl${x}${y}"><stop offset="0" stop-color="#3DF2A6" stop-opacity=".55"/><stop offset="1" stop-color="#3DF2A6" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${r}" fill="url(#gl${x}${y})"/>`;

$('#p1svg').innerHTML = `<g id="ch1">${church(560, 790, .95)}</g><g id="hs1">${house(1360, 790, 1.2)}</g>
  <path id="br1" d="M680 745 C 840 700 1080 700 1250 745" fill="none" stroke="#3DF2A6" stroke-width="9" stroke-linecap="round" stroke-dasharray="14 18"/>
  <path id="br2" d="M680 745 C 840 700 1080 700 1250 745" fill="none" stroke="#3DF2A6" stroke-width="12" stroke-linecap="round" stroke-dasharray="700" stroke-dashoffset="700"/>
  <path d="M300 792 H1620" stroke="#8FD9B6" stroke-width="5" stroke-linecap="round" opacity=".5"/>`;
$('#p2svg').innerHTML = `${glow(400, 470, 330)}<g id="a2c">${church(120, 330, .45)}</g><g id="a2h">${house(680, 320, .6)}</g>
  <path id="a2l1" d="M175 230 C 250 300 300 360 330 410" fill="none" stroke="#8FD9B6" stroke-width="7" stroke-dasharray="320" stroke-dashoffset="320" stroke-linecap="round"/>
  <path id="a2l2" d="M625 230 C 560 300 500 360 470 410" fill="none" stroke="#8FD9B6" stroke-width="7" stroke-dasharray="320" stroke-dashoffset="320" stroke-linecap="round"/>
  <g id="a2b">${book(400, 520, 1)}</g>`;
$('#p3svg').innerHTML = `${glow(400, 430, 330)}<g id="a3b">${book(400, 430, .62)}</g>
  <path id="a3l" d="M400 150 L170 560 H630 Z" fill="none" stroke="#8FD9B6" stroke-width="7" stroke-dasharray="1500" stroke-dashoffset="1500" stroke-linejoin="round"/>
  <g id="a3p1">${person(400, 150, '교사', '#8FD9B6')}</g><g id="a3p2">${person(170, 560, '부모님', '#3DF2A6')}</g><g id="a3p3">${person(630, 560, '아이', '#FF6FAE')}</g>`;
let spr = '';
for (let i = 0; i < 7; i++) spr += `<circle class="d7" cx="${110 + i * 96}" cy="740" r="22" fill="#0E5A48" stroke="#8FD9B6" stroke-width="5"/>`;
$('#p4svg').innerHTML = `${glow(400, 420, 320)}<path d="M60 650 H740" stroke="#8FD9B6" stroke-width="6" stroke-linecap="round" opacity=".6"/>
  <g id="a4s" style="transform-origin:400px 650px"><path d="M400 650 C400 560 400 480 400 380" fill="none" stroke="#3DF2A6" stroke-width="14" stroke-linecap="round"/>
  <path d="M400 480 C320 480 270 430 260 360 C340 360 390 410 400 480 Z" fill="#3DF2A6"/><path d="M400 420 C480 420 530 370 540 300 C460 300 410 350 400 420 Z" fill="#8FD9B6"/>
  <path d="M400 380 C380 340 380 300 400 270 C420 300 420 340 400 380 Z" fill="#FBFBF8" opacity=".9"/></g>${spr}
  <text x="400" y="800" text-anchor="middle" font-size="36" font-weight="700" fill="#CFE6DD" font-family="inherit">하루 하루, 작은 실천</text>`;

// ── 장면(차분한 톤) ──
const SC = [];
const begin = (id, t) => SC.push({ id, start: t, marks: [] });
const mk = (off, cap) => { const s = SC[SC.length - 1]; s.marks.push({ t: s.start + off, cap }); };
const rise = (tl, el, at, y = 40, d = .9) => tl.fromTo(el, { y, opacity: 0 }, { y: 0, opacity: 1, duration: d, ease: 'power2.out' }, at);
function wrap(tl, t, id, dur) { const s = $(id); tl.set(s, { visibility: 'visible' }, t).fromTo(s, { opacity: 0 }, { opacity: 1, duration: .5 }, t).to(s, { opacity: 0, duration: .4 }, t + dur - .4).set(s, { visibility: 'hidden' }, t + dur); return t + dur; }
const soft = (tl, ws, at, st = .08) => tl.fromTo(ws, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: 'power2.out', stagger: st }, at);
function p1(tl, t) { begin('P1', t); wrap(tl, t, '#p1', 6);
  rise(tl, '#p1k', t + .3, 20);
  soft(tl, words($('#p1t'), '아이의 신앙, 교회에서만 [머물고] 있지 않나요?'), t + .6, .07);
  rise(tl, '#ch1', t + 1.4, 40); rise(tl, '#hs1', t + 1.7, 40);
  tl.fromTo('#br1', { opacity: 0 }, { opacity: 1, duration: .5 }, t + 2.2);
  tl.to('#br2', { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' }, t + 3.0);
  tl.fromTo('#p1q', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: 'power2.out' }, t + 3.6);
  mk(4.8, '교회와 가정이 말씀으로 이어져요'); return t + 6; }
function pv(tl, t, id, no, title, parts, dur = 5) { begin(id.toUpperCase(), t); wrap(tl, t, '#' + id, dur);
  rise(tl, `#${id}k`, t + .3, 20); soft(tl, words($(`#${id}t`), title), t + .6, .1); rise(tl, `#${id}q`, t + 1.6, 30); parts(t); mk(3.8, no); return t + dur; }
function p2(tl, t) { return pv(tl, t, 'p2', 'One Point · 교회와 가정이 같은 말씀을 바라봐요', '[하나의] 말씀', t => { rise(tl, '#a2b', t + 1.0, 40); rise(tl, '#a2c', t + 1.5, 30); rise(tl, '#a2h', t + 1.8, 30); tl.to('#a2l1', { strokeDashoffset: 0, duration: .8 }, t + 2.4); tl.to('#a2l2', { strokeDashoffset: 0, duration: .8 }, t + 2.6); }); }
function p3(tl, t) { return pv(tl, t, 'p3', 'One Team · 교사 · 부모 · 자녀가 한 팀이에요', '[하나의] 공동체', t => { rise(tl, '#a3b', t + 1.0, 30); ['#a3p1', '#a3p2', '#a3p3'].forEach((p, i) => rise(tl, p, t + 1.4 + i * .4, 30)); tl.to('#a3l', { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut' }, t + 2.6); }); }
function p4(tl, t) { return pv(tl, t, 'p4', 'One Mission · 작은 실천이 자라나요', '[하나의] 사명', t => { tl.fromTo('#a4s', { scaleY: .05, opacity: 0 }, { scaleY: 1, opacity: 1, duration: 1.6, ease: 'power2.out' }, t + 1.2); $$('#p4svg .d7').forEach((d, i) => tl.to(d, { fill: '#3DF2A6', stroke: '#3DF2A6', duration: .2 }, t + 1.4 + i * .28)); }); }
function p5(tl, t) { begin('P5', t); wrap(tl, t, '#p5', 8);
  rise(tl, '#p5k', t + .3, 20); $$('#p5r .r4').forEach((r, i) => rise(tl, r, t + .8 + i * .55, 30, .7));
  rise(tl, '#p5q', t + 3.4, 30); mk(5.6, '우리가 만들어 갈 모습 · 마무리 문구'); return t + 8; }
function ps(tl, t) { begin('PS', t); wrap(tl, t, '#ps', 7);
  rise(tl, '#psk', t + .3, 20); soft(tl, words($('#pst'), '교회와 가정이 [함께] 읽어요'), t + .6, .1);
  $$('#pstrio .tc').forEach((c, i) => rise(tl, c, t + 1.5 + i * .6, 50, .8));
  mk(4.6, '세 가지 마음을 한 장면에 압축'); return t + 7; }
function pt(tl, t) { begin('T', t); wrap(tl, t, '#pt', 3);
  soft(tl, words($('#ptt'), '그래서, 오늘부터 [시작합니다]'), t + .3, .12); mk(1.9, '전환 한 줄 → 슬로건으로 터져요'); return t + 3; }
function pe(tl, t) { begin('E', t); const s = $('#pe'); tl.set(s, { visibility: 'visible' }, t).fromTo(s, { opacity: 0 }, { opacity: 1, duration: .5 }, t);
  tl.fromTo($$('#pel .w'), { y: 80, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: 'power4.out', stagger: .15 }, t + .3);
  soft(tl, words($('#pet'), '하나의 말씀으로, 하나의 공동체가 되어, [하나의 사명을 [향해.]'), t + 1.1, .08);
  rise(tl, '#pes', t + 2.0, 20);
  soft(tl, words($('#pec'), '오늘부터, 여기서 [도전하세요]'), t + 2.6, .08); rise(tl, '#peo', t + 3.3, 20);
  P.pulse(tl, t + 3.0); mk(4.6, '로고 · 하나의 말씀으로… · 오늘부터, 여기서 도전하세요'); return t + 6; }
const master = gsap.timeline({ paused: true }); let T = 0;
[p1, p2, p3, p4, p5, ps, pt, pe].forEach(f => { T = f(master, T); });
master.set({}, {}, T); window.master = master; window.TOTAL = T; window.SCENES = SC;
document.fonts.ready.then(() => { window.READY = true; });
