// 영상 3 용: 실제 앱 화면(shots3)을 보기 좋게 다시 그린 앱 화면. 390 x 844 기준. 이모지·기호 글자 없음(그림은 SVG, 역할은 글자 알약).
(function () {
  const T = '#0E7C66', T2 = '#34D399', INK = '#0F2F28', MUT = '#5B7B72', BG = '#F1F7F5', LN = '#DCEBE6', PINK = '#EC4899', BLUE = '#3B82F6', AMB = '#F59E0B';
  const ROLE = { '학생': '#10B981', '엄마': '#EC4899', '아빠': '#3B82F6', '할머니': '#F59E0B', '할아버지': '#8B5CF6' };
  const css = `
.a3{position:absolute;inset:0;background:${BG};font:500 15px Pre,sans-serif;color:${INK};letter-spacing:-.02em;overflow:hidden}
.a3 *{box-sizing:border-box}
.a3 .hd{height:58px;display:flex;align-items:center;justify-content:space-between;padding:0 18px;background:#fff;border-bottom:1px solid ${LN}}
.a3 .hd b{font:800 18px Pre}.a3 .hd i{font:700 14px Pre;color:${T};font-style:normal;padding:6px 12px;border-radius:14px;background:#E3F4EE}
.a3 .ct{padding:18px 18px 0}
.a3 h2{font:800 24px/1.25 Pre;margin:2px 0 6px}.a3 p.s{color:${MUT};font:500 14px/1.45 Pre}
.a3 .seg{display:flex;gap:10px;margin:14px 0}.a3 .seg>div{flex:1;border-radius:18px;padding:14px 12px;text-align:center;font:800 17px Pre;background:#fff;border:2px solid ${LN};color:${MUT}}
.a3 .seg>div small{display:block;font:600 12px Pre;margin-top:3px}.a3 .seg>div.on{border-color:${T};color:${T};background:#E8F7F1;box-shadow:0 6px 16px rgba(14,124,102,.16)}
.a3 .in{height:52px;border-radius:16px;background:#fff;border:2px solid ${LN};display:flex;align-items:center;padding:0 16px;color:#8FA8A1;font:600 16px Pre}.a3 .in.v{color:${INK};border-color:${T};box-shadow:0 0 0 4px #D3EFE5}
.a3 .row{display:flex;gap:10px}.a3 .row .in{flex:1}
.a3 .bt{display:flex;align-items:center;justify-content:center;height:52px;border-radius:16px;background:${T};color:#fff;font:800 17px Pre;box-shadow:0 8px 18px rgba(14,124,102,.28)}
.a3 .bt.o{background:#fff;color:${T};border:2px solid ${T};box-shadow:none}.a3 .bt.g{background:#EEF3F1;color:${MUT};box-shadow:none}
.a3 .bt svg{width:18px;height:18px;margin-right:6px}
.a3 .nt{text-align:center;color:${MUT};font:500 13px/1.5 Pre;margin-top:10px}
.a3 .card{background:#fff;border-radius:22px;padding:16px;box-shadow:0 10px 24px rgba(14,124,102,.10);margin-top:14px}
.a3 .lb{font:800 16px Pre;margin:18px 0 10px}
.a3 .rl{display:flex;flex-wrap:wrap;gap:10px}.a3 .rl span{padding:11px 18px;border-radius:30px;font:800 16px Pre;background:#fff;border:2px solid ${LN};color:${MUT}}
.a3 .rl span.on{color:#fff;border-color:transparent}
.a3 .chips{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.a3 .chips span{padding:7px 14px;border-radius:20px;background:#E3F4EE;color:${T};font:700 13px Pre}
.a3 .tag{display:inline-block;padding:5px 12px;border-radius:14px;background:#E3F4EE;color:${T};font:800 13px Pre}
.a3 .big{font:800 44px/1 Pre}.a3 .big small{font:700 16px Pre;color:${MUT};margin-left:4px}
.a3 .bar{height:10px;border-radius:10px;background:#DCEBE6;overflow:hidden;margin:12px 0 6px}.a3 .bar i{display:block;height:100%;background:linear-gradient(90deg,${T2},${T});border-radius:10px}
.a3 .li{display:flex;align-items:center;gap:12px;padding:14px 0;border-top:1px solid ${LN}}.a3 .li:first-child{border-top:0}
.a3 .av{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;color:#fff;font:800 17px Pre;flex:none}
.a3 .li b{font:800 17px Pre}.a3 .li small{display:block;color:${MUT};font:600 13px Pre;margin-top:2px}.a3 .li .pt{margin-left:auto;font:800 18px Pre;color:${T}}
.a3 .pill{display:inline-block;padding:3px 10px;border-radius:12px;font:800 12px Pre;color:#fff;margin-left:6px;vertical-align:2px}
.a3 .nav{position:absolute;left:0;right:0;bottom:0;height:70px;background:#fff;border-top:1px solid ${LN};display:flex}
.a3 .nav div{flex:1;text-align:center;padding-top:14px;font:700 14px Pre;color:#8FA8A1}.a3 .nav div.on{color:${T}}
.a3 .nav div:before{content:"";display:block;width:8px;height:8px;border-radius:50%;background:currentColor;margin:0 auto 7px}
.a3 .band{margin:14px 18px 0;border-radius:20px;padding:16px;background:linear-gradient(135deg,${T},#12A383);color:#fff;box-shadow:0 10px 22px rgba(14,124,102,.3)}
.a3 .band b{font:800 18px Pre;display:block}.a3 .band small{font:600 13px Pre;opacity:.9}
.a3 .band .bs{display:flex;gap:10px;margin-top:12px}.a3 .band .bs span{flex:1;height:44px;border-radius:14px;background:#fff;color:${T};display:grid;place-items:center;font:800 16px Pre}.a3 .band .bs span.x{background:rgba(255,255,255,.2);color:#fff}
.a3 .stat{display:flex;gap:10px;margin-top:10px}.a3 .stat div{flex:1;background:#fff;border-radius:16px;padding:12px;text-align:center;font:700 12px Pre;color:${MUT}}.a3 .stat div b{display:block;font:800 22px Pre;color:${INK};margin-top:4px}
.a3 .sort{display:flex;gap:8px;margin:14px 0}.a3 .sort span{padding:9px 16px;border-radius:14px;background:#fff;border:2px solid ${LN};font:800 14px Pre;color:${MUT}}.a3 .sort span.on{background:${T};border-color:${T};color:#fff}
.a3 .rk{display:flex;align-items:center;gap:12px;padding:15px 16px;border-radius:18px;background:#fff;margin-top:10px;font:800 17px Pre}.a3 .rk.me{border:2px solid ${T};background:#E8F7F1}.a3 .rk em{font-style:normal;color:${T};width:34px}.a3 .rk .pt{margin-left:auto;color:${T}}
.a3 .rk small{color:${MUT};font:600 12px Pre;margin-left:4px}
.a3 .ok{margin:14px 18px 0;border-radius:18px;padding:14px 16px;background:#E3F4EE;color:${T};font:800 16px Pre;display:flex;align-items:center;gap:10px}
.a3 .ok svg{width:22px;height:22px;flex:none}
`;
  const plus = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
  const chk = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const NAV = on => `<div class=nav>${['미션', '선물함', '팀보기', '참여자'].map((n, i) => `<div class="${i === on ? 'on' : ''}">${n}</div>`).join('')}</div>`;
  const hd = (t, r = '미션홈') => `<div class=hd><b>${t}</b><i>${r}</i></div>`;
  const roles = on => `<div class=rl>${Object.keys(ROLE).map(r => `<span class="${r === on ? 'on' : ''}" style="${r === on ? 'background:' + ROLE[r] : ''}">${r}</span>`).join('')}</div>`;
  const av = (n, c) => `<div class=av style="background:${c}">${n.slice(0, 1)}</div>`;
  const seg = k => `<div class=seg><div class="${k === 'f' ? 'on' : ''}">가족팀<small>가족과 함께</small></div><div class="${k === 'c' ? 'on' : ''}">친구팀<small>학생 2명</small></div></div>`;
  const find = (v, k) => `<div class=ct><h2>팀 찾기</h2><p class=s>${k === 'c' ? '같은 부서 학생 중 한 친구와 함께해요.' : '가족팀이나 친구팀 중 하나에만 들어올 수 있어요.'}</p>${seg(k)}<div class=row><div class="in ${v ? 'v' : ''}" id=q>${v || '이름이나 팀 이름'}</div><div class=bt style="width:78px" id=fb>찾기</div></div><p class=nt>찾는 팀이 없나요?</p><div class="bt o" id=nw style="margin-top:6px">${plus}새 ${k === 'c' ? '친구팀' : '가족팀'} 만들기</div></div>`;
  const teamHead = (n, pt, tag = '가족팀') => `<div class=card style="margin-top:0"><span class=tag>${tag}</span><h2 style="margin-top:10px">${n}</h2><div class=big>${pt}<small>점</small></div><div class=bar><i style="width:${Math.min(100, pt / 10)}%"></i></div><p class=s>다음 선물까지 ${1000 - pt}점</p></div>`;
  const members = (rows) => `<div class=card><div class=lb style="margin-top:0">멤버별 기록</div>${rows.map(([n, r, p, c, me, ow]) => `<div class=li>${av(n, c)}<div><b>${n}${me ? '<span class=pill style="background:' + T + '">나</span>' : ''}${ow ? '<span class=pill style="background:' + AMB + '">방장</span>' : ''}</b><small>${r}</small></div><span class=pt>${p}점</span></div>`).join('')}</div>`;
  const S = {};
  S.find = () => hd('팀 찾기') + find('', 'f') + NAV(2);
  S.findResult = () => hd('팀 찾기') + `<div class=ct><h2>팀 찾기</h2>${seg('f')}<div class=row><div class="in v" id=q>하늘</div><div class=bt style="width:78px">찾기</div></div><div class=card><div class=li><div><b>하늘이네 가족</b><small>1명 · 방장 문하늘</small></div></div><div class=bt id=jb style="margin-top:10px;height:46px">합류 신청</div></div><p class=nt>찾는 팀이 없나요?</p></div>` + NAV(2);
  S.newFamily = () => hd('새 팀 만들기', '찾기') + `<div class=ct><h2>새 가족팀 만들기</h2><p class=s>재미있는 이름을 지어 보세요. 나중에 바꿀 수 있어요.</p><div class="in v" id=nm style="margin-top:14px">웃음폭탄네</div><div class=chips><span>김치께개 패밀리</span><span>말씀 수호대</span><span>우당탕탕 가족</span></div><div class=lb>나는 누구인가요?</div>${roles('학생')}<div class=bt id=mk style="margin-top:22px">만들고 학생으로 시작하기</div><p class=nt>이름을 비우면 「내 이름 + 네 가족팀」으로 만들어져요.</p></div>`;
  S.findFriend = () => hd('팀 찾기') + find('', 'c') + NAV(2);
  S.newFriend = () => hd('새 팀 만들기', '찾기') + `<div class=ct><h2>새 친구팀 만들기</h2><p class=s>친구 한 명과 함께해요(2명까지). 나중에 이름을 바꿀 수 있어요.</p><div class="in v" id=nm style="margin-top:14px">말씀 단짝</div><div class=chips><span>말씀 단짝</span><span>기도 짝꿍</span><span>성경 탐험대</span></div><div class="bt" id=mk style="margin-top:22px">만들고 시작하기</div><p class=nt>친구팀은 관계를 고르지 않아요.</p></div>`;
  S.family0 = () => hd('팀보기') + `<div class=ct>${teamHead('철수네 가족', 0)}<div class=card style="padding:6px 16px"><div class=li id=inv><b>팀원 초대하기</b><small style="margin-left:auto">이름으로 찾아요</small></div><div class=li><b>구성원 관리</b><small style="margin-left:auto">내보내기 · 방장 넘기기</small></div></div>${members([['김철수', '학생', 0, ROLE['학생'], 1, 1]])}</div>` + NAV(2);
  S.invFind = () => hd('가족 초대하기', '미션홈') + `<div class=ct><h2>가족 초대하기</h2><p class=s>아직 팀이 없는 분을 찾을 수 있어요. 이름을 정확히 입력해 주세요.</p><div class=row style="margin-top:14px"><div class="in v" id=q>영희</div><div class=bt style="width:78px">찾기</div></div><div class=card style="padding:6px 16px;border:2px solid ${T}"><div class=li id=pk>${av('김영희', ROLE['엄마'])}<div><b>김영희</b></div>${'<span style="margin-left:auto;color:' + T + ';width:24px;height:24px">' + chk + '</span>'}</div></div><div class=lb>김영희님은 이 가족의 누구인가요?</div>${roles('엄마')}<div class=bt id=sd style="margin-top:20px">엄마로 초대 보내기</div><p class=nt>상대가 수락하면 합류해요.</p></div>`;
  S.sent = () => hd('팀보기') + `<div class=ct>${teamHead('철수네 가족', 0)}<div class=card><div class=lb style="margin-top:0">보낸 초대</div><div class=li>${av('김영희', ROLE['엄마'])}<div><b>김영희</b><small>엄마로 초대함 · 수락 기다리는 중</small></div></div><div class="bt g" style="height:44px;margin-top:6px" id=cn>초대 취소</div></div></div>` + NAV(2);
  S.homeBand = () => hd('도전!!! 성경말씀', '') + `<div class=band id=bd><b>가족팀 초대가 왔어요!</b><small>철수네 가족에서 엄마로 초대했어요.</small><div class=bs><span id=ck>초대 확인하기</span><span class=x>다음에 할래요</span></div></div><div class=ct><div class=card><div class=lb style="margin-top:0">나의 기록</div><div class=big>0<small>점</small></div><p class=s>오늘 0/4 완료</p></div></div>` + NAV(0);
  S.received = () => hd('가족팀 초대') + `<div class=ct><h2>가족팀 초대</h2><p class=s>받은 초대가 있어요.</p><div class=card><span class=tag>가족팀</span><h2 style="margin-top:10px" id=tn>철수네 가족</h2><p class=s>김철수님이 엄마로 초대했어요. 관계가 다르면 바꿔서 수락해요.</p><div class=lb>나는 누구인가요?</div>${roles('엄마')}<div class=row style="margin-top:18px"><div class=bt style="flex:2" id=ac>엄마로 수락</div><div class="bt g" style="flex:1">거절</div></div></div></div>` + NAV(2);
  S.joined = () => hd('팀보기') + `<div class=ok id=jn><span style="width:22px;height:22px;display:block">${chk}</span>철수네 가족에 들어갔어요</div><div class=ct style="margin-top:14px">${teamHead('철수네 가족', 0)}${members([['김철수', '학생', 0, ROLE['학생'], 0, 1], ['김영희', '엄마', 0, ROLE['엄마'], 1, 0]])}</div>` + NAV(2);
  S.family = () => hd('팀보기') + `<div class=ct>${teamHead('철수네 가족', 700)}${members([['김철수', '학생', 400, ROLE['학생'], 1, 1], ['김영희', '엄마', 300, ROLE['엄마'], 0, 0]])}<div class=stat><div>팀 점수<b>700</b></div><div>고른 선물<b>0</b></div><div>남은 선택<b>0</b></div></div></div>` + NAV(2);
  S.rank = () => hd('순위') + `<div class=ct><h2>순위</h2><div class=seg style="margin:10px 0"><div>개인</div><div class=on>가족팀</div></div><div class=sort><span class=on>점수순</span><span>가족 이름순</span></div><div class="rk me" id=r1><em>1위</em>철수네 가족<small>우리 팀</small><span class=pt>700점</span></div><div class=rk><em>2위</em>하늘이네 가족<span class=pt>0점</span></div></div>` + NAV(2);
  S.manage = () => hd('구성원 관리') + `<div class=ct>${teamHead('철수네 가족', 700)}<div style="text-align:right;margin:-4px 0 4px;font:800 14px Pre;color:${T}" id=rn>이름 바꾸기</div><div class=card style="padding:4px 16px"><div class=li>${av('김철수', ROLE['학생'])}<div><b>김철수<span class=pill style="background:${AMB}">방장</span></b><small>학생</small></div><span class=pt>400점</span></div><div class=li>${av('김영희', ROLE['엄마'])}<div><b>김영희</b><small>엄마</small></div><span class=pt>300점</span><span style="font:800 13px Pre;color:#DC2626;margin-left:8px" id=kk>내보내기</span></div></div><div class="bt o" style="margin-top:14px">${plus}가족 초대하기</div><div style="text-align:right;margin-top:14px;font:800 14px Pre;color:${AMB}" id=ow>방장 넘기기</div><p class=nt style="text-align:right">방장은 나갈 수 없어요. 방장을 넘긴 뒤 나갈 수 있어요.</p></div>`;
  S.manage2 = () => hd('구성원 관리') + `<div class=ct>${teamHead('철수네 가족', 700)}<div class=card style="padding:4px 16px"><div class=li>${av('김철수', ROLE['학생'])}<div><b>김철수<span class=pill style="background:${AMB}">방장</span></b><small>학생</small></div><span class=pt>400점</span></div><div class=li>${av('김영희', ROLE['엄마'])}<div><b>김영희<span class=pill style="background:${T}">나</span></b><small>엄마</small></div><span class=pt>300점</span></div></div><div style="text-align:right;margin-top:16px;font:800 15px Pre;color:#DC2626" id=lv>팀 나가기</div></div>`;
  S.others = () => hd('다른 팀 랭킹') + `<div class=ct><p class=s>팀 이름, 마지막 수행일, 점수만 볼 수 있어요.</p><div class=sort><span class=on>점수순</span><span>수행날짜순</span><span>팀명순</span></div><div class="rk me"><em>1위</em>철수네 가족<small>우리 팀</small><span class=pt>700점</span></div><div class=rk><em>2위</em>하늘이네 가족<span class=pt>0점</span></div></div>`;
  S.reqJoin = () => hd('합류 신청', '찾기') + `<div class=ct><h2>하늘이네 가족</h2><p class=s>가족 1명이 있어요. 나는 이 가족의 누구인가요?</p><div class=lb>나는 누구인가요?</div>${roles('학생')}<div class=bt id=rq style="margin-top:20px">학생으로 합류 신청</div><p class=nt>팀에 있는 가족이 수락하면 들어가요.</p></div>`;
  S.waiting = () => hd('팀 찾기') + `<div class=ct><h2>팀 찾기</h2>${seg('f')}<div class=card><b style="font:800 17px Pre">하늘이네 가족</b><p class=s style="margin-top:4px">수락을 기다리는 중이에요.</p><div class="bt o" style="height:46px;margin-top:12px" id=cx>신청 취소</div></div></div>` + NAV(2);
  S.reqIn = () => hd('팀보기') + `<div class=band id=rb><b>합류 신청이 1건 와 있어요</b><small>한 번 수락하면 바로 팀원이 돼요.</small><div class=bs><span id=ac2>수락</span><span class=x>거절</span></div></div><div class=ct>${teamHead('하늘이네 가족', 0)}</div>` + NAV(2);
  S.invFriend = () => hd('친구 초대하기') + `<div class=ct><h2>친구 초대하기</h2><p class=s>같은 부서 학생 중 아직 팀이 없는 친구를 찾아요.</p><div class=row style="margin-top:14px"><div class="in v" id=q>지호</div><div class=bt style="width:78px">찾기</div></div><div class=card style="padding:6px 16px;border:2px solid ${T}"><div class=li>${av('이지호', ROLE['학생'])}<div><b>이지호</b></div><span style="margin-left:auto;color:${T};width:24px;height:24px">${chk}</span></div></div><div class=bt id=sd style="margin-top:20px">친구 초대 보내기</div><p class=nt>친구는 관계를 고르지 않아요.</p></div>`;
  S.friendIn = () => hd('팀 찾기') + `<div class=ct><h2>친구팀 초대</h2><div class=card><span class=tag>친구팀</span><h2 style="margin-top:10px">말씀 단짝</h2><p class=s>오서준님이 초대했어요. 친구팀은 두 명까지예요.</p><div class=row style="margin-top:14px"><div class=bt style="flex:2" id=ac>수락</div><div class="bt g" style="flex:1">거절</div></div></div></div>` + NAV(2);
  window.A3 = { css, S, names: Object.keys(S), html: n => `<div class=a3>${S[n]()}</div>` };
})();
