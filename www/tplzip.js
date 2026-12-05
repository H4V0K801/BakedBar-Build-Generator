/* Skill template files: file names and a tiny store-only (uncompressed) zip writer. No dependencies.
   Works in the browser (window.GWTemplates) and in Node (module.exports). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GWTemplates = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const titleCase = t => String(t).replace(/\b([a-z])/g, c => c.toUpperCase());
  // "Player - Minion Master (N-Mo).txt": slot - build name/role (primary-secondary). Only filename-safe characters.
  function fileName(slot, label, abbr) {
    const safe = x => String(x).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').replace(/\s+/g, ' ').trim();
    return safe(slot + ' - ' + titleCase(label) + ' (' + String(abbr).replace(/\//g, '-') + ')').replace(/[. ]+$/, '') + '.txt';
  }
  // identical names get " (2)", " (3)" ... (case-insensitive, like Windows)
  function dedupe(names) {
    const seen = new Map();
    return names.map(n => {
      let out = n, k = 2; const base = n.replace(/\.txt$/i, '');
      while (seen.has(out.toLowerCase())) out = base + ' (' + k++ + ').txt';
      seen.set(out.toLowerCase(), true); return out;
    });
  }
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  const utf8 = s => (typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(s) : Uint8Array.from(Buffer.from(s, 'utf8')));
  // files: [{ name, text }] -> Uint8Array of a zip archive (method 0 = stored, UTF-8 names)
  function zip(files, date) {
    const d = date || new Date();
    const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const day = ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const parts = [], central = []; let off = 0;
    for (const f of files) {
      const name = utf8(f.name), data = utf8(f.text), crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, time, true); h.setUint16(12, day, true); h.setUint32(14, crc, true);
      h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, time, true); c.setUint16(14, day, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
      c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), name);
      off += 30 + name.length + data.length;
    }
    const csize = central.reduce((a, x) => a + x.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
    e.setUint32(12, csize, true); e.setUint32(16, off, true);
    const all = parts.concat(central, [new Uint8Array(e.buffer)]), out = new Uint8Array(all.reduce((a, x) => a + x.length, 0));
    let p = 0; for (const x of all) { out.set(x, p); p += x.length; }
    return out;
  }
  const pad = n => String(n).padStart(2, '0');
  const zipName = d => { d = d || new Date(); return 'BakedBar Party Builds ' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + pad(d.getMinutes()) + '.zip'; };
  return { fileName, dedupe, zip, zipName, crc32 };
});
