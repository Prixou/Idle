/* Moteur, accès : ce qui est ouvert, ce qui mérite une pastille, et les conseils avant un boss. */
(function (root) {
  'use strict';
  const J = root.Jeu, D = J.D, R = J.R, F = J.forge, C = J.combat;

  // Une nouveauté à la fois : chaque lieu s'ouvre sur un fait, jamais sur un compte à rebours.
  J.acces = (s) => {
    const f = s.histoire.faits, z = s.chasse.zoneMax;
    return {
      forge: true, aventure: s.chasse.ouverte, heros: s.chasse.ouverte, cite: s.dette.comptoir, mine: s.dette.atelier,
      atelier: s.dette.atelier, renfort: s.dette.etabli, sac: s.objets.length > 1 || s.forges > 3, livre: s.forges >= 5,
      comptoir: s.dette.comptoir, guilde: J.guilde.ouverte(s), compagnie: !J.guilde.ouverte(s) && D.ordreClients.some((id) => J.equipe.peut(s, id)), classement: J.duels.ouvert(s), chantiers: s.dette.atelier && (z >= 1 || s.vie > 1),
      flammes: s.classe, ardents: s.classe, catalyseurs: s.classe, serie: s.classe, postes: s.etablis.length > 0 && z >= 1, orvane: J.lignee.ouverte(s) || s.vie > 1,
      creuset: J.creuset.ouvert(s), auto: J.auto.ouverte(s), contrats: J.contrats.ouvert(s),
    };
  };
  /* Pastilles : seulement ce que l'on peut finir en deux gestes. */
  J.pastilles = (s) => {
    const a = J.acces(s), z = s.chasse.zoneMax, p = { forge: 0, aventure: 0, heros: 0, guilde: 0, porte: 0, rapports: 0, quetes: 0, cite: 0, mine: 0, comptoir: 0, classement: 0, contrats: 0, orvane: 0, visites: s.visite.file.length };
    p.forge = s.exceptions.length + s.auto.belles.length; p.heros = D.corps.filter((k) => s.objets.some((o) => o.slot === k && J.mieux(s, o))).length;
    p.comptoir = s.commandes.filter((c) => J.commandes.candidats(s, c).length).length;
    if (J.guilde.fondee(s)) { p.porte = J.guilde.porte(s).filter((c) => c.peut).length; p.rapports = J.missions.rentres ? J.missions.rentres(s).length : 0; p.quetes = J.quetes.pastille(s); p.guilde = p.porte + p.rapports + p.quetes; } else if (s.histoire.faits.fondation) p.guilde = 1; // un nom à graver
    if (a.classement) { const r = J.duels.prochain(s); p.classement = r && J.duels.peut(s, r) && C.pretRival(s, r) >= 0.7 ? 1 : 0; }
    if (C.porteOuverte(s, z) && !J.lire(s.chasse.boss, z) && !C.serieux(s) && C.pretBoss(s, z) >= 0.7) p.aventure = 1;
    if (a.contrats) p.contrats = J.contrats.aRemplir(s); p.cite = p.comptoir + p.classement + p.contrats; return p;
  };

  /* Avant un boss : ce qui aiderait le plus, mesuré en rejouant le combat avec chaque amélioration. */
  J.conseils = (s, z, n) => {
    const st = J.stats(s), base = C.pretBoss(s, z), l = [], essai = (o, champs) => { const av = {}; for (const k in champs) { av[k] = o[k]; o[k] = champs[k]; } J.touche(s); const p = C.pretBoss(s, z); for (const k in av) o[k] = av[k]; J.touche(s); return p; };
    for (const slot of D.corps) {
      if (D.petites.includes(slot) && (!F.ouvert(s, slot) || (st.eq[slot] && st.eq[slot].t >= z - 1))) continue; // les petites pièces ne se rappellent que si elles manquent, ou datent
      const o = st.eq[slot], fam = slot === 'arme' ? st.famille : undefined; let t = Math.min(z, 99); while (t > 0 && !F.connu(s, slot, fam, t)) t--;
      if (!o) { if (F.connu(s, slot, fam, t)) { const neuf = F.creer(s, { slot, famille: fam, t, q: 1 }); s.prochain--; s.objets.push(neuf); s.porte[slot] = neuf.id; J.touche(s); l.push({ type: 'forger', plan: { slot, famille: fam, t }, q: 1, pret: C.pretBoss(s, z) }); s.objets.pop(); s.porte[slot] = null; J.touche(s); } continue; }
      if (o.t < t) l.push({ type: 'forger', plan: { slot, famille: o.famille, t }, q: s.classe ? 2 : 1, pret: essai(o, { t, q: s.classe ? 2 : 1, plus: J.renfort.passe(o.plus) }) });
      else if (o.q < (s.classe ? 3 : 1)) l.push({ type: 'forger', plan: { slot, famille: o.famille, t: o.t }, q: o.q + 1, pret: essai(o, { q: o.q + 1 }) });
      { const but = Math.min(R.renfort.brise, o.plus < R.renfort.sur ? R.renfort.sur : o.plus + 2); if (s.dette.etabli && o.plus < but) l.push({ type: 'renforcer', objet: o.id, slot, plus: but, pret: essai(o, { plus: but }) }); }
    }
    return { base, liste: l.filter((x) => x.pret > base + 0.005).sort((a, b) => b.pret - a.pret).slice(0, n || 2) };
  };
})(typeof window !== 'undefined' ? window : globalThis);
