/* Moteur, missions : le tableau, les chances, les voyages, les rapports, les sièges, le Fléau de la semaine, les journaux. Contrat : docs/GUILDE.md, sections 6 à 8 ; nombres et mots : src/data/missions.js.
   Précisions utiles aux autres fichiers :
   · mission : { id, type, z, d, diff, max, roles, jour?, qui? }. Partout où l'on attend une mission, son id suffit ; titre(m) et ligne(m) la racontent. Celle du jour a aussi fin : secondes avant minuit.
   · gains : { or, eclats, ardents, composants: { zone: n }, noyaux: { zone: n }, minerai: { métal: n }, objet (chances de trouver une pièce), porte (secondes gagnées sur le prochain candidat), qui (à ramener), xp (par membre) } ; estimés dans calcul, versés dans un rapport ouvert.
   · calcul : chances et grande vont de 0 à 1 (grande est comprise dans chances) ; force et besoin se comparent ; echec : part des gains sauvée si c'est raté ; degats (contre un Fléau) : la moyenne attendue ; bonus : { qui, texte, v, sur: 'force' | 'duree' | 'or'… }.
   · voyage : { id, m, qui, reste, d } (son issue n'est jamais montrée) ; rapport ouvert : { id, m, qui, issue, gains, xp, niveaux, rencontre, trouvaille (la pièce ; trouvaille.eclats si le sac était plein), titan: { degats, paliers (combien de quarts franchis), abattu }, graine }.
   · titan(s) : part : ce qu'il a déjà perdu, de 0 à 1 ; fin : secondes avant lundi ; libres : combien de membres peuvent frapper, ids : lesquels. sieges(s) : raison est une phrase toute faite, cle : 'fermeBoss' | 'fermeNiveau' | 'route' | 'rapport'.
   · un lingot ardent qui ne tient pas au foyer attend au chaud (faits.ardents) et rejoint la réserve dès qu'une place se libère. */
