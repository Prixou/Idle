/* Interface, écran du héros : la fiche de personnage (Ilan, ses dix pièces, ses attributs, ses pouvoirs) et le sac à dos.
   Grand écran : la fiche est une fenêtre posée sur la cité de nuit, le sac une autre, et l'infobulle se glisse entre les deux. Téléphone : la fiche, le sac et le livre sont trois pages.
   Le livre des œuvres est dans ecran-livre.js, les cadres dans cadres.js, les bulles dans infobulle.js. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, R = D.regles, F = J.forge, K = J.creuset, KIT = root.KIT, NB = '\u00a0';
  const temps = () => root.performance.now();
  /* les choix du joueur sur cet écran : ils disparaissent avec la partie */
  const etat = () => UI.etat.heros || (UI.etat.heros = { filtre: '', tri: 'force', cherche: '' });
  const hauteur = () => (UI.app ? UI.app.clientHeight : 700), petit = () => !UI.large() && hauteur() < 820, serre = () => (UI.large() ? hauteur() < 720 : true); // petit écran : la scène n'a pas la place de porter les cases ; serré : des images de 32 px

  // ================================================================== le sac, examiné une seule fois par changement
  // Comparer une pièce rejoue toutes les statistiques : on ne le fait que si le sac, l'équipement ou la force ont bougé.
  let vu = { s: null, cle: 0, t: 0 }; const SIGNES = { commande: 'commande', contrat: 'contrat', recette: 'arsenal' };
  function sac(s) {
    let c = J.puissance(s) | 0; for (const o of s.objets) c = (Math.imul(c, 31) + o.id * 97 + o.plus * 13 + o.t * 7 + o.q + (o.verrou ? 5 : 0) + (o.neuf ? 3 : 0) + (o.gemmes || []).length * 11) | 0; for (const k of D.corps) c = (Math.imul(c, 31) + (s.porte[k] || 0)) | 0; c = (c + s.commandes.length * 7 + s.contrats.n * 3) | 0;
    if (vu.s === s && vu.cle === c && temps() - vu.t < 15000) return vu;
    const base = J.puissance(s), l = [], meilleur = {}, porte = new Set(D.corps.map((k) => s.porte[k]));
    for (const o of s.objets) { const p = porte.has(o.id), f = p ? base : J.apercu(s, o).puissance[1], x = { o, porte: p, f, mieux: !p && f > base * 1.004, signe: '' }; if (!p && !o.emb) for (const u of K.usages(s, o)) if (SIGNES[u.type]) { x.signe = SIGNES[u.type]; break; } l.push(x); if (x.mieux && (!meilleur[o.slot] || meilleur[o.slot].f < f)) meilleur[o.slot] = x; }
    return (vu = { s, cle: c, t: temps(), l, meilleur, nMieux: Object.keys(meilleur).length, surplus: ((promis) => J.surplus(s, 2).filter((id) => !promis.has(id)).length)(UI.promises(s)), fusions: K.ouvert(s) ? K.prevoir(s, 2).fusions : 0, tries: {} });
  }
  const RANG = Object.fromEntries(D.corps.map((k, i) => [k, i])), sansAccent = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  /* la liste montrée : ce qu'on porte d'abord, puis selon le tri choisi */
  function liste(s, filtre, tri, mot) {
    const v = sac(s), k = filtre + '|' + tri + '|' + mot; if (v.tries[k]) return v.tries[k]; const m = sansAccent(mot || ''), g = UI.groupes[filtre];
    return (v.tries[k] = v.l.filter((x) => (!g || g.includes(x.o.slot)) && (!m || sansAccent([J.nomObjet(x.o), D.emplacements[x.o.slot].nom, J.metal(x.o.t).nom, D.qualites[x.o.q].nom, x.o.ens ? D.ensembles[x.o.ens].nom : '', x.o.famille ? D.familles[x.o.famille].nom : ''].join(' ')).includes(m))).sort((a, b) => b.porte - a.porte || (a.porte ? RANG[a.o.slot] - RANG[b.o.slot] : tri === 'neuf' ? b.o.id - a.o.id : tri === 'qualite' ? b.o.q - a.o.q || b.o.t - a.o.t || b.f - a.f : b.mieux - a.mieux || b.f - a.f || b.o.id - a.o.id)));
  }

  // ================================================================== la puissance roule jusqu'à sa valeur
  const P = { s: null, but: 0, vu: 0, roule: false, gain: 0, t: -1e9, stats: null, av: null };
  function suivrePuissance(s) {
    const n = J.puissance(s), st = J.stats(s); if (P.s !== s) { P.s = s; P.but = P.vu = n; P.gain = 0; P.stats = st; P.av = null; return; }
    if (P.stats !== st) { if (P.stats && P.but !== n && (!P.av || temps() - P.t > 1200)) P.av = P.stats; P.stats = st; }
    if (n === P.but) return; const suite = temps() - P.t < 1200; P.gain = (suite ? P.gain : 0) + n - P.but; P.but = n; P.t = temps(); if (P.roule) return; P.roule = true;
    root.requestAnimationFrame(function pas() { const e = P.but - P.vu; P.vu = UI.calme() || Math.abs(e) < 1 ? P.but : P.vu + e * 0.14; const el = UI.app && UI.app.querySelector('.he-force b'); if (el) el.textContent = UI.n(Math.round(P.vu)); if (P.vu === P.but) { P.roule = false; return; } root.requestAnimationFrame(pas); });
  }

  // ================================================================== LA FICHE
  const planVide = (s, slot) => { let t = s.chasse.zoneMax; while (t >= 0 && !F.plan(s, slot, t)) t--; return t < 0 ? null : { slot, famille: slot === 'arme' ? J.stats(s).famille : undefined, t }; };
  const place = (s, slot) => { // un emplacement : la pièce portée, un creux qui mène à l'enclume, ou un cadenas
    const o = J.objet(s, s.porte[slot]), m = sac(s).meilleur[slot], nom = D.emplacements[slot].nom, px = serre() ? 32 : 48; if (o) return UI.caseObjet(o, { mieux: !!m, px });
    if (!F.ouvert(s, slot)) return `<span class="k-case k-case--vide he-ferme-case" data-bulle="creux:${slot}" aria-label="${nom} : pas encore">${UI.ico('cadenas', 24)}</span>`;
    return `<button class="k-case k-case--vide he-creux" data-act="creux" data-slot="${slot}" data-k="creux-${slot}" data-bulle="creux:${slot}" aria-label="${nom} : rien de porté${m ? ', une pièce attend dans le sac' : ''}">${UI.ico('vide-' + slot, px)}${m ? `<span class="j-mieux">${UI.ico('hausse', 16)}</span>` : ''}</button>`;
  };
  const GAUCHE = D.corps.slice(0, 5), DROITE = D.corps.slice(5), cote = (s, l, c) => `<div class="he-cote he-cote--${c}">${l.map((k) => place(s, k)).join('')}</div>`;
  const force = () => { const g = temps() - P.t < 2600 && P.gain; return `<div class="he-force"><small>Puissance</small><b data-fige>${UI.n(P.vu)}</b>${g ? `<em class="he-gain" data-k="gain${Math.round(P.t)}">${UI.ecart(g)}</em>` : ''}</div>`; };
  const surnom = (s) => { const l = Object.keys(s.titres).filter((k) => D.textes.titres[k]), id = s.titres[s.surnom] ? s.surnom : l[l.length - 1]; return id ? D.textes.titres[id].nom : s.classe ? 'L’Héritier de l’Enclume' : 'Forgeron endetté'; };
  function tete(s) {
    return `<header class="he-tete"><span class="he-rond" aria-hidden="true">${root.Portraits ? root.Portraits.img('ilan', 'neutre', 96) : ''}</span><div class="he-bandeau"><h2>${UI.nomGens('ilan')}</h2><p class="he-niv">Niveau ${J.niveau(s)} · ${s.classe ? 'Forgeron de légende' : 'Forgeron'}</p><button class="he-surnom" data-act="titres" aria-label="Voir les titres">${UI.txt(surnom(s))}</button></div>${force()}</header>`;
  }
  const COMBAT = [['Attaque', (x) => x.atk, UI.n], ['Défense', (x) => x.def, UI.n], ['Vie', (x) => x.pv, UI.n], ['Critique', (x) => x.crit, (v) => UI.pct(v)], ['Coups/s', (x) => 1 / x.periode, (v) => UI.dec(v, 2)]];
  function panneaux(st) {
    const av = temps() - P.t < 2600 && P.av, ligne = (nom, v, a, ecrit, bulle, ico) => { const d = ecrit(v) === ecrit(a) ? 0 : v - a; return `<li${bulle ? ` data-bulle="${bulle}"` : ''} class="${d > 0 ? 'is-hausse' : d < 0 ? 'is-baisse' : ''}">${ico ? UI.ico(ico, 16) : ''}<span>${nom}</span><b>${ecrit(v)}</b></li>`; };
    return `<div class="he-panneaux" data-k="panneaux"><section><h3>Attributs</h3><ul>${D.ordreAttributs.map((id) => ligne(D.attributs[id].nom, Math.round(st.attr[id]), av ? Math.round(av.attr[id]) : Math.round(st.attr[id]), UI.n, 'attr:' + id, 'attr-' + id)).join('')}</ul></section><section><h3>Combat</h3><ul>${COMBAT.map(([nom, f, ecrit]) => ligne(nom, f(st), av ? f(av) : f(st), ecrit)).join('')}</ul></section></div>`;
  }
  /* quatre pouvoirs, ou ce qui les ouvrira : la technique, la frappe signature, le don, l'ensemble */
  function quatre(s, st) {
    const o = st.eq.arme, q = o ? o.q : 0, f = D.familles[st.famille], dons = Object.keys(st.dons), ens = Object.keys(st.ens).sort((a, b) => st.ens[b] - st.ens[a])[0], l = [
      q >= 2 ? { id: 'technique', ico: 'ferveur', nom: f.technique.nom } : { id: 'technique', nom: 'Technique' }, o && o.emb ? { id: 'signature', ico: 'embleme-' + o.emb, nom: D.emblemes[o.emb].sig.nom } : { id: 'signature', nom: 'Frappe signature' },
      dons.length ? { id: 'don', ico: 'don-' + dons[0], nom: D.dons[dons[0]].nom, n: dons.length } : { id: 'don', nom: 'Don' }, ens && st.ens[ens] >= 2 ? { id: 'ensemble', ico: 'ensemble-' + ens, nom: D.ensembles[ens].nom, n: st.ens[ens] } : { id: 'ensemble', nom: 'Ensemble' }];
    return `<div class="he-quatre" data-k="quatre"><i class="he-aile he-aile--g"></i>${l.map((x) => `<button class="he-pouvoir${x.ico ? '' : ' is-vide'}" data-act="pouvoirs" data-k="${x.id}" data-bulle="pouvoir:${x.id}" aria-label="${UI.txt(x.nom)}">${UI.ico(x.ico || 'cadenas', x.ico ? 48 : 24)}${x.n > 1 ? `<b>${x.n}</b>` : ''}</button>`).join('')}<i class="he-aile he-aile--d"></i></div>`;
  }
  UI.bulles.pouvoir = (id) => {
    const s = UI.s, st = J.stats(s), o = st.eq.arme, f = D.familles[st.famille], t = (nom, p, sous) => `<header><div><h3>${UI.txt(nom)}</h3>${sous ? `<span class="k-ilvl">${sous}</span>` : ''}</div></header>${p}`;
    if (id === 'technique') return o && o.q >= 2 ? t(f.technique.nom, `<p>${UI.txt(f.technique.texte)}</p>`, `Technique · ×${UI.dec(D.techniqueMult[o.q])}`) : t('Technique', '<p>Il lui faut une arme Épique ou mieux.</p>');
    if (id === 'signature') return o && o.emb ? t(D.emblemes[o.emb].nom, UI.signature(o), `Éveil ${K.rang(o)}`) : t('Frappe signature', '<p>Chaque arme emblématique a la sienne. Elles naissent au Creuset.</p>');
    if (id === 'don') { const l = Object.keys(st.dons); return l.length ? l.map((k) => t(D.dons[k].nom, `<p>${UI.txt(D.dons[k].texte)}</p>`)).join('') : t('Don', '<p>Les pièces Légendaires en portent un, au choix parmi trois.</p>'); }
    const e = Object.keys(st.ens).sort((a, b) => st.ens[b] - st.ens[a]); return e.length ? e.slice(0, 2).map((k) => UI.ensembleTexte(k)).join('') : t('Ensemble', '<p>Deux pièces d’un même ensemble allument son premier pouvoir. Il se choisit à la forge.</p>');
  };
  /* la fenêtre du grand écran, posée sur la scène. Au milieu, un trou : le héros est dessiné dessous */
  const fenetre = (s) => {
    suivrePuissance(s); const st = J.stats(s), n = sac(s).nMieux;
    return `<section class="he-fiche${serre() ? ' is-serree' : ''}" data-k="fiche">${tete(s)}<div class="he-milieu">${cote(s, GAUCHE, 'g')}<div class="he-vue"><button class="he-fleche" data-act="pose" data-sens="-1" aria-label="Pose d’avant">${UI.ico('gauche', 24)}</button><button class="he-fleche" data-act="pose" data-sens="1" aria-label="Pose suivante">${UI.ico('droite', 24)}</button><span class="he-moyen">Niveau d’objet <b>${J.niveauMoyen(s)}</b></span></div>${cote(s, DROITE, 'd')}</div>${panneaux(st)}${quatre(s, st)}
      <nav class="he-pendus" aria-label="Raccourcis">${n ? `<button class="is-chaud" data-act="mieux" data-k="mieux">${UI.ico('hausse', 24)}<span>Équiper au mieux</span></button>` : ''}<button data-act="vers" data-ou="enclume" data-k="forger">${UI.ico('marteau', 24)}<span>Forger</span></button>${K.ouvert(s) ? `<button data-act="vers" data-ou="creuset" data-k="creuset">${UI.ico('creuset', 24)}<span>Creuset</span></button>` : ''}${J.guilde.fondee(s) ? `<button data-act="vers" data-ou="guilde" data-k="guilde">${UI.ico('guilde', 24)}<span>Guilde</span></button>` : ''}</nav></section>`;
  };

  /* la fenêtre est pleine, sauf derrière la vitrine : on y découpe un trou à la bonne place */
  function percer(v) { const f = v.closest('.he-fiche'), a = f.getBoundingClientRect(), b = v.getBoundingClientRect(), m = 4; for (const [k, n] of [['x', b.left - a.left + m], ['y', b.top - a.top + m], ['X', b.right - a.left - m], ['Y', b.bottom - a.top - m]]) f.style.setProperty('--v' + k, Math.round(n) + 'px'); }

  // ------------------------------------------------------------------ le détail des pouvoirs
  /* ce que la famille de l'arme change, et sa technique : réservée aux armes Épiques et mieux */
  function arme(s, st) {
    const f = D.familles[st.famille], o = st.eq.arme, t = f.technique, q = o ? o.q : 0, ouverte = q >= 2;
    if (!o) return `<section class="k-plaque k-plaque--clous he-arme"><p>Ilan se bat à mains nues. Les monstres trouvent ça touchant.</p></section>`;
    return `<section class="k-plaque k-plaque--clous he-arme" data-k="arme">${UI.icoPlan(o, 48)}<div><h3 class="k-nombre">Famille des ${UI.txt(f.pluriel).toLowerCase()}</h3><p>${UI.txt(f.resume)}</p></div>
      ${ouverte ? `<div class="k-pouvoir he-technique"><h3>${UI.ico('ferveur', 24)}${UI.txt(t.nom)}<span class="k-suite"></span><b class="r-${q}">×${UI.dec(D.techniqueMult[q])}</b></h3><p>${UI.txt(t.texte)}</p></div>` : s.classe ? `<p class="he-technique he-ferme">${UI.ico('cadenas', 24)}<span>${UI.txt(t.nom)} : il lui faut une arme <b class="r-2">Épique</b>.</span></p>` : ''}${o.emb ? `<div class="he-technique">${UI.signature(o)}</div>` : ''}</section>`;
  }
  /* toutes les runes portées, regroupées : un seul total par rune, puis les dons */
  function runes(s, st) {
    const n = {}, r = {}; for (const k of D.corps) for (const x of (st.eq[k] && st.eq[k].runes) || []) { n[x.id] = (n[x.id] || 0) + 1; r[x.id] = Math.max(r[x.id] || 0, x.rang); }
    const l = Object.keys(n).sort((a, b) => r[b] - r[a] || n[b] - n[a]), dons = Object.keys(st.dons); if (!l.length && !dons.length) return s.classe ? `<section class="k-plaque k-plaque--tole he-runes"><h3 class="he-titre">${UI.ico('regraver', 24)}Runes</h3><p class="k-petit">Aucune pour l’instant. Les pièces <b class="r-2">Épiques</b> en portent.</p></section>` : '';
    return `<section class="k-plaque k-plaque--tole he-runes" data-k="runes">${dons.length ? `<ul class="he-dons">${dons.map((id) => `<li data-k="${id}">${UI.ico('don-' + id, 32)}<span><b class="r-4">${UI.txt(D.dons[id].nom)}</b><small>${UI.txt(D.dons[id].texte)}</small></span></li>`).join('')}</ul>` : ''}${l.length ? `<h3 class="he-titre">Runes portées<span class="k-petit">effet total</span></h3><ul class="k-props">${l.map((id) => { const d = D.runes[id], v = Math.round(st.run[id] * 10) / 10; return `<li class="q-${r[id] + 1}" data-k="${id}">${UI.ico('rune-' + id, 32)}<span><b>${UI.txt(d.nom)}${n[id] > 1 ? ` <i class="he-fois">×${n[id]}</i>` : ''}</b><small>${UI.txt(d.un && v === 1 ? d.un : d.texte, { n: UI.dec(v) })}</small></span></li>`; }).join('')}</ul>` : ''}</section>`;
  }
  const ensembles = (s, st) => { const l = Object.keys(st.ens).sort((a, b) => st.ens[b] - st.ens[a]); return l.length ? `<section class="k-plaque k-plaque--tole he-ensembles" data-k="ens"><h3 class="he-titre">Ensembles portés</h3>${l.map((id) => UI.ensembleTexte(id)).join('')}</section>` : ''; };
  const collection = (s) => (K.nb(s) ? `<p class="he-collection" data-k="col">${UI.ico('arsenal', 24)}<span>Râtelier : <b>${K.nb(s)}</b> arme${K.nb(s) > 1 ? 's' : ''} emblématique${K.nb(s) > 1 ? 's' : ''}, <b class="t-vert">+${Math.round((K.bonus(s) - 1) * 100)}${NB}%</b> de puissance.</span></p>` : '');
  function pouvoirs(s) {
    suivrePuissance(s); const st = J.stats(s), detail = `${sac(s).nMieux ? UI.aide('porter') : ''}${collection(s)}${arme(s, st)}${ensembles(s, st)}${runes(s, st)}`; if (UI.large()) return `${hauteur() < 610 ? `<section class="he-mini" data-k="mini">${panneaux(st)}${quatre(s, st)}</section>` : ''}${detail}`;
    return `${petit() ? `<div class="he-rang">${D.corps.map((k) => place(s, k)).join('')}</div>` : ''}<section class="he-mini" data-k="mini">${tete(s)}${panneaux(st)}${quatre(s, st)}</section>${detail}`;
  }
  /* s'équiper au mieux : les pièces tombent en place l'une après l'autre, la scène a le temps de les montrer */
  let pose = false;
  function auMieux(el) {
    if (pose) return; const s = UI.s, l = D.corps.map((k) => sac(s).meilleur[k]).filter(Boolean).map((x) => x.o.id); if (!l.length) return; pose = true; if (el) KIT.etincelles(el);
    (function une() { if (UI.s !== s) { pose = false; return; } const id = l.shift(); if (id == null) { pose = false; UI.rendre(); return; } const o = J.objet(s, id); if (o && J.mieux(s, o)) J.porter(s, id); UI.rendre(); root.setTimeout(une, UI.calme() || UI.etat.lieu !== 'heros' ? 0 : 620); })();
  }

  // ================================================================== LE SAC
  const FILTRES = [['', 'Tout', 'sac'], ['arme', 'Armes', 'lame-1'], ['tenue', 'Armures', 'armure-1'], ['bijou', 'Bijoux', 'anneau-1'], ['gemme', 'Gemmes', 'gemme-grenat-2'], ['matiere', 'Matières', 'minerai-1']], TRIS = { force: ['puissance', 'Force'], qualite: ['etoile', 'Qualité'], neuf: ['sablier', 'Récent'] };
  const colonnes = () => (UI.large() ? 6 : 5), creux = (n, min) => { const c = colonnes(), t = Math.max(min, Math.ceil(n / c) * c); return Array.from({ length: t - n }, (_, i) => `<span class="k-case k-case--vide" data-k="v${i}"></span>`).join(''); };
  function gemmes(s) {
    const n = J.gemmes.total(s); if (!J.gemmes.ouvertes(s)) return UI.vide('chaton', 'Les gemmes viendront avec ta classe.');
    return `${n ? '' : `<p class="he-mot">Les gardiens en laissent, les contrats aussi. On les sertit dans une pièce Épique ou mieux.</p>`}<div class="he-gemmes">${D.ordreGemmes.map((id) => `<div class="he-gemme" data-k="${id}">${[1, 2, 3, 4, 5].map((r) => { const x = J.gemmes.nb(s, id, r), peut = x >= 3 && r < 5; return `<button class="k-case${x ? '' : ' k-case--vide'}" data-r="${x ? r : 0}" data-act="tailler" data-g="${id}" data-rang="${r}" data-bulle="gemme:${id}-${r}"${x ? '' : ' tabindex="-1"'} aria-label="${UI.txt(J.gemmes.nom(id, r))}, ${x} en réserve${peut ? ', trois fusionnent' : ''}">${UI.icoGemme(id, r, 48)}${x ? `<span class="k-case__n">${UI.n(x)}</span>` : ''}${peut ? `<span class="j-mieux">${UI.ico('fusion', 16)}</span>` : ''}</button>`; }).join('')}<p><b>${UI.txt(D.attributs[D.gemmes[id].attr].nom)}</b></p></div>`).join('')}</div>`;
  }
  UI.bulles.matiere = (k) => { const [type, i] = k.split('-'), s = UI.s; if (!s[type]) return `<p>${UI.texte('bulles.' + type) || ''}</p>`; return `<header>${UI.ico(UI.icoMatiere(type, +i), 32)}<div><h3>${UI.txt(UI.nomMatiere(type, +i))}</h3><span class="k-ilvl">${UI.n(Math.floor(J.lire(s[type], +i)))} en réserve</span></div></header><p>${{ minerai: 'Se pioche à la mine. Toute pièce en demande.', composants: 'Se ramasse à la chasse. Sert aux métaux, aux runes et aux ensembles.', noyaux: 'Un gardien battu en laisse un. Sert aux armes, et aux armes emblématiques.' }[type]}</p>`; };
  function matieres(s) {
    const l = []; for (const type of ['minerai', 'composants', 'noyaux']) (s[type] || []).forEach((n, i) => { if (n >= 1) l.push([type, i, n, UI.icoMatiere(type, i), UI.nomMatiere(type, i)]); }); for (const [k, ico, nom] of [['ardents', 'ardents', 'Lingots ardents'], ['coups', 'coupdusort', 'Coups du sort'], ['oboles', 'obole', 'Oboles']]) { const n = k === 'oboles' ? (s.appel && s.appel.oboles) || 0 : s[k]; if (n >= 1) l.push([k, 0, n, ico, nom]); }
    return l.length ? `<div class="k-grille">${l.map(([type, i, n, ico, nom]) => `<span class="k-case" data-k="${type}${i}" data-bulle="matiere:${type}-${i}" role="img" aria-label="${UI.txt(nom)}, ${UI.n(Math.floor(n))}">${UI.ico(ico, 48)}<span class="k-case__n">${UI.n(Math.floor(n))}</span></span>`).join('')}${creux(l.length, 0)}</div>` : UI.vide('minerai-0', 'Rien en réserve. La mine est juste à côté.');
  }
  function rendreSac(s) {
    const e = etat(), v = sac(s), l = liste(s, e.filtre, e.tri, e.cherche), dispo = FILTRES.filter(([k]) => k !== 'gemme' || s.classe), fleche = (k) => k && UI.groupes[k] && UI.groupes[k].some((x) => v.meilleur[x]), objets = !['gemme', 'matiere'].includes(e.filtre);
    const corps = e.filtre === 'gemme' ? gemmes(s) : e.filtre === 'matiere' ? matieres(s) : l.length ? `<div class="k-grille">${l.map((x) => UI.caseObjet(x.o, { mieux: x.mieux, porte: x.porte, droit: x.porte ? 'enlever' : 'rapide', signe: x.signe })).join('')}${e.cherche ? '' : creux(l.length, UI.large() ? (hauteur() < 800 ? 24 : 30) : 15)}</div>` : e.cherche ? UI.vide('sac', 'Rien de ce nom-là dans le sac.') : UI.vide('sac', UI.texte('raisons.objet'));
    return `${J.guilde.fondee(s) && J.guilde.nb(s) ? UI.aide('autres') : ''}<header class="he-sac"><span class="he-rond he-rond--s" aria-hidden="true">${UI.ico('sac', 48)}</span><h2>Sac d’${UI.nomGens('ilan')}</h2><b class="he-compte${J.sac.plein(s) ? ' is-plein' : ''}">${J.sac.n(s)}/${R.sac}</b></header>
      <div class="he-outils">${objets ? `<label class="he-cherche">${UI.ico('indice', 24)}<input type="text" data-saisie="cherche" value="${UI.esc(e.cherche)}" placeholder="Chercher" maxlength="24" autocomplete="off" spellcheck="false" aria-label="Chercher dans le sac"></label><button class="k-btn k-btn--petit he-tri" data-act="ordre" aria-label="Trier autrement">${UI.ico(TRIS[e.tri][0], 24)}<span>${TRIS[e.tri][1]}</span></button>` : `<p class="he-mot">${e.filtre === 'gemme' ? 'Trois gemmes pareilles en font une plus belle.' : 'Ce que tu as rapporté, zone par zone.'}</p>`}</div>
      <div class="k-puces he-filtres" role="group" aria-label="Filtrer">${dispo.map(([k, nom, ico]) => `<button class="k-puce" data-act="filtre" data-f="${k}" aria-pressed="${e.filtre === k}" aria-label="${nom}" title="${nom}">${UI.ico(ico, 32)}${fleche(k) ? `<span class="j-mieux">${UI.ico('hausse', 16)}</span>` : ''}</button>`).join('')}</div>${corps}`;
  }
  function quaiSac(s) {
    const v = sac(s), e = etat(), plein = J.sac.plein(s);
    if (e.filtre === 'gemme') { const n = J.gemmes.ouvertes(s) && D.ordreGemmes.some((id) => [1, 2, 3, 4].some((r) => J.gemmes.nb(s, id, r) >= 3)); return `<div class="k-ligne">${UI.btn('Tout tailler', { act: 'tout-tailler', ico: 'fusion', cls: 'k-btn--large' + (n ? ' k-btn--chaud' : ''), off: !n })}</div>`; }
    const l = []; if (K.ouvert(s)) l.push(UI.btn(`Fusionner${v.fusions ? `<small>${v.fusions} possible${v.fusions > 1 ? 's' : ''}</small>` : ''}`, { act: 'vers', d: { ou: 'creuset' }, ico: 'fusion', cls: 'k-suite' + (v.fusions && !plein ? ' k-btn--chaud' : '') }));
    l.push(UI.btn(v.surplus ? `Faire le tri<small>${v.surplus} en trop</small>` : 'Trier', { act: 'tri', ico: 'tri', cls: 'k-suite' + (v.surplus && (plein || !v.fusions) ? ' k-btn--chaud' : '') }));
    return `${plein ? `<p class="he-mot is-plein">${UI.texte('raisons.sac')}</p>` : ''}<div class="k-ligne">${l.join('')}</div>`;
  }

  // ================================================================== l'écran
  UI.ecran('heros', {
    musique: 'forge',
    get part() { const v = UI.etat.sections.heros; return v === 'sac' || v === 'livre' ? 0.24 : 0.4; },            // le sac et le livre ont besoin de place, Ilan garde la vedette sur sa fiche
    sections: (s) => { const a = J.acces(s), g = UI.large(), l = [['equipement', g ? 'Pouvoirs' : 'Fiche', g ? 0 : sac(s).nMieux]]; if (a.sac) l[g ? 'unshift' : 'push'](['sac', 'Sac', g ? sac(s).nMieux : 0]); if (a.livre) l.push(['livre', 'Livre']); return l; },
    scene: () => ({ nom: 'heros', params: {} }),
    /* quelqu'un d'autre qu'Ilan est choisi : sa fiche et ce qui lui irait prennent la place (ecran-heros-membre.js). Le livre reste celui d'Ilan */
    rendre: (s, sec) => { const A = UI.autres, id = A.qui(s), rangee = A.cotee() || sec === 'livre' ? '' : A.rangee(s); return rangee + (sec === 'livre' ? UI.livre.rendre(s) : id ? (sec === 'sac' ? A.sac(s, id) : A.fiche(s, id, petit())) : sec === 'sac' ? rendreSac(s) : pouvoirs(s)); },
    quai: (s, sec) => (sec !== 'livre' && UI.autres.qui(s) ? UI.autres.quai(s, UI.autres.qui(s), sec) : sec === 'sac' ? quaiSac(s) : sec === 'livre' ? UI.livre.quai(s) : !UI.large() && sac(s).nMieux ? UI.btn('S’équiper au mieux', { act: 'mieux', ico: 'hausse', cls: 'k-btn--chaud k-btn--large' }) : ''),
    sur: (s, sec) => { const A = UI.autres, id = A.qui(s), fiche = sec === 'equipement' || !sec; return UI.large() ? (A.cotee() ? A.rangee(s) : '') + (id ? A.fenetre(s, id) : fenetre(s)) : id && sec !== 'livre' ? A.scene(s, id, fiche && !petit()) : fiche && !petit() ? cote(s, GAUCHE, 'g') + cote(s, DROITE, 'd') : ''; },
    /* la scène dessine le héros dans la vitrine de la fiche : elle a besoin de savoir où elle est */
    apres: (s) => {
      UI.autres.apres(s); const v = UI.large() && UI.app.querySelector('.he-vue'), c = UI.partage.cadre; if (!v) { UI.partage.cadre = null; } else { const a = v.getBoundingClientRect(), b = UI.app.querySelector('.k-scene').getBoundingClientRect(), n = { x: Math.round(a.left - b.left), y: Math.round(a.top - b.top), w: Math.round(a.width), h: Math.round(a.height) }; if (n.w && (!c || c.x !== n.x || c.y !== n.y || c.w !== n.w || c.h !== n.h)) { UI.partage.cadre = n; percer(v); } else if (n.w && !v.closest('.he-fiche').style.getPropertyValue('--vx')) percer(v); }
      UI.bulle.revoir();
    },
    toucher: (id, ev, s) => { if (UI.autres.qui(s)) { UI.autres.geste(); return; } if (id in RANG) { const o = s.porte[id]; if (o) UI.ouvrir('fiche', { id: o }); else UI.agir('creux', { slot: id }); } },
    evenement: (e) => { if (e.type === 'titre' || e.type === 'livre') UI.livre.oublier(); },
    entrer: (s, o) => { if (o.membre) UI.autres.choisir(s, o.membre); else if (o.guide) UI.autres.oublier(); UI.partage.heros = UI.partage.heros || { essai: null }; P.s = null; etat().cherche = ''; },
    sortir: () => { UI.partage.heros = { essai: null }; UI.partage.cadre = null; UI.autres.oublier(); UI.bulle.cacher(); },
    actions: Object.assign({
      mieux: (d, el) => auMieux(el), tri: () => { UI.ouvrir('tri'); }, pouvoirs: () => UI.aller('heros', 'equipement'), titres: () => { if (J.acces(UI.s).livre) { UI.livre.ouvrir('titres'); UI.aller('heros', 'livre'); } },
      pose: (d) => { const c = UI.vue && UI.vue.courante; if (c && c.poser) c.poser(+d.sens); }, vers: (d) => (d.ou === 'guilde' ? UI.aller('guilde') : UI.aller('forge', d.ou)),
      filtre: (d) => { const e = etat(); e.filtre = d.f || ''; e.cherche = ''; }, ordre: () => { const e = etat(), l = Object.keys(TRIS); e.tri = l[(l.indexOf(e.tri) + 1) % l.length]; }, cherche: (d) => { etat().cherche = d.valeur; },
      creux: (d) => { const s = UI.s, m = sac(s).meilleur[d.slot], p = planVide(s, d.slot); if (m) UI.ouvrir('fiche', { id: m.o.id }); else if (p) UI.aller('forge', 'enclume', { plan: p }); },
      /* clic droit : porter, ou libérer si elle est sous verrou */
      rapide: (d, el) => { const s = UI.s, o = J.objet(s, +d.id); if (!o) return; if (o.verrou) J.verrouiller(s, o.id); else UI.tente(J.porter(s, o.id), el, 'equiper'); }, enlever: (d, el) => { const s = UI.s, o = J.objet(s, +d.id); if (o && s.porte[o.slot] === o.id) UI.tente(J.enlever(s, o.slot), el, 'equiper'); },
      tailler: (d, el) => { UI.tente(J.gemmes.fusion(UI.s, d.g, +d.rang), el, 'reussite'); }, 'tout-tailler': (d, el) => { const r = J.gemmes.fusionner(UI.s); if (UI.tente(r, el, 'reussite')) { KIT.etincelles(el); UI.avis(`${r.n} gemme${r.n > 1 ? 's' : ''} taillée${r.n > 1 ? 's' : ''}.`, 'fusion'); } },
    }, UI.livre.actions, UI.autres.actions),
  });
})(typeof window !== 'undefined' ? window : globalThis);
