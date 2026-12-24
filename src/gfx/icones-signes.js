/* icones-signes.js : toutes les icônes qui ne sont pas de l'équipement. RIG.JOBS.signe(id, n) → { w: n, h: n, px }.
   À partir de 16 pixels de dessin, l'icône est sculptée au crayon dans une boîte de ±16 ; à 12 et 8 pixels elle est
   posée à la main, pixel par pixel (table G, plus bas). RIG.JOBS.signeObjet : une pièce d'équipement et l'éclat de sa qualité. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Pen, mat, xf, spline, clamp, METAL, SOFTMETAL } = RIG, PI = Math.PI, TAU = PI * 2;
  mat('iGelee', '#08301c', ['#0f5a34', '#1f8f4a', '#4cc45a', '#a2ec74', '#eaffc0'], { amb: .26, dif: .52, spec: .4, pow: 14 });
  mat('iMembrane', '#1c0818', ['#3a1030', '#6a1e48', '#a23a5e', '#d86a78', '#f6b09a'], { amb: .24, dif: .6 });
  mat('iPapier', '#3a2014', ['#7a5030', '#b88a54', '#dcb87c', '#f2dca8', '#fff6d8'], { amb: .34, dif: .56 });
  mat('iVert', '#0c3a1c', ['#1a6a2c', '#2f9e38', '#5cd24a', '#a8f47a', '#f0ffc8'], { curve: SOFTMETAL });
  mat('iEcaille', '#0a0830', ['#1a1458', '#2c2a90', '#3c5cc0', '#4fb0c4', '#b4f0dc', '#ffe6f6'], { curve: METAL });
  mat('iMousse', '#06141c', ['#0c2a2a', '#164238', '#26624a', '#4a8a58', '#8ab86a'], { amb: .2, dif: .62 });
  mat('iGres', '#241420', ['#4a2c38', '#7c4c48', '#b07854', '#dcaa72', '#f8dca4'], { amb: .2, dif: .66 });
  mat('iRose', '#4a0e48', ['#8a2a80', '#d054b0', '#ff92cc', '#ffd0e4', '#ffffff'], { curve: SOFTMETAL });
  mat('iNoir', '#050309', ['#120c1c', '#221a34', '#3a3054', '#5e5480', '#9a92b8', '#dcd6f0'], { curve: METAL });

  /* ---- l'outillage : un crayon en cours, des verbes d'une lettre ---- */
  let P, n, k, gd, apres = []; // gd : assez grand pour les détails fins
  const at = (x = 0, y = 0, a = 0, s = 1, sy) => P.use(xf(x * k, y * k, a, s * k, sy == null ? undefined : sy * k));
  const f = (m, pts, o = {}) => P.begin().poly(pts, o).commit(m, o);                                   // polygone biseauté
  const S = (m, pts, o = {}) => f(m, spline(pts, true, 4), o);                                          // le même, arrondi
  const F = (m, pts, nx, ny, o = {}) => f(m, pts, Object.assign({ flat: [nx, ny], edge: 0 }, o));       // facette franche
  const B = (m, x, y, rx, ry = rx, o = {}) => P.begin().ball(x, y, rx, ry, o.r || 0).commit(m, o);
  const L = (m, ax, ay, ra, bx, by, rb, o = {}) => P.begin().limb(ax, ay, ra, bx, by, rb).commit(m, o);
  const D = (x, y, m, t) => P.dot(x, y, m, t);
  const T = (pts, m, t) => P.path(pts, m, t);
  const deux = (g) => { g(1); g(-1); };
  const R = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const E = (x, y, m, t = .8) => apres.push([x, y, m, t]);                                              // étincelle posée après le contour
  const branches = (r, q, nb = 4, x = 0, y = 0, a0 = -PI / 2) => { const p = []; for (let i = 0; i < nb * 2; i++) { const a = a0 + i * PI / nb, l = i & 1 ? q : r; p.push([x + Math.cos(a) * l, y + Math.sin(a) * l]); } return p; };
  /* aplat : une teinte exacte, sans lumière */
  function A(m, t, pts) { P.begin().poly(pts, { bevel: 0 }); for (let y = Math.max(0, P.y0); y <= Math.min(n - 1, P.y1); y++) for (let x = Math.max(0, P.x0); x <= Math.min(n - 1, P.x1); x++) if (P._in(y * n + x)) P._dot(x, y, m, t); }

  /* ---- formes qui reviennent ---- */
  const COEUR = [[0, -6.4], [3.6, -10.8], [9, -11.6], [13.4, -7], [12.4, 0], [6.4, 7.6], [0, 13.4], [-6.4, 7.6], [-12.4, 0], [-13.4, -7], [-9, -11.6], [-3.6, -10.8]];
  const ECU = [[-11, -11.4], [0, -14], [11, -11.4], [11, 0], [7.4, 7.6], [0, 14], [-7.4, 7.6], [-11, 0]];
  const FEU = [[1, -14.4], [3.4, -8], [8.4, -3.4], [10, 5], [6, 12], [0, 14], [-6, 12], [-10, 5], [-8, -2.4], [-5.4, -6], [-4, -1.4], [-1.4, -6]];
  const ech = (p, s, x = 0, y = 0, sy = s) => p.map(([a, b]) => [x + a * s, y + b * sy]);
  function flamme(x, y, s, m = 'hot', tons = [.12, .42, .62, .9]) {
    at(x, y, 0, s); P.begin().poly(spline(FEU, true, 3), { bevel: 0 }).commit(m, { glow: tons[0] }); P.begin().poly(spline(ech(FEU, .76, 0, 2.6), true, 3), { bevel: 0 }).commit(m, { edge: 0, glow: tons[1] });
    P.begin().poly(spline(ech(FEU, .54, .3, 5), true, 3), { bevel: 0 }).commit(m, { edge: 0, glow: tons[2] }); P.begin().poly(spline(ech(FEU, .3, .4, 8), true, 3), { bevel: 0 }).commit(m, { edge: 0, glow: tons[3] }); at();
  }
  function epee(x, y, a, s = 1, m = 'm1', miroir, l = 20) {
    at(x, y, a, s, miroir ? -s : s); L('leather', -5.6, 0, 1.4, -1, 0, 1.4, { bias: .08 }); B('gold', -6.8, 0, 2);
    F(m, [[0, -2.7], [l - 5, -2.7], [l, 0], [0, 0]], -.1, -.6, { edge: 2, bias: .1 }); F(m, [[0, 0], [l, 0], [l - 5, 2.7], [0, 2.7]], .2, .75); f('gold', [[-1.6, -5.2], [1.2, -5.2], [1.6, 5.2], [-1.2, 5.2]], { bevel: 1.4 }); at();
  }
  function ecu(m, bord, s = 1, x = 0, y = 0) {
    f(bord, ech(ECU, s, x, y), { bevel: 2 * s }); const i = ech(ECU, s * .76, x, y - .1 * s), c = [x, y - .1 * s]; // quatre quartiers à facettes
    F(m, [i[7], i[0], i[1], c], -.35, -.55, { edge: 2 }); F(m, [i[1], i[2], i[3], c], .2, -.35); F(m, [i[3], i[4], i[5], c], .6, .5); F(m, [i[5], i[6], i[7], c], -.2, .35);
  }
  function piece(x, y, r, m = 'gold') { B(m, x, y, r, r); P.begin().ball(x, y, r * .72).commit(m, { edge: 0, bias: -.2 }); P.begin().ball(x, y, r * .6).commit(m, { edge: 0, bias: .02 }); }
  function gemme(m, x, y, rx, ry) { // taille émeraude, facettes franches
    const o = [[-.5, -1], [.5, -1], [1, -.45], [1, .4], [.45, 1], [-.45, 1], [-1, .4], [-1, -.45]].map(([a, b]) => [x + a * rx, y + b * ry]), N = [[0, -.8], [.6, -.6], [.85, .1], [.6, .7], [0, .85], [-.5, .5], [-.7, 0], [-.6, -.6]];
    for (let i = 0; i < 8; i++) F(m, [o[i], o[(i + 1) % 8], [x, y]], N[i][0], N[i][1], { edge: i ? 0 : 2 }); { const q = o.map(([a, b]) => [x + (a - x) * .54, y + (b - y) * .54]); F(m, q, 0, 0, { bias: -.26 }); F(m, [q[7], q[0], q[1], [x - rx * .5, y + ry * .3]], 0, 0, { bias: .04 }); } T([[x - rx * .3, y - ry * .3], [x + rx * .1, y - ry * .42]], m, .99);
  }
  function cristal(m, x, y, w, h, a = 0, x0 = 0, y0 = 0) { at(x0 + x, y0 + y, a); F(m, [[-w, 0], [-w * 1.15, -h * .68], [-w * .1, -h], [-w * .1, 0]], -.55, -.45, { edge: 2 }); F(m, [[-w * .1, 0], [-w * .1, -h], [w, -h * .62], [w * .9, 0]], .62, .15); if (gd) T([[-w * .7, -h * .2], [-w * .75, -h * .62]], m, .97); at(); }
  function fleche(m, a, o) { at(0, 0, a); f(m, [[0, -13.4], [12, -1], [5.4, -1], [5.4, 12.6], [-5.4, 12.6], [-5.4, -1], [-12, -1]], Object.assign({ bevel: 2.6 }, o)); at(); }
  function crane(m, x, y, s, oeil = ['ink', .2]) {
    at(x, y, 0, s); P.begin(1).ball(0, -3, 11.6, 10.4).commit(m); f(m, [[-6.6, 4], [6.6, 4], [6, 12.4], [-6, 12.4]], { bevel: 2, bias: -.04 }); deux((d) => { B('ink', d * 5, -.6, 3.5, 3.9, { edge: 0 }); D(d * 5, .4, oeil[0], oeil[1]); if (gd) D(d * 5 + 1 / k / s, .4, oeil[0], oeil[1]); });
    f('ink', [[0, 3], [1.8, 6.4], [-1.8, 6.4]], { bevel: 0, edge: 0 }); for (const i of gd ? [-3, 0, 3] : [-2, 2]) T([[i, 9.2], [i, 12]], 'ink', .3); at();
  }
  function marteau(x, y, a, s = 1, m = 'iron') { at(x, y, a, s); L('wood', -13, 0, 1.6, 6, 0, 1.6, { bias: .12 }); L('leather', -13, 0, 1.9, -8, 0, 1.9); f(m, [[3, -9], [10.6, -9], [11.4, -6], [11.4, 6], [10.6, 9], [3, 9], [2.4, 6], [2.4, -6]], { bevel: 2.4, bias: .12 }); F(m, [[2.6, -9.4], [11, -9.4], [11.4, -6.6], [2.4, -6.6]], -.1, -.6, { edge: 1, bias: .14 }); f('gold', R(2.2, -2.2, 9.4, 4.4), { bevel: 1.2 }); at(); }

  /* ================= les dessins, à partir de 16 pixels ================= */
  const I = {};
  /* ---- minerais : dix roches qui montrent leur métal ---- */
  const GANGUE = ['brick', 'brick', 'char', 'stone', 'char', 'dark', 'char', 'brick', 'stone', 'dark'], FORME = ['p', 'v', 'v', 'c', 'c', 'p', 'c', 'p', 'c', 'c'];
  function minerai(t) {
    const g = GANGUE[t], m = 'm' + t, j = t === 3 || t === 4 || t >= 8 ? 'j' + t : m, F0 = FORME[t], h = F0 === 'c' ? 3 : 0; // les cristaux poussent au-dessus : la roche descend
    if (h) for (const [x, y, w, H, a] of [[-6, 3, 3.4, 13, -.5], [7, 3, 3, 12, .52], [.6, 2, 4.4, 17.4, .04], [-1.6, 5, 2.6, 9, -.2]]) cristal(j, x, y, w, H, a);
    F(g, [[-13.4, 11], [-14, 2 + h], [-8, -7 + h * 1.6], [-3, 3 + h], [-4, 13.4]], -.6, .05, { edge: 2 }); F(g, [[-8, -7 + h * 1.6], [2, -10 + h * 2], [9, -6 + h * 1.6], [4, 2 + h], [-3, 3 + h]], -.15, -.75, { bias: .1 });
    F(g, [[-3, 3 + h], [4, 2 + h], [7, 13.4], [-4, 13.4]], .1, .3); F(g, [[9, -6 + h * 1.6], [14, 2 + h], [13, 11.4], [7, 13.4], [4, 2 + h]], .65, .35);
    if (F0 === 'p') { for (const [x, y, r] of [[-7, -1, 4.6], [4.6, -5, 5.4], [9, 6, 3.8], [-1.6, 8, 3.6]]) { B(m, x, y, r, r * .92); if (gd) D(x - r * .4, y - r * .5, m, .99); } if (t === 5 && gd) for (const [x, y] of [[-3, 1], [10, 0], [-10, 8]]) D(x, y, 'g3', .9); }
    else if (F0 === 'v') { P.begin(1).limb(-12, 6, 1.4, -5, 0, 2.6).limb(-5, 0, 2.6, 1, 3, 1.8).limb(1, 3, 1.8, 6, -6, 3).limb(1, 3, 1.8, 5, 11, 2.4).commit(m); B(m, -5, -1, 3.4); B(m, 7, -5.4, 4); B(m, 6, 9, 3.2); if (gd) { D(-6, -3, m, .99); D(6, -7, m, .99); D(5, 8, m, .99); } }
    else { if (gd) T([[-9, 4], [-6, 8], [-7, 11]], m, .8); }
    if (t === 4 || t >= 8) { E(-11, -8, 'g' + t, .7); E(12, -8, 'g' + t, .4); E(5, -14, 'g' + t, .9); }
  }
  /* ---- lingots : un pain de métal posé en biais, froid ou ardent ---- */
  const PAIN = { haut: [[-5.6, -9.6], [12.4, -4.6], [6.4, .4], [-11.4, -4.6]], creux: [[-4.8, -7.6], [8.6, -3.9], [5.4, -1.4], [-7.8, -5.1]], face: [[-11.4, -4.6], [6.4, .4], [7.6, 10.4], [-14, 4.4]], bout: [[6.4, .4], [12.4, -4.6], [14.8, 4], [7.6, 10.4]] };
  function lingot(t) {
    const m = 'm' + t; F(m, PAIN.haut, -.12, -.56, { edge: 2, bias: .04 }); F(m, PAIN.creux, .3, .4, { edge: 1 }); F(m, PAIN.face, -.3, .42, { edge: 1 }); F(m, PAIN.bout, .75, .2, { edge: 1 }); T([[-11.4, -4.2], [6.4, .8]], m, .95); T([[6.8, 1], [7.8, 9]], m, .6);
    at(-3, 2.4); f(m, [[-3.6, -2.9], [3.8, -.8], [4.2, 3.2], [-4, .9]], { bevel: 1, bias: -.14 }); T([[-2, -1], [2, .2]], m, .95); T([[0, -.4], [.2, 2]], m, .95); at(); // la marque de l'enclume
    if (t > 2) { E(-12, -9, 'g' + t, .8); E(13, -9, 'g' + t, .4); }
  }
  function ardent(t) { // le cœur blanc, les bords qui ont déjà repris leur métal
    const g = 'g' + t, m = 'm' + t, c = (p, w, o = {}) => P.begin().poly(p, { bevel: 0 }).commit('hot', Object.assign({ glow: w, edge: 0 }, o)); at(0, 2);
    F(m, PAIN.haut, -.12, -.5, { edge: 2 }); F(m, PAIN.face, -.3, .42); F(m, PAIN.bout, .75, .2);
    c([[-5.4, -8.8], [11, -4.4], [6.2, -.4], [-10, -4.8]], .72); c(PAIN.creux, .92); c([[-10.6, -3.8], [6.4, 1], [7, 6.8], [-12, 1.6]], .56); c([[-10.8, -3.8], [6.4, 1], [6.8, 4], [-11.6, -1]], .72); c([[7, 1], [12, -3.6], [13, 1], [7.4, 6.6]], .38); T([[-10.8, -4.2], [6.4, .8]], 'hot', .99);
    T([[-4, 1], [0, 2]], 'hot', .3); T([[-2, 1.8], [-1.8, 3.6]], 'hot', .3); at();
    for (let i = 0; i < 7; i++) { const a = -PI * (.1 + i * .133), r = 12.6 + (i & 1) * 2, q = i & 1 ? g : 'hot'; E(Math.cos(a) * r, 1 + Math.sin(a) * r, q, .7); if (gd) E(Math.cos(a) * (r + 1.5), 1 + Math.sin(a) * (r + 1.5), q, .36); }
  }
  for (let t = 0; t < 10; t++) { I['minerai-' + t] = () => minerai(t); I['lingot-' + t] = () => lingot(t); I['ardent-' + t] = () => ardent(t); }

  /* ---- composants de zone ---- */
  I['composant-0'] = () => { S('iGelee', [[-3, -11], [6, -11], [12, -4], [13.4, 6], [10, 12.4], [0, 13.4], [-10, 12.4], [-13.4, 6], [-10, -5]], { bevel: 7, curve: .5 }); B('iGelee', 3, 6, 5.4, 4.6, { edge: 0, bias: .16 }); B('iGelee', 6, -13, 2.2); P.begin().ball(-6, -4, 3, 2, -.7).commit('iGelee', { edge: 0, bias: .7 }); D(-9.6, 1.6, 'iGelee', .97); B('iGelee', 7, 0, 1.7, 1.7, { edge: 1, bias: .2 }); if (gd) D(-4, 7, 'iGelee', .9); };
  I['composant-1'] = () => { S('fang', [[-10.4, -11], [-2, -13], [5, -8], [9.4, 1], [12.4, 13], [2, 7.6], [-6, 1], [-11, -5]], { bevel: 5, curve: .3 }); S('maw', [[-13, -9], [-8, -14], [-1.4, -13.4], [-1.6, -8], [-6.4, -2.4], [-11.4, -3.6]], { bevel: 3 }); T([[1, -6], [5.4, 0], [8.4, 6]], 'fang', .99); if (gd) { T([[-3, -3], [1, 2.6]], 'fang', .3); T([[2, 4], [6, 7.6]], 'fang', .3); D(-8, -10, 'maw', .95); } };
  I['composant-2'] = () => { // un pan d'aile, ses doigts d'os
    f('iMembrane', [[-10, -12], [13.4, -8], [10.4, -1], [12, 5], [6, 5.4], [4, 12.6], [-2, 8], [-8, 13.4], [-9.4, 2]], { bevel: 1.6, curve: .4, tex: (x, y) => -.012 * (y / k) }); for (const [x, y] of [[13.4, -8], [12, 5], [4, 12.6], [-8, 13.4]]) { L('iMembrane', -10, -12, 1.5, x, y, .5, { bias: -.3, edge: 1 }); }
    if (gd) { T([[-3, -8], [8, -5]], 'iMembrane', .9); T([[-4, -4], [6, 3]], 'iMembrane', .82); T([[-8, -4], [-5, 5]], 'iMembrane', .9); } P.begin().lock(-10.4, -10, -2, -5, 4, 1).commit('fang'); B('fang', -10, -11, 2.6);
  };
  I['composant-3'] = () => { F('stone', [[-3, -14], [-10, -4], [-8, 8], [-1, 2]], -.6, -.2, { edge: 2, bias: .1 }); F('stone', [[-3, -14], [8, -9], [11, 3], [-1, 2]], .1, -.55, { bias: .06 }); F('stone', [[-8, 8], [-1, 2], [11, 3], [3, 14]], .4, .5); { const z = [[-2, -9], [4, -5], [-2, 0], [4, 4], [0, 10]]; P.begin(.4); for (let i = 1; i < z.length; i++) P.limb(z[i - 1][0], z[i - 1][1], 1.2, z[i][0], z[i][1], 1.2); P.commit('g3', { glow: .3 }); T(z, 'g3', .9); } T([[-6, -3], [-6, 3]], 'g3', .4); T([[8, -5], [8, 0]], 'g3', .4); E(-11, -10, 'g3', .8); E(12, -8, 'g3', .5); E(-12, 10, 'g3', .3); };
  I['composant-4'] = () => { // plaque d'armure noire, fêlée de violet
    f('iNoir', [[-11, -10], [-4, -13], [10, -12], [13, -3], [8, 3], [10, 9], [0, 14], [-9, 10], [-13, 1]], { bevel: 3, curve: .5 }); T([[-10, 4], [-3, 7], [5, 6]], 'iNoir', .95); T([[-10, 6], [-3, 9], [5, 8]], 'iNoir', .06); for (const [x, y] of [[-8, -7], [7.6, -8.6], [-6, 9]]) B('gold', x, y, 1.6, 1.6);
    T([[1, -12], [-1, -7], [3, -3], [0, 1], [5, 5]], 'g4', .5); T([[3, -3], [8, -2]], 'g4', .3); T([[-1, -7], [-5, -4]], 'g4', .3); D(3, -3, 'g4', .99); D(-1, -7, 'g4', .99); E(12, 8, 'g4', .6); E(-13, -8, 'g4', .4);
  };
  I['composant-5'] = () => { // trois écailles du Ver, liserées d'aurore
    const e = (x, y, b) => { S('iEcaille', [[x - 6.6, y - 7], [x + 6.6, y - 7], [x + 7.6, y], [x + 4, y + 6.4], [x, y + 8.6], [x - 4, y + 6.4], [x - 7.6, y]], { bevel: 2, curve: .7, bias: b, shadow: [0, 1, .3] }); T([[x, y - 5], [x, y + 5]], 'iEcaille', .72); T([[x - 5, y + 5], [x, y + 7.6], [x + 5, y + 5]], 'iRose', .7); }; e(0, 5.6, -.06); e(-7, -4, -.02); e(7, -4, -.14); E(13, 9, 'g8', .8); E(-13, 10, 'iRose', .6); };
  I['composant-6'] = () => { S('j2', [[0, -14.4], [4.4, -6], [9.4, 1.4], [9, 9], [4, 13.4], [-4, 13.4], [-9, 9], [-9.4, 1.4], [-4.4, -6]], { bevel: 7, curve: .3, bias: -.24 }); P.begin().ball(-3, 5, 5.4, 6.4).ball(-5.4, 2, 1).commit('g2', { edge: 0, glow: .2 }); B('j2', -.6, 3.4, 5.4, 6.2, { edge: 0, bias: -.3 }); D(-1, -8, 'g2', .9); if (gd) for (const [x, y, t] of [[3, 2, .9], [5.4, 7, .5], [1, 9, .9], [-1, 1, .4]]) D(x, y, 'g2', t); else D(3, 6, 'g2', .9); E(-11, -8, 'g2', .8); E(11, -7, 'g2', .4); };

  /* ---- noyaux de boss : ils brillent d'eux-mêmes ---- */
  const rayons = (m, r, nb, a0 = 0, cy = 0) => { for (let i = 0; i < nb; i++) { const a = a0 + i * TAU / nb; E(Math.cos(a) * r, cy + Math.sin(a) * r, m, .8); if (gd) E(Math.cos(a) * (r - 1.2), cy + Math.sin(a) * (r - 1.2), m, .3); } };
  I['noyau-0'] = () => { S('iGelee', [[-2, -13], [7, -11.4], [12, -4], [11.4, 5], [13, 11], [7, 9.4], [2, 13.6], [-3, 10], [-10, 11.6], [-10.6, 4], [-13, -3], [-8, -10]], { bevel: 4, curve: .4, bias: -.14 }); B('hot', 0, -1, 7.4, 7.4, { glow: .36, edge: 1 }); B('hot', 0, -1.4, 5.4, 5.4, { glow: .62, edge: 0 }); B('hot', -1, -2.4, 2.8, 2.8, { glow: .95, edge: 0 }); T([[-8.4, -6], [-4, -10]], 'iGelee', .97); D(9, 6, 'iGelee', .97); D(-9, 8, 'iGelee', .9); };
  I['noyau-1'] = () => { // cœur de bête, trois griffures qui rougeoient
    const c = ech(COEUR, .98, 0, .6); F('j7', [c[0], c[1], c[2], c[3], c[4], [0, 1]], .2, -.4, { edge: 2, bias: -.24 }); F('j7', [c[4], c[5], c[6], [0, 1]], .55, .5); F('j7', [c[6], c[7], c[8], [0, 1]], -.3, .3); F('j7', [c[8], c[9], c[10], c[11], c[0], [0, 1]], -.4, -.5, { bias: -.2 }); F('j7', [[-10.6, -6], [-6, -9.4], [-4, -6], [-8, -2]], -.4, -.7);
    for (const x of gd ? [-3.6, .6, 4.8] : [-2, 3]) { T([[x + 3, -7], [x - 1, 5]], 'hot', .56); T([[x + 2, -4], [x, 2]], 'hot', .9); } E(0, -13.4, 'hot', .7); E(-13, 7, 'hot', .5); E(12, 9, 'hot', .6); E(3, -15, 'hot', .3);
  };
  I['noyau-2'] = () => { // l'œil entre deux ailes de nuit
    deux((d) => { f('iNoir', [[0, -9], [d * 9, -14], [d * 15, -5], [d * 12, 0], [d * 13, 6], [d * 7, 6], [d * 5, 12], [0, 9.4]], { bevel: 2.4 }); T([[d * 3, -6], [d * 13, -7]], 'iNoir', .9); }); S('fang', [[-10, 0], [-4, -6.4], [4, -6.4], [10, 0], [4, 6.4], [-4, 6.4]], { bevel: 3 }); B('g4', 0, 0, 5.6, 5.8, { glow: .3, edge: 1 }); B('g4', 0, .6, 4, 4, { glow: .56, edge: 0 }); f('ink', [[0, -5], [1.6, 0], [0, 5], [-1.6, 0]], { bevel: 0, edge: 0, bias: -.4 }); D(-2.4, -2.6, 'fang', .99); if (gd) D(-3.2, -2.6, 'fang', .99); E(0, -14, 'g4', .8); E(0, 14, 'g4', .5);
  };
  I['noyau-3'] = () => { const c = ech(COEUR, 1, 0, .6); F('iGres', [c[0], c[1], c[2], c[3], [5, -1]], .1, -.6, { edge: 2, bias: .06 }); F('iGres', [c[3], c[4], c[5], [5, -1]], .7, .2); F('iGres', [c[5], c[6], [0, 3], [5, -1]], .3, .55); F('iGres', [c[0], [5, -1], [0, 3], [-5, 0]], -.1, -.1); F('iGres', [c[6], c[7], c[8], [-5, 0], [0, 3]], -.4, .4); F('iGres', [c[8], c[9], c[10], c[11], c[0], [-5, 0]], -.5, -.5, { bias: .06 });
    const z = [[1, -7], [-2, -3], [2, 1], [-1.6, 6], [0, 12]]; P.begin(.5); for (let i = 1; i < z.length; i++) P.limb(z[i - 1][0], z[i - 1][1], 1.5, z[i][0], z[i][1], 1.2); P.commit('g3', { glow: .3 }); T(z, 'g3', .99); T([[2, 1], [7, 2]], 'g3', .4); T([[-2, -3], [-7, -4]], 'g3', .4); if (gd) B('iMousse', -9, -8.6, 3.4, 2.4, { bias: .2 }); E(-13, 7, 'g3', .5); E(12, 8, 'g3', .8); };
  I['noyau-4'] = () => { // médaille de chevalier rompue, le nom gratté
    const moitie = (d) => { at(d * 1.8, d * 1.4, d * .1); const z = [[0, -12], [2.2, -6], [-2, -2], [2, 3], [-1.4, 7], [0, 12]], arc = []; for (let i = 0; i <= 8; i++) { const a = -PI / 2 + d * i * PI / 8; arc.push([Math.cos(a) * 12.4, Math.sin(a) * 12.4]); } f('gold', arc.concat(z.slice().reverse()), { bevel: 2, curve: .3 }); f('iNoir', arc.map(([x, y]) => [x * .72, y * .72]).concat(z.slice(1, 5).reverse().map(([x, y]) => [x + d * 1.4, y])), { bevel: 1.4 }); }; moitie(-1); moitie(1); at();
    T([[0, -13], [2, -6], [-1.6, -2], [2, 3], [-1, 7], [0, 13]], 'g4', .56); if (gd) T([[1, -13], [3, -6], [-.6, -2], [3, 3], [0, 7]], 'g4', .95); for (const [x, y] of [[-7, -3], [-6, 1], [6, 0], [7, 4]]) T([[x - 1.6, y], [x + 1.6, y]], 'gold', .7); E(-2, -15, 'g4', .5); E(3, 15, 'g4', .8);
  };
  I['noyau-5'] = () => { S('char', [[-3, -11], [7, -10], [12, -2], [9.4, 8], [1, 12], [-9, 9], [-12, 0], [-9, -7]], { bevel: 3, curve: .4 }); const q = (r, i, t, o) => P.begin().poly(branches(r, i, 4, 0, 0), { bevel: 0 }).commit('hot', Object.assign({ glow: t }, o)); q(15, 4.4, .4); q(11.6, 3.4, .64, { edge: 0 }); q(8, 2.4, .97, { edge: 0 }); P.begin().poly(branches(9, 2.4, 4, 0, 0, -PI / 4), { bevel: 0 }).commit('hot', { glow: .5, edge: 0 }); q(6, 2.8, .99, { edge: 0 }); for (const [x, y] of [[-8, -3], [8, 4], [-5, 8]]) D(x, y, 'iRose', .6); E(-12, -12, 'g5', .8); E(12, -11, 'iRose', .6); E(11, 12, 'g5', .5); E(-11, 12, 'iRose', .5); };
  I['noyau-6'] = () => { // une bille de vide, et l'aurore qui tourne autour
    P.begin().ball(0, 0, 14.6, 5.4, -.42).commit('g9', { glow: .1 }); P.begin().ball(0, 0, 13, 3.8, -.42).commit('g9', { glow: .3, edge: 0 }); B('dark', 0, 0, 9.4, 9.4, { bias: -.24 }); B('ink', .6, .8, 6.8, 6.8, { edge: 0, bias: -.5 }); T([[-6.6, -4.4], [-3.4, -7.4], [1, -8.4]], 'g9', .4); D(-5, -6, 'g9', .9);
    const arc = [], bas = []; for (let i = 0; i <= 10; i++) { const a = .12 * PI + i * PI * .078; const p = (rx, ry) => { const x = Math.cos(a) * rx, y = Math.sin(a) * ry; return [x * .913 + y * .407, -x * .407 + y * .913]; }; arc.push(p(14.4, 5.2)); bas.unshift(p(12, 2.4)); } P.begin().poly(arc.concat(bas), { bevel: 0 }).commit('g9', { glow: .4, grad: [.02 / k, 0] }); for (const [x, y, t] of [[1, 1, .9], [4, -2, .5], [-2, 4, .5]]) D(x, y, 'g9', t); E(-12, -10, 'g9', .5); E(11, 11, 'g9', .1); E(6, -14, 'g9', .9);
  };

  /* ---- ce qui se compte ---- */
  I.or = () => { at(4.4, 4); piece(0, 0, 9.6); at(-3, -2); piece(0, 0, 11.4); at(-3, -2); f('gold', [[-5, -5.4], [5, -5.4], [5, -1.6], [1.8, -1.6], [1.8, 5.6], [-1.8, 5.6], [-1.8, -1.6], [-5, -1.6]], { bevel: 1.4, bias: .1, edge: 1 }); at(); if (gd) T([[-10, -8], [-7, -11]], 'gold', .99); E(12, -10, 'g5', .8); };
  I.eclats = () => { for (const [x, y, w, h, a] of [[-5, 10, 3.4, 15, -.5], [7, 10, 3.2, 13, .55], [1, 12, 4.6, 24.6, .06], [-3, 13.4, 2.6, 8, -.25], [6, 13.4, 2.4, 7, .3]]) cristal('j4', x, y, w, h, a); E(-10, -9, 'g4', .8); E(11, -8, 'g4', .5); E(9, -13, 'g4', .9); };
  I.braises = () => { F('coal', [[-12, 6], [-9, -3], [0, -5], [0, 8], [-4, 13.4]], -.4, -.2, { edge: 2, bias: .2 }); F('coal', [[0, -5], [9, -3], [13, 6], [6, 13.4], [-4, 13.4], [0, 8]], .4, .1, { bias: .1 }); T([[-9, 3], [-3, 5], [0, 0], [6, 2], [8, 8]], 'hot', .3); T([[-3, 5], [-2, 11]], 'hot', .4); T([[0, 0], [2, -4]], 'hot', .56); D(0, 0, 'hot', .95); D(-3, 5, 'hot', .95); flamme(-1, -5, .62); flamme(6.4, -2.4, .34); E(-9, -10, 'hot', .6); E(9, -12, 'hot', .4); };
  I.xp = () => { P.begin().poly(branches(14.6, 5, 4), { bevel: 3 }).commit('j2'); P.begin().poly(branches(9, 3.4, 4, 0, 0, -PI / 4), { bevel: 2 }).commit('j2', { bias: .1, edge: 0 }); P.begin().poly(branches(8, 3, 4), { bevel: 0 }).commit('g2', { edge: 0, glow: .5 }); P.begin().ball(0, 0, 2.2).commit('g2', { edge: 0, glow: .99 }); E(-11, 11, 'g2', .5); E(11, -11, 'g2', .8); };
  I.renom = () => { deux((d) => { for (let i = 0; i < 5; i++) { const a = PI * (.42 - i * .2), x = Math.cos(a) * 11.4, y = Math.sin(a) * 11.4; at(d * x, y, d > 0 ? a - 1.9 : PI - a + 1.9); P.begin().lock(0, 0, 7, 0, 5, 1).commit('iVert', { bias: -.14 - i * .01 }); } at(); }); f('gold', branches(9, 3.9, 5, 0, -.6), { bevel: 2.4 }); D(-1.4, -4, 'gold', .99); f('scarf', [[-3, 11], [3, 11], [4.6, 14.4], [0, 13], [-4.6, 14.4]], { bevel: 1 }); };
  I.puissance = () => { P.begin().poly(branches(15, 9.4, 8), { bevel: 1.4 }).commit('scarf', { bias: .04 }); B('gold', 0, 0, 9.4); B('scarf', 0, 0, 7.2, 7.2, { bias: -.2 }); epee(0, 7.4, -PI / 2, .98, 'm1'); };

  /* ---- statistiques ---- */
  I.atk = () => epee(-8.4, 8.4, -PI / 4, 1.1, 'm1', 0, 27);
  I.def = () => { ecu('m1', 'iron'); if (gd) B('gold', 0, -.6, 2.4); };
  I.pv = () => { S('scarf', COEUR, { bevel: 6, curve: .34, bias: .1 }); P.begin().ball(-7, -6, 2.8, 1.9, -.7).commit('scarf', { edge: 0, bias: .6 }); };
  I.crit = () => { P.begin().poly(branches(15, 4.2, 4), { bevel: 0 }).commit('hot', { glow: .3 }); P.begin().poly(branches(11.6, 4.6, 4, 0, 0, -PI / 4), { bevel: 0 }).commit('hot', { glow: .4 }); P.begin().poly(branches(11, 3, 4), { bevel: 0 }).commit('hot', { glow: .64, edge: 0 }); B('hot', 0, 0, 4.4, 4.4, { glow: .8, edge: 0 }); B('hot', 0, 0, 2.4, 2.4, { glow: .99, edge: 0 }); };
  const ECLAIR = [[4, -14.4], [-9.4, 2.4], [-2, 2.4], [-5.4, 14.4], [9.6, -3.4], [2, -3.4], [7.4, -14.4]];
  I.vitesse = () => { f('gold', ECLAIR, { bevel: 2, bias: .1 }); T([[4, -12.6], [-5.4, .6]], 'gold', .99); T([[1, .6], [-2, 8.6]], 'gold', .97); };
  I.parade = () => { at(3, 2.4); ecu('m2', 'gold', .84); epee(-8, 8.6, -PI / 4, .9); P.begin().poly(branches(7.4, 2, 4, 7, -7.4), { bevel: 0 }).commit('g5', { glow: .5 }); B('g5', 7, -7.4, 2, 2, { glow: .99, edge: 0 }); E(1, -13, 'g5', .5); E(14, -1, 'g5', .5); };
  I.ferveur = () => { flamme(0, 0, 1, 'g8', [.05, .3, .56, .95]); E(-11, -8, 'g8', .5); E(9, -11, 'g8', .8); };
  I.garde = () => { B('iron', 0, 0, 13.6, 13.6, { bias: .06 }); B('m1', 0, 0, 10.8, 10.8, { bias: -.06 }); B('iron', 0, 0, 5.6, 5.6, { bias: .1, shadow: [0, 1, .2] }); B('gold', 0, 0, 3.6); if (gd) for (let i = 0; i < 8; i++) D(Math.cos(i * TAU / 8 + .4) * 12, Math.sin(i * TAU / 8 + .4) * 12, 'gold', .7); T([[5, -9], [8, -5], [6.4, -2]], 'ink', .2); };

  /* ---- à la forge ---- */
  I.flamme = () => { flamme(0, 0, 1); E(-9, -9, 'hot', .5); E(8, -12, 'hot', .36); };
  I.ardents = () => { ardent(0); };
  I.guigne = () => { // fer à cheval retourné, fêlé : la malchance qui s'accumule
    P.begin(.8); for (let i = 0; i < 14; i++) { const a = PI * (.86 + i * .092), b = PI * (.86 + (i + 1) * .092); P.limb(Math.cos(a) * 9.4, Math.sin(a) * 10 - 1, 3.4, Math.cos(b) * 9.4, Math.sin(b) * 10 - 1, 3.4); } P.limb(-8.6, 3, 3.4, -7, 11, 3).limb(8.6, 3, 3.4, 7, 11, 3).commit('iNoir', { bias: .08 });
    for (let i = 0; i < 5; i++) { const a = PI * (.96 + i * .27); D(Math.cos(a) * 9.4, Math.sin(a) * 10 - 1, 'ink', .1); } T([[1, -14], [-1, -11], [2, -9], [0, -7]], 'g4', .5); D(-1, -11, 'g4', .99); deux((d) => f('iNoir', R(d * 7 - 3.6, 10, 7.2, 3.6), { bevel: 1.2, bias: .14 })); E(0, 1, 'g4', .8); E(-2, 5, 'g4', .4); E(2.6, 8, 'g4', .3);
  };
  I.coupdusort = () => { L('iMousse', 0, 2, 1.3, 5, 14, 1.5, { bias: .3 }); for (let i = 0; i < 4; i++) { at(0, -2, i * PI / 2 + PI / 4); S('iVert', ech(COEUR, .56, 0, -7.6), { bevel: 3, bias: i === 0 || i === 3 ? .08 : -.1 }); T([[0, -2], [0, -7]], 'iVert', .1); } at(); B('gold', 0, -2, 2.2); E(12, -12, 'g5', .9); E(-13, 7, 'g5', .5); };
  I.catalyseur = () => { f('m1', [[-3, -9], [3, -9], [3, -3], [10.4, 7], [8.4, 13], [-8.4, 13], [-10.4, 7], [-3, -3]], { bevel: 2, curve: .3, bias: -.12 }); f('iRose', [[-5.6, 1.4], [5.6, 1.4], [9, 7], [7.6, 11.6], [-7.6, 11.6], [-9, 7]], { bevel: 2.4, bias: -.04 }); T([[-5.4, 1.4], [5.4, 1.4]], 'iRose', .95); for (const [x, y] of [[-2, 5], [3, 8], [-4, 9]]) D(x, y, 'iRose', .99); f('m1', R(-4.4, -11, 8.8, 2.8), { bevel: 1 }); f('wood', R(-2.6, -14.6, 5.2, 4), { bevel: 1, bias: .2 }); T([[-3, -2], [-7, 5]], 'm1', .99); E(8, -8, 'iRose', .8); E(-9, -5, 'iRose', .5); E(11, -13, 'iRose', .6); };
  I.marteau = () => marteau(-1.4, 1.4, -PI / 4, 1.06);
  I.trempe = () => { // la lame rouge qui plonge dans le baquet
    at(1, 0, PI / 2 - .3); F('hot', [[-14, -2.6], [6, -2.6], [6, 2.6], [-14, 2.6]], 0, 0, { edge: 2, glow: .5 }); T([[-13, -1], [6, -1]], 'hot', .9); at(); P.begin().ball(0, 3, 13, 4).commit('wood', { bias: -.1 }); B('water', 0, 3, 10.8, 2.8, { edge: 1, bias: .26 }); T([[-6, 3], [-2, 4], [4, 3]], 'water', .97);
    f('wood', [[-13, 3.4], [-9, 6.4], [0, 7.4], [9, 6.4], [13, 3.4], [11, 13], [4, 14.4], [-4, 14.4], [-11, 13]], { bevel: 2, curve: .5, bias: .06 }); T([[-12, 9], [-4, 11], [4, 11], [12, 9]], 'iron', .7); if (gd) for (const x of [-6, 0, 6]) T([[x, 7], [x * .9, 14]], 'wood', .1); for (const [x, y, r] of [[-7, -5, 3], [8, -7, 2.6], [-9, -10, 2]]) B('m2', x, y, r, r, { bias: .1 });
  };
  I.protege = () => { ecu('j5', 'gold', .92); f('gold', branches(6, 2.6, 5, 0, -1), { bevel: 1.4, bias: .1 }); rayons('g5', 15, 8, PI / 8); };
  I.serie = () => { const maille = (x, y, a, m) => { at(x, y, a); P.begin(.6); const p = [[-4, -4], [4, -4], [7.4, 0], [4, 4], [-4, 4], [-7.4, 0]]; for (let i = 0; i < 6; i++) { const q = p[(i + 1) % 6]; P.limb(p[i][0], p[i][1], 1.8, q[0], q[1], 1.8); } P.commit(m); at(); }; maille(-6.4, 6.4, -PI / 4, 'gold'); maille(6.4, -6.4, -PI / 4, 'gold'); maille(0, 0, -PI / 4, 'm1'); E(-12, -8, 'g5', .9); E(12, 9, 'g5', .5); };
  I.oeuvre = () => { // l'épée d'Orvane, droite, avec un trou d'étoile là où manque le cœur
    F('m5', [[-3.6, 4], [-3, -10], [0, -15], [0, 4]], -.4, -.3, { edge: 2 }); F('m5', [[0, 4], [0, -15], [3, -10], [3.6, 4]], .6, .2); T([[2, -9], [-1, -6], [2, -4]], 'ink', .2); f('m5', [[-11, 2], [-7, 5], [7, 5], [11, 2], [9, 8], [-9, 8]], { bevel: 1.6 }); L('leather', 0, 9, 1.7, 0, 13, 1.5, { bias: .1 }); B('gold', 0, 13.6, 2); B('gold', 0, 5.4, 4.6); B('ink', 0, 5.4, 3, 3, { bias: -.4 }); P.begin().poly(branches(3, 1, 4, 0, 5.4), { bevel: 0 }).commit('g3', { glow: .7, edge: 0 }); E(-7, -8, 'g3', .8); E(8, -11, 'g3', .5); E(-10, 12, 'g3', .4);
  };

  /* ---- navigation : cinq grandes icônes ---- */
  const N = RIG.ITEMS.NAV;
  I['nav-mine'] = () => { for (const [x, y, w, h, a] of [[7.4, 13.6, 3, 10, .3], [3.4, 13.6, 2.4, 6.4, -.1], [11.4, 13.6, 2, 5.4, .4]]) cristal('j2', x, y, w, h, a); at(-1.6, .6, -PI * .27, 1.1); L('wood', -14, 0, 1.7, 9, 0, 1.7, { bias: .12 }); L('leather', -14, 0, 2, -9.4, 0, 2); S('iron', [[5, -14.6], [10.8, -7], [12.6, 0], [10.8, 7], [5, 14.6], [6.8, 6], [7.4, 0], [6.8, -6]], { bevel: 2.2, bias: .16 }); f('gold', [[6, -2.8], [12.4, -2.6], [12.4, 2.6], [6, 2.8]], { bevel: 1.2 }); at(); if (gd) { T([[-9, -11], [-3, -11.6]], 'iron', .97); } E(12, 1, 'g2', .9); };
  I['nav-aventure'] = () => { epee(8.6, 8.8, -PI * .75, 1.1, 'm1', 1, 28); epee(-8.6, 8.8, -PI / 4, 1.1, 'm1', 0, 28); if (gd) { D(0, -1, 'm1', .99); E(-13, -3, 'g5', .5); E(13, -4, 'g5', .7); } };
  I['nav-forge'] = () => { at(); RIG.anvil(P, xf(-.4 * k, 14 * k, 0, .78 * k)); at(4.6, -7.4, -.62, .94); L('wood', -1, 0, 1.5, 13, 0, 1.5, { bias: .1 }); f('iron', [[-4, -5.4], [3, -5.4], [3, 5.4], [-4, 5.4]], { bevel: 1.8, bias: .14 }); F('iron', [[-4, -5.4], [-2, -5.4], [-2, 5.4], [-4, 5.4]], -.6, -.3, { bias: .16 }); at(); S('hot', [[-10, -2.6], [-3, -4.4], [4, -2.6]], { bevel: 0, glow: .6 }); for (const [x, y, t] of [[-9, -7, .7], [-12, -10, .4], [-5, -9, .95], [-13, -5, .6], [-8, -13, .5], [-3, -13, .3]]) E(x, y, 'hot', t); };
  I['nav-heros'] = () => { // Ilan dans l'ombre : la tignasse, deux braises, l'écharpe remontée sur le nez
    S('dark', [[-14, 14.6], [-12.6, 7], [-5, 4], [5, 4], [12.6, 7], [14, 14.6]], { bevel: 3, bias: .1 }); S('leather', [[-10, -1], [-12, -7], [-7.6, -9], [-9, -14], [-2.6, -12], [2, -15], [5, -11.4], [10.6, -11], [9.4, -6], [12, -2], [9, 4], [-9, 4]], { bevel: 4, curve: .4, bias: -.08 }); f('skin', [[-7, -6], [7, -6], [7.4, 1], [4, 7], [-4, 7], [-7.4, 1]], { bevel: 3, curve: .3, bias: -.2 });
    S('ink', [[-7, -5.4], [7, -5.4], [7, .4], [2, 1.8], [0, .6], [-2, 1.8], [-7, .4]], { bevel: 0, bias: -.2 }); f('leather', [[-8.6, -3], [-9, -9], [-2, -12], [6, -11], [9, -3], [6.6, -5.4], [4.4, -1.6], [1, -5.4], [-1.6, -1.6], [-5, -5]], { bevel: 1.8, bias: .1 }); deux((d) => { D(d * 3.6 - .4, .2, 'hot', .8); if (gd) D(d * 4.8 - .4, -.4, 'hot', .5); });
    S('scarf', [[-9.4, 5], [-4, 3.4], [0, 4.6], [4, 3.4], [9.4, 5], [10.4, 11.4], [0, 14.6], [-10.4, 11.4]], { bevel: 2.6, bias: -.06 }); if (gd) { T([[-8, 8], [-2, 9.6], [7, 7.4]], 'scarf', .2); T([[-7, 11], [0, 12.4], [8, 10.4]], 'scarf', .24); } f('scarf', [[5, 11], [10, 9.6], [13.6, 14.6], [7, 14.6]], { bevel: 1.4, bias: -.1 });
  };
  const mur = (x, y, w, h, m = 'stone', b = 0) => f(m, R(x, y, w, h), { bevel: 1.4, curve: .4, bias: b }), toit = (x, y, w, h, m) => { F(m, [[x - 1.6, y], [x + w / 2, y - h], [x + w / 2, y]], -.6, -.3, { edge: 2, bias: .08 }); F(m, [[x + w / 2, y], [x + w / 2, y - h], [x + w + 1.6, y]], .7, 0); }, feu = (x, y) => { D(x, y, 'g5', .7); D(x, y + 1 / k, 'g5', .3); };
  I['nav-cite'] = () => { mur(-13, 0, 7, 14); toit(-13, 0, 7, 8, 'cloth'); mur(6, 1, 7, 13); toit(6, 1, 7, 7.4, 'cloth'); mur(-6, -3, 12, 17, 'stone', .08); for (let i = -6; i < 6; i += 4.6) mur(i, -5.6, 2.8, 3.4, 'stone', .16); mur(-3, -10, 6, 6.6, 'stone', .04); toit(-3, -9.4, 6, 5.4, 'scarf'); S('ink', [[-3, 14.6], [-3, 8], [0, 5], [3, 8], [3, 14.6]], { bevel: 0 }); if (gd) A('hot', .3, [[-1.6, 14], [-1.6, 9.6], [0, 7.8], [1.6, 9.6], [1.6, 14]]); feu(-9.6, 4); feu(9.4, 5); feu(-.4, -7); if (gd) { feu(-9.6, 9); feu(9.4, 10); feu(-4, 1); feu(3.4, 1); } };

  /* ---- bâtiments ---- */
  I['bat-fourneau'] = () => { f('brick', [[-11, 14], [-9.4, 0], [-5.4, -11], [5.4, -11], [9.4, 0], [11, 14]], { bevel: 3, curve: .6, bias: .06 }); f('iron', R(-6.6, -13.6, 13.2, 3.4), { bevel: 1.4, bias: .1 }); f('iron', [[-10, -1.6], [10, -1.6], [10.4, 1.4], [-10.4, 1.4]], { bevel: 1.2, curve: .5 }); S('ink', [[-6, 13.6], [-6, 8], [0, 3.4], [6, 8], [6, 13.6]], { bevel: 0 }); flamme(0, 9.4, .36); for (const [x, y, t] of [[-3, -15, .6], [2, -16, .4], [4, -14.6, .8]]) E(x, y, 'hot', t); if (gd) for (const [x, y] of [[-6, -5], [2, -7], [5, -4], [-2, -8]]) T([[x, y], [x + 2, y]], 'brick', .12); };
  I['bat-galerie'] = () => { S('stone', [[-14, 14], [-12, -3], [-5, -12], [4, -13], [12, -6], [14, 14]], { bevel: 4, curve: .4 }); S('ink', [[-8, 14], [-8, -1], [0, -6], [8, -1], [8, 14]], { bevel: 0, bias: -.3 }); L('wood', -8, -2, 1.8, -9, 14, 2, { bias: .14 }); L('wood', 8, -2, 1.8, 9, 14, 2, { bias: .04 }); L('wood', -11, -4, 2, 11, -4, 2, { bias: .2 }); T([[-1.6, 4], [-5, 14]], 'iron', .8); T([[1.6, 4], [5, 14]], 'iron', .8); for (const y of gd ? [6, 9, 12] : [8, 12]) T([[-y * .36, y], [y * .36, y]], 'wood', .5); B('hot', 0, 0, 1.6, 2, { glow: .7 }); E(3, 1, 'hot', .3); if (gd) { D(-12, 5, 'j2', .8); D(-11, 8, 'j2', .9); D(11.6, 4, 'j2', .8); } };
  I['bat-comptoir'] = () => { mur(-11, -2, 22, 16, 'wood', -.1); A('ink', .3, R(-9, 0, 18, 6)); piece(-4.4, 3.4, 2.4); B('j4', 4, 3.6, 2, 2.4); f('wood', R(-13, 6, 26, 4), { bevel: 1.2, bias: .2 }); for (let i = 0; i < 5; i++) { const x = -14 + i * 5.6; f(i & 1 ? 'iPapier' : 'scarf', [[x + 1.2, -12], [x + 5.6 + (i > 2 ? -1 : .2), -12], [x + 5.8, -3], [x + 2.9, .6], [x, -3]], { bevel: 1.2, bias: .08 }); } T([[-13, -11], [13, -11]], 'iPapier', .9); if (gd) for (const x of [-7, 0, 7]) T([[x, 11], [x, 14]], 'wood', .1); };
  I['bat-garnison'] = () => { L('wood', 0, -14, .9, 0, -8, .9, { bias: .2 }); f('scarf', [[.6, -15], [10, -13.4], [6.6, -11.6], [10, -9.4], [.6, -9]], { bevel: 1.2, bias: .1 }); mur(-9, -3, 18, 17, 'stone', .06); for (const x of [-11, -3, 5]) mur(x, -8, 6, 6, 'stone', .14); f('stone', R(-11, -3.6, 22, 3), { bevel: 1, bias: .1 }); at(0, 7, 0, .42); ecu('scarf', 'gold'); at(); if (gd) { T([[-7, 3], [-4, 3]], 'stone', .16); T([[5, 11], [8, 11]], 'stone', .16); A('ink', .3, R(-6.6, 5, 1.6, 4)); A('ink', .3, R(5.6, 4, 1.6, 4)); } };
  I['bat-foyer'] = () => { f('stone', [[-13, 14], [-13, -8], [13, -8], [13, 14]], { bevel: 2, bias: .02 }); f('stone', R(-14.6, -12, 29.2, 5), { bevel: 1.6, bias: .16 }); S('ink', [[-9, 14.6], [-9, 0], [0, -6], [9, 0], [9, 14.6]], { bevel: 0, bias: -.3 }); flamme(0, 5, .74); L('wood', -7, 12.6, 1.8, 7, 13, 1.8, { bias: .1 }); D(-7, 12, 'hot', .5); D(5, 12, 'hot', .5); if (gd) for (const [x, y] of [[-12, -3], [10, -2], [-12, 5], [10.6, 6]]) T([[x, y], [x + 1.6, y]], 'stone', .1); };
  I['bat-auberge'] = () => { mur(-10, -2, 20, 16, 'iPapier', -.14); for (const x of [-9.4, 0, 9.4]) L('wood', x, -2, 1.1, x, 14, 1.1, { edge: 1 }); F('leather', [[-14, -1], [-6, -13], [7, -13], [2, -1]], -.3, -.6, { edge: 2, bias: .12 }); F('leather', [[2, -1], [7, -13], [14, -1]], .6, 0, { bias: .04 }); mur(5.6, -15, 3.6, 6, 'brick', .1); f('wood', R(2, 5, 6, 9.4), { bevel: 1, bias: .06 }); f('ink', R(-7.6, 3, 6, 6), { bevel: 0 }); A('g5', .56, R(-6.6, 4, 4, 4)); T([[-4.6, 4], [-4.6, 8]], 'wood', .2); if (gd) { T([[-13, -5], [3, -5]], 'leather', .2); T([[-10, -9], [5, -9]], 'leather', .2); D(6.4, 10, 'gold', .9); } B('m2', 10.6, -15, 1.6, 1.4); };

  /* ---- rôles des compagnons ---- */
  I['role-bouclier'] = () => { f('m1', [[-11, -13], [0, -14.6], [11, -13], [12, 0], [11, 13], [0, 14.6], [-11, 13], [-12, 0]], { bevel: 2.4 }); f('cloth', [[-8.4, -10.4], [0, -12], [8.4, -10.4], [9.2, 0], [8.4, 10.4], [0, 12], [-8.4, 10.4], [-9.2, 0]], { bevel: 1.4, curve: .6, bias: .06 }); for (const y of [-6, 8.4]) f('gold', [[0, y - 3.4], [8, y - .4], [8, y + 2.4], [0, y - .4], [-8, y + 2.4], [-8, y - .4]], { bevel: 1, bias: .06 }); B('m1', 0, 1.2, 4.2, 4.2, { shadow: [0, 1, .24] }); if (gd) deux((d) => { D(d * 9.8, -11, 'gold', .8); D(d * 9.8, 11, 'gold', .6); }); };
  I['role-seisme'] = () => { F('iGres', [[-15, 10], [-3, 6], [-1, 14.6], [-14, 14.6]], -.2, -.6, { edge: 2 }); F('iGres', [[2, 6], [15, 10], [14, 14.6], [3, 14.6]], .2, -.5, { edge: 2 }); at(0, -3, PI / 2, .96); L('wood', -12, 0, 1.6, 4, 0, 1.6, { bias: .12 }); at(); f('iron', [[-10, -2.4], [10, -2.4], [10.6, 6.4], [-10.6, 6.4]], { bevel: 2.4, bias: .14 }); f('gold', R(-2.6, -2.8, 5.2, 9.4), { bevel: 1.2 }); for (const [x, y] of [[-13, 3], [-11, -4], [13, 3], [11, -4]]) { E(x, y, 'hot', .6); } T([[0, 7.6], [1, 11], [0, 14.6]], 'hot', .6); };
  I['role-embuscade'] = () => { // capuche, deux yeux, un poignard
    S('dark', [[0, -14.6], [8, -9], [11, 2], [13, 14.6], [-13, 14.6], [-11, 2], [-8, -9]], { bevel: 5, curve: .3, bias: .24 }); S('ink', [[0, -8], [6, -3], [6.4, 4], [0, 9], [-6.4, 4], [-6, -3]], { bevel: 0, bias: -.3 }); deux((d) => { D(d * 3 - .4, 0, 'g3', .7); if (gd) D(d * 3 - .4 + d, -1, 'g3', .4); }); epee(8.6, 9, -PI * .5, .78, 'm1', 0, 22);
  };
  I['role-soin'] = () => { f('iVert', [[-4.6, -13.4], [4.6, -13.4], [4.6, -4.6], [13.4, -4.6], [13.4, 4.6], [4.6, 4.6], [4.6, 13.4], [-4.6, 13.4], [-4.6, 4.6], [-13.4, 4.6], [-13.4, -4.6], [-4.6, -4.6]], { bevel: 2.6, bias: .06 }); S('fang', ech(COEUR, .4, 0, 0), { bevel: 1.6 }); E(-10, -10, 'g3', .9); E(11, -10, 'g3', .6); E(-10, 11, 'g3', .5); };
  I['role-mecenat'] = () => { S('scarf', [[-4, -7], [4, -7], [11, 3], [10, 12], [0, 14.4], [-10, 12], [-11, 3]], { bevel: 5, curve: .5 }); f('scarf', [[-6.6, -14], [-2, -11], [0, -14.6], [2, -11], [6.6, -14], [4, -7], [-4, -7]], { bevel: 1.6, bias: .06 }); f('gold', R(-5, -8.4, 10, 3), { bevel: 1.2 }); piece(0, 4.4, 5.4); T([[0, 2], [0, 7]], 'gold', .95); piece(11, 12, 3.4); };
  I['role-rune'] = () => { livre('cloth'); at(0, -1); f('g8', branches(6.4, 2, 4), { bevel: 0, glow: .5 }); B('g8', 0, 0, 2, 2, { glow: .99, edge: 0 }); at(); E(-12, -13, 'g8', .8); E(12, -13, 'g8', .5); };

  /* ---- zones : une vignette du lieu, cadre d'or ---- */
  const plein = R(-16, -16, 32, 32);
  function cadre(peint) { peint(); const c = Math.max(1, Math.round(n / 10)); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, d = Math.min(x, n - 1 - x) + Math.min(y, n - 1 - y), b = Math.min(x, y, n - 1 - x, n - 1 - y); if (d < c) { P.mat[i] = 0; P.flag[i] = 0; } else if (b === 0 || d === c) P._dot(x, y, 'gold', d === c && b ? .9 : y === 0 || x === 0 ? .66 : .3); else if (gd && b === 1) P._dot(x, y, 'ink', .1); } }
  const pin = (x, y, h, t) => { for (const [a, b] of [[0, .5], [.26, .74], [.52, 1]]) A('iMousse', t, [[x, y - h * (1 - a)], [x - h * b * .36, y - h * (.5 - a * .9)], [x + h * b * .36, y - h * (.5 - a * .9)]]); };
  const lune = (x, y, r, m = 'g2') => { B(m, x, y, r, r, { glow: .66, edge: 0 }); if (gd) D(x + r * .4, y + r * .3, m, .3); };
  I['zone-carriere'] = () => cadre(() => { A('hot', .56, plein); A('hot', .4, R(-16, -16, 32, 8)); B('hot', -3, -5, 4.4, 4.4, { glow: .8, edge: 0 }); A('iGres', .5, [[-16, -10], [-9, -11], [-7, -3], [-1, -2], [1, 4], [7, 5], [9, 2], [16, 1], [16, 16], [-16, 16]]); A('iGres', .84, [[-16, -10], [-9, -11], [-8, -8], [-16, -7]]); A('iGres', .84, [[-7, -3], [-1, -2], [0, 0], [-7, 0]]); A('iGres', .84, [[9, 2], [16, 1], [16, 3], [8, 5]]); A('iGres', .25, [[-16, 3], [-7, 6], [1, 10], [16, 8], [16, 16], [-16, 16]]); A('iGres', .1, [[-16, 11], [0, 14], [16, 12], [16, 16], [-16, 16]]); L('wood', 11, 3, 1.1, 11, -12, .9); L('wood', 3, -12, .9, 14, -12, .9, { bias: .2 }); T([[5, -11], [5, -5]], 'ink', .2); f('m1', R(3, -5, 4.4, 3.4), { bevel: 1, bias: -.1 }); });
  I['zone-bois'] = () => cadre(() => { A('cloth', .18, plein); A('cloth', .36, R(-16, -2, 32, 20)); lune(5, -7, 4.6); for (const [x, h] of [[-12, 20], [-4, 17], [4, 14], [12, 19]]) pin(x, 11, h, .36); for (const [x, h] of [[-15, 28], [-7, 18], [15, 27]]) pin(x, 17, h, .12); A('iMousse', .05, R(-16, 11, 32, 6)); D(-1, 7, 'eyeR', .5); D(-1 + 3 / k * .8, 7, 'eyeR', .5); if (gd) { D(8, 8, 'eyeR', .4); D(10.6, 8, 'eyeR', .4); } });
  I['zone-galeries'] = () => cadre(() => { A('stone', .22, plein); A('dark', .1, spline([[-9, 16], [-10, -2], [-5, -10], [3, -11], [9, -5], [10, 16]], true, 3)); A('stone', .06, spline([[-5, 6], [-5, -2], [0, -6], [5, -2], [5, 6]], true, 3)); A('water', .3, R(-16, 6, 32, 10)); T([[-13, 9], [-6, 9]], 'water', .7); T([[2, 8], [7, 8]], 'water', .9); T([[-1, 12], [5, 12]], 'water', .7); T([[4, -10], [4, -4]], 'iron', .6); B('g8', 4, -1.6, 2.6, 3, { glow: .5, edge: 0 }); D(4, -1.6, 'g8', .99); A('stone', .5, [[-16, -10], [-10, -13], [-12, -4], [-16, 0]]); T([[-12, 1], [-9, 1]], 'stone', .6); T([[11, -6], [14, -6]], 'stone', .55); });
  I['zone-ruines'] = () => cadre(() => { A('cloth', .5, plein); A('water', .7, R(-16, -4, 32, 20)); A('iGres', .8, R(-16, 0, 32, 3)); const col = (x, h, w, t) => { A('iGres', t, R(x, 9 - h, w, h + 2)); T([[x, 9 - h], [x, 10]], 'iGres', .95); A('iGres', t + .1, R(x - 1.2, 8 - h, w + 2.4, 2)); }; col(-12, 17, 4, .5); col(-3, 12, 4, .42); col(8, 18, 4, .5); A('iGres', .62, [[-14, -11], [-5, -11], [-6, -8], [-14, -8]]); A('iMousse', .4, [[-16, 10], [-6, 7], [6, 10], [16, 8], [16, 16], [-16, 16]]); A('iMousse', .7, R(-3, -3.4, 4, 1.4)); T([[9.6, -4], [9.6, 2]], 'g3', .6); T([[-10.4, -3], [-10.4, 1]], 'g3', .6); });
  I['zone-forteresse'] = () => cadre(() => { A('scarf', .25, plein); A('scarf', .5, R(-16, -9, 32, 24)); A('scarf', .7, R(-16, -2, 32, 16)); A('hot', .4, R(-16, 4, 32, 6)); B('hot', 8.4, -8, 3.6, 3.6, { glow: .72, edge: 0 }); const t = .1, o = 'iNoir'; A(o, t, [[-6, 16], [-6, -6], [-7, -6], [-7, -9], [-4.6, -9], [-1, -15], [2.6, -9], [5, -9], [5, -6], [4, -6], [4, 16]]); A(o, t, [[-14, 16], [-14, 0], [-11.4, -6], [-9, 0], [-9, 16]]); A(o, t, [[8, 16], [8, 1], [10.6, -4], [13, 1], [13, 16]]); A(o, t, R(-16, 6, 32, 12)); T([[-6, -8], [-6, 5]], o, .5); T([[-14, 1], [-14, 5]], o, .5); T([[8, 2], [8, 5]], o, .5); T([[-16, 6], [-7, 6]], o, .42); for (const [x, y] of [[-1, -5], [-11.6, 3], [10.4, 3]]) { D(x, y, 'hot', .75); D(x, y + 1 / k, 'hot', .6); } A('hot', .5, [[-3, 16], [-3, 11], [-1, 9], [1, 11], [1, 16]]); if (gd) T([[-1, 10], [-1, 15]], 'iNoir', .1); });
  I['zone-nid'] = () => cadre(() => { A('iEcaille', .05, plein); A('j4', .18, R(-16, -4, 32, 20)); for (const [x, y, m, t] of [[-10, -11, 'g8', .9], [8, -12, 'iRose', .8], [2, -8, 'g8', .5], [12, -5, 'g8', .8], [-13, -4, 'iRose', .6]]) D(x, y, m, t); for (const [x, y, w, h, a] of [[-11, 10, 3, 17, .1], [10, 10, 3, 14, -.12], [-6.4, 10, 2, 8, .3], [6, 10, 1.8, 7, -.3]]) cristal('iRose', x, y, w, h, a); A('hot', .3, spline([[-16, 9], [0, 5], [16, 9], [16, 16], [-16, 16]], true, 3)); A('hot', .6, spline([[-10, 11], [0, 8], [10, 11], [8, 16], [-8, 16]], true, 3)); S('iEcaille', [[0, -1], [4.6, 5], [4, 10.6], [-4, 10.6], [-4.6, 5]], { bevel: 2.4, bias: .1 }); T([[-2, 4], [0, 6], [2, 4]], 'g8', .8); });
  I['zone-puits'] = () => cadre(() => { A('dark', .1, plein); A('j4', .1, R(-16, 0, 32, 16)); A('g9', .1, [[-8, 5], [-12, -16], [12, -16], [8, 5]]); A('g9', .3, [[-6, 5], [-8, -16], [5, -16], [6, 5]]); A('g9', .55, [[-3, 5], [-4, -16], [1, -16], [2, 5]]); B('stone', 0, 7, 13, 6.6, { bias: .06 }); f('stone', [[-13, 7], [13, 7], [12, 14], [0, 16], [-12, 14]], { bevel: 2, curve: .5, bias: -.06, edge: 1 }); B('stone', 0, 6, 12, 5, { edge: 0, bias: .24 }); B('g9', 0, 6, 9, 3.6, { glow: .1, edge: 1 }); B('g9', 0, 6.4, 6, 2.2, { glow: .4, edge: 0 }); D(0, 6.4, 'g9', .99); for (const [x, y] of [[-12, -11], [12, -8], [-10, -3], [10, -13]]) D(x, y, 'g9', .7); if (gd) for (const x of [-8, 0, 7]) T([[x, 12], [x * 1.04, 15]], 'stone', .06); D(-2, -9, 'g9', .99); D(2, -3, 'g9', .99); });

  /* ---- boss : une tête, reconnaissable à son ombre ---- */
  I['boss-grande-gelee'] = () => { S('iGelee', [[0, -14], [9, -10], [13, 0], [14.6, 11], [8, 14], [-8, 14], [-14.6, 11], [-13, 0], [-9, -10]], { bevel: 8, curve: .44 }); at(7.4, -9.4, -.86, .54); L('wood', -9, 0, 1.8, 8, 0, 1.8, { bias: .1 }); S('iron', [[5, -11], [10, -5], [11, 0], [10, 5], [5, 11], [7, 0]], { bevel: 2, bias: .2 }); at(); deux((d) => { B('ink', d * 5.4 - 1, .6, 2.5, 3.4); D(d * 5.4 - 2, -1, 'fang', .99); }); S('ink', [[-8, 6.4], [-1, 8], [6, 6.4], [5, 11.6], [-1, 12.6], [-7, 11.6]], { bevel: 0, bias: -.2 }); for (const x of [-4, 1.6]) T([[x, 7], [x, 11]], 'iGelee', .5); P.begin().ball(-6, -8.4, 3, 1.8, -.6).commit('iGelee', { edge: 0, bias: .7 }); D(-10.6, 3, 'iGelee', .97); D(10, 6, 'iGelee', .9); };
  I['boss-balafre'] = () => { // profil à gauche, œil rouge, une cicatrice en travers
    for (const [x, y, a] of [[8, 11, .3], [13, 5, -.1], [13.6, -3, -.5], [10, -9, -.9]]) { P.begin().lock(x - 7, y - 2, Math.cos(a + .2) * 10, Math.sin(a + .2) * 10, 8, 1).commit('char', { bias: -.06 }); } f('char', [[2, -7], [4.4, -15], [10, -6]], { bevel: 1.6 }); f('char', [[-3.4, -7], [-1.4, -15.4], [4, -6.4]], { bevel: 1.8, bias: .1 }); f('maw', [[-1, -9], [-.6, -12.4], [1.6, -8]], { bevel: 1, edge: 0 });
    S('maw', [[-11, 2], [-3, 3], [0, 7], [-9, 7.4]], { bevel: 1 }); S('char', [[-10, 7], [-3, 6], [3, 4], [6, 12], [-2, 13], [-9, 10]], { bevel: 2 }); S('char', [[-14.4, -2], [-8, -5.4], [-4, -9], [4, -9], [10, -4], [10, 6], [2, 8], [-4, 3], [-12.4, 3]], { bevel: 4, curve: .3, bias: .08 }); B('nose', -13.4, -1.6, 2.2, 1.8); for (const [x, h] of [[-11, 3.6], [-8, 3], [-5, 2.6]]) f('fang', [[x - 1.2, 2.4], [x + 1.2, 2.4], [x, 2.4 + h]], { bevel: .6, edge: 0 }); T([[-9, 7], [-9, 5]], 'fang', .8);
    T([[-6, -1.6], [-1, -3.4]], 'chardark', .1); D(-4, -2.4, 'eyeR', .9); D(-3, -2.4, 'eyeR', .5); if (gd) D(-2, -3, 'eyeR', .3); T([[-1, -8], [-5, 2]], 'scar', .8); if (gd) T([[0, -8], [-4, 2]], 'scar', .5);
  };
  I['boss-mere-ombres'] = () => { // oreilles en lames, trois paires d'yeux, des crocs
    deux((d) => { f('iNoir', [[d * 3, -3], [d * 7, -9], [d * 15, -15], [d * 13.6, -4], [d * 10, 4]], { bevel: 2, bias: .04 }); f('iMembrane', [[d * 7, -5], [d * 13, -12], [d * 11.4, -3], [d * 9, 0]], { bevel: 1.2, bias: .04 }); for (const [x, y] of [[8, 5], [6, 9]]) P.begin().lock(d * x, y, d * 5, 4, 5, d).commit('ash', { bias: .1 }); });
    S('iNoir', [[0, -9], [7, -6], [10, 1], [7, 9], [0, 14.4], [-7, 9], [-10, 1], [-7, -6]], { bevel: 5, curve: .4 }); f('iNoir', [[-2, 1], [2, 1], [3, 5], [-3, 5]], { bevel: 1.2, bias: .18, edge: 1 }); f('maw', [[-5, 6], [5, 6], [2, 11], [-2, 11]], { bevel: .8, edge: 0, bias: -.2 });
    deux((d) => { f('g4', [[d * 1.6, .4], [d * 8, -3], [d * 7, 1.4], [d * 3.4, 2.4]], { bevel: 0, glow: .4 }); D(d * 5 - .4, -.4, 'g4', .99); D(d * 4 - .4, .4, 'g4', .99); if (gd) { T([[d * 3, -4.4], [d * 5.6, -6]], 'g4', .5); D(d * 1.4 - .4, -6.4, 'g4', .4); } f('fang', [[d * 5, 6], [d * 2, 6], [d * 3, 12.4]], { bevel: .7 }); });
  };
  I['boss-colosse'] = () => { const m = 'iGres'; f(m, [[-12, -8], [-5, -13.4], [6, -13.4], [12, -8], [13, 4], [8, 13], [-8, 13], [-13, 4]], { bevel: 4, curve: .3 }); F(m, [[-11.4, -4], [11.4, -4], [9.6, 0], [-9.6, 0]], 0, -.6, { edge: 1, bias: .1 }); A('ink', .1, [[-9, 0], [9, 0], [7.4, 4], [-7.4, 4]]); deux((d) => { B('g3', d * 4.6, 2, 1.8, 1.5, { glow: .6, edge: 0 }); }); f(m, [[-5.4, 7], [5.4, 7], [5.4, 10.6], [-5.4, 10.6]], { bevel: 1, bias: -.24 }); T([[1.8, 7], [1.8, 10.6]], m, .1); T([[-1.8, 7], [-1.8, 10.6]], m, .1); const z = [[5, -14], [1, -9], [4, -5], [-1, 1], [2, 5], [-1, 9], [0, 14]]; P.begin(.4); for (let i = 1; i < z.length; i++) P.limb(z[i - 1][0], z[i - 1][1], 1.3, z[i][0], z[i][1], 1.1); P.commit('g3', { glow: .3 }); T(z, 'g3', .9); if (gd) { S('iMousse', [[-12, -8], [-6, -14], [-1, -13], [-5, -8]], { bevel: 2, bias: .2 }); } };
  I['boss-capitaine'] = () => { // heaume noir, panache rouge, une fente qui luit
    S('scarf', [[-2, -10], [-3, -14.6], [5, -14.6], [12, -9], [14.6, 1], [11, 6], [9, -4], [3, -9]], { bevel: 2.6 }); S('iNoir', [[0, -11.4], [8, -8], [10, 0], [8.4, 9], [2, 14.4], [-2, 14.4], [-8.4, 9], [-10, 0], [-8, -8]], { bevel: 5, curve: .4, bias: .04 }); f('iNoir', [[-1.4, -11.6], [1.4, -11.6], [1.4, 13], [-1.4, 13]], { bevel: 1, bias: .2, edge: 1 }); f('ink', [[-8.4, -2.6], [-1.4, -.6], [-1.4, 2], [-8, 1]], { bevel: 0, edge: 1, bias: -.4 }); f('ink', [[8.4, -2.6], [1.4, -.6], [1.4, 2], [8, 1]], { bevel: 0, edge: 1, bias: -.4 });
    deux((d) => { T([[d * 6.4, -.8], [d * 3, .6]], 'g4', .6); D(d * 4, .2, 'g4', .99); }); T([[-9, -4], [0, -2], [9, -4]], 'gold', .7); for (const y of [6, 9]) deux((d) => D(d * 4, y, 'ink', .1)); if (gd) deux((d) => D(d * 6, 7.4, 'ink', .1)); T([[3, 4], [7, 9]], 'iNoir', .95);
  };
  I['boss-sidrael'] = () => { for (const [x, y, h, a] of [[1, -5, 9, -.5], [8, -5, 9, .6], [4.6, -4, 11.6, .04]]) cristal('iRose', x, y, 2.2, h, a); for (const [x, y] of [[13, 2], [13, 9]]) f('iEcaille', [[x - 7, y - 3], [x + 2, y - 2], [x - 6, y + 4]], { bevel: 1, bias: .14 }); S('iEcaille', [[2, 14.6], [4, 6], [2, -2], [8, -6], [13, 2], [12, 14.6]], { bevel: 4, bias: -.16 }); S('iEcaille', [[-9, 12.6], [-5, 8], [3, 5], [6, 8], [0, 11]], { bevel: 2, bias: .1 }); S('hot', [[-7, 7], [-2, 4], [2, 5], [-2, 8]], { bevel: 0, glow: .5 }); S('iEcaille', [[-15, 1], [-9, -2], [-3, -6.4], [6, -7], [11, -1], [6, 5], [-3, 4.6], [-9, 4]], { bevel: 3.4, curve: .3, bias: .14 }); T([[-13, 0], [-7, -3], [0, -6]], 'iRose', .95); for (const x of [-12, -9, -6]) f('fang', [[x - 1, 3], [x + 1, 3], [x, 6]], { bevel: .5, edge: 0 }); D(1, -1.6, 'g5', .9); D(2, -1.6, 'g5', .5); if (gd) { D(0, -1.6, 'ink', .1); T([[0, -3], [4, -3.4]], 'iEcaille', .05); } E(-13, 9, 'hot', .6); };

  /* ---- gemmes de qualité ---- */
  const JOYAU = ['j1', 'j2', 'j4', 'j0', 'm5', 'j7', 'm3'];
  JOYAU.forEach((m, q) => { I['gemme-' + q] = () => { gemme(m, 0, 0, 11, 13); if (q > 2) E(-12, -12, q === 3 ? 'hot' : 'g5', .8); if (q > 3) E(12, 11, q === 5 ? 'g7' : q === 6 ? 'g3' : 'g5', .6); if (q > 4) E(12, -12, 'g5', .9); }; });
  I['gemme-vide'] = () => { const o = [[-.5, -1], [.5, -1], [1, -.45], [1, .4], [.45, 1], [-.45, 1], [-1, .4], [-1, -.45]]; f('iron', o.map(([a, b]) => [a * 11, b * 13]), { bevel: 2, bias: gd ? .1 : .3 }); f('ink', o.map(([a, b]) => [a * 7.6, b * 9.4]), { bevel: 0, bias: -.3 }); T([[-3, 8], [3, 8]], 'iron', .3); };

  /* ---- petits signes d'interface ---- */
  I.coche = () => f('iVert', [[-13, 1], [-9, -4], [-3.6, 2], [9, -11], [13.4, -6.6], [-3.6, 11.4]], { bevel: 2.4, bias: .06 });
  const X = [[-12, -7.4], [-7.4, -12], [0, -4.6], [7.4, -12], [12, -7.4], [4.6, 0], [12, 7.4], [7.4, 12], [0, 4.6], [-7.4, 12], [-12, 7.4], [-4.6, 0]];
  I.croix = () => f('scarf', X, { bevel: 2.4, bias: .14 }); I.fermer = () => f('gold', X, { bevel: 2.4 });
  I.hausse = () => fleche('iVert', 0, { bias: .06 }); I.baisse = () => fleche('scarf', PI, { bias: .16 });
  const CHEV = [[6.4, -13], [10.4, -9], [2, 0], [10.4, 9], [6.4, 13], [-7.4, 0]];
  I.gauche = () => f('gold', CHEV, { bevel: 2.4 }); I.droite = () => f('gold', CHEV.map(([x, y]) => [-x, y]).reverse(), { bevel: 2.4 });
  I.reglages = () => { const p = []; for (let i = 0; i < 8; i++) for (const [d, r] of [[-.3, 10], [-.2, 14], [.2, 14], [.3, 10]]) { const a = (i + .5) * TAU / 8 + d; p.push([Math.cos(a) * r, Math.sin(a) * r]); } f('gold', p, { bevel: 2, curve: .3 }); B('gold', 0, 0, 7, 7, { edge: 1, bias: -.1 }); B('ink', 0, 0, 4.2, 4.2, { bias: -.2 }); };
  const anse = (m) => { P.begin(.6).limb(-6, 1, 2, -6, -6, 2).limb(-6, -6, 2, -3.4, -10.6, 2).limb(-3.4, -10.6, 2, 3.4, -10.6, 2).limb(3.4, -10.6, 2, 6, -6, 2).limb(6, -6, 2, 6, 1, 2).commit(m); };
  I.cadenas = () => { anse('iron'); f('gold', R(-10.4, -1.6, 20.8, 15.6), { bevel: 2.4, curve: .3 }); B('ink', 0, 4.6, 2.4); f('ink', [[-1, 5], [1, 5], [1.8, 10], [-1.8, 10]], { bevel: 0, edge: 0 }); if (gd) { T([[-8, 1], [6, 1]], 'gold', .97); deux((d) => D(d * 7.6, 11, 'gold', .1)); } };
  I.verrou = () => { anse('m1'); B('m1', 0, 5, 10.4, 9.2, { bias: -.06 }); f('scarf', branches(5, 2.4, 4, 0, 5), { bevel: 1.2, bias: .2 }); B('ink', 0, 5, 1.6); };
  I.etoile = () => { const p = branches(14.6, 6.2, 5, 0, 1.2); for (let i = 0; i < 10; i++) { const a = -PI / 2 + (i + .5) * PI / 5, d = i & 1 ? .6 : 0; F('gold', [p[i], p[(i + 1) % 10], [0, 1.2]], Math.cos(a) * .7 + (i & 1 ? -.25 : .25), Math.sin(a) * .5 + (i & 1 ? -.2 : .2) - d * .2, { edge: i ? 0 : 2, bias: .06 }); } D(-1, -5, 'gold', .99); };
  I['etoile-vide'] = () => { f('iron', branches(14.6, 6.6, 5, 0, 1.2), { bevel: 1.4, bias: gd ? .16 : .34 }); f('ink', branches(9, 4, 5, 0, 1.2), { bevel: 0, bias: -.3 }); };
  I.coeur = () => I.pv(); I['coeur-vide'] = () => { S('iron', COEUR, { bevel: 2, bias: gd ? .12 : .34 }); S('ink', ech(COEUR, .7), { bevel: 0, bias: -.3 }); };
  I.info = () => { B('cloth', 0, 0, 13.6, 13.6, { bias: .12 }); B('cloth', 0, 0, 11, 11, { edge: 1, bias: -.12 }); f('fang', R(-2.4, -2.4, 4.8, 11), { bevel: 1, bias: .1 }); f('fang', R(-2.4, -8.6, 4.8, 4), { bevel: 1, bias: .1 }); };
  function rouleau(m = 'iPapier') { f(m, [[-9, -11], [9, -11], [8.4, 10], [-9.6, 10]], { bevel: 1.4, bias: .04 }); L(m, -9.4, -11.4, 2.6, 9.6, -11.4, 2.6, { bias: .06 }); L(m, -10.6, 11, 2.6, 8.4, 11, 2.6, { bias: -.02, shadow: [0, -1, .2] }); D(9.6, -11.4, m, .1); D(-10.6, 11, m, .1); for (const y of gd ? [-6, -3, 0, 3] : [-5, -1, 3]) T([[-6, y], [y === 0 ? 2 : 5, y]], m, .12); }
  I.parchemin = () => rouleau();
  I.canal = () => { f('cloth', [[-13, -11], [13, -11], [14, -9], [14, 5], [13, 7], [-2, 7], [-8, 13.6], [-7, 7], [-13, 7], [-14, 5], [-14, -9]], { bevel: 2, bias: -.02 }); T([[-12, -10], [12, -10]], 'g8', .4); P.begin().poly(branches(6.4, 2.6, 4, 0, -2), { bevel: 0 }).commit('g8', { glow: .4 }); D(0, -2, 'g8', .99); if (gd) { D(-1, -2, 'g8', .99); deux((d) => D(d * 9, -2, 'g8', .3)); } };
  I.sac = () => { const u = P.use; P.use = (T0) => u.call(P, RIG.mul(xf(0, k, 0, 1.28 * k), T0 || xf(0, 0))); N.sac(P); P.use = u; at(); };
  function livre(m) { f('iPapier', [[-9, 8], [11, 8], [11, 12.4], [-9, 12.4]], { bevel: 1, bias: -.06 }); if (gd) T([[-8, 10.4], [10, 10.4]], 'iPapier', .2); f(m, [[-11, -12], [-8, -14], [10.6, -14], [11.6, -13], [11.6, 7], [10.6, 8.4], [-7, 8.4], [-8.6, 10], [-8, 13], [11.4, 13], [11.4, 14.6], [-9, 14.6], [-11.4, 12]], { bevel: 1.8, bias: .06 }); T([[-7.6, -13], [-7.6, 8]], m, .1); T([[-6.6, -13], [-6.6, 8]], m, .8); for (const [x, y] of [[9.4, -12], [9.4, 6]]) f('gold', [[x + 2, y - 1.6], [x + 2, y + 1.6], [x - 1.4, y + (y < 0 ? -1.6 : 1.6)]], { bevel: .8 }); }
  I.livre = () => { livre('scarf'); f('gold', branches(5.4, 2, 4, 2, -3), { bevel: 1.2 }); f('gold', R(-1, 9, 3, 5.6), { bevel: .8 }); };
  I.sablier = () => { f('m2', [[-7.6, -10], [7.6, -10], [6.4, -3], [1.4, 0], [6.4, 3], [7.6, 10], [-7.6, 10], [-6.4, 3], [-1.4, 0], [-6.4, -3]], { bevel: 1.6, bias: -.16 }); A('hot', .62, [[-4.6, -5], [4.6, -5], [1, -.6], [-1, -.6]]); A('hot', .5, [[0, 3], [5.6, 9.4], [-5.6, 9.4]]); T([[0, -1], [0, 6]], 'hot', .8); T([[-3, -5], [3, -5]], 'hot', .9); for (const y of [-12, 12]) { L('gold', -9, y, 2, 9, y, 2); } deux((d) => L('wood', d * 9, -10, 1, d * 9, 10, 1, { bias: .2 })); T([[-5.4, -8.4], [-5, -5]], 'm2', .99); };
  I.neuf = () => { P.begin().poly(branches(15, 9.6, 8), { bevel: 2 }).commit('scarf', { bias: .14 }); f('iPapier', [[-2.8, -9.4], [2.8, -9.4], [1.8, 2], [-1.8, 2]], { bevel: .8, bias: .3 }); f('iPapier', R(-2, 4.4, 4, 4), { bevel: .8, bias: .3 }); };
  I.crane = () => crane('fang', 0, .6, 1.1);
  I.sceau = () => { f('scarf', [[-8, 4], [-1, 6], [-5, 14.6], [-7, 12], [-11, 13]], { bevel: 1, bias: -.1 }); f('scarf', [[8, 4], [1, 6], [5, 14.6], [7, 12], [11, 13]], { bevel: 1, bias: -.1 }); S('j7', [[0, -13.4], [6, -12], [9, -13], [11, -6], [12.6, -2], [10, 4], [7, 9], [1, 8.4], [-4, 10], [-8, 6], [-12.6, 2], [-11, -4], [-10, -10], [-5, -11]], { bevel: 2.8 }); B('j7', 0, -2, 7.4, 7.4, { edge: 1, bias: -.12 }); at(0, -2, 0, .5); f('j7', [[-9, -6], [9, -6], [9, -1], [3, 1], [4, 6], [7, 8], [-7, 8], [-4, 6], [-3, 1], [-9, -1]], { bevel: 2, bias: .3, edge: 1 }); at(); };
  I.son = () => { f('gold', [[-13, -5], [-7, -5], [0, -12], [2, -12], [2, 12], [0, 12], [-7, 5], [-13, 5]], { bevel: 2 }); T([[-7, -5], [-7, 5]], 'gold', .1); for (const [r, t] of gd ? [[6, .9], [10, .5]] : [[6, .7]]) { const p = []; for (let i = 0; i <= 8; i++) { const a = -PI * .3 + i * PI * .075; p.push([3 + Math.cos(a) * r, Math.sin(a) * r * 1.1]); } P.begin(.4); for (let i = 1; i < p.length; i++) P.limb(p[i - 1][0], p[i - 1][1], 1.3, p[i][0], p[i][1], 1.3); P.commit('g5', { glow: t }); } };
  I.musique = () => { L('gold', -5, -10, 1.5, -5, 9, 1.5); L('gold', 9, -13, 1.5, 9, 6, 1.5); f('gold', [[-6.4, -10.4], [10.4, -14], [10.4, -8.4], [-6.4, -4.8]], { bevel: 1.6 }); P.begin().ball(-8.4, 9.6, 5, 3.8, -.4).commit('gold'); P.begin().ball(5.6, 6.6, 5, 3.8, -.4).commit('gold'); };
  I.vibration = () => { at(0, 0, .2); f('iron', R(-6.6, -12, 13.2, 24), { bevel: 2, bias: .1 }); A('g8', .3, R(-4.4, -9, 8.8, 15)); T([[-3, -7], [1, -7]], 'g8', .9); D(0, 9, 'gold', .8); at(); for (const d of [-1, 1]) for (const r of gd ? [11, 14.4] : [12]) T([[d * r, -4], [d * (r + 1), 0], [d * r, 4]], 'g5', r > 12 ? .2 : .7); };
  I.tri = () => { [[-11, 13], [-3, 9.4], [5, 5.4]].forEach(([y, w], i) => f(['gold', 'm1', 'm0'][i], R(-14, y - 2, w + 5, 5), { bevel: 1.4 })); at(10, 0); f('iPapier', [[-1.6, -12], [1.6, -12], [1.6, 5], [5, 5], [0, 12.6], [-5, 5], [-1.6, 5]], { bevel: 1.2, bias: .1 }); at(); };
  I.vendre = () => { L('wood', 0, -13, 1.2, 0, 12, 1.4, { bias: .14 }); L('gold', -11, -9, 1.3, 11, -11, 1.3); B('gold', 0, -11, 2.4); for (const [x, y] of [[-10, -9], [10, -11]]) { T([[x, y], [x - 4, y + 10]], 'gold', .5); T([[x, y], [x + 4, y + 10]], 'gold', .3); S('gold', [[x - 5.4, y + 10], [x + 5.4, y + 10], [x + 3, y + 14], [x - 3, y + 14]], { bevel: 1.6 }); } piece(-10, -1.6, 3); f('gold', [[-7, 14.4], [-4, 11], [4, 11], [7, 14.4]], { bevel: 1.4 }); B('j4', 10, -3, 2.4); };
  I.fondre = () => { P.begin().ball(0, -3, 11.6, 4).commit('iron', { bias: .16 }); B('hot', 0, -2.6, 9, 2.6, { glow: .6, edge: 1 }); T([[-5, -3], [1, -3.4]], 'hot', .95); at(-1, -7, .3, .9); F('m1', [[-3, -8], [3, -8], [3, 4], [-3, 4]], -.2, -.4, { edge: 2 }); A('hot', .7, R(-3, 1, 6, 4)); at(); S('iron', [[-11.6, -2], [-6, 1.4], [6, 1.4], [11.6, -2], [10, 8], [5, 13.6], [-5, 13.6], [-10, 8]], { bevel: 4, curve: .4, bias: .04 }); f('iron', [[9, -3], [14.6, -5], [12, 0]], { bevel: 1 }); T([[-9, 5], [-4, 7.6], [4, 7.6], [9, 5]], 'hot', .2); E(-9, -10, 'hot', .6); E(9, -11, 'hot', .8); E(6, -15, 'hot', .4); };
  /* le marteau automatique : une roue dentée, et le marteau qu'elle soulève */
  I.auto = () => { const d = []; for (let i = 0; i < 32; i++) { const a = i / 32 * PI * 2 + .1, r = i % 4 < 2 ? 9.6 : 7.2; d.push([-3.6 + Math.cos(a) * r, 4 + Math.sin(a) * r]); } f('gold', d, { bevel: 1.8 }); B('gold', -3.6, 4, 4.8, 4.8, { bias: -.2, edge: 1 }); B('ink', -3.6, 4, 2.4, 2.4, { edge: 0 }); marteau(3.4, -2.6, -PI / 4, .8); };
  I.renforcer = () => { marteau(-3.4, 2.6, -PI / 4, .9); at(8.6, 6.4, 0, .58); f('iVert', [[0, -13.4], [12, -1], [5, -1], [5, 12], [-5, 12], [-5, -1], [-12, -1]], { bevel: 3, bias: .08 }); at(); };
  const tour = (m, r = 11, w = 2.4) => { for (const d of [0, PI]) { at(0, 0, d); P.begin(.6); for (let i = 0; i < 8; i++) { const a = -PI * .94 + i * .088 * PI, b = a + .088 * PI; P.limb(Math.cos(a) * r, Math.sin(a) * r, w, Math.cos(b) * r, Math.sin(b) * r, w); } P.commit(m); f(m, [[r * .34, -r * .98 - 1], [r + 4, -r * .72], [r * 1.08, .6 - r * .1], [r * .56, -r * .3]], { bevel: 1.6, bias: .04 }); } at(); };
  I.refondre = () => { tour('gold'); at(0, 1, 0, .52); F('hot', PAIN.haut, 0, 0, { edge: 2, glow: .9 }); F('hot', PAIN.face, 0, 0, { glow: .5 }); at(); };
  I.regraver = () => { at(-3, 4); f('stone', [[-9, -8], [6, -9], [9, -4], [9, 7], [5, 10], [-8, 10], [-10.6, 6], [-10.6, -4]], { bevel: 2.4, bias: .06 }); T([[-5, -3], [-1, 1], [-5, 5]], 'g3', .6); T([[-1, 1], [4, 1]], 'g3', .9); at(1, 1.4, -PI / 4); f('m1', [[-1, 0], [2, -2.6], [13, -1.6], [13, 1.6], [2, 2.6]], { bevel: 1.2 }); f('gold', R(11, -2.6, 2.4, 5.2), { bevel: 1 }); f('iron', [[13, -2], [17, -3.4], [18, 0], [17, 3.4], [13, 2]], { bevel: 1.4, bias: .1 }); at(); E(0, -3, 'g5', .9); E(3, -9, 'g5', .5); };
  I.renommer = () => { at(-10, 12, -PI * .28); S('fang', [[2, 0], [10, -5.4], [20, -5.6], [27, -1], [20, 3.4], [10, 4]], { bevel: 2.6 }); T([[-2, 0], [22, -.6]], 'iGres', .4); T([[13, -5.4], [15, -2]], 'iGres', .3); if (gd) { T([[18, -6], [20, -2]], 'iGres', .3); T([[11, 4], [14, .6]], 'iGres', .3); } f('gold', [[-3.4, 0], [2, -1.6], [2, 1.6]], { bevel: .8 }); at(); S('ink', [[-14, 13], [-4, 12], [6, 13.4], [-4, 14.6]], { bevel: 0, bias: .3 }); T([[-6, 13.4], [9, 13.4]], 'cloth', .6); };
  I.annuler = () => { P.begin(.8); for (let i = 0; i < 9; i++) { const a = -PI * .5 + i * .11 * PI, b = a + .11 * PI; P.limb(2 + Math.cos(a) * 8, 1 + Math.sin(a) * 8.4, 2.4, 2 + Math.cos(b) * 8, 1 + Math.sin(b) * 8.4, 2.4); } P.limb(2, 9.4, 2.4, -7, 9.4, 2.4).limb(-6, -7.4, 2.4, 2, -7.4, 2.4).commit('gold'); f('gold', [[-14, -7.4], [-5, -14.4], [-5, -.4]], { bevel: 2 }); };
  I.commande = () => { rouleau(); B('j7', 6, 7, 5.4, 5.4); B('j7', 6, 7, 3.4, 3.4, { edge: 1, bias: -.1 }); f('gold', branches(2.8, 1.2, 4, 6, 7), { bevel: .6, edge: 0 }); };
  I.expedition = () => { B('gold', 0, 1, 13.4); B('gold', 0, -13, 2.6, 2.2); B('iPapier', 0, 1, 10.2, 10.2, { bias: .06 }); for (let i = 0; i < 4; i++) D(Math.cos(i * PI / 2) * 8.6, 1 + Math.sin(i * PI / 2) * 8.6, 'ink', .4); at(0, 1, .7); F('scarf', [[-3, 0], [0, -9], [0, 0]], -.4, -.3, { edge: 2, bias: .2 }); F('scarf', [[0, 0], [0, -9], [3, 0]], .5, .2, { edge: 0, bias: .1 }); F('cloth', [[-3, 0], [0, 9], [3, 0]], .2, 0, { edge: 0 }); at(); B('gold', 0, 1, 1.6); };
  I.duel = () => { epee(9, 9.2, -PI * .75, 1, 'm7', 1, 30); epee(-9, 9.2, -PI / 4, 1, 'm1', 0, 30); P.begin().poly(branches(7, 2, 4, 0, -.4), { bevel: 0 }).commit('g5', { glow: .5 }); B('g5', 0, -.4, 1.8, 1.8, { glow: .99, edge: 0 }); };
  I.porter = () => { // le plastron et sa flèche : à mettre sur soi
    deux((d) => B('iron', d * 9.6, -6, 5, 4.6, { bias: .14 })); f('m1', [[-8, -10], [-3.4, -11], [0, -8], [3.4, -11], [8, -10], [8.4, 2], [6.4, 11], [0, 14], [-6.4, 11], [-8.4, 2]], { bevel: 3.4, curve: .4 }); T([[0, -7], [0, 12]], 'm1', .95); T([[-7, 3], [0, 6], [7, 3]], 'gold', .7); f('leather', [[-7, 7], [7, 7], [6.4, 10], [-6.4, 10]], { bevel: 1 }); D(0, 8, 'gold', .9);
  };

  /* ---- runes : vingt signes gravés dans la même pierre ; la couleur dit la famille ---- */
  const RUNES = {
    saignee: ['eyeR', [[-6, -6], [5, 3]], [[-7, -1], [0, 5]], [[5, 5], [5, 8]]], brasier: ['hot', [[0, 8], [-5, 5], [-5, 0], [-1, -4], [0, -8], [5, -1], [5, 5], [0, 8]], [[0, 5], [0, 1]]], vampire: ['eyeR', [[-7, -6], [0, -3], [7, -6]], [[-6, -3], [-4, 6], [-1, -1]], [[6, -3], [4, 6], [1, -1]]],
    foudre: ['g5', [[3, -8], [-4, 0], [3, 0], [-3, 8]]], cruel: ['eyeR', [[-1, -8], [-6, 7]], [[4, -8], [-1, 8]], [[8, -6], [4, 6]]], precis: ['g5', [[0, -8], [0, -4]], [[0, 4], [0, 8]], [[-8, 0], [-4, 0]], [[4, 0], [8, 0]], [[-5, -5], [-3, -6]], [[5, 5], [3, 6]], [[-5, 5], [-3, 6]], [[5, -5], [3, -6]], [[0, 0], [0, 0]]],
    geant: ['hot', [[-7, 1], [-7, 7], [7, 7], [7, 1], [3, 4], [0, 1], [-3, 4], [-7, 1]], [[0, -8], [0, -1]], [[-3, -4], [0, -1], [3, -4]]], leger: ['g3', [[-6, 8], [5, -7]], [[5, -7], [-1, -6], [-4, 1]], [[5, -7], [5, -1], [-1, 4], [-4, 4]]], brise: ['hot', [[-6, -7], [-6, 1], [-1, 8]], [[-6, -7], [-1, -7], [1, -3], [-2, 0], [1, 4], [-1, 8]], [[4, -7], [7, -7], [7, 1], [4, 5]]],
    rempart: ['g8', [[-7, 7], [-7, -7], [-4, -7], [-4, -4], [-1, -4], [-1, -7], [1, -7], [1, -4], [4, -4], [4, -7], [7, -7], [7, 7], [-7, 7]], [[0, 7], [0, 3]]], epines: ['g3', [[0, -8], [0, 8]], [[0, -3], [6, -7]], [[0, 1], [-6, -3]], [[0, 5], [6, 1]], [[0, 8], [-5, 5]]], souffle: ['g8', [[-7, -3], [3, -3], [5, -5], [3, -7], [1, -6]], [[-7, 0], [7, 0]], [[-7, 3], [2, 3], [4, 5], [2, 7], [0, 6]]],
    colosse: ['g8', [[-7, 8], [-7, -2], [7, -2], [7, 8]], [[-3, 8], [-3, 3], [3, 3], [3, 8]], [[-2, -5], [-2, -8], [2, -8], [2, -5], [-2, -5]]], trempe: ['g8', [[-7, -6], [0, -8], [7, -6], [6, 2], [0, 8], [-6, 2], [-7, -6]], [[-3, -3], [0, -4], [3, -3], [2, 1], [0, 3], [-2, 1], [-3, -3]]], reflexe: ['g8', [[-6, 8], [-6, -8]], [[7, -7], [-3, 0], [6, 6]], [[1, 6], [6, 6], [6, 2]]],
    fureur: ['hot', [[-7, -6], [-2, -3]], [[7, -6], [2, -3]], [[-4, 0], [-4, 1]], [[4, 0], [4, 1]], [[-6, 6], [-3, 4], [0, 7], [3, 4], [6, 6]]], torpeur: ['g4', [[1, -8], [-5, -5], [-7, 1], [-4, 6], [2, 8], [6, 5], [1, 4], [-2, 0], [-1, -5], [1, -8]], [[4, -5], [7, -5], [4, -1], [7, -1]]], dor: ['g5', [[-3, -8], [3, -8], [8, -3], [8, 3], [3, 8], [-3, 8], [-8, 3], [-8, -3], [-3, -8]], [[0, -4], [0, 4]], [[-3, -3], [3, -3]]],
    glane: ['g5', [[0, 8], [0, -8]], [[0, -4], [-4, -7]], [[0, -4], [4, -7]], [[0, 0], [-5, -3]], [[0, 0], [5, -3]], [[0, 4], [-5, 1]], [[0, 4], [5, 1]]], ferveur: ['g4', [[6, -5], [1, -8], [-5, -6], [-8, 0], [-5, 6], [1, 8], [7, 4]], [[7, -8], [6, -5], [2, -4]], [[0, -2], [0, 2]], [[-2, 0], [2, 0]]],
  };
  function rune(id) {
    const [m, ...z] = RUNES[id]; f('stone', [[-9, -14.6], [8, -14.6], [12, -11], [13, 0], [12.4, 9], [9, 14], [-6, 14.6], [-11.4, 12], [-13, 3], [-12.4, -9]], { bevel: 2.8, curve: .3, bias: .02 }); f('stone', ech([[-9, -14.6], [8, -14.6], [12, -11], [13, 0], [12.4, 9], [9, 14], [-6, 14.6], [-11.4, 12], [-13, 3], [-12.4, -9]], .76), { bevel: 0, edge: 0, bias: -.3 });
    if (!gd) { const s = SIGNE[id][0].split('/'), x0 = (n >> 1) - 4, y0 = (n >> 1) - 3; for (const [d, q, t] of [[1, 'ink', .1], [0, m, .4]]) s.forEach((l, y) => { for (let x = 0; x < l.length; x++) if (l[x] === '#') P._dot(x0 + x + d, y0 + y + d, q, t); }); return; }
    for (const l of z) T(l.map(([x, y]) => [x + 1 / k, y + 1 / k]), 'ink', .1); // l'ombre du creux
    for (const l of z) { P.begin(.3); for (let i = 1; i < l.length; i++) P.limb(l[i - 1][0], l[i - 1][1], 1.05, l[i][0], l[i][1], 1.05); P.commit(m, { glow: .34, edge: 0 }); } for (const l of z) T(l, m, .8); T([[-10, 10], [-8, 12]], 'stone', .1); T([[8, -13], [10, -10], [9, -8]], 'stone', .1);
  }
  for (const id in RUNES) I['rune-' + id] = () => rune(id);

  /* ---- dons : des médailles d'or et d'émail ---- */
  const DONS = {
    aube: ['cloth', () => { P.begin().poly(branches(10, 5.4, 8, 0, 4), { bevel: 0 }).commit('hot', { glow: .56, edge: 0 }); A('cloth', .2, R(-10, 4.4, 20, 6)); B('hot', 0, 4, 4.4, 4.4, { glow: .9, edge: 0 }); A('cloth', .2, [[-8, 5], [8, 5], [6, 9], [-6, 9]]); T([[-8, 5], [8, 5]], 'hot', .9); if (gd) T([[-4, 7.4], [4, 7.4]], 'hot', .56); }],
    orage: ['j4', () => { at(0, 0, 0, .66); f('g5', ECLAIR, { bevel: 0, glow: .6 }); T([[4, -12], [-5, .6]], 'g5', .99); at(); T([[-8, -3], [-5, -1]], 'g4', .6); T([[8, 3], [5, 1]], 'g4', .6); }],
    faim: ['maw', () => { for (const d of [1, -1]) for (const x of [-6, -2, 2, 6]) f('fang', [[x - 2, d * -8.4 + (Math.abs(x) > 4 ? d : 0)], [x + 2, d * -8.4 + (Math.abs(x) > 4 ? d : 0)], [x, d * (Math.abs(x) > 4 ? -3 : -.6)]], { bevel: 1 }); D(0, 0, 'hot', .9); }],
    echo: ['cloth', () => { epee(-5.4, 7.4, -PI * .36, .72, 'j5', 0, 22); epee(1.6, 7.4, -PI * .36, .72, 'm1', 0, 22); }],
    bourreau: ['scarf', () => { L('wood', -5, 9, 1.4, 3, -8, 1.4, { bias: .2 }); S('m1', [[1, -9], [8, -8], [9, 0], [5, 5], [3.4, 0], [-1, -2]], { bevel: 2 }); T([[8, -7], [8.4, 0], [5, 4]], 'm1', .99); }],
    phenix: ['j7', () => { deux((d) => { for (const [x, y, w] of [[9.4, -6, 5], [9, -1, 4.6], [6.4, 3, 4]]) P.begin().lock(0, 2, d * x, y, w, d * -2).commit('hot', { glow: .4 + (5 - w) * .2, edge: 1 }); }); P.begin().lock(0, 0, 0, 10, 5, 0).commit('hot', { glow: .4, edge: 0 }); P.begin().ball(0, 0, 2.4, 4).ball(0, -5, 2, 2.2).commit('hot', { glow: .8, edge: 1 }); D(0, -8, 'hot', .95); D(0, -5, 'ink', .1); }],
    miroir: ['cloth', () => { B('gold', 0, -2.4, 7, 7.4); B('j5', 0, -2.4, 5, 5.4, { bias: .1 }); T([[-3, -2], [1, -6]], 'j5', .99); T([[-2, 1], [3, -4]], 'j5', .99); L('gold', 0, 5.4, 1.6, 0, 10, 1.8); }],
    montagne: ['cloth', () => { F('stone', [[-9, 7], [-4, -1], [0, 7]], -.4, -.3, { edge: 2, bias: .1 }); F('stone', [[-5, 8], [1, -8.4], [1, 8]], -.4, -.4, { edge: 2, bias: .16 }); F('stone', [[1, 8], [1, -8.4], [9, 8]], .6, .2); f('fang', [[1, -8.6], [4, -2], [1.6, -3], [0, -1], [-1.6, -2]], { bevel: .6, edge: 0 }); }],
    etendard: ['iMousse', () => { L('wood', -5, 10, 1.1, -5, -9, 1.1, { bias: .24 }); B('gold', -5, -9.6, 1.5); S('scarf', [[-4, -8], [2, -6.4], [9, -8], [7.6, -2], [9, 3], [2, 4.4], [-4, 3]], { bevel: 2, bias: .1 }); f('gold', branches(3.4, 1.4, 4, 2, -2), { bevel: .8 }); }],
    midas: ['j4', () => { // la main qui change tout en or
      P.begin(.6).ball(0, 3.4, 5, 5.4).commit('gold'); for (const [x, y, h] of [[-4, 0, -6.4], [-1.2, -1, -9.4], [1.8, -1, -9], [4.4, 0, -6.6]]) L('gold', x, y, 1.6, x * 1.1, h, 1.3, { edge: 1 }); L('gold', 4, 5, 1.7, 8.4, 0, 1.4, { edge: 1 }); D(-1, 3, 'gold', .99); E(-9, -5, 'g5', .9); }],
    veilleuse: ['iEcaille', () => { f('gold', [[-4, -5], [4, -5], [5.4, 6.4], [-5.4, 6.4]], { bevel: 1.4 }); A('hot', .56, [[-2.6, -3], [2.6, -3], [3.4, 5], [-3.4, 5]]); flamme(0, 1, .26); f('gold', [[0, -9.4], [5, -5], [-5, -5]], { bevel: 1.2 }); f('gold', R(-6, 6, 12, 2.6), { bevel: 1 }); D(-8, -4, 'g2', .9); D(8, -7, 'g2', .6); D(8, 2, 'g2', .4); }],
    maitre: ['iron', () => { marteau(-2, 2, -PI / 4, .68, 'm5'); P.begin().poly(branches(4.4, 1.4, 4, 5, 5), { bevel: 0 }).commit('g3', { glow: .7 }); D(5, 5, 'g3', .99); }],
  };
  function don(id) {
    const [email, peint] = DONS[id]; for (let i = 0; i < 4; i++) B('gold', Math.cos(i * PI / 2) * 13.2, Math.sin(i * PI / 2) * 13.2, 2.4); B('gold', 0, 0, 13.4); B(email, 0, 0, 10.8, 10.8, { edge: 1, bias: -.34 }); peint(); at();
  }
  for (const id in DONS) I['don-' + id] = () => don(id);
  /* ================= posé à la main : 12, 8 et parfois 16 pixels =================
     chiffres 0-5 : première matière, du sombre au clair ; a-f : deuxième ; u-z : troisième ; A-F : étincelles sans
     contour, quatrième ; # encre ; * blanc. Le dessin est centré tout seul et reçoit son contour. */
  const G = {}, POSE = (id, mats, ...g) => { G[id] = [mats.split(' '), {}]; for (const s of g) { const r = s.split('\n').filter((x) => x.trim()), w = Math.max(r.length, ...r.map((x) => x.length)); G[id][1][w > 12 ? 16 : w > 8 ? 12 : 8] = r; } };
  const PEP = [`
....ddd45
..45dc4553
.4553c4432
.3442cc321a
cc32cb3bbaa
dcbbb45cbaa
cbb354322a
.bb332b1aa
...bbbaaa`, `
...d45
.4544432
4553c32a
.432cbba
cbb45ba
bb3432a
.bba1a`], VEI = [`
....dd.45
..dddd4553
.ddccc3432a
45dcc34332a
4554443cbba
.343cc432ba
ccbbcb345aa
.bbbbb3432
...bbaa21`, `
...d45
.ddc432
45c343a
35443ba
cb3b45a
bbb343a
..ba2a`, `
.....ddddd
...ddddd44c
..dddd4554cc
.dddcc4554333
.dd44cc4433322
d44554cc4433332
d4555443443322ba
c445544434332bba
cc34433cc34cbbaa
ccc333ccb444bbaa
cccccccc4554baa
.bbccbcb4543aa
.bbbbbbbb332aa
...bbbbaaaaa`], CRI = [`
.....5
..4..53
..53.532.4
..532532.42
...53532432
.cdd532432
cdddcc32cba
ccddccbbbaa
bccbbbbbaaa
.bbbbbaaaa`, `
...5
4..53..4
53.53243
.5353242
.dd532ca
cddccbba
bccbbbaa
.bbbbaa`];
  const LIN = [`
..4444
.4444444444
44333344444444
443333333344444
554433333344441
355554444444431
333355554444211
333333355552111
332243333532111
332224443322110
.22222243222110
...222222222100
......2222221
.........221`, `
.4444
444444444
54444444444
355444444441
333554444411
223335544111
.22233335110
...222233100
.....222310`, `
.444
4444444
55444441
33554411
22335511
.2223310
...2221`], ARD = [`
..A..B..A..B
.B.........A.B
...4444
..5555555555
.55555555555555
555555555555553
455555555555522
344555555555322
333445555553322
333334455543222
b3333334443222a
bb333333333222a
bbbb333333322aa
...bbbbb33322aa
......bbbbb2aa
..........baa`, `
.B..A..B..A
..5555....B
555555555
4555555555
344555555552
333445555522
b3333445522a
bb333334422a
.bbb23332aa
...bbbb2aa
.....bbbaa`, `
.B.A..B
.555...A
5555555
44555552
33445522
b3334422
.bb332aa
...bbba`];
  for (let t = 0; t < 10; t++) { const j = FORME[t] === 'c' ? (t === 3 || t === 4 || t >= 8 ? 'j' : 'm') + t : 'm' + t; POSE('minerai-' + t, j + ' ' + GANGUE[t], ...(FORME[t] === 'p' ? PEP : FORME[t] === 'v' ? VEI : CRI)); POSE('lingot-' + t, 'm' + t, ...LIN); POSE('ardent-' + t, 'hot m' + t + ' hot g' + t, ...ARD); }
  POSE('ardents', 'hot m0 hot hot', ...ARD);
  POSE('composant-0', 'iGelee', `
...443
..45543
.4554332
.4553333
44433332
34333352
333343222
233333222
.2222222`, `
..443
.45433
.453332
4433342
3334322
2332221`);
  POSE('composant-1', 'fang maw', `
.dcc
dcccc
ccbb34
bb3454
.334443
..344443
...344443
....34443
.....3344
.......34`, `
.dc
dccb
cb354
.33443
..3443
...344
.....4`);
  POSE('composant-2', 'iMembrane fang', `
ef
fe55555
.e534443332
.43433343321
.343343332
.33433433
.33233432
.3.33.33
.3..3.2`, `
fe
ef4444
.3543332
.343332
.33433
.3.33
.3..2`, `
ff
ffe5555544
.fe144444444433
.414411444333333
.441441144443332
.4431443114433
.44314433311333
.343144333331122
.3431.43333322
.343..4433332
.33.1.33.3322
.33..133..32
.3...13....2
.....1`);
  POSE('composant-3', 'stone g3 iNoir g3', `
...445.A
..4bb43
.444db43
.44bd332
444d3332
.44bdd321
.333bd21
.32d2221
..3b221
...221`, `
..45.A
.4bb3
.4d332
44bdb2
.33bd2
.3d221
..221`, `
......44
....4445
..A.444d4
...44bdd43
..444d4443.A
.4444dd4332
.44443bd332
4d4433bdd322
4d443bd3322
44443b333221
34333dd33221
333332bd221
.3332bd2221
..33222221
.A..2222
.....21`);
  POSE('composant-4', 'iNoir g4 gold g4', `
.33bb43
3x3d3x33A
333bdb332
.332bd332
.3323db22
3322db221
2x222b221
.2222221
..12211`, `
.3b34
3xd33.A
33bd32
.32db2
3x2b21
.22211`);
  POSE('composant-5', 'iEcaille iRose iEcaille g8', `
.44444433
4444544332
4444544332
.444433332
.443433322
.a4433322b
..b43322b
...b322b
....bbb`, `
4444433
4454332
.443322
.b4322b
..b32b
...bb`);
  POSE('composant-6', 'j2 g2 j2 g2', `
....4
...43.A
...43
..4332
.4d3322
.d333221
.d333221
.c33b221
..c32b1
...221`, `
...4
..43.A
..332
.d3321
.d3b21
.c3221
..221`);
  POSE('noyau-0', 'iGelee hot', `
...443
.4433333
.33bcb332
43bddcb32
3bdfedb33
33cdecb22
.33bcb322
3.33332.2
...3.2`, `
..443
.33b32
43bdb3
3bdfc2
33bcb2
.33322
3..3.2`);
  POSE('noyau-1', 'j7 hot hot hot', `
...A...
.44..e33.A
4433e3e32
444e3e332
343e3d322
.33d3d22
..3d322
A..322
....1`, `
A..B
.4.e33
44e3e32
43d3d22
.3d322
..322
...1`);
  POSE('noyau-2', 'iNoir g4 fang g4', `
4.......3
444...333
.4442333
..4zzz32.A
.zzbdbzy
zybd#dbzy
.zybdbyx
..3yyy2
.333.222
.3.....2`, `
4.....3
44.2.33
.4zzz3
zbd#bzy
.yddbx
3.yyx.2
3.....2`);
  POSE('noyau-3', 'iGres g3', `
.44..d33
444.d3332
4443d3322
3443bd322
.333d3b2
..33bd2
...3d22
....d`, `
.4.d3
44d332
443d22
.3d32
..3b
...d`);
  POSE('noyau-4', 'gold g4 iNoir', `
...44b
.44wdb433
.4wvb.w32
4wvvdbvw32
4wvvbd.v32
3wvb.dvv22
.3wvdbv22
.33wbdv21
..33b.21`, `
..4b3
.4vdb3
4wv.dv2
3wdb.v2
3.bdv2
.33b21`);
  POSE('noyau-5', 'hot char g5 iRose', `
.....2
.A...3...A
...cc3bb
..c24443b
..c45554b
22345553322
..b45554a
..b24442a
...bb3aa
.A...3...B
.....2`, `
...3
.cc4b.A
.c454b
3455543
.b454a
.bb4aa
A..3`);
  POSE('noyau-6', 'j4 g9 g9', `
..xyx...f
.y101...e
y121001e
.110001d
.100000fc
.e0000fb.
ed.0.ec
f..bb`, `
.xy...f
y110.e
121001d
100000c
.000.c
ff.b`);
  POSE('or', 'gold', `
....55555
..554444433
.54333333443
.533222223433
5432444424332
5432224224332
5432224223322.21
4332224223322.21
.332222233221321
.44333333322321
...33333322211
.....22222211`, `
...44444
..4554433
.455333443
4543222343
4532444233
4532242332
4532242232
.432222332
.443333322
..3322222
...22211`, `
..344
.45432
4522321
4324321
3324210
.32210
..110`);
  POSE('eclats', 'j4 g4 g4 g4', `
.....5..A
....53
....532
4...532..4
53..5321.43
.53.532142
.533532342
..53532332
...553222
....5322`, `
...5..A
...53
4..52..4
53.53143
.5353242
..553322
...5322`);
  POSE('braises', 'hot coal', `
.....2
...2.32
...3233
..23543.2
..3455432
.d2355423c
dc3c332ccb
dcc4c2cbbb
.cbc3cb3b
...bb3bb`, `
...2
..233
.3453.2
.24542
dc3432c
c3c2c3b
.cb3bb`);
  POSE('xp', 'j2 g2', `
.....4
.....4
....4d3
...4cdc3
.44cdedc33
4dddefeddd2
.33cdedc22
...3cdc2
....3d2
.....2
.....2`, `
...4
...d
..ded
4defed2
..ded
...d
...2`);
  POSE('renom', 'iVert gold scarf', `
.33...33
33..e..32
3..eed..2
.eeeeddd
33eedd.32
3.ed.dc.2
33.....32
.33yx321
...x.w`, `
.3...3
3..e..2
3eeedd2
..edd.
33d.c32
.33yx2`);
  POSE('puissance', 'scarf m1 gold', `
...3.y.3
.3.3f3.3
..33fd32
.333fd332
3332fd3223
..32fd22
.32xywx22
..33wv22
...2x2.2`, `
..3f3
.33e32
3.3e2.3
.33e22
3xywwx2
..3v2
...x`);
  POSE('atk', 'm1 gold leather', `
.........55
........554
.......554
......554
.....554
....554
de.554
.de54
..ddc
.w.cd
eb..`, `
......55
.....554
....554
...554
d.554
.d54
.vdc
d..d`);
  POSE('def', 'm1 iron', `
ddddddddd
d45544332c
d44443322c
d44443222c
d33332221c
d33332221c
.d333221c
..d3321c
...d32c
....cb`, `
eedddd
d443332
d443322
d333221
d333221
.d3321
..d21`);
  const CR12 = `
.33...33
3443.3333
344333332
333333332
.3333322
..33322
...322
....2`, CR8 = `
.33.33
3543332
3433332
.333322
..3322
...2`;
  POSE('pv', 'scarf+', CR12, CR8); POSE('coeur', 'scarf+', CR12, CR8);
  POSE('coeur-vide', 'iron', `
.44...43
4##4.3##3
4###3###3
4#######2
.3#####2
..3###2
...3#2
....2`, `
.44.43
4##3##3
4#####2
.3###2
..3#2
...2`);
  POSE('crit', 'hot', `
.....2
.2...3...2
..3.343.3
...34443
..3445443
23445554432
..3445443
...34443
..3.343.3
.2...3...2
.....2`, `
...3
.3.4.3
..454
3455543
..454
.3.4.3
...3`);
  POSE('auto', 'iron wood gold', `
........44
.......4543
......e.4432
..x..e...32
x.xy.d..2
.yzzyyw
xyz##yxw
.yz##xx
wxyxxxww
..xxxw
..w.ww`, `
.....43
....4543
.x.e.32
xzxd.2
.z##x
xy##ww
.xxw
.w.w`);
  POSE('vitesse', 'gold', `
.....554
....554
...554
..554
.5555544
..444433
....443
...443
..443
..33
.3`, `
...554
..554
.5544
..4443
...43
..43
.33`);
  POSE('parade', 'm2 gold g5 g5', `
.dddddB.y
d455433.yy.
d4553ywzzwy
d444432yy54
d333325y5
.d333254B
..de54c
...de
..e.d`, `
ddddd.y
d454ywy
d443254
.d3254
.de54
..dd
.e.d`);
  POSE('ferveur', 'g8 g8', `
.....1
....11
....121.1
..1.1221
.112233211
.123343321
.123454321
.123555321
..1355521
...13321`, `
...1
...11.1
.11221
.123321
.134431
.135531
..2331`);
  POSE('garde', 'm1 gold iron', `
...yxxx
.xx44433xx
.x4443322w
x44433322xw
x44wddw22xw
x43wedcw2xv
x33wdcw22wv
.x332ww21v
.xx32221vv
...xwwv`, `
..yxxx
.y4433w
y4wdw2w
x4deb2w
x3wbv2v
.w3221
..wvv`);
  POSE('flamme', 'hot', `
.....1
....12
....122.1
..1.1322
.112234221
.123344321
.223455321
.123555421
..2355521
...23332`, `
...1
...12.1
.11232
.123421
.134531
.234542
..2332`);
  POSE('guigne', 'iNoir g4 iNoir g4', `
...44443
..444d433
.443.d.332
.44..d..32
443.....332
443.....322
443..A..322
.433...322
.433.B.322
4444...3322
333.C..222`, `
..44d43
.44.d33
.4...32
44...332
43.A.322
.33.B32
444.322`);
  POSE('coupdusort', 'iVert gold', `
..44..43
.4443.4333
.44433.332
..4333d322
...33dcd2
.4433d3322
.44332.222
.3332..22
..32.1
.....1
......1`, `
.44.43
443.332
.43d32
..dcd
.43d22
433.222
.32.22
...1`);
  POSE('catalyseur', 'iRose m1 wood iRose', `
....yx
...feed
....ec
....ec.A
...fecc
..fe.dcc
..445333
.e4543332
.f3333322
..322221`, `
..yx.A
..fed
..ec
.ffdc
.44533
d354332
.33221`);
  POSE('marteau', 'iron wood gold', `
......43
.....4543
.....45543
......4yx32
.....eyx332
....ee.332
...ed...2
..ed
.ed
ed`, `
....43
...4543
...4yx3
...ex32
..e..2
.e
d`);
  POSE('trempe', 'water wood hot m2', `
.B..xy
.B.xyx.B
.B.xy..B.
...xx
.eexxeeee
e543344332d
dcccccccccb
dddccccccbb
aaaaaaaaaa
.dccbbccb`, `
.B.xy
...xy.B
.eexeed
e543332
dcccccb
aaaaaa
.dccbb`);
  POSE('protege', 'j5- gold g5 g5', `
.A......A
..eeeeee
.e445533c
.e44e333c
.e4eee32c
.e33e322c
.ed3322cc
..ed32cc
A..edcc..A
....cb`, `
.eeeee
e44533c
e4eee3c
e33e32c
.d332c
..dcc
...b`, `
...A...A...A
..eeeeeeeee
.ee4444433dd
.e455544333d
Ae454ee4333dA
.e45eeee332d
.e4eeeeee32d
.e44eeee322d
.e34ee3e322d
.e33e332e22d
.de3333222dd
..de33222dd
A..de322dd..A
....de2dd
.....ddc
......c`);
  POSE('serie', 'gold m1 gold', `
.......444
......4..43
......4..3
....fe4.3
...f.4ee2
..f.4..d
.44ef.d
4..4e.c
3..3dc
.3322`, `
.....44
....4..3
...fe.3
..f.4d2
.4ef.c
3..3b
.332`);
  POSE('oeuvre', 'm5 g3 leather g3', `
....5
...543
...54.A
...543
A..543
...5.3
.4.543.2
.44bdb32
..34d32
....y
....x
...43`, `
...5.A
..543
..5.3
..543
4bdb2
.3d2
..x
..3`, `
......5
.....544
.....543
.....543
..A..5.3
.....543..A
.....543
.....5.3
.....543
.3..4543...3
.444dddd4333
..33d##d333
....d##d
.A..cddc
.....yy
.....43`);
  POSE('nav-mine', 'iron wood j2 gold', `
...4444
......443
.....eCC43
....eedCB32
...ee...32
..ee..z..2
.ee..zy.x
ed..zzyzxx
d...zyxzxw`, `
..444
...eC3
..ee.32
.ee...2
ee.z..2
d.zyzx
..zyxw`);
  POSE('nav-aventure', 'm1 gold leather', `
44.......55
344.....554
.344...554
..344.554
...34554
....554
.d.55444d
..d54344
..cd..dc
.w.d.dw
db......dc`, `
44...55
344.554
.34554
..554
d55434d
.d..d
d....d`);
  POSE('nav-forge', 'iron hot wood hot', `
.C.....44e
A...C.444x
.B.C.3433.
..cdeec..
3444444444
.3333333332
..2333322
....332
...2333
..344433
..222222`, `
A.B.443
.B..43y
cdeed..y
3444443
.33332
...32
..3332`);
  POSE('nav-heros', 'leather skin scarf hot', `
...2.33
.33422332
.233322223
2332233222
22####3#22
.2#D##D#1
.1ccddcc1
..zyyyx
.zyyyyxw
zyyyxxxwx
.yxxxxwww`, `
.2.33
332332
23#3#2
2#D#D1
.cddc
zyyyxw
yxxxww`);
  POSE('nav-cite', 'stone scarf cloth hot', `
.....d
....ddc
.y...44...y
.yx..43..yx
yxxw4343.xw
444.4343443
433443343C3
4C34433343
43344C2433
4334CC2432
4334CC2432`, `
...d
..ddc
y.43.y
x4343xw
4344333
43C2433
43C2432`);
  POSE('bat-fourneau', 'brick iron hot', `
...z.y
..eedd
..4333
..4323
.eedddc
.433332
.43xy32
432xzx32
43xzzy31
43xzzy31`, `
..z.
.eed
.433
.eddc
.4332
43xy32
43zz31`);
  POSE('bat-galerie', 'stone wood g5 hot', `
...4433
..4443333
.444333332
4eeeeeeeed
.de##x##dc
.de#xyx#dc
3de##x##dc2
3de#d##ddc2
3de#####dc1
.ded###ddc`, `
..433
.443332
eeeeeed
.e#y#d
4e#x#d2
3e##ddc
3ed##dc`);
  POSE('bat-comptoir', 'scarf iPapier wood hot', `
.ffffffffff
33ee33ee33e
33ee33ee33e
33ee33ee32e
.3..3..3.2
.y..C.B..x
yyyyyyyyyyx
.xxxxxxxxw
.xwxxwxxww
.xwxxwxxww`, `
.fffff
33e33e2
33e33e2
.3..3.2
yyyyyyx
xxwxwxw
xxwxwxw`);
  POSE('bat-garnison', 'stone scarf gold wood', `
....C
....Cdcc
....Cdc
44.44.33
443443332
.4444333
.43ded32
.43dfd32
.433d322
.4332222`, `
...Cdc
...C
4.44.3
444333
.4de3
.4dc2
.4332`);
  POSE('bat-foyer', 'stone hot wood', `
44444444433
.443333332
.44##b##32
.4##bc##32
.4#bcdc#32
.4#cded#31
.4#bdedb32
.4#yxxwx32`, `
4444433
.44##32
.4#b#32
.4bcb32
.4cec31
.4yxw32`);
  POSE('bat-auberge', 'leather iPapier wood hot', `
...44444.v
..4444443v
.444444433
44444444332
.1111111111
.feefeefee
.eCDexxxee
.eCDexxxee
.feefxwxee
.eeeexwxdd`, `
..444.v
.44444v
44444433
1111111
.feffe
.eCexx
.eCexx`, `
..........vu
...4444444vu
..444444444433
.44444444444333
.33333333333332
4444444444444433
1111111111111111
.eevffffvfffve
.eevCCCCvewwwe
.eevCDDCvewwwe
.eevCDDCvewwwe
.eevvvvvvewxwe
.eevffffvewwwe
.ddvddddvdwwwd
.vvvvvvvvvvvvv`);
  POSE('role-bouclier', 'cloth m1 gold', `
.fffeeee
f34yy33d
f3yyyy2d
fyy33yyd
f344e22d
f33ed22d
f3yyyy2d
fyy22xxd
f332221c
.ddddcc`, `
.fffee
f3yy2d
fy33yd
f3fe2d
f3ed2d
fy22xd
.dddc`);
  POSE('role-seisme', 'iron+ iGres wood hot', `
.....y
.....yx
.....yx
.44444433
.45444332
.33333222
A..C..C..A
eee.CC.ddd
ddeed.Cddc
.ddcc.ccb`, `
...y
A..x..A
44yx33
44yx33
B..C..B
ed.C.dc
dccCcbb`);
  POSE('role-embuscade', 'ash m1 gold g3', `
....44
...4443
..44##33
..4####3
.44C##C32
.43####32.f
.443##332.f
4444333322f
44443333.xxx
4443333322w`, `
..33
.3##2.f
33CC21e
3####1e
33##21e
3332xxx
33322w`);
  POSE('role-soin', 'iVert fang g3 g3', `
A..4444
...4333.B
...4333
4443333322
43*f3f*322
43*fff*321
333*f*2221
...3322
B..3222
...2221.A`, `
A.443
..433.B
444*332
43***21
333*221
..321
..221`);
  POSE('role-mecenat', 'scarf gold gold', `
.3.33.3
..3333
...edd
..34333
.3443333
.34ed332
343ecc332
333dcc322
.3333322y
..22222yx`, `
.3.3.3
..edd
.34333
34ed332
33dc322
.33322y`);
  POSE('role-rune', 'cloth g8 iPapier gold', `
.444444444C
.144443333C
.1444c3333
.1444d3333
.14cdfdc33
.1444d3332
.1433c3332C
.133333332C
.yyyyyyyy
.222222221`, `
.44444C
144c33
14cfc3
143c32
13333C
1yyyy
.22221`);
  POSE('boss-grande-gelee', 'iGelee iron wood', `
.....fed
...443x.d
..4543xy.
.4543x33
.453x3332
44##33##2
34##33##22
333333332
33######22
33#3##3#22
2333333222
.22222222`, `
...3fe
.44x.d
.45433
4#33#2
3#33#2
33##22
3#22#21`);
  POSE('boss-balafre', 'char- eyeR scar fang', `
......4.3
.....4434
...444y433
..44eey4332
#444edx33332
44443x343332
C.C.C2334332
.....223332
C.C322343332
.4433224332
..4443.332`, `
....4.3
...4443
.4ey4433
#4x44433
C.C.3433
.C44333
.33.332`, `
........4
........44..4
.......4434.43
.....444434443
....444y4333443
...4444y43333344
..444eeyy3333443
#4444#eexy333333
##4443333x333443
4444333333333334
.C4C4C.333333444
...##..33333333
.C.C.C333333444
.33333333332333
..333332223332
....222..333.3`);
  POSE('boss-mere-ombres', 'iNoir g4 iMembrane fang', `
4........3
4x......w3
4xx.33.ww3
.4x33332w
..333332
.bd3333db
.3bd33db2
.33333322
..3C##C2
..2C##C1
...3221`, `
4.....3
4x...w3
.43332
.b333b
.3d3d2
.C##C
..21`);
  POSE('boss-colosse', 'iGres g3 iMousse', `
..yx3d33
.yx44d333
.444d3332
4444d33332
3####b##32
3#f##d#f#2
.333d3322
.33d#3#32
.3#3d#332
..33d22`, `
.yy3d3
.443d32
444d332
3e#b#e2
.33d32
.3#d#2
..3d2`);
  POSE('boss-capitaine', 'iNoir g4 scarf gold', `
...yyyx
..yy3xxx
..4433.xx
.443322.x
CC4322CCx
.4#CC##2x
.4bd#db2
.4343222
.44#3#22
..34322
...432`, `
..yyx
.4433x
C43CC.x
4b#db2x
443322
.43#2
..32`);
  POSE('boss-sidrael', 'iEcaille iRose iEcaille hot', `
.....e.d
...e.ec.c
....eccb.
..44454322
44444d#332
5333333322
.*.*.*332
.CC.33321
.3333.222
......322
.....3322
.....3222`, `
...e.d
...ecc
.444432
445#332
*3*3322
.CC322
33.322`);
  for (let q = 0; q < 7; q++) POSE('gemme-' + q, JOYAU[q], `
..55454443
.5544543332
555555444333
344433332221
.34443332221
..344332221
...3433221
....33221
.....321
......2`, `
.54543
5545433
5555443
3443321
.343221
..3321
...31`, `
...555444433
..55454443332
.5554445443332
555544455444333
5555555544443332
4444444433332221
.34444433322221
..344443322221
...3444332221
....34433221
.....343221
......3321
.......31`);
  POSE('gemme-vide', 'iron', `
...444
..4###3
.4#####3
.4#####3
.4#####2
.3#####2
.3#####2
..3###2
...222`, `
..444
.4###3
4#####3
3#####2
.3###2
..222`);
  POSE('coche', 'iVert', `
........34
.......344
......344
34...344
334.344
.33344
..334
...3`, `
......4
.....44
4...44
34.43
.343
..3`);
  const X12 = `
44.....43
443...443
.443.443
..44443
...443
..33333
.333.333
333...332
32.....22`, X8 = `
44..43
.4443
..43
.3333
33..32`;
  POSE('croix', 'scarf+', X12, X8); POSE('fermer', 'gold', X12, X8);
  POSE('hausse', 'iVert', `
....4
...443
..44333
.4443333
444433322
...433
...433
...432
...322`, `
...4
..443
.44332
4443322
..432
..432
..321`);
  POSE('baisse', 'scarf+', `
...443
...433
...433
...432
444433322
.3333322
..33322
...322
....2`, `
..443
..433
..432
4433322
.33322
..322
...2`);
  POSE('gauche', 'gold', `
....55
...554
..554
.554
554
.443
..443
...443
....33`, `
...55
..54
.54
54
.43
..43
...33`); POSE('droite', 'gold', `
55
.554
..554
...554
....554
...443
..443
.443
.33`, `
55
.54
..54
...54
..43
.43
33`);
  POSE('reglages', 'gold', `
....44
.4.4443.3
.44554433
..44##333
444####332
344####322
..33##322
.33333222
.3.3322.2
....22`, `
...4
.44543
.4##32
44##332
.3##32
.33222
...2`, `
.....444
.44..444..33
.44444444433
..445444443
..454444443
44444###44333
4444#####4333
4444#####3333
3344#####3332
33333###33322
..333333322
..333333222
.33333222222
.33..222..22
.....222`);
  POSE('cadenas', 'gold iron', `
...eddd
..e...d
..e...c
..e...c
.44444433
.44444332
.444##332
.433##332
.333##322
.22222221`, `
..edd
.e..c
.e..c
444433
44##32
33##22
222221`);
  POSE('verrou', 'm1 scarf', `
...444
..4...3
..4...3
..44433
.4443332
444cc3322
444cc3322
.3333222
..32221`, `
..443
.4..3
.4443
44c332
43c322
.3322`);
  POSE('etoile', 'gold', `
....5
....54
...553
.555544332
..5554432
...54433
...45323
..443.322
..4.....2`, `
...5
..554
5554432
.55432
.45323
.4...2`);
  POSE('etoile-vide', 'iron', `
....4
...4#4
...4#3
4444#3333
.4#####3
..4###3
..3###2
.3#33#2
.33..22`, `
...4
..4#3
444#333
.4###3
.3###2
.33.22`);
  POSE('info', 'cloth fang', `
...4444
..44ff43
.443ff333
.433333332
.43fff332
.433ff332
.333ff322
.33ffff22
..322222
...2221`, `
..444
.44f33
.43332
.43f32
.33f22
.33f22
..221`);
  POSE('parchemin', 'iPapier scarf', `
.5555555544
.4555555552
..44444433
..42222243
..44444433
..42222333
..44444433
.45555554
.33333332`, `
5555554
.444443
.422233
.444433
.422333
5555543
3333332`);
  POSE('canal', 'cloth g8', `
3333333333
333333c333
33333cdc32
3333cdfdc2
33333cdc32
333333c322
222222222
..322
..22
.2`, `
4444443
333c332
33cfc32
333c322
2222222
.32
.2`);
  POSE('sac', 'leather gold', `
....33
...3..2
..444433
.44444433
.45444332
.44444332
334ed3322
333dc3322
.3333322
.2222222`, `
...44
..4..3
.544443
.533332
.11d11
4.4d3.2
4433322
.222221`);
  POSE('livre', 'scarf gold iPapier', `
.4444444d
.144443333
.144d43333
.14ded3333
.143d33333
.143333332
.1333333d2
.1zzzzzzy
.122dd222`, `
.44444d
144d333
14ded33
143d332
133333d
1zzzzy
.22d22`);
  POSE('sablier', 'gold m2 hot', `
.4444444433
..f.....d
..fxyyxed
...fyyxd
....fxd
...f.ed
..f.y..d
..fyyyxd
.4444444433`, `
4444433
.f...d
.fyxed
..fxd
.f.y.d
.fyyxd
4444433`);
  POSE('neuf', 'scarf+ iPapier', `
...4443
.44433333
.4433ff332
44333ff3332
43333ff3322
43333ff3322
43333333322
.333ff3322
.333ff3222
...22222`, `
..443
.43f33
443f332
433f332
.33332
.33f32
..222`);
  POSE('crane', 'fang', `
..344433
.34444433
344444433
34##4##33
34##4##32
.3444433
..34#432
..33332
..3#3#3`, `
.34443
344443
4##4##
4##4##
.44#43
.3434`);
  POSE('sceau', 'j7 scarf', `
...4433
.44444333
.43111133
443444311
433141331
.33141311
.33311111
..333111
.dcc.ccb
.d.c.c.b`, `
..443
.44433
4311131
4343311
.33111
.dc.cb
.d...b`, `
.....4444
..444444433
.445544333333
.45444111331
4544111111331
4441444444311
4441114411311
4431114411311
.331144443311
.333111113111
..33311111111
..dc3311.ccb
.ddcc...ddcb
.dcc.....ccb
.d.c.....c.b`);
  POSE('son', 'gold g5', `
.....4..c
....44...c
...444.c..d
444443..d.d
434333..d.d
434333..d.d
333332..d.d
...332.c..d
....32...c
.....2..c`, `
...4
..44..d
4443.c.d
4343.c.d
3333.c.d
..32..d
...2`);
  POSE('musique', 'gold', `
...555544
...544433
...5....3
...5....3
...5....3
...5....3
.445..443
4443.4433
.33...33`, `
..55544
..54433
..5...3
..5...3
445.443
433.332`);
  POSE('vibration', 'iron g8 gold g5', `
...44443
...4dcc3
.C.4cbb3.C
C..4bbb3..C
C..4bbb3..C
.C.4bbb3.C
...4bbb2
...44x32
...33322`, `
..4443
C.4dc3.C
.C4bb3C
.C4bb3C
C.4bb2.C
..4x32`);
  POSE('tri', 'gold m1 iPapier', `
44443...y
33332...y
........y
eeed....y
dddc....y
......yyyyx
43.....yyx
32......x`, `
4444443
3333332
.......
eeeed
ddddc
.......
yyy
xxx`);
  POSE('vendre', 'gold wood iVert', `
.....4
.444433332
.4...d...2
4.4..d..2.2
4.4..d..2.2
5554.d.4443
.43..d..32
.....d
...44332`, `
......y
.444.yyy
45543.x
4354..x
4343..w
3432
.333`);
  POSE('fondre', 'iron hot m1 hot', `
...yx..B
.A.yx
...yx.A
.44ddd33
4cddeedc33
.4444433
.44433332
.4bccbb32
.33333322
..222221`, `
A.yx.B
..yx
4cdedc33
.44433
.4bcb2
.33322`);
  POSE('renforcer', 'iron+ wood iVert', `
..44
.4543
45443....y
.44332..yyy
..33dd.yyyyy
...2.dc..y
......dc.y
.......dcx
........dx`, `
44...y
543.yyy
43d.yyyy
..dd.yx
....dyx
.....yx`);
  POSE('refondre', 'gold hot', `
...444..4
.44443344
.4.....444
4...ff.443
4..fffe
3.eeedd..2
333.dd..22
333....22
2.33322
2..222`, `
..444.4
.4..344
4.ff333
4.eed.2
333.d.2
33...2
2.222`);
  POSE('regraver', 'stone m1 g3 g3', `
........ed
.......fe
......fec
..444fecB
.443.fc
4443B3332
44yB33332
4333x3322
433y33322
.3222221`, `
.....ed
....fe
.44fe.B
44y3332
433x322
43y3322
.32221`);
  POSE('renommer', 'fang gold cloth iGres', `
.......34
......444
....4443
...44443
..44443
..4443
..C43
.dC
.d
d.yyyyyy`, `
.....34
...444
..4443
..443
..C3
.d
d.xxxx`);
  POSE('annuler', 'gold', `
...4
..44
.444444
44444443
.333...33
..33....3
...3....2
.......32
..333332
..22222`, `
..4
.4444
44443
.33..3
..3..3
....32
.3322`);
  POSE('commande', 'iPapier j7', `
.5555555544
.4555555552
..44444433
..42222243
..44444433
..4222ed33
..444eedc3
.4555dccb
.3333.cb`, `
5555554
.444443
.422243
.444433
.42edc3
555dcb`);
  POSE('expedition', 'gold iPapier scarf cloth', `
....43
...4442
.44fff433
.4ffffz32
4fffezye32
4ffezxee32
4ffCxeed32
3fCCeedd31
.3Ceedd21
.33eed221
...2221`, `
...4
.44443
4ff.z32
4fezy32
4fCxe32
3Ceed21
.33221`);
  POSE('duel', 'm1 gold m7 g5', `
xx.......55
wxx.....554
.wxx...554
..wxB.B54
...BFFB
...BFFB
.d.5BBxxd
..d54.wx
..cd..dc
.d.d.d.d
d.......d`, `
xx...55
wxx.554
.wB.B4
..FF
d5B.Bxd
.d..d
d....d`);
  POSE('porter', 'm1 leather gold', `
.4......3
444.4.333
4444543332
.33454322
..445432
..444332
..y444x2
..ddedc
...4432
....32`, `
44.4.33
4445332
.345322
.4y4x2
.ddec
..432`);
  /* les lieux, à 8 : un mot de paysage, sans cadre (à 12, la vignette sculptée se lit encore) */
  for (const [id, mats, z] of [['carriere', 'hot iGres wood', '22222222/2255222x/2255222x/dd22222x/ddd2222x/ccddddcc/bbccccbb/aaabbbaa'], ['bois', 'cloth iMousse g2 eyeR', '11111xx1/1b111xx1/1b1b1111/bbbb1b11/bbbbbbb1/abbababb/aaaaaaaa/aaBaBaaa'], ['galeries', 'stone water g8', '33333332/32000032/20000z01/20000y01/20000001/00000000/bbcccfbb/cbbbbccb'], ['ruines', 'water iGres g3', '11111111/1fff11ff/1d1d11d1/1d1c11d1/1d1c21dx/2d2c32d3/dddddddd/cbccbccb'], ['forteresse', 'hot iNoir hot', '0000a000/1a00a0a1/1a1aaaa1/3aaaaaa3/3aayaaa3/4aaaaaa4/aaaxxaaa/aaaxxaaa'], ['nid', 'iEcaille iRose hot g8', '0000c000/0d000000/0e0330d0/0e0443e0/ce3443e0/yy3333yy/yyyyyyyy/xxxxxxxx'], ['puits', 'g9 stone dark', 'u0110u0u/u01220uu/u01310u1/uu1210uu/edddddcc/d013310b/cddddccb/bbccbbba']]) { const g = z.split('/'); G['zone-' + id] = [mats.split(' '), { 8: g }]; }
  /* runes : la même pierre, un signe de 7 × 7 puis de 6 × 6 */
  const SIGNE = {
    saignee: ['#....../.##..../...##../#....#./.#...../..#..#./.....#.', '##..../..##../#...#./.#..../..#.#./....#.'], brasier: ['...#.../..##.../..#.#../.#.#.#./.#.##.#/.#...#./..###..', '..#.../..##../.#.#../#.##.#/#.##.#/.####.'], vampire: ['#.....#/###.###/#######/.#...#./.#...#./.#...#./.......', '#....#/######/##..##/.#..#./.#..#./......'],
    foudre: ['....##./...##../..##.../.#####./...##../..##.../..#....', '...##./..##../.####./..##../.##.../.#....'], cruel: ['..#..#./..#..#./.#..#.#/.#..#.#/#..#..#/#..#.#./..#..#.', '..#..#/.#..#./.#.#.#/#..#.#/#.#.#./..#...'], precis: ['...#.../.#...#./......./#..#..#/......./.#...#./...#...', '..##../.#..#./#....#/#....#/.#..#./..##..'],
    geant: ['...#.../...#.../.#####./..###../#..#..#/##...##/#######', '..##../.####./..##../#....#/##..##/######'], leger: ['.....##/...####/..###.#/..#.##./.#.##../.##..../#......', '...###/..####/.##.#./.#.##./.##.../#.....'], brise: ['###..##/#...#.#/#..#..#/#..#.#./.#..#.#/.#.#.#./..#.#..', '###.##/#..#.#/#.#..#/#..#.#/.#.##./..#...'],
    rempart: ['#.#.#.#/#######/#.....#/#..#..#/#..#..#/#..#..#/#######', '#.##.#/######/#....#/#.##.#/#.##.#/######'], epines: ['...#.../.#.#..#/..##.#./...##../.#.#..#/..##.#./...##..', '..#..#/#.#.#./.###../..#..#/#.#.#./.###..'], souffle: ['....##./......#/#####../......./######./......#/....##.', '...##./.....#/####../....../#####./...##.'],
    colosse: ['..###../..#.#../#######/#.....#/#.###.#/#.#.#.#/#.#.#.#', '..##../..##../######/#....#/#.##.#/#.##.#'], trempe: ['#######/#.....#/#.###.#/#.#.#.#/.#.#.#./..#.#../...#...', '######/#....#/#.##.#/#.##.#/.#..#./..##..'], reflexe: ['#....##/#..##../#.#..../##...../#.#...#/#..##.#/#...###', '#...##/#.##../##..../#.#..#/#..#.#/#..###'],
    fureur: ['#.....#/.#...#./..#.#../.#...#./......./.#.#.#./#.#.#.#', '#....#/.#..#./.#..#./....../#.##.#/.#..#.'], torpeur: ['..#.###/.#....#/#....#./#...###/#....../.#...#./..###..', '..#.##/.#...#/#...#./#...##/##..#./.###..'], dor: ['..###../.#...#./#.###.#/#..#..#/#..#..#/.#.#.#./..###..', '.####./#....#/#.##.#/#.##.#/#....#/.####.'],
    glane: ['...#.../.#.#.#./..###../.#.#.#./..###../...#.../...#...', '#.##.#/.####./#.##.#/.####./..##../..##..'], ferveur: ['..###.#/.#...##/#...###/#..#.../#.....#/.#...#./..###..', '.###.#/#...##/#..###/#...../#....#/.####.'],
  };
  const PIERRE = { 12: ['.4444444443.', '444444444333', '441111111332', '441111111332', '341111111332', '341111111322', '341111111322', '331111111322', '331111111222', '333333322222', '.2222222221.'], 8: ['.444443.', '41111113', '41111113', '41111112', '31111112', '31111112', '31111112', '.322221.'] };
  for (const id in SIGNE) { const mats = ['stone', RUNES[id][0]], pose = (p, s, x0, y0) => p.map((l, y) => [...l].map((c, x) => { const q = (s[y - y0] || '')[x - x0]; return q === '#' ? 'c' : c; }).join('')); G['rune-' + id] = [mats, { 12: pose(PIERRE[12], SIGNE[id][0].split('/'), 2, 2), 8: pose(PIERRE[8], SIGNE[id][1].split('/'), 1, 1) }]; }
  /* dons : la médaille à 12, l'emblème seul à 8 */
  const EMBLEME = {
    aube: ['hot cloth', '...4/.4.4.4/..454/.45554/4555554/bbbbbbb/.3.3.3'], orage: ['g5 g4', '...444b/..444/.4444/b.4443./..443/.443.b/.4'], faim: ['fang maw', 'ccccccb/4c4c4c4/4.4.4.4/......./.4.4.4/c4c4c4c/ccccccb'], echo: ['m1 j5 gold', '....d..5/...d..54/..d..54/.d..54/.yy54/.y.yy/y..y'], bourreau: ['m1 wood', '.445/44554/4445d3/.44d/..d/.d/d'], phenix: ['hot hot', '4..4..4/44.5.44/.44543/.34543/..343/..3.3/.3...3'],
    miroir: ['j5 gold', '..eed/.e553c/.e533c/.e333c/..dcc/...d/...c'], montagne: ['stone fang', '...f/..ff2/..4e32/.4443f/.44333e/4443322'], etendard: ['scarf wood gold', 'e33.33/e343333/e34y332/e333322/e3..22/d/d'], midas: ['gold', '..4.4/.44.43/.44443/.4444343/.344433/..33332/..2222'], veilleuse: ['hot gold', '...e/..edd/..#5#/.e454d/.e555d/.e343d/.eeddc'], maitre: ['m5 wood g3', '..44/.4543/..443/...e3/..e..x/.e..xyx/e....x'],
  };
  const MEDAILLE = ['....5543', '..5bbbbbb3', '.5bbbbbbbb3', '.4bbbbbbbb2', '4bbbbbbbbbb2', '4bbbbbbbbbb2', '3bbbbbbbbbb2', '3bbbbbbbbbb1', '.3bbbbbbbb1', '.2bbbbbbbb1', '..2bbbbbb1', '....2211'];
  for (const id in EMBLEME) { POSE('don-' + id, EMBLEME[id][0], '\n' + EMBLEME[id][1].replace(/\//g, '\n')); G['@' + id] = [['gold', DONS[id][0] + '-'], { 12: MEDAILLE }]; }
  /* pose une grille ; faux si l'icône n'en a pas à cette taille */
  function grille(id, nn) {
    let g = G[id]; if (!g) return false; if (nn === 12 && id.startsWith('don-')) { grille('@' + id.slice(4), nn); g = [g[0], { 12: g[1][8] }]; } const r = g[1][nn]; if (!r) return false; let w = 0; for (const l of r) w = Math.max(w, l.length); const X = Math.max(0, (nn - w) >> 1), Y = Math.max(0, (nn - r.length) >> 1);
    for (let y = 0; y < r.length; y++) for (let x = 0; x < r[y].length; x++) {
      const c = r[y].charCodeAt(x); if (c === 46) continue; if (c === 35) { P._dot(X + x, Y + y, 'ink', .1); continue; } if (c === 42) { P._dot(X + x, Y + y, 'fang', .99); continue; }
      const f0 = c < 58 ? 0 : c > 116 ? 2 : c > 96 ? 1 : 3, v = c - [48, 97, 117, 65][f0], m0 = g[0][f0], e = m0.charCodeAt(m0.length - 1), m = e === 43 || e === 45 ? m0.slice(0, -1) : m0, t = (v + .5) / 6 + (e === 43 ? .17 : e === 45 ? -.12 : 0); if (f0 === 3) apres.push([(X + x + .5 - nn / 2) / k, (Y + y + .5 - nn / 2) / k, m, t, 1]); else P._dot(X + x, Y + y, m, t);
    }
    return true;
  }

  /* ---- cuisson ---- */
  function toile(nn) { P = new Pen(nn, nn, nn / 2, nn / 2); n = nn; k = n / 32; gd = n > 20; apres.length = 0; at(); }
  function signe(id, nn = 32) {
    toile(nn); if (!I[id]) id = 'info';
    if (!grille(id, nn)) I[id](); P.finish(); at(); // les étincelles viennent après : elles n'ont pas de contour
    for (const [x, y, m, t, sur] of apres) { const a = clamp(Math.floor(n / 2 + x * k), 0, n - 1), b = clamp(Math.floor(n / 2 + y * k), 0, n - 1); if (!P.mat[b * n + a] || (sur && P.flag[b * n + a] & RIG.LINE)) P._dot(a, b, m, t); }
    const px = new Uint32Array(nn * nn); RIG.draw(px, nn, nn, P.frame(), P.ox, P.oy, {}); return { w: nn, h: nn, ax: nn / 2, ay: nn / 2, px };
  }
  /* une pièce d'équipement dans une case de nn × nn, l'éclat de sa qualité autour, ses runes en bas à droite */
  const ECLAT = [null, ['#7cc0ff', '#2f74e0'], ['#e2b0ff', '#8a3ae0'], ['#ffb13a', '#e8561c'], ['#fff0a0', '#e8a020'], ['#ff7a4a', '#d01830']], teinte = (h) => { const [r, g, b] = RIG.hex(h); return (255 << 24 | b << 16 | g << 8 | r) >>> 0; };
  function pieceIcone(genre, t, q, runes, nn = 32) {
    const fin = nn >= 20, m = !q ? 0 : q < 3 || !fin ? 1 : 2, fr = RIG.ITEMS.item(genre, t, nn - m * 2), px = new Uint32Array(nn * nn), D0 = new Uint8Array(nn * nn).fill(9), file = []; RIG.draw(px, nn, nn, fr, nn / 2, nn / 2, {});
    if (q) { // distance à la silhouette, par l'extérieur seulement : le trou d'un anneau reste un trou
      for (let i = 0; i < px.length; i++) if (px[i] >>> 24) D0[i] = 0; const dehors = new Uint8Array(nn * nn), va = (x, y) => { const i = y * nn + x; if (x >= 0 && y >= 0 && x < nn && y < nn && D0[i] && !dehors[i]) { dehors[i] = 1; file.push(x, y); } };
      for (let i = 0; i < nn; i++) { va(i, 0); va(i, nn - 1); va(0, i); va(nn - 1, i); } for (let i = 0; i < file.length; i += 2) { va(file[i] + 1, file[i + 1]); va(file[i] - 1, file[i + 1]); va(file[i], file[i + 1] + 1); va(file[i], file[i + 1] - 1); }
      const v = (x, y) => (x < 0 || y < 0 || x >= nn || y >= nn ? 9 : D0[y * nn + x]); for (let d = 1; d < 4; d++) for (let y = 0; y < nn; y++) for (let x = 0; x < nn; x++) if (v(x, y) === 9 && dehors[y * nn + x] && Math.min(v(x + 1, y), v(x - 1, y), v(x, y + 1), v(x, y - 1)) === d - 1) D0[y * nn + x] = d;
      const [clair, fonce] = ECLAT[q].map(teinte), or = teinte('#ffd763'), blanc = teinte('#fffbe0');
      for (let y = 0; y < nn; y++) for (let x = 0; x < nn; x++) {
        const i = y * nn + x, d = D0[i], haut = v(x + 1, y) < d || v(x, y + 1) < d, h = RIG.hash2(x * 5 + 3, y * 7 + 11); let c = 0;
        if (d === 1) c = q === 1 ? (haut ? clair : (x + y) & 1 ? fonce : 0) : q === 3 ? (h < .62 ? (haut ? clair : fonce) : 0) : haut ? clair : fonce;
        else if (d === 2 && fin) c = q === 3 ? (h < .16 ? clair : 0) : q === 4 ? ((x + y) % 3 === 0 ? or : 0) : q === 5 ? ((x + y) & 1 ? 0 : or) : 0; else if (d === 3 && fin) c = q === 3 ? (h < .1 ? fonce : 0) : q > 3 && h < .12 ? blanc : 0;
        if (c) px[i] = c;
      }
      if (q === 1 || q > 3) { let bx = -1, by = 0, s = -1e9; for (let y = 1; y < nn - 1; y++) for (let x = 1; x < nn - 1; x++) if (!D0[y * nn + x] && x - y * 1.4 > s) { s = x - y * 1.4; bx = x; by = y; } for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (bx > 0) px[(by + b) * nn + bx + a] = a || b ? (q === 1 ? clair : or) : blanc; } // l'éclat, au bout le plus haut
    }
    if (nn >= 24) (runes || []).slice(0, 3).forEach((id, j) => { const r = RUNES[id]; if (!r) return; const R0 = RIG.BY[r[0]].ramp, X0 = nn - 4 - j * 5, Y0 = nn - 4; for (let y = -3; y < 4; y++) for (let x = -3; x < 4; x++) { const d = Math.abs(x) + Math.abs(y); if (d > 3) continue; const c = d === 3 ? [18, 9, 18] : R0[d === 2 ? 0 : d ? 1 : R0.length - 1], a = X0 + x, b = Y0 + y; if (a < nn && b < nn) px[b * nn + a] = (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0; } });
    return { w: nn, h: nn, ax: nn / 2, ay: nn / 2, px };
  }
  /* La table est ouverte : icones-guilde.js y ajoute ses dessins (I) et ses grilles (POSE), blason.js reprend le même crayon.
     P, n, k et gd changent à chaque cuisson : on les lit par outils.P, outils.k…, jamais une fois pour toutes. */
  RIG.SIGNES = { ids: () => Object.keys(I), I, POSE, outils: { toile, at, f, S, F, B, L, D, T, E, A, deux, R, branches, ech, COEUR, ECU, FEU, ECLAIR, X, CHEV, flamme, epee, ecu, piece, gemme, cristal, fleche, crane, marteau, rayons, mur, toit, feu, pin, lune, anse, rouleau, livre, tour, cadre, get P() { return P; }, get n() { return n; }, get k() { return k; }, get gd() { return gd; }, get apres() { return apres; } } };
  RIG.JOBS.signe = signe; RIG.JOBS.signeObjet = pieceIcone;
});
