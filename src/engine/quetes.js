/* Moteur, les quêtes de légende : un Légendaire ou un Divin ne se donne pas, il se mérite. L'Appel, son énigme ou des lauriers ouvrent sa quête ; une épreuve, une pièce forgée pour lui, un duel contre lui, et il entre. Textes et nombres : src/data/quetes.js ; contrat : docs/GUILDE.md, section 15.
   s.guilde.quetes[id] = { o : ouverte (ms) ; v : par quoi ; z : la zone dont il a la force, fixée à l'ouverture ; a : acte (0 l'épreuve, 1 l'offrande, 2 le duel) ; c : [fait, dernier relevé] par condition ; p : la pièce reçue ; k : sa cicatrice ; n : duels perdus ; g : son nom déjà regravé ; neuf : pas encore regardée }
   Une épreuve compte ce qui se fait depuis l'ouverture : on ajoute ce qui a bougé entre deux relevés, si bien qu'une renaissance n'efface rien. */
(function (root) {
  'use strict';
  const J = root.Jeu, D = J.D, R = J.R, U = J.guilde, A = J.appel, DQ = D.quetes, ev = J.ev, Q = (J.quetes = {}), a = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const non = (raison, plus) => Object.assign({ ok: false, raison }, plus), rec = U.rec, C = U.CONDITIONS, toutes = (s) => s.guilde.quetes, fiche = (s, id) => (a(toutes(s), id) ? toutes(s)[id] : null), PLEIN = D.appel.grave.max;

  // ------------------------------------------------------------------ ce que disent les données
  Q.def = (id) => (a(DQ.legendes, id) ? DQ.legendes[id] : null);
  Q.demande = (id) => !!Q.def(id) && !!rec(id); // celui-là ne vient pas sans quête
  Q.fiche = fiche; Q.ouverte = (s, id) => !!fiche(s, id); Q.ids = () => Object.keys(DQ.legendes).filter(rec);
  const CUMUL = new Set('forge forgeFam forgeSlot forgeQ forgeMetal normales frappes renforts renfortsRates fondus vendus tues exploits defaites parades duels livraisons pioche expe expeZone expeType echecs seul econduits voeux titans ombres jours gardien gardiens etincelles longs dormir gestes appels'.split(' ')); // ce qui se compte depuis l'ouverture ; le reste est un état : vrai une fois, c'est acquis
  /* « tues 400 | heure 0 4 » : quatre cents monstres, mais seulement entre minuit et quatre heures */
  const nu = (x) => (/^-?\d+(\.\d+)?$/.test(x) ? +x : x), lire = (t) => t.split('|').map((x) => x.trim().split(/\s+/).map(nu)), lues = {}, conditions = (id) => lues[id] || (lues[id] = Q.def(id).si.map((t) => { const [si, quand] = lire(t); return { cle: si[0], x: si.slice(1), quand: quand || null }; }));
  const HEURE = (h) => (h % 24 === 0 ? 'minuit' : h === 12 ? 'midi' : `${h} h`);
  Q.QUAND = {
    heure: { n: (s, x, y) => C.heure.n(s, x, y), texte: (x, y) => `entre ${HEURE(x)} et ${HEURE(y)}` },
    arme: { n: (s, f) => { const st = J.stats(s); return st.armee && st.famille === f; }, texte: (f) => ({ lame: 'une épée à la main', masse: 'un marteau à la main', lance: 'une lance à la main', jumelles: 'des dagues aux mains' })[f] },
    seul: { n: (s) => !s.equipe.length && !s.guilde.ombres.garde, texte: () => 'sans aucun compagnon' },
    sans: { n: (s, x) => !s.porte[x], texte: (x) => ({ arme: 'à mains nues', armure: 'sans armure', casque: 'tête nue', anneau: 'sans anneau' })[x] },
    zone: { n: (s, z) => s.chasse.zone === z, texte: (z) => ['à la Carrière', 'au Bois des Crocs', 'dans les Galeries', 'aux Ruines de Vaur', 'à la Forteresse', 'au Nid'][z] },
    lune: { n: (s) => C.lune.n(s), texte: () => 'à la pleine lune' },
  };
  const but = (c) => C[c.cle].but(...c.x), mesure = (s, c) => C[c.cle].n(s, ...c.x), maintenant = (s, c) => !c.quand || !!Q.QUAND[c.quand[0]].n(s, ...c.quand.slice(1));
  Q.texte = (c) => J.fr(C[c.cle].texte(...c.x) + (c.quand ? `, ${Q.QUAND[c.quand[0]].texte(...c.quand.slice(1))}` : ''));
  Q.conditions = (s, id) => { const q = fiche(s, id); return conditions(id).map((c, i) => { const b = but(c), n = !q ? 0 : q.a > 0 ? b : Math.min(b, Math.floor(q.c[i][0] + 1e-9)); return { texte: Q.texte(c), n, but: b, ok: n >= b, quand: !!c.quand, la: !!c.quand && maintenant(s, c) }; }); };

  // ------------------------------------------------------------------ ouvrir
  /* sa force : celle du gardien de cette zone. Jamais sous sa zone à lui, et à la hauteur de celui qui l'appelle ; fixée ce jour-là, on peut donc la dépasser */
  Q.zone = (s, id) => { const r = rec(id), F = DQ.zone; return Math.max(F.moins[r.r - 4], Math.min(F.plus, r.z), s.chasse.zoneMax, (s.chasse.record || 0) - 1); };
  Q.ouvrir = (s, id, via) => {
    if (!U.fondee(s) || !Q.demande(id) || U.est(s, id) || fiche(s, id)) return false; const g = s.guilde;
    toutes(s)[id] = { o: Math.max(1, s.vu), v: via, z: Q.zone(s, id), a: 0, c: conditions(id).map((c) => [0, CUMUL.has(c.cle) ? mesure(s, c) : 0]), p: null, k: 0, n: 0, g: 0, neuf: 1 };
    g.file = g.file.filter((x) => x !== id); g.porte = g.porte.filter((x) => x.id !== id); g.vus[id] = 1; ev(s, 'quete:ouverte', { id, via }); return true;
  };
  Q.enigmes = (s) => Object.values(toutes(s)).filter((q) => q.v === 'enigme').length; // celles que leur énigme a ouvertes
  Q.pretes = (s) => s.guilde.file.filter(Q.demande); // leur énigme est résolue, leur quête pas encore ouverte : son tour viendra, ou le joueur l'ouvre lui-même
  Q.repondre = (s, id) => (Q.pretes(s).includes(id) && Q.ouvrir(s, id, 'enigme') ? { ok: true, id } : non('rien'));
  /* l'Appel le tire encore avant qu'il ne soit là : son nom est regravé d'avance, et le duel sera un peu moins dur. Faux : il ne peut pas l'être davantage */
  Q.regraver = (s, id) => { const q = fiche(s, id); if (!q || q.g >= PLEIN) return false; q.g++; return true; };

  // ------------------------------------------------------------------ l'épreuve
  /* absent : les secondes d'une absence. La chasse continue avec la même arme, au même endroit ; pour une heure du jour, on compte la part de l'absence qui y tombait */
  const part = (s, c, absent) => {
    if (!c.quand) return 1; if (!absent || c.quand[0] !== 'heure') return maintenant(s, c) ? 1 : 0; const t = Math.min(absent, R.absence.max + 7200 * J.arb(s, 'veille')), n = Math.max(1, Math.round(t / 600)), [x, y] = c.quand.slice(1); let l = 0;
    for (let i = 0; i < n; i++) { const h = new Date(s.vu - (absent - (t * (i + 0.5)) / n) * 1000).getHours(); if (x <= y ? h >= x && h < y : h >= x || h < y) l++; } return l / n;
  };
  Q.suivre = (s, absent) => {
    if (!s.guilde.fondee) return; for (const id in toutes(s)) {
      const q = toutes(s)[id]; if (q.a) continue; let ok = true; conditions(id).forEach((c, i) => {
        const x = q.c[i], b = but(c); if (x[0] < b) { const n = mesure(s, c); if (CUMUL.has(c.cle)) { if (n > x[1]) x[0] = Math.min(b, x[0] + (n - x[1]) * part(s, c, absent)); x[1] = n; } else if (n > x[0] && maintenant(s, c)) x[0] = Math.min(b, n); } if (x[0] < b - 1e-9) ok = false; });
      if (ok) { q.a = 1; q.neuf = 1; ev(s, 'quete:acte', { id, acte: 1 }); }
    }
  };

  /* Une épreuve ouverte du temps où l'on frappait en rythme : ces conditions-là comptaient des frappes parfaites. Elles en comptent d'autres, et la part déjà faite reste faite. */
  const AVANT = { athena: { 0: 40 }, apollon: { 0: 700, 1: 20 }, hyperion: { 1: 350 }, themis: { 2: 25 }, chiron: { 0: 12 }, orphee: { 0: 300 }, sphinge: { 0: 14 }, arachne: { 0: 15 }, volund: { 1: 10 }, vainamoinen: { 0: 350 }, fenetre: { 0: 60 }, nali: { 0: 15 }, 'peut-etre': { 1: 250 } };
  Q.convertir = (s) => { // avant la relecture, qui borne aux nouveaux nombres : le compteur de départ, vidé, y est repris
    const l = s.guilde && s.guilde.quetes; if (!l || typeof l !== 'object') return;
    for (const id in AVANT) { const q = a(l, id) ? l[id] : null; if (q && !q.a && Array.isArray(q.c)) for (const i in AVANT[id]) { const x = q.c[i]; if (Array.isArray(x)) q.c[i] = [but(conditions(id)[i]) * Math.min(1, (+x[0] || 0) / AVANT[id][i]), null]; } }
  };

  // ------------------------------------------------------------------ l'offrande : une pièce forgée pour lui
  Q.offrande = (s, id) => { const q = fiche(s, id), r = rec(id), d = Q.def(id), z = q ? q.z : Q.zone(s, id), slot = d.piece[0], k = r.r - 4; return { slot, famille: slot === 'arme' ? r.fam : undefined, t: Math.max(0, z - DQ.offrande.metal[k]), q: Math.min(DQ.offrande.qualite[k], J.forge.plafond(s)), nom: d.piece[1] }; };
  const oeuvre = (o) => !!o.nom || o.q >= 5;
  Q.pieces = (s, id) => { const p = Q.offrande(s, id); return s.objets.filter((o) => o.slot === p.slot && (p.slot !== 'arme' || o.famille === p.famille) && o.t >= p.t && o.q >= p.q && J.libre(s, o) && !(s.grave && s.grave.id === o.id)).sort((x, y) => oeuvre(x) - oeuvre(y) || x.q - y.q || x.t - y.t || x.plus - y.plus); }; // la moins précieuse d'abord
  Q.offrir = (s, id, idObjet) => {
    const q = fiche(s, id); if (!q || q.a !== 1) return non('rien'); const l = Q.pieces(s, id), o = idObjet == null ? l[0] : l.find((x) => x.id === idObjet); if (!o) return non('prix'); if (oeuvre(o) && idObjet == null) return non('oeuvre');
    s.objets = s.objets.filter((x) => x !== o); J.gemmes.rendre(s, o); if (!o.nom) o.nom = J.fr(Q.def(id).piece[1]); o.neuf = false; q.p = o; q.a = 2; q.neuf = 0; ev(s, 'quete:acte', { id, acte: 2, objet: o }); return { ok: true, objet: o };
  };

  // ------------------------------------------------------------------ le duel
  /* un coup s'écrit comme il se frappe : « n..n » deux temps, un signe tous les cinquièmes de seconde ; n normal, l lourd, s dans le noir, f une feinte */
  const GENRE = { n: 'normal', l: 'lourd', s: 'sombre', f: 'feinte' };
  Q.coup = (t) => { const [nom, r] = t.split(' : '), temps = [], genres = []; [...r.trim()].forEach((x, i) => { if (GENRE[x]) { temps.push(i * 0.2); genres.push(GENRE[x]); } }); const n = genres.filter((g) => g !== 'feinte').length, l = genres.includes('lourd'); return { nom: J.fr(nom), avertit: l ? 1.5 : genres[0] === 'sombre' ? 1.2 : 1.05, temps, genres, mult: DQ.duel.coup[Math.min(n, DQ.duel.coup.length) - 1] * (l ? 1.25 : 1) }; };
  const coups = {};
  Q.adversaire = (s, id) => {
    const q = fiche(s, id), r = rec(id), d = Q.def(id), z = q ? q.z : Q.zone(s, id), X = DQ.duel, k = r.r - 4, f = J.force(z, 9), regle = DQ.regles[d.regle] || {}, corps = X.roles[r.role];
    return Object.assign({ id, pv: f.pv * R.boss.pv * X.pv[k] * corps[0], atk: f.atk * R.boss.atk * X.atk[k] * corps[1], def: f.atk * 6 * X.def, periode: X.periode[r.fam], garde: X.garde[k], coups: coups[id] || (coups[id] = d.coups.map(Q.coup)), faille: d.faille || null, cicatrice: q ? Math.min(X.cicatriceMax, q.k + X.regrave * q.g) : 0 }, regle.effet);
  };
  Q.duelliste = (s, id) => ({ id, nom: rec(id).nom, famille: rec(id).fam, g: rec(id).f ? 'f' : 'm', legende: 1 });
  Q.pret = (s, id) => J.combat.pretLegende(s, id);
  Q.defier = (s, id) => { const q = fiche(s, id); if (!q || q.a !== 2) return non('rien'); if (!s.chasse.ouverte) return non('ferme'); q.neuf = 0; return J.combat.defierLegende(s, id); };
  Q.gagne = (s, id) => {
    const q = fiche(s, id); if (!q) return; delete toutes(s)[id]; U.fait(s, 'legendes'); s.compteurs.duels++; const m = U.entrer(s, id, 'quete', q.p ? [q.p] : []); m.copies = Math.min(PLEIN, q.g); m.ap = q.v === 'enigme' ? 0 : 1; const g = { oboles: A.gagner(s, D.appel.gains.legende[rec(id).r - 4], 'legende'), renom: DQ.duel.renom[rec(id).r - 4] * (1 + q.z) }; s.renom += g.renom;
    J.touche(s); ev(s, 'quete:gagnee', { id, gains: g }); return g;
  };
  Q.perdu = (s, id, part) => { const q = fiche(s, id); if (!q) return 0; q.n++; q.k = Math.min(DQ.duel.trace[1], q.k + DQ.duel.trace[0] * part); return q.k; }; // chaque duel perdu laisse une trace : le suivant est un peu plus court

  // ------------------------------------------------------------------ ce que l'écran demande
  const poids = (s, q, id) => (q.a === 2 ? 3 : q.a === 1 ? 2 : 0) + (q.a === 1 && Q.pieces(s, id).length ? 2 : 0);
  Q.liste = (s) => Object.keys(toutes(s)).filter((id) => rec(id)).map((id) => ({ id, q: toutes(s)[id], p: poids(s, toutes(s)[id], id) })).sort((x, y) => y.p - x.p || rec(y.id).r - rec(x.id).r || x.q.o - y.q.o).map((x) => x.id);
  Q.nb = (s) => Object.keys(toutes(s)).length;
  Q.avance = (s, id) => { const q = fiche(s, id); if (!q) return 0; if (q.a) return q.a / 3; const l = Q.conditions(s, id); return l.reduce((n, c) => n + c.n / c.but, 0) / l.length / 3; }; // de 0 à 1, toute la quête
  Q.pastille = (s) => { let n = 0; for (const id in toutes(s)) { const q = toutes(s)[id]; if (q.neuf || (q.a === 1 && Q.pieces(s, id).some((o) => !oeuvre(o))) || (q.a === 2 && !q.n)) n++; } return n; };
  Q.vue = (s, id) => { const q = fiche(s, id); if (q) q.neuf = 0; };

  // ------------------------------------------------------------------ sauvegarde : appelé par J.guilde.relire, les membres déjà remis d'aplomb. piece : le contrôle d'une pièce
  Q.relire = (s, piece) => {
    const objet = (x) => !!x && typeof x === 'object' && !Array.isArray(x), fini = (x, d, min, max) => J.borne(typeof x === 'number' && isFinite(x) ? x : d, min, max), ent = (x, d, min, max) => Math.floor(fini(x, d, min, max)), g = s.guilde, l = objet(g.quetes) ? g.quetes : {}, r = (g.quetes = {});
    for (const id of Object.keys(l)) {
      const q = l[id]; if (!objet(q)) continue; const p = q.p ? piece(q.p) : null; if (!Q.demande(id) || U.est(s, id) || !g.fondee) { if (p) s.objets.push(p); continue; } // il est déjà là, ou plus personne ne le connaît : la pièce revient au sac
      const acte = ent(q.a, 0, 0, 2); r[id] = { o: fini(q.o, s.vu, 1, 1e15), v: ['appel', 'enigme', 'lauriers'].includes(q.v) ? q.v : 'appel', z: ent(q.z, Q.zone(s, id), 0, 999), a: acte === 2 && !p ? 1 : acte, c: conditions(id).map((c, i) => { const x = Array.isArray(q.c) && Array.isArray(q.c[i]) ? q.c[i] : [0, null]; return [fini(x[0], 0, 0, but(c)), fini(x[1], CUMUL.has(c.cle) ? mesure(s, c) : 0, 0, 1e15)]; }), p: acte === 2 ? p : null, k: fini(q.k, 0, 0, DQ.duel.trace[1]), n: ent(q.n, 0, 0, 1e6), g: ent(q.g, 0, 0, PLEIN), neuf: q.neuf ? 1 : 0 };
      if (p && acte !== 2) s.objets.push(p);
    }
    g.file = g.file.filter((id) => !a(r, id)); // une partie d'avant les quêtes : ceux qui étaient en route ouvriront la leur ; ceux qui attendent déjà à la porte entrent comme promis
  };
})(typeof window !== 'undefined' ? window : globalThis);
