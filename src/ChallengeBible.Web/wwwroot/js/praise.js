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
    document.querySelectorAll('form[data-confirm]').forEach((f) => f.addEventListener('submit', (e) => { if (!confirm(f.dataset.confirm)) e.preventDefault(); }));
})();
