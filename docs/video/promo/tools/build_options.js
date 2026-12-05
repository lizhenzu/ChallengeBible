const pptxgen = require('pptxgenjs'); const fs = require('fs');
const PM = process.env.PM, IP = process.env.IP;
const mp = JSON.parse(fs.readFileSync(PM + '/meta.json')), mi = JSON.parse(fs.readFileSync(IP + '/meta.json'));
const F = 'Pretendard', G = '0B4A3B', NEON = '3DF2A6', SUB = 'CFE6DD';
const pick = (M, dir, id, i) => { const m = M.marks.find(x => x.id === id && x.i === i); if (!m) throw new Error('없음 ' + id + i); return { dir, file: m.file, id, i, cap: m.cap }; };
const B = (id, i) => pick(mp, PM, id, i), I = (id, i = 0) => pick(mi, IP, id, i);
const NAME = { P1: '왜 함께 읽을까', P2: 'One Point', P3: 'One Team', P4: 'One Mission', P5: '우리가 만들어 갈 모습', PS: '세 가지 마음(압축)', T: '전환', E: '엔딩(철학 문구)', S1: '훅', S2: '공감', S3: '슬로건', S4: '4가지 도전', S5: '성경미션', S6: '성경통독', S7: '성경필사', S8: '365축복기도', S9: '연계', S10: '참여 방법', S11: '엔딩' };
const DUR = { P1: 6, P2: 5, P3: 5, P4: 5, P5: 8, PS: 7, T: 3, E: 6, S1: 4.8, S2: 4.8, S3: 3.4, S4: 6, S5: 6.3, S6: 6.3, S7: 6.3, S8: 6.3, S9: 6, S10: 6, S11: 5.5 };
const BODY = ['S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10'];
const bodyCuts = [B('S3', 0), B('S4', 0), B('S4', 1), B('S5', 0), B('S5', 1), B('S5', 2), B('S6', 0), B('S6', 1), B('S7', 0), B('S7', 1), B('S8', 0), B('S8', 1), B('S9', 0), B('S10', 0)];
const OPT = {
 1: { file: '안1_철학3장면_본편', title: '안 1 · 철학 → 터뜨림 → 본편', scenes: ['P1', 'P2', 'P3', 'P4', 'T', ...BODY, 'E'], desc: '앞은 차분하게 철학(왜), 슬로건에서 확 터뜨리고 본편으로. 기존 훅·공감(S1·S2)은 철학 첫 장면으로 대체.',
   pro: '메시지가 가장 완결됨. 도입과 엔딩이 짝을 이룸', con: '영상이 길어짐(지시서 60~75초보다 조금 김)',
   cuts: [I('P1'), I('P2'), I('P3'), I('P4'), I('T'), ...bodyCuts, I('E')] },
 2: { file: '안2_철학압축_본편', title: '안 2 · 철학을 짧게(약 13초)', scenes: ['P1', 'PS', 'T', ...BODY, 'E'], desc: '철학은 「왜」 1장면 + 세 가지 마음 1장면으로 압축. 본편을 먼저 살림.',
   pro: '지시서 길이(60~75초)에 가장 가까움. 속도감 유지', con: '철학 설명이 얕음(상세 설명은 PPT·예배에서 보완)',
   cuts: [I('P1'), I('PS'), I('T'), ...bodyCuts, I('E')] },
 3: { file: '안3_기존영상_철학PPT분리', title: '안 3 · 영상은 지금 그대로, 철학은 PPT 설명용', scenes: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10', 'S11'], desc: '영상은 현재 구성 그대로. 철학 5장은 영상 앞 설명용 PPT 장표로만 사용(영상에는 넣지 않음).',
   pro: '영상은 짧고 역동적. 철학은 충분히 길게 설명 가능', con: '영상만 보면 「왜」가 약함. 두 자료를 따로 관리',
   pre: [I('P1'), I('P2'), I('P3'), I('P4'), I('P5')],
   cuts: [B('S1', 0), B('S1', 1), B('S2', 0), B('S2', 1), ...bodyCuts, B('S11', 0)] },
};
const sec = x => Math.round(x) + '초';
Object.entries(OPT).forEach(([n, o]) => {
  const pres = new pptxgen(); pres.layout = 'LAYOUT_WIDE'; pres.title = '홍보영상 학부모용 ' + o.title;
  const total = o.scenes.reduce((a, k) => a + DUR[k], 0);
  let s = pres.addSlide(); s.background = { color: G };
  s.addText(o.title, { x: 0.6, y: 0.3, w: 12.1, h: 0.65, fontFace: F, fontSize: 28, bold: true, color: 'FBFBF8', margin: 0 });
  s.addText(`영상 약 ${sec(total)} · ${o.desc}`, { x: 0.6, y: 0.95, w: 12.1, h: 0.55, fontFace: F, fontSize: 13, color: SUB, margin: 0, valign: 'top' });
  let acc = 0; const rows = [[{ text: '장면', options: { bold: true, color: NEON } }, { text: '시간', options: { bold: true, color: NEON } }, { text: '길이', options: { bold: true, color: NEON } }]];
  o.scenes.forEach(k => { rows.push([{ text: `${k} ${NAME[k]}`, options: { color: 'FBFBF8', bold: true } }, { text: `${sec(acc)}~${sec(acc + DUR[k])}`, options: { color: SUB } }, { text: `${DUR[k]}초`, options: { color: SUB } }]); acc += DUR[k]; });
  s.addTable(rows, { x: 0.6, y: 1.6, w: 7.6, colW: [4.4, 2.0, 1.2], fontFace: F, fontSize: 11, border: { type: 'solid', pt: 0.5, color: '2E7A66' }, fill: { color: '0E5A48' }, rowH: 0.28, valign: 'middle', margin: [0, 0.08, 0, 0.08] });
  s.addShape(pres.ShapeType.roundRect, { x: 8.6, y: 1.6, w: 4.1, h: 2.1, rectRadius: 0.1, fill: { color: '0E5A48' }, line: { color: '2E7A66', width: 1 } });
  s.addText([{ text: '좋은 점', options: { bold: true, color: NEON, breakLine: true } }, { text: o.pro, options: { color: 'FBFBF8' } }], { x: 8.8, y: 1.7, w: 3.7, h: 1.9, fontFace: F, fontSize: 14, margin: 0, valign: 'top', paraSpaceAfter: 4 });
  s.addShape(pres.ShapeType.roundRect, { x: 8.6, y: 3.9, w: 4.1, h: 2.1, rectRadius: 0.1, fill: { color: '0E5A48' }, line: { color: '2E7A66', width: 1 } });
  s.addText([{ text: '아쉬운 점', options: { bold: true, color: 'FFC6C6', breakLine: true } }, { text: o.con, options: { color: 'FBFBF8' } }], { x: 8.8, y: 4.0, w: 3.7, h: 1.9, fontFace: F, fontSize: 14, margin: 0, valign: 'top', paraSpaceAfter: 4 });
  s.addNotes(`${o.title}\n영상 약 ${sec(total)}\n${o.desc}\n좋은 점: ${o.pro}\n아쉬운 점: ${o.con}`);
  const add = (c, tag) => { const sl = pres.addSlide(); sl.background = { color: '000000' }; sl.addImage({ path: `${c.dir}/${c.file}`, x: 0, y: 0, w: 13.333, h: 7.5, altText: c.cap });
    sl.addShape(pres.ShapeType.roundRect, { x: 0.25, y: 6.95, w: 5.6, h: 0.38, rectRadius: 0.05, fill: { color: '000000', transparency: 35 }, line: { type: 'none' } });
    sl.addText(`${tag}${c.id} · ${NAME[c.id]}`, { x: 0.25, y: 6.95, w: 5.6, h: 0.38, align: 'center', valign: 'middle', fontFace: F, fontSize: 11, color: 'FFFFFF', margin: 0 });
    sl.addNotes(`${o.title}\n장면 ${c.id} ${NAME[c.id]} · 이 컷: ${c.cap}`); };
  (o.pre || []).forEach(c => add(c, '[설명용 · 영상 제외] '));
  o.cuts.forEach(c => add(c, '[영상] '));
  pres.writeFile({ fileName: `${process.env.OUT}/홍보영상_학부모용_${o.file}.pptx` }).then(() => console.log('ok', n, 1 + (o.pre || []).length + o.cuts.length, sec(total)));
});
