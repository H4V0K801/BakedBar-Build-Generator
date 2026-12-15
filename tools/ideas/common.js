/* Shared loader for the build-idea tools. Finds the app's www folder (next to the tools, or the repo's www),
   loads the skill data and community bars, and exposes the rule tables that validate.js and score.js share. */
'use strict';
const fs = require('fs'), path = require('path');
const W = process.env.BAKEDBAR_WWW
  || [path.join(__dirname, 'www'), path.resolve(__dirname, '..', '..', 'www')].find(d => fs.existsSync(path.join(d, 'engine.js')));
if (!W) { console.log('ERROR: cannot find the app www folder (set BAKEDBAR_WWW)'); process.exit(2); }
global.window = global; global.self = global;
require(path.join(W, 'data/data.js')); require(path.join(W, 'data/tags.js'));
const POOLS = require(path.join(W, 'data/pools.js'));

const PROFS = ['Warrior', 'Ranger', 'Monk', 'Necromancer', 'Mesmer', 'Elementalist', 'Assassin', 'Ritualist', 'Paragon', 'Dervish'];
const SHORT = { Warrior: 'war', Ranger: 'ran', Monk: 'mon', Necromancer: 'nec', Mesmer: 'mes', Elementalist: 'ele', Assassin: 'ass', Ritualist: 'rit', Paragon: 'par', Dervish: 'der' };
// The profession's own attribute. Only that profession's primaries can put points in it. As a secondary, a weapon grip
// (Options: secondary attribute grip) gives a fixed +5 in it, which costs no points.
const PRIMARY_ATTR = { Warrior: 'Strength', Ranger: 'Expertise', Monk: 'Divine Favor', Necromancer: 'Soul Reaping', Mesmer: 'Fast Casting', Elementalist: 'Energy Storage', Assassin: 'Critical Strikes', Ritualist: 'Spawning Power', Paragon: 'Leadership', Dervish: 'Mysticism' };
const ROLES = ['physical', 'caster', 'control', 'support', 'healer', 'protector', 'minion'];
const EXCL = new Set(['Signet of Capture', 'Ursan Blessing', 'Volfen Blessing', 'Raven Blessing', 'Resurrection Signet', 'Blessed Signet']);
const by = new Map(GW_SKILLS.map(s => [s.n, s]));
const byG = new Map(GW_SKILLS.map(s => [s.g, s]));
const FN = new Set(); for (const s of GW_SKILLS) if (s.tg) for (const f of s.tg.fn) FN.add(f);
const ATTRS = {}; for (const s of GW_SKILLS) if (s.a && !s.v && PROFS.includes(s.p)) (ATTRS[s.p] = ATTRS[s.p] || new Set()).add(s.a);
const excluded = s => EXCL.has(s.n) || (s.up && s.n !== 'Unyielding Aura');
const usableElite = s => !!(s && s.e && !s.v && !excluded(s));
// community and pre-made bars (the originality rule): skill-name lists
const COMM = []; for (const k of ['pvx', 'premade']) for (const e of (POOLS[k] || [])) COMM.push({ id: k + ':' + e.id, names: (e.k || []).map(id => byG.get(id)).filter(Boolean).map(s => s.n) });
const commIndex = new Map(); COMM.forEach((c, i) => { for (const n of new Set(c.names)) { let a = commIndex.get(n); if (!a) commIndex.set(n, a = []); a.push(i); } });
// most skills any community bar shares with `names`
function commShare(names) {
  const cnt = new Map(); let best = 0, id = null;
  for (const n of new Set(names)) for (const i of (commIndex.get(n) || [])) { const c = (cnt.get(i) || 0) + 1; cnt.set(i, c); if (c > best) { best = c; id = COMM[i].id; } }
  return { n: best, id };
}
// The secondaries an idea can be built with: ["any"] means all nine.
const withList = x => (Array.isArray(x.with) && x.with.includes('any')) ? PROFS.filter(p => p !== x.p) : (Array.isArray(x.with) ? x.with.filter(s => PROFS.includes(s) && s !== x.p) : []);
function readIdeaFiles(files) {
  let ideas = [], splash = [];
  for (const f of files) {
    let data;
    try { data = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { console.log('ERROR: ' + f + ' is not valid JSON: ' + e.message); process.exit(1); }
    const list = Array.isArray(data) ? data : (data.ideas || []).concat(data.splash || []);
    for (const x of list) (x && x.kind === 'splash' ? splash : ideas).push(x);
  }
  return { ideas, splash };
}
module.exports = { W, POOLS, PROFS, SHORT, PRIMARY_ATTR, ROLES, EXCL, by, byG, FN, ATTRS, excluded, usableElite, COMM, commShare, withList, readIdeaFiles };
