/* betes-ruines.js : les gardiens de Vaur. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { mat, hash2, clamp, lerp, ik, spline, xf } = RIG, { K, ACTORS } = RIG.CLIPS, TAU = Math.PI * 2;
  mat('gres', '#1a1224', ['#2e2238', '#4a374c', '#6e5460', '#967a74', '#c4a68c', '#ecd4ac'], { amb: .14, dif: .7 });
  mat('mousse', '#0f1a1c', ['#1c2e2c', '#2f4a38', '#4f6e42', '#7f9a52', '#bcc878'], { amb: .24, dif: .56 });
  mat('lueur', '#2a0c14', ['#3a101a', '#7a2416', '#c4501c', '#f58a2c', '#ffc766', '#fff0b0'], { amb: 0, dif: 0 });

  /* ---------- la Sentinelle : des blocs liés de cordes, une lanterne à la place du cœur ---------- */
  /* un bloc taillé à facettes. n : son numéro (sa forme, et son tour de tomber quand la bête se défait) */
  function bloc(P, p, n, x, y, rx, ry, a = 0, b = 0, moss) {
    const f = clamp((p.fall || 0) * 1.9 - n * .05, 0, 1), e = f * f, h = hash2(n, 3), N = 8, r = Math.min(rx, ry), pts = [];
    x += (h - .5) * 44 * e; y = lerp(y, -r * .92 - (n % 3) * 2.6, e); a += (h - .5) * 16 / r * e;
    const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + u * c - v * s, y + u * s + v * c], sq = (v) => Math.sign(v) * Math.abs(v) ** .72;
    for (let i = 0; i < N; i++) { const q = i / N * TAU + .3, k = .9 + hash2(n * 13 + i, 5) * .22; pts.push(at(sq(Math.cos(q)) * rx * k, sq(Math.sin(q)) * ry * k)); }
    const id = P.begin().poly(pts, { bevel: r * .5 }).commit('gres', { shadow: [0, 1, .24], bias: b }), o = { only: [id], relief: true }, mid = (q, k) => [lerp(x, q[0], k), lerp(y, q[1], k)];
    for (let i = 0; i < N; i++) { const A = pts[i], B = pts[(i + 1) % N], mx = (A[0] + B[0]) / 2 - x, my = (A[1] + B[1]) / 2 - y, l = Math.hypot(mx, my) || 1; P.begin().poly([A, B, mid(B, .5), mid(A, .5)], { flat: [mx / l * .8, my / l * .8] }).commit('gres', Object.assign({}, o, { bias: b + (hash2(n, i) - .5) * .1 })); }
    P.begin().poly(pts.map((q) => mid(q, .54)), { flat: [-.18, -.34] }).commit('gres', Object.assign({}, o, { bias: b }));
    if (r > 4.6) { P.path([at(-rx * .34, -ry * .5), at(-rx * .06, -ry * .1), at(-rx * .2, ry * .42)], null, -.17); P.path([at(rx * .3, ry * .1), at(rx * .5, ry * .5)], null, -.12); }
    if (moss) P.begin().poly(spline([at(-rx * 1.1, -ry * 1.2), at(rx * 1.1, -ry * 1.2), at(rx * .9, -ry * .3), at(rx * .5, -ry * .6), at(rx * .16, -ry * .1), at(-rx * .2, -ry * .55), at(-rx * .6, -ry * .2), at(-rx, -ry * .5)], true, 3), { bevel: 0 }).commit('mousse', { only: [id], tex: (u, v) => (hash2(u | 0, v | 0) - .5) * .26 });
    return id;
  }
  function corde(P, A, B, sag) { for (let i = 0; i < 9; i++) { const q = (k) => { const t = k / 9; return [lerp(A[0], B[0], t), lerp(A[1], B[1], t) + Math.sin(t * Math.PI) * sag]; }, a = q(i), b = q(i + 1); P.begin().limb(a[0], a[1], 1, b[0], b[1], 1).commit('wood', { bias: i & 1 ? .34 : .16, edge: 1 }); } }

  function sentinelle(P, p) {
    const cx = p.x || 0, cy = -20 + (p.y || 0), cl = Math.cos(p.lean || 0), sl = Math.sin(p.lean || 0), T = (x, y) => [cx + x * cl - y * sl, cy + x * sl + y * cl], up = !p.fall; // T : repère du torse
    const os = (n, A, B, rx, ry, b) => bloc(P, p, n, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, rx, ry, Math.atan2(B[1] - A[1], B[0] - A[0]), b);
    const jambe = (n, H, F, b) => { const k = ik(H[0], H[1], F[0], F[1] - 4, 8, 8, 1); os(n, H, [k.x, k.y], 6, 5, b); bloc(P, p, n + 1, F[0] - 1.6, F[1] - 4.4, 8, 4.8, 0, b); };
    const bras = (n, S, H, b, moss) => { const k = ik(S[0], S[1], H[0], H[1], 13, 14, -1); os(n, S, [k.x, k.y], 7.4, 5, b); os(n + 1, [k.x, k.y], H, 8.4, 6, b); return Math.atan2(H[1] - k.y, H[0] - k.x); };

    bras(12, T(-10, -21), p.hF, -.2); bloc(P, p, 14, p.hF[0], p.hF[1], 6.4, 6, .3, -.16);         // bras du fond
    jambe(6, T(-5, 3), p.fF, -.16); jambe(8, T(7, 3), p.fN, 0);                                    // jambes
    bloc(P, p, 5, ...T(9, -21), 11, 9.4, .2 + (p.lean || 0), -.06, true);                         // bosse du dos
    bloc(P, p, 4, ...T(1, -1), 10.6, 6.2, 0, -.06); bloc(P, p, 3, ...T(-1, -14), 16, 12.4, p.lean || 0); // bassin, torse
    // le creux et sa lanterne
    const L = up ? T(-5 + (p.sway || 0), -13) : [lerp(T(-5, -13)[0], -9, clamp(p.fall * 1.6, 0, 1)), lerp(T(-5, -13)[1], -4, clamp(p.fall * 1.6, 0, 1) ** 2)], g = p.glow == null ? .9 : p.glow;
    if (up) { P.begin().poly(spline([T(-12, -14), T(-9.4, -20.6), T(-3.4, -22), T(1.6, -18), T(1.8, -10.4), T(-2.6, -6.2), T(-9.6, -7.4)], true, 4), { bevel: 0 }).commit('lueur', { at: L, tex: (x, y) => g - Math.hypot(x, y * .9) * .105 + (hash2(x | 0, y | 0) - .5) * .06 }); P.line(L[0], L[1] - 5, T(-5, -21)[0], T(-5, -21)[1], 'iron', .3); }
    P.begin().ball(L[0], L[1], 2.5, 3.4).commit('hot', { glow: g * .62 }); for (const [d, t] of [[1.6, .8], [.6, .97], [-.4, .97], [-1.4, .8]]) P.dot(L[0] - .5, L[1] + d, 'hot', t * Math.min(1, g * 1.2));
    for (const d of [-2.6, 2]) P.line(L[0] + d, L[1] - 3, L[0] + d, L[1] + 3, 'iron', .35); for (const [d, w] of [[-4, 2], [3.4, 2.6]]) P.begin().limb(L[0] - w, L[1] + d, .9, L[0] + w, L[1] + d, .9).commit('iron', { bias: .16 });
    if (up) { corde(P, T(-15, -6), T(14, -4), 3); corde(P, T(1, -25), T(15, -9), -1.6); }
    // tête sous son casque de mineur, bougie comprise
    const [hx, hy] = T(-14 + p.hd[0], -26 + p.hd[1]); bloc(P, p, 1, hx + 1, hy + 4.4, 5.6, 3, .1, -.1); const nk = bloc(P, p, 0, hx, hy, 7.2, 6, .06, .02);
    if (up) {
      P.begin().poly([[hx - 7, hy - 1.4], [hx + 2.6, hy - 1.8], [hx + 2, hy + 1.6], [hx - 6.4, hy + 1.6]], { bevel: 0 }).commit('ink', { only: [nk], bias: -.2 }); for (const d of [-5.4, -.8]) { P.dot(hx + d, hy + .2, 'g5', .96); P.dot(hx + d + 1, hy + .2, 'g5', .5); }
    }
    { const e = clamp((p.fall || 0) * 1.5, 0, 1) ** 2; P.use(xf(lerp(hx, hx - 15, e), lerp(hy, -2.6, e) - Math.sin(e * Math.PI) * 6, -e * .5 + (p.hd[0] || 0) * .03)); // le casque, lui, roule plus loin
      P.begin().poly(spline([[-7, -2], [-6.2, -6.8], [-.6, -9], [5.2, -7], [6.8, -2]], false, 4), { bevel: 4, curve: .7 }).commit('m0', { shadow: [0, 1, .3] }); P.begin().limb(-8.4, -1.8, 1, 7, -2.2, 1).commit('m0', { shadow: [0, 1, .3] }); P.path([[1, -8], [2.8, -4]], 'm0', .12); P.path([[-3.6, -7.2], [-1, -8]], 'm0', .98);
      P.begin().limb(-4.4, -7.6, 1.1, -4.5, -9, 1).commit('fang'); if (up) { P.dot(-5 + (p.sway || 0) * .4, -12, 'hot', .4); P.dot(-5, -11, 'hot', .8); P.dot(-5, -10.2, 'hot', .99); } P.use(null); }
    // bras de devant, poing et pic brisé
    const S = T(12, -20), w = bras(9, S, p.hN, .02); if (up) { const c = Math.cos(w + 1.2), s = Math.sin(w + 1.2), q = (u, v) => [p.hN[0] + u * c - v * s, p.hN[1] + u * s + v * c]; P.begin().poly(spline([q(-18, 8), q(-9, 1), q(0, -2), q(9, 1), q(18, 8), q(9, 4.6), q(0, 2.8), q(-9, 4.6)], true, 4), { bevel: 1.4 }).commit('iron', { bias: .16, shadow: [0, 1, .2] }); }
    bloc(P, p, 11, p.hN[0], p.hN[1], 7.4, 6.6, w * .3, .04); bloc(P, p, 2, ...S, 9.4, 8, .1 + (p.lean || 0), .04, true);
    return { light: [L[0], L[1], '#ff9a30', 26, g > .2 ? g : 0], eye: [hx - 5, hy], mouth: [hx - 8, hy + 4], chest: T(0, -14), nose: [hx - 8, hy] };
  }

  /* ses gestes */
  const B = { x: 0, y: 0, lean: -.03, hd: [0, 0], hN: [17, -10], hF: [-22, -8], fN: [10, 0], fF: [-9, 0] }, pas = (c, a) => { const q = ((a / TAU) % 1 + 1) % 1; return q < .62 ? [c - 6 + q / .62 * 12, 0] : [c + 6 - (q - .62) / .38 * 12, -Math.sin((q - .62) / .38 * Math.PI) * 5]; }, feu = (a) => .86 + .08 * Math.sin(a * 3) + .05 * Math.sin(a * 5 + 1);
  ACTORS.sentinelle = {
    pen: [176, 132, 90, 118], light: [-.5, -.7, .55], rim: [1, -1], draw: sentinelle,
    fight: { front: 26, hit: [18, 30], reach: 44, shadow: [74, 10, 2], chips: ['#c4a68c', '#6e5460'] },
    clips: {
      repos: { n: 18, fps: 9, loop: true, pose(t) { const a = t * TAU, b = Math.sin(a); return Object.assign({}, B, { y: .5 * b, lean: -.03 + .012 * b, hd: [.3 * Math.cos(a), .7 * Math.sin(a - .8)], hN: [17 + .5 * b, -10 + .9 * b], hF: [-22, -8 + .8 * b], sway: Math.sin(a + 1), glow: feu(a) }); } },
      course: { n: 18, fps: 13, loop: true, pose(t) { const a = t * TAU; return Object.assign({}, B, { y: -Math.abs(Math.sin(a)) * 1.8, lean: -.12 + .05 * Math.sin(a), hd: [-1, Math.sin(a * 2) * .8], hN: [15 - Math.sin(a) * 9, -11 - Math.max(0, Math.cos(a)) * 3], hF: [-20 + Math.sin(a) * 8, -9 - Math.max(0, -Math.cos(a)) * 3], fN: pas(10, a), fF: pas(-9, a + Math.PI), sway: Math.sin(a) * 1.6, glow: feu(a) }); } },
      attaque: { n: 34, fps: 30, hit: .5, next: 'repos', pose(t) { return Object.assign({}, B, { x: K(t, [[0, 0], [.3, 3, 'o'], [.5, -6, 'i2'], [.7, -5], [1, 0]]), y: K(t, [[0, 0], [.3, -1.4, 'o'], [.5, 4, 'i2'], [.72, 3], [1, 0]]), lean: K(t, [[0, -.03], [.3, .2, 'o'], [.4, .22], [.5, -.42, 'i2'], [.72, -.36], [1, -.03]]), hd: K(t, [[0, [0, 0]], [.3, [2, 1]], [.5, [-2, 3], 'i2'], [1, [0, 0]]]), hN: K(t, [[0, [17, -10]], [.14, [24, -24]], [.32, [10, -60], 'o'], [.42, [12, -62]], [.5, [-30, -8], 'i2'], [.72, [-29, -7]], [1, [17, -10]]]), hF: K(t, [[0, [-22, -8]], [.3, [-20, -18]], [.5, [-16, -10]], [1, [-22, -8]]]), sway: K(t, [[0, 0], [.36, 2], [.52, -2.4, 'i'], [.7, 1.4], [1, 0]]), glow: K(t, [[0, .86], [.4, 1.1], [.55, 1.15], [1, .86]]) }); } },
      touche: { n: 10, fps: 24, next: 'repos', pose(t) { return Object.assign({}, B, { x: K(t, [[0, 0], [.2, 3, 'o'], [1, 0]]), lean: K(t, [[0, -.03], [.2, .2, 'o'], [1, -.03]]), hd: K(t, [[0, [0, 0]], [.2, [4, -2], 'o'], [1, [0, 0]]]), hN: K(t, [[0, [17, -10]], [.24, [24, -18], 'o'], [1, [17, -10]]]), hF: K(t, [[0, [-22, -8]], [.24, [-26, -20], 'o'], [1, [-22, -8]]]), sway: K(t, [[0, 0], [.2, 2.4, 'o'], [.6, -1.6], [1, 0]]), glow: t < .3 ? .5 : .86 }); } },
      mort: { n: 30, fps: 18, hold: true, pose(t) { return Object.assign({}, B, { y: K(t, [[0, 0], [.18, -1, 'o'], [1, 2]]), lean: K(t, [[0, 0], [.18, .1, 'o'], [1, -.1]]), fall: Math.max(0, (t - .2) / .8), glow: t < .3 ? 1.1 : K(t, [[.3, 1.1], [.6, .7], [.8, .2], [1, .06]]) }); } },
    },
  };
});
