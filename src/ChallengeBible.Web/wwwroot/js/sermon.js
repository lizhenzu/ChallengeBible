// 오늘의 5분설교(ADR 0175): 영상이 끝(정한 시각)나면 처음부터 다시
(() => {
    const root = document.querySelector('.sv'); if (!root) return;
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
