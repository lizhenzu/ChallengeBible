// 영상 3(가족팀 · 친구팀): 실제 앱 화면(VideoDump3 가 저장한 HTML)을 캡처 → 아이폰 틀 PNG + 강조 위치 meta.json
// 환경 변수: SC(화면 HTML 폴더) · WWW(wwwroot) · OUT(출력)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const SC = process.env.SC, WWW = process.env.WWW, OUT = process.env.OUT; fs.mkdirSync(OUT, { recursive: true });
const H = { t01: 't01-팀찾기', t02: 't02-새가족팀', t03: 't03-친구팀찾기', t04: 't04-새친구팀', t05: 't05-팀보기-처음', t06: 't06-초대찾기', t07: 't07-초대찾기-결과', t08: 't08-구성원관리-보낸초대', t09: 't09-초대배너', t10: 't10-초대화면', t11: 't11-참여했어요',
  t15: 't15-팀보기', t16: 't16-다른팀', t17: 't17-구성원관리', t18: 't18-팀선물고르기', t19: 't19-고른뒤', t20: 't20-팀보기-선물함', t21: 't21-친구초대', t22: 't22-친구초대화면', t23: 't23-친구팀보기', t24: 't24-친구팀선물',
  t30: 't30-찾기결과', t31: 't31-합류신청', t32: 't32-신청보냈어요', t33: 't33-합류신청알림' };
// 선택자 규칙: 'css' · 'css@N'(N번째) · 'css^'(부모로 한 번) · 배열이면 여러 칸을 함께 강조
const LINK_MANAGE = 'a.tv-link[href$="/family-team/manage"]', GIFTCARD = 'section[aria-label="선물 고르기"]';
const SHOTS = {
  '1-1': [['t01', '.mh-tab a@2'], ['t01', '.fmt-kind'], ['t01', '.fmt-or a']],
  '1-2': [['t02', '.fmt-in'], ['t02', '.fmt-who'], ['t02', 'form .fmt-btn']],
  '1-3': [['t03', '.fmt-kind a@1'], ['t03', '.fmt-or a'], ['t04', ['.fmt-in', 'form .fmt-btn']]],
  '2-1': [['t05', '.tv-link@0'], ['t06', '.fmt-search'], ['t07', '.fmt-pick']],
  '2-2': [['t07', '.fmt-who'], ['t07', 'form .fmt-btn'], ['t08', '.fmt-sent']],
  '3-1': [['t09', '.jb-inv'], ['t09', '.jb-p'], ['t09', '.jb-g']],
  '3-2': [['t10', '.mi-top'], ['t10', '.mi-members'], ['t10', '.mi-p']],
  '3-3': [['t11', '.mi-done h2'], ['t11', '.mi-p']],
  '3-4': [['t30', '.fmt-team'], ['t31', '.fmt-btn'], ['t32', '.jb-steps']],
  '3-5': [['t33', '.jb-req'], ['t33', '.jb-acc']],
  '4-1': [['t15', '.tv-sum-r'], ['t15', '.tv-pts'], ['t15', '.tv-list@0^']],
  '4-2': [['t15', '.tv-cheer^^'], ['t15', '.tv-cheer']],
  '4-3': [['t15', 'a[href$="/family-team/others"]'], ['t16', '.tv-sort'], ['t16', '.tv-mine']],
  '4-4': [['t15', LINK_MANAGE], ['t17', '.fmt-mem li@0'], ['t17', '.fmt-off']],
  '5-1': [['t15', GIFTCARD], ['t15', '.tv-gift .tv-btn']],
  '5-2': [['t18', '.gk-sub'], ['t18', '.gk-grid'], ['t18', '.gk-mem']],
  '5-3': [['t19', '.gk-done h1'], ['t19', '.gk-steps'], ['t19', '.gk-plain']],
  '5-4': [['t20', '#box'], ['t20', '[data-tvpane="picked"]'], ['t20', '[data-tvtab="got"]']],
  '6-1': [['t21', '.fmt-search'], ['t21', '.fmt-pick'], ['t21', 'form .fmt-btn']],
  '6-2': [['t22', '.mi-top'], ['t22', '.mi-p']],
  '6-3': [['t23', GIFTCARD], ['t24', ['.gk-mine', '.gk-grid']], ['t24', '.gk-mem']],
  'home': [['t15', null]],
};
// 화면 HTML 에만 손대는 것(앱 코드는 그대로): ① 링크 모양 「합류 신청」 글자색이 어두워 안 보이는 것을 흰색으로 ② 초대 대상 역할을 엄마로
const tweak = (name, html) => {
  html = html.replace('</head>', '<style>a.fmt-btn:not(.line){color:#fff!important}</style></head>');
  if (name === 't07') html = html.replace(/(name="relation" value="Student") checked="checked"/, '$1').replace(/(name="relation" value="Mother")/, '$1 checked="checked"');
  return html;
};
async function mkPage(b, name) {
  const html = tweak(name, fs.readFileSync(`${SC}/${H[name]}.html`, 'utf8'));
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  await p.route('http://app.local/**', r => { const u = new URL(r.request().url()); if (u.pathname === '/page') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: html }); let f = path.join(WWW, decodeURIComponent(u.pathname)); if (!fs.existsSync(f)) f = f.replace(/\.[a-z0-9]{8,12}(\.\w+)$/, '$1'); if (fs.existsSync(f)) return r.fulfill({ body: fs.readFileSync(f), contentType: { '.css': 'text/css', '.js': 'application/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' }[path.extname(f)] || 'application/octet-stream' }); r.abort(); });
  await p.goto('http://app.local/page'); await p.waitForTimeout(500); return p;
}
const rectOf = (p, sel) => p.evaluate(sel => { let up = 0; while (sel.endsWith('^')) { up++; sel = sel.slice(0, -1); } let n = 0; const m = /@(\d+)$/.exec(sel); if (m) { n = +m[1]; sel = sel.slice(0, m.index); } let e = document.querySelectorAll(sel)[n]; if (!e) return null; while (up--) e = e.parentElement; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, sel);
(async () => {
  const b = await chromium.launch(); const meta = {};
  for (const [scene, steps] of Object.entries(SHOTS)) for (let k = 0; k < steps.length; k++) {
    const [h, selAny] = steps[k], id = `${scene}-${k + 1}`;
    const p = await mkPage(b, h); const sels = selAny == null ? [] : Array.isArray(selAny) ? selAny : [selAny];
    let boxes = [];
    for (const s of sels) { const bx = await rectOf(p, s); if (!bx) console.log('선택자 없음', id, s); else boxes.push(bx); }
    if (boxes.length) { const y0 = boxes[0].y; await p.evaluate(y => window.scrollTo(0, Math.max(0, y)), y0 - 150); await p.waitForTimeout(250); boxes = []; for (const s of sels) { const bx = await rectOf(p, s); if (bx) boxes.push(bx); } }
    await p.screenshot({ path: `${OUT}/shot-${id}.png` }); await p.close();
    meta[id] = boxes;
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
