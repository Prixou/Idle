/* Moteur, combat : vagues de monstres, boss et duels. Avance par pas fixes et raconte ce qui se passe par événements.
   L'état du combat (s._c) n'est jamais sauvegardé : au chargement, on repart au début de l'étape. */
(function (root) {
  'use strict';
  const J = root.Jeu, D = J.D, R = J.R;
  const C = (J.combat = {});
  const PAS = 0.05;
  const ev = J.ev;
  const non = (raison, plus) => Object.assign({ ok: false, raison }, plus);

  // ------------------------------------------------------------------ mise en place
  function hero(s) {
    const st = J.stats(s);
    return { pv: st.pv, max: st.pv, cd: 0.35, elan: false, ferveur: 0, faim: 0, frappes: 0, rempart: st.run.rempart || 0, souffle: true, phenix: !!st.dons.phenix, bouclier: 0, englue: 0, ouverture: true, verrou: 0, foudre: 0 };
  }
  const amis = (s) => { const l = s.equipe.filter((id) => J.guilde.compagnon(s, id)), o = J.ombres && J.ombres.idGarde(s); if (o) l.push(o); return l.map((id, i) => ({ id, cd: 0.7 + 0.4 * i, elan: false, role: 3 + 2.5 * i })); }; // ses compagnons, puis l'ombre qui veille
  C.rappeler = (s) => { const c = s._c; if (c && c.mode !== 'duel' && c.phase !== 'fini') c.amis = amis(s); }; // l'équipe a changé en plein combat
  C.ami = (s, id) => { const st = J.stats(s), l = st.amis || (st.amis = {}); return l[id] || (l[id] = J.ombres && J.ombres.espece(id) ? J.ombres.bataille(s, id) : J.guilde.bataille(s, id)); }; // { atk, role, cadence, famille, k }, calculé une fois par état des statistiques
  C.atkAmi = (s, id) => C.ami(s, id).atk;

  function vague(s, c) { // compose la vague suivante
    const z = c.zone, e = c.etape, plan = D.vagues[Math.min(e, 9) - 1][c.vague], zone = J.zone(z), f = J.force(z, e), n = plan === 'E' ? 1 : plan, l = [];
    for (let i = 0; i < n; i++) {
      const second = e >= 4 && (i + c.vague + e) % 2 === 1, k = zone.mobs[second ? 1 : 0], m = D.monstres[k], el = plan === 'E';
      const pv = (f.pv / Math.pow(n, 0.85)) * m.pv * (el ? D.elite.pv : 1), atk = (f.atk / Math.pow(n, 0.8)) * m.atk * (el ? D.elite.atk : 1);
      l.push({ k, i, elite: el, pv, max: pv, atk, def: f.atk * 6 * m.def, periode: m.periode, cd: m.periode * (0.7 + 0.5 * i + 0.2 * J.h()), elan: false, saigne: 0, saigneT: 0, feu: 0, feuT: 0, sonne: 0 });
    }
    c.e = l; c.phase = 'marche'; c.t = 1.1; c.h.ouverture = true; c.h.rempart = J.stats(s).run.rempart || 0;
    ev(s, 'vague', { n: c.vague, ennemis: l.map((x) => ({ k: x.k, elite: x.elite })) });
  }
  C.chasse = (s) => { // (re)commence l'étape en cours
    const q = s.chasse; s._c = { mode: 'chasse', zone: q.zone, etape: q.etape, vague: 0, phase: 'marche', t: 0, horloge: 0, h: hero(s), amis: amis(s), e: [], boss: null, bilan: null };
    vague(s, s._c); return s._c;
  };
  C.etat = (s) => s._c || (s.chasse.ouverte ? C.chasse(s) : null);

  // ------------------------------------------------------------------ boss
  C.statsBoss = (s, z) => {
    const zone = J.zone(z), d = D.boss[zone.boss], f = J.force(z, 9); let pv = f.pv * R.boss.pv * d.pv, atk = f.atk * R.boss.atk * d.atk;
    if (d.oeuvre && z < D.zones.length && !s.oeuvre.niveau) { pv *= d.oeuvre[0]; atk *= d.oeuvre[1]; } // sans l'Œuvre d'Orvane, il est hors d'atteinte
    if (J.lire(s.chasse.boss, z) > 0) { pv *= 0.5; atk *= 0.85; } // revanche
    return { id: zone.boss, pv, atk, def: f.atk * 6 * d.def, periode: R.boss.periode, garde: R.boss.garde, coups: d.coups, faille: d.faille, carapace: d.carapace, englue: d.englue };
  };
  C.statsRival = (s, r) => {
    const d = R.duel, lourd = r.famille === 'masse';
    const coups = { lame: [{ nom: 'Fente', avertit: 1, temps: [0], mult: 1 }, { nom: 'Une-deux', avertit: 1, temps: [0, 0.5], mult: 0.6 }], masse: [{ nom: 'Coup de masse', avertit: 1.6, temps: [0], mult: 1.35, genre: 'lourd' }],
      jumelles: [{ nom: 'Rafale', avertit: 1, temps: [0, 0.4, 0.8], mult: 0.42 }], lance: [{ nom: 'Feinte', avertit: 1, temps: [0, 0.55], mult: 1, genres: ['feinte', 'normal'] }, { nom: 'Estoc', avertit: 0.9, temps: [0], mult: 1 }] }[r.famille];
    return { id: r.id, pv: r.score * d.pv, atk: r.score * d.atk * (lourd ? 1.05 : 1), def: r.score * d.def, periode: { lame: 1.2, masse: 2, jumelles: 0.7, lance: 1.5 }[r.famille], garde: d.garde, coups, faille: null };
  };
  function assaut(s, b, mode, infos) {
    const h = hero(s), cic = mode === 'boss' ? J.lire(s.chasse.cicatrices, infos.zone) : b.cicatrice || 0;
    const e = { k: b.id, i: 0, boss: true, pv: b.pv * (1 - cic), max: b.pv, atk: b.atk, def: b.def, periode: b.periode, cd: 1.6, elan: false, saigne: 0, saigneT: 0, feu: 0, feuT: 0, sonne: 0 };
    s._c = Object.assign({ mode, etape: 10, vague: 0, phase: 'entree', t: 2.4, horloge: 0, h, amis: mode === 'duel' ? [] : amis(s), e: [e],
      boss: { id: b.id, garde: b.garde, gardeMax: b.garde, ruptures: 0, rupture: 0, lames: null, charge: null, tCharge: R.boss.charge[0] * 0.75, coups: b.coups, faille: b.faille === 'change' ? J.parmi(D.ordreFamilles) : b.faille, change: b.faille === 'change', carapace: b.carapace, englue: b.englue, rage: 0, depart: b.pv * (1 - cic), releve: b.releve, colere: b.colere, soif: b.soif, vole: b.vole, presse: b.presse, enchaine: b.enchaine, dernier: b.dernier, temps: b.temps, nCharge: 0 }, // après cicatrice : la règle d'une légende, voir DATA.quetes.regles
      bilan: { inflige: 0, recu: 0, parfaits: 0, bons: 0, encaisses: 0, joue: 0, ruptures: 0, duree: 0 } }, infos);
    ev(s, mode === 'duel' ? 'duel:debut' : 'boss:debut', { id: b.id, cicatrice: cic, faille: s._c.boss.faille });
    return s._c;
  }
  C.porteOuverte = (s, z) => J.lire(s.chasse.sommet, z) >= 10 || J.lire(s.chasse.boss, z) > 0;
  C.defier = (s, z) => {
    if (!s.chasse.ouverte) return non('ferme'); if (!C.porteOuverte(s, z)) return non('porte'); if (C.serieux(s)) return non('combat');
    s.chasse.zone = z; assaut(s, C.statsBoss(s, z), 'boss', { zone: z }); return { ok: true };
  };
  C.defierRival = (s, r) => { if (C.serieux(s)) return non('combat'); assaut(s, C.statsRival(s, r), 'duel', { zone: s.chasse.zone, rival: r }); return { ok: true }; };
  /* une légende se bat comme un rival, seule contre Ilan, avec ses coups et sa règle à elle : src/engine/quetes.js */
  const legende = (s, id) => assaut(s, J.quetes.adversaire(s, id), 'duel', { zone: s.chasse.zone, decor: D.recrue[id].z, rival: J.quetes.duelliste(s, id) }); // decor : on se bat chez elle
  C.defierLegende = (s, id) => { if (C.serieux(s)) return non('combat'); legende(s, id); return { ok: true }; };
  C.pretLegende = (s, id) => { const q = J.quetes.fiche(s, id); return pret(s, `l${id}:${q ? q.z + ':' + (q.k + q.g).toFixed(3) : ''}`, (cop) => legende(cop, id)); };
  C.serieux = (s) => !!(s._c && s._c.mode !== 'chasse' && s._c.phase !== 'fini');
  C.abandonner = (s) => { if (C.serieux(s)) defaite(s, s._c, true); return { ok: true }; };

  /* « Prêt à X » : on joue vraiment le combat, deux fois, dans une copie et sans aucune parade du joueur.
     En dessous de 1 : la part de sa vie que le boss perdrait. À partir de 1 : le héros gagne seul, plus ce qu'il lui reste de vie. */
  function pret(s, cle, lancer) {
    const st = J.stats(s), eq = s.equipe.join(); if (!s._pret || s._pret.st !== st || s._pret.eq !== eq) s._pret = { st, eq, v: {} }; if (s._pret.v[cle] !== undefined) return s._pret.v[cle];
    const cop = copie(s), dir = C.direct; let v = 0; C.direct = false; cop.options.techniqueAuto = true;
    for (const g of [3, 8]) v += J.graine(g, () => { const c = lancer(cop); c.t = 0; for (let n = 0; n < 1800 && c.phase !== 'fini'; n++) { pas(cop, c, 0.1); if (c.issue) break; } const e = c.e[0]; return c.issue === 'victoire' ? 1 + (0.5 * c.h.pv) / c.h.max : J.borne(1 - Math.max(0, e.pv) / e.max, 0, 0.99); }) / 2;
    C.direct = dir; return (s._pret.v[cle] = v);
  }
  const copie = (s) => { const cop = JSON.parse(JSON.stringify(s, (k, v) => (k[0] === '_' || k === 'guilde' ? undefined : v))); cop.guilde = s.guilde; cop._muet = true; return cop; }; // la guilde (des centaines de pièces) est partagée, pas recopiée : un combat pour de faux n'y écrit rien
  C.pretBoss = (s, z) => pret(s, `b${z}:${J.lire(s.chasse.boss, z) > 0}:${J.lire(s.chasse.cicatrices, z).toFixed(3)}:${s.oeuvre.niveau}`, (cop) => { cop.chasse = JSON.parse(JSON.stringify(s.chasse)); return assaut(cop, C.statsBoss(s, z), 'boss', { zone: z }); });
  C.pretRival = (s, r) => pret(s, 'r' + r.id, (cop) => assaut(cop, C.statsRival(cop, r), 'duel', { zone: s.chasse.zone, rival: r }));

  // ------------------------------------------------------------------ dégâts
  const vivants = (c) => c.e.filter((x) => x.pv > 0);
  function blesse(s, c, e, brut, opt) { // brut : avant armure
    if (!e || e.pv <= 0) return 0; opt = opt || {};
    const st = J.stats(s), b = c.boss; let d = brut * (opt.perce ? 1 : st.atk / (st.atk + e.def));
    if (b) { d *= 1 + (st.run.geant || 0) / 100; if (b.faille === st.famille && !opt.ami) d *= R.boss.faille[0]; if (b.rupture > 0) d *= R.boss.ruptureMult; if (b.carapace) d *= b.rupture > 0 ? b.carapace[1] : b.carapace[0]; }
    if (st.dons.bourreau && !opt.ami && e.pv < 0.2 * e.max) d *= 2;
    d = Math.max(1, d); const reel = Math.min(e.pv, d); e.pv -= d; if (c.bilan) c.bilan.inflige += reel;
    if (st.run.vampire && !opt.ami) soigne(s, c, (d * st.run.vampire) / 100, true);
    if (b && b.releve && e.pv <= 0) { e.pv = b.releve * e.max; b.releve = 0; b.charge = null; b.tCharge = 1.2; ev(s, 'legende:releve', { id: b.id }); }
    ev(s, 'touche', { qui: opt.ami || 'heros', cible: e.i, degats: d, crit: !!opt.crit, genre: opt.genre || 'coup', mort: e.pv <= 0 });
    if (e.pv <= 0) meurt(s, c, e); return d;
  }
  function soigne(s, c, n, muet) { const h = c.h, av = h.pv; h.pv = Math.min(h.max, h.pv + n); if (!muet && h.pv > av) ev(s, 'soin', { n: h.pv - av }); }
  function use(s, c, n) { // use la garde
    const b = c.boss; if (!b || b.rupture > 0 || c.phase !== 'combat') return; const st = J.stats(s);
    b.garde -= n * (1 + (st.run.brise || 0) / 100) * (b.faille && b.faille === st.famille ? R.boss.faille[1] : 1);
    if (b.garde <= 0) {
      b.garde = 0; b.rupture = R.boss.rupture; b.ruptures++; b.charge = null; if (c.bilan) c.bilan.ruptures++; c.h.englue = 0; c.h.ouverture = true;
      b.lames = Array.from({ length: R.boss.nbCoups }, (_, i) => ({ a: c.horloge + 0.95 + i * 0.8, note: null, x: 0.2 + 0.6 * J.h(), y: 0.25 + 0.5 * J.h() }));
      ev(s, 'rupture', { coups: b.lames, duree: b.rupture });
    } else ev(s, 'garde', { v: b.garde, max: b.gardeMax });
  }
  function attaque(s, c) { // un coup du héros
    const h = c.h, st = J.stats(s), f = D.familles[st.famille]; let l = vivants(c); if (!l.length) return; if (st.sig && s._sig >= st.sig.tous) { s._sig = 0; signature(s, c, st.sig); l = vivants(c); if (!l.length) return; } const e = l[0]; h.frappes++;
    let brut = st.atk * f.mult * (0.92 + 0.16 * J.h()) * (st.armee ? 1 : 0.8); const crit = J.h() < st.crit; if (crit) brut *= st.critMult;
    if (f.ouverture && h.ouverture) brut *= f.ouverture; h.ouverture = false;
    if (st.run.fureur && h.pv < 0.4 * h.max) brut *= 1 + st.run.fureur / 100; if (st.dons.faim) brut *= 1 + 0.02 * h.faim; if (h.englue) brut *= 1 - h.englue;
    const d = blesse(s, c, e, brut, { crit });
    if (f.zone) for (const x of l.slice(1)) blesse(s, c, x, brut * f.zone, { genre: 'zone' });
    if (e.pv > 0) {
      if (st.run.saignee) { e.saigne += (d * st.run.saignee) / 100 / 3; e.saigneT = 3; } if (f.saigne) { e.saigne = Math.min(e.saigne + f.saigne * st.atk, 20 * f.saigne * st.atk + e.saigne * 0.5); e.saigneT = 3; }
      if (st.run.brasier && J.h() < st.run.brasier / 100) { e.feu = Math.max(e.feu, 0.4 * st.atk); e.feuT = 3; ev(s, 'embrase', { cible: e.i }); }
    }
    if (st.run.foudre && ++h.foudre >= st.run.foudre) { h.foudre = 0; ev(s, 'foudre', {}); for (const x of vivants(c)) blesse(s, c, x, 1.5 * st.atk, { genre: 'foudre' }); }
    if (st.dons.aube && h.frappes % 5 === 0) { ev(s, 'aube', {}); for (const x of vivants(c)) blesse(s, c, x, 2.4 * st.atk, { genre: 'aube' }); }
    if (st.dons.orage && crit) { ev(s, 'foudre', { cible: e.i }); blesse(s, c, e, 1.6 * st.atk, { genre: 'foudre' }); use(s, c, 4); }
    use(s, c, f.garde); if (st.sig) s._sig = (s._sig || 0) + 1;
  }
  /* la frappe signature d'une arme emblématique : elle part toute seule, tous les n coups ; éveillée jusqu'au bout, elle frappe deux fois */
  function signature(s, c, g) {
    const st = J.stats(s), h = c.h; let l = vivants(c); if (!l.length) return; ev(s, 'signature', { id: g.id, nom: g.nom, effet: g.effet, cible: l[0].i, double: g.double });
    for (let k = 0; k < (g.double ? 2 : 1); k++) {
      l = vivants(c); if (!l.length) break; const crit = J.h() < st.crit, brut = st.atk * g.mult * (k ? 0.6 : 1) * (crit ? st.critMult : 1), o = { crit, genre: 'signature', effet: g.effet }; blesse(s, c, l[0], brut, o); if (g.zone) for (const x of l.slice(1)) blesse(s, c, x, brut * g.zone, o);
    }
    for (const x of vivants(c)) { if (g.sonne && !c.boss) x.sonne = Math.max(x.sonne, g.sonne); if (g.saigne) { x.saigne += 0.5 * st.atk; x.saigneT = 3; } if (g.feu) { x.feu = Math.max(x.feu, 0.5 * st.atk); x.feuT = 4; } }
    if (g.soin) soigne(s, c, (h.max * g.soin) / 100); if (g.use) use(s, c, g.use);
  }
  function technique(s, c, force) {
    const st = J.stats(s), f = D.familles[st.famille], t = f.technique; c.h.ferveur = 0; const mult = D.techniqueMult[st.qArme] * t.mult * force * (1 + (st.run.esprit || 0) / 100);
    ev(s, 'technique', { famille: st.famille, force });
    const salve = (k) => { for (let i = 0; i < t.coups; i++) { const l = vivants(c); if (!l.length) return; const crit = J.h() < st.crit; const brut = (st.atk * mult * k * (crit ? st.critMult : 1)) / t.coups; blesse(s, c, l[0], brut, { crit, genre: 'technique', perce: t.perce }); if (t.zone) for (const x of l.slice(1)) blesse(s, c, x, brut * t.zone, { genre: 'technique', perce: t.perce }); } };
    salve(1); if (st.dons.echo) salve(0.5); if (t.sonne && !c.boss) for (const x of vivants(c)) x.sonne = Math.max(x.sonne, t.sonne); use(s, c, t.garde);
  }
  /* Toucher un monstre pendant la chasse : une étincelle de la forge, petite mais bien à toi. Au plus sept par seconde. */
  C.etincelle = (s, cible) => {
    const c = s._c, b = c && c.boss; if (!c || c.phase !== 'combat' || (b && (b.charge || b.rupture > 0))) return non('phase'); const l = vivants(c); if (!l.length) return non('rien'); if ((c.h.etincelle || 0) > c.horloge) return non('trop tot');
    c.h.etincelle = c.horloge + 0.14; const st = J.stats(s), e = l.find((x) => x.i === cible) || l[0]; c.h.ferveur = Math.min(R.ferveur.max, c.h.ferveur + (b ? 1 : R.etincelle.ferveur)); s.compteurs.etincelles = (s.compteurs.etincelles || 0) + 1;
    const d = blesse(s, c, e, st.atk * (b ? R.etincelle.boss : R.etincelle.atk), { genre: 'etincelle' }); if (b && e.pv <= 0) victoire(s, c); return { ok: true, cible: e.i, degats: d };
  };
  C.instant = (s) => (s._c ? s._c.horloge + (s._reste || 0) : 0); // l'heure exacte du combat, entre deux pas de calcul
  C.technique = (s) => { const c = s._c; if (!c || c.phase !== 'combat' || J.stats(s).qArme < 2 || c.h.ferveur < R.ferveur.max) return non('ferveur'); technique(s, c, 1); return { ok: true }; };

  function encaisse(s, c, e, brut, mult, genre) { // le héros prend un coup ; mult : ce qui reste après une parade
    const h = c.h, st = J.stats(s); if (h.rempart > 0 && mult > 0) { h.rempart--; ev(s, 'bloque', { de: e.i }); return; }
    let d = ((brut * e.atk) / (e.atk + st.def)) * mult * (0.9 + 0.2 * J.h()); if (h.bouclier > 0) d *= 0.5; if (d <= 0) return;
    h.pv -= d; if (c.bilan) c.bilan.recu += d; ev(s, 'blesse', { de: e.i, degats: d, genre: genre || 'coup' });
    if (st.run.epines && e.pv > 0) blesse(s, c, e, (d * st.run.epines) / 100, { genre: 'epines', perce: true });
    if (st.run.souffle && h.souffle && h.pv > 0 && h.pv < 0.3 * h.max) { h.souffle = false; soigne(s, c, (h.max * st.run.souffle) / 100); }
    if (h.pv <= 0) { if (h.phenix) { h.phenix = false; h.pv = 0.4 * h.max; ev(s, 'phenix', {}); } else { h.pv = 0; } }
  }

  // ------------------------------------------------------------------ victoires, défaites
  function meurt(s, c, e) {
    const st = J.stats(s); s.compteurs.tues++; c.h.faim = Math.min(20, c.h.faim + 1);
    if (st.run.brasier && e.feuT > 0) { const n = vivants(c)[0]; if (n) { n.feu = Math.max(n.feu, e.feu); n.feuT = 3; } }
    if (c.boss) return; butin(s, c, e); if (J.ombres) J.ombres.tombe(s, e.k, e.elite);
  }
  C.orParTete = (s, z, e) => { const o = R.butin.or; return o[0] * Math.pow(o[1], z) * Math.pow(o[2], e - 1) * J.multVente(s); };
  const banniere = (s, z) => (J.missions && J.missions.banniere ? J.missions.banniere(s, z) : 1); // là où la guilde a gagné un siège, on rapporte un peu plus
  function butin(s, c, e) {
    const st = J.stats(s), z = c.zone, d = { cible: e.i, or: 0, composants: 0 }; d.or = C.orParTete(s, z, c.etape) * (e.elite ? 4 : 1); J.gagne(s, d.or, 'orChasse');
    const p = R.butin.composant * (1 + (st.run.glane || 0) / 100 + J.faveur(s, 'composants')) * (1 + R.avantPoste.bonus * (C.tenue(s, z) ? 1 : 0)) * (e.elite ? 3.5 : 1) * banniere(s, z); d.composants = Math.floor(p) + (J.h() < p % 1 ? 1 : 0); if (d.composants) J.ajoute(s.composants, z, d.composants);
    const manque = C.recettes(s, z); if (manque.length) { s.chasse.recettes++; if (J.h() < R.butin.recette || s.chasse.recettes >= R.butin.pitie) { s.chasse.recettes = 0; const r = J.parmi(manque); C.apprendre(s, r); } }
    if (e.elite && J.h() < R.gemmes.elite) d.gemmes = J.gemmes.trouver(s, z, 1);
    ev(s, 'butin', d);
  }
  C.recettes = (s, z) => { // ce que les monstres d'une zone peuvent encore enseigner
    const l = []; for (const k of ['armure', 'casque', 'anneau']) if (!s.plans[k + z]) l.push({ plan: k + z, slot: k, t: z }); if (z === 1 && !s.familles.jumelles) l.push({ famille: 'jumelles' }); if (z === 2 && !s.familles.lance) l.push({ famille: 'lance' }); return l;
  };
  C.apprendre = (s, r) => { if (r.famille) { if (s.familles[r.famille]) return; s.familles[r.famille] = 1; } else { if (s.plans[r.plan]) return; s.plans[r.plan] = 1; } ev(s, 'recette', r); };
  C.tenue = (s, z) => J.lire(s.avantPostes, z) >= C.besoinPoste(z);
  C.besoinPoste = (z) => R.avantPoste.pieces[0] * Math.pow(R.avantPoste.pieces[1], z);

  function victoire(s, c) {
    if (c.mode === 'duel') { c.phase = 'fini'; c.issue = 'victoire'; c.t = 1.6; let gains = null; if (!c.rival.legende) J.duels.gagne(s, c.rival); else if (!s._muet) gains = J.quetes.gagne(s, c.rival.id); ev(s, 'duel:fin', { gagne: true, rival: c.rival, bilan: c.bilan, gains }); return; }
    const q = s.chasse, z = c.zone, prem = !J.lire(q.boss, z); J.ajoute(q.boss, z, 1); while (q.cicatrices.length <= z) q.cicatrices.push(0); q.cicatrices[z] = 0;
    const g = { or: prem ? Math.max(R.boss.prime[0] * Math.pow(R.boss.prime[1], z), J.atelier.revenu(s) * R.boss.prime[2]) : C.orParTete(s, z, 9) * 12, noyaux: R.butin.noyaux + (prem ? 1 : 0), composants: R.butin.composantsBoss * (prem ? 2 : 1) }, b = banniere(s, z); if (b > 1) { g.noyaux = Math.floor(g.noyaux * b + J.h()); g.composants = Math.round(g.composants * b); }
    J.gagne(s, g.or, 'orChasse'); J.ajoute(s.noyaux, z, g.noyaux); J.ajoute(s.composants, z, g.composants); C.apprendre(s, { plan: 'arme' + (z + 1), slot: 'arme', t: z + 1 }); if (z === 0) C.apprendre(s, { famille: 'masse' });
    g.gemmes = J.gemmes.trouver(s, z, R.gemmes.boss[prem ? 1 : 0] + (J.stats(s).run.gemmes || 0));
    if (prem) { const e = D.ordreEnsembles.find((k) => D.ensembles[k].zone === z), nouveau = e && !s.guilde.faits['ens-' + e]; if (nouveau) { if (!s._muet) s.guilde.faits['ens-' + e] = 1; g.ensemble = e; } if (s.vie < 2) g.pieces = D.petites.filter((k) => D.emplacements[k].des === z + 1); } // ce que cette victoire apprend à forger
    for (const o of J.portes(s)) if (o.q >= 3 && prem) { o.chronique = o.chronique || []; if (o.chronique.length < 6) o.chronique.push({ c: 'boss', z, jour: J.jour(s), vie: s.vie }); }
    if (prem) { q.zoneMax = Math.max(q.zoneMax, z + 1); while (q.sommet.length <= z + 1) q.sommet.push(1); s.renom += 5 * (z + 1); J.touche(s); J.appel.exploit(s, 'boss', z + 1); /* le métal suivant se réveille au dos des compagnons */ }
    if (!c.bilan.encaisses && c.bilan.parfaits + c.bilan.bons > 0) s.compteurs.exploits = (s.compteurs.exploits || 0) + 1; if (!s._muet) for (const a of c.amis) if (!J.ombres.espece(a.id)) s.guilde.faits[`boss-${Math.min(6, z)}-${a.id}`] = 1;
    c.phase = 'fini'; c.issue = 'victoire'; c.t = 2.6; c.premiere = prem; q.bloque = null; ev(s, 'boss:fin', { gagne: true, id: c.boss.id, zone: z, premiere: prem, gains: g, bilan: c.bilan }); J.ombres.tombe(s, c.boss.id);
  }
  function defaite(s, c, fuite) {
    if (c.mode === 'chasse') {
      const q = s.chasse; q.bloque = { zone: c.zone, etape: c.etape, puissance: J.puissance(s), t: 90 }; if (q.etape > 1) q.etape--; c.phase = 'repli'; c.t = 1.8; ev(s, 'repli', { etape: q.etape }); return;
    }
    c.phase = 'fini'; c.issue = 'defaite'; c.t = 2; if (!fuite) s.compteurs.defaites++;
    let cic = 0; if (c.mode === 'boss') { const q = s.chasse, z = c.zone; while (q.cicatrices.length <= z) q.cicatrices.push(0); q.cicatrices[z] = Math.min(R.boss.cicatrice[1], q.cicatrices[z] + (R.boss.cicatrice[0] * c.bilan.inflige) / c.e[0].max); cic = q.cicatrices[z]; if (!fuite) J.forge.guigne(s, R.guigne.defaite); } else if (c.rival && c.rival.legende && !s._muet) cic = J.quetes.perdu(s, c.rival.id, c.bilan.inflige / c.e[0].max);
    ev(s, c.mode === 'duel' ? 'duel:fin' : 'boss:fin', { gagne: false, fuite: !!fuite, id: c.boss.id, zone: c.zone, rival: c.rival, reste: c.e[0].pv / c.e[0].max, cicatrice: cic, bilan: c.bilan });
  }

  // ------------------------------------------------------------------ gestes du joueur pendant un boss
  C.parer = (s, decalage) => { // decalage : secondes écoulées depuis le dernier pas de calcul
    const c = s._c; if (!c || !c.boss || c.phase !== 'combat') return non('phase'); const b = c.boss, t = c.horloge + (decalage || 0); c.bilan.joue++;
    if (b.rupture > 0) { // coups portés dans la faille
      const f = b.lames.find((x) => x.note === null && t > x.a - 0.32 && t < x.a + 0.2); if (!f) return { ok: false, raison: 'trop tot' };
      const e = Math.abs(t - f.a) * 1000, a = C.assiste ? 1.6 : 1; f.note = e <= R.boss.felure.parfait * a ? 2 : e <= R.boss.felure.bien * a ? 1 : 0; f.fait = true;
      const st = J.stats(s); if (f.note) blesse(s, c, c.e[0], st.atk * R.boss.coups[f.note], { genre: 'faille', crit: f.note === 2 }); ev(s, 'faille', { note: f.note, i: b.lames.indexOf(f) }); if (c.e[0].pv <= 0) victoire(s, c); return { ok: true, note: f.note };
    }
    if (!b.charge || c.h.verrou > 0) return non('verrou'); const a = C.assiste ? 1.6 : 1, P = R.boss.parade;
    const x = b.charge.temps.find((k) => k.note === null && t > k.a - 0.6); if (!x) return non('trop tot');
    const e = (t - x.a) * 1000, abs = Math.abs(e); if (x.genre === 'feinte') { x.note = -1; c.h.verrou = 0.5; ev(s, 'parade', { note: -1, i: b.charge.temps.indexOf(x) }); return { ok: true, note: -1 }; }
    x.note = abs <= P.parfait * a ? 2 : abs <= P.bien * a ? 1 : 0; pare(s, c, x, x.note, false); return { ok: true, note: x.note };
  };
  function pare(s, c, x, note, auto) {
    const h = c.h, b = c.boss, st = J.stats(s), brut = c.e[0].atk * R.boss.charge[1] * R.boss.periode * b.charge.mult * (1 + b.rage); x.fait = true;
    ev(s, 'parade', { note, auto, i: b.charge.temps.indexOf(x) });
    if (note === 2) { h.ferveur = Math.min(R.ferveur.max, h.ferveur + R.ferveur.parfait); c.bilan.parfaits++; s.compteurs.paradesParfaites++; s.compteurs.parades++; if (st.famille === 'lame') blesse(s, c, c.e[0], 2 * st.atk, { genre: 'riposte' }); if (st.dons.miroir) blesse(s, c, c.e[0], 3 * st.atk, { genre: 'riposte' }); }
    else if (note === 1) { h.ferveur = Math.min(R.ferveur.max, h.ferveur + R.ferveur.bien); c.bilan.bons++; if (!auto) s.compteurs.parades++; encaisse(s, c, c.e[0], brut, 0.5, 'charge'); }
    else { c.bilan.encaisses++; encaisse(s, c, c.e[0], brut, 1, 'charge'); if (b.englue && !h.englue) { h.englue = b.englue; ev(s, 'englue', {}); } if (b.vole) h.ferveur = 0; if (b.soif && c.e[0].pv > 0) { c.e[0].pv = Math.min(b.depart, c.e[0].pv + b.soif * c.e[0].max); ev(s, 'legende:soif', { id: b.id }); } }
    if (note > 0) use(s, c, R.boss.gardeParade[note] * (auto ? 0.6 : 1)); if (c.e[0].pv <= 0) victoire(s, c);
  }

  // ------------------------------------------------------------------ un pas de calcul
  function pas(s, c, dt) {
    c.horloge += dt; const st = J.stats(s), h = c.h; if (h.max !== st.pv) { h.pv = Math.max(1, h.pv * (st.pv / h.max)); h.max = st.pv; }
    if (c.phase === 'marche') { c.t -= dt; soigne(s, c, 0.02 * h.max * dt, true); if (c.t <= 0) c.phase = 'combat'; return; }
    if (c.phase === 'entree') { c.t -= dt; if (c.t <= 0) { c.phase = 'combat'; ev(s, 'boss:combat', {}); } return; }
    if (c.phase === 'repli') { c.t -= dt; if (c.t <= 0) C.chasse(s); return; }
    if (c.phase === 'fini') { c.t -= dt; if (c.t <= 0) suite(s, c); return; }
    if (c.phase === 'butin') { c.t -= dt; if (c.t <= 0) prochaine(s, c); return; }
    const b = c.boss; if (c.bilan) c.bilan.duree += dt; if (h.bouclier > 0) h.bouclier -= dt; if (h.verrou > 0) h.verrou -= dt;
    // ferveur et technique
    if (st.qArme >= 2) { h.ferveur = Math.min(R.ferveur.max, h.ferveur + R.ferveur.seconde * (1 + (st.run.ferveur || 0) / 100) * dt); if (h.ferveur >= R.ferveur.max && s.options.techniqueAuto && (!b || !C.direct || b.rupture > 0)) technique(s, c, C.direct && !b ? 1 : R.ferveur.auto); }
    // héros
    h.cd -= dt; if (!h.elan && h.cd <= Math.min(0.24, st.periode * 0.45) && vivants(c).length) { h.elan = true; ev(s, 'elan', { qui: 'heros', dans: h.cd, famille: st.famille }); } if (h.cd <= 0) { h.cd += st.periode; h.elan = false; attaque(s, c); }
    // compagnons
    for (const a of c.amis) {
      const l = vivants(c); if (!l.length) break; const cl = C.ami(s, a.id), f = D.familles[cl.famille], atk = cl.atk; a.cd -= dt; a.role -= dt;
      if (!a.elan && a.cd <= 0.24) { a.elan = true; ev(s, 'elan', { qui: a.id, dans: a.cd, famille: cl.famille }); } if (a.cd <= 0) { a.cd += f.periode * 1.25; a.elan = false; blesse(s, c, l[0], atk * f.mult, { ami: a.id }); use(s, c, f.garde * 0.3); }
      if (a.role <= 0 && vivants(c).length) { a.role = cl.cadence; role(s, c, a, cl, atk); }
    }
    // ennemis
    const lent = 1 + (st.run.torpeur || 0) / 100;
    for (const e of vivants(c)) {
      if (e.saigneT > 0) { e.saigneT -= dt; e.sommeS = (e.sommeS || 0) + e.saigne * dt; if (e.saigneT <= 0) e.saigne = 0; } if (e.feuT > 0) { e.feuT -= dt; e.sommeF = (e.sommeF || 0) + e.feu * dt; if (e.feuT <= 0) e.feu = 0; }
      e.tic = (e.tic || 0) + dt; if (e.tic >= 0.5) { e.tic = 0; if (e.sommeS) { blesse(s, c, e, e.sommeS, { genre: 'sang', perce: true, ami: 'sang' }); e.sommeS = 0; } if (e.sommeF && e.pv > 0) { blesse(s, c, e, e.sommeF, { genre: 'feu', perce: true, ami: 'feu' }); e.sommeF = 0; } if (e.pv <= 0) continue; }
      if (e.sonne > 0) { e.sonne -= dt; continue; } if (b && (b.rupture > 0 || b.charge)) continue;
      e.cd -= dt / lent; if (!e.elan && e.cd <= Math.min(0.3, e.periode * 0.4)) { e.elan = true; ev(s, 'elan', { qui: e.i, dans: e.cd * lent }); } if (e.cd <= 0) { e.cd += e.periode; e.elan = false; encaisse(s, c, e, e.atk * e.periode * (1 + (b ? b.rage : 0)), 1); }
    }
    if (b) gestionBoss(s, c, b, dt, st);
    if (c.phase !== 'combat') return;
    if (h.pv <= 0) return defaite(s, c);
    if (!vivants(c).length) { if (b) return victoire(s, c); c.phase = 'butin'; c.t = 0.45; }
  }
  function role(s, c, a, cl, atk) {
    const l = vivants(c), k = cl.k; ev(s, 'role', { qui: a.id, role: cl.role });
    if (cl.role === 'bouclier') c.h.bouclier = 3 * k; else if (cl.role === 'soin') soigne(s, c, 0.1 * k * c.h.max);
    else if (cl.role === 'seisme') { for (const e of l) { blesse(s, c, e, 1.6 * atk * k, { ami: a.id, genre: 'role' }); if (!c.boss) e.sonne = Math.max(e.sonne, 1); } use(s, c, 10); }
    else if (cl.role === 'embuscade') blesse(s, c, l.reduce((x, y) => (y.pv < x.pv ? y : x)), 4 * atk * k, { ami: a.id, genre: 'role', crit: true });
    else if (cl.role === 'mecenat') { blesse(s, c, l[0], 2.2 * atk * k, { ami: a.id, genre: 'role' }); J.gagne(s, 0.6 * k * C.orParTete(s, c.zone, c.etape), 'orChasse'); }
    else if (cl.role === 'rune') for (const e of l) blesse(s, c, e, 2.4 * atk * k, { ami: a.id, genre: 'role' });
  }
  function gestionBoss(s, c, b, dt, st) {
    const calme = b.colere || R.boss.rage[0]; b.rage = c.bilan.duree > calme ? R.boss.rage[1] * (1 + Math.floor((c.bilan.duree - calme) / R.boss.rage[2])) : 0; if (b.dernier && c.e[0].pv < c.e[0].max / 3) b.rage += b.dernier;
    if (b.rupture > 0) {
      b.rupture -= dt; for (const f of b.lames) if (f.note === null && c.horloge > f.a + 0.2) { f.note = 0; ev(s, 'faille', { note: 0, i: b.lames.indexOf(f), passe: true }); }
      if (b.rupture <= 0) { b.gardeMax *= 1 + R.boss.gardePlus; b.garde = b.gardeMax; b.lames = null; b.tCharge = R.boss.charge[0] * 0.6; if (b.change) b.faille = J.parmi(D.ordreFamilles.filter((x) => x !== b.faille)); ev(s, 'rupture:fin', { faille: b.faille }); } return;
    }
    if (!b.charge) {
      b.tCharge -= dt; if (b.tCharge <= 0) { const p = J.parmi(b.coups); const h = b.temps ? b.temps[0] + (b.temps[1] - b.temps[0]) * J.h() : 1; b.nCharge++; b.charge = { nom: p.nom, mult: p.mult, depuis: c.horloge, temps: p.temps.map((t, i) => ({ a: c.horloge + p.avertit + t * h, genre: (p.genres && p.genres[i]) || p.genre || 'normal', note: null, fait: false })) }; ev(s, 'charge', { nom: p.nom, temps: b.charge.temps, depuis: c.horloge }); } return;
    }
    const tard = 0.16 * (C.assiste ? 1.4 : 1); // une parade un peu en retard compte encore
    for (const x of b.charge.temps) {
      if (x.fait || c.horloge < x.a + (C.direct ? tard : 0)) continue;
      if (x.genre === 'feinte') { x.fait = true; if (x.note === null) x.note = 3; continue; }
      if (x.note === null) { x.note = J.h() < st.paradeAuto ? 1 : 0; pare(s, c, x, x.note, true); if (c.phase !== 'combat' || !b.charge) return; }
    }
    if (b.charge.temps.every((x) => x.fait)) { b.charge = null; b.tCharge = R.boss.charge[0] * (b.presse ? Math.max(0.35, Math.pow(b.presse, b.nCharge)) : 1); if (b.enchaine && b.nCharge % 2) b.tCharge = 0.7; c.e[0].cd = Math.max(c.e[0].cd, 0.8); }
  }
  function prochaine(s, c) { // vague ou étape suivante
    const q = s.chasse; c.vague++; if (c.vague < R.ennemis.vagues) { soigne(s, c, R.soin.vague * c.h.max); return vague(s, c); }
    soigne(s, c, R.soin.etape * c.h.max); c.h.souffle = true; c.h.phenix = !!J.stats(s).dons.phenix; c.vague = 0; const z = c.zone, bl = q.bloque; let e = c.etape;
    ev(s, 'etape', { zone: z, etape: e }); if (e >= J.lire(q.sommet, z)) { while (q.sommet.length <= z) q.sommet.push(1); q.sommet[z] = Math.min(10, e + 1); if (e === 9) ev(s, 'porte', { zone: z }); }
    const interdit = bl && bl.zone === z && e + 1 >= bl.etape && bl.t > 0 && J.puissance(s) < 1.05 * bl.puissance;
    if (!q.fixe && !interdit && e < 9) { e++; if (bl && bl.zone === z && e >= bl.etape) q.bloque = null; } if (q.zone !== z) { return C.chasse(s); } q.etape = c.etape = e; c.amis = amis(s); vague(s, c);
  }
  function suite(s, c) { // après un boss ou un duel
    const q = s.chasse; if (c.mode === 'boss' && c.issue === 'victoire' && c.premiere) { q.zone = c.zone + 1; q.etape = 1; q.fixe = false; } else if (c.mode === 'boss') { q.zone = c.zone; q.etape = Math.min(9, Math.max(1, Math.min(9, J.lire(q.sommet, c.zone)))); } C.chasse(s);
  }
  C.fixer = (s, oui) => { s.chasse.fixe = !!oui; if (!oui) s.chasse.bloque = null; return { ok: true }; }; // rester à cette étape, ou avancer
  C.techniqueAuto = (s, oui) => { s.options.techniqueAuto = !!oui; return { ok: true }; };
  C.aller = (s, z, e, fixe) => { // choisir où chasser
    const q = s.chasse; if (z > q.zoneMax || C.serieux(s)) return non('zone'); q.zone = z; q.etape = J.borne(e || Math.min(9, J.lire(q.sommet, z) || 1), 1, Math.min(9, J.lire(q.sommet, z) || 1)); q.fixe = !!fixe; q.bloque = null; if (q.ouverte) C.chasse(s); return { ok: true };
  };

  C.avancer = (s, dt) => { // dt libre, découpé en pas fixes
    if (!C.etat(s)) return; const q = s.chasse; if (q.bloque && q.bloque.t > 0) q.bloque.t -= dt; s._reste = (s._reste || 0) + dt; let n = 0; const p = C.pas || PAS; while (s._reste >= p && n++ < 2000) { s._reste -= p; pas(s, s._c, p); }
  };
  C.PAS = PAS;
  /* Rendement de la chasse : on joue vraiment 80 s de combat dans une copie, puis on extrapole. */
  C.mesurer = (s, duree) => {
    const T = duree || 80, cop = copie(s), av = { t: cop.compteurs.tues, or: cop.or, c: J.lire(cop.composants, cop.chasse.zone) }; cop.chasse.fixe = true; cop.chasse.recettes = -1e9; const dir = C.direct, pp = C.pas; C.direct = false; C.pas = 0.1; const z = cop.chasse.zone;
    C.chasse(cop); for (let t = 0; t < T; t += 1) C.avancer(cop, 1); C.direct = dir; C.pas = pp; return { zone: z, tues: (cop.compteurs.tues - av.t) / T, or: (cop.or - av.or) / T, composants: (J.lire(cop.composants, z) - av.c) / T, etape: cop.chasse.etape };
  };
})(typeof window !== 'undefined' ? window : globalThis);
