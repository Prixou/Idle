/* Interface, sons : ce qu'on entend quand il se passe quelque chose. Les événements du moteur deviennent des bruits, jamais plus que l'oreille n'en supporte. */
(function (root) {
  'use strict';
  const UI = root.UI, dernier = {};
  // un même son ne revient pas avant ms millisecondes : la chasse automatique ne doit pas devenir une mitraillette
  const calme = (nom, ms, o) => { const t = performance.now(); if (t - (dernier[nom] || -1e9) < ms) return; dernier[nom] = t; UI.son(nom, o); };
  const aventure = () => UI.etat.mode ? !!UI.etat.mode.def.combat : UI.etat.lieu === 'aventure';                      // les bruits de combat ne s'entendent que devant le combat
  /* le nom d'une frappe signature, un instant, au-dessus du combat */
  let coup = null, coupT = 0; const nommer = (e) => { const z = UI.app && UI.app.querySelector('.k-scene'); if (!z) return; if (coup) coup.remove(); coup = UI.cree(`<p class="k-coup" data-effet="${UI.esc(e.effet)}" aria-hidden="true">${UI.txt(e.nom)}</p>`); z.append(coup); clearTimeout(coupT); coupT = setTimeout(() => { if (coup) coup.remove(); coup = null; }, 1250); };
  const SONS = {
    'forge:frappe': (e) => { UI.son(e.fini ? 'parfait' : 'frappe', { pitch: 1 + (e.n || 0) * 0.05 }); UI.vibre(e.fini ? 18 : 8); },
    'forge:fini': (e) => { UI.son('trempe'); UI.son('q' + Math.min(5, e.objet ? e.objet.q : 0), { delay: [0.47, 0.58, 0.82, 1, 2.52, 2.52][Math.min(5, e.objet ? e.objet.q : 0)] }); }, // quand la pièce sort de la vapeur
    'forge:serie': () => UI.son('piece'), 'forge:don': () => UI.son('etoile'),
    ardent: () => calme('soufflet', 800), coupdusort: () => UI.son('etoile'), niveau: () => UI.son('niveau'), maitrise: () => UI.son('etoile', { delay: 0.3 }), livre: () => calme('quete', 1500, { vol: 0.6 }),
    porter: () => UI.son('equiper'), vente: () => calme('vente', 120), fonte: () => calme('fonte', 150),
    renfort: (e) => { UI.son(e.reussi ? 'reussite' : 'echec', { pitch: e.reussi ? 1 + (e.plus || 0) * 0.025 : e.protege ? 1.3 : 1 }); if (e.brise) UI.son('brise', { delay: 0.05 }); if (e.reussi && [6, 10, 12, 15].includes(e.plus)) UI.son('etoile', { delay: 0.2 }); UI.vibre(e.reussi ? [10, 30, 20] : e.brise ? [40, 30, 60] : 30); }, refonte: () => UI.son('trempe'),
    touche: (e) => { if (aventure()) { if (e.mort) calme('mort', 140, { vol: 0.7 }); else calme(e.crit ? 'critique' : 'coup', 90, { vol: e.qui === 'heros' ? 0.7 : 0.4 }); } },
    blesse: () => { if (aventure()) calme('touche', 160, { vol: 0.7 }); }, soin: () => { if (aventure()) calme('soin', 900, { vol: 0.5 }); }, technique: () => { if (aventure()) UI.son('competence'); },
    signature: (e) => { if (!aventure()) return; nommer(e); UI.son('competence', { pitch: { pierre: 0.7, foudre: 1.35, vent: 1.25, glace: 1.3, etoile: 1.2, sang: 0.85, dragon: 0.65, heritage: 0.8 }[e.effet] || 1 }); UI.son('frappe', { delay: 0.09, pitch: 0.7, vol: 0.6 }); }, // l'arme tombe un dixième de seconde plus tard
    fusion: () => UI.son('fonte', { vol: 0.8 }), 'gemme:sertie': () => calme('equiper', 120), 'gemme:fusion': () => calme('etoile', 200), retouche: () => UI.son('trempe', { vol: 0.6 }), contrat: () => calme('vente', 200), foudre: () => { if (aventure()) calme('competence', 300, { pitch: 1.3, vol: 0.6 }); },
    butin: () => { if (aventure()) calme('piece', 260, { vol: 0.35 }); }, recette: () => UI.son('quete'), etape: () => { if (aventure()) UI.son('etoile', { vol: 0.5 }); }, porte: () => UI.son('quete'), repli: () => { if (aventure()) UI.son('defaite', { vol: 0.5 }); },
    'boss:debut': () => UI.son('rugissement'), 'boss:fin': (e) => UI.son(e.gagne ? 'victoire' : 'defaite'), 'duel:debut': () => UI.son('clochette'), 'duel:fin': (e) => UI.son(e.gagne ? 'victoire' : 'defaite'),
    parade: (e) => { if (e.auto) return; UI.son(e.note >= 1 ? 'parade' : e.note < 0 ? 'rate' : 'touche', { pitch: e.note === 2 ? 1.25 : 1 }); UI.vibre(e.note === 2 ? 25 : e.note === 1 ? 12 : 40); }, rupture: () => { UI.son('brise'); UI.vibre([20, 30, 40]); }, faille: () => UI.son('critique'),
    pioche: (e) => { if (UI.etat.lieu === 'mine') UI.son(e.filon ? 'filon' : 'pioche', { vol: 0.8 }); }, exception: () => UI.son('clochette'), 'auto:belle': () => UI.son('q4', { vol: 0.5 }), 'auto:piece': () => { if (UI.etat.lieu === 'forge' && UI.section() === 'auto') calme('trempe', 2500, { vol: 0.22 }); }, avantposte: () => UI.son('reussite'), 'etabli:niveau': () => UI.son('niveau', { vol: 0.6 }),
    commande: () => calme('clochette', 3000, { vol: 0.5 }), livraison: () => UI.son('vente'), confiance: () => UI.son('etoile', { delay: 0.25 }), client: () => UI.son('clochette'), equipe: () => UI.son('equiper'),
    'guilde:fondee': () => { UI.son('frappe', { delay: 0.1 }); UI.son('frappe', { delay: 0.45 }); UI.son('q3', { delay: 0.85 }); }, 'guilde:candidat': () => calme('clochette', 2500, { vol: 0.5 }), 'guilde:retour': () => calme('clochette', 2500, { vol: 0.4, pitch: 0.8 }), 'guilde:etoile': () => UI.son('etoile', { delay: 0.2 }), 'guilde:membre': () => calme('niveau', 900, { vol: 0.35 }),
    'guilde:envie': () => calme('etoile', 900, { vol: 0.35 }), 'guilde:niveau': () => UI.son('niveau'), 'guilde:groupe': () => UI.son('quete'), 'guilde:registre': () => UI.son('quete'), 'guilde:siege': () => UI.son('victoire'), 'guilde:titan': () => UI.son('victoire'), batiment: () => UI.son('reussite'), scelle: () => UI.son('brise'), rang: (e) => { if (!e.perdu) UI.son('quete'); }, renaissance: () => UI.son('renaissance'), arbre: () => UI.son('etoile'), classe: () => UI.son('systeme'), titre: () => UI.son('quete', { delay: 0.2 }), objectif: () => UI.son('reussite'), visite: () => UI.son('clochette'),
  };
  UI.sonDe = (e) => { const f = SONS[e.type]; if (f) f(e); };
})(typeof window !== 'undefined' ? window : globalThis);
