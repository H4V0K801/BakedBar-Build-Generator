/* BakedBar party build engine. Original builds generated from skill data + mechanics only (no community builds).
   Works in the browser (window.GWEngine) and in Node (module.exports). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./codec.js'));
  else root.GWEngine = factory(root.GWCodec);
})(typeof self !== 'undefined' ? self : this, function (C) {
  'use strict';
  const PROFS = ['Warrior', 'Ranger', 'Monk', 'Necromancer', 'Mesmer', 'Elementalist', 'Assassin', 'Ritualist', 'Paragon', 'Dervish'];
  const ABBR = { Warrior: 'W', Ranger: 'R', Monk: 'Mo', Necromancer: 'N', Mesmer: 'Me', Elementalist: 'E', Assassin: 'A', Ritualist: 'Rt', Paragon: 'P', Dervish: 'D', None: 'X' };
  const PRIMARY = {}; for (const p of PROFS) PRIMARY[p] = C.PROF_ATTRS[p][0];
  const PRIMARY_EFFECT = {
    Strength: '+1% armor penetration per rank on attack skills',
    Expertise: '-4% energy cost per rank for attacks, rituals, touch skills and Ranger skills',
    'Divine Favor': '+3.2 HP healed per rank by Monk spells that target allies',
    'Soul Reaping': '+1 energy per rank per nearby non-spirit death (max 3 per 15 s)',
    'Fast Casting': 'Faster spell casting and signet activation; in PvE -3% Mesmer spell recharge per rank',
    'Energy Storage': '+3 maximum energy per rank',
    'Critical Strikes': '+1% critical chance per rank; energy gained on critical hits',
    'Spawning Power': '+4% creature health and +4% weapon-spell duration per rank',
    Leadership: '+2 energy per ally affected by your shouts or chants, capped at 1 ally per 2 ranks',
    Mysticism: '-4% Dervish enchantment cost per rank; in PvE +1 armor per rank while enchanted',
  };
  const PIPS = { Warrior: 2, Paragon: 2, Ranger: 3 };
  const ROLES = ['healer', 'protector', 'physical', 'caster', 'control', 'support', 'minion'];
  const ROLE_LABEL = { healer: 'Healer', protector: 'Protector', physical: 'Physical', melee: 'Melee Physical', ranged: 'Ranged Physical', caster: 'Caster Damage', control: 'Control / hexes', support: 'Utility', minion: 'Minion master', utility: 'Utility' };
  // Profession aptitude per role (0-3), from each profession's mechanics (see the analysis Page), not from builds.
  const APT = {
    Warrior: { physical: 3, support: 1, control: 0.6 },
    Ranger: { physical: 3, control: 2, support: 2 },
    Monk: { healer: 3, protector: 3, caster: 1.4, support: 1 },
    Necromancer: { caster: 2.5, minion: 3, control: 2, support: 2, healer: 0.6 },
    Mesmer: { control: 3, caster: 2.4, support: 1.2 },
    Elementalist: { caster: 3, control: 1.5, protector: 1 },
    Assassin: { physical: 3, control: 1 },
    Ritualist: { support: 3, healer: 2.6, protector: 2, caster: 2 },
    Paragon: { support: 3, physical: 2, healer: 1.4 },
    Dervish: { physical: 3, healer: 1, support: 1 },
  };
  const HERO_LIMIT_DEFAULT = { Warrior: 4, Ritualist: 2 }; // others 3
  const HEROES = {
    Warrior: ['Koss', 'Goren', 'Jora'], Ranger: ['Acolyte Jin', 'Margrid the Sly', 'Pyre Fierceshot'],
    Monk: ['Dunkoro', 'Tahlkora', 'Ogden Stonehealer'], Necromancer: ['Master of Whispers', 'Olias', 'Livia'],
    Mesmer: ['Norgu', 'Gwen'], Elementalist: ['Acolyte Sousuke', 'Zhed Shadowhoof', 'Vekk'],
    Assassin: ['Zenmai', 'Anton'], Ritualist: ['Xandra'], Paragon: ['General Morgahn', 'Hayda', 'Keiran Thackeray'],
    Dervish: ['Melonni', 'Kahmu', 'M.O.X.'],
  }; // Razah can take any primary profession and fills one gap.
  const WEAPON = { 'Bow attack': 'bow', 'Axe attack': 'axe', 'Hammer attack': 'hammer', 'Sword attack': 'sword', 'Spear attack': 'spear', 'Scythe attack': 'scythe', 'Lead attack': 'daggers', 'Off-hand attack': 'daggers', 'Dual attack': 'daggers', 'Melee attack': 'melee', 'Ranged attack': 'ranged' };
  const MELEE = new Set(['axe', 'hammer', 'sword', 'scythe', 'daggers']);
  const RANGED = new Set(['bow', 'spear']);
  // Weapon attributes: the official game wiki (Axe Mastery, Hammer Mastery, Swordsmanship,
  // Dagger Mastery, Scythe Mastery, Spear Mastery, Marksmanship). Martial primaries may
  // use a secondary's weapon line; caster primaries are unchanged.
  const WEAPON_ATTR = { 'Axe Mastery': 'axe', 'Hammer Mastery': 'hammer', Swordsmanship: 'sword', 'Dagger Mastery': 'daggers', 'Scythe Mastery': 'scythe', 'Spear Mastery': 'spear', Marksmanship: 'bow' };
  const ATTR_OF_WEAPON = {}; for (const a in WEAPON_ATTR) ATTR_OF_WEAPON[WEAPON_ATTR[a]] = a;
  // v420.69.33: specific weapon-attack skill types require this attribute on the bar.
  const ATTACK_TYPE_ATTR = {
    'Sword attack': 'Swordsmanship', 'Axe attack': 'Axe Mastery', 'Hammer attack': 'Hammer Mastery',
    'Bow attack': 'Marksmanship', 'Spear attack': 'Spear Mastery', 'Scythe attack': 'Scythe Mastery',
    'Lead attack': 'Dagger Mastery', 'Off-hand attack': 'Dagger Mastery', 'Dual attack': 'Dagger Mastery'
  };
  const MARTIAL_PROFS = new Set(['Warrior', 'Ranger', 'Assassin', 'Paragon', 'Dervish']);
  const CASTER_PROFS = new Set(['Monk', 'Necromancer', 'Mesmer', 'Elementalist', 'Ritualist']);
  const MARTIAL_DEFAULT = { Warrior: 'sword', Ranger: 'bow', Assassin: 'daggers', Paragon: 'spear', Dervish: 'scythe' };
  // Stances (skill type "Stance" only). Several commonly named skills are not stances in the data and must
  // not be treated as such: Bull's Strike (Melee attack), Shadow Form (Enchantment), Way of the Fist (does
  // not exist; Way of the Assassin is the elite Critical Strikes stance), Dwayna's Kiss (Monk spell),
  // Sand Shards (Flash Enchantment), Aggressive Refrain (Echo), Defensive Anthem (Chant), Arcane Echo
  // (Enchantment). Paragons have no Stance-typed skills; they only get a stance from a secondary profession.
  const isStanceSkill = s => s && s.t === 'Stance';
  const STANCE_PREFER = {
    Warrior: ['Frenzy', 'Flail', "Gladiator's Defense", 'Shield Stance', 'Defensive Stance', 'Burst of Aggression', 'Tiger Stance', "Soldier's Stance", 'Berserker Stance', 'Rush'],
    Ranger: ['Lightning Reflexes', 'Escape', 'Whirling Defense', 'Dodge', 'Storm Chaser', "Expert's Dexterity", 'Natural Stride'],
    Assassin: ['Way of the Assassin', 'Flashing Blades', 'Smoke Powder Defense', 'Unseen Fury', 'Dark Escape', 'Dash', 'Deadly Paradox'],
    Dervish: ['Heart of Fury', 'Pious Fury', 'Pious Haste', 'Pious Concentration'],
    Mesmer: ['Mantra of Recovery', 'Mantra of Earth', 'Mantra of Flame', 'Mantra of Frost', 'Mantra of Lightning', 'Mantra of Resolve', 'Mantra of Concentration', 'Hex Breaker', 'Distortion'],
    Elementalist: ['Mantra of Earth', 'Mantra of Flame', 'Mantra of Frost', 'Mantra of Lightning', 'Mantra of Recovery']
  };
  const STANCE_SHIELD = new Set(['Shield Stance']);
  const SHIELD_LINES = new Set(['sword', 'axe', 'spear']);
  function endsOnAttack(s) { return /ends if you (attack|successfully hit)/i.test(s.d || ''); }
  // v31: 'protection' and 'aoe' are gone (too broad). PROT = real defense: block / damage_reduction / prevent_or_negate.
  // Area damage is aoe_damage_foes; area degen counts with aoe_condition_foes + degen_apply.
  function isProt(s) { return s.f.has('block') || s.f.has('damage_reduction') || s.f.has('prevent_or_negate'); }
  function isAoeDamage(s) { return s.f.has('aoe_damage_foes') || (s.f.has('aoe_condition_foes') && s.f.has('degen_apply')); }
  function isCombatStance(s) {
    if (!isStanceSkill(s) || endsOnAttack(s) || s.n === 'Deadly Paradox') return false;
    if (/^Mantra of (Earth|Flame|Frost|Lightning)$/.test(s.n)) return false;
    return s.f.has('ias') || isProt(s) || s.f.has('cc_immunity') || s.f.has('interrupt') || s.f.has('speed_cast_recharge');
  }
  function stanceDurationAt(s, rank) {
    const row = (s.pg || []).find(f => f && /duration/i.test(f[0] || ''));
    if (row && row[1] && row[1][rank] != null && row[1][rank] !== '') return +row[1][rank];
    const m = /For (\d+(?:\.\d+)?) seconds/i.exec(s.d || '');
    return m ? +m[1] : null;
  }
  function stanceWorksUninvested(s) {
    if (!s.realAttr) return true;
    const d0 = stanceDurationAt(s, 0);
    return d0 == null || d0 >= 4;
  }
  function stanceKind(s) {
    if (s.f.has('ias')) return 'ias';
    if (s.f.has('block') || s.f.has('damage_reduction')) return 'block'; // v31: anti_melee (blind/weakness on foes) is not a block stance
    if (s.f.has('speed_boost')) return 'ims';
    if (s.f.has('speed_cast_recharge')) return 'haste';
    if (s.f.has('interrupt')) return 'anti_interrupt';
    if (/^Mantra of (Earth|Flame|Frost|Lightning)$/.test(s.n)) return 'elem_mantra';
    return 'other';
  }
  function stancePairConflict(a, b) {
    if (stanceKind(a) === stanceKind(b)) return 'same';
    const combat = new Set(['ias', 'block', 'haste', 'anti_interrupt', 'elem_mantra']);
    if (combat.has(stanceKind(a)) && combat.has(stanceKind(b))) return 'overwrite';
    return 'situational';
  }
  function stanceWhy(s) {
    const named = {
      Frenzy: 'gives 33% faster attacks for 8 seconds, but you take more damage',
      Flail: 'gives 33% faster attacks, but you move 33% slower',
      "Gladiator's Defense": 'blocks 75% of attacks and damages melee attackers who are blocked',
      'Shield Stance': 'blocks 75% of attacks while you wield a shield',
      'Defensive Stance': 'blocks 75% of melee and projectile attacks and can return adrenaline',
      'Lightning Reflexes': 'gives 33% faster attacks and a 75% chance to block',
      Escape: 'is an elite stance that speeds movement and blocks attacks',
      'Whirling Defense': 'blocks attacks and damages foes when you block a projectile',
      Dodge: 'speeds movement and blocks projectiles, but ends if you attack',
      'Storm Chaser': 'speeds movement and returns energy when you take elemental damage',
      'Deadly Paradox': 'speeds Assassin skill activation and recharge, but disables attack skills',
      'Way of the Assassin': 'increases dagger attack speed and critical-hit chance',
      'Flashing Blades': 'blocks attacks while you are attacking and damages blockers',
      'Dark Escape': 'speeds movement and halves damage, but ends if you hit with an attack',
      Dash: 'is a brief 50% speed boost',
      'Smoke Powder Defense': 'halves the next hit you take and blinds adjacent foes',
      'Unseen Fury': 'blinds adjacent foes and stops blinded foes from blocking you',
      'Heart of Fury': 'is an adrenal stance that increases attack speed',
      'Pious Fury': 'increases attack speed and can last longer if a Dervish enchantment is removed',
      'Pious Haste': 'speeds movement, more so if a Dervish enchantment is removed',
      'Pious Concentration': 'prevents interrupts at the cost of a Dervish enchantment',
      'Mantra of Recovery': 'makes your spells recharge 33% faster',
      'Mantra of Earth': 'reduces earth damage and returns energy when you take it',
      'Mantra of Flame': 'reduces fire damage and returns energy when you take it',
      'Mantra of Frost': 'reduces cold damage and returns energy when you take it',
      'Mantra of Lightning': 'reduces lightning damage and returns energy when you take it',
      'Mantra of Resolve': 'prevents interrupts at an energy cost',
      'Mantra of Concentration': 'blocks the next interrupt',
      'Hex Breaker': 'can block or echo the next hex',
      Distortion: 'provides a block chance that costs energy',
      "Soldier's Stance": 'blocks attacks and gives 33% faster attacks while under a shout or chant',
      'Burst of Aggression': 'is a short Strength stance that increases attack speed',
      'Tiger Stance': 'increases attack speed',
      'Berserker Stance': 'increases attack speed and adrenaline gain',
      Rush: 'is an adrenal movement-speed stance',
      "Expert's Dexterity": 'increases attack speed and Marksmanship'
    };
    if (named[s.n]) return named[s.n];
    const bits = [];
    if (s.f.has('ias')) bits.push('increases attack speed');
    if (s.f.has('block')) bits.push('helps you block');
    if (s.f.has('damage_reduction')) bits.push('reduces damage taken');
    if (s.f.has('speed_boost')) bits.push('increases movement speed');
    if (s.f.has('speed_cast_recharge')) bits.push('speeds skill activation or recharge');
    if (s.f.has('energy_self')) bits.push('can return energy');
    if (s.f.has('interrupt')) bits.push('prevents or answers interrupts');
    return bits.length ? bits.join(' and ') : 'is a self-maintained stance';
  }
  function wantsStance(m) {
    if (MARTIAL_PROFS.has(m.primary)) return true;
    if (m.primary === 'Mesmer' && ['caster', 'control', 'support', 'physical'].includes(m.role)) return true;
    if (m.secondary === 'Mesmer' && ['caster', 'control'].includes(m.role)) return true;
    return false;
  }
  function memberWeaponLine(m, bar) { return m._weaponLine || chooseWeapon(m, bar || m.bar || []); }
  function stanceAttrLikelyInvested(m, bar, attr) {
    if (!attr) return true;
    if (attr === PRIMARY[m.primary] || attr === m.preferredMainAttr || attr === m.secMod) return true;
    if (WEAPON_ATTR[attr]) return true;
    return (bar || []).some(s => s.realAttr === attr);
  }
  function stanceSuitable(m, bar, s) {
    if (!isStanceSkill(s) || s.title) return false;
    if (s.n === 'Deadly Paradox' && (m.role === 'physical' || (bar || []).some(x => x.isAttack))) return false;
    // Kite/run stances that end when you attack are not the combat stance a physical bar needs first.
    if (endsOnAttack(s) && m.role === 'physical' && !(bar || []).some(isStanceSkill)) return false;
    if (STANCE_SHIELD.has(s.n)) {
      const w = memberWeaponLine(m, bar);
      if (w && !SHIELD_LINES.has(w)) return false;
    }
    if (CASTER_PROFS.has(m.primary) && m.role !== 'physical' && s.p !== 'Mesmer') return false;
    return true;
  }
  function stanceScore(m, s, bar) {
    let v = fit(s, m.role);
    if ((STANCE_PREFER[m.primary] || []).includes(s.n) || (STANCE_PREFER[m.secondary] || []).includes(s.n)) v += 3; // same value for either profession (Aaron)
    if (s.f.has('ias') && m.role === 'physical') v += 2;
    if (isProt(s) && !endsOnAttack(s)) v += 1.2;
    if (s.f.has('speed_boost') && !endsOnAttack(s)) v += 0.8;
    if (endsOnAttack(s)) v += m.role === 'physical' ? -3 : 0.8;
    if (s.realAttr === PRIMARY[m.primary]) v += 1.4;
    if (m.preferredMainAttr && s.realAttr === m.preferredMainAttr) v += 2;
    if (s.ad && (PIPS[m.primary] || 4) <= 2) v += 0.7;
    if ((s.en || 0) >= 10 && (PIPS[m.primary] || 4) <= 2) v -= 1.2;
    if (!stanceWorksUninvested(s) && !stanceAttrLikelyInvested(m, bar, s.realAttr)) v -= 2.5;
    if (s.n === 'Deadly Paradox' && (m.role === 'physical' || (bar || []).some(x => x.isAttack))) v -= 10;
    if (s.n === 'Flurry') v -= 0.4;
    if (/^Mantra of (Earth|Flame|Frost|Lightning)$/.test(s.n) && (m.primary === 'Elementalist' || (m.secondary === 'Mesmer' && m.role === 'caster'))) v += 2.5;
    if (s.title) v -= 8;
    return v;
  }
  function suitableStances(m, bar, P) { return P.filter(s => stanceSuitable(m, bar, s) && !bar.includes(s)); }
  // PvE-only skills: role hints from their skill text (the tagger misses many title-track skills).
  const PVE_HINT = {
    // E26: Illusionary Weaponry turns every melee swing into its own damage, so it is the bar's physical engine.
    'Illusionary Weaponry': { physical: 3 },
    '"Finish Him!"': { physical: 2, caster: 1 }, 'Feel No Pain': { physical: 1.5 }, '"I Am Unstoppable!"': { physical: 1.5 },
    '"You Are All Weaklings!"': { physical: 1.5, control: 1.5 }, '"Dodge This!"': { physical: 1.5 }, '"I Am the Strongest!"': { physical: 2 },
    'Asuran Scan': { physical: 1.5, caster: 1.5 }, 'Mental Block': { caster: 1, control: 1, healer: 1 }, 'Pain Inverter': { caster: 2, control: 1.5 },
    'Air of Superiority': { caster: 1, physical: 1 }, 'Smooth Criminal': { control: 2 }, Technobabble: { control: 2, caster: 1 },
    Mindbender: { caster: 1 }, 'Great Dwarf Weapon': { support: 2, physical: 1 }, 'Great Dwarf Armor': { protector: 2, healer: 1.5 },
    '"By Ural\'s Hammer!"': { support: 1.5, healer: 1 }, '"Don\'t Trip!"': { support: 1.5, protector: 1 },
    'Ebon Battle Standard of Courage': { protector: 2, support: 2 }, 'Ebon Battle Standard of Honor': { support: 2, physical: 1.5 },
    'Ebon Battle Standard of Wisdom': { support: 2, caster: 1.5 }, 'Summon Mursaat': { caster: 2, control: 1 }, 'Summon Ruby Djinn': { caster: 2 },
    'Summon Naga Shaman': { caster: 2 }, 'Summon Ice Imp': { caster: 1.5, control: 1 }, Necrosis: { caster: 2 }, 'Soul Taker': { caster: 2.5, minion: 1 },
    'Over the Limit': { caster: 3 }, Intensity: { caster: 2.5 }, 'Seed of Life': { healer: 3 }, 'Selfless Spirit': { protector: 2.5 },
    'Judgment Strike': { physical: 2 }, 'Heroic Refrain': { support: 3 }, '"There\'s Nothing to Fear!"': { protector: 3 },
    'Spear of Fury': { physical: 2 }, 'Triple Shot': { physical: 2.5 }, '"Together as One!"': { support: 3, physical: 1 }, Vampirism: { caster: 2 },
    'Summon Spirits': { support: 1 }, 'Weapons of Three Forges': { support: 3 }, 'Whirlwind Attack': { physical: 2.5 }, '"Save Yourselves!"': { protector: 2.5, support: 1.5 },
    'Seven Weapons Stance': { physical: 3 }, 'Critical Agility': { physical: 2 }, 'Shadow Sanctuary': { physical: 1.5 }, 'Shadow Theft': { physical: 2.5, control: 1 },
    'Aura of Holy Might': { physical: 2 }, 'Eternal Aura': { physical: 1, healer: 1 }, 'Vow of Revolution': { physical: 2.5 }, 'Elemental Lord': { caster: 2.5 },
    'Ether Nightmare': { control: 2.5, caster: 1.5 }, 'Cry of Pain': { control: 2.5, caster: 1.5 }, 'Time Ward': { support: 2.5, control: 1 }, 'Signet of Corruption': { caster: 1.5, control: 1 },
    Winds: { protector: 1.5, control: 1 }, 'Dwarven Stability': { physical: 1 }, 'A Touch of Guile': { control: 1.5 }, 'Club of a Thousand Bears': { physical: 1.5, control: 1.5 },
    'Sneak Attack': { physical: 1.5 }, 'Deft Strike': { physical: 1.5 }, '"You Move Like a Dwarf!"': { control: 1.5 }, "Lightbringer's Gaze": { caster: 2, control: 1 },
    'Lightbringer Signet': { caster: 1, support: 1 }, 'Signet of Infection': { control: 1 }, 'Brawling Headbutt': { physical: 1, control: 1.5 }, 'Ear Bite': { physical: 1 },
    'Low Blow': { physical: 1 }, "Alkar's Alchemical Acid": { caster: 1.5 }, 'Breath of the Great Dwarf': { healer: 2, support: 1.5 }, 'Ebon Escape': { healer: 1.5 },
    'Ebon Vanguard Assassin Support': { caster: 2, physical: 1 }, 'Ebon Vanguard Sniper Support': { caster: 2, physical: 1 }, 'Light of Deldrimor': { support: 0.5 },
    'Snow Storm': { caster: 2 }, 'Drunken Master': { physical: 1 }, 'Black Powder Mine': { control: 2 }, 'Weakness Trap': { control: 1.5 }, 'Radiation Field': { caster: 1.5, control: 1 },
    'Tryptophan Signet': { control: 0.5 },
  };
  // Excluded: no combat effect, or they replace the whole bar (transformations), or need a pet the engine does not model.
  // Pet skills (pet attacks and skills that act on "your pet"/"animal companion", plus Charm Animal and Never Rampage
  // Alone) are kept but only used when settings.pets is on (default off = previous behavior: no pet skills).
  const EXCLUDE = new Set(['Signet of Capture', 'Ursan Blessing', 'Volfen Blessing', 'Raven Blessing']);
  const isPetSkill = s => s.t === 'Pet attack' || /\byour (animal companion|pet)\b|\banimal companions?\b/i.test(s.d);
  // A pet only travels with you while Charm Animal or Comfort Animal is equipped (Charm Animal skill text).
  const PET_ANCHOR = new Set(['Charm Animal', 'Comfort Animal']);
  const PET_OPTIONAL = new Set(['"Together as One!"']); // also works on party members near you, no pet needed
  const needsPet = s => s.pet && !s.anchor && !PET_OPTIONAL.has(s.n);

  // ---------- RNG ----------
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ---------- skill model ----------
  let DB = null;
  // opts.legacyTags: keep the v420.69-1 tags exactly. Otherwise skills the tagger gave a damage type (dmg_elemental,
  // dmg_holy, dmg_armor_ignoring, ...) but not the generic 'damage' tag get it too: 158 skills, e.g. Fireball,
  // Meteor Shower, Chain Lightning, Impale, Mind Blast, which casters could not use as damage before.
  // Aaron's rule: Unyielding Aura is used as a resurrection (cast, then end it to raise an ally), so the energy model
  // does not charge it maintained-enchantment upkeep. The data keeps up=true (the wiki shows -1 upkeep) for the tooltip.
  // v31 (Aaron): every "While you maintain this enchantment" skill costs -1 energy pip while held, EXCEPT Unyielding
  // Aura (Aaron confirmed again on v31: it is cast and ended to res, so it never counts against regen).
  const NO_UPKEEP_CHARGE = new Set(['Unyielding Aura']);
  const chargesUpkeep = s => !!s.up && !NO_UPKEEP_CHARGE.has(s.n);
  // v31 upkeep model: base regeneration in pips (Monk 4 per Aaron; W/P 2 per Aaron's Warrior example; Ranger 3; the
  // other casters and A/D 4, the engine's existing PIPS table) minus 1 pip per maintained enchantment on the bar.
  // 0 pips is a stalled bar (only OK with a real energy answer); below 0 never ships.
  function upkeepPips(bar) { return (bar || []).filter(s => s && chargesUpkeep(s)).length; }
  function basePips(m) { return (m && PIPS[m.primary]) || 4; }
  function netRegenPips(m, bar) { return basePips(m) - upkeepPips(bar || (m && m.bar)); }
  // A real energy answer: Blessed Signet (pays per maintained enchantment) or another skill that gives YOU energy
  // and is not itself a maintained enchantment.
  function hasEnergyAnswer(bar) {
    return (bar || []).some(s => s && !chargesUpkeep(s) && ((s.f && s.f.has('energy_self')) || /enchantments? you are maintaining/i.test(s.d || '')));
  }
  function upkeepIssue(m, bar) {
    const net = netRegenPips(m, bar);
    if (net < 0) return { level: 'error', net, text: 'energy regeneration ' + net + ' pips (' + upkeepPips(bar) + ' maintained enchantments on ' + basePips(m) + ' base pips)' };
    if (net === 0 && !hasEnergyAnswer(bar)) return { level: 'warn', net, text: 'energy regeneration stalls at 0 pips (' + upkeepPips(bar) + ' maintained enchantments) with no energy answer' };
    return null;
  }
  // v420.69.42: per-profession strength calibration. Skills that community-proven bars use were rated about this much
  // lower (or higher) than the average for their profession's batch of ratings, so the ratings are shifted to match.
  const POW_CAL = { Ranger: 0.44, Paragon: 0.44, Warrior: 0.25, Elementalist: 0.15, Assassin: 0.02, Dervish: 0.05, Monk: 0.06, Mesmer: -0.16, Ritualist: -0.17, Necromancer: -0.18 };
  function init(skills, opts) {
    opts = opts || {};
    DB = { all: [], byProf: {} }; NAME_IX = null; COMM_SUBS = null;
    for (const s of skills) {
      if (EXCLUDE.has(s.n)) continue;
      const k = Object.assign({}, s);
      k.pet = isPetSkill(s); k.anchor = PET_ANCHOR.has(s.n);
      k.f = new Set(s.f); if (k.pet) k.f.delete('resurrection'); // pet skills only resurrect the pet
      if (BANNED.has(s.n)) { k.f = new Set(); k.pr = []; k.co = []; k.r = []; } // never brought: it counts toward nothing
      if (!opts.legacyTags && s.f.some(x => /^dmg_/.test(x))) k.f.add('damage');
      k.type = s.type || skillTypeFromT(s.t);
      k.subtype = s.subtype || s.t;
      k.target = s.target || null;
      k.effects = new Set(s.effects || []);
      k.mechanics = new Set(s.mechanics || []);
      k.family = s.family || null;
      k.isAttack = /attack/i.test(s.t); k.weapon = WEAPON[s.t] || null;
      k.title = /rank$/.test(s.a) && s.a !== 'No Attribute';
      k.realAttr = (s.a && s.a !== 'No Attribute' && !k.title) ? s.a : null;
      k.spirit = /ritual/i.test(s.t) && s.pr.includes('spirit');
      k.hard = HARD_RE.filter(([re]) => re.test(s.d)).map(x => x[1]);
      k.co = s.co.filter(x => !(x === 'hexed' && k.f.has('hex_removal')) && !(x === 'any_condition' && k.f.has('condition_removal')));
      k.load = (s.en || 0) / Math.max(s.rc || 0, 4) + (chargesUpkeep(s) ? 0.33 : 0);
      k.tg = s.tg || null; k.pow = s.tg ? Math.max(1, Math.min(5, s.tg.pow + (POW_CAL[s.p] || 0))) : 2.5; // v420.69.42 synergy tags (data/tags.js), calibrated
      DB.all.push(k); (DB.byProf[s.p] = DB.byProf[s.p] || []).push(k);
    }
    DB.byId = new Map();
    for (const s of DB.all) {
      if (s.g) DB.byId.set(s.g, s);
      if (s.k) DB.byId.set(s.k, s);
    }
    loadSkillPrior();
    return DB;
  }
  function fit(s, role) {
    const f = s.f; let v = 0;
    if (role === 'healer') { if (f.has('heal_ally') || f.has('heal_party')) v += 3; if (s.r.includes('healer') && !f.has('self_only')) v += 0.8; if (f.has('condition_removal') || f.has('hex_removal')) v += 1; if (f.has('protect_others')) v += 0.8; if (f.has('regen') && !f.has('self_only')) v += 0.5; }
    else if (role === 'protector') { if (f.has('protect_others')) v += 3; if (s.r.includes('protector')) v += 0.8; if (f.has('heal_ally')) v += 1; if (f.has('hex_removal') || f.has('condition_removal')) v += 1; }
    else if (role === 'physical') { if (s.isAttack) v += f.has('damage') ? 3 : 2; if (f.has('ias')) v += 2; if (f.has('adrenaline_gain')) v += 0.8; if (s.isAttack && (f.has('condition_apply') || f.has('knockdown'))) v += 0.6; if (!s.isAttack && f.has('damage') && f.has('self_only')) v += 1.2; if (f.has('weapon_spell') && f.has('damage')) v += 0.5; }
    else if (role === 'caster') { if (!s.isAttack && f.has('damage')) { v += 2.5; if (f.has('aoe_damage_foes')) v += 0.5; if (f.has('dmg_armor_ignoring')) v += 0.4; } if (f.has('degen_apply')) v += 1.4; if (f.has('hex_apply') && f.has('damage')) v += 0.4; }
    else if (role === 'control') { if (f.has('interrupt')) v += 2.5; if (!s.isAttack && f.has('condition_apply')) v += 0.8; if (f.has('degen_apply')) v += 0.6; if (f.has('hex_apply')) v += 1.5; if (f.has('anti_melee')) v += 1.4; if (f.has('anti_caster')) v += 1.4; if (f.has('energy_denial')) v += 1.4; if (f.has('enchant_removal')) v += 1; if (f.has('knockdown')) v += 1; if (f.has('snare')) v += 0.8; }
    else if (role === 'support') { if (f.has('energy_battery')) v += 3; /* v31: no heal / protect credit on Support (it pulled Monk heal bars off Healer; healer rate 24/30 -> 10/30) */ if (s.r.includes('party_buffer')) v += 2; if (f.has('party_wide') && !f.has('damage')) v += 1.2; if (s.spirit) v += 2; if (f.has('weapon_spell')) v += 1.8; if (f.has('attribute_boost')) v += 0.8; if (f.has('speed_boost') && !f.has('self_only')) v += 0.6; if (s.pr.includes('shout_chant') && s.p === 'Paragon') v += 0.8; }
    else if (role === 'minion') { if (f.has('minion')) v += 3; if (f.has('corpse_exploit')) v += 1.2; if (!f.has('minion') && !s.isAttack) { if (f.has('damage')) v += 1.4; if (f.has('degen_apply')) v += 1; if (f.has('hex_apply')) v += 0.6; if (f.has('energy_self') || f.has('energy_battery')) v += 0.5; } /* v31: an MM's free slots carry spell pressure, not random filler */ if (s.n === 'Death Nova' || s.n === 'Taste of Death') v += 0.8; }
    const h = PVE_HINT[s.n]; if (h && h[role]) v = Math.max(v, h[role]);
    if (role === 'physical' || role === 'minion') { if (f.has('heal_self')) v += 0.5; if (f.has('stance') && isProt(s)) v += 0.4; if (s.t === 'Stance' && f.has('speed_boost')) v += 0.6; if (s.t === 'Stance' && !f.has('ias') && !isProt(s)) v += 0.5; }
    if (f.has('energy_self')) v += 0.4;
    if (f.has('self_only') && ['healer', 'protector', 'support'].includes(role) && !f.has('energy_self')) v -= 0.6;
    return Math.min(v, 4);
  }

  // ---------- strict-sequence (hard link) analysis ----------
  // Hard links come from the skill text: "Must follow a lead/off-hand/dual attack", "Must strike a knocked-down foe",
  // "Must strike a Hexed foe". Lead/off-hand/dual/knockdown links must be supplied by the same bar (hero AI cannot
  // coordinate them across bars); a hexed-foe link may be supplied by any party member (team supply breaks the link).
  const HARD_RE = [[/must follow an? lead attack/i, 'lead'], [/must follow an? off-hand attack/i, 'offhand'], [/must follow an? dual attack/i, 'dual'], [/must strike a knocked-down foe/i, 'kd'], [/must strike a hexed foe/i, 'hexed']];
  // E29: a skill whose text says it "counts as" a lead, off-hand or dual attack (Iron Palm, Dancing Daggers, Mantis
  // Touch, Palm Strike) sets up the next step of the chain like one.
  const COUNTS_AS_RE = { lead: /counts as an? lead attack/i, offhand: /counts as an? off-hand attack/i, dual: /counts as an? dual attack/i };
  function produces(s, st) { return st === 'lead' ? (s.t === 'Lead attack' || COUNTS_AS_RE.lead.test(s.d || '')) : st === 'offhand' ? (s.t === 'Off-hand attack' || COUNTS_AS_RE.offhand.test(s.d || '')) : st === 'dual' ? (s.t === 'Dual attack' || COUNTS_AS_RE.dual.test(s.d || '')) : st === 'kd' ? s.pr.includes('knocked_down') : st === 'hexed' ? s.f.has('hex_apply') : false; }
  function chainInfo(bar, teamHex) {
    const memo = new Map();
    const depthOf = (s, seen) => {
      let best = 1;
      for (const st of s.hard) {
        if (st === 'hexed' && teamHex) continue;
        const ps = bar.filter(p => p !== s && !seen.has(p) && produces(p, st));
        let ok = -1; for (const p of ps) { const d = depthOf(p, new Set([...seen, s])); if (d > 0) ok = Math.max(ok, d); }
        if (ok < 0) return -99;
        best = Math.max(best, (st === 'hexed' ? 0 : 1) + ok);
      }
      return best;
    };
    let depth = 1; const dead = [];
    for (const s of bar) { const d = depthOf(s, new Set()); if (d < 0) dead.push(s.n); else depth = Math.max(depth, d); }
    return { depth, dead };
  }
  const isChainy = s => s.hard.length || ['Lead attack', 'Off-hand attack', 'Dual attack'].includes(s.t) || s.pr.includes('knocked_down');
  // "Must follow a Dual Attack" (Moebius Strike, Assault Enchantments) plus the dual's own off-hand/lead
  // requirement is a 3-step chain, which the depth limit never allows. Do not pick those as the elite.
  const eliteViable = s => !s.hard.includes('dual');

  // ---------- bar context ----------
  // ---------- user rule: weapon-handle mod "+5 to the secondary profession's primary attribute" ----------
  // Mechanics reference (GWW "Of the (Profession)" weapon upgrade, rank 4...5, PvE): effects at rank 5 quoted below.
  // The user's rule fixes the rank at 5, restricts it to the SECONDARY profession's primary attribute, and puts it in the
  // weapon handle. No attribute points are spent and the rank is NOT written into the template code.
  const SECMOD_EFFECT = {
    Strength: '+5% armor penetration on attack skills that do not already have armor penetration',
    Expertise: 'attack, touch, ritual and Ranger skills cost 20% less energy',
    'Divine Favor': '+16 healing to the ally whenever you cast a Monk spell on them',
    'Soul Reaping': '+5 energy whenever a creature in range dies (max 3 times per 15 s)',
    'Fast Casting': 'spells and signets activate 21% faster (non-Mesmer skills under 2 s unaffected); Mesmer spells recharge 15% faster',
    'Energy Storage': '+15 maximum energy',
    'Critical Strikes': '+5% critical hit chance; critical hits give +1 energy',
    'Spawning Power': 'weapon spells last 20% longer; summoned creatures have 20% more health',
    Leadership: '+2 energy when you use a shout or chant that affects an ally',
    Mysticism: 'Dervish enchantments cost 20% less energy; +5 armor while enchanted',
  };
  const HANDLE = { axe: 'Axe Grip', sword: 'Sword Pommel', hammer: 'Hammer Grip', daggers: 'Dagger Handle', scythe: 'Scythe Grip', bow: 'Bow Grip', ranged: 'Bow Grip', spear: 'Spear Grip', staff: 'Staff Wrapping', wand: 'Wand Wrapping', melee: 'Weapon handle' };
  // Touch-range skills (data field rg: 'touch', from the wiki's Category:Touch ranged skills). The type field keeps the
  // in-game type (Skill, Spell, Signet...). Expertise lowers the cost of all touch skills (wiki: Expertise, Touch skill).
  const isTouch = s => s.rg === 'touch';
  const isShoutChant = s => /^(Shout|Chant)/i.test(s.t);
  const isSpell = s => /spell/i.test(s.t);
  function modLoadMul(m, s) {
    if (m.secMod === 'Expertise' && (s.isAttack || s.p === 'Ranger' || /ritual/i.test(s.t) || isTouch(s))) return 0.8;
    if (m.secMod === 'Mysticism' && s.p === 'Dervish' && /enchantment/i.test(s.t)) return 0.8;
    return 1;
  }
  function modBudget(m, bar) {
    switch (m.secMod) {
      case 'Soul Reaping': return 0.35;
      case 'Energy Storage': return 0.25;
      case 'Critical Strikes': return bar.some(x => x.isAttack) ? 0.15 : 0;
      case 'Leadership': return Math.min(0.4, bar.filter(isShoutChant).length * 0.1);
      default: return 0;
    }
  }
  function modSkillBonus(m, s) {
    switch (m.secMod) {
      case 'Divine Favor': return s.p === 'Monk' && isSpell(s) && (fit(s, 'healer') || fit(s, 'protector')) ? 0.4 : 0;
      case 'Strength': return s.isAttack ? 0.2 : 0;
      case 'Critical Strikes': return s.isAttack ? 0.2 : 0;
      case 'Fast Casting': return isSpell(s) && (s.p === 'Mesmer' || (s.ac || 0) >= 2) ? 0.3 : 0;
      case 'Spawning Power': return s.spirit || s.f.has('weapon_spell') || s.f.has('minion') ? 0.4 : 0;
      case 'Leadership': return isShoutChant(s) ? 0.4 : 0;
      case 'Mysticism': case 'Expertise': return modLoadMul(m, s) < 1 ? 0.3 : 0;
      default: return 0;
    }
  }
  const barLoad = (m, bar) => bar.reduce((a, x) => a + x.load * modLoadMul(m, x), 0);

  // ---------- damage / energy quality (v420.69-9) ----------
  const FIGHT_S = 20;
  let QUALITY_GEN = true;
  const BASE_ENERGY = 20;
  // Energy from the primary profession's basic armor (wiki: Energy, Basic armor): Warrior +0; Ranger, Assassin and
  // Dervish +5; Paragon, Elementalist, Monk, Mesmer, Necromancer and Ritualist +10. Pips are in PIPS.
  const ARMOR_ENERGY = { Warrior: 0, Ranger: 5, Assassin: 5, Dervish: 5 };
  const PIP_RATE = 1 / 3;
  // A8: inherent maximum energy of a caster's off-hand focus (+12, attribute requirement) and of a staff (+10).
  const FOCUS_ENERGY = 12, STAFF_ENERGY = 10;
  const DMG_LABEL = /^(?:\+ |Additional |Conditional |Maximum )?(?:Armor-ignoring |Piercing |Slashing |Shadow |Fire |Cold |Lightning |Earth |Holy )?Damage(?:\s*\([^)]+\))?$/i;
  const IGNORE_DMG_LABEL = /reduction|increased damage|%|if blocked/i;
  const COMBO_COND_STATES = ['bleeding', 'crippled', 'burning', 'weakness', 'deep wound', 'blind', 'poison', 'dazed', 'disease', 'cracked armor'];

  function pgAt(row, rank) {
    const arr = (row && row[1]) || [];
    if (!arr.length) return 0;
    const r = rank == null ? 12 : Math.max(0, Math.min(arr.length - 1, Math.round(rank)));
    const v = parseFloat(arr[r]);
    return isNaN(v) ? 0 : v;
  }
  function skillDirectDamage(s, rank) {
    let main = 0, extra = 0, steal = 0, degen = 0, dur = 0;
    for (const row of (s.pg || [])) {
      const lab = row[0] || '';
      if (IGNORE_DMG_LABEL.test(lab)) continue;
      const v = pgAt(row, rank);
      if (/^Health degeneration$/i.test(lab)) degen += v;
      else if (/^Life stealing$/i.test(lab)) steal += v;
      else if (/^Duration$/i.test(lab)) dur = Math.max(dur, v);
      else if (DMG_LABEL.test(lab)) {
        if (/^Additional |^Conditional /i.test(lab)) extra += v;
        else main += v;
      }
    }
    const degenDmg = degen * 2 * (dur || 10);
    return { hit: main + 0.5 * extra, steal, degen: degenDmg, total: main + 0.5 * extra + steal + degenDmg };
  }
  function skillDamageTypes(s) {
    const f = s.f, dmg = skillDirectDamage(s, 12);
    const typed = f.has('damage') || f.has('degen_apply') || f.has('dmg_elemental') || f.has('dmg_holy') || f.has('dmg_armor_ignoring') || s.isAttack || dmg.total > 0;
    const types = { spike: false, aoe: false, degen: false, armorIgnoring: false, physical: false, sustained: false, any: false };
    if (!typed) return types;
    if (!s.isAttack && dmg.total < 1 && !f.has('degen_apply') && !f.has('dmg_elemental') && !f.has('dmg_holy') && (f.has('heal_ally') || f.has('heal_party') || f.has('protect_others') || f.has('condition_removal') || f.has('hex_removal') || isProt(s))) return types;
    types.any = true;
    types.aoe = isAoeDamage(s) && (f.has('damage') || f.has('degen_apply') || f.has('dmg_elemental') || f.has('dmg_holy') || dmg.total > 0);
    types.degen = f.has('degen_apply') || dmg.degen > 0;
    types.armorIgnoring = f.has('dmg_armor_ignoring') || dmg.steal > 0;
    types.physical = !!(s.isAttack || (s.weapon && s.weapon !== 'staff' && s.weapon !== 'wand'));
    const rc = s.rc || 0;
    const bursty = dmg.hit >= 40 || rc >= 8 || (s.e && dmg.hit >= 25) || (f.has('knockdown') && (f.has('damage') || s.isAttack));
    types.spike = !types.degen && bursty && (!types.aoe || dmg.hit >= 60 || rc >= 7);
    types.sustained = !!(types.degen || ((f.has('damage') || s.isAttack) && rc > 0 && rc <= 5) || (s.isAttack && rc <= 8));
    return types;
  }
  function guessRank(m, attr) {
    if (!attr || !m) return 12;
    if (m.secMod && attr === m.secMod && !(m.attrs && m.attrs.some(a => a[0] === attr && a[1] > 0))) return 5;
    if (m.attrs) {
      // Attributes are solved (finalize): the real rank is the points spent plus gear, even when that is 0. The
      // estimates below are only for bars whose attributes are not solved yet.
      const b = (m.attrs.find(x => x[0] === attr) || [0, 0])[1];
      const bonus = (m.equip && m.equip.bonus && m.equip.bonus[attr]) || 0;
      return b + bonus;
    }
    if (m.preferredMainAttr === attr) return 16;
    if (PRIMARY[m.primary] === attr) return 14;
    return 12;
  }
  function hasAttrAccess(m, attr) {
    if (!m || !attr) return false;
    if (PRIMARY[m.primary] === attr || m.secMod === attr) return true;
    if (m.attrs && m.attrs.some(a => a[0] === attr && a[1] > 0)) return true;
    return false;
  }
  function energyCostMul(m, s) {
    if (!m || !s) return 1;
    if (hasAttrAccess(m, 'Expertise')) {
      const exp = guessRank(m, 'Expertise');
      if (exp && (s.isAttack || s.p === 'Ranger' || /ritual/i.test(s.t) || isTouch(s))) return Math.max(0, 1 - 0.04 * exp);
    }
    if (hasAttrAccess(m, 'Mysticism')) {
      const mys = guessRank(m, 'Mysticism');
      if (mys && s.p === 'Dervish' && /enchantment/i.test(s.t)) return Math.max(0, 1 - 0.04 * mys);
    }
    return 1;
  }
  function skillEfficiency(s, rank, mul) {
    const d = skillDirectDamage(s, rank == null ? 12 : rank).total;
    if (d <= 0) return { damage: 0, perEnergy: 0, perSecond: 0, score: 0 };
    const en = (s.en || 0) * (mul == null ? 1 : mul);
    const rc = Math.max(s.rc || 0, s.ac || 1, 1);
    return { damage: d, perEnergy: en > 0 ? d / en : d, perSecond: d / rc, score: en > 0 ? d / (en + rc * 0.5) : d / rc };
  }
  function isDefenseOrUtility(s) {
    const f = s.f;
    if (f.has('heal_self') || f.has('heal_ally') || f.has('heal_party') || isProt(s) || f.has('cc_immunity') || f.has('spell_hex_immunity') || f.has('protect_others')) return true;
    if (f.has('condition_removal') || f.has('hex_removal') || f.has('resurrection')) return true;
    if (f.has('energy_self') || f.has('energy_battery')) return true;
    if (f.has('speed_boost') || f.has('interrupt') || f.has('enchant_removal')) return true;
    if (typeof isStanceSkill === 'function' && isStanceSkill(s)) return true;
    if (f.has('ias') && !s.isAttack) return true;
    return false;
  }
  function barDamageProfile(m, bar) {
    bar = bar || (m && m.bar) || [];
    const counts = { spike: 0, aoe: 0, degen: 0, armorIgnoring: 0, physical: 0, sustained: 0, any: 0 };
    let dmgSum = 0, effSum = 0, nEff = 0;
    for (const s of bar) {
      const t = skillDamageTypes(s);
      if (!t.any) continue;
      counts.any++;
      for (const k of ['spike', 'aoe', 'degen', 'armorIgnoring', 'physical', 'sustained']) if (t[k]) counts[k]++;
      const rank = s.realAttr ? guessRank(m, s.realAttr) : 12;
      const eff = skillEfficiency(s, rank, energyCostMul(m, s));
      dmgSum += eff.damage;
      if (eff.score) { effSum += eff.score; nEff++; }
    }
    const scores = { spike: counts.spike, aoe: counts.aoe, sustained: counts.sustained + counts.degen };
    const entries = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    let dominant = 'none';
    if (counts.any && entries[0][1] > 0) dominant = entries[0][1] === entries[1][1] ? 'mixed' : entries[0][0];
    const kinds = [];
    if (counts.spike) kinds.push('spike');
    if (counts.aoe) kinds.push('AoE');
    if (counts.degen) kinds.push('DoT/degen');
    else if (counts.sustained) kinds.push('sustained');
    if (counts.armorIgnoring) kinds.push('armor-ignoring');
    if (counts.physical) kinds.push('physical');
    return { counts, dominant, kinds, efficiency: nEff ? Math.round((effSum / nEff) * 10) / 10 : 0, damage: Math.round(dmgSum) };
  }
  const EGAIN_ROWS = new WeakMap(); // A8: the skill's energy-gain rows, found once per skill (energyBudget runs per evaluation)
  function energyGainOnSkill(s, rank) {
    let rows = EGAIN_ROWS.get(s);
    if (!rows) { rows = (s.pg || []).filter(row => /^(Energy gain|Max Energy gain|Energy stolen)$/i.test(row[0] || '')); EGAIN_ROWS.set(s, rows); }
    let best = 0;
    for (const row of rows) {
      // Only raw energy numbers (typically 1–15). Tables of 100+ are percents or mislabeled healing (Aura of Restoration).
      const v = pgAt(row, rank);
      if (v > 0 && v <= 30) best = Math.max(best, v);
    }
    return best;
  }
  // A8 (R4): how a skill is used in the fight window. Spirits (binding and nature rituals) and hexes are put down at
  // the start of every fight and again when ready, whatever else they are tagged with (Dissonance carries
  // 'interrupt', Union 'protect_others'). Heals, protection, removal, reactive interrupts and conditional skills are
  // cast on demand, a res rarely, everything else on most recharges.
  function energyDuty(s) {
    if (s.f.has('resurrection')) return { first: 0.15, duty: 0.15 };
    if (s.spirit || /ritual/i.test(s.t || '') || (s.f.has('hex_apply') && !s.f.has('heal_ally') && !s.f.has('heal_party'))) return { first: 1, duty: 0.85 };
    if (s.f.has('heal_ally') || s.f.has('heal_party') || s.f.has('protect_others') || s.f.has('condition_removal') || s.f.has('hex_removal') || s.f.has('interrupt') || s.f.has('heal_self') || s.f.has('conditional')) return { first: 0.5, duty: 0.5 };
    return { first: 1, duty: 0.85 };
  }
  // A8 (R4): casts in a fight of T seconds. The first cast comes at the start of the fight, so a 45 s recharge spirit
  // costs its full 25 energy in a 20 s fight (the old duty * T / recharge counted 0.38 of a Dissonance, about 9 energy).
  function fightCasts(s, T) {
    const d = energyDuty(s), rc = Math.max(s.rc || 0, s.ac || 0, 4);
    return d.first + d.duty * Math.max(0, T - rc) / rc;
  }
  // A8: energy a management skill saves or returns per use, where the skill text gives a number the data's 'Energy
  // gain' rows miss. Glyph of Lesser Energy / Glyph of Energy (next N spells cost X less), Soul Twisting (binding
  // rituals cost 15 less, minimum 5), Energy Tap / Energy Drain (2 or 3 energy per point the foe loses).
  // The skill text is parsed once per skill: { kind: 'spells' | 'binding' | 'drain', n, red, per, nRow, redRow }.
  const EMGMT = new WeakMap();
  function energyMgmtKind(s) {
    let k = EMGMT.get(s);
    if (k !== undefined) return k;
    const d = s.d || '', row = re => (s.pg || []).find(r => re.test(r[0] || '')) || null;
    let mt = /next (?:1\.\.\.)?(\d+)(?:\.\.\.\d+)? spell(?:\[s\]|s)?(?: does not cause Exhaustion and)? costs? (?:\d+\.\.\.)?(\d+)/i.exec(d);
    if (mt) k = { kind: 'spells', n: +mt[1], red: +mt[2], nRow: row(/^Spells affected$/i), redRow: row(/^Energy reduction$/i) };
    else if (/your Binding Rituals cost 15 less Energy \(minimum 5\)/i.test(d)) k = { kind: 'binding', n: 3, nRow: row(/^Binding Rituals$/i) };
    else if ((mt = /gain (\d) Energy for each point of Energy/i.exec(d)) && row(/^Energy loss$/i)) k = { kind: 'drain', per: +mt[1], redRow: row(/^Energy loss$/i) };
    else k = null;
    EMGMT.set(s, k);
    return k;
  }
  function energyMgmtOnSkill(s, rank, bar, m) {
    const k = energyMgmtKind(s);
    if (!k) return 0;
    if (k.kind === 'drain') return k.per * pgAt(k.redRow, rank);
    const n = Math.max(1, k.nRow ? pgAt(k.nRow, rank) : k.n);
    const costs = (bar || []).filter(x => x && x !== s && (x.en || 0) > 0 && (k.kind === 'spells' ? isSpell(x) : /binding ritual/i.test(x.t || '')))
      .map(x => (x.en || 0) * energyCostMul(m, x)).sort((a, b) => b - a).slice(0, n);
    if (k.kind === 'binding') return costs.reduce((a, c) => a + Math.max(0, Math.min(15, c - 5)), 0);
    const red = k.redRow ? pgAt(k.redRow, rank) : k.red;
    return costs.reduce((a, c) => a + Math.min(red, c), 0);
  }
  function energyBudget(m, bar, size) {
    bar = bar || (m && m.bar) || [];
    size = size || 8;
    const pips = PIPS[m.primary] || 4;
    let maxE = BASE_ENERGY;
    const parts = ['base 20'];
    const armorE = ARMOR_ENERGY[m.primary] ?? 10;
    if (armorE) { maxE += armorE; parts.push(m.primary + ' armor +' + armorE); }
    // A8: a caster's off-hand focus has +12 energy and a staff +10 (wiki: Energy, maximum energy table), not +5.
    if (m.equip) {
      const bonus = m.equip.energyBonus || 0;
      if (bonus) { maxE += bonus; parts.push('gear +' + bonus); }
      const w = String(m.equip.weapon || ''), oh = String(m.equip.offhand || '');
      if (/focus/i.test(oh)) { maxE += FOCUS_ENERGY; parts.push('focus +' + FOCUS_ENERGY); }
      else if (/staff/i.test(w)) { maxE += STAFF_ENERGY; parts.push('staff +' + STAFF_ENERGY); }
    } else {
      if (!['physical', 'minion'].includes(m.role)) { maxE += 8; parts.push('Radiant +8'); }
      if (m.secMod === 'Energy Storage') { maxE += 15; parts.push('Energy Storage handle +15'); }
      if (typeof chooseWeapon === 'function' && !chooseWeapon(m, bar)) { maxE += FOCUS_ENERGY; parts.push('focus +' + FOCUS_ENERGY); }
    }
    if (m.secMod !== 'Energy Storage' && hasAttrAccess(m, 'Energy Storage')) {
      const es = guessRank(m, 'Energy Storage');
      if (es) { maxE += 3 * es; parts.push('Energy Storage ' + es + ' +' + (3 * es)); }
    }
    const regen = pips * PIP_RATE * FIGHT_S;
    let income = maxE + regen;
    const incParts = ['start ' + Math.round(maxE), pips + ' pips +' + Math.round(regen)];
    if (hasAttrAccess(m, 'Soul Reaping')) {
      const sr = (m.secMod === 'Soul Reaping' && !(m.attrs && m.attrs.some(a => a[0] === 'Soul Reaping' && a[1] > 0))) ? 5 : guessRank(m, 'Soul Reaping');
      // Soul Reaping triggers on nearby deaths, at most 3 times per 15 s. Minions dying (and being re-raised) give a
      // minion master about one more trigger per fight than other bars get (v420.69.42).
      const triggers = bar.some(x => x && typeof isMinionMaking === 'function' && isMinionMaking(x)) ? 3 : 2;
      const got = triggers * sr;
      income += got; incParts.push('Soul Reaping +' + got);
    }
    if (hasAttrAccess(m, 'Leadership')) {
      const ld = (m.secMod === 'Leadership' && !(m.attrs && m.attrs.some(a => a[0] === 'Leadership' && a[1] > 0))) ? 5 : guessRank(m, 'Leadership');
      // Leadership: 2 energy per ally affected, capped at 1 energy per 2 ranks per shout/chant (wiki: Leadership).
      const perUse = Math.min(2 * Math.max(1, size - 1), Math.floor(ld / 2));
      let got = 0;
      for (const s of bar.filter(isShoutChant)) got += (FIGHT_S / Math.max(s.rc || 8, 5)) * perUse;
      got = Math.round(got);
      if (got) { income += got; incParts.push('Leadership +' + got); }
    }
    if (hasAttrAccess(m, 'Critical Strikes') && bar.some(s => s.isAttack)) {
      const cs = (m.secMod === 'Critical Strikes' && !(m.attrs && m.attrs.some(a => a[0] === 'Critical Strikes' && a[1] > 0))) ? 5 : guessRank(m, 'Critical Strikes');
      const swings = bar.filter(s => s.isAttack).reduce((a, s) => a + FIGHT_S / Math.max(s.rc || 2, 2), 0);
      // Energy per critical hit by rank (wiki: Critical Strikes): 0 below 3, then 1 / 2 / 3 / 4 at ranks 3 / 8 / 13 / 18.
      const perCrit = cs >= 18 ? 4 : cs >= 13 ? 3 : cs >= 8 ? 2 : cs >= 3 ? 1 : 0;
      const got = Math.round(swings * Math.min(0.55, 0.2 + 0.01 * cs) * perCrit);
      if (got) { income += got; incParts.push('Critical Strikes +' + got); }
    }
    let spend = 0, act = 0, nEn = 0, upkeep = 0, selfIn = 0;
    for (const s of bar) {
      if (chargesUpkeep(s)) upkeep += FIGHT_S * PIP_RATE;
      const en = s.en || 0;
      if (en <= 0 && !s.f.has('energy_self')) continue;
      if (en > 0) nEn++;
      const cost = en * energyCostMul(m, s);
      // A maintained enchantment is cast once and then held (its upkeep is counted above), not recast on recharge.
      // v420.69.42: on-demand skills (heals, protection, removal, interrupts) are not cast on every recharge, and a res
      // is cast rarely; everything else is used most of the time it is ready. A8: every skill used at the start of
      // the fight is paid in full once (fightCasts), so long-recharge spirits and elites count their real cost.
      const uses = s.up ? 1 : fightCasts(s, FIGHT_S);
      spend += cost * uses;
      act += (s.ac != null ? s.ac : 0.75) * uses;
      if (s.f.has('energy_self')) {
        const rank = guessRank(m, s.realAttr), listed = energyGainOnSkill(s, rank);
        const mgmt = listed ? 0 : energyMgmtOnSkill(s, rank, bar, m);
        const gain = listed || mgmt || Math.min(5, Math.max(2, Math.round(en * 0.5) || 3));
        // Situational returns (interrupt, enchant-strip, mantra end) do not fire on every GCD. A cost cut or drain the
        // skill text spells out (Glyph of Lesser Energy, Soul Twisting, Energy Tap) counts once per use, at most twice.
        selfIn += mgmt ? Math.min(gain * Math.max(1, uses), gain * 2, 40) : Math.min(gain * uses, gain * 2, 30);
      }
    }
    if (act > FIGHT_S && act > 0) { const sc = FIGHT_S / act; spend *= sc; selfIn *= sc; }
    spend += upkeep;
    income += selfIn;
    if (selfIn) incParts.push('self-return +' + Math.round(selfIn));
    return {
      maxEnergy: Math.round(maxE), pips, nEnergySkills: nEn,
      spend: Math.round(spend * 10) / 10,
      income: Math.round(income * 10) / 10,
      regen: Math.round(regen * 10) / 10,
      end: Math.round((income - spend) * 10) / 10,
      parts, incParts, upkeep: Math.round(upkeep * 10) / 10
    };
  }
  // A8: the party search gave a Sustainable bar +2.5 (+4 for a healer, protector or support) and a Tight one 0. With
  // the stricter model more bars sit near that line, and the step made the search trade bar quality (and a 4th
  // attribute line) for crossing it. A Tight bar now earns the bonus in proportion to how close its fight ends to the
  // Sustainable line (0 at the Burst-only line). The lines are the ones energyRating uses.
  function energyTightCredit(r, back) {
    const lo = -Math.max(12, r.maxEnergy * 0.3), hi = Math.max(4, r.maxEnergy * 0.12);
    return (back ? 4 : 2.5) * Math.max(0, Math.min(1, (r.end - lo) / Math.max(1, hi - lo)));
  }
  function energyRating(m, bar, size) {
    const b = energyBudget(m, bar || (m && m.bar), size);
    let rating, label, reason;
    if (b.nEnergySkills === 0) {
      rating = 'sustainable'; label = 'Sustainable';
      reason = 'No energy skills on the bar (adrenaline or free skills); energy is not a limit.';
    } else if (b.end >= Math.max(4, b.maxEnergy * 0.12)) {
      rating = 'sustainable'; label = 'Sustainable';
      reason = 'Over a ~20s fight this bar spends about ' + Math.round(b.spend) + ' energy and gains about ' + Math.round(b.income) + ' (starts at ' + b.maxEnergy + ', ' + b.pips + ' pips' + (b.incParts.length > 2 ? ', ' + b.incParts.slice(2).join(', ') : '') + '). It can keep casting.';
    } else if (b.end >= -Math.max(12, b.maxEnergy * 0.3)) {
      rating = 'tight'; label = 'Tight';
      reason = 'Over a ~20s fight this bar spends about ' + Math.round(b.spend) + ' energy vs about ' + Math.round(b.income) + ' income (max ' + b.maxEnergy + ', ' + b.pips + ' pips). Energy will run close — spend carefully or use a battery.';
    } else {
      rating = 'burst'; label = 'Burst-only';
      reason = 'Over a ~20s fight this bar would spend about ' + Math.round(b.spend) + ' energy with only about ' + Math.round(b.income) + ' income (max ' + b.maxEnergy + ', ' + b.pips + ' pips). It can open hard, then needs downtime or energy support.';
    }
    return Object.assign({ rating, label, reason }, b);
  }
  function namesOf(arr) { return [...new Set(arr.map(s => s.n))]; }
  function barCombos(bar) {
    const out = [];
    const push = (type, providers, punishers, title) => {
      // a skill is never its own setup (it said "Oppressive Gaze → Oppressive Gaze")
      const pun = punishers.filter(p => providers.some(q => q !== p));
      providers = providers.filter(q => pun.some(p => p !== q)); punishers = pun;
      if (!providers.length || !punishers.length) return;
      out.push({ type, label: title + ' (' + namesOf(providers).join(', ') + ' → ' + namesOf(punishers).join(', ') + ')', providers: namesOf(providers), punishers: namesOf(punishers) });
    };
    const kd = bar.filter(s => s.f.has('knockdown') || (s.pr && s.pr.includes('knocked_down')));
    const kdp = bar.filter(s => s.co && s.co.includes('knocked_down'));
    const earth = bar.filter(s => s.realAttr === 'Earth Magic' && (s.f.has('damage') || s.f.has('aoe_damage_foes') || s.f.has('dmg_elemental')));
    if (kd.length && kdp.length) push('knockdown', kd, kdp, 'Knockdown + punish');
    else if (kd.length && earth.length) push('knockdown-earth', kd, earth, 'Knockdown + Earth Magic');
    const burn = bar.filter(s => (s.pr && s.pr.includes('burning')) || (s.f.has('condition_apply') && /burning/i.test(s.d || '')));
    const burnP = bar.filter(s => s.co && s.co.includes('burning'));
    const fire = bar.filter(s => s.realAttr === 'Fire Magic' && (s.f.has('damage') || s.f.has('dmg_elemental')));
    if (burn.length && burnP.length) push('burning', burn, burnP, 'Burning + fire punish');
    else if (burn.length && fire.length) push('burning-fire', burn, fire, 'Burning + Fire Magic');
    const hex = bar.filter(s => s.f.has('hex_apply') || (s.pr && s.pr.includes('hexed')));
    const hexP = bar.filter(s => s.co && s.co.includes('hexed') && (s.f.has('damage') || s.f.has('degen_apply') || s.f.has('energy_denial') || s.f.has('dmg_holy') || s.f.has('dmg_elemental') || s.f.has('dmg_armor_ignoring') || s.f.has('hex_removal')));
    if (hex.length && hexP.length) push('hex', hex, hexP, 'Hex then punish');
    for (const st of COMBO_COND_STATES) {
      if (st === 'burning' && out.some(c => c.type.startsWith('burning'))) continue;
      const prov = bar.filter(s => s.pr && s.pr.includes(st));
      const pun = bar.filter(s => s.co && (s.co.includes(st) || s.co.includes('any_condition')));
      if (prov.length && pun.length) push('condition:' + st, prov, pun, st.replace(/\b\w/g, c => c.toUpperCase()) + ' + punish');
    }
    return out;
  }
  function partyDamageMix(members) {
    const dmg = (members || []).filter(m => m.role === 'physical' || m.role === 'caster');
    const dominant = { spike: 0, aoe: 0, sustained: 0, mixed: 0, none: 0 };
    const profiles = dmg.map(m => barDamageProfile(m, m.bar));
    for (const p of profiles) dominant[p.dominant] = (dominant[p.dominant] || 0) + 1;
    const unbalanced = dmg.length >= 2 && (dominant.aoe === dmg.length || dominant.spike === dmg.length);
    return { damageBars: dmg.length, dominant, unbalanced, profiles };
  }
  function attachQuality(m, size) {
    m.energy = energyRating(m, m.bar, size);
    m.damage = barDamageProfile(m, m.bar);
    m.combos = barCombos(m.bar);
    return m;
  }
  function qualityProtected(m, bar, s) {
    if (isLocked(m, s) || (s && s.e)) return true;
    if (s.f.has('resurrection') || s.f.has('condition_removal') || isMinionMaking(s)) return true;
    if (s.anchor && bar.some(needsPet) && bar.filter(x => x.anchor).length < 2) return true;
    if (isStanceSkill(s)) return true; // quality passes never remove a stance (v7 stance usage)
    return false;
  }
  function qualityDeadFree(bar, ts) {
    const hx = !!(ts && ts.pr && ts.pr.get('hexed'));
    return !chainInfo(bar, hx).dead.length && chainInfo(bar, true).depth < 3;
  }
  function enforceEnergy(m, bar, P, ts, size, allegiance) {
    let guard = 0;
    while (guard++ < 5) {
      const er = energyRating(m, bar, size);
      if (er.rating === 'sustainable' || er.nEnergySkills === 0) break;
      const outs = bar.map((s, i) => ({ s, i }))
        .filter(x => !qualityProtected(m, bar, x.s) && (x.s.en || 0) > 0)
        .filter(x => !(m.preferredMainAttr && x.s.realAttr === m.preferredMainAttr && prefCount(m, bar) <= prefNeed(m)))
        .map(x => ({ ...x, cost: (x.s.en || 0) * energyCostMul(m, x.s) * (FIGHT_S / Math.max(x.s.rc || 0, x.s.ac || 1, 1)) }))
        .sort((a, b) => b.cost - a.cost);
      if (!outs.length) break;
      let done = false;
      for (const o of outs.slice(0, 4)) {
        const rest = bar.filter((_, j) => j !== o.i);
        const cands = P.filter(s => !s.e && legalAdd(m, rest, s, allegiance) && swapOK(m, bar, o.s, s) && ((s.en || 0) * energyCostMul(m, s) < (o.s.en || 0) * energyCostMul(m, o.s) * 0.85 || s.f.has('energy_self')))
          .map(s => {
            const nb = rest.slice(); nb.splice(o.i, 0, s);
            const ner = energyRating(m, nb, size);
            return { s, nb, ner, v: addScore(m, rest, s, ts, size) + (ner.end - er.end) * 0.15 + (s.f.has('energy_self') ? 1 : 0) + (ner.rating === 'sustainable' ? 3 : (ner.rating === 'tight' && er.rating === 'burst') ? 1.5 : 0) };
          })
          .sort((a, b) => b.v - a.v);
        for (const c of cands.slice(0, 10)) {
          if (!qualityDeadFree(c.nb, ts) || !prefOK(m, c.nb)) continue;
          if (c.ner.end <= er.end + 1 && c.ner.rating !== 'sustainable' && !(er.rating === 'burst' && c.ner.rating === 'tight')) continue;
          bar = c.nb; done = true; break;
        }
        if (done) break;
      }
      if (!done) break;
    }
    return bar;
  }
  function enforceDamageMix(m, bar, P, ts, size, allegiance, forceKind) {
    if (!['physical', 'caster'].includes(m.role)) return bar;
    const prof = barDamageProfile(m, bar);
    let want = forceKind;
    if (!want) {
      const missing = [];
      if (!prof.counts.aoe) missing.push('aoe');
      if (!prof.counts.spike) missing.push('spike');
      if (!prof.counts.sustained && !prof.counts.degen) missing.push('sustained');
      if (missing.length <= 1) return bar;
      want = missing.includes('aoe') ? 'aoe' : missing.includes('sustained') ? 'sustained' : 'spike';
    } else if ((want === 'aoe' && prof.counts.aoe) || (want === 'spike' && prof.counts.spike) || (want === 'sustained' && (prof.counts.sustained || prof.counts.degen))) return bar;
    const outs = bar.map((s, i) => ({ s, i }))
      .filter(x => !qualityProtected(m, bar, x.s) && !(m.preferredMainAttr && x.s.realAttr === m.preferredMainAttr && prefCount(m, bar) <= prefNeed(m)))
      .map(x => ({ ...x, v: addScore(m, bar.filter((_, j) => j !== x.i), x.s, ts, size) }))
      .sort((a, b) => a.v - b.v);
    for (const o of outs) {
      const rest = bar.filter((_, j) => j !== o.i);
      const c = P.filter(s => {
        if (s.e || !legalAdd(m, rest, s, allegiance) || !swapOK(m, bar, o.s, s)) return false;
        const tp = skillDamageTypes(s);
        if (want === 'aoe') return tp.aoe;
        if (want === 'sustained') return tp.sustained || tp.degen;
        return tp.spike;
      }).map(s => ({ s, v: addScore(m, rest, s, ts, size) })).sort((a, b) => b.v - a.v);
      for (const { s } of c.slice(0, 12)) {
        const nb = rest.slice(); nb.splice(o.i, 0, s);
        if (qualityDeadFree(nb, ts) && prefOK(m, nb)) return nb;
      }
    }
    return bar;
  }
  function enforceUtility(m, bar, P, ts, size, allegiance) {
    if (!['physical', 'caster'].includes(m.role)) return bar;
    if (bar.filter(isDefenseOrUtility).length >= 1) return bar;
    const outs = bar.map((s, i) => ({ s, i }))
      .filter(x => !qualityProtected(m, bar, x.s) && !isDefenseOrUtility(x.s))
      .filter(x => !(m.preferredMainAttr && x.s.realAttr === m.preferredMainAttr && prefCount(m, bar) <= prefNeed(m)))
      .filter(x => !(m.role === 'physical' && x.s.isAttack && bar.filter(y => y.isAttack).length <= 4))
      .map(x => ({ ...x, v: addScore(m, bar.filter((_, j) => j !== x.i), x.s, ts, size) }))
      .sort((a, b) => a.v - b.v);
    const utils = P.filter(s => !s.e && isDefenseOrUtility(s));
    for (const o of outs) {
      const rest = bar.filter((_, j) => j !== o.i);
      const c = utils.filter(s => legalAdd(m, rest, s, allegiance) && swapOK(m, bar, o.s, s))
        .map(s => ({ s, v: addScore(m, rest, s, ts, size) + (s.f.has('heal_self') || isProt(s) || isStanceSkill(s) ? 1 : 0) }))
        .sort((a, b) => b.v - a.v);
      for (const { s } of c.slice(0, 12)) {
        const nb = rest.slice(); nb.splice(o.i, 0, s);
        if (qualityDeadFree(nb, ts) && prefOK(m, nb)) return nb;
      }
    }
    return bar;
  }

  // ---------- skill type variety (official type/subtype, target, effects, mechanics) ----------
  // Biases random bars toward mixed skill types and optional archetype recipes (hex stack, shout
  // support, spirit spam, dagger sequence, flash-enchant, well/ward, interrupt mix). Never overrides
  // main-attribute, role-floor, lock, hard-res, Res Signet ban, or member-1-only PvE rules.
  const TYPE_FROM_T = {
    'Spell': 'Spell', 'Enchantment Spell': 'Spell', 'Flash Enchantment Spell': 'Spell', 'Hex Spell': 'Spell',
    'Item spell': 'Spell', 'Ward spell': 'Spell', 'Weapon spell': 'Spell', 'Well spell': 'Spell',
    'Glyph': 'Glyph', 'Signet': 'Signet', 'Stance': 'Stance', 'Shout': 'Shout', 'Chant': 'Chant', 'Echo': 'Echo',
    'Preparation': 'Preparation', 'Form': 'Form', 'Trap': 'Trap', 'Skill': 'Skill',
    'Nature ritual': 'Ritual', 'Binding ritual': 'Ritual', 'Ebon Vanguard Ritual': 'Ritual',
    'Bow attack': 'Attack skill', 'Spear attack': 'Attack skill', 'Ranged attack': 'Attack skill',
    'Melee attack': 'Attack skill', 'Axe attack': 'Attack skill', 'Sword attack': 'Attack skill',
    'Hammer attack': 'Attack skill', 'Scythe attack': 'Attack skill', 'Pet attack': 'Attack skill',
    'Lead attack': 'Attack skill', 'Off-hand attack': 'Attack skill', 'Dual attack': 'Attack skill'
  };
  function skillTypeFromT(t) { return TYPE_FROM_T[t] || (/attack/i.test(t) ? 'Attack skill' : /ritual/i.test(t) ? 'Ritual' : /spell/i.test(t) ? 'Spell' : t); }
  function skillTypeOf(s) { return (s && s.type) || skillTypeFromT(s && s.t); }
  function skillSubtypeOf(s) { return (s && s.subtype) || (s && s.t) || ''; }
  function hasEffect(s, e) { return !!(s && s.effects && s.effects.has(e)); }
  function hasMech(s, e) { return !!(s && s.mechanics && s.mechanics.has(e)); }
  function subtypeCounts(bar) {
    const c = {};
    for (const s of bar) { const k = skillSubtypeOf(s); c[k] = (c[k] || 0) + 1; }
    return c;
  }
  function archetypeWants(m, s) {
    const a = m && m._archetype; if (!a || !s) return false;
    const sub = skillSubtypeOf(s), typ = skillTypeOf(s);
    if (a === 'hex_stack') return /^Hex /i.test(sub);
    if (a === 'shout_support') return typ === 'Shout' || typ === 'Chant' || typ === 'Echo';
    if (a === 'spirit_spam') return typ === 'Ritual' || hasMech(s, 'spirit');
    if (a === 'dagger_seq') return /^(Lead|Off-hand|Dual) /i.test(sub);
    if (a === 'flash_enchant') return /^Flash /i.test(sub);
    if (a === 'well_ward') return /^(Well|Ward) /i.test(sub);
    if (a === 'interrupt_mix') return hasEffect(s, 'interrupt') || (s.f && s.f.has('interrupt'));
    return false;
  }
  function diversityCap(m, sub) {
    if (m && m._archetype && archetypeWants(m, { subtype: sub, t: sub, type: skillTypeFromT(sub) })) {
      if (m._archetype === 'hex_stack' || m._archetype === 'spirit_spam' || m._archetype === 'flash_enchant') return 5;
      return 4;
    }
    if (['Stance', 'Form', 'Glyph', 'Preparation', 'Trap'].includes(sub)) return 1;
    if (['healer', 'protector'].includes(m && m.role) && /spell/i.test(sub)) return 3;
    return 2;
  }
  function isCasterStyle(m) { return CASTER_PROFS.has(m.primary) && m.role !== 'physical'; }
  function isMartialAttack(s) {
    const w = s && (s.weapon || WEAPON[s.t]);
    return !!(s && s.isAttack && w && w !== 'melee' && w !== 'ranged');
  }
  function pickArchetype(m, R) {
    const P = pool(m);
    const pro = new Set([m.primary, m.secondary]);
    const n = fn => P.filter(fn).length;
    let cands = [];
    const caster = isCasterStyle(m);
    if ((pro.has('Mesmer') || pro.has('Necromancer') || pro.has('Assassin')) && ['control', 'caster'].includes(m.role) && n(s => /^Hex /i.test(skillSubtypeOf(s))) >= 4) cands.push('hex_stack');
    // Shout packages belong on a Paragon or Warrior primary, not a caster who happens to have Warrior as secondary.
    if (!caster && (m.primary === 'Paragon' || m.primary === 'Warrior') && ['support', 'physical', 'healer', 'protector'].includes(m.role) && n(s => skillTypeOf(s) === 'Shout' || skillTypeOf(s) === 'Chant') >= 2 && (m.primary !== 'Paragon' || n(s => skillTypeOf(s) === 'Echo') >= 1)) cands.push('shout_support');
    if ((pro.has('Ritualist') || pro.has('Ranger')) && ['support', 'healer', 'caster', 'control', 'minion'].includes(m.role) && n(s => skillTypeOf(s) === 'Ritual') >= 3) cands.push('spirit_spam');
    if (!caster && pro.has('Assassin') && ['physical', 'control'].includes(m.role) && n(s => /^Lead /i.test(skillSubtypeOf(s))) && n(s => /^Off-hand /i.test(skillSubtypeOf(s))) && n(s => /^Dual /i.test(skillSubtypeOf(s)))) cands.push('dagger_seq');
    if (pro.has('Dervish') && (m.primary === 'Dervish' || m.role === 'physical') && n(s => /^Flash /i.test(skillSubtypeOf(s))) >= 3) cands.push('flash_enchant');
    if (['caster', 'control', 'support', 'protector'].includes(m.role) && n(s => /^(Well|Ward) /i.test(skillSubtypeOf(s))) >= 2) cands.push('well_ward');
    if (pro.has('Mesmer') && m.role === 'control' && n(s => hasEffect(s, 'interrupt') || (s.f && s.f.has('interrupt'))) >= 3) cands.push('interrupt_mix');
    if (m._heroAI && !m.leader) cands = cands.filter(c => c !== 'dagger_seq' && c !== 'flash_enchant');
    if (!cands.length) return null;
    if (R() >= 0.7) return null;
    return cands[Math.floor(R() * cands.length) % cands.length];
  }
  function attrLineCount(bar) {
    return new Set((bar || []).map(s => s.realAttr).filter(Boolean)).size;
  }
  function opensFourthAttr(bar, s, out) {
    const attrs = new Set((bar || []).filter(x => x !== out).map(x => x.realAttr).filter(Boolean));
    const before = attrs.size;
    if (s && s.realAttr) attrs.add(s.realAttr);
    return attrs.size >= 4 && attrs.size > before;
  }
  function varietyScore(m, bar, s) {
    let v = 0;
    const sub = skillSubtypeOf(s);
    const n = bar.filter(x => skillSubtypeOf(x) === sub).length;
    const fourth = opensFourthAttr(bar, s);
    if (!fourth && archetypeWants(m, s)) {
      v += 1.8;
      if (m._archetype === 'dagger_seq') {
        if (/^Lead /i.test(sub) && !bar.some(x => /^Lead /i.test(skillSubtypeOf(x)))) v += 2.5;
        if (/^Off-hand /i.test(sub) && !bar.some(x => /^Off-hand /i.test(skillSubtypeOf(x)))) v += 2.5;
        if (/^Dual /i.test(sub) && !bar.some(x => /^Dual /i.test(skillSubtypeOf(x)))) v += 2.5;
      }
      if (m._archetype === 'shout_support' && skillTypeOf(s) === 'Echo' && !bar.some(x => skillTypeOf(x) === 'Echo')) v += 2;
      if (m._archetype === 'well_ward' && /^(Well|Ward) /i.test(sub) && !bar.some(x => skillSubtypeOf(x) === sub)) v += 1.2;
    }
    if (isCasterStyle(m) && isMartialAttack(s)) v -= 5;
    const cap = diversityCap(m, sub);
    const neededFloor = m.role && ROLE_FLOOR[m.role] && ROLE_FLOOR[m.role].ok(s) && !roleFloorOK(bar, m.role);
    const underTarget = m.role && ROLE_FLOOR[m.role] && roleFitCount(bar, m.role) < ROLE_TARGET;
    const neededTarget = underTarget && fit(s, m.role) >= 1.5;
    if (n >= cap && !neededFloor && !neededTarget) v -= (n - cap + 1) * 1.8;
    else if (!fourth && n === 0 && bar.length >= 3 && !(underTarget && fit(s, m.role) < 1.5)) v += 0.45;
    if (m._archetype === 'interrupt_mix' && (hasEffect(s, 'interrupt') || (s.f && s.f.has('interrupt')))) {
      const types = new Set(bar.filter(x => hasEffect(x, 'interrupt') || (x.f && x.f.has('interrupt'))).map(skillTypeOf));
      if (!types.has(skillTypeOf(s))) v += 1.2;
    }
    return v;
  }
  function varietySwapOK(m, bar, out, cand, ts, size, strictRole) {
    if (!swapOK(m, bar, out, cand)) return false;
    if (isCasterStyle(m) && isMartialAttack(cand)) return false;
    if (opensFourthAttr(bar, cand, out)) return false;
    const rest = bar.filter(s => s !== out);
    const nb = bar.map(s => s === out ? cand : s);
    if (!qualityDeadFree(nb, ts) || !prefOK(m, nb)) return false;
    if (m.bar && m.bar.filter(isHardRes).length && nb.filter(isHardRes).length < m.bar.filter(isHardRes).length) return false;
    if (strictRole && m.role && ROLE_FLOOR[m.role] && !roleFloorOK(nb, m.role)) return false;
    if (m.role && ROLE_FLOOR[m.role]) {
      const fit0 = roleFitCount(bar, m.role), fit1 = roleFitCount(nb, m.role);
      if (fit1 < Math.min(ROLE_TARGET, fit0)) return false;
    }
    return true;
  }
  function bestVarietyCandidate(m, rest, P, ts, size, allegiance, filter) {
    const pool = P.filter(s => !s.e && (!filter || filter(s)) && legalAdd(m, rest, s, allegiance));
    const cap = 24;
    const pick = pool.length <= cap ? pool : pool.slice(0, cap);
    return pick.map(s => ({ s, v: addScore(m, rest, s, ts, size) })).sort((a, b) => b.v - a.v);
  }
  function enforceArchetype(m, bar, P, ts, size, allegiance, strictRole) {
    const a = m._archetype; if (!a) return bar;
    const need = [];
    if (a === 'dagger_seq') {
      if (!bar.some(s => /^Lead /i.test(skillSubtypeOf(s)))) need.push(s => /^Lead /i.test(skillSubtypeOf(s)));
      if (!bar.some(s => /^Off-hand /i.test(skillSubtypeOf(s)))) need.push(s => /^Off-hand /i.test(skillSubtypeOf(s)));
      if (!bar.some(s => /^Dual /i.test(skillSubtypeOf(s)))) need.push(s => /^Dual /i.test(skillSubtypeOf(s)));
    } else if (a === 'shout_support') {
      const sc = bar.filter(s => skillTypeOf(s) === 'Shout' || skillTypeOf(s) === 'Chant').length;
      const ec = bar.filter(s => skillTypeOf(s) === 'Echo').length;
      if (sc < 2) need.push(s => skillTypeOf(s) === 'Shout' || skillTypeOf(s) === 'Chant');
      if (ec < 1 && (m.primary === 'Paragon' || m.secondary === 'Paragon')) need.push(s => skillTypeOf(s) === 'Echo');
    } else if (a === 'spirit_spam') {
      if (bar.filter(s => skillTypeOf(s) === 'Ritual' || hasMech(s, 'spirit')).length < 3) need.push(s => skillTypeOf(s) === 'Ritual' || hasMech(s, 'spirit'));
    } else if (a === 'hex_stack') {
      if (bar.filter(s => /^Hex /i.test(skillSubtypeOf(s))).length < 4) need.push(s => /^Hex /i.test(skillSubtypeOf(s)));
    } else if (a === 'flash_enchant') {
      if (bar.filter(s => /^Flash /i.test(skillSubtypeOf(s))).length < 3) need.push(s => /^Flash /i.test(skillSubtypeOf(s)));
    } else if (a === 'well_ward') {
      if (bar.filter(s => /^(Well|Ward) /i.test(skillSubtypeOf(s))).length < 2) need.push(s => /^(Well|Ward) /i.test(skillSubtypeOf(s)));
    } else if (a === 'interrupt_mix') {
      if (bar.filter(s => hasEffect(s, 'interrupt') || (s.f && s.f.has('interrupt'))).length < 3) need.push(s => hasEffect(s, 'interrupt') || (s.f && s.f.has('interrupt')));
    }
    for (const filter of need) {
      const outs = bar.map((s, i) => ({ s, i }))
        .filter(x => !qualityProtected(m, bar, x.s) && !archetypeWants(m, x.s))
        .filter(x => !(m.preferredMainAttr && x.s.realAttr === m.preferredMainAttr && prefCount(m, bar) <= prefNeed(m)))
        .map(x => ({ ...x, v: addScore(m, bar.filter((_, j) => j !== x.i), x.s, ts, size) }))
        .sort((a, b) => a.v - b.v);
      let done = false;
      for (const o of outs) {
        const rest = bar.filter((_, j) => j !== o.i);
        const cands = bestVarietyCandidate(m, rest, P, ts, size, allegiance, filter);
        for (const c of cands.slice(0, 16)) {
          if (!varietySwapOK(m, bar, o.s, c.s, ts, size, strictRole)) continue;
          const nb = rest.slice(); nb.splice(o.i, 0, c.s);
          bar = nb; done = true; break;
        }
        if (done) break;
      }
    }
    return bar;
  }
  function enforceTypeDiversity(m, bar, P, ts, size, allegiance, strictRole) {
    const counts = subtypeCounts(bar);
    const tooMany = Object.entries(counts).filter(([sub, n]) => n > diversityCap(m, sub)).sort((a, b) => b[1] - a[1]);
    for (const [sub] of tooMany) {
      const outs = bar.map((s, i) => ({ s, i }))
        .filter(x => skillSubtypeOf(x.s) === sub && !qualityProtected(m, bar, x.s) && !archetypeWants(m, x.s))
        .filter(x => !(m.preferredMainAttr && x.s.realAttr === m.preferredMainAttr && prefCount(m, bar) <= prefNeed(m)))
        .map(x => ({ ...x, v: addScore(m, bar.filter((_, j) => j !== x.i), x.s, ts, size) }))
        .sort((a, b) => a.v - b.v);
      for (const o of outs) {
        if ((subtypeCounts(bar)[sub] || 0) <= diversityCap(m, sub)) break;
        const rest = bar.filter((_, j) => j !== o.i);
        const cands = bestVarietyCandidate(m, rest, P, ts, size, allegiance, s => skillSubtypeOf(s) !== sub);
        let swapped = false;
        for (const c of cands.slice(0, 16)) {
          if (!varietySwapOK(m, bar, o.s, c.s, ts, size, strictRole)) continue;
          const nb = rest.slice(); nb.splice(o.i, 0, c.s);
          bar = nb; swapped = true; break;
        }
        if (!swapped) break;
      }
    }
    return bar;
  }
  function applyPartyVariety(members, allegiance, only) {
    members.forEach((m, i) => {
      if (only != null && i !== only) return;
      if (isBuildLocked(m) || (m._pool && m._pool !== 'random')) return;
      if (!m.bar || m.bar.length !== 8) return;
      const P = pool(m).filter(s => !s.k || allegiance !== undefined);
      const ts = teamState(members, i);
      const hr0 = m.bar.filter(isHardRes).length;
      let bar = m.bar.slice();
      bar = enforceArchetype(m, bar, P, ts, members.length, allegiance, true);
      bar = enforceTypeDiversity(m, bar, P, ts, members.length, allegiance, true);
      bar = reseatLocks(m, bar);
      if (bar.length !== 8) return;
      if (m.preferredMainAttr && !prefOK(m, bar)) return;
      if (m.role && ROLE_FLOOR[m.role] && !roleFloorOK(bar, m.role)) return;
      if (bar.filter(isHardRes).length < hr0) return;
      if ((m._locks || []).some(sk => !bar.some(x => x.n === sk.n))) return;
      if (!qualityDeadFree(bar, ts)) return;
      // Variety runs after generateMember's twin check; do not collapse two same-primary bars onto the same 8 skills.
      const sig = b => (b || []).map(s => s.n).sort().join('|');
      if (members.some((o, j) => j !== i && o.bar && o.bar.length === 8 && o.primary === m.primary && sig(o.bar) === sig(bar))) return;
      m.bar = bar;
      if (!m.role || !ROLE_FLOOR[m.role] || !roleFloorOK(bar, m.role)) m.role = barRole(bar);
    });
  }

  function applyQualityPasses(m, bar, P, ts, size, allegiance) {
    if (!QUALITY_GEN) return bar;
    bar = enforceEnergy(m, bar, P, ts, size, allegiance);
    bar = enforceDamageMix(m, bar, P, ts, size, allegiance);
    bar = enforceUtility(m, bar, P, ts, size, allegiance);
    if (m.pets) bar = enforcePet(m, bar, P, ts, size, allegiance);
    if (m.preferredMainAttr && !prefOK(m, bar)) bar = enforcePref(m, bar, P, ts, size, allegiance);
    if (wantsStance(m) && !bar.some(isStanceSkill)) bar = enforceStances(m, bar, P, ts, size, allegiance);
    if (bar.filter(isStanceSkill).length > 2) bar = enforceStances(m, bar, P, ts, size, allegiance);
    // Archetype completion and type-diversity swaps run once per member in applyPartyVariety,
    // after role floors. addScore already biases the bar while it is being built.
    return bar;
  }
  function enforcePartyDamageBalance(members, allegiance, only) {
    if (!QUALITY_GEN || only != null) return;
    const mix = partyDamageMix(members);
    if (!mix.unbalanced) return;
    const want = mix.dominant.aoe === mix.damageBars ? 'spike' : 'aoe';
    const idxs = members.map((m, i) => i).filter(i => !isBuildLocked(members[i]) && (members[i].role === 'physical' || members[i].role === 'caster'));
    for (const i of idxs.slice().reverse()) {
      const m = members[i], P = pool(m).filter(s => !s.k || allegiance !== undefined);
      const ts = teamState(members, i), nb = enforceDamageMix(m, m.bar, P, ts, members.length, allegiance, want);
      if (nb !== m.bar) { m.bar = nb; return; }
    }
  }


  // Skills the generator never brings (Aaron, v420.69-12: "do not bring" Resurrection Signet). They are kept in the
  // database only so saved or imported template codes still decode; they are never in a pool, cannot be locked, and a
  // bar that carries one gets a rule-check flag (a re-roll or regenerate replaces it).
  const BANNED = new Set(['Resurrection Signet']);
  const isBanned = s => !!s && BANNED.has(s.n);
  // [req 8] Generation never brings a maintained enchantment ("While you maintain this enchantment", data flag up=true)
  // EXCEPT Unyielding Aura (the hero AI casts it and ends it at once: a 5-energy full-Health/full-Energy res). Blessed
  // Signet is excluded too: its only job is paying for maintained enchantments. A user lock or the manual Customize
  // dialog can still place any of them (locks are authoritative); only random generation skips them.
  const MAINTAINED_KEEP = new Set(['Unyielding Aura']);
  const GEN_EXCLUDED = new Set(['Blessed Signet']);
  const isGenExcluded = s => !!s && ((!!s.up && !MAINTAINED_KEEP.has(s.n)) || GEN_EXCLUDED.has(s.n));
  const genNameOK = n => { const s = DB && DB.all.find(x => x.n === n); return !s || !isGenExcluded(s); };
  function isHeroAIUnfriendly(s) {
    const sub = (typeof skillSubtypeOf === 'function') ? skillSubtypeOf(s) : ((s && (s.subtype || s.t)) || '');
    return /^(Lead|Off-hand|Dual) /i.test(sub) || /^Flash /i.test(sub);
  }
  // v420.69.42: pool() filtered all 1,320 skills on every call (3-4% of a Generate); the result only depends on these
  // member fields, so it is cached. Callers get a copy, so they may filter or sort it freely.
  const POOL_CACHE = new Map();
  // 420.69.49 (AMG): the user's "Never use these skills" list. generateParty sets it from settings.neverUse; the screen
  // sets it too so Customize lists follow it. Every pool (generation and Customize) leaves these skills out.
  let USER_BANS = new Set(), USER_BANS_KEY = '';
  function setUserBans(list) {
    const arr = Array.isArray(list) ? list.filter(n => typeof n === 'string' && n) : [];
    const key = arr.slice().sort().join('|');
    if (key === USER_BANS_KEY) return;
    USER_BANS = new Set(arr); USER_BANS_KEY = key;
    POOL_CACHE.clear();
  }
  function pool(m, manual) {
    const pk = (m && m.primary) + '|' + (m && m.secondary) + '|' + (manual ? 1 : 0) + '|' + (m && m.allowPveOnly ? 1 : 0) + '|' + (m && m.secMod || '') + '|' + (m && m.pets ? 1 : 0) + '|' + (m && m._heroAI && !m.leader ? 1 : 0) + '|' + (DB ? DB.all.length : 0);
    const hit = POOL_CACHE.get(pk); if (hit && hit.db === DB) return hit.list.slice();
    const list = poolRaw(m, manual); if (POOL_CACHE.size > 500) POOL_CACHE.clear(); POOL_CACHE.set(pk, { db: DB, list });
    return list.slice();
  }
  function poolRaw(m, manual) {
    const pp = [m.primary, m.secondary, 'Common'];
    const secPrimary = m.secondary !== 'None' ? PRIMARY[m.secondary] : null;
    return DB.all.filter(s => pp.includes(s.p) && !BANNED.has(s.n) && !USER_BANS.has(s.n) && (manual || !isGenExcluded(s)) && (pvePoolAllowed(m) || !s.v) && (s.realAttr !== secPrimary || m.secMod === secPrimary) && (!s.pet || m.pets)
      && (manual || !m || !m._heroAI || m.leader || !isHeroAIUnfriendly(s)));
  }
  // ---------- hard res ----------
  // A hard res is an in-combat resurrection skill (isHardRes). There is no party-wide floor; Team Needs Hard Res
  // is an optional user need (default 0). Once-per-morale-boost signets do not count. Resurrection Signet is never
  // brought at all (BANNED). "By Ural's Hammer!" and Frozen Soil are not res at all, and pet skills only raise the pet
  // (init drops their tag).
  const NOT_RES = new Set(['"By Ural\'s Hammer!"', 'Frozen Soil']);
  const MIN_HARD_RES = 0;
  const MAX_PVE = 3;
  // [req 7] PvE-only skills are drawn only when the slot's "Allow PvE skills" toggle is on (player default on, heroes default off).
  const pvePoolAllowed = m => !!(m && m.allowPveOnly);
  // [req 6] A PvE-only skill the user LOCKED on a hero is kept even with the toggle off (_pveLock); the pool stays PvE-free.
  const pveAllowed = m => !!(m && (m.allowPveOnly || m._pveLock));
  const isRes = s => !!s && s.f.has('resurrection') && !s.pet && !NOT_RES.has(s.n);
  const HARD_RES_SIGNETS = new Set(['Death Pact Signet', 'Signet of Return']);
  // NB-10 fix 6: leftover out-of-combat or token res skills do not satisfy the Resurrection need.
  const WEAK_RES = new Set(['Light of Dwayna', 'Vengeance', 'Resurrect', 'Restoration']);
  const isHardRes = s => isRes(s) && (s.t !== 'Signet' || HARD_RES_SIGNETS.has(s.n)) && !WEAK_RES.has(s.n);
  const hardResCount = members => members.reduce((a, m) => a + (m.bar || []).filter(isHardRes).length, 0);
  // ---------- party member labels ----------
  // A party has party members: member 1 is always the player, members 2-8 are always heroes (never "players").
  const memberRole = i => (i === 0 ? 'Player' : 'Hero');
  const memberLabel = i => 'Party member ' + (i + 1) + ' · ' + memberRole(i);
  const memberShort = i => 'Member ' + (i + 1) + ' ' + memberRole(i);
  // Attribute a specific weapon-attack skill requires (Sword attack → Swordsmanship, etc.).
  // Generic Melee/Ranged attacks return null unless the skill's own attribute is a weapon line
  // (a few scythe attacks are typed only as "Melee attack") or the text requires "wielding X".
  function attackRequiredAttr(s) {
    if (!s) return null;
    const t = s.t || s.subtype || '';
    if (ATTACK_TYPE_ATTR[t]) return ATTACK_TYPE_ATTR[t];
    const wr = wieldedWeapon(s);
    if (wr && ATTR_OF_WEAPON[wr]) return ATTR_OF_WEAPON[wr];
    if (s.weapon && ATTR_OF_WEAPON[s.weapon]) return ATTR_OF_WEAPON[s.weapon];
    if (t !== 'Pet attack' && (s.isAttack || /attack/i.test(t)) && s.realAttr && WEAPON_ATTR[s.realAttr]) return s.realAttr;
    return null;
  }
  // The weapon attribute this member is building around, if one is determined.
  function memberWeaponAttr(m, bar) {
    if (m && m.preferredMainAttr && WEAPON_ATTR[m.preferredMainAttr]) return m.preferredMainAttr;
    if (m && m._weaponLine && ATTR_OF_WEAPON[m._weaponLine]) return ATTR_OF_WEAPON[m._weaponLine];
    const found = [];
    for (const x of (bar || [])) {
      const a = attackRequiredAttr(x);
      if (a && found.indexOf(a) < 0) found.push(a);
    }
    return found.length === 1 ? found[0] : null;
  }
  // Sticky weapon line for generation: user-preferred weapon attr first, else pick once and keep it.
  function ensureWeaponLine(m, R) {
    if (!m) return null;
    if (m.preferredMainAttr && WEAPON_ATTR[m.preferredMainAttr]) {
      m._weaponLine = WEAPON_ATTR[m.preferredMainAttr];
      // v420.69.43: remember a user's or idea's weapon line (a search-picked main attribute can replace it later), so a
      // bar of plain attacks still swings that weapon (war-06-016, line Swordsmanship, got an axe).
      if (!m._gaPref) m._prefWeapon = m._weaponLine;
      return m._weaponLine;
    }
    if (m._weaponLine) return m._weaponLine;
    // v420.69.43: skills the bar must carry (locks, an idea's core) decide the weapon: their weapon line if they name
    // one, else a line of their kind (melee cores never get a bow line).
    const must = mustWeaponNeed(m);
    if (must.line) { m._weaponLine = must.line; return must.line; }
    const physical = m.role === 'physical' || m.requestedRole === 'physical' || !!m.physKind;
    let tmp = physical && m.role !== 'physical' ? Object.assign({}, m, { role: 'physical' }) : m;
    if (must.kind && !tmp.physKind) tmp = Object.assign({}, tmp, { physKind: must.kind });
    const line = pickWeaponLine(tmp, R);
    // v420.69.43 (A2): without a random source (the member shell) the pick is the primary's first weapon, so a W/D or
    // A/D physical slot never got a scythe. For those pairs the line is left open and the seeded call that follows draws
    // it (a scythe hits up to 3 adjacent foes). Other pairs keep the primary's weapon.
    const scytheOpen = !R && m.secondary === 'Dervish' && (m.primary === 'Warrior' || m.primary === 'Assassin');
    if (line && !scytheOpen) m._weaponLine = line;
    return m._weaponLine || line || null;
  }
  // The weapon line (or kind) the member's locked and must-have skills require.
  const MUST_WEAPON_MEMO = new Map();
  function mustWeaponNeed(m) {
    const names = [].concat(m.mustElite || [], m.mustSkills || [], m.forcedBar || [], m.lockedNames || [], (m._locks || []).map(s => s && s.n)).filter(n => typeof n === 'string');
    if (!names.length) return { line: null, kind: null };
    const key = m.primary + '/' + m.secondary + ':' + names.join('|');
    let out = MUST_WEAPON_MEMO.get(key);
    if (!out) { out = mustWeaponNeedRaw(m, names); if (MUST_WEAPON_MEMO.size > 2000) MUST_WEAPON_MEMO.clear(); MUST_WEAPON_MEMO.set(key, out); }
    return out;
  }
  function mustWeaponNeedRaw(m, names) {
    const out = { line: null, kind: null };
    const skills = (m._locks || []).filter(Boolean);
    for (const n of names) if (!skills.some(s => s.n === n)) { const s = findNamedSkill(n, m); if (s) skills.push(s); }
    if (!skills.length) return out;
    const w = {}; let mel = 0, rng = 0;
    for (const s of skills) {
      if (!s || s.t === 'Pet attack') continue;
      const c = skillWeaponClass(s);
      if (c && c !== 'melee' && c !== 'ranged') w[c] = (w[c] || 0) + (s.e ? 3 : 1);
      else if (s.isAttack && c === 'ranged') rng++;
      else if (s.isAttack) mel++;
    }
    let allowed = null; try { allowed = allowedAttrs(m); } catch (e) { /* professions may be incomplete */ }
    let best = null, bestN = 0;
    for (const k in w) if (w[k] > bestN && (!allowed || allowed.has(ATTR_OF_WEAPON[k]))) { bestN = w[k]; best = k; }
    if (best) out.line = best;
    else if (mel || rng) out.kind = rng > mel ? 'ranged' : 'melee';
    return out;
  }
  function weaponOK(m, bar, s) {
    // E44: a skill that works through attacks of one kind (Illusionary Weaponry's melee swings, a Ranger's arrow
    // preparations) and an attack of another kind (Spear Swipe) don't share a bar: one of them would sit dead
    if (s && s.isAttack && s.t !== 'Pet attack') {
      for (const x of (bar || [])) { const k = x && x !== s && attackNeedOf(x); if (k && !attackServes(s, k)) return false; }
    } else if (s) {
      const k = attackNeedOf(s);
      if (k) { const atk = (bar || []).filter(x => x && x !== s && x.isAttack && x.t !== 'Pet attack'); if (atk.length && !atk.some(x => attackServes(x, k))) return false; }
    }
    const need = attackRequiredAttr(s);
    const have = memberWeaponAttr(m, bar);
    if (need) {
      if (m && m.primary) {
        try { if (!allowedAttrs(m).has(need)) return false; } catch (e) { /* professions may be incomplete */ }
      }
      if (have && have !== need) return false;
    }
    const cls = skillWeaponClass(s);
    const line = (m && m._weaponLine) || (have && WEAPON_ATTR[have]) || null;
    if (cls === 'melee' && line && RANGED.has(line)) return false;
    if (cls === 'ranged' && line && MELEE.has(line)) return false;
    // If the member already has a determined weapon line, a locked off-line skill
    // already on the bar must not block on-line skills (locks are kept; the rest follows the line).
    if (have) return true;
    if (!cls && !(s && s.weapon)) return true;
    const ws = new Set((bar || []).map(skillWeaponClass).filter(Boolean));
    if (cls) ws.add(cls);
    const specific = [...ws].filter(w => w !== 'melee' && w !== 'ranged');
    if (specific.length > 1) return false;
    if (ws.has('melee') && specific.some(w => RANGED.has(w))) return false;
    if (ws.has('ranged') && specific.some(w => MELEE.has(w))) return false;
    if (ws.has('melee') && ws.has('ranged')) return false;
    return true;
  }
  function allowedAttrs(m) {
    const prim = (C.PROF_ATTRS[m && m.primary] || []);
    const secList = (m && m.secondary && m.secondary !== 'None' && m.secondary !== 'Random') ? (C.PROF_ATTRS[m.secondary] || []) : [];
    return new Set(prim.concat(secList.slice(1)));
  }
  // The game forbids investing in the secondary profession's primary attribute (Energy Storage on Mo/E, etc.).
  // Those elites can only sit at the +5 handle — treat them as unfundable so we do not pick a 0-point elite.
  // Title skills and no-attribute elites are fine. Locks / mustElite are the caller's problem.
  function eliteAttrInvestable(m, s) {
    if (!s || !s.realAttr || s.title) return true;
    return allowedAttrs(m).has(s.realAttr);
  }
  function allowedWeaponAttrs(m) { return [...allowedAttrs(m)].filter(a => WEAPON_ATTR[a]); }
  function wieldedWeapon(s) {
    if (s && s._ww !== undefined) return s._ww;
    const r = wieldedWeaponRaw(s);
    if (s && typeof s === 'object') { try { s._ww = r; } catch (e) { /* frozen */ } }
    return r;
  }
  function wieldedWeaponRaw(s) {
    const d = s.d || '';
    if (/wielding daggers/i.test(d)) return 'daggers';
    if (/wielding a hammer/i.test(d)) return 'hammer';
    if (/wielding a bow/i.test(d)) return 'bow';
    if (/wielding a sword|have a sword equipped/i.test(d)) return 'sword'; // Riposte, Deadly Riposte: "while you have a sword equipped"
    if (/wielding an? axe/i.test(d)) return 'axe';
    if (/wielding a scythe/i.test(d)) return 'scythe';
    if (/wielding a spear/i.test(d)) return 'spear';
    return null;
  }
  function skillWeaponClass(s) {
    const wr = wieldedWeapon(s);
    if (wr) return wr;
    if (s.weapon && s.weapon !== 'melee' && s.weapon !== 'ranged') return s.weapon;
    if (WEAPON_ATTR[s.realAttr]) return WEAPON_ATTR[s.realAttr];
    return s.weapon || null;
  }
  // v31 (Aaron): Physical is Melee Physical (melee weapon attacks) or Ranged Physical (bow / spear attacks).
  function attackKind(s) {
    if (!s || !(s.isAttack || wieldedWeapon(s))) return null;
    const c = skillWeaponClass(s);
    if (c === 'ranged' || RANGED.has(c)) return 'ranged';
    if (c === 'melee' || MELEE.has(c)) return 'melee';
    return null;
  }
  function physKindAllows(kind, s) { const k = attackKind(s); return !k || k === kind; }
  // What a physical bar actually is: from its weapon line, else its attack skills.
  function physKindOf(m) {
    if (!m) return null;
    const bar = m.bar || [];
    const line = chooseWeapon(m, bar);
    if (RANGED.has(line)) return 'ranged';
    if (MELEE.has(line)) return 'melee';
    let mel = 0, rng = 0;
    bar.forEach(s => { const k = attackKind(s); if (k === 'melee') mel++; else if (k === 'ranged') rng++; });
    if (mel || rng) return rng > mel ? 'ranged' : 'melee';
    return m.physKind || null;
  }
  // v31: Team Needs Melee / Ranged Physical stamp a weapon kind on free slots (never a user-set slot or a reserved
  // Healer / Protector / MM slot): first slots already headed for Physical, then open slots.
  function assignPhysKindNeeds(spec, settings, userPins) {
    const adv = ((settings && settings.teamNeeds) || {}).advanced || {};
    const out = spec.map(x => Object.assign({}, x));
    for (const [key, kind] of [['rangedPhysical', 'ranged'], ['meleePhysical', 'melee']]) {
      let need = (adv[key] | 0) - out.filter(x => x.physKind === kind).length;
      const free = i => i > 0 && !(userPins && userPins[i]) && !out[i].physKind && !out[i].identity && !out[i].mustElite && !['healer', 'protector', 'minion', 'support', 'utility', 'control', 'caster'].includes(out[i].requestedRole) && (kind !== 'ranged' || [out[i].primary, out[i].secondary].some(p => p === 'Random' || p === 'Ranger' || p === 'Paragon'));
      const order = out.map((x, i) => i).filter(free).sort((a, b) => (out[b].requestedRole === 'physical') - (out[a].requestedRole === 'physical'));
      for (const i of order) { if (need <= 0) break; out[i].requestedRole = 'physical'; out[i].physKind = kind; if (out[i].roleSource !== 'user') out[i].roleSource = 'need'; need--; }
    }
    return out;
  }
  // Display role: Physical shows as Melee Physical / Ranged Physical.
  function displayRole(m) {
    if (!m) return null;
    if (m.role === 'physical') return physKindOf(m) || m.physKind || 'melee';
    return m.role;
  }
  function roleLabelOf(m) { const r = displayRole(m); return ROLE_LABEL[r] || r || 'Utility'; }
  // A requested Melee / Ranged Physical slot is a Physical request with a forced weapon kind.
  function normalizePhysRoles(spec) {
    return (spec || []).map(x => {
      if (!x) return x;
      const r = x.requestedRole;
      if (r === 'melee' || r === 'ranged') return Object.assign({}, x, { requestedRole: 'physical', physKind: r });
      if (r === 'caster_damage') return Object.assign({}, x, { requestedRole: 'caster' });
      if (r === 'random' || r === 'any') return Object.assign({}, x, { requestedRole: null }); // [req 5] Random = no role constraint
      return x;
    });
  }
  // Attack-skill majority (elite weighted 3, others 1), including the skill's weapon attribute
  // (some scythe attacks are tagged only as melee) plus "while wielding X" requirements. Else the primary default.
  function chooseWeapon(m, bar) {
    // No skill names a weapon: a bar that still swings one (plain melee attacks) gets a fitting weapon; others get none,
    // so no points go to an attribute nothing uses.
    return namedWeapon(bar) || fallbackWeapon(m, bar);
  }
  function namedWeapon(bar) {
    const w = {};
    const add = (k, n) => { if (k && k !== 'melee' && k !== 'ranged') w[k] = (w[k] || 0) + n; };
    for (const s of (bar || [])) if (s) add(skillWeaponClass(s), s.e ? 3 : 1);
    let best = null, bestN = 0;
    for (const k in w) if (w[k] > bestN) { bestN = w[k]; best = k; }
    return best;
  }
  // The attribute of a weapon only the fallback picked (no skill on the bar names it), else null.
  function bareWeaponAttr(m, bar) {
    if (namedWeapon(bar)) return null;
    const c = fallbackWeapon(m, bar);
    return (c && ATTR_OF_WEAPON[c]) || null;
  }
  // v420.69.43 (A1, A2): a bar of plain attacks (Strength attacks, Aura Slicer, Soldier's Strike...) still swings a
  // weapon, and that weapon needs 9 in its attribute for full damage (checklist rule 2). The weapon is the member's
  // preferred weapon line if it has one, else the weapon a skill on the bar wants (Avatar of Grenth: scythe), else a
  // weapon of the primary: a Warrior's axe, sword or hammer, an Assassin's daggers, a Dervish's scythe, a Ranger's bow, a
  // Paragon's spear (the secondary's when the primary has none of that kind). With a Dervish secondary the scythe (hits
  // up to 3 adjacent foes) is as likely as the primary's weapons. The pick only depends on the member and the bar, so
  // generation, scoring and the final attributes agree.
  const NATURAL_WEAPONS = { Warrior: ['axe', 'sword', 'hammer'], Assassin: ['daggers'], Dervish: ['scythe'], Ranger: ['bow'], Paragon: ['spear'] };
  function nameHash(s) {
    if (s._nh !== undefined) return s._nh;
    let h = 7; const n = s.n || ''; for (let i = 0; i < n.length; i++) h = (Math.imul(h, 31) + n.charCodeAt(i)) >>> 0;
    try { s._nh = h; } catch (e) { /* frozen */ }
    return h;
  }
  // 'melee' or 'ranged' when the bar swings a weapon no skill names, else null. Pet attacks are the pet's.
  function barSwingKind(m, bar) {
    let mel = 0, rng = 0;
    for (const s of (bar || [])) {
      if (!s || !s.isAttack || s.t === 'Pet attack') continue;
      const c = skillWeaponClass(s);
      if (c === 'ranged' || RANGED.has(c)) rng++; else mel++;
    }
    if (mel || rng) return rng > mel ? 'ranged' : 'melee';
    // A Warrior with no attack skills still hits with its weapon to charge its adrenaline skills.
    if (m && m.primary === 'Warrior' && (bar || []).some(s => s && s.ad > 0)) return 'melee';
    return null;
  }
  function fallbackWeapon(m, bar) {
    if (!m || !m.primary) return null;
    const kind = barSwingKind(m, bar);
    if (!kind) return null;
    let allowed;
    try { allowed = allowedAttrs(m); } catch (e) { return null; }
    const fits = c => !!c && (kind === 'melee' ? MELEE : RANGED).has(c) && allowed.has(ATTR_OF_WEAPON[c]);
    const pc = m.preferredMainAttr && WEAPON_ATTR[m.preferredMainAttr];
    if (fits(pc)) return pc;
    if (fits(m._prefWeapon)) return m._prefWeapon;
    for (const s of bar) { const k = s && attackNeedOf(s); if (k && k !== 'melee' && fits(k)) return k; } // Avatar of Grenth wants a scythe
    const sec = m.secondary && m.secondary !== 'None' && m.secondary !== 'Random' ? m.secondary : null;
    const groups = [m.primary, sec].map(p => (p && NATURAL_WEAPONS[p] || []).filter(fits)).filter(g => g.length);
    if (!groups.length) {
      const any = ['sword', 'axe', 'hammer', 'scythe', 'daggers', 'bow', 'spear'].filter(fits);
      return any.length ? any[0] : null;
    }
    let h = 0; for (const s of bar) if (s) h = (h + nameHash(s)) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    const g = groups.length > 1 && sec === 'Dervish' ? groups[h & 1] : groups[0];
    return g[(h >>> 1) % g.length];
  }
  // v420.69.43 (A11): non-attack skills that only work through the user's own attacks of one kind: Ranger
  // preparations on arrows, dagger and scythe enchantments, melee-only skills (Warrior's Endurance, Illusionary
  // Weaponry). Returns the kind: a weapon class, or 'melee' for any melee weapon. Skills with a main effect of their
  // own ("Fear Me!", Ebon Dust Aura's Blind, Enraging Charge's speed) and ally-targeted ones don't count.
  const ATTACK_NEED_SKIP = new Set(['"Fear Me!"', 'Ebon Dust Aura', 'Enraging Charge']);
  function attackNeedOf(s) {
    if (!s) return null;
    if (s._nak !== undefined) return s._nak;
    let k = null;
    if (!s.isAttack && !ATTACK_NEED_SKIP.has(s.n)) {
      const d = s.d || '';
      if (/\byour (next )?arrows?\b|\byour bow attacks/i.test(d) || (s.t === 'Preparation' && wieldedWeapon(s) === 'bow')) k = 'bow';
      else if (/\byour (next )?spear attacks?|\byour spears?\b/i.test(d)) k = 'spear';
      else if (/\byour dagger attacks/i.test(d)) k = 'daggers';
      else if (/\byour scythe attacks|\bwith (your|a) scythe\b|\bscythe attack\b/i.test(d)) k = 'scythe';
      else if (/\byour melee attacks|\bhit with a melee attack|\byour next (successful )?melee (hit|attack)|\bfor each melee attack/i.test(d)) k = 'melee';
      else if (s.t === 'Stance' && /attack/i.test(d) && MELEE.has(wieldedWeapon(s) || '')) k = wieldedWeapon(s);
    }
    try { s._nak = k; } catch (e) { /* frozen */ }
    return k;
  }
  function attackServes(x, k) {
    if (!x || !x.isAttack || x.t === 'Pet attack') return false;
    const c = skillWeaponClass(x);
    if (k === 'melee') return c === 'melee' || MELEE.has(c);
    if (MELEE.has(k)) return c === k || c === 'melee';
    return c === k || c === 'ranged';
  }
  // Names of skills on the bar that need attacks of a kind the member doesn't make (Choking Gas on a Monk with no bow
  // attacks). A matching attack skill on the bar keeps such a skill alive, and so do the member's own weapon swings:
  // its primary's skills (a Ranger's preparations, a Mesmer's Illusionary Weaponry, an Assassin's Sharpen Daggers) and
  // skills its primary's weapon serves (Warrior's Endurance on a Dervish's scythe).
  function attackNeedDead(m, bar) {
    let out = null, wcls;
    const own = (m && NATURAL_WEAPONS[m.primary]) || [];
    // E42: the member's own weapon swings serve its skills only while the bar doesn't fight with another weapon (a
    // Ranger's arrow preparations beside Spear Swipe have no arrows to work on)
    const barWeapon = () => (wcls !== undefined ? wcls : (wcls = namedWeapon(bar) || null));
    for (const s of (bar || [])) {
      const k = s && attackNeedOf(s);
      if (!k) continue;
      const fits = c => k === c || (k === 'melee' && MELEE.has(c));
      if ((m && s.p === m.primary) || own.some(fits)) { const w = barWeapon(); if (!w || fits(w)) continue; }
      if (!bar.some(x => x !== s && attackServes(x, k))) (out || (out = [])).push(s.n);
    }
    return out;
  }
  // E10, E12, E15: other skills that do nothing on this bar. A shield skill ("while wielding a shield") needs a bar
  // with a one-handed weapon (axe, sword, spear), or a Warrior or Paragon with no weapon skills; "while you have a sword
  // equipped" needs that weapon; Grapple knocks you down too, so it needs a payoff for being knocked down; an
  // attunement needs 2 more skills of its line, and a skill that works "each time you cast a spell" 2 more spells; an
  // item spell (Ritualist ashes) takes the place of the weapon, so it is dead on a bar of attacks.
  const SHIELD_WEAPONS = new Set(['axe', 'sword', 'spear']);
  // E30: ashes whose drop effect hits foes or helps the party (Grasping Was Kuurong's knockdown, Blind Was Mingson,
  // Lively Was Naomei) still work on an attack bar: cast, drop at once, keep attacking. Only ashes whose worth is in
  // holding them (or a drop effect on yourself) take the place of the weapon there.
  const DROP_USE_RE = /when you drop [\s\S]{0,140}?\b(foes?|party members|allies)\b/i;
  const ashDropUse = s => !!(s && s.t === 'Item spell' && DROP_USE_RE.test(s.d || ''));
  function equipNeedOf(s) {
    if (s._enq !== undefined) return s._enq;
    const d = s.d || '';
    let k = null;
    if (/while wielding a shield/i.test(d)) k = 'shield';
    else {
      const w = /while you have an? (sword|axe|hammer|spear|scythe|bow|daggers?) equipped|while wielding an? (sword|axe|hammer|spear|scythe|bow|daggers?)\b/i.exec(d);
      if (w) k = (w[1] || w[2]).toLowerCase().replace(/^dagger$/, 'daggers');
    }
    const at = /you are attuned to (fire|water|earth|air)\b/i.exec(d);
    try { s._enq = k; s._atl = at ? at[1][0].toUpperCase() + at[1].slice(1).toLowerCase() + ' Magic' : null; } catch (e) { /* frozen */ }
    return k;
  }
  const attuneLineOf = s => { equipNeedOf(s); return s._atl; };
  function needDead(m, bar) {
    let out = null, wcls, rcls;
    const push = n => (out || (out = [])).push(n);
    const weapon = () => (wcls !== undefined ? wcls : (wcls = chooseWeapon(m, bar) || null));
    // E27: the weapon the rest of the bar wields. A "while you have a sword equipped" skill names a sword itself, so
    // the whole bar's weapon always matched it (Deadly Riposte on a Mesmer caster with Swordsmanship 9 scored 8+).
    const restWeapon = () => (rcls !== undefined ? rcls : (rcls = chooseWeapon(m, bar.filter(x => x && !equipNeedOf(x))) || null));
    let atkN = 0; for (const x of bar) if (x && x.isAttack && x.t !== 'Pet attack') atkN++;
    for (const s of bar) {
      if (!s) continue;
      // E41: an attack for another weapon than the one the bar fights with (Distracting Blow, a melee attack, on a spear
      // bar) can't be used. legalAdd keeps fill and the search from adding one, but a must-have skill gets past it. A
      // "Melee attack" works with any melee weapon (Reap Impurities beside a sword), whatever line it scales with.
      if (s.isAttack && s.t !== 'Pet attack') {
        const c = /^Melee attack/i.test(s.t || '') ? 'melee' : skillWeaponClass(s), w = c && weapon();
        if (w && !(c === w || (c === 'melee' && MELEE.has(w)) || (c === 'ranged' && RANGED.has(w)))) { push(s.n); continue; }
      }
      const k = equipNeedOf(s);
      if (k === 'shield') { const w = weapon(); if (w ? !SHIELD_WEAPONS.has(w) : !(m && (m.primary === 'Warrior' || m.primary === 'Paragon'))) push(s.n); continue; }
      if (k) {
        if (bar.some(x => x && x !== s && x.isAttack && skillWeaponClass(x) === k)) continue;
        // no attack of that weapon: it works only where the rest of the bar wields that weapon, or a weapon fighter with
        // no other weapon picks it up for this skill (a Warrior's Riposte); a caster doesn't carry one for a block
        const w = restWeapon();
        if (w ? w !== k : !(m && (MARTIAL_PROFS.has(m.primary) || (MELEE.has(k) && bar.some(x => x && x.n === 'Illusionary Weaponry'))))) push(s.n);
        continue;
      }
      // E33: "while holding a non-dagger weapon" (Way of the Master) does nothing on a bar that fights with daggers
      // E43: it still counts as the bar's one self-enchantment when another skill needs you enchanted (Golden Phoenix Strike)
      if (/while holding a non-dagger weapon/i.test(s.d || '')) {
        if (bar.some(x => x && x !== s && x.isAttack && skillWeaponClass(x) === 'daggers') || weapon() === 'daggers') {
          const needEnch = bar.some(x => x && x !== s && x.tg && x.tg.needs.includes('self_enchanted'));
          const otherEnch = bar.some(x => x && x !== s && x.tg && tagGives(x).has('self_enchanted'));
          if (!needEnch || otherEnch) push(s.n);
        }
        continue;
      }
      // E31: knockdown immunity (Dolyak Signet, Balanced Stance) also makes Grapple floor only the foe
      if (s.n === 'Grapple') { if (!bar.some(x => x && x !== s && /(if|when|whenever) you (are|would be) knocked down|cannot be knocked down/i.test(x.d || ''))) push(s.n); continue; }
      const al = attuneLineOf(s);
      if (al) { if (bar.filter(x => x && x !== s && x.realAttr === al).length < 2) push(s.n); continue; }
      if (s.tg && s.tg.needs.includes('self_casting') && !tagNeedMet('self_casting', s, bar.filter(Boolean), null, null)) { push(s.n); continue; }
      if (s.t === 'Item spell' && atkN >= 2 && !ashDropUse(s)) push(s.n);
    }
    return out;
  }
  function deadNames(m, bar, teamHex) {
    let d = chainInfo(bar, teamHex).dead;
    const w = attackNeedDead(m, bar), q = needDead(m, bar);
    if (w) d = d.concat(w.filter(n => !d.includes(n)));
    if (q) d = d.concat(q.filter(n => !d.includes(n)));
    return d;
  }
  function pickWeaponLine(m, R) {
    if (m.preferredMainAttr && WEAPON_ATTR[m.preferredMainAttr]) return WEAPON_ATTR[m.preferredMainAttr];
    if (!MARTIAL_PROFS.has(m.primary) || m.role !== 'physical') return null;
    const opts = allowedWeaponAttrs(m).filter(a => !m.physKind || (m.physKind === 'ranged' ? RANGED : MELEE).has(WEAPON_ATTR[a]));
    if (!opts.length) return MARTIAL_DEFAULT[m.primary] || null;
    const primary = opts.filter(a => C.PROF_ATTRS[m.primary].includes(a));
    const secondary = opts.filter(a => !C.PROF_ATTRS[m.primary].includes(a));
    // Secondary martial lines (W/D scythe, A/W hammer, W/R bow) should appear often, not as a rarity.
    if (secondary.length && R && R() < 0.45) return WEAPON_ATTR[secondary[Math.floor(R() * secondary.length)]];
    const pool = primary.length ? primary : opts;
    if (!R) return WEAPON_ATTR[pool[0]];
    return WEAPON_ATTR[pool[Math.floor(R() * pool.length)]];
  }
  function skillMatchesWeapon(s, line) {
    if (!line) return false;
    return skillWeaponClass(s) === line || s.weapon === line;
  }
  // ---------- A9: adrenaline skills (bar review checklist rules 12, 15, 16) ----------
  // Using an adrenal skill empties it and takes one strike from every other adrenal skill (wiki: Adrenaline), so past
  // 3 or 4 of them the slow ones (8 strikes) rarely fire. A bar with fewer than 2 attack skills gets 3.
  const ADREN_CAP = 4, ADREN_CAP_FEW_ATTACKS = 3;
  // Per-skill flags, worked out once from the skill text: 1 adrenal; 2 makes YOU lose all adrenaline (Yeti Smash,
  // Hammer Bash, Heavy Blow, Final Thrust, Decapitate, Wild Blow, "On Your Knees!", Burst of Aggression, Meditation,
  // Inspirational Speech; not Ancestor's Visage, where foes lose it), which wipes every other adrenal skill's charge;
  // 4 a non-attack skill that gives its user strikes of adrenaline ("Make Your Time!", Rage of the Ntouka, "You Will
  // Die!", Defensive Stance...), so a bar can charge adrenal skills without hitting; 8 one that does so only under a
  // shout or chant (Signet of Aggression, Soldier's Defense), which counts when the bar has an energy shout or chant.
  // Enraging Charge pays out only when you strike, so it is no source.
  const ADR_FLAGS = new WeakMap();
  function adrFlags(s) {
    let f = ADR_FLAGS.get(s);
    if (f === undefined) {
      const d = s.d || '';
      const gives = !s.isAttack && !/when you successfully strike/i.test(d) && /(?:^|[.!]\s+|\byou\s+)gain (?:\d+\.\.\.)*\d+ strikes? (?:worth )?of adrenaline|you gain one strike of adrenaline/i.test(d);
      f = ((s.ad || 0) > 0 ? 1 : 0) | (/(?:^|[.!]\s+|\byou\s+)lose all adrenaline/i.test(d) ? 2 : 0)
        | (gives ? (/under the effects of a shout or chant/i.test(d) ? 8 : 4) : 0)
        | (isShoutChant(s) && !((s.ad || 0) > 0) ? 16 : 0);
      ADR_FLAGS.set(s, f);
    }
    return f;
  }
  const isAdrenal = s => !!s && (adrFlags(s) & 1) > 0;
  const losesAllAdrenaline = s => !!s && (adrFlags(s) & 2) > 0;
  // Does the bar have a way to charge adrenaline other than weapon hits?
  function barGivesAdrenaline(bar) {
    let shoutSrc = false, energyShout = false;
    for (const x of bar || []) {
      if (!x) continue;
      const f = adrFlags(x);
      if (f & 4) return true;
      if (f & 8) shoutSrc = true;
      if (f & 16) energyShout = true;
    }
    return shoutSrc && energyShout;
  }
  // Skills the user or the idea put on the bar (locks, must-have skills, the must elite): never refused or removed here.
  function adrenalPinned(m, s) {
    if (!m || !s) return false;
    return isLocked(m, s) || (m.mustSkills || []).includes(s.n) || m.mustElite === s.n;
  }
  // Adrenaline comes from weapon hits (taking damage gives only 1/25 of a strike per 1% of Health). Martial primaries
  // swing a weapon between skills; a caster primary (Monk, Necromancer, Mesmer, Elementalist, Ritualist) needs an
  // attack skill or a skill that gives adrenaline. While a bar is being built, a physical-role member counts as
  // attacking (its attacks may come later); a finished bar is judged on its skills alone.
  const buildsAsFighter = m => !!m && (m.role === 'physical' || m.role === 'melee' || m.role === 'ranged');
  function canChargeAdrenaline(m, bar, building) {
    if (!m || MARTIAL_PROFS.has(m.primary) || (building && buildsAsFighter(m))) return true;
    return (bar || []).some(x => x && x.isAttack) || barGivesAdrenaline(bar);
  }
  const adrenalCapFor = nAttacks => (nAttacks >= 2 ? ADREN_CAP : ADREN_CAP_FEW_ATTACKS);
  // legalAdd hook: may s join bar? Pinned skills always may. The fill never goes past the cap (pinned adrenal skills
  // count toward it, so an idea core with 4 of them gets no more), never mixes a "lose all adrenaline" skill with
  // another adrenal skill, gives no adrenal skill to a bar that cannot charge it, and never swaps out the last attack
  // that charges the free adrenal skills already on a caster's bar.
  function adrenalineAddOK(m, bar, s) {
    if (!s) return true;
    const fs = adrFlags(s), martial = !m || MARTIAL_PROFS.has(m.primary);
    if (!(fs & 3) && (martial || s.isAttack || (fs & 4))) return true; // most skills: nothing to check
    if (adrenalPinned(m, s)) return true;
    let nAd = 0, nAtk = s.isAttack ? 1 : 0, wiper = false, freeAd = false, charge = martial || !!(fs & 4) || !!s.isAttack || buildsAsFighter(m);
    let shoutSrc = !!(fs & 8), energyShout = !!(fs & 16);
    for (const x of bar || []) {
      if (!x) continue;
      const f = adrFlags(x);
      if (f & 1) { nAd++; if (!freeAd && !adrenalPinned(m, x)) freeAd = true; }
      if (f & 2) wiper = true;
      if (x.isAttack) { nAtk++; charge = true; } else if (f & 4) charge = true;
      if (f & 8) shoutSrc = true;
      if (f & 16) energyShout = true;
    }
    if (shoutSrc && energyShout) charge = true;
    if (fs & 1) {
      if (nAd + 1 > adrenalCapFor(nAtk) || wiper || !charge) return false;
    } else if (!charge && freeAd) return false;
    if ((fs & 2) && nAd > 0) return false;
    return true;
  }
  // Indexes of free skills that break the rules on a finished bar (pinned names are never listed): with nothing to
  // charge them, every free adrenal skill; a "lose all adrenaline" skill beside another adrenal skill, the free wipers
  // (or, when a wiper is pinned, every free adrenal skill and wiper); past the cap, the slowest free adrenal skills.
  function adrenalineViolations(m, bar, pinned) {
    if (!(bar || []).some(x => x && (adrFlags(x) & 3))) return [];
    const pin = s => (pinned && pinned.has(s.n)) || adrenalPinned(m, s);
    const idx = [], live = bar.map((s, i) => ({ s, i })).filter(x => x.s);
    const rest = () => live.filter(x => !idx.includes(x.i));
    const drop = arr => arr.filter(x => !pin(x.s) && !idx.includes(x.i)).forEach(x => idx.push(x.i));
    if (!canChargeAdrenaline(m, live.map(x => x.s), false)) drop(live.filter(x => isAdrenal(x.s)));
    const W = rest().filter(x => losesAllAdrenaline(x.s));
    if (W.some(w => rest().some(x => x !== w && isAdrenal(x.s)))) {
      if (W.some(w => pin(w.s))) drop(rest().filter(x => isAdrenal(x.s) || losesAllAdrenaline(x.s)));
      else drop(W);
    }
    const ad = rest().filter(x => isAdrenal(x.s)), over = ad.length - adrenalCapFor(rest().filter(x => x.s.isAttack).length);
    if (over > 0) drop(ad.filter(x => !pin(x.s)).sort((a, b) => (b.s.ad - a.s.ad) || ((a.s.pow || 0) - (b.s.pow || 0))).slice(0, over));
    return idx;
  }
  // Post-GA guarantee: a free skill adrenalineViolations lists is swapped for the best legal skill of the same kind
  // (elite for elite), judged by the bar's score; a healer's or protector's role floor and met team needs are kept.
  function repairAdrenalineBars(members, plans, allegiance, getPool, settings, frozen, only) {
    const needsMet = () => (settings && settings.teamNeeds && typeof teamNeedsCoverage === 'function') ? ((teamNeedsCoverage(members, settings.teamNeeds) || {}).items || []).filter(it => it.need > 0 && it.have >= it.need).length : 0;
    members.forEach((m, i) => {
      if ((only != null && i !== only) || !m || !m.bar || m.bar.length !== 8 || (frozen && frozen.has(i)) || isBuildLocked(m) || m._frozen) return;
      const pinned = new Set((((plans && plans[i] && plans[i].placed) || []).map(p => p.s.n)));
      if (!adrenalineViolations(m, m.bar, pinned).length) return;
      const size = members.length, ts = teamState(members, i), n0 = needsMet();
      const P = (getPool || getDefaultPool)(m, allegiance);
      const val = b => evaluateBar(Object.assign({}, m, { attrs: [] }), b, ts, size).score;
      let changed = false;
      for (let guard = 0; guard < 8; guard++) {
        const slot = adrenalineViolations(m, m.bar, pinned)[0];
        if (slot == null) break;
        const old = m.bar[slot], rest = m.bar.filter((_, j) => j !== slot);
        const cands = P.filter(c => c && c !== old && !!c.e === !!old.e && !rest.some(x => x && x.n === c.n) && legalAdd(m, rest, c, allegiance))
          .map(c => { const nb = m.bar.slice(); nb[slot] = c; return [nb, val(nb)]; }).sort((a, b) => b[1] - a[1]);
        let done = false;
        for (const [nb] of cands.slice(0, 12)) {
          if ((m.role === 'healer' || m.role === 'protector') && !roleFloorOK(nb, m.role)) continue;
          const keep = m.bar; m.bar = nb;
          if (needsMet() < n0) { m.bar = keep; continue; }
          done = true; changed = true; break;
        }
        if (!done) break;
      }
      if (changed) { try { finalize(m, allegiance, settings); } catch (e) { /* keep */ } }
    });
  }
  // Rule 12, "prefer an energy attack or a stance for the rest": once a fighter's bar holds 3 adrenal skills, a 4th
  // (slow ones most) is a weaker pick and an energy attack or a stance a better one. addScore and the GA's weighted
  // picks both use this.
  const energyAttackOrStance = s => !isAdrenal(s) && ((s.isAttack && (s.en || 0) > 0) || isStanceSkill(s));
  const adrenalCount = bar => { let n = 0; for (const x of bar || []) if (x && (adrFlags(x) & 1)) n++; return n; };
  function adrenalAddAdj(m, bar, s) {
    if (adrenalCount(bar) < 3) return 0;
    if (isAdrenal(s)) return adrenalPinned(m, s) ? 0 : -1 - ((s.ad || 0) >= 7 ? 0.5 : 0);
    return m && m.role === 'physical' && energyAttackOrStance(s) ? 0.6 : 0;
  }
  function adrenalPickMul(m, adrN, s) {
    if (adrN < 3 || !s) return 1;
    if (isAdrenal(s)) return (s.ad || 0) >= 7 ? 0.4 : 0.6;
    return m && m.role === 'physical' && energyAttackOrStance(s) ? 1.5 : 1;
  }
  function legalAdd(m, bar, s, allegiance) {
    if (bar.includes(s)) return false;
    if (s.e && bar.some(x => x.e)) return false;
    if (s.v) { if (!pveAllowed(m)) return false; if (bar.filter(x => x.v).length >= MAX_PVE) return false; } // PvE-only: member 1, or a hero with Allow PvE-Only Skills, max 3
    if (s.k && allegiance === undefined) return false;
    if (!(m && isLocked(m, s)) && !weaponOK(m, bar, s)) return false;
    // NB-12: do not add an elite whose attribute cannot be invested (secondary inherent).
    if (s.e && m && !eliteAttrInvestable(m, s) && !isLocked(m, s) && !(m.mustElite && s.n === m.mustElite)) return false;
    if (m && m.physKind && !physKindAllows(m.physKind, s)) return false;
    if (chargesUpkeep(s) && netRegenPips(m, bar.concat([s])) < 0) return false; // v31: never below 0 pips
    const attrs = new Set(bar.map(x => x.realAttr).filter(a => a && !gripLine(m, a))); if (s.realAttr && !gripLine(m, s.realAttr)) attrs.add(s.realAttr);
    if (attrs.size > 4) return false;
    if (isChainy(s) && chainInfo(bar.concat([s]), true).depth >= (ideaPinsChainy(m) ? 5 : 3)) return false; // A14: an idea whose core is a chain may complete it
    if (!adrenalineAddOK(m, bar, s)) return false; // A9: adrenaline cap, "lose all adrenaline", nothing to charge it
    // E12: an item spell (Ritualist ashes) takes the place of the weapon, so it doesn't join a bar of attacks or a physical member
    if (s.t === 'Item spell' && !ashDropUse(s) && !(m && (isLocked(m, s) || (m.mustSkills || []).includes(s.n))) && (buildsAsFighter(m) || bar.filter(x => x && x.isAttack && x.t !== 'Pet attack').length >= 2)) return false;
    // v420.69.34: do not open a new attribute line just for a weakly-scaling utility
    // (prefer no-attribute Resurrect over Flesh of My Flesh). A weak res may still
    // open a line if this member has no no-attribute / already-funded res.
    if (!(m && isLocked(m, s)) && !(m && m._ideaLine && (m.mustSkills || []).includes(s.n)) && s.realAttr && skillScaleKind(s) !== 'strong') { // A7: an idea's own add-on (Power Drain) may open its line
      const hasLine = (bar || []).some(x => x && x.realAttr === s.realAttr);
      if (!hasLine && !(isRes(s) && !cheaperResExists(m, bar))) return false;
    }
    return true;
  }
  function teamState(members, exclude) {
    const pr = new Map(), co = new Map(), tg = new Map(); let res = 0, spirits = 0;
    members.forEach((m, i) => { if (i === exclude || !m.bar) return; for (const s of m.bar) { for (const x of s.pr) pr.set(x, (pr.get(x) || 0) + 1); for (const x of s.co) co.set(x, (co.get(x) || 0) + 1); if (s.f.has('hex_removal')) pr.set('_hexrem', (pr.get('_hexrem') || 0) + 1); if (s.f.has('energy_battery')) pr.set('_battery', (pr.get('_battery') || 0) + 1); if (s.f.has('resurrection')) res++; if (s.spirit) spirits++; if (s.tg) for (const x of tagGives(s)) tg.set(x, (tg.get(x) || 0) + 1); } });
    return { pr, co, res, spirits, tg };
  }
  const STATE_SKIP = new Set(['after_lead', 'after_offhand', 'dervish_enchant_removed']);
  function addScore(m, bar, s, ts, size) {
    let v = fit(s, m.role) * 1.6;
    for (const r of ROLES) if (r !== m.role) v += fit(s, r) * 0.15;
    // attribute coherence
    const attrs = new Set(bar.map(x => x.realAttr).filter(Boolean));
    if (s.realAttr) {
      if (attrs.has(s.realAttr)) v += 1.1;
      else { const n = attrs.size + (s.realAttr === PRIMARY[m.primary] && !attrs.has(s.realAttr) ? 0 : 0); v += n < 2 ? 0.3 : n === 2 ? 0 : -2; } // 3rd line: no penalty (12/10/8 builds are normal); 4th line -2
      if (s.realAttr === PRIMARY[m.primary]) v += 0.3;
      // preferred main attribute bias – makes this the primary skill focus
      if (m.preferredMainAttr && s.realAttr === m.preferredMainAttr) v += focusOf(m).bias;
      // martial secondary weapon line (e.g. W/D scythe): those attacks are a feature, not a penalty
      if (m._weaponLine && skillMatchesWeapon(s, m._weaponLine)) {
        v += 1.5;
      }
      if (s.realAttr && skillScaleKind(s) !== 'strong' && !(bar || []).some(x => x && x.realAttr === s.realAttr)) v -= 4;
    } else if (!s.title) v -= 0.2;
    // synergy inside the bar and with the team
    for (const x of bar) {
      for (const st of s.pr) if (!STATE_SKIP.has(st) && x.co.includes(st)) v += 0.9;
      for (const st of s.co) if (!STATE_SKIP.has(st) && x.pr.includes(st)) v += 0.9;
    }
    for (const st of s.co) if (!STATE_SKIP.has(st) && ts.pr.get(st)) v += 0.4;
    for (const st of s.pr) if (!STATE_SKIP.has(st) && ts.co.get(st)) v += 0.4;
    if (s.co.includes('spirit') && !s.spirit && !bar.some(x => x.spirit) && !ts.spirits) v -= 2;
    if (s.co.includes('dervish_enchant') && !bar.some(x => x.pr.includes('dervish_enchant'))) v -= 0.8;
    // energy
    const pips = PIPS[m.primary] || 4, budget = pips / 3 + 0.4 + (bar.concat([s]).some(x => x.f.has('energy_self')) ? 0.4 : 0) + modBudget(m, bar.concat([s]));
    const load = barLoad(m, bar.concat([s]));
    v += modSkillBonus(m, s);
    if (m.secMod && s.realAttr === m.secMod) v -= 0.4;   // usable, but only at the fixed rank 5
    if (load > budget * 1.6) v -= Math.min(3, (load - budget * 1.6) * 2.5);
    // redundancy and team needs
    const resOnBar = bar.filter(x => x.f.has('resurrection')).length;
    const resTarget = size >= 6 ? 3 : 2;
    if (s.f.has('resurrection')) { if (resOnBar >= 1) v -= 3; else if (ts.res < resTarget) v += 2.2; else v -= 0.5; }
    if (m._needHardRes && isHardRes(s) && bar.filter(isHardRes).length < m._needHardRes) v += 12;
    if (s.f.has('hex_removal') && !ts.pr.get('_hexrem')) v += 0.3;
    if (s.e) v += 0.8;
    if (s.v) v += 1.2; // PvE-only skills are usually stronger than same-slot profession skills
    if (s.ad && !['physical'].includes(m.role)) v -= 1;
    v += adrenalAddAdj(m, bar, s); // A9
    if (s.isAttack && m.role !== 'physical') v -= 0.8;
    if (s.f.has('self_condition')) v -= 0.3;
    if (s.t === 'Stance') {
      const nSt = bar.filter(x => x.t === 'Stance').length;
      if (nSt === 0 && wantsStance(m) && stanceSuitable(m, bar, s)) v += 2.2;
      if (nSt >= 1) v -= 2;
      if (nSt >= 2) v -= 6;
      if (nSt >= 1 && bar.some(x => x.t === 'Stance' && stancePairConflict(x, s) === 'same')) v -= 3;
    }
    // v9 quality: combos, damage mix / efficiency, energy, utility slots
    if (QUALITY_GEN) {
      const comboGain = barCombos(bar.concat([s])).length - barCombos(bar).length;
      if (comboGain > 0) v += Math.min(3, comboGain * 2.0);
      if (['physical', 'caster'].includes(m.role)) {
        const tpe = skillDamageTypes(s), prof = barDamageProfile(m, bar);
        if (tpe.aoe && !prof.counts.aoe) v += 0.8;
        if (tpe.spike && !prof.counts.spike) v += 0.5;
        if ((tpe.sustained || tpe.degen) && !prof.counts.sustained && !prof.counts.degen) v += 0.5;
        if (tpe.any) v += Math.min(1.0, skillEfficiency(s, guessRank(m, s.realAttr), energyCostMul(m, s)).score / 15);
        const utilN = bar.filter(isDefenseOrUtility).length;
        if (utilN < 2 && isDefenseOrUtility(s)) v += 1.0;
      }
      if (bar.length >= 5 && (s.en || 0) >= 10 && s.t !== 'Stance' && !s.f.has('energy_self')) {
        const er = energyRating(m, bar.concat([s]), size);
        if (er.rating === 'burst') v -= 1.2;
      }
      if (s.f.has('energy_self') && bar.length >= 4) v += 0.6;
      v += varietyScore(m, bar, s);
    }
    // NB-10 fix 14: Favor AoE is a real generation and fitness bias, strong enough that
    // same-seed on vs off can differ when AoE options exist.
    // NB-11 fix 10: lighter (was 4.5) so AoE stays a tie-breaker instead of displacing better bar fits.
    if (m._favorAoe && s.f && isAoeDamage(s)) v += 1.5;
    // 420.69.49 (AMG): Hard Mode leans every bar toward keeping itself alive and its energy up.
    if (m._hardMode && s.f) {
      if (isSelfSurvival(s)) { const nS = bar.filter(isSelfSurvival).length; v += nS === 0 ? 2.5 : (nS === 1 ? 0.8 : 0); }
      if (s.f.has('energy_self') && !bar.some(x => x && x.f && x.f.has('energy_self'))) v += 0.8;
    }
    return v;
  }
  function softPick(cands, temp, R) {
    if (!cands.length) return null;
    if (temp <= 0) return cands[0].s;
    const top = cands.slice(0, 10), mx = top[0].v;
    const w = top.map(c => Math.exp((c.v - mx) / temp)), tot = w.reduce((a, b) => a + b, 0);
    let r = R() * tot; for (let i = 0; i < top.length; i++) { r -= w[i]; if (r <= 0) return top[i].s; } return top[top.length - 1].s;
  }
  // ---------- Preferred Main Attribute ----------
  // A user-chosen Main attribute (_userPref) is a real build constraint: about 5 skills from that
  // line (capped by the legal pool and locks), a strong draw/solver bias so points land there, and
  // an elite from that line when one exists (not a hard fail if the line has no elite).
  // Random / suggested / temporary GA prefs stay soft (min 0).
  const PREF_MIN = 0;
  const FOCUS_DEFAULT = { min: 0, elite: false, bias: 3, fill: 2, weight: 5, eliteBias: 0 };
  const USER_PREF_FOCUS = { min: 5, elite: true, bias: 6, fill: 4, weight: 16, eliteBias: 8 };
  const FOCUS = { strict: FOCUS_DEFAULT, medium: FOCUS_DEFAULT, soft: FOCUS_DEFAULT };
  const focusOf = m => (m && m._userPref && m.preferredMainAttr) ? USER_PREF_FOCUS : FOCUS_DEFAULT;
  function lockSkillList(m) {
    if (m && m._locks && m._locks.length) return m._locks;
    const items = parseLockItems((m && (m.lockedNames || m.locked)) || []);
    const out = [];
    for (const it of items) {
      const s = ((m && m.bar) || []).find(x => x && x.n === it.n) || (m ? findNamedSkill(it.n, m) : null);
      if (s) out.push(s);
    }
    return out;
  }
  function lockedEliteSatisfies(m, bar) {
    if (lockSkillList(m).some(s => s.e)) return true;
    const el = (bar || []).find(s => s.e);
    return !!(el && isLocked(m, el));
  }
  const prefNeed = m => {
    if (!m || !m.preferredMainAttr) return 0;
    const min = focusOf(m).min;
    if (!min) return 0;
    const off = lockSkillList(m).filter(s => s.realAttr !== m.preferredMainAttr).length;
    let need = Math.min(min, Math.max(0, 8 - off));
    try {
      const avail = pool(m).filter(s => s && s.realAttr === m.preferredMainAttr).length;
      need = Math.min(need, avail);
    } catch (e) { /* pool may not be ready */ }
    return need;
  };
  const prefCount = (m, bar) => bar.filter(s => s.realAttr === m.preferredMainAttr).length;
  function prefOK(m, bar) {
    if (!m.preferredMainAttr) return true;
    const el = (bar || []).find(s => s.e);
    if (focusOf(m).elite && !(el && el.realAttr === m.preferredMainAttr) && !lockedEliteSatisfies(m, bar)) return false;
    return prefCount(m, bar) >= prefNeed(m);
  }
  // A swap of `out` for `cand` may not lower the preferred count below the minimum, nor move the elite off it.
  function prefSwapOK(m, bar, out, cand) {
    const pref = m.preferredMainAttr; if (!pref) return true;
    if (out.realAttr === pref && cand.realAttr !== pref && prefCount(m, bar) - 1 < prefNeed(m)) return false;
    if (focusOf(m).elite && out.e && out.realAttr === pref && !(cand.e && cand.realAttr === pref)) return false;
    return true;
  }
  // A swap may not remove the pet anchor (Charm/Comfort Animal) while the bar still has skills that need the pet.
  function petSwapOK(m, bar, out, cand) {
    // Do not introduce a pet-dependent skill unless an anchor will still be on the bar.
    if (cand && needsPet(cand) && !cand.anchor && !((out && out.anchor) || bar.some(s => s !== out && s.anchor))) return false;
    if (!out || !out.anchor || (cand && cand.anchor)) return true;
    return bar.some(s => s !== out && s.anchor) || !bar.some(s => s !== out && needsPet(s));
  }
  function isBuildLocked(m) { return !!(m && m.buildLocked); }
  // A14: on an idea bar the idea's core and the chosen secondary's add-ons (mustSkills, mustElite) are pinned like
  // locks for as long as the bar carries the idea (ideaCheck clears _idea when it drops one). Before this, only user
  // locks (_locks) counted as locked, so mutation, crossover and the repair passes could swap core skills out and the
  // GA only paid a small penalty for it.
  function isIdeaPin(m, s) { return !!(m && m._idea && s && (s.n === m.mustElite || (m.mustSkills && m.mustSkills.includes(s.n)))); }
  function ideaPinNames(m) { return (m && m._idea) ? [...new Set([m.mustElite].concat(m.mustSkills || []).filter(Boolean))] : []; }
  // An idea whose core has a skill that must follow another (an off-hand after a lead, a payoff on a knocked-down foe)
  // needs the rest of its chain: legalAdd's chain-depth limit (2 steps) is raised for it, or the search could never add
  // the lead attack that starts a core chain of 3 or 4 (ass-12-013: lead, Entangling Asp, Falling Spider, Horns of the Ox).
  const PIN_CHAINY = new Map();
  function ideaPinsChainy(m) {
    if (!m || !m._idea || !m.mustSkills || !m.mustSkills.length) return false;
    const key = m.mustSkills.join('|');
    let v = PIN_CHAINY.get(key);
    if (v === undefined) { v = m.mustSkills.some(n => { const k = DB && DB.all.find(q => q.n === n); return !!(k && k.hard && k.hard.length); }); if (PIN_CHAINY.size > 5000) PIN_CHAINY.clear(); PIN_CHAINY.set(key, v); }
    return v;
  }
  // Names a pass must not swap out: user locks plus the idea's pins.
  function lockNameSet(m) { return new Set(((m && m._locks) || []).map(s => s && s.n).filter(Boolean).concat(ideaPinNames(m))); }
  // Put back any pinned idea skill the bar lost: the idea's elite takes the bar's other elite's slot; another skill
  // takes an empty slot, else the weakest slot that is neither locked nor pinned (one on a line the pins don't use first).
  function restoreIdeaPins(m, bar, plan, allegiance) {
    const pins = ideaPinNames(m);
    if (!pins.length || !bar) return bar;
    const missing = pins.filter(n => !bar.some(s => s && s.n === n));
    if (!missing.length) return bar;
    const out = bar.slice(); while (out.length < 8) out.push(null);
    const lockN = new Set(((plan && plan.placed) || []).map(p => p.s.n).concat(((m && m._locks) || []).map(s => s && s.n)));
    const pinSk = pins.map(n => out.find(s => s && s.n === n) || findNamedSkill(n, m, allegiance)).filter(Boolean);
    const pinLines = new Set(pinSk.map(s => s.realAttr).filter(Boolean));
    const open = j => !out[j] || (!lockN.has(out[j].n) && !isIdeaPin(m, out[j]));
    for (const n of missing) {
      const s = pinSk.find(k => k.n === n);
      if (!s) continue;
      let at = s.e ? out.findIndex((x, j) => x && x.e && open(j)) : -1;
      if (at < 0) at = out.findIndex(x => !x);
      if (at < 0) {
        let bv = Infinity;
        for (let j = 0; j < out.length; j++) {
          const x = out[j];
          if (!x || x.e || !open(j)) continue;
          const v = (x.pow || 0) + (x.realAttr && pinLines.has(x.realAttr) ? 1 : 0);
          if (v < bv) { bv = v; at = j; }
        }
      }
      if (at < 0) continue;
      if (s.e) for (let j = 0; j < out.length; j++) if (j !== at && out[j] && out[j].e && open(j)) out[j] = null;
      out[at] = s;
    }
    return out;
  }
  function isLocked(m, s) {
    if (!s) return false;
    if (isIdeaPin(m, s)) return true;
    const locks = m && (m._locks || []);
    if (!locks.length) return false;
    return locks.some(l => l === s || l.n === s.n || (l.skill && l.skill.n === s.n));
  }
  function lockSwapOK(m, bar, out, cand) { return !isLocked(m, out); }
  function parseLockItems(raw) {
    const items = [];
    for (const item of (raw || [])) {
      if (!item) continue;
      if (typeof item === 'string') items.push({ n: item, slot: null });
      else if (typeof item === 'object') {
        const n = item.n || item.name;
        if (!n) continue;
        let slot = item.slot;
        if (slot == null || slot === '') slot = null;
        else slot = slot | 0;
        items.push({ n, slot });
      }
    }
    return items;
  }
  // Keep slotted locks in their exact bar indices after any reorder or fill.
  function reseatLocks(m, bar) {
    if (!bar || !bar.length) return bar;
    const pins = (m._lockSlots || []).filter(l => l && l.n && l.slot != null && l.slot >= 0 && l.slot < 8);
    if (!pins.length) return bar;
    const out = bar.slice();
    const placed = new Array(out.length).fill(null);
    const used = new Set();
    for (const l of pins) {
      if (l.slot >= out.length) continue;
      const idx = out.findIndex((s, i) => !used.has(i) && s && s.n === l.n);
      if (idx < 0) continue;
      if (placed[l.slot]) continue;
      placed[l.slot] = out[idx];
      used.add(idx);
    }
    const rest = out.filter((_, i) => !used.has(i));
    let r = 0;
    const next = [];
    for (let i = 0; i < out.length; i++) next[i] = placed[i] || rest[r++];
    return next;
  }
  function cloneMember(pm) {
    const m = Object.assign({}, pm);
    m.bar = (pm.bar || []).slice();
    m.attrs = (pm.attrs || []).map(a => Array.isArray(a) ? a.slice() : a);
    m.codeSkills = (pm.codeSkills || []).slice();
    m.alsoRoles = (pm.alsoRoles || []).slice();
    m.issues = (pm.issues || []).slice();
    m._locks = (pm._locks || []).slice();
    m._lockSlots = (pm._lockSlots || []).map(l => ({ n: l.n, slot: l.slot }));
    m.lockedNames = (pm.lockedNames || []).slice();
    m.mustSkills = (pm.mustSkills || []).slice();
    m.forcedBar = (pm.forcedBar || []).slice();
    if (pm.equip && typeof pm.equip === 'object') m.equip = Array.isArray(pm.equip) ? pm.equip.slice() : Object.assign({}, pm.equip);
    return m;
  }
  function cloneFrozen(pm) {
    const m = cloneMember(pm);
    m.buildLocked = true;
    return m;
  }
  const swapOK = (m, bar, out, cand) => prefSwapOK(m, bar, out, cand) && petSwapOK(m, bar, out, cand) && lockSwapOK(m, bar, out, cand);

  function findNamedSkill(name, m, allegiance) {
    if (!name || !DB) return null;
    const all = DB.all.filter(s => s.n === name);
    if (!all.length) return null;
    if (all.length === 1) return all[0];
    const P = pool(m).filter(s => !s.k || allegiance !== undefined);
    return P.find(s => s.n === name) || all[0];
  }
  // Validate locked skills for a member (up to a full bar of 8). Returns
  // { skills, slots, errors, suggestedPref, suggestedRole }. Errors are shown
  // to the user; locked skills are never dropped silently. A slot index, when
  // given, is the exact bar position the skill must keep across generate/reroll.
  function validateLocks(m, allegiance) {
    const items = parseLockItems(m.lockedNames || m.locked || []);
    const errors = [], skills = [], slots = [];
    if (items.length > 8) errors.push('At most 8 skills can be locked (got ' + items.length + ').');
    const seen = new Set(), seenSlot = new Set();
    for (const item of items.slice(0, 8)) {
      const name = item.n;
      if (seen.has(name)) { errors.push(name + ' is locked more than once.'); continue; }
      seen.add(name);
      if (item.slot != null) {
        if (item.slot < 0 || item.slot > 7) { errors.push(name + ' has an invalid lock slot (' + item.slot + ').'); continue; }
        if (seenSlot.has(item.slot)) { errors.push('Two skills are locked in slot ' + (item.slot + 1) + '.'); continue; }
        seenSlot.add(item.slot);
      }
      const s = findNamedSkill(name, m, allegiance);
      if (!s) { errors.push('Unknown locked skill: ' + name + '.'); continue; }
      if (isBanned(s)) { errors.push(s.n + ' is never used in generated builds. Pick a different skill.'); continue; }
      const allowed = [m.primary, m.secondary, 'Common'];
      if (!allowed.includes(s.p)) {
        errors.push(s.n + ' is a ' + s.p + ' skill, but this slot is ' + m.primary + '/' + (m.secondary === 'None' ? 'x' : m.secondary) + '. Change the profession or pick a different skill.');
        continue;
      }
      if (s.v && !pveAllowed(m)) { errors.push(s.n + ' is PvE-only. PvE-only skills are allowed on party member 1 (the player), or on a hero with Allow PvE-Only Skills on.'); continue; }
      if (s.pet && !m.pets) { errors.push(s.n + ' is a pet skill. Turn on Ranger pets, or pick a different skill.'); continue; }
      const secP = m.secondary !== 'None' ? PRIMARY[m.secondary] : null;
      if (s.realAttr && s.realAttr === secP && m.secMod !== secP) {
        errors.push(s.n + ' uses ' + s.realAttr + ', the primary attribute of the secondary profession, which this slot cannot invest in.');
        continue;
      }
      skills.push(s);
      slots.push({ n: s.n, slot: item.slot });
    }
    if (skills.filter(s => s.e).length > 1) {
      errors.push('Two elites are locked (' + skills.filter(s => s.e).map(s => s.n).join(', ') + '). A bar can have only one elite.');
    }
    const lockPve = skills.filter(s => s.v);
    if (lockPve.length > MAX_PVE) {
      errors.push('At most ' + MAX_PVE + ' PvE-only skills fit on a bar (locked: ' + lockPve.map(s => s.n).join(', ') + ').');
    }
    // v420.69-20: a locked elite from a different attribute than the main attribute is allowed; the lock
    // satisfies the elite half of the main-attribute rule and must never fail generation.
    if (!errors.length && skills.length) {
      // 420.69.50: check the locks as locks. legalAdd waives its build-taste rules for locked skills (a weak skill
      // opening its own attribute line, weapon match, ashes on a fighter), and generation sets m._locks the same way.
      // Without this, a lone Energy Surge, Power Drain, Blood is Power or Signet of Recall could not be locked at all.
      const mv = Object.assign({}, m, { _locks: skills.slice() });
      const bar = [];
      for (const sk of skills) {
        if (!legalAdd(mv, bar, sk, allegiance)) {
          errors.push(bar.length
            ? 'Locked skills cannot be used together: ' + sk.n + ' conflicts with ' + bar.map(x => x.n).join(', ') + ' (weapon line, elite, upkeep, adrenaline, or a hard skill chain).'
            : sk.n + ' cannot be locked on this bar (its upkeep, weapon type or allegiance does not fit this member).');
          break;
        }
        bar.push(sk);
      }
    }
    let suggestedPref = null, suggestedRole = null;
    const lockEl = skills.find(s => s.e);
    if (lockEl && lockEl.realAttr) suggestedPref = lockEl.realAttr;
    else {
      const counts = {};
      for (const sk of skills) if (sk.realAttr) counts[sk.realAttr] = (counts[sk.realAttr] || 0) + 1;
      const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
      if (top && counts[top] >= 2) suggestedPref = top;
    }
    if (skills.length) {
      let best = null, bv = 0;
      for (const r of ROLES) {
        const v = skills.reduce((a, sk) => a + fit(sk, r), 0);
        if (v > bv) { bv = v; best = r; }
      }
      if (best && bv >= 3) suggestedRole = best;
    }
    return { skills, slots, errors, suggestedPref, suggestedRole };
  }
  // Pet option: a bar with pet skills gets Charm Animal or Comfort Animal (best scoring) in its weakest free slot;
  // if no legal swap exists the pet skills are replaced instead.
  function enforcePet(m, bar, P, ts, size, allegiance) {
    if (!m.pets || !bar.some(needsPet) || bar.some(s => s.anchor)) return bar;
    const hx = !!ts.pr.get('hexed'), dead = b => chainInfo(b, hx).dead.length;
    // weakest slots first, non-pet skills before pet skills (a pet skill may go if another one stays)
    const petN = bar.filter(needsPet).length;
    const outs = bar.map((s, i) => ({ s, i })).filter(x => !x.s.e && !isLocked(m, x.s) && (!needsPet(x.s) || petN >= 2))
      .map(x => ({ ...x, v: addScore(m, bar.filter((_, j) => j !== x.i), x.s, ts, size) + (needsPet(x.s) ? 100 : 0) })).sort((a, b) => a.v - b.v);
    const anchors = P.filter(s => s.anchor);
    for (const o of outs) {
      const rest = bar.filter((_, j) => j !== o.i);
      const c = anchors.filter(a => legalAdd(m, rest, a, allegiance) && prefSwapOK(m, bar, o.s, a)).sort((a, b) => addScore(m, rest, b, ts, size) - addScore(m, rest, a, ts, size));
      for (const a of c) { const nb = rest.slice(); nb.splice(o.i, 0, a); if (dead(nb) <= dead(bar)) return nb; }
    }
    for (let g = 0; g < 8 && bar.some(needsPet); g++) {
      const i = bar.findIndex(sk => needsPet(sk) && !isLocked(m, sk)); if (i < 0) break; const rest = bar.filter((_, j) => j !== i);
      const c = P.filter(s => !s.e === !bar[i].e && !s.pet && legalAdd(m, rest, s, allegiance) && prefSwapOK(m, bar, bar[i], s)).map(s => ({ s, v: addScore(m, rest, s, ts, size) })).sort((a, b) => b.v - a.v);
      if (!c.length) break; rest.splice(i, 0, c[0].s); bar = rest;
    }
    return bar;
  }
  // NB-10 fix 18: a pet bar must have Charm Animal or Comfort Animal. Prefer that package
  // when pets are on and this is a Ranger (especially Beast Mastery or a locked Ranger/None).
  function ensurePetAnchor(m, allegiance) {
    if (!m || !m.pets || !(m.bar || []).length) return;
    const hasAnchor = (m.bar || []).some(s => s && (s.anchor || (typeof PET_ANCHOR !== 'undefined' && PET_ANCHOR.has(s.n))));
    const hasPetSkills = (m.bar || []).some(s => typeof needsPet === 'function' && needsPet(s));
    const ranger = m.primary === 'Ranger' || m.secondary === 'Ranger';
    const wantPackage = ranger && (m.preferredMainAttr === 'Beast Mastery' || (m.profLocked && (m.secondary === 'None' || !m.secondary)));
    if (!hasAnchor && (hasPetSkills || wantPackage)) {
      const P = (typeof pool === 'function') ? pool(m) : [];
      if (hasPetSkills && typeof enforcePet === 'function') {
        const ts = { pr: new Map(), co: new Map(), res: 0, spirits: 0 };
        m.bar = enforcePet(m, m.bar, P, ts, 8, allegiance || 'L');
      } else if (wantPackage) {
        const anchor = P.find(s => s && ((s.anchor) || (typeof PET_ANCHOR !== 'undefined' && PET_ANCHOR.has(s.n))));
        if (anchor) {
          const j = m.bar.map((s, i) => i).filter(i => m.bar[i] && !m.bar[i].e && !(typeof isLocked === 'function' && isLocked(m, m.bar[i]))).pop();
          if (j != null) m.bar[j] = anchor;
        }
      }
    }
  }
  function enforcePref(m, bar, P, ts, size, allegiance) {
    const pref = m.preferredMainAttr; if (!pref) return bar;
    bar = bar.slice();
    const deadFree = b => !chainInfo(b, !!ts.pr.get('hexed')).dead.length && chainInfo(b, true).depth < 3;
    // elite from the preferred attribute (strict focus only). A locked off-attribute elite stays; the lock satisfies the rule.
    const ei = bar.findIndex(s => s.e);
    if (focusOf(m).elite && (ei < 0 || bar[ei].realAttr !== pref) && !(ei >= 0 && isLocked(m, bar[ei]))) {
      let at = ei, rest;
      if (ei >= 0) rest = bar.filter((_, j) => j !== ei);
      else if (bar.length < 8) { rest = bar; at = 0; }
      else { at = bar.map((x, j) => j).reverse().find(j => bar[j].realAttr !== pref && !isLocked(m, bar[j])); if (at == null) at = bar.length - 1; rest = bar.filter((_, j) => j !== at); }
      if (rest) {
        const c = P.filter(s => s.e && eliteViable(s) && s.realAttr === pref && legalAdd(m, rest, s, allegiance))
          .map(s => ({ s, v: fit(s, m.role) * 2 - (s.hard.length ? 2 : 0) })).sort((a, b) => b.v - a.v);
        for (const { s } of c) { const nb = rest.slice(); nb.splice(at, 0, s); if (deadFree(nb) || !deadFree(bar)) { bar = nb; break; } }
      }
    }
    // at least PREF_MIN skills from it
    for (let guard = 0; prefCount(m, bar) < prefNeed(m) && guard < 8; guard++) {
      const outs = bar.map((s, i) => ({ s, i })).filter(x => x.s.realAttr !== pref && !x.s.e && !isLocked(m, x.s) && petSwapOK(m, bar, x.s, {}))
        .map(x => ({ ...x, v: addScore(m, bar.filter((_, j) => j !== x.i), x.s, ts, size) })).sort((a, b) => a.v - b.v);
      let done = false;
      for (const o of outs) {
        const rest = bar.filter((_, j) => j !== o.i);
        const c = P.filter(s => !s.e && s.realAttr === pref && legalAdd(m, rest, s, allegiance))
          .map(s => ({ s, v: addScore(m, rest, s, ts, size) - (s.hard.length ? 3 : 0) })).sort((a, b) => b.v - a.v);
        for (const { s } of c) { const nb = rest.slice(); nb.splice(o.i, 0, s); if (deadFree(nb)) { bar = nb; done = true; break; } }
        if (done) break;
      }
      if (!done && bar.length < 8) {
        const c = P.filter(s => !s.e && s.realAttr === pref && legalAdd(m, bar, s, allegiance)).map(s => ({ s, v: addScore(m, bar, s, ts, size) })).sort((a, b) => b.v - a.v);
        if (c.length) { bar.push(c[0].s); done = true; }
      }
      if (!done) break;   // not enough legal skills in that attribute; evaluateBar reports it
    }
    return bar;
  }
  function enforceStances(m, bar, P, ts, size, allegiance) {
    const hx = !!ts.pr.get('hexed');
    const deadFree = b => !chainInfo(b, hx).dead.length && chainInfo(b, true).depth < 3;
    const nSt = b => b.filter(isStanceSkill).length;
    let guard = 0;
    while (nSt(bar) > 2 && guard++ < 4) {
      const idxs = bar.map((s, i) => i).filter(i => isStanceSkill(bar[i]) && !bar[i].e);
      if (!idxs.length) break;
      idxs.sort((a, b) => stanceScore(m, bar[a], bar) - stanceScore(m, bar[b], bar));
      const drop = idxs[0], rest = bar.filter((_, j) => j !== drop);
      const c = P.filter(s => !s.e && !isStanceSkill(s) && legalAdd(m, rest, s, allegiance) && swapOK(m, bar, bar[drop], s))
        .map(s => ({ s, v: addScore(m, rest, s, ts, size) })).sort((a, b) => b.v - a.v);
      let done = false;
      for (const { s } of c.slice(0, 12)) {
        const nb = rest.slice(); nb.splice(drop, 0, s);
        if (deadFree(nb) && prefOK(m, nb)) { bar = nb; done = true; break; }
      }
      if (!done) break;
    }
    const stIdx = bar.map((s, i) => i).filter(i => isStanceSkill(bar[i]));
    if (stIdx.length === 2 && stancePairConflict(bar[stIdx[0]], bar[stIdx[1]]) === 'same') {
      const worse = stanceScore(m, bar[stIdx[0]], bar) <= stanceScore(m, bar[stIdx[1]], bar) ? stIdx[0] : stIdx[1];
      const keep = worse === stIdx[0] ? bar[stIdx[1]] : bar[stIdx[0]];
      const rest = bar.filter((_, j) => j !== worse);
      const alt = suitableStances(m, rest, P).filter(s => !s.e && legalAdd(m, rest, s, allegiance) && swapOK(m, bar, bar[worse], s) && stancePairConflict(keep, s) !== 'same')
        .map(s => ({ s, v: stanceScore(m, s, rest) })).sort((a, b) => b.v - a.v);
      let done = false;
      for (const { s } of alt.slice(0, 8)) {
        const nb = rest.slice(); nb.splice(worse, 0, s);
        if (deadFree(nb) && prefOK(m, nb)) { bar = nb; done = true; break; }
      }
      if (!done) {
        const c = P.filter(s => !s.e && !isStanceSkill(s) && legalAdd(m, rest, s, allegiance) && swapOK(m, bar, bar[worse], s))
          .map(s => ({ s, v: addScore(m, rest, s, ts, size) })).sort((a, b) => b.v - a.v);
        for (const { s } of c.slice(0, 12)) {
          const nb = rest.slice(); nb.splice(worse, 0, s);
          if (deadFree(nb) && prefOK(m, nb)) { bar = nb; break; }
        }
      }
    }
    const needCombat = m.role === 'physical' && !bar.some(isCombatStance) && suitableStances(m, bar, P).some(s => !s.e && isCombatStance(s));
    if (!wantsStance(m)) return bar;
    if (nSt(bar) >= 1 && !needCombat) return bar;
    const cands = suitableStances(m, bar, P).filter(s => !s.e && (!needCombat || isCombatStance(s))).sort((a, b) => stanceScore(m, b, bar) - stanceScore(m, a, bar));
    if (!cands.length) return bar;
    const attacks = bar.filter(s => s.isAttack).length;
    const weak = bar.map((s, i) => ({ s, i }))
      .filter(x => !x.s.e)
      .filter(x => !(m.pets && x.s.anchor && bar.some(needsPet) && bar.filter(y => y.anchor).length < 2))
      .filter(x => !(x.s.f.has('resurrection') || x.s.f.has('condition_removal') || isMinionMaking(x.s)))
      .filter(x => !(m.role === 'physical' && x.s.isAttack && attacks <= 4 && !isStanceSkill(x.s)))
      .map(x => ({ ...x, v: addScore(m, bar.filter((_, j) => j !== x.i), x.s, ts, size) - (needCombat && isStanceSkill(x.s) && !isCombatStance(x.s) ? 20 : 0) }))
      .sort((a, b) => a.v - b.v);
    const slots = needCombat ? weak.filter(x => isStanceSkill(x.s) && !isCombatStance(x.s)).concat(weak.filter(x => !isStanceSkill(x.s))) : weak;
    for (const o of slots) {
      const rest = bar.filter((_, j) => j !== o.i);
      for (const s of cands) {
        if (!legalAdd(m, rest, s, allegiance) || !swapOK(m, bar, o.s, s)) continue;
        const nb = rest.slice(); nb.splice(o.i, 0, s);
        if (!deadFree(nb) || !prefOK(m, nb)) continue;
        return nb;
      }
    }
    return bar;
  }
  function buildBar(m, ts, size, temp, R, allegiance) {

    const P = pool(m).filter(s => !s.k || allegiance !== undefined);
    const bar = [];
    const pref = m.preferredMainAttr;
    ensureWeaponLine(m, R);
    const lockW = (m._locks || []).map(s => skillWeaponClass(s)).filter(c => c && c !== 'melee' && c !== 'ranged');
    if (lockW.length && !(m.preferredMainAttr && WEAPON_ATTR[m.preferredMainAttr])) m._weaponLine = lockW[0];
    if (!m._archetype) m._archetype = pickArchetype(m, R);
    for (const s of (m._locks || [])) {
      if (!bar.includes(s) && legalAdd(m, bar, s, allegiance)) bar.push(s);
    }
    // elite first — if preferred main attribute is set, force elite from that attribute when possible
    let elites = P.filter(s => s.e && eliteViable(s) && (isLocked(m, s) || (m.mustElite && s.n === m.mustElite) || eliteAttrInvestable(m, s)));
    const F = focusOf(m);
    if (pref && (F.elite || m._userPref)) {
      const prefElites = elites.filter(s => s.realAttr === pref);
      if (prefElites.length) elites = prefElites;
    }
    if (m._weaponLine) {
      const compatible = elites.filter(s => {
        const c = skillWeaponClass(s);
        if (!c || c === 'melee' || c === 'ranged') {
          if (c === 'melee' && RANGED.has(m._weaponLine)) return false;
          if (c === 'ranged' && MELEE.has(m._weaponLine)) return false;
          return true;
        }
        return c === m._weaponLine;
      });
      if (compatible.length) elites = compatible;
    }
    elites = elites.map(s => ({ s, v: fit(s, m.role) * 2 + (s.v ? 0.6 : 0) - (s.co.includes('spirit') && !ts.spirits ? 2 : 0) - (s.hard.length ? 2 : 0) + (pref && s.realAttr === pref ? F.eliteBias : 0) + (m._weaponLine && skillMatchesWeapon(s, m._weaponLine) ? 1.2 : 0) })).sort((a, b) => b.v - a.v);
    const el = bar.some(s => s.e) ? null : softPick(elites, temp, R); if (el) bar.push(el);
    let guard = 0;
    while (bar.length < 8 && guard++ < 40) {
      const c = [];
      const prefCount = bar.filter(s => s.realAttr === pref).length;
      const forcePref = pref && prefCount < prefNeed(m);
      for (const s of P) if (!s.e && legalAdd(m, bar, s, allegiance)) {
        if (forcePref && s.realAttr !== pref) continue; // hard requirement: fill preferred first
        let v = addScore(m, bar, s, ts, size);
        if (pref && s.realAttr === pref) v += F.fill;
        c.push({ s, v });
      }
      if (!c.length && forcePref) {
        // no more legal preferred skills; fall back to any
        for (const s of P) if (!s.e && legalAdd(m, bar, s, allegiance)) c.push({ s, v: addScore(m, bar, s, ts, size) });
      }
      if (!c.length) break;
      c.sort((a, b) => b.v - a.v);
      const pick = softPick(c, forcePref ? 0 : temp * 0.7, R); if (!pick) break; bar.push(pick);
    }
    let out = enforcePet(m, enforcePref(m, repairDead(m, bar, P, ts, size, allegiance), P, ts, size, allegiance), P, ts, size, allegiance);
    out = enforceStances(m, out, P, ts, size, allegiance);
    if (deadNames(m, out, !!ts.pr.get('hexed')).length) out = repairDead(m, out, P, ts, size, allegiance);
    if (wantsStance(m) && !out.some(isStanceSkill)) out = enforceStances(m, out, P, ts, size, allegiance);
    out = applyQualityPasses(m, out, P, ts, size, allegiance);
    return reseatLocks(m, out);
  }
  function repairDead(m, bar, P, ts, size, allegiance) {
    const hx = !!ts.pr.get('hexed');
    for (let it = 0; it < 6; it++) {
      const ci = { dead: deadNames(m, bar, hx) }; if (!ci.dead.length) break; // v420.69.43: incl. skills with no attacks of their kind
      // replace a dead skill (or, failing that, another non-elite slot, e.g. with the missing lead/off-hand attack)
      // with the best legal skill that leaves fewer dead skills
      const slots = bar.map((s, i) => i).filter(i => !bar[i].e).sort((a, b) => ci.dead.includes(bar[b].n) - ci.dead.includes(bar[a].n));
      let fixed = false;
      for (const i of slots) {
        const rest = bar.filter((_, j) => j !== i), first = ci.dead.includes(bar[i].n);
        const c = P.filter(s => !s.e && legalAdd(m, rest, s, allegiance) && (first ? !s.hard.length : true) && swapOK(m, bar, bar[i], s)).map(s => ({ s, v: addScore(m, rest, s, ts, size) })).sort((a, b) => b.v - a.v).slice(0, first ? 40 : 15);
        for (const { s } of c) { const nb = rest.slice(); nb.splice(i, 0, s); if (deadNames(m, nb, hx).length < ci.dead.length) { bar = nb; fixed = true; break; } }
        if (fixed) break;
      }
      if (!fixed) break;
    }
    return bar;
  }

  // ---------- rubric (PvXwiki "Writing good builds" turned into checks) ----------
  function evaluateBarLegacy(m, bar, ts, size) {
    const issues = []; let score = 0;
    // NB-14 scoring fix 1: 'utility' is scored as 'support' (fit() has no utility branch, so it gave 0 everywhere).
    const role = (m && m.role === 'utility') ? 'support' : (m && m.role);
    if (m && m.role === 'utility') m = Object.assign({}, m, { role });
    const roleFit = bar.reduce((a, s) => a + fit(s, role), 0);
    // NB-14 scoring fix 2: count role skills with the same test as the role floor (ROLE_FLOOR / roleSkillOK), need 3.
    const core = bar.filter(s => roleSkillOK(role, s)).length;
    score += Math.min(roleFit, 20) * 2.2;                         // clear purpose: the bar does its job
    if (core < 3) { score -= (3 - core) * 6; issues.push('only ' + core + ' skills serve the role'); }
    const attrs = new Set(bar.map(s => s.realAttr).filter(Boolean));
    if (attrs.size > 3) { score -= (attrs.size - 3) * 6; issues.push(attrs.size + ' attribute lines'); }  // focus
    const el = bar.find(s => s.e); if (!el) { score -= 40; issues.push('no elite'); } else score += fit(el, role) * 2;
    const attrSnap = (m && m.attrs && m.attrs.length) ? m : Object.assign({}, m, { attrs: typeof solveAttributes === 'function' ? solveAttributes(m, bar) : (m && m.attrs) || [], bar });
    const uf = (bar || []).filter(s => isUnfundedProfessionSkill(attrSnap, s)).length;
    if (uf) { score -= 20 * uf; issues.push(uf + ' 0-point profession skill' + (uf === 1 ? '' : 's')); }
    // NB-14 scoring fix 3: battery skills (Blood is Power, Spirit Transfer, ...) are not counted as energy load, and a
    // Support bar that carries a battery is never marked energy-heavy (it pays health, not energy).
    const isBattery = s => !!(s && s.f && s.f.has('energy_battery'));
    const pips = PIPS[m.primary] || 4, load = barLoad(m, bar.filter(s => !isBattery(s)));
    const budget = pips / 3 + 0.4 + (bar.some(s => s.f.has('energy_self')) ? 0.4 : 0) + (ts.pr.get('_battery') ? 0.4 : 0) + modBudget(m, bar);
    const batterySupport = role === 'support' && bar.some(isBattery);
    if (!batterySupport && load > budget * 1.7) { score -= Math.min(15, (load - budget * 1.7) * 8); if (load > budget * 2.2) issues.push('energy-heavy'); }  // energy management
    if (role === 'support') { // party-wide buffs and batteries are what a support bar is for
      const buffs = bar.filter(s => s && s.f && (isBattery(s) || (s.r || []).includes('party_buffer') || (s.f.has('party_wide') && !s.f.has('damage')) || s.spirit)).length;
      score += Math.min(buffs, 4) * 1.5;
    }
    let syn = 0; for (const a of bar) for (const b of bar) if (a !== b) for (const st of a.pr) if (!STATE_SKIP.has(st) && b.co.includes(st)) syn++;
    score += Math.min(syn, 6) * 1.5;                                                       // synergy
    const ci = chainInfo(bar, !!ts.pr.get('hexed')); if (ci.depth >= 3) { score -= 100; issues.push('strict chain of ' + ci.depth); }
    if (ci.dead.length) { score -= 15 * ci.dead.length; issues.push('dead: ' + ci.dead.join(', ')); }
    { const up = upkeepIssue(m, bar); if (up) { score -= up.level === 'error' ? 60 : 15; issues.push(up.text); } } // v31 upkeep
    // [req 8] Unyielding Aura on a backline Monk (Healer / Protector) is the hero AI's best res: higher build weight.
    if (m && (m.role === 'healer' || m.role === 'protector' || m._forceUA) && (m.primary === 'Monk' || m.secondary === 'Monk') && bar.some(s => s && s.n === 'Unyielding Aura')) score += UA_BAR_BONUS;
    const res = bar.filter(s => s.f.has('resurrection')).length; if (res > 1) { score -= 8 * (res - 1); issues.push('redundant res'); }
    const filler = bar.filter(s => ROLES.every(r => fit(s, r) < 1) && !s.f.has('resurrection') && !(s.anchor && bar.some(needsPet))).length;
    if (filler > 1) { score -= (filler - 1) * 4; issues.push(filler + ' low-impact skills'); }
    if (['physical', 'minion'].includes(role) && !bar.some(s => s.f.has('heal_self') || isProt(s))) { score -= 4; issues.push('no self-defense'); }
    if (bar.length < 8) { score -= (8 - bar.length) * 8; issues.push('empty slots'); }
    if (m.pets && bar.some(needsPet) && !bar.some(s => s.anchor)) { score -= 20; issues.push('pet skills without Charm Animal or Comfort Animal'); }
    const stanceN = bar.filter(isStanceSkill).length;
    if (wantsStance(m) && !stanceN && suitableStances(m, bar, pool(m)).length) { score -= 5; issues.push('no stance'); }
    if (stanceN > 2) { score -= 8; issues.push(stanceN + ' stances (stances overwrite each other)'); }
    return { score: Math.round(score * 10) / 10, issues };
  }

  // NB-14 scoring fix 1: the shown build score is computed under the role the bar actually plays. If the card's role
  // floor is not met, the bar is scored under its best-fitting floor-backed role. A role the user picked stays on the
  // card with "Role asked: X; this bar plays Y"; otherwise the card is relabelled to the role it plays.
  function scoreMember(m, bar, ts, size) {
    bar = bar || m.bar || [];
    const norm = r => (r === 'utility' ? 'support' : ((r === 'melee' || r === 'ranged') ? 'physical' : r));
    const asked = norm(m.role) || 'support';
    if (m.role === 'utility') m.role = 'support';
    const as = r => evaluateBar(Object.assign({}, m, { role: r }), bar, ts, size);
    let ev = as(asked), plays = asked;
    if (ROLE_FLOOR[asked] && !roleFloorOK(bar, asked)) {
      const resv = r => (r === 'healer' || r === 'protector') && m.primary !== 'Monk';
      let cands = ROLES.filter(r => roleFloorOK(bar, r) && !resv(r));
      if (!cands.length) cands = ROLES.filter(r => r !== asked);
      // E19: Healer / Protector are Monk-only labels. A non-Monk healing or protection bar is still scored as one, but it
      // is shown as Support (the fallback labelled a Dervish healing bar Healer).
      cands.forEach(r => { const e = as(r); if (e.score > ev.score) { ev = e; plays = resv(r) ? 'support' : r; } });
    }
    m.rolePlays = null; m.roleAsked = null;
    if (plays !== asked) {
      const userRole = m.roleSource === 'user' && m.requestedRole && norm(m.requestedRole) === asked;
      if (userRole) { m.roleAsked = asked; m.rolePlays = plays; }
      else m.role = plays;
    }
    return ev;
  }
  function applyMemberScore(m, members, i, ts) {
    const all = members || [m];
    const ev = scoreMember(m, m.bar, ts || teamState(all, members ? i : 0), all.length);
    m.rawScore = ev.score; m.score = mapBarScore(ev.score); m.issues = ev.issues; m.penalties = (ev.penalties || []).map(p => ({ key: p.key, pts: p.pts, text: p.text })); // named checklist costs (rulePenalties)
    if (m.roleAsked) m.issues = m.issues.concat(['Role asked: ' + (ROLE_LABEL[m.roleAsked] || m.roleAsked) + '; this bar plays ' + (ROLE_LABEL[m.rolePlays] || m.rolePlays) + ' (scored as ' + (ROLE_LABEL[m.rolePlays] || m.rolePlays) + ')']);
    return ev;
  }

  function describePurpose(m, bar) {
    if (m && m.rolePlays) m = Object.assign({}, m, { role: m.rolePlays }); // NB-14 fix 11: describe the role it plays
    const role = ROLE_LABEL[m.role] || m.role || 'Utility';
    const el = bar.find(s => s.e);
    // key skills = the bar's skills that actually do the labelled job (best fit first), so the text never claims a
    // role skill the bar lacks (Aaron t238u audit); bars with none fall back to the old general pick
    let keySkills = bar.filter(s => !s.e && m.role && m.role !== 'utility' && roleSkillOK(m.role, s)).sort((a, b) => (roleSkillOK(m.role, b) - roleSkillOK(m.role, a)) || (fit(b, m.role) - fit(a, m.role))).slice(0, 4).map(s => s.n);
    if (!keySkills.length) keySkills = bar.filter(s => !s.e && (isRealAllyHeal(s) || isRealAllyProt(s) || s.f.has('interrupt') || s.f.has('damage'))).slice(0, 4).map(s => s.n);
    // v420.69.42: name the line the bar actually invests in (a stale preference said "focused on Inspiration Magic"
    // on a Domination bar). The preferred line if the bar uses it, else the line with the most skills.
    let pref = effPref(m, bar);
    if (!pref) { const c = new Map(); for (const s of bar) if (s && s.realAttr) c.set(s.realAttr, (c.get(s.realAttr) || 0) + 1); const top = [...c.entries()].sort((x, y) => y[1] - x[1])[0]; pref = top && top[1] >= 3 ? top[0] : null; }
    let purpose = role + ' build';
    if (pref) purpose += ' focused on ' + pref;
    if (el) purpose += '. Elite: ' + el.n;
    if (keySkills.length) purpose += '. Key skills: ' + keySkills.join(', ');
    // simple rotation hint based on role
    const hints = {
      healer: 'Keep allies alive with the heals; use the elite when available and fill with the other healing/protection skills.',
      protector: 'Maintain protection and mitigation on the party. Use the elite proactively and follow with the supporting protection skills.',
      physical: 'Open with setup skills if present, then cycle the damage attacks. Use defensive skills when pressured.',
      caster: 'Cast the elite and main damage skills on cooldown. Manage energy and use utility skills between casts.',
      control: 'Apply hexes and interrupts to disrupt the enemy. Follow up with damage or supporting skills.',
      support: 'Provide buffs, energy, or utility for the team. Use the elite to enable allies and fill with supporting skills.',
      minion: 'Summon and maintain minions. Use the elite and supporting skills to keep the army active.'
    };
    const hint = hints[m.role] || 'Use the elite and core skills on cooldown, with the remaining skills for utility and synergy.';
    const stances = bar.filter(isStanceSkill);
    let stanceTxt = '';
    if (stances.length) {
      stanceTxt = ' Stance' + (stances.length > 1 ? 's' : '') + ': ' + stances.map(s => s.n + ' ' + stanceWhy(s)).join('; ') + '.';
      if (stances.length > 1) stanceTxt += ' Only one stance can be active at a time, so these are used in different situations.';
    }
    const er = energyRating(m, bar, 8);
    let qtxt = ' Energy: ' + er.label + (er.nEnergySkills ? ' — about ' + Math.round(er.spend) + ' spent vs ' + Math.round(er.income) + ' income over a ~20s fight.' : ' — no energy skills (adrenaline or free skills).');
    if (['physical', 'caster'].includes(m.role)) {
      const p = barDamageProfile(m, bar);
      if (p.kinds.length) qtxt += ' Damage mix: ' + p.kinds.join(', ') + (p.efficiency ? ' (efficiency ' + p.efficiency + ')' : '') + '.';
    }
    const cb = barCombos(bar).slice(0, 2);
    if (cb.length) qtxt += ' Combos: ' + cb.map(c => c.label).join('; ') + '.';
    if (['physical', 'caster'].includes(m.role)) {
      const util = bar.filter(isDefenseOrUtility);
      if (util.length) qtxt += ' Self-defense/utility: ' + util.map(s => s.n).join(', ') + '.';
    }
    return purpose + '. ' + hint + stanceTxt + qtxt;
  }

  // ---------- attributes ----------
  function barUsedAttrs(m, bar) {
    const allowed = allowedAttrs(m);
    const used = new Set();
    for (const s of (bar || [])) if (s.realAttr && allowed.has(s.realAttr)) used.add(s.realAttr);
    // Bow / dagger / spear attacks may sit in Expertise, Critical Strikes, etc.,
    // but the weapon's own attribute is still used for damage (requirement 9).
    const cls = chooseWeapon(m, bar);
    const wa = cls && ATTR_OF_WEAPON[cls];
    if (wa && allowed.has(wa)) used.add(wa);
    return used;
  }
  // v420.69.34: how much a skill's main job actually benefits from attribute ranks,
  // using the crawled progression table (s.pg). "strong" = damage/heal/duration/etc. scale
  // meaningfully; "weak" = the job works at 0 and only a rider scales (FoMF energy %,
  // Power Drain energy, many flat signets); "none" = no attribute or no progression.
  const SCALE_FLOOR = 8, WEAK_ATTR_CAP = 4, PRIMARY_HIGH = 9, PRIMARY_MODEST = 6;
  function skillScaleKind(s) {
    if (!s || !s.realAttr) return 'none';
    if (s._sk !== undefined) return s._sk;
    return (s._sk = skillScaleKindRaw(s));
  }
  function skillScaleKindRaw(s) {
    const rows = (s.pg || []).filter(r => r && r[1] && r[1].length > 1);
    if (!rows.length) return 'none';
    const rez = typeof isRes === 'function' && isRes(s);
    const interrupt = !!(s.f && s.f.has('interrupt'));
    const isEnergyLab = lab => /energy/i.test(lab) && !/health/i.test(lab);
    let coreRel = 0, coreAbs = 0, energyAbs = 0, hasNonEnergy = false;
    for (const row of rows) {
      const lab = row[0] || '';
      const v0 = pgAt(row, 0), v12 = pgAt(row, 12);
      const abs = Math.abs(v12 - v0);
      const rel = abs / Math.max(Math.abs(v12), Math.abs(v0), 1);
      if (isEnergyLab(lab)) energyAbs = Math.max(energyAbs, abs);
      else { hasNonEnergy = true; coreRel = Math.max(coreRel, rel); coreAbs = Math.max(coreAbs, abs); }
    }
    if (rez) {
      // Use absolute change, not relative: Signet of Return 5→17 health looks large
      // relatively but is a small rider. Restore Life and Death Pact clear these bars.
      if (coreAbs >= 20) return 'strong';
      if (energyAbs >= 40) return 'strong';
      return 'weak';
    }
    if (interrupt && !hasNonEnergy) return 'weak'; // Power Drain: interrupt works at 0
    if (coreRel >= 0.15 || coreAbs >= 10) return 'strong';
    if (!hasNonEnergy && energyAbs >= 20) return 'strong';
    return 'weak';
  }
  function lineScaleKind(bar, attr) {
    const skills = (bar || []).filter(s => s && s.realAttr === attr);
    if (skills.some(s => skillScaleKind(s) === 'strong')) return 'strong';
    if (skills.length) return 'weak';
    return 'none';
  }
  // Target invested rank for the primary profession's inherent attribute (Strength, Expertise, …),
  // even when no skill on the bar lists that attribute. 0 = skip (passive does not apply).
  function primaryInherentTarget(m, bar) {
    const pa = m && PRIMARY[m.primary];
    if (!pa) return 0;
    bar = bar || [];
    const attacks = bar.filter(s => s && s.isAttack).length;
    const spells = bar.filter(s => s && /spell/i.test(s.t)).length;
    const longCast = bar.filter(s => s && /spell/i.test(s.t) && (s.ac || 0) >= 1).length;
    const shouts = bar.filter(s => s && (typeof isShoutChant === 'function' ? isShoutChant(s) : /^(Shout|Chant)/i.test(s.t))).length;
    const enchants = bar.filter(s => s && s.p === 'Dervish' && /enchantment/i.test(s.t)).length;
    const spawn = bar.filter(s => s && (s.spirit || (s.f && (s.f.has('weapon_spell') || s.f.has('minion'))))).length;
    const rangerish = bar.some(s => s && (s.p === 'Ranger' || /ritual/i.test(s.t) || (typeof isTouch === 'function' && isTouch(s))));
    switch (pa) {
      case 'Strength': return (attacks >= 3 || m.role === 'physical') ? PRIMARY_HIGH : (attacks >= 1 ? PRIMARY_MODEST : 0);
      case 'Expertise': return (attacks >= 2 || rangerish) ? PRIMARY_HIGH : ((attacks || rangerish) ? PRIMARY_MODEST : 0);
      case 'Divine Favor': return (m.role === 'healer' || m.role === 'protector') ? PRIMARY_HIGH : PRIMARY_MODEST;
      case 'Soul Reaping': return PRIMARY_HIGH;
      case 'Fast Casting': return (spells >= 4 || longCast >= 3) ? PRIMARY_HIGH : (spells >= 1 ? PRIMARY_MODEST : 0);
      case 'Energy Storage': return (m.role === 'caster' || m.role === 'control' || spells >= 3) ? PRIMARY_HIGH : PRIMARY_MODEST;
      case 'Critical Strikes': return (m.role === 'physical' || attacks >= 3) ? PRIMARY_HIGH : (attacks >= 1 ? PRIMARY_MODEST : 0);
      case 'Spawning Power': return spawn >= 2 ? PRIMARY_HIGH : (spawn >= 1 ? PRIMARY_MODEST : 0);
      case 'Leadership': return shouts >= 2 ? PRIMARY_HIGH : (shouts >= 1 ? PRIMARY_MODEST : 0);
      case 'Mysticism': return (enchants >= 2 || m.role === 'physical') ? PRIMARY_HIGH : (enchants >= 1 ? PRIMARY_MODEST : 0);
      default: return PRIMARY_MODEST;
    }
  }
  // v420.69.42: the preferred line, but only when the bar has a skill in it (or it's the primary attribute).
  function effPref(m, bar) {
    const il = ideaLineFor(m, bar); if (il) return il; // A7: an idea bar's own line
    const p = m && m.preferredMainAttr; if (!p) return null;
    if (p === PRIMARY[m.primary] || (bar || []).some(s => s && s.realAttr === p)) return p;
    return null;
  }
  // A6/A7 build ideas: a bar built from an idea keeps the idea's line (m._ideaLine, set from the slot) in charge. The GA
  // never re-rolls it and the end-of-run cleanup of search prefs can't clear it. It counts when the bar uses it (a skill
  // in it, or the weapon the bar wields) or it's the primary attribute.
  function ideaLineFor(m, bar) {
    const L = m && m._ideaLine;
    if (!L || !allowedAttrs(m).has(L)) return null;
    if (L === PRIMARY[m.primary] || (bar || []).some(s => s && s.realAttr === L)) return L;
    return WEAPON_ATTR[L] && barUsedAttrs(m, bar).has(L) ? L : null;
  }
  // Rule 9 shape of an idea bar's lines. Lines that need points: every non-grip skill line plus the weapon line. A line
  // with a single non-elite skill (not the idea line, the weapon or the primary attribute) is a utility line.
  function ideaLineShape(m, bar) {
    const allowed = allowedAttrs(m), n = new Map();
    for (const s of (bar || [])) if (s && s.realAttr && allowed.has(s.realAttr)) n.set(s.realAttr, (n.get(s.realAttr) || 0) + 1);
    const cls = chooseWeapon(m, bar), wa = cls && ATTR_OF_WEAPON[cls];
    const lines = new Set(n.keys()); if (wa && allowed.has(wa)) lines.add(wa);
    const il = ideaLineFor(m, bar); if (il) lines.add(il);
    const single = [...n.keys()].filter(a => n.get(a) === 1 && a !== il && a !== wa && a !== PRIMARY[m.primary] && !(bar || []).some(s => s && s.e && s.realAttr === a));
    return { lines, single, il };
  }
  // A6: a skill in the secondary's primary attribute runs at the grip's rank 5 only. It still works at 5 when its job
  // doesn't hinge on rank (an interrupt, knockdown, block, energy-cost cut, cleanse...) or the job needs no setup.
  // Weak at 5: rank-scaled amounts that also need a setup (Spirit's Gift, Boon of Creation heal per creature made).
  const RANK_FREE_FN = new Set(['interrupt', 'knockdown', 'block', 'shutdown_skill', 'anti_cast', 'anti_attack', 'e_cost_cut', 'cast_speed', 'recharge_cut', 'ias', 'speed', 'speed_party', 'res', 'shadow_step', 'cc_immune', 'spell_immune', 'unblockable', 'hex_remove_ally', 'hex_remove_party', 'hex_remove_self', 'cond_remove_ally', 'cond_remove_self', 'cond_transfer', 'crit_boost', 'attr_boost', 'cond_blind', 'cond_dazed', 'cond_crippled', 'cond_weakness', 'cond_deep_wound', 'cond_cracked_armor', 'cond_bleeding', 'cond_poison', 'cond_burning', 'cond_disease']);
  function gripRankPoor(m, s) {
    if (!m || !m.secMod || !s || s.realAttr !== m.secMod || !s.tg) return false;
    if (skillScaleKind(s) !== 'strong' || !s.tg.cost.includes('weak_alone')) return false;
    return !s.tg.fn.some(f => RANK_FREE_FN.has(f));
  }
  // Floors that later passes must not steal below: preferred 12, weapon 9, elite 9, scaling lines 8, strong hard-res 8.
  function attrProtectFloors(m, bar) {
    const allowed = allowedAttrs(m);
    const floors = {};
    const pref = effPref(m, bar);
    if (pref && allowed.has(pref)) floors[pref] = 12;
    const cls = chooseWeapon(m, bar);
    const wa = cls && ATTR_OF_WEAPON[cls];
    if (wa && allowed.has(wa)) floors[wa] = Math.max(floors[wa] || 0, WEAPON_RANK_MIN);
    const el = (bar || []).find(s => s && s.e);
    if (el && el.realAttr && allowed.has(el.realAttr) && !eliteWorksAtZero(el)) floors[el.realAttr] = Math.max(floors[el.realAttr] || 0, ELITE_RANK_MIN);
    for (const s of (bar || [])) {
      if (s && s.realAttr && allowed.has(s.realAttr) && skillScaleKind(s) === 'strong') floors[s.realAttr] = Math.max(floors[s.realAttr] || 0, SCALE_FLOOR);
      if (s && isHardRes(s) && s.realAttr && allowed.has(s.realAttr) && skillScaleKind(s) === 'strong') floors[s.realAttr] = Math.max(floors[s.realAttr] || 0, HARD_RES_RANK_MIN);
    }
    if (m && m.minAttrs) Object.keys(m.minAttrs).forEach(a => { if (allowed.has(a)) floors[a] = Math.max(floors[a] || 0, m.minAttrs[a] | 0); });
    return floors;
  }
  function cheaperResExists(m, bar) {
    if (!m || !DB || !DB.all) return false;
    const used = new Set((bar || []).map(s => s && s.realAttr).filter(Boolean));
    const profs = [m.primary, m.secondary, 'Common'];
    return DB.all.some(s => {
      if (!isRes(s) || (typeof isBanned === 'function' && isBanned(s))) return false;
      if (typeof isGenExcluded === 'function' && isGenExcluded(s)) return false;
      if (s.p && !profs.includes(s.p)) return false;
      if (s.v && !pveAllowed(m)) return false;
      if (s.pet && !m.pets) return false;
      return !s.realAttr || used.has(s.realAttr);
    });
  }
  function attrWeights(m, bar) {
    const w = {};
    const allowed = allowedAttrs(m);
    const used = barUsedAttrs(m, bar);
    for (const s of bar) if (s.realAttr && used.has(s.realAttr)) {
      const kind = skillScaleKind(s);
      const base = kind === 'strong' ? 1 + fit(s, m.role) * 0.25 + (s.e ? 0.6 : 0) : 0.15;
      w[s.realAttr] = (w[s.realAttr] || 0) + base;
    }
    const pa = PRIMARY[m.primary];
    const pTarget = primaryInherentTarget(m, bar);
    if (pa && allowed.has(pa) && pTarget > 0) w[pa] = (w[pa] || 0) + (pTarget >= PRIMARY_HIGH ? 2.2 : 1.0);
    const epref = effPref(m, bar);
    if (epref && allowed.has(epref)) {
      w[epref] = (w[epref] || 0) + focusOf(m).weight;
    }
    const el = bar.find(s => s.e);
    if (el && el.realAttr && allowed.has(el.realAttr) && el.realAttr !== epref && skillScaleKind(el) === 'strong') {
      w[el.realAttr] = (w[el.realAttr] || 0) + Math.max((focusOf(m).weight || 8), 8);
    }
    for (const s of bar) {
      if (isHardRes(s) && s.realAttr && allowed.has(s.realAttr) && skillScaleKind(s) === 'strong') w[s.realAttr] = (w[s.realAttr] || 0) + 4;
    }
    return w;
  }
  // v420.69.42 speed: during one Generate, attribute solving and bar scoring are cached. The key holds every plain
  // field of the member (so any difference in setup gives a different key), the bar, and for scoring, which team
  // states the rest of the party supplies. The cache is cleared at the start of every Generate.
  let EVAL_MEMO = null, ATTR_MEMO = null;
  let SR_MEMO = null, SP_MEMO = null; // per-Generate caches: repeat counts and setup -> payoff pair counts by bar
  function memoReset(on) { EVAL_MEMO = on ? new Map() : null; ATTR_MEMO = on ? new Map() : null; SR_MEMO = on ? new Map() : null; SP_MEMO = on ? new Map() : null; }
  // Fields that never change a bar's attributes or score (generation-only hints and outputs).
  const MEMO_SKIP = new Set(['bar', 'attrs', 'issues', 'penalties', 'score', 'rawScore', 'codeSkills', 'code', 'rolePlays', 'roleAsked', '_needBias', '_resNeed', '_theme', '_frozen']);
  let KEY_CACHE = null; // set only inside fitnessTeam, where members don't change while they're scored
  function memberKey(m) {
    if (!m) return '';
    if (KEY_CACHE) { const c = KEY_CACHE.get(m); if (c !== undefined) return c; }
    const out = memberKeyRaw(m);
    if (KEY_CACHE) KEY_CACHE.set(m, out);
    return out;
  }
  function memberKeyRaw(m) {
    let out = '';
    for (const k in m) {
      if (!Object.prototype.hasOwnProperty.call(m, k)) continue;
      if (MEMO_SKIP.has(k)) continue;
      const v = m[k];
      if (v == null || typeof v === 'function') continue;
      if (typeof v !== 'object') { out += k + '=' + v + ';'; continue; }
      if (Array.isArray(v)) out += k + '=[' + v.map(x => (x && typeof x === 'object') ? (x.n || x.name || JSON.stringify(x)) : String(x)).join(',') + '];';
      else if (v instanceof Set || v instanceof Map) out += k + '=' + v.size + ';';
      else { try { out += k + '=' + JSON.stringify(v) + ';'; } catch (e) { out += k + '=?;'; } }
    }
    return out;
  }
  const barKey = bar => (bar || []).map(s => (s ? (s.g != null ? s.g : s.n) : '-')).join(',');
  function solveAttributes(m, bar) {
    if (!ATTR_MEMO) return solveAttributesRaw(m, bar);
    const key = memberKey(m) + '#' + barKey(bar);
    let r = ATTR_MEMO.get(key);
    if (!r) { r = solveAttributesRaw(m, bar); if (ATTR_MEMO.size > 30000) ATTR_MEMO.clear(); ATTR_MEMO.set(key, r); }
    return r.map(x => (Array.isArray(x) ? x.slice() : x));
  }
  function solveAttributesRaw(m, bar) {
    const allowed = allowedAttrs(m);
    const w = attrWeights(m, bar);
    const pa = PRIMARY[m.primary];
    const cls = chooseWeapon(m, bar);
    const weapon = (cls && ATTR_OF_WEAPON[cls] && allowed.has(ATTR_OF_WEAPON[cls])) ? ATTR_OF_WEAPON[cls] : null;
    const el = (bar || []).find(s => s && s.e);
    const seen = new Set();
    for (const s of (bar || [])) if (s && s.realAttr && allowed.has(s.realAttr)) seen.add(s.realAttr);
    if (weapon) seen.add(weapon);
    // A7: on an idea bar the idea's line leads, and at most 3 lines get points (the grip line costs none): the primary
    // attribute's inherent bonus alone doesn't open a 4th line.
    const idea = !!(m && m._ideaLine), il = idea ? ideaLineFor(m, bar) : null;
    if (il) seen.add(il);
    const paOnlyInherent = pa && !seen.has(pa);
    let pBase = (pa && allowed.has(pa)) ? primaryInherentTarget(m, bar) : 0;
    if (idea && paOnlyInherent && pBase > 0 && seen.size >= 3 && !(m.minAttrs && m.minAttrs[pa])) pBase = 0;
    if (pa && allowed.has(pa) && pBase > 0) seen.add(pa);
    // v420.69.42: a preferred line only counts when the bar uses it (or it's the primary attribute). A stale
    // preference put 12 points into a line with no skills (Fire Magic on an E/R bow bar, Inspiration on a Me/N).
    // v420.69.43: a preferred weapon line no skill uses (plain attacks) gets its 9, not the leftovers (see bareWeapon).
    // An idea's own line still leads (A7), even when it's that weapon line.
    const bareW = weapon && !(bar || []).some(s => s && (s.realAttr === weapon || skillWeaponClass(s) === cls)) ? weapon : null;
    const pref = il || ((m.preferredMainAttr && allowed.has(m.preferredMainAttr) && m.preferredMainAttr !== bareW && (seen.has(m.preferredMainAttr) || m.preferredMainAttr === pa)) ? m.preferredMainAttr : null);

    const floors = attrProtectFloors(m, bar);
    const caps = {};
    for (const a of seen) {
      if (lineScaleKind(bar, a) === 'weak' && a !== pref && a !== weapon) caps[a] = WEAK_ATTR_CAP;
    }
    if (m.maxAttrs) Object.keys(m.maxAttrs).forEach(a => {
      if (allowed.has(a)) caps[a] = Math.min(caps[a] != null ? caps[a] : 12, m.maxAttrs[a] | 0);
    });
    if (pref) delete caps[pref];
    if (weapon) delete caps[weapon];
    if (idea) {
      // A7: no other line reaches the idea line's 12, and a line used by one utility skill stops at 8.
      const shape = ideaLineShape(m, bar);
      for (const a of seen) {
        if (a === il) continue;
        let c = il ? 11 : 12;
        if (shape.single.includes(a)) c = Math.min(c, 8);
        if (c < 12) caps[a] = Math.min(caps[a] != null ? caps[a] : 12, c);
      }
    }

    const rankOf = (attrs, a) => { const e = attrs.find(x => x[0] === a); return e ? e[1] : 0; };
    const setRank = (attrs, a, r) => {
      r = Math.max(0, Math.min(12, r | 0));
      if (caps[a] != null) r = Math.min(r, caps[a]);
      if (r <= 0) return attrs.filter(x => x[0] !== a);
      const e = attrs.find(x => x[0] === a);
      if (!e) attrs.push([a, r]); else e[1] = r;
      return attrs;
    };
    const spent = attrs => attrs.reduce((t, x) => t + (C.COST[x[1]] || 0), 0);
    const raiseTo = (attrs, a, target) => {
      if (!a || !allowed.has(a)) return attrs;
      target = Math.max(0, Math.min(12, target | 0));
      if (caps[a] != null) target = Math.min(target, caps[a]);
      let r = rankOf(attrs, a);
      while (r < target) {
        const need = (C.COST[r + 1] || 99) - (C.COST[r] || 0);
        if (spent(attrs) + need > 200) break;
        r++; attrs = setRank(attrs, a, r);
      }
      return attrs;
    };

    let attrs = [];
    const order = [];
    const push = a => { if (a && floors[a] && !order.includes(a)) order.push(a); };
    push(pref); push(weapon);
    if (el) push(el.realAttr);
    Object.keys(floors).sort((a, b) => (floors[b] - floors[a]) || ((w[b] || 0) - (w[a] || 0))).forEach(push);
    for (const a of order) attrs = raiseTo(attrs, a, floors[a]);

    // Primary inherent baseline from leftovers — never steals from preferred / scaling floors.
    const pTarget = pBase;
    if (pTarget > 0) attrs = raiseTo(attrs, pa, pTarget);

    // Leftovers: preferred, weapon, other scaling lines, then primary. Not weak-only lines.
    const leftover = [];
    const addL = a => { if (a && allowed.has(a) && !leftover.includes(a)) leftover.push(a); };
    // v420.69.43: a weapon no skill uses (plain attacks) has its 9; it takes leftovers only after the skill lines.
    const bareWeapon = bareW;
    addL(pref); if (!bareWeapon) addL(weapon);
    for (const a of seen) if (a !== bareWeapon && (lineScaleKind(bar, a) === 'strong' || a === pref || a === weapon)) addL(a);
    addL(bareWeapon);
    if (pTarget > 0) addL(pa);
    for (let n = 0; n < 40; n++) {
      let stepped = false;
      for (const a of leftover) {
        const r = rankOf(attrs, a);
        const cap = caps[a] != null ? caps[a] : 12;
        if (r >= cap || r >= 12) continue;
        const need = (C.COST[r + 1] || 99) - (C.COST[r] || 0);
        if (spent(attrs) + need <= 200) { attrs = setRank(attrs, a, r + 1); stepped = true; break; }
      }
      if (!stepped) break;
    }
    // Any points still left may give weakly-scaling-only lines a scrap (capped), never a 12.
    if (spent(attrs) < 200) {
      const weak = [...seen].filter(a => caps[a] != null).sort((a, b) => (w[b] || 0) - (w[a] || 0));
      for (const a of weak) attrs = raiseTo(attrs, a, caps[a]);
    }
    // v420.69.47: spend what the caps above leave unspent (see spendRestAttrs).
    if (SPEND_ALL) attrs = spendRestAttrs(m, bar, attrs);

    attrs = attrs.filter(x => x[1] > 0);
    attrs = enforceEliteAndScaledRanks(m, bar, attrs, w);
    attrs = enforceWeaponRank(m, bar, attrs, w);
    // The elite and weapon checks can move points around; spend whatever they leave too.
    return SPEND_ALL ? spendRestAttrs(m, bar, attrs.map(x => x.slice())).filter(x => x[1] > 0) : attrs;
  }
  // v420.69.47: never leave attribute points unspent. The solver's caps shape a bar (an idea line leads, a line one
  // utility skill uses stops at 8, a weakly scaling line gets a scrap, an idea bar skips the primary attribute), but
  // once every line sat at its cap the rest went unspent: a Discord N/R ended at Death Magic 12, Soul Reaping 11 with
  // 26 points left, and an A/P idea bar left 66. This spends the rest one rank at a time, best-weighted line first
  // (the bar's lines and the primary attribute), within the scoring's shape rules (rule 9 in rulePenalties), so a
  // spend never costs score: a style's own maximum holds, no line passes the main line (a tie at 12 is fine), a side
  // line that one non-elite skill uses stops at 9, and a line beyond the bar's 3 (or more skill) lines gets at most
  // 3 spare points. It only adds points; it never moves any.
  // While a Generate searches, SPEND_ALL is off, so the search picks exactly the bars it did before; the finished
  // members are topped up once at the end (topUpAttrs). Everything else (a swap, a re-solve after an edit) spends all.
  let SPEND_ALL = true;
  function spendRestAttrs(m, bar, attrs) {
    bar = (bar || []).filter(Boolean);
    const list = (attrs || []).map(x => x.slice());
    const spent = l => l.reduce((t, x) => t + (C.COST[x[1]] || 0), 0);
    if (!m || spent(list) >= 200) return list;
    const rankOf = (l, a) => { const e = l.find(x => x[0] === a); return e ? e[1] : 0; };
    const allowed = allowedAttrs(m), w = attrWeights(m, bar), pa = PRIMARY[m.primary];
    const cls = chooseWeapon(m, bar);
    const weapon = (cls && ATTR_OF_WEAPON[cls] && allowed.has(ATTR_OF_WEAPON[cls])) ? ATTR_OF_WEAPON[cls] : null;
    const il = (m._ideaLine) ? ideaLineFor(m, bar) : null;
    const seen = new Set();
    for (const s of bar) if (s.realAttr && allowed.has(s.realAttr)) seen.add(s.realAttr);
    if (weapon) seen.add(weapon);
    if (il) seen.add(il);
    const bareW = weapon && !bar.some(s => s.realAttr === weapon || skillWeaponClass(s) === cls) ? weapon : null;
    const pref = il || ((m.preferredMainAttr && allowed.has(m.preferredMainAttr) && m.preferredMainAttr !== bareW && (seen.has(m.preferredMainAttr) || m.preferredMainAttr === pa)) ? m.preferredMainAttr : null);
    const leads = [pref, (m.preferredMainAttr && bar.some(s => s.realAttr === m.preferredMainAttr)) ? m.preferredMainAttr : null].filter((a, i, l) => a && l.indexOf(a) === i);
    const skillLineN = new Set(bar.map(s => s.realAttr).filter(a => a && allowed.has(a) && a !== m.secMod)).size;
    const hard = {};
    if (m.maxAttrs) Object.keys(m.maxAttrs).forEach(a => { hard[a] = m.maxAttrs[a] | 0; });
    const lift = [...seen];
    if (pa && allowed.has(pa) && !lift.includes(pa)) lift.push(pa);
    lift.sort((a, b) => ((w[b] || 0) - (w[a] || 0)) || (rankOf(list, b) - rankOf(list, a)));
    for (let n = 0; n < 60; n++) {
      let stepped = false;
      for (const a of lift) {
        const r = rankOf(list, a);
        let cap = hard[a] != null ? Math.min(12, hard[a]) : 12;
        for (const L of leads) if (a !== L) cap = Math.min(cap, Math.max(rankOf(list, L), 1));
        if (!leads.includes(a) && a !== pa && !WEAPON_ATTR[a]) {
          const users = bar.filter(s => s.realAttr === a);
          if (users.length === 1 && !users[0].e) cap = Math.min(cap, 9);
        }
        if (r < 4 && list.filter(x => x[0] !== a && x[1] >= 4).length >= Math.max(3, skillLineN)) cap = Math.min(cap, 3);
        if (r >= cap) continue;
        const need = (C.COST[r + 1] || 99) - (C.COST[r] || 0);
        if (spent(list) + need > 200) continue;
        const e = list.find(x => x[0] === a);
        if (e) e[1] = r + 1; else list.push([a, r + 1]);
        stepped = true; break;
      }
      if (!stepped) break;
    }
    return list;
  }
  // The end-of-Generate top-up: the finished bars keep their attributes and get the unspent points (code and gear
  // follow). A locked build, and every member but the re-rolled one on a single re-roll, stay exactly as they were.
  // 420.69.49 (AMG): the best legal swap for bar slot idx of member i (an elite slot takes an elite), by bar score.
  function bestSlotSwap(members, i, idx, allegiance, avoid) {
    const m = members[i], old = m && m.bar && m.bar[idx];
    if (!old) return null;
    const rest = m.bar.filter((_, k) => k !== idx);
    const P = pool(m).filter(c => !c.k || allegiance !== undefined);
    const ts = teamState(members, i), size = members.length;
    let best = null, bestV = -Infinity;
    for (const c of P) {
      if (!!c.e !== !!old.e || c.n === old.n || (avoid && avoid(c)) || rest.some(x => x && x.n === c.n)) continue;
      if (!legalAdd(m, rest, c, allegiance)) continue;
      const nb = m.bar.slice(); nb[idx] = c;
      let v; try { v = evaluateBar(m, nb, ts, size).score; } catch (e) { continue; }
      if (v > bestV) { bestV = v; best = c; }
    }
    return best;
  }
  function dropIdeaIfBroken(m, gone) {
    const I = m && m.idea;
    if (I && (I.elite === gone || (I.core || []).includes(gone))) { m.idea = null; m._idea = null; }
  }
  // Never-use safety net: a skill on the list that reached a bar some other way (not locked by the user) is swapped
  // for the best legal skill in its slot.
  function repairNeverUse(members, settings, allegiance, skip) {
    if (!USER_BANS.size) return;
    members.forEach((m, i) => {
      if (!m || !m.bar || isBuildLocked(m) || (skip && skip(i))) return;
      let changed = false;
      m.bar.forEach((s, idx) => {
        // only a lock the user set keeps it (an idea's own pins give way)
        if (!s || !USER_BANS.has(s.n) || (m._locks || []).some(l => l === s || l.n === s.n || (l.skill && l.skill.n === s.n))) return;
        const c = bestSlotSwap(members, i, idx, allegiance, x => USER_BANS.has(x.n));
        if (c) { dropIdeaIfBroken(m, s.n); m.bar[idx] = c; changed = true; }
      });
      if (changed) { try { finalize(m, allegiance, settings); } catch (e) { /* keep */ } }
    });
  }
  // No repeated elites (settings.noRepeatElites): members that can't change keep their elite first; any other member
  // whose elite is already taken gets the best legal elite nobody else brings. A Force UA Unyielding Aura may repeat.
  function repairRepeatedElites(members, settings, allegiance, skip) {
    if (!settings || !settings.noRepeatElites) return;
    const tn = effectiveTeamNeeds(settings.teamNeeds || {});
    const uaOK = (tn.forceUA | 0) > 0;
    const eliteOf = m => (m && m.bar || []).find(s => s && s.e);
    const fixed = i => { const m = members[i], el = eliteOf(m); return !m || isBuildLocked(m) || (skip && skip(i)) || (el && isLocked(m, el)); };
    const order = members.map((m, i) => i).sort((a, b) => ((fixed(b) ? 1 : 0) - (fixed(a) ? 1 : 0)) || (((members[b] && members[b].idea) ? 1 : 0) - ((members[a] && members[a].idea) ? 1 : 0)) || a - b);
    const used = new Set();
    for (const i of order) {
      const m = members[i], el = eliteOf(m);
      if (!el) continue;
      if (!used.has(el.n) || (uaOK && el.n === 'Unyielding Aura') || fixed(i)) { used.add(el.n); continue; }
      const idx = m.bar.indexOf(el);
      const c = bestSlotSwap(members, i, idx, allegiance, x => used.has(x.n));
      if (!c) { used.add(el.n); continue; }
      dropIdeaIfBroken(m, el.n);
      if (m.mustElite === el.n) m.mustElite = null;
      m.bar[idx] = c; used.add(c.n);
      try { finalize(m, allegiance, settings); } catch (e) { /* keep */ }
    }
  }
  function topUpAttrs(members, settings, allegiance, skip) {
    members.forEach((m, i) => {
      if (!m || !m.bar || !m.attrs || isBuildLocked(m) || (skip && skip(i))) return;
      const was = JSON.stringify(m.attrs);
      const next = spendRestAttrs(m, m.bar, m.attrs);
      if (JSON.stringify(next) === was) return;
      m.attrs = next;
      try {
        if (m.codeSkills) m.code = C.encodeBar(m.primary, m.secondary, m.attrs, m.codeSkills, pveAllowed(m));
        m.equip = equipment(m, m.bar, m.attrs, settings || {});
      } catch (e) { m.attrs = JSON.parse(was); }
    });
  }
  // An elite with an attribute must receive ranks, whether it is a primary or a secondary elite.
  // A 0-rank elite is allowed only if it has no attribute or truly works at 0. A hard res only gets
  // a floor when its important numbers actually scale (Death Pact, Restore Life) — not Flesh of My Flesh.
  const ELITE_RANK_MIN = 9, HARD_RES_RANK_MIN = 8;
  function eliteWorksAtZero(s) { return !s || !s.realAttr; }
  function raiseAttrTo(attrs, attr, min, w, floors) {
    if (!attr) return attrs;
    attrs = attrs.map(x => x.slice());
    let e = attrs.find(x => x[0] === attr);
    if (!e) { e = [attr, 0]; attrs.push(e); }
    const total = () => attrs.reduce((a, x) => a + C.COST[x[1]], 0);
    const floorOf = name => floors[name] || 0;
    while (e[1] < min) {
      const need = C.COST[e[1] + 1] - C.COST[e[1]];
      if (200 - total() >= need) { e[1]++; continue; }
      const donors = attrs.filter(x => x !== e && x[1] > floorOf(x[0])).sort((a, b) => (w[a[0]] || 0) - (w[b[0]] || 0) || a[1] - b[1]);
      if (!donors.length) break;
      const d = donors[0];
      d[1]--;
      if (d[1] <= 0) attrs = attrs.filter(x => x !== d);
    }
    return attrs.filter(x => x[1] > 0);
  }
  function enforceEliteAndScaledRanks(m, bar, attrs, w) {
    const allowed = allowedAttrs(m);
    const floors = attrProtectFloors(m, bar);
    const el = (bar || []).find(s => s.e);
    // fund preferred, then weapon, then elite, then other protected floors; do not steal below those floors
    const order = [];
    const pref = m && m.preferredMainAttr;
    if (pref && floors[pref]) order.push(pref);
    const cls = chooseWeapon(m, bar);
    const wa = cls && ATTR_OF_WEAPON[cls];
    if (wa && floors[wa] && !order.includes(wa)) order.push(wa);
    if (el && floors[el.realAttr] && !order.includes(el.realAttr)) order.push(el.realAttr);
    Object.keys(floors).forEach(a => { if (!order.includes(a)) order.push(a); });
    for (const a of order) attrs = raiseAttrTo(attrs, a, floors[a], w, floors);
    if (m.maxAttrs) {
      Object.keys(m.maxAttrs).forEach(a => {
        const cap = m.maxAttrs[a] | 0;
        const e = attrs.find(x => x[0] === a);
        if (e && e[1] > cap) e[1] = cap;
      });
    }
    return attrs;
  }
  function poolAttrsKeep(m, bar, attrs) {
    if (!attrs || !attrs.length || !attrs.some(a => a[1] > 0)) return false;
    if (attributeLegalityErrors(Object.assign({}, m, { attrs, equip: null })).length) return false;
    const el = (bar || []).find(s => s.e);
    if (el && el.realAttr && !eliteWorksAtZero(el) && !attrs.some(a => a[0] === el.realAttr && a[1] > 0)) return false;
    if ((bar || []).some(s => isHardRes(s) && s.realAttr && !attrs.some(a => a[0] === s.realAttr && a[1] > 0))) return false;
    const used = barUsedAttrs(m, bar);
    if (used.size && attrs.some(a => !used.has(a[0]))) return false;
    return true;
  }
  // Any wielded martial weapon has a max-damage requirement of 9 in its attribute
  // (wiki: weapon requirement). Casters (staff/wand) are exempt. Secondary weapon
  // attributes get no rune, so the floor is invested rank, not effective rank.
  const WEAPON_RANK_MIN = 9;
  function enforceWeaponRank(m, bar, attrs, w) {
    const cls = chooseWeapon(m, bar);
    const attr = cls && ATTR_OF_WEAPON[cls];
    if (!attr || !allowedAttrs(m).has(attr) || !barUsedAttrs(m, bar).has(attr)) return attrs.sort((a, b) => b[1] - a[1] || (w[b[0]] || 0) - (w[a[0]] || 0));
    attrs = attrs.map(x => x.slice());
    let e = attrs.find(x => x[0] === attr);
    if (!e) { e = [attr, 0]; attrs.push(e); }
    const total = () => attrs.reduce((a, x) => a + C.COST[x[1]], 0);
    // Do not drain preferred, scaling skill lines, the elite, or a strongly-scaling hard-res
    // to fund the weapon requirement. Weak utility and a primary-inherent surplus may donate.
    const floors = attrProtectFloors(m, bar);
    while (e[1] < WEAPON_RANK_MIN) {
      const need = C.COST[e[1] + 1] - C.COST[e[1]];
      if (200 - total() >= need) { e[1]++; continue; }
      const donors = attrs.filter(x => x !== e && x[1] > (floors[x[0]] || 0)).sort((a, b) => (w[a[0]] || 0) - (w[b[0]] || 0) || a[1] - b[1]);
      if (!donors.length) break;
      const d = donors[0];
      d[1]--;
      if (d[1] <= 0) attrs = attrs.filter(x => x !== d);
    }
    return attrs.filter(x => x[1] > 0).sort((a, b) => b[1] - a[1] || (w[b[0]] || 0) - (w[a[0]] || 0));
  }

  // ---------- insignias ----------
  // Effects as listed on the official game wiki (Insignia). Profession insignias only fit the armor of the member's
  // primary profession; the common ones fit any armor. Only Survivor (+40 Health) and Radiant (+8 Energy) change the
  // Health/Energy totals; the others are conditional armor or damage effects and are shown as text.
  const INSIGNIA = {
    Survivor: 'Health +15 chest, +10 legs, +5 on the other pieces (+40 total)',
    Radiant: 'Energy +3 chest, +2 legs, +1 on the other pieces (+8 total)',
    "Brawler's": 'Armor +10 while attacking',
    "Sentry's": 'Armor +10 while in a stance',
    Blessed: 'Armor +10 while affected by an Enchantment Spell',
    "Knight's": 'Received physical damage -3',
    "Sentinel's": 'Armor +20 vs. elemental damage (requires 13 Strength)',
    "Beastmaster's": 'Armor +10 while your pet is alive',
    "Scout's": 'Armor +10 while using a Preparation',
    "Minion Master's": 'Armor +5/+10/+15 while you control 1/3/5 or more minions',
    Bloodstained: 'Spells that exploit corpses cast 25% faster (non-stacking)',
    "Tormentor's": 'Armor +10; holy damage received +6 chest, +4 legs, +2 other pieces',
    "Prodigy's": 'Armor +5/+10/+15 while recharging 1/3/5 or more skills',
    "Artificer's": 'Armor +3 for each equipped Signet',
    Prismatic: 'Armor +5 for each of Air, Earth, Fire and Water Magic at 9 or more',
    "Nightstalker's": 'Armor +15 while attacking',
    "Shaman's": 'Armor +5/+10/+15 while you control 1/2/3 or more Spirits',
    "Centurion's": 'Armor +10 while affected by a Shout, Echo, or Chant',
    Windwalker: 'Armor +5 per Enchantment Spell on you (up to +20)',
    Forsaken: 'Armor +10 while not affected by an Enchantment Spell',
  };
  // settings.insignias === 'role': pick a real insignia by role, profession and what the bar does.
  function roleInsignia(m, bar, attrs, bonus, classic) {
    const eff = a => ((attrs.find(x => x[0] === a) || [0, 0])[1]) + (bonus[a] || 0);
    const n = fn => bar.filter(fn).length;
    const melee = m.role === 'physical' && !bar.some(s => s.weapon === 'bow' || s.weapon === 'spear');
    const r = (name, why) => ({ name, why });
    if (m.role === 'healer' || m.role === 'protector') return r('Radiant', 'energy for heals and protection');
    switch (m.primary) {
      case 'Warrior': if (m.role === 'physical') return eff('Strength') >= 13 ? r("Sentinel's", 'Strength ' + eff('Strength') + ' meets the 13 needed') : r("Knight's", 'front-line damage reduction'); break;
      case 'Ranger': if (n(needsPet)) return r("Beastmaster's", 'bar uses a pet'); if (n(s => s.t === 'Preparation') >= 2) return r("Scout's", n(s => s.t === 'Preparation') + ' preparations'); break;
      case 'Necromancer':
        if (n(s => s.f.has('minion')) >= 2) return r("Minion Master's", n(s => s.f.has('minion')) + ' minion skills');
        if (n(s => s.f.has('corpse_exploit') && isSpell(s)) >= 2) return r('Bloodstained', n(s => s.f.has('corpse_exploit') && isSpell(s)) + ' corpse spells');
        if (['caster', 'control'].includes(m.role)) return r("Tormentor's", 'flat +10 armor for a back-line caster'); break;
      case 'Mesmer': if (n(s => /signet/i.test(s.t)) >= 3) return r("Artificer's", n(s => /signet/i.test(s.t)) + ' signets'); return r("Prodigy's", 'armor while skills recharge');
      case 'Elementalist': { const el = ['Air Magic', 'Earth Magic', 'Fire Magic', 'Water Magic'].filter(a => eff(a) >= 9); if (el.length >= 2) return r('Prismatic', el.join(' and ') + ' at 9+'); break; }
      case 'Assassin': if (m.role === 'physical') return r("Nightstalker's", 'armor while attacking'); break;
      case 'Ritualist': if (n(s => s.spirit) >= 2) return r("Shaman's", n(s => s.spirit) + ' spirits'); break;
      case 'Paragon': if (n(isShoutChant) + n(s => /^Echo/i.test(s.t)) >= 2) return r("Centurion's", 'shouts and chants on the bar'); break;
      case 'Dervish': { const en = n(s => s.p === 'Dervish' && /enchantment/i.test(s.t)); return en >= 2 ? r('Windwalker', en + ' Dervish enchantments') : r('Forsaken', 'few enchantments on the bar'); }
    }
    if (melee && n(s => s.f.has('stance')) >= 2) return r("Sentry's", n(s => s.f.has('stance')) + ' stances');
    if (melee) return r("Brawler's", 'melee attacker');
    return r(classic, classic === 'Survivor' ? 'extra Health' : 'extra Energy');
  }

  // ---------- equipment ----------
  function equipment(m, bar, attrs, settings) {
    const primAttrs = attrs.filter(([a]) => C.PROF_ATTRS[m.primary].includes(a));
    const w = attrWeights(m, bar);
    primAttrs.sort((x, y) => (y[1] * (w[y[0]] || 0.1)) - (x[1] * (w[x[0]] || 0.1)));
    const frontline = m.role === 'physical' && !bar.some(s => s.weapon === 'bow' || s.weapon === 'spear');
    const slots = ['Head', 'Chest', 'Hands', 'Legs', 'Feet'];
    const runes = [], bonus = {}; let hp = 480; const hpParts = [['Base', 480]];
    const main = primAttrs[0];
    if (main) { runes.push({ slot: 'Head', rune: 'Superior ' + main[0], attr: main[0], plus: 3 }); bonus[main[0]] = 3 + 1; hp -= 75; hpParts.push(['Superior rune', -75]); }
    let ri = 1;
    for (const a of primAttrs.slice(1)) {
      if (ri >= 4) break;
      const major = !frontline && a[1] >= 8 && ['caster', 'control', 'support', 'minion'].includes(m.role) && ri === 1;
      runes.push({ slot: slots[ri], rune: (major ? 'Major ' : 'Minor ') + a[0], attr: a[0], plus: major ? 2 : 1 });
      bonus[a[0]] = major ? 2 : 1; if (major) { hp -= 35; hpParts.push(['Major rune', -35]); }
      ri++;
    }
    runes.push({ slot: slots[ri], rune: 'Superior Vigor', plus: 0 }); hp += 50; hpParts.push(['Superior Vigor', 50]); ri++;
    let vit = 0; while (ri < 5) { runes.push({ slot: slots[ri], rune: 'Vitae', plus: 0 }); vit++; ri++; }
    if (vit) { hp += 10 * vit; hpParts.push(['Vitae x' + vit, 10 * vit]); }
    const classic = (m.role === 'physical' || m.role === 'minion') ? 'Survivor' : 'Radiant';
    const pick = settings.insignias === 'role' ? roleInsignia(m, bar, attrs, bonus, classic) : { name: classic, why: null };
    const ins = pick.name;
    const insignias = slots.map(s => ({ slot: s, insignia: ins }));
    let energyBonus = 0;
    if (ins === 'Survivor') { hp += 40; hpParts.push(['Survivor insignias', 40]); } else if (ins === 'Radiant') energyBonus += 8;
    let weapon, offhand = null;
    const names = { axe: 'Axe', hammer: 'Hammer', sword: 'Sword', daggers: 'Daggers', scythe: 'Scythe', spear: 'Spear', bow: 'Bow (flatbow or longbow)', melee: 'Melee weapon matching your attack skills', ranged: 'Bow' };
    const casterSet = (attrs.find(([a]) => a !== PRIMARY[m.primary] && bar.some(s => s.realAttr === a && !s.isAttack)) || attrs[0] || ['Energy Storage'])[0];
    const cls = chooseWeapon(m, bar);
    if (cls) {
      weapon = names[cls] || cls;
      if (['axe', 'sword', 'spear'].includes(cls)) offhand = 'Shield';
    } else if (['caster', 'control'].includes(m.role) && settings.staff) { weapon = casterSet + ' staff'; }
    else { weapon = casterSet + ' wand'; offhand = casterSet + ' focus'; }
    const wkey = cls || (weapon.endsWith('staff') ? 'staff' : 'wand');
    let mod, secMod = null;
    const handleAttr = m.secMod || ((settings && settings.secMod !== false && m.secondary && m.secondary !== 'None') ? PRIMARY[m.secondary] : null);
    if (handleAttr) {
      const item = HANDLE[wkey] + ' of the ' + m.secondary;
      secMod = { attr: handleAttr, rank: 5, slot: 'Weapon handle (' + HANDLE[wkey] + ')', item, effect: SECMOD_EFFECT[handleAttr], inCode: false };
      mod = item + ': +5 ' + handleAttr + ' (fixed rank 5, no points, not in template code)';
      if (handleAttr === 'Energy Storage') energyBonus += 15;
    } else { mod = HANDLE[wkey] + ' of Fortitude: +30 health'; hp += 30; hpParts.push(['+30 health (weapon handle)', 30]); }
    return { insigniaEffect: INSIGNIA[ins], insigniaWhy: pick.why, runes, insignias, bonus, headgear: main ? '+1 ' + main[0] + ' (headgear, primary attribute)' : null, weapon, offhand, mod, secMod, hp, hpParts, energyBonus, vitae: vit };
  }

  // ---------- team ----------
  function needsFor(size) {
    const base = size <= 4 ? ['healer', 'physical', 'caster', 'control'] : size <= 6 ? ['healer', 'protector', 'physical', 'caster', 'control', 'support'] : ['healer', 'healer', 'protector', 'physical', 'physical', 'caster', 'control', 'support'];
    return base.slice(0, size).concat(Array(Math.max(0, size - base.length)).fill('physical'));
  }
  const ALT = { healer: ['healer'], protector: ['protector', 'healer'], physical: ['physical'], caster: ['caster', 'minion'], control: ['control'], support: ['support', 'minion'] };
  // v420.69-15 (role floor, Aaron t241u): a set main attribute supplies 5 of 8 skills under strict focus, so the role
  // roll also weighs how many of that attribute's skills fit each role (pre-v15 a Dagger Mastery Assassin/Ritualist
  // could roll Healer and end up with no heals). Fraction of the attribute's skills with fit >= 1.5, cached.
  const ATTR_ROLE = new Map();
  function attrRoleShare(attr, r) {
    const key = attr + '|' + r; if (ATTR_ROLE.has(key)) return ATTR_ROLE.get(key);
    const list = DB.all.filter(s => s.realAttr === attr && !isBanned(s));
    const v = list.length ? list.filter(s => fit(s, r) >= 1.5).length / list.length : 0;
    ATTR_ROLE.set(key, v); return v;
  }
  const apt = (m, r) => (APT[m.primary][r] || 0) + 0.3 * (m.secondary !== 'None' ? (APT[m.secondary][r] || 0) : 0)
    + (m.preferredMainAttr && focusOf(m).min ? 3 * (attrRoleShare(m.preferredMainAttr, r) - 0.3) : 0);
  // Optimal assignment of the size-based role needs to members (bitmask DP), with noise for variety.
  // mins (settings.minimums): healers / protectors / minion masters reserve that many role slots ('!' = no substitute role).
  ALT['healer!'] = ['healer']; ALT['protector!'] = ['protector']; ALT['minion!'] = ['minion'];
  function roleNeeds(n, mins) {
    mins = mins || {};
    const base = needsFor(n);
    const H = Math.min(Math.max(0, mins.healers | 0), n), P = Math.min(Math.max(0, mins.protectors | 0), n - H);
    const M = Math.min(Math.max(0, mins.minionMasters | 0), n - H - P);
    if (!H && !P && !M) return base;
    const rest = base.slice(); let h = H, p = P, mleft = M;
    for (let j = 0; j < rest.length && h; j++) if (rest[j] === 'healer') { rest.splice(j--, 1); h--; }
    for (let j = 0; j < rest.length && p; j++) if (rest[j] === 'protector') { rest.splice(j--, 1); p--; }
    for (let j = 0; j < rest.length && mleft; j++) if (rest[j] === 'minion') { rest.splice(j--, 1); mleft--; }
    while (mleft-- > 0 && rest.length) {
      const i = rest.lastIndexOf('physical');
      rest.splice(i >= 0 ? i : rest.length - 1, 1);
    }
    return Array(H).fill('healer!').concat(Array(P).fill('protector!'), Array(M).fill('minion!'), rest).slice(0, n);
  }
  function assignRoles(members, R, fixed, mins) {
    const n = members.length, needs = roleNeeds(n, mins || {});
    members.forEach((m, i) => { if (fixed[i]) { const j = needs.findIndex(x => ALT[x].includes(m.role)); if (j >= 0) needs.splice(j, 1); else needs.pop(); } });
    const free = members.map((_, i) => i).filter(i => !fixed[i]);
    const val = free.map(i => needs.map(nd => { let best = null; for (const r of ALT[nd]) { const v = apt(members[i], r) + R() * 0.9; if (!best || v > best.v) best = { r, v }; } return best; }));
    const k = free.length, memo = new Map();
    const dp = (fi, mask) => {
      if (fi === k) return { v: 0, pick: [] };
      const key = fi * 512 + mask; if (memo.has(key)) return memo.get(key);
      let best = { v: -1e9, pick: [] };
      for (let j = 0; j < needs.length; j++) if (!(mask & (1 << j))) { const sub = dp(fi + 1, mask | (1 << j)), v = val[fi][j].v + sub.v; if (v > best.v) best = { v, pick: [j].concat(sub.pick) }; }
      memo.set(key, best); return best;
    };
    const sol = dp(0, 0);
    free.forEach((i, fi) => {
      const c = val[fi][sol.pick[fi]]; let role = c.r;
      if (c.v < 1.2 && !/!$/.test(needs[sol.pick[fi]])) { let bv = -1; for (const r of ROLES) { const v = apt(members[i], r) + R() * 0.5; if (v > bv) { bv = v; role = r; } } }
      members[i].role = role;
    });
  }
  const COVER = [
    ['Healing', s => s.f.has('heal_ally') || s.f.has('heal_party')],
    ['Protection', s => s.f.has('protect_others')],
    ['Energy support', s => s.f.has('energy_battery')],
    ['Hex removal', s => isTeamHexRemoval(s)],
    ['Condition removal', s => isTeamCondRemoval(s)],
    ['Interrupts', s => isTrueInterrupt(s)],
    ['Resurrection', s => s.f.has('resurrection')],
    ['Hard res', s => isHardRes(s)],
    ['Physical damage', s => s.isAttack && s.f.has('damage')],
    ['Elemental damage', s => s.f.has('dmg_elemental')],
    ['Holy damage', s => s.f.has('dmg_holy')],
    ['Armor-ignoring damage', s => s.f.has('dmg_armor_ignoring')],
    ['AoE', s => s.f.has('aoe_damage_foes') && s.f.has('damage')],
    ['Party buffs', s => s.r.includes('party_buffer') || s.spirit || s.f.has('weapon_spell')],
    ['Snares / knockdowns', s => s.f.has('snare') || s.f.has('knockdown')],
    ['Hexes on foes', s => s.f.has('hex_apply')],
  ];
  const COVER_OVERLAP = new Set(['Healing', 'Protection', 'Physical damage', 'Hard res']); // Roles overlap, plus the hidden res category
  const COND_STATES = new Set(['bleeding', 'blind', 'burning', 'cracked armor', 'crippled', 'dazed', 'deep wound', 'disease', 'poison', 'weakness']);
  function isMinionMaking(s) {
    if (!s) return false;
    if (s.n === 'Aura of the Lich' || s.n === 'Jagged Bones') return true;
    return !!(s.f && s.f.has('minion') && /^Animate /i.test(s.n));
  }
  function isMinionUpkeep(s) {
    return !!s && (s.n === 'Blood of the Master' || s.n === "Verata's Aura" || s.n === "Verata's Sacrifice" || s.n === 'Infuse Condition');
  }
  function minionMakingCount(m) { return (m.bar || []).filter(isMinionMaking).length; }
  function minionUpkeepCount(m) { return (m.bar || []).filter(isMinionUpkeep).length; }
  function canUseDeathMagic(m) { return allowedAttrs(m).has('Death Magic'); }
  // A real minion master: Necromancer access, Death Magic ranks, at least 2 minion-creation
  // skills (Animate … / Aura of the Lich / Jagged Bones) and a minion upkeep/heal
  // (Blood of the Master or Verata's). Role label is not required — a Discord MM is still an MM.
  function isMinionMaster(m) {
    if (!m || !m.bar) return false;
    if (!canUseDeathMagic(m)) return false;
    if (m._userPref && m.preferredMainAttr && m.preferredMainAttr !== 'Death Magic') return false;
    if (minionMakingCount(m) < 2 || minionUpkeepCount(m) < 1) return false;
    if (m.attrs && m.attrs.length) {
      const dm = m.attrs.find(a => a[0] === 'Death Magic');
      if (!dm || dm[1] < 8) return false;
    }
    return true;
  }
  function applyMinionPreferred(members, mins) {
    if (!(mins.minionMasters | 0)) return;
    members.forEach(m => {
      if (isBuildLocked(m)) return;
      if (m.role === 'minion' && !m.preferredMainAttr && canUseDeathMagic(m)) m.preferredMainAttr = 'Death Magic';
    });
  }
  // If the Minion masters minimum is still short (a pool bar may have taken the
  // role without being a real minion master, or a pool elite may have set a
  // non-Death-Magic preferred), release a capable bar and build a Random MM.
  // A user-chosen main attribute other than Death Magic is left alone.
  function fallbackPoolForMinionMasters(members, allegiance, mins, only, settings, R) {
    const need = mins.minionMasters | 0;
    if (!need) return;
    const have = () => members.filter(isMinionMaster).length;
    if (have() >= need) return;
    const canBecome = m => {
      if (isBuildLocked(m) && !m._poolHold) return false;
      if (!canUseDeathMagic(m)) return false;
      if (m._userPref && m.preferredMainAttr && m.preferredMainAttr !== 'Death Magic') return false;
      if (m._userRole && m.requestedRole && m.requestedRole !== 'any' && m.requestedRole !== 'minion') return false;
      return true;
    };
    const rank = m => ((m.requestedRole === 'minion' || m.identityRole === 'minion' || m.identity === 'minion' || m.identity === 'discord_mm') ? 6 : 0) + (m.role === 'minion' ? 4 : 0) + (m.primary === 'Necromancer' ? 3 : 0) + (m.secondary === 'Necromancer' ? 2 : 0) + (m._poolHold ? 0 : 1);
    const designated = m => m.requestedRole === 'minion' || m.identityRole === 'minion' || m.identity === 'minion' || m.identity === 'discord_mm';
    let cands = members.map((m, i) => ({ m, i })).filter(({ m, i }) => (only == null || i === only) && canBecome(m) && !isMinionMaster(m));
    if (members.some(designated)) {
      const desShort = cands.filter(({ m }) => designated(m));
      if (desShort.length) cands = desShort;
      else if (have() >= need) return;
      else cands = cands.filter(({ m }) => !m._userRole || m.requestedRole === 'minion');
    }
    cands.sort((a, b) => rank(b.m) - rank(a.m));
    for (const { m, i } of cands) {
      if (have() >= need) break;
      if (m._poolHold) {
        delete m._poolEntry; delete m._poolId; delete m._poolAttrs; delete m._poolHold;
        m._pool = 'random'; m.buildLocked = false;
      }
      m.role = 'minion';
      m.preferredMainAttr = 'Death Magic';
      const lv = validateLocks(m, allegiance);
      m._locks = lv.skills; m._lockSlots = lv.slots;
      generateMember(members, i, R || rng(1), settings || {}, allegiance);
      ensureMinionMasters(members, allegiance, mins, i);
    }
  }
  function ensureMinionMasters(members, allegiance, mins, only) {
    if (!(mins.minionMasters | 0)) return;
    const size = members.length;
    members.forEach((m, i) => {
      if (only != null && i !== only) return;
      if (isBuildLocked(m)) return;
      const designated = m.role === 'minion' || m.requestedRole === 'minion' || m.identityRole === 'minion' || m.identity === 'minion' || m.identity === 'discord_mm';
      if (!designated || !canUseDeathMagic(m) || isMinionMaster(m)) return;
      plantMinionMasterSkills(m, allegiance);
      if (isMinionMaster(m)) return;
      const P = pool(m).filter(s => !s.k || allegiance !== undefined), ts = teamState(members, i), hx = !!ts.pr.get('hexed');
      const short = () => minionMakingCount(m) < 2 || minionUpkeepCount(m) < 1;
      for (let guard = 0; guard < 8 && short(); guard++) {
        const used = new Set(m.bar.map(s => s.n));
        const slots = m.bar.map((s, j) => j).filter(j => !m.bar[j].e && !isMinionMaking(m.bar[j]))
          .map(j => ({ j, v: addScore(m, m.bar.filter((_, k) => k !== j), m.bar[j], ts, size) })).sort((a, b) => a.v - b.v);
        let swapped = false;
        for (const { j } of slots) {
          const rest = m.bar.filter((_, k) => k !== j), orig = m.bar[j];
          const cands = P.filter(s => !s.e && isMinionMaking(s) && !used.has(s.n) && legalAdd(m, rest, s, allegiance) && swapOK(m, m.bar, orig, s));
          for (const s of cands) {
            const nb = rest.slice(); nb.splice(j, 0, s);
            if (chainInfo(nb, hx).dead.length || chainInfo(nb, true).depth >= 3) continue;
            if (m.preferredMainAttr && !prefOK(Object.assign({}, m, { bar: nb }), nb) && prefOK(m, m.bar)) continue;
            m.bar = nb; swapped = true; break;
          }
          if (swapped) break;
        }
        if (!swapped) break;
      }
    });
  }
  function coverageAndGaps(members) {
    const size = members.length;
    // A lone bar has no teammates, so its own self-only cleanse covers the whole party (see removalCovers).
    const soloFn = (k, fn) => size < 2 && k === 'Hex removal' ? (s => skillFlagHas(s, 'hex_removal')) : size < 2 && k === 'Condition removal' ? (s => skillFlagHas(s, 'condition_removal')) : fn;
    const cov = COVER.map(([k, fn0]) => { const fn = soloFn(k, fn0); return { k, hide: COVER_OVERLAP.has(k), per: members.map(m => m.bar.filter(fn).map(s => s.n)), n: members.reduce((a, m) => a + m.bar.filter(fn).length, 0) }; });
    const get = k => cov.find(c => c.k === k).n;
    const gaps = [];
    const healers = members.filter(m => m.role === 'healer' || m.role === 'protector').length;
    if (get('Healing') < (size >= 6 ? 4 : 2)) gaps.push('Thin healing (' + get('Healing') + ' heal skills)');
    if (size >= 6 && get('Protection') < 1) gaps.push('No protection skills');
    if (get('Hex removal') < 1) gaps.push('No hex removal');
    if (get('Condition removal') < 1) gaps.push('No condition removal');
    if (get('Resurrection') < (size >= 6 ? 2 : 1)) gaps.push('Only ' + get('Resurrection') + ' resurrection skill(s)');
    // Hard res is an optional Team Need, not a default party gap.
    // Scoring keeps the broad interrupt flag here so generation is unchanged; the shown count uses isTrueInterrupt.
    if (size >= 6 && members.reduce((a, m) => a + m.bar.filter(s => s.f.has('interrupt')).length, 0) < 1) gaps.push('No interrupts');
    if (healers === 0) gaps.push('No dedicated healer or protector');
    // 12-11: the team basics the "Needs met" line used to count now show here.
    const anyOn = fn => members.some(m => (m.bar || []).some(s => s && fn(s)));
    if (size >= 4 && !anyOn(s => s.f.has('energy_battery'))) gaps.push('No energy support for the party');
    if (!anyOn(s => s.f.has('damage'))) gaps.push('No damage skills');
    if (!anyOn(s => s.f.has('interrupt') || s.f.has('hex_apply') || s.f.has('snare') || s.f.has('knockdown'))) gaps.push('No control (interrupts, hexes, snares or knockdowns)');
    return { coverage: cov, gaps };
  }
  // Cheap pair list used only for generation scoring — keep the previous keying so default parties stay stable.
  function legacyPairs(members) {
    const pairs = [];
    members.forEach((a, i) => members.forEach((b, j) => {
      if (i === j) return;
      for (const s of a.bar) for (const t of b.bar) for (const st of s.pr) if (!STATE_SKIP.has(st) && t.co.includes(st) && !b.bar.some(x => x.pr.includes(st))) pairs.push({ from: i, to: j, a: s.n, b: t.n, state: st });
      const bat = a.bar.find(s => s.f.has('energy_battery'));
      if (bat && barLoad(b, b.bar) > (PIPS[b.primary] || 4) / 3 + 0.4 + modBudget(b, b.bar)) pairs.push({ from: i, to: j, a: bat.n, b: 'energy-heavy bar', state: 'energy' });
    }));
    const seen = new Set(), uniq = [];
    for (const p of pairs) { const k = p.from + '|' + p.to + '|' + p.state; if (!seen.has(k)) { seen.add(k); uniq.push(p); } }
    return uniq.slice(0, 16);
  }
  function memberWeapon(m) {
    if (m.equip && m.equip.weapon) {
      const w = String(m.equip.weapon).toLowerCase();
      for (const k of ['scythe', 'hammer', 'daggers', 'sword', 'axe', 'spear', 'bow']) if (w.includes(k)) return k;
    }
    return chooseWeapon(m, m.bar || []);
  }
  function isMeleeAttacker(m) {
    if ((m.bar || []).some(s => s.isAttack && (s.weapon === 'melee' || MELEE.has(s.weapon)))) return true;
    const w = memberWeapon(m);
    return !!(w && MELEE.has(w));
  }
  function isAttacker(m) { return (m.role === 'physical') || (m.bar || []).some(s => s.isAttack && s.f.has('damage')); }
  function buffKind(s) {
    const d = s.d || '';
    if (s.f.has('weapon_spell') && (s.f.has('damage') || s.f.has('aoe_damage_foes') || (/attack/i.test(d) && /damage/i.test(d)))) return 'weapon_spell';
    if (s.f.has('hex_apply') && /physical damage/i.test(d)) return 'hex';
    if (s.f.has('enchantment') && (/more damage in melee/i.test(d) || /ally's attacks deal/i.test(d))) return 'enchant';
    return null;
  }
  function listMembers(idxs) { return idxs.map(i => 'member:' + i); }
  function buildSynergies(members, mins) {
    const items = [], seen = new Set();
    const add = it => { if (!it.key || seen.has(it.key)) return; seen.add(it.key); items.push(it); };
    const who = idxs => [...new Set(idxs)].sort((a, b) => a - b);
    const titleFor = (skill, idxs) => skill + ' → ' + who(idxs).map(i => '#' + i).join(', ');

    // Damage amplifiers (weapon spells, attack-buff enchantments, physical-damage hexes)
    const ampBySkill = {};
    members.forEach((m, i) => m.bar.forEach(s => {
      const kind = buffKind(s); if (!kind) return;
      (ampBySkill[s.n] || (ampBySkill[s.n] = { kind, skill: s.n, desc: s.d || '', providers: [] })).providers.push(i);
    }));
    Object.keys(ampBySkill).forEach(name => {
      const g = ampBySkill[name];
      const bens = members.map((m, i) => i).filter(i => !g.providers.includes(i) && (g.kind === 'hex' ? isAttacker(members[i]) : (g.kind === 'enchant' && /melee/i.test(g.desc) ? isMeleeAttacker(members[i]) : isAttacker(members[i]))));
      if (!bens.length) return;
      const scythes = bens.filter(i => memberWeapon(members[i]) === 'scythe');
      let why = null, strength = 'good', strengthWhy = 'One provider and at least one matching attacker.';
      if (name === 'Splinter Weapon') {
        why = scythes.length
          ? 'Splinter Weapon on the listed allies boosts the scythe\'s multi-hit attacks because scythes already hit up to 3 foes.'
          : 'Splinter Weapon deals area damage around the target of each of that ally\'s next attacks, so attackers get more value from it.';
        strength = scythes.length || bens.length >= 2 ? 'strong' : 'good';
        strengthWhy = scythes.length ? 'Scythe attacks already strike multiple foes, so the area damage stacks naturally.' : 'Each attack consumes a charge and deals adjacent damage.';
      } else if (g.kind === 'hex' && /physical damage/i.test(g.desc)) {
        why = name + ' hexes a foe so that physical damage against that foe is amplified, which benefits the party\'s physical attackers.';
        strength = bens.length >= 2 ? 'strong' : 'good';
        strengthWhy = 'The hex is written to trigger on physical damage.';
      } else if (g.kind === 'enchant' && /melee/i.test(g.desc)) {
        why = name + ' is an enchantment that increases melee damage for the ally it is kept on, so melee attackers gain a lasting boost.';
        strength = 'strong';
        strengthWhy = 'A maintained or long enchantment covers the front line for the fight.';
      } else if (g.kind === 'weapon_spell') {
        why = name + ' is a weapon spell; the listed allies\' attacks receive the effect described on that skill.';
        strength = bens.length >= 2 ? 'good' : 'minor';
        strengthWhy = 'Weapon spells last a short time and are typically maintained on one ally at a time.';
      } else if (g.kind === 'enchant') {
        why = name + ' enchants an ally so their attacks deal extra or converted damage.';
        strength = 'good';
        strengthWhy = 'The skill text refers to the enchanted ally\'s attacks.';
      }
      if (!why) return;
      add({ key: 'amp:' + name, category: 'damage_amplifiers', categoryLabel: 'Damage amplifiers', title: titleFor(name, bens), why, providers: g.providers.map(i => ({ i, skill: name })), beneficiaries: bens.map(i => ({ i })), strength, strengthWhy, kind: 'synergy' });
    });

    // Energy support
    const bats = [];
    members.forEach((m, i) => m.bar.forEach(s => { if (s.f.has('energy_battery')) bats.push({ i, skill: s.n }); }));
    const heavy = members.map((m, i) => i).filter(i => !bats.some(b => b.i === i) && barLoad(members[i], members[i].bar) > (PIPS[members[i].primary] || 4) / 3 + 0.4 + modBudget(members[i], members[i].bar));
    if (bats.length && heavy.length) {
      const names = [...new Set(bats.map(b => b.skill))];
      add({ key: 'energy', category: 'energy_support', categoryLabel: 'Energy support', title: names.join(', ') + ' → ' + who(heavy).map(i => '#' + i).join(', '), why: names.join(' and ') + (names.length > 1 ? ' provide' : ' provides') + ' energy regeneration to other allies, which helps the energy-heavy bars stay in the fight.', providers: bats, beneficiaries: heavy.map(i => ({ i })), strength: bats.length >= 2 || heavy.length >= 2 ? 'strong' : 'good', strengthWhy: 'Energy batteries exist to fund casters and other high-cost bars.', kind: 'synergy' });
    }

    // Condition chains (pr/co condition states), grouped by the condition — A↔B is the same entry
    COND_STATES.forEach(st => {
      const providers = [], bens = [];
      members.forEach((m, i) => {
        // pr = conditions the skill inflicts (providers), co = conditions it needs on the foe (beneficiaries)
        const give = m.bar.filter(s => s.pr.includes(st) || (!s.co.includes(st) && ((s.f.has('condition_apply') && new RegExp('\\b' + st.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(s.d || '')) || s.n.toLowerCase().includes(st))));
        const need = m.bar.filter(s => s.co.includes(st));
        give.forEach(s => providers.push({ i, skill: s.n }));
        need.forEach(s => bens.push({ i, skill: s.n }));
      });
      if (!providers.length || !bens.length) return;
      const pi = new Set(providers.map(p => p.i)), bi = new Set(bens.map(p => p.i));
      if (![...bi].some(i => !pi.has(i)) && pi.size === 1 && bi.size === 1) {
        // only self-synergy on one bar — still useful but weaker; include if the same member both applies and requires it, or skip cross-bar-only? Include as minor if we want, skip if same member only and no other
      }
      const cross = [...bi].filter(i => !pi.has(i) || pi.size + bi.size > 2);
      const why = 'Allies apply ' + st + ', which is a requirement on the listed skills, so the condition is used rather than wasted.';
      add({ key: 'cond:' + st, category: 'condition_chains', categoryLabel: 'Condition chains', title: st.replace(/\b\w/g, c => c.toUpperCase()) + ' → ' + who([...new Set(bens.map(p => p.i))]).map(i => '#' + i).join(', '), why, providers, beneficiaries: bens, strength: (pi.size >= 2 || bi.size >= 2) ? 'good' : 'minor', strengthWhy: 'The link is a documented condition requirement, not a guessed interaction.', kind: 'synergy' });
    });

    // Other documented pr/co links (hexed, knocked_down, spirit, etc.), grouped by state + providing skill
    const stateGroups = {};
    members.forEach((a, i) => members.forEach((b, j) => {
      if (i === j) return;
      for (const s of a.bar) for (const t of b.bar) for (const st of s.pr) {
        if (STATE_SKIP.has(st) || COND_STATES.has(st)) continue;
        if (!t.co.includes(st)) continue;
        const key = 'state:' + st + ':' + s.n;
        (stateGroups[key] || (stateGroups[key] = { st, skill: s.n, providers: [], bens: [] }));
        const g = stateGroups[key];
        if (!g.providers.some(p => p.i === i && p.skill === s.n)) g.providers.push({ i, skill: s.n });
        if (!g.bens.some(p => p.i === j && p.skill === t.n)) g.bens.push({ i: j, skill: t.n });
      }
    }));
    Object.keys(stateGroups).forEach(key => {
      const g = stateGroups[key];
      add({ key, category: 'enchant_hex', categoryLabel: 'Enchantment / hex / state', title: g.skill + ' (' + g.st.replace(/_/g, ' ') + ') → ' + who(g.bens.map(p => p.i)).map(i => '#' + i).join(', '), why: g.skill + ' creates the "' + g.st.replace(/_/g, ' ') + '" state that the listed skills require.', providers: g.providers, beneficiaries: g.bens, strength: 'minor', strengthWhy: 'The skills share a documented state tag.', kind: 'synergy' });
    });

    // Adrenaline: weapon spells / skills tagged adrenaline_gain on allies who use adrenal attacks
    const adr = [];
    members.forEach((m, i) => m.bar.forEach(s => { if (s.f.has('adrenaline_gain')) adr.push({ i, skill: s.n }); }));
    const adrenalUsers = members.map((m, i) => i).filter(i => members[i].bar.some(s => /adrenaline/i.test(s.d || '') && s.isAttack) || (members[i].primary === 'Warrior' && members[i].role === 'physical'));
    const adrTargets = adrenalUsers.filter(i => !adr.some(a => a.i === i) || adr.length);
    if (adr.length && adrenalUsers.length) {
      add({ key: 'adrenaline', category: 'adrenaline', categoryLabel: 'Adrenaline', title: [...new Set(adr.map(a => a.skill))].join(', ') + ' → adrenal attackers', why: 'Skills that grant adrenaline help adrenal attacks fire more often.', providers: adr, beneficiaries: adrenalUsers.map(i => ({ i })), strength: 'good', strengthWhy: 'The provider is tagged as adrenaline gain.', kind: 'synergy' });
    }

    // Resurrection coverage
    const rez = [];
    members.forEach((m, i) => m.bar.forEach(s => { if (s.f.has('resurrection')) rez.push({ i, skill: s.n }); }));
    if (rez.length >= 2) {
      add({ key: 'rez', category: 'rez', categoryLabel: 'Resurrection coverage', title: 'Resurrection on ' + who([...new Set(rez.map(p => p.i))]).map(i => '#' + i).join(', '), why: 'More than one resurrection skill means a wipe is less likely to leave the party with no way back.', providers: rez, beneficiaries: members.map((_, i) => ({ i })), strength: rez.length >= 3 || new Set(rez.map(p => p.i)).size >= 2 ? 'good' : 'minor', strengthWhy: rez.length + ' resurrection skill(s) across the party.', kind: 'synergy' });
    }

    // Defense layering: protection skills covering melee attackers
    const prot = [];
    members.forEach((m, i) => m.bar.forEach(s => { if (s.f.has('protect_others')) prot.push({ i, skill: s.n }); }));
    const front = members.map((m, i) => i).filter(i => isMeleeAttacker(members[i]) || members[i].role === 'physical');
    if (prot.length && front.length) {
      add({ key: 'defense', category: 'defense', categoryLabel: 'Defense layering', title: 'Protection → ' + who(front).map(i => '#' + i).join(', '), why: 'Protection skills (wards, shields, damage reduction) are written to defend other allies, which is most valuable on the melee front line.', providers: prot, beneficiaries: front.map(i => ({ i })), strength: prot.length >= 3 ? 'good' : 'minor', strengthWhy: 'The providers carry the protect-others tag.', kind: 'synergy' });
    }

    // Conflicts: multiple minion masters share corpses
    const mms = members.map((m, i) => i).filter(i => isMinionMaster(members[i]));
    if (mms.length >= 2) {
      const chosen = (mins.minionMasters | 0) >= 2;
      add({
        key: 'conflict:mm', category: 'minion_corpse', categoryLabel: 'Minion / corpse economy',
        title: 'Multiple minion masters',
        why: chosen
          ? 'Multiple minion masters compete for the same corpses, so each raise may find fewer usable bodies. You set a minimum of ' + (mins.minionMasters | 0) + ' minion masters, so this is a chosen tradeoff.'
          : 'Multiple minion masters compete for the same corpses, so each raise may find fewer usable bodies.',
        providers: mms.map(i => ({ i, skill: 'minion master' })), beneficiaries: mms.map(i => ({ i })),
        strength: 'strong', strengthWhy: 'Animate skills all consume corpses from a shared pool.',
        kind: 'conflict', tradeoff: chosen
      });
    }

    // Duplicate unique weapon spells / maintained attack buffs
    Object.keys(ampBySkill).forEach(name => {
      const g = ampBySkill[name];
      const uniqP = [...new Set(g.providers)];
      if (uniqP.length < 2) return;
      add({
        key: 'conflict:dup:' + name, category: 'damage_amplifiers', categoryLabel: 'Damage amplifiers',
        title: 'Duplicate ' + name,
        why: 'Two copies of ' + name + ' can cover two allies, but recasting the same unique effect on one ally overwrites the first.',
        providers: uniqP.map(i => ({ i, skill: name })), beneficiaries: [],
        strength: 'minor', strengthWhy: 'The same unique buff appears on more than one bar.',
        kind: 'conflict'
      });
    });

    // Stances: explain what each one contributes; two on one bar overwrite each other
    members.forEach((m, i) => {
      const st = m.bar.filter(isStanceSkill);
      if (!st.length) return;
      const whyOne = s => s.n + ' ' + stanceWhy(s) + '.';
      if (st.length === 1) {
        add({
          key: 'stance:' + i + ':' + st[0].n, category: 'stances', categoryLabel: 'Stances',
          title: st[0].n + ' on #' + i,
          why: whyOne(st[0]) + ' A stance is a self-maintained effect; activating another stance ends this one.',
          providers: [{ i, skill: st[0].n }], beneficiaries: [{ i }],
          strength: st[0].f.has('ias') || isProt(st[0]) ? 'good' : 'minor',
          strengthWhy: 'The skill type is Stance in the skill data.',
          kind: 'synergy'
        });
      } else {
        const how = stancePairConflict(st[0], st[1]);
        add({
          key: 'conflict:stance:' + i, category: 'stances', categoryLabel: 'Stances',
          title: st.map(s => s.n).join(' + ') + ' on #' + i,
          why: 'Stances overwrite each other, so only one can be active at a time. ' + st.map(whyOne).join(' ') + (how === 'situational' ? ' This pair is a chosen tradeoff (for example a combat stance and a running stance).' : ' Use one at a time and swap when the situation changes.'),
          providers: st.map(s => ({ i, skill: s.n })), beneficiaries: [{ i }],
          strength: how === 'same' ? 'strong' : 'good',
          strengthWhy: 'Only one stance can be active at a time.',
          kind: 'conflict', tradeoff: true
        });
      }
    });

    const rank = { strong: 0, good: 1, minor: 2 };
    items.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'conflict' ? 1 : -1) || (rank[a.strength] - rank[b.strength]) || a.title.localeCompare(b.title));
    return items;
  }
  function analyzeTeam(members, mins) {
    const { coverage, gaps } = coverageAndGaps(members);
    const pairs = legacyPairs(members);
    const synergies = buildSynergies(members, mins || {});
    const mix = partyDamageMix(members);
    if (mix.damageBars >= 2) {
      const counts = mix.dominant;
      const why = 'Party damage types: ' + mix.damageBars + ' damage bars (' +
        ['spike', 'aoe', 'sustained', 'mixed'].filter(k => counts[k]).map(k => counts[k] + ' ' + (k === 'aoe' ? 'AoE' : k) + '-focused').join(', ') + ').';
      synergies.push({
        key: 'damage-mix', category: 'damage_mix', categoryLabel: 'Damage-type balance',
        title: mix.unbalanced ? ('All damage bars are ' + (counts.aoe === mix.damageBars ? 'AoE' : 'spike') + '-focused') : 'Mixed party damage types',
        why: why + (mix.unbalanced ? ' An all-AoE or all-spike party is easier to resist; a mix of spike, AoE, and sustained damage is more reliable.' : ' Spike, AoE, and sustained damage are spread across the party so one defense cannot blank every bar.'),
        providers: members.map((m, i) => ({ i, skill: (m.damage && m.damage.dominant) || m.role })).filter((_, i) => members[i].role === 'physical' || members[i].role === 'caster'),
        beneficiaries: members.map((_, i) => ({ i })),
        strength: mix.unbalanced ? 'good' : 'minor',
        strengthWhy: mix.unbalanced ? 'Every damage bar shares the same dominant type.' : 'The party is not locked to a single damage type.',
        kind: mix.unbalanced ? 'conflict' : 'synergy', tradeoff: !!mix.unbalanced
      });
    }
    const nSyn = synergies.filter(x => x.kind !== 'conflict').length, nCon = synergies.filter(x => x.kind === 'conflict').length;
    return { coverage, gaps, pairs, synergies, summary: { synergies: nSyn, conflicts: nCon }, damageMix: mix };
  }
  // Role tags per skill for the team analysis (does not change generation): roles the skill fits well, plus the
  // obvious tags from its effects.
  function skillRoles(s) {
    // Roles the skill actually performs (Aaron t248u). Condition/hex removal is not a heal;
    // a party-wide protection skill is not automatically Support.
    const out = new Set();
    if (isRealAllyHeal(s)) out.add('healer');
    if (isRealAllyProt(s)) out.add('protector');
    if (isMinionMaking(s) || s.f.has('minion') || s.f.has('corpse_exploit')) out.add('minion');
    if (['interrupt', 'hex_apply', 'energy_denial', 'anti_melee', 'anti_caster', 'enchant_removal', 'knockdown'].some(f => s.f.has(f))) out.add('control');
    if (s.f.has('energy_battery') || s.spirit || s.r.includes('party_buffer') || s.f.has('attribute_boost') || (s.f.has('speed_boost') && !s.f.has('self_only')) || (s.f.has('weapon_spell') && !isRealAllyHeal(s) && !isRealAllyProt(s))) out.add('support');
    if (s.isAttack && s.f.has('damage')) out.add('physical');
    if (!s.isAttack && s.f.has('damage') && !s.f.has('self_only')) out.add('caster');
    return ROLES.filter(r => out.has(r));
  }
  // Shared count used by both the Roles table and any role-like Team analysis row.
  function countRoleSkills(members, role) {
    return members.reduce((a, m) => a + m.bar.filter(s => skillRoles(s).includes(role)).length, 0);
  }
  // Secondary tags use a stricter "this skill genuinely does that job" test than generation
  // floors. Attack skills that only knock down or tag anti-melee are physical pressure, not
  // "Control / hexes". Self-disable flags such as anti_caster on Healing Burst are ignored.
  function isDedicatedControl(s) {
    if (!s) return false;
    // Attacks (even interrupt / knockdown axes and hammers) are physical pressure,
    // not a "Control / hexes" bar. Genuine control is spells, signets, hexes, snares,
    // energy denial, and other non-attack disruption.
    if (s.isAttack) return false;
    const f = s.f, fx = s.effects;
    const has = (k, alt) => !!(f && f.has(k)) || !!(fx && fx.has && fx.has(alt || k));
    if (has('interrupt') || has('hex_apply') || has('energy_denial', 'energy_deny')) return true;
    const sub = ((s.subtype || s.t || '') + ' ' + (s.type || '')).toLowerCase();
    if (sub.includes('hex')) return true;
    return has('knockdown') || has('snare') || has('anti_melee') || has('enchant_removal', 'enchant_remove');
  }
  function alsoRoleSkillOK(role, s) {
    if (!s || !role) return false;
    if (role === 'healer') return isRealAllyHeal(s);
    if (role === 'protector') return isRealAllyProt(s);
    if (role === 'minion') return isMinionMaking(s);
    if (role === 'physical') return !!(s.isAttack && s.f && s.f.has('damage'));
    if (role === 'caster') return !!(!s.isAttack && s.f && (s.f.has('damage') || s.f.has('degen_apply')));
    if (role === 'control') return isDedicatedControl(s);
    if (role === 'support') return fit(s, 'support') >= 1.5;
    return false;
  }
  function alsoRoleCount(bar, role) { return (bar || []).filter(s => alsoRoleSkillOK(role, s)).length; }
  function skillFlagHas(s, k) { return !!(s && s.f && typeof s.f.has === 'function' && s.f.has(k)); }
  function isMonkPrimary(m) { return !!(m && m.primary === 'Monk'); }

  // Team Need skill predicates (spirits / energy). Not shown as tags anywhere.
  function isSpiritSkill(s) {
    if (!s) return false;
    if (s.spirit) return true;
    return s.subtype === 'Binding ritual' || s.subtype === 'Nature ritual' || s.subtype === 'Ebon vanguard ritual';
  }
  // NB-10 fix 6: Energy need means a real party battery, not a self-energy elite or a token shout.
  const WEAK_ENERGY_SKILLS = new Set(['Lyric of Zeal', 'Energizing Finale', 'Energy Boon', 'Glyph of Energy']);
  function isEnergySkill(s) {
    if (!s || !skillFlagHas(s, 'energy_battery') || skillFlagHas(s, 'self_only')) return false;
    if (WEAK_ENERGY_SKILLS.has(s.n)) return false;
    return true;
  }
  // Team Needs (12-11): a cleanse, hex removal or speed skill only counts for the team when it can help a teammate,
  // the same rule the Energy need already used. self_only skills are left out, plus two that only cleanse yourself
  // without that tag (Signet of Malice, and Ebon Dust Aura, which cures you when it ends).
  const SELF_CLEANSE = new Set(['Signet of Malice', 'Ebon Dust Aura']);
  function helpsTeam(s) { return !!(s && s.f && !skillFlagHas(s, 'self_only') && !SELF_CLEANSE.has(s.n)); }
  function isTeamCondRemoval(s) { return !!(s && skillFlagHas(s, 'condition_removal') && helpsTeam(s)); }
  function isTeamHexRemoval(s) { return !!(s && skillFlagHas(s, 'hex_removal') && helpsTeam(s)); }
  // Party speed: the skill must speed up an ally or the party (its text names an ally, allies or the party).
  const ALLY_SPEED_RE = /\b(ally|allies|party|companion)\b/i;
  // 420.69.49 (AMG): the Interrupts need and the Team page count a skill only when using it interrupts a foe by
  // itself. These carry the interrupt flag (it still drives bar scoring) but only interrupt after something else
  // happens first: Overcast (Rust), other signets (Keystone Signet), allies' attack skills (Anthem of Disruption),
  // cold damage (Shivers of Dread, Spinal Shivers), a Burning foe (Teinai's Wind), a foe with a condition
  // (Disrupting Throw), Deep Wound (Agonizing Chop), critical hits (Critical Chop, Disrupting Accuracy), demons of
  // Abaddon only (Lightbringer's Gaze), or a hammer plus your attack skills (Dwarven Battle Stance).
  const INTERRUPT_NEEDS_HELP = new Set(['Rust', 'Keystone Signet', 'Anthem of Disruption', 'Shivers of Dread', 'Spinal Shivers', "Teinai's Wind", 'Disrupting Throw', 'Agonizing Chop', 'Critical Chop', 'Disrupting Accuracy', "Lightbringer's Gaze", 'Dwarven Battle Stance']);
  // 420.69.49 (AMG): a skill that keeps its own user alive: a self heal, a party heal, a heal or protection that can
  // target yourself ("target ally", not "target other ally"), a block, a damage cut, or a skill that negates damage.
  function isSelfSurvival(s) {
    if (!s || !s.f) return false;
    const f = k => skillFlagHas(s, k);
    if (f('heal_self') || f('heal_party') || f('prevent_or_negate')) return true;
    const other = /target other ally|other allies|other party members/i.test(s.d || '');
    if ((f('block') || f('damage_reduction')) && (f('self_only') || f('party_wide') || !other)) return true;
    if ((f('heal_ally') || f('protect_others')) && !other) return true;
    return false;
  }
  function isTrueInterrupt(s) { return !!(s && s.f && skillFlagHas(s, 'interrupt') && !INTERRUPT_NEEDS_HELP.has(s.n)); }
  function isPartySpeed(s) { return !!(s && skillFlagHas(s, 'speed_boost') && !skillFlagHas(s, 'self_only') && ALLY_SPEED_RE.test(s.d || '')); }
  // Damage protection: shields allies (prot spells, party blocks and damage cuts) or blinds / weakens foes.
  function isDamageProtection(s) {
    if (!s || !s.f || skillFlagHas(s, 'self_only')) return false;
    if (skillFlagHas(s, 'protect_others') || skillFlagHas(s, 'anti_melee')) return true;
    if ((skillFlagHas(s, 'damage_reduction') || skillFlagHas(s, 'block')) && skillFlagHas(s, 'party_wide')) return true;
    const g = s.tg && typeof tagGives === 'function' ? tagGives(s) : null;
    return !!(g && (g.has('foe_blind') || g.has('foe_weak')));
  }
  // Team combos: a payoff skill on one member whose setup (a hexed, conditioned or knocked-down foe...) comes from
  // ANOTHER member, like Aftershock on one bar and a knockdown on another. Each payoff counts once per member.
  function teamComboPairs(members) {
    const ms = (members || []).filter(m => m && m.bar);
    const out = [];
    if (ms.length < 2) return out;
    const gives = ms.map(m => { const g = new Set(); for (const q of m.bar) if (q && q.tg) for (const x of tagGives(q)) g.add(x); return g; });
    ms.forEach((mb, bi) => {
      const seen = new Set();
      for (const p of mb.bar) {
        if (!p || !p.tg || !p.tg.needs || seen.has(p.n)) continue;
        for (const st of p.tg.needs) {
          if (!TAG_TEAM_OK.has(st)) continue;
          const ai = gives.findIndex((g, k) => k !== bi && g.has(st));
          if (ai >= 0) { seen.add(p.n); out.push({ payoff: p.n, state: st, from: members.indexOf(ms[ai]), to: members.indexOf(mb) }); break; }
        }
      }
    });
    return out;
  }
  function healingSupportMember(m) {
    return ((m && m.bar) || []).filter(s => s && typeof isRealAllyHeal === 'function' && isRealAllyHeal(s)).length >= 2;
  }
  function healProtCount(m) {
    return ((m && m.bar) || []).filter(s => (typeof isRealAllyHeal === 'function' && isRealAllyHeal(s)) || (typeof isRealAllyProt === 'function' && isRealAllyProt(s))).length;
  }
  function prayersRank(m, attr) {
    const a = ((m && m.attrs) || []).find(x => x[0] === attr);
    return a ? a[1] : 0;
  }
  // NB-10 fix 6: a Healer/Protector must actually play that line. Token tagged elites
  // (Energy Boon, Ward Against Harm, Divert Hexes, Glyph of Energy, Stone Sheath) do not count.
  const TOKEN_BACKLINE_ELITES = new Set(['Energy Boon', 'Ward Against Harm', 'Divert Hexes', 'Glyph of Energy', 'Stone Sheath', 'Mind Blast', "Master of Magic", 'Elemental Attunement']);
  function barElite(m) {
    return ((m && m.bar) || []).find(s => s && s.e) || null;
  }
  function healerEliteOK(m) {
    const el = barElite(m);
    if (!el) return false;
    if (TOKEN_BACKLINE_ELITES.has(el.n)) return false;
    if (el.n === 'Unyielding Aura') return true;
    return el.realAttr === 'Healing Prayers';
  }
  function protEliteOK(m) {
    const el = barElite(m);
    if (!el) return false;
    if (TOKEN_BACKLINE_ELITES.has(el.n)) return false;
    if (el.n === 'Unyielding Aura') return true;
    return el.realAttr === 'Protection Prayers';
  }
  function qualifiesHealer(m) {
    if (!isMonkPrimary(m)) return false;
    const bar = m.bar || [];
    const heals = bar.filter(s => typeof isRealAllyHeal === 'function' && isRealAllyHeal(s)).length;
    const hp = bar.filter(s => s && s.realAttr === 'Healing Prayers').length;
    if (bar.length && hp < 2 && heals < 3) return false;
    if (bar.length && !healerEliteOK(m) && prayersRank(m, 'Healing Prayers') < 10) return false;
    return m.role === 'healer' || (!m.role && (m.identityRole === 'healer' || m.requestedRole === 'healer'));
  }
  function qualifiesProtector(m) {
    if (!isMonkPrimary(m)) return false;
    const bar = m.bar || [];
    const prots = bar.filter(s => typeof isRealAllyProt === 'function' && isRealAllyProt(s)).length;
    const pp = bar.filter(s => s && s.realAttr === 'Protection Prayers').length;
    if (bar.length && pp < 2 && prots < 3) return false;
    if (bar.length && !protEliteOK(m) && prayersRank(m, 'Protection Prayers') < 10) return false;
    return m.role === 'protector' || (!m.role && (m.identityRole === 'protector' || m.requestedRole === 'protector'));
  }
  function barRoleSkippingReserved(bar) {
    const counts = ROLES.filter(r => r !== 'healer' && r !== 'protector').map(r => [r, roleSkillCount(bar, r)]);
    const ok = counts.filter(([r]) => roleFloorOK(bar, r)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    // Utility/support is the leftover tag; prefer any other floor-backed role.
    const nonSupport = ok.filter(([r]) => r !== 'support');
    if (nonSupport.length) return nonSupport[0][0];
    return ok.length ? ok[0][0] : 'support';
  }
  // Retag displayed roles only. Never rewrites requestedRole, professions, locks, or skills.
  function pickNonReservedRole(m) {
    if (m.requestedRole && m.requestedRole !== 'healer' && m.requestedRole !== 'protector' && m.requestedRole !== 'support' && m.requestedRole !== 'utility' && ROLE_FLOOR[m.requestedRole] && roleFloorOK(m.bar || [], m.requestedRole) && !((m.requestedRole === 'healer' || m.requestedRole === 'protector') && !isMonkPrimary(m))) {
      return m.requestedRole;
    }
    if (isMonkPrimary(m)) {
      const hOk = roleFloorOK(m.bar || [], 'healer');
      const pOk = roleFloorOK(m.bar || [], 'protector');
      if (hOk && pOk) return roleSkillCount(m.bar, 'healer') >= roleSkillCount(m.bar, 'protector') ? 'healer' : 'protector';
      if (hOk) return 'healer';
      if (pOk) return 'protector';
      const br = barRole(m.bar || []);
      return br || 'support';
    }
    return barRoleSkippingReserved(m.bar || []);
  }
  function applyReservedRoleTags(members) {
    (members || []).forEach(m => {
      if ((m.role === 'healer' || m.role === 'protector') && !isMonkPrimary(m)) {
        m.role = pickNonReservedRole(m);
      } else if ((m.role === 'support' || m.role === 'utility') && m.requestedRole !== 'support' && m.requestedRole !== 'utility') {
        const alt = pickNonReservedRole(m);
        if (alt && alt !== 'support' && alt !== 'utility') m.role = alt;
      }
    });
  }
  function alsoRolesOf(m) {
    const role = m && m.role, bar = (m && m.bar) || [];
    return ROLES.filter(r => {
      if (r === role) return false;
      if ((r === 'healer' || r === 'protector') && !isMonkPrimary(m)) return false;
      // v30: an also-role needs 2 skills under both counts (Control: dedicated control and the card's role floor).
      return alsoRoleCount(bar, r) >= 2 && roleSkillCount(bar, r) >= 2;
    });
  }


  function roleCoverage(members) {
    members.forEach(m => {
      m.skillRoles = m.bar.map(skillRoles);
      const cnt = {}; for (const r of ROLES) cnt[r] = alsoRoleCount(m.bar, r);
      m.roleProfile = cnt;
      m.alsoRoles = alsoRolesOf(m);
    });
    return ROLES.map(r => ({
      role: r, label: ROLE_LABEL[r],
      main: members.map((m, i) => (m.role === r ? i : -1)).filter(i => i >= 0),
      also: members.map((m, i) => (m.role !== r && m.alsoRoles.includes(r) ? i : -1)).filter(i => i >= 0),
      skills: countRoleSkills(members, r),
    }));
  }
  function teamScore(members) {
    const size = members.length; let s = 0;
    members.forEach((m, i) => { const ts = teamState(members, i); s += evaluateBar(m, m.bar, ts, size).score; });
    const t = coverageAndGaps(members); s -= t.gaps.length * 12; s += Math.min(legacyPairs(members).length, 8) * 2;
    return s;
  }
  function reoptimize(members, allegiance, only) {
    const size = members.length;
    for (let round = 0; round < 2; round++) {
      let improved = false;
      for (let i = 0; i < size; i++) {
        if (only !== undefined && i !== only) continue;
        if (isBuildLocked(members[i])) continue;
        const m = members[i], P = pool(m).filter(s => !s.k || allegiance !== undefined);
        let base = teamScore(members);
        for (let slot = 0; slot < m.bar.length; slot++) {
          if (m.bar[slot].e) continue;
          const rest = m.bar.filter((_, j) => j !== slot), ts = teamState(members, i);
          const orig = m.bar[slot];
          const c = P.filter(s => !s.e && legalAdd(m, rest, s, allegiance) && swapOK(m, m.bar, orig, s)).map(s => ({ s, v: addScore(m, rest, s, ts, size) })).sort((a, b) => b.v - a.v).slice(0, 8);
          for (const { s } of c) {
            if (s === orig) continue;
            m.bar[slot] = s; const v = teamScore(members);
            if (v > base + 0.5 && !chainInfo(m.bar, !!ts.pr.get('hexed')).dead.length && chainInfo(m.bar, true).depth < 3) { base = v; improved = true; break; }
            m.bar[slot] = orig;
          }
        }
      }
      if (!improved) break;
    }
  }

  // settings.minimums.* : at least that many matching skills across the party.
  // Adds them by the swap that costs the least team score, without breaking any per-member rule.
  // 'res' counts in-combat resurrection skills (isHardRes), not morale-boost signets.
  const MIN_SKILL_GATES = [
    { key: 'condRemoval', label: 'Condition removal skills', pred: s => isTeamCondRemoval(s) },
    { key: 'res', label: 'Hard res skills', pred: isHardRes },
    { key: 'hexRemoval', label: 'Hex removal skills', pred: s => isTeamHexRemoval(s) },
    { key: 'interrupts', label: 'Interrupt skills', pred: s => s.f.has('interrupt') },
    { key: 'snares', label: 'Snare skills', pred: s => s.f.has('snare') },
    { key: 'speed', label: 'Party speed skills', pred: s => isPartySpeed(s) },
    { key: 'energy', label: 'Energy support skills', pred: s => isEnergySkill(s) },
    { key: 'enchantmentRemoval', label: 'Enchantment removal skills', pred: s => s.f.has('enchant_removal') },
  ];
  const MIN_SKILLS = MIN_SKILL_GATES.map(g => [g.key, g.key, g.label]);
  function countByPred(members, pred) {
    return members.reduce((a, m) => a + (m.bar || []).filter(pred).length, 0);
  }
  function countSkillMinimums(members, mins) {
    const out = [];
    for (const g of MIN_SKILL_GATES) {
      const need = mins[g.key] | 0; if (need <= 0) continue;
      const have = countByPred(members, g.pred);
      out.push({ key: g.key, label: g.label, need, have, ok: have >= need });
    }
    return out;
  }
  function meetMinimums(members, allegiance, mins, only) {
    const size = members.length, out = [];
    const count = pred => countByPred(members, pred);
    const protectedGates = () => MIN_SKILL_GATES.filter(g => (mins[g.key] | 0) > 0 && count(g.pred) <= (mins[g.key] | 0));
    for (const g of MIN_SKILL_GATES) {
      const need = mins[g.key] | 0; if (need <= 0) continue;
      for (let guard = 0; guard < need + 4 && count(g.pred) < need; guard++) {
        const prot = protectedGates(), base = teamScore(members); let best = null;
        const withoutRes = members.some((m, i) => (only == null || i === only) && !m.bar.some(isHardRes));
        members.forEach((m, i) => {
          if (only != null && i !== only) return;
          if (isBuildLocked(m)) return;
          if (g.key === 'res' && withoutRes && m.bar.some(isHardRes)) return;
          const P = pool(m).filter(s => !s.k || allegiance !== undefined), ts = teamState(members, i), hx = !!ts.pr.get('hexed');
          const slots = m.bar.map((s, j) => j).filter(j => !m.bar[j].e && !prot.some(pg => pg.pred(m.bar[j])))
            .map(j => ({ j, v: addScore(m, m.bar.filter((_, k) => k !== j), m.bar[j], ts, size) })).sort((a, b) => a.v - b.v).slice(0, 4);
          for (const { j } of slots) {
            const rest = m.bar.filter((_, k) => k !== j), orig = m.bar[j];
            const c = P.filter(s => !s.e && g.pred(s) && legalAdd(m, rest, s, allegiance) && swapOK(m, m.bar, orig, s))
              .map(s => ({ s, v: addScore(m, rest, s, ts, size) })).sort((a, b) => b.v - a.v).slice(0, 4);
            for (const { s } of c) {
              const nb = rest.slice(); nb.splice(j, 0, s);
              if (chainInfo(nb, hx).dead.length || chainInfo(nb, true).depth >= 3) continue;
              const keep = m.bar; m.bar = nb; const v = teamScore(members) - base; m.bar = keep;
              if (!best || v > best.v) best = { i, nb, v };
            }
          }
        });
        if (!best) break;
        members[best.i].bar = best.nb;
      }
      out.push({ key: g.key, label: g.label, need, have: count(g.pred), ok: count(g.pred) >= need });
    }
    return out;
  }
  function roleMinimums(members, mins) {
    const out = [];
    for (const [key, role, label] of [['healers', 'healer', 'Healers'], ['protectors', 'protector', 'Protectors']]) {
      const need = mins[key] | 0; if (need <= 0) continue;
      const have = members.filter(m => m.role === role).length;
      out.push({ key, label, need, have, ok: have >= need });
    }
    const mmNeed = mins.minionMasters | 0;
    if (mmNeed > 0) {
      const have = members.filter(isMinionMaster).length;
      out.push({ key: 'minionMasters', label: 'Minion masters', need: mmNeed, have, ok: have >= mmNeed });
    }
    return out;
  }

  // Hard res: if the user asked for a Team Needs Hard Res count, swap hard res skills in until that count is met.
  // A signet res on the bar is replaced first; one hard res per bar before any bar gets a second; while no
  // non-healer carries one, non-healers are preferred. Never touches build-locked members, locked skills, the elite,
  // stances, pet anchors, minion-making or condition-removal skills, and keeps every per-member rule (pets, chains,
  // PvE-only unless Allow PvE-Only Skills is on).
  const HARD_RES_NONHEALER_BONUS = 6;
  const HARD_RES_NONHEALER_MAX_COST = 6;   // team-score points a non-healer res may cost once the minimum is already met
  function ensureHardRes(members, allegiance, only, settings) {
    const size = members.length;
    const needHr = hardResTarget(settings, size);
    if (size < 2 || needHr <= 0) return hardResStatus(members, needHr);
    // best single swap that adds a hard res; who(m) filters candidate members
    const bestSwap = (who, preferNonHealer) => {
      const base = teamScore(members);
      let best = null;
      for (const allowSecond of [false, true]) {
        members.forEach((m, i) => {
          if (only != null && i !== only) return;
          if (isBuildLocked(m) || !m.bar || !m.bar.length || !who(m)) return;
          if (!allowSecond && m.bar.some(isHardRes)) return;
          const P = pool(m).filter(s => (!s.k || allegiance !== undefined) && isHardRes(s) && !s.e);
          if (!P.length) return;
          const ts = teamState(members, i), hx = !!ts.pr.get('hexed');
          const open = j => { const x = m.bar[j]; return !x.e && !isLocked(m, x) && !isHardRes(x) && !isStanceSkill(x) && !x.anchor && !isMinionMaking(x) && !x.f.has('condition_removal'); };
          const idx = m.bar.map((x, j) => j).filter(open);
          const sig = idx.filter(j => isRes(m.bar[j]));
          const weak = idx.filter(j => !isRes(m.bar[j])).map(j => ({ j, v: addScore(m, m.bar.filter((_, k) => k !== j), m.bar[j], ts, size) })).sort((a, b) => a.v - b.v).slice(0, 4).map(x => x.j);
          for (const j of sig.concat(weak)) {
            const rest = m.bar.filter((_, k) => k !== j), orig = m.bar[j];
            const c = P.filter(s => legalAdd(m, rest, s, allegiance) && swapOK(m, m.bar, orig, s))
              .map(s => ({ s, v: addScore(m, rest, s, ts, size) })).sort((a, b) => b.v - a.v).slice(0, 4);
            for (const { s } of c) {
              const nb = rest.slice(); nb.splice(j, 0, s);
              if (chainInfo(nb, hx).dead.length || chainInfo(nb, true).depth >= 3 || !prefOK(m, nb)) continue;
              const keep = m.bar; m.bar = nb; const cost = teamScore(members) - base; m.bar = keep;
              let v = cost;
              if (preferNonHealer && m.role !== 'healer') v += HARD_RES_NONHEALER_BONUS;
              if (isRes(orig)) v += 3;                                   // a signet res becomes a hard res
              if (!best || v > best.v) best = { i, nb, v, cost };
            }
          }
        });
        if (best) break;
      }
      return best;
    };
    const apply = b => { members[b.i].bar = reseatLocks(members[b.i], b.nb); };
    for (let guard = 0; guard < needHr + 4 && hardResCount(members) < needHr; guard++) {
      const nonHealerHas = members.some(m => m.role !== 'healer' && m.bar.some(isHardRes));
      const b = bestSwap(() => true, !nonHealerHas);
      if (!b) break;
      apply(b);
    }
    // Prefer at least one hard res on a non-healer: add one when it is cheap (a signet res slot or a weak filler).
    if (hardResCount(members) >= needHr && !members.some(m => m.role !== 'healer' && m.bar.some(isHardRes))) {
      const b = bestSwap(m => m.role !== 'healer', false);
      if (b && b.cost >= -HARD_RES_NONHEALER_MAX_COST) apply(b);
    }
    return hardResStatus(members, needHr);
  }
  // v420.69-16 (Aaron t242u): every party of 2+ still ends with MIN_HARD_RES hard res when some bars came
  // from a pool. prefer pool bars that already carry one (choosePoolBars); if still short, swap one hard res
  // into a pool bar's weakest non-elite, non-role-floor slot (user locks and user-frozen builds are left
  // alone); if still short, that member falls back to a Random bar so ensureHardRes can finish the job.
  function poolUserLocked(m, s) {
    if (!s) return false;
    for (const n of (m.lockedNames || [])) if (n === s.n || (n && n.n === s.n)) return true;
    return (m._lockSlots || []).some(l => l && l.n === s.n);
  }
  function canCarryHardRes(m, i, allegiance) {
    return pool(m).some(s => isHardRes(s) && !s.e && (!s.v || pveAllowed(m)) && (!s.k || allegiance !== undefined));
  }
  function poolSlotOpenForHardRes(m, j) {
    const x = m.bar[j];
    if (!x || x.e || poolUserLocked(m, x) || isHardRes(x) || isStanceSkill(x) || x.anchor || isMinionMaking(x) || x.f.has('condition_removal')) return false;
    if (ROLE_FLOOR[m.role] && roleFloorOK(m.bar, m.role)) {
      const rest = m.bar.filter((_, k) => k !== j);
      if (!roleFloorOK(rest, m.role)) return false;
    }
    return true;
  }
  function ensurePoolPartyHardRes(members, allegiance, only, settings, R) {
    let status = ensureHardRes(members, allegiance, only, settings);
    if (status.ok || members.length < 2) return status;
    const isPoolHold = m => !!(m && m._poolHold && m._pool && m._pool !== 'random');
    const userFrozen = m => isBuildLocked(m) && !m._poolHold;
    const bestPoolSwap = () => {
      const base = teamScore(members);
      let best = null;
      for (const allowSecond of [false, true]) {
        members.forEach((m, i) => {
          if (userFrozen(m) || !isPoolHold(m) || !m.bar || !m.bar.length) return;
          if (only != null && i !== only) return;
          if (!allowSecond && m.bar.some(isHardRes)) return;
          const P = pool(m).filter(s => (!s.k || allegiance !== undefined) && isHardRes(s) && !s.e && (!s.v || pveAllowed(m)));
          if (!P.length) return;
          const ts = teamState(members, i), hx = !!ts.pr.get('hexed');
          const idx = m.bar.map((_, j) => j).filter(j => poolSlotOpenForHardRes(m, j));
          const weak = idx.map(j => ({ j, v: addScore(m, m.bar.filter((_, k) => k !== j), m.bar[j], ts, members.length) })).sort((a, b) => a.v - b.v).slice(0, 4).map(x => x.j);
          for (const j of weak) {
            const rest = m.bar.filter((_, k) => k !== j), orig = m.bar[j];
            const c = P.filter(s => legalAdd(m, rest, s, allegiance) && prefSwapOK(m, m.bar, orig, s) && petSwapOK(m, m.bar, orig, s) && !poolUserLocked(m, orig))
              .map(s => ({ s, v: addScore(m, rest, s, ts, members.length) })).sort((a, b) => b.v - a.v).slice(0, 4);
            for (const { s } of c) {
              const nb = rest.slice(); nb.splice(j, 0, s);
              if (chainInfo(nb, hx).dead.length || chainInfo(nb, true).depth >= 3 || (m.preferredMainAttr && !prefSwapOK(m, m.bar, orig, s))) continue;
              if (ROLE_FLOOR[m.role] && roleFloorOK(m.bar, m.role) && !roleFloorOK(nb, m.role)) continue;
              const keep = m.bar; m.bar = nb; const cost = teamScore(members) - base; m.bar = keep;
              const v = cost + (m.role !== 'healer' ? HARD_RES_NONHEALER_BONUS : 0);
              if (!best || v > best.v) best = { i, nb, v };
            }
          }
        });
        if (best) break;
      }
      return best;
    };
    const needHr = hardResTarget(settings, members.length);
    for (let guard = 0; guard < needHr + 4 && hardResCount(members) < needHr; guard++) {
      const b = bestPoolSwap();
      if (!b) break;
      members[b.i].bar = reseatLocks(members[b.i], b.nb);
    }
    status = hardResStatus(members, hardResTarget(settings, members.length));
    if (status.ok) return status;
    // If a swap could not be made, try a different pool bar that already carries a hard res (keeps the Pre-made
    // or PvXwiki label) before falling back to a Random bar.
    const usedIds = new Set(members.map(m => m._poolId).filter(Boolean));
    const replaceWithHrPool = i => {
      const m = members[i]; if (userFrozen(m) || !isPoolHold(m) || (m.bar && m.bar.some(isHardRes))) return false;
      const cands = [];
      for (const k of [m._pool, 'premade', 'pvx']) {
        if (!k || k === 'random' || !POOLS) continue;
        // Keep user skill locks; professions may change so a hard-res bar can be used when the current pair cannot carry one.
        const locks = parseLockItems(m.lockedNames || m.locked || []);
        cands.push(...poolEntries(k).filter(e => {
          if (!e.hr || usedIds.has(e.id) || e.id === m._poolId) return false;
          if (e.pve && i !== 0 && !members[i].allowPveOnly) return false;
          if ((e.bar || []).some(isGenExcluded)) return false; // [req 8]
          for (const l of locks) if (!e.bar.some(sk => sk.n === l.n)) return false;
          return true;
        }));
      }
      const uniq = []; const seen = new Set();
      for (const e of cands) if (!seen.has(e.id)) { seen.add(e.id); uniq.push(e); }
      const same = uniq.filter(e => e.primary === m.primary && e.secondary === m.secondary);
      const pick = same[0] || uniq[0]; if (!pick) return false;
      usedIds.delete(m._poolId); usedIds.add(pick.id);
      const neu = poolMemberFrom(pick, { preferred: m.preferredMainAttr, locked: m.lockedNames }, i, settings || {}, m.focus || 'strict');
      neu.name = m.name; members[i] = neu; return true;
    };
    const tryReplace = members.map((_, i) => i).filter(i => {
      if (userFrozen(members[i]) || !isPoolHold(members[i])) return false;
      if (only != null && i !== only) return false;
      return true;
    });
    for (const i of tryReplace) {
      if (hardResCount(members) >= hardResTarget(settings, members.length)) break;
      replaceWithHrPool(i);
    }
    status = hardResStatus(members, hardResTarget(settings, members.length));
    if (status.ok) return status;
    // Fall back: turn a pool-held member into a Random bar (keep professions when they can already carry a
    // hard res; otherwise give a Ritualist / Monk / Paragon secondary if the slot was not profession-locked).
    const fallback = members.map((m, i) => i).filter(i => {
      const m = members[i];
      if (userFrozen(m) || !isPoolHold(m)) return false;
      if (only != null && i !== only) return false;
      return true;
    }).sort((a, b) => {
      const pa = canCarryHardRes(members[a], a, allegiance) ? 0 : 1;
      const pb = canCarryHardRes(members[b], b, allegiance) ? 0 : 1;
      const ha = members[a].bar.some(isHardRes) ? 1 : 0;
      const hb = members[b].bar.some(isHardRes) ? 1 : 0;
      return (ha - hb) || (pa - pb);
    });
    let left = needHr - hardResCount(members);
    for (const i of fallback) {
      if (left <= 0 || hardResCount(members) >= needHr) break;
      const m = members[i];
      if (m.bar && m.bar.some(isHardRes)) continue;
      if (!canCarryHardRes(m, i, allegiance)) {
        const need = RES_PROFS.find(p => p !== m.primary);
        if (!need) continue;
        m.secondary = need;
        m.secMod = (settings && settings.secMod !== false) ? PRIMARY[need] : null;
      }
      if (!canCarryHardRes(m, i, allegiance)) continue;
      delete m._poolEntry; delete m._poolId; delete m._poolAttrs; delete m._poolHold;
      m._pool = 'random'; m.buildLocked = false;
      const lv = validateLocks(m, allegiance);
      m._locks = lv.skills; m._lockSlots = lv.slots;
      generateMember(members, i, R || rng(1), settings || {}, allegiance);
      left--;
    }
    if (hardResCount(members) < hardResTarget(settings, members.length)) ensureHardRes(members, allegiance, only, settings);
    if (hardResCount(members) < needHr) {
      const idxs = members.map((m, i) => i).filter(i => {
        const m = members[i];
        if (isBuildLocked(m) || (m._pool && m._pool !== 'random')) return false;
        if (only != null && i !== only) return false;
        return canCarryHardRes(m, i, allegiance);
      }).sort((a, b) => members[b].bar.filter(isHardRes).length - members[a].bar.filter(isHardRes).length);
      for (const i of idxs) {
        if (hardResCount(members) >= hardResTarget(settings, members.length)) break;
        const m = members[i], saved = m.bar.slice(), had = saved.filter(isHardRes).length;
        const others = hardResCount(members) - had;
        m._needHardRes = Math.min(2, Math.max(0, hardResTarget(settings, members.length) - others));
        generateMember(members, i, R || rng(1), settings || {}, allegiance);
        delete m._needHardRes;
        if (m.role && ROLE_FLOOR[m.role]) repairRole(m, members, i, R || rng(1), allegiance, {});
        if (hardResCount(members) < needHr && (m.bar || []).filter(isHardRes).length <= had) m.bar = saved;
        else if (m.bar) m.bar = reseatLocks(m, m.bar);
      }
    }
    // A single-member re-roll may still be short if that member cannot carry a hard res; allow one
    // swap or Random fallback on another unfrozen pool bar so the party rule is still met.
    if (hardResCount(members) < hardResTarget(settings, members.length) && only != null) {
      return ensurePoolPartyHardRes(members, allegiance, null, settings, R);
    }
    return hardResStatus(members, hardResTarget(settings, members.length));
  }
  function hardResTarget(settings, size) {
    if (size < 2) return 0;
    const tn = (settings && settings.teamNeeds) || {};
    const mins = (settings && settings.minimums) || {};
    return Math.max(0, tn.hardRes | 0, mins.res | 0);
  }
  function hardResStatus(members, need) {
    const have = hardResCount(members);
    if (need == null) need = 0;
    const carriers = [];
    members.forEach((m, i) => (m.bar || []).forEach(s => { if (isHardRes(s)) carriers.push({ member: i, skill: s.n, healer: m.role === 'healer' }); }));
    return { need, have, ok: have >= need, onNonHealer: carriers.some(c => !c.healer), carriers };
  }
  // Why a party cannot reach the hard res minimum: which professions can carry one.
  // How many hard res slots these professions can fill at all: distinct eligible hard res per member, at most 2 per bar.
  function hardResReachable(members) {
    return members.reduce((a, m) => a + Math.min(2, new Set(pool(m).filter(s => isHardRes(s) && (!s.v || pveAllowed(m))).map(s => s.n)).size), 0);
  }
  function hardResHint(members, need) {
    const can = members.some(m => pool(m).some(s => isHardRes(s) && (!s.v || pveAllowed(m))));
    const reach = hardResReachable(members);
    if (can && need > 0 && reach < need) return 'these professions can carry only ' + reach + ' hard res skill' + (reach === 1 ? '' : 's') + ' (Monk, Ritualist or Paragon carry more)';
    return can ? 'no legal swap kept the other rules' : 'no party member has a profession with in-combat resurrection skills (Monk, Ritualist or Paragon carry more)';
  }

  // Re-check the per-member hard rules after the team-level swaps.
  function settle(members, allegiance, only) {
    members.forEach((m, i) => {
      if (only != null && i !== only) return;
      if (isBuildLocked(m)) return;
      const ts = teamState(members, i), P = pool(m).filter(s => !s.k || allegiance !== undefined);
      if (m.preferredMainAttr && !prefOK(m, m.bar)) m.bar = enforcePref(m, m.bar, P, ts, members.length, allegiance);
      if (deadNames(m, m.bar, !!ts.pr.get('hexed')).length) m.bar = repairDead(m, m.bar, P, ts, members.length, allegiance);
      if (m.pets) m.bar = enforcePet(m, m.bar, P, ts, members.length, allegiance);
      m.bar = enforceStances(m, m.bar, P, ts, members.length, allegiance);
      m.bar = applyQualityPasses(m, m.bar, P, ts, members.length, allegiance);
      m.bar = reseatLocks(m, m.bar);
    });
    enforcePartyDamageBalance(members, allegiance, only);
  }
  // ---------- public API ----------
  function heroNames(members, settings) {
    const out = members.map((m, i) => memberLabel(i));
    const warnings = [];
    if (!settings.heroLimits) return { names: out, warnings };
    const used = {}; let razah = false;
    members.forEach((m, i) => {
      if (i === 0) return; const list = HEROES[m.primary]; used[m.primary] = (used[m.primary] || 0);
      if (used[m.primary] < list.length) out[i] = list[used[m.primary]++];
      else if (!razah) { out[i] = 'Razah'; razah = true; }
      else { out[i] = memberLabel(i); warnings.push('No real ' + m.primary + ' hero name left for party member ' + (i + 1) + ' (Razah already used).'); }
    });
    return { names: out, warnings };
  }
  // Informational only since v420.69-12: a party may repeat any primary profession any number of times (Aaron's
  // rule), so generateParty never rejects a party for this. Kept for callers that want to know whether the real
  // hero roster could field the party.
  function checkHeroLimits(members, settings) {
    if (!settings.heroLimits) return [];
    const cnt = {}, errs = [];
    members.slice(1).forEach(m => { cnt[m.primary] = (cnt[m.primary] || 0) + 1; });
    for (const p in cnt) { const lim = HERO_LIMIT_DEFAULT[p] || 3; if (cnt[p] > lim) errs.push(p + ': ' + cnt[p] + ' heroes, limit ' + lim); }
    // Razah is a single hero: only one profession may go past its list of real heroes.
    const over = Object.keys(cnt).filter(p => cnt[p] > HEROES[p].length);
    const needRazah = over.reduce((a, p) => a + cnt[p] - HEROES[p].length, 0);
    if (!errs.length && needRazah > 1) errs.push('only one Razah: ' + over.map(p => p + ' (' + cnt[p] + ' heroes, ' + HEROES[p].length + ' real)').join(' and ') + ' both need him');
    return errs;
  }
  function finalize(m, allegiance, settings) {
    if (isBuildLocked(m) && m.code && m.equip && m.attrs) return;
    delete m._weaponLine;
    m.attrs = poolAttrsKeep(m, m.bar, m._poolAttrs) ? enforceWeaponRank(m, m.bar, m._poolAttrs.map(a => a.slice()), attrWeights(m, m.bar)) : solveAttributes(m, m.bar);
    const order = m.bar.slice().sort((a, b) => (b.e - a.e) || (fit(b, m.role) - fit(a, m.role)));
    const resIdx = order.findIndex(s => s.f.has('resurrection')); if (resIdx >= 0) order.push(order.splice(resIdx, 1)[0]);
    m.bar = reseatLocks(m, order);
    const seenIds = new Set(), uniq = [];
    for (const sk of m.bar) {
      if (!sk) continue;
      const id = sk.k && allegiance === 'K' ? sk.k : sk.g;
      if (seenIds.has(id) || uniq.some(x => x.n === sk.n)) continue;
      seenIds.add(id); uniq.push(sk);
    }
    if (uniq.length !== m.bar.length) {
      m.bar = uniq;
      const P = (typeof pool === 'function') ? pool(m) : [];
      for (let i = 0; i < P.length && m.bar.length < 8; i++) {
        const sk = P[i];
        if (!sk || (sk.e && barHasElite(m)) || (sk.v && !pveAllowed(m))) continue;
        if (m.bar.some(x => x && (x.n === sk.n || (x.g && sk.g && x.g === sk.g)))) continue;
        if (sk.p && sk.p !== 'Common' && sk.p !== m.primary && sk.p !== m.secondary) continue;
        m.bar.push(sk);
      }
    }
    // E3: the pet anchor may swap out a skill the attributes above were solved for (a spear attack's Spear Mastery
    // left behind as unused points), so solve them again when it changes the bar.
    const sig = m.bar.map(s => s && s.n).join('|');
    ensurePetAnchor(m, allegiance);
    if (m.bar.map(s => s && s.n).join('|') !== sig && !isBuildLocked(m)) m.attrs = solveAttributes(m, m.bar);
    repairUnfundedAndElite(m);
    m.codeSkills = m.bar.map(s => ({ id: s.k && allegiance === 'K' ? s.k : s.g, name: s.n, profession: s.p, elite: s.e, pve: s.v }));
    m.code = C.encodeBar(m.primary, m.secondary, m.attrs, m.codeSkills, pveAllowed(m));
    m.equip = equipment(m, m.bar, m.attrs, settings);
    m.primaryAttr = PRIMARY[m.primary]; m.primaryEffect = PRIMARY_EFFECT[m.primaryAttr];
  }
  function generateMember(members, i, R, settings, allegiance) {
    const m = members[i], size = members.length, ts = teamState(members, i);
    const temp = settings.temperature == null ? 0.7 : settings.temperature;
    const ref = buildBar(m, ts, size, 0, R, allegiance), refScore = evaluateBar(m, ref, ts, size).score;
    const floor = Math.max(settings.floorAbs == null ? 25 : settings.floorAbs, refScore * (settings.floorRel == null ? 0.85 : settings.floorRel));
    let best = ref, bestS = refScore, tries = 0;
    for (; tries < 30; tries++) {
      const b = buildBar(m, ts, size, temp, R, allegiance), s = evaluateBar(m, b, ts, size).score;
      if (s >= floor) { best = b; bestS = s; break; }
      if (s > bestS) { best = b; bestS = s; }
    }
    // Keep builds varied: two party members with the same professions (repeats are allowed) should not end up with
    // the very same 8 skills. Re-draw a few times for a different bar that still clears the floor.
    const key = b => b.map(s => s.n).sort().join('|');
    const twin = b => members.some((o, j) => j !== i && o.bar && o.bar.length === 8 && o.primary === m.primary && key(o.bar) === key(b));
    if (twin(best)) {
      for (let k = 0; k < 12; k++) {
        const b = buildBar(m, ts, size, Math.max(temp, 0.7), R, allegiance), s = evaluateBar(m, b, ts, size).score;
        if (!twin(b) && s >= floor * 0.95) { best = b; bestS = s; break; }
      }
    }
    m.bar = best; m.tries = tries + 1; m.floor = Math.round(floor * 10) / 10;
  }
  // ---------- random professions (Aaron, v420.69-12) ----------
  // A slot's primary and/or secondary may be 'Random'. They are drawn here with the party's seeded rng, before
  // anything else, so the rest of the generator only ever sees real professions. Rules kept: the secondary differs
  // from the primary (a random secondary is always a real profession, never None); any number of the same primary is
  // allowed; skills locked on the slot pick the profession they need; a preferred main attribute that the drawn
  // professions cannot use is dropped (the slot falls back to Random main attribute). Party rules: every party of 2+
  // has a healer-capable member (Monk or Ritualist in primary or secondary). If the user asked for Hard Res in Team
  // Needs, enough members whose professions can carry a hard res are preferred so that need can be met. Professions
  // may repeat freely; unused primaries are only a soft preference when drawing Random slots.
  const RANDOM = 'Random';
  const HEAL_PROFS = ['Monk', 'Ritualist'];
  const RES_PROFS = ['Monk', 'Ritualist', 'Paragon'];

  // NB-10 fix 22: a template cannot have secondary equal to primary. Auto-correct to None
  // rather than throwing in encodeBar. Random/Random is a pending draw, not a pair.
  function normalizeSameProfession(x) {
    if (!x) return x;
    const p = x.primary, s = x.secondary;
    if (p && s && p !== RANDOM && s !== RANDOM && p !== 'None' && p === s) {
      return Object.assign({}, x, { secondary: 'None' });
    }
    return x;
  }
  function normalizeSpecPairs(spec) {
    return (spec || []).map(normalizeSameProfession);
  }
  // NB-10 fix 23: match the UI clamp (1–8). Size 0 becomes a single Random slot; 9+ is truncated.
  function clampPartySpec(spec) {
    const out = (spec || []).slice(0, 8);
    if (!out.length) out.push({ primary: RANDOM, secondary: RANDOM, profSource: 'random' });
    return out;
  }
  // NB-10 fix 7: drop leftover or illegal main-attribute picks (wrong profession, or the secondary inherent).
  function preferredIsLegal(primary, secondary, attr) {
    if (!attr) return true;
    const secP = secondary && secondary !== 'None' ? PRIMARY[secondary] : null;
    if (attr === secP) return false;
    const prim = C.PROF_ATTRS[primary] || [];
    const sec = (secondary && secondary !== 'None' && secondary !== 'Random') ? (C.PROF_ATTRS[secondary] || []).slice(1) : [];
    if (primary === 'Random' || !primary) return true;
    return prim.includes(attr) || sec.includes(attr);
  }
  function sanitizeSpecPrefs(spec) {
    return (spec || []).map(x => {
      if (!x || !x.preferred) return x;
      if (preferredIsLegal(x.primary, x.secondary, x.preferred)) return x;
      return Object.assign({}, x, { preferred: null, _prefCleared: x.preferred });
    });
  }
  function collectUserHardReqWarnings(members) {
    const out = [];
    (members || []).forEach((m, i) => {
      const label = typeof memberShort === 'function' ? memberShort(i) : ('Member ' + (i + 1));
      if (m && m._prefCleared) out.push(label + ': main attribute ' + m._prefCleared + ' is not legal for ' + m.primary + '/' + (m.secondary || 'x') + ' and was cleared.');
      if (m && m._userPref && m.preferredMainAttr) {
        const n = (m.bar || []).filter(s => s && s.realAttr === m.preferredMainAttr).length;
        const rank = typeof investedRank === 'function' ? investedRank(m, m.preferredMainAttr) : (((m.attrs || []).find(a => a[0] === m.preferredMainAttr) || [0, 0])[1] | 0);
        if (n < 5) out.push(label + ': asked for main attribute ' + m.preferredMainAttr + ' but only ' + n + ' skill' + (n === 1 ? '' : 's') + ' landed on that line.');
        if (rank < 12) out.push(label + ': asked for main attribute ' + m.preferredMainAttr + ' at rank 12, but it is ' + rank + '.');
        const el = (m.bar || []).find(s => s && s.e);
        if (el && el.realAttr && el.realAttr !== m.preferredMainAttr) out.push(label + ': asked for main attribute ' + m.preferredMainAttr + ' but the elite is ' + el.n + ' (' + (el.realAttr || 'no attribute') + ').');
      }
    });
    return out;
  }

  const isRandomSlot = x => !!x && (x.primary === RANDOM || x.secondary === RANDOM);
  function lockProfessions(x) {
    const out = new Set();
    for (const it of parseLockItems(x.locked || x.lockedNames || [])) {
      const sk = DB.all.find(s => s.n === it.n);
      if (sk && sk.p !== 'Common') out.add(sk.p);
    }
    return [...out];
  }
  // Team-plan profession pools (v420.69-22). Used when a slot is Random so first Generate
  // follows the current team plan instead of a fixed 8-pair preset.
  const ROLE_PAIR_POOL = {
    healer: [['Monk','Ritualist'],['Monk','Mesmer'],['Monk','Necromancer'],['Monk','Elementalist'],['Monk','Ranger']],
    protector: [['Monk','Ritualist'],['Monk','Mesmer'],['Monk','Paragon'],['Monk','Elementalist']],
    minion: [['Necromancer','Ritualist'],['Necromancer','Monk'],['Necromancer','Mesmer']],
    spirits: [['Ritualist','Assassin'],['Ritualist','Monk'],['Ritualist','Necromancer'],['Ritualist','Elementalist']],
    // v420.69.35: each martial primary appears equally often, with natural secondaries.
    physical: [
      ['Warrior','Dervish'],['Warrior','Paragon'],['Warrior','Ranger'],
      ['Assassin','Warrior'],['Assassin','Dervish'],['Assassin','Ranger'],
      ['Dervish','Warrior'],['Dervish','Monk'],['Dervish','Assassin'],
      ['Ranger','Monk'],['Ranger','Paragon'],['Ranger','Warrior'],
      ['Paragon','Warrior'],['Paragon','Ranger'],['Paragon','Monk']
    ],
    // v420.69.35: Elementalist, Mesmer, Necromancer and Ritualist primaries, evenly.
    caster: [
      ['Elementalist','Monk'],['Elementalist','Mesmer'],['Elementalist','Necromancer'],
      ['Mesmer','Elementalist'],['Mesmer','Necromancer'],['Mesmer','Monk'],
      ['Necromancer','Mesmer'],['Necromancer','Elementalist'],['Necromancer','Monk'],
      ['Ritualist','Elementalist'],['Ritualist','Mesmer'],['Ritualist','Monk']
    ],
    control: [['Mesmer','Necromancer'],['Mesmer','Ritualist'],['Mesmer','Monk'],['Necromancer','Mesmer'],['Necromancer','Ritualist'],['Necromancer','Monk'],['Elementalist','Mesmer']],
    conditions: [['Ranger','Necromancer'],['Dervish','Ranger'],['Necromancer','Ranger'],['Mesmer','Ranger'],['Paragon','Ranger']],
    melee: [['Warrior','Paragon'],['Warrior','Elementalist'],['Warrior','Monk'],['Assassin','Dervish'],['Assassin','Warrior'],['Assassin','Monk'],['Dervish','Warrior'],['Dervish','Assassin'],['Dervish','Monk']],
    ranged: [['Ranger','Monk'],['Ranger','Paragon'],['Ranger','Warrior'],['Paragon','Ranger'],['Paragon','Warrior'],['Ranger','Mesmer']]
  };
  // v420.69-26: presets FORCE their identity (professions + core skills) unless the user
  // locked or chose that slot. Counts for Healers/Protectors are exact when set (>0).
  // v32: PvXwiki-vetted hero-team presets. Selecting a bubble forces exact 8-skill
  // bars onto hero slots 2–8 (slot 1 is the player; a 4-man party uses slots 2–4).
  // PvE-only skills are stripped on heroes. Maintained enchantments other than
  // Unyielding Aura are not used (Strength of Honor and Protective Spirit omitted).
  // Soul Twisting Prot and a Minion Bomber are never queued on the same team.
  // NB-14 (420.69.39): varied team presets, generated from audit/preset-variation-data.json by
  // audit/nb14/gen-pv.py. ids: identity bars (bar = default 8 skills, flex = [slot, legal pool on the
  // default pair], res = resurrection skills kept when a res need is on). presets: seats per size (r = required, f = flex,
  // o = open) and the elites the preset may repeat.
  const PV = {"ids":{"panic":{"bar":["Panic","Cry of Frustration","Mistrust","Unnatural Signet","Shatter Hex","Spiritual Pain","Power Drain","Drain Enchantment"],"flex":[[1,["Cry of Frustration","Chaos Storm","Wastrel's Worry","Power Spike"]],[4,["Shatter Hex","Empathy","Backfire","Shatter Delusions"]],[5,["Spiritual Pain","Wastrel's Demise","Cry of Frustration","Power Spike"]],[7,["Drain Enchantment","Leech Signet","Waste Not, Want Not","Flesh of My Flesh"]]],"res":[],"name":"Panic Mesmer"},"eSurge1":{"bar":["Energy Surge","Cry of Frustration","Mistrust","Unnatural Signet","Shatter Hex","Spiritual Pain","Power Drain","Leech Signet"],"flex":[[1,["Cry of Frustration","Empathy","Power Spike","Backfire"]],[4,["Shatter Hex","Empathy","Spiritual Pain","Power Spike"]],[5,["Spiritual Pain","Backfire","Guilt","Wastrel's Demise"]],[7,["Leech Signet","Ether Feast","Drain Enchantment","Hex Eater Signet","Flesh of My Flesh"]]],"res":[],"name":"Energy Surge Mesmer (1)"},"eSurge2":{"bar":["Energy Surge","Cry of Frustration","Mistrust","Unnatural Signet","Shatter Hex","Spiritual Pain","Power Drain","Resurrection Chant"],"flex":[[1,["Cry of Frustration","Empathy","Power Spike","Backfire"]],[4,["Shatter Hex","Empathy","Spiritual Pain","Power Spike"]],[5,["Spiritual Pain","Backfire","Guilt","Wastrel's Demise"]]],"res":[],"name":"Energy Surge Mesmer (Resurrection)"},"inept":{"bar":["Ineptitude","Wandering Eye","Accumulated Pain","Signet of Clumsiness","Arcane Conundrum","Drain Enchantment","Power Drain","Leech Signet"],"flex":[[2,["Accumulated Pain","Frustration","Clumsiness","Calculated Risk","Fragility"]],[5,["Drain Enchantment","Waste Not, Want Not","Ether Feast","Drain Delusions"]],[7,["Leech Signet","Flesh of My Flesh","Hex Eater Signet","Drain Delusions"]]],"res":[],"name":"Ineptitude Mesmer"},"vor":{"bar":["Visions of Regret","Cry of Frustration","Mistrust","Unnatural Signet","Shatter Hex","Power Drain","Leech Signet","Empathy"],"flex":[[2,["Mistrust","Spiritual Pain","Backfire","Power Spike"]],[4,["Shatter Hex","Spiritual Pain","Power Spike","Backfire"]],[6,["Leech Signet","Drain Enchantment","Guilt","Ether Feast"]],[7,["Empathy","Backfire","Spiritual Pain","Flesh of My Flesh"]]],"res":[],"name":"Visions of Regret Mesmer"},"bipResto":{"bar":["Blood is Power","Signet of Lost Souls","Spirit Transfer","Mend Body and Soul","Spirit Light","Protective Was Kaolai","Life","Blood Bond"],"flex":[[2,["Spirit Transfer","Weapon of Shadow","Strip Enchantment","Order of Pain","Mark of Fury"]],[6,["Life","Recovery","Recuperation"]],[7,["Blood Bond","Enfeebling Blood","Well of Blood"]]],"res":[],"name":"Blood is Power Resto"},"stProt":{"bar":["Soul Twisting","Shelter","Union","Displacement","Armor of Unfeeling","Boon of Creation","Power Drain","Earthbind"],"flex":[[5,["Boon of Creation","Earthbind","Binding Chains","Brutal Weapon"]],[6,["Power Drain","Death Pact Signet","Flesh of My Flesh"]],[7,["Earthbind","Brutal Weapon","Dulled Weapon","Binding Chains"]]],"res":[],"name":"Soul Twisting Prot"},"sosResto":{"bar":["Signet of Spirits","Ancestors' Rage","Spirit Siphon","Mend Body and Soul","Spirit Light","Protective Was Kaolai","Life","Splinter Weapon"],"flex":[[4,["Spirit Light","Painful Bond","Bloodsong","Spirit Transfer"]],[5,["Protective Was Kaolai","Recovery","Recuperation","Spirit Light"]],[6,["Life","Recuperation","Bloodsong","Painful Bond"]]],"res":[],"name":"SoS Resto"},"sosBalanced":{"bar":["Signet of Spirits","Bloodsong","Splinter Weapon","Spirit Transfer","Mend Body and Soul","Spirit Light","Spirit Siphon","Death Pact Signet"],"flex":[[1,["Bloodsong","Ancestors' Rage","Painful Bond"]],[3,["Spirit Transfer","Life","Recovery"]],[5,["Spirit Light","Protective Was Kaolai","Recuperation"]]],"res":[],"name":"SoS Balanced"},"sosCore":{"bar":["Signet of Spirits","Splinter Weapon","Ancestors' Rage","Spirit Siphon","Bloodsong","Painful Bond","Mend Body and Soul","Spirit Light"],"flex":[[4,["Bloodsong","Spirit Rift","Lamentation"]],[5,["Painful Bond","Bloodsong","Spirit Rift"]],[6,["Mend Body and Soul","Life","Recuperation"]],[7,["Spirit Light","Protective Was Kaolai","Death Pact Signet"]]],"res":[],"name":"SoS Spirit Spammer"},"sosSplinter":{"bar":["Signet of Spirits","Splinter Weapon","Ancestors' Rage","Bloodsong","Spirit Siphon","Lamentation","\"Fall Back!\"","\"Stand Your Ground!\""],"flex":[[5,["Lamentation","Painful Bond","Spirit Rift"]],[6,["\"Fall Back!\"","\"Make Haste!\"","\"Never Surrender!\"","\"We Shall Return!\""]],[7,["\"Stand Your Ground!\"","\"Brace Yourself!\"","\"Can't Touch This!\"","\"Help Me!\""]]],"res":[],"name":"SoS Splinter (Paragon)"},"discordLife":{"bar":["Discord","Animate Shambling Horror","Weapon of Warding","Mend Body and Soul","Spirit Light","Protective Was Kaolai","Life","Flesh of My Flesh"],"flex":[[1,["Animate Shambling Horror","Animate Bone Minions","Animate Bone Fiend"]],[2,["Weapon of Warding","Signet of Lost Souls","Masochism"]],[6,["Life","Recovery","Recuperation"]],[7,["Flesh of My Flesh","Death Pact Signet"]]],"res":["Flesh of My Flesh","Death Pact Signet"],"name":"Discord Life Resto"},"discordCurses":{"bar":["Discord","Enfeebling Blood","Shadow of Fear","Mend Body and Soul","Spirit Light","Protective Was Kaolai","Recovery","Flesh of My Flesh"],"flex":[[1,["Enfeebling Blood","Enfeeble","Weaken Armor","Poisoned Heart"]],[2,["Shadow of Fear","Faintheartedness","Atrophy","Parasitic Bond"]],[6,["Recovery","Life","Recuperation"]],[7,["Flesh of My Flesh","Death Pact Signet"]]],"res":["Flesh of My Flesh","Death Pact Signet"],"name":"Discord Curses Resto"},"discordBomber":{"bar":["Discord","Animate Bone Minions","Death Nova","Masochism","Putrid Bile","Shield of Absorption","Aegis","Signet of Lost Souls"],"flex":[[3,["Masochism","Signet of Lost Souls","Animate Bone Fiend"]],[5,["Shield of Absorption","Spirit Bond","Guardian","Protective Spirit"]],[6,["Aegis","Shield Guardian","Shielding Hands"]],[7,["Signet of Lost Souls","Putrid Explosion","Animate Bone Fiend","Masochism"]]],"res":[],"name":"Discord Prot/Minion Bomber"},"discordExplosion":{"bar":["Discord","Putrid Bile","Signet of Lost Souls","Masochism","Putrid Explosion","Blood of the Master","\"Stand Your Ground!\"","\"Fall Back!\""],"flex":[[2,["Signet of Lost Souls","Signet of Sorrow","Masochism"]],[5,["Blood of the Master","Rising Bile","Vile Miasma"]],[6,["\"Stand Your Ground!\"","\"Brace Yourself!\"","\"Help Me!\"","\"Never Surrender!\""]],[7,["\"Fall Back!\"","\"Make Haste!\"","\"Can't Touch This!\"","\"We Shall Return!\""]]],"res":[],"name":"Discord Explosion (minionless)"},"uaHeal":{"bar":["Unyielding Aura","Dwayna's Kiss","Signet of Rejuvenation","Divine Healing","Heaven's Delight","Power Drain","Leech Signet","Patient Spirit"],"flex":[[4,["Heaven's Delight","Ethereal Light","Vigorous Spirit","Spotless Soul"]],[7,["Patient Spirit","Ethereal Light","Vigorous Spirit","Dwayna's Sorrow","Spotless Soul"]],[5,["Power Drain","Cure Hex","Deny Hexes","Spotless Soul"]],[6,["Leech Signet","Power Drain","Cure Hex","Spotless Soul"]]],"res":[],"name":"Unyielding Aura Healer"},"smite1":{"bar":["Ray of Judgment","Smiter's Boon","Reversal of Damage","Divine Healing","Smite Condition","Smite Hex","Judge's Insight","Heaven's Delight"],"flex":[[6,["Judge's Insight","\"Stand Your Ground!\"","\"Brace Yourself!\"","\"Fall Back!\""]],[7,["Heaven's Delight","Judge's Insight","\"Never Surrender!\"","Spotless Mind"]]],"res":[],"name":"RoJ Smiter (Judge's Insight)"},"smite2":{"bar":["Ray of Judgment","Smiter's Boon","Reversal of Damage","Heaven's Delight","Smite Condition","Smite Hex","\"Fall Back!\"","\"Never Surrender!\""],"flex":[[3,["Heaven's Delight","Divine Healing","Judge's Insight"]],[6,["\"Fall Back!\"","\"Stand Your Ground!\"","\"Make Haste!\""]],[7,["\"Never Surrender!\"","\"Brace Yourself!\"","\"Help Me!\"","\"Can't Touch This!\""]]],"res":[],"name":"RoJ Smiter (shouts)"},"mystic":{"bar":["Wounding Strike","Twin Moon Sweep","Zealous Renewal","Balthazar's Rage","Heart of Holy Flame","Heart of Fury","Death's Charge","Pious Fury"],"flex":[[5,["Heart of Fury","Eremite's Zeal","Radiant Scythe","Pious Fury"]],[7,["Pious Fury","Radiant Scythe","Eremite's Zeal","Heart of Fury"]]],"res":[],"name":"Wounding Strike Dervish"},"lightningSurge":{"bar":["Lightning Surge","Lightning Strike","Chain Lightning","Shock Arrow","Windborne Speed","Aura of Restoration","Air Attunement","Mystic Regeneration"],"flex":[[4,["Windborne Speed","Gale","Shell Shock","Teinai's Wind"]],[5,["Aura of Restoration","Glyph of Lesser Energy","Glyph of Restoration"]],[6,["Air Attunement","Conjure Lightning","Lightning Orb"]],[7,["Mystic Regeneration","Gale","Teinai's Wind"]]],"res":[],"name":"Lightning Surge Elementalist","identity":"lightning_surge","identityRole":"caster","primary":"Elementalist","secondary":"Dervish","alts":[["Elementalist","Monk"],["Elementalist","Mesmer"]],"mustElite":"Lightning Surge","preferred":"Air Magic"},"gustRanged":{"bar":["Gust","Shock Arrow","Shell Shock","Gale","Windborne Speed","Aura of Restoration","Mystic Regeneration","Lightning Strike"],"flex":[[4,["Windborne Speed","Chain Lightning","Teinai's Wind"]],[5,["Aura of Restoration","Glyph of Lesser Energy","Glyph of Restoration"]],[6,["Mystic Regeneration","Lightning Orb"]],[7,["Lightning Strike","Chain Lightning","Arc Lightning"]]],"res":[],"name":"Gust Elementalist (ranged)","identity":"gust_ranged","identityRole":"caster","primary":"Elementalist","secondary":"Dervish","alts":[["Elementalist","Mesmer"],["Elementalist","Monk"]],"mustElite":"Gust","preferred":"Air Magic"},"gustPoint":{"bar":["Gust","Shell Shock","Shock Arrow","Gale","Spotless Soul","Aura of Restoration","Windborne Speed","Teinai's Wind"],"flex":[[4,["Spotless Soul","Patient Spirit","Ethereal Light"]],[5,["Aura of Restoration","Glyph of Lesser Energy","Glyph of Restoration"]],[6,["Windborne Speed","Chain Lightning","Lightning Strike"]],[7,["Teinai's Wind","Whirlwind","Lightning Orb","Arc Lightning"]]],"res":[],"name":"Gust Elementalist (close range, cleanse)","identity":"gust_point","identityRole":"caster","primary":"Elementalist","secondary":"Monk","alts":[["Elementalist","Dervish"],["Elementalist","Mesmer"]],"mustElite":"Gust","preferred":"Air Magic"},"domMesmer":{"bar":["Energy Surge","Complicate","Power Leak","Mind Wrack","Shatter Enchantment","Cry of Frustration","Power Drain","Leech Signet"],"flex":[[2,["Power Leak","Mind Wrack","Power Spike","Energy Burn"]],[3,["Mind Wrack","Power Spike","Overload","Spiritual Pain"]],[5,["Cry of Frustration","Empathy","Backfire","Unnatural Signet"]],[7,["Leech Signet","Drain Enchantment","Ether Feast","Hex Eater Signet"]]],"res":[],"name":"Domination Mesmer (shutdown)","identity":"dom_mesmer","identityRole":"control","primary":"Mesmer","secondary":"Ritualist","alts":[["Mesmer","Elementalist"],["Mesmer","Monk"]],"mustElite":"Energy Surge","preferred":"Domination Magic"},"scourgeMesmer":{"bar":["Keystone Signet","Scourge Healing","Scourge Enchantment","Mantra of Concentration","Ether Signet","Signet of Recall","Inspired Enchantment","Leech Signet"],"flex":[[3,["Mantra of Concentration","Mantra of Persistence","Hex Eater Signet"]],[5,["Signet of Recall","Hex Eater Signet","Energy Tap"]],[6,["Inspired Enchantment","Auspicious Incantation","Waste Not, Want Not"]],[7,["Leech Signet","Hex Eater Signet","Energy Tap"]]],"res":[],"name":"Scourge Mesmer","identity":"scourge_mesmer","identityRole":"caster","primary":"Mesmer","secondary":"Monk","alts":[],"mustElite":"Keystone Signet","preferred":"Fast Casting"},"degenMesmer":{"bar":["Keystone Signet","Conjure Nightmare","Conjure Phantasm","Mantra of Persistence","Ether Signet","Signet of Recall","Auspicious Incantation","Soothing Images"],"flex":[[3,["Mantra of Persistence","Mantra of Concentration","Hex Eater Signet"]],[5,["Signet of Recall","Hex Eater Signet","Leech Signet"]],[6,["Auspicious Incantation","Inspired Enchantment","Waste Not, Want Not"]],[7,["Soothing Images","Illusion of Haste","Sympathetic Visage"]]],"res":[],"name":"Degeneration Mesmer","identity":"degen_mesmer","identityRole":"caster","primary":"Mesmer","secondary":"Ritualist","alts":[],"mustElite":"Keystone Signet","preferred":"Fast Casting"},"mantraMesmer":{"bar":["Mantra of Recovery","Complicate","Power Drain","Guilt","Backfire","Shatter Enchantment","Drain Enchantment","Death Pact Signet"],"flex":[[3,["Guilt","Diversion","Shame"]],[4,["Backfire","Empathy","Spiritual Pain"]],[6,["Drain Enchantment","Leech Signet","Ether Feast"]]],"res":["Death Pact Signet","Flesh of My Flesh"],"name":"Mantra of Recovery Mesmer","identity":"mantra_mesmer","identityRole":"control","primary":"Mesmer","secondary":"Ritualist","alts":[],"mustElite":"Mantra of Recovery","preferred":"Fast Casting"},"restoreProt":{"bar":["Restore Condition","Shield Guardian","Guardian","Spirit Bond","Draw Conditions","Cure Hex","Dismiss Condition","Healing Signet"],"flex":[[4,["Draw Conditions","Mend Condition","Dismiss Condition","Mending Touch"]],[5,["Cure Hex","Convert Hexes","Reverse Hex","Deny Hexes"]],[6,["Dismiss Condition","Mend Ailment","Extinguish","Mending Touch"]],[7,["Healing Signet","Shielding Hands","Aegis","Protective Spirit"]]],"res":[],"name":"Restore Condition Prot","identity":"restore_prot","identityRole":"protector","primary":"Monk","secondary":"Warrior","alts":[["Monk","Ritualist"],["Monk","Mesmer"]],"mustElite":"Restore Condition","preferred":"Protection Prayers"},"burstHealer":{"bar":["Healing Burst","Patient Spirit","Spirit Bond","Guardian","Shield Guardian","Cure Hex","Draw Conditions","Dwayna's Kiss"],"flex":[[2,["Spirit Bond","Shielding Hands","Aegis","Protective Spirit"]],[5,["Cure Hex","Spotless Soul","Deny Hexes"]],[6,["Draw Conditions","Mend Condition","Spotless Soul"]],[7,["Dwayna's Kiss","Signet of Rejuvenation","Infuse Health","Ethereal Light"]]],"res":[],"name":"Healing Burst Monk","identity":"burst_healer","identityRole":"healer","primary":"Monk","secondary":"Elementalist","alts":[["Monk","Mesmer"],["Monk","Ritualist"]],"mustElite":"Healing Burst","preferred":"Healing Prayers"},"hammerWarrior":{"bar":["Enraged Smash","Hammer Bash","Crushing Blow","Protector's Strike","Auspicious Blow","Flail","Sprint","Healing Signet"],"flex":[[4,["Auspicious Blow","Staggering Blow","Counter Blow","Pulverizing Smash"]],[5,["Flail","Bull's Strike","Power Attack","Body Blow"]],[6,["Sprint","Rush","Endure Pain"]],[7,["Healing Signet","Endure Pain","Dolyak Signet","Signet of Stamina"]]],"res":[],"name":"Hammer Warrior","identity":"hammer_warrior","identityRole":"physical","primary":"Warrior","secondary":"Ritualist","alts":[["Warrior","Monk"],["Warrior","Paragon"]],"mustElite":"Enraged Smash","preferred":"Hammer Mastery"},"aobDervish":{"bar":["Avatar of Balthazar","Harrier's Grasp","Rending Sweep","Wearying Strike","Rending Aura","Heart of Fury","Whirling Charge","Death Pact Signet"],"flex":[[1,["Pious Fury","Eremite's Zeal","Mystic Vigor"]],[4,["Radiant Scythe","Twin Moon Sweep","Crippling Sweep"]],[6,["Pious Assault","Chilling Victory","Zealous Sweep"]],[7,["Death Pact Signet","Flesh of My Flesh"]]],"res":["Death Pact Signet","Flesh of My Flesh"],"name":"Avatar of Balthazar Dervish","identity":"aob_dervish","identityRole":"physical","primary":"Dervish","secondary":"Ritualist","alts":[["Dervish","Warrior"],["Dervish","Monk"]],"mustElite":"Avatar of Balthazar","preferred":"Mysticism"},"aodMesmer":{"bar":["Air of Disenchantment","Fragility","Frustration","Signet of Humility","Wandering Eye","Ethereal Burden","Drain Enchantment","Flesh of My Flesh"],"flex":[[4,["Wandering Eye","Arcane Conundrum","Signet of Clumsiness"]],[5,["Ethereal Burden","Imagined Burden","Clumsiness"]],[6,["Drain Enchantment","Leech Signet","Power Drain"]]],"res":["Flesh of My Flesh"],"name":"Air of Disenchantment Mesmer","identity":"aod_mesmer","identityRole":"control","primary":"Mesmer","secondary":"Ritualist","alts":[],"mustElite":"Air of Disenchantment","preferred":"Illusion Magic"},"keystoneBomber":{"bar":["Keystone Signet","Symbolic Celerity","Animate Bone Minions","Death Nova","Signet of Disruption","Signet of Distraction","Signet of Weariness","Leech Signet"],"flex":[[4,["Signet of Disruption","Unnatural Signet","Signet of Weariness"]],[5,["Signet of Distraction","Signet of Disruption","Unnatural Signet"]],[6,["Signet of Weariness","Blood of the Master","Leech Signet"]],[7,["Leech Signet","Hex Eater Signet","Ether Signet"]]],"res":[],"name":"Keystone Minion Bomber (Mesmer)","identity":"keystone_bomber","identityRole":"minion","primary":"Mesmer","secondary":"Necromancer","alts":[],"mustElite":"Keystone Signet","preferred":"Fast Casting"},"keystoneMesmer":{"bar":["Keystone Signet","Unnatural Signet","Signet of Disruption","Signet of Distraction","Signet of Weariness","Mistrust","Cry of Frustration","Shatter Hex"],"flex":[[4,["Signet of Weariness","Leech Signet","Hex Eater Signet"]],[5,["Mistrust","Empathy","Spiritual Pain"]],[6,["Cry of Frustration","Backfire","Power Spike"]],[7,["Shatter Hex","Spiritual Pain","Diversion"]]],"res":[],"name":"Keystone Signet Mesmer","identity":"keystone_mesmer","identityRole":"control","primary":"Mesmer","secondary":"Ritualist","alts":[["Mesmer","Monk"],["Mesmer","Necromancer"]],"mustElite":"Keystone Signet","preferred":"Fast Casting"},"feveredMesmer":{"bar":["Arcane Conundrum","Signet of Clumsiness","Wandering Eye","Fevered Dreams","Fragility","Accumulated Pain","Mirror of Disenchantment","Flesh of My Flesh"],"flex":[[4,["Fragility","Frustration","Calculated Risk"]],[5,["Accumulated Pain","Frustration","Epidemic"]],[6,["Mirror of Disenchantment","Hex Eater Signet","Leech Signet","Power Drain"]]],"res":["Flesh of My Flesh"],"name":"Fevered Dreams Mesmer","identity":"fevered_mesmer","identityRole":"control","primary":"Mesmer","secondary":"Ritualist","alts":[],"mustElite":"Fevered Dreams","preferred":"Illusion Magic"},"discordCommand":{"bar":["Discord","Putrid Bile","\"Fall Back!\"","\"Stand Your Ground!\"","Rip Enchantment","Masochism","Animate Bone Minions","Enfeebling Blood"],"flex":[[4,["Rip Enchantment","Foul Feast","Withering Aura"]],[5,["Masochism","Signet of Lost Souls","Blood of the Master"]],[6,["Animate Bone Minions","Animate Bone Fiend","Putrid Explosion"]],[7,["Enfeebling Blood","Withering Aura","Foul Feast"]]],"res":[],"name":"Discord Command Necromancer","identity":"discord_command","identityRole":"control","primary":"Necromancer","secondary":"Paragon","alts":[],"mustElite":"Discord","preferred":"Death Magic"},"spawnBomber":{"bar":["Aura of the Lich","Animate Bone Minions","Ancestors' Rage","Splinter Weapon","Spirit's Gift","Boon of Creation","Explosive Growth","Flesh of My Flesh"],"flex":[[4,["Spirit's Gift","Animate Shambling Horror","Bloodsong"]],[5,["Boon of Creation","Lamentation","Spirit Siphon"]],[6,["Explosive Growth","Animate Shambling Horror","Spirit Light"]]],"res":["Flesh of My Flesh"],"name":"Spawning Power Minion Bomber","identity":"spawn_bomber","identityRole":"minion","primary":"Ritualist","secondary":"Necromancer","alts":[],"mustElite":"Aura of the Lich","preferred":"Spawning Power"},"jaggedSupport":{"bar":["Jagged Bones","Death Nova","Putrid Bile","Masochism","Signet of Lost Souls","Shield of Absorption","Aegis","Protective Spirit"],"flex":[[5,["Shield of Absorption","Animate Shambling Horror","Reverse Hex"]],[6,["Aegis","Shielding Hands","Foul Feast"]],[7,["Protective Spirit","Spirit Bond","Guardian"]]],"res":[],"name":"Jagged Bones Support","identity":"jagged_support","identityRole":"minion","primary":"Necromancer","secondary":"Monk","alts":[],"mustElite":"Jagged Bones","preferred":"Death Magic"},"gustRit":{"bar":["Gust","Teinai's Wind","Whirlwind","Lamentation","Splinter Weapon","Ancestors' Rage","Bloodsong","Flesh of My Flesh"],"flex":[[1,["Teinai's Wind","Lightning Javelin","Chain Lightning"]],[2,["Whirlwind","Teinai's Wind","Shock Arrow"]],[6,["Bloodsong","Spirit Siphon","Painful Bond"]]],"res":["Flesh of My Flesh"],"name":"Gust Ritualist (Splinter support)","identity":"gust_rit","identityRole":"support","primary":"Ritualist","secondary":"Elementalist","alts":[],"mustElite":"Gust","preferred":"Channeling Magic"},"psychicMesmer":{"bar":["Psychic Instability","Shatter Hex","Unnatural Signet","Mistrust","Cry of Frustration","Power Drain","Drain Enchantment","Flesh of My Flesh"],"flex":[[4,["Cry of Frustration","Spiritual Pain","Empathy"]],[5,["Power Drain","Leech Signet","Waste Not, Want Not"]],[6,["Drain Enchantment","Leech Signet","Waste Not, Want Not"]]],"res":["Flesh of My Flesh"],"name":"Psychic Instability Mesmer","identity":"psychic_mesmer","identityRole":"control","primary":"Mesmer","secondary":"Ritualist","alts":[],"mustElite":"Psychic Instability","preferred":"Fast Casting"},"shockAxe":{"bar":["Eviscerate","Body Blow","Disrupting Chop","Bull's Strike","Shock","Agonizing Chop","Rush","Healing Signet"],"flex":[[1,["Body Blow","Executioner's Strike","Shield Bash"]],[5,["Agonizing Chop","Executioner's Strike","Shield Bash"]],[6,["Rush","Sprint","Enraging Charge"]],[7,["Healing Signet","Endure Pain","Dolyak Signet"]]],"res":[],"name":"Axe Warrior (Eviscerate)","identity":"shock_axe","identityRole":"physical","primary":"Warrior","secondary":"Elementalist","alts":[["Warrior","Monk"]],"mustElite":"Eviscerate","preferred":"Axe Mastery"},"earthShaker":{"bar":["Earth Shaker","Crushing Blow","Hammer Bash","Bull's Strike","Enraging Charge","Flail","Song of Concentration","Healing Signet"],"flex":[[4,["Enraging Charge","Rush","Sprint"]],[5,["Flail","Staggering Blow","Counter Blow"]],[6,["Song of Concentration","\"Make Haste!\"","\"Fall Back!\""]],[7,["Healing Signet","Endure Pain","Dolyak Signet"]]],"res":[],"name":"Hammer Warrior (Earth Shaker)","identity":"earth_shaker","identityRole":"physical","primary":"Warrior","secondary":"Paragon","alts":[],"mustElite":"Earth Shaker","preferred":"Hammer Mastery"},"bowRanger":{"bar":["Magebane Shot","Distracting Shot","Pin Down","Natural Stride","Apply Poison","Ward Against Foes","Grasping Earth","Troll Unguent"],"flex":[[3,["Natural Stride","Lightning Reflexes","Dodge"]],[4,["Apply Poison","Savage Shot","Concussion Shot"]],[5,["Ward Against Foes","Grasping Earth","Savage Shot"]],[6,["Grasping Earth","Ward Against Foes","Troll Unguent"]],[7,["Troll Unguent","Savage Shot","Dodge"]]],"res":[],"name":"Magebane Ranger","identity":"bow_ranger","identityRole":"physical","primary":"Ranger","secondary":"Elementalist","alts":[],"mustElite":"Magebane Shot","preferred":"Expertise"},"fireNuker":{"bar":["Glyph of Lesser Energy","Fire Attunement","Mind Burn","Glowing Gaze","Immolate","Rodgort's Invocation","\"Make Haste!\"","\"Fall Back!\""],"flex":[[4,["Immolate","Lava Font","Searing Heat"]],[7,["\"Fall Back!\"","\"Stand Your Ground!\"","Searing Heat"]],[0,["Glyph of Lesser Energy","Searing Heat","Lava Font"]]],"res":[],"name":"Fire Elementalist (Mind Burn)","identity":"fire_nuker","identityRole":"caster","primary":"Elementalist","secondary":"Paragon","alts":[],"mustElite":"Mind Burn","preferred":"Fire Magic"}},"presets":{"Balanced Hero Team":{"sizes":{"4":[["r",["vor","eSurge1"]],["r",["stProt"]],["f",["sosBalanced","sosResto","sosCore"]]],"6":[["r",["stProt"]],["r",["bipResto"]],["r",["vor","eSurge1"]],["f",["uaHeal","sosResto"]],["f",["sosResto","sosBalanced","sosCore"]]],"8":[["r",["stProt"]],["r",["bipResto"]],["r",["vor","eSurge1"]],["f",["uaHeal","sosResto"]],["f",["sosResto","sosBalanced","sosCore"]],["o",[]],["o",[]]]},"cores":[]},"Discordway":{"sizes":{"4":[["r",["discordLife"]],["r",["discordCurses"]],["r",["discordBomber","discordExplosion"]]],"6":[["r",["discordCurses"]],["r",["discordBomber","discordExplosion"]],["r",["discordLife"]],["f",["panic","eSurge1","vor","keystoneBomber"]],["f",["inept","vor","panic","feveredMesmer"]]],"8":[["r",["discordCurses"]],["r",["discordBomber","discordExplosion"]],["r",["discordLife"]],["f",["panic","eSurge1","vor","keystoneBomber"]],["f",["inept","vor","panic","feveredMesmer"]],["f",["stProt","sosResto","sosSplinter"]],["f",["uaHeal","bipResto"]]]},"cores":["Discord"]},"Hex Pressure":{"sizes":{"4":[["r",["inept"]],["r",["discordCurses"]],["f",["stProt","vor","sosBalanced","keystoneBomber"]]],"6":[["r",["inept"]],["r",["discordCurses"]],["r",["vor","panic","eSurge1"]],["r",["uaHeal","bipResto"]],["f",["stProt","sosSplinter"]]],"8":[["r",["inept"]],["r",["discordCurses"]],["r",["vor","panic","eSurge1"]],["r",["uaHeal","bipResto"]],["f",["stProt","sosSplinter"]],["f",["bipResto","sosResto","uaHeal"]],["o",[]]]},"cores":["Discord"]},"Physical Frontline":{"sizes":{"4":[["r",["sosSplinter"]],["r",["stProt"]],["f",["bipResto","uaHeal"]]],"6":[["r",["sosSplinter"]],["r",["stProt"]],["r",["uaHeal"]],["f",["bipResto","sosResto"]],["f",["panic","eSurge1","inept"]]],"8":[["r",["sosSplinter"]],["r",["stProt"]],["r",["uaHeal"]],["f",["bipResto","sosResto"]],["f",["panic","eSurge1","inept"]],["f",["inept","vor","panic"]],["o",[]]]},"cores":[]},"Tanky Protection":{"sizes":{"4":[["r",["uaHeal"]],["r",["stProt"]],["f",["bipResto","sosBalanced"]]],"6":[["r",["uaHeal"]],["r",["protRt"]],["r",["stProt"]],["f",["sosResto","sosBalanced"]],["r",["bipResto"]]],"8":[["r",["uaHeal"]],["r",["protRt"]],["r",["stProt"]],["f",["sosResto","sosBalanced"]],["r",["bipResto"]],["f",["inept","panic"]],["f",["vor","eSurge1"]]]},"cores":[]},"Mesmerway":{"sizes":{"4":[["r",["panic","vor"]],["r",["eSurge1","inept"]],["f",["sosBalanced","stProt","eSurge2"]]],"6":[["r",["stProt"]],["r",["bipResto"]],["r",["eSurge1"]],["r",["panic","eSurge2"]],["r",["inept"]]],"8":[["r",["stProt"]],["r",["bipResto"]],["r",["eSurge1"]],["r",["panic","eSurge2"]],["r",["inept"]],["f",["sosResto","vor"]],["f",["uaHeal","eSurge2"]]]},"cores":["Energy Surge"]},"SoS Spirit Rush":{"sizes":{"4":[["r",["sosCore"]],["r",["sosResto"]],["f",["stProt","bipResto"]]],"6":[["r",["sosCore"]],["r",["sosResto"]],["r",["stProt"]],["f",["bipResto","uaHeal"]],["f",["panic","inept","vor"]]],"8":[["r",["sosCore"]],["r",["sosResto"]],["r",["stProt"]],["f",["bipResto","uaHeal"]],["f",["panic","inept","vor"]],["f",["inept","panic","vor"]],["f",["uaHeal","sosBalanced"]]]},"cores":["Signet of Spirits"]},"Smiteway":{"sizes":{"4":[["r",["smite1"]],["r",["stProt"]],["f",["bipResto","sosBalanced"]]],"6":[["r",["smite1"]],["r",["smite2"]],["r",["stProt"]],["r",["bipResto"]],["f",["eSurge1","eSurge2","panic"]]],"8":[["r",["smite1"]],["r",["smite2"]],["r",["stProt"]],["r",["bipResto"]],["f",["eSurge1","eSurge2","panic"]],["f",["inept","vor"]],["f",["sosSplinter","sosBalanced"]]]},"cores":["Ray of Judgment"]},"Dervish Mysticway":{"sizes":{"4":[["r",["mystic"]],["r",["sosSplinter"]],["f",["stProt","bipResto"]]],"6":[["r",["mystic"]],["r",["mystic"]],["r",["sosSplinter"]],["r",["stProt"]],["f",["bipResto","uaHeal"]]],"8":[["r",["mystic"]],["r",["mystic"]],["r",["sosSplinter"]],["r",["stProt"]],["f",["bipResto","uaHeal"]],["f",["panic","inept","vor"]],["f",["inept","panic","vor"]]]},"cores":["Wounding Strike"]},"Monk Heavy Defense":{"sizes":{"4":[["r",["uaHeal"]],["r",["protRt"]],["r",["stProt"]]],"6":[["r",["uaHeal"]],["r",["protRt"]],["r",["stProt"]],["f",["eSurge2","eSurge1"]],["r",["bipResto"]]],"8":[["r",["uaHeal"]],["r",["protRt"]],["r",["stProt"]],["f",["eSurge2","eSurge1"]],["r",["bipResto"]],["f",["panic","inept"]],["o",[]]]},"cores":[]},"Patchwork Hexway":{"sizes":{"4":[["r",["scourgeMesmer"]],["r",["lightningSurge"]],["f",["burstHealer","restoreProt"]]],"6":[["r",["scourgeMesmer"]],["r",["lightningSurge"]],["r",["degenMesmer"]],["r",["restoreProt"]],["f",["burstHealer","uaHeal"]]],"8":[["r",["scourgeMesmer"]],["r",["lightningSurge"]],["r",["degenMesmer"]],["r",["restoreProt"]],["f",["burstHealer","uaHeal"]],["f",["mantraMesmer","domMesmer"]],["f",["lightningSurge","gustRanged"]]]},"cores":["Lightning Surge"],"help":"A layered hex team: a Scourge Mesmer, a Degeneration Mesmer, Lightning Surge Elementalists, a Restore Condition Protection Monk and a Healing Burst Monk. Shutdown hexes soften foes while air damage and protection keep the party up.","needs":{"healers":1,"protectors":0,"hardRes":0,"condRemoval":2,"hexRemoval":1,"damage":{"physical":0,"caster":3,"conditions":0,"spirits":0,"minions":0},"advanced":{"interrupts":2,"snares":0,"speed":0,"energy":1,"enchantmentRemoval":1},"heroAI":true,"favorAoe":true}},"Dual Gust":{"sizes":{"4":[["r",["gustRanged"]],["r",["domMesmer"]],["f",["burstHealer","uaHeal"]]],"6":[["r",["gustRanged"]],["r",["gustPoint"]],["r",["domMesmer"]],["f",["burstHealer","uaHeal"]],["f",["hammerWarrior","mystic"]]],"8":[["r",["gustRanged"]],["r",["gustPoint"]],["r",["domMesmer"]],["f",["burstHealer","uaHeal"]],["f",["hammerWarrior","mystic"]],["f",["aobDervish","hammerWarrior"]],["f",["restoreProt","stProt"]]]},"cores":["Gust"],"help":"A knockdown and shutdown team: two Gust Elementalists, a Domination Mesmer and a pair of high-burst melee heroes, backed by a Monk. Gust and Gale keep foes down while Shell Shock and Shock Arrow keep energy up.","needs":{"healers":1,"protectors":0,"hardRes":0,"condRemoval":1,"hexRemoval":0,"damage":{"physical":2,"caster":3,"conditions":0,"spirits":0,"minions":0},"advanced":{"interrupts":1,"snares":0,"speed":0,"energy":1,"enchantmentRemoval":1},"heroAI":true,"favorAoe":true}},"Dual Mesmer Strike":{"sizes":{"4":[["r",["domMesmer","vor"]],["r",["aobDervish","hammerWarrior"]],["f",["restoreProt","burstHealer"]]],"6":[["r",["aobDervish"]],["r",["hammerWarrior"]],["r",["domMesmer"]],["r",["panic","vor","mantraMesmer"]],["r",["restoreProt"]]],"8":[["r",["aobDervish"]],["r",["hammerWarrior"]],["r",["domMesmer"]],["r",["panic","vor","mantraMesmer"]],["r",["restoreProt"]],["r",["burstHealer"]],["f",["mystic","lightningSurge","bowRanger"]]]},"cores":[],"help":"A melee-led team: Avatar of Balthazar and hammer heroes in front, two Mesmers for shutdown and Energy Surge damage, and a Protection and Healing Burst Monk behind them.","needs":{"healers":1,"protectors":1,"hardRes":0,"condRemoval":2,"hexRemoval":0,"damage":{"physical":3,"caster":2,"conditions":0,"spirits":0,"minions":0},"advanced":{"interrupts":2,"snares":0,"speed":0,"energy":1,"enchantmentRemoval":2},"heroAI":true,"favorAoe":false}},"Disenchant Strike":{"sizes":{"4":[["r",["aodMesmer"]],["r",["hammerWarrior"]],["f",["burstHealer","uaHeal"]]],"6":[["r",["aodMesmer"]],["r",["hammerWarrior"]],["r",["lightningSurge"]],["r",["aobDervish"]],["f",["uaHeal","burstHealer"]]],"8":[["r",["aodMesmer"]],["r",["hammerWarrior"]],["r",["lightningSurge"]],["r",["aobDervish"]],["f",["uaHeal","burstHealer"]],["f",["stProt","restoreProt"]],["f",["bipResto","sosSplinter"]]]},"cores":[],"help":"A pressure team built around Air of Disenchantment: a debuffing Mesmer, a hammer Warrior, a Lightning Surge Elementalist and an Avatar of Balthazar Dervish, supported by healers and protectors.","needs":{"healers":1,"protectors":0,"hardRes":0,"condRemoval":1,"hexRemoval":1,"damage":{"physical":2,"caster":2,"conditions":0,"spirits":0,"minions":0},"advanced":{"interrupts":2,"snares":0,"speed":0,"energy":1,"enchantmentRemoval":2},"heroAI":true,"favorAoe":true}},"Keystone Discordway":{"sizes":{"4":[["r",["keystoneBomber"]],["r",["discordCommand"]],["f",["bipResto","uaHeal"]]],"6":[["r",["keystoneBomber"]],["r",["discordCommand"]],["f",["bipResto","uaHeal"]],["r",["discordCommand"]],["r",["keystoneBomber"]]],"8":[["r",["keystoneBomber"]],["r",["discordCommand"]],["f",["bipResto","uaHeal"]],["r",["discordCommand"]],["r",["keystoneBomber"]],["f",["feveredMesmer","inept","panic"]],["f",["burstHealer","uaHeal","sosResto"]]]},"cores":["Keystone Signet","Discord"],"help":"A Discord and minion team: Discord Necromancers with Command shouts, two signet Mesmers who detonate bone minions, and a Blood is Power healer behind them. Hexes, conditions and armor-ignoring minion blasts do the damage.","needs":{"healers":1,"protectors":0,"hardRes":1,"condRemoval":1,"hexRemoval":0,"damage":{"physical":0,"caster":1,"conditions":2,"spirits":0,"minions":3},"advanced":{"interrupts":1,"snares":0,"speed":2,"energy":1,"enchantmentRemoval":1},"heroAI":true,"favorAoe":true}},"Dual Melee Support":{"sizes":{"4":[["r",["keystoneMesmer"]],["r",["sosSplinter"]],["r",["stProt"]]],"6":[["r",["keystoneMesmer"]],["r",["sosSplinter"]],["r",["stProt"]],["r",["bipResto"]],["r",["keystoneMesmer"]]],"8":[["r",["keystoneMesmer"]],["r",["sosSplinter"]],["r",["stProt"]],["r",["bipResto"]],["r",["keystoneMesmer"]],["f",["sosBalanced","sosResto","uaHeal"]],["o",[]]]},"cores":["Keystone Signet","Signet of Spirits"],"help":"A support team for melee fighters: two signet Mesmers keep foes locked down, a Splinter Weapon Ritualist and a healer boost damage, a Blood is Power healer keeps energy up and a Soul Twisting protector shields the party.","needs":{"healers":2,"protectors":1,"hardRes":0,"condRemoval":1,"hexRemoval":0,"damage":{"physical":2,"caster":1,"conditions":0,"spirits":1,"minions":0},"advanced":{"interrupts":2,"snares":0,"speed":0,"energy":1,"enchantmentRemoval":1},"heroAI":true,"favorAoe":false}},"Gust Smite Support":{"sizes":{"4":[["r",["smite1"]],["r",["gustRit"]],["f",["bipResto","stProt"]]],"6":[["r",["smite1"]],["r",["bipResto"]],["r",["gustRit"]],["r",["stProt"]],["r",["psychicMesmer"]]],"8":[["r",["smite1"]],["r",["bipResto"]],["r",["gustRit"]],["r",["stProt"]],["r",["psychicMesmer"]],["f",["inept","vor"]],["o",[]]]},"cores":[],"help":"A layered support team: a Ray of Judgment Monk, a Gust Ritualist with Splinter Weapon, a Mesmer for shutdown, a Blood is Power healer and a Soul Twisting protector. Smiting and Splinter Weapon add damage while spirits and protection keep the party alive.","needs":{"healers":1,"protectors":1,"hardRes":1,"condRemoval":1,"hexRemoval":0,"damage":{"physical":1,"caster":2,"conditions":0,"spirits":0,"minions":0},"advanced":{"interrupts":1,"snares":0,"speed":0,"energy":1,"enchantmentRemoval":1},"heroAI":true,"favorAoe":false}},"Minion Bombers":{"sizes":{"4":[["r",["spawnBomber"]],["r",["jaggedSupport"]],["f",["bipResto","uaHeal"]]],"6":[["r",["spawnBomber"]],["r",["jaggedSupport"]],["f",["bipResto","uaHeal"]],["r",["jaggedSupport"]],["f",["inept","panic","feveredMesmer"]]],"8":[["r",["spawnBomber"]],["r",["jaggedSupport"]],["f",["bipResto","uaHeal"]],["r",["jaggedSupport"]],["f",["inept","panic","feveredMesmer"]],["f",["uaHeal","sosResto","bipResto"]],["f",["vor","eSurge1","domMesmer"]]]},"cores":["Jagged Bones"],"help":"A minion team: a Spawning Power Ritualist and Jagged Bones Necromancers raise bone minions, enchant them and detonate them for armor-ignoring damage, supported by healers and Mesmer shutdown.","needs":{"healers":1,"protectors":0,"hardRes":1,"condRemoval":1,"hexRemoval":0,"damage":{"physical":0,"caster":1,"conditions":0,"spirits":0,"minions":3},"advanced":{"interrupts":1,"snares":0,"speed":0,"energy":1,"enchantmentRemoval":0},"heroAI":true,"favorAoe":true}},"Frontline Balanced":{"sizes":{"4":[["r",["shockAxe"]],["f",["fireNuker","bowRanger"]],["f",["restoreProt","burstHealer","uaHeal"]]],"6":[["r",["shockAxe"]],["r",["fireNuker"]],["f",["restoreProt","burstHealer","uaHeal"]],["r",["earthShaker"]],["r",["bowRanger"]]],"8":[["r",["shockAxe"]],["r",["fireNuker"]],["f",["restoreProt","burstHealer","uaHeal"]],["r",["earthShaker"]],["r",["bowRanger"]],["r",["domMesmer"]],["f",["sosBalanced","stProt"]]]},"cores":[],"help":"A classic balanced party: an Axe Warrior and a Hammer Warrior up front, a Ranger and a Fire Elementalist for damage and interrupts, a Domination Mesmer for shutdown, and a Monk to heal and protect.","needs":{"healers":1,"protectors":1,"hardRes":0,"condRemoval":1,"hexRemoval":0,"damage":{"physical":3,"caster":2,"conditions":0,"spirits":0,"minions":0},"advanced":{"interrupts":3,"snares":0,"speed":0,"energy":1,"enchantmentRemoval":1},"heroAI":true,"favorAoe":true}}},"order":["Balanced Hero Team","Discordway","Hex Pressure","Physical Frontline","Tanky Protection","Mesmerway","SoS Spirit Rush","Smiteway","Dervish Mysticway","Monk Heavy Defense","Patchwork Hexway","Dual Gust","Dual Mesmer Strike","Disenchant Strike","Keystone Discordway","Dual Melee Support","Gust Smite Support","Minion Bombers","Frontline Balanced"]};
  const I = {
    // Kept as cloneIdent fallback / other-engine identity name matches; not used in queues.
    caster: { identity: 'caster', identityRole: 'caster', primary: 'Elementalist', secondary: 'Mesmer', alts: [['Mesmer','Elementalist']] },
    healer: { identity: 'healer', identityRole: 'healer', primary: 'Monk', secondary: 'Elementalist', alts: [['Monk','Mesmer']] },
    prot: { identity: 'protector', identityRole: 'protector', primary: 'Monk', secondary: 'Mesmer', alts: [['Monk','Elementalist']] },
    // NB-11 fixes 6 and 13: the preset Protection Monk seat (Tanky Protection, Monk Heavy Defense) is Mo/Rt so it does not
    // pair Mo/Me with the Mo/Me Unyielding Aura healer.
    protRt: { identity: 'protector', identityRole: 'protector', primary: 'Monk', secondary: 'Ritualist', preferred: 'Protection Prayers', alts: [['Monk','Paragon']] },
    minion: { identity: 'minion', identityRole: 'minion', primary: 'Necromancer', secondary: 'Ritualist', mustSkills: ['Animate Bone Minions','Animate Bone Fiend','Blood of the Master'], preferred: 'Death Magic', alts: [['Necromancer','Monk']] },
    communing: { identity: 'communing', identityRole: 'support', primary: 'Ritualist', secondary: 'Monk', mustElite: 'Soul Twisting', mustSkills: ['Shelter','Union','Displacement'] },
    channeling: { identity: 'channeling', identityRole: 'support', primary: 'Ritualist', secondary: 'Necromancer', mustElite: 'Signet of Spirits', mustSkills: ['Signet of Spirits','Splinter Weapon',"Ancestors' Rage",'Spirit Siphon'] },

    panic: {
      identity: 'panic', identityRole: 'control', primary: 'Mesmer', secondary: 'Ritualist',
      mustElite: 'Panic', preferred: 'Domination Magic', alts: [['Mesmer','Monk'],['Mesmer','Necromancer']],
      forcedBar: ['Panic','Cry of Frustration','Mistrust','Unnatural Signet','Shatter Hex','Spiritual Pain','Power Drain','Drain Enchantment']
    },
    eSurge1: {
      identity: 'e_surge', identityRole: 'caster', primary: 'Mesmer', secondary: 'Ritualist',
      mustElite: 'Energy Surge', preferred: 'Domination Magic', alts: [['Mesmer','Monk']],
      // NB-11 fix 6: Leech Signet (Inspiration) in place of Flesh of My Flesh at Restoration 0.
      forcedBar: ['Energy Surge','Cry of Frustration','Mistrust','Unnatural Signet','Shatter Hex','Spiritual Pain','Power Drain','Leech Signet']
    },
    eSurge2: {
      identity: 'e_surge_res', identityRole: 'caster', primary: 'Mesmer', secondary: 'Monk',
      mustElite: 'Energy Surge', preferred: 'Domination Magic', alts: [['Mesmer','Ritualist']],
      forcedBar: ['Energy Surge','Cry of Frustration','Mistrust','Unnatural Signet','Shatter Hex','Spiritual Pain','Power Drain','Resurrection Chant']
    },
    inept: {
      identity: 'ineptitude', identityRole: 'control', primary: 'Mesmer', secondary: 'Ritualist',
      mustElite: 'Ineptitude', preferred: 'Illusion Magic', alts: [['Mesmer','Necromancer']],
      // NB-11 fix 6: Leech Signet (Inspiration) in place of Flesh of My Flesh at Restoration 0.
      forcedBar: ['Ineptitude','Wandering Eye','Accumulated Pain','Signet of Clumsiness','Arcane Conundrum','Drain Enchantment','Power Drain','Leech Signet']
    },
    vor: {
      identity: 'vor', identityRole: 'control', primary: 'Mesmer', secondary: 'Ritualist',
      mustElite: 'Visions of Regret', preferred: 'Domination Magic', alts: [['Mesmer','Monk']],
      forcedBar: ['Visions of Regret','Cry of Frustration','Mistrust','Unnatural Signet','Shatter Hex','Power Drain','Leech Signet','Empathy']
    },
    bipResto: {
      identity: 'bip_resto', identityRole: 'support', primary: 'Necromancer', secondary: 'Ritualist',
      mustElite: 'Blood is Power', preferred: 'Blood Magic', alts: [['Necromancer','Monk']],
      forcedBar: ['Blood is Power','Signet of Lost Souls','Spirit Transfer','Mend Body and Soul','Spirit Light','Protective Was Kaolai','Life','Blood Bond']
    },
    stProt: {
      identity: 'st_prot', identityRole: 'support', primary: 'Ritualist', secondary: 'Mesmer',
      mustElite: 'Soul Twisting', preferred: 'Communing', alts: [['Ritualist','Monk']],
      forcedBar: ['Soul Twisting','Shelter','Union','Displacement','Armor of Unfeeling','Boon of Creation','Power Drain','Earthbind']
    },
    sosResto: {
      identity: 'sos_resto', identityRole: 'support', primary: 'Ritualist', secondary: 'Monk',
      mustElite: 'Signet of Spirits', preferred: 'Channeling Magic', alts: [['Ritualist','Necromancer']],
      forcedBar: ['Signet of Spirits',"Ancestors' Rage",'Spirit Siphon','Mend Body and Soul','Spirit Light','Protective Was Kaolai','Life','Splinter Weapon']
    },
    sosBalanced: {
      identity: 'sos_balanced', identityRole: 'support', primary: 'Ritualist', secondary: 'Monk',
      mustElite: 'Signet of Spirits', preferred: 'Channeling Magic', alts: [['Ritualist','Mesmer']],
      forcedBar: ['Signet of Spirits','Bloodsong','Splinter Weapon','Spirit Transfer','Mend Body and Soul','Spirit Light','Spirit Siphon','Death Pact Signet']
    },
    sosCore: {
      identity: 'sos_core', identityRole: 'support', primary: 'Ritualist', secondary: 'Monk',
      mustElite: 'Signet of Spirits', preferred: 'Channeling Magic', alts: [['Ritualist','Necromancer']],
      forcedBar: ['Signet of Spirits','Splinter Weapon',"Ancestors' Rage",'Spirit Siphon','Bloodsong','Painful Bond','Mend Body and Soul','Spirit Light']
    },
    sosSplinter: {
      identity: 'sos_splinter', identityRole: 'support', primary: 'Ritualist', secondary: 'Paragon',
      mustElite: 'Signet of Spirits', preferred: 'Channeling Magic', alts: [['Ritualist','Monk']],
      forcedBar: ['Signet of Spirits','Splinter Weapon',"Ancestors' Rage",'Bloodsong','Spirit Siphon','Lamentation','"Fall Back!"','"Stand Your Ground!"']
    },
    discordLife: {
      identity: 'discord_life', identityRole: 'support', primary: 'Necromancer', secondary: 'Ritualist',
      mustElite: 'Discord', preferred: 'Restoration Magic', alts: [['Necromancer','Monk']],
      forcedBar: ['Discord','Animate Shambling Horror','Weapon of Warding','Mend Body and Soul','Spirit Light','Protective Was Kaolai','Life','Flesh of My Flesh']
    },
    discordCurses: {
      identity: 'discord_curses', identityRole: 'control', primary: 'Necromancer', secondary: 'Ritualist',
      mustElite: 'Discord', preferred: 'Curses', alts: [['Necromancer','Monk']],
      forcedBar: ['Discord','Enfeebling Blood','Shadow of Fear','Mend Body and Soul','Spirit Light','Protective Was Kaolai','Recovery','Flesh of My Flesh']
    },
    // Protective Spirit (maintained enchant) replaced with Signet of Lost Souls.
    discordBomber: {
      identity: 'discord_bomber', identityRole: 'minion', primary: 'Necromancer', secondary: 'Monk',
      mustElite: 'Discord', preferred: 'Death Magic', alts: [['Necromancer','Ritualist']],
      forcedBar: ['Discord','Animate Bone Minions','Death Nova','Masochism','Putrid Bile','Shield of Absorption','Aegis','Signet of Lost Souls']
    },
    // Minionless Discord (no animate skills) so it can share a team with ST Prot.
    discordExplosion: {
      identity: 'discord_explosion', identityRole: 'control', primary: 'Necromancer', secondary: 'Paragon',
      mustElite: 'Discord', preferred: 'Death Magic', alts: [['Necromancer','Ritualist']],
      forcedBar: ['Discord','Putrid Bile','Signet of Lost Souls','Masochism','Putrid Explosion','Blood of the Master','"Stand Your Ground!"','"Fall Back!"']
    },
    uaHeal: {
      identity: 'ua_healer', identityRole: 'healer', primary: 'Monk', secondary: 'Mesmer',
      mustElite: 'Unyielding Aura', preferred: 'Healing Prayers', alts: [['Monk','Elementalist'],['Monk','Ritualist']],
      forcedBar: ['Unyielding Aura',"Dwayna's Kiss",'Signet of Rejuvenation','Divine Healing',"Heaven's Delight",'Power Drain','Leech Signet','Patient Spirit']
    },
    smite1: {
      identity: 'smite_roj', identityRole: 'caster', primary: 'Monk', secondary: 'Paragon',
      mustElite: 'Ray of Judgment', preferred: 'Smiting Prayers', alts: [['Monk','Mesmer']],
      forcedBar: ['Ray of Judgment',"Smiter's Boon",'Reversal of Damage','Divine Healing','Smite Condition','Smite Hex',"Judge's Insight","Heaven's Delight"]
    },
    smite2: {
      identity: 'smite_roj_shout', identityRole: 'caster', primary: 'Monk', secondary: 'Paragon',
      mustElite: 'Ray of Judgment', preferred: 'Smiting Prayers', alts: [['Monk','Mesmer']],
      forcedBar: ['Ray of Judgment',"Smiter's Boon",'Reversal of Damage',"Heaven's Delight",'Smite Condition','Smite Hex','"Fall Back!"','"Never Surrender!"']
    },
    mystic: {
      identity: 'mysticway', identityRole: 'physical', primary: 'Dervish', secondary: 'Assassin',
      mustElite: 'Wounding Strike', preferred: 'Scythe Mastery', alts: [['Dervish','Monk'],['Dervish','Warrior']],
      forcedBar: ['Wounding Strike','Twin Moon Sweep','Zealous Renewal',"Balthazar's Rage",'Heart of Holy Flame','Heart of Fury',"Death's Charge",'Pious Fury']
    }
  };
  function cloneIdent(id) {
    const x = I[id] || I.caster;
    const forced = (x.forcedBar || x.mustSkills || []).slice();
    return {
      identity: x.identity, identityRole: x.identityRole,
      primary: x.primary, secondary: x.secondary,
      alts: (x.alts || []).map(p => p.slice()),
      mustElite: x.mustElite || null,
      mustSkills: forced.length ? forced.slice() : (x.mustSkills || []).slice(),
      forcedBar: (x.forcedBar || []).slice(),
      preferred: x.preferred || null,
      minAttrs: x.minAttrs ? Object.assign({}, x.minAttrs) : null,
      maxAttrs: x.maxAttrs ? Object.assign({}, x.maxAttrs) : null,
      allowPveOnly: false
    };
  }
  function heroSlotCount(size) { return Math.max(0, (size | 0) - 1); }
  function sliceHeroIdents(ids, size) { return ids.slice(0, heroSlotCount(size)).map(cloneIdent); }
  // ---- NB-14: varied presets (required / flex / open seats, core + flex skills per identity bar) ----
  Object.keys(PV.ids).forEach(k => {
    const v = PV.ids[k];
    if (!I[k] && v.identity) {
      I[k] = { identity: v.identity, identityRole: v.identityRole, primary: v.primary, secondary: v.secondary,
        alts: (v.alts || []).map(p => p.slice()), mustElite: v.mustElite, preferred: v.preferred, forcedBar: v.bar.slice() };
    }
    if (I[k]) { I[k].forcedBar = v.bar.slice(); I[k]._pv = k; }
  });
  // Identities that may appear twice in one team (with different flex picks).
  const PV_TWICE = new Set(['mystic', 'lightningSurge', 'keystoneMesmer', 'keystoneBomber', 'discordCommand', 'jaggedSupport']);
  const PV_BOMBERS = new Set(['discordBomber', 'keystoneBomber', 'spawnBomber', 'jaggedSupport']);
  function pvSizeKey(n) { return n <= 4 ? '4' : (n <= 6 ? '6' : '8'); }
  // 12-11 variety: a style's flexible seat ('f') draws from every catalog build of the same kind (same primary and
  // role; any minion bomber for a bomber seat), not only the two or three the style lists. Required seats ('r') keep
  // the builds that define the style. The listed builds stay first, so the preview and default pick are unchanged.
  const pvKind = k => { const x = I[k]; if (!x || !x.identityRole) return null; return x.identityRole === 'minion' ? 'minion' : x.primary + '|' + x.identityRole; };
  let PV_BY_KIND = null;
  function pvWiden(list) {
    if (!PV_BY_KIND) {
      PV_BY_KIND = new Map();
      Object.keys(PV.ids).forEach(k => { const kd = pvKind(k); if (!kd) return; if (!PV_BY_KIND.has(kd)) PV_BY_KIND.set(kd, []); PV_BY_KIND.get(kd).push(k); });
    }
    const out = list.slice();
    list.forEach(k => (PV_BY_KIND.get(pvKind(k)) || []).forEach(j => { if (!out.includes(j)) out.push(j); }));
    return out;
  }
  function pvSeats(preset, size) {
    const P = PV.presets[preset]; if (!P) return null;
    const n = Math.max(1, size | 0);
    return (P.sizes[pvSizeKey(n)] || []).slice(0, heroSlotCount(n)).map(st => (st[0] === 'f' && st[1] && st[1].length) ? [st[0], pvWiden(st[1])] : st);
  }
  // Elites the preset may repeat: its listed cores plus any elite two required single-option seats share
  // (e.g. the Scourge and Degeneration Mesmers both run Keystone Signet in Patchwork Hexway).
  const PV_CORE_CACHE = {};
  function pvCores(preset) {
    if (PV_CORE_CACHE[preset]) return PV_CORE_CACHE[preset];
    const P = PV.presets[preset]; const out = new Set((P && P.cores) || []);
    Object.keys((P && P.sizes) || {}).forEach(n => {
      const cnt = {};
      P.sizes[n].forEach(st => { if (st[0] === 'r' && st[1] && st[1].length === 1) { const el = pvEliteOf(st[1][0]); if (el) cnt[el] = (cnt[el] || 0) + 1; } });
      Object.keys(cnt).forEach(el => { if (cnt[el] > 1) out.add(el); });
    });
    return (PV_CORE_CACHE[preset] = out);
  }
  function pvEliteOf(k) { const x = I[k]; return x ? (x.mustElite || (PV.ids[k] && PV.ids[k].bar[0])) : null; }
  function pvCompOK(preset, keys) {
    const P = PV.presets[preset]; const cores = pvCores(preset);
    const seen = {}, elites = {};
    keys = keys.filter(Boolean);
    for (const k of keys) {
      seen[k] = (seen[k] || 0) + 1;
      if (seen[k] > (PV_TWICE.has(k) ? 2 : 1)) return false;
      const el = pvEliteOf(k);
      if (el) { elites[el] = (elites[el] || 0) + 1; if (elites[el] > 1 && !cores.has(el)) return false; }
    }
    if (seen.stProt && keys.some(k => PV_BOMBERS.has(k))) return false;
    return true;
  }
  const PV_COMP_CACHE = {};
  // Every legal composition (one identity per non-open seat) for a preset and party size.
  function pvCompositions(preset, size) {
    const key = preset + '|' + (size | 0);
    if (PV_COMP_CACHE[key]) return PV_COMP_CACHE[key];
    const seats = pvSeats(preset, size) || [];
    const out = [];
    const rec = (j, acc) => {
      if (out.length >= 20000) return;
      if (j === seats.length) { if (pvCompOK(preset, acc)) out.push(acc.slice()); return; }
      const st = seats[j];
      if (st[0] === 'o' || !st[1] || !st[1].length) { acc.push(null); rec(j + 1, acc); acc.pop(); return; }
      st[1].forEach(o => { acc.push(o); if (pvCompOK(preset, acc.filter(Boolean))) rec(j + 1, acc); acc.pop(); });
    };
    rec(0, []);
    return (PV_COMP_CACHE[key] = out);
  }
  const pvRoleOf = k => (I[k] && I[k].identityRole) || null;
  const pvCount = (comp, pred) => comp.filter(k => k && pred(k)).length;
  function pvIsSpirit(k) { const x = I[k]; return !!(x && (x.identity === 'st_prot' || /sos/i.test(x.identity || '') || x.mustElite === 'Signet of Spirits' || x.mustElite === 'Soul Twisting')); }
  function pvIsBip(k) { const x = I[k]; return !!(x && (/bip/i.test(x.identity || '') || x.mustElite === 'Blood is Power')); }
  // Healer / Protector / Minion counts are exact Team Needs: only compositions that match the preset's own counts are used,
  // so every press meets the needs the checklist shows.
  function pvRoleTargets(preset, size) {
    const base = TEAM_NEED_PRESETS[preset] || {};
    const comps = pvCompositions(preset, size);
    const n = Math.max(1, size | 0);
    const want = (v) => Math.min(v | 0, heroSlotCount(n));
    const tgt = { healers: want(base.healers), protectors: want(base.protectors) };
    const fits = (c, t) => (!t.healers || pvCount(c, k => pvRoleOf(k) === 'healer') === t.healers) && (!t.protectors || pvCount(c, k => pvRoleOf(k) === 'protector') === t.protectors);
    if (!comps.some(c => fits(c, tgt))) {
      const minH = Math.min(...comps.map(c => pvCount(c, k => pvRoleOf(k) === 'healer')));
      const minP = Math.min(...comps.map(c => pvCount(c, k => pvRoleOf(k) === 'protector')));
      const t2 = { healers: tgt.healers ? minH : 0, protectors: tgt.protectors ? minP : 0 };
      if (comps.some(c => fits(c, t2))) { tgt.healers = t2.healers; tgt.protectors = t2.protectors; }
      else { tgt.healers = 0; tgt.protectors = 0; }
    }
    // Variation first: when the exact count would keep half the compositions or fewer, the count is left off (0).
    if (tgt.healers || tgt.protectors) {
      const kept = comps.filter(c => fits(c, tgt)).length;
      if (comps.length > 1 && kept * 2 <= comps.length) { tgt.healers = 0; tgt.protectors = 0; }
    }
    return tgt;
  }
  const PV_VALID_CACHE = {};
  function pvValidComps(preset, size) {
    const vk = preset + '|' + (size | 0);
    if (PV_VALID_CACHE[vk]) return PV_VALID_CACHE[vk];
    return (PV_VALID_CACHE[vk] = pvValidCompsRaw(preset, size));
  }
  function pvValidCompsRaw(preset, size) {
    const t = pvRoleTargets(preset, size);
    const comps = pvCompositions(preset, size);
    const ok = comps.filter(c => (!t.healers || pvCount(c, k => pvRoleOf(k) === 'healer') === t.healers) && (!t.protectors || pvCount(c, k => pvRoleOf(k) === 'protector') === t.protectors));
    return ok.length ? ok : comps;
  }
  function pvCompStats(preset, size) {
    const comps = pvValidComps(preset, size);
    const min = f => comps.length ? Math.min(...comps.map(f)) : 0;
    return {
      bip: comps.length > 0 && comps.every(c => c.some(k => k && pvIsBip(k))),
      spirits: min(c => pvCount(c, pvIsSpirit)),
      physical: min(c => pvCount(c, k => pvRoleOf(k) === 'physical')),
      caster: min(c => pvCount(c, k => pvRoleOf(k) === 'caster')),
      minion: min(c => pvCount(c, k => pvRoleOf(k) === 'minion'))
    };
  }
  // One identity bar: the default bar with each flex slot re-drawn from its pool (legal on the default pair). Skills a
  // requested need depends on (resurrection, hex / condition removal) are never rotated out.
  function pvVaryBar(k, R, tn, avoid) {
    const v = PV.ids[k]; if (!v) return null;
    tn = tn || {};
    const keepRes = (tn.hardRes | 0) > 0 || (tn.forceUA | 0) > 0;
    const keepHex = (tn.hexRemoval | 0) > 0, keepCond = (tn.condRemoval | 0) > 0;
    const sk = n => (DB && DB.all) ? DB.all.find(x => x.n === n) : null;
    const isProtected = n => {
      if (keepRes && (v.res || []).includes(n)) return true;
      const s = sk(n); if (!s || !s.f) return false;
      return (keepHex && s.f.has('hex_removal')) || (keepCond && s.f.has('condition_removal'));
    };
    // A flex pick must use an attribute line the default bar already funds (a Flesh of My Flesh on a Mesmer with
    // Restoration 0 would be a 0-point profession skill); attribute-free skills are always fine.
    const attrOf = n => { const x = sk(n); return x ? (x.realAttr || x.a || '') : ''; };
    const funded = new Set(v.bar.map(attrOf).filter(Boolean));
    const attrOK = (n, pos) => n === v.bar[pos] || !attrOf(n) || v.bar.some((b, j) => j !== pos && attrOf(b) === attrOf(n)) || (!funded.size);
    let best = v.bar.slice();
    for (let attempt = 0; attempt < 8; attempt++) {
      const bar = v.bar.slice();
      v.flex.forEach(([pos, pool]) => {
        if (!pool || pool.length < 2 || isProtected(v.bar[pos])) return;
        const opts = pool.filter(n => (n === v.bar[pos] || !bar.includes(n)) && attrOK(n, pos));
        if (opts.length < 2) return;
        bar[pos] = opts[Math.floor(R() * opts.length)];
      });
      if (new Set(bar).size !== 8) continue;
      if (k === 'vor') { // at most 2 other Mesmer hexes beside Visions of Regret
        const hx = bar.filter(n => { const s = sk(n); return s && s.p === 'Mesmer' && s.n !== 'Visions of Regret' && s.f && s.f.has('hex_apply'); }).length;
        if (hx > 2) continue;
      }
      const sig = bar.join('|');
      if (avoid && avoid.has(sig)) { best = bar; continue; }
      return bar;
    }
    return best;
  }
  // Preset queue for one press. seed == null gives the default composition with default bars (used for the checklist
  // and the setup preview); a seed rotates flex seats and flex skills.
  function pvQueue(preset, size, seed, tn) {
    const comps = pvValidComps(preset, size);
    if (!comps.length) return [];
    const seats = pvSeats(preset, size) || [];
    let comp;
    if (seed == null) {
      const first = seats.map(st => (st[0] === 'o' || !st[1] || !st[1].length) ? null : st[1][0]);
      comp = comps.find(c => c.every((k, j) => k === first[j])) || comps[0];
    } else {
      const R = rng((Number(seed) ^ 0x5f3759df) >>> 0);
      comp = comps[Math.floor(R() * comps.length)];
      const used = new Set();
      return comp.filter(Boolean).map(k => {
        const id = cloneIdent(k);
        const bar = pvVaryBar(k, R, tn, used);
        if (bar) { used.add(bar.join('|')); id.forcedBar = bar.slice(); id.mustSkills = bar.slice(); }
        id._pv = k;
        return id;
      });
    }
    return comp.filter(Boolean).map(k => { const id = cloneIdent(k); id._pv = k; return id; });
  }
  function presetIdentityQueue(preset, size, seed, tn) {
    const n = Math.max(1, size | 0);
    if (PV.presets[preset]) return pvQueue(preset, n, seed, tn); // NB-14: every named preset varies per press
    const small = n <= 4;
    // 8-man Mesmerway / Balanced / Hex Pressure share the current standard hero team.
    // 4-man uses 3 Hero Balanced (Visions of Regret, not Energy Surge, post-2026-06-24).
    // NB-11 fixes 2, 6 and 7: each 8-man preset is its own team, brings a backline seat, and does not repeat an elite
    // it was not built around. Balanced keeps one open slot for the Physical / Caster mix.
    // NB-11 fix 6 follow-up: Balanced, Hex Pressure, Mesmerway, Tanky Protection and Monk Heavy Defense no longer
    // share one queue (4-member Balanced = Hex = Mesmerway; 8-member Tanky = Monk Heavy = Mesmerway before).
    const mesmerBackline = small
      ? ['panic','eSurge1','sosBalanced']
      : ['uaHeal','stProt','sosResto','bipResto','panic','eSurge1','inept'];
    const balanced8 = ['uaHeal','stProt','sosResto','bipResto','vor'];
    const hex8 = ['uaHeal','stProt','bipResto','inept','vor','discordCurses'];
    const q = {
      'Balanced Hero Team': small ? ['vor','stProt','sosBalanced'] : balanced8,
      'Discordway': small
        ? ['discordLife','discordCurses','discordBomber']
        : ['stProt','bipResto','discordCurses','discordExplosion','panic','inept','uaHeal'],
      'Hex Pressure': small ? ['inept','discordCurses','stProt'] : hex8,
      'Physical Frontline': small
        ? ['sosSplinter','stProt','bipResto']
        : ['uaHeal','stProt','sosSplinter','bipResto','panic','inept'],
      'Tanky Protection': small
        ? ['uaHeal','stProt','bipResto']
        : ['uaHeal','protRt','stProt','sosResto','bipResto','inept','vor'],
      'Mesmerway': mesmerBackline,
      'SoS Spirit Rush': small
        ? ['sosCore','sosResto','stProt']
        : ['sosCore','sosResto','stProt','bipResto','panic','inept','uaHeal'],
      'Smiteway': small
        ? ['smite1','stProt','bipResto']
        : ['smite1','smite2','stProt','bipResto','eSurge1','inept','sosSplinter'],
      'Dervish Mysticway': small
        ? ['mystic','sosSplinter','stProt']
        : ['mystic','mystic','sosSplinter','stProt','bipResto','panic','inept'],
      'Monk Heavy Defense': small
        ? ['uaHeal','protRt','stProt']
        : ['uaHeal','protRt','eSurge2','stProt','bipResto','panic'],
      'Custom': []
    }[preset] || [];
    return sliceHeroIdents(q, n);
  }
  const TEAM_NEED_PRESETS = {
    'Balanced Hero Team': {
      help: 'A general hero team. Always: Soul Twisting Prot and a Mesmer (Visions of Regret or Energy Surge). Larger parties add Blood is Power, a healer (Unyielding Aura Monk or SoS Resto) and a Signet of Spirits support, plus two open slots for your damage mix. In a 4-member party the third seat is a Signet of Spirits support. Each Generate draws the flexible seats anew (from every build of the same kind, not only the ones named here), plus the flexible skills and often the secondary inside each build.',
      healers: 0, protectors: 0, hardRes: 0, condRemoval: 1, hexRemoval: 1,
      damage: { physical: 0, caster: 2, conditions: 0, spirits: 2, minions: 0 },
      advanced: { interrupts: 3, snares: 0, speed: 0, energy: 1, enchantmentRemoval: 1 },
      heroAI: true, favorAoe: true
    },
    'Discordway': {
      help: 'Three Discord Necromancers are always in: Life Resto, Curses Resto, and a third Discord bar (minion bomber or minionless Explosion). Larger parties add two Mesmers (Panic, Energy Surge, Visions of Regret, Ineptitude, Fevered Dreams or a Keystone bomber), a Ritualist support and a healer or Blood is Power. Soul Twisting Prot is never paired with a minion bomber. Each Generate draws the flexible seats anew (from every build of the same kind, not only the ones named here), plus the flexible skills and often the secondary inside each build.',
      healers: 0, protectors: 0, hardRes: 0, condRemoval: 2, hexRemoval: 1,
      damage: { physical: 0, caster: 1, conditions: 1, spirits: 0, minions: 0 },
      advanced: { interrupts: 1, snares: 0, speed: 0, energy: 1, enchantmentRemoval: 0 },
      heroAI: true, favorAoe: false
    },
    'Hex Pressure': {
      help: 'Hex and shutdown pressure. Always: an Ineptitude Mesmer and a Curses Discord hexer. Larger parties add a second Mesmer (Visions of Regret, Panic or Energy Surge), an Unyielding Aura Monk or Blood is Power, Soul Twisting Prot or SoS Splinter, another backline bar and one open slot. In a 4-member party the third seat rotates between Soul Twisting Prot, Visions of Regret, a SoS bar and a Keystone bomber. Each Generate draws the flexible seats anew (from every build of the same kind, not only the ones named here), plus the flexible skills and often the secondary inside each build.',
      healers: 0, protectors: 0, hardRes: 0, condRemoval: 1, hexRemoval: 2,
      damage: { physical: 0, caster: 2, conditions: 0, spirits: 2, minions: 0 },
      advanced: { interrupts: 3, snares: 0, speed: 0, energy: 1, enchantmentRemoval: 1 },
      heroAI: true, favorAoe: true
    },
    'Physical Frontline': {
      help: 'A support package for a melee player. Always: SoS Splinter and Soul Twisting Prot. Larger parties add an Unyielding Aura Monk, Blood is Power or SoS Resto, two shutdown Mesmers and one open slot. A 4-member party adds Blood is Power or an Unyielding Aura Monk. Each Generate draws the flexible seats anew (from every build of the same kind, not only the ones named here), plus the flexible skills and often the secondary inside each build.',
      healers: 0, protectors: 0, hardRes: 0, condRemoval: 1, hexRemoval: 0,
      damage: { physical: 0, caster: 1, conditions: 0, spirits: 2, minions: 0 },
      advanced: { interrupts: 2, snares: 0, speed: 0, energy: 1, enchantmentRemoval: 0 },
      heroAI: true, favorAoe: false
    },
    'Tanky Protection': {
      help: 'A sturdy backline. Always: an Unyielding Aura Monk healer and Soul Twisting Prot. Larger parties add one Protection Monk, Blood is Power, a SoS bar and two Mesmers. Never two Protection Monks. Each Generate draws the flexible seats anew (from every build of the same kind, not only the ones named here), plus the flexible skills and often the secondary inside each build.',
      healers: 1, protectors: 0, hardRes: 0, condRemoval: 1, hexRemoval: 1,
      damage: { physical: 0, caster: 1, conditions: 0, spirits: 2, minions: 0 },
      advanced: { interrupts: 1, snares: 0, speed: 0, energy: 1, enchantmentRemoval: 0 },
      heroAI: true, favorAoe: false
    },
    'Mesmerway': {
      help: 'A Mesmer-heavy hero team. Always: Soul Twisting Prot, Blood is Power, Energy Surge, Ineptitude, and Panic or a second Energy Surge (with resurrection). The last seats rotate between SoS Resto, Visions of Regret, an Unyielding Aura Monk and the resurrection Energy Surge. A 4-member party uses two Mesmers and a support bar. Each Generate draws the flexible seats anew (from every build of the same kind, not only the ones named here), plus the flexible skills and often the secondary inside each build.',
      healers: 0, protectors: 0, hardRes: 0, condRemoval: 1, hexRemoval: 1,
      damage: { physical: 0, caster: 2, conditions: 0, spirits: 2, minions: 0 },
      advanced: { interrupts: 3, snares: 0, speed: 0, energy: 1, enchantmentRemoval: 1 },
      heroAI: true, favorAoe: true
    },
    'SoS Spirit Rush': {
      help: 'Channeling spirit pressure. Always: a Signet of Spirits damage bar and SoS Resto. Larger parties add Soul Twisting Prot, Blood is Power or an Unyielding Aura Monk, two Mesmers and another healer or SoS bar. Nature rituals are not used. Each Generate draws the flexible seats anew (from every build of the same kind, not only the ones named here), plus the flexible skills and often the secondary inside each build.',
      healers: 0, protectors: 0, hardRes: 0, condRemoval: 1, hexRemoval: 0,
      damage: { physical: 0, caster: 1, conditions: 0, spirits: 3, minions: 0 },
      advanced: { interrupts: 1, snares: 0, speed: 0, energy: 1, enchantmentRemoval: 0 },
      heroAI: true, favorAoe: true
    },
    'Smiteway': {
      help: 'Ray of Judgment smiting. Always: a Smiter (two in larger parties) and Soul Twisting Prot. Larger parties add Blood is Power, a Mesmer (Energy Surge or Panic), Ineptitude or Visions of Regret, and a SoS bar. Strength of Honor is not used. Each Generate draws the flexible seats anew (from every build of the same kind, not only the ones named here), plus the flexible skills and often the secondary inside each build.',
      healers: 0, protectors: 0, hardRes: 0, condRemoval: 1, hexRemoval: 1,
      damage: { physical: 0, caster: 2, conditions: 0, spirits: 2, minions: 0 },
      advanced: { interrupts: 1, snares: 0, speed: 0, energy: 1, enchantmentRemoval: 0 },
      heroAI: true, favorAoe: true
    },
    'Dervish Mysticway': {
      help: 'Wounding Strike Dervish heroes (two in larger parties, each with different flexible skills) with SoS Splinter and Soul Twisting Prot or Blood is Power. Larger parties add Blood is Power or an Unyielding Aura Monk and two Mesmers. Each Generate draws the flexible seats anew (from every build of the same kind, not only the ones named here), plus the flexible skills and often the secondary inside each build.',
      healers: 0, protectors: 0, hardRes: 0, condRemoval: 1, hexRemoval: 0,
      damage: { physical: 2, caster: 0, conditions: 0, spirits: 2, minions: 0 },
      advanced: { interrupts: 1, snares: 0, speed: 0, energy: 1, enchantmentRemoval: 0 },
      heroAI: true, favorAoe: false
    },
    'Monk Heavy Defense': {
      help: 'A defense-heavy backline. Always: an Unyielding Aura Monk healer, a Protection Monk and Soul Twisting Prot. Larger parties add an Energy Surge Mesmer, Blood is Power, Panic or Ineptitude, and one open slot. Never two Protection Monks. Each Generate draws the flexible seats anew (from every build of the same kind, not only the ones named here), plus the flexible skills and often the secondary inside each build.',
      healers: 1, protectors: 0, hardRes: 0, condRemoval: 2, hexRemoval: 1,
      damage: { physical: 0, caster: 1, conditions: 0, spirits: 2, minions: 0 },
      advanced: { interrupts: 1, snares: 0, speed: 0, energy: 1, enchantmentRemoval: 0 },
      heroAI: true, favorAoe: false
    },
    // NB-14 (420.69.39): nine new team presets (seats and bars in PV above).
    'Patchwork Hexway': {
      help: 'A layered hex team: a Scourge Mesmer, a Degeneration Mesmer, Lightning Surge Elementalists, a Restore Condition Protection Monk and a Healing Burst Monk. Shutdown hexes soften foes while air damage and protection keep the party up. Each Generate draws the flexible seats anew (from every build of the same kind, not only the ones named here), plus the flexible skills and often the secondary inside each build.',
      healers: 1, protectors: 0, hardRes: 0, condRemoval: 2, hexRemoval: 1,
      damage: {physical: 0, caster: 3, conditions: 0, spirits: 0, minions: 0},
      advanced: {interrupts: 2, snares: 0, speed: 0, energy: 1, enchantmentRemoval: 1},
      heroAI: true, favorAoe: true
    },
    'Dual Gust': {
      help: 'A knockdown and shutdown team: two Gust Elementalists, a Domination Mesmer and a pair of high-burst melee heroes, backed by a Monk. Gust and Gale keep foes down while Shell Shock and Shock Arrow keep energy up. Each Generate draws the flexible seats anew (from every build of the same kind, not only the ones named here), plus the flexible skills and often the secondary inside each build.',
      healers: 1, protectors: 0, hardRes: 0, condRemoval: 1, hexRemoval: 0,
      damage: {physical: 2, caster: 3, conditions: 0, spirits: 0, minions: 0},
      advanced: {interrupts: 1, snares: 0, speed: 0, energy: 1, enchantmentRemoval: 1},
      heroAI: true, favorAoe: true
    },
    'Dual Mesmer Strike': {
      help: 'A melee-led team: Avatar of Balthazar and hammer heroes in front, two Mesmers for shutdown and Energy Surge damage, and a Protection and Healing Burst Monk behind them. Each Generate draws the flexible seats anew (from every build of the same kind, not only the ones named here), plus the flexible skills and often the secondary inside each build.',
      healers: 1, protectors: 1, hardRes: 0, condRemoval: 2, hexRemoval: 0,
      damage: {physical: 3, caster: 2, conditions: 0, spirits: 0, minions: 0},
      advanced: {interrupts: 2, snares: 0, speed: 0, energy: 1, enchantmentRemoval: 2},
      heroAI: true, favorAoe: false
    },
    'Disenchant Strike': {
      help: 'A pressure team built around Air of Disenchantment: a debuffing Mesmer, a hammer Warrior, a Lightning Surge Elementalist and an Avatar of Balthazar Dervish, supported by healers and protectors. Each Generate draws the flexible seats anew (from every build of the same kind, not only the ones named here), plus the flexible skills and often the secondary inside each build.',
      healers: 1, protectors: 0, hardRes: 0, condRemoval: 1, hexRemoval: 1,
      damage: {physical: 2, caster: 2, conditions: 0, spirits: 0, minions: 0},
      advanced: {interrupts: 2, snares: 0, speed: 0, energy: 1, enchantmentRemoval: 2},
      heroAI: true, favorAoe: true
    },
    'Keystone Discordway': {
      help: 'A Discord and minion team: Discord Necromancers with Command shouts, two signet Mesmers who detonate bone minions, and a Blood is Power healer behind them. Hexes, conditions and armor-ignoring minion blasts do the damage. Each Generate draws the flexible seats anew (from every build of the same kind, not only the ones named here), plus the flexible skills and often the secondary inside each build.',
      healers: 1, protectors: 0, hardRes: 0, condRemoval: 1, hexRemoval: 0,
      damage: {physical: 0, caster: 1, conditions: 2, spirits: 0, minions: 0},
      advanced: {interrupts: 1, snares: 0, speed: 2, energy: 1, enchantmentRemoval: 1},
      heroAI: true, favorAoe: true
    },
    'Dual Melee Support': {
      help: 'A support team for melee fighters: two signet Mesmers keep foes locked down, a Splinter Weapon Ritualist and a healer boost damage, a Blood is Power healer keeps energy up and a Soul Twisting protector shields the party. Each Generate draws the flexible seats anew (from every build of the same kind, not only the ones named here), plus the flexible skills and often the secondary inside each build.',
      healers: 2, protectors: 1, hardRes: 0, condRemoval: 1, hexRemoval: 0,
      damage: {physical: 2, caster: 1, conditions: 0, spirits: 1, minions: 0},
      advanced: {interrupts: 2, snares: 0, speed: 0, energy: 1, enchantmentRemoval: 1},
      heroAI: true, favorAoe: false
    },
    'Gust Smite Support': {
      help: 'A layered support team: a Ray of Judgment Monk, a Gust Ritualist with Splinter Weapon, a Mesmer for shutdown, a Blood is Power healer and a Soul Twisting protector. Smiting and Splinter Weapon add damage while spirits and protection keep the party alive. Each Generate draws the flexible seats anew (from every build of the same kind, not only the ones named here), plus the flexible skills and often the secondary inside each build.',
      healers: 1, protectors: 1, hardRes: 0, condRemoval: 1, hexRemoval: 0,
      damage: {physical: 1, caster: 2, conditions: 0, spirits: 0, minions: 0},
      advanced: {interrupts: 1, snares: 0, speed: 0, energy: 1, enchantmentRemoval: 1},
      heroAI: true, favorAoe: false
    },
    'Minion Bombers': {
      help: 'A minion team: a Spawning Power Ritualist and Jagged Bones Necromancers raise bone minions, enchant them and detonate them for armor-ignoring damage, supported by healers and Mesmer shutdown. Each Generate draws the flexible seats anew (from every build of the same kind, not only the ones named here), plus the flexible skills and often the secondary inside each build.',
      healers: 1, protectors: 0, hardRes: 0, condRemoval: 1, hexRemoval: 0,
      damage: {physical: 0, caster: 1, conditions: 0, spirits: 0, minions: 0},
      advanced: {interrupts: 1, snares: 0, speed: 0, energy: 1, enchantmentRemoval: 0},
      heroAI: true, favorAoe: true
    },
    'Frontline Balanced': {
      help: 'A classic balanced party: an Axe Warrior and a Hammer Warrior up front, a Ranger and a Fire Elementalist for damage and interrupts, a Domination Mesmer for shutdown, and a Monk to heal and protect. Each Generate draws the flexible seats anew (from every build of the same kind, not only the ones named here), plus the flexible skills and often the secondary inside each build.',
      healers: 1, protectors: 1, hardRes: 0, condRemoval: 1, hexRemoval: 0,
      damage: {physical: 3, caster: 2, conditions: 0, spirits: 0, minions: 0},
      advanced: {interrupts: 3, snares: 0, speed: 0, energy: 1, enchantmentRemoval: 1},
      heroAI: true, favorAoe: true
    }
  };
  const CORE_PRESETS = ['Balanced Hero Team','Discordway','Hex Pressure','Physical Frontline','Tanky Protection','Custom'];
  const MORE_PRESETS = ['Mesmerway','SoS Spirit Rush','Smiteway','Dervish Mysticway','Monk Heavy Defense','Patchwork Hexway','Dual Gust','Dual Mesmer Strike','Disenchant Strike','Keystone Discordway','Dual Melee Support','Gust Smite Support','Minion Bombers','Frontline Balanced'];

  const SPN_CACHE = new Map(); // preset|size -> the scaled needs (static data, so computed once)
  function scaledPresetNeeds(preset, size) {
    const base = TEAM_NEED_PRESETS[preset];
    if (!base) return null;
    const n = Math.max(1, size | 0);
    const spnKey = preset + '|' + n;
    if (SPN_CACHE.has(spnKey)) return JSON.parse(SPN_CACHE.get(spnKey));
    const tn = JSON.parse(JSON.stringify(base));
    const scale = (v, minV) => {
      if (!v) return 0;
      if (n >= 8) return v;
      // Keep at least the identity-critical counts on smaller parties, but do not
      // ask for more members than exist.
      return Math.min(v, Math.max(minV == null ? 0 : minV, Math.round(v * n / 8) || (v ? 1 : 0)));
    };
    const ids = (typeof presetIdentityQueue === 'function' ? presetIdentityQueue(preset, n) : []) || [];
    if (preset === 'Discordway') {
      tn.healers = 0;
      tn.protectors = 0;
      // The 4-man bomber is a Death Magic Discord bar, not a 2-create minion master.
      // Requesting minions: 1 would let forceMinionMasterNeeds rewrite the forced wiki bar.
      tn.damage.minions = 0;
      tn.damage.spirits = ids.some(x => x && (x.identity === 'st_prot' || (x.mustElite === 'Signet of Spirits') || (x.identity || '').indexOf('sos') === 0)) ? 1 : 0;
    }
    else tn.healers = Math.min(tn.healers, n);
    tn.protectors = Math.min(tn.protectors | 0, Math.max(0, n - (tn.healers | 0)));
    tn.damage = tn.damage || {};
    ['physical','caster','conditions','hexes','spirits','minions'].forEach(k => { if (tn.damage[k] != null) tn.damage[k] = Math.min(tn.damage[k] | 0, n); });
    if (n <= 4) {
      if (preset === 'Hex Pressure') { tn.damage.caster = Math.min(tn.damage.caster | 0, 2); }
      if (preset === 'Tanky Protection' && (tn.protectors | 0) > 0) tn.protectors = Math.min(tn.protectors, Math.max(1, n - 1));
    }
    tn.condRemoval = scale(tn.condRemoval, 0);
    tn.hexRemoval = scale(tn.hexRemoval, 0);
    tn.hardRes = scale(tn.hardRes, 0);
    tn.advanced = tn.advanced || {};
    ['meleePhysical', 'rangedPhysical', 'interrupts', 'snares', 'speed', 'energy', 'enchantmentRemoval', 'damageProtection', 'healingSupport', 'teamCombos'].forEach(k => {
      tn.advanced[k] = scale(tn.advanced[k] | 0, 0);
    });
    // NB-10 fix 2: a preset checklist must match what its identity package can actually build.
    const identName = x => String((x && (x.identity || x.mustElite || '')) || '');
    const hasBip = ids.some(x => /bip/i.test(identName(x)) || (x && x.mustElite === 'Blood is Power'));
    if (!hasBip) tn.advanced.energy = 0;
    const spiritN = ids.filter(x => x && (x.identity === 'st_prot' || /sos/i.test(identName(x)) || x.mustElite === 'Signet of Spirits' || x.mustElite === 'Soul Twisting')).length;
    if ((tn.damage.spirits | 0) > spiritN) tn.damage.spirits = spiritN;
    // A preset's Physical / Caster numbers never ask for more damage bars than its own identities provide.
    // Slot 1 is the player, so identity count is hero slots (n-1), not n.
    if (ids.length) {
      ['physical', 'caster'].forEach(r => {
        const have = ids.filter(x => x && x.identityRole === r).length;
        if ((tn.damage[r] | 0) > have) tn.damage[r] = have;
      });
    }
    // NB-14: presets vary per press, so the checklist asks only for what EVERY composition the preset can draw provides
    // (needs-met protection). Healer / Protector exact counts pick the compositions instead (pvRoleTargets).
    if (PV.presets[preset]) {
      const st = pvCompStats(preset, n), tg = pvRoleTargets(preset, n);
      tn.healers = tg.healers; tn.protectors = tg.protectors;
      if (!st.bip) tn.advanced.energy = 0;
      if ((tn.damage.spirits | 0) > st.spirits) tn.damage.spirits = st.spirits;
      if ((tn.damage.physical | 0) > st.physical) tn.damage.physical = st.physical;
      if ((tn.damage.caster | 0) > st.caster) tn.damage.caster = st.caster;
      if ((tn.damage.minions | 0) > st.minion) tn.damage.minions = st.minion;
      if (n <= 4) tn.damage.conditions = 0; // a 3-hero draw cannot promise a condition bar on every press
      // Hex / condition removal: identity bars keep their removal skills when the need is on, so the minimum over
      // every composition is what each press can promise.
      if (DB && DB.all) {
        // 12-11 speed: each identity's removal flags are looked up once (pvHasFlag), and each minimum is computed once.
        // The wider style seats give up to a few thousand compositions, and a lookup per skill per composition froze
        // the app for seconds on a phone when a style was tapped.
        const comps = pvValidComps(preset, n);
        const minFlag = flag => { let m = Infinity; for (const c of comps) { let k = 0; for (const id of c) if (id && pvHasFlag(id, flag)) k++; if (k < m) m = k; } return comps.length ? m : 0; };
        const openSeats = (pvSeats(preset, n) || []).filter(st => st[0] === 'o').length;
        const hexMin = minFlag('hex_removal') + openSeats, condMin = minFlag('condition_removal') + openSeats;
        if ((tn.hexRemoval | 0) > hexMin) tn.hexRemoval = hexMin;
        if ((tn.condRemoval | 0) > condMin) tn.condRemoval = condMin;
      }
    }
    if (DB && DB.all) SPN_CACHE.set(spnKey, JSON.stringify(tn));
    return tn;
  }
  const PV_FLAG_CACHE = new Map();
  function pvHasFlag(k, flag) {
    const key = k + '|' + flag;
    let v = PV_FLAG_CACHE.get(key);
    if (v === undefined) {
      const FLAG_PRED = { hex_removal: isTeamHexRemoval, condition_removal: isTeamCondRemoval };
      const id = PV.ids[k];
      v = !!(id && id.bar.some(nm => { const x = DB.all.find(q => q.n === nm); return x && x.f && (FLAG_PRED[flag] ? FLAG_PRED[flag](x) : x.f.has(flag)); }));
      PV_FLAG_CACHE.set(key, v);
    }
    return v;
  }
  function planRolesForSize(size, settings, spec, R) {
    const preset = (settings && settings.teamNeeds && settings.teamNeeds.preset) || 'Custom';
    const n = Math.max(1, size | 0);
    const out = Array(n).fill(null); // v30: unassigned slots get the varied mix at the end, not a default 'caster'
    // Honor identities / user roles already stamped on the spec so the queue is
    // not laid down in slot order (Discordway puts its MM on a hero, not member 1).
    if (spec && spec.length) {
      spec.forEach((x, i) => {
        if (i >= n || !x) return;
        const role = x.identityRole || (x.requestedRole && x.requestedRole !== 'any' ? x.requestedRole : null);
        if (role) out[i] = role;
      });
    } else {
      const ids = presetIdentityQueue(preset, n);
      ids.forEach((x, i) => { if (i < n) out[i] = x.identityRole || x.identity || null; });
    }
    // If the user set an exact healer/protector count, do not plan more of that role
    // than they asked for (old sequences packed a second hidden healer).
    const tn = (settings && settings.teamNeeds) || {};
    const cap = (role, need) => {
      if ((need | 0) <= 0) return; // unset: leave the plan (Custom has none)
      let have = 0;
      for (let i = 0; i < out.length; i++) {
        if (out[i] === role) {
          have++;
          if (have > need) out[i] = (role === 'caster' || role === 'physical') ? 'control' : null;
        }
      }
    };
    cap('healer', tn.healers);
    cap('protector', tn.protectors);
    // Custom (and any short plan) must actually reserve the exact number of
    // healer/protector slots the user asked for. cap() only removes extras.
    // v30: slots stamped by the spec (user / preset identity) or reserved by an earlier ensure() are never
    // overwritten by a later one (Physical used to overwrite the minion master slot).
    const fixed = out.map((r, i) => !!(spec && spec[i] && (spec[i].identityRole || (spec[i].requestedRole && spec[i].requestedRole !== 'any'))));
    const ensure = (role, need) => {
      if ((need | 0) <= 0) return;
      let have = 0;
      for (let i = 0; i < out.length; i++) if (out[i] === role) { have++; fixed[i] = true; }
      for (let i = out.length - 1; i >= 0 && have < need; i--) {
        if (fixed[i] || out[i] === role || out[i] === 'healer' || out[i] === 'protector') continue;
        out[i] = role; fixed[i] = true; have++;
      }
    };
    ensure('healer', tn.healers);
    ensure('protector', tn.protectors);
    const mmNeed = Math.max((tn.damage && tn.damage.minions) | 0, ((settings && settings.minimums && settings.minimums.minionMasters) | 0));
    cap('minion', mmNeed);
    ensure('minion', mmNeed);
    // v30: Physical / Caster are minimums. Reserve that many slots; the rest get a varied mix instead of all
    // casters (Ele/Me/N only) or Utility filler.
    if (DAMAGE_ROLE_COUNTS_EXACT) { cap('physical', (tn.damage && tn.damage.physical) | 0); cap('caster', (tn.damage && tn.damage.caster) | 0); }
    ensure('physical', (tn.damage && tn.damage.physical) | 0);
    ensure('caster', (tn.damage && tn.damage.caster) | 0);
    const asked = r => ((tn.damage && tn.damage[r]) | 0) > 0;
    // NB-11 fix 5: an exact Healer / Protector count is the whole backline for that role, so the filler mix never
    // plans one more (that extra Monk took Unyielding Aura and pushed the count over, e.g. Protectors 3 of 2).
    const mix = ['physical', 'caster', 'control', 'healer', 'spirits', 'caster', 'conditions', 'protector']
      .filter(r => !(DAMAGE_ROLE_COUNTS_EXACT && (r === 'physical' || r === 'caster') && asked(r)))
      .filter(r => !(r === 'healer' && (tn.healers | 0) > 0) && !(r === 'protector' && (tn.protectors | 0) > 0));
    // v420.69.42: with an RNG (Generate), the filler mix is varied and shuffled so parties don't all share the same
    // role skeleton in the same slots (it was always physical, caster, control, healer, spirits, caster, conditions,
    // protector). One healer-capable profession is still guaranteed by resolveRandomProfessions.
    if (R && mix.length > 1) {
      // martial professions are half of the ten, so a varied party plans two physical slots, not one
      { const j = mix.lastIndexOf('caster'); if (j > 0 && mix.indexOf('caster') !== j) mix[j] = 'physical'; }
      const alt = ['physical', 'physical', 'caster', 'control', 'conditions', 'spirits', 'minion'];
      for (let j = 0; j < mix.length; j++) {
        if (mix[j] === 'protector' && R() < 0.5) mix[j] = alt[Math.floor(R() * alt.length) % alt.length];
        else if (mix[j] !== 'healer' && R() < 0.35) mix[j] = alt[Math.floor(R() * alt.length) % alt.length];
      }
      for (let j = mix.length - 1; j > 0; j--) { const r = Math.floor(R() * (j + 1)) % (j + 1); const t = mix[j]; mix[j] = mix[r]; mix[r] = t; }
    }
    let k = 0;
    for (let i = 0; i < out.length; i++) {
      if (!fixed[i] && !out[i]) out[i] = mix.length ? mix[k++ % mix.length] : 'control';
    }
    return out;
  }
  function slotProfChosen(x) {
    if (!x) return false;
    if (x.buildLocked || x.profLocked) return x.primary && x.primary !== 'Random';
    return x.profSource === 'user' && x.primary && x.primary !== 'Random';
  }
  function slotAcceptsIdent(x, ident) {
    if (!x || !ident) return false;
    if (x.buildLocked) return false;
    // NB-11 fix 6: a slot with a user-picked main attribute only takes an identity built on that same attribute.
    const userAttr = (x.prefSource === 'user' || x._userPref) && (x.preferred || x.preferredMainAttr);
    if (userAttr && ident.preferred && ident.preferred !== userAttr) return false;
    if (slotProfChosen(x) && x.primary !== ident.primary) return false;
    if (x.requestedRole && x.requestedRole !== 'any' && x.roleSource === 'user' && x.requestedRole !== ident.identityRole) return false;
    return true;
  }
  function applyPresetIdentities(spec, settings, seed) {
    spec = (spec || []).map(x => Object.assign({}, x));
    const preset = (settings && settings.teamNeeds && settings.teamNeeds.preset) || '';
    const ids = presetIdentityQueue(preset, spec.length, seed, settings && settings.teamNeeds);
    if (!ids.length) return spec;
    const taken = new Set();
    // 12-11 variety: on a Generate (seeded), a style build may run one of its listed alternate secondaries (about
    // half the time), so the same build is not always the same pair. Skills the new secondary can't use are dropped.
    const RA = seed == null ? null : rng((Number(seed) ^ 0x68e31da4) >>> 0);
    const assign = (i, ident) => {
      const x = spec[i];
      // NB-14: only a user-picked / locked secondary is kept; a preset-stamped one follows the identity drawn this press.
      const userSec = x.profSource === 'user' || x.profLocked || x.buildLocked;
      let identSec = ident.secondary;
      if (RA && !userSec && !slotProfChosen(x) && !x.profLocked && RA() < 0.5) {
        const alts = (ident.alts || []).filter(p => p && p[0] === ident.primary && p[1] && p[1] !== ident.primary);
        if (alts.length) identSec = alts[Math.floor(RA() * alts.length)][1];
      }
      const pair = (x.primary === ident.primary && userSec) ? [ident.primary, (x.secondary && x.secondary !== 'Random' && x.secondary !== ident.primary) ? x.secondary : ident.secondary]
        : [ident.primary, identSec];
      if (pair[0] === pair[1]) pair[1] = (ident.alts && ident.alts[0] && ident.alts[0][1] !== pair[0]) ? ident.alts[0][1] : 'Mesmer';
      if (!slotProfChosen(x) && !x.profLocked) {
        x.primary = pair[0];
        if (x.secondary === 'Random' || !x.secondary || x.profSource !== 'user') x.secondary = pair[1];
        if (x.secondary === x.primary) x.secondary = pair[1] === x.primary ? 'None' : pair[1];
        if (x.profSource !== 'user') x.profSource = 'preset';
      }
      x.identity = ident.identity;
      x.identityRole = ident.identityRole;
      x.mustElite = (ident.mustElite && !USER_BANS.has(ident.mustElite)) ? ident.mustElite : null;
      // Forced 8-skill wiki bars: stamp the full bar as mustSkills. PvE-only
      // skills are stripped because these identities are only assigned to hero slots.
      const stripPve = names => (names || []).filter(n => {
        const s = typeof skillById === 'function' ? null : null;
        const sk = (typeof DB !== 'undefined' && DB && DB.all) ? DB.all.find(x => x.n === n) : null;
        return !sk || !sk.v;
      });
      x.forcedBar = stripPve(ident.forcedBar && ident.forcedBar.length ? ident.forcedBar : ident.mustSkills).filter(n => !USER_BANS.has(n));
      if (identSec !== ident.secondary && x.secondary === identSec) {
        // alternate secondary: keep only the skills this pair can use (the bar's own and Common ones)
        const pr = (typeof DB !== 'undefined' && DB && DB.all) ? (n => { const k = DB.all.find(q => q.n === n); return !k || k.p === x.primary || k.p === x.secondary || k.p === 'Common'; }) : (() => true);
        x.forcedBar = x.forcedBar.filter(pr);
      }
      x.mustSkills = x.forcedBar.slice();
      if (ident.preferred && !(x.prefSource === 'user' || x._userPref) && (!x.preferred || x.profSource !== 'user')) { x.preferred = ident.preferred; x.prefSource = 'preset'; x._userPref = false; } // NB-11 fix 6: never over a user pick
      if (ident.minAttrs) x.minAttrs = Object.assign({}, ident.minAttrs);
      if (ident.maxAttrs) x.maxAttrs = Object.assign({}, ident.maxAttrs);
      if (ident.allowPveOnly && x.pveSource !== 'user') x.allowPveOnly = true;
      // A default Random/Any role is not a user pick: stamp the identity role as preset so Force UA
      // (and other need assignment) may still convert the slot. A concrete user role is left alone.
      if (!x.requestedRole || x.requestedRole === 'any' || x.requestedRole === 'random' || x.roleSource !== 'user') {
        x.requestedRole = ident.identityRole;
        x.roleSource = 'preset';
      }
      taken.add(i);
    };
    const pickSlot = pred => {
      // Prefer hero slots (2–N) so member 1 stays in the "rest of the team" when possible.
      // Forced wiki bars are hero-only: slot 1 (index 0) stays the player.
      const idxs = spec.map((_, i) => i).filter(i => i > 0 && !taken.has(i) && pred(spec[i], i));
      idxs.sort((a, b) => a - b);
      return idxs.length ? idxs[0] : -1;
    };
    // Pass 1: already-matching professions (user-picked compatible slots first).
    ids.forEach((ident) => {
      const hit = pickSlot((x) => slotAcceptsIdent(x, ident) && x.primary === ident.primary);
      if (hit >= 0) assign(hit, ident);
    });
    // Pass 2: assignable Random / preset slots, in order.
    ids.forEach(ident => {
      if (spec.some((x, i) => taken.has(i) && x.identity === ident.identity && ident.identity === 'discord' ? false : (x.mustElite === ident.mustElite && x.identity === ident.identity))) {
        // skip already-placed unique? still allow multiple discords
      }
    });
    const unused = ids.filter((ident, k) => {
      // count how many of this exact identity already assigned
      return true;
    });
    const remaining = ids.slice();
    // Remove identities already attached (match by identity+mustElite, allow multiples like discord)
    const attached = [];
    spec.forEach((x, i) => { if (taken.has(i)) attached.push(x.identity + '|' + (x.mustElite || '')); });
    const need = [];
    remaining.forEach(ident => {
      const key = ident.identity + '|' + (ident.mustElite || '');
      const at = attached.indexOf(key);
      if (at >= 0) attached.splice(at, 1);
      else need.push(ident);
    });
    need.forEach(ident => {
      const hit = pickSlot((x) => slotAcceptsIdent(x, ident) && (x.primary === 'Random' || !x.primary || x.profSource === 'preset' || x.primary === ident.primary));
      if (hit >= 0) assign(hit, ident);
    });
    return spec;
  }
  function slotIsPinned(x, i) {
    if (i === 0) return true;
    if (!x) return false;
    const userPri = (x.profSource === 'user' && x.primary && x.primary !== 'Random') || (x.profLocked && x.primary && x.primary !== 'Random');
    const userSec = (x.profSource === 'user' && x.secondary && x.secondary !== 'Random') || (x.profLocked && x.secondary && x.secondary !== 'Random');
    const userPref = !!(x.preferred || x.preferredMainAttr);
    // v31 (Aaron): a slot where the user only picked a Role still sorts into role order, UNLESS it is locked
    // (build-locked or profession-locked). Profession / attribute picks keep pinning as before.
    const locked = !!(x.buildLocked || x.profLocked);
    return !!(userPri || userSec || userPref || locked);
  }
  function canUseDeathMagicProf(x) {
    if (!x) return false;
    return x.primary === 'Necromancer' || x.secondary === 'Necromancer';
  }
  // Fill requested role/build counts from user-picked compatible slots first (respecting
  // an explicit Role picker), then from random slots. Counts stay exact: no extras.
  function assignCountNeeds(spec, settings, seed) {
    spec = (spec || []).map(x => Object.assign({}, x));
    // 12-11 variety: a seeded draw so each Generate can rotate the backline Monk secondaries (none = fixed order).
    const R = seed == null ? null : rng((Number(seed) ^ 0x2545f491) >>> 0);
    const tn = (settings && settings.teamNeeds) || {};
    const mins = (settings && settings.minimums) || {};
    const mmNeed = Math.max((tn.damage && tn.damage.minions) | 0, mins.minionMasters | 0);
    const isMM = x => x && (x.identity === 'minion' || x.identity === 'discord_mm' || x.identity === 'discord_bomber' || x.identityRole === 'minion' || x.requestedRole === 'minion');
    const userRoleBlocks = (x, role) => x.roleSource === 'user' && x.requestedRole && x.requestedRole !== 'any' && x.requestedRole !== role;
    const userPicked = x => slotProfChosen(x) || (x.profSource === 'user' && x.primary && x.primary !== 'Random');
    if (mmNeed > 0) {
      let have = spec.filter(isMM).length;
      const take = (pred, force) => {
        for (let i = 0; i < spec.length && have < mmNeed; i++) {
          const x = spec[i];
          if (i === 0) continue; // slot 1 is the player; never stamp a forced hero identity there
          if (isMM(x) || userRoleBlocks(x, 'minion') || x.buildLocked) continue;
          if (!pred(x, i)) continue;
          if (force && !slotProfChosen(x) && !x.profLocked) {
            if (x.primary === 'Random' || !x.primary || x.profSource !== 'user') {
              x.primary = 'Necromancer';
              // 12-11 variety: the secondary stays Random, so the minion build drawn later picks one of its own.
              if (!x.secondary || x.secondary === x.primary) x.secondary = 'Random';
              if (x.profSource !== 'user') x.profSource = 'preset';
            } else if (x.primary !== 'Necromancer' && (x.secondary === 'Random' || !x.secondary)) {
              x.secondary = 'Necromancer';
            }
          }
          if (!canUseDeathMagicProf(x) && slotProfChosen(x)) continue;
          if (!canUseDeathMagicProf(x) && !force) continue;
          if (!canUseDeathMagicProf(x)) {
            if (x.profLocked || slotProfChosen(x)) continue;
            x.primary = 'Necromancer';
            if (x.secondary === 'Necromancer' || !x.secondary) x.secondary = 'Random';
            if (x.profSource !== 'user') x.profSource = 'preset';
          }
          // 12-11 variety: a minion need seat no longer stamps one Bone Fiend core. applyIdeas draws one of the
          // library's minion builds for it, and fillNeedSeatCores gives a seat with no idea one of several MM cores.
          if (!x.identity) x._needSeat = 'minion';
          x.identityRole = x.identityRole || 'minion';
          if (!x.requestedRole || x.requestedRole === 'any' || x.roleSource !== 'user') {
            x.requestedRole = 'minion';
            if (x.roleSource !== 'user') x.roleSource = 'preset';
          }
          if (!x.preferred || x.profSource !== 'user') x.preferred = 'Death Magic';
          if (x.identity && (!x.mustSkills || !x.mustSkills.length)) x.mustSkills = ['Animate Bone Minions','Animate Bone Fiend','Blood of the Master'];
          have++;
        }
      };
      // User-picked Necromancers (or N secondary) with no conflicting Role first.
      take((x) => userPicked(x) && canUseDeathMagicProf(x), false);
      // Then random / preset slots.
      take((x) => !userPicked(x) && !x.profLocked, true);
    }
    spec = assignMonkBackline(spec, settings, R);
    return assignDamageMixAndSpirits(spec, settings);
  }
  function assignDamageMixAndSpirits(spec, settings) {
    spec = (spec || []).map(x => Object.assign({}, x));
    const tn = (settings && settings.teamNeeds) || {};
    const reserved = x => x && (x.identity || x.mustElite || (x.mustSkills && x.mustSkills.length) || x.requestedRole === 'healer' || x.requestedRole === 'protector' || x.requestedRole === 'minion' || x.identityRole === 'healer' || x.identityRole === 'protector' || x.identityRole === 'minion' || x.identity === 'minion');
    const userRoleBlocks = (x, role) => x.roleSource === 'user' && x.requestedRole && x.requestedRole !== 'any' && x.requestedRole !== role;
    const forceRole = (role, need, prof, altSec) => {
      if ((need | 0) <= 0) return;
      let have = spec.filter(x => x && (x.requestedRole === role || x.identityRole === role)).length;
      for (let i = 0; i < spec.length && have < need; i++) {
        const x = spec[i];
        if (i === 0) continue; // slot 1 is the player
        if (!x || x.buildLocked || reserved(x) || userRoleBlocks(x, role)) continue;
        if (x.requestedRole === role) { have++; continue; }
        // v30: never stamp a damage role on a slot whose drawn profession cannot honestly do it
        // (a Warrior pool pick tagged Caster, a Monk tagged Physical).
        if (x.primary && x.primary !== 'Random') {
          if (role === 'caster' && (MARTIAL_PROFS.has(x.primary) || x.primary === 'Monk')) continue;
          if (role === 'physical' && !MARTIAL_PROFS.has(x.primary)) continue;
        }
        // v420.69.35: stamp the role only. Leave Random professions Random so
        // resolveRandomProfessions can draw a varied pair from ROLE_PAIR_POOL.
        // User-picked and locked professions are never changed.
        if (!x.requestedRole || x.requestedRole === 'any' || x.roleSource !== 'user') {
          x.requestedRole = role;
          if (x.roleSource !== 'user') x.roleSource = 'preset';
        }
        have++;
      }
    };
    forceRole('physical', ((tn.damage || {}).physical) | 0, 'Warrior', 'Ranger');
    forceRole('caster', ((tn.damage || {}).caster) | 0, 'Elementalist', 'Mesmer');
    const spiritNeed = ((tn.damage || {}).spirits) | 0;
    if (spiritNeed > 0) {
      let have = spec.filter(x => x && (x._needSeat === 'spirits' || x.identity === 'spirits' || x.identity === 'sos' || x.identity === 'st_prot' || x.identity === 'communing' || x.identity === 'channeling' || x.mustElite === 'Soul Twisting' || x.mustElite === 'Signet of Spirits' || (x.identity && String(x.identity).indexOf('sos') === 0))).length;
      for (let i = 0; i < spec.length && have < spiritNeed; i++) {
        const x = spec[i];
        if (i === 0) continue; // slot 1 is the player
        if (!x || x.buildLocked || reserved(x) || userRoleBlocks(x, 'support')) continue;
        if (!(typeof slotProfChosen === 'function' && slotProfChosen(x)) && !x.profLocked && x.profSource !== 'user' && (x.primary === 'Random' || !x.primary || x.primary === 'Ritualist')) {
          x.primary = 'Ritualist';
          if (!x.secondary || x.secondary === 'Ritualist') x.secondary = 'Random'; // 12-11 variety: the spirit build picks it
          x.profSource = 'preset';
        } else if (x.primary === 'Ritualist' || x.secondary === 'Ritualist') {
          /* already compatible */
        } else if (x.secondary === 'Random' && x.profSource !== 'user' && !x.profLocked) {
          x.secondary = 'Ritualist';
        } else continue;
        if (x.primary !== 'Ritualist' && x.secondary !== 'Ritualist') continue;
        // 12-11 variety: a spirit need seat draws a spirit build (library idea or one of several spirit cores) later,
        // instead of always Signet of Spirits + Bloodsong + Pain.
        if (!x.identity && !(x.mustSkills && x.mustSkills.length)) x._needSeat = 'spirits';
        if (!x.requestedRole || x.requestedRole === 'any' || x.roleSource !== 'user') {
          x.requestedRole = 'support';
          if (x.roleSource !== 'user') x.roleSource = 'preset';
        }
        have++;
      }
    }
    return spec;
  }
  // v420.69-28: Healers / Protectors are an exact count of backline Mo/x
  // (Healing Prayers / Protection Prayers) and are hard-forced onto eligible
  // slots. User-chosen professions or roles that cannot be a Monk healer or
  // protector are never changed; detectHealerProtectorConflict reports that
  // so the UI can warn. Locks never block the rest of generation.
  function slotCanBeMonkRole(x, role) {
    if (!x || x.buildLocked) return false;
    if (x.requestedRole && x.requestedRole !== 'any' && x.requestedRole !== role) {
      const reservedRole = x.requestedRole === 'healer' || x.requestedRole === 'protector' || x.requestedRole === 'minion';
      if (x.roleSource === 'user' || x.roleSource === 'preset' || reservedRole || x.identityRole) return false;
    }
    // Locked Random stays Random and cannot be forced to Monk.
    if ((x.profLocked || x.profSource === 'user') && (!x.primary || x.primary === 'Random')) return false;
    if ((slotProfChosen(x) || x.profLocked) && x.primary && x.primary !== 'Random' && x.primary !== 'Monk') return false;
    return true;
  }
  function assignMonkBackline(spec, settings, R) {
    spec = (spec || []).map(x => Object.assign({}, x));
    const tn = (settings && settings.teamNeeds) || {};
    const force = (role, need, preferred) => {
      if ((need | 0) <= 0) return;
      let have = 0;
      for (const x of spec) {
        if (x && (x.requestedRole === role || x.identityRole === role) && (x.primary === 'Monk' || !slotProfChosen(x))) have++;
      }
      for (let i = 0; i < spec.length && have < need; i++) {
        if (i === 0) continue; // slot 1 is the player
        const x = spec[i];
        if (!slotCanBeMonkRole(x, role)) continue;
        if (x.requestedRole === role && x.primary === 'Monk') continue;
        if (!slotProfChosen(x) && !x.profLocked) {
          x.primary = 'Monk';
          // NB-11 fix 13 (source): every forced backline Monk used to become Mo/E, which built the Monk/Elementalist wall
          // in exact Healers/Protectors setups. Rotate through role-fitting secondaries no other Monk in the party uses.
          if (!x.secondary || x.secondary === 'Random' || x.secondary === 'Monk') {
            const usedSec = new Set(spec.filter(y => y && y !== x && y.primary === 'Monk').map(y => y.secondary));
            let order = role === 'protector' ? ['Mesmer', 'Ritualist', 'Paragon', 'Elementalist', 'Necromancer']
              : ['Elementalist', 'Mesmer', 'Ritualist', 'Necromancer', 'Ranger', 'Paragon'];
            // 12-11 variety: start the rotation at a random secondary each Generate, so the first healer is not always Mo/E.
            // A Mo/Rt healer can drift onto Restoration Magic and stop counting as a Healer, so Ritualist is never a healer's first pick.
            if (R) { const starts = order.map((q, j) => j).filter(j => !(role === 'healer' && order[j] === 'Ritualist')); const k = starts[Math.floor(R() * starts.length)]; order = order.slice(k).concat(order.slice(0, k)); }
            x.secondary = order.find(q => !usedSec.has(q)) || order[0];
          }
          if (x.secondary === x.primary) x.secondary = 'Mesmer';
          if (x.profSource !== 'user') x.profSource = 'preset';
        }
        if (x.primary !== 'Monk') continue;
        if (!x.requestedRole || x.requestedRole === 'any' || x.roleSource !== 'user') {
          x.requestedRole = role;
          if (x.roleSource !== 'user') x.roleSource = 'preset';
        }
        x.identityRole = role;
        if (!x.preferred || x.profSource !== 'user') x.preferred = preferred;
        have++;
      }
    };
    force('healer', tn.healers, 'Healing Prayers');
    force('protector', tn.protectors, 'Protection Prayers');
    return spec;
  }
  function detectHealerProtectorConflict(spec, settings) {
    const tn = (settings && settings.teamNeeds) || {};
    const items = [];
    const describeBlocked = (role, label) => {
      const blocked = [];
      (spec || []).forEach((x, i) => {
        if (!x) return;
        if (slotCanBeMonkRole(x, role)) return;
        const userPick = slotProfChosen(x) || x.profLocked || x.buildLocked ||
          (x.roleSource === 'user' && x.requestedRole && x.requestedRole !== 'any');
        if (userPick) blocked.push(i + 1);
      });
      return blocked;
    };
    const check = (role, need, label, noun) => {
      if ((need | 0) <= 0) return;
      let eligible = 0;
      (spec || []).forEach(x => { if (slotCanBeMonkRole(x, role)) eligible++; });
      if (eligible >= need) return;
      const blocked = describeBlocked(role, label);
      const slotWord = eligible === 1 ? 'slot' : 'slots';
      const who = blocked.length
        ? ' Party members ' + blocked.join(', ').replace(/, ([^,]*)$/, ', and $1') +
          ' already have a chosen profession or role that is not a Monk ' + noun +
          ', so those slots will not be changed.'
        : '';
      items.push({
        need: label, role, asked: need, eligible, blocked,
        message: 'You asked for ' + need + ' Monk ' + noun + (need === 1 ? '' : 's') +
          ', but only ' + eligible + ' party ' + slotWord + ' can be one.' + who +
          ' If you generate now, the ' + label + ' need will be shown as Not Met.'
      });
    };
    check('healer', tn.healers | 0, 'Healers', 'healer');
    check('protector', tn.protectors | 0, 'Protectors', 'protector');
    // Shared-pool: a slot cannot fill both needs.
    const needH = tn.healers | 0, needP = tn.protectors | 0;
    if (needH > 0 && needP > 0) {
      const pool = (spec || []).filter(x => slotCanBeMonkRole(x, 'healer') || slotCanBeMonkRole(x, 'protector')).length;
      if (pool < needH + needP && !items.length) {
        items.push({
          need: 'Healers and Protectors', asked: needH + needP, eligible: pool, blocked: [],
          message: 'You asked for ' + needH + ' Monk healer' + (needH === 1 ? '' : 's') +
            ' and ' + needP + ' Monk protector' + (needP === 1 ? '' : 's') +
            ', but only ' + pool + ' party ' + (pool === 1 ? 'slot' : 'slots') +
            ' can be one. If you generate now, a Team Need will be shown as Not Met.'
        });
      }
    }
    return { hasConflict: items.length > 0, items };
  }
  function presetIdentities(preset, size) { return presetIdentityQueue(preset, size); }
  // v420.69.35: when Advanced Melee/Ranged Physical needs are both unset, a Physical
  // slot takes its weapon kind from the primary: W / A / D melee, Ranger / Paragon ranged.
  // Does not override an already-set physKind (user pick or an Advanced Need stamp).
  function applyDefaultPhysKinds(spec, settings) {
    const adv = ((settings && settings.teamNeeds) || {}).advanced || {};
    if ((adv.meleePhysical | 0) > 0 || (adv.rangedPhysical | 0) > 0) return spec;
    const meleePri = { Warrior: 1, Assassin: 1, Dervish: 1 };
    const rangedPri = { Ranger: 1, Paragon: 1 };
    return (spec || []).map(x => {
      if (!x || x.physKind) return x;
      const role = x.requestedRole || x.plannedRole || x.identityRole;
      if (role !== 'physical') return x;
      if (meleePri[x.primary]) return Object.assign({}, x, { physKind: 'melee' });
      if (rangedPri[x.primary]) return Object.assign({}, x, { physKind: 'ranged' });
      return x;
    });
  }
  function resolveRandomProfessions(spec, R, prev, settings) {
    if (!spec.some(isRandomSlot)) return applyDefaultPhysKinds(spec, settings);
    const pick = list => list[Math.floor(R() * list.length) % list.length];
    const frozen = i => spec[i].buildLocked && prev && prev.members && prev.members[i] && (prev.members[i].bar || []).length === 8;
    const roles = planRolesForSize(spec.length, settings || {}, spec, R);
    const draw = () => {
      const usedPri = [];
      return spec.map((x, i) => {
        if (!isRandomSlot(x)) { usedPri.push(x.primary); return x; }
        if (frozen(i)) {
          const p = prev.members[i].primary, sc = prev.members[i].secondary;
          usedPri.push(p);
          return Object.assign({}, x, { primary: p, secondary: sc });
        }
        let p = x.primary, sc = x.secondary || 'None';
        const need = lockProfessions(x).filter(q => q !== p && q !== sc);
        const pool = (ROLE_PAIR_POOL[x.physKind || roles[i]] || ROLE_PAIR_POOL.caster).slice();
        // Prefer a pair whose primary is not already used, then any pair in the role pool.
        let fresh = pool.filter(pair => !usedPri.includes(pair[0]) && (sc === RANDOM || sc === 'None' || pair[0] !== sc));
        // v420.69.42: rotate professions between Generates: primaries that led bars in the last party are skipped
        // most of the time when another fresh pair fits the role.
        if (RECENT_PRI && RECENT_PRI.size && R() < 0.7) { const f2 = fresh.filter(pair => !RECENT_PRI.has(pair[0])); if (f2.length) fresh = f2; }
        const cand = (fresh.length ? fresh : pool.filter(pair => sc === RANDOM || sc === 'None' || pair[0] !== sc));
        const pair = pick(cand.length ? cand : pool);
        if (p === RANDOM) p = need.length ? need.shift() : pair[0];
        // A fixed secondary must never be overwritten, even if it collides with the drawn primary.
        if (p === sc && x.primary === RANDOM && x.secondary !== RANDOM) p = need.length ? need.shift() : pick(PROFS.filter(q => q !== sc));
        if (sc === RANDOM) {
          if (need.length) sc = need.shift();
          else {
            const suggested = pair[1] !== p ? pair[1] : null;
            sc = (suggested && R() < 0.4) ? suggested : pick(PROFS.filter(q => q !== p));
          }
        }
        if (sc === p) {
          if (x.secondary !== RANDOM) p = pick(PROFS.filter(q => q !== sc));
          else sc = pick(PROFS.filter(q => q !== p));
        }
        usedPri.push(p);
        return Object.assign({}, x, { primary: p, secondary: sc, plannedRole: roles[i] });
      });
    };
    const has = (m, list) => list.includes(m.primary) || list.includes(m.secondary);
    const needHr = hardResTarget(settings || {}, spec.length);
    const needHealers = ((settings && settings.teamNeeds && settings.teamNeeds.healers) | 0);
    const ok = out => {
      if (out.length < 2) return true;
      if (needHealers > 0) {
        // User set an exact healer count: only require enough healer-capable professions
        // for that count. Do not demand a bonus Monk/Ritualist on top.
        if (out.filter(m => has(m, HEAL_PROFS)).length < Math.min(needHealers, out.length)) return false;
      } else if (!out.some(m => has(m, HEAL_PROFS))) {
        // Unset (0 = off): keep the old "at least one healer-capable member" behaviour.
        return false;
      }
      if (needHr > 0 && out.filter(m => has(m, RES_PROFS)).length < Math.min(needHr, out.length)) return false;
      return true;
    };
    let out = draw();
    for (let t = 0; t < 60 && !ok(out); t++) out = draw();
    if (!ok(out)) {
      // Repair: only fields that were Random (and are not pinned by a lock) may change.
      const free = [];
      spec.forEach((x, i) => {
        if (!isRandomSlot(x) || frozen(i)) return;
        const pinned = lockProfessions(x);
        if (x.secondary === RANDOM && !pinned.includes(out[i].secondary)) free.push([i, 'secondary']);
        if (x.primary === RANDOM && !pinned.includes(out[i].primary)) free.push([i, 'primary']);
      });
      const setTo = (list, cond) => {
        for (const [i, k] of free) {
          const m = out[i]; if (has(m, list) || !cond(i)) continue;
          const other = k === 'primary' ? m.secondary : m.primary;
          const q = pick(list.filter(z => z !== other)); if (!q) continue;
          out[i] = Object.assign({}, m, { [k]: q }); return true;
        }
        return false;
      };
      const haveHeal = () => out.filter(m => has(m, HEAL_PROFS)).length;
      if (needHealers > 0) {
        while (haveHeal() < Math.min(needHealers, out.length) && setTo(HEAL_PROFS, () => true)) { /* repeat */ }
      } else if (!out.some(m => has(m, HEAL_PROFS))) {
        setTo(HEAL_PROFS, () => true);
      }
      if (needHr > 0) {
        while (out.filter(m => has(m, RES_PROFS)).length < Math.min(needHr, out.length) && setTo(RES_PROFS, () => true)) { /* repeat */ }
      }
    }
    out = out.map((m, i) => {
      if (!isRandomSlot(spec[i])) return m;
      const attrs = new Set((C.PROF_ATTRS[m.primary] || []).concat(m.secondary !== 'None' ? (C.PROF_ATTRS[m.secondary] || []).slice(1) : []));
      const keep = m.preferred && attrs.has(m.preferred) ? m.preferred : null;
      const pins = lockProfessions(spec[i]).every(q => q === m.primary || q === m.secondary);
      return Object.assign({}, m, { preferred: keep, locked: pins ? m.locked : (m.locked || []).filter(it => { const n = typeof it === 'string' ? it : it && (it.n || it.name); const sk = DB.all.find(s => s.n === n); return sk && [m.primary, m.secondary, 'Common'].includes(sk.p); }), randomProfession: true });
    });
    return applyDefaultPhysKinds(out, settings);
  }
  // ---------- per-member dice (Aaron, v420.69-13) ----------
  // Main attributes a drawn member can carry: any attribute the bar can actually use. The secondary profession's
  // primary attribute is never offered.
  function legalMainAttrs(m) {
    const P = pool(m), secP = m.secondary && m.secondary !== 'None' ? PRIMARY[m.secondary] : null;
    const attrs = (C.PROF_ATTRS[m.primary] || []).concat(m.secondary && m.secondary !== 'None' ? (C.PROF_ATTRS[m.secondary] || []).slice(1) : []);
    return attrs.filter(a => a !== secP && P.some(s => s.realAttr === a));
  }
  // Re-roll one member's primary, secondary and main attribute with the same rules as Random (the other members stay as
  // they are; their Random fields only take part in the party draw). Returns { primary, secondary, preferred }.
  function drawMemberSetup(spec, i, seed, settings) {
    settings = settings || {};
    const R = rng(seed == null ? Date.now() : seed);
    const sp = spec.map((x, k) => (k === i ? Object.assign({}, x, { primary: RANDOM, secondary: RANDOM, preferred: null, buildLocked: false }) : Object.assign({}, x, { buildLocked: false })));
    const d = resolveRandomProfessions(sp, R, null, settings)[i];
    const m = { primary: d.primary, secondary: d.secondary, leader: i === 0, pets: !!settings.pets, secMod: settings.secMod !== false && d.secondary !== 'None' ? PRIMARY[d.secondary] : null };
    const opts = legalMainAttrs(m);
    return { primary: d.primary, secondary: d.secondary, preferred: opts.length ? opts[Math.floor(R() * opts.length) % opts.length] : null };
  }
  // ---------- role floor (Aaron t238u-t241u, v420.69-15) ----------
  // The rolled role is authoritative: a generated bar must be built from skills that support it. Hard floor per role
  // (real skills for that job) plus a target of ROLE_TARGET of 8 skills that fit the role (fit >= 1.5, elite included).
  // A generated bar that misses either is repaired (weakest slots swapped for legal role-fitting skills) or re-rolled.
  // Only when the profession pair cannot carry the role, and for locked / Pre-made / PvXwiki bars, is the label
  // derived from the bar instead.
  const ROLE_TARGET = 5;
  // Real ally heals / protection for card labels and role floors (Aaron t248u).
  // Scoring (fit / evaluateBar / scorer weights) still uses the raw skill flags.
  // v30: these predicates are pure per skill; memoize them (they were ~40% of Generate time).
  const _memo = (fn) => { const m = new WeakMap(); return (s) => { if (!s || typeof s !== 'object') return fn(s); let v = m.get(s); if (v === undefined) { v = fn(s); m.set(s, v); } return v; }; };
  const _skillTextMemo = new WeakMap();
  function skillText(s) { let t = _skillTextMemo.get(s); if (t === undefined || t.d !== s.d) { t = { d: s.d, t: String(s.d || '').replace(/\s+/g, ' ') }; _skillTextMemo.set(s, t); } return t.t; }
  const isDamageMitigationHeal = _memo(isDamageMitigationHeal_raw);
  function isDamageMitigationHeal_raw(s) {
    const t = skillText(s);
    if (/all party members are healed/i.test(t) && /for each rank/i.test(t)) return false; // Seed of Life
    return /would take damage|takes more than \d|healed for any damage over|gains that amount of [Hh]ealth instead|damage and life steal received by target ally is reduced|If an attack is blocked, all allies/i.test(t);
  }
  const isRealAllyProt = _memo(isRealAllyProt_raw);
  function isRealAllyProt_raw(s) {
    if (!s || s.f.has('self_only')) return false;
    const t = skillText(s);
    if (/armor penetration/i.test(t)) return false;
    // Self enchant/block that only copies to the party if you are Overcast (Swirling Aura)
    if (/If you are Overcast/i.test(t) && /\byou (?:are enchanted with|have \d)/i.test(t)) return false;
    if (s.f.has('protect_others')) {
      // Outgoing "cannot be blocked" attacks are offense, not ally protection
      if (/(?:attack skill.{0,80}|attacks? |this attack )cannot be blocked/i.test(t) && !/chance to block|block incoming|block the next attack against/i.test(t)) return false;
      return true;
    }

    if (/(?:would take fatal damage|takes? more than .{0,40}damage per second|would take damage.{0,60}(?:healed for that amount|gains that amount of [Hh]ealth instead))/i.test(t) && /ally/i.test(t)) return true;
    const ally = /target (?:other |touched )?ally|other ally|all(?:y|ies)|party members|party member|all adjacent/i;
    if (!ally.test(t)) return false;
    // Armor or block must apply to an ally, not only "you have +armor" in a skill that also mentions the party
    if (/\byou (?:have|gain) .{0,30}armor\b/i.test(t) && !/(?:target ally|that ally|all party members|allies).{0,80}armor/i.test(t) && !s.f.has('protect_others')) {
      /* self armor only */
    } else if (/(?:target ally|that ally|all party members|allies|party members).{0,90}(?:armor|chance to block|block incoming|takes? .{0,30}less damage|damage .{0,20}reduced|cannot lose more than|damage is limited)/i.test(t)) return true;
    if (/(?:chance to block|block incoming|less damage|cannot lose more than|damage and life steal received).{0,90}(?:target ally|that ally|all party|allies)/i.test(t)) return true;
    if (/next time target ally would take damage|whenever target ally takes more than|damage and life steal received by target ally is reduced|target ally cannot lose more than/i.test(t)) return true;
    return false;
  }
  const isRealAllyHeal = _memo(isRealAllyHeal_raw);
  function isRealAllyHeal_raw(s) {
    if (!s || s.f.has('self_only') || s.f.has('resurrection')) return false;
    const t = skillText(s);
    if (isDamageMitigationHeal(s)) return false;
    // "you gain Health / you are healed" as the only heal (Draw Conditions, Death's Retreat).
    // "you gain Energy" must not trip this. Mystic Healing also heals enchanted party members.
    const onlySelf = /\byou (?:are healed|gain \d[\d.]* (?:\.\.\.[\d.]+ )?Health)\b/i.test(t) && !/Also heals all |all enchanted party members|target (?:other )?ally is healed|allies are healed|all adjacent allies|each party member is healed|all party members are healed/i.test(t);
    if (onlySelf) return false;
    if (/^You and target .{0,40}lose 1 condition/i.test(t)) return false; // Empathic Removal: cleanse first

    if (/If you are Overcast/i.test(t) && /\byou (?:are enchanted with|have \d)/i.test(t)) return false;
    if (/steals? up to/i.test(t) && !/is healed for|are healed for|health regeneration/i.test(t)) return false;
    if (/target foe/i.test(t) && !/ally/i.test(t)) return false;
    if (/more (?:Health|health) when healed/i.test(t) && !/is healed for|are healed for/i.test(t)) return false;
    if (/\bwhile moving\b/i.test(t)) return false; // speed shouts with a health-while-moving rider
    // Condition/hex removal: a dedicated heal that also cleanses ("Heal target ally and remove...") counts;
    // "Remove a condition/hex, then heal" is a cleanser, not a healer skill.
    const healLead = /(?:^|[.] )(?:Heal target |Target (?:other |touched )?ally is healed)|Heal (?:entire party|yourself and party members|target (?:other |touched )?ally)|Heals you and party members/i;
    if ((s.f.has('condition_removal') || s.f.has('hex_removal')) && !healLead.test(t) && !/and (?:are|is) healed for/i.test(t) && !/gain \d[\d.]* (?:\.\.\.[\d.]+ )?Health and lose 1 Condition/i.test(t)) return false;
    if (healLead.test(t)) return true;
    if (/you and that (?:other )?ally are healed/i.test(t)) return true;
    if (/Also heals all /i.test(t)) return true;
    if (/each party member is healed|all party members are healed|all adjacent allies are healed|undead allies are healed|all nearby allies are healed|allies (?:within its range |within earshot |nearby |in the area |in earshot )?are healed|your party is healed|heals (?:one |all )?(?:non-spirit )?ally|heals all party members|and are healed for/i.test(t)) return true;
    if (/that ally is healed for/i.test(t) && !isDamageMitigationHeal(s)) return true;
    if (/Target (?:non-spirit )?ally gains \d[\d.]* (?:\.\.\.[\d.]+ )?Health\b/i.test(t)) return true;
    if (/(?:allies|party member) .{0,50}gains? \d[\d.]* (?:\.\.\.[\d.]+ )?Health\b/i.test(t)) return true;
    if (/whenever you cast .{0,100}that ally is healed/i.test(t)) return true; // Divine Boon
    if (/the next time .{0,100}(?:target ally|that ally|each party member) .{0,80}(?:healed for|gains \d[\d.]*(?:\.\.\.[\d.]+ )?Health)/i.test(t) && !isDamageMitigationHeal(s)) return true;
    if (/health regeneration|Health regeneration|\+\d[\d.]*(?:\.\.\.\d[\d.]*)? Health(?: and \+\d[\d.]*(?:\.\.\.\d[\d.]*)? Energy)? regeneration/i.test(t)) {
      if (/your animal companion gains/i.test(t)) return false;
      if (/\byou (?:have|gain|are enchanted).{0,50}Health regeneration/i.test(t) && !/target (?:non-spirit |other |touched )?ally|allies|party members|in this area|in that area|in the area|within earshot/i.test(t)) return false;
      return /target (?:non-spirit |other |touched )?ally|allies|party members|allied|in this area|in that area|in the area|within earshot|below 75% Health/i.test(t);
    }
    return false;
  }
  const allyHeal = isRealAllyHeal;
  const allyProt = isRealAllyProt;
  const corpseSk = s => s.f.has('minion') || s.f.has('corpse_exploit');
  const ROLE_FLOOR = {
    healer: { need: 3, ok: allyHeal, what: 'ally heals' },
    protector: { need: 3, ok: allyProt, what: 'ally protection skills' },
    minion: { need: 2, ok: s => isMinionMaking(s), what: 'minion-raising skills', also: { need: 3, ok: corpseSk, what: 'minion/corpse skills' } },
    physical: { need: 3, ok: s => fit(s, 'physical') >= 2, what: 'attack/physical skills' },
    caster: { need: 3, ok: s => (!s.isAttack && s.f.has('damage')) || s.f.has('degen_apply'), what: 'spell damage/degeneration skills' },
    control: { need: 3, ok: s => ['interrupt', 'hex_apply', 'energy_denial', 'anti_melee', 'anti_caster', 'enchant_removal', 'knockdown'].some(f => s.f.has(f)), what: 'control skills' },
    support: { need: 3, ok: s => fit(s, 'support') >= 1.5, what: 'support skills' },
  };
  function roleFloorShort(bar, role) {
    const F = ROLE_FLOOR[role]; if (!F) return 0;
    let short = Math.max(0, F.need - bar.filter(F.ok).length);
    if (F.also) short += Math.max(0, F.also.need - bar.filter(F.also.ok).length);
    return short;
  }
  const roleFloorOK = (bar, role) => roleFloorShort(bar, role) === 0;
  const roleFitCount = (bar, role) => bar.filter(s => fit(s, role) >= 1.5).length;
  function roleSkillOK(role, s) {
    if (!s || !role) return false;
    if (role === 'healer') return isRealAllyHeal(s);
    if (role === 'protector') return isRealAllyProt(s);
    const F = ROLE_FLOOR[role];
    return !!(F && F.ok(s));
  }
  function roleSkillCount(bar, role) { return (bar || []).filter(s => roleSkillOK(role, s)).length; }
  // Label from what the skills actually do. A role is claimed only when its floor is met
  // (Healer: >= 3 real ally heals, Protector: >= 3 ally protection, etc.). Otherwise Utility.
  function barRole(bar) {
    const counts = ROLES.map(r => [r, roleSkillCount(bar, r)]);
    const ok = counts.filter(([r]) => roleFloorOK(bar, r)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    // v31: Support/Utility is the leftover tag (same rule as barRoleSkippingReserved): any other floor-backed role wins.
    const nonSupport = ok.filter(([r]) => r !== 'support');
    if (nonSupport.length) return nonSupport[0][0];
    return ok.length ? ok[0][0] : 'utility';
  }
  // Swap the weakest slots for legal skills that fit the role until the floor and the target are met.
  function repairRole(m, members, i, R, allegiance, mins) {
    const role = m.role; if (!ROLE_FLOOR[role]) return true;
    const size = members.length, ts = teamState(members, i), hx = !!ts.pr.get('hexed');
    const F = ROLE_FLOOR[role];
    const minGatesOn = MIN_SKILL_GATES.filter(g => (mins[g.key] | 0) > 0);
    const keep = s => s.e || isLocked(m, s) || isHardRes(s) || s.anchor || (m.pets && needsPet(s)) || minGatesOn.some(g => g.pred(s));
    const P = pool(m).filter(s => (!s.k || allegiance !== undefined) && !s.e && fit(s, role) >= 1.5);
    const done = b => roleFloorOK(b, role) && roleFitCount(b, role) >= ROLE_TARGET;
    let bar = m.bar.slice();
    for (let n = 0; n < 8 && !done(bar); n++) {
      const short = roleFloorShort(bar, role);
      const slots = bar.map((s, j) => ({ j, v: fit(s, role) - (F.ok(s) ? 2 : 0) - (F.also && F.also.ok(s) ? 1 : 0) })).filter(x => !keep(bar[x.j]) && fit(bar[x.j], role) < 1.5).sort((a, b) => a.v - b.v);
      if (!slots.length) break;
      let swapped = false;
      for (const { j } of slots) {
        const rest = bar.filter((_, q) => q !== j), dead0 = chainInfo(bar, hx).dead.length;
        const cands = [];
        const stN = rest.filter(isStanceSkill).length, hasCharm = rest.some(y => y.anchor);
        for (const x of P) {
          if (!legalAdd(m, rest, x, allegiance)) continue;
          if (isStanceSkill(x) && stN >= 2) continue; // stance rule: at most 2 stances
          if (needsPet(x) && (!m.pets || !hasCharm)) continue; // pet skills only with a pet on the bar
          const nb = bar.slice(); nb[j] = x;
          if (prefOK(m, bar) && !prefOK(m, nb)) continue;
          if (chainInfo(nb, hx).dead.length > dead0) continue;
          const gain = short ? short - roleFloorShort(nb, role) : 0;
          if (short && gain <= 0 && roleFitCount(nb, role) <= roleFitCount(bar, role)) continue;
          cands.push({ s: x, v: addScore(m, rest, x, ts, size) + gain * 40 + fit(x, role) * 3 });
        }
        if (!cands.length) continue;
        cands.sort((a, b) => b.v - a.v);
        bar[j] = softPick(cands, 4, R); swapped = true; break;
      }
      if (!swapped) break;
    }
    m.bar = bar;
    return done(bar) ? true : roleFloorOK(bar, role) ? 'floor' : false;
  }
  // After the party passes: every generated bar meets its rolled role (repair, then up to 3 re-rolls of that bar);
  // pool / build-locked bars take their label from the bar. Returns notes for bars that had to be relabelled.
  function enforceRoles(members, R, settings, allegiance, mins, only) {
    const notes = [];
    members.forEach((m, i) => {
      if (only != null && i !== only) return;
      if (isBuildLocked(m) || m._poolHold || (m._pool && m._pool !== 'random')) {
        if (!m.role || !roleFloorOK(m.bar, m.role)) m.role = barRole(m.bar);
        return;
      }
      if (!ROLE_FLOOR[m.role]) return;
      const hr0 = m.bar.filter(isHardRes).length;
      let res = repairRole(m, members, i, R, allegiance, mins);
      // re-roll only for a missed floor (the 5-of-8 target is best effort) and only when the floor is reachable with
      // this profession pair and main attribute at all
      const F = ROLE_FLOOR[m.role], fs = pool(m).filter(x => !x.e && F.ok(x) && (!x.k || allegiance !== undefined));
      const strict = m.preferredMainAttr && focusOf(m).min >= PREF_MIN;
      const reach = strict ? fs.filter(x => x.realAttr === m.preferredMainAttr).length + Math.min(8 - PREF_MIN, fs.filter(x => x.realAttr !== m.preferredMainAttr).length) : fs.length;
      for (let t = 0; t < 3 && res === false && reach >= F.need; t++) {
        const saved = m.bar.slice(), role = m.role;
        generateMember(members, i, R, settings, allegiance); m.role = role;
        if (m.bar.filter(isHardRes).length < hr0) { m.bar = saved; break; }
        res = repairRole(m, members, i, R, allegiance, mins);
      }
      if (!roleFloorOK(m.bar, m.role)) {
        const was = m.role; m.role = barRole(m.bar);
        notes.push('Role: ' + memberLabel(i) + ' (' + m.primary + '/' + m.secondary + ') could not carry ' + ROLE_LABEL[was] + ' (needs ' + ROLE_FLOOR[was].need + ' ' + ROLE_FLOOR[was].what + '); labelled ' + ROLE_LABEL[m.role] + '.');
      }
    });
    return notes;
  }
  function barSig(bar) { return (bar || []).map(s => s.n).sort().join('|'); }
  function isTwinOf(members, i, bar) {
    const m = members[i], sig = barSig(bar);
    return members.some((o, j) => j !== i && o.bar && o.bar.length === 8 && o.primary === m.primary && barSig(o.bar) === sig);
  }
  // After role repair and variety, two same-primary bars can still collide. Redraw the later member, then
  // force a single legal swap if the redraw still matches.
  function untwinSamePrimary(members, R, settings, allegiance, mins, only) {
    members.forEach((m, i) => {
      if (only != null && i !== only) return;
      if (isBuildLocked(m) || (m._pool && m._pool !== 'random') || !m.bar || m.bar.length !== 8) return;
      if (!isTwinOf(members, i, m.bar)) return;
      const earlier = members.findIndex((o, j) => j < i && o.bar && o.primary === m.primary && barSig(o.bar) === barSig(m.bar));
      if (earlier < 0) return;
      const saved = m.bar.slice(), savedRole = m.role, hr0 = m.bar.filter(isHardRes).length;
      generateMember(members, i, R, settings, allegiance);
      if (m.role && ROLE_FLOOR[m.role]) repairRole(m, members, i, R, allegiance, mins || {});
      applyPartyVariety(members, allegiance, i);
      if (m.bar) m.bar = reseatLocks(m, m.bar);
      const good = b => b && b.length === 8 && !isTwinOf(members, i, b)
        && (!m.preferredMainAttr || prefOK(m, b))
        && (!m.role || !ROLE_FLOOR[m.role] || roleFloorOK(b, m.role))
        && b.filter(isHardRes).length >= hr0
        && !(m._locks || []).some(sk => !b.some(x => x.n === sk.n));
      if (good(m.bar)) return;
      const P = pool(m).filter(s => !s.e && (!s.k || allegiance !== undefined) && !(m.bar || []).some(x => x.n === s.n));
      const base = (good(m.bar) ? m.bar : saved).slice();
      let fixed = false;
      const outs = base.map((s, j) => j).filter(j => !isLocked(m, base[j]) && !base[j].e);
      for (const j of outs) {
        for (const cand of P) {
          const rest = base.filter((_, k) => k !== j);
          if (!legalAdd(m, rest, cand, allegiance)) continue;
          const nb = base.slice(); nb[j] = cand;
          if (!good(nb)) continue;
          m.bar = reseatLocks(m, nb); fixed = true; break;
        }
        if (fixed) break;
      }
      if (!fixed) { m.bar = saved; m.role = savedRole; }
    });
  }
  // [req 8] Res need + Force UA both set: the app warns first, then the generator meets the COMBINED total (UA bars
  // count as res bars, so the res count is raised by the UA count instead of the UA heroes eating the res need).
  function resUaCombined(settings) {
    const tn = (settings && settings.teamNeeds) || {};
    const hr = tn.hardRes | 0, ua = tn.forceUA | 0;
    if (!(hr > 0 && ua > 0)) return null;
    return { res: hr, ua, total: hr + ua, message: 'Both the Resurrection need (' + hr + ') and Force UA on Backline (' + ua + ') are set. Generate will try to meet the combined total: ' + (hr + ua) + ' resurrection bars, ' + ua + ' of them backline heroes with Unyielding Aura.' };
  }
  function mergeTeamNeeds(settings) {
    settings = Object.assign({}, settings || {});
    { const cmb = resUaCombined(settings); if (cmb && !(settings.teamNeeds || {})._resUaCombined) settings.teamNeeds = Object.assign({}, settings.teamNeeds, { hardRes: cmb.total, _resUaCombined: true }); }
    const tn = settings.teamNeeds || {};
    const mins = Object.assign({}, settings.minimums || {});
    const bump = (k, v) => { if (v != null) mins[k] = Math.max(mins[k] | 0, v | 0); };
    bump('healers', tn.healers);
    bump('protectors', tn.protectors);
    bump('condRemoval', tn.condRemoval);
    bump('hexRemoval', tn.hexRemoval);
    if (tn.hardRes != null) bump('res', tn.hardRes);
    if (tn.damage && tn.damage.minions != null) bump('minionMasters', tn.damage.minions);
    const adv = tn.advanced || {};
    bump('interrupts', adv.interrupts);
    bump('snares', adv.snares);
    bump('speed', adv.speed);
    bump('energy', adv.energy);
    bump('enchantmentRemoval', adv.enchantmentRemoval);
    settings.minimums = mins;
    return settings;
  }
  function damageMixHave(members) {
    const out = { physical: 0, caster: 0, conditions: 0, hexes: 0, spirits: 0, minions: 0 };
    (members || []).forEach(m => {
      const bar = m.bar || [];
      if (m.role === 'physical' || bar.some(s => s.isAttack && s.f.has('damage'))) out.physical++;
      if (m.role === 'caster' || bar.some(s => !s.isAttack && s.f.has('damage'))) out.caster++;
      if (bar.some(s => s.f.has('condition_apply'))) out.conditions++;
      if (bar.some(s => s.f.has('hex_apply'))) out.hexes++;
      if (bar.some(s => s.spirit)) out.spirits++;
      if (typeof isMinionMaster === 'function' && isMinionMaster(m)) out.minions++;
    });
    return out;
  }
  // v30: Physical / Caster Team Needs are forced minimums unless this is true (then exact, like Healers).
  const DAMAGE_ROLE_COUNTS_EXACT = false;
  const SPIRIT_MIN = +((typeof process !== 'undefined' && process.env && process.env.GW_SPIRIT_MIN) || 3);
  const COND_MIN = +((typeof process !== 'undefined' && process.env && process.env.GW_COND_MIN) || 2);
  const HEX_MIN = 2; // 420.69.49: a hex-pressure member carries 2+ hexes
  // Team Needs (12-11): each need says what it counts. unit 'members' = party members who bring it, 'skills' = skills
  // across the whole party (a specialist may carry several), 'combos' = cross-member setup and payoff pairs.
  // Member counts can never be higher than the party size; skill counts go up to NEED_SKILL_MAX.
  const NEED_SKILL_MAX = 12;
  const TEAM_NEED_DEFS = {
    healers: { label: 'Healers', group: 'root', exact: true, unit: 'members', hint: 'Exact number of backline Mo/x Monk healers on Healing Prayers. 0 means off.', qualify: qualifiesHealer },
    protectors: { label: 'Protectors', group: 'root', exact: true, unit: 'members', hint: 'Exact number of backline Mo/x Monk protectors on Protection Prayers. 0 means off.', qualify: qualifiesProtector },
    hardRes: { label: 'Resurrection', group: 'root', exact: true, unit: 'members', hint: 'Exact number of members who carry an in-combat resurrection skill. 0 means off.', qualify: m => ((m && m.bar) || []).some(s => typeof isHardRes === 'function' && isHardRes(s)) },
    condRemoval: { label: 'Condition Removal', group: 'root', exact: false, unit: 'members', hint: 'At least this many members who can cleanse a teammate. Cleanses that only help yourself do not count. 0 means off.', pred: isTeamCondRemoval, qualify: m => ((m && m.bar) || []).some(isTeamCondRemoval) },
    hexRemoval: { label: 'Hex Removal', group: 'root', exact: false, unit: 'members', hint: 'At least this many members who can remove a hex from a teammate. Removal that only helps yourself does not count. 0 means off.', pred: isTeamHexRemoval, qualify: m => ((m && m.bar) || []).some(isTeamHexRemoval) },
    physical: { label: 'Physical', group: 'damage', unit: 'members', exact: DAMAGE_ROLE_COUNTS_EXACT, hint: (DAMAGE_ROLE_COUNTS_EXACT ? 'Exact count of ' : 'At least this many ')+'members who deal physical damage (main role Physical, or 3+ attack skills). 0 means off.', qualify: m => !!(m && (m.role === 'physical' || (m.role !== 'healer' && m.role !== 'protector' && roleFloorOK(m.bar || [], 'physical')))) },
    caster: { label: 'Caster Damage', group: 'damage', unit: 'members', exact: DAMAGE_ROLE_COUNTS_EXACT, hint: (DAMAGE_ROLE_COUNTS_EXACT ? 'Exact count of ' : 'At least this many ')+'members who deal caster damage (main role Caster, or 3+ spell damage or degeneration skills). 0 means off.', qualify: m => !!(m && (m.role === 'caster' || (m.role !== 'healer' && m.role !== 'protector' && m.role !== 'physical' && roleFloorOK(m.bar || [], 'caster')))) },
    conditions: { label: 'Conditions', group: 'damage', exact: false, unit: 'members', hint: 'At least this many condition-pressure members (2+ condition skills each). 0 means off.', qualify: m => ((m && m.bar) || []).filter(s => s && s.f && s.f.has('condition_apply')).length >= COND_MIN },
    hexes: { label: 'Hexes', group: 'damage', exact: false, unit: 'members', hint: 'At least this many hex-pressure members (2+ hexes on foes each). 0 means off.', qualify: m => ((m && m.bar) || []).filter(s => s && s.f && s.f.has('hex_apply')).length >= HEX_MIN },
    spirits: { label: 'Spirits', group: 'damage', exact: false, unit: 'members', hint: 'At least this many spirit members (Signet of Spirits, or 3+ spirit skills). 0 means off.', qualify: qualifiesSpirits },
    minions: { label: 'Minions', group: 'damage', exact: true, unit: 'members', hint: 'Exact number of minion masters (N/x or x/N, Death Magic 8+, 2+ creation skills, an upkeep skill). 0 means off.', qualify: m => typeof isMinionMaster === 'function' && isMinionMaster(m) },
    meleePhysical: { label: 'Melee Physical', group: 'advanced', exact: false, unit: 'members', hint: 'At least this many Physical members on melee weapon attacks. 0 means off.', qualify: m => !!(m && m.role === 'physical' && physKindOf(m) === 'melee') },
    rangedPhysical: { label: 'Ranged Physical', group: 'advanced', exact: false, unit: 'members', hint: 'At least this many Physical members on bow or spear attacks. 0 means off.', qualify: m => !!(m && m.role === 'physical' && physKindOf(m) === 'ranged') },
    interrupts: { label: 'Interrupts', group: 'advanced', exact: false, unit: 'skills', hint: 'At least this many skills that interrupt a foe by themselves, across the party. One specialist can carry several. 0 means off.', pred: isTrueInterrupt, qualify: m => ((m && m.bar) || []).some(isTrueInterrupt) },
    snares: { label: 'Snares', group: 'advanced', exact: false, unit: 'skills', hint: 'At least this many snare skills (cripple, slow, root) across the party. 0 means off.', pred: s => !!(s && s.f && s.f.has('snare')), qualify: m => ((m && m.bar) || []).some(s => s && s.f && s.f.has('snare')) },
    speed: { label: 'Party Speed', group: 'advanced', exact: false, unit: 'skills', hint: 'At least this many skills that make allies move faster. Speed you only give yourself does not count. 0 means off.', pred: isPartySpeed, qualify: m => ((m && m.bar) || []).some(isPartySpeed) },
    selfSufficient: { label: 'Self-Sufficient', group: 'advanced', exact: false, unit: 'members', hint: 'At least this many members who carry their own heal or defense (a self heal, block, damage cut, or a heal or protection they can cast on themselves). 0 means off.', pred: s => isSelfSurvival(s), qualify: m => ((m && m.bar) || []).some(isSelfSurvival) },
    energy: { label: 'Energy', group: 'advanced', exact: false, unit: 'members', hint: 'At least this many members who give energy to the party. 0 means off.', pred: s => isEnergySkill(s), qualify: m => ((m && m.bar) || []).some(isEnergySkill) },
    enchantmentRemoval: { label: 'Enchantment Removal', group: 'advanced', exact: false, unit: 'skills', hint: 'At least this many skills that strip enchantments from foes. 0 means off.', pred: s => !!(s && s.f && s.f.has('enchant_removal')), qualify: m => ((m && m.bar) || []).some(s => s && s.f && s.f.has('enchant_removal')) },
    damageProtection: { label: 'Damage Protection', group: 'advanced', exact: false, unit: 'skills', hint: 'At least this many skills that shield allies or blind and weaken foes (protection spells, party blocks, Blind, Weakness, anti-melee hexes). 0 means off.', pred: isDamageProtection, qualify: m => ((m && m.bar) || []).some(isDamageProtection) },
    healingSupport: { label: 'Healing Support', group: 'advanced', exact: false, unit: 'members', hint: 'At least this many members of any profession who bring 2 or more heals for allies. Monk healers count too. 0 means off.', qualify: healingSupportMember },
    teamCombos: { label: 'Team Combos', group: 'advanced', exact: false, unit: 'combos', hint: 'At least this many combos split across members: one sets up (a knockdown, hex or condition), another cashes in, like a knockdown into Aftershock. 0 means off.', count: members => teamComboPairs(members).length, qualify: m => false },
    // [req 8] Force UA on Backline: how many backline (Healer / Protector) heroes carry Unyielding Aura. 0 means off.
    forceUA: { label: 'Force UA on Backline', group: 'root', exact: false, unit: 'members', hint: 'This many backline heroes (Healer / Protector) carry UA, the hero AI\'s best res. 0 means off.', qualify: m => !!(m && !m.leader && (m._forceUA || m.role === 'healer' || m.role === 'protector') && ((m.bar || []).some(s => s && s.n === 'Unyielding Aura'))) }
  };
  function teamNeedValue(tn, key) {
    tn = tn || {};
    const def = TEAM_NEED_DEFS[key];
    if (!def) return 0;
    if (def.group === 'damage') return ((tn.damage || {})[key]) | 0;
    if (def.group === 'advanced') return ((tn.advanced || {})[key]) | 0;
    return tn[key] | 0;
  }
  function qualifiesNeed(m, key) {
    const def = TEAM_NEED_DEFS[key];
    return !!(def && def.qualify && def.qualify(m));
  }
  function countNeed(members, key) {
    const def = TEAM_NEED_DEFS[key];
    if (def && def.count) return def.count(members || []);
    if (def && def.unit === 'skills' && def.pred) return (members || []).reduce((a, m) => a + ((m && m.bar) || []).filter(s => s && def.pred(s)).length, 0);
    return (members || []).filter(m => qualifiesNeed(m, key)).length;
  }
  // Who covers a need: [{ i, n }] per member (n = skills for skill needs, 1 for a member need, combos it takes part in).
  function needContributors(members, key) {
    const def = TEAM_NEED_DEFS[key];
    if (!def) return [];
    if (def.unit === 'combos') {
      const c = new Map();
      teamComboPairs(members).forEach(x => { [x.from, x.to].forEach(i => c.set(i, (c.get(i) || 0) + 1)); });
      return [...c.entries()].map(([i, n]) => ({ i, n })).sort((a, b) => a.i - b.i);
    }
    return (members || []).map((m, i) => ({ i, n: def.unit === 'skills' && def.pred ? ((m && m.bar) || []).filter(s => s && def.pred(s)).length : (qualifiesNeed(m, key) ? 1 : 0) })).filter(x => x.n > 0);
  }
  function teamNeedDefs() {
    const out = {};
    Object.keys(TEAM_NEED_DEFS).forEach(k => { const d = TEAM_NEED_DEFS[k]; out[k] = { label: d.label, group: d.group, unit: d.unit || 'members', exact: !!d.exact, hint: d.hint || '' }; });
    return out;
  }
  function attachNeedMetTags(members, tn) {
    (members || []).forEach(m => {
      const met = [];
      Object.keys(TEAM_NEED_DEFS).forEach(key => {
        if (teamNeedValue(tn, key) > 0 && qualifiesNeed(m, key)) met.push(key);
      });
      m.metNeeds = met;
    });
  }
  // NB-10 fix 3: when Resurrection and Force UA are both set, the coverage target is the
  // combined total and is "at least" (matching the Generate warning). Do not double-add if
  // mergeTeamNeeds already raised hardRes.
  function effectiveTeamNeeds(tn) {
    tn = tn || {};
    if (tn._resUaCombined) return tn;
    if ((tn.hardRes | 0) > 0 && (tn.forceUA | 0) > 0) {
      return Object.assign({}, tn, { hardRes: (tn.hardRes | 0) + (tn.forceUA | 0), _resUaCombined: true });
    }
    return tn;
  }
  function teamNeedsCoverage(members, tn, full) {
    tn = effectiveTeamNeeds(tn || {});
    const items = [];
    Object.keys(TEAM_NEED_DEFS).forEach(key => {
      const def = TEAM_NEED_DEFS[key];
      const need = teamNeedValue(tn, key);
      // Team combos are the one costly count: the search only pays for it when the need is on.
      const have = (def.unit === 'combos' && need <= 0 && !full) ? 0 : countNeed(members, key);
      const combinedRes = !!(tn._resUaCombined && key === 'hardRes');
      const exact = !!def.exact && !combinedRes;
      const hint = combinedRes
        ? ('At least ' + need + ' resurrection bars when combined with Force UA. 0 means off.')
        : (def.hint || '');
      items.push({ key, label: def.label, have, need, ok: need <= 0 || (exact ? have === need : have >= need), over: exact && need > 0 && have > need, hint, exact, unit: def.unit || 'members' });
    });
    const mix = {
      physical: countNeed(members, 'physical'),
      caster: countNeed(members, 'caster'),
      conditions: countNeed(members, 'conditions'),
      hexes: countNeed(members, 'hexes'),
      spirits: countNeed(members, 'spirits'),
      minions: countNeed(members, 'minions')
    };
    return { items, allOk: items.every(x => x.ok), mix };
  }
  function slotLockedRandom(x) {
    return !!(x && (x.profLocked || x.profSource === 'user') && (x.primary === 'Random' || !x.primary));
  }
  function detectTeamNeedConflicts(spec, settings) {
    const tn = (settings && settings.teamNeeds) || {};
    const items = [];
    const n = (spec || []).length;
    function add(need, role, asked, eligible, blocked, message) {
      if (asked > 0 && eligible < asked) items.push({ need, role, asked, eligible, blocked, message });
    }
    const hAsk = tn.healers | 0, pAsk = tn.protectors | 0;
    if (hAsk || pAsk) {
      const hEl = (spec || []).filter(x => typeof slotCanBeMonkRole === 'function' && slotCanBeMonkRole(x, 'healer') && !slotLockedRandom(x)).length;
      const pEl = (spec || []).filter(x => typeof slotCanBeMonkRole === 'function' && slotCanBeMonkRole(x, 'protector') && !slotLockedRandom(x)).length;
      const share = (spec || []).filter(x => typeof slotCanBeMonkRole === 'function' && slotCanBeMonkRole(x, 'healer') && slotCanBeMonkRole(x, 'protector') && !slotLockedRandom(x)).length;
      const hOnly = hEl - share, pOnly = pEl - share;
      if (hAsk > hEl) {
        add('healers', 'healer', hAsk, hEl, n - hEl, 'You asked for ' + hAsk + ' Monk healer' + (hAsk === 1 ? '' : 's') + ', but only ' + hEl + ' party slot' + (hEl === 1 ? '' : 's') + ' can be one. Manual profession and role picks will not be changed. If you generate now, the Healers need will be shown as Not Met.');
      }
      if (pAsk > pEl) {
        add('protectors', 'protector', pAsk, pEl, n - pEl, 'You asked for ' + pAsk + ' Monk protector' + (pAsk === 1 ? '' : 's') + ', but only ' + pEl + ' party slot' + (pEl === 1 ? '' : 's') + ' can be one. Manual profession and role picks will not be changed. If you generate now, the Protectors need will be shown as Not Met.');
      }
      if (hAsk <= hEl && pAsk <= pEl && hAsk + pAsk > hOnly + pOnly + share) {
        items.push({ need: 'healers', role: 'healer', asked: hAsk, eligible: hEl, blocked: n - hEl, message: 'You asked for ' + hAsk + ' Monk healer' + (hAsk === 1 ? '' : 's') + ' and ' + pAsk + ' Monk protector' + (pAsk === 1 ? '' : 's') + ', but only ' + (hOnly + pOnly + share) + ' party slots can be a backline Monk. Manual picks will not be changed. If you generate now, a Healers or Protectors need will be shown as Not Met.' });
      }
    }
    const mmAsk = Math.max(((tn.damage || {}).minions) | 0, ((settings && settings.minimums && settings.minimums.minionMasters) | 0));
    if (mmAsk > 0) {
      const el = (spec || []).filter(x => {
        if (!x || x.buildLocked) return false;
        if (x.roleSource === 'user' && x.requestedRole && x.requestedRole !== 'any' && x.requestedRole !== 'minion') return false;
        if (slotLockedRandom(x)) return false;
        if ((typeof slotProfChosen === 'function' && slotProfChosen(x)) || x.profLocked || (x.profSource === 'user' && x.primary && x.primary !== 'Random')) {
          return x.primary === 'Necromancer' || x.secondary === 'Necromancer';
        }
        return true;
      }).length;
      if (mmAsk > el) {
        add('minions', 'minion', mmAsk, el, n - el, 'You asked for ' + mmAsk + ' minion master' + (mmAsk === 1 ? '' : 's') + ', but only ' + el + ' party slot' + (el === 1 ? '' : 's') + ' can be one (Necromancer primary or secondary). Manual picks will not be changed. If you generate now, the Minions need will be shown as Not Met.');
      }
    }
    const uaDet = typeof detectForceUAPlacement === 'function' ? detectForceUAPlacement(spec, settings) : null;
    if (uaDet && uaDet.hasConflict) {
      items.push({ need: 'forceUA', role: 'protector', asked: uaDet.want, eligible: uaDet.placed, blocked: Math.max(0, (uaDet.want || 0) - (uaDet.placed || 0)), message: uaDet.message });
    }
    return { hasConflict: items.length > 0, items };
  }

  // NB-14 scoring fix 11: tips follow the role the bar is scored as (m.rolePlays when the asked role does not fit) and
  // the elite is named once, in the opening line only.
  // 420.69.49 (AMG): "how the team should operate together", shown on the Team page under the members' skill bars.
  // Every line is read from the bars themselves (roles, skills, cross-member synergies, gaps), so it always matches
  // the party on screen. Returns [{ head, text }]. opts.nameOf(i) names a member; opts.preset names the team style.
  function teamPlan(members, opts) {
    opts = opts || {};
    const ms = members || [];
    if (!ms.length || !ms.some(m => m && m.bar && m.bar.length)) return [];
    const nameOf = typeof opts.nameOf === 'function' ? opts.nameOf : (i => (ms[i] && ms[i].name) || ('Member ' + (i + 1)));
    const andList = arr => arr.length <= 1 ? (arr[0] || '') : arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
    const who = idx => andList(idx.map(nameOf));
    const verbS = idx => idx.length === 1 ? 's' : '';
    const bar = i => ((ms[i] && ms[i].bar) || []).filter(Boolean);
    const idxWhere = fn => ms.map((m, i) => (m && m.bar && fn(m, i)) ? i : -1).filter(i => i >= 0);
    const skillsOf = (i, fn) => bar(i).filter(fn);
    const roleOf = m => (m.rolePlays || m.role || 'support');
    const out = [];

    // 1. Game plan: team style, the party's main themes, and who deals the damage.
    const themes = new Map();
    ms.forEach(m => (m && m.bar || []).forEach(s => { if (s && s.tg && s.tg.theme) s.tg.theme.forEach(t => themes.set(t, (themes.get(t) || 0) + 1)); }));
    const SKIP_THEME = new Set(['resurrection', 'party_heal', 'protection', 'cleanse', 'energy_engine']);
    const topThemes = [...themes.entries()].filter(e => e[1] >= 4 && !SKIP_THEME.has(e[0])).sort((a, b) => b[1] - a[1]).slice(0, 2).map(e => STYLE_LABEL[e[0]] || e[0].replace(/_/g, ' '));
    const dealers = idxWhere(m => ['physical', 'caster', 'minion'].includes(roleOf(m)));
    const kinds = {};
    dealers.forEach(i => { const d = ms[i].damage && ms[i].damage.dominant; if (d && d !== 'mixed') kinds[d] = (kinds[d] || 0) + 1; });
    const kindTxt = Object.keys(kinds).length ? ' (' + Object.keys(kinds).map(k => kinds[k] + ' ' + (k === 'aoe' ? 'area' : k)).join(', ') + ')' : '';
    let plan = '';
    if (opts.preset && opts.preset !== 'Custom') plan += 'A ' + opts.preset + ' team. ';
    if (topThemes.length) plan += 'The party leans on ' + andList(topThemes) + '. ';
    plan += dealers.length ? 'Damage comes from ' + who(dealers) + kindTxt + '.' : 'No member is built mainly for damage, so fights are won by attrition: keep pressure up with every damage skill you have.';
    out.push({ head: 'Game plan', text: plan.trim() });

    // 2. Positions: who holds the front, who stays back.
    const melee = idxWhere(m => displayRole(m) === 'melee');
    const ranged = idxWhere(m => displayRole(m) === 'ranged');
    const back = idxWhere((m, i) => !melee.includes(i) && !ranged.includes(i));
    let pos = melee.length
      ? who(melee) + ' hold' + verbS(melee) + ' the front line and take' + verbS(melee) + ' the hits.'
      : 'There is no melee front line, so pull foes to the party and fight together from range.';
    if (ranged.length) pos += ' ' + who(ranged) + ' attack' + verbS(ranged) + ' from range behind ' + (melee.length ? 'them' : 'the group') + '.';
    if (back.length) pos += ' ' + (back.length > 3 && (melee.length || ranged.length) ? 'Everyone else stays' : who(back) + ' stay' + verbS(back)) + ' back, out of melee, spread out a little so area damage hits fewer of you.';
    out.push({ head: 'Positions', text: pos });

    // 3. Before the pull: spirits, party buffs and preparations that should be up when the fight starts.
    const opener = [];
    ms.forEach((m, i) => {
      if (!m || !m.bar) return;
      const sp = skillsOf(i, s => s.spirit || /ritual/i.test(s.subtype || s.t || ''));
      const buffs = skillsOf(i, s => !sp.includes(s) && s.f && s.f.has('party_wide') && !s.f.has('damage') && /Shout|Chant|Echo|Ward|Well/.test(s.t || '') && !isRealAllyHeal(s));
      const pick = sp.slice(0, 2).concat(buffs.slice(0, sp.length ? 1 : 2));
      if (pick.length) opener.push({ i, names: pick.map(s => s.n) });
    });
    if (opener.length) out.push({ head: 'Before the pull', text: opener.slice(0, 4).map(o => nameOf(o.i) + ' puts up ' + andList(o.names)).join('; ') + '. Get these up before you engage.' });

    // 4. Staying alive: healers, protectors, removal and resurrection.
    const healers = idxWhere(m => roleOf(m) === 'healer');
    const prots = idxWhere(m => roleOf(m) === 'protector');
    const extraHeal = idxWhere((m, i) => !healers.includes(i) && !prots.includes(i) && skillsOf(i, isRealAllyHeal).length >= 2);
    const hexRem = idxWhere((m, i) => skillsOf(i, isTeamHexRemoval).length > 0);
    const condRem = idxWhere((m, i) => skillsOf(i, isTeamCondRemoval).length > 0);
    const res = idxWhere((m, i) => skillsOf(i, isHardRes).length > 0);
    const alive = [];
    if (healers.length) alive.push(who(healers) + ' heal' + verbS(healers));
    if (prots.length) alive.push(who(prots) + ' cover' + verbS(prots) + ' allies with protection before the damage lands');
    if (extraHeal.length) alive.push(who(extraHeal) + ' back' + verbS(extraHeal) + ' them up with extra heals');
    let aliveTxt = alive.length ? andList(alive) + '.' : 'Nobody is a dedicated healer, so every member has to use their own heals and defense.';
    if (hexRem.length) aliveTxt += ' Hex removal: ' + who(hexRem) + '.';
    if (condRem.length) aliveTxt += ' Condition removal: ' + who(condRem) + '.';
    if (res.length) aliveTxt += ' If someone dies, ' + who(res) + ' can bring them back.';
    out.push({ head: 'Staying alive', text: aliveTxt });

    // 5. Energy: who feeds it and how.
    const bats = idxWhere((m, i) => skillsOf(i, isEnergySkill).length > 0);
    if (bats.length) {
      const one = bats.map(i => ({ i, s: skillsOf(i, isEnergySkill) }));
      const single = one.some(o => o.s.some(s => /target (other |touched )?ally/i.test(s.d || '')));
      out.push({ head: 'Energy', text: one.map(o => nameOf(o.i) + ' feeds energy with ' + andList(o.s.slice(0, 2).map(s => s.n))).join('; ') + '. ' + (single ? 'Give single-target energy to whoever runs dry first, usually a caster or healer.' : 'It reaches everyone in earshot, so stay close together.') });
    }

    // 6. Shutting foes down: interrupts, hexes, snares, enchantment removal, blind and weakness.
    const ctl = [];
    const intr = ms.map((m, i) => ({ i, n: skillsOf(i, isTrueInterrupt).length })).filter(x => x.n > 0);
    if (intr.length) ctl.push('interrupts: ' + andList(intr.map(x => x.n + ' from ' + nameOf(x.i))) + ', saved for heals and big spells');
    const snares = idxWhere((m, i) => skillsOf(i, s => s.f && s.f.has('snare')).length > 0);
    if (snares.length) ctl.push('snares from ' + who(snares) + ' to stop runners and kiting');
    const strip = idxWhere((m, i) => skillsOf(i, s => s.f && s.f.has('enchant_removal')).length > 0);
    if (strip.length) ctl.push('enchantment removal from ' + who(strip) + ' on foes that stack enchantments');
    const hexers = idxWhere((m, i) => skillsOf(i, s => s.f && s.f.has('hex_apply')).length >= 2);
    if (hexers.length) ctl.push('hex pressure from ' + who(hexers));
    if (ctl.length) out.push({ head: 'Shutting foes down', text: ctl.join('; ').replace(/^./, c => c.toUpperCase()) + '.' });

    // 7. Combos across bars: the strongest synergies where one member sets up another.
    let t = null;
    try { t = analyzeTeam(ms.filter(Boolean)); } catch (e) { t = null; }
    if (t) {
      const rank = { strong: 0, good: 1, minor: 2 };
      const cross = (t.synergies || []).filter(x => x.kind !== 'conflict' && x.providers && x.providers.length && x.beneficiaries && x.beneficiaries.length && x.category !== 'damage_mix')
        .filter(x => x.beneficiaries.some(b => !x.providers.some(p => p.i === b.i)))
        .sort((a, b) => (rank[a.strength] ?? 3) - (rank[b.strength] ?? 3)).slice(0, 3);
      if (cross.length) {
        out.push({ head: 'Team combos', text: cross.map(x => {
          const by = new Map();
          x.providers.forEach(p => { if (!by.has(p.i)) by.set(p.i, []); if (p.skill && !by.get(p.i).includes(p.skill) && by.get(p.i).length < 2) by.get(p.i).push(p.skill); });
          const groups = [...by.entries()].slice(0, 2);
          const nSkills = groups.reduce((a, g) => a + Math.max(1, g[1].length), 0);
          const ben = [...new Set(x.beneficiaries.map(b => b.i).filter(i => !by.has(i)))];
          const benTxt = ben.length > 4 ? ben.slice(0, 3).map(nameOf).join(', ') + ' and ' + (ben.length - 3) + ' more' : who(ben);
          return andList(groups.map(([i, sk]) => (sk.length ? andList(sk) + ' from ' : '') + nameOf(i))) + (nSkills > 1 ? ' help ' : ' helps ') + benTxt;
        }).join('; ') + '.' });
      }
      const warn = (t.gaps || []).slice(0, 2).concat((t.synergies || []).filter(x => x.kind === 'conflict' && !x.tradeoff).slice(0, 1).map(x => String(x.title || '').replace(/#(\d+)\b/g, (q, d) => nameOf(+d))));
      if (warn.length) out.push({ head: 'Watch for', text: warn.map(w => String(w).replace(/\.$/, '')).join('; ') + '.' });
    }
    return out;
  }
  function playGuide(m) {
    const bar = (m && m.bar) || [];
    const lines = [];
    const names = (arr, n) => arr.map(s => s.n).slice(0, n || 2).join(' and ');
    const elite = bar.find(s => s.e);
    const st = barStyle(bar);
    // v420.69.42: a bar built around a library idea opens with the idea's name, why it works and how to play it.
    const idea = m && m.idea && m.idea.name ? m.idea : null;
    if (idea) { lines.push('Build idea: ' + idea.name + (idea.why ? '. ' + idea.why.replace(/\.?\s*$/, '.') : '.')); if (idea.play) lines.push(idea.play.replace(/\.?\s*$/, '.')); }
    if (st) lines.push('Style: ' + st + '.');
    if (elite && !idea) lines.push('Lead with ' + elite.n + (elite.tg && elite.tg.use ? ': ' + elite.tg.use.replace(/\.$/, '').replace(/^./, c => c.toLowerCase()) : '') + '.');
    // v420.69.42: name up to two setup -> payoff pairs from the tags, in plain words, so the player knows the order
    // that makes the bar work ("Knock foes down with Shock, then hit them with Aftershock for extra damage.").
    const named = new Set((elite ? [elite.n] : []).concat(idea && idea.core ? idea.core : []));
    const groups = [];
    for (const [q, p, st] of setupPayoffs(bar, 3)) { const g = groups.find(x => x.q === q && x.st === st); if (g) g.ps.push(p); else groups.push({ q, st, ps: [p] }); }
    // each skill is named once: a pair whose skills a line above already named is skipped (the elite may still lead a
    // pair when no idea named it)
    let pairLines = 0;
    for (const g of groups) {
      if (pairLines >= 2) break;
      if ([g.q].concat(g.ps).some(x => named.has(x.n) && !(!idea && elite && x.n === elite.n))) continue;
      lines.push(synergyLine(g.q, g.ps, g.st)); pairLines++; named.add(g.q.n); g.ps.forEach(x => named.add(x.n));
    }
    const rest = bar.filter(s => s && !s.e && !named.has(s.n));
    let role = (m && (m.rolePlays || m.role)) || 'support';
    if (role === 'utility') role = 'support';
    const heals = rest.filter(s => typeof isRealAllyHeal === 'function' && isRealAllyHeal(s));
    const prots = rest.filter(s => typeof isRealAllyProt === 'function' && isRealAllyProt(s));
    const dmg = rest.filter(s => s.f && s.f.has('damage'));
    const ctrl = rest.filter(s => s.f && (s.f.has('interrupt') || s.f.has('hex_apply') || s.f.has('snare') || s.f.has('knockdown')));
    const res = rest.filter(isHardRes);
    const bat = rest.filter(s => s.f && s.f.has('energy_battery'));
    const buff = rest.filter(s => s.f && !s.f.has('energy_battery') && ((s.r || []).includes('party_buffer') || s.spirit || (s.f.has('party_wide') && !s.f.has('damage'))));
    const minions = rest.filter(s => s.f && s.f.has('minion'));
    const L = {
      heal: heals.length ? 'Keep allies up with ' + names(heals, 2) + '.' : null,
      prot: prots.length ? 'Protect the party with ' + names(prots, 2) + '.' : null,
      dmg: (dmg.length && (!heals.length || role === 'caster' || role === 'physical')) ? 'Deal damage with ' + names(dmg, 2) + '.' : null,
      ctrl: ctrl.length ? 'Control the fight with ' + names(ctrl, 2) + '.' : null,
      bat: bat.length ? 'Feed energy with ' + names(bat, 2) + '.' : null,
      buff: buff.length ? 'Support the party with ' + names(buff, 2) + '.' : null,
      minion: minions.length ? 'Raise and keep minions with ' + names(minions, 2) + '.' : null,
      res: res.length ? 'Bring allies back with ' + names(res, 2) + '.' : null
    };
    const order = {
      healer: ['heal', 'prot', 'res', 'bat', 'buff', 'ctrl', 'dmg'],
      protector: ['prot', 'heal', 'res', 'bat', 'buff', 'ctrl', 'dmg'],
      caster: ['dmg', 'ctrl', 'bat', 'buff', 'heal', 'prot', 'res'],
      physical: ['dmg', 'ctrl', 'buff', 'heal', 'prot', 'res', 'bat'],
      control: ['ctrl', 'dmg', 'bat', 'buff', 'heal', 'prot', 'res'],
      support: ['bat', 'buff', 'heal', 'prot', 'ctrl', 'dmg', 'res'],
      minion: ['minion', 'dmg', 'ctrl', 'heal', 'prot', 'bat', 'res']
    }[role] || ['heal', 'prot', 'dmg', 'ctrl', 'res', 'bat', 'buff'];
    // each skill is named once: it goes to the first line (in this role's order) that it fits
    const pools = { heal: heals, prot: prots, dmg: (dmg.length && (!heals.length || role === 'caster' || role === 'physical')) ? dmg : [], ctrl, bat, buff, minion: minions, res };
    const verb = { heal: 'Keep allies up with ', prot: 'Protect the party with ', dmg: 'Deal damage with ', ctrl: 'Control the fight with ', bat: 'Feed energy with ', buff: 'Support the party with ', minion: 'Raise and keep minions with ', res: 'Bring allies back with ' };
    const keys = order.concat(order.includes('res') ? [] : ['res']);
    for (const k of keys) {
      const pick = (pools[k] || []).filter(s => !named.has(s.n)).slice(0, 2);
      if (!pick.length) continue;
      pick.forEach(s => named.add(s.n));
      lines.push(verb[k] + pick.map(s => s.n).join(' and ') + '.');
    }
    void L;
    return lines.slice(0, 7);
  }
  const STYLE_LABEL = { burning: 'burning', conditions: 'conditions', degen: 'degeneration', hexes: 'hexes', enchant_stack: 'enchantment stacking', enchant_strip: 'enchantment removal', interrupts: 'interrupts', knockdown: 'knockdowns', energy_denial: 'energy denial', energy_engine: 'energy engine', spirits: 'spirits', minions: 'minions', shouts: 'shouts', signets: 'signets', traps: 'traps', pets: 'pet', weapon_spells: 'weapon spells', item_spells: 'item spells', life_steal: 'life stealing', blocking: 'blocking', speed: 'speed', crits: 'critical hits', adrenaline: 'adrenaline', aoe_nuke: 'area damage', spike: 'spike', snares: 'snares', anti_melee: 'anti-melee', anti_caster: 'anti-caster', party_heal: 'party healing', protection: 'protection', cleanse: 'cleansing', corpses: 'corpse use', wards_wells: 'wards and wells', shadow_step: 'shadow stepping', touch: 'touch skills', sacrifice: 'sacrifice', combo_chain: 'combo chain', preparations: 'preparations', multi_target: 'multi-target', holy_smite: 'smiting', bonds: 'bonds', forms: 'forms', resurrection: 'resurrection', armor_debuff: 'armor shredding', daze: 'daze' };
  function barStyle(bar) {
    const th = new Map(); for (const s of bar || []) if (s && s.tg) for (const t of s.tg.theme) th.set(t, (th.get(t) || 0) + 1);
    const top = [...th.entries()].filter(e => e[1] >= 3 && e[0] !== 'resurrection').sort((a, b) => b[1] - a[1]).slice(0, 2).map(e => STYLE_LABEL[e[0]] || e[0]);
    return top.length ? top.join(' + ').replace(/^./, c => c.toUpperCase()) : '';
  }
  const SYN_TEXT = {
    foe_knocked_down: ['Knock foes down with ', ', then hit them with '], foe_burning: ['Set foes on fire with ', ', then use '],
    foe_hexed: ['Hex the target with ', ', then use '], foe_conditioned: ['Put a condition on the target with ', ', then use '],
    self_enchanted: ['Keep ', ' up so it powers '], ally_enchanted: ['Enchant allies with ', ' to power '],
    foe_cracked: ['Crack their armor with ', ', then use '], foe_weak: ['Weaken foes with ', ', then use '],
    foe_bleeding: ['Make foes bleed with ', ', then use '], foe_crippled: ['Cripple foes with ', ', then use '],
    foe_deep_wound: ['Inflict Deep Wound with ', ', then use '], foe_blind: ['Blind foes with ', ', then use '],
    foe_poisoned: ['Poison foes with ', ', then use '], lead: ['Open with ', ', then follow with '], offhand: ['Follow up with ', ', then finish with '],
    dual: ['Use ', ' as your dual attack, then '], spirit: ['Put down ', ' first so it powers '], shouts: ['Use ', ' first so it powers '],
    self_signets: ['Use ', ' first so it powers '], self_stance: ['Enter ', ' before using '], weapon_spell_on: ['Cast ', ' before '],
    minions: ['Raise minions with ', ' before using '], self_conditioned: ['', ' puts a condition on you that powers ']
  };
  function synergyLine(q, ps, st) {
    ps = Array.isArray(ps) ? ps : [ps];
    const t = SYN_TEXT[st] || ['Use ', ' before '];
    const dmg = ps.some(p => p.tg && p.tg.fn.some(f => /^dmg|armor_pen/.test(f)));
    return (t[0] + q.n + t[1] + ps.map(p => p.n).join(' and ') + (dmg ? ' for extra damage' : (ps.length > 1 ? ' for their full effect' : ' for its full effect')) + '.').replace(/^./, c => c.toUpperCase());
  }
  // v420.69.42: every working setup -> payoff pair on a bar: [setup, payoff, state], distinct payoffs, best first.
  function setupPayoffs(bar, max) {
    bar = (bar || []).filter(Boolean);
    const out = [], usedP = new Set(), usedQ = new Set();
    const skip = st => TAG_FIGHT.has(st) || ['self_attacking', 'self_casting', 'pet', 'holding_item'].includes(st);
    for (const p of bar.slice().sort((a, b) => (b.pow || 0) - (a.pow || 0))) {
      if (!p.tg || usedP.has(p.n)) continue;
      for (const st of p.tg.needs) {
        if (skip(st)) continue;
        const qs = bar.filter(x => x !== p && x.tg && tagGives(x).has(st));
        const q = qs.find(x => !usedQ.has(x.n)) || qs[0];
        if (q) { out.push([q, p, st]); usedP.add(p.n); usedQ.add(q.n); break; }
      }
      if (max && out.length >= max) break;
    }
    return out;
  }
  function setupPayoff(bar) {
    bar = (bar || []).filter(Boolean);
    for (const p of bar) {
      if (!p.tg) continue;
      for (const st of p.tg.needs) {
        if (TAG_FIGHT.has(st) || ['self_attacking', 'self_casting', 'lead', 'offhand', 'dual', 'pet'].includes(st)) continue;
        const q = bar.find(x => x !== p && x.tg && tagGives(x).has(st));
        if (q) return [q, p];
      }
    }
    return null;
  }
  const SPIRIT_SPAM_MIN = 3;
  // NB-10 fix 11: Signet of Spirits summons three spirits, so an SoS bar counts as a spirit member
  // even when it only lists one or two binding-ritual skills. Count rituals, not only the .spirit flag.
  function carriesSignetOfSpirits(m) {
    return ((m && m.bar) || []).some(s => s && s.n === 'Signet of Spirits');
  }
  function qualifiesSpirits(m) {
    if (carriesSignetOfSpirits(m)) return true;
    return ((m && m.bar) || []).filter(isSpiritSkill).length >= SPIRIT_MIN;
  }
  function spiritSkillCount(m) {
    const n = (m && m.bar || []).filter(isSpiritSkill).length;
    return carriesSignetOfSpirits(m) ? Math.max(n, SPIRIT_MIN) : n;
  }
  function isSpiritSpammer(m) { return spiritSkillCount(m) >= SPIRIT_SPAM_MIN; }
  function cardRoleOf(m) {
    if (m && m.role) return m.role;
    return barRole((m && m.bar) || []);
  }
  // v420.69-24: heroes 2–8 line up by primary profession only (secondary is ignored).
  // Member 1 (the player) never moves. Ties keep generation order.
  const HERO_PROF_ORDER = ['Warrior', 'Dervish', 'Assassin', 'Paragon', 'Ranger', 'Elementalist', 'Mesmer', 'Necromancer', 'Ritualist', 'Monk'];
  function heroSortBucket(m) {
    const i = HERO_PROF_ORDER.indexOf(m && m.primary);
    return i < 0 ? HERO_PROF_ORDER.length : i;
  }
  // v31 (Aaron): heroes sort by role front to back, then by profession inside a role. Minion masters sit with the
  // Caster Damage group (after the casters). The main Protector / Healer Monks are then moved to the last two slots.
  // v31 per-slot Role picker, in Aaron's order
  // [req 5] The unset role is "Random" (no constraint, the generator picks freely); legacy 'any' is read the same way.
  const ROLE_PICKER = [['random', 'Random'], ['melee', 'Melee Physical'], ['ranged', 'Ranged Physical'], ['caster', 'Caster Damage'], ['control', 'Control'], ['support', 'Utility'], ['protector', 'Protector'], ['healer', 'Healer']];
  const HERO_ROLE_ORDER = ['melee', 'ranged', 'caster', 'minion', 'control', 'support', 'protector', 'healer'];
  function heroRoleBucket(m) {
    let r = displayRole(m);
    if (r === 'utility') r = 'support';
    const i = HERO_ROLE_ORDER.indexOf(r);
    return i < 0 ? HERO_ROLE_ORDER.indexOf('support') : i;
  }
  // v31 (Aaron): the role a finished bar actually plays, read from its skills and its real professions (not the label
  // it was generated under). Healer / Protector only on a Monk primary; Minion master only for a real MM; Physical
  // splits into Melee / Ranged by its weapon attacks (displayRole). A tie keeps the current label.
  function analyzedRole(m) {
    const bar = (m && m.bar) || [];
    if (!bar.length) return m && m.role;
    if (typeof isMinionMaster === 'function' && isMinionMaster(m)) return 'minion';
    let r;
    // v31: a Monk built as Healer / Protector (Team Needs or plan) keeps that label while its bar still meets the floor,
    // so an exact Healer / Protector count is not undone by a 3-vs-4 skill tie-break here.
    if (isMonkPrimary(m) && (m.role === 'healer' || m.role === 'protector') && roleFloorOK(bar, m.role)) return m.role;
    // v420.69.42: a bar built on weapon attacks plays physical, whatever else it carries (a bow bar with two attacks
    // and a preparation was labelled Caster Damage).
    { const atkS = bar.filter(s => s && s.isAttack), atk = atkS.length, prep = bar.filter(s => s && s.f && s.f.has('preparation')).length;
      // E20: attacks that interrupt, knock down, daze or hex are control skills too (Paragon spear control: Stunning
      // Strike, Spear Swipe, Disrupting Throw). A bar that meets the control floor with at least half of its attacks
      // being those is weighed by its skills below instead of always reading physical.
      const ctlBar = roleFloorOK(bar, 'control') && atkS.filter(s => ROLE_FLOOR.control.ok(s)).length * 2 >= atk;
      if (!ctlBar && (atk >= 3 || (atk >= 2 && atk + prep >= 3))) return 'physical'; }
    if (isMonkPrimary(m)) {
      const hOk = roleFloorOK(bar, 'healer'), pOk = roleFloorOK(bar, 'protector');
      if (hOk && pOk) r = roleSkillCount(bar, 'healer') >= roleSkillCount(bar, 'protector') ? 'healer' : 'protector';
      else if (hOk) r = 'healer'; else if (pOk) r = 'protector';
      else { r = barRoleSkippingReserved(bar); }
    } else r = barRoleSkippingReserved(bar);
    if (r === 'minion') r = barRoleSkippingReserved(bar.filter(s => !(s.f && s.f.has('minion')))) || 'caster';
    if (r === 'utility') r = 'support';
    const cur = m.role === 'utility' ? 'support' : m.role;
    const curOk = cur && cur !== r && ROLE_FLOOR[cur] && roleFloorOK(bar, cur) && !((cur === 'healer' || cur === 'protector') && !isMonkPrimary(m)) && !(cur === 'minion' && !isMinionMaster(m));
    // Utility is the leftover tag and a Monk's Healer / Protector floor wins, so neither is kept over a real role.
    // E21: a support bar that meets its floor and has more support skills than the other role's skills stays support.
    const supLead = cur === 'support' && roleSkillCount(bar, 'support') > roleSkillCount(bar, r);
    const keepable = curOk && (cur !== 'support' || supLead) && !(isMonkPrimary(m) && (r === 'healer' || r === 'protector') && cur !== 'healer' && cur !== 'protector');
    if (keepable && roleSkillCount(bar, cur) >= roleSkillCount(bar, r)) return cur;
    return r;
  }
  // v31 (Aaron): ONE final pass on a finished team, just before it is shown / copied / shared: relabel every bar to
  // the role it actually plays, then order heroes 2..N Melee, Ranged, Caster Damage, Control, Utility, main Protector,
  // main Healer (profession order inside a role). Member 1 and hand-picked slots stay put. Used by Generate and Re-roll.
  // NB-10 fix 10: diversify Monk backline secondaries are handled at profession draw;
  // this pass varies elites, caps extra Unyielding Aura unless Force UA asked, and
  // replaces token 0-point caster elites on healers/protectors.
  function diversifyMonkBackline(members, settings, allegiance, skipMember) {
    if (!members) return;
    const forceUA = ((settings && settings.teamNeeds) || {}).forceUA | 0;
    const allowUA = forceUA > 0 ? forceUA : 1;
    const token = (typeof TOKEN_BACKLINE_ELITES !== 'undefined' && TOKEN_BACKLINE_ELITES) ? TOKEN_BACKLINE_ELITES : new Set(['Energy Boon', 'Ward Against Harm', 'Divert Hexes', 'Glyph of Energy', 'Stone Sheath']);
    const isMonkBack = m => m && typeof isMonkPrimary === 'function' && isMonkPrimary(m) && (m.role === 'healer' || m.role === 'protector' || m.requestedRole === 'healer' || m.requestedRole === 'protector');
    const replaceElite = (m, pred) => {
      if (!m || (typeof isBuildLocked === 'function' && isBuildLocked(m))) return false;
      if (skipMember && skipMember(m)) return false;
      const el = (m.bar || []).find(s => s && s.e);
      if (!el || (typeof isLocked === 'function' && isLocked(m, el))) return false;
      if (m.mustElite && el.n === m.mustElite) return false;
      if (el.n === 'Unyielding Aura' && m._forceUA) return false;
      const P = (typeof pool === 'function' ? pool(m) : []).filter(s => s && s.e && !token.has(s.n) && pred(s) && !(s.v && typeof pveAllowed === 'function' && !pveAllowed(m)));
      const pick = P.find(s => s.n !== el.n);
      if (!pick) return false;
      const i = m.bar.findIndex(s => s && s.e);
      if (i < 0) return false;
      m.bar[i] = pick;
      try { if (typeof finalize === 'function') finalize(m, allegiance, settings || {}); } catch (e) { /* keep swap */ }
      return true;
    };
    members.forEach(m => {
      if (!isMonkBack(m)) return;
      const el = (m.bar || []).find(s => s && s.e);
      if (!el) return;
      const wantHeal = m.role === 'healer' || m.requestedRole === 'healer';
      const bad = token.has(el.n) || (wantHeal && el.realAttr && el.realAttr !== 'Healing Prayers' && el.n !== 'Unyielding Aura')
        || (!wantHeal && el.realAttr && el.realAttr !== 'Protection Prayers' && el.n !== 'Unyielding Aura');
      if (bad) replaceElite(m, s => wantHeal ? (s.realAttr === 'Healing Prayers' || s.n === 'Unyielding Aura') : (s.realAttr === 'Protection Prayers' || s.n === 'Unyielding Aura'));
    });
    const uaMembers = members.filter((m, i) => i > 0 && (m.bar || []).some(s => s && s.n === 'Unyielding Aura'));
    uaMembers.sort((a, b) => (b._forceUA ? 1 : 0) - (a._forceUA ? 1 : 0));
    // NB-11 fix 3: an extra UA is only stripped when the party still meets its Resurrection count without it
    // (Healers 2 + Resurrection 2 + Force UA lost two of three resurrections here).
    const resNeed = typeof teamNeedValue === 'function' ? teamNeedValue(effectiveTeamNeeds((settings && settings.teamNeeds) || {}), 'hardRes') : 0;
    const onlyUaRes = m => !(m.bar || []).some(s => s && s.n !== 'Unyielding Aura' && typeof isHardRes === 'function' && isHardRes(s));
    uaMembers.slice(allowUA).forEach(m => {
      if (resNeed > 0 && onlyUaRes(m) && countNeed(members, 'hardRes') - 1 < resNeed) return;
      const wantHeal = m.role === 'healer' || m.requestedRole === 'healer';
      replaceElite(m, s => s.n !== 'Unyielding Aura' && (wantHeal ? s.realAttr === 'Healing Prayers' : s.realAttr === 'Protection Prayers'));
    });
    ['healer', 'protector'].forEach(role => {
      const group = members.filter(m => isMonkBack(m) && (m.role === role || m.requestedRole === role));
      const seen = new Set();
      group.forEach(m => {
        const el = (m.bar || []).find(s => s && s.e);
        if (!el) return;
        if (!seen.has(el.n)) { seen.add(el.n); return; }
        const pred = s => !seen.has(s.n) && s.n !== 'Unyielding Aura' && (role === 'healer' ? s.realAttr === 'Healing Prayers' : s.realAttr === 'Protection Prayers');
        if (replaceElite(m, pred)) {
          const nel = (m.bar || []).find(s => s && s.e);
          if (nel) seen.add(nel.n);
        }
      });
    });
  }
  // NB-11 fixes 3 and 11: after every pass that can rewrite a bar (Monk diversity, forced bars, Force UA), plant any
  // skill need that fell short again. Plants only; never trims, never touches locks, identities' forced skills,
  // frozen (re-roll) members or build-locked bars. Non-backline bars are tried first.
  function topUpSkillNeeds(members, settings, allegiance, frozen, getPool, only) {
    const tn0 = settings && settings.teamNeeds;
    if (!tn0 || !members) return [];
    const tn = effectiveTeamNeeds(tn0);
    const keys = ['hardRes', 'condRemoval', 'hexRemoval', 'interrupts', 'snares', 'speed', 'energy', 'enchantmentRemoval', 'damageProtection', 'healingSupport', 'selfSufficient'];
    const touched = new Set();
    keys.forEach(key => {
      const need = teamNeedValue(tn, key);
      if (need <= 0) return;
      const have = () => countNeed(members, key);
      if (have() >= need) return;
      const def = TEAM_NEED_DEFS[key] || {};
      const skillUnit = def.unit === 'skills', pred = needSkillPred(key);
      const nOn = m => skillUnit && pred ? ((m && m.bar) || []).filter(s => s && pred(s)).length : 0;
      const back = m => m && (m.role === 'healer' || m.role === 'protector');
      // Skill needs: a member that already carries the tool takes the next one first (an interrupt Mesmer gets a
      // second interrupt before a healer gets a token one), up to 4 per bar. Member needs: one plant per member.
      const order = members.map((m, i) => i).filter(i => !(only != null && i !== only))
        .sort((a, b) => (skillUnit ? nOn(members[b]) - nOn(members[a]) : 0) || (back(members[a]) ? 1 : 0) - (back(members[b]) ? 1 : 0) || (members[a].leader ? 1 : 0) - (members[b].leader ? 1 : 0));
      for (let pass = 0; pass < (skillUnit ? 4 : 1) && have() < need; pass++) {
        let progressed = false;
        for (const i of order) {
          if (have() >= need) break;
          const m = members[i];
          if (!m || memberIsManualForNeeds(m, i, frozen) || (!skillUnit && qualifiesNeed(m, key))) continue;
          if (skillUnit && nOn(m) >= 4) continue;
          const was = (m.bar || []).slice();
          const roleWas = m.role;
          if (tryPlantNeedSkill(m, key, allegiance, getPool, skillUnit ? nOn(m) + 1 : null)) {
            // keep an asked Healer / Protector seat: undo a plant that drops that bar below its role floor
            if ((roleWas === 'healer' || roleWas === 'protector') && !roleFloorOK(m.bar, roleWas)) { m.bar = was; continue; }
            touched.add(i); progressed = true;
          } else m.bar = was;
        }
        if (!progressed) break;
      }
      // NB-11 fix 11 follow-up: when no bar can plant the need from its own professions (a 4-member preset whose
      // only free bar is a W/E player and Enchantment Removal is asked), swap a Random secondary on a bar with no
      // forced skills to the profession that brings the need, re-legalize, and plant. Never a user-picked secondary.
      const nudgeSec = (NEED_PROF_NUDGE[key] || {}).secondary;
      if (have() < need && nudgeSec) {
        for (const i of order) {
          if (have() >= need) break;
          const m = members[i];
          if (!m || !m._secFree || memberIsManualForNeeds(m, i, frozen) || memberProfPinned(m) || m.mustElite
            || (m.mustSkills || []).length || (m.lockedNames || []).length || back(m) || (!skillUnit && qualifiesNeed(m, key))) continue;
          if (m.primary === nudgeSec || m.secondary === nudgeSec) continue;
          const snap = { secondary: m.secondary, secMod: m.secMod, bar: (m.bar || []).slice(), role: m.role };
          m.secondary = nudgeSec;
          m.secMod = (settings && settings.secMod === false) ? null : (PRIMARY[nudgeSec] || null);
          try { m.bar = legalizeBar(m, m.bar, null, allegiance, rng(7919 + i), getPool); } catch (e) { m.bar = null; }
          const ok = m.bar && m.bar.length === 8 && tryPlantNeedSkill(m, key, allegiance, getPool, skillUnit ? nOn(m) + 1 : null);
          if (ok) { m.role = barRole(m.bar); touched.add(i); }
          else Object.assign(m, snap);
        }
      }
    });
    touched.forEach(i => { try { finalize(members[i], allegiance, settings); } catch (e) { /* keep planted bar */ } });
    return [...touched];
  }
  // NB-11 fix 14: a main attribute the search only tried is cleared at the end of every Generate path, and a
  // non-user preference on a secondary line, or one with no points, never reaches the card.
  function clearStalePrefs(members) {
    (members || []).forEach(m => {
      if (!m) return;
      if (!m._userPref && m.preferredMainAttr) {
        const own = (C.PROF_ATTRS[m.primary] || []).includes(m.preferredMainAttr);
        const rank = ((m.attrs || []).find(a => a && a[0] === m.preferredMainAttr) || [0, 0])[1] | 0;
        const mmKeep = m.preferredMainAttr === 'Death Magic' && rank > 0;
        if (m._gaPref && !mmKeep) m.preferredMainAttr = null;
        else if ((!own || rank <= 0) && !mmKeep) m.preferredMainAttr = null;
      }
      delete m._gaPref;
    });
  }
  // NB-11 fix 17: a card note when the elite or most skills come from the secondary profession.
  function secondaryHeavyNote(m) {
    if (!m || !m.secondary || m.secondary === 'None') return null;
    const bar = (m.bar || []).filter(Boolean);
    const sec = bar.filter(s => s.p === m.secondary).length;
    const el = bar.find(s => s.e);
    const elSec = !!(el && el.p === m.secondary);
    if (sec >= 5 || (elSec && sec >= 4)) return 'Mostly ' + m.secondary + ' (secondary) skills: ' + sec + ' of 8' + (elSec ? ', elite included' : '') + '.';
    if (elSec) return 'The elite (' + el.n + ') is from the secondary profession (' + m.secondary + ').';
    return null;
  }
  function finalizeTeam(members, settings) {
    const relabeled = [];
    (members || []).forEach((m, i) => {
      if (!m || !(m.bar || []).length) return;
      const userRole = m.roleSource === 'user' && m.requestedRole && m.requestedRole !== 'any' && m.requestedRole !== 'random';
      if (userRole) {
        const want = m.requestedRole;
        let keep = want;
        if (want === 'utility' || want === 'support') keep = 'support';
        else if (want === 'melee' || want === 'ranged') { keep = 'physical'; m.physKind = m.physKind || want; }
        if (m.role !== keep) relabeled.push({ member: i, from: m.role, to: keep });
        m.role = keep;
      } else {
        const r = analyzedRole(m);
        if (r && r !== m.role && !(m.role === 'utility' && r === 'support') && !(m.role === 'support' && r === 'caster')) {
          relabeled.push({ member: i, from: m.role, to: r }); m.role = r;
        }
      }
      if (m.role === 'physical') m.physKind = physKindOf(m) || m.physKind || null;
    });
    const arranged = orderPartyHeroes(members, settings);
    return { members: arranged.members, order: arranged.order, relabeled: relabeled.map(x => Object.assign(x, { member: arranged.order.indexOf(x.member) })) };
  }
  // [req 9] Party line order for heroes (members 2..N; member 1, the player, never moves):
  //   0 Frontline  - Warrior / Dervish / Assassin / Paragon primaries. The four are EQUALS (no profession outranks
  //                  another); heroes sharing one of these primaries sit next to each other. A melee Physical hero of
  //                  another primary (e.g. a melee Ranger) also stands in the frontline, after the W/D/A/P groups.
  //   1 Ranged Physical (bow / spear Physical) - always right after the frontline.
  //   2 Caster Damage (Minion masters count here)
  //   3 Control   4 Utility   5 Protection   6 Healer (backline last)
  const FRONTLINE_PROFS = new Set(['Warrior', 'Dervish', 'Assassin', 'Paragon']);
  const HERO_LINE_ORDER = ['frontline', 'ranged', 'caster', 'control', 'support', 'protector', 'healer'];
  function heroLineBucket(m) {
    if (!m) return HERO_LINE_ORDER.indexOf('support');
    if (FRONTLINE_PROFS.has(m.primary)) return 0;
    let r = displayRole(m);
    if (r === 'utility') r = 'support';
    if (r === 'melee') return 0;
    if (r === 'minion') r = 'caster';
    const i = HERO_LINE_ORDER.indexOf(r);
    return i < 0 ? HERO_LINE_ORDER.indexOf('support') : i;
  }
  function orderPartyHeroes(members, settings) {
    const list = members || [];
    const n = list.length;
    if (n <= 2) return { members: list.slice(), order: list.map((_, i) => i) };
    if (settings && (settings.pinHeroOrder || settings.keepHeroOrder)) {
      return { members: list.slice(), order: list.map((_, i) => i) };
    }
    const pinned = new Set([0]);
    for (let i = 1; i < n; i++) if (list[i] && list[i]._pinSlot) pinned.add(i);
    const holes = [], movers = [];
    for (let i = 1; i < n; i++) {
      if (pinned.has(i)) continue;
      holes.push(i);
      movers.push(i);
    }
    // Frontline: equal professions, grouped. Each primary group is placed where its first hero was generated (generation
    // order is random), W/D/A/P groups before other melee primaries. Other lines: profession order, then generation order.
    const firstOf = {};
    movers.forEach(i => { const p = list[i] && list[i].primary; if (heroLineBucket(list[i]) === 0 && firstOf[p] == null) firstOf[p] = i; });
    const frontKey = i => (FRONTLINE_PROFS.has(list[i].primary) ? 0 : 100) + firstOf[list[i].primary];
    movers.sort((a, b) => {
      const ba = heroLineBucket(list[a]), bb = heroLineBucket(list[b]);
      if (ba !== bb) return ba - bb;
      if (ba === 0) return frontKey(a) - frontKey(b) || a - b;
      return heroSortBucket(list[a]) - heroSortBucket(list[b]) || a - b;
    });
    const order = new Array(n);
    for (let i = 0; i < n; i++) if (pinned.has(i)) order[i] = i;
    holes.forEach((hole, k) => { order[hole] = movers[k]; });
    return { members: order.map(i => list[i]), order: order };
  }
  // v31: where the main Protector / Healer Monks ended up versus Aaron's rule (last slots), and why.
  function backlineSlots(members) {
    const ms = members || [], n = ms.length;
    const lastOf = role => { for (let i = n - 1; i > 0; i--) if (ms[i] && ms[i].primary === 'Monk' && ms[i].role === role) return i; return -1; };
    const prot = lastOf('protector'), heal = lastOf('healer'); // extra Monks of the same role sit just before
    const want = {};
    if (heal > 0) want.healer = n - 1;
    if (prot > 0) want.protector = heal > 0 ? n - 2 : n - 1;
    const notes = [];
    if (heal > 0 && heal !== want.healer) notes.push('Main Healer is in slot ' + (heal + 1) + ', not ' + (want.healer + 1) + (ms[heal]._pinSlot ? ' (hand-picked slot)' : (ms[want.healer] && ms[want.healer]._pinSlot ? ' (slot ' + (want.healer + 1) + ' is hand-picked)' : '')) + '.');
    if (prot > 0 && prot !== want.protector) notes.push('Main Protector is in slot ' + (prot + 1) + ', not ' + (want.protector + 1) + (ms[prot]._pinSlot ? ' (hand-picked slot)' : (ms[want.protector] && ms[want.protector]._pinSlot ? ' (slot ' + (want.protector + 1) + ' is hand-picked)' : '')) + '.');
    return { protector: prot, healer: heal, want, ok: !notes.length, notes };
  }
  // Move a hero (index >= 1). Member 1 (the player) stays first and cannot be dragged.
  function reorderHeroes(list, from, to) {
    const out = (list || []).slice();
    if (!out.length) return out;
    if (from === to) return out;
    if (from === 0 || to === 0) return out;
    if (from < 1 || to < 1 || from >= out.length || to >= out.length) return out;
    const item = out.splice(from, 1)[0];
    out.splice(to, 0, item);
    return out;
  }
  function applyHeroOrder(list, order) {
    if (!list || !order || list.length !== order.length) return list;
    return order.map(i => list[i]);
  }
  function remapLabelsAfterOrder(text, order) {
    if (!text || !order) return text;
    const inv = [];
    order.forEach((old, neu) => { inv[old] = neu; });
    return String(text).replace(/Party member (\d+) · (Player|Hero)/g, (all, n) => {
      const neu = inv[+n - 1];
      return neu == null ? all : memberLabel(neu);
    });
  }
  // ---------- v420.69-25: validator, display scores, genetic algorithm ----------
  const ATTR_MAX_BASE = 12;
  const ATTR_POINT_BUDGET = 200;
  const ATTR_TABLE = {};
  for (const p of PROFS) {
    const list = (C.PROF_ATTRS[p] || []).map((name, i) => ({ name, maxBase: ATTR_MAX_BASE, isPrimary: i === 0 }));
    ATTR_TABLE[p] = { primary: list[0] && list[0].name, attributes: list };
  }
  const GA = {
    // Sized for a phone-class budget of about 4s (Node measured ~2s at these counts).
    // 32 + 29*40 = 1,192 team evaluations, about 9,500 bar evaluations.
    pop: 32, gens: 40, tournament: 4, elite: 3, crossover: 0.8, mutateSkill: 0.10,
    rerollPop: 16, rerollGens: 24, polishTries: 6, rawScoreLo: -40, rawScoreHi: 65 /* NB-14 scoring fix 4: widened from -10..70 (raw -45..60 seen) */
  };
  function hiddenSeed() {
    try {
      if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        const a = new Uint32Array(2);
        crypto.getRandomValues(a);
        return a[0] * 4294967296 + (a[1] >>> 0);
      }
    } catch (e) { /* fall through */ }
    return Date.now() * 1000 + Math.floor(Math.random() * 1000);
  }
  // Map the existing evaluateBar raw score onto 1–10, preserving relative quality.
  function mapBarScore(raw) {
    const t = (Number(raw) - GA.rawScoreLo) / (GA.rawScoreHi - GA.rawScoreLo);
    const v = 1 + 9 * Math.max(0, Math.min(1, t));
    return Math.round(v * 10) / 10;
  }
  // NB-14 scoring fix 4: same line, no clamp, for the GA fitness (a catastrophic bar is worse than a merely bad one).
  function mapBarScoreLinear(raw) { return 1 + 9 * (Number(raw) - GA.rawScoreLo) / (GA.rawScoreHi - GA.rawScoreLo); }
  // NB-14 scoring fix 5: the team headline is the average build score (1-10); the old sum+coverage is kept as legacyTotal.
  function teamScoreMax(n) { return 10; }
  function legacyTeamScoreMax(n) { return ((n | 0) * 10) + 20; }
  function coverageReward(members, tn) {
    members = members || [];
    // When the user set a Healer or Protector count, do not also reward "has a heal/prot
    // skill" in the core coverage term — that implicit bonus stacked with the requirement
    // and could push a second healer. Unset counts (0 = off) keep the old core dimensions.
    const askedHeal = !!(tn && (tn.healers | 0) > 0);
    const askedProt = !!(tn && (tn.protectors | 0) > 0);
    const core = [];
    if (!askedHeal) core.push(members.some(m => (m.bar || []).some(s => typeof isRealAllyHeal === 'function' && isRealAllyHeal(s))));
    core.push(members.some(m => (m.bar || []).some(s => s && s.f && s.f.has('energy_battery'))));
    if (!askedProt) core.push(members.some(m => (m.bar || []).some(s => typeof isRealAllyProt === 'function' && isRealAllyProt(s))));
    // Removal: a cleanse or hex removal that can help a teammate. A lone bar has no teammates, so any removal counts.
    const solo = members.length < 2;
    core.push(members.some(m => (m.bar || []).some(s => solo ? (skillFlagHas(s, 'condition_removal') || skillFlagHas(s, 'hex_removal')) : (isTeamCondRemoval(s) || isTeamHexRemoval(s)))));
    core.push(members.some(m => (m.bar || []).some(s => s && s.f && s.f.has('damage'))));
    core.push(members.some(m => (m.bar || []).some(s => s && s.f && (s.f.has('interrupt') || s.f.has('hex_apply') || s.f.has('snare') || s.f.has('knockdown')))));
    const coreAvg = core.reduce((a, b) => a + (b ? 1 : 0), 0) / Math.max(1, core.length);
    let needAvg = coreAvg;
    if (tn && typeof teamNeedsCoverage === 'function') {
      const cov = teamNeedsCoverage(members, tn);
      const req = (cov.items || []).filter(it => it.need > 0);
      if (req.length) needAvg = req.reduce((a, it) => a + Math.min(1, it.have / Math.max(1, it.need)), 0) / req.length;
    }
    return Math.round((0.6 * coreAvg + 0.4 * needAvg) * 20 * 10) / 10;
  }
  // NB-14 scoring fix 5: "Needs met k/n" chip = the team basics (a heal, a battery, protection, condition/hex removal,
  // damage, control) plus every Team Need the user asked for. Replaces the near-constant +20 coverage term.
  // Team Needs (12-11): "Needs met" counts only the Team Needs rows the user set. The team basics it also used to
  // count (a heal, an energy battery, protection, removal, damage, control) are listed under Analysis > Gaps instead,
  // so every row can say Met while the line says 12/13 no more.
  function teamNeedsChip(members, tn) {
    members = members || [];
    const checks = [];
    if (tn && typeof teamNeedsCoverage === 'function') {
      (teamNeedsCoverage(members, tn).items || []).filter(it => it.need > 0).forEach(it => checks.push({ label: it.label + ' ' + it.have + '/' + it.need, ok: !!it.ok, asked: true }));
    }
    const met = checks.filter(c => c.ok).length;
    return { met, total: checks.length, missing: checks.filter(c => !c.ok).map(c => c.label) };
  }
  function teamScoreParts(members, tn) {
    const n = (members || []).length;
    const scores = (members || []).map(m => {
      if (typeof m.score === 'number' && m.score >= 1 && m.score <= 10) return m.score;
      return mapBarScore(m.rawScore != null ? m.rawScore : (m.score || 0));
    });
    const sum = Math.round(scores.reduce((a, b) => a + b, 0) * 10) / 10;
    const coverage = coverageReward(members, tn);
    const avg = n ? Math.round((sum / n) * 10) / 10 : 0;
    const chip = teamNeedsChip(members, tn);
    return { sum, coverage, total: avg, avg, max: teamScoreMax(n), scores,
      needsMet: chip.met, needsTotal: chip.total, needsMissing: chip.missing,
      legacyTotal: Math.round((sum + coverage) * 10) / 10, legacyMax: legacyTeamScoreMax(n) };
  }
  // ONE validator used by generation, Customize, import and tests.
  // NB-10 fix 4: a profession skill with invested 0 is illegal unless the weapon handle
  // covers the secondary inherent (+5). Title skills are exempt. Missing elites are errors.
  function investedRank(m, attr) {
    if (!m || !attr) return 0;
    const e = (m.attrs || []).find(x => x[0] === attr);
    return e ? (e[1] | 0) : 0;
  }
  // v420.69.42: the weapon grip gives +5 to the secondary's primary attribute for free; skills in that line need no
  // points, so they don't count as an extra attribute line.
  function gripLine(m, attr) { return !!(m && m.secMod && attr && attr === m.secMod && !((m.attrs || []).some(a => a && a[0] === attr && a[1] > 0))); }
  // skills that make use of the grip: they're in the grip's line, or they gain from its built-in effect
  function usesGrip(m, s) { return !!(m && m.secMod && s && ((s.realAttr === m.secMod && s.p === m.secondary) || modSkillBonus(m, s) > 0 || modLoadMul(m, s) < 1)); }
  function attrCoveredByHandle(m, attr) {
    if (!m || !attr || !m.secMod || m.secMod !== attr) return false;
    const secAll = m.secondary && m.secondary !== 'None' ? (C.PROF_ATTRS[m.secondary] || []) : [];
    return attr === (secAll[0] || null);
  }
  function isUnfundedProfessionSkill(m, s) {
    if (!s || !s.realAttr || s.title) return false;
    if (attrCoveredByHandle(m, s.realAttr)) return false;
    return investedRank(m, s.realAttr) <= 0;
  }
  function unfundedProfessionSkills(m) {
    return ((m && m.bar) || []).filter(s => isUnfundedProfessionSkill(m, s));
  }
  function barHasElite(m) {
    return ((m && m.bar) || []).some(s => s && s.e);
  }
  function fundedAttrsOf(m) {
    const set = new Set((m.attrs || []).filter(a => a && a[1] > 0).map(a => a[0]));
    if (m && m.secMod && attrCoveredByHandle(m, m.secMod)) set.add(m.secMod);
    return set;
  }
  function tryFundAttr(m, attr, minRank) {
    if (!m || !attr) return;
    const min = minRank != null ? minRank : 8;
    const secAll = m.secondary && m.secondary !== 'None' ? (C.PROF_ATTRS[m.secondary] || []) : [];
    // The secondary inherent handle is +5; skip only when that already meets the requested floor.
    if (min <= 5 && attr === (secAll[0] || null)) return;
    const w = typeof attrWeights === 'function' ? attrWeights(m, m.bar || []) : {};
    const floors = typeof attrProtectFloors === 'function' ? attrProtectFloors(m, m.bar || []) : {};
    m.attrs = raiseAttrTo(m.attrs || [], attr, min, w, floors);
  }
  function repairUnfundedAndElite(m) {
    if (!m || (typeof isBuildLocked === 'function' && isBuildLocked(m)) || !(m.bar || []).length) return;
    let changed = false;
    for (const s of m.bar) {
      if (isUnfundedProfessionSkill(m, s) || (s && s.e && s.realAttr && !eliteWorksAtZero(s) && investedRank(m, s.realAttr) < ELITE_RANK_MIN && !s.title)) {
        const before = investedRank(m, s.realAttr);
        tryFundAttr(m, s.realAttr, s.e && !eliteWorksAtZero(s) ? ELITE_RANK_MIN : 8);
        if (investedRank(m, s.realAttr) > before) changed = true;
      }
    }
    const P = (typeof pool === 'function') ? pool(m) : [];
    const pickReplacement = (wantElite, avoidName) => {
      const funded = fundedAttrsOf(m);
      const names = new Set((m.bar || []).map(s => s && s.n));
      return P.find(x => x && x.n !== avoidName && !names.has(x.n)
        && (wantElite ? x.e : !x.e)
        && !(x.v && typeof pveAllowed === 'function' && !pveAllowed(m))
        && (!x.realAttr || x.title || funded.has(x.realAttr) || attrCoveredByHandle(m, x.realAttr)));
    };
    const lockedOrMust = s => !s || (typeof isLocked === 'function' && isLocked(m, s))
      || (m.mustSkills && m.mustSkills.includes(s.n))
      || (m.mustElite && s.n === m.mustElite);
    // NB-12: a secondary-inherent elite cannot be funded; swap it for a fundable elite.
    for (let i = 0; i < m.bar.length; i++) {
      const s = m.bar[i];
      if (!s || !s.e || lockedOrMust(s) || eliteAttrInvestable(m, s)) continue;
      const rest = m.bar.filter((_, j) => j !== i);
      const rep = (P || []).find(x => x && x.e && x.n !== s.n && eliteAttrInvestable(m, x) && eliteViable(x)
        && !(x.v && typeof pveAllowed === 'function' && !pveAllowed(m))
        && !rest.some(y => y && y.n === x.n));
      if (rep) { m.bar[i] = rep; changed = true; }
    }
    for (let i = 0; i < m.bar.length; i++) {
      const s = m.bar[i];
      if (!isUnfundedProfessionSkill(m, s) || lockedOrMust(s)) continue;
      const rep = pickReplacement(!!s.e, s.n);
      if (rep) { m.bar[i] = rep; changed = true; }
    }
    if (!barHasElite(m)) {
      let idx = -1;
      for (let i = m.bar.length - 1; i >= 0; i--) {
        const s = m.bar[i];
        if (lockedOrMust(s) || (s && s.e)) continue;
        idx = i; break;
      }
      const el = pickReplacement(true, idx >= 0 && m.bar[idx] ? m.bar[idx].n : '');
      if (el && idx >= 0) { m.bar[idx] = el; changed = true; }
      else if (el && m.bar.length < 8) { m.bar.push(el); changed = true; }
    }
    if (changed && typeof solveAttributes === 'function') m.attrs = solveAttributes(m, m.bar);
  }
  function validateBar(m, idx) {
    const errors = [];
    const bar = (m && m.bar) || [];
    const isPlayer = (idx | 0) === 0 || !!(m && m.leader);
    const seen = new Set();
    for (const s of bar) {
      if (!s || !s.n) continue;
      if (seen.has(s.n)) errors.push('duplicate skill ' + s.n);
      seen.add(s.n);
    }
    { const up = upkeepIssue(m, bar.filter(Boolean)); if (up && up.level === 'error') errors.push(up.text); }
    const elites = bar.filter(s => s && s.e);
    if (elites.length > 1) errors.push('more than 1 elite (' + elites.map(s => s.n).join(', ') + ')');
    for (const s of bar) {
      if (!s) continue;
      if (isBanned(s) || s.n === 'Resurrection Signet') errors.push(s.n + ' is banned');
      if (s.p && s.p !== 'Common' && s.p !== m.primary && s.p !== m.secondary) {
        errors.push(s.n + ' is a ' + s.p + ' skill on a ' + m.primary + '/' + (m.secondary || 'x') + ' bar');
      }
      if (s.v && !m.allowPveOnly && !(m._pveLock && isLocked(m, s))) errors.push(s.n + ' is PvE-only');
    }
    const pve = bar.filter(s => s && s.v);
    if (pve.length > MAX_PVE) errors.push(pve.length + ' PvE-only skills (max ' + MAX_PVE + ')');
    if (m && m.attrs && m.attrs.length) {
      const used = barUsedAttrs(m, bar);
      const prim = new Set(C.PROF_ATTRS[m.primary] || []);
      const secAll = m.secondary && m.secondary !== 'None' ? (C.PROF_ATTRS[m.secondary] || []) : [];
      const secPrimary = secAll[0] || null;
      let pts = 0;
      for (const [a, v] of m.attrs) {
        if (a === secPrimary) {
          if (v > 0) errors.push('points in ' + a + ', the secondary profession\'s primary attribute');
        } else if (!prim.has(a) && !secAll.includes(a)) {
          errors.push(a + ' is not a ' + m.primary + '/' + (m.secondary || 'x') + ' attribute');
        }
        if (v > ATTR_MAX_BASE) errors.push(a + ' base rank ' + v + ' (max ' + ATTR_MAX_BASE + ')');
        if (v > 0 && used && !used.has(a) && a !== secPrimary && a !== (C.PROF_ATTRS[m.primary] || [])[0]) errors.push('points in unused attribute ' + a); // a primary attribute always does something
        pts += (C.COST[Math.max(0, Math.min(ATTR_MAX_BASE, v | 0))] || 0);
      }
      if (pts > ATTR_POINT_BUDGET) errors.push(pts + ' attribute points (max ' + ATTR_POINT_BUDGET + ')');
      for (const s of bar) {
        if (isUnfundedProfessionSkill(m, s)) errors.push((s.n || 'skill') + ' is a 0-point ' + s.realAttr + ' skill');
      }
    }
    if (!bar.filter(s => s && s.e).length && bar.filter(Boolean).length) errors.push('no elite');
    return { ok: !errors.length, errors };
  }
  function validateParty(members) {
    const errors = [];
    (members || []).forEach((m, i) => {
      (validateBar(m, i).errors || []).forEach(e => errors.push(memberLabel(i) + ': ' + e));
    });
    return { ok: !errors.length, errors };
  }
  // [req 6] Locks are authoritative. Every lock that the game itself allows is placed and then kept by every later pass
  // (see enforceLocksFinal). A lock is only left out when the game makes it impossible (unknown skill, the banned
  // Resurrection Signet, a skill of another profession than the slot's, a second elite, more than 3 PvE-only skills);
  // each of those is reported in plan.dropped and as a "Lock not kept" warning, never skipped silently.
  // A locked PvE-only skill on a hero whose PvE toggle is off is KEPT (the lock is the user's explicit pick).
  function coerceLockPlan(m, allegiance) {
    const items = parseLockItems(m.lockedNames || m.locked || []);
    const warnings = [], picked = [], usedSlot = new Set(), usedName = new Set(), dropped = [];
    const drop = (n, why) => { dropped.push({ n, why }); warnings.push('Lock not kept: ' + n + ' (' + why + ').'); };
    for (const item of items) {
      if (usedName.has(item.n)) { warnings.push(item.n + ' was locked more than once (kept once).'); continue; }
      const s = findNamedSkill(item.n, m, allegiance);
      if (!s) { drop(item.n, 'unknown skill'); continue; }
      if (isBanned(s)) { drop(s.n, 'this skill is never brought'); continue; }
      if (![m.primary, m.secondary, 'Common'].includes(s.p)) {
        drop(s.n, 'a ' + s.p + ' skill cannot go on a ' + m.primary + '/' + (m.secondary || 'x') + ' bar; pick a ' + s.p + ' primary or secondary for this slot');
        continue;
      }
      if (s.v && !pveAllowed(m)) {
        if (picked.filter(p => p.s.v).length >= MAX_PVE) { drop(s.n, 'more than ' + MAX_PVE + ' PvE-only skills'); continue; }
        m._pveLock = true; // kept: a lock wins over the hero's PvE toggle (only the locked PvE skill is allowed)
      }
      usedName.add(item.n);
      let slot = item.slot;
      if (slot != null && (slot < 0 || slot > 7 || usedSlot.has(slot))) {
        warnings.push(s.n + ' could not keep slot ' + (slot + 1) + ' and was moved.');
        slot = null;
      }
      if (slot == null) {
        if (s.e && !usedSlot.has(0)) slot = 0;
        else { for (let i = 0; i < 8; i++) if (!usedSlot.has(i)) { slot = i; break; } }
      }
      if (slot == null) { drop(s.n, 'no free slot among the other locks'); continue; }
      usedSlot.add(slot);
      picked.push({ s, slot });
    }
    const elites = picked.filter(p => p.s.e);
    if (elites.length > 1) {
      const keep = elites[0];
      for (const extra of elites.slice(1)) {
        drop(extra.s.n, 'only one elite per bar; ' + keep.s.n + ' is locked too');
        const ix = picked.indexOf(extra);
        if (ix >= 0) picked.splice(ix, 1);
      }
    }
    return { placed: picked, warnings, dropped };
  }
  // [req 6] Last line of defence, run after every need / role / legality pass and before ordering: every placed lock
  // is back in its exact slot. Returns how many locks had to be restored (expected 0; a non-zero count means some
  // pass touched a lock and is reported in result.lockRepairs).
  function enforceLocksFinal(members, plans, allegiance, frozen, only, getPool, settings) {
    let repaired = 0;
    members.forEach((m, i) => {
      if (!m || !m.bar || (frozen && frozen.has(i)) || (only != null && i !== only)) return;
      if (m._poolHold) return;
      const plan = plans && plans[i];
      if (!plan || !plan.placed || !plan.placed.length) return;
      let changed = false;
      const bar = m.bar.slice();
      while (bar.length < 8) bar.push(null);
      for (const p of plan.placed) {
        if (bar[p.slot] && bar[p.slot].n === p.s.n) continue;
        const at = bar.findIndex(s => s && s.n === p.s.n);
        if (at >= 0) { const t = bar[p.slot]; bar[p.slot] = bar[at]; bar[at] = t; }
        else {
          if (p.s.e) bar.forEach((s, j) => { if (s && s.e && !plan.placed.some(q => q.s.n === s.n)) bar[j] = null; });
          bar[p.slot] = p.s;
        }
        changed = true; repaired++;
      }
      if (!changed) return;
      const P = (getPool || getDefaultPool)(m, allegiance);
      for (let j = 0; j < 8; j++) {
        if (bar[j]) continue;
        const rest = bar.filter(Boolean);
        bar[j] = P.find(s => !s.e && !rest.some(x => x.n === s.n) && legalAdd(m, rest, s, allegiance)) || null;
      }
      m.bar = bar.filter(Boolean);
      try { finalize(m, allegiance, settings || {}); } catch (e) { /* keep the restored bar */ }
    });
    return repaired;
  }
  function reseatLockPlan(bar, plan) {
    if (!plan || !plan.placed || !plan.placed.length) return bar;
    const next = (bar || []).slice();
    while (next.length < 8) next.push(null);
    for (const p of plan.placed) {
      const at = next.findIndex(s => s && s.n === p.s.n);
      if (at === p.slot) continue;
      if (at >= 0) { const tmp = next[p.slot]; next[p.slot] = next[at]; next[at] = tmp; }
      else next[p.slot] = p.s;
    }
    return next;
  }
  function pickWeighted(cands, R, weightFn) {
    if (!cands.length) return null;
    if (cands.length === 1) return cands[0];
    let tot = 0;
    const w = cands.map(s => { const v = Math.max(0.05, weightFn(s)); tot += v; return v; });
    let x = R() * tot;
    for (let i = 0; i < cands.length; i++) { x -= w[i]; if (x <= 0) return cands[i]; }
    return cands[cands.length - 1];
  }
  function getDefaultPool(m, allegiance) {
    return pool(m).filter(s => !s.k || allegiance !== undefined);
  }
  // Sample first, then fall back to a full filter, so fills and mutations stay weighted without scanning the whole pool every time.
  function pickLegalWeighted(P, m, rest, allegiance, R, eliteMode) {
    if (!P || !P.length) return null;
    const ok = s => s && (eliteMode === 'any' || (eliteMode === 'elite' ? s.e : !s.e)) && legalAdd(m, rest, s, allegiance);
    const adrN = adrenalCount(rest);
    const wt = s => skillWeight(s, m) * adrenalPickMul(m, adrN, s); // A9
    const hit = [];
    const n = P.length;
    for (let t = 0; t < 20 && hit.length < 8; t++) {
      const s = P[(R() * n) | 0];
      if (ok(s) && !hit.includes(s)) hit.push(s);
    }
    if (hit.length) return pickWeighted(hit, R, wt);
    const all = P.filter(ok);
    return all.length ? pickWeighted(all, R, wt) : null;
  }
  const UA_BAR_BONUS = 4, UA_RES_NEED_BONUS = 10;
  const NEED_BIAS_W = +((typeof process !== 'undefined' && process.env && process.env.GW_NEED_BIAS) || 2.5);
  const isBacklineMember = m => !!(m && (m.primary === 'Monk' || m.secondary === 'Monk') && ['healer', 'protector'].includes(m.requestedRole || m.identityRole || m.plannedRole || m.role));
  function skillWeight(s, m) {
    let w = 1;
    if (s.e) w += 1.2;
    if (s.f) {
      if (s.f.has('damage')) w += 0.8;
      if (s.f.has('condition_removal') || s.f.has('hex_removal')) w += 0.7;
      if (s.f.has('energy_battery')) w += 0.7;
      if (s.f.has('interrupt') || s.f.has('hex_apply')) w += 0.5;
    }
    if (isHardRes(s)) w += 0.4;
    const want = (m && (m.requestedRole || m.identityRole)) || null;
    const heal = typeof isRealAllyHeal === 'function' && isRealAllyHeal(s);
    const prot = typeof isRealAllyProt === 'function' && isRealAllyProt(s);
    if (want === 'healer') { if (heal) w += 3.5; }
    else if (want === 'protector') { if (prot) w += 3.5; }
    else if (want === 'physical') { if (s.isAttack) w += 2.8; }
    else if (want === 'caster') { if (!s.isAttack && s.f && (s.f.has('damage') || s.f.has('degen_apply'))) w += 2.8; }
    else if (want === 'control') { if (typeof isDedicatedControl === 'function' && isDedicatedControl(s)) w += 2.8; }
    else if (want === 'support') { if (fit(s, 'support') >= 1.5) w += 2.8; }
    else if (want === 'minion') { if (isMinionMaking(s)) w += 3; }
    else {
      // Unset slot role: keep a mild generic heal/prot bias only when the party did not
      // already set an exact Healer/Protector count (that count must not stack).
      if (heal && !m._suppressHealBias) w += 1;
      if (prot && !m._suppressProtBias) w += 1;
    }
    if (m && m.mustElite && s.n === m.mustElite) w += 8;
    if (m && m.mustSkills && m.mustSkills.includes(s.n)) w += 5;
    // v420.69.42: an idea bar leans toward what the idea says the rest of the bar should cover, and any bar leans
    // toward its secondary's splash skills (1-2 skills worth bringing as that secondary) that suit its role.
    if (m && m._ideaFill && s.tg && s.tg.fn && s.tg.fn.some(f => m._ideaFill.includes(f))) w += IDEA_FILL_W;
    if (m && IDEAS && s.p === m.secondary) { const sp = IDEAS.splash.get(m.secondary), r = sp && sp.get(s.n); if (r && (r.has('*') || !(m.requestedRole || m.identityRole) || r.has(m.requestedRole || m.identityRole))) w += SPLASH_W; }
    // [req 2] GA need bias: while the team is short on a Team Need, skills that supply it are drawn more often, so the
    // GA builds bars around the needs instead of a pass rewriting the winning bars afterwards.
    if (m && m._needBias && m._needBias.length) { for (const pr of m._needBias) if (pr(s)) { w += NEED_BIAS_W; break; } }
    // [req 8] Unyielding Aura is the best res for hero AI (cast + cancel = full Health/Energy res for 5 Energy). It is an
    // ELITE, so it is only boosted when it does not crowd out a bar's own elite for nothing: strongly when this hero is
    // forced to carry it (Force UA on Backline), clearly while the team still needs a res, and mildly on a backline
    // (Healer / Protector) Monk whose elite slot is open (the elite is only drawn when no lock / identity elite holds it).
    if (m && s.n === 'Unyielding Aura') {
      if (m._forceUA) w += 12;
      else if (m._resNeed) w += 3;
      else if (isBacklineMember(m)) w += 1;
    }
    if (m && m.preferredMainAttr && s.realAttr === m.preferredMainAttr) {
      w += m._userPref ? 5 : 1.5;
      if (s.e && m._userPref) w += 3;
    }
    if (m && m._weaponLine && skillMatchesWeapon(s, m._weaponLine)) w += 2.5;
    if (m && m.secMod && usesGrip(m, s) && !(m._ideaLine && gripRankPoor(m, s))) w += (s.realAttr === m.secMod ? 1.2 : 0.8); // v420.69.42: make use of the free +5 from the grip (A6: not for idea-bar skills weak at rank 5)
    if (m && s.realAttr && skillScaleKind(s) !== 'strong') {
      const bar = m.bar || [];
      if (!bar.some(x => x && x.realAttr === s.realAttr)) w = Math.max(0.15, w * 0.25);
    }
    if (m && m.identity === 'discord' && s.n === 'Discord') w += 8;
    if (m && m.identity === 'channeling' && s.spirit && s.realAttr === 'Channeling Magic') w += 3;
    if (m && m.identity === 'communing' && s.spirit && (s.realAttr === 'Communing' || s.n === 'Soul Twisting')) w += 3;
    if (m && m.identity === 'naturespirits' && s.spirit) w += 3;
    if (m && m.identity === 'hexer' && s.f && s.f.has('hex_apply')) w += 3;
    // NB-11 fix 2: soft backline steering for a planned Healer / Protector slot when the user left both counts at 0.
    if (m && m._softBackline && !(m.requestedRole || m.identityRole)) {
      if (m._softBackline === 'healer' ? heal : prot) w += 2.5;
      else if (heal || prot) w += 1;
    }
    if (m && s.p) {
      // NB-11 fix 1 / NB-12: primary skills are drawn a little more often (+0.6). A secondary-profession elite is
      // allowed when it fits the bar (role weights above); no general suppression. Hero-AI Assassin heroes still
      // prefer an Assassin elite, because dagger chains are filtered and the bar should stay Assassin.
      const userLine = m._userPref && m.preferredMainAttr && s.realAttr === m.preferredMainAttr;
      if (s.p === m.primary) w += 0.6;
      else if (s.e && s.p !== 'Common' && m._heroAI && !m.leader && m.primary === 'Assassin'
        && !userLine && !(m.mustElite && s.n === m.mustElite)) w *= 0.3;
      // NB-11 fix 4: armor-aware melee. 60-armor casters (and Rangers, a bow profession) rarely draw melee attacks.
      if (s.isAttack && MELEE.has(skillWeaponClass(s) || '') && !userAsksMelee(m)) {
        if (LOW_ARMOR_PROFS.has(m.primary)) w *= 0.15;
        else if (m.primary === 'Ranger') w *= 0.4;
      }
    }
    // v420.69.42 tags: draw strong skills more often (rated strength, not popularity), give strong skills that proven
    // builds overlook an extra look, lean into the bar's style, and pair setups with payoffs already on the bar.
    // This only changes what the generator tries; the score still decides what is kept.
    if (RECENT && RECENT.has(s.n) && !(m && ((m.mustSkills && m.mustSkills.includes(s.n)) || m.mustElite === s.n))) w *= RECENT_W;
    if (s.tg) {
      w *= powW(s.pow);
      if (SKILL_PRIOR && !SKILL_PRIOR.get(s) && s.pow >= 2.5) w *= GEM_W;
      if (m && !m.leader && s.tg.ai === 'poor') w *= 0.6;
      if (m && m._theme && s.tg.theme.includes(m._theme)) {
        // lean into the style, but don't let it drag in extra attribute lines
        const lines = new Set(((m.bar) || []).map(x => x && x.realAttr).filter(Boolean));
        if (!s.realAttr || lines.size < 2 || lines.has(s.realAttr)) w += THEME_W; else w += THEME_W * 0.25;
      }
      const bar = m && m.bar;
      if (bar && bar.length) {
        const g = tagGives(s);
        if (bar.some(x => x && x !== s && x.tg && (x.tg.needs.some(n => g.has(n)) || s.tg.needs.some(n => tagGives(x).has(n))))) w += PAIR_W;
      }
    }
    return w;
  }
  const POW_W = [1, 0.45, 0.9, 1.15, 1.4, 1.6], GEM_W = 1.5, THEME_W = 2.2, PAIR_W = 1.2;
  function powW(p) { const i = Math.max(1, Math.min(4, Math.floor(p))), t = Math.max(0, Math.min(1, p - i)); return POW_W[i] + (POW_W[Math.min(5, i + 1)] - POW_W[i]) * t; }
  // Skills on screen from the last Generate are drawn less often, so pressing Generate again gives new bars.
  let RECENT = null, RECENT_PRI = null; const RECENT_W = 0.25;
  // v420.69.42: repeats. Two bars that share 5 or more skills (in any order) are the same bar for the player. Every
  // 5-skill subset of a bar is hashed, so "shares 5+" is a set lookup. Checked against the bars already shown this
  // session (settings.avoidBars, from the app) and the 4,000+ community and pre-made bars. When 5+ skills are pinned
  // (locks, must-haves) only the exact same 8 skills count, since 5 shared skills can't be avoided then.
  let SEEN = null, COMM_SUBS = null, NAME_IX = null;
  const SUB_M1 = 67108859, SUB_M2 = 67108837;
  // per-skill random values; a 5-skill subset hashes to the sum of its values (order-independent, no sorting)
  let SUB_R1 = null, SUB_R2 = null;
  function nameIx(n) {
    if (!NAME_IX) {
      NAME_IX = new Map(); DB.all.forEach((x, i) => { if (!NAME_IX.has(x.n)) NAME_IX.set(x.n, i + 1); });
      const N = DB.all.length + 2; SUB_R1 = new Float64Array(N); SUB_R2 = new Float64Array(N);
      let seed = 0x2545F491; const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0); };
      for (let i = 0; i < N; i++) { SUB_R1[i] = rnd() % SUB_M1; SUB_R2[i] = rnd() % SUB_M2; }
    }
    return NAME_IX.get(n) || 0;
  }
  function subsets5(names, out) {
    const a = []; const seen = new Set();
    for (const nm of names) { const v = nameIx(nm); if (v && !seen.has(v)) { seen.add(v); a.push(v); } }
    const n = a.length; out = out || [];
    const R1 = SUB_R1, R2 = SUB_R2;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const x1 = R1[a[i]] + R1[a[j]], x2 = R2[a[i]] + R2[a[j]];
      for (let k = j + 1; k < n; k++) { const y1 = x1 + R1[a[k]], y2 = x2 + R2[a[k]];
        for (let l = k + 1; l < n; l++) { const z1 = y1 + R1[a[l]], z2 = y2 + R2[a[l]];
          for (let q = l + 1; q < n; q++) out.push(((z1 + R1[a[q]]) % SUB_M1) * 67108864 + ((z2 + R2[a[q]]) % SUB_M2)); } } }
    return out;
  }
  function commSubs() {
    if (COMM_SUBS || !POOLS) return COMM_SUBS;
    COMM_SUBS = new Set();
    for (const key of ['premade', 'pvx']) for (const e of (POOLS[key] || [])) for (const h of subsets5(e.bar.map(x => x.n))) COMM_SUBS.add(h);
    return COMM_SUBS;
  }
  function setSeen(list) {
    SEEN = null;
    const subs = new Set(), keys = new Set();
    for (const b of (Array.isArray(list) ? list : [])) {
      if (!Array.isArray(b) || b.length < 5) continue;
      keys.add(b.slice().sort().join('|'));
      for (const h of subsets5(b)) subs.add(h);
    }
    SEEN = { subs, keys, comm: commSubs() };
  }
  function pinnedCount(m) { return new Set([...(m.mustSkills || []), ...(m.lockedNames || []), ...((m._locks || []).map(l => l && ((l.skill && l.skill.n) || l.n)))].filter(Boolean)).size; }
  // How many of the bar's 56 five-skill subsets were seen before (0 = a new bar). 1 means exactly 5 shared with
  // some bar, 6 means 6 shared, 21 means 7, 56 means the same 8.
  function seenRepeat(m, bar, extraSubs) {
    if (!SEEN || !m || m._frozen || isBuildLocked(m) || !bar || bar.length < 8) return 0;
    const names = bar.map(x => x && x.n);
    if (pinnedCount(m) >= 5) return SEEN.keys.has(names.slice().sort().join('|')) ? 56 : 0;
    return countSeen(names, extraSubs);
  }
  function countSeen(names, extraSubs) {
    // same hashes as subsets5, counted in place (no arrays: this runs for every bar the search scores)
    const a = [];
    for (const nm of names) { const v = nameIx(nm); if (v && a.indexOf(v) < 0) a.push(v); }
    const n = a.length, R1 = SUB_R1, R2 = SUB_R2, S = SEEN.subs, CM = SEEN.comm, X = extraSubs;
    let c = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const x1 = R1[a[i]] + R1[a[j]], x2 = R2[a[i]] + R2[a[j]];
      for (let k = j + 1; k < n; k++) { const y1 = x1 + R1[a[k]], y2 = x2 + R2[a[k]];
        for (let l = k + 1; l < n; l++) { const z1 = y1 + R1[a[l]], z2 = y2 + R2[a[l]];
          for (let q = l + 1; q < n; q++) { const h = ((z1 + R1[a[q]]) % SUB_M1) * 67108864 + ((z2 + R2[a[q]]) % SUB_M2); if (S.has(h) || (CM && CM.has(h)) || (X && X.has(h))) c++; } } } }
    return c;
  }
  // v420.69.42: a preset's community bar is a starting point, not the bar. Keep its elite and three of its other
  // skills (a different three each Generate) as must-haves and build the rest fresh.
  function loosenPresetBar(x, R) {
    if (!x || x.buildLocked || !x.forcedBar || x.forcedBar.length < 5) return x;
    const names = x.forcedBar.slice();
    const sk = n => (DB && DB.all) ? DB.all.find(y => y.n === n) : null;
    const el = names.find(n => { const k = sk(n); return k && k.e; }) || x.mustElite || null;
    // the three come from the elite's line and the bar's other main line (or need no attribute), so the core stays
    // on two lines and the fresh skills don't spread the bar over five (BiP + Mend Body and Soul + ... did)
    const lc = new Map(); for (const n of names) { const k = sk(n); if (k && k.realAttr) lc.set(k.realAttr, (lc.get(k.realAttr) || 0) + 1); }
    const elA = el && sk(el) && sk(el).realAttr;
    const main = new Set([elA, ...[...lc.entries()].filter(e => e[0] !== elA).sort((a, b) => b[1] - a[1]).slice(0, elA ? 1 : 2).map(e => e[0])].filter(Boolean));
    const rest = names.filter(n => n !== el);
    for (let j = rest.length - 1; j > 0; j--) { const r = Math.floor(R() * (j + 1)) % (j + 1); const t = rest[j]; rest[j] = rest[r]; rest[r] = t; }
    const onLine = rest.filter(n => { const k = sk(n); return !k || !k.realAttr || main.has(k.realAttr); });
    const core = [el, ...onLine.concat(rest.filter(n => !onLine.includes(n))).slice(0, 3)].filter(Boolean);
    return Object.assign({}, x, { forcedBar: [], mustSkills: core, mustElite: x.mustElite || el, _presetBar: names });
  }
  // A style for a generated bar: one tag theme its professions can fill with decent skills that fit its role.
  const THEME_ROLE = { healer: ['heal'], protector: ['prot'], melee: ['melee'], ranged: ['ranged'], physical: ['melee', 'ranged'], caster: ['nuke'], control: ['control'], support: ['support', 'spirit'], utility: ['support', 'spirit'], minion: ['minion'] };
  function pickTheme(m, R, P, used) {
    const rk = THEME_ROLE[m.requestedRole || m.identityRole || m.plannedRole] || null;
    const cnt = new Map();
    for (const s of P) {
      if (!s.tg || s.pow < 2.5 || (s.p !== m.primary && s.p !== m.secondary)) continue;
      if (rk && !rk.some(r => s.tg.roles[r])) continue;
      for (const t of s.tg.theme) cnt.set(t, (cnt.get(t) || 0) + 1);
    }
    let c = [...cnt.entries()].filter(e => e[1] >= 4 && e[0] !== 'resurrection');
    if (used && used.size) { const c2 = c.filter(e => !used.has(e[0])); if (c2.length) c = c2; }
    if (!c.length) return null;
    let tot = c.reduce((a, e) => a + Math.sqrt(e[1]), 0), r = R() * tot;
    for (const e of c) { r -= Math.sqrt(e[1]); if (r <= 0) return e[0]; }
    return c[c.length - 1][0];
  }
  // NB-11 fix 4: low-armor (60 AL) primaries that should not be built as melee fighters.
  const LOW_ARMOR_PROFS = new Set(['Ritualist', 'Elementalist', 'Mesmer', 'Necromancer', 'Monk']);
  function userAsksMelee(m) {
    if (!m) return false;
    const userRole = m.roleSource === 'user' && (m.requestedRole === 'melee' || m.requestedRole === 'physical');
    return !!(userRole || (m.physKind === 'melee' && m.roleSource === 'user'));
  }
  function meleeAttackCount(bar) { return (bar || []).filter(s => s && s.isAttack && MELEE.has(skillWeaponClass(s) || '')).length; }
  // NB-11 fix 1: primary-first quality penalty for a generated bar (locks, identities, pools and user lines exempt).
  function primaryFirstPenalty(m) {
    if (!m || m._frozen || isBuildLocked(m) || (m._pool && m._pool !== 'random') || !(m.bar || []).length) return 0;
    if (m.forcedBar && m.forcedBar.length) return 0;
    const bar = m.bar.filter(Boolean);
    const lockN = new Set((m._locks || []).map(s => s && s.n));
    const userLineIsSecondary = !!(m._userPref && m.preferredMainAttr && !(C.PROF_ATTRS[m.primary] || []).includes(m.preferredMainAttr));
    const lockedOff = bar.filter(s => lockN.has(s.n) && s.p !== m.primary).length;
    const need = Math.max(0, Math.min(3, 8 - lockedOff - (m.mustSkills || []).length)) - (userLineIsSecondary ? 2 : 0);
    const pri = bar.filter(s => s.p === m.primary).length;
    let pen = 0;
    if (pri < need) pen += 12 * (need - pri);
    if (pri === 0 && !userLineIsSecondary) pen += 25;
    // NB-12: no general secondary-elite penalty. A secondary elite that fits the role is allowed.
    // Hero-AI Assassin heroes still pay the old +10 if their elite is not Assassin (unless locked / mustElite / user line).
    const el = bar.find(s => s.e);
    if (el && el.p !== m.primary && el.p !== 'Common' && !lockN.has(el.n) && !(m.mustElite && el.n === m.mustElite)
      && !(m._userPref && el.realAttr === m.preferredMainAttr)
      && m._heroAI && !m.leader && m.primary === 'Assassin') pen += 10;
    return pen;
  }
  // A6/A7 (checklist rules 8 to 10): search cost for an idea bar that breaks the idea's shape: more than 3 lines that
  // need points (the grip line needs none), the idea's line unused, a line held by one utility skill, the secondary
  // taking over, and grip-line skills that are weak at the grip's rank 5. The secondary brings at most 3 of the 8
  // skills, or one more than the idea's own secondary core and add-ons (an idea built on the secondary's attacks: 4, or
  // two more than its own). The idea's own must-have skills never count against it.
  const IDEA_LINES_PEN = 12, IDEA_NOLINE_PEN = 6, IDEA_SINGLE_PEN = 2, IDEA_SEC_PEN = 8, IDEA_GRIP_PEN = 6;
  let SKILL_OF_NAME = null, SKILL_OF_DB = null;
  function skillOfName(n) {
    if (!SKILL_OF_NAME || SKILL_OF_DB !== DB) { SKILL_OF_DB = DB; SKILL_OF_NAME = new Map(); for (const k of ((DB && DB.all) || [])) if (!SKILL_OF_NAME.has(k.n)) SKILL_OF_NAME.set(k.n, k); }
    return SKILL_OF_NAME.get(n) || null;
  }
  function ideaSecCap(m) {
    let n = 0, atk = false;
    for (const nm of new Set(m.mustSkills || [])) { const k = skillOfName(nm); if (k && k.p === m.secondary) { n++; if (k.isAttack) atk = true; } }
    return atk ? Math.max(4, n + 2) : Math.max(3, n + 1); // an idea that fights with the secondary's attacks may bring more of them
  }
  function ideaShapePenalty(m) {
    if (!m || !m._ideaLine || m._frozen || !(m.bar || []).length) return 0;
    const must = new Set(m.mustSkills || []);
    // judged with the idea's must-have skills in place, so dropping one of them never looks like a fix
    const bar = m.bar.filter(Boolean), names = new Set(bar.map(s => s.n)), full = bar.slice();
    for (const nm of must) if (!names.has(nm)) { const k = skillOfName(nm); if (k) full.push(k); }
    const sh = ideaLineShape(m, full);
    let pen = 0;
    if (sh.lines.size > 3) pen += IDEA_LINES_PEN * (sh.lines.size - 3);
    if (!sh.il) pen += IDEA_NOLINE_PEN;
    pen += IDEA_SINGLE_PEN * sh.single.filter(a => !full.some(s => s.realAttr === a && must.has(s.n))).length;
    if (m.secondary && m.secondary !== 'None') {
      const secN = full.filter(s => s.p === m.secondary).length, cap = ideaSecCap(m);
      if (secN > cap) pen += IDEA_SEC_PEN * (secN - cap);
    }
    pen += IDEA_GRIP_PEN * bar.filter(s => !must.has(s.n) && gripRankPoor(m, s)).length;
    return pen;
  }
  // NB-11 fix 4: armor-aware melee penalty (3+ melee attacks on a 60-armor primary; lighter on a Ranger).
  function armorMeleePenalty(m) {
    if (!m || m._frozen || isBuildLocked(m) || (m._pool && m._pool !== 'random') || (m.forcedBar && m.forcedBar.length) || userAsksMelee(m)) return 0;
    const k = meleeAttackCount(m.bar);
    if (k < 3) return 0;
    if (LOW_ARMOR_PROFS.has(m.primary)) return 25;
    if (m.primary === 'Ranger') return 8;
    return 0;
  }
  function placeNamedSkill(m, bar, name, allegiance, P, allowElite) {
    if (!name || (bar || []).some(s => s && s.n === name)) return false;
    const s = (P || []).find(x => x && x.n === name) || findNamedSkill(name, m);
    if (!s) return false;
    if (isGenExcluded(s) && !isLocked(m, s)) return false; // [req 8]
    if (s.e && !allowElite && (bar || []).some(x => x && x.e)) return false;
    const empty = bar.findIndex(x => !x);
    if (empty < 0) return false;
    const rest = bar.filter(Boolean);
    if (!legalAdd(m, rest, s, allegiance)) return false;
    bar[empty] = s;
    return true;
  }
  function randomLegalBar(m, R, allegiance, plan, getPool) {
    ensureWeaponLine(m, R);
    const bar = new Array(8).fill(null);
    for (const p of (plan && plan.placed) || []) bar[p.slot] = p.s;
    const P = (getPool || getDefaultPool)(m, allegiance);
    if (m && m.mustElite) placeNamedSkill(m, bar, m.mustElite, allegiance, P, true);
    // [req 2] identity / need skills go in BEFORE the random elite, so an elite must-skill (Signet of Spirits on a
    // spirits need) is built into the GA bar instead of being planted over a finished bar after the GA.
    for (const name of (m && m.mustSkills) || []) placeNamedSkill(m, bar, name, allegiance, P, !bar.some(s => s && s.e));
    if (m && m._idea && m._ideaFill && m._ideaFill.length && R() < IDEA_FILL_SEED) for (let k = 0; k < m._ideaFill.length; k++) fillTry(m, bar, R, allegiance, null, true); // A13
    if (!bar.some(s => s && s.e)) {
      const s = pickLegalWeighted(P, m, bar.filter(Boolean), allegiance, R, 'elite');
      const slot = bar.findIndex(x => !x);
      if (s && slot >= 0) bar[slot] = s;
    }
    for (let i = 0; i < 8; i++) {
      if (bar[i]) continue;
      const rest = bar.filter(Boolean);
      bar[i] = pickLegalWeighted(P, m, rest, allegiance, R, 'nonelite') || P.find(s => !s.e && !rest.some(x => x && x.n === s.n)) || rest[0] || null;
    }
    return reseatLockPlan(restoreIdeaPins(m, bar, plan, allegiance), plan); // A14: every first-generation bar carries the idea's pins
  }
  function legalizeBar(m, bar, plan, allegiance, R, getPool) {
    R = R || Math.random;
    let next = reseatLockPlan((bar || []).slice(), plan);
    const seen = new Set(), lockNames = new Set(((plan && plan.placed) || []).map(p => p.s.n).concat(ideaPinNames(m))); // A14: idea pins are kept like locks
    const allowed = new Set([m.primary, m.secondary, 'Common']);
    for (let i = 0; i < next.length; i++) {
      const s = next[i];
      if (!s) continue;
      const keepLock = lockNames.has(s.n);
      if (seen.has(s.n)) { next[i] = null; continue; }
      if (!keepLock && s.p && !allowed.has(s.p)) { next[i] = null; continue; }
      if (!keepLock && isBanned(s)) { next[i] = null; continue; }
      if (!keepLock && s.v && !pveAllowed(m)) { next[i] = null; continue; }
      seen.add(s.n);
    }
    const elites = next.map((s, i) => ({ s, i })).filter(x => x.s && x.s.e);
    if (elites.length > 1) {
      const keep = elites.find(x => lockNames.has(x.s.n)) || elites[0];
      elites.forEach(x => { if (x !== keep) next[x.i] = null; });
    }
    const pveSlots = next.map((s, i) => ({ s, i })).filter(x => x.s && x.s.v);
    if (pveSlots.length > MAX_PVE) {
      for (const x of pveSlots.slice().reverse()) {
        if (next.filter(s => s && s.v).length <= MAX_PVE) break;
        if (!lockNames.has(x.s.n)) next[x.i] = null;
      }
    }
    // A9: a crossover or mutation can splice in a 5th adrenal skill, a "lose all adrenaline" skill beside other adrenal
    // skills, or drop a caster's only attack; those free slots are refilled below with skills legalAdd allows.
    for (const i of adrenalineViolations(m, next, lockNames)) next[i] = null;
    next = restoreIdeaPins(m, next, plan, allegiance); // A14: crossover, mutation and repairs never lose the idea's pins
    if (next.length >= 8 && next.every(Boolean) && next.filter(s => s.e).length <= 1 && next.filter(s => s && s.v).length <= MAX_PVE) {
      return next;
    }
    const P = (getPool || getDefaultPool)(m, allegiance);
    for (let i = 0; i < 8; i++) {
      if (next[i]) continue;
      const rest = next.filter(Boolean);
      const wantElite = !next.some(s => s && s.e);
      next[i] = pickLegalWeighted(P, m, rest, allegiance, R, wantElite ? 'any' : 'nonelite') || rest[0] || null;
    }
    return reseatLockPlan(next, plan);
  }
  const NEED_MIN_PEN = +((typeof process !== 'undefined' && process.env && process.env.GW_NEED_PEN) || 8);
  // v30: score each GA candidate under the role tag it will actually wear after Generate (requested role when the
  // bar backs it, Minion master for a real MM in an MM slot), so the GA tunes the bar for that job.
  function gaFinalRole(m) {
    if (!m || m._frozen || !m.bar) return m && m.role;
    if (m.requestedRole && ROLE_FLOOR[m.requestedRole] && roleFloorOK(m.bar, m.requestedRole) && !((m.requestedRole === 'healer' || m.requestedRole === 'protector') && m.primary !== 'Monk')) return m.requestedRole;
    // v30: a requested Utility slot (a preset's spirit / Communing / Channeling identity, or a user pick) stays Utility,
    // so the GA tunes it as one instead of bending it into a nuker (Spiritway's nature-spirit Ranger scored 1.2 as Caster).
    if (m.requestedRole === 'support' || m.requestedRole === 'utility') return 'support';
    const mmSlot = m.plannedRole === 'minion' || m.identityRole === 'minion' || m.identity === 'minion' || m.identity === 'discord_mm';
    if (mmSlot && isMinionMaster(m)) return 'minion';
    if ((m.role === 'healer' || m.role === 'protector') && !isMonkPrimary(m)) return pickNonReservedRole(m);
    return m.role;
  }
  // [req 2] Predicates of the skill-based Team Needs this team is still short on (empty when every need is met).
  function unmetNeedPreds(members, tn, all) {
    if (!tn || typeof teamNeedsCoverage !== 'function') return [];
    const out = [];
    (teamNeedsCoverage(members, tn).items || []).forEach(it => {
      if (it.need <= 0 || (!all && it.have >= it.need)) return;
      const pr = needSkillPred(it.key);
      if (pr) out.push(pr);
    });
    return out;
  }
  function stampNeedBias(team, tn, all) {
    const preds = unmetNeedPreds(team, tn, all);
    const resShort = !!(tn && (tn.hardRes | 0) > 0 && hardResCount(team) < (tn.hardRes | 0));
    team.forEach(m => { if (m && !m._frozen) { m._needBias = preds; m._resNeed = resShort; } });
    return team;
  }
  function fitnessTeam(members, settings) {
    KEY_CACHE = EVAL_MEMO ? new WeakMap() : null;
    try { return fitnessTeamRaw(members, settings); } finally { KEY_CACHE = null; }
  }
  const UNSET_PEN = 0.6; // search-only cost (in 1-10 bar points) per skill that nothing on the bar or team sets up
  const SYN_BONUS = 0.25; // search-only reward (1-10 bar points) per working setup -> payoff pair on the bar (up to 3)
  // search-only adjustment on the raw scale: skills nothing sets up cost, working setup -> payoff pairs earn
  const GRIP_BONUS = 0.15; // search-only reward per skill that uses the grip's free +5 (up to 3)
  function gripN(m, bar) { return m && m.secMod ? Math.min(3, (bar || []).filter(s => usesGrip(m, s) && !(m._ideaLine && gripRankPoor(m, s))).length) : 0; }
  function pairCount(bar) {
    if (!SP_MEMO) return Math.min(3, setupPayoffs(bar, 3).length);
    const k = barKey(bar); let v = SP_MEMO.get(k);
    if (v === undefined) { v = Math.min(3, setupPayoffs(bar, 3).length); if (SP_MEMO.size > 30000) SP_MEMO.clear(); SP_MEMO.set(k, v); }
    return v;
  }
  function seenRepeatMemo(m, bar) {
    if (!SEEN || !SR_MEMO || !m || m._frozen || isBuildLocked(m)) return seenRepeat(m, bar);
    const k = (pinnedCount(m) >= 5 ? 'p' : 'f') + barKey(bar); let v = SR_MEMO.get(k);
    if (v === undefined) { v = seenRepeat(m, bar); if (SR_MEMO.size > 30000) SR_MEMO.clear(); SR_MEMO.set(k, v); }
    return v;
  }
  function searchAdj(ev, bar, m) { return (GA.rawScoreHi - GA.rawScoreLo) / 9 * (SYN_BONUS * pairCount(bar) + GRIP_BONUS * gripN(m, bar) - UNSET_PEN * Math.min(3, (ev && ev.unset) || 0)); }
  function fitnessTeamRaw(members, settings) {
    let pen = 0, sum = 0;
    members.forEach(m => { const r = gaFinalRole(m); if (r && r !== m.role) m.role = r; });
    members.forEach((m, i) => {
      if ((m.bar || []).length !== 8 || (m.bar || []).some(s => !s)) pen += 40;
      const ev = evaluateBar(m, m.bar || [], teamState(members, i), members.length);
      const lin = mapBarScoreLinear(ev.score);
      sum += lin;
      if (lin < 5 && !m._frozen) pen += (5 - lin) * 2; // v420.69.42: one very weak bar costs more than the team average shows
      { const rp = seenRepeatMemo(m, m.bar || []); if (rp) pen += 12 + Math.min(28, rp); } // never hand back a bar already shown (5+ shared skills)
      if (ev.unset && !m._frozen) pen += UNSET_PEN * Math.min(3, ev.unset);
      if (!m._frozen) sum += SYN_BONUS * pairCount(m.bar || []) + GRIP_BONUS * gripN(m, m.bar); // search-only: setups that feed payoffs, skills that use the grip // search-only nudge: a skill nothing sets up (the shown score is unchanged)
      const want = m.requestedRole;
      if (want && ROLE_FLOOR[want] && !roleFloorOK(m.bar, want)) pen += 16;
      if (m.mustElite && !(m.bar || []).some(s => s && s.n === m.mustElite)) pen += 18;
      if (m._idea && m._ideaFill && !m._frozen) pen += IDEA_FILL_PEN * ideaFillShort(m, m.bar || []).length; // A13: search-only
      if (m.mustSkills && m.mustSkills.length) {
        const missing = m.mustSkills.filter(n => !(m.bar || []).some(s => s && s.n === n)).length;
        pen += 6 * missing;
      }
      if (m.identity === 'hexer') {
        const hx = (m.bar || []).filter(s => s && s.f && s.f.has('hex_apply')).length;
        if (hx < 3) pen += 5 * (3 - hx);
      }
      if (m.identity === 'naturespirits' || m.identity === 'channeling' || m.identity === 'communing') {
        const n = spiritSkillCount(m);
        if (n < 3) pen += 5 * (3 - n);
      }
      if ((m.identity === 'minion' || m.identity === 'discord_mm' || m.requestedRole === 'minion') && !isMinionMaster(m)) pen += 16;
      else if (m.plannedRole === 'minion' && m.primary === 'Necromancer' && !m.requestedRole && !isMinionMaster(m)) pen += 6; // soft: a planned minion master may still become something better
      if (m.physKind && (m.role !== 'physical' || physKindOf(m) !== m.physKind)) pen += 12;
      if (m._userPref && m.preferredMainAttr) {
        const pn = (m.bar || []).filter(s => s && s.realAttr === m.preferredMainAttr).length;
        if (pn < 5) pen += 14 * (5 - pn);
        const elp = (m.bar || []).find(s => s && s.e);
        if (elp && elp.realAttr && elp.realAttr !== m.preferredMainAttr) pen += 20;
      }
      if (m.roleSource === 'user' && m.requestedRole && m.requestedRole !== 'any' && m.requestedRole !== 'random') {
        const want = (m.requestedRole === 'melee' || m.requestedRole === 'ranged') ? 'physical' : (m.requestedRole === 'utility' ? 'support' : m.requestedRole);
        if (ROLE_FLOOR[want] && !roleFloorOK(m.bar, want)) pen += 24;
      }
      if (!barHasElite(m)) pen += 80;
      if (m._heroAI && !m.leader && (m.bar || []).some(isHeroAIUnfriendly)) pen += 18;
      // NB-11 fix 10: Favor AoE is a light nudge (was 1.5 per AoE skill) so it stops costing bar quality.
      if (m._favorAoe) sum += 0.5 * (m.bar || []).filter(s => s && s.f && isAoeDamage(s)).length;
      if (m._hardMode) { // 420.69.49: Hard Mode, every bar carries its own survival and some energy management
        const nS = (m.bar || []).filter(isSelfSurvival).length;
        if (!nS) pen += 10;
        sum += 0.6 * Math.min(2, nS);
        if ((m.bar || []).some(x => x && x.f && x.f.has('energy_self'))) sum += 0.4;
      }
      pen += primaryFirstPenalty(m); // NB-11 fix 1
      pen += armorMeleePenalty(m);   // NB-11 fix 4
      pen += ideaShapePenalty(m);    // A6/A7
      {
        const snap = (m.attrs && m.attrs.length) ? m : Object.assign({}, m, { attrs: typeof solveAttributes === 'function' ? solveAttributes(m, m.bar || []) : [], bar: m.bar || [] });
        const uf = unfundedProfessionSkills(snap).length;
        if (uf) pen += 40 * uf;
      }
      if (netRegenPips(m, m.bar) < 0) pen += 60; // v31: a bar below 0 energy pips never ships // v31: Melee / Ranged Physical request
      if (m.identity === 'discord_resto' && (m.bar || []).filter(s => s && s.realAttr === 'Restoration Magic').length < 3) pen += 10;
      if (m.identity === 'discord_tainted' && (m.bar || []).filter(s => s && s.f && s.f.has('condition_apply')).length < 3) pen += 10;
      if (m.identity === 'discord_hex' && (m.bar || []).filter(s => s && s.f && s.f.has('hex_apply')).length < 3) pen += 10;
      if (m.identity === 'panic_mesmer' && !(m.bar || []).some(s => s && s.n === 'Blood Ritual')) pen += 12;
    });
    const tn = settings && settings.teamNeeds;
    // E32: the team basics (a heal, a battery, protection, removal, damage, control) are worth up to 20 points to a party
    // of 4 or more, where the bars share them. A smaller party pays for them out of fewer bars, so the reward scales with
    // its size: a lone bar no longer trades 3 points of its own quality for a protection and a heal splash.
    const cov = coverageReward(members, tn) * Math.min(1, members.length / 4);
    // [req 8] a Resurrection need is best met by Unyielding Aura on backline Monks (cast + cancel res): reward up to the
    // asked count, so the UA elite only displaces a bar's own elite when a res is actually needed.
    if (tn && (tn.hardRes | 0) > 0) {
      const uaBack = members.filter(m => m && !m.leader && (m.role === 'healer' || m.role === 'protector' || m._forceUA) && (m.bar || []).some(s => s && s.n === 'Unyielding Aura')).length;
      sum += UA_RES_NEED_BONUS * Math.min(uaBack, tn.hardRes | 0);
    }
    if (tn && typeof teamNeedsCoverage === 'function') {
      const covn = teamNeedsCoverage(members, tn);
      (covn.items || []).forEach(it => {
        if (it.need <= 0) return;
        // User-set Healer/Protector counts are EXACT targets. Other needs stay "at least".
        if (it.key === 'healers' || it.key === 'protectors' || it.key === 'minions') pen += 16 * Math.abs(it.have - it.need);
        // [req 2] every other EXACT need (Hard Res) is scored as exact too, so the GA lands on the count instead of a
        // post-GA pass trimming the surplus out of a finished bar.
        else if (it.exact && it.have > it.need) pen += NEED_MIN_PEN * (it.have - it.need);
        else if (it.have < it.need) pen += NEED_MIN_PEN * (it.need - it.have);
      });
    }
    // NB-10 fix 12 / NB-11 fix 8: when two parties both meet the needs, prefer the one that can last a short fight.
    // Still a tie-breaker (never a hard reject), but stronger than before, and heavier on healers and supports.
    (members || []).forEach(m => {
      if (typeof energyRating !== 'function' || m._frozen) return;
      let r;
      try { r = energyRating(m, m.bar || [], members.length); } catch (e) { return; }
      const back = m.role === 'healer' || m.role === 'protector' || m.role === 'support';
      if (r && r.rating === 'sustainable') sum += back ? 4 : 2.5;
      else if (r && r.rating === 'burst') pen += back ? 7 : 4;
      else if (r) sum += energyTightCredit(r, back); // A8: Tight earns part of the bonus (was 0)
    });
    pen += partyShapePenalty(members, settings);
    return sum + cov - pen;
  }
  // NB-11 fixes 2, 7, 13: party-level shape checks used by the GA fitness.
  function eliteDupExempt(a, b) {
    // Duplicates a preset is built around (Discord x3, two Ray of Judgment smiters, two Mystic Dervishes,
    // Signet of Spirits on the SoS core and SoS Resto) and forced Unyielding Aura stay allowed.
    if (a.mustElite && b.mustElite && a.mustElite === b.mustElite) return true;
    if (a.n === 'Unyielding Aura') return true;
    return false;
  }
  function partyShapePenalty(members, settings) {
    const tn = (settings && settings.teamNeeds) || {};
    let pen = 0;
    // Fix 7: no repeated elites unless the preset intends it.
    const byElite = new Map();
    (members || []).forEach(m => {
      const el = (m && m.bar || []).find(s => s && s.e);
      if (!el) return;
      const list = byElite.get(el.n) || [];
      list.push(m); byElite.set(el.n, list);
    });
    byElite.forEach((list, name) => {
      for (let i = 1; i < list.length; i++) {
        const a = list[0], b = list[i];
        const locked = (b._frozen || isBuildLocked(b) || (b._locks || []).some(s => s && s.n === name));
        if (locked) continue;
        if (name === 'Unyielding Aura') continue;
        if (settings && settings.noRepeatElites) { pen += 60; continue; } // 420.69.49: the user asked for no repeats
        if (a.mustElite === name && b.mustElite === name) continue;
        pen += 12;
      }
    });
    // Fix 2: a 6-8 member party with Healers and Protectors both at 0 should still bring a backline
    // (a Monk healer or protector). Soft: a score, never a requirement or a warning.
    const n = (members || []).length;
    if (n >= 6 && !((tn.healers | 0) > 0) && !((tn.protectors | 0) > 0) && (members || []).some(m => m && m._softBackline)) {
      const back = members.some((m, i) => i > 0 && m && isMonkPrimary(m) && (gaFinalRole(m) === 'healer' || gaFinalRole(m) === 'protector'));
      if (!back) pen += 18;
    }
    // Fix 13: a backline of Monks that all share one secondary (the Monk/Elementalist wall).
    const monkSecs = (members || []).filter(m => m && !m._frozen && isMonkPrimary(m) && (m.role === 'healer' || m.role === 'protector') && !m._secLocked).map(m => m.secondary);
    const seen = new Map();
    monkSecs.forEach(sc => seen.set(sc, (seen.get(sc) || 0) + 1));
    seen.forEach(c => { if (c > 1) pen += 8 * (c - 1); });
    return pen;
  }
  function tournamentPick(pop, fits, R, k) {
    let best = Math.floor(R() * pop.length), bv = fits[best];
    for (let i = 1; i < k; i++) {
      const j = Math.floor(R() * pop.length);
      if (fits[j] > bv) { best = j; bv = fits[j]; }
    }
    return pop[best];
  }
  function mutateMember(m, R, plan, allegiance, specSlot, getPool) {
    if (m._frozen) return m;
    const out = cloneMember(m);
    out.bar = (out.bar || []).slice();
    const lockNames = new Set(((plan && plan.placed) || []).map(p => p.s.n));
    const P = (getPool || getDefaultPool)(out, allegiance);
    let dirty = false;
    for (let i = 0; i < out.bar.length; i++) {
      const s = out.bar[i];
      if (s && (lockNames.has(s.n) || isIdeaPin(out, s))) continue; // A14: idea pins never mutate away
      if (R() > GA.mutateSkill) continue;
      const rest = out.bar.filter((_, j) => j !== i);
      const pick = pickLegalWeighted(P, out, rest, allegiance, R, s && s.e ? 'elite' : 'nonelite');
      if (pick && pick !== s) { out.bar[i] = pick; dirty = true; }
    }
    // Occasional secondary swap when the slot is not profession-locked.
    if (specSlot && !specSlot.profLocked && (specSlot._secUnlocked || specSlot.secondary === 'Random' || !specSlot.secondary) && R() < 0.08) {
      const opts = PROFS.filter(p => p !== out.primary);
      if (opts.length) {
        out.secondary = opts[Math.floor(R() * opts.length)];
        out.secMod = (specSlot && specSlot.secMod) || (out.secondary !== 'None' ? PRIMARY[out.secondary] : null);
        out.bar = legalizeBar(out, out.bar, plan, allegiance, R, getPool);
        dirty = true;
      }
    }
    // An idea bar keeps the idea's line as its main line (checklist rule 9, A7; rulePenalties scores it against that line).
    if (R() < 0.12 && !out._userPref && !out._ideaLine && !out._idea && out.requestedRole !== 'minion' && out.identity !== 'minion' && out.identity !== 'discord_mm' && out.identity !== 'panic_mesmer') {
      // NB-11 fix 1: a search-picked main attribute comes from the primary's own lines only (never a secondary line).
      const priAttrs = new Set(C.PROF_ATTRS[out.primary] || []);
      const bare = bareWeaponAttr(out, out.bar); // v420.69.43: not a weapon no skill uses (it only needs its 9)
      const used = [...(barUsedAttrs(out, out.bar) || [])].filter(a => priAttrs.has(a) && a !== bare);
      if (used.length) { out.preferredMainAttr = used[Math.floor(R() * used.length)]; out._gaPref = true; }
    }
    // A13: now and then, a free slot goes to a skill for an idea fill hint the bar misses
    if (out._idea && out._ideaFill && out._ideaFill.length && R() < IDEA_FILL_MUT && fillTry(out, out.bar, R, allegiance, lockNames, false)) dirty = true;
    if (dirty) out.bar = legalizeBar(out, out.bar, plan, allegiance, R, getPool);
    if (dirty || !out.role) out.role = barRole(out.bar);
    return out;
  }
  // v420.69.42 polish: replace the bar's weakest slot (a lone skill in a 4th attribute line, a payoff nothing sets up,
  // a weak skill, a dead chain skill) with the best of a few legal candidates, judged by the bar's own score.
  // Conditional skills (old-style states) whose condition nothing on the bar or team sets up, by name.
  function coUnmetSkills(bar, ts) {
    const made = new Set(); for (const s of bar) for (const st of s.pr) made.add(st);
    const anyCond = COMBO_COND_STATES.some(c => made.has(c)) || bar.some(s => s.f.has('condition_apply'));
    const out = [];
    for (const s of bar) for (const st of s.co) {
      if (STATE_SKIP.has(st)) continue;
      if (st === 'any_condition') { if (!anyCond && !(ts && COMBO_COND_STATES.some(c => ts.pr.get(c)))) out.push([s, st]); continue; }
      if (st === 'self_enchanted') { if (!bar.some(x => x !== s && x.f.has('enchantment') && (x.f.has('self_only') || x.pr.includes('dervish_enchant')))) out.push([s, st]); continue; }
      if (!TEAM_STATES.has(st)) continue;
      if (!made.has(st) && !(ts && ts.pr.get(st))) out.push([s, st]);
    }
    return out;
  }
  // v420.69.42 polish: improve one slot of a bar, judged by the bar's own score. Modes, tried in random order until
  // one helps: weak (a lone skill in a 4th line, a weak skill, an energy hog), stance (a fighter with no stance),
  // setup (add a skill that sets up a payoff nothing sets up), synergy (add a payoff the bar already sets up), and
  // energy (swap the costliest skill for a cheaper one or an energy skill on an energy-starved bar).
  function repairMember(m, R, plan, allegiance, getPool, ts, size) {
    if (!m || m._frozen || !(m.bar || []).length) return null;
    const bar = m.bar.slice();
    const lockNames = new Set(((plan && plan.placed) || []).map(p => p.s.n));
    const free = bar.map((s, i) => i).filter(i => bar[i] && !lockNames.has(bar[i].n) && !(m.mustSkills || []).includes(bar[i].n) && bar[i].n !== m.mustElite);
    if (!free.length) return null;
    const lineN = new Map(); for (const s of bar) if (s && s.realAttr && !gripLine(m, s.realAttr)) lineN.set(s.realAttr, (lineN.get(s.realAttr) || 0) + 1);
    const tsy = tagSynergy(bar, ts);
    const miss = new Set(tsy.miss);
    const coMiss = coUnmetSkills(bar, ts); const coMissN = new Set(coMiss.map(x => x[0].n));
    let hog = null;
    { const er = energyRating(m, bar, size); if (er && er.rating === 'burst') { const ne = bar.filter(x => x && !x.e && (x.en || 0) > 0); if (ne.length) hog = ne.reduce((a, b) => ((b.load || 0) > (a.load || 0) ? b : a)); } }
    const rp = rpRepairHints(m, bar, ts); // review checklist: skills to swap out, triggers a payoff is short of
    const bad = i => { const s = bar[i]; let b = 0;
      if (lineN.size > 3 && s.realAttr && lineN.get(s.realAttr) === 1) b += 3;
      if (rp.blame.has(s.n)) b += 2.5;
      if (miss.has(s.n) || coMissN.has(s.n)) b += 2;
      if (s.pow < 1.5) b += 2; else if (s.pow < 2.5) b += 0.5;
      if (hog && s === hog) b += 1.5;
      if (s.e) b -= 1.5; // elites are swapped only when clearly bad
      return b; };
    // weakest non-elite slot that isn't part of a working setup -> payoff pair
    const g = tagGivesOf(bar);
    const pairPart = s => (s.tg && s.tg.needs.some(n => g.has(n) && !TAG_FIGHT.has(n))) || bar.some(x => x !== s && x.tg && x.tg.needs.some(n => tagGives(s).has(n) && !TAG_FIGHT.has(n)));
    const weakest = (avoid) => { const ne = free.filter(i => !bar[i].e && !(avoid && avoid.has(bar[i].n))).sort((a, b) => ((pairPart(bar[a]) ? 1 : 0) - (pairPart(bar[b]) ? 1 : 0)) || (bar[a].pow - bar[b].pow) || (bad(b) - bad(a))); return ne.length ? ne[0] : -1; };
    const P = (getPool || getDefaultPool)(m, allegiance);
    const mainLines = new Set([...lineN.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(e => e[0]));
    const martial = m.role === 'physical' || m.role === 'melee' || m.role === 'ranged';
    const modes = [];
    const ranked = free.map(i => [i, bad(i)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
    if (ranked.length) modes.push('weak');
    if (martial && !bar.some(isStanceSkill)) modes.push('stance', 'stance');
    const missNeeds = [];
    for (const s of bar) if (s.tg && miss.has(s.n)) for (const n of s.tg.needs) if (!TAG_FIGHT.has(n) && !tagNeedMet(n, s, bar, tagGivesOf(bar, s), ts)) missNeeds.push(n);
    const coNeeds = coMiss.map(x => x[1]);
    if (missNeeds.length || coNeeds.length || rp.want) modes.push('setup', 'setup', 'payoff');
    if (tsy.syn === 0) modes.push('synergy');
    if (hog) modes.push('energy');
    // v420.69.42 build ideas: an idea bar also tries to fill a slot with what the idea says the rest of the bar should
    // cover, and a minion idea with fewer than 2 minion makers tries to add one.
    const ideaFill = (m._ideaFill || []).slice();
    const mmShort = m._idea && m.requestedRole === 'minion' && bar.filter(x => isMinionMaking(x) && /^Animate /i.test(x.n)).length < 2; // Jagged Bones and Aura of the Lich need an Animate skill beside them
    if (!mmShort && ideaFill.length && m._idea) modes.push('idea');
    for (let j = modes.length - 1; j > 0; j--) { const r = Math.floor(R() * (j + 1)) % (j + 1); const t = modes[j]; modes[j] = modes[r]; modes[r] = t; }
    if (modes.includes('setup') && R() < 0.6) modes.unshift('setup'); // a payoff nothing sets up is tried first most of the time
    if (mmShort) modes.unshift('idea'); // a minion idea short on makers always tries to add one first
    // v420.69.42: a swap that turns the bar into a copy of a community or already-shown bar (5+ shared skills) is
    // scored down here the way the team fitness scores it, so the repair offers the next-best skill instead.
    const score = b => { const ev = evaluateBar(m, b, ts, size); const rp = seenRepeatMemo(m, b); return ev.score + searchAdj(ev, b, m) - (rp ? 12 + Math.min(28, rp) : 0); };
    const base = score(bar);
    // A scattered bar (5+ attribute lines, or a weak 4-line bar) can't be fixed one slot at a time: every single swap would still leave
    // 5 lines, which legalAdd refuses. Keep the three strongest lines (the elite's line first), take out the free
    // skills in the other lines, and refill those slots from the kept lines or no-attribute skills.
    if (lineN.size > 4 || (lineN.size === 4 && mapBarScoreLinear(base) < 6.5)) {
      const el = bar.find(x => x && x.e);
      const lineRank = a => (lineN.get(a) || 0) * 10 + (el && el.realAttr === a ? 15 : 0) + (m.preferredMainAttr === a ? 5 : 0) + (PRIMARY[m.primary] === a ? 3 : 0) + bar.reduce((t, x) => t + (x && x.realAttr === a ? x.pow : 0), 0) * 0.1;
      const keep = new Set([...lineN.keys()].sort((a, b) => lineRank(b) - lineRank(a)).slice(0, 3));
      const drop = free.filter(i => bar[i].realAttr && !keep.has(bar[i].realAttr) && !bar[i].e);
      const stuck = bar.some((x, i) => x && x.realAttr && !keep.has(x.realAttr) && !drop.includes(i));
      if (drop.length && !stuck) {
        const nb = bar.slice();
        let ok = true;
        for (const slot of drop) {
          const part = nb.filter((x, j) => j !== slot && !(drop.includes(j) && nb[j] === bar[j]));
          const cands = [];
          for (let t = 0; t < 200 && cands.length < 6; t++) {
            const c = P[(R() * P.length) | 0];
            if (!c || c.e || cands.includes(c) || nb.includes(c)) continue;
            if (c.realAttr && !keep.has(c.realAttr) && !gripLine(m, c.realAttr)) continue;
            if (RECENT && RECENT.has(c.n) && t < 120) continue;
            if (!legalAdd(m, part, c, allegiance)) continue;
            cands.push(c);
          }
          if (!cands.length) for (const c of P) { if (cands.length >= 4) break; if (!c.e && !nb.includes(c) && (!c.realAttr || keep.has(c.realAttr) || gripLine(m, c.realAttr)) && legalAdd(m, part, c, allegiance)) cands.push(c); }
          if (!cands.length) { ok = false; break; }
          let bs = null, bv = -Infinity;
          for (const c of cands) { const b = nb.slice(); b[slot] = c; const v = score(b); if (v > bv) { bv = v; bs = c; } }
          nb[slot] = bs;
        }
        if (ok && score(nb) > base) {
          const out = cloneMember(m);
          out.bar = legalizeBar(out, nb, plan, allegiance, R, getPool);
          out.role = barRole(out.bar);
          return out;
        }
      }
    }
    const tried = new Set();
    for (const mode of modes) {
      if (tried.has(mode)) continue; tried.add(mode);
      let slot = -1, want = null;
      if (mode === 'weak') slot = ranked[0][0];
      else if (mode === 'stance' || mode === 'synergy') slot = weakest();
      else if (mode === 'setup') { slot = weakest(new Set([...miss, ...coMissN])); }
      else if (mode === 'energy') slot = bar.indexOf(hog);
      else if (mode === 'idea') slot = weakest(mmShort ? new Set(bar.filter(x => x && (isMinionMaking(x) || isMinionUpkeep(x))).map(x => x.n)) : null);
      else if (mode === 'payoff') { const pi = free.filter(i => !bar[i].e && (miss.has(bar[i].n) || coMissN.has(bar[i].n))); slot = pi.length ? pi[(R() * pi.length) | 0] : -1; }
      if (slot < 0 || !free.includes(slot)) continue;
      const old = bar[slot];
      const rest = bar.filter((_, j) => j !== slot);
      const restG = tagGivesOf(rest);
      if (mode === 'stance') want = s => isStanceSkill(s);
      else if (mode === 'setup') want = s => (missNeeds.length && missNeeds.some(n => tagGives(s).has(n))) || (coNeeds.length && coNeeds.some(st => st === 'any_condition' ? COMBO_COND_STATES.some(c => s.pr.includes(c)) || s.f.has('condition_apply') : s.pr.includes(st))) || !!(rp.want && rp.want(s));
      else if (mode === 'synergy') want = s => !!(s.tg && s.tg.needs.some(n => !TAG_FIGHT.has(n) && restG.has(n))) || rest.some(x => x.tg && x.tg.needs.some(n => !TAG_FIGHT.has(n) && tagGives(s).has(n)));
      else if (mode === 'energy') want = s => (s.en || 0) < (old.en || 0) || !!(s.tg && (s.tg.fn.includes('e_gain_self') || s.tg.fn.includes('e_cost_cut')));
      else if (mode === 'idea') want = mmShort ? (s => isMinionMaking(s) && /^Animate /i.test(s.n)) : (s => !!(s.tg && s.tg.fn.some(f => ideaFill.includes(f))));
      // filter first: a wanted kind of skill (a setup for this payoff, a stance) can be 1 in 50 of the pool
      const src = want ? P.filter(s => s !== old && !!s.e === !!old.e && want(s)) : P;
      if (!src.length) continue;
      const cands = [];
      for (let t = 0; t < 120 && cands.length < 6; t++) {
        const s = src[(R() * src.length) | 0];
        if (!s || s === old || cands.includes(s) || !!s.e !== !!old.e || rest.includes(s)) continue;
        if (want && !want(s)) continue;
        if (RECENT && RECENT.has(s.n) && t < 80) continue; // keep repairs from pulling last Generate's skills back in
        if (s.realAttr && !mainLines.has(s.realAttr) && !gripLine(m, s.realAttr) && lineN.size >= 3) continue;
        if (!legalAdd(m, rest, s, allegiance)) continue;
        cands.push(s);
      }
      let bestBar = null, bestS = base;
      for (const s of cands) { const b = bar.slice(); b[slot] = s; const v = score(b); if (v > bestS) { bestS = v; bestBar = b; } }
      if (!bestBar) continue;
      const out = cloneMember(m);
      out.bar = legalizeBar(out, bestBar, plan, allegiance, R, getPool);
      out.role = barRole(out.bar);
      return out;
    }
    return null;
  }
  function crossoverTeam(a, b, R, plans, allegiance, spec, getPool) {
    const child = a.map(m => { const x = cloneMember(m); if (m._frozen) x._frozen = true; return x; });
    for (let i = 0; i < child.length; i++) {
      if (child[i]._frozen) continue;
      if (R() > GA.crossover) continue;
      const other = b[i];
      if (!other || !other.bar) continue;
      let changed = false;
      if (R() < 0.45 && other.primary === child[i].primary && other.secondary === child[i].secondary) {
        child[i].bar = other.bar.slice();
        // NB-11 fix 1: carry the search flag with the preference so the end-of-run cleanup sees it; a user pick stays.
        if (!child[i]._userPref && !child[i]._ideaLine) { child[i].preferredMainAttr = other.preferredMainAttr; if (other._gaPref) child[i]._gaPref = true; else delete child[i]._gaPref; }
        changed = true;
      } else if (child[i].bar.length === 8 && other.bar.length === 8) {
        const start = Math.floor(R() * 6), len = 2 + Math.floor(R() * 3);
        const ba = child[i].bar.slice();
        const names = new Set(ba.map((s, j) => (j >= start && j < start + len) ? null : s && s.n).filter(Boolean));
        for (let k = start; k < Math.min(8, start + len); k++) {
          const s = other.bar[k];
          if (s && !names.has(s.n) && (s.p === 'Common' || s.p === child[i].primary || s.p === child[i].secondary) && !isIdeaPin(child[i], ba[k])) { // A14: a pin keeps its slot
            ba[k] = s; names.add(s.n); changed = true;
          }
        }
        child[i].bar = ba;
      }
      if (changed) {
        child[i].bar = legalizeBar(child[i], child[i].bar, plans[i], allegiance, R, getPool);
        child[i].role = barRole(child[i].bar);
      }
    }
    return child;
  }
  function lightNeedFill(members, settings, R, allegiance, frozen, getPool) {
    const tn = (settings && settings.teamNeeds) || {};
    const needHr = (tn.hardRes | 0) || ((settings.minimums || {}).res | 0);
    if (needHr > 0 && hardResCount(members) < needHr) {
      for (let i = 0; i < members.length && hardResCount(members) < needHr; i++) {
        if (frozen && frozen.has(i)) continue;
        const m = members[i];
        const P = (getPool || getDefaultPool)(m, allegiance).filter(s => isHardRes(s) && !s.e && (!s.v || pveAllowed(m)));
        if (!P.length) continue;
        const lock = lockNameSet(m);
        const slot = m.bar.map((s, j) => j).reverse().find(j => m.bar[j] && !m.bar[j].e && !lock.has(m.bar[j].n) && !isHardRes(m.bar[j]));
        if (slot == null) continue;
        const rest = m.bar.filter((_, j) => j !== slot);
        const pick = P.find(s => legalAdd(m, rest, s, allegiance));
        if (pick) m.bar[slot] = pick;
      }
    }
    const needHeal = tn.healers | 0;
    // When a Healer count is set it is exact: only fill designated healer slots, and
    // never sprinkle heals onto other bars (that is what auto-added a second healer).
    if (needHeal > 0) {
      const isHealerBar = m => roleFloorOK(m.bar || [], 'healer') || m.role === 'healer';
      let have = members.filter(isHealerBar).length;
      if (have < needHeal) {
        const prefer = members.map((m, i) => i).filter(i => {
          if (frozen && frozen.has(i)) return false;
          const m = members[i];
          return (m.requestedRole === 'healer' || m.identityRole === 'healer' || m.identity === 'healer') && !isHealerBar(m);
        }).concat(members.map((m, i) => i).filter(i => !(frozen && frozen.has(i)) && !isHealerBar(members[i])));
        for (const i of prefer) {
          if (have >= needHeal) break;
          const m = members[i];
          const P = (getPool || getDefaultPool)(m, allegiance).filter(s => !s.e && typeof isRealAllyHeal === 'function' && isRealAllyHeal(s) && (!s.v || pveAllowed(m)));
          if (!P.length) continue;
          const lock = lockNameSet(m);
          let added = 0;
          for (let k = 0; k < 3 && !roleFloorOK(m.bar, 'healer'); k++) {
            const slot = (m.bar || []).findIndex(s => s && !s.e && !lock.has(s.n) && !isRealAllyHeal(s));
            if (slot < 0) break;
            const rest = m.bar.filter((_, j) => j !== slot);
            const pick = P.find(s => legalAdd(m, rest, s, allegiance) && !rest.some(x => x.n === s.n));
            if (!pick) break;
            m.bar[slot] = pick; added++;
          }
          if (roleFloorOK(m.bar, 'healer')) { m.role = 'healer'; have++; }
        }
      }
    }
    plantIdentitySkills(members, allegiance, frozen, getPool);
  }
  function shellMember(specX, i, settings) {
    const useMod = settings.secMod !== false;
    const sec = specX.secondary || 'None';
    const tn = (settings && settings.teamNeeds) || {};
    const want = specX.requestedRole && specX.requestedRole !== 'any' ? specX.requestedRole : (specX.identityRole || null);
    const m = {
      primary: specX.primary, secondary: sec, leader: i === 0,
      allowPveOnly: !!specX.allowPveOnly,
      role: null, secMod: useMod && sec !== 'None' ? PRIMARY[sec] : null,
      preferredMainAttr: specX.preferred || null, _userPref: specX._userPref != null ? !!specX._userPref : !!(specX.preferred && specX.prefSource === 'user'),
      focus: 'medium', pets: !!settings.pets,
      lockedNames: (specX.locked || []).filter(Boolean),
      buildLocked: !!specX.buildLocked, profLocked: !!specX.profLocked,
      requestedRole: want || null,
      roleSource: specX.roleSource || null,
      _prefCleared: specX._prefCleared || null,
      physKind: specX.physKind || null,
      identity: specX.identity || null,
      identityRole: specX.identityRole || null,
      plannedRole: specX.plannedRole || null,
      mustElite: specX.mustElite && genNameOK(specX.mustElite) ? specX.mustElite : null,
      mustSkills: (specX.mustSkills || []).filter(genNameOK), // [req 8]
      forcedBar: (specX.forcedBar || specX.mustSkills || []).filter(genNameOK),
      minAttrs: specX.minAttrs ? Object.assign({}, specX.minAttrs) : null,
      maxAttrs: specX.maxAttrs ? Object.assign({}, specX.maxAttrs) : null,
      _pinSlot: i === 0 || (specX._pinSlot != null ? !!specX._pinSlot : slotIsPinned(specX, i)),
      _userRole: specX.roleSource === 'user' && !!(specX.requestedRole && specX.requestedRole !== 'any'),
      _suppressHealBias: (tn.healers | 0) > 0 && want !== 'healer',
      _suppressProtBias: (tn.protectors | 0) > 0 && want !== 'protector',
      _heroAI: !!(settings.teamNeeds && settings.teamNeeds.heroAI),
      _favorAoe: !!(settings.teamNeeds && settings.teamNeeds.favorAoe),
      _hardMode: !!settings.hardMode,
      _softBackline: specX._softBackline || null, // NB-11 fix 2
      _secFree: !!specX._secUnlocked, // NB-11 fix 11: Random secondary the need top-up may swap
      _idea: specX._idea || null, _ideaFill: specX._ideaFill || null, // v420.69.42 build-idea library
      _ideaLine: (specX._idea && specX.preferred) || null // A6/A7: the idea's line stays in charge of this bar
    };
    ensureWeaponLine(m, null);
    return m;
  }
  // Last-word stamp: a preset bubble forces its exact 8-skill wiki bars onto hero
  // slots. Call after post-GA / classic planters (MM, UA, need fill) so those
  // passes cannot replace a forced bar. Slot 1 (the player) is never stamped.
  function applyForcedBars(members, allegiance, frozen, only, settings) {
    (members || []).forEach((m, i) => {
      if (!m || i === 0 || m.leader) return;
      if (frozen && frozen.has(i)) return;
      if (only != null && i !== only) return;
      if (isBuildLocked(m) || m._poolHold) return; // [merge req 6] a build-locked bar is never restamped
      const names = (m.forcedBar && m.forcedBar.length >= 8) ? m.forcedBar : ((m.mustSkills && m.mustSkills.length >= 8) ? m.mustSkills : null);
      if (!names) return;
      const bar = [];
      const seen = new Set();
      for (let k = 0; k < 8; k++) {
        const s = findNamedSkill(names[k], m, allegiance);
        if (!s || seen.has(s.n)) return;
        if (s.v && !pveAllowed(m)) return;
        if (s.p && s.p !== 'Common' && s.p !== m.primary && s.p !== m.secondary) return; // [merge] wrong profession pair (e.g. user-picked secondary): keep the generated bar instead of throwing in encode
        seen.add(s.n);
        bar.push(s);
      }
      if (bar.filter(s => s && s.e).length > 1) return;
      // [merge req 6] user locks win over the forced wiki bar: each locked skill keeps its slot; a locked elite
      // replaces the forced elite (one elite per bar).
      const cur = m.bar || [];
      const lockAt = [];
      (m._locks || []).forEach(l => {
        const s = l && (l.skill || l); if (!s || !s.n) return;
        const ls = (m._lockSlots || []).find(x => x.n === s.n);
        let slot = ls ? ls.slot : cur.findIndex(x => x && x.n === s.n);
        if (slot == null || slot < 0 || slot > 7) slot = null;
        lockAt.push({ s: cur.find(x => x && x.n === s.n) || s, slot });
      });
      if (lockAt.length) {
        const keep = bar.slice();
        if (lockAt.some(p => p.s.e)) keep.forEach((s, k) => { if (s && s.e && !lockAt.some(p => p.s.n === s.n)) keep[k] = null; });
        const taken = new Set();
        lockAt.forEach(p => { if (p.slot != null) taken.add(p.slot); });
        lockAt.filter(p => p.slot == null).forEach(p => { // no recorded slot: first free position
          let k = keep.findIndex((s, j) => !taken.has(j) && s && s.n === p.s.n);
          if (k < 0) k = keep.findIndex((s, j) => !taken.has(j) && !s);
          if (k < 0) k = keep.map((s, j) => j).reverse().find(j => !taken.has(j));
          p.slot = k; taken.add(k);
        });
        const out = keep.map(s => (s && lockAt.some(p => p.s.n === s.n)) ? null : s); // lock moves to its own slot
        const displaced = [];
        lockAt.forEach(p => { if (out[p.slot]) displaced.push(out[p.slot]); out[p.slot] = p.s; });
        for (let k = 0; k < 8; k++) { if (!out[k] && displaced.length) out[k] = displaced.shift(); }
        if (out.some(s => !s)) return; // cannot build a full legal merged bar: leave the generated (lock-safe) bar
        bar.length = 0; out.forEach(s => bar.push(s));
      }
      // [merge req 8] a Force-UA hero keeps Unyielding Aura: it takes the forced bar's (unlocked) elite slot.
      const hadUA = cur.some(s => s && s.n === 'Unyielding Aura') && !!(settings && settings.teamNeeds && settings.teamNeeds.hardRes > 0); // UA kept for a res need
      if ((m._forceUA || hadUA) && !bar.some(s => s && s.n === 'Unyielding Aura')) {
        const ua = findNamedSkill('Unyielding Aura', m, allegiance);
        const j = bar.findIndex(s => s && s.e && !isLocked(m, s));
        const lockedElite = bar.some(s => s && s.e && isLocked(m, s));
        if (ua && !lockedElite) {
          if (j >= 0) bar[j] = ua;
          else if (m._forceUA) { const k = bar.map((s, q) => q).reverse().find(q => !isLocked(m, bar[q])); if (k != null) bar[k] = ua; }
        }
      }
      m.bar = bar;
      if (typeof finalize === 'function') finalize(m, allegiance, settings || {});
    });
  }
  function plantIdentitySkills(members, allegiance, frozen, getPool) {
    members.forEach((m, i) => {
      if (frozen && frozen.has(i)) return;
      const P = (getPool || getDefaultPool)(m, allegiance);
      const lock = new Set((m._locks || []).map(s => s.n));
      const plant = name => {
        if (!name || (m.bar || []).some(s => s && s.n === name)) return true;
        const s = (P || []).find(x => x && x.n === name) || findNamedSkill(name, m, allegiance);
        if (!s) return false;
        if (s.p && s.p !== 'Common' && s.p !== m.primary && s.p !== m.secondary) return false;
        if (s.v && !pveAllowed(m)) return false;
        if (s.e && (m.bar || []).some(x => x && x.e && lock.has(x.n))) return false;
        const keep = new Set([m.mustElite].concat(m.mustSkills || []).filter(Boolean));
        let slot = -1;
        if (s.e) slot = (m.bar || []).findIndex(x => x && x.e && !lock.has(x.n) && !keep.has(x.n));
        if (slot < 0) slot = (m.bar || []).map((x, j) => j).reverse().find(j => m.bar[j] && !m.bar[j].e && !lock.has(m.bar[j].n) && !keep.has(m.bar[j].n));
        if (slot == null || slot < 0) return false;
        const rest = m.bar.filter((_, j) => j !== slot);
        if (legalAdd(m, rest, s, allegiance) || true) {
          // legalAdd can reject elites on a full rest that already had an elite removed;
          // after removing the slot, rest should have no elite for a must-elite plant.
          const rest2 = m.bar.filter((_, j) => j !== slot);
          if (s.e && rest2.some(x => x && x.e) && !lock.has((m.bar[slot] && m.bar[slot].n) || '')) return false;
          if (rest2.some(x => x && x.n === s.n)) return false;
          m.bar[slot] = s;
          return true;
        }
        return false;
      };
      if (m.mustElite) plant(m.mustElite);
      (m.mustSkills || []).forEach(plant);
      if (m.identity === 'minion' || m.identity === 'discord_mm' || m.requestedRole === 'minion' || m.identityRole === 'minion') {
        plantMinionMasterSkills(m, allegiance, getPool, plant);
      }
      if (m.identity === 'discord_resto') {
        ['Spirit Light','Mend Body and Soul','Protective Was Kaolai','Soothing Memories','Life','Recuperation','Spirit Transfer'].forEach(n => {
          if ((m.bar || []).filter(s => s && (s.realAttr === 'Restoration Magic' || ['Spirit Light','Mend Body and Soul','Protective Was Kaolai','Soothing Memories','Life','Recuperation','Spirit Transfer'].includes(s.n))).length >= 3) return;
          plant(n);
        });
      }
      if (m.identity === 'discord_tainted') {
        ['Rotting Flesh','Poisoned Heart','Plague Sending','Plague Touch','Enfeebling Blood','Suffering'].forEach(n => {
          if ((m.bar || []).filter(s => s && s.f && s.f.has('condition_apply')).length >= 3) return;
          plant(n);
        });
      }
      if (m.identity === 'discord_hex') {
        ['Faintheartedness','Suffering','Reckless Haste','Price of Failure','Enfeeble','Defile Defenses','Vocal Minority'].forEach(n => {
          if ((m.bar || []).filter(s => s && s.f && s.f.has('hex_apply')).length >= 3) return;
          plant(n);
        });
      }
      if (m.identity === 'panic_mesmer') {
        plant('Blood Ritual');
        ['Shame','Backfire','Spiritual Pain','Mistrust','Cry of Frustration','Unnatural Signet','Wastrel\'s Demise'].forEach(n => {
          if ((m.bar || []).filter(s => s && s.f && s.f.has('hex_apply')).length >= 3) return;
          plant(n);
        });
      }
    });
  }
  const MM_CREATE = ['Animate Bone Minions','Animate Bone Fiend','Animate Shambling Horror','Animate Bone Horror','Animate Vampiric Horror','Animate Flesh Golem','Aura of the Lich','Jagged Bones'];
  const MM_UPKEEP = ['Blood of the Master',"Verata's Aura","Verata's Sacrifice",'Infuse Condition'];
  function plantMinionMasterSkills(m, allegiance, getPool, plantFn) {
    if (!m || isBuildLocked(m)) return;
    // A complete forced wiki bar must not be rewritten into a generic MM template.
    if ((m.forcedBar && m.forcedBar.length >= 8) || ((m.mustSkills || []).length >= 8)) return;
    if (!canUseDeathMagic(m)) return;
    if (!(m._userPref && m.preferredMainAttr && m.preferredMainAttr !== 'Death Magic')) m.preferredMainAttr = 'Death Magic';
    const plant = plantFn || function(name) {
      const P = (getPool || getDefaultPool)(m, allegiance);
      if (!name || (m.bar || []).some(s => s && s.n === name)) return true;
      const s = (P || []).find(x => x && x.n === name) || findNamedSkill(name, m, allegiance);
      if (!s) return false;
      if (s.e && m.mustElite && m.mustElite !== name && (m.bar || []).some(x => x && x.e && x.n === m.mustElite)) return false;
      if (s.e && (m.bar || []).some(x => x && x.e && x.n !== name)) return false;
      // v31: never overwrite a minion skill just planted (the upkeep plant used to replace the 2nd creator in the last slot)
      let slot = (m.bar || []).map((x, j) => j).reverse().find(j => m.bar[j] && !m.bar[j].e && !isMinionMaking(m.bar[j]) && !isMinionUpkeep(m.bar[j]) && !(m._locks || []).some(l => l.n === m.bar[j].n) && !(m.mustSkills || []).includes(m.bar[j].n));
      if (s.e) slot = (m.bar || []).findIndex(x => x && x.e && !(m._locks || []).some(l => l.n === x.n));
      if (slot == null || slot < 0) return false;
      m.bar[slot] = s;
      return true;
    };
    MM_CREATE.forEach(n => { if (minionMakingCount(m) >= 2) return; plant(n); });
    MM_UPKEEP.forEach(n => { if (minionUpkeepCount(m) >= 1) return; plant(n); });
  }
  function stripRoleSkills(m, role, allegiance, getPool) {
    const pred = role === 'healer' ? isRealAllyHeal : role === 'protector' ? isRealAllyProt : (s => roleSkillOK(role, s));
    const lock = lockNameSet(m);
    const P = (getPool || getDefaultPool)(m, allegiance).filter(s => s && !s.e && !pred(s) && (!s.v || pveAllowed(m)));
    for (let k = 0; k < 6 && roleFloorOK(m.bar || [], role); k++) {
      const slot = (m.bar || []).map((s, j) => j).reverse().find(j => m.bar[j] && pred(m.bar[j]) && !lock.has(m.bar[j].n) && !m.bar[j].e);
      if (slot == null) break;
      const rest = m.bar.filter((_, j) => j !== slot);
      const pick = P.find(s => legalAdd(m, rest, s, allegiance) && !rest.some(x => x && x.n === s.n));
      if (!pick) break;
      m.bar[slot] = pick;
    }
  }
  function promoteToRole(m, role, allegiance, getPool) {
    if (!ROLE_FLOOR[role] || roleFloorOK(m.bar || [], role)) return roleFloorOK(m.bar || [], role);
    const pred = ROLE_FLOOR[role].ok;
    const lock = new Set((m._locks || []).map(s => s.n));
    const keep = new Set([m.mustElite].concat(m.mustSkills || []).filter(Boolean));
    const P = (getPool || getDefaultPool)(m, allegiance).filter(s => s && !s.e && pred(s) && (!s.v || pveAllowed(m)));
    const probe = Object.assign({}, m, { role });
    const ts0 = { pr: new Map(), co: new Map(), res: 0, spirits: 0 };
    // v30: pick the role skill and the slot that leave the best bar for the new role (was: first pool skill
    // over the first non-role slot, which produced the 1.0-scored bars).
    for (let k = 0; k < 4 && !roleFloorOK(m.bar, role); k++) {
      const open = (m.bar || []).map((s, j) => j).filter(j => { const s = m.bar[j]; return s && !s.e && !lock.has(s.n) && !keep.has(s.n) && !pred(s); });
      if (!open.length || !P.length) break;
      let best = null, bestV = -Infinity;
      for (const pick of P.slice(0, 30)) {
        if (m.bar.some(x => x && x.n === pick.n)) continue;
        for (const j of open) {
          const rest = m.bar.filter((_, q) => q !== j);
          if (!legalAdd(m, rest, pick, allegiance)) continue;
          const bar = m.bar.slice(); bar[j] = pick;
          let v; try { v = evaluateBar(probe, bar, ts0, 8).score; } catch (e) { v = -1e9; }
          if (v > bestV) { bestV = v; best = bar; }
        }
      }
      if (!best) break;
      m.bar = best;
    }
    return roleFloorOK(m.bar || [], role);
  }
  function forceMinionMasterNeeds(members, settings, allegiance, frozen, getPool, R, only) {
    const mins = (settings && settings.minimums) || {};
    applyMinionPreferred(members, mins);
    members.forEach((m, i) => {
      if (only != null && i !== only) return;
      if (frozen && frozen.has(i)) return;
      if (isBuildLocked(m)) return;
      if (m.requestedRole === 'minion' || m.identityRole === 'minion' || m.identity === 'minion' || m.identity === 'discord_mm' || m.role === 'minion') {
        plantMinionMasterSkills(m, allegiance, getPool);
      }
    });
    ensureMinionMasters(members, allegiance, mins, only);
    fallbackPoolForMinionMasters(members, allegiance, mins, only, settings, R);
    members.forEach((m, i) => {
      if (only != null && i !== only) return;
      if (frozen && frozen.has(i)) return;
      if (isBuildLocked(m)) return;
      if (!isMinionMaster(m) && (m.requestedRole === 'minion' || m.identityRole === 'minion' || m.identity === 'minion' || m.identity === 'discord_mm' || m.role === 'minion')) {
        plantMinionMasterSkills(m, allegiance, getPool);
      }
    });
    const need = mins.minionMasters | 0;
    if (need > 0) {
      const keep = m => m.requestedRole === 'minion' || m.identityRole === 'minion' || m.identity === 'minion' || m.identity === 'discord_mm';
      let extras = members.map((m, i) => ({ m, i })).filter(({ m, i }) => isMinionMaster(m) && !keep(m) && !(frozen && frozen.has(i)) && !isBuildLocked(m) && (only == null || i === only));
      while (members.filter(isMinionMaster).length > need && extras.length) {
        const x = extras.pop();
        // Drop surplus accidental MMs by clearing the minion role so they are not labelled MM.
        if (x.m.role === 'minion' && x.m.requestedRole !== 'minion') x.m.role = barRole(x.m.bar || []) === 'minion' ? 'caster' : barRole(x.m.bar || []);
        // Replace minion-making skills so isMinionMaster is no longer true.
        const lock = lockNameSet(x.m);
        (x.m.bar || []).forEach((s, j) => {
          if (!s || lock.has(s.n) || s.e) return;
          if (isMinionMaking(s) || isMinionUpkeep(s)) x.m.bar[j] = null;
        });
        if ((x.m.bar || []).some(s => !s)) {
          const P = (getPool || getDefaultPool)(x.m, allegiance).filter(s => s && !s.e && !isMinionMaking(s) && !isMinionUpkeep(s));
          x.m.bar = x.m.bar.map(s => s || P.find(q => q && !(x.m.bar || []).some(b => b && b.n === q.n)) || s);
        }
      }
    }
  }
  // User-set Healer/Protector counts are exact. Surplus main-role bars that were not
  // requested by the user have their extra role skills swapped out (locks always win).
  // Unset counts (0 = off) are left alone, including naturally rolled healers.
  function enforceExactRoleCounts(members, settings, frozen, allegiance, getPool) {
    const tn = (settings && settings.teamNeeds) || {};
    const frozenIdx = m => { const i = members.indexOf(m); return (frozen && frozen.has(i)) || isBuildLocked(m) || !!m._poolHold; };
    const fix = (role, need) => {
      if ((need | 0) <= 0) return;
      const isRole = m => {
        // v30: a Healer / Protector only counts when its bar really backs the tag (3+ heals / prots), so a
        // smiting bar labelled Healer is promoted with real heals instead of being left as a fake healer.
        if (role === 'healer') return qualifiesHealer(m) && (frozenIdx(m) || roleFloorOK(m.bar || [], 'healer'));
        if (role === 'protector') return qualifiesProtector(m) && (frozenIdx(m) || roleFloorOK(m.bar || [], 'protector'));
        if (role === 'physical' || role === 'caster') return qualifiesNeed(m, role);
        return m && (m.role === role || roleFloorOK(m.bar || [], role));
      };
      const keepPri = i => {
        const m = members[i];
        if (frozen && frozen.has(i)) return 0;
        if (m.requestedRole === role || m.identityRole === role || m.identity === role) return 1;
        return 2;
      };
      let idxs = members.map((_, i) => i).filter(i => isRole(members[i]));
      idxs.sort((a, b) => keepPri(a) - keepPri(b) || a - b);
      // v30: Physical / Caster are forced minimums (TEAM_NEED_DEFS exact: false), never capped.
      const capped = !(role === 'physical' || role === 'caster') || !!(TEAM_NEED_DEFS[role] && TEAM_NEED_DEFS[role].exact);
      while (capped && idxs.length > need) {
        const i = [...idxs].reverse().find(j => keepPri(j) > 1);
        if (i == null) break;
        if (role === 'physical' || role === 'caster') {
          const alt = (members[i].requestedRole && members[i].requestedRole !== role && members[i].requestedRole !== 'any')
            ? members[i].requestedRole : 'support';
          members[i].role = alt;
        } else {
          stripRoleSkills(members[i], role, allegiance, getPool);
          if (members[i].requestedRole && members[i].requestedRole !== role && ROLE_FLOOR[members[i].requestedRole] && roleFloorOK(members[i].bar, members[i].requestedRole)) {
            members[i].role = members[i].requestedRole;
          } else {
            members[i].role = barRole(members[i].bar);
          }
        }
        idxs = members.map((_, i) => i).filter(i => isRole(members[i]));
      }
      idxs = members.map((_, i) => i).filter(i => isRole(members[i]));
      if (idxs.length < need) {
        // v30: only promote bars whose profession can honestly wear the role (no "Caster" Assassin daggers,
        // no "Physical" Monk), and never a bar the user gave a different role.
        const compat = i => {
          const m = members[i];
          if (m._userRole && m.requestedRole && m.requestedRole !== role) return false;
          if ((role === 'healer' || role === 'protector') && m.primary !== 'Monk') return false;
          if (role === 'caster' && MARTIAL_PROFS.has(m.primary)) return false;
          if (role === 'physical' && !MARTIAL_PROFS.has(m.primary)) return false;
          if (role === 'physical' || role === 'caster') {
            // Never turn the backline Monks, a minion master, or a slot planned for another job into damage.
            if (m.primary === 'Monk') return false;
            if (m.role === 'healer' || m.role === 'protector' || m.role === 'minion' || isMinionMaster(m)) return false;
            const planned = m.identityRole || m.plannedRole;
            if (planned && planned !== role && (planned === 'healer' || planned === 'protector' || planned === 'minion')) return false;
          }
          return true;
        };
        const closeness = i => (members[i].plannedRole === role ? 100 : 0) + roleSkillCount(members[i].bar || [], role);
        const cand = members.map((_, i) => i).filter(i => {
          if (frozen && frozen.has(i)) return false;
          if (isRole(members[i]) || !compat(i)) return false;
          return keepPri(i) === 1 || members[i].requestedRole === role;
        }).concat(members.map((_, i) => i).filter(i => !(frozen && frozen.has(i)) && !isRole(members[i]) && compat(i)).sort((a, b) => closeness(b) - closeness(a)));
        for (const i of cand) {
          if (idxs.length >= need) break;
          if (promoteToRole(members[i], role, allegiance, getPool)) {
            members[i].role = role;
            idxs.push(i);
          }
        }
      }
    };
    fix('healer', tn.healers);
    fix('protector', tn.protectors);
    fix('physical', ((tn.damage || {}).physical) | 0);
    fix('caster', ((tn.damage || {}).caster) | 0);
  }

  // [req 8] Force UA on Backline: pick that many backline heroes (members 2..N) and make Unyielding Aura their elite.
  // Backline = a Healer / Protector hero (requested, preset or Team Needs plan) that can cast a Monk elite; if there are
  // not enough, other Monk-primary heroes with no front/mid-line job fill in. A hero with a different LOCKED elite is
  // never used (locks win). Returns warnings when fewer heroes could take it.
  // Spec stage: when fewer hero slots are planned as Healer / Protector than Force UA asks for, free Random hero slots
  // (no user profession, role, attribute or skill lock) become Monk backline slots that must carry Unyielding Aura.
  function assignForceUASlots(spec, settings) {
    const want = (((settings && settings.teamNeeds) || {}).forceUA) | 0;
    if (want <= 0) return spec;
    const back = x => ['healer', 'protector'].includes(x && (x.requestedRole || x.identityRole || x.plannedRole));
    let have = spec.filter((x, i) => i > 0 && back(x) && (x.primary === 'Monk' || x.primary === RANDOM || !x.primary || x.secondary === 'Monk')).length;
    const tn = (settings && settings.teamNeeds) || {};
    // A Healer / Protector count the user set is exact, so an extra UA Monk only takes a backline role whose count is off.
    const role = (tn.protectors | 0) === 0 ? 'protector' : ((tn.healers | 0) === 0 ? 'healer' : null);
    const free = x => x && !back(x) && !x.buildLocked && !x.profLocked && !x.identity && !x.mustElite
      && !(x.profSource === 'user' && x.primary && x.primary !== RANDOM) && !(x.requestedRole && x.roleSource === 'user')
      && !x.preferred && !(x.locked || []).length;
    if (!role) return spec; // both counts set by the user: stampForceUA reports the shortfall instead of adding a backline hero
    const cands = spec.map((x, i) => i).filter(i => i > 0 && free(spec[i])).sort((a, b) => (spec[a].plannedRole ? 1 : 0) - (spec[b].plannedRole ? 1 : 0) || b - a);
    for (const i of cands) {
      if (have >= want) break;
      const x = spec[i];
      spec[i] = Object.assign({}, x, { primary: 'Monk', profSource: 'preset', mustElite: 'Unyielding Aura', plannedRole: role, requestedRole: role, roleSource: 'preset', _uaSlot: true });
      have++;
    }
    // [merge req 8] a preset bubble stamps every hero slot, and its backline (ST / SoS / BiP) has no Monk to carry UA.
    // The Force UA count is the user's explicit number, so it wins over the preset composition: the preset's
    // lowest-priority non-backline heroes (control / caster first, then from the end of the preset queue) become UA
    // Monks. Never a user-picked, locked or role-picked slot. The swap is reported as a warning.
    const presetOn = !!(tn.preset && tn.preset !== 'Custom');
    if (have < want && presetOn) {
      const backId = x => ['healer', 'protector', 'support'].includes(x.identityRole);
      const userRole = x => x && x.roleSource === 'user' && x.requestedRole && x.requestedRole !== 'any' && x.requestedRole !== 'random';
      const convertible = x => x && x.identity && !back(x) && !x.buildLocked && !x.profLocked && !(x.locked || []).length
        && x.profSource !== 'user' && !userRole(x);
      const pc = spec.map((x, i) => i).filter(i => i > 0 && convertible(spec[i]))
        .sort((a, b) => (backId(spec[a]) ? 1 : 0) - (backId(spec[b]) ? 1 : 0) || b - a);
      const notes = spec._uaNotes || [];
      let k = 0;
      for (const i of pc) {
        if (have >= want) break;
        const x = spec[i];
        const r = role || (k % 2 ? 'healer' : 'protector'); k++;
        spec[i] = Object.assign({}, x, { primary: 'Monk', secondary: RANDOM, profSource: 'preset', identity: null, identityRole: r, forcedBar: [], mustSkills: [],
          mustElite: 'Unyielding Aura', preferred: null, minAttrs: null, maxAttrs: null, plannedRole: r, requestedRole: r, roleSource: 'preset', _uaSlot: true });
        notes.push('Force UA on Backline: the ' + tn.preset + ' ' + x.identity + ' hero was swapped for a UA Monk ' + r + '.');
        have++;
      }
      spec._uaNotes = notes;
    }
    if (have < want) {
      const notes = spec._uaNotes || [];
      notes.push('Force UA on Backline: only ' + have + ' of ' + want + ' could be placed on a backline hero. Unyielding Aura will not be put on the player (member 1). If you Generate anyway, Force UA may be shown as Not Met.');
      spec._uaNotes = notes;
    }
    return spec;
  }
  // NB-10 fix 5: warn when Force UA needs to replace a preset identity, or cannot be placed at all.
  // Never recommends putting UA on the player.
  function detectForceUAPlacement(spec, settings) {
    const want = (((settings && settings.teamNeeds) || {}).forceUA) | 0;
    if (want <= 0) return null;
    const copy = (spec || []).map(x => Object.assign({}, x));
    const next = assignForceUASlots(copy, settings);
    const notes = (next._uaNotes || []).slice();
    let placed = next.filter((x, i) => i > 0 && x && (x._uaSlot || x.mustElite === 'Unyielding Aura')).length;
    // 12-11: with BOTH Healer and Protector counts set, the slots are not stamped here; the generator plans those
    // backline Monk seats later and stampForceUA puts UA on them. Count the hero seats that can be one of them.
    const tnu = (settings && settings.teamNeeds) || {};
    if (placed < want && (tnu.healers | 0) > 0 && (tnu.protectors | 0) > 0) {
      const seats = (spec || []).filter((x, i) => i > 0 && x && !x.buildLocked && (slotCanBeMonkRole(x, 'healer') || slotCanBeMonkRole(x, 'protector'))).length;
      placed = Math.min(want, placed + Math.min(seats, (tnu.healers | 0) + (tnu.protectors | 0)));
    }
    const replaced = notes.filter(n => /swapped for a UA Monk/.test(n));
    if (placed >= want && !replaced.length) return null;
    const preset = ((settings && settings.teamNeeds) || {}).preset || 'the current preset';
    if (placed >= want && replaced.length) {
      return {
        hasConflict: true, kind: 'replaceIdentity', placed, want, notes,
        message: 'Force UA on Backline cannot use a free hero slot because ' + preset + ' already claims the hero seats. Generate will replace ' + replaced.length + ' preset identit' + (replaced.length === 1 ? 'y' : 'ies') + ' with a UA Monk (not the player). Continue to allow that swap, or Cancel to change Force UA or the party.'
      };
    }
    return {
      hasConflict: true, kind: 'cannotPlace', placed, want, notes,
      message: 'Force UA on Backline cannot be placed on a backline hero with the current professions, locks, and identities. Unyielding Aura will not be put on the player. If you Generate anyway, Force UA will be shown as Not Met.'
    };
  }
  function stampForceUA(members, settings, frozen) {
    const want = (((settings && settings.teamNeeds) || {}).forceUA) | 0;
    if (want <= 0) return [];
    const UA = 'Unyielding Aura';
    const tn0 = (settings && settings.teamNeeds) || {};
    const job = m => m.requestedRole || m.identityRole || m.plannedRole || null;
    const ok = (m, i) => i > 0 && m && !(frozen && frozen.has(i)) && !isBuildLocked(m) && (m.primary === 'Monk' || m.secondary === 'Monk')
      && !(m._locks || []).some(s => s && s.e && s.n !== UA);
    const idx = members.map((_, i) => i).filter(i => ok(members[i], i));
    // NB-11 fix 5: when the user set Healer / Protector counts, UA goes on one of those asked seats first.
    const askedSeat = m => (m.requestedRole === 'healer' && (tn0.healers | 0) > 0) || (m.requestedRole === 'protector' && (tn0.protectors | 0) > 0);
    const rank = i => { const m = members[i], j = job(m), back = j === 'healer' || j === 'protector';
      return back ? (m.primary === 'Monk' ? (askedSeat(m) ? 0 : 1) : 2) : (m.mustElite === UA ? 0 : (!j && m.primary === 'Monk' ? 3 : 9)); };
    const chosen = idx.filter(i => rank(i) < 9).sort((a, b) => rank(a) - rank(b) || b - a).slice(0, want);
    chosen.forEach(i => { const m = members[i]; m._forceUA = true; m.mustElite = UA;
      if (m._idea) { m._idea = null; m._ideaFill = null; m.mustSkills = []; m.forcedBar = []; } }); // A14: a forced UA replaces the idea's elite, so that seat drops its idea (its pins would fight UA)
    const tn = (settings && settings.teamNeeds) || {};
    return chosen.length < want ? ['Force UA on Backline: only ' + chosen.length + ' of ' + want + ' backline heroes can carry Unyielding Aura (it needs a Monk Healer / Protector hero' + ((tn.healers | 0) > 0 && (tn.protectors | 0) > 0 ? '; your exact Healer and Protector counts leave no room for another backline hero' : '') + '; a hero with another locked elite is left alone).'] : [];
  }
  // After the GA: a forced-UA hero that still lacks it gets it as its elite (rare; the GA penalty normally lands it).
  function finishForceUA(members, plans, allegiance, frozen, only, settings, getPool) {
    members.forEach((m, i) => {
      if (!m || !m._forceUA || (frozen && frozen.has(i)) || (only != null && i !== only)) return;
      if ((m.bar || []).some(s => s && s.n === 'Unyielding Aura')) return;
      const ua = findNamedSkill('Unyielding Aura', m, allegiance);
      if (!ua) return;
      if ((m.bar || []).some(s => s && s.e && isLocked(m, s))) return; // [merge] locked elite wins
      const lockN = new Set(((plans && plans[i] && plans[i].placed) || []).map(p => p.s.n).concat((m._locks || []).map(s => s && s.n)));
      let j = m.bar.findIndex(s => s && s.e && !lockN.has(s.n));
      if (j < 0) j = m.bar.map((s, k) => k).reverse().find(k => m.bar[k] && !lockN.has(m.bar[k].n) && !(m.mustSkills || []).includes(m.bar[k].n));
      if (j == null || j < 0) return;
      m.bar = m.bar.slice(); m.bar[j] = ua;
      try { finalize(m, allegiance, settings); } catch (e) { /* keep */ }
    });
  }
  // NB-11 fix 2: with Healers and Protectors both at 0 (off) in a 6-8 member party, steer one hero toward a real
  // backline seat: a planned or rolled Monk hero is tagged, or one randomly drawn hero becomes a Monk. Soft only:
  // nothing becomes a requirement, user-picked / locked / identity / role-picked slots are never changed.
  function markSoftBackline(spec, settings, R, priRandom, secUnlocked) {
    const tn = (settings && settings.teamNeeds) || {};
    if (!spec || spec.length < 6 || (tn.healers | 0) > 0 || (tn.protectors | 0) > 0) return spec;
    spec = spec.map(x => Object.assign({}, x));
    const heroes = spec.map((_, i) => i).filter(i => i > 0 && spec[i]);
    const isBackIdent = x => x.primary === 'Monk' && ['healer', 'protector'].includes(x.identityRole || x.requestedRole);
    if (heroes.some(i => isBackIdent(spec[i]))) return spec;
    const userRole = x => !!(x.roleSource === 'user' && x.requestedRole && x.requestedRole !== 'any' && x.requestedRole !== 'random');
    const steerable = x => !x.identity && !x.mustElite && !x.buildLocked && !userRole(x) && !(x.requestedRole && x.requestedRole !== 'any' && x.requestedRole !== 'random');
    let tagged = 0;
    heroes.forEach(i => {
      const x = spec[i];
      if (x.primary === 'Monk' && steerable(x) && x.plannedRole !== 'minion') {
        x._softBackline = x.plannedRole === 'protector' ? 'protector' : 'healer';
        x.plannedRole = x._softBackline; tagged++;
      }
    });
    if (tagged) return spec;
    const free = heroes.filter(i => {
      const x = spec[i];
      return priRandom[i] && steerable(x) && !x.profLocked && !(x.locked || []).length && x.secondary !== 'Monk' && !x.physKind
        && x.plannedRole !== 'minion' && !(x.profSource === 'user' && x.primary && x.primary !== RANDOM);
    });
    if (!free.length) return spec;
    const pref = r => (r === 'physical' ? 2 : (r === 'caster' ? 0 : 1));
    free.sort((a, b) => pref(spec[b].plannedRole) - pref(spec[a].plannedRole) || b - a);
    const i = free[0], x = spec[i];
    x.primary = 'Monk'; x.preferred = null;
    if (secUnlocked[i] || x.secondary === 'Monk') {
      const used = new Set(spec.filter(y => y && y.primary === 'Monk').map(y => y.secondary));
      const opts = ['Mesmer', 'Ritualist', 'Necromancer', 'Paragon', 'Elementalist', 'Ranger', 'Dervish'].filter(q => !used.has(q));
      x.secondary = opts.length ? opts[Math.floor(R() * opts.length) % opts.length] : 'Mesmer';
    }
    x._softBackline = 'healer'; x.plannedRole = 'healer';
    return spec;
  }
  function generatePartyGA(spec, settings, seed, prev, opts) {

    opts = opts || {};
    if (!DB) throw new Error('call init(skills) first');
    settings = mergeTeamNeeds(settings || {});
    RECENT = (settings.avoidSkills && settings.avoidSkills.length) ? new Set(settings.avoidSkills) : null;
    setSeen(settings.avoidBars);
    RECENT_PRI = null;
    if (RECENT) { // a profession with 4+ skills on screen led a bar last time
      const pc = new Map(); for (const sk of DB.all) if (RECENT.has(sk.n) && sk.p !== 'Common') pc.set(sk.p, (pc.get(sk.p) || 0) + 1);
      RECENT_PRI = new Set([...pc.entries()].filter(e => e[1] >= 4).map(e => e[0]));
    }
    memoReset(true);
    if (seed == null) seed = hiddenSeed();
    const R = rng(seed);
    const cancelled = () => !!(opts.cancelled && opts.cancelled());
    const progress = (info) => { if (opts.onProgress) opts.onProgress(info); };
    const rerollOnly = prev && prev.reroll != null ? prev.reroll : null;
    // v30: a slot with a profession but no profSource is a user pick (same default as the app's currentSpec),
    // so count needs never rewrite it (a locked Warrior member 1 was turned into a Monk).
    spec = sanitizeSpecPrefs(clampPartySpec(normalizeSpecPairs(spec || []))).map(x => (x && !x.profSource) ? Object.assign({}, x, { profSource: (x.primary && x.primary !== RANDOM) ? 'user' : 'random' }) : x);
    spec = normalizePhysRoles(spec);
    // v30: pins come from what the user set, never from preset identities, count needs or pools stamped below
    // (a stamped identity left every hero pinned, so heroes stopped sorting W, D, A, P, Ra, E, Me, N, Rt, Mo).
    const userPins = spec.map((x, i) => slotIsPinned(x, i));
    // v30: stamp preset identities and count needs (Monk backline, MM, damage roles) first, then draw pool
    // bars that fit those stamped roles. Drawing pools first left a Warrior pool pick tagged Caster.
    const uaPresetNotes = [];
    if (rerollOnly == null) {
      spec = applyPresetIdentities(spec, settings, seed == null ? Date.now() : seed);
      spec = assignCountNeeds(spec, settings, seed == null ? Date.now() : seed);
      spec = assignPhysKindNeeds(spec, settings, userPins);
      spec = assignForceUASlots(spec, settings); // [req 8]
      uaPresetNotes.push(...(spec._uaNotes || []));
    }
    if (rerollOnly == null) { const notes = spec._uaNotes; spec = spec.map(x => loosenPresetBar(x, R)); if (notes) spec._uaNotes = notes; }
    // v20/v28: the default GA path must honor settings.pools the same way classic generate does.
    const poolPick = choosePoolBars(spec, settings, R, prev, rerollOnly);
    spec = poolPick.spec;
    const poolWarns = poolPick.warnings || [];
    spec.forEach((x, i) => { x._pinSlot = !!userPins[i]; });
    // Draw random professions (a re-roll keeps the current pair).
    // NB-10 fix 1: only a Random (unset) secondary may be mutated. A user-picked secondary, including None,
    // stays put even when the primary is Random or the slot later has randomProfession.
    const secUnlocked = (spec || []).map(x => !x.profLocked && (x.secondary === 'Random' || !x.secondary));
    const priRandom = (spec || []).map(x => !!x && (x.primary === RANDOM || !x.primary)); // NB-11 fix 2
    spec = rerollOnly != null && prev && prev.members
      ? spec.map((x, i) => (isRandomSlot && isRandomSlot(x) && prev.members[i]
        ? Object.assign({}, x, { primary: prev.members[i].primary, secondary: prev.members[i].secondary, randomProfession: true })
        : x))
      : resolveRandomProfessions(spec, R, prev, settings);
    if (rerollOnly != null) spec = applyDefaultPhysKinds(spec, settings);
    spec.forEach((x, i) => { if (secUnlocked[i]) x._secUnlocked = true; });
    if (rerollOnly == null) spec = markSoftBackline(spec, settings, R, priRandom, secUnlocked); // NB-11 fix 2
    spec = applyIdeas(spec, settings, R, rerollOnly, prev, opts); // v420.69.42 build-idea library
    spec = fillNeedSeatCores(spec, R); // 12-11 variety: Minions / Spirits seats that drew no idea
    const allegiance = pickAllegiance(settings, prev, R);
    const poolAlt = [];
    let members = spec.map((x, i) => {
      if (x.buildLocked && prev && prev.members && prev.members[i] && (prev.members[i].bar || []).length === 8) {
        return cloneFrozen(prev.members[i]);
      }
      // v30: a pool (Pre-made / PvXwiki) bar is a candidate, not a hold. The GA evolves a bar for the same
      // professions and the pool bar is kept only when the team scores at least as well with it (see below).
      if (x._poolEntry) { poolAlt[i] = poolMemberFrom(x._poolEntry, x, i, settings, 'medium'); return shellMember(Object.assign({}, x, { _poolEntry: null }), i, settings); }
      return shellMember(x, i, settings);
    });
    const lockWarns = [], lockWarnsPre = [];
    for (let i = 0; i < members.length; i++) {
      const m = members[i];
      if (isBuildLocked(m) && !m._poolHold) continue;
      const v = validateLocks(m, allegiance);
      // v30: locks never block Generate (standing rule). Illegal locks are left to coerceLockPlan, which keeps
      // what it can and warns about the rest (v28 had made the GA abort here).
      if (v.errors.length) lockWarnsPre.push(memberLabel(i) + ': ' + v.errors.join(' '));
      if (!m.preferredMainAttr && v.suggestedPref) m.preferredMainAttr = v.suggestedPref;
      if (!m.role && v.suggestedRole) m.role = v.suggestedRole;
    }
    const lockIssues = [];
    const usedThemes = new Set(); // each member gets its own style when its professions allow it
    const plans = members.map((m, i) => {
      const plan = coerceLockPlan(m, allegiance);
      (plan.warnings || []).forEach(w => lockWarns.push(memberLabel(i) + ': ' + w));
      (plan.dropped || []).forEach(d => lockIssues.push({ member: i, skill: d.n, reason: d.why }));
      m._locks = plan.placed.map(p => p.s);
      m._lockSlots = plan.placed.map(p => ({ n: p.s.n, slot: p.slot }));
      m.lockedNames = plan.placed.map(p => p.s.n);
      ensureWeaponLine(m, R);
      if (!m._frozen && !isBuildLocked(m) && R() < 0.8) { try { m._theme = pickTheme(m, R, getDefaultPool(m, allegiance), usedThemes); if (m._theme) usedThemes.add(m._theme); } catch (e) { m._theme = null; } }
      return plan;
    });
    const frozen = new Set();
    if (rerollOnly != null && prev && prev.members) {
      members = members.map((m, i) => {
        if (i === rerollOnly) return m;
        const c = cloneMember(prev.members[i]);
        c._frozen = true;
        frozen.add(i);
        return c;
      });
    }
    const uaWarns = rerollOnly == null ? stampForceUA(members, settings, frozen) : [];
    const popN = rerollOnly != null ? GA.rerollPop : GA.pop;
    const gens = rerollOnly != null ? GA.rerollGens : GA.gens;
    const kTour = GA.tournament;
    const poolMemo = new Map();
    const getPool = (m, allg) => {
      const key = (m.primary || '') + '|' + (m.secondary || '') + '|' + (pveAllowed(m) ? '1' : '0') + '|' + (m.pets ? '1' : '0') + '|' + (m.secMod || '') + '|' + (allg || '');
      let P = poolMemo.get(key);
      if (!P) { P = getDefaultPool(m, allg); poolMemo.set(key, P); }
      return P;
    };
    const mmSeed = Math.max(((settings.teamNeeds || {}).damage || {}).minions | 0, (settings.minimums || {}).minionMasters | 0) > 0
      || members.some(m => m && m.plannedRole === 'minion' && m.primary === 'Necromancer')
      || members.some(m => m && m._idea && m.requestedRole === 'minion'); // v420.69.42: a minion idea (any primary with Necromancer) is seeded like a planned minion master // v420.69.42: random-mix minion slots
    // [req 2] Needs drive the GA from generation 0: half of the first population is drawn with every requested
    // skill need biased in, and every child is mutated with a bias toward the needs it is still short on.
    const allNeedPreds = unmetNeedPreds([], settings.teamNeeds, true);
    const resAsk = ((settings.teamNeeds || {}).hardRes | 0) > 0;
    let seedNo = 0;
    function makeIndividual() {
      const biased = (seedNo++ % 2) === 0;
      return members.map((m, i) => {
        if (m._frozen) return cloneMember(m);
        if (isBuildLocked(m) && m.bar && m.bar.length === 8) { const c = cloneMember(m); c._frozen = true; return c; }
        const x = cloneMember(m);
        if (biased) { x._needBias = allNeedPreds; x._resNeed = resAsk; }
        x.bar = randomLegalBar(x, R, allegiance, plans[i], getPool);
        // v30: seed the planned minion master slot with MM skills so the GA tunes a real MM bar instead of
        // having three MM skills dropped onto a finished caster bar afterwards.
        if (mmSeed && (x.plannedRole === 'minion' || x.requestedRole === 'minion' || x.identityRole === 'minion' || x.identity === 'minion') && R() < 0.75) {
          try { plantMinionMasterSkills(x, allegiance, getPool); } catch (e) { /* keep the random bar */ }
        }
        x.role = barRole(x.bar);
        return x;
      });
    }
    const pop = [];
    for (let i = 0; i < popN; i++) pop.push(makeIndividual());
    let fits = pop.map(ind => fitnessTeam(ind, settings));
    let evals = pop.length;
    let bestI = 0;
    for (let i = 1; i < pop.length; i++) if (fits[i] > fits[bestI]) bestI = i;
    let best = pop[bestI].map(m => cloneMember(m)), bestFit = fits[bestI];
    progress({ gen: 0, gens, pct: 0, bestFit, evals });
    for (let g = 1; g <= gens; g++) {
      if (cancelled()) break;
      const ranked = pop.map((_, i) => i).sort((a, b) => fits[b] - fits[a]);
      const next = [], nextFit = [];
      for (let e = 0; e < Math.min(GA.elite, pop.length); e++) {
        const i = ranked[e];
        next.push(pop[i].map(m => cloneMember(m)));
        nextFit.push(fits[i]);
      }
      while (next.length < popN) {
        const p1 = tournamentPick(pop, fits, R, kTour);
        const p2 = tournamentPick(pop, fits, R, kTour);
        let child = crossoverTeam(p1, p2, R, plans, allegiance, spec, getPool);
        stampNeedBias(child, settings.teamNeeds); // [req 2]
        child = child.map((m, i) => mutateMember(m, R, plans[i], allegiance, spec[i], getPool));
        if (rerollOnly != null) {
          child = child.map((m, i) => i === rerollOnly ? m : cloneMember(members[i]));
        }
        next.push(child);
        nextFit.push(fitnessTeam(child, settings));
        evals++;
      }
      pop.length = 0; fits = nextFit;
      for (const ind of next) pop.push(ind);
      for (let i = 0; i < pop.length; i++) if (fits[i] > bestFit) { bestFit = fits[i]; best = pop[i].map(m => cloneMember(m)); }
      if (g === gens || g % 4 === 0) progress({ gen: g, gens, pct: Math.round(100 * g / gens), bestFit, evals });
    }
    // v420.69.42 polish: a short hill climb on the winning party. Each member gets a few single-member mutations and
    // keeps one only when the whole team scores higher, so weak slots get fixed without undoing team needs.
    if (!cancelled() && GA.polishTries > 0) {
      const mut0 = GA.mutateSkill; GA.mutateSkill = Math.max(mut0, 0.2);
      try {
      for (let round = 0; round < 2; round++) {
        let improved = false;
        for (let i = 0; i < best.length; i++) {
          const m = best[i];
          if (!m || m._frozen || isBuildLocked(m) || (rerollOnly != null && i !== rerollOnly)) continue;
          // first a targeted repair of the bar's weakest slot, then random single-member tries
          { let fixed = false;
            for (let rep = 0; rep < 6; rep++) { // keep repairing this bar while each repair helps the team
              const cur = best[i];
              const c = repairMember(cur, R, plans[i], allegiance, getPool, teamState(best, i), best.length);
              if (!c) break;
              const cand = best.map((x, j) => (j === i ? c : x)); const f = fitnessTeam(cand, settings); evals++;
              if (f > bestFit) { best = cand; bestFit = f; improved = true; fixed = true; } else break;
            }
            if (fixed) continue; }
          for (let t = 0; t < GA.polishTries; t++) {
            const c = mutateMember(cloneMember(m), R, plans[i], allegiance, spec[i], getPool);
            if (!c || !c.bar || c.bar.map(x => x && x.n).join('|') === m.bar.map(x => x && x.n).join('|')) continue;
            const cand = best.map((x, j) => (j === i ? c : x));
            const f = fitnessTeam(cand, settings); evals++;
            if (f > bestFit) { best = cand; bestFit = f; improved = true; break; }
          }
        }
        if (!improved) break;
      }
      } finally { GA.mutateSkill = mut0; }
    }
    // v30: offer each drawn pool bar in place of the GA bar; keep it when the team is at least as good.
    poolAlt.forEach((pm, i) => {
      if (!pm || (rerollOnly != null && i !== rerollOnly)) return;
      const cur = fitnessTeam(best, settings);
      const c = cloneMember(pm); c._frozen = true;
      applyReservedRoleTags([c]); // a non-Monk healer pool bar is judged under the tag it will wear
      const cand = best.map((m, j) => (j === i ? c : m));
      evals++;
      // and only when it carries at least as many role skills (up to 5) as the GA bar it would replace
      const rk = r => (r === 'utility' ? 'support' : r);
      const need = Math.min(5, roleSkillCount(best[i].bar, rk(best[i].role || c.role)));
      if (roleSkillCount(c.bar, rk(c.role || best[i].role)) < need) return;
      if (fitnessTeam(cand, settings) >= cur) best = cand;
    });
    members = best;
    members.forEach(m => { if (m) { delete m._needBias; delete m._resNeed; } });
    // Isolation: restore frozen members byte-identically before finalize.
    if (rerollOnly != null && prev && prev.members) {
      members = members.map((m, i) => i === rerollOnly ? m : cloneMember(prev.members[i]));
    }
    // [req 2] diagnostics: count how often a post-GA need pass has to rewrite a winning bar (goal: ~never).
    const postGaRewrites = [];
    const barSig = m => ((m && m.bar) || []).map(s => (s && s.n) || '').slice().sort().join('|');
    const trackPass = (name, fn) => { const before = members.map(barSig); fn(); members.forEach((m, i) => { if (barSig(m) !== before[i]) postGaRewrites.push({ member: i, pass: name }); }); };
    trackPass('lightNeedFill', () => lightNeedFill(members, settings, R, allegiance, frozen, getPool));
    trackPass('forceMinionMasterNeeds', () => forceMinionMasterNeeds(members, settings, allegiance, frozen, getPool, R, rerollOnly));
    members = members.map((m, i) => {
      if (rerollOnly != null && i !== rerollOnly) return m;
      if (m._poolHold || (m._pool && m._pool !== 'random')) return m;
      const x = cloneMember(m);
      x.bar = legalizeBar(x, x.bar, plans[i], allegiance, R, getPool);
      return x;
    });
    if (rerollOnly != null && prev && prev.members) {
      members = members.map((m, i) => i === rerollOnly ? m : cloneMember(prev.members[i]));
    }
    trackPass('enforceExactRoleCounts', () => enforceExactRoleCounts(members, settings, frozen, allegiance, getPool));
    members.forEach((m, i) => {
      if (rerollOnly != null && i !== rerollOnly) return;
      if (m.bar) {
        if (m.requestedRole && ROLE_FLOOR[m.requestedRole] && roleFloorOK(m.bar, m.requestedRole) && !((m.requestedRole === 'healer' || m.requestedRole === 'protector') && m.primary !== 'Monk')) m.role = m.requestedRole;
        else m.role = barRole(m.bar);
      }
      finalize(m, allegiance, settings);
    });
    if (typeof applyReservedRoleTags === 'function') applyReservedRoleTags(members);
    if (typeof forceExactTeamNeeds === 'function') trackPass('forceExactTeamNeeds', () => forceExactTeamNeeds(members, settings, allegiance, frozen, getPool));
    if (typeof applyReservedRoleTags === 'function') applyReservedRoleTags(members);
    if (typeof enforceExactRoleCounts === 'function') trackPass('enforceExactRoleCounts2', () => enforceExactRoleCounts(members, settings, frozen, allegiance, getPool));
    // [merge] preset forced bars first (lock- and UA-aware), then Force UA, then the lock safety net last.
    applyForcedBars(members, allegiance, frozen, rerollOnly, settings);
    trackPass('forceUA', () => finishForceUA(members, plans, allegiance, frozen, rerollOnly, settings, getPool)); // [req 8]
    // [req 6] locks always win: put back any lock a pass above moved or replaced (expected: none).
    const lockRepairs = enforceLocksFinal(members, plans, allegiance, frozen, rerollOnly, getPool, settings);
    if (typeof attachNeedMetTags === 'function') attachNeedMetTags(members, settings && settings.teamNeeds);
    members.forEach(m => { if (m._poolHold) { m.buildLocked = false; delete m._poolHold; m._locks = []; } else if (!m._pool) m._pool = isBuildLocked(m) ? (m._pool || 'random') : 'random'; });
    // Heroes 2–8 line up by primary profession; the player (member 1) never moves.
    // Re-roll keeps every slot where it is: relabel roles but never re-sort the party (only a full Generate orders heroes).
    diversifyMonkBackline(members, settings, allegiance, rerollOnly != null ? (m => members.indexOf(m) !== rerollOnly) : null); // a re-roll never edits the other members
    trackPass('topUpSkillNeeds', () => topUpSkillNeeds(members, settings, allegiance, frozen, getPool, rerollOnly)); // NB-11 fixes 3, 11
    // NB-11 fix 5 follow-up: the Monk-diversity swaps and plants above can tip a planned Healer into a Protection bar
    // (Protectors 4 came out 5 of 4). When an exact Healer / Protector count is over, cap once more, then re-plant.
    if (rerollOnly == null && settings.teamNeeds && typeof teamNeedsCoverage === 'function') {
      const over = () => ((teamNeedsCoverage(members, settings.teamNeeds) || {}).items || [])
        .some(it => it.exact && it.have > it.need && it.need > 0 && (it.key === 'healers' || it.key === 'protectors'));
      if (over()) {
        trackPass('enforceExactRoleCounts3', () => enforceExactRoleCounts(members, settings, frozen, allegiance, getPool));
        // a stripped seat that was planned as a Healer goes back to being one (when Healers is off or still short)
        const hNeed = (settings.teamNeeds.healers) | 0;
        members.forEach((m, i) => {
          if (!m || !m.bar || (frozen && frozen.has(i)) || isBuildLocked(m) || !isMonkPrimary(m)) return;
          if (m.role === 'healer' || m.role === 'protector') return;
          if (m.plannedRole !== 'healer' && m._softBackline !== 'healer') return;
          if (hNeed > 0 && members.filter(x => x && qualifiesHealer(x)).length >= hNeed) return;
          if (typeof promoteToRole === 'function' && promoteToRole(m, 'healer', allegiance, getPool)) {
            const el = (m.bar || []).findIndex(sk => sk && sk.e);
            if (el >= 0 && m.bar[el].realAttr === 'Protection Prayers') {
              const P = (getPool ? getPool(m) : pool(m)).filter(sk => sk && sk.e && sk.realAttr === 'Healing Prayers' && sk.n !== 'Unyielding Aura'
                && !members.some(x => x && x !== m && (x.bar || []).some(y => y && y.n === sk.n)));
              if (P.length) m.bar[el] = P[0];
            }
            m.role = 'healer';
          }
        });
        members.forEach(m => { if (m && m.bar && !isBuildLocked(m)) { try { finalize(m, allegiance, settings); } catch (e) { /* keep */ } } });
        trackPass('topUpSkillNeeds2', () => topUpSkillNeeds(members, settings, allegiance, frozen, getPool, rerollOnly));
      }
    }
    // A9: the need plants above place skills without legalAdd and can strand an adrenal skill (a Monk protector's
    // only attack swapped out under "Watch Yourself!"). Swap any such free skill for the best legal one.
    trackPass('adrenaline', () => repairAdrenalineBars(members, plans, allegiance, getPool, settings, frozen, rerollOnly));
    // v420.69.42: the passes above (need fills, Monk backline swaps, top-ups) can leave a bar weak after the polish.
    // Give any bar under 6 of 10 a few repairs; keep one only if it helps the bar, keeps a healer or protector in
    // its role, and doesn't lose a met team need.
    // v420.69.42 build ideas, safety net: an idea bar that lost part of its core is a normal bar (no idea label). One
    // that scores under 6.5 or breaks the rule check is dropped: its core stops being must-have, and generateParty
    // builds the party again with that slot left to the normal search.
    trackPass('ideaFill', () => meetIdeaFill(members, plans, allegiance, frozen, rerollOnly, settings)); // A13
    // A14: last word for idea pins before the idea check. Put back any core skill or add-on a pass above replaced
    // (expected: none, since the GA and the passes keep them), so the idea is judged with its whole core.
    trackPass('ideaPins', () => {
      members.forEach((m, i) => {
        if (!m || !m._idea || m._frozen || isBuildLocked(m) || (rerollOnly != null && i !== rerollOnly)) return;
        const nb = restoreIdeaPins(m, m.bar || [], plans[i], allegiance);
        if (nb === m.bar) return;
        m.bar = legalizeBar(m, nb, plans[i], allegiance, R, getPool);
        try { finalize(m, allegiance, settings); } catch (e) { /* keep the restored bar */ }
      });
    });
    const ideaRetry = [];
    trackPass('ideaCheck', () => {
      members.forEach((m, i) => {
        if (!m || !m._idea || m._frozen || (rerollOnly != null && i !== rerollOnly)) return;
        const I = IDEAS && IDEAS.byId.get(m._idea);
        const names = new Set((m.bar || []).map(k => k && k.n));
        if (!I || !I.core.every(n => names.has(n))) { m._idea = null; return; }
        const lin = mapBarScoreLinear(evaluateBar(Object.assign({}, m, { attrs: [] }), m.bar, teamState(members, i), members.length).score);
        // E14: when the slot asked for a role (not the idea), the idea bar has to play it
        const nr = r => (r === 'melee' || r === 'ranged') ? 'physical' : (r === 'utility' ? 'support' : r);
        const roleOff = m.roleSource !== 'idea' && m.requestedRole && m.requestedRole !== 'any' && m.requestedRole !== 'random' && nr(m.role) !== nr(m.requestedRole);
        if (lin < IDEA_MIN || roleOff || ruleErrN(m, m.bar, i) > 0) {
          if (!(opts._noIdea && opts._noIdea.has(i))) ideaRetry.push(i);
          m._idea = null; m._ideaFill = null; m._ideaLine = null; m.mustSkills = []; m.mustElite = null; m.forcedBar = [];
        }
      });
    });
    trackPass('lateRepair', () => {
      const needsMet = () => (settings.teamNeeds && typeof teamNeedsCoverage === 'function') ? ((teamNeedsCoverage(members, settings.teamNeeds) || {}).items || []).filter(it => it.need > 0 && it.have >= it.need).length : 0;
      members.forEach((m, i) => {
        if (rerollOnly != null && i !== rerollOnly) return;
        if (!m || !m.bar || m.bar.length !== 8 || (frozen && frozen.has(i)) || isBuildLocked(m) || m._frozen || m._forceUA || (m.forcedBar && m.forcedBar.length)) return;
        const size = members.length, ts = teamState(members, i);
        const bare = x => Object.assign({}, x, { attrs: [] });
        if (mapBarScoreLinear(evaluateBar(bare(m), m.bar, ts, size).score) >= 6) return;
        const n0 = needsMet();
        let cur = m;
        for (let k = 0; k < 4; k++) {
          const c = repairMember(bare(cur), R, plans[i], allegiance, getPool, ts, size);
          if (!c) break;
          if ((cur.role === 'healer' || cur.role === 'protector') && !roleFloorOK(c.bar, cur.role)) break;
          if (ruleErrN(cur, c.bar, i) > ruleErrN(cur, cur.bar, i)) break;
          c.role = cur.role;
          members[i] = c;
          if (needsMet() < n0) { members[i] = cur; break; }
          cur = c;
        }
        if (cur !== m) { try { finalize(cur, allegiance, settings); } catch (e) { /* keep */ } }
      });
    });
    // v420.69.42: guarantee. A bar with the same skills as one already shown this session (any order), 7 of 8 the
    // same, or the same as a teammate's is changed one free slot at a time (best legal swap by the bar's score) until
    // it is new. Locks, must-have skills, a healer's or protector's role and met team needs are kept.
    trackPass('noRepeats', () => {
      const needsMet = () => (settings.teamNeeds && typeof teamNeedsCoverage === 'function') ? ((teamNeedsCoverage(members, settings.teamNeeds) || {}).items || []).filter(it => it.need > 0 && it.have >= it.need).length : 0;
      const bare = x => Object.assign({}, x, { attrs: [] });
      members.forEach((m, i) => {
        if (rerollOnly != null && i !== rerollOnly) return;
        if (!m || !m.bar || m.bar.length !== 8 || (frozen && frozen.has(i)) || isBuildLocked(m) || m._frozen) return;
        const mates = new Set(); members.forEach((x, j) => { if (j !== i && x && x.bar && x.bar.length === 8) for (const h of subsets5(x.bar.map(y => y.n))) mates.add(h); });
        if (!seenRepeat(m, m.bar, mates)) return;
        const size = members.length, ts = teamState(members, i), n0 = needsMet();
        const pinned = new Set([...(m.mustSkills || []), ...(m.lockedNames || []), ...((m._locks || []).map(l => l && ((l.skill && l.skill.n) || l.n))), m.mustElite, ...(((plans[i] && plans[i].placed) || []).map(p => p.s.n))].filter(Boolean));
        const P = (getPool || getDefaultPool)(m, allegiance);
        const val = b => { const ev = evaluateBar(bare(m), b, ts, size); return ev.score + searchAdj(ev, b, m); };
        let changed = false, tries = 0;
        while (seenRepeat(m, m.bar, mates) && tries++ < 10) {
          const bar = m.bar;
          const free = bar.map((x, j) => j).filter(j => bar[j] && !pinned.has(bar[j].n));
          if (!free.length) break;
          // the free skills that are part of the most shared 5-skill sets first (weaker and non-elite first on ties)
          const pinnedMode = pinnedCount(m) >= 5;
          const cur = seenRepeat(m, bar, mates);
          const contrib = j => pinnedMode ? 1 : cur - countSeen(bar.filter((_, t) => t !== j).map(x => x.n), mates);
          const order = free.map(j => [j, -contrib(j) * 10 + (bar[j].e ? 3 : 0) + bar[j].pow + R() * 0.8]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
          let done = false;
          for (const slot of order.slice(0, 5)) {
            const old = bar[slot], rest = bar.filter((_, j) => j !== slot);
            const cands = [];
            // random order, and at most 60 scored candidates per slot (scanning the whole pool made Generate slower)
            const order2 = P.slice(); for (let j = order2.length - 1; j > 0; j--) { const r = Math.floor(R() * (j + 1)) % (j + 1); const t = order2[j]; order2[j] = order2[r]; order2[r] = t; }
            for (const c of order2) {
              if (cands.length >= 60) break;
              if (!c || c === old || !!c.e !== !!old.e || rest.includes(c) || rest.some(x => x.n === c.n)) continue;
              const nb = bar.slice(); nb[slot] = c;
              const rp = seenRepeat(m, nb, mates);
              if (rp >= cur) continue; // only swaps that cut the overlap
              if (!legalAdd(m, rest, c, allegiance)) continue;
              if ((m.role === 'healer' || m.role === 'protector') && !roleFloorOK(nb, m.role)) continue;
              cands.push([nb, val(nb) - (RECENT && RECENT.has(c.n) ? 4 : 0) - (rp ? 30 + rp : 0)]);
            }
            cands.sort((a, b) => b[1] - a[1]);
            const err0 = ruleErrN(m, bar, i);
            for (const [nb] of cands.slice(0, 12)) {
              if (ruleErrN(m, nb, i) > err0) continue;
              const keep = m.bar; m.bar = nb;
              if (needsMet() < n0) { m.bar = keep; continue; }
              done = true; changed = true; break;
            }
            if (done) break;
          }
          if (!done) break;
        }
        if (changed) { try { finalize(m, allegiance, settings); } catch (e) { /* keep */ } } // each swap passed legalAdd
      });
    });
    if (typeof applyReservedRoleTags === 'function') applyReservedRoleTags(members);
    const arranged = finalizeTeam(members, rerollOnly != null ? Object.assign({}, settings, { pinHeroOrder: true }) : settings); // v31: relabel to the analyzed role, then role / backline order
    members = arranged.members;
    const heroOrder = arranged.order;
    lockIssues.forEach(x => { x.member = heroOrder.indexOf(x.member); });
    const hn = heroNames(members, settings);
    members.forEach((m, i) => {
      if (rerollOnly != null && heroOrder[i] !== rerollOnly) return;
      if (!isBuildLocked(m) || !m.name) m.name = hn.names[i];
    });
    repairNeverUse(members, settings, allegiance, i => rerollOnly != null && heroOrder[i] !== rerollOnly); // 420.69.49
    repairRepeatedElites(members, settings, allegiance, i => rerollOnly != null && heroOrder[i] !== rerollOnly); // 420.69.49
    topUpAttrs(members, settings, allegiance, i => rerollOnly != null && heroOrder[i] !== rerollOnly); // v420.69.47: spend unspent points
    members.forEach((m, i) => {
      if (rerollOnly != null && heroOrder[i] !== rerollOnly) return;
      if (isBuildLocked(m) && m.score != null && m.rawScore != null) return;
      applyMemberScore(m, members, i);
      { const sh = secondaryHeavyNote(m); if (sh) m.issues = (m.issues || []).concat([sh]); } // NB-11 fix 17
      attachQuality(m, members.length);
      m.purpose = describePurpose(m, m.bar);
      const ci = chainInfo(m.bar, !!teamState(members, i).pr.get('hexed'));
      m.chain = ci.depth; m.dead = ci.dead;
    });
    // v420.69.42: the rule check runs on every Generate (it only ran on restored parties), and a bar that fails it
    // can't show a top score.
    members.forEach((m, i) => { m.legality = partyMemberErrors(m, i); ruleCap(m); });
    members.forEach(finishIdea); // v420.69.42: the idea each bar was built around, for the play guide
    { const legal = members.map((m, i) => (m.legality || []).map(x => memberLabel(i) + ': ' + x)).flat(); if (legal.length) lockWarnsPre.push('Rule check: ' + legal.join('; ') + '.'); }
    const parts = teamScoreParts(members, settings.teamNeeds);
    const team = typeof analyzeTeam === 'function' ? analyzeTeam(members) : null;
    if (team) team.roles = roleCoverage(members);
    else { /* roleCoverage still stamps alsoRoles on members */ roleCoverage(members); }
    const skillMins = typeof countSkillMinimums === 'function' ? countSkillMinimums(members, settings.minimums || {}) : [];
    const minimums = (typeof roleMinimums === 'function' ? roleMinimums(members, settings.minimums || {}) : []).concat(skillMins);
    const cov = typeof teamNeedsCoverage === 'function' && settings.teamNeeds ? teamNeedsCoverage(members, settings.teamNeeds) : null;
    // NB-11 fix 5: an exact count that went over is "Too many", not "Minimum not met".
    const needWarn = (cov && cov.items || []).filter(it => it.need > 0 && !it.ok).map(it => (it.exact && it.have > it.need ? 'Too many: ' : (it.exact ? 'Count not met: ' : 'Minimum not met: ')) + it.label + ' ' + it.have + ' of ' + it.need + '.');
    const warnings = lockWarnsPre.filter(w => !lockWarns.some(x => x.indexOf(w.split(':')[0]) === 0)).concat(lockWarns).concat(uaPresetNotes).concat(uaWarns).concat(poolWarns).concat(hn.warnings || []).concat(needWarn);
    const hrNeed = ((settings.teamNeeds && settings.teamNeeds.hardRes) | 0) || ((settings.minimums || {}).res | 0);
    const hr = typeof hardResStatus === 'function' ? hardResStatus(members, hrNeed) : { have: hardResCount(members), need: hrNeed };
    // v30: an attribute the GA only tried while searching is not a user pick; Auto stays Auto.
    clearStalePrefs(members); // NB-11 fix 14 (was: only _gaPref members)
    // NB-11 fix 12: say why a Healer count cannot be met when no slot can be a Monk primary.
    { const hNeed = (settings.teamNeeds && settings.teamNeeds.healers) | 0;
      if (hNeed > 0 && !members.some(m => m && isMonkPrimary(m))) warnings.push('Healers: no member could be a Monk primary (every slot is set to another primary, or has Monk as its secondary). Only Monk-primary bars count as healers. Set one slot to Monk primary, or change a Monk secondary to Random.'); }
    const prefWarn = collectUserHardReqWarnings(members);
    if (prefWarn.length) Array.prototype.push.apply(warnings, prefWarn);
    progress({ gen: gens, gens, pct: 100, bestFit, evals, done: true });
    return {
      members, allegiance, team, minimums, warnings, hardRes: hr,
      teamScore: parts.total, teamScoreMax: parts.max, teamCoverage: parts.coverage, teamScoreSum: parts.sum,
      needsMet: parts.needsMet, needsTotal: parts.needsTotal, needsMissing: parts.needsMissing, teamScoreLegacy: parts.legacyTotal, scoreModel: 'engine-1-10',
      seed, heroOrder, evals, ga: { pop: popN, gens, evals, bestFit }, postGaRewrites, lockIssues, lockRepairs, _ideaRetry: ideaRetry
    };
  }

  // v420.69.47: the search runs with SPEND_ALL off, so it picks the same bars as before; the members are topped up at
  // the end (topUpAttrs).
  // 420.69.49 (AMG): Kurzick or Luxon. settings.allegiance 'K' or 'L' picks the side for the allegiance skills;
  // anything else keeps the party's side (a Re-roll) or draws one. The draw always happens so a forced side does
  // not change the rest of the search.
  function pickAllegiance(settings, prev, R) {
    const coin = (prev && prev.allegiance) ? null : R();
    const want = settings && settings.allegiance;
    if (want === 'K' || want === 'L') return want;
    return (prev && prev.allegiance) ? prev.allegiance : (coin < 0.5 ? 'L' : 'K');
  }
  function generateParty(spec, settings, seed, prev, opts) {
    const was = SPEND_ALL; SPEND_ALL = false;
    setUserBans(settings && settings.neverUse);
    try {
      const r = generatePartyRun(spec, settings, seed, prev, opts);
      return r;
    } finally { SPEND_ALL = was; }
  }
  function generatePartyRun(spec, settings, seed, prev, opts) {
    if (!(settings && settings.classicGenerate)) {
      try {
        const spec0 = JSON.parse(JSON.stringify(spec || []));
        const r = generatePartyGA(spec, settings, seed, prev, opts);
        // v420.69.42 safety net: an idea that built a weak bar or broke the rule check is dropped, and that slot is
        // built again by the normal search (a one-slot re-roll, so the rest of the party stays as built and the retry
        // costs about a tenth of a full Generate). The first try is never shown.
        if (r && r._ideaRetry && r._ideaRetry.length && !(opts && (opts._noIdea || (opts.cancelled && opts.cancelled())))) {
          const noIdea = new Set(r._ideaRetry);
          let cur = r;
          for (const i of r._ideaRetry) {
            if (opts && opts.cancelled && opts.cancelled()) break;
            const ri = generatePartyGA(JSON.parse(JSON.stringify(spec0)), settings, seed == null ? null : seed + 1 + i,
              { members: cur.members, allegiance: cur.allegiance, reroll: i }, Object.assign({}, opts || {}, { _noIdea: noIdea }));
            if (ri && ri.members && ri.members.length === cur.members.length) cur = ri;
          }
          cur._ideaRetried = r._ideaRetry.slice();
          return cur;
        }
        return r;
      } finally { memoReset(false); }
    }


    if (!DB) throw new Error('call init(skills) first');
    spec = normalizePhysRoles(sanitizeSpecPrefs(clampPartySpec(normalizeSpecPairs(spec || []))));
    settings = mergeTeamNeeds(settings || {}); const R = rng(seed == null ? Date.now() : seed);
    const useMod = settings.secMod !== false;
    const focus = 'medium', mins = settings.minimums || {};
    // v420.69-15/16/20 build pools: the app always passes all three sources (the old "all three ticked" mix).
    // Tests may still pass a subset in settings.pools. A Random-only party skips the pool pick.
    const userPins = (spec || []).map((x, i) => slotIsPinned(x, i));
    const poolPick = choosePoolBars(spec, settings, R, prev, prev && prev.reroll != null ? prev.reroll : null);
    spec = poolPick.spec;
    const uaPresetNotesC = [];
    if (!(prev && prev.reroll != null)) {
      spec = applyPresetIdentities(spec, settings, seed == null ? Date.now() : seed);
      spec = assignCountNeeds(spec, settings, seed == null ? Date.now() : seed);
      spec = assignPhysKindNeeds(spec, settings, userPins);
      spec = assignForceUASlots(spec, settings); // [req 8] classic path too
      uaPresetNotesC.push(...(spec._uaNotes || []));
    }
    spec.forEach((x, i) => { x._pinSlot = !!userPins[i]; });
    // A single-member re-roll keeps every member's drawn professions; otherwise Random fields are drawn now.
    spec = prev && prev.reroll != null && prev.members ? spec.map((x, i) => (isRandomSlot(x) && prev.members[i] ? Object.assign({}, x, { primary: prev.members[i].primary, secondary: prev.members[i].secondary, randomProfession: true }) : x)) : resolveRandomProfessions(spec, R, prev, settings);
    spec = applyDefaultPhysKinds(spec, settings);
    spec = fillNeedSeatCores(spec, R); // 12-11 variety (classic path)
    let members = spec.map((x, i) => {
      if (x.buildLocked && prev && prev.members && prev.members[i] && (prev.members[i].bar || []).length === 8) {
        return cloneFrozen(prev.members[i]);
      }
      if (x._poolEntry) return poolMemberFrom(x._poolEntry, x, i, settings, focus);
      const sec = x.secondary || 'None';
      const want = x.requestedRole && x.requestedRole !== 'any' ? x.requestedRole : (x.identityRole || null);
      const tn = (settings.teamNeeds || {});
      return { primary: x.primary, secondary: sec, leader: i === 0, allowPveOnly: !!x.allowPveOnly, role: x.role || want || null, physKind: x.physKind || null, secMod: useMod && sec !== 'None' ? PRIMARY[sec] : null, preferredMainAttr: x.preferred || null, _userPref: x._userPref != null ? !!x._userPref : !!(x.preferred && x.prefSource === 'user'), focus, pets: !!settings.pets, lockedNames: (x.locked || []).filter(Boolean), buildLocked: false, requestedRole: want || null, roleSource: x.roleSource || null, _prefCleared: x._prefCleared || null, identity: x.identity || null, identityRole: x.identityRole || null, mustElite: x.mustElite || null, mustSkills: (x.mustSkills || []).slice(), forcedBar: (x.forcedBar || x.mustSkills || []).slice(), minAttrs: x.minAttrs ? Object.assign({}, x.minAttrs) : null, maxAttrs: x.maxAttrs ? Object.assign({}, x.maxAttrs) : null, _pinSlot: i === 0 || (x._pinSlot != null ? !!x._pinSlot : slotIsPinned(x, i)), _userRole: x.roleSource === 'user' && !!(x.requestedRole && x.requestedRole !== 'any'), _suppressHealBias: (tn.healers | 0) > 0 && want !== 'healer', _suppressProtBias: (tn.protectors | 0) > 0 && want !== 'protector', _heroAI: !!(settings.teamNeeds && settings.teamNeeds.heroAI), _favorAoe: !!(settings.teamNeeds && settings.teamNeeds.favorAoe) };
    });
    members.forEach(m => {
      if (settings.teamNeeds) {
        m._heroAI = !!settings.teamNeeds.heroAI;
        m._favorAoe = !!settings.teamNeeds.favorAoe;
      }
      m._hardMode = !!settings.hardMode;
      ensureWeaponLine(m, R);
    });
    const allegiance = pickAllegiance(settings, prev, R);
    for (let i = 0; i < members.length; i++) {
      const m = members[i];
      if (isBuildLocked(m)) continue;
      const v = validateLocks(m, allegiance);
      if (v.errors.length) return { error: 'Skill lock (' + memberLabel(i) + '): ' + v.errors.join(' ') };
      m._locks = v.skills;
      m._lockSlots = v.slots;
      if (!m.preferredMainAttr && v.suggestedPref) m.preferredMainAttr = v.suggestedPref;
      if (!m.role && v.suggestedRole) m.role = v.suggestedRole;
    }
    const rerollOnly = prev && prev.reroll != null ? prev.reroll : null;
    let skillMins;
    if (rerollOnly != null) {
      // Keep every other member as a full snapshot. Party-wide repair may still
      // look at those bars, but must not rewrite them (v420.69-24 / t294u).
      prev.members.forEach((pm, i) => {
        if (i !== rerollOnly) members[i] = cloneMember(pm);
        else if (!isBuildLocked(members[i])) members[i].role = pm.role;
      });
      applyMinionPreferred(members, mins);
      if (!isBuildLocked(members[rerollOnly])) generateMember(members, rerollOnly, R, settings, allegiance);
      else if (members[rerollOnly]._poolHold) { /* the re-rolled member drew a new pool bar */ }
      reoptimize(members, allegiance, rerollOnly);
      settle(members, allegiance, rerollOnly);
      skillMins = meetMinimums(members, allegiance, mins, rerollOnly);
      ensureMinionMasters(members, allegiance, mins, rerollOnly);
      fallbackPoolForMinionMasters(members, allegiance, mins, rerollOnly, settings, R);
      settle(members, allegiance, rerollOnly);
    } else {
      assignRoles(members, R, members.map(m => !!m.role), mins);
      applyMinionPreferred(members, mins);
      const order = members.map((_, i) => i).sort((a, b) => ({ healer: 0, protector: 1, support: 2, minion: 2 }[members[a].role] ?? 3) - ({ healer: 0, protector: 1, support: 2, minion: 2 }[members[b].role] ?? 3));
      for (const i of order) if (!isBuildLocked(members[i])) generateMember(members, i, R, settings, allegiance);
      reoptimize(members, allegiance);
      settle(members, allegiance);
      skillMins = meetMinimums(members, allegiance, mins);
      ensureMinionMasters(members, allegiance, mins);
      fallbackPoolForMinionMasters(members, allegiance, mins, null, settings, R);
      settle(members, allegiance);
    }
    const hardRes = ensurePoolPartyHardRes(members, allegiance, rerollOnly, settings, R);
    const roleNotes = enforceRoles(members, R, settings, allegiance, mins, rerollOnly);
    applyPartyVariety(members, allegiance, rerollOnly);
    members.forEach((m, i) => {
      const prefix = 'Role: ' + memberLabel(i) + ' ';
      const idx = roleNotes.findIndex(n => n.startsWith(prefix));
      if (idx >= 0) roleNotes[idx] = roleNotes[idx].replace(/labelled .+\.$/, 'labelled ' + (ROLE_LABEL[m.role] || m.role) + '.');
    });
    skillMins = countSkillMinimums(members, mins);
    for (let mi = 0; mi < members.length; mi++) {
      const m = members[mi];
      if (rerollOnly != null && mi !== rerollOnly) continue;
      if (isBuildLocked(m)) continue;
      // v420.69-20: never silently drop a lock; put missing locks back before giving up
      const missing0 = (m._locks || []).filter(sk => !(m.bar || []).some(x => x.n === sk.n));
      if (missing0.length && m.bar) {
        let bar = m.bar.slice();
        for (const sk of missing0) {
          if (bar.some(x => x.n === sk.n)) continue;
          const at = bar.map((s, i) => i).reverse().find(i => !isLocked(m, bar[i]) && !(bar[i] && bar[i].e));
          if (bar.length < 8) bar.push(sk);
          else if (at != null) bar[at] = sk;
        }
        m.bar = reseatLocks(m, bar);
      } else if (m.bar) m.bar = reseatLocks(m, m.bar);
      const missing = (m._locks || []).filter(sk => !(m.bar || []).some(x => x.n === sk.n));
      if (missing.length) return { error: 'Skill lock (' + memberLabel(mi) + '): locked skill' + (missing.length > 1 ? 's' : '') + ' ' + missing.map(sk => sk.n).join(', ') + ' could not be kept on the bar without breaking another rule.' };
      for (const l of (m._lockSlots || [])) {
        if (l.slot == null) continue;
        if (!m.bar[l.slot] || m.bar[l.slot].n !== l.n) {
          return { error: 'Skill lock (' + memberLabel(mi) + '): locked skill ' + l.n + ' could not be kept in slot ' + (l.slot + 1) + ' without breaking another rule.' };
        }
      }
    }
    untwinSamePrimary(members, R, settings, allegiance, mins, rerollOnly);
    // Role repair or variety can drop a hard-res skill after the earlier pass; restore the party floor.
    ensurePoolPartyHardRes(members, allegiance, rerollOnly, settings, R);
    members.forEach(m => { if (m._poolHold) { m.buildLocked = false; delete m._poolHold; m._locks = []; } else if (!m._pool) m._pool = isBuildLocked(m) ? (m._pool || 'random') : 'random'; });
    // A single-card re-roll must leave every other member byte-identical (skills,
    // attributes, professions, locks, template code). Restore the snapshot after
    // party-wide passes (hard res, healer gate, variety, finalize) so they cannot
    // rewrite those bars. The only allowed side effect is later re-ordering.
    if (rerollOnly != null && prev && prev.members) {
      for (let i = 0; i < members.length; i++) {
        if (i !== rerollOnly && prev.members[i]) members[i] = cloneMember(prev.members[i]);
      }
    }
    const frozenClassic = new Set();
    if (rerollOnly != null) members.forEach((_, i) => { if (i !== rerollOnly) frozenClassic.add(i); });
    const uaWarnsClassic = rerollOnly == null ? stampForceUA(members, settings, frozenClassic) : []; // [req 8]
    plantIdentitySkills(members, allegiance, frozenClassic);
    forceMinionMasterNeeds(members, settings, allegiance, frozenClassic, null, R, rerollOnly);
    enforceExactRoleCounts(members, settings, frozenClassic, allegiance);
    for (let i = 0; i < members.length; i++) {
      if (rerollOnly != null && i !== rerollOnly) continue;
      const m = members[i];
      if (m.requestedRole && ROLE_FLOOR[m.requestedRole] && roleFloorOK(m.bar, m.requestedRole) && !((m.requestedRole === 'healer' || m.requestedRole === 'protector') && m.primary !== 'Monk')) m.role = m.requestedRole;
      else if (m.bar) m.role = barRole(m.bar);
      finalize(m, allegiance, settings);
    }
    if (typeof applyReservedRoleTags === 'function') applyReservedRoleTags(members);
    if (typeof forceExactTeamNeeds === 'function') forceExactTeamNeeds(members, settings, allegiance, frozenClassic, null);
    if (typeof applyReservedRoleTags === 'function') applyReservedRoleTags(members);
    if (typeof enforceExactRoleCounts === 'function') enforceExactRoleCounts(members, settings, frozenClassic, allegiance);
    applyForcedBars(members, allegiance, frozenClassic, rerollOnly, settings); // [merge] before Force UA (classic path)
    finishForceUA(members, null, allegiance, frozenClassic, rerollOnly, settings, null); // [req 8]
    // v31: a per-slot Role=Minion master that a later pass stripped below the MM floor gets its minion skills back
    members.forEach((m, i) => { if (frozenClassic.has(i) || isBuildLocked(m) || m.requestedRole !== 'minion' || isMinionMaster(m)) return; plantMinionMasterSkills(m, allegiance); m.role = 'minion'; finalize(m, allegiance, settings); });
    if (typeof attachNeedMetTags === 'function') attachNeedMetTags(members, settings && settings.teamNeeds);
    // Heroes 2–8 are lined up by primary profession; the player (member 1) never moves.
    // Re-roll keeps every slot where it is: relabel roles but never re-sort the party (only a full Generate orders heroes).
    diversifyMonkBackline(members, settings, allegiance);
    topUpSkillNeeds(members, settings, allegiance, frozenClassic, null, rerollOnly); // NB-11 fixes 3, 11 (classic path)
    if (rerollOnly == null && settings.teamNeeds && typeof teamNeedsCoverage === 'function') {
      const over = () => ((teamNeedsCoverage(members, settings.teamNeeds) || {}).items || [])
        .some(it => it.exact && it.have > it.need && it.need > 0 && (it.key === 'healers' || it.key === 'protectors'));
      if (over()) {
        enforceExactRoleCounts(members, settings, frozenClassic, allegiance, null);
        const hNeed = (settings.teamNeeds.healers) | 0;
        members.forEach((m, i) => {
          if (!m || !m.bar || frozenClassic.has(i) || isBuildLocked(m) || !isMonkPrimary(m)) return;
          if (m.role === 'healer' || m.role === 'protector') return;
          if (m.plannedRole !== 'healer' && m._softBackline !== 'healer') return;
          if (hNeed > 0 && members.filter(x => x && qualifiesHealer(x)).length >= hNeed) return;
          if (typeof promoteToRole === 'function' && promoteToRole(m, 'healer', allegiance, null)) {
            const el = (m.bar || []).findIndex(sk => sk && sk.e);
            if (el >= 0 && m.bar[el].realAttr === 'Protection Prayers') {
              const P = pool(m).filter(sk => sk && sk.e && sk.realAttr === 'Healing Prayers' && sk.n !== 'Unyielding Aura'
                && !members.some(x => x && x !== m && (x.bar || []).some(y => y && y.n === sk.n)));
              if (P.length) m.bar[el] = P[0];
            }
            m.role = 'healer';
          }
        });
        members.forEach(m => { if (m && m.bar && !isBuildLocked(m)) { try { finalize(m, allegiance, settings); } catch (e) { /* keep */ } } });
        topUpSkillNeeds(members, settings, allegiance, frozenClassic, null, rerollOnly);
      }
    }
    if (typeof applyReservedRoleTags === 'function') applyReservedRoleTags(members);
    const arranged = finalizeTeam(members, rerollOnly != null ? Object.assign({}, settings, { pinHeroOrder: true }) : settings); // v31: relabel to the analyzed role, then role / backline order
    members = arranged.members;
    const heroOrder = arranged.order;
    if (roleNotes && roleNotes.length) {
      for (let i = 0; i < roleNotes.length; i++) roleNotes[i] = remapLabelsAfterOrder(roleNotes[i], heroOrder);
    }
    if (poolPick.warnings && poolPick.warnings.length) {
      for (let i = 0; i < poolPick.warnings.length; i++) poolPick.warnings[i] = remapLabelsAfterOrder(poolPick.warnings[i], heroOrder);
    }
    const hn = heroNames(members, settings);
    members.forEach((m, i) => {
      if (rerollOnly != null && heroOrder[i] !== rerollOnly) return;
      if (!isBuildLocked(m) || !m.name) m.name = hn.names[i];
    });
    repairNeverUse(members, settings, allegiance, i => rerollOnly != null && heroOrder[i] !== rerollOnly); // 420.69.49
    repairRepeatedElites(members, settings, allegiance, i => rerollOnly != null && heroOrder[i] !== rerollOnly); // 420.69.49
    topUpAttrs(members, settings, allegiance, i => rerollOnly != null && heroOrder[i] !== rerollOnly); // v420.69.47: spend unspent points
    members.forEach((m, i) => {
      if (isBuildLocked(m)) return;
      if (rerollOnly != null && heroOrder[i] !== rerollOnly) return;
      applyMemberScore(m, members, i); attachQuality(m, members.length); m.purpose = describePurpose(m, m.bar); const ci = chainInfo(m.bar, !!teamState(members, i).pr.get('hexed')); m.chain = ci.depth; m.dead = ci.dead;
    });
    const minimums = roleMinimums(members, mins).concat(skillMins);
    const warnings = poolPick.warnings.concat(roleNotes).concat(uaPresetNotesC).concat(uaWarnsClassic).concat(hn.warnings).concat(minimums.filter(x => !x.ok).map(x => 'Minimum not met: ' + x.label + ' ' + x.have + ' of ' + x.need + '.'));
    const hr = hardResStatus(members, hardResTarget(settings, members.length));
    if (!hr.ok && hr.need > 0) warnings.push('Hard res: only ' + hr.have + ' of ' + hr.need + ' (' + hardResHint(members, hr.need) + ').');
    members.forEach((m, i) => { m.legality = partyMemberErrors(m, i); ruleCap(m); });
    const legal = members.map((m, i) => m.legality.map(x => memberLabel(i) + ': ' + x)).flat();
    if (legal.length) warnings.push('Rule check: ' + legal.join('; ') + '.');
    const team = analyzeTeam(members, mins); team.roles = roleCoverage(members);
    const parts = teamScoreParts(members, settings.teamNeeds);
    const prefWarn = collectUserHardReqWarnings(members);
    if (prefWarn.length) Array.prototype.push.apply(warnings, prefWarn);
    clearStalePrefs(members); // NB-11 fix 14 (classic path)
    members.forEach(m => { if (isBuildLocked(m)) return; const sh = secondaryHeavyNote(m); if (sh && !(m.issues || []).includes(sh)) m.issues = (m.issues || []).concat([sh]); }); // NB-11 fix 17
    return { members, allegiance, team, minimums, warnings, hardRes: hr, teamScore: parts.total, teamScoreMax: parts.max, teamCoverage: parts.coverage, teamScoreSum: parts.sum, needsMet: parts.needsMet, needsTotal: parts.needsTotal, needsMissing: parts.needsMissing, teamScoreLegacy: parts.legacyTotal, scoreModel: 'engine-1-10', seed, heroOrder };
  }

  function needSkillPred(key) {
    if (key === 'condRemoval') return isTeamCondRemoval;
    if (key === 'hexRemoval') return isTeamHexRemoval;
    if (key === 'interrupts') return isTrueInterrupt;
    if (key === 'selfSufficient') return isSelfSurvival;
    if (key === 'snares') return s => s && s.f && s.f.has('snare');
    if (key === 'speed') return isPartySpeed;
    if (key === 'damageProtection') return isDamageProtection;
    if (key === 'healingSupport') return s => typeof isRealAllyHeal === 'function' && isRealAllyHeal(s);
    if (key === 'energy') return s => typeof isEnergySkill === 'function' && isEnergySkill(s);
    if (key === 'enchantmentRemoval') return s => s && s.f && s.f.has('enchant_removal');
    if (key === 'hardRes') return s => typeof isHardRes === 'function' && isHardRes(s);
    if (key === 'spirits') return s => typeof isSpiritSkill === 'function' ? isSpiritSkill(s) : !!(s && (s.spirit || s.subtype === 'Binding ritual' || s.subtype === 'Nature ritual'));
    if (key === 'conditions') return s => s && s.f && s.f.has('condition_apply');
    if (key === 'hexes') return s => s && s.f && s.f.has('hex_apply');
    if (key === 'physical') return s => s && s.isAttack && s.f && s.f.has('damage');
    if (key === 'caster') return s => s && !s.isAttack && s.f && s.f.has('damage') && !s.f.has('self_only');
    return null;
  }
  function memberIsManualForNeeds(m, i, frozen) {
    if (frozen && frozen.has(i)) return true;
    if (typeof isBuildLocked === 'function' && isBuildLocked(m)) return true;
    return false;
  }
  function isNeedProtectedSkill(m, s) {
    if (!m || !s) return false;
    if (typeof isLocked === 'function' && isLocked(m, s)) return true;
    if (m.mustElite && s.n === m.mustElite) return true;
    if ((m.mustSkills || []).includes(s.n)) return true;
    return false;
  }
  function memberHasIdentity(m) {
    return !!(m && (m.identity || m.mustElite || (m.mustSkills && m.mustSkills.length)));
  }
  function memberProfPinned(m) {
    return !!(m && (m.profLocked || m.profSource === 'user' || (m.requestedRole && m.roleSource === 'user' && m.requestedRole !== 'any')));
  }
  const NEED_PROF_NUDGE = {
    // Prefer a secondary so we do not throw away an already-rolled primary bar.
    spirits: { secondary: 'Ritualist' },
    conditions: { secondary: 'Necromancer' },
    hexes: { secondary: 'Mesmer' },
    physical: { secondary: 'Warrior' },
    caster: { secondary: 'Elementalist' },
    energy: { secondary: 'Necromancer' },
    interrupts: { secondary: 'Mesmer' },
    snares: { secondary: 'Ranger' },
    speed: { secondary: 'Warrior' },
    condRemoval: { secondary: 'Monk' },
    hexRemoval: { secondary: 'Monk' },
    enchantmentRemoval: { secondary: 'Mesmer' },
    hardRes: { secondary: 'Monk' },
    damageProtection: { secondary: 'Monk' },
    healingSupport: { secondary: 'Monk' }
  };
  function tryPlantNeedSkill(m, key, allegiance, getPool, target) {
    const pred = needSkillPred(key);
    if (!m || !m.bar || !pred) return false;
    // target: plant until the bar carries this many matching skills (skill needs); otherwise until the member qualifies.
    const done = () => target != null ? (m.bar || []).filter(s => s && pred(s)).length >= target : qualifiesNeed(m, key);
    const poolOf = () => {
      const raw = (getPool ? getPool(m) : (typeof pool === 'function' ? pool(m) : [])).filter(s => s && pred(s) && (!s.v || m.allowPveOnly || m.leader));
      const core = raw.filter(s => !s.v);
      return core.length ? core : raw;
    };
    let P = poolOf();
    if (!P.length) return false;
    let planted = false;
    const openIdx = () => m.bar.map((s, j) => j).filter(j => {
      const s = m.bar[j];
      return s && !s.e && !isNeedProtectedSkill(m, s);
    });
    // Keep planting until this bar qualifies or no open slots remain (spirits need 3, conditions/physical/caster need 2).
    let guard = 0;
    while (!done() && openIdx().length && guard++ < 8) {
      P = poolOf();
      const open = openIdx();
      if (!P.length || !open.length) break;
      const same = (a,b) => a && b && (a.n === b.n || (a.g && b.g && a.g === b.g) || (a.k && b.k && a.k === b.k));
      // v30: try the matching skills against every open slot and keep the swap that scores best, instead of
      // dropping the first pool skill over the last slot (that planted off-attribute filler on tuned bars).
      // [merge] one elite per bar. Prefer skills already on a used / handle-covered attribute so
      // planting a high need count does not hang a 0-point skill on the bar (fix 9).
      const usedAttrs = new Set((m.bar || []).map(x => x && x.realAttr).filter(Boolean));
      if (m.secMod) usedAttrs.add(m.secMod);
      const picks = P.filter(s => !m.bar.some(x => same(x, s)) && !(s.e && m.bar.some(x => x && x.e)))
        .sort((a, b) => Number(!a.realAttr || usedAttrs.has(a.realAttr)) - Number(!b.realAttr || usedAttrs.has(b.realAttr)))
        .reverse()
        .slice(0, 24);
      if (!picks.length) break;
      let bestBar = null, bestV = -Infinity;
      const ts0 = { pr: new Map(), co: new Map(), res: 0, spirits: 0 };
      for (const pick of picks) {
        for (const j of open) {
          if (pred(m.bar[j])) continue;
          const bar = m.bar.slice(); bar[j] = pick;
          let v;
          try { v = evaluateBar(m, bar, ts0, 8).score; } catch (e) { v = -1e9; }
          if (v > bestV) { bestV = v; bestBar = bar; }
        }
      }
      if (!bestBar) break;
      m.bar = (typeof reseatLocks === 'function') ? reseatLocks(m, bestBar) : bestBar;
      planted = true;
    }
    if ((m.bar || []).length && !barHasElite(m)) {
      const P2 = (typeof pool === 'function' ? pool(m) : []).filter(s => s && s.e && !(s.v && !pveAllowed(m)));
      const el = P2.find(s => !(m.bar || []).some(x => x && x.n === s.n));
      if (el) {
        const j = (m.bar || []).map((s, i) => i).filter(i => m.bar[i] && !m.bar[i].e && !isNeedProtectedSkill(m, m.bar[i])).pop();
        if (j != null) m.bar[j] = el;
      }
    }
    return planted && done() && barHasElite(m) && (m.bar || []).length === 8;
  }
  function tryNudgeProfessionForNeed(m, key) {
    if (!m || memberProfPinned(m) || memberHasIdentity(m)) return false;
    const nudge = NEED_PROF_NUDGE[key];
    if (!nudge) return false;
    if (nudge.secondary) {
      if (m.primary === nudge.secondary || m.secondary === nudge.secondary) return false;
      m.secondary = nudge.secondary;
      return true;
    }
    return false;
  }
  function tryTrimSurplusNeed(m, key, allegiance, getPool) {
    const pred = needSkillPred(key);
    if (!m || !m.bar || !pred || memberProfPinned(m)) return false;
    if (!qualifiesNeed(m, key)) return false;
    const othersOf = () => (getPool ? getPool(m) : (typeof pool === 'function' ? pool(m) : [])).filter(s => s && !pred(s) && !s.e && !s.v && !m.bar.some(x => x && x.n === s.n));
    let guard = 0;
    if (memberHasIdentity(m) && !m.bar.some(s => pred(s) && !s.e && !isNeedProtectedSkill(m, s))) return false;
    while (qualifiesNeed(m, key) && guard++ < 8) {
      let open = m.bar.map((s, j) => j).filter(j => {
        const s = m.bar[j];
        return s && pred(s) && !s.e && !isNeedProtectedSkill(m, s);
      });
      let others = othersOf();
      // NB-10 fix 9: never drop an elite to trim a surplus need. Leave the extra need met if the
      // only remaining cover is the elite (overshoot is allowed for non-exact needs; exact needs
      // stop trimming rather than wreck the bar).
      if (!open.length || !others.length) break;
      const bar = m.bar.slice();
      bar[open[0]] = others[0];
      m.bar = (typeof reseatLocks === 'function') ? reseatLocks(m, bar) : bar;
    }
    return !qualifiesNeed(m, key);
  }
  // After generation, push exact Team Need build counts on unlocked bars only.
  // Never rewrites manual professions, roles, locks, or locked skills.
  function forceExactTeamNeeds(members, settings, allegiance, frozen, getPool) {
    const tn = settings && settings.teamNeeds;
    if (!tn || !members) return;
    const skip = new Set(['healers', 'protectors', 'minions', 'physical', 'caster', 'forceUA']);
    Object.keys(TEAM_NEED_DEFS || {}).forEach(key => {
      if (skip.has(key)) return;
      const need = teamNeedValue(tn, key);
      if (need <= 0) return;
      const have = () => members.filter(m => qualifiesNeed(m, key)).length;
      if (have() < need) {
        // Prefer bars that already have a matching skill, then other unlocked bars.
        const order = members.map((m, i) => i).sort((a, b) => {
          const pa = needSkillPred(key) && members[a].bar ? members[a].bar.filter(needSkillPred(key)).length : 0;
          const pb = needSkillPred(key) && members[b].bar ? members[b].bar.filter(needSkillPred(key)).length : 0;
          return pb - pa;
        });
        for (const i of order) {
          if (have() >= need) break;
          if (memberIsManualForNeeds(members[i], i, frozen)) continue;
          if (qualifiesNeed(members[i], key)) continue;
          if (!tryPlantNeedSkill(members[i], key, allegiance, getPool)) {
            const mm = members[i], was = { sec: mm.secondary, secMod: mm.secMod, bar: (mm.bar || []).slice() };
            if (!memberProfPinned(mm) && tryNudgeProfessionForNeed(mm, key)) {
              tryPlantNeedSkill(mm, key, allegiance, getPool);
              // [merge] a secondary nudge must not leave skills of the old secondary on the bar (stale, unencodable code)
              if ((mm.bar || []).some(s => s && s.p !== 'Common' && s.p !== mm.primary && s.p !== mm.secondary)) { mm.secondary = was.sec; mm.secMod = was.secMod; mm.bar = was.bar; }
            }
          }
        }
      }
      let trimGuard = 0;
      // v30: only exact needs (healers, protectors, minions, handled elsewhere) are trimmed. Skill and damage needs are
      // forced minimums: ripping surplus condition removal, interrupts or spirits out of tuned bars wrecked build quality.
      while (TEAM_NEED_DEFS[key].exact && have() > need && trimGuard++ < 16) {
        let progressed = false;
        for (let i = members.length - 1; i >= 0 && have() > need; i--) {
          if (memberIsManualForNeeds(members[i], i, frozen)) continue;
          if (!qualifiesNeed(members[i], key)) continue;
          if (tryTrimSurplusNeed(members[i], key, allegiance, getPool)) progressed = true;
        }
        if (!progressed) break;
      }
    });
    members.forEach((m, i) => {
      if (memberIsManualForNeeds(m, i, frozen)) return;
      if (typeof finalize === 'function') {
        try { finalize(m, allegiance, settings); } catch (err) { /* leave planted bar */ }
      }
    });
    if (typeof attachNeedMetTags === 'function') attachNeedMetTags(members, tn);
  }
  function effectiveRank(m, attr) { const handle = (m && m.secMod) || (m && m.equip && m.equip.secMod && m.equip.secMod.attr); if (handle && attr === handle) return 5; const b = ((m && m.attrs || []).find(x => x[0] === attr) || [0, 0])[1]; return b + ((m && m.equip && m.equip.bonus && m.equip.bonus[attr]) || 0); }
  // Description at the member's effective rank, using the crawled progression table when available.
  // Each "lo...mid...hi" range is the wiki's {{gr|rank0|rank15}}: it is matched to the progression row with the same
  // rank-0 and rank-15 values (rows are not always in text order, and a repeated range has one row), otherwise
  // interpolated the way the game does (linear from rank 0 to 15, rounded half away from zero). Title-track and
  // shorter tables are matched on first/last values and clamped to the last step. With a rank, the current value
  // is shown alone (in-game style). With no rank, ranges are written cleanly as "2–5" (never "2...5...5").
  const RANGE_RE = /(\d+(?:\.\d+)?)\.\.\.(\d+(?:\.\d+)?)(?:\.\.\.(\d+(?:\.\d+)?))?/g;
  const roundHalfAway = x => (x < 0 ? -Math.floor(-x + 0.5) : Math.floor(x + 0.5));
  function rangeAt(lo, hi, rank) { const v = roundHalfAway(lo + (hi - lo) * rank / 15); return String(v); }
  function cleanOpenRange(lo, hi) { return lo === hi ? String(lo) : lo + '–' + hi; }
  function titleRank(s) {
    if (!s || !s.title) return null;
    const rows = (s.pg || []).filter(f => f && f[1] && f[1].length > 1);
    return rows.length ? rows[0][1].length - 1 : null;
  }
  function describe(s, rank) {
    const rows = (s.pg || []).filter(f => f && f[1] && f[1].length > 1);
    // A few crawled strings write the first dots as ".." (Assassin's Promise: "5..17...20").
    const text = s.d.replace(/(\d+(?:\.\d+)?)\.\.(\d+(?:\.\d+)?)\.\.\.(\d+(?:\.\d+)?)/g, '$1...$2...$3');
    if (rank == null) {
      return text.replace(RANGE_RE, (all, a, b, c) => cleanOpenRange(a, c != null ? c : b));
    }
    const r = Math.max(0, Math.min(21, Math.round(rank)));
    return text.replace(RANGE_RE, (all, a, b, c) => {
      const lo = +a, hi = +(c != null ? c : b);
      const row = rows.find(f => +f[1][0] === lo && f[1].length > 15 && +f[1][15] === hi)
        || rows.find(f => +f[1][0] === lo && +f[1][f[1].length - 1] === hi);
      if (row) {
        const i = Math.max(0, Math.min(row[1].length - 1, r));
        if (row[1][i] != null) return String(row[1][i]);
      }
      return rangeAt(lo, hi, r);
    });
  }

  // ---------- legality (hard GW1 rules; mirrors /workspace/joint_model/de/legality.py) ----------
  // Skills: <= 1 elite, only the two professions (+ Common), PvE-only skills (<= 3) on party member 1 or a hero with Allow PvE-Only Skills on.
  // Attributes: 200 points, base <= 12, only the two professions' lines, no points in the secondary's primary attribute
  // (the "of the <Profession>" weapon mod gives it +5 instead), runes (+1..+3, one per line) and the headpiece (+1) only
  // on primary-profession lines. A 3rd attribute line is normal; a 4th is allowed (generation discourages it).
  function skillLegalityErrors(m, bar, isPlayer) {
    const err = [];
    const el = bar.filter(s => s.e);
    if (el.length > 1) err.push('more than 1 elite (' + el.map(s => s.n).join(', ') + ')');
    const foreign = [...new Set(bar.filter(s => s.p !== 'Common' && s.p !== m.primary && s.p !== m.secondary).map(s => s.p))];
    if (foreign.length) err.push(foreign.join(', ') + ' skills on a ' + m.primary + '/' + (m.secondary === 'None' ? 'x' : m.secondary) + ' bar');
    const pve = bar.filter(s => s.v);
    if (pve.some(s => !(m && m._pveLock && isLocked(m, s))) && !isPlayer && !(m && m.allowPveOnly)) err.push('PvE-only skill' + (pve.length > 1 ? 's' : '') + ' on a hero (' + pve.map(s => s.n).join(', ') + '); turn on Allow PvE-Only Skills for this hero to use them');
    if (pve.length > MAX_PVE) err.push(pve.length + ' PvE-only skills (max ' + MAX_PVE + ')');
    const banned = bar.filter(isBanned);
    if (banned.length) err.push(banned.map(s => s.n).join(', ') + ' is never brought (re-roll to replace it)');
    return err;
  }
  function attributeLegalityErrors(m) {
    const err = [], prim = new Set(C.PROF_ATTRS[m.primary] || []);
    const secAll = m.secondary && m.secondary !== 'None' && C.PROF_ATTRS[m.secondary] ? C.PROF_ATTRS[m.secondary] : [];
    const secPrimary = secAll[0] || null;
    let pts = 0;
    for (const [a, v] of (m.attrs || [])) {
      if (a === secPrimary) {
        if (v > 0) err.push('points in ' + a + ', the secondary profession\'s primary attribute (only the "of the ' + m.secondary + '" weapon mod raises it, by +5)');
        continue;
      }
      if (!prim.has(a) && !secAll.includes(a)) err.push(a + ' is not a ' + m.primary + '/' + (m.secondary === 'None' ? 'x' : m.secondary) + ' attribute');
      if (v > 12) err.push(a + ' base rank ' + v + ' (max 12)');
      pts += C.COST[Math.max(0, Math.min(12, v | 0))];
    }
    if (pts > 200) err.push(pts + ' attribute points (max 200)');
    const eq = m.equip;
    if (eq) {
      const seen = new Set();
      for (const r of (eq.runes || [])) {
        if (!r.attr) continue;
        if (!prim.has(r.attr)) err.push('rune on ' + r.attr + ' (runes only go on ' + m.primary + ' attributes)');
        if (seen.has(r.attr)) err.push('two runes on ' + r.attr);
        if (!(r.plus >= 1 && r.plus <= 3)) err.push('rune +' + r.plus + ' on ' + r.attr);
        seen.add(r.attr);
      }
      const hm = /^\+1 (.+?) \(headgear/.exec(eq.headgear || '');
      if (hm && !prim.has(hm[1])) err.push('headpiece on ' + hm[1] + ' (only on ' + m.primary + ' attributes)');
      if (eq.secMod && (eq.secMod.attr !== secPrimary || eq.secMod.rank !== 5)) err.push('weapon mod ' + eq.secMod.item + ' must give +5 to ' + (secPrimary || 'the secondary\'s primary attribute'));
    }
    return err;
  }
  // v420.69.42: rule-check errors a bar would have on this member (attributes solved for that bar); late passes
  // only keep a swap that doesn't add one (a swap had left Frustration as a 0-point Illusion Magic skill).
  function ruleErrN(m, bar, i) { try { const x = Object.assign({}, m, { bar, attrs: solveAttributes(Object.assign({}, m, { attrs: [] }), bar) }); return partyMemberErrors(x, i).length; } catch (e) { return 99; } }
  // v420.69.42: a bar that fails the rule check scores at most 5.0 (it can't be used as shown).
  function ruleCap(m) { if (m && m.legality && m.legality.length && m.score != null && m.score > 5) { m.score = 5; m.ruleCapped = true; } return m; }
  function partyMemberErrors(m, i) {
    const fromBar = validateBar(m, i).errors;
    const extra = attributeLegalityErrors(m).filter(e => !fromBar.includes(e));
    return fromBar.concat(extra);
  }
  // Party-level rules on an imported or restored party (template codes): per-member legality. Hard res is only
  // warned about when a Team Needs count was requested (generateParty handles that path).
  function partyWarnings(members, needHr) {
    const out = [];
    const legal = members.map((m, i) => partyMemberErrors(m, i).map(x => memberLabel(i) + ': ' + x)).flat();
    if (legal.length) out.push('Rule check: ' + legal.join('; ') + '.');
    const need = needHr | 0;
    if (need > 0 && members.length >= 2) { const hr = hardResStatus(members, need); if (!hr.ok) out.push('Hard res: only ' + hr.have + ' of ' + hr.need + ' in-combat resurrection skills.'); }
    return out;
  }
  // Import one template code as party member `index` (0 = the player). Never throws on a rule break: returns the
  // member plus the list of rule errors so the UI can warn. Throws only on an unreadable code.
  function importTemplate(code, index, settings, meta) {
    const i = index | 0;
    const m = hydrateMember(code, Object.assign({}, meta || {}, { leader: i === 0, allowPveOnly: i > 0 && !!(meta && (meta.allowPveOnly || meta.allowPve)) }), settings);
    return { member: m, errors: partyMemberErrors(m, i), label: memberLabel(i) };
  }

  function skillById(id) { return (DB && DB.byId && DB.byId.get(id)) || null; }

  // Rebuild a displayable member from a template code plus the metadata we persist
  // with Favorites / History. Attributes and the 8 skills come from the code so the
  // restored bar matches the original exactly; name, role, and purpose come from meta.
  function hydrateMember(code, meta, settings) {
    if (!DB) throw new Error('call init(skills) first');
    meta = meta || {};
    settings = settings || {};
    const d = C.decode(code);
    const bar = [];
    for (const id of d.skill_ids) {
      if (!id) continue;
      const s = skillById(id);
      if (!s) throw new Error('unknown skill id ' + id + ' in template');
      bar.push(s);
    }
    if (bar.length !== 8) throw new Error('template does not have 8 skills');
    const sec = d.secondary || 'None';
    const useMod = settings.secMod !== false;
    const m = {
      primary: d.primary,
      secondary: sec,
      leader: !!meta.leader,
      allowPveOnly: !meta.leader && !!meta.allowPveOnly,
      role: meta.role || 'support',
      alsoRoles: meta.alsoRoles || [],
      name: meta.name || (meta.leader ? memberLabel(0) : 'Saved build'),
      preferredMainAttr: meta.preferred || meta.preferredMainAttr || null,
      focus: FOCUS[meta.focus] ? meta.focus : (FOCUS[settings.focus] ? settings.focus : 'strict'),
      secMod: useMod && sec !== 'None' ? PRIMARY[sec] : null,
      pets: meta.pets != null ? !!meta.pets : bar.some(needsPet),
      attrs: d.attributes.slice(),
      bar,
    };
    const codeSkills = bar.map(s => ({ id: s.k && meta.allegiance === 'K' ? s.k : s.g, name: s.n, profession: s.p, elite: s.e, pve: s.v }));
    // Prefer the ids that were actually stored in the template so the code round-trips.
    m.codeSkills = d.skill_ids.filter(Boolean).map((id, i) => {
      const s = bar[i];
      return { id, name: s.n, profession: s.p, elite: s.e, pve: s.v };
    });
    m.code = code;
    if (meta.pool) { m._pool = meta.pool; if (meta.poolId) m._poolId = meta.poolId; }
    m.primaryAttr = PRIMARY[m.primary];
    m.primaryEffect = PRIMARY_EFFECT[m.primaryAttr];
    m.equip = equipment(m, m.bar, m.attrs, settings);
    if (!m.role || m.role === 'utility') m.role = (m.bar && m.bar.length) ? (barRole(m.bar) === 'utility' ? 'support' : barRole(m.bar)) : 'support';
    applyMemberScore(m, null, 0, { pr: new Map(), co: new Map(), res: 0, spirits: 0 });
    m.purpose = meta.purpose || describePurpose(m, m.bar);
    const ci = chainInfo(m.bar, true);
    m.chain = ci.depth;
    m.dead = ci.dead;
    attachQuality(m, 8);
    m.legality = partyMemberErrors(m, m.leader ? 0 : 1); ruleCap(m);
    return m;
  }

  function hydrateParty(rec, settings) {
    settings = settings || rec.settings || {};
    const members = (rec.members || []).map((sm, i) => hydrateMember(sm.code, Object.assign({ leader: i === 0, allegiance: rec.allegiance }, sm), settings));
    members.forEach((m, i) => { applyMemberScore(m, members, i); attachQuality(m, members.length); });
    members.forEach((m, i) => { m.legality = partyMemberErrors(m, i); ruleCap(m); });
    const team = analyzeTeam(members, (settings.minimums || {}));
    team.roles = roleCoverage(members);
    const warnings = (rec.warnings || []).filter(w => !/^(Rule check|Hard res):/.test(w)).concat(partyWarnings(members));
    const parts = teamScoreParts(members, settings.teamNeeds || rec.teamNeeds);
    // NB-14 scoring fix 5: the members are re-scored above, so the team score is always recomputed on the current
    // 1-10 average scale (old saves stored sum+coverage out of N×10+20, or the joint scale).
    const storedMax = parts.max;
    const storedTotal = parts.total;
    return {
      members,
      allegiance: rec.allegiance || null,
      team,
      minimums: rec.minimums || [],
      warnings,
      hardRes: members.length >= 2 ? hardResStatus(members) : null,
      teamScore: storedTotal,
      teamScoreMax: storedMax,
      teamCoverage: parts.coverage,
      teamScoreSum: parts.sum,
      needsMet: parts.needsMet, needsTotal: parts.needsTotal, needsMissing: parts.needsMissing, teamScoreLegacy: parts.legacyTotal, scoreModel: 'engine-1-10',
    };
  }

  function snapshotMember(m) {
    return {
      code: m.code,
      name: m.name,
      role: m.role,
      alsoRoles: m.alsoRoles || [],
      purpose: m.purpose,
      issues: m.issues || [],
      preferred: m.preferredMainAttr || null,
      focus: m.focus || null,
      pets: !!m.pets,
      leader: !!m.leader,
      allowPveOnly: !!m.allowPveOnly,
      primary: m.primary,
      secondary: m.secondary,
      score: m.score,
      energy: m.energy || null,
      pool: m._pool || null,
      poolId: m._poolId || null,
    };
  }

  // ---------- build pools (Aaron, t224u / t225u / t226u, v420.69-15) ----------
  // Three pools a party member's bar can come from: 'random' (this generator), 'premade' (converted ready-made bars,
  // data/pools.js) and 'pvx' (PvXwiki PvE bars, data/pools.js). Pool bars keep their 8 skills; attributes, gear,
  // template code, purpose, energy and scores are computed exactly like a generated bar.
  const POOL_KEYS = ['random', 'premade', 'pvx'];
  const POOL_LABEL = { random: 'Random', premade: 'Pre-made', pvx: 'PvXwiki' };
  let POOLS = null, NAME_IDX = null;
  // Skill names from wikis: curly quotes/apostrophes, missing shout quotes, "(PvP)"/"(PvE)"/"(Luxon)"/"(Kurzick)" suffixes.
  function normSkillName(n) {
    return String(n || '').toLowerCase().replace(/[\u2018\u2019\u201b`\u00b4]/g, "'").replace(/[\u201c\u201d"]/g, '')
      .replace(/\s*\((pvp|pve|luxon|kurzick|skill)\)\s*$/i, '').replace(/[!.]/g, '').replace(/\s+/g, ' ').trim();
  }
  function matchSkillName(n) {
    if (!DB) throw new Error('call init(skills) first');
    if (!NAME_IDX) {
      NAME_IDX = { exact: new Map(), norm: new Map(), loose: new Map() };
      for (const s of DB.all) {
        if (!NAME_IDX.exact.has(s.n)) NAME_IDX.exact.set(s.n, s);
        const k = normSkillName(s.n); if (!NAME_IDX.norm.has(k)) NAME_IDX.norm.set(k, s);
        const l = k.replace(/['\-:,]/g, '').replace(/\s+/g, ' '); if (!NAME_IDX.loose.has(l)) NAME_IDX.loose.set(l, s);
      }
    }
    if (NAME_IDX.exact.has(n)) return { skill: NAME_IDX.exact.get(n), how: 'exact' };
    const k = normSkillName(n);
    if (NAME_IDX.norm.has(k)) return { skill: NAME_IDX.norm.get(k), how: 'fuzzy' };
    const l = k.replace(/['\-:,]/g, '').replace(/\s+/g, ' ');
    if (NAME_IDX.loose.has(l)) return { skill: NAME_IDX.loose.get(l), how: 'fuzzy' };
    return null;
  }
  function suggestRole(bar) { return barRole(bar); }
  // A member shell for a pool bar (used by the converter and at run time).
  function poolShell(primary, secondary, bar, isPlayer, settings) {
    settings = settings || {};
    const sec = secondary || 'None';
    const el = bar.find(x => x.e);
    return { primary, secondary: sec, leader: !!isPlayer, role: null, secMod: settings.secMod !== false && sec !== 'None' ? PRIMARY[sec] : null,
      preferredMainAttr: el && el.realAttr && el.realAttr !== (sec !== 'None' ? PRIMARY[sec] : null) ? el.realAttr : null, focus: FOCUS[settings.focus] ? settings.focus : 'strict',
      pets: bar.some(needsPet), lockedNames: [], buildLocked: false, bar };
  }
  // Repair a converted bar to the app's rules: drop unknown/duplicate/banned/off-profession skills, PvE-only beyond
  // the cap (or any, for a hero bar), extra elites (keeps opts.elite); then fill to 8 (and add an elite if none) with
  // the generator's own best legal picks. Returns { bar, changes }.
  function repairPoolBar(m, skills, opts) {
    opts = opts || {};
    const changes = [], allowedP = new Set([m.primary, m.secondary, 'Common']);
    const secP = m.secondary !== 'None' ? PRIMARY[m.secondary] : null;
    let bar = [];
    for (const sk of skills) {
      if (!sk) { changes.push('empty slot'); continue; }
      if (bar.some(x => x.n === sk.n)) { changes.push('duplicate ' + sk.n); continue; }
      if (isBanned(sk)) { changes.push('banned ' + sk.n); continue; }
      if (!allowedP.has(sk.p)) { changes.push('off-profession ' + sk.n); continue; }
      if (sk.v && (opts.noPve || !pveAllowed(m))) { changes.push('PvE-only ' + sk.n); continue; }
      if (sk.v && bar.filter(x => x.v).length >= MAX_PVE) { changes.push('4th PvE-only ' + sk.n); continue; }
      if (sk.realAttr && sk.realAttr === secP && m.secMod !== secP) { changes.push('secondary primary attribute ' + sk.n); continue; }
      bar.push(sk);
    }
    const els = bar.filter(x => x.e);
    if (els.length > 1) { const keep = els.find(x => x.n === opts.elite) || els[0]; bar = bar.filter(x => !x.e || x === keep); changes.push('extra elite removed'); }
    if (bar.length > 8) { bar = bar.slice(0, 8); changes.push('over 8 skills'); }
    m.pets = m.pets || bar.some(needsPet);
    m.role = m.role || suggestRole(bar);
    const ts = { pr: new Map(), co: new Map(), res: 0, spirits: 0 };
    const P = pool(m).filter(x => !x.k);
    // fill from the bar's own attribute lines first (plus no-attribute skills), then from the whole pool
    const kept = bar.length;
    const lines = new Set(bar.map(x => x.realAttr).filter(Boolean));
    const ok = x => !(x.v && (opts.noPve || !pveAllowed(m)));
    // Replacements come from the primary or the secondary profession (Aaron t232u), whichever fits best; a skill
    // from one of the bar's own attribute lines gets a small bonus so the build keeps its shape.
    const best = (cands, rest) => cands.filter(x => ok(x) && (x.p === m.primary || x.p === m.secondary))
      .map(x => ({ x, v: addScore(m, rest, x, ts, 8) + (x.realAttr && lines.has(x.realAttr) ? 1.5 : 0) })).sort((a, b) => b.v - a.v)[0];
    if (!bar.some(x => x.e)) {
      let rest = bar;
      if (bar.length === 8) { const out = bar.slice().sort((a, b) => fit(a, m.role) - fit(b, m.role))[0]; rest = bar.filter(x => x !== out); }
      const counts = {}; rest.forEach(x => { if (x.realAttr) counts[x.realAttr] = (counts[x.realAttr] || 0) + 1; });
      const main = m.preferredMainAttr || Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] || PRIMARY[m.primary];
      const elites = P.filter(x => x.e && legalAdd(m, rest, x, 'L') && ok(x));
      const prefer = elites.filter(x => x.realAttr === main);
      const b = best(prefer.length ? prefer : elites, rest);
      if (b) { bar = rest.concat([b.x]); changes.push('elite added ' + b.x.n); }
    }
    // Aaron t235u: each replacement comes from the attribute with the SECOND-highest skill count among the bar's remaining
    // skills (primary or secondary attributes; ties broken by best fit; a one-attribute bar uses that attribute). While
    // the elite's (main) attribute has fewer than 5 of 8 skills, the replacement goes there first (main-attribute rule).
    const allowedA = allowedAttrs(m);
    if (m.secMod) allowedA.add(m.secMod);
    while (bar.length < 8) {
      // a source bar may already use more than 4 attribute lines; then a filler from one of those lines is still fine
      const lineN = new Set(bar.map(x => x.realAttr).filter(Boolean));
      const fillOK = x => legalAdd(m, bar, x, 'L') || (lineN.size > 4 && (!x.realAttr || lineN.has(x.realAttr)) && legalAdd(m, bar.filter(y => !y.realAttr), x, 'L') && !bar.includes(x) && !(x.e && bar.some(y => y.e)) && weaponOK(m, bar, x) && !(isChainy(x) && chainInfo(bar.concat([x]), true).depth >= 3));
      const legal = P.filter(x => fillOK(x) && ok(x) && (x.p === m.primary || x.p === m.secondary));
      const main = (bar.find(x => x.e) || {}).realAttr || null;
      const counts = {}; bar.forEach(x => { if (x.realAttr && allowedA.has(x.realAttr)) counts[x.realAttr] = (counts[x.realAttr] || 0) + 1; });
      const attrs = Object.keys(counts), vals = [...new Set(attrs.map(a => counts[a]))].sort((a, c) => c - a);
      const pickFrom = list => { const c = legal.filter(x => list.includes(x.realAttr)); return c.length ? c.map(x => ({ x, v: addScore(m, bar, x, ts, 8) })).sort((a, b) => b.v - a.v)[0] : null; };
      // order of attribute groups to try: second-highest first (or the tied top group / the only attribute), then the rest
      const top = attrs.filter(a => counts[a] === vals[0]);
      const groups = [];
      if (attrs.length === 1) groups.push(attrs);
      else if (top.length > 1) groups.push(top);
      else if (vals.length > 1) groups.push(attrs.filter(a => counts[a] === vals[1]));
      vals.forEach(v => { const g = attrs.filter(a => counts[a] === v); if (!groups.some(x => x.join() === g.join())) groups.push(g); });
      let b = null;
      if (main && allowedA.has(main) && (counts[main] || 0) < PREF_MIN) b = pickFrom([main]);
      for (const g of groups) { if (b) break; b = pickFrom(g); }
      if (!b) b = best(legal, bar);
      if (!b) break; bar = bar.concat([b.x]); changes.push('filled ' + b.x.n + (b.x.realAttr ? ' (' + b.x.realAttr + ')' : ''));
    }
    if (m.pets && bar.some(needsPet) && !bar.some(x => x.anchor)) { const nb = enforcePet(m, bar, P, ts, 8, 'L'); if (nb !== bar) { bar = nb; changes.push('pet anchor'); } }
    return { bar, changes, kept };
  }
  // Fill in everything a card needs, exactly like a generated member (attributes, order, code, gear, score, purpose).
  function finishPoolMember(m, settings, allegiance, members, i) {
    if (!m.role || !roleFloorOK(m.bar, m.role)) m.role = barRole(m.bar);
    if ((m.role === 'healer' || m.role === 'protector') && !isMonkPrimary(m)) {
      m.role = pickNonReservedRole(m);
    } else if (m.role === 'support' || m.role === 'utility') {
      const alt = pickNonReservedRole(m);
      if (alt && alt !== 'support' && alt !== 'utility') m.role = alt;
    }
    finalize(m, allegiance || 'L', settings || {});
    const all = members || [m], idx = members ? i : 0;
    const ts = teamState(all, idx);
    applyMemberScore(m, all, idx, ts); // NB-14 scoring fix 10: mapped 1-10 like every other path (was the raw score)
    attachQuality(m, all.length); m.purpose = describePurpose(m, m.bar);
    const ci = chainInfo(m.bar, !!ts.pr.get('hexed')); m.chain = ci.depth; m.dead = ci.dead;
    m.legality = partyMemberErrors(m, idx); ruleCap(m);
    return m;
  }
  // data = { premade: [rec], pvx: [rec] }, rec = { id, p, s, k: [8 skill ids], a: [[attr, rank]] | 0, v: 1 if PvE-only, r: role, q, hr }
  function setPools(data) {
    if (!DB) throw new Error('call init(skills) first');
    POOLS = {}; COMM_SUBS = null;
    for (const key of ['premade', 'pvx']) {
      POOLS[key] = ((data && data[key]) || []).map(r => {
        const bar = (r.k || []).map(id => DB.byId.get(id)).filter(Boolean);
        if (bar.length !== 8) return null;
        return { id: r.id, pool: key, primary: r.p, secondary: r.s || 'None', bar, attrs: Array.isArray(r.a) && r.a.length && r.a.some(x => x[1] > 0) ? r.a.map(x => x.slice()) : null, pve: !!r.v || bar.some(x => x.v), role: barRole(bar), q: +r.q || 0, hr: bar.filter(isHardRes).length, elite: bar.find(x => x.e) || null };
      }).filter(Boolean);
    }
    return { premade: POOLS.premade.length, pvx: POOLS.pvx.length };
  }
  const poolsLoaded = () => !!POOLS;
  const poolEntries = key => (POOLS && POOLS[key]) || [];
  // ---------- v420.69.42 build-idea library ----------
  // data/ideas.js holds build ideas written per primary (tools/ideas/SPEC.md): an elite plus the 1-3 skills that make
  // it work, the secondaries it suits (best first), optional skills per secondary, a main line, what the rest of the
  // bar should cover, and a name, why and how-to-play for the guide. Splash packages are 1-2 skills worth bringing
  // when a profession is the secondary. Most free slots are built around a fitting idea: the core becomes must-have
  // skills and the search fills the rest (applyIdeas). The safety net (ideaCheck) drops an idea that builds a weak bar.
  let IDEAS = null;
  const IDEA_RATE = 0.7, IDEA_MIN = 6.5, IDEA_FILL_W = 1.2, SPLASH_W = 1.2;
  const IDEA_FREE_ROLES = new Set(['physical', 'caster', 'control', 'support']);
  function setIdeas(lib) {
    IDEAS = null;
    if (!DB || !lib) return 0;
    const byName = new Map(); for (const s of DB.all) if (!byName.has(s.n)) byName.set(s.n, s);
    const ok = s => !!s && !s.v && !isGenExcluded(s) && !BANNED.has(s.n);
    const byP = new Map(), byId = new Map(), splash = new Map();
    for (const x of (lib.ideas || [])) {
      if (!x || !x.id || !PROFS.includes(x.p) || !Array.isArray(x.core) || byId.has(x.id)) continue;
      const core = x.core.map(n => byName.get(n));
      if (!core.length || core.some(k => !ok(k)) || core.filter(k => k.e).length !== 1) continue;
      const other = [...new Set(core.filter(k => k.p !== 'Common' && k.p !== x.p).map(k => k.p))];
      if (other.length > 1) continue;
      const X = other[0] || null, any = Array.isArray(x.with) && x.with.includes('any');
      const secs = X ? [X] : (any ? PROFS.filter(q => q !== x.p) : (Array.isArray(x.with) ? x.with : []).filter(q => PROFS.includes(q) && q !== x.p));
      if (!secs.length) continue;
      const extra = {};
      for (const [sec, list] of Object.entries(x.extra || {})) {
        const l = (Array.isArray(list) ? list : []).map(n => byName.get(n)).filter(k => ok(k) && !k.e && k.p === sec && !core.includes(k));
        if (l.length && secs.includes(sec)) extra[sec] = l.slice(0, 2).map(k => ({ n: k.n, grip: k.realAttr === PRIMARY[sec], pet: !!k.pet }));
      }
      const kinds = [...new Set(core.map(attackKind).filter(Boolean))];
      const I = { id: String(x.id), p: x.p, role: ROLES.includes(x.role) ? x.role : null, name: String(x.name || '').slice(0, 60), why: String(x.why || '').slice(0, 260), play: String(x.play || '').slice(0, 260),
        core: core.map(k => k.n), elite: core.find(k => k.e).n, lines: core.map(k => k.realAttr).filter(Boolean), X, any: !X && any, secs, line: x.line || null,
        fill: (Array.isArray(x.fill) ? x.fill : []).slice(0, 4), extra, grip: core.some(k => k.p !== x.p && k.p !== 'Common' && k.realAttr === PRIMARY[k.p]), pet: core.some(k => k.pet), kind: kinds.length === 1 ? kinds[0] : null };
      if (!I.role) continue;
      byId.set(I.id, I); let a = byP.get(I.p); if (!a) byP.set(I.p, a = []); a.push(I);
    }
    for (const x of (lib.splash || [])) {
      if (!x || !PROFS.includes(x.s)) continue;
      const l = (x.skills || []).map(n => byName.get(n)).filter(k => ok(k) && !k.e && k.p === x.s);
      let mp = splash.get(x.s); if (!mp) splash.set(x.s, mp = new Map());
      const roles = (x.roles || []).filter(r => ROLES.includes(r));
      for (const k of l) { const r = mp.get(k.n) || new Set(); (roles.length ? roles : ['*']).forEach(q => r.add(q)); mp.set(k.n, r); }
    }
    IDEAS = { byP, byId, splash, n: byId.size };
    return IDEAS.n;
  }
  const ideasLoaded = () => (IDEAS ? IDEAS.n : 0);
  // A13: an idea's fill hints (function tags the rest of the bar should cover, e.g. e_gain_self for an energy skill)
  // are met when a legal skill for the tag fits the bar's lines: it needs no attribute, or uses the grip's free line or
  // a line the bar already uses (preferred), or opens a third line at most. Before, a hint only added a small draw
  // weight, and the search draws 8 random skills at a time, so a rare tag (an energy skill) seldom came up at all.
  // Now the search pays a cost for each hint it could meet and doesn't (fitness), seeds half of its first bars with
  // them, mutates a free slot toward a missing one now and then, and a last pass after the search swaps one in when
  // the bar loses little for it.
  const IDEA_FILL_PEN = 0.6, IDEA_FILL_MUT = 0.3, IDEA_FILL_SEED = 0.5, IDEA_FILL_TOL = 0.4;
  const FILL_MEMO = new Map();
  // E7: a skill that only works while you cast spells (Aura of Restoration's heal and energy) meets a hint only on a
  // bar with spells to cast.
  const fillLive = (s, bar) => !(s.tg.needs.includes('self_casting')) || tagNeedMet('self_casting', s, bar.filter(Boolean).concat(bar.includes(s) ? [] : [s]), null, null);
  // E22: the dead-skill checks (no attacks of its kind, no shield or sword, an attunement with no line, ashes on an
  // attack bar, a payoff nothing sets up) for one skill on the bar it would join.
  function fillDead(m, rest, s) {
    const nb = rest.filter(x => x && x !== s).concat([s]);
    const w = attackNeedDead(m, nb); if (w && w.includes(s.n)) return true;
    const q = needDead(m, nb); if (q && q.includes(s.n)) return true;
    return chainInfo(nb, false).dead.includes(s.n);
  }
  // A skill on the bar meets a hint only when it works there (with m: none of the dead-skill checks fail; chain
  // payoffs are left to the search).
  const fillHas = (bar, tag, m) => {
    let dead;
    return bar.some(s => {
      if (!s || !s.tg || !s.tg.fn.includes(tag) || !fillLive(s, bar)) return false;
      if (!m) return true;
      if (dead === undefined) { const b = bar.filter(Boolean); dead = new Set([].concat(attackNeedDead(m, b) || [], needDead(m, b) || [])); }
      return !dead.has(s.n);
    });
  };
  // non-elite pool skills with the tag, per profession pair and pool settings
  function fillCands(m, tag) {
    const k = [m.primary, m.secondary, m.secMod || '', m.pets ? 1 : 0, m._heroAI && !m.leader ? 1 : 0, m.allowPveOnly ? 1 : 0, m.leader ? 1 : 0, DB ? DB.all.length : 0, tag].join('|');
    let c = FILL_MEMO.get(k);
    if (!c) { c = pool(m).filter(s => !s.e && s.tg && s.tg.fn.includes(tag)); if (FILL_MEMO.size > 2000) FILL_MEMO.clear(); FILL_MEMO.set(k, c); }
    return c;
  }
  // 2: no attribute, the grip line or a line `bar` already uses; 1: opens a third line; 0: doesn't fit
  function fillFit(m, bar, s) {
    if (!s.realAttr || gripLine(m, s.realAttr)) return 2;
    const lines = new Set();
    for (const x of bar) if (x && x.realAttr && !gripLine(m, x.realAttr)) lines.add(x.realAttr);
    return lines.has(s.realAttr) ? 2 : (lines.size < 3 ? 1 : 0);
  }
  // The idea's fill hints the bar misses though a skill for them would fit.
  function ideaFillShort(m, bar) {
    if (!m || !m._idea || !m._ideaFill || !m._ideaFill.length || !bar) return [];
    const out = [];
    for (const tag of m._ideaFill) if (!fillHas(bar, tag, m) && fillCands(m, tag).some(s => fillFit(m, bar, s) > 0 && fillLive(s, bar))) out.push(tag);
    return out;
  }
  // Slots a fill swap may take: not locked, not an idea pin, not the elite, not the only skill meeting another hint.
  function fillFreeSlots(m, bar, lockN, tag) {
    const out = [];
    for (let j = 0; j < bar.length; j++) {
      const x = bar[j];
      if (!x || x.e || (lockN && lockN.has(x.n)) || isIdeaPin(m, x)) continue;
      if (m._ideaFill.some(t => t !== tag && x.tg && x.tg.fn.includes(t) && !bar.some((y, q) => q !== j && y && y.tg && y.tg.fn.includes(t)))) continue;
      out.push(j);
    }
    return out;
  }
  // A legal skill for a missing hint that fits the bar's lines, put into a free slot (empty slots first). With
  // emptyOnly, only empty slots are used (first-generation bars). Returns true when the bar changed.
  function fillTry(m, bar, R, allegiance, lockN, emptyOnly) {
    const short = ideaFillShort(m, bar.filter(Boolean));
    if (!short.length) return false;
    const tag = short[(R() * short.length) | 0];
    const C = fillCands(m, tag);
    const empty = bar.map((x, j) => j).filter(j => !bar[j]);
    const free = empty.length ? empty : (emptyOnly ? [] : fillFreeSlots(m, bar, lockN, tag));
    if (!free.length || !C.length) return false;
    let best = null, bv = 0;
    for (let t = 0, found = 0; t < 16 && found < 4; t++) {
      const j = free[(R() * free.length) | 0], s = C[(R() * C.length) | 0];
      if (bar.some(x => x && x.n === s.n)) continue;
      const rest = bar.filter((x, q) => x && q !== j);
      const f = fillFit(m, rest, s);
      if (!f || !fillLive(s, rest) || !legalAdd(m, rest, s, allegiance) || fillDead(m, rest, s)) continue;
      found++;
      const v = f + R() * 0.5;
      if (v > bv) { bv = v; best = [j, s]; }
    }
    if (!best) return false;
    bar[best[0]] = best[1];
    return true;
  }
  // After the search: for each hint the bar still misses, try the best fitting legal skill in its weaker free slots and
  // keep the swap when the bar loses at most IDEA_FILL_TOL (0-10 scale), stays at the idea pass mark, its rule check
  // gets no worse, a healer or protector keeps its role, and no met team need is lost.
  function meetIdeaFill(members, plans, allegiance, frozen, only, settings) {
    const needsMet = () => (settings && settings.teamNeeds && typeof teamNeedsCoverage === 'function') ? ((teamNeedsCoverage(members, settings.teamNeeds) || {}).items || []).filter(it => it.need > 0 && it.have >= it.need).length : 0;
    members.forEach((m, i) => {
      if (!m || !m._idea || m._frozen || isBuildLocked(m) || (frozen && frozen.has(i)) || (only != null && i !== only) || !m.bar || m.bar.length !== 8) return;
      const short = ideaFillShort(m, m.bar);
      if (!short.length) return;
      const ts = teamState(members, i), size = members.length, bare = Object.assign({}, m, { attrs: [] });
      const val = b => { const ev = evaluateBar(bare, b, ts, size); return { v: mapBarScoreLinear(ev.score + searchAdj(ev, b, m)), lin: mapBarScoreLinear(ev.score) }; };
      const lockN = new Set(((plans && plans[i] && plans[i].placed) || []).map(p => p.s.n).concat((m._locks || []).map(s => s && s.n)));
      let bar = m.bar.slice(), cur = val(bar), changed = false;
      const err0 = ruleErrN(m, bar, i), n0 = needsMet();
      for (const tag of short) {
        if (fillHas(bar, tag, m)) continue;
        const slots = fillFreeSlots(m, bar, lockN, tag).sort((a, b) => (bar[a].pow || 0) - (bar[b].pow || 0)).slice(0, 4);
        const C = fillCands(m, tag).filter(s => !bar.some(x => x.n === s.n)).map(s => [s, fillFit(m, bar, s)]).filter(c => c[1] > 0)
          .sort((a, b) => (b[1] - a[1]) || ((b[0].pow || 0) - (a[0].pow || 0))).slice(0, 8).map(c => c[0]);
        let best = null;
        for (const j of slots) {
          const rest = bar.filter((_, q) => q !== j);
          for (const s of C) {
            if (!fillFit(m, rest, s) || !fillLive(s, rest) || !legalAdd(m, rest, s, allegiance) || fillDead(m, rest, s)) continue;
            const nb = bar.slice(); nb[j] = s;
            const e = val(nb);
            if (!best || e.v > best.e.v) best = { nb, e };
          }
        }
        if (!best || best.e.v < cur.v - IDEA_FILL_TOL || (best.e.lin < IDEA_MIN && cur.lin >= IDEA_MIN)) continue;
        if ((m.role === 'healer' || m.role === 'protector') && !roleFloorOK(best.nb, m.role)) continue;
        if (ruleErrN(m, best.nb, i) > err0) continue;
        const keep = m.bar; m.bar = best.nb;
        if (needsMet() < n0) { m.bar = keep; continue; }
        m.bar = keep; bar = best.nb; cur = best.e; changed = true;
      }
      if (changed) { m.bar = bar; try { finalize(m, allegiance, settings); } catch (e) { /* keep the swap */ } }
    });
  }
  // The slot score.js (tools/ideas) tests an idea with, the same way applyIdeas sets up a slot in the app.
  function ideaSlot(x, sec) {
    const core = (x.core || []).slice(), elite = core.find(n => { const k = DB && DB.all.find(q => q.n === n); return k && k.e; }) || null;
    const extra = ((x.extra || {})[sec] || []).filter(n => { const k = DB && DB.all.find(q => q.n === n); return !(k && k.e); }).slice(0, 2); // E17: an elite extra would be a second elite
    return { primary: x.p, secondary: sec, preferred: x.line || null, prefSource: 'idea', _userPref: false, locked: [], buildLocked: false, allowPveOnly: false, profLocked: true, profSource: 'user',
      requestedRole: x.role, roleSource: 'idea', mustSkills: core.concat(extra), forcedBar: [], mustElite: elite, _idea: x.id, _ideaFill: (x.fill || []).slice(0, 4) };
  }
  // Build ideas for free slots, after professions are drawn and before members are built. A slot is free when it has
  // no locks, preset bar, identity, pool bar or must-have skills. The slot keeps its primary. A picked secondary stays
  // (only ideas that suit it); a Random secondary is chosen from the idea's list, best first. A slot with no role
  // takes the idea's role; healer, protector and minion ideas only fill slots that ask for them. A user's main line
  // is kept (only ideas built in it). Ideas whose core already sat whole in a recently shown bar are drawn much less.
  // T2: with Ranger pets off (the default) an idea whose core uses pet skills is skipped and pet add-ons are left off,
  // the way a grip-line idea is skipped with the grip off: pet skills are only drawn with pets on (pool), so the bar
  // could not get Charm Animal or Comfort Animal, and the user asked for no pet skills.
  // 12-11 variety: spirit skills in an idea's core (Signet of Spirits counts as a full spirit bar).
  function ideaSpiritCount(I) {
    if (I._sp == null) { const ks = I.core.map(n => DB && DB.all.find(q => q.n === n)).filter(Boolean); I._sp = ks.some(k => k.n === 'Signet of Spirits') ? SPIRIT_MIN : ks.filter(isSpiritSkill).length; }
    return I._sp;
  }
  // One more spirit for a Spirits need seat whose idea has only 2: a spirit on a line the bar already uses, else any.
  function extraSpiritFor(y, R) {
    if (!DB || !DB.all) return null;
    const have = new Set(y.mustSkills || []);
    const lines = new Set((y.mustSkills || []).map(n => { const k = DB.all.find(q => q.n === n); return k && isSpiritSkill(k) ? k.realAttr : null; }).filter(Boolean));
    const ok = k => k && !k.e && !k.v && isSpiritSkill(k) && !have.has(k.n) && (k.p === y.primary || k.p === y.secondary) && !isGenExcluded(k) && !BANNED.has(k.n);
    let P = DB.all.filter(k => ok(k) && lines.has(k.realAttr));
    if (!P.length) P = DB.all.filter(ok);
    return P.length ? P[Math.floor(R() * P.length)].n : null;
  }
  // Need seats with no idea get one of several cores, so a Minions or Spirits count does not always build the same bar.
  const MM_CORES = [
    ['Animate Bone Fiend', 'Animate Bone Minions', 'Blood of the Master'],
    ['Jagged Bones', 'Animate Bone Horror', 'Blood of the Master'],
    ['Animate Flesh Golem', 'Animate Bone Horror', 'Blood of the Master'],
    ['Animate Vampiric Horror', 'Animate Bone Minions', 'Blood of the Master'],
    ['Animate Shambling Horror', 'Animate Bone Fiend', 'Infuse Condition'],
    ["Verata's Aura", 'Animate Bone Horror', 'Animate Bone Minions'],
    ['Death Nova', 'Animate Bone Minions', 'Animate Shambling Horror', 'Blood of the Master']
  ];
  const SPIRIT_CORES = [
    ['Signet of Spirits', 'Bloodsong', 'Pain'],
    ['Signet of Spirits', 'Agony', 'Anguish'],
    ['Ritual Lord', 'Pain', 'Anguish', 'Shadowsong'],
    ['Wanderlust', 'Earthbind', 'Dissonance'],
    ['Soul Twisting', 'Shelter', 'Union', 'Displacement'],
    ['Life', 'Recovery', 'Recuperation']
  ];
  function fillNeedSeatCores(spec, R) {
    if (!Array.isArray(spec) || !DB || !DB.all) return spec;
    const byName = n => DB.all.find(q => q.n === n);
    const usedElites = new Set(spec.map(x => x && x.mustElite).filter(Boolean));
    const usedCores = new Set();
    return spec.map(x => {
      if (!x || !x._needSeat || x.buildLocked || (x.mustSkills && x.mustSkills.length) || (x.forcedBar && x.forcedBar.length)) return x;
      const list = x._needSeat === 'minion' ? MM_CORES : x._needSeat === 'spirits' ? SPIRIT_CORES : null;
      if (!list) return x;
      const fits = core => {
        const ks = core.map(byName);
        if (ks.some(k => !k || USER_BANS.has(k.n) || (k.v && !x.allowPveOnly) || !(k.p === x.primary || k.p === x.secondary || k.p === 'Common'))) return false;
        if (ks.filter(k => k.e).length > 1) return false;
        const el = ks.find(k => k.e);
        return !(el && usedElites.has(el.n));
      };
      let opts = list.filter(c => fits(c) && !usedCores.has(c[0]));
      if (!opts.length) opts = list.filter(fits);
      if (!opts.length) return x;
      const core = opts[Math.floor(R() * opts.length)];
      usedCores.add(core[0]);
      const el = core.map(byName).find(k => k && k.e);
      if (el) usedElites.add(el.n);
      return Object.assign({}, x, { mustSkills: core.slice(), mustElite: el ? el.n : (x.mustElite || null) });
    });
  }
  function applyIdeas(spec, settings, R, rerollOnly, prev, opts) {
    if (!IDEAS || !IDEAS.n || !Array.isArray(spec) || (settings && settings.ideas === false)) return spec;
    const skip = opts && opts._noIdea, gripOn = !(settings && settings.secMod === false), petsOn = !!(settings && settings.pets);
    const shown = ((settings && Array.isArray(settings.avoidBars)) ? settings.avoidBars : []).slice(-300).filter(Array.isArray).map(b => new Set(b));
    const timesShown = I => { let c = 0; for (const b of shown) if (b.has(I.elite) && I.core.every(n => b.has(n))) c++; return c; };
    const prevM = rerollOnly != null && prev && prev.members ? prev.members[rerollOnly] : null;
    const usedElites = new Set(spec.map(x => x && x.mustElite).filter(Boolean));
    if (rerollOnly != null && prev && prev.members) prev.members.forEach((m, i) => { if (i !== rerollOnly) ((m && m.bar) || []).forEach(k => { if (k && k.e) usedElites.add(k.n); }); });
    const pickW = list => { let t = 0; for (const e of list) t += e[1]; let r = R() * t; for (const e of list) { r -= e[1]; if (r <= 0) return e[0]; } return list[list.length - 1][0]; };
    return spec.map((x, i) => {
      if (!x || (rerollOnly != null && i !== rerollOnly) || (skip && skip.has(i))) return x;
      if (x.buildLocked || x.identity || x.mustElite || (x.mustSkills && x.mustSkills.length) || (x.forcedBar && x.forcedBar.length) || x._poolEntry) return x;
      if ((x.locked || []).filter(Boolean).length) return x;
      const list = IDEAS.byP.get(x.primary);
      if (!list || !list.length || R() >= IDEA_RATE) return x;
      let want = x.requestedRole && x.requestedRole !== 'any' && x.requestedRole !== 'random' ? x.requestedRole : (x.identityRole || null);
      const kind = x.physKind || (want === 'melee' || want === 'ranged' ? want : null);
      if (want === 'melee' || want === 'ranged') want = 'physical';
      if (want === 'utility') want = 'support';
      if (!want && x._softBackline) want = x._softBackline;
      if (!want && x.plannedRole === 'minion') want = 'minion';
      // 12-11 variety: a Spirits need seat takes any idea built on spirits (any role); a Minions need seat takes
      // minion ideas on the Death Magic line (an exact Minions count needs a real minion master).
      const needSeat = x._needSeat || null;
      if (needSeat === 'spirits') want = null;
      const secFixed = !x._secUnlocked && x.secondary && x.secondary !== RANDOM;
      const userLine = x.preferred && (x.prefSource === 'user' || x._userPref) ? x.preferred : null;
      const cands = [];
      for (const I of list) {
        if (needSeat === 'spirits') { if (ideaSpiritCount(I) < 2) continue; }
        else if (want ? I.role !== want : !IDEA_FREE_ROLES.has(I.role)) continue;
        if (needSeat === 'minion' && !(I.line === 'Death Magic' || (!I.line && I.lines.includes('Death Magic')))) continue;
        if (kind && I.kind && I.kind !== kind) continue;
        if ((prevM && prevM._idea === I.id) || usedElites.has(I.elite) || (I.grip && !gripOn) || (I.pet && !petsOn)) continue;
        if (USER_BANS.size && ((I.elite && USER_BANS.has(I.elite)) || (I.core || []).some(n => USER_BANS.has(n)))) continue; // 420.69.49: never-use list // T2: pet skills only with Ranger pets on
        if (secFixed && (x.secondary === 'None' ? !!I.X : !I.secs.includes(x.secondary))) continue;
        if (userLine && I.line !== userLine && !I.lines.includes(userLine)) continue;
        let w = 1 / (1 + 4 * timesShown(I));
        if (RECENT && RECENT.has(I.elite)) w *= 0.2;
        cands.push([I, w]);
      }
      if (!cands.length) return x;
      const I = pickW(cands);
      let sec = x.secondary;
      if (!secFixed) sec = I.X || (I.any && sec && sec !== RANDOM && sec !== 'None' && sec !== x.primary ? sec : pickW(I.secs.map((q, k) => [q, 1 / (1 + 0.5 * k)])));
      if (!sec || sec === x.primary) return x;
      const extra = (I.extra[sec] || []).filter(e => (gripOn || !e.grip) && (petsOn || !e.pet) && !USER_BANS.has(e.n)).map(e => e.n);
      usedElites.add(I.elite);
      const y = Object.assign({}, x, { secondary: sec, mustSkills: I.core.concat(extra), forcedBar: [], mustElite: I.elite, _idea: I.id, _ideaFill: I.fill.slice(), _secUnlocked: false });
      if (needSeat === 'spirits' && ideaSpiritCount(I) < SPIRIT_MIN) { const add = extraSpiritFor(y, R); if (add) y.mustSkills = y.mustSkills.concat([add]); }
      if (!userLine) { y.preferred = I.line; y.prefSource = 'idea'; y._userPref = false; }
      if (!want) { y.requestedRole = I.role; y.roleSource = 'idea'; }
      return y;
    });
  }
  // The idea a finished bar was built around, for the play guide; none when the search dropped part of its core.
  function finishIdea(m) {
    if (!m) return;
    const I = m._idea && IDEAS ? IDEAS.byId.get(m._idea) : null;
    const names = new Set(((m && m.bar) || []).map(k => k && k.n));
    if (!I || !I.core.every(n => names.has(n))) { m._idea = null; m.idea = null; return; }
    m.idea = { id: I.id, name: I.name, why: I.why, play: I.play, core: I.core.slice() };
  }
  function normPools(p) {
    if (!p) return null;
    const out = {}; if (Array.isArray(p)) p.forEach(k => { out[k] = true; }); else POOL_KEYS.forEach(k => { out[k] = !!p[k]; });
    return POOL_KEYS.some(k => out[k]) ? out : null;
  }
  // Can a pool entry serve this setup box? (professions, main attribute, locks, PvE-only on member 1, pets, weapon handle)
  function poolEntryFits(e, x, i, settings, focus) {
    if (e.pve && i !== 0 && !x.allowPveOnly) return false;
    if ((e.bar || []).some(isGenExcluded)) return false; // [req 8] no maintained enchantments (except UA) / Blessed Signet
    if (netRegenPips({ primary: e.primary }, e.bar || []) < 0) return false; // v31 upkeep
    if (x.primary && x.primary !== RANDOM && e.primary !== x.primary) return false;
    if (x.secondary && x.secondary !== RANDOM && e.secondary !== (x.secondary || 'None')) return false;
    const locks = parseLockItems(x.locked || []);
    for (const l of locks) if (!e.bar.some(sk => sk.n === l.n)) return false; // a pool bar that misses a lock is skipped
    if (x.preferred) {
      const F = FOCUS[focus] || FOCUS.strict;
      const lockSkills = locks.map(l => e.bar.find(sk => sk.n === l.n)).filter(Boolean);
      const lockedElite = lockSkills.some(s => s.e);
      const offLocks = lockSkills.filter(s => s.realAttr !== x.preferred).length;
      if (F.elite && !lockedElite) { if (!e.elite || e.elite.realAttr !== x.preferred) return false; }
      const need = Math.min(F.min || 0, Math.max(0, 8 - offLocks));
      if (need && e.bar.filter(sk => sk.realAttr === x.preferred).length < need) return false;
    }
    if (!settings.pets && e.bar.some(sk => sk.pet)) return false;
    // v30: a slot with a preset identity (must-elite / must-skills) is generated, and a slot with a stamped role
    // only takes a pool bar of that role (Healer / Protector pool bars only for a Mo/x slot).
    if (x.mustElite || (x.mustSkills && x.mustSkills.length)) return false;
    const want = x.requestedRole && x.requestedRole !== 'any' ? x.requestedRole : (x.identityRole || null);
    const norm = r => (r === 'utility' ? 'support' : r);
    if (want && norm(e.role) !== norm(want)) return false;
    if (x.physKind && physKindOf({ primary: e.primary, secondary: e.secondary, bar: e.bar || [] }) !== x.physKind) return false; // v31
    if ((e.role === 'healer' || e.role === 'protector') && e.primary !== 'Monk') return false;
    if (settings.secMod === false && e.secondary !== 'None' && e.bar.some(sk => sk.realAttr === PRIMARY[e.secondary])) return false;
    const shell = { primary: e.primary, secondary: e.secondary, role: e.role };
    if (wantsStance(shell) && !(e.bar || []).some(isStanceSkill)) return false;
    return true;
  }
  // Pick pool bars from the sources in settings.pools (the app always passes all three). Returns { spec, warnings }:
  // spec entries for pool members get concrete professions plus _poolEntry. Random-only parties are untouched.
  function choosePoolBars(spec, settings, R, prev, rerollOnly) {
    const party = normPools(settings.pools) || { random: true };
    const allowed = spec.map(x => normPools(x.pools) || party);
    const warnings = [];
    if (allowed.every(a => a.random && !a.premade && !a.pvx)) return { spec, warnings };
    const focus = FOCUS[settings.focus] ? settings.focus : 'strict';
    const out = spec.map(x => Object.assign({}, x));
    const prevM = prev && prev.members ? prev.members : [];
    const kept = out.map((x, i) => (x.buildLocked && prevM[i]) || (rerollOnly != null && i !== rerollOnly && prevM[i]) ? prevM[i] : null);
    const usedIds = new Set(kept.filter(m => m && m._poolId).map(m => m._poolId));
    let hr = kept.reduce((a, m) => a + (m ? (m.bar || []).filter(isHardRes).length : 0), 0);
    let healers = kept.filter(m => m && m.role === 'healer').length;
    const roleN = {}; kept.forEach(m => { if (m) roleN[m.role] = (roleN[m.role] || 0) + 1; });
    const order = out.map((_, i) => i).filter(i => !kept[i] && (rerollOnly == null || i === rerollOnly));
    const needHr = hardResTarget(settings, spec.length);
    order.forEach((i, idx) => {
      const x = out[i], a = allowed[i];
      const src = POOL_KEYS.filter(k => a[k]);
      if (src.length === 1 && src[0] === 'random') { out[i]._poolSrc = 'random'; return; }
      const first = src[Math.floor(R() * src.length) % src.length];
      const tryOrder = [first].concat(src.filter(k => k !== first && k !== 'random')).concat(first !== 'random' && a.random ? ['random'] : []);
      let picked = null, missing = [];
      for (const k of tryOrder) {
        if (k === 'random') { picked = 'random'; break; }
        if (!POOLS) { missing.push(POOL_LABEL[k] + ' (not loaded)'); continue; }
        const avoid = rerollOnly === i && prevM[i] && prevM[i]._poolId;
        const cands = poolEntries(k).filter(e => !usedIds.has(e.id) && e.id !== avoid && poolEntryFits(e, x, i, settings, focus));
        if (!cands.length) { missing.push(POOL_LABEL[k]); continue; }
        // party rules (2 hard res, a healer): prefer bars that already carry a hard res. When the remaining
        // members that can still supply one are no more than what is missing, only covering bars are considered.
        const hrNeed = Math.max(0, needHr - hr), healNeed = healers ? 0 : 1;
        const later = order.slice(idx); // current + still to pick
        const canSupplyHr = j => {
          const aj = allowed[j], xj = out[j];
          if (aj.random) return true;
          return ['premade', 'pvx'].some(kk => aj[kk] && POOLS && poolEntries(kk).some(en => !usedIds.has(en.id) && en.hr && poolEntryFits(en, xj, j, settings, focus)));
        };
        const supplyLeft = later.filter(canSupplyHr).length;
        const covers = e => (hrNeed && e.hr) || (healNeed && e.role === 'healer');
        let pickFrom = cands;
        if (hrNeed && supplyLeft <= hrNeed) { const c = cands.filter(e => e.hr); if (c.length) pickFrom = c; }
        else if ((hrNeed || healNeed) && later.length <= hrNeed + healNeed) { const c = cands.filter(covers); if (c.length) pickFrom = c; }
        else if (hrNeed) { const c = pickFrom.filter(e => e.hr); if (c.length) pickFrom = c; } // prefer a hard-res bar whenever the party is still short
        const scored = pickFrom.map(e => ({ s: e, v: e.q + (hrNeed && e.hr ? 30 + 10 * Math.min(e.hr, hrNeed) : 0) + (healNeed && e.role === 'healer' ? 30 : 0) - (roleN[e.role] || 0) * 6 })).sort((p, q) => q.v - p.v);
        picked = softPick(scored, 8, R); break;
      }
      if (!picked || picked === 'random') {
        out[i]._poolSrc = 'random';
        if (!a.random || first !== 'random') {
          if (!a.random) warnings.push('Pool: ' + memberLabel(i) + ': no ' + missing.join(' or ') + ' build matches ' + (x.primary || RANDOM) + '/' + (x.secondary || 'None') + (x.preferred ? ', main attribute ' + x.preferred : '') + ((x.locked || []).length ? ' and its locked skills' : '') + '; made a Random build instead.');
        }
        return;
      }
      out[i] = Object.assign(out[i], { primary: picked.primary, secondary: picked.secondary, _poolEntry: picked, _poolSrc: picked.pool });
      usedIds.add(picked.id); hr += picked.hr; if (picked.role === 'healer') healers++; roleN[picked.role] = (roleN[picked.role] || 0) + 1;
    });
    // If the first pass is still short of hard res, swap a no-res pool pick for an unused bar that already has one.
    if (hr < needHr) {
      for (const i of order) {
        if (hr >= needHr) break;
        const cur = out[i]._poolEntry; if (!cur || cur.hr) continue;
        const orig = spec[i], a = allowed[i], avoid = rerollOnly === i && prevM[i] && prevM[i]._poolId;
        const alt = [];
        for (const k of ['premade', 'pvx']) {
          if (!a[k] || !POOLS) continue;
          alt.push(...poolEntries(k).filter(e => !usedIds.has(e.id) && e.id !== avoid && e.hr && poolEntryFits(e, orig, i, settings, focus)));
        }
        if (!alt.length) continue;
        const pick = alt.slice().sort((x, y) => y.q - x.q)[0];
        usedIds.delete(cur.id); usedIds.add(pick.id);
        hr += pick.hr - (cur.hr || 0);
        if (cur.role === 'healer') healers--;
        if (pick.role === 'healer') healers++;
        roleN[cur.role] = (roleN[cur.role] || 1) - 1;
        roleN[pick.role] = (roleN[pick.role] || 0) + 1;
        out[i] = Object.assign({}, orig, { primary: pick.primary, secondary: pick.secondary, _poolEntry: pick, _poolSrc: pick.pool });
      }
    }
    return { spec: out, warnings };
  }
  function poolMemberFrom(e, x, i, settings, focus) {
    const m = poolShell(e.primary, e.secondary, e.bar.slice(), i === 0, settings);
    m.leader = i === 0; m.allowPveOnly = i > 0 && !!x.allowPveOnly; m.role = e.role; m.focus = focus;
    if (x.preferred) { m.preferredMainAttr = x.preferred; m._userPref = true; }
    m.pets = !!settings.pets && e.bar.some(needsPet);
    if (x.physKind) m.physKind = x.physKind;
    m._pool = e.pool; m._poolId = e.id; m._poolAttrs = e.attrs ? e.attrs.map(a => a.slice()) : null;
    const v = validateLocks(Object.assign({}, m, { lockedNames: (x.locked || []).filter(Boolean) }), 'L');
    m._locks = e.bar.slice(); m._lockSlots = v.slots || [];
    m.lockedNames = (x.locked || []).filter(Boolean);
    m.buildLocked = true; m._poolHold = true; // pool bars are kept as they are through the party passes
    m._pinSlot = i === 0 || !!x._pinSlot; // v30: a pool bar on a hand-picked slot stays in that slot
    return m;
  }

  // ---------- elite Customize (Aaron, t220u, v420.69-14) ----------
  // Every elite this member could bring: its primary and secondary professions, grouped by attribute (attribute order as
  // in the game, then "No attribute"). Same pool rules as generation: PvE-only only on party member 1 or a hero with
  // Allow PvE-Only Skills on, never a banned skill, a secondary's primary attribute only with the weapon mod, pet
  // skills only with pets on.
  function eliteOptions(m, index) {
    if (!DB) throw new Error('call init(skills) first');
    const isPlayer = (index | 0) === 0;
    const mm = Object.assign({}, m, { leader: isPlayer, allowPveOnly: isPlayer || !!m.allowPveOnly });
    const pveFull = (m.bar || []).filter(s => !s.e && s.v).length >= MAX_PVE; // the rest of the bar already holds MAX_PVE PvE-only skills
    const legal = new Set(pool(mm, true).filter(s => s.e && !(s.v && pveFull)).map(s => s.n));
    const cur = (m.bar || []).find(s => s.e);
    const profs = [m.primary].concat(m.secondary && m.secondary !== 'None' ? [m.secondary] : []);
    const groups = [];
    for (const p of profs) {
      const seen = new Set();
      const list = DB.all.filter(s => s.e && s.p === p && legal.has(s.n) && !seen.has(s.n) && seen.add(s.n));
      const attrs = (C.PROF_ATTRS[p] || []).concat([null]);
      for (const a of attrs) {
        const skills = list.filter(s => (s.realAttr || null) === a).sort((x, y) => x.n.localeCompare(y.n));
        if (!skills.length) continue;
        groups.push({ profession: p, attr: a, label: a || 'No attribute', skills: skills.map(s => ({ name: s.n, attr: a, current: !!(cur && cur.n === s.n), pve: !!s.v, skill: s })) });
      }
    }
    return groups;
  }
  // Notes after the elite changed. The main attribute is a preference only, so there is no required count to warn about.
  function mainAttrNotes(m, preferred, focus) {
    return [];
  }
  // Replace member i's elite with the named elite (same bar slot), re-solve the attribute points, re-encode the template
  // and re-check the whole party. Other skills are never changed. opts.preferred is the setup box's main attribute.
  // Returns { result, slot, notes } where result has the same shape as hydrateParty's.
  function replaceElite(party, i, name, settings, opts) {
    settings = settings || {}; opts = opts || {};
    const members = party.members, m = members[i];
    if (!m) throw new Error('no party member ' + (i + 1));
    const idx = m.bar.findIndex(s => s.e);
    if (idx < 0) throw new Error(memberLabel(i) + ' has no elite on the bar');
    const opt = eliteOptions(m, i).flatMap(g => g.skills).find(x => x.name === name);
    if (!opt) throw new Error(name + ' is not an elite ' + memberLabel(i) + ' can bring');
    const s = opt.skill;
    const bar = m.bar.slice(); bar[idx] = s;
    const pref = opts.preferred || (s.realAttr || null);
    const tmp = Object.assign({}, m, { bar, preferredMainAttr: pref, focus: settings.focus || m.focus || 'strict' });
    delete tmp._weaponLine;
    const attrs = solveAttributes(tmp, bar);
    const codeSkills = bar.map((x, k) => (k === idx || !(m.codeSkills && m.codeSkills[k]) ? { id: x.k && party.allegiance === 'K' ? x.k : x.g, name: x.n, profession: x.p, elite: x.e, pve: x.v } : m.codeSkills[k]));
    const code = C.encodeBar(m.primary, m.secondary, attrs, codeSkills, i === 0 || !!m.allowPveOnly);
    const snaps = members.map(x => snapshotMember(x));
    snaps[i] = Object.assign({}, snaps[i], { code, purpose: null, score: null, issues: [], preferred: opts.preferred || null });
    // the label follows the bar when the new elite takes it below its role's floor (Aaron t240u: Customize is a user lock)
    if (m.role && !roleFloorOK(bar, m.role)) snaps[i].role = barRole(bar);
    const res = hydrateParty({ members: snaps, allegiance: party.allegiance, warnings: party.warnings, minimums: party.minimums, teamScore: party.teamScore, settings }, settings);
    const notes = mainAttrNotes(res.members[i], opts.preferred || '', settings.focus || 'strict');
    if (notes.length) res.warnings = res.warnings.filter(w => !/^Main attribute \(/.test(w)).concat(['Main attribute (' + memberLabel(i) + '): ' + notes.join(' ')]);
    return { result: res, slot: idx, notes };
  }


  // ---------- non-elite Customize (Aaron, t293u, v420.69-24) ----------
  // Valid non-elite replacements for bar slot `slot`: primary and secondary professions (plus Common),
  // grouped by attribute in game order, then "No attribute". Same pool rules as generation: PvE-only only
  // on party member 1 or a hero with Allow PvE-Only Skills on, never a banned skill (Resurrection Signet),
  // no skill already on the bar, a secondary's primary attribute only with the weapon mod, pet skills only
  // with pets on. The current skill is included and marked current.
  function skillOptions(m, index, slot) {
    if (!DB) throw new Error('call init(skills) first');
    const isPlayer = (index | 0) === 0;
    const mm = Object.assign({}, m, { leader: isPlayer, allowPveOnly: isPlayer || !!m.allowPveOnly });
    const bar = m.bar || [];
    const cur = bar[slot];
    if (!cur || cur.e) return [];
    const pveFull = bar.filter((s, j) => j !== slot && s.v).length >= MAX_PVE;
    const onBar = new Set(bar.map((s, j) => (j === slot ? null : s && s.n)).filter(Boolean));
    const legal = new Set(pool(mm, true).filter(s => !s.e && !onBar.has(s.n) && !(s.v && pveFull)).map(s => s.n));
    legal.add(cur.n);
    const profs = [m.primary].concat(m.secondary && m.secondary !== 'None' ? [m.secondary] : []).concat(['Common']);
    const groups = [];
    for (const p of profs) {
      const seen = new Set();
      const list = DB.all.filter(s => !s.e && s.p === p && legal.has(s.n) && !seen.has(s.n) && seen.add(s.n));
      const attrs = (C.PROF_ATTRS[p] || []).concat([null]);
      for (const a of attrs) {
        const skills = list.filter(s => (s.realAttr || null) === a).sort((x, y) => x.n.localeCompare(y.n));
        if (!skills.length) continue;
        groups.push({ profession: p, attr: a, label: a || 'No attribute', skills: skills.map(s => ({ name: s.n, attr: a, current: !!(cur && cur.n === s.n), pve: !!s.v, skill: s })) });
      }
    }
    return groups;
  }
  // Replace member i's non-elite skill at `slot` with the named non-elite. Other skills stay. Attribute
  // points are re-solved, the template code is re-encoded, and the party is re-checked. Returns the same
  // shape as replaceElite: { result, slot, notes }.
  function replaceSkill(party, i, slot, name, settings, opts) {
    settings = settings || {}; opts = opts || {};
    const members = party.members, m = members[i];
    if (!m) throw new Error('no party member ' + (i + 1));
    const idx = slot | 0;
    if (!m.bar || !m.bar[idx] || m.bar[idx].e) throw new Error(memberLabel(i) + ' has no non-elite skill in that slot');
    const opt = skillOptions(m, i, idx).flatMap(g => g.skills).find(x => x.name === name);
    if (!opt) throw new Error(name + ' is not a skill ' + memberLabel(i) + ' can bring in that slot');
    const s = opt.skill;
    const bar = m.bar.slice(); bar[idx] = s;
    const pref = opts.preferred || m.preferredMainAttr || null;
    const tmp = Object.assign({}, m, { bar, preferredMainAttr: pref, focus: settings.focus || m.focus || 'strict' });
    delete tmp._weaponLine;
    const attrs = solveAttributes(tmp, bar);
    const codeSkills = bar.map((x, k) => (k === idx || !(m.codeSkills && m.codeSkills[k]) ? { id: x.k && party.allegiance === 'K' ? x.k : x.g, name: x.n, profession: x.p, elite: x.e, pve: x.v } : m.codeSkills[k]));
    const code = C.encodeBar(m.primary, m.secondary, attrs, codeSkills, i === 0 || !!m.allowPveOnly);
    const snaps = members.map(x => snapshotMember(x));
    snaps[i] = Object.assign({}, snaps[i], { code, purpose: null, score: null, issues: [], preferred: opts.preferred || m.preferredMainAttr || null });
    if (m.role && !roleFloorOK(bar, m.role)) snaps[i].role = barRole(bar);
    const res = hydrateParty({ members: snaps, allegiance: party.allegiance, warnings: party.warnings, minimums: party.minimums, teamScore: party.teamScore, settings }, settings);
    const notes = mainAttrNotes(res.members[i], opts.preferred || '', settings.focus || 'strict');
    if (notes.length) res.warnings = res.warnings.filter(w => !/^Main attribute \(/.test(w)).concat(['Main attribute (' + memberLabel(i) + '): ' + notes.join(' ')]);
    return { result: res, slot: idx, notes };
  }
  // NB-10 fix 19: after an elite (or other line) change, replace unlocked leftover skills
  // from the old attribute line with skills from the new line. Locked skills stay.
  function retuneLeftoverLine(party, i, oldAttr, newAttr, settings, allegiance) {
    const m = party && party.members && party.members[i];
    if (!m || !oldAttr || !newAttr || oldAttr === newAttr || !(m.bar || []).length) return party;
    const P = (typeof pool === 'function') ? pool(m) : [];
    const cands = P.filter(s => s && !s.e && s.realAttr === newAttr && !(s.v && typeof pveAllowed === 'function' && !pveAllowed(m)));
    let changed = false;
    for (let k = 0; k < m.bar.length; k++) {
      const s = m.bar[k];
      if (!s || s.e || s.realAttr !== oldAttr) continue;
      if (typeof isLocked === 'function' && isLocked(m, s)) continue;
      if (m.mustSkills && m.mustSkills.includes(s.n)) continue;
      const names = new Set(m.bar.map(x => x && x.n));
      const pick = cands.find(x => !names.has(x.n));
      if (pick) { m.bar[k] = pick; changed = true; }
    }
    if (changed && typeof finalize === 'function') {
      try { finalize(m, allegiance || party.allegiance || 'L', settings || {}); } catch (e) { /* keep swaps */ }
    }
    return party;
  }


  // ---------- v420.69.42 scoring: measurable bar features ----------
  // Each feature is bounded and has a plain meaning. The weights (SCORE_W) are fitted offline so that community-vetted
  // bars outrank random and damaged bars (tools: bench/fit.js); nothing here copies a bar.
  let SKILL_PRIOR = null; // Map skill -> 0..1 "how often good bars bring this skill", built in setPools
  function setSkillPrior(map) { SKILL_PRIOR = map || null; }
  function buildSkillPrior(entries) {
    const cnt = new Map(); let n = 0;
    for (const e of entries || []) { n++; for (const k of e.bar || []) cnt.set(k, (cnt.get(k) || 0) + 1); }
    if (!n) return null;
    const out = new Map(); const cap = Math.log1p(12);
    for (const [k, c] of cnt) out.set(k, Math.min(1, Math.log1p(c) / cap));
    return out;
  }
  const TEAM_STATES = new Set(['hexed', 'knocked_down', 'spirit', 'dervish_enchant', 'minion', 'shout_chant', 'weapon_spell_active', 'self_enchanted', 'ally_enchanted', 'holding_item', 'self_conditioned'].concat(COMBO_COND_STATES));
  const FEATURE_KEYS = ['core', 'fit', 'eliteFit', 'elitePrimary', 'eliteMainLine', 'lines2', 'lines4', 'topLine', 'energy', 'energyNeg', 'syn', 'combos', 'dead', 'chain3', 'res1', 'res2', 'noSelfDef', 'stance0', 'stance3', 'filler', 'unmet', 'busyLow', 'busyHigh', 'offRoleAttack', 'adrenOff', 'secShare', 'prior', 'elitePrior', 'priorLow', 'energyMgmt', 'ias', 'aoe', 'longRc', 'titleN', 'maint', 'cleanse', 'selfOnly', 'powAvg', 'elitePow', 'powLow', 'powHigh', 'tsyn', 'tunmet', 'troles', 'ttheme', 'aiPoor', 'tcost'];

  // ---------- v420.69.42 synergy tags ----------
  // States a fight supplies on its own (foes attack, cast, move, clump, die; allies take damage...).
  const TAG_FIGHT = new Set(['foe_attacking', 'foe_casting', 'foe_enchanted', 'foe_moving', 'foe_low_hp', 'foes_clumped', 'self_attacked', 'ally_low_hp', 'ally_dead', 'ally_hexed', 'ally_conditioned', 'corpse', 'deaths', 'self_low_hp', 'self_hexed', 'physical_allies', 'caster_allies']);
  const TAG_FOE_CONDS = ['foe_bleeding', 'foe_burning', 'foe_blind', 'foe_crippled', 'foe_dazed', 'foe_deep_wound', 'foe_diseased', 'foe_poisoned', 'foe_weak', 'foe_cracked'];
  const TAG_TEAM_OK = new Set(['foe_hexed', 'foe_conditioned', 'foe_knocked_down', 'spirit', 'minions'].concat(TAG_FOE_CONDS));
  const TAG_ROLE = { healer: ['heal'], protector: ['prot'], physical: ['melee', 'ranged'], caster: ['nuke'], control: ['control'], support: ['support', 'spirit'], minion: ['minion'] };
  // A skill's explicit gives plus what its type and functions imply (a Dual attack enables dual follow-ups, a knockdown
  // knocks foes down, a hex hexes...). Cached per skill.
  const TAG_FN_GIVES = { knockdown: 'foe_knocked_down', hex: 'foe_hexed', hex_aoe: 'foe_hexed', ench_self: 'self_enchanted', ench_ally: 'ally_enchanted', ench_party: 'ally_enchanted', minion_make: 'minions', pet_core: 'pet', cond_bleeding: 'foe_bleeding', cond_burning: 'foe_burning', cond_blind: 'foe_blind', cond_crippled: 'foe_crippled', cond_dazed: 'foe_dazed', cond_deep_wound: 'foe_deep_wound', cond_disease: 'foe_diseased', cond_poison: 'foe_poisoned', cond_weakness: 'foe_weak', cond_cracked_armor: 'foe_cracked', weapon_spell: 'weapon_spell_on', item_spell: 'holding_item' };
  const CREATURE_SKILLS = new Set(['Explosive Growth', 'Boon of Creation', "Spirit's Gift", 'Signet of Creation', 'Swap']);
  function tagGives(s) {
    if (s._tgGives) return s._tgGives;
    const g = new Set(s.tg ? s.tg.gives : []);
    if (s.tg) for (const x of s.tg.fn) if (TAG_FN_GIVES[x]) g.add(TAG_FN_GIVES[x]);
    const t = s.t || '';
    if (/^Lead attack/i.test(t)) g.add('lead');
    if (/^Off-hand attack/i.test(t)) g.add('offhand');
    if (/^Dual attack/i.test(t)) g.add('dual');
    if (/Shout|Chant/i.test(t)) g.add('shouts');
    if (/Signet/i.test(t)) g.add('self_signets');
    if (/Stance/i.test(t)) g.add('self_stance');
    if (/Enchantment/i.test(t) && s.tg && (s.tg.tgt === 'self' || s.tg.tgt === 'party')) g.add('self_enchanted');
    if (/Hex/i.test(t)) g.add('foe_hexed');
    if (s.spirit) g.add('spirit');
    if (TAG_FOE_CONDS.some(c => g.has(c))) g.add('foe_conditioned');
    return (s._tgGives = g);
  }
  function tagGivesOf(bar, skip) {
    const g = new Set();
    for (const s of bar) { if (s === skip || !s.tg) continue; for (const x of tagGives(s)) g.add(x); }
    return g;
  }
  // Is skill s's need `st` met by the rest of the bar, the team, or the fight itself?
  // E34: "suffering from a hex or condition" (Iron Palm, Necrosis, Signet of Corruption) works with either one, so a
  // condition on the bar meets the hex need too and the other way round (Crippling Anthem sets up Iron Palm).
  const HEX_OR_COND_RE = /\b(hex or (a )?condition|condition or (a )?hex)\b/i;
  const hexOrCond = s => { if (s._hoc === undefined) { try { s._hoc = HEX_OR_COND_RE.test(s.d || ''); } catch (e) { return HEX_OR_COND_RE.test(s.d || ''); } } return s._hoc; };
  function tagNeedMet(st, s, bar, g, ts) {
    if (tagNeedMet1(st, s, bar, g, ts)) return true;
    if ((st === 'foe_hexed' || st === 'foe_conditioned') && hexOrCond(s)) {
      const o = st === 'foe_hexed' ? 'foe_conditioned' : 'foe_hexed';
      return !!((g && g.has(o)) || tagNeedMet1(o, s, bar, g, ts));
    }
    return false;
  }
  function tagNeedMet1(st, s, bar, g, ts) {
    if (TAG_FIGHT.has(st)) return true;
    // E6: foes put conditions on you in any fight (Remedy Signet), though a bar that does it itself still earns synergy.
    if (st === 'self_conditioned') return true;
    if (st === 'self_attacking') return bar.some(x => x !== s && x.isAttack) || s.isAttack;
    // E4: "each time you cast a spell" (Aura of Restoration, Glyph of Lesser Energy, Channeling...) needs 2 more spells
    // on the bar; signets, glyphs and other skills don't count. Deadly Paradox speeds up Assassin skills.
    if (st === 'self_casting') {
      if (s.n === 'Deadly Paradox') return bar.filter(x => x !== s && x.p === 'Assassin' && !x.isAttack).length >= 2;
      return bar.filter(x => x !== s && /spell/i.test(x.t || '')).length >= 2;
    }
    if (g.has(st)) return true;
    // v420.69.42: "create a creature" (Explosive Growth, Boon of Creation, Spirit's Gift) and "summoned creature you
    // control" (Signet of Creation, Swap) are met by minions as well as spirits.
    if (st === 'spirit' && CREATURE_SKILLS.has(s.n) && g.has('minions')) return true;
    if (ts && ts.tg && TAG_TEAM_OK.has(st)) {
      if (ts.tg.get(st)) return true;
      if (st === 'foe_conditioned' && TAG_FOE_CONDS.some(c => ts.tg.get(c))) return true;
    }
    if (st === 'pet') return bar.some(x => x.anchor);
    return false;
  }
  function tagSynergy(bar, ts) {
    let syn = 0, unmet = 0; const miss = [];
    for (const s of bar) {
      if (!s.tg || !s.tg.needs.length) continue;
      const g = tagGivesOf(bar, s);
      for (const st of s.tg.needs) {
        if (TAG_FIGHT.has(st) || st === 'self_attacking') continue;
        // E4: a casting need that the bar can't meet is listed (repair swaps it, rulePenalties charges it) but not
        // counted in the fitted unmet feature, which was trained without it.
        if (st === 'self_casting') { if (!tagNeedMet(st, s, bar, g, ts)) miss.push(s.n); continue; }
        if (g.has(st)) syn++;
        else if (!tagNeedMet(st, s, bar, g, ts)) { unmet++; miss.push(s.n); }
      }
    }
    return { syn, unmet, miss };
  }
  function barFeatures(m, bar, ts, size) {
    const role = (m.role === 'utility') ? 'support' : ((m.role === 'melee' || m.role === 'ranged') ? 'physical' : m.role);
    const f = {};
    const n = Math.max(1, bar.length);
    const el = bar.find(s => s.e);
    const martial = role === 'physical';
    f.core = Math.min(bar.filter(s => roleSkillOK(role, s)).length, 5) / 5;
    f.fit = Math.min(bar.reduce((a, s) => a + fit(s, role), 0), 20) / 20;
    f.eliteFit = el ? fit(el, role) / 4 : 0;
    f.elitePrimary = el && el.p === m.primary ? 1 : 0;
    const lineN = new Map(); for (const s of bar) if (s.realAttr && !gripLine(m, s.realAttr)) lineN.set(s.realAttr, (lineN.get(s.realAttr) || 0) + 1); // a grip-funded line costs no points, so it isn't a spread
    const lineSorted = [...lineN.entries()].sort((a, b) => b[1] - a[1]);
    // E13: the elite is on the main line when its line has 2+ skills, or it is the member's preferred line, or the line
    // with the most points (a lone Stunning Strike on Spear Mastery 12 is still on the main line).
    const elRank = el && el.realAttr && m.attrs && m.attrs.length ? ((m.attrs.find(a => a && a[0] === el.realAttr) || [0, 0])[1] | 0) : 0;
    const elTop = elRank > 0 && elRank >= Math.max(0, ...m.attrs.map(a => (a && a[1]) | 0));
    f.eliteMainLine = el && el.realAttr && lineSorted.length && ((lineSorted[0][1] >= 2 && (lineN.get(el.realAttr) || 0) >= 2) || el.realAttr === m.preferredMainAttr || elTop) ? 1 : 0;
    f.lines2 = lineN.size <= 2 ? 1 : 0;
    f.lines4 = Math.max(0, lineN.size - 3);
    f.topLine = (lineSorted[0] ? lineSorted[0][1] : 0) / n;
    const eb = energyBudget(m, bar, size);
    const er = eb.nEnergySkills ? Math.max(-1.5, Math.min(1, eb.end / Math.max(20, eb.maxEnergy))) : 0.5;
    f.energy = Math.max(0, er); f.energyNeg = Math.max(0, -er);
    let syn = 0; for (const a of bar) for (const b of bar) if (a !== b) for (const st of a.pr) if (!STATE_SKIP.has(st) && b.co.includes(st)) syn++;
    f.syn = Math.min(syn, 6) / 6;
    f.combos = Math.min(barCombos(bar).length, 3) / 3;
    const ci = chainInfo(bar, !!(ts && ts.pr.get('hexed')));
    const wdead = attackNeedDead(m, bar); // v420.69.43 (A11)
    const qdead = needDead(m, bar); // E10, E12, E15
    f.dead = ci.dead.length + (wdead ? wdead.length : 0) + (qdead ? qdead.filter(n => !(wdead && wdead.includes(n)) && !ci.dead.includes(n)).length : 0); f.chain3 = ci.depth >= 3 ? 1 : 0;
    const res = bar.filter(s => s.f.has('resurrection')).length;
    f.res1 = res >= 1 ? 1 : 0; f.res2 = Math.max(0, res - 1);
    f.noSelfDef = (['physical', 'minion'].includes(role) && !bar.some(s => s.f.has('heal_self') || isProt(s))) ? 1 : 0;
    const stN = bar.filter(isStanceSkill).length;
    f.stance0 = (martial && !stN) ? 1 : 0; f.stance3 = stN > 2 ? 1 : 0;
    f.filler = bar.filter(s => ROLES.every(r => fit(s, r) < 1) && !s.f.has('resurrection')).length / n;
    // conditional skills whose condition nothing on the bar (or the team) sets up
    const made = new Set(); for (const s of bar) for (const st of s.pr) made.add(st);
    const anyCond = COMBO_COND_STATES.some(c => made.has(c)) || bar.some(s => s.f.has('condition_apply'));
    let unmet = 0;
    const condOK = anyCond || !!(ts && COMBO_COND_STATES.some(c => ts.pr.get(c))), hexOK = made.has('hexed') || !!(ts && ts.pr.get('hexed'));
    for (const s of bar) for (const st of s.co) {
      if (STATE_SKIP.has(st)) continue;
      // E34: a "hex or condition" skill (Iron Palm, Necrosis) needs one of the two, counted once
      if ((st === 'any_condition' || st === 'hexed') && s.co.includes('any_condition') && s.co.includes('hexed') && hexOrCond(s)) { if (st === 'hexed' && !condOK && !hexOK) unmet++; continue; }
      if (st === 'any_condition') { if (!anyCond && !(ts && COMBO_COND_STATES.some(c => ts.pr.get(c)))) unmet++; continue; }
      if (st === 'self_enchanted') { if (!bar.some(x => x !== s && x.f.has('enchantment') && (x.f.has('self_only') || x.pr.includes('dervish_enchant')))) unmet++; continue; }
      if (!TEAM_STATES.has(st)) continue; // foe_casting, corpse...: the fight supplies these
      if (!made.has(st) && !(ts && ts.pr.get(st))) unmet++;
    }
    f.unmet = Math.min(unmet, 4) / 4;
    // how much of a fight the bar can fill with skill use
    let busy = 0; for (const s of bar) { const rc = Math.max(s.rc || (s.ad ? 6 : 0), s.ac || 0, 2); busy += ((s.ac != null ? s.ac : 0.75) + 0.75) / (rc + (s.ac || 0)); }
    f.busyLow = Math.max(0, 0.7 - busy); f.busyHigh = Math.max(0, Math.min(1.5, busy - 1.6));
    f.offRoleAttack = martial ? 0 : bar.filter(s => s.isAttack).length / n;
    f.adrenOff = martial ? 0 : bar.filter(s => s.ad).length / n;
    f.secShare = bar.filter(s => s.p === m.secondary).length / n;
    if (SKILL_PRIOR) {
      const ps = bar.filter(s => !s.e).map(s => SKILL_PRIOR.get(s) || 0);
      f.prior = ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : 0.3;
      f.priorLow = ps.filter(x => x === 0).length / n;
      f.elitePrior = el ? (SKILL_PRIOR.get(el) || 0) : 0;
    } else { f.prior = 0.3; f.priorLow = 0.3; f.elitePrior = 0.3; }
    f.energyMgmt = (!martial && bar.some(s => s.f.has('energy_self') || s.f.has('energy_battery'))) ? 1 : 0;
    f.ias = martial && bar.some(s => s.f.has('ias')) ? 1 : 0;
    f.aoe = (role === 'physical' || role === 'caster') && bar.some(isAoeDamage) ? 1 : 0;
    f.longRc = bar.filter(s => (s.rc || 0) >= 30 && !s.f.has('resurrection')).length / n;
    f.titleN = Math.min(3, bar.filter(s => s.title || s.v).length) / 3;
    f.maint = Math.min(3, bar.filter(chargesUpkeep).length) / 3;
    f.cleanse = bar.some(s => s.f.has('condition_removal') || s.f.has('hex_removal')) ? 1 : 0;
    f.selfOnly = (['healer', 'protector', 'support'].includes(role)) ? bar.filter(s => s.f.has('self_only') && !s.f.has('energy_self')).length / n : 0;
    // tag features: real strength (not popularity), setup -> payoff synergy, role fit, a shared style
    const pw = bar.filter(s => !s.e).map(s => (s.pow - 1) / 4);
    f.powAvg = pw.length ? pw.reduce((a, b) => a + b, 0) / pw.length : 0.4;
    f.elitePow = el ? (el.pow - 1) / 4 : 0;
    // smooth, so the per-profession calibration counts: a 3.4 skill is partly 'high', a 1.6 skill partly 'weak'
    f.powLow = bar.reduce((a, s) => a + Math.max(0, Math.min(1, 2 - s.pow)), 0) / n;
    f.powHigh = Math.min(3, bar.reduce((a, s) => a + Math.max(0, Math.min(1, s.pow - 3)), 0)) / 3;
    const tsy = tagSynergy(bar, ts);
    f.tsyn = Math.min(tsy.syn, 4) / 4; f.tunmet = Math.min(tsy.unmet, 3) / 3;
    const rk = TAG_ROLE[role] || [];
    f.troles = bar.reduce((a, s) => a + (s.tg ? Math.max(0, ...rk.map(r => s.tg.roles[r] || 0)) : 0), 0) / (3 * n);
    const th = new Map(); for (const s of bar) if (s.tg) for (const t of s.tg.theme) th.set(t, (th.get(t) || 0) + 1);
    f.ttheme = Math.min(4, Math.max(0, ...th.values())) / 4;
    f.aiPoor = (m && !m.leader) ? bar.filter(s => s.tg && s.tg.ai === 'poor').length / n : 0;
    f.tcost = bar.reduce((a, s) => a + (s.tg ? s.tg.cost.filter(c => c !== 'long_recharge' && c !== 'weak_alone').length : 0), 0) / n;
    return f;
  }

  // Fitted weights (bench/fit.js, 5-fold cross-validated on 851 community bars vs random, same-line and damaged bars).
  // Popularity is NOT a feature: a skill's strength comes from its tag rating, so unused-but-strong skills score fairly.
  const SCORE_W = {"core": 1.723, "fit": 1.396, "eliteFit": 0.057, "elitePrimary": 0.435, "eliteMainLine": 1.055, "lines2": 1.631, "lines4": -1.17, "topLine": 1.279, "energy": 0.845, "energyNeg": -0.404, "syn": 0.121, "combos": 0.397, "dead": -0.878, "res1": 0.337, "res2": -0.306, "stance0": -0.377, "unmet": -0.097, "offRoleAttack": -0.581, "adrenOff": -0.323, "secShare": -0.424, "energyMgmt": 0.806, "ias": 0.537, "aoe": 0.235, "powAvg": 1.583, "elitePow": 1.685, "powLow": -0.922, "powHigh": 1.99, "tsyn": 0.779, "tunmet": -1.04, "troles": 1.313, "ttheme": 0.813};
  // How many of 851 community bars bring each skill (by skill id). Used only as a "proven skill" signal.
  const SKILL_PRIOR_COUNTS = {"1":8,"6":13,"8":5,"9":1,"10":1,"15":1,"17":10,"19":4,"22":2,"23":12,"25":68,"26":32,"27":14,"28":6,"29":1,"33":1,"34":10,"36":26,"38":4,"39":36,"40":3,"41":21,"43":14,"44":2,"45":2,"46":4,"47":21,"49":3,"50":21,"52":10,"53":2,"55":3,"57":58,"59":7,"61":7,"63":15,"65":7,"67":37,"68":31,"69":3,"73":3,"74":13,"75":40,"77":8,"78":5,"80":1,"83":1,"84":11,"85":14,"92":4,"93":1,"95":6,"97":3,"98":2,"99":3,"101":18,"103":3,"104":16,"105":1,"108":1,"109":5,"111":9,"114":11,"115":5,"116":11,"118":18,"119":21,"120":8,"121":6,"123":3,"124":1,"127":12,"129":1,"131":1,"134":9,"135":2,"136":1,"137":2,"139":2,"141":1,"143":6,"144":2,"145":2,"147":7,"148":5,"150":23,"152":5,"157":3,"159":8,"163":2,"164":6,"165":10,"166":1,"167":2,"169":4,"170":2,"171":1,"172":2,"174":2,"176":3,"179":6,"180":33,"181":16,"182":1,"184":10,"185":1,"186":5,"187":4,"188":4,"189":10,"191":1,"192":4,"193":2,"194":1,"195":2,"197":1,"198":1,"199":1,"200":16,"201":1,"202":5,"203":2,"205":1,"217":1,"218":7,"219":2,"221":1,"222":9,"223":5,"225":6,"227":1,"228":1,"232":3,"234":3,"241":13,"242":68,"243":28,"244":6,"245":91,"246":2,"247":5,"248":6,"249":2,"250":22,"251":1,"254":8,"255":7,"256":20,"257":8,"260":6,"261":1,"262":19,"263":17,"266":3,"267":13,"268":15,"269":3,"270":8,"271":1,"272":3,"273":10,"274":1,"275":7,"276":1,"277":2,"279":24,"281":4,"282":2,"283":17,"284":19,"286":5,"287":9,"288":28,"289":2,"290":10,"291":4,"292":10,"293":4,"296":2,"297":23,"298":2,"299":50,"301":10,"302":26,"303":5,"305":1,"306":22,"307":6,"308":5,"309":3,"310":3,"312":14,"316":28,"318":1,"320":25,"322":1,"323":14,"324":13,"325":2,"326":23,"330":9,"332":5,"333":2,"334":7,"335":1,"337":8,"338":2,"342":9,"343":32,"344":1,"346":3,"348":1,"349":1,"353":6,"354":2,"355":1,"359":2,"360":2,"361":2,"364":1,"366":14,"371":2,"374":3,"375":2,"377":10,"380":1,"381":29,"384":2,"387":1,"388":1,"390":11,"392":1,"396":2,"398":5,"399":13,"407":12,"411":2,"412":22,"415":16,"424":4,"425":2,"426":2,"427":2,"432":4,"436":37,"437":3,"438":1,"439":2,"440":32,"442":2,"443":20,"444":6,"446":3,"447":10,"448":2,"450":21,"451":1,"453":3,"455":8,"456":12,"457":5,"458":4,"459":2,"460":2,"461":3,"462":1,"463":6,"464":24,"471":1,"472":4,"474":5,"475":8,"477":1,"571":5,"572":18,"769":7,"770":5,"772":1,"773":1,"775":40,"776":1,"779":2,"780":39,"781":2,"782":40,"784":2,"786":6,"787":5,"788":1,"790":4,"791":47,"792":28,"793":3,"794":1,"795":9,"799":1,"805":1,"806":2,"810":9,"811":3,"813":7,"814":2,"815":1,"816":6,"817":8,"820":1,"821":4,"823":2,"825":4,"826":100,"828":7,"830":12,"832":1,"834":15,"835":27,"836":1,"838":2,"842":1,"843":2,"844":8,"845":4,"847":1,"848":13,"851":13,"854":1,"860":15,"864":2,"867":2,"871":7,"876":1,"878":10,"879":1,"881":3,"883":1,"884":2,"885":24,"886":2,"887":12,"892":1,"898":17,"899":1,"900":1,"905":7,"910":12,"911":31,"913":1,"915":52,"916":13,"917":6,"918":9,"920":6,"921":1,"923":5,"925":14,"926":1,"929":10,"930":9,"931":13,"932":1,"934":69,"937":4,"938":1,"941":1,"947":3,"950":9,"951":4,"952":78,"953":5,"954":3,"955":1,"959":3,"961":2,"962":20,"963":11,"964":5,"973":5,"976":1,"977":73,"979":61,"980":18,"981":8,"982":32,"983":3,"987":1,"989":2,"991":5,"992":3,"994":5,"996":1,"1018":14,"1019":1,"1022":1,"1026":7,"1027":1,"1028":3,"1031":100,"1032":28,"1033":3,"1034":1,"1035":8,"1036":1,"1037":34,"1038":5,"1041":33,"1042":10,"1043":29,"1044":1,"1045":1,"1052":14,"1054":9,"1057":6,"1059":1,"1066":5,"1071":3,"1081":3,"1082":7,"1083":1,"1084":16,"1085":25,"1086":5,"1090":3,"1091":2,"1093":3,"1095":4,"1098":1,"1113":2,"1114":40,"1117":16,"1118":8,"1123":2,"1126":1,"1128":4,"1133":13,"1134":5,"1137":3,"1141":1,"1142":1,"1144":1,"1191":5,"1192":1,"1195":6,"1196":1,"1199":2,"1202":8,"1203":15,"1205":9,"1211":2,"1217":8,"1219":32,"1221":2,"1223":2,"1225":7,"1226":3,"1227":17,"1228":42,"1229":8,"1230":40,"1231":5,"1232":45,"1233":1,"1234":51,"1236":8,"1237":23,"1238":7,"1239":42,"1240":31,"1244":2,"1246":31,"1247":16,"1249":29,"1250":2,"1251":28,"1252":3,"1253":36,"1258":2,"1263":6,"1265":2,"1267":1,"1269":1,"1335":21,"1336":34,"1337":7,"1338":10,"1340":12,"1341":13,"1343":1,"1345":1,"1346":8,"1349":6,"1351":14,"1352":1,"1354":1,"1355":2,"1356":2,"1358":16,"1359":1,"1360":5,"1363":10,"1365":49,"1367":2,"1368":3,"1371":2,"1374":1,"1375":14,"1376":18,"1379":8,"1380":1,"1381":3,"1382":2,"1392":22,"1393":4,"1399":75,"1400":6,"1403":2,"1404":17,"1405":2,"1407":2,"1411":3,"1413":2,"1414":7,"1416":2,"1465":5,"1467":1,"1468":11,"1472":4,"1475":5,"1476":3,"1478":21,"1480":14,"1481":7,"1483":8,"1484":2,"1485":26,"1486":11,"1487":20,"1488":2,"1489":5,"1490":13,"1493":1,"1495":4,"1496":7,"1497":14,"1498":20,"1499":7,"1500":25,"1503":10,"1504":2,"1505":7,"1506":1,"1507":13,"1508":2,"1510":30,"1512":1,"1514":4,"1515":6,"1516":28,"1517":8,"1518":1,"1519":8,"1520":1,"1523":12,"1524":5,"1526":3,"1527":1,"1529":1,"1530":3,"1531":4,"1532":3,"1533":7,"1534":19,"1536":4,"1537":2,"1538":1,"1539":3,"1540":3,"1542":13,"1543":6,"1544":5,"1546":6,"1547":4,"1548":2,"1549":1,"1555":3,"1556":1,"1557":3,"1558":16,"1559":3,"1562":1,"1563":1,"1566":1,"1571":1,"1572":2,"1574":16,"1575":6,"1576":5,"1577":1,"1578":5,"1580":6,"1581":3,"1583":1,"1584":1,"1588":1,"1589":44,"1591":17,"1592":16,"1593":4,"1594":3,"1595":63,"1596":30,"1597":7,"1598":14,"1600":3,"1601":3,"1602":1,"1604":1,"1633":14,"1638":3,"1639":5,"1640":1,"1641":3,"1642":1,"1644":2,"1646":4,"1647":2,"1649":6,"1650":1,"1651":28,"1653":5,"1657":36,"1658":4,"1660":2,"1661":8,"1664":1,"1687":4,"1688":1,"1689":2,"1691":12,"1692":4,"1693":12,"1694":7,"1695":3,"1698":11,"1699":9,"1702":6,"1719":3,"1721":2,"1724":1,"1727":4,"1728":1,"1729":1,"1731":8,"1732":11,"1734":2,"1736":1,"1739":2,"1742":3,"1745":10,"1747":2,"1748":4,"1750":2,"1751":1,"1752":3,"1753":10,"1756":2,"1757":5,"1759":31,"1760":1,"1761":1,"1762":13,"1763":15,"1764":4,"1765":8,"1766":1,"1767":4,"1768":2,"1769":3,"1773":3,"1774":17,"1775":2,"1776":2,"1778":2,"1779":3,"1780":22,"1781":11,"1782":1,"1986":2,"1987":9,"1988":3,"1990":1,"1991":3,"1992":13,"1994":1,"1995":7,"1997":4,"2000":1,"2001":1,"2002":7,"2003":19,"2004":31,"2005":6,"2006":14,"2007":2,"2008":2,"2009":1,"2010":27,"2012":13,"2013":18,"2016":3,"2053":3,"2054":2,"2055":5,"2056":41,"2057":18,"2058":24,"2059":4,"2061":12,"2064":1,"2065":1,"2070":14,"2071":6,"2073":1,"2075":10,"2136":17,"2138":1,"2139":32,"2140":3,"2142":10,"2144":1,"2145":7,"2146":15,"2147":8,"2149":3,"2187":13,"2189":10,"2192":2,"2196":5,"2197":21,"2198":2,"2200":5,"2202":1,"2203":5,"2204":9,"2205":14,"2207":5,"2209":4,"2210":3,"2238":1};
  const SCORE_A = 0.22, SCORE_B = 0.722; // linear score -> 1..10: community bars median ~8.3, random legal bars ~2.7
  function loadSkillPrior() {
    const out = new Map(); const cap = Math.log1p(12);
    for (const id in SKILL_PRIOR_COUNTS) { const sk = DB.byId.get(+id); if (sk) out.set(sk, Math.min(1, Math.log1p(SKILL_PRIOR_COUNTS[id]) / cap)); }
    SKILL_PRIOR = out;
  }
  // The team states this bar's score can actually see: its skills' conditional states and tag needs that a
  // teammate can supply, plus 'hexed' (hex-removal chains). Anything else about the team doesn't change the score.
  function tsKey(ts, bar) {
    if (!ts) return 'x';
    let k = (ts.pr && ts.pr.get('hexed')) ? 'h' : '-';
    for (const s of bar || []) {
      if (!s) continue;
      for (const st of s.co) {
        if (st === 'any_condition') { k += COMBO_COND_STATES.some(c => ts.pr.get(c)) ? 'A' : 'a'; continue; }
        if (TEAM_STATES.has(st)) k += ts.pr.get(st) ? '1' : '0';
      }
      if (s.tg) for (const st of s.tg.needs) {
        if (!TAG_TEAM_OK.has(st)) continue;
        k += (ts.tg && (ts.tg.get(st) || (st === 'foe_conditioned' && TAG_FOE_CONDS.some(c => ts.tg.get(c))))) ? 'T' : 't';
      }
    }
    return k;
  }
  // ---------- review checklist penalties (worklist A3, A4, A5, A10) ----------
  // Named score costs for bar review checklist rules the fitted features barely see. rulePenalties returns a list of
  // { key, pts, text, skills }: pts are 1..10 bar points evaluateBarRaw takes off, text is the card note, skills names
  // the skills to blame (repairMember tries to swap those first). Every rule reads the skill text in data.js:
  //   condition (rule 3)   a skill whose tagged condition ("if you are enchanted", "if target foe is bleeding", "if target
  //                        is knocked down", Cracked Armor...) nothing on the bar or team sets up. Stances are not
  //                        enchantments (tagGives only counts enchantment spells).
  //   spiritKill (rule 5)  a skill that destroys your own spirits on a spirit-pack bar (Feast of Souls, Reclaim Essence,
  //                        Rupture Soul, Spirit to Flesh), unless the idea asks for it.
  //   triggers (rules 6, 7) a payoff that fires per spirit attack (Painful Bond), per weapon spell cast (Wielder's Remedy,
  //                        Wielder's Zeal) or per enchantment on you (Mystic Regeneration, Dwayna's Touch...) with too
  //                        few of those on the bar.
  //   weaponAttr (rule 2)  a bar that swings a weapon with less than 9 in a weapon attribute.
  //   mainLine, lines, oneSkill12 (rule 9)  the main (preferred) line below another line, more than 3 lines with points,
  //                        10+ points in a side line that only one non-elite skill uses. A 4th line of leftover points
  //                        costs little (lines): the attribute solver puts them there more than the skills do.
  //   adrenaline, adrenCharge (rules 12, 14, 16)  more than 4 adrenaline skills; adrenaline skills with too few attacks
  //                        to charge them (none at all on a bar that doesn't swing a weapon).
  // Sized so a broken bar like R6 (W/P shouts: no weapon attribute, 5 adrenaline skills, 1 attack) loses about 2 points
  // while sound bars lose nothing.
  const RP_SPIRIT_KILL_RE = /destroy all nearby allies' spirits|all of your spirits die|target (touched )?allied spirit is destroyed/i;
  const RP_SPIRIT_ATK_RE = /spirit'?s attacks?|attacks by (that|this) spirit|struck by its attack|spirits deal .*? with attacks/i;
  const RP_W = { secondary: 0.4, noAttack: 1.0, condition: 0.35, conditionWeak: 0.6, conditionCap: 1.2, spiritKill: 1.0, spiritAtk: 0.3, weaponSpell: 0.35, enchant: 0.25, weaponNone: 0.9, weaponLow: 0.1, mainLine: 0.25, mainLineStep: 0.1, mainLineCap: 0.7, lines: 0.4, oneSkill12: 0.3, adrenaline: 0.45, adrenCharge: 0.4, adrenDead: 0.5, silence: 0.35, against: 0.8 };
  const RP_WEAPON_MIN = 9;
  function rpInfo(s) {
    if (s._rp) return s._rp;
    const d = String(s.d || '');
    const g = tagGives(s);
    const r = {
      spiritKill: RP_SPIRIT_KILL_RE.test(d),
      spiritAtk: (s.spirit || s.n === 'Signet of Spirits') && RP_SPIRIT_ATK_RE.test(d) ? (s.n === 'Signet of Spirits' ? 3 : 1) : 0,
      perSpiritHit: !s.spirit && /hit by a spirit's attack/i.test(d),
      perWeaponSpell: /whenever you cast a weapon spell/i.test(d),
      perEnchant: /for each enchantment( \(maximum of \d+\))? on you/i.test(d),
      weaponSpell: /weapon spell/i.test(s.t || '') || !!(s.tg && s.tg.fn.includes('weapon_spell')),
      selfEnch: g.has('self_enchanted') || (s.f.has('enchantment') && (s.f.has('self_only') || s.pr.includes('dervish_enchant'))),
      ownAttack: !!s.isAttack && s.t !== 'Pet attack',
      weakAlone: !!(s.tg && s.tg.cost.includes('weak_alone')),
    };
    try { s._rp = r; } catch (e) { /* frozen */ }
    return r;
  }
  // Does this bar swing a weapon for damage? A physical bar does, and so does a martial primary that brings attack
  // skills. E1: adrenaline skills alone mark only a Warrior (barSwingKind funds its weapon too); a Paragon, Dervish or
  // Assassin support with adrenaline chants and no attack skills charges them with plain hits and needs no weapon
  // damage, so it pays no weaponAttr cost and the solver puts no points in a weapon nothing on the bar uses (E3).
  function rpWeaponFighter(m, bar) {
    const role = m && m.role;
    if (role === 'physical' || role === 'melee' || role === 'ranged') return true;
    return !!(m && MARTIAL_PROFS.has(m.primary) && bar.some(s => rpInfo(s).ownAttack || (s.ad > 0 && m.primary === 'Warrior')));
  }
  // E2: how well a bar charges adrenaline besides its attack skills, in attack-skill equivalents. A skill that gives
  // its user strikes of adrenaline ("Make Your Time!", "To The Limit!", Rage of the Ntouka; Signet of Aggression and
  // Soldier's Defense under an energy shout or chant) counts 2; a skill that speeds adrenaline gain on hits (Dark Fury,
  // Focused Anger, Weapon of Fury, Onslaught...) counts 1 when the bar hits at all.
  function rpAdrenalineSources(bar, hits) {
    let src = 0, booster = 0;
    const energyShout = bar.some(x => adrFlags(x) & 16);
    for (const s of bar) {
      if (s.isAttack) continue;
      const f = adrFlags(s);
      if (f & 2) continue; // "lose all adrenaline" (Inspirational Speech gives it away)
      if ((f & 4) || ((f & 8) && energyShout)) src += 2;
      else if (hits && !(s.ad > 0) && s.tg && (s.tg.fn.includes('adren_gain_self') || s.tg.fn.includes('adren_gain_party'))) booster++;
    }
    return src + Math.min(booster, 1);
  }
  function rulePenalties(m, bar, ts, attrs, tsy) {
    const out = [];
    bar = (bar || []).filter(Boolean);
    if (!m || !bar.length) return out;
    attrs = attrs || m.attrs || [];
    const add = (key, pts, text, skills) => { if (pts > 0.001) out.push({ key, pts: Math.round(pts * 100) / 100, text, skills: skills || [] }); };
    const inf = bar.map(rpInfo);
    // rule 3: conditional skills with nothing to set them up ("you have a condition" is left out: foes supply it)
    {
      const miss = [];
      const cand = tsy ? new Set(tsy.miss) : null; // tagSynergy already found the skills with an unmet need
      let giv = null; // state -> how many skills on the bar give it, built only when some skill has a need
      for (const s of bar) {
        if (!s.tg || !s.tg.needs.length || (cand && !cand.has(s.n))) continue;
        if (!giv) { giv = new Map(); for (const x of bar) if (x.tg) for (const st of tagGives(x)) giv.set(st, (giv.get(st) || 0) + 1); }
        const own = tagGives(s);
        const g = { has: st => (giv.get(st) || 0) - (own.has(st) ? 1 : 0) > 0 }; // what the rest of the bar gives (tagGivesOf(bar, s))
        for (const st of s.tg.needs) {
          if (TAG_FIGHT.has(st) || st === 'self_attacking' || st === 'self_casting' || g.has(st)) continue; // E15: an unmet casting need is a dead skill (needDead)
          if (!tagNeedMet(st, s, bar, g, ts)) { miss.push(s.n); break; }
        }
      }
      let pts = 0;
      for (const n of miss) { const s = bar.find(x => x.n === n); pts += (s && rpInfo(s).weakAlone) ? RP_W.conditionWeak : RP_W.condition; }
      if (miss.length) add('condition', Math.min(RP_W.conditionCap, pts), 'nothing on the bar sets up ' + miss.slice(0, 3).join(', '), miss);
    }
    // rule 5: spirit killers on a spirit-pack bar
    if (inf.some(x => x.spiritKill)) {
      const spiritN = bar.reduce((a, s, i) => a + (inf[i].spiritAtk >= 3 ? 3 : (s.spirit ? 1 : 0)), 0);
      const needsSpirit = bar.some((s, i) => !inf[i].spiritKill && s.tg && s.tg.needs.includes('spirit'));
      if (spiritN >= 2 || (spiritN >= 1 && needsSpirit)) {
        const must = new Set([].concat(m.mustSkills || [], m.lockedNames || [], m.mustElite ? [m.mustElite] : []));
        const k = bar.filter((s, i) => inf[i].spiritKill && !must.has(s.n)).map(s => s.n);
        if (k.length) add('spiritKill', RP_W.spiritKill * k.length, k.join(', ') + ' destroys your own spirits on a spirit bar', k);
      }
    }
    // rules 6 and 7: payoffs with too few triggers
    if (inf.some(x => x.perSpiritHit || x.perWeaponSpell || x.perEnchant)) {
      const atkSpirits = inf.reduce((a, x) => a + x.spiritAtk, 0) + (ts && ts.tg && ts.tg.get('spirit') ? 1 : 0);
      const wSpells = inf.filter(x => x.weaponSpell).length;
      const selfEnch = inf.filter(x => x.selfEnch).length;
      bar.forEach((s, i) => {
        const x = inf[i];
        if (x.perSpiritHit && atkSpirits < 3) add('triggers', RP_W.spiritAtk * (3 - atkSpirits), s.n + ' needs several attacking spirits (' + atkSpirits + ' on the bar)', [s.n]);
        if (x.perWeaponSpell) { const n = wSpells - (x.weaponSpell ? 1 : 0); if (n < 2) add('triggers', RP_W.weaponSpell * (2 - n), s.n + ' needs several weapon spells (' + n + ' on the bar)', [s.n]); }
        if (x.perEnchant && selfEnch < 3) add('triggers', RP_W.enchant * (3 - selfEnch), s.n + ' scales with enchantments on you (' + selfEnch + ' on the bar)', [s.n]);
      });
    }
    // rule 8 (E11): the primary stays the primary. More than 4 of 8 skills from the secondary is a takeover.
    if (m.secondary && m.secondary !== 'None') {
      const sec = bar.filter(s => s.p === m.secondary);
      if (sec.length > 4) {
        const must = new Set([].concat(m.mustSkills || [], m.lockedNames || [], m.mustElite ? [m.mustElite] : []));
        add('secondary', RP_W.secondary * (sec.length - 4), sec.length + ' of 8 skills are ' + m.secondary + ' skills (the secondary takes over)', sec.filter(s => !s.e && !must.has(s.n)).map(s => s.n));
      }
    }
    // E16: a physical bar needs attack skills
    if ((m.role === 'physical' || m.role === 'melee' || m.role === 'ranged') && !inf.some(x => x.ownAttack) && !bar.some(s => s.n === 'Illusionary Weaponry')) add('noAttack', RP_W.noAttack, 'a physical bar with no attack skills'); // E26: Illusionary Weaponry swings
    // rule 2: weapon fighters fund a weapon
    const fighter = rpWeaponFighter(m, bar);
    const rankOf = a => { const e = attrs.find(x => x && x[0] === a); return e ? (e[1] | 0) : 0; };
    if (fighter && attrs.length) {
      const req = [...new Set(bar.map(s => (rpInfo(s).ownAttack ? attackRequiredAttr(s) : null)).filter(Boolean))];
      // E3: with no attack that names its attribute, only the weapon the solver funds counts (chooseWeapon, the one
      // barUsedAttrs accepts), so points put in another weapon line to dodge this cost don't trip the unused-points
      // rule; a bar with no weapon at all has nothing to fund.
      let cand = req;
      if (!cand.length) { const cls = chooseWeapon(m, bar), wa = cls && ATTR_OF_WEAPON[cls]; cand = wa ? [wa] : []; }
      const best = cand.length ? Math.max(0, ...cand.map(rankOf)) : RP_WEAPON_MIN;
      if (best < RP_WEAPON_MIN) add('weaponAttr', best <= 0 ? RP_W.weaponNone : RP_W.weaponLow * (RP_WEAPON_MIN - best), best <= 0 ? 'swings a weapon with no weapon attribute (needs 9+)' : 'weapon attribute only ' + best + ' (needs 9+)');
    }
    // rule 9: the main line on top, 3 lines max, no 10+ side line for one skill
    if (attrs.length) {
      const pts = attrs.filter(x => x && x[1] > 0);
      const top = Math.max(0, ...pts.map(x => x[1]));
      const pref = m._gaPref ? null : m.preferredMainAttr; // a search-picked line is a knob, not the bar's asked main line
      if (pref && bar.some(s => s.realAttr === pref)) {
        const pr = rankOf(pref);
        if (pr < top) { const lead = pts.find(x => x[1] === top)[0]; add('mainLine', Math.min(RP_W.mainLineCap, RP_W.mainLine + RP_W.mainLineStep * (top - pr)), 'main line ' + pref + ' ' + pr + ' sits below ' + lead + ' ' + top); }
      }
      // 4+ skill lines are already scored (lines4); this catches a 4th line of leftover points (Strength 6 that nothing
      // uses). Up to 3 spare points buy nothing else, so they don't count as a line.
      const skillLines = new Set(bar.map(s => s.realAttr).filter(a => a && !gripLine(m, a))).size;
      const real = pts.filter(x => x[1] >= 4).length;
      const extra = Math.max(0, real - 3) - Math.max(0, skillLines - 3);
      if (extra > 0) add('lines', RP_W.lines * extra, real + ' attribute lines with points (3 max)');
      for (const [a, v] of pts) {
        if (v < 10 || a === pref || a === PRIMARY[m.primary] || WEAPON_ATTR[a]) continue;
        const users = bar.filter(s => s.realAttr === a);
        if (users.length === 1 && !users[0].e) add('oneSkill12', RP_W.oneSkill12 + 0.1 * (v - 10), a + ' ' + v + ' for one skill (' + users[0].n + ')', [users[0].n]);
      }
    }
    // rule 5: no spells under a silence. Vow of Silence ("you cannot cast Spells") and Shroud of Silence ("all of your
    // spells are disabled for 15 seconds") leave room for about 2 spells cast between uses (a Dervish's own enchantments
    // are Enchantment Spells too); more than that sit dead most of the fight.
    {
      const sil = bar.find(s => s.n === 'Vow of Silence' || s.n === 'Shroud of Silence');
      if (sil) {
        const must = new Set([].concat(m.mustSkills || [], m.lockedNames || [], m.mustElite ? [m.mustElite] : []));
        const sp = bar.filter(s => s !== sil && /spell/i.test(s.t || ''));
        const over = sp.length - 2, blame = sp.filter(s => !must.has(s.n)).map(s => s.n);
        if (over > 0) add('silence', RP_W.silence * over, sp.length + ' spells on a ' + sil.n + ' bar, which can\'t cast them while it lasts', blame);
      }
    }
    // rule 5 (E24): skills that undo the bar's own enchantment. A skill that works only while you aren't enchanted
    // (Natural Temper) on a bar that keeps a self-enchantment up, and a skill that eats a Dervish
    // enchantment (Pious Fury, Signet of Pious Light) when the elite Vow is the only one it can eat.
    {
      const keep = bar.filter(s => s.tg && s.tg.tempo === 'maintain' && s.f.has('enchantment') && (s.f.has('self_only') || s.pr.includes('dervish_enchant')));
      const el = bar.find(s => s.e);
      const vow = el && el.pr.includes('dervish_enchant') && el.tg && el.tg.tempo === 'maintain' && !bar.some(s => s !== el && s.pr.includes('dervish_enchant')) ? el : null;
      const must = new Set([].concat(m.mustSkills || [], m.lockedNames || [], m.mustElite ? [m.mustElite] : []));
      const notEnch = [], eats = [];
      for (const s of bar) {
        if (must.has(s.n)) continue;
        // only a self skill you keep up that works solely while unenchanted (Natural Temper); Golden Phoenix Strike's
        // tag pairs not_enchanted with self_enchanted (it misses unless you are enchanted), Brutal Weapon is the ally's
        if (s.co.includes('not_enchanted') && !s.co.includes('self_enchanted') && s.tg && s.tg.tgt === 'self' && s.tg.tempo === 'maintain' && keep.some(x => x !== s)) notEnch.push(s.n);
        else if (vow && s !== vow && s.co.includes('dervish_enchant') && s.tg && s.tg.cost.includes('lose_enchant')) eats.push(s.n);
      }
      if (notEnch.length) add('against', RP_W.against * notEnch.length, notEnch.join(', ') + ' works only while you aren\'t enchanted, but the bar keeps ' + (keep.find(x => !notEnch.includes(x.n)) || keep[0]).n + ' up', notEnch);
      if (eats.length) add('against', RP_W.against * eats.length, eats.join(', ') + ' removes ' + vow.n + ', the only Dervish enchantment on the bar', eats);
    }
    // rules 12, 14, 16: adrenaline
    {
      const adr = bar.filter(s => s.ad > 0);
      if (adr.length > 4) add('adrenaline', RP_W.adrenaline * (adr.length - 4), adr.length + ' adrenaline skills (3 to 4 fire reliably)', adr.filter(s => !s.e).map(s => s.n));
      const atk = inf.filter(x => x.ownAttack).length;
      const adrNon = adr.filter(s => !rpInfo(s).ownAttack);
      // E1, E2: a martial primary carries a weapon and hits between skills (one attack's worth of charge with no attack
      // skills), and skills that give adrenaline charge the rest.
      const swings = !!(m && MARTIAL_PROFS.has(m.primary));
      const src = adr.length ? rpAdrenalineSources(bar, swings || atk > 0) : 0;
      if (!fighter && !swings) {
        // a caster doesn't swing a weapon, so only an energy attack skill or an adrenaline skill source builds it (an adrenaline attack can't charge itself)
        if (adr.length && !src && !bar.some((s, i) => inf[i].ownAttack && !(s.ad > 0))) add('adrenCharge', Math.min(1.5, RP_W.adrenDead * adr.length), 'adrenaline skills with no attacks to charge them (' + adr.map(s => s.n).slice(0, 3).join(', ') + ')', adr.filter(s => !s.e).map(s => s.n));
      } else {
        const short = Math.ceil(adrNon.length / 2) - Math.max(atk, swings ? 1 : 0) - src;
        if (short > 0) add('adrenCharge', RP_W.adrenCharge * Math.min(3, short), adr.length + ' adrenaline skills with only ' + atk + ' attack' + (atk === 1 ? '' : 's') + ' to charge them', adrNon.filter(s => !s.e).map(s => s.n));
      }
    }
    return out;
  }
  // For repairMember: the skills the checklist penalties blame (a spirit killer, a dead or surplus adrenaline skill, a
  // lone skill holding a 10+ side line), and what kind of skill would feed a payoff that is short of triggers.
  function rpRepairHints(m, bar, ts) {
    const blame = new Set(); let want = null;
    bar = (bar || []).filter(Boolean);
    if (!m || !bar.length) return { blame, want };
    const attrs = (m.attrs && m.attrs.length) ? m.attrs : solveAttributes(m, bar);
    for (const p of rulePenalties(m, bar, ts, attrs)) if (p.key === 'spiritKill' || p.key === 'adrenaline' || p.key === 'adrenCharge' || p.key === 'oneSkill12' || p.key === 'silence' || p.key === 'secondary' || p.key === 'against') p.skills.forEach(n => blame.add(n));
    const inf = bar.map(rpInfo), preds = [];
    if (inf.some(x => x.perSpiritHit) && inf.reduce((a, x) => a + x.spiritAtk, 0) < 3) preds.push(s => rpInfo(s).spiritAtk > 0);
    if (inf.some(x => x.perWeaponSpell) && inf.filter(x => x.weaponSpell).length < 2) preds.push(s => rpInfo(s).weaponSpell);
    if (inf.some(x => x.perEnchant) && inf.filter(x => x.selfEnch).length < 3) preds.push(s => rpInfo(s).selfEnch);
    if (preds.length) want = s => preds.some(f => f(s));
    return { blame, want };
  }
  function evaluateBar(m, bar, ts, size) {
    if (LEGACY_SCORING) return evaluateBarLegacy(m, bar, ts, size);
    if (!EVAL_MEMO || (m && m.attrs && m.attrs.length)) return evaluateBarRaw(m, bar, ts, size);
    const key = memberKey(m) + '#' + barKey(bar) + '#' + tsKey(ts, bar) + '#' + size;
    let r = EVAL_MEMO.get(key);
    if (!r) { r = evaluateBarRaw(m, bar, ts, size); if (EVAL_MEMO.size > 30000) EVAL_MEMO.clear(); EVAL_MEMO.set(key, r); }
    return { score: r.score, issues: r.issues.slice(), unset: r.unset, penalties: r.penalties };
  }
  function evaluateBarRaw(m, bar, ts, size) {
    const issues = [];
    bar = (bar || []).filter(Boolean);
    const role = (m && m.role === 'utility') ? 'support' : (m && m.role);
    if (m && m.role === 'utility') m = Object.assign({}, m, { role });
    ts = ts || { pr: new Map(), co: new Map(), res: 0, spirits: 0 };
    const ms = (m && m.attrs && m.attrs.length) ? m : Object.assign({}, m, { attrs: solveAttributes(m, bar), bar });
    const f = barFeatures(ms, bar, ts, size);
    let lin = 0; for (const k in SCORE_W) lin += SCORE_W[k] * (f[k] || 0);
    let s10 = SCORE_A + SCORE_B * lin;
    // hard rules on top of the fitted score
    const el = bar.find(s => s.e);
    if (!el) { s10 -= 4; issues.push('no elite'); }
    const uf = bar.filter(s => isUnfundedProfessionSkill(ms, s)).length;
    if (uf) { s10 -= 2 * uf; issues.push(uf + ' 0-point profession skill' + (uf === 1 ? '' : 's')); }
    const core = bar.filter(s => roleSkillOK(role, s)).length;
    if (core < 3) { s10 -= 0.5 * (3 - core); issues.push('only ' + core + ' skills serve the role'); }
    const lines = new Set(bar.map(s => s.realAttr).filter(a => a && !gripLine(m, a))).size;
    if (lines > 3) issues.push(lines + ' attribute lines');
    const er = energyRating(ms, bar, size);
    const batterySupport = role === 'support' && bar.some(s => s.f.has('energy_battery'));
    if (er.rating === 'burst' && !batterySupport) issues.push('energy-heavy');
    const ci = chainInfo(bar, !!ts.pr.get('hexed'));
    if (ci.depth >= 3) { s10 -= (m && m.leader) ? 1.5 : 8; issues.push('strict chain of ' + ci.depth); }
    if (ci.dead.length) { s10 -= 1.0 * ci.dead.length; issues.push('dead: ' + ci.dead.join(', ')); }
    const wd = attackNeedDead(ms, bar); if (wd) { s10 -= 1.0 * wd.length; issues.push('dead (no attacks of its kind): ' + wd.join(', ')); } // v420.69.43 (A11)
    // E23: the other dead skills (no shield or sword to use, an attunement or casting skill with too few spells, ashes on
    // an attack bar) cost the same as the two kinds above, and say why (Aura of Restoration with no spells cost ~0.6).
    { const qd = (needDead(ms, bar) || []).filter(n => !ci.dead.includes(n) && !(wd && wd.includes(n))); if (qd.length) { s10 -= 1.0 * qd.length; issues.push('dead (nothing on the bar makes it work): ' + qd.join(', ')); } }
    { const up = upkeepIssue(m, bar); if (up) { s10 -= up.level === 'error' ? 5 : 1.2; issues.push(up.text); } }
    if (m && (m.role === 'healer' || m.role === 'protector' || m._forceUA) && (m.primary === 'Monk' || m.secondary === 'Monk') && bar.some(s => s.n === 'Unyielding Aura')) s10 += 0.35;
    const res = bar.filter(s => s.f.has('resurrection')).length; if (res > 1) { s10 -= 0.5 * (res - 1); issues.push('redundant res'); }
    if (f.unmet > 0) issues.push(Math.round(f.unmet * 4) + ' conditional skill' + (f.unmet > 0.25 ? 's' : '') + ' with no setup on the bar or team');
    if (el && !f.eliteMainLine && el.realAttr) issues.push('the elite sits outside the bar\'s main attribute line');
    if (bar.length < 8) { s10 -= (8 - bar.length) * 0.8; issues.push('empty slots'); }
    if (m.pets && bar.some(needsPet) && !bar.some(s => s.anchor)) { s10 -= 2; issues.push('pet skills without Charm Animal or Comfort Animal'); }
    const stanceN = bar.filter(isStanceSkill).length;
    if (f.stance0 && suitableStances(m, bar, pool(m)).length) issues.push('no stance');
    if (stanceN > 2) { s10 -= 0.7; issues.push(stanceN + ' stances (stances overwrite each other)'); }
    let unset = Math.round(f.unmet * 4);
    // review checklist rules (rulePenalties): each one costs its named points and shows its note
    const tsy = tagSynergy(bar, ts);
    const penalties = rulePenalties(ms, bar, ts, ms.attrs, tsy);
    for (const p of penalties) s10 -= p.pts;
    { if (tsy.miss.length) { unset += new Set(tsy.miss).size; if (!penalties.some(p => p.key === 'condition')) issues.push('nothing here sets up ' + [...new Set(tsy.miss)].slice(0, 2).join(' or ')); } }
    for (const p of penalties) issues.push(p.text);
    { const weak = bar.filter(s => s.pow < 1.5).length; if (weak >= 2) issues.push(weak + ' weak skills'); }
    // back onto the raw scale the rest of the engine uses (mapBarScore / mapBarScoreLinear turn it into 1..10)
    const raw = GA.rawScoreLo + (s10 - 1) / 9 * (GA.rawScoreHi - GA.rawScoreLo);
    return { score: Math.round(raw * 10) / 10, issues, unset, penalties };
  }
  let LEGACY_SCORING = false;
  function setLegacyScoring(v) { LEGACY_SCORING = !!v; return LEGACY_SCORING; }

  function setQualityGen(v) { QUALITY_GEN = !!v; return QUALITY_GEN; }
  return { _internal: { buildBar: (...a) => buildBar(...a), addScore: (...a) => addScore(...a), teamState: (...a) => teamState(...a), enforcePet: (...a) => enforcePet(...a), enforceStances: (...a) => enforceStances(...a), chooseWeapon: (...a) => chooseWeapon(...a), isMinionMaking, reseatLocks, parseLockItems, cloneFrozen }, FOCUS, INSIGNIA, isSpiritSkill, skillRoles, countRoleSkills, isMinionMaster, isMinionMaking, isMinionUpkeep, slotIsPinned, assignCountNeeds, assignMonkBackline, slotCanBeMonkRole, detectHealerProtectorConflict, detectTeamNeedConflicts, applyReservedRoleTags, qualifiesNeed, qualifiesHealer, qualifiesProtector, TEAM_NEED_DEFS, attachNeedMetTags, isMinionMaster, chooseWeapon, needsPet, roleNeeds, prefOK, prefCount, PREF_MIN, SECMOD_EFFECT, PROFS, ABBR, PRIMARY, PRIMARY_EFFECT, ROLES, ROLE_LABEL, HEROES, HERO_LIMIT_DEFAULT, init, generateParty, generatePartyGA, hiddenSeed, validateBar, validateParty, pvCompositions: (...a) => pvCompositions(...a), pvValidComps: (...a) => pvValidComps(...a), PV, mapBarScore, mapBarScoreLinear, teamScoreMax, teamScoreParts, teamNeedsChip, scoreMember, coverageReward, ATTR_TABLE, GA, TEAM_NEED_PRESETS, CORE_PRESETS, MORE_PRESETS, scaledPresetNeeds, presetIdentities, applyPresetIdentities, forceExactTeamNeeds, alsoRolesOf, alsoRoleSkillOK, alsoRoleCount, isDedicatedControl, enforceExactRoleCounts, coerceLockPlan, evaluateBar, chainInfo, fit, analyzeTeam, effectiveRank, describe, titleRank, checkHeroLimits, rng, pool, isStanceSkill, wantsStance, stanceWhy, skillById, hydrateMember, hydrateParty, snapshotMember, teamPlan, isTrueInterrupt, isSelfSurvival, setUserBans, validateLocks, isLocked, isBuildLocked, findNamedSkill, parseLockItems, reseatLocks, skillDamageTypes, skillDirectDamage, skillEfficiency, barDamageProfile, energyBudget, energyRating, barCombos, partyDamageMix, isDefenseOrUtility, attachQuality, setQualityGen,
    skillTypeOf, skillSubtypeOf, hasEffect, hasMech, pickArchetype, typeDiversityCap: diversityCap, skillTypeFromT, isRes, isHardRes, hardResReachable, ROLE_FLOOR, ROLE_TARGET, roleFloorOK, roleFloorShort, roleFitCount, barRole, isRealAllyHeal, isRealAllyProt, roleSkillOK, roleSkillCount, barUsedAttrs, drawMemberSetup, legalMainAttrs, SPIRIT_SPAM_MIN, isSpiritSpammer, cardRoleOf, HERO_PROF_ORDER, heroSortBucket, orderPartyHeroes, backlineSlots, HERO_ROLE_ORDER, heroRoleBucket, HERO_LINE_ORDER, heroLineBucket, ROLE_PICKER, isGenExcluded, resUaCombined, detectForceUAPlacement, normalizeSpecPairs, clampPartySpec, sanitizeSpecPrefs, isEnergySkill, isUnfundedProfessionSkill, attrCoveredByHandle, investedRank, qualifiesSpirits, effectiveTeamNeeds, presetIdentityQueue, enforceLocksFinal, analyzedRole, finalizeTeam, upkeepPips, basePips, netRegenPips, hasEnergyAnswer, upkeepIssue, displayRole, roleLabelOf, physKindOf, attackKind, normalizePhysRoles, reorderHeroes, applyHeroOrder, remapLabelsAfterOrder, isBanned, BANNED, resolveRandomProfessions, applyDefaultPhysKinds, hardResCount, hardResStatus, hardResTarget, MIN_HARD_RES, mergeTeamNeeds, teamNeedsCoverage, needContributors, teamNeedDefs, teamComboPairs, NEED_SKILL_MAX, isTeamCondRemoval, isTeamHexRemoval, isPartySpeed, isDamageProtection, playGuide, damageMixHave, MAX_PVE, memberLabel, memberShort, memberRole, skillLegalityErrors, attributeLegalityErrors, partyMemberErrors, partyWarnings, importTemplate, eliteOptions, replaceElite, skillOptions, replaceSkill, retuneLeftoverLine, mainAttrNotes,
    POOL_KEYS, POOL_LABEL, normSkillName, matchSkillName, suggestRole, poolShell, repairPoolBar, finishPoolMember, setPools, poolsLoaded, poolEntries, setIdeas, ideasLoaded, ideaSlot, barFeatures, FEATURE_KEYS, barStyle, setupPayoff, setupPayoffs, rulePenalties, usesGrip, tagSynergy, setSkillPrior, buildSkillPrior, evaluateBarLegacy, setLegacyScoring, SCORE_W, normPools, poolEntryFits, choosePoolBars, solveAttributes: (...a) => solveAttributes(...a) };
});
