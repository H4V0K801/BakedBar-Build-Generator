/* BakedBar 420.69.40: About dialog, Privacy Policy link and Android back button.
   Kept in its own file so index.html needs no inline script (Content-Security-Policy: script-src 'self'). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var lastFocus = null;
  function openAbout() {
    var d = $('aboutDlg'); if (!d) return;
    lastFocus = document.activeElement;
    d.hidden = false; document.body.classList.add('guide-open');
    var b = d.querySelector('.guide-body'); if (b) b.scrollTop = 0;
    var c = d.querySelector('.guide-close'); if (c) c.focus({ preventScroll: true });
  }
  function closeAbout() {
    var d = $('aboutDlg'); if (!d || d.hidden) return false;
    d.hidden = true;
    var g = $('guide'); if (!g || g.hidden) document.body.classList.remove('guide-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    return true;
  }
  function openPrivacy() { window.location.href = 'privacy.html'; }
  document.addEventListener('DOMContentLoaded', function () {
    if ($('aboutBtn')) $('aboutBtn').addEventListener('click', openAbout);
    if ($('privacyBtn')) $('privacyBtn').addEventListener('click', openPrivacy);
    if ($('aboutPrivacy')) $('aboutPrivacy').addEventListener('click', openPrivacy);
    var d = $('aboutDlg');
    if (d) d.addEventListener('click', function (e) {
      if (e.target === d || (e.target.closest && e.target.closest('.guide-close'))) closeAbout();
    });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAbout(); });

  // 420.69.49 (AMG): the footer (code note, About / Privacy / Tip Jar, version, disclaimer) can be hidden. Hidden, it
  // is one small "Show info" button, so About and the tips stay one tap away. The choice is remembered.
  var FOOTER_KEY = 'bakedbarFooterHidden';
  function setFooter(hidden, save) {
    var body = $('footerBody'), btn = $('footerToggle'), f = $('appFooter');
    if (!body || !btn) return;
    body.hidden = !!hidden;
    if (f) f.classList.toggle('collapsed', !!hidden);
    btn.setAttribute('aria-expanded', hidden ? 'false' : 'true');
    btn.textContent = hidden ? 'Show info (About, Privacy, Tips) ▾' : 'Hide info ▴';
    btn.title = hidden ? 'Show About, Privacy Policy, Tip Jar & Feedback and the version' : 'Hide this information';
    if (save) { try { localStorage.setItem(FOOTER_KEY, hidden ? '1' : '0'); } catch (e) { /* storage off */ } }
  }
  document.addEventListener('DOMContentLoaded', function () {
    var hidden = false;
    try { hidden = localStorage.getItem(FOOTER_KEY) === '1'; } catch (e) { /* storage off */ }
    setFooter(hidden, false);
    if ($('footerToggle')) $('footerToggle').addEventListener('click', function () { setFooter(!$('footerBody').hidden, true); });
  });

  // Android back button / predictive back: close an open dialog first, then go back a page, then leave the app.
  function anyDialogOpen() {
    var vis = function (el) { return el && !el.hidden; };
    return vis($('guide')) || vis($('cardFocus')) || !!document.querySelector('.el-dlg, .picker-back');
  }
  function wireBack() {
    var C = window.Capacitor;
    if (!C || typeof C.isNativePlatform !== 'function' || !C.isNativePlatform()) return;
    var App = C.Plugins && C.Plugins.App;
    if (!App || typeof App.addListener !== 'function') return;
    App.addListener('backButton', function (ev) {
      if (window.BakedBarTips && window.BakedBarTips.close()) return; // 420.69.48: the tip popup
      if (closeAbout()) return;
      if (anyDialogOpen()) {
        var picker = document.querySelector('.picker-back');
        if (picker) { picker.click(); if (!document.querySelector('.picker-back')) return; }
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        return;
      }
      if (ev && ev.canGoBack) window.history.back();
      else if (typeof App.minimizeApp === 'function') App.minimizeApp();
      else if (typeof App.exitApp === 'function') App.exitApp();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireBack); else wireBack();
  window.BakedBarAbout = { open: openAbout, close: closeAbout };
})();
