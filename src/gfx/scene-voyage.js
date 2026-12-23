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

/* ================= 3. LA SCÈNE ================= */
(function (root) {
  'use strict';
})(window);
