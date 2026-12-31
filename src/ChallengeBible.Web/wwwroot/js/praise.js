// 부서 찬양(ADR 0178): 곡을 누르면 그 자리에서 펼쳐 재생하고, 「접기」 · 다른 곡을 누르면 닫는다
(() => {
    const items = document.querySelectorAll('.song-list > li');
    const close = (li) => {
        li.querySelector('.song-open').hidden = true;
        li.querySelector('.song-player').replaceChildren();
        li.querySelector('.song-row').hidden = false;
        li.querySelector('.song-play').setAttribute('aria-expanded', 'false');
    };
    items.forEach((li) => {
        li.querySelector('.song-play').addEventListener('click', (e) => {
            e.preventDefault();
            items.forEach(close);
            const f = document.createElement('iframe');
            f.src = 'https://www.youtube.com/embed/' + li.dataset.video + '?autoplay=1&playsinline=1&rel=0';
            f.title = li.querySelector('b').textContent;
            f.allow = 'autoplay; encrypted-media; picture-in-picture';
            f.allowFullscreen = true;
            li.querySelector('.song-player').appendChild(f);
            const now = document.createElement('div');
            now.className = 'song-now';
            now.append(...[...li.querySelector('.song-tx').children].filter((x) => !x.classList.contains('song-n')).map((x) => x.cloneNode(true)));
            li.querySelector('.song-player').appendChild(now);
            li.querySelector('.song-open').hidden = false;
            li.querySelector('.song-play').setAttribute('aria-expanded', 'true');
            if (!li.querySelector('.song-ed')) li.querySelector('.song-row').hidden = true;
            li.scrollIntoView({ block: 'nearest' });
        });
        li.querySelector('.song-close').addEventListener('click', () => { close(li); li.querySelector('.song-play').focus(); });
    });
    // 찬송가 찾기(ADR 0183): 숫자만 넣으면 그 번호로 시작하는 장, 아니면 제목 · 가수에 들어 있는 글자(빈칸은 따지지 않는다)
    const find = document.querySelector('.song-find');
    if (find) {
        const none = document.querySelector('.song-none');
        const flat = (t) => t.toLowerCase().replace(/\s+/g, '');
        const run = () => {
            const q = flat(find.value).replace(/^(\d+)장$/, '$1');
            let shown = 0;
            items.forEach((li) => {
                const names = [...li.querySelectorAll('.song-tx b, .song-tx small:not(.song-n)')].map((x) => x.textContent).join(' ');
                const hit = !q || (/^\d+$/.test(q) && li.dataset.no.startsWith(q)) || flat(names).includes(q);
                if (!hit && !li.hidden) close(li);
                li.hidden = !hit;
                if (hit) shown++;
            });
            document.querySelectorAll('.song-group').forEach((g) => { g.hidden = !g.querySelector('li:not([hidden])'); });   // 찾은 곡이 없는 묶음은 제목째
            none.hidden = shown > 0;
        };
        find.hidden = false;
        find.addEventListener('input', run);
        run();   // 뒤로 왔을 때 브라우저가 되살린 글자
    }
    document.querySelectorAll('form[data-confirm]').forEach((f) => f.addEventListener('submit', (e) => { if (!confirm(f.dataset.confirm)) e.preventDefault(); }));
})();
