/* Moteur, histoire : scènes déclenchées par des faits, objectifs, titres, et le « fil rouge » qui propose la suite.
   Les textes sont dans src/data/textes.js ; ici, seulement les conditions et les effets. */
(function (root) {
  'use strict';
  const J = root.Jeu, D = J.D, R = J.R, F = J.forge, C = J.combat, ev = J.ev;
  const vaincu = (s, z) => J.lire(s.chasse.boss, z) > 0, fait = (s, k) => !!s.histoire.faits[k], porte = (s, z) => J.lire(s.chasse.sommet, z) >= 10;
  const legendaires = (s) => J.lire(s.parQualite, 4) + J.lire(s.parQualite, 5), compte = (s, k) => s.guilde.faits[k] || 0, heros = (s) => { for (const id in s.guilde.membres) if ((D.recrue[id] || {}).mythe) return true; return false; };

  // ------------------------------------------------------------------ scènes, dans l'ordre de priorité
  const S = [
    { id: 'intro', si: () => true, vie: 1 },
    { id: 'saisie', si: (s) => s.forges >= 1 && !s.enclume, effet: (s) => { const o = s.objets.find((x) => x.slot === 'arme'); if (o && s.forges <= 2) { s.histoire.dague = { q: o.q, t: o.t }; s.objets = s.objets.filter((x) => x !== o); J.gemmes.rendre(s, o); if (s.porte.arme === o.id) s.porte.arme = null; } J.ajoute(s.minerai, 0, 6); J.touche(s); } },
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
    { id: 'fondation', guilde: 1, si: (s) => J.guilde.ouverte(s) && !J.guilde.fondee(s) && !s.enclume && !C.serieux(s) && (s.vie > 1 || (fait(s, 'boss-2') && (s.classe || J.lire(s.chasse.sommet, 2) >= 2))) }, // un premier pas dans les Galeries : deux récits de suite, c'est un de trop
    { id: 'eveil', si: (s) => vaincu(s, 1) && fait(s, 'boss-2') && s.guigne >= R.guigne.max && !s.enclume && !C.serieux(s), effet: (s) => { s.classe = true; s.guigne = 0; s.ardents = 1; J.touche(s); ev(s, 'classe', {}); J.gemmes.depart(s); } },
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
    // la guilde : chaque scène vient juste après le fait, une fois l'arrivée, le rapport ou l'étoile vus à l'écran
    { id: 'premiere-recrue', guilde: 1, si: (s) => compte(s, 'recrues') >= 1 },                             // le premier candidat vient de graver son nom
    { id: 'appel-aux-heros', guilde: 1, si: (s) => J.guilde.fondee(s) && fait(s, 'premiere-recrue') && J.guilde.nb(s) >= 2 && !s.enclume }, // une petite maison, une affiche dehors : le Registre s'ouvre sur les Héros des mythes
    { id: 'l-appel', guilde: 1, si: (s) => J.appel.ouvert(s) && fait(s, 'appel-aux-heros') && !s.enclume }, // la bourse contient déjà de quoi essayer
    { id: 'premier-heros', guilde: 1, si: (s) => heros(s) },                                                 // le premier d'entre eux a gravé son nom
    { id: 'premier-rapport', guilde: 1, si: (s) => compte(s, 'rapports') >= 1 },                            // on vient de lire le premier rapport, réussi ou non
    { id: 'premiere-etoile', guilde: 1, si: (s) => compte(s, 'voeux') >= 1 },                               // une première envie exaucée
    { id: 'premier-siege', guilde: 1, si: (s) => s.guilde.sieges.some(Boolean) },                            // un premier siège gagné : la bannière flotte
    { id: 'premier-titan', guilde: 1, si: (s) => compte(s, 'titans') >= 1 },                                // un premier Fléau abattu
    { id: 'guilde-eveil', guilde: 1, si: (s) => J.guilde.fondee(s) && fait(s, 'eveil') && !s.enclume && J.lire(s.parQualite, 2) + J.lire(s.parQualite, 3) + legendaires(s) >= 1 }, // éveillé, et déjà une belle pièce de plus : Orvane a eu le temps de lire les noms
    { id: 'guilde-renaissance', guilde: 1, si: (s) => J.guilde.fondee(s) && s.vie > (s.guilde.faits.vie || 1) && fait(s, 'renaissance') && !!s.porte.arme && !s.enclume }, // tout a fondu, une première arme est refaite, et eux sont encore là
  ];
  for (const n of [50, 100, 200, 300]) S.push({ id: 'registre-' + n, guilde: 1, si: (s) => J.guilde.nb(s) >= n });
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
    ['metronome', (s) => [0, 1, 2, 3, 4, 5].some((q) => k(s)['suite' + q] >= 5)], ['oreille', (s) => k(s).belles2 >= 10], ['mille-coups', (s) => k(s).frappes >= 1000], ['maladroit', (s) => J.lire(s.parQualite, 0) >= 50],
    ['premier-epique', (s) => J.lire(s.parQualite, 2) >= 1], ['premier-unique', (s) => J.lire(s.parQualite, 3) >= 1], ['premier-legendaire', (s) => J.lire(s.parQualite, 4) >= 1], ['premier-mythique', (s) => J.lire(s.parQualite, 5) >= 1], ['dix-legendaires', (s) => legendaires(s) >= 10],
    ['plus-cinq', (s) => s.objets.some((o) => o.plus >= 5)], ['plus-dix', (s) => s.objets.some((o) => o.plus >= 10)], ['plus-quinze', (s) => s.objets.some((o) => o.plus >= 15)], ['tetu', (s) => k(s).renfortsRates >= 50],
    ['chasseur', (s) => k(s).tues >= 100], ['fleau', (s) => k(s).tues >= 5000], ['legion', (s) => k(s).tues >= 100000],
    ['bouclier', (s) => k(s).paradesParfaites >= 10], ['miroir', (s) => k(s).paradesParfaites >= 200], ['sept-vies', (s) => k(s).defaites >= 7],
    ['libre', (s) => J.dette.reste(s) === 0], ['riche', (s) => k(s).orGagne >= 1e5], ['cresus', (s) => k(s).orGagne >= 1e8], ['patron', (s) => s.etablis.length >= 4], ['cinq-etoiles', (s) => etoilesMax(s) >= 5],
    ['fournisseur', (s) => s.livraisons >= 10], ['pilier', (s) => s.livraisons >= 60], ['ami', (s) => D.ordreClients.some((id) => J.cran(s, id) >= 5)], ['famille', (s) => D.ordreClients.every((id) => J.cran(s, id) >= 3)], ['eclaireur', (s) => k(s).expeditions >= 20],
    ['duelliste', (s) => k(s).duels >= 1], ['dans-les-dix', (s) => J.duels.rang(s) <= 9 && k(s).duels >= 1], ['kaiserslayer', (s) => !!s.rang.vaincus.kaiser], ['numero-un', (s) => !!s.rang.vaincus.azrel],
    ['tueur-de-gelee', (s) => vaincu(s, 0)], ['gardien-de-vaur', (s) => vaincu(s, 3)], ['etoile-tombee', (s) => vaincu(s, 5)], ['puisatier', (s) => s.chasse.zoneMax >= 10],
    ['heritier', (s) => s.classe], ['deuxieme-vie', (s) => s.vie >= 2], ['cinquieme-vie', (s) => s.vie >= 5], ['oeuvre', (s) => s.oeuvre.niveau >= 1], ['bibliotheque', (s) => Object.keys(s.livre).length >= 60], ['encyclopedie', (s) => Object.keys(s.livre).length >= 160], ['garnison', (s) => C.tenue(s, 0) && C.tenue(s, 1) && C.tenue(s, 2)], ['hospitalier', (s) => k(s).visites >= 30],
  ];
  T.push(['alliage', (s) => k(s).fusions >= 10], ['fondeur-de-reves', (s) => k(s).fusions >= 100], ['mains-libres', (s) => k(s).auto >= 100], ['usine', (s) => k(s).auto >= 5000], ['premiere-legende', (s) => J.creuset.nb(s) >= 1], ['ratelier', (s) => J.creuset.nb(s) >= 12], ['toutes-les-legendes', (s) => J.creuset.nb(s) >= D.ordreEmblemes.length], ['eveilleur', (s) => Object.values(s.emblemes).some((x) => x.r >= R.creuset.rangs)], ['fournisseur-officiel', (s) => s.contrats.n >= 30], ['pierreux', (s) => D.ordreGemmes.some((g) => s.gemmes[g][4] > 0)], ['bien-habille', (s) => D.corps.every((x) => s.porte[x] !== null)]);
  T.push(['appels', (s) => s.guilde.appel.n >= 50], ['appels-max', (s) => s.guilde.appel.n >= 300]);
  for (const x of D.groupes) T.push(['groupe-' + x.id, (s) => (s.guilde.groupes[x.id] || 0) >= 2]); // un groupe du Registre au complet : ses mots sont préparés dans textes.js
  J.titres = { liste: T.map((x) => x[0]), verifier: (s) => { for (const [id, si] of T) if (!s.titres[id] && si(s)) { s.titres[id] = 1; J.touche(s); ev(s, 'titre', { id }); J.appel.gagner(s, D.appel.gains.titre, 'titre'); } } };

  // ------------------------------------------------------------------ fil rouge : une seule proposition, la plus utile maintenant
  /* D'abord ce qui n'attend pas. Ensuite les envies : tout ce qui vaut le coup, à tour de rôle, jamais plus de deux fois de suite la même chose ; une envie boudée 90 s laisse sa place. */
  const FAMILLE = { ameliorer: 'or', batir: 'or', etabli: 'or', mineur: 'or', auto: 'or', ardent: 'oeuvre', destin: 'oeuvre', recruter: 'guilde', candidat: 'guilde', envie: 'guilde', quete: 'guilde', equiper: 'guilde', offrir: 'legende' }, fam = (g) => FAMILLE[g.id] || g.id, somme = (l) => l.reduce((a, x) => a + x, 0);
  const suivi = (s, f) => { const c = s.compteurs; return f === 'or' ? somme(s.etablis.map((b) => b.niv)) + somme(s.mineurs) + somme(Object.values(s.batiments)) : f === 'renforcer' ? c.renforts : f === 'duel' ? c.duels : f === 'visite' ? c.visites : f === 'equipe' ? s.equipe.length : f === 'appel' ? s.guilde.appel.n : f === 'fusion' ? c.fusions || 0 : f === 'embleme' ? J.creuset.nb(s) : f === 'contrat' ? s.contrats.n : f === 'envoyer' ? c.expeditions + s.guilde.encours.length + (J.missions.rentres ? J.missions.rentres(s).length : 0) : f === 'legende' ? 9 * (s.guilde.faits.legendes || 0) + somme(Object.values(s.guilde.quetes).map((q) => q.a + q.n)) : f === 'guilde' ? J.guilde.nb(s) + (s.guilde._eq || 0) + s.forges : s.forges; };
  const aTour = (s, l) => {
    const m = s._fil || (s._fil = { f: null, n: 0, c: 0, t: 0, i: 0, vu: {} }), c = m.f ? suivi(s, m.f) : 0;
    if (m.f && c !== m.c) { m.c = c; m.n++; m.t = s.joue; m.vu[m.f] = ++m.i; } else if (m.f && s.joue - m.t > 90) { m.n = 2; m.vu[m.f] = ++m.i; }
    const neuf = l.find((g) => g.id === 'forger'); let x = m.n < 2 && l.find((g) => fam(g) === m.f); if (neuf && m.f !== 'forger' && (!m.vu.forger || m.i - m.vu.forger > 1)) x = neuf; // un nouveau métal passe devant
    if (!x) for (const g of l) if (!x || (m.vu[fam(g)] || 0) < (m.vu[fam(x)] || 0)) x = g;
    if (fam(x) !== m.f || m.n >= 2) { m.f = fam(x); m.n = 0; m.c = suivi(s, m.f); m.t = s.joue; } return x;
  };
  const PIECES = [...D.ordre, ...D.petites]; // d'abord les grandes pièces
  /* regarder les vingt-cinq recettes prend un peu de temps : on ne le refait que si le sac a changé, ou toutes les vingt secondes */
  const souvenir = (s, k, f) => { const m = s._regard || (s._regard = {}), cle = s.objets.length + '|' + s.compteurs.fusions + '|' + J.creuset.nb(s), x = m[k]; if (x && x.cle === cle && s.joue - x.t < 20 && s.joue >= x.t) return x.v; const v = f(); m[k] = { cle, t: s.joue, v }; return v; };
  const armePrete = (s) => (J.creuset.ouvert(s) && !J.sac.plein(s) ? souvenir(s, 'arme', () => D.ordreEmblemes.find((id) => J.creuset.vue(s, id) && !J.creuset.possede(s, id) && J.creuset.etat(s, id).etat === 'prete') || null) : null);
  const aFondre = (s) => souvenir(s, 'fondre', () => J.creuset.prevoir(s, 1).fusions);
  J.guide = (s) => {
    const h = s.histoire, st = J.stats(s), q = s.chasse, z = q.zoneMax; const g = (id, ou, p) => Object.assign({ id, ou }, p);
    if (s.enclume && s.enclume.phase !== 'fini') return g('reprendre', 'enclume');
    if (!fait(s, 'depart')) { const c = F.cout('arme', 0).minerai; if (s.objets.some((o) => o.slot === 'arme') && !s.porte.arme) return g('porter-arme', 'heros', { objet: s.objets.find((o) => o.slot === 'arme').id }); if (J.lire(s.minerai, 0) < c) return g('cuivre', 'cuivre', { a: Math.floor(J.lire(s.minerai, 0)), b: c }); return g('premiere-piece', 'forge', { plan: { slot: 'arme', famille: 'lame', t: 0 } }); }
    if (!z && s.vie < 2 && J.lire(q.sommet, 0) < 2 && (s.compteurs.etincelles || 0) < 5) return g('regarde', 'aventure'); // le tout premier combat : on y met le doigt
    if (s.exceptions.length) return !J.sac.plein(s) ? g('exception', 'forge', { n: s.exceptions.length }) : g('trier', 'sac');
    if (s.auto.belles.length) return !J.sac.plein(s) ? g('belle', 'forge', { n: s.auto.belles.length }) : g('trier', 'sac'); // une Légendaire l'attend au bout du marteau
    const rentres = J.guilde.fondee(s) && J.missions.rentres ? J.missions.rentres(s) : []; if (rentres.length) return g('rapport', 'expeditions', { rapport: rentres[0].id });
    if (fait(s, 'fondation') && !J.guilde.fondee(s)) return g('fonder', 'guilde', {});
    if (s.vie > 1 && s.braises) { const e = D.ordreArbre.find((k) => J.arb(s, k) < D.arbre[k].max && s.braises >= J.lignee.coutArbre(s, k)); if (e) return g('souffler', 'orvane', { k: e }); }
    let mieux = null, gain = 1.004; for (const o of s.objets) if (s.porte[o.slot] !== o.id) { const r = J.apercu(s, o).puissance[1] / st.puissance; if (r > gain) { gain = r; mieux = o; } } if (mieux) return g('porter', 'heros', { objet: mieux.id });
    for (const k2 of ['etabli', 'comptoir', 'atelier']) if (!s.dette[k2] && s.or >= R.dette[k2]) return g('scelle', 'dette', { k: k2, or: R.dette[k2] });
    const cmd = s.commandes.find((c) => J.commandes.candidats(s, c).length); if (cmd) return g('livrer', 'comptoir', { commande: cmd.id, client: cmd.client });
    if (C.porteOuverte(s, z) && !vaincu(s, z) && !C.serieux(s)) { const p = C.pretBoss(s, z); if (p >= 0.7) return g('boss', 'aventure', { zone: z, pret: p }); }

    if (q.zone < z && !vaincu(s, z) && !C.serieux(s) && C.pretBoss(s, z) >= 0.9) return g('front', 'aventure', { zone: z }); // de taille face au gardien d'en haut : inutile de traîner en bas

    const l = [], du = J.dette.reste(s) > 0, tot = du || !fait(s, 'rang'), a = J.acces(s), sac = !J.sac.plein(s), plan = (slot, t) => ({ slot, famille: slot === 'arme' ? st.famille : undefined, t, cat: null }), pret = (p) => sac && F.connu(s, p.slot, p.famille, p.t) && !F.manque(s, p).length;
    const vieux = (slot, t) => { const o = st.eq[slot]; return !o || (o.t < t && J.apercu(s, Object.assign(plan(slot, t), { id: -1, q: s.classe ? 3 : 1, plus: 0, runes: [] })).puissance[1] > st.puissance * 1.004); }; // une pièce Unique d'un métal passé peut encore tenir tête : inutile d'insister
    for (let t = z; t >= 0 && !l.length; t--) for (const slot of PIECES) { const o = st.eq[slot], p = plan(slot, t); if (!vieux(slot, t) && !(o.t === t && o.q < (s.classe ? 2 : 1))) continue; if (pret(p)) { l.push(g('forger', 'forge', { plan: p })); break; } }
    if (!tot && s.visite.file.length) l.push(g('visite', 'visite', { visite: s.visite.file[0] }));
    if (s.dette.etabli) { let b = null; for (const o of J.portes(s)) { const c = J.renfort.cout(s, o), part = du ? 0.25 : o.plus < R.renfort.sur ? 0.4 : 0.15; if (o.plus < (du ? 2 : tot ? R.renfort.sur : 8) && c.or < s.or * part /* endetté : un ou deux renforts, puis on garde l'or pour le scellé */ && !J.renfort.manque(s, o) && (!b || o.plus < b.plus)) b = o; } if (b) l.push(g('renforcer', 'heros', { objet: b.id })); }
    if (s.dette.atelier) { if (s.etablis.length < J.atelier.max(s) && s.or >= J.atelier.coutEtabli(s)) l.push(g('etabli', 'atelier')); if (!J.lire(s.mineurs, z) && s.or >= J.mine.cout(s, z)) l.push(g('mineur', 'mine', { t: z })); if (!s.auto.deja) l.push(g('auto', 'auto')); }
    const arme = armePrete(s); if (arme) l.push(g('embleme', 'creuset', { arme }));
    if (J.contrats.aRemplir(s)) l.push(g('contrat', 'contrats', {}));
    if (J.creuset.ouvert(s) && s.objets.length > R.sac * 0.5 && aFondre(s) >= 2) l.push(g('fusion', 'creuset', {})); // un sac à moitié plein de pièces en trop
    const riv = J.duels.ouvert(s) && J.duels.prochain(s); if (riv && J.duels.peut(s, riv) && C.pretRival(s, riv) >= 0.7) l.push(g('duel', 'classement', { rival: riv.id, nom: riv.nom }));
    const guilde = J.guilde.fondee(s), ami = s.equipe.length < J.equipe.max(s) && (guilde ? J.guilde.plusFort(s) : D.ordreClients.find((id) => J.equipe.peut(s, id) && !s.equipe.includes(id))); if (ami) l.push(g('equipe', guilde ? 'membres' : J.guilde.ouverte(s) ? 'aventure' : 'compagnie', { qui: ami }));
    const portes = guilde && !tot ? J.guilde.porte(s) : [], dePrix = (x) => ({ slot: x.prix.slot, famille: x.prix.famille, t: x.prix.m, cat: null });
    if (guilde && !tot) { // la guilde ne prend qu'un tour parmi les autres : d'abord qui frappe, puis qui est mal équipé, puis qui attend une pièce
      if (J.missions.places && J.guilde.libres(s).length && J.missions.encours(s).length < J.missions.places(s)) l.push(g('envoyer', 'expeditions', {}));
      if (J.appel.peut(s, D.appel.lot)) l.push(g('appel', 'appel', {}));
      const Q = J.quetes, lq = Q.liste(s), duel = !C.serieux(s) && lq.find((id) => Q.fiche(s, id).a === 2 && Q.pret(s, id) >= 0.7), don = !duel && lq.find((id) => Q.fiche(s, id).a === 1 && Q.pieces(s, id).some((o) => !o.nom && o.q < 5)); if (duel) l.push(g('legende', 'quetes', { qui: duel })); else if (don) l.push(g('offrir', 'quetes', { qui: don }));
      const venu = portes.find((x) => x.peut); if (venu) l.push(g('recruter', 'guilde', { qui: venu.id }));
      else if (J.guilde.preneurs(s).length) l.push(g('equiper', 'membres', {}));
      else { const att = portes.find((x) => x.prix.t === 'piece' && pret(dePrix(x))); if (att) l.push(g('candidat', 'forge', { qui: att.id, plan: dePrix(att) })); else { const w = lq.filter((id) => Q.fiche(s, id).a === 1 && id !== don).map((id) => { const o = Q.offrande(s, id); return { id, plan: { slot: o.slot, famille: o.famille, t: o.t, cat: null } }; }).find((x) => pret(x.plan)); if (w) l.push(g('quete', 'forge', { qui: w.id, plan: w.plan })); const r = !w && J.guilde.reveur(s, pret); if (r) l.push(g('envie', 'forge', { qui: r.id, plan: r.plan })); } }
    }
    const voulues = tot ? [] : s.commandes.filter((c) => F.connu(s, c.slot, c.famille, c.t) && c.q <= (s.classe ? s.coups ? 4 : 3 : 1)).map((c) => ({ c, p: { slot: c.slot, famille: c.famille, t: c.t, cat: null } })).sort((x, y) => x.c.q - y.c.q || x.c.t - y.c.t), v = voulues.find((x) => pret(x.p));
    if (v) l.push(g('commande', 'forge', { commande: v.c.id, client: v.c.client, plan: v.p }));
    if (!s.classe && vaincu(s, 1) && !tot) { const p = [plan('arme', z), plan('armure', z), plan('arme', z - 1), plan('armure', z - 1)].find(pret); if (p) l.push(g('eveil', 'forge', { plan: p, a: Math.floor(s.guigne), b: R.guigne.max })); } // la classe attend au bout de la malchance
    const hauts = s.classe ? D.ordre.map((slot) => ({ o: st.eq[slot], p: plan(slot, z) })).filter((x) => x.o && x.o.t === z && x.o.q < 4 && pret(x.p)).sort((x, y) => x.o.q - y.o.q) : [], oeuvre = hauts[0] && hauts[0].p;
    if (oeuvre && s.coups) l.push(g('destin', 'forge', { plan: oeuvre })); else if (oeuvre && s.ardents) l.push(s.ardents >= J.ardents.max(s) ? g('ardent', 'forge', { plan: oeuvre, n: s.ardents }) : g('oeuvre', 'forge', { plan: oeuvre }));
    if (a.postes && s.etablis.length > 1 && !s.etablis.some((b) => b.poste !== undefined)) { let k = 0; while (k < z && C.tenue(s, k)) k++; if (k < z) l.push(g('poste', 'atelier', { zone: k, i: s.etablis.length - 1 })); }
    if (s.dette.atelier && s.etablis.length) { const i = s.etablis.reduce((m, b, k) => (J.atelier.cout(s, k) < J.atelier.cout(s, m) ? k : m), 0); if (J.atelier.cout(s, i) < s.or * 0.5) l.push(g('ameliorer', 'atelier', { i })); if (a.chantiers) for (const b of D.ordreBatiments) if (J.bat(s, b) < D.batiments[b].max && J.batir.cout(s, b) <= s.or) { l.push(g('batir', 'chantiers', { k: b })); break; } }
    const pieces = D.ordre.map((slot) => st.eq[slot]), auBout = D.ordre.every((slot) => !vieux(slot, z)), use = auBout && pieces.every((o) => o.q >= 2) && somme(pieces.map((o) => o.plus)) >= 12; // le métal de la zone a donné presque tout ce qu'il pouvait
    const mur = J.lignee.ouverte(s) && z > (q.depart || 0) && !vaincu(s, z) && use && C.pretBoss(s, z) < 0.45; // le gardien est hors d'atteinte : tout rendre au feu fait repartir plus fort
    if (mur) l.push(g('renaitre', 'orvane'));
    if (!sac) l.push(g('trier', 'sac'));
    const aTrouver = (l) => l.find((p) => F.connu(s, p.slot, p.famille, p.t) && F.manque(s, p).length), devant = C.porteOuverte(s, z), faible = (slot) => { const o = st.eq[slot]; return o && o.t === z && o.q < (s.classe ? 2 : 1); }; // devant le gardien, une pièce ratée se refait
    const absent = aTrouver(PIECES.filter((slot) => (vieux(slot, z) && (D.ordre.includes(slot) || devant)) || (devant && faible(slot))).map((slot) => plan(slot, z)).concat(voulues.map((x) => x.p)));
    const bas = absent && F.manque(s, absent).some((m) => m.type !== 'minerai'); if (!bas && q.zone < z && !vaincu(s, z)) l.push(g('front', 'aventure', { zone: z })); // plus rien à chercher en bas
    const but = absent || aTrouver(portes.filter((x) => !x.peut && x.prix.t === 'piece').map(dePrix)); // d'abord ce qui manque à Ilan et à ses clients, puis à qui attend à la porte
    if (but) { const m = F.manque(s, but)[0]; if (m.type === 'minerai' && s.dette.atelier && J.mine.cout(s, m.i) < s.or * 0.5) l.push(g('mineur', 'mine', { t: m.i })); else l.push(g('manque', m.type !== 'minerai' ? 'aventure' : s.dette.atelier ? 'mine' : 'forge', { plan: but, manque: m })); }
    if (l.length) return tot ? l[0] : aTour(s, l); // les premières minutes gardent leur ordre

    const scelle = ['etabli', 'comptoir', 'atelier'].find((x) => !s.dette[x]); if (scelle) { const p = { slot: 'arme', famille: st.famille, t: 0, cat: null }, m = F.manque(s, p)[0]; return g('vendre', 'forge', { plan: p, or: Math.ceil(R.dette[scelle] - s.or), k: scelle, manque: m }); } // encore endetté : les dagues se vendent bien
    if (oeuvre) return g('oeuvre', 'forge', { plan: oeuvre });
    if (C.porteOuverte(s, z) && !vaincu(s, z)) return g('preparer', 'aventure', { zone: z, pret: C.pretBoss(s, z) });
    return g('tout-tourne', 'aventure', { zone: q.zone, etape: q.etape });
  };
})(typeof window !== 'undefined' ? window : globalThis);
