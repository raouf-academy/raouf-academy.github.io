
(function () {
  var root = document.documentElement;
  var KEY = 'aca-theme';

  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function paint(mode) {
    root.setAttribute('data-theme', mode);
    var dark = mode === 'dark';
    var btns = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', dark ? 'true' : 'false');
      btns[i].setAttribute('aria-label', dark ? 'بدّل للوضع الفاتح' : 'بدّل للوضع الداكن');
      btns[i].setAttribute('title', dark ? 'الوضع الفاتح' : 'الوضع الداكن');
    }
  }

  // First visit always opens light; a saved choice always wins.
  paint(read() === 'dark' ? 'dark' : 'light');

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-theme-toggle]') : null;
    if (!btn) return;
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    paint(next);
    save(next);
  });
})();
