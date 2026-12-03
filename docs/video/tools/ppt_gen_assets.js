const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const SP = path.resolve(__dirname, '..'), WWW = SP + '/wt/src/ChallengeBible.Web/wwwroot', SC = SP + '/screens2';
const src = fs.readFileSync(SP + '/pilot/build4.js', 'utf8');
const T = (t, up) => ({ t, up }), Q = sel => ({ sel });
const SHOTS = eval(src.slice(src.indexOf('const SHOTS = [') + 'const SHOTS = '.length, src.indexOf('];\nconst GROUP') + 1));
async function mkPage(b, html) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  await p.route('http://app.local/**', r => { const u = new URL(r.request().url()); if (u.pathname === '/page') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: html }); let f = path.join(WWW, decodeURIComponent(u.pathname)); if (!fs.existsSync(f)) f = f.replace(/\.[a-z0-9]{8,12}(\.\w+)$/, '$1'); if (fs.existsSync(f)) return r.fulfill({ body: fs.readFileSync(f), contentType: { '.css': 'text/css', '.js': 'application/javascript', '.svg': 'image/svg+xml', '.png': 'image/png' }[path.extname(f)] || 'application/octet-stream' }); r.abort(); });
  await p.goto('http://app.local/page'); await p.waitForTimeout(500); return p;
}
async function boxes(p, tg) {
  const out = [];
  for (const s of tg) {
    let hs;
    if (s.sel) hs = await p.locator(s.sel).elementHandles();
    else { const base = await p.getByText(s.t).first().elementHandle(); let h = base; if (s.up) h = (await base.evaluateHandle((e, u) => { if (u === 'section' || u === 'button') return e.closest(u); const [tag, cls] = u.split('.'); return e.closest(tag + (cls ? '.' + cls.split(' ')[0] : '')) || e; }, s.up)).asElement(); hs = [h]; }
    for (const h of hs) { const bb = await h.boundingBox(); if (bb) out.push(bb); }
  }
  return out;
}
(async () => {
  const b = await chromium.launch(); const meta = {};
  const extra = [{ id: 'home', h: '06-미션홈', tg: [] }];
  for (const s of [...SHOTS, ...extra]) {
    const p = await mkPage(b, fs.readFileSync(`${SC}/${s.h}.html`, 'utf8'));
    let bx = s.tg.length ? await boxes(p, s.tg) : [];
    if (bx.length) { await p.evaluate(y => window.scrollTo(0, Math.max(0, y)), Math.min(...bx.map(x => x.y)) - 110); await p.waitForTimeout(300); bx = await boxes(p, s.tg); }
    await p.screenshot({ path: `${__dirname}/shot-${s.id}.png` }); await p.close();
    meta[s.id] = bx.map(r => ({ x: r.x, y: r.y, w: r.width, h: r.height }));
    // 아이폰 틀 PNG(투명 배경)
    const dp = await b.newPage({ viewport: { width: 520, height: 1020 }, deviceScaleFactor: 2 });
    fs.writeFileSync(`${__dirname}/dev-${s.id}.html`, `<meta charset=utf-8><style>*{margin:0;box-sizing:border-box}body{background:transparent;width:520px;height:1020px;position:relative}
.iphone{position:absolute;left:22px;top:20px;width:476px;height:980px;border-radius:84px;background:linear-gradient(145deg,#d5d8dd,#8b9098 45%,#c3c6cc);padding:7px;box-shadow:0 22px 44px #11182740}
.bz{width:100%;height:100%;border-radius:78px;background:#0b0d11;padding:11px;position:relative}.sc{width:440px;height:944px;border-radius:68px;overflow:hidden;background:#fff;position:relative}.sc img{width:440px;display:block}
.island{position:absolute;left:50%;top:22px;width:122px;height:36px;margin-left:-61px;border-radius:30px;background:#000;z-index:4}.hbar{position:absolute;left:50%;bottom:10px;width:150px;height:6px;margin-left:-75px;border-radius:5px;background:#111827cc;z-index:4}.btn{position:absolute;width:5px;background:#9aa0a8;border-radius:3px}</style>
<div class=iphone><span class=btn style="left:-5px;top:190px;height:48px"></span><span class=btn style="left:-5px;top:270px;height:84px"></span><span class=btn style="left:-5px;top:370px;height:84px"></span><span class=btn style="right:-5px;top:300px;height:120px"></span><div class=bz><div class=sc><div class=island></div><img src="file://${__dirname}/shot-${s.id}.png"><div class=hbar></div></div></div></div>`);
    await dp.goto(`file://${__dirname}/dev-${s.id}.html`); await dp.waitForTimeout(500); await dp.screenshot({ path: `${__dirname}/phone-${s.id}.png`, omitBackground: true }); await dp.close();
    console.log(s.id, meta[s.id].length);
  }
  fs.writeFileSync(`${__dirname}/meta.json`, JSON.stringify({ meta, shots: SHOTS })); await b.close();
})();
