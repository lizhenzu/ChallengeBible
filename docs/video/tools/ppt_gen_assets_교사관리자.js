// 실제 앱 화면(VideoDump 가 저장한 HTML)을 캡처 → 아이폰 틀 PNG + 강조 위치 meta.json  (2026-12-02)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const SC = process.env.SC, WWW = process.env.WWW, OUT = process.env.OUT; fs.mkdirSync(OUT, { recursive: true });
const A = '.wrap > section:nth-of-type', P = n => `${A}(${n})`;
const H = { a1: 'a1-챙길아이', a2: 'a2-출석', a3: 'a3-생일자-다가오는', a3b: 'a3b-생일자-월별', a3d: 'a3d-생일자-없음', a4: 'a4-선물처리', a4b: 'a4b-구매대상', a4c: 'a4c-구매완료', a4d: 'a4d-전달완료' };
// 선택자 규칙: 'css'  ·  'css@N'(N번째)  ·  'css^^'(부모로 두 번 올라감)
const SHOTS = {
  '1-1': [['a2', '.nvB .h'], ['a2', '.kid@0'], ['a2', '.tdTip']],
  '1-2': [['a2', '.tdSform'], ['a2', '#jumpH'], ['a2', '.jump']],
  '1-3': [['a2', '.prog'], ['a2', '.kid .kd@0'], ['a2', '.foot']],
  '2-1': [['a1', '.tn-bar'], ['a1', '.cf-hs'], ['a1', '.gcard-list']],
  '2-2': [['a1', '.gcard-hd@0'], ['a1', '.op@0']],
  '3-1': [['a3', '.cf-hs'], ['a3', '.bd-days'], ['a3', '.bd-sec@0']],
  '3-2': [['a3b', '.bd-chips@0'], ['a3d', '.bd-chips@0']],
  '3-3': [['a3', '.gcard-hd@5'], ['a3', '.cf-b.k'], ['a3', '.ds-link.lk']],
  '4-2': [['a4', '.cf-flow'], ['a4', '.gcard-list']],
  '4-3': [['a4b', '.cf-flow'], ['a4b', 'a.cf-b@0'], ['a4b', '.cf-b.p@0']],
  '4-4': [['a4c', '.cf-flow'], ['a4c', '.cf-b.p@0'], ['a4d', '.cf-flow']],
  'home': [['a1', null]],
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
    const NOSCROLL = ['2-1-1', '1-1-1'];  // 맨 위 머리줄 · 주일 날짜는 스크롤하지 않음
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
