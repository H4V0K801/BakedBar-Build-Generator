# BakedBar build-idea library: spec for the profession threads

The generator builds bars by search. The library gives it **build ideas** to build around: an elite plus the few
skills that make it work. When a bar is generated, the generator can pick an idea that fits the slot (primary,
secondary, role), put the idea's core on the bar, and fill the rest itself. The goal is bars that are varied,
original and built the way players actually build: around an elite.

There are 10 threads, one per primary profession. Each thread writes **250 ideas for its primary**, using any of
the 9 secondaries. Each thread can use up to 20 agents. After all 10 threads finish, the whole library is merged,
reviewed and tested before it ships in the app.

## 1. Where things go

| What | Path |
|---|---|
| Tools (self-contained copy, includes the app engine and data) | `/mnt/project-files/bakedbar-ideas/tools/` |
| Tools in the repo (same files) | `tools/ideas/` on branch `app-420.69.42` |
| One agent's part file | `/mnt/project-files/bakedbar-ideas/parts/<Profession>-<nn>.json` (nn = agent number, 01-20) |
| The thread's merged file | `/mnt/project-files/bakedbar-ideas/<Profession>.json` |
| The thread's engine test report | `/mnt/project-files/bakedbar-ideas/reports/<Profession>-score.json` |

Profession names are exactly: Warrior, Ranger, Monk, Necromancer, Mesmer, Elementalist, Assassin, Ritualist,
Paragon, Dervish.

Do not push to the repo. The merged files are picked up from `/mnt/project-files/bakedbar-ideas/` and merged into
the app by the generator thread.

`/mnt/project-files` is a shared network folder:
- Always put a trailing slash on folder paths (`/mnt/project-files/bakedbar-ideas/`), and never search the whole of `/mnt/project-files/`.
- Each agent writes only its own part file. Re-read a file about ten seconds after writing it to make sure it landed.
- Run the tools from a local copy, not from the network folder:
  `mkdir -p /tmp/bbideas && cp -r /mnt/project-files/bakedbar-ideas/tools/. /tmp/bbideas/`

## 2. Skill sheets

`tools/skills/<Profession>.txt` (and `Common.txt`) list every skill the generator can use, one per line:
`name | attribute | type | cost | cast/recharge | strength 1-5 | functions | needs set up | sets up | description`.
Elites are marked `[ELITE]`, PvE-only skills `[PvE-only]` (never use those). Maintained enchantments and a few
banned skills are already left out. Copy skill names exactly, including quotes and punctuation
(`"Charge!"`, `"It's Just a Flesh Wound."`).

`node /tmp/bbideas/elites.js <Profession> [groups]` lists the profession's elites with a short description, a
suggested split of them between agents, and every secondary elite that profession can use as a primary.

## 3. File format

One JSON object per file:

```json
{
 "profession": "Warrior",
 "ideas": [
  { "id": "war-13-001", "p": "Warrior", "role": "physical", "name": "Hundred Blades bleed cleave",
    "core": ["Hundred Blades", "Sever Artery", "Gash"], "line": "Swordsmanship",
    "with": ["Monk", "Ranger", "Dervish"], "extra": { "Monk": ["Mending Touch"], "Ranger": ["Troll Unguent"] },
    "fill": ["speed", "heal_self"],
    "why": "Hundred Blades hits every adjacent foe, Sever Artery bleeds the target and Gash turns the bleed into a Deep Wound.",
    "play": "Open with Sever Artery, follow with Gash, then keep Hundred Blades up while in a crowd." }
 ],
 "splash": [
  { "id": "splash-war-01", "kind": "splash", "s": "Warrior", "skills": ["Shield Bash"], "roles": ["physical", "support"],
    "why": "A Strength skill: the grip's fixed +5 makes it usable on any /W without spending points." }
 ]
}
```

`tools/example.json` is a complete small example that passes both checks.

### Idea fields (all required except `extra`)

