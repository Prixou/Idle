/* Interface, les quêtes de légende : la section « Quêtes » de la guilde (UI.quetes, comme UI.appel et UI.missions), et la feuille « quete » { id } : l'épreuve, la pièce, le duel.
   Moteur : J.quetes. Textes et nombres : DATA.quetes. Contrat : docs/GUILDE.md, section 15. Le duel lui-même se joue dans mode-combat.js. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, KIT = root.KIT, G = J.guilde, Q = J.quetes, DQ = D.quetes, NB = '\u00a0', heure = () => root.performance.now();
  const rec = (id) => D.recrue[id], haute = () => { const f = UI.etat.feuilles[UI.etat.feuilles.length - 1]; return f ? f.params : {}; }, rarete = (id) => { const r = D.guilde.raretes[rec(id).r]; return UI.txt(rec(id).f ? r.f : r.nom); };
  const nom = (id) => UI.txt(rec(id).nom), titre = (id) => `«${NB}${UI.txt(Q.def(id).n)}${NB}»`, lui = (id) => (rec(id).f ? 'elle' : 'lui');
  /* « Prêt à » rejoue un combat entier : on garde la réponse deux secondes et demie */
  const memo = new Map(), pret = (s, id) => { const m = memo.get(id); if (m && heure() - m.t < 2500) return m.v; const v = Q.pret(s, id); memo.set(id, { v, t: heure() }); return v; };
  const ETAPES = [['parchemin', 'L’épreuve'], ['marteau', 'La pièce'], ['duel', 'Le duel']];

  // ================================================================== la section : une carte par légende qui attend
  function etape(s, id, q) { // où il en est, en une ligne
    if (q.a === 0) { const l = Q.conditions(s, id), c = l.find((x) => !x.ok) || l[0]; return `${UI.jauge(l.reduce((n, x) => n + x.n / x.but, 0) / l.length, 'k-jauge--s')}<small>${UI.txt(c.texte)}${c.but > 1 ? `${NB}: ${UI.n(c.n)}${NB}/${NB}${UI.n(c.but)}` : ''}</small>`; }
    if (q.a === 1) { const p = Q.offrande(s, id); return Q.pieces(s, id).length ? `<small class="qu-pret">${UI.ico('coche', 16)}Sa pièce est prête : offre-la-lui.</small>` : `<small>${UI.ico('marteau', 16)}À forger : ${UI.nomPlan(p)}, ${UI.txt(D.qualites[p.q].nom)}</small>`; }
    const p = pret(s, id); return `<small class="${p >= 0.7 ? 'qu-pret' : ''}">${UI.ico('duel', 16)}${rec(id).f ? 'Elle' : 'Il'} t’attend. Prêt à ${UI.pct(Math.min(1, p))}.</small>`;
  }
  const pas = (q) => `<span class="qu-pas" role="img" aria-label="Étape ${q.a + 1} sur 3">${ETAPES.map(([ico], i) => `<i class="${i < q.a ? 'is-fait' : i === q.a ? 'is-la' : ''}">${UI.ico(i < q.a ? 'coche' : ico, 16)}</i>`).join('')}</span>`;
  const carte = (s, id) => { const q = Q.fiche(s, id); return `<button class="k-plaque qu-carte${q.neuf ? ' is-neuf' : ''}" data-act="quete" data-id="${id}" data-k="q${id}" data-r="${UI.ton(rec(id).r)}">${UI.recrue(id, 76, { s, k: 'i' + id })}<span class="qu-carte__c"><span class="qu-carte__h"><b>${nom(id)}</b>${pas(q)}</span><em>${titre(id)}</em>${etape(s, id, q)}</span></button>`; };
  function rendre(s) {
    const l = Q.liste(s), e = Q.pretes(s), n = s.guilde.faits.legendes || 0, d = l.filter((id) => rec(id).r === 5), g = l.filter((id) => rec(id).r === 4);
    const groupe = (t, ids) => (ids.length ? `<h3 class="gu-titre" data-k="t${t}"><span>${t}</span><small>${ids.length}</small></h3>${ids.map((id) => carte(s, id)).join('')}` : '');
    return `${UI.aide('quetes')}${l.length ? groupe('Les Divins', d) + groupe('Les Légendaires', g) : `<section class="k-papier qu-vide" data-k="vide"><h2>Personne n’attend</h2><p>Un Légendaire ou un Divin ne suit pas le premier forgeron venu. Il met à l’épreuve, il réclame une pièce, puis il se bat.</p><p>Pour ouvrir une quête : l’Appel, l’énigme d’une silhouette du Registre, ou des lauriers.</p></section>`}
      ${e.length ? `<section class="k-papier qu-signe" data-k="signe"><h3>${e.length > 1 ? `${e.length} énigmes résolues` : 'Une énigme résolue'}</h3><p>Touche une légende pour ouvrir sa quête.</p><div>${e.map((id) => UI.recrue(id, 56, { act: 'qu-ouvrir', k: 'e' + id })).join('')}</div></section>` : ''}
      ${n ? `<p class="gu-note" data-k="n">${UI.ico('etoile', 24)}<span>${n > 1 ? `<b>${n}</b> légendes conquises.` : 'Une première légende conquise. L’enclume en parle encore.'}</span></p>` : ''}`;
  }

  // ================================================================== la feuille : trois actes
  const acte = (i, q, dedans, dit) => { const e = !q || i > q.a ? 'loin' : i < q.a ? 'fait' : 'la'; return `<li class="k-plaque qu-acte is-${e}" data-k="a${i}"><h3>${UI.ico(e === 'fait' ? 'coche' : ETAPES[i][0], 24)}<span>${ETAPES[i][1]}${e === 'fait' && q.p && i === 1 ? ` : ${UI.nomObjet(q.p)}` : ''}</span>${e === 'fait' ? '<em>Fait</em>' : e === 'la' ? '' : `<em>${i === q.a + 1 ? 'Ensuite' : 'Enfin'}</em>`}</h3>${e === 'la' && dit ? `<q>${UI.txt(dit)}</q>` : ''}${dedans}</li>`; };
  const choisie = (s, p) => { const l = Q.pieces(s, p.id); return l.find((o) => o.id === p.o) || l[0]; };
  function epreuve(s, id) {
    return `<ul class="gu-conditions">${Q.conditions(s, id).map((c, i) => `<li class="${c.ok ? 'is-ok' : ''}" data-k="${i}">${UI.ico(c.ok ? 'coche' : 'croix', 16)}<span>${UI.txt(c.texte)}${c.quand && !c.ok ? `<i class="qu-quand${c.la ? ' is-la' : ''}">${c.la ? 'En ce moment, ça compte' : 'En ce moment, ça ne compte pas'}</i>` : ''}</span>${c.but > 1 ? `<b>${UI.n(c.n)}${NB}/${NB}${UI.n(c.but)}</b>${UI.jauge(c.n / c.but, 'k-jauge--s')}` : ''}</li>`).join('')}</ul>`;
  }
  function piece(s, id, q, p) {
    if (q.a > 1) return '';
    const w = Q.offrande(s, id), l = q.a === 1 ? Q.pieces(s, id) : [], o = l.length && choisie(s, p), connu = J.forge.connu(s, w.slot, w.famille, w.t);
    return `<p class="qu-ligne">${o ? UI.icoObjet(o, 48) : UI.icoPlan(w, 48)}<span><b>${o ? UI.nomObjet(o) : UI.nomPlan(w)}</b><small>${o ? `${UI.txt(UI.genreQ(o))}${o.plus ? `, +${o.plus}` : ''}. Elle s’appellera «${NB}${UI.txt(o.nom || w.nom)}${NB}».` : `${UI.txt(D.qualites[w.q].nom)} ou mieux, dans ce métal ou un meilleur.${connu ? '' : ' Tu ne connais pas encore ce plan.'}`}</small></span>${l.length > 1 ? UI.btn('Une autre', { act: 'qu-autre', cls: 'k-btn--petit' }) : ''}</p>${q.a === 0 ? '<small class="qu-mot">Tu peux déjà la préparer.</small>' : ''}`;
  }
  function duel(s, id, q) {
    if (q.a < 2) return `<small class="qu-mot">Contre ${lui(id)}. Seul, sans aucun compagnon.</small>`; const d = Q.def(id), r = DQ.regles[d.regle], p = pret(s, id), f = d.faille && D.familles[d.faille], bon = f && J.stats(s).famille === d.faille, cic = Q.adversaire(s, id).cicatrice;
    return `${r ? `<p class="qu-regle">${UI.ico('info', 24)}<span><b>${UI.txt(r.nom)}.</b> ${UI.txt(r.texte)}</span></p>` : ''}<ul class="qu-coups">${Q.adversaire(s, id).coups.map((c, i) => `<li data-k="${i}">${UI.txt(c.nom)}</li>`).join('')}</ul>
      ${f ? `<p class="qu-faille${bon ? ' is-ok' : ''}">${UI.ico(`${d.faille}-${Math.min(9, q.z)}`, 24)}<span>Sa faille : ${UI.txt(f.nom.toLowerCase())}${bon ? '. C’est ce que tu tiens.' : ''}</span></p>` : ''}
      <div class="qu-jauge">${UI.jauge(p, p >= 0.7 ? 'k-jauge--pv' : p >= 0.45 ? '' : 'k-jauge--sang', `Prêt à ${UI.pct(Math.min(1, p))}`)}</div><small class="qu-mot">${p >= 1 ? 'Tu gagnerais même sans parer.' : 'Sans parer. Chaque parade te rapproche de la victoire.'}${cic >= 0.005 ? ` ${UI.pct(cic)} de sa vie ne reviendra pas${q.n ? ` : ${q.n > 1 ? `${q.n} duels` : 'un duel'} déjà` : ''}.` : ''}</small>`;
  }
  UI.feuille('quete', {
    titre: 'Une quête de légende', cls: 'gu-feuille',
    rendre(s, p) {
      const id = p.id, r = rec(id), q = Q.fiche(s, id); if (!q) { root.setTimeout(UI.fermer, 0); return ''; } if (UI.animer) UI.animer(id, null, { geste: q.a === 2 ? 'garde' : undefined }); const d = Q.def(id);
      return `<div class="gu-fiche"><section class="gu-scene qu-scene${r.r > 3 ? ' is-noble' : ''}" data-r="${UI.ton(r.r)}" data-k="s"><div class="gu-vivant" data-fige data-id="${id}" data-k="v${id}"></div><span class="k-banniere gu-rar" data-r="${UI.ton(r.r)}">${rarete(id)}</span>${UI.croix()}</section>
        <header class="gu-qui"><h2>${nom(id)}</h2><small>${UI.txt(r.titre)}</small><p class="qu-titre">${titre(id)}</p>${q.g ? `<small>Déjà appelé ${q.g + 1} fois : son nom arrivera gravé plus profond, et le duel sera plus court.</small>` : ''}</header>
        <ol class="qu-actes">${acte(0, q, q.a === 0 ? epreuve(s, id) : '', d.dit[0])}${acte(1, q, piece(s, id, q, p), d.dit[1])}${acte(2, q, duel(s, id, q), d.dit[2])}</ol>${UI.bienfait(id, 0) ? `<section class="k-papier" data-k="b">${UI.bienfait(id, 0)}</section>` : ''}</div>`;
    },
    pied(s, p) {
      const id = p.id, q = Q.fiche(s, id); if (!q || !q.a) return '';
      if (q.a === 1) { const w = Q.offrande(s, id); return Q.pieces(s, id).length ? UI.btn('Offrir la pièce', { act: 'qu-offrir', cls: 'k-btn--chaud k-btn--large' }) : UI.btn(`Forger pour ${lui(id)}`, { act: 'qu-forger', d: { slot: w.slot, famille: w.famille || '', t: w.t }, cls: 'k-btn--chaud k-btn--large' }); }
      return UI.btn(`Affronter ${nom(id)}`, { act: 'qu-defier', cls: 'k-btn--chaud k-btn--large', off: !s.chasse.ouverte || J.combat.serieux(s), sous: q.n ? `essai n°${NB}${q.n + 1}` : 'perdre ne coûte rien' });
    },
    actions: {
      'qu-autre'() { const p = haute(), l = Q.pieces(UI.s, p.id), i = l.indexOf(choisie(UI.s, p)); p.o = l[(i + 1) % l.length].id; },
      'qu-forger'(d) { UI.fermerTout(); UI.aller('forge', 'enclume', { plan: { slot: d.slot, famille: d.famille || undefined, t: +d.t } }); },
      async 'qu-offrir'(d, el) {
        const s = UI.s, p = haute(), o = choisie(s, p); if (!o) return; if ((o.nom || o.q >= 5 || o.plus >= 5) && !(await UI.demander({ titre: `L’offrir à ${UI.nomRecrue(p.id)} ?`, texte: `${UI.nomObjet(o)}, ${UI.txt(UI.genreQ(o))}. Elle entrera dans la guilde avec ${lui(p.id)}, si tu gagnes.`, oui: 'Offrir', non: 'Garder' }))) return;
        if (UI.tente(Q.offrir(s, p.id, o.id), el, 'q3')) { KIT.etincelles(el, { n: 20 }); UI.vibre(30); UI.sauver(); }
      },
      'qu-defier'(d, el) { const id = haute().id; UI.defierLegende(id, el); },
    },
  });
  UI.actions.quete = (d) => { UI.ouvrir('quete', { id: d.id }); Q.vue(UI.s, d.id); };

  // ================================================================== ce qui arrive
  /* plusieurs portes s'ouvrent parfois d'un coup : un seul avis */
  let lot = [], minut = 0; const annoncer = () => {
    const l = lot.filter((id) => Q.ouverte(UI.s, id)); lot = []; if (!l.length) return; if (l.length > 1) { UI.avis(`<b>${l.length} légendes</b> t’attendent. Leurs quêtes sont ouvertes.`, 'etoile'); return; }
    const id = l[0]; UI.noter({ p: 7, msg: 'Une légende répond.', petit: 'etoile', img: root.Recrues ? root.Recrues.img(id, 112, {}) : '', nom: rec(id).nom, sous: `Sa quête est ouverte : «${NB}${Q.def(id).n}${NB}».` });
  };
  UI.ecouter((e) => {
    if (e.type === 'quete:ouverte' && e.via === 'enigme') { lot.push(e.id); clearTimeout(minut); minut = setTimeout(annoncer, 900); }
    else if (e.type === 'quete:acte') { memo.delete(e.id); if (e.acte === 1) { UI.son('quete'); UI.avis(`<b>${nom(e.id)}</b> : épreuve réussie. Il reste une pièce à forger.`, 'etoile'); } }
    else if (e.type === 'duel:fin' && e.rival && e.rival.legende) memo.delete(e.rival.id);
  });
  UI.actions['qu-ouvrir'] = (d, el) => { if (UI.tente(Q.repondre(UI.s, d.id), el, 'quete')) { lot = lot.filter((x) => x !== d.id); UI.sauver(); UI.fermerTout(); UI.actions.quete(d); } };
  UI.quetes = { rendre, pastille: (s) => Q.pastille(s), entrer(s, o) { if (o && o.quete) UI.actions.quete({ id: o.quete }); }, titre };
})(typeof window !== 'undefined' ? window : globalThis);
