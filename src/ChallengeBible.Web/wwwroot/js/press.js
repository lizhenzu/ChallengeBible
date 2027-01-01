// 누름 효과(ADR 0195). 두 모양이 있고 화면을 하나씩 넘겨 간다(2027-01-01 사용자, 단계 적용).
//  ring  = 새 모양(홈 · 미션홈 · 말씀). 네모는 진한 점 뒤에 고리 세 개가 살짝 퍼지고(겹물결), 동그라미가 있는 곳(진도 · 도장)은 그 동그라미를 채운다
//  full  = 가운데에서 퍼져 칸을 채운다(아직 넘기지 않은 성경미션 화면)
// 누르는 것 자체는 건드리지 않고 같은 자리에 덮개를 잠깐 올린다 — 모서리 모양 밖으로 넘치지 않는다.
(() => {
    const me = document.currentScript;
    // tap(홈): 손이 닿을 때가 아니라 누른 것이 확정된 뒤(click)에 낸다 — 화면을 밀 때는 아무것도 안 나온다.
    // 대기 카드는 효과가 보인 뒤에 뜨게 늦춘다(wait.js 가 cbPressHold 를 읽는다)
    const tap = me?.dataset.tap === '1';
    if (tap) window.cbPressHold = 300;
    const ring = me?.dataset.press === 'ring';
    const PRESSABLE = 'a[href], button, label, summary, [role="button"], input[type="submit"], input[type="button"]';
    const clear = () => document.querySelectorAll('.press-ripple').forEach((n) => n.remove());
    // 눌리는 곳의 바탕이 진하면 흰 원, 연하면 초록 원
    const isDark = (el) => {
        for (; el; el = el.parentElement) {
            const s = getComputedStyle(el);
            const c = (s.backgroundImage.match(/rgba?\([^)]*\)/) || [s.backgroundColor])[0].match(/[\d.]+/g);
            if (c && (c.length < 4 || +c[3] > .5)) return .299 * c[0] + .587 * c[1] + .114 * c[2] < 150;
        }
        return false;
    };
    document.addEventListener(tap ? 'click' : 'pointerdown', (e) => {
        if (e.button !== 0 || (tap && !e.detail)) return;   // detail 0 = 손으로 누른 것이 아닌 click
        const el = e.target.closest?.(PRESSABLE);
        if (!el || el.matches(':disabled, [aria-disabled="true"]') || el.control?.disabled) return;   // 퀴즈 보기는 안쪽 입력만 disabled
        let circle = null;
        if (ring) {
            if (el.matches('.dh-score, .mecirc')) return;   // 제 효과가 있는 동그라미
            // 누른 곳에만: 동그라미(진도 · 도장)를 누르면 채움, 그 밖은 누른 자리 파동(01 점수 동그라미는 따로 있는 링크)
            const round = el.querySelector('.dh-no .pcirc, .mh-stamp');
            const c = round?.getBoundingClientRect();
            if (c && Math.hypot(e.clientX - c.left - c.width / 2, e.clientY - c.top - c.height / 2) <= c.width / 2) circle = round;
        }
        let r = el.getBoundingClientRect();
        if (circle) {   // 동그라미 자리만(도장은 기울어 있어 실제 크기로 가운데를 맞춘다)
            const c = circle.getBoundingClientRect(), w = circle.offsetWidth || c.width * .931;   // svg 는 바깥 선까지
            r = new DOMRect(c.left + (c.width - w) / 2, c.top + (c.height - w) / 2, w, w);
        }
        if (!r.width || !r.height) return;
        clear();
        const box = document.createElement('span');
        box.className = tap ? 'press-ripple tap' : 'press-ripple';
        box.setAttribute('aria-hidden', 'true');
        box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${circle ? '50%' : getComputedStyle(el).borderRadius}`;
        const dot = document.createElement('span');
        const wave = ring && !circle;
        const d = circle ? r.width : Math.hypot(r.width, r.height);
        const x = wave ? e.clientX - r.left : r.width / 2, y = wave ? e.clientY - r.top : r.height / 2;
        const color = isDark(el) ? '#fff' : (getComputedStyle(el).getPropertyValue('--c').trim() || '#1f9d55');   // 홈 도전 칸은 제 색
        dot.style.cssText = `width:${d}px;height:${d}px;left:${x - d / 2}px;top:${y - d / 2}px;background:${color}`;
        if (wave) {   // 겹물결: 점 하나 + 고리 셋. 마지막 고리가 끝나면 덮개를 걷는다
            for (const [cls, delay, strong] of [['press-dot', 0, .85], ['press-wave', 0, .7], ['press-wave', .13, .55], ['press-wave', .26, .4]]) {
                const part = document.createElement('span');
                part.className = cls;
                part.style.cssText = `left:${x}px;top:${y}px;color:${color};animation-delay:${delay}s;--o:${strong}`;
                if (delay === .26) part.addEventListener('animationend', () => box.remove());
                box.appendChild(part);
            }
        } else {
            dot.addEventListener('animationend', () => box.remove());
            box.appendChild(dot);
        }
        (el.closest('dialog[open]') || document.body).appendChild(box);   // 열린 창 안은 창에 붙여야 위에 보인다
        const now = box.getBoundingClientRect();   // 움직이는 창 안에서는 fixed 기준이 달라 어긋난 만큼 되돌린다
        box.style.left = `${2 * r.left - now.left}px`;
        box.style.top = `${2 * r.top - now.top}px`;
    }, true);
    // 밀어서 화면을 넘길 때 · 뒤로 돌아왔을 때는 남기지 않는다
    document.addEventListener('pointercancel', clear, true);
    window.addEventListener('scroll', clear, { capture: true, passive: true });
    window.addEventListener('pageshow', clear);
    document.addEventListener('cb:wait', clear);   // 대기 카드가 뜨면 바로 없앤다(wait.js)
    document.documentElement.classList.add('press-on');
})();
