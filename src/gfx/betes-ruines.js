/* betes-ruines.js : les gardiens de Vaur, la cité des premiers forgerons. Pierre blonde, bronze, runes turquoise.
   Tout est fait de morceaux rigides, chacun dans son repère d'os : quand la magie s'éteint, chacun tombe à sa place dans le tas. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { mat, hash2, clamp, lerp, ik, xf, ap, mul, chain, spline } = RIG, { K, ACTORS } = RIG.CLIPS, TAU = Math.PI * 2, PI = Math.PI, sin = Math.sin;
  mat('ruPierre', '#1b1426', ['#33284a', '#5b4a62', '#8d7472', '#c0a07c', '#e8cc96', '#fdf0c8'], { amb: .12, dif: .74 });
  mat('ruTurq', '#0a1a2a', ['#12324a', '#1b5866', '#2c8a86', '#5cc0a6', '#b2ecc8'], { amb: .18, dif: .64 });
  mat('ruMousse', '#0f1a1c', ['#1c2e2c', '#2f4a38', '#4f6e42', '#7f9a52', '#bcc878'], { amb: .24, dif: .56 });
  mat('ruBronze', '#1c0e18', ['#3a1c26', '#6a3a2c', '#9c6434', '#cc9448', '#f0cc74', '#fff4c4'], { curve: RIG.SOFTMETAL });
  mat('ruRune', '#0b2a3a', ['#123848', '#14707c', '#1fb4aa', '#62f0d2', '#c8fff0', '#ffffff'], { emit: true });
  mat('ruFlamme', '#141448', ['#20247a', '#2c50c4', '#3a98f0', '#86e4ff', '#e2ffff', '#ffffff'], { emit: true });

  /* pose le repère d'un morceau ; fin = [x, y, angle, retard] : sa place dans le tas, une fois tombé */
  function os(P, p, x, y, a, fin) {
    if (p.fall && fin) { const q = clamp((p.fall - fin[3]) / .36, 0, 1), e = q * q, reb = q === 1 ? sin(clamp((p.fall - fin[3] - .36) / .12, 0, 1) * PI) * 1.6 : 0; x = lerp(x, fin[0], q); y = lerp(y, fin[1], e) - reb; a = lerp(a, fin[2], q); }
    const T = xf(x, y, a); P.use(T); return T;
  }
  /* un bloc taillé : biseau net, face légèrement bombée */
  function bloc(P, pts, b = 0, o = {}) { return P.begin().poly(pts, { bevel: o.bv || 1.8, curve: o.cv == null ? .3 : o.cv }).commit(o.m || 'ruPierre', { shadow: o.sh || [0, 1, .24], bias: b, edge: o.edge }); }
  const face = (P, id, pts, flat, b = 0, m = 'ruPierre') => P.begin().poly(pts, { flat }).commit(m, { only: [id], relief: true, bias: b });
  const mousse = (P, id, pts) => P.begin().poly(spline(pts, true, 3), { bevel: 1.4 }).commit('ruMousse', { only: [id], tex: (x, y) => (hash2(x | 0, y | 0) - .5) * .24 });
  const fente = (P, pts) => { P.path(pts.map((q) => [q[0] + 1, q[1] + .4]), null, .1); P.path(pts, null, -.26); };
  const rune = (P, g, ...traits) => { for (const t of traits) P.path(t, 'ruRune', g); };
  const rect = (x0, y0, x1, y1, c = 1.4) => [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]];
  /* fabrique un geste : la pose de base, puis une piste par champ (constante, images clés ou fonction du temps) */
  const geste = (B) => (n, fps, o, pistes) => Object.assign({ n, fps, pose(t) { const r = Object.assign({}, B); for (const k in pistes) { const v = pistes[k]; r[k] = typeof v === 'function' ? v(t) : v && v[0] && v[0].length ? K(t, v) : v; } return r; } }, o);
  /* traînée d'un coup : un croissant de lumière franche, de tr = [x, y, passage x, y, largeur] jusqu'au poing */
  function trainee(P, tr, bout) { P.use(null); const N = 8, q = (t) => [0, 1].map((k) => (1 - t) * (1 - t) * tr[k] + 2 * t * (1 - t) * tr[k + 2] + t * t * bout[k]); for (const [w, g, t0] of [[1, .22, 0], [.55, .44, .3], [.2, .7, .55]]) { const A = [], B = []; for (let i = 0; i <= N; i++) { const t = t0 + (1 - t0) * i / N, a = q(t), b = q(t + .02), d = Math.atan2(b[1] - a[1], b[0] - a[0]) + PI / 2, l = tr[4] * w * sin((i / N) ** 1.4 * PI * .62); A.push([a[0] + Math.cos(d) * l, a[1] + sin(d) * l]); B.unshift([a[0] - Math.cos(d) * l, a[1] - sin(d) * l]); } P.begin().poly(A.concat(B), { bevel: 0 }).commit('ruRune', { edge: 0, glow: g }); } }
  const pas = (c, a, l, h) => { const q = ((a / TAU) % 1 + 1) % 1; return q < .62 ? [c - l + q / .62 * l * 2, 0] : [c + l - (q - .62) / .38 * l * 2, -sin((q - .62) / .38 * PI) * h]; };

  /* ================= la Sentinelle : une statue de garde, son bouclier dalle, une rune à la place du cœur ================= */
  function sentinelle(P, p) {
    const X = p.x, Y = -19 + p.y, C = xf(X, Y, p.lean), T = (x, y) => ap(C, x, y), g = p.glow, L = p.lean;
    const agrafe = (x0, y0, x1, y1) => { P.line(x0, y0, x1, y1, 'iron', .62); P.dot(x0, y0, 'iron', .95); P.dot(x1, y1, 'iron', .3); };
    const jambe = (H, F, b, f1, f2) => {
      const k = ik(H[0], H[1], F[0], F[1] - 6, 7.4, 7.4, 1); os(P, p, (H[0] + k.x) / 2, (H[1] + k.y) / 2, Math.atan2(k.y - H[1], k.x - H[0]) - PI / 2, f1); bloc(P, rect(-5.4, -6, 5.4, 6), b - .06);
      os(P, p, F[0], F[1], 0, f2); const id = bloc(P, [[-9, -4.6], [-5, -9], [-4, -12], [5, -12], [6.4, -9], [6.4, 0], [-9.4, 0]], b); face(P, id, [[-9, -4.6], [-5, -9], [6, -9], [5, -5.6]], [-.2, -.85], b); P.line(-4, -9.4, 5.4, -9.4, 'ruBronze', .5 + b); agrafe(-1, -5, -1, -2);
    };
    const bras = (S, H, b, f1, f2) => { const k = ik(S[0], S[1], H[0], H[1], 12, 13, -1); os(P, p, (S[0] + k.x) / 2, (S[1] + k.y) / 2, Math.atan2(k.y - S[1], k.x - S[0]) - PI / 2, f1); bloc(P, rect(-4.4, -7, 4.4, 7), b - .08);
      os(P, p, (k.x + H[0]) / 2, (k.y + H[1]) / 2, Math.atan2(H[1] - k.y, H[0] - k.x) - PI / 2, f2); const id = bloc(P, [[-5, -7], [5, -7], [6.4, 6], [-6.4, 6]], b); P.path([[-5.6, 3], [5.6, 3]], 'ruBronze', .56 + b); P.path([[-5.6, 4], [5.6, 4]], 'ruBronze', .3 + b); return id; };

    if (p.tr) trainee(P, p.tr, p.hB);
    bras(T(-9, -22), p.hB, -.2, [-19, -4, 1.4, .1], [-13, -5, 1.7, .2]);                                    // bras du bouclier, derrière
    jambe(T(-5, 0), p.fF, -.18, [-7, -5, .2, .3], [-12, 0, 0, .5]); jambe(T(6, 0), p.fN, 0, [10, -5, -.1, .3], [11, 0, 0, .5]);
    os(P, p, ...T(0, -1), L, [2, -7, .06, .3]); bloc(P, rect(-9.4, -4, 10, 4), -.12); P.line(-9, -2, 9.4, -2, 'ruBronze', .5);   // bassin
    // torse : large d'épaules, creusé d'une niche où bat la rune
    { os(P, p, ...T(0, -15), L, [3, -13, -.12, .22]); const id = bloc(P, [[-14, -10], [-9, -13], [11, -13], [16, -8], [14, 4], [9, 11], [-7, 11], [-12, 3]], 0, { bv: 2.4 });
      face(P, id, [[-14, -10], [-9, -13], [11, -13], [16, -8], [8, -8.6], [-7, -8.6]], [-.1, -.86]); face(P, id, [[16, -8], [14, 4], [9, 11], [6, 9], [9, -8.6]], [.72, .2], .04);
      fente(P, [[10, -8], [7, -3], [9, 1], [6, 6]]); fente(P, [[-11, 3], [-7, 5], [-6, 9]]); agrafe(6, 3, 11, 3); agrafe(5, -4, 9.6, -5);
      P.begin().ball(-3, -1, 6, 6).commit('ruTurq', { only: [id], bias: -.2 }); P.begin().ball(-3, -1, 4.6, 4.6).commit('ink', { only: [id] });
      P.begin().ball(-3, -1, 3.8, 3.8).commit('ruRune', { edge: 0, glow: g * .4 }); rune(P, g, [[-3, -4], [-3, 2]], [[-5.6, -2], [-3, -4], [-.4, -2]], [[-5, 1], [-1, 1]]); P.dot(-3, -1, 'ruRune', g * 1.05);
      mousse(P, id, [[4, -14], [17, -10], [15, -5], [12, -7], [10, -4], [7, -8]]); }
    // tête : casque ébréché, cimier de pierre, deux yeux au fond de la visière
    { os(P, p, ...T(-4 + p.hd[0], -26 + p.hd[1]), L + p.hd[2], [4, -27, .34, 0]);
      P.begin().poly([[-7, -12], [-8, -18], [-3, -21], [-1.6, -18], [1, -22], [7, -21], [7.6, -17.4], [11, -18.6], [15.6, -13], [13, -10], [17, -8], [16, 0], [11, 1], [9, -8], [4, -12]], { bevel: 1.4 }).commit('ruTurq', { shadow: [0, 1, .24] }); for (const q of [[3, -17, 4, -13], [7.6, -14, 9, -10], [12, -11, 10.6, -7]]) P.line(...q, null, -.2);
      const id = bloc(P, [[-8, -5], [-7, -10], [-2, -14], [4, -13], [8, -8], [8, 1], [5, 3], [-5, 3], [-8, 0]], .02, { cv: .5 });
      face(P, id, [[-8, 0], [-5, 3], [5, 3], [8, 1], [8, -1], [-8, -1]], [-.1, .6], -.06); P.begin().poly([[-9, -7], [3, -7], [3.6, -2.4], [-1, -2.4], [-1.4, 3], [-5, 3], [-5.4, -2.4], [-9, -2.4]], { bevel: 0 }).commit('ink', { only: [id] });
      if (g > .12) for (const [x, y, t] of [[-7, -4, .7], [-6, -4, 1], [-6, -5, .6], [-.4, -4, 1], [.6, -4, 1], [1.6, -5, .75], [.6, -5, .6]]) P.dot(x, y, 'ruRune', t * Math.min(1, g * 1.1)); P.line(-3.4, -6.4, -3.4, -2, 'ruPierre', .8); P.line(-2.4, -6.4, -2.4, -2, 'ruPierre', .45);
      P.path([[-7.6, -7.4], [2, -7.6], [8, -5]], 'ruBronze', .64); fente(P, [[3, -13], [2, -10], [4.6, -8]]); }
    // bras de devant : un poing-marteau
    const S = T(13, -21); bras(S, p.hN, .02, [22, -5, 1.5, .12], [15, -5, 1.4, .26]);
    { os(P, p, ...p.hN, p.aN, [25, -10, .3, .42]); const id = bloc(P, [[-7, -5], [-5, -7], [6, -7], [8, -4], [8, 5], [5, 8], [-6, 7], [-8, 3]], .04, { bv: 2.2 }); for (const y of [-2.6, 1, 4.4]) P.line(-7, y, -1, y + .4, null, -.24); P.line(-1, -4, -1, 6, null, -.14); }
    { os(P, p, S[0] + 1, S[1] - 2, L + .1, [13, -20, .34, .06]); const id = bloc(P, [[-7, -3], [-4, -8], [5, -8], [9, -3], [9, 4], [5, 7], [-6, 6]], .05, { bv: 2.2 }); face(P, id, [[-7, -3], [-4, -8], [5, -8], [9, -3], [2, -3.4]], [-.1, -.86], .02); rune(P, g * .7, [[-2, 0], [1, -2], [4, 0]], [[1, -2], [1, 4]]); mousse(P, id, [[0, -9], [7, -9], [10, -2], [6, -3], [4, -5]]); }
    // le bouclier : une dalle de porte, cassée d'un coin
    { os(P, p, ...p.hB, p.aB, [-21, -9, -1.5, .16]); const id = bloc(P, [[-9, -13], [-5, -14], [-3, -19], [6, -20], [9, -17], [9, 13], [1, 19], [-8, 14]], .03, { bv: 2 }); face(P, id, [[6, -20], [9, -17], [9, 13], [6, 15.6]], [.8, .1], .04);
      P.path([[-6, -11], [-3, -12], [-1.6, -16], [4, -17], [4, 12], [0, 15], [-6, 11], [-6, -11]], 'ruTurq', .5); fente(P, [[-9, 4], [-5, 6], [-4, 9]]); fente(P, [[5, -9], [2, -7]]);
      rune(P, g * .9, [[-1, -9], [-1, 8]], [[-4, -5], [-1, -9], [2, -5]], [[-4, 3], [2, 3]], [[-4, -1], [2, -1]]); mousse(P, id, [[-9, 9], [-4, 11], [1, 14], [6, 13], [2, 20], [-8, 16]]); agrafe(-8, -6, -4, -8); }
    P.use(null); const E = T(-9 + p.hd[0], -30 + p.hd[1]), H = T(-3, -16);
    return { light: [H[0], H[1], '#4fe8cc', 24, g > .2 ? g * .8 : 0], eye: E, mouth: [E[0] - 2, E[1] + 5], nose: [E[0] - 3, E[1] + 1], chest: H };
  }
  const S0 = { x: 0, y: 0, lean: -.02, hd: [0, 0, 0], hB: [-21, -22], aB: -.04, hN: [19, -13], aN: 0, fF: [-7, 0], fN: [9, 0], glow: .86, fall: 0, tr: 0 }, gs = geste(S0), bat = (t) => .82 + .12 * sin(t * TAU) + .06 * sin(t * TAU * 2);
  ACTORS.sentinelle = {
    pen: [176, 136, 90, 122], light: [-.5, -.7, .55], rim: [1, -1], draw: sentinelle,
    fight: { front: 30, hit: [17, 32], reach: 44, shadow: [62, 10, 0], chips: ['#e8cc96', '#8d7472'] },
    clips: {
      repos: gs(18, 11, { loop: true }, { y: (t) => .6 + .6 * sin(t * TAU), lean: (t) => -.02 + .014 * sin(t * TAU), hd: (t) => [.3 * Math.cos(t * TAU), .7 * sin(t * TAU - .8), t > .55 && t < .75 ? -.08 : 0], hB: (t) => [-21, -22 + .7 * sin(t * TAU - .5)], hN: (t) => [19, -13 + .9 * sin(t * TAU - .7)], glow: bat }),
      course: gs(16, 22, { loop: true }, { y: (t) => -Math.abs(sin(t * TAU)) * 1.8 + .6, lean: (t) => -.13 + .05 * sin(t * TAU), hd: (t) => [-1, sin(t * TAU * 2 - .8) * .9, .04], hB: (t) => [-19 + sin(t * TAU) * 1.5, -22 - Math.abs(sin(t * TAU - .5)) * 2.4], aB: (t) => -.1 + .05 * sin(t * TAU), hN: (t) => [16 - sin(t * TAU) * 7, -14 - Math.max(0, Math.cos(t * TAU)) * 3], fF: (t) => pas(-6, t * TAU + PI, 6, 5), fN: (t) => pas(8, t * TAU, 6, 5), glow: bat }),
      attaque: gs(24, 30, { hit: .42, next: 'repos' }, { x: [[0, 0], [.12, 1], [.28, 5, 'o'], [.42, -11, 'i2'], [.62, -10], [1, 0]], y: [[0, .6], [.12, 4, 'o'], [.28, -1, 'o'], [.42, 5, 'i2'], [.48, 3.4, 'o'], [.62, 4.4], [1, .6]], lean: [[0, -.02], [.12, -.08], [.28, .24, 'o'], [.42, -.36, 'i2'], [.62, -.3], [1, -.02]], hd: [[0, [0, 0, 0]], [.28, [1, 0, .1]], [.44, [-1, 2, -.14], 'i2'], [.7, [0, 1, 0]], [1, [0, 0, 0]]],
        hB: [[0, [-21, -22]], [.12, [-19, -19], 'o'], [.28, [-10, -54], 'o'], [.34, [-9, -55]], [.42, [-39, -18], 'i2'], [.48, [-39, -20], 'o'], [.62, [-38, -18]], [1, [-21, -22]]], aB: [[0, -.04], [.28, .7, 'o'], [.34, .78], [.42, -.12, 'i2'], [.62, -.08], [1, -.04]], tr: (t) => (t > .37 && t < .5 ? [-2, -66, -48, -66, 7] : 0), hN: [[0, [19, -13]], [.28, [21, -20], 'o'], [.44, [15, -17], 'i2'], [.62, [16, -12]], [1, [19, -13]]], fF: [[0, [-7, 0]], [.24, [-9, -7]], [.42, [-21, 0], 'i2'], [.7, [-21, 0]], [.86, [-11, -3]], [1, [-7, 0]]], glow: [[0, .86], [.3, 1.1], [.45, 1.15], [1, .86]] }),
      touche: gs(9, 25, { next: 'repos' }, { x: [[0, 0], [.22, 4, 'o'], [1, 0]], lean: [[0, -.02], [.22, .16, 'o'], [1, -.02]], hd: [[0, [0, 0, 0]], [.3, [2, 0, .2], 'o'], [1, [0, 0, 0]]], hB: [[0, [-21, -22]], [.25, [-13, -22], 'o'], [1, [-21, -22]]], aB: [[0, -.04], [.3, .2, 'o'], [1, -.04]], hN: [[0, [19, -13]], [.35, [23, -17], 'o'], [1, [19, -13]]], glow: (t) => (t < .3 ? .4 : .86) }),
      mort: gs(17, 20, { hold: true }, { x: [[0, 0], [.2, 3, 'o'], [1, 3]], y: [[0, .6], [.25, 3], [1, 5]], lean: [[0, 0], [.2, .14, 'o'], [1, 0]], hd: [[0, [0, 0, 0]], [.2, [1, 0, .24], 'o'], [1, [0, 2, 0]]], glow: [[0, 1.2], [.2, .3], [.28, 1.1], [.5, .4], [.8, .04], [1, 0]], fall: [[0, 0], [.2, 0], [1, .98, 'l']] }),
    },
  };

  /* ================= le Feu follet : un masque de forgeron vide, habité par une flamme froide qui se moque ================= */
  function follet(P, p) {
    const cx = p.x, cy = -30 + p.y, ph = p.ph, F = p.feu, V = p.vent, n = 4, ecl = [];
    for (let i = 0; i < n; i++) { const a = ph + i / n * TAU + (p.tour || 0), z = sin(a), o = [cx + Math.cos(a) * p.orb, cy + 3 + z * p.orb * .3 - Math.cos(a) * 3, a * 2]; const l = p.lance, c = [cx - 17 - i * 5.4, cy + 1 + (i & 1 ? 1.4 : -1.4), -PI / 2]; ecl.push({ i, z: l > .5 ? 1 : z, x: lerp(o[0], c[0], l), y: lerp(o[1], c[1], l), a: lerp(sin(o[2]) * .6, c[2], l) }); }
    const eclat = (e) => { if (p.fall) os(P, p, e.x, e.y, e.a, [cx + [-20, 15, 24, -13][e.i], -2.6, [.9, 1.5, -.8, 1.7][e.i], e.i * .1]); else P.use(xf(e.x, e.y, e.a)); const b = e.z < 0 ? -.2 : .04; const id = P.begin().poly([[-3.4, -4], [2, -5.4], [3.6, -2], [3, 2], [.4, 6.4], [-3, 2.4]], { bevel: 1.2 }).commit('ruPierre', { bias: b }); face(P, id, [[2, -5.4], [3.6, -2], [3, 2], [.4, 6.4], [1.6, 0]], [.74, .3], b - .06); if (F > .1) { for (const [x, y, t] of [[-1, -3, .6], [-1, -2, .85], [-2, -1, .6], [-1, -1, .9], [0, -1, .6], [-1, 0, .85], [-1, 1, .6]]) P.dot(x, y, 'ruRune', t + b); } P.use(null); };
    for (const e of ecl) if (e.z < 0) eclat(e);
    // la flamme : des langues franches, trois couches emboîtées
    if (F > .04) {
      const L = [[-5, -5, -2, 15, 6, 1, 0], [-1, -7, 0, 21, 8, 2, 1.7], [4, -5, 4, 17, 7, 1, 3.1], [7, -1, 9, 11, 6, 2, 4.4], [7, 5, 8, 5, 5, 1, 5.2], [1, 8, 5, -5, 5, 2, .6]];
      for (const [k, w, gl] of [[1, 1, .3], [.78, .72, .52], [.52, .5, .8]]) { P.begin(1.2).ball(cx + 1, cy, 9 * k * Math.min(1, F + .2), 9.4 * k * Math.min(1, F + .2)); for (const [x, y, dx, h, l, m, d] of L) { const s = sin(ph * m * 2 + d), u = (h * (1 + .24 * s)) * F * k; P.lock(cx + x * (.7 + .3 * k), cy + y, (dx + V * Math.abs(h) * .07) * k + s * 1.4, -u, l * w * (.6 + .4 * F), s * 3 + V * .25); } P.commit('ruFlamme', { edge: 0, glow: gl }); }
      for (let i = 0; i < 4; i++) { const u = ((ph / TAU * (1 + (i & 1)) + i * .27) % 1 + 1) % 1, x = cx + [-6, 4, 9, 0][i] + V * u * 1.6 + sin(u * 7 + i) * 2, y = cy - 14 - u * 18 * F; if (u < .8) { P.dot(x, y, 'ruFlamme', .75 - u * .5); if (u < .45) { P.dot(x, y - 1, 'ruFlamme', .5); P.dot(x + 1, y, 'ruFlamme', .4); } } } // flammèches qui s'arrachent
    }
    // le masque
    os(P, p, cx + p.mq[0], cy + p.mq[1], p.mq[2], [cx - 2, -12, -.62, 0]); const g = clamp(F, 0, 1);
    const id = P.begin().poly([[-10, -4], [-8, -9], [-1, -11], [7, -9], [9, -3], [8, 4], [3, 10], [-2, 13], [-7, 9], [-10, 2]], { bevel: 2.4, curve: .6 }).commit('iron', { bias: .03 }); face(P, id, [[9, -3], [8, 4], [3, 10], [4, 2], [6, -5]], [.7, .2], -.04, 'iron');
    const trou = (pts, k) => { P.begin().poly(pts, { bevel: 0 }).commit('ink', { only: [id] }); if (g > .06) P.begin().poly(pts.map((q) => [q[0] + .4, q[1] + .8]), { bevel: 0 }).commit('ruFlamme', { only: [id], glow: k + .3 * g }); };
    const cl = p.oeil, r = p.rire; trou([[-10, -4.6 + cl], [-4.6, -1.6 + cl * .4], [-5, .6], [-8.4, -.4]], .5); trou([[-.6, -1.6 + cl * .4], [6.6, -5 + cl], [5.4, -.6], [.6, 1]], .5);
    trou([[-9, 3], [-6, 5.4], [-1, 6], [3.6, 4], [7.4, -.4], [6.4, 4 + r * .5], [2.6, 7.6 + r * .8], [-2, 9 + r], [-7, 7 + r * .6]], .36); for (const x of [-6, -1, 3.6]) P.line(x, 3, x, 11, 'iron', .3); if (g > .3) for (const [x, y] of [[-7, -1.4], [3, -1.6], [4, -2.2]]) P.dot(x, y + cl * .4, 'ruFlamme', .99);
    P.begin().poly([[-10.6, -4], [-8, -9.8], [-1, -12], [7, -9.8], [9.4, -4], [7, -5.6], [.4, -6], [-.6, 3], [-3, 4.6], [-5, 2.6], [-4, -5.6], [-8, -5]], { bevel: 1.5, curve: .4 }).commit('ruBronze', { shadow: [0, 1, .3], edge: 1 }); for (const q of [[-7, -7.4], [-1.6, -9.6], [5, -8]]) P.dot(...q, 'ruBronze', .98); // bandeau et nasal d'une pièce
    P.dot(7, 2, 'iron', .85); P.dot(4, 8, 'iron', .8); P.dot(-8, 2, 'iron', .85);
    P.use(null); for (const e of ecl) if (e.z >= 0) eclat(e);
    return { light: [cx, cy - 4, '#58c4ff', 34, F > .1 ? Math.min(1, F * .9) : 0], eye: [cx - 6, cy - 1], mouth: [cx - 5, cy + 7], nose: [cx - 9, cy + 2], chest: [cx, cy] };
  }
  const F0 = { x: 0, y: 0, ph: 0, feu: 1, vent: 0, orb: 18, lance: 0, mq: [0, 0, -.06], oeil: 0, rire: 0, fall: 0 }, gf = geste(F0), tours = (t) => t * TAU;
  ACTORS.follet = {
    pen: [150, 118, 78, 100], light: [-.5, -.7, .55], rim: [1, -1], draw: follet,
    fight: { front: 20, hit: [12, 30], reach: 36, shadow: [30, 6, 0], chips: ['#86e4ff', '#2c50c4'], vole: 22 },
    clips: {
      repos: gf(20, 14, { loop: true }, { ph: tours, y: (t) => sin(t * TAU) * 2.6, x: (t) => sin(t * TAU * 2) * 1, mq: (t) => [sin(t * TAU - .7) * .8, sin(t * TAU - .9) * .9, -.06 + (t > .5 && t < .86 ? .2 * sin((t - .5) / .36 * PI) : 0)], rire: (t) => (t > .5 && t < .86 ? 1.6 * Math.abs(sin((t - .5) / .36 * PI * 3)) : 0), oeil: (t) => (t > .3 && t < .37 ? 2 : 0) }),
      course: gf(14, 20, { loop: true }, { ph: tours, y: (t) => sin(t * TAU) * 4, vent: 12, orb: 15, mq: (t) => [-2, sin(t * TAU - .8) * 1.2, -.24 + sin(t * TAU) * .14], rire: 1 }),
      attaque: gf(24, 30, { hit: .42, next: 'repos' }, { ph: (t) => t * TAU, x: [[0, 0], [.3, 10, 'o'], [.42, -16, 'i2'], [.52, -15], [1, 0]], y: [[0, 0], [.3, -7, 'o'], [.42, 6, 'i2'], [.55, 5], [.75, -3], [1, 0]], feu: [[0, 1], [.28, .6, 'o'], [.4, 1.35, 'i'], [.55, 1.3], [1, 1]], vent: [[0, 0], [.28, -5, 'o'], [.42, 22, 'i'], [.6, 6], [.75, -4], [1, 0]], lance: [[0, 0], [.28, 1, 'o'], [.46, 1], [.7, 0], [1, 0]], orb: [[0, 18], [.3, 15], [.48, 15], [.62, 27, 'o'], [1, 18]], mq: [[0, [0, 0, -.06]], [.3, [2, 0, .34], 'o'], [.42, [-4, 1, -.4], 'i2'], [.6, [-2, 0, -.2]], [1, [0, 0, -.06]]], rire: [[0, 0], [.3, 0], [.42, 3, 'i'], [.7, 2], [1, 0]], oeil: [[0, 0], [.2, 1.6], [.36, 1], [.44, -.6], [1, 0]] }),
      touche: gf(9, 25, { next: 'repos' }, { ph: (t) => t * TAU, x: [[0, 0], [.25, 7, 'o'], [1, 0]], y: [[0, 0], [.25, -3, 'o'], [1, 0]], feu: [[0, 1], [.2, .34, 'o'], [.6, 1.1], [1, 1]], vent: [[0, 0], [.2, -14, 'o'], [1, 0]], orb: [[0, 18], [.3, 26, 'o'], [1, 18]], mq: [[0, [0, 0, -.06]], [.25, [4, 0, .6], 'o'], [.6, [1, 1, -.2]], [1, [0, 0, -.06]]], oeil: (t) => (t < .5 ? 2 : 0) }),
      mort: gf(16, 20, { hold: true }, { ph: (t) => t * TAU, x: [[0, 0], [.2, 6, 'o'], [1, 8]], y: [[0, 0], [.22, -8, 'o'], [1, -8]], feu: [[0, 1], [.14, 1.5, 'o'], [.4, .5], [.7, .16], [.85, 0], [1, 0]], vent: [[0, 0], [.2, -12], [.5, 0], [1, 0]], orb: [[0, 18], [.2, 26, 'o'], [1, 26]], mq: [[0, [0, 0, 0]], [.22, [0, 0, .7], 'o'], [1, [0, 0, .7]]], oeil: [[0, 0], [.1, -1], [.5, 1.6], [1, 2]], rire: [[0, 2], [.3, 3], [.6, 0], [1, 0]], fall: [[0, 0], [.24, 0], [1, .9, 'l']] }),
    },
  };

  /* ================= le Colosse fendu : taillé par Orvane pour garder sa forge, une enclume entière au poing ================= */
  const FENTE = [[24, -72], [13, -60], [17, -47], [2, -36], [6, -23], [-10, -12], [-13, 2]]; // la fêlure, de l'épaule à la hanche, dans le repère du torse
  function colosse(P, p) {
    const g = p.glow, o = p.open, C = xf(p.x, -48 + p.y, p.lean), A = mul(C, xf(-13 - 1.5 - o * 5, o * 1.5, -o * .15)), B = mul(C, xf(-13 + 1.5 + o * 3, 0, o * .1)); // A : la moitié de la tête, B : celle du dos
    const cad = (M, x, y, fin) => { const q = ap(M, x + 13, y); return os(P, p, q[0], q[1], Math.atan2(M[1], M[0]), fin); }, hal = (u, v) => ap(A, u + 13, v), hbl = (u, v) => ap(B, u + 13, v);
    const joint = (a, b) => { P.line(...a, ...b, null, -.3); P.line(a[0] + (a[0] === b[0] ? 1 : 0), a[1] + 1, b[0], b[1] + 1, null, .12); };
    const membre = (S, H, l1, l2, plie) => { const k = ik(S[0], S[1], H[0], H[1], l1, l2, plie); return { k, a1: Math.atan2(k.y - S[1], k.x - S[0]) - PI / 2, a2: Math.atan2(k.ey - k.y, k.ex - k.x) - PI / 2, m1: [(S[0] + k.x) / 2, (S[1] + k.y) / 2], m2: [(k.x + k.ex) / 2, (k.y + k.ey) / 2] }; };
    const jambe = (H, F, b, f) => {
      const r = F[2] || 0, m = membre(H, [F[0] + sin(r) * 11, F[1] - Math.cos(r) * 11], 19, 19, 1);
      os(P, p, ...m.m1, m.a1, f[0]); let id = bloc(P, [[-10, -13], [11, -13], [12, 4], [8, 12], [-8, 12], [-11, 5]], b - .06, { bv: 2.4 }); fente(P, [[4, -8], [1, -2], [4, 4]]);
      os(P, p, ...m.m2, m.a2, f[1]); id = bloc(P, [[-9, -12], [9, -12], [12, 11], [-12, 11]], b, { bv: 2.4 }); // jambière de bronze
      const j = bloc(P, [[-12, -8], [9, -8], [10, 6], [2, 11], [-12, 8]], b * .8, { m: 'ruBronze', bv: 1.6, cv: .1 }); face(P, j, [[-12, -8], [-4, -8], [-6, 9.6], [-12, 8]], [-.62, -.34], b * .8, 'ruBronze'); face(P, j, [[3, -8], [9, -8], [10, 6], [2, 11]], [.7, .2], b * .8, 'ruBronze'); for (const y of [0, 4]) P.path([[-12, y - 1], [-2, y + 1], [9, y - 2]], null, -.2); bloc(P, [[-12, -8], [-11, -15], [-5, -20], [4, -20], [10, -14], [10, -8], [0, -3]], b * .8 + .02, { m: 'ruBronze', bv: 2.2, cv: .55 }); P.path([[-10, -9], [0, -5], [9, -9]], null, -.2); P.begin().ball(-1, -13, 3, 3).commit('ruTurq', { bias: b, edge: 1 }); 
      os(P, p, F[0], F[1], r, f[2]); id = bloc(P, [[-18, -6], [-12, -12], [-7, -15], [9, -15], [12, -10], [12, 0], [-18, 0]], b, { bv: 2.2 }); face(P, id, [[-18, -6], [-12, -12], [-7, -15], [9, -15], [7, -9], [-9, -7]], [-.2, -.84], b); for (const x of [-12, -6]) P.line(x, -6, x - 1, 0, null, -.26); fente(P, [[5, -8], [3, -4], [6, 0]]);
    };
    const bras = (S, H, b, f, plie) => {
      const m = membre(S, H, 32, 30, plie);
      os(P, p, ...m.m1, m.a1, f[0]); let id = bloc(P, [[-8, -17], [8, -17], [10, 4], [7, 16], [-7, 16], [-10, 4]], b - .06, { bv: 2.4 }); fente(P, [[-4, -9], [-1, -3], [-4, 4], [-2, 10]]);
      os(P, p, ...m.m2, m.a2, f[1]); id = bloc(P, [[-9, -16], [9, -16], [12, 4], [11, 15], [-11, 15], [-12, 4]], b, { bv: 2.6 }); face(P, id, [[12, 4], [11, 15], [5, 13], [5, -14], [9, -16]], [.74, .16], b);
      bloc(P, [[-10, -13], [10, -13], [10.6, -8], [-10.6, -8]], b * .8, { m: 'ruBronze', bv: 1.4 }); bloc(P, [[-12, 6], [12, 6], [12, 12], [-12, 12]], b * .8, { m: 'ruBronze', bv: 1.4 }); rune(P, g * .8 + b, [[-5, -4], [0, -6], [4, -4]], [[0, -6], [0, 3]], [[-4, 0], [4, 0]]); for (const x of [-8, 0, 7]) P.dot(x, 8.4, 'ruBronze', .96 + b);
    };
    const poing = (T, b, f, a) => { os(P, p, ...T, a, f); const id = bloc(P, [[-13, -7], [-9, -12], [9, -12], [13, -6], [13, 7], [8, 13], [-9, 12], [-14, 6]], b, { bv: 3 }); face(P, id, [[-13, -7], [-9, -12], [9, -12], [13, -6], [4, -5]], [-.1, -.84], b); for (const y of [-4, 1.4, 6.8]) { P.line(-13, y, -2, y + .6, null, -.3); P.line(-12, y + 1, -3, y + 1.6, null, .1); } P.line(-2, -5, -2, 9, null, -.2); bloc(P, [[-2, 2], [6, -1], [10, 3], [6, 8], [-1, 8]], b, { bv: 2 }); };

    const SA = hal(-33, -56), SB = hbl(41, -55), hip = (x) => ap(C, x, 1);
    if (p.tr && !p.tr[5]) trainee(P, p.tr, p.mE);
    bras(SA, [p.mE[0] + 4, p.mE[1] - 10], -.18, [[-30, -11, 1.5, .1], [-14, -12, 1.7, .22]], p.plE);       // bras de l'enclume, derrière
    jambe(hip(-13), p.fF, -.16, [[-17, -10, .3, .5], [-22, -11, .1, .56], [-26, 0, 0, .7]]);
    jambe(hip(14), p.fN, 0, [[19, -14, 1.4, .5], [28, -13, 1.5, .56], [26, 0, 0, .7]]);
    { os(P, p, ...ap(C, 0, 0), p.lean, [2, -10, .05, .46]); const id = bloc(P, [[-22, -7], [22, -7], [24, 2], [15, 9], [-14, 9], [-23, 2]], -.1, { bv: 2.4 }); }   // bassin
    // la lumière au fond de la fente, puis le cœur
    if (!p.fall) {
      P.use(C); const w = 4 + o * 9, F = FENTE.map((q, i) => (i ? q : [q[0] - 2, q[1] + 6])), L = F.map((q) => [q[0] - w, q[1]]), R = F.map((q) => [q[0] + w, q[1]]).reverse(); P.begin().poly(L.concat(R), { bevel: 0 }).commit('ruRune', { edge: 0, at: [4, -34], tex: (x, y) => g * (.8 - Math.hypot(x * .8, y) * .0155 + (hash2(x >> 2, y >> 1) - .5) * .06) - .8 });
      if (o > .12) { const r = 3 + o * 6; P.begin().poly([[4, -35 - r * 1.6], [4 + r, -36], [4 + r * .5, -34 + r * 1.3], [4 - r * .6, -34 + r * 1.4], [4 - r, -35]], { bevel: 0 }).commit('ruRune', { edge: 0, glow: g * .85 }); P.begin().ball(4, -35, r * .45, r * .7).commit('ruRune', { edge: 0, glow: g * 1.1 }); }
    }
    // moitié du dos, et son épaulière de bronze
    { cad(B, 22, -34, [38, -22, 1.3, .38]); const D = (x, y) => [x - 22, y + 34], id = bloc(P, FENTE.map((q) => D(...q)).reverse().concat([D(43, -68), D(47, -50), D(38, -24), D(27, 1)]), -.03, { bv: 2.8, cv: .4 });
      face(P, id, [D(24, -72), D(43, -68), D(47, -50), D(40, -58), D(20, -62)], [0, -.84]); face(P, id, [D(47, -50), D(38, -24), D(27, 1), D(20, 0), D(32, -30), D(38, -56)], [.74, .24], .02); fente(P, [D(30, -44), D(25, -38), D(28, -30), D(24, -24)]); joint(D(16, -45), D(44, -38)); joint(D(9, -21), D(35, -17)); joint(D(28, -42), D(26, -19)); joint(D(20, -18), D(19, 1)); P.begin().poly([D(17, -45), D(28, -43), D(26, -20), D(9, -22), D(6, -34)], { bevel: 0 }).shade(.06, [id]); }
    // moitié de la tête : pectoral gravé
    { cad(A, -16, -36, [4, -34, -1.12, .34]); const D = (x, y) => [x + 16, y + 36], id = bloc(P, [D(-36, -50), D(-31, -64), D(-12, -73)].concat(FENTE.map((q) => D(...q)), [D(-21, 0), D(-25, -16), D(-34, -34)]), 0, { bv: 2.8, cv: .4 });
      face(P, id, [D(-36, -50), D(-31, -64), D(-12, -73), D(24, -72), D(14, -62), D(-10, -62), D(-27, -54)], [-.1, -.84]); face(P, id, [D(-34, -34), D(-25, -16), D(-21, 0), D(-15, 0), D(-19, -18), D(-27, -36)], [-.6, .5], -.04);
      joint(D(-35, -42), D(14, -46)); joint(D(-26, -19), D(0, -20)); joint(D(-7, -44), D(-9, -20)); P.begin().poly([D(-34, -41), D(-8, -43), D(-10, -21), D(-27, -20)], { bevel: 0 }).shade(.05, [id]); P.begin().poly([D(-6, -44), D(13, -46), D(0, -36), D(3, -24), D(-8, -20)], { bevel: 0 }).shade(-.05, [id]); fente(P, [D(-20, -20), D(-15, -16), D(-17, -8)]); for (const d of [0, 1]) rune(P, g * (.95 - d * .3), [D(-27 + d, -35), D(-20 + d, -39), D(-13 + d, -35)], [D(-20 + d, -39), D(-20 + d, -23)], [D(-25 + d, -28), D(-15 + d, -28)]); mousse(P, id, [D(-37, -56), D(-30, -66), D(-18, -72), D(-19, -65), D(-25, -61), D(-28, -52), D(-33, -54)]); }
    // les trois agrafes de fer
    [[1, -58, 28, -50, -30, .3], [-9, -40, 16, -27, 30, .06], [-23, -15, 4, -4, 58, .2]].forEach(([x0, y0, x1, y1, X, r], i) => { const a = hal(x0, y0), b = hbl(x1, y1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2; os(P, p, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]), [X, -6 - i, .1 - i * .12, r]);
      P.begin().limb(-l, 0, 1.9, l, 0, 1.9).limb(-l, 0, 2, -l, 3.6, 1.6).limb(l, 0, 2, l, 3.6, 1.6).commit('iron', { bias: .12, shadow: [0, 2, .3] }); P.line(1 - l, -1, l - 1, -1, 'iron', .92); });
    // le pagne : une étoffe qui traîne depuis mille ans
    if (!(p.fall > .3)) { const c = chain(...ap(C, -6, 4), PI / 2 + p.drap, 27 * (1 - p.fall * 2), 5, -p.drap * .6, .1, p.ph, 2).map((q) => [q[0], Math.min(q[1], -2), q[2]]), G = [], R = []; P.use(null); c.forEach((q, i) => { const w = 8 - i * .5, n = q[2] + PI / 2; G.push([q[0] + Math.cos(n) * w, q[1] + sin(n) * w]); R.unshift([q[0] - Math.cos(n) * w, q[1] - sin(n) * w - (i === 5 ? 5 : 0)]); }); P.begin().poly(G.concat([[c[5][0], c[5][1] - 3]], R), { bevel: 1.6, curve: .4 }).commit('ruTurq', { shadow: [1, 1, .24] }); P.path(c.map((q) => [q[0] - 3, q[1]]).slice(0, 5), null, -.16); P.path(c.map((q) => [q[0] + 4, q[1]]).slice(0, 5), null, -.16); const m = c[2]; P.path([[m[0] - 3, m[1] + 4], [m[0], m[1]], [m[0] + 3, m[1] + 4]], 'ruBronze', .8); P.line(m[0], m[1], m[0], m[1] + 7, 'ruBronze', .7);
      P.use(C); bloc(P, [[-24, -6], [24, -6], [24.6, -1], [-24.6, -1]], 0, { m: 'ruBronze', bv: 1.4 }); P.begin().ball(-6, -2, 5.4, 5.4).commit('ruBronze', { shadow: [0, 1, .3] }); P.begin().ball(-6, -2, 2.6, 2.6).commit('ink', { edge: 1 }); }
    // la tête : heaume crénelé comme une porte de ville, barbe tressée taillée dans le bloc
    { const N = hal(-17 + p.hd[0], -74 + p.hd[1]); os(P, p, ...N, p.lean - o * .15 + p.hd[2], [-20, -46, -.3, .3]);
      const meche = (x, y, dx, dy, w, b, c) => { P.begin().lock(x, y, dx, dy, w, c, { bevel: w * .4 }).commit('ruTurq', { bias: b, shadow: [0, 1, .24] }); for (const k of [.3, .52]) P.line(x + dx * k - w * .3, y + dy * k + 1, x + dx * k + w * .3, y + dy * k - 1, null, -.22); };
      meche(9, -6, 6, 20, 8, -.16, 2); meche(3, -2, 3, 27, 9, -.06, 1); meche(-10, -1, -4, 19, 8, .02, -2); meche(-4, 0, -2, 31, 11, .08, -1); bloc(P, [[-10, 14], [-1, 14], [-1.4, 18], [-9.6, 18]], .06, { m: 'ruBronze', bv: 1 }); // la barbe de bronze, verdie
      P.begin().poly([[-11, -20], [-11, -31], [-3, -31], [-3, -27], [2, -27], [3, -32], [12, -30], [12, -18]], { bevel: 1.4 }).commit('ruPierre', { bias: -.3 }); // créneaux du fond
      const id = bloc(P, [[-14, -4], [-15, -14], [-11, -23], [2, -26], [13, -21], [15, -8], [12, 4], [-9, 4]], .02, { bv: 2.6, cv: .35 }); face(P, id, [[13, -21], [15, -8], [12, 4], [9, 2], [9, -19]], [.74, .1]);
      P.begin().poly([[-16, -11], [9, -11], [9, -3], [-4, -2], [-15, -3]], { bevel: 0 }).commit('ink', { only: [id], bias: .04 });
      if (g > .1) { const e = Math.min(1, g); P.stamp(['aab', '.bc'], -14, -8, { a: ['ruRune', .5 * e], b: ['ruRune', .8 * e], c: ['ruRune', e] }); P.stamp(['..aab', 'abcc.', '.aa..'], 0, -9, { a: ['ruRune', .55 * e], b: ['ruRune', .85 * e], c: ['ruRune', e] }); }
      bloc(P, [[-9, -13], [-4, -13], [-3, -3], [-6, 0], [-10, -2]], .04, { m: 'ruBronze', bv: 1.6, sh: [1, 0, .3] }); P.path([[-13, 1.4], [-9, .4], [-4, 1], [2, -.6], [8, 1]], 'ruTurq', .9); P.path([[-14, 2.4], [-9, 1.6], [-4, 2.2], [2, .8], [9, 2.4]], 'ruTurq', .62); P.path([[-9, 3.2], [-4, 3.4], [1, 2.4]], 'ink', .1); // nez, moustache
      bloc(P, [[7, -13], [14, -13], [14, 0], [10, 7], [6, 1]], 0, { m: 'ruBronze', bv: 1.8 }); P.dot(10, -4, 'ruBronze', .98); // jugulaire
      bloc(P, [[-17, -17], [-5, -15], [15, -18], [16, -12], [-4, -9.4], [-17, -11.6]], .04, { m: 'ruBronze', bv: 1.6 }); for (const x of [-13, 2, 11]) P.dot(x, -13.4, 'ruBronze', .98); 
      const t = bloc(P, [[-16, -16], [-18, -33], [-11, -34], [-10, -28], [-6, -28], [-6, -36], [3, -36], [3, -28], [8, -28], [9, -32], [17, -30], [16, -17], [-5, -14.4]], .02, { bv: 2, cv: .2 }); face(P, t, [[10, -28], [17, -30], [16, -17], [9, -16]], [.72, .1]); P.line(-17, -26, 9, -24, null, -.22); P.line(-17, -25, 9, -23, null, .1); P.line(-7, -25, -7, -17, null, -.2); P.line(3, -24, 3, -16, null, -.2); fente(P, [[-1, -35], [-3, -31], [-1, -27]]); mousse(P, t, [[7, -30], [11, -33], [18, -31], [17, -22], [13, -25], [10, -23]]); }
    // bras du dos : poing nu, sous une épaulière de bronze fendue
    if (p.tr && p.tr[5]) trainee(P, p.tr, p.mN);
    bras(SB, p.mN, .02, [[36, -13, 1.3, .16], [46, -13, 1.65, .26]], p.plN); poing(p.mN, .05, [42, -13, -.3, .36], p.aN);
    { os(P, p, ...hbl(43, -58), Math.atan2(B[1], B[0]), [32, -30, .7, .12]); for (const [y, w, b] of [[13, 13, -.14], [6, 16, -.06]]) { bloc(P, [[-w, y - 5], [w, y - 5], [w + 2, y + 3], [w * .5, y + 6], [-w * .5, y + 6], [-w - 2, y + 3]], b, { m: 'ruBronze', bv: 1.8, cv: .5 }); for (const x of [-w + 2, w - 2]) P.dot(x, y + 1, 'ruBronze', .98); }
      const id = bloc(P, [[-19, 4], [-18, -6], [-11, -15], [-2, -19], [8, -17], [16, -10], [19, 1], [17, 7], [6, 5], [-1, 9], [-9, 5]], -.03, { m: 'ruBronze', bv: 2.2, cv: .72 }); for (const [d, v] of [[0, -.24], [1, .16]]) { P.path([[-17, 1 + d], [-9, 1 + d], [-1, 5 + d], [6, 1 + d], [17, 3 + d]], null, v); }
      P.begin().ball(-3, -6, 6.4, 6.4).commit('ruBronze', { shadow: [0, 1, .3], bias: .1 }); P.begin().ball(-3, -6, 4.6, 4.6).commit('ruTurq', { edge: 1, bias: -.12 }); rune(P, g * .9, [[-3, -9], [-3, -3]], [[-5.6, -6], [-3, -9], [-.4, -6]]); for (const x of [-14, 10]) P.dot(x, -3, 'ruBronze', .98); fente(P, [[7, -16], [4, -11], [8, -7]]); mousse(P, id, [[-7, -17], [7, -17], [15, -9], [10, -8], [6, -11], [1, -8], [-3, -12]]); }
    // l'enclume, et les doigts qui la tiennent par la taille
    { os(P, p, p.mE[0], p.mE[1], p.aE, [-44, -18, 0, .04]);
      const id = P.begin().poly([[-31, -12], [-20, -18], [-11, -18], [-11, -20], [24, -20], [25, -9], [14, -6], [10, 0], [11, 6], [20, 10], [20, 18], [-17, 18], [-17, 10], [-8, 6], [-7, 0], [-11, -7], [-21, -8]], { bevel: 2.2 }).commit('iron', { bias: .03, shadow: [0, 1, .3] });
      face(P, id, [[-11, -20], [24, -20], [24, -16], [-11, -16]], [-.2, -.8], .2, 'iron'); face(P, id, [[-31, -12], [-20, -18], [-11, -18], [-11, -14], [-22, -13]], [-.3, -.8], .14, 'iron'); face(P, id, [[-17, 10], [-8, 6], [11, 6], [20, 10], [20, 13], [-17, 13]], [-.1, -.8], .06, 'iron'); P.line(-10, -20, 23, -20, 'iron', .97); P.line(-11, -19, -11, -8, null, -.24); for (const x of [-8, 15]) P.line(x, -19, x + 2, -19, null, -.3);
      rune(P, g * .9, [[2, -13], [10, -13]], [[6, -13], [6, -9]], [[3, -10], [6, -13], [9, -10]]); rune(P, g * .7, [[-13, 15], [-6, 15], [-4, 14], [6, 14], [8, 15], [16, 15]]);
      const h = bloc(P, [[-10, -7], [11, -7], [13, -3], [12, 6], [8, 8], [-8, 8], [-11, 5]], -.02, { bv: 2.2 }); face(P, h, [[-10, -7], [11, -7], [13, -3], [-10, -3]], [-.1, -.84], -.02); for (const x of [-4.6, 1, 6.6]) { P.line(x, -6, x, 7, null, -.32); P.line(x + 1, -5, x + 1, 6, null, .1); } }
    P.use(null); const H = ap(C, 4, -35), E = hal(-22 + p.hd[0], -82 + p.hd[1]);
    return { light: [H[0], H[1], '#4fe8cc', 34 + o * 26, g > .12 ? Math.min(1, g * (.6 + o * .4)) : 0], eye: E, mouth: [E[0] - 2, E[1] + 9], nose: [E[0] - 5, E[1] + 4], chest: H };
  }
  const C0 = { x: 0, y: 0, lean: -.03, open: 0, hd: [0, 0, 0], mE: [-32, -40], aE: -.06, mN: [47, -44], aN: 0, fF: [-20, 0], fN: [21, 0], drap: 0, ph: 0, glow: .86, oeil: 1, fall: 0, plE: 1, plN: -1, tr: 0 }, gc = geste(C0), batC = (t) => .84 + .1 * sin(t * TAU) + .05 * sin(t * TAU * 2 + 1), trem = (t, v, k) => v.map((q, i) => q + (i < 2 ? sin(t * TAU * (2 + i)) * k : 0));
  const HAUT = { x: 4, y: 4, lean: .13, hd: [1, -1, .1], mE: [-16, -172], aE: .34, mN: [52, -52], aN: .2, fF: [-24, 0], glow: 1.1, open: .12, drap: -.1 }, SOL = { x: -14, y: 21, lean: -.3, hd: [-3, 5, -.12], mE: [-70, -18], aE: 0, mN: [48, -70], aN: -.3, fF: [-31, 0], glow: 1.2, open: .2, drap: .3 };
  const BAS = { x: 6, y: 17, lean: -.16, hd: [-2, 6, -.22], mE: [-44, -18], aE: .05, mN: [50, -13], aN: .1, fF: [-24, 0], fN: [46, -12.4, -.8], glow: 1.15, open: 1, drap: .12 };
  /* passe d'une pose à l'autre : [[t, pose, courbe], …] ; chaque champ a sa piste */
  const suite = (n, fps, o, etapes, plus = {}) => { const pistes = {}; for (const c in C0) if (typeof C0[c] !== 'number' || etapes.some((e) => e[1][c] != null)) pistes[c] = etapes.map(([t, q, e]) => [t, q[c] == null ? C0[c] : q[c], e]); for (const c of ['fF', 'fN']) for (const e of pistes[c]) if (e[1].length < 3) e[1] = [e[1][0], e[1][1], 0]; return gc(n, fps, o, Object.assign(pistes, plus)); };
  ACTORS.colosse = {
    pen: [218, 212, 116, 202], light: [-.5, -.7, .55], rim: [1, -1], draw: colosse,
    fight: { front: 60, hit: [40, 70], reach: 80, shadow: [122, 14, 4], chips: ['#e8cc96', '#62f0d2'], cri: [-32, -124] },
    clips: {
      repos: gc(22, 11, { loop: true }, { y: (t) => .9 + .9 * sin(t * TAU), lean: (t) => -.03 + .01 * sin(t * TAU), open: (t) => .05 + .05 * sin(t * TAU), hd: (t) => [0, .9 * sin(t * TAU - .8), .03 * sin(t * TAU - 1)], mE: (t) => [-32, -40 + 1.3 * sin(t * TAU - .7)], mN: (t) => [47, -44 + 1.4 * sin(t * TAU - .9)], ph: (t) => t * TAU, glow: batC }),
      marche: gc(24, 16, { loop: true }, { y: (t) => 3 - Math.abs(sin(t * TAU)) * 3.4, lean: (t) => -.08 + .04 * sin(t * TAU), hd: (t) => [-1, 1.4 * sin(t * TAU * 2 - .9), .02], mE: (t) => [-33 - 7 * sin(t * TAU), -38 - 2 * Math.cos(t * TAU * 2)], aE: (t) => -.06 + .08 * sin(t * TAU - .6), mN: (t) => [44 + 10 * sin(t * TAU), -46 - 2 * Math.cos(t * TAU * 2)], fF: (t) => pas(-19, t * TAU + PI, 12, 10), fN: (t) => pas(19, t * TAU, 12, 10), drap: (t) => .14 * sin(t * TAU - 1), ph: (t) => t * TAU, glow: batC }),
      rugit: suite(30, 16, { hit: .46, next: 'repos' }, [[0, {}], [.3, { y: 7, lean: -.2, hd: [-2, 5, -.24], mE: [-42, -24], mN: [40, -50], glow: .4, drap: .1 }, 'io'], [.46, { y: -1, lean: .15, hd: [2, -3, .3], open: .8, mE: [-66, -98], aE: .34, mN: [74, -112], aN: -.6, plN: 1, glow: 1.3, drap: -.25 }, 'i2'], [.8, { y: -1, lean: .13, hd: [2, -2, .26], open: .7, mE: [-65, -95], aE: .3, mN: [73, -109], aN: -.6, plN: 1, glow: 1.2, drap: -.1 }, 'l'], [1, {}]], { x: (t) => (t > .44 && t < .8 ? sin(t * 150) * .8 : 0), plN: (t) => (t > .38 && t < .88 ? 1 : -1) }),
      attaque: suite(24, 30, { hit: .44, next: 'repos' }, [[0, {}], [.28, { x: 6, y: 5, lean: .12, hd: [1, 1, .1], mE: [-4, -66], aE: .5, mN: [54, -46], glow: 1, drap: -.16 }, 'o'], [.44, { x: -14, y: 11, lean: -.28, hd: [-2, 2, -.1], mE: [-80, -62], aE: -.26, mN: [50, -58], aN: .2, fF: [-31, 0], drap: .3 }, 'i2'], [.62, { x: -12, y: 10, lean: -.24, hd: [-2, 2, -.08], mE: [-75, -57], aE: -.14, mN: [50, -56], fF: [-31, 0], drap: .1 }], [1, {}]], { tr: (t) => (t > .37 && t < .52 ? [-2, -50, -50, -20, 9] : 0) }),
      leve: suite(14, 19, { next: 'tenu' }, [[0, {}], [.3, { y: 11, lean: -.12, hd: [-1, 3, -.1], mE: [-44, -20], aE: -.1, mN: [42, -40], drap: .16 }, 'o'], [.86, { ...HAUT, y: 0, lean: .17 }, 'o'], [1, HAUT]]),
      tenu: gc(6, 14, { loop: true }, { ...HAUT, x: (t) => 4 + .5 * sin(t * TAU * 2), mE: (t) => trem(t, HAUT.mE, 1.1), mN: (t) => trem(t, HAUT.mN, .6), glow: (t) => 1.1 + .1 * sin(t * TAU), ph: (t) => t * TAU }),
      frappe: suite(24, 30, { hit: .16, next: 'repos' }, [[0, HAUT], [.06, { ...HAUT, x: -2, lean: 0, mE: [-46, -140], aE: .2 }, 'i'], [.16, SOL, 'i'], [.24, { ...SOL, y: 16, mE: [-70, -22] }, 'o'], [.3, { ...SOL, y: 19 }], [.52, { ...SOL, y: 18 }], [1, {}]], { tr: (t) => (t > .05 && t < .24 ? [-6, -184, -108, -160, 15] : 0) }),
      frappe2: suite(24, 30, { hit: .16, next: 'repos' }, [[0, { x: 2, y: 5, lean: .06, mN: [64, -78], aN: -.5, mE: [-30, -30], drap: -.2 }], [.07, { x: -2, y: 6, lean: -.1, mN: [32, -66], aN: .1, mE: [-22, -30] }, 'i'], [.16, { x: -18, y: 12, lean: -.3, hd: [-2, 2, -.12], mN: [-70, -46], aN: .5, mE: [-6, -30], aE: .2, fN: [15, 0], glow: 1.15, open: .25, drap: .36 }, 'l'], [.3, { x: -19, y: 12, lean: -.33, hd: [-2, 2, -.14], mN: [-76, -56], aN: .8, mE: [-4, -30], aE: .24, fN: [15, 0], open: .2, drap: -.2 }, 'o'], [.55, { x: -7, y: 8, lean: -.2, mN: [-44, -52], aN: .6, mE: [-10, -30], fN: [15, 0] }], [1, {}]], { tr: (t) => (t > .07 && t < .3 ? [70, -76, 24, -22, 12, 1] : 0) }),
      touche: gc(8, 26, { next: 'repos' }, { x: [[0, 0], [.25, 2.4, 'o'], [1, 0]], lean: [[0, -.03], [.25, .04, 'o'], [1, -.03]], open: [[0, .05], [.25, .3, 'o'], [1, .05]], hd: [[0, [0, 0, 0]], [.3, [1, -1, .12], 'o'], [1, [0, 0, 0]]], glow: [[0, 1.2], [.3, .6], [1, .86]], drap: [[0, 0], [.4, -.14], [1, 0]] }),
      rompt: suite(12, 20, { next: 'aterre' }, [[0, {}], [.28, { x: 8, y: 2, lean: .16, open: .5, hd: [2, -2, .3], mE: [-26, -58], aE: .4, mN: [64, -66], aN: -.4, drap: -.3, glow: 1.3 }, 'o'], [.7, { ...BAS, y: 19, open: 1.2, hd: [-3, 9, -.34] }, 'i2'], [1, BAS]]),
      aterre: gc(14, 11, { loop: true }, { ...BAS, y: (t) => 17 + 1.2 * sin(t * TAU), hd: (t) => [-2, 6 + 1.6 * sin(t * TAU - .7), -.22 + .04 * sin(t * TAU - .7)], open: (t) => 1 + .1 * sin(t * TAU), glow: (t) => 1.08 + .14 * sin(t * TAU), ph: (t) => t * TAU, drap: .12 }),
      releve: suite(10, 20, { next: 'repos' }, [[0, BAS], [.5, { ...BAS, y: 11, open: .4, lean: -.2, fN: [34, -7, -.4] }], [.8, { y: -2, open: 0, lean: .04, hd: [0, -2, .1], drap: -.1 }, 'o'], [1, {}]]),
      mort: suite(36, 18, { hold: true }, [[0, {}], [.1, { x: 5, y: 0, lean: .12, open: .7, hd: [2, -2, .3], mE: [-30, -50], mN: [60, -60], glow: 1.35 }, 'o'], [.28, { ...BAS, y: 18, open: .5, lean: -.14, hd: [-2, 5, -.2], mE: [-44, -18], mN: [6, -30], aN: .6 }, 'i2'], [.46, { ...BAS, y: 18, open: .4, lean: -.2, hd: [-4, 9, -.42], mN: [4, -32], aN: .6, glow: .9 }], [.58, { ...BAS, y: 18, open: .4, lean: -.21, hd: [-4, 10, -.46], mN: [4, -32], aN: .6, glow: .05 }], [1, { ...BAS, y: 18, open: .4, lean: -.21, hd: [-4, 10, -.46], mN: [4, -32], aN: .6, glow: 0 }]], { fall: [[0, 0], [.58, 0], [1, 1.2, 'l']] }),
    },
  };
});
