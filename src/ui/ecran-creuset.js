/* Interface, le Creuset (section de la Forge) : fondre trois pièces en une plus belle ; forger, nourrir et reforger les vingt-cinq armes emblématiques.
   Règles : src/engine/creuset.js ; scène : src/gfx/scene-creuset.js (UI.partage.creuset). ecran-forge.js l'affiche par UI.creuset = { rendre, quai, sur, entrer, evenement, actions, pretes }.
   Feuilles : cr-pieces (choisir lesquelles fondent), cr-don (les trois dons), cr-nourrir { id }. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, KIT = root.KIT, R = D.regles, K = J.creuset, C = R.creuset, X = D.emblemes, NB = '\u00a0';
  const E = () => UI.etat.creuset || (UI.etat.creuset = { page: 'fusion', fam: 'lame', arme: null, lot: null, choix: null, forme: null, qMax: 1, base: {}, nee: null });
  const memo = {}, garde = (nom, cle, ms, f) => { const m = memo[nom], t = performance.now(); if (m && m.cle === cle && t - m.t < ms) return m.v; const v = f(); memo[nom] = { cle, t, v }; return v; };
  /* tout ce qui peut changer un calcul du Creuset : le sac, ce qu'on porte, les réserves */
  const cle = (s) => { let c = s.objets.length + s.prochain * 7 + Math.floor(s.eclats) * 13 + s.commandes.length; for (const o of s.objets) c = (Math.imul(c, 31) + o.id + o.q * 5 + o.plus * 3 + (o.verrou ? 7 : 0) + (o.rang || 0) * 11 + (o.ess || 0)) | 0; for (const k of D.corps) c = (Math.imul(c, 31) + (s.porte[k] || 0)) | 0; for (const n of s.noyaux) c = (Math.imul(c, 31) + Math.floor(n || 0)) | 0; for (const k of D.ordreGemmes) for (const n of s.gemmes[k]) c = (Math.imul(c, 31) + n) | 0; return c + '|' + Object.keys(s.emblemes).length + '|' + s.chasse.zoneMax; };
  const Q = (q) => UI.txt(D.qualites[q].nom), ouMieux = (q) => (q >= 5 ? Q(q) : `${Q(q)} ou mieux`), pl = (n, mot) => `${UI.n(n)}${NB}${mot}${n > 1 ? 's' : ''}`;
  const FAMILLES = [['lame', 'Lames'], ['masse', 'Masses'], ['jumelles', 'Jumelles'], ['lance', 'Lances']], de = (fam) => D.ordreEmblemes.filter((id) => X[id].fam === fam).sort((a, b) => X[a].z - X[b].z);
  const etats = (s) => garde('etats', cle(s), 2500, () => Object.fromEntries(D.ordreEmblemes.map((id) => [id, K.etat(s, id, { base: E().base[id] })])));
  const pretes = (s) => (K.ouvert(s) ? garde('pretes', cle(s), 4000, () => D.ordreEmblemes.filter((id) => etats(s)[id].etat === 'prete')) : []);

  // ================================================================== FUSION
  /* les lots : ceux qui peuvent fondre, puis ceux à qui il manque une pièce. Dans chacun, les pièces en trop d'abord */
  const lots = (s) => garde('lots', cle(s), 5000, () => { const trop = new Set(K.enTrop(s, 4).map((o) => o.id)); return K.lots(s).filter((l) => l.pieces.length > 1).map((l) => Object.assign(l, { trop: l.pieces.filter((o) => trop.has(o.id)).length, pieces: l.pieces.slice().sort((a, b) => trop.has(b.id) - trop.has(a.id)) })).sort((a, b) => (b.n > 0) - (a.n > 0) || (b.trop >= C.trio) - (a.trop >= C.trio) || b.q - a.q || b.t - a.t); });
  function courant(s) {
    const e = E(), l = lots(s), lot = l.find((x) => x.cle === e.lot) || l[0] || null; if (!lot) return null; if (lot.cle !== e.lot) { e.lot = lot.cle; e.choix = null; }
    const ids = new Set(lot.pieces.map((o) => o.id)); if (!e.choix || e.choix.some((id) => !ids.has(id)) || e.choix.length > C.trio) { e.choix = lot.pieces.slice(0, C.trio).map((o) => o.id); e.forme = null; }
    const pieces = e.choix.map((id) => J.objet(s, id)); if (!e.choix.includes(e.forme)) e.forme = K.forme(s, pieces); return { lot, pieces, forme: e.forme };
  }
  function etabli(s, c) {
    const plein = c.pieces.length === C.trio, r = plein ? garde('essai', cle(s) + c.pieces.map((o) => o.id) + c.forme, 3000, () => K.essai(s, c.pieces.map((o) => o.id), c.forme)) : null, pareilles = new Set(c.pieces.map((o) => (o.slot === 'arme' ? o.famille : o.slot))).size < 2;
    const st = r && D.emplacements[r.objet.slot], an = r && J.objet(s, s.porte[r.objet.slot]), ec = r ? Math.round(r.apercu.puissance[1] - r.apercu.puissance[0]) : 0, nA = r ? J.nbAttributs(r.objet.q) - r.objet.attr.length : 0;
    return `<section class="k-plaque k-plaque--rivets cr-etabli" data-k="etabli"><div class="cr-trio">${Array.from({ length: C.trio }, (_, i) => { const o = c.pieces[i]; return o ? `<button class="k-case cr-piece${o.id === c.forme ? ' is-forme' : ''}" data-k="p${o.id}" data-r="${o.q}" data-act="forme" data-id="${o.id}" data-bulle="objet:${o.id}" aria-pressed="${o.id === c.forme}" aria-label="${UI.nomObjet(o)}, donne sa forme">${UI.icoObjet(o, 48)}${o.id === c.forme ? '<small>sa forme</small>' : ''}</button>` : `<button class="k-case k-case--vide cr-piece" data-k="v${i}" data-act="pieces" aria-label="Choisir une pièce">${UI.ico('sac', 32)}</button>`; }).join(`<i class="cr-plus">+</i>`)}<i class="cr-plus">${UI.ico('droite', 24)}</i>${r ? `<span class="k-case cr-sortie" data-r="${r.objet.q}" data-k="res">${r.objet.q > 2 ? '<span class="k-rayons"></span>' : ''}${UI.icoObjet(r.objet, 64)}</span>` : '<span class="k-case k-case--vide cr-sortie" data-k="res"></span>'}</div>
      ${r ? `<div class="cr-promesse" data-k="pr"><h2 class="k-titre r-${r.objet.q}">${UI.nomPlan(r.objet)}</h2><p>${Q(r.objet.q)} · ${UI.ico(st.stat, 16)}<b>${UI.n(r.stat)}</b>${ec > 0 ? `<span class="cr-gain">puissance ${UI.ecart(ec)}</span>` : an ? '<span class="cr-gain">la tienne reste plus forte</span>' : ''}</p><ul class="fo-apercu">${r.objet.attr.map((a) => `<li data-k="${a.id}" data-bulle="attr:${a.id}">${UI.ico('attr-' + a.id, 24)}<b>+${UI.n(J.attrValeur(r.objet, a))}</b></li>`).join('')}${nA > 0 ? `<li class="is-hasard"><b>+${nA}</b> au hasard</li>` : ''}${r.objet.ens ? `<li data-k="ens">${UI.ico('ensemble-' + r.objet.ens, 24)}<b>${UI.txt(D.ensembles[r.objet.ens].nom)}</b></li>` : ''}</ul></div>`
      : '<p class="k-petit cr-mot">Il manque une pièce pour fermer le creuset.</p>'}
      <div class="cr-ligne">${pareilles ? '<span></span>' : '<p class="k-petit">Touche une pièce : la nouvelle prendra sa forme.</p>'}${c.lot.pieces.length > C.trio ? UI.btn('Changer les pièces', { act: 'pieces', cls: 'k-btn--petit' }) : ''}</div></section>`;
  }
  const nee = (s) => { const o = E().nee && J.objet(s, E().nee); if (!o) return ''; const mieux = s.porte[o.slot] !== o.id && J.mieux(s, o); return `<section class="k-plaque k-plaque--tole cr-nee" data-k="nee${o.id}">${UI.caseObjet(o)}<div><b class="r-${o.q}">${UI.nomObjet(o)}</b><p class="k-petit">${UI.txt(UI.genreQ(o))}${s.porte[o.slot] === o.id ? ', portée' : ''}</p></div>${mieux ? UI.btn('Porter', { act: 'cr-porter', d: { id: o.id, muet: '' }, cls: 'k-btn--chaud' }) : UI.btn('Voir', { act: 'fiche', d: { id: o.id } })}</section>`; };
  function fusion(s) {
    const c = courant(s), l = lots(s); UI.partage.creuset = { mode: 'fusion', pieces: c ? c.pieces : [], forme: c && c.forme };
    if (!c) return `${nee(s)}${UI.aide('fusion')}<section class="k-plaque">${UI.vide('fusion', 'Rien à fondre. Il faut trois pièces libres du même métal et de la même qualité.')}</section>`;
    return `${UI.aide('fusion')}${nee(s)}${etabli(s, c)}<section class="k-plaque cr-lots" data-k="lots"><h3 class="cr-titre2">Ce qui peut fondre</h3>${l.slice(0, E().tous ? 99 : 8).map((x) => `<button class="k-rangee cr-lot${x.n ? '' : ' is-court'}" data-k="${x.cle}" data-act="cr-lot" data-l="${x.cle}" aria-pressed="${x.cle === c.lot.cle}">${UI.ico('gemme-' + x.q, 32)}<span><b class="r-${x.q}">${Q(x.q)}</b><small>${UI.txt(J.metal(x.t).nom)}</small></span><span class="cr-lot__p">${x.pieces.slice(0, 4).map((o) => UI.icoObjet(o, 24)).join('')}</span><span class="cr-lot__n">${x.n ? `<b>×${x.n}</b><small class="${s.eclats < x.cout ? 't-rouge' : ''}">${x.cout ? UI.ico('eclats', 16) + UI.n(x.cout) : 'gratuit'}</small>` : '<small>encore une</small>'}</span></button>`).join('')}${l.length > 8 && !E().tous ? UI.btn(`Voir les ${l.length - 8} autres`, { act: 'tous-lots', cls: 'k-btn--large' }) : ''}</section>`;
  }
  function quaiFusion(s) {
    const c = courant(s), e = E(), p = garde('prevoir', cle(s) + e.qMax, 5000, () => K.prevoir(s, e.qMax)); if (!c && !p.fusions) return UI.btn('Forger des pièces', { act: 'vers-enclume', ico: 'marteau', cls: 'k-btn--large' });
    const pret = c && c.pieces.length === C.trio, cout = c ? c.lot.cout : 0, pauvre = s.eclats < cout;
    return `<div class="k-ligne" data-k="l">${UI.btn(`FONDRE${cout ? `<small class="${pauvre ? 't-rouge' : ''}">${UI.ico('eclats', 16)}${UI.n(cout)}</small>` : ''}`, { act: 'fondre-trois', off: !pret || pauvre, cls: 'k-btn--chaud k-btn--forge k-suite cr-fondre', d: { muet: '' } })}</div>
      <div class="cr-lotir" data-k="t"><button class="k-socle cr-borne" data-act="borne" aria-label="Jusqu’à quelle qualité : ${Q(e.qMax)}">${UI.ico('gemme-' + e.qMax, 24)}<span>Jusqu’à ${Q(e.qMax)}</span></button>${UI.btn(p.fusions ? `Tout fondre<small>${pl(p.fusions, 'fusion')}${p.eclats ? ` · ${UI.ico('eclats', 16)}${UI.n(p.eclats)}` : ''}</small>` : 'Rien en trop à fondre', { act: 'tout-fondre', off: !p.fusions, cls: 'k-suite', d: { muet: '' } })}</div>`;
  }

  // ================================================================== ARMES EMBLÉMATIQUES
  function choisie(s) { const e = E(), l = de(e.fam); if (!e.arme || X[e.arme].fam !== e.fam) { const t = etats(s); e.arme = l.find((id) => t[id].etat === 'prete') || l.find((id) => t[id].etat === 'connue') || l.filter((id) => t[id].etat === 'faite').pop() || l[0]; } return e.arme; }
  /* un ingrédient : ce que c'est, combien on en a, et où aller en chercher */
  function besoin(s, id, b, i) {
    const x = X[id], ok = b.a >= b.n, F = D.familles[x.fam], metal = (t) => (t ? `${UI.txt(J.metal(t).nom)} ou mieux` : 'tout métal'); let ico, nom, sous, act = 'aide-forge', d = {};
    if (b.type === 'base') { ico = UI.icoPlan({ slot: 'arme', famille: x.fam, t: Math.min(9, x.z) }, 32); nom = `Base : ${UI.txt(F.nom).toLowerCase()}`; sous = b.a ? UI.nomObjet(b.pieces[0]) : ouMieux(b.q); d = { slot: 'arme', famille: x.fam, t: x.z }; if (b.a) { ico = UI.icoObjet(b.pieces[0], 32); if (b.choix.length > 1) { act = 'autre-base'; d = { id }; } } }
    else if (b.type === 'piece') { ico = b.slot === 'tout' ? UI.ico('sac', 32) : UI.icoPlan({ slot: b.slot, t: Math.max(b.t, 1) }, 32); nom = b.slot === 'tout' ? `${b.n} pièces au choix` : UI.txt(D.emplacements[b.slot].nom); sous = `${ouMieux(b.q)}, ${metal(b.t)}`; d = { slot: b.slot === 'tout' ? 'armure' : b.slot, t: s.chasse.zoneMax }; }
    else if (b.type === 'gemme') { ico = UI.icoGemme(b.id, b.r, 32); nom = UI.txt(J.gemmes.nom(b.id, b.r)); sous = ok ? 'dans ta bourse' : 'gardiens, contrats, ou trois plus petites'; act = 'aide-gemmes'; }
    else if (b.type === 'noyau') { ico = UI.ico(UI.icoMatiere('noyau', b.z), 32); nom = UI.txt(UI.nomMatiere('noyau', b.z)); sous = `gardien de ${UI.txt(J.zone(b.z).nom)}`; act = 'aide-gardien'; d = { z: b.z }; }
    else if (b.type === 'eclats') { ico = UI.ico('eclats', 32); nom = 'Éclats'; sous = ok ? 'il y en a assez' : 'fonds ce qui ne sert plus'; act = 'aide-sac'; }
    else { ico = UI.ico('arsenal', 32); nom = 'Armes éveillées'; sous = `au rang ${b.r}`; act = ''; }
    const change = act === 'autre-base', bouton = act && (!ok || change); return `<li class="cr-besoin ${ok ? 'is-la' : ''}" data-k="b${i}">${bouton ? `<button data-act="${act}"${Object.keys(d).map((k) => (d[k] == null ? '' : ` data-${k}="${d[k]}"`)).join('')}>` : '<span>'}${ico}<span><b>${nom}</b><small>${sous}</small></span><em>${ok ? UI.ico('coche', 16) : `${UI.n(b.a)}/${UI.n(b.n)}`}${change ? '<small>changer</small>' : ''}</em>${bouton ? '</button>' : '</span>'}</li>`;
  }
  const passif = (x) => `<p class="cr-passif">${UI.ico('ferveur', 16)}<span>${UI.txt(x.texte)}</span></p>`;
  const signature = (x, o) => `<div class="k-signature"><h4>${UI.ico('ferveur', 24)}<span>${UI.txt(x.sig.nom)}</span><b>tous les ${o ? K.tous(o) : x.sig.tous} coups</b></h4><p>${UI.txt(x.dit)}</p></div>`;
  function fiche(s, id, t) {
    const x = X[id], o = K.objet(s, id), vu = t.etat !== 'cachee', ami = x.de && x.de !== 'ilan' && D.recrue[x.de], tete = `<header class="cr-tete"><div><h2 class="k-titre">${vu ? UI.txt(x.nom) : 'Arme inconnue'}</h2><p class="k-petit">${vu ? `${UI.txt(x.titre)} · ${UI.txt(x.origine)}` : `Avance jusqu’à ${UI.txt(J.zone(x.z).nom)}.`}</p></div>`;
    if (!vu) return `<section class="k-plaque k-plaque--rivets cr-fiche" data-k="f${id}">${tete}</header><p class="cr-indice">${UI.ico('indice', 24)}<span>${UI.txt(x.indice)}</span></p></section>`;
    if (!o) return `<section class="k-plaque k-plaque--rivets cr-fiche" data-k="f${id}">${tete}<b class="cr-part${t.etat === 'prete' ? ' is-pret' : ''}">${t.etat === 'prete' ? 'Tout est là' : UI.pct(t.part)}</b></header>${UI.large() ? '' : `<p class="cr-legende">${UI.txt(x.legende)}</p>`}${signature(x)}${passif(x)}<h3 class="cr-titre2">Sa recette</h3><ul class="cr-besoins">${t.besoins.map((b, i) => besoin(s, id, b, i)).join('')}</ul></section>`;
    const r = K.rang(o), b = K.besoin(r), porteur = K.porteur(s, id), main = s.porte.arme === o.id, pas = r < C.second ? `Rang ${C.second} : signature plus rapide, Légendaire au moins.` : r < C.rangs ? `Rang ${C.rangs} : la signature frappe deux fois, et l’arme devient Mythique.` : 'Éveil complet. Elle n’a plus faim.';
    return `<section class="k-plaque k-plaque--rivets cr-fiche" data-k="f${id}">${tete}<b class="cr-part is-pret">${main ? 'En main' : porteur ? `Chez ${UI.nomRecrue(porteur)}` : 'Au râtelier'}</b></header><p class="cr-stat"><span class="r-${o.q}">${Q(o.q)}</span><span>${UI.ico('atk', 16)}<b>${UI.n(J.stat(s, o))}</b></span><span>${UI.txt(J.metal(o.t).nom)}${o.plus ? ` +${o.plus}` : ''}</span>${UI.niveauObjet(o)}</p>
      <div class="cr-eveil"><b>Éveil ${r}</b>${UI.rang(r, C.rangs)}</div>${r < C.rangs ? UI.jauge((o.ess || 0) / b, 'k-jauge--etoile', `${UI.n(Math.floor(o.ess || 0))}/${UI.n(b)}`) : ''}<p class="k-petit cr-palier">${pas}</p>${signature(x, o)}${passif(x)}${UI.attributsObjet(o)}${UI.chatons(o, 'sertir')}
      ${ami ? `<p class="k-petit cr-ami">${UI.ico('membre', 24)}<span>Entre les mains de ${UI.txt(ami.nom)}, elle frappe ${UI.pct(C.maitre - 1)} plus fort.</span></p>` : ''}${main || porteur ? '' : `<p class="k-petit cr-ami">${UI.ico('puissance', 24)}<span>Même au râtelier, elle donne +${UI.pct(C.collection)} de puissance.</span></p>`}</section>`;
  }
  function armes(s) {
    const e = E(), id = choisie(s), t = etats(s), l = de(e.fam); UI.partage.creuset = { mode: 'armes', arme: id, etat: t[id].etat };
    return `${UI.aide('emblemes')}<div class="k-puces cr-familles" role="group" aria-label="Famille d’armes">${FAMILLES.map(([k, n]) => `<button class="k-puce" data-k="${k}" data-act="famille" data-f="${k}" aria-pressed="${k === e.fam}">${n}${k !== e.fam && de(k).some((x) => t[x].etat === 'prete') ? `<i class="j-mieux">${UI.ico('marteau', 16)}</i>` : ''}</button>`).join('')}</div>
      <div class="cr-rang" role="group" aria-label="Armes emblématiques">${l.map((x) => { const y = t[x], o = y.etat === 'faite' && K.objet(s, x); return `<button class="k-case cr-arme is-${y.etat}" data-k="${x}" data-r="${o ? o.q : 0}" data-act="arme" data-id="${x}" aria-pressed="${x === id}" aria-label="${y.etat === 'cachee' ? 'Arme inconnue' : UI.txt(X[x].nom)}">${UI.ico(`embleme-${x}${o ? '' : '-vide'}`, 48)}${o ? `<span class="k-case__n">${K.rang(o)}</span>` : y.etat === 'prete' ? `<i class="cr-feu">${UI.ico('marteau', 16)}</i>` : y.etat === 'cachee' ? `<i class="cr-cad">${UI.ico('cadenas', 16)}</i>` : ''}</button>`; }).join('')}</div>${fiche(s, id, t[id])}`;
  }
  function quaiArmes(s) {
    const id = choisie(s), t = etats(s)[id], o = K.objet(s, id);
    if (!o) return t.etat === 'cachee' ? '' : UI.btn(t.etat === 'prete' ? `FORGER ${UI.txt(X[id].nom).toUpperCase()}` : 'Il manque de quoi la forger', { act: 'forger-legende', d: { id, muet: '' }, off: t.etat !== 'prete', cls: `k-btn--large${t.etat === 'prete' ? ' k-btn--chaud k-btn--forge fo-long' : ''}` });
    const max = K.rang(o) >= C.rangs, chez = K.porteur(s, id), a = chez ? [] : garde('armes' + id, cle(s), 5000, () => K.armes(s, id)), n = max ? 0 : garde('repas' + id, cle(s), 5000, () => K.nourriture(s, 2).length);
    return `<div class="k-ligne" data-k="l">${max ? '' : UI.btn(`Nourrir<small>${n ? `${pl(n, 'pièce')} en trop` : 'choisis des pièces'}</small>`, { act: 'nourrir', d: { id }, ico: 'essence', cls: 'k-btn--chaud k-suite' })}${a.length ? UI.btn(`Reforger<small>en ${UI.txt(J.metal(a[0].t).nom).toLowerCase()}</small>`, { act: 'reforger', d: { id }, ico: 'refondre', cls: 'k-suite' }) : ''}${s.porte.arme === o.id ? UI.btn('Sa fiche', { act: 'fiche', d: { id: o.id }, cls: 'k-suite' }) : chez ? UI.btn('Voir sa fiche', { act: 'cr-membre', d: { id: chez }, cls: 'k-suite' }) : UI.btn('Porter', { act: 'cr-porter', d: { id: o.id, muet: '' }, ico: 'porter', cls: `k-suite${max ? ' k-btn--chaud' : ''}` })}</div>`;
  }

  // ================================================================== la section
  function rendre(s) {
    const e = E(), n = pretes(s).length; return `<div class="k-puces cr-pages" role="group" aria-label="Au Creuset">${[['fusion', 'Fusion', 'fusion', 0], ['armes', `Armes emblématiques <small>${K.nb(s)}/${D.ordreEmblemes.length}</small>`, 'arsenal', n]].map(([k, nom, ico, p]) => `<button class="k-puce" data-k="${k}" data-act="page" data-p="${k}" aria-pressed="${e.page === k}">${UI.ico(ico, 24)}<span>${nom}</span>${p ? `<em class="k-pastille">${p}</em>` : ''}</button>`).join('')}</div>${e.page === 'armes' ? armes(s) : fusion(s)}`;
  }
  const quai = (s) => (E().page === 'armes' ? quaiArmes(s) : quaiFusion(s));
  function sur(s) { // sur la scène : le nom de la légende, et ce qu'on en raconte. Au téléphone, le nom seul
    const e = E(); if (e.page !== 'armes') return ''; const id = choisie(s), x = X[id], t = etats(s)[id], vu = t.etat !== 'cachee', plus = UI.large();
    return `<div class="cr-enseigne" data-k="ens${id}${t.etat}" style="--lueur:${TON[x.lueur] || TON.feuOr}"><h2>${vu ? UI.txt(x.nom) : '???'}</h2>${plus ? `<h3>${vu ? UI.txt(x.titre) : 'Arme inconnue'}</h3><p>${UI.txt(t.etat === 'faite' ? x.legende : vu ? x.legende : x.indice)}</p>` : ''}</div>`;
  }
  const TON = { feuVert: '#8ff08a', feuBleu: '#8cc4ff', feuOr: '#ffd860', feuRose: '#ff96cc', feuGlace: '#9cf0ff', feuViolet: '#c8a0ff', braise: '#ffa850', lune: '#d0d0ff' };
  const nommer = (l) => { const m = l.slice(0, 4).map((o) => UI.nomObjet(o)); return m.join(', ') + (l.length > 5 ? ` et ${l.length - 4} autres` : l.length > 4 ? `, ${UI.nomObjet(l[4])}` : ''); };

  /* la naissance d'une légende : la scène d'abord, la fenêtre ensuite */
  function annoncer(id, titre, note) {
    const x = X[id], o = K.objet(UI.s, id); UI.moment(async () => { await new Promise((ok) => setTimeout(ok, UI.calme() ? 300 : 1700)); await UI.systeme({ message: titre, objet: UI.ico('embleme-' + id, 96), nom: UI.txt(x.nom), sous: UI.txt(x.titre), rarete: o ? o.q : 4, lignes: [['atk', 'Attaque', UI.n(J.stat(UI.s, o))], ['ferveur', UI.txt(x.sig.nom), `tous les ${K.tous(o)} coups`], ['etoile', 'Éveil', `${K.rang(o)} sur ${C.rangs}`]], note: UI.txt(note || x.dit), bouton: 'Continuer' }); });
  }
  const derniere = () => UI.etat.feuilles[UI.etat.feuilles.length - 1].params;
  const actions = {
    page(d) { const e = E(); e.page = d.p; if (d.p === 'armes') { const p = pretes(UI.s); if (p.length && !p.includes(e.arme)) { e.arme = p[0]; e.fam = X[p[0]].fam; } } }, 'vers-enclume': () => UI.aller('forge', 'enclume'),
    'cr-lot'(d) { const e = E(); e.lot = d.l; e.choix = null; const p = UI.app.querySelector('.k-panneau'); if (p) p.scrollTop = 0; }, 'tous-lots': () => { E().tous = true; }, forme(d) { E().forme = +d.id; UI.son('clochette', { vol: 0.6 }); }, pieces: () => UI.ouvrir('cr-pieces'), borne() { const e = E(); e.qMax = (e.qMax + 1) % 4; },
    async 'fondre-trois'(d, el) {
      const s = UI.s, c = courant(s); if (!c || c.pieces.length < C.trio) return; const chers = c.pieces.filter((o) => o.q >= 4 || o.nom || J.mieux(s, o)); if (chers.length && !(await UI.demander({ titre: 'Les fondre ?', texte: `${nommer(chers)} : ${chers.length > 1 ? 'elles disparaîtront' : 'elle disparaîtra'} dans la fusion.`, oui: 'Fondre', non: 'Garder', danger: true }))) return;
      const r = K.fusionner(s, c.pieces.map((o) => o.id), c.forme); if (!UI.tente(r, el, 'fonte')) return; const e = E(); e.nee = r.objet.id; e.choix = null; UI.vibre(20); setTimeout(() => UI.son(r.objet.q > 3 ? 'reussite' : 'trempe'), 780);
      if (r.dons) UI.moment(async () => { await new Promise((ok) => setTimeout(ok, UI.calme() ? 200 : 1600)); UI.ouvrir('cr-don', { id: r.objet.id }); });
    },
    'tout-fondre'(d, el) { const s = UI.s, r = K.toutFusionner(s, E().qMax); if (!UI.tente(r, el, 'fonte')) return; E().nee = r.objets[0] ? r.objets[0].id : null; E().choix = null; UI.vibre(30); setTimeout(() => UI.son('reussite'), 780); UI.avis(`${pl(r.n, 'fusion')} : ${pl(r.objets.length, 'belle pièce').replace('belle pièces', 'belles pièces')}${r.manque ? '. Plus assez d’éclats pour la suite.' : '.'}`, 'fusion'); },
    'cr-porter'(d, el) { if (UI.tente(J.porter(UI.s, +d.id), el, 'equiper')) UI.vibre(20); }, 'cr-membre'(d) { UI.aller('guilde', 'membres'); UI.ouvrir('membre', { id: d.id }); },
    famille(d) { E().fam = d.f; E().arme = null; }, arme(d) { E().arme = d.id; },
    'autre-base'(d) { const s = UI.s, b = etats(s)[d.id].besoins[0], i = b.choix.indexOf(b.pieces[0]); E().base[d.id] = b.choix[(i + 1) % b.choix.length].id; delete memo.etats; },
    'aide-forge'(d) { const t = Math.min(+d.t || 0, UI.s.chasse.zoneMax); UI.aller('forge', 'enclume', { plan: { slot: d.slot, famille: d.famille, t } }); }, 'aide-gemmes'() { UI.etat.heros = Object.assign(UI.etat.heros || {}, { filtre: 'gemme' }); UI.aller('heros', 'sac'); }, 'aide-sac': () => UI.aller('heros', 'sac'),
    'aide-gardien'(d) { const s = UI.s, z = Math.min(+d.z, s.chasse.zoneMax); if (!J.combat.serieux(s)) J.combat.aller(s, z, Math.max(1, Math.min(10, J.lire(s.chasse.sommet, z) || 1)), true); UI.aller('aventure'); },
    async 'forger-legende'(d, el) {
      const s = UI.s, id = d.id, t = K.etat(s, id, { base: E().base[id] }); if (t.etat !== 'prete') { UI.tente({ ok: false, raison: 'materiaux' }, el); return; } const l = t.besoins.flatMap((b) => b.pieces || []);
      if (!(await UI.demander({ titre: `Forger ${UI.txt(X[id].nom)} ?`, texte: `Partent au feu : ${nommer(l)}. Elle, elle ne te quittera plus.`, oui: 'Forger', non: 'Pas encore' }))) return;
      const r = K.forger(s, id, { base: E().base[id] }); if (!UI.tente(r, el, 'renaissance')) return; UI.vibre(60); annoncer(id, 'Arme emblématique. Unique au monde.', X[id].legende);
    },
    nourrir: (d) => UI.ouvrir('cr-nourrir', { id: d.id }),
    async reforger(d, el) { const s = UI.s, o = K.objet(s, d.id), a = K.armes(s, d.id)[0]; if (!a) return; if (!(await UI.demander({ titre: `Reforger ${UI.txt(X[d.id].nom)} ?`, texte: `Elle prend le métal de ${UI.nomObjet(a)}, qui part au feu : ${UI.txt(J.metal(o.t).nom)}, puis ${UI.txt(J.metal(a.t).nom)}.`, oui: 'Reforger', non: 'Plus tard' }))) return; if (UI.tente(K.reforger(s, d.id, a.id), el, 'fonte')) KIT.etincelles(UI.app.querySelector('.cr-fiche'), { n: 24 }); },
  };

  UI.creuset = { rendre, quai, sur, actions, pretes, ouvrir(o) { const e = E(); if (o && o.arme && X[o.arme]) { e.page = 'armes'; e.arme = o.arme; e.fam = X[o.arme].fam; setTimeout(() => { const x = UI.app.querySelector('.k-panneau .cr-fiche'); if (x) x.scrollIntoView({ block: 'nearest' }); }, 40); } else if (o && o.page) e.page = o.page; }, dit: { eveil: (id) => annoncer(id, 'Elle s’éveille.') } };

  // ================================================================== feuilles
  UI.feuille('cr-pieces', {
    titre: 'Lesquelles fondent ?', cls: 'cr-feuille',
    rendre(s) { const c = courant(s); if (!c) return UI.enTete('Lesquelles fondent ?') + UI.vide('fusion', 'Ce lot est parti.'); const pris = new Set(E().choix); return `${UI.enTete('Lesquelles fondent ?')}<p class="k-petit cr-mot">${Q(c.lot.q)} · ${UI.txt(J.metal(c.lot.t).nom)} : choisis-en trois.</p><div class="k-grille">${c.lot.pieces.map((o) => UI.caseObjet(o, { act: 'prendre', choisi: pris.has(o.id), mieux: J.mieux(s, o) })).join('')}</div>`; },
    pied: () => UI.btn(E().choix && E().choix.length === C.trio ? 'C’est choisi' : `Encore ${C.trio - (E().choix || []).length}`, { act: 'fermer', cls: 'k-btn--large k-btn--chaud', off: !E().choix || E().choix.length !== C.trio }),
    sortir() { const e = E(); if (e.choix && e.choix.length !== C.trio) e.choix = null; },
    actions: { prendre(d) { const e = E(), id = +d.id; if (e.choix.includes(id)) e.choix = e.choix.filter((x) => x !== id); else if (e.choix.length < C.trio) e.choix.push(id); else e.choix = [...e.choix.slice(1), id]; e.forme = null; } },
  });
  UI.feuille('cr-don', {
    titre: 'Un don, un seul', cls: 'cr-feuille',
    rendre(s, p) { const o = J.objet(s, p.id), d = s._don; if (!o || !d || d.id !== p.id) return UI.enTete('Un don') + UI.vide('etoile', 'Son don est gravé.'); return `${UI.enTete('Un don, un seul')}<p class="k-petit cr-mot">${UI.nomObjet(o)}, ${UI.txt(UI.genreQ(o))}.</p><div class="fr-dons" role="radiogroup">${d.dons.map((id) => `<button class="fr-don" role="radio" aria-checked="${(p.don || o.don) === id}" data-act="don" data-id="${id}" data-k="${id}">${UI.ico('don-' + id, 48)}<span><b>${UI.txt(D.dons[id].nom)}</b><small>${UI.txt(D.dons[id].texte)}</small></span></button>`).join('')}</div>`; },
    pied: (s, p) => UI.btn(`Graver ${UI.txt(D.dons[p.don || (J.objet(s, p.id) || {}).don || 'faim'].nom)}`, { act: 'graver', cls: 'k-btn--chaud k-btn--large' }),
    actions: { don(d) { derniere().don = d.id; }, graver(d, el) { const p = derniere(), o = J.objet(UI.s, p.id); if (UI.tente(K.choisirDon(UI.s, p.id, p.don || (o && o.don)), el, 'etoile')) UI.fermer(); } },
  });
  /* nourrir : juste assez pour le rang suivant, tout ce qui est en trop, ou à la carte */
  UI.feuille('cr-nourrir', {
    titre: 'Nourrir', cls: 'cr-feuille', entrer(s, p) { p.ids = K.repas(s, p.id, 2); p.mode = 'juste'; },
    rendre(s, p) {
      const o = K.objet(s, p.id), x = X[p.id]; if (!o) return UI.enTete('Nourrir') + UI.vide('arsenal', 'Elle n’est pas là.'); const l = K.nourriture(s), la = new Set(l.map((y) => y.id)); p.ids = p.ids.filter((id) => la.has(id)); const pris = new Set(p.ids), ess = l.filter((y) => pris.has(y.id)).reduce((a, y) => a + K.essence(y), 0), av = K.rang(o), ap = K.apresRepas(s, o, ess), b = K.besoin(ap.rang);
      return `${UI.enTete(`Nourrir ${UI.txt(x.nom)}`)}<div class="cr-repas">${UI.ico('embleme-' + p.id, 96)}<div><p class="cr-eveil"><b>Éveil ${av}${ap.rang > av ? `${UI.ico('droite', 16)}<em class="t-vert">${ap.rang}</em>` : ''}</b></p>${UI.rang(ap.rang, C.rangs)}${b ? UI.jauge(ap.ess / b, 'k-jauge--etoile', `${UI.n(Math.floor(ap.ess))}/${UI.n(b)}`) : ''}<p class="k-petit">+${UI.pct(C.force)} d’attaque par rang.</p></div></div>
        <div class="k-puces" role="group">${[['juste', 'Juste un rang'], ['trop', 'Tout le surplus'], ['rien', 'Rien']].map(([k, n]) => `<button class="k-puce" data-k="${k}" data-act="mode" data-m="${k}" aria-pressed="${p.mode === k}">${n}</button>`).join('')}</div>${l.length ? `<div class="k-grille">${l.map((y) => UI.caseObjet(y, { act: 'donner', choisi: pris.has(y.id), mieux: J.mieux(s, y) })).join('')}</div>` : UI.vide('sac', 'Aucune pièce libre à lui donner.')}`;
    },
    pied(s, p) { return UI.btn(p.ids.length ? `Donner ${pl(p.ids.length, 'pièce')}` : 'Choisis des pièces', { act: 'repas', off: !p.ids.length, cls: 'k-btn--chaud k-btn--large', d: { muet: '' } }); },
    actions: {
      mode(d) { const p = derniere(), s = UI.s; p.mode = d.m; p.ids = d.m === 'rien' ? [] : d.m === 'trop' ? K.nourriture(s, 2).map((o) => o.id) : K.repas(s, p.id, 2); }, donner(d) { const p = derniere(), id = +d.id; p.mode = ''; p.ids = p.ids.includes(id) ? p.ids.filter((x) => x !== id) : [...p.ids, id]; },
      async repas(d, el) {
        const s = UI.s, p = derniere(), chers = p.ids.map((id) => J.objet(s, id)).filter((o) => o && (o.q >= 3 || o.nom || J.mieux(s, o))); if (chers.length && !(await UI.demander({ titre: 'Lui donner aussi celles-là ?', texte: `${nommer(chers)}.`, oui: 'Donner', non: 'Garder', danger: true }))) return;
        const r = K.nourrir(s, p.id, p.ids); if (!UI.tente(r, el, 'fonte')) return; UI.vibre(20); if (r.rang > r.avant) { UI.fermerTout(); UI.son('etoile'); if (r.rang >= C.second && r.avant < C.second) annoncer(p.id, 'Elle s’éveille.', 'Sa signature revient plus vite.'); else if (r.rang >= C.rangs) annoncer(p.id, 'Éveil complet.', 'Sa signature frappe deux fois.'); else UI.avis(`${UI.txt(X[p.id].nom)} s’éveille : rang ${r.rang}.`, 'etoile'); } else { p.ids = K.repas(s, p.id, 2); p.mode = 'juste'; }
      },
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
