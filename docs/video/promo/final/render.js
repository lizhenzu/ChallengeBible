// 사용: node render.js <장면 html> <출력 폴더> [미리보기 시각들(쉼표)]
// 장면 타임라인(master)을 프레임마다 seek 해 JPEG 로 저장한다. 이후 ffmpeg 로 묶는다.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [, , html, outDir, only] = process.argv; fs.mkdirSync(outDir, { recursive: true });
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: process.env.LOW ? 0.5 : Number(process.env.SCALE || 1) });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const [hp, hq] = html.split('?'); await p.goto('file://' + path.resolve(hp) + (hq ? '?' + hq : '')); await p.waitForFunction(() => window.READY, null, { timeout: 20000 }); await p.waitForTimeout(300);
  const total = await p.evaluate(() => TOTAL); const fps = 30;
  const times = only ? only.split(',').map(Number) : [...Array(Math.ceil(total * fps)).keys()].map(i => i / fps);
  let i = 0;
  for (const t of times) { await p.evaluate(t => { master.seek(t, false); }, t); await p.screenshot({ path: `${outDir}/${String(i++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: process.env.LOW ? 80 : 93 }); }
  console.log(html, 'total', total.toFixed(2), 'frames', i, 'errors', errs);
  await b.close();
})();
