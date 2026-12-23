/* Interface, la frappe : les anneaux, le coup de plus, la trempe, le don, le nom, le bilan ; la forge en série ; le coup décisif d'un renfort.
   Le moteur décide (J.forge), la scène « frappe » dessine. Ici : l'horloge du chant, le jugement du doigt, et ce qu'on lit sous la scène.
   Étapes : frappe → souffle → choix ⇄ (anneau → suspense → verdict) → trempe → (systeme) → (don → nom) → bilan. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, R = D.regles, F = J.forge, KIT = root.KIT, doc = root.document;
  const NB = '\u00a0', ATTENTE = 700, GRACE = 30, MOLLE = 220, SUSPENSE = 500, BLOCAGE = 350, TOILE = 940;                   // en millisecondes ; TOILE : hauteur maximale de la scène, en pixels
  const NAISSANCE = [600, 900, 1400, 2000, 3500, 3500], ECLOSION = [470, 640, 820, 1020, 2520, 2520];           // durée de la trempe selon la qualité, et l'instant où la pièce apparaît
  const nomQ = (q) => UI.txt(D.qualites[q].nom), Qualite = (q) => `<b class="r-${q}">${nomQ(q)}</b>`, assiste = () => !!J.combat.assiste, scene = () => (UI.vue && UI.vue.courante) || null;
  const abrege = () => { const c = scene(); return !!(c && c.abreger && c.abreger()); };
  const cherche = (sel) => UI.app && UI.app.querySelector(sel);

  // ================================================================== les clous : la trace des coups, plantés dans une planche
  // 0 tordu, 1 à demi enfoncé, 2 enfoncé et doré ; « n » attend son tour. Dessinés une fois, 14 × 16 pixels d'art.
  function clous() {
    const N = '#07060a', A = ['#ececf4', '#a3a6b8', '#5b5d6c'], O = ['#fff6c8', '#ffd23c', '#c08617'], T = ['#a08a86', '#6a5458', '#40303a'], F1 = {
      n: (r) => { tete(r, 1, A); tige(r, 5, 11, A); }, 1: (r) => { tete(r, 7, A); tige(r, 11, 5, A); }, 2: (r) => { tete(r, 11, O); r(0, 5, 2, 1, O[1]); r(12, 5, 2, 1, O[1]); r(6, 1, 2, 4, O[0]); r(2, 3, 1, 2, O[1]); r(11, 3, 1, 2, O[1]); r(1, 8, 2, 1, O[2]); r(11, 8, 2, 1, O[2]); },
      0: (r) => { tige(r, 11, 5, T); r(6, 7, 7, 4, N); r(5, 8, 2, 3, N); r(6, 8, 6, 2, T[1]); r(6, 8, 6, 1, T[0]); r(10, 4, 4, 9, N); r(11, 5, 2, 7, T[1]); r(11, 5, 1, 7, T[0]); },
    };
    const tete = (r, y, C) => { r(2, y, 10, 5, N); r(3, y + 1, 8, 3, C[1]); r(3, y + 1, 8, 1, C[0]); r(3, y + 3, 8, 1, C[2]); }, tige = (r, y, h, C) => { r(5, y, 4, h, N); r(6, y, 1, h, C[0]); r(7, y, 1, h, C[2]); };
    for (const k in F1) { const c = doc.createElement('canvas'); c.width = 14; c.height = 16; const x = c.getContext('2d'); F1[k]((a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); }); doc.documentElement.style.setProperty('--fr-clou-' + k, KIT.css(c)); }
  }
  if (doc) clous();

  // ================================================================== ce qui se passe en ce moment
  let M = null;
  const partage = () => { const p = (UI.partage.frappe = UI.partage.frappe || {}); return p; };
  const passe = (etape, duree) => { M.etape = etape; M.depuis = performance.now(); M.fin = duree ? M.depuis + duree : 0; UI.rendre(); UI.mesurer(); }; // la trempe prend tout l'écran, le don et le bilan demandent de la place : la scène change de taille
  const longueur = (e) => (e.exception ? 3 : F.chant(e).length);
  const plafonne = (s) => s.enclume.q >= F.plafond(s);
  const peutEncore = (s) => { const e = s.enclume; return e.phase === 'choix' && e.flammes > 0 && !plafonne(s); };

  /* pose les anneaux qui restent : le premier commence à se refermer après « attente » */
  function programmer(e, attente) {
    const L = F.chant(e).slice(0, longueur(e)), p = partage(), n0 = e.notes.length; let a = 0; p.encore = undefined; p.anneaux = L.map((c, i) => { a += c.apres; return { a, vole: c.vole, x: c.x, note: i < e.notes.length ? e.notes[i] : null }; });
    const n = p.anneaux[n0]; M.debut = performance.now() + attente - (n ? n.a - n.vole : 0); p.t = performance.now() - M.debut; M.fen = F.fenetres(UI.s, e, assiste());
  }
  function entrerPar(s, e) { // reprendre la pièce là où elle en est
    M = { etape: '', fin: 0, bloque: 0, mot: '', sens: '', ecarts: [], serie: 0, gains: [], faits: [], sort: null, choisi: null, prec: performance.now(), arrivee: performance.now(), fen: { parfait: 60, bien: 140 }, essai: {} };
    if (e.phase !== 'fini') chauffer(e);
    programmer(e, UI.reglages.vus['aide-frappe'] ? ATTENTE : 2400);
    if (e.phase === 'frappe') passe('frappe'); else if (e.phase === 'choix' || e.phase === 'trempe') choix(); else if (e.phase === 'don') passe('don'); else passe('bilan');
  }
  const part = (H) => { const e = UI.s.enclume; return M && ['trempe', 'systeme'].includes(M.etape) ? 1 : e && ['don', 'fini'].includes(e.phase) ? pied(H, e.q) : H < 620 ? 0.57 : H > 780 ? 0.64 : 0.6; };
  const pied = (H, q) => (H > 880 ? 0.54 : H > 780 ? (q > 3 ? 0.45 : 0.5) : q > 3 ? (H < 620 ? 0.32 : 0.38) : H < 620 ? 0.38 : 0.43);                // une Légendaire a plus à raconter : ses dons et ses runes d'un coup d'œil
  /* cuire d'avance les fonds des deux autres tailles : la vapeur ne doit pas attendre le mur */
  function chauffer(e) { const C = root.RIG && root.RIG.SCENES && root.RIG.SCENES.frappe, st = UI.vue && UI.vue.st; if (!C || !C.prechauffer || !st || !st.W) return; const H = UI.app.clientHeight; for (const h of [Math.min(TOILE, H), H * pied(H, 2)]) C.prechauffer(st.W, st.mesure(Math.round(h / 2) * 2).H); }

  // ------------------------------------------------------------------ le jugement
  function juger(note, ecart) { // ecart : millisecondes entre le doigt et l'impact ; null = pas frappé
    const s = UI.s, e = s.enclume, p = partage(), a = p.anneaux[e.notes.length]; if (!a) return;
    a.note = note; M.serie = note === 2 ? M.serie + 1 : 0; M.ecarts.push({ n: e.notes.length, note, v: ecart == null ? M.fen.bien * 1.5 : ecart }); dire(note, ecart);
    const r = F.frapper(s, note); if (r.ok && r.fini) { UI.vu('aide-frappe'); passe('souffle', e.sansFaute ? 1100 : 750); } UI.rendre();
  }
  const sens = (note, ecart) => (note === 2 ? 'Parfait' : ecart == null ? 'Laissé passer' : `${note ? 'Un peu' : 'Trop'} ${ecart < 0 ? 'tôt' : 'tard'}`);
  function dire(note, ecart) { M.note = note; M.mot = note === 2 && M.serie > 1 && M.etape === 'frappe' ? `Parfait${NB}×${M.serie}` : sens(note, ecart); M.coup = (M.coup || 0) + 1; }
  function doigt(ev) { // le doigt s'est posé : quel anneau, à combien du bon moment ?
    const s = UI.s, e = s.enclume, p = partage(), t = (ev && ev.timeStamp ? ev.timeStamp : performance.now()) - M.debut;
    if (M.etape === 'frappe') { const a = p.anneaux[e.notes.length]; if (!a) return; const d = t - a.a; if (d < -M.fen.bien - MOLLE) { M.note = null; M.mot = 'Attends l’anneau'; M.coup = (M.coup || 0) + 1; return; } juger(F.note(s, e, d, assiste()), d); }
    else if (M.etape === 'anneau') { const d = t - p.encore.a; if (d < -M.fen.bien - MOLLE) return; coupDePlus(F.note(s, e, d, assiste()), d); }
  }

  // ------------------------------------------------------------------ le choix, le coup de plus
  function choix() {
    const s = UI.s, e = s.enclume; M.bloque = performance.now() + BLOCAGE; partage().encore = undefined;
    M.echelle = D.qualites.map((_, q) => (q >= F.plafond(s) ? 0 : F.chance(Object.assign(Object.create(s), { enclume: Object.assign({}, e, { q }) }), 1))); // la chance de chaque cran, avec cette pièce-ci
    M.valeur = D.qualites.map((_, q) => F.essai(s, e, q).stat); passe('choix');
  }
  function lancerAnneau() { // un seul anneau, un peu plus vif à chaque cran
    const s = UI.s, e = s.enclume, vole = 1040 - 60 * e.q, p = partage(); M.avant = { q: e.q, flammes: e.flammes }; M.p = F.chance(s, 1); M.mot = ''; M.debut = performance.now(); M.fen = F.fenetres(s, e, assiste()); p.t = 0; p.encore = { a: 380 + vole, vole, note: null }; passe('anneau');
  }
  function coupDePlus(note, ecart, forcer) {
    const s = UI.s, e = s.enclume, p = partage(), av = { q: e.q, flammes: e.flammes }, chance = forcer ? 1 : F.chance(s, note); if (p.encore) p.encore.note = note;
    const r = F.encore(s, note, forcer); if (!r.ok) { choix(); return; }
    M.avant = av; M.p = chance; M.r = r; dire(note, ecart); if (!forcer) UI.son(note === 2 ? 'parfait' : note === 1 ? 'frappe' : 'rate', { pitch: 1 + av.q * 0.08 }); UI.vibre(note === 2 ? 18 : 8);
    const m = 0.03; M.aiguille = forcer ? 0.5 : r.reussi ? m + Math.random() * Math.max(0, chance - 2 * m) : chance + m + Math.random() * Math.max(0, 1 - chance - 2 * m); // où l'aiguille s'arrête : dans la bonne zone, au hasard
    passe('suspense', SUSPENSE + 40);
  }
  function verdict() { const r = M.r; partage().encore = undefined; passe('verdict', r.reussi ? 1000 : 1050); if (r.reussi) M.faits.push(() => { const el = cherche('.fr-verdict'); if (el) KIT.etincelles(el, { n: 14 + r.q * 8 }); }); }
  function tremper() { const s = UI.s, q = s.enclume.q; const r = F.tremper(s); if (!r.ok) return; UI.vu('aide-tremper'); M.eclos = false; passe('trempe', NAISSANCE[q]); }
  /* la pièce est là : l'annonce, puis le don, puis le bilan */
  function nee() {
    const s = UI.s, e = s.enclume, o = J.objet(s, e.objet); if (!o) { UI.sortir(); return; } M.eclos = true;
    const suite = () => { if (M) passe(e.phase === 'don' ? 'don' : 'bilan'); }; if (o.q < 3) { suite(); return; }
    const m = M, st = D.emplacements[o.slot].stat, a = J.apercu(s, o), g = J.nomPlan(o.slot, o.famille, o.t); passe('systeme');
    UI.systeme({ message: UI.fr(['', '', '', 'Pièce Unique enregistrée.', 'Pièce Légendaire. Cité prévenue.', 'Pièce Mythique. Mesurée deux fois.'][o.q]), objet: UI.icoObjet(o, 96), nom: UI.txt(g.complet), sous: UI.txt(UI.genreQ(o)), rarete: o.q,
      lignes: [[st, { atk: 'Attaque', def: 'Défense', pv: 'Vie' }[st], UI.n(J.stat(s, o))], ['puissance', 'Puissance', `${a.puissance[1] >= a.puissance[0] ? '+' : '−'}${UI.n(Math.abs(a.puissance[1] - a.puissance[0]))}`], ...o.runes.map((r) => ['rune-' + r.id, UI.txt(D.runes[r.id].nom), 'I'.repeat(r.rang)])],
      note: o.q > 3 ? (s.histoire.faits.fin ? 'Forgeron : Ilan Courtecendre.' : 'Forgeron : inconnu.') : '', bouton: 'Prendre en main' }).then(() => { if (M === m) suite(); });
  }

  // ================================================================== offert aux autres écrans
  UI.forger = (plan, el, commande) => {
    const s = UI.s, r = F.commencer(s, Object.assign({}, plan, { commande: commande && commande.id ? commande.id : commande || null }));
    if (!UI.tente(r, el)) { if (r.raison === 'occupee') UI.entrer('frappe', { reprise: true }); return false; } return UI.entrer('frappe', {});
  };
  UI.finir = (i, el) => (UI.tente(F.finition(UI.s, +i), el) ? UI.entrer('frappe', {}) : false);
  UI.serie = (plan, n, el) => { const r = F.serie(UI.s, plan, n); if (!UI.tente(r, el)) return false; UI.ouvrir('serie', { plan, n, ids: r.objets.map((o) => o.id), or: r.or, vendus: r.vendus }); return true; };

  // ================================================================== sous la scène
  const clou = (n, i, encours) => `<li class="fr-clou${n == null ? (encours ? ' is-encours' : '') : ' is-' + n}" data-k="c${i}"></li>`;
  const planche = (notes, total, actif) => `<ol class="fr-planche" aria-label="${notes.length} coups sur ${total}">${Array.from({ length: total }, (_, i) => clou(notes[i], i, actif && i === notes.length)).join('')}</ol>`;
  const enc = (e) => ({ slot: e.slot, famille: e.famille, t: e.t });
  const moyenne = (l) => (l.length ? l.reduce((a, n) => a + R.note[n], 0) / l.length : 0);
  /* la règle : au milieu, l'instant juste. Chaque coup y laisse son trait, à gauche trop tôt, à droite trop tard. */
  function regle() {
    const w = M.fen.bien * 1.6, z = (v) => ((v / w) * 50).toFixed(1); return `<div class="fr-regle" style="--b:${z(M.fen.bien)}%;--p:${z(M.fen.parfait)}%" aria-hidden="true"><i class="fr-regle__bien"></i><i class="fr-regle__parfait"></i>${M.ecarts.map((x, i) => `<i class="fr-trait n-${x.note}${i === M.ecarts.length - 1 ? ' is-dernier' : ''}" data-k="t${x.n}" style="left:${(50 + (Math.max(-1, Math.min(1, x.v / w)) * 48)).toFixed(1)}%"></i>`).join('')}</div><p class="fr-regle__mots" aria-hidden="true"><span>tôt</span><span>juste</span><span>tard</span></p>`;
  }
  function rFrappe(s, e) {
    const fini = M.etape === 'souffle', neuf = !UI.reglages.vus['aide-frappe'], prec = fini ? e.precision : moyenne(e.notes), n = longueur(e);
    const mot = fini && e.sansFaute ? `<b class="t-or">Sans faute</b>${s.classe || e.exception ? `<small>${UI.ico('flamme', 24)}une flamme de plus</small>` : ''}` : M.mot ? `<b class="n-${M.note == null ? 'x' : M.note}">${M.mot}</b>` : neuf ? '' : '<b class="n-x">Touche quand il se ferme</b>';
    return `<div class="fr-corps fr-corps--frappe k-plaque k-plaque--rivets">${planche(e.notes, n, !fini)}${neuf && e.notes.length < 1 ? `<p class="k-papier fr-aide">${UI.ico('info', 24)}<span>${UI.texte('aide.frappe')}</span></p>` : `<p class="fr-mot" data-k="m${M.coup || 0}" role="status">${mot}</p>${regle()}`}
      <p class="fr-precision"><span>Précision</span>${UI.jauge(prec, 'k-jauge--s')}<b class="${prec >= 0.95 ? 't-or' : ''}">${e.notes.length ? UI.pct(prec) : '—'}</b></p></div>`;
  }
  /* les six qualités : celle qu'on tient brille, et la chance du prochain pas est écrite entre les gemmes */
  function echelle(s, q) {
    const pl = F.plafond(s); return `<ol class="k-echelle fr-echelle" aria-label="Qualité : ${nomQ(q)}">${D.qualites.map((_, i) => `<li class="q-${i} ${i > pl ? 'is-fermee' : i < q ? 'is-faite' : i === q ? 'is-tenue' : 'is-loin'}" data-k="q${i}">${i > pl ? UI.ico('cadenas', 24) : ''}${i < 5 && i < pl && i >= q ? `<b class="${i === q ? 'is-suite' : ''}">${UI.pct(M.echelle[i])}</b>` : ''}</li>`).join('')}</ol>`;
  }
  const flammes = (n, max) => `<span class="fr-flammes" role="img" aria-label="${n} flammes sur ${max}">${Array.from({ length: max }, (_, i) => `<i data-k="f${i}" class="${i < n ? '' : 'is-morte'}">${UI.ico('flamme', 24)}</i>`).join('')}</span>`;
  const icoStat = (e) => UI.ico(D.emplacements[e.slot].stat, 16);
  /* un seul conseil à la fois, posé au pied de l'enclume : les boutons ne bougent pas */
  const conseil = (s, e) => (!peutEncore(s) ? '' : (F.peutForcer(s) && UI.aide('sort')) || UI.aide(s.classe ? 'choixClasse' : 'choix') || (e.q > 0 && UI.aide('tremper')) || '');
  /* le bouton en fusion va au choix qui rapporte le plus en moyenne, flammes restantes comprises. Le joueur a le droit d'être têtu. */
  function vautLeCoup(s, e) {
    const v = M.valeur, c = M.echelle, suite = (q, f, g) => { const m = c[q] || 0; return m * ici(Math.min(5, q + 1), f - 1, g) + (1 - m) * (!s.classe || !q ? ici(q, f - 1, g) : g ? ici(q, f - 1, 0) : ici(q - 1, f - 1, 0)); }, ici = (q, f, g) => (f > 0 && c[q] ? Math.max(v[q], suite(q, f, g)) : v[q]);
    return suite(e.q, e.flammes, e.grace) > v[e.q];
  }
  function rChoix(s, e) {
    const peut = peutEncore(s), c = peut ? F.chance(s, 1) : 0, q = e.q, f = F.peutForcer(s) && peut, ose = peut && vautLeCoup(s, e), chaud = 'k-btn--chaud fr-gros';
    const risque = !peut ? (e.flammes > 0 && !s.classe && q >= 1 ? '' : e.flammes > 0 ? '' : 'Plus de flamme : le métal est prêt.') : q === 0 || !s.classe ? 'Raté : rien à perdre.' : e.grace ? 'Raté : la Main du maître la retient, une fois.' : `Raté : retombe à <b class="r-${q - 1}">${nomQ(q - 1)}</b>`;
    return `<div class="fr-corps k-plaque k-plaque--rivets">${echelle(s, q)}<div class="fr-etat"><p class="k-titre r-${q}">${nomQ(q)}</p><p class="fr-vaut">${icoStat(e)}${UI.n(M.valeur[q])}</p><i class="k-suite"></i>${f ? UI.btn(`Coup du sort<small>à coup sûr · ×${s.coups}</small>`, { act: 'forcer', ico: 'coupdusort', icoT: 32, cls: 'fr-sort', d: { muet: '' }, aria: `Coup du sort : ${D.qualites[q + 1].nom} à coup sûr, ${s.coups} en réserve` }) : e.flammesMax ? flammes(e.flammes, e.flammesMax) : ''}</div>
      <div class="fr-deux${peut ? '' : ' fr-deux--un'}" data-k="deux">${peut ? UI.btn(`TREMPER<small>garder ${ose ? Qualite(q) : nomQ(q)}</small>`, { act: 'tremper', cls: ose ? 'fr-gros' : chaud }) + UI.btn(`FRAPPER<small>${UI.pct(c)} vers ${nomQ(q + 1)}</small>`, { act: 'frapper', cls: ose ? chaud : 'fr-gros', d: { muet: '' } }) : UI.btn(`TREMPER<small>garder ${nomQ(q)}</small>`, { act: 'tremper', cls: chaud })}</div>
      ${risque || peut ? `<div class="fr-bas"><p class="k-petit">${risque}${q > 0 && s.classe && peut && !e.grace ? ` · ${icoStat(e)}${UI.n(M.valeur[q - 1])}` : ''}</p>${peut ? `<p class="fr-gain t-vert">${UI.ico('hausse', 16)}${icoStat(e)}${UI.n(M.valeur[q + 1])}</p>` : ''}</div>` : ''}</div>`;
  }
  /* le coup de plus : la part de chance peinte sur un rail, et l'aiguille qui s'y arrête */
  function rAnneau(s, e) {
    const a = M.avant, sus = M.etape === 'suspense', v = M.etape === 'verdict', r = M.r, but = Math.min(5, a.q + 1);
    const tete = v ? `<p class="fr-verdict ${r.reussi ? 'is-monte' : r.grace ? 'is-tenu' : 'is-chute'}" data-k="v" role="status">${r.reussi ? `<b class="r-${r.q}">${nomQ(r.q)}</b>` : r.grace ? `<b class="r-${r.q}">${nomQ(r.q)}</b><small>la Main du maître a tenu bon</small>` : r.q < a.q ? `<b>${UI.ico('baisse', 24)}${nomQ(r.q)}</b><small>le métal retombe d’un cran</small>` : `<b class="r-${r.q}">${nomQ(r.q)}</b><small>rien ne bouge</small>`}</p>`
      : `<p class="fr-chance" data-k="c"><b>${UI.pct(M.p)}</b><small>vers ${Qualite(but)}</small></p>`;
    return `<div class="fr-corps fr-corps--anneau k-plaque k-plaque--rivets">${echelle(s, v ? r.q : a.q)}${tete}<div class="fr-rail q-${but}${v ? (r.reussi ? ' is-oui' : ' is-non') : ''}" style="--p:${(M.p * 100).toFixed(1)}%" aria-hidden="true"><i class="fr-rail__oui"></i>${sus || v ? `<i class="fr-aiguille" data-k="a" style="--but:${(M.aiguille * 100).toFixed(1)}%"></i>` : ''}</div>
      <p class="fr-notes">${sus || v ? `<b class="n-${M.note}">${M.mot}</b>` : `<span>Parfait <b class="t-vert">+${Math.round(R.anneau[2] * 100)}</b></span><span>Raté <b class="t-rouge">−${Math.round(-R.anneau[0] * 100)}</b></span>`}</p></div>`;
  }
  // ------------------------------------------------------------------ le don, le nom
  function rDon(s, e) {
    const c = M.choisi; return `<div class="fr-corps k-plaque k-plaque--rivets fr-defile"><h2 class="k-titre">Un don, un seul</h2>${UI.aide('don')}<div class="fr-dons" role="radiogroup" aria-label="Les trois dons">${e.dons.map((id) => `<button class="fr-don" role="radio" aria-checked="${c === id}" data-act="don" data-id="${id}" data-k="${id}">${UI.ico('don-' + id, 48)}<span><b>${UI.txt(D.dons[id].nom)}</b><small>${UI.txt(D.dons[id].texte)}</small></span></button>`).join('')}</div></div>
      <div class="fr-pied">${UI.btn(c ? `Graver ${UI.txt(D.dons[c].nom)}` : 'Choisis un don', { act: 'graver', cls: 'k-btn--chaud k-btn--large', off: !c })}</div>`;
  }
  function rNom(s, e) {
    const o = J.objet(s, e.objet), n = M.nom == null ? o.nom : M.nom; return `<div class="fr-corps k-plaque k-plaque--rivets fr-defile"><header class="fr-tete"><h2 class="k-titre">Son nom</h2><p class="k-petit">${UI.sousObjet(o)}</p></header><label class="k-champ fr-champ"><input type="text" maxlength="18" value="${UI.esc(o.nom || '')}" data-saisie="nom" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="done" aria-label="Le nom de la pièce"></label>${(M.pouvoirs = M.pouvoirs || UI.pouvoirsObjet(o))}</div>
      <div class="fr-pied">${UI.btn(n.trim() ? 'Graver ce nom' : 'Il lui faut un nom', { act: 'nommer', cls: 'k-btn--chaud k-btn--large', off: !n.trim() })}</div>`;
  }
  // ------------------------------------------------------------------ le bilan
  /* une pièce à runes : ses chiffres tiennent sur une ligne, les runes et le don passent au-dessus du pli */
  function chiffres(o) {
    const s = UI.s, a = J.apercu(s, o), st = D.emplacements[o.slot].stat, vaut = Object.assign({}, o, { plus: J.renfortTransmis(J.objet(s, s.porte[o.slot]), o) });
    return `<ul class="fr-chiffres">${[['atk', 'Attaque'], ['def', 'Défense'], ['pv', 'Vie'], ['puissance', 'Puissance']].filter(([k]) => k === st || k === 'puissance' || Math.round(a[k][0]) !== Math.round(a[k][1])).map(([k, nom]) => `<li><small>${nom}</small><b>${UI.ico(k, 16)}${UI.n(k === st ? J.stat(s, vaut) : a[k][1])}</b>${UI.ecart(Math.round(a[k][1] - a[k][0]))}</li>`).join('')}</ul>`;
  }
  /* tout ce qui se calcule une fois : à qui livrer, ce que ça rapporte, si l'on peut recommencer */
  function bilan(s, e, o) {
    const cle = [M.sort, s.porte[o.slot], o.plus, o.don, o.verrou, o.nom, s.commandes.length, s.objets.length, Math.floor(J.lire(s.minerai, e.t)), s.dette.etabli].join('|'); if (M.bilan && M.bilan.cle === cle) return M.bilan;
    const B = (M.bilan = { cle, porte: s.porte[o.slot] === o.id, la: !!J.objet(s, o.id) }), acces = J.acces(s); B.mieux = B.la && !B.porte && J.mieux(s, o); B.libre = B.la && J.libre(s, o);
    if (B.libre && acces.comptoir) { const l = s.commandes.filter((c) => J.commandes.convient(s, c, o)).map((c) => ({ id: c.id, client: c.client, or: J.commandes.paie(s, c, o) })).sort((a, b) => (b.id === e.commande) - (a.id === e.commande) || b.or - a.or); B.livre = l[0]; }
    B.don = B.libre && !B.mieux && UI.pourQui ? UI.pourQui(s, o, 1)[0] || null : null; B.prix = B.la ? J.prix(s, o) : 0; B.eclats = B.la ? J.valeurEclats(o) : 0; B.fondre = acces.renfort || s.classe;
    const p = Object.assign(enc(e), { cat: e.cat, ardent: e.ardent }); B.connu = F.connu(s, e.slot, e.famille, e.t); B.manque = F.manque(s, p); if (B.manque.length && p.cat != null) { const m = F.manque(s, Object.assign({}, p, { cat: null })); if (!m.length) { p.cat = null; B.manque = m; B.sansCat = true; } } B.plan = p; B.plein = s.objets.length >= R.sac; B.encore = B.connu && !B.manque.length && !B.plein;
    B.fiche = `${B.la && !B.porte && o.runes.length ? chiffres(o) : UI.statsObjet(o, B.la)}${UI.pouvoirsObjet(o)}`; const n = J.nomPlan(o.slot, o.famille, o.t); B.nom = UI.txt(o.nom || n.complet); B.sous = o.nom ? UI.txt(n.complet) : UI.sousObjet(o);
    B.pourquoi = !B.connu ? '' : B.plein ? UI.texte('raisons.sac') : B.manque.length ? B.manque.map((m) => `${UI.ico(UI.icoMatiere(m.type, m.i), 24)}${UI.n(m.a)}/${UI.n(m.besoin)}`).join(' ') : ''; return B;
  }
  /* l'histoire a quelque chose à dire dès qu'on aura quitté l'enclume */
  const attendu = (s) => { const h = s.histoire, x = Object.create(s, { enclume: { value: null } }); return h.file.length > 0 || J.histoire.scenes.some((c) => !h.faits[c.id] && !(c.vie && s.vie > c.vie) && c.si(x)); };
  function rBilan(s, e) {
    const o = J.objet(s, e.objet) || M.objet; if (!o) return ''; M.objet = o; const B = bilan(s, e, o), fait = M.sort, suite = attendu(s), encor = B.encore && !suite;
    const chaud = 'k-btn--chaud fr-chaud', principal = fait || B.porte ? null : B.livre && B.livre.id === e.commande ? 'livrer' : B.mieux ? 'porter' : B.livre ? 'livrer' : B.don ? 'donner' : B.libre && !suite && s.histoire.faits.depart && J.dette.reste(s) ? 'vendre' : null; // endetté : une pièce de trop se vend
    const porter = (cls) => UI.btn('Porter', { act: 'porter', ico: 'porter', cls, d: { muet: '' } }), livrer = (cls) => UI.btn(`Livrer à ${UI.nomGens(B.livre.client)}<small>${UI.ico('or', 16)}${UI.n(B.livre.or)}</small>`, { act: 'livrer', ico: 'commande', cls, d: { id: B.livre.id, muet: '' } });
    const encore = (cls) => UI.btn(`Forger encore${B.sansCat ? '<small>sans catalyseur</small>' : B.plan.ardent && s.ardents >= 1 ? '<small>avec un lingot ardent</small>' : ''}`, { act: 'encore', ico: cls === chaud ? 0 : 'marteau', cls });
    const donner = (cls) => UI.btn(`Donner à ${UI.nomRecrue(B.don.id)}<small>${B.don.reve ? (D.recrue[B.don.id].f ? 'elle en rêvait' : 'il en rêvait') : `force +${UI.n(Math.round(B.don.gain))}`}</small>`, { act: 'donner', cls, d: { id: B.don.id, i: B.don.i, muet: '' } });
    const grand = principal === 'donner' ? donner(chaud) : principal === 'livrer' ? livrer(chaud) : principal === 'porter' ? porter(chaud) : principal === 'vendre' ? UI.btn(`Vendre<small>${UI.ico('or', 16)}${UI.n(B.prix)}</small>`, { act: 'vendre', ico: 'vendre', cls: chaud, d: { muet: '' } }) : encor ? encore(chaud) : UI.btn('Continuer', { act: 'garder', cls: chaud });
    const cotes = [], pile = (t, act, ico, sous, d) => UI.btn(`${t}${sous ? `<small>${sous}</small>` : ''}`, { act, ico, icoT: 24, cls: 'k-btn--pile', d });
    if (!fait && B.la && !B.porte) { if (principal !== 'porter' && B.mieux) cotes.push(pile('Porter', 'porter', 'porter', '', { muet: '' })); if (principal !== 'livrer' && B.livre) cotes.push(pile('Livrer', 'livrer', 'commande', UI.n(B.livre.or), { id: B.livre.id, muet: '' })); if (principal !== 'donner' && B.don) cotes.push(pile('Donner', 'donner', 'membre', `+${UI.n(Math.round(B.don.gain))}`, { id: B.don.id, i: B.don.i, muet: '' })); if (principal || encor) cotes.push(pile('Garder', 'garder', 'sac')); if (B.libre) { if (principal !== 'vendre') cotes.push(pile('Vendre', 'vendre', 'vendre', UI.n(B.prix), { muet: '' })); if (B.fondre) cotes.push(pile('Fondre', 'fondre', 'fondre', `${UI.ico('eclats', 16)}${UI.n(B.eclats)}`, { muet: '' })); } }
    else { if (encor) cotes.push(pile('Retour', 'garder', 'gauche')); if (fait === 'vendue' || fait === 'fondue') cotes.push(pile('Annuler', 'annuler', 'annuler')); }
    const etat = fait || (B.porte ? 'portée' : ''), gain = M.gain;
    return `<div class="fr-corps k-plaque k-plaque--rivets fr-defile"><header class="fr-tete"><div><h2 class="k-titre r-${o.q}">${B.nom}${o.plus ? ` +${o.plus}` : ''}</h2>${o.nom || M.gains.length ? `<p class="fr-gains">${o.nom && M.gains.length < 2 ? `<span class="t-2">${B.sous}</span>` : ''}${M.gains.map((g) => `<span data-k="${g[0]}">${UI.ico(g[0], 16)}${g[1]}</span>`).join('')}</p>` : `<p class="k-petit">${B.sous}</p>`}</div>${etat ? `<p class="k-tampon fr-tampon is-frappe" data-k="t${etat}">${UI.maj(etat)}</p>` : ''}</header>
      ${gain ? `<p class="fr-recu" data-k="recu${etat}">${gain}</p>` : ''}${B.mieux && !fait ? UI.aide('porter') : ''}${B.fiche}</div>
      <div class="fr-pied"><div class="fr-actions">${grand}${principal && encor ? UI.btn('', { act: 'encore', ico: 'marteau', icoT: 32, cls: 'k-btn--carre fr-carre', aria: 'Forger encore' }) : ''}</div>${cotes.length ? `<div class="fr-cotes${cotes.length < 3 || o.runes.length ? ' is-peu' : ''}" style="--n:${cotes.length}">${cotes.join('')}</div>` : ''}${!B.encore && B.pourquoi && !principal ? `<p class="fr-manque k-petit">Pour la refaire : ${B.pourquoi}</p>` : ''}</div>`;
  }

  // ================================================================== les gestes
  const pret = () => M && performance.now() >= M.bloque;
  const partir = () => { // la pièce vendue ou fondue se reprend encore, une fois dehors
    const cede = M && ['vendue', 'fondue'].includes(M.sort), f = cede && M.sort === 'fondue', texte = cede && M.recu; UI.sortir(); if (cede && UI.regret) UI.regret(`${f ? 'Fondue' : 'Vendue'} : ${texte}`, f ? 'eclats' : 'or');
  };
  function sorti(etat, gain) { M.sort = etat; M.gain = gain || ''; M.bloque = performance.now() + 200; M.faits.push(() => { const el = cherche('.fr-tampon'); if (el) KIT.etincelles(el, { n: 10 }); }); UI.rendre(); }
  async function ceder(faire, etat, dire1, el) { // vendre ou fondre : une grande œuvre demande qu'on le répète
    const s = UI.s, e = s.enclume, o = J.objet(s, e.objet), m = M; if (!o || !pret()) return;
    if (o.q >= 4 && !(await UI.demander({ titre: etat === 'vendue' ? 'La vendre ?' : 'La fondre ?', texte: `${UI.nomObjet(o)}, ${UI.txt(UI.genreQ(o))}. Contre ${etat === 'vendue' ? `${UI.n(J.prix(s, o))} or` : `${UI.n(J.valeurEclats(o))} éclats`}.`, oui: etat === 'vendue' ? 'Vendre' : 'Fondre', non: 'Garder', danger: true }))) return;
    if (M !== m) return; const r = faire(s, [o.id]); if (UI.tente(r.ok ? r : { ok: false, raison: 'objet' }, el)) { M.recu = etat === 'vendue' ? `<b class="t-or">+${UI.n(r.or)}</b> or` : `<b class="r-2">+${UI.n(r.eclats)}</b> ${r.eclats > 1 ? 'éclats' : 'éclat'}`; sorti(etat, dire1(r)); }
  }
  const actions = {
    tremper() { if (M.etape === 'choix' && pret()) tremper(); },
    frapper() { if (M.etape === 'choix' && pret() && peutEncore(UI.s)) { UI.vu(UI.s.classe ? 'aide-choixClasse' : 'aide-choix'); lancerAnneau(); } },
    forcer() { if (M.etape === 'choix' && pret() && F.peutForcer(UI.s)) { UI.vu('aide-sort'); coupDePlus(2, 0, true); M.mot = 'Le sort plie'; } },
    don(d) { M.choisi = d.id; UI.vu('aide-don'); }, nom(d) { M.nom = d.valeur; },
    graver() { if (M.choisi && F.choisirDon(UI.s, M.choisi).ok) { const el = cherche('.fr-don[aria-checked=true]'); if (el) KIT.etincelles(el, { n: 20 }); passe('nom'); } },
    nommer(d, el) { const s = UI.s, e = s.enclume; if (M.nom != null && !UI.tente(F.nommer(s, e.objet, M.nom), el)) return; M.bloque = performance.now() + BLOCAGE; UI.son('frappe', { pitch: 1.3 }); passe('bilan'); },
    porter(d, el) { const s = UI.s; if (!pret()) return; const r = J.porter(s, s.enclume.objet); if (UI.tente(r, el)) { UI.vu('aide-porter'); sorti('portée', r.transmis ? `${UI.ico('renforcer', 24)}Le renfort suit : +${r.transmis}` : ''); } },
    async livrer(d, el) { // livrée, elle ne revient pas : une Légendaire se demande deux fois
      const s = UI.s, o = J.objet(s, s.enclume.objet), m = M; if (!pret() || !o) return; const c = s.commandes.find((x) => x.id === +d.id);
      if (o.q >= 4 && c && !(await UI.demander({ titre: `La livrer à ${UI.nomGens(c.client)} ?`, texte: `${UI.nomObjet(o)}, ${UI.txt(UI.genreQ(o))}. Elle ne reviendra pas.`, oui: 'Livrer', non: 'Garder', danger: true }))) return;
      if (M !== m) return; const r = J.commandes.livrer(s, +d.id, s.enclume.objet); if (UI.tente(r, el)) sorti('livrée', `${UI.ico('or', 24)}<b class="t-or">+${UI.n(r.or)}</b>${UI.ico('renom', 24)}<b>+${UI.n(r.renom)}</b>`); },
    async donner(d, el) { // à un membre de la guilde : elle quitte le sac, pas la maison
      const s = UI.s, o = J.objet(s, s.enclume.objet), m = M; if (!pret() || !o) return; if ((o.q >= 4 || o.nom) && !(await UI.demander({ titre: `La donner à ${UI.nomRecrue(d.id)} ?`, texte: `${UI.nomObjet(o)}, ${UI.txt(UI.genreQ(o))}. Tu pourras la reprendre quand tu voudras.`, oui: 'Donner', non: 'Garder' }))) return;
      if (M !== m) return; const r = J.guilde.equiper(s, d.id, +d.i, o.id); if (UI.tente(r, el, 'equiper')) sorti('donnée', `${UI.ico('force', 24)}<b class="t-vert">+${UI.n(r.force[1] - r.force[0])}</b> pour ${UI.nomRecrue(d.id)}`); },
    vendre: (d, el) => ceder(J.vendre, 'vendue', (r) => `${UI.ico('or', 24)}<b class="t-or">+${UI.n(r.or)}</b>`, el),
    fondre: (d, el) => ceder(J.fondre, 'fondue', (r) => `${UI.ico('eclats', 24)}<b>+${UI.n(r.eclats)}</b>`, el),
    annuler(d, el) { if (UI.tente(J.annuler(UI.s), el, 'fonte')) { M.sort = null; M.gain = ''; } },
    encore(d, el) { const s = UI.s, e = s.enclume; if (!pret() || !M.bilan) return; const c = e.commande && s.commandes.some((x) => x.id === e.commande) ? e.commande : null; UI.forger(M.bilan.plan, el, c); },
    garder: () => { if (pret()) partir(); }, partir,
  };

  // ================================================================== le mode
  UI.mode('frappe', {
    musique: 'forge', hauteur: (H) => Math.min(TOILE, H * part(H)), scene: () => ({ nom: 'frappe', params: {} }), actions,
    entrer(s) { if (s.enclume) entrerPar(s, s.enclume); else M = null; },
    sortir(s) { if (M && s.enclume && s.enclume.phase === 'fini') F.ranger(s); M = null; UI.partage.frappe = undefined; },
    rendre(s) {
      const e = s.enclume; if (!M || !e) return ''; switch (M.etape) {
        case 'frappe': case 'souffle': return rFrappe(s, e); case 'choix': return rChoix(s, e); case 'anneau': case 'suspense': case 'verdict': return rAnneau(s, e);
        case 'don': return rDon(s, e); case 'nom': return rNom(s, e); case 'bilan': return rBilan(s, e); default: return `<div class="fr-corps fr-corps--noir"></div>`;
      }
    },
    sur(s) {
      const e = s.enclume; if (!M || !e) return ''; const o = e.objet && (J.objet(s, e.objet) || M.objet), ne = ['trempe', 'systeme', 'don', 'nom', 'bilan'].includes(M.etape);
      return ne ? (M.eclos !== false && o ? `<p class="fr-banniere" data-k="b">${UI.banniere(o.q, UI.txt(UI.genreQ(o)))}</p>` : '') : `${M.etape === 'choix' || (M.etape === 'frappe' && !M.coup) ? `<p class="k-enseigne fr-enseigne" data-k="e">${UI.nomPlan(enc(e))}${e.ardent ? UI.ico('ardents', 24) : ''}</p>` : ''}${M.etape === 'choix' ? `<div class="fr-conseil">${conseil(s, e)}</div>` : ''}${['frappe', 'choix'].includes(M.etape) ? `<button class="k-btn k-btn--nu fr-partir" data-act="partir" aria-label="Plus tard">${UI.ico('fermer', 24)}</button>` : ''}`;
    },
    pointe(ev) {
      if (!M) return; if (M.etape === 'frappe' || M.etape === 'anneau') doigt(ev);
      else if (M.etape === 'suspense') { if (performance.now() - M.depuis > 120) { abrege(); M.fin = 1; } } else if (M.etape === 'verdict' || M.etape === 'souffle') { if (performance.now() - M.depuis > 180) M.fin = 1; } else if (M.etape === 'trempe') { if (performance.now() - M.depuis > 200) { abrege(); M.fin = 1; } }
    },
    image(dt, t, s) {
      const e = s.enclume; if (!M || !e) { UI.sortir(); return; } const p = partage(), c = scene();
      while (M.faits.length) M.faits.shift()();
      if (M.etape === 'frappe' || M.etape === 'anneau') {
        const trou = t - M.prec; if (trou > 400) M.debut += trou; // l'écran s'est arrêté (appel, onglet caché) : le chant aussi
        if (M.etape === 'frappe' && !e.notes.length && c && c.pret === false && t - M.arrivee < 4000) M.debut = Math.max(M.debut, t + ATTENTE); // la scène se dessine encore : on l'attend
        p.t = t - M.debut; if (M.etape === 'frappe') { const a = p.anneaux[e.notes.length]; if (a && p.t > a.a + M.fen.bien + GRACE) juger(0, null); } else if (p.t > p.encore.a + M.fen.bien + GRACE) coupDePlus(0, null);
      } else p.t = t - M.debut;
      M.prec = t; if (M.etape === 'trempe' && !M.eclos && t - M.depuis > ECLOSION[e.q]) { M.eclos = true; UI.rendre(); }
      if (M.fin && t >= M.fin) { M.fin = 0; if (M.etape === 'souffle') choix(); else if (M.etape === 'suspense') verdict(); else if (M.etape === 'verdict') choix(); else if (M.etape === 'trempe') nee(); }
    },
    evenement(ev, s) { // les petites fiertés de la trempe
      if (!M) return; const g = M.gains, dit = (ico, x) => { if (!g.some((y) => y[0] === ico)) g.push([ico, x]); };
      if (ev.type === 'forge:fini' && ev.premiere && ev.objet) dit('gemme-' + Math.min(5, ev.objet.q), `Première ${UI.txt(D.qualites[ev.objet.q].f)}`); else if (ev.type === 'maitrise') dit('etoile', `Maîtrise${NB}${ev.etoiles}`); else if (ev.type === 'niveau') dit('xp', `Forge niveau${NB}${ev.n}`); else if (ev.type === 'coupdusort' && s.classe) dit('coupdusort', 'Coup du sort');
    },
  });

  // ================================================================== la série : tout sur l'établi
  const aCeder = (s, p, garde) => { const promis = UI.promises ? UI.promises(s) : new Set(); return p.ids.filter((id) => { const o = J.objet(s, id); return o && J.libre(s, o) && id !== garde && !promis.has(id); }); }; // ni la meilleure, ni celle qu'un client attend
  UI.feuille('serie', {
    titre: 'La série',
    sortir(s, p) { if (p.cede && UI.regret) UI.regret(`${p.cede.n > 1 ? `${UI.n(p.cede.n)} pièces vendues` : 'Vendue'} : <b class="t-or">+${UI.n(p.cede.or)}</b> or`, 'or'); }, // la feuille se ferme, le regret reste
    rendre(s, p) {
      const l = p.ids.map((id) => J.objet(s, id)).filter(Boolean); if (!p.classes || p.n0 !== l.length + '|' + D.ordre.map((k) => s.porte[k])) { p.n0 = l.length + '|' + D.ordre.map((k) => s.porte[k]); p.classes = l.map((o) => ({ o, mieux: J.mieux(s, o), v: J.stat(s, o) })).sort((a, b) => b.mieux - a.mieux || b.v - a.v || b.o.runes.length - a.o.runes.length); }
      const par = [0, 1, 2].map((q) => l.filter((o) => o.q === q).length);
      return `<div class="k-pile fr-serie"><header class="k-ligne"><h2 class="k-titre k-suite">${UI.nomPlan(p.plan)}</h2>${par.map((n, q) => (n ? `<span class="fr-compte">${UI.ico('gemme-' + q, 24)}<b class="r-${q}">${n}</b></span>` : '')).join('')}</header>${p.vendus ? `<p class="fr-recu">${UI.ico('or', 24)}<b class="t-or">+${UI.n(p.or)}</b><span class="k-petit">${p.vendus} vendue${p.vendus > 1 ? 's' : ''} d’office</span></p>` : ''}
        ${l.length ? `<div class="k-grille">${p.classes.map((c) => UI.caseObjet(c.o, { mieux: c.mieux, porte: s.porte[c.o.slot] === c.o.id })).join('')}</div>` : UI.vide('serie', p.cede ? 'L’établi est vide.' : 'Tout est parti d’office.')}</div>`;
    },
    pied(s, p) {
      const c = p.classes || [], b = c[0] && c[0].mieux && J.objet(s, c[0].o.id) ? c[0].o : null, l = aCeder(s, p, b ? b.id : -1), n = l.length ? (p.val && p.val.n === l.length ? p.val.or : (p.val = { n: l.length, or: l.reduce((a, id) => a + J.prix(s, J.objet(s, id)), 0) }).or) : 0;
      const manque = F.manque(s, Object.assign({}, p.plan, { cat: null })).length > 0;
      return `<div class="fr-pied fr-pied--serie">${b ? UI.btn(`Porter la meilleure<small>${UI.ico(D.emplacements[b.slot].stat, 16)}${UI.n(c[0].v)}</small>`, { act: 'porter', d: { id: b.id, muet: '' }, cls: 'k-btn--chaud k-btn--large' }) : UI.btn(`Encore ×${p.n}`, { act: 'encore', cls: 'k-btn--chaud k-btn--large', off: manque })}<div class="fr-cotes" style="--n:2">${l.length ? UI.btn(`Vendre ${b || l.length < c.length ? (l.length > 1 ? `les ${l.length} autres` : 'l’autre') : 'tout'}<small>${UI.ico('or', 16)}${UI.n(n)}</small>`, { act: 'vendre', d: { muet: '' } }) : p.cede ? UI.btn('Annuler', { act: 'annuler', ico: 'annuler' }) : ''}${b ? UI.btn(`Encore ×${p.n}`, { act: 'encore', off: manque }) : UI.btn('Fermer', { act: 'fermer' })}</div>${manque ? `<p class="k-petit fr-manque">${UI.texte('raisons.materiaux')}</p>` : ''}</div>`;
    },
    actions: {
      porter(d, el) { UI.tente(J.porter(UI.s, +d.id), el); }, encore(d, el) { const p = UI.etat.feuilles[UI.etat.feuilles.length - 1].params, r = F.serie(UI.s, p.plan, p.n); if (UI.tente(r, el)) Object.assign(p, { ids: r.objets.map((o) => o.id), or: r.or, vendus: r.vendus, classes: null, val: null, cede: false }); },
      vendre(d, el) { const s = UI.s, p = UI.etat.feuilles[UI.etat.feuilles.length - 1].params, b = p.classes[0] && p.classes[0].mieux ? p.classes[0].o.id : -1, r = J.vendre(s, aCeder(s, p, b)); if (UI.tente(r.ok ? r : { ok: false, raison: 'objet' }, el)) { p.cede = { n: r.n, or: r.or }; p.val = null; } },
      annuler(d, el) { const p = UI.etat.feuilles[UI.etat.feuilles.length - 1].params; if (UI.tente(J.annuler(UI.s), el, 'fonte')) { p.cede = false; p.val = null; p.classes = null; } },
    },
  });

  // ================================================================== le renfort : un anneau, un coup
  // Le verdict ne chasse personne : « Encore » relance l'anneau tout de suite, et si le fil rouge pense à une autre pièce, elle attend à côté.
  let N = null; const finRenfort = () => { const id = N && N.id; UI.sortir(); if (J.objet(UI.s, id)) UI.ouvrir('renforcer', { id }); };
  function renforcer(note, ecart) {
    const s = UI.s; partage().encore.note = note; N.p = J.renfort.chance(s, J.objet(s, N.id), note); const r = J.renfort.faire(s, N.id, { note, protege: N.protege, forcer: N.forcer });
    N.mot = sens(note, ecart); N.note = note; if (!UI.tente(r)) { finRenfort(); return; }
    N.r = r; N.etape = 'suspense'; N.fin = performance.now() + 330; UI.son(note === 2 ? 'parfait' : note ? 'frappe' : 'rate'); UI.rendre();
  }
  function armer(s, id, protege, forcer, attente) {
    const o = J.objet(s, +id), t = performance.now(), vole = 1000; N = null; if (!o) return; UI.partage.frappe = { t: 0, anneaux: [], encore: { a: attente + vole, vole, note: null } };
    N = { id: o.id, protege: !!protege, forcer: !!forcer, avant: o.plus, perd: J.renfort.perd(o), p: J.renfort.chance(s, o, 0), etape: 'anneau', debut: t, arrivee: t, prec: t, fen: F.fenetres(s, o, assiste()) };
  }
  function apresCoup(s) { // ce que l'on propose une fois le verdict tombé, calculé une seule fois
    const o = J.objet(s, N.id), max = o.plus >= R.renfort.max, protege = N.protege && J.renfort.perd(o), m = max ? { raison: 'max' } : UI.manqueRenfort ? UI.manqueRenfort(s, o, protege) : null, x = J.portes(s).filter((y) => y.id !== N.id && y.plus < Math.min(8, max ? 8 : o.plus + 1) && J.renfort.cout(s, y).or < s.or * 0.4).sort((a, b) => a.plus - b.plus)[0] /* portée, en retard et pas ruineuse */, c = max ? null : J.renfort.cout(s, o);
    return { max, m, c, protege, autre: x && !(UI.manqueRenfort && UI.manqueRenfort(s, x)) ? x : null, p: max ? 0 : J.renfort.chance(s, o, 0), perd: !max && J.renfort.perd(o), plus: o.plus };
  }
  function rSuite(s) {
    const S = N.suite, x = S.autre, hasard = S.perd && !S.protege && S.p < 0.7, encore =                      // au-delà de +5, sans protection : le bouton en fusion conseille de s'arrêter
      S.m ? '' : UI.btn(`Encore : +${S.plus + 1}<small>${UI.pct(S.p)} · ${UI.ico('or', 16)}${UI.n(S.c.or)}${S.protege ? ` · ${UI.ico('eclats', 16)}${UI.n(S.c.eclats)}` : ''}</small>`, { act: 'encore', cls: hasard ? 'fr-chaud' : 'k-btn--chaud fr-chaud', d: { muet: '' } });
    return `<div class="fr-pied" data-k="suite"><div class="fr-actions">${encore || UI.btn('Continuer', { act: 'partir', cls: 'k-btn--chaud fr-chaud' })}${x ? `<button class="k-btn fr-autre" data-act="autre" data-muet data-id="${x.id}" aria-label="Au tour de ${UI.nomObjet(x)}">${UI.icoObjet(x, 32)}<span>+${x.plus + 1}</span></button>` : ''}${encore ? UI.btn('Assez', { act: 'partir', cls: hasard ? 'k-btn--chaud' : '' }) : ''}</div></div>`;
  }
  const calme = () => performance.now() - N.depuis > 250;                                                      // le doigt qui vient de frapper ne choisit pas la suite
  UI.mode('renfort', {
    musique: 'forge', hauteur: (H) => H * 0.6, scene: (s, p) => ({ nom: 'frappe', params: { mode: 'renfort', objet: +p.id } }), actions: {
      partir: () => { if (N && (N.etape !== 'verdict' || calme())) finRenfort(); },
      encore() { if (N && N.etape === 'verdict' && calme() && !N.suite.m) { armer(UI.s, N.id, N.suite.protege, false, 200); UI.rendre(); } },
      autre(d) { if (N && N.etape === 'verdict' && calme()) UI.entrer('renfort', { id: +d.id }); },
    },
    entrer(s, p) { armer(s, p.id, p.protege, p.forcer, UI.reglages.vus['renfort-vu'] ? 350 : ATTENTE); },
    sortir() { UI.partage.frappe = undefined; },
    sur: (s) => { const o = N && J.objet(s, N.id); return o ? `<p class="k-enseigne fr-enseigne">${UI.nomObjet(o)}</p>${N.etape !== 'suspense' ? `<button class="k-btn k-btn--nu fr-partir" data-act="partir" aria-label="Revenir">${UI.ico('fermer', 24)}</button>` : ''}` : ''; },
    rendre(s) {
      const o = N && J.objet(s, N.id); if (!o) return ''; const v = N.etape === 'verdict', r = N.r, chute = v && r.plus < r.avant;
      return `<div class="fr-corps fr-corps--anneau k-plaque k-plaque--rivets"><p class="fr-plus${v ? (r.reussi ? ' is-monte' : ' is-chute') : ''}" data-k="p${N.etape === 'verdict' ? 1 : 0}" role="status">${v ? `<b class="${r.reussi ? 't-or' : ''}">+${r.plus}</b>` : `<b>+${N.avant}</b>${UI.ico('droite', 24)}<b class="t-or">+${N.avant + 1}</b>`}</p>
        ${v ? '' : `<div class="fr-rail q-4" style="--p:${(N.p * 100).toFixed(1)}%" aria-hidden="true"><i class="fr-rail__oui"></i></div>
        <p class="fr-chance fr-chance--s" data-k="c"><b>${UI.pct(N.p)}</b></p>`}
        <p class="fr-notes">${v ? `<b class="${r.reussi ? 't-vert' : 't-rouge'}">${r.reussi ? 'Le métal a pris.' : chute ? 'Un niveau de moins.' : r.protege ? 'Les éclats ont tenu.' : 'Rien ne bouge.'}</b>` : N.mot ? `<b class="n-${N.note}">${N.mot}</b>` : `<span>Parfait <b class="t-vert">+${Math.round(R.renfort.coup[2] * 100)}</b></span><span>Bien <b class="t-vert">+${Math.round(R.renfort.coup[1] * 100)}</b></span>`}</p>
        <p class="k-petit fr-risque">${v ? (N.suite.m ? (N.suite.max ? 'À +10, plus rien à lui apprendre.' : UI.raison(N.suite.m)) : N.suite.perd && !N.suite.protege ? `<span class="t-rouge">Le prochain échec : +${N.suite.plus - 1}</span>` : N.suite.protege ? `${UI.ico('protege', 24)}Toujours protégée` : '') : N.protege && N.perd ? `${UI.ico('protege', 24)}Protégée` : N.perd ? `Un échec : +${N.avant - 1}` : 'Un échec : rien de perdu'}</p></div>${v ? rSuite(s) : ''}`;
    },
    pointe(ev, s) {
      if (!N) return; if (N.etape === 'anneau') { const d = (ev && ev.timeStamp ? ev.timeStamp : performance.now()) - N.debut - partage().encore.a; if (d < -N.fen.bien - MOLLE) return; renforcer(F.note(s, J.objet(s, N.id), d, assiste()), d); }
    },
    image(dt, t, s) {
      if (!N || !J.objet(s, N.id)) { UI.sortir(); return; } const p = partage(), c = scene(); if (N.etape === 'anneau') { const trou = t - N.prec; if (trou > 400) N.debut += trou; if (c && c.pret === false && t - N.arrivee < 4000) N.debut = t; p.t = t - N.debut; if (p.t > p.encore.a + N.fen.bien + GRACE) renforcer(0, null); }
      N.prec = t; if (N.fin && t >= N.fin) { N.fin = 0; if (N.etape === 'suspense') { p.encore = undefined; N.suite = apresCoup(s); N.etape = 'verdict'; N.depuis = t; UI.vu('renfort-vu'); UI.rendre(); } }
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
