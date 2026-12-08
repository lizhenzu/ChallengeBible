// 사용: node sfx_list.js <장면이름>  → 장면의 효과음 목록(JSON)
const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + path.resolve(__dirname, 'scenes.html') + '?s=' + process.argv[2] + (process.env.EXTRA || '')); await p.waitForFunction(() => window.READY, null, { timeout: 20000 });
  console.log(JSON.stringify(await p.evaluate(() => window.SFX || []))); await b.close(); })();
