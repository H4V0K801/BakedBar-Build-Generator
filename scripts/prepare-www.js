#!/usr/bin/env node
/* Builds www/ (Capacitor webDir) from the decoded GWBGE 420.69.39 web app, copying ONLY runtime files
   and applying the BakedBar rebrand + Play fixes. The original source is read-only input. */
'use strict';
const fs = require('fs'), path = require('path');
const SRC = process.env.GWBGE_SRC || '/workspace/gwsb/gwbge-apk/src/assets/public';
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'www');
const OVL = path.join(ROOT, 'web-overlay');
const VERSION = '420.69.41';

const NOTICE = '© ArenaNet LLC. All rights reserved. NCSOFT, ArenaNet, Guild Wars, Guild Wars 2, GW2, Heart of Thorns, Path of Fire, End of Dragons, Secrets of the Obscure, Janthir Wilds, Visions of Eternity, and all associated logos, designs, and composite marks are trademarks or registered trademarks of NCSOFT Corporation. All other trademarks are the property of their respective owners.';
const DISCLAIMER = 'BakedBar is an unofficial, fan-made tool. It is not affiliated with, endorsed, sponsored, or approved by ArenaNet, LLC or NCSOFT Corporation.';
const CSP = "default-src 'self'; script-src 'self'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; media-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'self'; form-action 'none'";
const CSP_META = `<meta http-equiv="Content-Security-Policy" content="${CSP}">\n`;

// Runtime files traced from index.html (<script>/<link>), app.js (data/pools.js, ga-worker.js) and ga-worker.js (importScripts).
const FILES = ['index.html', 'styles.css', 'data/data.js', 'data/pools.js', 'codec.js', 'engine.js', 'tplzip.js', 'native.js', 'store.js', 'app.js', 'ga-worker.js'];
const APP_ICONS = ['favicon-32-dark.png', 'favicon-32-light.png', 'favicon-192-dark.png', 'favicon-192-light.png', 'apple-touch-icon-dark.png', 'apple-touch-icon.png'];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'data'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'icons'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'app-icons'), { recursive: true });
const rd = f => fs.readFileSync(path.join(SRC, f), 'utf8');
const wr = (f, s) => fs.writeFileSync(path.join(OUT, f), s);
const log = [];
function rep(file, s, from, to, count = 1) {
  const n = s.split(from).length - 1;
  if (n !== count) throw new Error(`${file}: expected ${count} x ${JSON.stringify(from).slice(0, 90)}, found ${n}`);
  log.push(`${file}: ${JSON.stringify(from).slice(0, 70)} -> ${JSON.stringify(to).slice(0, 70)} (x${n})`);
  return s.split(from).join(to);
}

// ---------- skill icons: only those referenced by data.js ----------
const dataJs = rd('data/data.js');
const iconRefs = new Set((dataJs.match(/icons\/[0-9A-Za-z_.-]+\.(?:jpg|png)/g) || []));
for (const ic of iconRefs) fs.copyFileSync(path.join(SRC, ic), path.join(OUT, ic));
for (const ic of APP_ICONS) fs.copyFileSync(path.join(SRC, 'app-icons', ic), path.join(OUT, 'app-icons', ic));

