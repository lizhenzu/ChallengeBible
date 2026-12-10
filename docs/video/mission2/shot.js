// 실제 앱 화면(screens_video2 HTML)을 폰 크기(390x844 @3x) PNG 로 저장. 전체 길이(full) 도 저장.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const R = path.resolve(__dirname, '../../..'), WWW = R + '/src/ChallengeBible.Web/wwwroot', SC = R + '/docs/video/tools/screens_video2', OUT = __dirname + '/shots';
(async () => {
  const b = await chromium.launch();
  for (const [D, f] of [...fs.readdirSync(SC).map(f => [SC, f]), ...fs.readdirSync(__dirname + '/screens').map(f => [__dirname + '/screens', f])].filter(([, f]) => f.endsWith('.html'))) {
    const html = fs.readFileSync(D + '/' + f, 'utf8');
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
