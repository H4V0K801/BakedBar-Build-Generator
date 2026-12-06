#!/usr/bin/env node
/* One-line progress report for the build-idea library work. Reads the shared ideas folder.
   Usage: node progress.js [ideas folder]   (state for wiring / other fixes: <folder>/progress-state.json) */
'use strict';
const fs = require('fs'), path = require('path');
const dir = process.argv[2] || '/mnt/project-files/bakedbar-ideas/';
const PROFS = ['Warrior', 'Ranger', 'Monk', 'Necromancer', 'Mesmer', 'Elementalist', 'Assassin', 'Ritualist', 'Paragon', 'Dervish'];
const AB = { Warrior: 'W', Ranger: 'R', Monk: 'Mo', Necromancer: 'N', Mesmer: 'Me', Elementalist: 'E', Assassin: 'A', Ritualist: 'Rt', Paragon: 'P', Dervish: 'D' };
const read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const ideasOf = d => !d ? [] : (Array.isArray(d) ? d : (d.ideas || [])).filter(x => x && x.kind !== 'splash' && x.id);
let parts = []; try { parts = fs.readdirSync(path.join(dir, 'parts')).filter(f => f.endsWith('.json')); } catch (e) { /* none */ }
const st = read(path.join(dir, 'progress-state.json')) || { wire: 0, fixes: 0 };
let written = 0, passed = 0, merged = 0; const per = [];
for (const p of PROFS) {
  const ids = new Set();
  for (const f of parts.filter(f => f.startsWith(p + '-'))) for (const x of ideasOf(read(path.join(dir, 'parts', f)))) ids.add(x.id);
  const m = ideasOf(read(path.join(dir, p + '.json'))); if (m.length) merged++;
  const n = Math.max(ids.size, m.length); written += Math.min(n, 250);
  const rep = read(path.join(dir, 'reports', p + '-score.json')); const ok = rep && rep.summary ? rep.summary.passed : 0; passed += Math.min(ok, 250);
  if (n) per.push(AB[p] + ' ' + n + (ok ? ' (' + ok + ' checked)' : ''));
}
const pct = x => Math.round(Math.max(0, Math.min(1, x)) * 100);
const write = written / 2500, check = passed / 2500, mw = 0.5 * (st.wire || 0) + 0.5 * merged / 10;
const overall = 0.55 * write + 0.2 * check + 0.15 * mw + 0.1 * (st.fixes || 0);
// Rough usage estimate (AMG asked for one even though the real balance can't be read). Model, from what was observed:
// on the old plan, 10 threads fanning out 20 agents each used a whole 5-hour window in about 4 minutes, about
// 40 thread-minutes, or about 160 thread-minutes at 5 agents per thread. The upgrade is taken as about 4x that.
// This session counts as half a thread. Threads' start and end times are kept in progress-state.json.
const U = Object.assign({ windowStart: '2026-12-06T18:30:00Z', windowHours: 5, capacity: 640, usedBefore: 0.25, running: {} }, st.usage || {});
const now = Date.now(), H = U.windowHours * 3600e3;
let ws = Date.parse(U.windowStart), used0 = U.usedBefore;
while (now >= ws + H) { ws += H; used0 = 0; }
const since = Math.max(ws, Date.parse(st.usageFrom || U.windowStart));
let tm = 0.5 * (now - since) / 60e3;
// a thread whose writers run on Fable 5.2 counts 1.5x (Fable uses the allowance faster)
for (const [, r] of Object.entries(U.running || {})) { const a = Math.max(since, Date.parse(r.start)), b = r.end ? Date.parse(r.end) : now; if (b > a) tm += (r.fable ? 1.5 : 1) * (b - a) / 60e3; }
const usedPct = Math.min(100, Math.round((used0 + tm / U.capacity) * 100));
const resetIn = Math.max(0, Math.round((ws + H - now) / 60e3));
console.log('Overall ' + pct(overall) + '%. Ideas written ' + written + ' of 2,500 (' + pct(write) + '%): ' + (per.join(', ') || 'none yet') + '. Checked ' + pct(check) + '%, merged ' + merged + ' of 10, generator wiring ' + pct(st.wire || 0) + '%, other fixes ' + pct(st.fixes || 0) + '%. Rough usage estimate: about ' + usedPct + '% of this usage window used, resets in about ' + Math.floor(resetIn / 60) + 'h ' + (resetIn % 60) + 'm.');
