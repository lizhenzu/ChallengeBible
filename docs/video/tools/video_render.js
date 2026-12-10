const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), cp = require('child_process');
const SP = path.resolve(__dirname, '..'), WWW = SP + '/wt/src/ChallengeBible.Web/wwwroot', SC = SP + '/screens2', OUT = path.resolve(__dirname, 'out'), ONLY = process.argv[2];
const FD = 'file://' + SP + '/fonts/node_modules/pretendard/dist/web/static/woff2';
fs.mkdirSync(OUT, { recursive: true });
const U = JSON.parse(fs.readFileSync(__dirname + '/units.json', 'utf8')), TL = JSON.parse(fs.readFileSync(__dirname + '/tl.json', 'utf8'));
const T = (t, up) => ({ t, up }), Q = sel => ({ sel });
const G = '#6B1E2E', CR = '#E0132E', INK = '#2A1218', GRAY = '#6E5A5F', LG = '#B2A3A6', CH = '#F2DFC0', EX = ['#20B058', '#3878F0', '#E84088'];
const SHOT = {
 '2-1': { h: '06-미션홈', tg: [Q('a.mh-m')], zoom: false, in: 'bottom' },
 '2-2': { h: '07-말씀', tg: [T('오늘 이야기', 'section'), T('성경 읽기', 'section')], in: 'left' },
 '2-3': { h: '07-말씀', tg: [T('혼자 읽었어요', 'button'), T('부모님께 읽어드렸어요', 'button')], in: 'bottom', tap: ['p2', .7], pts: 'p3', conf: ['p3', .1], stamp: ['참 잘했어요!', 'p3', .5] },
 '2-4': { h: '08-퀴즈', tg: [T('문제', 'section'), T('정답을 골라요', 'section')], in: 'top' },
 '2-5': { h: '08b-퀴즈-정답', tg: [T('정답!', 'section')], in: 'left', conf: ['p1', .9], stamp: ['정답!', 'p1', 1.4], burst: [.9, .1] },
 '2-6': { h: '08-퀴즈', tg: [T('1번 남았어요', 'H2')], in: 'right' },
 '2-7': { h: '09-기도', tg: [T('오늘의 기도문', 'section')], in: 'left' },
 '2-8': { h: '09-기도', tg: [Q('button.pick')], in: 'bottom', tapAll: ['p3', .3] },
 '2-9': { h: '09b-기도-완료', tg: [Q('button.pick')], in: 'right', tap: ['p1', .5], pts: 'p3' },
 '2-10': { h: '10-암송', tg: [T('외울 구절', 'section')], in: 'right' },
 '2-11': { h: '10-암송', tg: [T('암송했어요', 'button')], in: 'bottom', tap: ['p2', .6], pts: 'p3', conf: ['p3', .1] },
 '2-12': { h: '10b-암송-완료', tg: [T('한 주에 한 번', 'P.pnote')], in: 'top', stamp: ['주 1회', 'p3', .4] },
 '2-13': { h: '06-미션홈', tg: [Q('.mh-bars a[href*="date=2027-01-04"]')], in: 'left', tap: ['p2', 1.0] },
 '2-14': { h: '06c-미션홈-지난날-할수있음', tg: [Q('section.hDay')], in: 'right' },
};
const MISSIONS = ['말씀', '퀴즈', '기도', '암송'];
const SUBS = { 1: '읽고 버튼을 클릭해요', 2: '문제를 읽고 알맞은 답을 골라요', 3: '기도문을 읽고 기도해요', 4: '이번 주 구절을 소리 내어 외워요', 5: '놓친 날은 어떻게 할까요?' };
const faces = [[200, 'ExtraLight'], [300, 'Light'], [400, 'Regular'], [500, 'Medium'], [600, 'SemiBold'], [700, 'Bold'], [800, 'ExtraBold'], [900, 'Black']].map(([w, n]) => `@font-face{font-family:Pretendard;font-weight:${w};src:url('${FD}/Pretendard-${n}.woff2') format('woff2')}`).join('');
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
const t2 = n => n.toFixed(2) + 's';
const LOGO = `<div class=logo><span>도전</span><span class=bars>${EX.map(c => `<i style="--c:${c}"><b></b><u></u></i>`).join('')}</span><span class=g>성경미션</span></div>`;
const BASE = `${faces}*{margin:0;box-sizing:border-box}body{width:1920px;height:1080px;overflow:hidden;font-family:Pretendard,sans-serif;background:#F7F3EC;color:${INK};position:relative;letter-spacing:-.02em}
.frame{position:absolute;inset:26px;border:1px solid #6B1E2E33;border-radius:6px;pointer-events:none;z-index:20}
.logo{position:absolute;left:101px;top:43px;display:flex;align-items:center;gap:4px;font-weight:700;font-size:28px;color:#3E2A30;z-index:5}.logo .g{color:${G}}.bars{display:inline-flex;gap:4px;height:28px}.bars i{display:flex;flex-direction:column;justify-content:space-between;height:100%;width:6.5px}.bars b{display:block;height:68%;background:var(--c);border-radius:4px}.bars u{display:block;height:6.5px;background:var(--c);border-radius:4px}
.panel{position:absolute;left:1137px;top:0;width:783px;height:1080px;background:#EFE8DC}
@keyframes up{from{opacity:0;transform:translateY(50px)}to{opacity:1;transform:none}}@keyframes pop{0%{opacity:0;transform:scale(.6)}100%{opacity:1;transform:none}}@keyframes fin{from{opacity:0}to{opacity:1}}@keyframes fout{from{opacity:1}to{opacity:0}}@keyframes sl{from{opacity:0;transform:translateX(-90px)}to{opacity:1;transform:none}}
.prog4{position:absolute;display:flex;gap:14px;top:1008px}.prog4 i{width:228px;height:9px;border-radius:5px;background:#E8DDCB}.prog4 i.on{background:${G}}
.nar{position:absolute;background:#fff;border:1px solid #E8DDCB;border-radius:12px;box-shadow:0 14px 34px #4a1a2212;display:flex;align-items:center;padding:0 40px;font-size:30px;color:#3E2A30;z-index:6}.nar span{position:absolute;left:40px;right:40px;opacity:0}`;
const prog4 = (n, x) => `<div class=prog4 style="left:${x}px">${[1, 2, 3, 4].map(i => `<i class="${(n >= 5 || i <= n) ? 'on' : ''}"></i>`).join('')}</div>`;
// 문장 자막(카드): 각 문장이 나올 때 보였다가 다음 문장으로 바뀜
const narration = (tl, x, y, w, h) => `<div class=nar style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">${tl.lines.map((l, i) => { const s = l.start, e = i < tl.lines.length - 1 ? tl.lines[i + 1].start - 0.05 : tl.D - 0.4; return `<span style="animation:fin .3s ${t2(s)} forwards,fout .25s ${t2(e)} forwards">${l.text}</span>`; }).join('')}</div>`;
async function rec(b, id, html, D) {
  fs.writeFileSync(`${OUT}/${id}.html`, `<!doctype html><meta charset=utf-8>${html}`);
  fs.rmSync(`${OUT}/rec-${id}`, { recursive: true, force: true });
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir: `${OUT}/rec-${id}`, size: { width: 1920, height: 1080 } } });
  const pg = await ctx.newPage(); await pg.goto(`file://${OUT}/${id}.html`); await pg.waitForTimeout(D * 1000 + 700); await ctx.close();
  cp.execSync(`ffmpeg -y -loglevel error -ss 0.4 -i "${OUT}/rec-${id}/${fs.readdirSync(`${OUT}/rec-${id}`)[0]}" -t ${D} -r 30 -c:v libx264 -pix_fmt yuv420p -crf 18 -an "${OUT}/${id}.mp4"`);
  console.log('done', id);
}
const flyFrom = { bottom: 'translateY(900px) rotate(5deg)', top: 'translateY(-900px) rotate(-4deg)', left: 'translateX(-1300px) rotate(-6deg)', right: 'translateX(1300px) rotate(6deg)' };
const DEVICE = (innerHtml, inAnim) => `<div style="position:absolute;left:${1272 + 21.7}px;top:${36 + 19.8}px;transform:scale(.988);transform-origin:0 0;z-index:4;animation:${inAnim}"><div class=iphone><span class=btn style="left:-5px;top:190px;height:48px"></span><span class=btn style="left:-5px;top:270px;height:84px"></span><span class=btn style="left:-5px;top:370px;height:84px"></span><span class=btn style="right:-5px;top:300px;height:120px"></span><div class=bz><div class=sc><div class=island></div>${innerHtml}<div class=hbar></div></div></div></div></div>`;
const DEVCSS = `.iphone{width:476px;height:980px;border-radius:84px;background:linear-gradient(145deg,#d5d8dd,#8b9098 45%,#c3c6cc);padding:7px;box-shadow:0 30px 60px #2a121833}.bz{width:100%;height:100%;border-radius:78px;background:#0b0d11;padding:11px;position:relative}.sc{width:440px;height:944px;border-radius:68px;overflow:hidden;background:#fff;position:relative}
.island{position:absolute;left:50%;top:22px;width:122px;height:36px;margin-left:-61px;border-radius:30px;background:#000;z-index:6}.hbar{position:absolute;left:50%;bottom:10px;width:150px;height:6px;margin-left:-75px;border-radius:5px;background:#2A1218cc;z-index:6}.btn{position:absolute;width:5px;background:#9aa0a8;border-radius:3px}`;
(async () => {
  const b = await chromium.launch();
  for (const u of U) {
    if (ONLY && u.id !== ONLY) continue;
    const tl = TL[u.id], D = tl.D, L = tl.lines;
    if (u.kind === 'shot') {
      const cfg = SHOT[u.id];
      const p = await mkPage(b, fs.readFileSync(`${SC}/${cfg.h}.html`, 'utf8'));
      let bx = await boxes(p, cfg.tg);
      await p.evaluate(y => window.scrollTo(0, Math.max(0, y)), Math.min(...bx.map(x => x.y)) - 110); await p.waitForTimeout(300);
      bx = await boxes(p, cfg.tg);
      await p.screenshot({ path: `${OUT}/shot-${u.id}.png` }); await p.close();
      const k = 440 / 390, SW = 440, SH = 944, DX = 1272 + 21.7 + 18 * .988, DY = 36 + 19.8 + 18 * .988, ds = .988;
      const pad = 8, x0 = Math.min(...bx.map(x => x.x)) - pad, y0 = Math.min(...bx.map(x => x.y)) - pad, x1 = Math.max(...bx.map(x => x.x + x.width)) + pad, y1 = Math.max(...bx.map(x => x.y + x.height)) + pad;
      const uw = (x1 - x0) * k, uh = (y1 - y0) * k;
      const S = cfg.zoom === false ? 1 : Math.max(1.0, Math.min(2.4, .86 * SW / uw, .55 * SH / uh));
      const ccx = (x0 + x1) / 2 * k, ccy = (y0 + y1) / 2 * k, cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      const a = S === 1 ? 0 : cl(SW / 2 - S * ccx, SW - S * SW, 0), bb2 = S === 1 ? 0 : cl(SH * .38 - S * ccy, SH - S * SH, 0);
      const toStage = (x, y) => [DX + (a + S * x * k) * ds, DY + (bb2 + S * y * k) * ds];
      const p1 = L[0].start, p2 = L[1].start, p3 = L[2].start, ph = { p1, p2, p3 };
      const at = ([ph0, off]) => ph[ph0] + off;
      const first = bx[0], tp = [.6, .5];
      const tapPt = r => [(r.x + r.width * tp[0]) * k, (r.y + r.height * tp[1]) * k];
      const [tcx, tcy] = tapPt(first);
      const [stX, stY] = toStage(first.x + first.width * tp[0], first.y + first.height * tp[1]);
      const bp = cfg.burst ? toStage(first.x + first.width * cfg.burst[0], first.y + first.height * cfg.burst[1]) : [stX, stY];
      const zin0 = .7, zin1 = 1.9, zout = D - 1.0, pc = n => (n / D * 100).toFixed(2) + '%';
      const trimT = p1 + 0.3;
      const trims = bx.map((r, i) => `<rect class=tp style="animation-delay:${t2(trimT + i * .3)}" pathLength=1 x="${(r.x - 5) * k}" y="${(r.y - 5) * k}" width="${(r.width + 10) * k}" height="${(r.height + 10) * k}" rx="6"/>`).join('');
      const pul = bx.map(r => `<div class=pul style="left:${(r.x - 5) * k}px;top:${(r.y - 5) * k}px;width:${(r.width + 10) * k}px;height:${(r.height + 10) * k}px;animation-delay:${t2(trimT + 1.2)}"></div>`).join('');
      const tapList = cfg.tapAll ? bx.map((r, i) => [r, at(cfg.tapAll) + i * 1.0]) : cfg.tap ? [[first, at(cfg.tap)]] : [];
      const taps = tapList.map(([r, d0]) => { const [x, y] = tapPt(r); return `<div class=dot style="left:${x - 9}px;top:${y - 9}px;animation-delay:${t2(d0)}"></div><div class=ring style="left:${x - 9}px;top:${y - 9}px;animation-delay:${t2(d0 + .45)}"></div><div class="ring r2" style="left:${x - 9}px;top:${y - 9}px;animation-delay:${t2(d0 + .65)}"></div>`; }).join('');
      const COL = [G, CR, '#C9A66B', '#E8B4B8', INK];
      const conf = cfg.conf ? Array.from({ length: 24 }, (_, i) => { const an = i / 24 * Math.PI * 2, d = 170 + (i * 53) % 150; return `<div class=cp style="left:${bp[0]}px;top:${bp[1]}px;background:${COL[i % 5]};--dx:${Math.cos(an) * d}px;--dy:${Math.sin(an) * d - 40}px;--r:${(i * 97) % 720}deg;animation-delay:${t2(at(cfg.conf) + (i % 4) * .05)}"></div>`; }).join('') : '';
      const ptsY = Math.max(150, Math.min(900, stY - 40));
      const pts = cfg.pts ? `<div class=pt style="top:${ptsY}px;animation-delay:${t2(ph[cfg.pts] + .1)}">+1점</div>` : '';
      const stamp = cfg.stamp ? `<div class=stamp style="animation-delay:${t2(at(cfg.stamp.slice(1)))},${t2(D - .8)}">${cfg.stamp[0]}</div>` : '';
      const cm = /미션 (\d) · (.+)/.exec(u.chip);
      const bigTxt = cm ? `0${cm[1]}` : (u.n === 5 ? '보너스' : '미션홈');
      const small = cm ? `/ 04 · ${cm[2]} 미션` : (u.n === 5 ? '/ 지난 날 미션' : '/ 오늘의 미션');
      const bigPx = cm ? 112 : 76, bigW = cm ? 187 : (u.n === 5 ? 260 : 245);
      const phase = (kk) => { const s = L[kk - 1].start, e = kk < 3 ? L[kk].start - 0.05 : null; return `animation:fin .4s ${t2(s)} forwards${e ? `,fout .25s ${t2(e)} forwards` : ''}`; };
      const small2 = (kk) => { // 지난 · 다음 단계 작은 줄
        const rows = [1, 2, 3].filter(x => x !== kk).map(x => `<div><b style="color:${x < kk ? G : LG}">${x} ${x < kk ? '완료' : '대기'}</b>  <span style="color:${LG}">${u.steps[x - 1]}</span></div>`).join('');
        return `<div class=sm style="${phase(kk)}">${rows}</div>`; };
      const stepLayer = (kk) => `<div class=cur style="${phase(kk)}"><div class=sr><i>${kk}</i><b>${u.steps[kk - 1]}</b><em>지금</em></div><div class=sent>“${L[kk - 1].text}”</div></div>${small2(kk)}`;
      const seg = [0, 1, 2].map(j => `<i style="animation:segon .4s ${t2(L[j].start)} forwards"></i>`).join('');
      const html = `<style>${BASE}${DEVCSS}
.c1{position:absolute;left:101px;top:137px;width:950px;height:410px;background:#fff;border:1px solid #E8DDCB;border-radius:12px;box-shadow:0 14px 34px #4a1a2212;animation:sl .7s .15s both}.c2{position:absolute;left:101px;top:576px;width:950px;height:425px;background:#fff;border:1px solid #E8DDCB;border-radius:12px;box-shadow:0 14px 34px #4a1a2212;animation:sl .7s .3s both}
.bn{position:absolute;left:43px;top:6px;width:${bigW}px;height:136px;display:flex;align-items:center;font-size:${bigPx}px;font-weight:200;color:${G};letter-spacing:-.04em}.sn{position:absolute;left:${43 + bigW + 7}px;top:27px;height:70px;display:flex;align-items:center;font-size:34px;font-weight:700;color:${GRAY}}.cr{position:absolute;left:43px;top:151px;font-size:22px;color:${LG}}.hd{position:absolute;left:43px;top:186px;font-size:68px;font-weight:800;letter-spacing:-.045em;line-height:1.17;width:860px}
.seg{position:absolute;left:38px;top:34px;right:38px;display:flex;gap:14px}.seg i{flex:1;height:14px;border-radius:7px;background:#E8DDCB}@keyframes segon{to{background:${G}}}
.cur{position:absolute;left:38px;right:38px;top:72px;opacity:0}.sr{display:flex;align-items:center;gap:20px;height:64px}.sr i{font-style:normal;width:64px;height:64px;border-radius:8px;background:${G};color:${CH};display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:700}.sr b{font-size:30px;font-weight:700;color:${G}}.sr em{margin-left:auto;font-style:normal;font-size:22px;font-weight:700;color:${CR};border:2px solid ${CR};padding:5px 18px;border-radius:6px}
.sent{margin-top:34px;font-size:46px;font-weight:700;letter-spacing:-.04em;line-height:1.38;height:158px;display:flex;align-items:center}.sm{position:absolute;left:38px;top:330px;font-size:22px;display:flex;flex-direction:column;gap:12px;opacity:0}.sm b{font-weight:700}
.pan{position:absolute;left:1137px;top:0;width:783px;height:1080px;background:#EFE8DC}
.zm{position:absolute;left:0;top:0;width:${SW}px;height:${SH}px;transform-origin:0 0;animation:zm ${D}s ease-in-out forwards}.zm img{width:${SW}px;display:block}
@keyframes zm{0%,${pc(zin0)}{transform:none}${pc(zin1)},${pc(zout)}{transform:translate(${a}px,${bb2}px) scale(${S})}100%{transform:none}}
.spot{position:absolute;left:${x0 * k}px;top:${y0 * k}px;width:${uw}px;height:${uh}px;border-radius:6px;box-shadow:0 0 0 4000px #2A121877;opacity:0;animation:on ${D}s forwards}@keyframes on{0%,${pc(trimT - .2)}{opacity:0}${pc(trimT + .5)},${pc(zout)}{opacity:1}100%{opacity:0}}
svg{position:absolute;left:0;top:0;width:${SW}px;height:${SH}px;overflow:visible}.tp{fill:none;stroke:${CR};stroke-width:5;vector-effect:non-scaling-stroke;stroke-dasharray:1;stroke-dashoffset:1;opacity:0;animation:draw 1s ease-out forwards}@keyframes draw{0%{opacity:0}1%{opacity:1;stroke-dashoffset:1}100%{opacity:1;stroke-dashoffset:0}}
.pul{position:absolute;border-radius:6px;opacity:0;animation:pulse 1.4s ease-in-out infinite}@keyframes pulse{0%,100%{opacity:0;box-shadow:0 0 0 0 ${CR}88}50%{opacity:1;box-shadow:0 0 0 12px ${CR}00}}
.dot{position:absolute;width:16px;height:16px;border-radius:50%;background:${CR};box-shadow:0 0 0 3px #fff;opacity:0;animation:dot .5s forwards}@keyframes dot{0%{opacity:0;transform:scale(.2)}60%{opacity:1;transform:scale(1.3)}100%{opacity:1;transform:scale(1)}}
.ring{position:absolute;width:16px;height:16px;border-radius:50%;border:4px solid ${CR};opacity:0;animation:ring 1s ease-out forwards}.ring.r2{border-color:${G}}@keyframes ring{0%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(22)}}
.fx{position:absolute;inset:0;pointer-events:none;z-index:10}.cp{position:absolute;width:14px;height:22px;opacity:0;animation:cp 1.3s ease-out forwards}@keyframes cp{0%{opacity:1;transform:none}100%{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(var(--r))}}
.pt{position:absolute;left:1066px;padding:10px 26px;background:${G};color:${CH};font-weight:800;font-size:44px;border-radius:8px;box-shadow:0 8px 24px #0004;opacity:0;white-space:nowrap;animation:ptk 1.4s cubic-bezier(.2,1.5,.4,1) forwards}@keyframes ptk{0%{opacity:0;transform:translateY(30px) scale(.3)}40%{opacity:1;transform:translateY(-24px) scale(1.1)}100%{opacity:1;transform:translateY(-18px)}}
.stamp{position:absolute;left:1020px;top:790px;padding:10px 30px;border:6px solid ${CR};border-radius:8px;color:${CR};font-size:56px;font-weight:900;background:#fff;opacity:0;animation:stp .5s cubic-bezier(.2,1.6,.4,1) forwards,fout .4s forwards}@keyframes stp{0%{opacity:0;transform:rotate(-18deg) scale(5)}100%{opacity:1;transform:rotate(-7deg)}}
</style>
<div class=pan></div>${LOGO}
<div class=c1><div class=bn>${bigTxt}</div><div class=sn>${small}</div><div class=cr>${u.crumb}</div><div class=hd>${u.head.replace('<br>', '<br>')}</div></div>
<div class=c2><div class=seg>${seg}</div>${stepLayer(1)}${stepLayer(2)}${stepLayer(3)}</div>
${DEVICE(`<div class=zm><img src="file://${OUT}/shot-${u.id}.png"><div class=spot></div><svg viewBox="0 0 ${SW} ${SH}">${trims}</svg>${pul}${taps}</div>`, `fly 1.1s cubic-bezier(.18,1.3,.4,1) both`)}
<style>@keyframes fly{0%{opacity:0;transform:scale(.988) ${flyFrom[cfg.in]}}60%{opacity:1}100%{opacity:1;transform:scale(.988)}}</style>
<div class=fx>${conf}${pts}${stamp}</div>${prog4(u.n, 101)}<div class=frame></div>`;
      await rec(b, u.id, html, D);
    } else if (u.id === 'c-title') {
      const html = `<style>${BASE}${DEVCSS}.t0{position:absolute;left:101px;top:310px;font-size:40px;color:${GRAY};animation:up .6s .1s both}.t1{position:absolute;left:101px;top:380px;height:170px}.t2{position:absolute;left:101px;top:598px;font-size:48px;color:#5A474C;animation:up .7s .5s both}</style><div class=panel></div>${LOGO}
<div class=t0>처음이라면 이렇게 시작해요</div><div class=t1 style="animation:up .7s .25s both">${bigLogo(112)}</div><div class=t2>4가지 미션 자세히 알아봐요</div>
${DEVICE(`<img src="file://${OUT}/shot-home.png" style="width:440px;display:block">`, 'fly 1.1s cubic-bezier(.18,1.3,.4,1) both')}<style>@keyframes fly{0%{opacity:0;transform:scale(.988) translateY(900px) rotate(5deg)}60%{opacity:1}100%{opacity:1;transform:scale(.988)}}</style>
${narration(tl, 101, 871, 950, 137)}${prog4(0, 101)}<div class=frame></div>`;
      await rec(b, u.id, html, D);
    } else if (u.id === 'c-toc') {
      const s2 = L[1].start, d2 = L[1].dur;
      const cards = [['말씀', '읽고 버튼 클릭하기'], ['퀴즈', '문제 풀고 해설 보기'], ['기도', '기도하고 버튼 클릭하기'], ['암송', '외우고 암송했어요 클릭하기']].map(([a, c], n) => `<div class=cd style="left:${101 + n * 439}px;animation-delay:${t2(s2 + n * (d2 / 4))}"><div class=no>0${n + 1}</div><div class=nm>${a}</div><div class=ds>${c}</div></div>`).join('');
      const html = `<style>${BASE}.e1{position:absolute;left:101px;top:140px;font-size:32px;color:${GRAY};animation:up .6s .1s both}.e2{position:absolute;left:101px;top:196px;font-size:80px;font-weight:800;letter-spacing:-.04em;animation:up .6s .25s both}.e2 span{color:${G}}
.cd{position:absolute;top:382px;width:410px;height:439px;background:#fff;border:1px solid #E8DDCB;border-radius:12px;box-shadow:0 14px 34px #4a1a2212;opacity:0;animation:pop .6s cubic-bezier(.2,1.4,.4,1) forwards}.no{position:absolute;left:43px;top:36px;font-size:92px;font-weight:200;color:${G};letter-spacing:-.04em}.nm{position:absolute;left:43px;top:194px;font-size:60px;font-weight:800}.ds{position:absolute;left:43px;top:290px;font-size:30px;color:${GRAY}}</style>${LOGO}
<div class=e1>처음이라면 이렇게 시작해요</div><div class=e2>오늘 알아볼 <span>4가지 미션</span></div>${cards}${narration(tl, 101, 871, 1718, 137)}${prog4(0, 101)}<div class=frame></div>`;
      await rec(b, u.id, html, D);
    } else if (u.kind === 'sec') {
      const n = u.n, nm = n <= 4 ? MISSIONS[n - 1] : '지난 날 미션';
      const items = MISSIONS.map((m, j) => { const st = n >= 5 || j + 1 < n ? 'dn' : j + 1 === n ? 'on' : 'nx'; return { m, st, j }; });
      const itW = m => 72 + 17 + m.length * 43 + 14, conn = 86;
      const total = items.reduce((s, it) => s + itW(it.m), 0) + conn * 3;
      let x = (1920 - total) / 2;
      const step = items.map((it, j) => { const d = it.st === 'on' ? 90 : 72, html2 = `${j ? `<div class=ln style="left:${x - conn + 12}px;width:${conn - 24}px"></div>` : ''}<div class="c ${it.st}" style="left:${x}px;top:${770 - d / 2}px;width:${d}px;height:${d}px;animation-delay:${t2(.9 + j * .18)}">${j + 1}</div><div class="l ${it.st}" style="left:${x + d + 17}px;top:${770 - 26}px;animation-delay:${t2(.9 + j * .18)}">${it.m}</div>`; x += itW(it.m) + conn; return html2; }).join('');
      const html = `<style>${BASE}.eb{position:absolute;left:0;right:0;top:194px;text-align:center;font-size:22px;font-weight:700;color:${G};letter-spacing:.35em;animation:fin .6s .1s both}.hl{position:absolute;top:223px;width:223px;height:2px;background:#D8BFC2}.big{position:absolute;left:0;right:0;top:250px;height:320px;display:flex;align-items:center;justify-content:center;font-size:${n <= 4 ? 188 : 128}px;font-weight:800;letter-spacing:-.06em;animation:pop .8s .2s cubic-bezier(.2,1.4,.4,1) both}.sb{position:absolute;left:0;right:0;top:598px;text-align:center;font-size:36px;color:#5A474C;animation:up .6s .6s both}
.c{position:absolute;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;opacity:0;animation:pop .5s forwards}.c.dn{background:${G};color:${CH}}.c.on{background:${INK};color:${CH};font-size:30px;box-shadow:0 14px 30px #2a121844}.c.nx{background:#fff;border:2px solid #D9CDB8;color:${LG}}.l{position:absolute;font-size:28px;font-weight:600;line-height:52px;opacity:0;animation:fin .5s forwards}.l.on{font-size:34px;font-weight:800;color:${INK}}.l.dn{color:${GRAY}}.l.nx{color:${LG}}.ln{position:absolute;top:769px;height:2px;background:#D9CDB8}</style>${LOGO}
<div class=eb>${n <= 4 ? `MISSION  0${n} / 04` : 'BONUS'}</div><div class=hl style="left:${(1920 - 520) / 2 - 223 - 40}px"></div><div class=hl style="left:${(1920 + 520) / 2 + 40}px"></div><div class=big>${nm}</div><div class=sb>${SUBS[n]}</div>${step}${narration(tl, 346, 864, 1228, 118)}${prog4(n, 482)}<div class=frame></div>`;
      await rec(b, u.id, html, D);
    } else if (u.kind === 'sum') {
      const s2 = L[1].start, d2 = L[1].dur, s3 = L[2].start;
      const cards = [['말씀', '읽고 버튼 클릭하기'], ['퀴즈', '문제 풀고 해설 보기'], ['기도', '기도하고 버튼 클릭하기'], ['암송', '외우고 암송했어요 클릭하기']].map(([a, c], n) => `<div class=cd style="left:${101 + (n % 2) * 871}px;top:${317 + Math.floor(n / 2) * 266}px;animation-delay:${t2(s2 + n * (d2 / 4))}"><div class=no>0${n + 1}</div><div class=nm>${a}</div><div class=ds>${c}</div><div class=ok style="animation-delay:${t2(s3 + n * .25)}">완료</div></div>`).join('');
      const html = `<style>${BASE}.e2{position:absolute;left:101px;top:144px;font-size:80px;font-weight:800;letter-spacing:-.04em;animation:up .6s .15s both}
.cd{position:absolute;width:842px;height:238px;background:#fff;border:1px solid #E8DDCB;border-radius:12px;box-shadow:0 14px 34px #4a1a2212;opacity:0;animation:pop .6s cubic-bezier(.2,1.4,.4,1) forwards}.no{position:absolute;left:50px;top:0;height:238px;display:flex;align-items:center;font-size:84px;font-weight:200;color:${G};letter-spacing:-.04em}.nm{position:absolute;left:238px;top:46px;font-size:52px;font-weight:800}.ds{position:absolute;left:238px;top:137px;font-size:28px;color:${GRAY}}.ok{position:absolute;left:684px;top:53px;width:132px;height:132px;border-radius:50%;border:4px solid ${G};background:#fff;color:${G};font-size:28px;font-weight:800;display:flex;align-items:center;justify-content:center;opacity:0;animation:pop .5s cubic-bezier(.2,1.6,.4,1) forwards}</style>${LOGO}
<div class=e2>정리해 볼까요?</div>${cards}${narration(tl, 101, 871, 1718, 137)}${prog4(5, 101)}<div class=frame></div>`;
      await rec(b, u.id, html, D);
    }
  }
  await b.close();
})();
function bigLogo(px) { // 제목 슬라이드용 큰 로고(글자 + 둥근 막대)
  const bw = px * .24, gap = px * .13, h = px;
  const bars = EX.map(c => `<i style="width:${bw}px;height:${h}px;display:flex;flex-direction:column;justify-content:space-between"><b style="display:block;height:68%;background:${c};border-radius:${bw}px"></b><u style="display:block;height:${bw}px;background:${c};border-radius:${bw}px"></u></i>`).join('');
  return `<div style="display:flex;align-items:center;gap:${px * .1}px;font-size:${px}px;font-weight:800;letter-spacing:-.04em;line-height:1.3"><span style="color:#3E2A30">도전</span><span style="display:flex;gap:${gap}px;height:${h}px">${bars}</span><span style="color:${G}">성경미션</span></div>`;
}
