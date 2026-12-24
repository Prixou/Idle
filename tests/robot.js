/* Un joueur simulé : il forge, chasse, livre, améliore, avec les gestes et les lenteurs d'une vraie personne. */
'use strict';
const J = require('./moteur.js');
const { D, R, forge: F, combat: C } = J;
const MULT = R.qualite, DEBUT = new Date(2026, 0, 5, 8).getTime(); // un lundi matin, à l'heure d'ici : la guilde regarde le calendrier

class Robot {
  constructor(graine, opt) {
    this.o = Object.assign({ paradeP: 0.4, paradeB: 0.4, renaissance: true, patience: 3 }, opt);
    J.semer(graine); this.s = J.nouvelle(DEBUT); this.t = 0; this.actif = 0; this.occupe = 0; this.journal = []; this.vus = {}; this.sessions = []; C.direct = true;
  }
  tenue() { const st = J.stats(this.s); return D.ordre.map((k) => (st.eq[k] ? st.eq[k].t + 1 + 'NREULM'[st.eq[k].q] + '+' + st.eq[k].plus : '-')).join(' '); }
  dit(x) { this.journal.push({ j: this.t / 86400, a: this.actif / 60, vie: this.s.vie, x }); }
  evenements() {
    const s = this.s;
    for (const e of J.evenements(s)) {
      const cle = e.type + (e.id || e.k || e.cle || '') + (e.zone === undefined ? '' : e.zone); if (this.ses) this.ses.ev[e.type] = (this.ses.ev[e.type] || 0) + 1;
      if (e.type === 'boss:fin' && e.gagne && e.premiere) this.dit(`BOSS ${e.zone + 1} vaincu en ${e.bilan.duree.toFixed(0)} s (puissance ${J.puissance(s)}) ${this.tenue()}`);
      if (e.type === 'boss:fin' && !e.gagne) { this.echec = J.puissance(s); this.echecs = (this.echecs || 0) + 1; }
      if (e.type === 'duel:fin' && !e.gagne) { if (e.rival && e.rival.legende) { (this.echecL = this.echecL || {})[e.rival.id] = J.puissance(s); this.dit(`duel perdu contre ${e.rival.id} (reste ${(100 * e.reste).toFixed(0)} %)`); } else this.echecDuel = J.puissance(s); }
      if (e.type === 'quete:gagnee') { this.legendes = (this.legendes || 0) + 1; this.dit(`LÉGENDE ${e.id} (${D.recrue[e.id].r === 5 ? 'Divin' : 'Légendaire'}) rejoint la guilde`); } if (e.type === 'quete:ouverte' || e.type === 'quete:acte') this.dit(`quête ${e.id} : ${e.acte === 1 ? 'épreuve réussie' : e.acte === 2 ? 'pièce offerte' : 'ouverte par ' + e.via}`);
      if (['scelle', 'classe', 'renaissance', 'rang', 'avantposte', 'client'].includes(e.type) && !this.vus[cle + s.vie]) { this.vus[cle + s.vie] = 1; this.dit(e.type + ' ' + (e.k || (e.rival && e.rival.nom) || e.client || (e.zone !== undefined ? 'zone ' + (e.zone + 1) : ''))); }
      if (e.type === 'forge:fini' && e.objet.q >= 4 && e.premiere) this.dit(`premier ${D.qualites[e.objet.q].nom}`);
      if (e.type === 'scene') { this.occupe += 5; J.histoire.lire(s, e.id); }
    }
  }
  passe(dt) { // le temps s'écoule, le joueur pare s'il y a un boss
    const s = this.s; let r = dt;
    while (r > 0) {
      const d = Math.min(r, 0.25); J.avancer(s, d); this.t += d; s.vu = DEBUT + this.t * 1000; this.actif += d; r -= d; const c = s._c;
      if (c && c.boss && c.phase === 'combat') {
        if (c.boss.charge) for (const x of c.boss.charge.temps) if (x.note === null && !x.prevu && c.horloge >= x.a - 0.3) { x.prevu = 1; const a = J.h(); const e = a < this.o.paradeP ? 0.05 : a < this.o.paradeP + this.o.paradeB ? 0.18 : 0.4; if (x.genre === 'feinte') { if (J.h() < 0.25) C.parer(s, x.a - c.horloge); } else if (e < 0.4) C.parer(s, x.a - c.horloge - e); }
        if (c.boss && c.boss.rupture > 0 && c.boss.lames) for (const l of c.boss.lames) if (l.note === null && c.horloge >= l.a - 0.2) C.parer(s, l.a - c.horloge + (J.h() < 0.6 ? 0.02 : 0.12));
        if (c.h.ferveur >= 100 && c.boss && (c.boss.rupture > 0 || J.h() < 0.02)) C.technique(s);
      }
    }
    this.evenements();
  }
  forger(p) { // une pièce : un clic, une seconde de marteau, le temps de regarder
    const s = this.s, ardent = s.ardents >= 1 && p.t >= s.chasse.zoneMax - 1, ens = this.ensemble(p), q = Object.assign({ ardent }, p, ens ? { ens } : null), r = F.commencer(s, F.manque(s, q).length ? Object.assign({ ardent }, p) : q); if (!r.ok) return null; return this.finir();
  }
  /* une vraie personne suit une idée : d'abord tenir, puis frapper, puis abattre les gardiens */
  ensemble(p) { const s = this.s; if (p.t < s.chasse.zoneMax - 1) return null; return ['serment', 'meute', 'carrier'].find((k) => J.ensembles.connu(s, k)) || null; }
  sertir() { const s = this.s; if (!s.classe || this.t - (this.gemme || 0) < 120 || !J.gemmes.total(s)) return false; this.gemme = this.t; let n = 0; for (const id of D.ordreGemmes) for (let r = 1; r < 5; r++) if (J.gemmes.nb(s, id, r) > 5) J.gemmes.fusion(s, id, r); for (const o of J.portes(s)) if (J.gemmes.auMieux(s, o.id).ok) n++; this.occupe += 2 * n; return n > 0; }
  /* le Creuset, un tour toutes les cinq minutes : les contrats, la fusion d'un clic, une arme de légende dès qu'elle est prête, et le repas de celle qu'il porte */
  creuset() {
    const s = this.s, K = J.creuset; if (this.o.creuset === false || !K.ouvert(s) || this.t - (this.feu || 0) < 300 || C.serieux(s)) return false; this.feu = this.t; let t = 0;
    J.contrats.liste(s).forEach((c, i) => { if (!c.fait && J.contrats.remplir(s, i).ok) { t += 3; this.contrats = (this.contrats || 0) + 1; } });
    for (const id of D.ordreEmblemes) if (K.etat(s, id).etat === 'prete' && K.forger(s, id).ok) { t += 10; this.dit(`ARME ${D.emblemes[id].nom} (${K.nb(s)})`); this.porteMieux(); }
    const r = K.toutFusionner(s, 2); if (r.ok) { t += 5; this.fusions = (this.fusions || 0) + r.n; } for (const l of K.lots(s)) if (l.q === 3 && l.n && s.eclats >= l.cout) { const p = l.pieces.filter((o) => !J.mieux(s, o)).slice(0, 3); if (p.length === 3 && K.fusionner(s, p.map((o) => o.id)).ok) { t += 6; this.fusions = (this.fusions || 0) + 1; } }
    const a = J.objet(s, s.porte.arme), x = a && a.emb ? a : s.objets.find((o) => o.emb); if (x && s.objets.length > 24) { const m = K.repas(s, x.emb, 1); if (m.length && K.nourrir(s, x.emb, m).ok) t += 4; } if (x && x.t < s.chasse.zoneMax && K.reforger(s, x.emb).ok) t += 4;
    this.occupe += t; return t > 0;
  }
  /* une arme de légende dont il ne manque que des pièces : il les forge, une par une */
  /* la forge automatique : lancée une fois pour toutes, un regard toutes les cinq minutes */
  auto() {
    const s = this.s, A = J.auto; if (this.o.auto === false || !A.ouverte(s)) return false; if (!s.auto.on) { A.lancer(s, true); this.occupe += 3; return true; }
    if (s.auto.belles.length && !s.enclume && A.reprendre(s, 0).ok) { this.finir(); this.dit('AUTO : une ' + 'Légendaire'); return true; }
    if (this.t - (this.machine || 0) < 300) return false; this.machine = this.t; let n = 0; if (J.creuset.ouvert(s) && s.auto.reste === 'vendre') A.regler(s, 'reste', this.o.reste || 'fusionner'); for (const k of A.ordre) if (!A.plein(s, k) && A.cout(s, k) < s.or * 0.1 && A.ameliorer(s, k).ok) n++; this.occupe += n; return n > 0;
  }
  viser() {
    const s = this.s, K = J.creuset; if (this.o.creuset === false || !K.ouvert(s) || J.sac.n(s) > 40 || this.t - (this.vise || 0) < 25) return null; this.vise = this.t; let b = null;
    for (const id of D.ordreEmblemes) { const e = K.etat(s, id); if (e.etat !== 'connue' || e.besoins.some((x) => x.a < x.n && !x.pieces)) continue; const m = e.besoins.filter((x) => x.a < x.n).reduce((a, x) => a + (x.n - x.a) * (1 + x.q), 0); if (!b || m < b.m) b = { m, id, l: e.besoins.filter((x) => x.a < x.n) }; } if (!b) return null;
    const x = b.l[0], slot = x.type === 'base' ? 'arme' : x.slot === 'tout' ? 'casque' : x.slot, famille = slot === 'arme' ? D.emblemes[b.id].fam : undefined; for (let t = Math.max(x.t || 0, s.chasse.zoneMax - 1); t >= (x.t || 0); t--) { const p = { slot, famille, t }; if (F.connu(s, slot, famille, t) && !F.manque(s, p).length) return p; } return null;
  }
  finir() {
    const s = this.s; let t = 1; while (s.enclume.phase === 'frappe') F.frapper(s);
    const o = F.tremper(s).objet; if (s.enclume.phase === 'don') { F.choisirDon(s, s.enclume.dons[0]); t += 6; } F.ranger(s); this.occupe += t + 2.5; if (this.ses) this.ses.forges++; return o;
  }
  porteMieux() { const s = this.s; for (const o of s.objets) if (J.mieux(s, o)) { if (this.vain) this.vain[o.slot + o.t] = 0; J.porter(s, o.id); this.occupe += 2; return true; } return false; }
  trier() { const s = this.s; if (J.sac.n(s) > (s.classe ? 36 : 18)) { const l = J.surplus(s, 5).filter((id) => { const o = J.objet(s, id); return !s.commandes.some((c) => J.commandes.convient(s, c, o)); }); J.vendre(s, l); this.occupe += 3; return true; } return false; }
  guilde() { // comme une vraie personne : ouvrir ce qui attend, équiper d'un geste, renvoyer tout le monde
    const s = this.s, U = J.guilde, X = J.missions; if (!U.fondee(s)) { if (this.o.guilde === false || !s.histoire.faits.fondation || !U.fonder(s, 'Les Essais', [1, 2, 3, 4]).ok) return false; this.occupe += 25; this.dit('GUILDE fondée'); return true; }
    const lu = X.rentres && X.rentres(s)[0]; if (lu) { X.ouvrir(s, lu.id); this.occupe += 8; return true; }
    const c = U.porte(s).find((x) => x.peut && (x.prix.t !== 'or' || x.prix.n < s.or * 0.5) && !(x.prix.t === 'piece' && J.mieux(s, x.objets[0]))); if (c && U.recruter(s, c.id).ok) { this.occupe += 6; this.recrues = (this.recrues || 0) + 1; return true; }
    const A = J.appel; if (this.o.appel !== false && A.ouvert(s)) { if (A.lauriers(s) >= D.appel.lauriers.prix) { const id = A.heros().find((x) => !U.est(s, x) && !J.quetes.ouverte(s, x)); if (id && A.choisir(s, id).ok) { this.occupe += 12; return true; } } if (A.peut(s, D.appel.lot)) { const g = A.genres[s.guilde.appel.n / 10 & 1]; A.tirer(s, g, D.appel.lot); this.occupe += 16; this.appels = (this.appels || 0) + D.appel.lot; return true; } }
    if (this.o.quetes !== false && this.t - (this.legende || 0) > 60 && !C.serieux(s)) { // les quêtes de légende : offrir la pièce, puis se battre dès que l'on a ses chances
      this.legende = this.t; const Q = J.quetes; for (const id of Q.liste(s)) { const q = Q.fiche(s, id); if (q.a === 1 && Q.offrir(s, id).ok) { this.occupe += 5; return true; } if (q.a === 2 && J.puissance(s) > ((this.echecL || {})[id] || 0) * 1.05 && Q.pret(s, id) > 0.5 && Q.defier(s, id).ok) { this.occupe += 5; return true; } }
    }
    if (this.t - (this.habille || 0) > 45) { this.habille = this.t; if (U.toutAuMieux(s).ok) { this.occupe += 4; return true; } }
    if (s.equipe.length < J.equipe.max(s) && !C.serieux(s)) { const id = U.plusFort(s); if (id && J.equipe.basculer(s, id).ok) { this.occupe += 3; return true; } }
    if (X.tableau && X.encours(s).length < X.places(s) && this.t - (this.cherche || 0) > 20 && U.libres(s).length) { // la plus longue que l'on ait de bonnes chances de réussir
      let b = null; for (const m of X.tableau(s).concat(X.sieges(s).filter((x) => x.etat === 'ouvert').map((x) => x.mission))) { const ids = m && X.conseil(s, m); if (!ids || !ids.length) continue; const k = X.calcul(s, m, ids), v = k.chances * Math.sqrt(m.d) * (m.jour ? 2 : 1); if (k.chances > 0.45 && (!b || v > b.v)) b = { m, ids, v }; }
      if (b && X.partir(s, b.m, b.ids).ok) { this.occupe += 6; return true; } this.cherche = this.t;
    } return false;
  }
  decide() {
    const s = this.s, z = s.chasse.zoneMax, q = s.chasse; const vend = (o) => { if (o && !(s.classe && this.o.creuset !== false && J.sac.n(s) < 36) && J.libre(s, o) && !J.mieux(s, o) && !s.commandes.some((c) => J.commandes.convient(s, c, o)) && !J.guilde.preneurs(s).length) J.vendre(s, [o.id]); };
    if (s.enclume) return void this.finir(); if (s.visite.file.length) { const id = s.visite.file[0]; let r = J.visites.repondre(s, id, 0, 8); if (!r.ok) r = J.visites.repondre(s, id, 1); if (!r.ok) s.visite.file.shift(); this.occupe += 4; return; }
    if (!q.ouverte) { if (this.porteMieux()) return; if (J.lire(s.minerai, 0) < 6) { J.mine.piocher(s, 0); this.occupe += 0.7; return; } this.forger({ slot: 'arme', famille: 'lame', t: 0 }); return; }
    if (this.porteMieux() || this.sertir() || this.creuset() || this.auto() || this.guilde() || this.trier()) return;
    for (const k of ['etabli', 'comptoir', 'atelier']) if (!s.dette[k] && s.or >= R.dette[k]) { J.dette.payer(s, k); this.occupe += 5; return; }
    if (s.exceptions.length) { F.finition(s, 0); this.finir(); return; }
    for (const c of s.commandes) { const l = J.commandes.candidats(s, c); if (l.length) { J.commandes.livrer(s, c.id, l[0].id); this.occupe += 4; return; } }
    if (!J.guilde.fondee(s) && s.equipe.length < 2 && !C.serieux(s)) for (const id of D.ordreClients) if (J.equipe.peut(s, id) && !s.equipe.includes(id)) { J.equipe.basculer(s, id); this.occupe += 2; return; }
    if (C.serieux(s)) { this.occupe += 1; return; }
    if (C.porteOuverte(s, z) && !J.lire(q.boss, z) && C.pretBoss(s, z) > (this.o.audace || 0.65) && J.puissance(s) > (this.echec || 0) * 1.04) { this.echec = 0; C.defier(s, z); this.occupe += 3; return; }
    const r = J.duels.ouvert(s) && J.duels.prochain(s); if (r && J.duels.peut(s, r) && C.pretRival(s, r) > 0.7 && J.puissance(s) > (this.echecDuel || 0) * 1.05) { J.duels.defier(s); this.occupe += 3; return; }
    if (q.zone < z && !J.lire(q.boss, z) && C.pretBoss(s, z) >= 0.9) { C.aller(s, z); this.occupe += 1.5; return; } // prêt pour le gardien : inutile de traîner en bas
    // forger pour soi, pour une commande, pour vendre
    const st = J.stats(s), chance = (o, slot, t) => { if (!o || o.t < t) return 1; const v = J.base(slot, o.t) * MULT[o.q]; const p = s.classe ? [0.15, 0.1, 0.35, 0.3, 0.09, 0.01] : [0.45, 0.55, 0, 0, 0, 0]; let c = 0; for (let k = 0; k < 6; k++) if (J.base(slot, t) * MULT[k] > v) c += p[k]; return c; };
    let best = null; for (const slot of [...D.ordre, ...D.petites]) for (let t = z; t >= Math.max(0, z - 1); t--) { const fam = slot === 'arme' ? st.famille : undefined; if (!F.connu(s, slot, fam, t) || F.manque(s, { slot, t }).length) continue; const p = st.eq[slot], c = chance(p, slot, t) * (p && p.ens && p.t >= t ? 0.1 : 1) * ((this.vain || {})[slot + t] > 12 ? 0.1 : 1); /* douze essais pour rien : on passe à autre chose. Et une pièce d'ensemble vaut plus que sa qualité */ if (c > 0.12 && (!best || c > best.c + (D.petites.includes(slot) ? 0.2 : 0))) best = { c, slot, famille: fam, t }; break; }
    if (best) { const k = best.slot + best.t; this.vain = this.vain || {}; this.vain[k] = (this.vain[k] || 0) + 1; vend(this.forger(best)); return; }
    const moi = D.ordre.some((slot) => { const o = st.eq[slot]; return (!o || o.t < z) && F.connu(s, slot, st.famille, z) && F.manque(s, { slot, t: z }).some((x) => x.type === 'composants'); }); // de quoi s'habiller d'abord
    for (const c of s.commandes) if (!(moi && c.t === z) && F.connu(s, c.slot, c.famille, c.t) && !F.manque(s, { slot: c.slot, t: c.t }).length) { this.forger({ slot: c.slot, famille: c.famille, t: c.t }); return; }
    { const pret = (p) => F.connu(s, p.slot, p.famille, p.t) && !F.manque(s, p).length, x = J.guilde.porte(s).map((c) => c.prix).filter((p) => p.t === 'piece').map((p) => ({ slot: p.slot, famille: p.famille, t: p.m })).find(pret) || (J.guilde.reveur(s, pret) || {}).plan || J.quetes.liste(s).filter((id) => J.quetes.fiche(s, id).a === 1).map((id) => J.quetes.offrande(s, id)).find(pret); if (x && s.objets.length < 30 && (this.pour = (this.pour || 0) + 1) % 3) { this.forger({ slot: x.slot, famille: x.famille, t: x.t }); return; } } // pour qui attend à la porte, ou en rêve ; une fois sur trois, on pense d'abord à soi
    { const p = this.viser(); if (p) { this.forger(p); return; } }
    if (this.achats()) return;
    if (!s.dette.atelier && !F.manque(s, { slot: 'arme', t: 0 }).length) { vend(this.forger({ slot: 'arme', famille: 'lame', t: 0 })); return; }
    // chercher ce qui manque
    if (z > 0 && !C.serieux(s)) { let veut = z; for (const slot of D.corps) { if (D.petites.includes(slot) && !C.porteOuverte(s, z)) continue; // une petite pièce ne vaut pas de redescendre, sauf devant le gardien
      const o = st.eq[slot]; if (o && o.t >= z && !(C.porteOuverte(s, z) && !o.ens && o.q < (s.classe ? 2 : 1))) continue; const m = F.connu(s, slot, st.famille, z) ? F.manque(s, { slot, t: z }) : []; if (m.some((x) => x.type === 'composants')) veut = z - 1; if (m.some((x) => x.type === 'noyaux') && F.connu(s, 'arme', st.famille, z)) { if (C.pretBoss(s, z - 1) > 1) { C.defier(s, z - 1); this.occupe += 3; return; } } }
      if (veut === z && !J.lire(q.boss, z)) for (const { peut, prix: p } of J.guilde.porte(s)) { if (peut || p.t !== 'piece' || !F.connu(s, p.slot, p.famille, p.m)) continue; const l = F.manque(s, { slot: p.slot, t: p.m }), c = l.find((x) => x.type === 'composants'), n = l.find((x) => x.type === 'noyaux'); if (c) veut = c.i; else if (n && C.pretBoss(s, n.i) > 1) { C.defier(s, n.i); this.occupe += 3; return; } if (c) break; } // pour quelqu'un qui attend devant la porte
      if (q.zone !== veut) { C.aller(s, veut); this.occupe += 1.5; return; } }
    const besoin = D.ordre.map((slot) => { const o = st.eq[slot]; const t = o && o.t >= z ? null : z; return t; }).find((t) => t !== null); const tm = besoin === undefined ? z : besoin; J.mine.piocher(s, tm); this.occupe += 0.35;
  }
  achats() {
    const s = this.s, z = s.chasse.zoneMax;
    if (s.dette.etabli) for (const o of J.portes(s)) { if (o.plus >= (o.t < z ? 6 : s.eclats > 400 * (o.t + 1) ? 12 : 9)) continue; const c = J.renfort.cout(s, o), opt = { protege: J.renfort.perte(o) > 0 && (o.plus >= 10 || s.eclats > 40 * c.eclats) }; if (c.or < s.or * (s.dette.atelier ? 0.3 : 0.12) && !J.renfort.manque(s, o, opt)) { J.renfort.faire(s, o.id, opt); this.occupe += o.plus < 6 ? 0.8 : 1.4; return true; } }
    if (!s.dette.atelier) return false; if (s.etablis.length < J.atelier.max(s) && s.or >= J.atelier.coutEtabli(s)) { J.atelier.ouvrirEtabli(s); this.occupe += 1.5; return true; }
    for (let t = z; t >= Math.max(0, z - 1); t--) if (J.lire(s.mineurs, t) < 4 && J.mine.cout(s, t) < s.or * 0.6) { J.mine.embaucher(s, t); this.occupe += 0.8; return true; }
    if (z >= 2 && s.etablis.length >= 2 && this.o.postes !== false) { const i = s.etablis.length - 1, e = s.etablis[i]; if (e.poste === undefined) for (let k = 0; k < z; k++) if (!C.tenue(s, k)) { J.atelier.affecter(s, i, { poste: k }); this.occupe += 2; return true; } }
    const r0 = J.atelier.revenu(s); let b = null; const essai = (cout, faire, defaire, poids) => { if (cout > s.or) return; faire(); s._plan = null; s._prix = null; const g = (J.atelier.revenu(s) - r0) * (poids || 1); defaire(); s._plan = null; s._prix = null; const v = g / cout; if (v > 0 && (!b || v > b.v)) b = { v, cout, faire }; };
    s.etablis.forEach((e, i) => essai(J.atelier.cout(s, i), () => e.niv++, () => e.niv--)); for (let t = Math.max(0, z - 2); t <= z; t++) essai(J.mine.cout(s, t), () => J.ajoute(s.mineurs, t, 1), () => J.ajoute(s.mineurs, t, -1));
    for (const k of ['comptoir', 'galerie']) essai(J.batir.cout(s, k), () => { s.batiments[k] = J.bat(s, k) + 1; }, () => { s.batiments[k]--; });
    for (const k of ['garnison', 'fourneau', 'foyer', 'auberge']) if (J.bat(s, k) < D.batiments[k].max && J.batir.cout(s, k) < s.or * 0.3) { J.batir.faire(s, k); this.occupe += 1; return true; }
    if (b && b.v * 6 * 3600 > 1) { s.or -= b.cout; b.faire(); s._plan = null; J.touche(s); this.occupe += 0.7; return true; } return false;
  }
  session(min) {
    const s = this.s, z = s.chasse.zoneMax, vie = s.vie; this.ses = { j: this.t / 86400, ev: {}, forges: 0 }; const fin = this.actif + min * 60; this.occupe = 6;
    while (this.actif < fin) { this.passe(0.5); this.occupe -= 0.5; let n = 0; while (this.occupe <= 0 && n++ < 6) { this.decide(); this.evenements(); } }
    if (C.serieux(s)) while (C.serieux(s)) this.passe(0.5); this.sessions.push(this.ses); this.ses = null;
    if (s.chasse.zoneMax > z || s.vie !== vie) this.stagne = 0; else this.stagne = (this.stagne || 0) + 1;
    if (this.o.renaissance && J.lignee.ouverte(s) && this.stagne >= this.o.patience) { const g = J.lignee.gains(s); this.dit(`RENAISSANCE : zone ${s.chasse.zoneMax + 1}, œuvre +${g.oeuvre.toFixed(0)}, braises +${g.braises}`); J.lignee.renaitre(s); this.stagne = 0; this.echec = 0; this.echecDuel = 0; for (;;) { const l = D.ordreArbre.filter((k) => J.arb(s, k) < D.arbre[k].max && J.lignee.coutArbre(s, k) <= s.braises).sort((a, b) => J.lignee.coutArbre(s, a) - J.lignee.coutArbre(s, b)); if (!l.length) break; J.lignee.acheter(s, l[0]); } this.evenements(); }
  }
  absence(sec) { this.t += sec; this.s.vu = DEBUT + this.t * 1000; const r = J.absence(this.s, sec); this.evenements(); return r; }
  jouer(jours, premier, min, trous) { trous = trous || [4, 4, 5, 10.7]; for (let d = 0; d < jours; d++) for (let k = 0; k < trous.length; k++) { if (d || k) this.absence(trous[(k + trous.length - 1) % trous.length] * 3600); this.session(d === 0 && k === 0 ? premier : min); } return this; }
}
module.exports = { Robot, J };
if (require.main === module) {
  const g = +process.argv[2] || 1, jours = +process.argv[3] || 5, premier = +process.argv[4] || 15, min = +process.argv[5] || 4; const t0 = Date.now(), r = new Robot(g).jouer(jours, premier, min), s = r.s;
  for (const l of r.journal) console.log(`J${(l.j + 1).toFixed(2)} (${l.a.toFixed(1)} min) vie ${l.vie} : ${l.x}`);
  const c = s.compteurs, tot = c.orAtelier + c.orChasse + c.orMain + c.orCommandes; console.log(`or : atelier ${((c.orAtelier / tot) * 100).toFixed(0)}% chasse ${((c.orChasse / tot) * 100).toFixed(0)}% main ${((c.orMain / tot) * 100).toFixed(0)}% commandes ${((c.orCommandes / tot) * 100).toFixed(0)}% | forgés ${s.forges} [${s.parQualite}] | zone ${s.chasse.zoneMax + 1} étape ${s.chasse.etape} | niveau ${J.niveau(s)} talent ${J.talent(s)} | puissance ${J.puissance(s)} | rang ${J.duels.rang(s)} | titres ${J.nbTitres(s)} | ${Date.now() - t0} ms`);
}
