const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const M = '/home/user/ChallengeBible/docs/video/mission2', [, , V, out] = process.argv; fs.mkdirSync(out, { recursive: true });
let h = fs.readFileSync(M + '/scenes3n.html', 'utf8');
const i = h.indexOf('  // 말에 맞춤(v10)'), j = h.indexOf('  unfold(); fold(D - .55);', i);
const common = `
  const dim = (c, t) => master.to(c, { opacity: .35, scale: 1, duration: .35 }, t), lit = (c, t, k = 1.05) => master.to(c, { opacity: 1, scale: k, duration: .4 }, t);
  const nameUp = (c, t) => { const tx = document.createElement('span'); tx.textContent = c.firstChild.textContent; c.firstChild.replaceWith(tx); gsap.set(tx, { y: 39 }); master.to(tx, { y: 0, duration: .35, ease: 'power2.inOut' }, t); };
  const sb1 = c1.querySelector('.sb'), sb2 = c2.querySelector('.sb'), f1 = sb1.querySelectorAll('span'), f2 = sb2.querySelectorAll('span');
  nameUp(c1, L2.s + .45); nameUp(c2, L2.s + 1.35);
  const T1 = L2.s + .55, T2 = L2.s + 1.45, T3 = L2.s + 2.5, T4 = L3.s + .15, T5 = L3.s + 1.1;
`;
const body = {
  A: `   // 원이 말에 맞춰 함께 톡
  dim(c2, L2.s + .2); lit(c1, T1); master.to(sb1, { opacity: 1, duration: .4 }, T1);
  lit(c2, T2); master.fromTo(sb2, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(2.2)', immediateRender: false }, T2);
  dim(c1, T4); lit(c2, T4, 1.1);
  master.to(f2, { scale: 1.4, duration: .3, stagger: .15, yoyo: true, repeat: 1, ease: 'sine.inOut' }, T5);`,
  B: `   // 원이 하나씩 들어오고, 「한 곳에만」은 번갈아 켜짐
  gsap.set([sb1, sb2], { opacity: 1 }); gsap.set([...f1, ...f2], { opacity: 0, y: -50, scale: .4 });
  dim(c2, L2.s + .2); lit(c1, T1); master.to(f1, { opacity: 1, y: 0, scale: 1, duration: .35, stagger: .14, ease: 'back.out(2)' }, T1);
  lit(c2, T2); dim(c1, T2); master.to(f2, { opacity: 1, y: 0, scale: 1, duration: .35, stagger: .2, ease: 'back.out(2)' }, T2 + .1);
  lit(c1, T3); dim(c2, T3); lit(c2, T3 + .65); dim(c1, T3 + .65);
  lit(c2, T4, 1.1);
  const tg = document.createElement('div'); tg.textContent = '2명'; tg.style.cssText = 'position:absolute;left:1070px;width:520px;top:700px;text-align:center;font:900 76px Pre;color:#60A5FA;opacity:0'; c2.parentNode.appendChild(tg);
  master.to(f2, { scale: 1.4, margin: '0 12px', duration: .3, stagger: .15, ease: 'back.out(2)' }, T5); master.fromTo(tg, { opacity: 0, y: -30 }, { opacity: 1, y: 30, duration: .4, immediateRender: false }, T5 + .1);
  master.to(tg, { opacity: 0, duration: .3 }, D - .6);`,
  C: `   // 말하는 팀이 크게 앞으로, 친구팀 설명은 가운데로
  lit(c1, T1, 1.14); dim(c2, L2.s + .2); master.to(sb1, { opacity: 1, duration: .4 }, T1);
  dim(c1, T2); lit(c2, T2, 1.14); master.fromTo(sb2, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(2.2)', immediateRender: false }, T2);
  lit(c1, T3, 1); lit(c2, T3, 1);
  master.to(c1, { opacity: 0, x: -260, duration: .5, ease: 'power2.in' }, T4); master.to(c2, { x: -370, scale: 1.3, duration: .7, ease: 'power3.inOut' }, T4 + .15);
  master.to(f2, { scale: 1.5, margin: '0 14px', duration: .35, stagger: .15, ease: 'back.out(2)' }, T5);`
}[V];
h = h.slice(0, i) + common + body + '\n' + h.slice(j);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: .5 });
  await p.route(/\/(tl1|tl2n|tl3n|tl4)\.js$/, r => r.fulfill({ path: M + '/tl_seoyeon/' + path.basename(new URL(r.request().url()).pathname) }));
  await p.route(/scenes3n\.html/, r => r.fulfill({ body: h, contentType: 'text/html' }));
  const errs = []; p.on('pageerror', e => { errs.push(String(e)); console.log(String(e)); }); p.on('console', m => console.log(m.text()));
  await p.goto('file://' + M + '/scenes3n.html?s=1&final=1'); await p.waitForFunction(() => window.READY, null, { timeout: 180000 }); await p.waitForTimeout(500); console.log('ready', Date.now());
  const total = await p.evaluate(() => TOTAL);
  for (let k = 0; k < Math.ceil(total * 30); k++) { await p.evaluate(t => { master.seek(t, false); }, k / 30); await p.screenshot({ path: `${out}/${String(k).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 85 }); }
  console.log(V, total, errs); await b.close();
})();
