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
  RC.heros = heros;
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

  // ------------------------------------------------------------------ Atalante : la plus rapide, les pommes, et la peau du sanglier de Calydon
  heros('atalante', { garde(P, p) { P.begin().poly(spline([[-7, -11], [-2, -11.6], [3, -12.8], [7.4, -12], [7.4, -10.6], [3, -11.2], [-2, -9.8], [-7, -9.2]], true, 3), { bevel: 1 }).commit('gold', { edge: 1, shadow: [0, 1, .2] }); for (const [x, y, a] of [[-5.4, -12.4, -.6], [-2.6, -13, -.3], [.4, -13.8, -.1], [3.4, -14.2, .2], [6.2, -13.6, .5]]) P.begin().lock(x, y + 1.6, sin(a) * 4, -4, 2.4, .3).commit('hMousse', { edge: 1, bias: .04 }); } });
  accessoire('carquois-aux-pommes', 'dos', (P, p) => {
    const f = p.ph * TAU, w = p.v * 2; dans(P, xf(-3, 1, .42 + p.v * .1), () => { for (const [x, m, h] of [[-2, 'scarf', -13], [.4, 'hBlanc', -15], [2.4, 'cloth', -12]]) { P.line(x, -6, x, h, 'wood', .7); P.begin().poly([[x - 1.6, h - 1], [x, h - 4], [x + 1.6, h - 1], [x + 1.2, h + 3.4], [x - 1.2, h + 3.4]], { bevel: .8 }).commit(m, { edge: 1 }); } pl(P, [[-3.8, -7], [3.8, -7], [3, 12], [-2.6, 12]], 'leather', 2, { cv: .4 }); li(P, -3.8, -6.6, 1.2, 3.8, -6.6, 1.2, 'gold', { edge: 1 }); P.path([[-2.8, 6], [2.8, 6]], 'gold', .8); P.path([[-1.6, -3], [1.4, 0], [-1.4, 3]], 'gold', .7); });
    dans(P, xf(-9 - w, 11, p.v * .3 + .06 * sin(f)), () => { P.line(2, -6, 0, 0, 'hToile', .7); for (const [x, y] of [[-2.6, 5], [2.4, 5.4], [0, 1.6]]) { bo(P, x, y, 2.9, 2.8, 'gold', { bias: .04 }); P.dot(x - 1.2, y - 1.6, 'gold', .99); P.dot(x, y - 3, 'hVert', .6); } P.path([[-5.4, 4], [-2, 8.4], [2.6, 8.4], [5.2, 4.4]], 'hToile', .7); P.path([[-3, 1.4], [0, 5], [3.4, 1.4]], 'hToile', .6); });
  });
  accessoire('sanglier-epaule', 'cou', (P, p) => { co(P, [[-9, 5], [-9.4, -1.6], [-4, -3.4], [1, -1.4], [5.4, .6], [5.8, 3], [1.4, 3.6], [-3, 5]], 'hBure', 2.6, { cv: .5, shadow: [0, 1, .22] }); touffe(P, 'hFonce', [[-3, -3, -3.4, -3.4, 2.6, -.6], [-5.6, -2.6, -3.6, -2.8, 2.6, -.6], [-8, -.6, -3.8, -1.6, 2.6, -.6]], { bias: -.04 }); me(P, 3.6, 2.6, 2.6, -4, 2, -1.4, 'fang'); P.dot(1.4, .4, 'ink', .1); P.dot(5, 1.6, 'nose', .5); });

  // ------------------------------------------------------------------ Les autres héros sont dans recrues-mythes3.js (et recrues-mythes2.js pour ceux qui n'ont pas un corps d'homme). Restent ici les pièces qui servent encore : couronne, grande aile, fleur, béquille de Völund, lanterne de Vassilissa
  const couronne = (P, x, y, r, m = 'gold', gem = 'j2', h = 6) => { pl(P, [[x - r, y], [x - r - .8, y - h], [x - r * .5, y - 3], [x, y - h - 1.6], [x + r * .5, y - 3], [x + r + .8, y - h - .4], [x + r, y - .4]], m, 1.4, { shadow: [0, 1, .24] }); P.path([[x - r, y - 1], [x + r, y - 1.4]], m, .2); for (const [a, b] of [[-r - .8, -h - .6], [0, -h - 2.2], [r + .8, -h - 1]]) P.dot(x + a - .4, y + b, m, .98); bo(P, x + r * .3, y - 2.2, 1.3, 1.3, gem, { edge: 1 }); };
  const grandeAile = (P, p, m, k = 1, o = {}) => { const f = sin(p.ph * TAU), v = p.v, w = o.leve || 0; [[-10, 33, 8.4, -.12], [-16, 30, 8.6, -.08], [-21, 25, 8.6, -.05], [-25, 18, 8.4, -.02], [-27, 10, 8, .02], [-27, 2, 7.4, .05]].forEach(([x, y, l, b], i) => P.begin().lock(-6, -5 + i * .4, (x - v * 5) * k, (y * (1 - w) - 9 * w - abs(v) * 8 + f * (i - 2) * .6) * k, l, 2.4).commit(o.alt && i & 1 ? o.alt : m, { bias: b })); [[-9, 14, 6], [-13, 11, 6], [-16, 6, 6], [-17, 0, 5.6]].forEach(([x, y, l], i) => P.begin().lock(-6, -5, (x - v * 3) * k, (y - abs(v) * 4) * k, l, 1.6).commit(m, { edge: 1, bias: .02 + i * .02 })); P.begin(1).limb(-1, 1, 2.6, -9, -7, 3.6).limb(-9, -7, 3.6, -16, -8, 2.4).commit(m, { bias: .08 }); };
  accessoire('bequille-de-fer', 'sol', (P, p) => { P.begin(.6).limb(4, -.6, 1.3, 8, -19, 1.3).commit('iron', { bias: .04 }); li(P, 4.4, -19.6, 1.9, 11.6, -18.8, 1.9, 'hFonce'); P.dot(4, -4, 'gold', .8); bo(P, 4, -1, 2, 1.2, 'hFonce'); });
  const fleur = (P, x, y, r, m = 'hBlanc', c = 'gold') => { for (let i = 0; i < 6; i++) { const a = i * PI / 3 - .3; P.begin().lock(x, y, cos(a) * r, sin(a) * r, r * .8, .2).commit(m, { edge: 1, bias: i & 1 ? .02 : -.06 }); } bo(P, x, y, r * .26, r * .26, c, { edge: 1 }); };
  accessoire('lanterne-crane', 'main', (P, p) => { // les yeux restent allumés toute la nuit
    const f = p.ph * TAU, b = .7 + .24 * sin(f * 2), t = .2 + p.v * -.06; dans(P, xf(1, 0, t), () => { P.begin(.6).limb(-.4, 16, 1.2, .4, -20, 1.1).commit('wood', { bias: .04 }); P.begin().lock(0, -18, 4, -5, 2.4, 1).commit('wood', { edge: 1 }); for (const y of [-4, 6]) P.dot(-.4, y, 'wood', .1);
      const y = -28; P.begin(1).ball(.4, y, 6.8, 6.4).ball(2.4, y + 5, 4.4, 3).commit('fang', { bias: -.14 }); for (const [x, w] of [[1.4, 2.2], [6, 1.5]]) { bo(P, x, y + .4, w, 2.2, 'ink', { edge: 0 }); bo(P, x, y + .4, w * .66, 1.5, 'G', { edge: 0, glow: b }); } P.dot(4, y + 3.4, 'ink', .1); P.dot(4, y + 2.6, 'ink', .2); for (const x of [.4, 2.4, 4.4]) P.line(x, y + 5.6, x, y + 7.4, 'ink', .3); P.path([[-4, y - 3], [-1.6, y - 1], [-2, y + 1]], 'fang', .2); });
    for (let i = 0; i < 3; i++) { const u = (p.ph + i / 3) % 1; P.dot(16 + u * 9, -28 - 2 * i + 4 * sin(u * 5 + i), 'G', .95 - u * .5); }
  });

  RC.trait = { bo, pl, co, me, li, touffe, corde, arc, cape, couronne, ailette, grandeAile, fleur, heros }; // servent aussi aux héros grecs, dans recrues-grecs1.js et recrues-grecs2.js
});
