#!/usr/bin/env node
/* Lists the elites a primary can build around, and a suggested split between the writing agents.
   Usage: node elites.js <Profession> [groups=16] */
'use strict';
const { PROFS, PRIMARY_ATTR, usableElite } = require('./common');
const [prof, g] = process.argv.slice(2); let groups = +(g || 16);
if (!PROFS.includes(prof)) { console.log('usage: node elites.js <Profession> [groups]'); process.exit(2); }
const short = s => (s.d || '').replace(/\s+/g, ' ').slice(0, 110);
const own = GW_SKILLS.filter(s => s.p === prof && usableElite(s)).sort((a, b) => (a.a || 'zz').localeCompare(b.a || 'zz') || a.n.localeCompare(b.n));
console.log('# ' + prof + ' elites (' + own.length + ')');
for (const s of own) console.log('- ' + s.n + ' [' + (s.a || 'No attribute') + '] ' + short(s));
// split: consecutive runs (same attribute line stays together where possible), sizes as even as possible
groups = Math.max(1, Math.min(groups, own.length));
console.log('\n# Suggested split into ' + groups + ' groups (agent nn = group number)');
const per = own.length / groups; let k = 0;
for (let i = 0; i < groups; i++) { const end = Math.round((i + 1) * per); const part = own.slice(k, end); k = end; if (part.length) console.log(String(i + 1).padStart(2, '0') + ': ' + part.map(s => s.n).join('; ')); }
console.log('\n# Secondary elites a ' + prof + ' primary can use (not in that profession\'s own attribute)');
for (const p of PROFS.filter(p => p !== prof)) { const l = GW_SKILLS.filter(s => s.p === p && usableElite(s) && s.a !== PRIMARY_ATTR[p]); console.log(p + ' (' + l.length + '): ' + l.map(s => s.n).join('; ')); }
