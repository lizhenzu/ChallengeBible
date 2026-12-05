const pptxgen = require('pptxgenjs'); const fs = require('fs');
const M = JSON.parse(fs.readFileSync(process.env.PM + '/meta.json', 'utf8'));
const F = 'Pretendard', G = '0B4A3B', NEON = '3DF2A6', SUB = 'CFE6DD';
const INFO = {
 S1: ['훅', '「아이에게 성경, 왜 어려울까?」 → 거대한 「도전!!!」', '질문이 단어씩 튀어나오고, 「도전」과 느낌표 3개가 세 방향에서 날아와 충돌해요. 번쩍임 · 화면 흔들림 · 파워줌, 민트 링이 퍼져요.'],
 S2: ['공감', '「성경, 아이에게 어려울까요?」 / 책이 두껍고 많아요 · 혼자 읽으면 금방 지쳐요 · 아이와 함께 어떻게 시작할지 막막해요', '고민 문구 3개가 좌우에서 빠르게 날아들었다가 바깥으로 흩어져요.'],
 S3: ['슬로건', '「도전!!! 성경말씀」 / 아이와 부모가, 하루에 하나씩, 함께 도전해요', '큰 글자가 단어씩 등장하고 파워줌. 부제는 옆에서 밀려 들어와요.'],
 S4: ['4가지 도전', '4가지 성경 도전: 도전!!!성경미션 · 성경통독 · 성경필사 · 자녀를 위한 365축복기도 / 우리 아이 성경 도전, 이렇게 시작해요', '카드 4장이 네 방향에서 하나씩 날아와 먼저 놓인 카드가 도미노처럼 밀려요. 이름마다 파워줌.'],
 S5: ['도전!!!성경미션', '매일 새로운 미션 도착! / 말씀 읽고, 퀴즈 풀고, 기도하고, 외워요. 하나씩 끝낼 때마다 도장이 찍혀요.', '원형 확장 전환으로 진입. 휴대폰이 날아들고 미션 카드에 도장이 차례로 찍히며 점수 막대가 차요.'],
 S6: ['도전!!!성경통독', '혼자가 아니라, 함께 읽는 성경 / 장마다 체크하고, 진도율로 기록이 남아요.', '원형 확장 전환. 장 번호가 차례로 켜지고 진도율이 올라가요.'],
 S7: ['도전!!!성경필사', '한 구절, 한 글자씩 직접 쓰는 말씀 / 본문을 따라 쓰며 마음에 새겨요. 절 진도가 차곡차곡 쌓여요.', '원형 확장 전환. 연한 본문 위로 글씨가 따라 써지고 절 진도 칸이 차요. (화면 속 본문 요한복음 3:16은 성경 원문과 대조 필요)'],
 S8: ['자녀를 위한 365축복기도 (부모님의 도전)', '365일, 부모의 축복 기도 / 부모님이 매일 자녀를 위해 짧은 축복 기도를 올려요.', '원형 확장 전환. 달력 칸이 하나씩 켜지며 「365」와 하트가 나타나요. 부모님만 하는 도전이라는 표시를 함께 넣었어요.'],
 S9: ['연계', '아이와 부모님과 교회가 하나로 / 하루 5분이면 충분해요. 앱에서 언제 어디서나.', '세 동그라미가 날아들고 선이 그려지며 이어져요.'],
 S10: ['참여 방법', '시작은 이렇게 쉬워요: 1 회원가입 → 2 자녀가 속한 부서에 참여 → 3 오늘 첫 미션 시작 / QR 넣을 자리', '단계 카드가 왼쪽에서 날아오고 QR 자리가 오른쪽에서 들어와요. QR은 주소가 정해지면 넣어요.'],
 S11: ['엔딩', '도전!!! 성경말씀 / 오늘부터, 여기서 도전하세요 / 잠실새내교회', '로고가 확 커지며 민트 링이 두 번 퍼지고, 마지막 2초는 멈춰요.'],
};
const pres = new pptxgen(); pres.layout = 'LAYOUT_WIDE'; pres.title = '도전!!! 성경말씀 홍보영상 1-A 학부모용 — 구성안(민트)';
const sec = s => s.toFixed(0) + '초';
// 개요 장
let s = pres.addSlide(); s.background = { color: G };
s.addText('도전!!! 성경말씀 홍보영상 · 학부모용', { x: 0.6, y: 0.35, w: 12, h: 0.7, fontFace: F, fontSize: 30, bold: true, color: 'FBFBF8', margin: 0 });
s.addText(`장면 11개 · 약 ${Math.round(M.total)}초 · 무음(자막만) · 민트 테마 · 꽃가루 없음`, { x: 0.6, y: 1.0, w: 12, h: 0.4, fontFace: F, fontSize: 15, color: SUB, margin: 0 });
const rows = [[{ text: '장면', options: { bold: true, color: NEON } }, { text: '시간', options: { bold: true, color: NEON } }, { text: '내용(화면 문구)', options: { bold: true, color: NEON } }]];
M.scenes.forEach(sc => rows.push([{ text: `${sc.id} ${INFO[sc.id][0]}`, options: { bold: true, color: 'FBFBF8' } }, { text: `${sec(sc.start)}~${sec(sc.end)}`, options: { color: SUB } }, { text: INFO[sc.id][1].split(' / ')[0], options: { color: 'FBFBF8' } }]));
s.addTable(rows, { x: 0.6, y: 1.55, w: 12.1, colW: [3.4, 1.5, 7.2], fontFace: F, fontSize: 12, border: { type: 'solid', pt: 0.5, color: '2E7A66' }, fill: { color: '0E5A48' }, rowH: 0.42, valign: 'middle', margin: [0, 0.1, 0, 0.1] });
s.addNotes('학부모용 홍보영상 구성안(검토용). 다음 장부터 장면별 핵심 화면 캡처.\n- 테마: 민트 · 진초록(덱과 동일)\n- 연출: 날아오기 · 파워줌 · 원형 확장 전환 · 단어 타이포 · 카드 도미노 · 화면 흔들림 (꽃가루는 쓰지 않음)\n- 문구 규칙: 시상 · 점수 숫자 · 부서 이름 · 홈페이지 주소 없음, 기관 표기는 「잠실새내교회」까지\n- QR: 주소가 정해지면 넣을 자리만 비워 둠');
// 장면 컷
const nth = {}; M.marks.sort((a, b) => a.t - b.t);
const perScene = {}; M.marks.forEach(m => perScene[m.id] = (perScene[m.id] || 0) + 1);
M.marks.forEach(m => {
  nth[m.id] = (nth[m.id] || 0) + 1; const sc = M.scenes.find(x => x.id === m.id), inf = INFO[m.id];
  const sl = pres.addSlide(); sl.background = { color: '000000' };
  sl.addImage({ path: `${process.env.PM}/${m.file}`, x: 0, y: 0, w: 13.333, h: 7.5, altText: `${m.id} ${m.cap}` });
  sl.addShape(pres.ShapeType.roundRect, { x: 0.25, y: 6.95, w: 4.9, h: 0.38, rectRadius: 0.05, fill: { color: '000000', transparency: 35 }, line: { type: 'none' } });
  sl.addText(`장면 ${m.id} · ${inf[0]} · ${nth[m.id]}/${perScene[m.id]} · ${m.t.toFixed(0)}초 부근`, { x: 0.25, y: 6.95, w: 4.9, h: 0.38, align: 'center', valign: 'middle', fontFace: F, fontSize: 11, color: 'FFFFFF', margin: 0 });
  sl.addNotes(`장면 ${m.id} · ${inf[0]} (${sec(sc.start)}~${sec(sc.end)}, 약 ${(sc.end - sc.start).toFixed(0)}초) · 이 컷: ${m.cap}\n화면 문구: ${inf[1]}\n움직임: ${inf[2]}`);
});
pres.writeFile({ fileName: process.env.FILE }).then(() => console.log('ok', M.marks.length + 1));
