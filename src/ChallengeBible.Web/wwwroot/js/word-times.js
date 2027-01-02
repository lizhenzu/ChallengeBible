// 절별 시간표(ADR 0191, R-428): 범위 골라 듣기 · 절 듣기 · 시작 고치기(?handler=Start). 끝 시각을 지나면 한 번 멈춘다.
(() => {
    const box = document.getElementById('wcPlayer');
    if (!box) return;
    const $ = (id) => document.getElementById(id);
    const token = document.querySelector('#wcTok input[name="__RequestVerificationToken"]')?.value;
    const data = JSON.parse($('vtData')?.textContent || '{}');
    const range = document.querySelector('.vt-range');
    let player = null, ready = false, cur = null, row = null, tick = 0, seen = Infinity, busy = false;
    const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    const el = (tag, props) => Object.assign(document.createElement(tag), props);

    // ── 범위 골라 듣기 ──
    const chapters = Object.keys(data).map(Number).sort((a, b) => a - b);
    const sel = (kind, key) => range.querySelector('[data-' + kind + '="' + key + '"]');
    const verses = (key, pick) => {
        const s = sel('vs', key), n = data[sel('ch', key).value].v.length;
        s.replaceChildren(...Array.from({ length: n }, (_, i) => new Option((i + 1) + '절', i + 1)));
        s.value = pick === 'last' ? n : Math.min(pick, n);
    };
    const paintRange = () => {
        const go = range.querySelector('.vt-go');
        const a = +sel('ch', 's').value, b = +sel('ch', 'e').value, from = +sel('vs', 's').value, to = +sel('vs', 'e').value;
        const note = (t) => go.replaceChildren(el('p', { textContent: t }));
        if (b < a || (a === b && to < from)) return note('끝이 시작보다 앞이에요.');
        if (b - a >= 5) return note('한 번에 5장까지 고를 수 있어요.');
        const parts = [];
        for (let c = a; c <= b; c++) {
            const d = data[c];
            if (!d) return note(c + '장은 시간표가 아직 없어요.');
            const s = d.v[(c === a ? from : 1) - 1][0];
            const next = c === b ? d.v[to] : null;
            const e = next ? next[1] ?? next[0] : null;
            parts.push({ c, yt: d.yt, len: d.len, s, e });
        }
        go.replaceChildren(...parts.map((p) => {
            const btn = el('button', { type: 'button', className: 'btn ' + (parts.length === 1 ? 'vt-main' : 'vt-ol') });
            btn.textContent = parts.length === 1 ? '구간 듣기 (' + mmss(p.s) + ' ~ ' + (p.e != null ? mmss(p.e) : p.len ? mmss(p.len) : '끝') + ')' : p.c + '장 듣기';
            btn.onclick = () => open({ title: range.dataset.book + ' ' + p.c + '장 ' + (parts.length === 1 ? from + '절 ~ ' + to + '절' : '범위'), yt: p.yt, s: p.s, e: p.e }, null);
            return btn;
        }));
        go.classList.toggle('two', parts.length > 1);
    };
    if (range && chapters.length) {
        for (const key of ['s', 'e']) {
            sel('ch', key).replaceChildren(...chapters.map((c) => new Option(c + '장', c)));
            sel('ch', key).value = range.dataset.at;
            verses(key, key === 's' ? 1 : 'last');
        }
        range.addEventListener('change', (ev) => {
            const key = ev.target.dataset.ch;
            if (key) verses(key, key === 's' ? 1 : 'last');
            if (key === 's' && +sel('ch', 'e').value < +sel('ch', 's').value) { sel('ch', 'e').value = sel('ch', 's').value; verses('e', 'last'); }
            paintRange();
        });
        paintRange();
    }

    // ── 재생 창 ──
    const loadApi = () => new Promise((ok) => {
        if (window.YT && window.YT.Player) return ok();
        window.onYouTubeIframeAPIReady = ok;
        document.head.appendChild(el('script', { src: 'https://www.youtube.com/iframe_api' }));
    });
    const watch = () => {
        if (!ready || !player.getCurrentTime) return;
        const t = player.getCurrentTime(), end = cur.e, before = seen;
        $('wcNow').textContent = mmss(t);
        if (player.getPlayerState() === YT.PlayerState.BUFFERING) return;
        seen = t;
        if (end && before < end && t >= end && t - before < 3 && player.getPlayerState() === YT.PlayerState.PLAYING) player.pauseVideo();
    };
    const play = () => { if (player && ready) { seen = Infinity; player.loadVideoById({ videoId: cur.yt, startSeconds: cur.s }); } };
    const msg = (text, bad) => { const m = $('vtMsg'); m.textContent = text; m.hidden = !text; m.classList.toggle('bad', !!bad); };
    const showCur = () => { $('wcS').textContent = mmss(cur.s); };

    const open = async (what, r) => {
        cur = what; row = r;
        box.hidden = false;
        box.querySelector('.vt-edit').hidden = !r;
        $('wcTitle').textContent = what.title;
        $('vtText').textContent = r ? r.querySelector('.vt-t').textContent : '';
        $('vtFrom').textContent = r ? '이 절 시작' : '구간 시작';
        msg('');
        showCur();
        document.body.style.overflow = 'hidden';
        await loadApi();
        if (!player) {
            player = new YT.Player('wcYt', {
                host: 'https://www.youtube-nocookie.com', videoId: cur.yt,
                playerVars: { start: cur.s, rel: 0, playsinline: 1, autoplay: 1 },
                events: { onReady: () => { ready = true; } },
            });
        } else play();
        clearInterval(tick);
        seen = Infinity;
        tick = setInterval(watch, 250);
    };
    const openRow = (r) => open({ title: r.dataset.title, yt: r.dataset.yt, s: +r.dataset.s, e: r.dataset.e ? +r.dataset.e : null }, r);
    const close = () => { if (player && ready) player.pauseVideo(); box.hidden = true; clearInterval(tick); document.body.style.overflow = ''; };

    // 고친 값을 줄 · 앞 줄 · 범위 자료에 바로 반영한다(서버와 같은 규칙)
    const apply = (r, sec) => {
        const verse = +r.dataset.verse, d = data[r.dataset.chapter], old = +r.dataset.s;
        const blank = (x) => x?.dataset.verse && /없음/.test(x.querySelector('.vt-t').textContent) && x.querySelector('.vt-t').textContent.trim().length < 8;
        let first = r;
        while (blank(first.previousElementSibling) && +first.previousElementSibling.dataset.s === old) first = first.previousElementSibling;
        for (let x = first; ; x = x.nextElementSibling) {
            const v = +x.dataset.verse;
            x.dataset.s = sec;
            x.querySelector('.wc-v1').textContent = mmss(sec);
            if (v > 1) {
                const e = d.v[v - 1][1], end = e == null || e >= old || e > sec ? sec : e;
                d.v[v - 1][1] = end;
                const prev = x.previousElementSibling;
                if (prev?.dataset.verse) prev.dataset.e = end;
            }
            d.v[v - 1][0] = sec;
            if (v === verse) break;
        }
        if (range) paintRange();
    };

    const save = async (sec) => {
        const r = row;
        const body = new URLSearchParams({ book: r.dataset.book, chapter: r.dataset.chapter, video: r.dataset.yt, verse: r.dataset.verse, sec: String(sec), __RequestVerificationToken: token });
        const res = await fetch('?handler=Start', { method: 'POST', body, credentials: 'same-origin' });
        if (!res.ok || res.redirected) {   // 로그인이 풀리면 로그인 화면으로 넘어가 200 이 온다
            msg((res.status === 400 && await res.text()) || '저장하지 못했어요. 새로 고친 뒤 다시 해 주세요.', true); return;
        }
        apply(r, sec);
        if (row !== r) return;
        cur.s = sec;
        cur.e = r.dataset.e ? +r.dataset.e : null;
        showCur();
        msg('저장했어요. ' + r.dataset.verse + '절 시작 ' + mmss(sec));
        play();
    };

    box.addEventListener('click', (e) => { if (e.target === box) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) close(); });
    document.addEventListener('click', async (e) => {
        const p = e.target.closest('.wc-play');
        if (p) { openRow(p.closest('.wc-row')); return; }
        const k = e.target.closest('[data-set]')?.dataset.set;
        if (!k) return;
        if (k === 'close') return close();
        if (k === 'again') return play();
        if (!row) return;
        if (k === 'next') {
            const n = row.nextElementSibling;
            return n?.dataset.verse ? openRow(n) : msg('이 장의 마지막 절이에요.');
        }
        if (busy || (k === 'now' && !ready)) return;
        busy = true;
        try { await save(k === 'now' ? Math.floor(player.getCurrentTime()) : cur.s + (k === 'earlier' ? -1 : 1)); }
        catch { msg('저장하지 못했어요. 인터넷을 확인하고 다시 해 주세요.', true); }
        finally { busy = false; }
    });
})();
