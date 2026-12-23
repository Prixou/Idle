/* armes.js : quatre familles d'armes, dix métaux. Un seul dessin par arme, partagé par la main, l'icône et la forge.
   Repère : origine = main, +x = vers la pointe. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { xf, mul, spline } = RIG;

  /* ================= ARMES =================
     repère : origine = main, +x = vers la pointe. Même dessin sur le héros et dans les icônes. */
  const { METALS, GLOWS } = RIG;
  const UP = [-.25, -.62], DOWN = [.2, .75]; // normales des deux facettes d'une lame

  function grip(P, a, b, r, m = 'leather') {
    P.begin().limb(a, 0, r, b, 0, r).commit(m);
    for (let i = a + 1; i < b; i += 2) P.line(i, -r + .4, i - .6, r - .4, null, -.2);
  }
  /* le fil (n > 0 : clair) ou la gouttière (n < 0 : sombre) d'une lame, sur les pièces posées en dernier */
  const fil = (P, pts, n = .2, w = .4) => { if (P.fin) P.sillon(pts, w, -n, [P.order, P.order - 1]); };
  function lame(P, t, T) {
    P.use(T); const m = METALS[t], g = GLOWS[t], tier = t < 6 ? t : [5, 2, 3, 5][t - 6];
    if (tier === 0) { // dague
      grip(P, -3, 3, 1.2); P.begin().ball(-3.6, 0, 1.5).commit(m);
      P.begin().poly([[4, -2.2], [9.5, -2.8], [15.4, -.2], [4, 0]], { flat: UP }).commit(m);
      P.begin().poly([[4, 0], [15.4, -.2], [10, 2.2], [4, 1.9]], { flat: DOWN }).commit(m, { edge: 0 }); fil(P, [[4.6, -1.9], [9.4, -2.4], [14.6, -.4]]); fil(P, [[5, .1], [11, 0]], -.16);
      P.begin().poly([[2.4, -3.6], [4.4, -3], [4.4, 3], [2.4, 3.6]], { bevel: 1 }).commit('gold');
    } else if (tier === 1) { // épée
      grip(P, -4, 3, 1.2); P.begin().ball(-4.8, 0, 1.7).commit(m);
      P.begin().poly([[4, -2], [21.5, -2], [26, 0], [4, 0]], { flat: UP }).commit(m);
      P.begin().poly([[4, 0], [26, 0], [21.5, 2], [4, 2]], { flat: DOWN }).commit(m, { edge: 0 });
      if (P.fin) { fil(P, [[5, -.1], [18.6, -.1]], -.26, .55); fil(P, [[5, .7], [18.4, .7]], .16, .35); fil(P, [[4.6, -1.7], [21.4, -1.7], [25.4, -.1]], .2); fil(P, [[4.6, 1.7], [21.4, 1.7]], .14); } else P.line(6, 0, 17, 0, m, .1);
      P.begin().poly([[2.4, -4.8], [4.4, -4.2], [4.7, 0], [4.4, 4.2], [2.4, 4.8]], { bevel: 1 }).commit('gold', { bias: -.1 });
    } else if (tier === 2) { // sabre
      grip(P, -4, 3, 1.2, 'cloth');
      const up = [], mid = [], lo = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8, x = 4 + 22.5 * t, y = -4.6 * t * t, w = 2.1 * (1 - Math.pow(t, 6)); up.push([x - t * 1.2, y - w]); mid.push([x + .5 * t, y + .3]); lo.push([x, y + w]); }
      P.begin().poly(up.concat(mid.slice().reverse()), { flat: UP }).commit(m);
      P.begin().poly(mid.concat(lo.slice().reverse()), { flat: DOWN }).commit(m, { edge: 0 }); fil(P, up.slice(0, 7).map(([x, y]) => [x + .4, y + 1]), -.22, .45); fil(P, lo.map(([x, y]) => [x, y - .4]), .22);
      P.begin().poly(spline([[4.6, -3.6], [4.6, 3], [1, 4.6], [-4.4, 2.8], [-4.4, 1.4], [1, 3], [2.8, 1.8], [2.8, -3.6]], true, 3), { bevel: 1 }).commit('gold');
      P.begin().ball(-4.6, .2, 1.6).commit('gold');
    } else if (tier === 3) { // lame large, gravée
      grip(P, -5, 3, 1.3, 'dark');
      P.begin().poly([[4, -2.4], [9, -3.6], [20, -4.4], [29, 0], [4, 0]], { flat: UP }).commit(m);
      P.begin().poly([[4, 0], [29, 0], [20, 4.4], [9, 3.6], [4, 2.4]], { flat: DOWN }).commit(m, { edge: 0 }); fil(P, [[5, -2.3], [9, -3.2], [20, -4], [28.4, -.2]], .22, .5); fil(P, [[5, 2.3], [9, 3.2], [20, 4], [28, .4]], .16, .5); fil(P, [[7, -1.8], [19, -2.4]], -.16); fil(P, [[7, 1.8], [19, 2.4]], -.16);
      P.line(8, 0, 21, 0, g, .75); for (let i = 0; i < 4; i++) P.dot(9.5 + i * 3.4, i & 1 ? 1.4 : -1.4, g, .5);
      P.begin().poly([[1.8, -6.2], [5.4, -4], [4.6, 0], [5.4, 4], [1.8, 6.2], [3, 2], [3, -2]], { bevel: 1.2 }).commit(m, { bias: .04 });
      P.begin().ball(3.8, 0, 1.3).commit(g); P.begin().ball(-5.8, 0, 1.6).commit(m);
    } else if (tier === 4) { // faux : le croissant regarde l'ennemi
      P.begin().limb(-15, 0, 1.2, 25, 0, 1.2).commit('dark', { bias: .12 });
      for (let i = -13; i < 22; i += 5) P.line(i, -1, i + .8, 1, m, .55);
      P.begin().poly([[-18, 0], [-14.4, -1.8], [-14.4, 1.8]], { bevel: 1.2 }).commit(m);
      const out = spline([[26.5, -3], [28, 2], [25, 10.5], [16, 17.6], [5, 19.5]], false, 5), inn = spline([[5, 19.5], [14.5, 14], [20, 8.4], [22.4, 2.5], [22.4, -3]], false, 5);
      P.begin().poly(out.concat(inn), { bevel: 2.8 }).commit(m); fil(P, out.slice(2).map(([x, y]) => [x - 1, y - .8]), -.18, .6);
      P.path(spline([[5, 19.5], [14.5, 14], [20, 8.4], [22.4, 2.5]], false, 4), g, .55);
      P.begin().poly([[20.6, -3.4], [22, -7.4], [25.4, -4.4], [28, -5.4], [27.6, 2], [21, 2]], { bevel: 1.4 }).commit(m, { bias: -.02 });
      P.path([[21.8, -1.6], [24.6, .4], [27, .2]], g, .4);
    } else { // espadon
      grip(P, -8, 3, 1.3, 'scarf');
      P.begin().poly([[-11, 0], [-8.8, -2.2], [-6.8, 0], [-8.8, 2.2]], { bevel: 1.2 }).commit(m);
      P.begin().poly([[4, -2.6], [7, -4.4], [11.5, -3.2], [30, -3.8], [38, 0], [4, 0]], { flat: UP }).commit(m);
      P.begin().poly([[4, 0], [38, 0], [30, 3.8], [11.5, 3.2], [7, 4.4], [4, 2.6]], { flat: DOWN }).commit(m, { edge: 0 }); fil(P, [[7.4, -4], [11.5, -2.8], [30, -3.4], [37, -.2]], .24, .5); fil(P, [[7.4, 4], [11.5, 2.8], [30, 3.4], [37, .2]], .16, .5);
      P.begin().poly([[7, -.9], [29, -.9], [33, 0], [29, .9], [7, .9]], { bevel: 0 }).commit(g, { edge: 0, glow: .8 });
      P.begin().poly(RIG.spline([[2.2, -7.4], [4, -6.6], [4.4, -2.4], [7, -3.2], [6, 0], [7, 3.2], [4.4, 2.4], [4, 6.6], [2.2, 7.4], [2, 2.4], [2, -2.4]], true, 3), { bevel: 1.3 }).commit(m, { bias: .05 });
      P.begin().ball(3.8, 0, 1.4).commit('g3', { edge: 1 });
    }
    P.use(null);
  }

  function masse(P, t, T) {
    P.use(T); const m = METALS[t], g = GLOWS[t], L = 17 + Math.min(t, 6) * .8, h = 5.4 + Math.min(t, 6) * .5, w = 3.4 + Math.min(t, 6) * .35;
    P.begin().limb(-7, 0, 1.2, L + 3, 0, 1.2).commit('wood', { bias: .06 }); grip(P, -6, 2, 1.5); P.begin().ball(-7.6, 0, 1.7).commit(m);
    P.begin().poly([[L - w, -h], [L + w, -h], [L + w + .8, -h * .5], [L + w + .8, h * .5], [L + w, h], [L - w, h], [L - w - .8, h * .5], [L - w - .8, -h * .5]], { bevel: 1.8 }).commit(m);
    if (P.fin) { const id = [P.order]; for (const v of [-.45, .45]) { P.sillon([[L - w, h * v], [L + w, h * v]], .45, .24, id); P.sillon([[L - w, h * v - .7], [L + w, h * v - .7]], .35, -.14, id); } P.sillon([[L + w - .4, -h * .8], [L + w - .4, h * .8]], .5, -.2, id); } else { P.line(L - w, -h * .45, L + w, -h * .45, m, .12); P.line(L - w, h * .45, L + w, h * .45, m, .12); } P.begin().ball(L, 0, 1.6).commit(t > 2 ? g : 'gold'); P.use(null);
  }
  function dagues(P, t, T) { // une seule des deux : le corps dessine l'autre dans l'autre main
    P.use(T); const m = METALS[t], g = GLOWS[t], L = 13.5 + Math.min(t, 6) * .8, c = 1.4 + (t % 6) * .5;
    grip(P, -3, 2.4, 1.1, 'dark'); P.begin().ball(-3.6, 0, 1.4).commit(m);
    P.begin().poly([[3.4, -2], [L * .6, -2.4 - c * .4], [L, -c], [3.4, .1]], { flat: UP }).commit(m); P.begin().poly([[3.4, .1], [L, -c], [L * .62, 1.6], [3.4, 1.9]], { flat: DOWN }).commit(m, { edge: 0 });
    P.begin().poly([[2, -3.2], [3.8, -2.6], [3.8, 2.6], [2, 3.2]], { bevel: 1 }).commit(t > 2 ? m : 'gold'); if (t > 2) P.line(5, 0, L * .7, -.4, g, .7); P.use(null);
  }
  function lance(P, t, T) {
    P.use(T); const m = METALS[t], g = GLOWS[t], L = 31 + Math.min(t, 6);
    P.begin().limb(-20, 0, 1.1, L - 8, 0, 1.1).commit(t > 3 ? 'dark' : 'wood', { bias: .1 }); P.begin().poly([[-23, 0], [-19.4, -1.6], [-19.4, 1.6]], { bevel: 1 }).commit(m); grip(P, -3, 3, 1.4);
    P.begin().poly([[L - 9, -1.4], [L - 6, -3.6 - (t % 6) * .3], [L, 0], [L - 9, 0]], { flat: UP }).commit(m); P.begin().poly([[L - 9, 0], [L, 0], [L - 6, 3.6 + (t % 6) * .3], [L - 9, 1.4]], { flat: DOWN }).commit(m, { edge: 0 });
    P.begin().limb(L - 11, 0, 1.7, L - 9, 0, 1.7).commit(t > 2 ? g : 'gold'); P.use(null);
  }

  /* fiche d'une arme : longueur, et distance de la seconde main sur le manche (0 : une seule main) */
  const LAME = [15, 26, 27, 29, 28, 38, 38, 27, 29, 38], DEUX = [0, 0, 0, 0, 11, -5, -5, 0, 0, -5];
  function fiche(famille, t) {
    if (t < 0) return { L: 12, two: 0 }; if (famille === 'masse') return { L: 22 + Math.min(t, 6) * .8, two: -5 }; if (famille === 'jumelles') return { L: 14 + Math.min(t, 6) * .8, two: 0, paire: true }; if (famille === 'lance') return { L: 31 + Math.min(t, 6), two: -11 };
    return { L: LAME[t], two: DEUX[t] };
  }
  const DESSIN = { lame, masse, jumelles: dagues, lance };
  RIG.ARMES = { dessin: (P, famille, t, T) => DESSIN[famille || 'lame'](P, t, T), fiche, DESSIN, grip, UP, DOWN };
});
