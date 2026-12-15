/* Favorites and History for BakedBar. Persisted in localStorage so the same data
   is available in the browser, the Capacitor APK, and the Electron EXE. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GWStore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const FAV_KEY = 'gwbge.favorites.v1';
  const HIST_KEY = 'gwbge.history.v1';
  const SESSION_KEY = 'gwbge.session.v1';
  const HIST_MAX = 50;
  const mem = {};

  function storage() {
    try {
      const ls = typeof localStorage !== 'undefined' ? localStorage : null;
      if (!ls) return null;
      const k = '__gwbge_probe';
      ls.setItem(k, '1');
      ls.removeItem(k);
      return ls;
    } catch (e) { return null; }
  }

  function load(key, fallback) {
    const ls = storage();
    try {
      const raw = ls ? ls.getItem(key) : mem[key];
      if (!raw) return fallback;
      const v = JSON.parse(raw);
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function save(key, val) {
    const raw = JSON.stringify(val);
    const ls = storage();
    if (ls) {
      try { ls.setItem(key, raw); return true; }
      catch (e) { /* quota or private mode */ }
    }
    mem[key] = raw;
    return !ls;
  }

  function uid() {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }
  function codesKey(members) {
    return (members || []).map(m => m.code).join('|');
  }

  function listFavorites() { return load(FAV_KEY, []); }
  function listHistory() { return load(HIST_KEY, []); }

  function isBuildStarred(code) {
    if (!code) return false;
    return listFavorites().some(f => f.kind === 'build' && f.member && f.member.code === code);
  }
  function isTeamStarred(members) {
    const k = codesKey(members);
    if (!k) return false;
    return listFavorites().some(f => f.kind === 'team' && codesKey(f.members) === k);
  }

  function addBuildFavorite(member, extra) {
    extra = extra || {};
    const list = listFavorites();
    if (list.some(f => f.kind === 'build' && f.member && f.member.code === member.code)) return list;
    list.unshift({
      id: uid(),
      kind: 'build',
      savedAt: Date.now(),
      title: extra.title || ((member.name || 'Build') + ' (' + (member.primary || '') + '/' + (member.secondary || 'x') + ')'),
      member: member,
      settings: extra.settings || null,
    });
    save(FAV_KEY, list);
    return list;
  }
  function addTeamFavorite(party, extra) {
    extra = extra || {};
    const list = listFavorites();
    const k = codesKey(party.members);
    if (list.some(f => f.kind === 'team' && codesKey(f.members) === k)) return list;
    list.unshift({
      id: uid(),
      kind: 'team',
      savedAt: Date.now(),
      title: extra.title || ((party.members || []).length + '-member team'),
      members: party.members,
      allegiance: party.allegiance || null,
      teamScore: party.teamScore,
      scoreModel: party.scoreModel || null,
      warnings: party.warnings || [],
      settings: extra.settings || null,
      slots: extra.slots || null,
    });
    save(FAV_KEY, list);
    return list;
  }
  function removeFavorite(id) {
    const list = listFavorites().filter(f => f.id !== id);
    save(FAV_KEY, list);
    return list;
  }
  function unstarBuild(code) {
    const list = listFavorites().filter(f => !(f.kind === 'build' && f.member && f.member.code === code));
    save(FAV_KEY, list);
    return list;
  }
  function unstarTeam(members) {
    const k = codesKey(members);
    const list = listFavorites().filter(f => !(f.kind === 'team' && codesKey(f.members) === k));
    save(FAV_KEY, list);
    return list;
  }
  function toggleBuildFavorite(member, extra) {
    if (isBuildStarred(member.code)) { unstarBuild(member.code); return false; }
    addBuildFavorite(member, extra);
    return true;
  }
  function toggleTeamFavorite(party, extra) {
    if (isTeamStarred(party.members)) { unstarTeam(party.members); return false; }
    addTeamFavorite(party, extra);
    return true;
  }

  function pushHistory(party, extra) {
    extra = extra || {};
    if (!party || !party.members || !party.members.length) return listHistory();
    const rec = {
      id: uid(),
      at: Date.now(),
      title: extra.title || ((party.members.length) + '-member team'),
      members: party.members,
      allegiance: party.allegiance || null,
      teamScore: party.teamScore,
      scoreModel: party.scoreModel || null,
      warnings: party.warnings || [],
      settings: extra.settings || null,
      slots: extra.slots || null,
    };
    const list = listHistory();
    // If the same party was just generated (identical codes), move it to the top instead of duplicating.
    const k = codesKey(rec.members);
    const next = [rec].concat(list.filter(h => codesKey(h.members) !== k)).slice(0, HIST_MAX);
    save(HIST_KEY, next);
    return next;
  }
  function clearHistory() {
    save(HIST_KEY, []);
    return [];
  }
  function getHistory(id) { return listHistory().find(h => h.id === id) || null; }
  function getFavorite(id) { return listFavorites().find(f => f.id === id) || null; }

  function loadSession() { return load(SESSION_KEY, null); }
  function saveSession(data) { return save(SESSION_KEY, data); }
  function clearSession() {
    const ls = storage();
    if (ls) { try { ls.removeItem(SESSION_KEY); } catch (e) { /* off */ } }
    delete mem[SESSION_KEY];
  }

  function exportFavorites() {
    return JSON.stringify({ version: 1, exportedAt: Date.now(), favorites: listFavorites() }, null, 2);
  }
  function importFavorites(json) {
    const data = typeof json === 'string' ? JSON.parse(json) : json;
    const incoming = (data && Array.isArray(data.favorites)) ? data.favorites : (Array.isArray(data) ? data : null);
    if (!incoming) throw new Error('not a favorites list');
    const list = listFavorites().slice();
    const seen = new Set(list.map(x => x && x.id));
    let added = 0;
    for (const f of incoming) {
      if (!f || typeof f !== 'object') continue;
      const id = f.id || uid();
      if (seen.has(id)) continue;
      list.push(Object.assign({}, f, { id }));
      seen.add(id);
      added++;
    }
    save(FAV_KEY, list);
    return { added, total: list.length };
  }
  function formatWhen(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return '';
    const pad = n => (n < 10 ? '0' : '') + n;
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  return {
    FAV_KEY, HIST_KEY, SESSION_KEY, HIST_MAX,
    listFavorites, listHistory,
    isBuildStarred, isTeamStarred,
    addBuildFavorite, addTeamFavorite, removeFavorite, unstarBuild, unstarTeam,
    toggleBuildFavorite, toggleTeamFavorite,
    pushHistory, clearHistory, getHistory, getFavorite,
    loadSession, saveSession, clearSession,
    codesKey, formatWhen, snapshotMemberHint: codesKey, exportFavorites, importFavorites,
    // test hook
    _load: load, _save: save, _storage: storage,
  };
});
