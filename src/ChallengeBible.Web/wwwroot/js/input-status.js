// 입력 현황 전체 화면(R-400): 칸을 누르면 그날 날짜 · 상태 · 입력 화면 링크를 말풍선으로 보인다.
// 칸이 좁아서(폰 약 9px) 누른 자리에서 가장 가까운 날을 잡고, 누른 채 옆으로 밀면 날짜가 따라 바뀐다. 위아래로 밀면 화면이 넘어간다.
(() => {
    const box = document.getElementById('ivMonths');
    if (!box) return;
    const LABEL = { a: '모두 채움', s: '빠진 곳 있음', r: '초안', n: '없음' }, WEEK = '일월화수목금토';
    const tip = document.createElement('div');
    tip.className = 'iv-tip';
    tip.setAttribute('role', 'status');
    let sel = null, press = null, dragged = false;

    const close = () => { if (sel) sel.classList.remove('iv-sel'); sel = null; tip.remove(); };

    // 누른 자리에서 가장 가까운 줄 · 칸. 줄에서 10px, 칸 끝에서 8px 넘게 떨어지면 없음
    const near = (els, pos, a, b, max) => {
        let best = null, gap = max;
        for (const e of els) {
            const r = e.getBoundingClientRect(), g = Math.max(r[a] - pos, pos - r[b], 0);
            if (g < gap) { best = e; gap = g; }
        }
        return best;
    };
    const cellAt = (section, x, y) => {
        const row = near(section.querySelectorAll('.iv-row'), y, 'top', 'bottom', 10);
        return row && near(row.querySelectorAll('i'), x, 'left', 'right', 8);
    };

    const show = (cell) => {
        if (cell === sel) return;
        close();
        sel = cell;
        const row = cell.parentElement, section = row.parentElement, { ym, k, name, to } = row.dataset;
        const day = [...row.querySelectorAll('i')].indexOf(cell) + 1, [y, m] = ym.split('-').map(Number);
        const date = ym + '-' + String(day).padStart(2, '0'), noWord = cell.dataset.w === '0';
        const state = noWord ? '말씀 없음' : cell.dataset.x || LABEL[cell.classList[0]];

        const b = document.createElement('b'), s = document.createElement('span'), a = document.createElement('a');
        b.textContent = m + '월 ' + day + '일 ' + WEEK[new Date(y, m - 1, day).getDay()] + '요일';
        s.textContent = name + ' · ' + state;
        // 말씀이 없는 날의 영상 구간은 말씀부터 넣어야 한다
        a.href = noWord ? '/platform/content/word/check?month=' + ym + '&date=' + date
            : to + '?month=' + ym + (k === 'clip' ? '#d-' + date : k === 'recite' ? '&no=' + cell.dataset.n : k === 'prayer' ? '&no=' + day : '&date=' + date);
        a.innerHTML = '<span></span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
        a.firstChild.textContent = noWord ? '말씀 입력하러 가기' : '입력하러 가기';
        tip.replaceChildren(b, s, a);
        cell.classList.add('iv-sel');
        section.append(tip);

        const c = cell.getBoundingClientRect(), o = section.getBoundingClientRect(), mid = c.left + c.width / 2 - o.left;
        const left = Math.max(0, Math.min(mid - tip.offsetWidth / 2, o.width - tip.offsetWidth));
        const up = c.bottom + 12 + tip.offsetHeight > window.innerHeight && c.top - 12 - tip.offsetHeight > 0;
        tip.classList.toggle('up', up);
        tip.style.left = left + 'px';
        tip.style.top = (up ? c.top - o.top - 12 - tip.offsetHeight : c.bottom - o.top + 12) + 'px';
        tip.style.setProperty('--tx', Math.max(8, Math.min(mid - left - 6, tip.offsetWidth - 20)) + 'px');
    };

    document.addEventListener('pointerdown', (e) => {
        dragged = false;
        const row = e.target.closest('#ivMonths .iv-row');
        press = row && { row, id: e.pointerId, x: e.clientX };
    });
    window.addEventListener('pointermove', (e) => {
        if (!press || e.pointerId !== press.id || (!dragged && Math.abs(e.clientX - press.x) < 6)) return;
        dragged = true;
        const cell = near(press.row.querySelectorAll('i'), e.clientX, 'left', 'right', 8);
        if (cell) show(cell);
    });
    for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, () => { press = null; });

    document.addEventListener('click', (e) => {
        if (tip.contains(e.target)) return;
        if (dragged) { dragged = false; return; }   // 옆으로 밀고 손을 뗀 것
        const section = e.target.closest('#ivMonths section'), cell = section && cellAt(section, e.clientX, e.clientY);
        if (cell) show(cell); else close();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
})();
