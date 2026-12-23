/* Moteur, équipement du héros : attributs, ensembles, gemmes, niveau d'objet, retouche. Les nombres sont dans src/data/equipement.js.
   Une pièce porte : attr [{ id, r }] (r : son tirage, 0,8 à 1,2), ens (l'ensemble, ou rien), gemmes [{ id, r }] (r : le rang, 1 à 5), ret (retouches déjà faites). */
(function (root) {
  'use strict';
  const J = root.Jeu, D = J.D, R = J.R, F = J.forge, A = R.attributs, G = R.gemmes;
  const non = (raison, plus) => Object.assign({ ok: false, raison }, plus);

  // ------------------------------------------------------------------ attributs
  J.attrValeur = (o, a) => Math.max(1, Math.round(A.valeur[o.q] * (1 + A.metal * o.t) * a.r));
  J.nbAttributs = (q, facon) => Math.max(0, A.lignes[q] + ((D.facons[facon] || {}).lignes || 0));
  /* les attributs d'une pièce qui naît : d'abord ceux de son ensemble, puis au hasard, jamais deux fois le même */
  J.tirerAttributs = (q, ens, facon) => {
    const n = J.nbAttributs(q, facon), f = D.facons[facon] || {}, l = ens && D.ensembles[ens] ? D.ensembles[ens].attr.slice(0, n) : [], libres = D.ordreAttributs.filter((k) => !l.includes(k));
    while (l.length < n && libres.length) l.push(libres.splice(J.de(libres.length), 1)[0]);
    return l.map((id) => ({ id, r: f.soin ? A.hasard[1] : Math.round((A.hasard[0] + (A.hasard[1] - A.hasard[0]) * J.h()) * 100) / 100 }));
  };
  J.attributsBase = (s) => A.base[0] + Math.floor((J.niveau(s) - 1) / A.base[1]);
  /* ce qu'une pièce apporte à elle seule, gemmes comprises */
  J.attributsDe = (o) => { const at = {}; for (const a of o.attr || []) at[a.id] = (at[a.id] || 0) + J.attrValeur(o, a); for (const g of o.gemmes || []) { const k = D.gemmes[g.id].attr; at[k] = (at[k] || 0) + G.valeur[g.r - 1]; } return at; };
  /* le total du héros : ses points à lui, puis chaque pièce portée */
  J.totalAttributs = (s, pieces) => { const b = J.attributsBase(s), at = {}; for (const k of D.ordreAttributs) at[k] = b; for (const o of pieces) { const x = J.attributsDe(o); for (const k in x) at[k] += x[k]; } return at; };

  // ------------------------------------------------------------------ ensembles
  const E = (J.ensembles = {
    connu: (s, id) => { const e = D.ensembles[id]; return !!e && (J.lire(s.chasse.boss, e.zone) > 0 || s.chasse.zoneMax > e.zone || !!s.guilde.faits['ens-' + id]); }, // ce qu'une vie a appris ne s'oublie pas
    connus: (s) => D.ordreEnsembles.filter((id) => E.connu(s, id)),
    cout: (t) => R.ensemble.composants[0] + R.ensemble.composants[1] * t,
    compte: (pieces) => { const n = {}; for (const o of pieces) if (o.ens) n[o.ens] = (n[o.ens] || 0) + 1; return n; },
    actifs: (n) => { const l = []; for (const id of D.ordreEnsembles) if (n[id]) for (const b of D.ensembles[id].bonus) if (n[id] >= b.n) l.push({ id, bonus: b }); return l; },
  });

  // ------------------------------------------------------------------ gemmes
  const chatons = (o) => G.chatons[o.q];
  const Gm = (J.gemmes = {
    chatons, neuves: () => { const g = {}; for (const id of D.ordreGemmes) g[id] = G.valeur.map(() => 0); return g; },
    ouvertes: (s) => !!s.classe,
    nb: (s, id, r) => (s.gemmes[id] || [])[r - 1] || 0,
    total: (s) => D.ordreGemmes.reduce((a, id) => a + s.gemmes[id].reduce((x, y) => x + y, 0), 0),
    nom: (id, r) => `${D.gemmes[id].nom} ${['I', 'II', 'III', 'IV', 'V'][r - 1]}`,
    valeur: (r) => G.valeur[r - 1],
    /* l'Éveil laisse une pierre brute de chaque sorte : de quoi sertir une première pièce, ou lancer une première arme de légende */
    depart: (s) => { const l = D.ordreGemmes.map((id) => { s.gemmes[id][0]++; return { id, r: 1 }; }); J.ev(s, 'gemme', { gemmes: l, depart: 1 }); return l; },
    trouver: (s, z, n, d) => { // n gemmes, d'autant plus belles que la zone est profonde
      const l = []; if (!Gm.ouvertes(s)) return l; for (let i = 0; i < n; i++) { const id = J.parmi(D.ordreGemmes), r = Math.min(3, 1 + Math.floor(z / 3) + (J.h() < 0.2 ? 1 : 0)); s.gemmes[id][r - 1]++; l.push({ id, r }); }
      if (l.length) J.ev(s, 'gemme', Object.assign({ gemmes: l }, d)); return l;
    },
    fusion: (s, id, r) => { if (!s.gemmes[id] || r >= G.valeur.length) return non('max'); if (Gm.nb(s, id, r) < G.fusion) return non('gemmes'); s.gemmes[id][r - 1] -= G.fusion; s.gemmes[id][r]++; J.ev(s, 'gemme:fusion', { id, r: r + 1 }); return { ok: true, id, r: r + 1 }; },
    /* toutes les fusions possibles, du plus petit rang au plus grand */
    fusionner: (s) => { let n = 0; for (const id of D.ordreGemmes) for (let r = 1; r < G.valeur.length; r++) { const k = Math.floor(Gm.nb(s, id, r) / G.fusion); if (k) { s.gemmes[id][r - 1] -= k * G.fusion; s.gemmes[id][r] += k; n += k; } } if (n) J.ev(s, 'gemme:fusion', { n }); return n ? { ok: true, n } : non('gemmes'); },
    sertir: (s, idO, i, id, r) => { // la gemme qui était là revient dans la bourse
      const o = J.objet(s, idO); if (!o) return non('objet'); if (!(i >= 0 && i < chatons(o))) return non('chaton'); if (!D.gemmes[id] || Gm.nb(s, id, r) < 1) return non('gemmes');
      const l = o.gemmes || (o.gemmes = []); const j = i < l.length ? i : l.length; if (l[j]) s.gemmes[l[j].id][l[j].r - 1]++; s.gemmes[id][r - 1]--; l[j] = { id, r }; J.touche(s); J.ev(s, 'gemme:sertie', { objet: o, id, r }); return { ok: true, objet: o };
    },
    retirer: (s, idO, i) => { const o = J.objet(s, idO), g = o && o.gemmes && o.gemmes[i]; if (!g) return non('rien'); s.gemmes[g.id][g.r - 1]++; o.gemmes.splice(i, 1); J.touche(s); return { ok: true }; },
    rendre: (s, o) => { for (const g of o.gemmes || []) s.gemmes[g.id][g.r - 1]++; if (o.gemmes) o.gemmes = []; return o; }, // la pièce s'en va : ses gemmes restent
    /* remplit les chatons vides avec les plus belles gemmes, celles des attributs de la pièce d'abord */
    auMieux: (s, idO) => {
      const o = J.objet(s, idO); if (!o) return non('objet'); const aime = new Set((o.attr || []).map((a) => a.id)); let n = 0;
      while ((o.gemmes || []).length < chatons(o)) { let b = null; for (const id of D.ordreGemmes) for (let r = G.valeur.length; r > 0; r--) if (Gm.nb(s, id, r)) { const v = r * 2 + (aime.has(D.gemmes[id].attr) ? 1 : 0); if (!b || v > b.v) b = { id, r, v }; break; } if (!b) break; Gm.sertir(s, idO, (o.gemmes || []).length, b.id, b.r); n++; }
      return n ? { ok: true, n } : non(chatons(o) > (o.gemmes || []).length ? 'gemmes' : 'chaton');
    },
    /* quand une pièce en remplace une autre, elle prend ses gemmes, autant qu'elle a de chatons libres */
    transmises: (ancien, neuf) => { const l = (neuf.gemmes || []).slice(); if (ancien && ancien !== neuf) for (const g of ancien.gemmes || []) if (l.length < chatons(neuf)) l.push(g); return l; },
    transmettre: (ancien, neuf) => { if (!ancien || ancien === neuf || !(ancien.gemmes || []).length) return 0; const a = (neuf.gemmes || []).length, l = Gm.transmises(ancien, neuf), n = l.length - a; if (n > 0) { neuf.gemmes = l; ancien.gemmes = ancien.gemmes.slice(n); } return Math.max(0, n); },
  });

  // ------------------------------------------------------------------ niveau d'objet
  J.niveauObjet = (o) => R.niveauObjet.metal * (o.t + 1) + R.niveauObjet.qualite[o.q] + R.niveauObjet.plus * o.plus;
  J.ouverts = (s) => D.corps.filter((k) => F.ouvert(s, k));
  J.niveauMoyen = (s) => { const l = J.ouverts(s); let n = 0; for (const k of l) { const o = J.objet(s, s.porte[k]); if (o) n += J.niveauObjet(o); } return Math.round(n / l.length); };

  // ------------------------------------------------------------------ retouche : changer un attribut, coudre un ensemble
  J.retouche = {
    ouverte: (s) => !!s.classe,
    coutAttribut: (o) => R.retouche.attribut * (o.t + 1) * (1 + (o.ret || 0)),
    attribut: (s, id, i, vers) => {
      const o = J.objet(s, id), a = o && o.attr && o.attr[i]; if (!a || !D.attributs[vers]) return non('objet'); if (o.attr.some((x) => x.id === vers)) return non('deja'); const c = J.retouche.coutAttribut(o); if (s.eclats < c) return non('eclats');
      s.eclats -= c; const avant = a.id; a.id = vers; o.ret = (o.ret || 0) + 1; J.touche(s); J.ev(s, 'retouche', { objet: o, avant, attr: vers }); return { ok: true, objet: o };
    },
    coutEnsemble: (o, ens) => ({ eclats: R.retouche.ensemble * (o.t + 1), composants: E.cout(o.t), zone: D.ensembles[ens].zone }),
    ensemble: (s, id, ens) => {
      const o = J.objet(s, id); if (!o || !D.ensembles[ens]) return non('objet'); if (!E.connu(s, ens)) return non('ensemble'); if (o.ens === ens) return non('deja');
      const c = J.retouche.coutEnsemble(o, ens); if (s.eclats < c.eclats) return non('eclats'); if (J.lire(s.composants, c.zone) < c.composants) return non('materiaux');
      s.eclats -= c.eclats; J.ajoute(s.composants, c.zone, -c.composants); o.ens = ens; J.touche(s); J.ev(s, 'retouche', { objet: o, ens }); return { ok: true, objet: o };
    },
  };

  // ------------------------------------------------------------------ parties d'avant : une pièce sans attributs en reçoit, toujours les mêmes
  J.soignerPiece = (o) => {
    if (!Array.isArray(o.attr)) o.attr = J.graine(1 + o.id * 7919 + o.t * 31 + o.q * 7, () => J.tirerAttributs(o.q, null));
    const vus = {}; o.attr = o.attr.filter((a) => a && D.attributs[a.id] && !vus[a.id] && (vus[a.id] = 1)).slice(0, D.ordreAttributs.length).map((a) => ({ id: a.id, r: J.borne(typeof a.r === 'number' && isFinite(a.r) ? a.r : 1, A.hasard[0], A.hasard[1]) }));
    if (!D.ensembles[o.ens]) delete o.ens;
    o.gemmes = (Array.isArray(o.gemmes) ? o.gemmes : []).filter((g) => g && D.gemmes[g.id]).slice(0, chatons(o)).map((g) => ({ id: g.id, r: J.borne(Math.floor(g.r) || 1, 1, G.valeur.length) }));
    if (o.ret !== undefined) o.ret = Math.max(0, Math.floor(o.ret) || 0); return o;
  };
})(typeof window !== 'undefined' ? window : globalThis);
