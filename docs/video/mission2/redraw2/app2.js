// 영상 2 용: 최신 앱(2026-12-23 `main`) 화면을 흉내 내 새로 그린 화면. 390 x 844. 이모지 · 기호 글자 없음(그림은 SVG). 글자 · 구성은 실제 앱과 같게,
// 다만 영상에서 균형이 맞도록 여백 · 글자 크기를 조금 다듬었다(2026-12-23 사용자 「조화감」). 장면 코드가 찾는 이름(.sec .sh .cd #b1 #o1 #sb .nv #gr #c0 등)은 그대로.
(function () {
  const T = '#0E7C66', TD = '#0A5F4E', TL = '#E3F2EE';
  const M = { w: [T, TD, TL], q: [T, TD, TL], p: [T, TD, TL], r: [T, TD, TL] };
  const INK = '#122B26', MUT = '#5B7069', LN = '#E2E9E7';
  const css = `
.m2{position:absolute;inset:0;isolation:isolate;background:#fff;font-family:Pre,sans-serif;color:${INK};letter-spacing:-.02em;overflow:hidden;font-weight:500}
.m2 *{box-sizing:border-box}
.m2 svg{flex:none}
.m2 .ab{height:58px;display:flex;justify-content:space-between;align-items:center;padding:0 18px;border-bottom:1px solid ${LN};background:#fff}
.m2 .ab .l{display:flex;align-items:center;gap:10px;font:800 17px Pre}.m2 .ab .l small{font:500 15px Pre;color:${MUT}}
.m2 .ab .r{display:flex;align-items:center;gap:6px;font:700 15px Pre}
.m2 .ttl{display:flex;justify-content:space-between;align-items:flex-start;padding:16px 18px 0}
.m2 .ttl .k{font:800 13.5px Pre;color:${T}}.m2 .ttl .k span{color:${MUT};font-weight:600;margin-left:8px;padding-left:8px;border-left:1px solid #C9D6D2}
.m2 .ttl .fs{display:flex;height:40px;align-items:center;background:${TL};border-radius:8px;font:800 14px Pre;color:${TD}}
.m2 .ttl .fs i{font-style:normal;width:44px;text-align:center}.m2 .ttl .fs i+i{border-left:1px solid #B9D5CC}
.m2 h1.big{margin:4px 18px 0;font:800 24px/1.3 Pre;letter-spacing:-.035em}
.m2 .ref{margin:4px 18px 0;font:800 14px Pre;color:${T}}
.m2 .sec{margin:20px 18px 0}
.m2 .sh{display:flex;align-items:baseline;gap:8px;margin-bottom:10px}
.m2 .sh i{font-style:normal;font:800 15px Pre;color:${T}}
.m2 .sh b{font:800 17px Pre}.m2 .sh span{margin-left:auto;font:700 13px Pre;color:${MUT}}
.m2 .cd{font:500 15.5px/1.6 Pre}
.m2 .cd.box{background:#F3F9F7;border:1px solid #DCEBE6;border-radius:8px;padding:12px 16px}
.m2 .lk{text-align:center;font:800 14px Pre;color:${TD};display:flex;justify-content:center;align-items:center;gap:6px}
.m2 .bt{height:52px;border-radius:8px;display:flex;align-items:center;justify-content:space-between;padding:0 18px;font:600 16px Pre;background:${T};color:#fff;box-shadow:2px 3px 6px rgba(10,60,50,.24);margin-top:10px}
.m2 .bt em{font-style:normal;font:700 14px Pre;display:flex;align-items:center;gap:6px}
.m2 .bt.dn{background:#E1E5E4;color:#4B5955;box-shadow:2px 3px 6px rgba(10,30,25,.12)}
.m2 .bt.off{background:#E1E5E4;color:#4B5955;box-shadow:none}
.m2 .nt{text-align:center;font:600 13px Pre;color:${MUT};margin-top:12px}.m2 .nt.g{color:${T};font-weight:800}
.m2 .op{display:flex;align-items:center;gap:14px;min-height:52px;padding:6px 16px;background:#F1F3F4;margin-top:5px;font:600 16px Pre;border:1.5px solid transparent;border-radius:4px}
.m2 .op u{text-decoration:none;width:14px;font:700 13px Pre;color:${MUT};flex:none}
.m2 .op small{display:block;font:800 11.5px Pre;margin-bottom:1px}
.m2 .op .tx{flex:1}
.m2 .op.on{background:${TL};border-color:${T}}
.m2 .op.ok{background:${TL};border-color:${T};color:#065F46}.m2 .op.ok u,.m2 .op.ok small{color:${T}}
.m2 .op.no{background:#FDECEC;border-color:#F0B4B4;color:#B42318}.m2 .op.no u,.m2 .op.no small{color:#B42318}
.m2 .op.dm{opacity:.55}
.m2 .nv{position:absolute;left:0;right:0;bottom:0;height:66px;background:#fff;border-top:1px solid ${LN};display:flex}
.m2 .nv>div{flex:1;text-align:center;padding-top:13px;position:relative;font:800 15px Pre;color:${INK}}
.m2 .nv>div small{display:block;font:700 12px Pre;margin-top:3px;color:${MUT}}
.m2 .nv>div.on{background:${TL}}.m2 .nv>div.on:before{content:"";position:absolute;left:0;right:0;top:-1px;height:3px;background:${T}}
.m2 .nv>div.on small{color:${T}}
.m2 .nv>div.dn{background:#EEF0F0;color:#8A9793}.m2 .nv>div.dn small{color:#8A9793}

.m2.air .ttl{padding-top:24px}.m2.air h1.big{margin-top:8px;font-size:26px}.m2.air .ref{margin-top:6px;font-size:14.5px}
.m2.air .sec{margin-top:34px}.m2.air .sh{margin-bottom:13px}.m2.air .cd{font-size:16.5px}.m2.air .cd.box{padding:16px 18px}
.m2.air .bt{height:58px;margin-top:12px;font-size:16.5px}.m2.air .op{min-height:58px;margin-top:8px;font-size:16.5px}.m2.air .nt{margin-top:16px}
`;
  const I = {
    ham: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
    home: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-7 8 7v9H4z"/></svg>',
    chk: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    arr: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    plus: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    no: '<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#B42318"/><path d="M8 8l8 8M16 8l-8 8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>',
    ok: `<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="${T}"/><path d="M7 12.5l3.5 3.5L17 9" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  };
  const NAMES = ['말씀', '퀴즈', '기도', '암송'], KEYS = ['w', 'q', 'p', 'r'];
  const nav = (active, stt) => `<div class=nv>${NAMES.map((n, i) => `<div class="${i === active ? 'on' : ''} ${i !== active && stt[i] === '완료' ? 'dn' : ''}">${n}<small>${stt[i]}</small></div>`).join('')}<div>미션홈<small>돌아가기</small></div></div>`;
  const bar = k => `<div class=ab><div class=l>${I.ham}<span style="font-weight:600">성경미션</span><small>›</small><span>${NAMES[KEYS.indexOf(k)]}</span></div><div class="r hm">${I.home}홈으로</div></div>`.replace('<small>›</small>', `<small><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></small>`);
  const top = (label, date, title, ref) => `<div class=ttl><div class=k>${label}<span>${date}</span></div><div class=fs><i>가-</i><i>100%</i><i>가+</i></div></div><h1 class=big>${title}</h1><div class=ref>${ref}</div>`;
  const sh = (n, t, r, rc) => `<div class=sh><i>${n}</i><b>${t}</b><span ${rc ? `style="color:${rc}"` : ''}>${r}</span></div>`;
  const wrap = (k, inner, active, stt, air = true) => `<div class="m2 ${air ? 'air' : ''}" data-a2=1>${bar(k)}${inner}${nav(active, stt)}</div>`;
  const S = {};
  const btn = (id, label, pt, done) => `<div class="bt ${done ? 'dn' : ''}" id=${id}>${label}<em>${done ? I.chk + '완료 ' + pt : pt}</em></div>`;
  const cancel = done => done ? '<div class=nt>잘못 눌렀으면 완료 버튼을 한 번 더 눌러 취소해요 (오늘만)</div>' : '';

  // ── 말씀 ──
  const readBox = `<div class="cd box"><b style="color:${T};font:800 13px Pre">창세기 24장</b><div style="margin-top:4px;font-size:15px"><sup style="color:${T};font-weight:800">1</sup> 아브라함이 나이 많아 늙었고 여호와께서 모든 일에 아브라함에게 복을 주신지라</div><div class=lk style="margin-top:6px">더 보기 ${I.arr}</div></div>`;
  const wordScr = done => wrap('w', `${top('오늘의 말씀', '1월 5일 (화)', '믿음의 종의 기도', '창세기 24장 1~9절')}
   <div class=sec>${sh('01', '오늘 이야기', '10초')}<div class=cd>아브라함의 종은 먼저 기도했어요.</div></div>
   <div class=sec>${sh('02', '성경 읽기', '창세기 24장 1~9절')}${readBox}</div>
   <div class=sec>${sh('03', '어떻게 읽었나요?', done ? '미션 완료' : '눌러서 알려 주세요', done ? T : '')}
    ${btn('b1', '혼자 읽었어요', done ? '+1점' : '1점', done)}${btn('b2', '부모님께 읽어드렸어요', '1점', false)}
    <div class="nt ${done ? 'g' : ''}">둘 중 하나만 눌러도 미션 완료예요</div>${cancel(done)}</div>`, 0, [done ? '완료' : '진행중', '아직', '아직', '아직']);
  S.wordPre = () => wordScr(false); S.wordDone = () => wordScr(true);

  // ── 퀴즈 ──
  const quiz = state => {
    const o = (n, t, cls = '', sub = '', ic = '') => `<div class="op ${cls}" id=o${n}><u>${n}</u><div class=tx>${sub ? `<small>${sub}</small>` : ''}${t}</div>${ic}</div>`;
    const sel = state === 'sel', ok = state === 'ok', bad = state === 'bad';
    const opts = ok ? o(1, '물을 마셨어요', 'dm') + o(2, '하나님께 기도했어요', 'ok', '정답', I.ok) + o(3, '잠을 잤어요', 'dm')
      : bad ? o(1, '물을 마셨어요', 'no', '내가 고른 답 · 오답', I.no) + o(2, '하나님께 기도했어요') + o(3, '잠을 잤어요')
      : o(1, '물을 마셨어요') + o(2, '하나님께 기도했어요', sel ? 'on' : '') + o(3, '잠을 잤어요');
    const meta = ok ? '정답!' : bad ? '1번 남았어요' : '기회 2번';
    const metaC = ok ? T : bad ? '#B42318' : '';
    const tail = ok ? `<div class="nt g">정답! +1점</div><div class="bt off" style="justify-content:center;gap:8px;font-weight:800">정답을 맞혔어요 ${I.chk}</div>`
      : `<div class="bt ${sel ? '' : 'off'}" id=sb style="justify-content:center;font-weight:800;margin-top:16px">답 제출하기</div><div class=nt>${sel ? '고른 답을 확인하고 제출해 주세요' : '답을 먼저 골라 주세요'}</div>`;
    return wrap('q', `${top('오늘의 퀴즈', '1월 5일 (화)', '믿음의 종의 기도', '창세기 24장 1~9절')}
     <div class=sec>${sh('01', '문제', '객관식')}<div class=cd>종은 우물가에서 가장 먼저 무엇을 했나요?</div></div>
     <div class=sec>${sh('02', '정답을 골라요', meta, metaC)}${opts}${tail}</div>${ok ? `<div class=sec>${sh('03', '해설', '정답 +1점', T)}<div class="cd box">먼저 하나님께 기도했어요(창 24:12).</div></div>` : ''}`, 1, ['완료', ok ? '완료' : '진행중', '아직', '아직'], !ok);
  };
  S.quizPre = () => quiz('pre'); S.quizSel = () => quiz('sel'); S.quizOk = () => quiz('ok'); S.quizBad = () => quiz('bad');

  // ── 기도 ──
  const prayer = done => wrap('p', `${top('오늘의 기도', '1월 5일 (화)', '신뢰 <span style="font:600 16px Pre;color:' + MUT + '">(Trust)</span>', '잠언 3장 5~6절')}
   <div class=sec>${sh('01', '오늘의 성경 본문', '3장 5~6절')}<div class=lk style="padding:4px 0">본문 보기 ${I.plus}</div></div>
   <div class=sec>${sh('02', '오늘의 기도문', '')}<div class="cd box">하나님, <b style="color:${TD}">철수</b>가 하나님을 온 마음으로 믿게 해 주세요.</div></div>
   <div class=sec>${sh('03', '누구를 위해 기도했나요?', done ? '미션 완료' : '눌러서 알려 주세요', done ? T : '')}
    ${btn('b1', '나를 위해 기도했어요', done ? '+1점' : '1점', done)}${btn('b2', '가족·친구를 위해 기도했어요', '1점', false)}
    <div class="nt ${done ? 'g' : ''}">둘 중 하나만 눌러도 미션 완료예요</div>${cancel(done)}</div>`, 2, ['완료', '완료', done ? '완료' : '진행중', '아직']);
  S.prayPre = () => prayer(false); S.prayDone = () => prayer(true);

  // ── 암송 ──
  const recite = done => wrap('r', `${top('오늘의 암송', '1월 3일 ~ 9일', '하나님은 우리를<br>얼마나 사랑하실까요?', '요한복음 3:16')}
   <div class=sec>${sh('01', '외울 구절', '')}<div class="cd box" style="font-size:15.5px"><sup style="color:${T};font-weight:800">16</sup> 하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니 이는 저를 믿는 자마다 멸망치 않고 영생을 얻게 하려 하심이라</div></div>
   <div class=sec>${sh('02', '이번 주 공과 요점', '1과')}<div class=lk style="padding:4px 0">요점 보기 ${I.plus}</div></div>
   <div class=sec>${sh('03', '외웠나요?', done ? '이번 주 완료' : '눌러서 알려 주세요', done ? T : '')}
    ${btn('b1', '암송했어요', done ? '+1점' : '1점', done)}<div class="nt ${done ? 'g' : ''}">한 주에 한 번 · 1점. 외운 날에 점수가 들어가요.</div></div>`, 3, ['완료', '완료', '완료', done ? '완료' : '진행중']);
  S.recitePre = () => recite(false); S.reciteDone = () => recite(true);

  // ── 미션홈: 최신 앱은 인사 · 나의 기록 · 선물 · 팀 카드 아래에 「오늘의 미션」 4장 · 달력. 영상은 「오늘의 미션」이 가운데 오게 내린 모습.
  //    #sc 를 올리고 내려 화면 내려가기를 보여 줄 수 있다(S.homeTop = 맨 위에서 시작). 장면 코드는 #gr #c0~#c3 를 찾는다. ──
  const CT = [['말씀', '창세기 24장 1~9절', '믿음의 종의 기도', '2점'], ['퀴즈', '오늘 말씀에서 한 문제', '2번 도전할 수 있어요', '1점'], ['기도', '신뢰', '잠언 3장 5~6절', '2점'], ['암송', '요한복음 3:16', '하나님은 우리를 얼마나 사랑하실까요?', '1점']];
  const hcss = `
.m2.hm2{background:#F4F7F6}
.m2.hm2 .ab{position:absolute;left:0;right:0;top:0;z-index:3}
.m2.hm2 #sc{position:absolute;left:0;right:0;top:58px}
.m2 .card{margin:14px 16px 0;background:#fff;border-radius:12px;padding:16px 18px}
.m2.hm2 .hello{background:#DCF0EA}
.m2.hm2 .gh{display:flex;justify-content:space-between;align-items:baseline;margin:22px 20px 0}
.m2.hm2 .gh b{font:800 20px Pre}.m2.hm2 .gh span{font:700 14px Pre;color:${MUT}}.m2.hm2 .gh span b{font-size:16px;color:${INK}}
.m2.hm2 .pg{margin:10px 20px 0;height:7px;border-radius:4px;background:#D3E6DF;overflow:hidden}.m2.hm2 .pg i{display:block;height:100%;background:${T}}
.m2.hm2 #gr{position:relative;margin:14px 16px 0;display:grid;grid-template-columns:1fr 1fr;gap:12px}
.m2.hm2 .cd2{position:relative;height:184px;border-radius:12px;padding:16px;background:#D5ECE4;border:2px solid ${T};box-shadow:0 4px 8px rgba(10,95,78,.14)}
.m2.hm2 .cd2 .no{font:800 14px Pre;color:${T}}.m2.hm2 .cd2 h3{position:absolute;left:16px;top:70px;font:800 21px Pre}
.m2.hm2 .cd2 p{position:absolute;left:16px;top:102px;right:10px;font:600 13px/1.45 Pre;color:${MUT}}.m2.hm2 .cd2 .pt{position:absolute;right:14px;bottom:12px;font:800 14px Pre}
.m2.hm2 .cd2 .bd{position:absolute;right:12px;top:12px;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;border:2.5px solid ${T};color:${T};font:800 12.5px Pre;transform:rotate(-8deg)}
.m2.hm2 .cd2.done{background:#E9ECEC;border-color:#C9D2D0;box-shadow:none}.m2.hm2 .cd2.done .no,.m2.hm2 .cd2.done h3,.m2.hm2 .cd2.done .pt{color:#7B8884}
.m2.hm2 .cd2.done .bd{background:${T};color:#fff}
.m2 .nvh{position:absolute;left:0;right:0;bottom:0;height:70px;background:#fff;border-top:1px solid ${LN};display:flex;z-index:3}
.m2 .nvh div{flex:1;text-align:center;padding-top:10px;font:700 12px Pre;color:${MUT}}.m2 .nvh div.on{color:${T}}
.m2 .nvh svg{display:block;margin:0 auto 4px}
`;
  const CHR = c => `<svg width="${c||13}" height="${c||13}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><path d="M9 5l7 7-7 7"/></svg>`;
  const hbar = `<div class=ab><div class=l>${I.ham}<span>성경미션</span></div><div class="r hm">${I.home}홈으로</div></div>`;
  const NAVI = ['M4 11l8-7 8 7v9H4z M10 20v-5h4v5', 'M4 9h16v4H4z M5.5 13h13v7h-13z M12 9v11 M12 9c-3-5-6-1-3 0 M12 9c3-5 6-1 3 0', 'M9 11a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6 M16 10.5a2.6 2.6 0 1 0 0-5 M18 14.5c2 .8 3 2.8 3 5', 'M9 11a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6 M15 8h6 M15 12h6 M15 16h4'];
  const homeNav = on => `<div class=nvh>${['미션홈', '선물함', '팀보기', '참여자'].map((t, i) => `<div class="${i === on ? 'on' : ''}"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${NAVI[i]}"/></svg>${t}</div>`).join('')}</div>`;
  const hello = `<div class="card hello"><div style="font:800 15px Pre;color:${TD}">도전<i style="font-style:normal">!!!</i> 성경미션</div><div style="font:600 12px Pre;color:${MUT};margin-top:3px">"거룩한 습관 만들기" 프로그램에 오심을 환영해요.</div><div style="height:1px;background:rgba(10,95,78,.16);margin:12px 0"></div><div style="display:flex;justify-content:space-between;align-items:flex-end"><b style="font:800 21px/1.3 Pre">김철수님,<br>안녕하세요</b><span style="font:800 13px Pre;color:${TD}">1월 5일 (화)</span></div></div>`;
  const bars = (wv) => `<div style="display:flex;justify-content:space-between;align-items:flex-end;height:76px;margin-top:6px">${wv.map((v, i) => `<div style="width:34px;text-align:center"><div style="font:800 11px Pre;color:${INK}">${v}</div><div style="height:${v ? Math.min(40, 6 + v * 6) : 3}px;border-radius:5px;background:${i === 6 ? T : v ? '#4DB49A' : '#D8EAE3'};margin:2px 0"></div><div style="font:600 11px Pre;color:${i === 6 ? T : MUT}">${['수', '목', '금', '토', '일', '월', '오늘'][i]}</div><div style="font:${i === 6 ? 800 : 600} 12px Pre;color:${i === 6 ? T : INK}">${[30, 31, 1, 2, 3, 4, 5][i]}</div></div>`).join('')}</div>`;
  const record = (dn, wv) => { const n = dn.filter(Boolean).length, sum = wv.reduce((a, b) => a + b, 0); return `<div class=card><b style="font:800 16px Pre">나의 기록</b><div style="display:flex;gap:18px;align-items:center;margin-top:10px"><div style="position:relative;width:82px;height:82px;flex:none"><svg width="82" height="82" viewBox="0 0 82 82" style="position:absolute;inset:0;transform:rotate(-90deg)"><circle cx="41" cy="41" r="37" fill="none" stroke="${TL}" stroke-width="8"/><circle cx="41" cy="41" r="37" fill="none" stroke="${T}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${n * 58.1 + .1} 232.5"/></svg><div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center"><div><b style="font:800 19px Pre">${n}/4</b><div style="font:600 10px Pre;color:${MUT}">오늘 미션</div></div></div></div><div><div style="font:600 12px Pre;color:${MUT}">올해 총 포인트</div><div><b style="font:800 30px Pre;color:${T}">${sum}</b> <span style="font:700 13px Pre">점</span></div><div style="font:600 12px Pre">오늘 <b style="color:${T}">+${wv[6]}점</b> 받았어요</div></div></div><div style="display:flex;justify-content:space-between;border-top:1px solid ${LN};margin-top:12px;padding-top:10px;font:800 13px Pre"><span>최근 7일 <span style="color:${T}">${sum}점</span></span><span style="font:700 12px Pre;color:${T}">달력·주간 보기 ${CHR(11)}</span></div>${bars(wv)}<div style="display:flex;justify-content:center;gap:12px;margin-top:8px;font:600 10.5px Pre;color:${MUT}">${[['#0D7A68', '보는 날'], ['#6FC2AE', '네 가지 다 한 날'], ['#CFEDE5', '그 외']].map(r => `<span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${r[0]};margin-right:4px"></i>${r[1]}</span>`).join('')}</div></div>`; };
  const team = `<div class=card style="border:2px solid ${T}"><div style="display:flex;gap:12px"><div style="width:46px;height:46px;border-radius:10px;background:${TL};color:${T};display:grid;place-items:center;flex:none"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6 M16 10.5a2.6 2.6 0 1 0 0-5 M18 14.5c2 .8 3 2.8 3 5"/></svg></div><div><b style="font:800 15.5px Pre">가족·친구팀을 구성해 보세요</b><p style="font:500 12px/1.5 Pre;color:${MUT};margin:6px 0 12px">함께 미션을 하면 서로 응원하며 꾸준히 이어갈 수 있어요. 가족팀과 친구팀 중 하나를 골라 시작하세요.</p></div></div><div style="display:flex;gap:8px">${['가족팀 만들기', '친구팀 만들기'].map(t => `<div style="flex:1;height:42px;border-radius:8px;background:${T};color:#fff;display:grid;place-items:center;font:800 14px Pre">${t}</div>`).join('')}</div><div style="text-align:center;margin-top:10px;font:700 12.5px Pre;color:${TD}">팀에 참여하기 ${CHR(11)}</div></div>`;
  const DAYS = [27, 28, 29, 30, 31, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 1, 2, 3, 4, 5, 6];
  const cal = `<div class=card style="padding:14px 12px"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font:800 16px Pre">2027년 1월</b><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:10px"><path d="M5 12h14M13 6l6 6-6 6"/></svg></div><div style="display:grid;grid-template-columns:repeat(7,1fr);text-align:center;margin-top:10px;row-gap:6px;font:600 13px Pre">${['일', '월', '화', '수', '목', '금', '토'].map((d, i) => `<span style="color:${i === 0 ? '#C2410C' : MUT};font-size:12px">${d}</span>`).join('')}${DAYS.map((n, i) => { const out = i < 5 || i > 35, d = out ? 0 : n; return `<span style="color:${out ? '#B4C0BC' : i % 7 === 0 ? '#C2410C' : INK};${d === 5 ? `border:2px solid ${T};border-radius:8px;` : ''}padding:2px 0;line-height:15px">${n}<div style="font:700 10px Pre;height:12px;color:${d && d <= 5 ? T : MUT}">${d ? (d <= 5 ? '0' : '-') : ''}</div></span>`; }).join('')}</div></div>`;
  const SC = 758;   // 「오늘의 미션」 4장이 화면 가운데쯤 오는 내림 값
  const homeScr = (dn, wv, scroll) => {
    const NN = dn.filter(Boolean).length;
    const card = i => `<div id=c${i} class="cd2 ${dn[i] ? 'done' : 'todo'}"><span class=no>0${i + 1}</span><div class=bd id=b${i}>${dn[i] ? '완료' : '미완료'}</div><h3>${CT[i][0]}</h3><p>${CT[i][1]}<br>${CT[i][2]}</p><span class=pt>${dn[i] && i === 0 ? '+1점' : CT[i][3]}</span></div>`;
    return `<div class="m2 hm2" data-a2=1>${hbar}<div id=sc style="top:${58 - scroll}px" data-sc=${SC}>${hello}${record(dn, wv)}<div class=card style="padding:12px 18px;background:#EAF5F1"><div style="display:flex;justify-content:space-between;align-items:center"><div><div style="font:600 12px Pre;color:${MUT}">내 선물 · 쓸 수 있는 점수</div><b style="font:800 17px Pre;color:${T}">0점</b><div style="font:600 12px Pre;color:${MUT}">고를 수 있는 선물이 아직 없어요</div></div><span style="color:${T}">${CHR(16)}</span></div><div style="height:5px;border-radius:3px;background:#B9DFD3;margin-top:8px"></div></div>${team}
    <div class=gh><b>오늘의 미션</b><span><b>${NN}</b> / 4 완료</span></div><div class=pg><i style="width:${NN * 25}%"></i></div>
    <div id=gr>${[0, 1, 2, 3].map(card).join('')}</div>${cal}</div>${homeNav(0)}</div>`;
  };
  S.home = (dn = [0, 0, 0, 0], wv = [0, 0, 0, 0, 0, 0, 0]) => homeScr(dn, wv, SC);
  S.homeTop = (dn = [0, 0, 0, 0], wv = [0, 0, 0, 0, 0, 0, 0]) => homeScr(dn, wv, 0);
  // ── 지난 날(어제) 화면: 안내 카드(#bn) — 영상에서는 쓰지 않지만 좌표를 재는 코드가 있다
  S.past = () => `<div class="m2 hm2" data-a2=1>${hbar}<div id=sc><div class=card id=bn style="background:#FFF3E6;border:2px solid #F59E0B"><b style="font:800 17px Pre">오늘이 아닌 날을 보고 있어요</b><p style="font:600 13px/1.5 Pre;margin-top:6px">이 날의 미션은 지금도 할 수 있어요 (오늘 포함 2일 안의 날만 할 수 있어요).</p><div style="margin-top:12px;height:44px;border-radius:8px;background:${T};color:#fff;display:grid;place-items:center;font:800 15px Pre">오늘 날짜로 이동</div></div></div>${homeNav(0)}</div>`;
  window.A2 = { record, CHR, css: css + hcss, S, names: Object.keys(S), html: (n, ...a) => S[n](...a), M, T, I, homeNav, hbar };
})();
