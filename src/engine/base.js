/* Moteur, socle : hasard, état d'une partie, statistiques. Aucun accès à la page : tout se teste avec Node.
   Règle : les champs qui commencent par « _ » vivent en mémoire et ne sont jamais sauvegardés. */
(function (root) {
  'use strict';
  const D = root.DATA, R = D.regles;
  const J = (root.Jeu = { D, R });

  // ------------------------------------------------------------------ outils
  J.borne = (x, a, b) => (x < a ? a : x > b ? b : x);
  J.rng = (graine) => () => {
    graine = (graine + 0x6d2b79f5) | 0;
    let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let hasard = Math.random;
  J.semer = (g) => { hasard = typeof g === 'function' ? g : g === undefined ? Math.random : J.rng(g); };
  J.h = () => hasard();
  J.graine = (g, f) => { const av = hasard; hasard = J.rng(g); try { return f(); } finally { hasard = av; } }; // un calcul à part, sans toucher au hasard de la partie
  J.de = (n) => Math.floor(hasard() * n);
  J.parmi = (l) => l[Math.floor(hasard() * l.length)];
  J.tirage = (poids) => { // indice tiré selon des poids
    let s = 0; for (const p of poids) s += p;
    let r = hasard() * s;
    for (let i = 0; i < poids.length; i++) { r -= poids[i]; if (r < 0) return i; }
    return poids.length - 1;
  };
  J.lire = (l, i) => l[i] || 0;
  J.ajoute = (l, i, n) => { while (l.length <= i) l.push(0); l[i] += n; if (l[i] < 1e-9) l[i] = 0; return l[i]; };
  J.ev = (s, type, d) => { if (s._muet) return null; const e = Object.assign({ type }, d); (s._ev || (s._ev = [])).push(e); if (s._ev.length > 400) s._ev.splice(0, 200); return e; };
  J.evenements = (s) => { const l = s._ev || []; s._ev = []; return l; };
  J.touche = (s) => { s._st = null; s._prix = null; }; // à appeler quand l'équipement ou un bonus change

  // ------------------------------------------------------------------ état neuf
  const zeros = (n) => Array(n).fill(0);
  J.nouvelle = (maintenant) => ({
    v: 2, cree: maintenant || 0, vu: maintenant || 0, joue: 0, vie: 1,
    or: 0, eclats: 0, braises: 0, braisesTotal: 0,
    minerai: zeros(6), composants: zeros(6), noyaux: zeros(6), mineurs: zeros(6),
    etablis: [], exceptions: [], auto: J.auto.neuf(), // src/engine/auto.js
    plans: { arme0: 1, armure0: 1 }, gemmes: J.gemmes.neuves(), emblemes: {}, contrats: { j: 0, l: [], prime: 0, n: 0 }, familles: { lame: 1 }, maitrise: {},
    objets: [], prochain: 1, porte: Object.fromEntries(D.corps.map((k) => [k, null])),
    xp: 0, forges: 0, parQualite: zeros(6), enclume: null, grave: null, dernierPlan: { slot: 'arme', famille: 'lame', t: 0 },
    ardents: 0, ardentT: 0, guigne: 0, coups: 0, classe: false,
    dette: { etabli: false, comptoir: false, atelier: false },
    chasse: { zone: 0, etape: 1, zoneMax: 0, sommet: [1], boss: [], cicatrices: [], bloque: null, ouverte: false, recettes: 0 },
    clients: {}, equipe: [], commandes: [], commandeT: 0, livraisons: 0, vogue: 0, // clients[id] = { n, arme, armure } ; arme et armure ne servent que tant qu'il n'est pas de la guilde
    guilde: { // docs/GUILDE.md, section 2
      fondee: 0, nom: '', blason: [0, 0, 0, 1], xp: 0, membres: {}, porte: [], porteT: 0, file: [], fileT: 0, econduits: {}, vus: {}, indices: {}, tableau: [], tableauT: 0, jour: { j: 0, faite: 0, m: null },
      encours: [], rapports: [], prochain: 1, sieges: [], titan: { sem: 0, id: '', pv: 0, max: 0, paliers: 0, assauts: {} }, groupes: {}, faits: {},
      appel: { ouvert: 0, oboles: 0, n: 0, u: 0, l: 0, d: 0, gu: 0, gl: 0, gd: 0, lauriers: 0, jour: 0, ech: 0, echJ: 0 }, ombres: { l: {}, file: [], garde: '' }, quetes: {}, // src/engine/quetes.js ; src/engine/ombres.js ; src/engine/appel.js : u, l et d, appels depuis le dernier Unique, le dernier Légendaire, le dernier Divin ; gu, gl et gd, le prochain sera à l'honneur
    },
    batiments: {}, renom: 0, rang: { vaincus: {}, ligue: 0, essais: {}, suite: 0 }, avantPostes: [],
    arbre: {}, oeuvre: { points: 0, niveau: 0, verse: [] },
    histoire: { faits: {}, file: [] }, titres: {}, livre: {}, visite: { t: 150, file: [] }, bonus: {}, noms: {}, // noms[id] : le nom que le joueur a donné à ce personnage (src/engine/noms.js)
    options: { venteAuto: -1, techniqueAuto: true, sort: true },
    compteurs: { tues: 0, frappes: 0, renforts: 0, renfortsRates: 0, parades: 0, paradesParfaites: 0, defaites: 0, vendus: 0, fondus: 0, orGagne: 0, expeditions: 0, duels: 0, pioche: 0, visites: 0, orAtelier: 0, orChasse: 0, ombres: 0, orMain: 0, orCommandes: 0 },
  });

  // ------------------------------------------------------------------ objets
  J.metal = (t) => {
    if (t < D.metaux.length) return D.metaux[t];
    const i = 6 + ((t - 6) % (D.metaux.length - 6)), m = D.metaux[i], n = 1 + Math.floor((t - 6) / (D.metaux.length - 6));
    const ro = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] || String(n);
    return { id: m.id, nom: m.nom + ' ' + ro, de: m.de + ' ' + ro };
  };
  J.zone = (z) => { // au-delà des six zones : les paliers du Puits
    if (z < D.zones.length) return D.zones[z];
    const b = D.zones[z % D.zones.length], n = z - D.zones.length + 1;
    return { id: 'puits', palier: n, theme: b.id, nom: `${D.puits.nom}, palier ${n}`, de: D.puits.de, mobs: b.mobs, boss: b.boss, composant: D.puits.composant, noyau: D.puits.noyau, texte: D.puits.texte };
  };
  J.cle = (slot, famille, t) => (slot === 'arme' ? famille : slot) + t;
  J.base = (slot, t) => { const b = D.emplacements[slot].base; return t < b.length ? b[t] : b[b.length - 1] * Math.pow(R.croissanceMetal, t - b.length + 1); };
  J.etoiles = (s, cle) => { const n = s.maitrise[cle] || 0; let k = 0; while (k < R.maitrise.length && n >= R.maitrise[k]) k++; return k; };
  J.stat = (s, o) => J.base(o.slot, o.t) * R.qualite[o.q] * (1 + R.plusStat * o.plus) * (1 + R.maitriseStat * J.etoiles(s, J.cle(o.slot, o.famille, o.t))) * (1 + 0.01 * (o.vecu || 0)) * (o.emb ? J.creuset.force(o) : 1); // vecu : ce qu'elle a vécu au dos d'un membre de la guilde, 30 au plus
  J.objet = (s, id) => (id === null || id === undefined ? null : s.objets.find((o) => o.id === id) || null);
  J.portes = (s) => D.corps.map((k) => J.objet(s, s.porte[k])).filter(Boolean);
  J.nomPlan = (slot, famille, t) => { const l = D.noms[slot === 'arme' ? famille : slot], n = l[t < l.length ? t : [5, 2, 4, 3][(t - 6) % 4]]; return { nom: n[0], g: n[1], p: !!n[2], complet: `${n[0]} ${J.metal(t).de}` }; };
  J.nomObjet = (o) => (o.emb && D.emblemes[o.emb] ? D.emblemes[o.emb].nom : o.nom ? o.nom : J.nomPlan(o.slot, o.famille, o.t).complet);
  J.valeurEclats = (o) => (o.t + 1) * R.eclatsQ[o.q];
  J.jour = (s) => 1 + Math.max(0, Math.floor((s.vu - s.cree) / 86400000)); // l'horloge du téléphone peut reculer

  // ------------------------------------------------------------------ niveaux et bonus
  J.niveau = (s) => 1 + Math.floor(Math.sqrt(s.xp / R.xpNiveau));
  J.xpDuNiveau = (n) => (n - 1) * (n - 1) * R.xpNiveau;
  J.bat = (s, k) => s.batiments[k] || 0;
  J.arb = (s, k) => s.arbre[k] || 0;
  J.cran = (s, id) => { const c = s.clients[id]; if (!c) return 0; let k = 0; while (k < R.confiance.length && c.n >= R.confiance[k]) k++; return k; };
  J.faveur = (s, type) => { let v = 0; for (const id in s.clients) { const f = D.clients[id].faveur; if (f.id === type) v += f.v * J.cran(s, id); } return v + (J.guilde ? J.guilde.bienfait(s, type) : 0); }; // les clients qui ont confiance, et les bienfaits des Divins
  J.nbTitres = (s) => Object.keys(s.titres).length;
  J.talent = (s) => Math.floor((J.niveau(s) - 1) * R.talentNiveau + J.bat(s, 'fourneau') * 4 + (s.classe ? R.talentClasse : 0) + J.arb(s, 'oeil') * 6 + J.nbTitres(s) + Object.keys(s.livre).length * 0.25 + J.faveur(s, 'talent'));
  J.oeuvreMult = (s) => { let m = 1, n = 0, besoin = R.lignee.palier[0]; for (; n < s.oeuvre.niveau; n++) { m *= 1 + besoin * R.lignee.oeuvreParPoint; besoin *= R.lignee.palier[1]; } return m * (1 + s.oeuvre.points * R.lignee.oeuvreParPoint); };
  J.oeuvreBesoin = (s) => R.lignee.palier[0] * Math.pow(R.lignee.palier[1], s.oeuvre.niveau);
  J.multStats = (s) => Math.pow(1.06, J.bat(s, 'garnison')) * (s.classe ? R.heros.classe : 1) * Math.pow(1.1, J.arb(s, 'poigne')) * J.oeuvreMult(s) * (1 + 0.005 * J.nbTitres(s)) * J.creuset.bonus(s);

  // ------------------------------------------------------------------ statistiques du héros
  J.runeValeur = (r) => D.runes[r.id].v[r.rang - 1];
  J.stats = (s) => {
    if (s._st) return s._st;
    let m = J.multStats(s); const run = {}, dons = {}, eq = {}, plus = (k, v) => { run[k] = k === 'foudre' && run[k] ? Math.min(run[k], v) - 1 : (run[k] || 0) + v; }; // la foudre tombe tous les n coups : deux sources la rapprochent d'un coup
    let atk = R.heros.atk, def = 0, pv = R.heros.pv; const pieces = [];
    for (const k of D.corps) {
      const o = J.objet(s, s.porte[k]); eq[k] = o; if (!o) continue; pieces.push(o);
      const v = J.stat(s, o), st = D.emplacements[k].stat;
      if (st === 'atk') atk += v; else if (st === 'def') { def += v; pv += R.heros.pvParDef * v; } else pv += v;
      for (const r of o.runes || []) plus(r.id, J.runeValeur(r));
      if (o.don) dons[o.don] = 1;
      if (o.emb) { const p = D.emblemes[o.emb].passif; for (const r in p.run) plus(r, p.run[r]); for (const d of p.dons || []) dons[d] = 1; }
    }
    // ses attributs, puis les pouvoirs de ses ensembles
    const reso = J.renfort.resonance(pieces); m *= 1 + reso.bonus;
    const attr = J.totalAttributs(s, pieces), ens = J.ensembles.compte(pieces), at = (k, e) => (attr[k] * D.attributs[k].effet[e]) / 100;
    for (const x of J.ensembles.actifs(ens)) { for (const k in x.bonus.run) plus(k, x.bonus.run[k]); if (x.bonus.don) dons[x.bonus.don] = 1; }
    plus('dor', at('chance', 'or') * 100); plus('glane', at('chance', 'butin') * 100); plus('ferveur', at('esprit', 'ferveur') * 100); plus('esprit', at('esprit', 'technique') * 100);
    const pct = (k) => (run[k] || 0) / 100;
    const f = D.familles[(eq.arme && eq.arme.famille) || 'lame'];
    // chaque compagnon de l'équipe couvre un peu le héros avec son armure
    for (const id of s.equipe) { const a = J.guilde.sur(s, id, 'armure'), v = a ? J.guilde.statMembre(s, a) : 0; def += D.guilde.duo.def * v; pv += D.guilde.duo.pv * v; }
    atk *= m * (1 + at('force', 'atk')) * (1 + J.faveur(s, 'atk') + (J.ombres ? J.ombres.bonus(s) : 0));
    def *= m * (1 + at('endurance', 'corps')) * (1 + pct('trempe'));
    pv *= m * (1 + at('endurance', 'corps')) * (1 + pct('colosse') + (dons.montagne ? 0.25 : 0) + J.faveur(s, 'pv'));
    const st = {
      atk, def, pv, run, dons, eq, attr, ens, reso, famille: (eq.arme && eq.arme.famille) || 'lame', armee: !!eq.arme,
      periode: f.periode / (1 + pct('leger') + at('agilite', 'vitesse')), crit: Math.min(0.75, R.heros.crit + at('agilite', 'crit') + pct('precis') + J.faveur(s, 'crit')), critMult: R.heros.critMult + pct('cruel'),
      qArme: eq.arme ? eq.arme.q : 0, sig: eq.arme && eq.arme.emb ? Object.assign({ id: eq.arme.emb, rang: J.creuset.rang(eq.arme), double: J.creuset.rang(eq.arme) >= R.creuset.dernier }, D.emblemes[eq.arme.emb].sig, { tous: J.creuset.tous(eq.arme) }) : null, // la frappe signature de son arme
      paradeAuto: Math.min(0.9, (R.boss.paradeAuto[0] + R.boss.paradeAuto[1] * (eq.armure ? eq.armure.q : 0) + pct('reflexe')) * (dons.montagne ? 2 : 1)),
    };
    st.dps = (st.atk * f.mult / st.periode) * (1 + st.crit * (st.critMult - 1)) * (1 + pct('saignee') + pct('brasier') * 0.9) * (f.saigne ? 1.12 : 1) * (s.classe && st.qArme > 1 ? 1 + 0.12 * (pct('esprit') + pct('ferveur')) : 1) * (st.sig ? 1 + ((st.sig.double ? 1.6 : 1) * st.sig.mult) / (st.sig.tous * f.mult) : 1); // la technique : à peu près un huitième des dégâts
    st.puissance = Math.round(2.5 * st.dps + 2 * st.def + 0.25 * st.pv);
    s._st = st;
    return st;
  };
  J.puissance = (s) => J.stats(s).puissance;

  // ------------------------------------------------------------------ monstres : la force d'une zone
  J.force = (z, e) => {
    const n = R.ennemis, l = n.table, d = l.length - 1, k = z - d, x = (J.borne(e, 1, 9) - 1) / 8, a = l[Math.min(z, d)], P = n.puits;
    const entre = (u, v, g) => (k <= 0 ? u * Math.pow(v / u, x) : v * Math.pow(g, k - 1) * P[2] * Math.pow(g / P[2], x));
    return { pv: entre(a[0], a[1], P[0]), atk: entre(a[2], a[3], P[1]) };
  };

  // ------------------------------------------------------------------ comparaison
  J.apercu = (s, o) => { // stats si l'on portait cet objet (renfort transmis compris)
    const av = J.stats(s), ancien = J.objet(s, s.porte[o.slot]), p = J.renfortTransmis(ancien, o), sp = s.porte[o.slot], op = o.plus, og = o.gemmes;
    o.plus = p; if (ancien && ancien !== o && ancien.gemmes && ancien.gemmes.length) o.gemmes = J.gemmes.transmises(ancien, o); const dehors = !s.objets.includes(o); if (dehors) s.objets.push(o);
    s.porte[o.slot] = o.id; s._st = null; const ap = J.stats(s);
    o.plus = op; o.gemmes = og; s.porte[o.slot] = sp; if (dehors) s.objets.pop(); s._st = av;
    return { plus: p, atk: [av.atk, ap.atk], def: [av.def, ap.def], pv: [av.pv, ap.pv], puissance: [av.puissance, ap.puissance] };
  };
  J.regarder = (s, id) => { const o = J.objet(s, id); if (o) o.neuf = false; }; // sa fiche a été ouverte : elle n'est plus neuve
  J.renfortTransmis = (ancien, neuf) => (ancien && ancien !== neuf ? Math.max(neuf.plus, neuf.t > ancien.t ? J.renfort.passe(ancien.plus) : ancien.plus) : neuf.plus);
  J.mieux = (s, o) => s.porte[o.slot] !== o.id && J.apercu(s, o).puissance[1] > J.stats(s).puissance * 1.004;
})(typeof window !== 'undefined' ? window : globalThis);
