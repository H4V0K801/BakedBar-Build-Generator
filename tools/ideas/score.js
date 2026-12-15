#!/usr/bin/env node
/* BakedBar build-idea library: engine test. See tools/ideas/SPEC.md.
   Usage: node score.js [--all] [--seeds N] [--out report.json] <file.json> [more files...]
   For every idea, the real generator builds a bar around it: the idea's primary, a secondary from "with", the role,
   the core (plus that secondary's "extra" skills) as must-have skills, and the main line as the preferred line.
   Ranger pets are on when the core or that secondary's extra skills use pet skills (the app only builds those ideas
   with pets on), off otherwise.
   It tests the first secondary in "with" plus one more (two picks for "any"); --all tests every listed secondary.
   Each secondary is built with 2 seeds (from the idea id and secondary; --seeds N for 1 to 4), because one seed can
   pass an idea that builds a weak bar on another Generate in the app. A run passes when: the professions are kept,
   every core skill is on the bar, the rule check has 0 errors, the bar scores 7.0 or more on the first seed (6.5 or
   more on the others: the app's own drop line, under which the app throws the idea away and builds another bar), and
   the bar shares no 5 skills with a community or pre-made bar. A test (one secondary) passes when all its runs pass; an idea passes when
   all its tests pass. Exit code 1 when any idea fails. */
'use strict';
const fs = require('fs'), path = require('path');
const C = require('./common');
const { PROFS, by, POOLS, commShare, withList } = C;
const E = require(path.join(C.W, 'engine.js'));
E.init(global.GW_SKILLS); E.setPools(POOLS);

const args = process.argv.slice(2);
const all = args.includes('--all');
const oi = args.indexOf('--out'), outFile = oi >= 0 ? args[oi + 1] : null;
const si = args.indexOf('--seeds'), SEEDS = si >= 0 ? Math.max(1, Math.min(4, parseInt(args[si + 1], 10) || 2)) : 2;
const files = args.filter((a, i) => !a.startsWith('--') && !(oi >= 0 && i === oi + 1) && !(si >= 0 && i === si + 1));
if (!files.length) { console.log('usage: node score.js [--all] [--seeds N] [--out report.json] <file.json> [...]'); process.exit(2); }
const { ideas } = C.readIdeaFiles(files);
const MIN_SCORE = 7.0, MIN_SCORE_MORE = 6.5; // first seed / later seeds (6.5 is where the app drops an idea bar)
const normRole = r => (r === 'melee' || r === 'ranged') ? 'physical' : (r === 'utility' ? 'support' : r);
const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
const settings = pets => ({ secMod: true, heroLimits: false, pets: !!pets, insignias: 'classic', minimums: { healers: 0, protectors: 0, condRemoval: 0, res: 0, minionMasters: 0 }, pools: { random: true }, avoidBars: [] });
// Seed k of a secondary: hash(id|sec) for the first (the old single-seed test), hash(id|sec|2), hash(id|sec|3)... after.
const seedOf = (x, sec, k) => hash(x.id + '|' + sec + (k ? '|' + (k + 1) : '')) % 1000000007;
// A pet skill (pet attack, or a skill that acts on your animal companion, Charm Animal and Comfort Animal), as the engine
// marks it. The app only puts pet skills on a bar with Ranger pets on, so pet ideas are tested with pets on.
const isPet = (n, x, sec) => { const k = typeof E.findNamedSkill === 'function' ? E.findNamedSkill(n, { primary: x.p, secondary: sec }) : null; return !!(k && k.pet); };

