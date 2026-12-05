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
 S4: '4가지 도전 카드가 차례로 날아들어요(화면 흔들림은 마지막 한 번만).',
 S5: '원형 확장 전환 → 미션 폰 화면, 도장이 찍혀요.',
 S6: '원형 확장 전환 → 장마다 체크가 켜지고 진도율이 차올라요.',
 S7: '원형 확장 전환 → 본문을 따라 쓰고 절 진도가 차올라요.',
 S8: '원형 확장 전환 → 365칸이 채워져요(부모님의 도전).',
 S9: '아이 → 부모님 → 교회가 선으로 이어져요.',
 S10: '참여 방법 5단계(회원가입 · 폰에 바로가기 설치 · 부서 참여 · 첫 미션 · 가족팀 만들기) + QR 자리.',
 S12: '엔딩. 별빛 속에 폰 4대 → 가족팀 · 친구팀 → 영아부~장년부 → 제목 → 표어 3줄 → 「오늘부터, 여기서 도전하세요」.' };
const NARR = {
 P1: '일요일에 교회에서 들은 말씀, 월요일 아침에도 기억하고 있을까요? 아이의 신앙이 교회 안에만 머물러 있지는 않은지, 한번 생각해 보세요. 교회에서 배운 말씀이 집까지 이어질 때, 아이의 신앙은 자라기 시작합니다.',
 P2: '교회와 가정이 같은 말씀을 바라보면 어떨까요? 주일에 들은 말씀을 집에서도 함께 펼쳐 보는 거예요. 같은 말씀 앞에 서면 신앙은 훨씬 단단해집니다. 그래서 첫 번째 약속은, 하나의 말씀입니다.',
 P3: '그 말씀을 혼자 읽으라고 하면 아이는 금방 지쳐요. 곁에서 함께 읽어 주는 부모님, 한 걸음 앞서 이끌어 주는 선생님. 아이와 부모님, 교사가 한 팀이 되어 걸어가요. 두 번째 약속은, 하나의 팀입니다.',
 P4: '그렇다고 거창하게 시작할 필요는 없어요. 오늘 하루, 가족과 친구와 함께 한 걸음만 내딛는 거예요. 한 걸음이 모이면 어느새 계단 위에 올라와 있답니다. 세 번째 약속은, 하나의 도전입니다.',
 T: '자, 그럼 오늘부터 시작해 볼까요?',
 S3: '도전, 성경말씀. 아이와 부모님이, 하루에 하나씩, 함께 도전해요.',
 S4: '이 안에는 네 가지 도전이 담겨 있어요. 말씀과 퀴즈로 하루를 여는 성경미션, 함께 읽고 서로 격려하는 성경통독, 한 글자씩 마음에 새기는 성경필사, 그리고 부모님이 자녀를 위해 기도하는 365축복기도. 우리 아이에게 맞는 도전부터, 가볍게 시작해 보세요.',
 S5: '아침에 폰을 열면 오늘의 미션이 기다리고 있어요. 말씀을 읽고, 퀴즈를 풀고, 기도하고, 외워 보세요. 하나를 끝낼 때마다 도장이 쾅 찍히고, 아이는 뿌듯함을 느껴요. 점수가 쌓이고 성장 단계가 올라가는 모습을 보면, 내일도 열어 보고 싶어지지요.',
 S6: '혼자 읽는 성경이 외롭지 않도록, 각자 읽되 함께 격려해요. 한 장을 읽을 때마다 체크하면 동그라미가 하나씩 켜지고, 진도율이 차오릅니다. 얼마나 왔는지 눈에 보이니까, 끝까지 가 보고 싶어져요.',
 S7: '눈으로 읽을 때와 손으로 쓸 때는 마음에 남는 깊이가 달라요. 한 구절, 한 글자씩 본문을 따라 쓰다 보면 말씀이 천천히 새겨집니다. 한 절 한 절 진도가 쌓여 가는 걸, 아이와 함께 지켜봐 주세요.',
 S8: '이번에는 부모님 차례예요. 하루에 한 편, 우리 아이를 위한 축복 기도문을 읽고 기도해 주세요. 365일을 다 채우고 나면, 아이에게 평생 남을 기도가 되어 있을 거예요.',
 S9: '아이는 도전하고, 부모님은 곁에서 응원하고, 주일학교가 함께해요. 아이와 부모님과 교회가 하나가 되는 거지요. 하루 5분이면 충분해요. 폰에 바로가기를 만들어 두면, 언제 어디서나 열 수 있어요.',
 S10: '시작은 정말 쉬워요. 먼저 회원가입을 하고, 폰에 바로가기를 설치해 주세요. 그다음 자녀가 속한 부서에 참여하고, 오늘의 첫 미션을 시작해 보세요. 마지막으로 자녀와 함께 가족팀을 만들면, 준비 끝!',
 S12: '말씀, 통독, 필사, 365축복기도. 도전마다 폰 하나씩이에요. 가족팀과 친구팀을 직접 만들어서, 함께 모아 보세요. 영아부터 장년까지, 누구나 함께할 수 있어요. 도전, 성경말씀 플랫폼. 하나의 말씀, 하나의 팀, 하나의 도전. 오늘부터, 여기서 도전하세요.' };
