const { chromium } = require('playwright'); const fs = require('fs');
const [,, html, outDir, planF, a, b] = process.argv; fs.mkdirSync(outDir, { recursive: true });
const plan = JSON.parse(fs.readFileSync(planF));
function src(t){ for (const s of plan.segs){ if (t < s.out1 || s===plan.segs[plan.segs.length-1]){ const u=t-s.out0; if(u>=s.play) return s.src1; return s.src0+Math.max(0,u)/s.play*(s.src1-s.src0);} } }
(async () => {
  const br = await chromium.launch(); const p = await br.newPage({ viewport: { width: 1920, height: 1080 } }); await p.route(/^https?:/, r => r.abort());
  console.log("launched");await p.goto('file://' + html + '#render'); await p.waitForFunction(() => window.READY); await p.waitForTimeout(300);
  console.log("ready");const N = Math.ceil(plan.total * 30);
  for (let i = +a; i < Math.min(+b, N); i++) { const t = i / 30; await p.evaluate(t => { master.seek(t, false); }, src(t)); await p.screenshot({ timeout: 30000, path: `${outDir}/${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 }); }
  await br.close();
})();
