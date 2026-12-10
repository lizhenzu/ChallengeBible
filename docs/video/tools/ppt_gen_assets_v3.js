// 실제 앱 화면(VideoDump 가 저장한 HTML)을 캡처 → 아이폰 틀 PNG + 강조 위치 meta.json  (2026-12-02)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const SC = process.env.SC, WWW = process.env.WWW, OUT = process.env.OUT; fs.mkdirSync(OUT, { recursive: true });
const A = '.wrap > section:nth-of-type', P = n => `${A}(${n})`;
const H = { f06: 'f06-미션홈', z06: '06z-미션홈-오늘완료', c06: '06c-미션홈-지난날-할수있음', f07: 'f07-말씀', z07: '07z-말씀-완료', f08: 'f08-퀴즈', b08: '08-퀴즈', g08: '08b-퀴즈-정답', f09: 'f09-기도', z09: '09b-기도-완료', f10: 'f10-암송', z10: '10b-암송-완료' };
// 선택자 규칙: 'css'  ·  'css@N'(N번째)  ·  'css^^'(부모로 두 번 올라감)
const SHOTS = {
  '2-1': [['f06', '.mh-grid'], ['f06', '.mh-grid a.mh-m@0'], ['z06', '.mh-grid']],
  '2-2': [['f06', '.mh-grid a.mh-m@0'], ['f07', P(1)], ['f07', P(2)]],
  '2-3': [['f07', P(2)], ['f07', '.picks'], ['z07', '.picks']],
  '2-4': [['f08', P(1)], ['f08', '.qopts'], ['f08', '.qgo']],
  '2-5': [['g08', '.qopts > :nth-child(2)'], ['g08', 'p.msg.ok'], ['g08', P(3)]],
  '2-6': [['b08', '.qopts > :nth-child(1)'], ['b08', '.qopts'], ['b08', '.warn']],
  '2-7': [['f09', '.s-ptext'], ['f09', '.s-ptext']],
  '2-8': [['f09', P(3)], ['f09', '.picks']],
  '2-9': [['z09', '.picks > :nth-child(1)'], ['z09', P(3)]],
  '2-10': [['f10', '.rverse'], ['f10', '.rverse']],
  '2-11': [['f10', '.picks'], ['z10', '.picks']],
  '2-12': [['z10', '.picks'], ['z10', '.pnote'], ['z10', '.pnote']],
  '2-13': [['f06', '.mh-col^'], ['f06', '.mh-col@5'], ['c06', '.mh-grid']],
  '2-14': [['c06', '.tile^^'], ['c06', '.tile^^'], ['c06', '.mh-grid']],
  'home': [['f06', null]],
};
async function mkPage(b, html) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  await p.route('http://app.local/**', r => { const u = new URL(r.request().url()); if (u.pathname === '/page') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: html }); let f = path.join(WWW, decodeURIComponent(u.pathname)); if (!fs.existsSync(f)) f = f.replace(/\.[a-z0-9]{8,12}(\.\w+)$/, '$1'); if (fs.existsSync(f)) return r.fulfill({ body: fs.readFileSync(f), contentType: { '.css': 'text/css', '.js': 'application/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' }[path.extname(f)] || 'application/octet-stream' }); r.abort(); });
  await p.goto('http://app.local/page'); await p.waitForTimeout(500); return p;
}
const rectOf = (p, sel) => p.evaluate(sel => { let up = 0; while (sel.endsWith('^')) { up++; sel = sel.slice(0, -1); } let n = 0; const m = /@(\d+)$/.exec(sel); if (m) { n = +m[1]; sel = sel.slice(0, m.index); } let e = document.querySelectorAll(sel)[n]; if (!e) return null; while (up--) e = e.parentElement; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, sel);
(async () => {
  const b = await chromium.launch(); const meta = {};
  for (const [scene, steps] of Object.entries(SHOTS)) for (let k = 0; k < steps.length; k++) {
    const [h, sel] = steps[k], id = `${scene}-${k + 1}`;
    const p = await mkPage(b, fs.readFileSync(`${SC}/${H[h]}.html`, 'utf8'));
    let box = null;
    const NOSCROLL = ['2-13-1', '2-13-2'];  // 맨 위 헤더부터 최근 7일 그래프까지 한 화면에
    if (sel) { box = await rectOf(p, sel); if (!box) console.log('선택자 없음', id, sel); else if (!NOSCROLL.includes(id)) { await p.evaluate(y => window.scrollTo(0, Math.max(0, y)), box.y - 150); await p.waitForTimeout(250); box = await rectOf(p, sel); } }
    await p.screenshot({ path: `${OUT}/shot-${id}.png` }); await p.close();
    meta[id] = box ? [box] : [];
    const dp = await b.newPage({ viewport: { width: 520, height: 1020 }, deviceScaleFactor: 2 });
    fs.writeFileSync(`${OUT}/dev-${id}.html`, `<meta charset=utf-8><style>*{margin:0;box-sizing:border-box}body{background:transparent;width:520px;height:1020px;position:relative}
.iphone{position:absolute;left:22px;top:20px;width:476px;height:980px;border-radius:84px;background:linear-gradient(145deg,#d5d8dd,#8b9098 45%,#c3c6cc);padding:7px;box-shadow:0 22px 44px #11182740}
.bz{width:100%;height:100%;border-radius:78px;background:#0b0d11;padding:11px;position:relative}.sc{width:440px;height:944px;border-radius:68px;overflow:hidden;background:#fff;position:relative}.sc img{width:440px;display:block}
.island{position:absolute;left:50%;top:22px;width:122px;height:36px;margin-left:-61px;border-radius:30px;background:#000;z-index:4}.hbar{position:absolute;left:50%;bottom:10px;width:150px;height:6px;margin-left:-75px;border-radius:5px;background:#111827cc;z-index:4}.btn{position:absolute;width:5px;background:#9aa0a8;border-radius:3px}</style>
<div class=iphone><span class=btn style="left:-5px;top:190px;height:48px"></span><span class=btn style="left:-5px;top:270px;height:84px"></span><span class=btn style="left:-5px;top:370px;height:84px"></span><span class=btn style="right:-5px;top:300px;height:120px"></span><div class=bz><div class=sc><div class=island></div><img src="file://${OUT}/shot-${id}.png"><div class=hbar></div></div></div></div>`);
    await dp.goto(`file://${OUT}/dev-${id}.html`); await dp.waitForTimeout(400); await dp.screenshot({ path: `${OUT}/phone-${id}.png`, omitBackground: true }); await dp.close();
  }
  fs.writeFileSync(`${OUT}/meta.json`, JSON.stringify(meta)); await b.close(); console.log('shots', Object.keys(meta).length);
})();
