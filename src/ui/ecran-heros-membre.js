/* Interface, écran du héros, côté membres : la rangée de portraits (Ilan, puis tous les siens) et, pour celui que l'on choisit, sa fiche, ses emplacements et ce qui lui irait dans le sac.
   UI.autres = { qui, choisir, rangee, fenetre, scene, fiche, sac, quai, apres, actions }. ecran-heros.js s'en sert dès que quelqu'un d'autre qu'Ilan est choisi. Style : heros-membre.css, préfixe hm- */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, DG = D.guilde, G = J.guilde, KIT = root.KIT, NB = '\u00a0';
  const temps = () => root.performance.now(), rec = (id) => D.recrue[id], pl = (n, un, des) => `${UI.n(n)} ${n > 1 ? des || un + 's' : un}`;
  /* qui : le membre choisi ('' = Ilan) ; i : l'emplacement que l'on regarde */
  const E = { s: null, qui: '', i: 0, ordre: null, cle: '', vif: null, force: 0, gain: 0, t: -1e9, g: 0, page: 0, mot: '' };
  const qui = (s) => { if (E.s !== s) { E.s = s; E.qui = ''; E.ordre = null; } if (E.qui && !(G.fondee(s) && G.est(s, E.qui))) E.qui = ''; return E.qui; };
  const route = (s, id) => { const e = UI.statutMembre(s, id); return e.e === 'voyage' ? e : null; };
  /* à côté de la fiche quand il y a la place, sinon en tête du panneau */
  const cotee = () => UI.large() && root.innerWidth >= 1120, hauteur = () => (UI.app ? UI.app.clientHeight : 700);

  // ================================================================== la rangée : Ilan, ses compagnons, puis les plus forts
  function ordre(s) { // il ne bouge pas pendant que l'on équipe
    const cle = G.nb(s) + '|' + s.equipe.join(); if (E.ordre && E.cle === cle) return E.ordre; E.cle = cle; const l = G.liste(s).filter((id) => !s.equipe.includes(id)).map((id) => [id, G.force(s, id)]).sort((a, b) => b[1] - a[1]);
    return (E.ordre = s.equipe.filter((id) => G.est(s, id)).concat(l.map((x) => x[0])));
  }
  const moi = (s, px, on) => `<button class="k-case hm-moi" data-act="hm-qui" data-id="" data-k="ilan" style="--c:${px}px" aria-pressed="${on}" aria-label="${UI.nomGens('ilan')}">${root.Portraits ? root.Portraits.img('ilan', 'neutre', 96) : ''}</button>`;
  const mot = (nom, sous) => `<span class="hm-nom"><b>${nom}</b><small>${sous}</small></span>`;
  function rangee(s) {
    const id = qui(s), l = G.fondee(s) ? ordre(s) : [], large = cotee(), px = 56, places = large ? Math.max(4, Math.floor((hauteur() - 48 - 36) / (px + 10))) : Math.max(4, Math.floor(((UI.large() ? 400 : Math.min(root.innerWidth, 560) - 24) + 6) / (px + 6)));
    let vus = l.slice(0, places - 1); if (l.length > places - 1) { vus = l.slice(0, places - 2); if (id && !vus.includes(id)) vus[vus.length - 1] = id; } const reste = l.length - vus.length;
    const un = (cle, tete, texte, on, act = 'hm-qui') => `<li data-k="${cle}" class="${on ? 'is-la' : ''}" data-act="${act}" data-id="${cle === 'ilan' ? '' : cle}">${tete}${large ? texte : ''}</li>`, bientot = !G.ouverte(s) ? ['Tes autres héros', 'après 2 gardiens'] : !G.fondee(s) ? ['Tes autres héros', 'fonde ta guilde'] : l.length ? null : ['Tes autres héros', 'recrute d’abord'];
    return `<nav class="hm-rangee${large ? ' hm-rangee--cote' : ''}" data-k="rangee" aria-label="De qui s’occuper"><ul>${un('ilan', moi(s, px, !id), mot(UI.nomGens('ilan'), UI.n(J.puissance(s))), !id)}${vus.map((x) => un(x, UI.caseMembre(s, x, px, { act: 'hm-qui', choisi: x === id, et: 0, d: { bulle: 'qui:' + x }, mieux: !route(s, x) && UI.membreMieux(s, x) }), mot(UI.txt(UI.petitNom(x)), UI.n(G.force(s, x))), x === id)).join('')}${reste > 0 ? un('tous', `<button class="k-case k-case--vide hm-tous" data-act="hm-tous" style="--c:${px}px" aria-label="Voir tout le monde"><b>+${reste}</b></button>`, mot('Tout le monde', pl(l.length, 'membre')), 0, 'hm-tous') : ''}
      ${bientot ? un('bientot', `<button class="k-case k-case--vide hm-tous" data-act="hm-bientot" style="--c:${px}px" aria-label="${bientot[0]} : ${bientot[1]}">${UI.ico(G.ouverte(s) ? 'guilde' : 'cadenas', G.ouverte(s) ? 48 : 24)}</button>`, mot(bientot[0], bientot[1]), 0, 'hm-bientot') : ''}</ul></nav>`;
  }

  // ================================================================== sa fiche
  const nomPlace = (id, i) => { const p = G.places(id), n = D.emplacements[p[i]].nom, k = p.slice(0, i + 1).filter((x) => x === p[i]).length; return p.filter((x) => x === p[i]).length > 1 ? `${n} ${k}` : n; };
  const vide = (id, slot, px) => UI.ico(slot === 'arme' ? rec(id).fam + '-0' : 'vide-' + slot, px);
  function place(s, id, i, o, mieux, vise) {
    const slot = G.places(id)[i], nom = nomPlace(id, i), dessus = `${o && o.plus ? `<span class="k-case__n">+${o.plus}</span>` : ''}${o && G.endormie(s, o) ? `<span class="gu-dort">${UI.ico('repos', 16)}</span>` : ''}${mieux ? `<span class="j-mieux">${UI.ico('hausse', 16)}</span>` : ''}`;
    return `<button class="k-case hm-place${o ? '' : ' k-case--vide'}" data-act="hm-place" data-i="${i}" data-k="p${i}" data-bulle="tient:${id}|${i}"${o ? ` data-r="${o.q}" data-droit="hm-retirer"` : ''} aria-pressed="${!!vise}" aria-label="${UI.txt(nom)} : ${o ? UI.nomObjet(o) : 'rien'}${mieux ? ', mieux dans le sac' : ''}">${o ? UI.icoObjet(o, 48) : vide(id, slot, 48)}${dessus}</button>`;
  }
  const places = (s, id) => { const l = G.pieces(s, id), m = route(s, id) ? [] : UI.mieuxMembre(s, id), sac = UI.section() === 'sac'; return l.map((o, i) => place(s, id, i, o, m[i], sac && i === E.i)); };
  function gain(s, id) { const f = G.force(s, id); if (E.de !== id) { E.de = id; E.force = f; E.gain = 0; } else if (f !== E.force) { E.gain = (temps() - E.t < 1200 ? E.gain : 0) + f - E.force; E.force = f; E.t = temps(); } return temps() - E.t < 2600 && E.gain ? E.gain : 0; }
  function tete(s, id) {
    const r = rec(id), g = gain(s, id), st = UI.statutMembre(s, id), max = J.equipe.max(s), etat = st.e === 'voyage' ? `En route, encore ${UI.duree(st.reste)}` : st.e === 'equipe' ? 'Se bat à côté d’Ilan' : st.e === 'repos' ? `Se repose, encore ${UI.duree(st.reste)}` : UI.txt(r.titre);
    return `<header class="he-tete hm-tete"><span class="he-rond" aria-hidden="true">${root.Recrues ? root.Recrues.img(id, 84, { s, arme: false }) : ''}</span><div class="he-bandeau"><h2>${UI.txt(r.nom)}</h2><p class="he-niv">Niveau ${G.niveauMembre(s, id)} · ${UI.txt(DG.roles[r.role].nom)}</p><p class="hm-etat" data-etat="${st.e}">${etat}</p></div><div class="he-force"><small>Force</small><b>${UI.n(E.force)}</b>${g ? `<em class="he-gain" data-k="gain${Math.round(E.t)}">${UI.ecart(g)}</em>` : ''}</div></header>`;
  }
  function panneaux(s, id) {
    const b = G.bataille(s, id), r = rec(id), l = G.pieces(s, id), li = (nom, v, ico, cls = '') => `<li class="${cls}">${ico ? UI.ico(ico, 16) : ''}<span>${nom}</span><b>${v}</b></li>`;
    return `<div class="he-panneaux" data-k="panneaux"><section><h3>À côté d’Ilan</h3><ul>${li('Attaque', UI.n(Math.round(b.atk)))}${li('Agit toutes les', `${UI.dec(b.cadence)}${NB}s`)}${li('Rôle', UI.txt(DG.roles[r.role].nom))}${li('Arme de cœur', UI.txt(D.familles[r.fam].nom))}${li('Étoiles', `${s.guilde.membres[id].et}/3`)}</ul></section><section><h3>Son équipement</h3><ul>${l.map((o, i) => li(UI.txt(nomPlace(id, i)), o ? UI.n(Math.round(G.statMembre(s, o))) : 'rien', '', o ? '' : 'is-baisse')).join('')}</ul></section></div>`;
  }
  const poses = () => `<button class="he-fleche" data-act="hm-geste" aria-label="Pose d’avant">${UI.ico('gauche', 24)}</button><button class="he-fleche" data-act="hm-geste" aria-label="Pose suivante">${UI.ico('droite', 24)}</button>`;
  const vivant = (id) => `<div class="hm-vivant" data-fige data-id="${id}" data-k="v${id}" data-act="hm-geste"></div>`;
  function fenetre(s, id) {
    const p = places(s, id), k = Math.ceil(p.length / 2), l = G.pieces(s, id).filter(Boolean), niv = l.length ? Math.round(l.reduce((n, o) => n + J.niveauObjet(o), 0) / p.length) : 0, duo = s.equipe.includes(id), loin = route(s, id), mieux = !loin && UI.membreMieux(s, id);
    return `<section class="he-fiche hm-fiche${hauteur() < 720 ? ' is-serree' : ''}" data-k="fiche">${tete(s, id)}<div class="he-milieu"><div class="he-cote he-cote--g">${p.slice(0, k).join('')}</div><div class="he-vue">${poses()}${vivant(id)}<span class="he-moyen">Niveau d’objet <b>${niv}</b></span></div><div class="he-cote he-cote--d">${p.slice(k).join('')}</div></div>${panneaux(s, id)}<div class="hm-bas" data-k="bas">${UI.envieMembre(s, id)}</div>
      <nav class="he-pendus" aria-label="Raccourcis">${mieux && UI.section() !== 'sac' ? `<button class="is-chaud" data-act="hm-mieux" data-k="mieux">${UI.ico('hausse', 24)}<span>Équiper au mieux</span></button>` : ''}${loin ? '' : `<button data-act="hm-duo" data-k="duo">${UI.ico('duel', 24)}<span>${duo ? 'Laisser souffler' : 'Avec Ilan'}</span></button>`}<button data-act="membre" data-id="${id}" data-k="sienne">${UI.ico('registre', 24)}<span>Son histoire</span></button></nav></section>`;
  }
  /* au téléphone : la scène est à lui, ses emplacements de chaque côté */
  const scene = (s, id, cases) => { const p = places(s, id), k = Math.ceil(p.length / 2); return `<div class="hm-scene" data-k="hms">${vivant(id)}</div>${cases ? `<div class="he-cote he-cote--g">${p.slice(0, k).join('')}</div><div class="he-cote he-cote--d">${p.slice(k).join('')}</div>` : ''}`; };
  /* ce qui ne tient pas dans la fenêtre : son bienfait, ses traits, d'où il vient */
  function fiche(s, id, petit) {
    const r = rec(id), t = UI.traits(s, id), detail = `${UI.bienfait(id, s.guilde.membres[id].et)}<section class="k-plaque k-plaque--clous hm-dit" data-k="dit"><p class="hm-role">${UI.roleRecrue(id, 24)}<span><b>${UI.txt(DG.roles[r.role].nom)}</b> ${UI.txt(DG.roles[r.role].texte)}</span></p>${UI.mythe(id)}<q>${UI.txt(E.mot || r.dit)}</q></section>${t.length ? `<ul class="gu-traits" data-k="traits">${t.map(([k, x]) => `<li data-k="${k}"><b>${UI.txt(x.nom)}</b><span>${UI.txt(x.texte)}</span></li>`).join('')}</ul>` : ''}`;
    if (UI.large()) return `${hauteur() < 610 ? `<section class="he-mini" data-k="mini">${panneaux(s, id)}</section>${UI.envieMembre(s, id)}` : ''}${detail}`;
    return `${petit ? `<div class="he-rang hm-rang">${places(s, id).join('')}</div>` : ''}<section class="he-mini" data-k="mini">${tete(s, id)}${panneaux(s, id)}</section>${UI.envieMembre(s, id)}${detail}`;
  }

  // ================================================================== ce qui lui irait, emplacement par emplacement
  let vu = { cle: '' };
  function choix(s, id, i) {
    const o = G.pieces(s, id)[i], f = G.force(s, id), cle = [id, i, f, s.objets.length, o ? o.id : '', J.puissance(s) | 0].join('|'); if (vu.s === s && vu.cle === cle && temps() - vu.t < 4000) return vu.l;
    const l = G.candidats(s, id, i).map((x) => ({ o: x, d: G.forceSi(s, id, i, x) - f, pris: J.mieux(s, x) })).sort((a, b) => b.d - a.d); vu = { s, cle, t: temps(), l }; return l;
  }
  function sac(s, id) {
    const p = G.places(id), i = (E.i = Math.min(E.i, p.length - 1)), o = G.pieces(s, id)[i], loin = route(s, id), m = loin ? [] : UI.mieuxMembre(s, id), l = choix(s, id, i), nom = UI.txt(UI.petitNom(id)), plan = G.planPour(s, id, i);
    const boite = (x, droit) => `<button class="k-case" data-r="${x.q}" data-act="fiche" data-id="${x.id}" data-bulle="pour:${x.id}"${droit ? ' data-droit="hm-donner"' : ''} aria-label="${UI.nomObjet(x)} : voir la pièce">${UI.icoObjet(x, 48)}${x.plus ? `<span class="k-case__n">+${x.plus}</span>` : ''}</button>`;
    const ligne = ({ o: x, d, pris }) => `<li class="hm-ligne${d > 0 ? ' is-mieux' : ''}" data-k="o${x.id}">${boite(x, !loin)}<button class="hm-donner" data-act="hm-donner" data-id="${x.id}"${loin ? ' disabled' : ''}><span><b class="r-${x.q}">${UI.nomObjet(x)}</b><small>${pris ? '<em>irait mieux à Ilan</em>' : UI.txt(UI.genreQ(x)) + (x.q >= 4 || x.nom ? ' · à toi de choisir' : '')}</small></span><span class="hm-gain">${UI.ecart(Math.round(d))}<small>Donner</small></span></button></li>`;
    return `<header class="he-sac"><span class="he-rond he-rond--s hm-rond" aria-hidden="true">${root.Recrues ? root.Recrues.img(id, 56, { s, arme: false }) : ''}</span><h2>Équiper ${nom}</h2><b class="he-compte">${J.sac.n(s)}/${D.regles.sac}</b></header>${loin ? `<p class="gu-note hm-loin">${UI.ico('route', 24)}<span><b>En route.</b> Retour dans ${UI.duree(loin.reste)}. On ne change rien d’ici là.</span></p>` : ''}
      <div class="k-puces he-filtres" role="group" aria-label="Emplacement">${p.map((slot, k) => `<button class="k-puce" data-act="hm-place" data-i="${k}" data-k="f${k}" aria-pressed="${k === i}" aria-label="${UI.txt(nomPlace(id, k))}" title="${UI.txt(nomPlace(id, k))}">${UI.ico((slot === 'arme' ? rec(id).fam : slot) + '-1', 32)}${m[k] ? `<span class="j-mieux">${UI.ico('hausse', 16)}</span>` : ''}</button>`).join('')}</div>
      <h3 class="hm-inter">${UI.txt(nomPlace(id, i))}</h3><div class="hm-porte" data-k="porte">${o ? `<span class="k-case" data-r="${o.q}" data-bulle="tient:${id}|${i}">${UI.icoObjet(o, 48)}${o.plus ? `<span class="k-case__n">+${o.plus}</span>` : ''}</span><span><b class="r-${o.q}">${UI.nomObjet(o)}</b><small>${`${rec(id).f ? 'Elle' : 'Il'} la porte${G.endormie(s, o) ? ', encore endormie' : ''}`}</small></span>${UI.btn('Retirer', { act: 'hm-retirer', d: { i }, cls: 'k-btn--petit', off: !!loin })}` : `<span class="k-case k-case--vide">${vide(id, p[i], 48)}</span><span><b>Rien</b><small>La place est libre</small></span>`}</div>
      <h3 class="hm-inter">Dans le sac${l.length ? `<small>${pl(l.length, 'pièce')}</small>` : ''}</h3>${l.length ? `<ul class="hm-liste">${l.slice(0, 24).map(ligne).join('')}</ul>` : `<p class="gu-note">${UI.ico('sac', 24)}<span>Rien pour cette place. Forge-lui quelque chose, ou laisse faire la forge automatique.</span></p>`}
      <div class="hm-forger" data-k="forger"><span class="k-case">${UI.icoPlan(plan, 48)}</span><span><b>${UI.maj(UI.unPlan(plan))}</b><small>à forger pour ${rec(id).f ? 'elle' : 'lui'}</small></span>${UI.versPlan(s, plan, { pour: id }, '')}</div>`;
  }
  function quai(s, id, sec) {
    const n = UI.nMieuxMembres(s), mieux = !route(s, id) && UI.membreMieux(s, id), l = [UI.btn(root.innerWidth >= 1300 ? 'Équiper au mieux' : 'Au mieux', { act: 'hm-mieux', ico: 'hausse', cls: 'k-suite' + (mieux ? ' k-btn--chaud' : ''), off: !mieux })];
    if (n > (mieux ? 1 : 0)) l.push(UI.btn(`${root.innerWidth >= 1300 ? 'Tout le monde' : 'Tous'}<small>${pl(n, 'membre')}</small>`, { act: 'hm-tout', ico: 'equipe', cls: 'k-suite' + (mieux ? '' : ' k-btn--chaud') })); return UI.large() && sec !== 'sac' ? '' : `<div class="k-ligne">${l.join('')}</div>`;
  }

  // ------------------------------------------------------------------ les bulles
  const LEURS = { atk: 'd’attaque', def: 'de défense', pv: 'de vie' }, tetiere = (s, o) => `<header class="r-${o.q}">${UI.icoObjet(o, 48)}<div><h3>${UI.nomObjet(o)}${o.plus ? ` <b class="t-or">+${o.plus}</b>` : ''}</h3>${UI.niveauObjet(o)}</div></header><p class="ib-genre"><span>${UI.genreObjet(o)}</span><b class="r-${o.q}">${UI.txt(UI.genreQ(o))}</b></p>`;
  UI.bulles.qui = (id) => { const s = UI.s; return G.est(s, id) ? `<header><div><h3>${UI.txt(rec(id).nom)}</h3><span class="k-ilvl">Niveau ${G.niveauMembre(s, id)} · ${UI.txt(DG.roles[rec(id).role].nom)}</span></div></header><p class="ib-stat"><b>${UI.n(G.force(s, id))}</b> de force</p>${!route(s, id) && UI.membreMieux(s, id) ? '<p class="ib-vert">Mieux l’attend dans le sac.</p>' : ''}<footer>Clic : l’équiper</footer>` : ''; };
  UI.bulles.tient = (x) => {
    const [id, i] = x.split('|'), s = UI.s, o = G.est(s, id) && G.pieces(s, id)[+i], nom = UI.txt(UI.petitNom(id)); if (!o) return `<header><div><h3>${UI.txt(nomPlace(id, +i))}</h3></div></header><p>${nom} n’a rien ici. Clic : voir ce qui irait.</p>`;
    return `${tetiere(s, o)}<p class="ib-stat"><b>${UI.n(Math.round(G.statMembre(s, o)))}</b> ${LEURS[D.emplacements[o.slot].stat]}</p>${G.endormie(s, o) ? '<p>Ce métal est en avance sur son temps : il dort encore un peu.</p>' : ''}<footer>Clic : changer · Clic droit : retirer</footer>`;
  };
  UI.bulles.pour = (x) => {
    const s = UI.s, id = qui(s), o = J.objet(s, +x); if (!o || !id) return ''; const an = G.pieces(s, id)[E.i], v = Math.round(G.statMembre(s, o)), d = v - Math.round(an ? G.statMembre(s, an) : 0), f = Math.round(G.forceSi(s, id, E.i, o) - G.force(s, id));
    return `${tetiere(s, o)}<p class="ib-stat"><b>${UI.n(v)}</b> ${LEURS[D.emplacements[o.slot].stat]}${d ? UI.ecart(d) : ''}</p><p class="ib-puissance">Force de ${UI.txt(UI.petitNom(id))} ${UI.ecart(f)}</p>${UI.usages(o)}<footer>Clic : ouvrir · Clic droit : donner</footer>`;
  };

  // ================================================================== tout le monde, pour choisir
  const PAR_PAGE = 24, simple = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), haute = () => { const l = UI.etat.feuilles; return l.length ? l[l.length - 1].params : {}; };
  UI.feuille('heros-choix', {
    titre: 'Tout le monde', cls: 'gu-feuille',
    rendre(s, p) {
      const q = simple((p.cherche || '').trim()), tous = ordre(s), gens = tous.filter((id) => (!q || simple(rec(id).nom + ' ' + rec(id).titre).includes(q)) && (!p.mieux || (!route(s, id) && UI.membreMieux(s, id)))), n = Math.max(1, Math.ceil(gens.length / PAR_PAGE)), k = (p.page = Math.max(0, Math.min(n - 1, p.page || 0))), nM = UI.nMieuxMembres(s);
      return `${UI.enTete('De qui s’occuper ?')}${tous.length > 12 ? `<label class="k-champ gu-cherche" data-k="cherche"><input type="search" placeholder="Un nom" autocomplete="off" spellcheck="false" data-saisie="hm-cherche" value="${UI.esc(p.cherche || '')}" aria-label="Chercher un membre"></label>` : ''}<div class="k-puces" data-k="puces"><button class="k-puce" data-act="hm-filtre" data-m="" aria-pressed="${!p.mieux}">Tous</button><button class="k-puce" data-act="hm-filtre" data-m="1" aria-pressed="${!!p.mieux}">À équiper${nM ? `<em class="k-pastille k-pastille--or">${nM}</em>` : ''}</button></div>
        ${gens.length ? `<div class="gu-grille" data-k="grille">${gens.slice(k * PAR_PAGE, (k + 1) * PAR_PAGE).map((id) => `<div class="gu-cel" data-k="${id}">${UI.caseMembre(s, id, 80, { act: 'hm-qui', choisi: id === qui(s), mieux: !route(s, id) && UI.membreMieux(s, id) })}<small>${UI.n(G.force(s, id))}</small></div>`).join('')}</div>` : UI.vide('membre', q ? 'Personne de ce nom-là.' : 'Tout le monde a ce qu’il lui faut.')}
        ${n > 1 ? `<div class="gu-pages" data-k="pages"><button class="k-btn k-btn--carre" data-act="hm-page" data-pas="-1" aria-label="Page précédente"${k ? '' : ' disabled'}>${UI.ico('gauche', 24)}</button><b>${k + 1}${NB}/${NB}${n}</b><button class="k-btn k-btn--carre" data-act="hm-page" data-pas="1" aria-label="Page suivante"${k < n - 1 ? '' : ' disabled'}>${UI.ico('droite', 24)}</button></div>` : ''}`;
    },
    actions: { 'hm-cherche'(d) { const p = haute(); p.cherche = d.valeur; p.page = 0; UI.rendre(); }, 'hm-filtre'(d) { const p = haute(); p.mieux = d.m; p.page = 0; }, 'hm-page'(d) { haute().page += +d.pas; }, 'hm-qui'(d) { UI.fermer(); choisir(UI.s, d.id); } },
  });

  // ================================================================== les gestes
  const GESTES = ['joie', 'coup1', 'parle', 'technique', 'coup2'], bouge = (g) => { if (E.vif) E.vif.play(g); };
  /* choisir quelqu'un montre d'abord ce qui peut être mieux */
  function choisir(s, id) { E.qui = id && G.est(s, id) ? id : ''; E.mot = ''; const m = E.qui && !route(s, E.qui) ? UI.mieuxMembre(s, E.qui).indexOf(true) : 0; E.i = Math.max(0, m); E.de = null; UI.partage.autre = !!E.qui; UI.rendre(); }
  const place1 = (i) => UI.app.querySelector(`.hm-place[data-i="${i}"]`), apresDon = (i, etoile) => { UI.viderGuilde(); bouge(etoile ? 'technique' : 'joie'); root.setTimeout(() => { const el = place1(i); if (el) KIT.etincelles(el, { n: 16 }); }, 90); };
  const actions = {
    'hm-qui': (d) => { choisir(UI.s, d.id); if (d.id && UI.large() && UI.section() !== 'sac') UI.aller('heros', 'sac'); },
    'hm-tous': () => UI.ouvrir('heros-choix', {}), 'hm-bientot': () => { const s = UI.s; if (G.ouverte(s)) UI.aller('guilde', 'salle'); else UI.avis('Bats le deuxième gardien : la guilde ouvrira. Ses membres s’équiperont ici.', 'guilde'); },
    'hm-place': (d) => { E.i = +d.i || 0; if (UI.section() !== 'sac') UI.aller('heros', 'sac'); },
    'hm-geste': () => { const id = qui(UI.s); E.g++; bouge(GESTES[E.g % GESTES.length]); if (id) E.mot = E.g % 2 ? rec(id).merci : rec(id).dit; },
    'hm-donner': (d, el) => { const s = UI.s, id = qui(s), i = E.i, r = id && G.equiper(s, id, i, +d.id); if (r && UI.tente(r, el, 'equiper')) apresDon(i, r.etoile); },
    'hm-retirer': (d, el) => { const s = UI.s, id = qui(s), i = d.i == null ? E.i : +d.i; if (id && UI.tente(G.retirer(s, id, i), el, 'equiper')) UI.viderGuilde(); },
    'hm-mieux': (d, el) => { const s = UI.s, id = qui(s), av = G.pieces(s, id), r = id && G.auMieux(s, id); if (!r || !UI.tente(r, el, 'equiper')) return; UI.viderGuilde(); bouge('joie'); G.pieces(s, id).forEach((o, i) => { if (o !== av[i]) root.setTimeout(() => { const c = place1(i); if (c) KIT.etincelles(c, { n: 16 }); }, 90 + i * 120); }); },
    'hm-tout': (d, el) => { UI.ecrans.guilde.actions['tout-mieux'](d, el); UI.viderGuilde(); bouge('joie'); },
    'hm-duo': (d, el) => { const s = UI.s, id = qui(s); if (!id) return; if (!s.equipe.includes(id) && s.equipe.length >= J.equipe.max(s)) J.equipe.basculer(s, s.equipe[0]); if (UI.tente(J.equipe.basculer(s, id), el, 'equiper')) UI.viderGuilde(); },
    forger: (d, el) => UI.ecrans.guilde.actions.forger(d, el), chercher: (d, el) => UI.ecrans.guilde.actions.chercher(d, el), offrir: (d, el) => UI.ecrans.guilde.actions.offrir(d, el),
  };
  /* après chaque dessin : le personnage prend place dans sa vitrine */
  function apres(s) { const id = qui(s); UI.partage.autre = !!id; const el = id && UI.app.querySelector(`.hm-vivant[data-id="${id}"]`); E.vif = el && root.Recrues ? root.Recrues.vivant(el, id, { s, fond: true }) : null; }

  UI.autres = { qui, choisir, rangee, cotee, fenetre, scene, fiche, sac, quai, apres, actions, geste: actions['hm-geste'], oublier: () => { E.qui = ''; E.ordre = null; E.vif = null; UI.partage.autre = false; } };
})(typeof window !== 'undefined' ? window : globalThis);
