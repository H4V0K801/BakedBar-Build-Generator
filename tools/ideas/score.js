#!/usr/bin/env node
/* BakedBar build-idea library: engine test. See tools/ideas/SPEC.md.
   Usage: node score.js [--all] [--out report.json] <file.json> [more files...]
   For every idea, the real generator builds a bar around it: the idea's primary, a secondary from "with", the role,
   the core (plus that secondary's "extra" skills) as must-have skills, and the main line as the preferred line.
   It tests the first secondary in "with" plus one more (two picks for "any"); --all tests every listed secondary.
   A test passes when: the professions are kept, every core skill is on the bar, the rule check has 0 errors,
   the bar scores 7.0 or more, and the bar shares no 5 skills with a community or pre-made bar.
   An idea passes when all its tests pass. Exit code 1 when any idea fails. */
'use strict';
const fs = require('fs'), path = require('path');
const C = require('./common');
const { PROFS, by, POOLS, commShare, withList } = C;
const E = require(path.join(C.W, 'engine.js'));
E.init(global.GW_SKILLS); E.setPools(POOLS);

const args = process.argv.slice(2);
const all = args.includes('--all');
const oi = args.indexOf('--out'), outFile = oi >= 0 ? args[oi + 1] : null;
const files = args.filter((a, i) => !a.startsWith('--') && !(oi >= 0 && i === oi + 1));
if (!files.length) { console.log('usage: node score.js [--all] [--out report.json] <file.json> [...]'); process.exit(2); }
const { ideas } = C.readIdeaFiles(files);
const MIN_SCORE = 7.0;
const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
const settings = () => ({ secMod: true, heroLimits: false, pets: false, insignias: 'classic', minimums: { healers: 0, protectors: 0, condRemoval: 0, res: 0, minionMasters: 0 }, pools: { random: true }, avoidBars: [] });

function testOne(x, sec) {
  const core = x.core.filter(n => by.has(n));
  const extra = ((x.extra || {})[sec] || []).filter(n => by.has(n));
  const elite = core.find(n => by.get(n).e) || null;
  // The app's own slot builder for ideas, when this engine has one, so the test matches the app exactly.
  const slot = typeof E.ideaSlot === 'function' ? E.ideaSlot(x, sec) : { primary: x.p, secondary: sec, preferred: x.line || null, prefSource: 'idea', locked: [], buildLocked: false, allowPveOnly: false, profLocked: true, profSource: 'user', requestedRole: x.role, roleSource: 'user', mustSkills: core.concat(extra), forcedBar: [], mustElite: elite };
  const seed = hash(x.id + '|' + sec) % 1000000007;
  let r;
  try { r = E.generateParty([slot], settings(), seed); } catch (e) { return { sec, pass: false, why: ['engine error: ' + e.message] }; }
  const m = r.members[0], names = m.bar.map(s => s.n);
  const missing = core.filter(n => !names.includes(n)), extraMissing = extra.filter(n => !names.includes(n));
  const rules = (m.legality || []).slice(), sh = commShare(names);
  const why = [];
  if (m.primary !== x.p || m.secondary !== sec) why.push('professions changed to ' + m.primary + '/' + m.secondary);
  if (missing.length) why.push('core skills dropped: ' + missing.join(', '));
  if (rules.length) why.push('rule check: ' + rules.join(' | '));
  if (!(m.score >= MIN_SCORE)) why.push('score ' + m.score + ' (needs ' + MIN_SCORE + ')');
  if (sh.n >= 5) why.push('shares ' + sh.n + ' skills with community bar ' + sh.id);
  return { sec, pass: !why.length, score: m.score, role: m.role, roleMatches: m.role === x.role, mainLine: (m.attrs && m.attrs[0] && m.attrs[0][0]) || null, bar: names, attrs: m.attrs, extraMissing, communityShare: sh.n, why };
}

const t0 = Date.now(), rows = [];
for (const x of ideas) {
  if (!x || !x.id || !Array.isArray(x.core) || !PROFS.includes(x.p)) { rows.push({ id: x && x.id, pass: false, tests: [], why: ['not a valid idea (run validate.js first)'] }); continue; }
  const listed = withList(x);
  let secs;
  if (all) secs = listed;
  else {
    const anyW = x.with && x.with.includes('any');
    const pool = anyW ? listed : listed.slice(1);
    const pick = pool.slice().sort((a, b) => hash(x.id + a) - hash(x.id + b));
    secs = anyW ? pick.slice(0, 2) : [listed[0]].concat(pick.slice(0, 1)).filter(Boolean);
  }
  const tests = secs.map(s => testOne(x, s));
  rows.push({ id: x.id, p: x.p, role: x.role, pass: tests.length > 0 && tests.every(t => t.pass), tests });
}
const pass = rows.filter(r => r.pass).length, testsAll = rows.flatMap(r => r.tests || []);
const reasons = {}; for (const t of testsAll) for (const w of t.why || []) { const k = w.replace(/:.*$/, '').replace(/[0-9.]+/g, 'N'); reasons[k] = (reasons[k] || 0) + 1; }
const summary = { ideas: rows.length, passed: pass, failed: rows.length - pass, tests: testsAll.length, testsPassed: testsAll.filter(t => t.pass).length, meanScore: +(testsAll.reduce((a, t) => a + (t.score || 0), 0) / Math.max(1, testsAll.length)).toFixed(2), roleMatches: testsAll.filter(t => t.roleMatches).length + ' of ' + testsAll.length, mainLineKept: testsAll.filter(t => { const r = rows.find(q => q.tests && q.tests.includes(t)); const x = r && ideas.find(i => i.id === r.id); return x && t.mainLine === x.line; }).length + ' of ' + testsAll.length, extraSkillsKept: testsAll.filter(t => t.extraMissing && !t.extraMissing.length).length + ' of ' + testsAll.length, failReasons: reasons, seconds: Math.round((Date.now() - t0) / 1000) };
if (outFile) fs.writeFileSync(outFile, JSON.stringify({ summary, rows }, null, 1));
console.log(JSON.stringify(summary, null, 1));
for (const r of rows) if (!r.pass) for (const t of r.tests.length ? r.tests : [{ sec: '-', why: r.why }]) if (!t.pass) console.log('FAIL ' + r.id + ' (' + (r.p || '?') + '/' + t.sec + '): ' + t.why.join('; ') + (t.bar ? '\n     bar: ' + t.bar.join(', ') : ''));
process.exit(pass === rows.length ? 0 : 1);
