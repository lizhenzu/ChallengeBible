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
  const wrap = (k, inner, active, stt) => `<div class="m2" style="--c:${M[k][0]};--d:${M[k][1]};--l:${M[k][2]}">${ST}${bar(k)}${inner}${nav(active, stt)}</div>`;
  const S = {};
  const readBox = `<div class=cd><b style="color:${M.w[1]};font:800 13px Pre">창세기 24장</b><div style="margin-top:4px;font-size:15px;line-height:1.55"><sup style="color:${M.w[0]};font-weight:800">1</sup> 아브라함이 나이 많아 늙었고 여호와께서 모든 일에 아브라함에게 복을 주신지라</div><div style="text-align:center;margin-top:6px;font:800 13.5px Pre;color:${M.w[1]}">더 보기</div></div>`;
  const wordScr = done => wrap('w', `${hero('w', '오늘의 말씀', '믿음의 종 기도', '창세기 24장 1~9절')}
   <div class=sec>${sh('w', '01', '오늘 이야기', '10초')}<div class=cd style="padding:12px 16px">아브라함의 종은 먼저 기도했어요.</div></div>
   <div class=sec>${sh('w', '02', '성경 읽기', '창세기 24장 1~9절')}${readBox}</div>
   <div class=sec>${sh('w', '03', '어떻게 읽었나요?', done ? '미션 완료' : '눌러서 알려 주세요', done ? M.w[1] : '')}
    <div class="bt ${done ? 'on' : ''}" id=b1>혼자 읽었어요<em>${done ? '완료 +1점' : '1점'}</em></div><div class=bt id=b2>부모님께 읽어드렸어요<em>1점</em></div>
    <div class="nt ${done ? 'g' : ''}">둘 중 하나만 눌러도 미션 완료예요</div>${done ? '<div class=nt>잘못 눌렀으면 완료 버튼을 한 번 더 눌러 취소해요 (오늘만)</div>' : ''}</div>`, 0, [done ? '완료' : '진행중', '아직', '아직', '아직']);
  S.wordPre = () => wordScr(false); S.wordDone = () => wordScr(true);
  const quizHero = hero('q', '오늘의 퀴즈', '믿음의 종 기도', '창세기 24장 1~9절');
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
    return wrap('q', `${quizHero}<div class=sec>${sh('q', '01', '문제', '객관식')}<div class=cd style="padding:12px 16px">종은 우물가에서 가장 먼저 무엇을 했나요?</div></div>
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
  window.A2 = { css, S, names: Object.keys(S), html: n => S[n](), M };
})();
