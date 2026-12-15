#!/usr/bin/env node
/* BakedBar 420.69.42: new bar generator and scoring, applied to www/ AFTER patch-www.js.
   - www/engine.js     <- web-overlay/generator/engine.js (tag-based scoring, strength-weighted generation, styles, polish pass)
   - www/data/tags.js  <- web-overlay/generator/tags.js   (synergy tags for all 1,320 skills)
   - www/data/ideas.js <- web-overlay/generator/ideas.js  (build-idea library, built by tools/ideas/build-data.js)
   - index.html loads data/tags.js and data/ideas.js; app.js skill tooltips show the skill's tip and strength
   - app.js and ga-worker.js hand the idea library to the engine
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
h = rep('index.html', h, '<script src="data/data.js"></script>', '<script src="data/data.js"></script>\n' + MARK + '\n<script src="data/ideas.js"></script>');
h = h.split(FROM).join(TO);
let app = rd('app.js');
app = rep('app.js', app, "      ${roles(s) ? '<div class=\"tt-roles\">Roles: ' + esc(roles(s)) + '</div>' : ''}${i != null",
  "      ${s.tg && s.tg.use ? '<div class=\"tt-roles\">Tip: ' + esc(s.tg.use) + '</div>' : ''}\n" +
  "      ${s.tg ? '<div class=\"tt-roles\">Strength: ' + '\\u2605'.repeat(s.tg.pow) + '\\u2606'.repeat(5 - s.tg.pow) + '</div>' : ''}\n" +
  "      ${roles(s) ? '<div class=\"tt-roles\">Roles: ' + esc(roles(s)) + '</div>' : ''}${i != null");
// Every bar is built fresh: proven PvX and pre-made bars are no longer dropped in as members.
app = rep('app.js', app, "  const ALL_POOLS = { random: true, premade: true, pvx: true };", "  const ALL_POOLS = { random: true }; // 420.69.42: every bar is built fresh (no PvX / pre-made bars dropped in)");
// The skills on screen are passed along so the next Generate leans toward different ones.
app = rep('app.js', app, "    pools: ALL_POOLS,\n", "    pools: ALL_POOLS,\n    avoidSkills: (result && result.members && !result._stale) ? [...new Set(result.members.flatMap(m => (m && m.bar || []).map(s => s && s.n).filter(Boolean)))] : [],\n    avoidBars: rememberShownBars(),\n");
// Bars already shown (any skill order) are remembered on the device and never handed back.
app = rep('app.js', app, "  const num = (id, max) => Math.max(0, Math.min(max, Math.floor(+$(id).value) || 0));\n", "  // 420.69.42: every bar shown is remembered (as a skill set, so order doesn't matter) and passed to the generator,\n  // so a Generate or Re-roll never hands back a bar you've already seen. Kept on this device only, last 1,000 bars.\n  const SEEN_BARS_KEY = 'bakedbar.seenBars.v1';\n  let seenBars = (() => { try { const a = JSON.parse(localStorage.getItem(SEEN_BARS_KEY) || '[]'); return Array.isArray(a) ? a.filter(b => Array.isArray(b) && b.length >= 8).slice(-1000) : []; } catch (e) { return []; } })();\n  function rememberShownBars() {\n    if (result && result.members && !result._stale) {\n      const have = new Set(seenBars.map(b => b.slice().sort().join('|')));\n      for (const m of result.members) {\n        const names = ((m && m.bar) || []).map(s => s && s.n).filter(Boolean);\n        if (names.length < 8) continue;\n        const k = names.slice().sort().join('|');\n        if (!have.has(k)) { have.add(k); seenBars.push(names); }\n      }\n      if (seenBars.length > 1000) seenBars = seenBars.slice(-1000);\n      try { localStorage.setItem(SEEN_BARS_KEY, JSON.stringify(seenBars)); } catch (e) { /* storage blocked or full: still works for this session */ }\n    }\n    return seenBars.slice();\n  }\n  const num = (id, max) => Math.max(0, Math.min(max, Math.floor(+$(id).value) || 0));\n");
// A bar that fails the rule check never says it passes the quality checks.
app = rep('app.js', app, "${m.issues.length ? `<span class=\"issues\">Notes: ${esc(m.issues.join('; '))}</span>` : '<span class=\"ok\">Passes the quality checks</span>'}</div>", "${m.issues.length ? `<span class=\"issues\">Notes: ${esc(m.issues.join('; '))}</span>` : ((m.legality && m.legality.length) ? '' : '<span class=\"ok\">Passes the quality checks</span>')}</div>");
// The build-idea library goes to the engine on the page and in the generator worker.
app = rep('app.js', app, "  E.init(window.GW_SKILLS);\n", "  E.init(window.GW_SKILLS);\n  if (window.GW_IDEAS && E.setIdeas) { try { E.setIdeas(window.GW_IDEAS); } catch (e) { /* bad idea data: build without it */ } } // 420.69.42 build-idea library\n");
app = rep('app.js', app, "        w.postMessage({ type: 'init', skills: window.GW_SKILLS, pools: window.GW_POOLS || null });", "        w.postMessage({ type: 'init', skills: window.GW_SKILLS, pools: window.GW_POOLS || null, ideas: window.GW_IDEAS || null });");
let wk = rd('ga-worker.js');
wk = rep('ga-worker.js', wk, "        try { GWEngine.setPools(msg.pools); } catch (e) { /* ignore bad pools */ }\n      }\n", "        try { GWEngine.setPools(msg.pools); } catch (e) { /* ignore bad pools */ }\n      }\n      if (msg.ideas && GWEngine.setIdeas) {\n        try { GWEngine.setIdeas(msg.ideas); } catch (e) { /* ignore bad idea data */ } // 420.69.42 build-idea library\n      }\n");
let tj = rd('tipjar.js'); tj = tj.split(FROM).join(TO);
fs.copyFileSync(path.join(GEN, 'engine.js'), path.join(OUT, 'engine.js'));
fs.copyFileSync(path.join(GEN, 'tags.js'), path.join(OUT, 'data', 'tags.js'));
fs.copyFileSync(path.join(GEN, 'ideas.js'), path.join(OUT, 'data', 'ideas.js'));
wr('index.html', h); wr('app.js', app); wr('tipjar.js', tj); wr('ga-worker.js', wk);
console.log('www patched for ' + TO + ': engine.js, data/tags.js, data/ideas.js, index.html, app.js, ga-worker.js, tipjar.js');
