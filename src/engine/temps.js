/* Moteur, temps : ce qui avance chaque seconde, et ce qui a avancé pendant l'absence. */
(function (root) {
  'use strict';
  const J = root.Jeu, D = J.D, R = J.R, ev = J.ev;

  // ------------------------------------------------------------------ lingots ardents : le foyer couve
  J.ardents = {
    max: (s) => R.ardents.max + J.bat(s, 'foyer'),
    delai: (s) => R.ardents.secondes / (1 + 0.25 * J.bat(s, 'foyer')),
    avancer: (s, dt) => { if (!s.classe) return 0; let n = 0; const m = J.ardents.max(s); if (s.ardents >= m) { s.ardentT = 0; return 0; } s.ardentT += dt; const d = J.ardents.delai(s); while (s.ardentT >= d && s.ardents < m) { s.ardentT -= d; s.ardents++; n++; } if (n) ev(s, 'ardent', { n: s.ardents }); return n; },
  };
  J.reserve = (s, t) => Math.max(500 * (1 + 2 * t), J.mine.debit(s, t) * R.mineurs.reserve);
  function miner(s, dt) { for (let t = 0; t < s.mineurs.length; t++) if (s.mineurs[t]) { const d = J.mine.debit(s, t) * dt, r = J.reserve(s, t), a = J.lire(s.minerai, t); if (a < r) J.ajoute(s.minerai, t, Math.min(d, r - a)); } }

  // ------------------------------------------------------------------ une tranche de temps, page ouverte
  J.avancer = (s, dt) => {
    s.joue += dt; miner(s, dt); if (s.etablis.length) { J.atelier.produire(s, dt); J.atelier.exception(s, dt); } J.auto.avancer(s, dt);
    J.commandes.avancer(s, dt); J.guilde.avancer(s, dt); if (J.missions.avancer) J.missions.avancer(s, dt); J.ardents.avancer(s, dt); J.combat.avancer(s, dt); if (J.visites) J.visites.avancer(s, dt);
    s._hist = (s._hist || 0) + dt; if (s._hist >= 0.5 && J.histoire) { s._hist = 0; J.guilde.jourVu(s); J.contrats.verifier(s); J.histoire.verifier(s); }
  };

  // ------------------------------------------------------------------ retour après une absence
  J.absence = (s, secondes) => {
    if (!(secondes > R.absence.minimum)) return null; const max = R.absence.max + 7200 * J.arb(s, 'veille'), t = Math.min(secondes, max), bonus = (J.stats(s).dons.veilleuse ? 1.3 : 1) * (1 + J.faveur(s, 'absence'));
    const av = { or: s.or, minerai: s.minerai.slice(), composants: s.composants.slice(), ardents: s.ardents, commandes: s.commandes.length, exceptions: s.exceptions.length, tues: s.compteurs.tues, maitrise: Object.assign({}, s.maitrise), rapports: J.missions.rentres ? J.missions.rentres(s).length : 0, porte: s.guilde.porte.length, auto: Object.assign({}, s.auto.bilan) }; const file = s._ev; s._ev = [];
    const r = { duree: secondes, compte: t, plein: secondes > max, pieces: 0, recettes: [] };
    if (s.chasse.ouverte) {
      const m = J.combat.mesurer(s), k = bonus * t; J.gagne(s, m.or * k * R.absence.or, 'orChasse'); J.ajoute(s.composants, m.zone, Math.floor(m.composants * k * R.absence.composants)); const tues = Math.floor(m.tues * k * R.absence.or); s.compteurs.tues += tues; J.ombres.absence(s, m.zone, tues);
      let n = Math.floor(tues / R.butin.pitie); while (n-- > 0) { const l = J.combat.recettes(s, m.zone); if (!l.length) break; const x = J.parmi(l); J.combat.apprendre(s, x); r.recettes.push(x); }
    }
    for (let x = t; x > 0; x -= 120) { const d = Math.min(120, x); miner(s, d * bonus); if (s.etablis.length) { s._planT = 0; r.pieces += J.atelier.produire(s, d * bonus).pieces; for (let y = 0; y < d; y += 60) J.atelier.exception(s, 60); } s._autoT = 0; J.auto.avancer(s, d * bonus, R.auto.absence); }
    J.commandes.avancer(s, secondes); J.guilde.absence(s, secondes); if (J.missions.avancer) J.missions.avancer(s, secondes); /* les voyages n'ont pas de limite : tout le monde rentre */ J.ardents.avancer(s, secondes); if (J.visites) J.visites.avancer(s, secondes);
    r.auto = {}; for (const k in s.auto.bilan) r.auto[k] = s.auto.bilan[k] - (av.auto[k] || 0);
    r.or = s.or - av.or; r.minerai = s.minerai.map((x, i) => Math.floor(x - (av.minerai[i] || 0))); r.composants = s.composants.map((x, i) => Math.floor(x - (av.composants[i] || 0))); r.tues = s.compteurs.tues - av.tues; r.ardents = s.ardents - av.ardents; r.commandes = s.commandes.length - av.commandes; r.exceptions = s.exceptions.length - av.exceptions; r.rapports = J.missions.rentres ? J.missions.rentres(s).length - av.rapports : 0; r.candidats = s.guilde.porte.slice(av.porte).map((c) => c.id);
    r.etoiles = Object.keys(s.maitrise).filter((k) => { const n = av.maitrise[k] || 0; return R.maitrise.some((p) => n < p && s.maitrise[k] >= p); }); s._ev = file || []; J.touche(s); return r;
  };
})(typeof window !== 'undefined' ? window : globalThis);
