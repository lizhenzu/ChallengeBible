const pptxgen = require('pptxgenjs'); const fs = require('fs');
const SK = '/root/.claude/skills/synced/b13d0882-e978-47f8-8569-0a3792260aa4_5f2f21b9-73be-4331-be9a-6a80e1557fd2/pptx';
const { applyTheme } = require(SK + '/scripts/apply_theme.js');
const U = require('./content2.js'), M = JSON.parse(fs.readFileSync(__dirname + '/meta.json', 'utf8'));
const G = '6B1E2E', DEEP = '3A0F1A', MINT = 'F3EAD8', INK = '2A1218', GRAY = '6E5A5F', LGRAY = 'B2A3A6', OR = 'E0132E', PANEL = 'EFE8DC', CARD = 'EAE0CE', ROW = 'F3EDE2';
const EX = ['20B058', '3878F0', 'E84088']; // 느낌표 색: 초록 · 파랑 · 분홍
const FONT = 'Pretendard';
const THEME = { name: '도전!!!성경미션', headFontFace: FONT, bodyFontFace: FONT, colors: { dk1: INK, lt1: 'FFFFFF', dk2: DEEP, lt2: PANEL, accent1: G, accent2: OR, accent3: 'D9B8A0', accent4: 'E0132E', accent5: GRAY, accent6: 'EFE1CE', hlink: G, folHlink: GRAY } };
const pres = new pptxgen(); pres.layout = 'LAYOUT_WIDE'; pres.title = '도전!!!성경미션 — 영상 2 슬라이드(4가지 미션)'; pres.author = '도전!!!성경미션'; pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
pres.defineSlideMaster({ title: 'CONTENT', background: { color: 'FFFFFF' } });
pres.defineSlideMaster({ title: 'CARDS', background: { color: 'F7F3EC' } });
pres.defineSlideMaster({ title: 'DARK', background: { color: 'F7F3EC' } });
// 「도전!!!성경미션」: 느낌표 3개만 초록 · 파랑 · 분홍
const brandShapes = (s, x, y, pt, dark, opt = {}) => {
  const em = pt / 72, cw = 0.97 * em, H = em * 1.5, cy = y + H / 2;
  const c1 = opt.c1 || (dark ? 'FFFFFF' : '3E2A30'), c2 = opt.c2 || (dark ? 'F2DFC0' : G);
  const txt = (t, tx, w, c) => s.addText(t, { x: tx, y, w, h: H, valign: 'middle', align: 'left', wrap: false, fontFace: FONT, fontSize: pt, bold: true, color: c, margin: 0, isTextBox: true, objectName: '로고 글자' });
  txt('도전', x, 2 * cw + 0.1 * em, c1);
  const bx = x + 2 * cw + 0.12 * em, bw = 0.24 * em, gap = 0.13 * em, top = cy - em / 2;
  EX.forEach((c, i) => {
    const bxi = bx + i * (bw + gap);
    s.addShape(pres.ShapeType.roundRect, { x: bxi, y: top, w: bw, h: 0.68 * em, rectRadius: bw / 2, fill: { color: c }, line: { type: 'none' }, objectName: `로고 막대 ${i + 1}` });
    s.addShape(pres.ShapeType.ellipse, { x: bxi, y: top + em - bw, w: bw, h: bw, fill: { color: c }, line: { type: 'none' }, objectName: `로고 점 ${i + 1}` });
  });
  txt('성경미션', bx + 3 * bw + 2 * gap + 0.12 * em, 4 * cw + 0.2 * em, c2);
};
const logo = (s, dark) => brandShapes(s, 0.7, 0.3, 14, dark);
const LBL = { 'c-title': '제목', 'c-toc': '목차', 'c-s1': '미션 제목 카드', 'c-s2': '미션 제목 카드', 'c-s3': '미션 제목 카드', 'c-s4': '미션 제목 카드', 'c-s5': '제목 카드', 'c-sum': '요약' };
const total = U.length;
const tag = (s, u, i, dark) => s.addText(`${LBL[u.id] || '장면 ' + u.id}  ·  ${i + 1} / ${total}`, { x: 4.6, y: 0.38, w: 2.7, h: 0.3, align: 'right', fontFace: FONT, fontSize: 11, color: dark ? 'B79A8A' : LGRAY, margin: 0, isTextBox: true, objectName: '장면 번호' });
const chip = (s, text, y, dark) => { const w = 0.3 + text.length * 0.19; s.addShape(pres.ShapeType.roundRect, { x: 0.7, y, w, h: 0.38, rectRadius: 0.05, fill: { color: dark ? '5C1C2B' : G }, line: { type: 'none' } }); s.addText(text, { x: 0.7, y, w, h: 0.38, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 13, bold: true, color: 'FFFFFF', margin: 0, isTextBox: true }); };
const progress = (s, n) => { for (let i = 1; i <= 4; i++) s.addShape(pres.ShapeType.roundRect, { x: 0.7 + (i - 1) * 1.68, y: 7.18, w: 1.58, h: 0.06, rectRadius: 0.03, fill: { color: (n >= 5 || i <= n) ? G : 'E8DDCB' }, line: { type: 'none' }, objectName: `진행 ${i}` }); };
const SHD = () => ({ type: 'outer', color: '2A1218', opacity: 0.10, blur: 14, offset: 3, angle: 90 });
const numBlock = (s, x, y, w, h, color, text, pt) => {
  s.addShape(pres.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.06, fill: { color }, line: { type: 'none' } });
  s.addShape(pres.ShapeType.rect, { x: x + w / 2, y, w: w / 2, h, fill: { color }, line: { type: 'none' } });
  s.addText(text, { x, y, w, h, align: 'center', valign: 'middle', fontFace: FONT, fontSize: pt, bold: true, color: 'F2DFC0', margin: 0, isTextBox: true });
};
const narrBox = (s, u, x, w, dark) => {
  s.addShape(pres.ShapeType.roundRect, { x, y: 6.05, w, h: 0.95, rectRadius: 0.08, fill: { color: dark ? '4A1623' : 'FFFFFF' }, line: { type: 'none' }, shadow: dark ? undefined : SHD(), objectName: '나레이션 박스' });
  s.addShape(pres.ShapeType.roundRect, { x: x + 0.22, y: 6.05 + 0.325, w: 0.95, h: 0.3, rectRadius: 0.05, fill: { color: dark ? '6E2536' : G }, line: { type: 'none' } });
  s.addText('나레이션', { x: x + 0.22, y: 6.05 + 0.325, w: 0.95, h: 0.3, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 11, bold: true, color: 'FFFFFF', margin: 0, isTextBox: true });
  s.addText(u.lines.join(' '), { x: x + 1.37, y: 6.1, w: w - 1.6, h: 0.85, fontFace: FONT, valign: 'middle', fontSize: 14, color: dark ? 'FFFFFF' : '3E2A30', margin: 0, isTextBox: true, objectName: '나레이션' });
};
const phone = (s, id, boxes) => {
  const H = 7.0, W = H * 520 / 1020, X = 7.9 + (5.43 - W) / 2, Y = 0.25, sc = H / 1020;
  s.addImage({ path: `${__dirname}/phone-${id}.png`, x: X, y: Y, w: W, h: H, altText: `앱 화면 ${id}`, objectName: '아이폰 화면' });
  const k = 440 / 390;
  (boxes || []).forEach((b, i) => {
    const x = X + (40 + b.x * k - 4) * sc, y = Y + (38 + b.y * k - 4) * sc, w = (b.w * k + 8) * sc, h = (b.h * k + 8) * sc;
    const sx0 = X + 40 * sc, sx1 = X + 480 * sc, sy0 = Y + 38 * sc, sy1 = Y + 982 * sc;
    const x2 = Math.max(x, sx0 + .02), y2 = Math.max(y, sy0 + .02), r = Math.min(x + w, sx1 - .02), bt = Math.min(y + h, sy1 - .02);
    if (r - x2 < .05 || bt - y2 < .05) return;
    s.addShape(pres.ShapeType.roundRect, { x: x2, y: y2, w: r - x2, h: bt - y2, rectRadius: 0.04, fill: { color: 'FFFFFF', transparency: 100 }, line: { color: OR, width: 3 }, objectName: `강조 ${i + 1}` });
  });
};
const MISS = ['말씀', '퀴즈', '기도', '암송'];
const SUBS = { 1: '읽고 버튼을 클릭해요', 2: '문제를 읽고 알맞은 답을 골라요', 3: '기도문을 읽고 기도해요', 4: '이번 주 구절을 소리 내어 외워요', 5: '놓친 날은 어떻게 할까요?' };
const DESC = [['말씀', '읽고 버튼 클릭하기'], ['퀴즈', '문제 풀고 해설 보기'], ['기도', '기도하고 버튼 클릭하기'], ['암송', '외우고 암송했어요 클릭하기']];
const note = (u, extra) => `장면 ${u.id}\n나레이션(문장 순서):\n${u.lines.map((l, i) => `${i + 1}) ${l}`).join('\n')}\n${extra || ''}`;
const LIGHT = 'Pretendard Light';
const frame = (s) => s.addShape(pres.ShapeType.roundRect, { x: 0.19, y: 0.19, w: 12.95, h: 7.12, rectRadius: 0.04, fill: { color: 'FFFFFF', transparency: 100 }, line: { color: 'DBC8C6', width: 1 }, objectName: '액자' });
const progressC = (s, n) => { for (let i = 1; i <= 4; i++) s.addShape(pres.ShapeType.roundRect, { x: 3.35 + (i - 1) * 1.68, y: 7.0, w: 1.58, h: 0.06, rectRadius: 0.03, fill: { color: (n >= 5 || i <= n) ? G : 'E8DDCB' }, line: { type: 'none' }, objectName: `진행 ${i}` }); };
const tagNow = (s, x, y, w, h) => { s.addShape(pres.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.05, fill: { color: 'FFFFFF', transparency: 100 }, line: { color: OR, width: 1 } }); s.addText('지금', { x, y, w, h, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 11, bold: true, color: OR, margin: 0, isTextBox: true }); };
const panelRight = (s) => s.addShape(pres.ShapeType.rect, { x: 7.9, y: 0, w: 5.43, h: 7.5, fill: { color: PANEL }, line: { type: 'none' }, objectName: '오른쪽 면' });
U.forEach((u, i) => {
  const k = u.kind;
  if (k === 'title') {
    const s = pres.addSlide({ masterName: 'CARDS' }); panelRight(s); logo(s, false); tag(s, u, i, false);
    s.addText('처음이라면 이렇게 시작해요', { x: 0.7, y: 2.3, w: 6.8, h: 0.5, fontFace: FONT, fontSize: 20, color: GRAY, margin: 0, isTextBox: true });
    brandShapes(s, 0.7, 2.85, 56, false);
    s.addText('4가지 미션 자세히 알아봐요', { x: 0.7, y: 4.15, w: 6.8, h: 0.55, fontFace: FONT, fontSize: 24, color: '5A474C', margin: 0, isTextBox: true });
    narrBox(s, u, 0.7, 6.6, false);
    const H = 7.0, W = H * 520 / 1020; s.addImage({ path: `${__dirname}/phone-home.png`, x: 7.9 + (5.43 - W) / 2, y: 0.25, w: W, h: H, altText: '앱 화면: 미션홈' });
    frame(s);
    s.addNotes(note(u, '연출: 제목이 아래에서 올라오며 나타남. 음성에서는 「도전 성경미션」으로 읽음'));
  } else if (k === 'toc') {
    const s = pres.addSlide({ masterName: 'CARDS' }); logo(s, false); tag(s, u, i);
    s.addText('처음이라면 이렇게 시작해요', { x: 0.7, y: 1.0, w: 8, h: 0.4, fontFace: FONT, fontSize: 16, color: GRAY, margin: 0, isTextBox: true });
    s.addText([{ text: '오늘 알아볼 ', options: { color: INK } }, { text: '4가지 미션', options: { color: G } }], { x: 0.7, y: 1.4, w: 11.9, h: 0.9, fontFace: FONT, fontSize: 40, bold: true, margin: 0, isTextBox: true });
    DESC.forEach(([a2, b2], n) => {
      const x = 0.7 + n * 3.05; s.addShape(pres.ShapeType.roundRect, { x, y: 2.65, w: 2.85, h: 3.05, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: 'E8DDCB', width: 1 }, shadow: SHD(), objectName: `카드 ${n + 1}` });
      s.addText(`0${n + 1}`, { x: x + 0.3, y: 2.9, w: 2.2, h: 0.9, valign: 'middle', fontFace: LIGHT, fontSize: 46, color: G, margin: 0, isTextBox: true });
      s.addText(a2, { x: x + 0.3, y: 4.0, w: 2.3, h: 0.6, fontFace: FONT, fontSize: 30, bold: true, color: INK, margin: 0, isTextBox: true });
      s.addText(b2, { x: x + 0.3, y: 4.7, w: 2.4, h: 0.6, fontFace: FONT, fontSize: 15, color: GRAY, margin: 0, isTextBox: true });
    });
    narrBox(s, u, 0.7, 11.9, false);
    frame(s);
    s.addNotes(note(u, '연출: 카드 4장이 차례로 튀어나옴'));
  } else if (k === 'sec') {
    const n = u.n, s = pres.addSlide({ masterName: 'CARDS' }); logo(s, false); tag(s, u, i, false);
    const NAMES = ['말씀', '퀴즈', '기도', '암송'];
    // 위 문구: MISSION 03 / 04 (양옆 가는 선)
    const eb = n <= 4 ? `MISSION  0${n} / 04` : 'BONUS';
    s.addText(eb, { x: 4.67, y: 1.35, w: 4.0, h: 0.4, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 15, bold: true, color: G, charSpacing: 5, margin: 0, isTextBox: true, objectName: '위 문구' });
    s.addShape(pres.ShapeType.rect, { x: 2.9, y: 1.54, w: 1.55, h: 0.012, fill: { color: 'D8BFC2' }, line: { type: 'none' } });
    s.addShape(pres.ShapeType.rect, { x: 8.88, y: 1.54, w: 1.55, h: 0.012, fill: { color: 'D8BFC2' }, line: { type: 'none' } });
    s.addText(n <= 4 ? NAMES[n - 1] : '지난 날 미션', { x: 1.5, y: 1.85, w: 10.33, h: 2.2, align: 'center', valign: 'middle', fontFace: FONT, fontSize: n <= 4 ? 130 : 88, bold: true, color: INK, margin: 0, isTextBox: true, objectName: '미션 이름' });
    s.addText(SUBS[n], { x: 1.5, y: 4.15, w: 10.33, h: 0.6, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 24, color: '5A474C', margin: 0, isTextBox: true });
    // 가로 단계 표시
    const items = NAMES.map(nm => ({ nm, w: 0.5 + 0.12 + nm.length * 0.3 + 0.1 })), conn = 0.6;
    const total = items.reduce((a2, it) => a2 + it.w, 0) + conn * 3;
    let x = (13.333 - total) / 2;
    items.forEach((it, j) => {
      const st = n >= 5 || j + 1 < n ? 'dn' : j + 1 === n ? 'on' : 'nx', d = st === 'on' ? 0.62 : 0.5, cy = 5.35;
      if (j) { s.addShape(pres.ShapeType.rect, { x: x - conn + 0.08, y: cy - 0.005, w: conn - 0.16, h: 0.012, fill: { color: 'D9CDB8' }, line: { type: 'none' } }); }
      s.addShape(pres.ShapeType.ellipse, { x, y: cy - d / 2, w: d, h: d, fill: { color: st === 'dn' ? G : st === 'on' ? INK : 'FFFFFF' }, line: st === 'nx' ? { color: 'D9CDB8', width: 1.5 } : { type: 'none' }, shadow: st === 'on' ? { type: 'outer', color: '2A1218', opacity: 0.25, blur: 10, offset: 3, angle: 90 } : undefined, objectName: `단계 ${j + 1}` });
      s.addText(String(j + 1), { x, y: cy - d / 2, w: d, h: d, align: 'center', valign: 'middle', fontFace: FONT, fontSize: st === 'on' ? 17 : 14, bold: true, color: st === 'nx' ? 'B2A3A6' : 'F2DFC0', margin: 0, isTextBox: true });
      s.addText(it.nm, { x: x + d + 0.12, y: cy - 0.25, w: it.w - 0.5, h: 0.5, valign: 'middle', fontFace: FONT, fontSize: st === 'on' ? 20 : 17, bold: st === 'on', color: st === 'on' ? INK : st === 'dn' ? GRAY : 'B2A3A6', margin: 0, isTextBox: true });
      x += it.w + conn;
    });
    // 나레이션(가운데)
    s.addShape(pres.ShapeType.roundRect, { x: 2.4, y: 6.0, w: 8.53, h: 0.82, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: 'E8DDCB', width: 1 }, shadow: SHD(), objectName: '나레이션 박스' });
    s.addShape(pres.ShapeType.roundRect, { x: 2.65, y: 6.0 + 0.26, w: 0.95, h: 0.3, rectRadius: 0.05, fill: { color: G }, line: { type: 'none' } });
    s.addText('나레이션', { x: 2.65, y: 6.26, w: 0.95, h: 0.3, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 11, bold: true, color: 'F2DFC0', margin: 0, isTextBox: true });
    s.addText(u.lines.join(' '), { x: 3.85, y: 6.02, w: 6.9, h: 0.78, valign: 'middle', fontFace: FONT, fontSize: 14, color: '3E2A30', margin: 0, isTextBox: true, objectName: '나레이션' });
    progressC(s, n);
    frame(s);
    s.addNotes(note(u, '연출: 큰 글자가 확대되며 등장, 아래 가로 단계에서 지금 미션 원이 커지고, 진행 막대가 한 칸 찬다'));
  } else if (k === 'sum') {
    const s = pres.addSlide({ masterName: 'CARDS' }); logo(s, false); tag(s, u, i);
    s.addText('정리해 볼까요?', { x: 0.7, y: 1.0, w: 10, h: 1.0, fontFace: FONT, fontSize: 40, bold: true, color: INK, margin: 0, isTextBox: true });
    DESC.forEach(([a2, b2], n) => {
      const x = 0.7 + (n % 2) * 6.05, y = 2.2 + Math.floor(n / 2) * 1.85;
      s.addShape(pres.ShapeType.roundRect, { x, y, w: 5.85, h: 1.65, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: 'E8DDCB', width: 1 }, shadow: SHD(), objectName: `요약 카드 ${n + 1}` });
      s.addText(`0${n + 1}`, { x: x + 0.35, y: y + 0.2, w: 1.1, h: 1.25, valign: 'middle', fontFace: LIGHT, fontSize: 42, color: G, margin: 0, isTextBox: true });
      s.addText(a2, { x: x + 1.65, y: y + 0.32, w: 2.6, h: 0.6, fontFace: FONT, fontSize: 26, bold: true, color: INK, margin: 0, isTextBox: true });
      s.addText(b2, { x: x + 1.65, y: y + 0.95, w: 3.0, h: 0.4, fontFace: FONT, fontSize: 14, color: GRAY, margin: 0, isTextBox: true });
      s.addShape(pres.ShapeType.ellipse, { x: x + 4.75, y: y + 0.37, w: 0.92, h: 0.92, fill: { color: 'FFFFFF' }, line: { color: G, width: 2 }, objectName: `완료 ${n + 1}` });
      s.addText('완료', { x: x + 4.75, y: y + 0.37, w: 0.92, h: 0.92, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 14, bold: true, color: G, margin: 0, isTextBox: true });
    });
    narrBox(s, u, 0.7, 11.9, false); progress(s, 5);
    frame(s);
    s.addNotes(note(u, '연출: 카드 4장이 차례로 나타나고 「완료」 배지가 붙음'));
  } else {
    const s = pres.addSlide({ masterName: 'CARDS' }); logo(s, false); tag(s, u, i);
    panelRight(s);
    phone(s, u.old, M.meta[u.old]);
    s.addShape(pres.ShapeType.roundRect, { x: 0.7, y: 0.95, w: 6.6, h: 2.85, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: 'E8DDCB', width: 1 }, shadow: SHD(), objectName: '제목 카드' });
    const cm = /미션 (\d) · (.+)/.exec(u.chip);
    const bigTxt = cm ? `0${cm[1]}` : (u.n === 5 ? '보너스' : '미션홈');
    const small = cm ? `/ 04 · ${cm[2]} 미션` : (u.n === 5 ? '/ 지난 날 미션' : '/ 오늘의 미션');
    const bigPt = cm ? 56 : 38, bigW = cm ? 1.3 : (u.n === 5 ? 1.8 : 1.7);
    s.addText(bigTxt, { x: 1.0, y: 1.05, w: bigW, h: 0.95, valign: 'middle', fontFace: LIGHT, fontSize: bigPt, color: G, margin: 0, isTextBox: true, objectName: '큰 번호' });
    s.addText(small, { x: 1.0 + bigW + 0.05, y: 1.28, w: 3.7, h: 0.5, valign: 'middle', fontFace: FONT, fontSize: 17, bold: true, color: GRAY, margin: 0, isTextBox: true, objectName: '미션 이름' });
    s.addText(u.crumb, { x: 1.0, y: 2.0, w: 6.0, h: 0.28, fontFace: FONT, fontSize: 11, color: LGRAY, margin: 0, isTextBox: true, objectName: '경로' });
    s.addText(u.head.split('<br>').map((t, j, a2) => ({ text: t, options: { breakLine: j < a2.length - 1 } })), { x: 1.0, y: 2.3, w: 6.0, h: 1.35, fontFace: FONT, fontSize: 34, bold: true, color: INK, margin: 0, valign: 'top', isTextBox: true, objectName: '제목' });
    s.addShape(pres.ShapeType.roundRect, { x: 0.7, y: 4.0, w: 6.6, h: 2.95, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: 'E8DDCB', width: 1 }, shadow: SHD(), objectName: '지금 카드' });
    const sw = (6.04 - 0.2) / 3;
    [G, G, 'E8DDCB'].forEach((c, j) => s.addShape(pres.ShapeType.roundRect, { x: 0.98 + j * (sw + 0.1), y: 4.22, w: sw, h: 0.1, rectRadius: 0.05, fill: { color: c }, line: { type: 'none' }, objectName: `단계 막대 ${j + 1}` }));
    numBlock(s, 0.98, 4.5, 0.44, 0.44, G, '2', 18);
    s.addText(u.steps[1], { x: 1.55, y: 4.5, w: 4.3, h: 0.44, valign: 'middle', fontFace: FONT, fontSize: 15, bold: true, color: G, margin: 0, isTextBox: true, objectName: '지금 단계' });
    tagNow(s, 6.38, 4.58, 0.64, 0.28);
    s.addText(`“${u.lines[1]}”`, { x: 0.98, y: 5.1, w: 6.04, h: 1.1, valign: 'middle', fontFace: FONT, fontSize: 23, bold: true, color: INK, margin: 0, isTextBox: true, objectName: '지금 문장' });
    s.addText([{ text: '1 완료  ', options: { bold: true, color: G } }, { text: u.steps[0], options: { color: LGRAY } }], { x: 0.98, y: 6.3, w: 6.0, h: 0.27, fontFace: FONT, fontSize: 11, margin: 0, isTextBox: true, objectName: '지난 단계' });
    s.addText([{ text: '3 대기  ', options: { bold: true, color: LGRAY } }, { text: u.steps[2], options: { color: LGRAY } }], { x: 0.98, y: 6.58, w: 6.0, h: 0.27, fontFace: FONT, fontSize: 11, margin: 0, isTextBox: true, objectName: '다음 단계' });
    progress(s, u.n);
    frame(s);
    s.addNotes(note(u, `연출(영상): 한 장면 안에서 단계 1→2→3이 나레이션에 맞춰 차례로 켜짐(지금 단계 와인색 블록, 지난 단계 완료, 다음 단계 대기). 화면은 줌과 크림슨 테두리로 강조. 화면 자료: ${u.old}`));
  }
});
(async () => { const f = __dirname + '/영상2_슬라이드.pptx'; await pres.writeFile({ fileName: f }); await applyTheme(f, THEME); console.log('ok'); })();