function runOne(x, sec, slot, core, extra, pets, k) {
  const seed = seedOf(x, sec, k);
  let r;
  try { r = E.generateParty([Object.assign({}, slot)], settings(pets), seed); } catch (e) { return { seed, pass: false, why: ['engine error: ' + e.message] }; }
  const m = r.members[0], names = m.bar.map(s => s.n);
  const missing = core.filter(n => !names.includes(n)), extraMissing = extra.filter(n => !names.includes(n));
  const rules = (m.legality || []).slice(), sh = commShare(names);
  const why = [];
  if (m.primary !== x.p || m.secondary !== sec) why.push('professions changed to ' + m.primary + '/' + m.secondary);
  if (missing.length) why.push('core skills dropped: ' + missing.join(', '));
  if (rules.length) why.push('rule check: ' + rules.join(' | '));
  const need = k ? MIN_SCORE_MORE : MIN_SCORE;
  if (!(m.score >= need)) why.push('score ' + m.score + ' (needs ' + need + ')');
  if (sh.n >= 5) why.push('shares ' + sh.n + ' skills with community bar ' + sh.id);
  return { seed, pass: !why.length, score: m.score, role: m.role, roleMatches: normRole(m.role) === normRole(x.role), mainLine: (m.attrs && m.attrs[0] && m.attrs[0][0]) || null, bar: names, attrs: m.attrs, extraMissing, communityShare: sh.n, why };
}
// One secondary: SEEDS runs, and the test passes only when every run passes. The test's own fields (score, bar, why...)
// are the weakest run's: the first failing run, else the lowest score. `runs` keeps every run.
function testOne(x, sec) {
  const core = x.core.filter(n => by.has(n));
  const extra = ((x.extra || {})[sec] || []).filter(n => by.has(n));
  const elite = core.find(n => by.get(n).e) || null;
  // The app's own slot builder for ideas, when this engine has one, so the test matches the app exactly.
  const slot = typeof E.ideaSlot === 'function' ? E.ideaSlot(x, sec) : { primary: x.p, secondary: sec, preferred: x.line || null, prefSource: 'idea', locked: [], buildLocked: false, allowPveOnly: false, profLocked: true, profSource: 'user', requestedRole: x.role, roleSource: 'user', mustSkills: core.concat(extra), forcedBar: [], mustElite: elite };
  const pets = core.concat(extra.slice(0, 2)).some(n => isPet(n, x, sec));
  const runs = [];
  for (let k = 0; k < SEEDS; k++) runs.push(runOne(x, sec, slot, core, extra, pets, k));
  const weak = runs.find(t => !t.pass) || runs.slice().sort((a, b) => (a.score || 0) - (b.score || 0))[0];
  const why = [];
  runs.forEach((t, k) => { for (const w of t.why || []) why.push((SEEDS > 1 ? 'seed ' + (k + 1) + ': ' : '') + w); });
  // E14: the idea's role has to be the role the bar plays in at least one run (the app offers an idea for its role)
  const roleOff = runs.every(t => t.role && !t.roleMatches);
  if (roleOff) why.push('role: builds as ' + [...new Set(runs.map(t => t.role))].join(' or ') + ', not ' + x.role + ', on every seed');
  return Object.assign({}, weak, { sec, pass: !roleOff && runs.every(t => t.pass), pets, scores: runs.map(t => t.score == null ? null : t.score), why, runs: SEEDS > 1 ? runs : undefined });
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
// every single run (SEEDS per test), each tagged with its idea's main line for the summary
const runsAll = rows.flatMap(r => { const x = ideas.find(i => i && i.id === r.id); return (r.tests || []).flatMap(t => (t.runs || [t]).map(u => Object.assign({ line: x && x.line }, u))); });
const reasons = {}; for (const t of runsAll) for (const w of t.why || []) { const k = w.replace(/:.*$/, '').replace(/[0-9.]+/g, 'N'); reasons[k] = (reasons[k] || 0) + 1; }
const of = f => runsAll.filter(f).length + ' of ' + runsAll.length;
const summary = { ideas: rows.length, passed: pass, failed: rows.length - pass, seedsPerTest: SEEDS, tests: testsAll.length, testsPassed: testsAll.filter(t => t.pass).length, runs: runsAll.length, runsPassed: runsAll.filter(t => t.pass).length,
  // borderline: the idea passes, but one of its runs scored under 7.5
  borderline: rows.filter(r => r.pass && (r.tests || []).some(t => (t.scores || [t.score]).some(v => v < 7.5))).length,
  meanScore: +(runsAll.reduce((a, t) => a + (t.score || 0), 0) / Math.max(1, runsAll.length)).toFixed(2), roleMatches: of(t => t.roleMatches), mainLineKept: of(t => t.line && t.mainLine === t.line), extraSkillsKept: of(t => t.extraMissing && !t.extraMissing.length), petTests: testsAll.filter(t => t.pets).length, failReasons: reasons, seconds: Math.round((Date.now() - t0) / 1000) };
if (outFile) fs.writeFileSync(outFile, JSON.stringify({ summary, rows }, null, 1));
console.log(JSON.stringify(summary, null, 1));
for (const r of rows) if (!r.pass) for (const t of r.tests.length ? r.tests : [{ sec: '-', why: r.why }]) if (!t.pass) console.log('FAIL ' + r.id + ' (' + (r.p || '?') + '/' + t.sec + (t.scores && t.scores.length > 1 ? ', scores ' + t.scores.join(' / ') : '') + '): ' + t.why.join('; ') + (t.bar ? '\n     bar: ' + t.bar.join(', ') : ''));
process.exit(pass === rows.length ? 0 : 1);
