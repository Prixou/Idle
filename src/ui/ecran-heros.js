/* Interface, écran Héros : ce qu'Ilan porte, le sac, et le livre des œuvres (cachets, maîtrise, titres). */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, R = D.regles, KIT = root.KIT, NB = '\u00a0', doc = root.document;
  const temps = () => root.performance.now(), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  /* les choix du joueur sur cet écran : ils disparaissent avec la partie */
  const etat = () => UI.etat.heros || (UI.etat.heros = { filtre: '', tri: 'force', page: null, ligne: null });
  const petit = () => (UI.app ? UI.app.clientHeight : 700) < 620;                                 // petit écran : la scène n'a pas la place de porter les cases

  // ================================================================== le sac, examiné une seule fois par changement
  // Comparer une pièce rejoue toutes les statistiques : on ne le fait que si le sac, l'équipement ou la force ont bougé.
  let vu = { s: null, cle: 0, t: 0 };
  function sac(s) {
    let c = J.puissance(s) | 0; for (const o of s.objets) c = (Math.imul(c, 31) + o.id * 97 + o.plus * 13 + o.t * 7 + o.q + (o.verrou ? 5 : 0) + (o.neuf ? 3 : 0)) | 0; for (const k of D.ordre) c = (Math.imul(c, 31) + (s.porte[k] || 0)) | 0;
    if (vu.s === s && vu.cle === c && temps() - vu.t < 15000) return vu;
    const base = J.puissance(s), l = [], meilleur = {}, porte = new Set(D.ordre.map((k) => s.porte[k]));
    for (const o of s.objets) { const p = porte.has(o.id), f = p ? base : J.apercu(s, o).puissance[1], x = { o, porte: p, f, mieux: !p && f > base * 1.004 }; l.push(x); if (x.mieux && (!meilleur[o.slot] || meilleur[o.slot].f < f)) meilleur[o.slot] = x; }
    return (vu = { s, cle: c, t: temps(), l, meilleur, nMieux: Object.keys(meilleur).length, surplus: J.surplus(s, 2).length, tries: {} });
  }
  const RANG = { arme: 0, armure: 1, casque: 2, anneau: 3 };
  /* la liste montrée : ce qu'on porte d'abord, puis selon le tri choisi */
  function liste(s, filtre, tri) {
    const v = sac(s), k = filtre + '|' + tri; if (v.tries[k]) return v.tries[k];
    return (v.tries[k] = v.l.filter((x) => !filtre || x.o.slot === filtre).sort((a, b) => b.porte - a.porte || (a.porte ? RANG[a.o.slot] - RANG[b.o.slot] : tri === 'neuf' ? b.o.id - a.o.id : b.mieux - a.mieux || b.f - a.f || b.o.id - a.o.id)));
  }

  // ================================================================== la puissance roule jusqu'à sa valeur
  const P = { s: null, but: 0, vu: 0, roule: false, gain: 0, t: -1e9, stats: null, av: null };
  function suivrePuissance(s) {
    const n = J.puissance(s), st = J.stats(s); if (P.s !== s) { P.s = s; P.but = P.vu = n; P.gain = 0; P.stats = st; P.av = null; return; }
    if (P.stats !== st) { if (P.stats && P.but !== n && (!P.av || temps() - P.t > 1200)) P.av = P.stats; P.stats = st; }
    if (n === P.but) return; const suite = temps() - P.t < 1200; P.gain = (suite ? P.gain : 0) + n - P.but; P.but = n; P.t = temps(); if (P.roule) return; P.roule = true;
    root.requestAnimationFrame(function pas() { const e = P.but - P.vu; P.vu = UI.calme() || Math.abs(e) < 1 ? P.but : P.vu + e * 0.14; const el = UI.app && UI.app.querySelector('.he-force b'); if (el) el.textContent = UI.n(Math.round(P.vu)); if (P.vu === P.but) { P.roule = false; return; } root.requestAnimationFrame(pas); });
  }

  // ================================================================== ÉQUIPEMENT
  const planVide = (s, slot) => { let t = s.chasse.zoneMax; while (t >= 0 && !s.plans[slot + t]) t--; return t < 0 ? null : { slot, famille: slot === 'arme' ? 'lame' : undefined, t }; };
  const place = (s, slot) => { // un emplacement : la pièce portée, ou un creux qui mène à l'enclume
    const o = J.objet(s, s.porte[slot]), m = sac(s).meilleur[slot], nom = D.emplacements[slot].nom; if (o) return UI.caseObjet(o, { mieux: !!m });
    return `<button class="k-case k-case--vide he-creux" data-act="creux" data-slot="${slot}" data-k="creux-${slot}" aria-label="${nom} : rien de porté${m ? ', une pièce attend dans le sac' : ''}">${UI.ico((slot === 'arme' ? 'lame' : slot) + '-0', 48)}${m ? `<span class="j-mieux">${UI.ico('hausse', 16)}</span>` : ''}</button>`;
  };
  const casesAuBord = (s) => `<div class="he-cote he-cote--g">${place(s, 'arme')}${place(s, 'armure')}</div><div class="he-cote he-cote--d">${place(s, 'casque')}${place(s, 'anneau')}</div>`;
  const force = () => { const g = temps() - P.t < 2600 && P.gain; return `<div class="he-force"><small>Puissance</small><b data-fige>${UI.n(P.vu)}</b>${g ? `<em class="he-gain" data-k="gain${Math.round(P.t)}">${UI.ecart(g)}</em>` : ''}</div>`; };
  const STATS = [
    ['atk', 'Attaque', (x) => x.atk, UI.n], ['def', 'Défense', (x) => x.def, UI.n], ['pv', 'Vie', (x) => x.pv, UI.n],
    ['crit', 'Critique', (x) => x.crit, (v) => UI.pct(v)], ['vitesse', 'Coups/s', (x) => 1 / x.periode, (v) => UI.dec(v, 2)], ['parade', 'Pare seul', (x) => x.paradeAuto, (v) => UI.pct(v)]];
  function mesures(st) {
    const av = temps() - P.t < 2600 && P.av; return `<ul class="he-stats">${STATS.map(([ico, nom, f, ecrit]) => { const v = f(st), a = av ? f(av) : v, d = ecrit(v) === ecrit(a) ? 0 : v - a; return `<li class="${d > 0 ? 'is-hausse' : d < 0 ? 'is-baisse' : ''}">${UI.ico(ico, 24)}<b>${ecrit(v)}</b><small>${nom}</small></li>`; }).join('')}</ul>`;
  }
  /* ce que la famille de l'arme change, et sa technique : réservée aux armes Épiques et mieux */
  function arme(s, st) {
    const f = D.familles[st.famille], o = st.eq.arme, t = f.technique, q = o ? o.q : 0, ouverte = q >= 2;
    if (!o) return `<section class="k-plaque k-plaque--clous he-arme"><p>Ilan se bat à mains nues. Les monstres trouvent ça touchant.</p></section>`;
    return `<section class="k-plaque k-plaque--clous he-arme" data-k="arme">${UI.icoPlan(o, 48)}<div><h3 class="k-nombre">Famille des ${UI.txt(f.pluriel).toLowerCase()}</h3><p>${UI.txt(f.resume)}</p></div>
      ${ouverte ? `<div class="k-pouvoir he-technique"><h3>${UI.ico('ferveur', 24)}${UI.txt(t.nom)}<span class="k-suite"></span><b class="r-${q}">×${UI.dec(D.techniqueMult[q])}</b></h3><p>${UI.txt(t.texte)}</p></div>` : s.classe ? `<p class="he-technique he-ferme">${UI.ico('cadenas', 24)}<span>${UI.txt(t.nom)} : il lui faut une arme <b class="r-2">Épique</b>.</span></p>` : ''}</section>`;
  }
  /* toutes les runes portées, regroupées : un seul total par rune, puis les dons */
  function pouvoirs(s, st) {
    const n = {}, r = {}; for (const k of D.ordre) for (const x of (st.eq[k] && st.eq[k].runes) || []) { n[x.id] = (n[x.id] || 0) + 1; r[x.id] = Math.max(r[x.id] || 0, x.rang); }
    const l = Object.keys(n).sort((a, b) => r[b] - r[a] || n[b] - n[a]), dons = Object.keys(st.dons); if (!l.length && !dons.length) return s.classe ? `<section class="k-plaque k-plaque--tole he-runes"><h3 class="he-titre">${UI.ico('regraver', 24)}Runes</h3><p class="k-petit">Aucune pour l’instant. Les pièces <b class="r-2">Épiques</b> en portent.</p></section>` : '';
    return `<section class="k-plaque k-plaque--tole he-runes" data-k="runes">${dons.length ? `<ul class="he-dons">${dons.map((id) => `<li data-k="${id}">${UI.ico('don-' + id, 32)}<span><b class="r-4">${UI.txt(D.dons[id].nom)}</b><small>${UI.txt(D.dons[id].texte)}</small></span></li>`).join('')}</ul>` : ''}${l.length ? `<h3 class="he-titre">Runes portées<span class="k-petit">effet total</span></h3><ul class="k-props">${l.map((id) => { const d = D.runes[id], v = st.run[id]; return `<li class="q-${r[id] + 1}" data-k="${id}">${UI.ico('rune-' + id, 32)}<span><b>${UI.txt(d.nom)}${n[id] > 1 ? ` <i class="he-fois">×${n[id]}</i>` : ''}</b><small>${UI.txt(d.un && v === 1 ? d.un : d.texte, { n: UI.dec(v) })}</small></span></li>`; }).join('')}</ul>` : ''}</section>`;
  }
  function equipement(s) {
    suivrePuissance(s); const st = J.stats(s);
    return `${petit() ? `<div class="he-rang">${D.ordre.map((k) => place(s, k)).join('')}</div>` : ''}<section class="k-plaque k-plaque--rivets he-bilan" data-k="bilan">${force()}${mesures(st)}</section>${sac(s).nMieux ? UI.aide('porter') : ''}${arme(s, st)}${pouvoirs(s, st)}`;
  }
  /* s'équiper au mieux : les pièces tombent en place l'une après l'autre, la scène a le temps de les montrer */
  let pose = false;
  function auMieux(el) {
    if (pose) return; const s = UI.s, l = D.ordre.map((k) => sac(s).meilleur[k]).filter(Boolean).map((x) => x.o.id); if (!l.length) return; pose = true; if (el) KIT.etincelles(el);
    (function une() { if (UI.s !== s) { pose = false; return; } const id = l.shift(); if (id == null) { pose = false; UI.rendre(); return; } const o = J.objet(s, id); if (o && J.mieux(s, o)) J.porter(s, id); UI.rendre(); root.setTimeout(une, UI.calme() || UI.etat.lieu !== 'heros' ? 0 : 620); })();
  }

  // ================================================================== SAC
  const FILTRES = [['', 'Tout'], ['arme', 'Armes', 'lame-1'], ['armure', 'Armures', 'armure-1'], ['casque', 'Casques', 'casque-1'], ['anneau', 'Anneaux', 'anneau-1']];
  function rendreSac(s) {
    const e = etat(), v = sac(s), l = liste(s, e.filtre, e.tri), fleche = (k) => (k ? v.meilleur[k] : 0);
    return `<div class="k-puces he-filtres" role="group" aria-label="Filtrer">${FILTRES.map(([k, nom, ico]) => `<button class="k-puce" data-act="filtre" data-f="${k}" aria-pressed="${e.filtre === k}" aria-label="${nom}">${ico ? UI.ico(ico, 32) : nom}${fleche(k) ? `<span class="j-mieux">${UI.ico('hausse', 16)}</span>` : ''}</button>`).join('')}<button class="k-btn k-btn--petit he-tri" data-act="ordre" aria-label="Trier par ${e.tri === 'force' ? 'nouveauté' : 'puissance'}">${UI.ico(e.tri === 'force' ? 'puissance' : 'sablier', 24)}<span>${e.tri === 'force' ? 'Force' : 'Récent'}</span></button></div>
      ${l.length ? `<div class="k-grille">${l.map((x) => UI.caseObjet(x.o, { mieux: x.mieux, porte: x.porte })).join('')}${Array.from({ length: Math.max(0, Math.min(R.sac - s.objets.length, (l.length > 10 ? 5 : 15) - l.length % (l.length > 10 ? 5 : 15))) }, (_, i) => `<span class="k-case k-case--vide" data-k="v${i}"></span>`).join('')}</div>`
      : `${UI.vide('sac', UI.texte('raisons.objet'))}${e.filtre && planVide(s, e.filtre) ? `<div class="he-centre">${UI.btn(`Forger : ${UI.txt(D.emplacements[e.filtre].nom).toLowerCase()}`, { act: 'creux', d: { slot: e.filtre }, ico: 'marteau' })}</div>` : ''}`}`;
  }
  function quaiSac(s) {
    const n = s.objets.length, v = sac(s), plein = n >= R.sac;
    return `<div class="k-ligne"><div class="he-place${plein ? ' is-plein' : ''}"><span>${UI.ico('sac', 24)}<b class="k-nombre">${n}/${R.sac}</b></span>${UI.jauge(n / R.sac, 'k-jauge--s')}</div>
      ${v.surplus ? UI.btn('Faire le tri', { act: 'tri', ico: 'tri', cls: 'k-btn--chaud k-suite' }) : `<p class="he-mot k-petit">${plein ? UI.texte('raisons.sac') : 'Rien à jeter. Chaque pièce a sa raison.'}</p>${UI.btn('Trier', { act: 'tri', ico: 'tri' })}`}</div>`;
  }
  /* reprendre ce qui vient de partir : 8 secondes, la jauge se vide */
  let depart = null; const DELAI = 8000;
  function quaiAnnuler(s) {
    if (!depart || depart.s !== s || !s._annule) return ''; const r = DELAI - (temps() - depart.t); if (r <= 0) { depart = null; return ''; } const f = depart.f;
    return `<div class="k-ligne he-reprise" data-k="reprise${depart.t | 0}"><div class="k-suite"><p>${depart.n > 1 ? `${UI.n(depart.n)}${NB}pièces ${f ? 'fondues' : 'vendues'}` : f ? 'Pièce fondue' : 'Pièce vendue'} <b class="t-vert">+${UI.n(depart.g)}</b> ${UI.ico(f ? 'eclats' : 'or', 16)}</p>${UI.jauge(r / DELAI, 'k-jauge--s')}</div>${UI.btn('Reprendre', { act: 'reprendre', ico: 'annuler' })}</div>`;
  }

  // ================================================================== LIVRE : un album de cachets de cire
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
      regles.push(`.he-cire${q < 0 ? '' : `[data-q="${q}"]`}{background-image:url(${c.toDataURL()})}`);
    }
    const st = doc.createElement('style'); st.textContent = regles.join(''); doc.head.append(st);
  }
  const cachet = (q, oui) => `<i class="he-cire"${oui ? ` data-q="${q}"` : ''} title="${UI.txt(D.qualites[q].nom)}"></i>`;

  const cleDe = (p, t) => J.cle(p.slot, p.famille, t), nbMetaux = (s) => Math.max(6, s.chasse.zoneMax + 1);
  /* les pages : une par famille connue, une par emplacement, et les titres à la fin */
  function pages(s) {
    const l = []; for (const f of D.ordreFamilles) if (s.familles[f]) l.push({ id: f, slot: 'arme', famille: f, nom: D.familles[f].pluriel, ico: f + '-1' });
    for (const k of ['armure', 'casque', 'anneau']) l.push({ id: k, slot: k, nom: { armure: 'Armures', casque: 'Casques', anneau: 'Anneaux' }[k], ico: k + '-1' }); l.push({ id: 'titres', nom: 'Titres', ico: 'renom' }); return l;
  }
  const page = (s) => { const l = pages(s), i = Math.max(0, l.findIndex((p) => p.id === etat().page)); return { l, i, p: l[i] }; };
  const compte = (s, p) => { let n = 0; for (let t = nbMetaux(s) - 1; t >= 0; t--) for (let q = 0; q < 6; q++) if (s.livre[cleDe(p, t) + ':' + q]) n++; return n; };

  function pagePlans(s, p) {
    const e = etat(), max = nbMetaux(s), l = []; let n = 0;
    for (let t = 0; t < max; t++) {
      const cle = cleDe(p, t), connu = !!s.plans[p.slot + t], ouvert = t <= s.chasse.zoneMax, k = J.etoiles(s, cle), m = s.maitrise[cle] || 0, pal = R.maitrise, av = k ? pal[k - 1] : 0, but = pal[k], q = []; let ici = 0;
      for (let i = 0; i < 6; i++) { const oui = !!s.livre[cle + ':' + i]; if (oui) { n++; ici++; } q.push(cachet(i, oui)); }
      const vuPlan = connu || m > 0 || ici > 0, choisi = e.ligne === cle && vuPlan, plan = { slot: p.slot, famille: p.famille, t };
      l.push(`<li class="he-ligne${vuPlan ? '' : ' is-inconnu'}${ici === 6 ? ' is-pleine' : ''}" data-k="${cle}"><button data-act="ligne" data-cle="${cle}"${vuPlan ? '' : ' disabled'} aria-expanded="${choisi}" aria-label="${vuPlan ? UI.nomPlan(plan) : 'Plan inconnu'}, ${ici} cachets sur 6, ${k} étoiles">${UI.icoPlan(plan, 32)}<span class="he-nom">${vuPlan ? `<b>${UI.txt(J.nomPlan(p.slot, p.famille, t).nom)}</b><span class="he-maitre">${UI.ico('etoile', 16)}<b>${k}</b>${but ? UI.jauge((m - av) / (but - av), 'k-jauge--s k-jauge--etoile') : '<small>au sommet</small>'}</span>` : ouvert ? `<b>${UI.txt(J.metal(t).nom)}</b><small>Plan à trouver</small>` : ''}</span><span class="he-cires">${q.join('')}</span></button>
        ${choisi ? `<div class="he-detail"><p>${but ? `Encore <b>${UI.n(Math.ceil(but - m))}</b> pour la ${k + 1}${k ? 'e' : 're'} étoile : +4${NB}% de force. Une pièce faite à la main compte pour dix.` : 'Tu peux le forger les yeux fermés. Tu l’as déjà fait.'}</p>${connu ? UI.btn('Forger', { act: 'forger', d: { slot: p.slot, famille: p.famille, t }, ico: 'marteau', cls: 'k-btn--petit' }) : ''}</div>` : ''}</li>`);
    }
    return `<header class="he-entete"><h2>${UI.txt(p.nom)}</h2><b>${n}<small>/${max * 6}</small></b></header><ol class="he-lignes">${l.join('')}</ol>`;
  }

  // ------------------------------------------------------------------ les titres
  const C = (k, n) => (s) => [s.compteurs[k] || 0, n], forges = (n) => (s) => [s.forges, n], q = (i) => (s) => [Math.min(1, J.lire(s.parQualite, i)), 1], cachets = (n) => (s) => [Object.keys(s.livre).length, n], plus = (n) => (s) => [Math.max(0, ...s.objets.map((o) => o.plus)), n];
  /* où l'on en est, pour chaque titre qui se compte */
  const AVANCE = { tison: forges(10), forgeron: forges(100), maitre: forges(500), inepuisable: forges(2500), metronome: C('sansFaute', 1), oreille: C('sansFaute', 25), 'mille-coups': C('frappes', 1000), maladroit: C('rates', 100), 'premier-epique': q(2), 'premier-unique': q(3), 'premier-legendaire': q(4), 'premier-mythique': q(5),
    'dix-legendaires': (s) => [J.lire(s.parQualite, 4) + J.lire(s.parQualite, 5), 10], 'plus-cinq': plus(5), 'plus-dix': plus(10), tetu: C('renfortsRates', 50), chasseur: C('tues', 100), fleau: C('tues', 5000), legion: C('tues', 100000), bouclier: C('paradesParfaites', 10), miroir: C('paradesParfaites', 200), 'sept-vies': C('defaites', 7),
    libre: (s) => [500 - J.dette.reste(s), 500], riche: C('orGagne', 1e5), cresus: C('orGagne', 1e8), patron: (s) => [s.etablis.length, 4], 'cinq-etoiles': (s) => [Math.max(0, ...Object.keys(s.maitrise).map((k) => J.etoiles(s, k))), 5], fournisseur: (s) => [s.livraisons, 10], pilier: (s) => [s.livraisons, 60], ami: (s) => [Math.max(0, ...Object.values(s.clients).map((c) => c.n)), 15],
    famille: (s) => [Object.values(s.clients).filter((c) => c.n >= 6).length, 6], eclaireur: C('expeditions', 20), duelliste: C('duels', 1), 'cinquieme-vie': (s) => [s.vie, 5], bibliotheque: cachets(60), encyclopedie: cachets(160), puisatier: (s) => [Math.max(0, s.chasse.zoneMax - 5), 5], garnison: (s) => [[0, 1, 2].filter((z) => J.combat.tenue(s, z)).length, 3], hospitalier: C('visites', 30) };
  /* ce qui raconterait la suite reste caché tant que le joueur n'y est pas */
  const SECRET = { 'gardien-de-vaur': (s) => s.chasse.zoneMax < 3, 'etoile-tombee': (s) => s.chasse.zoneMax < 5, puisatier: (s) => s.chasse.zoneMax < 6, heritier: (s) => !s.classe, 'deuxieme-vie': (s, a) => !a.orvane, 'cinquieme-vie': (s) => s.vie < 2, oeuvre: (s, a) => !a.orvane, garnison: (s, a) => !a.postes, eclaireur: (s, a) => !a.expeditions, duelliste: (s, a) => !a.classement, 'dans-les-dix': (s, a) => !a.classement, kaiserslayer: (s, a) => !a.classement, 'numero-un': (s, a) => !a.classement, 'premier-unique': (s) => !s.classe, 'premier-legendaire': (s) => !s.classe, 'premier-mythique': (s) => !s.classe, 'dix-legendaires': (s) => !s.classe };
  let memTitres = { t: -1e9 };
  function pageTitres(s) {
    if (memTitres.s === s && temps() - memTitres.t < 2000) return memTitres.html; const T = D.textes.titres, a = J.acces(s), eus = [], cours = []; let caches = 0;
    for (const id of J.titres.liste) { const d = T[id]; if (!d) continue; if (s.titres[id]) { eus.push(id); continue; } if (SECRET[id] && SECRET[id](s, a)) { caches++; continue; } const v = AVANCE[id] && AVANCE[id](s); cours.push({ id, v, r: v ? clamp(v[0] / v[1], 0, 0.999) : 0 }); }
    cours.sort((x, y) => y.r - x.r); const n = eus.length;
    const eu = (id) => { const [cond, ...suite] = T[id].texte.split('. '); return `<li class="he-titre-eu" data-k="${id}"><i class="he-cire" data-q="4"></i><span><b>${UI.txt(T[id].nom)}</b><small>${UI.txt(cond + '.' + (suite.length ? ' ' + suite.join('. ') : ''))}</small></span></li>`; };
    const aVenir = ({ id, v, r }) => `<li class="he-titre-la" data-k="${id}"><i class="he-cire"></i><span><b>${UI.txt(T[id].nom)}</b><small>${UI.txt(T[id].texte.split('. ')[0])}</small></span>${v && v[1] > 1 ? `<span class="he-avance"><b>${UI.n(v[0])}<small>/${UI.n(v[1])}</small></b>${UI.jauge(r, 'k-jauge--s')}</span>` : ''}</li>`;
    const html = `<header class="he-entete"><h2>Titres</h2><b>${n}<small>/${J.titres.liste.length}</small></b></header>${n ? `<p class="he-bonus">${n > 1 ? 'Ensemble' : 'À lui seul'} : <b>+${n}</b> de talent, <b>+${UI.dec(n * 0.5)}${NB}%</b> de force</p>` : ''}
      ${cours.length ? `<h3 class="he-inter">À portée de main</h3><ul class="he-titres">${cours.slice(0, 3).map(aVenir).join('')}</ul>` : ''}${n ? `<h3 class="he-inter">Obtenus</h3><ul class="he-titres">${eus.reverse().map(eu).join('')}</ul>` : ''}${cours.length > 3 ? `<h3 class="he-inter">Un jour</h3><ul class="he-titres">${cours.slice(3).map(aVenir).join('')}</ul>` : ''}${caches ? `<p class="he-bonus">Et ${caches} autre${caches > 1 ? 's' : ''}, à l’encre invisible.</p>` : ''}`;
    memTitres = { s, t: temps(), html }; return html;
  }
  function rendreLivre(s) {
    const { l, p } = page(s), x = p.slot ? compte(s, p) : 0;
    return `<div class="he-signets" role="tablist" aria-label="Pages du livre">${l.map((y) => `<button role="tab" data-act="page" data-p="${y.id}" data-k="${y.id}" aria-selected="${y === p}" aria-label="${y.nom}">${UI.ico(y.ico, 32)}</button>`).join('')}</div>
      <article class="k-papier he-page" data-k="page-${p.id}" data-n="${x}">${p.slot ? pagePlans(s, p) : pageTitres(s)}</article>`;
  }
  function quaiLivre(s) {
    const { l, i } = page(s), n = Object.keys(s.livre).length;
    return `<div class="k-ligne he-feuilleter">${UI.btn('', { act: 'tourner', d: { sens: -1 }, ico: 'gauche', cls: 'k-btn--carre', off: i === 0, aria: 'Page précédente' })}<p class="k-suite"><b class="k-nombre">${UI.n(n)} cachet${n > 1 ? 's' : ''}</b><small>+${UI.dec(n * 0.25, 2)} de talent</small></p>${UI.btn('', { act: 'tourner', d: { sens: 1 }, ico: 'droite', cls: 'k-btn--carre', off: i === l.length - 1, aria: 'Page suivante' })}</div>`;
  }
  const ouvrirPage = (id) => { const e = etat(); if (e.page === id) return; e.page = id; e.ligne = null; const p = UI.app.querySelector('.k-panneau'); if (p) p.scrollTop = 0; };

  // ================================================================== l'écran
  UI.ecran('heros', {
    musique: 'forge',
    get part() { const v = UI.etat.sections.heros; return v === 'sac' || v === 'livre' ? 0.24 : 0.4; },            // le sac et le livre ont besoin de place, Ilan garde la vedette sur l'équipement
    sections: (s) => { const a = J.acces(s), l = [['equipement', 'Équipement', sac(s).nMieux]]; if (a.sac) l.push(['sac', 'Sac']); if (a.livre) l.push(['livre', 'Livre']); return l; },
    scene: () => ({ nom: 'heros', params: {} }),
    rendre: (s, sec) => (sec === 'sac' ? rendreSac(s) : sec === 'livre' ? rendreLivre(s) : equipement(s)),
    quai: (s, sec) => quaiAnnuler(s) || (sec === 'sac' ? quaiSac(s) : sec === 'livre' ? quaiLivre(s) : sac(s).nMieux ? UI.btn('S’équiper au mieux', { act: 'mieux', ico: 'hausse', cls: 'k-btn--chaud k-btn--large' }) : ''),
    sur: (s, sec) => ((sec === 'equipement' || !sec) && !petit() ? casesAuBord(s) : ''),
    toucher: (id, ev, s) => { if (id in RANG) { const o = s.porte[id]; if (o) UI.ouvrir('fiche', { id: o }); else UI.agir('creux', { slot: id }); } },
    evenement: (e, s) => { if (e.type === 'vente' || e.type === 'fonte') depart = { s, t: temps(), n: e.n, f: e.type === 'fonte', g: e.or || e.eclats || 0 }; else if (e.type === 'titre' || e.type === 'livre') memTitres.t = -1e9; },
    entrer: () => { UI.partage.heros = UI.partage.heros || { essai: null }; P.s = null; },
    sortir: () => { UI.partage.heros = { essai: null }; },
    actions: {
      mieux: (d, el) => auMieux(el), tri: () => { UI.ouvrir('tri'); },
      filtre: (d) => { etat().filtre = d.f || ''; }, ordre: () => { const e = etat(); e.tri = e.tri === 'force' ? 'neuf' : 'force'; },
      creux: (d) => { const s = UI.s, m = sac(s).meilleur[d.slot], p = planVide(s, d.slot); if (m) UI.ouvrir('fiche', { id: m.o.id }); else if (p) UI.aller('forge', 'enclume', { plan: p }); },
      reprendre: (d, el) => { depart = null; UI.tente(J.annuler(UI.s), el, 'equiper'); },
      page: (d) => ouvrirPage(d.p), tourner: (d) => { const { l, i } = page(UI.s), p = l[i + +d.sens]; if (p) ouvrirPage(p.id); },
      ligne: (d) => { const e = etat(); e.ligne = e.ligne === d.cle ? null : d.cle; },
      forger: (d) => UI.aller('forge', 'enclume', { plan: { slot: d.slot, famille: d.famille || undefined, t: +d.t } }),
    },
  });
  cire();
})(typeof window !== 'undefined' ? window : globalThis);