| Field | Meaning |
|---|---|
| `id` | `<short>-<nn>-<seq>`: short = war, ran, mon, nec, mes, ele, ass, rit, par, der; nn = agent number; seq = 001, 002... Lowercase letters, digits and dashes only. Unique across the library. |
| `p` | The primary profession (the thread's profession). |
| `role` | One of `physical`, `caster`, `control`, `support`, `healer`, `protector`, `minion`. `healer` and `protector` are for Monk primaries only (the app counts only Monk healers and protectors; a Ritualist or Paragon healing bar is `support`). `minion` needs a Necromancer primary, or Necromancer minion skills in the core with `"with": ["Necromancer"]`. |
| `name` | A short name for the idea, up to 40 characters. Shown in the app's play guide. |
| `core` | 2-4 skills: **exactly one elite** plus the 1-3 skills that make it work. The generator puts all of them on the bar and builds the rest. |
| `line` | The main attribute line (gets the most points). An attribute of `p`, or of the secondary when the core uses the secondary's skills. Never a secondary profession's own attribute (see section 6). |
| `with` | The secondaries this idea works with, **best first**, or `["any"]` when the core works with every secondary. If the core uses any skill of another profession (including a secondary elite), `with` must be exactly that one profession, e.g. `["Elementalist"]`. |
| `extra` | Optional. Per secondary in `with`: 1-2 non-elite skills of that secondary that suit this idea, e.g. `{ "Monk": ["Mending Touch"] }`. The generator adds them when it builds the idea with that secondary. |
| `fill` | 1-4 function names the rest of the bar should cover (energy, self heal, snare...). Use names from the `functions` column of the skill sheets (list in section 9). The generator puts a skill for each one on the bar when a legal skill for it fits the bar's lines (no attribute, the grip line, a line the bar already uses, or a third line at most) and costs the bar little, so list only what the idea really needs. Hints are filled in the order listed, so put the most important first: an earlier hint takes the first free slot, and a later one may find none left. A hint already met by a skill on the bar (core and `extra` skills included) adds nothing, so don't list a function the core or extras already cover. |
| `why` | Why the core works together, up to 220 characters. |
| `play` | How to play it in one or two sentences, up to 220 characters. Shown in the app's play guide. |

### Splash package fields

A splash package is 1-2 skills of a profession that are worth bringing when that profession is the **secondary**,
whatever the primary. Each thread writes **5-8 splash packages for its own profession as a secondary**.

| Field | Meaning |
|---|---|
| `id` | `splash-<short>-<nn>`, e.g. `splash-war-01`. |
| `kind` | Always `"splash"`. |
| `s` | The profession (the thread's profession). |
| `skills` | 1-2 non-elite, non-PvE skills of that profession. |
| `roles` | The roles they suit, from the role list. |
| `why` | Why they are worth splashing, up to 220 characters. |

## 4. Rules (validate.js errors)

1. Every skill name exists in the skill sheets. No PvE-only or excluded skills.
2. The core has exactly one elite. A secondary elite is fine (an E/A built around Shadow Form), but then `with` is that one secondary, and the elite can't be in that secondary's own attribute (a primary can't put points there).
3. Core skills are from `p`, Common, or a single other profession (then `with` is that profession).
4. The core spans at most 2 attribute lines. A secondary's own attribute (the grip line) and no-attribute skills don't count.
5. **Originality.** The core shares at most 3 skills with any one community or pre-made bar, and the core plus any one `extra` list shares at most 4. Known combos can be borrowed, but an idea is never a copy of a known bar.
6. **No near-duplicates.** Two ideas of the same primary share at most 2 core skills. Two ideas around the same elite must therefore differ in their other core skills; if two ideas would share 3, merge them and list both secondaries in `with`.
7. `extra` skills belong to the secondary they're listed under, are in `with`, aren't elite, and aren't already in the core. An `extra` attack uses the same weapon as the core's attacks, and as the weapon the core's other skills work through (arrow preparations need a bow): no bow shot on a dagger bar, no spear attack on a bow bar or beside arrow preparations, and no Strength or other melee attack beside bow or spear attacks. An `extra` that works through a weapon (an arrow preparation, "while wielding a sword") follows the same rule (validate.js reports it as an error).
8. Field formats and lengths as in section 3. `fill` uses known function names.

## 5. The engine test (score.js)

For every idea, the real app generator builds a bar around it: the idea's primary and a secondary from `with`, the
role, the core plus that secondary's `extra` as must-have skills, and `line` as the preferred line. It tests the
first secondary in `with` plus one more (two random picks for `["any"]`); `--all` tests every listed secondary.

Each secondary is built **twice, with two seeds** (from the idea's id and the secondary: `id|sec` and `id|sec|2`).
The app draws a new seed on every Generate, so an idea that passes on one seed can still build a weak bar there
(mon-08-001 passed the one-seed test and built 6.3 in a review). `--seeds N` (1 to 4) changes the count; `--seeds 1`
is the old one-seed test.

**Ranger pets:** the app only uses pet skills (pet attacks, skills that act on your animal companion, Charm Animal,
Comfort Animal) with its Ranger pets option on, and then it adds Charm Animal or Comfort Animal to a bar with pet
skills by itself. With pets off the generator skips an idea whose core has pet skills and leaves pet `extra` skills
off. So score.js tests an idea with pets on when its core or that secondary's `extra` has a pet skill, and with pets
off otherwise. A pet idea doesn't need Comfort Animal in its core.

A run **passes** when:
- the professions are kept,
- every core skill is on the bar,
- the app's rule check reports 0 errors,
- the bar scores **7.0 or more** on the first seed (the app's 0-10 score), and **6.5 or more** on the second. 6.5 is
  where the app itself drops an idea bar and builds another, so a second-seed bar between 6.5 and 7 still shows in the app,
- the bar shares no 5 skills with any community or pre-made bar.

A test (one secondary) passes when both its runs pass and at least one of them builds the idea's `role` (the app
offers an idea for its role, so an idea labeled control that always builds a physical bar is mislabeled: change the
label or the fill), and an idea passes when all its tests pass. A failing idea is
fixed or cut. If an idea only fails with one listed secondary, take that secondary out of `with`. The report lists
both scores of each test (`scores`) and every run (`runs`); the summary counts `borderline` ideas, which pass but
had a run under 7.5. In the app, the generator also never shows a bar that shares 5 or
more skills with one of the last 1,000 bars it showed; that is handled by the app, not the library.

## 6. The grip and the secondary's own attribute

Each profession has its own attribute: Warrior Strength, Ranger Expertise, Monk Divine Favor, Necromancer Soul
Reaping, Mesmer Fast Casting, Elementalist Energy Storage, Assassin Critical Strikes, Ritualist Spawning Power,
Paragon Leadership, Dervish Mysticism. Only that profession's primaries can put points in it.

The app's **secondary attribute grip** option (on by default) gives a fixed **+5 in the secondary's own attribute**,
for free. So a W/Mo has Divine Favor 5 without spending a point, and skills in that line work at rank 5:

- A core or `extra` skill in the secondary's own attribute is allowed and is a good use of the grip (e.g. Shield Bash, a Strength skill, on any /W). It doesn't count as one of the core's 2 lines.
- `line` can never be the secondary's own attribute, because no points can go there.
- A secondary elite in the secondary's own attribute is not allowed (it would sit at rank 5 forever).
- When a user turns the grip off, the generator skips ideas that need a grip-line skill. (Ideas with pet skills in the core are skipped the same way when Ranger pets are off; see section 5.)

Splash packages are where grip-line skills shine: a package of 1-2 skills from a profession's own attribute (or
any of its lines) that any primary can bring as that secondary.

## 7. Targets (validate.js warnings on the merged file; the thread loops until they clear)

- **250 ideas** for the primary.
- **Every pairing gets at least 20**: each of the 9 secondaries must be usable (in `with`, or `["any"]`) by at least 20 ideas. Because one idea can list several secondaries, this comes naturally; the warning flags thin pairings.
- **Every primary elite gets at least one passing idea.** A weak elite can have just 1-2 ideas; a strong, flexible one 10-15. More than 20 ideas on one elite is flagged as likely samey.
- **Secondary-elite ideas**: about 25-40 per primary (more for Paragon and Dervish, which have only 15 elites each).
- **Roles that fit the profession.** A Warrior is mostly physical with some support; a Mesmer mostly control and caster. Don't force roles a profession can't do well.
- **5-8 splash packages** for the thread's profession as a secondary.

**The loop.** A warning is a gap in what got written, not a bad bar, so the reviewer fixes it by assigning new ideas:
for each thin pairing or unused elite, an agent writes ideas for exactly that gap, the part passes both checks, the
reviewer merges and re-runs validate.js, and repeats until there are no warnings. The only exception: an elite
that still has no passing idea after 3 honest attempts. List it in the thread's report with what was tried,
instead of shipping a bad idea.

## 8. What makes a good idea

- **Built around the elite.** The elite is the reason the bar exists, and the other core skills make it stronger: setups and payoffs (knockdown into Aftershock, Deep Wound into Gash, hexes into a hex payoff, conditions into a condition payoff, enchantments into enchantment payoffs), energy or adrenaline that actually sustains it, and a role that matches.
- **Works for a hero.** The app builds parties of heroes, so prefer skills that work without precise human timing. Interrupts and spikes are fine; ideas that need perfect manual chains are not.
- **Different from every other idea**, not a reworded copy. If two ideas differ only in the secondary, they are one idea with two entries in `with`.
- **Honest `why` and `play`.** Plain words a player understands, and true to the skill descriptions in the sheets.
- **Original.** Inspired by how people build is fine; copying a known bar is not (rule 5).

## 9. Function names for `fill`

adren_denial, adren_gain_party, adren_gain_self, anti_attack, anti_cast, armor_buff, armor_debuff, armor_pen,
attack_slow, attr_boost, block, cast_speed, cc_immune, cond_bleeding, cond_blind, cond_burning, cond_cracked_armor,
cond_crippled, cond_dazed, cond_deep_wound, cond_disease, cond_poison, cond_remove_ally, cond_remove_party,
cond_remove_self, cond_spread, cond_transfer, cond_weakness, corpse_exploit, crit_boost, degen, dmg_aoe,
dmg_armor_ignore, dmg_bonus_attack, dmg_buff_ally, dmg_buff_self, dmg_field, dmg_reflect, dmg_single,
duration_boost, e_cost_cut, e_denial, e_gain_ally, e_gain_self, e_regen, ench_ally, ench_party, ench_remove_foe,
ench_self, ench_teardown, execute, heal_ot, heal_party, heal_reduction, heal_self, heal_single, hex, hex_aoe,
hex_remove_ally, hex_remove_party, hex_remove_self, ias, interrupt, item_spell, knockdown, life_steal, max_hp,
minion_buff, minion_make, multi_hit, pet_attack, pet_buff, pet_core, preparation, prot_party, prot_self,
prot_single, recharge_cut, res, shadow_step, shutdown_skill, skill_copy, snare, speed, speed_party, spell_immune,
spirit_buff, spirit_def, spirit_dmg, spirit_util, summon, trap, unblockable, weapon_spell

## 10. Suggested split for 20 agents

| Agents | Job | Ideas each |
|---|---|---|
| 01-16 | The primary's own elites, split with `node elites.js <Profession> 16`. Agent nn takes group nn. | about 13 |
| 17-18 | Ideas built around secondary elites that suit this primary (agent 17: Warrior, Ranger, Monk, Necromancer, Mesmer; agent 18: Elementalist, Assassin, Ritualist, Paragon, Dervish; skip your own profession). | about 16 |
| 19 | The 5-8 splash packages for this profession as a secondary, plus about 10 ideas for whatever pairings look thin. | about 10 |
| 20 | Reviewer: merges, runs the checks on the merged file, fixes overlaps between agents, sends every failure back to be rewritten, and runs the gap loop (section 7) until there are no flags. Fills to 250. | as needed |

**Paragon and Dervish** have only 15 elites: use `node elites.js <Profession> 12` for agents 01-12 (about 14 ideas
each), and agents 13-18 for secondary elites (about 12 each, split the 9 secondaries between them).

**Save as you go.** Usage limits can stop a thread mid-run, and work that only lives in an agent's head is lost.
Each agent writes its part file after every 3 ideas (the whole file each time, so it is always valid JSON), and
when an agent restarts it reads its part file first and continues from there. Run only as many agents at once as
the thread can finish before a limit: about 5 at a time, starting the next agents as those finish. Writer agents
that invent ideas run on Fable 5.2 (model `fable`); merging, checks and engine tests stay on Opus. If a usage window
looks like it will run out, stop and tell AMG first. Don't cut writers or change the plan without AMG's say-so.

Give every agent this spec, its skill sheets (its own profession, Common, and the secondaries it uses) and its
elite group. Each agent's part must pass both checks before it hands back:

```
node /tmp/bbideas/validate.js --part /mnt/project-files/bakedbar-ideas/parts/Warrior-07.json
node /tmp/bbideas/score.js /mnt/project-files/bakedbar-ideas/parts/Warrior-07.json
```

Overlap between agents can only be seen on the merged file, so the reviewer runs:

```
node /tmp/bbideas/merge.js Warrior /mnt/project-files/bakedbar-ideas/
node /tmp/bbideas/validate.js /mnt/project-files/bakedbar-ideas/Warrior.json
mkdir -p /mnt/project-files/bakedbar-ideas/reports/
node /tmp/bbideas/score.js --all --out /mnt/project-files/bakedbar-ideas/reports/Warrior-score.json /mnt/project-files/bakedbar-ideas/Warrior.json
```

score.js takes about half a second per run and builds 2 runs per secondary, so `--all` on 250 ideas runs in roughly 10-20 minutes.

## 11. Done means

- `/mnt/project-files/bakedbar-ideas/<Profession>.json` has about 250 ideas and 5-8 splash packages.
- validate.js on the merged file: **0 errors and 0 warnings**, apart from elites listed as impossible after 3 attempts (section 7).
- score.js `--all`: **every idea passes**; the report is in `reports/<Profession>-score.json`.
- The thread reports back with the file path, the counts, and any elite it had to leave out (with what was tried).
