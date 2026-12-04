const pptxgen = require('pptxgenjs'); const F = 'Pretendard';
const pres = new pptxgen(); pres.layout = 'LAYOUT_WIDE'; pres.title = '철학 도입 장표: 일러스트 vs 실제 앱 화면';
let s = pres.addSlide(); s.background = { color: '0B4A3B' };
s.addText('철학 도입 장표 · 일러스트 vs 실제 앱 화면', { x: 0.6, y: 0.4, w: 12, h: 0.7, fontFace: F, fontSize: 28, bold: true, color: 'FBFBF8', margin: 0 });
s.addText([
 { text: 'A  일러스트 (교회 · 집 · 책 · 사람 · 새싹)', options: { bold: true, color: '3DF2A6', breakLine: true } },
 { text: '철학과 감정을 전하기 좋음. 따뜻하고 차분함. 앱을 모르는 분도 바로 이해', options: { color: 'FBFBF8', breakLine: true } },
 { text: ' ', options: { breakLine: true } },
 { text: 'B  실제 앱 화면 (폰 속 말씀 · 미션홈 · 완료 화면)', options: { bold: true, color: '3DF2A6', breakLine: true } },
 { text: '「실제로 이런 앱」이라는 신뢰감. 다만 철학 장면에서는 설명이 딱딱해 보일 수 있고, 뒤의 본편과 화면이 겹침', options: { color: 'FBFBF8', breakLine: true } },
 { text: ' ', options: { breakLine: true } },
 { text: '추천: 철학 장면은 A(일러스트), 앱 화면은 본편(S5~S8)에서 사용. 따뜻한 실제 사진은 파일을 주시면 C안으로 추가', options: { bold: true, color: 'FFE66D' } },
], { x: 0.6, y: 1.5, w: 12, h: 4.5, fontFace: F, fontSize: 18, margin: 0, valign: 'top', paraSpaceAfter: 6 });
s.addNotes('일러스트(A)와 실제 앱 화면(B)을 One Point · One Team · One Mission 3장면에서 각각 비교.');
const items = [['P2', 'ONE POINT', '01_P2_0.jpg', 'w'], ['P3', 'ONE TEAM', '02_P3_0.jpg', 't'], ['P4', 'ONE MISSION', '03_P4_0.jpg', 'm']];
items.forEach(([id, nm, f, k]) => {
  [['A 일러스트', `${process.env.IP}/${f}`], ['B 실제 앱 화면', `${process.env.RL}/real_${k}.jpg`]].forEach(([lab, p]) => {
    const sl = pres.addSlide(); sl.background = { color: '000000' }; sl.addImage({ path: p, x: 0, y: 0, w: 13.333, h: 7.5 });
    sl.addShape(pres.ShapeType.roundRect, { x: 0.25, y: 6.95, w: 4.4, h: 0.38, rectRadius: 0.05, fill: { color: '000000', transparency: 35 }, line: { type: 'none' } });
    sl.addText(`${nm} · ${lab}`, { x: 0.25, y: 6.95, w: 4.4, h: 0.38, align: 'center', valign: 'middle', fontFace: F, fontSize: 12, bold: true, color: 'FFFFFF', margin: 0 });
    sl.addNotes(`${nm} · ${lab}`);
  });
});
pres.writeFile({ fileName: process.env.OUT }).then(() => console.log('ok'));
