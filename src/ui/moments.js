/* Interface, grands moments : l'écran titre, les dialogues, les annonces du SYSTÈME, le retour, l'Éveil, la renaissance, le canal.
   Rien ici ne décide : on lit la partie, on raconte, et J.histoire.lire applique l'effet d'une scène une fois qu'elle est lue. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, T = D.textes, KIT = root.KIT, E = UI.etat, NB = '\u00a0';
  const pair = (x) => Math.round(x / 2) * 2, parmi = (l) => l[Math.floor(Math.random() * l.length)], attendre = (ms) => new Promise((r) => setTimeout(r, UI.calme() ? Math.min(ms, 60) : ms));
  /* la scène d'un dialogue : tout, sauf la boîte de texte. La boîte est taillée pour la plus longue réplique de la scène : elle ne bouge pas, et une scène brève n'a pas un grand vide. */
  let mesure = null; const boiteDe = (n, z) => (58 + 24 * n) * z + 16;
  const ouvre = (H, p) => {
    const z = UI.reglages.texte / 100; let n = 4;
    if (p && p.lignes) {
      const g = (mesure = mesure || root.document.createElement('canvas').getContext('2d')), L = (UI.app.clientWidth - 16) / z - 48; g.font = "18px 'Jersey 15'"; n = 2;
      for (const l of p.lignes) { let k = 1, x = 0; for (const m of UI.fr(l.t).split(' ')) { const w = g.measureText(m + ' ').width; if (x + w > L) { k++; x = 0; } x += w; } n = Math.max(n, k); }
    }
    const h = pair(H - Math.min(H * 0.5, boiteDe(Math.min(6, n), z))); return p && p.fond === 'salle' ? Math.min(h, 520) : h;
  };

  // ================================================================== une réplique : la boîte, le portrait, la machine à écrire
  // p.dit = { qui, hum, t }, p.n = son numéro (une boîte neuve à chaque numéro), p.ecrit = le texte est en train de s'écrire
  const VOIX = { ilan: 1.15, gaspard: 0.8, suie: 1.5, orvane: 0.55, maera: 0.95, nim: 1.4, dorn: 0.7, oswin: 0.85, systeme: 1.8 };
  const texte = (p) => `<p class="k-recit__texte mo-texte k-tape" data-fige data-n="${p.n}" data-k="t${p.n}"></p>`, suite = (p) => (p.ecrit ? '' : `<span class="mo-suite" data-k="suite">${KIT.ico('chevron-b')}</span>`);
  function boite(p) {
    const l = p.dit; if (!l) return ''; const s = suite(p);
    if (l.qui === 'systeme') return `<div class="mo-bas" data-k="sys"><section class="k-holo mo-holo"><div class="k-holo__tete">SYSTÈME</div>${texte(p)}${s}</section></div>`;
    if (l.qui === 'recit') return `<div class="mo-bas" data-k="nar"><section class="k-papier mo-narre">${texte(p)}${s}</section></div>`;
    return `<div class="mo-bas" data-k="dit"><section class="k-plaque mo-dit mo-dit--${l.qui === 'ilan' ? 'g' : 'd'}"><h2 class="k-nom" data-k="${l.nom || l.qui}">${l.nom ? UI.txt(l.nom) : UI.nomGens(l.qui)}</h2>${texte(p)}${s}</section></div>`;
  }
  /* celui qui parle, en grand : Ilan à gauche, les autres en face */
  const portrait = (p, cls = '') => { const l = p.dit; return !l || l.qui === 'systeme' || l.qui === 'recit' ? '' : `<div class="mo-buste mo-buste--${l.qui === 'ilan' ? 'g' : 'd'} ${cls}" data-k="b-${l.qui}">${root.Portraits ? root.Portraits.img(l.qui, l.hum || 'neutre', 192) : UI.ico('?', 192)}</div>`; };
  const passer = (nom = 'Passer') => `<button class="k-btn k-btn--petit mo-passer" data-k="passer" data-act="passer"><span>${nom}</span></button>`;
  function dire(p, l) { if (p.tape) p.tape.tout(); p.dit = l; p.n = (p.n || 0) + 1; p.ecrit = !!l; p.tape = null; p.babil = 0; UI.rendre(); }
  /* à chaque image : la boîte vient d'être posée, on y écrit ; et la voix de chacun babille */
  function ecrire(p, dt) {
    if (!p.dit) return; const n = p.n;
    if (!p.tape) { const el = UI.app.querySelector(`.mo-texte[data-n="${n}"]`); if (!el) return; p.tape = KIT.tape(el, { texte: UI.fr(p.dit.t), vitesse: p.dit.qui === 'recit' ? 20 : 24, delai: p.dit.qui === 'systeme' && n === 1 ? 300 : 60 }); p.tape.fini.then(() => { if (p.n === n) { p.ecrit = false; p.fait = performance.now(); UI.rendre(); } }); }
    if (p.ecrit && p.dit.qui !== 'recit' && (p.babil -= dt) <= 0) { p.babil = 0.085; UI.son('clic', { pitch: (VOIX[p.dit.qui] || 1) * (0.94 + Math.random() * 0.12), vol: 0.14 }); }
  }
  /* un toucher : finit la phrase, ou passe à la suite. Deux touchers trop proches ne sautent rien. */
  const presse = (p, apres) => { if (p.ecrit && p.tape) { p.tape.tout(); return; } if (performance.now() - (p.fait || 0) > 140) apres(); };

  // ================================================================== dialogues
  const LIEU = { forge: 'forge', 'forge-nuit': 'forge', salle: 'cite', comptoir: 'forge', cite: 'cite', galeries: 'mine', route: 'route', taniere: 'route', ruines: 'route', forteresse: 'route', nid: 'route' }, SOLENNEL = ['intro', 'lignee', 'oeuvre', 'fin', 'renaissance', 'eveil'];
  let enRoute = false;                                                                              // Ilan part pour la première fois : on part avec lui
  function clore(p, vu) {                                                                          // fin d'une scène, lue ou passée
    if (p.clos) return; p.clos = true; if (p.tape) p.tape.tout(); if (!p.relire) { J.histoire.lire(UI.s, p.id); if (p.id === 'depart') enRoute = true; } if (!p.suite) UI.sortir(); p.fini(vu);
  }
  const partir = (s, p) => { delete UI.partage.recit; if (p.clos) return; p.clos = true; p.fini(false); }; // on a quitté sans finir : la scène attendra
  const montre = (p) => { const l = p.lignes[p.i]; dire(p, l); UI.partage.recit = { id: p.id, ligne: p.i, gens: p.gens, parle: l.qui, hum: l.hum || 'neutre' }; };
  const tourne = (p) => { if (++p.i < p.lignes.length) montre(p); else clore(p, true); };
  UI.mode('recit', {
    hauteur: ouvre, scene: (s, p) => ({ nom: 'recit', params: { fond: p.fond } }), musique: (p) => (SOLENNEL.includes(p.id) ? 'titre' : LIEU[p.fond] || 'forge'),
    sur: (s, p) => `${portrait(p)}${passer(p.relire ? 'Fermer' : 'Passer')}`, rendre: (s, p) => boite(p), entrer: (s, p) => montre(p), sortir: partir,
    pointe: (ev, s, p) => presse(p, () => tourne(p)), image: (dt, t, s, p) => ecrire(p, dt), actions: { passer: () => clore(E.mode.params, false) },
  });
  UI.recit = (id, o = {}) => new Promise((r) => {
    const x = T.scenes[id]; if (!x || !x.lignes.length) { if (!o.relire && UI.s) J.histoire.lire(UI.s, id); r(false); return; }
    const p = { id, fond: x.fond, lignes: x.lignes, i: 0, relire: !!o.relire, suite: !!o.suite, fini: r, gens: [...new Set(x.lignes.map((l) => l.qui))].filter((q) => q !== 'systeme' && q !== 'recit') };
    UI.entrer(id === 'eveil' ? 'eveil' : 'recit', p);
  });
  /* tout ce qui attend d'être lu, d'une traite */
  async function lireTout() {
    const s = UI.s; let n = 0; while (UI.s === s && s.histoire.file.length && n++ < 12) { const id = s.histoire.file[0]; await UI.recit(id, { suite: true }); if (UI.s !== s || s.histoire.file[0] === id) break; J.histoire.verifier(s); }
    if (E.mode && ['recit', 'eveil'].includes(E.mode.nom)) UI.sortir(); if (enRoute) { enRoute = false; if (vu) vu.a.aventure = true; UI.aller('aventure'); }
  }

  // ================================================================== l'Éveil : cinq coups dans le noir
  /* Le récit vient de DATA.textes.scenes.eveil. Il est découpé en temps forts : la nuit, les coups, la voix, le bilan, la classe, les verrous, le feu. */
  function pas(s) {
    const L = T.scenes.eveil.lignes, iv = L.findIndex((l) => l.qui !== 'recit'), mots = []; for (const l of L.slice(1, iv)) for (const m of l.t.matchAll(/([^\s.]+)\s:\s([^.]+)\./g)) mots.push([m[1], UI.maj(m[2].trim())]);
    const c = s.compteurs, N = J.lire(s.parQualite, 0), faits = [['marteau', 'Coups de marteau pour rien', c.frappes], ['renforcer', 'Renforts manqués', c.renfortsRates], ['gemme-0', 'Pièces Normales', N], ['crane', 'Défaites', c.defaites]].filter((x) => x[2] > 0);
    faits.push(['or', 'Dette de naissance', 500], ['guigne', 'Guigne', 100, NB + '%']); const l = [{ g: 'nuit', dit: L[0], i: 0 }]; if (mots.length) l.push({ g: 'coups', mots }); let bilan = 0, apres = false;
    const nb = L.slice(iv).filter((x) => x.qui === 'systeme').findIndex((x) => /^Verdict/.test(x.t)) || 3;
    for (const x of L.slice(iv)) { const i = L.indexOf(x); if (/^CLASSE/.test(x.t)) l.push({ g: 'classe', dit: x, i }); else if (/^Verrous/.test(x.t)) { l.push({ g: 'verrous', dit: x, i }); apres = true; } else if (x.qui === 'systeme') { bilan++; l.push({ g: 'bilan', dit: x, i, faits: faits.slice(0, bilan >= nb ? 99 : Math.ceil((faits.length * bilan) / nb)), verdict: /^Verdict/.test(x.t) }); } else l.push({ g: apres ? 'feu' : 'voix', dit: x, i }); }
    return l;
  }
  const VERROUS = [2, 3, 4, 5], ecartes = [[16, 0], [-15, 3], [13, -4], [8, 5], [0, 0]];
  function temps(p) {
    const x = p.pas[p.k]; p.te = 0; const l = x.dit; if (l) UI.partage.recit = { id: 'eveil', ligne: x.i, gens: p.gens, parle: l.qui, hum: l.hum || 'neutre' };
    if (x.g === 'coups') { dire(p, null); p.coup = 0; UI.partage.recit = { id: 'eveil', ligne: p.pas[p.k + 1].i - 1, gens: p.gens, parle: 'recit', hum: 'neutre', coup: 0 }; } else dire(p, l); if (x.g === 'verrous') p.leves = 0;
    if (x.g === 'classe') { UI.son('q5', { delay: 0.25 }); UI.vibre([20, 60, 40]); } if (x.g === 'feu' && p.pas[p.k - 1].g !== 'feu') { UI.son('soufflet'); UI.son('frappe', { delay: 0.2, pitch: 0.7 }); }
  }
  function avance(p) { // la suite, ou la fin
    const x = p.pas[p.k]; if (x.g === 'verrous' && p.leves < 4) { while (p.leves < 4) lever(p); return; } if (++p.k < p.pas.length) temps(p); else clore(p, true);
  }
  function lever(p) { const q = VERROUS[p.leves++]; UI.son('q' + q, { vol: 0.8 }); UI.vibre(14); UI.rendre(); requestAnimationFrame(() => requestAnimationFrame(() => { const el = UI.app.querySelector(`.mo-verrous [data-k="v${q}"]`); if (el) KIT.etincelles(el, { n: 12 + q * 4 }); })); }
  /* où est l'enclume noire, en pixels de page ; et l'anneau qui se referme dessus, dessiné au pixel */
  function cible(p) { const V = UI.vue && UI.vue.courante, N = root.RIG && root.RIG.ROOM && root.RIG.ROOM.NOIRE; if (!V || !N || V.ox == null) return null; const S = UI.app.querySelector('.k-scene'), u = UI.vue.st.u, w = S.clientWidth, h = S.clientHeight, e = ecartes[p.coup % 5]; return [pair(w / 2 + (N.x + V.ox - V.W / 2 + e[0]) * u), pair(h - (V.H - N.top - V.oy - e[1]) * u)]; }
  function anneau(p) {
    const c = UI.app.querySelector('.mo-anneau'); if (!c) return; const x = c.getContext('2d'), a = cible(p); x.clearRect(0, 0, 80, 80); if (!a || p.sonne) return; c.style.transform = `translate(${a[0] - 80}px, ${a[1] - 80}px)`;
    const u = UI.calme() ? 0.4 : 1 - Math.min(1, ((p.te - (p.dernier || 0)) % 1.5) / 1.1), rond = (r, coul) => { x.fillStyle = coul; for (let i = 0, n = Math.ceil(r * 7); i < n; i++) x.fillRect(Math.round(39.5 + Math.cos((i / n) * 6.2832) * r), Math.round(39.5 + Math.sin((i / n) * 6.2832) * r), 1, 1); };
    const juste = u < 0.12; rond(10, juste ? '#ffffff' : '#8fd3ff'); rond(11, juste ? '#ffd97a' : '#3f9bff'); rond(12 + u * 26, juste ? '#ffd97a' : '#dff6ff'); rond(13 + u * 26, juste ? '#ff9c2e' : '#3f9bff');
  }
  function cogner(p) { // chaque coup est bon, puisqu'aucun ne l'est. Et chacun éclaire un peu plus la pièce.
    const l = p.pas[p.k].mots; if (p.coup >= l.length || p.te - (p.dernier || 0) < 0.32) return; p.dernier = p.te; p.coup++; const fin = p.coup === l.length, k = p.coup; UI.partage.recit.coup = Math.round((5 * k) / l.length); // la scène fait le reste
    UI.son(fin ? 'parfait' : 'rate', { pitch: fin ? 0.6 : 0.8 + k * 0.05 }); if (fin) { UI.son('systeme', { delay: 0.35 }); UI.son('q4', { delay: 0.2, pitch: 0.6 }); } UI.vibre(fin ? [40, 60, 80] : 20); p.sonne = fin ? p.te : 0; UI.rendre();
  }
  const holo = (cle, html, cls = '') => `<div class="mo-haut" data-k="${cle}"><section class="k-holo ${cls}">${html}</section></div>`;
  UI.mode('eveil', {
    hauteur: ouvre, musique: (p) => (p.k > 1 ? 'titre' : null),
    scene: () => ({ nom: 'recit', params: { fond: 'forge-nuit' } }),
    entrer: (s, p) => { p.pas = pas(s); p.k = 0; UI.son('soufflet', { pitch: 0.5 }); temps(p); }, sortir: partir,
    sur: (s, p) => {
      const x = p.pas[p.k], g = x.g; let h = '';
      if (g === 'coups') h = '<canvas class="mo-anneau" width="80" height="80" data-k="anneau" data-fige></canvas>' + (p.coup ? `<p class="mo-coup ${p.coup === x.mots.length ? 'mo-coup--fin' : ''}" data-k="m${p.coup}">${UI.txt(x.mots[p.coup - 1][1])}</p>${p.coup === x.mots.length ? '<div class="mo-voile mo-voile--bleu" data-k="bleu"></div>' : ''}` : '');
      else if (g === 'bilan') h = holo('bilan', `<h3 class="mo-dossier">Dossier : échecs</h3><ul class="mo-faits">${x.faits.map(([i, nom, v, u]) => `<li data-k="${i}">${UI.ico(i, 32)}<span>${nom}</span><b data-fige data-de="${v}" data-u="${u || ''}"></b></li>`).join('')}</ul>${x.verdict ? '<p class="mo-verdict" data-k="verdict">' + UI.txt(x.dit.t.split(/\s:\s/).pop().replace(/\.$/, '').toUpperCase()) + '</p>' : ''}`);
      else if (g === 'classe') h = holo('classe', `<div class="k-holo__objet mo-classe"><span class="k-rayons k-rayons--froids"></span>${UI.ico('marteau', 96)}</div><p class="k-holo__titre">Classe légendaire</p><h2 class="k-holo__nom r-4">Héritier d’Orvane</h2>`);
      else if (g === 'verrous') h = holo('verrous', `<h3 class="mo-dossier">Verrous</h3><ul class="mo-verrous">${VERROUS.map((q, i) => `<li data-k="v${q}" class="${i < p.leves ? 'is-ouvert r-' + q : ''}">${UI.ico('gemme-' + (i < p.leves ? q : 'vide'), 48)}${`<i class="mo-cadenas">${UI.ico('cadenas', 32)}</i>`}<b>${UI.txt(D.qualites[q].nom)}</b></li>`).join('')}</ul>`);
      else h = portrait(p, x.dit.qui === 'orvane' ? 'mo-buste--spectre' : '');
      return h + passer(p.relire ? 'Fermer' : 'Passer');
    },
    rendre: (s, p) => {
      const x = p.pas[p.k]; if (x.g !== 'coups') return boite(p); const m = p.coup ? x.mots[p.coup - 1] : null;
      return `<div class="mo-bas" data-k="coups"><section class="mo-compte"><ol>${x.mots.map((q, i) => `<li data-k="c${i}" class="${i < p.coup ? 'is-fait' : i === p.coup ? 'is-tour' : ''}"></li>`).join('')}</ol><p data-k="p${p.coup}">${m ? UI.txt(`${m[0]} : ${m[1].charAt(0).toLowerCase()}${m[1].slice(1)}.`) : 'Frappe l’enclume.'}</p></section></div>`;
    },
    image: (dt, t, s, p) => {
      const g = p.pas[p.k].g; p.te += dt; ecrire(p, dt); if (g === 'coups') { anneau(p); if (p.sonne && p.te - p.sonne > (UI.calme() ? 0.6 : 1.8)) { p.sonne = 0; avance(p); UI.musique(); } }
      if (g === 'verrous' && p.leves < 4 && p.te > 0.9 + p.leves * 0.42) lever(p);
      if (g === 'bilan') UI.app.querySelectorAll('.mo-faits b').forEach((b) => { if (b._fait) return; b._fait = true; const v = +b.dataset.de, u = b.dataset.u; KIT.compte(b, 0, v, { duree: 600 }); if (u) setTimeout(() => { b.textContent = UI.n(v) + u; }, 640); UI.son('frappe', { pitch: 1.5, vol: 0.25 }); });
    },
    pointe: (ev, s, p) => { if (p.pas[p.k].g !== 'coups') return presse(p, () => avance(p)); if (p.sonne) { if (p.te - p.sonne > 0.45) p.sonne = p.te - 9; } else cogner(p); }, actions: { passer: () => { const p = E.mode.params; p.saute = p.pas[p.k].g === 'nuit' || p.k < p.pas.findIndex((x) => x.g === 'classe'); clore(p, !p.saute); if (p.saute && !p.relire) { const v = p.pas.find((x) => x.g === 'verrous'); noter({ p: 10, msg: 'Classe légendaire.', petit: 'marteau', nom: 'Héritier d’Orvane', sous: v ? v.dit.t : '', or: true }); } } },
  });

  // ================================================================== l'écran titre
  let vuTitre = false; // la page montre déjà le titre pendant le chargement : la première fois, il reste en place
  UI.mode('titre', {
    hauteur: (H) => pair(H), musique: 'titre', scene: () => ({ nom: 'frappe', params: { mode: 'braise' } }), rendre: () => '',
    entrer: (s, p) => { p.t = 0; p.note = null; p.avant = !vuTitre; vuTitre = true; }, sortir: () => { delete UI.partage.frappe; },
    sur: (s, p) => `<div class="mo-titre ${p.note ? 'is-frappe' : ''}">${p.avant ? `<div class="mo-avant ${p.pret ? 'is-parti' : ''}" data-k="avant"></div>` : ''}<div class="mo-ciel"></div><div class="k-braises" data-n="18" data-h="420" data-fige></div><h1 class="k-logo mo-logo ${p.avant ? 'is-pose' : ''}"><span>L’Héritier<br>de l’Enclume</span></h1>
      <button class="mo-touche" data-act="cogner" data-muet aria-label="Toucher l’enclume"><span>Toucher l’enclume</span></button><p class="mo-pied">${UI.nouveau ? 'Une dette, un marteau, aucune chance.' : `Forge ${J.niveau(s)}${s.vie > 1 ? ` · ${s.vie}e vie` : ''}${s.classe ? ' · Héritier d’Orvane' : ''}`} · v3</p>${p.note ? '<div class="mo-voile mo-voile--titre" data-k="noir"></div>' : ''}</div>`,
    image: (dt, t, s, p) => { p.t += dt * 1000; const b = UI.app.querySelector('.mo-titre .k-braises:empty'); if (b) KIT.braises(b.parentElement); const tour = 1900, a = (Math.floor(p.t / tour) + 1) * tour - 300; UI.partage.frappe = { t: p.t, anneaux: [{ a: p.note ? 0 : a, vole: 1300, x: 0.5, note: p.note }] }; const V = UI.vue && UI.vue.courante; if (p.avant && !p.pret && V && V.pret) { p.pret = true; UI.rendre(); } if (p.note && !p.juste && V && V.fx && V.fx.n) V.fx.n.length = 0; },
    pointe: (ev, s, p) => frapperTitre(p), actions: { cogner: () => frapperTitre(E.mode.params) },
  });
  async function frapperTitre(p) {
    if (p.note) return; const f = UI.partage.frappe, a = f && f.anneaux[0]; p.juste = !!a && Math.abs(a.a - f.t) < 140; p.note = 2; UI.son('parfait', { pitch: 0.9 }); UI.son('coup', { vol: 0.5 }); UI.vibre(30); UI.rendre(); await attendre(1150); if (!E.mode || E.mode.params !== p) return;
    const s = UI.s; J.histoire.verifier(s); if (UI.nouveau || s.histoire.file[0] === 'intro') { UI.nouveau = false; occupe = true; try { await lireTout(); } finally { occupe = false; } if (E.mode && E.mode.nom === 'titre') UI.sortir(); } else UI.sortir();
  }

  // ================================================================== annonces du SYSTÈME : tout ce qui tombe ensemble tient dans une seule fenêtre
  let lot = [], lotT = 0, occupe = false, tait = {}, vu = null; const LIEUX = {
    creuset: ['creuset', 'Le Creuset', 'Trois pièces en trop en font une belle. Et certaines armes n’attendent que toi.'], contrats: ['contrat', 'Contrats', 'La Cité achète tes pièces, et paie en gemmes.'],
    aventure: ['nav-aventure', 'Aventure', 'Dehors, il y a des monstres. Et de quoi forger mieux.'], cite: ['nav-cite', 'Cité', 'On y a besoin d’un forgeron. Discret, si possible.'], mine: ['nav-mine', 'Mine', 'Un mineur creuse déjà. Il siffle.'],
    compagnie: ['equipe', 'Compagnie', 'Quelqu’un veut bien se battre à côté de toi.'], guilde: ['nav-guilde', 'Guilde', 'Une grange, une enclume noire, et beaucoup de place.'], classement: ['duel', 'Classement', 'Tu es dernier. Il y a de la marge.'], chantiers: ['bat-fourneau', 'Chantiers', 'Six bâtiments à relever. Aucun ne se relèvera seul.'], orvane: ['oeuvre', 'L’Œuvre d’Orvane', 'Inachevée depuis mille ans. Elle a faim.'] };
  const noter = (UI.noter = (x) => { lot.push(x); lotT = performance.now(); }); // { p, msg, petit | img, nom, sous, val, lignes, note } ; p : la plus importante prend la page, les autres une ligne
  const ANNONCES = {
    titre: (e) => { const x = T.titres[e.id]; if (!x || tait['titre:' + e.id]) return; noter({ p: 3, msg: 'Titre accordé.', petit: 'etoile', nom: x.nom, sous: x.texte, val: `<small>Talent</small>+1`, lignes: [['marteau', 'Talent', '+1'], ['puissance', 'Force', '+0,5' + NB + '%']] }); },
    rang: (e) => { if (e.perdu || !e.rival) return; noter({ p: 6, msg: 'Classement corrigé.', gens: e.rival.id, petit: 'duel', nom: 'Rang ' + e.rang, sous: `${e.rival.nom} recule d’une case.` }); },
    objectif: (e) => { if (e.id === 'marteau') return; const x = T.objectifs[e.id], o = J.histoire.objectif(UI.s), y = o && o.id !== e.id && T.objectifs[o.id], l = [e.or ? ['or', 'Or', '+' + UI.n(e.or)] : 0, e.eclats ? ['eclats', 'Éclats', '+' + UI.n(e.eclats)] : 0].filter(Boolean); if (x) noter({ p: 4, msg: 'Objectif accompli.', petit: 'parchemin', nom: x.titre, sous: '', val: l.map((v) => UI.ico(v[0], 16) + v[2]).join(' '), lignes: l, note: y ? `Ensuite : ${y.titre}.` : '' }); },
    gemme: (e) => { if (!e.depart) return; noter({ p: 6, msg: 'Gemmes reçues.', petit: 'gemme-grenat-0', nom: 'Cinq gemmes brutes', sous: 'À sertir dans une pièce Épique, ou à garder pour une arme du Creuset.' }); },
    recette: (e) => {
      const s = UI.s; if (e.famille) { const f = D.familles[e.famille]; noter({ p: 5, msg: 'Famille d’armes découverte.', petit: e.famille + '-' + Math.min(9, s.chasse.zone), nom: f.pluriel, sous: f.resume }); return; }
      const m = /^(\D+)(\d+)$/.exec(e.plan || ''); if (!m) return; const t = +m[2], n = J.nomPlan(m[1], 'lame', t).complet; if (Object.keys(s.plans).filter((k) => /\d+$/.exec(k)[0] === m[2]).length === 1) noter({ p: 7, msg: 'Nouveau métal.', petit: 'lingot-' + Math.min(9, t), nom: J.metal(t).nom, sous: `Premier plan : ${n.charAt(0).toLowerCase() + n.slice(1)}.`, metal: t }); else if (!E.mode && E.lieu !== 'aventure') UI.avis(UI.txt(`Plan trouvé : ${n.charAt(0).toLowerCase() + n.slice(1)}`), `${m[1] === 'arme' ? 'lame' : m[1]}-${Math.min(9, t)}`);
    },
  };
  /* un lieu de plus sur la carte, une zone de plus sur la route : on compare avec ce qui était ouvert la seconde d'avant */
  function lieux(s) {
    const a = J.acces(s), z = s.chasse.zoneMax; if (!vu || vu.s !== s || vu.vie !== s.vie) { vu = { s, vie: s.vie, z, a: Object.assign({}, a) }; return; }
    if (z > vu.z) { const x = J.zone(z); noter({ p: 9, msg: 'Une route s’ouvre.', petit: 'zone-' + x.id, nom: x.nom, sous: x.texte }); } vu.z = z;
    for (const k in LIEUX) if (a[k] && !vu.a[k]) { const [i, nom, sous] = LIEUX[k]; noter({ p: k === 'compagnie' || k === 'chantiers' ? 5 : 8, msg: k === 'orvane' ? 'Anomalie sous la forge.' : 'Nouveau lieu.', petit: i, nom, sous }); } vu.a = Object.assign({}, a);
  }
  async function annoncer() {
    const l = lot.sort((a, b) => b.p - a.p), H = UI.app.clientHeight; lot = []; if (!l.length) return; const x = l[0], reste = l.slice(1), max = H < 620 ? 2 : 4, gros = x.img ? x.img : x.gens ? UI.visage(x.gens, 'colere', 64) : UI.ico(x.petit, reste.length || H < 620 ? 64 : 96);
    const rang = (y) => `<span class="mo-aussi__l">${UI.ico(y.petit, 32)}<span><small>${UI.txt(y.msg.replace(/\.$/, ''))}</small><b>${UI.txt(y.nom)}</b></span><em>${y.val || ''}</em></span>`, trop = reste.length - max;
    const note = `${x.note && !reste.length ? UI.txt(x.note) : ''}${reste.length ? `<span class="mo-aussi">${reste.slice(0, trop > 0 ? max - 1 : max).map(rang).join('')}${trop > 0 ? `<span class="mo-aussi__l mo-aussi__plus">et ${trop + 1} autres. Ton nom prend toute la page.</span>` : ''}</span>` : ''}`;
    const fini = UI.systeme({ message: UI.fr(x.msg), objet: gros, nom: UI.txt(x.nom), sous: UI.txt(x.sous), rarete: x.p === 3 || x.or ? 4 : 0, lignes: x.lignes && x.lignes.length ? x.lignes : null, note, bouton: 'Accepter' }), m = [...UI.app.querySelectorAll('.k-modale--froide')].pop();
    if (m) { m.classList.add('mo-annonce'); if (reste.length) m.classList.add('mo-annonce--lot'); if (x.gens) m.classList.add('mo-annonce--gens'); const t0 = performance.now(); m.addEventListener('click', (e) => { if (!e.target.closest('.k-btn') && performance.now() - t0 > 1200) { const b = m.querySelector('.k-btn'); if (b) b.click(); } }); }
    await fini;
  }

  // ================================================================== le retour, après une absence
  UI.retour = (r) => new Promise((ok) => {
    const s = UI.s, gains = [], mat = [], quelle = T.absence.filter((x) => !(/^Suie/.test(x) && !s.dette.atelier) && !(/^Orvane/.test(x) && !s.classe) && !(/^Gaspard/.test(x) && !J.dette.reste(s) && Math.random() < 0.6)), [, qui, mot] = /^([^:]+)\s:\s(.*)$/.exec(parmi(quelle.length ? quelle : T.absence));
    if (r.or > 0) gains.push(['or', 'Or', r.tues ? `${UI.n(r.tues)} monstres de moins` : r.pieces ? 'les apprentis ont vendu' : '', '+' + UI.n(r.or)]);
    r.minerai.forEach((n, t) => { if (n > 0) mat.push([UI.icoMatiere('minerai', t), n, UI.nomMatiere('minerai', t)]); }); r.composants.forEach((n, z) => { if (n > 0) mat.push([UI.icoMatiere('composant', z), n, UI.nomMatiere('composant', z)]); });
    const au = r.auto || {}; if (au.n > 0) { const l = [[au.equipes, 'portée'], [au.gardes, 'gardée'], [au.fusions, 'fusion']].filter((x) => x[0]).slice(0, 2).map(([n, m]) => `${UI.n(n)} ${m}${n > 1 ? 's' : ''}`); gains.push(['auto', 'Forge automatique', l.join(', ') || 'le marteau n’a pas chômé', `${UI.n(au.n)} ${au.n > 1 ? 'pièces' : 'pièce'}`]); }
    if (au.belles > 0) gains.push(['etoile', au.belles > 1 ? 'Merveilles à tremper' : 'Merveille à tremper', 'le marteau t’attend pour la fin', au.belles]);
    if (r.exceptions > 0) gains.push(['marteau', r.exceptions > 1 ? 'Merveilles à finir' : 'Merveille à finir', 'un apprenti n’ose pas', r.exceptions]);
    if (r.rapports > 0) gains.push(['route', r.rapports > 1 ? 'Équipes rentrées' : 'Équipe rentrée', r.rapports > 1 ? 'chacune a sa version des faits' : 'elle a des choses à raconter', r.rapports]);
    if (r.candidats && r.candidats.length) gains.push(['porte', r.candidats.length > 1 ? 'À la porte' : UI.nomRecrue(r.candidats[0]), r.candidats.length > 1 ? UI.nomsRecrues(r.candidats) : 'attend à la porte de la guilde', r.candidats.length]);
    if (r.recettes.length) gains.push(['livre', r.recettes.length > 1 ? 'Plans trouvés' : 'Plan trouvé', r.recettes.slice(0, 2).map((x) => { if (x.famille) return D.familles[x.famille].pluriel; const m = /^(\D+)(\d+)$/.exec(x.plan); return m ? J.nomPlan(m[1], 'lame', +m[2]).complet : ''; }).join(', '), r.recettes.length]);
    const petits = [['serie', r.pieces, 'Pièces'], ['ardents', r.ardents, 'Ardents'], ['commande', r.commandes, 'Commandes'], ['etoile', r.etoiles.length, 'Étoiles']].filter((x) => x[1] > 0), large = (cls, l) => ['<i hidden></i>', `<span class="${cls}">${l.join('')}</span>`, '', ''];
    const lignes = gains.map(([i, l, d, v]) => [UI.ico(i, 32), UI.txt(l), UI.txt(d), v]); if (mat.length) lignes.splice(gains[0] && gains[0][0] === 'or' ? 1 : 0, 0, large('mo-mat', mat.slice(0, 8).map(([i, n, nom]) => `<span role="img" aria-label="${UI.txt(nom)} : ${UI.n(n)}">${UI.ico(i, 24)}${UI.n(n)}</span>`)));
    if (petits.length) lignes.push(large('mo-petits', petits.map(([i, n, l]) => `<span>${UI.ico(i, 24)}<small>${l}</small><b>${UI.n(n)}</b></span>`))); if (!lignes.length) lignes.push([UI.ico('sablier', 32), 'Rien n’a bougé', 'pas même la poussière', '']);
    UI.son('quete'); KIT.absence({ hote: UI.app, duree: UI.duree(r.duree), gains: lignes, bouton: lignes[0][1] !== 'Rien n’a bougé' ? 'Encaisser' : 'Reprendre' }).then(() => { UI.son('piece'); UI.rendre(); ok(); });
    const m = [...UI.app.querySelectorAll('.k-registre')].pop(); if (!m) return; m.classList.add('mo-retour'); const id = qui.toLowerCase(); m.querySelector('.k-tampon').after(UI.cree(`<div class="mo-mot">${UI.visage(id, 'sourire', 64, 'k-portrait--s')}<p><b>${UI.txt(qui)}</b>${UI.txt(mot)}</p></div>`));
    const ul = m.querySelector('ul'); if (r.plein) ul.after(UI.cree(`<p class="mo-plein">${UI.ico('sablier', 16)}<span>Au bout de ${UI.duree(r.compte)}, tout était plein. La forge en a profité pour souffler.</span></p>`)); const suite = () => m.classList.toggle('a-suite', ul.scrollHeight - ul.clientHeight - ul.scrollTop > 6); ul.after(UI.cree(`<i class="mo-encore" aria-hidden="true">${KIT.ico('chevron-b')}</i>`)); ul.addEventListener('scroll', suite, { passive: true }); requestAnimationFrame(suite); const li = [...ul.children]; li.forEach((e, i) => { e.style.animationDelay = (0.35 + i * 0.16).toFixed(2) + 's'; if (e.querySelector('.mo-mat, .mo-petits')) e.className = 'mo-li-mat'; });
    if (!UI.calme()) li.forEach((e, i) => setTimeout(() => { if (e.isConnected && !m.classList.contains('is-tout')) UI.son('piece', { pitch: 0.9 + i * 0.06, vol: 0.4 }); }, 380 + i * 160)); m.closest('.k-modale').addEventListener('pointerdown', () => m.classList.add('is-tout'), { once: true });
  });

  // ================================================================== la renaissance : tout fond, tout coule dans l'Œuvre, et c'est le matin
  const DUREES = { fond: 3400, coule: 3600, blanc: 1300 }, APRES = { fond: 'coule', coule: 'blanc', blanc: 'matin' };
  function etape(p, e) { p.etape = e; p.t = 0; if (e === 'coule') { UI.son('fonte'); UI.son('trempe', { delay: 0.5 }); UI.vibre([20, 40, 60]); } if (e === 'blanc') UI.son('renaissance'); if (e === 'matin') UI.son('clochette', { pitch: 0.7, delay: 0.4 }); UI.rendre(); }
  UI.mode('renaissance', {
    hauteur: (H) => pair(H), musique: 'titre', arrete: true, rendre: () => '', scene: (s, p) => (p.etape === 'matin' ? { nom: 'forge', params: { matin: s.vie } } : { nom: 'frappe', params: { mode: 'braise' } }),
    entrer: (s, p) => { etape(p, 'fond'); }, sortir: (s, p) => { delete UI.partage.frappe; if (!p.clos) { p.clos = true; p.fini(); } },
    sur: (s, p) => {
      const e = p.etape, o = p.pour;
      if (e === 'fond') return `<div class="mo-fonte">${p.choses.map((h, i) => `<i data-k="f${i}" style="--x:${14 + ((i * 37) % 73)}%;--d:${(0.15 + i * 0.17).toFixed(2)}s">${h}</i>`).join('')}</div><p class="mo-parole" data-k="p1">Tout fond.</p>`;
      if (e === 'coule' || e === 'blanc') return `<div class="mo-oeuvre" data-k="oeuvre"><div class="mo-voile mo-voile--sombre"></div><div class="mo-coulees">${[0, 1, 2, 3, 4].map((i) => `<i style="--x:${18 + i * 16}%;--d:${(i * 0.13).toFixed(2)}s"></i>`).join('')}</div><div class="mo-coeur"><span class="k-rayons"></span>${UI.ico('oeuvre', 128)}${o ? `<i class="mo-don">${o.ico}</i>` : ''}</div>
        <p class="mo-parole mo-parole--bas">${o ? `${o.nom} rejoint l’Œuvre.` : 'L’Œuvre prend tout le reste.'}</p><div class="mo-jauge">${UI.jauge(p.t > 1300 || UI.calme() ? p.oeuvre[1] : p.oeuvre[0], '', p.t > 1300 && p.niveaux ? `Niveau ${s.oeuvre.niveau}` : '')}</div></div>${e === 'blanc' ? '<div class="mo-voile mo-voile--blanc" data-k="blanc"></div>' : ''}`;
      const stat = (i, n, l) => `<li>${UI.ico(i, 32)}<b>${n}</b><small>${l}</small></li>`;
      return `<div class="mo-voile mo-voile--aube" data-k="aube"></div><section class="k-papier k-registre mo-matin" data-k="matin"><h2>Un matin neuf</h2><p class="k-tampon">${s.vie}e vie</p>
        <h3>Le feu te rend</h3><ul class="mo-gagne">${stat('braises', '+' + UI.n(p.braises), 'braises')}${stat('oeuvre', '+' + UI.pct(J.oeuvreMult(s) - 1), 'force, par l’Œuvre')}</ul>
        <h3>Tes mains ont gardé</h3><ul class="mo-garde">${stat('livre', Object.keys(s.plans).length, 'plans')}${stat('etoile', Object.keys(s.maitrise).reduce((a, k) => a + J.etoiles(s, k), 0), 'étoiles')}${stat('parchemin', J.nbTitres(s), 'titres')}${stat('coeur', Object.keys(s.clients).length, 'amis')}</ul>
        <div class="k-brulure">${UI.btn('Rallumer', { act: 'rallumer', cls: 'k-btn--chaud k-btn--forge k-btn--large' })}</div></section>`;
    },
    image: (dt, t, s, p) => { p.t += dt * 1000; if (p.etape === 'matin') UI.partage.heure = 7; else UI.partage.frappe = { t: 0, anneaux: [] }; if (p.etape === 'fond' && p.t > 400 + p.sons * 170 && p.sons < p.choses.length) { p.sons++; UI.son('fonte', { vol: 0.3, pitch: 0.8 + p.sons * 0.04 }); } if (DUREES[p.etape] && p.t > (UI.calme() ? 900 : DUREES[p.etape])) etape(p, APRES[p.etape]); },
    pointe: (ev, s, p) => { if (APRES[p.etape] && p.t > 250) etape(p, APRES[p.etape]); }, actions: { rallumer: () => { const s = UI.s; UI.son('soufflet'); if (J.acces(s).orvane && D.ordreArbre.some((k) => J.arb(s, k) < D.arbre[k].max && s.braises >= J.lignee.coutArbre(s, k))) UI.aller('forge', 'orvane', { souffler: true }); /* des braises en main : on les souffle d'abord */ else UI.aller('forge', 'enclume'); } },
  });
  UI.renaitre = (o = {}) => new Promise((ok) => {
    const s = UI.s, g = J.lignee.gains(s), porte = J.portes(s), choses = porte.filter((x) => x !== g.objet).map((x) => UI.icoObjet(x, 64)), av = s.oeuvre.points / J.oeuvreBesoin(s), pour = g.objet ? { nom: UI.nomObjet(g.objet), ico: UI.icoObjet(g.objet, 96) } : null;
    s.objets.filter((x) => !porte.includes(x)).slice(0, 5).forEach((x) => choses.push(UI.icoObjet(x, 48))); s.minerai.forEach((n, t) => { if (n >= 1 && choses.length < 12) choses.push(UI.ico(UI.icoMatiere('minerai', t), 48)); }); for (let i = 0; i < 3; i++) choses.push(UI.ico('or', 32));
    const r = J.lignee.renaitre(s, Date.now()); if (!r.ok) { UI.tente(r, o.el); ok(r); return; } UI.sauver();
    UI.entrer('renaissance', { choses, pour, sons: 0, braises: r.gains.braises, niveaux: r.gains.niveaux || 0, oeuvre: [av, r.gains.niveaux ? 1 : s.oeuvre.points / J.oeuvreBesoin(s)], fini: () => ok(r) });
  });

  // ================================================================== le canal de Satelle : une ligne au bas de la scène
  const C = { file: [], fin: 0, prochain: 0, ambiance: 0, el: null, dit: [] }, TEINTES = ['#ffd97a', '#a8ea8a', '#8fd3ff', '#ffb27a', '#e6b0ff', '#ff9c9c'];
  const teinte = (nom) => { let h = 0; for (const c of nom) h = (h * 31 + c.charCodeAt(0)) % 997; return TEINTES[h % TEINTES.length]; };
  UI.canal = (t, qui) => { if (!t) return; const m = qui ? [0, qui, t] : /^([^:]{2,28})\s:\s(.*)$/.exec(t) || [0, '', t]; C.file.push({ qui: m[1], t: m[2], a: performance.now() }); if (C.file.length > 3) C.file.shift(); };
  const piocher = (l, sauf) => { const libres = l.filter((x) => !C.dit.includes(x) && !(sauf && x.startsWith(sauf))), x = parmi(libres.length ? libres : l); C.dit.push(x); if (C.dit.length > 60) C.dit.shift(); return x; };
  const reagir = (cle, v, chance = 1) => { const l = T.canal.evenement[cle]; if (!l || Math.random() > chance) return; UI.canal(UI.rempli(piocher(l, v && v.rival), Object.assign({ heros: 'Ilan' }, v))); };
  const REACTIONS = {
    'boss:fin': (e) => { if (e.fuite) return; const b = D.boss[e.id] || {}, v = { boss: b.nom, zone: J.zone(e.zone != null ? e.zone : UI.s.chasse.zone).nom }; if (e.gagne) reagir('boss', v, e.premiere ? 1 : 0.4); else reagir('boss-perdu', v); },
    'forge:fini': (e) => { const o = e.objet; if (o && o.q >= 3) reagir(['unique', 'legendaire', 'mythique'][Math.min(2, o.q - 3)], { objet: J.nomObjet(o) }); }, rang: (e) => { if (!e.perdu && e.rival) reagir('rang', { rival: e.rival.nom, rang: e.rang }); },
    'duel:fin': (e) => { if (!e.gagne && e.rival) reagir('duel-perdu', { rival: e.rival.nom || UI.nomGens(e.rival) }); }, livraison: (e) => reagir('livraison', { client: D.clients[e.client].court, objet: J.nomObjet(e.objet) }, 0.6), renfort: (e) => { if (e.reussi && [8, 10, 15].includes(e.plus)) reagir('plus' + e.plus, { objet: J.nomObjet(e.objet) }); },
    classe: () => reagir('classe'), renaissance: () => reagir('renaissance'), scelle: () => reagir('scelle'), titre: (e) => reagir('titre', { titre: (T.titres[e.id] || {}).nom }, 0.35), avantposte: (e) => reagir('avantposte', { zone: J.zone(e.zone).nom }), client: (e) => reagir('client', { client: D.clients[e.client].court }),
  };
  function canal(t) {
    const el = C.el && C.el.isConnected ? C.el : (C.el = UI.app && UI.app.querySelector('.k-canal')), s = UI.s; if (!el || !s) return; const calme = E.mode || E.feuilles.length || UI.app.querySelector('.k-modale');
    if (!el.hidden) { if (calme || t > C.fin) { el.hidden = true; UI.poser(el, ''); } return; } if (calme) { C.prochain = Math.max(C.prochain, t + 1500); return; } if (t < C.prochain) return;
    while (C.file.length && t - C.file[0].a > 90000) C.file.shift(); let m = C.file.shift(); if (!m) { if (!C.ambiance) C.ambiance = t + 25000; if (t < C.ambiance || !s.chasse.ouverte) return; const x = /^([^:]{2,28})\s:\s(.*)$/.exec(piocher(T.canal.ambiance)); if (!x) return; m = { qui: x[1], t: x[2] }; }
    UI.poser(el, `<span class="mo-canal">${m.qui ? `<b style="color:${teinte(m.qui)}">${UI.txt(m.qui)}</b> ` : ''}${UI.txt(m.t)}</span>`); el.hidden = false; const ligne = el.firstElementChild, trop = ligne.scrollWidth - el.clientWidth + 20; let duree = 6000;
    if (trop > 20) { if (UI.calme()) el.classList.add('mo-canal--deux'); else { el.classList.remove('mo-canal--deux'); duree = 3600 + trop * 14; ligne.style.setProperty('--dx', -pair(trop) + 'px'); ligne.style.setProperty('--dt', (trop * 0.011).toFixed(2) + 's'); ligne.style.setProperty('--pas', Math.round(trop / 2)); ligne.classList.add('is-long'); } } else el.classList.remove('mo-canal--deux');
    C.fin = t + duree; C.prochain = t + 20000; C.ambiance = t + 38000 + Math.random() * 40000;
  }

  // ================================================================== le veilleur : quatre fois par seconde, il regarde si quelque chose attend
  UI.ecouter((e, s) => {
    if (e.type === 'classe') tait['titre:heritier'] = 1;                                           // l'Éveil l'a déjà dit, et mieux
    if (e.type === 'renaissance') { tait['titre:deuxieme-vie'] = tait['titre:cinquieme-vie'] = 1; vu = null; }
    if (ANNONCES[e.type]) ANNONCES[e.type](e, s); if (REACTIONS[e.type]) REACTIONS[e.type](e, s);
  });
  const avant = UI.apresPrise; UI.apresPrise = (s) => { if (avant) avant(s); lot = []; occupe = false; tait = {}; vu = null; C.file.length = 0; };
  const garde = (f) => { occupe = true; UI.moment(() => f().finally(() => { occupe = false; })); };
  let enMode = false; // on vient de quitter un plein écran : l'histoire enchaîne aussitôt, sans laisser voir la forge entre deux
  setInterval(() => {
    const s = UI.s, t = performance.now(); if (!s || !UI.app || root.document.hidden) return; if (enMode && !E.mode) J.histoire.verifier(s); enMode = !!E.mode; if (!E.mode || E.mode.nom !== 'titre') lieux(s); canal(t); if (occupe || E.mode) return;
    if (s.histoire.file.length) garde(lireTout); else if (lot.length && t - lotT > 500) garde(annoncer);
  }, 120);
})(typeof window !== 'undefined' ? window : globalThis);
