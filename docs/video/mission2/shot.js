// 실제 앱 화면(screens_video2 HTML)을 폰 크기(390x844 @3x) PNG 로 저장. 전체 길이(full) 도 저장.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const CHK = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='3.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5' stroke='%23000'/%3E%3C/svg%3E\")";
// 이모지 · 기호 글자(✓)는 쓰지 않는다: 가상요소 글자는 SVG 그림으로, 본문 글자는 뺀다
const clean = h => h.replace(/content:\s*"✓";/g, `content:""; display:inline-block; width:1em; height:1em; background:currentColor; -webkit-mask:${CHK} center/contain no-repeat; mask:${CHK} center/contain no-repeat;`).replace(/✓\s?/g, '').replace(/\s?→/g, '');
const R = path.resolve(__dirname, '../../..'), WWW = R + '/src/ChallengeBible.Web/wwwroot', SC = R + '/docs/video/tools/screens_video2', OUT = __dirname + '/shots';
(async () => {
  const b = await chromium.launch();
  for (const [D, f] of [...fs.readdirSync(SC).map(f => [SC, f]), ...fs.readdirSync(__dirname + '/screens').map(f => [__dirname + '/screens', f])].filter(([, f]) => f.endsWith('.html'))) {
    const html = clean(fs.readFileSync(D + '/' + f, 'utf8'));
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await p.route('http://app.local/**', r => {
      const u = new URL(r.request().url()); if (u.pathname === '/page') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
      let fp = path.join(WWW, decodeURIComponent(u.pathname));
      if (!fs.existsSync(fp)) fp = fp.replace(/\.[a-z0-9]{10}\.(css|js)$/, '.$1');
      return fs.existsSync(fp) ? r.fulfill({ path: fp }) : r.fulfill({ status: 404, body: '' });
    });
    await p.goto('http://app.local/page'); await p.waitForTimeout(900);
    const n = f.replace('.html', '');
    await p.screenshot({ path: `${OUT}/${n}.png` }); await p.screenshot({ path: `${OUT}/${n}_full.png`, fullPage: true });
    await p.close();
  }
  await b.close(); console.log('ok');
})();
