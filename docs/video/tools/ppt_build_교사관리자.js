const pptxgen = require('pptxgenjs'); const fs = require('fs');
const SK='/root/.claude/skills/synced/b13d0882-e978-47f8-8569-0a3792260aa4_5f2f21b9-73be-4331-be9a-6a80e1557fd2/pptx';
const { applyTheme } = require(SK + '/scripts/apply_theme.js');
const U = require(process.env.CONTENT);
const G = '6B1E2E', DEEP = '3A0F1A', MINT = 'F3EAD8', INK = '2A1218', GRAY = '6E5A5F', LGRAY = 'B2A3A6', OR = 'E0132E', PANEL = 'EFE8DC', CARD = 'EAE0CE', ROW = 'F3EDE2';
const EX = ['20B058', '3878F0', 'E84088']; // 느낌표 색: 초록 · 파랑 · 분홍
const FONT = 'Pretendard';
const THEME = { name: '도전!!!성경미션', headFontFace: FONT, bodyFontFace: FONT, colors: { dk1: INK, lt1: 'FFFFFF', dk2: DEEP, lt2: PANEL, accent1: G, accent2: OR, accent3: 'D9B8A0', accent4: 'E0132E', accent5: GRAY, accent6: 'EFE1CE', hlink: G, folHlink: GRAY } };
const pres = new pptxgen(); pres.layout = 'LAYOUT_WIDE'; pres.title = '도전!!!성경미션 — 총무 업무(교사 · 관리자) 슬라이드'; pres.author = '도전!!!성경미션'; pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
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
  txt(opt.t2 || '성경미션', bx + 3 * bw + 2 * gap + 0.12 * em, 4 * cw + 0.2 * em, c2);
};
const logo = (s, dark) => brandShapes(s, 0.7, 0.3, 14, dark, { t2: '성경말씀' });
const LBL = { 'c-title': '제목', 'c-toc': '목차', 'c-s1': '업무 제목 카드', 'c-s2': '업무 제목 카드', 'c-s3': '업무 제목 카드', 'c-s4': '업무 제목 카드', 'c-s5': '제목 카드', 'c-sum': '요약' };
const M = JSON.parse(fs.readFileSync(process.env.OUT + '/meta.json', 'utf8'));
const total = U.reduce((a, u) => a + (u.kind === 'shot' ? u.steps.length : 1), 0); let CNT = 0;
const tag = (s, u, i, dark, sub) => s.addText(`${LBL[u.id] || '장면 ' + u.id}${sub ? ' · 단계 ' + sub : ''}  ·  ${CNT} / ${total}`, { x: 4.6, y: 0.38, w: 2.7, h: 0.3, align: 'right', fontFace: FONT, fontSize: 11, color: dark ? 'B79A8A' : LGRAY, margin: 0, isTextBox: true, objectName: '장면 번호' });
const chip = (s, text, y, dark) => { const w = 0.3 + text.length * 0.19; s.addShape(pres.ShapeType.roundRect, { x: 0.7, y, w, h: 0.38, rectRadius: 0.05, fill: { color: dark ? '5C1C2B' : G }, line: { type: 'none' } }); s.addText(text, { x: 0.7, y, w, h: 0.38, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 13, bold: true, color: 'FFFFFF', margin: 0, isTextBox: true }); };
const progress = (s, n) => { for (let i = 1; i <= 4; i++) s.addShape(pres.ShapeType.roundRect, { x: 0.7 + (i - 1) * 1.68, y: 7.18, w: 1.58, h: 0.06, rectRadius: 0.03, fill: { color: (n >= 5 || i <= n) ? G : 'E8DDCB' }, line: { type: 'none' }, objectName: `진행 ${i}` }); };
const SHD = () => ({ type: 'outer', color: '2A1218', opacity: 0.10, blur: 14, offset: 3, angle: 90 });
const numBlock = (s, x, y, w, h, color, text, pt) => {
  s.addShape(pres.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.06, fill: { color }, line: { type: 'none' } });
  s.addShape(pres.ShapeType.rect, { x: x + w / 2, y, w: w / 2, h, fill: { color }, line: { type: 'none' } });
  s.addText(text, { x, y, w, h, align: 'center', valign: 'middle', fontFace: FONT, fontSize: pt, bold: true, color: 'F2DFC0', margin: 0, isTextBox: true });
};
const narrBox = (s, u, x, w) => s.addText(u.lines.join(' '), { x, y: 6.5, w, h: 0.4, valign: 'middle', fontFace: FONT, fontSize: 9, color: LGRAY, margin: 0, isTextBox: true, objectName: '나레이션(작게)' });
const phone = (s, id, boxes) => {
  const H = 7.0, W = H * 520 / 1020, X = 7.9 + (5.43 - W) / 2, Y = 0.25, sc = H / 1020;
  s.addImage({ path: `${process.env.OUT}/phone-${id}.png`, x: X, y: Y, w: W, h: H, altText: `앱 화면 ${id}`, objectName: '아이폰 화면' });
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
const SUBS = { 1: '주일 아침에 한 번, 이름을 눌러요', 2: '수시로 열어 챙길 아이를 확인해요', 3: '곧 생일인 아이를 미리 봐요', 4: '선물을 사서 아이에게 전해요' };
const DESC = [['출석', '주일 아침 한 번'], ['챙길 아이', '수시로 열어 보기'], ['생일자 보기', '곧 생일인 아이 미리 보기'], ['선물 처리(구매)', '사서 전하기']];
const note = (u, extra) => `장면 ${u.id}\n나레이션(문장 순서):\n${u.lines.map((l, i) => `${i + 1}) ${l}`).join('\n')}\n${extra || ''}`;
const LIGHT = 'Pretendard Light';
const frame = (s) => {};  // 가장자리 얇은 액자 선은 쓰지 않음(2026-12-02 사용자)
const frameOld = (s) => s.addShape(pres.ShapeType.roundRect, { x: 0.19, y: 0.19, w: 12.95, h: 7.12, rectRadius: 0.04, fill: { color: 'FFFFFF', transparency: 100 }, line: { color: 'DBC8C6', width: 1 }, objectName: '액자' });
const progressC = (s, n) => { for (let i = 1; i <= 4; i++) s.addShape(pres.ShapeType.roundRect, { x: 3.35 + (i - 1) * 1.68, y: 7.0, w: 1.58, h: 0.06, rectRadius: 0.03, fill: { color: (n >= 5 || i <= n) ? G : 'E8DDCB' }, line: { type: 'none' }, objectName: `진행 ${i}` }); };
const tagNow = (s, x, y, w, h) => { s.addShape(pres.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.05, fill: { color: 'FFFFFF', transparency: 100 }, line: { color: OR, width: 1 } }); s.addText('지금', { x, y, w, h, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 11, bold: true, color: OR, margin: 0, isTextBox: true }); };
const panelRight = (s) => s.addShape(pres.ShapeType.rect, { x: 7.9, y: 0, w: 5.43, h: 7.5, fill: { color: PANEL }, line: { type: 'none' }, objectName: '오른쪽 면' });
U.forEach((u, i) => {
  const k = u.kind;
  if (k !== 'shot') CNT++;
  if (k === 'title') {
    const s = pres.addSlide({ masterName: 'CARDS' }); panelRight(s); logo(s, false); tag(s, u, i, false);
    s.addText('도전!!!성경미션 선생님을 환영해요.', { x: 0.7, y: 2.3, w: 7.0, h: 0.5, fontFace: FONT, fontSize: 18, color: GRAY, margin: 0, isTextBox: true });
    brandShapes(s, 0.7, 2.85, 56, false);
    s.addText('교사 · 관리자가 하는 일 4가지', { x: 0.7, y: 4.15, w: 6.8, h: 0.55, fontFace: FONT, fontSize: 24, color: '5A474C', margin: 0, isTextBox: true });
    narrBox(s, u, 0.7, 6.6, false);
    const H = 7.0, W = H * 520 / 1020; s.addImage({ path: `${process.env.OUT}/phone-home-1.png`, x: 7.9 + (5.43 - W) / 2, y: 0.25, w: W, h: H, altText: '앱 화면: 미션홈' });
    frame(s);
    s.addNotes(note(u, '연출: 제목이 아래에서 올라오며 나타남. 음성에서는 「도전 성경미션」으로 읽음'));
  } else if (k === 'toc') {
    const s = pres.addSlide({ masterName: 'CARDS' }); logo(s, false); tag(s, u, i);
    s.addText('도전!!!성경미션 선생님을 환영해요.', { x: 0.7, y: 1.0, w: 9, h: 0.4, fontFace: FONT, fontSize: 16, color: GRAY, margin: 0, isTextBox: true });
    s.addText([{ text: '교사 · 관리자 업무 4가지', options: { color: G } }], { x: 0.7, y: 1.4, w: 11.9, h: 0.9, fontFace: FONT, fontSize: 40, bold: true, margin: 0, isTextBox: true });
    DESC.forEach(([a2, b2], n) => {
      const x = 0.7 + n * 3.05; s.addShape(pres.ShapeType.roundRect, { x, y: 2.65, w: 2.85, h: 3.05, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: 'E8DDCB', width: 1 }, shadow: SHD(), objectName: `카드 ${n + 1}` });
      s.addText(`0${n + 1}`, { x: x + 0.3, y: 2.9, w: 2.2, h: 0.9, valign: 'middle', fontFace: LIGHT, fontSize: 46, color: G, margin: 0, isTextBox: true });
      s.addText(a2, { x: x + 0.3, y: 4.0, w: 2.5, h: 0.6, fontFace: FONT, fontSize: a2.length > 6 ? 21 : a2.length > 4 ? 26 : 30, bold: true, color: INK, margin: 0, isTextBox: true });
      s.addText(b2, { x: x + 0.3, y: 4.7, w: 2.4, h: 0.6, fontFace: FONT, fontSize: 15, color: GRAY, margin: 0, isTextBox: true });
    });
    narrBox(s, u, 0.7, 11.9, false);
    frame(s);
    s.addNotes(note(u, '연출: 카드 4장이 차례로 튀어나옴'));
  } else if (k === 'sec') {
    const n = u.n;

 const s = pres.addSlide({ masterName: 'CARDS' }); logo(s,false); tag(s,u,i,false);
    
    brandShapes(s, 5.15, 0.75, 22, false);
    const NAMES = ['출석', '챙길 아이', '생일자 보기', '선물 처리'];
    // 위 문구: MISSION 03 / 04 (양옆 가는 선)
    const eb = n <= 4 ? `업무  0${n} / 04` : 'BONUS';
    s.addText(eb, { x: 4.67, y: 1.55, w: 4.0, h: 0.4, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 15, bold: true, color: G, charSpacing: 5, margin: 0, isTextBox: true, objectName: '위 문구' });
    s.addText(NAMES[n - 1], { x: 1.5, y: 1.85, w: 10.33, h: 2.2, align: 'center', valign: 'middle', fontFace: FONT, fontSize: NAMES[n - 1].length <= 3 ? 130 : NAMES[n - 1].length <= 5 ? 100 : 76, bold: true, color: INK, margin: 0, isTextBox: true, objectName: '미션 이름' });
    s.addText(SUBS[n], { x: 1.5, y: 4.15, w: 10.33, h: 0.6, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 24, color: '5A474C', margin: 0, isTextBox: true });
    // 가로 단계 표시
    const items = NAMES.map(nm => ({ nm, w: 0.5 + 0.12 + nm.length * 0.26 + 0.1 })), conn = 0.45;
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
    s.addText(u.lines.join(' '), { x: 2.4, y: 6.3, w: 8.53, h: 0.4, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 9, color: LGRAY, margin: 0, isTextBox: true, objectName: '나레이션(작게)' });
    progressC(s, n);
    frame(s);
    s.addNotes(note(u, '연출: 큰 글자가 확대되며 등장, 아래 가로 단계에서 지금 업무 원이 커지고, 진행 막대가 한 칸 찬다'));

  } else if (k === 'kinds') {
    const s = pres.addSlide({ masterName: 'CARDS' }); logo(s, false); tag(s, u, i, false);
    s.addText('선물 종류', { x: 0.7, y: 1.0, w: 10, h: 0.5, fontFace: FONT, fontSize: 16, color: GRAY, margin: 0, isTextBox: true });
    s.addText('선물은 여덟 가지예요', { x: 0.7, y: 1.4, w: 11.9, h: 0.9, fontFace: FONT, fontSize: 40, bold: true, color: INK, margin: 0, isTextBox: true });
    u.kinds.forEach(([a2, b2], n) => {
      const x = 0.7 + (n % 4) * 3.05, y = 2.65 + Math.floor(n / 4) * 1.95;
      s.addShape(pres.ShapeType.roundRect, { x, y, w: 2.85, h: 1.75, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: 'E8DDCB', width: 1 }, shadow: SHD(), objectName: `선물 종류 ${n + 1}` });
      s.addText(`0${n + 1}`, { x: x + 0.3, y: y + 0.15, w: 1.5, h: 0.6, valign: 'middle', fontFace: LIGHT, fontSize: 28, color: G, margin: 0, isTextBox: true });
      s.addText(a2, { x: x + 0.3, y: y + 0.75, w: 2.4, h: 0.55, valign: 'middle', fontFace: FONT, fontSize: 26, bold: true, color: INK, margin: 0, isTextBox: true });
      s.addText(b2, { x: x + 0.3, y: y + 1.28, w: 2.4, h: 0.35, valign: 'middle', fontFace: FONT, fontSize: 13, color: GRAY, margin: 0, isTextBox: true });
    });
    narrBox(s, u, 0.7, 11.9, false); progress(s, u.n); frame(s);
    s.addNotes(note(u, '연출: 카드 8장이 차례로 나타남. 개인 · 가족팀 · 친구팀은 성경미션, 완독은 성경통독, 완필은 성경필사'));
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
    u.steps.forEach((stepName, j) => {
      CNT++; const s = pres.addSlide({ masterName: 'CARDS' }); logo(s, false); tag(s, u, i, false, `${j + 1}/${u.steps.length}`);
      panelRight(s); phone(s, `${u.id}-${j + 1}`, M[`${u.id}-${j + 1}`]);
      brandShapes(s, 0.7, 0.95, 40, false);
      const cm = null;
      const kws = [cm ? cm[2] + ' 미션' : u.chip, u.head.replace('<br>', ' ')];
      let cx = 0.7; kws.forEach((kw, q) => { const w = 0.5 + kw.length * 0.2;
        s.addShape(pres.ShapeType.roundRect, { x: cx, y: 2.3, w, h: 0.42, rectRadius: 0.21, fill: { color: q ? 'FFFFFF' : G }, line: { color: q ? 'E8DDCB' : G, width: 1 }, objectName: '키워드 칩' });
        s.addText(kw, { x: cx, y: 2.3, w, h: 0.42, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 14, bold: true, color: q ? G : 'FFFFFF', margin: 0, isTextBox: true }); cx += w + 0.15; });
      s.addShape(pres.ShapeType.line, { x: 0.7, y: 3.05, w: 6.6, h: 0, line: { color: 'E8DDCB', width: 1 } });
      s.addText('진행 순서', { x: 0.7, y: 3.2, w: 3, h: 0.3, fontFace: FONT, fontSize: 11, bold: true, color: LGRAY, margin: 0, isTextBox: true });
      const NOW = j, n3 = u.steps.length, ty = n3 === 3 ? [3.75, 4.6, 5.45] : [3.95, 5.05];
      s.addShape(pres.ShapeType.line, { x: 1.0, y: ty[0] + 0.3, w: 0, h: ty[n3 - 1] - ty[0], line: { color: 'E8DDCB', width: 2 }, objectName: '타임라인 선' });
      if (NOW > 0) s.addShape(pres.ShapeType.line, { x: 1.0, y: ty[0] + 0.3, w: 0, h: ty[NOW] - ty[0], line: { color: G, width: 2 }, objectName: '타임라인 진행' });
      u.steps.forEach((t, q) => {
        const st = q < NOW ? 'done' : q === NOW ? 'now' : 'wait', r = st === 'now' ? 0.36 : 0.3, y = ty[q] + 0.3 - r / 2;
        s.addShape(pres.ShapeType.ellipse, { x: 1.0 - r / 2, y, w: r, h: r, fill: { color: st === 'wait' ? 'FFFFFF' : G }, line: { color: st === 'wait' ? 'D8CCBB' : G, width: 1.5 }, objectName: `단계 점 ${q + 1}` });
        if (st === 'done') s.addText('✓', { x: 1.0 - r / 2, y, w: r, h: r, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 12, bold: true, color: 'FFFFFF', margin: 0, isTextBox: true });
        s.addText(t, { x: 1.55, y: ty[q], w: 5.5, h: 0.6, valign: 'middle', fontFace: FONT, fontSize: st === 'now' ? 24 : 18, bold: st === 'now', color: st === 'now' ? G : st === 'done' ? GRAY : 'B2A3A6', margin: 0, isTextBox: true, objectName: `단계 ${q + 1}` });
      });
      s.addText(u.lines.join(' '), { x: 0.7, y: 6.45, w: 6.6, h: 0.5, valign: 'middle', fontFace: FONT, fontSize: 9, color: LGRAY, margin: 0, isTextBox: true, objectName: '나레이션(작게)' });
      progress(s, u.n); frame(s);
      s.addNotes(`장면 ${u.id} · 단계 ${j + 1}/${n3}\n이 장의 나레이션: ${u.lines[j]}\n\n(장면 전체) ${u.lines.join(' ')}\n연출(영상): 단계 ${j + 1}에서 빨간 테두리가 화면의 해당 부분을 가리킴`);
    });
  }
});
(async () => { const f = process.env.OUT + '/../교사관리자_슬라이드.pptx'; await pres.writeFile({ fileName: f }); await applyTheme(f, THEME); console.log('ok', total); })();
