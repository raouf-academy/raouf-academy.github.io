
(function () {
  var root = document.documentElement;
  var KEY = 'aca-theme';

  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function system() {
    try { return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
    catch (e) { return 'light'; }
  }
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

  paint(root.getAttribute('data-theme') || read() || system());

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-theme-toggle]') : null;
    if (!btn) return;
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    paint(next);
    save(next);
  });

  try {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (ev) {
      if (!read()) paint(ev.matches ? 'dark' : 'light');
    });
  } catch (e) {}
})();
