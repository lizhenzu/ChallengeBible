// 기도 입력 · 암송 입력 달력: 상태 칩을 누르면 다른 상태 칸을 흐리게, 달을 고르면 바로 이동.
(function () {
  var root = document.querySelector('.slc');
  if (!root) return;
  var chips = Array.prototype.slice.call(root.querySelectorAll('.slc-chips button'));
  var cells = Array.prototype.slice.call(root.querySelectorAll('.slc-cell'));
  chips.forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-f');
      chips.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      cells.forEach(function (c) { c.classList.toggle('dim', !!v && !c.classList.contains(v)); });
    });
  });
  var month = root.querySelector('#slMonth input');
  if (month) month.addEventListener('change', function () { if (month.value) month.form.submit(); });
  // 날짜를 눌러 들어오면 고른 내용이 보이게
  var day = document.getElementById('slDay');
  if (day && /[?&]no=/.test(location.search)) day.scrollIntoView({ block: 'nearest' });
})();
