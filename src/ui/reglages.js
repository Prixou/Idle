/* Interface, carnet et réglages : feuilles « histoire » (sur parchemin), « niveau » (le talent en une image) et « reglages ». */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, KIT = root.KIT, T = D.textes, R = D.regles, doc = root.document, NB = '\u00a0', VERSION = '2.0';
  const croix = () => `<button class="k-btn k-btn--nu re-fermer" data-act="fermer" aria-label="Fermer">${KIT.ico('fermer')}</button>`, haute = () => { const l = UI.etat.feuilles; return l.length ? l[l.length - 1].params : {}; };
  const corps = (cls) => { const l = UI.app.querySelectorAll('.j-feuille:not(.sort) ' + cls); return l[l.length - 1] || null; };
  const titre = (t, sous) => `<header class="re-titre"><h2 class="k-titre">${t}</h2>${sous ? `<p class="k-petit">${sous}</p>` : ''}${croix()}</header>`;
  const puces = (act, l, v, nom) => `<div class="k-puces" role="group" aria-label="${nom}">${l.map(([k, t]) => `<button class="k-puce" data-act="${act}" data-v="${k}" aria-pressed="${String(k) === String(v)}">${t}</button>`).join('')}</div>`;

  // ================================================================== l'histoire
  // Le nom des scènes, pour les retrouver dans le carnet.
  const SCENES = { intro: 'Dix-neuf ans ce matin', saisie: 'Douze pièces', depart: 'Départ enregistré', 'scelle-etabli': 'L’établi mordu', 'scelle-comptoir': 'C’est ouvert ?', 'scelle-atelier': 'Tombé par la cheminée', dette: 'Cinq cents, tout rond', 'porte-1': 'Une charrette dans la Gelée', 'defaite-1': 'Le ciel, une semelle', 'boss-1': 'Nouvel inscrit', 'porte-2': 'Trois chapeaux', 'boss-2': 'L’enclume noire', eveil: 'Trois heures du matin', 'premier-duel': 'Navet est surpris', 'zone-3': 'La voix de l’enclume', legendaire: 'Forgeron inconnu', 'boss-3': 'Trente noms', 'zone-4': 'Attention à la marche', 'boss-4': 'Repos, mon grand', lignee: 'La forge froide', renaissance: 'Le mot au dos', kaiser: 'Neuf mille pièces', 'boss-5': 'La même signature', 'sidrael-1': 'Encore tiède', oeuvre: 'Il lui manque le cœur', mythique: 'La critique', fin: 'La place d’un nom', azrel: 'Enfin' };
  const fiches = new Map();
  function scene(id) { // son titre, qui parle, et ses premiers mots
    if (fiches.has(id)) return fiches.get(id); const x = J.histoire.scenes.find((y) => y.id === id), l = ((T.scenes || {})[id] || { lignes: [] }).lignes, a = l.find((y) => !['ilan', 'recit', 'systeme'].includes(y.qui)) || l.find((y) => y.qui !== 'recit') || { qui: 'ilan' };
    const f = { qui: x && x.client ? x.client : a.qui, nom: x && x.client ? `${UI.nomGens(x.client)}, ${x.cran === 1 ? 'première visite' : `chapitre ${x.cran}`}` : UI.txt(SCENES[id] || UI.maj(id)), mot: l[0] ? UI.txt(l[0].t) : '' }; fiches.set(id, f); return f;
  }
  const lues = (s) => J.histoire.scenes.filter((x) => s.histoire.faits[x.id] && T.scenes && T.scenes[x.id]).reverse();
  const prime = (o) => `${o.or ? `<span class="k-prix">${UI.ico('or', 24)}${UI.n(o.or)}</span>` : ''}${o.eclats ? `<span class="k-prix">${UI.ico('eclats', 24)}${UI.n(o.eclats)}</span>` : ''}`;
  UI.feuille('histoire', {
    titre: 'L’histoire', cls: 're-histoire', entrer(s, p) { p.vue = p.vue || 'but'; },
    rendre(s, p) {
      const o = J.histoire.objectif(s), t = T.objectifs[o.id], n = lues(s).length, sans = o.b === Infinity || o.b == null, fini = (id) => s.histoire.faits['but:' + id], faits = J.histoire.objectifs.filter((x) => fini(x.id)).reverse();
      const onglets = n || faits.length ? puces('vue', [['but', 'En cours'], ...(n ? [['scenes', `Revoir${NB}(${n})`]] : []), ...(faits.length ? [['faits', `Accompli${NB}(${faits.length})`]] : [])], p.vue, 'Pages du carnet') : '';
      let page;
      if (p.vue === 'scenes') page = `<ul class="re-scenes">${lues(s).map((x) => { const f = scene(x.id); return `<li data-k="${x.id}"><button class="re-scene" data-act="revoir" data-id="${x.id}">${UI.visage(f.qui, 'neutre', 64)}<span><b>${f.nom}</b><small>${f.mot}</small></span>${UI.ico('droite', 16)}</button></li>`; }).join('')}</ul>`;
      else if (p.vue === 'faits') page = `<ul class="re-faits">${faits.map((x) => `<li>${UI.ico('coche', 24)}<span>${UI.txt(T.objectifs[x.id].titre)}</span>${prime(x)}</li>`).join('')}</ul>`;
      else page = `<p class="re-chapitre">Chapitre ${o.i + 1}</p><h2 class="re-grand">${UI.txt(t.titre)}</h2><p class="re-texte">${UI.txt(t.texte)}</p>
        ${sans ? `<p class="re-prime"><span>Palier atteint</span><b class="k-nombre">${UI.n(o.a)}</b></p>` : o.b > 1 ? `<p class="re-avance">${UI.jauge(o.a / o.b, '', `${UI.n(o.a)} / ${UI.n(o.b)}`)}</p>` : ''}${o.or || o.eclats ? `<p class="re-prime"><span>À la clé</span>${prime(o)}</p>` : ''}
        <ol class="re-chemin" aria-label="Chapitre ${o.i + 1} sur ${o.n}">${Array.from({ length: o.n }, (_, i) => `<li class="${i < o.i ? 'is-faite' : i === o.i ? 'is-encours' : ''}"></li>`).join('')}</ol>`;
      return `${titre('Le carnet d’Ilan')}${onglets}<div class="k-papier re-page" data-k="${p.vue}">${page}</div>`;
    },
    pied(s, p) { const g = p.vue === 'but' && UI.guide(); return g ? UI.btn(UI.phraseGuide(g), { act: 'suivre', cls: 'k-btn--chaud k-btn--large re-suite' }) : ''; },
    actions: {
      vue(d) { haute().vue = d.v; const c = corps('.k-tiroir__corps') || (UI.etat.feuilles.slice(-1)[0] || {}).corps; if (c) c.scrollTop = 0; },
      revoir(d) { if (!UI.recit) return; UI.fermerTout(); Promise.resolve(UI.recit(d.id, { relire: true })).then(() => { if (!UI.etat.mode) UI.ouvrir('histoire', { vue: 'scenes' }); }); },
    },
  });

  // ================================================================== le niveau de forge
  UI.feuille('niveau', {
    titre: 'Talent de forge',
    rendre(s) {
      const n = J.niveau(s), a = J.xpDuNiveau(n), b = J.xpDuNiveau(n + 1), tal = J.talent(s), livre = Object.keys(s.livre).length, z = Math.max(s.chasse.zoneMax, 0);
      const src = [['marteau', `Niveau ${n}`, (n - 1) * R.talentNiveau, 1], ['bat-fourneau', D.batiments.fourneau.nom, J.bat(s, 'fourneau') * 4, 3], ['nav-forge', 'L’Éveil', s.classe ? R.talentClasse : 0, 2], ['oeuvre', D.arbre && D.arbre.oeil ? D.arbre.oeil.nom : 'Œil de braise', J.arb(s, 'oeil') * 6, 5], ['etoile', 'Titres', J.nbTitres(s), 4], ['livre', 'Livre des plans', Math.floor(livre * 0.25), 0]].filter((x) => x[2] > 0);
      // ce que le talent donne : la chance, métal par métal. Les quatre derniers métaux ouverts, plus le suivant en gris
      const haut = Math.max(z, ...s.objets.map((o) => o.t), 0), debut = Math.max(0, haut - 4), l = []; for (let t = debut; t <= Math.max(haut, debut + 1); t++) { const m = Math.round(J.forge.talentMult(s, t) * 100) / 100; l.push(`<li class="${m >= 1 ? 'is-aise' : ''}">${UI.ico('lingot-' + Math.min(t, 9), 32)}<b class="k-nombre ${m > 1 ? 't-vert' : m < 1 ? 't-rouge' : ''}">×${UI.dec(m, 2)}</b><small>${UI.txt(J.metal(t).nom)}</small></li>`); }
      return `${titre('Talent de forge')}<div class="re-niveau"><span class="re-medaille"><b>${n}</b></span><div><p>Niveau ${n}<small>encore ${UI.n(Math.ceil(b - s.xp))} d’expérience</small></p>${UI.jauge((s.xp - a) / (b - a))}<p class="re-apres">${UI.ico('hausse', 16)}Niveau ${n + 1} : <b class="t-vert">+${R.talentNiveau} de talent</b></p></div></div>
        <div class="re-talent"><p><b class="k-grand">${UI.n(tal)}</b><span>de talent${src.length ? '' : '<small>Forge : ça rentrera.</small>'}</span></p>${src.length ? `<div class="k-chances__barre">${src.map((x) => `<i class="q-${x[3]}" style="--p:${x[2]}"></i>`).join('')}</div><ul>${src.map((x) => `<li class="q-${x[3]}">${UI.ico(x[0], 24)}<span>${UI.txt(x[1])}</span><b class="k-nombre">+${UI.n(x[2])}</b></li>`).join('')}</ul>` : ''}</div>
        <div class="re-metaux"><p class="k-petit">Ta chance d’améliorer une pièce, métal par métal</p><ul>${l.join('')}</ul></div>`;
    },
  });

  // ================================================================== les réglages
  const TAILLES = [[100, 'Normal'], [115, 'Grand'], [130, 'Énorme']];
  const glisse = (champ, nom, ico) => { const v = Math.round(UI.reglages[champ] * 100); return `<label class="re-son">${UI.ico(ico, 24)}<span>${nom}</span><span class="k-glisse" style="--v:${v / 100}">${UI.jauge(v / 100).replace(/style="--v:[^"]*"/, 'style="--v:inherit"')}<input class="k-glissiere" type="range" min="0" max="100" step="5" value="${v}" data-saisie="volume" data-champ="${champ}" aria-label="${nom}"></span><b class="k-nombre">${v || 'Non'}</b></label>`; };
  const bloc = (nom, html) => `<section class="k-plaque k-plaque--clous re-bloc"><h3>${nom}</h3>${html}</section>`;
  const mot = (t) => `<p class="re-mot">${t}</p>`;
  let dernierSon = 0;
  const resume = (s) => `vie ${s.vie}, niveau ${J.niveau(s)}, ${UI.n(s.or)} or`;
  UI.feuille('reglages', {
    titre: 'Réglages', cls: 're-reglages',
    rendre(s, p) {
      const r = UI.reglages, a = J.acces(s), vibre = root.navigator && 'vibrate' in root.navigator, autos = [];
      if (a.serie) autos.push(`<p class="re-nom">Dans les séries, vendre d’office</p>${puces('vente', [[-1, 'Rien'], [0, 'Normal'], [1, '≤ Rare'], [2, '≤ Épique']], s.options.venteAuto, 'Vente automatique')}`);
      if (s.objets.some((o) => o.slot === 'arme' && o.q >= 2)) autos.push(UI.bascule('Technique lâchée toute seule', s.options.techniqueAuto, { act: 'option', d: { champ: 'techniqueAuto' } }));
      return titre('Réglages') + bloc('Le bruit', glisse('musique', 'Musique', 'musique') + glisse('effets', 'Effets', 'son') + (vibre ? UI.bascule('Vibrations', r.vibre, { act: 'regler', d: { champ: 'vibre' } }) : ''))
        + bloc('Le confort', `<p class="re-nom">Taille du texte</p>${puces('taille', TAILLES, r.texte, 'Taille du texte')}${UI.bascule('Parade assistée', r.assiste, { act: 'regler', d: { champ: 'assiste' } })}${mot('Contre un gardien, le temps de parer s’allonge de plus de moitié. Rien d’autre ne change.')}${UI.bascule('Moins d’animations', UI.calme(), { act: 'calme' })}`)
        + (autos.length ? bloc('Tout seul', autos.join('')) : '')
        + bloc('Les noms', `${mot('Un personnage porte mal son nom ? Donne-lui le tien : tout le jeu suivra.')}${UI.btn('Changer les noms', { act: 'noms', ico: 'renommer', cls: 'k-btn--large' })}`)
        + bloc('La sauvegarde', `${mot(UI.sansMemoire ? '<b class="t-rouge">Ici, rien ne se garde :</b> le navigateur refuse. Prends ton code avant de partir, il ramène la forge entière.' : 'La partie se garde sur ce téléphone. Le code sert à l’emporter ailleurs.')}<div class="re-deux">${UI.btn('Mon code', { act: 'code', cls: p.volet === 'code' ? 're-actif' : '' })}${UI.btn('J’ai un code', { act: 'coller', cls: p.volet === 'coller' ? 're-actif' : '' })}</div>
          ${p.volet === 'code' ? `<label class="k-champ" data-k="code"><span>${resume(s)}</span><textarea class="re-code" rows="3" readonly spellcheck="false" aria-label="Code de sauvegarde" data-fige>${UI.esc(p.code)}</textarea></label>${UI.btn(p.copie === 'oui' ? 'Copié' : 'Copier', { act: 'copier', cls: 'k-btn--large' })}${p.copie === 'non' ? mot('Le téléphone refuse. Le code est sélectionné : appuie longuement dessus, puis « Copier ».') : p.copie === 'oui' ? mot('Colle-le dans un message ou une note. Il vaut une forge entière.') : ''}` : ''}
          ${p.volet === 'coller' ? `<label class="k-champ" data-k="coller"><span>Colle le code ici</span><textarea class="re-code" rows="3" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="ENCLUME2…" data-saisie="recu" aria-label="Code reçu" data-fige></textarea></label>${p.recu ? (p.lu ? mot(`Une forge en bon état : <b>${resume(p.lu)}</b>.`) : mot('<b class="t-rouge">Ce code est abîmé ou incomplet.</b> Recopie-le en entier.')) : ''}${UI.btn('Reprendre cette partie', { act: 'reprendre', cls: 'k-btn--large', off: !p.lu })}` : ''}`)
        + bloc('Tout effacer', `${mot('Plus d’or, plus de pièces, plus de Suie. Et Gaspard, qui revient à la première heure.')}${UI.btn('Recommencer à zéro', { act: 'zero', maintien: 3000, cls: 'k-btn--danger k-btn--large', sous: 'garde le doigt trois secondes' })}`)
        + `<footer class="re-credits"><p class="re-logo">L’Héritier de l’Enclume</p><p>Version ${VERSION}. Dessiné et sonné à la main, pixel par pixel.</p><p>Lettres : Jersey 10, Jersey 15 et Jacquard 24, sous licence libre SIL OFL 1.1.</p></footer>`;
    },
    actions: {
      volume(d) { const v = Math.max(0, Math.min(1, +d.valeur / 100)); UI.regler(d.champ, v); const t = Date.now(); if (d.champ === 'effets' && t - dernierSon > 140) { dernierSon = t; UI.son('frappe'); } },
      regler(d) { const v = !UI.reglages[d.champ]; UI.regler(d.champ, v); if (d.champ === 'vibre' && v) UI.vibre(40); }, calme() { UI.regler('calme', !UI.calme()); }, taille(d) { UI.regler('texte', +d.v); },
      noms() { UI.ouvrir('noms', {}); },
      vente(d) { UI.s.options.venteAuto = +d.v; }, option(d) { UI.s.options[d.champ] = !UI.s.options[d.champ]; },
      code() { const p = haute(); p.copie = null; if (p.volet === 'code') p.volet = null; else { UI.s.vu = Date.now(); p.code = J.code(UI.s); p.volet = 'code'; montre(); } }, coller() { const p = haute(); p.volet = p.volet === 'coller' ? null : 'coller'; p.recu = ''; p.lu = null; montre(); },
      copier() {
        const p = haute(), c = corps('.re-code'), repli = () => { let ok = false; if (c) { c.focus(); c.select(); c.setSelectionRange(0, p.code.length); try { ok = doc.execCommand('copy'); } catch (e) { /* refusé */ } } fin(ok); }, fin = (ok) => { p.copie = ok ? 'oui' : 'non'; UI.son(ok ? 'reussite' : 'erreur'); UI.rendre(); };
        const pp = root.navigator && root.navigator.clipboard; if (pp && pp.writeText) pp.writeText(p.code).then(() => fin(true), repli); else repli();
      },
      recu(d) { const p = haute(); p.recu = d.valeur.trim(); p.lu = p.recu ? J.decode(p.recu, Date.now()) : null; },
      reprendre() { const p = haute(), n = p.lu; if (!n) return; UI.demander({ titre: 'Changer de forge ?', texte: `La partie d’ici (${resume(UI.s)}) laisse sa place à l’autre (${resume(n)}). Sans retour.`, oui: 'Reprendre', non: 'Garder', danger: true }).then((ok) => { if (!ok) return; n.vu = Date.now(); UI.fermerTout(); UI.prendre(n); UI.sauver(); UI.aller('forge'); UI.son('scelle'); }); },
      zero() { UI.demander({ titre: 'Tout effacer ?', texte: `Cette partie (${resume(UI.s)}) disparaît pour de bon. Gaspard, lui, garde tout en double.`, oui: 'Effacer', non: 'Garder', danger: true }).then((ok) => { if (!ok) return; UI.fermerTout(); UI.recommencer(); UI.aller('forge'); if (UI.modes.titre) UI.entrer('titre'); }); },
    },
  });
  const montre = () => setTimeout(() => { const c = corps('.re-code'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'center' }); }, 60);
})(typeof window !== 'undefined' ? window : globalThis);
