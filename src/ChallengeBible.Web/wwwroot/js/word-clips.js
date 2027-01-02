// 영상 구간 편집(유년부 jumanna-segedit.js 와 같은 일, 확정 시안 퀴즈출제-말씀입력 ④):
// ▶ → 위 영상 창에 그 장 듣기 영상(YouTube IFrame API) → [시작은 지금] · [끝은 지금] → 바로 저장(?handler=Save).
(() => {
    // 달 고르기 칸(말씀 입력과 같은 모양): 달을 고르면 바로 그 달로
    document.querySelector('#wkMonth input')?.addEventListener('change', (e) => { if (e.target.value) e.target.form.submit(); });
    const box = document.getElementById('wcPlayer');
    if (!box) return;
    const token = document.querySelector('#wcTok input[name="__RequestVerificationToken"]')?.value;   // 절별 시간표 화면은 듣기만 한다
    let player = null, ready = false, row = null, tick = 0, seen = Infinity;
    const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

    const loadApi = () => new Promise((ok) => {
        if (window.YT && window.YT.Player) return ok();
        const prev = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => { if (prev) prev(); ok(); };
        const s = document.createElement('script');
        s.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(s);
    });

    // 재생하다가 끝 시각을 지나는 순간 한 번 멈춘다(R-427). 다시 재생하거나 막대로 건너뛴 때는 두어 끝을 뒤로 옮길 수 있게 한다
    const watch = () => {
        if (!ready || !player.getCurrentTime) return;
        const t = player.getCurrentTime(), end = Number(row.dataset.e || 0), before = seen;
        document.getElementById('wcNow').textContent = mmss(t);
        if (player.getPlayerState() === YT.PlayerState.BUFFERING) return;   // 불러오는 동안 끝을 지나도 놓치지 않게 다음에 본다
        seen = t;
        if (end && before < end && t >= end && t - before < 3 && player.getPlayerState() === YT.PlayerState.PLAYING) player.pauseVideo();
    };

    const open = async (r) => {
        row = r;
        box.hidden = false;
        document.getElementById('wcTitle').textContent = r.dataset.title;
        const start = Number(r.dataset.s || 0);
        showCur();
        document.body.style.overflow = 'hidden';
        await loadApi();
        if (!player) {
            player = new YT.Player('wcYt', {
                host: 'https://www.youtube-nocookie.com', videoId: r.dataset.yt,
                playerVars: { start, rel: 0, playsinline: 1 },
                events: { onReady: () => { ready = true; } },
            });
        } else if (ready) player.loadVideoById({ videoId: r.dataset.yt, startSeconds: start });
        clearInterval(tick);
        seen = Infinity;
        tick = setInterval(watch, 250);
    };

    // r 은 누른 순간의 줄: 저장을 기다리는 동안 다른 날을 열어도 섞이지 않는다
    const save = async (r, which, sec) => {
        const body = new URLSearchParams({ date: r.dataset.date, chapter: r.dataset.ch, which, sec: sec == null ? '' : String(sec), __RequestVerificationToken: token });
        const res = await fetch('?handler=Save', { method: 'POST', body, credentials: 'same-origin' });
        if (!res.ok) { alert('저장하지 못했어요. 다시 해 주세요.'); return false; }
        const day = await res.json();
        paintDay(r.dataset.date, day.state, day.text, day.src);
        return true;
    };

    // 그날의 상태를 이름표 · 카드 · 달력에 바로 보인다(R-426, 판정은 서버)
    const paintDay = (date, state, text, src) => {
        const card = document.getElementById('d-' + date), cell = document.querySelector('[data-cal="' + date + '"]');
        const tag = card.querySelector('.wc-st');
        card.dataset.st = tag.dataset.st = state;
        tag.textContent = text;
        const from = card.querySelector('.wc-src');
        from.textContent = src; from.hidden = !src;
        if (cell) { cell.dataset.st = state; cell.setAttribute('aria-label', Number(date.slice(8)) + '일 ' + text); }
    };

    const paint = (r, which, sec) => {
        const v = r.querySelector('[data-v="' + which + '"]');
        r.dataset[which] = sec == null ? '' : String(sec);
        v.classList.toggle('def', sec == null);
        v.textContent = sec != null ? mmss(sec) : which === 's' ? '0:00' : (r.dataset.len ? mmss(Number(r.dataset.len)) : '끝');
        v.classList.add('saved'); setTimeout(() => v.classList.remove('saved'), 900);
        showCur();
    };

    // 팝업 안에 지금 정한 시작 · 끝을 보인다
    const showCur = () => {
        if (!row) return;
        document.getElementById('wcS').textContent = row.dataset.s ? mmss(Number(row.dataset.s)) : '0:00';
        document.getElementById('wcE').textContent = row.dataset.e ? mmss(Number(row.dataset.e)) : (row.dataset.len ? mmss(Number(row.dataset.len)) : '끝');
    };
    const close = () => { if (player && ready) player.pauseVideo(); box.hidden = true; clearInterval(tick); document.body.style.overflow = ''; };
    box.addEventListener('click', (e) => { if (e.target === box) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) close(); });

    document.addEventListener('click', async (e) => {
        const play = e.target.closest('.wc-play:not(.off)');
        if (play) { open(play.closest('.wc-row')); return; }
        const b = e.target.closest('[data-set]');
        if (!b || !row) return;
        const k = b.dataset.set, r = row;
        if (k === 'close') { close(); return; }
        if (k === 'reset') {
            if (await save(r, 's', null) && await save(r, 'e', null)) { paint(r, 's', null); paint(r, 'e', null); }
            return;
        }
        if (!ready) return;
        const sec = Math.floor(player.getCurrentTime());
        if (await save(r, k, sec)) {
            paint(r, k, sec);
            if (r.dataset.s && r.dataset.e && Number(r.dataset.e) <= Number(r.dataset.s)) paint(r, 'e', null);   // 끝이 시작보다 앞이면 서버가 끝을 기본으로 돌린다
        }
    });
})();
