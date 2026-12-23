/* Moteur, forge : plans, frappe, « encore un coup ? », trempe, renfort, refonte, vente, fonte. */
(function (root) {
  'use strict';
  const J = root.Jeu, D = J.D, R = J.R;
  const F = (J.forge = {});
  const non = (raison, plus) => Object.assign({ ok: false, raison }, plus);

  // ------------------------------------------------------------------ plans et coûts
  F.connu = (s, slot, famille, t) => !!s.plans[slot + t] && (slot !== 'arme' || !!s.familles[famille]);
  F.cout = (slot, t) => ({
    minerai: D.emplacements[slot].minerai * (R.cout.minerai[0] + R.cout.minerai[1] * t),
    composants: t < R.cout.composants.length ? R.cout.composants[t] : R.cout.composants[R.cout.composants.length - 1] + R.cout.composantsPlus * (t - R.cout.composants.length + 1),
    noyaux: t && slot === 'arme' ? 1 + Math.floor(t * R.cout.noyau) : 0,
  });
  F.manque = (s, p) => {
    const c = F.cout(p.slot, p.t), l = [];
    if (J.lire(s.minerai, p.t) < c.minerai) l.push({ type: 'minerai', i: p.t, a: Math.floor(J.lire(s.minerai, p.t)), besoin: c.minerai });
    let comp = c.composants;
    if (comp && J.lire(s.composants, p.t - 1) < comp + (p.cat === p.t - 1 ? D.catalyseurCout : 0)) l.push({ type: 'composants', i: p.t - 1, a: Math.floor(J.lire(s.composants, p.t - 1)), besoin: comp + (p.cat === p.t - 1 ? D.catalyseurCout : 0) });
    if (c.noyaux && J.lire(s.noyaux, p.t - 1) < c.noyaux) l.push({ type: 'noyaux', i: p.t - 1, a: Math.floor(J.lire(s.noyaux, p.t - 1)), besoin: c.noyaux });
    if (p.cat !== null && p.cat !== undefined && !(comp && p.cat === p.t - 1) && J.lire(s.composants, p.cat) < D.catalyseurCout) l.push({ type: 'composants', i: p.cat, a: Math.floor(J.lire(s.composants, p.cat)), besoin: D.catalyseurCout });
    return l;
  };
  F.catalyseursPour = (slot) => D.catalyseurs.map((r, z) => ({ zone: z, rune: r })).filter((c) => D.runes[c.rune].sur.includes(slot));
  F.chant = (p) => D.chants[p.slot === 'arme' ? p.famille : p.slot];
  F.fenetres = (s, p, assiste) => {
    const k = (D.chantFenetre[p.slot === 'arme' ? p.famille : p.slot] || 1) * (assiste ? 1.6 : 1), b = J.faveur(s, 'fenetre');
    return { parfait: (R.fenetres.parfait + b) * k, bien: (R.fenetres.bien + b) * k };
  };
  F.note = (s, p, ecart, assiste) => { const f = F.fenetres(s, p, assiste), e = Math.abs(ecart); return e <= f.parfait ? 2 : e <= f.bien ? 1 : 0; };
  F.talentMult = (s, t) => {
    const c = R.talentConseille, conseil = t < c.length ? c[t] : c[c.length - 1] + R.talentConseilleParMetal * (t - c.length + 1);
    return J.borne(Math.sqrt((20 + J.talent(s)) / (20 + conseil)), R.talentBornes[0], R.talentBornes[1]);
  };

  // ------------------------------------------------------------------ une pièce sur l'enclume
  F.commencer = (s, p) => {
    if (s.enclume && s.enclume.phase !== 'fini') return non('occupee');
    if (!p.exception && !F.connu(s, p.slot, p.famille, p.t)) return non('plan');
    if (s.objets.length >= R.sac) return non('sac');
    if (p.cat !== null && p.cat !== undefined && (!s.classe || !D.runes[D.catalyseurs[p.cat]].sur.includes(p.slot))) return non('catalyseur');
    if (!p.exception) {
      const m = F.manque(s, p); if (m.length) return non('materiaux', { manque: m });
      const c = F.cout(p.slot, p.t);
      J.ajoute(s.minerai, p.t, -c.minerai);
      if (c.composants) J.ajoute(s.composants, p.t - 1, -c.composants);
      if (c.noyaux) J.ajoute(s.noyaux, p.t - 1, -c.noyaux);
      if (p.cat !== null && p.cat !== undefined) J.ajoute(s.composants, p.cat, -D.catalyseurCout);
      s.dernierPlan = { slot: p.slot, famille: p.famille, t: p.t };
    }
    const ardent = !!p.ardent && s.ardents >= 1 && s.classe; if (ardent) s.ardents--;
    s.enclume = { slot: p.slot, famille: p.slot === 'arme' ? p.famille : undefined, t: p.t, cat: p.cat === undefined ? null : p.cat, ardent, exception: !!p.exception, phase: 'frappe', notes: [], precision: 0, q: 0, flammes: 0, flammesMax: 0, commande: p.commande || null };
    if (s.bonus) { if (s.bonus.chance && !p.exception && s.classe) { s.enclume.chance = s.bonus.chance.v; delete s.bonus.chance; } if (s.bonus.xp) { s.enclume.xp = s.bonus.xp.v; delete s.bonus.xp; } }
    J.ev(s, 'forge:debut', { plan: s.enclume });
    return { ok: true, enclume: s.enclume, chant: F.chant(s.enclume) };
  };
  F.finition = (s, i) => { // une pièce d'exception laissée par un apprenti : trois frappes, déjà Épique
    const e = s.exceptions[i]; if (!e) return non('rien');
    const r = F.commencer(s, { slot: e.slot, famille: e.famille, t: e.t, exception: true }); if (r.ok) s.exceptions.splice(i, 1);
    return r;
  };
  F.longueur = (s) => (s.enclume.exception ? 3 : F.chant(s.enclume).length);

  F.frapper = (s, note) => {
    const e = s.enclume; if (!e || e.phase !== 'frappe') return non('phase');
    e.notes.push(note); s.compteurs.frappes++; if (note === 2) s.compteurs.parfaits++; if (note === 0) { s.compteurs.rates++; F.guigne(s, R.guigne.rate, e.t); }
    const fini = e.notes.length >= F.longueur(s);
    J.ev(s, 'forge:frappe', { note, n: e.notes.length, fini });
    if (fini) {
      e.precision = e.notes.reduce((a, n) => a + R.note[n], 0) / e.notes.length;
      e.sansFaute = e.notes.every((n) => n === 2); if (e.sansFaute) s.compteurs.sansFaute++;
      if (e.exception) { e.q = 2; e.flammes = 2 + (e.sansFaute ? 1 : 0); }
      else if (!s.classe) { e.q = 0; e.flammes = 1; }
      else { e.q = e.precision >= 0.5 ? 1 : 0; e.flammes = R.flammes + (e.sansFaute ? 1 : 0) + (e.ardent ? R.ardent.flammes : 0) + J.arb(s, 'flamme'); }
      e.flammesMax = e.flammes; e.grace = J.stats(s).dons.maitre ? 1 : 0;
      e.phase = 'choix';
    }
    return { ok: true, fini, enclume: e };
  };
  F.plafond = (s) => (s.classe ? 5 : 1);
  F.chance = (s, note) => { // chance de monter d'un cran avec la prochaine flamme
    const e = s.enclume; if (!e || e.q >= F.plafond(s)) return 0;
    const k = R.precision[0] + R.precision[1] * e.precision;
    if (!s.classe) return J.borne(R.cranBrut * k + R.anneau[note], 0.05, 0.97);
    return J.borne(R.cran[e.q] * F.talentMult(s, e.t) * k + R.anneau[note] + (e.ardent ? R.ardent.chance : 0) + (e.chance || 0), 0.03, 0.97);
  };
  F.echelle = (s, p, precision) => { // la chance de passer chaque cran avec ce plan, avant même d'avoir commencé
    const k = R.precision[0] + R.precision[1] * (precision === undefined ? 0.85 : precision); if (!s.classe) return [J.borne(R.cranBrut * k, 0.05, 0.97), 0, 0, 0, 0];
    return R.cran.map((c) => J.borne(c * F.talentMult(s, p.t) * k + (p.ardent && s.ardents >= 1 ? R.ardent.chance : 0) + (s.bonus && s.bonus.chance ? s.bonus.chance.v : 0), 0.03, 0.97));
  };
  F.essai = (s, p, q) => { const o = { id: -1, slot: p.slot, famille: p.slot === 'arme' ? p.famille : undefined, t: p.t, q, plus: 0, runes: [], echecs: 0 }; return { objet: o, stat: J.stat(s, o), apercu: J.apercu(s, o) }; }; // ce que vaudrait une pièce de cette qualité
  F.peutForcer = (s) => { const e = s.enclume; return !!(e && e.phase === 'choix' && s.classe && s.coups > 0 && e.q < 4); };
  F.encore = (s, note, forcer) => {
    const e = s.enclume; if (!e || e.phase !== 'choix' || e.flammes <= 0 || e.q >= F.plafond(s)) return non('phase');
    let p = F.chance(s, note), force = false;
    if (forcer) { if (!F.peutForcer(s)) return non('sort'); s.coups--; p = 1; force = true; }
    e.flammes--; s.compteurs.frappes++; if (note === 2) s.compteurs.parfaits++; if (note === 0) s.compteurs.rates++;
    const reussi = J.h() < p, avant = e.q; let grace = false;
    if (reussi) e.q++;
    else if (s.classe && e.q > 0) { if (e.grace) { e.grace = 0; grace = true; } else e.q--; }
    if (e.flammes <= 0 || e.q >= F.plafond(s)) e.phase = 'trempe';
    J.ev(s, 'forge:encore', { reussi, avant, q: e.q, p, force, grace, note });
    return { ok: true, reussi, q: e.q, avant, grace, enclume: e };
  };
  F.runes = (slot, q, cat) => {
    const def = D.runesParQualite[q], n = Math.max(def[0], cat !== null && cat !== undefined ? 1 : 0), l = [];
    const rang = () => (def[0] ? 1 + J.tirage(def.slice(1)) : 1);
    if (cat !== null && cat !== undefined) l.push({ id: D.catalyseurs[cat], rang: rang() });
    const dispo = Object.keys(D.runes).filter((k) => D.runes[k].sur.includes(slot) && !l.some((r) => r.id === k));
    while (l.length < n && dispo.length) l.push({ id: dispo.splice(J.de(dispo.length), 1)[0], rang: rang() });
    return l;
  };
  F.creer = (s, p) => { const o = { id: s.prochain++, slot: p.slot, t: p.t, q: p.q, plus: p.plus || 0, runes: p.runes || [], echecs: 0, neuf: true, jour: J.jour(s) }; if (p.slot === 'arme') o.famille = p.famille || 'lame'; return o; };
  /* ce qui sort de ses mains, par emplacement, famille et métal, et les suites d'une même qualité : à la guilde, certains ne viennent que pour ça */
  function compter(c, o) { for (const k of [o.slot, o.famille, 'm' + o.t]) if (k) c['f-' + k] = (c['f-' + k] || 0) + 1; c.suiteN = c.suiteQ === o.q ? (c.suiteN || 0) + 1 : 1; c.suiteQ = o.q; c['suite' + o.q] = Math.max(c['suite' + o.q] || 0, c.suiteN); }
  F.inscrire = (s, o, main) => { // expérience, maîtrise du plan, livre des œuvres
    const cle = J.cle(o.slot, o.famille, o.t), av = J.etoiles(s, cle);
    s.maitrise[cle] = (s.maitrise[cle] || 0) + (main ? R.maitriseMain : 1);
    const ap = J.etoiles(s, cle); if (ap > av) { J.touche(s); J.ev(s, 'maitrise', { cle, etoiles: ap, slot: o.slot, famille: o.famille, t: o.t }); }
    if (main) { s.forges++; J.ajoute(s.parQualite, o.q, 1); const k = cle + ':' + o.q; if (!s.livre[k]) { s.livre[k] = 1; J.ev(s, 'livre', { cle, q: o.q }); } compter(s.compteurs, o); }
  };
  F.tremper = (s) => {
    const e = s.enclume; if (!e || (e.phase !== 'choix' && e.phase !== 'trempe')) return non('phase');
    const o = F.creer(s, { slot: e.slot, famille: e.famille, t: e.t, q: e.q, runes: F.runes(e.slot, e.q, e.cat) });
    const niv = J.niveau(s); s.xp += (e.t + 1) * (R.xp[0] + R.xp[1] * e.precision) * (1 + J.faveur(s, 'xp')) * (e.xp || 1);
    if (J.niveau(s) > niv) { J.touche(s); J.ev(s, 'niveau', { n: J.niveau(s) }); }
    F.inscrire(s, o, true); F.guigne(s, e.q === 0 ? R.guigne.normal : R.guigne.forge, e.t);
    s.objets.push(o); e.objet = o.id; e.mieux = J.mieux(s, o);
    if (e.q >= 4) { // l'enclume propose trois dons
      const l = Object.keys(D.dons).filter((k) => D.dons[k].sur.includes(o.slot)); const choix = [];
      while (choix.length < 3 && l.length) choix.push(l.splice(J.de(l.length), 1)[0]);
      e.dons = choix; e.phase = 'don'; o.nom = F.nomNeuf(s, o.slot);
    } else e.phase = 'fini';
    J.ev(s, 'forge:fini', { objet: o, mieux: e.mieux, premiere: s.parQualite[o.q] === 1 });
    return { ok: true, objet: o, enclume: e };
  };
  F.nomNeuf = (s, slot) => { const l = D.nomsOeuvres[slot], pris = s.objets.concat(J.guilde.portees(s)).map((o) => o.nom); const libres = l.filter((n) => !pris.includes(n)); return J.parmi(libres.length ? libres : l); };
  F.choisirDon = (s, id) => {
    const e = s.enclume; if (!e || e.phase !== 'don' || !e.dons.includes(id)) return non('phase');
    const o = J.objet(s, e.objet); if (o) o.don = id; e.phase = 'fini'; e.mieux = !!o && J.mieux(s, o); J.touche(s); J.ev(s, 'forge:don', { objet: o, don: id });
    return { ok: true, objet: o };
  };
  F.nommer = (s, id, nom) => { const o = J.objet(s, id); if (!o || o.q < 4) return non('objet'); nom = String(nom).replace(/[<>&"]/g, '').trim().slice(0, 18); if (!nom) return non('nom'); o.nom = nom; return { ok: true }; };
  F.ranger = (s) => { const e = s.enclume; if (!e) return non('rien'); if (e.phase === 'don') F.choisirDon(s, e.dons[0]); if (e.phase !== 'fini') return non('phase'); s.enclume = null; return { ok: true }; };

  // ------------------------------------------------------------------ guigne : la malchance se paie en coups du sort
  F.guigne = (s, n, t) => {
    if (t !== undefined && t < s.chasse.zoneMax - 1) n *= 0.25; // on ne force pas le destin avec du cuivre
    s.guigne = Math.min(R.guigne.max, s.guigne + n); if (s.guigne >= R.guigne.max && !s._muet) s.guilde.faits.guigne = R.guigne.max; // un coup du sort la remet aussitôt à zéro : on s'en souvient
    if (s.classe && s.guigne >= R.guigne.max && s.coups < R.coupsMax) { s.guigne = 0; s.coups++; J.ev(s, 'coupdusort', { n: s.coups }); }
  };

  // ------------------------------------------------------------------ forge en série
  F.peutSerie = (s, p) => s.classe && F.connu(s, p.slot, p.famille, p.t) && J.etoiles(s, J.cle(p.slot, p.famille, p.t)) >= 1;
  F.serie = (s, p, n) => {
    if (!F.peutSerie(s, p)) return non('serie');
    if (s.enclume && s.enclume.phase !== 'fini') return non('occupee');
    const l = []; let or = 0, vendus = 0;
    for (let i = 0; i < n; i++) {
      if (F.manque(s, { slot: p.slot, famille: p.famille, t: p.t, cat: null }).length) break;
      if (s.objets.length >= R.sac) break;
      const c = F.cout(p.slot, p.t); J.ajoute(s.minerai, p.t, -c.minerai); if (c.composants) J.ajoute(s.composants, p.t - 1, -c.composants); if (c.noyaux) J.ajoute(s.noyaux, p.t - 1, -c.noyaux);
      let q = 1; const k = R.precision[0] + R.precision[1] * R.serie.precision;
      q += J.h() < R.cran[1] * F.talentMult(s, p.t) * k ? 1 : J.h() < 0.4 ? -1 : 0;
      const o = F.creer(s, { slot: p.slot, famille: p.famille, t: p.t, q: Math.min(q, R.serie.max), runes: F.runes(p.slot, Math.min(q, R.serie.max), null) });
      s.xp += (p.t + 1) * 2; F.inscrire(s, o, true); s.objets.push(o);
      const attendue = s.commandes.some((c) => J.commandes.convient(s, c, o) && !s.objets.some((x) => x !== o && J.commandes.convient(s, c, x))); // un client l'attend, et le sac n'en a pas d'autre
      if (o.q <= s.options.venteAuto && !attendue && !J.mieux(s, o)) { or += J.vendre(s, [o.id]).or; vendus++; } else l.push(o);
    }
    J.ev(s, 'forge:serie', { objets: l, or, vendus });
    return { ok: l.length + vendus > 0, raison: 'materiaux', objets: l, or, vendus };
  };

  // ------------------------------------------------------------------ porter, vendre, fondre
  J.porter = (s, id) => {
    const o = J.objet(s, id); if (!o) return non('objet');
    if (s.porte[o.slot] === id) { return non('deja'); }
    const ancien = J.objet(s, s.porte[o.slot]), p = J.renfortTransmis(ancien, o); let transmis = 0;
    if (ancien && p > o.plus) { transmis = p; ancien.plus = o.plus; o.plus = p; o.echecs = 0; }
    s.porte[o.slot] = id; o.neuf = false; J.touche(s); J.ev(s, 'porter', { objet: o, ancien, transmis });
    return { ok: true, transmis, ancien };
  };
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
  const libre = (s, o) => o && !o.verrou && !D.ordre.some((k) => s.porte[k] === o.id) && !(s.enclume && s.enclume.objet === o.id && s.enclume.phase === 'don');
  J.libre = libre;
  const retire = (s, id) => { s.objets = s.objets.filter((o) => o.id !== id); };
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
    const a = s._annule; s._annule = null; if (!a) return non('rien'); if (s.or < a.or || s.eclats < a.eclats || a.minerai.some((n, i) => J.lire(s.minerai, i) < n)) return non('or'); if (s.objets.length + a.objets.length > R.sac) return non('sac');
    s.or -= a.or; s.compteurs.orGagne -= a.or; s.compteurs.orMain -= a.or; s.eclats -= a.eclats; a.minerai.forEach((n, i) => { if (n) J.ajoute(s.minerai, i, -n); }); if (a.or) s.compteurs.vendus -= a.objets.length; else s.compteurs.fondus -= a.objets.length; s.objets = s.objets.concat(a.objets); J.touche(s); return { ok: true, n: a.objets.length };
  };
  J.surplus = (s, qMax) => s.objets.filter((o) => libre(s, o) && o.q <= qMax && !o.nom && !J.mieux(s, o)).map((o) => o.id);
  J.verrouiller = (s, id) => { const o = J.objet(s, id); if (!o) return non('objet'); o.verrou = !o.verrou; return { ok: true, verrou: o.verrou }; };

  // ------------------------------------------------------------------ renfort
  const Rf = R.renfort;
  J.renfort = {
    ouvert: (s) => s.dette.etabli,
    cout: (s, o) => ({ or: Math.round(Rf.or[0] * Math.pow(Rf.or[1], o.t) * Math.pow(o.plus + 1, Rf.or[2])), minerai: (Rf.minerai[0] + Rf.minerai[1] * o.plus) * (1 + o.t), eclats: Rf.protection * (o.t + 1) }),
    chance: (s, o, note) => (o.plus >= Rf.max ? 0 : Math.min(1, Rf.chance[o.plus] + Rf.coup[note || 0] + o.echecs * Rf.acharnement)),
    perd: (o) => o.plus >= Rf.seuilPerte && o.plus !== Rf.palier,
    faire: (s, id, opt) => {
      opt = opt || {}; const o = J.objet(s, id); if (!o) return non('objet'); if (!s.dette.etabli) return non('ferme'); if (o.plus >= Rf.max) return non('max');
      const c = J.renfort.cout(s, o); if (s.or < c.or) return non('or', { manque: c.or - s.or }); if (J.lire(s.minerai, o.t) < c.minerai) return non('minerai', { manque: c.minerai - J.lire(s.minerai, o.t) });
      const protege = !!opt.protege && J.renfort.perd(o); if (protege && s.eclats < c.eclats) return non('eclats');
      let p = J.renfort.chance(s, o, opt.note); if (opt.forcer) { if (s.coups <= 0) return non('sort'); s.coups--; p = 1; }
      s.or -= c.or; J.ajoute(s.minerai, o.t, -c.minerai); if (protege) s.eclats -= c.eclats;
      const avant = o.plus, reussi = J.h() < p; s.compteurs.renforts++;
      if (reussi) { o.plus++; o.echecs = 0; } else { o.echecs++; s.compteurs.renfortsRates++; const perte = !protege && J.renfort.perd(o); if (perte) o.plus--; F.guigne(s, perte ? R.guigne.perte : R.guigne.renfort, o.t); }
      J.touche(s); J.ev(s, 'renfort', { objet: o, reussi, avant, plus: o.plus, protege });
      return { ok: true, reussi, avant, plus: o.plus, protege };
    },
    // enchaîne jusqu'à un niveau, tant qu'il reste de quoi payer (sans coup décisif)
    jusqua: (s, id, cible, orMax) => {
      let n = 0, depense = 0; const o = J.objet(s, id); if (!o) return non('objet'); const avant = o.plus;
      while (o.plus < cible && n < 200) { const c = J.renfort.cout(s, o); if (orMax !== undefined && depense + c.or > orMax) break; const r = J.renfort.faire(s, id); if (!r.ok) break; depense += c.or; n++; }
      return { ok: n > 0, n, depense, avant, plus: o.plus };
    },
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
      o.t++; o.plus = Math.max(0, o.plus - Rf.transmission); o.echecs = 0; F.inscrire(s, o, true); J.touche(s); J.ev(s, 'refonte', { objet: o }); return { ok: true, objet: o };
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
