/* objets.js : les objets de la forge, sculptés avec le même crayon que les personnages. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { xf, mul, spline, lerp } = RIG, PI = Math.PI;

  /* enclume d'Orvane : origine = milieu de la semelle, 34 px de large, table à y = −21 */
  function anvil(P, T) {
    P.use(T);
    P.begin().poly([[-11, 0], [-9.6, -4.4], [-5.6, -6.4], [5.6, -6.4], [9.6, -4.4], [11, 0]], { bevel: 2.2, curve: .3 }).commit('iron');
    P.begin().poly(spline([[-5.8, -5.6], [-4, -10], [-5.8, -14], [6.4, -14], [4.4, -10], [5.8, -5.6]], true, 3), { bevel: 3, curve: .4 }).commit('iron', { bias: -.06, shadow: [0, 1, .2] });
    P.begin().poly(spline([[-10, -20.6], [-15, -20.2], [-19.4, -18.8], [-15.4, -16.2], [-10, -14.6]], true, 4), { bevel: 3 }).commit('iron', { bias: .02 }); // bigorne
    P.begin().poly([[-11.4, -21.2], [13, -21.2], [13, -16.4], [8.4, -13], [-6.8, -13], [-11.4, -16]], { bevel: 2.4, curve: .2 }).commit('iron', { shadow: [0, 1, .22] });
    P.begin().poly([[-11.6, -21.6], [13.4, -21.6], [13.4, -19.4], [-11.6, -19.4]], { flat: [0, -.8] }).commit('iron', { bias: .1, edge: 1 }); // table polie
    P.line(10, -20.6, 11, -20.6, 'ink', .1); P.path([[-6, -17.4], [7, -17.4]], 'iron', .16);
    P.stamp(['.a.', 'aba', '.a.'], .2, -17.2, { a: ['g3', .3], b: ['g3', .9] }); // la marque du maître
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

  Object.assign(RIG, { anvil, stump, hammer, tongs });
});
