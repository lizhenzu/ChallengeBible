// 사용: [SCALE=2] node render_countdown.js <A|B|C> <출력 폴더>  → 프레임 JPEG + sfx.json (v7 카운트다운 시안)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const [, , V, out] = process.argv; fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: Number(process.env.SCALE) || 1 });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + path.resolve(__dirname, 'countdown_sian.html') + '?v=' + V); await p.waitForFunction(() => window.READY, null, { timeout: 180000 });
  for (let i = 0; i < 150; i++) { await p.evaluate(t => { master.seek(t, false); }, i / 30); await p.screenshot({ path: `${out}/${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 93 }); }
  fs.writeFileSync(`${out}/sfx.json`, JSON.stringify(await p.evaluate(() => SFX)));
  console.log('v', V, 'errs', errs.length ? errs : 'none'); await b.close();
})();
