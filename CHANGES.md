# BakedBar 420.69.50: skill locking and the skill info box (Windows feedback)

versionCode 4206950 / versionName 420.69.50, for both the Android app and the Windows app (`BakedBar-Setup-420.69.50.exe`, `BakedBar-420.69.50-Portable.exe`). Everything in 420.69.49 below is included. Web code only: no native code, permissions or Play settings changed.

| Change | Where |
|---|---|
| **Double-click locks on Build Cards.** The whole card was a drag handle that grabbed the mouse on press, so double-clicks and clicks on a card's skills went to the card: double-click never locked there and a click could not keep the info box open. A card drag now starts only after the mouse moves a few pixels. | `www/app.js` (`bindPointerDrag` `mouseSlop`) |
| **Skills that could not be locked now lock.** The lock check applied a build-taste rule to locked skills (a lone utility skill may not open its own attribute line), so about 1 skill in 13 was refused, mostly energy skills: Energy Surge, Power Drain, Blood is Power, Signet of Recall, Signet of Creation, Drain Delusions. Kurzick/Luxon skills were always refused (no allegiance was passed). Right-clicking every skill of two parties now locks 64 of 64 (59 of 64 before). Generate already kept such locks; it no longer warns about them. | `www/engine.js` (`validateLocks`), `www/app.js` (`toggleSkillLock`) |
| **A refused lock says why at the skill.** A short note opens next to the skill (and the skill shakes) as well as in the status line. | `www/app.js` (`lockRefused`), `www/styles.css` |
| **The info box stays open on the way to its buttons.** With a mouse, after the box has been up for a moment the mouse can move onto it (its Customize and Never use buttons work), crossing a neighbouring skill on the way no longer swaps the box, and it closes shortly after the mouse leaves both. A box kept open by a click stays open through mouse moves and the mouse wheel; the wheel over the box scrolls the page and the box follows its skill, closing when the skill scrolls out of sight. The window itself can no longer scroll a pixel in the wide layout (that closed the box). Phones and tablets keep their tap behavior. | `www/app.js` (`wireTipBox`, `followTip`, `scheduleTipHide`), `www/styles.css` |
| **Gesture hints match the device.** The Team page says "Double-click or right-click a skill to lock it" with a mouse and "Double-tap a skill to lock it" on touch, and the skills' screen-reader labels say the same. The guide is updated. | `www/app.js`, `www/index.html` |
| **The larger card view (Expand) shows skill info boxes.** Its skills had no info box. | `www/app.js` (`openCardFocus`) |
| **Every skill on a Build Card can be clicked.** In 2 or 3 columns a card's skill bar could grow wider than the card and slide under the next card, so its last skills (and their Customize buttons) could not be clicked or locked: 5 to 12% of skills depending on window size and Text Size. A bar now always fits its card: a narrow card lays out its 8 skills 4 to a row, a very narrow one shows icons only, and a narrow skill shows a ✎ pencil for Customize. 0 of 8,832 skills and buttons covered over four window sizes and all column choices. | `www/styles.css` |
| **A Customize pick keeps its padlock.** When the swap also replaced leftover skills of the old attribute, the bar was re-sorted and the lock pointed at another slot, so the new skill showed no padlock. Locks now follow their skills. | `www/app.js` (`applyCustomSkill`) |

Tested on this code: a click-through of every page and button, with a mouse at 1900x1000 and Text Size 110% (47 of 47), touch on a phone (37 of 37) and touch on a tablet in the wide layout (39 of 39): locking by double-click, right-click, keyboard and double-tap on the Team page and Build Cards, the info box's Customize and Never use, the wheel with a box open, Re-roll, Lock, Up/Down, Copy, Save, Save All Builds, Favorite Team, member chips, rows opening cards, Customize buttons, Expand, card drag left and right, Copy All Codes, Text Size, 🎲, 🎲▶, slot lock, Never Use search, team styles, Reset, footer, the Skills page (search, filters, Import And Lock), Favorites (Copy, Save, Export, Reopen, Remove) and History (Favorite, Save all, Reopen). With no locks, the same seeds build the same bars, attributes and scores as 420.69.49 (156 of 156 members). A lone locked Energy Surge, Power Drain, Blood is Power, Signet of Recall, Signet of Creation or Drain Delusions stays in its slot with no warning (0 of 6 before). The Windows app itself (Electron, Text Size 110%): double-click and right-click lock 9 of 9 on the Team page and Build Cards, the info box's Customize and Never use 6 of 6 including after the mouse wheel. Smoke test 45 of 45.

# BakedBar 420.69.49: Windows feedback, five new options, team plan

versionCode 4206949 / versionName 420.69.49, for both the Android app and the Windows app (`BakedBar-Setup-420.69.49.exe`, `BakedBar-420.69.49-Portable.exe`). Everything in 420.69.48 below is included. Web code only: no native code, permissions or Play settings changed.