const pres = new pptxgen(); pres.layout = 'LAYOUT_WIDE'; pres.title = '홍보영상 학부모용 전체 구성';
let s = pres.addSlide(); s.background = { color: G };
s.addText('홍보영상 학부모용 — 전체 구성안 2차 개선본', { x: 0.6, y: 0.3, w: 12.1, h: 0.65, fontFace: F, fontSize: 26, bold: true, color: 'FBFBF8', margin: 0 });
s.addText(`화면 약 ${Math.round(meta.total)}초(나레이션에 맞춰 2차본에서 길이 조정) · 가로 16:9 · 철학(말씀 · 팀 · 도전) → 슬로건 → 4가지 도전 → 상세 4장면 → 연계 → 참여 → 포스터 G 엔딩`, { x: 0.6, y: 0.95, w: 12.1, h: 0.5, fontFace: F, fontSize: 13, color: SUB, margin: 0, valign: 'top' });
meta.scenes.forEach((x, i) => { x.end = i + 1 < meta.scenes.length ? meta.scenes[i + 1].start : meta.total; });
const rows = [[{ text: '장면', options: { bold: true, color: NEON } }, { text: '시간', options: { bold: true, color: NEON } }]];
meta.scenes.forEach(sc => rows.push([{ text: `${sc.id} ${NAME[sc.id] || ''}`, options: { color: 'FBFBF8', bold: true } }, { text: `${Math.round(sc.start)}~${Math.round(sc.end || sc.start)}초`, options: { color: SUB } }]));
s.addTable(rows, { x: 0.6, y: 1.55, w: 6.4, colW: [4.6, 1.8], fontFace: F, fontSize: 11, border: { type: 'solid', pt: 0.5, color: '2E7A66' }, fill: { color: '0E5A48' }, rowH: 0.3, valign: 'middle', margin: [0, 0.08, 0, 0.08] });
s.addShape(pres.ShapeType.roundRect, { x: 7.4, y: 1.55, w: 5.3, h: 4.9, rectRadius: 0.1, fill: { color: '0E5A48' }, line: { color: '2E7A66', width: 1 } });
s.addText([
 { text: '2차 개선한 것', options: { bold: true, color: NEON, breakLine: true } },
 { text: '· 화면 글자: 설명 문장을 키워드로 줄임(말은 나레이션이 풀어요)', options: { breakLine: true } },
 { text: '· 나레이션: 따뜻하게 말 거는 이야기체로 다시 씀(발표자 노트)', options: { breakLine: true } },
 { text: '· 겹침 고침: 4가지 도전 카드 태그 · 번호, 엔딩 폰 머리글', options: { breakLine: true } },
 { text: '· 움직임: 화면 흔들림 11곳 → 3곳(슬로건 · 4가지 도전 · 엔딩 표어), 세기 절반, 카드 꿈틀 · 화면 기울임 삭제', options: { breakLine: true } },
 { text: ' ', options: { breakLine: true } },
 { text: '이전 차수에 반영한 것', options: { bold: true, color: NEON, breakLine: true } },
 { text: '· 표어: 하나의 말씀 · 하나의 팀 · 하나의 도전', options: { breakLine: true } },
 { text: '· 「하나의 도전」 장면: 가족팀 · 친구팀 + 매일 한 걸음', options: { breakLine: true } },
 { text: '· 엔딩: 확정 포스터 G가 별빛 속에서 조립', options: { breakLine: true } },
 { text: ' ', options: { breakLine: true } },
 { text: '영상 밖(설명용 PPT)', options: { bold: true, color: NEON, breakLine: true } },
 { text: '· 철학 5장 중 「우리가 만들어 갈 모습」 — 문구는 새 표어로 맞춰야 해요' }
], { x: 7.6, y: 1.65, w: 4.9, h: 4.7, fontFace: F, fontSize: 13, color: 'FBFBF8', margin: 0, valign: 'top', paraSpaceAfter: 4 });
s.addNotes('전체 구성 요약. 다음 장부터 장면별 핵심 컷(발표자 노트에 움직임 설명).');
{ const BA = [['P1 아래 줄','신앙은 교회에서 배우고, 가정에서 함께 이어갑니다.','교회에서 배우고, 가정에서 잇습니다'],
 ['P2 설명','교회와 가정이 하나의 말씀을 바라볼 때, 신앙은 더욱 단단해집니다.','교회도 가정도, 같은 말씀으로'],
 ['P3 설명','부모와 자녀가 함께 읽고, 교사와 가정이 함께 세워갑니다.','교사 · 부모 · 아이, 한 팀으로'],
 ['P4 설명','오늘 하루, 가족과 친구와 함께 말씀 앞에 한 걸음씩 나아갑니다.','오늘 하루, 한 걸음씩'],
 ['S3 부제','아이와 부모가, 하루에 하나씩, 함께 도전해요','하루에 하나씩, 함께'],
 ['S5 설명','말씀 읽고, 퀴즈 풀고, 기도하고, 외워요. 하나씩 끝낼 때마다 도장이 찍혀요.','말씀 · 퀴즈 · 기도 · 암송'],
 ['S6 설명','장마다 체크하고, 진도율로 기록이 남아요.','장 체크 · 진도율'],
 ['S7 설명','본문을 따라 쓰며 마음에 새겨요. 절 진도가 차곡차곡 쌓여요.','따라 쓰기 · 절 진도'],
 ['S8 설명','부모님이 매일 자녀를 위한 축복 기도문을 읽고 기도해요.','부모님이 매일 한 편씩'],
 ['S9 아래 줄','하루 5분이면 충분해요. 폰에 바로가기를 만들어 언제 어디서나.','하루 5분 · 폰에 바로가기']];
 const b = pres.addSlide(); b.background = { color: G };
 b.addText('화면 글자를 줄인 곳 (전 → 후) — 말은 나레이션이 풀어 줘요', { x: 0.5, y: 0.25, w: 12.3, h: 0.55, fontFace: F, fontSize: 22, bold: true, color: 'FBFBF8', margin: 0 });
 const br = [[{ text: '자리', options: { bold: true, color: NEON } }, { text: '전', options: { bold: true, color: NEON } }, { text: '후', options: { bold: true, color: NEON } }]];
 BA.forEach(r => br.push([{ text: r[0], options: { bold: true, color: 'FBFBF8' } }, { text: r[1], options: { color: SUB } }, { text: r[2], options: { color: NEON, bold: true } }]));
 b.addTable(br, { x: 0.5, y: 0.95, w: 12.3, colW: [1.9, 6.1, 4.3], fontFace: F, fontSize: 13, rowH: 0.52, border: { type: 'solid', pt: 0.5, color: '2E7A66' }, fill: { color: '0E5A48' }, valign: 'middle', margin: [0.04, 0.1, 0.04, 0.1] });
 b.addNotes('화면에는 키워드만 남기고, 설명은 나레이션(이야기체)으로 옮겼어요. 제목 · 슬로건 · 4가지 도전 이름 · 참여 방법 5단계는 그대로예요.'); }
