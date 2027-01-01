// 대기 카드(ADR 0082 → 2026-11-25 사용자 시안 「페이지 이동 대기 — 로딩 · 지연 · 오류」 적용).
// 링크를 누르면 0.2초 뒤 이동하며 카드를 바로 띄운다(로딩). 8초가 지나도 안 끝나면 「지연」(경과 시간), 25초가 지나도 이동하지 않으면
// 「오류」(다시 시도 · 홈으로 돌아가기). 폼은 늦추지 않는다. 그 자리에서 처리하는 동작(preventDefault) · 새 창 · 다운로드 · data-nowait 에는 나오지 않는다.
// 화면을 옮기지 않는 큰 동작(읽음 표시 · 사진 올리기)에서는 window.cbWait(during · show · text · hide)로 부른다.
(() => {
    const LINK_HOLD_MS = 200;     // 링크 이동 늦춤(2026-11-25 사용자 "0.2 딜레이")
    const LATE_MS = 8000;         // 이 시간이 지나면 「지연」
    const FAIL_MS = 25000;        // 링크 이동이 이 시간이 지나도 안 일어나면 「오류」
    const GIVE_UP_MS = 30000;     // 폼 · 큰 동작: 카드가 남지 않게
    const HOLD_ACT_MS = 600;      // 큰 동작(읽음 표시)은 카드가 깜빡이지 않게 최소 이만큼 보인다
    const MOVING = '이동 중입니다';
    const WAIT = '기다려 주세요';
    const LATE = '평소보다 조금 오래 걸리고 있어요';

    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const clean = (pathname) => pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
    const forPost = (pathname, search = '') => {
        const p = clean(pathname);
        if (p === 'account/logout' || p === 'account/impersonate/stop') return MOVING;
        // 쪽지(2026-12-01 사용자 "저장하기가 아니라 보내는 중"): 보내기 · 받는 사람 고르기 · 삭제 · 보내기 취소는 저마다 맞는 말
        if (p === 'messages/write') return /handler=pick/i.test(search) ? WAIT : '쪽지를 보내고 있어요';
        if (p === 'messages') return /handler=delete/i.test(search) ? '쪽지를 지우고 있어요' : /handler=cancel/i.test(search) ? '보내기를 취소하고 있어요' : '저장하고 있어요';
        // 저장이 아닌 동작(2026-12-31 사용자 「로그인인데 저장하고 있다고 뜬다」): 로그인 · 가입 · 비밀번호 찾기 · 삭제
        if (/^account\/([a-z]+-)?login(\/|$)/.test(p)) return '로그인 중입니다';
        if (p === 'account/signup') return '가입 중입니다';
        if (/^account\/recover(-|$)/.test(p)) return '확인 중입니다';
        if (/[?&]handler=((photo)?delete|resetmarks)/i.test(search)) return '삭제 중입니다';
        if (p === 'platform/quiz-ai' && /handler=start/i.test(search)) return '문제를 준비하고 있어요';
        return '저장하고 있어요';
    };
    // 파일을 받는 주소는 이동이 아니라 카드를 띄우지 않는다
    const isFile = (u) => /(export|download|handler=(export|download))/i.test(u.pathname + u.search);

    const RING = '<span class="ring%LATE%" aria-hidden="true"><svg viewBox="0 0 48 48" width="48" height="48">'
        + '<circle class="ring-track" cx="24" cy="24" r="20" fill="none" stroke-width="3"/>'
        + '<circle class="ring-arc" cx="24" cy="24" r="20" fill="none" stroke-width="3" stroke-linecap="round" stroke-dasharray="31.4 94.2"/></svg></span>';
    const ERR = '<span class="err" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">'
        + '<path d="M12 7.5v6.2"/><circle cx="12" cy="17.2" r="1.15" fill="currentColor" stroke="none"/></svg></span>';

    const wait = document.createElement('div');
    wait.className = 'wcard';
    wait.setAttribute('role', 'status');
    wait.setAttribute('aria-live', 'polite');
    wait.innerHTML = '<div class="card"></div>';
    document.body.append(wait);
    const card = wait.querySelector('.card');

    let timers = [];
    let ticker = 0;
    let started = 0;
    let sending = null;   // 누름 효과 뒤로 미뤄 둔 폼
    const reset = () => {
        timers.forEach(clearTimeout);
        timers = [];
        sending = null;
        clearInterval(ticker);
        wait.classList.remove('on', 'hold');
    };
    // 뒤로 가기로 복원될 때만 닫는다. 처음 열릴 때의 pageshow 까지 받으면 로딩 중에 누른 링크의 이동이 취소된다.
    addEventListener('pageshow', (e) => { if (e.persisted) reset(); });

    // 통독 · 필사 화면은 사용자가 고른 테마 색을 따른다(카드는 .rp 밖 body 에 있어 값을 옮겨 준다). 테마를 그 자리에서 바꿀 수 있어 띄울 때마다 읽는다
    const THEME = [['--accent', '--r-acc'], ['--accent-bg', '--r-accSoft'], ['--bg', '--bg'], ['--fg', '--r-ink'], ['--dim', '--r-dim']];
    const followTheme = () => {
        const rp = document.querySelector('.rp');
        if (!rp) return;
        const cs = getComputedStyle(rp);
        for (const [to, from] of THEME) {
            const value = cs.getPropertyValue(from).trim();
            if (value) wait.style.setProperty(to, value);
        }
    };

    const showLoad = (title, msg) => {
        card.innerHTML = RING.replace('%LATE%', '') + '<p class="card-title">' + esc(title) + '</p><p class="card-msg">' + esc(msg) + '</p>';
        wait.classList.add('on');
    };
    const showLate = (title) => {
        const secs = () => Math.max(1, Math.round((Date.now() - started) / 1000));
        card.innerHTML = RING.replace('%LATE%', ' is-late') + '<p class="card-title">' + esc(title) + '</p><p class="card-msg">' + LATE
            + '</p><p class="card-meta"><span data-sec>' + secs() + '</span>초 지났어요</p>';
        const meta = card.querySelector('[data-sec]');
        ticker = setInterval(() => { if (meta) meta.textContent = String(secs()); }, 1000);
    };
    const showError = (url) => {
        clearInterval(ticker);
        card.innerHTML = ERR + '<p class="card-title">이동하지 못했어요</p><p class="card-msg">연결을 확인하고 다시 시도해 주세요</p>'
            + '<button class="btn" type="button" data-retry>다시 시도</button><a class="btn-quiet" href="/" data-nowait>홈으로 돌아가기</a>';
        card.querySelector('[data-retry]').addEventListener('click', () => go(url, '다시 이동하고 있어요'));
    };

    // 카드를 띄우고 시간 단계(지연 · 오류)를 건다. url 이 있으면 링크 이동이라 끝내 안 되면 오류
    const start = (title, opts = {}) => {
        reset();
        followTheme();
        started = Date.now();
        showLoad(title, WAIT);
        // 누름 효과(press.js)가 있는 화면: 덮개는 바로 켜서 두 번 눌림을 막고, 보이는 것만 효과 뒤로 늦춘다
        const press = window.cbPressHold || 0;
        const reveal = () => { wait.classList.remove('hold'); document.dispatchEvent(new Event('cb:wait')); };   // 카드 위에 파동이 남지 않게
        if (press) { wait.classList.add('hold'); timers.push(setTimeout(reveal, press)); } else reveal();
        timers.push(setTimeout(() => showLate(title), LATE_MS));
        if (opts.url) timers.push(setTimeout(() => showError(opts.url), FAIL_MS));
        else if (!opts.keep) timers.push(setTimeout(reset, GIVE_UP_MS));
    };
    const go = (url, title) => {
        start(title, { url });
        timers.push(setTimeout(() => location.assign(url), Math.max(LINK_HOLD_MS, window.cbPressHold || 0)));
    };

    // 화면을 옮기지 않는 큰 동작(읽음 표시 등)에서도 쓴다. during: 카드를 띄우고 작업과 최소 시간을 기다린다. 닫는 것은 부르는 쪽에서(hide)
    const hold = () => new Promise((r) => setTimeout(r, HOLD_ACT_MS));
    window.cbWait = {
        hide: reset,
        // 오래 걸리는 올리기(사진 등): 카드를 띄운 채로 두고(30초에 닫지 않음) 문구만 바꾼다. 닫는 것은 부르는 쪽에서(hide)
        show: (message) => start(message, { keep: true }),
        text: (message) => { const t = card.querySelector('.card-title'); if (t) t.textContent = message; },
        during: async (message, work) => {
            start(message);
            const [res] = await Promise.all([work.catch(() => ({ ok: false, json: {} })), hold()]);
            return res;
        },
    };

    window.addEventListener('click', (e) => {
        if (e.defaultPrevented) return;
        const a = e.target.closest && e.target.closest('a[href]');
        if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (a.closest('.wcard')) return;
        if ((a.target && a.target !== '_self') || a.hasAttribute('download') || a.hasAttribute('data-nowait')) return;
        const u = new URL(a.href, location.href);
        if (u.origin !== location.origin || isFile(u)) return;
        if (u.pathname === location.pathname && u.search === location.search) {   // 같은 화면(#달력 · 다시 열기): 카드 없이, 누름 효과만 보이고 간다
            if (window.cbPressHold) { e.preventDefault(); setTimeout(() => location.assign(a.href), window.cbPressHold); }
            return;
        }
        e.preventDefault();
        go(u.href, MOVING);
    });

    // 확인창: 폼의 data-confirm · 누른 버튼의 data-cb-confirm. 누름 효과가 있는 화면에서는 효과가 보인 뒤에 띄우고(ADR 0195), 그 사이의 두 번째 눌림은 버린다
    let sure = null, asking = null;
    document.addEventListener('submit', (e) => {
        const f = e.target, by = e.submitter;
        const text = by?.dataset.cbConfirm || f.dataset.confirm;
        if (!text || e.defaultPrevented) return;
        if (sure === f) { sure = null; return; }
        const press = window.cbPressHold || 0;
        if (!press) { if (!confirm(text)) e.preventDefault(); return; }
        e.preventDefault();
        if (asking === f) return;
        asking = f;
        setTimeout(() => {
            asking = null;
            if (!confirm(text)) return;
            if (f.requestSubmit) { sure = f; f.requestSubmit(by || undefined); } else f.submit();
        }, press);
    });

    window.addEventListener('submit', (e) => {
        if (e.defaultPrevented) return;
        const f = e.target;
        const by = e.submitter;
        if (f.hasAttribute('data-nowait') || (by && by.hasAttribute('data-nowait'))) return;
        if ((by && by.getAttribute('formtarget')) === '_blank' || f.getAttribute('target') === '_blank') return;
        const action = (by && by.getAttribute('formaction')) || f.getAttribute('action') || location.href;
        const method = ((by && by.getAttribute('formmethod')) || f.getAttribute('method') || 'get').toLowerCase();
        const u = new URL(action, location.href);
        if (isFile(u)) return;
        const title = method === 'post' ? forPost(u.pathname, u.search) : MOVING;
        const press = window.cbPressHold || 0;
        if (!press) { start(title); return; }
        // 누름 효과가 보인 뒤에 보낸다. 다시 submit 이벤트를 일으키지 않게 submit() 으로 보내고, 누른 버튼의 값 · 주소는 옮겨 싣는다
        e.preventDefault();
        if (sending === f) return;
        start(title);
        sending = f;
        timers.push(setTimeout(() => {
            let h = null;
            if (by && by.name) { h = document.createElement('input'); h.type = 'hidden'; h.name = by.name; h.value = by.value; f.appendChild(h); }
            const was = ['action', 'method'].map((n) => [n, f.getAttribute(n), by && by.getAttribute('form' + n)]).filter((x) => x[2]);
            was.forEach(([n, , to]) => f.setAttribute(n, to));
            HTMLFormElement.prototype.submit.call(f);
            // 보낼 값은 이미 만들어졌다 — 폼은 원래대로(뒤로 와서 다른 버튼을 눌러도 앞의 값이 실리지 않게)
            h?.remove();
            was.forEach(([n, old]) => old === null ? f.removeAttribute(n) : f.setAttribute(n, old));
        }, press));
    });
})();
