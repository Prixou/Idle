/* objets.js : les objets de la forge, sculptés avec le même crayon que les personnages. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Pen, mat, xf, spline, noise } = RIG, PI = Math.PI;
  mat('cire', '#2e0410', ['#560a1a', '#8c1624', '#c42a30', '#ec5a4c', '#ffb8a0'], { amb: .2, dif: .7, spec: .4, pow: 12 });

  /* enclume d'Orvane : origine = milieu de la semelle, 34 px de large, table à y = −21 */
  function anvil(P, T, m = 'iron', g = 'g3') {
    P.use(T);
    P.begin().poly([[-11, 0], [-9.6, -4.4], [-5.6, -6.4], [5.6, -6.4], [9.6, -4.4], [11, 0]], { bevel: 2.2, curve: .3 }).commit(m);
    P.begin().poly(spline([[-5.8, -5.6], [-4, -10], [-5.8, -14], [6.4, -14], [4.4, -10], [5.8, -5.6]], true, 3), { bevel: 3, curve: .4 }).commit(m, { bias: -.06, shadow: [0, 1, .2] });
    P.begin().poly(spline([[-10, -20.6], [-15, -20.2], [-19.4, -18.8], [-15.4, -16.2], [-10, -14.6]], true, 4), { bevel: 3 }).commit(m, { bias: .02 }); // bigorne
    P.begin().poly([[-11.4, -21.2], [13, -21.2], [13, -16.4], [8.4, -13], [-6.8, -13], [-11.4, -16]], { bevel: 2.4, curve: .2 }).commit(m, { shadow: [0, 1, .22] });
    P.begin().poly([[-11.6, -21.6], [13.4, -21.6], [13.4, -19.4], [-11.6, -19.4]], { flat: [0, -.8] }).commit(m, { bias: .1, edge: 1 }); // table polie
    P.line(10, -20.6, 11, -20.6, 'ink', .1); P.path([[-6, -17.4], [7, -17.4]], m, .16);
    P.stamp(['.a.', 'aba', '.a.'], .2, -17.2, { a: [g, .3], b: [g, .9] }); // la marque du maître
    P.use(null);
  }
  /* billot cerclé */
  function stump(P, T, w = 12, h = 15) {
    P.use(T); P.begin().poly(spline([[-w, 0], [-w + 1.4, -h * .5], [-w + .6, -h], [w - .6, -h], [w - 1.4, -h * .5], [w, 0]], false, 3), { bevel: 5, curve: .7 }).commit('wood', { tex: (x) => (RIG.noise(x * .7 + 40, 3) - .5) * .34 });
    P.begin().poly([[-w + .4, -h], [w - .4, -h], [w - 1.4, -h - 2], [-w + 1.4, -h - 2]], { flat: [0, -.75] }).commit('wood', { bias: .12, edge: 1 });
    for (const y of [-3.6, -h + 3]) { P.begin().poly([[-w + .4, y - 1.3], [w - .4, y - 1.3], [w - .4, y + 1.3], [-w + .4, y + 1.3]], { bevel: 1.2, curve: .7 }).commit('iron', { shadow: [0, 1, .2] }); for (const x of [-w * .6, 0, w * .6]) P.dot(x, y, 'iron', .95); }
    P.use(null);
  }
  /* marteau de forgeron : origine = main, tête à +x */
  function hammer(P, T) {
    P.use(T); P.begin().limb(-4, 0, 1.2, 15, 0, 1.1).commit('wood', { bias: .1 }); P.begin().limb(-4, 0, 1.5, 2, 0, 1.5).commit('leather');
    P.begin().poly([[11.6, -6], [16.4, -6], [17, -3], [17, 5], [16, 6.6], [12, 6.6], [11, 5], [11, -3]], { bevel: 1.7 }).commit('iron', { bias: .06 }); P.begin().poly([[11, 4.4], [17, 4.4], [16.6, 6.8], [11.4, 6.8]], { flat: [.1, -.5] }).commit('iron', { bias: .1, edge: 1 }); P.dot(14, .4, 'gold', .9); P.use(null);
  }
  /* pinces : origine = main, mors à +x */
  function tongs(P, T) { P.use(T); for (const s of [-1, 1]) { P.begin().limb(-7, s * 1.9, .8, 5, s * .7, .8).limb(5, s * .7, .9, 14, -s * 1.7, 1).commit('iron', { bias: s < 0 ? .08 : -.08 }); } P.begin().ball(5.6, 0, 1.5).commit('iron', { bias: .1 }); P.use(null); }

  /* ---------- ce qu'on tient en main : origine = la main, vers +x ---------- */
  function tison(P, T) { P.use(T).begin().limb(-4, 0, 1.1, 24, 0, .8).commit('iron', { bias: .06 }); P.begin().limb(24, 0, .9, 23, -3.4, .8).commit('hot', { edge: 0, glow: .5 }); P.use(null); }
  function registre(P, T) { // un grand livre de comptes, ouvert
    P.use(T).begin().poly([[-5, .8], [8, -1.6], [9, 1.2], [-4.4, 3.6]], { bevel: 1 }).commit('leather', { bias: -.14 }); P.begin().poly([[-4.4, .2], [1.4, -1.6], [2, 1.2], [-3.8, 2.4]], { flat: [-.2, -.7] }).commit('fang', { edge: 1, bias: -.1 }); P.begin().poly([[1.6, -1.6], [7.6, -2.4], [8.4, .4], [2, 1.2]], { flat: [.2, -.6] }).commit('fang', { edge: 1, bias: -.18 }); P.line(-2.6, .6, 0, 0, 'ink', .3); P.line(3.4, -.8, 6.4, -1.4, 'ink', .3); P.use(null);
  }
  function plume(P, T) { P.use(T).begin().lock(0, 0, 8, 2, 2.6, .5).commit('fang', { edge: 1 }); P.line(0, 0, -3, .4, 'ink', .2); P.use(null); }
  function montre(P, T) { P.use(T).begin().ball(4, -1, 2.9, 2.9).commit('gold', { bias: .04 }); P.begin().ball(4, -1, 1.6, 1.6).commit('fang', { edge: 0 }); P.dot(4, -1.6, 'ink', .1); P.dot(4.6, -1, 'ink', .1); P.path([[1.6, 0], [-1, 3], [-4.6, 4]], 'gold', .8); P.use(null); }
  function papier(P, T) { P.use(T).begin().poly([[0, -4.4], [7.4, -5], [7.8, 3.4], [.4, 4]], { bevel: .6 }).commit('fang', { bias: -.06 }); for (const y of [-2.6, -.6, 1.4]) P.line(1.8, y, 5.8, y - .3, 'ink', .3); P.dot(6, 2.4, 'cire', .7); P.use(null); }

  /* ---------- ce qui se pose : origine au sol ---------- */
  const planches = { tex: (a, b) => (noise(a * .1, b) - .5) * .36 };
  const POSE = {
    caisse(P) { // la caisse de l'huissier
      P.begin().poly([[-12, -13], [12, -13], [12, 0], [-12, 0]], { bevel: 1.4 }).commit('wood', planches); for (const y of [-13, -6.4]) P.begin().poly([[-12, y], [12, y], [12, y + 5.6], [-12, y + 5.6]], { bevel: 1 }).commit('wood', Object.assign({ bias: .05, edge: 1 }, planches)); for (const x of [-10.6, 10.6]) P.begin().poly([[x - 1.8, -13.4], [x + 1.8, -13.4], [x + 1.8, .4], [x - 1.8, .4]], { bevel: 1 }).commit('wood', { bias: .12, edge: 1 });
      P.begin().poly([[-12.4, -14.4], [12.4, -14.4], [12.4, -12.6], [-12.4, -12.6]], { flat: [0, -.8] }).commit('wood', { bias: .14, edge: 1 }); P.stamp(['ccc', 'c.c', 'ccc'], -1.4, -8, { c: ['cire', .5] });
    },
    noire(P, n) { // l'enclume d'Orvane, sur la caisse de l'huissier. n : 1 si elle est éveillée
      POSE.caisse(P); anvil(P, xf(0, -13.6, 0, 1.06), 'chardark', n ? 'g8' : 'char'); P.path([[-11, -35.6], [13, -35.6]], 'charlight', .62); if (n) for (const [x, y] of [[-8, -32], [-4, -30.6], [5, -30.6], [9, -32], [-3, -23], [3, -23]]) { P.dot(x, y, 'g8', .7); P.dot(x + 1, y + 1, 'g8', .3); }
    },
    sceau(P, w, h) { // deux rubans de papier croisés, la cire de l'huissier au milieu
      for (const s of [-1, 1]) { const n = Math.hypot(w, h), nx = h / n * 1.9 * s, ny = w / n * 1.9; P.begin().poly([[-w * s - nx, -h + ny], [-w * s + nx, -h - ny], [w * s + nx, h - ny], [w * s - nx, h + ny]], { bevel: .8 }).commit('fang', { bias: -.2 + s * .05, shadow: [1, 2, .4], tex: (a) => (noise(a * .5, 4) - .5) * .16 }); for (const q of [.34, .5, .66, .84]) for (const z of [-1, 1]) P.dot(w * s * q * z, h * q * z, 'cire', .42); for (const z of [-1, 1]) P.begin().ball(w * s * z * .96, h * z * .96, 2.2, 1.8).commit('cire', { bias: -.06 }); }
      P.begin(1).ball(0, 0, 6, 5.6).ball(-4, 3.4, 2.2, 2).ball(4.6, 3, 1.8, 2.4).ball(3, -4.4, 2, 1.6).commit('cire', { shadow: [1, 2, .4] }); P.begin().ball(0, -.2, 4.2, 4).commit('cire', { bias: -.14, edge: 1 }); P.stamp(['..a..', 'aaaaa', 'a.a.a', '..a..', '.aaa.'], -2, -2.4, { a: ['cire', .9] }); // une balance
    },
    lingot(P) { P.begin().poly([[-6, 0], [-4.8, -4], [4.8, -4], [6, 0]], { bevel: 1.2 }).commit('hot', { glow: .42 }); P.line(-4, -3.4, 4, -3.4, 'hot', .95); P.line(-3, -1.6, 3, -1.6, 'hot', .72); },
    coussin(P, avec) { P.begin().poly(spline([[-9, -1], [-8, -6], [0, -5.2], [8, -6], [9, -1], [0, 0]], true, 4), { bevel: 3, curve: .6 }).commit('cire', { bias: -.04 }); for (const [x, y] of [[-9, -5.6], [9, -5.6], [-9.4, -.6], [9.4, -.6]]) P.begin().ball(x, y, 1.3, 1.3).commit('gold', { edge: 1 }); if (avec) RIG.ARMES.dessin(P, 'lame', 0, xf(-6, -7, -.06, .8)); P.use(null); },
    oeuvre(P, coeur) { // l'arme immense d'Orvane, plantée ; un trou au milieu, puis le cœur de cuivre
      P.begin().poly([[0, 0], [-6, -14], [-7.4, -40], [-4, -58], [4, -58], [7.4, -40], [6, -14]], { bevel: 4.6 }).commit('m6', { bias: -.1 }); P.begin().poly([[-1.6, -8], [1.6, -8], [1.8, -28], [-1.8, -28]], { flat: [0, .3] }).commit('m4', { edge: 1 }); for (const [x, y] of [[0, -12], [1, -16], [-1, -20], [0, -24], [0, -50], [-1, -54]]) P.dot(x, y, 'g8', .8);
      P.begin().ball(0, -38, 4.8, 5.2).commit('gold', { bias: -.04 }); P.begin().ball(0, -38, 3, 3.4).commit(coeur ? 'm0' : 'ink', { edge: 1, bias: coeur ? .2 : -.2 }); if (coeur) { P.dot(-1, -39, 'g0', .9); P.dot(0, -38, 'g0', .5); }
      P.begin().poly([[-15, -57], [-13, -62], [0, -60], [13, -62], [15, -57], [5, -55.6], [-5, -55.6]], { bevel: 2 }).commit('gold', { shadow: [0, 2, .3] }); for (const s of [-1, 1]) P.begin().ball(s * 14, -59.6, 2.2, 2.2).commit('j8', { edge: 1 }); P.begin().limb(0, -62, 2, 0, -76, 1.7).commit('leather', { tex: (a, b) => (Math.floor(b / 2) & 1 ? -.16 : .06) }); P.begin().ball(0, -78, 3, 3).commit('gold');
    },
    /* le marteau automatique : une roue à cames, un manche qui bascule, une tête de fer. k : 0 à 7, un coup complet ; chaud : une pièce rougeoie dessous */
    pilon(P, k, chaud) {
      const T = [0, 0, -.09, -.18, -.27, -.35, -.4, -.19][k || 0], tour = (k || 0) / 8 * PI / 3, box = (x, y, w, h, m, o) => P.begin().poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { bevel: 1.2 }).commit(m, o);
      box(-24, -4, 48, 4, 'wood', planches); box(7, -10, 17, 7, 'iron', { bias: .02 }); P.begin().poly([[6, -12], [25, -12], [24, -9], [7, -9]], { bevel: 1 }).commit('iron', { bias: .12, edge: 1 });
      if (chaud) { P.begin().poly([[10, -14.4], [21, -14.4], [22, -12], [9, -12]], { bevel: .8 }).commit('hot', { glow: .6 }); P.line(11, -14, 20, -14, 'hot', .96); }
      const dents = []; for (let i = 0; i < 24; i++) { const a = tour + i / 24 * PI * 2, r = i % 4 < 2 ? 9.6 : 7.4; dents.push([-15 + Math.cos(a) * r, -13 + Math.sin(a) * r]); } P.begin().poly(dents, { bevel: 1.6 }).commit('iron', { bias: .04 }); P.begin().ball(-15, -13, 5, 5).commit('iron', { bias: -.16, edge: 1 }); for (let i = 0; i < 3; i++) { const a = tour + i * PI / 3 * 2; P.line(-15, -13, -15 + Math.cos(a) * 5, -13 + Math.sin(a) * 5, 'gold', .5); } P.begin().ball(-15, -13, 2.2, 2.2).commit('gold', { edge: 1 });
      box(-8, -27, 3, 24, 'wood', Object.assign({ bias: -.12 }, planches));
      P.use(xf(-4, -23, T)); P.begin().limb(-15, 0, 2, 20, 0, 2.2).commit('wood', { bias: .12, tex: (x, y) => (noise(x * .1, y * .9) - .5) * .3 }); for (const x of [-12, 6]) P.begin().poly([[x - 1.4, -2.6], [x + 1.4, -2.6], [x + 1.4, 2.6], [x - 1.4, 2.6]], { bevel: 1 }).commit('iron', { edge: 1 });
      P.begin().poly([[14, -5], [24, -5], [25, -2], [25, 6], [23, 8.6], [15, 8.6], [13, 6], [13, -2]], { bevel: 2 }).commit('iron', { bias: .08, shadow: [0, 1, .2] }); P.begin().poly([[13.4, 6.2], [24.6, 6.2], [23.4, 8.8], [14.6, 8.8]], { flat: [.1, -.4] }).commit(chaud && !k ? 'hot' : 'iron', { bias: .12, edge: 1 }); P.begin().poly([[13, -1.4], [25, -1.4], [25, 1.2], [13, 1.2]], { bevel: 1 }).commit('gold', { edge: 1, bias: -.04 }); P.stamp(['.a.', 'aba', '.a.'], 18, 2.4, { a: ['g3', .3], b: ['g3', .95] }); P.use(null);
      box(-4, -28, 4, 25, 'wood', Object.assign({ bias: .06 }, planches)); P.begin().ball(-2, -23, 2.6, 2.6).commit('gold', { edge: 1 }); P.dot(-2, -23, 'ink', .1); box(-9.4, -29, 11, 3, 'iron', { bias: .04 });
    },
    petite(P) { stump(P, null, 6, 5); anvil(P, xf(0, -6, 0, .56)); },
    porte(P, w) { // le battant, vu d'autant plus mince qu'il est ouvert ; gonds à gauche
      P.begin().poly([[0, -50], [w, -50], [w, 0], [0, 0]], { bevel: 1.2 }).commit('wood', { bias: w > 16 ? 0 : -.1, tex: (x, y) => (w > 10 && Math.abs(((x % 5) + 5) % 5) < 1 ? -.2 : 0) + (noise(x * .8, y * .1) - .5) * .3 }); for (const y of [-40, -12]) P.begin().poly([[0, y], [w * .8, y], [w * .8, y + 3], [0, y + 3]], { bevel: 1 }).commit('iron', { bias: .04 }); if (w > 9) { P.begin().ball(w - 3.4, -24, 1.5, 1.7).commit('gold', { edge: 1 }); P.begin().poly([[w * .3, -40], [w * .66, -40], [w * .66, -33], [w * .3, -33]], { flat: [0, 0] }).commit('ink'); }
    },
    taupe(P, u) { // elle sort du plancher, le museau rose en l'air, les joues pleines de minerai
      const y = 12 - 14 * u; P.begin(1.6).ball(0, y - 4, 6.4, 8).ball(-5, y - 3, 3.6, 3.4).ball(5, y - 3, 3.6, 3.4).commit('leather', { bias: -.16 }); P.begin(.6).limb(0, y - 6, 2.6, 0, y - 9, 1.6).commit('scar', { edge: 1, bias: .06 }); P.stamp(['pp'], -.5, y - 10, { p: ['scar', .95] }); for (const s of [-1, 1]) { P.dot(s * 3.4, y - 8, 'ink', .02); P.dot(s * 3.4 - 1, y - 9, 'eyewhite', .9); P.begin().poly([[s * 6, y - 1], [s * 8, y - 3], [s * 7.4, y]], { bevel: .6 }).commit(s < 0 ? 'j2' : 'm0', { edge: 1 }); }
      P.begin().poly([[-11, 0], [11, 0], [11, 14], [-11, 14]]).commit('ink'); for (let i = 0; i < P.mat.length; i++) if (i >= (P.oy + 1) * P.w) P.mat[i] = 0; // sous le plancher
      for (const s of [-1, 1]) { P.begin().ball(s * 8, -.6, 2.8, 1.8).commit('scar', { bias: .1 }); for (const d of [-1.6, 0, 1.6]) P.dot(s * 8 + d, .6, 'fang', .9); } for (const [x, a] of [[-13, -.5], [13, .5], [-5, .9]]) { P.use(xf(x, 1, a)).begin().poly([[-3.4, -1.4], [3.4, -1.4], [3.4, 1.2], [-3.4, 1.2]], { bevel: .8 }).commit('dalle', { bias: .1 }); } P.use(null);
    },
    chapeau(P) { P.begin().ball(0, -1.2, 7, 1.6).commit('leather', { bias: -.06 }); P.begin().poly(spline([[-4, -1.6], [-3.6, -6], [0, -5], [3.6, -6.4], [4, -1.6]], false, 3), { bevel: 2 }).commit('leather', { bias: .04 }); P.line(-3.6, -2.4, 3.6, -2.4, 'ink', .3); },
    sac(P) { P.begin().poly(spline([[-6, 0], [-8, -8], [-5, -17], [4, -18], [8, -9], [6, 0]], true, 4), { bevel: 5 }).commit('leather'); P.begin().limb(-6, -18, 2.4, 6, -19, 2.4).commit('scarf', { bias: -.1 }); for (const y of [-12, -5]) P.path([[-7, y], [0, y + 1.6], [7, y]], 'leather', .2); P.begin().ball(8, -10, 2, 2.6).commit('gold', { edge: 1 }); },
    luth(P) { P.use(xf(0, 0, -.7)).begin().ball(0, 0, 5, 4).commit('wood', { bias: .16 }); P.begin().limb(4, 0, 1, 15, 0, .9).commit('wood', { bias: -.1 }); P.dot(1, 0, 'ink', .2); P.dot(1, 1, 'ink', .2); P.line(-3, 0, 14, 0, 'fang', .8); P.use(null); },
  };
  RIG.JOBS.objet = (nom, a, b) => { const P = new Pen(100, 112, 50, 96); P.light(.5, -.7, .55); POSE[nom](P, a, b); P.finish({ rim: [-1, -1] }); return P.frame(); };

  RIG.OBJETS = { tison, registre, plume, montre, papier };
  Object.assign(RIG, { anvil, stump, hammer, tongs });
});
