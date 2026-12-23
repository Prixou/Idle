/* Moteur, l'Appel : une obole au feu, l'enclume noire appelle quelqu'un. Chances, garanties, doubles, lauriers, et tout ce qui donne des oboles. Nombres et mots : src/data/appel.js ; contrat : docs/GUILDE.md, section 12.
   Précisions utiles à l'écran :
   · tirer(s, genre, n) rend { ok, banniere, tirages: [{ id, r, neuf, copies, lauriers, vedette, sur }] } : neuf, il vient d'entrer ; copies, combien de fois son nom est regravé ; lauriers, ceux reçus en plus parce qu'il l'était déjà au plus ; sur, une garantie a joué.
   · tout le monde est déjà dans la guilde quand tirer rend la main : l'écran ne fait que montrer, une page fermée au milieu ne perd rien. */
(function (root) {
  'use strict';
  const J = root.Jeu, D = J.D, P = D.appel, U = J.guilde, ev = J.ev, A = (J.appel = {});
  const non = (raison, plus) => Object.assign({ ok: false, raison }, plus), etat = (s) => s.guilde.appel, rec = U.rec;

  A.ouvert = (s) => U.fondee(s) && etat(s).ouvert > 0;
  A.oboles = (s) => etat(s).oboles; A.lauriers = (s) => etat(s).lauriers;
  A.gagner = (s, n, de) => { if (!(n > 0) || !A.ouvert(s)) return 0; etat(s).oboles += n; ev(s, 'appel:oboles', { n, de }); return n; }; // de : une clé de DATA.appel.raisons
  /* un exploit ne paie que s'il dépasse tout ce que l'on a déjà fait, dans cette vie ou dans une autre : renaître ne remplit pas la bourse */
  A.exploit = (s, cle, n) => { const k = 'appel-' + cle; if (n <= (s.guilde.faits[k] || 0)) return 0; U.record(s, k, n); return A.gagner(s, P.gains[cle], cle); };
  /* il s'ouvre tout seul : à la guilde qui commence à ressembler à quelque chose, et tout de suite dans une partie d'avant lui */
  A.verifier = (s) => {
    const e = etat(s); if (e.ouvert || !U.fondee(s) || U.nb(s) < P.membres) return false; const [de, par, max] = P.bienvenue; e.ouvert = Math.max(1, s.vu); e.l = P.garantie.legendaire - P.garantie.premiere; U.record(s, 'appel-boss', Math.max(s.chasse.zoneMax, s.chasse.record || 0)); U.record(s, 'appel-duel', Object.keys(s.rang.vaincus).length);
    ev(s, 'appel:ouvert', {}); A.gagner(s, Math.min(max, de + par * (U.niveau(s) - 1)), 'bienvenue'); A.jour(s); return true;
  };

  // ------------------------------------------------------------------ le calendrier : l'heure d'ici
  const date = (s) => new Date(s.vu), rang = (s) => { const d = date(s); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }, semaine = (s) => Math.floor((rang(s) + 3) / 7); // le 1er janvier 1970 était un jeudi
  A.jour = (s) => { const e = etat(s), j = rang(s); if (!A.ouvert(s) || j <= e.jour) return false; e.jour = j; A.gagner(s, P.gains.jour, 'jour'); return true; }; // une fois par jour, sans rien réclamer ; reculer l'horloge ne donne rien
  A.reste = (s) => { const d = date(s), l = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 - ((d.getDay() + 6) % 7)); return Math.max(0, Math.round((l - d) / 1000)); }; // secondes jusqu'à lundi
  A.genres = Object.keys(P.bannieres);
  const auTour = (s, genre, plus) => { const l = P.bannieres[genre]; return l[(semaine(s) + (plus || 0)) % l.length]; }, honneur = (b, r) => b.heros.filter((id) => rec(id) && rec(id).r === r);
  A.banniere = (s, genre) => { const b = auTour(s, P.bannieres[genre] ? genre : A.genres[0]); return { genre: P.bannieres[genre] ? genre : A.genres[0], id: b.id, nom: b.nom, texte: b.texte, heros: b.heros.slice(), legendaires: honneur(b, 4), uniques: honneur(b, 3), reste: A.reste(s), suivante: auTour(s, genre, 1).nom }; };
  A.bannieres = (s) => A.genres.map((g) => A.banniere(s, g));

  // ------------------------------------------------------------------ qui peut répondre
  const joignable = (s, r) => !D.clients[r.id] && (!!r.mythe || (!r.v && r.z <= s.chasse.zoneMax)); // tous les héros, et ceux qui auraient pu frapper à la porte ; les autres énigmes gardent leur secret
  const vivier = (s, r) => D.recrues.filter((x) => x.r === r && joignable(s, x)).map((x) => x.id);
  A.vivier = (s) => [0, 1, 2, 3, 4].map((r) => vivier(s, r).length);
  const un = (s, l) => l[J.tirage(l.map((id) => (U.est(s, id) ? 1 : P.nouveau)))];
  const G = P.garantie;
  function rarete(e) { // e.u, e.l : appels depuis le dernier Unique ou mieux, depuis le dernier Légendaire, celui-ci compris
    if (e.l >= G.legendaire) return [4, 1]; const r = J.tirage(P.chances); return r < 3 && e.u >= G.unique ? [3, 1] : [r, 0];
  }
  function appeler(s, b) {
    const e = etat(s); e.n++; e.u++; e.l++; e.lauriers += P.lauriers.appel; let [r, sur] = rarete(e), id = null, vedette = 0; const h = honneur(b, r), cle = r === 4 ? 'gl' : 'gu';
    if (h.length) { // une fois sur deux, quelqu'un à l'honneur ; après un raté, à coup sûr
      const autres = vivier(s, r).filter((x) => !h.includes(x)); if (e[cle] || J.h() < P.vedette || !autres.length) { id = un(s, h); vedette = 1; e[cle] = 0; } else { id = un(s, autres); e[cle] = 1; }
    }
    while (!id) { const l = vivier(s, r); if (l.length) id = un(s, l); else r--; } // les premières zones ont un peu de tout ; par prudence, on descend d'un cran
    if (r >= 3) e.u = 0; if (r === 4) e.l = 0; return Object.assign({ id, r, vedette, sur }, accueillir(s, id, 'appel'));
  }
  /* il entre, ou son nom est regravé, ou il apporte des lauriers */
  function accueillir(s, id, via) {
    const e = etat(s), r = rec(id).r; if (!U.est(s, id)) { U.entrer(s, id, via, []).ap = 1; return { neuf: 1, copies: 0, lauriers: 0 }; }
    const m = s.guilde.membres[id]; if (m.copies >= P.grave.max) { const n = P.grave.lauriers[r]; e.lauriers += n; return { neuf: 0, copies: m.copies, lauriers: n }; }
    m.copies = (m.copies || 0) + 1; if (s.equipe.includes(id)) J.touche(s); return { neuf: 0, copies: m.copies, lauriers: 0 };
  }
  A.peut = (s, n) => A.ouvert(s) && etat(s).oboles >= (n || 1);
  A.tirer = (s, genre, n) => {
    if (!A.ouvert(s)) return non('ferme'); n = n === P.lot ? P.lot : 1; const e = etat(s); if (e.oboles < n) return non('oboles', { manque: n - e.oboles }); const b = A.banniere(s, genre); e.oboles -= n;
    const l = []; for (let i = 0; i < n; i++) l.push(appeler(s, b)); ev(s, 'appel', { banniere: b.id, n, meilleur: Math.max(...l.map((x) => x.r)) }); return { ok: true, banniere: b.id, tirages: l };
  };

  // ------------------------------------------------------------------ les lauriers : un héros au choix
  A.heros = () => D.recrues.filter((r) => r.mythe).map((r) => r.id);
  A.choisir = (s, id) => {
    const e = etat(s), r = rec(id); if (!A.ouvert(s)) return non('ferme'); if (!r || !r.mythe) return non('rien'); if (U.est(s, id) && (s.guilde.membres[id].copies || 0) >= P.grave.max) return non('plein'); if (e.lauriers < P.lauriers.prix) return non('lauriers', { manque: P.lauriers.prix - e.lauriers });
    e.lauriers -= P.lauriers.prix; const x = Object.assign({ id, r: r.r, vedette: 0, sur: 0 }, accueillir(s, id, 'appel')); ev(s, 'appel:choix', { id }); return { ok: true, banniere: '', tirages: [x] };
  };

  // ------------------------------------------------------------------ des éclats contre une obole, quelques-unes par jour
  A.prixObole = (s) => P.echange.eclats + P.echange.zone * s.chasse.zoneMax;
  A.resteEchange = (s) => { const e = etat(s); return e.echJ >= rang(s) ? Math.max(0, P.echange.parJour - e.ech) : P.echange.parJour; };
  A.echanger = (s) => { const e = etat(s), p = A.prixObole(s); if (!A.ouvert(s)) return non('ferme'); if (!A.resteEchange(s)) return non('demain'); if (s.eclats < p) return non('eclats', { manque: Math.ceil(p - s.eclats) }); s.eclats -= p; const j = rang(s); if (e.echJ < j) { e.echJ = j; e.ech = 0; } e.ech++; A.gagner(s, 1, 'echange'); return { ok: true, prix: p }; };

  // ------------------------------------------------------------------ ce que l'on a le droit de savoir
  A.compteurs = (s) => { const e = etat(s); return { n: e.n, unique: Math.max(1, G.unique - e.u), legendaire: Math.max(1, G.legendaire - e.l), vedette: !!e.gl, vedetteU: !!e.gu }; }; // dans combien d'appels, au plus tard ; vedette : le prochain Légendaire est à l'honneur, c'est sûr
  /* les chances une fois les garanties comptées : on suit tous les chemins d'un Légendaire au suivant */
  A.reelles = (() => { let r = null; return () => { if (r) return r; const c = P.chances.map((x) => x / 100), t = [0, 0, 0, 0, 0]; let etats = { 0: 1 }, tours = 0;
    for (let l = 1; l <= G.legendaire; l++) { const n = {}; for (const k in etats) { const p = etats[k], u = +k + 1, met = (q, i) => { t[i] += q; }; tours += p; if (l === G.legendaire) { met(p, 4); continue; } met(p * c[4], 4); if (u >= G.unique) { met(p * (1 - c[4]), 3); n[0] = (n[0] || 0) + p * (1 - c[4]); } else { met(p * c[3], 3); n[0] = (n[0] || 0) + p * c[3]; for (let i = 0; i < 3; i++) met(p * c[i], i); n[u] = (n[u] || 0) + p * (c[0] + c[1] + c[2]); } } etats = n; }
    return (r = t.map((x) => x / tours)); }; })();

  // ------------------------------------------------------------------ sauvegarde
  A.relire = (s) => { // appelé par J.guilde.relire, les membres déjà remis d'aplomb
    const e = etat(s), neuf = J.nouvelle(s.cree).guilde.appel; for (const k of Object.keys(e)) if (!(k in neuf)) delete e[k]; const ent = (k, max) => { const x = e[k]; e[k] = typeof x === 'number' && isFinite(x) ? Math.floor(J.borne(x, 0, max)) : 0; };
    for (const k of ['oboles', 'n', 'lauriers']) ent(k, 1e9); ent('ouvert', 1e15); ent('u', G.unique - 1); ent('l', G.legendaire - 1); ent('gu', 1); ent('gl', 1); ent('ech', P.echange.parJour); ent('echJ', rang(s)); ent('jour', rang(s));
  };
})(typeof window !== 'undefined' ? window : globalThis);
