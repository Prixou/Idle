/* Interface, combat : les boss et les duels en plein écran. Le moteur joue le combat, la scène le dessine,
   ici on juge le doigt (parer, frapper les fêlures), on tient les jauges et on raconte la fin.
   Deux rythmes : rendre/sur pour ce qui change rarement, image() pour les jauges (éléments data-fige). */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, R = J.R, KIT = root.KIT, doc = root.document, NB = '\u00a0', PLAQUES = 8;
  let M = {}, numero = 0; // ce que l'écran sait du combat en cours : série de parades, conseil affiché, fin…

  /* Ce que disent les rivaux : en entrant, s'ils gagnent, s'ils perdent. */
  const MOTS = {
    navet: ['On y va doucement, d’accord ?', 'J’ai gagné ? Quelqu’un a vu ?', 'Je préviens ma mère.'],
    pioche: ['C’est un marteau. Oui, je sais.', 'Pioche, un. Toi, zéro.', 'Bien creusé.'],
    ombre: ['Tu ne me vois pas.', 'Tu ne m’as pas vu venir.', 'Personne n’a vu ça. Personne.'],
    grosbill: ['Je tape. Toi, tu tombes.', 'J’ai tapé. Tu es tombé.', 'J’ai tapé. C’est moi qui suis tombé.'],
    selene: ['Regarde ma lance, pas mes yeux.', 'Tu as regardé mes yeux.', 'Tu as regardé la lance. Zut.'],
    tankpapy: ['Doucement, j’ai le dos fragile.', 'De mon temps, on tenait debout.', 'Aide-moi donc à me relever.'],
    mimosa: ['Attention aux tulipes.', 'Tu es tombé sur une tulipe.', 'Au moins, les tulipes vont bien.'],
    braskor: ['Ton maître frappait mieux.', 'Range ton marteau, petit.', 'D’accord. Lui aussi serait tombé.'],
    corbeau: ['Une petite prière avant ?', 'La prière était pour toi.', 'La prière était donc pour moi.'],
    kaiser: ['Pousse-toi, l’artisan.', 'Je te l’avais dit : pousse-toi.', 'Elle vaut combien, ta lame ?'],
    lune: ['La première place ? Je n’y pense jamais.', 'Reviens mardi.', 'Je vais y penser, maintenant.'],
    azrel: ['…', '…', '…'], // ses trois mots de l'année sont pour sa scène
  };
  const LIGUE = [['On m’a dit de viser ton marteau.', 'On m’avait dit que tu étais fort.', 'On m’avait dit de venir à deux.'], ['Un artisan. On m’envoie un artisan.', 'C’est bien ce que je disais.', 'On ne le dira à personne, d’accord ?'], ['Je salue toujours avant. C’est l’usage.', 'Je salue aussi après.', 'À toi de saluer, maintenant.'], ['J’ai lu ton dossier. Il est court.', 'J’y ajoute une ligne.', 'Il manquait une page, à ton dossier.'], ['Tu as une dernière volonté ?', 'Accordé.', 'Garde ton marteau. J’en ai assez vu.']];
  /* une légende (J.quetes) : ce qu'elle dit avant, si elle gagne, si elle perd */
  const legende = (r, i) => { const d = J.quetes.def(r.id), F = D.quetes.fins; if (!i) return d.dit[2]; if (d.fin) return d.fin[i - 1]; const l = F[i - 1]; return l[[...r.id].reduce((n, c) => n + c.charCodeAt(0), i) % l.length]; };
  const tetes = (r, hum) => (r.legende ? `<span class="co-legende">${UI.recrue(r.id, 72)}</span>` : UI.visage(r.id, hum, 64)), regle = (r) => (r && r.legende && D.quetes.regles[J.quetes.def(r.id).regle]) || null;
  const mot = (r, i) => UI.txt(r.legende ? legende(r, i) : (MOTS[r.id] || LIGUE[(+String(r.id).slice(5) || 0) % LIGUE.length])[i]);

  // ================================================================== petits dessins propres au combat : anneaux et bouton rond
  const OR = ['#fff6c8', '#ffcd55', '#d9701c', '#3a140e'], RG = ['#ff9a80', '#e23c34', '#8f141c', '#2a0610'], BL = ['#f0fbff', '#8cd0ff', '#3a78c0', '#0c1a34'], VI = ['#b9a2d8', '#6c5296', '#34244e', '#120a1e'], GR = ['#6a6474', '#403a4a', '#262230', '#0c0a12'];
  function pix(n, f) { const c = doc.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = f(i + 0.5 - n / 2, j + 0.5 - n / 2); if (k) { x.fillStyle = k; x.fillRect(i, j, 1, 1); } } return KIT.css(c); }
  const lum = (x, y, C) => (x + y < -3 ? C[0] : x + y > 5 ? C[2] : C[1]);
  const anneau = (a, b, C, trou, coeur) => (x, y) => { const d = Math.hypot(x, y); if (trou && trou(x, y)) return null; if (d > a && d < b) return lum(x, y, C); if (d >= b && d < b + 1.2) return C[3]; if (d <= a && d > a - 1.2) return C[3]; return coeur ? coeur(x, y, d) : null; };
  const croix = (C, l) => (x, y) => (Math.abs(Math.abs(x) - Math.abs(y)) < 1.1 && Math.abs(x) < l ? lum(x, y, C) : null);
  const dessins = {
    normal: anneau(4.6, 7, OR), lourd: (x, y) => { const a = Math.abs(x), b = Math.abs(y); return a > 4.4 && b > 4.4 && a + b < 14.2 ? (a + b > 12.8 ? OR[3] : lum(x, y, OR)) : anneau(3, 6.4, OR)(x, y); }, sombre: anneau(4.6, 7, VI, (x, y) => x > 1 && y < 1), feinte: anneau(4.6, 7, RG, (x, y) => (((Math.atan2(y, x) + 7) * 1.6) % 1.68) < 0.42, croix(RG, 3)),
    parfait: (x, y) => { const d = Math.abs(x) + Math.abs(y), e = Math.min(Math.abs(x), Math.abs(y)); return d < 7.5 && e < 3.2 && (d < 5.2 || e < 1.6) ? (d < 3 ? '#ffffff' : lum(x, y, OR)) : Math.hypot(x, y) < 7.4 ? '#8c3a14' : null; },
    bien: (x, y) => (Math.hypot(x, y) < 4.6 ? lum(x, y, BL) : Math.hypot(x, y) < 6 ? BL[3] : null), rate: anneau(4.6, 7, GR, null, croix(RG, 4)), evite: anneau(4.6, 7, GR, (x, y) => (((Math.atan2(y, x) + 7) * 1.6) % 1.68) < 0.42, (x, y, d) => (d < 2.2 ? '#7cd65a' : null)),
    felure: (x, y) => { const c = (Math.abs(((y + 8.5) % 6) - 3) - 1.5) * 1.7 - y * 0.25, e = Math.abs(y) > 5 ? 0.9 : 1.7; return Math.abs(y) < 7.4 && Math.abs(x - c) < e ? (Math.abs(x - c) < 0.7 ? OR[0] : OR[1]) : Math.abs(y) < 8 && Math.abs(x - c) < e + 1.4 ? OR[2] : Math.abs(x - c) < e + 2.6 ? OR[3] : null; },
    rond: (x, y) => { const d = Math.hypot(x, y); if (d > 23.6 || d < 18.4) return null; if (d > 22.6 || d < 19.3) return '#1a0a08'; const a = Math.atan2(y, x); if (Math.abs(((a + 9.42) % 1.5708) - 0.7854) < 0.05) return '#5a2c12'; return x + y < -14 ? '#fff0b0' : x + y < 6 ? '#e8a83c' : x + y < 20 ? '#b06a24' : '#6e3a18'; },
    vide: anneau(5, 6.2, GR), chaud: (x, y) => { const g = (((x + 24.5) & 1) * 2 + ((y + 24.5) & 1) * 3) % 4, v = Math.hypot(x + 3, y + 5) / 4.2 + g * 0.28; return Math.hypot(x, y) > 19.6 ? null : ['#fff8d0', '#ffe487', '#ffcd55', '#ffa030', '#f56a1c', '#d23c1a', '#a8201c'][Math.min(6, Math.floor(v))]; },
    disque: (x, y) => (Math.hypot(x, y) < 19.6 ? '#000' : null),
  };
  let peint = false; const peindre = () => { if (peint) return; peint = true; for (const k in dessins) doc.documentElement.style.setProperty('--co-' + k, pix(['rond', 'disque', 'chaud'].includes(k) ? 48 : 16, dessins[k])); };

  // ================================================================== entrer
  const lancer = (r, el) => { if (UI.tente(r, el)) return UI.entrer('combat', {}); const m = UI.etat.mode; if (m && m.nom === 'combat' && !J.combat.serieux(UI.s)) UI.sortir(); return false; };
  /* le temps s'est arrêté pendant qu'on lisait le résultat : la forge et la mine le rattrapent (une minute au plus) */
  function rattrape(s) { if (!M.fin) return; const t = M.fin.fige || 0; M.fin = null; J.combat.direct = false; for (let x = Math.min(60, t) + 2.8; x > 0; x -= 0.25) J.avancer(s, 0.25); }
  UI.defier = (zone, el) => { rattrape(UI.s); return lancer(J.combat.defier(UI.s, zone), el); };
  UI.defierLegende = (id, el) => { rattrape(UI.s); return lancer(J.quetes.defier(UI.s, id), el); };
  UI.defierRival = (id, el) => { rattrape(UI.s); return lancer(J.duels.defier(UI.s), el); };
  UI.reprendreCombat = () => (UI.s && J.combat.serieux(UI.s) && !(UI.etat.mode && UI.etat.mode.nom === 'combat') ? UI.entrer('combat', {}) : false);
  UI.ecouter((e) => { if (e.type === 'boss:debut' || e.type === 'duel:debut') UI.reprendreCombat(); });

  // ================================================================== ce qu'on lit de la partie
  const infos = (c) => { // le nom, le titre et la phrase de l'adversaire
    if (M.qui && M.qui.id === c.boss.id) return M.qui; const r = c.rival, b = r ? null : D.boss[c.boss.id];
    return (M.qui = { id: c.boss.id, nom: UI.txt(r ? r.nom : b.nom), titre: r && r.legende ? UI.txt(D.recrue[r.id].titre) : r ? `Rang${NB}${J.duels.liste(UI.s).findIndex((x) => x.id === r.id) < 0 ? '' : J.duels.rang(UI.s) - 1}` : UI.txt(b.titre), dit: r ? `«${NB}${mot(r, 0)}${NB}»` : UI.txt(b.signature) });
  };
  const el = (n) => { const m = M.el || (M.el = {}); let x = m[n]; if (!x || !x.isConnected) x = m[n] = UI.app.querySelector(`[data-co="${n}"]`); return x; };
  const met = (n, prop, v) => { const k = n + prop, x = el(n); if (!x || (M.v[k] === v && x === M.vu[k])) return; M.v[k] = v; M.vu[k] = x; if (prop === 'texte') x.textContent = v; else if (prop[0] === '-') x.style.setProperty(prop, v); else x.className = v; };
  const joue = (n, images, ms, pas) => { const x = typeof n === 'string' ? el(n) : n; if (x && x.animate && !UI.calme()) x.animate(images, { duration: ms, easing: `steps(${pas || 4})` }); };
  const eclat = (coul) => { const x = el('eclat'); if (!x) return; x.style.background = coul; if (UI.calme()) return; x.animate([{ opacity: 0.55 }, { opacity: 0 }], { duration: 200, easing: 'steps(4)' }); };
  const vu = (id) => !!UI.reglages.vus['aide-' + id];
  const appris = (id) => { if (!vu(id)) UI.vu('aide-' + id); };

  // ================================================================== posé sur la scène
  const sang = (n, t) => `<span class="k-jauge k-jauge--sang co-vie"><span class="k-jauge__plein"><i class="co-trace" data-co="${n}-trace"></i><i data-co="${n}"></i></span>${t}</span>`;
  function tete(s, c) {
    const q = infos(c), b = c.boss, f = b.faille, st = J.stats(s), bon = f && f === st.famille;
    return `<div class="co-tete ${c.rival ? 'co-tete--duel' : ''}" data-k="tete${numero}">${c.rival ? tetes(c.rival, M.humR || 'fier') : ''}<div class="co-tete__c">
      <div class="co-nom"><h2 class="k-titre">${q.nom}</h2>${f ? `<span class="co-faille ${bon ? 'is-bon' : ''}" data-k="f-${f}"><span>Faille</span>${UI.ico(`${f}-${Math.min(9, c.zone)}`, 24)}<b>${UI.txt(D.familles[f].nom)}</b>${bon ? UI.ico('coche', 16) : ''}</span>` : c.rival ? `<span class="co-faille"><b>${regle(c.rival) ? UI.txt(regle(c.rival).nom) : q.titre}</b></span>` : ''}</div>
      <div data-fige data-k="vie">${sang('boss', '')}<span class="k-jauge__cicatrice co-cic" data-co="cic"></span><b class="co-chiffre" data-co="boss-n"></b></div>
      <div class="co-garde" data-fige data-k="garde"><span class="k-garde" data-co="garde" role="img" aria-label="Garde">${UI.ico('garde', 24)}${'<i></i>'.repeat(PLAQUES)}</span><span class="co-brise" data-co="brise">${UI.ico('garde', 24)}<span class="co-brise__t"><i data-co="brise-t"></i></span></span><span class="co-rage" data-co="rage" hidden>${UI.ico('flamme', 24)}<b data-co="rage-n"></b></span></div></div></div>`;
  }
  function sur(s) {
    const c = s._c; if (M.fin && M.montre) return affiche(s); if (!c || !c.boss) return '';
    if (c.phase !== 'entree') return tete(s, c); if (!M.parti) return '';
    const q = infos(c); return `<div class="co-entree ${c.rival ? 'co-entree--duel' : ''}" data-k="entree${numero}">${c.rival ? tetes(c.rival, 'fier') : ''}<h2 class="${q.nom.length > 15 ? 'is-long' : ''}">${q.nom}</h2><p>${q.titre}</p></div>`;
  }

  // ================================================================== sous la scène
  const NOTE = { 2: 'parfait', 1: 'bien', 0: 'rate', '-1': 'rate', 3: 'evite' };
  const pips = (l, base) => `<span class="co-pips">${l.map((x, i) => { const n = x.note, vif = n === null && !l.slice(0, i).some((y) => y.note === null); return `<i data-k="p${M.nCharge}-${i}" class="${n === null ? 'co-p--' + (base || x.genre) : 'co-p--' + (base && !n ? 'vide' : NOTE[n]) + ' is-jouee'}${vif ? ' is-vif' : ''}"></i>`; }).join('')}</span>`;
  /* le bandeau : ce que fait l'adversaire, battement par battement */
  function bandeau(s, c) {
    const b = c.boss, q = infos(c), ch = b.charge; const g = regle(c.rival); let etat = 'calme', dedans = g && c.bilan.duree > 3 ? `<p class="co-regle"><b>${UI.txt(g.nom)}.</b> ${UI.txt(g.texte)}</p>` : `<p>${q.dit}</p>`; // d'abord ce qu'elle dit, ensuite la règle de son duel
    if (c.phase === 'fini') { etat = 'calme'; dedans = `<h3>${!M.fin ? '' : M.fin.gagne ? 'Victoire' : M.fin.fuite ? 'Tu te retires' : 'Tu tombes'}</h3>`; } else if (b.rupture > 0) { etat = 'rupture'; dedans = `<h3>Frappe${NB}!</h3>${pips(b.lames || [], 'felure')}`; } else if (ch) { etat = ch.temps.some((x) => x.genre === 'feinte') ? 'piege' : 'charge'; dedans = `<h3>${M.tot > performance.now() ? 'Trop tôt' : UI.txt(ch.nom)}</h3>${pips(ch.temps)}`; }
    return `<div class="k-plaque co-acte" data-etat="${etat}" data-k="acte" data-co="acte"><span class="co-eclat" data-fige data-k="eclat"><i data-co="eclat"></i></span>${dedans}${M.serie >= 2 ? `<b class="co-serie" data-k="serie${M.serie}" aria-label="${M.serie} parades d’affilée">×${M.serie}</b>` : ''}</div>`;
  }
  function conseil(s, c) { // une aide à la fois, la plus urgente ; elle s'efface dès que le geste est fait
    if (c.boss.rupture > 0 && !vu('rupture')) return 'rupture'; if (M.feinte && !vu('feinte')) return 'feinte';
    if (J.stats(s).qArme >= 2 && c.h.ferveur >= R.ferveur.max && !vu('technique') && !s.options.techniqueAuto) return 'technique'; if (c.rival && !vu('duel')) return 'duel'; return vu('boss') ? null : 'boss';
  }
  function rendre(s) {
    const c = s._c; if (M.fin && M.montre) return resultat(s); if (!c || !c.boss) return '';
    const st = J.stats(s), f = D.familles[st.famille], tech = st.qArme >= 2, aide = c.phase === 'fini' ? null : conseil(s, c), v = c.h.pv / c.h.max, hum = M.mal > performance.now() ? 'colere' : v < 0.35 ? 'inquiet' : 'fier', plein = c.h.ferveur >= R.ferveur.max;
    return `<div class="co-bas" data-k="bas" data-co="bas">${bandeau(s, c)}
      <div class="co-ilan"><section class="k-plaque co-heros ${v < 0.3 ? 'is-mal' : ''}">${UI.visage('ilan', hum, 64)}<div class="co-heros__c"><div class="co-heros__l"><b>Ilan</b><span class="k-nombre" data-fige><b data-co="moi-n"></b></span></div>
        <div data-fige><span class="k-jauge k-jauge--pv"><span class="k-jauge__plein"><i class="co-trace" data-co="moi-trace"></i><i data-co="moi"></i></span></span></div>
        ${tech ? `<div class="co-ferveur">${UI.ico('ferveur', 16)}<span data-fige><span class="k-jauge k-jauge--s"><span class="k-jauge__plein"><i data-co="ferveur"></i></span></span></span></div>` : ''}</div>${tech ? '' : `<span class="co-arme">${st.eq && st.eq.arme ? UI.icoObjet(st.eq.arme, 64) : ''}</span>`}</section>
      ${tech ? `<button class="co-tech ${plein ? 'is-pret' : ''} ${plein && c.boss.rupture > 0 ? 'is-urgent' : ''}" data-act="technique" data-muet aria-disabled="${!plein || c.phase !== 'combat'}" aria-label="${UI.txt(f.technique.nom)}${plein ? ', prête' : ''}"><span class="co-tech__f" data-fige><i data-co="chaleur"></i></span><span class="co-tech__i">${UI.icoObjet(st.eq.arme, 48)}</span><span class="co-tech__n">${UI.txt(f.technique.nom)}</span></button>` : ''}</div>
      <div class="co-pied">${aide ? `<div class="k-papier co-aide" data-k="aide-${aide}" role="status"><p>${UI.texte('aide.' + aide)}</p></div>` : c.amis.length ? `<div class="co-amis">${c.amis.map((a) => { const cl = J.guilde.personne(s, a.id); return `<div class="k-plaque co-ami" data-k="${a.id}" data-co="ami-${a.id}">${J.ombres.espece(a.id) ? root.Recrues.ombre(J.ombres.espece(a.id), 48) : D.clients[a.id] || !UI.recrue ? UI.visage(a.id, 'neutre', 48) : UI.recrue(a.id, 48, { s })}<div><b>${UI.txt(cl.court || cl.nom)}</b><span class="co-role">${UI.ico('role-' + cl.role, 16)}<span data-fige><span class="k-jauge k-jauge--s"><span class="k-jauge__plein"><i data-co="role-${a.id}"></i></span></span></span></span></div></div>`; }).join('')}</div>` : `<div class="co-suite" role="img" aria-label="Dernières parades"><span>Parades</span>${Array.from({ length: 5 }, (_, i) => { const n = i + Math.max(0, M.suite.length - 5), x = M.suite[n]; return `<i data-k="s${n}" class="${x == null ? 'co-p--vide' : 'co-p--' + NOTE[x]}"></i>`; }).join('')}</div>`}
        ${c.phase === 'fini' ? '' : `<button class="k-btn k-btn--petit ${M.sur ? 'k-btn--danger' : ''} co-fuir" data-act="fuir" data-k="fuir">${M.sur ? '<span>Fuir ?</span>' : '<span>Se retirer</span>'}</button>`}</div></div>`;
  }

  // ================================================================== à chaque image : les jauges
  function image(dt, t, s) {
    const c = s._c, F = M.fin;
    if (F) { F.t += dt; if (c && c.phase === 'fini' && c.t < 0.45) F.fige = (F.fige || 0) + dt; if (!M.montre && F.t > (UI.calme() ? 0.7 : F.gagne ? 1.5 : 1)) montrer(s); if (M.montre) return; }
    if (!c || !c.boss) return; const b = c.boss, e = c.e[0], h = c.h, v3 = (x) => Math.max(0, Math.min(1, x)).toFixed(3);
    if (M.phase !== c.phase) { M.phase = c.phase; UI.rendre(); } if (M.sur && t > M.sur) { M.sur = 0; UI.rendre(); } if (M.tot && t > M.tot) { M.tot = 0; UI.rendre(); } if (M.mal && t > M.mal) { M.mal = 0; UI.rendre(); }
    const pb = Math.max(0, e.pv / e.max), ph = h.pv / h.max, glisse = (a, b2) => (a == null || a < b2 ? b2 : a + (b2 - a) * Math.min(1, dt * 2.6)); M.tb = glisse(M.tb, pb); M.th = glisse(M.th, ph); // la vie perdue s'efface en retard
    met('boss', '--v', v3(pb)); met('boss-trace', '--v', v3(M.tb)); met('boss-n', 'texte', `${UI.n(Math.min(Math.round(e.max), Math.max(0, Math.ceil(e.pv))))} / ${UI.n(e.max)}`); met('cic', '--c', v3(1 - b.depart / e.max));
    met('moi', '--v', v3(ph)); met('moi-trace', '--v', v3(M.th)); met('moi-n', 'texte', UI.n(Math.max(0, Math.ceil(h.pv))));
    const n = b.rupture > 0 ? 0 : Math.ceil((b.garde / b.gardeMax) * PLAQUES - 1e-6), g = el('garde');
    if (g && (M.plaques !== n || M.gEl !== g)) { const l = g.querySelectorAll('i:not(.ico)'); for (let i = 0; i < l.length; i++) { const brisee = i >= n; if (brisee !== l[i].classList.contains('is-brisee')) { l[i].classList.toggle('is-brisee', brisee); if (M.gEl === g) joue(l[i], brisee ? [{ transform: 'translateY(-10px) scale(1.4)' }, { transform: 'none' }] : [{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 240, 4); } } M.plaques = n; M.gEl = g; }
    met('garde', 'classe', 'k-garde' + (b.rupture > 0 ? ' is-ouverte' : n <= 2 ? ' is-faible' : '')); met('brise', 'classe', 'co-brise' + (b.rupture > 0 ? ' is-la' : '')); if (b.rupture > 0) met('brise-t', '--v', v3(b.rupture / R.boss.rupture));
    const reste = (b.colere || R.boss.rage[0]) - c.bilan.duree, ra = el('rage'); if (ra) { const vois = reste < 15 && b.rupture <= 0; if (ra.hidden === vois) ra.hidden = !vois; if (vois) { met('rage-n', 'texte', b.rage > 0 ? `Rage +${Math.round(b.rage * 100)}${NB}%` : `Rage ${Math.ceil(reste)}${NB}s`); met('rage', 'classe', 'co-rage' + (b.rage > 0 ? ' is-la' : '')); } }
    const fe = h.ferveur / R.ferveur.max; met('ferveur', '--v', v3(fe)); met('chaleur', '--v', (Math.round(fe * 40) / 40).toFixed(3)); if (fe >= 1 !== M.plein) { M.plein = fe >= 1; if (M.plein && J.stats(s).qArme >= 2) UI.son('etoile', { vol: 0.5 }); UI.rendre(); }
    for (const a of c.amis) met('role-' + a.id, '--v', v3(1 - a.role / J.guilde.personne(s, a.id).cadence));
    const mal = ph < 0.3; if (mal !== M.bas) { M.bas = mal; UI.rendre(); }
  }

  // ================================================================== le doigt : n'importe où, sauf sur un bouton
  function pointe(ev, s) {
    const c = s._c; if (M.fin) { if (!M.montre && M.fin.t > 0.5) M.fin.t = 9; return; } if (!c || !c.boss || c.phase !== 'combat') return;
    if (c.boss.charge || c.boss.rupture > 0) { const r = J.combat.parer(s, UI.decalage(ev)); if (!r.ok && r.raison === 'trop tot' && c.boss.charge) { M.tot = performance.now() + 500; joue('acte', [{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 160, 3); } return; }
    if (ev.clientX && UI.vue) UI.vue.toucher(ev.clientX, ev.clientY); if (J.combat.etincelle(s, 0).ok) joue('acte', [{ transform: 'translateY(2px)' }, { transform: 'none' }], 90, 2);
  }
  function evenement(e, s) {
    switch (e.type) {
      case 'charge': M.nCharge++; if (M.feinte) { M.feinte = false; appris('feinte'); } if (e.temps.some((x) => x.genre === 'feinte')) M.feinte = true; UI.son('soufflet', { vol: 0.5, pitch: 0.7 }); break;
      case 'parade': if (!e.auto || e.note < 1) M.suite.push(e.note);
        if (e.note > 0 && !e.auto) {
          M.serie++; M.mieux = Math.max(M.mieux, M.serie); appris('boss'); if (UI.reglages.vus['aide-boss']) { const c = s._c; if (c && c.rival) appris('duel'); } eclat(e.note === 2 ? '#fff0a0' : '#a8dcff');
          joue('acte', [{ transform: 'translateY(4px)' }, { transform: 'none' }], 120, 3); if (e.note === 2) { const a = el('acte'); if (a) KIT.etincelles(a, { n: 12 }); } if (M.serie % 5 === 0 || M.serie === 3) UI.son('etoile', { delay: 0.1, pitch: 1 + Math.min(10, M.serie) * 0.03, vol: 0.6 });
        } else if (!e.auto || e.note <= 0) { M.serie = 0; if (e.note < 0) eclat('#e23c34'); } break;
      case 'faille': if (e.note > 0) eclat(e.note === 2 ? '#fff0a0' : '#ffb060'); break;
      case 'rupture': M.nCharge++; if (!M.fin) eclat('#ffffff'); break;
      case 'rupture:fin': appris('rupture'); break;
      case 'technique': appris('technique'); joue('bas', [{ transform: 'translateY(6px)' }, { transform: 'none' }], 200, 4); break;
      case 'role': joue('ami-' + e.qui, [{ transform: 'translateY(-6px)' }, { transform: 'none' }], 240, 4); break;
      case 'blesse': if (e.genre === 'charge') { M.mal = performance.now() + 700; joue('bas', [{ transform: 'translate(-6px,2px)' }, { transform: 'translate(6px,-2px)' }, { transform: 'translate(-4px,0)' }, { transform: 'none' }], 240, 6); } break;
      case 'legende:releve': eclat('#fff0a0'); UI.son('rugissement', { vol: 0.7 }); UI.vibre(60); break;
      case 'legende:soif': UI.son('soin', { vol: 0.5 }); break;
      case 'rang': M.rang = e; break;
      case 'boss:fin': case 'duel:fin': M.fin = Object.assign({ t: 0, boss: s._c && s._c.boss ? s._c.boss.id : e.id, e: s._c && s._c.e[0].max }, e); M.montre = false; M.sur = 0; UI.musique(); break;
      default:
    }
  }

  // ================================================================== la fin
  function montrer(s) { // tout ce qui est lourd se calcule une fois, ici
    const F = M.fin; M.montre = true; F.qui = M.qui || { nom: '', titre: '' };
    if (!F.gagne) { try { F.conseils = J.conseils(s, F.rival ? s.chasse.zoneMax : F.zone, 1); } catch (x) { F.conseils = { base: 0, liste: [] }; } const b = F.bilan, r = Math.round(F.reste * 100), boss = F.qui.nom; F.pourquoi = F.rival && !F.rival.legende ? UI.texte('defaites.duel') : F.reste <= 0.15 ? UI.rempli(UI.texte('defaites.presque'), { boss, reste: Math.max(1, r) }) : b.encaisses >= 2 && b.encaisses >= b.parfaits + b.bons ? UI.rempli(UI.texte('defaites.parades'), { n: b.encaisses }) : UI.rempli(UI.texte('defaites.puissance'), { boss }); F.neufCic = !vu('cicatrice'); }
    if (F.gagne && !UI.calme()) root.setTimeout(() => { UI.vibre(30); UI.son('brise', { vol: 0.6 }); }, 520); UI.rendre();
  }
  const compte = (ico, v, nom, cls = '') => `<li class="${cls}">${UI.ico(ico, 24)}<b>${v}</b><small>${nom}</small></li>`;
  /* l'avis de recherche : son portrait, son nom (barré ou non), et comment ça s'est passé */
  function affiche() {
    const F = M.fin, b = F.bilan, r = F.rival, q = F.qui, net = F.gagne && !b.encaisses && b.parfaits + b.bons > 0;
    return `<div class="co-voile" data-k="voile"></div><article class="k-papier co-avis ${F.gagne ? 'is-gagne' : 'is-perdu'}" data-k="avis${numero}">
      <header>${r ? tetes(r, F.gagne ? 'triste' : 'sourire') : `<span class="co-avis__i">${UI.ico('boss-' + F.boss, 64)}</span>`}<div><h2>${q.nom}</h2><p>${r ? `«${NB}${mot(r, F.gagne ? 2 : 1)}${NB}»` : q.titre}</p></div>${F.gagne ? `<b class="k-tampon co-tampon">Vaincu${!r && D.boss[F.boss] && D.boss[F.boss].g === 'f' || r && r.g === 'f' ? 'e' : ''}</b>` : ''}</header>
      ${F.gagne ? '' : `<div class="co-reste"><span class="k-jauge k-jauge--sang"><span class="k-jauge__plein"><i style="--v:${F.reste.toFixed(3)}"></i></span>${F.cicatrice ? `<span class="k-jauge__cicatrice co-cic" style="--c:${F.cicatrice.toFixed(3)}"></span>` : ''}<b>${F.fuite ? 'Tu t’es retiré' : 'Il restait'} ${F.fuite ? '' : UI.pct(Math.max(0.01, F.reste))}</b></span>${F.cicatrice >= 0.005 ? `<p>${F.neufCic ? UI.texte('aide.cicatrice') : `Cicatrice${NB}: ${UI.pct(F.cicatrice)} de sa vie ne reviendra pas.`}</p>` : ''}</div>`}
      <ul class="co-bilan">${compte('parade', b.parfaits + b.bons, b.parfaits ? `dont ${b.parfaits} parfaite${b.parfaits > 1 ? 's' : ''}` : b.bons > 1 ? 'parades' : 'parade')}${net ? compte('coche', '0', 'charge encaissée') : compte('croix', b.encaisses, b.encaisses > 1 ? 'encaissées' : 'encaissée')}${compte('atk', UI.n(b.inflige), 'dégâts')}${compte('vitesse', UI.duree(b.duree), 'durée')}</ul></article>`;
  }
  const gain = (ico, n, nom, i) => `<li data-k="g${i}" style="--i:${i}"><span class="k-case">${UI.ico(ico, 48)}</span><b>+${UI.n(n)}</b><small>${UI.txt(nom)}</small></li>`;
  const nomBut = (k, z, n) => { const x = J.zone(z)[k]; return n > 1 ? x.pluriel : x.nom; };
  const phraseConseil = (s, k) => { if (k.type === 'forger') { const n = J.nomPlan(k.plan.slot, k.plan.famille, k.plan.t); return [UI.icoPlan(k.plan, 48), `Forger ${UI.un(n.g, n.p)} ${UI.txt(n.complet.charAt(0).toLowerCase() + n.complet.slice(1))}`, 'forger']; } const o = s.objets.find((x) => x.id === k.objet); return o ? [UI.icoObjet(o, 48), `Renforcer jusqu’à +${k.plus}`, 'renforcer'] : null; };
  /* les gemmes qu'il laisse, sur une ligne ; et ce que sa défaite apprend à forger */
  const pierres = (l) => { const n = new Map(); for (const x of l || []) { const k = x.id + '-' + ((x.r || 1) - 1); n.set(k, (n.get(k) || 0) + (x.n || 1)); } return n.size ? `<p class="co-appris">${[...n].slice(0, 3).map(([k, v]) => `<span class="co-pierre">${UI.ico('gemme-' + k, 32)}<b>${UI.txt(D.gemmes[k.replace(/-\d$/, '')].nom)}${v > 1 ? NB + '×' + v : ''}</b></span>`).join('')}</p>` : ''; };
  const appris2 = (g) => { const p = (g && g.pieces) || [], e = g && g.ensemble; return `${e ? `<p class="co-appris">${UI.ico('ensemble-' + e, 32)}<span>Ensemble appris${NB}: <b>${UI.txt(D.ensembles[e].nom)}</b></span></p>` : ''}${p.length ? `<p class="co-appris">${p.map((k) => UI.ico(k + '-' + Math.min(9, M.fin.zone + 1), 32)).join('')}<span>Tu sais aussi forger${NB}: <b>${p.map((k) => UI.txt(D.pluriels && D.pluriels[k] ? D.pluriels[k] : D.emplacements[k].nom).toLowerCase()).join(', ')}</b></span></p>` : ''}`; };
  function resultat(s) {
    const F = M.fin, r = F.rival, z = F.zone;
    if (F.gagne) {
      const g = r ? (M.rang && M.rang.gains) || {} : F.gains, zc = Math.min(6, z), leg = r && r.legende, l = leg ? [['obole', (F.gains || {}).oboles, 'Oboles'], ['renom', (F.gains || {}).renom, 'Renom']] : r ? [['or', g.or, 'Or'], ['eclats', g.eclats, 'Éclats'], ['renom', g.renom, 'Renom']] : [['or', g.or, 'Or'], ['noyau-' + zc, g.noyaux, nomBut('noyau', z, g.noyaux)], ['composant-' + zc, g.composants, nomBut('composant', z, g.composants)]];
      const fam = J.stats(s).famille || 'lame', plan = { slot: 'arme', famille: fam, t: z + 1 }, neuf = !r && F.premiere, suite = r && !leg ? J.duels.prochain(s) : null;
      return `<div class="co-fin" data-k="fin"><ul class="co-gains ${neuf || r ? 'co-gains--serre' : ''}">${l.filter((x) => x[1] > 0).map((x, i) => gain(x[0], x[1], x[2], i)).join('')}</ul>
        ${neuf ? `<section class="k-papier co-recette"><span class="co-recette__i"><span class="k-rayons"></span>${UI.icoPlan(plan, 64)}</span><div><small>Nouveau métal</small><h3>${UI.txt(J.metal(z + 1).nom)}</h3><p>${UI.nomPlan(plan)}${z === 0 ? ', et les marteaux' : ''}</p></div>${UI.ico('lingot-' + Math.min(9, z + 1), 48)}</section>` : leg ? `<section class="k-papier co-recette"><span class="co-recette__i"><span class="k-rayons"></span>${root.Recrues.img(r.id, 64, { s })}</span><div><small>Sa quête est finie</small><h3>${UI.nomRecrue(r.id)}</h3><p>${r.g === 'f' ? 'Elle te suit jusqu’à la guilde.' : 'Il te suit jusqu’à la guilde.'}</p></div></section>` : r && M.rang ? `<section class="k-papier co-recette"><div><small>Classement</small><h3>Rang ${M.rang.rang}</h3><p>${suite ? `Devant toi${NB}: ${UI.txt(suite.nom)}` : 'Plus personne devant toi.'}</p></div>${suite ? UI.visage(suite.id, 'colere', 64) : ''}</section>` : ''}
        ${r ? '' : pierres(g.gemmes)}${neuf ? appris2(g) : ''}${!r && s.guilde.ombres.file.some((x) => x.k === F.boss) ? `<p class="co-ombre">${root.Recrues.ombre(F.boss, 48)}<span>Son ombre est restée au sol. Elle t’attend dans l’Aventure.</span></p>` : ''}
        <div class="co-boutons">${neuf ? UI.btn('Continuer', { act: 'suite' }) + UI.btn('Forger', { act: 'forger', cls: 'k-btn--chaud k-btn--forge', sous: 'en ' + UI.txt(J.metal(z + 1).nom.toLowerCase()) }) : leg ? UI.btn('L’accueillir', { act: 'suite', cls: 'k-btn--chaud k-btn--forge' }) : r ? UI.btn('Classement', { act: 'classement' }) + UI.btn('Continuer', { act: 'suite', cls: 'k-btn--chaud k-btn--forge' }) : UI.btn('Revanche', { act: 'encore' }) + UI.btn('Continuer', { act: 'suite', cls: 'k-btn--chaud k-btn--forge' })}</div></div>`;
    }
    const co = F.conseils || { base: 0, liste: [] }, k = co.liste[0], ph = k && phraseConseil(s, k), faible = !r && ph && co.base < 0.5, p = (x) => UI.pct(Math.min(1, x));
    return `<div class="co-fin" data-k="fin"><section class="k-plaque co-pourquoi"><p>${F.fuite && !r ? 'Repli en bon ordre. Le boss n’a pas bougé : il t’attendra.' : F.pourquoi}</p></section>
      <div class="co-choix">${ph ? `<button class="k-btn ${faible ? 'k-btn--chaud' : ''} co-conseil" data-act="${ph[2]}">${ph[0]}<span>${ph[1]}${r || co.base >= 1 || p(co.base) === p(k.pret) ? '' : `<small>Prêt à ${p(co.base)} → ${p(k.pret)}</small>`}</span></button>` : ''}<button class="k-btn ${faible ? '' : 'k-btn--chaud'} co-encore" data-act="encore"><span>Réessayer</span></button></div>
      <button class="k-btn k-btn--nu co-retour" data-act="suite"><span>${r && r.legende ? 'Retour à sa quête' : r ? 'Retour au Classement' : 'Retour à la chasse'}</span></button></div>`;
  }

  /* le décor et l'adversaire sèchent encore : le combat les attend, deux secondes au plus */
  function attend() {
    if (M.parti || M.fin) return false; const c = UI.s && UI.s._c, v = UI.vue && UI.vue.courante; if (c && c.boss && c.phase === 'entree' && v && v.nom === 'aventure' && !v.prete && performance.now() - M.ne < 2000) return true; M.parti = true; UI.rendre(); return false;
  }

  // ================================================================== le mode
  const partir = (lieu, sec, o) => { UI.aller(lieu, sec, o); };
  UI.mode('combat', {
    get combat() { return !M.fin; },
    get arrete() { if (attend()) return true; const c = UI.s && UI.s._c; return !!(M.fin && c && c.phase === 'fini' && c.t < 0.45); },                // le temps s'arrête sur la dernière image, le temps de lire
    musique: () => (M.fin ? null : 'boss'),
    scene: () => ({ nom: 'aventure', params: {} }), hauteur: (H) => H * (H < 620 ? 0.55 : H < 760 ? 0.58 : 0.61),
    sur, rendre, image, pointe, evenement,
    entrer(s) { peindre(); numero++; M = { ne: performance.now(), parti: false, serie: 0, mieux: 0, suite: [], nCharge: 0, v: {}, vu: {}, el: {}, fin: null, montre: false }; const c = s._c; if (!c || !c.boss) root.setTimeout(() => { if (UI.etat.mode && UI.etat.mode.nom === 'combat' && !M.fin && !(UI.s._c && UI.s._c.boss)) UI.sortir(); }, 0); },
    sortir(s) { if (M.fin && !M.fin.gagne && M.fin.cicatrice) appris('cicatrice'); rattrape(s); },
    actions: {
      technique(d, x) { const r = J.combat.technique(UI.s); if (r.ok) { KIT.etincelles(x, { n: 20 }); UI.vibre(30); } else { UI.son('erreur', { vol: 0.5 }); KIT.choc(x); } },
      fuir() { if (!M.sur) { M.sur = performance.now() + 3000; return; } J.combat.abandonner(UI.s); },
      suite() { const r = M.fin && M.fin.rival, g = M.fin && M.fin.gagne; if (r && r.legende) partir('guilde', 'quetes', g ? {} : { quete: r.id }); else if (r && !g) partir('cite', 'classement'); else partir('aventure'); }, classement() { partir('cite', 'classement'); },
      encore(d, x) { const F = M.fin; if (F.rival && F.rival.legende) UI.defierLegende(F.rival.id, x); else if (F.rival) UI.defierRival(F.rival.id, x); else UI.defier(F.zone, x); },
      forger() { const F = M.fin, s = UI.s, k = F.gagne ? null : F.conseils.liste[0], plan = k ? k.plan : { slot: 'arme', famille: J.stats(s).famille || 'lame', t: F.zone + 1 }; partir('forge', 'enclume', { plan }); },
      renforcer() { const id = M.fin.conseils.liste[0].objet; partir('heros', 'equipement'); UI.ouvrir('renforcer', { id }); },
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
