// 앱 화면에서 가리킬 곳의 위치(390 폭 기준 CSS px)를 boxes.json 으로 저장
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const R = path.resolve(__dirname, '../../..'), WWW = R + '/src/ChallengeBible.Web/wwwroot', SC = R + '/docs/video/tools/screens_video2';
const T = { '06-미션홈': [['카드', 'a.mh-m'], ['막대', '.mh-bars'], ['어제', '.mh-bars a[href*="date=2027-01-04"]']],
  '07-말씀': [['이야기', 't:오늘 이야기|section'], ['성경', 't:성경 읽기|section'], ['혼자', 't:혼자 읽었어요|button'], ['부모', 't:부모님께 읽어드렸어요|button']],
  '08-퀴즈': [['문제', 't:문제|section'], ['보기', 't:정답을 골라요|section'], ['남음', 't:1번 남았어요|*'], ['오답', 't:내가 고른 답|*']],
  '08b-퀴즈-정답': [['정답', 't:정답을 골라요|section'], ['해설', 't:해설|section']],
  '09-기도': [['기도문', 't:오늘의 기도문|section'], ['버튼', 'button.pick']],
  '09b-기도-완료': [['버튼', 'button.pick']], '10-암송': [['구절', 't:외울 구절|section'], ['암송', 't:암송했어요|button']],
  '10b-암송-완료': [['암송', 't:암송했어요|button'], ['주1', 't:한 주에 한 번|p']], '06c-미션홈-지난날-할수있음': [['안내', 'section.hDay']] };
(async () => {
  const b = await chromium.launch(); const out = {};
  for (const [n, list] of Object.entries(T)) {
    const html = fs.readFileSync(`${SC}/${n}.html`, 'utf8'); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    await p.route('http://app.local/**', r => { const u = new URL(r.request().url()); if (u.pathname === '/page') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: html }); let fp = path.join(WWW, decodeURIComponent(u.pathname)); if (!fs.existsSync(fp)) fp = fp.replace(/\.[a-z0-9]{10}\.(css|js)$/, '.$1'); return fs.existsSync(fp) ? r.fulfill({ path: fp }) : r.fulfill({ status: 404, body: '' }); });
    await p.goto('http://app.local/page'); await p.waitForTimeout(700); out[n] = { H: await p.evaluate(() => document.documentElement.scrollHeight) };
    for (const [k, s] of list) {
      let hs = [];
      if (s.startsWith('t:')) { const [t, up] = s.slice(2).split('|'); const loc = p.getByText(t, { exact: false }).first(); if (await loc.count()) { const h = await loc.elementHandle(); hs = [up === '*' ? h : await h.evaluateHandle((e, u) => e.closest(u) || e, up)]; } }
      else hs = await p.locator(s).elementHandles();
      out[n][k] = []; for (const h of hs) { const bb = await h.asElement()?.boundingBox(); if (bb) out[n][k].push([bb.x, bb.y + await p.evaluate(() => scrollY), bb.width, bb.height].map(v => Math.round(v))); }
    }
    await p.close();
  }
  fs.writeFileSync(__dirname + '/boxes.json', JSON.stringify(out, null, 1)); console.log(JSON.stringify(out)); await b.close();
})();
