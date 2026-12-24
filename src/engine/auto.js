/* Moteur, la forge automatique : un marteau qui frappe tout seul, ici ou pendant l'absence. Le joueur ne donne que des consignes : quoi forger, quoi garder, que faire du reste.
   Les apprentis (monde.js) fabriquent pour vendre ; ce marteau-ci fabrique pour Ilan et pour les siens.
   s.auto = { on, mode: 'mieux' (il choisit) | 'liste', liste: [plans], garde: la qualité à partir de laquelle on garde, reste: 'vendre' | 'fondre' | 'fusionner', equipe, reserve: les pièces que le maître pourra encore forger,
     av: où en est la pièce (0 à 1), tour, amel: { vitesse, economie, finesse }, belles: [pièces Légendaires ou mieux, que lui seul n'ose pas tremper], caisse: [pièces qui attendent d'être trois],
     bilan: { n, gardes, equipes, fusions, or, eclats, belles }, vus: [les dernières pièces qui comptent] } */
(function (root) {
  'use strict';
  const J = root.Jeu, D = J.D, R = J.R, F = J.forge, ev = J.ev, X = R.auto;
  const non = (raison, plus) => Object.assign({ ok: false, raison }, plus), bilanVide = () => ({ n: 0, gardes: 0, equipes: 0, fusions: 0, or: 0, eclats: 0, belles: 0 });
  const A = (J.auto = {
    neuf: () => ({ on: false, mode: 'mieux', liste: [], garde: 3, reste: 'vendre', equipe: true, reserve: 3, av: 0, tour: 0, amel: { vitesse: 0, economie: 0, finesse: 0 }, belles: [], caisse: [], bilan: bilanVide(), vus: [], deja: 0 }),
    ouverte: (s) => !!s.dette.atelier,
    ordre: ['vitesse', 'economie', 'finesse'], RESTES: ['vendre', 'fondre', 'fusionner'],
    restes: (s) => (J.creuset.ouvert(s) ? A.RESTES : A.RESTES.slice(0, 2)),
  });

  // ------------------------------------------------------------------ ce qu'il sait faire
  const niv = (s, k) => s.auto.amel[k] || 0, pas = (s, k) => niv(s, k) * X.amel[k].pas;
  A.cout = (s, k) => Math.round(X.amel[k].cout[0] * Math.pow(X.amel[k].cout[1], niv(s, k)));
  A.plein = (s, k) => niv(s, k) >= X.amel[k].max;
  A.ameliorer = (s, k) => { if (!X.amel[k] || !A.ouverte(s)) return non('ferme'); if (A.plein(s, k)) return non('max'); const c = A.cout(s, k); if (s.or < c) return non('or', { manque: c - s.or }); s.or -= c; s.auto.amel[k] = niv(s, k) + 1; s._autoC = null; ev(s, 'auto:niveau', { k, niv: niv(s, k) }); return { ok: true, niv: niv(s, k) }; };
  A.vitesse = (s) => 1 + pas(s, 'vitesse');
  A.economie = (s) => pas(s, 'economie');
  A.main = (s) => X.main + pas(s, 'finesse'); // 1 : il forge aussi bien que toi
  A.duree = (s, p) => (X.duree[0] * D.emplacements[p.slot].minerai * Math.pow(X.duree[1], p.t)) / A.vitesse(s);
  /* ni lingot ardent, ni coup du sort : ceux-là restent dans ta main. Et d'un métal dépassé, il ne tire jamais une légende */
  A.chances = (s, p) => { const l = F.chances(s, p, { bonus: A.main(s) - 1, brut: true }); if (p.t < s.chasse.zoneMax - 1) { l[3] += l[4] + l[5]; l[4] = l[5] = 0; } return l; };
  A.besoins = (s, p) => { const k = 1 - A.economie(s); return F.besoins(s, p).map((b) => (b.type === 'noyaux' ? b : Object.assign(b, { besoin: Math.max(1, Math.ceil(b.besoin * k)) }))); };
  /* il laisse au maître de quoi forger encore quelques pièces pareilles, et un noyau */
  const laisse = (s, b) => (!s.auto.reserve ? 0 : b.type === 'noyaux' ? 1 : s.auto.reserve * b.besoin);
  A.manque = (s, p) => A.besoins(s, p).filter((b) => J.lire(s[b.type], b.i) < b.besoin + laisse(s, b)).map((b) => Object.assign(b, { a: Math.floor(J.lire(s[b.type], b.i)), veut: b.besoin + laisse(s, b) }));
  A.sait = (s, p) => p.t <= s.chasse.zoneMax && F.connu(s, p.slot, p.famille, p.t) && (!p.ens || J.ensembles.connu(s, p.ens));
  const peut = (s, p) => A.sait(s, p) && !A.manque(s, p).length;
  /* combien de pièces pareilles la réserve permet */
  A.permis = (s, p) => (A.sait(s, p) ? A.besoins(s, p).reduce((n, b) => Math.min(n, Math.max(0, Math.floor((J.lire(s[b.type], b.i) - laisse(s, b)) / b.besoin))), Infinity) : 0);

  // ------------------------------------------------------------------ quoi forger ?
  const auMoins = (s, p, q) => A.chances(s, p).slice(q).reduce((a, x) => a + x, 0), POIDS = { arme: 1.6, armure: 1.3, casque: 1, anneau: 1 };
  /* pour Ilan : l'emplacement où une pièce de plus a le plus de chances de compter */
  function pourIlan(s) {
    let b = null; const fam = J.stats(s).famille;
    for (const slot of D.corps) {
      const o = J.objet(s, s.porte[slot]); if (o && (o.emb || o.verrou) && o.t >= s.chasse.zoneMax) continue; let p = null;
      for (let t = Math.min(s.chasse.zoneMax, 99); t >= Math.max(0, o ? o.t : 0, s.chasse.zoneMax - (o ? 1 : 3)); t--) { const x = { slot, famille: slot === 'arme' ? fam : undefined, t, cat: null }; if (peut(s, x)) { p = x; break; } } if (!p) continue;
      const v0 = o ? J.stat(s, o) : 0, ch = A.chances(s, p); let v = 0; for (let q = 0; q < 6; q++) if (ch[q]) { const x = J.stat(s, { slot, famille: p.famille, t: p.t, q, plus: o ? J.renfortTransmis(o, { plus: 0, t: p.t }) : 0 }); v += ch[q] * (o ? Math.max(0, Math.min(2, x / v0 - 1)) : 2); }
      v *= (POIDS[slot] || 0.6) * (o && o.ens && p.t <= o.t ? 0.2 : 1); if (v > X.seuil && (!b || v > b.v)) b = { v, p };
    }
    if (!b) return null; const l = J.ensembles.connus(s); if (l.length) { const c = F.conseil(s, b.p); if (c.ens && peut(s, Object.assign({}, b.p, { ens: c.ens }))) b.p.ens = c.ens; } return b.p;
  }
  /* pour apprendre : à défaut d'autre chose, la pièce du meilleur métal qu'il a le moins forgée. Jamais une qui coûte un noyau, ni un métal trop vieux : il attendra plutôt des matériaux */
  function pourLaMain(s) {
    for (let t = Math.min(s.chasse.zoneMax, 99); t >= Math.max(0, s.chasse.zoneMax - X.retard); t--) {
      let b = null; for (const slot of D.corps) for (const f of slot === 'arme' ? D.ordreFamilles.filter((x) => s.familles[x]) : [undefined]) { const p = { slot, famille: f, t, cat: null }; if (F.cout(slot, t).noyaux || !peut(s, p)) continue; const m = s.maitrise[J.cle(slot, f, t)] || 0; if (!b || m < b.m) b = { m, p }; } if (b) return b.p;
    } return null;
  }
  /* ceux qui attendent une pièce précise : à la porte de la guilde, ou au bout d'une quête de légende */
  const attentes = (s) => (J.guilde.fondee(s) ? s.guilde.porte.filter((c) => c.prix.t === 'piece').map((c) => ({ slot: c.prix.slot, famille: c.prix.famille, t: c.prix.m, q: c.prix.q, pour: 'porte', qui: c.id })).concat(J.quetes.liste(s).filter((id) => J.quetes.fiche(s, id).a === 1).map((id) => Object.assign(J.quetes.offrande(s, id), { pour: 'quete', qui: id }))) : []);
  const va = (x, o) => o.slot === x.slot && (x.slot !== 'arme' || o.famille === x.famille) && o.t >= x.t && o.q >= x.q;
  /* « Il choisit » : ce qu'un client attend, ce qui manque à Ilan, qui attend à la porte, les rêves de la guilde, les contrats du jour, les membres les moins bien équipés, puis de quoi se faire la main */
  A.choisir = (s) => {
    if (s.auto.mode === 'liste') { const l = s.auto.liste; for (let k = 0; k < l.length; k++) { const i = (s.auto.tour + k) % l.length; if (peut(s, l[i])) return { p: l[i], pour: 'liste', i }; } return null; }
    for (const c of s.commandes) { const p = { slot: c.slot, famille: c.famille, t: c.t, cat: null }; if (!J.commandes.candidats(s, c).length && !c.rune && peut(s, p) && auMoins(s, p, c.q) >= X.espoir) return { p, pour: 'commande', qui: c.client }; }
    const moi = pourIlan(s); if (moi) return { p: moi, pour: 'ilan' };
    for (const x of attentes(s)) { const p = { slot: x.slot, famille: x.famille, t: x.t, cat: null }; if (!s.objets.some((o) => va(x, o) && J.libre(s, o)) && peut(s, p) && auMoins(s, p, x.q) >= X.espoir) return { p, pour: x.pour, qui: x.qui }; }
    if (J.guilde.fondee(s)) { const r = J.guilde.reveur(s, (p, v) => peut(s, p) && auMoins(s, p, v.q) >= X.espoir); if (r) return { p: r.plan, pour: 'envie', qui: r.id }; }
    for (const c of J.contrats.liste(s)) if (!c.fait && J.contrats.pieces(s, c).length < c.n) for (const slot of c.slot === 'petite' ? D.petites : c.slot === 'tout' ? ['casque', 'anneau', 'armure'] : [c.slot]) for (let t = s.chasse.zoneMax; t >= c.t; t--) { const p = { slot, famille: slot === 'arme' ? J.stats(s).famille : undefined, t, cat: null }; if (peut(s, p) && auMoins(s, p, c.q) >= X.espoir) return { p, pour: 'contrat', qui: c.id }; }
    if (J.guilde.fondee(s)) { const d = J.guilde.demande(s, (p) => peut(s, p), s.classe ? 2 : 1); if (d) return { p: d.plan, pour: 'membre', qui: d.id }; }
    const p = pourLaMain(s); return p ? { p, pour: 'main' } : null;
  };
  /* le choix du moment, gardé quelques pièces : réfléchir coûte plus cher que frapper */
  A.prochain = (s) => {
    const c = s._autoC, cle = s.auto.mode + s.chasse.zoneMax + ':' + s.commandes.length + ':' + s.objets.length; if (c && c.cle === cle && (c.x ? c.reste > 0 && peut(s, c.x.p) : s.joue - c.t < 2 && s.joue >= c.t)) return c.x;
    const x = A.choisir(s); s._autoC = { cle, x, t: s.joue, reste: x ? (x.pour === 'liste' || x.pour === 'commande' ? 1 : 6) : 1 }; return x;
  };
  /* faute de mieux : ce qu'il ferait s'il avait de quoi, et ce qui lui manque */
  A.attend = (s) => {
    const l = s.auto.mode === 'liste' ? s.auto.liste : (() => { const r = []; for (let t = Math.min(s.chasse.zoneMax, 99); t >= 0 && !r.length; t--) for (const slot of D.ordre) { const p = { slot, famille: slot === 'arme' ? J.stats(s).famille : undefined, t, cat: null }; if (A.sait(s, p)) r.push(p); } return r; })();
    const p = l.filter((x) => A.sait(s, x)).sort((a, b) => A.manque(s, a).length - A.manque(s, b).length)[0]; return p ? { p, manque: A.manque(s, p) } : null;
  };

  // ------------------------------------------------------------------ que devient la pièce ?
  const note = (s, o, sort, qui) => { const l = s.auto.vus; l.unshift({ slot: o.slot, famille: o.famille, t: o.t, q: o.q, sort, qui }); if (l.length > X.vus) l.length = X.vus; };
  const oter = (s, o) => { J.gemmes.rendre(s, o); s.objets = s.objets.filter((x) => x !== o); };
  const attendue = (s, o) => s.commandes.some((c) => J.commandes.convient(s, c, o) && !s.objets.some((x) => x !== o && J.commandes.convient(s, c, x))) || J.contrats.liste(s).some((c) => !c.fait && J.contrats.convient(s, c, o) && s.objets.filter((x) => x !== o && x.q <= c.q + 1 && J.contrats.convient(s, c, x)).length < c.n) || attentes(s).some((x) => va(x, o) && !s.objets.some((y) => y !== o && va(x, y) && J.libre(s, y)));
  const place = (s) => J.sac.n(s) <= R.sac - X.marge;
  /* il habille Ilan sans jamais décider à sa place : ni une arme d'une autre famille, ni ce qui est verrouillé, nommé ou de légende */
  const habille = (s, o) => { const a = J.objet(s, s.porte[o.slot]); return !(J.combat.serieux && J.combat.serieux(s)) && (!a || !(a.verrou || a.emb || a.nom || (o.slot === 'arme' && a.famille !== o.famille))); };
  function defaire(s, o) { // le reste : vendu, fondu, ou mis de côté en attendant d'être trois
    const a = s.auto, b = a.bilan, m = a.reste === 'fusionner' && !J.creuset.ouvert(s) ? 'vendre' : a.reste;
    if (m === 'fusionner' && o.q < X.fusion) {
      oter(s, o); a.caisse.push(o); const l = a.caisse.filter((x) => x.t === o.t && x.q === o.q);
      if (l.length >= R.creuset.trio && s.eclats >= J.creuset.cout(o.q, o.t)) {
        a.caisse = a.caisse.filter((x) => !l.includes(x)); for (const x of l) s.objets.push(x); const r = J.creuset.fusionner(s, l.map((x) => x.id), null, true); if (r.ok) { b.fusions++; return ranger(s, r.objet, 1); } for (const x of l) { oter(s, x); a.caisse.push(x); }
      }
      while (a.caisse.length > X.caisse) { let k = 0; a.caisse.forEach((x, i) => { const y = a.caisse[k]; if (x.t * 6 + x.q * 4 < y.t * 6 + y.q * 4) k = i; }); fondre(s, a.caisse.splice(k, 1)[0]); } return 'caisse';
    }
    if (m === 'vendre') { const g = J.prix(s, o); oter(s, o); J.gagne(s, g, 'orMain'); s.compteurs.vendus++; b.or += g; return 'vendue'; }
    oter(s, o); return fondre(s, o);
  }
  function fondre(s, o) { const e = J.valeurEclats(o); s.eclats += e; s.auto.bilan.eclats += e; J.ajoute(s.minerai, o.t, Math.floor(F.cout(o.slot, o.t).minerai * R.fonteMinerai)); s.compteurs.fondus++; return 'fondue'; }
  function ranger(s, o, tour) { // o est dans le sac ; dit ce qu'elle est devenue
    const a = s.auto, b = a.bilan;
    if (J.mieux(s, o)) {
      if (a.equipe && habille(s, o)) { const r = J.porter(s, o.id); b.equipes++; note(s, o, 'ilan'); if (r.ancien) ranger(s, r.ancien, tour + 1); return 'ilan'; }
      if (J.sac.n(s) <= R.sac) { b.gardes++; note(s, o, 'sac'); return 'sac'; }
    }
    if (attendue(s, o) && J.sac.n(s) <= R.sac) { b.gardes++; return 'sac'; }
    if (a.equipe && tour < 8 && J.guilde.fondee(s)) { const x = J.guilde.preneur(s, o); if (x) { const r = J.guilde.equiper(s, x.id, x.i, o.id); if (r.ok) { b.equipes++; note(s, o, 'membre', x.id); if (r.ancien && J.libre(s, r.ancien) && !r.ancien.nom && !r.ancien.emb) ranger(s, r.ancien, tour + 1); return 'membre'; } } }
    if (o.q >= a.garde && place(s)) { b.gardes++; note(s, o, 'sac'); return 'sac'; }
    return defaire(s, o);
  }

  // ------------------------------------------------------------------ une pièce, de la braise au râtelier
  A.forger = (s, x) => {
    const a = s.auto, p = x.p; for (const b of A.besoins(s, p)) J.ajoute(s[b.type], b.i, -b.besoin);
    const l = A.chances(s, p); let h = J.h(), q = 0; while (q < 5 && h >= l[q]) h -= l[q++]; while (q && !l[q]) q--;
    a.bilan.n++; s.compteurs.auto = (s.compteurs.auto || 0) + 1; if (x.pour === 'liste') a.tour = (x.i + 1) % Math.max(1, a.liste.length); if (s._autoC) s._autoC.reste--;
    const niveau = J.niveau(s);
    if (q >= 4) { a.belles.push({ slot: p.slot, famille: p.slot === 'arme' ? p.famille : undefined, t: p.t, q, cat: p.cat == null ? null : p.cat, ens: p.ens || null, facon: p.facon || 'classique' }); a.bilan.belles++; note(s, { slot: p.slot, famille: p.famille, t: p.t, q }, 'belle'); ev(s, 'auto:belle', { plan: p, q, n: a.belles.length }); return { q, sort: 'belle' }; }
    const o = F.creer(s, { slot: p.slot, famille: p.famille, t: p.t, q, ens: p.ens, facon: p.facon, runes: F.runes(p.slot, q, p.cat) }); s.objets.push(o);
    s.xp += (p.t + 1) * R.xp * X.xp * (1 + J.faveur(s, 'xp')); if (J.niveau(s) > niveau) { J.touche(s); ev(s, 'niveau', { n: J.niveau(s) }); }
    F.inscrire(s, o, true); F.guigne(s, (q === 0 ? R.guigne.normal : R.guigne.forge) * X.guigne, p.t);
    const sort = ranger(s, o, 0); if (sort === 'ilan' || sort === 'membre') s._autoC = null; if (sort !== 'sac') o.neuf = false; ev(s, 'auto:piece', { objet: o, sort, pour: x.pour }); return { q, sort, objet: o };
  };
  /* le temps passe : rend le nombre de pièces sorties */
  A.avancer = (s, dt, max) => {
    const a = s.auto; if (!a || !a.on || !A.ouverte(s)) return 0; let t = dt, n = 0; max = max || 5;
    if (s._autoT > 0) { s._autoT -= dt; if (s._autoT > 0) return 0; } // il attend des matériaux : inutile de recompter à chaque instant
    while (t > 0 && n < max) {
      if (a.belles.length >= X.belles) { s._autoT = 2; s._autoR = 'belles'; break; }
      const x = A.prochain(s); if (!x) { s._autoT = 2; s._autoR = 'materiaux'; break; } s._autoR = null; const d = A.duree(s, x.p), reste = (1 - a.av) * d;
      if (t < reste) { a.av += t / d; break; } t -= reste; a.av = 0; A.forger(s, x); n++;
    }
    return n;
  };
  /* où il en est : { marche, raison, x: { p, pour, qui }, av, reste (secondes) } */
  A.etat = (s) => { const a = s.auto, x = a.belles.length >= X.belles ? null : A.prochain(s); return { marche: a.on && !!x, on: a.on, raison: a.belles.length >= X.belles ? 'belles' : x ? null : a.mode === 'liste' && !a.liste.length ? 'liste' : 'materiaux', x, av: a.av, duree: x ? A.duree(s, x.p) : 0, reste: x ? (1 - a.av) * A.duree(s, x.p) : 0 }; };

  // ------------------------------------------------------------------ les consignes
  A.lancer = (s, on) => { if (!A.ouverte(s)) return non('ferme'); const a = s.auto; a.on = on === undefined ? !a.on : !!on; s._autoC = null; s._autoT = 0; if (a.on) { a.bilan = bilanVide(); a.vus = []; a.av = 0; a.deja = 1; } ev(s, 'auto', { on: a.on }); return { ok: true, on: a.on }; };
  const pareil = (a, b) => a.slot === b.slot && (a.slot !== 'arme' || a.famille === b.famille) && a.t === b.t;
  A.suit = (s, p) => s.auto.mode === 'liste' && s.auto.liste.some((x) => pareil(x, p));
  A.ajouter = (s, p) => {
    if (!A.sait(s, p)) return non('plan'); const a = s.auto, x = { slot: p.slot, famille: p.slot === 'arme' ? p.famille : undefined, t: p.t, cat: s.classe && p.cat != null ? p.cat : null, ens: p.ens || null, facon: s.classe && D.facons[p.facon] ? p.facon : 'classique' }, i = a.liste.findIndex((y) => pareil(y, x)); s._autoC = null;
    if (i >= 0) a.liste[i] = x; else { if (a.liste.length >= X.liste) return non('liste'); a.liste.push(x); } a.mode = 'liste'; return { ok: true, n: a.liste.length };
  };
  A.oublier = (s, i) => { const a = s.auto; if (!a.liste[i]) return non('rien'); a.liste.splice(i, 1); a.tour = 0; s._autoC = null; if (!a.liste.length) a.mode = 'mieux'; return { ok: true }; };
  A.regler = (s, k, v) => { const a = s.auto; if (k === 'mode') { if (!['mieux', 'liste'].includes(v)) return non('rien'); a.mode = v; } else if (k === 'garde') a.garde = J.borne(Math.floor(+v), 0, 4); else if (k === 'reste') { if (!A.restes(s).includes(v)) return non('rien'); a.reste = v; if (v !== 'fusionner') vider(s); } else if (k === 'equipe') a.equipe = v === undefined ? !a.equipe : !!v; else if (k === 'reserve') { if (!X.reserves.includes(+v)) return non('rien'); a.reserve = +v; } else return non('rien'); s._autoC = null; s._autoT = 0; return { ok: true }; };
  function vider(s) { const l = s.auto.caisse; s.auto.caisse = []; for (const o of l) { s.objets.push(o); defaire(s, o); } } // les pièces mises de côté suivent la nouvelle consigne
  /* une Légendaire l'attend : le maître la reprend sur l'enclume, et la trempe */
  A.reprendre = (s, i) => {
    const b = s.auto.belles[i]; if (!b) return non('rien'); if (s.enclume && s.enclume.phase !== 'fini') return non('occupee'); if (J.sac.plein(s)) return non('sac'); s.auto.belles.splice(i, 1);
    s.enclume = { slot: b.slot, famille: b.famille, t: b.t, cat: b.cat, ens: b.ens, facon: b.facon, ardent: false, exception: false, phase: 'trempe', notes: [], q: b.q, commande: null }; return { ok: true, enclume: s.enclume };
  };

  // ------------------------------------------------------------------ sauvegarde
  A.relire = (s, piece) => {
    const a = s.auto = Object.assign(A.neuf(), s.auto && typeof s.auto === 'object' && !Array.isArray(s.auto) ? s.auto : null), ent = (x, m, d) => (typeof x === 'number' && isFinite(x) ? J.borne(Math.floor(x), 0, m) : d || 0);
    const plan = (p) => p && D.emplacements[p.slot] && (p.slot !== 'arme' || D.familles[p.famille]) && typeof p.t === 'number' && p.t >= 0 ? { slot: p.slot, famille: p.slot === 'arme' ? p.famille : undefined, t: Math.floor(p.t), cat: D.catalyseurs[p.cat] ? p.cat : null, ens: D.ensembles[p.ens] ? p.ens : null, facon: D.facons[p.facon] ? p.facon : 'classique' } : null, liste = (l) => (Array.isArray(l) ? l : []);
    a.on = !!a.on; a.liste = liste(a.liste).map(plan).filter(Boolean).slice(0, X.liste); a.mode = a.mode === 'liste' && a.liste.length ? 'liste' : 'mieux'; a.garde = ent(a.garde, 4, 3); if (!A.RESTES.includes(a.reste)) a.reste = 'vendre'; a.equipe = a.equipe !== false; if (!X.reserves.includes(a.reserve)) a.reserve = 3; a.av = typeof a.av === 'number' && a.av >= 0 && a.av < 1 ? a.av : 0; a.tour = ent(a.tour, X.liste - 1); a.deja = a.deja ? 1 : 0;
    const m = a.amel && typeof a.amel === 'object' ? a.amel : {}; a.amel = {}; for (const k of A.ordre) a.amel[k] = ent(m[k], X.amel[k].max); const b = a.bilan && typeof a.bilan === 'object' ? a.bilan : {}; a.bilan = bilanVide(); for (const k in a.bilan) a.bilan[k] = ent(b[k], 1e15);
    a.belles = liste(a.belles).map((x) => { const p = plan(x); return p && x.q >= 4 && x.q <= 5 ? Object.assign(p, { q: Math.floor(x.q) }) : null; }).filter(Boolean).slice(0, X.belles); a.caisse = liste(a.caisse).map(piece).filter((o) => o && !o.emb).slice(0, X.caisse);
    a.vus = liste(a.vus).map((x) => { const p = plan(x); return p ? { slot: p.slot, famille: p.famille, t: p.t, q: ent(x.q, 5), sort: ['ilan', 'membre', 'sac', 'belle'].includes(x.sort) ? x.sort : 'sac', qui: typeof x.qui === 'string' ? x.qui : undefined } : null; }).filter(Boolean).slice(0, X.vus);
  };
  A.renaitre = (n, s) => { n.auto = Object.assign(A.neuf(), s.auto, { belles: [], caisse: [], liste: [], mode: 'mieux', av: 0, bilan: bilanVide(), vus: [] }); }; // le marteau et ses réglages restent ; ce qu'il a forgé part au feu avec le reste
})(typeof window !== 'undefined' ? window : globalThis);
