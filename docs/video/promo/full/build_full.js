const pptxgen = require('pptxgenjs'); const fs = require('fs');
const D = process.env.FD, OUT = process.env.OUT, POSTER = process.env.POSTER;
const meta = JSON.parse(fs.readFileSync(D + '/cuts/meta.json'));
const F = 'Pretendard', G = '0B4A3B', NEON = '3DF2A6', SUB = 'CFE6DD';
const NAME = { P1: '왜 함께 읽을까', P2: '하나의 말씀', P3: '하나의 팀', P4: '하나의 도전', T: '전환', S3: '슬로건', S4: '4가지 도전', S5: '성경미션', S6: '성경통독', S7: '성경필사', S8: '365축복기도(부모님의 도전)', S9: '연계', S10: '참여 방법', S12: '엔딩 · 확정 포스터 G' };
const MOTION = {
 P1: '차분한 페이드. 제목 단어가 올라오고, 교회와 집 사이 다리가 이어져요.',
 P2: '「하나의 말씀」 단어가 튀어나오고, 교회와 가정에서 선이 뻗어 펼친 성경으로 모여요.',
 P3: '「하나의 팀」. 성경 위에 교사 · 부모님 · 아이가 삼각형으로 이어져요.',
 P4: '「하나의 도전」(새 장면). 계단이 하나씩 올라오고 가족팀 · 친구팀이 날아와 한 걸음씩 오르는 점선이 이어져요.',
 T: '「그래서, 오늘부터 시작합니다」 한 줄이 나오고 다음 장면에서 슬로건이 터져요.',
 S3: '「도전!!! 성경말씀」 파워줌 + 화면 흔들림 + 민트 링.',
 S4: '4가지 도전 카드가 사방에서 날아들어요(번쩍임).',
 S5: '원형 확장 전환 → 미션 폰 화면, 도장이 찍혀요.',
 S6: '원형 확장 전환 → 장마다 체크가 켜지고 진도율이 차올라요.',
 S7: '원형 확장 전환 → 본문을 따라 쓰고 절 진도가 차올라요.',
 S8: '원형 확장 전환 → 365칸이 채워져요(부모님의 도전).',
 S9: '아이 → 부모님 → 교회가 선으로 이어져요.',
 S10: '참여 방법 5단계(회원가입 · 폰에 바로가기 설치 · 부서 참여 · 첫 미션 · 가족팀 만들기) + QR 자리.',
 S12: '엔딩. 별빛 속에 폰 4대 → 가족팀 · 친구팀 → 영아부~장년부 → 제목 → 표어 3줄 → 「오늘부터, 여기서 도전하세요」.' };