| Change | Where |
|---|---|
| **Skill info boxes stay inside the window.** With Text Size above or below 100% the box was placed off the window (7 of 10 at 130%). It is now measured and kept inside the window at every size, below the skill, or above it when there is no room. | `www/app.js` (`placeTip`) |
| **Customize works on every skill.** Every skill on a Build Card has its own **Customize** button (a ✎ pencil on phone and tablet), not only the elite. The info box's Customize button also works now: on the Team view the box used to switch to another skill while the mouse moved to its button. | `www/app.js` (`customBtnHTML`, tooltip), `www/styles.css` |
| **Dragging build cards left and right works.** Dropping on a card now takes that card's place. Before, a drop on the near half of a side-by-side card put the card back where it was. | `www/app.js` (`bindCardDrag`) |
| **🎲▶ re-rolls only that member.** It rolls new professions for the member and re-rolls just that build; the rest of the party stays. Before any Generate it still builds the whole party. | `www/app.js` |
| **Reset sits next to Generate.** | `www/index.html`, `www/styles.css` |
| **Team Needs: Members and Skills.** Every row that counts members is under **Members** (the core rows plus a Damage and support grid: Physical, Caster Damage, Conditions, **Hexes** (new), Spirits, Minions, Melee Physical, Ranged Physical, Energy, Healing Support, **Self-Sufficient** (new)). Rows that count skills are under **Skills** (Interrupts, Snares, Party Speed, Enchantment Removal, Damage Protection). Tap a name in the grid to see who covers it. **Team Combos** is no longer offered. | `www/app.js`, `www/index.html`, `www/engine.js` (`hexes`, `selfSufficient`) |
| **Picking a team style keeps your slots on Random.** The style no longer writes its professions into the party slots; Generate still builds the style's team. | `www/app.js` (`applyPresetToSlots`) |
| **Square team style buttons** that fill each row. | `www/styles.css` |
| **Interrupt counts are exact.** The Interrupts need and the Team page count only skills that interrupt a foe by themselves. 12 skills that interrupt only after something else happens first no longer count: Rust, Keystone Signet, Anthem of Disruption, Shivers of Dread, Spinal Shivers, Teinai's Wind, Disrupting Throw, Agonizing Chop, Critical Chop, Disrupting Accuracy, Lightbringer's Gaze, Dwarven Battle Stance. Each skill counts once. Bar scoring is unchanged. The other counts (snares, speed, enchantment removal, damage protection, energy, hexes) were checked against every skill's text and needed no change. | `www/engine.js` (`isTrueInterrupt`) |
| **How the team plays.** The Team page has a group summary under the skill bars: game plan, positions, what to put up before the pull, staying alive, energy, shutting foes down, team combos and what to watch for. Every line is read from the party's own bars. | `www/engine.js` (`teamPlan`), `www/app.js` |
| **Never Use list.** A new Setup section: type a few letters, tap a skill, and Generate, Re-roll and Customize leave it out. A skill's info box has a **Never use** button too. Saved; Reset keeps it. | `www/app.js`, `www/engine.js` (`setUserBans`, `repairNeverUse`) |
| **Hard Mode** (Options). Every bar carries its own heal or defense and leans toward energy management. | `www/engine.js` (`_hardMode`) |
| **No repeated elites** (Options). No two members bring the same elite (a locked elite and Force UA's Unyielding Aura excepted). | `www/engine.js` (`repairRepeatedElites`) |
| **Allegiance skills** (Options): Random, Kurzick or Luxon for the allegiance skills' template ids. | `www/engine.js` (`pickAllegiance`) |
| **Hideable footer.** **Hide info** folds the footer into one **Show info** button; remembered. About still shows the disclaimer. | `www/index.html`, `www/about.js` |

Tested on this code: with every new option off, the same seeds build the same bars, attributes and scores as before these changes (196 of 196 members). Options measured over 12 parties each: Never Use with the 30 most used skills banned leaves none on any bar; repeated elites 4 to 0; Hard Mode bars with no survival skill 11 to 1 of 78; Self-Sufficient met 24 of 24; allegiance matches the pick 16 of 16; no rule errors. Screen checks: info boxes inside the window at 70/100/130% (0 outside), Customize opens from every route (5 of 5 swaps on desktop and phone), 36 of 36 card drags move, 🎲▶ changes only that member (4 of 4), style picks leave 0 slots off Random and still meet their needs, the new options 14 of 14 on desktop and phone, footer 6 of 6, smoke test 45 of 45, tip popup 19 of 19.

# BakedBar for Windows 420.69.48

The same 420.69.48 app as a Windows program: `BakedBar-Setup-420.69.48.exe` (installer) and `BakedBar-420.69.48-Portable.exe` (runs without installing). The Android app is unchanged.

| Change | Where |
|---|---|
| **Windows app.** An Electron 45 window around `www/`, served from a private secure origin so everything works as in a browser (Generate's background search, Copy, Favorites, History and settings kept between runs). Dark window with no white flash, BakedBar icon, remembers its size and position, one window at a time. Save opens a Save dialog in Documents\Guild Wars\Templates\Skills when that folder exists. Web links and Give feedback open in the default browser and mail app. Menu (Alt) with Generate (Ctrl+G), zoom, full screen, How to use (F1), About, Privacy Policy and Give feedback. No network calls. | `desktop/main.js`, `desktop/package.json` |
| **Installer.** Per-user, no administrator prompt: welcome page, Start Menu shortcut, optional desktop shortcut, choice of folder, "Open BakedBar now" at the end, and an entry in Settings > Apps. Updating asks you to close BakedBar if it's open; uninstalling asks before deleting your Favorites, History and settings. | `desktop/installer.nsi`, `desktop/build/` |
| **Feedback email names Windows.** The Give feedback email's Device line says the Windows version (it said "not Android"). | `www/tipjar.js` (`deviceLine`) |

Tested on this code: the packaged app (the same app.asar the Windows exe runs) driven on Linux Electron, 22 checks: loads, Generate works through the background search, 8 build cards, Copy puts the template code on the clipboard, Save asks where to save and starts in the Guild Wars templates folder when it exists, email and web links open outside, the app stays on its page, menu, settings kept after a restart, window size remembered, Privacy Policy, no page errors, no Content-Security-Policy errors, no network calls. The exe and installer carry the icon and version 420.69.48.0. They have not been run on Windows itself (no Windows machine where this was built), and they aren't code-signed.

# BakedBar 420.69.48: tip popup at app start

versionCode 4206948 / versionName 420.69.48. Everything in 420.69.47 below is included. Web code only: no native code, permissions or Play settings changed.

| Change | Where |
|---|---|
| **Tip popup at app start.** In the Android app, a popup with the tips opens each time the app starts, drawn after the developer's sketch: BakedBar, "Tips by Google Play.", four tiles (Soda, Soda + Hotdog, Soda + Hotdog + Chips with Google Play's own prices, and Custom), Give feedback, and a **Don't ask again.** box. Closing it (the X, a tap outside, the back button or Escape) with the box ticked stops it for good; closing it without the box ticked asks again next start. Ticking the box alone saves nothing. It only opens once Google Play has sent the prices, so with no connection it waits for the next start instead of showing an empty popup, and it waits for an open dialog to close first. It never shows in a web browser, where Google Play tips don't exist. The Tip Jar & Feedback button and the About page's tips work as before. | `www/tipjar.js`, `www/index.html`, `www/styles.css`, `www/about.js` (back button) |

Tested on this code: the popup with a stand-in for Google Play on a 360 x 740 phone screen (19 checks: opens at start, 4 tiles with prices, a tile asks Google Play for its tip, the thank-you message, feedback email link, X / Escape / tap outside close it, asks again when not ticked, never again once ticked and closed, About tips still work, no popup in a browser or with Google Play offline, no page errors), the About page's tip icons are byte-identical to 420.69.47, smoke test 45 of 45, Team Needs screen and Reset checks.

# BakedBar 420.69.47: builds spend all their attribute points

versionCode 4206947 / versionName 420.69.47. Everything in 420.69.46 below is included. Web code only: no native code, permissions or Play settings changed.

| Change | Where |
|---|---|
| **Builds spend their attribute points.** The attribute solver caps lines to shape a bar (a build idea's own line leads, a line one utility skill uses stops at 8, a weakly scaling line gets a few points, an idea bar skips the primary attribute), and once every line sat at its cap the rest of the 200 points went unspent. About 1 build in 4 left points it could have used: a Discord N/R had Death Magic 12 and Soul Reaping 11 with 26 points left, and some idea bars left 66. The leftover now goes to the bar's best line that can still take a rank, or the primary attribute, within the scoring's own shape rules (the main line stays on top, a one-skill side line stops at 9, a 4th line gets at most 3 spare points). That Discord N/R is now Death Magic 12, Soul Reaping 12. A build can still keep a few points when the next rank anywhere costs more than what is left (12 and 12 uses 194) or would break one of those rules. A locked build is never changed. | `www/engine.js` (`spendRestAttrs`, `topUpAttrs`, `solveAttributesRaw`, `generateParty`) |
| **The bar search is unchanged.** The extra points are added after the bars are picked, so the same seed builds the same 8 skills as 420.69.46; only the attributes (and the template code) gain points. A skill swap or any other re-solve after Generate also spends everything. | `www/engine.js` |

Tested on this code: 960 generated builds (245 had points they could use in 420.69.46; now none, except 11 that keep 5 points because the next rank would break a scoring rule), 390 builds on the same seeds as 420.69.46 (identical bars, 83 gained points, none lost a rank or a point of score, needs met and rule checks unchanged), the build-idea library test (all 2,867 ideas pass, mean scores the same or a little higher), smoke test 45 of 45, Team Needs screen and Reset checks.

# BakedBar 420.69.46: fix the freeze when tapping a style

versionCode 4206946 / versionName 420.69.46. Everything in 420.69.45 below is included. Web code only: no native code, permissions or Play settings changed.

| Change | Where |
|---|---|
| **No freeze when you tap a style.** 420.69.45's wider style seats give some styles a few thousand possible teams, and the style check looked every skill up again for each one. On a phone-speed CPU, tapping Discordway took 24 seconds, Minion Bombers 6 and SoS Spirit Rush 5. Each build's removal skills are now looked up once and every result is remembered, so every style tap takes under 0.2 seconds on the same test. The style numbers and the parties generated are exactly the same as 420.69.45. | `www/engine.js` (`scaledPresetNeeds`, `pvHasFlag`, `pvValidComps`) |

Tested on this code: tap timing for all 19 styles and party sizes at 6x CPU slowdown (worst 0.2 s, was 24 s), scaled style needs identical to 420.69.45 for every style at sizes 1 to 8, the same seeds give identical parties, smoke test 45 of 45, Team Needs screen and Reset checks pass.

# BakedBar 420.69.45: Reset, compact counts and more variety

versionCode 4206945 / versionName 420.69.45. Everything in 420.69.44 below is included. Web code only: no native code, permissions or Play settings changed.

| Change | Where |
|---|---|
| **Reset turns everything off.** Every Team Needs count goes to 0, the style to Custom, Hero-AI-Friendly and Favor AoE off, and all 8 slots back to Random with no locks. In 420.69.44 Reset went to Balanced Hero Team, which asks for 2 Spirits. A new install still opens on Balanced Hero Team. | `www/app.js` (`offNeeds`, `resetGenerationSettings`) |
| **Compact counts.** A row shows what the party has over your count, like 3/3, and keeps inside its border on narrow phones (from the developer's own copy of 420.69.44). A row set to 0 reads "has 2" in grey, so the party's count is never taken for the setting. | `www/app.js`, `www/styles.css` |
| **Different minion masters.** A Minions count used to build the same Necromancer/Ritualist Bone Fiend + Bone Minions + Blood of the Master bar every time. It now draws one of the library's minion builds (any secondary they list), or one of 7 minion master cores (Jagged Bones, Flesh Golem, Vampiric Horror, Verata's Aura, Death Nova...). 8 Generates now give 4 to 8 profession pairs instead of 1. | `www/engine.js` (`assignCountNeeds`, `applyIdeas`, `fillNeedSeatCores`) |
| **Different spirit builds.** A Spirits count used to be Signet of Spirits + Bloodsong + Pain about 9 times in 10. It now draws library spirit builds (Ritualist, Ranger, Mesmer...) or one of 6 spirit cores (Ritual Lord, Wanderlust, Soul Twisting, Restoration spirits...). Signet of Spirits now shows up about 1 time in 3. | `www/engine.js` |
| **Monk secondaries rotate.** The first Healer was always Mo/E and the first Protector Mo/Me. The secondary now starts from a random one each Generate (Ritualist is never a Healer's first pick, since a Mo/Rt can drift onto Restoration). Met rates are unchanged. | `www/engine.js` (`assignMonkBackline`) |
| **Styles vary more.** A style's flexible seats draw from every build of the same kind, not only the two or three named, and a style build runs one of its alternate secondaries about half the time. The builds that define each style are always there. Across the 19 styles, 6 Generates now show 8.5 different elites on average instead of 7.1. The style text says so. | `www/engine.js` (`pvSeats`, `applyPresetIdentities`, `loosenPresetBar`) |

Tested on this code: all 19 styles met every need at party sizes 4, 6 and 8 (114 of 114, average team score 8.41 vs 8.42), every Team Need asked on its own was met as often as before, the Team Needs screen test and the new Reset check passed every check, the smoke test passed 45 of 45, and the Necromancer and Ritualist idea libraries scored exactly as before (lone idea bars are not touched).

# BakedBar 420.69.44: Team Needs fixes and new needs

versionCode 4206944 / versionName 420.69.44. Everything in 420.69.43 below is included. Web code only: no native code, permissions or Play settings changed. Found in a Team Needs deep dive at party sizes 4, 6 and 8 (all 19 styles, every single need, and edge cases).

| Change | Where |
|---|---|
| **Settings are saved as you change them.** Team Needs, styles, Hero-AI-Friendly, Favor AoE and party size used to be saved only on Generate, so a change made after the last Generate (or before the first) was lost when the app closed. | `www/app.js` (`saveNeeds`, `setPartySize`, `restoreSession`) |
| **No false Force UA warning.** With Healers, Protectors and Force UA all set, a popup said UA "cannot be placed", though Generate always placed it. The check now counts the Healer and Protector seats the generator fills later. | `www/engine.js` (`detectForceUAPlacement`) |
| **Met matches the generator.** Rows use the generator's own verdict. An exact row (Healers, Protectors, Resurrection, Minions) with more than asked shows **Too many** instead of Met. | `www/app.js` |
| **Starting numbers and Reset.** The first screen shows the default style sized for the party (Caster Damage no longer jumps from 2 to 0 on the first size tap), and Reset goes back to that same default instead of Custom with everything off. | `www/app.js` (`defaultNeeds`) |
| **No impossible asks.** Rows that count members stop at the party size (Force UA at size minus 1), and shrinking the party lowers them. | `www/app.js` (`needMax`, `capNeedsToSize`) |
| **"Needs met" counts only your Team Needs.** The 6 hidden team basics it also counted (a heal, an energy battery, protection, removal, damage, control) are now Analysis gaps, so every row can say Met while the line says 12/13 no more. | `www/engine.js` (`teamNeedsChip`, `coverageAndGaps`) |
| **Team-only counting.** Condition and Hex Removal skip cleanses that only help yourself (Conviction, Remedy Signet, Signet of Malice...). Speed is now **Party Speed**: skills that speed up allies ("Make Haste!", "Fall Back!", Godspeed...), not self-only speed or attack speed. A lone bar (no teammates) still counts its own cleanse, so a single build-idea bar is built exactly as before (the idea library test is unchanged). | `www/engine.js` (`isTeamCondRemoval`, `isTeamHexRemoval`, `isPartySpeed`, `coverageReward`) |
| **Skills or members, per row.** Interrupts, Snares, Party Speed, Enchantment Removal and Damage Protection count skills across the party (one specialist can carry several, up to 12). Condition and Hex Removal, Energy, Healing Support and the role rows count members. Each row says which. Style numbers stay the same, now read as skills where the row counts skills. | `www/engine.js` (`TEAM_NEED_DEFS`, `countNeed`, `topUpSkillNeeds`) |
| **New needs.** **Damage Protection** (protection spells, party blocks, Blind, Weakness, anti-melee hexes; skills), **Healing Support** (members of any profession with 2+ ally heals) and **Team Combos** (a setup on one member that another member cashes in, like a knockdown into Aftershock). | `www/engine.js`, `www/app.js` |
| **Clearer rows.** Each row shows Have and Want, its unit (Exact or At least, members or skills), and a hint on its own line; rows set to 0 are compact but still show Have. Tap a row to see which members cover it (they are highlighted) and, when short, by how much and what to change. The status line names the needs that were missed and opens Advanced Needs when one of them is there. The More button names the chosen style, Hero-AI-Friendly and Favor AoE keep the chosen style, and the +/- buttons are read aloud with the row name. The style text is one line with "More about this style". | `www/app.js`, `www/index.html`, `www/styles.css` |
| **Guide.** How to Use explains Have and Want, members and skills, the new needs, and the team score (an average out of 10, not N×10+20). | `www/index.html` |

Tested on this code: smoke test 45 of 45, Team Needs screen test 24 of 24, all 19 styles met every need at party sizes 4, 6 and 8 (114 of 114 parties), and the build-idea library 2,867 of 2,867 with the same scores as 420.69.43.

# BakedBar 420.69.43: final build-idea library and engine fixes

versionCode 4206943 / versionName 420.69.43. Everything in 420.69.42 below is included. The version went up one step so Google Play accepts this build even if a 420.69.42 build was already uploaded. Web code only: no native code, permissions or Play settings changed.

| Change | Where |
|---|---|
| **Build-idea library, final.** 2,867 ideas across all 10 professions and every secondary (plus 74 splash packages). Every idea passed the generator test (2 seeds per secondary, a role check) and the rule checker on the final engine before it shipped; ideas that failed were fixed or left out. | `www/data/ideas.js`, `tools/ideas/` |
| **Engine fixes E1 to E44 from reviewing the library one idea at a time.** Highlights: skills that would be dead on a bar (no shield, sword or matching weapon, no spells for a casting skill, ashes on attack bars) are kept off it; an attack for a different weapon than the bar's counts as dead; weapon-need skills and other-weapon attacks don't share a bar; "hex or condition" needs are met by either; adrenaline and role labels are counted correctly; the team-basics reward scales down for parties under 4 so a lone bar isn't pushed off its idea; a 4th attribute line costs more, so 3 lines max holds. Full list in `review/fixes.md` (project files). | `www/engine.js` |
| **Rule checker** catches weapon-need clashes on idea extras. | `tools/ideas/validate.js` (not shipped) |

**Measured on the final data (6 normal party Generates, 6 different seeds):** average team score 8.29 with the idea library, 8.35 without it. 0 rule-check failures, 0 repeated bars, 0 community-bar copies, and no skill set showed up twice.

# BakedBar 420.69.42: smarter bars and honest scoring

versionCode 4206942 / versionName 420.69.42. Built on top of 420.69.41 (tip jar, feedback, phone fixes), which is all still here.

**Privacy policy:** the Permissions section (in-app page and `store-listing/privacy-policy.html`) now says what the Play Billing Library adds to the merged manifest: `INTERNET`, `ACCESS_NETWORK_STATE` and the billing permission, matching the policy on GitHub.

**Build:** `scripts/build-release.sh` now also runs `scripts/patch-generator.js` after `patch-www.js`. The `www/` in this project is already patched, so both scripts say there's nothing to do. No native code, permissions or Play settings changed.

| Change | Where |
|---|---|
| **Synergy tags for every skill.** All 1,320 skills were read and tagged by what they do (about 90 functions such as hex removal, energy gain, knockdown, condition spread), what they need set up (a hexed foe, an enchantment on you, a knocked-down target...), what they set up for other skills, their drawbacks, how heroes handle them, a style, a one-line tip, and a 1 to 5 strength rating that ignores popularity. | `www/data/tags.js` |
| **New scoring.** A bar's score now comes from measurable things (role fit, attribute focus, energy, strength of its skills, setups that feed payoffs, payoffs with no setup, a shared style...). Weights were fitted so 851 community-proven bars beat random, same-line and damaged bars. Held-out accuracy against damaged versions of proven bars went from 67 to 78% (old scorer) to 89 to 98%. Popularity is not part of the score, so a strong skill nobody runs scores as well as a meta one. | `www/engine.js` (`barFeatures`, `evaluateBar`) |
| **Generator picks better skills.** Stronger skills are tried more often, strong skills that proven builds overlook get an extra look, most bars get a style (conditions, interrupts, spirits, shouts...) the generator leans into, and skills that set each other up are paired. The score still decides what's kept. | `www/engine.js` (`skillWeight`, `pickTheme`) |
| **Polish pass.** After the search, each member tries a few single-skill changes and keeps one only if the whole team scores higher. | `www/engine.js` (`generatePartyGA`) |
| **Every bar is built fresh.** Proven PvX and pre-made bars are no longer dropped in as party members. (They're still used offline to check that the scorer tells good bars from bad ones, but no bar is copied.) | `www/app.js` |
| **More variety between Generates.** Parties no longer share the same role order in the same slots (it was always physical, caster, control, healer, spirits, caster, conditions, protector), the profession pairs for control and melee are more balanced, and skills on screen from the last Generate are drawn less often. Over 12 Generates in a row: skills repeated from the previous Generate dropped from 12.6% to 5.7%, Monk and Warrior went from 53% of all members to 20%, and 51 different profession pairs showed up instead of 40. | `www/engine.js` (`planRolesForSize`, `ROLE_PAIR_POOL`, `skillWeight`), `www/app.js` |
| **Weak-slot repair.** The polish pass first repairs each bar's weakest slot: a lone skill that drags in a 4th attribute line, a payoff nothing sets up, a weak skill, or a martial bar with no stance. It tries a few legal replacements and keeps the best only if the whole team scores higher. Bars with 4+ attribute lines dropped from 36 to 8 per 128. | `www/engine.js` (`repairMember`) |
| **Balanced teams.** Random parties plan two physical slots instead of one (martial professions are half of the ten), professions that led bars last Generate are mostly skipped next time, and each member gets a different style. Warriors and Assassins went from 3 to 5 bars per 128 up to 7 to 10. | `www/engine.js` (`planRolesForSize`, `resolveRandomProfessions`, `pickTheme`) |
| **Wider skill picks.** The strength bias is softer (strong skills are still favored, just less), overlooked strong skills get a bigger look, and skills from the last Generate are pushed away harder. | `www/engine.js` (`skillWeight`) |
| **Scoring cache.** During a Generate, attribute solving and bar scores are cached (keyed by everything that can change them), so repeated bars aren't re-scored. Same results, about 8% faster. | `www/engine.js` |
| **Fixes from a 100-team / 1,000-re-roll data run.** A re-roll no longer edits other members (the Monk backline elite check could swap a teammate's elite in 0.4% of re-rolls; now 0%). The weak-slot repair keeps going while each fix helps (up to 4 per bar), so a scattered bar gets fully cleaned up (the worst bar went from 1.0 to 4.5 out of 10). Styles only pull skills from lines the bar already uses. Energy-starved bars swap their costliest skill. Minion masters can now be planned in random parties. | `www/engine.js` (`diversifyMonkBackline`, `generatePartyGA`, `repairMember`, `skillWeight`, `planRolesForSize`) |
| **Fairer strength ratings by profession.** The 1 to 5 strength tags ran low for Ranger and Paragon skills and a bit high for Necromancer, Ritualist and Mesmer (proven community Ranger bars scored below average too, so it was the ratings, not the generator). Each profession's ratings get a small correction measured against the proven bars, strength counts smoothly instead of in steps, and the scoring weights were refitted (held-out accuracy 90 to 99%). | `www/engine.js` (`POW_CAL`, `barFeatures`, `SCORE_W`) |
| **Minion masters.** Random parties can plan a Necromancer minion master, the search keeps that plan unless something clearly better turns up, and Soul Reaping counts the extra energy from minion deaths. | `www/engine.js` (`planRolesForSize`, `fitnessTeam`, `energyBudget`) |
| **Repairs that finish the job.** The polish pass repairs up to 6 times per bar and has more ways to fix one: add a skill that sets up a payoff nothing sets up, swap that payoff out, give a fighter a stance, or trade an energy hog for a cheaper or energy skill. Candidates are filtered first, so a rare kind of skill (a setup for one payoff) is always found when the bar can use it. A bar spread over 5 or more attribute lines, or a weak 4-line bar, is pulled back to its 3 strongest lines in one go, since single swaps can't fix it. A last check after the late passes (need fills, Monk backline swaps, top-ups) repairs any bar still under 6, without losing a met team need or a healer's role. | `www/engine.js` (`repairMember`, `coUnmetSkills`, `generatePartyGA`) |
| **Skills nothing sets up.** The search treats a skill that nothing on the bar or team sets up as a cost, and a very weak bar costs more than the team average shows. Neither changes the score you see. (The scoring cache was dropping this signal before, which is why the earlier repair barely moved it.) | `www/engine.js` (`fitnessTeam`, `evaluateBar`) |
| **Faster.** Weapon and attribute-scaling lookups are cached; a full party takes about 30% less time than 420.69.41 even with the extra work. | `www/engine.js` |
| **Play guide.** Each bar's guide names its style, explains the elite in plain words, and names a setup and payoff pair to use in order ("Set up Signet of Disruption with Panic."). | `www/engine.js` (`playGuide`) |
| **Skill tooltips** show the skill's tip and its strength (1 to 5 stars). | `www/app.js` |
| **Issue notes** now say which skill has nothing setting it up, and flag bars with two or more weak skills. | `www/engine.js` |
| **No repeated bars.** A bar that shares 5 or more skills with one already shown (in any order), with a community or pre-made bar, or with a teammate is changed one slot at a time until it is new. The app remembers the last 1,000 bars shown, on this device only. Presets keep only the elite and three core skills and build the rest fresh. | `www/engine.js` (`seenRepeat`, `noRepeats`), `www/app.js` |
| **Attribute and rule-check fixes.** No points in lines the bar doesn't use, no 5-line spreads, the rule check no longer flags the primary attribute, and a bar that fails the rule check can't show a top score or "Passes the quality checks". | `www/engine.js`, `www/app.js` |
| **Synergy and the grip.** Setup and payoff pairs (knockdown into Aftershock, Deep Wound into Gash, hexes, conditions, enchantments) are rewarded in the search, and the free +5 from the secondary attribute grip is put to use. The play guide names each skill once, doesn't contradict itself, and never calls a bow bar Caster Damage. | `www/engine.js` |
| **Build-idea library.** Most free slots are built around an idea from `data/ideas.js`: an elite plus the 1-3 skills that make it work, written per primary for every secondary and tested with the generator before it ships (`tools/ideas/`). The guide opens with the idea's name, why it works and how to play it. An idea that builds a weak bar or fails the rule check is dropped and only that bar is built again normally, which takes about a tenth of a full Generate. | `www/engine.js` (`applyIdeas`, `ideaCheck`), `www/data/ideas.js`, `www/app.js`, `www/ga-worker.js` |
| **Bar review checklist in the generator.** Fixes from reviewing library ideas one by one (review/worklist.md, A1 to A14 and T2). **Weapons:** a bar that swings a weapon funds one at 9 or more even when no skill names it; W/D and A/D can draw scythes; bow, spear, dagger and melee preparations need attacks of that kind. **Idea bars:** the idea's line gets the most points, a line used by one utility skill stops at 8, 3 point lines at most (the grip line is free), the secondary gets at most about 3 of 8 skills, core skills and add-ons can no longer be lost in any repair pass, and fill hints (an energy skill...) are met when one fits. **Scoring:** named penalties for the checklist rules (unmet skill conditions, spirit killers on spirit bars, payoffs with too few triggers, no weapon attribute, main line below another, extra lines, 10+ in a line for one skill, more than 4 adrenaline skills or too few attacks to charge them, spells under Vow or Shroud of Silence); a more realistic energy budget (casts over the fight, focus or staff energy, energy-management skills). **Generator:** at most 4 adrenaline skills (3 with under 2 attacks), no "lose all adrenaline" skill beside other adrenaline skills, none on a caster with nothing to charge them. **Engine test (score.js):** 2 seeds per secondary (7.0 on the first, 6.5, the app's drop line, on the second); pet ideas are tested with pets on. | `engine.js`, `tools/ideas/score.js`, `SPEC.md` |

**Extra pass, measured on 16 Generates in a row, two different seed sets (before → after):** team score 8.11 → 8.51 and 8.19 → 8.46; weakest 10% of bars 6.4 → 6.7 and 6.7 → 7.1; skills repeated from the previous Generate 6.3% → 5.2% and 8.0% → 3.8%; profession spread (lower is more even) 0.50 → 0.30 and 0.61 → 0.40; time per party 3.1 s → 2.9 s.

**Data run (100 team Generates + 1,000 single re-rolls, before → after the fixes above):** bar score 8.43 → 8.66, weakest 10% 6.9 → 7.2, bars scoring 8+ 67.5% → 74.6%, bars under 6 2.3% → 0.9%, bars with no issue notes 64.8% → 69.9%, re-rolls that left every other member untouched 99.6% → 100%. 0 errors, 0 copies of any of the 4,055 community or pre-made bars, all 90 profession pairs used. About 2.7 s per team and 0.33 s per re-roll here.

**Weak-spot fixes, measured on a fresh 100 team + 1,000 re-roll run (before → after):** bars with a skill nothing sets up 13.1% → 3.3%; parties with a minion master 2 → 25 of 100; Ranger bars 7.85 → 8.49 (part of that is the corrected ratings, proven Ranger bars rose too); bars under 6 0.9% → 0.3%, worst bar 4.5 → 5.2, weakest 10% 7.2 → 7.3; bars with no issue notes 69.9% → 76.9%; bar score 8.66 → 8.67. Variety held: 1,064 different skills and 211 elites used, all 90 profession pairs, 4.7% of skills repeated from the previous Generate, 0 copies of the 4,055 community or pre-made bars. 0 errors, every re-roll left the other members untouched, about 2.7 s per team and 0.33 s per re-roll here. A team-needs scenario (2 healers, protector, 2 hard res, cond and hex removal, minions, interrupts) still meets every need on 6 of 6 seeds.

**Repeat, attribute and synergy fixes, measured on app-like sessions (before → after):** bars sharing 5+ skills with a community bar 7.8% → 0%, repeats within a session 0, points in unused lines, rule-check failures, bow bars labelled caster and guide duplicates all 0, setup and payoff pairs on 86 of 96 bars, grip line used on 38 of 96 bars (was 2). A party takes about 10% longer than before these fixes (3.9 s vs 3.5 s on the same seeds, one at a time).

**Measured (20 random parties, 160 bars, same settings):** average bar score 6.4 with the 420.69.41 generator, 8.1 now (new scale). Average skill strength 2.6 to 3.0 out of 5. 16.5% of picked skills are rated 3+ but never appear in the 851 community bars (9.8% before). Two Generates with the same professions still share only about 5% of their skills.

# BakedBar 420.69.41: tip jar, feedback, phone fixes

versionCode 4206941 / versionName 420.69.41. Built on top of 420.69.40; everything below 420.69.40's heading still applies.

**Build:** `scripts/build-release.sh` now runs `scripts/patch-www.js` after `prepare-www.js`. If the original GWBGE source isn't on the machine, it keeps the `www/` in this project (already patched) instead of failing. The patch script refuses to patch twice.

| Change | Where |
|---|---|
| Optional tip jar through Google Play Billing 9.1.0: Soda $1 (`tip_small`), Soda + Hotdog $3 (`tip_medium`), Soda + Hotdog + Chips $5 (`tip_large`), and **Custom** (= `tip_small` with multi-quantity on, so the buyer picks how many sodas). Each button has its own icons, drawn for BakedBar as inline SVG. Titles shown are the ones set in Play Console. Tips are consumable, unlock nothing, and are consumed on purchase and at startup. Prices come from Play, so they show in the buyer's currency. | `android/.../TipJarPlugin.java` (local Capacitor plugin, registered in `MainActivity`), `web-overlay/tipjar.js`, About → Support BakedBar |
| **Give feedback** button: email to the support address with "bug, feature request or suggestion", app version and Android version/model prefilled. | About → Support BakedBar |
| Footer "Support" mailto link is now **Tip Jar & Feedback**, which opens that section. | index.html |
| Phones: after Generate, the page scrolls to the results (they were ~3,500 px below the setup list). Only when the results are off-screen; respects reduced motion. | app.js |
| Removed Windows-app leftovers (Favorites empty state, guide: wide-screen layout, Ctrl shortcuts, Save location). | app.js, index.html |
| Damage Mix: the "Met" badge and the count no longer run together ("Met4"). | styles.css |
| Privacy policy: new Optional tips and Feedback sections; Permissions now mention the billing permission. Effective Dec 5, 2026. | web-overlay/privacy.template.html → www/privacy.html, store-listing/privacy-policy.html |

**Permissions:** the merged manifest now has `com.android.vending.BILLING` (from the Play Billing Library).

**Not verified here:** the Android build itself (no Android SDK in this environment) and real purchases. Web changes were checked in a phone-sized Chromium with a mocked TipJar plugin: 0 console errors. Test the tip jar with a license tester account in closed testing before release.

# BakedBar 420.69.40: Play build, rebrand and audit fixes

Built Nov 25, 2026 (MST) from the GWBGE 420.69.39 web app (`gwbge-apk/src/assets/public`, unchanged) in a fresh Capacitor 8.6.3 Android project. The originals were not modified.

| | Before (GWBGE 420.69.39) | After (BakedBar 420.69.40) |
|---|---|---|
| Package / applicationId | `com.gwbuildengine.app` | `com.bakedbar.buildgen` |
| Launcher label | GWBGE | BakedBar |
| In-app title | GW Build Generator Engine | BakedBar, with the tagline "Build Generator" |
| Play title | n/a | BakedBar: Build Generator |
| versionCode / versionName | 4206939 / 420.69.39 | 4206940 / 420.69.40 |
| min / target / compile SDK | 22 / 34 / 34 | 24 / 36 / 36 |
| Format / signer | APK (apktool repack), Android Debug cert | AAB + universal APK, private upload key (RSA 4096) |
| Permissions | INTERNET, READ_EXTERNAL_STORAGE (≤32), WRITE_EXTERNAL_STORAGE (≤28), legacy storage flag | none, apart from AndroidX's signature-level `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` |
| Size | APK 12.46 MB (20.86 MB unpacked, 1,863 entries), classes.dex 6.2 MB | AAB 8.84 MB; universal APK 8.32 MB (11.09 MB unpacked, 1,712 entries), classes.dex 1.17 MB |

**Important: this installs as a separate app.** The package name changed from `com.gwbuildengine.app` to `com.bakedbar.buildgen`, so on Aaron's phone BakedBar installs alongside the old GWBGE. Nothing carries over automatically: Favorites and History stay with the old app. To move them, use **Export Favorites** in the old app and **Import Favorites** in BakedBar, then uninstall GWBGE. Package names are permanent on Play, so register `com.bakedbar.buildgen` in Play Console.

## Audit items

Status key: FIXED, PASS (still meets the requirement), OPEN (still needs work), TODO (Play Console or listing work for Aaron).

| # | Item | Status | What changed / evidence |
|---|---|---|---|
| 1.1 | Target API | FIXED | targetSdkVersion 36 (aapt2). |
| 1.2 | compileSdk | FIXED | compileSdk 36 (platform 36, build-tools 36). |
| 1.3 | minSdk | PASS (raised) | Capacitor 8 needs minSdk 24, so Android 5.1 to 6.0 devices are dropped. |
| 1.4 | Upload format | FIXED | `./gradlew bundleRelease` produces the AAB. apktool is no longer used. |
| 1.5 | Version | FIXED | 4206940 / 420.69.40. The footer, About and privacy page all show 420.69.40. |
| 1.6 | Package name | FIXED (changed) | `com.bakedbar.buildgen`. Register it in Play Console (developer verification). |
| 1.7 / 1.8 | 64-bit and 16 KB | PASS (N/A) | No `.so` files in the APK. |
| 1.9 | Size | FIXED | See the table above. R8 and the dev-file cleanup shrank it by about 33%. |
| 2.1 | Signing schemes | PASS | APK: v2 and v3 (v1 isn't needed at minSdk 24). AAB: JAR-signed (`jarsigner`: jar verified). |
| 2.2 | Debug certificate | FIXED | New upload key `CN=BakedBar Upload`, RSA 4096, valid until Oct 3, 2059. SHA-256 `FE:1D:BA:93:D8:EC:FB:7B:F2:2B:A7:81:18:90:3A:44:EA:0D:FD:C7:CC:CA:EA:6A:99:5F:98:08:88:5F:4B:57`. Enroll in Play App Signing; Google holds the app-signing key and this is only the upload key. |
| 2.3 | Unprotected META-INF entries | FIXED | `apksigner verify -v` shows no warnings. |
| 2.4 | Keystore not shipped | PASS | No .jks or .keystore inside the AAB or APK. The key lives only in `/workspace/gwsb/keys` and `BakedBar-upload-key.zip`. |
| 3.1 | Debuggable | PASS | Release build, `debuggable false`, WebView debugging off. |
| 3.2 | Cleartext | PASS (explicit) | `android:usesCleartextTraffic="false"`. Capacitor uses the `https` scheme. |
| 3.3 | INTERNET unused | FIXED | Removed. The code has no fetch/XHR/WebSocket/beacon calls, and the CSP sets `connect-src 'self'`. Capacitor serves the web app from the APK through an intercepted `https://localhost`, which doesn't need network access. **Check on the Fold 4; see "Not verified" below.** |
| 3.4 | Storage permissions / legacy flag | FIXED | `requestLegacyExternalStorage`, READ_EXTERNAL_STORAGE and WRITE_EXTERNAL_STORAGE are all gone. Save writes to app-specific storage (`Directory.External`, no permission needed), then opens the Share sheet. The best-effort Documents copy still runs on Android 11+ but is skipped on Android 7 to 10. |
| 3.5 | Sensitive permissions | PASS | None. |
| 3.6 | Explicit `exported` | PASS | MainActivity `true` (launcher); FileProvider and androidx-startup `false`; ProfileInstallReceiver `true`, guarded by `android.permission.DUMP`. |
| 3.7 | `<queries>` | PASS | None. |
| 3.8 | Backup | FIXED | `dataExtractionRules` (Android 12+) and `fullBackupContent` (Android 11 and lower) back up app-private data (Favorites, History, settings) and exclude saved template files. This is disclosed in the privacy policy. |
| 3.9 | FileProvider scope | FIXED | `file_paths.xml` now covers only `external-files-path "BakedBar Builds/"` plus the app's own cache dirs. All `external-path` (shared storage) entries are removed. Save and Share use files in `BakedBar Builds/`. |
| 3.10 | Cordova `<access>` / CSP | FIXED | `config.xml` no longer has `<access origin="*"/>` (the build script strips it after `cap sync`). index.html and privacy.html have a CSP meta tag: `default-src 'self'; script-src 'self'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; frame-src 'none'; base-uri 'self'; form-action 'none'`. The only inline handler (the footer `onclick`) moved to `about.js`. Smoke test: 0 CSP violations, and the GA worker runs. |
| 3.11 | DebugProbesKt / Cordova leftovers | FIXED | `DebugProbesKt.bin`, `org/apache/cordova/allowlist/*` and the empty `cordova.js` / `cordova_plugins.js` are excluded. |
| 3.12 | R8 | FIXED | `minifyEnabled true` and `shrinkResources true` with Capacitor-safe keep rules. Upload `BakedBar-420.69.40-mapping.txt` to Play (it is also embedded in the AAB's BUNDLE-METADATA). |
| 4.1 | Label | FIXED | Launcher and activity label "BakedBar". |
| 4.2 | Icons | PASS | The original helmet adaptive icon (background, foreground, monochrome) was ported unchanged; it has no "GW" text or game logo. The original `splash.png` was Capacitor's stock placeholder logo, so it was replaced with a plain black launch background. Android 12+ shows the launcher icon on that background (no new art). |
| 4.3 | 512 px store icon | PASS | `store-listing/store-icon-512.png` (512×512 RGBA, 198 KB). |
| 4.4 | Edge-to-edge / large screens | FIXED in code; check on device | `viewport-fit=cover` and Capacitor 8 SystemBars `insetsHandling: css`. New CSS adds safe-area insets (top, left, right) to the body, dialogs, card focus view and the Generate bar; the bottom inset was already handled. Activity is resizeable with no orientation lock. Back button and predictive back (Capacitor App plugin) close an open dialog first, then go back a page, then minimize. |
| 4.5 | Accessibility | FIXED | All skill-icon `<img>`s get `alt` = skill name (0 missing in the smoke test). aria-labels added to the ★ favorite, ▾ collapse and −/+ text-size buttons. Touch targets weren't re-measured; check the pre-launch report. |
| 5.1 | In-app privacy policy | PASS (rewritten) | See 5.3. |
| 5.2 | Public privacy URL | TODO (Aaron) | Host `privacy-policy.html` (e.g. GitHub Pages) and enter the URL in Play Console → App content. |
| 5.3 | Policy accuracy | FIXED | Rewritten for the Android app. It covers: no data collected or transmitted; on-device storage (Favorites, History, last party, prefs) and how to delete it; Android backup; clipboard writes only, never reads; user-initiated Save and Share; no permissions; no ads, analytics or SDKs; children; changes; contact alphametagamma420@gmail.com; effective Nov 25, 2026; unofficial disclaimer and ArenaNet notice. The developer is named as "the BakedBar developer, as named on the Google Play listing"; replace that with the exact Play developer name if you want. |
| 5.4 / 5.5 | Data safety / ads | PASS | Answer: no data collected or shared, no ads. |
| 6.1 | Dev clutter | FIXED | Only runtime files ship, traced from index.html, app.js and ga-worker.js: index.html, styles.css, app.js, engine.js, codec.js, tplzip.js, native.js, store.js, ga-worker.js, about.js, privacy.html, privacy-back.js, data/data.js, data/pools.js, the 1,320 skill icons and 6 favicons. Excluded: engine.js.orig, engine_probe.js, README.md, screenshot.png, tests/, tools/, data/skills.json (a duplicate of data.js) and data/premade_skill_aliases.json (build-time only). |
| 6.2 | apktool .bak | N/A | No longer used. |
| 6.3 | debug.keystore | OPEN (Aaron) | Not in any deliverable. The original `gwbge-apk/` folder still has it, so don't share that folder. |
| 7.1 | ArenaNet notice | PASS | Verbatim in the footer, the About dialog, the privacy page and the listing draft. |
| 7.2 | Unofficial disclaimer | FIXED | "BakedBar is an unofficial, fan-made tool. It is not affiliated with, endorsed, sponsored, or approved by ArenaNet, LLC or NCSOFT Corporation." appears in the footer, About, the privacy page and the listing draft. |
| 7.3 | ArenaNet icons and descriptions | OPEN (accepted) | Kept, per Aaron's decision. ArenaNet's permission is revocable. |
| 7.4 | Monetization | OPEN (risk) | Aaron plans to charge $2.99. ArenaNet's Content Terms only allow app sales under the GW2 API terms, which this app doesn't use. On top of that, PvXwiki-derived data is CC BY-NC-SA (see below). |
| 7.5 | Community data attribution | FIXED (credits added) | About → Credits names the official game wiki (wiki.guildwars.com, GFDL 1.3+ for contributor text; game content is not GFDL), PvXwiki (gwpvx.fandom.com, CC BY-NC-SA 2.5) and gw-memorial.net. |
| 7.6 | Not a cheat | PASS | Template generator only. |
| 7.7 / 8.x | Content rating, Play Console | TODO (Aaron) | See "Only Aaron can do" below. |

## Rebrand details (user-visible text only; engine and gameplay logic unchanged)

All edits are applied by `scripts/prepare-www.js`, which errors out if any expected string isn't found.
- **index.html:** `<title>` is "BakedBar: Build Generator"; the h1 is "BakedBar" with the tagline "Build Generator". The Save All tooltip and the How to Use guide (lead text, Save, Install in the game) no longer name the game. The install path now reads "the game's Templates\Skills folder (inside its folder in Documents)". The footer has About and Privacy Policy buttons, the version is v420.69.40, and the unofficial disclaimer sits above the ArenaNet notice. A new About dialog shows the version, description, disclaimer, notice, credits, support email and a privacy link. The guide's section 14 mentions About.
- **app.js:** the template import placeholder is "Paste a skill template code". Save tooltips say "skill template file(s)". The favorites export is named `bakedbar-favorites.json` and now uses the same native Save/Share path as template files; the old `<a download>` did nothing inside the Android WebView. Skill icons have alt text, and the ★ button has an aria-label.
- **engine.js:** the one user-visible string, "Guild Wars allows only one stance at a time.", is now "Only one stance can be active at a time." Comments were neutralized. No logic changes.
- **native.js:** the save folder is now `BakedBar Builds/` (was `GW Builds/`).
- **tplzip.js:** the Save All zip is named `BakedBar Party Builds YYYY-MM-DD HHMM.zip`. Per-build `.txt` names are unchanged and never contained the game name.
- **codec.js, store.js, styles.css:** header comments only.
- **Android:** label and app_name are "BakedBar"; appId is `com.bakedbar.buildgen`.

## Remaining matches in shipped files

Case-insensitive grep of the APK's `assets/public` for `guild wars|guildwars|gwbge|gw build|\bGW\b`:

| Where | Hit | Why it stays |
|---|---|---|
| index.html footer, index.html About, privacy.html | "Guild Wars", "Guild Wars 2", "GW2" inside the ArenaNet notice | Required verbatim by ArenaNet (exception 1). |
| index.html About → Credits | `wiki.guildwars.com`, `gw-memorial.net` | Source domains in the license attribution. GFDL and CC BY-NC-SA attribution has to identify the source, so these are cited as bare domain names, not as the game's name. Remove them if you decide attribution isn't needed. |
| data/data.js | 1,318 × `https://www.gw-memorial.net/...` and 2 × `https://wiki.guildwars.com/...` in each skill's `u` (source URL) field | Data only: never rendered, linked or fetched (app.js and engine.js never read `.u`). Left as-is so the data file isn't changed. |
| store.js | localStorage keys `gwbge.favorites.v1`, `gwbge.history.v1`, `gwbge.session.v1`, probe key `__gwbge_probe` | Internal storage identifiers that are never shown. Kept so the stored-data format matches the web and desktop builds. |

The headless smoke test checks `document.body.innerText` on the main page after Generate, in the How to Use guide, in About and on the privacy page. Outside the notice and disclaimer, the only hits are the two credit domains in About.

## PvXwiki (CC BY-NC-SA 2.5) content in the app: report only, nothing removed

Fandom's siteinfo for gwpvx.fandom.com reports **CC BY-NC-SA 2.5**.
1. **`data/pools.js` → `pvx`: 851 build bars** (the "PvXwiki" pool), alongside 3,254 "Pre-made" bars. Each record holds profession pair, 8 skill IDs, attribute allocation, role and template code; there's no PvXwiki prose. Per the README they were imported from `pvx_pve_main.json` / `pvx_hero_builds.json` / `pvx_all_good_plus.json` and repaired (legal attributes, 1 elite, no Res Signet). Generate always draws from this pool (`ALL_POOLS.pvx = true`), so PvXwiki bars can appear in any generated party; cards don't label them.
2. **`engine.js` hero-team presets (`PV`, about line 3477), described in code as "PvXwiki-vetted hero-team presets"**: identity bars such as Panic Mesmer, Soul Twisting, Minion Bomber and Signet of Spirits, with fixed 8-skill bars and flex slots. These look like well-known PvXwiki hero builds.
3. **`engine.js` rubric (about line 1793): "PvXwiki 'Writing good builds' turned into checks."** These are ideas and rules rewritten as code, not copied text.
4. A missing-pool warning can show the label "PvXwiki" (`POOL_LABEL`).

Whether a skill-bar combination is copyrightable at all is doubtful (it's close to a fact or a recipe). Still, a curated set of 851 bars could be treated as a protected compilation, and the NC term would then bar a $2.99 paid app from using it. To sell without that risk, you could ship a paid build with `pvx` pool entries and PvX-derived presets turned off. That's a product decision for Aaron; nothing was removed here. The "Pre-made" pool comes from game monster bars and other sources (README), so it's not PvXwiki.

## Not verified here / caveats

- **Not run on a real device.** The box has no KVM, and under software emulation the Android WebView renderer crashed on launch for both the original GWBGE APK and BakedBar, so it's an emulator limit, not this build. Install `BakedBar-420.69.40-universal.apk` on the Fold 4 and check: the app loads offline (this confirms the INTERNET removal), Generate works, Copy, Save/Share of .txt and .zip, Export/Import Favorites, the back button, the fold and unfold, and the status/nav bar overlap. **If the app ever opens to a blank page,** re-add `<uses-permission android:name="android.permission.INTERNET"/>` to `android/app/src/main/AndroidManifest.xml`, bump versionCode, and rebuild.
- The CSP blocks inline scripts. Capacitor injects its bridge with `addDocumentStartJavaScript`, which isn't affected by the CSP, on any WebView from about 2020 on. On a very old, never-updated WebView, Capacitor falls back to an inline script that the CSP would block.

## Only Aaron can do

1. Host `privacy-policy.html` at a public URL and enter it in Play Console → App content → Privacy policy.
2. Play Console: developer verification and package registration for `com.bakedbar.buildgen`; enroll in Play App Signing and upload the AAB with the upload key in `BakedBar-upload-key.zip`; closed test with 12+ testers for 14 days (personal accounts); store listing (title, short and full description from `store-listing/listing-draft.md`, the 512 icon, a 1024×500 feature graphic, phone, 7" and 10" screenshots); content rating (IARC); target audience (13+); Data safety (no data collected or shared); Ads = No; category and contact email; the pre-launch report.
3. Decide on pricing given the ArenaNet terms (7.4) and the PvXwiki NC content.
4. Back up `BakedBar-upload-key.zip` to two private places. Never share it or `debug.keystore`.

## Rebuilding

```bash
cd bakedbar && npm ci
# needs JDK 21, Android SDK (platform 36, build-tools 36), bundletool jar at ../tools/ (or set BUNDLETOOL_JAR)
BAKEDBAR_KEYS_DIR=/path/to/keys scripts/build-release.sh     # -> release/*.aab, *-universal.apk, mapping
node tests-smoke/smoke.js out/                                # headless smoke test of www/ with the CSP
```
For the next upload, bump `versionCode` and `versionName` in `android/app/build.gradle` and `VERSION` in `scripts/prepare-www.js` and `scripts/build-release.sh`.
