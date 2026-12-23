/* ports.js : les façons de porter le métal. Ilan met l'armure telle qu'elle sort de la forge (armures.js) ; les autres en prennent un morceau,
   à leur manière, et l'on voit toujours leur visage, leur coiffe et leurs habits. Le métal donne la couleur et l'éclat, la personne donne la forme.
   PORTS.tete[nom](P, m, g, r, o)    repère de la tête : origine au menton, regard vers +x, sommet du crâne vers y = −15,5
   PORTS.epaule[nom](P, m, g, r, o)  repère de l'épaule : origine au milieu de l'épaule, y vers le bas le long du bras
   PORTS.torse[nom](P, m, g, r, o)   repère du torse : origine au bassin, cou vers y = −17
   m : le métal, g : sa lueur, r : son rang (0 à 5 : plus il est haut, plus la pièce est grande), o : { c: l'étoffe de la personne, w: le vent, ph: la phase de ce qui flotte } */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { spline } = RIG, { sin, cos, PI, hypot } = Math;
  const vers = (P, x, y, X, Y, w, c) => P.begin().lock(x, y, X - x, Y - y, w, c), S = { shadow: [0, 1, .22] }, S1 = { shadow: [1, 1, .2] };
  const dent = (P, m, x, y, X, Y, w = 1.6, o) => { const l = hypot(X - x, Y - y) || 1, a = -(Y - y) / l * w, b = (X - x) / l * w; P.begin().poly([[x + a, y + b], [X, Y], [x - a, y - b]], { bevel: 1.1 }).commit(m, o); };
  const gemme = (P, g, m, r, x, y, k = 1.3) => { P.begin().ball(x, y, k + .7).commit(m, { edge: 1 }); P.begin().ball(x, y, k).commit(r >= 2 ? g : 'gold', { edge: 0 }); };
  const feu = (P, g, r, pts, t = .8) => { if (r >= 3) P.path(pts, g, t); };
  const forme = (P, m, pts, o, b = 1.6, c = .4) => P.begin().poly(spline(pts, true, 3), { bevel: b, curve: c }).commit(m, o);

  /* ================= SUR LA TÊTE ================= rien ne couvre le visage en entier */
  const tete = {
    bandeau(P, m, g, r) { // un cercle de front, une lame dressée au milieu
      P.begin().poly(spline([[-6.9, -9], [-6.8, -11.6], [0, -12.4], [7.3, -12.8], [7.7, -10.6], [0, -10], [-6.6, -8.6]], true, 3), { bevel: 1.1 }).commit(m, S); const h = 2.4 + r * .9; P.begin().poly([[3.2, -12], [4.8, -12.6 - h], [6.6, -12.2], [5, -9.4]], { bevel: 1.2 }).commit(m, { bias: .08, edge: 1 }); if (r >= 2) P.dot(4.9, -11.6, g, .95); else P.dot(4.9, -11.6, 'gold', .9);
    },
    ailettes(P, m, g, r) { // une aile à l'oreille
      const n = 2 + (r > 1) + (r > 3), k = 1 + r * .1; for (let i = n - 1; i >= 0; i--) vers(P, -2.4, -8.6 - i * .5, -2.4 - (7.4 - i * 1.6) * k, -9.6 - (3 + i * 2.6) * k, 3, -1.2).commit(m, { bias: i * .05, edge: i ? 1 : 2 }); P.begin().ball(-2.4, -8.6, 2.1).commit(m, S1); if (r >= 2) P.dot(-2.4, -8.8, g, .95); feu(P, g, r, [[-4.4, -10.4], [-7.4 * k, -12.6 * k]]);
    },
    cornes(P, m, g, r) { // deux cornes de taureau : l'une part vers l'avant, l'autre vers l'arrière, les pointes remontent
      const k = .86 + r * .1, c = (x, y, s, b, q) => { const X = (u) => x + s * u * k * q, Y = (v) => y - v * k * q; P.begin().poly(spline([[X(-.6), Y(-1.9)], [X(4.6), Y(-1.7)], [X(8.4), Y(1.8)], [X(9), Y(8.6)], [X(6.8), Y(4)], [X(3.8), Y(1.8)], [X(-.4), Y(1.9)]], true, 4), { bevel: 1.7 }).commit(m, { bias: b, shadow: [0, 1, .2] }); for (const u of [1.4, 3.4]) P.path([[X(u), Y(1.7)], [X(u + .5), Y(-1.5)]], 'ink', .2); if (r >= 3) P.dot(X(8.7), Y(7), g, .9); };
      c(4.8, -13, 1, -.1, .82); P.begin().poly(spline([[-6.8, -8.8], [-6.4, -12.4], [0, -14.8], [6, -14.2], [7.4, -11.4], [0, -12], [-5.6, -8.6]], true, 3), { bevel: 1.1 }).commit(m, S); c(-4, -12, -1, .05, 1); P.begin().ball(-3.6, -11.8, 1.8).commit('gold', { edge: 1 });
    },
    belier(P, m, g, r) { // une corne enroulée autour de l'oreille
      const k = .86 + r * .08, A = []; for (let i = 0; i <= 9; i++) { const u = i / 9, a = -1.2 - u * 4.6, q = (5.2 - u * 2.6) * k; A.push([-3.2 + cos(a) * q * 1.05, -8.6 + sin(a) * q]); } P.begin(.8); for (let i = 1; i < A.length; i++) P.limb(A[i - 1][0], A[i - 1][1], 2.3 - (i - 1) * .17, A[i][0], A[i][1], 2.3 - i * .17); P.commit(m, S1); for (let i = 2; i < 9; i += 2) P.dot(A[i][0], A[i][1], r >= 3 ? g : m, r >= 3 ? .9 : .16);
    },
    mentonniere(P, m, g, r) { // elle protège la mâchoire et la nuque, rien d'autre
      forme(P, m, [[-5.4, -9.6], [-3, -8.6], [-1.8, -4.4], [1.6, -1.6], [5.8, -1.8], [6.2, .6], [2, 1.9], [-3, .4], [-5.8, -4]], S, 1.8, .5); P.path([[-4, -8], [-2.8, -3.8], [1, -.6], [5, -.8]], r >= 3 ? g : m, r >= 3 ? .8 : .94); if (r >= 2) dent(P, m, -4, -7.6, -8.4, -11.4 - r * .5, 1.8, { bias: .06 }); P.dot(-3.6, -8.2, 'gold', .9);
    },
    masque(P, m, g, r) { // un demi-masque : l'œil brille dans la fente
      forme(P, m, [[-1.6, -12.4], [3, -13], [7.5, -12], [7.4, -8.6], [6.6, -7], [4.4, -6.4], [1.6, -7.2], [-.8, -8.4]], S, 1.6, .5); P.begin().poly([[2, -9.8], [6.8, -10.2], [6.6, -8.4], [2.6, -8.2]], { bevel: 0 }).commit('ink', { edge: 0 }); P.path([[3.6, -9], [5.6, -9.2]], r >= 2 ? g : 'hot', .95); if (r >= 3) dent(P, m, .4, -12.4, -2.4, -16.4, 1.7, { bias: .08 }); P.path([[-1.4, -10], [-5.6, -9]], 'leather', .2);
    },
    visiere(P, m, g, r) { // la visière d'un heaume, relevée sur le front
      forme(P, m, [[-2.4, -11.4], [-.6, -15.4], [5, -18.4 - r * .3], [11 + r * .3, -16.4], [9.4, -13.2], [5.4, -13], [.6, -11.4]], S, 1.8, .4); for (const d of [0, 1.5]) P.path([[2 + d, -15.6 - d * .3], [8 + d * .6, -15.6 - d * .5]], 'ink', .15); P.begin().ball(-2, -11.4, 1.7).commit('gold', { edge: 1 }); feu(P, g, r, [[1, -13], [5.4, -14.2], [9.4, -14.4]]);
    },
    crete(P, m, g, r, o) { // une crête à la romaine, à la couleur de la personne
      const n = 6; for (let i = 0; i < n; i++) { const u = i / (n - 1), a = -.78 - u * 1.9, x = -.2 + cos(a) * 6.4, y = -9 + sin(a) * 6.6, l = 4 + r * .5 + sin(u * PI) * 1.8; vers(P, x, y, x + cos(a) * l - .8 - (o.w || 0) * .6, y + sin(a) * l, 3.2, -.8).commit(o.c, { edge: 1, bias: i & 1 ? .1 : -.06 }); }
      P.begin().poly(spline([[-6.8, -7.4], [-6.4, -12], [-1.4, -15.8], [4.6, -15], [5.2, -13.4], [-.8, -13.8], [-4.8, -10.8], [-5, -7]], true, 3), { bevel: 1.2 }).commit(m, S); feu(P, g, r, [[-5.8, -9], [-4.6, -12.2], [-1, -14.6], [4, -14.2]]);
    },
    couronne(P, m, g, r) { // un cercle à pointes, posé de travers juste ce qu'il faut
      const h = 2.6 + r * .7, L = [[-6.6, -11.4]]; for (let i = 0; i < 5; i++) { const x = -6.4 + i * 3.3; L.push([x + .2, -12.6 - h - (i === 3 ? 1.6 + r * .4 : i & 1 ? .8 : 0)], [x + 1.7, -13.2]); } L.push([7.6, -11.8], [.4, -11]); P.begin().poly(L, { bevel: 1.1 }).commit(m, S); P.path([[-5.8, -12.2], [.4, -11.8], [6.8, -12.4]], m, .12); for (const [x, y] of [[-3, -12.6], [.6, -12.4], [4.2, -12.7]]) P.dot(x, y, r >= 2 ? g : 'hot', .95);
    },
    lunettes(P, m, g, r) { // des lunettes d'artisan sur le front
      P.path([[-6.8, -10.4], [-3, -11.8], [1, -12.4]], 'leather', .3); P.path([[-6.8, -9.8], [-3, -11.2], [1, -11.8]], 'leather', .16); for (const [x, b] of [[6, -.06], [2.4, .04]]) { P.begin().ball(x, -13, 2.7).commit(m, { bias: b, shadow: [0, 1, .2] }); P.begin().ball(x + .2, -13, 1.6).commit(r >= 2 ? g : 'j4', { edge: 0 }); P.dot(x - .5, -13.8, 'hBlanc', .98); }
    },
    halo(P, m, g, r, o) { // un anneau qui flotte
      const y = -20.4 + sin(o.ph || 0) * .5, k = 1 + r * .06, A = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * 2 * PI; A.push([.2 + cos(a) * 6.6 * k, y + sin(a) * 1.9 * k]); } P.begin(.6); for (let i = 1; i < A.length; i++) P.limb(A[i - 1][0], A[i - 1][1], .8, A[i][0], A[i][1], .8); P.commit(m, { edge: 1 }); P.path(A.slice(1, 8), g, .9); for (let i = 0; i < 2 + r; i++) { const a = -PI * (.12 + .76 * i / (1 + r)); dent(P, m, .2 + cos(a) * 6.4 * k, y + sin(a) * 1.8, .2 + cos(a) * 9.6 * k, y + sin(a) * 5 * k, 1, { edge: 1 }); }
    },
    laurier(P, m, g, r) { // des feuilles de métal, de la nuque au front
      const n = 5; for (let i = 0; i < n; i++) { const u = i / (n - 1), x = -6 + u * 10.6, y = -9.4 - sin(u * 2.4) * 3.2 - u * .8; vers(P, x, y, x + 3.8 + r * .16, y - 3 - r * .22, 2.7, .6).commit(m, { edge: 1, bias: i & 1 ? .1 : -.06 }); } if (r >= 2) for (const [x, y] of [[-3.8, -10.6], [1.4, -12]]) P.dot(x, y, g, .95);
    },
    plumet(P, m, g, r, o) { // une agrafe, une longue plume
      const w = (o.w || 0) * 1.4; vers(P, -3.4, -12.4, -12.4 - w - r * .5, -16.6 - r * .5, 4.2, -3.4).commit(o.c); P.path([[-4.4, -13.4], [-8.4 - w * .5, -16.4], [-11.6 - w, -16.8]], o.c, .9); P.begin().poly(spline([[-6, -9.8], [-5.6, -13], [-1.6, -14.8], [-.8, -12.4], [-3.6, -11], [-4.4, -9.4]], true, 3), { bevel: 1.2 }).commit(m, S1); gemme(P, g, m, r, -3.2, -12.2, 1);
    },
    mailles(P, m, g, r) { // un camail : il encadre le visage et tombe sur la nuque
      const tex = (x, y) => (((Math.floor(x) + (Math.floor(y) & 1)) & 1) ? .12 : -.12); P.begin().poly(spline([[-1.8, -14.8], [-6.2, -13], [-7.8, -8], [-8, -1.6], [-5.6, 2], [-1.8, 1.8], [-2, -3.6], [-3.4, -7.4], [-2.6, -11.4]], true, 3), { bevel: 2 }).commit(m, Object.assign({ tex, bias: -.1 }, S1)); P.begin().poly(spline([[-6.6, -11], [-4, -14.4], [1, -16], [5, -14.8], [4.8, -13.2], [.8, -14.2], [-3, -12.6], [-5.4, -9.8]], true, 3), { bevel: 1 }).commit(m, { bias: .06 }); feu(P, g, r, [[-5, -11.6], [-2.4, -13.8], [2, -15]]);
    },
    frontal(P, m, g, r) { // une pointe de métal qui descend entre les yeux
      forme(P, m, [[-3.4, -11.6], [-2, -14.8], [3, -17 - r * .4], [6.8, -14.8], [7.4, -11.8], [6.8, -8.6], [5.4, -11], [1, -11.8]], S, 1.6, .5); P.path([[3.2, -16.4], [5.6, -13.6], [6.6, -9.8]], r >= 3 ? g : m, .95); for (const x of [-1.6, 1.6]) P.dot(x, -12.8, 'gold', .85);
    },
    eclats(P, m, g, r, o) { // des éclats de métal en suspens autour de la tête
      const n = 3 + (r >> 1); for (let i = 0; i < n; i++) { const a = PI + (i + .5) / n * PI, q = 9.6 + (i & 1) * 1.8 + sin((o.ph || 0) + i * 2) * .6, x = .4 + cos(a) * q, y = -9 + sin(a) * q, k = 1.5 + r * .16 + (i & 1) * .5; P.begin().poly([[x - k * .8, y], [x, y - k * 1.5], [x + k * .8, y], [x, y + k * 1.5]], { bevel: .8 }).commit(m, { edge: 1, bias: .06 }); if (r >= 2) P.dot(x, y, g, .95); }
    },
    capuchon(P, m, g, r) { // une bordure de métal et une chaînette : pour ceux qui cachent déjà leur tête
      const A = spline([[1.6, -16.2], [5.4, -13.6], [7, -9], [6.2, -3.6], [3.6, .6]], false, 3); P.path(A, m, .92); P.path(A.map((q) => [q[0] - .9, q[1]]), m, .3); gemme(P, g, m, r, 5, -14.2, 1.1);
    },
  };

  /* ================= SUR L'ÉPAULE ================= */
  const epaule = {
    ronde(P, m, g, r) { P.begin().ball(-.4, -.2, 4.4 + r * .1, 3.9).commit(m, S1); P.path([[-4, .9], [-.3, 2], [3.4, .9]], 'gold', .7); feu(P, g, r, [[-3, -1.4], [-.2, -.6], [2.6, -1.4]]); },
    lames(P, m, g, r) { for (let i = 2; i >= 0; i--) forme(P, m, [[-5.4 + i * .5, i * 2.2], [-3.2, -4.2 + i * 2.1], [1.8, -4.4 + i * 2.1], [4.6 - i * .4, -.4 + i * 2.2], [-.2, 1.8 + i * 2]], S1, 2.2, .5); feu(P, g, r, [[-3.8, 0], [-.4, 1], [3, 0]]); },
    pennes(P, m, g, r) { const k = .9 + r * .08; for (const [X, Y, w] of [[-10, 2.6, 3.4], [-11, -1.6, 3.6], [-9.6, -5.6, 3.4]]) vers(P, -1, -1, X * k, Y * k, w, -1.6).commit(m, { bias: Y * -.02 }); P.begin().ball(-.2, -.4, 3.4).commit(m, S1); if (r >= 2) P.dot(-.2, -.6, g, .95); },
    pointes(P, m, g, r) { const k = .7 + r * .09; for (const [x, X, Y] of [[-2.6, -8.4, -6.4], [-.4, -2.4, -10.4], [2, 4.4, -8]]) dent(P, m, x, -1.4, X * k, Y * k, 1.8, { bias: .06 }); P.begin().ball(-.2, .2, 4.4, 3.6).commit(m, S1); feu(P, g, r, [[-3.6, .8], [-.2, 1.8], [3.2, .8]]); },
    targe(P, m, g, r) { P.begin().ball(-1, .8, 5.2 + r * .16).commit('wood', { shadow: [1, 1, .24], bias: .04 }); const A = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * 2 * PI; A.push([-1 + cos(a) * (4.7 + r * .16), .8 + sin(a) * (4.7 + r * .16)]); } P.path(A, m, .9); P.begin().ball(-1, .8, 1.9).commit(m, { edge: 1 }); if (r >= 2) P.dot(-1, .6, g, .95); },
    fourrure(P, m, g, r, o) { for (let i = 0; i < 6; i++) { const x = -5 + i * 1.9; vers(P, x, -1.4 - sin(i / 5 * PI) * 1.8, x - 1.4 + i * .1, 4.4 - (i & 1), 3, .5).commit(o.f || 'hBure', { edge: 1, bias: i & 1 ? .1 : -.06 }); } forme(P, m, [[-4.8, -1], [-2, -4.2], [2.4, -4], [4.2, -1], [2, -1.6], [-2, -1.6]], S, 1.4, .5); P.dot(-.2, -2.8, r >= 2 ? g : 'gold', .95); },
    crane(P, m, g, r) { forme(P, 'fang', [[-5, -1.6], [-3, -5], [1.6, -5.2], [4.6, -2], [4.2, 1.4], [2.4, 4], [-.6, 2.6], [-3.6, 2]], S1, 2.2, .5); P.begin().ball(1.2, -1.6, 1.3).commit('ink', { edge: 0 }); P.begin().ball(-2, -1.4, 1).commit('ink', { edge: 0 }); if (r >= 2) P.dot(1.4, -1.6, g, .95); for (const x of [1, 2.6]) P.line(x, 2, x + .2, 3.4, 'ink', .2); const k = .8 + r * .1; dent(P, m, -3, -4, -8 * k, -8 * k, 1.8); },
    feuilles(P, m, g, r) { const k = .92 + r * .06; for (const [X, Y, w, b] of [[-7, 4.4, 4, -.08], [-1, 7.4, 4.4, 0], [5, 4.6, 4, .08]]) { vers(P, 0, -2.4, X * k, Y * k, w, .4).commit(m, { bias: b, edge: 1 }); P.path([[X * .2, -1], [X * .72 * k, Y * .72 * k]], m, .14); } P.begin().ball(0, -2, 1.9).commit(r >= 2 ? g : 'gold', { edge: 1 }); },
    sode(P, m, g, r, o) { P.begin().poly([[-5, -3.4], [4.2, -3.4], [4.8, 7], [-5.4, 7]], { bevel: 1.2 }).commit(m, S1); for (let i = 0; i < 4; i++) P.line(-4.8, -1.2 + i * 2.3, 4.4, -1.2 + i * 2.3, i & 1 ? o.c : m, i & 1 ? .7 : .12); for (const x of [-3, 0, 2.8]) for (const y of [-2.2, 2.4]) P.dot(x, y, o.c, .85); if (r >= 3) P.line(-4.4, 6, 4, 6, g, .85); },
    bande(P, m, g, r) { P.begin().poly(spline([[-2.7, 4], [-2.5, 6.6], [2.5, 6.6], [2.7, 4]], true, 2), { bevel: 1 }).commit(m, S); if (r >= 1) P.begin().poly(spline([[-2.6, 8], [-2.4, 9.6], [2.4, 9.6], [2.6, 8]], true, 2), { bevel: .9 }).commit(m, { edge: 1 }); P.dot(0, 5.2, r >= 2 ? g : 'gold', .95); },
    cristaux(P, m, g, r) { const k = .72 + r * .11; for (const [x, X, Y, w] of [[-2, -7.6, -5.4, 2], [2.4, 5.6, -5.8, 1.7], [0, -1.2, -10, 2.4]]) { dent(P, m, x, 0, X * k, Y * k, w, { bias: .04 }); P.path([[x, -1], [X * k * .8, Y * k * .8]], g, .9); } P.begin().ball(0, .4, 3.4, 2.6).commit(m, S1); },
    chaines(P, m, g, r) { for (const [y, l] of [[0, 5], [1.6, 7.4]]) for (let i = 0; i <= 6; i++) { const u = i / 6, x = -4 + u * 12, z = -1.4 + y + sin(u * PI) * l; P.begin().ball(x, z, 1).commit(m, { edge: 1, bias: i & 1 ? .1 : -.1 }); } P.begin().ball(-2.2, -1.4, 2.9).commit(m, S1); P.dot(-2.2, -1.6, r >= 2 ? g : 'gold', .95); },
    rien() {},
  };

  /* ================= SUR LE TORSE ================= l'habit reste dessous */
  const torse = {
    plates: null, // le plastron entier d'armures.js, pour ceux qui font métier de se faire taper dessus
    harnais(P, m, g, r) { for (const L of [[[-5.2, -13], [1, -8], [6, -2.4]], [[5.8, -14.4], [1, -8], [-4.6, -2.8]]]) { P.path(L, 'leather', .45); P.path(L.map((q) => [q[0], q[1] + .9]), 'leather', .2); } P.begin().ball(1, -8.4, 2.6 + r * .14).commit(m, S); gemme(P, g, m, r, 1, -8.4, 1.1); for (const [x, y] of [[-3, -11], [4.4, -12.2], [4, -4.6], [-2.8, -4.4]]) P.dot(x, y, m, .95); },
    ventriere(P, m, g, r) { for (let i = 2; i >= 0; i--) forme(P, m, [[-4.9, -6.6 + i * 2.2], [.4, -7.6 + i * 2.2], [5.4, -6.8 + i * 2.2], [5.2, -4 + i * 2.2], [.4, -4.4 + i * 2.2], [-4.8, -3.8 + i * 2.2]], { bias: -.04 * i, shadow: [0, 1, .16] }, 1.2, .5); P.path([[-4.4, -5.8], [.4, -6.8], [4.8, -6]], r >= 3 ? g : 'gold', .8); },
    oblique(P, m, g, r) { forme(P, m, [[-5.4, -13], [-2.4, -16.4], [1.2, -16.2], [4.4, -11], [6, -5.6], [2, -4.4], [-3, -5.6], [-5.4, -9]], S, 3.2, .7); P.path([[1.6, -15.4], [4.2, -10.6], [5.6, -5.8]], r >= 3 ? g : 'gold', .8); P.path([[-4.6, -9], [-1.4, -7], [2.6, -6.2]], m, .16); for (const [x, y] of [[-3.2, -13.4], [-1, -8.6]]) P.dot(x, y, 'gold', .9); },
    ecailles(P, m, g, r) { const tex = (x, y) => { const a = Math.floor(y / 2.2), u = ((x + (a & 1) * 1.3) % 2.6 + 2.6) % 2.6 - 1.3, v = y / 2.2 - a; return hypot(u / 1.3, v - .1) > .92 ? -.26 : .1 - v * .1; }; P.begin().poly(spline([[-5.2, -12.6], [-1.6, -15.6], [3.6, -15.6], [6.8, -12.4], [6, -6], [5, .6], [-4.8, .6], [-4.8, -7]], true, 3), { bevel: 4, curve: .6 }).commit(m, Object.assign({ tex }, S)); P.path([[-4.6, -13], [-1.2, -15], [3.4, -15], [6.2, -12.8]], r >= 3 ? g : 'gold', .8); },
    pectoral(P, m, g, r, o) { const L = [[-6, -15.4], [-2.4, -12.4], [1.4, -11 + r * .2], [5, -12.4], [6.8, -15]]; for (const [d, q, t] of [[2.4, m, 0], [0, 'gold', 0]]) P.begin().poly(spline(L.map((v) => [v[0] * (1 + d * .02), v[1] + d]), false, 3).concat(spline(L.map((v) => [v[0] * .9, v[1] - 3]).reverse(), false, 3)), { bevel: 1.2 }).commit(q, { edge: 1, bias: t, shadow: [0, 1, .2] }); for (let i = 0; i < 5; i++) P.dot(-4.4 + i * 2.7, -13 + sin(i / 4 * PI) * 1.6, i & 1 ? o.c : m, .9); gemme(P, g, m, r, 1.4, -9.8, 1.3); },
    cotes(P, m, g, r) { P.begin().limb(1.8, -15, 1.1, 1.8, -3, .9).commit(m); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) vers(P, 1.8, -13.6 + i * 2.8, 1.8 + s * (s > 0 ? 4.4 - i * .4 : 6.4 - i * .5), -12 + i * 2.8 + .8, 1.9, s * -1.4).commit(m, { edge: 1, bias: s < 0 ? .06 : -.06 }); if (r >= 2) P.begin().ball(1.8, -10, 1.5).commit(g, { edge: 1 }); },
    gorgerin(P, m, g, r) { forme(P, m, [[-5.2, -15.4], [-2, -18], [4, -18], [6.8, -15], [5, -11.4], [2.4, -7.6 + r * .3], [-1, -11], [-4, -12.4]], S, 2.2, .5); P.path([[-3.6, -14], [2.4, -9.2], [5.4, -13.8]], r >= 3 ? g : 'gold', .8); P.path([[-3.4, -16.4], [1, -15.4], [5, -16.6]], m, .16); },
    coeur(P, m, g, r) { P.path([[-5, -11], [1, -10]], 'leather', .3); P.path([[-3, -16.4], [1, -12]], 'leather', .4); P.path([[6, -8], [3, -9]], 'leather', .3); forme(P, m, [[-2, -13.4], [2, -14.6], [6, -13], [6.4, -9], [2.6, -5.8], [-1.6, -8.6]], S, 2.4, .6); P.begin().poly([[2.2, -12.8], [3, -10.8], [5, -10], [3, -9.2], [2.2, -7.2], [1.4, -9.2], [-.4, -10], [1.4, -10.8]], { bevel: 0 }).commit(r >= 2 ? g : 'gold', { edge: 0 }); },
    lamelles(P, m, g, r, o) { for (let i = 0; i < 5; i++) { P.begin().poly([[-5 + (i > 3) * .2, -14 + i * 2.9], [6 - (i > 1) * .7, -14 + i * 2.9], [5.8 - (i > 1) * .7, -11.4 + i * 2.9], [-4.8, -11.4 + i * 2.9]], { bevel: 1, curve: .5 }).commit(m, { edge: 1, bias: -.03 * i, shadow: i ? undefined : S.shadow }); for (const x of [-3, -.4, 2.2, 4.2]) P.dot(x, -12 + i * 2.9, o.c, .8); } feu(P, g, r, [[-4.6, -13.4], [0, -13.2], [5.4, -13.4]]); },
    broche(P, m, g, r) { P.path([[-4.6, -14.6], [-1, -11.4], [3, -12.6], [5.8, -14.4]], m, .85); gemme(P, g, m, r, -1.8, -13.6, 1.7); if (r >= 1) for (let i = 0; i < 3; i++) P.begin().ball(.6 + i * 1.8, -11.6 + i * .2, .9).commit(m, { edge: 1 }); },
    rien() {},
  };
  /* ================= À LA CEINTURE ================= */
  const pans = {
    lames(P, m, g, r) { for (const X of [[[-5.6, -.4], [-1.2, -.4], [-1.6, 6.4], [-5, 8.4], [-7.4, 6]], [[3, -.4], [5.4, -.4], [7.6, 5.4], [5.4, 7.6], [3.2, 6]]]) { P.begin().poly(X, { bevel: 1.6, curve: .3 }).commit(m, S); } P.path([[-6.6, 5], [-4.4, 6.8], [-2, 5.6]], r >= 3 ? g : 'gold', .7); },
    plaque(P, m, g, r) { P.begin().poly(spline([[.4, -.6], [4.6, -.6], [5, 4], [2.8, 7.6 + r * .3], [.6, 4]], true, 3), { bevel: 1.4 }).commit(m, S); P.dot(2.7, 2.4, r >= 2 ? g : 'gold', .95); },
    chaine(P, m, g, r) { for (let i = 0; i <= 6; i++) { const u = i / 6; P.begin().ball(-4.4 + u * 7.6, .4 + sin(u * PI) * 4.4, .9).commit(m, { edge: 1, bias: i & 1 ? .1 : -.1 }); } void g; void r; },
    rien() {},
  };
  RIG.PORTS = { tete, epaule, torse, pans }; RIG.vers = vers;
});