(function (root) {
  'use strict';
  const J = root.Jeu, D = J.D, R = J.R, F = J.forge, G = D.guilde, E = G.expeditions, U = J.guilde, ev = J.ev, NB = '\u00a0';
  const non = (raison, plus) => Object.assign({ ok: false, raison }, plus), a = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const nb = (x, d) => (typeof x === 'number' && isFinite(x) ? x : d || 0), pos = (x, d) => Math.max(0, nb(x, d)), ent = (x, min, max) => Math.floor(J.borne(nb(x, min), min, max)), objet = (x) => !!x && typeof x === 'object' && !Array.isArray(x), liste = (x) => (Array.isArray(x) ? x : []);
  const semence = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
  const ISSUES = ['echec', 'reussite', 'grande'], GENRES = Object.keys(E.types), niche = (z) => Math.min(z, 6), derniere = (s) => Math.max(0, s.chasse.zoneMax - 1); // 6 : le Puits, à n'importe quel palier ; la dernière zone où l'on envoie du monde
  const zoneTitan = (id) => { const t = G.titans.find((x) => x.id === id); return Math.max(0, D.zones.findIndex((z) => t && z.boss === t.boss)); };

  // ------------------------------------------------------------------ l'heure d'ici (s.vu) : le jour, la semaine, minuit
  const date = (s) => new Date(pos(s.vu));
  const numJour = (s) => { const d = date(s); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }; // jours entiers depuis le 1er janvier 1970, un jeudi, au calendrier du joueur
  const rangLundi = (j) => (((j + 3) % 7) + 7) % 7; // 0 : lundi
  const semaine = (j) => { const jeudi = j - rangLundi(j) + 3, an = new Date(jeudi * 864e5).getUTCFullYear(); return an * 100 + 1 + Math.floor((jeudi - Date.UTC(an, 0, 1) / 864e5) / 7); }; // 202653 : l'année et le numéro ISO, du lundi au dimanche
  const avant = (s, jours) => { const d = date(s); return Math.max(0, Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate() + jours) - d) / 1000)); }; // secondes avant le minuit d'ici tant de jours

  // ------------------------------------------------------------------ les mots
  const contrats = (m) => (m.type === 'titan' ? E.titres.titan[m.titan] : (E.titres[m.type] || [])[niche(m.z)]) || [['', '']], mots = (m) => { const l = contrats(m); return l[pos(m.n) % l.length]; };
  const titre = (m) => (m ? mots(m)[0] : ''), ligne = (m) => (m ? mots(m)[1] : '');
  const phrase = (cle, x) => E.mots[cle].replace(/\{(\w+)\}/g, (_, k) => (x[k] === undefined ? '' : x[k])), pc = (v) => `${v < 0 ? '−' : '+'}${Math.round(Math.abs(v) * 100)}${NB}%`, points = (v) => `+${Math.round(v * 100)} points`;
  /* un nom qui tient dans une phrase au singulier : « Ninon et son Chevalier » donne « Ninon », « Les Dondaine » « La famille Dondaine » */
  const court = (id) => { const n = (D.clients[id] || {}).court || (U.rec(id) || {}).nom || ''; return /^les /i.test(n) ? 'La famille ' + n.slice(4) : /^(?:le |la |l’)/i.test(n) ? n : n.split(/, | et /)[0]; };

  // ------------------------------------------------------------------ ce que rapporte une réussite
  const heures = (d) => (d / 3600) * Math.pow(E.usure, d / 3600), banniere = (s, z) => (s.guilde.sieges[z] ? 1 + E.banniere : 1);
  function gainsDe(s, m, b) { // b : les bonus de l'équipe. Rien n'est arrondi : les noyaux gardent leur part de hasard
    const T = E.types[m.type], z = m.z, d = Math.max(m.d, E.durees[0]), H = heures(d), jour = m.jour ? E.jour : 1, k = H * E.gainDiff[m.diff] * E.gainPlaces[m.max] * (1 + E.auberge * J.bat(s, 'auberge')) * jour, g = {}, x = (c) => (b && b[c]) || 1;
    if (T.or) g.or = T.or * k * Math.max(J.atelier.revenu(s) * 3600, E.tetes * J.combat.orParTete(s, z, 9)) * x('or'); if (T.eclats) g.eclats = T.eclats * (z + 1) * k; if (T.ardents) g.ardents = T.ardents * jour;
    if (T.composants) g.composants = { [z]: T.composants * k * banniere(s, z) * x('composants') }; if (T.noyaux) g.noyaux = { [z]: T.noyaux * k * banniere(s, z) * x('noyaux') };
    if (T.minerai) { const t = Math.min(z + 1, s.chasse.zoneMax); g.minerai = { [t]: (T.minerai * (1 + 2 * t) + T.mine * J.mine.debit(s, t) * 3600) * k }; }
    if (T.objet) g.objet = Math.min(1, (T.objet[0] + T.objet[1] * H) * jour); if (T.porte) g.porte = (T.porte * d * jour) / 3600; if (m.qui) g.qui = m.qui;
    g.xp = E.xp[0] * Math.pow(d / 3600, E.xp[1]) * Math.max(E.recul[1], 1 - E.recul[0] * Math.max(0, derniere(s) - z)) * (T.xp || 1) * jour; return g;
  }
  const chaque = (g, f) => { const r = {}; for (const k in g) if (objet(g[k])) { for (const i in g[k]) { const v = f(g[k][i], k); if (v) (r[k] || (r[k] = {}))[i] = v; } } else { const v = k === 'qui' ? g[k] : f(g[k], k); if (v) r[k] = v; } return r; };
  const estime = (g) => chaque(g, (x, k) => (k === 'noyaux' ? Math.round(x * 10) / 10 : k === 'objet' ? Math.round(x * 100) / 100 : Math.max(1, Math.round(x)))); // pour l'écran
  const habille = (s, m, fin) => { const r = Object.assign({}, m, { nom: titre(m), texte: ligne(m), gains: estime(gainsDe(s, m)) }); if (fin !== undefined) r.fin = fin; return r; };

  // ------------------------------------------------------------------ les chances
  const besoin = (m) => Math.max(1, (m.max * E.besoin.place * J.base('arme', m.z) * E.besoin.diff[m.diff] * (1 - pos(m.entame))) / J.base('arme', 0));
  const chances = (r) => (r > 0 ? J.borne(E.chances.base * Math.pow(r, E.chances.pente), E.chances.min, E.chances.max) : 0);
  const contexte = (s, m) => { const h = date(s).getHours(); return { nuit: h >= 20 || h < 6, matin: h >= 5 && h < 12, long: m.d >= E.longue, court: m.d <= E.courte, jour: numJour(s), z: niche(m.z), faible: m.type === 'titan' ? (G.titans.find((t) => t.id === m.titan) || { faible: {} }).faible : null }; };
  /* Ce qu'un membre vaut pour cette mission : f, sa force ; k, la somme des bonus qui ne tiennent qu'à lui ; puis ce qui dépend des autres (seul, nombre, equipe, defi). notes : une ligne par bonus, pour l'écran. */
  function apport(s, m, id, cx, notes) {
    const r = U.rec(id), x = { id, f: U.force(s, id), k: 0, seul: 0, nombre: 0, equipe: 0, defi: 0, role: r.role }, B = E.bonus; let coin = 1, partout = null; const plus = (v, cle, trait) => { x.k += v; if (notes) notes.push({ qui: id, cle, v, trait: trait && trait.nom, sur: 'force' }); };
    for (const c of U.traits(s, id)) {
      const t = G.traits[c]; if (!t) continue; if (t.zone) coin += t.zone; if (t.partout) partout = t; if (t.mission && t.mission[m.type]) plus(t.mission[m.type], 'force', t);
      if ((t.nuit && cx.nuit) || (t.matin && cx.matin) || (t.long && cx.long) || (t.court && cx.court)) plus((cx.nuit && t.nuit) || (cx.matin && t.matin) || (cx.long && t.long) || t.court, 'force', t);
      if (t.revanche && s.guilde.membres[id].rate) plus(t.revanche, 'force', t); if (t.hasard) plus(J.graine(semence(id) + cx.jour * 7919, () => Math.round(100 * (t.hasard[0] + (t.hasard[1] - t.hasard[0]) * J.h())) / 100), 'force', t); // l'humeur d'un jour entier
      x.seul += t.seul || 0; x.nombre += t.nombre || 0; x.equipe += t.equipe || 0; x.defi += t.defi || 0;
    }
    if (r.z === cx.z) plus(B.coin * coin, r.f ? 'chezElle' : 'chez'); else if (partout) plus(B.coin * partout.partout, 'force', partout);
    if (cx.faible && (cx.faible.role ? cx.faible.role === r.role : cx.faible.zone === r.z)) plus(E.titan.faible, r.f ? 'faibleElle' : 'faible'); return x;
  }
  /* Une équipe : chacun avec ses bonus, puis ce que donnent les rôles demandés et les meneurs ; les têtus ne s'énervent que si c'est mal parti. r : force ÷ besoin. */
  function ensemble(m, l, b) {
    const n = l.length, q = m.roles; let f = 0, eq = 1, defi = 0, ok = 0; for (let i = 0; i < n; i++) { const x = l[i]; f += x.f * (1 + x.k + (n === 1 ? x.seul : x.nombre * (n - 1))); eq += x.equipe; defi += x.f * x.defi; }
    for (let i = 0; i < q.length; i++) for (let j = 0; j < n; j++) if (l[j].role === q[i]) { ok++; break; } if (ok) eq += E.bonus.role * ok + (ok === q.length ? E.bonus.roles : 0);
    let r = (f * eq) / b; const tetus = defi > 0 && chances(r) < E.bonus.tetu; if (tetus) r += (defi * eq) / b; return { r, ok, tetus };
  }
  const refaite = (m) => { const n = Object.assign({}, m, { d: Math.max(m.d, E.durees[0]) }); delete n.jour; return n; }; // une mission que l'on rejoue : ni doublement du jour, ni sortie de cinq minutes payée une demi-heure
  const laquelle = (s, g, x) => { const m = trouver(s, g, x), v = !m && saine(x); return m || (v ? refaite(v) : null); }; // celle du tableau, ou celle d'un rapport que l'on pense à relancer
  /* Tout ce que vaut cette équipe pour cette mission : sert à l'écran comme au départ, pour que l'on joue exactement ce qui est annoncé. */
  function juger(s, m, ids) {
    const titan = m.type === 'titan', T = E.types[m.type], cx = contexte(s, m), notes = [], gens = [...new Set(liste(ids))].filter((id) => U.est(s, id)), l = gens.map((id) => apport(s, m, id, cx, notes)), n = l.length, b = titan ? 1 : besoin(m), x = ensemble(m, l, b), traits = gens.map((id) => U.traits(s, id).map((c) => G.traits[c]).filter(Boolean));
    const note = (cle, v, sur, qui, trait) => notes.push({ qui: qui || null, cle, v, sur, trait }), k = { composants: 1, or: 1, noyaux: 1 }; let duree = 0, prudence = 1, sauve = 0, chance = 0, rencontre = T.rencontre || 0, repos = 1;
    gens.forEach((id, i) => {
      const de = (t, g) => (g ? `${t.nom} : ${court(id)}` : t.nom); // « Vif : Plic »
      for (const t of traits[i]) {
        if (t.seul && n === 1) note('force', t.seul, 'force', id, t.nom); if (t.nombre && n > 1) note('force', t.nombre * (n - 1), 'force', id, t.nom); if (t.defi && x.tetus) note('force', t.defi, 'force', id, t.nom); if (t.equipe) note('equipe', t.equipe, 'force', id, t.nom);
        if (t.duree) { duree += t.duree; note('duree', -t.duree, 'duree', id, de(t, 1)); } if (t.butin) { k.composants += t.butin; if (T.composants) note('composants', t.butin, 'composants', id, de(t, 1)); } if (t.or) { k.or += t.or; if (T.or) note('or', t.or, 'or', id, de(t, 1)); } if (t.noyau) { k.noyaux += t.noyau; if (T.noyaux) note('noyaux', t.noyau, 'noyaux', id, de(t, 1)); }
        if (titan) continue; if (t.grande) { chance += t.grande; note('grande', t.grande, 'grande', id, de(t, 1)); } if (t.echec) { prudence += t.echec; note('echec', t.echec, 'echec', id, de(t, 1)); } if (t.rencontre && m.type !== 'siege' && !m.qui) { rencontre += t.rencontre; note('rencontre', t.rencontre, 'rencontre', id, de(t, 1)); }
      }
      for (const t of traits[i]) { if (t.reposEquipe) { repos *= 1 - t.reposEquipe; note('repos', -t.reposEquipe, 'repos', id, de(t, 1)); } if (t.xpEquipe && n > 1) note('xpEquipe', t.xpEquipe, 'xp', id, de(t, 1)); }
    });
    m.roles.forEach((r) => { if (l.some((y) => y.role === r)) note('role', E.bonus.role, 'force', null, G.roles[r].de); }); if (x.ok > 1 && x.ok === m.roles.length) note('roles', E.bonus.roles, 'force'); if (m.entame) note('entame', -m.entame, 'besoin');
    for (const r in G.roles) { // ce qu'un rôle apporte, demandé ou non, une seule fois par équipe
      if (!l.some((y) => y.role === r)) continue; const e = G.roles[r].effet || {}, de = G.roles[r].nom; if (e.duree) { duree += e.duree; note('duree', -e.duree, 'duree', null, de); } if (e.butin) { k.composants += e.butin; if (T.composants) note('composants', e.butin, 'composants', null, de); } if (e.or) { k.or += e.or; if (T.or) note('or', e.or, 'or', null, de); }
      if (e.noyau) { k.noyaux += e.noyau; if (T.noyaux) note('noyaux', e.noyau, 'noyaux', null, de); } if (e.repos) { repos *= 1 - e.repos; note('repos', -e.repos, 'repos', null, de); } if (e.echec && !titan) { sauve += e.echec; note('echec', e.echec, 'echec', null, de); }
    }
    const bd = U.bienfait(s, 'duree'), br = U.bienfait(s, 'repos'); if (bd && n) { duree += bd; note('duree', -bd, 'duree', null, 'Bienfait divin'); } if (br && n) { repos *= 1 - br; note('repos', -br, 'repos', null, 'Bienfait divin'); }
    for (const c in k) k[c] = Math.max(0.2, k[c]); const p = titan ? (n ? 1 : 0) : chances(x.r), C = E.grande, d = Math.max(1, Math.round(m.d * Math.max(E.seulement, 1 - duree))), g = gainsDe(s, m, k), rep = Math.min(G.membre.reposMax, G.membre.repos * d) * repos, dort = {}, xp = {};
    gens.forEach((id, i) => { let y = 1, z = rep; for (const t of traits[i]) { y += t.xp || 0; z *= 1 - (t.repos || 0); } traits.forEach((o, j) => { if (j !== i) for (const t of o) y += t.xpEquipe || 0; }); xp[id] = g.xp * y; dort[id] = Math.round(z); });
    return { gens, r: x.r, force: x.r * b, besoin: titan ? 0 : b, chances: p, grande: titan || !n ? 0 : Math.max(0, Math.min(p, C.tout, J.borne(C.base + C.pente * (x.r - 1), C.min, C.max) + chance)), d, k, gains: g, repos: dort, rep, xp, notes, rencontre, echec: Math.min(E.echecMax, E.issues.echec * prudence + sauve), roles: m.roles.map((role) => ({ role, ok: l.some((y) => y.role === role) })) };
  }
  const dire = (x) => ({ qui: x.qui, v: x.v, sur: x.sur, texte: phrase(x.cle, { qui: x.qui ? court(x.qui) : '', trait: x.trait, v: x.sur === 'grande' || x.sur === 'rencontre' ? points(x.v) : pc(x.v) }) });
  function calcul(s, mission, ids) {
    const g = etat(s), m = g && laquelle(s, g, mission); if (!m) return null; const x = juger(s, m, ids), r = { force: Math.round(x.force), besoin: Math.round(x.besoin), chances: x.chances, grande: x.grande, duree: x.d, roles: x.roles, bonus: x.notes.map(dire), gains: estime(x.gains), repos: Math.round(x.rep), echec: x.echec };
    if (m.type === 'titan') { const [u, v] = E.titan.coup; r.degats = Math.round((x.force * (u + v)) / 2); r.bornes = [Math.round(x.force * u), Math.round(x.force * v)]; r.part = Math.min(1, r.degats / Math.max(1, g.titan.pv)); } return r;
  }

  // ------------------------------------------------------------------ l'équipe conseillée
  /* On compose en ajoutant, en échangeant, en retirant quelqu'un tant que l'équipe y gagne. Ce qui compte, dans l'ordre : les chances, jusqu'à 98 % ; garder les plus forts pour plus dur ; les traits utiles à ce genre de contrat ;
     emmener quelqu'un de plus s'il y a du monde (il apprendra), quelqu'un de moins si les bras manquent pour les autres départs. */
  const RANG = {}, PERSONNE = { f: 0, k: 0, seul: 0, nombre: 0, equipe: 0, defi: 0, bit: 0, u: 0, r: 0 }; Object.keys(G.roles).forEach((r, i) => { RANG[r] = 1 << i; });
  function conseil(s, mission) {
    const g = etat(s), m = g && laquelle(s, g, mission); if (!m || barre(s, g, m)) return []; const C = E.conseil, titan = m.type === 'titan', cx = contexte(s, m), P = U.libres(s).filter((id) => !titan || !(g.titan.assauts[id] > 0)).map((id) => apport(s, m, id, cx)), max = Math.min(m.max, P.length); if (!max) return [];
    const T = E.types[m.type], cle = T.or >= 0.1 ? 'or' : T.noyaux >= 1 ? 'noyau' : 'butin', b = titan ? 1 : besoin(m), voies = Math.max(1, places(s) - g.encours.length), tete = P.length < m.max * voies ? -C.tete : C.seul; P.sort((x, y) => y.f * (1 + y.k) - x.f * (1 + x.k)); let haut = 0; for (let i = 0; i < max; i++) haut += P[i].f; haut = Math.max(haut, b);
    for (const x of P) { // u : ce que la personne apporte ou coûte en plus des chances ; r : ce qu'apporte son rôle, une fois par équipe
      x.u = -(C.force * x.f) / haut + tete; for (const c of U.traits(s, x.id)) { const t = G.traits[c]; if (t) x.u += C.gain * ((t[cle] || 0) + 0.4 * (t.duree || 0) + 0.5 * (t.grande || 0) + 0.1 * (t.rencontre || 0) + 0.2 * (t.xpEquipe || 0)); } const e = G.roles[x.role].effet || {}; x.r = C.gain * ((e[cle] || 0) + 0.4 * (e.duree || 0)); x.bit = RANG[x.role]; x.pris = false;
    }
    const demande = m.roles.reduce((x, r) => x | RANG[r], 0), avecRoles = (bits) => { let n = 0; for (let y = bits & demande; y; y &= y - 1) n++; return n ? E.bonus.role * n + (n === m.roles.length ? E.bonus.roles : 0) : 0; };
    /* ce que valent les autres, additionnés une fois (sauf la place i, dans une équipe de n), puis une personne de plus : même calcul que ensemble, cent fois plus vite */
    let l; const autres = (i, n) => { const o = { f: 0, e: 1, d: 0, u: 0, bits: 0 }; for (let j = 0; j < l.length; j++) if (j !== i) { const x = l[j]; o.f += x.f * (1 + x.k + (n === 1 ? x.seul : x.nombre * (n - 1))); o.e += x.equipe; o.d += x.f * x.defi; o.u += x.u + (o.bits & x.bit ? 0 : x.r); o.bits |= x.bit; } return o; };
    const vaut = (o, x, n) => { const q = o.e + x.equipe + avecRoles(o.bits | x.bit), d = o.d + x.f * x.defi; let r = ((o.f + x.f * (1 + x.k + (n === 1 ? x.seul : x.nombre * (n - 1)))) * q) / b; if (d > 0 && chances(r) < E.bonus.tetu) r += (d * q) / b; return titan ? r : (r >= C.vise ? E.chances.max : Math.min(E.chances.max, E.chances.base * Math.pow(r, E.chances.pente))) + o.u + x.u + (o.bits & x.bit ? 0 : x.r); };
    const grimpe = (depart) => { // depuis cette équipe, la meilleure amélioration, tant qu'il y en a une ; rend ce qu'elle vaut
      l = depart; for (const x of P) x.pris = l.includes(x); let v = l.length ? vaut(autres(-1, l.length), PERSONNE, l.length) : 0;
      for (let tours = 0; tours < 40; tours++) {
        let mieux = v + 1e-9, qui = null, ou = -1; const essaie = (i, n) => { const o = autres(i, n); for (let k = 0; k < P.length; k++) if (!P[k].pris) { const y = vaut(o, P[k], n); if (y > mieux) { mieux = y; qui = P[k]; ou = i; } } };
        if (l.length < max) essaie(l.length, l.length + 1); if (!qui) for (let i = 0; i < l.length; i++) essaie(i, l.length); if (!qui && l.length > 1) for (let i = 0; i < l.length; i++) { const y = vaut(autres(i, l.length - 1), PERSONNE, l.length - 1); if (y > mieux) { mieux = y; ou = i; } }
        if (ou < 0) break; if (l[ou]) l[ou].pris = false; if (qui) { l[ou] = qui; qui.pris = true; } else l.splice(ou, 1); v = mieux;
      } return v;
    };
    const u = grimpe([]), seuls = l, w = grimpe(P.slice(0, max)); if (u >= w) l = seuls; /* deux départs, personne ou les plus forts : un solitaire, très bon seul, cachait parfois une bien meilleure équipe */ if (!l.length) l.push(P[0]); return l.sort((x, y) => y.f - x.f).map((x) => x.id);
  }

  // ------------------------------------------------------------------ remise d'aplomb : une partie abîmée redevient jouable
  const CHIFFRES = ['or', 'eclats', 'ardents', 'objet', 'porte', 'xp'], TABLES = ['composants', 'noyaux', 'minerai'], connu = (id) => typeof id === 'string' && !!U.rec(id);
  const montants = (g) => { const r = {}; if (!objet(g)) return r; for (const k of CHIFFRES) if (pos(g[k])) r[k] = g[k]; for (const k of TABLES) if (objet(g[k])) for (const i in g[k]) if (/^\d{1,3}$/.test(i) && pos(g[k][i])) (r[k] || (r[k] = {}))[i] = g[k][i]; if (connu(g.qui)) r.qui = g.qui; return r; };
  const parMembre = (o, qui) => { const r = {}; if (objet(o)) for (const id of qui) if (pos(o[id])) r[id] = o[id]; return r; };
  function saine(m) { // une mission lisible, ou rien
    if (!objet(m) || typeof m.type !== 'string' || !a(E.types, m.type)) return null; const fixe = m.type === 'siege' || m.type === 'titan', r = { id: typeof m.id === 'string' && /^[st]\d{1,6}$/.test(m.id) ? m.id : ent(m.id, 1, 1e12), type: m.type, z: ent(m.z, 0, fixe ? 5 : 999), d: ent(m.d, 60, 86400), diff: ent(m.diff, 0, 3), max: ent(m.max, 1, 5), roles: [...new Set(liste(m.roles))].filter((x) => typeof x === 'string' && a(G.roles, x)).slice(0, 3), n: ent(m.n, 0, 9) };
    if (m.jour) r.jour = 1; if (m.type === 'sauvetage') { if (!connu(m.qui)) return null; r.qui = m.qui; } if (m.type === 'titan') { if (!G.titans.some((t) => t.id === m.titan)) return null; r.titan = m.titan; } if (m.type === 'siege' && pos(m.entame)) r.entame = Math.min(m.entame, E.siege.entame[1]); return r;
  }
  function voyageSain(s, e) { // un voyage, ou un rapport que personne n'a lu
    const m = objet(e) && saine(e.m), qui = m ? [...new Set(liste(e.qui))].filter((id) => U.est(s, id)).slice(0, 5) : []; if (!qui.length) return null; const d = ent(e.d, 1, 86400), k = objet(e.k) ? e.k : {}, arme = {};
    if (objet(e.armes)) for (const id of qui) { const x = e.armes[id]; if (Array.isArray(x) && a(D.familles, x[0])) arme[id] = [x[0], ent(x[1], 0, 999)]; }
    return { id: ent(e.id, 1, 1e12), m, qui, d, issue: ISSUES.includes(e.issue) ? e.issue : 'reussite', graine: ent(e.graine, 0, 2147483647), gains: montants(e.gains), k: { composants: J.borne(pos(k.composants, 1), 0, 9), or: J.borne(pos(k.or, 1), 0, 9), noyaux: J.borne(pos(k.noyaux, 1), 0, 9) }, xp: parMembre(e.xp, qui), echec: J.borne(pos(e.echec), E.issues.echec, E.echecMax), rencontre: Math.min(1, pos(e.rencontre)), armes: arme };
  }
  function rapportSain(s, r) {
    const v = voyageSain(s, r); if (!v) return null; if (objet(r.titan)) { const l = [...new Set(liste(r.titan.franchis))].filter((i) => Number.isInteger(i) && i >= 0 && i < E.titan.paliers.length); v.titan = { degats: pos(r.titan.degats), paliers: l.length, franchis: l, abattu: r.titan.abattu ? 1 : 0 }; } if (!r.lu) return v;
    v.lu = 1; delete v.k; delete v.echec; v.niveaux = parMembre(r.niveaux, v.qui); v.niv = parMembre(r.niv, v.qui); v.rencontre = connu(r.rencontre) ? r.rencontre : null; const t = r.trouvaille; v.trouvaille = objet(t) && a(D.emplacements, t.slot) ? { slot: t.slot, t: ent(t.t, 0, 999), q: ent(t.q, 0, 5), plus: 0, runes: [] } : null; if (v.trouvaille && pos(t.eclats)) v.trouvaille.eclats = t.eclats; if (objet(r.vecu) && v.qui.includes(r.vecu.id)) v.vecu = { id: r.vecu.id, n: ent(r.vecu.n, 0, 99), arme: r.vecu.arme ? 1 : 0 }; v.plume = ent(r.plume, 0, 99); return v;
  }
  function relire(s) { // appelé au chargement (J.guilde.relire), et au premier regard
    if (!objet(s.guilde) || !(s.guilde.fondee > 0)) return;
    const g = s.guilde, j = objet(g.jour) ? g.jour : {}, t = objet(g.titan) ? g.titan : {}, pris = new Set();
    if (!objet(g.faits)) g.faits = {}; g.sieges = liste(g.sieges).slice(0, D.zones.length).map((x) => (x ? 1 : 0)); g.tableauT = Math.min(pos(g.tableauT), E.tableau.delai); g.jour = { j: nb(j.j), faite: j.faite ? 1 : 0, m: saine(j.m) };
    g.tableau = liste(g.tableau).map(saine).filter((m) => m && E.types[m.type].poids).slice(0, E.tableau.n);
    g.encours = liste(g.encours).map((e) => { const v = voyageSain(s, e); if (!v || !(v.qui = v.qui.filter((id) => !pris.has(id))).length) return null; for (const id of v.qui) pris.add(id); v.reste = J.borne(pos(e.reste), 0, v.d); v.repos = parMembre(e.repos, v.qui); if (v.m.type === 'titan') v.degats = pos(e.degats); return v; }).filter(Boolean); // personne n'est à deux endroits à la fois
    g.rapports = liste(g.rapports).map((r) => rapportSain(s, r)).filter(Boolean); const f = G.titans.find((x) => x.id === t.id), max = pos(t.max), l = {}; if (objet(t.assauts)) for (const id in t.assauts) if (U.est(s, id) && pos(t.assauts[id])) l[id] = Math.min(t.assauts[id], E.titan.repos);
    g.titan = f && max ? { sem: nb(t.sem), id: f.id, pv: J.borne(pos(t.pv), 0, max), max, paliers: ent(t.paliers, 0, E.titan.paliers.length), assauts: l } : { sem: 0, id: '', pv: 0, max: 0, paliers: 0, assauts: {} };
    const l1 = [...g.encours, ...g.rapports, g.jour.m, ...g.tableau].filter(Boolean), vus = new Set(); g.prochain = l1.reduce((n, x) => (typeof x.id === 'number' && x.id >= n ? x.id + 1 : n), ent(g.prochain, 1, 1e12)); for (const x of l1) { if (typeof x.id !== 'number' || vus.has(x.id)) x.id = g.prochain++; vus.add(x.id); } g._net = true; // un numéro chacun
  }
  /* L'état de la guilde, réparé au premier regard, puis tenu à jour : zones ouvertes, jour, sauvetages. Presque gratuit quand rien n'a changé. */
  function etat(s) {
    const g = s.guilde; if (!g || !(g.fondee > 0)) return null; if (!g._net) relire(s); if (g._vu !== s.vu || g._zm !== s.chasse.zoneMax || g.tableau.length < E.tableau.n) { g._vu = s.vu; g._zm = s.chasse.zoneMax; tenir(s, g); }
    for (let i = 0; i < g.tableau.length; i++) if (g.tableau[i].qui && !aSauver(s, g, g.tableau[i].qui)) { g.tableau.splice(i, 1); remplir(s, g, i); } const m = g.jour.m; if (m && m.qui && !g.jour.faite && !aSauver(s, g, m.qui)) duJour(s, g, g.jour.j); return g; // sauvé par quelqu'un d'autre
  }
  function tenir(s, g) { // le temps a passé, ou une zone s'est ouverte (ou refermée : une nouvelle vie)
    const j = numJour(s), der = derniere(s); if (g.jour.j !== j || !g.jour.m || (g.jour.m.z > der && !g.jour.faite)) { if (g.jour.j !== j) g.jour.faite = 0; if (!g.jour.faite) duJour(s, g, j); }
    g.tableau = g.tableau.filter((m) => m.z <= der); if (!g.tableau.length && !(g.tableauT > 0)) g.tableauT = E.tableau.delai; remplir(s, g);
  }

  // ------------------------------------------------------------------ le tableau
  const forces = (s) => U.liste(s).map((id) => U.force(s, id)).sort((x, y) => y - x), aSauver = (s, g, id) => !U.est(s, id) && !g.porte.some((c) => c.id === id);
  function perdu(s, g, z, diff) { // quelqu'un à ramener : du coin de préférence, sans voie spéciale, et que personne d'autre ne cherche déjà
    const pris = new Set(); for (const m of [g.jour.m, ...g.tableau, ...g.encours.map((e) => e.m), ...g.rapports.map((r) => (r.lu ? null : r.m))]) if (m && m.qui) pris.add(m.qui);
    let l = D.recrues.filter((r) => !r.v && !D.clients[r.id] && r.z <= s.chasse.zoneMax && !pris.has(r.id) && aSauver(s, g, r.id)); const neufs = l.filter((r) => !g.econduits[r.id]); if (neufs.length) l = neufs; // ceux que l'on a renvoyés de la porte, seulement s'il ne reste qu'eux
    const L = E.sauves[diff].map((x, k) => k).map((k) => l.filter((r) => r.r === k)), w = L.map((x, i) => (x.length ? E.sauves[diff][i] : 0)), i = w.some((p) => p) ? J.tirage(w) : L.findIndex((x) => x.length);
    return i < 0 ? null : L[i][J.tirage(L[i].map((r) => (r.z === niche(z) ? 5 : 1)))].id;
  }
  /* Une mission neuve. o : { temps: 'courte' | 'longue', force: 'facile' | 'reve', jour: genre, sauf: mission à ne pas reproposer tout de suite }.
     Le tirage est libre, puis la mission descend (difficulté, ensuite zone) tant que la meilleure équipe n'y aurait vraiment aucune chance : tout ce qui est au tableau peut servir. */
  function creer(s, g, o) { let m; for (let i = 0; i < 20; i++) if ((m = ebauche(s, g, o)).n >= 0) return m; m.n = 0; return m; } // jamais deux fois le même contrat sous les yeux
  function ebauche(s, g, o) {
    const der = derniere(s), eq = U.effets(s).equipe, n = pos(g.faits.departs), T = E.types; if (o.temps === 'courte' && n < E.sorties.length) return { id: g.prochain++, type: 'reconnaissance', z: 0, d: E.sorties[n], diff: 0, max: Math.min(2, eq), roles: [], n: [1, 0, 2].find((i) => ![...g.tableau, g.jour.m, o.sauf].some((m) => m && m.type === 'reconnaissance' && !m.z && m.n === i)) || 0 };
    const bonD = (i) => !o.temps || (o.temps === 'courte' ? E.durees[i] <= E.courte : E.durees[i] >= E.longue), bonF = (p, i) => (o.force === 'facile' ? (i ? 0 : p) : o.force === 'reve' ? (i > 1 ? p : 0) : p), dit = (t) => g.tableau.reduce((k, m) => k + (m.type === t), 0);
    let type = o.jour || GENRES[J.tirage(GENRES.map((t) => (T[t].poids && (t !== 'contrebande' || s.classe) && dit(t) < (T[t].seule ? 1 : 2) && T[t].d.some(bonD) && T[t].diff.some(bonF) ? T[t].poids * (dit(t) ? 0.4 : 1) * (o.sauf && o.sauf.type === t ? 0.4 : 1) : 0)))], X = T[type];
    const d = E.durees[J.parmi(o.jour ? E.jourDurees : X.d.filter(bonD))], max = Math.max(1, Math.min(X.places || 5, eq) - J.tirage(E.places)), poids = o.jour ? E.jourDiff : X.diff.map(bonF), bas = poids.findIndex((p) => p > 0), k = o.force || o.pres ? 0 : J.tirage([E.zones[0], der > 0 ? E.zones[1] : 0, der > 1 ? E.zones[2] : 0]);
    let diff = J.tirage(poids), z = k < 2 ? der - k : J.de(der - 1); const f = forces(s), neuf = o.force === 'facile' ? 0 : (E.espoir.neuf * J.base('arme', Math.max(0, der - 1))) / J.base('arme', 0), vise = o.force === 'facile' || o.jour ? E.espoir.facile : o.force === 'reve' ? E.espoir.reve : E.espoir.moins;
    const espoir = () => { let x = 0; for (let i = 0; i < max; i++) x += Math.max(f[i] || 0, neuf); return chances((E.espoir.bonus * x) / besoin({ max, z, diff })); }; for (let i = 0; i < 999 && espoir() < vise; i++) if (diff > bas) diff--; else if (z > 0) z--; else break;
    const qui = type === 'sauvetage' ? perdu(s, g, z, diff) : null; if (type === 'sauvetage' && !qui) { type = E.remplace; X = T[type]; } // plus personne à sauver : tout le monde est là
    const tous = Object.keys(G.roles), siens = [...new Set(U.liste(s).map((id) => U.rec(id).role))], roles = []; for (let i = Math.min(max, J.tirage(E.roles[diff])); i > 0; i--) { const l = (J.h() < E.rolesConnus ? siens : tous).filter((r) => !roles.includes(r)); roles.push(J.parmi(l.length ? l : tous.filter((r) => !roles.includes(r)))); }
    const dits = (l) => l.filter((m) => m && m.type === type && niche(m.z) === niche(z)).map((m) => m.n), vus = dits([...g.tableau, o.jour ? null : g.jour.m]), l = E.titres[type][niche(z)].map((x, i) => i).filter((i) => !vus.includes(i)), ailleurs = dits([...g.encours.map((e) => e.m), o.sauf]), neufs = l.filter((i) => !ailleurs.includes(i));
    const m = { id: g.prochain++, type, z, d, diff, max, roles, n: l.length ? J.parmi(neufs.length ? neufs : l) : -1 }; if (o.jour) m.jour = 1; if (qui) m.qui = qui; return m;
  }
  function remplir(s, g, place, sauf) { // remet le tableau au complet : toujours une courte, une longue, une facile, une ambitieuse
    const l = g.tableau, neuve = pos(g.faits.departs) < E.sorties.length; while (l.length < E.tableau.n) {
      const reste = E.tableau.n - l.length, t = [], f = [], un = (x) => (x.length && (x.length >= reste || J.h() < 0.6) ? J.parmi(x) : undefined); if (neuve && !l.some((m) => m.d < E.durees[0])) { l.splice(place || 0, 0, creer(s, g, { temps: 'courte' })); continue; } if (!l.some((m) => m.d <= E.courte)) t.push('courte'); if (!l.some((m) => m.d >= E.longue)) t.push('longue'); if (!l.some((m) => !m.diff)) f.push('facile'); if (!l.some((m) => m.diff > 1)) f.push('reve');
      l.splice(place === undefined ? l.length : place, 0, creer(s, g, { temps: un(t), force: un(f), sauf, pres: reste <= 2 - l.filter((m) => m.z >= derniere(s) - 1).length })); // et deux au moins près du front
    }
  }
  function duJour(s, g, j) { // le jour de la semaine donne le genre ; la mission est à refaire si elle n'a pas été tentée
    let t = E.jours[(((j + 4) % 7) + 7) % 7]; if (t === 'contrebande' && !s.classe) t = E.remplace; g.jour = { j, faite: 0, m: null }; g.jour.m = creer(s, g, { jour: t });
  }
  function neuf(s, g) { g._vieux = g.tableau; g.tableau = []; remplir(s, g); g.tableauT = E.tableau.delai; } // l'ancien reste valable en mémoire : on ne retire pas un contrat des mains de quelqu'un
  const tableau = (s) => { const g = etat(s); if (!g) return []; const l = g.tableau.map((m) => habille(s, m)); if (g.jour.m && !g.jour.faite) l.unshift(habille(s, g.jour.m, avant(s, 1))); return l; };
  const jour = (s) => { const g = etat(s); return g && g.jour.m && !g.jour.faite ? habille(s, g.jour.m, avant(s, 1)) : null; };
  const prixRenouveler = (s) => { const p = E.tableau.prix; return Math.round((p[0] + p[1] * derniere(s)) * Math.pow(p[2], pos(s.guilde.faits.tableaux))); };
  const renouveler = (s) => { const g = etat(s); if (!g) return non('ferme'); const p = prixRenouveler(s); if (s.eclats < p) return non('eclats', { manque: p - s.eclats }); s.eclats -= p; g.faits.tableaux = pos(g.faits.tableaux) + 1; neuf(s, g); return { ok: true, prix: p, tableau: tableau(s) }; };

  // ------------------------------------------------------------------ les sièges
  const nSiege = (g, z) => pos(g.faits['siege-' + z]), missionSiege = (g, z) => { const S = E.siege, m = { id: 's' + z, type: 'siege', z, d: S.durees[z], diff: 3, max: S.places[z], roles: S.roles[z].slice(), n: nSiege(g, z) ? 1 : 0 }, e = Math.min(S.entame[1], S.entame[0] * nSiege(g, z)); if (e) m.entame = e; return m; };
  function etatSiege(s, g, z) { // '' : on peut y aller
    if (g.sieges[z]) return 'gagne'; if (s.chasse.zoneMax <= z) return 'fermeBoss'; if (U.niveau(s) < G.sieges[z]) return 'fermeNiveau'; if (g.encours.some((e) => e.m.type === 'siege' && e.m.z === z)) return 'route'; return g.rapports.some((r) => !r.lu && r.m.type === 'siege' && r.m.z === z) ? 'rapport' : '';
  }
  const sieges = (s) => { const g = etat(s); return !g ? [] : D.zones.map((_, z) => { const c = etatSiege(s, g, z), ferme = c === 'fermeBoss' || c === 'fermeNiveau'; return { z, etat: c === 'gagne' ? c : ferme ? 'ferme' : 'ouvert', cle: c, raison: c && c !== 'gagne' ? phrase(c, { n: G.sieges[z] }) : '', niveau: G.sieges[z], mission: ferme || c === 'gagne' ? null : habille(s, missionSiege(g, z)) }; }); };
  const siege = (s, z) => (sieges(s)[z] || { mission: null }).mission;

  // ------------------------------------------------------------------ le Fléau de la semaine
  const missionTitan = (t) => ({ id: 't' + t.sem, type: 'titan', z: zoneTitan(t.id), d: E.titan.duree, diff: 3, max: E.titan.places, roles: [], n: 0, titan: t.id });
  function leTitan(s, g) { // il change le lundi quoi qu'il arrive ; mais les assauts partis avant minuit touchent encore l'ancien (une heure au plus)
    if (U.niveau(s) < G.titanNiveau) return null; const sem = semaine(numJour(s)), t = g.titan; if (t.sem === sem || g.encours.some((e) => e.m.type === 'titan')) return t.max ? t : null;
    const vus = J.borne(Math.max(s.chasse.zoneMax, nb(s.chasse.record)), 1, D.zones.length), l = G.titans.filter((x) => zoneTitan(x.id) < vus), autres = l.filter((x) => x.id !== t.id), x = J.graine(semence('titan' + sem), () => J.parmi(autres.length ? autres : l)); // un boss que l'on connaît, jamais deux semaines de suite le même
    const max = Math.max(1, Math.round(E.titan.vie * forces(s).slice(0, 5).reduce((u, v) => u + v, 0))); return (g.titan = { sem, id: x.id, pv: max, max, paliers: 0, assauts: {} });
  }
  const gainsPalier = (s, p) => { const z = derniere(s), g = { eclats: p.eclats * (z + 1) }; if (p.ardents) g.ardents = p.ardents; if (p.noyaux) g.noyaux = { [z]: p.noyaux }; return g; };
  function titan(s) {
    const g = etat(s), t = g && leTitan(s, g); if (!t) return null; const f = G.titans.find((x) => x.id === t.id), z = zoneTitan(t.id), j = numJour(s), elle = D.boss[f.boss].g === 'f' ? 'Elle' : '', ids = t.pv > 0 && t.sem === semaine(j) ? U.libres(s).filter((id) => !(t.assauts[id] > 0)) : [];
    return { id: t.id, boss: f.boss, nom: f.nom, titre: f.titre, teinte: f.teinte, z, zone: z, pv: t.pv, max: t.max, part: 1 - t.pv / t.max, faible: f.faible, craint: f.faible.role ? phrase('craint' + elle, { role: G.roles[f.faible.role].de }) : phrase('craintCoin' + elle, { coin: J.zone(f.faible.zone).de }), fin: t.sem === semaine(j) ? avant(s, 7 - rangLundi(j)) : 0,
      paliers: E.titan.paliers.map((p, i) => ({ part: p.part, ok: i < t.paliers, gains: gainsPalier(s, p) })), libres: ids.length, ids, route: g.encours.reduce((n, e) => n + (e.m.type === 'titan' ? e.qui.length : 0), 0), mission: t.pv > 0 ? habille(s, missionTitan(t)) : null };
  }
  const idTitan = (s) => { const g = etat(s), t = g && leTitan(s, g); return t ? 't' + t.sem : ''; }, calculAssaut = (s, ids) => calcul(s, idTitan(s), ids), assaut = (s, ids) => partir(s, idTitan(s), ids);

  // ------------------------------------------------------------------ partir
  const places = (s) => (U.fondee(s) ? U.effets(s).voyages + J.bat(s, 'auberge') : 0);
  function trouver(s, g, x) { // une mission d'après son numéro : du tableau, du jour, du tableau d'avant (tant que la page est ouverte), un siège « s3 », le Fléau « t202653 »
    const id = objet(x) ? x.id : x; if (typeof id === 'string') { const z = +id.slice(1); if (id[0] === 's') return z in D.zones && !/^ferme|^gagne/.test(etatSiege(s, g, z)) ? missionSiege(g, z) : null; const t = id[0] === 't' && leTitan(s, g); return t && t.sem === z ? missionTitan(t) : null; }
    return (g.jour.m && !g.jour.faite && g.jour.m.id === id && g.jour.m) || g.tableau.find((m) => m.id === id) || (g._vieux || []).find((m) => m.id === id && m.z <= derniere(s) && (!m.qui || aSauver(s, g, m.qui))) || null;
  }
  function barre(s, g, m) { // pourquoi personne ne peut partir pour cette mission-là en ce moment ; rien si la route est libre
    if (m.type === 'siege') { const c = etatSiege(s, g, m.z); return !c ? null : c === 'route' ? non('encours') : c === 'rapport' ? non('rapport') : c === 'fermeNiveau' ? non('niveau', { besoin: G.sieges[m.z] }) : non(c === 'gagne' ? 'deja' : 'zone'); }
    if (m.type === 'titan') return !(g.titan.pv > 0) ? non('deja') : g.titan.sem !== semaine(numJour(s)) ? non('encours') : null; return m.z > derniere(s) ? non('zone') : null;
  }
  function refus(s, g, m, ids) { // pourquoi cette équipe ne peut pas partir maintenant ; rien si elle peut
    const b = barre(s, g, m); if (b) return b; if (!ids.length) return non('equipe'); if (ids.length > m.max) return non('trop'); if (g.encours.length >= places(s)) return non('places');
    for (const id of ids) { const e = U.etat(s, id).etat; if (e !== 'libre') return non(e === 'repos' ? 'repos' : 'occupe', { qui: id }); if (m.type === 'titan' && g.titan.assauts[id] > 0) return non('assaut', { qui: id }); } return null;
  }
  const equipe = (ids) => [...new Set(liste(ids))], vue = (e) => { const r = { id: e.id, m: e.m, qui: e.qui.slice(), reste: e.reste, d: e.d, part: J.borne(1 - e.reste / e.d, 0, 1) }; return r; };
  function peut(s, mission, ids) { const g = etat(s); if (!g) return non('ferme'); const m = trouver(s, g, mission); return m ? refus(s, g, m, equipe(ids)) || { ok: true } : non('mission'); }
  function partir(s, mission, ids) {
    const g = etat(s); if (!g) return non('ferme'); const m = trouver(s, g, mission); if (!m) return non('mission'); ids = equipe(ids); const r = refus(s, g, m, ids); if (r) return r; const e = lancer(s, g, m, ids), i = g.tableau.findIndex((x) => x.id === m.id);
    if (i >= 0) { g.tableau.splice(i, 1); remplir(s, g, i, m); } else if (g._vieux) g._vieux = g._vieux.filter((x) => x.id !== m.id); if (g.jour.m && g.jour.m.id === m.id) g.jour.faite = 1; return { ok: true, exp: e }; // une mission partie est aussitôt remplacée
  }
  function lancer(s, g, m, ids) { // tout est vérifié : l'issue est tirée maintenant, d'un seul dé, et reste secrète jusqu'au rapport
    const x = juger(s, m, ids), u = J.h(), c = (v) => Math.round(v * 1000) / 1000, armes = {}; for (const id of ids) { const o = U.sur(s, id, 'arme'); if (o) armes[id] = [o.famille, o.t]; }
    const e = { id: g.prochain++, m: saine(m), qui: ids, reste: x.d, d: x.d, issue: u < x.grande ? 'grande' : u < x.chances ? 'reussite' : 'echec', graine: J.de(2147483647), gains: chaque(x.gains, c), k: { composants: c(x.k.composants), or: c(x.k.or), noyaux: c(x.k.noyaux) }, xp: chaque(x.xp, c), repos: x.repos, echec: c(x.echec), rencontre: c(x.rencontre), armes };
    if (m.type === 'titan') { const [p, q] = E.titan.coup; e.degats = Math.max(1, Math.round(x.force * (p + (q - p) * J.h()))); for (const id of ids) g.titan.assauts[id] = E.titan.repos; } g.encours.push(e); U.fait(s, 'departs'); const v = vue(e); ev(s, 'guilde:depart', { exp: v }); return v;
  }
  function rappeler(s, id) { // ils rentrent les mains vides, mais tout de suite, et sans être fatigués ; ce qui était unique redevient possible
    const g = etat(s), i = g ? g.encours.findIndex((e) => e.id === id) : -1; if (i < 0) return non('rien'); const e = g.encours[i]; g.encours.splice(i, 1); if (e.m.jour && g.jour.m && g.jour.m.id === e.m.id) g.jour.faite = 0; if (e.m.type === 'titan') for (const q of e.qui) delete g.titan.assauts[q]; return { ok: true, qui: e.qui };
  }
  /* la même mission, avec les mêmes : les gains sont ceux d'aujourd'hui, sans le doublement du jour. Un sauvetage raté se retente ; réussi, il n'y a plus personne à sauver. */
  const encore = (s, g, r) => { const m = r.m; if (m.type === 'siege') return missionSiege(g, m.z); if (m.type === 'titan') return g.titan.sem ? missionTitan(g.titan) : null; if (m.qui && (r.issue !== 'echec' || !aSauver(s, g, m.qui))) return null; return refaite(m); };
  function repartir(s, idRapport) {
    const g = etat(s), r = g && g.rapports.find((x) => x.id === idRapport); if (!r) return non('rien'); if (!r.lu) return non('rapport'); if (r.m.type === 'titan') return assaut(s, r.qui); if (r.m.type === 'siege') return partir(s, 's' + r.m.z, r.qui); const m = encore(s, g, r); if (!m) return non('unique'); const x = refus(s, g, m, r.qui); if (x) return x; m.id = g.prochain++; return { ok: true, exp: lancer(s, g, m, r.qui.slice()) };
  }
  /* La mission la plus sensée à lancer sans réfléchir, avec l'équipe conseillée : celle du jour d'abord, un sauvetage ensuite, puis ce qui rapporte. Et tout le monde dehors d'un seul geste. */
  function meilleure(s) { let b = null; for (const m of tableau(s)) { const ids = conseil(s, m); if (!ids.length) return null; const c = calcul(s, m, ids); if (c.chances < E.espoir.lance) continue; const v = c.chances * (1 + m.diff * 0.25) * (m.jour ? 3 : 1) * (m.qui ? 1.6 : 1) * Math.pow(m.d / 3600, 0.35); if (!b || v > b.v) b = { mission: m, ids, calcul: c, v }; } return b; }
  function toutLancer(s) { const l = [], g = etat(s); if (!g) return non('ferme'); while (g.encours.length < places(s)) { const b = meilleure(s), r = b && partir(s, b.mission, b.ids); if (!r || !r.ok) break; l.push(r.exp); } return l.length ? { ok: true, n: l.length, exps: l } : non(g.encours.length >= places(s) ? 'places' : 'personne'); }

  // ------------------------------------------------------------------ le temps passe, les équipes rentrent
  function chaud(s, g) { const r = Math.floor(pos(g.faits.ardents)), n = s.classe ? Math.min(r, J.ardents.max(s) - s.ardents) : 0; if (n > 0) { s.ardents += n; g.faits.ardents = r - n; ev(s, 'ardent', { n: s.ardents }); } } // les lingots gardés au chaud par la guilde
  function avancer(s, dt) { // appelé à chaque image, et d'un coup après une absence : ne travaille qu'une fois par seconde
    const g = s.guilde; if (!g || !(g.fondee > 0) || !(dt > 0)) return; g._mt = (g._mt || 0) + dt; if (g._mt < 1) return; const d = g._mt, l = g.titan.assauts; g._mt = 0; if (!g._net) relire(s);
    for (const e of g.encours.slice()) { e.reste -= d; if (e.reste <= 0) rentrer(s, g, e, -e.reste); } for (const id in l) if ((l[id] -= d) <= 0) delete l[id]; // d'abord les retours : un assaut parti dimanche soir touche encore le Fléau de sa semaine
    etat(s); leTitan(s, g); chaud(s, g); g.tableauT -= d; if (g.tableauT <= 0) { g.faits.tableaux = 0; neuf(s, g); } // après dix jours, un seul tableau neuf suffit
  }
  function rentrer(s, g, e, trop) { // trop : ce qui s'est écoulé depuis leur retour. Le repos commence, le rapport attend ; rien n'est encore versé
    g.encours = g.encours.filter((x) => x !== e); for (const id of e.qui) if (U.est(s, id)) g.membres[id].rep = Math.max(0, pos((e.repos || {})[id]) - trop);
    const r = { id: e.id, m: e.m, qui: e.qui, d: e.d, issue: e.issue, graine: e.graine, gains: e.gains, k: e.k, xp: e.xp, echec: e.echec, rencontre: e.rencontre, armes: e.armes }, t = g.titan;
    if (e.m.type === 'titan') { const debout = e.m.id === 't' + t.sem && t.pv > 0; r.titan = { degats: e.degats, paliers: 0, franchis: [], abattu: 0 }; if (debout) { t.pv = Math.max(0, t.pv - e.degats); while (t.paliers < E.titan.paliers.length && 1 - t.pv / t.max >= E.titan.paliers[t.paliers].part - 1e-9) r.titan.franchis.push(t.paliers++); r.titan.paliers = r.titan.franchis.length; if (!t.pv) r.titan.abattu = 1; } } // ses blessures restent ; ce qu'elles valent est écrit dans le rapport
    g.rapports.push(r); ev(s, 'guilde:retour', { exp: vue(Object.assign({}, e, { reste: 0 })) });
  }
  const encours = (s) => { const g = etat(s); return g ? g.encours.map(vue) : []; }, rentres = (s) => { const g = etat(s); return g ? g.rapports.filter((r) => !r.lu).map((r) => ({ id: r.id, m: r.m, qui: r.qui.slice(), d: r.d })) : []; };
  const lus = (s) => { const g = etat(s); return g ? g.rapports.filter((r) => r.lu).reverse() : []; }; // les derniers rapports lus, le plus récent d'abord

  // ------------------------------------------------------------------ ouvrir un rapport : c'est là que tout est versé
  function bilan(s, r) { // ce qu'ils rapportent vraiment : toujours pareil pour un même rapport
    const T = E.types[r.m.type], plus = (r.issue === 'grande' && T.plus) || {}, rate = r.issue === 'echec', part = rate ? r.echec : E.issues[r.issue], z = r.m.z, b = r.gains;
    return J.graine(r.graine, () => {
      const v = chaque(b, (x, k) => (k === 'noyaux' || k === 'ardents' ? Math.floor(x * part + J.h()) : k === 'objet' ? 0 : k === 'xp' ? Math.round(x * E.xpIssue[r.issue]) : Math.max(1, Math.round(x * part)))); if (rate) delete v.qui;
      if (plus.noyaux) { const i = Object.keys(b.noyaux || { [z]: 1 })[0]; (v.noyaux || (v.noyaux = {}))[i] = (v.noyaux[i] || 0) + plus.noyaux; } if (plus.eclats) v.eclats = (v.eclats || 0) + plus.eclats * (z + 1);
      let piece = null; if (b.objet && (J.h() < b.objet * part || plus.objet)) { const slot = J.h() < 0.5 ? 'casque' : 'anneau', q = Math.min(F.plafond(s), J.tirage(E.trouvaille[r.m.diff])); piece = { slot, t: Math.min(z + 1, s.chasse.zoneMax), q, plus: 0, runes: F.runes(slot, q, null) }; } return { v, piece, croise: !!plus.rencontre };
    });
  }
  function ouvrir(s, id) {
    const g = etat(s), r = g && g.rapports.find((x) => x.id === id); if (!r) return non('rien'); if (r.lu) return Object.assign({ ok: true, deja: true, rapport: r }, r);
    const ok = r.issue !== 'echec', m = r.m, { v, piece, croise } = bilan(s, r), bonus = r.rencontre; let guilde = ((G.xp.voyage * Math.max(m.d, E.durees[0])) / 3600) * (ok ? 1 : E.issues.echec); r.lu = 1; r.gains = v; r.rencontre = r.trouvaille = null; r.niveaux = {}; r.niv = {}; delete r.k; delete r.echec; ev(s, 'guilde:rapport', { rapport: r });
    if (m.type === 'siege') { if (ok) { while (g.sieges.length <= m.z) g.sieges.push(0); g.sieges[m.z] = 1; guilde += G.xp.siege[m.z]; J.touche(s); ev(s, 'guilde:siege', { z: m.z }); J.appel.gagner(s, J.D.appel.gains.siege, 'siege'); } else U.fait(s, 'siege-' + m.z); }
    if (r.titan) for (const i of r.titan.franchis) { const p = E.titan.paliers[i], x = gainsPalier(s, p); v.eclats = (v.eclats || 0) + x.eclats; if (x.ardents) v.ardents = (v.ardents || 0) + x.ardents; for (const k in x.noyaux || {}) (v.noyaux || (v.noyaux = {}))[k] = (v.noyaux[k] || 0) + x.noyaux[k]; guilde += G.xp.titan[i]; ev(s, 'guilde:titan', { palier: i + 1, part: p.part, id: m.titan }); if (i === E.titan.paliers.length - 1) J.appel.gagner(s, J.D.appel.gains.titan, 'titan'); if (p.trophee) { U.fait(s, 'titans'); U.fait(s, 'trophee-' + m.titan); } }
    if (v.qui) { const c = g.porte.find((x) => x.id === v.qui); if (c) { c.prix = { t: 'rien' }; c.via = 'sauvetage'; } if (c || U.admettre(s, v.qui, 'sauvetage')) r.rencontre = v.qui; else v.eclats = (v.eclats || 0) + E.sauveTrop * (U.rec(v.qui).r + 1); } // déjà devant la porte : il ne demande plus rien ; déjà de la maison : il offre une tournée
    if (v.or) J.gagne(s, v.or); if (v.eclats) s.eclats += v.eclats; for (const k of TABLES) for (const i in v[k] || {}) J.ajoute(s[k], +i, v[k][i]); if (v.porte) U.hater(s, v.porte); if (v.ardents) { g.faits.ardents = pos(g.faits.ardents) + v.ardents; chaud(s, g); }
    if (piece) { r.trouvaille = piece; if (s.objets.length < R.sac) { const o = F.creer(s, piece); s.objets.push(o); r.trouvaille = Object.assign({ id: o.id }, piece); } else { piece.eclats = J.valeurEclats(piece); s.eclats += piece.eclats; } } // plus de place au sac : ses éclats
    const vecu = {}; for (const x of r.qui) { vecu[x] = U.pieces(s, x).map((o) => (o && o.vecu) || 0); const p = Math.round(pos(r.xp[x]) * E.xpIssue[r.issue]), n = U.former(s, x, p); r.xp[x] = p; if (n) { r.niveaux[x] = n; r.niv[x] = U.niveauMembre(s, x); } }
    r.guilde = Math.round(guilde); U.gagner(s, r.guilde); U.finVoyage(s, r); for (const x of r.qui) U.pieces(s, x).forEach((o, i) => { const n = (o && o.vecu) || 0; if (Math.floor(n / 10) > Math.floor(vecu[x][i] / 10)) r.vecu = { id: x, n: Math.floor(n), arme: o.slot === 'arme' ? 1 : 0 }; }); // une pièce vient de passer 10, 20 ou 30 % de vécu : le journal en parle
    if (ok && !m.qui && m.type !== 'siege' && m.type !== 'titan') for (let i = croise ? 6 : 1; i > 0 && !r.rencontre; i--) r.rencontre = U.rencontrer(s, croise ? 1 : bonus, niche(m.z)); // une grande reconnaissance ramène toujours quelqu'un, s'il reste quelqu'un
    g.rapports = g.rapports.filter((x) => x !== r).concat(r); tailler(g, r); const l = g.rapports.filter((x) => x.lu); if (l.length > E.lus) g.rapports = g.rapports.filter((x) => x !== l[0]); return Object.assign({ ok: true, rapport: r }, r);
  }
  function renaitre(s) { // une nouvelle vie : ce qui est en route, ou pas encore lu, vaudra ce que vaut une mission d'aujourd'hui. Sans cela, l'or d'une fin de vie achèterait la suivante
    const g = etat(s); if (!g) return; const der = derniere(s); for (const e of g.encours.concat(g.rapports.filter((r) => !r.lu))) if (e.m.type !== 'titan') e.gains = chaque(gainsDe(s, Object.assign({}, e.m, { z: Math.min(e.m.z, der) }), e.k), (v) => Math.round(v * 1000) / 1000);
  }

  // ------------------------------------------------------------------ le journal : trois à cinq phrases de DATA.voyages, toujours les mêmes pour un même rapport
  const VOYELLE = /^(?:[aeiouœæàâäéèêëîïôöùûü]|y(?![aeiouyéèêàâô]))/i, ARTICLE = /^(?:(le|la|les) |(l)’)/i, DEBUT = /(?:^|[.!?…][ \u00a0]+|«[ \u00a0]?)$/, propre = (t) => t.replace(/'/g, '’').replace(/[ \u00a0]([!?:;»%])/g, NB + '$1').replace(/«[ \u00a0]/g, '«' + NB), maj = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const nomArme = (x) => { const n = J.nomPlan('arme', x[0], x[1]), nom = n.nom.toLowerCase() + ' ' + J.metal(x[1]).de; return n.p ? 'les ' + nom : VOYELLE.test(nom) ? 'l’' + nom : (n.g === 'f' ? 'la ' : 'le ') + nom; };
  /* Pose un mot dans la phrase, avec le petit mot juste avant (lien) : « de » + « Ysolde » donne « d’Ysolde », « de » + « Le Vieil Archiviste » « du Vieil Archiviste », « à » + « le Bois » « au Bois », « que » + « elle » « qu’elle ». */
  function coudre(lien, mot, debut, nom) {
    const l = lien.toLowerCase().replace(/’$/, 'e'), t = ARTICLE.exec(mot), art = t ? (t[1] || 'l').toLowerCase() : '', reste = t ? mot.slice(t[0].length) : mot, plein = t ? (art === 'l' ? 'l’' : art + ' ') + reste : mot, fini = (x) => (lien[0] === lien[0].toLowerCase() ? x : maj(x));
    if (!lien) return debut && (t || !nom) ? maj(plein) : plein; if (t && /^l[ea]s?$/.test(l)) return fini(plein); if (art === 'le' || art === 'les') { if (l === 'de') return fini((art === 'le' ? 'du ' : 'des ') + reste); if (l === 'à') return fini((art === 'le' ? 'au ' : 'aux ') + reste); }
    if (l === 'si' ? /^ils?$/i.test(mot) : (/e$/.test(l) || l === 'la') && VOYELLE.test(plein)) return fini(l.slice(0, -1) + '’' + plein); return fini(l + ' ' + plein);
  }
  function accorder(t, x, y, lieu, n, armes) { // x, y : les fiches de {a} et de {b}
    const il = (r) => (r.f ? 'elle' : 'il'), lui = (r) => (r.f ? 'elle' : 'lui'), b = y || x, mot = { a: () => court(x.id), b: () => court(b.id), il: () => il(x), il2: () => il(b), lui: () => lui(x), lui2: () => lui(b), lieu: () => lieu, arme: () => (armes[x.id] ? nomArme(armes[x.id]) : 'son arme'), n: () => String(n) };
    t = t.replace(/\{e(2?)\}/g, (_, k) => ((k ? b : x).f ? 'e' : '')); const re = /(^|[^\p{L}])(?:(jusque|lorsque|puisque|quoique|parce que|que|qu’|de|d’|si|à|le|la|les|l’)[ \u00a0]?)?\{(\p{L}+2?)\}/giu; let sortie = '', i = 0;
    for (let m; (m = re.exec(t)); ) { const k = m[3].toLowerCase(), debut = DEBUT.test((sortie += t.slice(i, m.index) + m[1])); sortie += coudre(m[2] || '', mot[k] ? mot[k]() : '', debut || m[3][0] !== k[0], k === 'a' || k === 'b'); i = re.lastIndex; } return propre(sortie + t.slice(i));
  }
  function ecrire(r) { // les phrases d'un rapport, dans l'ordre où elles se lisent : { brut, t }. Ne regarde que le rapport : il se relit dans dix ans pareil
    const V = D.voyages, m = r.m, gens = liste(r.qui).map((id) => U.rec(id)).filter(Boolean), armes = r.armes || {}, B = E.journal, seul = gens.length < 2; if (!V || !m || !gens.length) return [];
    return J.graine(pos(r.graine) + 7919 * pos(r.plume), () => {
      const page = [], cites = {}, pris = {}, dits = new Set(), arme = (t) => /\{arme\}/i.test(t), moins = (l) => { const k = Math.min(...l.map((x) => cites[x.id] || 0)); return J.parmi(l.filter((x) => (cites[x.id] || 0) === k)); }; // d'abord ceux dont on n'a pas encore parlé
      const choix = (phrases, l) => liste(phrases).filter((t) => typeof t === 'string' && !dits.has(t) && !(seul && /\{(?:b|il2|lui2|e2)\}/i.test(t)) && (!arme(t) || l.some((x) => armes[x.id]))); // {b} demande quelqu'un d'autre, {arme} une arme
      const dire = (phrases, place, l, n) => {
        l = l || gens; const c = choix(phrases, l); if (!c.length) return false; const t = J.parmi(c), x = moins(arme(t) ? l.filter((z) => armes[z.id]) : l), y = seul ? null : moins(gens.filter((z) => z !== x)); dits.add(t);
        if (/\{(?:a|il|lui|e|arme)\}/i.test(t)) cites[x.id] = (cites[x.id] || 0) + 1; if (y && /\{(?:b|il2|lui2|e2)\}/i.test(t)) cites[y.id] = (cites[y.id] || 0) + 1; page.push({ place: place + page.length / 100, brut: t, t: accorder(t, x, y, E.lieux[niche(m.z)], n === undefined ? 3 + J.de(38) : n, armes) }); return true;
      };
      const de = { espece: (x) => liste((V.espece || {})[x.e]).concat(liste((V.espece || {})['g:' + x.g])), trait: (x) => liste(x.t).flatMap((c) => liste((V.trait || {})[c])), role: (x) => liste((V.role || {})[x.role]) };
      const portrait = () => { // ce que les présents ont de particulier : leur espèce, leur caractère, leur rôle, leur entente, leur solitude
        const c = Object.keys(de).map((k) => [k, gens.filter((x) => choix(de[k](x), [x]).length)]).filter((o) => o[1].length), k = seul ? 'seul' : 'duo'; if (choix(V[k], gens).length) c.push([k, null]); if (!c.length) return false;
        const [sorte, qui] = c[J.tirage(c.map((o) => B[o[0]] * (pris[o[0]] ? 0.3 : 1)))]; pris[sorte] = 1; if (!qui) return dire(V[sorte], 3); const x = moins(qui); return dire(de[sorte](x), 3, [x]);
      };
      const lieu = () => dire((V.lieu || {})[niche(m.z)], 0), genre = () => dire((V.type || {})[m.type], 2), faits = (r.trouvaille ? 1 : 0) + (r.rencontre && !m.qui ? 1 : 0), long = Math.max(3 + J.tirage(B.longueur), 3 + faits), debout = m.type === 'titan' && !(r.titan && r.titan.abattu);
      if (debout) dire((V.type || {}).titan, 9); else dire(V[m.type === 'titan' ? 'grande' : r.issue], 9); /* la chute ; un Fléau encore debout n'est pas une victoire */ portrait(); if (r.trouvaille) dire(V.trouvaille, 5); if (r.rencontre && !m.qui) dire(V.rencontre, 6); if (J.h() < 0.5 ? !lieu() : !genre()) if (!genre()) lieu();
      const l = [[B.lieu, lieu], [B.type, genre], [B.portrait, portrait]], monte = gens.filter((x) => (r.niv || {})[x.id]), use = r.vecu && gens.find((x) => x.id === r.vecu.id); if (page.some((x) => x.place < 1)) l.shift(); else if (page.some((x) => x.place < 3)) l.splice(1, 1);
      if (monte.length) l.push([B.niveau, () => { const x = J.parmi(monte); return dire(V.niveau, 7, [x], r.niv[x.id]); }]); if (use) l.push([B.vecu, () => dire(liste(V.vecu).filter((t) => r.vecu.arme || !arme(t)), 7, [use], r.vecu.n)]);
      while (page.length < long && l.length) { const i = J.tirage(l.map((x) => x[0])), x = l[i]; if (!x[1]() || x[1] !== portrait) l.splice(i, 1); } return page.sort((x, y) => x.place - y.place).slice(0, 5);
    });
  }
  const journal = (s, r) => (r && r.m ? ecrire(r).map((x) => x.t) : r && r.rapport ? journal(s, r.rapport) : []);
  function tailler(g, r) { // la plume : la première version du journal qui ne répète rien des derniers rapports lus
    const vus = new Set(); for (const x of g.rapports) if (x.lu && x !== r) for (const l of ecrire(x)) vus.add(l.brut); let b = 0, mieux = 99; for (let i = 0; i < 24 && mieux; i++) { r.plume = i; const n = ecrire(r).reduce((k, l) => k + vus.has(l.brut), 0); if (n < mieux) { mieux = n; b = i; } } r.plume = b;
  }

  J.missions = {
    titre, ligne, tableau, jour, renouveler, prixRenouveler, siege, sieges, titan, calcul, calculAssaut, conseil, peut, partir, assaut, repartir, rappeler, meilleure, toutLancer, avancer, encours, places, rentres, lus, ouvrir, journal, renaitre, relire,
    encore: (s, idRapport) => { const g = etat(s), r = g && g.rapports.find((x) => x.id === idRapport); return r ? encore(s, g, r) : null; }, // la mission que « Repartir » relancerait, ou rien
    banniere, trouver: (s, id) => { const g = etat(s); return g ? trouver(s, g, id) : null; }, // banniere(s, z) : 1,1 dans une zone dont le siège est gagné : composants et noyaux, partout
    semaine: (s) => semaine(numJour(s)), estime,
  };
})(typeof window !== 'undefined' ? window : globalThis);
