/* scene-voyage.js : l'équipe en route dans le décor de sa zone. Contrat : docs/GUILDE.md, section 10.
   Trois parties. 1 (dessin pur) : la comédie des recrues, les gestes de tous les jours que les humains avaient et pas les autres corps.
   2 (dessin pur) : ce qu'on emporte en voyage. 3 (page) : la scène. */

/* ================= 1. LA COMÉDIE =================
   Chaque espèce reçoit les gestes de ville des humains (mêmes noms, mêmes durées) : saluer, écouter, s'asseoir, bouder, fanfaronner, grelotter…
   Ils partent de SA pose de repos : un fantôme flotte en saluant, un golem salue lourdement. Un geste déjà écrit par l'espèce n'est jamais remplacé.
   Quatre marches en plus, pour tout le monde : pousse (une brouette), tire (une corde), las (on rentre bredouille), fete (on rentre riche). */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { RC, lerp } = RIG, { K, ACTORS } = RIG.CLIPS, TAU = Math.PI * 2, { sin, abs, max, round } = Math;
  /* ce qu'un geste ajoute à la pose p : s multiplie, « bas » rapproche du sol ceux qui volent, wa, wb et les mots remplacent, le reste s'ajoute */
  const mele = (p, d) => { for (const k in d) { const v = d[k]; if (v === undefined) continue; if (k === 's') p.s *= v; else if (k === 'bas') p.y *= v; else if (typeof v === 'string' || k === 'wa' || k === 'wb') p[k] = v; else p[k] = (p[k] || 0) + v; } return p; };
  const env = (t, a = .18, b = .8) => K(t, [[0, 0], [a, 1, 'o'], [b, 1], [1, 0]]), onde = (t, n = 1, d = 0) => sin(t * TAU * n - d), cil = (t, l, mot = 'blink') => (l.some((a) => t > a && t < a + .07) ? mot : undefined);
  const V = {}, un = (nom, n, fps, f, o) => { V[nom] = Object.assign({ n, fps, f }, o); }, boucle = { loop: true }, suite = { next: 'repos' };

  un('salue', 26, 15, (t) => { const u = env(t), w = onde(t, 4) * u; return { h2x: 3 * u + 3 * w, h2y: -13 * u, hy: -2 * u, x: 1.5 * u, y: K(t, [[0, 0], [.08, 1], [.18, -4, 'o'], [.3, 0, 'i'], [1, 0]]), s: K(t, [[0, 1], [.08, .92], [.18, 1.08, 'o'], [.3, .97], [.4, 1.02], [1, 1]]), lean: -.05 * u, tilt: .08 * w, ty: K(t, [[0, 0], [.74, 0], [.84, 2, 'o'], [1, 0]]), oeil: t < .9 ? 'happy' : undefined, bouche: t < .9 ? 'grin' : '' }; }, suite);
  un('ecoute', 30, 10, (t) => ({ lean: .04, tx: .8, tilt: .05 + .05 * onde(t), ty: K(t, [[0, 0], [.4, 0], [.47, 1.8, 'o'], [.54, 0], [.61, 1.5, 'o'], [.7, 0], [1, 0]]), oeil: cil(t, [.2, .82]) }), boucle);
  un('regard', 26, 11, (t) => { const u = K(t, [[0, 0], [.16, -1, 'io'], [.42, -1], [.58, 1, 'io'], [.84, 1], [1, 0]]); return { tx: 2.6 * u, tilt: .07 * u, ty: -.7 * abs(u), lean: .03 * u, s: 1 + .02 * abs(u), h2x: u, oeil: cil(t, [.48]) || (abs(u) > .8 && t > .2 && t < .38 ? 'wide' : undefined) }; }, suite);
  // assis par terre : tassé sur lui-même, l'arme posée ; ceux qui volent descendent
  un('assis', 30, 10, (t) => ({ s: .88, bas: .3, hx: -1, hy: 2.6, h2y: 2.4, wa: .26, wb: .45, ty: 1.2 + .3 * onde(t), tilt: K(t, [[0, .02], [.4, .02], [.5, -.12, 'io'], [.66, -.12], [.78, .02], [1, .02]]), oeil: cil(t, [.24, .8]) }), Object.assign({ assise: 0 }, boucle));
  un('triste', 24, 9, (t) => { const b = onde(t); return { s: .92 + .012 * b, bas: .5, lean: .07, tx: 1, ty: 2.4 + .4 * b, tilt: .15, hx: -2, hy: 2.4, h2x: -2, h2y: 3, wa: .28, wb: .5, oeil: cil(t, [.3, .7], 'closed') || 'sad', bouche: 'sad', v: -.1 }; }, boucle);
  un('fache', 16, 12, (t) => { const a = abs(onde(t)); return { x: .9 * onde(t, 4), s: 1.03 + .03 * a, lean: .1, hy: -3 - 3 * a, h2x: 2, h2y: -5 - 4 * a, wa: -1.5 + .25 * onde(t, 2), tx: 1.6, ty: -.6, oeil: 'angry', bouche: t % .5 < .32 ? 'yell' : 'talk', v: .3 * onde(t, 4) }; }, boucle);
  un('fier', 28, 13, (t) => { const b = onde(t); return { s: 1.06 + .015 * b, lean: -.1, tilt: -.09, tx: -.6, ty: -1.2, hx: 2, hy: -4 + .4 * b, h2x: -4, h2y: 1.5, wa: -1.42 + .04 * b, oeil: t > .5 && t < .86 ? 'closed' : 'happy', bouche: 'grin' }; }, boucle);
  un('surprise', 18, 22, (t) => { const u = K(t, [[0, 0], [.28, 1, 'o'], [.7, .9], [1, 0]]); return { x: -6 * u, y: K(t, [[0, 0], [.1, 1.5, 'o'], [.28, -9, 'o'], [.44, 0, 'i2'], [1, 0]]), s: K(t, [[0, 1], [.1, .86, 'o'], [.28, 1.16, 'o'], [.46, .88, 'i2'], [.6, 1.03], [1, 1]]), lean: -.13 * u, tx: -1.4 * u, hy: -4 * u, h2x: 3 * u, h2y: -8 * u, v: -.6 * u, oeil: t < .78 ? 'wide' : undefined, bouche: t < .7 ? 'talk' : '' }; }, suite);
  un('reflechit', 32, 10, (t) => ({ tilt: K(t, [[0, .11], [.44, .11], [.54, -.12, 'io'], [.86, -.12], [1, .11]]), ty: .4, h2x: 3, h2y: -8 - .9 * max(0, onde(t, 4)) * (t < .4 ? 1 : 0), hy: 2, wa: .22, lean: .02, oeil: cil(t, [.3, .92]) || (t > .56 && t < .84 ? 'closed' : undefined) }), boucle);
  un('croise', 24, 9, (t) => ({ s: 1 + .012 * onde(t), lean: -.05, tilt: -.05, hx: -3, hy: 1, h2x: -5, h2y: -2.4, oeil: t > .2 && t < .62 ? 'closed' : undefined, ty: -.4 }), boucle);
  un('froid', 16, 12, (t) => ({ x: .8 * onde(t, 5), s: .93, lean: .08, tx: -.8, ty: 1.8, hx: -4, hy: 1, h2x: -5, h2y: -2, oeil: t < .5 ? 'closed' : 'hurt', bouche: 'sad', v: .2 * onde(t, 3) }), boucle);
  un('genou', 18, 18, (t, p) => { const u = K(t, [[0, 0], [.5, 1, 'i2'], [1, 1]]); return { x: -3 * u, bas: 1 - .8 * u, s: K(t, [[0, 1], [.16, 1.06, 'o'], [.5, .72, 'i2'], [.7, .84, 'o'], [1, .8]]), lean: .12 * u, hy: 2.6 * u, h2y: 4 * u, wa: lerp(p.wa, .24, u), ty: 2.4 * u, tilt: .16 * u, oeil: t < .6 ? 'hurt' : 'closed', bouche: t < .4 ? 'yell' : '' }; });
  const GIT = { x: -9, bas: .1, s: .62, lean: -.3, hx: -3, hy: 3, h2x: 2, h2y: 5, wa: .06, wb: .1, tx: -2, ty: 3, tilt: -.3, oeil: 'closed', bouche: '' }, git = (p, u) => { const d = {}; for (const k in GIT) { const v = GIT[k]; d[k] = typeof v === 'string' ? (u > .5 ? v : undefined) : k === 's' || k === 'bas' ? lerp(1, v, u) : k === 'wa' || k === 'wb' ? lerp(p[k], v, u) : v * u; } return d; };
  un('chute', 32, 20, (t, p) => { const d = git(p, K(t, [[0, 0], [.2, .1], [.4, .16], [.62, 1.1, 'i2'], [.72, .92, 'o'], [.82, 1], [1, 1]])); d.x = (d.x || 0) + K(t, [[0, 0], [.1, -5, 'o'], [.3, -3], [.5, -2], [1, 0]]); d.y = K(t, [[0, 0], [.12, -5, 'o'], [.24, 0, 'i'], [1, 0]]); if (t < .6) { d.oeil = 'hurt'; d.bouche = t < .36 ? 'yell' : 'sad'; } return d; });
  un('releve', 34, 20, (t, p) => { const d = git(p, K(t, [[0, 1], [.2, 1], [.5, .5, 'io'], [.62, .56], [.86, -.06, 'o'], [1, 0]])); d.oeil = t < .14 ? 'closed' : t < .6 ? 'hurt' : undefined; return d; }, suite);
  un('applaudit', 12, 18, (t) => { const q = K(t, [[0, 1], [.42, 0, 'i2'], [.56, 0], [1, 1]]); return { y: -2 * abs(onde(t, .5)), s: 1 + .03 * onde(t), hx: 1 - 3 * q, hy: -5, h2x: -3 + 6 * q, h2y: -6, wa: -1.5, oeil: 'happy', bouche: 'grin' }; }, Object.assign({ hit: .42 }, boucle));
  un('contemple', 30, 11, (t, p) => { const u = env(t, .22, .82); return { hx: 3 * u, hy: -9 * u, wa: lerp(p.wa, -1.3 + .1 * onde(t, 2), u), tilt: -.1 * u, tx: 1 * u, ty: -.8 * u, h2x: 2 * u, h2y: -3 * u, oeil: t > .3 && t < .76 ? 'happy' : undefined, bouche: t > .3 && t < .8 ? 'grin' : '' }; }, suite);
  un('essuie', 26, 13, (t, p) => { const u = env(t, .2, .76); return { h2x: (2 + 3 * onde(t, 2)) * u, h2y: -11 * u, tilt: -.08 * u, ty: .8 * u, hy: 3 * u, wa: lerp(p.wa, .4, u), s: 1 - .05 * u, oeil: t > .14 && t < .78 ? 'closed' : undefined, bouche: t < .9 && t % .25 < .14 ? 'talk' : '' }; }, suite);
  un('garde', 14, 14, (t) => ({ x: -2, s: .93 + .015 * onde(t, 2), lean: .03, hx: 3, hy: -4 + .5 * onde(t, 3), h2x: 5, h2y: -6 + .5 * onde(t, 3, 1), wa: -1.3, wb: -1.4, ty: 1, oeil: 'angry' }), boucle);
  un('parade', 17, 30, (t) => { const u = K(t, [[0, 0], [.17, 1, 'o'], [.62, .9], [1, 0]]); return { x: K(t, [[0, 0], [.17, 3, 'o'], [.3, -5, 'o'], [.62, -5.6], [1, 0]]), s: K(t, [[0, 1], [.17, 1.05, 'o'], [.3, .88, 'o'], [.5, .95], [1, 1]]), lean: K(t, [[0, 0], [.17, .12, 'o'], [.3, -.18, 'o'], [1, 0]]), hx: 5 * u, hy: -4 * u, h2x: 5 * u, h2y: -5 * u, wa: -1.3, oeil: t > .2 && t < .4 ? 'closed' : 'angry', bouche: t < .7 ? 'grin' : '', v: -.5 * u }; }, Object.assign({ hit: .24 }, suite));
  un('montre', 24, 10, (t) => ({ h2x: 7 + 1.6 * onde(t, 2), h2y: -5, lean: .08, tx: 1, tilt: .03 * onde(t), hy: 1, bouche: t < .5 && t % .25 < .15 ? 'talk' : '' }), boucle);
  un('tend', 18, 10, (t) => ({ h2x: 7, h2y: -4 + .7 * onde(t), lean: .08, tx: .6, hy: 1, oeil: cil(t, [.5]) }), boucle);
  un('lit', 36, 10, (t) => ({ s: .97, h2x: 2, h2y: -5 + .4 * onde(t), hx: -1, hy: -2, tx: .8, ty: 1.8, tilt: .14 + .03 * onde(t, 2), oeil: cil(t, [.22, .7]) }), boucle);
  // l'outil monte, tombe, reste planté un instant
  const cogne = (t) => { const q = (a, b) => K(t, [[0, 0], [.3, a, 'o'], [.36, a * 1.04], [.465, b, 'i2'], [.64, b * .92], [1, 0]]); return { x: q(-3, 4), hx: q(-5, 8), hy: q(-12, 4), h2x: q(-2, 6), h2y: q(-10, 3), wa: K(t, [[0, -.95], [.3, -2.5, 'o'], [.36, -2.6], [.465, .42, 'i2'], [.64, .36], [1, -.95]]), wb: K(t, [[0, -.9], [.3, -2.3, 'o'], [.465, .4, 'i2'], [.64, .4], [1, -.9]]), lean: q(-.17, .24), s: K(t, [[0, 1], [.3, 1.07, 'o'], [.465, .88, 'i2'], [.62, .96], [1, 1]]), v: q(-.4, .8), oeil: t > .44 && t < .56 ? 'closed' : 'angry', bouche: t > .4 && t < .6 ? 'grin' : '' }; };
  un('pioche', 32, 25, cogne, Object.assign({ hit: .465 }, boucle)); un('forge', 30, 25, cogne, Object.assign({ hit: .465 }, boucle));
  const PAREIL = { registre: 'lit', quittance: 'montre', coussin: 'tend', attise: 'essuie', tirage: 'pioche' };

  /* les quatre marches : [corps des recrues, corps des humains] ; elles partent de la marche de chacun */
  const M = {
    pousse: [(t) => ({ lean: .1, hx: 5, hy: 3, h2x: 5, h2y: 3, wa: .1, tx: 1, v: .3 }), (p) => { p.lean += .16; p.tilt -= .06; p.hR = [15, -20]; p.hL = [17, -21]; p.behind = false; p.eye = p.eye === 'blink' ? 'blink' : 'angry'; }],
    tire: [(t) => ({ lean: .16, hx: -6, hy: 1, h2x: -7, h2y: 1, tx: 2, v: .4, oeil: 'angry' }), (p) => { p.lean += .24; p.tilt -= .12; p.hR = [-8, -24]; p.hL = [-3, -26]; p.eye = p.eye === 'blink' ? 'blink' : 'angry'; }],
    las: [(t) => ({ s: .95, bas: .5, lean: .06, tx: 1.4, ty: 2.4, tilt: .16, hy: 2, h2y: 3, wa: .3, wb: .6, oeil: t % .5 < .3 ? 'sad' : 'closed', bouche: 'sad' }), (p, t) => { p.lean += .13; p.tilt += .2; p.head = [.6, 1.6]; p.y += 1; p.hL = [p.hL[0] - 1, p.hL[1] + 2]; p.eye = t % .5 < .32 ? 'sad' : 'closed'; }],
    fete: [(t) => ({ y: -3 * abs(sin(t * TAU)), s: 1 + .04 * sin(t * TAU * 2), hy: -7, h2x: 2 + 2 * sin(t * TAU), h2y: -11, wa: -1.45 + .18 * sin(t * TAU), tilt: .06 * sin(t * TAU), oeil: 'happy', bouche: 'grin' }), (p, t) => { p.y -= 1.6 * abs(sin(t * TAU)); p.tilt = -.1 + .06 * sin(t * TAU); p.hL = [12 + 3 * sin(t * TAU), -46]; p.fa = -1.4; p.farFront = true; p.eye = 'happy'; p.mouth = 'grin'; }],
  };
  const H = ACTORS.humain.clips, MH = H.marche; for (const k in M) if (!H[k]) H[k] = Object.assign({}, MH, { pose: (t, g) => { const p = MH.pose(t, g); M[k][1](p, t); return p; } });
  RIG.comedie = (A) => { // une espèce écrite plus tard peut la demander elle-même : RIG.comedie(ACTORS['r-…'])
    const C = A.clips, R = C.repos, Q = C.marche; for (const nom in V) { if (C[nom]) continue; const { f, ...v } = V[nom], tours = max(1, round(v.n / v.fps * R.fps / R.n)); C[nom] = Object.assign(v, { pose: (t, g) => { const p = R.pose(t * tours % 1, g); return mele(p, f(t, p)); } }); }
    for (const a in PAREIL) if (!C[a]) C[a] = C[PAREIL[a]]; if (!C.role) C.role = C.technique; for (const k in M) if (!C[k]) C[k] = Object.assign({}, Q, { pose: (t, g) => mele(Q.pose(t, g), M[k][0](t)) });
  };
  for (const k in ACTORS) if (ACTORS[k].recrue) RIG.comedie(ACTORS[k]);
});

