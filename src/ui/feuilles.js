/* Interface, feuilles d'un objet : fiche, renforcer, enchaîner, refonte, regraver, renommer, tri. Et la feuille « visite » : quelqu'un frappe à la porte. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, KIT = root.KIT, T = D.textes, Rf = D.regles.renfort, doc = root.document, NB = '\u00a0';

  // ================================================================== petits morceaux partagés
  const pieceDe = (s, p) => p.objet || J.objet(s, p.id), stat = (o) => D.emplacements[o.slot].stat, STAT = { atk: 'Attaque', def: 'Défense', pv: 'Vie' };
  
  const croix = () => `<button class="k-btn k-btn--nu fe-fermer" data-act="fermer" aria-label="Fermer">${KIT.ico('fermer')}</button>`;
  UI.croix = croix; UI.enTete = (t) => `<header class="fe-titre fe-titre--seul"><h2 class="k-titre">${t}</h2>${croix()}</header>`; // la même tête pour toutes les feuilles
  const perdue = () => `${croix()}${UI.vide('sac', 'Cette pièce n’est plus là. L’enclume, si.')}`;
  const raison = (t) => (t ? `<p class="fe-raison">${UI.ico('info', 16)}<span>${t}</span></p>` : '');
  const gros = (o) => o.q >= 2 || o.nom || o.don;                                                 // une belle pièce ne part pas sur un doigt qui glisse
  const apres = (ms, f) => setTimeout(f, ms), corps = (cls) => { const l = UI.app.querySelectorAll('.j-feuille:not(.sort) ' + cls); return l[l.length - 1] || null; };
  const minerai = (s, t, n) => `<span class="k-prix ${J.lire(s.minerai, t) < n ? 't-rouge' : ''}">${UI.ico(UI.icoMatiere('minerai', t), 24)}${UI.n(n)}</span>`;
  const chron = (c) => { const b = D.boss[J.zone(c.z).boss], n = !b ? 'un boss' : b.nom.includes(',') ? b.nom.split(',')[0] : /^L[ae] /.test(b.nom) ? b.nom.charAt(0).toLowerCase() + b.nom.slice(1) : (b.g === 'f' ? 'la ' : 'le ') + b.nom; return `A brisé ${n}, ${c.vie > 1 ? `vie ${c.vie}, ` : ''}jour ${c.jour}`; };
  function tete(o, sous) {
    const s = UI.s, porte = s.porte[o.slot] === o.id;
    return `<header class="k-fiche__tete fe-tete">${UI.vitrine(o)}<div>${UI.banniere(o.q, UI.txt(UI.genreQ(o)))}<h2 class="fe-nom r-${o.q}">${UI.nomObjet(o)}</h2><p>${UI.sousObjet(o)}${o.plus ? ` <b class="t-or">+${o.plus}</b>` : ''}</p>${o.vecu ? `<p class="k-petit fe-porte">${UI.ico('vecu', 16)}Vécu : +${o.vecu}${NB}%</p>` : ''}${sous || (porte ? `<p class="k-petit fe-porte">${UI.ico('porter', 16)}Portée par Ilan</p>` : '')}</div>${croix()}</header>`;
  }

  /* le bandeau « Annuler » : 8 s pour regretter une vente ou une fonte. Offert à tous : UI.regret('Vendue : 120 or') */
  let bandeau = null, finBandeau = 0;
  const range = () => { clearTimeout(finBandeau); if (bandeau) bandeau.remove(); bandeau = null; };
  UI.regret = (texte, ico = 'or') => {
    range(); if (!UI.s._annule) return; bandeau = UI.cree(`<div class="fe-regret k-plaque k-plaque--clous" role="status">${UI.ico(ico, 24)}<span class="k-suite">${texte}</span><button class="k-btn k-btn--petit">${UI.ico('annuler', 16)}<span>Annuler</span></button><i class="fe-regret__temps"></i></div>`);
    bandeau.querySelector('button').addEventListener('click', () => { const r = J.annuler(UI.s); range(); if (r.ok) UI.son('equiper'); else { UI.son('erreur'); UI.avis(r.raison === 'or' ? 'Trop tard : c’est déjà dépensé.' : UI.raison(r)); } UI.rendre(); }); UI.app.append(bandeau); finBandeau = setTimeout(range, 8000);
  };
  const vendu = (r) => { UI.regret(`${r.n > 1 ? `${UI.n(r.n)} pièces vendues` : 'Vendue'} : <b class="t-or">+${UI.n(r.or)}</b> or`, 'or'); }, fondu = (r) => { UI.regret(`${r.n > 1 ? `${UI.n(r.n)} pièces fondues` : 'Fondue'} : <b class="r-2">+${UI.n(r.eclats)}</b> ${r.eclats > 1 ? 'éclats' : 'éclat'}`, 'eclats'); };


  // ================================================================== la fiche
  function outils(s, o, meilleure) { // ce que l'on peut faire d'autre avec elle, dans l'ordre où l'on en a envie
    const a = J.acces(s), porte = s.porte[o.slot] === o.id, l = [], b = (act, ico, nom) => l.push(UI.btn(nom, { act, d: { id: o.id }, ico, cls: 'k-btn--pile', icoT: 24 }));
    if (!porte && !meilleure) b('porter', 'porter', 'Porter'); if (!porte && a.renfort) b('vers-renforcer', 'renforcer', 'Renforcer');
    if (o.emb) { b('vers-creuset', 'essence', 'Éveiller'); if (s.classe) b('retoucher', 'regraver', 'Retoucher'); return l; }
    if (s.classe) b('retoucher', 'attr-esprit', 'Retoucher'); if (o.q >= 4) b('vers-refonte', 'refondre', 'Refondre'); if (o.runes.length) b('vers-regraver', 'regraver', 'Regraver'); if (o.q >= 4) b('vers-renommer', 'renommer', 'Renommer'); return l;
  }
  UI.feuille('fiche', {
    titre: 'La pièce', cls: 'fe-fiche',
    entrer(s, p) { const o = pieceDe(s, p); if (o && o.neuf && !p.objet) J.regarder(s, o.id); if (o && s.porte[o.slot] !== o.id) UI.partage.heros = { essai: o }; },
    sortir() { UI.partage.heros = null; },
    rendre(s, p) {
      const o = pieceDe(s, p); if (!o) return perdue(); const lu = !!p.objet && !J.objet(s, o.id), porte = s.porte[o.slot] === o.id; let note = '';
      if (!porte && !lu && J.mieux(s, o)) { const an = J.objet(s, s.porte[o.slot]), n = an ? J.renfortTransmis(an, o) : 0; if (an && n > o.plus) note = `<p class="fe-note">${UI.ico('renforcer', 24)}<span>${n === an.plus ? `Porte-la : le <b class="t-or">+${n}</b> passe sur elle.` : `Porte-la : ton +${an.plus} passe sur elle, moins deux. Métal neuf, <b class="t-or">+${n}</b>.`}</span></p>`; }
      const l = o.chronique || [], hist = l.length ? `<ul class="fe-chronique">${l.slice(-2).reverse().map((c) => `<li>${UI.ico('crane', 16)}<span>${UI.txt(chron(c))}</span></li>`).join('')}</ul>` : '';
      const mieux = !lu && !porte && J.mieux(s, o), ou = lu ? [] : porte ? [] : outils(s, o, mieux), qui = !lu && !porte && !mieux && UI.pourQui ? UI.pourQui(s, o) : [];
      const pour = qui.length ? `<section class="fe-pour" data-k="pour"><h3>Elle irait bien à</h3><div>${qui.map((x) => `<button data-act="donner-a" data-id="${x.id}" data-i="${x.i}" data-o="${o.id}" data-k="${x.id}">${UI.recrue(x.id, 56, { s, envie: x.reve })}<b>${UI.nomRecrue(x.id)}</b>${UI.ecart(Math.round(x.gain))}</button>`).join('')}</div></section>` : '';
      return tete(o) + UI.statsObjet(o) + note + UI.detailObjet(o, { sertir: !lu }) + UI.pouvoirsObjet(o) + (!lu && !porte && !o.emb ? `<section class="fe-usages" data-k="us"><h3>À quoi sert-elle ?</h3>${UI.usages(o) || '<p class="k-petit">À faire de l’or, ou des éclats.</p>'}</section>` : '') + pour + hist + (ou.length ? `<div class="fe-outils">${ou.join('')}</div>` : '');
    },
    pied(s, p) {
      const o = J.objet(s, pieceDe(s, p) && pieceDe(s, p).id); if (!o || (p.objet && o !== p.objet)) return '';
      const a = J.acces(s), porte = s.porte[o.slot] === o.id, mieux = !porte && J.mieux(s, o), long = gros(o) ? 700 : null, l = [], b = (t, x) => l.push(UI.btn(t, Object.assign({ d: { id: o.id }, cls: 'k-btn--pile' }, x)));
      if (porte) l.push(...outils(s, o, false)); else if (!o.emb) {
        if (mieux || long || o.verrou) b(`+${UI.n(J.prix(s, o))}`, { act: 'vendre', ico: 'vendre', maintien: long, off: o.verrou, aria: `Vendre ${UI.n(J.prix(s, o))} or`, sous: 'Vendre' }); b(`+${UI.n(J.valeurEclats(o))}`, { act: 'fondre', ico: 'fondre', maintien: long, off: o.verrou, aria: `Fondre pour ${J.valeurEclats(o)} éclats`, sous: 'Fondre' });
        b(o.verrou ? 'Libérer' : 'Garder', { act: 'verrou', ico: o.verrou ? 'cadenas' : 'verrou', aria: o.verrou ? 'Ôter le verrou' : 'Verrouiller', cls: 'k-btn--pile' + (o.verrou ? ' fe-actif' : '') });
      }
      const vend = !porte && !mieux && !long && !o.verrou && !o.emb, grand = mieux ? UI.btn('Porter', { act: 'porter', d: { id: o.id }, cls: 'k-btn--chaud fe-main' }) : porte ? (a.renfort ? UI.btn('Renforcer', { act: 'vers-renforcer', d: { id: o.id }, cls: 'k-btn--chaud fe-main' }) : '') : vend ? UI.btn(`Vendre<small>${UI.ico('or', 16)}+${UI.n(J.prix(s, o))}</small>`, { act: 'vendre', d: { id: o.id }, cls: 'k-btn--chaud fe-main' }) : ''; // moins bonne que la portée : ordinaire, on la vend ; belle pièce, à toi de voir
      return (long && !porte && !o.verrou && !o.emb ? `<p class="fe-raison">${UI.ico('info', 16)}<span>Belle pièce : garde le doigt pour la vendre ou la fondre.</span></p>` : o.verrou ? raison('Sous verrou : ni vendue, ni fondue, ni livrée.') : '') + (l.length || grand ? `<div class="fe-actions">${l.join('')}${grand}</div>` : '');
    },
    actions: {
      porter(d, el) { const s = UI.s; if (!UI.tente(J.porter(s, +d.id), el)) return; UI.partage.heros = null; apres(60, () => { const v = corps('.k-vitrine'); if (v) { KIT.etincelles(v, { n: 22 }); v.classList.remove('fe-pose'); void v.offsetWidth; v.classList.add('fe-pose'); } }); },
      vendre(d, el) { const r = J.vendre(UI.s, [+d.id]); if (!UI.tente(r.ok ? r : { raison: 'objet' }, el)) return; UI.fermer(); vendu(r); },
      fondre(d, el) { const r = J.fondre(UI.s, [+d.id]); if (!UI.tente(r.ok ? r : { raison: 'objet' }, el)) return; UI.fermer(); fondu(r); },
      verrou(d) { J.verrouiller(UI.s, +d.id); },
      'vers-renforcer': (d) => UI.ouvrir('renforcer', { id: +d.id }), 'vers-refonte': (d) => UI.ouvrir('refonte', { id: +d.id }), 'vers-regraver': (d) => UI.ouvrir('regraver', { id: +d.id }), 'vers-renommer': (d) => UI.ouvrir('renommer', { id: +d.id }),
      'vers-creuset'(d) { const o = J.objet(UI.s, +d.id); UI.fermerTout(); UI.aller('forge', 'creuset', { arme: o && o.emb }); },
    },
  });

  // ================================================================== renforcer
  let bilan = null;                                                                               // ce que le dernier coup a donné : { id, avant, plus, reussi, protege, n, or, t }
  UI.ecouter((e) => { if (e.type === 'renfort' && !(bilan && bilan.n && Date.now() - bilan.t < 1500)) bilan = { id: e.objet.id, avant: e.avant, plus: e.plus, reussi: e.reussi, protege: e.protege, t: Date.now() }; });
  const manque = (s, o, protege) => { const c = J.renfort.cout(s, o), mi = J.lire(s.minerai, o.t); return !s.dette.etabli ? { raison: 'ferme' } : o.plus >= Rf.max ? { raison: 'max' } : s.or < c.or ? { raison: 'or', manque: c.or - s.or } : mi < c.minerai ? { raison: 'minerai', manque: c.minerai - mi } : protege && J.renfort.perd(o) && s.eclats < c.eclats ? { raison: 'eclats' } : null; };
  UI.manqueRenfort = manque;                                                                      // le mode « renfort » s'en sert pour proposer le coup suivant
  const echelle = (o, cible) => `<ol class="fe-echelle" aria-label="Renfort +${o.plus} sur 10">${Array.from({ length: Rf.max }, (_, i) => { const n = i + 1; return `<li class="${n <= o.plus ? 'is-faite' : n === cible ? 'is-encours' : ''}${n === Rf.palier ? ' is-palier' : ''}"><b>${n}</b></li>`; }).join('')}</ol>`;
  const motBilan = (b) => (b.n ? `<b class="${b.plus > b.avant ? 't-vert' : 't-rouge'}">${b.n} coup${b.n > 1 ? 's' : ''} : +${b.avant} → +${b.plus}.</b> ${UI.n(b.or)} or de sueur.`
    : b.reussi ? '<b class="t-vert">Ça a pris.</b> Elle tinte plus clair.' : b.protege ? '<b class="t-or">Elle grince</b>, mais les éclats ont tenu.' : b.plus < b.avant ? `<b class="t-rouge">Elle grince.</b> +${b.avant} redevient +${b.plus}.` : '<b class="t-rouge">Elle grince.</b> Rien de perdu, sauf le prix.');
  UI.feuille('renforcer', {
    titre: 'Renforcer', cls: 'fe-renforcer',
    rendre(s, p) {
      const o = pieceDe(s, p); if (!o) return perdue(); const b = bilan && bilan.id === o.id && Date.now() - bilan.t < 12000 ? bilan : null, max = o.plus >= Rf.max, k = stat(o), v = J.stat(s, o), suite = v * (1 + D.regles.plusStat * (o.plus + 1)) / (1 + D.regles.plusStat * o.plus);
      const haut = `<header class="k-fiche__tete fe-tete${b ? (b.plus > b.avant ? ' fe-flambe' : b.reussi === false ? ' fe-grince' : '') : ''}" data-k="t${b ? b.t : 0}">${UI.vitrine(o)}<div><h2 class="fe-nom r-${o.q}">${UI.nomObjet(o)}</h2><p class="fe-saut"><span class="k-grand">+${o.plus}</span>${max ? '' : `${KIT.ico('chevron-d')}<b class="k-grand fe-but">+${o.plus + 1}</b>`}</p>
        <p class="fe-gain">${UI.ico(k, 16)}${STAT[k]} ${UI.n(v)}${max ? '' : ` → <b class="t-vert">${UI.n(suite)}</b>`}</p></div>${croix()}</header>`;
      const mot = b ? `<p class="fe-bilan" role="status">${motBilan(b)}</p>` : '';
      if (max) return haut + echelle(o, 0) + mot + `<p class="fe-note">${UI.ico('oeuvre', 24)}<span>+10. Plus rien à lui apprendre. Regarde-la briller, c’est tout.</span></p>`;
      const c = J.renfort.chance(s, o), perd = J.renfort.perd(o), prot = perd && p.protege, cout = J.renfort.cout(s, o), pc = Math.round(c * 100);
      const risque = prot ? `<span class="t-vert">Protégée : au pire, elle reste à +${o.plus}.</span>` : perd ? `<span class="t-rouge">Un échec la ramène à +${o.plus - 1}.</span>` : o.plus === Rf.palier ? 'À +5, c’est acquis : un échec ne coûte que le prix.' : c >= 1 ? 'Celui-là, personne ne le rate.' : 'Un échec ne coûte que le prix.';
      return haut + echelle(o, o.plus + 1) + mot + `<div class="fe-chance"><p><b class="k-grand">${pc}${NB}%</b><span>de chances</span>${o.echecs ? `<span class="fe-acharne">Acharnement<small class="t-vert">+${Math.round(o.echecs * Rf.acharnement * 100)}${NB}%</small></span>` : ''}</p>
        <div class="k-chances__barre" role="img" aria-label="${pc} % de chances"><i class="fe-sur" style="--p:${pc}"></i>${pc < 100 ? `<i class="fe-rate" style="--p:${100 - pc}"></i>` : ''}</div></div>
        <p class="fe-risque">${UI.ico(prot ? 'protege' : perd ? 'baisse' : 'coche', 16)}<span>${risque}</span></p>${perd ? UI.bascule(`Protéger avec ${UI.prix({ eclats: cout.eclats })}`, prot, { act: 'proteger', off: !prot && s.eclats < cout.eclats, cls: 'fe-protege' }) : ''}`;
    },
    pied(s, p) {
      const o = pieceDe(s, p); if (!o || o.plus >= Rf.max) return ''; const m = manque(s, o, p.protege), c = J.renfort.cout(s, o), l = [];
      if (m && m.raison === 'minerai' && J.acces(s).mine) l.push(UI.btn('À la mine', { act: 'aller', d: { lieu: 'mine' }, ico: 'nav-mine', cls: 'k-btn--pile' })); else if (o.plus < Rf.max - 1) l.push(UI.btn('Jusqu’à…', { act: 'enchainer', d: { id: o.id }, ico: 'serie', cls: 'k-btn--pile', off: !!m })); if (s.coups > 0) l.push(UI.btn(`Sort ×${s.coups}`, { act: 'sort', d: { id: o.id }, ico: 'coupdusort', cls: 'k-btn--pile', maintien: 700, off: !!manque(s, o), aria: `Coup du sort, réussite sûre, ${s.coups} en réserve` }));
      return `${m ? raison(UI.raison(m)) : s.coups > 0 ? raison('Coup du sort : garde le doigt, ça réussit. Point.') : ''}<div class="fe-prix">${UI.prix({ or: c.or })}${minerai(s, o.t, c.minerai)}${p.protege && J.renfort.perd(o) ? UI.prix({ eclats: c.eclats }) : ''}</div><div class="fe-actions">${l.join('')}${UI.btn('Renforcer', { act: 'renforcer', d: { id: o.id }, cls: 'k-btn--chaud k-btn--forge fe-main', off: !!m })}</div>`;
    },
    actions: {
      proteger(d, el, ev, p = haute()) { p.protege = !p.protege; },
      renforcer(d, el) { const p = haute(), prot = !!p.protege; bilan = null; if (UI.modes.renfort) { UI.entrer('renfort', { id: +d.id, protege: prot }); return; } UI.tente(J.renfort.faire(UI.s, +d.id, { protege: prot }), el, 'frappe'); },
      sort(d, el) { const r = J.renfort.faire(UI.s, +d.id, { forcer: true }); if (UI.tente(r, el, 'reussite')) apres(60, () => { const v = corps('.k-vitrine'); if (v) KIT.etincelles(v, { n: 30 }); }); },
      enchainer(d) { UI.ouvrir('enchainer', { id: +d.id }); },
    },
  });
  const haute = () => { const l = UI.etat.feuilles; return l.length ? l[l.length - 1].params : {}; };

  /* ce que coûterait « jusqu'à +N » : on rejoue 200 fois, à part, et on fait la moyenne */
  const devis = new Map();
  function estimer(s, o, cible) {
    const cle = [o.t, o.plus, o.echecs, cible].join(), deja = devis.get(cle); if (deja) return deja; const al = J.rng(7), x = { t: o.t, plus: 0, echecs: 0 }; let or = 0, mi = 0, n = 0, N = 200;
    for (let k = 0; k < N; k++) { x.plus = o.plus; x.echecs = o.echecs; for (let g = 0; x.plus < cible && g < 200; g++) { const c = J.renfort.cout(s, x); or += c.or; mi += c.minerai; n++; if (al() < J.renfort.chance(s, x)) { x.plus++; x.echecs = 0; } else { x.echecs++; if (J.renfort.perd(x)) x.plus--; } } }
    const r = { or: or / N, minerai: Math.ceil(mi / N), n: Math.max(1, Math.round(n / N)) }; if (devis.size > 80) devis.clear(); devis.set(cle, r); return r;
  }
  const plafond = (s, e) => Math.min(s.or, Math.ceil(e.or * 1.6));
  UI.feuille('enchainer', {
    titre: 'Jusqu’à +N',
    entrer(s, p) { const o = J.objet(s, p.id); if (!o) return; let c = o.plus + 1; for (let n = o.plus + 1; n <= Rf.max; n++) { const e = estimer(s, o, n); if (e.or <= s.or && e.minerai <= J.lire(s.minerai, o.t) && (n <= Rf.palier || n === o.plus + 1)) c = n; } p.cible = c; },
    rendre(s, p) {
      const o = J.objet(s, p.id); if (!o) return perdue(); const e = estimer(s, o, p.cible), mi = J.lire(s.minerai, o.t), l = []; for (let n = o.plus + 1; n <= Rf.max; n++) l.push(`<button class="k-puce" data-act="cible" data-n="${n}" aria-pressed="${n === p.cible}">+${n}</button>`);
      return `<header class="fe-titre"><h2 class="k-titre">Jusqu’à +${p.cible}</h2>${croix()}</header><div class="k-puces fe-cibles" role="group" aria-label="Viser">${l.join('')}</div>
        <ul class="fe-devis"><li>${UI.ico('marteau', 24)}<span>Coups, à peu près</span><b>${UI.n(e.n)}</b></li><li>${UI.ico('or', 24)}<span>Or</span><b class="${s.or < e.or ? 't-rouge' : ''}">${UI.n(e.or)}</b></li><li>${UI.ico(UI.icoMatiere('minerai', o.t), 24)}<span>Minerai<small>${UI.n(mi)} en réserve</small></span><b class="${mi < e.minerai ? 't-rouge' : ''}">${UI.n(e.minerai)}</b></li></ul>
        <p class="fe-risque">${UI.ico('info', 16)}<span>D’une traite, et sans protection. Ça s’arrête à ${UI.n(plafond(s, e))} or.</span></p>`;
    },
    pied(s, p) { const o = J.objet(s, p.id); if (!o) return ''; const m = manque(s, o); return raison(m ? UI.raison(m) : '') + UI.btn(`Marteler jusqu’à +${p.cible}`, { act: 'marteler', cls: 'k-btn--chaud k-btn--large', off: !!m }); },
    actions: {
      cible(d) { haute().cible = +d.n; },
      marteler(d, el) { const s = UI.s, p = haute(), o = J.objet(s, p.id), r = J.renfort.jusqua(s, p.id, p.cible, plafond(s, estimer(s, o, p.cible))); if (!UI.tente(r.ok ? r : r.raison ? r : { raison: 'or', manque: 1 }, el, r.plus > r.avant ? 'reussite' : 'echec')) return; bilan = { id: p.id, avant: r.avant, plus: r.plus, n: r.n, or: r.depense, t: Date.now() }; UI.fermer(); apres(80, () => { const v = corps('.k-vitrine'); if (v && r.plus > r.avant) KIT.etincelles(v, { n: 30 }); }); },
    },
  });

  // ================================================================== refondre dans le métal suivant
  UI.feuille('refonte', {
    titre: 'Refondre',
    rendre(s, p) {
      const o = J.objet(s, p.id); if (!o) return perdue(); const k = stat(o);
      if (p.fait) return tete(o, `<p class="k-petit">${UI.ico(k, 16)}${STAT[k]} ${UI.n(p.fait)} → <b class="t-vert">${UI.n(J.stat(s, o))}</b></p>`) + `<p class="fe-note">${UI.ico('refondre', 24)}<span>Même nom, même caractère, meilleur métal. Elle fait semblant de ne pas te reconnaître.</span></p>`;
      const n = Object.assign({}, o, { t: o.t + 1, plus: Math.max(0, o.plus - Rf.transmission) }), c = J.refonte.cout(o), z = c.t - 1, carte = (x, t) => `<figure>${UI.vitrine(x, 64)}<figcaption>${UI.txt(J.metal(x.t).nom)}<b class="k-nombre ${t}">${UI.n(J.stat(s, x))}</b></figcaption></figure>`;
      return `<header class="fe-titre"><h2 class="k-titre r-${o.q}">${UI.nomObjet(o)}</h2>${croix()}</header><div class="fe-passage">${carte(o, '')}<span class="fe-fleche">${KIT.ico('chevron-d')}</span>${carte(n, J.stat(s, n) >= J.stat(s, o) ? 't-vert' : 't-rouge')}</div>
        <p class="k-petit fe-centre">Elle garde son nom, son don et ses runes.${o.plus ? ` Le +${o.plus} devient +${n.plus}.` : ''}</p><ul class="k-besoins fe-besoins">${UI.besoin('minerai', c.t, J.lire(s.minerai, c.t), c.minerai)}${UI.besoin('composant', z, J.lire(s.composants, z), c.composants)}${UI.besoin('noyau', z, J.lire(s.noyaux, z), c.noyaux)}</ul>`;
    },
    pied(s, p) { const o = J.objet(s, p.id); if (!o) return ''; if (p.fait) return UI.btn('Admirer', { act: 'fermer', cls: 'k-btn--large' }); const r = J.refonte.peut(s, o); return raison(r.ok ? '' : UI.raison(r)) + UI.btn('Refondre', { act: 'refondre', d: { id: o.id }, cls: 'k-btn--chaud k-btn--forge k-btn--large', off: !r.ok, maintien: r.ok ? 900 : null }); },
    actions: { refondre(d, el) { const s = UI.s, o = J.objet(s, +d.id), av = J.stat(s, o); if (!UI.tente(J.refonte.faire(s, +d.id), el, 'fonte')) return; haute().fait = av; UI.vibre(60); apres(80, () => { const v = corps('.k-vitrine'); if (v) KIT.etincelles(v, { n: 40 }); }); } },
  });

  // ================================================================== regraver une rune
  const rune = (r) => `${UI.txt(D.runes[r.id].nom)}${NB}${'I'.repeat(r.rang)}`;
  const face = (r, titre, cls) => `<figure class="fe-face k-plaque k-plaque--tole ${cls}"><small>${titre}</small>${UI.ico('rune-' + r.id, 48)}<b class="q-${r.rang + 1}">${rune(r)}</b><p>${UI.texteRune(r)}</p></figure>`;
  UI.feuille('regraver', {
    titre: 'Regraver',
    entrer(s, p) { p.i = s.grave && s.grave.id === p.id ? s.grave.i : 0; },
    rendre(s, p) {
      const o = J.objet(s, p.id); if (!o || !o.runes.length) return perdue(); const g = s.grave && s.grave.id === o.id ? s.grave : null; p.i = Math.min(p.i, o.runes.length - 1);
      const haut = `<header class="fe-titre"><h2 class="k-titre">${g ? 'Laquelle ?' : 'Regraver'}</h2><p class="k-petit">${UI.nomObjet(o)}</p>${croix()}</header>`;
      if (g) return haut + `<div class="fe-faces" data-k="g${g.rune.id}${g.rune.rang}">${face(o.runes[g.i], 'L’ancienne', '')}<span class="fe-fleche">${KIT.ico('chevron-d')}</span>${face(g.rune, 'La nouvelle', 'is-neuve')}</div><p class="k-petit fe-centre">L’ancienne n’a pas bougé. Prends ton temps.</p>`;
      const l = Object.keys(D.runes).filter((k) => D.runes[k].sur.includes(o.slot) && !o.runes.some((r) => r.id === k));
      return haut + `<div class="k-pile fe-runes" role="radiogroup" aria-label="Rune à changer">${o.runes.map((r, i) => `<button class="fe-rune k-plaque k-plaque--tole" role="radio" aria-checked="${i === p.i}" data-act="rune" data-i="${i}">${UI.ico('rune-' + r.id, 32)}<span><b class="q-${r.rang + 1}">${rune(r)}</b><small>${UI.texteRune(r)}</small></span></button>`).join('')}</div>
        <div class="fe-tirage"><small>Elle peut devenir, au hasard</small><p>${l.map((k) => UI.ico('rune-' + k, 24)).join('')}</p></div>`;
    },
    pied(s, p) {
      const o = J.objet(s, p.id); if (!o || !o.runes.length) return ''; if (s.grave && s.grave.id === o.id) return `<div class="fe-actions fe-actions--2">${UI.btn('Garder l’ancienne', { act: 'garder' })}${UI.btn('Prendre', { act: 'prendre', cls: 'k-btn--chaud' })}</div>`;
      const c = J.regraver.cout(o), non = s.eclats < c; return raison(non ? UI.raison({ raison: 'eclats' }) : '') + `<div class="fe-actions"><span class="k-socle"><small>Prix</small>${UI.prix({ eclats: c })}</span>${UI.btn('Regraver', { act: 'graver', d: { id: o.id }, cls: 'k-btn--chaud k-btn--forge fe-main', off: non })}</div>`;
    },
    actions: {
      rune(d) { haute().i = +d.i; }, garder() { J.regraver.garder(UI.s, false); }, prendre(d, el) { if (UI.tente(J.regraver.garder(UI.s, true), el, 'equiper')) apres(80, () => { const v = corps('.fe-rune[aria-checked=true]'); if (v) KIT.etincelles(v); }); },
      graver(d, el) { if (UI.tente(J.regraver.essayer(UI.s, +d.id, haute().i), el, 'fonte')) apres(80, () => { const v = corps('.is-neuve'); if (v) KIT.etincelles(v, { n: 24, couleurs: ['#e0b4ff', '#b06bff', '#ffffff'] }); }); },
    },
  });

  // ================================================================== renommer
  UI.feuille('renommer', {
    titre: 'Renommer', entrer(s, p) { const o = J.objet(s, p.id); p.nom = p.depart = o ? J.nomObjet(o) : ''; },
    rendre(s, p) { const o = J.objet(s, p.id); if (!o) return perdue(); return `<header class="fe-titre"><h2 class="k-titre">Son nom</h2>${croix()}</header><div class="fe-bapteme">${UI.vitrine(o, 64)}<label class="k-champ k-suite"><span>${UI.sousObjet(o)}</span><input type="text" maxlength="18" value="${UI.esc(p.depart)}" data-saisie="ecrire" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="done" aria-label="Nom de la pièce"></label></div>
      <p class="fe-apercu r-${o.q}">${UI.txt(p.nom.trim() || '…')}</p>`; },
    pied(s, p) { const o = J.objet(s, p.id); if (!o) return ''; const vide = !p.nom.trim(); return raison(vide ? UI.raison({ raison: 'nom' }) : '') + `<div class="fe-actions fe-actions--2">${UI.btn('Une idée ?', { act: 'idee', d: { id: o.id }, cls: 'fe-idee' })}${UI.btn('Graver', { act: 'nommer', d: { id: o.id }, cls: 'k-btn--chaud', off: vide })}</div>`; },
    actions: {
      ecrire(d) { haute().nom = d.valeur.slice(0, 18); }, idee(d) { const s = UI.s, o = J.objet(s, +d.id), n = J.forge.nomNeuf ? J.forge.nomNeuf(s, o.slot) : ''; if (!n) return; haute().nom = n; const c = corps('input'); if (c) c.value = n; },
      nommer(d, el) { if (UI.tente(J.forge.nommer(UI.s, +d.id, haute().nom), el, 'q4')) UI.fermer(); },
    },
  });

  // ================================================================== le tri du sac
  /* la pièce que chaque commande attend : la moins chère qui convient. Un tri ne la jette pas. */
  UI.promises = (s) => { const r = new Set(); for (const c of s.commandes || []) { const l = s.objets.filter((o) => !r.has(o.id) && J.libre(s, o) && J.commandes.convient(s, c, o)).sort((a, b) => J.prix(s, a) - J.prix(s, b)); if (l[0]) r.add(l[0].id); } return r; };
  const lot = (s, p) => { const c = `${p.q}|${s.commandes.map((x) => x.id)}|${s.objets.length}|${s.prochain}|${JSON.stringify(s.porte)}|${s.objets.filter((o) => o.verrou).length}`; if (p.cle !== c) { p.cle = c; const promis = UI.promises(s); p.liste = J.surplus(s, p.q).filter((id) => !promis.has(id)).map((id) => J.objet(s, id)).sort((a, b) => a.q - b.q || a.t - b.t); } return p.liste; };
  const QTRI = [['Normal', 0], ['Rare', 1], ['Épique', 2], ['Unique', 3]];
  UI.feuille('tri', {
    titre: 'Trier le sac', cls: 'fe-tri',
    entrer(s, p) { p.garde = {}; p.q = UI.etat.triQ != null ? UI.etat.triQ : 1; const m = Math.max(1, ...s.objets.map((o) => o.q)); p.max = Math.min(3, m); if (p.q > p.max) p.q = p.max; },
    rendre(s, p) {
      const l = lot(s, p), a = J.acces(s);
      return `<header class="fe-titre"><h2 class="k-titre">Faire de la place</h2><p class="k-petit">Rien de porté, de meilleur, ni de promis à un client.</p>${croix()}</header><div class="k-puces fe-qualites" role="group" aria-label="Jusqu’à quelle qualité">${QTRI.filter(([, q]) => q <= p.max).map(([n, q]) => `<button class="k-puce" data-act="qualite" data-q="${q}" aria-pressed="${q === p.q}">${q ? '≤ ' : ''}${n}</button>`).join('')}</div>
        ${l.length ? `<div class="k-grille fe-lot">${l.map((o) => UI.caseObjet(o, { act: 'epargner' }).replace('class="k-case"', `class="k-case${p.garde[o.id] ? ' is-garde' : ''}"`).replace('</button>', p.garde[o.id] ? '<span class="k-case__porte">garde</span></button>' : '</button>')).join('')}</div><p class="k-petit fe-centre">Touche une pièce pour l’épargner.</p>` : UI.vide('sac', 'Rien à jeter. Ton sac est mieux rangé que ta forge.')}
        ${a.serie ? `<div class="fe-auto"><p>${UI.ico('serie', 24)}<span>Dans les séries, vendre d’office</span></p><div class="k-puces" role="group" aria-label="Vente automatique des séries">${[['Rien', -1], ['Normal', 0], ['≤ Rare', 1], ['≤ Épique', 2]].map(([n, q]) => `<button class="k-puce" data-act="auto" data-q="${q}" aria-pressed="${s.options.venteAuto === q}">${n}</button>`).join('')}</div></div>` : ''}`;
    },
    pied(s, p) {
      const l = lot(s, p).filter((o) => !p.garde[o.id]); if (!l.length) return ''; let or = 0, ec = 0; for (const o of l) { or += J.prix(s, o); ec += J.valeurEclats(o); } const long = l.some(gros) ? 700 : null;
      return (long ? raison('Il y a de belles pièces dans le tas : garde le doigt.') : '') + `<div class="fe-actions fe-actions--2">${UI.btn(`Fondre ${l.length}`, { act: 'tout-fondre', sous: `+${UI.n(ec)} éclats`, ico: 'fondre', maintien: long })}${UI.btn(`Vendre ${l.length}`, { act: 'tout-vendre', cls: 'k-btn--chaud', sous: `+${UI.n(or)} or`, maintien: long })}</div>`;
    },
    actions: {
      qualite(d) { haute().q = UI.etat.triQ = +d.q; }, auto(d) { UI.s.options.venteAuto = +d.q; }, epargner(d) { const g = haute().garde; g[d.id] = !g[d.id]; },
      'tout-vendre'(d, el) { const s = UI.s, p = haute(), r = J.vendre(s, lot(s, p).filter((o) => !p.garde[o.id]).map((o) => o.id)); if (UI.tente(r.ok ? r : { raison: 'rien' }, el)) { UI.fermer(); vendu(r); } },
      'tout-fondre'(d, el) { const s = UI.s, p = haute(), r = J.fondre(s, lot(s, p).filter((o) => !p.garde[o.id]).map((o) => o.id)); if (UI.tente(r.ok ? r : { raison: 'rien' }, el)) { UI.fermer(); fondu(r); } },
    },
  });

  // ================================================================== la visite
  // Les gens de passage ont leur allure dans les textes : on la prête au dessinateur de portraits.
  if (D.allures) for (const id in T.visites) if (typeof T.visites[id].qui === 'object') D.allures['visite-' + id] = T.visites[id].qui;
  const HUMAIN = (id) => { const q = T.visites[id].qui; return typeof q === 'object' ? 'visite-' + id : D.allures && D.allures[q] ? q : null; };

  /* Ce qui n'est pas quelqu'un : dessiné ici, avec le crayon du jeu, une fois pour toutes. 96 pixels d'art. */
  const IMAGES = {};
  const DESSINS = {
    chat(P, R, calin) { // assis sur l'enclume, comme un client déçu
      R.anvil(P, R.xf(0, 0, 0, 1.7)); P.use(R.xf(0, -34, 0, .92));
      P.begin(2).limb(12, -4, 4, 25, -3, 3.4).limb(25, -3, 3.4, 31, -13, 3).limb(31, -13, 3, 27, -21, 2.6).commit('dark', { bias: -.06 }); P.begin(4).ball(0, -14, 15, 15).ball(0, -25, 10.5, 12).commit('dark');
      for (const k of [-1, 1]) P.begin(1).limb(k * 5, -14, 4, k * 5.4, -3, 3.6).ball(k * 6, -2.4, 5, 3).commit('dark', { bias: .08, shadow: [0, 1, .3] });
      P.begin(2).ball(0, -42, 15, 12).poly([[-14, -44], [-15, -61], [-3, -52]], { bevel: 3 }).poly([[14, -44], [15, -61], [3, -52]], { bevel: 3 }).commit('dark', { bias: .04, shadow: [0, 2, .3] }); for (const k of [-1, 1]) P.begin().poly([[k * 11.4, -48], [k * 12.6, -56], [k * 6.4, -51.6]], { bevel: 1.4 }).commit('scar', { bias: -.2 });
      if (calin) for (const k of [-1, 1]) P.path([[k * 10.4, -42], [k * 7, -44.4], [k * 3.4, -42]], 'eyeA', .6); else for (const k of [-1, 1]) { P.begin().ball(k * 6.8, -43, 4.4, 3.8).commit('eyeA', { glow: .5 }); P.line(k * 6.8, -46, k * 6.8, -40.4, 'ink', 0); P.line(k * 6.8 + 1, -45, k * 6.8 + 1, -41, 'ink', 0); }
      P.begin(1).ball(-2.6, -36, 3.4, 2.6).ball(2.6, -36, 3.4, 2.6).commit('dark', { bias: .16 }); P.stamp(['aaa', '.a.'], -1, -39, { a: ['scar', .8] }); for (const k of [-1, 1]) for (const d of [-1, 1.6]) P.line(k * 6, -36.6 + d * .4, k * 17, -37 + d * 1.6, 'ash', .8);
    },
    taupe(P, R, plein) { // elle sort du plancher, les joues pleines. plein : 3 à 0
      const u = plein / 3; P.begin(4).ball(0, -24, 23, 30).ball(0, -46, 17, 17).commit('leather', { bias: -.24 }); P.begin(3).ball(-15 - 5 * u, -40, 7 + 9 * u, 6 + 8 * u).ball(15 + 5 * u, -40, 7 + 9 * u, 6 + 8 * u).commit('leather', { bias: -.12, shadow: [0, 2, .3] });
      P.begin(3).ball(0, -44, 11, 8).limb(0, -48, 7, 0, -57, 5).commit('leather', { bias: .06 }); P.begin().ball(0, -60, 5.4, 4.4).commit('scar', { bias: .16 }); P.dot(-2, -62, 'fang', .9); for (const k of [-1, 1]) { P.begin().ball(k * 10.4, -52, 3.4, 3.6).commit('ink'); P.stamp(['aa', 'a.'], k * 10.4 - 2, -54, { a: ['fang', .95] }); P.path([[k * 7, -57.4], [k * 11, -58.6], [k * 14, -57]], 'leather', .02); P.line(k * 5, -46, k * 13, -45, 'ash', .7); }
      if (plein) for (const [x, y, m] of [[-23, -47, 'm0'], [22, -45, 'm1'], [-19, -33, 'm1'], [19, -34, 'm0']]) P.begin().poly([[x - 3, y], [x, y - 3], [x + 3, y - 1], [x + 1, y + 3]], { bevel: 1.4 }).commit(m, { bias: .1 }); P.begin().poly([[-5, -39], [5, -39], [3, -35], [-3, -35]]).commit('maw'); P.stamp(['aa', 'aa', 'aa'], -1, -39, { a: ['fang', .8] });
      for (const [x, y, r] of [[-46, -10, .3], [-20, -7, -.2], [6, -8, .16], [28, -10, -.3]]) P.begin().poly([[x, y], [x + 22, y - 1 + r * 8], [x + 24, y + 9], [x - 2, y + 9]], { bevel: 1.6 }).commit('wood', { bias: r * .3, shadow: [0, -1, .3] }); P.begin().poly([[-48, -1], [48, -1], [48, 6], [-48, 6]], { bevel: 1 }).commit('wood', { bias: -.16 });
      for (const k of [-1, 1]) { P.begin(1).ball(k * 27, -14, 9, 6).commit('scar', { bias: -.02, shadow: [0, 2, .4] }); for (const d of [-6, -2, 2, 6]) P.begin().limb(k * 27 + d, -12, 1.8, k * 27 + d * 1.2, -5, .7).commit('fang'); }
    },
    etoile(P, R) { // tombée par la cheminée, dans l'âtre
      P.begin().poly([[-46, 2], [-46, -58], [-34, -76], [0, -84], [34, -76], [46, -58], [46, 2]], { bevel: 6 }).commit('brick', { tex: (x, y) => (Math.abs(((y % 9) + 9) % 9) < 1 || Math.abs(((x + (Math.floor(y / 9) & 1) * 8) % 16 + 16) % 16) < 1 ? -.3 : 0) }); P.begin().poly([[-34, 2], [-34, -52], [-22, -66], [0, -70], [22, -66], [34, -52], [34, 2]], { bevel: 1 }).commit('coal', { bias: -.2 });
      for (let i = 0; i < 9; i++) P.begin().ball(-28 + i * 7, -1 - (i % 3) * 2, 5, 4).commit(i % 3 === 1 ? 'hot' : 'coal', { bias: i % 3 === 1 ? -.3 : .1, glow: i % 3 === 1 ? .3 : 0 });
      const branche = (R1, R2, n, d) => Array.from({ length: n * 2 }, (_, i) => { const a = i / n * Math.PI - Math.PI / 2 + d, r = i & 1 ? R2 : R1; return [Math.cos(a) * r, -34 + Math.sin(a) * r]; }); P.begin().poly(branche(19, 6, 4, Math.PI / 4), { bevel: 4 }).commit('g8', { glow: .5, bias: -.34 }); P.begin().poly(branche(31, 8, 4, 0), { bevel: 6 }).commit('g8', { glow: .7, bias: -.16 }); P.begin().ball(0, -34, 8.4, 8.4).commit('hot', { glow: 1 }); P.begin().ball(-1, -35, 4.6, 4.6).commit('g5', { glow: 1, bias: .3 }); for (const [x, y] of [[-20, -52], [22, -50], [-24, -20], [25, -18], [12, -60]]) P.stamp(['.a.', 'aaa', '.a.'], x, y, { a: ['g8', .9] });
    },
    pluie(P, R) { // un nuage, des cailloux, un seau
      P.begin(4).ball(-24, -78, 17, 11).ball(-4, -84, 20, 13).ball(20, -78, 19, 12).ball(36, -75, 11, 8).ball(-38, -74, 10, 7).commit('ash', { bias: -.08 }); const M = ['m0', 'm1', 'm2', 'm0', 'm3', 'm1', 'm0', 'm2', 'm1', 'm0']; let k = 0;
      for (const [x, y, r] of [[-36, -56, 4], [-20, -46, 5], [-6, -62, 4], [10, -50, 5.4], [27, -58, 4.4], [38, -42, 4], [-40, -30, 4], [24, -34, 4], [-13, -29, 4.4], [40, -20, 3.4]]) { P.line(x, y - r - 3, x, y - r - 9, 'ash', .8); P.begin().poly([[x - r, y], [x - r * .4, y - r], [x + r, y - r * .5], [x + r * .7, y + r * .7], [x - r * .5, y + r]], { bevel: 2 }).commit(M[k++], { bias: .06 }); }
      P.begin().poly([[-19, -22], [19, -22], [14, 1], [-14, 1]], { bevel: 4, curve: .8 }).commit('wood', { tex: (x) => (Math.abs(((x % 7) + 7) % 7) < 1 ? -.3 : 0) }); for (const y of [-18, -5]) P.begin().poly([[-18, y - 1.4], [18, y - 1.4], [17.4, y + 1.4], [-17.4, y + 1.4]], { bevel: 1, curve: .7 }).commit('iron'); k = 0; for (const x of [-12, -4, 5, 12]) P.begin().ball(x, -24 - (k & 1) * 2, 5.4, 4).commit(M[k++], { bias: .08 });
    },
  };
  function image(nom, a) {
    const k = nom + (a || 0); if (k in IMAGES) return IMAGES[k]; IMAGES[k] = ''; const R = root.RIG;
    if (R && R.Pen && R.toCanvas) try { const P = new R.Pen(96, 96, 48, 91); P.light(.5, -.7, .55); DESSINS[nom](P, R, a || 0); P.finish({ rim: [-1, -1] }); const px = new Uint32Array(96 * 96); R.draw(px, 96, 96, P.frame(), 48, 91, { rim: [255, 190, 110], rimK: 0.5 }); IMAGES[k] = R.toCanvas({ w: 96, h: 96, px }).toDataURL('image/png'); } catch (e) { console.warn('visite, ' + nom + ' : ' + e.message); } return IMAGES[k];
  }
  /* le visiteur en petit, sur la carte de la forge : un visage, ou la bête elle-même */
  UI.visiteur = (id) => { const h = HUMAIN(id), q = T.visites[id].qui, img = h ? '' : image(q); return h || !img ? UI.visage(h || 'visite-' + id, 'neutre', 48) : `<span class="k-portrait k-portrait--s fe-petite fe-petite--${q}" style="background-image:url(${img})"></span>`; };
  /* la porte ouverte sur la rue, le soir : des murs, un ciel, des toits, une lanterne */
  const DECORS = {};
  function decor(mur) { // mur : sans la porte, pour ce qui arrive par la cheminée
    const nom = mur ? 'mur' : 'porte'; if (DECORS[nom]) return DECORS[nom]; const W = 216, H = 96, c = doc.createElement('canvas'), g = c.getContext('2d'), al = J.rng(3), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; c.width = W; c.height = H; const pt = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x, y, w, h); };
    const ciel = ['#0d1030', '#181a48', '#2c2560', '#4b2f6a', '#7b3d62', '#b9584c', '#e88b4a']; for (let y = 0; y < 72; y++) for (let x = 40; x < 176; x++) { const v = Math.pow(y / 66, 1.5) * 6 + B[(x & 3) + (y & 3) * 4] / 16 - .5; pt(x, y, 1, 1, ciel[Math.max(0, Math.min(6, Math.round(v)))]); }
    for (let i = 0; i < 26; i++) pt(44 + (al() * 128 | 0), al() * 30 | 0, 1, 1, i % 4 ? '#8f8fd0' : '#fff0d0'); pt(146, 12, 8, 8, '#ffe9b0'); pt(144, 14, 12, 4, '#ffe9b0'); pt(148, 10, 4, 12, '#ffe9b0'); pt(144, 12, 6, 6, '#181a48'); // un croissant de lune
    for (const [x, h, w] of [[40, 40, 26], [62, 30, 20], [80, 36, 26], [104, 28, 22], [124, 42, 22], [144, 32, 34]]) { for (let k = 0; k < 9; k++) pt(x + k, 72 - h - k + 8, w - k * 2, 1, '#1a1030'); pt(x + 1, 80 - h, w - 2, h, '#120b24'); for (let y = 86 - h; y < 72; y += 9) for (let u = x + 5; u < x + w - 5; u += 7) if (al() < .42) pt(u, y, 2, 3, al() < .5 ? '#ffb84a' : '#d8762c'); }
    for (let y = 70; y < H; y++) for (let x = 36; x < 180; x++) pt(x, y, 1, 1, (y - 70) % 7 === 0 || (x + ((y - 70) / 7 | 0) * 9 + (y - 70 >> 2)) % 21 === 0 ? '#170d18' : (x * 7 + y * 3) % 11 ? '#33222e' : '#46303a'); // le seuil
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!mur && x >= 40 && x < 176) continue; const r = y / 9 | 0, j = y % 9 === 8 || (x + (r & 1) * 8) % 17 === 0, d = Math.min(mur ? Math.hypot((x - 108) * .62, y - 60) * .7 : 99, Math.hypot((x < 108 ? x - 27 : x - 189) * .9, y - 34)) + B[(x & 3) + (y & 3) * 4] * .8, k = d < 16 ? 3 : d < 30 ? 2 : d < 48 ? 1 : 0; pt(x, y, 1, 1, j ? ['#0e0a14', '#1c1018', '#38191a', '#5c2c1c'][k] : y % 9 === 0 ? ['#2a2232', '#442c36', '#7a4632', '#bd7a40'][k] : ['#1f1826', '#33202a', '#5e3228', '#96552e'][k]); }
    if (!mur) for (const x of [34, 176]) { pt(x, 0, 6, H, '#170b12'); pt(x + 1, 0, 4, H, '#53302a'); pt(x + 1, 0, 1, H, '#8a553b'); pt(x + 3, 0, 1, H, '#442426'); for (const y of [10, 46, 80]) { pt(x, y, 6, 4, '#0c0b16'); pt(x + 1, y + 1, 4, 1, '#99a0b4'); pt(x + 1, y + 2, 4, 1, '#444660'); } }
    for (const x of [27, 189]) { pt(x - 1, 14, 2, 10, '#444660'); pt(x - 5, 23, 10, 3, '#0c0b16'); pt(x - 4, 24, 8, 1, '#99a0b4'); pt(x - 5, 26, 10, 15, '#2b2b40'); pt(x - 4, 26, 8, 14, '#f56a1c'); pt(x - 3, 28, 6, 11, '#ffcd55'); pt(x - 1, 30, 2, 8, '#fffbe0'); pt(x - 5, 40, 10, 3, '#0c0b16'); pt(x, 26, 1, 14, '#2b2b40'); }
    return (DECORS[nom] = KIT.css(c));
  }

  /* ce que l'on gagne (ou risque) à chaque réponse, écrit sur le bouton. [icône, texte, couleur] */
  const pire = (s) => s.objets.filter((x) => J.libre(s, x) && !x.nom && !J.mieux(s, x)).sort((a, b) => a.q - b.q || a.t - b.t)[0];
  const revenu = (s, sec) => Math.max(20 * Math.pow(3.2, s.chasse.zoneMax), J.atelier.revenu(s) * sec);
  const ENJEU = {
    colporteur: (s) => { const z = Math.max(0, s.chasse.zoneMax - (J.lire(s.chasse.sommet, s.chasse.zoneMax) > 1 ? 0 : 1)), c = J.visites.liste.colporteur.cout(s); return [{ l: [['or', '−' + UI.n(c), s.or < c ? 't-rouge' : 't-or'], [UI.icoMatiere('composant', z), '+14', 't-vert']], non: s.or < c ? { raison: 'or', manque: c - s.or } : null }, {}]; },
    ferrailleur: (s) => { const o = pire(s); return [o ? { o, l: [['eclats', '+' + UI.n(J.valeurEclats(o) * 3), 't-vert']] } : { non: { raison: 'objet' } }, {}]; },
    voyageur: (s) => { const o = pire(s); return [o ? { o, l: [['or', '+' + UI.n(J.prix(s, o) * 4), 't-vert']] } : { non: { raison: 'objet' } }, {}]; },
    etoile: () => [{ l: [['ardents', '+1', 't-vert']] }, { l: [['guigne', '+25', 't-vert']] }, { l: [['serie', '×2, 5 min', 't-vert']] }],
    pluie: () => [{ l: [['nav-mine', '×2,5, 5 min', 't-vert']] }], chat: () => [{ l: [['coeur', '+8 %', 't-vert']] }], taupe: () => [{}],
    enfant: () => [{ l: [['xp', '×3', 't-vert']] }, { l: [['renom', '+2', 't-vert']] }],
    gaspard: (s) => [{ l: [['or', '−' + UI.n(Math.min(s.or * 0.05, revenu(s, 120))), 't-or'], ['renom', '+' + 6 * (1 + s.chasse.zoneMax), 't-vert']] }, { l: [['guigne', '+15', 't-vert']] }],
    barde: (s) => [{ l: [['or', '+50 %, 1 h', 't-vert'], ['renom', '+' + 3 * (1 + s.chasse.zoneMax), 't-vert']] }, {}],
  };
  const jetons = (l, chaud) => (l || []).map(([i, t, c]) => `<span class="k-prix ${chaud ? '' : c || ''}">${UI.ico(i, 24)}${UI.txt(t)}</span>`).join('');
  function gains(e) {
    const l = []; if (e.minerai) l.push([UI.icoMatiere('minerai', e.t), '+' + UI.n(e.minerai), 't-vert']); if (e.cout) l.push(['or', '−' + UI.n(e.cout), '']); if (e.composants) l.push([UI.icoMatiere('composant', e.z), '+' + e.composants, 't-vert']); if (e.or) l.push(['or', '+' + UI.n(e.or), 't-or']); if (e.eclats) l.push(['eclats', '+' + UI.n(e.eclats), 't-vert']); if (e.ardents) l.push(['ardents', '+1', 't-vert']); if (e.guigne) l.push(['guigne', '+' + e.guigne, 't-vert']);
    if (e.vogue) l.push(['or', '+50 %, 1 h', 't-vert']); if (e.renom) l.push(['renom', '+' + UI.n(e.renom), 't-vert']); if (e.bonus) l.push({ atelier: ['serie', '×2, 5 min', 't-vert'], mine: ['nav-mine', '×2,5, 5 min', 't-vert'], xp: ['xp', '×3', 't-vert'], chance: ['coeur', '+8 %', 't-vert'] }[e.bonus]); return l;
  }
  const PLEIN = 10, DUREE = 5200;                                                                 // la taupe : dix coups, un peu plus de cinq secondes
  let lecture = null, silence = 0;
  function anime(p) { // une fois la page posée : le texte s'écrit, le visage vit
    p.parle = true; clearTimeout(silence); apres(50, () => { if (haute() !== p) return; const t = corps('.fe-parole'), v = corps('.fe-vivant'), P = root.Portraits, h = HUMAIN(p.id); if (v && P && P.vivant && h) P.vivant(v, h, p.fin ? (p.fin.i ? 'surprise' : 'sourire') : 'neutre'); if (t) { lecture = KIT.tape(t, { vitesse: 14 }); lecture.fini.then(() => { p.parle = false; UI.rendre(); }); } });
  }
  function finir(p, i, n, el) {
    const r = J.visites.repondre(UI.s, p.id, i, n); if (!UI.tente(r, el, Object.keys(r.effet || {}).length ? 'quete' : 'onglet')) return; p.fin = { i, effet: r.effet }; UI.vibre(20); anime(p); apres(120, () => { const g = corps('.fe-gains'); if (g) KIT.etincelles(g, { n: 24 }); }); UI.rendre();
  }
  UI.feuille('visite', {
    titre: 'Quelqu’un frappe', cls: 'fe-visite',
    entrer(s, p) { if (!p.id) p.id = s.visite.file[0]; if (p.id && T.visites[p.id]) anime(p); }, sortir(s, p) { clearTimeout(p.sablier); if (p.coups && !p.fin && s.visite.file.includes(p.id)) J.visites.repondre(s, p.id, 0, p.coups); },
    rendre(s, p) {
      const v = T.visites[p.id]; if (!v || (!p.fin && !s.visite.file.includes(p.id))) return croix() + UI.vide('nav-forge', 'Personne. Juste un courant d’air bien élevé.');
      const h = HUMAIN(p.id), n = p.coups || 0, joues = p.id === 'taupe' ? (p.fin ? 0 : Math.max(0, 3 - Math.ceil(n / 3.4))) : 0, img = h ? '' : image(v.qui, p.id === 'taupe' ? joues : p.fin && p.id === 'chat' ? 1 : 0);
      const qui = h ? `<div class="fe-vivant" data-fige data-k="v${p.id}"${p.parle ? ' data-parle' : ''}></div>` : `<${p.fin ? 'span' : 'button'} class="fe-bete fe-bete--${v.qui}${p.fin ? ' is-fin' : ''}" ${p.fin ? '' : `data-act="${p.id === 'taupe' ? 'secouer' : 'repondre'}" data-i="0" data-muet aria-label="${UI.txt(v.choix[0])}"`}>${img ? `<img class="ico" alt="" width="192" height="192" src="${img}">` : ''}</${p.fin ? 'span' : 'button'}>`;
      const g = p.fin ? gains(p.fin.effet) : [];
      return `<div class="fe-porte-scene" style="background-image:${decor(v.qui === 'etoile')}">${qui}${n && !p.fin ? `<div class="fe-joues">${UI.jauge(1 - n / PLEIN, 'k-jauge--s')}<b class="k-grand" data-k="n${n}">${n}</b></div>` : ''}${croix()}</div>
        <div class="k-papier fe-dit" data-act="lire" data-muet><b class="k-nom fe-qui">${UI.txt(v.nom)}</b><p class="fe-parole k-tape" data-fige data-k="${p.fin ? 'fin' : 'dit'}">${UI.txt(p.fin ? v.fins[p.fin.i] || v.fins[0] : v.t)}</p></div>${g.length ? `<div class="fe-gains" data-k="gains">${p.fin.effet.objet ? `<span class="fe-contre">${UI.icoObjet(p.fin.effet.objet, 32)}${KIT.ico('chevron-d')}</span>` : ''}${jetons(g)}</div>` : ''}`;
    },
    pied(s, p) {
      const v = T.visites[p.id]; if (!v || (!p.fin && !s.visite.file.includes(p.id))) return UI.btn('Refermer la porte', { act: 'fermer', cls: 'k-btn--large' });
      if (p.fin) return UI.btn(s.visite.file.length ? 'Au suivant' : 'Refermer la porte', { act: s.visite.file.length ? 'suivant' : 'fermer', cls: 'k-btn--large' + (s.visite.file.length ? ' k-btn--chaud' : '') });
      if (p.id === 'taupe') return UI.btn(p.coups ? 'Encore !' : UI.txt(v.choix[0]), { act: 'secouer', cls: 'k-btn--chaud k-btn--large fe-secoue' }).replace('data-act', 'data-muet data-act');
      const en = (ENJEU[p.id] || (() => []))(s), seul = v.choix.length === 1;
      return `<div class="fe-choix">${v.choix.map((c, i) => { const e = en[i] || {}; return `<button class="k-btn ${seul ? 'k-btn--chaud' : ''} k-btn--large" data-act="repondre" data-i="${i}" data-k="c${i}" data-muet${e.non ? ' disabled' : ''}><span class="fe-choix__t">${UI.txt(c)}</span>${e.l ? `<span class="fe-choix__j">${e.o ? `<span class="fe-contre">${UI.icoObjet(e.o, 32)}</span>` : ''}${jetons(e.l, seul)}</span>` : ''}</button>${e.non ? raison(UI.raison(e.non)) : ''}`; }).join('')}</div>`;
    },
    actions: {
      lire() { if (lecture) lecture.tout(); }, repondre(d, el) { finir(haute(), +d.i, 0, el); }, suivant() { const p = haute(); for (const k of ['fin', 'coups', 'parle']) delete p[k]; p.id = UI.s.visite.file[0]; anime(p); },
      secouer(d, el) { // elle recrache à chaque coup ; elle replonge vide, ou lassée
        const p = haute(), s = UI.s; if (p.fin) return; const b = corps('.fe-bete'); if (!p.coups) { p.coups = 0; p.sablier = setTimeout(() => { if (haute() === p && !p.fin) finir(p, 0, p.coups); }, DUREE); if (lecture) lecture.tout(); }
        p.coups++; UI.son(p.coups % 3 ? 'pioche' : 'filon', { pitch: 1 + p.coups * 0.04 }); UI.vibre(14);
        if (b && !UI.calme()) { const k = p.coups & 1 ? 1 : -1; if (b.animate) b.animate([{ transform: `translate(${k * 10}px,6px) rotate(${k * 5}deg)` }, { transform: `translate(${-k * 8}px,-4px) rotate(${-k * 4}deg)` }, { transform: 'none' }], { duration: 170, easing: 'steps(4)' }); crache(b, UI.icoMatiere('minerai', s.chasse.zoneMax)); }
        if (p.coups >= PLEIN) { clearTimeout(p.sablier); apres(260, () => { if (!p.fin) finir(p, 0, p.coups); }); }
      },
    },
  });
  function crache(b, ico) { // trois cailloux qui volent
    const h = b.parentElement; for (let i = 0; i < 3; i++) { const e = doc.createElement('span'), k = Math.random() < 0.5 ? -1 : 1, dx = k * (50 + Math.random() * 90); e.className = 'fe-caillou'; e.innerHTML = UI.ico(ico, 24); h.append(e); e.animate([{ transform: `translate(${k * 24}px,0)`, opacity: 1 }, { transform: `translate(${dx * 0.6}px,${-40 - Math.random() * 40}px)`, opacity: 1, offset: 0.45 }, { transform: `translate(${dx}px,70px)`, opacity: 0.2 }], { duration: 460 + Math.random() * 200, easing: 'steps(12)' }).onfinish = () => e.remove(); }
  }
})(typeof window !== 'undefined' ? window : globalThis);
