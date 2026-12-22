/* atelier.js : qui dessine, et quand. Les modules de dessin sont purs (aucun accès à la page) : chacun s'inscrit
   par RIGMOD(fn), s'exécute ici, puis son texte est recopié dans un ou deux travailleurs d'arrière-plan. Ceux-ci
   cuisent sprites et décors pendant que le jeu tourne. Travailleur refusé (bac à sable strict) : les mêmes tâches
   passent une par une entre deux images. RIG.SYNC = true : tout, tout de suite (captures, planche). */
var RIGMOD = (function (root) {
  'use strict';
  const RIG = root.RIG || (root.RIG = {}), JOBS = (RIG.JOBS = RIG.JOBS || {}), mods = [], Q = [], sent = new Map(); let pool = null, seq = 0, tick = 0;
  const add = (f) => { mods.push(f); f(root); };

  function close() { if (!pool) return; for (const w of pool) w.terminate && w.terminate(); pool = []; Q.unshift(...sent.values()); sent.clear(); } // plus de travailleur : on reprend ses tâches ici
  function open() {
    pool = []; if (typeof Worker === 'undefined' || typeof Blob === 'undefined') return;
    try {
      const main = function (e) { const q = e.data, r = self.RIG.JOBS[q[1]].apply(null, q[2]), b = []; for (const k in r) if (ArrayBuffer.isView(r[k])) b.push(r[k].buffer); self.postMessage([q[0], r], b); };
      const src = 'var RIG={JOBS:{}},RIGMOD=function(f){f(self)};\n' + mods.map((f) => '(' + f + ')(self);').join('\n') + '\nself.onmessage=' + main, url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
      for (let i = Math.min(2, Math.max(1, (root.navigator.hardwareConcurrency || 2) - 1)); i > 0; i--) {
        const w = new Worker(url); w.n = 0; w.onerror = (e) => { if (e.preventDefault) e.preventDefault(); close(); }; w.onmessage = (e) => { const j = sent.get(e.data[0]); w.n--; w.ok = true; if (j) { sent.delete(e.data[0]); j.cb(e.data[1]); } pump(); }; pool.push(w);
      }
      setTimeout(() => { if (pool.length && sent.size && !pool.some((w) => w.ok)) close(); }, 4000); // muet : on s'en passe
    } catch (err) { close(); }
  }
  function pump() { for (let d = 0; d < 2; d++) for (const w of pool) if (Q.length && w.n <= d) { const j = Q.shift(); w.n++; sent.set(j.id, j); w.postMessage([j.id, j.fn, j.args]); } }

  /* demander un dessin : le résultat arrive par cb. o.front : passe devant ; o.tag : pour pouvoir l'annuler */
  RIG.ask = function (fn, args, cb, o = {}) { if (RIG.SYNC) return cb(JOBS[fn](...args)); if (!pool) open(); const j = { id: ++seq, fn, args, cb, tag: o.tag, off: o.off }; if (o.front) Q.unshift(j); else Q.push(j); if (pool.length) pump(); return j; };
  RIG.hurry = (j) => { const i = Q.indexOf(j); if (i > 0) { Q.splice(i, 1); Q.unshift(j); } };
  RIG.drop = (test) => { for (let i = Q.length - 1; i >= 0; i--) if (Q[i].tag && test(Q[i].tag)) { const j = Q.splice(i, 1)[0]; if (j.off) j.off(); } };
  /* appelé à chaque image : ne fait rien quand un travailleur est là */
  RIG.work = function (busy) { if (pool && pool.length) return; if (!Q.length || (busy && ++tick % 3)) return; const j = Q.shift(); j.cb(JOBS[j.fn](...j.args)); };
  RIG.flushJobs = () => { close(); while (Q.length) { const j = Q.shift(); j.cb(JOBS[j.fn](...j.args)); } }; // tout finir ici et maintenant
  return add;
})(typeof window !== 'undefined' ? window : globalThis);
