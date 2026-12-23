/* icones-appel.js : l'obole, le laurier et l'enclume qui appelle. Mêmes verbes et mêmes règles que icones-guilde.js : sculptées à partir de 16 pixels de dessin, posées à la main en dessous. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { I, POSE, outils: O } = RIG.SIGNES, { at, f, S, B, L, D, T, E, deux } = O, PI = Math.PI, P = () => O.P, gd = () => O.gd;

  I.obole = () => { // une vieille pièce d'argent, pas bien ronde, avec une chouette qui te regarde
    const c = []; for (let i = 0; i < 22; i++) { const a = i * PI / 11, r = 13.4 + Math.sin(i * 2.3) * .7; c.push([Math.cos(a) * r, Math.sin(a) * r]); } f('m1', c, { bevel: 2.4, bias: .1 }); P().begin().ball(0, .4, 10.6).commit('m1', { edge: 0, bias: -.12 });
    S('m1', [[-8, -8.4], [-3.4, -6.4], [0, -5], [3.4, -6.4], [8, -8.4], [8.4, 1], [5.4, 7.6], [0, 9.8], [-5.4, 7.6], [-8.4, 1]], { bevel: 2, bias: .18, edge: 1 }); deux((d) => { B('gold', d * 4, -1.4, 3.9, 3.9, { bias: .1 }); P().begin().ball(d * 3.6, -1, 1.9).commit('ink', { edge: 0 }); D(d * 3.6 - .8, -2, 'fang', .99); });
    f('gold', [[-1.7, 1.6], [1.7, 1.6], [0, 5.4]], { bevel: .8, bias: -.05 }); if (gd()) { T([[-3, 6.4], [-1.6, 7.4]], 'm1', .2); T([[3, 6.4], [1.6, 7.4]], 'm1', .2); T([[-11, -6], [-7.6, -10.4]], 'm1', .99); } E(11, -11, 'g5', .8);
  };
  I.laurier = () => { // une couronne de laurier, nouée d'or
    deux((d) => { const p = [[1.6, 12.4], [8, 9.4], [12, 3], [12, -4.6], [8, -11]]; for (let i = 0; i < 4; i++) L('iMousse', d * p[i][0], p[i][1], 1, d * p[i + 1][0], p[i + 1][1], 1); [[4.6, 11, .9], [9.8, 6.4, .45], [12, 0, .1], [10.8, -6, -.3]].forEach(([x, y, a], i) => { for (const k of [-1, 1]) { at(d * x, y, d * (a + k * .75), 1); S('iVert', [[0, 1], [-2.5, -2.6], [0, -7.2], [2.5, -2.6]], { bevel: 1.4, bias: k > 0 ? .1 : -.06 }); if (gd()) T([[0, 0], [0, -5]], 'iVert', .2); at(); } }); });
    B('gold', 0, 12.4, 2.8, 2.4, { bias: .1 }); deux((d) => f('gold', [[d * .6, 13], [d * 5.4, 15.4], [d * 3, 11.6]], { bevel: .8, bias: d > 0 ? -.06 : .1 })); if (gd()) for (const [x, y] of [[-6.4, 3], [6.8, -1.6]]) { B('scarf', x, y, 1.5); D(x - .5, y - .5, 'scarf', .95); }
  };
  I.appel = () => { // l'enclume noire, et ce qui brûle dessus
    const feu = (m, s, o) => { at(0, -.4, 0, s); f(m, [[-7.4, 1.4], [-8.4, -4], [-5, -7.6], [-4.6, -3.8], [-1.6, -14.4], [2.4, -8.4], [3.4, -11.4], [7.6, -4.6], [7.2, 1.4]], Object.assign({ bevel: 1.6, edge: 1 }, o)); at(); }; feu('hot', 1, { glow: .34 }); feu('hot', .66, { glow: .62, edge: 0 }); feu('hot', .36, { glow: .94, edge: 0 });
    f('iNoir', [[-15, .6], [12, .6], [12, 4.6], [5, 7.4], [5, 10], [8.6, 13], [8.6, 15.4], [-8.6, 15.4], [-8.6, 13], [-5, 10], [-5, 7.4], [-9, 6]], { bevel: 1.8, bias: .06 }); if (gd()) { T([[-13, 1.6], [11, 1.6]], 'iNoir', .72); T([[-7, 14], [7, 14]], 'iNoir', .4); D(-1.6, 4.4, 'hot', .9); D(1.6, 4.4, 'hot', .8); } E(11, -11, 'g5', .8); E(-11, -8, 'g5', .5);
  };

  I.ombres = () => { // une ombre qui se redresse : une flamme noire, deux yeux, et le sol qui luit dessous
    f('nidAstre', [[-13, 13.4], [0, 9.6], [13, 13.4], [0, 16]], { bevel: 1, edge: 0 }); f('iNoir', [[-9.6, 13.6], [-11, 3], [-8, -5], [-8.6, -10.4], [-4.4, -8], [-1, -15], [2.6, -9.4], [7.6, -11.4], [7, -5], [11, 3], [9.6, 13.6], [4.6, 10.6], [0, 13.8], [-4.6, 10.6]], { bevel: 2.4, bias: .08 });
    deux((d) => { f('nidAstre', [[d * 1.8, -.4], [d * 6.4, -3.4], [d * 6, .8], [d * 3, 1.8]], { bevel: .6, edge: 0 }); });
  };

  POSE('obole', 'm1 gold', `
...44544...
.445555443.
.4dd353dd3.
4d*#d4d*#d3
4d##d4d##d2
44dd3c3dd32
4443dcb3332
.4433c3332.
.334443322.
..3333322..
...22222...`, `
.4554..
4dd4dd3
d#d3d#d
4d4c4d3
44dcb32
.33332.
..222..`);
  POSE('laurier', 'iVert gold', `
..4.....4..
.43.....43.
44.4...4.42
.43.....32.
44.4...4.42
43.......32
.433...332.
44.43.43.42
.4344c4332.
..33dcd22..
....d.c....`, `
.4...4.
44...42
.4...3.
44...42
.43.32.
.44c42.
..dcd..`);
  POSE('appel', 'iNoir hot', `
.....e.....
...e.ee....
..eefe.e...
..effeee...
.eeffffee..
.eff**ffe..
44444444445
.334444443.
....333....
...33333...
..4444444..`, `
...e...
.e.ee..
.effee.
.ef*fe.
4444445
..333..
.44444.`);
  POSE('ombres', 'iNoir nidAstre', `
.....4.....
..4.444.4..
..4444444..
.444444443.
.4de444ed3.
.44de4ed43.
.444444433.
.444444333.
.443443343.
e43e.4.e34e
.eeeeeeeee.`, `
...4...
.44444.
.44443.
4e444e3
4444433
4434343
eeeeeee`);
});
