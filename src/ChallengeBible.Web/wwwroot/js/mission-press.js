// 성경미션 화면의 누름 효과(ADR 0195): 누르는 곳 가운데에서 원이 퍼지고 사라진다(홈 동그라미와 같은 모양).
// 누르는 것 자체는 건드리지 않고 같은 자리에 덮개를 잠깐 올린다 — 모서리 모양 밖으로 넘치지 않는다.
(() => {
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
    document.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        const el = e.target.closest?.(PRESSABLE);
        if (!el || el.matches(':disabled, [aria-disabled="true"]') || el.control?.disabled) return;   // 퀴즈 보기는 안쪽 입력만 disabled
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        clear();
        const box = document.createElement('span');
        box.className = 'press-ripple';
        box.setAttribute('aria-hidden', 'true');
        box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(el).borderRadius}`;
        const dot = document.createElement('span');
        const d = Math.hypot(r.width, r.height);
        dot.style.cssText = `width:${d}px;height:${d}px;left:${(r.width - d) / 2}px;top:${(r.height - d) / 2}px;background:${isDark(el) ? '#fff' : '#1f9d55'}`;
        dot.addEventListener('animationend', () => box.remove());
        box.appendChild(dot);
        (el.closest('dialog[open]') || document.body).appendChild(box);   // 열린 창 안은 창에 붙여야 위에 보인다
        const now = box.getBoundingClientRect();   // 움직이는 창 안에서는 fixed 기준이 달라 어긋난 만큼 되돌린다
        box.style.left = `${2 * r.left - now.left}px`;
        box.style.top = `${2 * r.top - now.top}px`;
    }, true);
    // 밀어서 화면을 넘길 때 · 뒤로 돌아왔을 때는 남기지 않는다
    document.addEventListener('pointercancel', clear, true);
    window.addEventListener('scroll', clear, { capture: true, passive: true });
    window.addEventListener('pageshow', clear);
    document.documentElement.classList.add('press-on');
})();