meta.marks.forEach(m => {
  const sl = pres.addSlide(); sl.background = { color: '000000' };
  sl.addImage({ path: `${D}/cuts/${m.file}`, x: 0, y: 0, w: 13.333, h: 7.5, altText: m.cap });
  sl.addShape(pres.ShapeType.roundRect, { x: 0.25, y: 6.95, w: 7.2, h: 0.38, rectRadius: 0.05, fill: { color: '000000', transparency: 35 }, line: { type: 'none' } });
  sl.addText(`${m.id} · ${NAME[m.id] || ''} — ${m.cap}`, { x: 0.25, y: 6.95, w: 7.2, h: 0.38, align: 'center', valign: 'middle', fontFace: F, fontSize: 11, color: 'FFFFFF', margin: 0 });
  sl.addNotes(`[나레이션 대본] ${NARR[m.id] || ''}\n\n${m.id} ${NAME[m.id] || ''}\n이 컷: ${m.cap}\n움직임: ${MOTION[m.id] || ''}`);
});
let p = pres.addSlide(); p.background = { color: '000000' };
p.addImage({ path: POSTER, x: 0, y: 0, w: 13.333, h: 7.5, altText: '확정 포스터 G' });
p.addShape(pres.ShapeType.roundRect, { x: 0.25, y: 6.95, w: 7.2, h: 0.38, rectRadius: 0.05, fill: { color: '000000', transparency: 35 }, line: { type: 'none' } });
p.addText('확정 포스터 G — 엔딩 장면에서 이 그림이 위에서 아래로 조립돼요', { x: 0.25, y: 6.95, w: 7.2, h: 0.38, align: 'center', valign: 'middle', fontFace: F, fontSize: 11, color: 'FFFFFF', margin: 0 });
p.addNotes('확정 포스터 G 전체. 영상 엔딩이 이 그림을 요소별로 조립한다: 별빛 → 도전 이름표 + 폰 4대 → 가족팀 · 친구팀 → 영아부~장년부 → 제목 → 표어 3줄 → 마무리 문구.');

