/* 음성 만들기 수정: 한글 이름을 넣으면 입력이 멈춘 1초 뒤 dbo.Voice 에서 찾아 보여 주고, 고르면 Voice ID 칸에 VoiceCode 를 넣는다 */
(function () {
  var box = document.getElementById('vp'); if (!box) return;
  var q = document.getElementById('vq'), st = document.getElementById('vp-st'), list = document.getElementById('vp-list'),
      vid = document.getElementById('vid'), now = document.getElementById('vp-now'), url = box.dataset.url, timer = 0, seq = 0;
  var GENDER = { male: '남', female: '여' }, AGE = { child: '어린이', teenager: '청소년', young_adult: '청년', middle_age: '중년', elder: '어르신' };

  function say(m) { st.textContent = m || ''; st.hidden = !m; }
  function clear() { list.textContent = ''; list.hidden = true; }
  function pick(it) {
    vid.value = it.code;
    now.textContent = '고른 목소리: ' + it.kor + ' · ' + it.code; now.hidden = false;
    clear(); say(''); q.value = it.kor;
  }
  function show(items) {
    clear();
    if (!items.length) { say('찾는 목소리가 없어요. 이름을 다시 확인해 주세요.'); return; }
    say(items.length + '명 찾았어요 — 눌러서 고르세요');
    items.forEach(function (it) {
      var li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.className = 'vp-it'; b.setAttribute('role', 'option');
      var n = document.createElement('b'); n.textContent = it.kor;
      var m = document.createElement('small'); m.textContent = [it.eng, GENDER[it.gender] || it.gender, AGE[it.age] || it.age].filter(Boolean).join(' · ');
      b.appendChild(n); b.appendChild(m); b.addEventListener('click', function () { pick(it); });
      li.appendChild(b); list.appendChild(li);
    });
    list.hidden = false;
  }
  function run() {
    var t = q.value.trim(), my = ++seq;
    if (!t) { clear(); say(''); return; }
    say('찾는 중…');
    fetch(url + '&q=' + encodeURIComponent(t), { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { if (my !== seq) return; if (!d.ok) { clear(); say('목소리 목록을 불러오지 못했어요.'); } else show(d.items); })
      .catch(function () { if (my === seq) { clear(); say('목소리 목록을 불러오지 못했어요.'); } });
  }
  q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(run, 1000); });
  q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(timer); run(); } });
})();
