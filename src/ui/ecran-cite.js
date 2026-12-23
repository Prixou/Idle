/* Interface, la Cité : Comptoir (commandes, clients), Contrats (trois lots de pièces par jour), Compagnie (l'équipe, tant que la guilde n'est pas ouverte), Classement (duels), Chantiers.
   Feuilles : cite-client { id }, cite-choix { c }. UI.partage.cite = { section, batiment }. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, KIT = root.KIT, R = D.regles, NB = '\u00a0';
  const heure = () => performance.now(), pl = (n, mot) => `${n}${NB}${mot}${n > 1 ? 's' : ''}`;

  // ================================================================== ce que les gens disent. DATA.textes.cite, s'il existe un jour, passe devant.
  const T = Object.assign({ roles: { bouclier: 'Bouclier', seisme: 'Séisme', embuscade: 'Embuscade', soin: 'Soin', mecenat: 'Mécénat', rune: 'Rune' } }, D.textes.cite), une = (l, n) => l[n % l.length];

  // ================================================================== petits calculs, gardés en mémoire
  const etat = () => UI.etat.cite || (UI.etat.cite = { choix: {}, livrees: [], bat: null });
  let cache = {}, cacheS = null;
  const garde = (cle, ms, f) => { if (cacheS !== UI.s) { cache = {}; cacheS = UI.s; } const c = cache[cle], t = heure(); if (c && t - c.t < ms) return c.v; const v = f(); cache[cle] = { t, v }; return v; };
  const candidats = (s, c) => J.commandes.candidats(s, c);
  /* la pièce qui partira : celle que le joueur a désignée, sinon la moins précieuse */
  const choisie = (s, c, l) => (l = l || candidats(s, c)).find((o) => o.id === etat().choix[c.id]) || l[0] || null;
  const manque = (s, c) => garde('m' + c.id, 900, () => J.forge.manque(s, { slot: c.slot, famille: c.famille, t: c.t, cat: null })[0] || null);
  const liste = (s) => garde('duels', 1500, () => J.duels.liste(s)), prochain = (s) => garde('rival', 700, () => J.duels.prochain(s));
  const pret = (s, r) => garde('pret' + r.id, 2500, () => J.combat.pretRival(s, r));
  /* « 2 Yeux nocturnes », « 12 minerai de fer » */
  const quantite = (m) => { const n = Math.ceil(m.besoin - m.a), z = J.zone(m.i); if (m.type === 'minerai') return UI.n(n) + NB + UI.txt(J.metal(m.i).nom).toLowerCase(); const o = z[m.type === 'composant' || m.type === 'composants' ? 'composant' : 'noyau']; return UI.n(n) + NB + UI.txt(n > 1 && o.pluriel ? o.pluriel : o.nom).toLowerCase(); };
  const MOTS = [[0.45, 'Trop fort', 'ko'], [0.7, 'Risqué', 'moyen'], [1, 'Jouable', 'ok'], [Infinity, 'Prêt', 'top']], mot = (p) => MOTS.find((m) => p < m[0]);
  const reste = (s, id) => { const k = J.cran(s, id); return k >= R.confiance.length ? 0 : R.confiance[k] - s.clients[id].n; }; // livraisons avant le prochain cœur
  const faveur = (id, k) => UI.txt(D.clients[id].faveur.texte.replace(/\d+/, (n) => n * k));
  const visage = (id, hum, px, cls) => UI.visage(id, hum, px, px >= 64 ? 'k-portrait--s ' + (cls || '') : 'ci-mini ' + (cls || ''));
  const coeurs = (s, id, px = 16) => UI.rang(J.cran(s, id), R.confiance.length, 'coeur', px);
  const titre = (texte, droite) => `<h2 class="ci-titre"><span>${texte}</span>${droite ? `<small>${droite}</small>` : ''}</h2>`;

  // ================================================================== comptoir
  function commande(s, c, chaude) {
    const cl = D.clients[c.client], l = candidats(s, c), o = choisie(s, c, l), dit = T.commandes[c.client][c.slot], rune = c.rune && D.runes[c.rune], sans = o && rune && !o.runes.some((r) => r.id === c.rune), m = o ? null : manque(s, c);
    const plan = { slot: c.slot, famille: c.famille, t: c.t }, bouton = o ? UI.btn('Livrer', { act: 'livrer', d: { c: c.id, muet: 1 }, cls: chaude ? 'k-btn--chaud' : '' })
      : m ? (m.type === 'minerai' ? UI.btn('Miner', { act: 'chercher', d: { type: m.type, i: m.i } }) : UI.btn('Chasser', { act: 'chercher', d: { type: m.type, i: m.i } }))
        : UI.btn('Forger', { act: 'forger', d: { c: c.id }, sous: 'pour ' + UI.txt(cl.court) });
    return `<article class="k-papier ci-cmd ${o ? 'is-prete' : ''}" data-k="c${c.id}" data-c="${c.id}">
      ${o ? '<span class="k-cachet" aria-hidden="true"></span>' : `<button class="ci-refus" data-act="refuser" data-c="${c.id}" aria-label="Une autre commande">${UI.ico('fermer', 16)}</button>`}
      <button class="ci-cmd__qui" data-act="client" data-id="${c.client}" aria-label="${UI.txt(cl.nom)}">${visage(c.client, o ? 'sourire' : 'neutre', 64)}</button>
      <div class="ci-cmd__dit"><h3>${UI.txt(cl.nom)}</h3><q>${UI.txt(dit[c.id % dit.length])}</q></div>
      <span class="ci-cmd__ico">${o ? UI.icoObjet(o, 48) : UI.icoPlan(plan, 48)}</span>
      <div class="ci-cmd__quoi"><b>${UI.nomPlan(plan)}</b><span>${UI.ico('gemme-' + c.q, 16)}${c.q ? UI.txt(D.qualites[c.q].nom) + (c.q < 5 ? ' ou mieux' : '') : 'Toute qualité'}</span>
        ${m ? `<span class="ci-rouge">Manque${NB}${quantite(m)}</span>` : rune ? `<span class="${sans ? 'ci-rouge' : ''}">${UI.ico('rune-' + c.rune, 16)}${sans ? `Sans ${UI.txt(rune.nom)} : −50${NB}%` : 'Rune ' + UI.txt(rune.nom)}</span>` : o && l.length < 2 ? `<span>Tu l’as : ${UI.txt(UI.genreQ(o))}${o.plus ? ` +${o.plus}` : ''}</span>` : ''}
        ${l.length > 1 ? `<button class="ci-choisir" data-act="choisir" data-c="${c.id}">${UI.txt(UI.genreQ(o))}${o.plus ? ` +${o.plus}` : ''} · changer</button>` : ''}</div>
      <div class="ci-cmd__agir"><span class="k-prix">${UI.ico('or', 16)}${UI.n(J.commandes.paie(s, c, o))}</span>${o && chaude ? `<span class="k-brulure">${bouton}</span>` : bouton}</div></article>`;
  }
  /* la commande qui vient de partir : cachet brisé, tampon, pièces d'or. Elle garde sa place le temps du merci. */
  const livree = (x) => `<article class="k-papier ci-cmd is-livree" data-k="c${x.c.id}"><span class="k-cachet is-brise" data-k="brise"></span>
      <button class="ci-cmd__qui" data-act="client" data-id="${x.c.client}" aria-label="${UI.nomGens(x.c.client)}">${visage(x.c.client, 'sourire', 64, 'ci-saute')}</button>
      <div class="ci-cmd__dit"><h3>${UI.txt(D.clients[x.c.client].nom)}</h3><q>${UI.txt(une(T.merci[x.c.client], x.c.id))}</q></div>
      <ul class="ci-recu" data-k="recu"><li>${UI.ico('or', 32)}<b>+${UI.n(x.or)}</b></li><li>${UI.ico('renom', 32)}<b>+${UI.n(x.renom)}</b></li>${x.cran ? `<li>${UI.ico('coeur', 32)}<b>+1</b></li>` : ''}</ul>
      <p class="k-tampon is-frappe" data-k="tampon" role="status">Livré</p><span class="ci-pluie" data-k="pluie" aria-hidden="true">${Array.from({ length: 9 }, () => UI.ico('or', 16)).join('')}</span></article>`;
  function comptoir(s) {
    const e = etat(), t = heure(); e.livrees = e.livrees.filter((x) => t < x.fin); const l = s.commandes.map((c) => ({ c })); for (const x of e.livrees) l.splice(Math.min(x.place, l.length), 0, x);
    const chaude = e.livrees.length ? -1 : (s.commandes.find((c) => candidats(s, c).length) || {}).id, la = J.commandes.presents(s), attend = la.filter((id) => !s.commandes.some((c) => c.client === id)).length, plein = l.length >= R.commandes.max;
    const futur = D.ordreClients.find((id) => s.livraisons < D.arriveeClients[id]);
    return (s.vogue > 0 ? `<p class="ci-vogue" data-k="vogue">${UI.ico('hausse', 16)}<span>En vogue : <b>+${UI.pct(R.commandes.vogueMult - 1)}</b> sur les ventes</span><i>${UI.duree(s.vogue)}</i></p>` : '') + (s.livraisons < 2 ? UI.aide('commande') : '') + l.map((x) => (x.fin ? livree(x) : commande(s, x.c, x.c.id === chaude))).join('')
      + (plein ? '' : `<div class="ci-attente" data-k="attente">${UI.ico('sablier', 24)}<span>${attend ? `${l.length ? 'Une autre commande' : 'Quelqu’un pousse la porte'} dans ${UI.duree(s.commandeT)}` : 'La rue regarde ce que tu livres. Livre.'}</span>${attend ? UI.jauge(1 - s.commandeT / J.commandes.delai(s), 'k-jauge--s') : ''}</div>`)
      + `<section class="k-plaque k-plaque--clous ci-gens" data-k="gens">${titre('Tes clients', pl(s.livraisons, 'livraison'))}${la.filter((id) => s.clients[id]).map((id) => client(s, id)).join('')}${futur ? `<div class="ci-client is-futur" data-k="futur">${visage(futur, 'neutre', 48)}<div><b>Quelqu’un hésite sur le seuil</b><small>Encore ${pl(D.arriveeClients[futur] - s.livraisons, 'livraison')}</small></div></div>` : ''}</section>`;
  }
  const porte = (o, slot) => (o ? `<span class="ci-porte q-${o.q}">${UI.icoObjet(o, 32)}</span>` : `<span class="ci-porte is-vide">${UI.ico(slot === 'arme' ? 'atk' : 'def', 16)}</span>`);
  function client(s, id) {
    const k = J.cran(s, id), n = reste(s, id);
    return `<button class="ci-client" data-k="cl${id}" data-act="client" data-id="${id}">${visage(id, k > 2 ? 'sourire' : 'neutre', 48)}<div><span class="ci-client__h"><b>${UI.nomGens(id)}</b>${coeurs(s, id)}</span><small>${k ? `<i class="t-vert">${faveur(id, k)}</i>` : `Premier cœur : ${faveur(id, 1)}`}</small><small>${!n ? 'Confiance entière' : k === 1 ? `Encore ${pl(n, 'pièce')}, et ${{ maera: 'elle', nim: 'elle', ysolde: 'elle' }[id] || 'il'} te suit` : k ? `Prochain cœur : ${pl(n, 'livraison')}` : `Encore ${pl(n, 'livraison')}`}</small></div>${porte(sur(s, id, 'arme'), 'arme')}${porte(sur(s, id, 'armure'), 'armure')}</button>`;
  }

  // ================================================================== contrats : trois lots par jour, remplis d'un clic avec ce qui dort dans le sac
  const O = J.contrats, C = R.contrats, SEULS = { tout: 'pièces au choix', petite: 'petites pièces', anneau: 'anneaux', gants: 'paires de gants', bottes: 'paires de bottes' };
  const lotDe = (s, c) => garde('ct' + c.id + s.objets.length + '|' + s.prochain, 1500, () => O.pieces(s, c)), veut = (c) => `${c.n}${NB}${SEULS[c.slot] || D.pluriels[c.slot].toLowerCase()}`;
  const gain = (ico, n, nom) => `<li>${UI.ico(ico, 24)}<b>+${UI.n(n)}</b>${nom ? `<span>${nom}</span>` : ''}</li>`;
  function gagne(s, i, r) { // ce qu'il rapporte, ou ce qu'il vient de rapporter
    const g = r ? r.gains : O.gains(s, i), z = J.zone(g.z); return `<ul class="ci-gains">${gain('eclats', g.eclats)}${r && r.gemmes ? r.gemmes.map((x) => `<li>${UI.icoGemme(x.id, x.r || 1, 24)}<b>+${x.n || 1}</b></li>`).join('') : g.gemmes ? gain('gemme-grenat-0', g.gemmes, g.gemmes > 1 ? 'gemmes' : 'gemme') : ''}${g.composants ? gain(UI.icoMatiere('composant', g.z), g.composants) : ''}${g.noyaux ? gain(UI.icoMatiere('noyau', g.z), g.noyaux, UI.txt(z.noyau.nom)) : ''}${g.obole ? gain('obole', g.obole) : ''}</ul>`;
  }
  function contrat(s, c, i, chaud) {
    const d = O.def(c.id), l = c.fait ? [] : lotDe(s, c), a = Math.min(l.length, c.n), ok = a >= c.n, r = (etat().remplis || {})[c.id], ico = c.slot === 'tout' ? UI.ico('sac', 48) : UI.icoPlan({ slot: c.slot === 'petite' ? 'gants' : c.slot, famille: 'lame', t: Math.max(c.t, 1) }, 48);
    return `<article class="k-papier ci-ct ${c.fait ? 'is-fait' : ok ? 'is-prete' : ''}" data-k="ct${c.id}" data-ct="${i}">${ok ? '<span class="k-cachet" aria-hidden="true"></span>' : ''}
      <span class="ci-ct__ico">${ico}</span><div class="ci-ct__dit"><h3>${UI.txt(d.qui)}</h3><q>${UI.txt(d.dit)}</q></div>
      ${c.fait ? `${r ? gagne(s, i, r) : ''}<p class="k-tampon ${r ? 'is-frappe' : ''}" data-k="tampon">Livré</p>` : `<div class="ci-ct__quoi"><b>${veut(c)}</b><span>${UI.ico('gemme-' + c.q, 16)}${c.q ? `${UI.txt(D.qualites[c.q].nom)} ou mieux` : 'Toute qualité'}${c.t ? `, ${UI.txt(J.metal(c.t).nom).toLowerCase()} ou mieux` : ''}</span></div>
      <div class="ci-ct__lot" aria-label="${a} sur ${c.n}">${Array.from({ length: c.n }, (_, k) => (l[k] ? `<span class="k-case" data-r="${l[k].q}" data-bulle="objet:${l[k].id}">${UI.icoObjet(l[k], 32)}</span>` : `<span class="k-case k-case--vide">${k === a ? `<b>${a}/${c.n}</b>` : ''}</span>`)).join('')}</div>
      ${gagne(s, i)}<div class="ci-ct__agir">${ok ? UI.btn('Livrer le lot', { act: 'remplir', d: { i, muet: 1 }, cls: chaud ? 'k-btn--chaud' : '' }) : UI.btn('Forger', { act: 'forger-lot', d: { i } })}</div>`}</article>`;
  }
  function contrats(s) {
    const l = O.liste(s), n = l.filter((c) => c.fait).length, chaud = l.findIndex((c) => !c.fait && lotDe(s, c).length >= c.n), minuit = new Date(s.vu || Date.now()); minuit.setHours(24, 0, 0, 0);
    return `${UI.aide('contrat')}${l.map((c, i) => contrat(s, c, i, i === chaud)).join('')}<section class="k-plaque k-plaque--clous ci-prime ${n >= C.nb ? 'is-la' : ''}" data-k="prime"><span class="ci-prime__n">${UI.ico('contrat', 48)}<b>${n}/${C.nb}</b></span><div><h3>${n >= C.nb ? 'Les trois sont partis. La prime aussi.' : 'La prime du jour, si les trois partent'}</h3><ul class="ci-gains">${gain('gemme-saphir-' + C.prime.gemme, 1, 'gemme taillée')}${J.appel.ouvert(s) ? gain('obole', C.prime.obole) : ''}${gain('ardent-6', C.prime.ardent, 'lingot ardent')}</ul></div></section>
      <div class="ci-attente" data-k="att">${UI.ico('sablier', 24)}<span>Trois nouveaux contrats dans ${UI.duree(Math.max(60, (minuit - (s.vu || Date.now())) / 1000))}</span></div>`;
  }
  const quaiContrats = (s) => { const n = O.aRemplir(s); return n > 1 ? UI.btn(`Livrer les ${n} lots prêts`, { act: 'tout-remplir', d: { muet: 1 }, cls: 'k-btn--chaud k-btn--large' }) : ''; };
  function rempli(i, el) {
    const s = UI.s, c = O.liste(s)[i], r = O.remplir(s, i); if (!UI.tente(r, el)) return false; const e = etat(); (e.remplis = e.remplis || {})[c.id] = r; UI.vibre(20); const carte = montre(`[data-ct="${i}"]`); if (carte) KIT.etincelles(carte, { n: 18 });
    if (r.prime) { const g = r.prime.gemme; UI.moment(() => UI.systeme({ message: 'Trois contrats sur trois.', objet: UI.icoGemme(g.id, g.r, 96), nom: 'La prime du jour', sous: UI.txt(J.gemmes.nom(g.id, g.r)), rarete: 3, lignes: [r.prime.obole ? ['obole', 'Obole', '+1'] : 0, r.prime.ardent ? ['ardent-6', 'Lingot ardent', '+1'] : 0].filter(Boolean), bouton: 'Encaisser' })); } return true;
  }

  // ================================================================== compagnie
  const attaque = (s, id) => garde('atk' + id, 900, () => J.combat.atkAmi(s, id)), sur = (s, id, slot) => J.guilde.sur(s, id, slot); // membre de la guilde ou non, une seule réponse
  /* ce que vaudrait ce compagnon avec une bonne arme de ta main : { plan, q, fois } ; fois = 1 s'il est déjà bien servi */
  const promesse = (s, id) => garde('arme+' + id, 2500, () => {
    const U = J.guilde, plan = { slot: 'arme', famille: D.clients[id].famille, t: J.commandes.metalMax(s) }, q = s.classe ? 2 : 1; if (U.est(s, id)) return { plan, q, fois: 1 }; // un membre a sa fiche, dans la guilde
    const c = s.clients[id], a = c.arme, av = U.bataille(s, id).atk; c.arme = J.forge.essai(s, plan, q).objet; const ap = U.bataille(s, id).atk; c.arme = a; return { plan, q, fois: ap / av };
  });
  const un = (p) => { const n = J.nomPlan(p.slot, p.famille, p.t); return UI.txt(UI.un(n.g, n.p) + ' ' + n.complet.charAt(0).toLowerCase() + n.complet.slice(1)); };
  const FEMMES = { maera: 1, ysolde: 1 }, malArme = (id, arme) => (arme ? 'Mal armé' : 'Sans arme') + (arme && FEMMES[id] ? 'e' : '');
  function poste(s, id, i) {
    if (!id) return `<div class="ci-poste is-libre" data-k="p-${i}">${UI.ico('duel', 32)}<b>Place libre</b><small>Enrôle quelqu’un</small></div>`; const cl = D.clients[id], x = sur(s, id, 'arme');
    return `<button class="k-plaque k-plaque--clous ci-poste" data-k="p-${id}" data-act="client" data-id="${id}">${visage(id, 'fier', 64)}<div><b>${UI.txt(cl.court)}</b><span class="ci-force">${UI.ico('atk', 16)}${UI.n(attaque(s, id))}</span>${promesse(s, id).fois >= 1.3 ? `<small class="t-rouge">${malArme(id, x)}</small>` : `<small>${T.roles[cl.role]}</small>`}</div><span class="ci-role">${UI.ico('role-' + cl.role, 32)}${coeursCourts(s, id)}</span><span class="ci-duo">${porte(x, 'arme')}${porte(sur(s, id, 'armure'), 'armure')}</span></button>`;
  }
  const coeursCourts = (s, id) => `<span class="ci-force">${UI.ico('coeur', 16)}${J.cran(s, id)}</span>`;
  function compagnie(s) {
    const max = J.equipe.max(s), libres = D.ordreClients.filter((id) => J.equipe.peut(s, id) && !s.equipe.includes(id)), futurs = J.commandes.presents(s).filter((id) => s.clients[id] && !J.equipe.peut(s, id)), equipe = s.equipe.filter((id) => D.clients[id]);
    return `<div class="ci-postes" data-k="postes">${Array.from({ length: max }, (_, i) => poste(s, equipe[i], i)).join('')}</div>` + UI.aide('equipe')
      + (libres.length ? `<section class="k-plaque k-plaque--clous ci-gens" data-k="libres">${libres.map((id) => `<div class="ci-client ci-client--b" data-k="l${id}"><button class="ci-qui" data-act="client" data-id="${id}" aria-label="${UI.nomGens(id)}">${visage(id, 'neutre', 48)}</button><div><b>${UI.nomGens(id)}</b><small>${T.roles[D.clients[id].role]} · ${UI.ico('atk', 16)}${UI.n(attaque(s, id))}</small>${s.equipe.length >= max ? `<small>Remplace ${UI.nomGens(s.equipe[0])}</small>` : ''}</div>${UI.btn('Enrôler', { act: 'enroler', d: { id }, cls: 'k-btn--petit' })}</div>`).join('')}</section>` : '')
      + (futurs.length ? titre('Pas encore convaincus') + `<div class="ci-futurs" data-k="futurs">${futurs.map((id) => `<button data-k="f${id}" data-act="client" data-id="${id}">${visage(id, 'neutre', 48)}<b>${UI.nomGens(id)}</b><small>Encore ${R.confiance[1] - s.clients[id].n}</small></button>`).join('')}</div>` : '');
  }

  // ================================================================== classement
  const dit = (r) => UI.txt(r.ligue ? une(T.ligue, +r.id.slice(5) * 5 + 1) : une(T.rivaux[r.id] || T.ligue, UI.s.compteurs.defaites || 0));
  const RENOM = [[2500, 'cité au palais'], [800, 'salué aux remparts'], [250, 'reconnu au marché'], [60, 'connu dans la rue'], [0, 'connu de ta mère']], renomme = (s) => RENOM.find((x) => s.renom >= x[0])[1];
  function classement(s) {
    const l = liste(s), r = prochain(s), rang = J.duels.rang(s), moi = J.puissance(s); if (!r) return UI.vide('duel', 'Plus personne au-dessus. C’est calme.');
    const debout = l.filter((x) => !s.rang.vaincus[x.id]), vaincus = l.filter((x) => s.rang.vaincus[x.id]).reverse(), p = pret(s, r), [, m, cls] = mot(p), haut = debout.slice(1);
    // au-dessus : Kaiser (ou le premier de tous), et les trois suivants ; entre eux, ceux qu'on ne distingue pas encore
    const garder = haut.map((x, i) => i < 3 || x.id === 'kaiser' || (i === haut.length - 1 && !haut.some((y) => y.id === 'kaiser'))), rangs = []; let n = 0;
    for (let i = haut.length - 1; i >= 0; i--) { if (!garder[i]) { n++; if (!i || garder[i - 1]) { rangs.push(`<li class="ci-marche is-brume" data-k="n${i}"><span>${pl(n, 'silhouette')} dans la brume</span></li>`); n = 0; } continue; } const x = haut[i], k = x.id === 'kaiser'; rangs.push(`<li class="ci-marche ${k ? 'is-roi' : 'is-loin'}" data-k="r${x.id}" style="--loin:${Math.min(4, i + 1)}"><b class="ci-marche__n">${rang - 2 - i}</b>${visage(x.id, 'fier', 48)}<span><b>${k || i < 3 ? UI.txt(x.nom) : '? ? ?'}</b><small>${k ? 'Ne regarde jamais en bas' : i < 2 ? `Puissance ${UI.n(x.score)}` : i === 2 ? 'On ne voit que ses semelles' : 'Là-haut, tout là-haut'}</small></span>${k ? UI.ico('etoile', 24) : ''}</li>`); }
    return `<article class="k-plaque k-plaque--clous ci-rival ${r.id === 'kaiser' ? 'is-roi' : ''}" data-k="rival-${r.id}"><div class="ci-rival__t">${visage(r.id, p >= 1 ? 'inquiet' : 'fier', 64)}<div><h2 class="k-titre">${UI.txt(r.nom)}</h2><span class="ci-force">${UI.ico(`${r.famille}-${Math.min(9, r.metal)}`, 24)}${UI.txt(D.familles[r.famille].nom)}<i>·</i>${UI.ico('puissance', 16)}${UI.n(r.score)}</span></div><b class="ci-rang"><small>rang</small>${rang - 1}</b></div>
      <q>${dit(r)}</q><div class="ci-pret ci-pret--${cls}">${UI.jauge(p, p >= 0.7 ? 'k-jauge--pv' : p >= 0.45 ? '' : 'k-jauge--sang', `Prêt à ${UI.pct(Math.min(1, p))}`)}<b>${m}</b></div></article>${J.duels.peut(s, r) ? UI.aide('duel') : ''}
      <ol class="ci-echelle" data-k="echelle">${rangs.join('')}<li class="ci-marche is-prochain" data-k="r${r.id}"><b class="ci-marche__n">${rang - 1}</b>${visage(r.id, 'fier', 48)}<span><b>${UI.txt(r.nom)}</b><small>À portée de marteau</small></span>${UI.ico('duel', 24)}</li>
      <li class="ci-marche is-toi" data-k="toi"><b class="ci-marche__n">${rang}</b>${visage('ilan', 'fier', 48)}<span><b>Toi, ${renomme(s)}</b><small>Puissance ${UI.n(moi)}</small><small>Renom ${UI.n(s.renom)}${J.renommee(s) ? ` : ventes +${UI.pct(J.renommee(s))}` : ''}</small></span></li>
      ${vaincus.slice(0, 5).map((x, i) => `<li class="ci-marche is-vaincu" data-k="r${x.id}"><b class="ci-marche__n">${rang + 1 + i}</b>${visage(x.id, 'triste', 48)}<span><b>${UI.txt(x.nom)}</b></span></li>`).join('')}${vaincus.length > 5 ? `<li class="ci-marche is-brume" data-k="bas"><span>Et ${pl(vaincus.length - 5, 'autre')} plus bas</span></li>` : ''}</ol>`;
  }
  function defi(s) {
    const r = prochain(s); if (!r) return ''; const peut = J.duels.peut(s, r), serieux = J.combat.serieux(s), b = Math.ceil(R.duel.seuil * r.score), moi = J.puissance(s);
    return (peut && !serieux ? '' : `<p class="ci-raison">${UI.ico('puissance', 16)}<span>${serieux ? UI.texte('raisons.combat') : `Puissance <b class="t-rouge">${UI.n(moi)}</b> sur ${UI.n(b)} pour être pris au sérieux.`}</span></p>`) + UI.btn('DÉFIER', { act: 'defier', d: { id: r.id }, off: !peut || serieux, cls: 'k-btn--chaud k-btn--large ci-defier' });
  }

  // ================================================================== chantiers
  const plus = (k) => (n) => '+' + UI.pct(Math.pow(k, n) - 1);
  const EFFETS = { fourneau: ['Talent de forge', (n) => '+' + 4 * n], comptoir: ['Prix de vente', plus(1.1)], galerie: ['Minerai', plus(1.15)], garnison: ['Force de l’équipe', plus(1.06)], foyer: ['Lingots ardents', (n) => R.ardents.max + n], auberge: ['Équipes en expédition', (n) => J.guilde.effets(UI.s).voyages + n] };
  function chantiers(s) {
    return D.ordreBatiments.map((k) => { // tenir le doigt enchaîne les niveaux
      const b = D.batiments[k], n = J.bat(s, k), fini = n >= b.max, c = fini ? 0 : J.batir.cout(s, k), peut = !fini && s.or >= c, [quoi, val] = EFFETS[k];
      return `<article class="k-plaque k-plaque--clous ci-bat ${n ? '' : 'is-friche'}" data-k="b-${k}" data-b="${k}"><span class="ci-bat__ico">${UI.ico('bat-' + k, 48)}<b class="ci-niv">${n}</b></span><div><h3>${UI.txt(b.nom)}</h3><p class="k-petit">${quoi}</p><p class="ci-effet">${fini ? `<b class="t-or">${val(n)}</b>` : `<b>${n || k === 'foyer' || k === 'auberge' ? val(n) : 'rien'}</b>${UI.ico('droite', 16)}<b class="t-vert">${val(n + 1)}</b>`}</p></div>
        ${fini ? '<span class="ci-fini">Achevé</span>' : `<div class="ci-bat__p">${UI.btn(`<span class="k-prix ${peut ? '' : 't-rouge'}">${UI.ico('or', 16)}${UI.n(c)}</span>`, { tenir: 'batir', d: { k, muet: 1 }, off: !peut, aria: `${n ? 'Agrandir' : 'Bâtir'} : ${b.nom}`, sous: peut ? (n ? 'Agrandir' : 'Bâtir') : `manque${NB}${UI.n(c - s.or)}` })}</div>`}</article>`; }).join('');
  }

  // ================================================================== feuilles
  UI.feuille('cite-client', { titre: 'La fiche client',
    rendre(s, p) {
      const id = p.id, cl = D.clients[id], c = s.clients[id] || { n: 0 }, k = J.cran(s, id), n = reste(s, id), cmd = s.commandes.find((x) => x.client === id), tm = J.commandes.metalMax(s), x = s.clients[id] && J.equipe.peut(s, id) ? promesse(s, id) : { fois: 1 }, p1 = J.guilde.personne(s, id);
      const piece = (o, slot) => { const quoi = slot === 'arme' ? D.familles[cl.famille].nom : D.emplacements[slot].nom, vieux = o && o.t < tm; return `<li data-k="${slot}">${o ? `<button class="k-case" data-r="${o.q}" data-act="voir" data-slot="${slot}" data-id="${id}" aria-label="${UI.nomObjet(o)}">${UI.icoObjet(o, 48)}${o.plus ? `<span class="k-case__n">+${o.plus}</span>` : ''}</button>` : `<span class="k-case k-case--vide">${UI.ico(slot === 'arme' ? 'atk' : 'def', 24)}</span>`}<div><b>${o ? UI.nomObjet(o) : quoi}</b><small>${!o ? 'Rien de toi pour l’instant' : vieux ? `Mieux : ${UI.nomPlan({ slot, famille: slot === 'arme' ? cl.famille : undefined, t: tm }).toLowerCase()}` : o.q < 4 ? `Mieux : la même en ${UI.txt(D.qualites[o.q + 1].nom)}` : 'Difficile de faire mieux'}</small></div></li>`; };
      return `<div class="ci-fiche"><div class="ci-fiche__t">${visage(id, k ? 'sourire' : 'neutre', 64)}<div><h2 class="k-titre">${UI.txt(cl.nom)}</h2>${coeurs(s, id, 24)}</div>${UI.croix()}</div>
        <ul class="k-props"><li>${UI.ico('coeur', 32)}<span><b>${k ? faveur(id, k) : 'Pas encore de faveur'}</b><small>${n ? `Encore ${pl(n, 'livraison')} : ${faveur(id, k + 1)}` : 'Six cœurs. Il n’y en a pas sept.'}</small></span></li>
        <li>${UI.ico('role-' + cl.role, 32)}<span><b>${T.roles[cl.role]}, toutes les ${p1.cadence}${NB}s</b><small>${J.equipe.peut(s, id) ? UI.txt(cl.roleTexte) : `${UI.txt(cl.roleTexte)} Encore ${pl(R.confiance[1] - c.n, 'livraison')} avant de te suivre.`}</small></span></li></ul>
        ${x.fois >= 1.3 ? `<p class="ci-promesse">${UI.ico('atk', 24)}<span>${UI.n(attaque(s, id))}${NB}d’attaque. Avec ${un(x.plan)} ${UI.txt(D.qualites[x.q].nom)} : <b class="t-vert">×${UI.dec(x.fois)}</b></span></p>` : ''}
        <ul class="ci-pieces">${piece(sur(s, id, 'arme'), 'arme')}${piece(sur(s, id, 'armure'), 'armure')}</ul>
        ${cmd ? `<button class="ci-rappel" data-act="commande" data-c="${cmd.id}">${UI.ico('commande', 24)}<span>Attend : ${UI.nomPlan(cmd)}</span>${UI.ico('droite', 16)}</button>` : ''}</div>`;
    },
    pied(s, p) {
      const a = J.acces(s); if (J.guilde.est(s, p.id)) return UI.btn('Sa fiche de guilde', { act: 'membre', d: { id: p.id }, ico: 'guilde', cls: 'k-btn--large' }); if (a.guilde || !J.equipe.peut(s, p.id)) return ''; const dedans = s.equipe.includes(p.id); // la guilde ouverte, l'équipe se compose là-bas
      return `<div class="k-ligne">${UI.btn(dedans ? 'Laisser souffler' : s.equipe.length >= J.equipe.max(s) ? `Remplace ${UI.nomGens(s.equipe[0])}` : 'Enrôler', { act: 'enroler', d: { id: p.id }, cls: 'k-suite ' + (dedans ? '' : 'k-btn--chaud') })}</div>`;
    } });

  UI.feuille('cite-choix', { titre: 'Laquelle partira ?',
    rendre(s, p) {
      const c = s.commandes.find((x) => x.id === p.c); if (!c) return UI.croix() + UI.vide('commande', UI.texte('raisons.commande')); const l = candidats(s, c), o = choisie(s, c, l);
      return `${UI.enTete('Laquelle partira ?')}<div class="ci-choix">${l.map((x) => `<button class="ci-option" data-k="o${x.id}" data-act="prendre" data-c="${c.id}" data-id="${x.id}" aria-pressed="${x === o}"><span class="k-case" data-r="${x.q}">${UI.icoObjet(x, 48)}${x.plus ? `<span class="k-case__n">+${x.plus}</span>` : ''}</span><span class="k-suite"><b>${UI.nomObjet(x)}</b><small class="r-${x.q}">${UI.txt(UI.genreQ(x))}${x.runes.length ? ' · ' + x.runes.map((r) => UI.txt(D.runes[r.id].nom)).join(', ') : ''}</small>${garde('mx' + x.id, 2000, () => J.mieux(s, x)) ? `<small class="t-vert">${UI.ico('hausse', 16)}Mieux que la tienne</small>` : ''}</span><span class="ci-option__p"><span class="k-prix t-or">${UI.ico('or', 16)}${UI.n(J.commandes.paie(s, c, x))}</span><span class="k-prix">${UI.ico('renom', 16)}+${UI.n(R.renomLivraison[x.q] * (1 + c.t))}</span></span></button>`).join('')}</div>`;
    },
    pied: (s, p) => (s.commandes.some((x) => x.id === p.c) ? UI.btn('Livrer', { act: 'livrer', d: { c: p.c, muet: 1 }, cls: 'k-btn--chaud k-btn--large' }) : ''),
    actions: { prendre(d) { etat().choix[d.c] = +d.id; } } });

  // ================================================================== l'écran
  const montre = (sel, choc) => { const el = UI.app.querySelector('.k-panneau ' + sel); if (!el) return null; el.scrollIntoView({ block: 'center' }); if (choc && !UI.calme()) KIT.choc(el); return el; };
  const ouvrirClient = (id) => { if (UI.s.clients[id]) UI.ouvrir('cite-client', { id }); };
  // les actions valent aussi dans les feuilles, même ouvertes depuis un autre écran
  const ACTIONS = {
    client: (d) => ouvrirClient(d.id),
    voir(d) { const o = J.guilde.sur(UI.s, d.id, d.slot); if (o) UI.ouvrir('fiche', { objet: o }); },
    membre(d) { UI.fermerTout(); UI.aller('guilde', 'membres'); UI.ouvrir('membre', { id: d.id }); },
    commande(d) { UI.aller('cite', 'comptoir'); montre(`[data-c="${d.c}"]`, true); },
    choisir(d) { UI.ouvrir('cite-choix', { c: +d.c }); },
    async livrer(d, el) {
      const s = UI.s, id = +d.c, c = s.commandes.find((x) => x.id === id), place = s.commandes.indexOf(c), o = c && choisie(s, c);
      if (o && o.q >= 4 && !(await UI.demander({ titre: `La livrer à ${UI.nomGens(c.client)} ?`, texte: `${UI.nomObjet(o)}, ${UI.txt(UI.genreQ(o))}. Elle ne reviendra pas.`, oui: 'Livrer', non: 'Garder', danger: true }))) return;
      const r = o ? J.commandes.livrer(s, id, o.id) : { ok: false, raison: c ? 'objet' : 'commande' }; if (!UI.tente(r, el)) return;
      etat().livrees.push({ c, or: r.or, renom: r.renom, cran: r.cran, place, fin: heure() + 3200 }); UI.moment(() => new Promise((ok) => setTimeout(ok, 1900))); // le merci d'abord, les dialogues ensuite
    UI.aller('cite', 'comptoir'); const carte = montre(`[data-k="c${id}"]`); if (carte) KIT.etincelles(carte.querySelector('.k-tampon') || carte, { n: 18 }); UI.vibre(20);
    },
    remplir: (d, el) => { rempli(+d.i, el); }, 'tout-remplir'(d, el) { const s = UI.s; O.liste(s).forEach((c, i) => { if (!c.fait && O.pieces(s, c).length >= c.n) rempli(i, el); }); },
    'forger-lot'(d) { const s = UI.s, c = O.liste(s)[+d.i]; if (!c) return; const slot = c.slot === 'tout' ? (J.dernier && J.dernier.slot) || 'arme' : c.slot === 'petite' ? D.petites.find((x) => J.forge.ouvert(s, x)) || 'casque' : c.slot; UI.aller('forge', 'enclume', { plan: { slot, famille: slot === 'arme' ? 'lame' : undefined, t: c.t } }); },
    forger(d) { const c = UI.s.commandes.find((x) => x.id === +d.c); if (c) UI.aller('forge', 'enclume', { plan: { slot: c.slot, famille: c.famille, t: c.t }, commande: c.id }); },
    chercher(d) { const s = UI.s, i = +d.i; if (d.type === 'minerai' && J.acces(s).mine) UI.aller('mine', null, { t: i }); else if (d.type === 'minerai') UI.aller('forge', 'enclume'); else UI.aller('aventure', null, { zone: i }); },
    refuser(d, el) { if (UI.tente(J.commandes.refuser(UI.s, +d.c), el)) delete etat().choix[d.c]; },
    enroler(d, el) { const s = UI.s, av = s.equipe.includes(d.id); if (!UI.tente(J.equipe.basculer(s, d.id), el)) return; cache = {}; UI.aller('cite', 'compagnie'); if (!av) { const p = montre(`[data-k="p-${d.id}"]`); if (p) KIT.etincelles(p, { n: 12 }); } },
    defier(d, el) { const f = UI.defierRival; if (f) return f(d.id, el); UI.tente(J.duels.defier(UI.s), el); },
    batir(d, el) { const s = UI.s, r = J.batir.faire(s, d.k); if (!r.ok) { if (el) UI.tente(r, el); return; } etat().bat = d.k; const c = UI.app.querySelector(`[data-k="b-${d.k}"] .ci-bat__ico`); if (c) { KIT.choc(c); KIT.etincelles(c, { n: 10 }); } UI.vibre(12); },
  };
  for (const f of ['cite-client', 'cite-choix']) UI.feuilles[f].actions = Object.assign({}, ACTIONS, UI.feuilles[f].actions);

  UI.ecran('cite', {
    musique: 'cite',
    sections(s) { const a = J.acces(s), p = garde('past', 400, () => J.pastilles(s)); return [['comptoir', 'Comptoir', p.comptoir], ['contrats', 'Contrats', p.contrats], ['compagnie', 'Compagnie'], ['classement', 'Classement', p.classement], ['chantiers', 'Chantiers']].filter(([id]) => a[id]); },
    scene(s, section) { const c = UI.partage.cite, b = section === 'chantiers' ? etat().bat : null; if (!c || c.section !== section || c.batiment !== b) UI.partage.cite = { section, batiment: b }; return { nom: 'cite', params: {} }; },
    rendre(s, section) { return section === 'contrats' ? contrats(s) : section === 'compagnie' ? compagnie(s) : section === 'classement' ? classement(s) : section === 'chantiers' ? chantiers(s) : comptoir(s); },
    quai: (s, section) => (section === 'classement' ? defi(s) : section === 'contrats' ? quaiContrats(s) : ''),
    actions: ACTIONS,
    toucher(id) {
      const s = UI.s, [quoi, qui] = String(id || '').split(':'); if (!id) return;
      if (quoi === 'client') { const c = s.commandes.find((x) => x.client === qui); if (c && UI.section() !== 'comptoir') { UI.aller('cite', 'comptoir'); montre(`[data-c="${c.id}"]`, true); } else ouvrirClient(qui); }
      else if (quoi === 'ami') { if (J.guilde.est(s, qui)) ACTIONS.membre({ id: qui }); else ouvrirClient(qui); }
      else if (quoi === 'rival' && J.acces(s).classement) { UI.aller('cite', 'classement'); montre('.ci-rival', true); }
      else if (quoi === 'batiment' && J.acces(s).chantiers) { etat().bat = qui; UI.aller('cite', 'chantiers'); montre(`[data-b="${qui}"]`, true); }
    },
    entrer(s, o) { const g = o.guide; if (g && g.k) etat().bat = g.k; if (g && (g.k || g.client || g.qui)) setTimeout(() => { if (UI.etat.lieu !== 'cite') return; const c = g.id === 'livrer' && s.commandes.find((x) => candidats(s, x).length); montre(g.k ? `[data-b="${g.k}"]` : g.id === 'equipe' ? `[data-k="l${g.qui}"]` : c ? `[data-c="${c.id}"]` : `[data-k="v${g.client || g.qui}"]`, true); }, 60); },
    sortir() { etat().livrees = []; etat().remplis = {}; },
  });
})(typeof window !== 'undefined' ? window : globalThis);
