// 오늘의 5분설교 평문 보기(ADR 0175): 「전체 복사」
(() => {
    const btn = document.querySelector('[data-copy]'); if (!btn) return;
    const src = document.getElementById('svSrc'), msg = document.getElementById('svMsg');
    btn.addEventListener('click', async () => {
        let ok = false;
        try { await navigator.clipboard.writeText(src.value); ok = true; }
        catch { src.select(); ok = document.execCommand('copy'); src.blur(); }
        msg.textContent = ok ? '복사했어요. 카카오톡에 붙여 넣으세요.' : '복사하지 못했어요. 글을 길게 눌러 복사해 주세요.';
    });
})();
