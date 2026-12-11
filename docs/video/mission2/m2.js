// 영상 2 — 4~22장면(미션 장면). scenes.html 이 부른다. 이모지 · 기호 글자 없이 SVG 그림만 쓴다.
(function () {
  const MC = [ '#10B981', '#3B82F6', '#EC4899', '#F59E0B', '#8B5CF6' ];     // 말씀 퀴즈 기도 암송 지난 날
  const PX = 1000, PY = 80;
  const BXK = n => window.BX[n];
  const R1 = (n, k, i = 0) => BXK(n)[k][i];
  const UN = (a, b) => { const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), x2 = Math.max(a[0] + a[2], b[0] + b[2]), y2 = Math.max(a[1] + a[3], b[1] + b[3]); return [x, y, x2 - x, y2 - y]; };
  const svg = (inner, c, w = 3.4) => `<svg viewBox="0 0 48 48" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${inner}</svg>`;
  const IC = {
    clock: c => svg('<circle cx="24" cy="24" r="18"/><path d="M24 12v12l8 5"/>', c),
    check: c => svg('<path d="M10 25l9 9 19-20"/>', c, 5),
    retry: c => svg('<path d="M38 24a14 14 0 1 1-4.5-10.3"/><path d="M36 6v9h-9"/>', c),
    one: c => svg('<circle cx="24" cy="15" r="7"/><path d="M10 40c0-8 6-13 14-13s14 5 14 13"/>', c),
    three: c => svg('<circle cx="24" cy="15" r="6"/><path d="M13 38c0-7 5-11 11-11s11 4 11 11"/><circle cx="9" cy="20" r="4.5"/><path d="M2 36c0-5 3-8 7-8"/><circle cx="39" cy="20" r="4.5"/><path d="M46 36c0-5-3-8-7-8"/>', c),
    help: c => svg('<circle cx="24" cy="24" r="18"/><path d="M18.5 19a5.5 5.5 0 1 1 7.6 5.1c-1.4.6-2.1 1.6-2.1 3v1.4"/><circle cx="24" cy="34" r=".8" fill="' + c + '"/>', c)
  };
  const iconOf = i => (i === 4 ? IC.clock : ICON[KS[i]]);

  // 빛 알갱이가 날아가 위 고리 칸을 도전별 색으로 채운다(별 모양은 쓰지 않는다)
  function starFly(st, t, fx, fy, idx) {
    const c = st.children[idx], tx = st.offsetLeft + c.offsetLeft + 18, ty = st.offsetTop + c.offsetTop + 18, col = MC[idx];
    const el = $(`<div style="position:absolute;left:${fx - 26}px;top:${fy - 26}px;width:52px;height:52px;border-radius:50%;opacity:0;z-index:40;background:radial-gradient(circle,#fff 0%,${col} 45%,transparent 72%);box-shadow:0 0 30px ${col}"></div>`);
    master.fromTo(el, { opacity: 0, scale: .3 }, { opacity: 1, scale: 1.3, duration: .3, ease: 'back.out(2)' }, t);
    master.to(el, { left: tx - 26, top: ty - 26, scale: .5, duration: .7, ease: 'power2.inOut' }, t + .35);
    master.to(el, { opacity: 0, duration: .12 }, t + 1.03);
    master.to(c.querySelector('.pg2'), { attr: { 'stroke-dashoffset': 0 }, duration: .55, ease: 'power2.out' }, t + 1.05);
    master.fromTo(c.querySelector('.dt'), { opacity: 0, scale: .2, transformOrigin: '20px 20px' }, { opacity: 1, scale: 1, duration: .35, ease: 'back.out(2.4)', immediateRender: false }, t + 1.15);
    master.fromTo(c, { scale: 1 }, { scale: 1.4, duration: .2, yoyo: true, repeat: 1 }, t + 1.05);
    master.to(c, { filter: `drop-shadow(0 0 9px ${col})`, duration: .3 }, t + 1.05); master.to(c, { filter: `drop-shadow(0 0 3px ${col})`, duration: .6 }, t + 1.6);
    sfx(t + .05, 'pop', .7, 1.2); sfx(t + 1.05, 'ding', .6, 1 + idx * .12);
  }
  const hudDone = (h, i, t) => { master.call(() => { h.children[i].classList.add('done'); }, null, t); };
  const pill = (txt, color = '#CBD5E1') => { const e = $(`<div style="position:absolute;left:${PX + 14}px;top:24px;width:410px;display:flex;justify-content:center;opacity:0"><span class=glass style="padding:8px 22px;border-radius:30px;font:700 24px Pre;color:${color}">${txt}</span></div>`); master.to(e, { opacity: 1, duration: .5 }, 1.0); return e; };

  // 한 장면의 공통 틀: 이음 · 배경 · 진행 표시 · 폰 · 왼쪽 글
  function base(n, i, done, stars, init, scroll, eb, head, o = {}) {
    unfold();
    blobs([[MC[i], 1500, 300, 330], [MC[i], 1500, 900, 260], [MC[i], 300, 900, 240]]);
    const [h, st] = hud(i === 4 ? -1 : i, done, stars);
    const ph = phone(PX, PY, init, scroll || 0); gsap.set(ph.el, { rotateY: -8 });
    master.fromTo(ph.el, { y: 70, opacity: 0 }, { y: 0, opacity: 1, duration: .55, ease: 'power3.out' }, .2);
    const left = $(`<div style="position:absolute;left:150px;top:290px;width:760px;--c:${MC[i]}">
      <span class=eyebrow style="--c:#475569"><b style="font:800 30px Pre;color:${MC[i]};width:52px;height:52px;display:grid;place-items:center">${i + 1}</b>${eb}</span>
      <div id=ht class=h1 style="margin-top:26px">${head}</div>
      <div id=ht2 class=sub style="margin-top:30px;min-height:90px"></div></div>`);
    master.from(left, { x: -60, opacity: 0, duration: .6, ease: 'power3.out' }, .3);
    const tagH = (s, c = MC[i]) => `<span class=tag style="--c:${c}"><i></i>${s}</span>`;
    const set = (t, html) => master.call(() => { document.getElementById('ht2').innerHTML = html; }, null, t);
    const head_ = (t, html) => master.call(() => { document.getElementById('ht').innerHTML = html; }, null, t);
    const L = k => LN(ID[n], k);
    return { h, st, ph, L, set, head: head_, tagH, left, tapAt: (t, r) => { const p = ph.pt(r); tap(p[0], p[1], t); return p; } };
  }
  const endFold = n => fold(TOT[n] - .58);

  // ── 표지 장면(미션 번호 + 이름) ──
  function cover(n, i, chip, title, sub, hudCur, hudDone_, hudStars) {
    return () => {
      unfold(); const c = MC[i], hl = i === 4 ? 3 : i;
      { const prev = i >= 1 ? (i === 4 ? 3 : i - 1) : hudCur, [hh] = hud(prev, hudDone_, hudStars);
        if (prev !== hudCur) master.call(() => { hh.children[prev] && hh.children[prev].classList.remove('on'); if (hh.children[hudCur]) hh.children[hudCur].classList.add('on'); }, null, .3); }
      const lab = $(`<div style="position:absolute;left:260px;top:250px;font:700 44px Pre;color:#94A3B8;opacity:0">${i === 4 ? chip : '4가지 중 ' + ['첫', '두', '세', '네'][i] + ' 번째'}</div>`);
      master.to(lab, { opacity: 1, duration: .35 }, .1);
      const segs = NM.map((nm, k) => { const done = i === 4 ? true : k < i;
        const col = i === 4 ? (k === hl ? c : MC[k]) : (k === hl ? c : MC[k]);
        const sg = $(`<div style="position:absolute;left:${260 + k * 340}px;top:330px;width:300px;height:24px;border-radius:24px;background:${done || k === hl ? col : '#27303d'};opacity:${done && k !== hl ? 1 : 1};transform-origin:0 50%"></div>`);
        master.fromTo(sg, { scaleX: 0 }, { scaleX: 1, duration: .4, ease: 'power3.out' }, .15 + k * .1);
        return sg; });
      const lbs = NM.map((nm, k) => { const l = $(`<div style="position:absolute;left:${260 + k * 340}px;top:370px;width:300px;text-align:center;font:700 40px Pre;color:${k === hl ? '#fff' : '#64748B'};opacity:0">${nm}</div>`);
        master.to(l, { opacity: 1, duration: .3 }, .45 + k * .08); return l; });
      sfx(.2, 'pop', .7, .9);
      master.to(segs[hl], { boxShadow: `0 0 36px ${c}`, duration: .3 }, .75); sfx(.8, 'ding', .6, 1);
      master.to([...segs.filter((_, k) => k !== hl), ...lbs], { opacity: 0, y: 16, duration: .3, stagger: .03 }, 1.0);
      master.to(segs[hl], { left: 300, width: 1320, top: 820, height: 20, duration: .65, ease: 'power3.inOut' }, 1.2);
      master.to(lab, { opacity: 1, duration: .1 }, 1.2);
      const fs = title.length >= 4 ? 300 : 400;
      const mask = $(`<div style="position:absolute;left:0;top:380px;width:1920px;height:440px;overflow:hidden"><div style="position:absolute;left:0;width:1920px;top:0;text-align:center;font:900 ${fs}px/1.1 Pre;letter-spacing:-.03em;background:linear-gradient(180deg,#fff 45%,color-mix(in srgb,${c} 55%,#fff));-webkit-background-clip:text;color:transparent;opacity:0">${title}</div></div>`);
      master.fromTo(mask.firstChild, { y: 460, opacity: 1 }, { y: i === 4 ? 40 : 0, duration: .7, ease: 'expo.out' }, 1.4); sfx(1.45, 'pop', .8, .8);
      const ss = $(`<div class=sub style="position:absolute;left:0;width:1920px;top:880px;text-align:center;opacity:0;font-size:52px">${sub}</div>`);
      master.fromTo(ss, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: .5 }, 2.0);
      fold(TOT[n] - .58);
    };
  }

  const M = {};
  // 4 말씀 표지 · 7 퀴즈 표지 · 11 기도 표지 · 15 암송 표지 · 19 놓친 날
  M[4] = cover(4, 0, '미션 1', '말씀', '오늘 이야기를 읽어요', 0, 0, 0);
  M[7] = cover(7, 1, '미션 2', '퀴즈', '알맞은 답을 골라요', 1, 1, 1);
  M[11] = cover(11, 2, '미션 3', '기도', '마음을 모아 기도해요', 2, 2, 2);
  M[15] = cover(15, 3, '미션 4', '암송', '이번 주 구절을 외워요', 3, 3, 3);
  M[19] = cover(19, 4, '지난 날 미션', '놓친 날?', '어제 미션도 할 수 있어요', -1, 4, 4);

  // 홈 화면 안의 위치
  function homeR(ph) {
    const q = id => ph.el.querySelector('#' + id), gr = q('gr');
    const rc = id => { const e = q(id); return [gr.offsetLeft + e.offsetLeft, gr.offsetTop + e.offsetTop, e.offsetWidth, e.offsetHeight]; };
    const wk = ph.el.querySelector('.wk'), bars = ph.el.querySelector('.bars'), cols = ph.el.querySelectorAll('.bars .bc');
    const col = i => { const c = cols[i]; return [wk.offsetLeft + bars.offsetLeft + c.offsetLeft, wk.offsetTop + bars.offsetTop + c.offsetTop, c.offsetWidth, c.offsetHeight]; };
    return { rc, wk: [wk.offsetLeft, wk.offsetTop, wk.offsetWidth, wk.offsetHeight], col };
  }

  // 5 말씀 읽기
  M[5] = () => {
    const B = base(5, 0, 0, 0, homeHTML([0, 0, 0, 0]), 0, '말씀', '말씀 카드를<br>눌러요');
    const { ph, L, set, head, tagH } = B, hr = homeR(ph), L1 = L(1), L2 = L(2), L3 = L(3);
    ph.spot(L1.s + .2, hr.rc('c0'), .45); set(L1.s + .2, tagH('말씀 카드'));
    B.tapAt(L1.s + .95, hr.rc('c0')); master.to(ph.el.querySelector('#c0'), { scale: .95, duration: .12, yoyo: true, repeat: 1 }, L1.s + 1.25);
    ph.off(L1.s + 1.55); ph.swap(L1.s + 1.55, '07-말씀_pre', 0, .4); sfx(L1.s + 1.55, 'whoosh', .5);
    head(L2.s - .05, '오늘 이야기를<br>읽어요');
    ph.spot(L2.s + .1, R1('07-말씀', '이야기'), .45); set(L2.s + .1, tagH('오늘 이야기'));
    head(L3.s - .05, '성경 본문도<br>읽어요');
    ph.spot(L3.s + .3, R1('07-말씀', '성경'), .5); set(L3.s + .3, tagH('성경 읽기'));
    ph.off(L3.e + .2); endFold(5);
  };
  // 6 말씀 완료
  M[6] = () => {
    const B = base(6, 0, 0, 0, '07-말씀_pre', 0, '말씀', '아래 버튼을<br>봐요');
    const { ph, L, set, head, tagH, h, st } = B, L1 = L(1), L2 = L(2), L3 = L(3);
    const b1 = R1('07-말씀', '혼자'), b2 = R1('07-말씀', '부모'), nav = BXK('_x').tab[0];
    ph.spot(L1.s + .7, UN(b1, b2), .5); set(L1.s + .7, tagH('둘 중 하나'));
    head(L2.s - .05, '둘 중 하나를<br>눌러요');
    ph.spot(L2.s + .3, b1, .4); set(L2.s + .3, tagH('혼자 읽었어요'));
    ph.spot(L2.s + 1.9, b2, .45); set(L2.s + 1.9, tagH('부모님께 읽어드렸어요'));
    head(L3.s - .05, '미션 완료!');
    ph.spot(L3.s - .05, b1, .3);
    const p = B.tapAt(L3.s + .2, b1); set(L3.s + .2, tagH('혼자 읽었어요'));
    ph.swap(L3.s + .55, '07-말씀_done', 0, .35); ph.off(L3.s + .6); sfx(L3.s + .6, 'ding', .5);
    ph.spot(L3.s + 1.4, nav, .45); set(L3.s + 1.4, tagH('완료 표시'));
    starFly(st, L3.s + 2.6, p[0], p[1], 0); hudDone(h, 0, L3.s + 3.6);
    ph.pulse(L3.s + 1.6, 1); ph.off(L3.e + .1); endFold(6);
  };
  // 8 문제 풀기
  M[8] = () => {
    const B = base(8, 1, 1, 1, '08-퀴즈_pre', 0, '퀴즈', '문제를<br>잘 읽어요');
    const { ph, L, set, head, tagH } = B, L1 = L(1), L2 = L(2), L3 = L(3), X = BXK('_x');
    ph.spot(L1.s + .1, R1('08-퀴즈', '문제'), .5); set(L1.s + .1, tagH('문제'));
    head(L2.s - .05, '알맞은 답을<br>골라요');
    ph.spot(L2.s + .1, R1('08-퀴즈', '보기'), .45); set(L2.s + .1, tagH('보기 세 개'));
    ph.spot(L2.s + 1.3, X.opt[1], .4); set(L2.s + 1.3, tagH('하나 고르기'));
    B.tapAt(L2.s + 1.9, X.opt[1]); ph.swap(L2.s + 2.2, '08-퀴즈_sel', 0, .3);
    head(L3.s - .05, '제출하기를<br>눌러요');
    ph.spot(L3.s - .05, X.go[0], .4); set(L3.s - .05, tagH('제출하기'));
    B.tapAt(L3.s + 1.9, X.go[0]); ph.off(L3.e + .1); endFold(8);
  };
  // 9 정답
  M[9] = () => {
    const B = base(9, 1, 1, 1, '08b-퀴즈-정답_first', 0, '퀴즈', '정답!');
    const { ph, L, set, head, tagH, h, st } = B, L1 = L(1), L2 = L(2), L3 = L(3);
    ph.spot(L1.s + .7, R1('08b-퀴즈-정답', '정답'), .4); set(L1.s + .7, tagH('정답!'));
    master.fromTo('#ht', { scale: .5 }, { scale: 1, duration: .5, ease: 'back.out(2)', transformOrigin: '0 50%' }, L1.s + .7);
    sfx(L1.s + .7, 'ding', .7);
    head(L2.s - .05, '해설도<br>읽어요');
    ph.spot(L2.s + .1, R1('08b-퀴즈-정답', '해설'), .5); set(L2.s + .1, tagH('해설'));
    head(L3.s - .05, '점수도<br>올라가요');
    const p = ph.pt(R1('08b-퀴즈-정답', '정답'));
    starFly(st, L3.s + .1, p[0], p[1], 1); hudDone(h, 1, L3.s + 1.1);
    ph.off(L3.e + .1); endFold(9);
  };
  // 10 오답 · 다시 도전
  M[10] = () => {
    const B = base(10, 1, 2, 2, '08-퀴즈_wrong', 0, '퀴즈', '오답');
    const { ph, L, set, head, tagH } = B, L1 = L(1), L2 = L(2), L3 = L(3);
    pill('틀렸을 때 예시');
    ph.spot(L1.s + .6, R1('08-퀴즈', '오답'), .4); set(L1.s + .6, tagH('틀리면 오답', '#EF4444'));
    master.fromTo('#ht', { x: 0 }, { x: 14, duration: .06, yoyo: true, repeat: 7 }, L1.s + .65);
    ph.spot(L2.s + .1, R1('08-퀴즈', '남음'), .5); head(L2.s - .05, '1번<br>남았어요'); set(L2.s + .1, tagH('1번 남았어요'));
    head(L3.s - .05, '한 번 더<br>도전!');
    const ic = $(`<div style="position:absolute;left:150px;top:700px;width:110px;height:110px;opacity:0">${IC.retry(MC[1])}</div>`);
    master.fromTo(ic, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(2)' }, L3.s + .1);
    master.to(ic, { rotation: -360, duration: 1.2, ease: 'power2.inOut' }, L3.s + .5); sfx(L3.s + .5, 'ding', .5, 1.2);
    ph.pulse(L3.s + 1.9, 3); ph.off(L3.e + .1); endFold(10);
  };
  // 12 기도문
  M[12] = () => {
    const B = base(12, 2, 2, 2, '09-기도_s', 0, '기도', '기도문을<br>읽어요');
    const { ph, L, set, head, tagH } = B, L1 = L(1), L2 = L(2), L3 = L(3);
    ph.spot(L1.s + .1, R1('09-기도', '기도문'), .5); set(L1.s + .1, tagH('오늘의 기도문'));
    head(L2.s - .05, '마음을<br>모아요');
    for (let k = 0; k < 14; k++) { const x = 1040 + (k * 53) % 380, d = 3 + (k % 4) * .5;
      const o = $(`<i style="position:absolute;left:${x}px;top:960px;width:${8 + k % 3 * 4}px;height:${8 + k % 3 * 4}px;border-radius:50%;background:${MC[2]};opacity:0"></i>`);
      master.fromTo(o, { y: 0, opacity: 0 }, { y: -560, opacity: .8, duration: d, ease: 'none' }, L2.s + .1 + k * .12); master.to(o, { opacity: 0, duration: .5 }, L2.s + .1 + k * .12 + d - .5); }
    set(L2.s + .1, tagH('마음 모으기'));
    head(L3.s - .05, '아래에<br>버튼이 있어요');
    ph.spot(L3.s + .3, UN(R1('09-기도', '버튼', 0), R1('09-기도', '버튼', 1)), .5); set(L3.s + .3, tagH('기도를 마치면'));
    ph.pulse(L3.s + 1.4, 2); ph.off(L3.e + .1); endFold(12);
  };
  // 13 누구를 위해
  M[13] = () => {
    const B = base(13, 2, 2, 2, '09-기도_s', 0, '기도', '기도를<br>마쳤어요');
    const { ph, L, set, head, tagH } = B, L1 = L(1), L2 = L(2), L3 = L(3);
    const b0 = R1('09-기도', '버튼', 0), b1 = R1('09-기도', '버튼', 1);
    ph.spot(L1.s + .2, UN(b0, b1), .5); set(L1.s + .2, tagH('버튼 두 개'));
    head(L2.s - .05, '두 버튼<br>중에서');
    ph.spot(L2.s + .3, b0, .4); set(L2.s + .3, tagH('나를 위해'));
    ph.spot(L2.s + 1.7, b1, .45); set(L2.s + 1.7, tagH('가족 · 친구를 위해'));
    head(L3.s - .05, '누구를 위해<br>기도했어요?');
    const chips = $(`<div style="position:absolute;left:150px;top:690px;display:flex;gap:26px;opacity:0"><div class=glass style="width:200px;padding:22px 0;border-radius:28px;text-align:center"><div style="width:84px;height:84px;margin:0 auto">${IC.one(MC[2])}</div><div style="font:700 30px Pre;margin-top:10px">나</div></div><div class=glass style="width:240px;padding:22px 0;border-radius:28px;text-align:center"><div style="width:84px;height:84px;margin:0 auto">${IC.three(MC[2])}</div><div style="font:700 30px Pre;margin-top:10px">가족 · 친구</div></div></div>`);
    master.fromTo(chips, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: 'back.out(1.6)' }, L3.s + .1); sfx(L3.s + .15, 'pop', .6);
    ph.spot(L3.s + .9, b0, .4); B.tapAt(L3.s + 1.3, b0);
    ph.swap(L3.e - .3, '09b-기도-완료_s', 0, .3); ph.off(L3.e + .2); endFold(13);
  };
  // 14 기도 완료
  M[14] = () => {
    const B = base(14, 2, 2, 2, '09b-기도-완료_s', 0, '기도', '버튼을<br>누르면');
    const { ph, L, set, head, tagH, h, st } = B, L1 = L(1), L2 = L(2), L3 = L(3), nav = BXK('_x').tab[2];
    ph.spot(L1.s + .15, UN(R1('09b-기도-완료', '버튼', 0), R1('09b-기도-완료', '버튼', 1)), .5); set(L1.s + .15, tagH('버튼을 누르면'));
    head(L2.s - .05, '완료 표시가<br>붙어요');
    ph.spot(L2.s + .1, nav, .5); set(L2.s + .1, tagH('완료 표시')); sfx(L2.s + .3, 'ding', .6);
    head(L3.s - .05, '점수가<br>올라가요');
    const p = ph.pt(nav); starFly(st, L3.s + .15, p[0], p[1], 2); hudDone(h, 2, L3.s + 1.15);
    ph.off(L3.e + .1); endFold(14);
  };
  // 16 구절 외우기
  M[16] = () => {
    const B = base(16, 3, 3, 3, '10-암송_pre', 0, '암송', '이번 주<br>구절');
    const { ph, L, set, head, tagH } = B, L1 = L(1), L2 = L(2), L3 = L(3);
    ph.spot(L1.s + .1, R1('10-암송', '구절'), .5); set(L1.s + .1, tagH('외울 구절'));
    head(L2.s - .05, '소리 내어<br>외워요');
    const eq = $(`<div style="position:absolute;left:150px;top:720px;height:120px;display:flex;align-items:center;gap:12px;opacity:0">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(() => `<i style="display:block;width:16px;height:30px;border-radius:8px;background:${MC[3]}"></i>`).join('')}</div>`);
    master.to(eq, { opacity: 1, duration: .3 }, L2.s + .1);
    eq.querySelectorAll('i').forEach((b, k) => master.to(b, { height: 110, duration: .28 + (k % 3) * .06, yoyo: true, repeat: 9, ease: 'sine.inOut' }, L2.s + .1 + k * .05));
    master.to(eq, { opacity: 0, duration: .3 }, L3.s - .1); set(L2.s + .1, tagH('소리 내어 외우기'));
    head(L3.s - .05, '다 외웠으면<br>아래 버튼');
    ph.spot(L3.s + .9, R1('10-암송', '암송'), .5); set(L3.s + .9, tagH('암송했어요'));
    ph.off(L3.e + .1); endFold(16);
  };
  // 17 암송했어요
  M[17] = () => {
    const B = base(17, 3, 3, 3, '10-암송_pre', 0, '암송', '다 외웠으면');
    const { ph, L, set, head, tagH, h, st } = B, L1 = L(1), L2 = L(2), L3 = L(3), b = R1('10-암송', '암송');
    ph.spot(L1.s + .15, b, .5);
    head(L2.s - .05, '암송했어요를<br>눌러요'); set(L2.s + .1, tagH('암송했어요'));
    const p = B.tapAt(L2.s + .9, b); ph.swap(L2.s + 1.2, '10b-암송-완료_s', 0, .3); ph.off(L2.s + 1.3);
    head(L3.s - .05, '점수가<br>올라가요');
    starFly(st, L3.s + .1, p[0], p[1], 3); hudDone(h, 3, L3.s + 1.1);
    master.fromTo(st, { scale: 1 }, { scale: 1.12, duration: .25, yoyo: true, repeat: 3 }, L3.s + 1.2);
    endFold(17);
  };
  // 18 한 주에 한 번
  M[18] = () => {
    const B = base(18, 3, 4, 4, '10b-암송-완료_s', 0, '암송', '완료 표시가<br>붙어요');
    const { ph, L, set, head, tagH } = B, L1 = L(1), L2 = L(2), L3 = L(3), nav = BXK('_x').tab[3];
    ph.spot(L1.s + .15, nav, .5); set(L1.s + .15, tagH('완료 표시')); sfx(L1.s + .3, 'ding', .5);
    head(L2.s - .05, '암송 점수는');
    ph.spot(L2.s + .1, R1('10b-암송-완료', '주1'), .5); set(L2.s + .1, tagH('암송 점수'));
    head(L3.s - .05, '한 주에<br>한 번만');
    const days = ['월', '화', '수', '목', '금', '토', '일'];
    const cal = $(`<div style="position:absolute;left:150px;top:690px;display:flex;gap:12px;opacity:0">${days.map((d, k) => `<div class=glass style="width:86px;height:112px;border-radius:22px;text-align:center;padding-top:14px"><div class=dim style="font:700 24px Pre">${d}</div><div class=stamp style="width:48px;height:48px;margin:12px auto 0;border-radius:50%;opacity:${k === 1 ? 0 : 0}">${k === 1 ? IC.check(MC[3]) : ''}</div></div>`).join('')}</div>`);
    master.fromTo(cal, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .5 }, L3.s + .1); sfx(L3.s + .2, 'pop', .6);
    const stamp = cal.querySelectorAll('.stamp')[1];
    master.fromTo(stamp, { opacity: 0, scale: 2.4 }, { opacity: 1, scale: 1, duration: .3, ease: 'power3.in' }, L3.s + 1.2); sfx(L3.s + 1.45, 'tap', .9);
    ph.off(L3.e + .1); endFold(18);
  };
  // 20 어제 찾기
  M[20] = () => {
    const B = base(20, 4, 4, 4, homeHTML([1, 1, 1, 1], [0, 0, 0, 0, 0, 0, 5]), 0, '지난 날 미션', '깜빡한<br>날이 있나요?');
    pill('예시 화면');
    const { ph, L, set, head, tagH } = B, hr = homeR(ph), L1 = L(1), L2 = L(2), L3 = L(3);
    const q = $(`<div style="position:absolute;left:150px;top:690px;width:110px;height:110px;opacity:0">${IC.help(MC[4])}</div>`);
    master.fromTo(q, { opacity: 0, scale: .4, rotation: -20 }, { opacity: 1, scale: 1, rotation: 0, duration: .5, ease: 'back.out(2)' }, L1.s + .3);
    master.to(q, { rotation: 12, duration: .5, yoyo: true, repeat: 3, ease: 'sine.inOut' }, L1.s + .9);
    master.to(q, { opacity: 0, duration: .3 }, L2.s - .1);
    head(L2.s - .05, '최근 7일<br>막대에서');
    ph.spot(L2.s + .2, hr.wk, .5); set(L2.s + .2, tagH('최근 7일'));
    ph.spot(L2.s + 2.4, hr.col(5), .45); set(L2.s + 2.4, tagH('어제 날짜'));
    B.tapAt(L2.s + 3.4, hr.col(5));
    head(L3.s - .05, '어제 미션도<br>할 수 있어요');
    ph.pulse(L3.s + .3, 4); ph.off(L3.e + .1); endFold(20);
  };
  // 21 어제 미션
  M[21] = () => {
    const nm = '06c-미션홈-지난날-할수있음', a = R1(nm, '안내'), sc = Math.max(0, a[1] - 150);
    const B = base(21, 4, 4, 4, nm, sc, '지난 날 미션', '어제 미션<br>화면이 열려요');
    const { ph, L, set, head, tagH } = B, L1 = L(1), L2 = L(2), L3 = L(3);
    ph.spot(L2.s + .1, a, .5); head(L2.s - .05, '위의 안내<br>카드를 읽어요'); set(L2.s + .1, tagH('안내 카드'));
    head(L3.s - .05, '어제까지는<br>이어서 할 수 있어요');
    const clock = $(`<div style="position:absolute;left:150px;top:700px;width:130px;height:130px;opacity:0"><svg viewBox="0 0 48 48" fill="none" stroke="${MC[4]}" stroke-width="3.4" stroke-linecap="round"><circle cx="24" cy="24" r="18"/><g id="hand" style="transform-origin:24px 24px"><path d="M24 24V11"/></g><path d="M24 24l7 4"/></svg></div>`);
    master.fromTo(clock, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(2)' }, L3.s + .1);
    master.fromTo(clock.querySelector('#hand'), { rotation: 0 }, { rotation: -330, duration: 1.4, ease: 'power2.inOut' }, L3.s + .6); sfx(L3.s + .6, 'tick', 1.6); sfx(L3.s + 1.1, 'tick', 1.6); sfx(L3.s + 1.6, 'tick', 1.6); sfx(L3.s + 2.0, 'ding', .6);
    ph.off(L3.e + .1); endFold(21);
  };
  // 22 정리 · 엔딩
  M[22] = () => {
    unfold(); blobs([[MC[0], 300, 600, 220], [MC[1], 780, 640, 220], [MC[2], 1180, 620, 220], [MC[3], 1640, 600, 220]]);
    const [h, st] = hud(-1, 4, 4);
    const L1 = LN('c-sum', 1), L2 = LN('c-sum', 2), L3 = LN('c-sum', 3);
    const t0 = $(`<div class=h1 style="position:absolute;left:0;width:1920px;top:170px;text-align:center;font-size:84px;opacity:0">오늘 알아본 네 가지 미션</div>`);
    master.fromTo(t0, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'power3.out' }, L1.s);
    const cs = cardSlots(380); const ver = ['읽고', '풀고', '기도하고', '외워요'], off = [.0, 1.25, 2.4, 3.6];
    cs.forEach((c, i) => { master.set(c.slot, { opacity: 0 }, 0);
      master.fromTo(c.card, { y: 70, opacity: 0, scale: .9 }, { y: 0, opacity: 1, scale: 1, duration: .55, ease: 'back.out(1.7)' }, L1.s + .5 + i * .25); if (i % 2 === 0) sfx(L1.s + .6 + i * .25, 'pop', .7, 1 + i * .15);
      const v = $(`<div class=glass style="position:absolute;left:${150 + i * 420}px;top:830px;width:380px;padding:16px 0;border-radius:26px;text-align:center;font:800 44px Pre;color:${MC[i]};opacity:0">${ver[i]}</div>`);
      master.fromTo(v, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .45, ease: 'back.out(1.6)' }, L2.s + off[i]);
      master.to(c.card, { boxShadow: `0 0 0 4px ${MC[i]},0 20px 50px rgba(0,0,0,.4)`, y: -14, duration: .35 }, L2.s + off[i]); sfx(L2.s + off[i] + .1, 'ding', .5, 1 + i * .12); });
    master.to([t0], { opacity: 0, duration: .4 }, L3.s - .15);
    const fin = $(`<div style="position:absolute;left:0;width:1920px;top:150px;text-align:center;opacity:0"><div class=h1 style="font-size:130px">말씀과 함께 자라요</div></div>`);
    master.fromTo(fin, { scale: .7, opacity: 0 }, { scale: 1, opacity: 1, duration: .6, ease: 'back.out(1.8)' }, L3.s); sfx(L3.s + .05, 'pop', .8, .9);
    master.fromTo(st, { scale: 1 }, { scale: 1.12, duration: .25, yoyo: true, repeat: 3 }, L3.s + .3); sfx(L3.s + .4, 'ding', .6, 1.5);
    fold(TOT[22] - .58);
  };
  window.M2 = M;
})();
