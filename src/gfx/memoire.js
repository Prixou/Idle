/* memoire.js : les petites images déjà cuites (icônes, visages) sont gardées d'un lancement à l'autre, pour que l'interface
   s'affiche d'un coup. Rien n'est gardé sans numéro de version (posé par outils/livrer.js sur <html data-version>) : un dessin
   retouché remplace toujours l'ancien. Mémoire pleine ou refusée : on cuit comme la première fois. */
(function (root) {
  'use strict';
  const RIG = root.RIG, CLE = 'enclume-images', V = root.document.documentElement.dataset.version || '', MAX = 600000; let M = null, poids = 0, minuterie = 0;
  function ouvrir() {
    M = new Map(); if (!V) return;
    try { const o = JSON.parse(root.localStorage.getItem(CLE) || 'null'); if (o && o.v === V) for (const k in o.i) if (/^data:image\/png;base64,[\w+/=]+$/.test(o.i[k])) { M.set(k, o.i[k]); poids += o.i[k].length; } } catch (e) { /* illisible ou refusée */ }
  }
  function ecrire() { minuterie = 0; try { root.localStorage.setItem(CLE, JSON.stringify({ v: V, i: Object.fromEntries(M) })); } catch (e) { poids = MAX; try { root.localStorage.removeItem(CLE); } catch (x) { /* tant pis */ } } }
  RIG.memoire = {
    lire(k) { if (!M) ouvrir(); return M.get(k); },
    garder(k, url) { if (!M) ouvrir(); if (!V || M.has(k) || poids + url.length > MAX) return; M.set(k, url); poids += url.length; clearTimeout(minuterie); minuterie = setTimeout(ecrire, 2500); }, // écrit une seule fois, quand la fournée est finie
    get taille() { return poids; },
  };
})(window);
