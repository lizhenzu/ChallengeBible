function scene12(tl, t) {
  begin('S12', t);
  const e = P.wipe(tl, '#s10', '#pg', t);
  const ST = (sel, vars, at) => tl.fromTo(sel, vars[0], vars[1], at);
  ST('#pg_stars', [{ opacity: 0 }, { opacity: 1, duration: .8 }], e);
  ST('#pg_svg', [{ opacity: 0 }, { opacity: 1, duration: 1 }], e + .2);
  for (let i = 0; i < 4; i++) {
    const g = '#pg_ph' + i, a = e + .6 + i * .5;
    ST(g + ' .pgtag', [{ y: -70, opacity: 0, scale: .6 }, { y: 0, opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.7)' }], a);
    ST(g + ' .pgds', [{ opacity: 0 }, { opacity: 1, duration: .4 }], a + .35);
    ST(g + ' > div:last-child', [{ y: 520, opacity: 0 }, { y: 0, opacity: 1, duration: .9, ease: 'power3.out' }], a + .15);
  }
  P.flash(tl, e + 2.7, .1);
  ST('#pg_team > div', [{ scale: .3, opacity: 0 }, { scale: 1, opacity: 1, duration: .6, ease: 'back.out(1.8)' }], e + 2.9);
  P.pulse(tl, e + 3.0);
  ST('#pg_gens > svg', [{ opacity: 0 }, { opacity: 1, duration: .5 }], e + 3.7);
  ST('#pg_gens > div:first-child', [{ opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .5 }], e + 3.7);
  const gc = $$('#pg_gens > div:not(:first-child)');
  const circles = gc.filter(c => !c.classList.contains('pggn')), labs = gc.filter(c => c.classList.contains('pggn'));
  tl.fromTo(circles, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: .45, ease: 'back.out(2)', stagger: .09 }, e + 3.9);
  tl.fromTo(labs, { opacity: 0 }, { opacity: 1, duration: .35, stagger: .09 }, e + 4.0);
  ST('#pg_title', [{ y: -140, opacity: 0, scale: 1.25 }, { y: 0, opacity: 1, scale: 1, duration: .5, ease: 'power4.out' }], e + 5.0);
  P.shake(tl, e + 5.45); P.flash(tl, e + 5.45, .14); P.pulse(tl, e + 5.5);
  ST('#pg_slogan', [{ y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: .7, ease: 'power4.out' }], e + 6.3);
  P.pulse(tl, e + 6.7);
  tl.to('#pg_ph0,#pg_ph1,#pg_ph2,#pg_ph3,#pg_team,#pg_gens', { opacity: .28, duration: .5 }, e + 8.4);
  words($('#pgct'), '오늘부터, 여기서 [도전하세요]');
  tl.fromTo('#pgcta', { opacity: 0 }, { opacity: 1, duration: .4 }, e + 8.5);
  tl.fromTo($$('#pgct .w'), { y: 70, opacity: 0, scale: 1.4 }, { y: 0, opacity: 1, scale: 1, duration: .5, ease: 'power4.out', stagger: .12 }, e + 8.6);
  P.pulse(tl, e + 9.0);
  const off = x => e - t + x;
  mk(off(2.6), '엔딩 ① 별빛 속에 도전별 폰 4대가 날아와요');
  mk(off(4.9), '엔딩 ② 가족팀 · 친구팀 + 영아부~장년부');
  mk(off(5.9), '엔딩 ③ 「도전!!! 성경말씀 플랫폼」 터져 나와요');
  mk(off(7.4), '엔딩 ④ 하나의 말씀 · 하나의 팀 · 하나의 도전');
  mk(off(9.7), '엔딩 ⑤ 「오늘부터, 여기서 도전하세요」');
  return done(e + 11.2, 12.5);
}
