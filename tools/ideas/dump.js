#!/usr/bin/env node
/* Writes skills/<Profession>.txt: every skill the generator can use, one per line, for the idea writers.
   Usage: node dump.js */
'use strict';
const fs = require('fs'), path = require('path');
const { excluded, PRIMARY_ATTR } = require('./common');
const by = {};
for (const s of GW_SKILLS) { if (excluded(s)) continue; (by[s.p] = by[s.p] || []).push(s); }
fs.mkdirSync(path.join(__dirname, 'skills'), { recursive: true });
for (const [p, list] of Object.entries(by)) {
  list.sort((a, b) => (a.a || 'zz').localeCompare(b.a || 'zz') || a.n.localeCompare(b.n));
  const lines = list.map(s => {
    const cost = [s.en ? s.en + 'e' : '', s.ad ? s.ad + 'adr' : '', s.sa ? s.sa + '%sac' : '', s.overcast ? s.overcast + 'oc' : ''].filter(Boolean).join(' ') || '0';
    const tg = s.tg || { fn: [], needs: [], gives: [], pow: '?' };
    return [s.n + (s.e ? ' [ELITE]' : '') + (s.v ? ' [PvE-only]' : ''), s.a || 'No attribute', s.t, cost, (s.ac || 0) + 's/' + (s.rc || 0) + 's', 'pow ' + tg.pow, 'fn ' + tg.fn.join(','), 'needs ' + (tg.needs.join(',') || '-'), 'gives ' + (tg.gives.join(',') || '-'), (s.d || '').replace(/\s+/g, ' ')].join(' | ');
  });
  const pa = PRIMARY_ATTR[p] ? ' ' + PRIMARY_ATTR[p] + ' is the ' + p + "'s own attribute: as a secondary it gets only the grip's fixed +5." : '';
  fs.writeFileSync(path.join(__dirname, 'skills', p + '.txt'), '# ' + p + ' skills (' + list.length + ').' + pa + '\n# Columns: name | attribute | type | cost | cast/recharge | strength 1-5 | functions | needs set up | sets up | description\n' + lines.join('\n') + '\n');
}
console.log(Object.entries(by).map(([p, l]) => p + ':' + l.length).join(' '));
