#!/usr/bin/env node
/* BakedBar 420.69.42: new bar generator and scoring, applied to www/ AFTER patch-www.js.
   - www/engine.js     <- web-overlay/generator/engine.js (tag-based scoring, strength-weighted generation, styles, polish pass)
   - www/data/tags.js  <- web-overlay/generator/tags.js   (synergy tags for all 1,320 skills)
   - index.html loads data/tags.js; app.js skill tooltips show the skill's tip and strength
   Every text edit must match exactly once, or the script stops. Running it twice does nothing (marker check). */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'www');
const GEN = path.join(ROOT, 'web-overlay', 'generator');
const FROM = '420.69.41', TO = '420.69.42';
const MARK = '<script src="data/tags.js"></script>';
const rd = f => fs.readFileSync(path.join(OUT, f), 'utf8');
const wr = (f, s) => fs.writeFileSync(path.join(OUT, f), s);
function rep(file, s, from, to) {
  const n = s.split(from).length - 1;
  if (n !== 1) throw new Error(`${file}: expected 1 x ${JSON.stringify(from).slice(0, 90)}, found ${n}`);
  return s.split(from).join(to);
}
let h = rd('index.html');
if (h.includes(MARK)) { console.log('www already has the ' + TO + ' generator; nothing to do.'); process.exit(0); }
h = rep('index.html', h, '<script src="data/data.js"></script>', '<script src="data/data.js"></script>\n' + MARK);
h = h.split(FROM).join(TO);
let app = rd('app.js');
app = rep('app.js', app, "      ${roles(s) ? '<div class=\"tt-roles\">Roles: ' + esc(roles(s)) + '</div>' : ''}${i != null",
  "      ${s.tg && s.tg.use ? '<div class=\"tt-roles\">Tip: ' + esc(s.tg.use) + '</div>' : ''}\n" +
  "      ${s.tg ? '<div class=\"tt-roles\">Strength: ' + '\\u2605'.repeat(s.tg.pow) + '\\u2606'.repeat(5 - s.tg.pow) + '</div>' : ''}\n" +
  "      ${roles(s) ? '<div class=\"tt-roles\">Roles: ' + esc(roles(s)) + '</div>' : ''}${i != null");
// Every bar is built fresh: proven PvX and pre-made bars are no longer dropped in as members.
app = rep('app.js', app, "  const ALL_POOLS = { random: true, premade: true, pvx: true };", "  const ALL_POOLS = { random: true }; // 420.69.42: every bar is built fresh (no PvX / pre-made bars dropped in)");
// The skills on screen are passed along so the next Generate leans toward different ones.
app = rep('app.js', app, "    pools: ALL_POOLS,\n", "    pools: ALL_POOLS,\n    avoidSkills: (result && result.members && !result._stale) ? [...new Set(result.members.flatMap(m => (m && m.bar || []).map(s => s && s.n).filter(Boolean)))] : [],\n");
let tj = rd('tipjar.js'); tj = tj.split(FROM).join(TO);
fs.copyFileSync(path.join(GEN, 'engine.js'), path.join(OUT, 'engine.js'));
fs.copyFileSync(path.join(GEN, 'tags.js'), path.join(OUT, 'data', 'tags.js'));
wr('index.html', h); wr('app.js', app); wr('tipjar.js', tj);
console.log('www patched for ' + TO + ': engine.js, data/tags.js, index.html, app.js, tipjar.js');
