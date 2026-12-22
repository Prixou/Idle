/* Interface, la Cité : Comptoir (commandes, clients), Compagnie (équipe, expéditions), Classement (duels), Chantiers.
   Feuilles : cite-client { id }, cite-choix { c }, cite-expedition { qui }. UI.partage.cite = { section, batiment }. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, KIT = root.KIT, R = D.regles, NB = '\u00a0';
  const heure = () => performance.now(), pl = (n, mot) => `${n}${NB}${mot}${n > 1 ? 's' : ''}`;

  // ================================================================== ce que les gens disent. DATA.textes.cite, s'il existe un jour, passe devant.
  const T = Object.assign({
    commandes: {
      maera: { arme: ['Mes recrues se battent avec des broches à rôtir.', 'Il me faut une lame. Droite, de préférence.'], armure: ['La dernière s’est fendue. C’était un éternuement.', 'Quelque chose qui tienne plus longtemps qu’un discours.'], casque: ['Elles ont la tête dure. Pas assez.'], anneau: ['C’est pour Odile. Ne pose pas de question.'] },
      dorn: { arme: ['PLUS LOURD. LE MUR EST TOUJOURS LÀ.', 'L’ANCIEN ? JE L’AI FINI.'], armure: ['DU SOLIDE. J’AI DIT SOLIDE ?', 'ÇA DOIT TENIR JUSQU’À LUNDI.'], casque: ['POUR LES OREILLES. TROP TARD, MAIS BON.'], anneau: ['LE PLUS GROS QUE TU AS. C’EST POUR LE POUCE.'] },
      nim: { arme: ['Deux. Enfin, la deuxième, je la rendrai.', 'Quelque chose de discret. Comme moi. Qui a crié ?'], armure: ['Légère. Je sors souvent par le toit.', 'Avec des poches. Beaucoup de poches.'], casque: ['Un casque qui ne tinte pas, ça existe ?'], anneau: ['On m’en a repris un. Le propriétaire, je crois.'] },
      aubin: { arme: ['Une masse un peu plus persuasive, s’il te plaît.', 'La foi déplace les montagnes. Pour le reste, il faut du poids.'], armure: ['Jeudi, je revois le brigand. Il a promis de réfléchir.', 'Tendre l’autre joue, oui. L’autre côte, non.'], casque: ['Je m’incline souvent. Parfois trop près.'], anneau: ['Pour bénir plus fort de la main droite.'] },
      ysolde: { arme: ['Une lance. Que je n’aie pas à m’approcher des gens.', 'On m’a dit du bien de vous. J’ai fait vérifier.'], armure: ['Quelque chose qui se porte au dîner comme au siège.', 'La mienne est démodée. Les flèches l’ont remarqué.'], casque: ['Sans plumes. Les plumes, c’est pour les perdants.'], anneau: ['Il doit se voir de loin. Moi aussi.'] },
      oswin: { arme: ['Une lance, pour le rayon du haut. Et pour ce qui y vit.', 'Je venais pour… ah. C’est écrit dans ma manche.'], armure: ['Les livres tombent. Les plus gros, surtout.', 'Comme celle du roi Oudin. Il est mort de vieillesse, lui.'], casque: ['Le même qu’avant la grande grêle, mais pour après.'], anneau: ['Il me rappellera quelque chose. Je ne sais plus quoi.'] },
    },
    merci: { maera: 'Repos. C’est un ordre, et un merci.', dorn: 'ÇA, C’EST UN BRUIT QUI ME PLAÎT.', nim: 'Parfait ! Je ressors par où ?', aubin: 'Voilà qui donne envie de prier pour quelqu’un.', ysolde: 'Convenable. Ne rougissez pas, je reviendrai.', oswin: 'Une merveille. Qu’est-ce que c’est ? Non, ne dis rien.' },
    rivaux: { navet: 'Je m’entraîne contre un sac de farine. Il mène deux à un.', pioche: 'Tu faisais la queue au pain. Reprends ta place.', ombre: 'Tu ne me vois pas. Si ? Fais comme si.', grosbill: 'Mon marteau est plus grand que ta maison. J’ai mesuré.', selene: 'La lune m’avait annoncé quelqu’un. Elle avait dit : plus grand.', tankpapy: 'À mon âge, on ne recule plus. C’est le dos.', mimosa: 'Je mets des fleurs sur mes dagues. Ensuite, sur les gens.', braskor: 'Je tape. Tu tombes. On va manger.', corbeau: 'J’ai prié pour toi. Au passé.', kaiser: 'Pousse-toi, l’artisan. Tu fais de l’ombre à ma lame.', lune: 'Kaiser77 parle beaucoup. Moi, je compte jusqu’à un.', azrel: 'Ton feu a quelque chose d’ancien. Montre.' },
    ligue: ['La Ligue m’a parlé de toi. En bas de page.', 'J’ai fait trois jours de route. Tâche de durer.', 'Signe ici, ici, et là en cas de décès.', 'Ma lame a un nom. La tienne a un prix.', 'On m’avait promis un forgeron. C’est toi, le forgeron ?', 'Je ne connais pas la défaite. On nous présentera.'],
    roles: { bouclier: 'Bouclier', seisme: 'Séisme', embuscade: 'Embuscade', soin: 'Soin', mecenat: 'Mécénat', rune: 'Rune' },
  }, D.textes.cite);

  // ================================================================== petits calculs, gardés en mémoire
  const etat = () => UI.etat.cite || (UI.etat.cite = { choix: {}, livrees: [], butins: [], exp: {}, bat: null });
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
  /* ce que rapportera une expédition, à peu de chose près (même calcul que J.expeditions.recolter) */
  const butin = (s, id, z, duree) => {
    if (J.expeditions.butin) return J.expeditions.butin(s, id, z, duree); const h = duree / 3600, r = J.expeditions.ratio(s, id, z) * (1 + 0.15 * J.bat(s, 'auberge')) * (1 + 0.05 * J.cran(s, id));
    return { composants: Math.round(R.expeditions.composants * h * r * Math.pow(0.93, h)), minerai: Math.round(40 * h * r * (1 + z)), noyaux: R.expeditions.noyaux * h * r, eclats: Math.round((z + 1) * h * r * 1.5) };
  };
  const gains = (g, z, env) => [['composant', z, g.composants], ['minerai', z + 1, g.minerai], ['noyau', z, g.noyaux], ['eclats', 0, g.eclats]].filter((x) => x[2] >= 0.1)
    .map(([type, i, n], k) => `<li data-k="${type}" style="--i:${k}">${UI.ico(type === 'eclats' ? 'eclats' : UI.icoMatiere(type, i), 32)}<b>${n < 1 ? UI.pct(n) : (env ? '~' + NB : '+') + UI.n(n)}</b><small>${type === 'eclats' ? 'Éclats' : UI.txt(UI.nomMatiere(type, i))}</small></li>`).join('');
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
      <div class="ci-cmd__dit"><h3>${UI.txt(D.clients[x.c.client].nom)}</h3><q>${UI.txt(T.merci[x.c.client])}</q></div>
      <ul class="ci-recu" data-k="recu"><li>${UI.ico('or', 32)}<b>+${UI.n(x.or)}</b></li><li>${UI.ico('renom', 32)}<b>+${UI.n(x.renom)}</b></li>${x.cran ? `<li>${UI.ico('coeur', 32)}<b>+1</b></li>` : ''}</ul>
      <p class="k-tampon is-frappe" data-k="tampon" role="status">Livré</p><span class="ci-pluie" data-k="pluie" aria-hidden="true">${Array.from({ length: 9 }, () => UI.ico('or', 16)).join('')}</span></article>`;
  function comptoir(s) {
    const e = etat(), t = heure(); e.livrees = e.livrees.filter((x) => t < x.fin); const l = s.commandes.map((c) => ({ c })); for (const x of e.livrees) l.splice(Math.min(x.place, l.length), 0, x);
    const chaude = e.livrees.length ? -1 : (s.commandes.find((c) => candidats(s, c).length) || {}).id, la = J.commandes.presents(s), attend = la.filter((id) => !s.commandes.some((c) => c.client === id)).length, plein = l.length >= R.commandes.max;
    const futur = D.ordreClients.find((id) => s.livraisons < D.arriveeClients[id]);
    return (s.livraisons < 2 ? UI.aide('commande') : '') + l.map((x) => (x.fin ? livree(x) : commande(s, x.c, x.c.id === chaude))).join('')
      + (plein ? '' : `<div class="ci-attente" data-k="attente">${UI.ico('sablier', 24)}<span>${attend ? `${l.length ? 'Une autre commande' : 'Quelqu’un pousse la porte'} dans ${UI.duree(s.commandeT)}` : 'La rue regarde ce que tu livres. Livre.'}</span>${attend ? UI.jauge(1 - s.commandeT / J.commandes.delai(s), 'k-jauge--s') : ''}</div>`)
      + `<section class="k-plaque k-plaque--clous ci-gens" data-k="gens">${titre('Tes clients', pl(s.livraisons, 'livraison'))}${la.filter((id) => s.clients[id]).map((id) => client(s, id)).join('')}${futur ? `<div class="ci-client is-futur" data-k="futur">${visage(futur, 'neutre', 48)}<div><b>Quelqu’un hésite sur le seuil</b><small>Encore ${pl(D.arriveeClients[futur] - s.livraisons, 'livraison')}</small></div></div>` : ''}</section>`;
  }
  const porte = (o, slot) => (o ? `<span class="ci-porte q-${o.q}">${UI.icoObjet(o, 32)}</span>` : `<span class="ci-porte is-vide">${UI.ico(slot === 'arme' ? 'atk' : 'def', 16)}</span>`);
  function client(s, id) {
    const c = s.clients[id], k = J.cran(s, id), n = reste(s, id);
    return `<button class="ci-client" data-k="cl${id}" data-act="client" data-id="${id}">${visage(id, k > 2 ? 'sourire' : 'neutre', 48)}<div><span class="ci-client__h"><b>${UI.nomGens(id)}</b>${coeurs(s, id)}</span><small>${k ? `<i class="t-vert">${faveur(id, k)}</i>` : `1er cœur : ${faveur(id, 1)}`}</small><small>${!n ? 'Confiance entière' : k === 1 ? `Encore ${n} et il se bat pour toi`.replace('il se', { maera: 'elle se', ysolde: 'elle se' }[id] || 'il se') : k ? `Prochain cœur : ${pl(n, 'livraison')}` : `Encore ${pl(n, 'livraison')}`}</small></div>${porte(c.arme, 'arme')}${porte(c.armure, 'armure')}</button>`;
  }

  // ================================================================== compagnie
  const attaque = (s, id) => garde('atk' + id, 900, () => J.combat.atkAmi(s, id));
  function poste(s, id, i) {
    if (!id) return `<div class="ci-poste is-libre" data-k="p-${i}">${UI.ico('duel', 32)}<b>Place libre</b><small>Enrôle quelqu’un</small></div>`; const cl = D.clients[id], c = s.clients[id];
    return `<button class="k-plaque k-plaque--clous ci-poste" data-k="p-${id}" data-act="client" data-id="${id}">${visage(id, 'fier', 64)}<div><b>${UI.txt(cl.court)}</b><span class="ci-force">${UI.ico('atk', 16)}${UI.n(attaque(s, id))}</span><small>${T.roles[cl.role]}</small></div><span class="ci-role">${UI.ico('role-' + cl.role, 32)}${coeursCourts(s, id)}</span><span class="ci-duo">${porte(c.arme, 'arme')}${porte(c.armure, 'armure')}</span></button>`;
  }
  const coeursCourts = (s, id) => `<span class="ci-force">${UI.ico('coeur', 16)}${J.cran(s, id)}</span>`;
  const lieu = (z) => UI.txt(J.zone(z).nom);
  const voyage = (e) => `<article class="k-plaque k-plaque--clous ci-voyage" data-k="v${e.qui}">${visage(e.qui, 'neutre', 64)}<div><h3>${UI.nomGens(e.qui)}</h3><p class="k-petit">${lieu(e.zone)}</p>${UI.jauge(1 - e.reste / e.duree, '', UI.duree(e.reste))}</div></article>`;
  const retour = (e) => `<article class="k-papier ci-voyage is-retour" data-k="v${e.qui}">${visage(e.qui, 'sourire', 64)}<div><h3>${UI.nomGens(e.qui)} est de retour</h3><p class="k-petit">${lieu(e.zone)}. Le sac a l’air lourd.</p></div><span class="k-brulure">${UI.btn('Accueillir', { act: 'accueillir', d: { id: e.qui, muet: 1 }, cls: 'k-btn--chaud' })}</span></article>`;
  const deballe = (x) => `<article class="k-papier ci-voyage is-deballe" data-k="v${x.qui}">${visage(x.qui, 'fier', 64, 'ci-saute')}<div><h3>${UI.nomGens(x.qui)} vide son sac</h3><p class="k-petit">${lieu(x.zone)}</p></div><ul class="ci-butin" data-k="butin">${gains(x.gains, x.zone)}</ul></article>`;
  function compagnie(s, a) {
    const e = etat(), t = heure(), P = J.expeditions; e.butins = e.butins.filter((x) => t < x.fin); const rentres = s.expeditions.filter((x) => x.reste <= 0), partis = s.expeditions.filter((x) => x.reste > 0), libres = D.ordreClients.filter((id) => J.equipe.peut(s, id) && !P.occupe(s, id) && !s.equipe.includes(id)), futurs = J.commandes.presents(s).filter((id) => s.clients[id] && !J.equipe.peut(s, id)), places = P.places(s);
    return e.butins.map(deballe).join('') + rentres.map(retour).join('') + `<div class="ci-postes" data-k="postes">${Array.from({ length: J.equipe.max() }, (_, i) => poste(s, s.equipe[i], i)).join('')}</div>` + UI.aide('equipe')
      + (libres.length ? `<section class="k-plaque k-plaque--clous ci-gens" data-k="libres">${libres.map((id) => `<div class="ci-client ci-client--b" data-k="l${id}"><button class="ci-qui" data-act="client" data-id="${id}" aria-label="${UI.nomGens(id)}">${visage(id, 'neutre', 48)}</button><div><b>${UI.nomGens(id)}</b><small>${T.roles[D.clients[id].role]} · ${UI.ico('atk', 16)}${UI.n(attaque(s, id))}</small>${s.equipe.length >= J.equipe.max() ? `<small>Remplace ${UI.nomGens(s.equipe[0])}</small>` : ''}</div>${UI.btn('Enrôler', { act: 'enroler', d: { id }, cls: 'k-btn--petit' })}</div>`).join('')}</section>` : '')
      + (a.expeditions ? titre('Expéditions', `${s.expeditions.length}/${places}`) + partis.map(voyage).join('') + (s.expeditions.length >= places ? '' : `<div class="ci-depart" data-k="depart">${UI.ico('expedition', 48)}<p>${libres.length ? 'Une carte, un sac, et personne pour les porter.' : 'Personne de libre. Laisse partir un équipier, ou gagne la confiance d’un autre.'}</p>${UI.btn('Envoyer', { act: 'preparer', cls: rentres.length || !libres.length ? '' : 'k-btn--chaud', off: !libres.length })}</div>`) + (partis.length || !libres.length ? '' : UI.aide('expedition')) : '')
      + (futurs.length ? titre('Pas encore convaincus') + `<div class="ci-futurs" data-k="futurs">${futurs.map((id) => `<button data-k="f${id}" data-act="client" data-id="${id}">${visage(id, 'neutre', 48)}<b>${UI.nomGens(id)}</b><small>Encore ${R.confiance[1] - s.clients[id].n}</small></button>`).join('')}</div>` : '');
  }

  // ================================================================== classement
  const dit = (r) => UI.txt(r.ligue ? T.ligue[(+r.id.slice(5) * 5 + 1) % T.ligue.length] : T.rivaux[r.id] || T.ligue[0]);
  function classement(s) {
    const l = liste(s), r = prochain(s), rang = J.duels.rang(s), moi = J.puissance(s); if (!r) return UI.vide('duel', 'Plus personne au-dessus. C’est calme.');
    const debout = l.filter((x) => !s.rang.vaincus[x.id]), vaincus = l.filter((x) => s.rang.vaincus[x.id]).reverse(), p = pret(s, r), [, m, cls] = mot(p), haut = debout.slice(1);
    // au-dessus : Kaiser (ou le premier de tous), et les trois suivants ; entre eux, ceux qu'on ne distingue pas encore
    const garder = haut.map((x, i) => i < 3 || x.id === 'kaiser' || (i === haut.length - 1 && !haut.some((y) => y.id === 'kaiser'))), rangs = []; let n = 0;
    for (let i = haut.length - 1; i >= 0; i--) { if (!garder[i]) { n++; if (!i || garder[i - 1]) { rangs.push(`<li class="ci-marche is-brume" data-k="n${i}"><span>${pl(n, 'silhouette')} dans la brume</span></li>`); n = 0; } continue; } const x = haut[i], k = x.id === 'kaiser'; rangs.push(`<li class="ci-marche ${k ? 'is-roi' : 'is-loin'}" data-k="r${x.id}" style="--loin:${Math.min(4, i + 1)}"><b class="ci-marche__n">${rang - 2 - i}</b>${visage(x.id, 'fier', 48)}<span><b>${k || i < 3 ? UI.txt(x.nom) : '? ? ?'}</b><small>${k ? 'Ne regarde jamais en bas' : i < 2 ? `Puissance ${UI.n(x.score)}` : i === 2 ? 'On ne voit que ses semelles' : 'Là-haut, tout là-haut'}</small></span>${k ? UI.ico('etoile', 24) : ''}</li>`); }
    return `<article class="k-plaque k-plaque--clous ci-rival ${r.id === 'kaiser' ? 'is-roi' : ''}" data-k="rival-${r.id}"><div class="ci-rival__t">${visage(r.id, p >= 1 ? 'inquiet' : 'fier', 64)}<div><h2 class="k-titre">${UI.txt(r.nom)}</h2><span class="ci-force">${UI.ico(`${r.famille}-${Math.min(9, r.metal)}`, 24)}${UI.txt(D.familles[r.famille].nom)}<i>·</i>${UI.ico('puissance', 16)}${UI.n(r.score)}</span></div><b class="ci-rang"><small>rang</small>${rang - 1}</b></div>
      <q>${dit(r)}</q><div class="ci-pret ci-pret--${cls}">${UI.jauge(p, p >= 0.7 ? 'k-jauge--pv' : p >= 0.45 ? '' : 'k-jauge--sang', `Prêt à ${UI.pct(Math.min(1, p))}`)}<b>${m}</b></div></article>${J.duels.peut(s, r) ? UI.aide('duel') : ''}
      <ol class="ci-echelle" data-k="echelle">${rangs.join('')}<li class="ci-marche is-prochain" data-k="r${r.id}"><b class="ci-marche__n">${rang - 1}</b>${visage(r.id, 'fier', 48)}<span><b>${UI.txt(r.nom)}</b><small>À portée de marteau</small></span>${UI.ico('duel', 24)}</li>
      <li class="ci-marche is-toi" data-k="toi"><b class="ci-marche__n">${rang}</b>${visage('ilan', 'fier', 48)}<span><b>Toi</b><small>Puissance ${UI.n(moi)}</small></span></li>
      ${vaincus.slice(0, 5).map((x, i) => `<li class="ci-marche is-vaincu" data-k="r${x.id}"><b class="ci-marche__n">${rang + 1 + i}</b>${visage(x.id, 'triste', 48)}<span><b>${UI.txt(x.nom)}</b></span></li>`).join('')}${vaincus.length > 5 ? `<li class="ci-marche is-brume" data-k="bas"><span>Et ${pl(vaincus.length - 5, 'autre')} plus bas</span></li>` : ''}</ol>`;
  }
  function defi(s) {
    const r = prochain(s); if (!r) return ''; const peut = J.duels.peut(s, r), serieux = J.combat.serieux(s), b = Math.ceil(R.duel.seuil * r.score), moi = J.puissance(s);
    return (peut && !serieux ? '' : `<p class="ci-raison">${UI.ico('puissance', 16)}${serieux ? UI.texte('raisons.combat') : `Puissance <b class="t-rouge">${UI.n(moi)}</b> sur ${UI.n(b)} pour être pris au sérieux.`}</p>`) + UI.btn('DÉFIER', { act: 'defier', d: { id: r.id }, off: !peut || serieux, cls: 'k-btn--chaud k-btn--large ci-defier' });
  }

  // ================================================================== chantiers
  const plus = (k) => (n) => '+' + UI.pct(Math.pow(k, n) - 1);
  const EFFETS = { fourneau: ['Talent de forge', (n) => '+' + 4 * n], comptoir: ['Prix de vente', plus(1.1)], galerie: ['Minerai', plus(1.15)], garnison: ['Force de l’équipe', plus(1.06)], foyer: ['Lingots ardents', (n) => R.ardents.max + n], auberge: ['Expéditions', (n) => R.expeditions.places + n] };
  function chantiers(s) {
    return D.ordreBatiments.map((k) => { // tenir le doigt enchaîne les niveaux
      const b = D.batiments[k], n = J.bat(s, k), fini = n >= b.max, c = fini ? 0 : J.batir.cout(s, k), peut = !fini && s.or >= c, [quoi, val] = EFFETS[k];
      return `<article class="k-plaque k-plaque--clous ci-bat ${n ? '' : 'is-friche'}" data-k="b-${k}" data-b="${k}"><span class="ci-bat__ico">${UI.ico('bat-' + k, 48)}<b class="ci-niv">${n}</b></span><div><h3>${UI.txt(b.nom)}</h3><p class="k-petit">${quoi}</p><p class="ci-effet">${fini ? `<b class="t-or">${val(n)}</b>` : `<b>${n || k === 'foyer' || k === 'auberge' ? val(n) : 'rien'}</b>${UI.ico('droite', 16)}<b class="t-vert">${val(n + 1)}</b>`}</p></div>
        ${fini ? '<span class="ci-fini">Achevé</span>' : `<div class="ci-bat__p">${UI.btn(`<span class="k-prix ${peut ? '' : 't-rouge'}">${UI.ico('or', 16)}${UI.n(c)}</span>`, { tenir: 'batir', d: { k, muet: 1 }, off: !peut, aria: `${n ? 'Agrandir' : 'Bâtir'} : ${b.nom}`, sous: peut ? (n ? 'Agrandir' : 'Bâtir') : `manque${NB}${UI.n(c - s.or)}` })}</div>`}</article>`; }).join('');
  }

  // ================================================================== feuilles
  UI.feuille('cite-client', { titre: 'La fiche client',
    rendre(s, p) {
      const id = p.id, cl = D.clients[id], c = s.clients[id] || { n: 0 }, k = J.cran(s, id), n = reste(s, id), cmd = s.commandes.find((x) => x.client === id), tm = J.commandes.metalMax(s);
      const piece = (o, slot) => { const quoi = slot === 'arme' ? D.familles[cl.famille].nom : D.emplacements[slot].nom, vieux = o && o.t < tm; return `<li data-k="${slot}">${o ? `<button class="k-case" data-r="${o.q}" data-act="voir" data-slot="${slot}" data-id="${id}" aria-label="${UI.nomObjet(o)}">${UI.icoObjet(o, 48)}${o.plus ? `<span class="k-case__n">+${o.plus}</span>` : ''}</button>` : `<span class="k-case k-case--vide">${UI.ico(slot === 'arme' ? 'atk' : 'def', 24)}</span>`}<div><b>${o ? UI.nomObjet(o) : quoi}</b><small>${!o ? 'Rien de toi pour l’instant' : vieux ? `Mieux : ${UI.nomPlan({ slot, famille: slot === 'arme' ? cl.famille : undefined, t: tm }).toLowerCase()}` : o.q < 4 ? `Mieux : la même en ${UI.txt(D.qualites[o.q + 1].nom)}` : 'Difficile de faire mieux'}</small></div></li>`; };
      return `<div class="ci-fiche"><div class="ci-fiche__t">${visage(id, k ? 'sourire' : 'neutre', 64)}<div><h2 class="k-titre">${UI.txt(cl.nom)}</h2>${coeurs(s, id, 24)}</div></div>
        <ul class="k-props"><li>${UI.ico('coeur', 32)}<span><b>${k ? faveur(id, k) : 'Pas encore de faveur'}</b><small>${n ? `Encore ${pl(n, 'livraison')} : ${faveur(id, k + 1)}` : 'Six cœurs. Il n’y en a pas sept.'}</small></span></li>
        <li>${UI.ico('role-' + cl.role, 32)}<span><b>${T.roles[cl.role]}, toutes les ${cl.cadence}${NB}s</b><small>${J.equipe.peut(s, id) ? UI.txt(cl.roleTexte) : `${UI.txt(cl.roleTexte)} Encore ${pl(R.confiance[1] - c.n, 'livraison')} avant de te suivre.`}</small></span></li></ul>
        <ul class="ci-pieces">${piece(c.arme, 'arme')}${piece(c.armure, 'armure')}</ul>
        ${cmd ? `<button class="ci-rappel" data-act="commande" data-c="${cmd.id}">${UI.ico('commande', 24)}<span>Attend : ${UI.nomPlan(cmd)}</span>${UI.ico('droite', 16)}</button>` : ''}</div>`;
    },
    pied(s, p) {
      if (!J.equipe.peut(s, p.id)) return ''; const dedans = s.equipe.includes(p.id), e = s.expeditions.find((x) => x.qui === p.id), libre = J.expeditions.libres(s).includes(p.id), peut = libre && J.acces(s).expeditions && s.expeditions.length < J.expeditions.places(s);
      if (e) return `<p class="ci-raison">${UI.ico('expedition', 24)}${e.reste > 0 ? `De retour dans ${UI.duree(e.reste)}` : 'De retour, et le sac plein'}</p>`;
      return `<div class="k-ligne">${UI.btn(dedans ? 'Laisser souffler' : s.equipe.length >= J.equipe.max() ? `Remplace ${UI.nomGens(s.equipe[0])}` : 'Enrôler', { act: 'enroler', d: { id: p.id }, cls: 'k-suite ' + (dedans ? '' : 'k-btn--chaud') })}${peut ? UI.btn('Envoyer', { act: 'preparer', d: { id: p.id }, ico: 'expedition' }) : ''}</div>`;
    } });

  UI.feuille('cite-choix', { titre: 'Laquelle partira ?',
    rendre(s, p) {
      const c = s.commandes.find((x) => x.id === p.c); if (!c) return UI.vide('commande', UI.texte('raisons.commande')); const l = candidats(s, c), o = choisie(s, c, l);
      return `<div class="ci-choix">${l.map((x) => `<button class="ci-option" data-k="o${x.id}" data-act="prendre" data-c="${c.id}" data-id="${x.id}" aria-pressed="${x === o}"><span class="k-case" data-r="${x.q}">${UI.icoObjet(x, 48)}${x.plus ? `<span class="k-case__n">+${x.plus}</span>` : ''}</span><span class="k-suite"><b>${UI.nomObjet(x)}</b><small class="r-${x.q}">${UI.txt(UI.genreQ(x))}${x.runes.length ? ' · ' + x.runes.map((r) => UI.txt(D.runes[r.id].nom)).join(', ') : ''}</small>${garde('mx' + x.id, 2000, () => J.mieux(s, x)) ? `<small class="t-vert">${UI.ico('hausse', 16)}Mieux que la tienne</small>` : ''}</span><span class="ci-option__p"><span class="k-prix t-or">${UI.ico('or', 16)}${UI.n(J.commandes.paie(s, c, x))}</span><span class="k-prix">${UI.ico('renom', 16)}+${UI.n(R.renomLivraison[x.q] * (1 + c.t))}</span></span></button>`).join('')}</div>`;
    },
    pied: (s, p) => (s.commandes.some((x) => x.id === p.c) ? UI.btn('Livrer', { act: 'livrer', d: { c: p.c, muet: 1 }, cls: 'k-btn--chaud k-btn--large' }) : ''),
    actions: { prendre(d) { etat().choix[d.c] = +d.id; } } });

  /* où envoyer : les six lieux de la carte, puis le palier du Puits le plus profond */
  const lieux = (s) => { const l = []; for (let z = 0; z < Math.min(s.chasse.zoneMax, D.zones.length); z++) l.push(z); if (s.chasse.zoneMax > D.zones.length) l.push(s.chasse.zoneMax - 1); return l; };
  const voyageChoisi = (s) => { const x = etat().exp, l = J.expeditions.libres(s), z = lieux(s); return { qui: l.includes(x.qui) ? x.qui : l[0], zone: z.includes(x.zone) ? x.zone : z[z.length - 1], duree: R.expeditions.durees.includes(x.duree) ? x.duree : R.expeditions.durees[0] }; };
  UI.feuille('cite-expedition', { titre: 'Expédition',
    rendre(s) {
      const x = voyageChoisi(s), l = J.expeditions.libres(s); if (!l.length) return UI.vide('expedition', UI.texte('raisons.occupe')); const r = J.expeditions.ratio(s, x.qui, x.zone);
      return `<div class="ci-exp"><div class="ci-qui-va">${l.map((id) => `<button class="ci-tete" data-k="t${id}" data-act="regler" data-champ="qui" data-v="${id}" aria-pressed="${id === x.qui}">${visage(id, id === x.qui ? 'fier' : 'neutre', 48)}<b>${UI.nomGens(id)}</b></button>`).join('')}</div>
        <div class="ci-lieux">${lieux(s).map((z) => `<button class="ci-lieu" data-k="z${z}" data-act="regler" data-champ="zone" data-v="${z}" aria-pressed="${z === x.zone}" aria-label="${lieu(z)}">${UI.ico('zone-' + J.zone(z).id, 32)}</button>`).join('')}</div>
        <p class="ci-exp__l"><b>${lieu(x.zone)}</b><small class="${r >= 1 ? 't-vert' : r < 0.7 ? 't-rouge' : 't-or'}">${r >= 1.3 ? 'Trop bien armé pour l’endroit' : r >= 1 ? 'Bien armé' : r >= 0.7 ? 'Arme un peu juste' : 'Mal armé : maigre butin'}</small></p>
        <div class="k-puces">${R.expeditions.durees.map((d) => `<button class="k-puce" data-k="d${d}" data-act="regler" data-champ="duree" data-v="${d}" aria-pressed="${d === x.duree}">${UI.duree(d)}</button>`).join('')}</div>
        <ul class="ci-butin">${gains(butin(s, x.qui, x.zone, x.duree), x.zone, true)}</ul></div>`;
    },
    pied(s) { const x = voyageChoisi(s); if (!x.qui) return ''; const plein = s.expeditions.length >= J.expeditions.places(s); return (plein ? `<p class="ci-raison">${UI.texte('raisons.places')}</p>` : '') + UI.btn(`Envoyer ${UI.nomGens(x.qui)}`, { act: 'partir', d: { muet: 1 }, off: plein, cls: 'k-btn--chaud k-btn--large' }); },
    actions: { regler(d) { etat().exp[d.champ] = d.champ === 'qui' ? d.v : +d.v; } } });

  // ================================================================== l'écran
  const montre = (sel, choc) => { const el = UI.app.querySelector('.k-panneau ' + sel); if (!el) return null; el.scrollIntoView({ block: 'center' }); if (choc && !UI.calme()) KIT.choc(el); return el; };
  const ouvrirClient = (id) => { if (UI.s.clients[id]) UI.ouvrir('cite-client', { id }); };
  // les actions valent aussi dans les feuilles, même ouvertes depuis un autre écran
  const ACTIONS = {
    client: (d) => ouvrirClient(d.id),
    voir(d) { const o = UI.s.clients[d.id][d.slot]; if (o) UI.ouvrir('fiche', { objet: o }); },
    commande(d) { UI.aller('cite', 'comptoir'); montre(`[data-c="${d.c}"]`, true); },
    choisir(d) { UI.ouvrir('cite-choix', { c: +d.c }); },
    livrer(d, el) {
      const s = UI.s, id = +d.c, c = s.commandes.find((x) => x.id === id), place = s.commandes.indexOf(c), o = c && choisie(s, c), r = o ? J.commandes.livrer(s, id, o.id) : { ok: false, raison: c ? 'objet' : 'commande' }; if (!UI.tente(r, el)) return;
      etat().livrees.push({ c, or: r.or, renom: r.renom, cran: r.cran, place, fin: heure() + 3200 }); UI.moment(() => new Promise((ok) => setTimeout(ok, 1900))); // le merci d'abord, les dialogues ensuite
    UI.aller('cite', 'comptoir'); const carte = montre(`[data-k="c${id}"]`); if (carte) KIT.etincelles(carte.querySelector('.k-tampon') || carte, { n: 18 }); UI.vibre(20);
    },
    forger(d) { const c = UI.s.commandes.find((x) => x.id === +d.c); if (c) UI.aller('forge', 'enclume', { plan: { slot: c.slot, famille: c.famille, t: c.t }, commande: c.id }); },
    chercher(d) { const s = UI.s, i = +d.i; if (d.type === 'minerai' && J.acces(s).mine) UI.aller('mine', null, { t: i }); else if (d.type === 'minerai') UI.aller('forge', 'enclume'); else UI.aller('aventure', null, { zone: i }); },
    refuser(d, el) { if (UI.tente(J.commandes.refuser(UI.s, +d.c), el)) delete etat().choix[d.c]; },
    enroler(d, el) { const s = UI.s, av = s.equipe.includes(d.id); if (!UI.tente(J.equipe.basculer(s, d.id), el)) return; cache = {}; UI.aller('cite', 'compagnie'); if (!av) { const p = montre(`[data-k="p-${d.id}"]`); if (p) KIT.etincelles(p, { n: 12 }); } },
    preparer(d) { const s = UI.s; if (d.id) etat().exp.qui = d.id; const x = voyageChoisi(s), z = lieux(s); if (x.qui && etat().exp.zone == null) { let k = z.length - 1; while (k > 0 && J.expeditions.ratio(s, x.qui, z[k]) < 0.9) k--; etat().exp.zone = z[k]; } UI.fermerTout(); UI.ouvrir('cite-expedition'); },
    partir(d, el) { const s = UI.s, x = voyageChoisi(s); if (!UI.tente(J.expeditions.partir(s, x.qui, x.zone, x.duree), el)) return; cache = {}; UI.fermerTout(); UI.aller('cite', 'compagnie'); montre(`[data-k="v${x.qui}"]`, true); },
    accueillir(d, el) { const r = J.expeditions.recolter(UI.s, d.id); if (!UI.tente(r, el)) return; cache = {}; etat().butins.push({ qui: d.id, zone: r.zone, gains: r.gains, fin: heure() + 7000 }); UI.moment(() => new Promise((ok) => setTimeout(ok, 2200))); if (el) KIT.etincelles(el.closest('article') || el, { n: 26 }); UI.vibre(30); },
    defier(d, el) { const f = UI.defierRival; if (f) return f(d.id, el); UI.tente(J.duels.defier(UI.s), el); },
    batir(d, el) { const s = UI.s, r = J.batir.faire(s, d.k); if (!r.ok) { if (el) UI.tente(r, el); return; } etat().bat = d.k; const c = UI.app.querySelector(`[data-k="b-${d.k}"] .ci-bat__ico`); if (c) { KIT.choc(c); KIT.etincelles(c, { n: 10 }); } UI.vibre(12); },
  };
  for (const f of ['cite-client', 'cite-choix', 'cite-expedition']) UI.feuilles[f].actions = Object.assign({}, ACTIONS, UI.feuilles[f].actions);

  UI.ecran('cite', {
    musique: 'cite',
    sections(s) { const a = J.acces(s), p = garde('past', 400, () => J.pastilles(s)); return [['comptoir', 'Comptoir', p.comptoir], ['compagnie', 'Compagnie', p.compagnie], ['classement', 'Classement', p.classement], ['chantiers', 'Chantiers']].filter(([id]) => a[id] || (id === 'compagnie' && a.expeditions)); },
    scene(s, section) { const c = UI.partage.cite, b = section === 'chantiers' ? etat().bat : null; if (!c || c.section !== section || c.batiment !== b) UI.partage.cite = { section, batiment: b }; return { nom: 'cite', params: {} }; },
    rendre(s, section) { return section === 'compagnie' ? compagnie(s, J.acces(s)) : section === 'classement' ? classement(s) : section === 'chantiers' ? chantiers(s) : comptoir(s); },
    quai: (s, section) => (section === 'classement' ? defi(s) : ''),
    sur(s, section) {
      if (section === 'comptoir' && s.vogue > 0) return `<p class="ci-ruban" data-k="vogue">${UI.ico('hausse', 16)}En vogue : <b>+${UI.pct(R.commandes.vogueMult - 1)}</b> sur les ventes · ${UI.duree(s.vogue)}</p>`;
      if (section === 'chantiers') return `<p class="ci-ruban" data-k="renom">${UI.ico('renom', 16)}Renom <b>${UI.n(s.renom)}</b></p>`; return '';
    },
    actions: ACTIONS,
    toucher(id) {
      const s = UI.s, [quoi, qui] = String(id || '').split(':'); if (!id) return;
      if (quoi === 'client') { const c = s.commandes.find((x) => x.client === qui); if (c && UI.section() !== 'comptoir') { UI.aller('cite', 'comptoir'); montre(`[data-c="${c.id}"]`, true); } else ouvrirClient(qui); }
      else if (quoi === 'ami') ouvrirClient(qui);
      else if (quoi === 'rival' && J.acces(s).classement) UI.aller('cite', 'classement');
      else if (quoi === 'batiment' && J.acces(s).chantiers) { etat().bat = qui; UI.aller('cite', 'chantiers'); montre(`[data-b="${qui}"]`, true); }
    },
    entrer(s, o) { const g = o.guide; if (g && g.k) etat().bat = g.k; if (g && (g.k || g.client || g.qui)) setTimeout(() => { if (UI.etat.lieu !== 'cite') return; const c = g.id === 'livrer' && s.commandes.find((x) => candidats(s, x).length); montre(g.k ? `[data-b="${g.k}"]` : c ? `[data-c="${c.id}"]` : `[data-k="v${g.client || g.qui}"]`, true); }, 60); },
    sortir() { const e = etat(); e.livrees = []; e.butins = []; },
  });
})(typeof window !== 'undefined' ? window : globalThis);
