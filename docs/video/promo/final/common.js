// 공통: 장면 타임라인(master)을 만들고, 렌더러가 master.seek(t) 로 프레임을 찍는다.
const TI = window.TIM[window.SCENE];
const master = gsap.timeline({ paused: true });
const LN = id => TI.lines.find(l => l.id === id);
const $ = s => document.querySelector(s);
function el(tag, cls, css, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (css) Object.assign(e.style, css); if (html != null) e.innerHTML = html; return e; }
function av(parent, name, cx, cy, r, extra) { const d = el('div', 'av', { left: (cx - r) + 'px', top: (cy - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px' }); d.innerHTML = '<img src="assets/' + name + '.png">'; parent.appendChild(d); return d; }
function stars(parent, list) { return list.map(([x, y, s]) => { const e = el('div', 'star', { left: x + 'px', top: y + 'px', transform: 'scale(' + (s || 1) + ')' }); parent.appendChild(e); return e; }); }
function twinkle(arr) { arr.forEach((e, i) => master.fromTo(e, { opacity: .25 }, { opacity: 1, duration: .8, yoyo: true, repeat: Math.ceil(TI.total / .8), ease: 'sine.inOut' }, i * .23)); }
window.addEventListener('load', async () => {
  await document.fonts.ready;
  build(master, TI);
  master.to({}, { duration: .001 }, TI.total);   // 길이 고정
  window.TOTAL = TI.total; window.READY = true;
});
