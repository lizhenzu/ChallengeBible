const { chromium } = require('playwright'); const fs = require('fs');
const O = 'out/';
const L = [];
const full = (n, sel, dsf = 2, extra = '') => L.push({ n, sel, dsf, full: true, extra });
const crop = (n, sel, dsf = 4, extra = '', pad = 6) => L.push({ n, sel, dsf, full: false, extra, pad });
full('03a_배경_깨끗한버전', '#bgbase', 2);
full('03b_격자무늬', '.grid', 2);
full('03c_별빛점', '#g_stars', 2);
full('03d_달빛', '#s_moon', 2);
full('03e_도전별_빛줄기와_빛무리', '#s_beams', 2);
full('03f_알약사이_점선', '#s_dots', 2);
full('03g_반짝임_별모양', '#s_spark', 2);
full('03h_유성', '#s_meteor', 2);
full('03z_배경_장식포함', '#bgbase,.grid,#g_stars,#s_moon,#s_beams,#s_dots,#s_spark,#s_meteor', 2);
const names = ['성경미션', '성경통독', '성경필사', '365축복기도'];
for (let i = 0; i < 4; i++) {
  const g = '#g_ph' + i, nm = names[i], k = i + 1;
  crop(`02_알약${k}_${nm}_글자포함`, g + ' .tag', 4, '.tag{box-shadow:none!important}');
  crop(`02_알약${k}_${nm}_글자없는알약`, g + ' .tag', 4, `.tag{box-shadow:none!important}#g_ph${i} .tag>span:last-child,#g_ph${i} .tag>span:last-child *{visibility:hidden!important}`);
  crop(`02_알약${k}_${nm}_설명문구`, g + ' .ds', 6, '', 4);
  L.push({ n: `02_알약${k}_${nm}_아이콘_원형바탕`, sel: g + ' .tag>span:first-child', dsf: 8, full: false, pad: 0, extra: '' });
  L.push({ n: `02_알약${k}_${nm}_아이콘`, sel: g + ' .tag>span:first-child>svg', dsf: 14, full: false, pad: 0, extra: '', svgOut: true });
}
crop('04a_제목_도전성경말씀플랫폼', '#g_title>div:nth-child(3)', 3, '', 10);
crop('04b_교회이름', '#g_title>div:nth-child(1),#g_title>div:nth-child(2)', 6, '', 6);
crop('04c_QR자리', '#g_title .qr', 6, '', 4);
crop('04d_가족팀_친구팀_띠', '#g_team>div', 4, '', 30);
crop('04e_영아부_장년부_일러스트줄', '#g_gens', 3, '', 6);
crop('04f_표어_하나의말씀하나의팀하나의도전', '#g_slogan', 3, '', 6);
(async () => {
  const b = await chromium.launch(); const html = 'file://' + process.cwd() + '/base.html';
  for (const l of L) {
    const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: l.dsf });
    await p.route(/^https?:/, r => r.abort()); await p.goto(html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
    await p.addStyleTag({ content: `html,body{background:transparent!important}body *{visibility:hidden!important}${l.sel.split(',').map(s => `${s},${s} *`).join(',')}{visibility:visible!important}${l.extra || ''}` });
    if (l.n.startsWith('03') && l.sel === '#bgbase') {}
    let opt = { path: O + l.n + '.png', omitBackground: true };
    if (l.full) opt.clip = { x: 0, y: 0, width: 1920, height: 1080 };
    else {
      const r = await p.evaluate(sel => { const els = [...document.querySelectorAll(sel)]; let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; els.forEach(e => { const r = e.getBoundingClientRect(); x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom); }); return { x0, y0, x1, y1 }; }, l.sel);
      const pd = l.pad ?? 6; opt.clip = { x: Math.max(0, r.x0 - pd), y: Math.max(0, r.y0 - pd), width: r.x1 - r.x0 + 2 * pd, height: r.y1 - r.y0 + 2 * pd };
      if (l.svgOut) { const sv = await p.evaluate(sel => document.querySelector(sel).outerHTML, l.sel); fs.writeFileSync(O + l.n + '.svg', sv.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')); }
    }
    await p.screenshot(opt); await p.close();
  }
  // 전체 합친 원본(최대 해상도 7680×4320)
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 4 }); await p.route(/^https?:/, r => r.abort());
  await p.goto(html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.screenshot({ path: O + '00_포스터_전체합친원본_7680x4320.png' }); await b.close(); console.log('done', L.length);
})();
