#!/usr/bin/env node
/* BakedBar 420.69.41 changes, applied to www/ in place AFTER prepare-www.js (or to the shipped www/
   when the original GWBGE source isn't available). Every edit must match exactly once, or the script
   stops, so a changed source can't be patched silently. Running it twice is refused (marker check). */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'www');
const OVL = path.join(ROOT, 'web-overlay');
const FROM = '420.69.40', TO = '420.69.41';
const MARK = '/* BakedBar 420.69.41 patch */';

const rd = f => fs.readFileSync(path.join(OUT, f), 'utf8');
const wr = (f, s) => fs.writeFileSync(path.join(OUT, f), s);
const log = [];
function rep(file, s, from, to, count = 1) {
  const n = s.split(from).length - 1;
  if (n !== count) throw new Error(`${file}: expected ${count} x ${JSON.stringify(from).slice(0, 90)}, found ${n}`);
  log.push(`${file}: ${JSON.stringify(from).slice(0, 60)} (x${n})`);
  return s.split(from).join(to);
}

let css = rd('styles.css');
if (css.includes(MARK)) { console.log('www already patched for ' + TO + '; nothing to do.'); process.exit(0); }

// ---------- index.html ----------
let h = rd('index.html');
h = h.split(FROM).join(TO); // version in footer + About (prepare-www may already write TO)
// Footer: the mailto "Support" link becomes a button that opens the tip jar & feedback section.
h = rep('index.html', h, '<a href="mailto:alphametagamma420@gmail.com">Support</a>', '<button type="button" id="supportBtn">Tip Jar &amp; Feedback</button>');
h = rep('index.html', h, '<b>Support</b> starts an email to the developer', '<b>Tip Jar &amp; Feedback</b> lets you leave an optional tip through Google Play, or send feedback (bugs, feature requests, and suggestions) by email');
// About: new "Support BakedBar" section above "Support and privacy".
h = rep('index.html', h, '<section id="about-contact"><h3>Support and privacy</h3>', `<section id="about-support"><h3>Support BakedBar</h3>
        <p>BakedBar is free, with nothing locked. If it's useful to you, you can buy me a gas-station snack, or give feedback for bugs, feature requests, and suggestions.</p>
        <div id="tipRow" class="tip-row" hidden></div>
        <p id="tipMsg" class="tip-msg" role="status" aria-live="polite"></p>
        <p><a id="feedbackLink" class="tip-feedback" href="mailto:alphametagamma420@gmail.com">Give feedback</a></p>
        <p class="tip-small">Tips are handled by Google Play and don't unlock anything. Thank you!</p></section>
      <section id="about-contact"><h3>Support and privacy</h3>`);
h = rep('index.html', h, '<script src="about.js"></script>', '<script src="about.js"></script>\n<script src="tipjar.js"></script>');
// Leftovers from the Windows build.
h = rep('index.html', h, 'On a wide screen or in the Windows app, the setup list', 'On a wide screen, such as a tablet or an unfolded phone, the setup list');
h = rep('index.html', h, 'In the Windows app, Ctrl+= makes the text larger', 'With a keyboard attached, Ctrl+= makes the text larger');
h = rep('index.html', h, ' On the Windows app, Save asks where to put the file (Downloads by default).', '');
wr('index.html', h);

// ---------- app.js ----------
let a = rd('app.js');
a = rep('app.js', a, 'Favorites stay here in the app, the Windows EXE, and the Android app.', 'Favorites stay until you remove them. Use <b>Export Favorites</b> to back them up or move them to another phone.');
// On a phone the results sit below the whole setup list, so bring them into view after Generate.
a = rep('app.js', a, '    render();\n    setGaProgress(false);\n  }\n  function ensureGaWorker() {',
  `    render();
    setGaProgress(false);
    // [v${TO}] phones: results are below the setup list, so scroll to them if they're off-screen.
    try {
      const tabs = document.querySelector('.tabs');
      if (tabs && tabs.getBoundingClientRect().top > window.innerHeight * 0.6) {
        const smooth = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        tabs.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
      }
    } catch (e) { /* layout without tabs: nothing to do */ }
  }
  function ensureGaWorker() {`);
wr('app.js', a);

// ---------- styles.css ----------
css += `
${MARK}
/* "Met" badge and the have-count ran together in the narrow Damage Mix boxes ("Met4") */
.mix-item .stat .have{display:inline-block;margin-left:6px;min-width:0}
/* tip jar & feedback (About dialog) */
.tip-row{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 4px}
.tip-btn{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:130px;min-height:52px;padding:8px 10px;flex:1 1 130px}
.tip-icon{display:block;width:96px;height:54px;margin-bottom:4px}
.tip-icon svg{width:100%;height:100%;display:block}
.tip-btn .tip-name{font-weight:700}
.tip-btn .tip-price{font-size:12px;opacity:.85}
.tip-msg{min-height:1.4em;margin:6px 0}
.tip-msg.ok{color:#8cc07a}
.tip-msg.err{color:#d77a62}
.tip-feedback{color:inherit;font-weight:700;display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border:1px solid var(--line, #6b5630);border-radius:6px;text-decoration:none}
.tip-small{font-size:12px;opacity:.8}
#supportBtn{min-height:40px}
`;
wr('styles.css', css);

// ---------- overlay files ----------
fs.copyFileSync(path.join(OVL, 'tipjar.js'), path.join(OUT, 'tipjar.js'));
// privacy.html (in-app) and the hostable copy, rebuilt from the updated template the same way prepare-www does.
const CSP = (rd('index.html').match(/<meta http-equiv="Content-Security-Policy" content="[^"]*">\n/) || [''])[0];
const ptpl = fs.readFileSync(path.join(OVL, 'privacy.template.html'), 'utf8');
wr('privacy.html', ptpl.replace('{{ICON}}', '<link rel="icon" type="image/png" sizes="32x32" href="app-icons/favicon-32-dark.png">\n').replace('{{CSP}}', CSP).replace('{{BACK}}', '<a id="backToApp" class="back" href="index.html">← Back to BakedBar</a>\n').replace('{{SCRIPT}}', '<script src="privacy-back.js"></script>\n'));
fs.mkdirSync(path.join(ROOT, 'store-listing'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'store-listing', 'privacy-policy.html'), ptpl.replace('{{ICON}}', '').replace('{{CSP}}', '').replace('{{BACK}}', '').replace('{{SCRIPT}}', ''));

console.log(log.join('\n'));
console.log('www patched to ' + TO);
