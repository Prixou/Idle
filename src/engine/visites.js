/* Moteur, visites : de temps en temps, quelqu'un frappe à la porte ou quelque chose traverse la pièce. Rien n'expire. */
(function (root) {
  'use strict';
  const J = root.Jeu, R = J.R, ev = J.ev;
  const rev = (s, sec) => Math.max(20 * Math.pow(3.2, s.chasse.zoneMax), J.atelier.revenu(s) * sec);
  const haut = (s) => s.chasse.zoneMax;
  const bonus = (s, id, reste, v) => { s.bonus = s.bonus || {}; s.bonus[id] = { reste, v }; J.touche(s); s._plan = null; };
  J.bonus = (s, id) => (s.bonus && s.bonus[id] ? s.bonus[id].v : 0);

  /* si : la visite est-elle possible ; choix : effets, dans l'ordre des réponses proposées dans les textes. */
  const V = {
    taupe: { choix: [(s, n) => { const g = Math.max(8, J.mine.debit(s, haut(s)) * 20) * J.borne(n || 0, 0, 10); J.ajoute(s.minerai, haut(s), g); return { minerai: Math.round(g), t: haut(s) }; }] },
    colporteur: { si: (s) => haut(s) >= 1, choix: [(s) => { const c = rev(s, 240); if (s.or < c) return { refus: 'or' }; s.or -= c; const z = Math.max(0, haut(s) - (J.lire(s.chasse.sommet, haut(s)) > 1 ? 0 : 1)); /* il a pu attendre à la porte pendant une renaissance */ J.ajoute(s.composants, z, 14); return { composants: 14, z, cout: c }; }, () => ({})], cout: (s) => rev(s, 240) },
    ferrailleur: { si: (s) => s.objets.some((o) => J.libre(s, o) && !o.nom), choix: [(s) => { const o = s.objets.filter((x) => J.libre(s, x) && !x.nom && !J.mieux(s, x)).sort((a, b) => a.q - b.q || a.t - b.t)[0]; if (!o) return { refus: 'objet' }; s.objets = s.objets.filter((x) => x !== o); J.gemmes.rendre(s, o); const e = J.valeurEclats(o) * 3; s.eclats += e; return { eclats: e, objet: o }; }, () => ({})] },
    etoile: { si: (s) => s.classe, choix: [(s) => { s.ardents = Math.min(J.ardents.max(s) + 1, s.ardents + 1); return { ardents: 1 }; }, (s) => { J.forge.guigne(s, 25); return { guigne: 25 }; }, (s) => { bonus(s, 'atelier', 300, 2); return { bonus: 'atelier' }; }] },
    pluie: { si: (s) => s.dette.atelier, choix: [(s) => { bonus(s, 'mine', 300, 2.5); return { bonus: 'mine' }; }] },
    enfant: { choix: [(s) => { bonus(s, 'xp', 1e9, 3); return { bonus: 'xp' }; }, (s) => { s.renom += 2; return { renom: 2 }; }] },
    gaspard: { si: (s) => J.dette.reste(s) === 0, choix: [(s) => { const c = Math.min(s.or * 0.05, rev(s, 120)); s.or -= c; s.renom += 6 * (1 + haut(s)); return { cout: c, renom: 6 * (1 + haut(s)) }; }, (s) => { J.forge.guigne(s, 15); return { guigne: 15 }; }] },
    voyageur: { si: (s) => s.objets.some((o) => J.libre(s, o) && !o.nom), choix: [(s) => { const o = s.objets.filter((x) => J.libre(s, x) && !x.nom && !J.mieux(s, x)).sort((a, b) => a.q - b.q || a.t - b.t)[0]; if (!o) return { refus: 'objet' }; const g = J.prix(s, o) * 4; s.objets = s.objets.filter((x) => x !== o); J.gemmes.rendre(s, o); J.gagne(s, g, 'orMain'); return { or: g, objet: o }; }, () => ({})] },
    barde: { si: (s) => s.objets.some((o) => o.q >= 2), choix: [(s) => { s.vogue = Math.max(s.vogue, 0) + 3600; s.renom += 3 * (1 + haut(s)); s._plan = null; return { vogue: 3600, renom: 3 * (1 + haut(s)) }; }, () => ({})] },
    chat: { choix: [(s) => { bonus(s, 'chance', 1e9, 0.08); return { bonus: 'chance' }; }] },
  };
  J.visites = {
    liste: V,
    delai: () => 200 + J.h() * 140,
    avancer: (s, dt) => {
      if (s.bonus) for (const k in s.bonus) if (s.bonus[k].reste < 1e8) { s.bonus[k].reste -= dt; if (s.bonus[k].reste <= 0) { delete s.bonus[k]; s._plan = null; } }
      const v = s.visite; if (v.file.length >= 3) return; v.t -= dt; if (v.t > 0) return; v.t = J.visites.delai();
      const l = Object.keys(V).filter((k) => !v.file.includes(k) && k !== v.derniere && (!V[k].si || V[k].si(s))); if (!l.length) return; const k = J.parmi(l); v.derniere = k; v.file.push(k); ev(s, 'visite', { id: k });
    },
    repondre: (s, id, i, n) => { const v = s.visite, x = V[id]; if (!x || !v.file.includes(id) || !x.choix[i]) return { ok: false, raison: 'rien' }; const r = x.choix[i](s, n); if (r.refus) return { ok: false, raison: r.refus }; v.file = v.file.filter((k) => k !== id); s.compteurs.visites++; J.touche(s); ev(s, 'visite:fin', { id, i, effet: r }); return { ok: true, effet: r }; },
  };
})(typeof window !== 'undefined' ? window : globalThis);