/* ================= 3. LA SCÈNE =================
   partage.missions = { ids, etat : 'depart' | 'route' | 'retour', part : 0 à 1 } ; params = { zone, type, humeur }.
   Au départ, on attend autour du feu. En route, le décor défile et chacun marche à sa façon. Au retour, l'humeur du rapport se lit sur les corps. */
(function (root) {
  'use strict';
  const RIG = root.RIG, { Scene, SCENES, Acteur, CLIPS, ZONES, LOOT, clamp, hex, glow, rnd, toCanvas, spriteLettres } = RIG, PLACES = 8, PAS = 24;
  const ATTENTE = ['regard', 'salue', 'ecoute', 'reflechit', 'essuie', 'contemple', 'montre', 'croise', 'applaudit', 'fier'], HUMEURS = { grande: ['fete', 'joie', 'applaudit'], reussite: ['joie', 'fier', 'salue'], echec: ['triste', 'froid', 'assis'] };
  const OMBRE = new Map(), ombre = (w) => { let c = OMBRE.get(w); if (!c) OMBRE.set(w, (c = toCanvas(RIG.DECOR.blobShadow(w, w > 26 ? 7 : 5)))); return c; };
  let BUCHES = null, CHAR = null, SAC = null;
  const buches = () => BUCHES || (BUCHES = toCanvas(spriteLettres(['....abba....', '.aab.bb.baa.', 'abbbbccbbbba', 'bcaabbbbaacb', '.ccbbccbbcc.'], { a: '#a8683c', b: '#6e3c22', c: '#3a1c14', k: '#12070c' })));
  const sac = () => SAC || (SAC = toCanvas(spriteLettres(['...ab...', '..dccd..', '.abbbbc.', 'abbbbbbc', 'abbbbbcc', 'bbbbbccc', '.ccccccc'], { a: '#e0b878', b: '#b07c48', c: '#7a4a2c', d: '#c8442c', k: '#1c0c10' })));
  /* un chariot bâché, pour les escortes : tour = image de la roue */
  function chariot(tour) {
    CHAR = CHAR || []; if (CHAR[tour]) return CHAR[tour]; const c = root.document.createElement('canvas'); c.width = 60; c.height = 46; const x = c.getContext('2d'), r = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    for (let i = 0; i < 44; i++) { const u = i / 43 * 2 - 1, h = Math.round(20 * Math.sqrt(1 - u * u * .72)), cote = i % 11; r('#1c0c10', 6 + i, 27 - h, 1, h + 1); r(cote === 0 ? '#a89470' : i < 14 ? '#fff4d8' : i < 32 ? '#e8d6ac' : '#b89c70', 6 + i, 28 - h, 1, h - 1); if (cote && i > 4) r('#8a7050', 6 + i, 25, 1, 2); }
    r('#1c0c10', 3, 27, 52, 11); r('#9a5c34', 4, 28, 50, 4); r('#c88048', 4, 28, 50, 1); r('#6e3c22', 4, 32, 50, 5); for (let i = 0; i < 5; i++) r('#3a1c14', 13 + i * 10, 28, 1, 9); r('#1c0c10', 54, 33, 6, 3); r('#9a5c34', 54, 34, 5, 1);
    for (const X of [15, 43]) for (let b = -8; b <= 8; b++) for (let a = -8; a <= 8; a++) { const d = Math.hypot(a, b), g = (Math.atan2(b, a) + tour * .2618 + 9.4248) % .7854; if (d < 8.4 && (d > 7.2 || (d > 4.6 && d < 5.4) || d < 2.6)) r('#1c0c10', X + a, 37 + b, 1, 1); else if (d <= 7.2 && d >= 5.4) r(b < 0 ? '#c88048' : '#8a4c2c', X + a, 37 + b, 1, 1); else if (d < 5 && (g < .22 || g > .6)) r('#b07040', X + a, 37 + b, 1, 1); }
    return (CHAR[tour] = c);
  }

  SCENES.voyage = class extends Scene {
    entrer() { this.gens = []; this.cle = null; this.M = null; this.air = new RIG.Air(); this.L = []; this.o = {}; this.feu = { x: 0, y: 0, z: 14, r: 52, c: hex('#ff9a40'), i: 0 }; this.t2 = 1.2; this.marcher = 0; this.taille(); this.regler(true); }
    get pret() { return !!this.M; }
    get etat() { return (this.p.missions && this.p.missions.etat) || 'depart'; }
    get GY() { return this.H - 21; }
    taille() {
      const z = root.Jeu.zone(this.params.zone || 0), t = z.theme || z.id, nom = ZONES[t] ? t : 'bois', { W, H } = this, cle = [nom, W, H].join(); if (cle === this.cleM) return; this.cleM = cle;
      RIG.monde(W, H, nom, 'calme', (m) => { if (this.cleM === cle) this.M = m; }); this.placer(true);
    }
    /* qui est là : on ne refait que ceux qui changent, les autres gardent leur place et leur geste */
    regler(tout) {
      const ids = ((this.p.missions && this.p.missions.ids) || []).slice(0, PLACES), e = this.etat, cle = ids.join() + e; if (cle === this.cle) return; const avant = this.cle != null, vieux = this.gens, route = e === 'route'; this.cle = cle;
      this.gens = ids.map((id) => { const d = vieux.find((g) => g.id === id); if (d) return d; const kind = RIG.genreMembre(id), a = new Acteur(kind, 0, 0, RIG.enScene(RIG.tenueMembre(this.s, id), id)); a.t = rnd(); a.prepare(['repos', 'marche', 'joie', 'salue', 'regard', 'triste']); return { id, a, x: 0, neuf: true, t: rnd(.5, 4), v: rnd(.94, 1.06), lum: { x: 0, y: 0, z: 11, r: 30, c: null, i: 0, gain: .16 } }; });
      this.placer(false); for (const g of this.gens) { if (g.neuf) { g.neuf = false; g.a.x = tout || !avant ? g.x : -30; } g.pose = ''; }
      if (route && avant) for (const g of this.gens) this.fx.dust(g.a.x, this.GY + 1, 2, this.M ? this.M.M.dust : ['#8a7a6a', '#5a4a44']); if (e === 'retour' && this.params.humeur === 'grande' && this.M) { this.eclair(.3, '#ffe6a0'); this.fx.sparks(this.W / 2, this.GY - 40, 26, ['#ffffff', '#fff0a0', '#ffc83c', '#c8741c'], { v1: 130 }); }
    }
    /* en file, le plus petit devant ; quand on est nombreux, une ligne sur deux passe derrière */
    placer(net) {
      const n = this.gens.length; if (!n) return; const { W } = this, charrette = this.params.type === 'escorte' ? 52 : 0, l = this.gens.slice().sort((a, b) => RIG.large(b.a) - RIG.large(a.a)), T = l.map((g) => RIG.large(g.a)), tot = T.reduce((x, y) => x + y, 0), trou = this.etat !== 'route' ? 30 : 0, place = W - 24 - charrette - trou, k = Math.min(1.15, place / Math.max(1, tot)); let x = charrette + (W - charrette - tot * k - trou) / 2, coupe = false; this.fx0 = n === 1 && trou ? Math.round(x + T[0] * k + trou * .6) : 0;
      l.forEach((g, i) => { if (trou && n > 1 && !coupe && i >= n / 2) { coupe = true; this.fx0 = Math.round(x + trou / 2); x += trou; } g.x = Math.round(x + T[i] * k / 2); g.y = this.GY - (n > 3 && i % 2 ? 9 : 0); g.fond = n > 3 && i % 2; x += T[i] * k; if (net) g.a.x = g.x; g.a.y = g.y; });
    }
    joue(g, l) { for (const c of l) if (CLIPS.clipOf(g.a.kind, c, g.a.tenue)) { if (g.a.clip !== c) g.a.play(c, { t: g.a.C && g.a.C.loop && CLIPS.clipOf(g.a.kind, c, g.a.tenue).loop ? g.a.t : 0 }); return c; } return ''; }
    avancer(dt) {
      this.regler(); const e = this.etat, route = e === 'route', vit = route && this.gens.length ? PAS : 0; this.marcher += (vit - this.marcher) * (1 - Math.exp(-dt * 4)); const dc = this.marcher * dt; this.cam += dc; const m = this.M.M; this.air.regler(m, this.W, this.H); this.air.bouger(dt, dc); if (dc) for (const q of this.fx.p) q.x -= dc;
      const h = HUMEURS[this.params.humeur]; for (const g of this.gens) {
        const a = g.a, d = g.x - a.x, loin = Math.abs(d) > 2; if (route || loin) { a.flip = !route && d < 0; this.joue(g, ['marche', 'repos']); a.speed = g.v; if (loin) a.x += Math.sign(d) * Math.min(Math.abs(d), dt * (route ? 34 : 30)); if (route && a.clip === 'marche' && rnd() < dt * .7) this.fx.dust(a.x - 6, g.y + 1, 1, m.dust); }
        else {
          if (a.clip === 'marche') a.play('repos'); a.flip = this.gens.length > 1 && a.x > this.feu.x; g.t -= dt; if (h && e === 'retour' && g.pose !== 'fait') { g.pose = 'fait'; this.joue(g, h.slice(g.a.kind.length % h.length).concat(h)); g.t = rnd(2, 5); }
          else if (g.t <= 0) { g.t = rnd(3, 8); const l = e === 'retour' && h ? h : ATTENTE; if (a.clip === 'repos' || (a.C && a.C.loop)) this.joue(g, rnd() < .35 && a.clip !== 'repos' ? ['repos'] : [l[(rnd() * l.length) | 0], 'repos']); }
        }
        a.update(dt);
      }
      const f = this.feu; if (!route) { f.x = this.fx0 || Math.round(this.W / 2); f.y = this.GY - 5; f.i = .75 + .14 * Math.sin(this.t * 11) + .08 * Math.sin(this.t * 23); if (rnd() < dt * 40) this.fx.flamme(f.x + rnd(-5, 5), f.y - rnd(4)); if (rnd() < dt * 3) this.fx.ember(f.x + rnd(-4, 4), f.y - 8); } else f.i = 0;
    }
    dessiner() {
      const st = this.st, { ctx, px, W, H } = st, m = this.M, M = m.M, t = this.t, ox = this.dx, oy = this.dy, dh = H - m.H, cam = this.cam - ox, route = this.etat === 'route'; if (dh) { ctx.fillStyle = m.base; ctx.fillRect(0, 0, W, H); ctx.save(); ctx.translate(0, dh); } m.fond(st, cam, t, oy); if (dh) ctx.restore();
      for (const g of this.gens) { const w = Math.round((g.a.fiche.shadow || [26])[0] * ((g.a.tenue && g.a.tenue.k) || 1)), c = ombre(clamp(w, 12, 70)); ctx.globalAlpha = .7; ctx.drawImage(c, Math.round(g.a.sx - c.width / 2 + ox), g.y - (c.height >> 1) + oy); } ctx.globalAlpha = 1;
      if (this.params.type === 'escorte') { const v = route ? Math.floor(this.cam / 2) % 3 : 0, hop = route && this.cam % 26 < 3 ? 1 : 0; ctx.globalAlpha = .7; const c = ombre(58); ctx.drawImage(c, 3 + ox, this.GY - (c.height >> 1) + oy); ctx.globalAlpha = 1; ctx.drawImage(chariot(v), 4 + ox, this.GY - 44 - hop + oy); }
      if (!route) { const c = buches(); ctx.drawImage(c, this.feu.x - (c.width >> 1) + ox, this.GY - 5 + oy); this.butin(ctx, ox, oy); }
      const L = this.L; L.length = 0; for (const l of this.lights) L.push(l); if (this.feu.i) L.push(this.feu);
      for (const g of this.gens) { const a = g.a, f = a.frame, q = f.meta && f.meta.light, l = g.lum; l.i = 0; if (!q) continue; l.x = a.sx + (a.flip ? -q[0] : q[0]); l.y = a.y + q[1]; l.r = q[3]; l.c = hex(q[2]); l.col = q[2]; l.i = q[4] * .7; L.push(l); }
      const o = this.o; o.lights = L; o.rim = M.light; o.rimK = .46; o.clipY = H; st.clear(); this.air.dessiner(px, W, H, ox, oy); for (const fond of [1, 0]) for (const g of this.gens) if (!!g.fond === !!fond) g.a.dessine(px, W, H, o, ox, oy); this.fx.leafC = M.litter; this.fx.draw(px, W, H, ox, oy); st.flush();
      this.air.halos(st, ox, oy); ctx.globalCompositeOperation = 'lighter'; if (this.feu.i) { ctx.globalAlpha = Math.min(1, this.feu.i); ctx.drawImage(glow(34, '#ff8a30', .34), this.feu.x - 34 + ox, this.feu.y - 40 + oy); } for (const g of this.gens) if (g.lum.i > .1) { const l = g.lum, r = l.r > 30 ? 24 : 16; ctx.globalAlpha = Math.min(1, l.i * 1.3); ctx.drawImage(glow(r, l.col, .3), Math.round(l.x) - r + ox, Math.round(l.y) - r + oy); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; this.halos(ox, oy);
      if (dh) { ctx.save(); ctx.translate(0, dh); } m.devant(st, cam, t, oy); if (dh) ctx.restore(); st.clear(); this.fx.stars(px, W, H, ox, oy); this.fx.numbers(px, W, H, ox, oy); st.flush();
    }
    /* ce qu'on rapporte, posé près du feu : plus il y en a, mieux ça s'est passé */
    butin(ctx, ox, oy) {
      const h = this.params.humeur; if (this.etat !== 'retour' || !h || h === 'echec') return; const x = this.feu.x + 13 + ox, y = this.GY + 4 + oy, s = sac(), n = h === 'grande' ? 5 : 2; ctx.drawImage(s, x, y - s.height); if (h === 'grande') ctx.drawImage(s, x - 40, y - s.height);
      const c = (this.lots = this.lots || ['c' + clamp(this.params.zone || 0, 0, 6), 'or'].map((k) => toCanvas(LOOT[k]))); for (let i = 0; i < n; i++) { const q = c[i % 2]; ctx.drawImage(q, x + 10 + (i % 3) * 5, y - q.height + 1 - (i > 2 ? 4 : 0)); }
    }
    toucher(x, y) { // une tape : il sursaute, ou il salue
      let r = null, d = 1e9; for (const g of this.gens) { const u = Math.abs(x - g.a.x); if (u < Math.max(14, RIG.large(g.a) * .6) && y > g.y - RIG.haut(g.a) - 8 && u < d) { d = u; r = g; } } if (!r) return this.etat === 'route' ? 'voyage' : null; if (this.etat !== 'route') { this.joue(r, ['salue', 'joie']); r.t = 3; } else this.fx.dust(r.a.x, r.y, 3, this.M ? this.M.M.dust : ['#8a7a6a']); return 'membre:' + r.id;
    }
  };
})(window);
