/* Interface, la forge automatique (section « Auto » de la Forge) : lancer le marteau, lui dire quoi forger, quoi garder, que faire du reste, l'améliorer.
   Règles : src/engine/auto.js ; le marteau lui-même est dessiné par src/gfx/scene-forge.js. ecran-forge.js l'affiche par UI.auto = { rendre, quai, actions, cartes, bouton }. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, KIT = root.KIT, A = J.auto, X = D.regles.auto, NB = '\u00a0';
  const Q = (q) => UI.txt(D.qualites[q].nom), pl = (n, mot) => `${UI.n(n)}${NB}${mot}${n > 1 ? 's' : ''}`, signe = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + UI.pct(Math.abs(x));
  /* pour qui frappe-t-il ? */
  const POUR = { liste: () => 'selon ta liste', commande: (x) => `pour ${UI.txt(D.clients[x.qui].court)}, au comptoir`, ilan: () => `pour ${UI.txt(UI.nomGens('ilan'))}`, porte: (x) => `pour ${UI.nomRecrue(x.qui)}, à la porte`, quete: (x) => `pour la quête de ${UI.nomRecrue(x.qui)}`, envie: (x) => `${UI.nomRecrue(x.qui)} en rêve`, contrat: () => 'pour un contrat du jour', membre: (x) => `pour ${UI.nomRecrue(x.qui)}`, main: () => 'pour apprendre ce plan par cœur' };
  const TROUVE = { minerai: { act: 'au-mine', manque: 'À la mine' }, composants: { act: 'chercher', manque: 'À la chasse' }, noyaux: { act: 'chercher', manque: 'Chez le boss' } };

  // ================================================================== ce qu'il fait en ce moment
  function etat(s) {
    const e = A.etat(s), a = s.auto, x = e.x;
    if (!a.on) return `<section class="k-plaque k-plaque--rivets au-etat" data-k="etat"><span class="k-case au-piece">${UI.ico('auto', 48)}</span><div><h2 class="k-nombre">${a.deja ? 'Le marteau est au repos' : 'Un marteau qui frappe tout seul'}</h2><p class="k-petit">${x ? `Il commencerait par ${UI.nomPlan(x.p)}, ${POUR[x.pour](x)}.` : e.raison === 'liste' ? 'Ta liste est vide.' : 'Il lui faudra des matériaux.'}</p></div></section>`;
    if (x) {
      const n = A.permis(s, x.p); return `<section class="k-plaque k-plaque--rivets au-etat is-actif" data-k="etat"><span class="k-case au-piece">${UI.icoPlan(x.p, 48)}</span><div><h2 class="k-nombre">${UI.nomPlan(x.p)}</h2><p class="k-petit">${UI.maj(POUR[x.pour](x))} · de quoi en faire ${UI.n(n)}</p>${UI.jauge(e.duree < 0.8 ? 1 : e.av, `k-jauge--s${e.duree < 0.8 ? ' is-vite' : ''}`)}</div><b class="au-temps">${UI.dec(e.duree)}<small>s</small></b>${UI.chances(A.chances(s, x.p), { cls: 'au-tirage' })}</section>`;
    }
    const w = e.raison === 'materiaux' && A.attend(s);
    return `<section class="k-plaque k-plaque--rivets au-etat is-arret" data-k="etat"><span class="k-case au-piece">${w ? UI.icoPlan(w.p, 48) : UI.ico(e.raison === 'belles' ? 'etoile' : 'sablier', 48)}</span><div><h2 class="k-nombre">Il attend</h2><p class="k-petit">${e.raison === 'belles' ? 'Douze merveilles t’attendent : trempe-les d’abord.' : e.raison === 'liste' ? 'Ta liste est vide : ajoute une pièce, ou laisse-le choisir.' : w ? `De quoi forger ${UI.nomPlan(w.p)}${a.reserve ? ', et t’en laisser' : ''}.` : 'Aucun plan connu dans ta liste.'}</p></div>${w ? `<ul class="k-besoins au-besoins">${w.manque.map((b) => UI.besoin(b.type, b.i, b.a, b.veut, TROUVE[b.type])).join('')}</ul>` : ''}</section>`;
  }
  /* ce qu'il a fait depuis qu'on l'a lancé */
  const SORT = { ilan: ['porter', () => `portée par ${UI.txt(UI.nomGens('ilan'))}`], membre: ['membre', (v) => (v.qui && D.recrue[v.qui] ? `portée par ${UI.nomRecrue(v.qui)}` : 'portée par la guilde')], sac: ['sac', () => 'gardée dans le sac'], belle: ['etoile', () => 'à tremper'] };
  function bilan(s) {
    const b = s.auto.bilan, l = [['marteau', b.n, b.n > 1 ? 'pièces' : 'pièce'], ['porter', b.equipes, b.equipes > 1 ? 'portées' : 'portée'], ['sac', b.gardes, b.gardes > 1 ? 'gardées' : 'gardée'], b.fusions ? ['fusion', b.fusions, b.fusions > 1 ? 'fusions' : 'fusion'] : null, b.or ? ['or', b.or, 'or'] : null, b.eclats ? ['eclats', b.eclats, 'éclats'] : null].filter(Boolean);
    if (!b.n) return ''; return `<section class="k-plaque k-plaque--tole au-bilan" data-k="bilan"><h3>Depuis le lancement</h3><ul class="au-chiffres">${l.map(([i, n, t]) => `<li data-k="${i}">${UI.ico(i, 24)}<b>${UI.n(n)}</b><small>${t}</small></li>`).join('')}</ul>${s.auto.vus.length ? `<ul class="au-vus" aria-label="Les dernières qui comptent">${s.auto.vus.map((v, i) => { const [ico, dit] = SORT[v.sort] || SORT.sac, t = `${UI.nomPlan(v)}, ${Q(v.q)} : ${dit(v)}`; return `<li class="k-case" data-k="v${i}" data-r="${v.q}" title="${t}" aria-label="${t}">${UI.icoPlan(v, 32)}<i class="au-sort">${UI.ico(ico, 16)}</i></li>`; }).join('')}</ul>` : ''}</section>`;
  }
  /* une Légendaire l'attend : il a frappé, mais il laisse la trempe au maître */
  const cartes = (s) => s.auto.belles.slice(0, 3).map((x, i) => `<button class="k-plaque k-plaque--tole fo-carte fo-exception au-belle" data-k="belle${s.auto.belles.length - i}" data-act="au-tremper" data-i="${i}"><span class="k-case" data-r="${x.q}">${UI.icoPlan(x, 48)}</span><div><b class="r-${x.q}">${UI.nomPlan(x)}</b><p>${x.q > 4 ? 'Elle fait trembler l’établi.' : 'Le marteau n’ose pas la tremper.'}</p></div><span class="fo-appel">Tremper${UI.ico('marteau', 24)}</span></button>`).join('') + (s.auto.belles.length > 3 ? `<p class="k-petit au-mot" data-k="encore">Et ${pl(s.auto.belles.length - 3, 'autre')} derrière.</p>` : '');

  // ================================================================== les consignes
  const choix = (nom, champ, val, l) => `<div class="k-puces au-choix" role="group" aria-label="${nom}">${l.map(([v, t, ico]) => `<button class="k-puce" data-k="${v}" data-act="au-regler" data-c="${champ}" data-v="${v}" aria-pressed="${val === v}">${ico ? UI.ico(ico, 24) : ''}<span>${t}</span></button>`).join('')}</div>`;
  const RESTE = { vendre: ['Vendre', 'or', 'Tout part au guichet, contre de l’or.'], fondre: ['Fondre', 'eclats', 'Des éclats pour tes renforts, et un peu de métal rendu.'], fusionner: ['Fusionner', 'fusion', 'Trois pareilles en font une plus belle, contre des éclats.'] };
  function ligne(s, p, i) { const n = A.permis(s, p), m = A.manque(s, p)[0]; return `<div class="au-ligne" data-k="l${p.slot}${p.famille || ''}${p.t}">${UI.icoPlan(p, 48)}<span><b>${UI.nomPlan(p)}</b><small class="${n ? '' : 't-rouge'}">${n ? `de quoi en faire ${UI.n(n)}` : m ? `manque : ${UI.txt(UI.nomMatiere(m.type, m.i))}` : 'plan inconnu'}</small></span><button class="k-btn k-btn--nu" data-act="au-oter" data-i="${i}" aria-label="Retirer de la liste">${UI.ico('fermer', 24)}</button></div>`; }
  function consignes(s) {
    const a = s.auto, g = J.guilde.fondee(s), p = UI.auto.plan ? UI.auto.plan(s) : null, dedans = p && a.liste.some((x) => x.slot === p.slot && x.famille === p.famille && x.t === p.t);
    return `<section class="k-plaque au-consignes" data-k="cons"><h3>Que forger ?</h3>${choix('Que forger', 'mode', a.mode, [['mieux', 'Il choisit', 'etoile'], ['liste', `Ma liste${a.liste.length ? ` <small>${a.liste.length}/${X.liste}</small>` : ''}`, 'parchemin']])}
      ${a.mode === 'mieux' ? `<p class="k-petit au-mot">Les commandes d’abord, puis ce qui te manque${g ? ', puis ta guilde' : ''}.</p>` : `<div class="au-liste">${a.liste.map((x, i) => ligne(s, x, i)).join('')}</div>${a.liste.length < X.liste ? `<div class="k-ligne">${p && !dedans && A.sait(s, p) ? UI.btn(`Ajouter ${UI.nomPlan(p)}`, { act: 'au-ajouter', ico: 'coche', cls: 'k-btn--petit k-suite' }) : ''}${UI.btn('Choisir sur l’Enclume', { act: 'au-enclume', ico: 'marteau', cls: 'k-btn--petit k-suite' })}</div>` : ''}`}
      <h3>Garder aussi dans le sac</h3>${choix('Garder dans le sac', 'garde', a.garde, [[4, 'Rien'], [3, Q(3)], [2, Q(2)], [1, Q(1)]])}<p class="k-petit au-mot">${s.auto.garde < 4 ? 'Cette qualité, et les plus belles. ' : ''}Ce qui te sert${g ? ', ou sert à ta guilde,' : ''} est gardé de toute façon.</p>
      <h3>Et le reste ?</h3>${choix('Le reste', 'reste', a.reste, A.restes(s).map((k) => [k, RESTE[k][0], RESTE[k][1]]))}<p class="k-petit au-mot">${RESTE[a.reste][2]}</p>
      <h3>Te laisser de quoi forger</h3>${choix('Réserve', 'reserve', a.reserve, X.reserves.map((n) => [n, n ? pl(n, 'pièce') : 'Rien']))}
      ${UI.bascule(`<b>Équiper tout seul</b><small>${g ? 'Toi, puis tes membres, dès qu’une pièce est meilleure' : 'Dès qu’une pièce est meilleure'}</small>`, a.equipe, { act: 'au-equipe', cls: 'au-bascule' })}</section>`;
  }

  // ================================================================== les améliorations
  const AMEL = { vitesse: ['Vitesse', 'vitesse', 'Il frappe plus vite', (s, n) => `×${UI.dec(1 + n * X.amel.vitesse.pas)}`], economie: ['Économie', 'minerai-1', 'Moins de matières', (s, n) => (n ? '−' : '') + UI.pct(n * X.amel.economie.pas)], finesse: ['Adresse', 'marteau', 'Aussi adroit que toi', (s, n) => UI.pct(X.main + n * X.amel.finesse.pas)] };
  const ameliorer = (s) => `<section class="k-plaque k-plaque--clous au-amels" data-k="amel"><h3>L’améliorer</h3><div>${A.ordre.map((k) => { const [nom, ico, dit, val] = AMEL[k], n = s.auto.amel[k], plein = A.plein(s, k), c = A.cout(s, k), off = plein || s.or < c; return `<button class="k-plaque k-plaque--tole au-amel${off ? ' is-off' : ''}" data-k="${k}" data-act="au-ameliorer" data-id="${k}" aria-label="${nom}, niveau ${n}${plein ? ', au plus haut' : `, ${UI.n(c)} or`}">${UI.ico(ico, 32)}<b>${nom}</b><small>${dit}</small><span>${val(s, n)}${plein ? '' : `${UI.ico('droite', 16)}<em class="t-vert">${val(s, n + 1)}</em>`}</span><strong class="${!plein && off ? 't-rouge' : ''}">${plein ? 'Au plus haut' : `${UI.ico('or', 16)}${UI.n(c)}`}</strong></button>`; }).join('')}</div></section>`;

  const rendre = (s) => `${UI.aide('auto')}${cartes(s)}${etat(s)}${bilan(s)}${consignes(s)}${ameliorer(s)}`;
  function quai(s) {
    const a = s.auto; return `<div class="k-ligne" data-k="l">${a.belles.length ? UI.btn('TREMPER', { act: 'au-tremper', d: { i: 0, muet: '' }, cls: 'k-btn--chaud k-btn--forge k-suite' }) : ''}${a.on ? UI.btn('Arrêter', { act: 'au-lancer', d: { muet: '', k: 'stop' }, ico: 'fermer', cls: `k-btn--large k-suite au-arret` }) : UI.btn('LANCER', { act: 'au-lancer', d: { muet: '', k: 'va' }, cls: `${a.belles.length ? '' : 'k-btn--chaud '}k-btn--forge k-suite` })}</div>`;
  }
  /* sur l'Enclume : « ce plan-là, tout seul » */
  const bouton = (s, p) => { if (!A.ouverte(s) || !A.sait(s, p)) return ''; const on = s.auto.on && A.suit(s, p); return `<button class="k-socle fo-socle au-bouton${on ? ' is-allume' : ''}" data-k="auto" data-act="au-plan" data-bulle="texte:auto" aria-pressed="${on}" aria-label="${on ? 'Ne plus le forger tout seul' : 'Le forger tout seul'}">${UI.ico('auto', 32)}<span>Auto</span></button>`; };

  const actions = {
    'au-lancer'(d, el) { const r = A.lancer(UI.s); if (!UI.tente(r, el, r.on ? 'soufflet' : 'pose')) return; UI.vu('aide-auto'); UI.vibre(r.on ? [20, 40, 30] : 15); if (r.on) KIT.etincelles(UI.app.querySelector('.au-etat'), { n: 24 }); },
    'au-regler'(d, el) { if (UI.tente(A.regler(UI.s, d.c, ['garde', 'reserve'].includes(d.c) ? +d.v : d.v), el)) UI.son('clic'); }, 'au-equipe'() { A.regler(UI.s, 'equipe'); },
    'au-ajouter'(d, el) { const r = A.ajouter(UI.s, UI.auto.plan(UI.s)); if (UI.tente(r, el, 'clochette')) UI.vibre(10); }, 'au-oter'(d, el) { UI.tente(A.oublier(UI.s, +d.i), el); }, 'au-enclume': () => UI.aller('forge', 'enclume'), 'au-mine': () => UI.aller('mine'),
    'au-ameliorer'(d, el) { if (!UI.tente(A.ameliorer(UI.s, d.id), el, 'niveau')) return; UI.vibre(20); KIT.etincelles(UI.app.querySelector(`.au-amel[data-k=${d.id}]`), { n: 14 }); },
    'au-tremper'(d, el) { if (UI.tente(A.reprendre(UI.s, +d.i || 0), el, 'soufflet')) UI.entrer('frappe', { reprise: true }); },
    /* un clic : le plan de l'Enclume rejoint la liste et le marteau part ; un autre : il l'oublie */
    'au-plan'(d, el) {
      const s = UI.s, p = UI.auto.plan(s), a = s.auto, i = a.liste.findIndex((x) => x.slot === p.slot && x.famille === p.famille && x.t === p.t);
      if (a.on && A.suit(s, p)) { A.oublier(s, i); UI.son('pose'); UI.avis(a.liste.length ? `${UI.nomPlan(p)} quitte la liste du marteau.` : 'Liste vide : le marteau choisit de nouveau tout seul.', 'auto'); return; }
      const r = A.ajouter(s, p); if (!UI.tente(r, el, 'soufflet')) return; if (!a.on) A.lancer(s, true); UI.vibre(20); UI.avis(`Le marteau s’occupe de ${a.liste.length > 1 ? `tes ${a.liste.length} plans` : UI.nomPlan(p)}.`, 'auto'); setTimeout(() => { const x = UI.app.querySelector('.au-bouton'); if (x) KIT.etincelles(x, { n: 14 }); }, 60);
    },
  };
  UI.auto = { rendre, quai, actions, cartes, bouton, plan: null }; // plan(s) : la pièce choisie sur l'Enclume, donnée par ecran-forge.js

  /* une merveille est sortie : on le dit, où que l'on soit */
  UI.ecouter((e) => { if (e.type === 'auto:belle' && !UI.etat.mode) UI.avis(`Le marteau a sorti une pièce ${Q(e.q)} : ${UI.nomPlan(e.plan)}. Elle t’attend.`, 'auto'); });
})(typeof window !== 'undefined' ? window : globalThis);
