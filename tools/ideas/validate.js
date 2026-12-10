#!/usr/bin/env node
/* BakedBar build-idea library: validator. See tools/ideas/SPEC.md.
   Usage: node validate.js [--part] <file.json> [more files...]
   Checks every rule that doesn't need the engine: fields, skill names, professions, elites, attribute lines,
   originality against community bars, overlap between ideas, and coverage.
   --part   checking one agent's part file: skip the whole-profession coverage warnings.
   Exit code 1 when there is any ERROR. */
'use strict';
const C = require('./common');
const { PROFS, PRIMARY_ATTR, ROLES, by, FN, ATTRS, excluded, usableElite, commShare, withList } = C;

const args = process.argv.slice(2), part = args.includes('--part'), files = args.filter(a => !a.startsWith('--'));
if (!files.length) { console.log('usage: node validate.js [--part] <file.json> [...]'); process.exit(2); }
const { ideas, splash } = C.readIdeaFiles(files);
const errs = [], warns = [], ids = new Set(), perPrimary = {};
const E = (x, m) => errs.push((x && x.id ? x.id : '?') + ': ' + m);
const textOK = (v, max) => typeof v === 'string' && v.trim().length >= 3 && v.length <= max;
// The weapon an attack skill uses: a class (bow, spear, daggers, scythe, axe, sword, hammer), 'melee' for any melee
// weapon (Strength attacks), or null (not an attack, or a pet attack).
const ATTACK_KIND = { 'Bow attack': 'bow', 'Spear attack': 'spear', 'Lead attack': 'daggers', 'Off-hand attack': 'daggers', 'Dual attack': 'daggers', 'Dagger attack': 'daggers', 'Scythe attack': 'scythe', 'Axe attack': 'axe', 'Sword attack': 'sword', 'Hammer attack': 'hammer', 'Melee attack': 'melee' };
const RANGED_KINDS = new Set(['bow', 'spear']);
const attackKind = n => { const k = by.get(n); return (k && ATTACK_KIND[k.t]) || null; };
// The weapon a non-attack skill works through, read from its text the way the engine does: arrow preparations need a
// bow, "your spear attacks" a spear, "while wielding a sword" a sword... null when it names none.
const NEED_SKIP = new Set(['"Fear Me!"', 'Ebon Dust Aura', 'Enraging Charge']); // the engine's ATTACK_NEED_SKIP: useful without that weapon
function needKind(n) {
  const k = by.get(n); if (!k || ATTACK_KIND[k.t] || NEED_SKIP.has(n)) return null;
  const d = k.d || '';
  if (/\byour (next )?arrows?\b|\byour bow attacks|while wielding a bow/i.test(d)) return 'bow';
  if (/\byour (next )?spear attacks?|\byour spears?\b|while wielding a spear/i.test(d)) return 'spear';
  if (/\byour dagger attacks|while wielding daggers/i.test(d)) return 'daggers';
  if (/\byour scythe attacks|\bwith (your|a) scythe\b|while wielding a scythe/i.test(d)) return 'scythe';
  const w = /while you have an? (sword|axe|hammer) equipped|while wielding an? (sword|axe|hammer)\b/i.exec(d);
  if (w) return (w[1] || w[2]).toLowerCase();
  if (/\byour melee attacks|\bhit with a melee attack|\byour next (successful )?melee (hit|attack)|\bfor each melee attack/i.test(d)) return 'melee';
  return null;
}
// Does an extra need a different weapon than the core (its attacks, or the weapon its other skills work through, such
// as arrow preparations) or the other extra? Returns the reason or null.
function weaponClash(core, list) {
  const kindOf = n => attackKind(n) || needKind(n);
  const base = core.map(kindOf).filter(Boolean);
  for (const n of list) {
    const k = kindOf(n); if (!k) continue;
    const others = base.concat(list.filter(q => q !== n).map(attackKind).filter(Boolean));
    for (const o of others) {
      if (o === k) continue;
      const clash = (k === 'melee' || o === 'melee') ? (RANGED_KINDS.has(k) || RANGED_KINDS.has(o)) : true;
      if (clash) return n + (attackKind(n) ? ' is a ' + k + ' attack' : ' works through a ' + (k === 'melee' ? 'melee weapon' : k)) + ', but the bar\'s other skills use ' + (o === 'melee' ? 'a melee weapon' : o);
    }
  }
  return null;
}

