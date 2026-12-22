/* Moteur, histoire : scènes déclenchées par des faits, objectifs, titres, et le « fil rouge » qui propose la suite.
   Les textes sont dans src/data/textes.js ; ici, seulement les conditions et les effets. */
(function (root) {
  'use strict';
  const J = root.Jeu, D = J.D, R = J.R, F = J.forge, C = J.combat, ev = J.ev;
  const vaincu = (s, z) => J.lire(s.chasse.boss, z) > 0, fait = (s, k) => !!s.histoire.faits[k], porte = (s, z) => J.lire(s.chasse.sommet, z) >= 10;
  const legendaires = (s) => J.lire(s.parQualite, 4) + J.lire(s.parQualite, 5);

  // ------------------------------------------------------------------ scènes, dans l'ordre de priorité
  const S = [
    { id: 'intro', si: () => true, vie: 1 },
    { id: 'saisie', si: (s) => s.forges >= 1 && !s.enclume, effet: (s) => { const o = s.objets.find((x) => x.slot === 'arme'); if (o && s.forges <= 2) { s.histoire.dague = { q: o.q, t: o.t }; s.objets = s.objets.filter((x) => x !== o); if (s.porte.arme === o.id) s.porte.arme = null; } J.ajoute(s.minerai, 0, 6); J.touche(s); } },
    { id: 'depart', si: (s) => fait(s, 'saisie') && !!s.porte.arme, effet: (s) => { s.chasse.ouverte = true; } },
    { id: 'scelle-etabli', si: (s) => s.dette.etabli },
    { id: 'scelle-comptoir', si: (s) => s.dette.comptoir, effet: (s) => { if (!s.clients.maera) s.clients.maera = { n: 0, arme: null, armure: null }; } },
    { id: 'scelle-atelier', si: (s) => s.dette.atelier },
    { id: 'dette', si: (s) => J.dette.reste(s) === 0 },
    { id: 'porte-1', si: (s) => porte(s, 0) },
    { id: 'defaite-1', si: (s) => s.compteurs.defaites >= 1 },
    { id: 'boss-1', si: (s) => vaincu(s, 0), effet: (s) => { s.histoire.faits.rang = 1; } },
    { id: 'porte-2', si: (s) => porte(s, 1) },
    { id: 'boss-2', si: (s) => vaincu(s, 1), effet: (s) => { s.guigne = Math.max(s.guigne, 40); } },
    { id: 'eveil', si: (s) => vaincu(s, 1) && fait(s, 'boss-2') && s.guigne >= R.guigne.max && !s.enclume && !C.serieux(s), effet: (s) => { s.classe = true; s.guigne = 0; s.ardents = 1; J.touche(s); ev(s, 'classe', {}); } },
    { id: 'premier-duel', si: (s) => s.compteurs.duels >= 1 },
    { id: 'zone-3', si: (s) => s.chasse.zoneMax >= 2 && s.classe },
    { id: 'legendaire', si: (s) => legendaires(s) >= 1 && !s.enclume },
    { id: 'boss-3', si: (s) => vaincu(s, 2) },
    { id: 'zone-4', si: (s) => s.chasse.zoneMax >= 3 && vaincu(s, 2) },
    { id: 'boss-4', si: (s) => vaincu(s, 3) && s.chasse.zoneMax >= 4 },
    { id: 'lignee', si: (s) => s.classe && s.chasse.zoneMax >= 4 && fait(s, 'boss-4') },
    { id: 'renaissance', si: (s) => s.vie >= 2 },
    { id: 'kaiser', si: (s) => !!s.rang.vaincus.kaiser },
    { id: 'boss-5', si: (s) => vaincu(s, 4) && s.chasse.zoneMax >= 5 },
    { id: 'sidrael-1', si: (s) => s.chasse.zoneMax >= 5 && porte(s, 5) && !s.oeuvre.niveau && !vaincu(s, 5) },
    { id: 'oeuvre', si: (s) => s.oeuvre.niveau >= 1 },
    { id: 'mythique', si: (s) => J.lire(s.parQualite, 5) >= 1 && !s.enclume },
    { id: 'fin', si: (s) => vaincu(s, 5) && s.chasse.zoneMax >= 6 },
    { id: 'azrel', si: (s) => !!s.rang.vaincus.azrel },
  ];
  for (const id of D.ordreClients) for (let k = 1; k <= 5; k++) S.push({ id: `${id}-${k}`, client: id, cran: k, si: (s) => J.cran(s, id) >= k && !s.enclume });

  // ------------------------------------------------------------------ objectifs de l'histoire
  const O = [
    { id: 'marteau', or: 0, a: (s) => (s.chasse.ouverte ? 1 : 0), b: 1 },
    { id: 'dette', or: 0, eclats: 5, a: (s) => (500 - J.dette.reste(s)), b: 500 },
    { id: 'gelee', or: 60, a: (s) => (vaincu(s, 0) || s.vie > 1 ? 10 : J.lire(s.chasse.sommet, 0) - 1), b: 10 },
    { id: 'balafre', or: 220, a: (s) => (vaincu(s, 1) || s.vie > 1 ? 10 : Math.max(0, J.lire(s.chasse.sommet, 1) - 1)), b: 10 },
    { id: 'eveil', or: 0, eclats: 10, a: (s) => (s.classe ? 100 : Math.floor(s.guigne)), b: 100 },
    { id: 'epique', or: 600, eclats: 10, a: (s) => Math.min(1, J.lire(s.parQualite, 2) + J.lire(s.parQualite, 3) + legendaires(s)), b: 1 },
    { id: 'nom', or: 1200, eclats: 15, a: (s) => Math.min(3, s.livraisons) + Math.min(1, s.compteurs.duels), b: 4 },
    { id: 'mere', or: 3000, a: (s) => (vaincu(s, 2) || s.vie > 1 ? 10 : Math.max(0, J.lire(s.chasse.sommet, 2) - 1)), b: 10 },
    { id: 'legende', or: 5000, eclats: 40, a: (s) => Math.min(1, legendaires(s)), b: 1 },
    { id: 'colosse', or: 15000, a: (s) => (vaincu(s, 3) || s.vie > 1 ? 10 : Math.max(0, J.lire(s.chasse.sommet, 3) - 1)), b: 10 },
    { id: 'feu', or: 0, eclats: 60, a: (s) => Math.min(1, s.vie - 1), b: 1 },
    { id: 'kaiser', or: 20000, eclats: 80, a: (s) => (s.rang.vaincus.kaiser ? 1 : 0), b: 1 },
    { id: 'capitaine', or: 60000, a: (s) => (vaincu(s, 4) || (s.chasse.record || 0) >= 5 ? 10 : Math.max(0, J.lire(s.chasse.sommet, 4) - 1)), b: 10 },
    { id: 'oeuvre', or: 0, eclats: 120, a: (s) => (s.oeuvre.niveau ? 100 : Math.floor((100 * s.oeuvre.points) / J.oeuvreBesoin(s))), b: 100 },
    { id: 'sidrael', or: 500000, eclats: 200, a: (s) => (fait(s, 'fin') || vaincu(s, 5) ? 10 : Math.max(0, J.lire(s.chasse.sommet, 5) - 1)), b: 10 },
    { id: 'puits', or: 0, a: (s) => Math.max(0, Math.max(s.chasse.zoneMax, s.chasse.record || 0) - 6), b: Infinity },
  ];

  const H = (J.histoire = {
    scenes: S, objectifs: O,
    verifier: (s) => {
      const h = s.histoire; for (const x of S) { if (h.faits[x.id] || h.file.includes(x.id) || (x.vie && s.vie > x.vie) || !x.si(s)) continue; h.file.push(x.id); ev(s, 'scene', { id: x.id }); }
      const o = O[H.numero(s)]; if (o && o.a(s) >= o.b) { h.faits['but:' + o.id] = 1; if (o.or) J.gagne(s, o.or); if (o.eclats) s.eclats += o.eclats; ev(s, 'objectif', { id: o.id, or: o.or || 0, eclats: o.eclats || 0 }); }
      J.titres.verifier(s);
    },
    lire: (s, id) => { const h = s.histoire, x = S.find((y) => y.id === id); h.file = h.file.filter((k) => k !== id); if (!x || h.faits[id]) return { ok: false }; h.faits[id] = 1; if (x.effet) x.effet(s); return { ok: true }; },
    numero: (s) => { let i = 0; while (i < O.length - 1 && s.histoire.faits['but:' + O[i].id]) i++; return i; },
    objectif: (s) => { const i = H.numero(s), o = O[i]; return { id: o.id, i, n: O.length, a: Math.min(o.a(s), o.b), b: o.b, or: o.or, eclats: o.eclats || 0 }; },
  });

  // ------------------------------------------------------------------ titres
  const k = (s) => s.compteurs; const etoilesMax = (s) => Math.max(0, ...Object.keys(s.maitrise).map((x) => J.etoiles(s, x)));
  const T = [
    ['tison', (s) => s.forges >= 10], ['forgeron', (s) => s.forges >= 100], ['maitre', (s) => s.forges >= 500], ['inepuisable', (s) => s.forges >= 2500],
    ['metronome', (s) => k(s).sansFaute >= 1], ['oreille', (s) => k(s).sansFaute >= 25], ['mille-coups', (s) => k(s).frappes >= 1000], ['maladroit', (s) => k(s).rates >= 100],
    ['premier-epique', (s) => J.lire(s.parQualite, 2) >= 1], ['premier-unique', (s) => J.lire(s.parQualite, 3) >= 1], ['premier-legendaire', (s) => J.lire(s.parQualite, 4) >= 1], ['premier-mythique', (s) => J.lire(s.parQualite, 5) >= 1], ['dix-legendaires', (s) => legendaires(s) >= 10],
    ['plus-cinq', (s) => s.objets.some((o) => o.plus >= 5)], ['plus-dix', (s) => s.objets.some((o) => o.plus >= 10)], ['tetu', (s) => k(s).renfortsRates >= 50],
    ['chasseur', (s) => k(s).tues >= 100], ['fleau', (s) => k(s).tues >= 5000], ['legion', (s) => k(s).tues >= 100000],
    ['bouclier', (s) => k(s).paradesParfaites >= 10], ['miroir', (s) => k(s).paradesParfaites >= 200], ['sept-vies', (s) => k(s).defaites >= 7],
    ['libre', (s) => J.dette.reste(s) === 0], ['riche', (s) => k(s).orGagne >= 1e5], ['cresus', (s) => k(s).orGagne >= 1e8], ['patron', (s) => s.etablis.length >= 4], ['cinq-etoiles', (s) => etoilesMax(s) >= 5],
    ['fournisseur', (s) => s.livraisons >= 10], ['pilier', (s) => s.livraisons >= 60], ['ami', (s) => D.ordreClients.some((id) => J.cran(s, id) >= 5)], ['famille', (s) => D.ordreClients.every((id) => J.cran(s, id) >= 3)], ['eclaireur', (s) => k(s).expeditions >= 20],
    ['duelliste', (s) => k(s).duels >= 1], ['dans-les-dix', (s) => J.duels.rang(s) <= 9 && k(s).duels >= 1], ['kaiserslayer', (s) => !!s.rang.vaincus.kaiser], ['numero-un', (s) => !!s.rang.vaincus.azrel],
    ['tueur-de-gelee', (s) => vaincu(s, 0)], ['gardien-de-vaur', (s) => vaincu(s, 3)], ['etoile-tombee', (s) => vaincu(s, 5)], ['puisatier', (s) => s.chasse.zoneMax >= 10],
    ['heritier', (s) => s.classe], ['deuxieme-vie', (s) => s.vie >= 2], ['cinquieme-vie', (s) => s.vie >= 5], ['oeuvre', (s) => s.oeuvre.niveau >= 1], ['bibliotheque', (s) => Object.keys(s.livre).length >= 60], ['encyclopedie', (s) => Object.keys(s.livre).length >= 160], ['garnison', (s) => C.tenue(s, 0) && C.tenue(s, 1) && C.tenue(s, 2)], ['hospitalier', (s) => k(s).visites >= 30],
  ];
  J.titres = { liste: T.map((x) => x[0]), verifier: (s) => { for (const [id, si] of T) if (!s.titres[id] && si(s)) { s.titres[id] = 1; J.touche(s); ev(s, 'titre', { id }); } } };

  // ------------------------------------------------------------------ fil rouge : une seule proposition, la plus utile maintenant
  J.guide = (s) => {
    const h = s.histoire, st = J.stats(s), q = s.chasse, z = q.zoneMax; const g = (id, ou, p) => Object.assign({ id, ou }, p);
    if (s.enclume && s.enclume.phase !== 'fini') return g('reprendre', 'enclume');
    if (!fait(s, 'depart')) { const c = F.cout('arme', 0).minerai; if (s.objets.some((o) => o.slot === 'arme') && !s.porte.arme) return g('porter-arme', 'heros', { objet: s.objets.find((o) => o.slot === 'arme').id }); if (J.lire(s.minerai, 0) < c) return g('cuivre', 'cuivre', { a: Math.floor(J.lire(s.minerai, 0)), b: c }); return g('premiere-piece', 'forge', { plan: { slot: 'arme', famille: 'lame', t: 0 } }); }
    if (!z && s.vie < 2 && J.lire(q.sommet, 0) < 2 && (s.compteurs.etincelles || 0) < 5) return g('regarde', 'aventure'); // le tout premier combat : on y met le doigt
    if (s.exceptions.length) return g('exception', 'forge', { n: s.exceptions.length });
    const retour = s.expeditions.find((e) => e.reste <= 0); if (retour) return g('expedition', 'compagnie', { qui: retour.qui });
    if (s.vie > 1 && s.braises) { const e = D.ordreArbre.find((k) => J.arb(s, k) < D.arbre[k].max && s.braises >= J.lignee.coutArbre(s, k)); if (e) return g('souffler', 'orvane', { k: e }); }
    let mieux = null, gain = 1.004; for (const o of s.objets) if (s.porte[o.slot] !== o.id) { const r = J.apercu(s, o).puissance[1] / st.puissance; if (r > gain) { gain = r; mieux = o; } } if (mieux) return g('porter', 'heros', { objet: mieux.id });
    for (const k2 of ['etabli', 'comptoir', 'atelier']) if (!s.dette[k2] && s.or >= R.dette[k2]) return g('scelle', 'dette', { k: k2, or: R.dette[k2] });
    const cmd = s.commandes.find((c) => J.commandes.candidats(s, c).length); if (cmd) return g('livrer', 'comptoir', { commande: cmd.id, client: cmd.client });
    if (C.porteOuverte(s, z) && !vaincu(s, z) && !C.serieux(s)) { const p = C.pretBoss(s, z); if (p >= 0.7) return g('boss', 'aventure', { zone: z, pret: p }); }
    for (let t = z; t >= 0; t--) for (const slot of D.ordre) { const o = st.eq[slot], fam = slot === 'arme' ? st.famille : undefined; if (o && (o.t > t || (o.t === t && o.q >= (s.classe ? 2 : 1)))) continue; const p = { slot, famille: fam, t, cat: null }; if (F.connu(s, slot, fam, t) && !F.manque(s, p).length && s.objets.length < R.sac) return g('forger', 'forge', { plan: p }); }
    if (s.dette.etabli) { let b = null; const du = J.dette.reste(s) > 0; for (const o of J.portes(s)) { const c = J.renfort.cout(s, o); if (o.plus < (du ? 2 : 5) && c.or < s.or * (du ? 0.25 : 0.4) /* endetté : un ou deux renforts, puis on garde l'or pour le scellé */ && J.lire(s.minerai, o.t) >= c.minerai && (!b || o.plus < b.plus)) b = o; } if (b) return g('renforcer', 'heros', { objet: b.id }); }
    if (s.dette.atelier) { if (s.etablis.length < J.atelier.max(s) && s.or >= J.atelier.coutEtabli(s)) return g('etabli', 'atelier'); if (!J.lire(s.mineurs, z) && s.or >= J.mine.cout(s, z)) return g('mineur', 'mine', { t: z }); }
    const riv = J.duels.ouvert(s) && J.duels.prochain(s); if (riv && J.duels.peut(s, riv) && C.pretRival(s, riv) >= 0.7) return g('duel', 'classement', { rival: riv.id, nom: riv.nom });
    if (J.expeditions.ouvert(s) && J.expeditions.libres(s).length && s.expeditions.length < J.expeditions.places(s)) return g('envoyer', 'compagnie', {});
    if (s.classe && s.ardents >= J.ardents.max(s) && z >= 0) { for (const slot of D.ordre) { const p = { slot, famille: slot === 'arme' ? st.famille : undefined, t: z, cat: null }; if (F.connu(s, slot, p.famille, z) && !F.manque(s, p).length) return g('ardent', 'forge', { plan: p, n: s.ardents }); } }
    const mur = J.lignee.ouverte(s) && z > (s.chasse.depart || 0) && C.porteOuverte(s, z) && !vaincu(s, z) && C.pretBoss(s, z) < 0.45; // le gardien est hors d'atteinte : tout rendre au feu fait repartir plus fort
    if (mur && D.ordre.every((slot) => st.eq[slot] && st.eq[slot].t >= z)) return g('renaitre', 'orvane');
    if (s.dette.atelier && s.etablis.length) { for (let i = 0; i < s.etablis.length; i++) if (J.atelier.cout(s, i) < s.or * 0.5) return g('ameliorer', 'atelier', { i }); for (const b of D.ordreBatiments) if (J.bat(s, b) < D.batiments[b].max && J.batir.cout(s, b) <= s.or) return g('batir', 'chantiers', { k: b }); }
    for (const slot of D.ordre) { const t = z, o = st.eq[slot]; if (o && o.t >= t) continue; const p = { slot, famille: slot === 'arme' ? st.famille : undefined, t, cat: null }; if (!F.connu(s, slot, p.famille, t)) continue; const m = F.manque(s, p)[0]; if (m) return g('manque', m.type !== 'minerai' ? 'aventure' : s.dette.atelier ? 'mine' : 'forge', { plan: p, manque: m }); }
    const scelle = ['etabli', 'comptoir', 'atelier'].find((x) => !s.dette[x]); if (scelle) { const p = { slot: 'arme', famille: st.famille, t: 0, cat: null }, m = F.manque(s, p)[0]; return g('vendre', 'forge', { plan: p, or: Math.ceil(R.dette[scelle] - s.or), k: scelle, manque: m }); } // encore endetté : les dagues se vendent bien
    if (mur) return g('renaitre', 'orvane');
    if (C.porteOuverte(s, z) && !vaincu(s, z)) return g('preparer', 'aventure', { zone: z, pret: C.pretBoss(s, z) });
    return g('tout-tourne', 'aventure', { zone: q.zone, etape: q.etape });
  };
})(typeof window !== 'undefined' ? window : globalThis);