// ---------- index.html ----------
let h = rd('index.html');
h = rep('index.html', h, '<meta charset="utf-8">\n<title>GW Build Generator Engine</title>', '<meta charset="utf-8">\n' + CSP_META + '<title>BakedBar: Build Generator</title>');
h = rep('index.html', h, '<h1>GW Build Generator Engine</h1>\n      <p class="sub">Original builds', '<h1>BakedBar</h1>\n      <p class="tagline">Build Generator</p>\n      <p class="sub">Original builds');
h = rep('index.html', h, 'title="Download all builds as Guild Wars template files (one zip; unzip into Documents/Guild Wars/Templates/Skills)"', 'title="Download all builds as skill template files (one zip; unzip into the game\'s Templates\\Skills folder in Documents)"');
h = rep('index.html', h, 'This app builds a Guild Wars party for you', 'This app builds a party for you');
h = rep('index.html', h, 'saves the build as a Guild Wars template file (.txt)', 'saves the build as a skill template file (.txt)');
h = rep('index.html', h, 'into <b>Documents\\Guild Wars\\Templates\\Skills</b> on your computer', 'into the game\'s <b>Templates\\Skills</b> folder (inside its folder in <b>Documents</b>) on your computer');
h = rep('index.html', h, `<button type="button" onclick="window.open('privacy.html','_blank')">Privacy Policy</button>`, '<button type="button" id="aboutBtn">About</button>\n    <button type="button" id="privacyBtn">Privacy Policy</button>');
h = rep('index.html', h, '<span class="version">v420.69.39</span>', `<span class="version">v${VERSION}</span>`);
h = rep('index.html', h, `<p class="legal-notice">${NOTICE}</p>\n</footer>`, `<p class="unofficial">${DISCLAIMER}</p>\n  <p class="legal-notice">${NOTICE}</p>\n</footer>`);
h = rep('index.html', h, '<b>Privacy Policy</b> opens the privacy page (the app collects nothing and needs no account)', '<b>About</b> shows the app version, credits and legal notices, <b>Privacy Policy</b> opens the privacy page (the app collects nothing and needs no account)');
// accessibility: icon-only buttons get aria-labels
h = rep('index.html', h, '<button type="button" class="sec-fold" aria-expanded="true" title="Collapse this section">▾</button>', '<button type="button" class="sec-fold" aria-expanded="true" title="Collapse this section" aria-label="Collapse this section">▾</button>', 4);
h = rep('index.html', h, '<button type="button" id="zoomOut" title="Smaller text (Ctrl+-)">−</button>', '<button type="button" id="zoomOut" title="Smaller text (Ctrl+-)" aria-label="Smaller text">−</button>');
h = rep('index.html', h, '<button type="button" id="zoomIn" title="Larger text (Ctrl+=)">+</button>', '<button type="button" id="zoomIn" title="Larger text (Ctrl+=)" aria-label="Larger text">+</button>');
const ABOUT = `<div id="aboutDlg" class="guide about" role="dialog" aria-modal="true" aria-labelledby="aboutTitle" hidden>
  <div class="guide-panel about-panel">
    <div class="guide-head"><h2 id="aboutTitle">About BakedBar</h2><button type="button" class="guide-close" aria-label="Close About">✕ Close</button></div>
    <div class="guide-body">
      <p class="guide-lead"><b>BakedBar: Build Generator</b><br>Version ${VERSION}</p>
      <p>BakedBar generates complete party builds (one skill bar per player and hero, with attribute points, gear and a template code you can load in the game). It works fully offline, needs no account, and keeps everything on this device.</p>
      <section id="about-unofficial"><h3>Unofficial fan project</h3>
        <p class="unofficial">${DISCLAIMER}</p></section>
      <section id="about-legal"><h3>Trademarks</h3>
        <p class="legal-notice">${NOTICE}</p></section>
      <section id="about-credits"><h3>Credits</h3>
        <p>Skill data and some of the party bars were compiled with help from community resources:</p>
        <ul>
          <li>The official game wiki (wiki.guildwars.com): wiki-contributed text is available under the GNU Free Documentation License 1.3 or later; game content remains the property of its owners.</li>
          <li>PvXwiki (gwpvx.fandom.com): community build data, licensed CC BY-NC-SA 2.5.</li>
          <li>gw-memorial.net: skill reference pages.</li>
        </ul>
        <p>Skill icons, skill names and skill descriptions are game content and belong to their owners (see Trademarks above). The build generator, its rules and scoring are original work.</p></section>
      <section id="about-contact"><h3>Support and privacy</h3>
        <p>Questions or problems: <a href="mailto:alphametagamma420@gmail.com">alphametagamma420@gmail.com</a></p>
        <p><button type="button" id="aboutPrivacy">Privacy Policy</button></p></section>
    </div>
  </div>
</div>
`;
h = rep('index.html', h, '<div id="cardFocus" class="card-focus"', ABOUT + '<div id="cardFocus" class="card-focus"');
h = rep('index.html', h, '<script src="app.js"></script>', '<script src="app.js"></script>\n<script src="about.js"></script>');
wr('index.html', h);

