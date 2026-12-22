/* betes-nid.js : les bêtes du Nid du Ver-Étoile. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { mat, xf, mul, ap, spline, clamp, lerp, smooth, hash2, noise } = RIG, { K, ACTORS } = RIG.CLIPS, PI = Math.PI, TAU = PI * 2;

  /* ---------- matières ---------- */
  const NACRE = [[-1, .5], [-.6, .36], [-.2, .2], [.15, .12], [.42, .26], [.66, .44], [.84, .66], [.95, .92]]; // sombre au milieu, irisée aux deux bords
  mat('nidNacre', '#04030d', ['#0d0b22', '#1b163c', '#2f2766', '#345492', '#4ea4ae', '#e8a8d6', '#fff0fa'], { curve: NACRE });
  mat('nidCiel', '#0a0624', ['#0b0a2c', '#15124a', '#291c74', '#4a2a9e', '#8238ba', '#d45aca', '#ffb8e6'], { emit: true });
  mat('nidAstre', '#1a1250', ['#4a40b4', '#8c8af2', '#d2deff', '#ffffff'], { emit: true });
  mat('nidChair', '#2a0624', ['#3c0a3a', '#7c1456', '#c62a68', '#ff5c70', '#ffa46c', '#ffe6a8'], { emit: true });
  mat('nidCristal', '#34083f', ['#6a1478', '#b02c9c', '#ec62c0', '#ffa6dc', '#ffe0f4', '#ffffff'], { curve: RIG.SOFTMETAL });

  /* ================= SIDRAËL ================= */
  /* anneaux le long d'une courbe, de la tête vers la queue, tous les « pas » px : [x, y, dx, dy], d pointe vers la tête, le ventre est du côté (dy, -dx) */
  function anneaux(pts, pas, g = 0) {
    const c = spline(pts, false, 6), R = []; let s = -g;
    for (let i = c.length - 1; i > 0; i--) {
      const ax = c[i][0], ay = c[i][1], ux = c[i - 1][0] - ax, uy = c[i - 1][1] - ay, l = Math.hypot(ux, uy) || 1e-6;
      while (s <= l) { if (s >= 0) R.push([ax + ux * s / l, ay + uy * s / l, -ux / l, -uy / l]); s += pas; } s -= l;
    }
    for (let i = 0; i < R.length; i++) { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; R[i][2] = (a[0] - b[0]) / l; R[i][3] = (a[1] - b[1]) / l; }
    return R;
  }
  /* un tronçon : ray(i) rayon, lim(i) où finit la plaque et commence le ventre (-1 dos … 1 ventre), pic(i) épine du dos */
  function corps(P, R, o) {
    const n = R.length, { ray, lim, pic } = o, Q = (i, u, v) => { const a = R[i], b = R[i + 1], ra = ray(i), rb = ray(i + 1), r = lerp(rb, ra, u), x = lerp(b[0], a[0], u), y = lerp(b[1], a[1], u), bx = lerp(b[3], a[3], u), by = -lerp(b[2], a[2], u); return [x + bx * v * r, y + by * v * r]; };
    P.begin(); for (let i = n - 2; i >= 0; i--) P.limb(R[i + 1][0], R[i + 1][1], ray(i + 1), R[i][0], R[i][1], ray(i));
    P.commit('nidCiel', { glow: .17, tex: (x, y, nx, ny) => { const e = nx * nx + ny * ny; return (noise(x * .11 + 3, y * .11) - .3) * .5 + smooth(.62, 1, e) * .3 + (hash2(x | 0, y | 0) - .5) * .05; } });
    for (let i = n - 2; i >= 0; i--) {
      const v = lim(i), a = R[i], ex = a[3], ey = -a[2], pq = pic(i); // (ex, ey) : vers le ventre
      P.begin().poly([Q(i, .9, .98), Q(i, .3, .66), Q(i, -.1, 1.04)], { bevel: 1 }).commit('nidNacre', { edge: 1 }); // griffe du bord, côté ventre
      if (pq) P.begin().poly([Q(i, .7, -.86), Q(i, .1, -1.1 - pq * .5), Q(i, -.5, -1.1 - pq), Q(i, -.2, -.86)], { bevel: 1.6 }).commit('nidNacre', { bias: .1 });
      P.begin().poly([Q(i, 1.06, -.52), Q(i, -.24, -.56), Q(i, -.36, v - .12), Q(i, -.5, v + .2), Q(i, .02, v + .06), Q(i, .5, v - .06), Q(i, 1.06, v - .04)], { flat: [ex * .3 - a[2] * .2, ey * .3 - a[3] * .2] }).commit('nidNacre', { shadow: [0, 1, .16] });
      P.begin().poly([Q(i, 1.06, -1), Q(i, .1, -1.05), Q(i, -.24, -1), Q(i, -.24, -.5), Q(i, 1.06, -.46)], { flat: [-ex * .82, -ey * .82] }).commit('nidNacre', { edge: 0 });
      P.path([Q(i, -.2, -.96), Q(i, -.2, -.5), Q(i, -.3, v - .1), Q(i, -.4, v + .14)], null, .2);
    }
  }

  function cristal(P, x, y, a, L, w, b = 0) {
    P.use(xf(x, y, a)); P.begin().poly([[0, -w * .7], [L * .66, -w], [L, -.3], [L * .7, .1 * w], [0, 0]], { flat: [-.2, -.72] }).commit('nidCristal', { bias: b }); P.begin().poly([[0, 0], [L * .7, .1 * w], [L, -.3], [L * .6, w], [0, w * .7]], { flat: [.3, .6] }).commit('nidCristal', { edge: 0, bias: b });
    P.line(1, 0, L * .7, .1 * w, 'nidCristal', .82 + b); P.use(null);
  }
  /* mandibule en fer de faux : repère de la charnière, pointe vers -x ; s : 1 basse, -1 haute */
  function mandibule(P, T, L, w, s, dedans, g) {
    P.use(mul(T, xf(0, 0, 0, 1, -s))); const k = L / 38;
    if (dedans) { P.begin().poly(spline([[3, 3 * w], [-8 * k, 6 * w], [-20 * k, 5.4 * w], [-30 * k, 1 * w], [-38 * k, -5 * w], [-28 * k, -2.6 * w], [-16 * k, -3 * w], [2, -4 * w]], true, 3), { bevel: 2 }).commit('nidChair', { glow: g, at: [0, 0], tex: (x, y) => -Math.hypot(x, y) * .013 }); P.path([[-2, 0], [-16 * k, 1], [-30 * k, -1.4]], null, -.16); return; }
    P.begin().poly([[4, 0], [3, 4.6 * w], [-7 * k, 7 * w], [-19 * k, 6.2 * w], [-29 * k, 2.6 * w], [-38 * k, -5 * w], [-29.4 * k, -.4 * w], [-19 * k, 1.8 * w]], { flat: [-.3, .74] }).commit('nidNacre');
    P.begin().poly([[4, .4], [-19 * k, 2 * w], [-29.4 * k, -.2 * w], [-38 * k, -5 * w], [-28 * k, -2.8 * w], [-18 * k, -2 * w], [-8 * k, -3.6 * w], [2, -5 * w]], { flat: [.1, -.5] }).commit('nidNacre', { edge: 0 });
    P.path([[3, .2], [-19 * k, 1.9 * w], [-29.4 * k, -.3 * w], [-37 * k, -4.6 * w]], null, .24);
    for (let i = 0; i < 4; i++) { const x = (-8 - i * 6) * k; P.begin().poly([[x + 1.6, -2.6 * w], [x - 1.8, -2.2 * w], [x - 1.4, -5.6 * w + i * .5]], { bevel: .8 }).commit('fang', { edge: 1, bias: -.1 }); }
  }

  function tete(P, p) {
    const n = p.n, m = n.length, T = xf(n[m - 2], n[m - 1], p.hd), o = p.o, g = p.c;
    const N = ap(T, 4, -7); // couronne
    for (const [a, L, w, b] of [[-1.9, 17, 2.4, -.2], [-1.35, 26, 3, -.14], [-.85, 22, 2.6, -.16], [-.3, 15, 2.2, -.2]]) cristal(P, N[0] - 2, N[1] + 1, p.hd + a, L, w, b);
    const H = [[-13, -4, -1], [-12, 6, 1]];
    for (const [x, y, s] of H) mandibule(P, mul(T, xf(x + 3, y * .6, -s * -(.1 + o * .62) * -1)), 34, .9, s, true, .3 + g * .4);
    // l'étoile
    const E = ap(T, -19, 1), r = 4 + g * 4;
    P.use(xf(E[0], E[1], p.hd + .2)); for (const [a, l, w] of [[0, 2.7, .34], [PI / 2, 2.4, .34], [PI / 4, 1.5, .3], [-PI / 4, 1.5, .3]]) { const c = Math.cos(a), q = Math.sin(a); P.begin().poly([[c * r * l, q * r * l], [-q * r * w, c * r * w], [-c * r * l, -q * r * l], [q * r * w, -c * r * w]], { bevel: 0 }).commit('hot', { glow: .5, edge: 0, flag: RIG.NOLINE }); }
    P.begin().ball(0, 0, r).commit('hot', { glow: .42, edge: 0 }); P.begin().ball(0, 0, r * .72).commit('hot', { glow: .66, edge: 0 }); P.begin().ball(0, 0, r * .45).commit('hot', { glow: .95, edge: 0 }); P.use(null);
    for (const [x, y, s] of [H[1], H[0]]) mandibule(P, mul(T, xf(x, y, s * -(.1 + o * .95))), 38, 1, s, false, 0);
    // crâne
    P.use(T);
    P.begin().poly([[-17, -5], [-10, -11], [2, -13], [12, -9], [9, 0], [-4, -3]], { flat: [-.3, -.76] }).commit('nidNacre'); P.begin().poly([[-17, -5], [-4, -3], [9, 0], [10, 6], [0, 11], [-13, 8], [-10, 1]], { flat: [-.2, .1] }).commit('nidNacre', { edge: 1 });
    P.path([[-16, -5], [-4, -3], [9, 0]], null, .3);
    P.begin().poly([[-12, -4.4], [-5, -2.6], [-4, -.6], [-9, -1.6]], { bevel: 0 }).commit('g5', { glow: .6 });
    P.use(null);
    for (const [a, L, w, b] of [[-1.6, 22, 2.8, 0], [-1.08, 32, 3.6, .04], [-.55, 26, 3, .02], [-.05, 15, 2.4, 0]]) cristal(P, N[0], N[1], p.hd + a, L, w, b);
    return { E, T };
  }

  function sidrael(P, p) {
    const pas = 9, cou = [];
    for (let i = 0; i < p.n.length; i += 2) cou.push([p.n[i], p.n[i + 1]]);
    // boucle du fond
    const F = anneaux([[p.f[1], -6], [p.f[1] - 4, -p.f[2] * .7], [(p.f[0] + p.f[1]) / 2, -p.f[2]], [p.f[0] + 4, -p.f[2] * .7], [p.f[0], -6]], 8, p.g1 || 0);
    corps(P, F, { ray: () => 9, lim: () => -.1, pic: () => .6 });
    // le cou
    const C = anneaux(cou, pas);
    corps(P, C, { ray: (i) => 9.6 + 5.4 * smooth(0, 6, i), lim: (i) => .06 - .5 * smooth(0, 6, i) + .3 * smooth(9, 15, i), pic: (i) => (i & 1 ? .34 : .66) });
    const t = tete(P, p);
    // boucle de devant
    const A = anneaux([[p.b[1], 2], [p.b[1] - 3, -p.b[2] * .66], [(p.b[0] + p.b[1]) / 2, -p.b[2]], [p.b[0] + 3, -p.b[2] * .66], [p.b[0], 2]], pas, p.g2 || 0);
    corps(P, A, { ray: () => 13, lim: () => -.04, pic: (i) => (i & 1 ? .3 : .56) });
    return { light: [t.E[0], t.E[1], '#ffc46a', 34, p.c], eye: ap(t.T, -8, -2), mouth: t.E, nose: ap(t.T, -40, 2), chest: [-20, -40] };
  }

  const S0 = { n: [34, -3, 15, -34, 12, -68, 30, -104, 16, -136, -14, -132], hd: -.5, o: .35, c: .7, b: [-42, 12, 34], f: [44, 100, 54] };
  const poseS = (n, fps, o, f) => Object.assign({ n, fps, pose: (t) => Object.assign({}, S0, f(t)) }, o);
  ACTORS.sidrael = {
    pen: [264, 204, 114, 192], light: [-.45, -.7, .55], rim: [1, -1], draw: sidrael,
    fight: { front: 60, hit: [40, 40], reach: 96, shadow: [120, 12, 4], chips: ['#4ea4ae', '#2f2766'], cri: [-40, -112] },
    clips: { repos: poseS(18, 9, { loop: true }, (t) => ({})) },
  };
});
