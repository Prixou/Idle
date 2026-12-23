/* recrues-champignon.js : les Champignons. Un pied qui marche, un chapeau qui dit tout du caractère.
   Choix : chapeau (rond, cloche, plat, morille, pointu, touffe, encre, voile, truffe), motif (points, anneaux, etoiles, rayures, aucun), lampe (il luit), corps (trapu, long, botte), fenetres (les alvéoles habitées de la morille), service (le thé, posé sur un chapeau plat), yeux, bouche.
   A : le chapeau ; B : le pied, la peau ; C : les taches, les lamelles, les chaussures ; D : le détail ; G : la lueur. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { RC, xf, ap, spline, hash2 } = RIG, { sin, cos, abs, max, min, floor, PI, sqrt, sign } = Math, TAU = PI * 2;
  /* d : contour, centre du bord en (0, 0) ; b : le dessous, [demi-largeur, demi-hauteur, y] ; haut : le sommet ; dx : où il penche */
  const CHAPEAUX = {
    rond: { d: [[-18, 1], [-17, -6], [-11, -13], [0, -16], [11, -13], [17, -6], [18, 1], [10, 3.4], [0, 4.2], [-10, 3.4]], b: [15, 3, 1.4], haut: -15.4 },
    cloche: { d: [[-13, 6], [-13, -2], [-10, -14], [-3, -22], [3, -22.6], [9, -15], [12, -3], [13, 6], [8, 3.4], [4, 5.6], [0, 3], [-4, 5.8], [-8, 3.2]], b: [10, 2, 2.2], haut: -22 },
    plat: { d: [[-23, -3], [-20, -7], [-9, -8.6], [0, -7], [9, -8.8], [20, -7.4], [23, -3], [14, 1.4], [0, 2.4], [-14, 1.4]], b: [17, 3.6, .8], haut: -7.4 },
    morille: { d: [[-11, 3], [-13, -5], [-11, -16], [-5, -25], [1, -28], [7, -24], [11, -15], [13, -5], [11, 3], [0, 4.4]], b: [9, 2, 2.2], haut: -27 },
    pointu: { d: [[-17, 2], [-15, -3], [-9, -9], [-5, -18], [-7, -26], [-14, -31], [-6, -31.4], [1, -26], [6, -15], [11, -7], [16, -2], [17, 2], [8, 3.6], [-8, 3.6]], b: [14, 2.8, 1.6], haut: -29, dx: -7 },
    touffe: { d: [[-15, 1], [-14, -6], [-8, -12], [0, -14], [8, -12], [14, -6], [15, 1], [8, 3.4], [-8, 3.4]], b: [12, 2.8, 1.4], haut: -13.4 },
    encre: { d: [[-13, 5], [-12.4, -4], [-10.4, -15], [-5, -23], [1, -25], [7, -22.4], [11, -14], [13, -3], [13.4, 5], [6, 3.4], [0, 4.4], [-6, 3.4]], b: [10, 2, 2], haut: -24 },
    voile: { d: [[-9, 2], [-8.4, -5], [-5, -10.4], [0, -12.4], [5.4, -10], [8.6, -5], [9.4, 2], [0, 3.6]], b: [7, 1.6, 1.4], haut: -12 },
    truffe: { d: null, b: [0, 0, 0], haut: -1 },
  };
  /* un petit champignon qui regarde : x, y, au milieu du bord de son chapeau ; t : inclinaison ; i : son humeur */
  function petit(P, p, x, y, r, t, i) {
    RC.dans(P, xf(x, y, t + .05 * sin(p.ph * TAU + i * 2) - p.v * .2), () => { P.begin(.6).limb(0, 0, r * .62, 0, r * 1.5, r * .72).commit('B', { bias: -.04 }); P.begin().poly(spline([[-r, .8], [-r * .86, -r * .5], [0, -r * 1.02], [r * .86, -r * .5], [r, .8], [0, 1.4]], true, 4), { bevel: 2.6, curve: .7 }).commit('A', { bias: .02 }); P.dot(-r * .4, -r * .5, 'C', .8); P.dot(r * .3, -r * .6, 'C', .8);
      const dort = p.oeil === 'closed' && i !== 2, ferme = p.oeil === 'blink' || p.oeil === 'happy' || dort, k = ['ink', .1]; if (ferme) { P.dot(-1, r * .74, ...k); P.dot(1.6, r * .74, ...k); } else for (const X of [-1, 1.6]) { P.dot(X, r * .5, 'eyewhite', .95); P.dot(X, r * .5 + 1, ...k); } if (!dort) P.dot(.4, r * .74 + 2, i === 1 || p.oeil === 'hurt' ? 'maw' : 'ink', i === 1 ? .6 : .2); });
  }
  /* le service à thé : il glisse, il saute, il n'a jamais rien cassé */
  function the(P, p, y) {
    const b = p.oeil === 'hurt' ? -4 : -abs(sin(p.m * TAU)) * 1.6 * p.ma, d = -p.v * 1.6; for (const [x, e] of [[-13, 0], [12.4, .5]]) { const Y = y + 1 + b * (e ? 1 : .6); P.begin().ball(x + d, Y, 4.4, 1.2).commit('Dl', { bias: -.06 }); P.begin().poly([[x - 3 + d, Y - 5], [x + 3 + d, Y - 5], [x + 1.8 + d, Y - .4], [x - 1.8 + d, Y - .4]], { bevel: 1.4, curve: .6 }).commit('Dl'); P.line(x - 2.4 + d, Y - 5, x + 2.4 + d, Y - 5, 'hChausse', .4); P.path([[x + 3 + d, Y - 4], [x + 4.6 + d, Y - 3], [x + 2.6 + d, Y - 1.6]], 'Dl', .7); }
    RC.dans(P, xf(-.4 + d * .6, y + b * 1.2, -p.v * .12), () => { P.begin().limb(5, -3.4, 1.6, 9.6, -8.6, 1).commit('Dl', { bias: -.06 }); P.begin().limb(-6, -7, 1.1, -9.4, -5.6, 1.1).limb(-9.4, -5.6, 1.1, -6.4, -2, 1.1).commit('Dl', { bias: -.1 }); P.begin().ball(0, -4.4, 7, 5.6).commit('Dl'); P.begin().ball(0, -9.4, 4.4, 1.6).commit('Dl', { bias: .04 }); P.begin().ball(0, -11.4, 1.3).commit('gold'); P.path(spline([[-6.4, -4.4], [0, -2.6], [6.6, -4.4]], false, 3), 'gold', .7); RC.poser(P, ['.s.', 'sss', '.s.'], -1.6, -7.4, { s: ['scarf', .6] }); });
    const f = (p.ph * 2) % 1; for (const q of [0, .5]) { const u = (f + q) % 1; if (u < .8) P.dot(9.6 + d + sin(u * 7 + q) * 1.6, y - 10 - u * 8, 'eyewhite', .9 - u * .5); }
  }
  /* la dentelle : un filet en losanges, du chapeau jusqu'à terre ; devant, il s'ouvre sur le visage */
  function dentelle(P, p, H, m, ton, devant) {
    const n = 8, R = 6, w = p.v * 5, X = (i, j) => { const u = i / n * 2 - 1, t = j / R; return [u * (7 + 12.4 * sqrt(t)) - w * t * t + sin(p.ph * TAU + j * .8 + i) * .5 * t, t * H + (1 - u * u) * 3 * t]; };
    if (!devant) { const l = [], q = []; for (let j = 0; j <= R; j++) { l.push(X(0, j)); q.unshift(X(n, j)); } P.begin().poly(l.concat(q), { bevel: 0 }).commit('hJais', { edge: 0, bias: -.16 + ton, flag: RIG.NOLINE }); return; }
    for (let j = 0; j < R; j++) for (let i = j & 1; i <= n; i += 2) for (const d of [-1, 1]) if (i + d >= 0 && i + d <= n && !(j < 4 && i > 1.4 && i < 6.6 && i + d > 1 && i + d < 7)) P.line(...X(i, j), ...X(i + d, j + 1), m, ton);
    for (let i = 0; i < n; i++) { const a = X(i, R), b = X(i + 1, R); P.path([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 2.6], b], m, .96); }
  }
  /* la chaussure : une vieille botte gauche */
  function botte(P, p, y) {
    P.begin(1).poly(spline([[-10, -12], [0, -11], [9.4, -12], [8.6, -6], [9.4, -3.8], [15, -2.8], [17.4, 1.6], [16.6, 4.4], [-8.4, 4.4], [-9, -2]], true, 3), { bevel: 4, curve: .5 }).commit('C', { at: [0, 0], tex: (a, b) => (hash2(floor(a / 2), floor(b / 2)) > .86 ? -.1 : 0) }); P.begin().poly([[-9.4, 3.4], [17.2, 3.4], [17, 6], [2, 6], [1.4, 5], [-1, 5], [-1.4, 7], [-9.4, 7]], { bevel: 1 }).commit('hJais'); P.begin().poly(spline([[-10.8, -13.4], [0, -12.2], [10.4, -13.4], [10, -9.8], [0, -8.6], [-10.2, -9.8]], true, 2), { bevel: 1.4 }).commit('C', { bias: .06, shadow: [0, 1, .2] });
    for (const k of [0, 1, 2]) { const Y = -7 + k * 2.8; P.line(4, Y, 8.4, Y + 1.4, 'hToile', .9); P.line(8.4, Y, 4, Y + 1.4, 'hToile', .7); } P.begin().poly([[-7, -4], [-2.4, -4.4], [-2.6, .4], [-6.8, .4]], { bevel: .8 }).commit('D', { edge: 0 }); for (const [a, b] of [[-7, -5], [-5, -5.4], [-3, -5.4], [-7.8, -2], [-1.8, -2.4], [-6.4, 1.2], [-3.4, 1.2]]) P.dot(a, b, 'ink', .3); const s = sin(p.ph * TAU) * .6 - p.v * 2; P.path(spline([[8, -8.6], [11 + s, -5], [10 + s, -1]], false, 3), 'hToile', .9);
  }
  RC.espece('champignon', {
    pen: [184, 160, 78, 136], allure: 'pas', fight: { front: 11, hit: [2, 24], reach: 25, shadow: [30, 6, 0], chips: ['#f8ecd4', '#96786a'] },
    dessin(P, p, g, o) {
      const N = o.chapeau || 'rond', CH = CHAPEAUX[N] || CHAPEAUX.rond, truffe = N === 'truffe', bot = o.corps === 'botte', long = o.corps === 'long', saut = bot ? abs(sin(p.m * TAU)) * 5 * p.ma : 0, H = (truffe ? 23 : long ? 28 : bot ? 30 : N === 'touffe' ? 21 : 22) * p.s, L = (truffe ? 12.4 : long ? 7 : 8.8) / sqrt(p.s), pied = bot ? 7 : 8, z = P.echelle(), C = xf(p.x, -pied + p.y - saut, p.lean), T = (x, y) => ap(C, x, y), tete = T(p.tx * .8, -H + p.ty), A = xf(tete[0], tete[1], p.lean * .7 + p.tilt - p.v * .05), M = o.lampe ? 'G' : 'C', luit = .6 + .24 * sin(p.ph * TAU), K = g.armure >= 0 ? RC.metal(g) : null;
      RC.acc(P, g, p, 'dos', ...T(-L, -H * .46), p.lean, .9);
      if (N === 'voile') { P.use(A); dentelle(P, p, H + 2, M, .04 + luit * .1, 0); P.use(null); }
      if (!bot) for (const i of [1, 0]) { const [dx, dy] = RC.pas(p, i, 2, 5, 3.4), h = T(i ? L * .42 : -L * .4, 1); RC.jambe(P, 'B', h, [p.x * .5 + (i ? L * .56 : -L * .5) + dx, min(dy, h[1] + 8)], 4, 3.6, 2.3, { pied: [7.4, 3.4], mp: K || 'C', bias: i ? -.14 : 0 }); }
      const eF = T(L * .8, bot ? -H * .56 : -H * .34), h2 = [eF[0] + 7 + p.h2x, eF[1] + (RC.porte(g, 'main') ? 1 : -1) + p.h2y]; RC.bras(P, 'B', eF, h2, 1.5, { bias: -.14, mm: K, main: 2.2 }); RC.acc(P, g, p, 'main', h2[0], h2[1], 0, .9);
      P.use(C); let id;
      if (truffe) { // tout rond, tout verruqueux
        id = P.begin().poly(spline([[-L * .4, -H], [-L * .86, -H * .84], [-L * 1.04, -H * .46], [-L * .8, -H * .1], [-L * .2, 1.6], [L * .5, 1], [L * .96, -H * .24], [L * 1.06, -H * .6], [L * .7, -H * .92], [L * .2, -H * 1.04]], true, 4), { bevel: 7, curve: .7 }).commit('A', { at: [0, 0] }); for (let i = 0; i < 15; i++) { const t = i * 2.4, r = sqrt((i + .6) / 15) * .92, x = cos(t) * r * L, y = -H * .5 + sin(t) * r * H * .5; if (x > -4 && x < 9.4 && y < -H * .28 && y > -H * .82) continue; P.begin().poly([[x - 2, y - .4], [x, y - 1.9], [x + 2, y - .6], [x + 1.4, y + 1.5], [x - 1.2, y + 1.6]], { bevel: 1.4 }).commit('A', { edge: 1, bias: .04 }); } P.begin().poly(spline([[-3, -H * .74], [3, -H * .8], [10, -H * .72], [11.4, -H * .5], [8, -H * .3], [1, -H * .3], [-4, -H * .46]], true, 3), { bevel: 1.6, curve: .3 }).commit('B', { only: [id], relief: true, bias: .06 }); for (const [a, b] of [[-2, -.66], [0, -.36], [9, -.4], [10, -.62]]) P.line(a, b * H, a + 2, b * H + 1, 'B', .3);
      } else { P.begin(1.4).limb(0, bot ? -10 : -L * .5, L * (bot ? .8 : 1), p.tx * .4, -H * .55, L * .88).limb(p.tx * .4, -H * .5, L * .86, p.tx * .8, -H + 1, L * .84).commit('B', { at: [0, 0], tex: (x, y) => (hash2(floor(x), floor(y / 5)) - .5) * .07 }); if (bot) botte(P, p); }
      if (truffe) RC.plaque(P, g, [[-L * 1.1, -H * .32], [0, -H * .24], [L * 1.1, -H * .32], [L, 2.4], [-L, 2.4]], { only: [id], lisse: false }); else RC.plaque(P, g, bot ? [[-9.6, -11], [0, -10], [9.6, -11], [8.8, -2], [0, -.4], [-9, -2]] : [[-L * 1.04, -H * .3], [-L * .3, -H * .36], [L * .5, -H * .36], [L * 1.06, -H * .3], [L * 1.06, -H * .1], [L * .5, 2.6], [-L * .5, 2.8], [-L * 1.06, -H * .08]], { bv: 3, filet: [[-L * .6, bot ? -7 : -H * .22], [0, bot ? -2.6 : -H * .06], [L * .7, bot ? -7 : -H * .22]] });
      if (g.armure >= 0) { const m = RC.metal(g); if (truffe) { P.path(spline([[-L, -H * .32], [0, -H * .24], [L, -H * .32]], false, 3), m, .96, { on: 1 }); P.path(spline([[-L, -H * .32 - 1], [0, -H * .24 - 1], [L, -H * .32 - 1]], false, 3), 'ink', .2, { on: 1 }); } else if (!bot) { P.path([[-L * .96, -H * .02], [0, H * .04], [L * .96, -H * .02]], 'leather', .4); P.dot(L * .2, H * .03, 'gold', .9); } }
      RC.acc(P, g, p, 'cou', p.tx * .4, truffe ? -H * .26 : -H * .4, 0, L / 7);
      // le visage, à l'ombre du chapeau
      const ey = truffe ? H * .42 : CH.b[2] + CH.b[1] + (long ? 4 : 3.6), e = o.yeux === 'cyclope' ? 0 : truffe ? 5.4 : 4.6; P.use(A); if (!truffe) { P.begin().ball(1, 3.4, L * .92, 3.4).shade(-.1); for (const x of [-2.4, 7.2]) P.begin().ball(x * L / 8.8, ey + 3, 1.5, 1).commit(o.joues || 'hPivoine', { only: true, bias: .1 }); }
      RC.yeux(P, o.yeux || 'rond', 1, ey, p.oeil, { e, c: o.iris ? [o.iris, .6] : null }); RC.bouche(P, o.bouche || 'trait', 3.6, ey + (truffe ? 5 : 4.2), p.bouche); RC.acc(P, g, p, 'visage', 3, ey, 0, .85);
      // le chapeau : le dessous et ses lamelles, puis le dessus ; il se penche en retard et son bord bat un peu
      if (!truffe) {
        P.begin().ball(0, CH.b[2], CH.b[0], CH.b[1]).commit('C', { bias: -.24, shadow: [0, 2, .14] }); for (let x = -CH.b[0] + 2; x < CH.b[0] - 1; x += 2) P.line(x, CH.b[2] - CH.b[1] * .2, x * .7, CH.b[2] + CH.b[1] * .72, null, -.12);
        if (N === 'touffe') { petit(P, p, -6.4, -21.4, 6.2, -.12, 3); petit(P, p, 6.4, -23.4, 6.6, .1, 2); }
        const f = p.v * 1.6, W = CH.b[0], ici = (x, y) => [x - f * (y < -8 ? (-y - 8) * .09 : 0), y + (abs(x) > 12 ? p.v * 1.2 * sign(x) : 0)], morille = (X, Y) => { const x = X / z, y = Y / z, u = ((x + ((floor(y / 5)) & 1) * 2.6) % 5.2 + 5.2) % 5.2, v = ((y % 5) + 5) % 5; return u < 1.3 || v < 1.2 ? .14 : -.2; };
        const c = P.begin().poly(spline(CH.d.map((q) => ici(...q)), true, 5), { bevel: 7, curve: .74 }).commit('A', { at: [0, 0], tex: N === 'morille' ? morille : (x, y) => (hash2(floor(x / 2), floor(y / 2)) - .5) * .06 });
        const tache = (x, y, rx, ry) => { const q = ici(x, y); P.begin().ball(q[0], q[1], rx, ry).commit(M, { only: [c], relief: false, glow: .55 + .3 * sin(p.ph * TAU + x) }); }, m = o.motif || (['morille', 'encre', 'voile'].includes(N) || o.service ? 'aucun' : 'points');
        if (m === 'points') for (const [x, y, r] of [[-.62, .34, 2.6], [-.16, .74, 3], [.42, .56, 2.6], [.82, .16, 1.9], [.06, .24, 2.1], [-.94, .02, 1.5]]) tache(x * W, y * CH.haut + 1, r, r * .82);
        else if (m === 'etoiles') for (const [x, y] of [[-.5, .4], [.1, .7], [.62, .32], [0, .2]]) RC.poser(P, ['..s..', '.sss.', 'sssss', '.s.s.'], ...ici(x * W - 2, y * CH.haut - 1), { s: [M, .88] });
        else if (m === 'anneaux') for (const q of [.3, .66]) { const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 6 - 1; pts.push(ici(u * W * (1.14 - q * .5), CH.haut * q * (1 - u * u * .5) + 1)); } P.path(pts, M, .78); P.path(pts.map(([x, y]) => [x, y + 1]), M, .6); }
        else if (m === 'rayures') for (const x of [-.72, -.36, 0, .36, .72]) P.path([ici(x * W * .2 + (CH.dx || 0) * .6, CH.haut * .86), ici(x * W * .7, CH.haut * .5), ici(x * W * 1.02, .4)], M, .66);
        if (N === 'cloche') for (const [x, l] of [[-10, 3.4], [-3, 4.4], [5, 3]]) P.begin().lock(x, 4, .2, l * (1 + .16 * sin(p.ph * TAU + x)), 2.4).commit('Al', { bias: -.18, edge: 1 });
        // la morille habitée : une lumière par chambre, on s'endort à tour de rôle
        if (o.fenetres) { const O = ap(A, 0, 0); P.use(null); for (const [i, k, d] of [[1, -1, 0], [-1, -2, .3], [1, -3, .55], [-1, -4, .8], [-1, -1, .1], [1, -4, .4]]) { const n = p.dort ? d === .55 : (p.ph + d) % 1 > .18; RC.poser(P, n ? d === .55 ? ['hhhh', 'hkkh', 'gkkg', 'gkkg'] : i > 0 ? ['hhkh', 'hhkh', 'kkkk', 'ggkg'] : ['aahh', 'aahh', 'aagg', 'aagg'] : ['kkkk', 'kkkk', 'kkkk', 'kkkk'], O[0] + i * 5.2 - (k & 1) * 2.6 + 1.3, O[1] + k * 5 + 1.2, { h: ['G', .82], g: ['G', .6], k: ['ink', .24], a: ['C', .5] }); } P.use(A); }
        if (N === 'touffe') { petit(P, p, -13.6, -9.4, 6.4, -.2, 0); petit(P, p, 13.4, -8, 4.8, .2, 1); }
        // le chapeau du scribe : des mèches blanches, le bord qui fond en encre
        if (N === 'encre') { for (const [x, y] of [[-6, -14], [-1, -18], [5, -16], [-8, -8], [-2, -10], [4, -9], [8, -11]]) { const q = ici(x, y); P.begin().lock(q[0], q[1], sign(x) * 1.4, 5, 3.6).commit('A', { edge: 1, bias: .06 }); } P.begin().poly([[-15, -1], [-10, -4.4], [-7, 0], [-3, -4], [0, -.6], [4, -4.6], [7, -.6], [11, -4], [15, -1], [15, 8], [-15, 8]], { bevel: 0 }).commit('hJais', { only: [c], bias: -.08 }); for (const [x, l, d] of [[-11.4, 9, 0], [-8, 5, .4], [9.4, 5, .7], [12.4, 9, .2]]) { const u = (p.ph + d) % 1; P.begin().lock(x, 3, -p.v * 2, l * (.7 + .4 * u), 3).commit('hJais', { edge: 1, bias: .02 }); if (u > .5) P.begin().ball(x - p.v * 4, 3 + l + (u - .5) * (u - .5) * 90, 1.3, 1.6).commit('hJais', { bias: .1 }); } P.line(6, 1, 9, 0, 'hAzur', .8, { on: 1 }); }
        if (N === 'voile') dentelle(P, p, H + 2, M, luit, 1);
        if (o.service && !(g.casque >= 0)) the(P, p, CH.haut); if (RC.rang(g) >= 2) RC.ornement(P, g, -W * .82, -4, -.9, 1);
      }
      if (!(o.service && !(g.casque >= 0))) RC.coiffe(P, g, p, truffe ? 0 : CH.dx || 0, truffe ? 3.4 : CH.haut + 4.6, truffe ? 8 : 6, CH.dx ? -.5 : 0); P.use(null);
      // le bras de devant et l'arme, plus bas que le visage
      const eN = T(-L * .66, bot ? -H * .52 : -H * .27), h = T(L * .5 + (bot ? 10 : 8), bot ? -H * .42 : -H * .2); h[0] += p.hx; h[1] += p.hy; RC.arme(P, g, h[0], h[1], p.wa, { seconde: [h2[0], h2[1], p.wb] }); RC.bras(P, 'B', eN, h, 1.6, { l: 8, mm: K, main: 2.5 });
      if (g.armure >= 0) { P.begin().ball(eN[0] - .6, eN[1] - .6, 3.4, 3).commit(K, { shadow: [1, 1, .2] }); if (RC.rang(g) !== 2) RC.ornement(P, g, eN[0] - .8, eN[1] - 2.2, -.5, .8); }
      const r = { hand: h, head: ap(A, CH.dx || 0, CH.haut), eye: ap(A, 3, ey), mouth: ap(A, 4, ey + 4), chest: T(1, -H * .3) }; if (o.lampe || o.fenetres) r.light = [tete[0], tete[1] - 4, o.fenetres ? '#ffcf6a' : '#a8fcf0', 34, .4]; return r;
    },
  });
});
