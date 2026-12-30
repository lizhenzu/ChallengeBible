const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const M = '/home/user/ChallengeBible/docs/video/mission2', [, , V, out] = process.argv; fs.mkdirSync(out, { recursive: true });
let js = fs.readFileSync(M + '/m2c.js', 'utf8');
const i = js.indexOf("    ['#3B82F6', '#F59E0B', '#8B5CF6', '#14B8A6'].forEach((col, i) => { const x0 = 525"), j = js.indexOf("    master.to(logo, { scale: 1.04", i);
const block = `
    { const MW = ['말씀', '퀴즈', '기도', '암송'], MC = ['#10B981', '#3B82F6', '#EC4899', '#F59E0B'], SW = ['접속', '설치', '가입', '참여'], SC2 = ['#3B82F6', '#F59E0B', '#8B5CF6', '#14B8A6'];
    const V = '${V}';
    const dots = MW.map((wd, i) => { const x0 = 525 + i * 270;
      const d = $(\`<i style="position:absolute;left:\${x0 - 16}px;top:494px;width:92px;height:92px;box-sizing:border-box;border:5px solid #fff;border-radius:50%;background:\${V === 'A' ? SC2[i] : MC[i]};display:grid;place-items:center;font:900 30px Pre;font-style:normal;color:#fff;opacity:0;z-index:7;white-space:nowrap"><span>\${V === 'A' ? SW[i] : wd}</span></i>\`);
      master.fromTo(d, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .28, ease: 'back.out(1.8)', immediateRender: false }, .12 + i * .07);
      return d; });
    const flip = (d, t, fn) => { master.to(d, { scaleX: 0, duration: .15, ease: 'power2.in' }, t); master.call(() => {}, null, t + .15); master.to(d, { scaleX: 1, duration: .22, ease: 'back.out(2.4)' }, t + .15); master.fromTo(d, { y: 0 }, { y: -34, duration: .18, yoyo: true, repeat: 1, ease: 'sine.out', immediateRender: false }, t); };
    const swap = (d, t, a, b) => { const sp = d.firstChild; sp.innerHTML = '<span>' + a + '</span><span style="display:none">' + b + '</span>'; master.set(sp.children[0], { display: 'none' }, t); master.set(sp.children[1], { display: 'inline' }, t); };
    if (V === 'A') {
      dots.forEach((d, i) => { const t = .85 + i * .12; flip(d, t); swap(d, t + .15, SW[i], MW[i]); master.set(d, { backgroundColor: MC[i] }, t + .15);
        master.to(d, { x: 930 - (525 + i * 270), y: -75, scale: 1.6, opacity: 0, duration: .48, ease: 'power3.in' }, 1.95 + i * .05); });
      master.from('#l2', { scale: .6, opacity: 0, duration: .45, ease: 'back.out(2)' }, 2.55);
    } else if (V === 'B') {
      dots.forEach((d, i) => { const sp = d.firstChild; master.to(d, { scaleX: 1.25, scaleY: .8, duration: .2, ease: 'sine.inOut' }, 1.15);
        master.to(sp, { opacity: 0, duration: .15 }, 1.35);
        master.to(d, { x: (720 + i * 160) - (555 + i * 270), scaleX: 2.6, scaleY: .06, borderWidth: 0, duration: .45, ease: 'power1.inOut' }, 1.3);
        master.to(d, { opacity: 0, duration: .08 }, 1.72); });
      const ln = $('<div style="position:absolute;left:560px;top:537px;width:800px;height:6px;border-radius:3px;z-index:8;opacity:0;background:linear-gradient(90deg,transparent,#10B981,#3B82F6,#EC4899,#F59E0B,transparent);box-shadow:0 0 40px rgba(255,255,255,.55)"></div>');
      master.fromTo(ln, { opacity: 0, scaleX: .7 }, { opacity: 1, scaleX: 1.2, duration: .14, immediateRender: false }, 1.66);
      master.to(ln, { y: -75, scaleX: 1, duration: .25, ease: 'sine.inOut' }, 1.85);
      master.to(ln, { opacity: 0, duration: .2 }, 2.18);
      master.fromTo('#l2', { scaleY: .02, opacity: 0 }, { scaleY: 1, opacity: 1, duration: .42, ease: 'back.out(1.8)' }, 2.1);
    } else {
      const TL = ['성', '경', '미', '션'];
      const lg = document.querySelector('#lg'), l2 = document.querySelector('#l2'), keep = lg.style.marginTop; lg.style.marginTop = '90px';
      const r = document.createRange(), tn = l2.firstChild, base = lg.parentNode.getBoundingClientRect();
      const pos = TL.map((_, i) => { r.setStart(tn, i); r.setEnd(tn, i + 1); const q = r.getBoundingClientRect(); return [q.left + q.width / 2 - base.left, q.top + q.height / 2 - base.top]; });
      lg.style.marginTop = keep;
      dots.forEach((d, i) => { const t = .8 + i * .13; flip(d, t); swap(d, t + .15, MW[i], ''); 
        const g = $('<div style="position:absolute;left:0;top:0;width:200px;height:200px;margin:-100px 0 0 -100px;display:grid;place-items:center;font:900 150px/1 Pre;letter-spacing:-.04em;color:#fff;z-index:9;opacity:0">' + TL[i] + '</div>');
        const cx = 555 + i * 270;
        gsap.set(g, { x: cx, y: 540, scale: .3 });
        master.set(g, { opacity: 1 }, t + .15);
        master.to(d, { backgroundColor: 'rgba(0,0,0,0)', borderColor: MC[i], scale: 1.9, opacity: 0, duration: .45, ease: 'sine.out' }, 1.65 + i * .04);
        master.to(g, { x: pos[i][0], y: pos[i][1], scale: 1, duration: .55, ease: 'power3.inOut' }, 1.62 + i * .04);
        master.set(g, { opacity: 0 }, 2.35); });
      master.set('#l2', { opacity: 0 }, 0); master.set('#l2', { opacity: 1 }, 2.35);
    } }
    sfx(T0_ - .1, 'whoosh', .6);
`;
js = js.slice(0, i) + block + js.slice(j);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: .5 });
  await p.route(/\/(tl1|tl2n|tl3n|tl4)\.js$/, r => r.fulfill({ path: M + '/tl_seoyeon/' + path.basename(new URL(r.request().url()).pathname) }));
  await p.route(/\/m2c\.js/, r => r.fulfill({ body: js, contentType: 'text/javascript' }));
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + M + '/scenes2c.html?v=a&final=1'); await p.waitForFunction(() => window.READY, null, { timeout: 180000 }); await p.waitForTimeout(500);
  for (let k = 0; k < 120; k++) { await p.evaluate(t => { master.seek(t, false); }, k / 30); await p.screenshot({ path: `${out}/${String(k).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 85 }); }
  console.log(V, errs); await b.close();
})();