for (const x of ideas) {
  if (!x || typeof x.id !== 'string' || !/^[a-z0-9-]{3,60}$/.test(x.id)) { errs.push('bad or missing id (lowercase letters, digits, dashes): ' + JSON.stringify(x).slice(0, 80)); continue; }
  if (ids.has(x.id)) E(x, 'duplicate id'); ids.add(x.id);
  if (!PROFS.includes(x.p)) { E(x, '"p" must be one of ' + PROFS.join(', ')); continue; }
  const P = perPrimary[x.p] = perPrimary[x.p] || { ideas: [], byElite: {}, byRole: {}, bySec: {}, secElite: 0 };
  P.ideas.push(x);
  // with: the secondaries the idea works with, best first, or ["any"]
  const W = Array.isArray(x.with) ? x.with : null;
  if (!W || !W.length) E(x, '"with" must list the secondaries this idea works with, best first, or be ["any"]');
  else if (W.includes('any') && W.length > 1) E(x, '"with": use ["any"] alone, or list professions');
  else if (!W.includes('any')) {
    for (const s of W) if (!PROFS.includes(s) || s === x.p) E(x, '"with" has "' + s + '" (must be another profession, or "any")');
    if (new Set(W).size !== W.length) E(x, '"with" lists a profession twice');
  }
  const secs = withList(x);
  for (const s of secs) P.bySec[s] = (P.bySec[s] || 0) + 1;
  if (!ROLES.includes(x.role)) E(x, '"role" must be one of ' + ROLES.join(', '));
  P.byRole[x.role] = (P.byRole[x.role] || 0) + 1;
  if ((x.role === 'healer' || x.role === 'protector') && x.p !== 'Monk') E(x, 'healer and protector ideas are for Monk primaries only (the app counts only Monk healers and protectors; use "support" for other healing bars)');
  // core: the elite plus the 1-3 skills that make the idea work
  const core = Array.isArray(x.core) ? x.core : [];
  if (core.length < 2 || core.length > 4) E(x, '"core" needs 2-4 skills: the elite plus the 1-3 skills that make it work');
  if (new Set(core).size !== core.length) E(x, '"core" lists a skill twice');
  const elites = [], lines = new Set(), otherProfs = new Set();
  for (const n of core) {
    const s = by.get(n); if (!s) { E(x, 'unknown skill "' + n + '" (copy the exact name from the skill sheet)'); continue; }
    if (s.v) E(x, n + ' is PvE-only (heroes cannot use it)');
    if (excluded(s)) E(x, n + ' is excluded (maintained enchantment, or never generated)');
    if (s.e) elites.push(s);
    if (s.p !== 'Common' && s.p !== x.p) otherProfs.add(s.p);
    const grip = s.p !== x.p && s.a === PRIMARY_ATTR[s.p];
    if (s.a && s.a !== 'No Attribute' && !grip) lines.add(s.a); // SPEC rule 4: no-attribute skills don't count as a line
  }
  if (otherProfs.size > 1) E(x, 'the core uses skills from ' + [...otherProfs].join(' and ') + '; a bar has only one secondary');
  const X = otherProfs.size === 1 ? [...otherProfs][0] : null;
  if (X && !(W && W.length === 1 && W[0] === X)) E(x, 'the core uses ' + X + ' skills, so "with" must be ["' + X + '"]');
  if (x.role === 'minion' && x.p !== 'Necromancer' && X !== 'Necromancer') E(x, 'minion ideas need a Necromancer primary, or Necromancer minion skills in the core with "with": ["Necromancer"]');
  if (elites.length !== 1) E(x, 'the core must hold exactly one elite (it has ' + elites.length + ')');
  const el = elites[0];
  if (el) {
    if (!usableElite(el)) E(x, el.n + ' cannot be generated (PvE-only or excluded)');
    P.byElite[el.n] = (P.byElite[el.n] || 0) + 1;
    if (el.p !== x.p) { P.secElite++; if (el.a === PRIMARY_ATTR[el.p]) E(x, el.n + ' is in ' + el.a + ', which a ' + x.p + ' primary cannot put points in'); }
  }
  if (lines.size > 2) E(x, 'the core spans ' + lines.size + ' attribute lines (' + [...lines].join(', ') + '); keep it to 2');
  // line: the main attribute line
  const lineOK = x.line && ((ATTRS[x.p] && ATTRS[x.p].has(x.line)) || (X && ATTRS[X] && ATTRS[X].has(x.line)));
  if (!lineOK) E(x, '"line" must be an attribute of ' + x.p + (X ? ' or ' + X : ''));
  else if (X && x.line === PRIMARY_ATTR[X]) E(x, '"line" cannot be ' + x.line + ' (only ' + X + ' primaries can put points there)');
  else if (!lines.has(x.line) && x.line !== PRIMARY_ATTR[x.p]) warns.push(x.id + ': "line" ' + x.line + ' is not used by any core skill');
  // extra: optional secondary skills per secondary
  if (x.extra != null) {
    if (typeof x.extra !== 'object' || Array.isArray(x.extra)) E(x, '"extra" must be an object: { "Monk": ["skill"], ... }');
    else for (const [s, list] of Object.entries(x.extra)) {
      if (!secs.includes(s)) { E(x, '"extra" has ' + s + ', which is not in "with"'); continue; }
      if (!Array.isArray(list) || list.length < 1 || list.length > 2) { E(x, '"extra".' + s + ' needs 1-2 skills'); continue; }
      for (const n of list) {
        const k = by.get(n); if (!k) { E(x, 'unknown skill "' + n + '" in extra.' + s); continue; }
        if (k.p !== s) E(x, n + ' is ' + k.p + ', not ' + s + ' (extra.' + s + ')');
        if (k.e) E(x, n + ' is elite; extra skills cannot be elite');
        if (k.v) E(x, n + ' is PvE-only');
        if (excluded(k)) E(x, n + ' is excluded');
        if (core.includes(n)) E(x, n + ' is already in the core');
      }
      const sh = commShare(core.concat(list)); if (sh.n >= 5) E(x, 'core plus extra.' + s + ' is 5 skills of a community bar (' + sh.id + ')');
      // E8: one weapon per bar. An extra attack for another weapon (a bow shot on a dagger bar, a spear attack on a bow
      // bar, a melee attack beside bow or spear attacks) means swapping weapons mid-fight.
      const ck = weaponClash(core, list);
      if (ck) E(x, 'extra.' + s + ' ' + ck + '; pick an extra for the same weapon, or a non-attack skill');
    }
  }
  if (!Array.isArray(x.fill) || x.fill.length < 1 || x.fill.length > 4 || x.fill.some(f => !FN.has(f))) E(x, '"fill" must list 1-4 function names from the skill sheets (fn column); got ' + JSON.stringify(x.fill));
  if (!textOK(x.name, 40)) E(x, '"name" missing or over 40 characters');
  for (const k of ['why', 'play']) if (!textOK(x[k], 220)) E(x, '"' + k + '" missing or over 220 characters');
  // originality: the core may share at most 3 skills with any one community or pre-made bar
  const sh = commShare(core); if (sh.n >= 4) E(x, 'the core is ' + sh.n + ' skills of a community bar (' + sh.id + '); swap at least one for an original pick');
}
// overlap: two ideas of the same primary may share at most 2 core skills
for (const P of Object.values(perPrimary)) {
  const I = P.ideas.filter(x => Array.isArray(x.core));
  for (let i = 0; i < I.length; i++) { const a = new Set(I[i].core); for (let j = i + 1; j < I.length; j++) { const c = I[j].core.filter(n => a.has(n)); if (c.length >= 3) errs.push(I[i].id + ' and ' + I[j].id + ' share ' + c.length + ' core skills (' + c.join(', ') + '); max 2'); } }
}
// splash packages: 1-2 non-elite skills of a profession, worth bringing when it is the secondary
const splashN = {};
for (const x of splash) {
  if (!x || typeof x.id !== 'string' || !/^[a-z0-9-]{3,60}$/.test(x.id)) { errs.push('bad or missing splash id: ' + JSON.stringify(x).slice(0, 80)); continue; }
  if (ids.has(x.id)) E(x, 'duplicate id'); ids.add(x.id);
  if (!PROFS.includes(x.s)) { E(x, 'splash "s" must be a profession'); continue; }
  splashN[x.s] = (splashN[x.s] || 0) + 1;
  if (!Array.isArray(x.skills) || x.skills.length < 1 || x.skills.length > 2) E(x, 'a splash package needs 1-2 skills');
  for (const n of x.skills || []) {
    const s = by.get(n); if (!s) { E(x, 'unknown skill "' + n + '"'); continue; }
    if (s.p !== x.s) E(x, n + ' is ' + s.p + ', not ' + x.s);
    if (s.e) E(x, n + ' is elite; splash skills cannot be elite');
    if (s.v) E(x, n + ' is PvE-only');
    if (excluded(s)) E(x, n + ' is excluded');
  }
  if (!Array.isArray(x.roles) || !x.roles.length || !x.roles.every(r => ROLES.includes(r))) E(x, 'splash "roles" must list roles from ' + ROLES.join(', '));
  if (!textOK(x.why, 220)) E(x, '"why" missing or over 220 characters');
}
// coverage (warnings)
const report = {};
for (const [p, P] of Object.entries(perPrimary)) {
  const prim = GW_SKILLS.filter(s => s.p === p && usableElite(s)).map(s => s.n);
  const unused = prim.filter(n => !P.byElite[n]);
  const heavy = Object.entries(P.byElite).filter(([, c]) => c > 20).map(([n, c]) => n + ' ' + c);
  const pairs = Object.fromEntries(PROFS.filter(s => s !== p).map(s => [s, P.bySec[s] || 0]));
  report[p] = { ideas: P.ideas.length, target: 250, ideasPerSecondary: pairs, anySecondary: P.ideas.filter(x => Array.isArray(x.with) && x.with.includes('any')).length, primaryElitesUsed: (prim.length - unused.length) + ' of ' + prim.length, secondaryEliteIdeas: P.secElite, byRole: P.byRole };
  if (heavy.length) warns.push(p + ': elites with more than 20 ideas (likely too samey): ' + heavy.join(', '));
  if (!part) {
    if (P.ideas.length < 250) warns.push(p + ': ' + P.ideas.length + ' ideas (target 250)');
    const thin = Object.entries(pairs).filter(([, c]) => c < 20).map(([s, c]) => p.slice(0, 2) + '/' + s.slice(0, 2) + ' ' + c);
    if (thin.length) warns.push(p + ': thin pairings (fewer than 20 ideas): ' + thin.join(', '));
    if (unused.length) warns.push(p + ': elites with no ideas: ' + unused.join(', '));
    const sn = splashN[p] || 0; if (sn < 5 || sn > 8) warns.push(p + ': ' + sn + ' splash packages for ' + p + ' as a secondary (target 5-8)');
  }
}
console.log(JSON.stringify({ files, ideas: ideas.length, splash: splashN, errors: errs.length, warnings: warns.length, coverage: report }, null, 1));
errs.forEach(e => console.log('ERROR: ' + e)); warns.forEach(w => console.log('WARN: ' + w));
process.exit(errs.length ? 1 : 0);