// ---------- app.js (user-visible strings only; identifiers and logic unchanged) ----------
let a = rd('app.js');
a = rep('app.js', a, 'placeholder="Paste a Guild Wars template code"', 'placeholder="Paste a skill template code"');
a = rep('app.js', a, '// Save as Guild Wars template files (Documents/Guild Wars/Templates/Skills)', '// Save as skill template files (the game\'s Templates/Skills folder in Documents)');
a = rep('app.js', a, `const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'gwbge-favorites.json'; a.click();\n      setTimeout(() => URL.revokeObjectURL(a.href), 1000);`,
  `Promise.resolve(download('bakedbar-favorites.json', blob)).catch(saveFail);`);
a = rep('app.js', a, 'title="Download this build as a Guild Wars template file"', 'title="Download this build as a skill template file"');
a = rep('app.js', a, 'title="Download as a Guild Wars template file"', 'title="Download as a skill template file"');
a = rep('app.js', a, 'title="Download all builds as Guild Wars template files (one zip; unzip into Documents/Guild Wars/Templates/Skills)"', 'title="Download all builds as skill template files (one zip; unzip into the game\'s Templates\\\\Skills folder in Documents)"');
// accessibility: skill icons carry the skill name as alt text; star button gets an aria-label
a = rep('app.js', a, '<img src="${esc(s.i)}" alt="" loading="lazy" draggable="false">', '<img src="${esc(s.i)}" alt="${esc(s.n)}" loading="lazy" draggable="false">');
a = rep('app.js', a, '<img src="${esc(s.i)}" alt=""><div class="meta">', '<img src="${esc(s.i)}" alt="${esc(s.n)}"><div class="meta">');
a = rep('app.js', a, '<img src="${esc(x.skill.i)}" alt="" draggable="false">', '<img src="${esc(x.skill.i)}" alt="${esc(x.name)}" draggable="false">');
a = rep('app.js', a, 'data-fav="${i}" title="Favorite this build" aria-pressed=', 'data-fav="${i}" title="Favorite this build" aria-label="Favorite this build" aria-pressed=');
wr('app.js', a);

