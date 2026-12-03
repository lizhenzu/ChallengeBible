const pptxgen = require('pptxgenjs'); const fs = require('fs');
const SK='/root/.claude/skills/synced/b13d0882-e978-47f8-8569-0a3792260aa4_5f2f21b9-73be-4331-be9a-6a80e1557fd2/pptx';
const { applyTheme } = require(SK + '/scripts/apply_theme.js');
const U = require(process.env.CONTENT);
const G = '6B1E2E', DEEP = '3A0F1A', MINT = 'F3EAD8', INK = '2A1218', GRAY = '6E5A5F', LGRAY = 'B2A3A6', OR = 'E0132E', PANEL = 'EFE8DC', CARD = 'EAE0CE', ROW = 'F3EDE2';
const EX = ['20B058', '3878F0', 'E84088']; // 느낌표 색: 초록 · 파랑 · 분홍
const FONT = 'Pretendard';
const THEME = { name: '도전!!!성경미션', headFontFace: FONT, bodyFontFace: FONT, colors: { dk1: INK, lt1: 'FFFFFF', dk2: DEEP, lt2: PANEL, accent1: G, accent2: OR, accent3: 'D9B8A0', accent4: 'E0132E', accent5: GRAY, accent6: 'EFE1CE', hlink: G, folHlink: GRAY } };
const pres = new pptxgen(); pres.layout = 'LAYOUT_WIDE'; pres.title = '도전!!!성경미션 — 영상 3 슬라이드(가족팀 · 친구팀)'; pres.author = '도전!!!성경미션'; pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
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
const LBL = { 'c-title': '제목', 'c-toc': '목차', 'c-s1': '대표장 1', 'c-s2': '대표장 2', 'c-s3': '대표장 3', 'c-s4': '대표장 4', 'c-s5': '대표장 5', 'c-i1': '개요 1', 'c-i2': '개요 2', 'c-sum': '요약' };
const NS = 5;  // 영상 3의 큰 주제 수
const M = JSON.parse(fs.readFileSync(process.env.OUT + '/meta.json', 'utf8'));
const total = U.reduce((a, u) => a + (u.kind === 'shot' ? u.steps.length : 1), 0); let CNT = 0;
const tag = (s, u, i, dark, sub) => s.addText(`${LBL[u.id] || '장면 ' + u.id}${sub ? ' · 단계 ' + sub : ''}  ·  ${CNT} / ${total}`, { x: 4.6, y: 0.38, w: 2.7, h: 0.3, align: 'right', fontFace: FONT, fontSize: 11, color: dark ? 'B79A8A' : LGRAY, margin: 0, isTextBox: true, objectName: '장면 번호' });
const chip = (s, text, y, dark) => { const w = 0.3 + text.length * 0.19; s.addShape(pres.ShapeType.roundRect, { x: 0.7, y, w, h: 0.38, rectRadius: 0.05, fill: { color: dark ? '5C1C2B' : G }, line: { type: 'none' } }); s.addText(text, { x: 0.7, y, w, h: 0.38, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 13, bold: true, color: 'FFFFFF', margin: 0, isTextBox: true }); };
const progress = (s, n) => { for (let i = 1; i <= NS; i++) s.addShape(pres.ShapeType.roundRect, { x: 0.7 + (i - 1) * 1.34, y: 7.18, w: 1.24, h: 0.06, rectRadius: 0.03, fill: { color: (n > NS || i <= n) ? G : 'E8DDCB' }, line: { type: 'none' }, objectName: `진행 ${i}` }); };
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
const TNAMES = ['팀 만들기', '팀원 초대하기', '초대 받고 들어가기', '가족팀 화면', '친구팀'];
const TSHORT = ['팀 만들기', '팀원 초대', '초대 받기', '가족팀 화면', '친구팀'];
const SUBS = { 1: '이름을 짓고 가족팀 · 친구팀을 만들어요', 2: '같이할 사람을 찾아 초대해요', 3: '초대를 받거나 신청해서 들어가요', 4: '우리 팀의 모습을 보고 순위도 구경해요', 5: '친구 한 명과 둘이서 함께해요' };
const DESC = [['팀 만들기', '가족팀 · 친구팀 만들기'], ['팀원 초대하기', '이름으로 찾아 초대하기'], ['초대 받고 들어가기', '수락 · 합류 신청'], ['가족팀 화면 보기', '구성원 · 순위 · 방장'], ['친구팀', '학생 둘이서 함께하기']];
const note = (u, extra) => `장면 ${u.id}\n나레이션(문장 순서):\n${u.lines.map((l, i) => `${i + 1}) ${l}`).join('\n')}\n${extra || ''}`;
const LIGHT = 'Pretendard Light';
const frame = (s) => {};  // 가장자리 얇은 액자 선은 쓰지 않음(2026-12-02 사용자)
const frameOld = (s) => s.addShape(pres.ShapeType.roundRect, { x: 0.19, y: 0.19, w: 12.95, h: 7.12, rectRadius: 0.04, fill: { color: 'FFFFFF', transparency: 100 }, line: { color: 'DBC8C6', width: 1 }, objectName: '액자' });
const progressC = (s, n) => { for (let i = 1; i <= NS; i++) s.addShape(pres.ShapeType.roundRect, { x: 3.49 + (i - 1) * 1.34, y: 7.0, w: 1.24, h: 0.06, rectRadius: 0.03, fill: { color: (n > NS || i <= n) ? G : 'E8DDCB' }, line: { type: 'none' }, objectName: `진행 ${i}` }); };
const tagNow = (s, x, y, w, h) => { s.addShape(pres.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.05, fill: { color: 'FFFFFF', transparency: 100 }, line: { color: OR, width: 1 } }); s.addText('지금', { x, y, w, h, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 11, bold: true, color: OR, margin: 0, isTextBox: true }); };
const panelRight = (s) => s.addShape(pres.ShapeType.rect, { x: 7.9, y: 0, w: 5.43, h: 7.5, fill: { color: PANEL }, line: { type: 'none' }, objectName: '오른쪽 면' });
U.forEach((u, i) => {
  const k = u.kind;
  if (k !== 'shot') CNT++;
  if (k === 'title') {
    const s = pres.addSlide({ masterName: 'CARDS' }); panelRight(s); logo(s, false); tag(s, u, i, false);
    s.addText('"거룩한 습관 만들기" 프로그램에 오심을 환영해요.', { x: 0.7, y: 2.3, w: 7.0, h: 0.5, fontFace: FONT, fontSize: 18, color: GRAY, margin: 0, isTextBox: true });
    brandShapes(s, 0.7, 2.85, 56, false);
    s.addText('가족팀 · 친구팀 함께해요', { x: 0.7, y: 4.15, w: 6.8, h: 0.55, fontFace: FONT, fontSize: 24, color: '5A474C', margin: 0, isTextBox: true });
    narrBox(s, u, 0.7, 6.6, false);
    const H = 7.0, W = H * 520 / 1020; s.addImage({ path: `${process.env.OUT}/phone-home-1.png`, x: 7.9 + (5.43 - W) / 2, y: 0.25, w: W, h: H, altText: '앱 화면: 미션홈' });
    frame(s);
    s.addNotes(note(u, '연출: 제목이 아래에서 올라오며 나타남. 음성에서는 「도전!!!성경미션」으로 읽음(앞 단계에서 정식 이름으로 확정)'));
  } else if (k === 'toc') {
    const s = pres.addSlide({ masterName: 'CARDS' }); logo(s, false); tag(s, u, i);
    s.addText('"거룩한 습관 만들기" 프로그램에 오심을 환영해요.', { x: 0.7, y: 1.0, w: 9, h: 0.4, fontFace: FONT, fontSize: 16, color: GRAY, margin: 0, isTextBox: true });
    s.addText([{ text: '오늘의 순서', options: { color: G } }], { x: 0.7, y: 1.4, w: 11.9, h: 0.9, fontFace: FONT, fontSize: 40, bold: true, margin: 0, isTextBox: true });
    DESC.forEach(([a2, b2], n) => {
      const x = 0.7 + n * 2.4, y = 2.7; s.addShape(pres.ShapeType.roundRect, { x, y, w: 2.2, h: 2.6, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: 'E8DDCB', width: 1 }, shadow: SHD(), objectName: `카드 ${n + 1}` });
      s.addText(`0${n + 1}`, { x: x + 0.25, y: y + 0.2, w: 1.7, h: 0.8, valign: 'middle', fontFace: LIGHT, fontSize: 40, color: G, margin: 0, isTextBox: true });
      s.addText(a2, { x: x + 0.25, y: y + 1.1, w: 1.8, h: 0.8, valign: 'top', fontFace: FONT, fontSize: 19, bold: true, color: INK, margin: 0, isTextBox: true });
      s.addText(b2, { x: x + 0.25, y: y + 1.95, w: 1.8, h: 0.5, valign: 'top', fontFace: FONT, fontSize: 12, color: GRAY, margin: 0, isTextBox: true });
      if (n < 4) s.addText('›', { x: x + 2.2, y: y + 1.0, w: 0.2, h: 0.5, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 22, color: 'B2A3A6', margin: 0, isTextBox: true });
    });
    narrBox(s, u, 0.7, 11.9, false);
    frame(s);
    s.addNotes(note(u, '연출: 카드 5장이 차례로 나타나고 사이 화살표가 이어짐'));
  } else if (k === 'info1') {
    const s = pres.addSlide({ masterName: 'CARDS' }); logo(s, false); tag(s, u, i);
    s.addText('팀이란?', { x: 0.7, y: 1.0, w: 10, h: 0.9, fontFace: FONT, fontSize: 40, bold: true, color: INK, margin: 0, isTextBox: true });
    s.addText('같은 부서 사람들이 함께 미션을 해 나가는 모임', { x: 0.7, y: 1.85, w: 11, h: 0.4, fontFace: FONT, fontSize: 16, color: GRAY, margin: 0, isTextBox: true });
    const ROWS = [['누가 들어가요', '학생 · 부모님 · 가족', '학생만'], ['만드는 사람', '참여자 누구나', '학생'], ['내 역할', '엄마 · 아빠 · 학생 등 고르기', '고르지 않아요'], ['함께하는 사람', '가족 모두', '학생 두 명까지']];
    [['가족팀', '가족과 함께', 0], ['친구팀', '친구와 둘이서', 1]].forEach(([nm, sub, c], q) => {
      const x = 0.7 + q * 6.05;
      s.addShape(pres.ShapeType.roundRect, { x, y: 2.5, w: 5.85, h: 3.45, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: 'E8DDCB', width: 1 }, shadow: SHD(), objectName: `${nm} 카드` });
      s.addShape(pres.ShapeType.roundRect, { x: x + 0.35, y: 2.75, w: 1.3, h: 0.42, rectRadius: 0.21, fill: { color: G }, line: { type: 'none' } });
      s.addText(nm, { x: x + 0.35, y: 2.75, w: 1.3, h: 0.42, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 14, bold: true, color: 'FFFFFF', margin: 0, isTextBox: true });
      s.addText(sub, { x: x + 1.85, y: 2.75, w: 3.7, h: 0.42, valign: 'middle', fontFace: FONT, fontSize: 18, bold: true, color: INK, margin: 0, isTextBox: true });
      ROWS.forEach((r, n) => {
        const y = 3.45 + n * 0.62;
        s.addShape(pres.ShapeType.line, { x: x + 0.35, y: y - 0.06, w: 5.15, h: 0, line: { color: 'EFE8DC', width: 1 } });
        s.addText(r[0], { x: x + 0.35, y, w: 1.9, h: 0.5, valign: 'middle', fontFace: FONT, fontSize: 13, color: GRAY, margin: 0, isTextBox: true });
        s.addText(r[1 + c], { x: x + 2.3, y, w: 3.3, h: 0.5, valign: 'middle', fontFace: FONT, fontSize: 15, bold: true, color: INK, margin: 0, isTextBox: true });
      });
    });
    s.addShape(pres.ShapeType.roundRect, { x: 0.7, y: 6.15, w: 11.9, h: 0.55, rectRadius: 0.06, fill: { color: 'F3EAD8' }, line: { type: 'none' } });
    s.addText('같은 부서 안에서  ·  한 사람은 한 팀에만  ·  점수는 팀원이 함께 모아요', { x: 0.7, y: 6.15, w: 11.9, h: 0.55, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 15, bold: true, color: G, margin: 0, isTextBox: true });
    narrBox(s, u, 0.7, 11.9, false); frame(s);
    s.addNotes(note(u, '연출: 두 카드가 차례로 나타나고 아래 공통 띠가 마지막에 나타남'));
  } else if (k === 'info2') {
    const s = pres.addSlide({ masterName: 'CARDS' }); logo(s, false); tag(s, u, i);
    s.addText('팀에 들어가는 길', { x: 0.7, y: 1.0, w: 10, h: 0.9, fontFace: FONT, fontSize: 40, bold: true, color: INK, margin: 0, isTextBox: true });
    s.addText('두 가지 중 하나로 팀원이 돼요', { x: 0.7, y: 1.85, w: 11, h: 0.4, fontFace: FONT, fontSize: 16, color: GRAY, margin: 0, isTextBox: true });
    const PATHS = [['길 1', '내가 새 팀 만들기', ['새 팀 만들기', '내가 방장', '팀원 초대하기', '상대가 수락하면 팀원']], ['길 2', '초대받거나 신청하기', ['초대받기 또는 팀 찾기', '「수락」 또는 「합류 신청」', '팀원이 수락하면 팀원']]];
    PATHS.forEach(([lab, ttl, st], q) => {
      const y = 2.55 + q * 2.05;
      s.addShape(pres.ShapeType.roundRect, { x: 0.7, y, w: 11.9, h: 1.85, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: 'E8DDCB', width: 1 }, shadow: SHD(), objectName: `${lab} 카드` });
      s.addText(lab, { x: 1.0, y: y + 0.2, w: 1.6, h: 0.4, fontFace: FONT, fontSize: 13, bold: true, color: G, charSpacing: 3, margin: 0, isTextBox: true });
      s.addText(ttl, { x: 1.0, y: y + 0.6, w: 2.6, h: 0.9, valign: 'top', fontFace: FONT, fontSize: 21, bold: true, color: INK, margin: 0, isTextBox: true });
      const w = st.length === 4 ? 1.9 : 2.55, gap = 0.3;
      st.forEach((t, n) => {
        const x = 3.6 + n * (w + gap);
        s.addShape(pres.ShapeType.roundRect, { x, y: y + 0.45, w, h: 0.95, rectRadius: 0.06, fill: { color: n === st.length - 1 ? G : 'F3EDE2' }, line: { type: 'none' } });
        s.addText(t, { x: x + 0.1, y: y + 0.45, w: w - 0.2, h: 0.95, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 14, bold: true, color: n === st.length - 1 ? 'FFFFFF' : INK, margin: 0, isTextBox: true });
        if (n < st.length - 1) s.addText('›', { x: x + w, y: y + 0.45, w: gap, h: 0.95, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 22, color: 'B2A3A6', margin: 0, isTextBox: true });
      });
    });
    narrBox(s, u, 0.7, 11.9, false); frame(s);
    s.addNotes(note(u, '연출: 길 1 · 길 2 카드가 차례로 나타나고 단계 칸이 왼쪽부터 이어짐'));
  } else if (k === 'sec') {
    const n = u.n;

 const s = pres.addSlide({ masterName: 'CARDS' }); logo(s,false); tag(s,u,i,false);
    
    brandShapes(s, 5.15, 0.75, 22, false);
    const NAMES = TSHORT;
    // 위 문구: MISSION 03 / 04 (양옆 가는 선)
    const eb = `PART  0${n} / 0${NS}`;
    s.addText(eb, { x: 4.67, y: 1.55, w: 4.0, h: 0.4, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 15, bold: true, color: G, charSpacing: 5, margin: 0, isTextBox: true, objectName: '위 문구' });
    const tn = TNAMES[n - 1], tsz = tn.length <= 4 ? 120 : tn.length <= 6 ? 96 : tn.length <= 8 ? 80 : 64;
    s.addText(tn, { x: 0.8, y: 1.85, w: 11.73, h: 2.2, align: 'center', valign: 'middle', fontFace: FONT, fontSize: tsz, bold: true, color: INK, margin: 0, isTextBox: true, objectName: '미션 이름' });
    s.addText(SUBS[n], { x: 1.5, y: 4.15, w: 10.33, h: 0.6, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 24, color: '5A474C', margin: 0, isTextBox: true });
    // 가로 단계 표시
    const items = NAMES.map(nm => ({ nm, w: 0.5 + 0.12 + nm.length * 0.26 + 0.1 })), conn = 0.3;
    const total = items.reduce((a2, it) => a2 + it.w, 0) + conn * 3;
    let x = (13.333 - total) / 2;
    items.forEach((it, j) => {
      const st = j + 1 < n ? 'dn' : j + 1 === n ? 'on' : 'nx', d = st === 'on' ? 0.62 : 0.5, cy = 5.35;
      if (j) { s.addShape(pres.ShapeType.rect, { x: x - conn + 0.08, y: cy - 0.005, w: conn - 0.16, h: 0.012, fill: { color: 'D9CDB8' }, line: { type: 'none' } }); }
      s.addShape(pres.ShapeType.ellipse, { x, y: cy - d / 2, w: d, h: d, fill: { color: st === 'dn' ? G : st === 'on' ? INK : 'FFFFFF' }, line: st === 'nx' ? { color: 'D9CDB8', width: 1.5 } : { type: 'none' }, shadow: st === 'on' ? { type: 'outer', color: '2A1218', opacity: 0.25, blur: 10, offset: 3, angle: 90 } : undefined, objectName: `단계 ${j + 1}` });
      s.addText(String(j + 1), { x, y: cy - d / 2, w: d, h: d, align: 'center', valign: 'middle', fontFace: FONT, fontSize: st === 'on' ? 17 : 14, bold: true, color: st === 'nx' ? 'B2A3A6' : 'F2DFC0', margin: 0, isTextBox: true });
      s.addText(it.nm, { x: x + d + 0.12, y: cy - 0.25, w: it.w - 0.5, h: 0.5, valign: 'middle', fontFace: FONT, fontSize: st === 'on' ? 18 : 15, bold: st === 'on', color: st === 'on' ? INK : st === 'dn' ? GRAY : 'B2A3A6', margin: 0, isTextBox: true });
      x += it.w + conn;
    });
    s.addText(u.lines.join(' '), { x: 2.4, y: 6.3, w: 8.53, h: 0.4, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 9, color: LGRAY, margin: 0, isTextBox: true, objectName: '나레이션(작게)' });
    progressC(s, n);
    frame(s);
    s.addNotes(note(u, '연출: 큰 글자가 확대되며 등장, 아래 가로 단계에서 지금 미션 원이 커지고, 진행 막대가 한 칸 찬다'));

  } else if (k === 'sum') {
    const s = pres.addSlide({ masterName: 'CARDS' }); logo(s, false); tag(s, u, i);
    s.addText('정리해 볼까요?', { x: 0.7, y: 0.9, w: 10, h: 0.9, fontFace: FONT, fontSize: 36, bold: true, color: INK, margin: 0, isTextBox: true });
    DESC.forEach(([a2, b2], n) => {
      const x = n === 4 ? 3.74 : 0.7 + (n % 2) * 6.05, y = 1.95 + Math.floor(n / 2) * 1.5;
      s.addShape(pres.ShapeType.roundRect, { x, y, w: 5.85, h: 1.35, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: 'E8DDCB', width: 1 }, shadow: SHD(), objectName: `요약 카드 ${n + 1}` });
      s.addText(`0${n + 1}`, { x: x + 0.3, y: y + 0.1, w: 1.0, h: 1.15, valign: 'middle', fontFace: LIGHT, fontSize: 36, color: G, margin: 0, isTextBox: true });
      s.addText(a2, { x: x + 1.4, y: y + 0.22, w: 3.2, h: 0.5, fontFace: FONT, fontSize: 21, bold: true, color: INK, margin: 0, isTextBox: true });
      s.addText(b2, { x: x + 1.4, y: y + 0.77, w: 3.2, h: 0.35, fontFace: FONT, fontSize: 13, color: GRAY, margin: 0, isTextBox: true });
      s.addShape(pres.ShapeType.ellipse, { x: x + 4.85, y: y + 0.3, w: 0.78, h: 0.78, fill: { color: 'FFFFFF' }, line: { color: G, width: 2 }, objectName: `완료 ${n + 1}` });
      s.addText('완료', { x: x + 4.85, y: y + 0.3, w: 0.78, h: 0.78, align: 'center', valign: 'middle', fontFace: FONT, fontSize: 13, bold: true, color: G, margin: 0, isTextBox: true });
    });
    narrBox(s, u, 0.7, 11.9, false); progress(s, NS + 1);
    frame(s);
    s.addNotes(note(u, '연출: 카드 6장이 차례로 나타나고 「완료」 배지가 붙음'));
  } else {
    u.steps.forEach((stepName, j) => {
      CNT++; const s = pres.addSlide({ masterName: 'CARDS' }); logo(s, false); tag(s, u, i, false, `${j + 1}/${u.steps.length}`);
      panelRight(s); phone(s, `${u.id}-${j + 1}`, M[`${u.id}-${j + 1}`]);
      brandShapes(s, 0.7, 0.95, 40, false);
      const kws = [u.chip, u.head.replace('<br>', ' ')];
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
        s.addText(t, { x: 1.55, y: ty[q], w: 5.7, h: 0.7, valign: 'middle', fontFace: FONT, fontSize: (st === 'now' ? (t.length > 16 ? 18 : t.length > 12 ? 21 : 24) : (t.length > 16 ? 14 : 17)), bold: st === 'now', color: st === 'now' ? G : st === 'done' ? GRAY : 'B2A3A6', margin: 0, isTextBox: true, objectName: `단계 ${q + 1}` });
      });
      s.addText(u.lines.join(' '), { x: 0.7, y: 6.45, w: 6.6, h: 0.5, valign: 'middle', fontFace: FONT, fontSize: 9, color: LGRAY, margin: 0, isTextBox: true, objectName: '나레이션(작게)' });
      progress(s, u.n); frame(s);
      s.addNotes(`장면 ${u.id} · 단계 ${j + 1}/${n3}\n이 장의 나레이션: ${u.lines[j]}\n\n(장면 전체) ${u.lines.join(' ')}\n연출(영상): 단계 ${j + 1}에서 빨간 테두리가 화면의 해당 부분을 가리킴`);
    });
  }
});
(async () => { const f = process.env.OUT + '/../영상3_슬라이드_새디자인.pptx'; await pres.writeFile({ fileName: f }); await applyTheme(f, THEME); console.log('ok', total); })();
