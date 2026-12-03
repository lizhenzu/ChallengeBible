const { chromium } = require('playwright'); const fs = require('fs');
const [,, html, outDir] = process.argv; fs.mkdirSync(outDir, { recursive: true });
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); await p.route(/^https?:/, r => r.abort());
  const errs = []; p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + html + '#render'); await p.waitForFunction(() => window.READY); await p.waitForTimeout(300);
  const sc = await p.evaluate(() => ({ total: TOTAL, scenes: SCENES }));
  console.log('total', sc.total.toFixed(2), 'errors', errs); sc.scenes.forEach(s => console.log(s.id, s.start.toFixed(1), (s.end||0).toFixed(1), s.marks.map(m => m.t.toFixed(1)).join(',')));
  const marks = sc.scenes.flatMap(s => s.marks.map((m, i) => ({ id: s.id, i, ...m }))).sort((a, b) => a.t - b.t);
  for (let k = 0; k < marks.length; k++) { await p.evaluate(t => { master.seek(t, false); }, marks[k].t); await p.screenshot({ path: `${outDir}/${String(k).padStart(2, '0')}_${marks[k].id}_${marks[k].i}.jpg`, type: 'jpeg', quality: 92 }); marks[k].file = `${String(k).padStart(2, '0')}_${marks[k].id}_${marks[k].i}.jpg`; }
  fs.writeFileSync(outDir + '/meta.json', JSON.stringify({ total: sc.total, scenes: sc.scenes, marks })); await b.close();
})();
