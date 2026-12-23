/* Interface, les Expéditions : la section de l'écran Guilde (UI.missions), et deux modes plein écran :
   mission { id | siege: z | titan: 1 } (composer une équipe, partir) et rapport { id } (le journal, le butin, qui a progressé, qui les a suivis).
   La scène « voyage » lit UI.partage.missions = { ids, etat: 'depart' | 'route' | 'retour', part }. Contrat : docs/GUILDE-ECRANS.md § 7. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, KIT = root.KIT, G = J.guilde, M = J.missions, DG = D.guilde, E = DG.expeditions, NB = '\u00a0';
  const heure = () => root.performance.now(), pl = (n, mot, plur) => `${UI.n(n)}${NB}${n > 1 ? plur || mot + 's' : mot}`, borne = (x, a, b) => Math.max(a, Math.min(b, x));
  const etat = () => UI.etat.missions || (UI.etat.missions = { vue: null, detail: null });
  let cache = {}, cacheS = null;
  const garde = (cle, ms, f) => { if (cacheS !== UI.s) { cache = {}; cacheS = UI.s; } const c = cache[cle], t = heure(); if (c && t - c.t < ms) return c.v; const v = f(); cache[cle] = { t, v }; return v; }, vider = () => { cache = {}; };

  // ================================================================== petits morceaux
  const genre = (m) => 'mission-' + m.type, lieu = (z) => UI.txt(J.zone(z).nom), titre = (m) => UI.txt(M.titre(m)), ligne = (m) => UI.txt(M.ligne(m));
  const MOTS = [[0.35, 'folie', 'Folie'], [0.6, 'risque', 'Risqué'], [0.85, 'jouable', 'Jouable'], [9, 'sur', 'Sûr']], mot = (c) => MOTS.find((x) => c < x[0]), pc = (c) => `${Math.round(c * 100)}${NB}%`;
  const chance = (c, avant = '') => { const m = mot(c); return `<span class="ms-chance ms-c--${m[1]}"><b>${avant}${pc(c)}</b><small>${m[2]}</small></span>`; };
  const flammes = (n) => `<i class="ms-flammes" role="img" aria-label="Difficulté ${n + 1} sur 4">${UI.ico('flamme', 16).repeat(n + 1)}</i>`;
  const roles = (l) => l.map((r) => UI.ico('role-' + (r.role || r), 16)).join('');
  const visages = (s, ids, px = 40) => `<span class="ms-gens">${ids.map((id) => UI.recrue(id, px, { s, k: 'v' + id })).join('')}</span>`;
  const icoLieu = (z, px = 24) => UI.ico('zone-' + J.zone(z).id, px);
  /* les gains, quels qu'ils soient, en petites icônes : { or, eclats, ardents, composants: { zone }, noyaux: { zone }, minerai: { métal }, objet (chance d'une pièce), porte (secondes gagnées sur le prochain candidat) }.
     Rend [[icône, texte, nom]…]. Une espérance de noyau sous 1 se lit comme une chance. */
  function gains(g, max = 9) {
    const l = []; if (!g) return l; const un = (ico, n, nom, chance) => { if (n >= 1) l.push([ico, UI.n(Math.floor(n)), nom]); else if (chance && n >= 0.05) l.push([ico, pc(n), nom]); }, liste = (x, f) => { if (Array.isArray(x)) x.forEach((n, i) => f(i, n || 0)); else if (x && typeof x === 'object') Object.keys(x).forEach((i) => f(+i, x[i] || 0)); };
    un('or', g.or, 'or'); un('ardents', g.ardents, 'lingot ardent'); liste(g.noyaux, (z, n) => un(UI.icoMatiere('noyau', z), n, UI.nomMatiere('noyau', z), true)); if (g.objet >= 0.05 && g.objet < 1) l.push(['sac', pc(g.objet), 'une pièce trouvée']); if (g.porte >= 60) l.push(['porte', `−${UI.duree(g.porte)}`, 'prochain visiteur']); un('eclats', g.eclats, 'éclats'); liste(g.minerai, (t, n) => un(UI.icoMatiere('minerai', t), n, UI.nomMatiere('minerai', t))); liste(g.composants, (z, n) => un(UI.icoMatiere('composant', z), n, UI.nomMatiere('composant', z)));
    return l.slice(0, max);
  }
  const gainsHTML = (g, max, px = 24) => gains(g, max).map(([i, n, nom]) => `<span role="img" aria-label="${n} ${UI.txt(nom)}">${UI.ico(i, px)}${n}</span>`).join('');
  const encours = (s) => M.encours(s), rentres = (s) => M.rentres(s), places = (s) => M.places(s), libres = (s) => Math.max(0, places(s) - encours(s).length);
  const conseil = (s, m) => garde('c' + m.id + '|' + G.libres(s).length, 1500, () => { const ids = M.conseil(s, m); return ids && ids.length ? { ids, c: M.calcul(s, m, ids) } : null; });

  // ================================================================== la section
  function carteRapport(s, r) { return `<button class="k-papier ms-rapport" data-k="r${r.id}" data-act="lire" data-id="${r.id}">${UI.ico(genre(r.m), 48)}<span><b>${titre(r.m)}</b>${visages(s, r.qui, 40)}</span><em class="k-btn k-btn--chaud"><span>Lire</span></em></button>`; }
  function carteRoute(s, e) {
    const m = e.m, on = vue(s) && vue(s).id === e.id, part = 1 - e.reste / Math.max(1, e.d || m.d), sur = etat().detail === e.id;
    return `<div class="ms-route k-plaque k-plaque--tole${on ? ' is-vue' : ''}" data-k="e${e.id}"><button class="ms-route__b" data-act="voir" data-id="${e.id}">${UI.ico(genre(m), 32)}<b>${titre(m)}</b><small>${UI.duree(e.reste)}</small>${visages(s, e.qui, 40)}${UI.jauge(borne(part, 0, 1), 'k-jauge--s')}</button>${sur ? `<div class="ms-detail"><span>${icoLieu(m.z)}${lieu(m.z)}</span>${UI.btn('Rappeler', { act: 'rappeler', d: { id: e.id }, cls: 'k-btn--petit' })}</div>` : ''}</div>`;
  }
  function carteMission(s, m) {
    const x = conseil(s, m), g = x ? x.c.gains : M.calcul(s, m, []).gains, sauve = m.qui ? UI.recrue(m.qui, 48, { ombre: 1, k: 'q' }) : '';
    return `<button class="ms-carte k-plaque k-plaque--tole${m.jour ? ' is-jour' : ''}" data-k="m${m.id}" data-act="preparer" data-id="${m.id}">${m.jour ? '<em class="ms-jour">Contrat du jour · gains doublés</em>' : ''}
      <span class="ms-carte__i">${sauve || UI.ico(genre(m), 48)}${icoLieu(m.z, 24)}</span><span class="ms-carte__q"><b>${titre(m)}</b><small>${ligne(m)}</small></span>${x ? chance(x.c.chances) : '<span class="ms-chance"><small>personne<br>de libre</small></span>'}
      <span class="ms-infos"><i>${UI.ico('sablier', 16)}${UI.duree(x ? x.c.duree : m.d)}</i>${flammes(m.diff)}<i>${UI.ico('membre', 16)}${m.max}</i>${m.roles.length ? `<i>${roles(m.roles)}</i>` : ''}<span class="ms-gains">${gainsHTML(g, 3, 16)}</span></span></button>`;
  }
  function sieges(s) {
    const l = M.sieges(s), x = l.find((e) => e.etat === 'ouvert') || l.find((e) => e.etat === 'ferme' && e.z <= s.chasse.zoneMax && e.z <= 5), n = l.filter((e) => e.etat === 'gagne').length; if (!x) return n >= 6 ? `<p class="gu-note" data-k="sieges">${UI.ico('mission-siege', 32)}<span>Ta bannière flotte sur les six terres.</span></p>` : '';
    const parti = encours(s).find((e) => e.m.type === 'siege'), c = x.mission && conseil(s, x.mission);
    return `<section class="k-plaque k-plaque--rivets ms-siege" data-k="siege">${UI.ico('mission-siege', 48)}<div><b>Siège : ${lieu(x.z)}</b><small>${x.etat !== 'ouvert' ? UI.txt(x.raison || '') : `${pl(x.mission.max, 'place')} · ${UI.duree(x.mission.d)}. Y planter ta bannière : +10${NB}% de matières, pour toujours.`}</small></div>${x.etat !== 'ouvert' ? '' : parti ? '<small class="ms-parti">en cours</small>' : `<button class="k-btn" data-act="assieger" data-z="${x.z}"><span>Assiéger</span>${c ? `<small>${pc(c.c.chances)}</small>` : ''}</button>`}</section>`;
  }
  function titan(s) {
    const t = M.titan(s); if (!t) return ''; const f = t.faible || {}, vaincu = t.pv <= 0;
    return `<section class="k-plaque k-plaque--clous ms-titan${vaincu ? ' is-vaincu' : ''}" data-k="titan" style="--t:${UI.esc(t.teinte || '#c8352e')}">${UI.ico('mission-titan', 48)}<div><b>${UI.txt(t.nom)}</b><small>${UI.txt(t.titre || '')}</small></div><small class="ms-fin">${UI.ico('sablier', 16)}${UI.duree(t.fin)}</small>
      <div class="ms-vie">${UI.jauge(borne(t.pv / Math.max(1, t.max), 0, 1), 'k-jauge--pv', vaincu ? 'Abattu' : `${UI.n(Math.ceil(t.pv))} / ${UI.n(t.max)}`)}${[0.25, 0.5, 0.75].map((p) => `<i style="left:${(1 - p) * 100}%"></i>`).join('')}</div>
      <p class="ms-faible">${UI.ico(f.role ? 'role-' + f.role : 'zone-' + J.zone(f.zone || 0).id, 24)}<span>Craint ${f.role ? `le rôle ${UI.txt(DG.roles[f.role].nom)}` : `les gens de ${lieu(f.zone || 0)}`} : +50${NB}%</span></p>${vaincu ? '' : UI.btn('À l’assaut', { act: 'titan', cls: 'ms-assaut', off: !t.libres || !libres(s), sous: !libres(s) ? 'tous les départs sont pris' : t.libres ? `${pl(t.libres, 'membre')} en état` : 'tout le monde a déjà frappé' })}</section>`;
  }
  const vue = (s) => { const l = encours(s); return l.find((e) => e.id === etat().vue) || l[0] || null; };
  function rendre(s) {
    const r = rentres(s), e = encours(s), t = M.tableau(s), p = M.prixRenouveler(s);
    return `${UI.aide('missions')}${r.length ? `<div class="ms-pile" data-k="rapports">${r.slice(0, 4).map((x) => carteRapport(s, x)).join('')}${r.length > 4 ? `<small class="ms-encore">et ${r.length - 4} autres</small>` : ''}</div>` : ''}
      ${e.length ? `<h2 class="gu-titre" data-k="h-route"><span>En route</span><small>${e.length}${NB}/${NB}${places(s)}</small></h2><div class="ms-pile" data-k="route">${e.map((x) => carteRoute(s, x)).join('')}</div>` : ''}
      <h2 class="gu-titre" data-k="h-tab"><span>Le tableau</span><small>${libres(s) ? pl(libres(s), 'départ possible', 'départs possibles') : 'tous les départs sont pris'}</small></h2><div class="ms-pile" data-k="tableau">${t.map((m) => carteMission(s, m)).join('')}</div>
      <div class="ms-pied" data-k="pied"><small>Nouveau tableau dans ${UI.duree(s.guilde.tableauT)}</small>${UI.btn('Changer', { act: 'renouveler', cls: 'k-btn--petit', off: s.eclats < p, sous: `${UI.n(p)} éclats` })}</div>${sieges(s)}${titan(s)}`;
  }
  /* la mission la plus sensée à lancer sans réfléchir : celle du jour d'abord, sinon la plus rentable parmi les jouables */
  const meilleure = (s) => garde('meilleure', 1500, () => { let b = null; for (const m of M.tableau(s)) { const x = conseil(s, m); if (!x || x.c.chances < 0.55) continue; const v = x.c.chances * (1 + m.diff * 0.25) * (m.jour ? 3 : 1) * (m.qui ? 1.6 : 1) * Math.pow(m.d / 3600, 0.35); if (!b || v > b.v) b = { m, x, v }; } return b; });
  function quai(s) {
    const r = rentres(s); if (r.length) return UI.btn(r.length > 1 ? `Lire les ${r.length} rapports` : 'Lire le rapport', { act: 'lire', d: { id: r[0].id }, cls: 'k-btn--chaud k-btn--large' });
    if (!libres(s)) return UI.btn('Tous les départs sont pris', { off: true, cls: 'k-btn--large', sous: `retour dans ${UI.duree(Math.min(...encours(s).map((e) => e.reste)))}` }); const b = meilleure(s);
    return b ? UI.btn('Envoyer l’équipe conseillée', { act: 'envoyer', d: { id: b.m.id }, cls: 'k-btn--chaud k-btn--large', sous: `${titre(b.m)} · ${pc(b.x.c.chances)}` }) : UI.btn('Envoyer une équipe', { off: true, cls: 'k-btn--large', sous: G.libres(s).length ? 'trop dangereux pour l’instant' : 'personne n’est disponible' });
  }
  const zoneVue = (s) => Math.min(6, s.chasse.zoneMax);
  function scene(s) {
    const e = vue(s), r = rentres(s)[0], x = e || r; UI.partage.missions = e ? { ids: e.qui, etat: 'route', part: borne(1 - e.reste / Math.max(1, e.d || e.m.d), 0, 1) } : r ? { ids: r.qui, etat: 'retour', part: 1 } : { ids: [], etat: 'depart', part: 0 };
    return { nom: 'voyage', params: { zone: x ? Math.min(6, x.m.z) : zoneVue(s), type: x ? x.m.type : 'recolte' } };
  }
  const lire = (id) => UI.entrer('rapport', { id: +id || id });
  const actions = {
    lire(d) { lire(d.id); }, voir(d) { const e = etat(), id = +d.id; e.detail = e.detail === id ? null : id; e.vue = id; },
    async rappeler(d, el) { const s = UI.s, e = encours(s).find((x) => x.id === +d.id); if (!e || !(await UI.demander({ titre: 'Les rappeler ?', texte: 'Ils rentrent tout de suite, les mains vides.', oui: 'Rappeler', non: 'Laisser' }))) return; if (UI.tente(M.rappeler(s, e.id), el)) { etat().detail = null; vider(); } },
    preparer(d) { UI.entrer('mission', { id: +d.id }); }, assieger(d) { UI.entrer('mission', { siege: +d.z }); }, titan() { UI.entrer('mission', { titan: 1 }); },
    envoyer(d, el) { const s = UI.s, m = M.tableau(s).find((x) => x.id === +d.id), x = m && conseil(s, m); if (!x) return; if (UI.tente(M.partir(s, m, x.ids), el, 'quete')) { vider(); KIT.etincelles(el); UI.vibre(15); const l = encours(s); if (l.length) etat().vue = l[l.length - 1].id; UI.avis(`<b>${UI.nomsRecrues(x.ids)}</b> ${x.ids.length > 1 ? 'partent' : 'part'} pour ${UI.duree(x.c.duree)}.`, 'route'); } },
    renouveler(d, el) { if (UI.tente(M.renouveler(UI.s), el, 'brise')) vider(); },
  };
  UI.missions = {
    scene, rendre, quai, actions, sur: () => '', toucher(id) { const s = UI.s, e = vue(s); if (e && encours(s).length > 1) { const l = encours(s); etat().vue = l[(l.findIndex((x) => x.id === e.id) + 1) % l.length].id; UI.son('clic', { vol: 0.4 }); } },
    entrer(s, o) { vider(); if (o && o.lire && rentres(s).length) lire(rentres(s)[0].id); }, evenement(e) { if (/^(guilde|porter|boss)/.test(e.type)) vider(); },
  };
  Object.assign(UI.ecrans.guilde.actions, actions);

  // ================================================================== composer une équipe
  const mission = (s, p) => (p.titan ? null : p.siege != null ? M.siege(s, p.siege) : M.tableau(s).find((m) => m.id === p.id)) || null, taille = (s, p) => (p.titan ? E.titan.places : (mission(s, p) || { max: 0 }).max);
  const calcul = (s, p) => garde('k' + p.ids.join() + '|' + (p.id || '') + (p.siege == null ? '' : 's' + p.siege), 700, () => (p.titan ? M.calculAssaut(s, p.ids) : M.calcul(s, mission(s, p), p.ids)));
  const PAR = 20;
  function dispo(s, p) { // les membres libres, du plus utile au moins utile ici
    return garde('dispo' + G.libres(s).length, 1500, () => { const m = mission(s, p), t = p.titan ? M.titan(s) : null, pris = new Set(t ? (t.ids ? G.libres(s).filter((id) => !t.ids.includes(id)) : G.libres(s).filter((id) => (s.guilde.titan.assauts || {})[id] > 0)) : []); return G.libres(s).filter((id) => !pris.has(id)).map((id) => { const r = D.recrue[id], f = G.force(s, id); let k = 1; if (m) k *= (r.z === m.z ? 1 + E.bonus.coin : 1) * (m.roles.includes(r.role) ? 1 + E.bonus.role : 1); if (t && t.faible) k *= t.faible.role === r.role || t.faible.zone === r.z ? 1 + E.titan.faible : 1; return { id, f, v: f * k, bon: k > 1.01 }; }).sort((a, b) => b.v - a.v); });
  }
  const PLUS = (l, max) => (l.length > max ? `<li class="ms-et">et ${l.length - max} autres</li>` : '');
  function preparer(s, p) {
    const m = mission(s, p), n = taille(s, p), c = p.ids.length ? calcul(s, p) : null, T = p.titan ? M.titan(s) : null; if (!m && !T) return UI.vide('mission-recolte', 'Ce contrat n’est plus au tableau.');
    const l = dispo(s, p), pages = Math.max(1, Math.ceil(l.length / PAR)); p.page = borne(p.page || 0, 0, pages - 1); const vus = l.slice(p.page * PAR, (p.page + 1) * PAR), besoins = m ? (c ? c.roles : m.roles.map((role) => ({ role, ok: false }))) : [], bonus = (c && c.bonus) || [];
    const cases = Array.from({ length: n }, (_, i) => { const id = p.ids[i]; return id ? UI.recrue(id, 64, { s, act: 'ote', k: 'p' + id, niv: G.niveauMembre(s, id), mieux: UI.membreMieux(s, id) }) : `<span class="ms-creux" data-k="v${i}">${UI.ico('membre', 32)}</span>`; }).join('');
    const tete = m ? `<header class="ms-tete">${m.qui ? UI.recrue(m.qui, 56, { ombre: 1, k: 'q' }) : UI.ico(genre(m), 48)}<div><h2>${titre(m)}</h2><small>${ligne(m)}</small></div><button class="k-btn k-btn--nu" data-act="fermer-mission" aria-label="Fermer">${KIT.ico('fermer')}</button></header>
        <p class="ms-infos ms-infos--l"><i>${icoLieu(m.z)}${lieu(m.z)}</i><i>${UI.ico('sablier', 16)}${UI.duree(c ? c.duree : m.d)}</i>${flammes(m.diff)}</p>`
      : `<header class="ms-tete">${UI.ico('mission-titan', 48)}<div><h2>${UI.txt(T.nom)}</h2><small>${UI.txt(T.titre || '')}</small></div><button class="k-btn k-btn--nu" data-act="fermer-mission" aria-label="Fermer">${KIT.ico('fermer')}</button></header>${UI.jauge(T.pv / Math.max(1, T.max), 'k-jauge--pv', `${UI.n(Math.ceil(T.pv))} / ${UI.n(T.max)}`)}`;
    const score = T ? `<div class="ms-score ms-c--jouable"><b>${c ? UI.n(c.degats || c.moyenne || 0) : '0'}</b><small>dégâts attendus</small></div><p class="gu-note">${UI.ico(T.faible.role ? 'role-' + T.faible.role : 'zone-' + J.zone(T.faible.zone || 0).id, 24)}<span>Son point faible : +50${NB}% pour qui le touche.</span></p>`
      : `<div class="ms-score ms-c--${c ? mot(c.chances)[1] : 'folie'}"><b>${c ? pc(c.chances) : `0${NB}%`}</b><div><small>${c ? `${mot(c.chances)[2]}${c.grande >= 0.05 ? ` · ${pc(c.grande)} de grande réussite` : ''}` : 'Choisis quelqu’un.'}</small>${UI.jauge(c ? c.chances : 0)}</div></div>`;
    return `<div class="ms-corps k-panneau" data-k="corps"><section class="k-plaque k-plaque--rivets ms-plan" data-k="plan">${tete}<div class="ms-equipe">${cases}</div>${score}
        ${besoins.length ? `<ul class="ms-besoins">${besoins.map((b, i) => `<li class="${b.ok ? 'is-ok' : ''}" data-k="${i}">${UI.ico('role-' + b.role, 24)}<span>${UI.txt(DG.roles[b.role].nom)}</span>${UI.ico(b.ok ? 'coche' : 'croix', 16)}</li>`).join('')}</ul>` : ''}
        ${bonus.length ? `<ul class="ms-bonus">${bonus.slice(0, 4).map((b, i) => `<li data-k="${i}">${UI.txt(b.texte)}</li>`).join('')}${PLUS(bonus, 4)}</ul>` : ''}${c && c.gains ? `<p class="ms-gains ms-gains--l">${gainsHTML(c.gains, 5, 24)}</p>` : ''}</section>
      <h2 class="gu-titre" data-k="h"><span>Disponibles</span><small>${l.length}</small></h2>${vus.length ? `<div class="ms-dispo" data-k="dispo">${vus.map((x) => `<span class="gu-cel" data-k="${x.id}">${UI.recrue(x.id, 64, { s, act: 'choix', choisi: p.ids.includes(x.id), niv: G.niveauMembre(s, x.id), marque: x.bon ? `<i class="ms-bon">${UI.ico('hausse', 16)}</i>` : '' })}<small>${UI.n(x.f)}</small></span>`).join('')}</div>` : `<p class="gu-note" data-k="vide">${UI.ico('repos', 24)}<span>Tout le monde est en route, ou dort.</span></p>`}
      ${pages > 1 ? `<div class="gu-pages" data-k="pages"><button class="k-btn k-btn--carre" data-act="page-dispo" data-pas="-1" aria-label="Page précédente"${p.page ? '' : ' disabled'}>${UI.ico('gauche', 24)}</button><b>${p.page + 1}${NB}/${NB}${pages}</b><button class="k-btn k-btn--carre" data-act="page-dispo" data-pas="1" aria-label="Page suivante"${p.page < pages - 1 ? '' : ' disabled'}>${UI.ico('droite', 24)}</button></div>` : ''}</div>
      <div class="k-quai ms-quai" data-k="quai"><button class="k-btn" data-act="conseil"><span>Équipe<br>conseillée</span></button>${p.ids.some((id) => UI.membreMieux(s, id)) ? '<button class="k-btn" data-act="equiper-eux"><span>Les<br>équiper</span></button>' : ''}${UI.btn(T ? 'À l’assaut' : 'Partir', { act: 'partir', cls: 'k-btn--chaud ms-partir', off: !p.ids.length || !libres(s) || !!p.parti, sous: !libres(s) ? 'tous les départs sont pris' : '' })}</div>`;
  }
  const P = () => UI.etat.mode && UI.etat.mode.params;
  function proposer(s, p) { const m = mission(s, p); p.ids = p.titan ? dispo(s, p).slice(0, E.titan.places).map((x) => x.id) : m ? (M.conseil(s, m) || []).slice(0, m.max) : []; }
  UI.mode('mission', {
    musique: 'forge', hauteur: (H) => (H < 620 ? 128 : H < 760 ? 176 : 224),
    scene(s, p) { const m = mission(s, p) || p.m, T = p.titan ? M.titan(s) : null; UI.partage.missions = { ids: p.ids || [], etat: p.parti ? 'route' : 'depart', part: 0 }; return { nom: 'voyage', params: { zone: m ? Math.min(6, m.z) : T ? Math.min(6, T.zone || 0) : zoneVue(s), type: p.titan ? 'titan' : m ? m.type : 'recolte' } }; },
    entrer(s, p) { vider(); p.m = mission(s, p); p.page = 0; if (!p.ids) proposer(s, p); if (UI.partage.guilde) UI.partage.guilde.choisi = null; }, sortir() { vider(); },
    rendre: (s, p) => preparer(s, p), sur: () => '', evenement(e, s, p) { if (/^guilde/.test(e.type)) vider(); },
    actions: {
      'fermer-mission'() { UI.sortir(); }, ote(d) { const p = P(); p.ids = p.ids.filter((id) => id !== d.id); }, 'page-dispo'(d) { P().page += +d.pas; },
      choix(d, el) { const p = P(), s = UI.s; if (p.ids.includes(d.id)) p.ids = p.ids.filter((id) => id !== d.id); else if (p.ids.length >= taille(s, p)) { if (taille(s, p) === 1) p.ids = [d.id]; else { KIT.choc(el); UI.son('erreur', { vol: 0.4 }); UI.avis('L’équipe est complète. Touche quelqu’un pour lui rendre sa soirée.', 'membre'); return; } } else p.ids = p.ids.concat(d.id); },
      conseil() { const p = P(); vider(); proposer(UI.s, p); }, 'equiper-eux'(d, el) { const p = P(), s = UI.s, r = G.toutAuMieux(s, p.ids); vider(); if (r && r.n) { UI.son('equiper'); KIT.etincelles(el); UI.avis(`${pl(r.n, 'pièce')} mieux ${r.n > 1 ? 'placées' : 'placée'}.`, 'force'); } },
      partir(d, el) { const p = P(), s = UI.s; if (p.parti) return; const r = p.titan ? M.assaut(s, p.ids) : M.partir(s, mission(s, p), p.ids); if (!UI.tente(r, el, 'quete')) return; p.parti = true; p.m = p.m || null; UI.vibre(20); vider(); const l = encours(s); if (l.length) etat().vue = l[l.length - 1].id; root.setTimeout(() => { if (P() === p) UI.sortir(); }, UI.calme() ? 200 : 1300); },
    },
  });

  // ================================================================== lire un rapport
  const PAS = 1000, TAMPON = { echec: 'Raté', reussite: 'Réussi', grande: 'Grande réussite' };
  function rapport(s, p) {
    const r = p.r; if (!r) return UI.vide('registre', 'Ce rapport s’est perdu en route.'); const n = p.lignes.length, t = p.tout ? 1e9 : heure() - p.t0, fin = t > n * PAS + 500, m = r.m, dt = (i) => (p.tout ? 'animation:none' : `--i:${i}`);
    const niv = r.niveaux || {}, xp = r.xp || {}, g = gains(r.gains, 8), autre = rentres(s)[0], rep = !m.qui && m.type !== 'titan' && m.type !== 'siege' && fin ? garde('rep' + r.id, 900, () => { const ids = r.qui.filter((id) => G.est(s, id)); return { ids, c: M.calcul(s, m, ids) }; }) : null;
    return `<div class="ms-corps k-panneau${p.tout ? ' is-tout' : ''}" data-k="corps"><article class="k-papier ms-journal" data-k="journal"><header>${UI.ico(genre(m), 32)}<div><h2>${titre(m)}</h2><small>${lieu(m.z)}</small></div></header><ol>${p.lignes.map((x, i) => `<li style="${dt(i)}" data-k="${i}">${UI.txt(x)}</li>`).join('')}</ol>${fin ? `<p class="k-tampon is-frappe ms-tampon ms-tampon--${r.issue}">${TAMPON[r.issue]}</p>` : '<p class="ms-tampon ms-tampon--attente"></p>'}</article>
      ${fin ? `${g.length ? `<ul class="ms-butin" data-k="butin">${g.map(([i, q, nom], k) => `<li style="--i:${k}" data-k="${k}">${UI.ico(i, 32)}<b>${q.charAt(0) === '−' ? q : '+' + q}</b><small>${UI.txt(nom)}</small></li>`).join('')}</ul>` : ''}
        ${r.trouvaille ? `<section class="k-plaque k-plaque--tole ms-trouve" data-k="trouve"><span class="k-case" data-r="${r.trouvaille.q}">${UI.icoObjet(r.trouvaille, 48)}</span><div><b>${UI.nomObjet(r.trouvaille)}</b><small>${r.trouvaille.eclats ? `ton sac est plein : fondue en ${pl(r.trouvaille.eclats, 'éclat')}` : 'trouvé au fond d’un sac qui n’était pas le leur'}</small></div></section>` : ''}
        ${r.titan ? `<section class="k-plaque k-plaque--tole ms-trouve" data-k="degats">${UI.ico('mission-titan', 48)}<div><b>${UI.n(r.titan.degats || 0)} de dégâts</b><small>${r.titan.abattu ? 'Il est tombé. Ça s’est entendu jusqu’au four de Berthe.' : r.titan.paliers ? `${pl(r.titan.paliers, 'quart')} de moins. Il commence à regarder derrière lui.` : 'Il s’en souviendra. C’est grand, un Titan, et c’est rancunier.'}</small></div></section>` : ''}
        <ul class="ms-progres" data-k="progres">${r.qui.filter((id) => G.est(s, id)).map((id) => { const x = G.xpMembre(s, id); return `<li data-k="${id}">${UI.recrue(id, 48, { s, act: 'membre' })}<div><b>${UI.nomRecrue(id)}</b>${x.niv >= x.max ? '<small class="t-or">au plus haut</small>' : UI.jauge((x.xp - x.de) / Math.max(1, x.a - x.de), 'k-jauge--s')}</div><span>${niv[id] ? `<em>Niveau ${x.niv}${NB}!</em>` : `<small>+${UI.n(xp[id] || 0)}</small>`}</span></li>`; }).join('')}</ul>
        ${r.rencontre && !G.est(s, r.rencontre) ? `<section class="k-papier ms-suivi" data-k="suivi">${UI.recrue(r.rencontre, 80, { ombre: 1, k: 'suivi' })}<div><b>Quelqu’un les a suivis.</b><small>Il attend devant la porte. Il ne demande rien.</small></div>${UI.btn('L’accueillir', { act: 'accueillir', d: { id: r.rencontre }, cls: 'k-btn--chaud' })}</section>` : ''}` : ''}</div>
      <div class="k-quai ms-quai" data-k="quai">${!fin ? '<button class="k-btn k-btn--large" data-act="tout-lire"><span>Passer</span></button>' : `${rep && libres(s) ? UI.btn('Repartir', { act: 'repartir', sous: `${pc(rep.c.chances)} · ${UI.duree(rep.c.duree)}`, off: rep.ids.some((id) => ['voyage', 'repos'].includes(G.etat(s, id).etat)) }) : ''}${autre ? UI.btn('Suivant', { act: 'suivant', d: { id: autre.id }, cls: 'k-btn--chaud ms-partir' }) : UI.btn('Continuer', { act: 'fermer-mission', cls: 'k-btn--chaud ms-partir' })}`}</div>`;
  }
  let minuteurs = []; const taire = () => { minuteurs.forEach(clearTimeout); minuteurs = []; };
  function conclure(p) { UI.son(p.r.issue === 'echec' ? 'rate' : p.r.issue === 'grande' ? 'q4' : 'reussite'); UI.vibre(p.r.issue === 'grande' ? 40 : 15); UI.rendre(); gains(p.r.gains, 6).forEach((x, i) => minuteurs.push(setTimeout(() => UI.son('piece', { pitch: 0.9 + i * 0.06, vol: 0.4 }), 260 + i * 130))); }
  UI.mode('rapport', {
    musique: 'forge', hauteur: (H) => (H < 620 ? 120 : H < 760 ? 160 : 208),
    scene(s, p) { const r = p.r; UI.partage.missions = r ? { ids: r.qui.filter((id) => G.est(s, id)), etat: 'retour', part: 1 } : { ids: [], etat: 'retour', part: 1 }; return { nom: 'voyage', params: { zone: r ? Math.min(6, r.m.z) : 0, type: r ? r.m.type : 'recolte', humeur: r ? r.issue : 'reussite' } }; },
    entrer(s, p) { taire(); vider(); const r = M.ouvrir(s, p.id); p.r = r && r.ok === false ? null : (r && r.rapport) || r; p.lignes = p.r ? M.journal(s, p.r) : []; p.t0 = heure(); p.tout = UI.calme(); if (!p.r) { root.setTimeout(() => { if (P() === p) UI.sortir(); }, 0); return; } if (p.tout) { minuteurs.push(setTimeout(() => conclure(p), 60)); return; } p.lignes.forEach((x, i) => minuteurs.push(setTimeout(() => UI.son('clic', { pitch: 0.8 + i * 0.05, vol: 0.25 }), i * PAS + 60))); minuteurs.push(setTimeout(() => conclure(p), p.lignes.length * PAS + 520)); },
    sortir() { taire(); vider(); }, rendre: (s, p) => rapport(s, p), sur: () => '', evenement(e) { if (/^guilde/.test(e.type)) vider(); },
    pointe(ev, s, p) { passer(p); },
    actions: {
      'tout-lire'() { passer(P()); }, 'fermer-mission'() { UI.sortir(); }, suivant(d) { lire(d.id); }, accueillir(d, el) { if (UI.etat.guilde) UI.etat.guilde.direct = d.id; if (UI.tente(G.recruter(UI.s, d.id), el)) vider(); }, membre(d) { UI.ouvrir('membre', { id: d.id, liste: P().r.qui }); },
      repartir(d, el) { const s = UI.s, p = P(); if (!UI.tente(M.repartir(s, p.r.id), el, 'quete')) return; vider(); const l = encours(s); if (l.length) etat().vue = l[l.length - 1].id; const x = rentres(s)[0]; if (x) lire(x.id); else UI.sortir(); },
    },
  });
  function passer(p) { if (!p || !p.r || p.tout || heure() - p.t0 > p.lignes.length * PAS + 500) return; p.tout = true; taire(); conclure(p); }
})(typeof window !== 'undefined' ? window : globalThis);
