// 오늘의 5분설교 평문 보기(ADR 0175): 「전체 복사」
(() => {
    const btn = document.querySelector('[data-copy]'); if (!btn) return;
    const src = document.getElementById('svSrc'), msg = document.getElementById('svMsg');
    // 손으로 골라 복사해도 같은 글이 나가게(유년부와 같게)
    document.addEventListener('copy', (e) => {
        if (!e.clipboardData || document.activeElement === src) return;
        e.preventDefault(); e.clipboardData.setData('text/plain', src.value);
    });
    btn.addEventListener('click', async () => {
        let ok = false;
        try { await navigator.clipboard.writeText(src.value); ok = true; }
        catch { src.select(); ok = document.execCommand('copy'); src.blur(); }
        msg.textContent = ok ? '복사했어요. 카카오톡에 붙여 넣으세요.' : '복사하지 못했어요. 글을 길게 눌러 복사해 주세요.';
    });
})();
