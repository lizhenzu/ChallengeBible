// 공통: 장면 타임라인(master)을 만들고, 렌더러가 master.seek(t) 로 프레임을 찍는다.
const TI = window.TIM[window.SCENE];
const master = gsap.timeline({ paused: true });
const LNA = { act_2: 'act_2n', act_3: 'act_3n', w24_01: 'w24_01n', w30_05t: 'w30_05n', w32p_01: 'w32p_01n', w32p_02: 'w32p_02n' };   // 12-12 대사 다듬기: 새 음성이 있는 장면은 새 id 로 찾음
const LN = id => TI.lines.find(l => l.id === id) || TI.lines.find(l => l.id === LNA[id]);
const $ = s => document.querySelector(s);
function el(tag, cls, css, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (css) Object.assign(e.style, css); if (html != null) e.innerHTML = html; return e; }
function av(parent, name, cx, cy, r, extra) { const d = el('div', 'av', { left: (cx - r) + 'px', top: (cy - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px' }); d.innerHTML = '<img src="assets/' + name + '.png">'; parent.appendChild(d); return d; }
function stars(parent, list) { return list.map(([x, y, s]) => { const e = el('div', 'star', { left: x + 'px', top: y + 'px', transform: 'scale(' + (s || 1) + ')' }); parent.appendChild(e); return e; }); }
function twinkle(arr) { arr.forEach((e, i) => master.fromTo(e, { opacity: .25 }, { opacity: 1, duration: .8, yoyo: true, repeat: Math.ceil(TI.total / .8), ease: 'sine.inOut' }, i * .23)); }
// 네잎 클로버(앱 로고와 같은 하트 모양 잎 넷 + 줄기), 맑은 색 · 납작한 면
const CLV = { P: 'M20 38C6 28 0 20 0 12C0 5 5 0 11 0C15 0 18 2 20 6C22 2 25 0 29 0C35 0 40 5 40 12C40 20 34 28 20 38Z', cols: ['#FF2E93', '#10D45A', '#FF7A00', '#2E7BFF'], pos: [['47 47', -45], ['53 47', 45], ['47 53', -135], ['53 53', 135]] };
function cloverEl(parent, cx, cy, size) {
  const d = el('div', '', { position: 'absolute', left: (cx - size / 2) + 'px', top: (cy - size / 2) + 'px', width: size + 'px', height: size + 'px' });
  let h = '<svg viewBox="0 0 100 100" width="' + size + '" height="' + size + '" style="overflow:visible">';
  CLV.pos.forEach(([t, r], i) => { h += '<g class="lf" data-o="' + t + '"><g transform="translate(' + t + ') rotate(' + r + ') scale(.95) translate(-20 -38)"><path d="' + CLV.P + '" fill="' + CLV.cols[i] + '"/><path d="M20 34C9 26 4 19 4 12C4 8 7 4 11 4" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round"/></g></g>'; });
  h += '<path class="stem" d="M61 92Q50 74 49.5 50" fill="none" stroke="#18b85a" stroke-width="4.8" stroke-linecap="round"/></svg>';
  d.innerHTML = h; parent.appendChild(d);
  const o = { root: d, leaves: [...d.querySelectorAll('.lf')], stem: d.querySelector('.stem') };
  o.leaves.forEach(g => gsap.set(g, { opacity: 0 })); gsap.set(o.stem, { opacity: 0 }); return o;
}
function bloomClover(tl, o, t0, gap, dur) {
  gap = gap || .3; dur = dur || .6;
  o.leaves.forEach((g, i) => tl.fromTo(g, { scale: 0, opacity: 0, svgOrigin: g.dataset.o }, { scale: 1, opacity: 1, svgOrigin: g.dataset.o, duration: dur, ease: 'back.out(2)', immediateRender: false }, t0 + i * gap));
  tl.fromTo(o.stem, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, t0 + 4 * gap - .2);
}
window.addEventListener('load', async () => {
  await document.fonts.ready;
  build(master, TI);
  master.to({}, { duration: .001 }, TI.total);   // 길이 고정
  window.TOTAL = TI.total; window.READY = true;
});