const pres = new pptxgen(); pres.layout = 'LAYOUT_WIDE'; pres.title = '홍보영상 학부모용 전체 구성';
let s = pres.addSlide(); s.background = { color: G };
s.addText('홍보영상 학부모용 — 전체 구성안(새 표어 + 포스터 G 엔딩)', { x: 0.6, y: 0.3, w: 12.1, h: 0.65, fontFace: F, fontSize: 26, bold: true, color: 'FBFBF8', margin: 0 });
s.addText(`무음 · 약 ${Math.round(meta.total)}초 · 가로 16:9 · 철학(말씀 · 팀 · 도전) → 슬로건 → 4가지 도전 → 상세 4장면 → 연계 → 참여 → 포스터 G 엔딩`, { x: 0.6, y: 0.95, w: 12.1, h: 0.5, fontFace: F, fontSize: 13, color: SUB, margin: 0, valign: 'top' });
const rows = [[{ text: '장면', options: { bold: true, color: NEON } }, { text: '시간', options: { bold: true, color: NEON } }]];
meta.scenes.forEach(sc => rows.push([{ text: `${sc.id} ${NAME[sc.id] || ''}`, options: { color: 'FBFBF8', bold: true } }, { text: `${Math.round(sc.start)}~${Math.round(sc.end || sc.start)}초`, options: { color: SUB } }]));
s.addTable(rows, { x: 0.6, y: 1.55, w: 6.4, colW: [4.6, 1.8], fontFace: F, fontSize: 11, border: { type: 'solid', pt: 0.5, color: '2E7A66' }, fill: { color: '0E5A48' }, rowH: 0.3, valign: 'middle', margin: [0, 0.08, 0, 0.08] });
s.addShape(pres.ShapeType.roundRect, { x: 7.4, y: 1.55, w: 5.3, h: 4.9, rectRadius: 0.1, fill: { color: '0E5A48' }, line: { color: '2E7A66', width: 1 } });
s.addText([
 { text: '이번에 반영한 것', options: { bold: true, color: NEON, breakLine: true } },
 { text: '· 표어: 하나의 말씀 · 하나의 팀 · 하나의 도전', options: { breakLine: true } },
 { text: '· 영어: ONE WORD · ONE TEAM · ONE CHALLENGE', options: { breakLine: true } },
 { text: '· 「하나의 도전」 장면: 가족팀 · 친구팀 + 매일 한 걸음', options: { breakLine: true } },
 { text: '· 참여 방법 5단계(바로가기 설치 · 가족팀 만들기 포함)', options: { breakLine: true } },
 { text: '· 엔딩: 확정 포스터 G가 별빛 속에서 조립', options: { breakLine: true } },
 { text: '· 앱 화면: 최신 소스(12/2) 기준, 점수 숫자 숨김', options: { breakLine: true } },
 { text: '· 대본 6곳 수정 반영(성장 단계 · 통독 제목 · 365 설명 · 바로가기 · 5단계 · 포스터 이름)', options: { breakLine: true } },
 { text: ' ', options: { breakLine: true } },
 { text: '영상 밖(설명용 PPT)', options: { bold: true, color: NEON, breakLine: true } },
 { text: '· 철학 5장 중 「우리가 만들어 갈 모습」 — 문구는 새 표어로 맞춰야 해요' }
], { x: 7.6, y: 1.65, w: 4.9, h: 4.7, fontFace: F, fontSize: 13, color: 'FBFBF8', margin: 0, valign: 'top', paraSpaceAfter: 4 });
s.addNotes('전체 구성 요약. 다음 장부터 장면별 핵심 컷(발표자 노트에 움직임 설명).');
meta.marks.forEach(m => {
  const sl = pres.addSlide(); sl.background = { color: '000000' };
  sl.addImage({ path: `${D}/cuts/${m.file}`, x: 0, y: 0, w: 13.333, h: 7.5, altText: m.cap });
  sl.addShape(pres.ShapeType.roundRect, { x: 0.25, y: 6.95, w: 7.2, h: 0.38, rectRadius: 0.05, fill: { color: '000000', transparency: 35 }, line: { type: 'none' } });
  sl.addText(`${m.id} · ${NAME[m.id] || ''} — ${m.cap}`, { x: 0.25, y: 6.95, w: 7.2, h: 0.38, align: 'center', valign: 'middle', fontFace: F, fontSize: 11, color: 'FFFFFF', margin: 0 });
  sl.addNotes(`${m.id} ${NAME[m.id] || ''}\n이 컷: ${m.cap}\n움직임: ${MOTION[m.id] || ''}`);
});
let p = pres.addSlide(); p.background = { color: '000000' };
p.addImage({ path: POSTER, x: 0, y: 0, w: 13.333, h: 7.5, altText: '확정 포스터 G' });
p.addShape(pres.ShapeType.roundRect, { x: 0.25, y: 6.95, w: 7.2, h: 0.38, rectRadius: 0.05, fill: { color: '000000', transparency: 35 }, line: { type: 'none' } });
p.addText('확정 포스터 G — 엔딩 장면에서 이 그림이 위에서 아래로 조립돼요', { x: 0.25, y: 6.95, w: 7.2, h: 0.38, align: 'center', valign: 'middle', fontFace: F, fontSize: 11, color: 'FFFFFF', margin: 0 });
p.addNotes('확정 포스터 G 전체. 영상 엔딩이 이 그림을 요소별로 조립한다: 별빛 → 도전 이름표 + 폰 4대 → 가족팀 · 친구팀 → 영아부~장년부 → 제목 → 표어 3줄 → 마무리 문구.');
let e = pres.addSlide(); e.background = { color: G };
e.addText('확인해 주실 것', { x: 0.6, y: 0.4, w: 12, h: 0.6, fontFace: F, fontSize: 28, bold: true, color: 'FBFBF8', margin: 0 });
e.addText([
 { text: '1. 철학 장면(말씀 · 팀 · 도전)의 문구와 그림이 괜찮은지', options: { breakLine: true } },
 { text: '2. 「하나의 도전」 장면(계단 + 가족팀 · 친구팀)이 의도와 맞는지', options: { breakLine: true } },
 { text: '3. 엔딩 포스터 조립 순서와 마지막 문구(「오늘부터, 여기서 도전하세요」)', options: { breakLine: true } },
 { text: '4. 길이(약 83초)가 예배 시간에 알맞은지', options: { breakLine: true } },
 { text: '5. 요한복음 3:16 원문 대조(사용자 확인) · QR 주소', options: { breakLine: true } },
 { text: ' ', options: { breakLine: true } },
 { text: '확정되면 → 30fps 전체 프레임 → mp4(무음). 배경음악 파일을 주시면 작게 섞어요.', options: { color: NEON, bold: true } }
], { x: 0.6, y: 1.3, w: 12, h: 4.5, fontFace: F, fontSize: 20, color: 'FBFBF8', margin: 0, valign: 'top', paraSpaceAfter: 10 });
pres.writeFile({ fileName: OUT }).then(() => console.log('ok', 2 + meta.marks.length + 1));
