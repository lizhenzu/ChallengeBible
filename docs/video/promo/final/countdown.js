// 1막 맨 앞 카운트다운 시안 3가지(2026-12-27 사용자). scenes.html?s=cd_a|cd_b|cd_c
// 끝은 1막 인트로 첫 모양(가운데 흰 점 960,390)으로 모여 이어진다.
(() => {
  if (!/^cd_/.test(window.SCENE)) return;
  const F = 'Pretendard, sans-serif', CX = 960, CY = 390, C = ['#ff4fa3', '#ff9d4d', '#3b7cf0', '#22b35e', '#ffffff'], N = [5, 4, 3, 2, 1];
  function base(tl) {
    const S = $('#stage'); S.style.overflow = 'hidden';
    const box = (x, y, w, h, css, html, par) => { const d = el('div', '', Object.assign({ position: 'absolute', left: (x - w / 2) + 'px', top: (y - h / 2) + 'px', width: w + 'px', height: h + 'px', boxSizing: 'border-box' }, css || {}), html || ''); (par || S).appendChild(d); return d; };
    const burst = (x, y, t, c, n, r) => { for (let k = 0; k < n; k++) { const a = k / n * 6.283 + (k % 3) * .2, d = r * (.7 + (k * 53 % 100) / 160), e = box(x, y, 16, 16, { borderRadius: '50%', background: c, opacity: 0 });
      tl.fromTo(e, { opacity: 1, x: Math.cos(a) * d * .45, y: Math.sin(a) * d * .45, scale: 1 }, { x: Math.cos(a) * d, y: Math.sin(a) * d, scale: .2, opacity: 0, duration: .55, ease: 'power2.out', immediateRender: false }, t + .08); } };
    const end = (t) => { const dot = box(CX, CY, 44, 44, { borderRadius: '50%', background: '#fff', boxShadow: '0 0 30px #fff', opacity: 0 }); tl.fromTo(dot, { opacity: 0, scale: 6 }, { opacity: 1, scale: 1, duration: .28, ease: 'power3.in', immediateRender: false }, t); };
    return { S, box, burst, end };
  }
  const digit = (k, x, y, fs, col, n, par, bare) => k.box(x, y, 600, fs * 1.2, { textAlign: 'center', font: '900 ' + fs + 'px/' + fs * 1.2 + 'px ' + F, color: col, opacity: 0 }, n + (bare ? '' : '<span style="font-size:' + fs * .3 + 'px;color:#fff;margin-left:8px">초</span>'), par);

  // 시안 1: 색 고리가 1초마다 한 바퀴 줄어듦
  BUILDERS.cd_a = (tl) => { const k = base(tl);
    N.forEach((n, i) => { const c = C[i], s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('width', 700); s.setAttribute('height', 700); Object.assign(s.style, { position: 'absolute', left: (CX - 350) + 'px', top: (540 - 350) + 'px', opacity: 0 }); k.S.appendChild(s);
      const R = 300, L = 2 * Math.PI * R; s.innerHTML = '<circle cx="350" cy="350" r="' + R + '" fill="none" stroke="#1d2532" stroke-width="30"/><circle class="p" cx="350" cy="350" r="' + R + '" fill="none" stroke="' + c + '" stroke-width="30" stroke-linecap="round" transform="rotate(-90 350 350)" stroke-dasharray="' + L + '"/>';
      tl.set(s, { opacity: 1 }, i); tl.fromTo(s.querySelector('.p'), { strokeDashoffset: 0 }, { strokeDashoffset: L, duration: .92, ease: 'none', immediateRender: false }, i);
      const d = digit(k, CX, 540, 380, c, n, null, true); tl.fromTo(d, { opacity: 0, scale: 1.7 }, { opacity: 1, scale: 1, duration: .35, ease: 'back.out(2)', immediateRender: false }, i); tl.to(d, { opacity: 0, scale: .6, duration: .12 }, i < 4 ? i + .86 : 4.48);
      k.burst(CX, 540, i + .02, c, 18, 480);
      if (i < 4) tl.set(s, { opacity: 0 }, i + 1); else { tl.to(s, { scale: 0, y: CY - 540, opacity: 0, duration: .3, ease: 'power3.in' }, 4.6); } });
    k.end(4.62);
  };
  // 시안 2: 큰 카드가 1초마다 뒤집힘
  BUILDERS.cd_b = (tl) => { const k = base(tl);
    const bang = '<span style="color:#22b35e">!</span><span style="color:#3b7cf0">!</span><span style="color:#e8458f">!</span>';
    const title = k.box(CX, 130, 1400, 110, { textAlign: 'center', font: '900 78px/110px ' + F, color: '#fff' }, '도전' + bang + '성경말씀');
    const BG = ['#e8458f', '#e0762a', '#3b7cf0', '#22b35e', '#2b3442'];
    N.forEach((n, i) => { const card = k.box(CX, 590, 620, 620, { borderRadius: '80px', background: BG[i], boxShadow: '0 40px 90px rgba(0,0,0,.6)', textAlign: 'center', font: '900 380px/600px ' + F, color: '#fff', opacity: 0 }, n + '<span style="font-size:100px;margin-left:8px">초</span>');
      tl.set(card, { opacity: 1 }, i); tl.fromTo(card, { rotationX: -92, transformPerspective: 1600 }, { rotationX: 0, duration: .42, ease: 'back.out(1.8)', immediateRender: false }, i);
      tl.fromTo(card, { scale: 1 }, { scale: 1.05, duration: .45, ease: 'none', immediateRender: false }, i + .42);
      if (i < 4) { tl.to(card, { rotationX: 92, duration: .14, ease: 'power2.in' }, i + .86); tl.set(card, { opacity: 0 }, i + 1); }
      else tl.to(card, { scale: .07, y: CY - 590, borderRadius: '50%', backgroundColor: '#fff', color: 'rgba(255,255,255,0)', duration: .32, ease: 'power3.in' }, 4.58); });
    tl.to(title, { opacity: 0, duration: .25 }, 4.55); k.end(4.66);
  };
  // 시안 3: 색 점 다섯 개가 하나씩 가운데로 날아와 숫자가 터짐
  BUILDERS.cd_c = (tl) => { const k = base(tl), X = [560, 760, 960, 1160, 1360];
    const dots = X.map((x, i) => k.box(x, 900, 76, 76, { borderRadius: '50%', background: C[i], zIndex: 5 }));
    N.forEach((n, i) => { const c = C[i], d = digit(k, CX, 460, 460, c, n);
      tl.to(dots[i], { x: CX - X[i], y: 460 - 900, duration: .24, ease: 'power2.in' }, i); tl.to(dots[i], { scale: 6, opacity: 0, duration: .2 }, i + .24);
      tl.fromTo(d, { opacity: 0, scale: .2 }, { opacity: 1, scale: 1, duration: .36, ease: 'back.out(2.2)', immediateRender: false }, i + .24); tl.to(d, { opacity: 0, scale: .4, duration: .14 }, i < 4 ? i + .86 : 4.5);
      k.burst(CX, 460, i + .26, c, 26, 620); });
    k.end(4.66);
  };
})();
