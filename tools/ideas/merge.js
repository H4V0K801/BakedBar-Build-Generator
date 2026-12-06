#!/usr/bin/env node
/* Merges one profession's agent part files into <Profession>.json.
   Usage: node merge.js <Profession> <ideas folder>   (reads <folder>/parts/<Profession>-*.json, writes <folder>/<Profession>.json) */
'use strict';
const fs = require('fs'), path = require('path');
const { PROFS } = require('./common');
const [prof, dir] = process.argv.slice(2);
if (!PROFS.includes(prof) || !dir) { console.log('usage: node merge.js <Profession> <ideas folder>'); process.exit(2); }
const partDir = path.join(dir, 'parts');
const files = fs.readdirSync(partDir).filter(f => f.startsWith(prof + '-') && f.endsWith('.json')).sort();
const ideas = [], splash = [], seen = new Set(); let dup = 0;
for (const f of files) {
  let d; try { d = JSON.parse(fs.readFileSync(path.join(partDir, f), 'utf8')); } catch (e) { console.log('ERROR: ' + f + ' is not valid JSON: ' + e.message); process.exit(1); }
  const list = Array.isArray(d) ? d : (d.ideas || []).concat(d.splash || []);
  for (const x of list) { if (!x || !x.id) continue; if (seen.has(x.id)) { dup++; console.log('ERROR: duplicate id ' + x.id + ' (' + f + ')'); continue; } seen.add(x.id); (x.kind === 'splash' ? splash : ideas).push(x); }
}
ideas.sort((a, b) => a.id.localeCompare(b.id)); splash.sort((a, b) => a.id.localeCompare(b.id));
const out = path.join(dir, prof + '.json');
fs.writeFileSync(out, JSON.stringify({ profession: prof, ideas, splash }, null, 1) + '\n');
console.log('merged ' + files.length + ' part files: ' + ideas.length + ' ideas, ' + splash.length + ' splash packages -> ' + out + (dup ? ' (' + dup + ' duplicate ids skipped)' : ''));
process.exit(dup ? 1 : 0);
