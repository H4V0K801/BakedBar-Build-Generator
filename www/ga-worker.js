/* v420.69-25: genetic party search in a Web Worker. Falls back to a sync engine call in Node and Electron. */
/* global GWEngine, importScripts */
importScripts('codec.js', 'engine.js');
var _cancel = { v: false };

onmessage = function (ev) {
  var msg = ev.data || {};
  try {
    if (msg.type === 'init') {
      if (typeof GWEngine === 'undefined') throw new Error('engine failed to load');
      GWEngine.init(msg.skills);
      if (msg.pools) {
        try { GWEngine.setPools(msg.pools); } catch (e) { /* ignore bad pools */ }
      }
      if (msg.ideas && GWEngine.setIdeas) {
        try { GWEngine.setIdeas(msg.ideas); } catch (e) { /* ignore bad idea data */ } // 420.69.42 build-idea library
      }
      postMessage({ type: 'ready' });
      return;
    }
    if (msg.type === 'cancel') {
      _cancel.v = true;
      return;
    }
    if (msg.type === 'generate') {
      _cancel = { v: false };
      if (!GWEngine) throw new Error('call init first');
      var r = GWEngine.generateParty(msg.spec, msg.settings, msg.seed, msg.prev, {
        cancelled: function () { return !!_cancel.v; },
        onProgress: function (info) { postMessage({ type: 'progress', job: msg.job, info: info }); }
      });
      postMessage({ type: 'result', job: msg.job, result: r, cancelled: !!_cancel.v });
      return;
    }
  } catch (err) {
    postMessage({ type: 'error', job: msg && msg.job, error: String(err && err.message ? err.message : err) });
  }
};
