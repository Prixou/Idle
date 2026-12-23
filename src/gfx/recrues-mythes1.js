/* recrues-mythes1.js : les Héros des mythes à corps d'homme ou de femme. L'acteur est celui des gens (tous les gestes, toutes les armures) ; la tête,
   ce qu'ils portent sur le dos et ce qu'ils tiennent sont dessinés ici, pour chacun d'eux.
   Repères : tête (menton à l'origine, crâne en .8, −8.6), dos et ailes (entre les épaules, y vers le bas), main (paume ouverte), cou, autour (la poitrine).
   A : la peau, B : les cheveux, C : l'habit, D : ce qui n'est qu'à lui, G : ce qui brille. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { RC, HUMAIN, xf, mul, ap, chain, spline, hash2, lerp, clamp, NOLINE } = RIG, { teteDe, queueDe, ailesDe, accessoire, dans, poser } = RC, { sin, cos, PI, abs, min, max, floor } = Math, TAU = PI * 2, UN = xf(0, 0);
  /* une boule, une plaque à angles vifs, une plaque aux bords lisses, une mèche, un membre, des mèches fondues */
  const bo = (P, x, y, rx, ry, m, o) => P.begin().ball(x, y, rx, ry, (o && o.rot) || 0).commit(m, o);
  const pl = (P, l, m, b = 1.4, o = {}) => P.begin().poly(l, { bevel: b, curve: o.cv || 0 }).commit(m, o);
  const co = (P, l, m, b = 2, o = {}, n = 3) => P.begin().poly(spline(l, true, n), { bevel: b, curve: o.cv || 0 }).commit(m, o);
  const me = (P, x, y, dx, dy, w, c, m, o) => P.begin().lock(x, y, dx, dy, w, c).commit(m, o);
  const li = (P, ax, ay, ra, bx, by, rb, m, o) => P.begin().limb(ax, ay, ra, bx, by, rb).commit(m, o);
  const touffe = (P, m, L, o = {}) => { P.begin(o.k == null ? .8 : o.k); for (const l of L) P.lock(...l); return P.commit(m, o); };
  const corde = (P, C, r, m, o = {}) => { P.begin(o.k == null ? .8 : o.k); const n = C.length - 1; for (let i = 0; i < n; i++) P.limb(C[i][0], C[i][1], r(i / n), C[i + 1][0], C[i + 1][1], r((i + 1) / n)); return P.commit(m, o); };
  const arc = (x, y, rx, ry, a, b, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const u = a + (b - a) * i / n; return [x + cos(u) * rx, y + sin(u) * ry]; });

  /* ================= UNE TÊTE D'HOMME, ET CE QU'IL Y MET =================
     d = { derriere, dessus, garde } : dessinés derrière les cheveux et par-dessus la tête. Un casque forgé prend la place de « dessus », sauf ce que « garde » dessine toujours */
  const NUS = new WeakMap(), nue = (g) => { let a = NUS.get(g.allure); if (!a) { a = Object.assign({}, g.allure); delete a.tete; NUS.set(g.allure, a); } return { id: g.id, allure: a, casque: g.casque }; };
  const gens = (p) => ({ eye: p.oeil, mouth: p.bouche, wind: max(0, p.v) * 1.2, sway: p.v, scarf: { ph: p.ph * TAU }, lean: p.lean });
  const heros = (nom, d) => teteDe(nom, {
    casque: [0, 0, 0], oeil: [2.6, -7],
    nuque(P, p, g, o) { if (d.derriere) { d.derriere(P, p, g, o); P.use(null); } HUMAIN.nuque(P, UN, gens(p), nue(g)); P.use(null); },
    f(P, p, g, o) { HUMAIN.head(P, UN, gens(p), nue(g)); P.use(null); if (d.garde) { d.garde(P, p, g, o); P.use(null); } if (d.dessus && !(g.casque >= 0)) d.dessus(P, p, g, o); },
  });
  RC.heros = heros; // sert aussi aux Jumeaux, dans recrues-mythes2.js
  /* une cape : des épaules aux mollets, L de long, elle s'ouvre et traîne. Rend les points du bas */
  function cape(P, p, m, L, w = 12, o = {}) {
    const f = p.ph * TAU, v = p.v, n = 5, A = [], B = []; for (let i = 0; i <= n; i++) { const t = i / n, h = max(0, v) * t * 9; A.push([-2 - Math.pow(t, .7) * w - v * t * 14 + sin(f - t * 3) * 1.8 * t, t * L - h]); B.unshift([5 - t * 4 - v * t * 9 + sin(f - t * 3 + .6) * t, t * (L + 1) - h]); }
    const e = A[n], q = B[0], bas = [.2, .4, .6, .8].map((t, i) => [lerp(e[0], q[0], t), lerp(e[1], q[1], t) + (o.dents ? (i & 1 ? -3 : 2.4) : .8 + sin(f + i * 1.6) * .8)]); P.begin().poly(A.concat(bas, B), { bevel: 3, curve: .3 }).commit(m, { bias: o.bias || -.02 });
    for (const [u, k] of [[.16, .1], [.34, -.16], [.54, .1], [.74, -.16]]) P.path(A.slice(1).map((a, i) => [lerp(a[0], B[n - 1 - i][0], u), lerp(a[1], B[n - 1 - i][1], u)]), null, k); const b = [e, ...bas, q]; if (o.lis) P.path(b.map((x) => [x[0] + .3, x[1] - 1.4]), o.lis, .7, { on: true }); return { A, B, b };
  }

  // ------------------------------------------------------------------ Héraclès : le lion de Némée, porté comme un manteau
  const FAUVE = (P, p, o = {}) => { // la gueule du lion, posée sur le front ; o.dort : l'œil clos
    P.begin(1).ball(-1, -14.6, 7.6, 5.4).ball(3.4, -14.4, 5.4, 4.4).commit('D', { shadow: [0, 2, .24] }); co(P, [[2.6, -17.6], [8, -17.2], [12.4, -14.8], [12.6, -12.4], [9, -11], [3.4, -11.4]], 'D', 2.6, { cv: .5, edge: 1, bias: .06, shadow: [0, 2, .22] });
    bo(P, 12, -15.2, 1.7, 1.3, 'nose'); P.dot(11.6, -16, 'nose', .95); P.path([[4, -11.6], [9, -11.2], [12.4, -12.6]], 'maw', .3);
    for (const [x, l] of [[11, 3.4], [8.4, 2.2], [5.6, 2.6]]) me(P, x, -11.6, .2, l, 2.2, .2, 'fang', { edge: 1 });
    poser(P, ['kk.', '.kk'], 4.6, -17); P.dot(5.2, -14.8, 'gold', .9); P.dot(6.2, -14.8, 'ink', .1); P.path([[1, -18.4], [4, -18.6]], 'D', .95);
  };
  heros('heracles', {
    derriere(P, p) { const w = p.v * 3; touffe(P, 'hRoux', [[-3, -17, -9 - w, -5, 7, -1], [-5, -14, -10 - w, 2, 7, 1], [-5, -10, -9 - w, 8, 7, 1], [-4, -6, -6 - w, 10, 7, 1], [-1, -18, -4 - w, -7, 6, -1]], { k: 1.4, bias: -.1 }); },
    dessus(P, p) {
      const w = p.v * 1.6; FAUVE(P, p); touffe(P, 'hRoux', [[2.4, -18, -4 - w, -5.4, 5, -1], [-.6, -19, -6 - w, -3, 5.6, -1], [-2.6, -17.4, -7 - w, .6, 6, -1], [-4, -14, -5.4 - w, 5, 6, 1], [-4.4, -10.6, -3.6 - w, 8, 5.4, .8]], { k: 1, shadow: [1, 1, .2] });
      P.path([[-1, -20], [-5 - w, -21.6]], 'hRoux', .86); P.path([[-4, -16], [-8 - w, -15]], 'hRoux', .84); for (const [x, y, r] of [[-1.6, -18.8, 2.7]]) { bo(P, x, y, r, r, 'D', { bias: .04 }); bo(P, x + .5, y + .5, r * .5, r * .5, 'hRoux', { edge: 0, bias: -.2 }); }
    },
  });
  ailesDe('nemee', (P, p) => { // la peau : des pans qui finissent en pattes, et la queue qui bat encore
    const f = p.ph * TAU, C = chain(-9 - p.v * 6, 24, PI * .8 + p.v * .4, 20, 6, -1.6, .4, f, 3); corde(P, C, (t) => 1.7 - t * .5, 'D', { bias: -.06 }); bo(P, C[6][0], C[6][1], 3.4, 2.8, 'hRoux', { rot: C[6][2] });
    const { A } = cape(P, p, 'D', 33, 13, { dents: 1 }); for (const [x, y, r] of [[A[5][0] + 1, A[5][1] + 1.4, .3], [A[5][0] + 13, A[5][1] + 2.6, 0]]) { P.begin(.8).ball(x, y, 3.6, 2.6, r).commit('D', { bias: .06 }); for (const d of [-2, 0, 2]) P.dot(x + d, y + 1.8, 'fang', .9); }
    touffe(P, 'hRoux', [[-4, 0, -8 - p.v * 4, 7, 7, 1], [-1, 1, -4 - p.v * 3, 9, 7, 1], [-6, -2, -7 - p.v * 4, 3, 6, 1]], { k: 1.2, bias: .02 });
  });
  accessoire('pattes-nouees', 'cou', (P) => { for (const [x, y, X, Y, b] of [[-6, -2, 3.4, 5.4, -.04], [7, -1, -1, 6.4, .06]]) { P.begin(.8).limb(x, y, 2.2, X, Y, 2).ball(X, Y, 2.5, 2.1).commit('D', { bias: b, shadow: [0, 1, .2] }); for (const d of [-1.4, 0, 1.4]) P.dot(X + d, Y + 1.6, 'fang', .95); } });

  // ------------------------------------------------------------------ Arthur : l'épée est venue, l'enclume aussi
  const couronne = (P, x, y, r, m = 'gold', gem = 'j2', h = 6) => { pl(P, [[x - r, y], [x - r - .8, y - h], [x - r * .5, y - 3], [x, y - h - 1.6], [x + r * .5, y - 3], [x + r + .8, y - h - .4], [x + r, y - .4]], m, 1.4, { shadow: [0, 1, .24] }); P.path([[x - r, y - 1], [x + r, y - 1.4]], m, .2); for (const [a, b] of [[-r - .8, -h - .6], [0, -h - 2.2], [r + .8, -h - 1]]) P.dot(x + a - .4, y + b, m, .98); bo(P, x + r * .3, y - 2.2, 1.3, 1.3, gem, { edge: 1 }); };
  heros('arthur', { dessus(P) { couronne(P, .8, -13, 6.4); } });
  ailesDe('cape-royale', (P, p) => { const { b } = cape(P, p, 'C', 34, 12); P.path(b.map((x) => [x[0] + .3, x[1] - .8]), 'hBlanc', .8, { on: true }); P.path(b.map((x) => [x[0] + .3, x[1] - 1.8]), 'hBlanc', .95, { on: true }); b.forEach((x, i) => { if (i % 2) P.dot(x[0], x[1] - 1.4, 'ink', .1); }); const c = [-7 - p.v * 5, 16]; P.path([[c[0] - 3, c[1] + 5], [c[0] - 3.4, c[1]], [c[0] - 1, c[1] - 3], [c[0] + 2, c[1] - 2], [c[0] + 1, c[1] + 1], [c[0] + 3, c[1] + 4], [c[0] + 1, c[1] + 6]], 'gold', .85); P.path([[c[0] - 1, c[1] - 3], [c[0] - 2, c[1] - 6], [c[0] + 1, c[1] - 4]], 'gold', .85); });
  accessoire('enclume-au-bout', 'dos', (P, p) => { // portée sur l'épaule comme un baluchon
    dans(P, xf(-3, 5, -.86 - p.v * .12 + .02 * sin(p.ph * TAU)), () => {
      pl(P, [[-1.7, 12], [-1.9, -16], [1.9, -16], [1.7, 12]], 'm2', 1.6); P.line(0, 11, 0, -15, 'm2', .98); pl(P, [[-5.4, 11], [5.4, 11], [5.4, 13.4], [-5.4, 13.4]], 'gold', 1); li(P, 0, 14, 1.2, 0, 19, 1.2, 'hFonce'); bo(P, 0, 20.4, 1.9, 1.8, 'gold'); P.dot(0, 20, 'j2', .8);
      dans(P, xf(0, -18, .16), () => { P.begin(.6).poly([[-9.6, -7], [6, -7], [6.4, -3], [2.6, -1.4], [2, 2], [5, 4.6], [-6, 4.6], [-3.4, 2], [-3.6, -1.4], [-9, -4]], { bevel: 1.8, curve: .3 }).commit('iron', { bias: .04 }); P.begin().lock(5.6, -5, 8, -.6, 4.2, -.6).commit('iron', { bias: .06 }); P.path([[-9, -6.6], [6, -6.6]], 'iron', .92); P.path([[-4.6, 3], [3.4, 3]], 'iron', .2); P.path([[-1.6, -7], [0, -4.6], [1.4, -7]], 'ink', .1); });
    });
  });

  // ------------------------------------------------------------------ Persée : casque ailé, bouclier-miroir, et un sac qu'il vaut mieux ne pas ouvrir
  const ailette = (P, x, y, s, m = 'hBlanc', a = 0, k = 1) => dans(P, xf(x, y, a, k), () => { [[s * -7, -8, 4, .02], [s * -9, -4.4, 3.6, -.04], [s * -8, -.8, 3, -.1]].forEach(([X, Y, w, b]) => P.begin().lock(0, 0, X, Y, w, s * -1.2).commit(m, { bias: b })); bo(P, 0, 0, 1.4, 1.4, 'gold', { edge: 1 }); });
  heros('persee', {
    derriere(P, p) { ailette(P, -3, -14, 1, 'hBlanc', -.1 + .16 * sin(p.ph * TAU * 2), .86); },
    dessus(P, p) {
      const b = .16 * sin(p.ph * TAU * 2 + .5); co(P, [[-6.6, -9.6], [-6.2, -14.6], [-1.6, -18.4], [4, -17.6], [7.6, -12.8], [7.6, -11.4]], 'gold', 3.4, { cv: .7, shadow: [0, 1, .22], bias: -.04 }); co(P, [[-9.4, -8.6], [-3, -10.6], [4, -12], [10.8, -12.4], [11, -11], [5, -9.8], [-2, -8.6], [-8.4, -7]], 'gold', 1.4, { bias: .1, shadow: [0, 1, .3] });
      P.path([[-4.6, -14], [-1, -16.6], [3, -16.4]], 'gold', .98); ailette(P, -1, -13.4, 1, 'hBlanc', .1 + b, 1.12);
    },
  });
  accessoire('bouclier-miroir', 'main', (P, p) => { const E = P.echelle(); bo(P, 0, 0, 9.6, 10.2, 'gold', { shadow: [-1, 1, .24] }); const u = p.ph * 44; bo(P, 0, 0, 7.6, 8.2, 'm2', { edge: 1, bias: .06, tex: (x, y) => { const d = ((x / E + y * .8 / E + u) % 44 + 44) % 44; return d < 3 ? .5 : d > 5 && d < 6.6 ? .32 : 0; }, at: [0, 0] }); P.path([[-3, -1], [-1.4, 0]], 'm2', .1); P.path([[2, -.4], [3.4, -1]], 'm2', .1); P.path([[-1.6, 3.4], [1, 2.8], [2.6, 3.4]], 'm2', .12); for (const a of [.3, 1.35, 2.4, 3.45, 4.5, 5.55]) P.dot(cos(a) * 8.8 - .5, sin(a) * 9.4 - .5, 'gold', .1); });
  accessoire('sac-de-gorgone', 'dos', (P, p) => { // ça siffle
    const f = p.ph * TAU, s = p.v * 3; for (const [x, y, a, i] of [[-8, 5, -2.2, 0], [-5.6, 4, -1.5, 1], [-10, 7, -2.9, 2]]) { const C = chain(x - s, y, a, 9, 5, i & 1 ? 1 : -.8, .9, f * 2 + i * 2, 4); corde(P, C, (t) => 1.3 - t * .3, 'hMousse', { bias: i * .05 - .04 }); const e = C[5]; bo(P, e[0], e[1], 1.9, 1.5, 'hMousse', { bias: .08 }); P.dot(e[0] - .2, e[1] - .8, 'eyeR', .9); if ((p.ph * 6 + i) % 2 < .7) P.dot(e[0] + cos(e[2]) * 2.6, e[1] + sin(e[2]) * 2.6, 'scarf', .7); }
    co(P, [[-9.4 - s, 4], [-4.4 - s, 4], [-2 - s, 11], [-4 - s, 18], [-11 - s, 18.4], [-14 - s, 12]], 'hBure', 3, { cv: .6 }); li(P, -9.6 - s, 5.2, 1.1, -4 - s, 5.2, 1.1, 'hToile', { edge: 1 }); P.path([[-11 - s, 9], [-10 - s, 15]], 'hBure', .2); P.path([[-6 - s, 8], [-5.6 - s, 14]], 'hBure', .24); P.line(-5, 5, 5, -4, 'hFonce', .4);
  });

  // ------------------------------------------------------------------ Horus : le faucon, le soleil, et un œil qui a déjà servi
  teteDe('horus', {
    casque: [-.4, -9.4, 6.6, -.02], oeil: [3, -9],
    nuque(P, p) { const w = p.v * 2; co(P, [[-1, -15], [-7, -13], [-9 - w, -5], [-9.4 - w, 4], [-3, 4.6], [-1, -2]], 'D', 2.4, { bias: -.08 }); for (const y of [-10, -7, -4, -1, 2]) P.path([[-8.6 - w, y], [-2, y + 1]], 'B', .4, { on: true }); },
    f(P, p, g) {
      P.begin(1.2).ball(-.4, -9.4, 7, 6.4).ball(.6, -4.4, 5, 4.2).commit('B'); co(P, [[.6, -7], [4.4, -5.4], [6.8, -4.4], [6, .4], [1.4, 2], [-3, .6], [-2.4, -3.4]], 'hBlanc', 2, { edge: 0, bias: -.06 }); co(P, [[-1.4, -10.4], [2.4, -12.4], [6.6, -11], [6.6, -6.4], [2.6, -4.8], [-.8, -6.4]], 'hBlanc', 1.6, { edge: 0, bias: .04 });
      P.begin(.6).poly(spline([[5.6, -11], [9.6, -10.6], [12.6, -7.4], [12.6, -2.4], [10.6, -4.6], [7.8, -4.8], [5.6, -5.6]], true, 4), { bevel: 2, curve: .3 }).commit('gold', { shadow: [0, 1, .2] }); P.path([[6.4, -7], [9, -6.6], [11, -5]], 'gold', .12); P.dot(8.8, -9.4, 'ink', .2); P.path([[8, -10.4], [10.6, -8.8]], 'gold', .98); // le bec
      if (p.bouche === 'yell' || p.bouche === 'talk' || p.bouche === 'grin') co(P, [[6, -4.8], [9.6, -3.6], [9, -1.8], [6.2, -2.8]], 'gold', 1, { bias: -.14 });
      const q = p.oeil === 'blink' || p.oeil === 'closed' || p.oeil === 'happy', y = -8.6; P.path([[-3.4, -8.6], [-.4, -10.6], [2.4, -11.4], [5.4, -10.6]], 'ink', .1); P.path([[-1.4, -7.4], [-3.6, -7]], 'ink', .1); P.path([[2.4, -6], [2.2, -3.6]], 'ink', .1); P.path([[.8, -6], [-1.4, -4], [-3, -4.4], [-2.6, -5.6]], 'ink', .1); // l'œil d'Horus, peint autour du vrai
      if (q) P.path([[0, y], [2, y + 1], [4.4, y]], 'ink', .1); else { bo(P, 2.2, y, 2.4, 2.2, 'citePaille', { edge: 1, bias: .16 }); bo(P, 2.7, y, 1.2, 1.3, 'ink', { edge: 0, bias: -.3 }); P.dot(2, y - 1, 'eyewhite', .95); } if (p.oeil === 'angry') P.path([[-1, -12], [2, -10.6], [5, -9.8]], 'ink', .1);
      if (g.casque >= 0) return; // la coiffe rayée, le serpent et le soleil
      co(P, [[7, -11.8], [6.4, -14.8], [2, -17], [-4, -16.2], [-8, -11], [-9, -4], [-8.4, 3.4], [-4, 4], [-3.6, -4], [-2, -10.4], [3, -13]], 'D', 2.2, { shadow: [1, 1, .22] }); for (const [a, b, c, d] of [[-1, -16.6, .6, -13.4], [-5.4, -14.6, -2, -11], [-7.6, -11, -3.4, -8.4], [-8.6, -7, -4, -5.2], [-8.8, -3, -4, -1.8], [-8.6, 1, -4.4, 1.6]]) { P.line(a, b, c, d, 'B', .56); P.line(a, b + 1, c, d + 1, 'B', .34); } P.path([[-1.8, -10.6], [3, -13], [7, -12.2]], 'gold', .98);
      const s = sin(p.ph * TAU); bo(P, -.4, -23.4, 6.2, 6.2, 'G', { glow: .52 + .05 * s }); bo(P, .8, -24.6, 3.8, 3.6, 'G', { edge: 0, glow: .76 }); P.path(arc(-.4, -23.4, 5, 5, PI * .55, PI * 1.05, 5), 'G', .34); corde(P, [[6.2, -13], [8.8, -15], [7.4, -17.8], [9.8, -20]], (t) => 1.3 - t * .2, 'gold', { bias: .04 }); P.dot(9.8, -20.6, 'eyeR', .8);
    },
  });
  ailesDe('horus', (P, p) => { const f = sin(p.ph * TAU), v = p.v; [[-13, 31, 8, 'B', -.12], [-18, 27, 8.4, 'D', -.08], [-21, 21, 8.6, 'B', -.04], [-22, 14, 8.4, 'D', 0], [-20, 7, 8, 'B', .02]].forEach(([x, y, w, m, b], i) => P.begin().lock(-1, i * -.6, x - v * 5, y - abs(v) * 7 + f * (i - 1) * .7, w, 2).commit(m, { bias: b })); P.begin(1).ball(-7, 2.4, 7, 5, .5).commit('D', { bias: .02 }); for (const [x, y] of [[-10, 0], [-7, 2], [-4, 4], [-11, 4], [-8, 6]]) me(P, x, y, -4, 3.4, 3.6, .6, 'B', { edge: 1, bias: .06 }); });
  accessoire('collier-large', 'cou', (P) => { const c = [['D', 7.4, 4.8], ['gold', 5.8, 3.6], ['j3', 4.4, 2.4]]; for (const [m, rx, ry] of c) { P.begin(); const l = arc(.6, -.6, rx, ry + 2, -.1, PI + .1, 8); for (let i = 0; i < 8; i++) P.limb(l[i][0], l[i][1], 1.5, l[i + 1][0], l[i + 1][1], 1.5); P.commit(m, { edge: 1, shadow: [0, 1, .16] }); } for (const q of arc(.6, .6, 7.4, 6.4, .2, PI - .2, 6)) P.dot(q[0] - .5, q[1], 'gold', .98); });

  // ------------------------------------------------------------------ Atalante : la plus rapide, les pommes, et la peau du sanglier de Calydon
  heros('atalante', { garde(P, p) { P.begin().poly(spline([[-7, -11], [-2, -11.6], [3, -12.8], [7.4, -12], [7.4, -10.6], [3, -11.2], [-2, -9.8], [-7, -9.2]], true, 3), { bevel: 1 }).commit('gold', { edge: 1, shadow: [0, 1, .2] }); for (const [x, y, a] of [[-5.4, -12.4, -.6], [-2.6, -13, -.3], [.4, -13.8, -.1], [3.4, -14.2, .2], [6.2, -13.6, .5]]) P.begin().lock(x, y + 1.6, sin(a) * 4, -4, 2.4, .3).commit('hMousse', { edge: 1, bias: .04 }); } });
  accessoire('carquois-aux-pommes', 'dos', (P, p) => {
    const f = p.ph * TAU, w = p.v * 2; dans(P, xf(-3, 1, .42 + p.v * .1), () => { for (const [x, m, h] of [[-2, 'scarf', -13], [.4, 'hBlanc', -15], [2.4, 'cloth', -12]]) { P.line(x, -6, x, h, 'wood', .7); P.begin().poly([[x - 1.6, h - 1], [x, h - 4], [x + 1.6, h - 1], [x + 1.2, h + 3.4], [x - 1.2, h + 3.4]], { bevel: .8 }).commit(m, { edge: 1 }); } pl(P, [[-3.8, -7], [3.8, -7], [3, 12], [-2.6, 12]], 'leather', 2, { cv: .4 }); li(P, -3.8, -6.6, 1.2, 3.8, -6.6, 1.2, 'gold', { edge: 1 }); P.path([[-2.8, 6], [2.8, 6]], 'gold', .8); P.path([[-1.6, -3], [1.4, 0], [-1.4, 3]], 'gold', .7); });
    dans(P, xf(-9 - w, 11, p.v * .3 + .06 * sin(f)), () => { P.line(2, -6, 0, 0, 'hToile', .7); for (const [x, y] of [[-2.6, 5], [2.4, 5.4], [0, 1.6]]) { bo(P, x, y, 2.9, 2.8, 'gold', { bias: .04 }); P.dot(x - 1.2, y - 1.6, 'gold', .99); P.dot(x, y - 3, 'hVert', .6); } P.path([[-5.4, 4], [-2, 8.4], [2.6, 8.4], [5.2, 4.4]], 'hToile', .7); P.path([[-3, 1.4], [0, 5], [3.4, 1.4]], 'hToile', .6); });
  });
  accessoire('sanglier-epaule', 'cou', (P, p) => { co(P, [[-9, 5], [-9.4, -1.6], [-4, -3.4], [1, -1.4], [5.4, .6], [5.8, 3], [1.4, 3.6], [-3, 5]], 'hBure', 2.6, { cv: .5, shadow: [0, 1, .22] }); touffe(P, 'hFonce', [[-3, -3, -3.4, -3.4, 2.6, -.6], [-5.6, -2.6, -3.6, -2.8, 2.6, -.6], [-8, -.6, -3.8, -1.6, 2.6, -.6]], { bias: -.04 }); me(P, 3.6, 2.6, 2.6, -4, 2, -1.4, 'fang'); P.dot(1.4, .4, 'ink', .1); P.dot(5, 1.6, 'nose', .5); });

  // ------------------------------------------------------------------ Sigurd : la peau du dragon, et l'oiseau qui sait des choses
  heros('sigurd', { garde(P) { P.begin().poly(spline([[-6.8, -10.4], [-2, -11], [3, -12.4], [7.4, -11.8], [7.4, -10], [3, -10.6], [-2, -9.2], [-6.8, -8.6]], true, 3), { bevel: 1 }).commit('leather', { edge: 1, shadow: [0, 1, .2] }); P.dot(3.6, -11.6, 'gold', .95); P.dot(4.6, -11.6, 'gold', .7); } });
  ailesDe('fafnir', (P, p) => { // écailles, crête et une griffe de chaque côté
    const { A, B, b } = cape(P, p, 'D', 33, 13, { dents: 1 }); for (let i = 1; i < 6; i++) for (let j = 0; j < 4; j++) { const u = (j + (i & 1 ? .3 : .75)) / 4.4, x = lerp(A[i][0], B[5 - i][0], u), y = lerp(A[i][1], B[5 - i][1], u) - 2; P.path([[x - 1.8, y - 1], [x, y + 1], [x + 1.8, y - 1]], 'D', .16, { on: true }); P.dot(x, y - 1, 'D', .92, { on: true }); }
    for (let i = 0; i < 5; i++) { const a = A[i], c = A[i + 1], x = (a[0] + c[0]) / 2, y = (a[1] + c[1]) / 2; P.begin().poly([[a[0], a[1]], [x - 5, y - 2.4], [c[0], c[1]]], { bevel: 1.2 }).commit('hOcre', { bias: .04 }); } for (const x of b.slice(1, 5)) P.dot(x[0], x[1], 'fang', .8, { on: true });
  });
  accessoire('oiseau-conseiller', 'cou', (P, p) => { // il se penche à l'oreille
    co(P, [[-8.6, 3], [-8, -3], [-3, -4], [1.6, -.6], [5.6, .4], [5.2, 3], [0, 4.4], [-4, 5]], 'D', 2.6, { cv: .4, shadow: [0, 1, .2] }); for (const [x, y] of [[-6, 0], [-3, 1], [0, 2], [-4.6, 3]]) P.path([[x - 1.6, y - 1], [x, y + .6], [x + 1.6, y - 1]], 'D', .18); bo(P, 3.4, 2.4, 1.7, 1.7, 'gold', { edge: 1 });
    const t = p.ph % 1, k = t > .3 && t < .46 ? 1 : 0, w = p.v; dans(P, xf(-9.6, -5.4, -.1 + k * .22 - w * .2), () => { P.line(-.6, 0, -.6, 3, 'gold', .3); P.line(1, 0, 1, 3, 'gold', .4); P.begin().lock(-2.4, -2, -6, 1 - sin(t * TAU) * .8, 2.8, .4).commit('hAzur', { bias: -.1 }); P.begin(1).ball(0, -2.4, 3.8, 3.2).ball(2.4, -5.2, 2.6, 2.4).commit('hAzur'); co(P, [[1.4, -4.4], [4.6, -4.6], [4, -1.4], [1, .4], [-1, -1]], 'citePaille', 1.2, { edge: 0, bias: .06 }); P.begin().lock(-1, -3, -4.4, 1.6, 3, .8).commit('hAzur', { edge: 1, bias: -.08 }); P.begin().poly([[4.6, -6], [7.4, -4.8], [4.6, -4.2]], { bevel: .8 }).commit('gold', { edge: 1 }); P.dot(3, -6, 'ink', .1); P.dot(2.4, -6.8, 'eyewhite', .9); });
  });

  // ------------------------------------------------------------------ Brunehilde : les ailes du cygne et le cercle de feu
  const grandeAile = (P, p, m, k = 1, o = {}) => { const f = sin(p.ph * TAU), v = p.v, w = o.leve || 0; [[-10, 33, 8.4, -.12], [-16, 30, 8.6, -.08], [-21, 25, 8.6, -.05], [-25, 18, 8.4, -.02], [-27, 10, 8, .02], [-27, 2, 7.4, .05]].forEach(([x, y, l, b], i) => P.begin().lock(-6, -5 + i * .4, (x - v * 5) * k, (y * (1 - w) - 9 * w - abs(v) * 8 + f * (i - 2) * .6) * k, l, 2.4).commit(o.alt && i & 1 ? o.alt : m, { bias: b })); [[-9, 14, 6], [-13, 11, 6], [-16, 6, 6], [-17, 0, 5.6]].forEach(([x, y, l], i) => P.begin().lock(-6, -5, (x - v * 3) * k, (y - abs(v) * 4) * k, l, 1.6).commit(m, { edge: 1, bias: .02 + i * .02 })); P.begin(1).limb(-1, 1, 2.6, -9, -7, 3.6).limb(-9, -7, 3.6, -16, -8, 2.4).commit(m, { bias: .08 }); };
  ailesDe('cygne', (P, p) => grandeAile(P, p, 'hBlanc', 1));
  heros('brunehilde', {
    derriere(P, p) { ailette(P, -2.4, -14, 1, 'hBlanc', .5, .9); },
    dessus(P, p) {
      co(P, [[-6.8, -7.4], [-6.8, -13], [-2.6, -17.2], [3, -17.4], [7.2, -13.6], [7.6, -10.4], [4.4, -11.4], [.6, -10.4], [-2, -8.4]], 'm2', 3.4, { cv: .7, shadow: [0, 1, .24] }); P.path([[-6.6, -8.6], [-2, -9.6], [.8, -11.4], [4.4, -12.4], [7.6, -11.6]], 'gold', .9); P.path([[-6.6, -9.6], [-2, -10.6], [.8, -12.4], [4.4, -13.4], [7.4, -12.6]], 'gold', .5); pl(P, [[5.4, -13], [7.8, -13], [8, -8.4], [6.8, -7.4]], 'gold', 1, { edge: 1 }); P.path([[-.4, -17], [3.4, -16]], 'm2', .98);
      dans(P, xf(-2.4, -12.4, .34), () => { [[-6.4, -12, 5, .04], [-9, -8, 4.8, -.02], [-9.4, -3.6, 4.2, -.08]].forEach(([X, Y, w, b]) => P.begin().lock(0, 0, X, Y, w, -1.6).commit('hBlanc', { bias: b })); bo(P, 0, 0, 2, 2, 'gold'); P.dot(-.4, -.4, 'j2', .8); });
    },
  });
  accessoire('cercle-de-feu', 'sol', (P, p) => { // il la suit partout, il l'attend, il ne brûle qu'à moitié
    const n = 9; for (let i = 0; i < n; i++) { const u = i / (n - 1), a = PI + u * PI, x = 20 + cos(a) * 27, y = sin(a) * 3.4 + .4, h = 7 + 4 * hash2(i, 7) + 2.4 * sin(p.ph * TAU * 2 + i * 2.1); P.begin().lock(x, y, sin(p.ph * TAU + i) * 1.6 - p.v * 6, -h, 5.4, 1).commit('G', { glow: .34, flag: NOLINE }); P.begin().lock(x + .3, y, sin(p.ph * TAU + i) - p.v * 4, -h * .62, 3.4, .6).commit('G', { glow: .72, edge: 0, flag: NOLINE }); }
  });

  // ------------------------------------------------------------------ Völund : on lui a coupé les jarrets, il s'est forgé des ailes
  heros('volund', { garde(P) { P.path([[-1.4, -3.6], [.6, -2.6]], 'ink', .2); P.dot(4.4, -8.4, 'ink', .3); } });
  ailesDe('volund', (P, p) => {
    const f = sin(p.ph * TAU), v = p.v; const J = [[-2, 0], [-15 - v * 3, -13 + f], [-29 - v * 5, -11 + f * 1.6]];
    [[-31, 6], [-29, 13], [-25, 19], [-20, 24], [-14, 26], [-8, 24]].forEach(([x, y], i) => { const b = i < 3 ? J[2] : J[1], q = i < 3 ? .1 + i * .3 : .1 + (i - 3) * .24, r = i < 3 ? [lerp(J[2][0], J[1][0], q), lerp(J[2][1], J[1][1], q)] : [lerp(J[1][0], J[0][0], q), lerp(J[1][1], J[0][1], q)]; const X = x - v * 6 - r[0], Y = y - abs(v) * 7 + f * 1.4 - r[1], l = Math.hypot(X, Y), c = X / l, s = Y / l, w = 2.7; P.begin().poly([[r[0] - s * 1.6, r[1] + c * 1.6], [r[0] + X * .7 - s * w, r[1] + Y * .7 + c * w], [r[0] + X, r[1] + Y], [r[0] + X * .74 + s * w, r[1] + Y * .74 - c * w], [r[0] + s * 1.6, r[1] - c * 1.6]], { bevel: 1.8 }).commit(i & 1 ? 'D' : 'iron', { bias: .04 }); P.line(r[0] + c * 3, r[1] + s * 3, r[0] + X * .9, r[1] + Y * .9, i & 1 ? 'D' : 'iron', .96); });
    P.begin(.5).limb(J[0][0], J[0][1], 2.2, J[1][0], J[1][1], 2).limb(J[1][0], J[1][1], 2, J[2][0], J[2][1], 1.4).commit('wood', { bias: .06 }); for (const [i, r] of [[1, 4.2], [0, 3.4]]) { const [x, y] = J[i], a0 = p.ph * TAU * (i ? 1 : -1) + p.m; P.begin(); for (let k = 0; k < 8; k++) { const a = a0 + k * PI / 4; P.limb(x, y, 1, x + cos(a) * (r + 1), y + sin(a) * (r + 1), .9); } P.ball(x, y, r, r).commit('D', { bias: i ? .04 : -.04 }); bo(P, x, y, 1.5, 1.5, 'hFonce', { edge: 1 }); }
  });
  accessoire('bequille-de-fer', 'sol', (P, p) => { P.begin(.6).limb(4, -.6, 1.3, 8, -19, 1.3).commit('iron', { bias: .04 }); li(P, 4.4, -19.6, 1.9, 11.6, -18.8, 1.9, 'hFonce'); P.dot(4, -4, 'gold', .8); bo(P, 4, -1, 2, 1.2, 'hFonce'); });

  // ------------------------------------------------------------------ Cúchulainn : trois couleurs de cheveux, un collier de chien
  const FOU = [[-3, -5, -9, 9, 6], [-4.6, -8, -13, 4, 6.4], [-5, -11, -15, -2, 6.8], [-3.4, -13.4, -14, -7.6, 6.8], [-.4, -14.6, -10.6, -10.4, 6.6], [3, -14.4, -6, -10.4, 6], [5.6, -13, .6, -8.4, 4.8]]; // racine, élan, largeur : tout file vers l'arrière
  heros('cuchulainn', {
    derriere(P, p) { P.begin(1); for (const [x, y, X, Y, l] of [[-3, -4, -5, 13, 6], [-2, -3, -1.6, 12, 5]]) P.lock(x, y, X - p.v * 6, Y - max(0, p.v) * 5, l, 1); P.commit('hJais', { bias: -.1 }); for (const [X, Y] of [[-8, 9], [-3.6, 9]]) me(P, X - p.v * 6, Y - max(0, p.v) * 5 - 5, -.6 - p.v * 2, 6, 3.4, .4, 'hBlond', { edge: 0 }); },
    dessus(P, p) { // noirs à la racine, rouges au milieu, dorés au bout, et rien ne les couche
      const w = p.v * 2, f = p.ph * TAU, fou = p.oeil === 'angry' ? 1.24 : 1, M = FOU.map(([x, y, X, Y, l], i) => [x, y, (X - w) * fou, (Y + sin(f + i * 1.3) * .8) * fou, l]), tour = (k0, k1, g, m, o) => { P.begin(1.2); for (const [x, y, X, Y, l] of M) P.lock(x + X * k0, y + Y * k0, X * k1, Y * k1, l * g, -1.6 * k1); P.commit(m, o); };
      tour(0, 1, 1, 'hBlond', { bias: .04 }); P.begin(1.4); for (const [x, y, X, Y, l] of M) P.limb(x, y, l * .5, x + X * .56, y + Y * .56 + .2, l * .3); P.commit('scarf', { edge: 0, bias: .04 }); P.begin(1.4); for (const [x, y, X, Y, l] of M) P.limb(x, y, l * .46, x + X * .22, y + Y * .22, l * .3); P.ball(-1.6, -11.4, 5.8, 4.4).commit('hJais', { edge: 0, bias: .04 });
      for (const [x, y, X, Y] of M) { P.path([[x + X * .3, y + Y * .3 + .6], [x + X * .52, y + Y * .52 + .4]], 'scarf', .24, { on: true }); P.path([[x + X * .62, y + Y * .62 - .4], [x + X * .84, y + Y * .84]], 'hBlond', .92, { on: true }); }
      co(P, [[-1.4, -8], [1, -12.4], [6.6, -13], [7.4, -10.6], [3.6, -10.6], [.4, -8.6], [-1, -5.4]], 'hJais', 1.4, { edge: 1, bias: .1 }); P.begin().lock(5, -12.6, 2.8, 4.4, 2.6, -.8).commit('scarf', { edge: 1 }); for (const [x, m] of [[.4, 'hAzur'], [1.4, 'gold'], [2.4, 'scarf']]) P.dot(x, -4, m, .8); // les fossettes de couleur que dit la légende
    },
  });
  accessoire('collier-de-chien', 'cou', (P, p) => { P.begin(); const l = arc(.4, -2, 6, 5, .1, PI - .1, 6); for (let i = 0; i < 6; i++) P.limb(l[i][0], l[i][1], 1.7, l[i + 1][0], l[i + 1][1], 1.7); P.commit('leather', { shadow: [0, 1, .22], bias: .04 }); for (const i of [1, 2, 4, 5]) P.begin().poly([[l[i][0] - 1.2, l[i][1] + .6], [l[i][0], l[i][1] + 3.4], [l[i][0] + 1.2, l[i][1] + .6]], { bevel: .8 }).commit('m2', { edge: 1 }); bo(P, l[3][0] + .4, l[3][1] + 3.6 + .3 * sin(p.ph * TAU), 2.4, 2.4, 'gold'); P.dot(l[3][0], l[3][1] + 3.2, 'gold', .1); });
  ailesDe('manteau-agrafe', (P, p) => { const { b } = cape(P, p, 'D', 31, 12, { dents: 1 }); P.path(b.map((x) => [x[0] + .3, x[1] - 1.4]), 'gold', .7, { on: true }); });

  // ------------------------------------------------------------------ Gilgamesh : un roi, sa barbe, son lionceau, et ses douze tablettes
  heros('gilgamesh', {
    garde(P, p) { const s = .6 * sin(p.ph * TAU - 1), w = p.v; for (const [x, y] of [[-1.6, 1], [.4, 3], [2.6, 3.4], [4.6, 1.4], [-.6, 5.6], [1.8, 6.8], [3.8, 5], [.6, 9.4], [2.8, 9.8], [1.8, 12.4]]) { const X = x - w * y * .12 + s * y * .06; P.begin().ball(X, y, 1.8, 1.7).commit('B', { edge: 1, bias: .02 }); P.dot(X - .6, y - .8, 'B', .9); } for (const y of [4.6, 8.4]) P.path([[-1.4 - w * y * .12, y], [5 - w * y * .12, y]], 'gold', .85); },
    dessus(P) {
      P.begin().poly([[-6.4, -11], [-7.4, -22], [-3, -25.4], [4, -25.6], [7.4, -22.6], [7.2, -12.6]], { bevel: 3, curve: .7 }).commit('C', { shadow: [0, 1, .24] }); for (const [y, m, t] of [[-13, 'gold', .8], [-14, 'gold', .5], [-19, 'gold', .75]]) P.path([[-6.8, y + 1.6], [0, y + .8], [7.2, y]], m, t); for (const [x, y] of [[-3.4, -16], [.6, -16.6], [4.6, -17]]) { bo(P, x, y, 1.6, 1.6, 'gold', { edge: 1 }); P.dot(x - .4, y - .4, 'scarf', .5); }
      for (const [s, b] of [[-1, -.04], [1, .04]]) for (const y of [-20.6, -23.4]) P.begin().lock(s < 0 ? -5.6 : 5.6, y, s * 5.4, -2.6, 3, s * -2.6).commit('gold', { bias: b }); P.path([[-6.8, -21], [0, -22.4], [7, -22]], 'C', .9);
    },
  });
  accessoire('lionceau', 'main', (P, p) => { // il mordille
    const f = p.ph * TAU, m = 'hOcre'; dans(P, xf(1.6, -2, -.1 + .05 * sin(f)), () => { const C = chain(-2, 5, 2.4, 10, 5, -1.4, .5, f * 2, 3); corde(P, C, () => 1.1, m, { edge: 1 }); bo(P, C[5][0], C[5][1], 2, 1.8, 'hRoux'); P.begin(1).limb(-1, 5.4, 3.4, 1.4, 0, 4.4).commit(m, { bias: -.04 }); P.begin(1).ball(1.6, 3.4, 2.6, 3.6).commit('citePaille', { edge: 0 }); for (const [x, y] of [[-2.4, 9], [2.4, 9.4]]) P.begin(.6).limb(x + .4, y - 4, 1.9, x, y, 1.8).ball(x + 1, y + .6, 2, 1.4).commit(m, { bias: .04 });
      touffe(P, 'hRoux', [[-2, -4, -5, 1, 4, 1], [-1.6, -2, -3.6, 4, 4, .8], [-1.6, -7, -4.6, -2, 4, -.8]], { bias: -.06 }); for (const x of [-2.4, 4.8]) { bo(P, x, -9.4, 2.1, 2.1, m); bo(P, x + .2, -9, 1, 1, 'hRoux', { edge: 0, bias: -.2 }); } P.begin(1).ball(1.2, -5.2, 5, 4.6).commit(m, { bias: .06 }); P.begin(1).ball(4.6, -3.6, 3, 2.4).commit('citePaille', { edge: 0, bias: .1 }); P.begin().lock(1, -9, -1.4, -4, 2.6, -.8).commit('hRoux', { edge: 1 }); P.begin().lock(1.4, -9.2, 1.4, -3.4, 2.4, .6).commit('hRoux', { edge: 1 });
      bo(P, 6.6, -4.8, 1.4, 1, 'nose'); const c = p.ph > .7 && p.ph < .8 || p.dort; if (c) { P.path([[.4, -5.4], [2.4, -5.4]], 'ink', .1); P.path([[4.6, -6.2], [5.6, -6.2]], 'ink', .1); } else for (const [x, y] of [[1.2, -6.2], [1.2, -5.2], [4.6, -6.6], [4.6, -5.6]]) P.dot(x, y, 'ink', .1); P.path([[4.6, -2.2], [6.2, -2.6]], 'ink', .2); });
  });
  accessoire('douze-tablettes', 'dos', (P, p) => { const w = p.v * 2; dans(P, xf(-7 - w, 5, -.1 - p.v * .1), () => { [[-1.4, 9, 6.4], [.6, 3, 6.8], [-.6, -3, 6.2], [.8, -8.6, 5.2]].forEach(([x, y, r], i) => { P.begin().poly(spline([[x - r, y - 2.4], [x + r, y - 2.8], [x + r + .4, y + 2.4], [x - r + .2, y + 2.8]], true, 3), { bevel: 1.6, curve: .3 }).commit('D', { bias: (i & 1 ? .05 : -.03), shadow: [0, 1, .2] }); for (let k = 0; k < 5; k++) { P.dot(x - r + 2 + k * 2.2, y - 1 + (k + i) % 2, 'D', .14); P.dot(x - r + 1.4 + k * 2.2, y + 1 - (k + i) % 2, 'D', .2); } }); P.line(-5, -11, -3.4, 12, 'hToile', .5); P.line(3.4, -11, 4, 12, 'hToile', .5); }); });

  // ------------------------------------------------------------------ Roustam : le tigre sur le dos, le démon blanc sur la tête
  heros('roustam', {
    garde(P, p) { const w = p.v * 2; for (const [x, X, c] of [[1, -3.4, 1], [3.6, 4, -1]]) P.begin().lock(x, -1.4, X - w, 13, 4.6, c * 2).commit('B', { edge: 1, bias: .06 }); for (const [x, y] of [[-.6, 5], [5.4, 5]]) P.begin().ball(x - w * .4, y, 1.3).commit('gold', { edge: 1 }); }, // la barbe à deux pointes
    derriere(P, p) { const w = p.v * 2; touffe(P, 'hBlanc', [[-4, -12, -6 - w, 6, 6, 1], [-4, -8, -4 - w, 8, 5.4, 1]], { bias: -.12 }); me(P, 1.6, -18, 3, -9, 4, -3, 'nidCorne', { bias: -.12 }); },
    dessus(P, p) {
      P.begin(1.2).ball(-.6, -14.4, 8, 5.8).ball(4.4, -13.6, 5, 4).commit('hBlanc', { shadow: [0, 2, .26] }); touffe(P, 'hBlanc', [[-3, -18, -5, -2.6, 5, -1], [-5.4, -15, -5, 2, 5, 1], [-5.4, -12, -3.6, 5.6, 5, 1]], { edge: 1 }); me(P, -1.6, -18.4, -1.6, -10, 4.8, -3.6, 'nidCorne'); for (const y of [-20.6, -23]) P.path([[-4.4, y + .6], [-.4, y]], 'gold', .85);
      bo(P, 4.4, -14.6, 1.8, 1.6, 'ink', { edge: 0 }); P.dot(4.4, -14.8, 'eyeR', .8); P.dot(5.2, -14.8, 'eyeR', .5); P.path([[2, -17.4], [6.6, -16]], 'hBlanc', .2); bo(P, 9, -13.4, 1.3, 1.1, 'hBlanc', { edge: 1, bias: -.18 }); for (const [x, l] of [[8.6, 3], [6, 2.2], [3, 2.6]]) me(P, x, -11, 0, l, 2, .2, 'fang', { edge: 1 }); // la mâchoire fait visière
    },
  });
  ailesDe('tigre', (P, p) => { const { A, B } = cape(P, p, 'D', 34, 14, { dents: 1 }), L = (i, u) => [lerp(A[i][0], B[5 - i][0], u), lerp(A[i][1], B[5 - i][1], u)]; for (let i = 1; i < 6; i++) { const a = L(i, .06), b = L(i, .34), c = L(i, .66), d = L(i, .96); P.path([a, [b[0], b[1] - 2]], 'ink', .1, { on: true }); P.path([[a[0], a[1] - 1], [lerp(a[0], b[0], .6), b[1] - 2.4]], 'ink', .1, { on: true }); P.path([[c[0], c[1] - 3], d], 'ink', .1, { on: true }); P.path([[lerp(c[0], d[0], .4), c[1] - 2.6], [d[0], d[1] - 1]], 'ink', .1, { on: true }); } const C = chain(A[5][0] + 5, A[5][1] - 4, PI * .86 + p.v * .3, 17, 6, -1.4, .4, p.ph * TAU, 3); corde(P, C, (t) => 1.9 - t * .5, 'D'); for (const i of [2, 4, 6]) bo(P, C[i][0], C[i][1], 1.8, 1.6, 'ink', { edge: 0 }); });

  // ------------------------------------------------------------------ Karna : né en armure, fils du Soleil
  heros('karna', {
    garde(P, p) { bo(P, -2.6, -2.2 + .3 * sin(p.ph * TAU), 2.6, 2.6, 'gold', { shadow: [0, 1, .2] }); P.dot(-3, -3.2, 'gold', .99); P.dot(-2.4, -1.8, 'G', .5); P.dot(4.4, -10.4, 'scarf', .6); P.dot(4.4, -9.4, 'scarf', .5); },
    dessus(P, p) { co(P, [[-6.8, -9], [-6.2, -13.6], [-1, -16], [5, -15.4], [7.6, -11.4], [3, -12], [-2, -10]], 'gold', 2, { cv: .4, shadow: [0, 1, .24] }); for (const [x, h, w] of [[-4, 5, 2.4], [.4, 9.4, 3], [4.6, 6, 2.4]]) { P.begin().poly(spline([[x - w, -14], [x - w * .8, -14 - h * .6], [x, -15 - h], [x + w * .8, -14 - h * .6], [x + w, -14]], true, 3), { bevel: 1.6 }).commit('gold', { bias: .04, edge: 1 }); P.dot(x - .4, -14 - h * .5, 'j3', .8); } P.path([[-6, -11], [0, -13.4], [7, -12.4]], 'gold', .2); },
  });
  accessoire('armure-de-naissance', 'cou', (P, p) => { // elle a poussé avec lui
    P.begin().poly(spline([[-6.6, .4], [-2, -1.6], [4, -1.6], [7.4, 1], [7.4, 6], [5, 11.6], [1.4, 13.4], [-3.4, 12], [-6.4, 6]], true, 3), { bevel: 3, curve: .7 }).commit('gold', { bias: .02, shadow: [0, 1, .2] }); P.path([[-5.6, 3], [1.6, 6.2], [7, 3]], 'gold', .14); P.path([[-5, 7.6], [1.6, 10.4], [6.2, 7.6]], 'gold', .14); bo(P, 1.8, 4.6, 2.2, 2.2, 'G', { edge: 1, glow: .6 + .2 * sin(p.ph * TAU) }); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + .3; P.dot(1.4 + cos(a) * 3.6, 4.2 + sin(a) * 3.4, 'G', .9); }
  });
  ailesDe('soleil', (P, p) => { const f = p.ph * TAU, k = 1 + .02 * sin(f), y = -12; for (let i = 0; i < 16; i++) { const a = i * PI / 8 + p.ph * PI / 8, l = i & 1 ? 21 : 26 + 1.4 * sin(f + i); P.begin().lock(3 + cos(a) * 15, y + sin(a) * 15, cos(a) * (l - 15) * k, sin(a) * (l - 15) * k, i & 1 ? 4 : 5, 0).commit('G', { glow: i & 1 ? .24 : .44 }); } bo(P, 3, y, 17, 17, 'G', { glow: .58 }); bo(P, 3, y, 15.2, 15.2, 'G', { glow: .12, edge: 0 }); bo(P, 3, y, 13.4, 13.4, 'G', { glow: .28, edge: 0 }); });

  // ------------------------------------------------------------------ Mulan : quatre bannières, une fleur de magnolia, et un casque qui cachait tout
  const fleur = (P, x, y, r, m = 'hBlanc', c = 'gold') => { for (let i = 0; i < 6; i++) { const a = i * PI / 3 - .3; P.begin().lock(x, y, cos(a) * r, sin(a) * r, r * .8, .2).commit(m, { edge: 1, bias: i & 1 ? .02 : -.06 }); } bo(P, x, y, r * .26, r * .26, c, { edge: 1 }); };
  heros('mulan', { garde(P, p) { P.path([[-5.8, -11], [-2, -12.6], [3, -13.6], [7, -12.6]], 'D', .7); P.path([[-5.8, -10], [-2, -11.6], [3, -12.6], [7, -11.6]], 'D', .3); fleur(P, -4.4, -13.6, 4.4); P.begin().lock(-5.6, -9.6, -3 - p.v * 3, 9 + sin(p.ph * TAU), 2.4, 1).commit('D', { edge: 1 }); } });
  accessoire('quatre-bannieres', 'dos', (P, p) => { // comme au théâtre : l'ennemi doit la voir de loin
    const f = p.ph * TAU, v = p.v; [[-2.5, 0, -.1], [-2.12, 1, -.04], [-1.72, 2, .02], [-1.36, 3, .06]].forEach(([a, i, b]) => { const c = cos(a - v * .16), s = sin(a - v * .16), L = 31; P.line(0, 6, c * L, 6 + s * L, 'wood', .7); P.line(1, 6, c * L + 1, 6 + s * L, 'wood', .3); const X = c * L, Y = 6 + s * L, w = sin(f - i) * 1.2 - v * 5, B = [[X, Y], [X - 9 + w, Y - 1.4 + sin(f + i)], [X - 15 + w * 1.6, Y + 6 + sin(f + i)], [X - 9 + w - c * 6, Y + 8 - s * 3], [X - c * 15, Y - s * 15]]; P.begin().poly(B, { bevel: 1.8, curve: .3 }).commit(i & 1 ? 'D' : 'C', { bias: b }); P.path([B[0], B[1], B[2], B[3], B[4]].map((q) => [q[0] * .96 + X * .04 - c * .6, q[1] * .96 + Y * .04 - s * .6]), 'gold', .8, { on: true }); bo(P, X - 5.4 + w * .5 - c * 4, Y + 2.4 - s * 4, 1.8, 1.8, 'gold', { edge: 1 }); P.begin().poly([[X - 1.6, Y], [X + c * 5, Y + s * 5], [X + 1.6, Y]], { bevel: .8 }).commit('m2', { edge: 1 }); });
  });
  accessoire('casque-sous-le-bras', 'main', (P, p) => { dans(P, xf(.6, 1.6, -.16), () => { P.begin().lock(0, -9, -4 - p.v * 3, -7 + sin(p.ph * TAU), 4.4, 2).commit('scarf'); li(P, 0, -6, 1, 0, -11, .8, 'gold'); co(P, [[-6.4, 1], [-6, -4], [0, -8.4], [6, -4], [6.4, 1]], 'm2', 3, { cv: .7 }); pl(P, [[-7.2, 0], [7.2, 0], [7, 2.6], [-7, 2.6]], 'gold', 1.2); co(P, [[-7, 2], [-3, 2], [-2.4, 8], [-6.4, 8.4]], 'C', 1.4); P.path([[-5.6, 4], [-3.4, 4]], 'gold', .8); P.path([[-5.6, 6], [-3.4, 6]], 'gold', .8); P.path([[0, -7.6], [0, -1]], 'm2', .95); P.dot(0, -2, 'j2', .8); }); });

  // ------------------------------------------------------------------ Hong Gildong : lui, et deux autres lui, en paille
  const chapeauLarge = (P, y, m, r = 13) => { P.begin().ball(.6, y, r, 2.1, -.04).commit(m, { bias: .02, shadow: [0, 2, .28] }); P.path([[.6 - r * .8, y - .8], [0, y - 1.8], [r * .84, y - 1.6]], m, .8); P.begin().poly([[-3.8, y - .4], [-3, y - 9], [4.2, y - 9.2], [5, y - .8]], { bevel: 2, curve: .7 }).commit(m, { bias: .06 }); P.path([[-3.6, y - 1.6], [.6, y - 1], [4.8, y - 1.8]], 'scarf', .5); P.path([[-2.4, y - 8.4], [3.6, y - 8.6]], m, .9); };
  heros('gildong', { derriere(P, p) { const w = p.v * 5; for (const d of [0, 1]) P.begin().lock(-4.6, -11, -6 - w - d * 2, 12 - d * 4 + sin(p.ph * TAU + d), 2.4, 1.2).commit('scarf', { edge: 1, bias: -.1 * d }); }, dessus(P, p) { chapeauLarge(P, -13, 'hNoir', 15); P.path([[6, -11], [5.4, -4], [3.4, .6]], 'scarf', .6); for (const y of [-8, -5, -2]) P.dot(5.4, y, 'j3', .8); } });
  ailesDe('doubles-de-paille', (P, p) => {
    const f = p.ph * TAU, m = 'citePaille'; for (const [i, x, k] of [[1, -29, .8], [0, -16, .92]]) { const b = 1.4 * abs(sin(f + i * 1.6)), y = -b; dans(P, xf(x - p.v * 6, y, .06 * sin(f + i * 2) + p.lean * -.3, k), () => {
      for (const [a, c] of [[-2.4, -4], [2.4, 5]]) { li(P, a, 20, 2.4, c, 35, 1.8, m, { bias: -.08 }); P.path([[c - 2, 32], [c + 2, 32.4]], 'scarf', .4); } P.begin(.8).lock(-3, 6, -10, 8 + sin(f + i) * 3, 4.4, 1).lock(3, 6, 10, 3 - sin(f + i) * 3, 4.4, -1).commit(m, { bias: -.04 }); P.begin(1).limb(0, 4, 5, 0, 18, 4.4).commit(m); co(P, [[-5, 17], [5, 17], [8, 26], [3, 24], [0, 27], [-3, 24], [-8, 26]], m, 1.6, { bias: .04 }); for (const q of [-3, -1, 1, 3]) P.path([[q, 4], [q * .8, 10], [q * 1.2, 17]], m, .24); P.path([[-5, 12], [0, 13], [5, 12]], 'scarf', .5); P.path([[-4, 2], [0, 3.4], [4, 2]], 'scarf', .5);
      P.begin(1).ball(0, -4.4, 6, 5.6).commit(m, { bias: .04 }); P.path([[-3, -8], [-3.6, -1]], m, .26); P.path([[-.6, -9], [-1, 0]], m, .3); const c = p.dort || (p.ph + i * .4) % 1 > .92; for (const [X, w] of [[1, 2], [4.4, 1]]) { P.path([[X, -5], [X + w, -5]], 'ink', .1); if (!c) P.path([[X, -4], [X + w, -4]], 'ink', .1); } P.path([[1.4, -1.6], [4, -1.8]], 'ink', .1); chapeauLarge(P, -8, 'hNoir', 12); });
    } });

  // ------------------------------------------------------------------ Soundiata : la barre de fer qu'il a tordue en se levant, et le balafon
  heros('soundiata', { dessus(P, p) {
    for (const [x, dx, c] of [[-4.4, -5, -2.4], [5.4, 5.6, 2.4]]) { P.begin().lock(x, -14.6, dx, -8, 4, c).commit('hFonce', { bias: .02 }); } co(P, [[-6.8, -8.6], [-7, -14], [-4, -19], [1, -21], [5.6, -18.4], [7.8, -13], [7.6, -10.6], [1, -11.4]], 'C', 3.4, { cv: .7, shadow: [0, 1, .24] }); P.path([[-6.8, -10.4], [0, -12.6], [7.6, -12]], 'hFonce', .3); P.path([[-6.8, -11.4], [0, -13.6], [7.6, -13]], 'hFonce', .5);
    for (const [x, y] of [[-4.6, -12.4], [-1.4, -13.6], [1.8, -14], [5, -13.6]]) { bo(P, x, y, 1.4, 1.1, 'fang', { edge: 1 }); P.dot(x - .4, y, 'ink', .3); } for (const [x, y] of [[-3.4, -16.4], [.6, -18], [4, -16.6]]) { P.path([[x - 1.4, y + 1], [x, y - 1], [x + 1.4, y + 1]], 'hFonce', .3); } bo(P, 1, -21.4, 1.4, 1.4, 'gold', { edge: 1 });
  } });
  accessoire('balafon', 'dos', (P, p) => { dans(P, xf(-5 - p.v * 1.6, 5, -1.32 - p.v * .06), () => { for (const [x, r] of [[-8, 4.4], [-1.4, 3.8], [4.4, 3.3], [9.4, 2.7]]) { P.begin(.8).ball(x, -5.4 - r * .4, r, r * 1.06).commit('hOcre', { bias: -.06 }); P.dot(x - .4, -6 - r, 'ink', .2); } li(P, -13.4, -2, 1.1, 12, -2, 1.1, 'wood', { bias: -.06 }); for (let i = 0; i < 8; i++) { const x = -12 + i * 3.2, l = 6 - i * .36; const n = (p.ph * 8 | 0) === (i * 3) % 8 ? -.8 : 0; pl(P, [[x - 1.2, -2.6 - n], [x + 1.2, -2.6 - n], [x + 1.2, l - n], [x - 1.2, l - n]], 'D', 1, { bias: i & 1 ? .04 : -.04 }); P.dot(x - .4, -1 - n, 'hToile', .9); P.dot(x - .4, l - 2 - n, 'hToile', .8); } }); });
  accessoire('barre-tordue', 'sol', (P) => { const C = spline([[-2, .6], [-3, -10], [-1, -20], [5, -27], [11, -26], [13, -20]], false, 4); corde(P, C, () => 1.7, 'iron', { bias: .06 }); P.path(C.map(([x, y]) => [x - 1, y]), 'iron', .95, { on: true }); for (const [x, y, a] of [[-3, -8, .1], [-1.6, -16, .2]]) dans(P, xf(x, y, a), () => pl(P, [[-2.4, -1.4], [2.4, -1.4], [2.4, 1.4], [-2.4, 1.4]], 'scarf', .8, { edge: 1 })); bo(P, -2, 0, 4, 1.4, 'hBure', { bias: .06 }); });

  // ------------------------------------------------------------------ Māui : le grand hameçon, et le soleil au bout d'une corde
  heros('maui', { garde(P) { for (const [x, y] of [[-6, -13], [-1.6, -16.6], [3.4, -16.4]]) fleur(P, x, y, 3.2, x > 0 ? 'scarf' : 'hBlanc'); } });
  accessoire('grand-hamecon', 'dos', (P, p) => { dans(P, xf(-4, 6, -.62 - p.v * .1, .96), () => { const C = spline([[4, 15], [3, 0], [0, -15], [-6, -24], [-14, -23], [-17, -15], [-13.4, -9]], false, 5); corde(P, C, (t) => 2.6 - 1.5 * max(0, t - .6), 'fang', { bias: -.12 }); P.begin().poly([[-14, -13], [-18, -9], [-11.4, -5.6], [-11.6, -9.4]], { bevel: 1.2 }).commit('fang', { bias: -.08 }); P.path(C.map(([x, y]) => [x - .8, y]), 'fang', .98, { on: true }); for (const y of [12, 9.6, 7.2]) li(P, 1, y, 1, 6.2, y - .4, 1, 'scarf', { edge: 1, bias: y > 10 ? .06 : -.04 }); for (const [x, y, X, Y] of [[1.4, -3, 4, -2], [1, -6, 3.6, -5], [.2, -9, 2.8, -8.4]]) P.line(x, y, X, Y, 'fang', .3); }); });
  accessoire('soleil-au-lasso', 'main', (P, p) => { // il fait moins le malin
    const f = p.ph * TAU, x = 7 - p.v * 7 + 1.2 * sin(f), y = -43 + 1.8 * sin(f * 1 + 1), r = 9.4; const C = spline([[0, 0], [5, -8], [x - 7, y + 26], [x - 2, y + r + 2]], false, 5); corde(P, C, () => .9, 'hToile', { edge: 1 }); for (let i = 1; i < C.length; i += 2) P.dot(C[i][0], C[i][1], 'hToile', .3);
    dans(P, xf(x, y, .08 * sin(f)), () => { for (let i = 0; i < 12; i++) { const a = i * PI / 6 + p.ph * PI / 6, l = i & 1 ? 4 : 6.4; P.begin().lock(cos(a) * (r - 1), sin(a) * (r - 1), cos(a) * l, sin(a) * l, 4.4, 0).commit('G', { glow: i & 1 ? .3 : .46 }); } bo(P, 0, 0, r, r, 'G', { glow: .5 }); bo(P, 1, -1, r - 2, r - 2, 'G', { glow: .68, edge: 0 });
      poser(P, ['kk..', '.kkk'], -4.6, -4.4); poser(P, ['..kk', 'kkk.'], 1.6, -4.4); for (const X of [-3, 2.6]) { P.dot(X, -1.4, 'ink', .1); P.dot(X, -.4, 'ink', .1); } P.path([[-2, 4], [0, 2.8], [2, 4]], 'ink', .1); for (const X of [-6, 5]) { P.dot(X, 1.6, 'scarf', .7); P.dot(X + 1, 1.6, 'scarf', .7); } });
    P.begin(); const L = arc(x, y + 2, r + .6, 3.6, .04, PI - .04, 10); for (let i = 0; i < 10; i++) P.limb(L[i][0], L[i][1] + 2, 1, L[i + 1][0], L[i + 1][1] + 2, 1); P.commit('hToile', { bias: .04 });
  });

  // ------------------------------------------------------------------ Väinämöinen : la barbe, le kantele taillé dans une mâchoire de brochet
  heros('vainamoinen', {
    garde(P, p) { const w = p.v * 7, s = 1.4 * sin(p.ph * TAU); P.begin(1.2); for (const [x, y, X, Y, l, c] of [[-1.4, 2, -5 - w, 22, 7, 2], [1.4, 3, -2 - w + s, 28, 8, -1.6], [3.8, 2, 2 - w * .8 + s, 24, 7, 1.6]]) P.lock(x, y, X, Y, l, c); P.commit('B', { shadow: [0, 1, .2] }); P.path([[-1, 6], [-2.4 - w * .5, 14], [-3 - w * .8, 21]], 'B', .3); P.path([[2, 6], [1 - w * .5, 16], [0 - w * .9 + s, 26]], 'B', .26); P.path([[4, 5], [4 - w * .4, 13], [4 - w * .7, 20]], 'B', .3); P.path([[.6, 5], [0 - w * .4, 13]], 'B', .95); for (const [x, y] of [[-2 - w * .55, 14], [1 - w * .9 + s * .8, 24]]) bo(P, x, y, 2, 1.4, 'gold', { edge: 1 }); P.begin().lock(4.4, -4, -5.8, 1.8, 2.8, .8).commit('B', { edge: 1, bias: .1 }); P.begin().lock(4.6, -4, 4.6, 1.4, 2.4, -.8).commit('B', { edge: 1, bias: .1 }); },
    dessus(P, p) { // un bonnet de feutre bordé de fourrure ; un coucou y a ses habitudes
      co(P, [[-7, -10], [-6.4, -15.4], [-2, -18.4], [4, -18], [7.6, -14], [7.8, -11]], 'D', 3.4, { cv: .6, shadow: [0, 1, .24] }); for (const x of [-4, 0, 4]) P.path([[x, -17.6], [x + .4, -14]], 'gold', .7); P.begin(1.2); for (const [x, y, q] of [[-7, -8.4, 2.6], [-4, -10, 2.6], [-.6, -11.2, 2.6], [3, -11.8, 2.6], [6.6, -11.8, 2.4]]) P.ball(x, y, q, q * .9); P.commit('hBure', { bias: .04, shadow: [0, 1, .26] }); for (const [x, y] of [[-6, -9.6], [-2.6, -11.4], [1, -12.4], [4.8, -12.6]]) P.path([[x, y + 1.6], [x + .6, y]], 'hBure', .9);
      const t = p.ph, k = t > .62 && t < .74 ? 1.4 : 0; dans(P, xf(-1, -18.6, -.06 - p.v * .2), () => { P.begin().lock(-2, -1.4, -7, 2.4 - k, 3, .4).commit('ardoise' in RC.TEINTES ? 'hArgent' : 'm0', { bias: -.14 }); P.begin(1).ball(0, -2.4, 3.4, 2.8).ball(2.4, -4.8 - k * .4, 2.2, 2).commit('hArgent'); P.begin(.6).ball(.8, -1.2, 2.4, 1.4).commit('hBlanc', { edge: 0 }); P.begin().poly([[4, -5.4 - k * .4], [6.6, -4.4 - k], [4, -3.8 - k * .4]], { bevel: .6 }).commit('gold', { edge: 1 }); P.dot(2.8, -5.6 - k * .4, 'ink', .1); }); },
  });
  accessoire('kantele', 'main', (P, p) => { dans(P, xf(6, 1, -.5, 1.34), () => {
    P.begin(.8).poly(spline([[-10, 5], [-9, -1], [0, -4.4], [11, -6], [13.4, -4], [9, 1], [1, 5.4], [-7, 7.4]], true, 3), { bevel: 2, curve: .3 }).commit('fang', { bias: -.2, shadow: [0, 1, .2] }); for (let i = 0; i < 6; i++) P.begin().poly([[-3 + i * 2.6, -3.6 - i * .4], [-1.8 + i * 2.6, -7.4 - i * .3], [-.8 + i * 2.6, -4 - i * .4]], { bevel: .8 }).commit('fang', { edge: 1 }); bo(P, 10.6, -4, 1.1, 1.1, 'ink', { edge: 1 });
    for (let i = 0; i < 4; i++) { const v = (p.ph * 4 | 0) === i ? .98 : .6, d = v > .9 ? .5 : 0; P.path([[-8, 4.6 - i * 1.6], [1, 1.8 - i * 1.7 + d], [9.4, -1.4 - i]], 'G', v); } for (let i = 0; i < 4; i++) P.dot(-8.6, 4.6 - i * 1.6, 'gold', .9); }); });
  accessoire('notes-de-lumiere', 'autour', (P, p) => { for (let i = 0; i < 4; i++) { const u = (p.ph + i / 4) % 1, x = 12 + 9 * u + 3 * sin(u * 6 + i * 2) - p.v * 12 * u, y = 2 - 31 * u; if (u > .94) continue; const t = .95 - u * .5; if (i & 1) { P.path([[x, y], [x, y - 5], [x + 3, y - 4]], 'G', t); P.dot(x - 1, y, 'G', t); P.dot(x - 1, y + 1, 'G', t); P.dot(x, y + 1, 'G', t); } else { P.path([[x, y], [x, y - 5], [x + 4, y - 6], [x + 4, y - 1]], 'G', t); for (const X of [x - 1, x + 3]) { P.dot(X, y + (X > x ? -1 : 0), 'G', t); P.dot(X, y + (X > x ? 0 : 1), 'G', t); } } } });

  // ------------------------------------------------------------------ Vassilissa : la lanterne de chez Baba Yaga, et la poupée qui conseille
  heros('vassilissa', { dessus(P) { // le kokochnik : un croissant brodé, des perles
    const o = arc(0, -9, 10.4, 12.4, PI * .98, PI * 1.86, 9), i = arc(.6, -8.4, 7, 5.4, PI * 1.84, PI * 1.02, 6); P.begin().poly(o.concat(i), { bevel: 2, curve: .3 }).commit('D', { shadow: [0, 1, .24] }); for (const [k, q] of o.entries()) { bo(P, q[0] * .97, q[1] * .97 - .2, 1.2, 1.2, 'fang', { edge: 1 }); if (k > 0 && k < 9 && k % 2) { const x = lerp(q[0], .4, .26), y = lerp(q[1], -9, .3); bo(P, x, y, 1.3, 1.3, k % 4 === 1 ? 'j3' : 'gold', { edge: 1 }); } } P.path(i.map(([x, y]) => [x, y - .6]), 'gold', .9); for (const [x, y] of i.slice(0, 6)) P.dot(x, y + 1, 'fang', .9);
  } });
  accessoire('lanterne-crane', 'main', (P, p) => { // les yeux restent allumés toute la nuit
    const f = p.ph * TAU, b = .7 + .24 * sin(f * 2), t = .2 + p.v * -.06; dans(P, xf(1, 0, t), () => { P.begin(.6).limb(-.4, 16, 1.2, .4, -20, 1.1).commit('wood', { bias: .04 }); P.begin().lock(0, -18, 4, -5, 2.4, 1).commit('wood', { edge: 1 }); for (const y of [-4, 6]) P.dot(-.4, y, 'wood', .1);
      const y = -28; P.begin(1).ball(.4, y, 6.8, 6.4).ball(2.4, y + 5, 4.4, 3).commit('fang', { bias: -.14 }); for (const [x, w] of [[1.4, 2.2], [6, 1.5]]) { bo(P, x, y + .4, w, 2.2, 'ink', { edge: 0 }); bo(P, x, y + .4, w * .66, 1.5, 'G', { edge: 0, glow: b }); } P.dot(4, y + 3.4, 'ink', .1); P.dot(4, y + 2.6, 'ink', .2); for (const x of [.4, 2.4, 4.4]) P.line(x, y + 5.6, x, y + 7.4, 'ink', .3); P.path([[-4, y - 3], [-1.6, y - 1], [-2, y + 1]], 'fang', .2); });
    for (let i = 0; i < 3; i++) { const u = (p.ph + i / 3) % 1; P.dot(16 + u * 9, -28 - 2 * i + 4 * sin(u * 5 + i), 'G', .95 - u * .5); }
  });
  accessoire('poupee-en-poche', 'autour', (P, p) => { const k = sin(p.ph * TAU * 2) * .5, x = 4.4, y = 13; dans(P, xf(x, y, .06 + p.v * -.08), () => { P.begin(1).ball(0, -4.6 + k, 3, 2.9).commit('hPale', { shadow: [0, 1, .2] }); co(P, [[-3.4, -3 + k], [-3.4, -7 + k], [0, -8.6 + k], [3.4, -7 + k], [3.4, -3.4 + k], [2, -5.8 + k], [-2, -5.8 + k]], 'j3', 1.2, { edge: 1 }); P.dot(-.4, -4.8 + k, 'ink', .1); P.dot(1.6, -4.8 + k, 'ink', .1); P.dot(.6, -3.2 + k, 'scarf', .6); P.dot(-1.6, -3.4 + k, 'scarf', .8); co(P, [[-4.4, -1.6], [4.6, -1.8], [4.4, 4.6], [-4, 4.8]], 'hBlanc', 1.4, { bias: -.04, shadow: [0, 1, .2] }); P.path([[-4, -.6], [4.4, -.8]], 'scarf', .6); P.dot(-1, 1.8, 'scarf', .6); P.dot(1, 1.8, 'scarf', .6); P.dot(0, 1, 'scarf', .7); P.dot(0, 2.8, 'scarf', .5); }); });
  RC.trait = { bo, pl, co, me, li, touffe, corde, arc, cape, couronne, ailette, grandeAile, fleur, heros }; // servent aussi aux héros grecs, dans recrues-grecs1.js et recrues-grecs2.js
});
