/* Moteur, contrats d'armement : trois lots par jour, remplis d'un clic avec les pièces en trop. Textes et nombres : src/data/contrats.js.
   s.contrats = { j: le jour du tableau, l: [{ id, slot, famille, t, q, n, fait }], prime: déjà prise, n: remplis en tout }. */
(function (root) {
  'use strict';
  const J = root.Jeu, D = J.D, R = J.R, F = J.forge, C = R.contrats, ev = J.ev;
  const non = (raison, plus) => Object.assign({ ok: false, raison }, plus), def = Object.fromEntries(D.contrats.map((x) => [x.id, x]));
  const jour = (s) => { const d = new Date(s.vu || 0); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }; // au calendrier du joueur
  const O = (J.contrats = {
    def: (id) => def[id], ouvert: (s) => !!s.classe && s.dette.comptoir,
    /* le tableau du jour : un petit, un moyen, un grand, tirés de la date ; jamais plus que ce que la forge sait faire */
    verifier: (s) => {
      if (!O.ouvert(s)) return false; const c = s.contrats, j = jour(s); if (c.j >= j && c.l.length) return false; c.j = j; c.prime = 0;
      c.l = J.graine((s.cree % 99991) + j * 7919, () => C.n.map((n, i) => { const d = J.parmi(D.contrats.filter((x) => x.taille === i)), t = Math.max(0, J.commandes.metalMax(s) - C.metal), k = d.veut, pet = D.petites.filter((x) => F.ouvert(s, x)), slot = k === 'petite' ? (pet.length ? 'petite' : 'tout') : k; return { id: d.id, slot, t, q: C.q[i], n, fait: 0 }; }));
      ev(s, 'contrats', {}); return true;
    },
    liste: (s) => (O.ouvert(s) ? s.contrats.l : []),
    convient: (s, c, o) => J.creuset.libre(s, o) && !o.emb && o.q >= c.q && o.t >= c.t && (c.slot === 'tout' || (c.slot === 'petite' ? D.petites.includes(o.slot) : o.slot === c.slot)),
    /* les moins précieuses d'abord ; jamais celle qu'une commande attend, ni celle qui irait mieux au héros */
    pieces: (s, c) => { const p = J.creuset.promises(s); return s.objets.filter((o) => o.q <= c.q + 1 && !o.nom && O.convient(s, c, o) && !p.has(o.id) && !J.mieux(s, o)).sort((a, b) => a.q - b.q || a.t - b.t || a.plus - b.plus || a.id - b.id); },
    gains: (s, i) => { const g = C.gains[i], c = s.contrats.l[i], t = c ? c.t : 0; return { eclats: g.eclats * (1 + t), gemmes: g.gemmes || 0, composants: g.composants || 0, noyaux: g.noyaux || 0, obole: g.obole && J.appel.ouvert(s) ? g.obole : 0, z: Math.min(s.chasse.zoneMax, t) }; },
    remplir: (s, i) => {
      const c = s.contrats.l[i]; if (!c || c.fait) return non('deja'); const l = O.pieces(s, c).slice(0, c.n); if (l.length < c.n) return non('objet', { a: l.length, n: c.n }); const g = O.gains(s, i), x = new Set(l);
      for (const o of l) J.gemmes.rendre(s, o); s.objets = s.objets.filter((o) => !x.has(o)); c.fait = 1; s.contrats.n++; s.compteurs.contrats = s.contrats.n; s.eclats += g.eclats; if (g.composants) J.ajoute(s.composants, g.z, g.composants); if (g.noyaux) J.ajoute(s.noyaux, g.z, g.noyaux); if (g.obole) J.appel.gagner(s, g.obole, 'contrat');
      const gemmes = J.gemmes.trouver(s, g.z, g.gemmes, { muet: 1 }); let prime = null; if (s.contrats.l.every((y) => y.fait) && !s.contrats.prime) { s.contrats.prime = 1; const id = J.parmi(D.ordreGemmes); s.gemmes[id][C.prime.gemme]++; prime = { gemme: { id, r: C.prime.gemme + 1 }, obole: J.appel.gagner(s, C.prime.obole, 'contrat'), ardent: 0 }; if (s.ardents < R.ardents.max) { s.ardents++; prime.ardent = 1; } }
      J.touche(s); ev(s, 'contrat', { contrat: c, pieces: l, gains: g, gemmes, prime }); return { ok: true, pieces: l, gains: g, gemmes, prime };
    },
    aRemplir: (s) => O.liste(s).filter((c) => !c.fait && O.pieces(s, c).length >= c.n).length,
    relire: (s) => { const c = s.contrats; c.l = (Array.isArray(c.l) ? c.l : []).filter((x) => x && def[x.id] && (x.slot === 'tout' || x.slot === 'petite' || D.emplacements[x.slot])).slice(0, C.nb).map((x) => ({ id: x.id, slot: x.slot, t: Math.max(0, Math.floor(+x.t) || 0), q: J.borne(Math.floor(+x.q) || 0, 0, 5), n: J.borne(Math.floor(+x.n) || 1, 1, 9), fait: x.fait ? 1 : 0 })); if (c.l.length !== C.nb) { c.l = []; c.j = 0; } },
  });
})(typeof window !== 'undefined' ? window : globalThis);
