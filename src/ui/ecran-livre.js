/* Interface, le livre des œuvres : un album de cachets de cire (un par plan et par qualité), la maîtrise de chaque plan, et les titres. Montré par l'écran du héros. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, R = D.regles, F = J.forge, KIT = root.KIT, NB = '\u00a0', doc = root.document;
  const temps = () => root.performance.now(), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const etat = () => UI.etat.livre || (UI.etat.livre = { page: null, ligne: null });
  UI.groupes = { arme: ['arme'], tenue: ['armure', 'casque', 'gants', 'jambieres', 'bottes'], bijou: ['anneau', 'collier', 'ceinture', 'talisman'] }; // comment on range dix sortes de pièces

  // Les cachets sont dessinés ici, une fois : une goutte de cire par qualité, chacune avec son poinçon, et l'empreinte en creux de celui qui manque.
  const CIRE = [['#4c4e5c', '#8d90a0', '#c4c6d2', '#f4f4fa'], ['#12386f', '#2f78d0', '#6fb4ff', '#d8efff'], ['#43186f', '#8a40d0', '#c080ff', '#f4e4ff'], ['#7a2a10', '#d8601c', '#ff9a4c', '#ffe6c8'], ['#7a4a0c', '#d89a1c', '#ffd23c', '#fffbd8'], ['#6c0e2c', '#c81f4c', '#ff5c7c', '#ffe0e4']];
  const GOUTTE = ['....###.....', '..#######...', '.#########..', '.##########.', '###########.', '############', '############', '.###########', '.##########.', '..#########.', '...######...', '.....##.....'];
  const POINCON = [['..', '##', '##', '..'], ['.##.', '####', '####', '.##.'], ['#..#', '.##.', '.##.', '#..#'], ['.##.', '#..#', '####', '#..#'], ['#.##.#', '######', '.####.', '######'], ['..##..', '#.##.#', '.####.', '######', '..##..', '.#..#.']];
  function cire() {
    const c = doc.createElement('canvas'); c.width = c.height = 12; const x = c.getContext('2d'), plein = (a, b) => (GOUTTE[b] && GOUTTE[b][a] === '#'), regles = [];
    for (let q = -1; q < 6; q++) {
      x.clearRect(0, 0, 12, 12); const [n, m, k, w] = q < 0 ? ['#a97e50', '#e3c795', '#dcbf90', '#dcbf90'] : CIRE[q];
      for (let b = 0; b < 12; b++) for (let a = 0; a < 12; a++) if (plein(a, b)) { const bord = !plein(a - 1, b) || !plein(a + 1, b) || !plein(a, b - 1) || !plein(a, b + 1); if (q < 0) { x.fillStyle = bord ? (plein(a - 1, b) && plein(a, b - 1) ? '#fdf2cf' : n) : m; x.fillRect(a, b, 1, 1); continue; } x.fillStyle = bord ? n : a + b < 7 ? k : m; x.fillRect(a, b, 1, 1); }
      if (q >= 0) { const g = POINCON[q], ox = Math.round(6 - g[0].length / 2), oy = Math.round(6 - g.length / 2); g.forEach((l, j) => [...l].forEach((p, i) => { if (p !== '#') return; x.fillStyle = n; x.fillRect(ox + i, oy + j + 1, 1, 1); x.fillStyle = w; x.fillRect(ox + i, oy + j, 1, 1); })); }
      regles.push(`.he-cire${q < 0 ? '' : `[data-q="${q}"]`}{background-image:${KIT.css(c)}}`);
    }
    const st = doc.createElement('style'); st.textContent = regles.join(''); doc.head.append(st);
  }
  const cachet = (q, oui) => `<i class="he-cire"${oui ? ` data-q="${q}"` : ''} title="${UI.txt(D.qualites[q].nom)}"></i>`;

  const cleDe = (p, t) => J.cle(p.slot, p.famille, t), nbMetaux = (s) => Math.max(6, s.chasse.zoneMax + 1);
  /* quatre signets : les armes, les armures, les bijoux, les titres. Dans chacun, une page par famille ou par emplacement */
  const GROUPES = [['arme', 'Armes', 'lame-1'], ['tenue', 'Armures', 'armure-1'], ['bijou', 'Bijoux', 'anneau-1'], ['titres', 'Titres', 'renom']];
  function pages(s) {
    const l = []; for (const f of D.ordreFamilles) if (s.familles[f]) l.push({ id: f, g: 'arme', slot: 'arme', famille: f, nom: D.familles[f].pluriel, ico: f + '-1' });
    for (const g of ['tenue', 'bijou']) for (const k of UI.groupes[g]) if (F.ouvert(s, k)) l.push({ id: k, g, slot: k, nom: D.pluriels[k], ico: k + '-1' }); l.push({ id: 'titres', g: 'titres', nom: 'Titres', ico: 'renom' }); return l;
  }
  const page = (s) => { const l = pages(s), i = Math.max(0, l.findIndex((p) => p.id === etat().page)); return { l, i, p: l[i] }; };
  const compte = (s, p) => { let n = 0; for (let t = nbMetaux(s) - 1; t >= 0; t--) for (let q = 0; q < 6; q++) if (s.livre[cleDe(p, t) + ':' + q]) n++; return n; };

  function pagePlans(s, p, freres) {
    const e = etat(), max = nbMetaux(s), l = []; let n = 0;
    for (let t = 0; t < max; t++) {
      const cle = cleDe(p, t), connu = F.plan(s, p.slot, t), ouvert = t <= s.chasse.zoneMax, k = J.etoiles(s, cle), m = s.maitrise[cle] || 0, pal = R.maitrise, av = k ? pal[k - 1] : 0, but = pal[k], q = []; let ici = 0;
      for (let i = 0; i < 6; i++) { const oui = !!s.livre[cle + ':' + i]; if (oui) { n++; ici++; } q.push(cachet(i, oui)); }
      const vuPlan = connu || m > 0 || ici > 0, choisi = e.ligne === cle && vuPlan, plan = { slot: p.slot, famille: p.famille, t };
      l.push(`<li class="he-ligne${vuPlan ? '' : ' is-inconnu'}${ici === 6 ? ' is-pleine' : ''}" data-k="${cle}"><button data-act="ligne" data-cle="${cle}"${vuPlan ? '' : ' disabled'} aria-expanded="${choisi}" aria-label="${vuPlan ? UI.nomPlan(plan) : 'Plan inconnu'}, ${ici} cachets sur 6, ${k} étoiles">${UI.icoPlan(plan, 32)}<span class="he-nom">${vuPlan ? `<b>${UI.txt(J.nomPlan(p.slot, p.famille, t).nom)}</b><span class="he-maitre">${UI.ico('etoile', 16)}<b>${k}</b>${but ? UI.jauge((m - av) / (but - av), 'k-jauge--s k-jauge--etoile') : '<small>au sommet</small>'}</span>` : ouvert ? `<b>${UI.txt(J.metal(t).nom)}</b><small>Plan à trouver</small>` : ''}</span><span class="he-cires">${q.join('')}</span></button>
        ${choisi ? `<div class="he-detail"><p>${but ? `Encore <b>${UI.n(Math.ceil(but - m))}</b> pour la ${k + 1}${k ? 'e' : 're'} étoile : +4${NB}% de force. Une pièce faite à la main compte pour dix.` : 'Tu peux le forger les yeux fermés. Tu l’as déjà fait.'}</p>${connu ? UI.btn('Forger', { act: 'forger', d: { slot: p.slot, famille: p.famille, t }, ico: 'marteau', cls: 'k-btn--petit' }) : ''}</div>` : ''}</li>`);
    }
    return `<header class="he-entete"><h2>${UI.txt(p.nom)}</h2><b>${n}<small>/${max * 6}</small></b></header>${freres.length > 1 ? `<div class="he-freres" role="group" aria-label="Pièces">${freres.map((x) => `<button data-act="page" data-p="${x.id}" data-k="${x.id}" aria-pressed="${x === p}" aria-label="${UI.txt(x.nom)}">${UI.ico(x.ico, 32)}</button>`).join('')}</div>` : ''}<ol class="he-lignes">${l.join('')}</ol>`;
  }

  // ------------------------------------------------------------------ les titres
  const C = (k, n) => (s) => [s.compteurs[k] || 0, n], forges = (n) => (s) => [s.forges, n], q = (i) => (s) => [Math.min(1, J.lire(s.parQualite, i)), 1], cachets = (n) => (s) => [Object.keys(s.livre).length, n], plus = (n) => (s) => [Math.max(0, ...s.objets.map((o) => o.plus)), n];
  /* où l'on en est, pour chaque titre qui se compte */
  const AVANCE = { tison: forges(10), forgeron: forges(100), maitre: forges(500), inepuisable: forges(2500), metronome: (s) => [Math.max(0, ...[0, 1, 2, 3, 4, 5].map((q) => s.compteurs['suite' + q] || 0)), 5], oreille: C('belles2', 10), 'mille-coups': C('frappes', 1000), maladroit: (s) => [J.lire(s.parQualite, 0), 50], 'premier-epique': q(2), 'premier-unique': q(3), 'premier-legendaire': q(4), 'premier-mythique': q(5),
    'dix-legendaires': (s) => [J.lire(s.parQualite, 4) + J.lire(s.parQualite, 5), 10], 'plus-cinq': plus(5), 'plus-dix': plus(10), 'plus-quinze': plus(15), tetu: C('renfortsRates', 50), chasseur: C('tues', 100), fleau: C('tues', 5000), legion: C('tues', 100000), bouclier: C('paradesParfaites', 10), miroir: C('paradesParfaites', 200), 'sept-vies': C('defaites', 7),
    libre: (s) => [500 - J.dette.reste(s), 500], riche: C('orGagne', 1e5), cresus: C('orGagne', 1e8), patron: (s) => [s.etablis.length, 4], 'mains-libres': C('auto', 100), usine: C('auto', 5000), 'cinq-etoiles': (s) => [Math.max(0, ...Object.keys(s.maitrise).map((k) => J.etoiles(s, k))), 5], fournisseur: (s) => [s.livraisons, 10], pilier: (s) => [s.livraisons, 60], ami: (s) => [Math.max(0, ...Object.values(s.clients).map((c) => c.n)), 15],
    famille: (s) => [Object.values(s.clients).filter((c) => c.n >= 6).length, 6], eclaireur: C('expeditions', 20), duelliste: C('duels', 1), 'cinquieme-vie': (s) => [s.vie, 5], bibliotheque: cachets(60), encyclopedie: cachets(160), puisatier: (s) => [Math.max(0, s.chasse.zoneMax - 5), 5], garnison: (s) => [[0, 1, 2].filter((z) => J.combat.tenue(s, z)).length, 3], hospitalier: C('visites', 30),
    alliage: C('fusions', 10), 'fondeur-de-reves': C('fusions', 100), 'premiere-legende': (s) => [J.creuset.nb(s), 1], ratelier: (s) => [J.creuset.nb(s), 12], 'toutes-les-legendes': (s) => [J.creuset.nb(s), D.ordreEmblemes.length], eveilleur: (s) => [Math.max(0, ...Object.values(s.emblemes).map((x) => x.r)), 10], 'fournisseur-officiel': C('contrats', 30), pierreux: (s) => [D.ordreGemmes.some((g) => s.gemmes[g][4] > 0) ? 1 : 0, 1], 'bien-habille': (s) => [D.corps.filter((k) => s.porte[k] !== null).length, D.corps.length] };
  /* ce qui raconterait la suite reste caché tant que le joueur n'y est pas */
  const SECRET = { 'mains-libres': (s) => !s.dette.atelier, usine: (s) => !s.dette.atelier, 'gardien-de-vaur': (s) => s.chasse.zoneMax < 3, 'etoile-tombee': (s) => s.chasse.zoneMax < 5, puisatier: (s) => s.chasse.zoneMax < 6, heritier: (s) => !s.classe, 'deuxieme-vie': (s, a) => !a.orvane, 'cinquieme-vie': (s) => s.vie < 2, oeuvre: (s, a) => !a.orvane, garnison: (s, a) => !a.postes, eclaireur: (s, a) => !a.guilde, duelliste: (s, a) => !a.classement, 'dans-les-dix': (s, a) => !a.classement, kaiserslayer: (s, a) => !a.classement, 'numero-un': (s, a) => !a.classement, 'premier-unique': (s) => !s.classe, 'premier-legendaire': (s) => !s.classe, 'premier-mythique': (s) => !s.classe, 'dix-legendaires': (s) => !s.classe, alliage: (s) => !s.classe, 'fondeur-de-reves': (s) => !s.classe, 'premiere-legende': (s) => !s.classe, ratelier: (s) => !J.creuset.nb(s), 'toutes-les-legendes': (s) => !J.creuset.nb(s), eveilleur: (s) => !J.creuset.nb(s), 'fournisseur-officiel': (s) => !J.contrats.ouvert(s), pierreux: (s) => !s.classe, 'bien-habille': (s) => !s.classe };
  let memTitres = { t: -1e9 };
  function pageTitres(s) {
    if (memTitres.s === s && temps() - memTitres.t < 2000) return memTitres.html; const T = D.textes.titres, a = J.acces(s), eus = [], cours = []; let caches = 0;
    for (const id of J.titres.liste) { const d = T[id]; if (!d) continue; if (s.titres[id]) { eus.push(id); continue; } /* un groupe dont on ne connaît personne reste un secret */ const gr = id.startsWith('groupe-') && id.slice(7), ng = gr && J.guilde.CONDITIONS.groupe.n(s, gr); if (gr ? !ng : SECRET[id] && SECRET[id](s, a)) { caches++; continue; } const v = gr ? [ng, D.groupes.find((x) => x.id === gr).liste.length] : AVANCE[id] && AVANCE[id](s); cours.push({ id, v, r: v ? clamp(v[0] / v[1], 0, 0.999) : 0 }); }
    cours.sort((x, y) => y.r - x.r); const n = eus.length;
    const eu = (id) => { const [cond, ...suite] = T[id].texte.split('. '); return `<li class="he-titre-eu" data-k="${id}"><i class="he-cire" data-q="4"></i><span><b>${UI.txt(T[id].nom)}</b><small>${UI.txt(cond + '.' + (suite.length ? ' ' + suite.join('. ') : ''))}</small></span></li>`; };
    const aVenir = ({ id, v, r }) => `<li class="he-titre-la" data-k="${id}"><i class="he-cire"></i><span><b>${UI.txt(T[id].nom)}</b><small>${UI.txt(T[id].texte.split('. ')[0])}</small></span>${v && v[1] > 1 ? `<span class="he-avance"><b>${UI.n(v[0])}<small>/${UI.n(v[1])}</small></b>${UI.jauge(r, 'k-jauge--s')}</span>` : ''}</li>`;
    const html = `<header class="he-entete"><h2>Titres</h2><b>${n}<small>/${J.titres.liste.length}</small></b></header>${n ? `<p class="he-bonus">${n > 1 ? 'Ensemble' : 'À lui seul'} : <b>+${n}</b> de talent, <b>+${UI.dec(n * 0.5)}${NB}%</b> de force</p>` : ''}
      ${cours.length ? `<h3 class="he-inter">À portée de main</h3><ul class="he-titres">${cours.slice(0, 3).map(aVenir).join('')}</ul>` : ''}${n ? `<h3 class="he-inter">Obtenus</h3><ul class="he-titres">${eus.reverse().map(eu).join('')}</ul>` : ''}${cours.length > 3 ? `<h3 class="he-inter">Un jour</h3><ul class="he-titres">${cours.slice(3).map(aVenir).join('')}</ul>` : ''}${caches ? `<p class="he-bonus">Et ${caches} autre${caches > 1 ? 's' : ''}, à l’encre invisible.</p>` : ''}`;
    memTitres = { s, t: temps(), html }; return html;
  }
  function rendreLivre(s) {
    const { l, p } = page(s), x = p.slot ? compte(s, p) : 0;
    return `<div class="he-signets" role="tablist" aria-label="Pages du livre">${GROUPES.filter(([g]) => l.some((y) => y.g === g)).map(([g, nom, ico]) => `<button role="tab" data-act="page" data-p="${g === p.g ? p.id : l.find((y) => y.g === g).id}" data-k="${g}" aria-selected="${g === p.g}">${UI.ico(ico, 32)}<span>${nom}</span></button>`).join('')}</div>
      <article class="k-papier he-page" data-k="page-${p.id}" data-n="${x}">${p.slot ? pagePlans(s, p, l.filter((y) => y.g === p.g)) : pageTitres(s)}</article>`;
  }
  function quaiLivre(s) {
    const { l, i } = page(s), n = Object.keys(s.livre).length;
    return `<div class="k-ligne he-feuilleter">${UI.btn('', { act: 'tourner', d: { sens: -1 }, ico: 'gauche', cls: 'k-btn--carre', off: i === 0, aria: 'Page précédente' })}<p class="k-suite"><b class="k-nombre">${UI.n(n)} cachet${n > 1 ? 's' : ''}</b><small>+${UI.dec(n * 0.25, 2)} de talent</small></p>${UI.btn('', { act: 'tourner', d: { sens: 1 }, ico: 'droite', cls: 'k-btn--carre', off: i === l.length - 1, aria: 'Page suivante' })}</div>`;
  }
  const ouvrirPage = (id) => { const e = etat(); if (e.page === id) return; e.page = id; e.ligne = null; const p = UI.app.querySelector('.k-panneau'); if (p) p.scrollTop = 0; };
  UI.livre = {
    rendre: rendreLivre, quai: quaiLivre, ouvrir: ouvrirPage, oublier: () => { memTitres.t = -1e9; },
    actions: {
      page: (d) => ouvrirPage(d.p), tourner: (d) => { const { l, i } = page(UI.s), p = l[i + +d.sens]; if (p) ouvrirPage(p.id); },
      ligne: (d) => { const e = etat(); e.ligne = e.ligne === d.cle ? null : d.cle; },
      forger: (d) => UI.aller('forge', 'enclume', { plan: { slot: d.slot, famille: d.famille || undefined, t: +d.t } }),
    },
  };
  cire();
})(typeof window !== 'undefined' ? window : globalThis);
