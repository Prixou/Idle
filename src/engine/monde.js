/* Moteur, monde : mine, apprentis, commandes, clients, expéditions, chantiers, duels, avant-postes, renaissance. */
(function (root) {
  'use strict';
  const J = root.Jeu, D = J.D, R = J.R, F = J.forge, C = J.combat, ev = J.ev;
  const non = (raison, plus) => Object.assign({ ok: false, raison }, plus);
  const qMoy = (s, t) => { const k = J.borne(0.75 * F.talentMult(s, t), 0.4, 1); return 1 * (1 - 0.55 * k) + 1.4 * 0.45 * k + 2 * 0.1 * k * (s.classe ? 1 : 0); }; // qualité moyenne d'un apprenti

  // ------------------------------------------------------------------ mine
  const M = (J.mine = {
    ouverte: (s) => s.dette.atelier,
    cout: (s, t) => Math.round(R.mineurs.cout[0] * Math.pow(R.mineurs.cout[1], t) * Math.pow(R.mineurs.cout[2], J.lire(s.mineurs, t))),
    mult: (s) => Math.pow(1.15, J.bat(s, 'galerie')) * Math.pow(1.25, J.arb(s, 'veine')) * (J.bonus && J.bonus(s, 'mine') || 1),
    debit: (s, t) => J.lire(s.mineurs, t) * R.mineurs.debit * M.mult(s),
    embaucher: (s, t, n) => {
      if (!M.ouverte(s)) return non('ferme'); if (t > s.chasse.zoneMax) return non('zone'); let k = 0, or = 0;
      for (let i = 0; i < (n || 1); i++) { const c = M.cout(s, t); if (s.or < c) break; s.or -= c; or += c; J.ajoute(s.mineurs, t, 1); k++; }
      if (k) ev(s, 'mineur', { t, n: k }); return k ? { ok: true, n: k, or } : non('or', { manque: M.cout(s, t) - s.or });
    },
    piocher: (s, t, filon) => { if (t > s.chasse.zoneMax) return non('zone'); const g = (filon ? R.pioche.filon : 1) * (R.pioche.gain * (1 + 0.5 * t) + M.debit(s, t) * 0.25); J.ajoute(s.minerai, t, g); s.compteurs.pioche++; ev(s, 'pioche', { t, n: g, filon: !!filon }); return { ok: true, n: g }; },
  });

  // ------------------------------------------------------------------ atelier des apprentis
  const A = (J.atelier = {
    ouvert: (s) => s.dette.atelier,
    max: (s) => (s.dette.atelier ? 1 + Math.min(3, s.chasse.zoneMax) : 0) + J.arb(s, 'etabli'),
    coutEtabli: (s) => R.etablis.cout[0] * Math.pow(R.etablis.cout[1], s.etablis.length),
    cout: (s, i) => Math.round(R.etablis.cout[0] * Math.pow(R.etablis.cout[1], i) * Math.pow(R.etablis.cout[2], s.etablis[i].niv)),
    vitesse: (s, b) => (1 + R.etablis.vitesse * (b.niv - 1)) * Math.pow(1.25, J.arb(s, 'cadence')) * (J.bonus && J.bonus(s, 'atelier') || 1),
    duree: (s, b, p) => (R.etablis.duree[0] * D.emplacements[p.slot].minerai * Math.pow(R.etablis.duree[1], p.t)) / A.vitesse(s, b),
    prix: (s, p) => J.prixPlan(s, p.slot, p.famille, p.t) * J.multVente(s) * qMoy(s, p.t) * (s.vogue > 0 ? R.commandes.vogueMult : 1),
    plansConnus: (s) => { const l = []; for (let t = 0; t <= s.chasse.zoneMax; t++) for (const k of D.ordre) if (s.plans[k + t]) for (const f of k === 'arme' ? D.ordreFamilles.filter((x) => s.familles[x]) : [undefined]) l.push({ slot: k, famille: f, t }); return l; },
    ouvrirEtabli: (s) => { if (s.etablis.length >= A.max(s)) return non('max'); const c = s.etablis.length ? A.coutEtabli(s) : 0; if (s.or < c) return non('or', { manque: c - s.or }); s.or -= c; s.etablis.push({ niv: 1, plan: null, av: 0 }); s._plan = null; ev(s, 'etabli', { n: s.etablis.length }); return { ok: true }; },
    ameliorer: (s, i, n) => { const b = s.etablis[i]; if (!b) return non('rien'); let k = 0; for (let x = 0; x < (n || 1); x++) { const c = A.cout(s, i); if (s.or < c) break; s.or -= c; b.niv++; k++; } if (k) { s._plan = null; ev(s, 'etabli:niveau', { i, niv: b.niv }); } return k ? { ok: true, n: k } : non('or', { manque: A.cout(s, i) - s.or }); },
    affecter: (s, i, plan) => { const b = s.etablis[i]; if (!b) return non('rien'); b.plan = plan || null; b.poste = plan && plan.poste !== undefined ? plan.poste : undefined; b.av = 0; s._plan = null; return { ok: true }; },
    garde: (t) => F.cout('armure', t).minerai, // ce que les apprentis laissent au maître : de quoi forger une pièce
    /* Répartition : chaque établi suit sa consigne ou, à défaut, prend la pièce la plus rentable avec le minerai qui reste. */
    repartir: (s) => {
      if (s._plan && s._planT > 0) return s._plan; s._planT = 4; const reste = [], out = []; for (let t = 0; t <= s.chasse.zoneMax; t++) reste[t] = M.debit(s, t) + Math.max(0, J.lire(s.minerai, t) - A.garde(t)) / 7200; const connus = A.plansConnus(s);
      s.etablis.forEach((b, i) => {
        let best = null; const poste = b.poste !== undefined && !C.tenue(s, b.poste) ? b.poste : undefined; if (b.poste !== undefined && poste === undefined) b.poste = undefined;
        const liste = b.plan && b.plan.slot ? [b.plan] : poste !== undefined ? connus.filter((p) => p.t === poste) : connus;
        for (const p of liste) { const d = A.duree(s, b, p), besoin = F.cout(p.slot, p.t).minerai / d, f = Math.min(1, reste[p.t] / besoin), g = (f * A.prix(s, p)) / d; if (!best || g > best.g * (1 + 1e-9) || (Math.abs(g - best.g) < 1e-9 && (s.maitrise[J.cle(p.slot, p.famille, p.t)] || 0) < best.m)) best = { i, p, d, besoin, f, g, poste, m: s.maitrise[J.cle(p.slot, p.famille, p.t)] || 0 }; }
        if (best) { reste[best.p.t] -= best.besoin * best.f; out.push(best); }
      });
      return (s._plan = out);
    },
    revenu: (s) => (s.etablis.length ? A.repartir(s).reduce((a, x) => a + (x.poste === undefined ? x.g : 0), 0) : 0),
    produire: (s, dt) => {
      let or = 0, pieces = 0; s._planT = (s._planT || 0) - dt;
      for (const x of A.repartir(s)) {
        const b = s.etablis[x.i], cout = F.cout(x.p.slot, x.p.t).minerai, n = Math.min(dt / x.d, (J.lire(s.minerai, x.p.t) - A.garde(x.p.t)) / cout); if (n <= 0) continue; J.ajoute(s.minerai, x.p.t, -n * cout); b.av += n; const k = Math.floor(b.av); if (!k) continue; b.av -= k; pieces += k; F.inscrire(s, x.p.t === undefined ? {} : { slot: x.p.slot, famille: x.p.famille, t: x.p.t, q: 0 }, false); if (k > 1) s.maitrise[J.cle(x.p.slot, x.p.famille, x.p.t)] += k - 1;
        if (x.poste !== undefined) { const av = C.tenue(s, x.poste); while (s.avantPostes.length <= x.poste) s.avantPostes.push(0); s.avantPostes[x.poste] += k; if (!av && C.tenue(s, x.poste)) { s._plan = null; ev(s, 'avantposte', { zone: x.poste }); } ev(s, 'piece', { i: x.i, plan: x.p, n: k, poste: x.poste }); }
        else { const g = k * A.prix(s, x.p); or += g; ev(s, 'piece', { i: x.i, plan: x.p, n: k, or: g }); }
      }
      if (or) J.gagne(s, or, 'orAtelier'); return { or, pieces };
    },
    exception: (s, dt) => { // une pièce différente, de temps en temps : l'apprenti laisse le maître la finir
      if (!s.classe || !s.etablis.length || s.exceptions.length >= 3) return; s._exc = (s._exc || 0) + dt; if (s._exc < 60) return; const p = 1 - Math.exp((-s._exc * (0.7 + 0.3 * s.etablis.length)) / 5400); s._exc = 0; if (J.h() >= p) return; const l = A.repartir(s); if (!l.length) return; const x = J.parmi(l).p; s.exceptions.push({ slot: x.slot, famille: x.famille, t: Math.max(x.t, s.chasse.zoneMax - 1) }); ev(s, 'exception', { plan: x });
    },
  });

  // ------------------------------------------------------------------ commandes et clients
  const O = (J.commandes = {
    ouvert: (s) => s.dette.comptoir,
    presents: (s) => D.ordreClients.filter((id) => s.livraisons >= D.arriveeClients[id]),
    creer: (s) => {
      const la = O.presents(s).filter((id) => !s.commandes.some((c) => c.client === id)); if (!la.length) return null;
      const id = J.parmi(la), cl = D.clients[id], c = s.clients[id] || (s.clients[id] = { n: 0, arme: null, armure: null }), tMax = O.metalMax(s); let slot, t;
      if (J.h() < 0.22 && s.plans.casque0) slot = J.h() < 0.5 ? 'casque' : 'anneau'; else { const va = (k) => (c[k] ? c[k].t * 6 + c[k].q : -1); slot = va('arme') <= va('armure') ? 'arme' : 'armure'; }
      t = tMax; while (t > 0 && !(s.plans[slot + t] )) t--; if (!s.plans[slot + t]) return null;
      const famille = slot === 'arme' ? (s.familles[cl.famille] ? cl.famille : 'lame') : undefined; const porte = c[slot]; let q = s.classe ? J.tirage([0, 0.45, 0.4, 0.15]) : J.h() < 0.5 ? 0 : 1; if (porte && porte.t === t) { q = Math.max(q, porte.q + 1); if (q > 3 && (s.commandes.some((x) => x.q > 3) || J.h() < 0.5)) q = 3; q = Math.min(4, q); } // un seul rêve de Légendaire à la fois : sinon le comptoir se bouche
      const rune = s.classe && J.h() < 0.3 ? J.parmi(F.catalyseursPour(slot).filter((x) => x.zone < s.chasse.zoneMax)) : null;
      return { id: s.prochain++, client: id, slot, famille, t, q, rune: rune ? rune.rune : null };
    },
    metalMax: (s) => { let t = Math.min(s.chasse.zoneMax, 99); while (t > 0 && !(s.plans['armure' + t] || s.plans['arme' + t]) ) t--; return t; },
    paie: (s, c, o) => {
      const q = o ? o.q : c.q, base = Math.max(R.commandes.prix * J.prixPlan(s, c.slot, c.famille, c.t) * J.multVente(s), A.revenu(s) * R.commandes.minimum * 0.5 * Math.min(1, (R.commandes.debuts[0] + s.livraisons) / R.commandes.debuts[1])); /* les premiers clients paient encore prudemment */
      return Math.round(base * Math.max(1, R.qualite[q] / 1.2) * (1 + 0.25 * Math.max(0, q - c.q)) * (c.rune ? (o && !(o.runes || []).some((r) => r.id === c.rune) ? 0.7 : 1.4) : 1));
    },
    convient: (s, c, o) => J.libre(s, o) && o.slot === c.slot && (c.slot !== 'arme' || o.famille === c.famille) && o.t >= c.t && o.q >= c.q,
    candidats: (s, c) => s.objets.filter((o) => O.convient(s, c, o)).sort((a, b) => (c.rune ? b.runes.some((r) => r.id === c.rune) - a.runes.some((r) => r.id === c.rune) : 0) || a.q - b.q || a.t - b.t),
    livrer: (s, idC, idO) => {
      const c = s.commandes.find((x) => x.id === idC); if (!c) return non('commande'); const o = idO ? J.objet(s, idO) : O.candidats(s, c)[0]; if (!o || !O.convient(s, c, o)) return non('objet');
      const or = O.paie(s, c, o), cl = s.clients[c.client], av = J.cran(s, c.client), ren = R.renomLivraison[o.q] * (1 + c.t); s.objets = s.objets.filter((x) => x !== o); s.commandes = s.commandes.filter((x) => x !== c);
      cl.n++; s.livraisons++; s.renom += ren; s.vogue = R.commandes.vogue; if (c.slot === 'arme' || c.slot === 'armure') { const p = cl[c.slot], va = (x) => (x ? J.stat(s, x) : 0); if (va(o) >= va(p)) cl[c.slot] = o; }
      J.touche(s); J.gagne(s, or, 'orCommandes'); const ap = J.cran(s, c.client); ev(s, 'livraison', { client: c.client, objet: o, or, renom: ren, commande: c }); if (ap > av) ev(s, 'confiance', { client: c.client, cran: ap }); for (const id of O.presents(s)) if (!s.clients[id]) { s.clients[id] = { n: 0, arme: null, armure: null }; ev(s, 'client', { client: id }); }
      return { ok: true, or, renom: ren, cran: ap > av ? ap : 0, objet: o };
    },
    refuser: (s, idC) => { const c = s.commandes.find((x) => x.id === idC); if (!c) return non('commande'); s.commandes = s.commandes.filter((x) => x !== c); s.commandeT = Math.min(s.commandeT, 60); return { ok: true }; },
    avancer: (s, dt) => {
      if (!O.ouvert(s)) return; if (s.vogue > 0) { const av = s.vogue; s.vogue = Math.max(0, s.vogue - dt); if (av > 0 && !s.vogue) s._plan = null; }
      if (s.commandes.length >= R.commandes.max) { s.commandeT = O.delai(s); return; } s.commandeT -= dt; let g = 0; while (s.commandeT <= 0 && s.commandes.length < R.commandes.max && g++ < 5) { const c = O.creer(s); s.commandeT += O.delai(s); if (!c) break; s.commandes.push(c); ev(s, 'commande', { commande: c }); }
    },
    delai: (s) => (s.livraisons < 3 ? R.commandes.debut : R.commandes.secondes),
  });
  const E = (J.equipe = {
    max: () => R.equipe,
    peut: (s, id) => J.cran(s, id) >= 2, // trois livraisons : le client se bat à tes côtés
    basculer: (s, id) => { if (C.serieux(s)) return non('combat'); const i = s.equipe.indexOf(id); if (i >= 0) s.equipe.splice(i, 1); else { if (!E.peut(s, id)) return non('confiance'); if (J.expeditions.occupe(s, id)) return non('expedition'); if (s.equipe.length >= R.equipe) s.equipe.shift(); s.equipe.push(id); } J.touche(s); if (s._c) s._c.amis = s.equipe.map((x, k) => ({ id: x, cd: 0.7 + 0.4 * k, elan: false, role: 4 + 2 * k })); ev(s, 'equipe', {}); return { ok: true }; },
  });

  // ------------------------------------------------------------------ expéditions
  const X = (J.expeditions = {
    ouvert: (s) => D.ordreClients.some((id) => E.peut(s, id)) && s.chasse.zoneMax >= 1,
    places: (s) => R.expeditions.places + J.bat(s, 'auberge'),
    occupe: (s, id) => s.expeditions.some((e) => e.qui === id),
    libres: (s) => D.ordreClients.filter((id) => E.peut(s, id) && !X.occupe(s, id) && !s.equipe.includes(id)),
    ratio: (s, id, z) => { const a = s.clients[id].arme; return J.borne((a ? J.stat(s, a) : 0) / (J.base('arme', z) * 1.4), 0.4, 1.6); },
    partir: (s, id, z, duree) => { if (!X.libres(s).includes(id)) return non('occupe'); if (s.expeditions.length >= X.places(s)) return non('places'); if (z >= s.chasse.zoneMax) return non('zone'); s.expeditions.push({ qui: id, zone: z, reste: duree, duree }); ev(s, 'expedition:depart', { qui: id, zone: z }); return { ok: true }; },
    avancer: (s, dt) => { for (const e of s.expeditions) if (e.reste > 0) { e.reste -= dt; if (e.reste <= 0) { e.reste = 0; ev(s, 'expedition:retour', { qui: e.qui, zone: e.zone }); } } },
    butin: (s, id, z, duree) => { // ce qu'une expédition rapporte ; les noyaux gardent leur part de hasard : { composants, minerai, noyaux (à virgule), eclats }
      const h = duree / 3600, r = X.ratio(s, id, z) * (1 + 0.15 * J.bat(s, 'auberge')) * (1 + 0.05 * J.cran(s, id));
      return { composants: Math.round(R.expeditions.composants * h * r * Math.pow(0.93, h)), noyaux: R.expeditions.noyaux * h * r, eclats: Math.round((z + 1) * h * r * 1.5), minerai: Math.round(40 * h * r * (1 + z)) };
    },
    recolter: (s, id) => {
      const e = s.expeditions.find((x) => x.qui === id); if (!e || e.reste > 0) return non('encours'); s.expeditions = s.expeditions.filter((x) => x !== e);
      const g = X.butin(s, id, e.zone, e.duree); g.noyaux = Math.floor(g.noyaux + J.h());
      J.ajoute(s.composants, e.zone, g.composants); J.ajoute(s.noyaux, e.zone, g.noyaux); J.ajoute(s.minerai, e.zone + 1, g.minerai); s.eclats += g.eclats; s.compteurs.expeditions++; ev(s, 'expedition:butin', { qui: id, zone: e.zone, gains: g }); return { ok: true, gains: g, zone: e.zone };
    },
  });

  // ------------------------------------------------------------------ chantiers, dette
  J.batir = { cout: (s, k) => Math.round(D.batiments[k].cout[0] * Math.pow(D.batiments[k].cout[1], J.bat(s, k))), faire: (s, k) => { if (J.bat(s, k) >= D.batiments[k].max) return non('max'); const c = J.batir.cout(s, k); if (s.or < c) return non('or', { manque: c - s.or }); s.or -= c; s.batiments[k] = J.bat(s, k) + 1; J.touche(s); s._plan = null; ev(s, 'batiment', { k, niv: s.batiments[k] }); return { ok: true, niv: s.batiments[k] }; } };
  J.dette = {
    reste: (s) => Object.keys(R.dette).reduce((a, k) => a + (s.dette[k] ? 0 : R.dette[k]), 0),
    payer: (s, k) => { if (s.dette[k]) return non('deja'); if (s.or < R.dette[k]) return non('or', { manque: R.dette[k] - s.or }); s.or -= R.dette[k]; s.dette[k] = true; if (k === 'atelier') { J.ajoute(s.mineurs, 0, 1); A.ouvrirEtabli(s); } if (k === 'comptoir') s.commandeT = 2; ev(s, 'scelle', { k, reste: J.dette.reste(s) }); return { ok: true, reste: J.dette.reste(s) }; },
  };

  // ------------------------------------------------------------------ classement et duels
  const U = (J.duels = {
    liste: (s) => { // tous les rivaux connus : ceux de Satelle, puis la ligue en cours
      const l = D.rivaux.slice(); const g = D.ligue, max = D.rivaux[D.rivaux.length - 1].score; const n = Math.max(0, s.rang.suite) + g.taille;
      if (l.every((r) => s.rang.vaincus[r.id])) for (let i = 0; i < n; i++) { const r = J.rng(7919 * (i + 3)); const pick = (a) => a[Math.floor(r() * a.length)]; const nom = pick(g.debuts) + ' ' + pick(g.noms); l.push({ id: 'ligue' + i, nom, score: Math.round(max * Math.pow(g.croissance, i + 1)), famille: pick(D.ordreFamilles), metal: Math.min(9, 5 + Math.floor(i / 3)), allure: { corps: pick(['mince', 'normal', 'fort', 'nain']), peau: Math.floor(r() * 5), coiffure: pick(['court', 'long', 'queue', 'crete', 'boucles', 'capuche', 'rase', 'chignon']), teinte: pick(['chatain', 'noir', 'blond', 'roux', 'argent', 'bleu', 'violet', 'rose']), tenue: pick(['garde', 'cuir', 'cape', 'noble', 'robe']), couleur: pick(['rouge', 'bleu', 'vert', 'violet', 'or', 'noir', 'rose']), barbe: r() < 0.25 ? 'courte' : undefined }, g: 'm', ligue: true }); }
      return l;
    },
    rang: (s) => { const l = U.liste(s); return l.filter((r) => !s.rang.vaincus[r.id]).length + 1; },
    prochain: (s) => U.liste(s).find((r) => !s.rang.vaincus[r.id]) || null,
    ouvert: (s) => !!s.histoire.faits.rang || s.classe,
    peut: (s, r) => r && J.puissance(s) >= R.duel.seuil * r.score,
    defier: (s) => { const r = U.prochain(s); if (!r) return non('rien'); if (!U.peut(s, r)) return non('puissance', { besoin: Math.ceil(R.duel.seuil * r.score) }); return C.defierRival(s, r); },
    gagne: (s, r) => { s.rang.vaincus[r.id] = 1; if (r.ligue) s.rang.suite++; s.compteurs.duels++; const i = U.liste(s).findIndex((x) => x.id === r.id), g = { renom: 10 * (i + 1), eclats: 8 * (i + 1), or: Math.max(40 * Math.pow(2.1, i), A.revenu(s) * 900) }; s.renom += g.renom; s.eclats += g.eclats; J.gagne(s, g.or); ev(s, 'rang', { rival: r, rang: U.rang(s), gains: g }); },
  });

  // ------------------------------------------------------------------ renaissance : tout rendre au feu
  const L = (J.lignee = {
    ouverte: (s) => s.classe && s.chasse.zoneMax >= 4,
    gains: (s) => { const e = J.portes(s).map((o) => ({ o, v: J.valeurEclats(o) * (1 + o.plus / 10) })).sort((a, b) => b.v - a.v), boss = Math.max(0, s.chasse.zoneMax - (s.chasse.depart || 0)); const pour = e[0] || null; return { oeuvre: pour ? pour.v : 0, objet: pour ? pour.o : null, braises: Math.floor(e.slice(1).reduce((a, x) => a + x.v, 0) / 2 + R.lignee.braiseBoss * boss) }; },
    renaitre: (s, maintenant) => {
      if (!L.ouverte(s)) return non('ferme'); if (C.serieux(s)) return non('combat'); const g = L.gains(s), n = J.nouvelle(s.cree), garde = ['v', 'cree', 'vu', 'joue', 'eclats', 'braises', 'braisesTotal', 'plans', 'familles', 'maitrise', 'xp', 'forges', 'parQualite', 'dernierPlan', 'guigne', 'coups', 'classe', 'dette', 'livraisons', 'renom', 'rang', 'avantPostes', 'arbre', 'oeuvre', 'histoire', 'titres', 'livre', 'options', 'compteurs', 'ardents', 'ardentT', 'visite']; for (const k of garde) n[k] = s[k];
      if (J.visites) n.visite.file = n.visite.file.filter((k) => { const v = J.visites.liste[k]; return v && (!v.si || v.si(n)); }); // qui n'a plus rien à faire ici repart sans bruit
      n.prochain = s.prochain; n.vie = s.vie + 1; n.braises += g.braises; n.braisesTotal += g.braises; n.or = R.lignee.or; for (const id in s.clients) n.clients[id] = { n: s.clients[id].n, arme: null, armure: null }; n.equipe = s.equipe.slice();
      if (g.objet) { n.oeuvre.verse.push({ nom: J.nomObjet(g.objet), q: g.objet.q, t: g.objet.t, slot: g.objet.slot, famille: g.objet.famille, v: Math.round(g.oeuvre) }); n.oeuvre.points += g.oeuvre; let up = 0; while (n.oeuvre.points >= J.oeuvreBesoin(n)) { n.oeuvre.points -= J.oeuvreBesoin(n); n.oeuvre.niveau++; up++; } g.niveaux = up; }
      let z = 0; while (C.tenue(s, z) && z < s.chasse.zoneMax - 1) z++; n.chasse.ouverte = true; n.chasse.zoneMax = n.chasse.zone = n.chasse.depart = z; for (let i = 0; i < z; i++) { n.chasse.boss[i] = 1; n.chasse.sommet[i] = 10; J.ajoute(n.composants, i, R.avantPoste.dot[0]); J.ajoute(n.noyaux, i, R.avantPoste.dot[1]); } n.chasse.sommet[z] = 1; n.chasse.record = Math.max(s.chasse.record || 0, s.chasse.zoneMax); n.mineurs[0] = 1; while (n.etablis.length < 1) n.etablis.push({ niv: 1, plan: null, av: 0 });
      if (J.arb(s, 'heritage')) { const o = F.creer(n, { slot: 'arme', famille: J.stats(s).famille, t: z, q: 1 }); n.objets.push(o); n.porte.arme = o.id; }
      for (const k of Object.keys(s)) delete s[k]; Object.assign(s, n); ev(s, 'renaissance', { vie: s.vie, gains: g }); return { ok: true, gains: g };
    },
    coutArbre: (s, k) => D.arbre[k].cout * (J.arb(s, k) + 1),
    acheter: (s, k) => { const a = D.arbre[k]; if (J.arb(s, k) >= a.max) return non('max'); const c = L.coutArbre(s, k); if (s.braises < c) return non('braises', { manque: c - s.braises }); s.braises -= c; s.arbre[k] = J.arb(s, k) + 1; J.touche(s); s._plan = null; ev(s, 'arbre', { k, niv: s.arbre[k] }); return { ok: true }; },
  });
})(typeof window !== 'undefined' ? window : globalThis);
