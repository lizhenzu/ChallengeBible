const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: +(process.env.DSF || 1) });
 for (const f of process.argv[3].split(',')) { await p.goto('file://' + path.resolve(process.argv[2]) + '?f=' + f); await p.waitForTimeout(1500); await p.screenshot({ path: `${process.argv[4]}/${f}.png` }); }
 await b.close(); })();
