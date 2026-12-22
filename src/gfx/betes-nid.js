/* betes-nid.js : les bêtes du Nid du Ver-Étoile. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { mat, xf, mul, ap, ik, chain, spline, clamp, lerp, smooth, hash2, noise } = RIG, { K, ACTORS } = RIG.CLIPS, PI = Math.PI, TAU = PI * 2;

  /* ---------- matières ---------- */
  const NACRE = [[-1, .42], [-.6, .32], [-.2, .18], [.15, .1], [.42, .24], [.66, .42], [.84, .56], [.96, .66]]; // sombre au milieu, irisée aux deux bords
  mat('nidNacre', '#04030d', ['#0d0b22', '#1b163c', '#2f2766', '#345492', '#4ea4ae', '#e8a8d6', '#fff0fa'], { curve: NACRE });
  mat('nidCiel', '#0a0624', ['#0b0a2c', '#15124a', '#291c74', '#4a2a9e', '#8238ba', '#d45aca', '#ffb8e6'], { emit: true });
  mat('nidAstre', '#1a1250', ['#4a40b4', '#8c8af2', '#d2deff', '#ffffff'], { emit: true });
  mat('nidChair', '#2a0624', ['#3c0a3a', '#7c1456', '#c62a68', '#ff5c70', '#ffa46c', '#ffe6a8'], { emit: true });
  mat('nidCristal', '#34083f', ['#6a1478', '#b02c9c', '#ec62c0', '#ffa6dc', '#ffe0f4', '#ffffff'], { curve: RIG.SOFTMETAL });
  mat('nidRoc', '#150a1a', ['#2a1828', '#472a38', '#6a4146', '#93614f', '#c28e66', '#eec795'], { amb: .16, dif: .7 });
  mat('nidCorne', '#160c18', ['#33222e', '#5e4448', '#97776a', '#d2b797', '#f8ecd0'], { amb: .2, dif: .74 });
  mat('nidAile', '#22081c', ['#4a1230', '#7e2038', '#b83a3a', '#e8684a', '#ffa66a'], { amb: .22, dif: .6 });
  mat('nidGel', '#0a1040', ['#1c2470', '#2b469c', '#3a78bc', '#5cb4d4', '#a2e8e6', '#eafff8'], { amb: .12, dif: .42, spec: .5, pow: 16 });

  /* une pose = des nombres et des listes ; mix mêle des poses entières comme K mêle des nombres */
  const mix = (t, k) => { const o = {}; for (const n in k[0][1]) o[n] = K(t, k.map((e) => [e[0], e[1][n], e[2]])); return o; };
  const avec = (a, b) => Object.assign({}, a, b), geste = (n, fps, o, pose) => Object.assign({ n, fps, pose }, o);

  /* ================= DRAKE DE BRAISE ================= */
  /* une masse de braise, puis des dalles de roche posées dessus : la lumière passe par les joints */
  function dalles(P, id, at, x0, x1, y0, y1, pas, h, b0, b1, g) {
    for (let r = 0, y = y0; y < y1; r++, y += h) for (let i = 0, x = x0 - (r & 1) * pas * .5; x < x1; i++, x += pas) {
      const q = (k) => (hash2(i * 7 + r * 31 + g, k) - .5) * 2.2, m = .55, b = lerp(b0, b1, (y - y0) / Math.max(1, y1 - y0 - h));
      P.begin().poly([at(x + m + q(1), y + m + 1), at(x + pas * .5, y + m + q(2) * .6), at(x + pas - m, y + m + 1 + q(3) * .5), at(x + pas - m + q(4) * .5, y + h - m - 1), at(x + pas * .45, y + h - m + .8), at(x + m, y + h - m - 1 + q(5) * .5)], { bevel: 2.2 }).commit('nidRoc', { only: [id], relief: true, bias: b + q(6) * .035 });
    }
  }
  const braise = (e) => ({ glow: .1 + e * .2, tex: (x, y) => (noise(x * .16, y * .16 + 4) - .5) * .5 });
  function patte(P, hx, hy, f, l, s, bias, r) {
    const k = ik(hx, hy, f[0] + 1, f[1] - 4, l, l, s);
    P.begin(2).limb(hx, hy, 6.6 * r, k.x, k.y, 4.8 * r).limb(k.x, k.y, 4.6 * r, f[0] + 1, f[1] - 4, 3.9 * r).ball(f[0] - .6, f[1] - 2.6, 5.4 * r, 2.8).commit('nidRoc', { bias, edge: bias < -.1 ? 2 : 1, shadow: [0, 1, .14] });
    P.begin().poly([[k.x - 4 * r, k.y - 3], [k.x + 3.4 * r, k.y - 4], [k.x + 4.4 * r, k.y + 1], [k.x, k.y + 4], [k.x - 4.6 * r, k.y + 2]], { bevel: 2 }).commit('nidRoc', { bias: bias + .1, edge: 1 }); // genouillère
    P.line(k.x - 3, k.y + 5, k.x + 3, k.y + 4, 'hot', bias < -.1 ? .02 : .2);
    for (let i = 0; i < 3; i++) P.begin().poly([[f[0] - 5.6 * r + i * 3.4, f[1] - 3], [f[0] - 3 * r + i * 3.4, f[1] - 3.2], [f[0] - 6.6 * r + i * 3.4, f[1] + .6]], { bevel: 1 }).commit('nidCorne', { bias, edge: 1 });
  }
  function aile(P, at, p, x, y, k, b) { // moignon : un bras osseux, trois doigts, une membrane en lambeaux
    P.use(mul(xf(...at(x, y), p.pit + p.w), xf(0, 0, 0, k)));
    P.begin().poly([[0, 0], [3, -10], [11, -17], [11.4, -10], [15, -9.4], [13, -4.6], [15.4, -1.6], [9, -.6], [6, 2.4]], { bevel: 1.6 }).commit('nidAile', { bias: b });
    P.line(3.6, -9.6, 13, -8.6, null, -.18); P.line(3.4, -9, 13, -2, null, -.18);
    P.begin(1).limb(0, 1, 2.4, 3, -10, 1.6).limb(3, -10, 1.6, 12, -18, .6).commit('nidRoc', { bias: b + .08 }); P.begin().poly([[1.6, -10], [2, -14.6], [4.4, -10.6]], { bevel: .8 }).commit('nidCorne', { edge: 1, bias: b });
    P.use(null);
  }
  function drake(P, p) {
    const R = xf(p.x, p.y, p.pit), at = (x, y) => ap(R, x, y), g = p.g, e = .5 + g * .5;
    // queue en masse d'armes
    const tr = at(14, -21), T = chain(tr[0], tr[1], p.q + p.pit, 19, 6, -.7, .2, p.a, 2);
    P.begin(1.5); for (let i = 0; i < 6; i++) P.limb(T[i][0], T[i][1], 7.6 - i * .85, T[i + 1][0], T[i + 1][1], 6.8 - i * .85); const tq = P.commit('hot', braise(e * .6));
    for (let i = 0; i < 6; i++) { P.use(xf(T[i][0], T[i][1], T[i][2])); const w = 8 - i * .8; for (const [v, b] of [[-1, .08], [0, -.1]]) P.begin().poly([[.1, v * w], [3.6, v * w - .6], [3.4, v * w + w - .8], [.4, v * w + w - .4]], { bevel: 1.6 }).commit('nidRoc', { only: [tq], relief: true, bias: b }); if (i & 1) P.begin().poly([[0, -w + 1.4], [4.6, -w - 4], [4.4, -w + 1.6]], { bevel: 1.4 }).commit('nidCorne', { edge: 1, bias: -.1 }); }
    P.use(xf(...T[6])); for (const [a, l] of [[-1.5, 7], [1.3, 6], [-.2, 8.6]]) P.begin().lock(0, 0, Math.cos(a) * l, Math.sin(a) * l, 5, 0).commit('nidCorne', { bias: -.04 }); P.use(null);
    aile(P, at, p, -1, -33, .82, -.22);
    patte(P, ...at(8, -17), p.bF, 7.6, 1, -.26, .9); patte(P, ...at(-12, -17), p.fF, 7.6, -1, -.26, .9);
    // tronc
    const nb = at(-12, -29), na = PI + p.n, hd = [nb[0] + Math.cos(na) * 8.5, nb[1] + Math.sin(na) * 8.5];
    P.begin(4).ball(...at(-6, -23), 13.4, 13.6, .2).ball(...at(10, -21), 11.6, 11).limb(...at(-8, -28), 10, hd[0] + 2, hd[1] + 1, 7);
    const tc = P.commit('hot', braise(e * .8));
    dalles(P, tc, at, -26, 24, -42, -8, 8.6, 7, .16, -.2, 3);
    // crête : grandes lames de roche le long de l'échine
    for (const [x, y, h, w, a] of [[17, -29.5, 7, 7, .5], [9.4, -31.6, 9.6, 8, .34], [.6, -34.4, 11.6, 8.6, .22], [-7.4, -35.4, 9, 7, .1]]) { P.use(xf(...at(x, y), a + p.pit)); P.begin().poly([[-w * .5, 2], [-w * .3, -h * .5], [w * .34, -h], [w * .3, -h * .3], [w * .56, 2.4]], { bevel: 2.4 }).commit('nidRoc', { bias: .06 }); P.line(-w * .1, 1, w * .24, -h * .76, null, -.14); } P.use(null);
    patte(P, ...at(12, -16), p.bN, 7.6, 1, .0, 1.08); patte(P, ...at(-7.6, -16), p.fN, 7.6, -1, .02, 1.1);
    P.begin(1).ball(...at(-7, -20.6), 7.4, 7).commit('nidRoc', { edge: 1, bias: .06, shadow: [1, 1, .16] }); P.path([at(-12, -21), at(-7, -19), at(-3, -23)], 'hot', .3); P.path([at(-7, -19), at(-7.4, -15)], 'hot', .2); // épaulière fendue
    // gorge : un sac de peau qui rougeoie
    const G = [hd[0] + 3.4 - g * 1.6, hd[1] + 7.6 + g * 1.4], gr = 6 + g * 3.4;
    P.begin(2).ball(G[0], G[1], gr, gr * .94).limb(hd[0], hd[1] + 3, 4, G[0] + 4, G[1] + 6, 4).commit('hot', { glow: .08 + g * .5, tex: (x, y, nx, ny) => (.5 - nx * nx - ny * ny) * (.16 + g * .4) });
    for (let i = -1; i < 3; i++) P.path([[G[0] - gr + 1 + i * .6, G[1] - 3 + i * 3.4], [G[0], G[1] - 1.4 + i * 3.6], [G[0] + gr - 1, G[1] - 3 + i * 3.4]], 'nidRoc', .24 + g * .16, { on: true });
    aile(P, at, p, 2, -33, 1, .04);
    // tête
    const H = xf(hd[0], hd[1], p.h + p.pit); P.use(H);
    for (const [x, y, dx, dy, w, b] of [[1, -4, 11, -9, 5, -.24]]) P.begin().lock(x, y, dx, dy, w, -3).commit('nidCorne', { bias: b });
    P.begin().poly([[1, 1.6], [-13, 2], [-12, 3 + p.j * 7], [-2, 6 + p.j * 3]], { bevel: 0 }).commit('hot', { glow: .16 + g * .7 });
    P.use(mul(H, xf(0, 3, -p.j * .72)));
    P.begin(1.4).limb(1, .8, 4.2, -9, 1.6, 3.2).ball(-12, .8, 3.4, 3).commit('nidRoc', { bias: -.06 }); P.begin().poly([[-15.4, 0], [-10, -1.6], [-1, -.6], [-1, .6], [-10, .4]], { bevel: 0 }).commit('nidRoc', { edge: 0, bias: -.2 });
    for (const [x, h] of [[-13.6, 5.4], [-9.4, 3.4], [-6, 2.6]]) P.begin().poly([[x - 1.4, -.4], [x + 1.4, -.8], [x - .8, -h]], { bevel: .8 }).commit('fang', { edge: 1 });
    P.begin().poly([[-8, 3.8], [-4, 4.6], [-7, 8.4]], { bevel: 1 }).commit('nidCorne', { edge: 1, bias: -.1 });
    P.use(H);
    P.begin(2).ball(.6, -1.4, 7.6, 6.6).limb(-4, -.4, 5, -13, -.2, 3.4).ball(-13.4, -2, 2.6, 2.2); const cr = P.commit('nidRoc', { shadow: [0, 1, .2], bias: .04 });
    for (const x of [-12, -8.2]) P.begin().poly([[x - 1.2, 2.4], [x + 1.2, 2.2], [x - .4, 5.6]], { bevel: .7 }).commit('fang', { edge: 1, bias: -.1 });
    P.path([[-16, 2.4], [-8, 1.8], [-2, 3.2], [2, 2.4]], null, -.24); P.path([[-10, -2.6], [-6.4, -1], [-6, 1.6]], 'hot', .16 + g * .3, { on: true }); P.path([[1, 2], [3, -1], [6, -1.6]], 'hot', .22 + g * .3, { on: true });
    P.begin().poly([[-11, -4.6], [-3, -8.4], [4, -8.8], [7, -4.6], [0, -4], [-7.4, -1.8]], { bevel: 1.8 }).commit('nidRoc', { bias: .16, edge: 1 }); // visière
    P.begin().poly([[-6.6, -2], [-1.8, -3.8], [-2.4, -1.2], [-5, -.6]], { bevel: 0 }).commit('hot', { glow: .62 + Math.min(0, g) * 2, edge: 0 }); P.dot(-4, -2, 'hot', .96 + Math.min(0, g) * 2.6); P.dot(-14.6, -2, 'hot', .3 + g * .5);
    P.begin().lock(3, -5, 13, -10, 6.4, -4).commit('nidCorne', { bias: .04 }); P.begin().lock(6, 0, 9, -2.4, 4.6, -2).commit('nidCorne', { edge: 1, bias: -.06 });
    P.use(null);
    // langue de feu : quatre couches, du rouge au blanc
    const M = ap(mul(H, xf(-13, 3 + p.j * 2.4, -p.j * .3)), 0, 0), F = p.f;
    if (F > .02) for (const [k, w, gl] of [[1, 1, .06], [.88, .74, .24], [.7, .5, .56], [.46, .28, .95]]) {
      P.use(xf(M[0], M[1], p.h + p.pit - .12)); P.begin(1.4); const L = 38 * F * k;
      P.lock(3, 0, -L, -1, 15 * w * (.5 + F * .5), 3); for (let i = 0; i < 4; i++) { const x = -L * (.3 + i * .2), s = i & 1 ? 1 : -1; P.lock(x + 5, s * 2 * w, -10 * k, s * (6 + 3 * hash2(i, (p.a * 9) | 0)) * w * F, 7 * w, s * -2); }
      P.commit('hot', { glow: gl, edge: 0, flag: RIG.NOLINE }); P.use(null);
    }
    P.mat.fill(0, Math.ceil(ap(P.B, 0, 3)[1]) * P.w); // rien sous terre quand il s'affale
    return { light: [F > .1 ? M[0] - 14 * F : G[0], F > .1 ? M[1] : G[1], '#ff7a30', 18 + g * 12 + F * 16, .3 + g * .4 + F * .5], eye: ap(H, -4, -2), mouth: M, nose: ap(H, -16, -2), chest: at(-6, -22) };
  }
  const D0 = { x: 0, y: 0, pit: 0, n: .42, h: -.1, j: .22, g: .12, w: .1, q: .1, a: 0, f: 0, fN: [-10, 0], fF: [-17, -.6], bN: [13, 0], bF: [6, -.6] };
  const DARME = avec(D0, { x: 5, y: 2, pit: .1, n: .95, h: .34, j: .1, g: 1, w: -.5, q: -.3 }), DFEU = avec(D0, { x: -5, y: 1.4, pit: -.05, n: .16, h: -.16, j: 1, g: .5, w: .55, q: .5, f: 1, fN: [-14, 0], fF: [-21, -.6] });
  ACTORS.drake = {
    pen: [156, 96, 92, 82], light: [-.5, -.7, .55], rim: [1, -1], draw: drake,
    fight: { front: 28, hit: [16, 24], reach: 50, shadow: [62, 9, 2], chips: ['#ff9a30', '#6a4146'] },
    clips: {
      repos: geste(16, 11, { loop: true }, (t) => { const a = t * TAU, b = Math.sin(a); return avec(D0, { a, y: .5 + .5 * b, g: .16 + .14 * Math.sin(a - .8), n: D0.n + .05 * Math.sin(a - .7), h: D0.h + .04 * Math.sin(a - 1.2), j: .2 + .07 * Math.sin(a - 1), w: .1 + .08 * Math.sin(a - 1.4) }); }),
      course: geste(12, 17, { loop: true }, (t) => { const a = t * TAU, f = (c, q) => [c - Math.cos(q) * 6, -Math.max(0, Math.sin(q)) * 5]; return avec(D0, { a, y: -.6 + Math.sin(a * 2) * 1.2, pit: Math.sin(a * 2 + 1) * .035, n: .3 + .08 * Math.sin(a * 2 - 1), h: -.04, j: .4, g: .3, w: .3 + .25 * Math.sin(a * 2 - 1.4), q: .02, fN: f(-10, a), bF: f(6, a + .5), fF: f(-16, a + PI), bN: f(13, a + PI + .5) }); }),
      attaque: geste(23, 30, { hit: .43, next: 'repos' }, (t) => avec(mix(t, [[0, D0], [.3, DARME, 'o'], [.36, avec(DARME, { x: 6, g: 1.12 })], [.43, DFEU, 'i2'], [.62, avec(DFEU, { x: -4, f: .84, g: .3 })], [.74, avec(DFEU, { x: -2, f: 0, j: .6, g: .1, w: .3 })], [1, D0]]), { a: t * TAU * 2 })),
      touche: geste(9, 25, { next: 'repos' }, (t) => mix(t, [[0, D0], [.22, avec(D0, { x: 4, y: 1.6, pit: .07, n: .8, h: .3, j: .7, w: -.6, q: .5, g: .4 }), 'o'], [1, D0]])),
      mort: geste(16, 19, { hold: true }, (t) => mix(t, [[0, D0], [.22, avec(D0, { x: 4, y: -1, pit: .16, n: 1, h: .5, j: 1, g: .9, w: -.8, q: -.3 }), 'o'], [.58, avec(D0, { x: 2, y: 11, pit: -.08, n: -.3, h: -.1, j: .3, g: .1, w: 1.1, q: .6, fN: [-18, 0], fF: [-24, -.6], bN: [19, 0], bF: [11, -.6] }), 'i2'], [.7, avec(D0, { x: 2, y: 9.6, pit: -.06, n: -.2, h: -.04, j: .4, g: 0, w: .8, q: .4, fN: [-18, 0], fF: [-24, -.6], bN: [19, 0], bF: [11, -.6] }), 'o'], [1, avec(D0, { x: 2, y: 11, pit: -.08, n: -.34, h: -.06, j: .2, g: -.3, w: 1.1, q: .7, fN: [-18, 0], fF: [-24, -.6], bN: [19, 0], bF: [11, -.6] })]])),
    },
  };

  /* ================= LARVE D'ÉTOILE ================= */
  function larve(P, p) {
    const pts = []; for (let i = 0; i < p.k.length; i += 2) pts.push([p.k[i], p.k[i + 1]]);
    const C = spline(pts, false, 3), n = C.length - 1, ray = (u) => 2.6 + 5.4 * smooth(0, .4, u) + 1.2 * Math.sin(u * PI) - 1.4 * smooth(.8, 1, u), e = p.e;
    const dir = (i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(n, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
    { const d = dir(0); P.begin().lock(C[0][0], C[0][1], -Math.cos(d - .5) * 11, -Math.sin(d - .5) * 11, 4.6, 2).commit('nidCristal'); } // aiguillon
    const N = C[n], hd = p.hd;
    for (let i = 0; i <= n; i++) {
      const u = i / n, r = ray(u), d = dir(i), c = C[i], sol = i % 3 === 1 && c[1] > -14;
      if (sol) { P.begin().limb(c[0] - 1, c[1] + r * .5, 2.2, c[0] - 2, -1.2, 1.5).commit('nidGel', { bias: -.16 }); P.dot(c[0] - 3, -.6, 'nidCristal', .5); }
      P.begin().ball(c[0], c[1], 3.7, r, d); const id = P.commit('nidGel', { edge: 1, tex: (x, y, nx, ny) => { const q = nx * nx + ny * ny; return smooth(.45, 1, q) * .34 - .12; } });
      if (i > 1) { P.begin().ball(c[0] + Math.sin(d) * r * -.1, c[1] + r * .14, 2.8, r * .42, d).commit('nidCiel', { only: [id], glow: .28 + .1 * Math.sin(p.a - i * .7) }); }
    }
    // le ciel qu'elle a dans le ventre
    for (let i = 1; i < n; i++) for (let j = 0; j < 2; j++) { const v = (hash2(i * 5, j * 9 + 2) - .5) * 1.5, d = dir(i), r = ray(i / n), x = C[i][0] - Math.sin(d) * v * r, y = C[i][1] + Math.cos(d) * v * r, k = .5 + .5 * Math.sin(p.a + i * 2.1 + j * 3); P.dot(x, y, 'nidAstre', (.4 + .58 * k) * e); if ((i + j * 3) % 5 === 2) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P.dot(x + a, y + b, 'nidAstre', .34 * e + .1 * k); }
    // un cœur d'étoile, tout petit, vu à travers la peau
    { const q = C[Math.round(n * .46)], k = .5 + .5 * Math.sin(p.a * 2), g = e * (.6 + .3 * k); P.begin().ball(q[0], q[1], 3.6, 3.4).commit('nidChair', { glow: .24 * e + .1 * k, edge: 0 }); P.stamp(['..a..', '..b..', 'abcba', '..b..', '..a..'], q[0] - 2.5, q[1] - 2.5, { a: ['hot', g - .2], b: ['hot', g], c: ['hot', g + .12] }); }
    // couronne de pattes : huit griffes en collerette, qui se referment vers la gueule
    [[-.3, 11], [.62, 10], [-.8, 14], [1.1, 13], [-1.3, 16], [1.6, 13], [-1.84, 14], [2.1, 11]].forEach(([a, l], i) => {
      const s = a < 0 ? -1 : 1, w = hd + a - s * p.o * .24 + .12 * Math.sin(p.a + i * 1.9), c = Math.cos(w), q = Math.sin(w), L = l * (1 + p.o * .14), x = N[0] + 2 + c * 3, y = N[1] + q * 3.6;
      P.begin().lock(x, y, c * L, q * L, 4.4, s * 4.4).commit('nidNacre', { bias: .2 + (i & 1 ? -.08 : .06) }); P.line(x + c * L * .44 - q * 2 + s * -q, y + q * L * .44 - 1, x + c * L * .44 + q, y + q * L * .44 + 1, null, -.2);
    });
    // tête : un bulbe, un collier, deux faucilles
    const T = xf(N[0], N[1], hd); P.use(T);
    for (const s of [-1, 1]) { P.use(mul(T, xf(-5, s * 2.6, -s * (.1 + p.o * .7), 1, s))); P.begin().poly([[2, -2], [0, 2.6], [-6, 4.4], [-11, 2.6], [-14, -2.6], [-10, -.4], [-5, .6]], { bevel: 1.4 }).commit('nidCristal', { bias: s > 0 ? -.06 : .08 }); P.path([[0, 1.4], [-6, 2.6], [-11, 1]], null, .2); }
    P.use(T); P.begin(1.4).ball(-.6, 0, 7.8, 7.2).ball(-5.4, 0, 3.6, 4).commit('nidGel', { tex: (x, y, nx, ny) => smooth(.5, 1, nx * nx + ny * ny) * .3 - .04 });
    { const m = 2.6 + p.o * 2; P.begin().ball(-6.4, .4, m * .8, m).commit('nidChair', { glow: .06, edge: 1 }); P.begin().ball(-6.8, .4, m * .4, m * .5).commit('nidChair', { glow: .4 + p.o * .5, edge: 0 }); for (let i = 0; i < 6; i++) P.dot(-6.4 + Math.cos(i * 1.05) * m * .7, .4 + Math.sin(i * 1.05) * m * .86, 'fang', .8); } // gueule en rond, bordée de dents
P.begin().poly([[8, -1], [5, -6], [-.6, -8.2], [-6.6, -6], [-10.4, -3.4], [-4, -3.8], [2, -2.6]], { bevel: 1.6 }).commit('nidNacre', { bias: .26, edge: 1 }); // un front de nacre, déjà
    P.stamp(['kkk.', 'kabk', '.kk.'], -5, -3, { k: ['nidNacre', .06], a: ['nidAstre', .6 * e], b: ['nidAstre', .98 * e] }); P.dot(1.6, -.4, 'nidAstre', .8 * e); P.dot(3.4, 3, 'nidAstre', .6 * e); P.dot(0, 4.6, 'nidAstre', .4 * e);
    P.use(null);
    P.mat.fill(0, Math.ceil(ap(P.B, 0, 3)[1]) * P.w);
    return { light: [C[n >> 1][0], C[n >> 1][1], '#7ab8ff', 20, .34 * e], eye: ap(T, -3, -4), mouth: ap(T, -9, 0), nose: ap(T, -14, 0), chest: C[n >> 1] };
  }
  const L0 = { k: [27, -4, 18, -7, 9, -7, 0, -9, -4, -18, -10, -25], hd: -.12, o: .2, a: 0, e: 1 };
  const LDRESSE = avec(L0, { k: [27, -4, 20, -6, 13, -8, 9, -17, 9, -29, 2, -36], hd: .5, o: 1 }), LFOUET = avec(L0, { k: [24, -4, 15, -9, 5, -14, -6, -18, -16, -16, -24, -10], hd: -.34, o: .1 });
  const ondule = (p, a, k) => { const q = p.k.slice(); for (let i = 0; i < q.length; i += 2) { const u = i / (q.length - 2); q[i] += Math.sin(a - u * 4) * k * .5; q[i + 1] -= (1 + Math.sin(a - u * 5)) * k * (u < .7 ? .7 : .4); } return avec(p, { k: q, a }); };
  ACTORS.larve = {
    pen: [130, 92, 74, 82], light: [-.5, -.7, .55], rim: [1, -1], draw: larve,
    fight: { front: 24, hit: [12, 16], reach: 42, shadow: [56, 8, 4], chips: ['#a2e8e6', '#ec62c0'] },
    clips: {
      repos: geste(16, 11, { loop: true }, (t) => { const a = t * TAU; return avec(ondule(L0, a, 1.1), { hd: L0.hd + .1 * Math.sin(a - 2.4), o: .2 + .14 * Math.sin(a * 2) }); }),
      course: geste(12, 18, { loop: true }, (t) => { const a = t * TAU; return avec(ondule(avec(L0, { k: [28, -4, 18, -7, 8, -7, -2, -8, -9, -14, -17, -18] }), a, 4.6), { hd: -.1 + .16 * Math.sin(a - 4), o: .35 }); }),
      attaque: geste(23, 30, { hit: .43, next: 'repos' }, (t) => avec(mix(t, [[0, L0], [.28, LDRESSE, 'o'], [.35, avec(LDRESSE, { hd: .62, o: 1.15 })], [.43, LFOUET, 'i2'], [.56, avec(LFOUET, { hd: -.5, o: .05 })], [1, L0]]), { a: t * TAU * 2 })),
      touche: geste(9, 25, { next: 'repos' }, (t) => mix(t, [[0, L0], [.22, avec(L0, { k: [27, -4, 20, -9, 13, -12, 6, -14, 3, -22, -1, -27], hd: .5, o: .9, a: 2, e: .7 }), 'o'], [1, L0]])),
      mort: geste(16, 19, { hold: true }, (t) => mix(t, [[0, L0], [.25, avec(LDRESSE, { hd: .9, a: 3 }), 'o'], [.62, avec(L0, { k: [24, -4, 17, -7, 9, -6, 0, -7, -9, -6, -17, -5], hd: -.3, o: .5, a: 5, e: .7 }), 'i2'], [.74, avec(L0, { k: [24, -4, 17, -6, 9, -8, 0, -8, -9, -7, -17, -6], hd: -.2, o: .5, a: 5, e: .5 }), 'o'], [1, avec(L0, { k: [24, -3, 17, -5, 9, -6, 0, -6, -9, -5, -17, -5], hd: -.24, o: .7, a: 6, e: .1 })]])),
    },
  };

  /* ================= SIDRAËL ================= */
  /* anneaux le long d'une courbe, de la tête vers la queue, tous les « pas » px : [x, y, dx, dy, rang], d pointe vers la tête, le ventre est du côté (dy, -dx) */
  function anneaux(pts, pas, g = 0) {
    const c = spline(pts, false, 6), R = []; let s = -g, m = 0;
    for (let i = c.length - 1; i > 0; i--) {
      const ax = c[i][0], ay = c[i][1], ux = c[i - 1][0] - ax, uy = c[i - 1][1] - ay, l = Math.hypot(ux, uy) || 1e-6;
      while (s <= l) { if (s >= 0) R.push([ax + ux * s / l, ay + uy * s / l, 0, 0, m]); s += pas; m++; } s -= l;
    }
    for (let i = 0; i < R.length; i++) { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; R[i][2] = (a[0] - b[0]) / l; R[i][3] = (a[1] - b[1]) / l; }
    return R;
  }
  /* point du corps : i anneau, u avance vers la tête, v de -1 (dos) à 1 (ventre) */
  const lieu = (R, ray) => (i, u, v) => { i = clamp(i, 0, R.length - 2); const a = R[i], b = R[i + 1], r = lerp(ray(i + 1), ray(i), u), bx = lerp(b[3], a[3], u), by = -lerp(b[2], a[2], u); return [lerp(b[0], a[0], u) + bx * v * r, lerp(b[1], a[1], u) + by * v * r]; };
  /* un tronçon : ray(i) rayon, lim(i) où finit la plaque et commence le ventre, pic(rang) épine du dos, b assombrit (le lointain) */
  function corps(P, R, o) {
    const n = R.length, { ray, lim, pic, b = 0 } = o, Q = lieu(R, ray);
    P.begin(); for (let i = n - 1; i > 0; i -= 2) { const j = Math.max(0, i - 2), k = i; P.limb(R[k][0], R[k][1], ray(k), R[j][0], R[j][1], ray(j)); }
    P.commit('nidCiel', { glow: .15 + b, tex: (x, y, nx, ny) => { const e = nx * nx + ny * ny, q = noise(x * .07 + 3, y * .09); return smooth(.42, .85, q) * .44 + (e > .72 ? smooth(.72, 1, e) * .26 : 0); } });
    for (let i = n - 2; i >= 0; i--) {
      if (R[i][1] > 5) continue; const v = lim(i), a = R[i], ex = a[3], ey = -a[2], pq = pic(a[4]), w = b * .8; // (ex, ey) : vers le ventre
      if (!b) P.begin().poly([Q(i, 1.02, .98), Q(i, .3, .7), Q(i, -.16, 1.12)], { bevel: 1 }).commit('nidNacre', { edge: 1, bias: w }); // griffe du bord, côté ventre
      if (pq) P.begin().poly([Q(i, .8, -.84), Q(i, .2, -1.08 - pq * .45), Q(i, -.7, -1.1 - pq), Q(i, -.24, -.84)], { bevel: 1.8 }).commit('nidNacre', { bias: .08 + w });
      P.begin().poly([Q(i, 1.06, -.5), Q(i, -.24, -.56), Q(i, -.36, v - .12), Q(i, -.56, v + .22), Q(i, .1, v + .04), Q(i, 1.06, v - .04)], { flat: [ex * .3 - a[2] * .2, ey * .3 - a[3] * .2] }).commit('nidNacre', { shadow: [0, 1, .16], bias: w, at: Q(i, .4, 0), grad: [-a[2] * .018, -a[3] * .018] });
      P.begin().poly([Q(i, 1.06, -1), Q(i, .1, -1.06), Q(i, -.24, -1), Q(i, -.24, -.5), Q(i, 1.06, -.44)], { flat: [-ex * .82, -ey * .82] }).commit('nidNacre', { edge: 0, bias: w - .05, at: Q(i, .4, -.8), grad: [-a[2] * .019, -a[3] * .019] });
      P.path([Q(i, -.2, -.98), Q(i, -.2, -.5), Q(i, -.3, v - .1), Q(i, -.42, v + .14)], null, .22);
    }
  }
  /* constellations du ventre : étoiles [rang, v, éclat], liens ; num : ordre dans lequel elles s'éteignent */
  const CHARIOT = { e: [[2.2, .1, 1], [3.7, .42, 2], [5.1, .3, 1], [6.5, .3, 2], [6.9, .78, 1], [9, .76, 2], [8.9, .12, 2]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] };
  const CASSIOPEE = { e: [[1.7, .34, 1], [2.9, .8, 1], [4.1, .36, 2], [5.4, .82, 1], [6.8, .4, 1]], l: [[0, 1], [1, 2], [2, 3], [3, 4]] };
  const LYRE = { e: [[2.4, .3, 1], [3.8, .7, 1], [5.4, .5, 1], [6.8, .2, 1]], l: [[0, 1], [1, 2], [2, 3]] };
  function etoiles(P, R, ray, C, num, p) {
    const Q = lieu(R, ray), pt = C.e.map(([s, v]) => { const i = Math.floor(s); return Q(i, 1 - s + i, v); }), vif = (i) => (hash2(num + i, 71) < p.et ? 1 : 0);
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < 2; j++) { const q = Q(i, hash2(i, j + num), hash2(i + num, j * 5) * 1.1 - .2); if (hash2(i * 3 + j, 12) < p.et) P.dot(q[0], q[1], 'nidAstre', .2 + .4 * hash2(j, i) , { on: true }); }
    for (const [a, b] of C.l) if (vif(a) && vif(b)) P.line(...pt[a], ...pt[b], 'nidAstre', .3);
    C.e.forEach(([, , m], i) => {
      const [x, y] = pt[i]; if (!vif(i)) { P.dot(x, y, 'nidCiel', .5); return; } const k = .5 + .5 * Math.sin(p.a * 1 + i * 2.3 + num);
      for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { P.dot(x + u, y + v, 'nidAstre', .56); if (m > 1) P.dot(x + u * 2, y + v * 2, 'nidAstre', .1 + .5 * k); } P.dot(x, y, 'nidAstre', .98);
    });
  }

  function cristal(P, x, y, a, L, w, b = 0) {
    const o = ap(P.B, x, y), t = (u, v) => b - .3 + .44 * Math.min(1, Math.hypot(u - o[0], v - o[1]) / L);
    P.use(xf(x, y, a)); P.begin().poly([[0, -w * .7], [L * .6, -w], [L, -.3], [L * .7, .1 * w], [0, 0]], { flat: [-.2, -.66] }).commit('nidCristal', { tex: t }); P.begin().poly([[0, 0], [L * .7, .1 * w], [L, -.3], [L * .6, w], [0, w * .7]], { flat: [.3, .6] }).commit('nidCristal', { edge: 0, tex: t });
    P.line(L * .3, 0, L * .7, .1 * w, 'nidCristal', .84 + b); P.use(null);
  }
  /* mandibule : un quart de fer de lance. Charnière à l'origine, pointe vers -x ; fermée, sa pointe touche l'axe. s : 1 basse, -1 haute ; dedans : on en voit la chair */
  function mandibule(P, T, L, w, s, dedans, c) {
    P.use(mul(T, xf(0, 0, 0, L / 46, s * w)));
    if (dedans) {
      P.begin().poly([[4, -2], [2, 8], [-10, 11], [-24, 9], [-36, 4], [-47, -5], [-34, -1], [-18, -2]], { bevel: 2.4 }).commit('nidNacre', { bias: -.04 });
      P.begin().poly([[2, -2], [0, 6], [-11, 8.4], [-24, 6.4], [-37, 1], [-30, -1], [-18, -2]], { bevel: 0 }).commit('nidChair', { glow: .16 + c * .62, at: [0, 0], edge: 0, tex: (x, y) => -Math.hypot(x, y) * .016 });
      for (let i = 0; i < 4; i++) P.line(-5 - i * 7, 7.4 - i * .7, -8 - i * 7, -1, 'nidChair', .1 + c * .16);
    } else {
      P.begin().poly([[5, 0], [4, 7], [-6, 12.4], [-19, 11], [-32, 5.6], [-48, -6], [-33, 1.4], [-18, 4.4]], { flat: [-.24, .8] }).commit('nidNacre');
      P.begin().poly([[5, .4], [-18, 4.8], [-33, 1.6], [-48, -6], [-34, -4], [-20, -2.4], [-8, -3], [3, -5]], { flat: [.1, -.42] }).commit('nidNacre', { edge: 0, bias: .06 });
      P.path([[4, .4], [-18, 4.6], [-33, 1.6], [-46, -5]], null, .28); P.path([[-10, -2.8], [-20, -2.2], [-34, -3.8]], 'nidChair', .12 + c * .6);
      P.begin().poly([[-6, 11.6], [-14, 11], [-4, 17.4]], { bevel: 1.4 }).commit('nidNacre', { edge: 1, bias: .06 }); P.begin().poly([[-19, 10], [-27, 7.4], [-19, 14.6]], { bevel: 1.2 }).commit('nidNacre', { edge: 1, bias: .06 });
    }
    for (const x of dedans ? [-13, -21, -29] : [-11, -18, -25, -31]) { const y = dedans ? -1 : -2.4 - (x < -28 ? 1.2 : 0); P.begin().poly([[x + 2.2, y], [x - 1.6, y], [x - 2, y - (dedans ? 4 : 5.6)]], { bevel: .8 }).commit('nidCristal', { edge: 1, bias: dedans ? -.2 : .06 }); }
    P.use(null);
  }
  /* le cœur : une étoile à huit branches ; ec : un disque noir la mange, il ne reste que la couronne */
  function coeur(P, x, y, r, a, ec) {
    P.use(xf(x, y, a)); const nu = { edge: 0, flag: RIG.NOLINE };
    for (const [b, l, w] of [[0, 3.1, .3], [PI / 2, 2.6, .3], [PI / 4, 1.8, .34], [-PI / 4, 1.8, .34]]) { const c = Math.cos(b), q = Math.sin(b); P.begin().poly([[c * r * l, q * r * l], [-q * r * w, c * r * w], [-c * r * l, -q * r * l], [q * r * w, -c * r * w]], { bevel: 0 }).commit('hot', avec(nu, { glow: .5 })); }
    P.begin().ball(0, 0, r * 1.2).commit('hot', avec(nu, { glow: .42 })); P.begin().ball(0, 0, r * .92).commit('hot', avec(nu, { glow: .66 })); P.begin().ball(0, 0, r * .62).commit('hot', avec(nu, { glow: .97 }));
    if (ec > .05) P.begin().ball(r * .9 * (1 - ec), 0, r * .98 * Math.min(1, ec * 1.6)).commit('nidCiel', { glow: .02, edge: 0 });
    P.use(null);
  }

  function tete(P, p) {
    const m = p.n.length, X = p.n[m - 2], Y = p.n[m - 1], T = xf(X, Y, p.hd), c = p.c, up = (s) => (s < 0 ? p.o : p.o * p.bas), ouvre = (x, y, s, k) => mul(T, xf(x, y * s, -s * k * up(s)));
    // couronne : des cristaux en soleil derrière le crâne
    const N = ap(T, 10, -1);
    for (const [a, L, w, b] of [[-2.05, 20, 2.8, -.16], [-1.5, 33, 3.8, -.08], [-1, 40, 4.4, 0], [-.56, 30, 3.6, -.06], [1.28, 18, 2.8, -.2], [1.78, 23, 3.2, -.16], [2.3, 15, 2.6, -.2]]) cristal(P, N[0], N[1], p.hd + a + p.cr * .12 * Math.sin(a * 5), L * (.9 + c * .16), w, b);
    for (const s of [-1, 1]) mandibule(P, ouvre(-8, 3, s, .4), 47, .9, s, true, c);
    const E = ap(T, -16, 0);
    P.begin().ball(...ap(T, -9, 0), 9, 10, p.hd).commit('nidChair', { glow: .04 + c * .34, edge: 0, at: ap(T, -14, 0), tex: (x, y) => .2 - Math.hypot(x, y) * .03 });
    coeur(P, E[0], E[1], 2.6 + c * 3.8, p.hd + .16 * Math.sin(p.a), p.ec);
    for (const s of [1, -1]) mandibule(P, ouvre(-4, 7, s, 1), 46, 1, s, false, c);
    // crâne : deux pans, une arête, trois yeux
    P.use(T);
    P.begin().poly([[17, 9], [16, -9], [4, -14], [-9, -12], [-13, -5], [-6, 0], [-13, 6], [-8, 12], [5, 13]], { bevel: 3 }).commit('nidNacre', { shadow: [-1, 1, .2] });
    P.begin().poly([[18, -10], [5, -15], [-9, -13], [-20, -7], [-10, -5], [4, -5], [14, -1]], { flat: [-.3, -.76] }).commit('nidNacre', { edge: 1 }); P.path([[-19, -7], [-9, -5], [4, -5], [13, -1]], null, .22);
    P.begin().poly([[-9, -13], [-4, -14], [-7, -9], [-13, -6], [-19, -7]], { bevel: 0 }).shade(.1); P.path([[3, -15], [-1, -10], [2, -5]], null, -.2); P.path([[4.4, -15], [.4, -10], [3.4, -5]], null, .16); P.path([[11, -12], [9, -8], [12, -3]], null, -.18); // sutures
    P.begin().poly([[-10, 12], [6, 14], [15, 9], [4, 7], [-6, 8]], { flat: [.1, .5] }).commit('nidNacre', { edge: 1 });
    const oeil = .3 + c * .6 * (1 - p.ec); for (const [x, y, l] of [[-6, -1.6, 5.6], [2, -.6, 3.6], [8.4, 1.2, 2.4]]) { P.begin().poly([[x - l, y - 1.6], [x + l * .6, y - .4], [x + l * .4, y + 1.6], [x - l * .6, y + 1]], { bevel: 0 }).commit('nidAstre', { glow: oeil, edge: 1 }); P.dot(x - 1, y, 'nidAstre', oeil + .24); }
    P.use(null);
    for (const [x, y, a, L, w] of [[8, -12, -.86, 24, 3.4], [2, -13, -1.4, 17, 2.8], [14, -9, -.36, 17, 2.8]]) { const q = ap(T, x, y); cristal(P, q[0], q[1], p.hd + a, L * (.9 + c * .16), w, .06); }
    return { E, T };
  }
  /* souffle : un jet de feu d'étoile, du magenta au blanc, qui part du cœur */
  function souffle(P, E, a, f, ph) {
    for (const [m, k, w, gl] of [['nidCiel', 1, 1, .66], ['nidChair', .92, .76, .5], ['hot', .8, .5, .6], ['hot', .62, .28, .97]]) {
      P.use(xf(E[0], E[1], a)); P.begin(1.6); const L = 74 * f * k; P.lock(5, 0, -L, 2, 26 * w * (.4 + f * .6), 4);
      for (let i = 0; i < 5; i++) { const x = -L * (.24 + i * .16), s = i & 1 ? 1 : -1; P.lock(x + 7, s * 3 * w, -16 * k, s * (8 + 6 * hash2(i, (ph * 3) | 0)) * w, 9 * w, s * -3); }
      P.commit(m, { glow: gl, edge: 0, flag: RIG.NOLINE }); P.use(null);
    }
    for (let i = 0; i < 9; i++) { const q = ap(xf(E[0], E[1], a), -74 * f * (.3 + hash2(i, 4) * .8), (hash2(i, 8) - .5) * 40 * f); P.dot(q[0], q[1], 'nidAstre', .9); P.dot(q[0] + 1, q[1], 'hot', .5); }
  }
  /* terre crevée au pied d'un arc : une lèvre de terre, quelques dalles soulevées vers le dehors, la fente en fusion */
  function cratere(P, x, w, g, n = 6) {
    P.begin().ball(x, 0, w * .84, 3.4).commit('hot', { glow: .34, edge: 0, tex: (u, v, nx) => -nx * nx * .4 });
    for (const [u, h, l] of [[-1, 4, 7], [1.04, 5, 7], [-.1, 4, 6], [-.7, 10, 4.4], [.76, 8, 4], [.5, 3, 5]].slice(0, n)) {
      const X = x + u * w, H = h * (.7 + .7 * hash2(g, h * 3)), L = l * (.8 + .5 * hash2(h, g)), k = u * 6;
      P.begin().poly([[X - L, 3], [X - L * .7 + k, -H * .4], [X + k * 1.6 - L * .2, -H], [X + L * .6 + k * 1.2, -H * .8], [X + L * 1.1, 2], [X, 4.4]], { bevel: 2 }).commit('stone', { bias: -.26, shadow: [0, 1, .1] });
    }
  }
  /* la fin : le corps retombe en sable, de la queue vers la tête, par petits grains qui brillent en tombant */
  function eboule(P, q) {
    const { w, h, mat: M, tone: T, flag: F, ord: O } = P, sol = P.oy + 3, m0 = M.slice(), t0 = T.slice(), f0 = F.slice(), haut = new Uint8Array(w), A = [RIG.BY.nidAstre.id, RIG.BY.nidCristal.id, RIG.BY.nidCiel.id], G = RIG.DETAIL | RIG.EMIT | RIG.NOLINE;
    for (let y = sol; y >= 0; y--) for (let x = 0; x < w; x++) { // ce qui tombe quitte sa place
      const i = y * w + x; if (!m0[i]) continue; const u = x >> 1, v = y >> 1, r = hash2(u, v), k = q * 1.9 - .8 * (1 - x / w) - noise(x * .09, y * .09) * .36 - (r > .9 ? .12 : 0); if (k <= 0) continue;
      const bord = k < .03; if (bord) { M[i] = A[1]; T[i] = .9 - k * 6; F[i] = G; continue; } M[i] = 0; F[i] = 0;
      if (r > .46) continue; const X = clamp(Math.round(x + (hash2(v, u) - .5) * 30 * k), 0, w - 1), Y = Math.round(y + 190 * (k - .03) * k), e = r < .07 ? 0 : r < .16 ? 1 : 2;
      if (Y >= sol - haut[X]) { if ((x + y) & 1 || r < .2) haut[X] = Math.min(14, haut[X] + .5 + hash2(x, y)); continue; }
      const j = Y * w + X; if (M[j] && m0[j]) continue; M[j] = A[e]; T[j] = e === 2 ? .4 + r : .6 + r * 3; F[j] = G; O[j] = 1;
    }
    for (let x = 1; x < w - 1; x++) { const n = Math.round((haut[x - 1] + haut[x] * 2 + haut[x + 1]) / 4); for (let d = 0; d < n; d++) { const j = (sol - d) * w + x, r = hash2(x, d * 7); if (M[j] && m0[j]) continue; const s = r > .93; M[j] = A[s ? 0 : 2]; T[j] = s ? .9 : (d === n - 1 ? .62 : d === n - 2 ? .42 : .18) + r * .12; F[j] = G; O[j] = 1; } }
  }

  function sidrael(P, p) {
    const cou = []; for (let i = 0; i < p.n.length; i += 2) cou.push([p.n[i], p.n[i + 1]]);
    const arc = (b, s) => { const q = (b[0] + b[1]) / 2; return [[b[1], 10], [b[1] - s, -b[2] * .62], [q + b[3], -b[2]], [b[0] + s, -b[2] * .62], [b[0], 10]]; };
    const rF = () => 9, rA = () => 14, rC = (i) => 11 + 6 * smooth(1, 7, i);
    const F = anneaux(arc(p.f, 3), 12, p.g1), A = anneaux(arc(p.b, 3), 12, p.g2), C = anneaux(cou, 12);
    corps(P, F, { ray: rF, lim: () => 0, pic: (i) => (i & 1 ? .3 : .7), b: -.06 }); etoiles(P, F, rF, LYRE, 40, p);
    corps(P, C, { ray: rC, lim: (i) => .1 - .42 * smooth(0, 5, i), pic: (i) => (i & 1 ? .36 : .8) }); etoiles(P, C, rC, CHARIOT, 0, p);
    corps(P, A, { ray: rA, lim: () => -.1, pic: (i) => (i & 1 ? .3 : .62) }); etoiles(P, A, rA, CASSIOPEE, 20, p);
    // sous la terre : rien
    { const w = P.w, y0 = Math.ceil(ap(P.B, 0, 3)[1]); P.mat.fill(0, y0 * w); }
    cratere(P, p.f[1], 14, 5, 4); cratere(P, p.f[0], 13, 9, 4); cratere(P, p.n[0], 21, 2); cratere(P, p.b[1], 17, 7); cratere(P, p.b[0], 18, 3);
    const t = tete(P, p); if (p.sp > .03) souffle(P, t.E, p.hd, p.sp, p.a);
    if (p.po > 0) eboule(P, p.po);
    const c = Math.max(0, p.c * (1 - p.ec * .7));
    return { light: [t.E[0], t.E[1], p.ec > .5 ? '#c060ff' : '#ffb46a', 26 + c * 22, c * (1 - clamp(p.po * 2, 0, 1))], eye: ap(t.T, -8, -2), mouth: t.E, nose: ap(t.T, -44, 0), chest: [10, -56] };
  }

  /* n : le cou, du sol à la nuque ; hd : tête ; o, bas : ouverture, part des mandibules basses ; c : éclat du cœur ; ec : éclipse ; b, f : arcs [gauche, droite, hauteur, penche] ; sp : souffle ; et : étoiles allumées ; po : poussière */
  const S0 = { n: [48, 10, 24, -34, 26, -66, 48, -94, 38, -122, 6, -118], hd: -.22, o: .34, bas: 1, c: .62, ec: 0, b: [-44, 10, 32, 0], f: [70, 112, 56, 0], g1: 0, g2: 0, a: 0, sp: 0, et: 1.1, po: 0, cr: 0 };
  const LEVE = avec(S0, { n: [48, 10, 36, -34, 44, -68, 62, -98, 52, -130, 24, -128], hd: .5, o: 1.08, c: 1.15, b: [-38, 14, 27, 0], f: [74, 112, 64, 0], cr: 1 });
  const ABAT = avec(S0, { n: [48, 10, 30, -40, 28, -72, 14, -92, -8, -84, -14, -58], hd: -.62, o: .9, c: 1, b: [-46, 8, 36, 0], f: [68, 112, 50, 0], cr: -1 });
  const SOL = avec(S0, { n: [48, 10, 42, -30, 34, -46, 20, -46, 6, -34, -8, -20], hd: .16, o: 1.04, bas: .26, c: 1.1, b: [-6, 40, 12, 0], f: [72, 112, 40, 0], cr: -1 });
  /* une onde remonte le cou, la tête suit en retard */
  const vague = (p, a, k) => { const n = p.n.slice(); for (let i = 1; i < 6; i++) { n[i * 2] += Math.sin(a - i * .8) * k * (i + 1) / 5; n[i * 2 + 1] += Math.cos(a - i * .8) * k * .5 * i / 5; } return avec(p, { n, a, hd: p.hd + .02 * k * Math.sin(a - 5), b: [p.b[0], p.b[1], p.b[2] + Math.sin(a) * k * .9, p.b[3]], f: [p.f[0], p.f[1], p.f[2] + Math.sin(a - 1.6) * k, p.f[3]] }); };
  const poseM = (t) => mix(t, [[0, S0], [.2, avec(LEVE, { hd: .7, c: 1 }), 'o'], [.36, avec(LEVE, { hd: .3, et: .55, c: .5 })], [.46, avec(LEVE, { hd: .6, et: .4, c: .8 }), 'o'], [.66, avec(SOL, { et: .12, c: .3 }), 'i2'], [.72, avec(SOL, { et: .08, c: .16, hd: .26 }), 'o'], [1, avec(SOL, { et: 0, c: 0 })]]);
  ACTORS.sidrael = {
    pen: [276, 198, 132, 188], light: [-.45, -.7, .55], rim: [1, -1], draw: sidrael,
    fight: { front: 60, hit: [40, 40], reach: 92, shadow: [120, 12, 4], chips: ['#4ea4ae', '#2f2766'], cri: [-14, -112] },
    clips: {
      repos: geste(20, 9, { loop: true }, (t) => { const a = t * TAU; return avec(vague(S0, a, 2.4), { o: S0.o + .1 * Math.sin(a - 1), c: S0.c + .12 * Math.sin(a * 2) }); }),
      marche: geste(18, 12, { loop: true }, (t) => { const a = t * TAU; return avec(vague(S0, a, 4.6), { g1: t * 24, g2: t * 24, o: .24 }); }),
      rugit: geste(30, 16, { hit: .42, next: 'repos' }, (t) => { const k = t > .38 && t < .82 ? Math.sin(t * 150) : 0; return avec(vague(mix(t, [[0, S0], [.26, avec(LEVE, { o: .1, c: .3, hd: -.3, n: [48, 10, 38, -32, 46, -62, 62, -86, 56, -112, 28, -108] })], [.42, avec(LEVE, { n: [48, 10, 26, -36, 30, -72, 44, -104, 30, -130, 2, -124], hd: .14, o: 1.25, c: 1.3 }), 'i2'], [.8, avec(LEVE, { n: [48, 10, 26, -36, 30, -72, 44, -102, 30, -128, 2, -122], hd: .1, o: 1.2, c: 1.2 })], [1, S0]]), t * TAU * 2, 1.4), { cr: k * 2 }); }),
      attaque: geste(24, 30, { hit: .44, next: 'repos' }, (t) => avec(mix(t, [[0, S0], [.28, avec(S0, { n: [48, 10, 30, -34, 36, -64, 58, -88, 50, -116, 22, -114], hd: .1, o: .9, c: .9 }), 'o'], [.44, avec(S0, { n: [48, 10, 18, -34, 12, -64, 22, -90, 8, -104, -18, -82], hd: -.5, o: .06, c: .8, b: [-48, 8, 36, 0] }), 'i2'], [.6, avec(S0, { n: [48, 10, 18, -34, 13, -64, 24, -90, 8, -102, -16, -78], hd: -.56, o: .2, c: .7 }), 'o'], [1, S0]]), { a: t * TAU })),
      leve: geste(13, 18, { next: 'tenu' }, (t) => mix(t, [[0, S0], [.24, avec(S0, { n: [48, 10, 22, -32, 22, -60, 42, -86, 34, -112, 4, -104], hd: -.4, o: .1, c: .4 }), 'o'], [.86, avec(LEVE, { hd: .56 }), 'o'], [1, LEVE]])),
      tenu: geste(6, 14, { loop: true }, (t) => { const a = t * TAU, p = vague(LEVE, a, .8); return avec(p, { c: 1.15 + .14 * Math.sin(a * 2), cr: 1 + Math.sin(a) * .5, a: a }); }),
      frappe: geste(22, 30, { hit: .16, next: 'repos' }, (t) => avec(mix(t, [[0, LEVE], [.05, avec(LEVE, { hd: .66 })], [.16, ABAT, 'i2'], [.36, avec(ABAT, { hd: -.54 })], [.48, avec(ABAT, { c: .5, o: .5 })], [1, S0]]), { a: t * TAU * 3, sp: K(t, [[.1, 0], [.16, 1, 'o'], [.36, .86], [.48, 0]]) })),
      frappe2: geste(22, 30, { hit: .18, next: 'repos' }, (t) => avec(mix(t, [ // l'arc se dresse, noir, puis fouette le sol devant lui pendant que la tête se rejette en arrière
        [0, avec(S0, { ec: .3, et: .6 })], [.09, avec(S0, { b: [-36, 16, 66, 12], n: [48, 10, 20, -34, 20, -62, 44, -90, 36, -116, 6, -106], hd: -.4, o: .1, ec: .8, et: .3 }), 'o'],
        [.18, avec(S0, { b: [-98, -26, 26, -24], n: [48, 10, 38, -36, 44, -68, 64, -96, 56, -126, 27, -126], hd: .34, o: .8, ec: 1, et: -1, c: 1.2 }), 'i2'], [.27, avec(S0, { b: [-94, -24, 36, -16], n: [48, 10, 37, -36, 42, -68, 62, -96, 54, -125, 25, -125], hd: .28, o: .76, ec: 1, et: -1, c: 1.15 }), 'o'],
        [.4, avec(S0, { b: [-90, -22, 28, -10], n: [48, 10, 34, -36, 38, -68, 58, -96, 50, -124, 20, -122], hd: .16, o: .6, ec: 1, et: -1, c: 1 })], [.68, avec(S0, { b: [-60, 2, 28, 0], ec: .4, et: .3 })], [1, S0]]), { a: t * TAU * 2 })),
      touche: geste(8, 26, { next: 'repos' }, (t) => mix(t, [[0, S0], [.24, avec(S0, { n: [48, 10, 28, -34, 32, -66, 54, -92, 45, -119, 15, -118], hd: .02, o: .7, c: .9, cr: 2 }), 'o'], [1, S0]])),
      rompt: geste(13, 20, { next: 'aterre' }, (t) => mix(t, [[0, S0], [.26, avec(LEVE, { hd: .74, o: .8, c: .8 }), 'o'], [.7, avec(SOL, { hd: .02, c: 1 }), 'i2'], [.82, avec(SOL, { n: [48, 10, 42, -33, 35, -51, 21, -52, 7, -40, -7, -25], hd: .24 }), 'o'], [1, avec(SOL, { et: .75 })]])),
      aterre: geste(14, 11, { loop: true }, (t) => { const a = t * TAU; return avec(vague(SOL, a, .9), { c: 1.06 + .3 * Math.sin(a), o: 1.04 + .08 * Math.sin(a), et: .75 }); }),
      releve: geste(11, 20, { next: 'repos' }, (t) => mix(t, [[0, avec(SOL, { et: .75 })], [.3, avec(SOL, { hd: .04, o: .5, bas: .4 })], [1, S0, 'b']])),
      mort: geste(36, 18, { hold: true }, (t) => avec(poseM(Math.min(1, t / .66)), { a: t * 6, po: clamp((t - .56) / .44, 0, 1) })),
    },
  };
});
