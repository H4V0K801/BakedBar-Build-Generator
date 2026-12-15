/* BakedBar 420.69.42: "Support BakedBar" section of the About dialog, and (420.69.48) the tip popup at app start.
   Optional tips go through Google Play Billing (native TipJar plugin, see TipJarPlugin.java); they unlock nothing.
   Feedback opens an email with the app version filled in. No network calls from the web side. */
(function () {
  'use strict';
  var VERSION = '420.69.50';
  var EMAIL = 'alphametagamma420@gmail.com';
  // Gas-station tips, in the order shown. The title comes from Google Play when it has one.
  var TIPS = [
    { id: 'tip_small', label: 'Soda', icon: 'soda' },
    { id: 'tip_medium', label: 'Soda + Hotdog', icon: 'sodaHotdog' },
    { id: 'tip_large', label: 'Soda + Hotdog + Chips', icon: 'sodaHotdogChips' }
  ];
  // "Custom" reuses the soda tip with multi-quantity turned on in Play Console,
  // so Google Play's checkout lets the person pick how many sodas.
  var CUSTOM = { id: 'tip_small', label: 'Custom', note: 'pick how many sodas at checkout', icon: 'custom' };
  // Original drawings made for BakedBar (inline SVG, no external files; CSP allows no remote images).
  // Parts: a soda cup (36 x 63), a hotdog (60 x 26), a bag of chips (38 x 52) and a plus badge (24 x 24).
  var CUP = ' <path d="M22 0 L27 1.5 L23.5 14 L21 13.4 Z" fill="#f2f2f2" stroke="#1a1a1a" stroke-width="1.2"/> <path d="M22.6 2 L25.4 2.8 M21.6 6 L24.6 6.8 M20.6 10 L23.4 10.8" stroke="#e0463c" stroke-width="1.6"/> <path d="M3 14 Q18 6 33 14 L34 18 L2 18 Z" fill="#f4f4f4" stroke="#1a1a1a" stroke-width="1.4" stroke-linejoin="round"/> <rect x="0.5" y="17" width="35" height="4.2" rx="2" fill="#dcdcdc" stroke="#1a1a1a" stroke-width="1.4"/> <path d="M2.5 21.2 L33.5 21.2 L29.5 61 Q18 63.5 6.5 61 Z" fill="#e0463c" stroke="#1a1a1a" stroke-width="1.4" stroke-linejoin="round"/> <path d="M3.4 31 Q11 27 18 32 T32.6 31 L31.6 41 Q25 37 18 42 T4.4 41 Z" fill="#fff6e6"/> <path d="M8 25 L9.5 57" stroke="#ffffff" stroke-opacity=".35" stroke-width="2.4" stroke-linecap="round"/> ';
  var DOG = ' <path d="M6 14 Q5 2 16 3 L44 3 Q55 2 54 14 Z" fill="#d99c52" stroke="#1a1a1a" stroke-width="1.4" stroke-linejoin="round"/> <rect x="0" y="6" width="60" height="11" rx="5.5" fill="#b8452c" stroke="#1a1a1a" stroke-width="1.4"/> <path d="M5 13 Q4 26 16 25 L46 25 Q57 26 56 13 Z" fill="#e8b46a" stroke="#1a1a1a" stroke-width="1.4" stroke-linejoin="round"/> <path d="M10 21 Q30 24 50 21" stroke="#c98a3e" stroke-width="1.4" fill="none" stroke-linecap="round"/> <path d="M7 9 Q10 4 13 9 T19 9 T25 9 T31 9 T37 9 T43 9 T49 9 T54 9" fill="none" stroke="#ffd23a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/> <path d="M4 9.5 Q6 8 8 9.5" stroke="#ffffff" stroke-opacity=".35" stroke-width="1.4" fill="none" stroke-linecap="round"/> ';
  var CHIPS = ' <path d="M2 4 L36 4 Q33 26 36 48 L2 48 Q5 26 2 4 Z" fill="#2f7fd6" stroke="#1a1a1a" stroke-width="1.4" stroke-linejoin="round"/> <path d="M2 4 L36 4 L36 0.5 L2 0.5 Z M2 48 L36 48 L36 51.5 L2 51.5 Z" fill="#1f5ea6" stroke="#1a1a1a" stroke-width="1.2" stroke-linejoin="round"/> <path d="M5 0.5 V4 M9 0.5 V4 M13 0.5 V4 M17 0.5 V4 M21 0.5 V4 M25 0.5 V4 M29 0.5 V4 M33 0.5 V4 M5 48 V51.5 M9 48 V51.5 M13 48 V51.5 M17 48 V51.5 M21 48 V51.5 M25 48 V51.5 M29 48 V51.5 M33 48 V51.5" stroke="#173f70" stroke-width=".9"/> <ellipse cx="19" cy="17" rx="12" ry="5" fill="#ffd23a" stroke="#1a1a1a" stroke-width="1"/> <path d="M19 30 Q27 26 30 33 Q30 41 21 42 Q12 42 10 36 Q11 29 19 30 Z" fill="#f2c25a" stroke="#1a1a1a" stroke-width="1.2"/> <circle cx="16" cy="35" r="1" fill="#c98a3e"/><circle cx="22" cy="33" r="1" fill="#c98a3e"/><circle cx="24" cy="38" r="1" fill="#c98a3e"/> <path d="M6 10 Q8 26 6 44" stroke="#ffffff" stroke-opacity=".3" stroke-width="2.2" fill="none" stroke-linecap="round"/> ';
  var PLUS = '<circle cx="12" cy="12" r="12" fill="#d8b25a" stroke="#1a1a1a" stroke-width="1.4"/><path d="M12 6v12M6 12h12" stroke="#1a1a1a" stroke-width="3" stroke-linecap="round"/>';
  function art(viewBox, parts) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + viewBox + '" aria-hidden="true">' +
      parts.map(function (p) { return '<g transform="' + p[0] + '">' + p[1] + '</g>'; }).join('') + '</svg>';
  }
  // The About page's wide icons.
  var ICONS = {
    soda: art('0 0 128 72', [['translate(46 5) scale(1)', CUP]]),
    sodaHotdog: art('0 0 128 72', [['translate(26 4) scale(1)', CUP], ['translate(54 40) scale(1)', DOG]]),
    sodaHotdogChips: art('0 0 128 72', [['translate(10 12) scale(1)', CHIPS], ['translate(46 3) scale(1)', CUP], ['translate(62 41) scale(1)', DOG]]),
    custom: art('0 0 128 72', [['translate(46 5) scale(1)', CUP], ['translate(88 30)', PLUS]])
  };
  // 420.69.48: the startup popup's tiles, laid out like the developer's sketch (hotdog in front of the cup, chips
  // behind, the plus on the cup's side).
  var TILE_ICONS = {
    soda: art('0 0 84 70', [['translate(24 3)', CUP]]),
    sodaHotdog: art('0 0 84 70', [['translate(24 0)', CUP], ['translate(12 41)', DOG]]),
    sodaHotdogChips: art('0 0 84 70', [['translate(44 9) scale(.8)', CHIPS], ['translate(14 0)', CUP], ['translate(14 42)', DOG]]),
    custom: art('0 0 84 70', [['translate(22 3)', CUP], ['translate(48 36) scale(1.15)', PLUS]])
  };

  var $ = function (id) { return document.getElementById(id); };
  function plugin() {
    var C = window.Capacitor;
    if (!C || typeof C.isNativePlatform !== 'function' || !C.isNativePlatform()) return null;
    return (C.Plugins && C.Plugins.TipJar) || null;
  }
  // Status line: the About section's, and the popup's while it is open.
  function say(text, kind) {
    ['tipMsg', 'tipPopMsg'].forEach(function (id) {
      var m = $(id); if (!m) return;
      m.textContent = text || '';
      m.className = 'tip-msg' + (kind ? ' ' + kind : '');
    });
  }
  function deviceLine() {
    var ua = navigator.userAgent || '';
    var m = ua.match(/Android [^;)]+(;[^;)]*)?/);
    if (m) return m[0].replace(/;\s*wv$/, '').trim();
    var mac = ua.match(/Mac OS X [\d_.]+/); // the Mac app
    if (mac && /Electron\//.test(ua)) return mac[0].replace(/_/g, '.') + ' (BakedBar for Mac)';
    var w = ua.match(/Windows NT [\d.]+/); // 420.69.48: the Windows app
    if (w) return w[0] + (/Electron\//.test(ua) ? ' (BakedBar for Windows)' : '');
    return 'not Android';
  }
  function feedbackHref() {
    var subject = 'BakedBar feedback (v' + VERSION + ')';
    var body = 'Type (bug, feature request or suggestion):\n\n' +
      'Details (for a bug, what you did and what happened):\n\n\n' +
      '---\nApp version: ' + VERSION + '\nDevice: ' + deviceLine() + '\n';
    return 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }

  // Google Play's product details, asked once and shared by the About section and the popup.
  var productsAsk = null;
  function products() {
    var P = plugin();
    if (!P) return Promise.reject(new Error('no Google Play'));
    if (!productsAsk) {
      productsAsk = P.getProducts({ ids: TIPS.map(function (t) { return t.id; }) }).then(function (res) {
        var byId = {};
        ((res && res.products) || []).forEach(function (p) { byId[p.id] = p; });
        return byId;
      }).catch(function (e) { productsAsk = null; throw e; }); // try again next time
    }
    return productsAsk;
  }

  var loaded = false, busy = false;
  function button(text, sub, id, icon) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'tip-btn'; b.dataset.tip = id;
    if (ICONS[icon]) { var ic = document.createElement('span'); ic.className = 'tip-icon'; ic.innerHTML = ICONS[icon]; b.appendChild(ic); }
    var t = document.createElement('span'); t.className = 'tip-name'; t.textContent = text; b.appendChild(t);
    var s = document.createElement('span'); s.className = 'tip-price'; s.textContent = sub; b.appendChild(s);
    return b;
  }
  // Google Play titles come back as "Soda (BakedBar: Build Generator)" on some versions; keep the part before " (".
  function playTitle(p, fallback) {
    var t = p && p.title ? String(p.title).replace(/\s*\([^)]*\)\s*$/, '').trim() : '';
    return t || fallback;
  }
  function loadTips() {
    var row = $('tipRow'); if (!row || busy) return;
    if (!plugin()) { row.hidden = true; say('Tips are available in the Android app from Google Play.'); return; }
    if (loaded) return;
    busy = true; say('Loading tips…');
    products().then(function (byId) {
      busy = false;
      row.textContent = '';
      TIPS.forEach(function (t) { if (byId[t.id]) row.appendChild(button(playTitle(byId[t.id], t.label), byId[t.id].price, t.id, t.icon)); });
      if (byId[CUSTOM.id]) row.appendChild(button(CUSTOM.label, CUSTOM.note, CUSTOM.id, CUSTOM.icon));
      if (!row.children.length) { say('Tips aren’t available right now. Thanks for thinking of it!'); return; }
      loaded = true; row.hidden = false; say('');
    }).catch(function () {
      busy = false;
      say('Couldn’t reach Google Play. Check that you’re signed in to the Play Store, then reopen this page.');
    });
  }
  function onTipClick(e) {
    var b = e.target.closest && e.target.closest('.tip-btn'); if (!b) return;
    var P = plugin(); if (!P) return;
    say('Opening Google Play…');
    P.tip({ id: b.dataset.tip }).then(function () { say(''); }).catch(function () {
      say('Couldn’t open Google Play. Please try again in a moment.', 'err');
    });
  }
  function onResult(r) {
    var st = r && r.status;
    if (st === 'thanks') say('Thank you so much! Your tip really helps keep BakedBar going.', 'ok');
    else if (st === 'pending') say('Your tip is pending. Google Play will finish it once the payment clears. Thank you!', 'ok');
    else if (st === 'cancelled') say('');
    else say('The tip didn’t go through, and you weren’t charged. You can try again.', 'err');
  }

  // 420.69.48: the tip popup. It opens at every app start, in the Android app, once Google Play has sent the tip
  // prices, until someone ticks "Don't ask again." and closes it. Closing it any way (the X, a tap outside, the back
  // button) with the box ticked keeps it closed for good; the Tip Jar & Feedback button still opens the tips in About.
  var NEVER_KEY = 'bakedbarTipPopupNever';
  function neverAsk() { try { return localStorage.getItem(NEVER_KEY) === '1'; } catch (e) { return false; } }
  function tile(label, price, id, icon, custom) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'tip-btn tip-tile' + (custom ? ' custom' : ''); b.dataset.tip = id;
    b.setAttribute('aria-label', custom ? label + ': ' + CUSTOM.note : label + ', ' + price);
    var ic = document.createElement('span'); ic.className = 'tip-tile-icon'; ic.innerHTML = TILE_ICONS[icon] || ''; b.appendChild(ic);
    var t = document.createElement('span'); t.className = custom ? 'tip-tile-name' : 'tip-tile-price'; t.textContent = custom ? label : price; b.appendChild(t);
    return b;
  }
  var lastFocus = null;
  function popupOpen() { var d = $('tipPop'); return !!(d && !d.hidden); }
  function otherDialogOpen() {
    var vis = function (id) { var el = $(id); return !!(el && !el.hidden); };
    return vis('guide') || vis('aboutDlg') || vis('cardFocus') || !!document.querySelector('.el-dlg, .picker-back');
  }
  function openPopup() {
    var d = $('tipPop'); if (!d) return;
    lastFocus = document.activeElement;
    d.hidden = false; document.body.classList.add('guide-open');
    var c = d.querySelector('.tip-pop-close'); if (c) c.focus({ preventScroll: true });
  }
  function closePopup() {
    var d = $('tipPop'); if (!d || d.hidden) return false;
    var never = $('tipPopNever');
    if (never && never.checked) { try { localStorage.setItem(NEVER_KEY, '1'); } catch (e) { /* storage off: asks again next start */ } }
    d.hidden = true;
    if (!otherDialogOpen()) document.body.classList.remove('guide-open');
    var m = $('tipPopMsg'); if (m) { m.textContent = ''; m.className = 'tip-msg'; }
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    return true;
  }
  function startupPopup() {
    if (neverAsk() || !plugin() || !$('tipPop')) return;
    products().then(function (byId) {
      var grid = $('tipPopGrid'); if (!grid) return;
      grid.textContent = '';
      TIPS.forEach(function (t) { if (byId[t.id]) grid.appendChild(tile(playTitle(byId[t.id], t.label), byId[t.id].price, t.id, t.icon)); });
      if (byId[CUSTOM.id]) grid.appendChild(tile(CUSTOM.label, '', CUSTOM.id, CUSTOM.icon, true));
      if (!grid.children.length) return; // no prices from Google Play: ask next start instead of showing an empty popup
      var tries = 0;
      (function show() { // wait for a dialog that is already open (the guide) to close, up to a minute
        if (otherDialogOpen() && tries++ < 60) { setTimeout(show, 1000); return; }
        if (!otherDialogOpen()) openPopup();
      })();
    }).catch(function () { /* offline or not signed in to Play: ask next start */ });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var fb = $('feedbackLink');
    if (fb) fb.addEventListener('click', function () { fb.href = feedbackHref(); });
    if (fb) fb.href = feedbackHref();
    var pfb = $('tipPopFeedback');
    if (pfb) { pfb.href = feedbackHref(); pfb.addEventListener('click', function () { pfb.href = feedbackHref(); }); }
    var row = $('tipRow'); if (row) row.addEventListener('click', onTipClick);
    var grid = $('tipPopGrid'); if (grid) grid.addEventListener('click', onTipClick);
    var pop = $('tipPop');
    if (pop) pop.addEventListener('click', function (e) {
      if (e.target === pop || (e.target.closest && e.target.closest('.tip-pop-close'))) closePopup();
    });
    var P = plugin();
    if (P && typeof P.addListener === 'function') P.addListener('tipResult', onResult);
    // Footer button opens About scrolled to this section.
    var sb = $('supportBtn');
    if (sb) sb.addEventListener('click', function () {
      if (window.BakedBarAbout) window.BakedBarAbout.open();
      var sec = $('about-support'); if (sec) sec.scrollIntoView({ block: 'start' });
      loadTips();
    });
    var ab = $('aboutBtn'); if (ab) ab.addEventListener('click', loadTips);
    setTimeout(startupPopup, 600); // let the app draw first
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && popupOpen()) { closePopup(); e.stopImmediatePropagation(); } }, true);
  window.BakedBarTips = { open: startupPopup, close: closePopup, isOpen: popupOpen };
})();
