(function () {
  'use strict';
  const E = window.GWEngine, C = window.GWCodec, S = window.GWStore; // NB-14 scoring fix 6: the unused joint scorer (GWJoint) is no longer loaded or warmed
  let pendingHistory = false;
  // v420.69-20: Build pool checkboxes and per-member overrides are gone. Generate always uses all three sources.
  const ALL_POOLS = { random: true }; // 420.69.42: every bar is built fresh (no PvX / pre-made bars dropped in)
  E.init(window.GW_SKILLS);
  if (window.GW_IDEAS && E.setIdeas) { try { E.setIdeas(window.GW_IDEAS); } catch (e) { /* bad idea data: build without it */ } } // 420.69.42 build-idea library
  const $ = s => document.querySelector(s), esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const emptySlot = () => ({ primary: 'Random', secondary: 'Random', preferred: '', locked: [], buildLocked: false, profLocked: false, allowPveOnly: false, wantedRole: 'random', profSource: 'random', roleSource: 'user', keepProfOnReroll: false }); // [req 5] default role = Random
  let size = 8, slots = Array.from({ length: 8 }, emptySlot), result = null, lastSpec = null, skipHistory = false;
  let neverUse = []; // 420.69.49 (AMG): skills Generate, Re-roll and Customize leave out (saved with the settings)
  if (slots[0]) slots[0].allowPveOnly = true;

  function availableAttrs(primary, secondary) {
    const set = new Set();
    if (C.PROF_ATTRS[primary]) C.PROF_ATTRS[primary].forEach(a => set.add(a));
    if (secondary && secondary !== 'None' && C.PROF_ATTRS[secondary]) {
      // secondary attributes only (skip the secondary's primary unless we want to allow it; handle mod covers fixed rank)
      C.PROF_ATTRS[secondary].slice(1).forEach(a => set.add(a));
    }
    return [...set].sort();
  }



  const LOCK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10.5V8a5 5 0 0 1 10 0v2.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><rect x="5" y="10.5" width="14" height="10.5" rx="2" fill="rgba(16,12,8,.28)" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="15.2" r="1.25" fill="currentColor"/><path d="M12 16.3v2.1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  const UNLOCK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10.5V8a5 5 0 0 1 9.7-1.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><rect x="5" y="10.5" width="14" height="10.5" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="15.2" r="1.25" fill="currentColor"/><path d="M12 16.3v2.1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  const DBL_MS = 350, DBL_PX = 24;
  let justLocked = 0, lastTap = null, tipDelay = null, lastTouchAt = 0, lastToggleAt = 0, lastToggleKey = '';
  // 420.69.50: the skill the info box belongs to, whether the mouse is on the box, and the short delay before a
  // hover box closes (so the mouse can travel from the skill onto the box's Customize / Never use buttons).
  // A hover box can only be entered once it has been up for TIP_ARM_MS (or was clicked open): moving quickly from
  // one skill to the next row passes through the box to the skill under it, as before.
  let tipAnchor = null, tipHovered = false, tipHideTimer = null, tipArmTimer = null, tipSwitchTimer = null;
  const TIP_ARM_MS = 300, TIP_SWITCH_MS = 160;

  function haptic() {
    try {
      const H = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
      if (H && typeof H.impact === 'function') { H.impact({ style: 'Medium' }); return; }
    } catch (e) { /* plugin missing */ }
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { /* no haptic */ }
  }
  function parseLocks(list) { return E.parseLockItems(list || []); }
  function skillLocked(i, slot, name) {
    const items = parseLocks(slots[i] && slots[i].locked);
    const hit = items.find(l => l.slot === slot);
    if (hit) return hit.n === name;
    return items.some(l => l.n === name && l.slot == null);
  }
  function buildLockBtn(i) {
    const on = !!(slots[i] && slots[i].buildLocked);
    return `<button type="button" class="build-lock${on ? ' on' : ''}" data-build-lock="${i}" aria-pressed="${on ? 'true' : 'false'}" aria-label="${on ? 'Unlock this build' : 'Lock this entire build'}">${on ? LOCK_SVG : UNLOCK_SVG}<span class="blab">${on ? 'Locked' : 'Lock'}</span></button>`;
  }
  // v420.69.49: every skill on a Build Card gets its own Customize button (not only the elite), so a regular
  // skill can be swapped without chasing its info box. Disabled while the whole build is locked.
  function customBtnHTML(i, slot, isElite) {
    const frozen = !!(slots[i] && slots[i].buildLocked);
    const label = isElite ? 'Customize Elite' : 'Customize';
    return `<button type="button" class="sk-custom" data-custom="${i}" data-slot="${slot}" data-kind="${isElite ? 'elite' : 'skill'}"${frozen ? ' disabled title="Unlock the build to change this skill"' : ` title="${isElite ? 'Pick a different elite' : 'Pick a different skill for this slot'}"`} aria-label="${label}"><span class="cb-long">${label}</span><span class="cb-short" aria-hidden="true">✎</span></button>`;
  }
  // 420.69.50: say "double-click or right-click" to mouse users (Windows app, desktop browsers), "double-tap" on touch.
  const mouseUser = () => !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  const lockGesture = () => mouseUser() ? 'Double-click or right-click' : 'Double-tap';
  function skHTML(m, s, i, slot, withName) {
    const locked = skillLocked(i, slot, s.n) || !!(slots[i] && slots[i].buildLocked);
    const label = s.n + (locked ? ', locked. ' + lockGesture() + ' to unlock.' : '. ' + lockGesture() + ' to lock.');
    const cost = withName ? [s.en != null && s.en !== '' && s.en ? s.en + ' en' : '', s.ad ? s.ad + ' ad' : '', s.sa ? s.sa + '% hp' : '', s.ac != null ? (s.ac === 0.25 ? '¼s' : s.ac === 0.5 ? '½s' : s.ac === 0.75 ? '¾s' : s.ac === 1.5 ? '1½s' : s.ac + 's') + ' cast' : '', s.rc != null ? s.rc + 's rc' : ''].filter(Boolean).join(' · ') : '';
    const handleAttr = (m.equip && m.equip.secMod && m.equip.secMod.attr) || m.secMod || null;
    const handleCovered = !!(s.realAttr && handleAttr && s.realAttr === handleAttr);
    return `<div class="sk${s.e ? ' elite' : ''}${s.v ? ' pve' : ''}${locked ? ' locked' : ''}${handleCovered ? ' handle-covered' : ''}" data-member="${i}" data-slot="${slot}" tabindex="0" role="button" aria-pressed="${locked ? 'true' : 'false'}" aria-label="${esc(label)}"><span class="sk-icon"><img src="${esc(s.i)}" alt="${esc(s.n)}" loading="lazy" draggable="false">${locked ? '<span class="lock-pad" aria-hidden="true">' + LOCK_SVG + '</span>' : ''}</span>${withName ? `<span class="sk-name">${esc(s.n)}</span>` : ''}${cost ? `<span class="sk-cost">${esc(cost)}</span>` : ''}${withName && s.e ? '<span class="tag" style="color:var(--elite)">Elite</span>' : ''}${withName && s.v ? '<span class="tag">PvE only</span>' : ''}${withName && handleCovered ? '<span class="tag handle-tag">handle +5</span>' : ''}${withName ? customBtnHTML(i, slot, !!s.e) : ''}</div>`;
  }
  function persistSession() {
    if (!S) return;
    try {
      const rec = {
        settings: packSettings(),
        slots: packSlots(true),
        size,
        staleParty: !!(result && result._stale),
      };
      if (result && result.members && !result._stale) {
        rec.members = result.members.map(m => E.snapshotMember(m));
        rec.allegiance = result.allegiance;
        rec.teamScore = result.teamScore;
        rec.warnings = result.warnings || [];
      }
      S.saveSession(rec);
    } catch (e) { /* storage off */ }
  }
  function currentSpec() {
    return slots.map(s => ({
      primary: s.primary,
      secondary: s.secondary,
      preferred: s.preferred || null,
      _userPref: !!(s.preferred),
      prefSource: s.preferred ? 'user' : null,
      locked: (s.locked || []).slice(),
      buildLocked: !!s.buildLocked,
      allowPveOnly: !!s.allowPveOnly,
      profLocked: !!s.profLocked,
      requestedRole: (s.wantedRole && s.wantedRole !== 'any' && s.wantedRole !== 'random') ? s.wantedRole : null, // [req 5] Random/Any = no constraint
      roleSource: s.roleSource || 'user',
      profSource: s.profSource || (s.primary === 'Random' ? 'random' : 'user'),
    }));
  }
  function toggleSkillLock(i, slot) {
    if (!result || !result.members[i] || !result.members[i].bar[slot]) return;
    if (slots[i] && slots[i].buildLocked) return; // whole build is frozen; unlock the build first
    const key = i + ':' + slot;
    if (lastToggleKey === key && Date.now() - lastToggleAt < 80) return; // collapse same-gesture double fires, not a later unlock
    const name = result.members[i].bar[slot].n;
    const current = parseLocks(slots[i].locked);
    const ix = current.findIndex(l => l.slot === slot || (l.n === name && l.slot == null));
    let next;
    if (ix >= 0) next = current.filter((_, k) => k !== ix);
    else {
      const probe = current.concat([{ n: name, slot }]);
      const rm = result.members[i];
      const v = E.validateLocks(Object.assign({
        primary: slots[i].primary === 'Random' ? rm.primary : slots[i].primary,
        secondary: slots[i].secondary === 'Random' ? rm.secondary : (slots[i].secondary || 'None'), leader: i === 0,
        pets: $('#pets') && $('#pets').checked,
        secMod: $('#secMod') && $('#secMod').checked && rm.secondary && rm.secondary !== 'None' ? E.PRIMARY[rm.secondary] : null,
        preferredMainAttr: slots[i].preferred || null,
        allowPveOnly: !!slots[i].allowPveOnly,
        focus: 'medium',
      }, { lockedNames: probe }), result.allegiance || 'L');
      if (v.errors.length) {
        const st = $('#status');
        if (st) { st.className = 'status err'; st.textContent = v.errors[0]; }
        lockRefused(i, slot, v.errors[0]);
        return;
      }
      next = probe;
    }
    slots[i].locked = next;
    justLocked = Date.now();
    lastToggleKey = i + ':' + slot;
    lastToggleAt = justLocked;
    haptic();
    persistSession();
    renderSlots();
    render();
  }
  // 420.69.50: a refused lock says why right at the skill (the status line is easy to miss on a wide screen).
  function lockRefused(i, slot, msg) {
    const sk = [...document.querySelectorAll(`.sk[data-member="${i}"][data-slot="${slot}"]`)].find(x => x.offsetParent !== null);
    const tip = document.getElementById('skillTip');
    if (!sk || !tip) return;
    hideTip();
    tip.classList.remove('tip-mouse');
    tip.innerHTML = '<div class="tt-err"><b>Can\'t lock this skill.</b> ' + esc(msg) + '</div>';
    tip.style.display = 'block';
    tipAnchor = sk;
    placeTip(tip, sk.getBoundingClientRect());
    sk.classList.remove('lock-no'); void sk.offsetWidth; sk.classList.add('lock-no');
    clearTimeout(lockRefused._t);
    lockRefused._t = setTimeout(() => { if (!pinned && tip.querySelector('.tt-err')) { tip.style.display = 'none'; tipAnchor = null; } sk.classList.remove('lock-no'); }, 3500);
  }
  function toggleBuildLock(i) {
    if (!result || !result.members[i] || !slots[i]) return;
    slots[i].buildLocked = !slots[i].buildLocked;
    // NB-10 fix 29: ask before clearing this member's skill locks. Never clear locks on other members.
    if (!slots[i].buildLocked && (slots[i].locked || []).length) {
      if (!window.confirm('Also clear skill locks on ' + (typeof memberSlotLabel === 'function' ? memberSlotLabel(i) : ('member ' + (i + 1))) + '? Other members are left alone. Cancel keeps the skill locks.')) {
        /* keep locks */
      } else slots[i].locked = [];
    }
    justLocked = Date.now();
    haptic();
    persistSession();
    renderSlots();
    render();
  }

  function renderSlots() {
    while (slots.length < size) slots.push(emptySlot());
    slots.length = size;
    document.querySelectorAll('#sizes button').forEach(b => b.classList.toggle('on', +b.dataset.size === size));
    $('#customSize').value = size;
    $('#slots').innerHTML = slots.map((sl, i) => {
      const attrs = availableAttrs(sl.primary, sl.secondary);
      if (sl.preferred && !attrs.includes(sl.preferred)) sl.preferred = '';
      const prefOpts = `<option value="">Random</option>` + attrs.map(a => `<option value="${esc(a)}" ${sl.preferred === a ? 'selected' : ''}>${esc(a)}</option>`).join('');
      const frozen = !!sl.buildLocked, plock = !!sl.profLocked;
      const dis = frozen || plock ? ' disabled' : '';
      const who = esc(slotLabel(i));
      const tools = `<span class="slot-tools"><button type="button" class="slot-dice" data-dice="${i}"${frozen || plock ? ' disabled' : ''} title="Roll a new primary, secondary and main attribute for this party member" aria-label="Roll new professions and main attribute for ${who}">🎲</button><button type="button" class="slot-dice-gen" data-dice-gen="${i}"${frozen || plock ? ' disabled' : ''} title="Roll new professions for this member and re-roll only this member. The rest of the party stays." aria-label="Roll and re-roll ${who} only">🎲▶</button><button type="button" class="slot-plock${plock ? ' on' : ''}" data-plock="${i}"${frozen ? ' disabled' : ''} aria-pressed="${plock ? 'true' : 'false'}" title="${plock ? 'This slot is locked, including Random (Generate still rolls Random fields). Tap to unlock.' : 'Lock these settings. Random stays Random and still rolls fresh on Generate.'}" aria-label="${plock ? 'Unlock' : 'Lock'} professions and main attribute for ${who}">🔒</button></span>`;
      const ROLE_OPTS = E.ROLE_PICKER.concat(sl.wantedRole === 'physical' ? [['physical', 'Physical (melee or ranged)']] : []); // v31 order (Aaron)
      const roleVal = (!sl.wantedRole || sl.wantedRole === 'any') ? 'random' : sl.wantedRole; // [req 5] legacy 'any' shows as Random
      const roleSel = `<label class="slot-role">Role<br><select data-i="${i}" data-k="wantedRole"${frozen ? ' disabled' : ''}>${ROLE_OPTS.map(([v,l]) => `<option value="${v}"${v === roleVal ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`;
      const pve = `<label class="chk pve-allow"><input type="checkbox" data-i="${i}" data-k="allowPveOnly"${sl.allowPveOnly ? ' checked' : ''}${frozen ? ' disabled' : ''}><span>Allow PvE skills</span></label>`;
      return `<div class="slot${i === 0 ? ' is-player' : ''}${frozen ? ' build-locked' : ''}${plock ? ' prof-locked' : ''}">
        <div class="slot-title"><span class="slot-name">${who}${frozen ? ' <span class="lock-chip">Build locked</span>' : ''}</span>${tools}</div>
        <label>Primary<br><select data-i="${i}" data-k="primary"${dis}><option value="Random" ${sl.primary === 'Random' ? 'selected' : ''}>Random</option>${E.PROFS.map(p => `<option ${p === sl.primary ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
        <label>Secondary<br><select data-i="${i}" data-k="secondary"${dis}><option value="Random" ${sl.secondary === 'Random' ? 'selected' : ''}>Random</option><option ${sl.secondary === 'None' ? 'selected' : ''}>None</option>${E.PROFS.filter(p => p !== sl.primary).map(p => `<option ${p === sl.secondary ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
        <label>Main attribute<br><select data-i="${i}" data-k="preferred"${dis} title="Preferred main attribute – generator prioritizes skills and points here">${prefOpts}</select></label>
        <div class="slot-tail">${roleSel}${pve}<label class="chk keep-prof"><input type="checkbox" data-i="${i}" data-k="keepProfOnReroll"${sl.keepProfOnReroll ? ' checked' : ''}> Keep profession on Re-roll</label></div>
      </div>`;
    }).join('');
    const sum = $('#setupSummary');
    if (sum) sum.textContent = size + ' member' + (size === 1 ? '' : 's') + ' · ' + slots.map(sl => slotAbbr(sl.primary) + '/' + (sl.secondary === 'None' ? 'x' : slotAbbr(sl.secondary))).join(', ');
  }
  // 'Random' professions are drawn by the engine on each Generate, so the summary shows "?".
  function slotAbbr(p) { return p === 'Random' ? '?' : (E.ABBR[p] || p); }
  // Randomize all: every party member that is not build-locked or profession-locked (🔒) gets Random primary,
  // secondary and main attribute.
  const randomAllBtn = $('#randomAll');
  if (randomAllBtn) randomAllBtn.addEventListener('click', () => {
    slots.forEach(sl => {
      if (sl.buildLocked || sl.profLocked) return;
      sl.primary = 'Random'; sl.secondary = 'Random'; sl.preferred = '';
      sl.profSource = 'random';
      sl.locked = parseLocks(sl.locked).filter(l => { const sk = (window.GW_SKILLS || []).find(x => x.n === l.n); return sk && sk.p === 'Common'; });
    });
    persistSession();
    renderSlots();
    const st = $('#status');
    if (st) { st.className = 'status'; st.textContent = 'All unlocked members set to Random / Random. Press Generate when you are ready.'; }
  });
  // Keep only the skill locks the slot's professions can still use.
  function keepLegalSkillLocks(i) {
    const allow = new Set([slots[i].primary, slots[i].secondary, 'Common']);
    const skills = window.GW_SKILLS || [];
    slots[i].locked = parseLocks(slots[i].locked).filter(l => { const sk = skills.find(x => x.n === l.n); return sk && (allow.has(sk.p) || allow.has('Random')); });
  }
  const freshSeed = () => (typeof E.hiddenSeed === "function" ? E.hiddenSeed() : ((Math.random() * 2 ** 31) | 0));
  // 🎲 one member: legal draw of primary, secondary and main attribute (same rules as Random).
  function rollMember(i) {
    const sl = slots[i]; if (!sl || sl.buildLocked || sl.profLocked) return;
    const d = E.drawMemberSetup(currentSpec(), i, freshSeed(), settings());
    sl.primary = d.primary; sl.secondary = d.secondary; sl.preferred = d.preferred || '';
    sl.profSource = 'random';
    keepLegalSkillLocks(i);
    persistSession();
    renderSlots();
  }
  // 🔒 keeps the current dropdown values, including Random. Locking Random does
  // not pick a concrete profession — each Generate / Re-roll still rolls fresh.
  // Locking a concrete value keeps that value. Build-lock also never resolves Random.
  function toggleProfLock(i) {
    const sl = slots[i]; if (!sl || sl.buildLocked) return;
    sl.profLocked = !sl.profLocked;
    persistSession();
    renderSlots();
  }
  $('#slots').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.dice != null) rollMember(+b.dataset.dice);
    if (b.dataset.diceGen != null) {
      // v420.69.49: 🎲▶ rolls this member's professions and re-rolls only this
      // member; the rest of the party stays. Before the first Generate (or after
      // the party size changed) there is no party to keep, so it builds them all.
      const di = +b.dataset.diceGen;
      rollMember(di);
      if (result && result.members && result.members.length === slots.length && result.members[di]) run({ members: result.members, allegiance: result.allegiance, reroll: di });
      else run(null);
    }
    if (b.dataset.plock != null) toggleProfLock(+b.dataset.plock);
  });
  $('#slots').addEventListener('change', e => {
    const t = e.target, i = +t.dataset.i;
    if (t.type === 'checkbox') slots[i][t.dataset.k] = t.checked;
    else slots[i][t.dataset.k] = t.value;
    if (t.dataset.k === 'wantedRole') slots[i].roleSource = 'user';
    if (t.dataset.k === 'primary' || t.dataset.k === 'secondary') {
      slots[i].profSource = (t.dataset.k === 'primary' && t.value === 'Random') ? 'random' : 'user';
    }
    if (t.dataset.k === 'primary' && t.value !== 'Random' && slots[i].secondary === t.value) slots[i].secondary = 'None';
    if (t.dataset.k === 'primary' || t.dataset.k === 'secondary') {
      slots[i].preferred = ''; // reset if professions change
      slots[i].buildLocked = false;
      const allow = new Set([slots[i].primary, slots[i].secondary, 'Common']);
      const skills = window.GW_SKILLS || [];
      slots[i].locked = parseLocks(slots[i].locked).filter(l => {
        const sk = skills.find(x => x.n === l.n);
        return sk && allow.has(sk.p);
      });
    }
    renderSlots();
    persistSession();
  });
  const setupPanel = document.getElementById('setup');
  if (setupPanel && !setupPanel.getAttribute('data-persist-wired')) {
    setupPanel.setAttribute('data-persist-wired', '1');
    setupPanel.addEventListener('change', () => { try { persistSession(); } catch (e) { /* storage off */ } });
  }
  function setPartySize(n) {
    size = Math.max(1, Math.min(8, n | 0 || 1));
    if (teamNeeds && teamNeeds.preset && teamNeeds.preset !== 'Custom' && TEAM_NEED_PRESETS[teamNeeds.preset]) {
      const scaled = presetNeeds(teamNeeds.preset);
      if (scaled) teamNeeds = cloneNeeds(Object.assign({ preset: teamNeeds.preset, heroAI: teamNeeds.heroAI, favorAoe: teamNeeds.favorAoe }, scaled));
    }
    if (teamNeeds) capNeedsToSize(); // 12-11: no member row asks for more members than the party has
    syncHiddenMins();
    renderSlots();
    renderTeamNeeds();
    try { persistSession(); } catch (e) { /* storage off */ } // 12-11: party size is kept even before the first Generate
  }
  $('#sizes').addEventListener('click', e => { if (e.target.dataset.size) setPartySize(+e.target.dataset.size); });
  $('#customSize').addEventListener('change', e => { setPartySize(+e.target.value || 1); });
  const TEAM_NEED_PRESETS = (E && E.TEAM_NEED_PRESETS) || {};
  // [v420.69.32] Reset button: every generation setting back to its default, all locks cleared.
  // NB-14 (420.69.39): restored to the pre-NB-10 behavior (the party on screen is left as it is, not marked stale); Start fresh removed.
  // Layout, results, history and favorites are untouched.
  function resetGenerationSettings() {
    size = 8;
    slots = Array.from({ length: 8 }, emptySlot);
    if (slots[0]) slots[0].allowPveOnly = true;
    teamNeeds = offNeeds(); // 12-11: Reset turns every Team Need off (style Custom); a new install still opens on Balanced Hero Team
    if ($('#secMod')) $('#secMod').checked = true;
    if ($('#heroLimits')) $('#heroLimits').checked = false;
    if ($('#pets')) $('#pets').checked = false;
    if ($('#insignias')) $('#insignias').value = 'classic';
    if ($('#hardMode')) $('#hardMode').checked = false;
    if ($('#noRepeatElites')) $('#noRepeatElites').checked = false;
    if ($('#allegiance')) $('#allegiance').value = '';
    // the Never Use list is a personal list (skills not unlocked), so Reset keeps it
    syncHiddenMins();
    renderSlots();
    renderTeamNeeds();
    if (typeof render === 'function' && result) render();
    persistSession();
    const st = $('#status');
    if (st) { st.className = 'status'; st.textContent = 'Settings reset to defaults.'; }
  }
  const resetSettingsBtn = document.getElementById('resetSettings');
  if (resetSettingsBtn) resetSettingsBtn.addEventListener('click', resetGenerationSettings);
  function presetNeeds(name) {
    if (name === 'Custom' || !TEAM_NEED_PRESETS[name]) return null;
    if (typeof E.scaledPresetNeeds === 'function') return E.scaledPresetNeeds(name, size);
    return JSON.parse(JSON.stringify(TEAM_NEED_PRESETS[name]));
  }
  // 420.69.49 (AMG): picking a team style no longer writes its professions and roles into the party slots. The slots
  // stay on Random and the style still shapes every Generate: the engine draws the style's builds for Random slots
  // at Generate time (applyPresetIdentities). A slot the user set, or locked, is never touched. Any slot an older
  // version stamped with a style's pick goes back to Random here too.
  function clearPresetStamps() {
    slots.forEach(sl => {
      if (!sl || sl.buildLocked) return;
      if (sl.profSource === 'preset' && !sl.profLocked) { sl.primary = 'Random'; sl.secondary = 'Random'; sl.profSource = 'random'; }
      if (sl.roleSource === 'preset') { sl.wantedRole = 'random'; sl.roleSource = 'user'; }
    });
  }
  function applyPresetToSlots(name) {
    clearPresetStamps();
  }

  // Team Needs rows (12-11). Labels, hints and what each row counts (members, skills or combos) come from the engine,
  // so the screen and the generator always agree. Member rows stop at the party size; skill and combo rows at 12.
  const NEED_DEFS = (E && typeof E.teamNeedDefs === 'function') ? E.teamNeedDefs() : {};
  const NEED_SKILL_MAX = (E && E.NEED_SKILL_MAX) || 12;
  const needSpec = key => Object.assign({ key, label: key, hint: '', unit: 'members', exact: false }, NEED_DEFS[key] || {});
  const NEED_REQS = ['healers', 'protectors', 'condRemoval', 'hexRemoval', 'hardRes', 'forceUA'].map(needSpec);
  const NEED_MIX = [
    { key: 'physical', label: 'Physical' },
    { key: 'caster', label: 'Caster Damage' },
    { key: 'conditions', label: 'Conditions' },
    { key: 'hexes', label: 'Hexes' },
    { key: 'spirits', label: 'Spirits' },
    { key: 'minions', label: 'Minions' }
  ];
  // 420.69.49: Team Combos is no longer offered (a saved count is dropped, so it never applies unseen).
  const NEED_ADV = ['meleePhysical', 'rangedPhysical', 'interrupts', 'snares', 'speed', 'energy', 'enchantmentRemoval', 'damageProtection', 'healingSupport', 'selfSufficient'].filter(k => k !== 'selfSufficient' || NEED_DEFS[k]).map(needSpec);
  const ADV_KEYS = NEED_ADV.map(x => x.key);
  // 420.69.49 (AMG): every row that counts members sits in the Members section; rows that count skills get their own
  // Skills section. The saved data keeps its old shape (damage / advanced), only the screen groups change.
  const NEED_MEMBER_GRID = NEED_MIX.map(x => Object.assign(needSpec(x.key), { label: x.label, group: 'damage' }))
    .concat(NEED_ADV.filter(x => x.unit === 'members').map(x => Object.assign({}, x, { group: 'advanced' })));
  const NEED_SKILL_ROWS = NEED_ADV.filter(x => x.unit !== 'members');
  const SKILL_KEYS = NEED_SKILL_ROWS.map(x => x.key);
  function needMax(key) {
    const d = needSpec(key);
    if (key === 'forceUA') return Math.max(0, size - 1); // never on the player
    return d.unit === 'members' ? size : NEED_SKILL_MAX;
  }
  function cloneNeeds(src) {
    const d = src.damage || {}, a = src.advanced || {};
    const adv = {};
    ADV_KEYS.forEach(k => { adv[k] = a[k] | 0; });
    return {
      preset: src.preset || 'Custom',
      healers: src.healers | 0, protectors: src.protectors | 0, hardRes: src.hardRes | 0, forceUA: src.forceUA | 0,
      condRemoval: src.condRemoval | 0, hexRemoval: src.hexRemoval | 0,
      damage: { physical: d.physical | 0, caster: d.caster | 0, conditions: d.conditions | 0, hexes: d.hexes | 0, spirits: d.spirits | 0, minions: d.minions | 0 },
      advanced: adv,
      heroAI: !!src.heroAI, favorAoe: !!src.favorAoe
    };
  }
  // A member row asked higher than the party allows is lowered to the party size (Custom keeps its numbers otherwise).
  function capNeedsToSize() {
    ['healers', 'protectors', 'condRemoval', 'hexRemoval', 'hardRes', 'forceUA'].forEach(k => { teamNeeds[k] = Math.min(teamNeeds[k] | 0, needMax(k)); });
    NEED_MIX.forEach(x => { teamNeeds.damage[x.key] = Math.min(teamNeeds.damage[x.key] | 0, size); });
    ADV_KEYS.forEach(k => { teamNeeds.advanced[k] = Math.min(teamNeeds.advanced[k] | 0, needMax(k)); });
  }
  // The default a new install starts with: Balanced Hero Team sized for the party. Reset turns everything off instead.
  const DEFAULT_PRESET = 'Balanced Hero Team';
  function offNeeds() {
    return cloneNeeds({ preset: 'Custom', damage: {}, advanced: {}, heroAI: false, favorAoe: false });
  }
  function defaultNeeds() {
    return cloneNeeds(Object.assign({ preset: DEFAULT_PRESET }, presetNeeds(DEFAULT_PRESET) || TEAM_NEED_PRESETS[DEFAULT_PRESET] || {}));
  }
  let teamNeeds = defaultNeeds();
  function currentTeamNeeds() { return cloneNeeds(teamNeeds); }
  function syncHiddenMins() {
    const set = (id, v) => { const el = $(id); if (el) el.value = v | 0; };
    set('#minHealers', teamNeeds.healers);
    set('#minProtectors', teamNeeds.protectors);
    set('#minCond', teamNeeds.condRemoval);
    set('#minRes', teamNeeds.hardRes);
    set('#minMMs', teamNeeds.damage.minions);
  }
  function saveNeeds() { try { persistSession(); } catch (e) { /* storage off */ } }
  function applyNeedPreset(name, user) {
    if (name !== 'Custom' && TEAM_NEED_PRESETS[name]) {
      teamNeeds = cloneNeeds(Object.assign({ preset: name, heroAI: teamNeeds.heroAI, favorAoe: teamNeeds.favorAoe }, presetNeeds(name) || TEAM_NEED_PRESETS[name]));
      applyPresetToSlots(name);
      renderSlots();
    } else if (user) {
      teamNeeds.preset = 'Custom';
    } else {
      teamNeeds.preset = name || 'Custom';
    }
    syncHiddenMins();
    renderTeamNeeds();
    saveNeeds();
  }
  function stepperHTML(group, key, val, max, label) {
    const nm = esc(label || key);
    return `<div class="stepper" data-group="${group}" data-key="${key}"><button type="button" data-step="-1" aria-label="Decrease ${nm}"${val <= 0 ? ' disabled' : ''}>−</button><span aria-label="${nm}: want ${val}">${val}</span><button type="button" data-step="1" aria-label="Increase ${nm}"${val >= max ? ' disabled' : ''}>+</button></div>`;
  }
  const UNIT_WORD = { members: ['member', 'members'], skills: ['skill', 'skills'], combos: ['combo', 'combos'] };
  const unitWord = (u, n) => (UNIT_WORD[u] || UNIT_WORD.members)[n === 1 ? 0 : 1];
  // Met / Not Met / Too many (exact rows), from the engine's own verdict.
  function needFlag(it) {
    if (!it || it.need <= 0) return '';
    if (it.over) return '<span class="flag warn">Too many</span>';
    return `<span class="flag${it.ok ? '' : ' no'}">${it.ok ? 'Met' : 'Not Met'}</span>`;
  }
  let openNeed = null; // the row whose "who covers it" line is open
  function memberName(i) {
    const m = result && result.members && result.members[i];
    const who = i === 0 ? 'Player' : 'Hero ' + i;
    return m ? who + ' (' + (E.ABBR && E.ABBR[m.primary] || m.primary) + '/' + (m.secondary && m.secondary !== 'None' ? (E.ABBR && E.ABBR[m.secondary] || m.secondary) : 'x') + ')' : who;
  }
  function needDetail(spec, it) {
    if (!result || !result.members || typeof E.needContributors !== 'function') return '';
    const who = E.needContributors(result.members, spec.key);
    const u = spec.unit || 'members';
    const list = who.length ? who.map(w => esc(memberName(w.i)) + (u === 'members' ? '' : ' · ' + w.n + ' ' + unitWord(u === 'combos' ? 'combos' : 'skills', w.n))).join(', ') : 'nobody in this party';
    let why = '';
    if (it && it.need > 0 && it.over) why = `<br><b>${it.have - it.need} more than asked.</b> This row is an exact count. Generate again, or raise the count to ${it.have}.`;
    else if (it && it.need > 0 && !it.ok) why = `<br><b>Short by ${it.need - it.have} ${unitWord(u, it.need - it.have)}.</b> Generate again, lower the count, or free a locked or hand-picked member so the generator can change it.`;
    return `<div class="need-who" role="note"><b>Covered by:</b> ${list}${why}</div>`;
  }
  function highlightNeedMembers() {
    document.querySelectorAll('.need-hl').forEach(el => el.classList.remove('need-hl'));
    if (!openNeed || !result || !result.members || typeof E.needContributors !== 'function') return;
    E.needContributors(result.members, openNeed).forEach(w => document.querySelectorAll(`.trow[data-member="${w.i}"], .card[data-member="${w.i}"]`).forEach(el => el.classList.add('need-hl')));
  }
  function needRow(spec, group, val, it, known) {
    const max = group === 'damage' ? size : needMax(spec.key);
    const have = known && it ? it.have : null;
    const u = spec.unit || 'members';
    // UI: compact count (have/want, e.g. 3/3) instead of "Have N" + "Want"; off rows (want 0) show "has N".
    // 12-11: an off row says "has N" so the party's count is never read as the setting (Spirits "2" beside a 0).
    const haveEl = have == null ? '' : `<span class="have${val > 0 ? '' : ' has'}" title="Party has ${have}${val > 0 ? ' of ' + val : ''}">${val > 0 ? have + '/' + val : 'has ' + have}</span>`;
    const tag = (spec.exact ? 'Exact' : 'At least') + ' · ' + unitWord(u, 2);
    const open = openNeed === spec.key && known;
    return `<div class="req${val > 0 ? '' : ' off'}${open ? ' open' : ''}" data-need="${spec.key}"${known ? ` tabindex="0" role="button" aria-expanded="${open ? 'true' : 'false'}" title="Tap to see who covers this"` : ''}>
      <div class="req-main"><div><b>${esc(spec.label)}</b><span class="unit">${esc(tag)}</span></div>
      <div class="stat">${needFlag(it)}${haveEl}${stepperHTML(group, spec.key, val, max, spec.label)}</div></div>
      <small class="req-hint">${esc(spec.hint)}</small>
      ${open ? needDetail(spec, it) : ''}</div>`;
  }
  function renderTeamNeeds() {
    const box = $('#teamNeeds'); if (!box) return;
    document.querySelectorAll('#needPresets [data-preset]').forEach(b => b.classList.toggle('on', b.dataset.preset === teamNeeds.preset));
    const moreBtn = document.getElementById('needPresetMore');
    const inMore = !!(E.MORE_PRESETS && E.MORE_PRESETS.includes(teamNeeds.preset));
    if (moreBtn) { moreBtn.classList.toggle('on', inMore); moreBtn.textContent = inMore ? 'More: ' + teamNeeds.preset : 'More'; }
    const help = $('#needHelp');
    const presetHelp = TEAM_NEED_PRESETS[teamNeeds.preset] && TEAM_NEED_PRESETS[teamNeeds.preset].help;
    const fullHelp = presetHelp || 'Set the counts you want. Generate will try to meet them.';
    if (help) {
      const first = (fullHelp.match(/^.*?[.!?](\s|$)/) || [fullHelp])[0].trim();
      help.innerHTML = presetHelp && first.length < fullHelp.length - 2
        ? `<details class="help-more"><summary>${esc(first)} <span class="more-lnk">More about this style</span></summary><span>${esc(fullHelp.slice(first.length).trim())}</span></details>`
        : esc(fullHelp);
    }
    const cov = result && E.teamNeedsCoverage ? E.teamNeedsCoverage(result.members, teamNeeds, true) : null;
    const itemOf = key => cov ? cov.items.find(x => x.key === key) : null;
    const reqs = $('#needReqs');
    if (reqs) reqs.innerHTML = NEED_REQS.map(spec => needRow(spec, 'root', teamNeeds[spec.key] | 0, itemOf(spec.key), !!cov)).join('');
    const mix = $('#needMix');
    if (mix) mix.innerHTML = `<span class="lbl">Damage and support <small>members</small></span><div class="mix-grid">${NEED_MEMBER_GRID.map(spec => {
      const it = itemOf(spec.key), val = (spec.group === 'damage' ? teamNeeds.damage[spec.key] : teamNeeds.advanced[spec.key]) | 0;
      const open = openNeed === spec.key && !!cov;
      const tapAttrs = cov ? ` tabindex="0" role="button" aria-expanded="${open ? 'true' : 'false'}"` : '';
      return `<div class="mix-item${val > 0 ? '' : ' off'}${open ? ' open' : ''}" data-need="${spec.key}"${tapAttrs} title="${esc(spec.hint + (cov ? ' Tap to see who covers this.' : ''))}"><span>${esc(spec.label)}</span><div class="stat">${needFlag(it)}${cov && it ? `<span class="have${val > 0 ? '' : ' has'}" title="Party has ${it.have}${val > 0 ? ' of ' + val : ''}">${val > 0 ? it.have + '/' + val : 'has ' + it.have}</span>` : ''}${stepperHTML(spec.group, spec.key, val, size, spec.label)}</div></div>${open ? `<div class="mix-who">${needDetail(spec, it)}</div>` : ''}`;
    }).join('')}</div>`;
    const adv = $('#needAdvReqs');
    if (adv) adv.innerHTML = NEED_SKILL_ROWS.map(spec => needRow(spec, 'advanced', teamNeeds.advanced[spec.key] | 0, itemOf(spec.key), !!cov)).join('');
    const hai = $('#heroAI'), fao = $('#favorAoe');
    if (hai) { hai.classList.toggle('on', teamNeeds.heroAI); hai.setAttribute('aria-pressed', teamNeeds.heroAI ? 'true' : 'false'); }
    if (fao) { fao.classList.toggle('on', teamNeeds.favorAoe); fao.setAttribute('aria-pressed', teamNeeds.favorAoe ? 'true' : 'false'); }
    let text = '';
    if (cov) {
      const asked = cov.items.filter(x => x.need > 0), miss = asked.filter(x => !x.ok);
      if (!asked.length) text = 'No Team Needs are set.';
      else if (!miss.length) text = 'All ' + asked.length + ' Team Need' + (asked.length === 1 ? ' is' : 's are') + ' met.';
      else text = (asked.length - miss.length) + ' of ' + asked.length + ' Team Needs met. ' + (miss.some(x => x.over) ? 'Check: ' : 'Not met: ') + miss.map(x => x.label + (x.over ? ' (too many)' : '')).join(', ') + '. Generate again or change a count.';
      const advDet = document.getElementById('needAdvanced');
      if (advDet && miss.some(x => SKILL_KEYS.includes(x.key))) advDet.open = true;
    }
    ['needMetLine', 'needMetPin'].forEach(id => {
      const line = document.getElementById(id);
      if (!line) return;
      if (!text) { line.hidden = true; line.textContent = ''; }
      else { line.hidden = false; line.textContent = text; }
    });
    highlightNeedMembers();
  }
  function updateNeedMeters(ms) { renderTeamNeeds(); }
  function bumpNeed(group, key, delta) {
    const clamp = (v, max) => Math.max(0, Math.min(max, (v | 0) + delta));
    if (group === 'root') teamNeeds[key] = clamp(teamNeeds[key], needMax(key));
    else if (group === 'damage') teamNeeds.damage[key] = clamp(teamNeeds.damage[key], size);
    else if (group === 'advanced') teamNeeds.advanced[key] = clamp(teamNeeds.advanced[key], needMax(key));
    teamNeeds.preset = 'Custom';
    syncHiddenMins();
    renderTeamNeeds();
    saveNeeds();
  }
  function wireTeamNeeds() {
    const box = $('#teamNeeds'); if (!box) return;
    box.addEventListener('click', e => {
      if (e.target.closest('#needPresetMore')) { openNeedMore(); return; }
      const pre = e.target.closest('[data-preset]');
      if (pre) { applyNeedPreset(pre.dataset.preset, pre.dataset.preset === 'Custom'); return; }
      const st = e.target.closest('[data-step]');
      if (st) {
        const wrap = st.closest('.stepper');
        bumpNeed(wrap.dataset.group, wrap.dataset.key, +st.dataset.step);
        return;
      }
      // 12-11: these two change how bars are built, not any count, so the chosen style stays selected.
      if (e.target.id === 'heroAI') { teamNeeds.heroAI = !teamNeeds.heroAI; renderTeamNeeds(); saveNeeds(); return; }
      if (e.target.id === 'favorAoe') { teamNeeds.favorAoe = !teamNeeds.favorAoe; renderTeamNeeds(); saveNeeds(); return; }
      const row = e.target.closest('.req[data-need][role="button"], .mix-item[data-need][role="button"]');
      if (row && !e.target.closest('.stepper') && !e.target.closest('.need-who')) { openNeed = openNeed === row.dataset.need ? null : row.dataset.need; renderTeamNeeds(); }
    });
    box.addEventListener('keydown', e => {
      const row = e.target.closest('.req[data-need][role="button"], .mix-item[data-need][role="button"]');
      if (row && e.target === row && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openNeed = openNeed === row.dataset.need ? null : row.dataset.need; renderTeamNeeds(); const again = box.querySelector(`[data-need="${row.dataset.need}"][role="button"]`); if (again) again.focus(); }
    });
    syncHiddenMins();
    renderTeamNeeds();
    const hidden = document.getElementById('minHealers') && document.getElementById('minHealers').closest('[hidden]');
    if (hidden && !hidden.dataset.wired) {
      hidden.dataset.wired = '1';
      hidden.addEventListener('input', () => {
        teamNeeds.healers = num('#minHealers', 8);
        teamNeeds.protectors = num('#minProtectors', 8);
        teamNeeds.condRemoval = num('#minCond', size);
        teamNeeds.hardRes = num('#minRes', 8);
        teamNeeds.damage.minions = num('#minMMs', 4);
        teamNeeds.preset = 'Custom';
        renderTeamNeeds();
      });
    }
    window.__applyTeamNeeds = function (spec) {
      if (spec === 'zero') {
        teamNeeds = offNeeds();
      } else if (spec && typeof spec === 'object') {
        teamNeeds = cloneNeeds(Object.assign({}, teamNeeds, spec));
      }
      syncHiddenMins();
      renderTeamNeeds();
      return currentTeamNeeds();
    };
  }
  function playGuideHTML(m) {
    const lines = (E.playGuide && E.playGuide(m)) || [];
    if (!lines.length) return '';
    return `<ol class="play-guide">${lines.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`;
  }
    function copyAllCodes(btn) {
    if (!result || !result.members) return;
    const text = result.members.map((m, i) => {
      if (!m || !m.code) return '';
      const abbr = (E.ABBR[m.primary] || '?') + '/' + (m.secondary === 'None' || !m.secondary ? 'x' : (E.ABBR[m.secondary] || '?'));
      const role = (typeof E.roleLabelOf === 'function' ? E.roleLabelOf(m) : (m.role || '')).toLowerCase();
      return 'm' + (i + 1) + ' ' + abbr + (role ? ' ' + role : '') + ': ' + m.code;
    }).filter(Boolean).join('\n');
    copy(text, btn || document.querySelector('.copyAll'));
  }
  function renderSkillsPane() {
    const pane = $('#skillsPane'); if (!pane) return;
    if (!pane.dataset.ready) {
      pane.innerHTML = `<h3>Skills</h3>
        <div class="filters">
          <input id="skSearch" type="search" placeholder="Search skills" aria-label="Search skills">
          <div class="optgrid">
            <select id="skProf" aria-label="Profession"><option value="">All Professions</option></select>
            <select id="skAttr" aria-label="Attribute"><option value="">All Attributes</option></select>
            <label class="inline"><input id="skElite" type="checkbox"> Elite Only</label>
          </div>
          <textarea id="tplImport" rows="2" placeholder="Paste a skill template code"></textarea>
          <div class="fav-tools">
            <select id="tplTarget" aria-label="Import onto party member"></select>
            <button type="button" id="tplApply">Import And Lock</button>
          </div>
        </div>
        <div id="skList"></div>`;
      const profs = ['Warrior','Ranger','Monk','Necromancer','Mesmer','Elementalist','Assassin','Ritualist','Paragon','Dervish'];
      $('#skProf').innerHTML += profs.map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('');
      pane.dataset.ready = '1';
      pane.addEventListener('input', e => { if (['skSearch','skProf','skAttr','skElite'].includes(e.target.id)) fillSkillList(); });
      pane.addEventListener('change', e => { if (['skProf','skAttr','skElite'].includes(e.target.id)) { if (e.target.id === 'skProf') fillAttrOptions(); fillSkillList(); } });
      $('#tplApply').onclick = importAndLock;
    }
    $('#tplTarget').innerHTML = Array.from({ length: size }, (_, i) => `<option value="${i}">${esc(memberSlotLabel ? memberSlotLabel(i) : ('Party member ' + (i + 1)))}</option>`).join('');
    fillAttrOptions();
    fillSkillList();
  }
  function fillAttrOptions() {
    const sel = $('#skAttr'); if (!sel) return;
    const keep = sel.value;
    const prof = ($('#skProf') && $('#skProf').value) || '';
    const attrs = new Set();
    const list = (window.GW_SKILLS || []).filter(s => !E.isBanned(s));
    list.forEach(s => { if ((!prof || s.p === prof) && s.a) attrs.add(s.a); });
    sel.innerHTML = '<option value="">All Attributes</option>' + [...attrs].sort().map(a => `<option value="${esc(a)}">${esc(a)}</option>`).join('');
    if ([...attrs].includes(keep)) sel.value = keep;
  }
  function fillSkillList() {
    const box = $('#skList'); if (!box) return;
    const q = (($('#skSearch') && $('#skSearch').value) || '').trim().toLowerCase();
    const prof = ($('#skProf') && $('#skProf').value) || '';
    const attr = ($('#skAttr') && $('#skAttr').value) || '';
    const elite = $('#skElite') && $('#skElite').checked;
    let list = (window.GW_SKILLS || []).filter(s => !E.isBanned(s));
    if (q) list = list.filter(s => (s.n || '').toLowerCase().includes(q) || (s.p || '').toLowerCase().includes(q) || (s.a || '').toLowerCase().includes(q));
    if (prof) list = list.filter(s => s.p === prof);
    if (attr) list = list.filter(s => s.a === attr);
    if (elite) list = list.filter(s => s.e);
    list = list.slice().sort((a, b) => a.n.localeCompare(b.n)).slice(0, 200);
    box.innerHTML = list.map(s => `<div class="skrow"><img src="${esc(s.i)}" alt="${esc(s.n)}"><div class="meta"><b>${esc(s.n)}</b><span>${esc(s.t)}${s.a ? ' · ' + esc(s.a) : ''}${s.p ? ' · ' + esc(s.p) : ''}${s.e ? ' · Elite' : ''}</span></div></div>`).join('') || '<p class="need-help">No skills match these filters.</p>';
  }
  function importAndLock() {
    const code = (($('#tplImport') && $('#tplImport').value) || '').trim();
    const i = +(($('#tplTarget') && $('#tplTarget').value) || 0);
    const st = $('#status');
    if (!code) { if (st) { st.className = 'status err'; st.textContent = 'Paste a template code first.'; } return; }
    let r;
    try { r = E.importTemplate(code, i, settings()); }
    catch (err) { if (st) { st.className = 'status err'; st.textContent = 'Could not read that template code.'; } return; }
    const m = r.member;
    while (slots.length <= i) slots.push(emptySlot());
    if (i >= size) { size = i + 1; }
    slots[i].primary = m.primary;
    slots[i].secondary = m.secondary || 'None';
    slots[i].preferred = m.preferredMainAttr || '';
    slots[i].locked = (m.bar || []).filter(s => !E.isBanned(s)).map((s, slot) => ({ n: s.n, slot }));
    slots[i].buildLocked = false;
    if (i > 0) slots[i].allowPveOnly = !!(m.allowPveOnly || (m.bar || []).some(s => s.v));
    renderSlots();
    persistSession();
    const where = (typeof memberSlotLabel === 'function' ? memberSlotLabel(i) : ('party member ' + (i + 1)));
    if (result && result.members) {
      const members = result.members.slice();
      while (members.length <= i) members.push(m);
      members[i] = m;
      result.members = members;
      pendingStatusNote = 'Imported onto ' + where + '. Those skills stay locked, and this bar was refined around them.';
      run({ members: result.members, allegiance: result.allegiance, reroll: i });
      return;
    }
    if (st) { st.className = 'status'; st.textContent = 'Imported onto ' + where + '. Those skills stay locked on the next Generate.'; }
  }

  // 420.69.42: every bar shown is remembered (as a skill set, so order doesn't matter) and passed to the generator,
  // so a Generate or Re-roll never hands back a bar you've already seen. Kept on this device only, last 1,000 bars.
  const SEEN_BARS_KEY = 'bakedbar.seenBars.v1';
  let seenBars = (() => { try { const a = JSON.parse(localStorage.getItem(SEEN_BARS_KEY) || '[]'); return Array.isArray(a) ? a.filter(b => Array.isArray(b) && b.length >= 8).slice(-1000) : []; } catch (e) { return []; } })();
  function rememberShownBars() {
    if (result && result.members && !result._stale) {
      const have = new Set(seenBars.map(b => b.slice().sort().join('|')));
      for (const m of result.members) {
        const names = ((m && m.bar) || []).map(s => s && s.n).filter(Boolean);
        if (names.length < 8) continue;
        const k = names.slice().sort().join('|');
        if (!have.has(k)) { have.add(k); seenBars.push(names); }
      }
      if (seenBars.length > 1000) seenBars = seenBars.slice(-1000);
      try { localStorage.setItem(SEEN_BARS_KEY, JSON.stringify(seenBars)); } catch (e) { /* storage blocked or full: still works for this session */ }
    }
    return seenBars.slice();
  }
  const num = (id, max) => Math.max(0, Math.min(max, Math.floor(+$(id).value) || 0));
  const settings = () => ({
    secMod: $('#secMod').checked, heroLimits: $('#heroLimits').checked, pets: $('#pets').checked,
    insignias: $('#insignias').value,
    minimums: { healers: num('#minHealers', 8), protectors: num('#minProtectors', 8), condRemoval: num('#minCond', 16), res: 0, minionMasters: num('#minMMs', 4) },
    teamNeeds: currentTeamNeeds(),
    pools: ALL_POOLS,
    avoidSkills: (result && result.members && !result._stale) ? [...new Set(result.members.flatMap(m => (m && m.bar || []).map(s => s && s.n).filter(Boolean)))] : [],
    avoidBars: rememberShownBars(),
    pinHeroOrder: !!(typeof layoutState !== 'undefined' && layoutState && layoutState.pinHeroOrder),
    // 420.69.49 (AMG): new options
    hardMode: !!($('#hardMode') && $('#hardMode').checked),
    noRepeatElites: !!($('#noRepeatElites') && $('#noRepeatElites').checked),
    allegiance: ($('#allegiance') && $('#allegiance').value) || '',
    neverUse: neverUse.slice(),
  });
  // v420.69-20: always draw from Random, Pre-made and PvXwiki (the old "all three ticked" mix).
  function needsPools() { return true; }
  let poolsPromise = null;
  // data/pools.js is ~1 MB; always loaded because Generate draws from all three sources.
  function loadPools() {
    if (E.poolsLoaded()) return Promise.resolve(true);
    if (poolsPromise) return poolsPromise;
    poolsPromise = new Promise(resolve => {
      const done = () => { try { if (window.GW_POOLS) E.setPools(window.GW_POOLS); } catch (e) { /* bad data */ } resolve(E.poolsLoaded()); };
      if (window.GW_POOLS) return done();
      const sc = document.createElement('script'); sc.src = 'data/pools.js'; sc.async = true;
      sc.onload = done; sc.onerror = () => { poolsPromise = null; resolve(false); };
      document.head.appendChild(sc);
    });
    return poolsPromise;
  }
  // v420.69-20 (t250u): pool source is internal only; cards look like Random cards.

  // Every Generate is a fresh random party (a new internal seed each press); build-locked members are kept (prev).
  let gaWorker = null, gaWorkerReady = null, gaActive = null, pendingStatusNote = '';
  function workerUrl() {
    try { return new URL('ga-worker.js', document.baseURI).href; } catch (e) { return 'ga-worker.js'; }
  }
  function setGaProgress(on, info) {
    const row = document.getElementById('goRow') || document.querySelector('.go-row');
    const bar = document.getElementById('gaBarFill');
    const txt = document.getElementById('gaProgressText');
    const wrap = document.getElementById('gaProgress');
    const cancel = document.getElementById('gaCancel');
    if (row) row.classList.toggle('generating', !!on);
    if (wrap) wrap.hidden = !on;
    if (cancel) cancel.hidden = !on;
    if (!on) {
      if (bar) bar.style.width = '0%';
      if (txt) txt.textContent = '0%';
      return;
    }
    const pct = Math.max(0, Math.min(100, (info && info.pct) != null ? info.pct : 0));
    if (bar) bar.style.width = pct + '%';
    const gen = info && info.gen != null ? ('Generation ' + info.gen + (info.gens != null ? ' of ' + info.gens : '')) : '';
    if (txt) txt.textContent = pct + '%' + (gen ? ' · ' + gen : '');
  }
  // [req 3/4] Primary, secondary, role and main-attribute picks (and a preset's stamped picks) apply only to the
  // generation they were set for: afterwards every unlocked slot is Random again. Every Team Need count (including
  // Resurrection and Force UA on Backline) goes back to 0 and the team-style bubble to Custom. Locks stay: skill locks,
  // the build lock and the profession lock (which keeps that slot's primary / secondary). Hero-AI-Friendly, Favor AoE
  // and the per-hero PvE Skill toggle are settings, not picks, and are left as they are.
  // Only what was used for THIS generation is reset: a pick or need the user changed while it was running is kept for
  // the next one (pickSnap is taken when Generate / Re-roll starts; a restored session has none and resets nothing).
  let pickSnap = null;
  const PICK_KEYS = ['primary', 'secondary', 'profSource', 'preferred', 'wantedRole', 'roleSource'];
  function snapPicks() { pickSnap = { slots: slots.map(sl => JSON.stringify(PICK_KEYS.map(k => sl && sl[k]))), needs: JSON.stringify(teamNeeds) }; }
  function resetPerGenerationPicks() {
    const snap = pickSnap; pickSnap = null;
    if (!snap) return;
    slots.forEach((sl, i) => {
      if (!sl || sl.buildLocked) return;
      if (snap.slots[i] !== JSON.stringify(PICK_KEYS.map(k => sl[k]))) return; // edited during the run: keep for next time
      if (!sl.profLocked) { sl.primary = 'Random'; sl.secondary = 'Random'; sl.profSource = 'random'; }
      sl.preferred = '';
      sl.wantedRole = 'random'; sl.roleSource = 'user';
    });
    if (snap.needs === JSON.stringify(teamNeeds)) teamNeeds = cloneNeeds({ preset: 'Custom', heroAI: teamNeeds.heroAI, favorAoe: teamNeeds.favorAoe });
    syncHiddenMins();
    renderSlots();
    renderTeamNeeds();
  }
  function applyPartyResult(r, ms, st, cancelled) {
    if (r.error) { st.className = 'status err'; st.textContent = r.error; setGaProgress(false); return; }
    if (r.heroOrder && r.heroOrder.length === slots.length) {
      slots = E.applyHeroOrder(slots, r.heroOrder);
    }
    // NB-10 fix 8: a profession padlock on Random pins the pair that was just rolled, so the next
    // Generate keeps it. Hero order is applied first so the lock stays on the same member.
    if (r.members && r.members.length) {
      r.members.forEach((m, i) => {
        const sl = slots[i];
        if (!sl || !sl.profLocked || !m) return;
        if (sl.primary === 'Random' || sl.secondary === 'Random') {
          sl.primary = m.primary;
          sl.secondary = (m.secondary == null ? 'None' : m.secondary);
          if (sl.profSource === 'random') sl.profSource = 'user';
        }
      });
    }
    renderSlots();
    r.stylePreset = runPreset;
    result = r; lastSpec = currentSpec();
    // [v420.69.32] per-generation reset removed: settings persist until changed or Reset is tapped.
    const note = pendingStatusNote; pendingStatusNote = '';
    const took = Math.round(ms);
    st.className = (r.lockIssues && r.lockIssues.length) ? 'status err' : 'status'; // [req 6] a lock that could not be kept is shown as an error
    const sorted = r.heroOrder && r.heroOrder.length > 2 && r.heroOrder.some((v, i) => v !== i) && !(typeof layoutState !== 'undefined' && layoutState && layoutState.pinHeroOrder);
    st.textContent = (cancelled ? 'Cancelled. Best so far in ' : 'Done in ') + took + ' ms. Team score ' + teamText() + '.' + (sorted ? ' Heroes were sorted front to back.' : '') + (r.warnings && r.warnings.length ? ' ' + r.warnings.filter(w => !/hard ?res|resurrection signet/i.test(w)).join(' ') : '') + (note ? ' ' + note : '');
    pendingHistory = !skipHistory;
    skipHistory = false;
    persistSession();
    render();
    setGaProgress(false);
    // [v420.69.41] phones: results are below the setup list, so scroll to them if they're off-screen.
    try {
      const tabs = document.querySelector('.tabs');
      if (tabs && tabs.getBoundingClientRect().top > window.innerHeight * 0.6) {
        const smooth = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        tabs.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
      }
    } catch (e) { /* layout without tabs: nothing to do */ }
  }
  function ensureGaWorker() {
    if (gaWorkerReady) return gaWorkerReady;
    if (typeof Worker === 'undefined') { gaWorkerReady = Promise.resolve(null); return gaWorkerReady; }
    gaWorkerReady = new Promise(resolve => {
      try {
        const w = new Worker(workerUrl());
        let settled = false;
        const fail = () => { if (!settled) { settled = true; try { w.terminate(); } catch (e) {} gaWorker = null; resolve(null); } };
        w.onerror = fail;
        w.onmessage = ev => {
          const msg = ev.data || {};
          if (msg.type === 'ready' && !settled) { settled = true; gaWorker = w; resolve(w); return; }
          if (gaActive && gaActive.onMessage) gaActive.onMessage(msg);
        };
        w.postMessage({ type: 'init', skills: window.GW_SKILLS, pools: window.GW_POOLS || null, ideas: window.GW_IDEAS || null });
        setTimeout(() => { if (!settled) fail(); }, 8000);
      } catch (e) { resolve(null); }
    });
    return gaWorkerReady;
  }
  let gaJobSeq = 0;
  function cancelGenerate() {
    if (!gaActive) return;
    gaActive.cancelled = true;
    if (gaWorker && gaActive.useWorker) {
      try { gaWorker.postMessage({ type: 'cancel' }); } catch (e) {}
    }
  }
  function finishGenerate(r, t0, st, cancelled) {
    gaActive = null;
    const genBtn = document.getElementById('generate');
    if (genBtn) genBtn.disabled = false;
    applyPartyResult(r, performance.now() - t0, st, cancelled);
  }
  function runSyncGenerate(spec, sets, prevArg, t0, st, handle) {
    try {
      const r = E.generateParty(spec, sets, freshSeed(), prevArg, {
        cancelled: () => !!(handle && handle.cancelled),
        onProgress: info => setGaProgress(true, info)
      });
      if (handle.cancelled && !r) {
        gaActive = null;
        const genBtn = document.getElementById('generate');
        if (genBtn) genBtn.disabled = false;
        st.className = 'status';
        st.textContent = result ? 'Cancelled. The previous party was kept.' : 'Cancelled.';
        setGaProgress(false);
        return;
      }
      finishGenerate(r, t0, st, !!(handle && handle.cancelled));
    } catch (err) {
      gaActive = null;
      const genBtn = document.getElementById('generate');
      if (genBtn) genBtn.disabled = false;
      st.className = 'status err';
      st.textContent = String(err && err.message ? err.message : err);
      setGaProgress(false);
    }
  }

  function closeNeedMore() {
    const el = document.getElementById('needMoreBack');
    if (el) el.remove();
  }
  function openNeedMore() {
    closeNeedMore();
    const names = (E.MORE_PRESETS || []);
    const back = document.createElement('div');
    back.id = 'needMoreBack';
    back.className = 'picker-back';
    back.innerHTML = `<div class="picker" role="dialog" aria-modal="true" aria-label="More Team Styles">
      <div class="picker-h"><div><h3>More Team Styles</h3><span class="picker-sub">Each style forces its identity on slots you have not set yourself.</span></div>
      <button type="button" class="el-close" id="needMoreClose">Close</button></div>
      <div class="need-more-chips">${names.map(n => `<button type="button" data-preset="${esc(n)}" class="${teamNeeds.preset === n ? 'on' : ''}">${esc(n)}</button>`).join('')}</div>
    </div>`;
    back.addEventListener('click', ev => {
      if (ev.target === back || ev.target.id === 'needMoreClose') { closeNeedMore(); return; }
      const pre = ev.target.closest('[data-preset]');
      if (pre) { applyNeedPreset(pre.dataset.preset, false); closeNeedMore(); }
    });
    document.body.appendChild(back);
  }
  function closeConflict() {
    const el = document.getElementById('needConflictDlg');
    if (el) el.remove();
  }
  function showConflictDialog(det, onAnyway) {
    closeConflict();
    const msgs = ((det && det.items) || []).map(it => it.message).filter(m => m && !/hard ?res|resurrection signet/i.test(m));
    const text = msgs.join('\n\n') || 'A Team Need cannot be met without changing a manual pick. If you generate now, that need will be shown as Not Met.';
    const back = document.createElement('div');
    back.id = 'needConflictDlg';
    back.className = 'el-dlg';
    back.innerHTML = `<div class="el-panel" role="alertdialog" aria-modal="true" aria-labelledby="needConflictTitle">
      <div class="el-head"><div><b id="needConflictTitle">Team Need Conflict</b></div>
        <button type="button" class="el-close" id="needConflictX" aria-label="Cancel">Close</button></div>
      <div class="conflict-body">${esc(text)}</div>
      <div class="conflict-acts">
        <button type="button" id="needConflictCancel">Cancel</button>
        <button type="button" class="gold" id="needConflictAnyway">Generate Anyway</button>
      </div>
    </div>`;
    const finish = anyway => { closeConflict(); if (anyway && onAnyway) onAnyway(); };
    back.addEventListener('click', ev => {
      if (ev.target === back || ev.target.id === 'needConflictCancel' || ev.target.id === 'needConflictX') finish(false);
      else if (ev.target.id === 'needConflictAnyway') finish(true);
    });
    document.body.appendChild(back);
    const c = document.getElementById('needConflictCancel'); if (c) c.focus();
  }
  function moveHero(from, dir) {
    if (!result || !result.members) return;
    const to = from + dir;
    if (from < 1 || to < 1 || to >= result.members.length) return;
    applyHeroReorder(from, to);
    render();
  }

  // [req 8] Both a Resurrection count and Force UA on Backline are set: warn that Generate will try to meet the
  // COMBINED total, with Continue Anyway / Cancel.
  function showResUaDialog(message, onContinue) {
    const old = document.getElementById('resUaDlg'); if (old) old.remove();
    const back = document.createElement('div');
    back.id = 'resUaDlg';
    back.className = 'el-dlg';
    back.innerHTML = `<div class="el-panel" role="alertdialog" aria-modal="true" aria-labelledby="resUaTitle">
      <div class="el-head"><div><b id="resUaTitle">Resurrection + Force UA</b></div>
        <button type="button" class="el-close" id="resUaX" aria-label="Cancel">Close</button></div>
      <div class="conflict-body">${esc(message)}</div>
      <div class="conflict-acts">
        <button type="button" id="resUaCancel">Cancel</button>
        <button type="button" class="gold" id="resUaContinue">Continue Anyway</button>
      </div>
    </div>`;
    const finish = go => { back.remove(); if (go && onContinue) onContinue(); };
    back.addEventListener('click', ev => {
      if (ev.target === back || ev.target.id === 'resUaCancel' || ev.target.id === 'resUaX') finish(false);
      else if (ev.target.id === 'resUaContinue') finish(true);
    });
    document.body.appendChild(back);
    const c = document.getElementById('resUaCancel'); if (c) c.focus();
  }
  let runPreset = ''; // the team style in force when the shown party was generated (for the team plan)
  function run(prev, opts) {
    opts = opts || {};
    if (!opts.resUaOk && (prev == null || prev.reroll == null) && typeof E.resUaCombined === 'function') {
      const cmb = E.resUaCombined(settings());
      if (cmb) { showResUaDialog(cmb.message, () => run(prev, Object.assign({}, opts, { resUaOk: true }))); return; }
    }
    if (!opts.anyway && (prev == null || prev.reroll == null)) {
      const det = (typeof E.detectTeamNeedConflicts === 'function')
        ? E.detectTeamNeedConflicts(currentSpec(), settings())
        : (typeof E.detectHealerProtectorConflict === 'function' ? E.detectHealerProtectorConflict(currentSpec(), settings()) : null);
      if (det && det.hasConflict) {
        const st0 = $('#status');
        if (st0 && !/Generating/.test(st0.textContent || '')) { /* keep */ }
        showConflictDialog(det, () => run(prev, Object.assign({}, opts, { anyway: true })));
        return;
      }
    }
    const st = $('#status'); st.className = 'status'; st.textContent = 'Generating...';
    if (needsPools() && !E.poolsLoaded()) { loadPools().then(() => run(prev, opts)); return; }
    if (gaActive) cancelGenerate();
    // NB-10 fix 15: "Keep my hero order" survives Generate. Do not clear the pin here.
    const spec = currentSpec();
    const prevArg = prev || (result && spec.some(s => s.buildLocked) ? { members: result.members, allegiance: result.allegiance } : null);
    const sets = settings();
    runPreset = (teamNeeds && teamNeeds.preset) || '';
    const handle = { cancelled: false, useWorker: false, onMessage: null, job: ++gaJobSeq };
    gaActive = handle;
    const genBtn = document.getElementById('generate');
    if (genBtn) genBtn.disabled = true;
    setGaProgress(true, { pct: 0, gen: 0, gens: (E.GA && (prevArg && prevArg.reroll != null ? E.GA.rerollGens : E.GA.gens)) || 0 });
    const t0 = performance.now();
    ensureGaWorker().then(w => {
      if (handle.cancelled && !w) { /* fall through to keep previous if sync never started */ }
      if (w && gaActive === handle && !handle.cancelled) {
        handle.useWorker = true;
        handle.onMessage = msg => {
          if (gaActive !== handle) return;
          // v30: the worker runs one job at a time and only sees Cancel after the old job ends, so a superseded
          // job's result arrives first. Drop anything that is not this job's own message.
          if (msg.job !== handle.job) return;
          if (msg.type === 'progress') setGaProgress(true, msg.info || {});
          else if (msg.type === 'result') finishGenerate(msg.result, t0, st, !!(msg.cancelled || handle.cancelled));
          else if (msg.type === 'error') {
            gaActive = null;
            if (genBtn) genBtn.disabled = false;
            st.className = 'status err';
            st.textContent = msg.error || 'Generate failed.';
            setGaProgress(false);
          }
        };
        try {
          w.postMessage({ type: 'generate', job: handle.job, spec: spec, settings: sets, seed: freshSeed(), prev: prevArg });
          return;
        } catch (e) { handle.useWorker = false; }
      }
      if (gaActive === handle) runSyncGenerate(spec, sets, prevArg, t0, st, handle);
    });
  }

  $('#generate').onclick = () => run(null);
  const gaCancelBtn = document.getElementById('gaCancel');
  if (gaCancelBtn) gaCancelBtn.onclick = () => cancelGenerate();
  $('#cards').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.reroll != null) {
      if (b.disabled || (slots[+b.dataset.reroll] && slots[+b.dataset.reroll].buildLocked)) return;
      run({ members: result.members, allegiance: result.allegiance, reroll: +b.dataset.reroll });
    }
    if (b.dataset.copy != null) copy(result.members[+b.dataset.copy].code, b);
    if (b.dataset.save != null) saveOne(+b.dataset.save, b);
    if (b.dataset.fav != null) toggleStarBuild(+b.dataset.fav, b);
    if (b.dataset.buildLock != null) toggleBuildLock(+b.dataset.buildLock);
    if (b.dataset.expand != null) openCardFocus(+b.dataset.expand);
  });
  document.querySelector('.viewbar').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('saveAll') && result) saveAll(b);
    if (b.classList.contains('copyAll') && result) copyAllCodes(b);
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('button.saveAll, button.copyAll, button.star-team');
    if (!b || !result) return;
    if (b.classList.contains('copyAll') && !e.target.closest('.viewbar')) copyAllCodes(b);
  });
  // Team view: Copy / Copy all buttons; a click elsewhere on a row (not an icon) opens that member's build card
  $('#team').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b && b.dataset.moveUp != null) { moveHero(+b.dataset.moveUp, -1); return; }
    if (b && b.dataset.moveDown != null) { moveHero(+b.dataset.moveDown, 1); return; }
    if (b && b.dataset.reroll != null) {
      if (b.disabled || (slots[+b.dataset.reroll] && slots[+b.dataset.reroll].buildLocked)) return;
      { const ri = +b.dataset.reroll; const sl = slots[ri];
        if (sl && sl.keepProfOnReroll && result.members[ri]) {
          sl.primary = result.members[ri].primary;
          sl.secondary = result.members[ri].secondary == null ? 'None' : result.members[ri].secondary;
          if (sl.profSource === 'random') sl.profSource = 'user';
        }
        return run({ members: result.members, allegiance: result.allegiance, reroll: ri }); }
    }
    if (b && b.dataset.copy != null) return copy(result.members[+b.dataset.copy].code, b);
    if (b && b.dataset.save != null) return saveOne(+b.dataset.save, b);
    if (b && b.dataset.buildLock != null) return toggleBuildLock(+b.dataset.buildLock);
    if (b && b.classList.contains('saveAll')) return saveAll(b);
    if (b && b.classList.contains('star-team')) return toggleStarTeam(b);
    if (b || e.target.closest('.sk')) return;
    const row = e.target.closest('.trow'); if (row) openCard(+row.dataset.member);
  });
  $('#team').addEventListener('keydown', e => { const row = e.target.closest('.trow'); if (row && e.target === row && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openCard(+row.dataset.member); } });
  // Party member 1 is always the player; party members 2-8 are always heroes (no plural "player" wording anywhere in the UI).
  function slotLabel(i) { return 'Party member ' + (i + 1) + ' · ' + (i ? 'Hero' : 'Player'); }
  const rowLabel = i => 'Member ' + (i + 1) + ' · ' + (i ? 'Hero' : 'Player');
  const fileSlot = i => E.memberShort(i);
  const profAbbr = m => E.ABBR[m.primary] + '/' + (m.secondary === 'None' ? 'x' : E.ABBR[m.secondary]);
  const realName = (m, i) => (m.name && ![E.memberLabel(i), 'Player 1', 'Hero ' + i].includes(m.name) && !/^(Party member \d+ · (Hero|Player)|Player \d+|Hero \d+)$/.test(m.name) ? m.name : '');
  // Save as skill template files (the game's Templates/Skills folder in Documents): one .txt per build holding just its code.
  // "Save All Builds" makes one zip (store-only, tplzip.js) so it works the same on desktop, mobile and the app.
  const T = window.GWTemplates;
  const tplNames = () => T.dedupe(result.members.map((m, i) => T.fileName(fileSlot(i), E.roleLabelOf(m), profAbbr(m))));
  function download(name, blob) {
    const N = window.GWNative;
    if (N && N.isNative()) return N.saveFile(name, blob);
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; a.style.display = 'none'; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
  }
  function flash(btn, text) {
    const label = btn.dataset.label || (btn.dataset.label = btn.textContent);
    btn.textContent = text; btn.classList.add('copied'); clearTimeout(btn._t);
    btn._t = setTimeout(() => { btn.textContent = label; btn.classList.remove('copied'); }, 1500);
  }
  function saveFail(err) {
    const msg = (err && err.message) ? err.message : String(err);
    const st = $('#status');
    if (st) { st.className = 'status err'; st.textContent = 'Save failed' + (/quota|storage|full|exceeded/i.test(msg) ? ' (storage is off or full): ' : ': ') + msg; }
  }
  function favFail(err) {
    const msg = (err && err.message) ? err.message : String(err || 'storage is off or full');
    const st = $('#status');
    if (st) { st.className = 'status err'; st.textContent = 'Favorite failed' + (/quota|storage|full|exceeded|off/i.test(msg) ? ' (storage is off or full): ' : ': ') + msg; }
  }

  function saveOne(i, btn) {
    const p = download(tplNames()[i], new Blob([result.members[i].code], { type: 'text/plain' }));
    const done = () => { if (btn) flash(btn, 'Saved ✓'); };
    if (p && typeof p.then === 'function') return p.then(done, saveFail);
    done();
  }
  function saveAll(btn) {
    const names = tplNames(), files = result.members.map((m, i) => ({ name: names[i], text: m.code }));
    const p = download(T.zipName(), new Blob([T.zip(files)], { type: 'application/zip' }));
    const done = () => { if (btn) flash(btn, 'Saved ✓'); };
    if (p && typeof p.then === 'function') return p.then(done, saveFail);
    done();
  }
  window.__gwTemplateFiles = () => { const n = tplNames(); return result.members.map((m, i) => ({ name: n[i], text: m.code })); };
  function openCard(i) {
    setView('cards');
    const c = document.querySelectorAll('#cards .card')[i]; if (!c) return;
    c.scrollIntoView({ block: 'start' });
    document.querySelectorAll('#cards .card.flash').forEach(x => x.classList.remove('flash'));
    void c.offsetWidth; c.classList.add('flash'); setTimeout(() => c.classList.remove('flash'), 1800);
  }
  function copy(text, btn) {
    const done = () => flash(btn, 'Copied ✓');
    const N = window.GWNative;
    if (N && N.isNative()) return N.copyText(text).then(done, fallback);
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    function fallback() { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { const st = $('#status'); if (st) { st.className = 'status err'; st.textContent = 'Copy failed. Your browser blocked the clipboard.'; } prompt('Copy this template code:', text); } ta.remove(); }
  }

  function packSettings() { return settings(); }
  function packSlots(withLocks) {
    return slots.map(s => ({
      primary: s.primary,
      secondary: s.secondary,
      preferred: s.preferred || '',
      locked: withLocks ? (s.locked || []).slice() : [],
      buildLocked: !!(withLocks && s.buildLocked),
      profLocked: !!s.profLocked,
      allowPveOnly: !!s.allowPveOnly,
      wantedRole: (!s.wantedRole || s.wantedRole === 'any') ? 'random' : s.wantedRole,
      profSource: s.profSource || 'random',
      roleSource: s.roleSource || 'user',
      keepProfOnReroll: !!s.keepProfOnReroll,
    }));
  }
  function packParty(withLocks) {
    if (!result) return null;
    return {
      members: result.members.map(m => E.snapshotMember(m)),
      allegiance: result.allegiance,
      teamScore: teamValue(),
      teamScoreMax: 10,
      needsMet: result.needsMet != null ? result.needsMet : null,
      needsTotal: result.needsTotal != null ? result.needsTotal : null,
      scoreModel: 'engine-1-10',
      warnings: result.warnings || [],
      settings: packSettings(),
      slots: packSlots(!!withLocks),
    };
  }
  function recordHistory() {
    if (!S || !result) return;
    try { S.pushHistory(packParty(false), { slots: packSlots(false), settings: packSettings() }); }
    catch (e) { /* storage off */ }
  }
  function toggleStarBuild(i, btn) {
    if (!result) return;
    if (!S) { favFail(new Error('storage is off')); return; }
    let on;
    try {
      const m = E.snapshotMember(result.members[i]);
      on = S.toggleBuildFavorite(m, { settings: packSettings() });
    } catch (err) { favFail(err); return; }
    if (btn) { btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); flash(btn, on ? '★ Saved' : '★'); }
    if (document.body.dataset.view === 'favorites') renderFavorites();
  }
  function toggleStarTeam(btn) {
    if (!result) return;
    if (!S) { favFail(new Error('storage is off')); return; }
    let on;
    try {
      on = S.toggleTeamFavorite(packParty(false), { settings: packSettings(), slots: packSlots(false) });
    } catch (err) { favFail(err); return; }
    if (btn) { btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); flash(btn, on ? '★ Saved' : '★ Favorite Team'); }
    if (document.body.dataset.view === 'favorites') renderFavorites();
  }
  function applyPackedSettings(st, slotList) {
    if (st) {
      if (st.secMod != null && $('#secMod')) $('#secMod').checked = !!st.secMod;
      if (st.heroLimits != null && $('#heroLimits')) $('#heroLimits').checked = !!st.heroLimits;
      if (st.pets != null && $('#pets')) $('#pets').checked = !!st.pets;
      if ($('#pinHeroOrder') && typeof layoutState !== 'undefined' && layoutState) $('#pinHeroOrder').checked = !!layoutState.pinHeroOrder;
      if (st.insignias && $('#insignias')) $('#insignias').value = st.insignias;
      if ($('#hardMode')) $('#hardMode').checked = !!st.hardMode;
      if ($('#noRepeatElites')) $('#noRepeatElites').checked = !!st.noRepeatElites;
      if ($('#allegiance')) $('#allegiance').value = (st.allegiance === 'K' || st.allegiance === 'L') ? st.allegiance : '';
      if (Array.isArray(st.neverUse)) setNeverUse(st.neverUse);
      const mins = st.minimums || {};
      const setn = (id, v) => { if ($(id) && v != null) $(id).value = v; };
      setn('#minHealers', mins.healers); setn('#minProtectors', mins.protectors);
      setn('#minCond', mins.condRemoval); setn('#minRes', 0); setn('#minMMs', mins.minionMasters);
      if (st.teamNeeds) {
        teamNeeds = cloneNeeds(st.teamNeeds);
        if (!TEAM_NEED_PRESETS[teamNeeds.preset]) teamNeeds.preset = 'Custom';
      } else if (st.minimums) {
        teamNeeds = cloneNeeds(Object.assign({}, teamNeeds, {
          preset: 'Custom',
          healers: mins.healers | 0, protectors: mins.protectors | 0, hardRes: 0,
          condRemoval: mins.condRemoval | 0, damage: Object.assign({}, teamNeeds.damage, { minions: mins.minionMasters | 0 })
        }));
      }
      syncHiddenMins();
      renderTeamNeeds();
      // v420.69-20: ignore leftover Build pool selections from older saves
    }
    if (slotList && slotList.length) {
      size = slotList.length;
      slots = slotList.map(x => ({ primary: x.primary, secondary: x.secondary || 'None', preferred: x.preferred || '', locked: (x.locked || []).slice(), buildLocked: !!x.buildLocked, profLocked: !!x.profLocked, allowPveOnly: !!x.allowPveOnly, wantedRole: (!x.wantedRole || x.wantedRole === 'any') ? 'random' : x.wantedRole, profSource: x.profSource || (x.primary === 'Random' ? 'random' : 'user'), roleSource: x.roleSource || 'user', keepProfOnReroll: !!x.keepProfOnReroll }));
      clearPresetStamps();
      renderSlots();
    }
    if (teamNeeds) { capNeedsToSize(); syncHiddenMins(); renderTeamNeeds(); } // 12-11: an older save may ask for more members than the party has
  }
  function reopenPacked(rec, asTeam, opts) {
    if (!rec) return;
    applyPackedSettings(rec.settings, rec.slots);
    const keepLocks = !!(opts && opts.keepLocks);
    if (!keepLocks) {
      slots.forEach(s => { s.locked = []; s.buildLocked = false; });
      renderSlots();
    }
    try {
      if (asTeam === false && rec.member) {
        result = E.hydrateParty({ members: [Object.assign({ leader: true }, rec.member)], allegiance: rec.allegiance, teamScore: rec.member.score, settings: rec.settings }, rec.settings);
        lastSpec = currentSpec();
      } else {
        result = E.hydrateParty({ members: rec.members || (rec.member ? [rec.member] : []), allegiance: rec.allegiance, teamScore: rec.teamScore, warnings: rec.warnings, settings: rec.settings }, rec.settings);
        lastSpec = currentSpec();
      }
    } catch (err) {
      const st = $('#status'); if (st) { st.className = 'status err'; st.textContent = 'Could not reopen: ' + (err && err.message ? err.message : err); }
      return;
    }
    skipHistory = true;
    const st = $('#status'); if (st) { st.className = 'status'; st.textContent = 'Reopened saved ' + (asTeam === false ? 'build' : 'team') + '.' + importNote(); if (importNote()) st.className = 'status err'; }
    render();
    setView(asTeam === false ? 'cards' : 'team');
  }
  // Rule warnings on a party built from template codes (reopen / restore): PvE-only skills on a hero, attribute breaks.
  function importNote() {
    const w = ((result && result.warnings) || []).filter(x => /^Rule check:/.test(x));
    return w.length ? ' Warning: ' + w.join(' ') : '';
  }
  function profLine(members) {
    return (members || []).map((m, i) => (i + 1) + ' ' + (E.ABBR[m.primary] || m.primary) + '/' + (m.secondary === 'None' ? 'x' : (E.ABBR[m.secondary] || m.secondary))).join(' · ');
  }
  // NB-14 scoring fix 9: a saved single build shows its build score (1-10); a team shows its average build score
  // out of 10 plus Needs met. Teams saved before 420.69.39 used sum + coverage out of N×10+20 and say so.
  function libScore(rec, members, isBuild) {
    if (isBuild) {
      const m = members[0] || {};
      const v = (typeof m.score === 'number' && m.score >= 1 && m.score <= 10) ? m.score : null;
      return v != null ? `<span class="lib-meta">build score ${esc(Number(v).toFixed(1))}</span>` : '';
    }
    if (rec.teamScore == null) return '';
    if (rec.scoreModel === 'engine-1-10' || rec.teamScoreMax === 10) {
      const nt = rec.needsTotal ? ' · needs met ' + rec.needsMet + '/' + rec.needsTotal : '';
      return `<span class="lib-meta">team score ${esc(Number(rec.teamScore).toFixed(1))} / 10${esc(nt)}</span>`;
    }
    return `<span class="lib-meta" title="Saved before 420.69.39 (old scale: sum of build scores plus coverage). Reopen it to see the new score.">old team score ${esc(fmtScore(rec.teamScore))}</span>`;
  }
  function libItem(rec, kind, opts) {
    opts = opts || {};
    const members = rec.members || (rec.member ? [rec.member] : []);
    const when = S.formatWhen(rec.savedAt || rec.at);
    const title = rec.title || (rec.kind === 'build' || kind === 'build' ? (members[0] && members[0].name) || 'Build' : members.length + '-member team');
    const isBuild = rec.kind === 'build' || kind === 'build';
    const acts = [];
    acts.push(`<button data-reopen="${esc(rec.id)}" data-as="${isBuild ? 'build' : 'team'}">Reopen</button>`);
    if (isBuild && members[0] && members[0].code) acts.push(`<button class="gold" data-copy-code="${esc(members[0].code)}">Copy</button>`);
    if (isBuild && members[0] && members[0].code) acts.push(`<button class="save" data-save-code="${esc(members[0].code)}" data-save-name="${esc((members[0].name || 'Build') + '.txt')}">Save</button>`);
    if (!isBuild && members.length) acts.push(`<button class="save" data-save-team="${esc(rec.id)}">Save all</button>`);
    if (opts.remove) acts.push(`<button data-remove-fav="${esc(rec.id)}">Remove</button>`);
    if (opts.starTeam) acts.push(`<button class="star-team${S.isTeamStarred(members) ? ' on' : ''}" data-hist-star="${esc(rec.id)}">★ Favorite</button>`);
    return `<article class="lib-item" data-id="${esc(rec.id)}">
      <div class="lib-top"><span class="lib-title">${esc(title)}</span>${when ? `<span class="lib-when">${esc(when)}</span>` : ''}${libScore(rec, members, isBuild)}</div>
      <div class="lib-profs">${esc(profLine(members))}</div>
      <div class="lib-acts">${acts.join('')}</div>
    </article>`;
  }
  function favToolsHTML() {
    return `<div class="fav-tools"><button type="button" id="favExport">Export Favorites</button><button type="button" id="favImport">Import Favorites</button><input id="favFile" type="file" accept="application/json,.json" hidden></div>`;
  }
  function wireFavTools(el) {
    const exp = el.querySelector('#favExport'), imp = el.querySelector('#favImport'), file = el.querySelector('#favFile');
    if (exp) exp.onclick = () => {
      if (!S) return;
      const blob = new Blob([S.exportFavorites()], { type: 'application/json' });
      Promise.resolve(download('bakedbar-favorites.json', blob)).catch(saveFail);
    };
    if (imp && file) {
      imp.onclick = () => file.click();
      file.onchange = () => {
        const f = file.files && file.files[0]; file.value = ''; if (!f || !S) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const r = S.importFavorites(String(reader.result));
            renderFavorites();
            const st = $('#status'); if (st) { st.className = 'status'; st.textContent = 'Imported ' + r.added + ' favorite' + (r.added === 1 ? '' : 's') + '.'; }
          } catch (err) {
            const st = $('#status'); if (st) { st.className = 'status err'; st.textContent = 'Could not read that favorites file.'; }
          }
        };
        reader.readAsText(f);
      };
    }
  }
  function renderFavorites() {
    const el = $('#favorites'); if (!el || !S) return;
    const list = S.listFavorites();
    if (!list.length) {
      el.innerHTML = '<div class="lib-head"><h3>Favorites</h3></div>' + favToolsHTML() + '<div class="lib-empty lib-empty-visual"><p>No favorites yet.</p><p>Tap the star on a build card or <b>Favorite Team</b> to save it on this device. Favorites stay until you remove them. Use <b>Export Favorites</b> to back them up or move them to another phone.</p></div>';
      wireFavTools(el);
      return;
    }
    el.innerHTML = `<div class="lib-head"><h3>Favorites</h3><span class="lib-meta">${list.length} saved on this device</span></div>` + favToolsHTML() + list.map(f => libItem(f, f.kind, { remove: true })).join('');
    wireFavTools(el);
  }
  function renderHistory() {
    const el = $('#history'); if (!el || !S) return;
    const list = S.listHistory();
    if (!list.length) {
      el.innerHTML = '<div class="lib-head"><h3>History</h3></div><div class="lib-empty lib-empty-visual"><p>No history yet.</p><p>Generated parties show up here (last 50 on this device).</p></div>';
      return;
    }
    el.innerHTML = `<div class="lib-head"><h3>History</h3><span class="lib-meta">${list.length} of ${S.HIST_MAX}</span><button id="clearHistory">Clear history</button></div>` + list.map(h => libItem(h, 'team', { starTeam: true })).join('');
  }
  function libClick(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'clearHistory') {
      if (!confirm('Clear the generated-party history on this device? Favorites are not removed.')) return;
      S.clearHistory(); renderHistory(); return;
    }
    if (b.dataset.copyCode) return copy(b.dataset.copyCode, b);
    if (b.dataset.saveCode) {
      const p = download(b.dataset.saveName || 'build.txt', new Blob([b.dataset.saveCode], { type: 'text/plain' }));
      const done = () => flash(b, 'Saved ✓');
      if (p && typeof p.then === 'function') return p.then(done, saveFail);
      return done();
    }
    if (b.dataset.saveTeam) {
      const rec = S.getFavorite(b.dataset.saveTeam) || S.getHistory(b.dataset.saveTeam);
      if (!rec || !rec.members) return;
      const names = window.GWTemplates.dedupe(rec.members.map((m, i) => window.GWTemplates.fileName(E.memberShort(i), E.roleLabelOf(m) || 'Build', (E.ABBR[m.primary] || '') + '/' + (m.secondary === 'None' ? 'x' : E.ABBR[m.secondary] || 'x'))));
      const files = rec.members.map((m, i) => ({ name: names[i], text: m.code }));
      const p = download(window.GWTemplates.zipName(), new Blob([window.GWTemplates.zip(files)], { type: 'application/zip' }));
      const done = () => flash(b, 'Saved ✓');
      if (p && typeof p.then === 'function') return p.then(done, saveFail);
      return done();
    }
    if (b.dataset.removeFav) { S.removeFavorite(b.dataset.removeFav); renderFavorites(); return; }
    if (b.dataset.histStar) {
      const rec = S.getHistory(b.dataset.histStar); if (!rec) return;
      const on = S.toggleTeamFavorite(rec, { settings: rec.settings, slots: rec.slots });
      b.classList.toggle('on', on); flash(b, on ? '★ Saved' : '★ Favorite'); return;
    }
    if (b.dataset.reopen) {
      const rec = S.getFavorite(b.dataset.reopen) || S.getHistory(b.dataset.reopen);
      reopenPacked(rec, b.dataset.as !== 'build');
    }
  }

  // Tabs: Team / Build cards / Favorites / History, remembered like the mobile toggle
  function setView(v) {
    if (!['team', 'cards', 'skills', 'favorites', 'history'].includes(v)) v = 'team';
    document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x.dataset.view === v));
    $('#cards').classList.toggle('hidden', v !== 'cards');
    $('#team').classList.toggle('hidden', v !== 'team');
    const fav = $('#favorites'), hist = $('#history'), analysis = $('#analysis'), skills = $('#skillsPane');
    if (fav) fav.classList.toggle('hidden', v !== 'favorites');
    if (hist) hist.classList.toggle('hidden', v !== 'history');
    if (skills) skills.classList.toggle('hidden', v !== 'skills');
    if (analysis) analysis.classList.toggle('hidden', v === 'favorites' || v === 'history' || v === 'skills' || !result);
    document.body.dataset.view = v;
    try { localStorage.setItem('gwTab', v); } catch (e) { /* storage off */ }
    if (v === 'favorites') renderFavorites();
    if (v === 'history') renderHistory();
    if (v === 'skills') renderSkillsPane();
  }
  document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => setView(b.dataset.view));
  setView(localStorage.getItem('gwTab') || 'team');
  // v420.69-28: resizable panes, section/card drag, zoom, persisted layout.
  const LAYOUT_KEY = 'gwLayout';
  const SECTION_IDS = ['party-size', 'party-members', 'options', 'never-use', 'team-needs'];
  const SIDEBAR_MIN = 280;
  const SIDEBAR_DEFAULT = 400;
  const ZOOM_MIN = 90, ZOOM_MAX = 150, ZOOM_STEP = 10;
  const LAYOUT_DEFAULTS = {
    sidebarWidth: SIDEBAR_DEFAULT,
    sidebarCollapsed: false,
    sectionOrder: SECTION_IDS.slice(),
    sectionCollapsed: {},
    pinHeroOrder: false,
    zoom: 100,
    cols: 'auto'
  };
  let layoutState = loadLayout();
  let expandedIndex = null;
  let wideUiWired = false;

  function loadLayout() {
    const out = JSON.parse(JSON.stringify(LAYOUT_DEFAULTS));
    try {
      const raw = localStorage.getItem(LAYOUT_KEY);
      if (raw) Object.assign(out, JSON.parse(raw));
      const cols = localStorage.getItem('gwCols');
      if (cols) out.cols = cols;
    } catch (e) { /* storage off or bad JSON */ }
    if (!Array.isArray(out.sectionOrder)) out.sectionOrder = SECTION_IDS.slice();
    if (!out.sectionCollapsed || typeof out.sectionCollapsed !== 'object') out.sectionCollapsed = {};
    out.zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round((Number(out.zoom) || 100) / ZOOM_STEP) * ZOOM_STEP));
    out.sidebarWidth = Math.max(SIDEBAR_MIN, Number(out.sidebarWidth) || SIDEBAR_DEFAULT);
    out.pinHeroOrder = !!out.pinHeroOrder;
    out.sidebarCollapsed = !!out.sidebarCollapsed;
    return out;
  }
  function saveLayout() {
    try {
      localStorage.setItem(LAYOUT_KEY, JSON.stringify({
        sidebarWidth: layoutState.sidebarWidth,
        sidebarCollapsed: !!layoutState.sidebarCollapsed,
        sectionOrder: layoutState.sectionOrder,
        sectionCollapsed: layoutState.sectionCollapsed,
        pinHeroOrder: !!layoutState.pinHeroOrder,
        zoom: layoutState.zoom,
        cols: layoutState.cols || 'auto'
      }));
    } catch (e) { /* storage off */ }
  }
  function wirePinHeroOrder() {
    const box = $('#pinHeroOrder');
    if (!box || box.getAttribute('data-wired') === '1') return;
    box.setAttribute('data-wired', '1');
    box.checked = !!(layoutState && layoutState.pinHeroOrder);
    box.addEventListener('change', () => {
      if (layoutState) { layoutState.pinHeroOrder = !!box.checked; try { saveLayout(); } catch (e) { /* storage off */ } }
      try { if (typeof persistSession === 'function') persistSession(); } catch (e) { /* */ }
    });
  }
  function isWideUiActive() {
    if (appPlatform() === 'desktop-app') return true;
    if (autoLayout() === 'phone') return false;
    return window.innerWidth >= 760;
  }
  function sectionEl(id) { return document.querySelector('#setup [data-section="' + id + '"]'); }
  function normalizedSectionOrder() {
    const order = [];
    (layoutState.sectionOrder || []).forEach(id => { if (SECTION_IDS.includes(id) && !order.includes(id)) order.push(id); });
    // A section added in a newer version goes right after the one before it in the default order.
    SECTION_IDS.forEach((id, k) => {
      if (order.includes(id)) return;
      const prev = k > 0 ? order.indexOf(SECTION_IDS[k - 1]) : -1;
      order.splice(prev >= 0 ? prev + 1 : order.length, 0, id);
    });
    return order;
  }
  function placeSections(wide) {
    const root = document.getElementById('setupSections');
    const party = document.getElementById('partySetup');
    if (!root || !party) return;
    if (wide) {
      normalizedSectionOrder().forEach(id => {
        const el = sectionEl(id);
        if (el) root.appendChild(el);
      });
    } else {
      const size = sectionEl('party-size');
      if (size) root.insertBefore(size, party);
      if (party.parentElement !== root) root.appendChild(party);
      const opts = sectionEl('options');
      const needs = sectionEl('team-needs');
      if (opts) party.appendChild(opts);
      if (needs) party.appendChild(needs);
    }
  }
  function applySectionCollapsed() {
    SECTION_IDS.forEach(id => {
      const el = sectionEl(id);
      if (!el) return;
      const on = !!(layoutState.sectionCollapsed && layoutState.sectionCollapsed[id]);
      el.classList.toggle('is-collapsed', on);
      const fold = el.querySelector(':scope > .setup-sec-head .sec-fold');
      if (fold) {
        fold.setAttribute('aria-expanded', on ? 'false' : 'true');
        fold.textContent = on ? '▸' : '▾';
        fold.title = on ? 'Expand this section' : 'Collapse this section';
      }
    });
  }
  function sidebarLimits() {
    const w = window.innerWidth || 1200;
    return { min: SIDEBAR_MIN, max: Math.max(SIDEBAR_MIN, Math.floor(w * 0.55)) };
  }
  function applySidebar() {
    const { min, max } = sidebarLimits();
    let w = Math.round(Number(layoutState.sidebarWidth) || SIDEBAR_DEFAULT);
    w = Math.max(min, Math.min(max, w));
    layoutState.sidebarWidth = w;
    document.body.style.setProperty('--sidebar-width', w + 'px');
    document.body.classList.toggle('sidebar-collapsed', !!layoutState.sidebarCollapsed);
    const split = document.getElementById('splitter');
    if (split) {
      split.setAttribute('aria-valuenow', String(w));
      split.setAttribute('aria-valuemax', String(max));
      split.setAttribute('aria-valuemin', String(min));
    }
    const btn = document.getElementById('toggleSidebar');
    if (btn) {
      btn.textContent = layoutState.sidebarCollapsed ? 'Show Setup' : 'Hide Setup';
      btn.title = layoutState.sidebarCollapsed ? 'Show the setup sidebar' : 'Hide the setup sidebar';
    }
    const rail = document.getElementById('showSetupRail');
    if (rail) rail.hidden = !layoutState.sidebarCollapsed;
  }
  function applyZoom() {
    let z = Math.round(Number(layoutState.zoom) || 100);
    z = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round(z / ZOOM_STEP) * ZOOM_STEP));
    layoutState.zoom = z;
    document.body.style.setProperty('--ui-zoom', String(z / 100));
    const val = document.getElementById('zoomVal');
    if (val) val.textContent = z + '%';
  }
  function bumpZoom(delta) {
    if (!document.body.classList.contains('wide-ui')) return;
    layoutState.zoom = (layoutState.zoom || 100) + delta;
    applyZoom();
    saveLayout();
  }
  function applyWideUi() {
    const wide = isWideUiActive();
    document.body.classList.toggle('wide-ui', wide);
    if (!wide) {
      document.body.classList.remove('sidebar-collapsed');
      document.body.style.removeProperty('--sidebar-width');
      document.body.style.removeProperty('--ui-zoom');
      placeSections(false);
      closeCardFocus();
      return;
    }
    placeSections(true);
    applySectionCollapsed();
    applySidebar();
    applyZoom();
    if (layoutState.cols) setCols(layoutState.cols);
    ensureWideUiWired();
  }
  function resetLayout() {
    const cols = 'auto';
    layoutState = JSON.parse(JSON.stringify(LAYOUT_DEFAULTS));
    layoutState.cols = cols;
    try { localStorage.setItem('gwCols', cols); } catch (e) { /* storage off */ }
    saveLayout();
    applyWideUi();
    setCols(cols);
  }
  function closeCardFocus() {
    const box = document.getElementById('cardFocus');
    if (box) { box.hidden = true; box.innerHTML = ''; }
    document.body.classList.remove('card-expanded');
    expandedIndex = null;
  }
  function openCardFocus(i) {
    if (!result || !result.members || !result.members[i]) return;
    const box = document.getElementById('cardFocus');
    if (!box) return;
    expandedIndex = i;
    box.innerHTML = '<div class="card-focus-panel"><button type="button" class="focus-close">Close</button><div class="focus-body"></div></div>';
    const body = box.querySelector('.focus-body');
    const src = document.getElementById('card-' + i);
    if (src) {
      const clone = src.cloneNode(true);
      clone.id = 'card-focus-' + i;
      const exp = clone.querySelector('.card-expand');
      if (exp) exp.remove();
      const drag = clone.querySelector('.card-drag');
      if (drag) drag.remove();
      body.appendChild(clone);
      const origSk = src.querySelectorAll('.sk');
      // 420.69.50: the larger view's skills get the same info box (hover, click to keep open) as the card's.
      clone.querySelectorAll('.sk').forEach((sk, si) => {
        const o = origSk[si]; if (!o) return;
        if (o._tipHTML) sk._tipHTML = o._tipHTML;
        sk.onmouseenter = o.onmouseenter; sk.onmouseleave = o.onmouseleave;
      });
    } else {
      body.innerHTML = card(result.members[i], i);
    }
    box.hidden = false;
    document.body.classList.add('card-expanded');
    const c = box.querySelector('.focus-close');
    if (c) c.focus({ preventScroll: true });
  }
  function applyHeroReorder(from, to) {
    if (!result || !result.members) return;
    if (from === 0 || to === 0 || from === to) return;
    if (typeof E.reorderHeroes !== 'function') return;
    result.members = E.reorderHeroes(result.members, from, to);
    // Default slot labels follow the new position (named heroes keep their names).
    result.members.forEach((m, k) => { if (m && typeof E.memberLabel === 'function' && /^(Party member \d+ · (Hero|Player)|Player \d+|Hero \d+)$/.test(m.name || '')) m.name = E.memberLabel(k); });
    slots = E.reorderHeroes(slots, from, to);
    layoutState.pinHeroOrder = true;
    const pinBox = $('#pinHeroOrder'); if (pinBox) pinBox.checked = true;
    saveLayout();
    try {
      if (typeof E.hydrateParty === 'function') {
        result = E.hydrateParty({
          members: result.members,
          allegiance: result.allegiance,
          teamScore: result.teamScore,
          warnings: result.warnings,
          settings: settings()
        }, settings());
      }
    } catch (err) { /* keep reordered members */ }
    lastSpec = currentSpec();
    persistSession();
    renderSlots();
    render();
    if (expandedIndex != null) openCardFocus(to);
  }
  function bindPointerDrag(el, opts) {
    if (!el || el._gwDrag) return;
    el._gwDrag = true;
    const longMs = 400;
    let st = null, timer = null;
    const clear = () => { if (timer) { clearTimeout(timer); timer = null; } };
    const end = ev => {
      if (!st) return;
      clear();
      try { if (st.cap && ev && ev.pointerId != null) el.releasePointerCapture(ev.pointerId); } catch (e) {}
      if (st.live && opts.onEnd) opts.onEnd(ev, st);
      st = null;
      document.body.classList.remove('is-ui-dragging');
    };
    el.addEventListener('pointerdown', ev => {
      if (ev.button != null && ev.button !== 0) return;
      if (opts.shouldIgnore && opts.shouldIgnore(ev)) return;
      if (!document.body.classList.contains('wide-ui')) return;
      const touch = ev.pointerType === 'touch' || ev.pointerType === 'pen';
      // mouseSlop (Build Cards): a mouse drag starts only after the mouse moves a few pixels. Grabbing the
      // pointer on press sent every click and double-click on the card's skills to the card itself, so a
      // double-click could not lock a skill and a click could not keep its info box open (420.69.50).
      const slop = !!opts.mouseSlop && !touch;
      st = { x: ev.clientX, y: ev.clientY, live: !touch && !opts.longPressOnly && !slop, cap: false, ev: ev, slop };
      if (st.live) {
        try { el.setPointerCapture(ev.pointerId); st.cap = true; } catch (e) {}
        document.body.classList.add('is-ui-dragging');
        if (opts.onStart) opts.onStart(ev, st);
      } else if (!slop) {
        timer = setTimeout(() => {
          if (!st) return;
          st.live = true;
          try { el.setPointerCapture(ev.pointerId); st.cap = true; } catch (e) {}
          document.body.classList.add('is-ui-dragging');
          if (opts.onStart) opts.onStart(ev, st);
        }, longMs);
      }
      if (st.live) ev.preventDefault();
    });
    el.addEventListener('pointermove', ev => {
      if (!st) return;
      if (st.slop && !st.live && !(ev.buttons & 1)) { st = null; return; } // the button came up somewhere else
      const dx = ev.clientX - st.x, dy = ev.clientY - st.y;
      if (!st.live && (dx * dx + dy * dy) > 36) {
        clear();
        st.live = true;
        try { el.setPointerCapture(ev.pointerId); st.cap = true; } catch (e) {}
        document.body.classList.add('is-ui-dragging');
        if (st.slop) { try { const sel = window.getSelection && window.getSelection(); if (sel) sel.removeAllRanges(); } catch (e) {} }
        if (opts.onStart) opts.onStart(ev, st);
      }
      if (st.live && opts.onMove) opts.onMove(ev, st);
    });
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }
  function ensureWideUiWired() {
    if (wideUiWired) return;
    wideUiWired = true;
    const split = document.getElementById('splitter');
    if (split && !document.getElementById('showSetupRail')) {
      const rail = document.createElement('button');
      rail.type = 'button';
      rail.id = 'showSetupRail';
      rail.textContent = 'Show Setup';
      rail.title = 'Show the setup sidebar';
      rail.hidden = true;
      split.appendChild(rail);
      rail.addEventListener('click', ev => {
        ev.stopPropagation();
        layoutState.sidebarCollapsed = false;
        applySidebar();
        saveLayout();
      });
    }
    const tog = document.getElementById('toggleSidebar');
    if (tog) tog.addEventListener('click', () => {
      layoutState.sidebarCollapsed = !layoutState.sidebarCollapsed;
      applySidebar();
      saveLayout();
    });
    const reset = document.getElementById('resetLayout');
    if (reset) reset.addEventListener('click', resetLayout);
    const zIn = document.getElementById('zoomIn');
    const zOut = document.getElementById('zoomOut');
    const zRst = document.getElementById('zoomReset');
    if (zIn) zIn.addEventListener('click', () => bumpZoom(ZOOM_STEP));
    if (zOut) zOut.addEventListener('click', () => bumpZoom(-ZOOM_STEP));
    if (zRst) zRst.addEventListener('click', () => { layoutState.zoom = 100; applyZoom(); saveLayout(); });

    if (split) {
      bindPointerDrag(split, {
        shouldIgnore: ev => ev.target.closest && ev.target.closest('button'),
        onStart: (ev, st) => { st.w0 = layoutState.sidebarWidth; st.zoom = (layoutState.zoom || 100) / 100; },
        onMove: (ev, st) => {
          if (layoutState.sidebarCollapsed) return;
          const zoom = st.zoom || 1;
          layoutState.sidebarWidth = st.w0 + (ev.clientX - st.x) / zoom;
          applySidebar();
        },
        onEnd: () => saveLayout()
      });
      split.addEventListener('keydown', ev => {
        if (!document.body.classList.contains('wide-ui')) return;
        const { min, max } = sidebarLimits();
        let handled = true;
        if (ev.key === 'ArrowLeft') layoutState.sidebarWidth -= ev.shiftKey ? 40 : 20;
        else if (ev.key === 'ArrowRight') layoutState.sidebarWidth += ev.shiftKey ? 40 : 20;
        else if (ev.key === 'Home') layoutState.sidebarWidth = min;
        else if (ev.key === 'End') layoutState.sidebarWidth = max;
        else if (ev.key === 'Enter' || ev.key === ' ') {
          layoutState.sidebarCollapsed = !layoutState.sidebarCollapsed;
        } else handled = false;
        if (!handled) return;
        ev.preventDefault();
        applySidebar();
        saveLayout();
      });
    }

    const root = document.getElementById('setupSections');
    if (root) {
      root.addEventListener('click', ev => {
        const fold = ev.target.closest('.sec-fold');
        if (!fold || !document.body.classList.contains('wide-ui')) return;
        ev.preventDefault();
        ev.stopPropagation();
        const sec = fold.closest('[data-section]');
        if (!sec) return;
        const id = sec.getAttribute('data-section');
        layoutState.sectionCollapsed = layoutState.sectionCollapsed || {};
        layoutState.sectionCollapsed[id] = !layoutState.sectionCollapsed[id];
        applySectionCollapsed();
        saveLayout();
      });
      root.addEventListener('keydown', ev => {
        const head = ev.target.closest && ev.target.closest('.setup-sec-head');
        if (!head || !document.body.classList.contains('wide-ui')) return;
        const sec = head.closest('[data-section]');
        if (!sec) return;
        const id = sec.getAttribute('data-section');
        const order = normalizedSectionOrder();
        const idx = order.indexOf(id);
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          layoutState.sectionCollapsed = layoutState.sectionCollapsed || {};
          layoutState.sectionCollapsed[id] = !layoutState.sectionCollapsed[id];
          applySectionCollapsed();
          saveLayout();
        } else if ((ev.key === 'ArrowUp' || ev.key === 'ArrowDown') && (ev.altKey || ev.ctrlKey || ev.metaKey)) {
          ev.preventDefault();
          const to = idx + (ev.key === 'ArrowUp' ? -1 : 1);
          if (idx < 0 || to < 0 || to >= order.length) return;
          const next = order.slice();
          const [moved] = next.splice(idx, 1);
          next.splice(to, 0, moved);
          layoutState.sectionOrder = next;
          placeSections(true);
          applySectionCollapsed();
          saveLayout();
          const neu = sectionEl(moved);
          if (neu) {
            const h = neu.querySelector(':scope > .setup-sec-head');
            if (h) h.focus();
          }
        }
      });
      bindPointerDrag(root, {
        shouldIgnore: ev => !ev.target.closest('.drag-handle, .setup-sec-head') || ev.target.closest('button.sec-fold, input, select, textarea, a'),
        onStart: (ev, st) => {
          const handle = ev.target.closest('.drag-handle, .setup-sec-head');
          if (!handle) { st.live = false; return; }
          const sec = handle.closest('[data-section]');
          if (!sec || !root.contains(sec)) { st.live = false; return; }
          st.sec = sec;
          st.id = sec.getAttribute('data-section');
          sec.classList.add('is-dragging');
        },
        onMove: (ev, st) => {
          if (!st.sec) return;
          document.querySelectorAll('#setup .setup-sec.drop-before, #setup .setup-sec.drop-after').forEach(el => el.classList.remove('drop-before', 'drop-after'));
          const secs = normalizedSectionOrder().map(sectionEl).filter(Boolean);
          let target = null;
          for (const el of secs) {
            if (el === st.sec) continue;
            const r = el.getBoundingClientRect();
            if (ev.clientY >= r.top && ev.clientY <= r.bottom) { target = el; break; }
          }
          if (!target) return;
          const r = target.getBoundingClientRect();
          st.dropId = target.getAttribute('data-section');
          st.dropWhere = ev.clientY < r.top + r.height / 2 ? 'before' : 'after';
          target.classList.add(st.dropWhere === 'before' ? 'drop-before' : 'drop-after');
        },
        onEnd: (ev, st) => {
          document.querySelectorAll('#setup .setup-sec.drop-before, #setup .setup-sec.drop-after, #setup .setup-sec.is-dragging').forEach(el => el.classList.remove('drop-before', 'drop-after', 'is-dragging'));
          if (!st.id || !st.dropId || st.dropId === st.id) return;
          const order = normalizedSectionOrder();
          const from = order.indexOf(st.id);
          let to = order.indexOf(st.dropId);
          if (from < 0 || to < 0) return;
          const [moved] = order.splice(from, 1);
          if (from < to && st.dropWhere === 'after') { /* already shifted */ }
          else if (from < to && st.dropWhere === 'before') to -= 1;
          else if (from > to && st.dropWhere === 'after') to += 1;
          if (to < 0) to = 0;
          if (to > order.length) to = order.length;
          order.splice(to, 0, moved);
          layoutState.sectionOrder = order;
          placeSections(true);
          applySectionCollapsed();
          saveLayout();
        }
      });
    }

    const focus = document.getElementById('cardFocus');
    if (focus) {
      focus.addEventListener('click', ev => {
        if (ev.target === focus || ev.target.closest('.focus-close')) { closeCardFocus(); return; }
        const b = ev.target.closest('button');
        if (!b) return;
        if (b.dataset.reroll != null) {
          closeCardFocus();
          if (b.disabled || (slots[+b.dataset.reroll] && slots[+b.dataset.reroll].buildLocked)) return;
          run({ members: result.members, allegiance: result.allegiance, reroll: +b.dataset.reroll });
        }
        if (b.dataset.copy != null) copy(result.members[+b.dataset.copy].code, b);
        if (b.dataset.save != null) saveOne(+b.dataset.save, b);
        if (b.dataset.fav != null) toggleStarBuild(+b.dataset.fav, b);
        if (b.dataset.buildLock != null) toggleBuildLock(+b.dataset.buildLock);
      });
    }
    window.addEventListener('resize', () => {
      if (document.body.classList.contains('wide-ui')) applySidebar();
    });
  }
  function bindCardDrag() {
    if (!document.body.classList.contains('wide-ui')) return;
    const wrap = document.getElementById('cards');
    if (!wrap) return;
    wrap.querySelectorAll('.card').forEach(cardEl => {
      const i = +cardEl.dataset.member;
      const handle = cardEl.querySelector('.card-drag') || (i > 0 ? cardEl : null);
      if (i === 0 || !handle) return;
      bindPointerDrag(handle, {
        mouseSlop: handle === cardEl,
        shouldIgnore: ev => ev.target.closest('button:not(.card-drag), a, input, select, code'),
        onStart: (ev, st) => {
          st.from = i;
          cardEl.classList.add('is-dragging');
        },
        onMove: (ev, st) => {
          wrap.querySelectorAll('.card.drop-before, .card.drop-after').forEach(el => el.classList.remove('drop-before', 'drop-after'));
          const cards = [...wrap.querySelectorAll('.card')];
          let target = null;
          for (const el of cards) {
            if (+el.dataset.member === 0 || el === cardEl) continue;
            const r = el.getBoundingClientRect();
            if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) { target = el; break; }
          }
          if (!target) { st.to = null; return; }
          // v420.69.49: dropping on a card takes that card's place. The old
          // left-half/right-half rule turned most side-by-side drops into
          // no-ops (dropping on the near half of a neighbour put the card
          // back where it was), so left/right drags seemed not to work.
          st.to = +target.dataset.member;
          target.classList.add(st.to > st.from ? 'drop-after' : 'drop-before');
        },
        onEnd: (ev, st) => {
          wrap.querySelectorAll('.card.drop-before, .card.drop-after, .card.is-dragging').forEach(el => el.classList.remove('drop-before', 'drop-after', 'is-dragging'));
          if (st.to == null || st.to === 0 || st.from == null || st.from === 0) return;
          if (st.to === st.from) return;
          applyHeroReorder(st.from, st.to);
        }
      });
    });
  }

  // Desktop card columns: Auto (default) / 1 / 2 / 3, remembered; ignored in mobile view
  function setCols(c) {
    if (!['1', '2', '3'].includes(c)) c = 'auto';
    document.querySelectorAll('.colswitch button').forEach(x => x.classList.toggle('on', x.dataset.cols === c));
    $('#cards').classList.remove('cols-1', 'cols-2', 'cols-3'); if (c !== 'auto') $('#cards').classList.add('cols-' + c);
    try { localStorage.setItem('gwCols', c); } catch (e) { /* storage off */ }
    if (typeof layoutState !== 'undefined' && layoutState) {
      layoutState.cols = c;
      if (typeof saveLayout === 'function') saveLayout();
    }
  }
  document.querySelectorAll('.colswitch button').forEach(b => b.onclick = () => setCols(b.dataset.cols));
  setCols(localStorage.getItem('gwCols') || 'auto');

  const FRAC = { 0.25: '¼', 0.5: '½', 0.75: '¾', 1.5: '1½' };
  const secs = v => (FRAC[v] || v) + 's';
  function tipRank(m, s) { return s.realAttr ? E.effectiveRank(m, s.realAttr) : E.titleRank(s); }
  function skillTip(m, s) {
    const rank = tipRank(m, s);
    const cost = [s.en ? s.en + ' energy' : '', s.ad ? s.ad + ' adrenaline' : '', s.sa ? s.sa + '% health' : '', s.ac != null ? secs(s.ac) + ' cast' : '', s.rc != null ? s.rc + 's recharge' : ''].filter(Boolean).join(', ');
    return `${s.n} (${s.t}${s.realAttr ? ', ' + s.realAttr + ' ' + rank : ''})\n${cost}\n${E.describe(s, rank)}`;
  }
  const roles = s => E.skillRoles(s).map(r => E.ROLE_LABEL[r]).join(', ');
  function skillTipHTML(m, s, i, slot) {
    const rank = tipRank(m, s);
    const chip = (cls, label, v) => `<span class="chip ${cls}" title="${label}"><i></i>${esc(v)}</span>`;
    const chips = [s.up ? chip('c-up', 'Upkeep', 'upkeep') : '', s.sa ? chip('c-sa', 'Health sacrifice', s.sa + '% HP') : '', s.en ? chip('c-en', 'Energy', s.en + ' energy') : '', s.ad ? chip('c-ad', 'Adrenaline', s.ad + ' adrenaline') : '',
      s.ac != null ? chip('c-ac', 'Activation', secs(s.ac) + ' cast') : '', s.rc != null ? chip('c-rc', 'Recharge', s.rc + 's recharge') : ''].join('');
    return `<div class="tt-head"><span class="tt-name">${esc(s.n)}</span>${s.e ? '<span class="tt-badge elite">Elite</span>' : ''}${s.v ? '<span class="tt-badge pve">PvE</span>' : ''}</div>
      <div class="tt-meta">${esc(s.t)}${s.realAttr ? ' · ' + esc(s.realAttr) + (rank != null ? ' ' + rank : '') : (s.title && s.a ? ' · ' + esc(s.a) + (rank != null ? ' ' + rank : '') : '')}</div>
      ${chips ? '<div class="tt-cost">' + chips + '</div>' : ''}
      <div class="tt-desc">${esc(E.describe(s, rank)).replace(/\n/g, '<br>')}</div>
      ${s.tg && s.tg.use ? '<div class="tt-roles">Tip: ' + esc(s.tg.use) + '</div>' : ''}
      ${s.tg ? '<div class="tt-roles">Strength: ' + '\u2605'.repeat(s.tg.pow) + '\u2606'.repeat(5 - s.tg.pow) + '</div>' : ''}
      ${roles(s) ? '<div class="tt-roles">Roles: ' + esc(roles(s)) + '</div>' : ''}${i != null && slot != null ? customizeHTML(i, slot, !!s.e, s.n) : ''}`;
  }
  // v420.69-14 (Aaron, t220u): the elite's info box gets a Customize button that lists every elite this party member
  // can bring (primary and secondary, grouped by attribute). A build-locked member must be unlocked first.
  function customizeHTML(i, slot, isElite, name) {
    const frozen = !!(slots[i] && slots[i].buildLocked);
    const label = isElite ? 'Customize Elite' : 'Customize';
    const lockHint = isElite ? 'Unlock the build to change its elite.' : 'Unlock the build to change this skill.';
    const banBtn = name ? (neverUse.includes(name) ? '<button type="button" class="tt-ban on" disabled>On Never Use</button>' : `<button type="button" class="tt-ban" data-ban-name="${esc(name)}" title="Add ${esc(name)} to your Never Use list">Never use</button>`) : '';
    return `<div class="tt-acts"><button type="button" class="tt-custom" data-custom="${i}" data-slot="${slot}" data-kind="${isElite ? 'elite' : 'skill'}"${frozen ? ' disabled' : ''}>${label}</button>${banBtn}${frozen ? '<small class="tt-hint-lock">' + lockHint + '</small>' : '<small class="tt-hint">Click the skill to keep this box open while you look elsewhere.</small>'}</div>`;
  }
  // Individual build score (the engine's per-bar score for this party member, with the party around it). Same one-decimal
  // format as the team score in the status line; hidden when an old record has no usable number.
  function memberScore(m) {
    if (m && typeof m.score === 'number' && m.score >= 1 && m.score <= 10) return m.score;
    if (m && m.rawScore != null && typeof E.mapBarScore === 'function') return E.mapBarScore(m.rawScore);
    return null;
  }
  function scoreLabel(m, small) {
    const v = memberScore(m); if (v == null) return '';
    // NB-14 scoring fixes 1 and 8: always one decimal; the tooltip says what the number measures.
    const tip = 'Build score 1–10: how well this bar does its role (' + (E.ROLE_LABEL[(m.rolePlays || m.role)] || 'Utility') + ') with the party around it. It is not a damage number. 10 is best.' + (m.roleAsked ? ' Role asked: ' + (E.ROLE_LABEL[m.roleAsked] || m.roleAsked) + '; this bar plays ' + (E.ROLE_LABEL[m.rolePlays] || m.rolePlays) + ', so it is scored as that.' : '');
    const t = Number(v).toFixed(1);
    const asked = m.roleAsked ? `<span class="role-asked" title="${esc(tip)}">Role asked: ${esc(E.ROLE_LABEL[m.roleAsked] || m.roleAsked)}; bar plays ${esc(E.ROLE_LABEL[m.rolePlays] || m.rolePlays)}</span>` : '';
    return small ? `<span class="t-score" title="${esc(tip)}">Build score ${t}</span>${asked}` : `<span class="bscore" title="${esc(tip)}">Build score ${t}</span>${asked}`;
  }
  function card(m, i) {
    const eq = m.equip;
    const attrRows = m.attrs.map(([a, v]) => { const b = eq.bonus[a] || 0; const isPref = m.preferredMainAttr && a === m.preferredMainAttr; return `<tr><td>${esc(a)}${a === m.primaryAttr ? ' <span class="effect">(primary)</span>' : ''}${isPref ? ' <span class="effect">(preferred)</span>' : ''}</td><td class="n">${v}</td><td class="n">${b ? '+' + b : ''}</td><td class="n"><b>${v + b}</b></td></tr>`; }).join('');
    const handleAttr = (eq && eq.secMod && eq.secMod.attr) || m.secMod || null;
    const handleInAttrs = handleAttr && (m.attrs || []).some(a => a[0] === handleAttr);
    const modRow = handleAttr && !handleInAttrs ? `<tr class="mod"><td>${esc(handleAttr)} <span class="effect">(weapon handle +5; no attribute points)</span></td><td class="n">0</td><td class="n">+5</td><td class="n"><b>5</b></td></tr>` : '';
    const pr = E.effectiveRank(m, m.primaryAttr);
    const skills = m.bar.map((s, si) => skHTML(m, s, i, si, true)).join('');
    const runes = eq.runes.map(r => `${r.slot}: ${esc(r.rune)}${r.plus ? ' (+' + r.plus + ')' : ''}`).join('; ');
    const ins = eq.insignias.map(x => x.insignia).filter((v, k, a) => a.indexOf(v) === k).join(', ') + ' (all 5 pieces)';
    const frozen = !!(slots[i] && slots[i].buildLocked);
    return `<article class="card${i === 0 ? ' is-player' : ''}${frozen ? ' build-locked' : ''}" id="card-${i}" data-member="${i}">
      <h2><span class="cname">${i > 0 && realName(m, i) ? '<span class="hero-pre">Hero:</span> ' : ''}${esc(m.name)} <small>${E.ABBR[m.primary]}/${m.secondary === 'None' ? 'x' : E.ABBR[m.secondary]} - ${esc(m.primary)}/${esc(m.secondary)}</small></span><span class="code hcode"><code title="${esc(m.code)}">${esc(m.code)}</code><button data-reroll="${i}"${frozen ? ' disabled title="Unlock this build to re-roll it"' : ' title="Re-roll this party member. Skill locks are kept."'}>Re-roll</button><button class="gold" data-copy="${i}">Copy</button><button class="save" data-save="${i}" title="Download this build as a skill template file">Save</button>${buildLockBtn(i)}<button class="star${S && S.isBuildStarred(m.code) ? ' on' : ''}" data-fav="${i}" title="Favorite this build" aria-label="Favorite this build" aria-pressed="${S && S.isBuildStarred(m.code) ? 'true' : 'false'}">★</button><button type="button" class="card-expand" data-expand="${i}" title="Open a larger view of this build">Expand</button></span><span class="role">${esc(E.roleLabelOf(m))}${scoreLabel(m)}</span></h2>
      <table class="attrs"><tr><td class="effect">Attribute</td><td class="n effect">Base</td><td class="n effect">Bonus</td><td class="n effect">Total</td></tr>${attrRows}${modRow}</table>
      <div class="effect">${esc(m.primaryAttr)} ${pr}: ${esc(m.primaryEffect)}${handleAttr ? `<br>${esc(handleAttr)} 5 (weapon handle +5; no attribute points)${eq.secMod && eq.secMod.effect ? ': ' + esc(eq.secMod.effect) : ''}` : ''}</div>
      <div class="bar">${skills}</div>
      ${playGuideHTML(m)}
      <dl class="equip">
        <dt>Headgear</dt><dd>${esc(eq.headgear || '-')}</dd>
        <dt>Runes</dt><dd>${runes}</dd>
        <dt>Insignias (suggested)</dt><dd>${esc(ins)}${eq.insigniaEffect ? `<br><span class="effect">${esc(eq.insigniaEffect)}${eq.insigniaWhy ? ' — ' + esc(eq.insigniaWhy) : ''}</span>` : ''}</dd>
        <dt>Weapon</dt><dd>${esc(eq.weapon)}${eq.offhand ? ' + ' + esc(eq.offhand) : ''}</dd>
        <dt>Weapon handle</dt><dd>${esc(eq.mod)}</dd>
        <dt>Health</dt><dd><b>${eq.hp}</b> = ${eq.hpParts.map(([k, v]) => esc(k) + ' ' + (v > 0 && k !== 'Base' ? '+' : '') + v).join(', ')}${eq.energyBonus ? `; energy +${eq.energyBonus}` : ''}</dd>
      </dl>
      <div class="foot">${m.energy ? `<span class="energy-rating ${esc(m.energy.rating)}" title="${esc(m.energy.reason)}">${esc(m.energy.label)}</span>` : ''}${m.purpose ? `<div class="purpose">${esc(m.purpose)}</div>` : ''}${(m.legality && m.legality.length ? `<span class="issues rule-break">Rule check: ${esc(m.legality.join('; '))}</span>` : '')}${m.issues.length ? `<span class="issues">Notes: ${esc(m.issues.join('; '))}</span>` : ((m.legality && m.legality.length) ? '' : '<span class="ok">Passes the quality checks</span>')}</div>
    </article>`;
  }
  // Team view: summary chips from the role tags / team analysis, then one row per member
  function teamHTML(ms, t) {
    const role = r => (t.roles || []).find(x => x.role === r) || { main: [], also: [] };
    const cov = k => ((t.coverage || []).find(c => c.k === k) || { n: 0 }).n;
    const chip = (label, n, extra, warn, title) => `<span class="tchip${warn ? ' warn' : ''}" title="${esc(title || label)}"><b>${n}</b> ${esc(label)}${extra ? `<small>${esc(extra)}</small>` : ''}</span>`;
    const rc = r => { const x = role(r); return [x.main.length, x.also.length ? '+' + x.also.length : '']; };
    const [h, ha] = rc('healer'), [p, pa] = rc('protector'), [ph, pha] = rc('physical'), [ca, caa] = rc('caster'), [co, coa] = rc('control'), [su, sua] = rc('support'), [mi] = rc('minion');
    const chips = [
      chip('Healers', h, ha, h + p === 0, 'Main-role healers (+ others with 2+ healing skills)'),
      chip('Protectors', p, pa, false, 'Main-role protectors (+ others with 2+ protection skills)'),
      chip('Melee', ms.filter(m => E.displayRole(m) === 'melee').length, '', false, 'Melee Physical'), chip('Ranged', ms.filter(m => E.displayRole(m) === 'ranged').length, '', false, 'Ranged Physical'), chip('Caster Damage', ca, caa), chip('Control', co, coa), chip('Utility', su, sua),
      mi ? chip('Minion masters', mi) : '',
      chip('Cond. removal', cov('Condition removal'), 'skills', cov('Condition removal') === 0),
      chip('Hex removal', cov('Hex removal'), 'skills', cov('Hex removal') === 0),
      chip('Interrupts', cov('Interrupts'), 'skills'), chip('Energy', cov('Energy support'), 'skills', false, 'Energy support skills'),
    ].join('');
    let missed = '';
    if (typeof E.teamNeedsCoverage === 'function') {
      const covn = E.teamNeedsCoverage(ms, teamNeeds);
      const bad = (covn && covn.items || []).filter(it => it.need > 0 && !it.ok);
      if (bad.length) {
        missed = `<div class="team-missed" role="status">Needs not met: ${bad.map(it => esc((it.label || it.key) + ' ' + it.have + '/' + it.need)).join(', ')}.</div>`;
      } else if ((covn && covn.items || []).some(it => it.need > 0)) {
        missed = '<div class="team-missed ok" role="status">All requested needs are met.</div>';
      }
    }
    const rows = ms.map((m, i) => {
      const nm = realName(m, i); // v31: secondary-role tags (m.alsoRoles) stay internal; not shown on rows or cards
      const bar = m.bar.map((s, si) => skHTML(m, s, i, si, false)).join('');
      const frozen = !!(slots[i] && slots[i].buildLocked);
      return `<div class="trow${i === 0 ? ' is-player' : ''}${frozen ? ' build-locked' : ''}" data-member="${i}" tabindex="0" title="Open ${esc(slotLabel(i))}'s build card${memberScore(m) != null ? ' (build score ' + memberScore(m).toFixed(1) + ')' : ''}">
        <div class="t-who">${i === 0 ? '' : `<span class="t-order"><button type="button" data-move-up="${i}"${i <= 1 ? ' disabled' : ''} title="Move Up">Up</button><button type="button" data-move-down="${i}"${i >= ms.length - 1 ? ' disabled' : ''} title="Move Down">Down</button></span>`}<span class="t-slot">${esc(rowLabel(i))}</span>${nm ? `<span class="t-name">${esc(nm)}</span>` : ''}<span class="t-prof">${profAbbr(m)}</span><span class="rchip r-${esc(m.role)}">${esc(E.roleLabelOf(m))}</span>${scoreLabel(m, true)}</div>
        <div class="t-bar bar">${bar}</div>
        <div class="t-code"><code title="${esc(m.code)}">${esc(m.code)}</code></div>
        <div class="t-act"><button data-reroll="${i}"${frozen ? ' disabled title="Unlock this build to re-roll it"' : ' title="Re-roll this party member only. The other members stay the same. Skill locks are kept."'}>Re-roll</button><button class="gold t-copy" data-copy="${i}" title="Copy ${esc(slotLabel(i))}'s template code">Copy</button><button class="save t-save" data-save="${i}" title="Download as a skill template file">Save</button>${buildLockBtn(i)}</div>
      </div>`;
    }).join('');
    return `<div class="team-head"><h3>Team <small>${ms.length} member${ms.length > 1 ? 's' : ''} · team score <span id="teamScoreVal" title="${esc('Average build score of the party members (1–10). Needs met counts the Team Needs you set. Team basics the party lacks (a heal, energy support, removal, damage, control) are listed under Analysis, Gaps.' + ((teamParts() || {}).needsMissing && (teamParts() || {}).needsMissing.length ? ' Missing: ' + teamParts().needsMissing.join(', ') + '.' : ''))}">${esc(teamText())}</span></small></h3><div class="team-acts"><button class="star-team${S && S.isTeamStarred(ms) ? ' on' : ''}" title="Favorite this team" aria-pressed="${S && S.isTeamStarred(ms) ? 'true' : 'false'}">★ Favorite Team</button><button class="saveAll" title="Download all builds as skill template files (one zip; unzip into the game's Templates\\Skills folder in Documents)">Save All Builds</button></div></div>
      <p class="lock-hint">${lockGesture()} a skill to lock it. ${mouseUser() ? 'Point at a skill for its info box; move onto the box to use its buttons.' : 'Tap a skill for its info box.'}</p>
      <div class="tsummary">${chips}</div>${missed}<div class="trows">${rows}</div>${teamPlanHTML(ms)}`;
  }
  // 420.69.49 (AMG): a group summary under the skill bars of how the team should operate together.
  function teamPlanHTML(ms) {
    if (typeof E.teamPlan !== 'function') return '';
    let lines = [];
    try {
      const preset = (result && result.stylePreset != null) ? result.stylePreset : ((teamNeeds && teamNeeds.preset) || '');
      lines = E.teamPlan(ms, { preset, nameOf: i => (realName(ms[i], i) || 'Member ' + (i + 1)) + ' (' + profAbbr(ms[i]) + ')' });
    } catch (e) { lines = []; }
    if (!lines.length) return '';
    return `<section class="team-plan" aria-label="How the team plays"><h3>How the team plays</h3><ul>${lines.map(l => `<li><b>${esc(l.head)}</b> ${esc(l.text)}</li>`).join('')}</ul></section>`;
  }
  // Team score: average build score out of 10 plus "Needs met k/n" (NB-14; the joint scorer is gone).
  function fmtScore(v) {
    if (v == null || !Number.isFinite(Number(v))) return '–';
    const n = Number(v);
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
  }
  // NB-14 scoring fix 5: team score = average build score (1-10) plus a "Needs met k/n" chip.
  function teamParts() {
    if (!result || !result.members) return null;
    if (result.teamScoreMax === 10 && result.teamScore != null) {
      return { total: result.teamScore, max: 10, needsMet: result.needsMet, needsTotal: result.needsTotal, needsMissing: result.needsMissing || [] };
    }
    if (typeof E.teamScoreParts === 'function') return E.teamScoreParts(result.members, settings().teamNeeds);
    return null;
  }
  function needsText() {
    const p = teamParts();
    return (p && p.needsTotal) ? ('Needs met ' + p.needsMet + '/' + p.needsTotal) : '';
  }
  function teamValue() {
    const p = teamParts();
    return p && p.total != null ? p.total : null;
  }
  function teamText() {
    const p = teamParts();
    if (!p || p.total == null) return '–';
    const max = p.max != null ? p.max : (typeof E.teamScoreMax === 'function' ? E.teamScoreMax((result.members || []).length) : null);
    const avg = Number(p.total).toFixed(1);
    const nt = needsText();
    return avg + ' / 10' + (nt ? ' · ' + nt : '');
  }
  function scheduleTeamScore() {
    const el = document.getElementById('teamScoreVal'); if (el) el.textContent = teamText();
    const st = $('#status'), txt = teamText();
    if (st && txt && txt !== '–' && /^Done in \d+ ms\./.test(st.textContent) && !/Team score/.test(st.textContent)) {
      st.textContent = st.textContent.replace(/^(Done in \d+ ms\.)/, '$1 Team score ' + txt + '.');
    }
    if (pendingHistory) { pendingHistory = false; recordHistory(); }
    persistSession();
  }
  // 420.69.49: keep the skill info box inside the window at every Text Size. The wide layout zooms <body>, and the box
  // lives in <body>, so its left/top are scaled by that zoom: measure where it really lands and how far 100 CSS px
  // moves it, then place it in window pixels. Works with either way a browser reports zoomed boxes.
  function placeTip(tip, r) {
    const vw = window.innerWidth, vh = window.innerHeight, pad = 8;
    tip.style.maxHeight = ''; tip.style.overflowY = '';
    tip.style.left = '0px'; tip.style.top = '0px';
    const a = tip.getBoundingClientRect();
    tip.style.left = '100px';
    const b = tip.getBoundingClientRect();
    const k = (b.left - a.left) / 100 || 1; // window px per CSS px of left/top
    let w = a.width, h = a.height;
    if (h > vh - 2 * pad) { tip.style.maxHeight = ((vh - 2 * pad) / k) + 'px'; tip.style.overflowY = 'auto'; h = vh - 2 * pad; }
    let left = r.left;
    if (left + w > vw - pad) left = vw - pad - w;
    left = Math.max(pad, left);
    // below the icon when it fits, above when it fits there, else as low as the window allows
    let top = r.bottom + 8;
    if (top + h > vh - pad) top = r.top - 8 - h >= pad ? r.top - 8 - h : Math.max(pad, vh - pad - h);
    tip.style.left = ((left - a.left) / k) + 'px';
    tip.style.top = ((top - a.top) / k) + 'px';
  }
  function render() {
    const ms = result.members;
    $('#cards').innerHTML = ms.map(card).join('');
    $('#team').innerHTML = teamHTML(ms, result.team);
    updateNeedMeters(ms);
    // attach real tooltip HTML (not escaped) and wire hover
    let tip = document.getElementById('skillTip');
    if (!tip) { tip = document.createElement('div'); tip.id = 'skillTip'; tip.className = 'skill-tip'; document.body.appendChild(tip); wireTipBox(tip); }
    const show = e => {
      const el = e.currentTarget || e;
      if (!el._tipHTML) return;
      if (Date.now() - justLocked < 700) return;
      // Ignore compatibility mouseenter/mouseover that Chrome synthesizes after a
      // real touch. Otherwise a single tap would pin the tooltip immediately and
      // fight the delayed double-tap window. pinTip() calls show with a plain
      // object, not a MouseEvent, so the delayed tooltip still appears.
      if (e instanceof MouseEvent && (Date.now() - lastTouchClose < 700 || Date.now() - lastTouchAt < 700)) return;
      // 420.69.49: a box pinned open (to reach its Customize button) stays on its skill while the mouse crosses others.
      if (pinned && pinned !== el && (e instanceof MouseEvent || e.hoverSwitch)) return;
      // While a box someone has been reading is open, crossing another skill on the way to the box's buttons does
      // not swap the box at once: it swaps only if the mouse stays on that skill for TIP_SWITCH_MS.
      if (e instanceof MouseEvent && tipAnchor && tipAnchor !== el && tip.style.display === 'block' && tip.classList.contains('tip-mouse') && tip.classList.contains('tip-armed')) {
        if (tipSwitchTimer) clearTimeout(tipSwitchTimer);
        tipSwitchTimer = setTimeout(() => { tipSwitchTimer = null; if (el.isConnected && el.matches(':hover') && !tipHovered) show({ currentTarget: el, hoverSwitch: true }); }, TIP_SWITCH_MS);
        return;
      }
      if (tipSwitchTimer) { clearTimeout(tipSwitchTimer); tipSwitchTimer = null; }
      cancelTipHide();
      tip.innerHTML = el._tipHTML;
      tip.style.display = 'block';
      // A mouse box can be entered (its buttons clicked, its text scrolled); a touch box keeps the old tap rules.
      const viaMouse = e instanceof MouseEvent || !!e.viaMouse || !!e.hoverSwitch;
      tip.classList.toggle('tip-mouse', viaMouse);
      tip.classList.remove('tip-armed');
      if (tipArmTimer) { clearTimeout(tipArmTimer); tipArmTimer = null; }
      if (viaMouse) tipArmTimer = setTimeout(() => { tipArmTimer = null; if (tipAnchor === el) tip.classList.add('tip-armed'); }, e.viaMouse ? 0 : TIP_ARM_MS);
      tipAnchor = el;
      placeTip(tip, el.getBoundingClientRect());
    };
    // Touch screens: a tap pins the tooltip (the browser sends mouseleave as soon as the finger lifts);
    // the next tap elsewhere or a scroll closes it. Mouse: leaving the skill closes the box after a short
    // delay, unless the mouse has moved onto the box.
    const hide = () => {
      if (pinned || tip.querySelector('.tt-err')) return;
      if (tip.classList.contains('tip-mouse')) scheduleTipHide();
      else tip.style.display = 'none';
    };
    // cards
    document.querySelectorAll('#cards .card').forEach((cardEl, ci) => {
      const m = ms[ci];
      cardEl.querySelectorAll('.sk').forEach((sk, si) => {
        sk._tipHTML = skillTipHTML(m, m.bar[si], ci, si);
        sk.onmouseenter = show;
        sk.onmouseleave = hide;
      });
    });
    // team rows
    document.querySelectorAll('#team .trow').forEach((row, pi) => {
      const m = ms[pi];
      row.querySelectorAll('.sk').forEach((sk, si) => {
        sk._tipHTML = skillTipHTML(m, m.bar[si], pi, si);
        sk.onmouseenter = show;
        sk.onmouseleave = hide;
      });
    });
    const t = result.team;
    const partySkillN = ms.length * 8;
    const partySkillTip = 'How many of the party\'s ' + partySkillN + ' skills fill this role';
    const whoNames = idxs => (idxs || []).map(i => esc(ms[i].name)).join(', ') || '-';
    const whoList = arr => {
      const by = {};
      (arr || []).forEach(p => { const n = ms[p.i].name; (by[n] || (by[n] = new Set())).add(p.skill || ''); });
      return Object.keys(by).map(n => '<b>' + esc(n) + '</b>' + ( [...by[n]].filter(Boolean).length ? ': ' + [...by[n]].filter(Boolean).map(esc).join(', ') : '')).join(', ') || '-';
    };
    const titleWithNames = (title, item) => {
      let s = title;
      // Replace engine placeholders "#0", "#1" with member names (longest index first)
      for (let i = ms.length - 1; i >= 0; i--) s = s.replace(new RegExp('#' + i + '\\b', 'g'), ms[i].name);
      return s;
    };
    const roleTable = t.roles ? `<h3>Roles</h3><table class="roles"><tr><th>Role</th><th>Main role</th><th>Also covered by (2+ skills)</th><th title="${esc(partySkillTip)}">Party skills</th></tr>${t.roles.map(r => `<tr><td>${esc(r.label)}</td><td>${whoNames(r.main)}</td><td>${whoNames(r.also)}</td><td class="${r.skills || r.role === 'minion' ? '' : 'cnt0'}">${r.skills}</td></tr>`).join('')}</table><p class="hint party-skill-note">${esc(partySkillTip)}.</p>` : '';
    const hiddenNeed = x => /hard ?res|resurrection signet/i.test(String((x && (x.label || x.k)) || ''));
    const shownMins = (result.minimums || []).filter(x => !hiddenNeed(x));
    const minTable = shownMins.length ? `<h3>Party minimums</h3><ul class="mins">${shownMins.map(x => `<li class="${x.ok ? 'ok' : 'cnt0'}">${esc(x.label)}: ${x.have} of ${x.need}${x.ok ? '' : ' (not met)'}</li>`).join('')}</ul>` : '';
    const covRows = (t.coverage || []).filter(c => !c.hide && !hiddenNeed(c));
    const covTip = 'How many of the party\'s ' + partySkillN + ' skills provide this';
    const syn = t.synergies || [];
    const cap = 8;
    const synItem = (it, i) => {
      const cls = it.kind === 'conflict' ? (it.tradeoff ? 'conflict tradeoff' : 'conflict') : 'synergy';
      const lab = it.kind === 'conflict' ? (it.tradeoff ? 'Tradeoff' : 'Conflict') : (it.categoryLabel || '');
      return `<details class="${cls}"${i < cap ? '' : ' data-more="1" hidden'}><summary><span class="syn-cat">${esc(lab)}</span> ${esc(titleWithNames(it.title, it))}<span class="syn-str ${esc(it.strength)}">${esc(it.strength)}</span></summary>
        ${it.why ? `<p class="why">${esc(titleWithNames(it.why, it))}</p>` : ''}
        <p class="syn-who"><b>Provides:</b> ${whoList(it.providers)}<br><b>Benefits:</b> ${whoList(it.beneficiaries)}</p>
        ${it.strengthWhy ? `<p class="syn-rate">${esc(it.strength)}: ${esc(it.strengthWhy)}</p>` : ''}</details>`;
    };
    const moreN = Math.max(0, syn.length - cap);
    const summary = t.summary || { synergies: syn.filter(x => x.kind !== 'conflict').length, conflicts: syn.filter(x => x.kind === 'conflict').length };
    const synBlock = `<h3>Synergies</h3><p class="syn-summary">${summary.synergies} synerg${summary.synergies === 1 ? 'y' : 'ies'}, ${summary.conflicts} conflict${summary.conflicts === 1 ? '' : 's'}</p>
      ${syn.length ? `<div class="synergies">${syn.map(synItem).join('')}${moreN ? `<button type="button" class="syn-more">Show ${moreN} more</button>` : ''}</div>` : '<p>None found.</p>'}`;
    $('#analysis').innerHTML = `${minTable}${roleTable}<h3>Team analysis</h3>
      <table><tr><th>Need</th><th title="${esc(covTip)}">Party skills</th><th>Who brings it</th></tr>${covRows.map(c => `<tr><td>${esc(c.k)}</td><td class="${c.n ? '' : 'cnt0'}">${c.n}</td><td>${c.per.map((p, i) => p.length ? `<b>${esc(ms[i].name)}</b>: ${p.map(esc).join(', ')}` : '').filter(Boolean).join('<br>') || '-'}</td></tr>`).join('')}</table>
      <p class="hint party-skill-note">${esc(covTip)}.</p>
      <h3>Gaps</h3>${t.gaps.length ? `<ul class="gaps">${t.gaps.map(g => `<li>${esc(g)}</li>`).join('')}</ul>` : '<p class="ok">No gaps found.</p>'}
      ${synBlock}`;
    const moreBtn = $('#analysis .syn-more');
    if (moreBtn) moreBtn.addEventListener('click', () => {
      $('#analysis').querySelectorAll('.synergies details[data-more]').forEach(d => d.hidden = false);
      moreBtn.remove();
    });
    scheduleTeamScore();
    if (typeof bindCardDrag === 'function') bindCardDrag();
    if (expandedIndex != null) openCardFocus(expandedIndex);
  }
  let pinned = null, lastTouchClose = 0;
  function hideTip() {
    if (pinned) { pinned.classList.remove('pinned'); pinned = null; }
    cancelTipHide();
    if (tipSwitchTimer) { clearTimeout(tipSwitchTimer); tipSwitchTimer = null; }
    tipAnchor = null; tipHovered = false;
    const tip = document.getElementById('skillTip');
    if (tip) { tip.style.display = 'none'; tip.classList.remove('pinned'); }
  }
  function pinTip(el, viaMouse) {
    if (!el || !el._tipHTML || Date.now() - justLocked < 700) return;
    hideTip();
    if (typeof el.onmouseenter === 'function') el.onmouseenter({ currentTarget: el, viaMouse: !!viaMouse });
    pinned = el;
    el.classList.add('pinned');
    const tip = document.getElementById('skillTip'); if (tip) tip.classList.add('pinned');
  }
  function cancelTipHide() { if (tipHideTimer) { clearTimeout(tipHideTimer); tipHideTimer = null; } }
  function scheduleTipHide(ms) {
    cancelTipHide();
    tipHideTimer = setTimeout(() => {
      tipHideTimer = null;
      if (pinned || tipHovered) return;
      if (tipAnchor && tipAnchor.isConnected && tipAnchor.matches(':hover')) return;
      const tip = document.getElementById('skillTip');
      if (tip) tip.style.display = 'none';
      tipAnchor = null;
    }, ms == null ? 350 : ms);
  }
  // Keep an open box on its skill while the page scrolls; close it once the skill scrolls out of sight.
  function followTip() {
    const tip = document.getElementById('skillTip'), a = tipAnchor;
    if (!tip || tip.style.display !== 'block') return;
    if (!a || !a.isConnected || a.offsetParent === null) { hideTip(); return; }
    const r = a.getBoundingClientRect();
    const box = a.closest('.col-results, #setup');
    const v = box ? box.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
    if (r.bottom <= v.top || r.top >= v.bottom || r.bottom <= 0 || r.top >= window.innerHeight) { hideTip(); return; }
    placeTip(tip, r);
  }
  // 420.69.50 (Windows feedback): with a mouse the box itself can be entered, so its Customize and Never use
  // buttons are reachable without the box closing, and the mouse wheel over the box scrolls the page under it
  // (the box follows its skill) instead of closing it.
  function wireTipBox(tip) {
    tip.addEventListener('mouseenter', () => { if (tip.classList.contains('tip-mouse')) { tipHovered = true; cancelTipHide(); } });
    tip.addEventListener('mouseleave', () => { tipHovered = false; if (!pinned && tip.classList.contains('tip-mouse')) scheduleTipHide(); });
    tip.addEventListener('wheel', e => {
      if (!tip.classList.contains('tip-mouse')) return;
      const room = tip.scrollHeight - tip.clientHeight;
      if (room > 1 && ((e.deltaY > 0 && tip.scrollTop < room - 1) || (e.deltaY < 0 && tip.scrollTop > 0))) return; // scroll the box's own text
      const box = tipAnchor && tipAnchor.closest('.col-results, #setup');
      if (box && box.scrollHeight > box.clientHeight + 1) {
        e.preventDefault();
        const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? box.clientHeight : 1;
        box.scrollTop += e.deltaY * unit;
      }
    }, { passive: false });
  }
  function skillFromEvent(e) {
    // A press on a skill's own Customize button is not a tap on the skill (no pin, no double-tap lock).
    if (e.target && e.target.closest && e.target.closest('button.sk-custom')) return null;
    return (e.target && e.target.closest && e.target.closest('.sk[data-member]')) || null;
  }
  function cancelTipDelay() { if (tipDelay) { clearTimeout(tipDelay); tipDelay = null; } }
  function noteTouch(e) {
    if (e.pointerType === 'touch' || e.pointerType === 'pen' || (e.touches && e.touches.length)) {
      lastTouchAt = Date.now();
      lastTouchClose = lastTouchAt;
    }
  }
  // Double-tap (touch) or double-click (mouse) toggles a skill lock. A single
  // tap still pins the tooltip, but only after DBL_MS so the second tap can
  // cancel it. Long-press was removed: on Android WebView a 500 ms timer plus
  // the native contextmenu event toggled the same skill twice (lock then unlock,
  // so nothing appeared), and pointercancel / a tight move threshold could
  // cancel the hold before the timer fired. Double-tap is keyed off pointerup
  // and does not depend on a hold surviving cancel or contextmenu.
  document.addEventListener('pointerdown', e => {
    noteTouch(e);
    const sk = skillFromEvent(e);
    if (!sk) {
      if (e.target && e.target.closest && e.target.closest('#skillTip, #eliteDlg')) return;
      if (e.pointerType !== 'mouse') { hideTip(); lastTouchClose = Date.now(); lastTap = null; cancelTipDelay(); }
      else if (pinned || tipAnchor) hideTip();
      return;
    }
  });
  document.addEventListener('pointerup', e => {
    noteTouch(e);
    const sk = skillFromEvent(e);
    if (!sk) return;
    // Mouse uses dblclick / right-click; counting clicks here would also fire
    // the native dblclick and toggle twice. A single left click pins the info box (after the double-click window, so a
    // double-click still only locks) so the mouse can reach the elite's Customize button.
    if (e.pointerType === 'mouse') {
      if (e.button !== 0) return;
      cancelTipDelay();
      tipDelay = setTimeout(() => { tipDelay = null; pinTip(sk, true); }, DBL_MS);
      return;
    }
    if (typeof e.button === 'number' && e.button !== 0) return;
    const i = +sk.dataset.member, slot = +sk.dataset.slot;
    const now = Date.now(), x = e.clientX, y = e.clientY;
    if (lastTap && now - lastTap.t <= DBL_MS && lastTap.i === i && lastTap.slot === slot
        && (x - lastTap.x) * (x - lastTap.x) + (y - lastTap.y) * (y - lastTap.y) <= DBL_PX * DBL_PX) {
      cancelTipDelay();
      lastTap = null;
      hideTip();
      toggleSkillLock(i, slot);
      return;
    }
    lastTap = { t: now, x, y, i, slot, sk };
    cancelTipDelay();
    tipDelay = setTimeout(() => {
      tipDelay = null;
      if (lastTap && lastTap.sk) pinTip(lastTap.sk);
    }, DBL_MS);
  });
  document.addEventListener('pointercancel', () => {
    // A cancelled hold must not count as a tap, but an already-completed first
    // pointerup (lastTap) stays so a second tap can still complete a double-tap.
  });
  document.addEventListener('dblclick', e => {
    const sk = skillFromEvent(e);
    if (!sk) return;
    e.preventDefault();
    cancelTipDelay();
    lastTap = null;
    hideTip();
    toggleSkillLock(+sk.dataset.member, +sk.dataset.slot);
  }, true);
  document.addEventListener('contextmenu', e => {
    const sk = skillFromEvent(e);
    if (!sk) return;
    e.preventDefault();
    e.stopPropagation();
    // Samsung / Android WebView fires contextmenu on a long-press. That must
    // never toggle a lock (it is what made v10 look like “nothing happened”
    // when it also raced the hold timer). Only a real mouse right-click locks.
    if (Date.now() - lastTouchAt < 1500) return;
    if (e.pointerType === 'touch' || e.pointerType === 'pen') return;
    if (typeof e.button === 'number' && e.button !== 2 && e.which !== 3) return;
    hideTip();
    cancelTipDelay();
    lastTap = null;
    toggleSkillLock(+sk.dataset.member, +sk.dataset.slot);
  }, true);
  document.addEventListener('keydown', e => {
    const sk = e.target.closest && e.target.closest('.sk[data-member]');
    if (!sk) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'l' || e.key === 'L' || e.key === 'ContextMenu') {
      e.preventDefault();
      hideTip();
      cancelTipDelay();
      lastTap = null;
      toggleSkillLock(+sk.dataset.member, +sk.dataset.slot);
    }
  });
  window.addEventListener('scroll', () => {
    const tip = document.getElementById('skillTip');
    if (pinned && !(tip && tip.classList.contains('tip-mouse'))) hideTip(); // touch: scrolling closes the box, as before
    lastTap = null;
    cancelTipDelay();
  }, { passive: true });
  // Mouse box: any scroll (the results pane, the setup pane or the window) moves the box with its skill.
  document.addEventListener('scroll', e => {
    const tip = document.getElementById('skillTip');
    if (!tip || tip.style.display !== 'block' || !tip.classList.contains('tip-mouse')) return;
    if (e.target && e.target.nodeType === 1 && tip.contains(e.target)) return;
    followTip();
  }, { capture: true, passive: true });
  // Auto layout only: phone (max-width 520px), tablet (521–1099px, Fold inner / short landscape),
  // desktop (1100px+). The old Desktop view / Mobile toggle is gone; width decides the layout.
  const phoneMq = window.matchMedia('(max-width: 520px)');
  const tabletMq = window.matchMedia('(max-width: 1099px)');
  function appPlatform() {
    if (window.GW_PLATFORM === 'desktop-app') return 'desktop-app';
    const c = window.Capacitor;
    if (c && typeof c.isNativePlatform === 'function' && c.isNativePlatform()) return 'android-app';
    return 'web';
  }
  function autoLayout() { return phoneMq.matches ? 'phone' : tabletMq.matches ? 'tablet' : 'desktop'; }
  function applyLayout() {
    const plat = appPlatform();
    const layout = autoLayout();
    document.body.classList.toggle('mobile', layout === 'phone');
    document.body.classList.toggle('tablet', layout === 'tablet');
    document.body.classList.toggle('desktop-app', plat === 'desktop-app');
    document.body.classList.toggle('android-app', plat === 'android-app');
    document.body.dataset.layout = layout;
    document.body.dataset.platform = plat;
    const fold = document.getElementById('partySetup');
    if (fold && layout === 'desktop') fold.open = true;
    if (typeof applyWideUi === 'function') applyWideUi();
    syncGoBarSpace();
  }
  function syncGoBarSpace() {
    const row = document.querySelector('.go-row');
    if (!row) return;
    const h = Math.ceil(row.getBoundingClientRect().height);
    document.documentElement.style.setProperty('--go-bar-height', h + 'px');
  }
  const listen = (mq, fn) => { if (mq.addEventListener) mq.addEventListener('change', fn); else if (mq.addListener) mq.addListener(fn); };
  listen(phoneMq, applyLayout); listen(tabletMq, applyLayout);
  const favEl = $('#favorites'), histEl = $('#history');
  if (favEl) favEl.addEventListener('click', libClick);
  if (histEl) histEl.addEventListener('click', libClick);
  function restoreSession() {
    if (!S) return false;
    let rec;
    try { rec = S.loadSession(); } catch (e) { return false; }
    if (!rec) return false;
    // 12-11: settings changed before the first Generate (Team Needs, party size, slots) are kept too.
    if (!rec.members || !rec.members.length) {
      if (!rec.settings && !rec.slots) return false;
      try {
        applyPackedSettings(rec.settings, rec.slots);
        result = null;
        const st0 = $('#status');
        if (st0) { st0.className = 'status'; st0.textContent = 'Restored your settings. Press Generate for a party.'; }
        renderSlots();
        if (typeof renderTeamNeeds === 'function') renderTeamNeeds();
        return true;
      } catch (e) { return false; }
    }
    try {
      applyPackedSettings(rec.settings, rec.slots);
      if (rec.staleParty || !rec.members || !rec.members.length) {
        result = null;
        const st0 = $('#status');
        if (st0) { st0.className = 'status'; st0.textContent = rec.staleParty ? 'Restored your settings. The previous party was cleared by Reset — press Generate for a new party.' : 'Restored your settings. Press Generate when you are ready.'; }
        renderSlots();
        if (typeof renderTeamNeeds === 'function') renderTeamNeeds();
        return true;
      }
      result = E.hydrateParty({ members: rec.members, allegiance: rec.allegiance, teamScore: rec.teamScore, warnings: rec.warnings, settings: rec.settings }, rec.settings);
      lastSpec = currentSpec();
      const st = $('#status');
      if (st) { st.className = importNote() ? 'status err' : 'status'; st.textContent = 'Restored the last party and its locks.' + importNote(); }
      renderSlots();
      render();
      return true;
    } catch (e) { return false; }
  }
  // ---------- Never Use list (420.69.49, AMG) ----------
  const BAN_SKILLS = (() => {
    const seen = new Set(), out = [];
    (window.GW_SKILLS || []).forEach(s => { if (s && s.n && !seen.has(s.n)) { seen.add(s.n); out.push({ n: s.n, p: s.p, i: s.i, e: !!s.e, v: !!s.v, key: s.n.toLowerCase().replace(/["'!.,]/g, '') }); } });
    return out.sort((a, b) => a.key.localeCompare(b.key));
  })();
  const banSkill = name => BAN_SKILLS.find(x => x.n === name) || null;
  function setNeverUse(list) {
    const known = new Set(BAN_SKILLS.map(x => x.n));
    neverUse = [...new Set((list || []).filter(n => typeof n === 'string' && (known.has(n) || !BAN_SKILLS.length)))];
    if (typeof E.setUserBans === 'function') E.setUserBans(neverUse);
    renderNeverUse();
  }
  function addNeverUse(name) {
    if (!name || neverUse.includes(name)) return;
    neverUse.push(name);
    // a lock on that skill would ask for it back, so it goes too
    slots.forEach(sl => {
      if (!sl || !Array.isArray(sl.locked) || !sl.locked.length) return;
      sl.locked = sl.locked.filter(item => { const p = (E.parseLockItems([item]) || [])[0]; return !(p && p.n === name); });
    });
    if (typeof E.setUserBans === 'function') E.setUserBans(neverUse);
    renderNeverUse();
    persistSession();
  }
  function removeNeverUse(name) {
    neverUse = neverUse.filter(n => n !== name);
    if (typeof E.setUserBans === 'function') E.setUserBans(neverUse);
    renderNeverUse();
    persistSession();
  }
  function renderNeverUse() {
    const box = document.getElementById('banList'); if (!box) return;
    if (!neverUse.length) { box.innerHTML = '<p class="ban-empty">No skills on your list.</p>'; return; }
    box.innerHTML = `<p class="ban-count">${neverUse.length} skill${neverUse.length === 1 ? '' : 's'} never used</p><div class="ban-chips">${neverUse.map(n => {
      const k = banSkill(n);
      return `<span class="ban-chip${k && k.e ? ' elite' : ''}">${k && k.i ? `<img src="${esc(k.i)}" alt="" loading="lazy" draggable="false">` : ''}<span>${esc(n)}</span><button type="button" data-unban="${esc(n)}" aria-label="Take ${esc(n)} off the list" title="Take it off the list">✕</button></span>`;
    }).join('')}</div>`;
  }
  (function wireNeverUse() {
    const input = document.getElementById('banSearch'), list = document.getElementById('banSuggest'), box = document.getElementById('banList');
    if (!input || !list) return;
    let hits = [], active = -1;
    const close = () => { list.hidden = true; list.innerHTML = ''; hits = []; active = -1; input.setAttribute('aria-expanded', 'false'); };
    const paint = () => {
      list.innerHTML = hits.map((k, j) => `<div class="ban-opt${j === active ? ' on' : ''}${k.e ? ' elite' : ''}" role="option" id="banOpt${j}" aria-selected="${j === active ? 'true' : 'false'}" data-pick="${esc(k.n)}">${k.i ? `<img src="${esc(k.i)}" alt="" loading="lazy" draggable="false">` : ''}<span class="bn">${esc(k.n)}</span><small>${esc(k.p || '')}${k.e ? ' · Elite' : ''}${k.v ? ' · PvE' : ''}</small></div>`).join('') || '<div class="ban-none">No skill by that name.</div>';
      list.hidden = false; input.setAttribute('aria-expanded', 'true');
      if (active >= 0) input.setAttribute('aria-activedescendant', 'banOpt' + active); else input.removeAttribute('aria-activedescendant');
    };
    const search = () => {
      const q = input.value.toLowerCase().replace(/["'!.,]/g, '').trim();
      if (q.length < 2) { close(); return; }
      const starts = [], words = [], has = [];
      for (const k of BAN_SKILLS) {
        if (neverUse.includes(k.n)) continue;
        if (k.key.startsWith(q)) starts.push(k);
        else if (k.key.split(/\s+/).some(w => w.startsWith(q))) words.push(k);
        else if (k.key.includes(q)) has.push(k);
      }
      hits = starts.concat(words, has).slice(0, 10); active = hits.length ? 0 : -1; paint();
    };
    const pick = name => { addNeverUse(name); input.value = ''; close(); input.focus(); };
    input.addEventListener('input', search);
    input.addEventListener('focus', () => { if (input.value.trim().length >= 2) search(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' && hits.length) { e.preventDefault(); active = (active + 1) % hits.length; paint(); }
      else if (e.key === 'ArrowUp' && hits.length) { e.preventDefault(); active = (active - 1 + hits.length) % hits.length; paint(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (hits[active]) pick(hits[active].n); }
      else if (e.key === 'Escape') { close(); }
    });
    list.addEventListener('mousedown', e => e.preventDefault()); // keep focus in the box while picking
    list.addEventListener('click', e => { const o = e.target.closest('[data-pick]'); if (o) pick(o.dataset.pick); });
    document.addEventListener('click', e => { if (!e.target.closest('.ban-search')) close(); });
    if (box) box.addEventListener('click', e => { const b = e.target.closest('[data-unban]'); if (b) removeNeverUse(b.dataset.unban); });
    renderNeverUse();
  })();
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#skillTip button.tt-ban');
    if (!b || b.disabled) return;
    e.preventDefault();
    const name = b.dataset.banName;
    addNeverUse(name);
    hideTip();
    const st = $('#status');
    if (st) { st.className = 'status'; st.textContent = name + ' is on your Never Use list. It stays on the bars shown until you Generate or Re-roll.'; }
  });
  // ---------- elite Customize (v420.69-14, Aaron t220u) ----------
  function memberSlotLabel(i) { return 'Party member ' + (i + 1) + ' · ' + (i === 0 ? 'Player' : 'Hero'); }
  function closeEliteDlg() { const d = document.getElementById('eliteDlg'); if (d) d.remove(); }
  function openCustomizeDlg(i, slot, kind) {
    if (!result || !result.members[i]) return;
    if (slots[i] && slots[i].buildLocked) return;
    hideTip(); cancelTipDelay(); lastTap = null;
    closeEliteDlg();
    const m = result.members[i];
    const isElite = kind === 'elite' || (m.bar[slot] && m.bar[slot].e);
    const groups = isElite ? E.eliteOptions(m, i) : E.skillOptions(m, i, slot);
    const pref = (slots[i] && slots[i].preferred) || '';
    const strict = false;
    const cur = isElite ? m.bar.find(x => x.e) : m.bar[slot];
    const what = isElite ? 'elite' : 'skill';
    const body = groups.map(g => `<section class="el-group"><h4>${esc(g.profession)} · ${esc(g.label)}</h4><div class="el-list">${g.skills.map(x => {
      const off = pref && strict && x.attr !== pref;
      return `<button type="button" class="el-opt${x.current ? ' current' : ''}" data-pick="${esc(x.name)}"${x.current ? ' aria-current="true" disabled' : ''} title="${esc(x.name + (x.current ? ' (current ' + what + ')' : off ? ' – not from the main attribute ' + pref : ''))}"><img src="${esc(x.skill.i)}" alt="${esc(x.name)}" draggable="false"><span class="el-name">${esc(x.name)}</span>${x.current ? '<span class="el-cur">current</span>' : ''}${x.pve ? '<span class="el-tag">PvE only</span>' : ''}${off ? '<span class="el-tag warn">not ' + esc(pref) + '</span>' : ''}</button>`;
    }).join('')}</div></section>`).join('');
    const d = document.createElement('div');
    d.id = 'eliteDlg'; d.className = 'el-dlg'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', isElite ? 'Choose an Elite Skill' : 'Choose a Skill');
    d.innerHTML = `<div class="el-panel"><div class="el-head"><div><b>${isElite ? 'Choose an Elite' : 'Choose a Skill'}</b><small>${esc(memberSlotLabel(i))} · ${esc(m.primary)}/${esc(m.secondary === 'None' ? 'no secondary' : m.secondary)} · now ${esc(cur ? cur.n : '–')}</small></div><button type="button" class="el-close" aria-label="Close">✕</button></div>
      <p class="el-note">Pick one to replace this ${what} on the bar. The other 7 skills stay; attribute points are re-done and the new ${what} is locked, so Re-roll keeps it.</p>
      <div class="el-body">${body || '<p>No skills available.</p>'}</div></div>`;
    d.addEventListener('click', e => {
      if (e.target === d || e.target.closest('.el-close')) return closeEliteDlg();
      const b = e.target.closest('button.el-opt'); if (b && !b.disabled) applyCustomSkill(i, isElite ? null : slot, b.dataset.pick, isElite);
    });
    document.body.appendChild(d);
    const first = d.querySelector('.el-opt.current') || d.querySelector('.el-opt');
    if (first) first.scrollIntoView({ block: 'center' });
    const c = d.querySelector('.el-close'); if (c) c.focus({ preventScroll: true });
  }
  function applyCustomSkill(i, slot, name, isElite) {
    const st = $('#status');
    let o;
    try {
      o = isElite
        ? E.replaceElite(result, i, name, settings(), { preferred: (slots[i] && slots[i].preferred) || '' })
        : E.replaceSkill(result, i, slot, name, settings(), { preferred: (slots[i] && slots[i].preferred) || '' });
    } catch (err) {
      if (st) { st.className = 'status err'; st.textContent = 'Could not change the ' + (isElite ? 'elite' : 'skill') + ': ' + (err && err.message ? err.message : err); }
      closeEliteDlg(); return;
    }
    const prevBar = result.members[i].bar;
    const oldSk = prevBar[o.slot];
    const old = oldSk.n;
    const oldAttr = oldSk.realAttr;
    const keepSeed = result.seed;
    result = o.result; if (keepSeed != null) result.seed = keepSeed;
    slots[i].locked = parseLocks(slots[i].locked).filter(l => l.slot !== o.slot && l.n !== old && l.n !== name).concat([{ n: name, slot: o.slot }]);
    const newSk = result.members[i].bar[o.slot];
    const newAttr = newSk && newSk.realAttr;
    let retuned = 0;
    if (oldAttr && newAttr && oldAttr !== newAttr && typeof E.retuneLeftoverLine === 'function') {
      const leftover = (result.members[i].bar || []).filter((s, k) => s && !s.e && s.realAttr === oldAttr && !(slots[i] && (slots[i].locked || []).some(l => l.n === s.n || l.slot === k)));
      if (leftover.length && window.confirm(memberSlotLabel(i) + ': the ' + (isElite ? 'elite' : 'skill') + ' moved from ' + oldAttr + ' to ' + newAttr + '. Replace ' + leftover.length + ' leftover ' + oldAttr + ' skill' + (leftover.length === 1 ? '' : 's') + ' with ' + newAttr + ' skills? Locked skills will be left alone.')) {
        E.retuneLeftoverLine(result, i, oldAttr, newAttr, settings(), result.allegiance);
        retuned = leftover.length;
      }
    }
    // 420.69.50: replacing leftover skills re-sorts the bar, so a lock's slot can point at a different skill
    // afterwards (the new pick then showed no padlock). Point every lock of this member at where its skill is now.
    {
      const nb = (result.members[i].bar || []).map(x => x && x.n);
      slots[i].locked = parseLocks(slots[i].locked).map(l => { const k = nb.indexOf(l.n); return k >= 0 && k !== l.slot ? { n: l.n, slot: k } : l; });
    }
    if (st) {
      const warn = (result.warnings || []).filter(w => /^Main attribute \(/.test(w));
      st.className = warn.length ? 'status err' : 'status';
      const kind = isElite ? 'elite' : 'skill';
      st.textContent = memberSlotLabel(i) + ': ' + kind + ' changed from ' + old + ' to ' + name + ' (locked).' + (oldAttr && newAttr && oldAttr !== newAttr ? ' Attribute: ' + oldAttr + ' → ' + newAttr + '.' : '') + (retuned ? ' Replaced leftover ' + oldAttr + ' skills.' : '') + (warn.length ? ' Warning: ' + warn.join(' ') : '');
    }
    closeEliteDlg();
    pendingHistory = true;
    persistSession();
    renderSlots();
    render();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#skillTip button.tt-custom, button.sk-custom');
    if (b && !b.disabled) { e.preventDefault(); openCustomizeDlg(+b.dataset.custom, +b.dataset.slot, b.dataset.kind); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeCardFocus(); closeEliteDlg(); closeGuide(); }
    const typing = e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName);
    if (!typing && (e.ctrlKey || e.metaKey) && document.body.classList.contains('wide-ui')) {
      if (e.key === '=' || e.key === '+' || e.key === 'Add') { e.preventDefault(); bumpZoom(ZOOM_STEP); }
      else if (e.key === '-' || e.key === '_' || e.key === 'Subtract') { e.preventDefault(); bumpZoom(-ZOOM_STEP); }
      else if (e.key === '0' || e.key === 'Digit0' || e.key === 'Numpad0') { e.preventDefault(); layoutState.zoom = 100; applyZoom(); saveLayout(); }
    }
  });
  // ---------- How to use guide (v420.69-14, Aaron t221u) ----------
  function openGuide() {
    const g = document.getElementById('guide'); if (!g) return;
    hideTip(); closeEliteDlg();
    g.hidden = false; document.body.classList.add('guide-open');
    const body = g.querySelector('.guide-body'); if (body) body.scrollTop = 0;
    const c = g.querySelector('.guide-close'); if (c) c.focus({ preventScroll: true });
  }
  function closeGuide() { const g = document.getElementById('guide'); if (g && !g.hidden) { g.hidden = true; document.body.classList.remove('guide-open'); const b = $('#howTo'); if (b) b.focus({ preventScroll: true }); } }
  if ($('#howTo')) $('#howTo').addEventListener('click', openGuide);
  if (document.getElementById('guide')) document.getElementById('guide').addEventListener('click', e => {
    if (e.target.id === 'guide' || e.target.closest('.guide-close')) return closeGuide();
    const a = e.target.closest('a[href^="#g-"]');
    if (a) { e.preventDefault(); const t = document.getElementById(a.getAttribute('href').slice(1)); if (t) t.scrollIntoView({ block: 'start' }); }
  });
  applyLayout();
  syncGoBarSpace();
  window.addEventListener('resize', syncGoBarSpace);
  if (window.ResizeObserver) {
    const row = document.querySelector('.go-row');
    if (row) new ResizeObserver(syncGoBarSpace).observe(row);
  }
  if (typeof wirePinHeroOrder === 'function') wirePinHeroOrder();
  renderSlots();
  wireTeamNeeds();
  loadPools();
  // NB-11 fix 18: first launch does not auto-Generate; the player sets the party up first.
  if (!restoreSession()) { const st0 = $('#status'); if (st0) { st0.className = 'status'; st0.textContent = 'Set up your party, then press Generate.'; } }
}
)();
