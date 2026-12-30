// 오늘의 5분설교(ADR 0175): 글자 크기 3단계(이 폰에 기억) · 영상이 끝(정한 시각)나면 처음부터 다시
(() => {
    const root = document.querySelector('.sv'); if (!root) return;
    const steps = [0.9, 1, 1.18];
    const btns = root.querySelectorAll('[data-fz]');
    let i = 1;
    try { const v = Number(localStorage.getItem('cb-sermon-fz') ?? 1); if (v >= 0 && v < steps.length) i = v; } catch { /* 무시 */ }
    const apply = () => {
        root.style.setProperty('--fz', steps[i]);
        btns.forEach(b => b.disabled = b.dataset.fz === '-1' ? i === 0 : i === steps.length - 1);
    };
    btns.forEach(b => b.addEventListener('click', () => {
        i = Math.max(0, Math.min(steps.length - 1, i + Number(b.dataset.fz)));
        try { localStorage.setItem('cb-sermon-fz', i); } catch { /* 무시 */ }
        apply();
    }));
    apply();

    const box = document.getElementById('svPlayer'); if (!box) return;
    window.onYouTubeIframeAPIReady = () => {
        new YT.Player(box.querySelector('iframe'), {
            events: {
                onStateChange: (e) => {
                    if (e.data !== YT.PlayerState.ENDED) return;
                    const end = Number(box.dataset.end);
                    e.target.loadVideoById({ videoId: box.dataset.video, startSeconds: 0, ...(end ? { endSeconds: end } : {}) });
                },
            },
        });
    };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s);
})();
