/* Skill template codec (verified against
   the community wiki article "Skill template format"). Ranks in templates are BASE ranks only. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GWCodec = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const PROF = ['None', 'Warrior', 'Ranger', 'Monk', 'Necromancer', 'Mesmer', 'Elementalist', 'Assassin', 'Ritualist', 'Paragon', 'Dervish'];
  const ATTR = {0:'Fast Casting',1:'Illusion Magic',2:'Domination Magic',3:'Inspiration Magic',4:'Blood Magic',5:'Death Magic',6:'Soul Reaping',7:'Curses',8:'Air Magic',9:'Earth Magic',10:'Fire Magic',11:'Water Magic',12:'Energy Storage',13:'Healing Prayers',14:'Smiting Prayers',15:'Protection Prayers',16:'Divine Favor',17:'Strength',18:'Axe Mastery',19:'Hammer Mastery',20:'Swordsmanship',21:'Tactics',22:'Beast Mastery',23:'Expertise',24:'Wilderness Survival',25:'Marksmanship',29:'Dagger Mastery',30:'Deadly Arts',31:'Shadow Arts',32:'Communing',33:'Restoration Magic',34:'Channeling Magic',35:'Critical Strikes',36:'Spawning Power',37:'Spear Mastery',38:'Command',39:'Motivation',40:'Leadership',41:'Scythe Mastery',42:'Wind Prayers',43:'Earth Prayers',44:'Mysticism'};
  const ATTR_ID = {}; for (const k in ATTR) ATTR_ID[ATTR[k]] = +k;
  const PROF_ATTRS = {
    Warrior: ['Strength', 'Axe Mastery', 'Hammer Mastery', 'Swordsmanship', 'Tactics'],
    Ranger: ['Expertise', 'Beast Mastery', 'Wilderness Survival', 'Marksmanship'],
    Monk: ['Divine Favor', 'Healing Prayers', 'Smiting Prayers', 'Protection Prayers'],
    Necromancer: ['Soul Reaping', 'Blood Magic', 'Death Magic', 'Curses'],
    Mesmer: ['Fast Casting', 'Illusion Magic', 'Domination Magic', 'Inspiration Magic'],
    Elementalist: ['Energy Storage', 'Air Magic', 'Earth Magic', 'Fire Magic', 'Water Magic'],
    Assassin: ['Critical Strikes', 'Dagger Mastery', 'Deadly Arts', 'Shadow Arts'],
    Ritualist: ['Spawning Power', 'Communing', 'Restoration Magic', 'Channeling Magic'],
    Paragon: ['Leadership', 'Spear Mastery', 'Command', 'Motivation'],
    Dervish: ['Mysticism', 'Scythe Mastery', 'Wind Prayers', 'Earth Prayers'],
  };
  const COST = [0, 1, 3, 6, 10, 15, 21, 28, 37, 48, 61, 77, 97];
  const ALLEG = {}; [1948,1949,1950,1951,1952,1953,1954,1955,1957,2051].forEach(i => ALLEG[i] = 'L');
  [2091,2092,2093,2094,2095,2096,2097,2098,2099,2100].forEach(i => ALLEG[i] = 'K');
  class InvalidBar extends Error {}
  const bitLen = v => (v === 0 ? 0 : Math.floor(Math.log2(v)) + 1);
  const norm = n => n.toLowerCase().replace(/[^a-z0-9]/g, '');

  function decode(code) {
    const b = [];
    for (const ch of code.trim()) {
      if (ch === '=') break;
      const v = B64.indexOf(ch); if (v < 0) throw new Error('bad template character ' + ch);
      for (let i = 0; i < 6; i++) b.push((v >> i) & 1);
    }
    let p = 0;
    const rd = n => { if (p + n > b.length) throw new Error('template truncated'); let v = 0; for (let i = 0; i < n; i++) v |= b[p + i] << i; p += n; return v; };
    const t = rd(4); let ver;
    if (t === 14) ver = rd(4); else if (t === 0) ver = 0; else throw new Error('not a skill template (type ' + t + ')');
    if (ver !== 0) throw new Error('unknown template version ' + ver);
    const pb = rd(2) * 2 + 4, pri = rd(pb), sec = rd(pb);
    if (pri < 1 || pri > 10 || sec > 10) throw new Error('bad profession id');
    const na = rd(4), ab = rd(4) + 4, attributes = [];
    for (let i = 0; i < na; i++) { const a = rd(ab), v = rd(4); if (!(a in ATTR)) throw new Error('unknown attribute id ' + a); attributes.push([ATTR[a], v]); }
    const sb = rd(4) + 8, skill_ids = []; for (let i = 0; i < 8; i++) skill_ids.push(rd(sb));
    return { primary: PROF[pri], secondary: PROF[sec], attributes, skill_ids };
  }

  function encode(primary, secondary, attrs, skillIds) {
    if (skillIds.length > 8) throw new InvalidBar('more than 8 skills');
    const ids = skillIds.concat(Array(8 - skillIds.length).fill(0));
    if (attrs.length > 15) throw new InvalidBar('too many attributes');
    attrs = attrs.slice().sort((x, y) => ATTR_ID[x[0]] - ATTR_ID[y[0]]);
    const bits = [];
    const wr = (v, n) => { if (v < 0 || v >= (1 << n)) throw new InvalidBar('value ' + v + ' does not fit ' + n + ' bits'); for (let i = 0; i < n; i++) bits.push((v >> i) & 1); };
    const pi = PROF.indexOf(primary), si = PROF.indexOf(secondary);
    if (pi < 1 || si < 0) throw new InvalidBar('bad profession');
    wr(14, 4); wr(0, 4);
    wr(0, 2); wr(pi, 4); wr(si, 4);
    for (const [a] of attrs) if (!(a in ATTR_ID)) throw new InvalidBar('unknown attribute ' + a);
    const ab = Math.max(5, ...attrs.map(([a]) => bitLen(ATTR_ID[a])));
    wr(attrs.length, 4); wr(ab - 4, 4);
    for (const [a, v] of attrs) { if (v < 0 || v > 15) throw new InvalidBar('rank out of range'); wr(ATTR_ID[a], ab); wr(v, 4); }
    const sb = Math.max(8, ...ids.map(bitLen)); wr(sb - 8, 4);
    for (const s of ids) wr(s, sb);
    wr(0, 1);
    while (bits.length % 6) bits.push(0);
    let out = ''; for (let i = 0; i < bits.length; i += 6) { let v = 0; for (let j = 0; j < 6; j++) v |= bits[i + j] << j; out += B64[v]; }
    return out;
  }

  /* skills: array (<=8) of {id, name, profession, elite, pve} or null. attrs: [[name, baseRank]]. */
  function validate(primary, secondary, attrs, skills, leader) {
    if (!PROF_ATTRS[primary]) throw new InvalidBar('primary profession required');
    if (secondary !== 'None' && !PROF_ATTRS[secondary]) throw new InvalidBar('bad secondary');
    if (secondary === primary) throw new InvalidBar('secondary equals primary');
    if (skills.length > 8) throw new InvalidBar('more than 8 skills');
    const allowed = new Set(PROF_ATTRS[primary].concat(secondary !== 'None' ? PROF_ATTRS[secondary].slice(1) : []));
    const seen = new Set(); let total = 0;
    for (const [a, v] of attrs) {
      if (seen.has(a)) throw new InvalidBar('duplicate attribute ' + a); seen.add(a);
      if (secondary !== 'None' && a === PROF_ATTRS[secondary][0]) throw new InvalidBar("secondary's primary attribute not usable: " + a);
      if (!allowed.has(a)) throw new InvalidBar('attribute not available: ' + a);
      if (!Number.isInteger(v) || v < 1 || v > 12) throw new InvalidBar('base rank must be 1-12: ' + a + '=' + v);
      total += COST[v];
    }
    if (total > 200) throw new InvalidBar('attribute points ' + total + ' > 200');
    const real = skills.filter(Boolean), ids = real.map(s => s.id);
    if (ids.some(i => !i)) throw new InvalidBar('skill without valid game id');
    if (new Set(ids).size !== ids.length) throw new InvalidBar('duplicate skill');
    if (new Set(real.map(s => norm(s.name))).size !== real.length) throw new InvalidBar('two versions of the same skill');
    if (real.filter(s => s.elite).length > 1) throw new InvalidBar('more than 1 elite');
    const pve = real.filter(s => s.pve);
    if (pve.length && !leader) throw new InvalidBar('PvE-only skill on a hero');
    if (pve.length > 3) throw new InvalidBar('more than 3 PvE-only skills');
    if (new Set(ids.filter(i => ALLEG[i]).map(i => ALLEG[i])).size > 1) throw new InvalidBar('mixes Kurzick and Luxon skills');
    for (const s of real) if (![primary, secondary, 'Common'].includes(s.profession)) throw new InvalidBar(s.name + ' is a ' + s.profession + ' skill');
    return { points: total };
  }
  function encodeBar(primary, secondary, attrs, skills, leader) {
    validate(primary, secondary, attrs, skills, leader);
    return encode(primary, secondary, attrs, skills.map(s => (s ? s.id : 0)));
  }
  return { B64, PROF, ATTR, ATTR_ID, PROF_ATTRS, COST, ALLEG, InvalidBar, decode, encode, validate, encodeBar };
});
