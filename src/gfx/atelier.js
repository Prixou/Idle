/* atelier.js : qui dessine, et quand. Les modules de dessin sont purs (aucun accès à la page) : chacun s'inscrit
   par RIGMOD(fn), s'exécute ici, puis son texte est recopié dans un ou deux travailleurs d'arrière-plan. Ceux-ci
   cuisent sprites et décors pendant que le jeu tourne. Travailleur refusé (bac à sable strict) : les mêmes tâches
   passent une par une entre deux images. RIG.SYNC = true : tout, tout de suite (captures, planche). */
var RIGMOD = (function (root) {
  'use strict';
  const RIG = root.RIG || (root.RIG = {}), JOBS = (RIG.JOBS = RIG.JOBS || {}), mods = [], Q = [], FOND = [], sent = new Map(); let pool = null, seq = 0, tick = 0;
  const add = (f) => { mods.push(f); f(root); };

  function close() { if (!pool) return; for (const w of pool) w.terminate && w.terminate(); pool = []; Q.unshift(...sent.values()); Q.push(...FOND.splice(0)); sent.clear(); } // plus de travailleur : on reprend ses tâches ici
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
  function pump() { for (let d = 0; d < 2; d++) for (const w of pool) if ((Q.length || FOND.length) && w.n <= d) { const j = Q.shift() || FOND.shift(); w.n++; sent.set(j.id, j); w.postMessage([j.id, j.fn, j.args]); } }

  /* les décors redemandés à chaque visite d'un lieu (mine, salle du héros) sont gardés : 16 Mo au plus, les moins vus partent d'abord */
  const GARDE = { mine: 1, heros: 1 }, MEMO = new Map(); let lourd = 0; const pese = (r) => { let n = 0; for (const k in r) if (ArrayBuffer.isView(r[k])) n += r[k].byteLength; return n; };
  function retenir(k, r) { if (MEMO.has(k)) return; MEMO.set(k, r); lourd += pese(r); while (lourd > 16e6 && MEMO.size > 1) { const [a, b] = MEMO.entries().next().value; MEMO.delete(a); lourd -= pese(b); } }

  /* demander un dessin : le résultat arrive par cb. o.front : passe devant ; o.tag : pour pouvoir l'annuler.
     RIG.enFond = true : ce qui est demandé alors ne passe qu'une fois tout le reste fini (lieux peints d'avance) */
  RIG.ask = function (fn, args, cb, o = {}) {
    if (RIG.SYNC) return cb(JOBS[fn](...args)); if (GARDE[fn]) { const k = fn + JSON.stringify(args), r = MEMO.get(k), f = cb; if (r) { MEMO.delete(k); MEMO.set(k, r); cb(r); return; } cb = (x) => { retenir(k, x); f(x); }; } if (!pool) open(); const j = { id: ++seq, fn, args, cb, tag: o.tag, off: o.off, scene: RIG.scene }; if (RIG.enFond && pool.length) FOND.push(j); else if (o.front) Q.unshift(j); else Q.push(j); if (pool.length) pump(); return j;
  };
  RIG.file = () => ({ attente: Q.length, fond: FOND.length, encours: sent.size, travailleurs: pool ? pool.length : 0 }); // pour les mesures
  RIG.enFond = false; RIG.arriere = () => !!pool && pool.some((w) => w.ok); // un travailleur répond : on peut peindre d'avance
  /* cette tâche d'abord ; doux : seulement la sortir de l'arrière-plan */
  RIG.hurry = (j, doux) => { if (doux && RIG.enFond) return; j.scene = RIG.scene; const f = FOND.indexOf(j); if (f >= 0) { FOND.splice(f, 1); if (doux) Q.push(j); else Q.unshift(j); return; } if (doux) return; const i = Q.indexOf(j); if (i > 0) { Q.splice(i, 1); Q.unshift(j); } };
  /* on change de scène : ce que les autres attendaient encore passe en arrière-plan, ce que celle-ci attendait déjà revient devant (les icônes et les visages de l'interface gardent leur place) */
  const SCENIQUE = /^(cel|cime|cite|dehors|heros|lieu|lit|mine|trous|zone|frappe)/;
  RIG.scene = ''; // pour quel lieu on dessine
  RIG.focaliser = (n) => {
    RIG.scene = n; const L = []; for (let i = Q.length - 1; i >= 0; i--) if (Q[i].scene !== n && SCENIQUE.test(Q[i].fn)) L.unshift(Q.splice(i, 1)[0]);
    for (let i = 0; i < FOND.length;) if (FOND[i].scene === n) Q.push(FOND.splice(i, 1)[0]); else i++; FOND.unshift(...L); if (pool && pool.length) pump();
  };
  RIG.drop = (test) => { for (const L of [Q, FOND]) for (let i = L.length - 1; i >= 0; i--) if (L[i].tag && test(L[i].tag)) { const j = L.splice(i, 1)[0]; if (j.off) j.off(); } };
  /* un travailleur arrêté par le téléphone ne prévient pas : si la plus vieille tâche n'avance pas pendant dix secondes de jeu, on en rouvre, deux fois au plus */
  let relances = 0, muet = 0, vieux = null, avant = 0;
  function veiller() {
    const t = performance.now(), dt = Math.min(100, t - avant), k = sent.size ? sent.keys().next().value : null; avant = t; if (k == null || k !== vieux) { vieux = k; muet = 0; return; }
    muet += dt; if (muet < 10000) return; muet = 0; close(); if (relances++ < 2) { open(); if (pool.length) pump(); }
  }
  /* appelé à chaque image : ne fait que surveiller quand un travailleur est là. Tant que la scène n'est pas prête (busy faux), il n'y a rien à saccader : on enchaîne les dessins 30 ms durant */
  RIG.work = function (busy) {
    if (pool && pool.length) { veiller(); return; } if (!(Q.length || FOND.length) || (busy && ++tick % 3)) return; const t0 = performance.now();
    do { const j = Q.shift() || FOND.shift(); j.cb(JOBS[j.fn](...j.args)); } while (!busy && (Q.length || FOND.length) && performance.now() - t0 < 30);
  };
  RIG.flushJobs = () => { close(); Q.push(...FOND.splice(0)); while (Q.length) { const j = Q.shift(); j.cb(JOBS[j.fn](...j.args)); } }; // tout finir ici et maintenant
  return add;
})(typeof window !== 'undefined' ? window : globalThis);
