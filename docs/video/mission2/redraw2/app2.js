// 영상 2 용: 실제 앱 화면(shots)을 흉내 내 새로 디자인한 앱 화면. 390 x 844. 이모지 · 기호 글자 없음(그림은 SVG). 글자는 실제 앱과 같게.
(function () {
  const M = { w: ['#10B981', '#047857', '#E3F6EE'], q: ['#3B82F6', '#1D4ED8', '#E6EEFC'], p: ['#EC4899', '#BE185D', '#FCE6F1'], r: ['#F59E0B', '#B45309', '#FDF1DC'] };
  const INK = '#0F2F28', MUT = '#5B7B72', LN = '#DCEBE6';
  const css = `
.m2{position:absolute;inset:0;background:linear-gradient(#F6FAF8,#EEF5F2);font-family:Pre,sans-serif;color:${INK};letter-spacing:-.02em;overflow:hidden;font-weight:500}
.m2 *{box-sizing:border-box}
.m2 .st{height:44px;display:flex;justify-content:space-between;align-items:center;padding:0 26px;font:700 15px Pre}
.m2 .ab{height:46px;display:flex;justify-content:space-between;align-items:center;padding:0 18px}
.m2 .ab b{font:800 17px Pre}.m2 .ab small{font:600 14px Pre;color:${MUT}}
.m2 .hm{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border-radius:16px;background:#fff;border:1px solid ${LN};font:700 13px Pre;color:${INK}}
.m2 .hero{margin:6px 16px 0;border-radius:26px;padding:16px 20px 16px;color:#fff;position:relative;overflow:hidden}
.m2 .hero:after{content:"";position:absolute;right:-36px;top:-46px;width:160px;height:160px;border-radius:50%;background:rgba(255,255,255,.13)}
.m2 .hero .tg{display:inline-flex;gap:8px;align-items:center;height:26px;padding:0 12px;border-radius:13px;background:rgba(255,255,255,.2);font:700 12.5px Pre}
.m2 .hero h1{font:800 25px/1.25 Pre;margin-top:10px;letter-spacing:-.03em}
.m2 .hero p{font:800 14.5px Pre;margin-top:4px;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.25)}
.m2 .sec{margin:14px 16px 0}
.m2 .sh{display:flex;align-items:center;gap:9px;margin-bottom:8px}
.m2 .sh i{font-style:normal;width:26px;height:26px;border-radius:8px;display:grid;place-items:center;font:800 13px Pre;color:#fff}
.m2 .sh b{font:800 16.5px Pre}.m2 .sh span{margin-left:auto;font:700 12.5px Pre;color:${MUT}}
.m2 .cd{background:#fff;border-radius:20px;padding:14px 16px;box-shadow:0 8px 20px rgba(14,60,50,.08);font:500 15.5px/1.55 Pre}
.m2 .bt{height:50px;border-radius:16px;display:flex;align-items:center;justify-content:space-between;padding:0 18px;font:700 15.5px Pre;background:#fff;border:1.5px solid var(--l);box-shadow:0 6px 14px rgba(14,60,50,.07);margin-top:9px;color:${INK}}
.m2 .bt em{font-style:normal;font:700 13px Pre;color:var(--c)}
.m2 .bt.on{background:linear-gradient(135deg,var(--c),var(--d));color:#fff;border-color:transparent;box-shadow:0 10px 22px color-mix(in srgb,var(--c) 38%,transparent)}
.m2 .bt.on em{color:#fff}
.m2 .bt.off{opacity:.55;box-shadow:none}
.m2 .nt{text-align:center;font:600 12.5px Pre;color:${MUT};margin-top:9px}.m2 .nt.g{color:var(--d);font-weight:800}
.m2 .op{display:flex;align-items:center;gap:12px;min-height:50px;padding:8px 16px;border-radius:16px;background:#fff;border:1.5px solid var(--l);margin-top:9px;font:600 15.5px Pre;box-shadow:0 6px 14px rgba(14,60,50,.06)}
.m2 .op u{text-decoration:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:var(--l);color:var(--d);font:800 14px Pre;flex:none}
.m2 .op small{display:block;font:800 12px Pre;margin-top:1px}
.m2 .op.on{background:linear-gradient(135deg,var(--c),var(--d));color:#fff;border-color:transparent;box-shadow:0 10px 22px color-mix(in srgb,var(--c) 38%,transparent)}.m2 .op.on u{background:rgba(255,255,255,.25);color:#fff}
.m2 .op.ok{border:2px solid ${M.w[0]};background:#EAF8F2;color:#065F46}.m2 .op.ok u{background:${M.w[0]};color:#fff}.m2 .op.ok small{color:${M.w[1]}}
.m2 .op.no{border:2px solid #E5484D;background:#FDECEC;color:#B42318}.m2 .op.no u{background:#E5484D;color:#fff}.m2 .op.no small{color:#B42318}
.m2 .op.dm{opacity:.45;box-shadow:none}
.m2 .nv{position:absolute;left:0;right:0;bottom:0;height:74px;background:#fff;border-top:1px solid ${LN};display:flex;box-shadow:0 -8px 20px rgba(14,60,50,.05)}
.m2 .nv div{flex:1;text-align:center;padding-top:14px;position:relative;font:800 14.5px Pre;color:#64748B}
.m2 .nv div small{display:block;font:700 12px Pre;margin-top:3px;color:#94A3B8}
.m2 .nv div.on{color:var(--c)}.m2 .nv div.on:before{content:"";position:absolute;left:14px;right:14px;top:0;height:4px;border-radius:0 0 4px 4px;background:var(--c)}
.m2 .nv div.on small,.m2 .nv div.dn small{color:var(--d)}
.m2 .flag{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 11px;border-radius:13px;font:800 12.5px Pre}
`;
  const house = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/></svg>';
  const ST = '<div class="st"><span>9:41</span><svg width="52" height="14" viewBox="0 0 52 14"><rect x="0" y="8" width="3" height="5" rx="1" fill="#0F2F28"/><rect x="6" y="5" width="3" height="8" rx="1" fill="#0F2F28"/><rect x="12" y="2" width="3" height="11" rx="1" fill="#0F2F28"/><rect x="26" y="1" width="24" height="12" rx="3.5" fill="none" stroke="#0F2F28" stroke-width="1.4"/><rect x="28" y="3" width="17" height="8" rx="2" fill="#0F2F28"/></svg></div>';
  const NAMES = ['말씀', '퀴즈', '기도', '암송'], KEYS = ['w', 'q', 'p', 'r'];
  const nav = (active, stt) => `<div class=nv>${NAMES.map((n, i) => `<div style="--c:${M[KEYS[i]][0]};--d:${M[KEYS[i]][1]}" class="${i === active ? 'on' : ''} ${stt[i] === '완료' ? 'dn' : ''}">${n}<small>${stt[i]}</small></div>`).join('')}<div style="--c:#0E7C66;--d:#0E7C66">미션홈<small>돌아가기</small></div></div>`;
  const bar = k => `<div class=ab><b>성경미션 <small>›</small> ${NAMES[KEYS.indexOf(k)]}</b><span class=hm>${house}홈으로</span></div>`;
  const hero = (k, label, title, ref) => `<div class=hero style="background:linear-gradient(135deg,${M[k][0]},${M[k][1]})"><span class=tg>${label}<span style="opacity:.7">|</span>1월 5일 (화)</span><h1>${title}</h1><p>${ref}</p></div>`;
  const sh = (k, n, t, r, rc) => `<div class=sh><i style="background:${M[k][0]}">${n}</i><b>${t}</b><span ${rc ? `style="color:${rc}"` : ''}>${r}</span></div>`;
  const wrap = (k, inner, active, stt) => `<div class="m2" data-a2=1 style="--c:${M[k][0]};--d:${M[k][1]};--l:${M[k][2]}">${bar(k)}${inner}${nav(active, stt)}</div>`;
  const S = {};
  const readBox = `<div class=cd><b style="color:${M.w[1]};font:800 13px Pre">창세기 24장</b><div style="margin-top:4px;font-size:15px;line-height:1.55"><sup style="color:${M.w[0]};font-weight:800">1</sup> 아브라함이 나이 많아 늙었고 여호와께서 모든 일에 아브라함에게 복을 주신지라</div><div style="text-align:center;margin-top:6px;font:800 13.5px Pre;color:${M.w[1]}">더 보기</div></div>`;
  const wordScr = done => wrap('w', `${hero('w', '오늘의 말씀', '믿음의 종 기도', '창세기 24장 1~9절')}
   <div class=sec>${sh('w', '01', '오늘 이야기', '10초')}<div class=cd style="padding:12px 16px">아브라함의 종은 먼저 기도했어요.</div></div>
   <div class=sec>${sh('w', '02', '성경 읽기', '창세기 24장 1~9절')}${readBox}</div>
   <div class=sec>${sh('w', '03', '어떻게 읽었나요?', done ? '미션 완료' : '눌러서 알려 주세요', done ? M.w[1] : '')}
    <div class="bt ${done ? 'on' : ''}" id=b1>혼자 읽었어요<em>${done ? '완료 +1점' : '1점'}</em></div><div class=bt id=b2>부모님께 읽어드렸어요<em>1점</em></div>
    <div class="nt ${done ? 'g' : ''}">둘 중 하나만 눌러도 미션 완료예요</div>${done ? '<div class=nt>잘못 눌렀으면 완료 버튼을 한 번 더 눌러 취소해요 (오늘만)</div>' : ''}</div>`, 0, [done ? '완료' : '진행중', '아직', '아직', '아직']);
  S.wordPre = () => wordScr(false); S.wordDone = () => wordScr(true);
  const quizHero_ = () => hero('q', '오늘의 퀴즈', '믿음의 종 기도', '창세기 24장 1~9절');
  const qStt = ['완료', '진행중', '아직', '아직'];
  const quiz = (state) => {
    const o = (n, t, cls = '', sub = '') => `<div class="op ${cls}" id=o${n}><u>${n}</u><div>${t}${sub ? `<small>${sub}</small>` : ''}</div></div>`;
    const sel = state === 'sel', ok = state === 'ok', bad = state === 'bad';
    const opts = ok ? o(1, '물을 마셨어요', 'dm') + o(2, '하나님께 기도했어요', 'ok', '정답') + o(3, '잠을 잤어요', 'dm')
      : bad ? o(1, '물을 마셨어요', 'no', '내가 고른 답 · 오답') + o(2, '하나님께 기도했어요') + o(3, '잠을 잤어요')
      : o(1, '물을 마셨어요') + o(2, '하나님께 기도했어요', sel ? 'on' : '') + o(3, '잠을 잤어요');
    const meta = ok ? '정답!' : bad ? '1번 남았어요' : '기회 2번';
    const metaC = ok ? M.w[1] : bad ? '#E5484D' : '';
    const tail = ok ? `<div class="nt g">정답! +1점</div><div class="bt off" style="justify-content:center">정답을 맞혔어요</div>` : `<div class="bt ${sel ? 'on' : 'off'}" id=sb style="justify-content:center;font-weight:800">답 제출하기</div><div class=nt>${sel ? '고른 답을 확인하고 제출해 주세요' : '답을 먼저 골라 주세요'}</div>`;
    return wrap('q', `${quizHero_()}<div class=sec>${sh('q', '01', '문제', '객관식')}<div class=cd style="padding:12px 16px">종은 우물가에서 가장 먼저 무엇을 했나요?</div></div>
     <div class=sec>${sh('q', '02', '정답을 골라요', meta, metaC)}${opts}${tail}</div>${ok ? `<div class=sec>${sh('q', '03', '해설', '정답 +1점', M.w[1])}<div class=cd style="padding:12px 16px">먼저 하나님께 기도했어요(창 24:12).</div></div>` : ''}`, 1, qStt);
  };
  S.quizPre = () => quiz('pre'); S.quizSel = () => quiz('sel'); S.quizOk = () => quiz('ok'); S.quizBad = () => quiz('bad');
  const prayer = done => wrap('p', `${hero('p', '오늘의 기도', '신뢰 <span style="font:700 17px Pre;opacity:.9">(Trust)</span>', '잠언 3장 5~6절')}
   <div class=sec>${sh('p', '01', '오늘의 성경 본문', '3장 5~6절')}<div class=cd style="padding:12px 16px;text-align:center;font:800 14px Pre;color:${M.p[1]}">본문 보기 +</div></div>
   <div class=sec>${sh('p', '02', '오늘의 기도문', '')}<div class=cd style="padding:14px 16px">하나님, ○○이(가) 하나님을 온 마음으로 믿게 해 주세요.</div></div>
   <div class=sec>${sh('p', '03', '누구를 위해 기도했나요?', done ? '미션 완료' : '눌러서 알려 주세요', done ? M.p[1] : '')}
    <div class="bt ${done ? 'on' : ''}" id=b1>나를 위해 기도했어요<em>${done ? '완료 +1점' : '1점'}</em></div><div class=bt id=b2>가족·친구를 위해 기도했어요<em>1점</em></div>
    <div class="nt ${done ? 'g' : ''}">둘 중 하나만 눌러도 미션 완료예요</div>${done ? '<div class=nt>잘못 눌렀으면 완료 버튼을 한 번 더 눌러 취소해요 (오늘만)</div>' : ''}</div>`, 2, ['완료', '완료', done ? '완료' : '진행중', '아직']);
  S.prayPre = () => prayer(false); S.prayDone = () => prayer(true);
  const recite = done => wrap('r', `${hero('r', '오늘의 암송', '하나님은 우리를<br>얼마나 사랑하실까요?', '요한복음 3:16').replace('1월 5일 (화)', '1월 3일 ~ 9일')}
   <div class=sec>${sh('r', '01', '외울 구절', '')}<div class=cd style="padding:12px 16px;font-size:15px"><sup style="color:${M.r[1]};font-weight:800">16</sup> 하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니 이는 저를 믿는 자마다 멸망치 않고 영생을 얻게 하려 하심이라</div></div>
   <div class=sec>${sh('r', '02', '이번 주 공과 요점', '1과')}<div class=cd style="padding:12px 16px;text-align:center;font:800 14px Pre;color:${M.r[1]}">요점 보기 +</div></div>
   <div class=sec>${sh('r', '03', '외웠나요?', done ? '이번 주 완료' : '눌러서 알려 주세요', done ? M.r[1] : '')}
    <div class="bt ${done ? 'on' : ''}" id=b1>암송했어요<em>${done ? '완료 +1점' : '1점'}</em></div><div class="nt ${done ? 'g' : ''}">한 주에 한 번 · 1점. 외운 날에 점수가 들어가요.</div></div>`, 3, ['완료', '완료', '완료', done ? '완료' : '진행중']);
  S.recitePre = () => recite(false); S.reciteDone = () => recite(true);

  // ── 미션홈(오늘의 미션 카드 4장 + 최근 7일) · 위치는 영상 코드가 id/class 로 찾는다(#gr #c0~#c3 #b0~#b3 .wk .bars .bc)
  const PT = ['1점', '1점', '2점', '1점'], CT = [['말씀', '창세기 24장 1~9절', '믿음의 종의 기도'], ['퀴즈', '오늘 말씀에서 한 문제', '1번 도전할 수 있어요'], ['기도', '신뢰', '잠언 3장 5~6절'], ['암송', '요한복음 3:16', '하나님은 우리를 얼마나 사랑하실까요?']];
  const hcss = `
.m2.hm2 .hd2{position:absolute;left:18px;right:18px;top:14px;display:flex;justify-content:space-between;align-items:center}
.m2.hm2 .hd2 b{font:800 25px Pre;letter-spacing:-.03em}.m2.hm2 .hd2 span{display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 13px;border-radius:15px;background:#fff;border:1px solid ${LN};font:700 13.5px Pre;color:${MUT}}.m2.hm2 .hd2 span b{font:800 15px Pre;color:#0E7C66}
.m2.hm2 .pg{position:absolute;left:18px;right:18px;top:58px;height:10px;border-radius:5px;background:#D3E6DF;overflow:hidden}.m2.hm2 .pg i{display:block;height:100%;border-radius:5px;background:linear-gradient(90deg,#34D399,#0E7C66)}
.m2.hm2 #gr{position:absolute;left:16px;top:84px;width:378px;display:grid;grid-template-columns:1fr 1fr;gap:12px}
.m2.hm2 .cd2{position:relative;height:178px;border-radius:24px;padding:14px 16px;overflow:hidden}
.m2.hm2 .cd2:after{content:"";position:absolute;right:-30px;bottom:-40px;width:110px;height:110px;border-radius:50%;background:rgba(255,255,255,.14)}
.m2.hm2 .cd2.todo{color:#fff;background:linear-gradient(145deg,var(--c),var(--d));box-shadow:0 12px 24px color-mix(in srgb,var(--c) 32%,transparent)}
.m2.hm2 .cd2.done{background:#fff;border:2px solid var(--c);box-shadow:0 8px 18px rgba(14,60,50,.08)}
.m2.hm2 .cd2 .no{font:800 14px Pre;opacity:.65}.m2.hm2 .cd2 h3{position:absolute;left:16px;top:60px;font:800 27px Pre;letter-spacing:-.03em}
.m2.hm2 .cd2 p{position:absolute;left:16px;top:98px;right:10px;font:600 13px/1.4 Pre;opacity:.85}.m2.hm2 .cd2 .pt{position:absolute;right:14px;bottom:12px;font:800 16px Pre;z-index:1}
.m2.hm2 .cd2 .bd{position:absolute;right:12px;top:12px;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font:800 13.5px Pre;z-index:1}
.m2.hm2 .cd2.done .bd{background:var(--l);border:3px solid var(--c);color:var(--d)}.m2.hm2 .cd2.todo .bd{border:3px dashed rgba(255,255,255,.9);color:#fff}
.m2.hm2 .wk{position:absolute;left:16px;top:480px;width:378px;height:208px;border-radius:26px;background:#fff;box-shadow:0 10px 24px rgba(14,60,50,.09);padding:16px 18px}
.m2.hm2 .wk>b{font:800 18px Pre}.m2.hm2 .wk>b span{color:#0E7C66}
.m2.hm2 .bars{position:absolute;left:14px;right:14px;top:48px;height:146px;display:flex;gap:7px;align-items:flex-end}
.m2.hm2 .bc{flex:1;height:146px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;position:relative}
.m2.hm2 .bc .v{font:700 11.5px Pre;color:#0E7C66;margin-bottom:2px}.m2.hm2 .bc i{display:block;width:100%;border-radius:8px 8px 4px 4px;background:#D8EAE3}.m2.hm2 .bc i.on{background:linear-gradient(180deg,#34D399,#0E7C66)}
.m2.hm2 .bc em{font:600 11.5px/1.25 Pre;color:#64748B;font-style:normal;text-align:center;margin-top:5px;height:30px}
.m2.hm2 .nv div{padding-top:12px}.m2.hm2 .nv svg{display:block;margin:0 auto 3px;width:26px;height:26px}
`;
  const homeNav = `<div class=nv>${[['미션홈', 'M8 22 24 8l16 14v18H8z M20 40V28h8v12', 1], ['선물함', 'M8 20h32v8H8z M10 28h28v12H10z M24 20v20 M24 20c-6-9-12-3-6 0 M24 20c6-9 12-3 6 0', 0], ['팀보기', 'M17 22a6 6 0 1 0 0-12 6 6 0 0 0 0 12z M5 40c0-7 5-12 12-12s12 5 12 12 M32 22a5 5 0 1 0 0-10 M34 28c5 1 9 5 9 12', 0], ['참여자', 'M18 22a6 6 0 1 0 0-12 6 6 0 0 0 0 12z M6 40c0-7 5-12 12-12s12 5 12 12 M32 14h12 M32 22h12 M32 30h10', 0]].map(([t, d, on]) => `<div style="--c:#0E7C66;--d:#0E7C66" class="${on ? 'on' : ''}"><svg viewBox="0 0 48 48" fill="none" stroke="${on ? '#0E7C66' : '#64748B'}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/></svg>${t}</div>`).join('')}</div>`;
  S.home = (dn = [1, 0, 0, 1], wv = [0, 0, 0, 0, 0, 6, 1]) => {
    const NN = dn.filter(Boolean).length;
    const card = i => { const k = KEYS[i], st = dn[i] ? 'done' : 'todo'; return `<div id=c${i} class="cd2 ${st}" style="--c:${M[k][0]};--d:${M[k][1]};--l:${M[k][2]}"><span class=no>0${i + 1}</span><div class=bd id=b${i}>${dn[i] ? '완료' : '미완료'}</div><h3>${CT[i][0]}</h3><p>${CT[i][1]}<br>${CT[i][2]}</p><span class=pt>${dn[i] && i === 0 ? '+1점' : PT[i]}</span></div>`; };
    return `<div class="m2 hm2" data-a2=1><div class=hd2><b>오늘의 미션</b><span><b>${NN}</b> / 4 완료</span></div><div class=pg><i style="width:${NN * 25}%"></i></div>
    <div id=gr>${[0, 1, 2, 3].map(card).join('')}</div>
    <div class=wk><b>최근 7일 <span>7점</span></b><div class=bars>${wv.map((v, i) => `<div class="bc ${i === 6 ? 'td' : ''}"><span class=v>${v}</span><i class="${v ? 'on' : ''}" id=w${i} style="height:${v ? Math.max(14, v * 14) : 4}px"></i><em>${['수', '목', '금', '토', '일', '월', '오늘'][i]}<br><b>${[30, 31, 1, 2, 3, 4, 5][i]}</b></em></div>`).join('')}</div></div>${homeNav}</div>`;
  };
  // ── 지난 날(어제) 화면: 안내 카드(#bn)
  S.past = () => `<div class="m2 hm2" data-a2=1 style="--c:#F97316"><div class=hd2><b>성경미션</b><span>1월 4일 (월)</span></div>
   <div id=bn style="position:absolute;left:16px;top:60px;width:378px;border-radius:26px;padding:16px;color:#fff;background:linear-gradient(135deg,#FB923C,#EA580C);box-shadow:0 14px 28px rgba(234,88,12,.28)">
    <div style="display:flex;gap:14px;align-items:center"><div style="width:74px;height:84px;border-radius:16px;background:#fff;color:#EA580C;text-align:center;flex:none;overflow:hidden"><div style="background:#FFEDD5;font:800 13px Pre;padding:3px 0">1월</div><div style="font:800 34px Pre;line-height:1.1">4</div><div style="font:700 12px Pre">월요일</div></div>
    <div><div style="font:800 19px Pre">오늘이 아닌 날을 보고 있어요</div><p style="font:600 12.5px/1.45 Pre;margin-top:5px;opacity:.95">미션을 보고 있어요. 이 날의 미션은 <b style="text-decoration:underline">지금도 할 수 있어요</b> (오늘 포함 2일 안의 날만 할 수 있어요).</p></div></div>
    <div style="margin-top:12px;height:46px;border-radius:23px;background:#fff;color:#EA580C;display:grid;place-items:center;font:800 15.5px Pre">오늘 날짜로 이동</div></div>
   <div style="position:absolute;left:16px;top:262px;width:378px;border-radius:26px;background:#fff;box-shadow:0 10px 24px rgba(14,60,50,.09);padding:16px 18px;height:300px">
    <b style="font:800 18px Pre">나의 기록</b>
    <div style="display:flex;gap:16px;align-items:center;margin-top:12px"><div style="width:92px;height:92px;border-radius:50%;border:9px solid #0E7C66;display:grid;place-items:center;text-align:center;flex:none"><div><b style="font:800 20px Pre">4/4</b><div style="font:600 11px Pre;color:${MUT}">이날 미션</div></div></div>
    <div><div style="font:600 12.5px Pre;color:${MUT}">올해 총 포인트</div><div><b style="font:800 32px Pre">7</b> <span style="font:700 14px Pre">점</span></div><div style="font:600 12.5px Pre;color:${MUT}">이날 <b style="color:#0E7C66">+6점</b> 받았어요</div></div></div>
    <div style="margin-top:14px;font:800 14.5px Pre">최근 7일 <span style="color:#0E7C66">6점</span></div>
    <div style="display:flex;gap:8px;align-items:flex-end;height:96px;margin-top:6px">${[0, 0, 0, 0, 0, 0, 6].map((v, i) => `<div style="flex:1;text-align:center"><div style="font:700 11px Pre;color:#0E7C66">${v}</div><div style="height:${v ? 62 : 4}px;border-radius:7px 7px 3px 3px;background:${v ? 'linear-gradient(180deg,#34D399,#0E7C66)' : '#D8EAE3'}"></div><div style="font:600 11px Pre;color:#64748B;margin-top:3px">${['화', '수', '목', '금', '토', '일', '월'][i]}</div></div>`).join('')}</div></div>${homeNav}</div>`;
  window.A2 = { css: css + hcss, S, names: Object.keys(S), html: (n, ...a) => S[n](...a), M };
})();
