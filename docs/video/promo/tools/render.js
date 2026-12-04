const { chromium } = require('playwright'); const fs = require('fs');
const [,, html, outDir, mode] = process.argv; fs.mkdirSync(outDir, { recursive: true });
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); await p.route(/^https?:/, r => r.abort());
  const errs = []; p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + html + '#render'); await p.waitForFunction(() => window.READY); await p.waitForTimeout(300);
  const total = await p.evaluate(() => TOTAL); console.log('total', total.toFixed(2), 'errors', errs);
  const fps = 30, times = mode === 'preview' ? [1.0, 2.3, 3.0, 4.6, 5.6, 7.5, 9.5, 11.5, 13.4, 13.9, 15.5, 18.5, 21, 23] : [...Array(Math.ceil(total * fps)).keys()].map(i => i / fps);
  let i = 0; for (const t of times) { await p.evaluate(t => { master.seek(t, false); }, t); await p.screenshot({ timeout: 30000, path: `${outDir}/${String(i++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 }); }
  console.log('frames', i); await b.close();
})();
