/* betes-forteresse.js : la garnison de la Forteresse noire. Le Chevalier déchu (une armure vide tenue par un serment), le
   Molosse de fer (un chien de guerre bardé, une braise entre les plaques) et le Capitaine sans nom. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { K, ACTORS } = RIG.CLIPS, { xf, mul, ap, ik, chain, spline, lerp, clamp, noise, mat, SOFTMETAL, NOLINE } = RIG, PI = Math.PI, TAU = PI * 2, H = PI / 2;

  mat('chevFer', '#1a1020', ['#241c33', '#3f364e', '#61586b', '#8d838c', '#c0b3a6', '#f6ead0'], { curve: SOFTMETAL });
  mat('fortToile', '#1e0614', ['#360a20', '#5e1429', '#8c2333', '#b84440', '#dc7a5e'], { amb: .2, dif: .66 });
  mat('molFer', '#06060e', ['#131422', '#272a40', '#434861', '#6a738d', '#a2afc2', '#eaf2f6'], { curve: SOFTMETAL });
  mat('molCuir', '#0c060d', ['#1a0f1a', '#2d1b26', '#482c33', '#6b4442', '#956558'], { amb: .16, dif: .66, spec: .2, pow: 9 });
  mat('capNoir', '#05040c', ['#0a0914', '#141222', '#232038', '#3c385a', '#6c6792', '#c9c6ec'], { curve: SOFTMETAL });
  mat('capOr', '#2a150e', ['#54301a', '#8c5c26', '#c4933c', '#eccb6c', '#fff3bc'], { curve: SOFTMETAL });
  mat('capCape', '#16040f', ['#26061a', '#460b24', '#6c132b', '#961f31', '#c2403c', '#e8785a'], { amb: .12, dif: .7 });

  /* ---------- outils communs ---------- */
  const SEL = [-.3, -.62], OMB = [.25, .7];
  const etincelle = (P, x, y, m, ton, r = .8) => P.begin().ball(x, y, r).commit(m, { edge: 0, glow: ton, flag: NOLINE });
  /* étoffe déchirée : une corde souple par point d'attache, un pli franc entre deux cordes ; elle se pose sur le sol */
  function drap(P, m, pts, o) {
    const n = pts.length, C = pts.map((a, j) => {
      const u = j / (n - 1), c = chain(a[0], a[1], lerp(o.a0, o.a1, u), o.len * o.dents[j % o.dents.length], 7, lerp(o.b0 || 0, o.b1 || 0, u), o.amp, o.ph - j * .7, 3); let sol = 0;
      return c.map((q) => { if (q[1] > -1) { sol += (q[1] + 1) * .3; return [q[0] + sol * (o.a1 < H ? 1 : -1), -1 + (j & 1) * .8]; } return [q[0] + sol, q[1]]; });
    });
    P.use(null).begin();
    for (let j = 0; j < n - 1; j++) {
      const a = C[j], b = C[j + 1], ea = a[7], eb = b[7], ma = a[5], mb = b[5];
      P.poly(a.concat([[(ea[0] * 1.2 + eb[0] * .8) / 2, (ma[1] + mb[1] + ea[1]) / 3]], [...b].reverse()), { flat: PLIS[j % 5] });
    }
    return P.commit(m, { bias: o.bias || 0, edge: o.edge == null ? 2 : o.edge, shadow: o.shadow });
  }
  const PLIS = [[-.34, -.1], [.62, .24], [-.1, .1], [-.5, -.2], [.5, .3]];
  /* épée : la main en [0, 0], la lame vers +x */
  function epee(P, T, L, w, o = {}) {
    const g = o.garde || 3, e = o.pl ? L - o.pl : L, bout = o.pl ? [[e, -w * .5], [e, 0]] : [[e - w * 1.6, -w * .46], [e, 0]], bas = bout.map((q) => [q[0], -q[1]]);
    const cl = -.16 + .22 * Math.abs(T[1]); P.use(T); // une lame dressée resterait terne
    P.begin().limb(-g - 2.6, 0, w * .24, g, 0, w * .24).commit('leather', { bias: -.05 });
    P.begin().poly([[g, -w * .5], ...bout, [g, 0]], { flat: SEL }).commit('m1', { bias: cl }); P.begin().poly([[g, 0], ...[...bas].reverse(), [g, w * .5]], { flat: OMB }).commit('m1', { edge: 0, bias: cl });
    for (const [x, c] of o.breche || []) if (x < e - 3) P.begin().poly([[x - 1.6, c * w * .62], [x, c * w * .12], [x + 1.4, c * w * .62]], { bevel: 0 }).commit('ink', { only: true, bias: -.4 });
  }

  /* ================================ le Chevalier déchu ================================ */
  /* Chaque pièce de l'armure a son repère : rien ne les relie que la lueur du serment. p.c > 0 : le serment cède, elles
     tombent l'une après l'autre à leur place dans SOL. */
  const SOL = { heaume: [-13, -8, -1.7], torse: [2, -7, 1.3], ecu: [17, -7, .9], epee: [-24, -2.4, -3.1], brasF: [-9, -3, .3], avantF: [-14, -2, .1], brasN: [9, -3, 2.9], cuisseF: [-5, -3, 3], cuisseN: [7, -3, .2], greveF: [-10, -4, .1], greveN: [14, -4, 2.8] };
  const ORDRE = { epee: 0, avantF: .02, ecu: .08, brasF: .12, brasN: .16, torse: .2, cuisseF: .2, cuisseN: .24, greveF: .3, greveN: .3, heaume: .36 };
  function chevalier(P, p) {
    const lum = p.l, hx = p.x, hy = -27 + p.y, g = p.g;
    const os = (n, x, y, a) => { const S = SOL[n], u = clamp((p.c - ORDRE[n]) / .55, 0, 1); if (!u) return xf(x, y, a); const v = u * u, r = u > .8 ? Math.sin((u - .8) * 5 * PI) * 1.6 : 0; return xf(lerp(x, S[0], u), lerp(y, S[1], v) - r, lerp(a, S[2], u)); };
    const feu = (a, b, r = 1.2) => { if (lum > .05) P.use(null).begin().limb(a[0], a[1], r * lum + .3, b[0], b[1], r * lum + .3).commit('g4', { glow: Math.min(.6, .16 + .4 * lum), edge: 0 }); };
    const T = xf(hx, hy, p.lean), at = (x, y) => ap(T, x, y);
    // jambes : cuissot, genou vide, grève et soleret
    const jambe = (n, hanche, pied, b) => {
      const k = ik(hanche[0], hanche[1], pied[0], pied[1] - 3, 12.6, 12, 1), a1 = Math.atan2(k.y - hanche[1], k.x - hanche[0]), a2 = Math.atan2(k.ey - k.y, k.ex - k.x);
      if (!p.c) feu([k.x - 1, k.y], [lerp(k.x, k.ex, .3), lerp(k.y, k.ey, .3)], 1.5);
      P.use(os('cuisse' + n, hanche[0], hanche[1], a1)).begin().galbe(0, 0, 4.4, 9.4 - g, 0, 3.4, 'cuisse', -1).commit('chevFer', { bias: b - .06 }); P.line(2, 0, 8, -.6, null, -.16);
      P.use(os('greve' + n, k.x, k.y, a2)).begin().galbe(3 + g, 0, 3.2, 11, 0, 2.4, 'mollet', -1).commit('chevFer', { bias: b - .05 }); P.begin().poly([[-1.4 + g, -2.6], [-.6 + g, 3.4], [1.6 + g, 4.8], [4 + g, 3], [4 + g, -2.4]], { bevel: 1.6 }).commit('chevFer', { bias: b + .02 }); P.line(5, .8, 10, .5, 'rust', .6 + b); P.line(8, -.4, 10, -.6, 'rust', .45 + b);
      P.use(p.c > ORDRE['greve' + n] ? mul(os('greve' + n, k.x, k.y, a2), xf(12, 0, -H)) : xf(pied[0], pied[1])).begin().poly([[2.6, -4], [3, 0], [-6.4, 0], [-6, -1.6], [-2.4, -4.2]], { bevel: 1.6 }).commit('chevFer', { bias: b }); P.line(-3.4, -3, -3, -1, null, -.2);
    };
    const TT = os('torse', hx, hy, p.lean), pan = (...q) => q.map(([x, y]) => ap(TT, x, y));
    drap(P, 'fortToile', pan([-1, -1], [3, -1], [6, -1]), { a0: H - .1 - p.vent, a1: H - .35 - p.vent, len: 17 * (1 - p.c * .4), dents: [.7, 1, .8], amp: .3, ph: p.ph, bias: -.16 });
    jambe('F', at(-2.6, 1), p.fF, -.13);
    // bras de l'épée, de l'autre côté du corps
    const sF = at(-6, -14), mF = [hx + p.hE[0], p.y + p.hE[1]], kF = ik(sF[0], sF[1], mF[0], mF[1], 9.4, 9.4, p.cE), a1 = Math.atan2(kF.y - sF[1], kF.x - sF[0]), a2 = Math.atan2(kF.ey - kF.y, kF.ex - kF.x);
    if (!p.c) feu([kF.x, kF.y], [lerp(kF.x, kF.ex, .5), lerp(kF.y, kF.ey, .5)], 1.3);
    P.use(os('brasF', sF[0], sF[1], a1)).begin().galbe(0, 0, 3.2, 6.4 - g, 0, 2.4).commit('chevFer', { bias: -.12 });
    epee(P, os('epee', kF.ex, kF.ey, p.we), 33, 5, { garde: 2, breche: [[12, -1], [19, 1], [24, -1]] });
    P.begin().limb(2, -4.6, .9, 2, 4.6, .9).commit('rust', { bias: .1 }); P.begin().ball(-4.6, 0, 1.5).commit('rust', { bias: .1 });
    P.use(os('avantF', kF.x, kF.y, a2)).begin().galbe(3.4 + g, 0, 2.5, 8.4, 0, 2.1).commit('chevFer', { bias: -.05 }); P.begin().ball(9.6, 0, 2.6).commit('chevFer');
    jambe('N', at(3, 1), p.fN, 0);
    // le vide sous la cuirasse, puis la cuirasse
    P.use(TT);
    if (lum > .05) P.begin().poly([[-6, -5], [6, -5], [5, 1], [-6, 1]], { bevel: 0 }).commit('g4', { glow: .15 + .3 * lum }); else P.begin().poly([[-6, -5], [6, -5], [5, 1], [-6, 1]], { bevel: 0 }).commit('ink');
    P.begin().poly([[-7, -1.4], [5.6, -1.4], [7.4, 4], [2.4, 5.6], [-1.6, 4.4], [-7.6, 5.6]], { bevel: 1.6, curve: .4 }).commit('chevFer', { bias: -.04 }); P.line(-7, 1.6, 6.4, 1.4, null, -.24);
    P.use(null); drap(P, 'fortToile', pan([-7, -1], [-4.4, -.6], [-1.6, -.6], [.6, -.8]), { a0: H + .16 - p.vent, a1: H - .02 - p.vent, len: 19 * (1 - p.c * .45), dents: [.72, 1, .8, .94], amp: .24, ph: p.ph + .8, shadow: [1, 1, .2] });
    P.use(TT).begin().limb(-7, -1.4, 1.2, 5.6, -1.4, 1.2).commit('leather'); P.dot(-5, -2, 'capOr', .8); P.dot(-4, -2, 'capOr', .5);
    const cu = P.begin().poly(spline([[-6.4, -4 - g], [-8.8, -9 - g], [-7.4, -15 - g], [-2, -17 - g], [5, -16 - g], [7.4, -10 - g], [5.4, -4 - g], [-1, -3 - g]], true, 4), { bevel: 3, curve: .55 }).commit('chevFer', { tex: (x, y) => (noise(x * .35, y * .35) > .62 ? -.12 : 0) });
    P.begin(1).ball(4.4, -6 - g, 4.4, 4).ball(-5, -14.4 - g, 3, 2.2).ball(-6, -4.6 - g, 3, 1.6).commit('rust', { only: [cu], bias: .04 }); P.path([[-3.4, -16 - g], [-4.6, -10 - g], [-3.4, -4 - g]], null, -.14);
    P.begin().poly([[-6.6, -11 - g], [-2.6, -9.4 - g], [1, -10.2 - g], [-1.6, -8 - g], [-4.6, -7.6 - g]], { bevel: 0 }).commit('ink', { only: [cu], bias: -.5 }); // la blessure qui l'a tué : on voit le serment au travers
    if (lum > .05) { P.path([[-4.6, -9.4 - g], [-2.6, -8.6 - g], [-1.4, -8.8 - g]], 'g4', .2 + .6 * lum); P.path([[-6, -11 - g], [-8, -13 - g]], 'g4', .1 + .3 * lum); }
    // col vide et heaume
    const nq = at(-1, -17 - g), hq = at(-1.6 + p.hd[0], -18.4 - g * 2.4 + p.hd[1]); if (!p.c) feu(nq, hq, 2.6);
    P.use(TT).begin().poly([[-5.4, -18 - g], [3.4, -17.6 - g], [5, -14.6 - g], [-6, -14.8 - g]], { bevel: 1.2 }).commit('chevFer', { bias: .04 });
    P.use(os('heaume', hq[0], hq[1], p.lean + p.tete));
    { const q = p.ph, c = chain(4, -11, -.7 + p.pl, 15, 6, 1.7, .34, q, 3); P.begin(); for (let i = 1; i < c.length; i++) P.limb(c[i - 1][0], c[i - 1][1], 2.2 - i * .18, c[i][0], c[i][1], 1.9 - i * .22); for (const i of [2, 4, 6]) P.lock(c[i][0], c[i][1], Math.cos(c[i][2] + .8) * 6, Math.sin(c[i][2] + .8) * 6, 2.6); P.commit('fortToile', { bias: .02 }); } // plumet mité
    const he = P.begin().poly([[-6, .4], [-7.6, -5.6], [-6.4, -11.4], [-2.6, -13.6], [2.6, -13], [5.4, -10], [5.6, -4], [4.4, .6], [-1, 2]], { bevel: 2.6, curve: .5 }).commit('chevFer', { bias: -.03, shadow: [0, 1, .2] });
    P.begin(1).ball(3.8, -2.4, 3.6, 3.4).ball(-5.4, 0, 2.6, 1.6).ball(0, -13, 3, 1.6).commit('rust', { only: [he], bias: .04 }); P.path([[-7, -4.2], [-3, -5], [5, -4.6]], null, -.2); P.path([[.4, -13], [2, -10.4], [.8, -9]], null, -.3); P.line(1, -12.6, 2.8, -10.8, null, .2);
    P.line(-2.8, -13.4, -4, 0, 'capOr', .4, { on: true }); P.begin().poly([[-8, -9], [2.4, -9], [2, -6.4], [-8, -5.6]], { bevel: 0 }).commit('ink', { edge: 0, bias: -.4 }); for (const x of [-5, -3, -1]) P.dot(x, -2.6, 'ink', .1);
    if (lum > .05) { P.line(-7, -7, 1, -7, 'g4', .22 * lum); P.stamp(['ab..a', 'aa...'], -7, -8, { a: ['g4', .1 + .4 * lum], b: ['g4', .3 + .65 * lum] }); }
    // épaulière et écu fendu, de notre côté
    const sN = at(5.4, -14 - g), mN = [hx + p.hB[0], p.y + p.hB[1]], kN = ik(sN[0], sN[1], mN[0], mN[1], 8.6, 8.6, -1), b1 = Math.atan2(kN.y - sN[1], kN.x - sN[0]);
    if (!p.c) feu([kN.x, kN.y], [kN.ex, kN.ey], 1.4);
    P.use(os('brasN', sN[0], sN[1], b1)).begin().galbe(1, 0, 3.2, 6.6, 0, 2.6).commit('chevFer'); P.begin().ball(.4, 0, 4.4, 4.8).commit('chevFer', { bias: .06, shadow: [0, 1, .2] }); P.path([[2.4, -4], [3.4, 0], [2.4, 4]], null, -.24); P.begin().ball(2.6, 2, 2.4, 2.6).commit('rust', { only: true, bias: .04 });
    P.use(os('ecu', kN.ex, kN.ey, p.ae));
    const E = [[-7.4, -10], [-2.6, -11.4], [-1, -5.4], [-1.8, -2.4], [1, -6.4], [2, -11.2], [7, -9.6], [7.2, -1], [4.4, 7], [0, 12], [-5, 6.4], [-7.4, -1]];
    const bo = P.begin().poly(E, { bevel: 1.6, curve: .5 }).commit('chevFer', { shadow: [1, 1, .25] });
    P.begin().poly(E.map(([x, y]) => [x * .74, y * .76 + .2]), { bevel: 1, curve: .7 }).commit('fortToile', { only: [bo], relief: true, bias: .04 });
    P.path([[-5, 1], [0, -2.4], [5, 1]], 'capOr', .62, { on: true }); P.path([[-5, 2], [0, -1.4], [5, 2]], 'capOr', .34, { on: true }); P.path([[-1.4, -3], [0, 1], [-1, 4], [.6, 8]], 'ink', .1); P.path([[-.4, -2], [1, 1], [0, 4]], null, .2);
    for (const [x, y] of [[-6, -8.4], [5.8, -8], [5.8, -1], [-6, -1], [0, 10]]) P.dot(x, y, 'chevFer', .95);
    P.use(null);
    if (p.c > .3 && p.c < 1.02) for (let i = 0; i < 5; i++) { const u = clamp((p.c - .3) * 1.5 - i * .07, 0, 1); if (u > 0 && u < .9) etincelle(P, hx - 6 + i * 3.4 + Math.sin(u * 6 + i) * 2, -14 - u * (26 + i * 4), 'g4', .55 - u * .4, 1.5 - u * .8); } // le serment s'en va
    return { eye: ap(xf(hq[0], hq[1], p.lean + p.tete), -7, -7), mouth: at(-8, -20), nose: at(-9, -24), chest: at(-4, -10), light: lum > .3 ? [hx - 4, hy - 20, '#b06bff', 22, .22 * lum] : null };
  }
  const C0 = { x: 0, y: 0, lean: 0, tete: 0, hd: [0, 0], fN: [5, 0], fF: [-5, 0], hE: [-15, -34], cE: 1, we: -H - .1, hB: [7, -26], ae: 0, g: 0, l: 1, c: 0, ph: 0, vent: 0, pl: 0 };
  const geste = (base) => (n, fps, o, f) => Object.assign({ n, fps, pose: (t) => Object.assign({}, base, f(t)) }, o), cg = geste(C0);
  ACTORS.chevalier = {
    pen: [130, 96, 72, 86], light: [-.5, -.7, .55], rim: [1, -1], draw: chevalier,
    fight: { front: 16, hit: [4, 32], reach: 38, shadow: [40, 8, 1], chips: ['#b8967c', '#8f5cf0'] },
    clips: {
      repos: cg(16, 11, { loop: true }, (t) => { const a = t * TAU, s = Math.sin(a); return { y: .4 + .4 * s, g: .35 + .35 * Math.sin(a - .6), l: .85 + .15 * Math.sin(a * 2), hE: [-15, -34 - .7 * Math.sin(a - .8)], hB: [7, -26 + .4 * s], ph: a, vent: .04 * s, tete: .02 * Math.sin(a - 1) }; }),
      course: cg(12, 16, { loop: true }, (t) => {
        const a = t * TAU, f = (q) => { q = ((q % 1) + 1) % 1; return q < .5 ? [-10 + q * 40, 0] : [10 - (q - .5) * 40, -Math.sin((q - .5) * TAU) * 7]; };
        return { y: -.6 - 1.6 * Math.abs(Math.sin(a + .4)), lean: -.12, fN: f(t), fF: f(t + .5), hE: [-17 + Math.sin(a), -32 + Math.sin(a * 2)], we: -H + .22 + .05 * Math.sin(a * 2 - 1), hB: [5 - 2 * Math.sin(a), -27 + Math.sin(a * 2)], ae: -.12 + .06 * Math.sin(a), ph: a * 2, vent: .5, pl: .5, g: .4 + .4 * Math.sin(a * 2) };
      }),
      attaque: cg(24, 30, { hit: .4, next: 'repos' }, (t) => ({
        x: K(t, [[0, 0], [.26, 4, 'o'], [.4, -12, 'i2'], [.62, -12], [1, 0]]), y: K(t, [[0, 0], [.26, 1.4], [.4, 3.6, 'i2'], [.62, 3], [1, 0]]), lean: K(t, [[0, 0], [.26, .16, 'o'], [.4, -.26, 'i2'], [.62, -.2], [1, 0]]),
        hE: K(t, [[0, C0.hE], [.24, [0, -52], 'o'], [.31, [1, -53]], [.4, [-20, -36], 'i2'], [.5, [-19, -27], 'o'], [.64, [-19, -27]], [.86, [-13, -34]], [1, C0.hE]]), we: K(t, [[0, C0.we], [.24, -.5, 'o'], [.31, -.42], [.4, -3.1, 'i'], [.5, -3.75, 'o'], [.64, -3.7], [.86, -1.45], [1, C0.we]]), cE: t > .1 && t < .36 ? -1 : 1,
        fF: K(t, [[0, C0.fF], [.26, [-6, -2]], [.38, [-21, 0], 'i2'], [.66, [-21, 0]], [.8, [-12, -3]], [1, C0.fF]]), hB: K(t, [[0, C0.hB], [.24, [2, -30], 'o'], [.42, [12, -26], 'i2'], [.66, [11, -26]], [1, C0.hB]]), ae: K(t, [[0, 0], [.24, -.2], [.44, .4], [1, 0]]),
        ph: t * 9, vent: K(t, [[0, 0], [.26, -.2], [.46, .7, 'o'], [1, 0]]), pl: K(t, [[0, 0], [.26, .3], [.34, .2], [.5, -1, 'o'], [.7, .5], [1, 0]]), g: K(t, [[0, .3], [.4, 0], [.48, 1.4, 'o'], [.7, .3]]), l: K(t, [[0, .9], [.3, 1.3], [.5, 1], [1, .9]]), tete: K(t, [[0, 0], [.4, .16], [1, 0]]),
      })),
      touche: cg(10, 26, { next: 'repos' }, (t) => ({ x: K(t, [[0, 0], [.25, 5, 'o'], [1, 0]]), lean: K(t, [[0, 0], [.25, .2, 'o'], [1, 0]]), g: K(t, [[0, 0], [.2, 2.4, 'o'], [.5, 1.6], [.75, 0, 'i2'], [1, .3]]), l: K(t, [[0, 1], [.2, .3, 'o'], [.7, 1.2], [1, .9]]), hB: K(t, [[0, C0.hB], [.22, [1, -31], 'o'], [1, C0.hB]]), ae: K(t, [[0, 0], [.22, -.34, 'o'], [1, 0]]), hE: K(t, [[0, C0.hE], [.25, [-15, -37], 'o'], [1, C0.hE]]), we: K(t, [[0, C0.we], [.25, -2.1, 'o'], [1, C0.we]]), tete: K(t, [[0, 0], [.2, .3, 'o'], [1, 0]]), pl: K(t, [[0, 0], [.35, -.8], [1, 0]]), ph: t * 6 })),
      mort: cg(20, 22, { hold: true }, (t) => ({ x: K(t, [[0, 0], [.2, 4, 'o'], [1, 4]]), y: K(t, [[0, 0], [.2, -.6], [.36, 5, 'i2'], [1, 5]]), lean: K(t, [[0, 0], [.2, .16, 'o'], [.38, -.06]]), g: K(t, [[0, 0], [.2, 2.4, 'o'], [.4, 2]]), l: K(t, [[0, 1], [.14, 1.5], [.4, 0, 'i2']]), c: K(t, [[0, 0], [.3, 0], [.94, 1, 'l']]), tete: K(t, [[0, 0], [.2, .3, 'o'], [.4, -.2]]), hE: K(t, [[0, C0.hE], [.3, [-13, -38], 'o'], [.4, [-14, -34]]]), hB: [8, -24], ph: t * 5 })),
    },
  };

  /* ================================ le Molosse de fer ================================ */
  function molosse(P, p) {
    const X = p.x, Y = -19 + p.y, T = xf(X, Y, p.pitch), at = (x, y) => ap(T, x, y), br = p.br;
    const patte = (hanche, pied, l1, l2, s, b, av) => {
      const k = ik(hanche[0], hanche[1], pied[0], pied[1] - 2.6, l1, l2, s); P.use(null);
      P.begin(2).limb(hanche[0], hanche[1], av ? 5.4 : 5.8, k.x, k.y, 3.8).limb(k.x, k.y, 3.6, k.ex, k.ey, 2.9).commit('molCuir', { bias: b });
      P.begin().limb(k.x, k.y, 3.7, lerp(k.x, k.ex, .75), lerp(k.y, k.ey, .75), 3).commit('molFer', { bias: b + .02 }); P.begin().lock(k.x + (av ? 1 : 2), k.y, av ? 4 : 5, -2.4, 3.4).commit('molFer', { bias: b + .12 });
      P.begin(1).ball(pied[0] - 1, pied[1] - 2.2, 4.8, 2.6).commit('molCuir', { bias: b + .06 }); for (const d of [-5, -3, -1]) P.begin().lock(pied[0] + d, pied[1] - 2, -1.6, 2, 1.8).commit('claw', { bias: b + .2 });
    };
    // la chaîne brisée : elle part du harnais, traîne au sol et fouette en retard
    const c0 = at(17, -9), CH = chain(c0[0], c0[1], p.ch.a, p.ch.l || 34, 10, p.ch.b, p.ch.amp, p.ch.ph, 4); let s = 0;
    for (const q of CH) if (q[1] > -2) { s += (q[1] + 2) * .25; q[1] = -2; q[0] += s; }
    patte(at(-6, 3), p.fF, 9, 8.6, -1, -.2, 1); patte(at(13, 2), p.bF, 9, 9, 1, -.2, 0);
    P.use(null); for (let i = 1; i < CH.length; i++) { const a = CH[i - 1], b = CH[i], an = Math.atan2(b[1] - a[1], b[0] - a[0]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (i & 1) { P.begin().ball(mx, my, 3.1, 2.2, an).commit('molFer', { bias: .2 }); P.dot(mx, my, 'ink', .1); } else P.begin().limb(a[0], a[1], .8, b[0], b[1], .8).commit('molFer', { bias: .34 }); }
    // corps : poitrail énorme, reins étroits
    P.use(T); P.begin(5).ball(-7, 0, 12.5, 11).ball(12, 1, 8.6, 8).limb(-6, 2, 8, 12, 1.4, 6).commit('molCuir');
    // les plaques, de la croupe au garrot, la braise dans les fentes
    const pl = [[15, .5, 8, 9.6, .3], [7.6, -1.4, 7.6, 10.4, .12], [-.4, -2.4, 8, 11.6, 0], [-9, -2.4, 8.6, 12.4, -.14]];
    pl.forEach(([x, y, w, h, a], i) => {
      P.use(mul(T, xf(x, y, a))); P.begin().poly([[-w * .5 - 1, -h + 1], [w * .6 + 1.4, -h + 2.2], [w * .74 + 1.4, -1], [w * .5 + 1, h * .46], [-w * .56 - 1.2, h * .56]], { bevel: 0 }).commit('hot', { glow: clamp(.16 + br * .42 + (i & 1 ? .08 : 0), 0, .74), edge: 1 });
      const q = P.begin().poly([[-w * .56, -h], [0, -h - 1], [w * .6, -h + 1.4], [w * .72, -2], [w * .46, h * .34], [0, h * .52], [-w * .6, h * .42], [-w * .7, -2]], { bevel: 2.2, curve: .6 }).commit('molFer', { edge: 1, bias: -.09, tex: (u, v) => (noise(u * .3 + i * 7, v * .3) > .68 ? -.08 : 0) });
      P.dot(-w * .3, h * .16, 'molFer', .96); P.dot(w * .3, h * .1, 'molFer', .8); P.dot(-w * .3, h * .16 + 1, null, -.3); if (i === 2) P.path([[-1, -5], [1, -2], [0, 1]], null, -.26);
      P.begin().lock(-1, -h + 1.4, 1.6 + (3 - i) * .8, -7 - (i === 3 ? 2.4 : i === 2 ? 1.4 : 0), 4.6, .6).commit('molFer', { bias: .1 });
    });
    patte(at(14, 3), p.bN, 9.4, 9, 1, 0, 0);
    P.use(mul(T, xf(14, 2, .1))).begin().poly([[-5.6, -5], [0, -7.4], [6.4, -5.4], [7.4, 1], [4.6, 8.4], [-1, 6.4], [-6.4, 3]], { bevel: 1.8, curve: .3 }).commit('molFer', { bias: -.1, shadow: [0, 1, .24] }); P.path([[-5.6, -1], [0, .6], [7, -2]], null, -.3); P.path([[-5.6, 0], [0, 1.6], [7, -1]], null, .16); P.path([[-5, 3.6], [0, 4.8], [6, 3]], null, -.3); P.dot(-3, -3, 'molFer', .96); P.dot(3, -3.4, 'molFer', .8); P.dot(1, 3, 'molFer', .8); // cuissard
    patte(at(-7, 4), p.fN, 9.4, 8.6, -1, 0, 1);
        // tête : un bloc de fer, une grille devant la gueule
    const N = at(-17 + p.cou[0], -4 + p.cou[1]); P.use(null).begin(3).limb(...at(-9, -2), 9.4, N[0] + 1, N[1], 7).commit('molCuir', { bias: -.06 });
    P.use(mul(T, xf(-7.6, 1.6, -.1))); // épaulière à deux lames, l'éperon dessus
    P.begin().poly([[-7, 1], [6.6, 0], [6.4, 7], [2, 10.6], [-3.4, 10.4], [-7, 6]], { bevel: 2, curve: .5 }).commit('molFer', { bias: -.04, shadow: [1, 1, .2] });
    P.begin().poly([[-7.4, -7], [-1, -10.4], [6, -8], [8, -1], [5.6, 3.6], [0, 5.4], [-6, 4], [-8.4, -1]], { bevel: 2.4, curve: .7 }).commit('molFer', { bias: -.05, shadow: [0, 1, .24] });
    P.path([[-6, 2.4], [0, 3.8], [5, 2]], 'hot', clamp(.1 + br * .4, 0, .7)); P.begin().lock(0, -4, 6.4, -5, 5, .6).commit('molFer', { bias: .14 }); P.dot(-4, -4, 'molFer', .98); P.dot(-4, 0, 'molFer', .8); P.path([[-2, 0], [0, 1], [1, 3]], null, -.26);
    P.use(null);
    { const a = at(-13, -11), b = at(-15, 7); P.begin().limb(a[0], a[1], 2.6, b[0], b[1], 2.8).commit('molFer', { bias: -.08 }); for (const u of [.1, .42, .74]) P.begin().lock(lerp(a[0], b[0], u) - 1, lerp(a[1], b[1], u), -5, -2.6 + u * 4, 3.4).commit('molFer', { bias: .16 }); }
    const G = xf(N[0], N[1], p.tete, 1.14); P.use(G);
    P.begin().poly([[2, -6], [4.6, -12.6], [6, -5]], { bevel: 1.4 }).commit('molCuir', { bias: -.14 });
    P.begin(2).ball(0, 0, 7.4, 7).ball(1, 3.4, 6, 4.6).commit('molCuir');
    const J = p.gueule * 3.4; P.begin(1).poly([[-3, 1 + J * .4], [-11, 3 + J], [-12, 6 + J], [-3, 8 + J * .6], [2, 6]], { bevel: 2 }).commit('molCuir', { bias: -.06 });
    P.begin().poly([[-3, -1], [-12, 0], [-12.4, 5 + J], [-3, 6 + J * .5]], { bevel: 0 }).commit('hot', { glow: clamp(.08 + br * .42, 0, .7), edge: 1 }); for (const x of [-10.6, -7.6]) { P.begin().lock(x, .6, .2, 3.6, 2).commit('fang', { edge: 0 }); P.begin().lock(x + 1.4, 5 + J, -.2, -3, 1.8).commit('fang', { edge: 0 }); }
    P.begin(1.4).poly([[-1, -5], [-11.6, -3.4], [-13.4, -1], [-12.6, 1], [-2, 1.6]], { bevel: 2 }).commit('molCuir', { bias: .08 }); P.begin().ball(-12.4, -2.2, 1.8, 1.5).commit('nose');
    for (const [a, b, c, d] of [[-14.2, -2, -14, 7], [-10.6, -2, -10.4, 8], [-6.8, -1.4, -6.8, 8], [-14.4, -2, -6, -1.2], [-14.6, 2.4, -1, 1.8], [-14, 7.4, 1, 6.6]]) P.line(a, b + (b > 5 ? J * .8 : b > 1 ? J * .3 : 0), c, d + (d > 5 ? J * .8 : d > 1 ? J * .3 : 0), 'molFer', a < -14 ? .84 : .66); // la muselière
    P.begin().limb(-1, 5 + J * .4, 1.1, 5, -4, 1.1).commit('leather', { bias: -.26 });
    P.begin().poly([[-8.6, -3.8], [-4, -7.6], [2, -8.4], [6, -5], [4, -2.6], [-3, -2.8]], { bevel: 1.8, curve: .5 }).commit('molFer', { bias: .08 }); P.begin().lock(-2, -7, -3, -5, 3.6, -.6).commit('molFer', { bias: .16 }); P.dot(1, -5.6, 'molFer', .98);
    P.begin().poly([[2.6, -5], [7.4, -13], [8.6, -4]], { bevel: 1.4 }).commit('molCuir', { bias: .06 });
    if (p.oeil) { P.stamp(['kkkkk', 'kabbk', '.kkk.'], -8, -4.6, { k: ['ink', .1], a: ['hot', .97], b: ['hot', .6] }); } else P.path([[-7, -2], [-3, -2]], 'ink', .1);
    P.use(null); if (br > .05) for (let i = 0; i < 4; i++) { const u = (p.fum + i * .27) % 1, q = at([11, 3, -5, 7][i], -11); etincelle(P, q[0] + u * 9 + Math.sin(u * 7 + i) * 2, q[1] - 2 - u * 13, 'hot', .8 - u * .75, 1.1 - u * .6); }
    return { eye: ap(G, -6, -2.4), mouth: ap(G, -13, 3), nose: ap(G, -13, -2), chest: at(-6, 0), light: br > .2 ? [X - 4, Y, '#ff7a30', 24, .24 * br] : null };
  }
  const M0 = { x: 0, y: 0, pitch: 0, cou: [0, 0], tete: 0, gueule: .1, br: .5, oeil: 1, fum: 0, fN: [-11, 0], fF: [-3, -.8], bN: [17, 0], bF: [9.6, -.8], ch: { a: .5, b: .9, amp: .2, ph: 0 } }, mg = geste(M0), cha = (a, b, amp, ph) => ({ a, b, amp, ph });
  ACTORS.molosse = {
    pen: [160, 84, 80, 74], light: [-.5, -.7, .55], rim: [1, -1], draw: molosse,
    fight: { front: 32, hit: [18, 20], reach: 46, shadow: [62, 9, 3], chips: ['#6a738d', '#ff9a30'] },
    clips: {
      repos: mg(16, 12, { loop: true }, (t) => { const a = t * TAU, s = Math.sin(a); return { y: .5 + .6 * s, cou: [-.6 * Math.sin(a - .7), .8 * Math.sin(a - .9)], tete: .05 * Math.sin(a - 1.2), gueule: .15 + .25 * Math.max(0, Math.sin(a * 2)), br: .5 + .28 * Math.sin(a - .4), fum: t, ch: cha(.5, .9, .14, a) }; }),
      course: mg(10, 16, { loop: true }, (t) => {
        const a = t * TAU, f = (c, q, l, h) => [c - Math.cos(q) * l, -Math.max(0, Math.sin(q)) * h];
        return { y: -1 - 2.4 * Math.sin(a + .5), pitch: .13 * Math.sin(a - .3), cou: [-2, 1.6 * Math.sin(a - .6)], tete: -.08 + .1 * Math.sin(a - .9), gueule: .5 + .4 * Math.sin(a), br: .75 + .2 * Math.sin(a), fum: t, fN: f(-10, a, 9, 6), fF: f(-6, a + .5, 9, 6), bN: f(15, a + PI + .3, 9, 6), bF: f(11, a + PI + .8, 9, 6), ch: cha(-.1 + .45 * Math.sin(a - 1.2), .4, .6, a * 1 - 1) };
      }),
      attaque: mg(24, 30, { hit: .4, next: 'repos' }, (t) => ({
        x: K(t, [[0, 0], [.27, 6, 'o'], [.4, -10, 'i2'], [.52, -8], [1, 0]]), y: K(t, [[0, .5], [.27, 3, 'o'], [.35, -4, 'o'], [.42, 1.6, 'i2'], [.56, 0], [1, .5]]), pitch: K(t, [[0, 0], [.27, -.12, 'o'], [.35, .2, 'o'], [.43, -.1, 'i2'], [.6, -.04], [1, 0]]),
        cou: K(t, [[0, [0, 0]], [.27, [4, 4], 'o'], [.36, [-3, -5]], [.41, [-6, 1], 'i2'], [.6, [-3, 2]], [1, [0, 0]]]), tete: K(t, [[0, 0], [.27, -.16, 'o'], [.36, .5, 'o'], [.42, -.34, 'i2'], [.62, -.1], [1, 0]]), gueule: K(t, [[0, .2], [.27, 0], [.36, 1.5, 'o'], [.42, 0, 'i2'], [.62, .5], [1, .2]]), br: K(t, [[0, .5], [.27, 1, 'o'], [.44, 1.3], [1, .5]]), fum: t * 1.6,
        fN: K(t, [[0, M0.fN], [.27, [-9, 0]], [.36, [-22, -8], 'o'], [.42, [-20, 0], 'i2'], [.72, [-20, 0]], [.86, [-14, -2]], [1, M0.fN]]), fF: K(t, [[0, M0.fF], [.27, [-2, -.8]], [.36, [-15, -9], 'o'], [.42, [-12, -.8], 'i2'], [.7, [-12, -.8]], [.84, [-6, -2.4]], [1, M0.fF]]), bN: K(t, [[0, M0.bN], [.27, [15, 0]], [.38, [17, -2]], [.44, [10, 0], 'i2'], [.7, [10, 0]], [1, M0.bN]]),
        ch: cha(K(t, [[0, .5], [.3, .9, 'o'], [.44, .1], [.56, -1.5, 'o'], [.68, -1], [.84, .7, 'i2'], [1, .5]]), K(t, [[0, .9], [.3, .4], [.46, .7], [.58, -1.9, 'o'], [.72, .2], [1, .9]]), .3, t * 8),
      })),
      touche: mg(10, 26, { next: 'repos' }, (t) => ({ x: K(t, [[0, 0], [.22, 4.4, 'o'], [1, 0]]), y: K(t, [[0, .5], [.22, 2, 'o'], [1, .5]]), pitch: K(t, [[0, 0], [.22, .1, 'o'], [1, 0]]), cou: K(t, [[0, [0, 0]], [.22, [5, -3], 'o'], [1, [0, 0]]]), tete: K(t, [[0, 0], [.22, .5, 'o'], [1, 0]]), gueule: K(t, [[0, 0], [.2, 1, 'o'], [1, .2]]), br: K(t, [[0, .5], [.2, 1.4, 'o'], [1, .5]]), oeil: t > .5, fum: t, ch: cha(K(t, [[0, .5], [.36, -.7, 'o'], [1, .5]]), K(t, [[0, .9], [.4, -.4], [1, .9]]), .3, t * 6) })),
      mort: mg(20, 22, { hold: true }, (t) => ({
        x: K(t, [[0, 0], [.24, 5, 'o'], [1, 6]]), y: K(t, [[0, .5], [.2, -2, 'o'], [.44, 5, 'i2'], [.52, 4], [.72, 6.4, 'i2'], [.8, 5.4, 'o'], [.9, 6.2]]), pitch: K(t, [[0, 0], [.2, .22, 'o'], [.46, -.16, 'i2'], [.74, 0], [1, .02]]), cou: K(t, [[0, [0, 0]], [.2, [4, -6], 'o'], [.5, [-3, 6], 'i2'], [.74, [-4, 5]], [1, [-4, 5]]]), tete: K(t, [[0, 0], [.2, .7, 'o'], [.5, -.3, 'i2'], [.78, .06], [1, .04]]), gueule: K(t, [[0, .2], [.2, 1.3, 'o'], [.6, .4], [1, .1]]),
        br: K(t, [[0, .6], [.2, 1.6, 'o'], [.5, .7], [.9, -.4]]), oeil: t < .5, fum: t * 1.4, fN: K(t, [[0, M0.fN], [.5, [-15, 0]], [.76, [-20, 0]]]), fF: K(t, [[0, M0.fF], [.5, [-8, -.8]], [.76, [-13, -.8]]]), bN: K(t, [[0, M0.bN], [.5, [18, 0]], [.76, [25, 0]]]), bF: K(t, [[0, M0.bF], [.76, [15, -.8]]]), ch: cha(K(t, [[0, .5], [.3, -1, 'o'], [.6, .2], [.8, .3]]), K(t, [[0, .9], [.3, -.5], [.8, .3]]), .24, t * 5),
      })),
    },
  };

  /* ================================ le Capitaine sans nom ================================ */
  const or = (P, pts, ton = .6) => P.path(pts, 'capOr', ton, { on: true }), noir = (P, pts, o) => P.begin().poly(pts, Object.assign({ bevel: 2.2, curve: .5 }, o));
  const CAPE = [.95, .8, 1, .84, .97, .86, .8];
  const TIGE = [.8, 1, 1.2, 1.3, 1.26, 1.16, 1, .8, .56, .26];
  function capitaine(P, p) {
    const lum = p.l, X = p.x, Y = -60 + p.y, B = xf(X, Y, 0), T = xf(X, Y, p.lean), at = (x, y) => ap(T, x, y), A = p.cape;
    const hN = [X + p.hN[0], p.y + p.hN[1]], hF = p.hF ? [X + p.hF[0], p.y + p.hF[1]] : null;
    // la cape, tombée des épaules : l'envers sombre, puis le grand drap
    P.use(null);
    drap(P, 'capCape', [at(-10, -31), at(-6, -32), at(0, -32), at(4, -30)], { a0: H + .1 - A.v * .5, a1: H - .12 - A.v * .6, b0: .1, b1: 0, len: 84, dents: [.86, .74, .9, .8], amp: A.amp, ph: A.ph + 1.4, bias: -.24 });
    const cp = drap(P, 'capCape', [at(-2, -34), at(3, -35), at(7, -35), at(10, -34), at(13, -32), at(15, -29), at(16, -26)], { a0: H + .02 - A.v, a1: H - .42 - A.v, b0: -.04, b1: .22 - A.v * .3, len: 91, dents: CAPE, amp: A.amp, ph: A.ph });
    // jambe : cuissot, genouillère à éventail, grève gravée, soleret à lames
    const jambe = (h, pied, b) => {
      const k = ik(h[0], h[1], pied[0], pied[1] - 5, 28, 27, 1), a1 = Math.atan2(k.y - h[1], k.x - h[0]), a2 = Math.atan2(k.ey - k.y, k.ex - k.x);
      P.use(xf(h[0], h[1], a1)).begin().galbe(2, 0, 7.4, 26, 0, 4.8, 'cuisse', -1).commit('capNoir', { bias: b }); or(P, [[8, 7], [12, 2], [14, -6]], .5 + b); or(P, [[17, 6], [20, 1], [22, -5]], .38 + b); P.path([[8, 5.6], [11, 1]], null, -.2);
      P.use(xf(k.ex, k.ey, a2)).begin().galbe(-24, 0, 5.4, -2, 0, 3.5, 'mollet', -1).commit('capNoir', { bias: b }); or(P, [[-22, 1.4], [-3, .8]], .56 + b); or(P, [[-17, 1], [-15, 4]], .4 + b); or(P, [[-12, 1], [-10, 3.6]], .36 + b); P.path([[-22, 2.4], [-3, 1.8]], null, -.2); P.begin().limb(-3, -3.6, .9, -3, 3.6, .9).commit('capOr', { bias: b });
      P.use(xf(pied[0], pied[1], pied[2] || 0)); noir(P, [[4.4, -6.4], [5.6, 0], [-9, 0], [-13, -1], [-9.4, -3.6], [-4, -6.8]], { bevel: 2 }).commit('capNoir', { bias: b + .03 }); P.line(-3.6, -6, -2.4, -1, null, -.26); P.line(-6.8, -4.6, -6, -1, null, -.26); or(P, [[-12.6, -1], [5, -1]], .4 + b); P.dot(-12, -2, 'capOr', .7 + b);
      P.use(xf(k.x, k.y, (a1 + a2) / 2)).begin().poly([[-5, -3], [-3, 6.4], [0, 8.4], [3, 6.4], [5.4, -3]], { bevel: 1.6 }).ball(0, .6, 6, 5.8).commit('capNoir', { bias: b + .06, shadow: [0, 1, .2] }); or(P, [[-4.6, 3], [0, 5.6], [4.6, 3]], .66 + b); P.dot(-1, 1, 'capOr', .9 + b); P.dot(0, 1, 'capOr', .6 + b); P.dot(-1, 2, 'capOr', .4 + b);
    };
    // bras : brassard, cubitière, avant-bras, gantelet à manchette
    const bras = (S, M, c, b) => {
      const k = ik(S[0], S[1], M[0], M[1], 20, 19, c), a1 = Math.atan2(k.y - S[1], k.x - S[0]), a2 = Math.atan2(k.ey - k.y, k.ex - k.x);
      P.use(xf(S[0], S[1], a1)).begin().galbe(2, 0, 5.4, 18, 0, 4.2).commit('capNoir', { bias: b }); or(P, [[12, -5], [13, 0], [12, 5]], .5 + b);
      P.use(xf(k.x, k.y, a2)).begin().galbe(1, 0, 4.4, 12, 0, 3.7).commit('capNoir', { bias: b }); P.begin().ball(0, 0, P.fin ? 4.2 : 4.8, P.fin ? 4.6 : 5).commit('capNoir', { bias: b + .08 }); P.dot(0, 0, 'capOr', .8 + b); P.dot(1, 0, 'capOr', .5 + b);
      noir(P, [[8, -4.2], [16, -3.2], [16, 3.2], [8, 4.6], [9.4, 0]], { bevel: 1.8 }).commit('capNoir', { bias: b + .06 }); or(P, [[8, -4], [9.4, 0], [8, 4]], .7 + b); return [k, a2];
    };
    const main = (M, a, b) => { P.use(xf(M[0], M[1], a)).begin(1).ball(0, 0, 3.8, 3.5).ball(-1.2, -2.4, 2.4, 1.6).commit('capNoir', { bias: b + .06 }); P.path([[-2, -2], [-1.4, 2.4]], null, -.26); P.path([[1, -2.4], [1.4, 2.4]], null, -.26); P.dot(0, -2, 'capOr', .6 + b); };
    const SF = at(-12, -28), SN = at(7, -28);
    jambe(at(-5, 1), p.fF, -.12);
    if (hF && !p.devant) { const [, a] = bras(SF, hF, p.cF, -.1); main(hF, a, -.08); } // le bras libre
    drap(P, 'fortToile', [at(-9, 4), at(-5, 5), at(-1, 5), at(3, 4)], { a0: H + .1 - A.v * .5, a1: H - .08 - A.v * .5, len: 31, dents: [.76, 1, .84, .9], amp: A.amp * .8, ph: A.ph + .6, bias: -.08 });
    jambe(at(5, 1), p.fN, 0);
    // braconnière : trois lames bordées d'or, deux tassettes
    P.use(T); for (const [y, w, h] of [[7, 13.4, 7], [2.6, 12.4, 6.4], [-2, 11, 6]]) { noir(P, [[-w - 1, y - h * .5], [w - 1, y - h * .5], [w + 1, y + h * .6], [0, y + h * .75], [-w - 2, y + h * .6]], { bevel: 1.8, curve: .6 }).commit('capNoir', { edge: 1 }); or(P, [[-w - 2, y + h * .5], [0, y + h * .64], [w + 1, y + h * .5]], .44); }
    for (const [x, b] of [[-12, -.06], [6, .02]]) { noir(P, [[x - 1, 7], [x + 8, 7], [x + 9, 15], [x + 4, 21], [x - 2, 15]], { bevel: 2 }).commit('capNoir', { bias: b, shadow: [0, 1, .2] }); or(P, [[x - 1, 14], [x + 4, 19], [x + 8, 14]], .56 + b); or(P, [[x + 4, 9], [x + 3, 12], [x + 4, 15]], .4 + b); P.dot(x + 5, 11, 'capOr', .5 + b); P.dot(x + 2, 12, 'capOr', .5 + b); }
    // cuirasse, dessinée large d'épaules et fine de taille
    const cu = noir(P, spline([[-10, -3], [-15, -11], [-17, -20], [-15, -29], [-7, -34], [6, -34], [13, -29], [14.6, -20], [11, -9], [8.6, -3], [-1, -1]], true, 4), { bevel: 4.4, curve: .62 }).commit('capNoir', { bias: .02 });
    P.path([[-5, -33], [-7.6, -22], [-6, -3]], null, -.12); or(P, [[-13, -9], [-8, -6.6], [-1, -6], [6, -7], [11, -10]], .5); P.path([[-12, -8], [-8, -5.6], [-1, -5], [6, -6], [10, -9]], null, -.24);
    or(P, [[2, -29], [5, -27.6], [7.6, -24], [7, -19], [4, -17.4], [2.6, -20], [4.4, -21.6]], .52); or(P, [[7.6, -24], [10.6, -25], [11.6, -22]], .4); or(P, [[7, -19], [9.6, -16.6], [8.4, -13]], .4); or(P, [[-14, -26], [-15, -21], [-14.6, -16]], .5); // rinceaux
    // le cartouche martelé : à l'endroit du nom, des coups de ciseau
    P.begin().poly([[-13, -22.6], [-1, -22.6], [.6, -21], [.6, -12.4], [-1, -11], [-13, -11], [-14.6, -12.4], [-14.6, -21]], { bevel: 1.3 }).commit('capOr', { only: [cu], relief: true, bias: .08 });
    const ct = P.begin().poly([[-13, -21], [-1, -21], [-1, -12.6], [-13, -12.6]], { bevel: 1, curve: -.5 }).commit('chevFer', { only: [cu], relief: true, bias: -.08, tex: (x, y) => ((x * 7 + y * 3 | 0) % 4 ? 0 : .14) });
    for (const [a, b, c, d, t] of [[-12, -14, -8.6, -20, .1], [-7, -13.6, -3.4, -19.6, .1], [-12, -18, -9, -16, .3], [-6, -19, -2, -16, .3]]) P.line(a, b, c, d, 'ink', t); P.line(-11, -14, -7.6, -20, 'chevFer', .92); P.line(-6, -13.6, -2.4, -19.6, 'chevFer', .92); P.dot(-3, -14, 'chevFer', .8);
    // ceinture et lanterne de guet : éteinte, sauf à la toute fin
    P.begin().limb(-11, -1.6, 1.8, 9.4, -1.6, 1.8).commit('leather', { bias: -.14 }); P.begin().ball(-3, -1.4, 2.8, 2.4).commit('capOr'); P.dot(-3, -1, 'ink', .1);
    { const a = at(-11, -1); P.use(xf(a[0], a[1], p.lan)); P.line(0, 0, 0, 4, 'capOr', .4); P.begin().poly([[-4, 5], [0, 2.4], [4, 5], [4, 6.6], [-4, 6.6]], { bevel: 1 }).commit('capOr', { bias: -.1 }); P.begin().poly([[-3.4, 6], [3.4, 6], [3.4, 13.4], [-3.4, 13.4]], { bevel: 1 }).commit(p.flamme > .1 ? 'g5' : 'ink', { glow: .1 + .5 * p.flamme });
      if (p.flamme > .1) { P.begin().lock(0, 13, 0, -6, 3.4).commit('g5', { edge: 0, glow: .6 + .35 * p.flamme }); } else { P.line(-2, 7, -2, 10, 'blind', .1); P.dot(1, 12, 'ash', .5); } P.line(0, 6, 0, 13, 'capOr', .3); P.begin().poly([[-4.4, 13], [4.4, 13], [4.4, 15], [-4.4, 15]], { bevel: .8 }).commit('capOr', { bias: -.1 }); }
    // épaule du fond, gorgerin
    P.use(xf(SF[0], SF[1], p.lean + p.eF)); noir(P, [[-10, 3], [-10.4, -2], [-6, -7], [3, -7.4], [6.6, -2], [4.6, 2.6], [-3, 5]], { bevel: 2.4, curve: .5 }).commit('capNoir', { bias: -.04 }); or(P, [[-9.6, 2.4], [-3, 4], [4.4, 2]], .56); or(P, [[-8, -2], [-3, -.4], [4, -2]], .34);
    P.use(T); noir(P, [[-9.6, -31], [-7, -37], [5, -37.4], [9, -31.4], [0, -28.6]], { bevel: 2 }).commit('capNoir', { bias: .06, shadow: [0, 1, .24] }); or(P, [[-9, -31.4], [0, -29.4], [8.6, -32]], .62); or(P, [[-7, -36], [5, -36.4]], .5);
    // heaume : bec d'armet, fente étroite, cimier et long panache
    const nq = at(-2 + p.hd[0], -35.4 + p.hd[1]), G = xf(nq[0], nq[1], p.lean + p.tete); P.use(G);
    for (const [a, l, r, b, ph] of [[-.3, 27, 2.6, -.12, 1.2], [-.95, 45, 3, .08, 0], [-.62, 37, 3, -.02, .6]]) { // trois mèches de crin, chacune en retard sur l'autre
      const c = chain(3, -19, a + p.pan * (1 + ph * .2), l, 9, 2.35, .2, A.ph + 2 - ph, 3); P.begin(1); for (let i = 1; i < 10; i++) P.limb(c[i - 1][0], c[i - 1][1], r * TIGE[i - 1], c[i][0], c[i][1], r * TIGE[i]);
      P.commit('capCape', { bias: b, edge: 1 }); P.path(c.slice(2, 8).map((q) => [q[0] - Math.sin(q[2]) * .8, q[1] + Math.cos(q[2]) * .8]), null, -.14, { on: true });
    }
    const he = noir(P, spline([[-7, 0], [-10, -4], [-9, -10], [-9.6, -15], [-5, -20.4], [2, -21.6], [8, -18.4], [9.6, -11], [8, -3], [6, 1], [0, 2.4]], true, 4), { bevel: 3.4, curve: .5 }).commit('capNoir', { bias: .06, shadow: [0, 2, .26] });
    noir(P, [[-7.6, -11], [-14, -7.4], [-9.6, -1], [-3, .6], [2, -3], [3, -10]], { bevel: 2.6, curve: .4 }).commit('capNoir', { bias: .08 }); or(P, [[3, -10], [2, -3], [-3, .4]], .66); for (const [x, y] of [[-8, -5], [-6, -3.6], [-4, -5]]) P.line(x, y, x + 1, y + 1.6, 'ink', .1);
    P.begin().poly([[-10.6, -13.6], [3.6, -14.4], [3.4, -11], [-10.4, -10.6]], { bevel: 0 }).commit('ink', { bias: -.5, edge: 0 }); or(P, [[-10.6, -14.6], [4, -15.4], [9, -13.4]], .56); or(P, [[-10, -10], [3, -10.4]], .5);
    if (lum > .05) { P.line(-9, -12.4, -1, -12.8, 'g5', .3 * lum - .1); P.stamp(['abba', '.aa.'], -9, -13, { a: ['g5', .1 + .36 * lum], b: ['g5', .3 + .66 * lum] }); P.dot(-3, -12.6, 'g5', .2 + .5 * lum); if (p.fixe) { P.line(-10, -12.6, -5, -12.8, 'g5', .55); P.line(-8.6, -12.6, -6.6, -12.7, 'g5', .99); P.dot(-11, -13.4, 'g5', .3); P.dot(-12, -14.2, 'g5', .1); } }
    or(P, [[1, -10], [6, -8], [7, -4]], .4); or(P, [[5, -16], [8, -14]], .36); P.dot(3.4, -9, 'capOr', .95);
    P.begin().poly([[-10, -15], [-8.6, -20], [-4, -24.6], [2, -26], [6.6, -24], [9, -19], [4, -20.6], [-3, -20], [-8, -16]], { bevel: 1.3 }).commit('capOr', { bias: -.02 }); for (const [x, y] of [[-6, -20.4], [-2, -22.4], [2.4, -22.8], [6, -21.6]]) P.line(x, y, x + 1, y + 2, null, -.3); // cimier : la dent de scie d'un rempart
    P.begin().lock(-8, -17, -6, -8, 4, 1).commit('capOr', { bias: .06 });
    // bras armé et grande épée, l'épaulière par-dessus
    if (hF && p.devant) { const [, a] = bras(SF, hF, p.cF, -.06); main(hF, a, -.04); }
    const fond = (-1 - hN[1]) / 72, wa = !p.pl && Math.sin(p.wa) > fond ? (Math.cos(p.wa) < 0 ? PI - Math.asin(fond) : Math.asin(fond)) : p.wa; // la pointe rase le sol sans s'y enfoncer
    const ep = xf(hN[0], hN[1], wa), [, aN] = bras(SN, hN, p.cN, 0);
    epee(P, ep, 72, 7, { garde: 6.4, pl: p.pl ? Math.max(1, 71 + hN[1]) : 0, breche: [[31, 1], [52, -1]] });
    P.line(10, 0, 44, 0, 'm1', .3); P.line(12, -1, 40, -1, 'capOr', .5); for (let i = 0; i < 5; i++) P.dot(15 + i * 6, 1, 'capOr', .7);
    if (p.eclat > 0) { const x = 10 + p.eclat * 60; P.begin().poly([[x - 2, -3.4], [x + 2, -3.4], [x - 1, 3.4], [x - 5, 3.4]], { bevel: 0 }).commit('m1', { only: true, bias: 1 }); }
    noir(P, [[4.6, -8.4], [6.4, -10], [7.6, -5], [7.6, 5], [6.4, 10], [4.6, 8.4], [5.2, 0]], { bevel: 1.4 }).commit('capOr'); P.begin().ball(-10.4, 0, 2.8, 2.8).commit('capOr', { bias: .04 }); P.dot(-10.4, 0, 'capCape', .7);
    main(hN, aN, .04);
    if (p.deux) { P.use(null); main([hN[0] + .6, hN[1] - 7], aN, .02); }
    P.use(xf(SN[0], SN[1], p.lean + p.eN)); // trois lames et une passe-garde
    noir(P, [[-7, 6], [9.6, 4], [9, 11], [2, 14], [-5, 12]], { bevel: 2 }).commit('capNoir', { bias: -.04, shadow: [0, 1, .24] }); or(P, [[-5, 11.4], [2, 13], [8.6, 10.4]], .46);
    noir(P, [[-9, 1], [11, -1], [11.4, 6], [2, 9.6], [-7.6, 7.6]], { bevel: 2 }).commit('capNoir', { shadow: [0, 1, .2] }); or(P, [[-7.4, 7], [2, 8.8], [11, 5.4]], .52);
    noir(P, spline([[-10.6, 0], [-9, -7], [-2, -10.6], [6, -9.6], [11.6, -4], [11.6, 1.4], [2, 4.8], [-7, 4]], true, 4), { bevel: 3, curve: .7 }).commit('capNoir', { bias: .05, shadow: [0, 1, .24] }); or(P, [[-8.6, 2.6], [-4, 4], [2, 4], [11, 1]], .7); or(P, [[-6, -3], [-2, -6], [3, -5], [4, -1.6], [1, -.6], [0, -3]], .56); or(P, [[4, -5], [8, -4], [9.6, -1]], .44); P.dot(-6, -5, 'capNoir', .98);
    P.begin().poly([[-9.6, -5], [-10.6, -13], [-4, -11.6], [2, -9.8], [-3, -7.6]], { bevel: 1.4 }).commit('capNoir', { bias: .1 }); or(P, [[-10, -12], [-4, -11], [1, -9.6]], .66);
    P.use(null);
    if (p.ame > 0) for (let i = 0; i < 9; i++) { const u = p.ame * 1.7 - i * .09; if (u > 0 && u < 1) etincelle(P, X - 8 + (i * 5) % 17 + Math.sin(u * 5 + i) * 4, nq[1] + 6 - u * 44, 'g5', .62 - u * .4, 2 - u * 1.2); } // mille ans qui s'en vont
    const L = p.flamme > .1 ? [at(-11, 9)[0], at(-11, 9)[1], '#ffcb48', 46, .5 * p.flamme] : lum > .2 ? [nq[0] - 9, nq[1] - 12, '#ffcb48', 20, .2 * lum] : null;
    return { eye: ap(G, -8, -12), mouth: ap(G, -11, -4), nose: ap(G, -13, -7), chest: at(-7, -20), light: L };
  }
  const D0 = { x: 0, y: 0, lean: 0, hd: [0, 0], tete: 0, fN: [10, 0], fF: [-11, 0], hN: [13, -54], cN: -1, wa: 2.4, hF: [-19, -56], cF: 1, eN: 0, eF: 0, cape: { v: 0, amp: .1, ph: 0 }, pan: 0, lan: 0, l: 1, flamme: 0, pl: 0, ame: 0, eclat: 0, devant: false, deux: false, fixe: false }, kg = geste(D0), cape = (v, ph, amp = .12) => ({ v, amp, ph });
  // poses maîtresses : la garde haute (la pointe à hauteur d'œil), la fente, le genou à terre
  const HAUTE = { x: 7, y: 7, lean: .1, hd: [0, 1], tete: -.08, fN: [19, 0], fF: [-14, 0], hN: [22, -99], cN: 1, wa: 3.06, hF: [-36, -90], cF: -1, eN: -.5, devant: true, fixe: true };
  const FENTE = { x: -15, y: 17, lean: -.3, hd: [-1, 1], tete: .2, fN: [26, 0], fF: [-46, 0], hN: [-42, -72], cN: 1, wa: 2.68, hF: [22, -78], cF: 1, eN: .5, devant: false, fixe: true };
  const GENOU = { x: 2, y: 27, lean: -.16, hd: [-2, 2], tete: -.34, fN: [31, -1, .7], fF: [-19, 0], hN: [-34, -80], cN: 1, wa: H + .01, hF: null, deux: true, pl: 8, eN: .2 };
  const entre = (a, b, u) => { const r = Object.assign({}, D0, a, b); for (const k of ['x', 'y', 'lean', 'tete', 'wa', 'eN', 'pan']) r[k] = lerp(a[k] == null ? D0[k] : a[k], b[k] == null ? D0[k] : b[k], u); for (const k of ['hd', 'fN', 'fF', 'hN']) { const p = a[k] || D0[k], q = b[k] || D0[k]; r[k] = [0, 1, 2].slice(0, Math.max(p.length, q.length)).map((i) => lerp(p[i] || 0, q[i] || 0, u)); } const p = a.hF === undefined ? D0.hF : a.hF, q = b.hF === undefined ? D0.hF : b.hF; r.hF = p && q ? [lerp(p[0], q[0], u), lerp(p[1], q[1], u)] : u < .5 ? p : q; for (const k of ['cN', 'cF', 'devant', 'deux', 'fixe', 'pl']) { const s = u < .5 ? a : b; r[k] = s[k] == null ? D0[k] : s[k]; } return r; };
  const suite = (t, k) => { if (t <= k[0][0]) return entre(k[0][1], k[0][1], 0); for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return entre(k[i - 1][1], k[i][1], RIG.CLIPS.EASE[k[i][2] || 'io']((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))); return entre(k[k.length - 1][1], k[k.length - 1][1], 0); }, avec = (a, b) => Object.assign({}, a, b);
  const SALUT = { x: 1, y: 0, lean: .05, hN: [-14, -82], cN: 1, wa: 3 * H, hF: [-17, -56], eN: .2, fixe: true }, ARME = { x: 6, y: 5, lean: .16, fN: [16, 0], fF: [-12, 0], hN: [20, -112], cN: 1, wa: 5.6, hF: [-26, -76], cF: -1, eN: -.7, devant: true, fixe: true };
  const TAILLE = { x: -14, y: 10, lean: -.22, fN: [16, 0], fF: [-33, 0], hN: [-33, -58], cN: 1, wa: 2.62, hF: [14, -66], cF: 1, eN: .4, fixe: true }, BAS = { x: -4, y: 11, lean: -.12, fN: [18, 0], fF: [-26, 0], hN: [12, -42], cN: -1, wa: 2.1, hF: [-16, -70], cF: 1, fixe: true }, REVERS = { x: -14, y: 3, lean: .14, fN: [18, 0], fF: [-32, 0], hN: [-27, -104], cN: 1, wa: 4.2, hF: [15, -62], cF: 1, eN: -.5, tete: .06, fixe: true };
  ACTORS.capitaine = {
    pen: [252, 200, 146, 186], light: [-.5, -.7, .55], rim: [1, -1], draw: capitaine,
    fight: { front: 48, hit: [4, 64], reach: 98, shadow: [84, 12, 6], chips: ['#514a7a', '#eccb6c'], cri: [-12, -108] },
    clips: {
      repos: kg(20, 10, { loop: true }, (t) => { const a = t * TAU, s = Math.sin(a); return { y: .5 + .5 * s, hN: [13, -54 + .8 * Math.sin(a - .8)], hF: [-19, -56 + .8 * Math.sin(a - .5)], eN: .03 * s, hd: [0, .4 * Math.sin(a - .9)], wa: 2.4 + .012 * Math.sin(a - 1), cape: cape(.03 + .05 * Math.sin(a - .5), a), lan: .05 * Math.sin(a - 1.4), l: .86 + .14 * Math.sin(a * 2) }; }),
      marche: kg(20, 13, { loop: true }, (t) => {
        const a = t * TAU, f = (q, c) => { q = ((q % 1) + 1) % 1; if (q < .6) return [c - 14 + q / .6 * 28, 0]; const u = (q - .6) / .4; return [c + 14 - u * 28, -Math.sin(u * PI) * 7, Math.sin(u * PI) * .3]; };
        return { y: 1 + 1.4 * Math.cos(a * 2), lean: -.05, fN: f(t, 1), fF: f(t + .5, -4), hN: [12 - 3 * Math.sin(a), -54], wa: 2.42 + .03 * Math.sin(a * 2), hF: [-17 + 5 * Math.sin(a), -57], eN: .05 * Math.sin(a), cape: cape(.24 + .06 * Math.sin(a * 2 - 1), a, .16), lan: .16 * Math.sin(a * 2 - 1), pan: .12 * Math.sin(a * 2 - 1.4) };
      }),
      /* son défi : il salue, l'épée devant le visage, puis l'abat d'un coup sec */
      rugit: kg(32, 17, { hit: .66, next: 'repos' }, (t) => avec(suite(t, [[0, {}], [.26, SALUT, 'io'], [.56, avec(SALUT, { y: -1 }), 'io'], [.66, { x: -2, y: 3, lean: -.05, hN: [2, -60], cN: 1, wa: 2.56, hF: [-18, -56], fixe: true }, 'i2'], [.84, { x: -1, y: 2, hN: [6, -57], cN: -1, wa: 2.5, fixe: true }, 'o'], [1, {}]]), { cape: cape(K(t, [[0, 0], [.3, .06], [.62, .02], [.74, .75, 'o'], [1, .04]]), t * 9, .14), pan: K(t, [[0, 0], [.62, -.1], [.72, .4, 'o'], [1, 0]]), lan: K(t, [[0, 0], [.7, -.3], [.8, .24], [1, 0]]), eclat: t > .36 && t < .58 ? (t - .36) / .22 : 0, l: K(t, [[0, .9], [.4, .5], [.66, 1.3, 'i2'], [1, .9]]) })),
      attaque: kg(28, 32, { hit: .42, next: 'repos' }, (t) => avec(suite(t, [[0, {}], [.25, ARME, 'o'], [.33, avec(ARME, { x: 7 })], [.42, TAILLE, 'i2'], [.5, avec(TAILLE, { hN: [-28, -51], wa: 2.56, y: 11 }), 'o'], [.66, avec(TAILLE, { hN: [-27, -51], wa: 2.58, y: 11 })], [1, {}]]), { cape: cape(K(t, [[0, 0], [.28, -.06], [.42, .3], [.54, .8, 'o'], [1, .04]]), t * 8, .16), pan: K(t, [[0, 0], [.3, .3], [.5, -.5, 'o'], [.7, .3], [1, 0]]), lan: K(t, [[0, 0], [.3, -.3], [.5, .5, 'o'], [.75, -.2], [1, 0]]) })),
      leve: kg(14, 19, { next: 'tenu' }, (t) => avec(suite(t, [[0, {}], [.25, { x: -2, y: 4, lean: -.04, hN: [6, -64], cN: 1, wa: 2.7, hF: [-22, -66], fixe: true }], [.82, HAUTE, 'o'], [1, HAUTE]]), { cape: cape(K(t, [[0, 0], [.5, .34, 'o'], [1, .1]]), t * 5, .14), eclat: t > .7 ? (t - .7) / .3 : 0, lan: K(t, [[0, 0], [.6, -.3], [1, .05]]), l: 1.1 })),
      tenu: kg(6, 15, { loop: true }, (t) => { const s = Math.sin(t * TAU), h = t < .5 ? .5 : -.5; return avec(suite(0, [[0, HAUTE]]), { x: HAUTE.x + h * .6, hN: [22 + h * .6, -99 + .3 * s], y: 7 + .4 * s, wa: 3.06 + .008 * s, cape: cape(.1 + .05 * s, t * TAU, .12), l: 1.1 + .2 * s }); }),
      /* l'estoc : tout le corps part derrière la pointe */
      frappe: kg(23, 30, { hit: .16, next: 'repos' }, (t) => avec(suite(t, [[0, HAUTE], [.06, avec(HAUTE, { x: 10 })], [.16, FENTE, 'i2'], [.24, avec(FENTE, { x: -18 }), 'o'], [.48, avec(FENTE, { x: -16 })], [.72, { x: -8, y: 5, fF: [-26, -3], hN: [2, -66], cN: 1, wa: 2.9 }], [1, {}]]), { cape: cape(K(t, [[0, .1], [.16, .5, 'i2'], [.28, 1.15, 'o'], [.5, .5], [1, .02]]), t * 8, .12), pan: K(t, [[0, 0], [.2, -.6, 'o'], [.45, .3], [1, 0]]), lan: K(t, [[0, 0], [.16, .7], [.35, -.5], [.6, .3], [1, 0]]), l: 1.1 })),
      frappe2: kg(23, 30, { hit: .17, next: 'repos' }, (t) => avec(suite(t, [[0, BAS], [.07, avec(BAS, { y: 13, hN: [14, -40], wa: 2 }), 'o'], [.17, REVERS, 'i2'], [.27, avec(REVERS, { hN: [-17, -108], wa: 4.95, y: 1 }), 'o'], [.46, avec(REVERS, { hN: [-16, -107], wa: 4.9 })], [.72, { x: -5, hN: [-14, -74], cN: 1, wa: 3.3 }], [1, {}]]), { cape: cape(K(t, [[0, .1], [.16, -.1], [.32, .8, 'o'], [1, .02]]), t * 8, .18), pan: K(t, [[0, 0], [.2, .7, 'o'], [.45, -.3], [1, 0]]), lan: K(t, [[0, 0], [.2, -.6, 'o'], [.45, .3], [1, 0]]) })),
      touche: kg(8, 26, { next: 'repos' }, (t) => ({ x: K(t, [[0, 0], [.25, 2.4, 'o'], [1, 0]]), lean: K(t, [[0, 0], [.25, .05, 'o'], [1, 0]]), eN: K(t, [[0, 0], [.25, .16, 'o'], [1, 0]]), tete: K(t, [[0, 0], [.25, .12, 'o'], [1, 0]]), wa: K(t, [[0, 2.4], [.3, 2.5, 'o'], [1, 2.4]]), l: K(t, [[0, 1], [.2, .4], [.5, 1.3], [1, 1]]), cape: cape(K(t, [[0, 0], [.4, -.08], [1, 0]]), t * 6, .12), lan: K(t, [[0, 0], [.35, -.3], [.7, .16], [1, 0]]), fixe: true })),
      rompt: kg(14, 20, { next: 'aterre' }, (t) => avec(suite(t, [[0, {}], [.26, { x: 6, y: 3, lean: .2, tete: .2, fN: [18, 0], fF: [-9, -3], hN: [24, -62], wa: 1.9, hF: [-20, -84], cF: -1 }, 'o'], [.52, { x: 4, y: 9, lean: .02, fN: [24, 0], hN: [-14, -98], cN: 1, wa: 1.7, hF: [-20, -84], cF: -1 }], [.72, avec(GENOU, { y: 28.6 }), 'i2'], [.84, avec(GENOU, { y: 26 }), 'o'], [1, GENOU]]), { cape: cape(K(t, [[0, 0], [.3, -.1], [.72, .5], [1, .1]]), t * 6, .14), l: K(t, [[0, 1], [.3, .3], [1, .6]]), lan: K(t, [[0, 0], [.4, -.4], [.8, .4], [1, .1]]), pan: K(t, [[0, 0], [.3, .3], [.8, -.4], [1, 0]]) })),
      aterre: kg(14, 11, { loop: true }, (t) => { const a = t * TAU, s = Math.sin(a); return avec(suite(0, [[0, GENOU]]), { y: 27 + .9 * s, lean: -.16 + .02 * s, tete: -.34 - .05 * Math.sin(a - .6), hN: [-34, -80 - .9 * s], cape: cape(.1, a, .08), l: .5 + .25 * Math.sin(a * 2), lan: .1 + .05 * s }); }),
      releve: kg(11, 20, { next: 'repos' }, (t) => avec(suite(t, [[0, GENOU], [.2, avec(GENOU, { y: 29, lean: -.24 })], [.7, { x: 1, y: 2, hN: [2, -66], cN: 1, wa: 2.1, fN: [14, 0], fF: [-14, 0] }, 'o'], [1, {}]]), { cape: cape(K(t, [[0, .1], [.6, .4], [1, .04]]), t * 5, .14), l: K(t, [[0, .5], [.6, 1.3], [1, 1]]) })),
      /* il plante son épée, s'agenouille, incline la tête ; sa lueur s'en va, et la lanterne de guet se rallume : on l'a relevé */
      mort: kg(32, 16, { hold: true }, (t) => avec(suite(t, [[0, {}], [.12, { x: 4, y: 2, lean: .12, hN: [18, -62], wa: 2.1, tete: .1 }, 'o'], [.24, { x: 1, y: -1, lean: .04, hN: [-27, -110], cN: 1, wa: H, hF: null, deux: true }, 'o'], [.29, { x: -1, y: 4, lean: -.08, hN: [-29, -68], cN: 1, wa: H, pl: 8, hF: null, deux: true }, 'i2'], [.38, { x: -1, y: 4, lean: -.08, hN: [-29, -68], cN: 1, wa: H, pl: 8, hF: null, deux: true }], [.52, avec(GENOU, { y: 28, tete: -.1 }), 'i2'], [.57, avec(GENOU, { y: 26.4, tete: -.12 }), 'o'], [.72, avec(GENOU, { tete: -.62, hd: [-4, 4], lean: -.2 })], [.86, avec(GENOU, { tete: -.62, hd: [-4, 4], lean: -.2 })], [1, avec(GENOU, { y: 28.4, tete: -.7, hd: [-5, 5], lean: -.24, eN: .34 }), 'i2']]), {
        cape: cape(K(t, [[0, 0], [.24, -.08], [.36, .3, 'o'], [.52, .4], [.66, .04], [1, 0]]), t * 7, K(t, [[0, .12], [.7, .08], [1, .02]])), l: K(t, [[0, 1], [.3, .8], [.62, .8], [.8, 0]]), ame: K(t, [[0, 0], [.68, 0], [1, 1, 'l']]), flamme: K(t, [[0, 0], [.8, 0], [.9, 1, 'o'], [1, .8]]), lan: K(t, [[0, 0], [.32, .3], [.5, -.2], [.62, .1], [1, 0]]), pan: K(t, [[0, 0], [.3, -.4, 'o'], [.55, .3], [.75, .5], [1, 1]]) })),
    },
  };
});
