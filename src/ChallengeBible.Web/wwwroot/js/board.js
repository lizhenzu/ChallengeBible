// 공지사항 · 게시판(ADR 0179): 주소 복사 · 지우기 확인 · 글쓰기(글을 먼저 저장하고 파일은 하나씩 보낸다)
(() => {
    // 확인창은 누름 효과가 보인 뒤에 띄운다(ADR 0195). 기다리는 동안의 두 번째 눌림은 버린다
    document.querySelectorAll('form[data-confirm]').forEach((f) => {
        let sure = false, asking = false;
        f.addEventListener('submit', (e) => {
            if (sure) { sure = false; return; }
            e.preventDefault();
            if (asking) return;
            asking = true;
            setTimeout(() => { asking = false; if (confirm(f.dataset.confirm)) { sure = true; if (f.requestSubmit) f.requestSubmit(); else f.submit(); } }, window.cbPressHold || 0);
        });
    });

    // 점 단추 메뉴는 바깥을 누르거나 Esc 로 닫는다
    const more = document.querySelector('[data-bbs-more]');
    if (more) {
        document.addEventListener('click', (e) => { if (more.open && !more.contains(e.target)) more.open = false; });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') more.open = false; });
    }

    const copy = document.querySelector('[data-bbs-copy]');
    copy?.addEventListener('click', async () => {
        const url = copy.dataset.bbsCopy, msg = document.querySelector('[data-bbs-msg]');
        let ok = false;
        try { await navigator.clipboard.writeText(url); ok = true; }
        catch {
            const t = document.createElement('textarea'); t.value = url; t.style.position = 'fixed'; t.style.opacity = '0';
            document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove();
        }
        msg.textContent = ok ? '주소를 복사했어요. 카카오톡에 붙여 넣으세요.' : `복사하지 못했어요. 이 주소를 길게 눌러 복사해 주세요: ${url}`;
    });

    const form = document.querySelector('[data-bbs-form]');
    if (!form) return;
    const pick = form.querySelector('[data-bbs-pick]'), list = form.querySelector('[data-bbs-list]'), err = document.querySelector('[data-bbs-err]');
    const og = form.querySelector('[data-bbs-og]'), ogView = form.querySelector('[data-bbs-ogview]'), save = form.querySelector('.bbs-save');
    const max = +form.dataset.max, maxBytes = +form.dataset.bytes, exts = pick.accept.split(','), label = save.textContent;
    let files = [], ogBlob = null, kept = form.querySelectorAll('[data-bbs-rm]').length;
    const fail = (t) => { err.textContent = t || ''; err.hidden = !t; if (t) err.scrollIntoView({ block: 'center' }); };
    const size = (n) => n >= 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB';

    function draw() {
        list.hidden = files.length === 0;
        list.replaceChildren(...files.map((f, i) => {
            const li = document.createElement('li'), icon = document.createElement('span'), name = document.createElement('span'), title = document.createElement('b'), small = document.createElement('small'), b = document.createElement('button');
            icon.className = 'bbv-fi'; icon.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7zM14 3v5h5"/></svg>';
            name.className = 'bbv-fn'; title.textContent = f.name; small.textContent = size(f.size); name.append(title, small);
            b.type = 'button'; b.className = 'bbv-ib'; b.setAttribute('aria-label', `${f.name} 빼기`);
            b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
            b.addEventListener('click', () => { files.splice(i, 1); draw(); });
            li.append(icon, name, b); return li;
        }));
    }
    pick.addEventListener('change', () => {
        const bad = [];
        for (const f of pick.files) {
            if (!exts.some((x) => f.name.toLowerCase().endsWith(x))) bad.push(`「${f.name}」 파일은 올릴 수 없어요.`);
            else if (f.size > maxBytes) bad.push(`「${f.name}」 파일이 10MB를 넘어요.`);
            else if (f.size === 0) bad.push(`「${f.name}」 파일이 비어 있어요.`);
            else files.push(f);
        }
        pick.value = ''; fail(bad.join(' ')); draw();
    });

    // 대표 이미지: 카톡에 맞게 1200 x 630 으로 가운데를 잘라 줄인다(촬영 위치 정보도 함께 사라진다)
    og.addEventListener('change', async () => {
        ogBlob = null; ogView.hidden = true;
        const f = og.files[0]; if (!f) return;
        try {
            const bmp = await createImageBitmap(f, { imageOrientation: 'from-image' });
            const c = document.createElement('canvas'); c.width = 1200; c.height = 630;
            const k = Math.max(1200 / bmp.width, 630 / bmp.height), g = c.getContext('2d');
            g.fillStyle = '#fff'; g.fillRect(0, 0, 1200, 630);
            g.drawImage(bmp, (1200 - bmp.width * k) / 2, (630 - bmp.height * k) / 2, bmp.width * k, bmp.height * k);
            ogBlob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
            ogView.src = URL.createObjectURL(ogBlob); ogView.hidden = false; fail('');
        } catch { og.value = ''; fail('이 사진은 읽을 수 없어요. 다른 사진을 골라 주세요.'); }
    });

    const post = async (url, fd) => {
        try {
            const r = await fetch(url, { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
            if (r.redirected) return { ok: false, error: '로그인이 풀렸어요. 다시 로그인해 주세요.' };
            return r.ok ? await r.json() : { ok: false, error: '저장하지 못했어요. 잠시 뒤 다시 해 주세요.' };
        } catch { return { ok: false, error: '연결이 끊겼어요. 다시 해 주세요.' }; }
    };
    let id = null;   // 저장된 글 번호(파일만 다시 보낼 때)
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (save.disabled) return;
        const gone = form.querySelectorAll('[data-bbs-rm]:checked').length;
        if (kept - gone + files.length > max) return fail(`파일은 글마다 ${max}개까지예요.`);
        save.disabled = true; save.textContent = '저장하는 중'; fail('');
        const began = Date.now();
        const fd = new FormData(form); fd.delete('files'); fd.delete('og');
        if (ogBlob) fd.append('og', ogBlob, 'og.jpg');
        const action = id ? `${form.dataset.root}/edit/${id}` : location.pathname;
        const r = await post(action, fd);
        if (!r.ok) { save.disabled = false; save.textContent = label; return fail(r.error); }
        id = r.id;
        history.replaceState(null, '', `${form.dataset.root}/edit/${id}`);
        form.querySelectorAll('[data-bbs-rm]:checked').forEach((x) => { x.closest('li').remove(); kept--; });
        const total = files.length;
        while (files.length) {
            save.textContent = `파일 올리는 중 ${total - files.length + 1} / ${total}`;
            const one = new FormData();
            one.append('__RequestVerificationToken', form.querySelector('[name=__RequestVerificationToken]').value);
            one.append('file', files[0], files[0].name);
            const u = await post(`${form.dataset.root}/edit/${id}?handler=Upload`, one);
            if (!u.ok) { save.disabled = false; save.textContent = '다시 올리기'; return fail(`글은 저장했지만 파일을 다 올리지 못했어요. ${u.error}`); }
            files.shift(); kept++; draw();
        }
        // 저장이 빨리 끝나도 누름 효과가 보인 뒤에 옮긴다(ADR 0195)
        await new Promise((r) => setTimeout(r, Math.max(0, (window.cbPressHold || 0) - (Date.now() - began))));
        location.replace(`${form.dataset.root}/${id}`);
    });
})();
