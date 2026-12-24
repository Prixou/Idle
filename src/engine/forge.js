/* Moteur, forge : plans, chances par qualité, frappe, trempe, séries, renfort, refonte, vente, fonte. */
(function (root) {
  'use strict';
  const J = root.Jeu, D = J.D, R = J.R;
  const F = (J.forge = {});
  const non = (raison, plus) => Object.assign({ ok: false, raison }, plus);

  // ------------------------------------------------------------------ plans et coûts
  /* les petites pièces n'ont pas de plan à elles : on les sait faire avec celui d'une grande, une fois assez de gardiens battus. Ce qu'une vie a appris ne s'oublie pas */
  F.ouvert = (s, slot) => { const e = D.emplacements[slot]; return !e.des || s.chasse.zoneMax >= e.des || s.vie > 1; };
  F.plan = (s, slot, t) => !!s.plans[(D.emplacements[slot].avec || slot) + t] && F.ouvert(s, slot);
  F.connu = (s, slot, famille, t) => F.plan(s, slot, t) && (slot !== 'arme' || !!s.familles[famille]);
  const petite = (slot) => (D.petites.includes(slot) ? R.cout.petite : 1);
  F.cout = (slot, t) => ({
    minerai: D.emplacements[slot].minerai * (R.cout.minerai[0] + R.cout.minerai[1] * t),
    composants: Math.round(petite(slot) * (t < R.cout.composants.length ? R.cout.composants[t] : R.cout.composants[R.cout.composants.length - 1] + R.cout.composantsPlus * (t - R.cout.composants.length + 1))),
    noyaux: t && slot === 'arme' ? 1 + Math.floor(t * R.cout.noyau) : 0,
  });
  /* tout ce que demande un plan : le métal, l'ensemble, la rune et la façon de forger, additionnés */
  F.besoins = (s, p) => {
    const c = F.cout(p.slot, p.t), l = [], y = (type, i, n) => { if (!n) return; const x = l.find((b) => b.type === type && b.i === i); if (x) x.besoin += n; else l.push({ type, i, besoin: n }); };
    y('minerai', p.t, c.minerai * ((D.facons[p.facon] || {}).minerai || 1)); y('composants', p.t - 1, c.composants); y('noyaux', p.t - 1, c.noyaux);
    if (p.ens && D.ensembles[p.ens]) y('composants', D.ensembles[p.ens].zone, J.ensembles.cout(p.t)); if (p.cat !== null && p.cat !== undefined) y('composants', p.cat, D.catalyseurCout); return l;
  };
  F.manque = (s, p) => F.besoins(s, p).filter((b) => J.lire(s[b.type], b.i) < b.besoin).map((b) => Object.assign(b, { a: Math.floor(J.lire(s[b.type], b.i)) }));
  /* « Au mieux » : l'ensemble que le héros porte déjà, une rune qui va à la pièce, la façon que la réserve permet, un lingot ardent pour le métal du moment. Rien qui manque, rien de risqué */
  F.conseil = (s, p) => {
    const x = { slot: p.slot, famille: p.famille, t: p.t, cat: null, ens: null, facon: 'classique', ardent: false }, va = (y) => !F.manque(s, Object.assign({}, x, y)).length;
    const n = J.ensembles.compte(J.portes(s).filter((o) => o.slot !== p.slot)), poids = (id) => (n[id] >= 6 ? 0 : n[id] || 0) * 10 + D.ensembles[id].zone, l = J.ensembles.connus(s).filter((id) => va({ ens: id })).sort((a, b) => poids(b) - poids(a)); if (l.length) x.ens = l[0];
    if (!s.classe) return x; const r = F.catalyseursPour(p.slot).filter((c) => c.zone <= s.chasse.zoneMax && va({ cat: c.zone })).sort((a, b) => J.lire(s.composants, b.zone) - J.lire(s.composants, a.zone)); if (r.length) x.cat = r[0].zone;
    if (J.lire(s.minerai, p.t) >= F.cout(p.slot, p.t).minerai * D.facons.soignee.minerai * 2) x.facon = 'soignee'; x.ardent = s.ardents >= 1 && p.t >= s.chasse.zoneMax; return x;
  };
  F.catalyseursPour = (slot) => D.catalyseurs.map((r, z) => ({ zone: z, rune: r })).filter((c) => D.runes[c.rune].sur.includes(slot));
  F.talentMult = (s, t) => {
    const c = R.talentConseille, conseil = t < c.length ? c[t] : c[c.length - 1] + R.talentConseilleParMetal * (t - c.length + 1);
    return J.borne(Math.sqrt((20 + J.talent(s)) / (20 + conseil)), R.talentBornes[0], R.talentBornes[1]);
  };

  // ------------------------------------------------------------------ les chances : aucune adresse, un seul tirage, et tout est écrit avant de forger
  /* Une pièce, c'est un tirage par qualité. Le talent, un lingot ardent, la confiance des clients et des dieux ajoutent des tirages, dont on garde le meilleur : 2 tirages, c'est deux fois plus de belles pièces. */
  F.tirages = (s, p, o) => F.talentMult(s, p.t) * (1 + J.faveur(s, 'main')) * (1 + R.sort.flamme * J.arb(s, 'flamme')) * (J.stats(s).dons.maitre ? R.sort.maitre : 1) * (p.ardent ? R.sort.ardent : 1) * ((D.facons[p.facon] || {}).tirages || 1) * (1 + (o && o.bonus !== undefined ? o.bonus : s.bonus && s.bonus.chance ? s.bonus.chance.v : 0));
  /* le coup du sort armé : la pièce Unique qui sortirait devient Légendaire. Jamais pour un métal dépassé */
  F.sortUtile = (s, p) => !!s.classe && s.coups > 0 && p.t >= s.chasse.zoneMax - 1;
  F.sortArme = (s, p) => F.sortUtile(s, p) && s.options.sort !== false;
  F.plafond = (s) => (s.classe ? 5 : 1);
  /* la part de chaque qualité, de Normal à Mythique : six nombres, dont la somme fait 1. o : { bonus: la chance déjà posée sur cette pièce, brut: sans le coup du sort } */
  F.chances = (s, p, o) => {
    if (!s.classe && !p.exception) return [1 - R.chanceBrute, R.chanceBrute, 0, 0, 0, 0];
    const n = p.exception ? R.sort.exception : F.tirages(s, p, o), haut = (q) => (q < 1 ? 1 : q > 5 ? 0 : 1 - Math.pow(1 - R.chances[q - 1], n)), l = [0, 1, 2, 3, 4, 5].map((q) => haut(q) - haut(q + 1));
    if (p.exception) { l[2] += l[0] + l[1]; l[0] = l[1] = 0; } if (!(o && o.brut) && F.sortArme(s, p)) { l[4] += l[3]; l[3] = 0; } return l;
  };
  F.essai = (s, p, q) => { const o = { id: -1, slot: p.slot, famille: p.slot === 'arme' ? p.famille : undefined, t: p.t, q, plus: 0, runes: [], echecs: 0, ens: p.ens || undefined, attr: p.ens ? D.ensembles[p.ens].attr.slice(0, J.nbAttributs(q, p.facon)).map((id) => ({ id, r: (D.facons[p.facon] || {}).soin ? R.attributs.hasard[1] : 1 })) : [], gemmes: [] }; return { objet: o, stat: J.stat(s, o), apercu: J.apercu(s, o) }; }; // ce que vaudrait une pièce de cette qualité

  // ------------------------------------------------------------------ une pièce sur l'enclume
  F.commencer = (s, p, serie) => {
    if (s.enclume && s.enclume.phase !== 'fini') return non('occupee');
    if (!p.exception && !F.connu(s, p.slot, p.famille, p.t)) return non('plan');
    if (J.sac.plein(s)) return non('sac');
    if (p.cat !== null && p.cat !== undefined && (!s.classe || !D.runes[D.catalyseurs[p.cat]].sur.includes(p.slot))) return non('catalyseur');
    if (p.ens && !p.exception && !J.ensembles.connu(s, p.ens)) return non('ensemble');
    if (!p.exception) {
      const m = F.manque(s, p); if (m.length) return non('materiaux', { manque: m });
      for (const b of F.besoins(s, p)) J.ajoute(s[b.type], b.i, -b.besoin);
      s.dernierPlan = { slot: p.slot, famille: p.famille, t: p.t, ens: p.ens || null, facon: p.facon || 'classique' };
    }
    const ardent = !!p.ardent && s.ardents >= 1 && s.classe; if (ardent) s.ardents--;
    s.enclume = { slot: p.slot, famille: p.slot === 'arme' ? p.famille : undefined, t: p.t, cat: p.cat === undefined ? null : p.cat, ens: p.ens || null, facon: s.classe && D.facons[p.facon] ? p.facon : 'classique', ardent, exception: !!p.exception, phase: 'frappe', notes: [], q: 0, commande: p.commande || null };
    if (s.bonus) { if (s.bonus.chance && !p.exception && s.classe) { s.enclume.chance = s.bonus.chance.v; delete s.bonus.chance; } if (s.bonus.xp) { s.enclume.xp = s.bonus.xp.v; delete s.bonus.xp; } }
    if (serie) s.enclume.serie = true; else J.ev(s, 'forge:debut', { plan: s.enclume });
    return { ok: true, enclume: s.enclume };
  };
  F.finition = (s, i) => { // une pièce d'exception laissée par un apprenti : Épique, au moins
    const e = s.exceptions[i]; if (!e) return non('rien');
    const r = F.commencer(s, { slot: e.slot, famille: e.famille, t: e.t, exception: true }); if (r.ok) s.exceptions.splice(i, 1);
    return r;
  };
  F.coups = (p) => D.chants[p.slot === 'arme' ? p.famille : p.slot]; // où tombe chaque coup de marteau
  /* un coup de marteau ; le dernier décide de la qualité */
  F.frapper = (s) => {
    const e = s.enclume; if (!e || e.phase !== 'frappe') return non('phase'); const fini = e.notes.length + 1 >= F.coups(e).length, note = fini ? 2 : 1;
    e.notes.push(note); s.compteurs.frappes++;
    if (fini) { // d'abord le tirage ; le coup du sort ne sert, et ne se dépense, que si la pièce sort Unique
      const l = F.chances(s, e, { bonus: e.chance || 0, brut: true }); let x = J.h(), q = 0; while (q < 5 && x >= l[q]) x -= l[q++]; while (q && !l[q]) q--; e.q = q;
      if (q === 3 && F.sortArme(s, e)) { s.coups--; e.q = 4; e.sort = true; } e.phase = 'trempe';
    }
    if (!e.serie) J.ev(s, 'forge:frappe', { note, n: e.notes.length, fini });
    return { ok: true, fini, enclume: e };
  };
  F.runes = (slot, q, cat) => {
    const def = (D.petites.includes(slot) ? D.runesPetites : D.runesParQualite)[q], n = Math.max(def[0], cat !== null && cat !== undefined ? 1 : 0), l = [];
    const rang = () => (def[0] ? 1 + J.tirage(def.slice(1)) : 1);
    if (cat !== null && cat !== undefined) l.push({ id: D.catalyseurs[cat], rang: rang() });
    const dispo = Object.keys(D.runes).filter((k) => D.runes[k].sur.includes(slot) && !l.some((r) => r.id === k));
    while (l.length < n && dispo.length) l.push({ id: dispo.splice(J.de(dispo.length), 1)[0], rang: rang() });
    return l;
  };
  F.creer = (s, p) => { const o = { id: s.prochain++, slot: p.slot, t: p.t, q: p.q, plus: p.plus || 0, runes: p.runes || [], echecs: 0, neuf: true, jour: J.jour(s), attr: p.attr || J.tirerAttributs(p.q, p.ens, p.facon), gemmes: [] }; if (p.ens) o.ens = p.ens; if (p.slot === 'arme') o.famille = p.famille || 'lame'; return o; };
  /* ce qui sort de ses mains, par emplacement, famille et métal, les suites d'une même qualité, et celles d'une qualité ou mieux : à la guilde, certains ne viennent que pour ça */
  function compter(c, o) { for (const k of [o.slot, o.famille, 'm' + o.t]) if (k) c['f-' + k] = (c['f-' + k] || 0) + 1; c.suiteN = c.suiteQ === o.q ? (c.suiteN || 0) + 1 : 1; c.suiteQ = o.q; c['suite' + o.q] = Math.max(c['suite' + o.q] || 0, c.suiteN); for (let q = 1; q < 6; q++) { const k = 'belles' + q; c[k + 'n'] = o.q >= q ? (c[k + 'n'] || 0) + 1 : 0; if (c[k + 'n'] > (c[k] || 0)) c[k] = c[k + 'n']; } }
  F.inscrire = (s, o, main) => { // expérience, maîtrise du plan, livre des œuvres
    const cle = J.cle(o.slot, o.famille, o.t), av = J.etoiles(s, cle);
    s.maitrise[cle] = (s.maitrise[cle] || 0) + (main ? R.maitriseMain : 1);
    const ap = J.etoiles(s, cle); if (ap > av) { J.touche(s); J.ev(s, 'maitrise', { cle, etoiles: ap, slot: o.slot, famille: o.famille, t: o.t }); }
    if (main) { s.forges++; J.ajoute(s.parQualite, o.q, 1); const k = cle + ':' + o.q; if (!s.livre[k]) { s.livre[k] = 1; J.ev(s, 'livre', { cle, q: o.q }); } compter(s.compteurs, o); }
  };
  F.tremper = (s) => {
    const e = s.enclume; if (!e || e.phase !== 'trempe') return non('phase');
    const o = F.creer(s, { slot: e.slot, famille: e.famille, t: e.t, q: e.q, ens: e.ens, facon: e.facon, runes: F.runes(e.slot, e.q, e.cat) });
    const niv = J.niveau(s); s.xp += (e.t + 1) * R.xp * (1 + J.faveur(s, 'xp')) * (e.xp || 1);
    if (J.niveau(s) > niv) { J.touche(s); J.ev(s, 'niveau', { n: J.niveau(s) }); }
    F.inscrire(s, o, true); F.guigne(s, (e.q === 0 ? R.guigne.normal : R.guigne.forge) * (s.classe ? 1 : R.guigne.avant), e.t); // avant l'Éveil, elle monte trois fois plus vite
    s.objets.push(o); e.objet = o.id; e.mieux = J.mieux(s, o);
    if (e.q >= 4) { // l'enclume propose trois dons
      const l = Object.keys(D.dons).filter((k) => D.dons[k].sur.includes(o.slot)); const choix = [];
      while (choix.length < 3 && l.length) choix.push(l.splice(J.de(l.length), 1)[0]);
      e.dons = choix; e.phase = 'don'; o.nom = F.nomNeuf(s, o.slot);
    } else e.phase = 'fini';
    if (!e.serie) J.ev(s, 'forge:fini', { objet: o, mieux: e.mieux, premiere: s.parQualite[o.q] === 1 });
    return { ok: true, objet: o, enclume: e };
  };
  F.nomNeuf = (s, slot) => { const l = D.nomsOeuvres[slot], pris = s.objets.concat(J.guilde.portees(s)).map((o) => o.nom); const libres = l.filter((n) => !pris.includes(n)); return J.parmi(libres.length ? libres : l); };
  F.choisirDon = (s, id) => {
    const e = s.enclume; if (!e || e.phase !== 'don' || !e.dons.includes(id)) return non('phase');
    const o = J.objet(s, e.objet); if (o) o.don = id; e.phase = 'fini'; e.mieux = !!o && J.mieux(s, o); J.touche(s); J.ev(s, 'forge:don', { objet: o, don: id });
    return { ok: true, objet: o };
  };
  F.nommer = (s, id, nom) => { const o = J.objet(s, id); if (!o || o.q < 4 || o.emb) return non('objet'); nom = String(nom).replace(/[<>&"]/g, '').trim().slice(0, 18); if (!nom) return non('nom'); o.nom = nom; return { ok: true }; };
  F.ranger = (s) => { const e = s.enclume; if (!e) return non('rien'); if (e.phase === 'don') F.choisirDon(s, e.dons[0]); if (e.phase !== 'fini') return non('phase'); s.enclume = null; return { ok: true }; };

  // ------------------------------------------------------------------ guigne : la malchance se paie en coups du sort
  F.guigne = (s, n, t) => {
    if (t !== undefined && t < s.chasse.zoneMax - 1) n *= 0.25; // on ne force pas le destin avec du cuivre
    s.guigne = Math.min(R.guigne.max, s.guigne + n); if (s.guigne >= R.guigne.max && !s._muet) s.guilde.faits.guigne = R.guigne.max; // un coup du sort la remet aussitôt à zéro : on s'en souvient
    if (s.classe && s.guigne >= R.guigne.max && s.coups < R.coupsMax) { s.guigne = 0; s.coups++; J.ev(s, 'coupdusort', { n: s.coups }); }
  };

  // ------------------------------------------------------------------ forge en série
  F.peutSerie = (s, p) => s.classe && F.connu(s, p.slot, p.famille, p.t) && J.etoiles(s, J.cle(p.slot, p.famille, p.t)) >= 1;
  /* les mêmes chances qu'une par une. Une Légendaire arrête la série : elle reste sur l'enclume, prête à être trempée devant tout le monde */
  F.serie = (s, p, n) => {
    if (!F.peutSerie(s, p)) return non('serie');
    if (s.enclume && s.enclume.phase !== 'fini') return non('occupee');
    const l = []; let or = 0, vendus = 0, oeuvre = false, raison = 'materiaux'; s.enclume = null;
    for (let i = 0; i < n; i++) {
      const r = F.commencer(s, Object.assign({}, p, { exception: false }), true); if (!r.ok) { raison = r.raison; break; } while (s.enclume.phase === 'frappe') F.frapper(s);
      if (s.enclume.q >= 4) { delete s.enclume.serie; oeuvre = true; break; }
      const o = F.tremper(s).objet; F.ranger(s);
      const attendue = s.commandes.some((c) => J.commandes.convient(s, c, o) && !s.objets.some((x) => x !== o && J.commandes.convient(s, c, x))); // un client l'attend, et le sac n'en a pas d'autre
      if (o.q <= s.options.venteAuto && !attendue && !J.mieux(s, o)) { or += J.vendre(s, [o.id]).or; vendus++; } else l.push(o);
    }
    J.ev(s, 'forge:serie', { objets: l, or, vendus, oeuvre });
    return { ok: oeuvre || l.length + vendus > 0, raison, objets: l, or, vendus, oeuvre };
  };

  // ------------------------------------------------------------------ porter, vendre, fondre
  J.porter = (s, id) => {
    const o = J.objet(s, id); if (!o) return non('objet');
    if (s.porte[o.slot] === id) { return non('deja'); }
    const ancien = J.objet(s, s.porte[o.slot]), p = J.renfortTransmis(ancien, o); let transmis = 0; const gemmes = J.gemmes.transmettre(ancien, o);
    if (ancien && p > o.plus) { transmis = p; ancien.plus = o.plus; o.plus = p; o.echecs = 0; }
    s.porte[o.slot] = id; o.neuf = false; J.touche(s); J.ev(s, 'porter', { objet: o, ancien, transmis, gemmes });
    return { ok: true, transmis, ancien, gemmes };
  };
  J.enlever = (s, slot) => { const o = J.objet(s, s.porte[slot]); if (!o) return non('rien'); s.porte[slot] = null; J.touche(s); J.ev(s, 'enlever', { objet: o }); return { ok: true, objet: o }; };
  J.prixPlan = (s, slot, famille, t) => R.prix[0] * D.emplacements[slot].minerai * Math.pow(R.prix[1], t) * Math.pow(R.maitrisePrix, J.etoiles(s, J.cle(slot, famille, t)));
  J.renommee = (s) => Math.min(R.renom[1], Math.floor(s.renom / R.renom[0]) / 100); // ce que le Renom ajoute aux ventes
  J.multVente = (s) => {
    if (s._prix) return s._prix * (1 + J.renommee(s)); const st = J.stats(s); // le Renom monte sans prévenir : il ne se garde pas en mémoire
    s._prix = Math.pow(1.1, J.bat(s, 'comptoir')) * Math.pow(1.15, J.arb(s, 'negoce')) * (1 + J.faveur(s, 'or') + (st.run.dor || 0) / 100) * (st.dons.midas ? 1.25 : 1); return s._prix * (1 + J.renommee(s));
  };
  /* une pièce faite à la main : son prix de plan, ou sa cote si elle est belle (une Légendaire vaut toujours quelques minutes d'atelier) */
  J.prix = (s, o) => {
    const plan = J.prixPlan(s, o.slot, o.famille, o.t); let p = R.prixMain * plan * R.qualite[o.q] * J.multVente(s);
    if (R.cote[o.q] && s.etablis.length) p = Math.max(p, J.atelier.revenu(s) * R.cote[o.q] * Math.min(1.5, plan / J.prixPlan(s, 'arme', 'lame', J.commandes.metalMax(s))));
    return Math.max(1, Math.round(p * (1 + 0.1 * o.plus) * (1 + 0.1 * (o.runes || []).length)));
  };
  J.gagne = (s, n, source) => { s.or += n; s.compteurs.orGagne += n; if (source) s.compteurs[source] += n; };
  J.sac = { n: (s) => s.objets.reduce((a, o) => a + (o.emb ? 0 : 1), 0), plein: (s) => J.sac.n(s) >= R.sac }; // les armes emblématiques ont leur râtelier : elles ne prennent pas de place
  const libre = (s, o) => o && !o.verrou && !o.emb && !D.corps.some((k) => s.porte[k] === o.id) && !(s.enclume && s.enclume.objet === o.id && s.enclume.phase === 'don');
  J.libre = libre;
  const retire = (s, id) => { s.objets = s.objets.filter((o) => o.id !== id || !J.gemmes.rendre(s, o)); };
  J.vendre = (s, ids) => {
    let or = 0, n = 0; const l = []; for (const id of ids) { const o = J.objet(s, id); if (!libre(s, o)) continue; or += J.prix(s, o); n++; l.push(o); retire(s, id); }
    if (n) { s._annule = { objets: l, or, eclats: 0, minerai: [] }; J.gagne(s, or, 'orMain'); s.compteurs.vendus += n; J.ev(s, 'vente', { or, n }); }
    return { ok: n > 0, or, n };
  };
  J.fondre = (s, ids) => {
    let ec = 0, n = 0; const l = [], mi = []; for (const id of ids) { const o = J.objet(s, id); if (!libre(s, o)) continue; ec += J.valeurEclats(o); const m = Math.floor(F.cout(o.slot, o.t).minerai * R.fonteMinerai); J.ajoute(mi, o.t, m); J.ajoute(s.minerai, o.t, m); n++; l.push(o); retire(s, id); }
    if (n) { s._annule = { objets: l, or: 0, eclats: ec, minerai: mi }; s.eclats += ec; s.compteurs.fondus += n; J.ev(s, 'fonte', { eclats: ec, n }); }
    return { ok: n > 0, eclats: ec, n };
  };
  J.annuler = (s) => { // reprendre la dernière vente ou la dernière fonte
    const a = s._annule; s._annule = null; if (!a) return non('rien'); if (s.or < a.or || s.eclats < a.eclats || a.minerai.some((n, i) => J.lire(s.minerai, i) < n)) return non('or'); if (J.sac.n(s) + a.objets.length > R.sac) return non('sac');
    s.or -= a.or; s.compteurs.orGagne -= a.or; s.compteurs.orMain -= a.or; s.eclats -= a.eclats; a.minerai.forEach((n, i) => { if (n) J.ajoute(s.minerai, i, -n); }); if (a.or) s.compteurs.vendus -= a.objets.length; else s.compteurs.fondus -= a.objets.length; s.objets = s.objets.concat(a.objets); J.touche(s); return { ok: true, n: a.objets.length };
  };
  J.surplus = (s, qMax) => s.objets.filter((o) => libre(s, o) && o.q <= qMax && !o.nom && !J.mieux(s, o)).map((o) => o.id);
  J.verrouiller = (s, id) => { const o = J.objet(s, id); if (!o) return non('objet'); o.verrou = !o.verrou; return { ok: true, verrou: o.verrou }; };

  // ------------------------------------------------------------------ renfort
  const Rf = R.renfort;
  J.renfort = {
    ouvert: (s) => s.dette.etabli,
    /* ce que demande un essai. z : la zone des composants et du noyau, celle d'avant le métal de la pièce. eclats : la cire de garde, payée seulement si on la fond */
    cout: (s, o) => {
      const n = o.plus, t = 1 + o.t, e = D.emplacements[o.slot];
      return { or: Math.round((e.part || 1) * Rf.or[0] * Math.pow(Rf.or[1], o.t) * Math.pow(n + 1, Rf.or[2])), minerai: (Rf.minerai[0] + Rf.minerai[1] * n) * t, z: Math.max(0, o.t - 1),
        composants: n < Rf.sur ? 0 : Math.round((D.petites.includes(o.slot) ? R.cout.petite : 1) * (Rf.composants[0] + Rf.composants[1] * (n - Rf.sur))), noyaux: n < Rf.brise ? 0 : Rf.noyaux, eclats: J.renfort.perte(o) ? Math.round(Rf.cire[0] * t * (1 + Rf.cire[1] * (n - Rf.sur - 1))) : 0 };
    },
    chance: (s, o) => (o.plus >= Rf.max ? 0 : Math.min(1, Rf.chance[o.plus] + (o.echecs || 0) * Rf.acharnement)),
    /* combien de niveaux coûte un échec : aucun jusqu'à +6, un seul ensuite, puis tout ce qui dépasse +6 */
    perte: (o) => (o.plus <= Rf.sur ? 0 : o.plus < Rf.brise ? 1 : o.plus - Rf.sur),
    /* ce qui empêche l'essai, ou null */
    manque: (s, o, opt) => {
      if (!s.dette.etabli) return { raison: 'ferme' }; if (o.plus >= Rf.max) return { raison: 'max' }; const c = J.renfort.cout(s, o), reste = (l, i, n) => n - Math.floor(J.lire(l, i));
      if (s.or < c.or) return { raison: 'or', manque: c.or - s.or }; if (reste(s.minerai, o.t, c.minerai) > 0) return { raison: 'minerai', manque: reste(s.minerai, o.t, c.minerai) };
      if (reste(s.composants, c.z, c.composants) > 0) return { raison: 'composants', manque: reste(s.composants, c.z, c.composants), z: c.z }; if (reste(s.noyaux, c.z, c.noyaux) > 0) return { raison: 'noyaux', manque: reste(s.noyaux, c.z, c.noyaux), z: c.z };
      if (opt && opt.forcer) return s.coups > 0 ? null : { raison: 'sort' }; return opt && opt.protege && s.eclats < c.eclats ? { raison: 'eclats' } : null;
    },
    faire: (s, id, opt) => {
      opt = opt || {}; const o = J.objet(s, id); if (!o) return non('objet'); const m = J.renfort.manque(s, o, opt); if (m) return non(m.raison, m);
      const c = J.renfort.cout(s, o), perte = J.renfort.perte(o), protege = !!opt.protege && perte > 0 && !opt.forcer; let p = J.renfort.chance(s, o); if (opt.forcer) { s.coups--; p = 1; }
      s.or -= c.or; J.ajoute(s.minerai, o.t, -c.minerai); if (c.composants) J.ajoute(s.composants, c.z, -c.composants); if (c.noyaux) J.ajoute(s.noyaux, c.z, -c.noyaux); if (protege) s.eclats -= c.eclats;
      const avant = o.plus, reussi = J.h() < p, brise = !reussi && !protege && perte > 0 && avant >= Rf.brise; s.compteurs.renforts++;
      if (reussi) { o.plus++; o.echecs = 0; } else { o.echecs = (o.echecs || 0) + 1; s.compteurs.renfortsRates++; if (!protege) o.plus -= perte; F.guigne(s, brise ? R.guigne.brise : perte && !protege ? R.guigne.perte : R.guigne.renfort, o.t); }
      J.touche(s); const r = { reussi, avant, plus: o.plus, protege, brise }; J.ev(s, 'renfort', Object.assign({ objet: o }, r)); return Object.assign({ ok: true }, r);
    },
    /* jusqu'où va « Jusqu'à » : le prochain palier */
    cible: (o) => Rf.paliers.find((n) => n > o.plus) || Rf.max,
    /* ce que coûterait d'aller jusqu'à +N, en moyenne : on rejoue l'affaire 200 fois, à part */
    devis: (s, o, cible, protege) => {
      const al = J.rng(7), x = { slot: o.slot, t: o.t, plus: 0, echecs: 0 }, N = 200, r = { n: 0, or: 0, minerai: 0, composants: 0, noyaux: 0, eclats: 0 };
      for (let k = 0; k < N; k++) { x.plus = o.plus; x.echecs = o.echecs || 0; for (let g = 0; x.plus < cible && g < 300; g++) { const c = J.renfort.cout(s, x), p = J.renfort.perte(x); r.n++; for (const q of ['or', 'minerai', 'composants', 'noyaux']) r[q] += c[q]; if (protege) r.eclats += c.eclats; if (al() < J.renfort.chance(s, x)) { x.plus++; x.echecs = 0; } else { x.echecs++; if (!protege) x.plus -= p; } } }
      for (const q in r) r[q] = Math.ceil(r[q] / N); return r;
    },
    /* la résonance : ce que valent dix pièces portées, toutes à +6, +8… et ce qu'il manque pour la suivante */
    resonance: (pieces) => {
      let niveau = 0, bonus = 0; const l = Object.keys(Rf.resonance).map(Number), a = (n) => pieces.filter((o) => o.plus >= n).length, sur = D.corps.length; for (const n of l) if (a(n) >= sur) { niveau = n; bonus = Rf.resonance[n]; }
      const suite = l.find((n) => n > niveau); return { niveau, bonus, sur, suite: suite ? { niveau: suite, bonus: Rf.resonance[suite], n: a(suite) } : null };
    },
    /* ce qui reste d'un renfort en passant à un meilleur métal : deux niveaux de moins, sans jamais entamer les six premiers */
    passe: (plus) => (plus <= Rf.sur ? plus : Math.max(Rf.sur, plus - Rf.transmission)),
    /* la lumière de l'arme : 0 rien, puis 1 à 4 */
    lueur: (o) => (o ? Rf.lueurs.filter((n) => o.plus >= n).length : 0),
  };

  // ------------------------------------------------------------------ œuvres : refondre dans un meilleur métal, regraver une rune
  J.refonte = {
    cout: (o) => { const c = F.cout(o.slot, o.t + 1); return { minerai: c.minerai * 3, composants: c.composants * 2, noyaux: Math.max(1, c.noyaux), t: o.t + 1 }; },
    peut: (s, o) => {
      if (!o || o.q < 4) return non('qualite'); if (!F.connu(s, o.slot, o.famille, o.t + 1)) return non('plan'); const c = J.refonte.cout(o);
      if (J.lire(s.minerai, c.t) < c.minerai || J.lire(s.composants, c.t - 1) < c.composants || J.lire(s.noyaux, c.t - 1) < c.noyaux) return non('materiaux', { cout: c }); return { ok: true, cout: c };
    },
    faire: (s, id) => {
      const o = J.objet(s, id), r = J.refonte.peut(s, o); if (!r.ok) return r; const c = r.cout;
      J.ajoute(s.minerai, c.t, -c.minerai); J.ajoute(s.composants, c.t - 1, -c.composants); J.ajoute(s.noyaux, c.t - 1, -c.noyaux);
      o.t++; o.plus = J.renfort.passe(o.plus); o.echecs = 0; F.inscrire(s, o, true); J.touche(s); J.ev(s, 'refonte', { objet: o }); return { ok: true, objet: o };
    },
  };
  J.regraver = {
    cout: (o) => R.regraver * (o.t + 1),
    essayer: (s, id, i) => {
      const o = J.objet(s, id); if (!o || !o.runes[i]) return non('objet'); const c = J.regraver.cout(o); if (s.eclats < c) return non('eclats');
      const l = Object.keys(D.runes).filter((k) => D.runes[k].sur.includes(o.slot) && !o.runes.some((r) => r.id === k)); if (!l.length) return non('rien');
      s.eclats -= c; const r = { id: J.parmi(l), rang: J.h() < 0.15 ? Math.min(3, o.runes[i].rang + 1) : o.runes[i].rang }; s.grave = { id, i, rune: r }; /* gardée avec la partie : les éclats sont déjà payés */ return { ok: true, rune: r };
    },
    garder: (s, oui) => { const g = s.grave; s.grave = null; if (!g) return non('rien'); const o = J.objet(s, g.id); if (oui && o) { o.runes[g.i] = g.rune; J.touche(s); } return { ok: true }; },
  };
})(typeof window !== 'undefined' ? window : globalThis);
