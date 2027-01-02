// 누름 효과(ADR 0195): 켜는 화면은 _Layout.cshtml 의 press. 누른 자리에 진한 점이 생기고 고리 세 개가 퍼지며,
// 누른 모양 전체가 한 번에 연한 색이 되고 살짝 눌린다(2027-01-01 사용자, 시안 샘플 2). 점수 · 내 계정 동그라미도 같다.
// 손이 닿을 때가 아니라 누른 것이 확정된 뒤(click)에 낸다 — 화면을 밀 때는 아무것도 안 나온다.
// 칸 · 카드는 통째로 버튼 하나다(안의 진도 동그라미 · 도장은 따로 반응하지 않는다).
// 통독 본문의 절 읽음 · 책갈피 동그라미(.rv-b)는 넣지 않는다 — 예전 효과 그대로(2027-01-01 사용자). 필사 쓰기의 절 진행 칸도 같다.
// 대기 카드는 효과가 보인 뒤에 뜨게 늦춘다(wait.js 가 cbPressHold 를 읽는다).
(() => {
    window.cbPressHold = 300;
    let pressing = [];   // 눌림 움직임
    const PRESSABLE = 'a[href], button, label, summary, [role="button"], input[type="submit"], input[type="button"]';
    const clear = () => document.querySelectorAll('.press-ripple').forEach((n) => n.remove());
    // 눌리는 곳의 바탕이 진하면 흰 원, 연하면 초록 원
    const isDark = (el) => {
        for (; el; el = el.parentElement) {
            const s = getComputedStyle(el);
            const v = (s.backgroundImage.match(/rgba?\([^)]*\)/) || [s.backgroundColor])[0];
            const c = v.match(/[\d.]+/g), k = v.startsWith('color(') ? 255 : 1;   // color-mix 바탕은 0~1 값으로 온다
            if (c && (c.length < 4 || +c[3] > .5)) return (.299 * c[0] + .587 * c[1] + .114 * c[2]) * k < 150;
        }
        return false;
    };
    // 누를 칸의 모양이 눈에 보이는가(ADR 0195 「효과를 정하는 룰」). 옆(왼 · 오른쪽) 구분선은 칸의 모양이 아니다
    const clearColor = (c) => c === 'transparent' || /^rgba\([^)]*,\s*0\)$|\/\s*0\)$/.test(c);
    const painted = (n) => {
        const s = getComputedStyle(n);
        return !clearColor(s.backgroundColor) || s.backgroundImage !== 'none' || s.boxShadow !== 'none'
            || ['Top', 'Bottom'].some((k) => parseFloat(s[`border${k}Width`]) > 0 && s[`border${k}Style`] !== 'none' && !clearColor(s[`border${k}Color`]));
    };
    // 자기 · 자기를 꽉 채운 안쪽(카드 · 사진) · 자기만 감싼 바깥 줄(li 의 구분선) 가운데 하나라도 칠해져 있으면 모양이 있다
    const shaped = (el) => {
        if (el.matches('.dh-score, .mecirc, .rv-rh, .sn-row') || painted(el)) return true;   // 점수 · 내 계정 동그라미(그림 고리), 설정 카드의 줄(마지막 줄은 카드 가장자리가 선), 안에 버튼이 보이는 펼침 줄
        const r = el.getBoundingClientRect();
        const fills = (n, k) => { const b = n.getBoundingClientRect(); return b.width >= r.width * k && b.height >= r.height * k; };
        if ([...el.querySelectorAll('*')].some((n) => fills(n, .65) && (n.matches('img, video, canvas') || painted(n)))) return true;
        const up = el.parentElement, b = up.getBoundingClientRect();
        return b.width <= r.width * 1.1 && b.height <= r.height * 1.6 && painted(up);   // 카드 위쪽을 덮는 링크도 카드다
    };
    // 누른 직후에 뜨는 팝업 · 메뉴(새로 붙거나 hidden 이 풀리는 것)는 효과가 보인 뒤에 보이게: 0.3초 동안 숨겨 둔다
    let until = 0;
    new MutationObserver((list) => {
        const left = until - Date.now();
        if (left <= 0) return;
        for (const m of list) {
            const nodes = m.type === 'attributes' ? (m.target.hidden ? [] : [m.target]) : m.target === document.body ? m.addedNodes : [];
            for (const n of nodes) {
                if (n.nodeType !== 1 || n.matches('.press-ripple, .press-hold') || getComputedStyle(n).position !== 'fixed') continue;
                n.classList.add('press-hold');
                setTimeout(() => { n.classList.remove('press-hold'); clear(); }, left);
            }
        }
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    // 숨겨 둔 동안은 눌림을 먹는다 — 두 번 눌러 안 보이는 「취소하기」 · 「확인」이 눌리지 않게
    window.addEventListener('click', (e) => {
        if (e.target.closest?.('.press-hold')) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);

    document.addEventListener('click', (e) => {
        // 파일 칸(.bbs-pick · .al-pick · .pp-btn · .jb-drop · .md-ph)은 투명한 input 이 직접 눌린다 — 그 경우만 통과
        const direct = e.target.matches('.bbs-pick input, .al-pick input, .pp-btn input, .jb-drop input, .md-ph input') && getComputedStyle(e.target).pointerEvents !== 'none';
        if (e.button !== 0 || !e.detail || (e.target.matches('label input') && !direct)) return;   // detail 0 = 손이 아닌 click · label 이 안쪽 입력에 한 번 더 보내는 click 은 건너뛴다
        const el = e.target.closest?.(PRESSABLE);
        if (!el || el.matches(':disabled, [aria-disabled="true"], .rv-b, .cw-vp > button, .mt-dim') || el.control?.disabled) return;   // 퀴즈 보기는 안쪽 입력만 disabled
        if (el.control?.matches('textarea, select, input:not([type="checkbox"]):not([type="radio"]):not([type="file"])')) return;   // 글 쓰는 칸을 감싼 label 은 버튼이 아니다
        pressing.forEach((a) => a.cancel());   // 줄어든 크기를 재지 않게
        pressing = [];
        // 점수 동그라미는 링 바깥 가장자리(칸보다 3.45% 안)까지만
        const rect = () => {
            const b = el.getBoundingClientRect(), i = el.matches('.dh-score') ? b.width * .0345 : 0;
            return new DOMRect(b.left + i, b.top + i, b.width - 2 * i, b.height - 2 * i);
        };
        const r = rect();
        if (!r.width || !r.height) return;
        clear();
        until = Date.now() + window.cbPressHold;
        const box = document.createElement('span');
        box.className = 'press-ripple';
        box.setAttribute('aria-hidden', 'true');
        box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(el).borderRadius}`;
        // 부서홈 계정 동그라미는 테두리만 진하고 안은 연해서 흰 원이 안 보인다
        const color = !el.matches('.wl-icon-btn') && isDark(el) ? '#fff' : (getComputedStyle(el).getPropertyValue('--c').trim() || '#1f9d55');   // 홈 도전 칸은 제 색
        // 모양 전체(퍼지지 않음). 점 · 고리보다 아래에 깔린다
        const target = (el.parentElement.matches('.dh-one') && el.matches('.dh-item')) || el.matches('.rb-card > a.go') ? el.parentElement : el;   // 교적부 반 카드는 카드를 덮는 빈 링크
        const plain = !shaped(target);   // 모양이 없는 글자 · 아이콘은 점과 고리만: 고리는 자르지 않고, 채움 · 눌림이 없다
        if (plain) box.style.overflow = 'visible';
        else {
            const tint = document.createElement('span');
            tint.className = 'press-tint';
            tint.style.color = color;
            box.appendChild(tint);
        }
        // 점 하나 + 고리 셋. 마지막 고리가 끝나면 덮개를 걷는다
        for (const [cls, delay, strong] of [['press-dot', 0, .85], ['press-wave', 0, .7], ['press-wave', .13, .55], ['press-wave', .26, .4]]) {
            const part = document.createElement('span');
            part.className = cls;
            part.style.cssText = `left:${e.clientX - r.left}px;top:${e.clientY - r.top}px;color:${color};animation-delay:${delay}s;--o:${strong}`;
            if (delay === .26) part.addEventListener('animationend', () => box.remove());
            box.appendChild(part);
        }
        (el.closest('dialog[open]') || document.body).appendChild(box);   // 열린 창 안은 창에 붙여야 위에 보인다
        const now = box.getBoundingClientRect();   // 움직이는 창 안에서는 fixed 기준이 달라 어긋난 만큼 되돌린다
        box.style.left = `${2 * r.left - now.left}px`;
        box.style.top = `${2 * r.top - now.top}px`;
        // 살짝 눌림: 성경미션 줄은 점수 동그라미까지 함께(.dh-one). 덮개도 같은 비율로 줄인다. 글줄(inline)은 줄지 않는다
        if (!plain && getComputedStyle(target).display !== 'inline') {
            const small = getComputedStyle(el).borderRadius === '50%' ? .93 : .97;
            pressing = [target, box].map((n) => n.animate([{ scale: '1' }, { scale: String(small), offset: .35 }, { scale: '1' }], { duration: 300, easing: 'ease-out' }));
        }
        // 누른 것이 닫히거나 가려지면 효과도 바로 없애고, 밀려 움직이면 따라간다 — 뒤 화면에 남지 않게
        const watch = () => {
            if (!box.isConnected) return;
            // 눌려 줄어도 가운데는 그대로라 움직인 거리를 가운데로 잰다. 가려졌는지는 눌린 곳보다 조금 안쪽을 본다
            const at = rect(), mx = r.left + r.width / 2, my = r.top + r.height / 2;
            const dx = at.left + at.width / 2 - mx, dy = at.top + at.height / 2 - my;
            box.style.translate = `${dx}px ${dy}px`;
            const hit = document.elementFromPoint(mx + (e.clientX - mx) * .9 + dx, my + (e.clientY - my) * .9 + dy);
            if (!el.isConnected || !at.width || !hit || el.checkVisibility?.({ visibilityProperty: true }) === false
                || (!hit.closest('.wcard, .press-hold') && !target.contains(hit) && !el.contains(hit) && !hit.contains(el))) box.remove();   // 대기 카드 · 숨겨 둔 팝업은 따로 맡는다
            else requestAnimationFrame(watch);
        };
        requestAnimationFrame(watch);
    }, true);
    // 화면을 넘길 때 · 뒤로 돌아왔을 때는 남기지 않는다
    window.addEventListener('pageshow', clear);
    document.addEventListener('cb:wait', clear);   // 대기 카드가 뜨면 바로 없앤다(wait.js)
    document.documentElement.classList.add('press-on');
})();
