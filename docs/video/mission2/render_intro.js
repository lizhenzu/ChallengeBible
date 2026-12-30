// 사용: [LOW=1] node render_intro.js <A|B|C> <출력 폴더> [시각들,]  → 프레임 JPEG + sfx.json (인트로 시안, 2026-12-14)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const [, , V, out, only] = process.argv; fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: process.env.LOW ? 0.5 : (Number(process.env.SCALE) || 1) });
    if (process.env.TLDIR) await p.route(/\/(tl1|tl2n|tl3n|tl4)\.js$/, r => r.fulfill({ path: path.join(path.resolve(process.env.TLDIR), path.basename(new URL(r.request().url()).pathname)) }));   // 2026-12-23 서연 목소리 시간표(없으면 옛 시간표)
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + path.resolve(__dirname, 'intro_sian.html') + '?v=' + V); await p.waitForFunction(() => window.READY, null, { timeout: 180000 }); await p.waitForTimeout(500);
  const total = await p.evaluate(() => TOTAL), fps = 30;
  const times = only ? only.split(',').map(Number) : [...Array(Math.ceil(total * fps)).keys()].map(i => i / fps);
  let i = 0;
  for (const t of times) { await p.evaluate(t => { master.seek(t, false); }, t); await p.screenshot({ path: `${out}/${String(i++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: process.env.LOW ? 80 : 93 }); }
  fs.writeFileSync(`${out}/sfx.json`, JSON.stringify(await p.evaluate(() => SFX)));
  console.log('v', V, 'total', total.toFixed(2), 'frames', i, 'errs', errs.length ? errs : 'none'); await b.close();
})();