const sc = meta.scenes; sc.forEach((x, i) => { x.end = i + 1 < sc.length ? sc[i + 1].start : meta.total; }); const half = Math.ceil(sc.length / 2);
[sc.slice(0, half), sc.slice(half)].forEach((part, pi) => {
  const t = pres.addSlide(); t.background = { color: G };
  t.addText(`전체 나레이션 대본 (${pi + 1}/2) — 화면 글자를 읽는 짧은 대본`, { x: 0.5, y: 0.25, w: 12.3, h: 0.55, fontFace: F, fontSize: 22, bold: true, color: 'FBFBF8', margin: 0 });
  const rows = [[{ text: '장면', options: { bold: true, color: NEON } }, { text: '시간', options: { bold: true, color: NEON } }, { text: '나레이션', options: { bold: true, color: NEON } }]];
  part.forEach(x => rows.push([{ text: `${x.id} ${NAME[x.id] || ''}`, options: { bold: true, color: 'FBFBF8' } }, { text: `${Math.round(x.start)}~${Math.round(x.end || x.start)}초`, options: { color: SUB } }, { text: NARR[x.id] || '', options: { color: 'FBFBF8' } }]));
  t.addTable(rows, { x: 0.5, y: 0.95, w: 12.3, colW: [2.3, 1.1, 8.9], fontFace: F, fontSize: 15, rowH: 0.62, border: { type: 'solid', pt: 0.5, color: '2E7A66' }, fill: { color: '0E5A48' }, valign: 'middle', margin: [0.05, 0.1, 0.05, 0.1] });
  t.addNotes('나레이션 대본 표. 영상은 무음이며 이 대본은 문서용(음성 · 자막은 나중에 결정).');
});
let e = pres.addSlide(); e.background = { color: G };
e.addText('확인해 주실 것', { x: 0.6, y: 0.4, w: 12, h: 0.6, fontFace: F, fontSize: 28, bold: true, color: 'FBFBF8', margin: 0 });
e.addText([
 { text: '1. 철학 장면(말씀 · 팀 · 도전)의 문구와 그림이 괜찮은지', options: { breakLine: true } },
 { text: '2. 「하나의 도전」 장면(계단 + 가족팀 · 친구팀)이 의도와 맞는지', options: { breakLine: true } },
 { text: '3. 엔딩 포스터 조립 순서와 마지막 문구(「오늘부터, 여기서 도전하세요」)', options: { breakLine: true } },
 { text: '4. 화면 글자(키워드)와 나레이션 이야기가 자연스럽게 어울리는지', options: { breakLine: true } },
 { text: '5. 요한복음 3:16 원문 대조(사용자 확인) · QR 주소', options: { breakLine: true } },
 { text: ' ', options: { breakLine: true } },
 { text: '확정되면 → 새 대본으로 Typecast 음성 → 2차본 mp4 → 배경음악 합성.', options: { color: NEON, bold: true } }
], { x: 0.6, y: 1.3, w: 12, h: 4.5, fontFace: F, fontSize: 20, color: 'FBFBF8', margin: 0, valign: 'top', paraSpaceAfter: 10 });
pres.writeFile({ fileName: OUT }).then(() => console.log('ok'));
