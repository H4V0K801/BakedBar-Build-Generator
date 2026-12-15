/* Privacy page: Back button (no inline script, CSP script-src 'self'). */
(function () {
  var b = document.getElementById('backToApp');
  if (!b) return;
  b.addEventListener('click', function (e) {
    e.preventDefault();
    if (window.history.length > 1) window.history.back(); else window.location.href = 'index.html';
  });
})();
