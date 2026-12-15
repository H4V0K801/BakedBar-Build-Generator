// Capacitor-aware save/copy helpers. Used by app.js on native; browser path stays in app.js.
// window.Capacitor is injected by the native WebView after `npx cap sync`.
// Save writes to the app's external files dir (works on Android 8+ without a storage
// permission), best-effort copies into public Documents, then offers the system Share sheet.
(function (root) {
  'use strict';
  function isNative() {
    const c = root.Capacitor;
    return !!(c && typeof c.isNativePlatform === 'function' && c.isNativePlatform());
  }
  function plugins() {
    return (root.Capacitor && root.Capacitor.Plugins) || {};
  }
  function blobToBase64(blob) {
    if (typeof FileReader === 'undefined') {
      return Promise.resolve(blob).then(async b => {
        if (typeof Buffer !== 'undefined' && Buffer.isBuffer(b)) return b.toString('base64');
        if (b && typeof b.arrayBuffer === 'function') {
          const ab = await b.arrayBuffer();
          if (typeof Buffer !== 'undefined') return Buffer.from(ab).toString('base64');
        }
        throw new Error('no FileReader');
      });
    }
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => {
        const s = String(r.result || '');
        const i = s.indexOf(',');
        resolve(i >= 0 ? s.slice(i + 1) : s);
      };
      r.onerror = () => reject(r.error || new Error('read failed'));
      r.readAsDataURL(blob);
    });
  }
  async function writeOne(Filesystem, name, data, directory) {
    const path = 'BakedBar Builds/' + name;
    await Filesystem.writeFile({ path, data, directory, recursive: true });
    let uri = null;
    if (typeof Filesystem.getUri === 'function') {
      const res = await Filesystem.getUri({ path, directory });
      uri = res && res.uri;
    }
    return uri;
  }
  async function saveFile(name, blob) {
    if (!isNative()) return 'browser';
    const p = plugins();
    const Filesystem = p.Filesystem;
    if (!Filesystem || typeof Filesystem.writeFile !== 'function') throw new Error('Filesystem plugin unavailable');
    const data = await blobToBase64(blob);
    // EXTERNAL = app-specific storage; no permission needed on Android 8+.
    const uri = await writeOne(Filesystem, name, data, 'EXTERNAL');
    try { await writeOne(Filesystem, name, data, 'DOCUMENTS'); } catch (e) { /* public Documents may be blocked on Android 11+ */ }
    if (p.Share && typeof p.Share.share === 'function' && uri) {
      await p.Share.share({ title: name, files: [uri], dialogTitle: 'Save ' + name });
    }
    return 'native';
  }
  async function copyText(text) {
    if (!isNative()) return 'browser';
    const Clipboard = plugins().Clipboard;
    if (!Clipboard || typeof Clipboard.write !== 'function') throw new Error('Clipboard plugin unavailable');
    await Clipboard.write({ string: text });
    return 'native';
  }
  const api = { isNative, saveFile, copyText, blobToBase64 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GWNative = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
