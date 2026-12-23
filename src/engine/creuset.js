/* Moteur, le Creuset : à quoi servent toutes ces pièces. Trois pièces en donnent une plus belle ; les plus belles, avec un noyau, deviennent une arme emblématique ; tout le reste la nourrit, ou part en contrat.
   Les armes : src/data/emblemes.js. Une arme emblématique est une pièce comme une autre, avec en plus emb (son nom de code), rang (1 à 10) et ess (l'essence déjà mangée pour le prochain rang).
   s.emblemes[id] = { r: son meilleur rang, jour, vie } : ce qui a été forgé une fois ne s'oublie jamais. */
(function (root) {
  'use strict';
  const J = root.Jeu, D = J.D, R = J.R, F = J.forge, C = R.creuset, E = D.emblemes, ev = J.ev;
  const non = (raison, plus) => Object.assign({ ok: false, raison }, plus);
  const K = (J.creuset = { ouvert: (s) => !!s.classe });

  // ------------------------------------------------------------------ quelles pièces peut-on laisser au feu ?
  const libre = (K.libre = (s, o) => J.libre(s, o) && !(s.grave && s.grave.id === o.id));
  /* ce que quelqu'un attend : la première pièce de chaque commande ne part pas au feu par mégarde */
  K.promises = (s) => { const r = new Set(); for (const c of s.commandes) { const o = J.commandes.candidats(s, c).find((x) => !r.has(x.id)); if (o) r.add(o.id); } return r; };
  /* les pièces en trop : ni portées, ni meilleures que celles du héros, ni promises, ni nommées */
  K.enTrop = (s, qMax) => { const p = K.promises(s); return s.objets.filter((o) => o.q <= qMax && !o.nom && libre(s, o) && !p.has(o.id) && !J.mieux(s, o)); };
  const poids = (o) => o.q * 1000 + (o.nom ? 500 : 0) + o.t * 20 + o.plus * 6 + (o.ens ? 3 : 0) + (o.vecu || 0) / 10; // la moins précieuse d'abord
  const moindre = (a, b) => poids(a) - poids(b) || a.id - b.id;
  const retirer = (s, l) => { const x = new Set(l); for (const o of l) J.gemmes.rendre(s, o); s.objets = s.objets.filter((o) => !x.has(o)); };

  // ------------------------------------------------------------------ fusion : trois pièces du même métal et de la même qualité
  K.cout = (q, t) => (C.eclats[q] || 0) * (t + 1);
  const cle = (o) => o.t + ':' + o.q;
  /* tout ce qui peut fondre ensemble, la plus belle qualité et le meilleur métal d'abord ; nommees : les Légendaires aussi */
  K.lots = (s, qMax) => {
    const l = {}; for (const o of qMax === undefined ? s.objets.filter((x) => x.q < 5 && libre(s, x)) : K.enTrop(s, qMax)) (l[cle(o)] || (l[cle(o)] = [])).push(o);
    return Object.values(l).map((p) => ({ cle: cle(p[0]), t: p[0].t, q: p[0].q, pieces: p.sort(moindre), n: Math.floor(p.length / C.trio), cout: K.cout(p[0].q, p[0].t) })).sort((a, b) => b.q - a.q || b.t - a.t);
  };
  K.peut = (s, ids) => {
    if (!K.ouvert(s)) return non('ferme'); const l = [...new Set(ids)].map((id) => J.objet(s, id)); if (l.length !== C.trio || l.some((o) => !libre(s, o))) return non('objet'); if (l.some((o) => cle(o) !== cle(l[0]))) return non('pareil'); if (l[0].q >= 5) return non('max');
    const c = K.cout(l[0].q, l[0].t); return s.eclats < c ? non('eclats', { cout: c }) : { ok: true, pieces: l, cout: c };
  };
  /* ce que donnerait la fusion : la forme choisie garde ses runes, ses attributs et son ensemble, le meilleur renfort des trois, et gagne une qualité */
  function naitre(s, l, forme) {
    const m = l.find((o) => o.id === forme) || l[0], q = m.q + 1, o = { slot: m.slot, t: m.t, q, plus: Math.max(...l.map((x) => x.plus)), runes: (m.runes || []).map((r) => ({ id: r.id, rang: r.rang })), echecs: 0, attr: (m.attr || []).map((a) => ({ id: a.id, r: a.r })), gemmes: [] };
    if (m.slot === 'arme') o.famille = m.famille; const ens = m.ens || (l.find((x) => x.ens) || {}).ens; if (ens) o.ens = ens; if (m.vecu) o.vecu = m.vecu; if (m.don) o.don = m.don; return o;
  }
  K.essai = (s, ids, forme) => { const l = ids.map((id) => J.objet(s, id)).filter(Boolean); if (!l.length) return null; const o = Object.assign({ id: -1 }, naitre(s, l, forme)); return { objet: o, stat: J.stat(s, o), apercu: J.apercu(s, o) }; };
  /* la forme qui servirait le plus au héros, puis la plus belle des trois */
  K.forme = (s, l) => { let b = null, v = -1; for (const m of l) { const o = Object.assign({ id: -1 }, naitre(s, l, m.id)), x = J.apercu(s, o).puissance[1] + poids(m) / 1e6; if (x > v) { v = x; b = m; } } return b && b.id; };
  K.fusionner = (s, ids, forme, muet) => {
    const p = K.peut(s, ids); if (!p.ok) return p; const l = p.pieces, base = naitre(s, l, forme || K.forme(s, l)); s.eclats -= p.cout; retirer(s, l);
    const o = F.creer(s, Object.assign({}, base)); if (base.ens) o.ens = base.ens; if (base.vecu) o.vecu = base.vecu;
    const nA = J.nbAttributs(o.q), libres = D.ordreAttributs.filter((k) => !o.attr.some((a) => a.id === k)), veut = o.ens ? D.ensembles[o.ens].attr.filter((k) => libres.includes(k)) : []; // les attributs qui manquent encore
    while (o.attr.length < nA && libres.length) { const k = veut.length ? veut.shift() : J.parmi(libres); libres.splice(libres.indexOf(k), 1); o.attr.push({ id: k, r: Math.round((R.attributs.hasard[0] + (R.attributs.hasard[1] - R.attributs.hasard[0]) * J.h()) * 100) / 100 }); }
    const r = F.runes(o.slot, o.q, null); for (const x of r) if (o.runes.length < r.length && !o.runes.some((y) => y.id === x.id)) o.runes.push(x);
    let dons = null; if (o.q >= 4) { o.nom = F.nomNeuf(s, o.slot); if (base.don) o.don = base.don; else { const d = Object.keys(D.dons).filter((k) => D.dons[k].sur.includes(o.slot)); dons = []; while (dons.length < 3 && d.length) dons.push(d.splice(J.de(d.length), 1)[0]); o.don = dons[0]; s._don = { id: o.id, dons }; } }
    s.objets.push(o); s.compteurs.fusions = (s.compteurs.fusions || 0) + 1; const k = J.cle(o.slot, o.famille, o.t) + ':' + o.q; if (!s.livre[k]) { s.livre[k] = 1; if (!muet) ev(s, 'livre', { cle: J.cle(o.slot, o.famille, o.t), q: o.q }); }
    J.touche(s); if (!muet) ev(s, 'fusion', { objet: o, pieces: l, dons }); return { ok: true, objet: o, pieces: l, cout: p.cout, dons };
  };
  /* une Légendaire qui naît au Creuset propose elle aussi trois dons */
  K.choisirDon = (s, id, don) => { const d = s._don, o = J.objet(s, id); if (!d || !o || d.id !== id || !d.dons.includes(don)) return non('phase'); o.don = don; J.touche(s); return { ok: true, objet: o }; };
  /* « Tout fusionner » : les pièces en trop, de la moins belle à la plus belle ; ce qui sort peut refondre aussitôt */
  K.prevoir = (s, qMax) => { const n = {}; let fusions = 0, eclats = 0; for (const o of K.enTrop(s, qMax)) n[cle(o)] = (n[cle(o)] || 0) + 1; for (let q = 0; q <= qMax; q++) for (const k in n) { const [t, a] = k.split(':').map(Number); if (a !== q) continue; const x = Math.floor(n[k] / C.trio); if (!x) continue; fusions += x; eclats += x * K.cout(q, t); n[t + ':' + (q + 1)] = (n[t + ':' + (q + 1)] || 0) + x; } return { fusions, eclats }; };
  K.toutFusionner = (s, qMax) => {
    if (!K.ouvert(s)) return non('ferme'); let n = 0, eclats = 0, manque = false; const nes = new Set();
    for (let q = 0; q <= qMax; q++) for (let garde = 0; garde < 200; garde++) { const l = K.lots(s, qMax).find((x) => x.q === q && x.n); if (!l) break; if (s.eclats < l.cout) { manque = true; break; } const p = l.pieces.slice(0, C.trio), r = K.fusionner(s, p.map((o) => o.id), null, true); if (!r.ok) break; for (const o of p) nes.delete(o.id); nes.add(r.objet.id); n++; eclats += r.cout; }
    const objets = s.objets.filter((o) => nes.has(o.id)).sort((a, b) => b.q - a.q || b.t - a.t); if (n) ev(s, 'fusion:lot', { n, objets, eclats }); return n ? { ok: true, n, objets, eclats, manque } : non(manque ? 'eclats' : 'rien');
  };

  // ------------------------------------------------------------------ les armes emblématiques
  K.rang = (o) => J.borne(o.rang || 1, 1, C.rangs);
  K.possede = (s, id) => (s.emblemes && s.emblemes[id] ? s.emblemes[id] : null);
  K.nb = (s) => Object.keys(s.emblemes || {}).length;
  K.objet = (s, id) => s.objets.find((o) => o.emb === id) || J.guilde.portees(s).find((o) => o.emb === id) || null; // dans le râtelier, ou au dos d'un membre de la guilde
  K.porteur = (s, id) => (s.objets.some((o) => o.emb === id) ? null : J.guilde.porteur ? J.guilde.porteur(s, (o) => o.emb === id) : null);
  K.vue = (s, id) => Math.max(s.chasse.zoneMax, s.chasse.record || 0) >= E[id].z || !!K.possede(s, id);
  K.force = (o) => 1 + C.force * (K.rang(o) - 1);
  K.qualite = (id, rang) => Math.max(C.qualite[E[id].z], rang >= C.dernier ? 5 : rang >= C.second ? 4 : 0);
  K.tous = (o) => { const g = E[o.emb].sig; return K.rang(o) >= C.second ? Math.ceil(g.tous * C.vite) : g.tous; };
  K.bonus = (s) => 1 + C.collection * K.nb(s);
  /* ce que demande une recette, et ce que le sac peut donner. o : { base: l'arme choisie, garde: des pièces à ne pas toucher } */
  K.etat = (s, id, o) => {
    o = o || {}; const e = E[id], x = e.recette, garde = new Set(o.garde || []), pris = new Set(), promis = K.promises(s), tMin = Math.max(0, e.z - C.retard), l = [];
    const ok = (p) => !p.emb && !pris.has(p) && !garde.has(p.id) && (p.id === o.base || libre(s, p)), mieux = new Map(), va = (p) => { if (!mieux.has(p)) mieux.set(p, J.mieux(s, p)); return mieux.get(p); };
    const armes = s.objets.filter((p) => p.slot === 'arme' && p.famille === e.fam && p.q >= x.base && !p.emb && !garde.has(p.id) && (libre(s, p) || s.porte.arme === p.id) && !p.verrou).sort((a, b) => b.t - a.t || (s.porte.arme === a.id) - (s.porte.arme === b.id) || moindre(a, b));
    const base = armes.find((p) => p.id === o.base) || armes[0] || null; if (base) pris.add(base); l.push({ type: 'base', q: x.base, n: 1, a: base ? 1 : 0, pieces: base ? [base] : [], choix: armes });
    for (const [slot, q, n] of x.pieces) { const c = s.objets.filter((p) => ok(p) && (slot === 'tout' || p.slot === slot) && p.q >= q && p.t >= tMin).sort((a, b) => promis.has(a.id) - promis.has(b.id) || va(a) - va(b) || moindre(a, b)).slice(0, n); c.forEach((p) => pris.add(p)); l.push({ type: 'piece', slot, q, t: tMin, n, a: c.length, pieces: c }); }
    for (const [g, r, n] of x.gemmes) { let a = 0; for (let k = r + 1; k <= R.gemmes.valeur.length; k++) a += J.gemmes.nb(s, g, k); l.push({ type: 'gemme', id: g, r: r + 1, n, a: Math.min(n, a), stock: a }); } // de ce rang, ou plus belle
    l.push({ type: 'noyau', z: e.z, n: x.noyaux, a: Math.min(x.noyaux, Math.floor(J.lire(s.noyaux, e.z))) }); l.push({ type: 'eclats', n: x.eclats, a: Math.min(x.eclats, Math.floor(s.eclats)) });
    if (x.eveils) l.push({ type: 'eveil', n: x.eveils[0], r: x.eveils[1], a: Math.min(x.eveils[0], Object.values(s.emblemes || {}).filter((y) => y.r >= x.eveils[1]).length) });
    const faite = !!K.possede(s, id), pret = !faite && K.ouvert(s) && l.every((b) => b.a >= b.n), part = l.reduce((a, b) => a + b.a / b.n, 0) / l.length;
    return { id, etat: faite ? 'faite' : !K.vue(s, id) ? 'cachee' : pret ? 'prete' : 'connue', besoins: l, base, part: faite ? 1 : part };
  };
  K.forger = (s, id, o) => {
    if (!E[id]) return non('objet'); if (!K.ouvert(s)) return non('ferme'); if (K.possede(s, id)) return non('deja'); if (J.combat.serieux(s)) return non('combat'); const e = E[id], x = K.etat(s, id, o); if (x.etat !== 'prete') return non('materiaux', { besoins: x.besoins }); const base = x.base, portee = s.porte.arme === base.id, pieces = [];
    for (const b of x.besoins) { if (b.pieces) pieces.push(...b.pieces); if (b.type === 'gemme') for (let k = b.r, m = b.n; m > 0 && k <= R.gemmes.valeur.length; k++) { const x = Math.min(m, J.gemmes.nb(s, b.id, k)); s.gemmes[b.id][k - 1] -= x; m -= x; } if (b.type === 'noyau') J.ajoute(s.noyaux, b.z, -b.n); if (b.type === 'eclats') s.eclats -= b.n; }
    retirer(s, pieces); const q = K.qualite(id, 1), n = F.creer(s, { slot: 'arme', famille: e.fam, t: Math.max(base.t, e.z), q, plus: base.plus, runes: F.runes('arme', q, null) });
    n.emb = id; n.rang = 1; n.ess = 0; n.nom = e.nom; if (base.ens) n.ens = base.ens; s.objets.push(n); if (portee) s.porte.arme = n.id;
    s.emblemes[id] = { r: 1, jour: J.jour(s), vie: s.vie }; s.compteurs.emblemes = K.nb(s); J.touche(s); ev(s, 'embleme', { id, objet: n, pieces, premiere: K.nb(s) === 1 }); return { ok: true, objet: n, pieces };
  };

  // ------------------------------------------------------------------ l'éveil : elle mange ce dont on ne sait que faire
  K.essence = (o) => Math.round(C.essence[o.q] * (1 + C.metal * o.t) * (1 + 0.1 * o.plus));
  K.besoin = (rang) => (rang >= C.rangs ? 0 : Math.round(C.rang[0] * Math.pow(C.rang[1], rang - 1)));
  /* ce qu'on peut lui donner : tout ce qui est libre, sauf une autre arme emblématique ; qMax : seulement les pièces en trop */
  K.nourriture = (s, qMax) => (qMax === undefined ? s.objets.filter((o) => libre(s, o)) : K.enTrop(s, qMax)).sort(moindre);
  K.apresRepas = (s, o, ess) => { let r = K.rang(o), e = (o.ess || 0) + ess; while (r < C.rangs && e >= K.besoin(r)) { e -= K.besoin(r); r++; } return { rang: r, ess: r >= C.rangs ? 0 : e }; };
  K.nourrir = (s, id, ids) => {
    const o = K.objet(s, id); if (!o) return non('objet'); if (K.rang(o) >= C.rangs) return non('max'); const l = [...new Set(ids)].map((x) => J.objet(s, x)).filter((x) => x && !x.emb && libre(s, x)); if (!l.length) return non('rien');
    const ess = l.reduce((a, x) => a + K.essence(x), 0), av = K.rang(o), ap = K.apresRepas(s, o, ess), q = o.q; retirer(s, l); o.rang = ap.rang; o.ess = ap.ess; o.q = Math.max(o.q, K.qualite(id, o.rang)); while (o.runes.length < D.runesParQualite[o.q][0]) { const r = F.runes('arme', o.q, null).find((x) => !o.runes.some((y) => y.id === x.id)); if (!r) break; o.runes.push(r); }
    if (o.q > q) { const n = J.nbAttributs(o.q), k = D.ordreAttributs.filter((x) => !o.attr.some((a) => a.id === x)); while (o.attr.length < n && k.length) o.attr.push({ id: k.splice(J.de(k.length), 1)[0], r: 1 }); }
    s.emblemes[id].r = Math.max(s.emblemes[id].r, o.rang); s.compteurs.donnees = (s.compteurs.donnees || 0) + l.length; J.touche(s); if (o.rang > av) ev(s, 'eveil', { id, objet: o, avant: av, rang: o.rang, qualite: o.q > q ? o.q : 0 }); return { ok: true, objet: o, n: l.length, essence: ess, avant: av, rang: o.rang };
  };
  /* juste assez de pièces en trop pour le rang suivant */
  K.repas = (s, id, qMax) => { const o = K.objet(s, id); if (!o || K.rang(o) >= C.rangs) return []; let m = K.besoin(K.rang(o)) - (o.ess || 0); const l = []; for (const x of K.nourriture(s, qMax === undefined ? 2 : qMax)) { if (m <= 0) break; l.push(x.id); m -= K.essence(x); } return l; };

  // ------------------------------------------------------------------ changer de métal : elle prend celui d'une autre arme de sa famille
  K.armes = (s, id) => { const o = K.objet(s, id); return o ? s.objets.filter((x) => x.slot === 'arme' && x.famille === o.famille && x.t > o.t && x.q >= C.reforge && libre(s, x)).sort((a, b) => b.t - a.t || moindre(a, b)) : []; };
  K.reforger = (s, id, idArme) => { const o = s.objets.find((x) => x.emb === id); if (!o) return non(K.objet(s, id) ? 'membre' : 'objet'); const l = K.armes(s, id), a = idArme ? l.find((x) => x.id === idArme) : l[0]; if (!a) return non('arme'); const av = o.t; retirer(s, [a]); o.t = a.t; o.plus = Math.max(o.plus, a.plus); o.echecs = 0; J.touche(s); ev(s, 'refonte', { objet: o, avant: av }); return { ok: true, objet: o, avant: av }; };

  // ------------------------------------------------------------------ une pièce saine ; et une arme perdue en route se retrouve
  K.soigner = (o) => { if (!o.emb) return o; if (!E[o.emb] || o.slot !== 'arme') { delete o.emb; delete o.rang; delete o.ess; return o; } o.rang = J.borne(Math.floor(o.rang) || 1, 1, C.rangs); o.ess = Math.max(0, +o.ess || 0); o.famille = E[o.emb].fam; o.nom = E[o.emb].nom; o.q = Math.max(o.q, K.qualite(o.emb, o.rang)); delete o.don; return o; };
  K.relire = (s) => {
    const l = s.emblemes, vus = {}; for (const id in l) if (!E[id] || !l[id] || typeof l[id] !== 'object') delete l[id]; else l[id] = { r: J.borne(Math.floor(l[id].r) || 1, 1, C.rangs), jour: Math.max(1, +l[id].jour || 1), vie: Math.max(1, +l[id].vie || 1) };
    for (const o of J.guilde.portees(s)) if (o.emb) { if (vus[o.emb]) { delete o.emb; delete o.rang; delete o.ess; } else vus[o.emb] = o; }
    s.objets = s.objets.filter((o) => !o.emb || (!vus[o.emb] && (vus[o.emb] = o))); for (const id in vus) l[id] = l[id] || { r: vus[id].rang, jour: 1, vie: 1 };
    for (const id in l) if (!vus[id]) { const q = K.qualite(id, l[id].r), o = F.creer(s, { slot: 'arme', famille: E[id].fam, t: Math.min(E[id].z, s.chasse.zoneMax), q, runes: F.runes('arme', q, null) }); o.emb = id; o.rang = l[id].r; o.ess = 0; o.nom = E[id].nom; o.neuf = false; s.objets.push(o); }
  };
  /* d'une vie à l'autre : elle garde son nom et son éveil, et repart dans le premier métal */
  K.heriter = (l) => l.filter((o) => o.emb).map((o) => { o.t = 0; o.plus = 0; o.echecs = 0; o.gemmes = []; return o; });

  // ------------------------------------------------------------------ à quoi sert cette pièce ?
  /* tout ce qu'on peut en faire aujourd'hui, le plus utile d'abord : [{ type, … }] ; l'écran en fait des boutons */
  K.usages = (s, o) => {
    const l = [], porte = D.corps.some((k) => s.porte[k] === o.id); if (porte) return [{ type: 'portee' }]; if (o.emb) return [{ type: 'embleme', id: o.emb }]; if (J.mieux(s, o)) { const a = J.apercu(s, o).puissance; l.push({ type: 'porter', gain: a[1] / a[0] - 1 }); }
    for (const c of s.commandes) if (J.commandes.convient(s, c, o)) { l.push({ type: 'commande', commande: c, client: c.client }); break; }
    if (J.contrats) for (const c of J.contrats.liste(s)) if (!c.fait && J.contrats.convient(s, c, o)) { l.push({ type: 'contrat', contrat: c }); break; }
    if (K.ouvert(s)) {
      for (const id of D.ordreEmblemes) { if (K.possede(s, id) || !K.vue(s, id)) continue; const e = E[id], x = e.recette; if (o.slot === 'arme' && o.famille === e.fam && o.q >= x.base) { l.push({ type: 'recette', id, base: true }); break; } if (o.t >= e.z - C.retard && x.pieces.some(([k, q]) => (k === 'tout' || k === o.slot) && o.q >= q && o.q <= q + 1)) { l.push({ type: 'recette', id }); break; } }
      if (o.q < 5) l.push({ type: 'fusion', a: Math.min(C.trio, s.objets.filter((x) => cle(x) === cle(o) && libre(s, x)).length), n: C.trio });
      if (Object.keys(s.emblemes).length) l.push({ type: 'nourrir', essence: K.essence(o) });
    }
    return l;
  };
})(typeof window !== 'undefined' ? window : globalThis);