// ---------- engine.js: one user-visible string + comments ----------
let e = rd('engine.js');
e = rep('engine.js', e, "strengthWhy: 'Guild Wars allows only one stance at a time.'", "strengthWhy: 'Only one stance can be active at a time.'");
e = rep('engine.js', e, '/* GW party build engine.', '/* BakedBar party build engine.');
e = rep('engine.js', e, '// Weapon attributes: wiki.guildwars.com (', '// Weapon attributes: the official game wiki (');
e = rep('engine.js', e, '// Guild Wars forbids investing', '// The game forbids investing');
e = rep('engine.js', e, '// Effects as listed on wiki.guildwars.com/wiki/Insignia.', '// Effects as listed on the official game wiki (Insignia).');
e = e.replace(/\/workspace\/gwbge-audit\//g, 'audit/');
wr('engine.js', e);

// ---------- native.js: folder name shown in file managers / share sheet ----------
let n = rd('native.js');
n = rep('native.js', n, "const path = 'GW Builds/' + name;", "const path = 'BakedBar Builds/' + name;");
wr('native.js', n);

// ---------- store.js: comment only (localStorage keys stay; internal identifiers) ----------
let st = rd('store.js');
st = rep('store.js', st, '/* Favorites and History for GWBGE.', '/* Favorites and History for BakedBar.');
wr('store.js', st);

// ---------- codec.js / tplzip.js: comments + export zip name ----------
let c = rd('codec.js');
c = c.replace(/^\/\*[\s\S]*?\*\//, m => m.replace(/Guild Wars skill template codec/, 'Skill template codec').replace(/\(JS port of \/workspace\/gw_skills\/[^\s)]*\s*\n?\s*/, '(').replace(/https:\/\/guildwars\.fandom\.com\/wiki\/Skill_template_format\)?/, 'the community wiki article "Skill template format")'));
wr('codec.js', c);
let t = rd('tplzip.js');
t = rep('tplzip.js', t, '/* Guild Wars template files:', '/* Skill template files:');
t = rep('tplzip.js', t, "return 'GW Party Builds ' + d.getFullYear()", "return 'BakedBar Party Builds ' + d.getFullYear()");
wr('tplzip.js', t);

// ---------- styles.css: comments + safe-area / About additions ----------
let css = rd('styles.css');
css = rep('styles.css', css, '/* floating skill tooltip (dark, Guild Wars style) */', '/* floating skill tooltip (dark, in-game style) */');
css = rep('styles.css', css, '(Guild Wars inspired; colors of text unchanged)', '(fantasy-game inspired; colors of text unchanged)');
css = css.replace(/Source: \/workspace\/gwbge-audit\/mockups\//g, 'Source: audit mockups/');
css += `
/* ===== BakedBar 420.69.40: brand tagline, About dialog, unofficial line, Android 15/16 edge-to-edge ===== */
.tagline{margin:2px 0 0;color:var(--gold);font-size:13px;letter-spacing:1.5px;text-transform:uppercase;opacity:.85}
.unofficial{margin:10px 0 0;font-size:12px;line-height:1.45;color:#c4b896;max-width:52rem}
.about .guide-body .legal-notice{font-size:12px;margin:6px 0}
.about-panel{height:auto;max-height:min(92vh,1000px)}
#aboutPrivacy,.footer-links #aboutBtn{min-height:40px}
/* edge-to-edge (targetSdk 35+): content stays clear of the status bar, display cutout and gesture/nav bar */
body{padding-top:env(safe-area-inset-top,0px);padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px)}
.guide,.el-dlg,.picker-back{padding-top:calc(12px + env(safe-area-inset-top,0px));padding-bottom:calc(12px + env(safe-area-inset-bottom,0px));padding-left:calc(12px + env(safe-area-inset-left,0px));padding-right:calc(12px + env(safe-area-inset-right,0px))}
.card-focus{padding-top:calc(24px + env(safe-area-inset-top,0px))}
.go-row{padding-left:calc(16px + env(safe-area-inset-left,0px));padding-right:calc(16px + env(safe-area-inset-right,0px))}
`;
wr('styles.css', css);

// ---------- straight copies ----------
for (const f of ['data/data.js', 'data/pools.js', 'ga-worker.js']) fs.copyFileSync(path.join(SRC, f), path.join(OUT, f));

// ---------- overlay files ----------
fs.copyFileSync(path.join(OVL, 'about.js'), path.join(OUT, 'about.js'));
fs.copyFileSync(path.join(OVL, 'privacy-back.js'), path.join(OUT, 'privacy-back.js'));
const ptpl = fs.readFileSync(path.join(OVL, 'privacy.template.html'), 'utf8');
wr('privacy.html', ptpl.replace('{{ICON}}', '<link rel="icon" type="image/png" sizes="32x32" href="app-icons/favicon-32-dark.png">\n').replace('{{CSP}}', CSP_META).replace('{{BACK}}', '<a id="backToApp" class="back" href="index.html">← Back to BakedBar</a>\n').replace('{{SCRIPT}}', '<script src="privacy-back.js"></script>\n'));
const hosted = ptpl.replace('{{ICON}}', '').replace('{{CSP}}', '').replace('{{BACK}}', '').replace('{{SCRIPT}}', '');
fs.mkdirSync(path.join(ROOT, 'store-listing'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'store-listing', 'privacy-policy.html'), hosted);

console.log(log.join('\n'));
console.log(`www ready: ${iconRefs.size} skill icons`);
