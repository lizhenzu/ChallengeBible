// 말씀 · 퀴즈 입력 점검(확정 시안 word-check · quiz-check, R-216 · R-217): 서버가 준 한 달치 자료로 완성 수 · 칩 · 달력 · 그날 칸을 그린다.
// 사용자가 입력한 글은 esc 를 거쳐서만 화면에 넣는다.
(function () {
  var data = document.getElementById('wkData');
  if (!data) return;
  var d = JSON.parse(data.textContent);
  var ITEMS = d.items;
  var NONE = d.noun + ' 없음', DRAFT = '초안', CHOICE = '4지선다', CLIP = '영상 구간';
  var WEEK = '일월화수목금토';
  var parts = d.month.split('-');
  var year = +parts[0], month = +parts[1];
  var lastDay = new Date(year, month, 0).getDate();
  var lead = new Date(year, month - 1, 1).getDay();
  var sel = +d.initial.slice(8);
  var filter = null;
  var rows = {};
  d.days.forEach(function (x) { rows[+x.date.slice(8)] = x; });

  var $ = function (id) { return document.getElementById(id); };
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function isDraft(x) { return x.status !== 'Published'; }
  function isFull(x) { return !!x && !x.missing.length && !isDraft(x); }
  function hits(day, key) {
    var x = rows[day];
    if (key === NONE) return !x;
    if (!x) return false;
    return key === DRAFT ? isDraft(x) : x.missing.indexOf(key) >= 0;
  }
  function count(key) {
    var n = 0;
    for (var day = 1; day <= lastDay; day++) if (hits(day, key)) n++;
    return n;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function label(day) {
    var x = rows[day], head = month + '월 ' + day + '일';
    if (!x) return head + ', ' + NONE;
    var says = x.missing.length ? '빠진 곳 ' + x.missing.join(' · ') : isDraft(x) ? '' : '모두 입력';
    return head + (says ? ', ' + says : '') + (isDraft(x) ? ', ' + DRAFT : '');
  }

  // 그려 두고 상태만 바꾼다(다시 그리면 키보드 초점이 사라진다).
  function buildChips() {
    var full = 0;
    for (var day = 1; day <= lastDay; day++) if (isFull(rows[day])) full++;
    $('wkDone').innerHTML = lastDay + '일 중 <b>' + full + '일</b> 완성';
    var keys = (d.kind === 'quiz' ? [NONE, DRAFT] : [NONE]).concat(ITEMS), html = '';
    keys.forEach(function (k) {
      var n = count(k), name = k === NONE || k === DRAFT ? k : k + ' 없음';
      html += '<button type="button" class="' + (n === 0 ? 'z' : k === NONE ? 'g' : 'n') + '" data-k="' + esc(k) + '"' + (n === 0 ? ' disabled' : ' aria-pressed="false"') + '>' + esc(name) + ' ' + n + '</button>';
    });
    $('wkChips').innerHTML = html;
  }
  function buildGrid() {
    var html = '';
    for (var i = 0; i < lead; i++) html += '<span class="wk-out"></span>';
    for (var day = 1; day <= lastDay; day++) {
      var x = rows[day];
      var cls = !x ? 'none' : isFull(x) ? 'all' : 'some';
      if (x && isDraft(x)) cls += ' dr';
      if (new Date(year, month - 1, day).getDay() === 0) cls += ' sun';
      var dots = ITEMS.map(function (k) { return '<i' + (!x || x.missing.indexOf(k) >= 0 ? ' class="o"' : '') + '></i>'; }).join('');
      html += '<button type="button" class="wk-cell ' + cls + '" data-day="' + day + '" aria-label="' + esc(label(day)) + '"><span class="no">' + day + '</span><span class="wk-dots">' + dots + '</span></button>';
    }
    $('wkGrid').innerHTML = html;
  }
  function svg(path, size) { return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>'; }
  function mark(ok) { return svg(ok ? '<path d="M4 12l5 6L20 6"/>' : '<path d="M6 6l12 12M18 6 6 18"/>', 14) + '<span class="sr-only">' + (ok ? '있음 ' : '없음 ') + '</span>'; }
  var GEAR = svg('<circle cx="12" cy="12" r="3.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>', 18);
  function tag(text, ok) { return '<span class="wk-tag' + (ok ? ' ok' : '') + '">' + esc(text) + '</span>'; }
  function field(name, value) {
    return '<div class="wk-f"><b>' + name + (value ? '' : tag('없음')) + '</b>' + (value ? '<p>' + esc(value) + '</p>' : '') + '</div>';
  }
  function statusGrid(x, rename) {
    return '<div class="wk-st">' + ITEMS.map(function (k) {
      var no = x.missing.indexOf(k) >= 0, name = rename ? rename(k) : k;
      return '<div class="' + (no ? 'x' : 'y') + '">' + mark(!no) + esc(name) + '</div>';
    }).join('') + '</div>';
  }
  function wordBody(x) {
    var clipNone = x.missing.indexOf(CLIP) >= 0;
    var lines = x.clips.map(function (c) { return esc(c.chapter) + ' ' + esc(c.range); }).join('<br>');
    return statusGrid(x) + field('제목', x.title) + field('오늘 이야기', x.summary)
      + (x.commentary ? field('해설', x.commentary) : '')
      + '<div class="wk-f"><b>영상 구간' + tag(x.clipText, !clipNone) + '</b>'
      + (lines ? '<p>' + lines + '</p>' : '')
      + (x.clipText === '영상 없음' ? '<p class="wk-note">듣기 영상이 없는 장이 있어요.</p>' : clipNone && !lines ? '<p class="wk-note">시점을 정한 구간이 없으면 그 장의 기본 듣기 영상을 처음부터 끝까지 재생해요.</p>' : '') + '</div>';
  }
  function quizBody(x) {
    var text = x.format === 'Text';
    var html = statusGrid(x, function (k) { return text && k === CHOICE ? '주관식 답' : k; }) + field('배경', x.background) + field('문제', x.question);
    if (text) {
      html += '<div class="wk-f"><b>맞는 답(주관식)' + (x.answers.length ? '' : tag('없음')) + '</b>'
        + (x.answers.length ? '<p>' + x.answers.map(esc).join('<br>') + '</p>' : '') + '</div>';
    } else {
      var hasRight = x.choices.some(function (c) { return c.correct; });
      var head = (x.choices.length !== 4 ? tag('보기 ' + x.choices.length + '개') : '') + (hasRight ? '' : tag('정답 없음'));
      var list = x.choices.map(function (c, i) { return (i + 1) + '. ' + esc(c.text) + (c.correct ? ' ' + tag('정답', true) : ''); }).join('<br>');
      html += '<div class="wk-f"><b>' + CHOICE + head + '</b>' + (list ? '<p>' + list + '</p>' : '') + '</div>';
    }
    return html + field('힌트', x.hint);
  }
  // ── 유년부 /Question · /JuManNa 에서 옮긴 것(확정 시안 퀴즈출제-말씀입력, 2026-11-15) ──
  var WORDS = d.words || {};
  function dateKey(day) { return d.month + '-' + pad(day); }
  // 오늘의 말씀 카드: [구절 복사] · [AI 프롬프트](프롬프트 문구의 {{BibleRange}} · {{ExposeDate}} 를 채워 복사) · [AI 출제](ADR 0164) · 설정
  function wordCard(day) {
    var w = WORDS[dateKey(day)];
    if (!w) return '<p class="wk-note">이 날은 말씀이 없어요 · 말씀 입력에서 먼저 넣으면 구절을 복사할 수 있어요.</p>';
    var ref = w.ref || '';
    var prompt = (d.prompt || '').split('{{BibleRange}}').join(ref).split('{{ExposeDate}}').join(dateKey(day));
    return '<div class="qw-scr"><i>오늘의 말씀</i><b>' + esc(w.title || '(제목 없음)') + '</b><div class="qw-rg"><span>' + esc(ref) + '</span>'
      + (ref ? '<button type="button" class="qw-cp" data-copy="' + esc(ref) + '">구절 복사</button>' : '')
      + (ref && d.prompt ? '<button type="button" class="qw-cp" data-copy="' + esc(prompt) + '">AI 프롬프트</button>'
        + '<button type="button" class="qw-cp go" data-ai="' + dateKey(day) + '">AI 출제</button>'
        + '<a class="qw-gear" href="/platform/quiz-ai/setting?back=' + encodeURIComponent(location.pathname + '?month=' + d.month + '&date=' + dateKey(day)) + '" aria-label="AI 출제 설정" title="AI 출제 설정">' + GEAR + '</a>' : '') + '</div></div>';
  }
  function btn(cls, text, attrs) { return '<button type="button" class="btn ' + cls + '" ' + (attrs || '') + '>' + text + '</button>'; }
  function link(cls, text, href) { return '<a class="btn ' + cls + '" href="' + href + '">' + text + '</a>'; }
  function drawDay() {
    var x = rows[sel];
    var date = new Date(year, month - 1, sel);
    var edit = '/platform/content/' + d.kind + '?month=' + d.month + '&date=' + dateKey(sel);
    var quiz = d.kind === 'quiz';
    var html = '<h2>' + month + '월 ' + sel + '일 ' + WEEK.charAt(date.getDay()) + '요일'
      + (quiz && x ? ' · ' + (x.format === 'Text' ? '주관식' : '객관식') : '') + '</h2>';
    if (quiz) html += wordCard(sel);
    if (!x) {
      html += '<p class="wk-empty">이 날은 아직 ' + esc(d.noun) + (quiz ? '가' : '이') + ' 없어요</p><p class="wk-note">이대로 두면 아이들 화면에 "오늘은 없음"으로 보여요.</p>'
        + '<div class="qw-btns one">' + link('p', '이 날 ' + esc(d.noun) + ' 입력', edit) + '</div>';
    } else {
      var state = quiz ? tag(isDraft(x) ? DRAFT : '공개', !isDraft(x)) : '';   // 말씀은 초안 · 공개가 없다
      html += '<p class="wk-ref">' + (x.ref ? esc(x.ref) + ' ' : '') + state + '</p>'
        + (quiz ? quizBody(x) : wordBody(x))
        + (quiz
          ? '<div class="qw-btns">' + link('s', '퀴즈 수정', edit) + btn('qw-del', '퀴즈 삭제', 'data-del="' + dateKey(sel) + '"') + btn('p', '미리 보기', 'data-view="1"') + '</div>'
          : '<div class="qw-btns two">' + link('s', '수정', edit) + btn('p', '보기', 'data-view="1"') + '</div>');
    }
    $('wkDay').innerHTML = html;
  }
  // 미리 보기 · 보기: 아이 화면 모양(읽기 전용) 창
  function preview() {
    var x = rows[sel];
    if (!x) return;
    var body;
    if (d.kind === 'quiz') {
      var choices = x.format === 'Text' ? '<p class="qw-pv-n">주관식 · 맞는 답: ' + x.answers.map(esc).join(', ') + '</p>'
        : '<ol class="qw-pv-ch">' + x.choices.map(function (c, i) { return '<li class="' + (c.correct ? 'ok' : '') + '">' + (i + 1) + '. ' + esc(c.text) + '</li>'; }).join('') + '</ol>';
      body = '<div class="qw-pv-k">오늘의 퀴즈</div>' + (x.background ? '<p class="qw-pv-bg">' + esc(x.background) + '</p>' : '')
        + '<p class="qw-pv-q">' + esc(x.question || '') + '</p>' + choices + (x.hint ? '<details class="qw-pv-h"><summary>힌트 보기</summary>' + esc(x.hint) + '</details>' : '');
    } else {
      body = '<div class="qw-pv-k">오늘의 말씀</div><h3 class="qw-pv-t">' + esc(x.title || '') + '</h3><p class="qw-pv-n">' + esc(x.ref || '') + '</p>'
        + '<p class="qw-pv-s">' + esc(x.summary || '') + '</p>' + (x.commentary ? '<p class="qw-pv-c">' + esc(x.commentary) + '</p>' : '');
    }
    var bg = document.createElement('div');
    bg.className = 'qw-dim';
    bg.innerHTML = '<section class="qw-pv" role="dialog" aria-modal="true" aria-label="미리 보기">' + body + '<button type="button" class="btn s qw-pv-x">닫기</button></section>';
    document.body.appendChild(bg);
    bg.addEventListener('click', function (e) { if (e.target === bg || e.target.closest('.qw-pv-x')) bg.remove(); });
    bg.querySelector('.qw-pv-x').focus();
  }
  function copy(b) {
    var text = b.getAttribute('data-copy');
    var done = function () { var t = b.textContent; b.textContent = '복사했어요'; b.classList.add('ok'); setTimeout(function () { b.textContent = t; b.classList.remove('ok'); }, 1500); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, function () { fallback(text); done(); });
    else { fallback(text); done(); }
  }
  function fallback(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) { }
    ta.remove();
  }
  $('wkDay').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-copy')) copy(b);
    else if (b.hasAttribute('data-view')) preview();
    else if (b.hasAttribute('data-ai')) {   // 이미 만든 문제가 있으면 서버가 그대로 보여 준다
      b.disabled = true;
      var a = $('qwTok');
      a.action = '/platform/quiz-ai?handler=Start&date=' + b.getAttribute('data-ai');
      setTimeout(function () { a.submit(); }, window.cbPressHold || 0);
    }
    else if (b.hasAttribute('data-del')) {
      var del = b.getAttribute('data-del'), ask = month + '월 ' + sel + '일 퀴즈를 삭제할까요? 아이들 화면에는 "오늘은 없음"으로 보여요.';
      setTimeout(function () {   // 누름 효과가 보인 뒤에 묻는다(ADR 0195)
        if (!confirm(ask)) return;
        var f = $('qwTok');
        f.action = '/platform/content/quiz/check?handler=Delete&date=' + del;
        f.submit();
      }, window.cbPressHold || 0);
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var m = document.querySelector('.qw-dim'); if (m) m.remove(); } });
  if (d.msg) { var p = document.createElement('p'); p.className = 'ok-box'; p.setAttribute('role', 'status'); p.textContent = d.msg; $('wkDone').parentNode.insertBefore(p, $('wkDone')); }

  function apply() {
    Array.prototype.forEach.call($('wkGrid').querySelectorAll('.wk-cell'), function (c) {
      var day = +c.getAttribute('data-day');
      c.classList.toggle('sel', day === sel);
      c.classList.toggle('dim', !!filter && !hits(day, filter));
      if (day === sel) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current');
    });
    Array.prototype.forEach.call($('wkChips').querySelectorAll('button:not([disabled])'), function (b) {
      var on = b.getAttribute('data-k') === filter;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  $('wkChips').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b || b.disabled) return;
    var k = b.getAttribute('data-k');
    filter = filter === k ? null : k;
    apply();
  });
  $('wkGrid').addEventListener('click', function (e) {
    var c = e.target.closest('.wk-cell');
    if (!c) return;
    sel = +c.getAttribute('data-day');
    apply();
    drawDay();
  });
  $('wkMonth').querySelector('input').addEventListener('change', function () {
    if (this.value) this.form.submit();
  });

  window.addEventListener('pageshow', function (e) { if (e.persisted) drawDay(); });
  buildChips();
  buildGrid();
  drawDay();
  apply();
})();
