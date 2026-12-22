/* betes-galeries.js : les bêtes des Galeries noyées. La chauve-souris des puits (chaude, vive), le mineur noyé (froid, lent),
   et la Mère des Ombres, qui porte ses ailes comme une robe et des lampes volées comme des bijoux. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { xf, mul, ap, ik, chain, spline, lerp } = RIG, { K, ACTORS } = RIG.CLIPS, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos;

  RIG.mat('chauvePoil', '#1a0a12', ['#2a121c', '#4c2228', '#7a3a30', '#a85c3c', '#d48c54', '#f4c688'], { amb: .14, dif: .68 });
  RIG.mat('chauveAile', '#200a18', ['#3a1426', '#642232', '#98383a', '#cc6242', '#f09c5c', '#ffd494'], { amb: .16, dif: .62 });
  RIG.mat('noyePeau', '#12202a', ['#24404a', '#42666a', '#6c9088', '#9cb8a2', '#ccdcbc', '#f0f6da'], { amb: .2, dif: .6, spec: .24, pow: 9 });
  RIG.mat('noyeDrap', '#0b1226', ['#141f3a', '#223456', '#365074', '#547694', '#80a2b4', '#b8d2d2'], { amb: .16, dif: .62, spec: .14, pow: 8 });
  RIG.mat('noyeAlgue', '#04140f', ['#0a2a1e', '#16482c', '#2e6e36', '#5c9a40', '#a0c858'], { amb: .2, dif: .6, spec: .2, pow: 9 });
  RIG.mat('mereFourrure', '#07040f', ['#110b20', '#1f1636', '#352853', '#554278', '#8068a4', '#b8a4d0'], { amb: .12, dif: .68 });
  RIG.mat('mereRobe', '#0b0418', ['#190a30', '#2e1248', '#4e1e62', '#7a3078', '#ae4e88', '#e08a9c'], { amb: .14, dif: .62 });
  RIG.mat('merePeau', '#1c0f2c', ['#3c2850', '#6c527c', '#a288a6', '#d2bcc8', '#f2e4e2', '#ffffff'], { amb: .24, dif: .6 });

  /* ---------- l'aile, la même pour toutes ----------
     a = [bras, avant-bras, premier doigt, écart entre doigts, longueur] : des angles, 0 = vers le dehors, positif = vers le bas */
  function plis(S, sg, a, L) {
    const d = (p, r, t) => [p[0] + sg * cos(t) * r, Math.min(p[1] + sin(t) * r, -.6)], E = d(S, L[0], a[0]), W = d(E, L[1], a[1]);
    return { S, E, W, sg, F: [0, 1, 2, 3].map((i) => d(W, L[2 + i] * a[4], a[2] + i * a[3])) }; // le sol arrête la membrane
  }
  const mi = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  /* o : m membrane, os fourrure du bras, r grosseur, b décalage de ton, B attache au corps, creux des festons, trous [panneau: profondeur] */
  function aile(P, g, o) {
    const { S, E, W, F, sg } = g, pts = F.concat([o.B]), r = o.r, b = o.b || 0;
    for (let i = 3; i >= 0; i--) {
      const A = pts[i], C = pts[i + 1], O = i === 3 ? E : W, c = o.creux || .22, f = (t, k) => mi(mi(A, C, t), O, k), d = (o.trous || {})[i];
      const bord = d ? [f(.2, c * .7), f(.4, c), f(.46, d), f(.56, c * 1.1), f(.8, c * .7)] : [f(.22, c * .7), f(.5, c), f(.78, c * .7)];
      P.begin().poly([W, A, ...bord, C, ...(i === 3 ? [S, E] : [])], { flat: i & 1 ? [.42 * sg, .1] : [-.2 * sg - .16, -.32] }).commit(o.m, { bias: b - .05 * i, edge: 1, tex: o.tex, at: o.tex ? W : null });
      if (!o.tex) P.begin().poly([W, A, bord[0], f(.24, .5)], { bevel: 0 }).shade(-.13, [P.order]); // le pli, dans l'ombre du doigt (une grande aile est plissée par tex)
      const m = f(.62, c * 1.3); P.line(...mi(W, m, .34), ...m, null, .1);
    }
    for (let i = 3; i >= 0; i--) { const k = mi(mi(W, F[i], .5), pts[i + 1], -.05); P.begin().limb(...W, r * .5, ...k, r * .38).limb(...k, r * .38, ...F[i], r * .24).commit(o.m, { bias: b + .1, edge: 1 }); }
    P.begin(r * .5).limb(...S, r * 1.5, ...E, r * .95).limb(...E, r * .95, ...W, r * .72).commit(o.os, { bias: b + .06, shadow: [0, 1, .16] });
    P.begin().lock(W[0], W[1], sg * r * 1.2, -r * 3, r * 1.1, sg * .5).commit('claw', { bias: b + .16 }); // le pouce, une griffe
  }
  const clip = (B) => (n, fps, o, pose) => Object.assign({ n, fps, pose: (t) => Object.assign({}, B, pose(t)) }, o);

  /* ================= LA CHAUVE-SOURIS DES PUITS ================= */
  const PO = 'chauvePoil', AI = 'chauveAile', LC = [7, 9, 17, 22, 23, 20];
  function chauve(P, p) {
    const T = xf(p.x, -34 + p.y, p.lean), at = (x, y) => ap(T, x, y);
    aile(P, plis(at(-3, -5), -1, p.aF, LC), { m: AI, os: PO, r: 1.7, b: -.16, B: at(-3, 6), creux: .2, trous: { 1: .5 } });
    const g = p.griffes, serre = (x, y, b) => { // pattes : repliées, ou lancées en avant
      const k = at(x - 3 * g, y + 3), e = at(x + lerp(1, -13, g), y + lerp(6, 5.6, g)); P.begin(1).limb(...at(x, y), 2.6, ...k, 1.8).limb(...k, 1.6, ...e, 1.1).commit(PO, { bias: b });
      for (const d of [-.7, 0, .7]) { const a = lerp(PI / 2, PI, g) + p.lean + d * (.6 + .5 * g); P.begin().lock(e[0], e[1], cos(a) * (4.6 + 2 * g), sin(a) * (4.6 + 2 * g), 2.2, .8).commit('claw', { bias: b + .2 }); } };
    serre(-1, 6, -.16);
    // corps : une boule de poil serrée, la gorge claire
    P.use(T).begin(2.4).ball(0, 0, 6.4, 8.4, -.15).ball(-2, -5, 5.6, 5); for (const [x, y, dx, dy] of [[4, -4, 4, 2.4], [5, 1, 3.6, 3.6], [3, 6, 2.4, 4.4]]) P.lock(x, y, dx, dy, 4, .5); const c = P.commit(PO, { bias: -.02 });
    for (const [x, y, dx, dy, w] of [[-4, 1, -.6, 7, 4.4], [-1, 2, .4, 7, 4.4], [-5, -4, -2, 7, 4.6], [-1.6, -4, -.4, 7.4, 4.6]]) P.begin().lock(x, y, dx, dy, w, .5).commit(PO, { edge: 1, bias: .12 });
    P.use(null); serre(2, 6.6, 0);
    aile(P, plis(at(3, -5), 1, p.aN, LC), { m: AI, os: PO, r: 2, b: .04, B: at(3, 7), creux: .18, trous: { 2: .52 } });
    // tête de gargouille
    const H = mul(T, xf(-5.4, -8.6, p.head)), h = (x, y) => ap(H, x, y), J = p.jaw, o = p.oreille; P.use(H);
    const E = (x, y, a, l, w) => { const c = cos(a), s = sin(a), q = (u, v) => [x + u * c - v * s, y + u * s + v * c]; return [q(0, -w), q(l * .34, -w * 1.32), q(l * .72, -w * .8), q(l, w * .3), q(l * .6, w * .74), q(l * .2, w * .9), q(0, w)]; };
    P.begin().poly(E(-2.4, -3.4, -2.1 - o * .5, 14, 3.4), { bevel: 1.6 }).commit(PO, { bias: -.14 }); P.begin().poly(E(-2.6, -4, -2.1 - o * .5, 11, 2), { bevel: 1 }).commit(AI, { edge: 0, bias: -.18 });
    P.begin().poly([[-6.4, 2], [1, 1], [1, 4 + J * 2], [-5.4, 3.4 + J * 4]], { bevel: 0 }).commit('maw', { bias: -.1 }); // gueule
    P.begin(1).limb(1.4, 3 + J * 1.4, 2.4, -5.4, 4 + J * 4, 1.6).commit(PO, { bias: -.06 });
    P.begin().lock(-4.8, 3.6 + J * 3.6, -.4, -3, 1.6).commit('fang', { edge: 0 }); P.begin().lock(-1.6, 3.4 + J * 2.6, 0, -2.4, 1.4).commit('fang', { edge: 0, bias: -.2 });
    P.begin(1.4).ball(0, -.6, 5.8, 5.2).ball(-4.4, .8, 3.6, 2.8).commit(PO, { bias: .06, shadow: [0, 1, .2] });
    P.begin().lock(-6, 2.4, -.6, 4, 2).commit('fang', { edge: 1 }); P.begin().lock(-2.6, 2.8, 0, 3, 1.7).commit('fang', { edge: 1, bias: -.12 });
    P.begin().poly([[-9.4, -.4], [-8.6, -3], [-7, -6], [-5.6, -2.6], [-5.6, 1], [-8, 1.6]], { bevel: 1 }).commit('scar', { edge: 1, bias: -.06 }); P.dot(-8.6, -.4, 'ink', .1); P.dot(-6.8, .2, 'ink', .1); // feuille nasale
    P.begin().poly([[-6.4, -4.6], [-1, -5.6], [2, -3.4], [-1, -3.2], [-5.4, -2.6]], { bevel: .8 }).commit(PO, { edge: 0, bias: .2 }); // arcade de pierre
    if (p.eye === 'shut') P.path([[-4.6, -1.6], [-1.8, -1.8]], 'ink', .1); else { P.stamp(['kkkk', 'abck', '.bk.'], -5.2, -3, { k: ['ink', .1], a: ['eyeA', .95], b: ['eyeA', .6], c: ['eyeA', .3] }); }
    P.begin().poly(E(1.6, -3, -1.05 + o * .6, 17, 4), { bevel: 2 }).commit(PO, { bias: .06 }); P.begin().poly(E(1.4, -3, -1.08 + o * .6, 13.6, 2.4), { bevel: 1.4 }).commit(AI, { edge: 0, bias: -.04 });
    for (const [a, l] of [[-1.2, 11], [-.95, 10]]) P.line(2, -4, 2 + cos(a + o * .6) * l, -3 + sin(a + o * .6) * l, null, -.16);
    P.begin().lock(3.4, 0, 4.6, 2.6, 4, .6).commit(PO, { edge: 1, bias: .06 }); P.use(null);
    return { eye: h(-3.4, -2), mouth: h(-6, 3), nose: h(-9, -1), chest: at(-1, 0) };
  }
  /* un battement : h = −1 ailes en bas, +1 en haut ; la main traîne derrière le bras */
  const bat = (h, m) => [lerp(.45, -.95, h * .5 + .5), lerp(.4, -1.1, h * .5 + .5), lerp(.62, -.95, m * .5 + .5), lerp(.42, .62, m * .5 + .5), 1];
  const ailes = (a, k = 1) => ({ aN: bat(sin(a) * k, sin(a - .95) * k), aF: bat(sin(a - .35) * k * .9 + .08, sin(a - 1.35) * k) });
  const C0 = { x: 0, y: 0, lean: 0, head: 0, jaw: .25, oreille: 0, griffes: 0, aN: bat(0, 0), aF: bat(0, 0) }, cc = clip(C0);
  const HAUT = [-1.2, -1.3, -1.35, .62, 1.05], PIQUE = [-.85, -.4, -.7, .3, 1.15], BAS = [.6, .7, .95, .36, 1];
  ACTORS.chauve = {
    pen: [170, 150, 85, 110], light: [-.5, -.7, .55], rim: [1, -1], draw: chauve,
    fight: { front: 20, hit: [10, 34], reach: 38, shadow: [40, 6, 0], chips: ['#a85c3c', '#642232'], vole: 30 },
    clips: {
      repos: cc(20, 15, { loop: true }, (t) => { const a = t * TAU * 2; return Object.assign(ailes(a), { y: 2.6 * sin(a - 1.7) + 1.2 * sin(t * TAU), x: 1.2 * sin(t * TAU + 1), lean: .05 * sin(a - 2), head: .08 * sin(t * TAU + 2) - .04 * sin(a - 2), jaw: t > .55 && t < .8 ? .7 : .2, oreille: t > .3 && t < .42 ? .5 : .1 * sin(a), griffes: .1 }); }),
      course: cc(10, 18, { loop: true }, (t) => { const a = t * TAU; return Object.assign(ailes(a, 1.1), { y: 4 * sin(a - 1.7), lean: -.32 + .1 * sin(a - 1.4), head: .2 - .08 * sin(a), jaw: .3, oreille: .9 + .3 * sin(a - 1), griffes: .25 }); }),
      attaque: cc(22, 30, { hit: .42, next: 'repos' }, (t) => ({
        x: K(t, [[0, 0], [.24, 9, 'o'], [.42, -15, 'i2'], [.54, -13], [1, 0]]), y: K(t, [[0, 0], [.24, -13, 'o'], [.42, 9, 'i2'], [.56, 5], [.8, -4], [1, 0]]), lean: K(t, [[0, 0], [.24, .5, 'o'], [.42, .16, 'i2'], [.6, .1], [1, 0]]), head: K(t, [[0, 0], [.24, -.3, 'o'], [.42, -.1], [1, 0]]),
        jaw: K(t, [[0, .25], [.24, .6], [.38, 1.3, 'o'], [.6, .8], [1, .25]]), oreille: K(t, [[0, 0], [.2, 1, 'o'], [.6, 1], [1, 0]]), griffes: K(t, [[0, .1], [.24, .2], [.4, 1.1, 'o'], [.62, .9], [1, .1]]),
        aN: K(t, [[0, C0.aN], [.24, HAUT, 'o'], [.4, PIQUE, 'i2'], [.5, PIQUE], [.7, BAS], [1, C0.aN]]), aF: K(t, [[0, C0.aF], [.26, HAUT, 'o'], [.42, PIQUE, 'i2'], [.52, PIQUE], [.74, BAS], [1, C0.aF]]),
      })),
      touche: cc(9, 24, { next: 'repos' }, (t) => ({ x: K(t, [[0, 0], [.25, 8, 'o'], [1, 0]]), y: K(t, [[0, 0], [.25, 4, 'o'], [1, 0]]), lean: K(t, [[0, 0], [.25, .55, 'o'], [1, 0]]), head: K(t, [[0, 0], [.25, .4, 'o'], [1, 0]]), jaw: 1.1 * (1 - t) + .2, oreille: 1.2 * (1 - t), eye: t < .6 ? 'shut' : '', griffes: .4, aN: K(t, [[0, C0.aN], [.25, [-.2, -1.3, 1.2, .2, .8], 'o'], [1, C0.aN]]), aF: K(t, [[0, C0.aF], [.3, HAUT, 'o'], [1, C0.aF]]) })),
      mort: cc(16, 19, { hold: true }, (t) => ({
        x: K(t, [[0, 0], [.22, 7, 'o'], [1, 9]]), y: K(t, [[0, 0], [.2, -7, 'o'], [.62, 27, 'i2'], [.72, 24, 'o'], [.82, 27, 'i2'], [1, 27]]), lean: K(t, [[0, 0], [.2, .4, 'o'], [.62, -1.2, 'i2'], [1, -1.35]]), head: K(t, [[0, 0], [.2, .5], [.62, .5], [1, .9]]), jaw: K(t, [[0, 1.2], [.6, .9], [1, .4]]), oreille: K(t, [[0, .4], [.5, 1.4], [1, 1]]), griffes: .1, eye: t > .16 ? 'shut' : '',
        aN: K(t, [[0, C0.aN], [.2, HAUT, 'o'], [.55, [-1.25, -1.3, -1.4, .3, .9], 'io'], [.66, [-.2, .1, -.2, .16, 1], 'i2'], [1, [-.12, .34, -.02, .1, .96]]]), aF: K(t, [[0, C0.aF], [.2, HAUT, 'o'], [.55, [-1.0, -1.5, -1.5, .3, .9]], [.7, [-.3, -.1, .1, .1, .9], 'i2'], [1, [-.12, .3, .04, .06, .86]]]),
      })),
    },
  };

  /* ================= LE MINEUR NOYÉ ================= */
  const PN = 'noyePeau', DR = 'noyeDrap', AL = 'noyeAlgue';
  const algue = (P, x, y, l, a, w, b) => { const c = chain(x, y, PI / 2 + a * .4, l, 4, a * .9, .24, x + a * 3, 2).map((q) => { const e = ap(P.T, q[0], q[1])[1] - P.oy; return e > -.6 ? [q[0], q[1] - e - .6] : q; }); // rien ne passe sous le sol
    P.begin(.6); for (let i = 0; i < 4; i++) P.limb(c[i][0], c[i][1], w * (1 - i * .17), c[i + 1][0], c[i + 1][1], w * (.83 - i * .17)); P.commit(AL, { edge: 1, bias: b - .08 }); };
  function jambeN(P, hx, hy, f, b) {
    const k = ik(hx, hy, f[0] + 1, f[1] - 5, 9, 8.4, 1), c = cos(f[2] || 0), s = sin(f[2] || 0), q = (x, y) => [f[0] + x * c - y * s, f[1] + x * s + y * c];
    P.begin(1.6).limb(hx, hy, 6, k.x, k.y, 4.8).limb(k.x, k.y, 4.8, k.ex, k.ey, 4.4).commit('dark', { bias: b + .12 }); P.path([[k.x - 3, k.y - 1], [k.x + 1, k.y + .6], [k.x + 3, k.y - 1]], null, -.2);
    P.begin(1).limb(...q(1.4, -6), 4, ...q(1.4, -2.4), 3.6).limb(...q(1, -2.4), 3, ...q(-5, -2), 2.6).commit('boots', { bias: b + .1 }); P.line(...q(-7, -.6), ...q(4, -.6), 'boots', .06); P.line(...q(-1.6, -6.4), ...q(4.4, -7), 'boots', .7 + b);
  }
  function noye(P, p) {
    const T = xf(p.x + 1, -20 + p.y, p.lean), at = (x, y) => ap(T, x, y), v = p.algue, S = at(4, -17), g = p.glow, a = p.pic;
    // flaque et gouttes : il fuit
    P.begin().ball(p.x * .5, -.4, 19, 1.3).commit('water', { bias: .04, edge: 0 }); for (const [x, w] of [[-13, 5], [7, 6]]) P.line(x, -1, x + w, -1, 'water', .85);
    // la pioche, traînée derrière lui
    const hn = p.hN, M = xf(hn[0], hn[1], a), pioche = () => { P.use(M).begin().limb(-6, 0, 1.1, 25, 0, 1.4).commit('wood', { bias: .06 }); for (const x of [6, 15]) P.line(x, -1, x, 1, null, -.24);
      P.begin().poly(spline([[23, -2.4], [21.6, -8], [17.6, -14.4], [24.4, -9.4], [28, -2], [28, 2.4], [26, 7.6], [21, 11.6], [22.6, 6.6], [23, 2]], true, 3), { bevel: 1.6 }).commit('rust', { bias: -.08 }); P.path([[19.6, -12.4], [24.4, -7.4], [27, -1]], 'rust', .74); P.dot(26, 4, 'm3', .6); P.dot(24.4, 7, 'm3', .5); P.use(null); algue(P, ...ap(M, 24, 1), 9, v, 1.2, 0); };
    // bras du fond, tendu comme pour demander
    { const s = at(-4, -16), k = ik(s[0], s[1], p.hF[0], p.hF[1], 10, 10, 1); P.begin(1.4).limb(...s, 4.6, k.x, k.y, 3.8).limb(k.x, k.y, 3.8, lerp(k.x, k.ex, .6), lerp(k.y, k.ey, .6), 3.8).commit(DR, { bias: -.16 }); P.begin(1).limb(lerp(k.x, k.ex, .6), lerp(k.y, k.ey, .6), 2.4, k.ex, k.ey, 2.8).commit(PN, { bias: -.14 });
      const d = Math.atan2(k.ey - k.y, k.ex - k.x); for (const q of [-.5, 0, .5]) P.begin().limb(k.ex, k.ey, 1.2, k.ex + cos(d + q + p.main) * 5, k.ey + sin(d + q + p.main) * 5, .8).commit(PN, { bias: -.08, edge: 1 }); algue(P, k.x, k.y + 2, 8, v, 1.1, -.1); }
    jambeN(P, ...at(3.6, 1), p.fF, -.16); if (!p.devant) pioche(); jambeN(P, ...at(-2, 1.4), p.fN, 0);
    // tronc gonflé d'eau, chemise qui craque
    P.use(T).begin(3).ball(-3.4, -5, 10, 8.6).ball(.6, -13, 9, 7.6).ball(5, -15.4, 7, 6.4).commit(DR, { shadow: [0, 1, .2] }); const t = P.order;
    for (const q of [[[-13, -4], [-9, -2.6], [-4, -3]], [[-11, 0], [-6, 1.4], [0, .6]], [[-8, -9], [-4, -8], [0, -8.6]], [[4, -8], [7, -5], [7, -1]]]) P.path(q, null, -.17);
    P.begin().poly([[-10.6, 2], [-9.4, -4.4], [-6.6, 2.4]], { bevel: 0 }).commit(PN, { only: [t] }); P.dot(-8.8, .6, PN, .1); P.dot(-9.4, -5.6, 'gold', .6); P.dot(-9.2, -9, 'gold', .5); // un bouton a sauté
    P.begin().poly([[-1, -20], [2, -20.6], [4.4, -12], [3, 2], [0, 2.4], [1.4, -11]], { bevel: 1 }).commit('leather', { only: [t], bias: -.02, relief: true }); P.dot(1.6, -3, 'gold', .8); P.dot(2, -4, 'gold', .5); // bretelle
    P.begin().poly([[-12.6, 1], [-4, 3.4], [6.4, 2], [6, 5], [-4, 6.4], [-11, 4]], { bevel: 1 }).commit('leather', { edge: 1 }); P.begin().poly([[-9.6, 1.6], [-6, 2.6], [-6, 6], [-9.6, 5]], { bevel: .8 }).commit('gold', { edge: 1, bias: -.14 });
    P.use(null);
    // tête : le visage lourd, le casque qui brille encore
    const H = mul(T, xf(-5.4, -22, p.head)), h = (x, y) => ap(H, x, y); P.use(H);
    P.begin(1.6).ball(-1, -3.6, 6.8, 6).ball(-2.6, .6, 5.6, 4.4).ball(4, 1, 4, 4).commit(PN, { shadow: [0, 1, .3] }); P.begin().ball(3.8, -2.6, 1.5, 2.2).commit(PN, { edge: 1, bias: -.1 });
    P.begin().poly([[-8.4, -3], [-10.6, .4], [-9, 1.8], [-6.4, .8]], { bevel: 1.2 }).commit(PN, { edge: 1, bias: -.02 }); // nez
    P.begin().poly([[-8.4, -5.4], [-4, -5.8], [-1, -3], [-3, -.6], [-6.6, -1.2]], { bevel: 0 }).shade(-.24); // l'œil, creux et triste
    if (p.eye === 'shut') P.path([[-7, -2.8], [-4, -2]], 'ink', .1); else P.stamp(['kk...', 'wwkk.', 'wgwwk', '.kkk.'], -7.8, -4.8, { k: ['ink', .1], w: ['eyewhite', .8], g: [g > .3 ? 'g3' : 'iris', .8] });
    P.path([[-5.4, -.8], [-5, 1.6]], 'water', .8); // une larme, ou de l'eau
    { const J = p.jaw; P.begin().poly([[-8.6, 2.6], [-4, 2.2], [-3, 3.4 + J * 2], [-7.8, 4 + J * 3]], { bevel: 0 }).commit('ink', { edge: 1, bias: -.3 }); }
    for (const [x, y, l, d] of [[-6.6, 5, 6, .3], [-4, 5.4, 11, .1], [-.6, 4.6, 13, 0], [2.6, 3.6, 8, -.1]]) algue(P, x, y, l, v + d * .6, 1.7, .06); // barbe d'algues
    P.begin().poly(spline([[-10.6, -5.8], [-8, -12], [-1, -14.4], [5.6, -11.6], [7.8, -5.4], [0, -7.2]], true, 3), { bevel: 3.4, curve: .5 }).commit('iron', { bias: .04, shadow: [0, 1, .3] }); P.path([[-3, -13.6], [-2.4, -8]], null, -.14); P.path([[1, -13.6], [2.6, -8.4]], 'rust', .55); P.dot(3, -9.6, 'rust', .7); P.dot(4, -8.6, 'rust', .5);
    P.begin().poly([[-13.6, -5.4], [-9, -7.6], [0, -7.8], [9.4, -5], [8, -3.6], [-1, -5.6], [-12, -4]], { bevel: 1 }).commit('iron', { bias: .12, shadow: [0, 1, .3] });
    P.begin().poly([[-12.6, -12.4], [-7.4, -13.4], [-6.8, -7.8], [-12, -7]], { bevel: 1 }).commit('rust', { bias: .14 }); P.begin().ball(-12, -9.8, 2, 2.8, .1).commit('g3', { glow: .1 + .55 * g, edge: 1 }); P.dot(-12.6, -10.6, 'g3', .1 + .9 * g); P.dot(-12.6, -9.6, 'g3', .1 + .9 * g); // la lampe
    for (const [x, y, l] of [[6.6, -6, 13], [3.6, -9, 9]]) algue(P, x, y, l, v, 1.5, -.02); P.use(null);
    if (p.devant) pioche();
    // bras proche, la main sur le manche
    { const k = ik(S[0], S[1], hn[0], hn[1], 11, 11, p.coude), m = [lerp(k.x, k.ex, .5), lerp(k.y, k.ey, .5)]; P.begin(1.6).limb(...S, 5.6, k.x, k.y, 4.6).limb(k.x, k.y, 4.6, ...m, 4.8).commit(DR, { shadow: [-1, 1, .24], bias: .04 }); P.path([[k.x - 3, k.y - 2], [k.x + 1, k.y], [k.x + 3, k.y - 2]], null, -.18);
      P.begin(1.4).limb(...m, 3, k.ex, k.ey, 3).ball(k.ex, k.ey, 3.4, 3).commit(PN, { edge: 1, bias: .04 }); for (const d of [-1.6, 0, 1.6]) P.line(...ap(M, d, -2), ...ap(M, d + .4, 1.6), null, -.2); algue(P, S[0] - 1, S[1] - 4, 12, v * 1.1, 1.8, .06); algue(P, S[0] + 3, S[1] - 2, 9, v, 1.4, -.06); }
    for (const [x, y, d] of [[...h(-11, -4), 0], [...at(-10, 4), .37], [...hn, .7]]) { const q = (p.goutte + d) % 1; if (q < .72) { const yy = lerp(y + 2, 0, (q / .72) ** 2); P.dot(x, yy, 'water', .92); if (q > .2) P.dot(x, yy - 1, 'water', .6); } else if (q < .86) { P.dot(x - 2, -2, 'water', .9); P.dot(x + 2, -2.6, 'water', .8); } }
    const L = h(-12, -9.8); return { eye: h(-6, -3), mouth: h(-7, 3), nose: h(-10, 0), chest: at(-2, -10), light: [L[0], L[1], '#58ebc4', 20, .8 * g] };
  }
  const N0 = { x: 0, y: 0, lean: -.14, head: .12, jaw: .3, glow: 1, algue: 0, fN: [-6, 0, 0], fF: [7, -.6, 0], hN: [15, -20], pic: .6, hF: [-19, -24], main: .5, goutte: 0, coude: -1 }, nn = clip(N0);
  const marche = (t, c, z) => { const q = (t % 1 + 1) % 1; return q < .62 ? [c - 6 + q / .62 * 13, z, 0] : [c + 7 - (q - .62) / .38 * 13, z - 3.4 * sin((q - .62) / .38 * PI), .3 * sin((q - .62) / .38 * PI)]; };
  ACTORS.noye = {
    pen: [170, 130, 85, 116], light: [-.5, -.7, .55], rim: [1, -1], draw: noye,
    fight: { front: 20, hit: [10, 28], reach: 38, shadow: [52, 8, 2], chips: ['#80a2b4', '#2e6e36'] },
    clips: {
      repos: nn(20, 11, { loop: true }, (t) => { const a = t * TAU, b = sin(a); return { y: .6 + .6 * b, lean: -.14 + .02 * sin(a - .6), head: .12 + .06 * sin(a - 1.1), hF: [-19 - .6 * b, -23 + 1.6 * sin(a - 1)], hN: [15, -20 + .5 * b], main: .5 + .16 * sin(a - 1.6), jaw: .3 + .3 * Math.max(0, b), algue: .14 * sin(a - 1.8), goutte: t, glow: t > .62 && t < .68 ? .3 : t > .72 && t < .76 ? .5 : 1 }; }),
      course: nn(16, 20, { loop: true }, (t) => { const a = t * TAU; return { y: .8 - 1.2 * Math.abs(sin(a + .3)), x: -.8 * sin(a * 2), lean: -.2 + .06 * sin(a), head: .16 - .07 * sin(a - .7), fN: marche(t, -1, 0), fF: marche(t + .5, 1, -.6), hN: [16 + 1.4 * sin(a), -20 + .8 * sin(a * 2)], pic: .6 + .04 * sin(a * 2 + 1), hF: [-20 + 1.2 * sin(a), -26 + 2 * sin(a - .8)], main: .4, algue: .22 + .26 * sin(a - 1.4), goutte: t }; }),
      attaque: nn(24, 30, { hit: .42, next: 'repos' }, (t) => ({
        x: K(t, [[0, 0], [.26, 5, 'o'], [.42, -8, 'i2'], [.64, -7], [1, 0]]), y: K(t, [[0, .6], [.26, -1, 'o'], [.42, 3.4, 'i2'], [.64, 2.6], [1, .6]]), lean: K(t, [[0, -.14], [.26, .3, 'o'], [.42, -.52, 'i2'], [.5, -.44, 'o'], [.66, -.46], [1, -.14]]), head: K(t, [[0, .12], [.26, -.2, 'o'], [.42, .3], [1, .12]]), jaw: K(t, [[0, .3], [.3, 1.4, 'o'], [.46, 1], [1, .3]]),
        hN: K(t, [[0, N0.hN], [.1, [21, -24]], [.26, [15, -56], 'o'], [.34, [-8, -58], 'i2'], [.42, [-23, -22], 'l'], [.66, [-22, -21]], [.78, [0, -33]], [.9, [12, -28]], [1, N0.hN]]), pic: K(t, [[0, .6], [.1, .7], [.26, -.7, 'o'], [.34, -2, 'i2'], [.42, -3.76, 'l'], [.66, -3.78], [.72, -3.6], [.86, -5.2], [1, .6 - TAU]]), devant: t > .28 && t < .8, coude: t > .3 && t < .8 ? 1 : -1,
        hF: K(t, [[0, N0.hF], [.26, [-10, -44], 'o'], [.42, [-22, -20], 'i2'], [.66, [-22, -20]], [1, N0.hF]]), fN: K(t, [[0, N0.fN], [.26, [-5, -4, .3], 'o'], [.4, [-14, 0, 0], 'i2'], [.72, [-14, 0, 0]], [1, N0.fN]]), algue: K(t, [[0, 0], [.2, -.5], [.34, .9], [.46, 1.2], [.58, -.7], [.74, .3], [1, 0]]), goutte: t, glow: K(t, [[0, 1], [.3, 1.4], [1, 1]]),
      })),
      touche: nn(9, 24, { next: 'repos' }, (t) => ({ x: K(t, [[0, 0], [.24, 4, 'o'], [1, 0]]), lean: K(t, [[0, -.14], [.24, .16, 'o'], [1, -.14]]), head: K(t, [[0, .12], [.26, .55, 'o'], [1, .12]]), jaw: K(t, [[0, .3], [.2, 1.3, 'o'], [1, .3]]), eye: t < .5 ? 'shut' : '', hF: K(t, [[0, N0.hF], [.26, [-20, -36], 'o'], [1, N0.hF]]), algue: K(t, [[0, 0], [.2, -.9, 'o'], [.5, .7], [1, 0]]), goutte: t, glow: K(t, [[0, 1], [.16, .1], [.4, .7], [.5, .2], [1, 1]]) })),
      mort: nn(17, 19, { hold: true }, (t) => ({ // à genoux d'abord, puis la face contre terre ; la lampe s'éteint en dernier
        x: K(t, [[0, 0], [.2, 3, 'o'], [.44, 0, 'i2'], [.74, 6, 'i2'], [1, 6]]), y: K(t, [[0, .6], [.2, 0, 'o'], [.44, 10, 'i2'], [.52, 9], [.76, 7, 'i2'], [1, 7.4]]), lean: K(t, [[0, -.14], [.2, .14, 'o'], [.44, -.2, 'i2'], [.52, -.12, 'o'], [.76, -1.36, 'i2'], [.84, -1.26, 'o'], [.94, -1.34], [1, -1.34]]), head: K(t, [[0, .12], [.2, -.3, 'o'], [.5, .3], [.78, .5, 'i2'], [1, .44]]), jaw: K(t, [[0, .3], [.2, 1.2], [1, .4]]),
        fN: K(t, [[0, N0.fN], [.44, [2, 0, .5], 'i2'], [.76, [16, 0, 1.3], 'i2'], [1, [16, 0, 1.3]]]), fF: K(t, [[0, N0.fF], [.44, [14, -.6, .9], 'i2'], [.76, [22, -.6, 1.4], 'i2'], [1, [22, -.6, 1.4]]]), hN: K(t, [[0, N0.hN], [.2, [20, -24]], [.44, [16, -14], 'i2'], [.76, [-8, -6], 'i2'], [1, [-8, -5]]]), pic: K(t, [[0, .6], [.44, .5], [.7, 0, 'i2'], [.8, -.12], [1, -.1]]), hF: K(t, [[0, N0.hF], [.2, [-18, -36]], [.44, [-14, -20], 'i2'], [.76, [-26, -4], 'i2'], [1, [-26, -3]]]), main: K(t, [[0, .5], [1, 0]]),
        eye: t > .44 ? 'shut' : '', algue: K(t, [[0, 0], [.2, -.5], [.46, .5], [.76, .9], [.9, .2], [1, .3]]), goutte: t * 2, glow: t < .5 ? K(t, [[0, 1], [.2, .4], [.3, 1], [.5, .8]]) : t > .9 ? .05 : t > .82 ? .5 : t > .76 ? .15 : .8,
      })),
    },
  };

  /* ================= LA MÈRE DES OMBRES =================
     Une reine : ses ailes repliées font la robe, ses poignets le col, ses oreilles la couronne. Les lampes volées sont ses bijoux ;
     p.lum en compte les allumées (0 à 5) : elle les souffle une par une avant de crier, elles reviennent quand elle tombe. */
  const FU = 'mereFourrure', RO = 'mereRobe', PM = 'merePeau', LM = [24, 32, 80, 84, 84, 80];
  function lampe(P, x, y, a, l, g) { // chaînette, chapeau, verre, socle
    l = Math.max(1, Math.min(l, -y - 11.5)); P.use(xf(x, Math.min(y, -12.5), a)); for (let i = 0; i < l; i++) P.dot(0, i, 'gold', i & 1 ? .3 : .75);
    P.begin().limb(0, l + 4.4, 2.6, 0, l + 7.4, 2.6).commit(g > .05 ? 'g5' : 'cloth', { glow: .05 + .5 * g, bias: -.1 }); if (g > .05) { P.dot(-.5, l + 6, 'g5', .5 + .5 * g); P.dot(-.5, l + 5, 'g5', .4 + .5 * g); P.dot(-.5, l + 7, 'g5', .3 + .5 * g); } else P.dot(-1.4, l + 4.6, 'cloth', .9);
    P.line(1.4, l + 3, 1.4, l + 8.4, 'ink', .3); P.begin().poly([[-1.6, l], [1.6, l], [3.6, l + 3], [-3.6, l + 3]], { bevel: 1 }).commit('gold', { bias: -.1 }); P.begin().poly([[-3.6, l + 8.6], [3.6, l + 8.6], [3, l + 11], [-3, l + 11]], { bevel: 1 }).commit('gold', { bias: -.14 }); P.use(null);
  }
  function mere(P, p) {
    const T = xf(p.x, -40 + p.y, p.lean), at = (x, y) => ap(T, x, y), lum = (i) => Math.max(0, Math.min(1, p.lum - i)), bal = p.bal;
    const gN = plis(at(8, -31), 1, p.aN, LM), gF = plis(at(-8, -31), -1, p.aF, LM);
    const plisse = (g) => (x, y) => { const d = Math.hypot(x, y); return .1 * sin(Math.atan2(y, x * g.sg) * 34) * Math.min(1, d / 26) + .26 * (d / 84) ** 2 - .08; };
    const voile = (g, a, b, B, tr) => aile(P, g, { m: RO, os: FU, r: 3.4, b, B, creux: .13, trous: a[3] > .22 ? tr : null, tex: plisse(g) });
    const loin = () => voile(gF, p.aF, -.12, p.clos ? at(2, -20) : at(-4, 2), { 1: .3 }), pres = () => voile(gN, p.aN, .02, p.clos ? at(-9, -20) : at(4, 4), { 0: .26, 2: .34 });
    if (!p.clos) { loin(); pres(); }
    // jambes et serres
    for (const [f, hx, b] of [[p.fF, 5, -.14], [p.fN, -3, 0]]) { const h = at(hx, 0), k = ik(h[0], h[1], f[0] + 2, f[1] - 7, 18, 19, 1); h[1] = Math.min(h[1], -9); k.y = Math.min(k.y, -6); P.begin(2).limb(...h, 8, k.x, k.y, 5).limb(k.x, k.y, 4.4, k.ex, k.ey, 2.6).limb(k.ex, k.ey, 2.4, f[0], f[1] - 2.4, 2.4).commit(FU, { bias: b }); for (const d of [-7, -4, -.4]) P.begin().lock(f[0] + d * .5, f[1] - 3, d * .9 - 1, 3, 2.8, -.8).commit('claw', { bias: b + .16, edge: 1 }); }
    // buste : poitrine haute, taille fine, jupe de poils
    P.use(T).begin(4).ball(-1, -26, 13, 12).limb(0, -20, 9.4, 1, -8, 7).ball(1, -1, 11.4, 9).commit(FU, { shadow: [0, 1, .2] });
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5 - (j >> 1); i++) { const x = (-9 + i * 4.7 + (j & 1) * 1.6) * (1 - j * .17); const dx = x * (.7 - j * .2) - 1, dy = (24 - j * 5) * (i & 1 ? .82 : 1.06), h = at(x, 3 - j * 7)[1], e = at(x + dx, 3 - j * 7 + dy)[1], q = e > -1 ? Math.max(.25, Math.min(1, (h + 1) / (h - e))) : 1; // la jupe s'arrête au sol
      P.begin().lock(x, 3 - j * 7, dx * q, dy * q, 7.4, x * .16).commit(FU, { edge: 1, bias: (i & 1 ? -.04 : .06) - .02 * i }); }
    P.use(null);
    if (p.clos) { loin(); pres(); }
    // collerette de fourrure, trois rangs
    P.use(T); for (const [n, y, l, w, b] of [[7, -31, 15, 7.6, -.04], [6, -34, 12, 7.4, .1], [5, -37, 9, 7, .22]]) for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1, a = PI / 2 - u * 1.15, q = l * (i & 1 ? .8 : 1.1); P.begin().lock(u * 10 - 2, y + u * u * 1.6, cos(a) * q, sin(a) * q, w, u * 1.2).commit(FU, { edge: 1, bias: b + (i & 1 ? -.05 : .04) - .05 * u }); }
    P.use(null);
    const C = at(-4, -22); /* une lampe au cœur */ lampe(P, C[0], C[1], p.lean * .3 + bal * .5, 1, lum(0));
    tete(P, p, T);
    // les autres pendent à ses poignets et à sa hanche
    const wN = gN.W, wF = gF.W, hi = at(8, -8);
    lampe(P, wN[0] + 2, wN[1] + 1, bal, 9, lum(1)); lampe(P, wF[0] - 3, wF[1] + 1, bal * 1.2 + .06, 5, lum(2)); lampe(P, wF[0] + 2, wF[1] + 1, bal * .8, 14, lum(4)); if (!p.clos) lampe(P, hi[0], hi[1], bal * .7, 3, lum(3)); else lampe(P, wN[0] - 4, wN[1] + 2, bal * .8, 18, lum(3));
    const H = mul(T, xf(-6, -45, p.head, 1.2)), h = (x, y) => ap(H, x, y), c = at(-4, -14), L = Math.min(1, p.lum / 5);
    return { eye: h(-6, -3), mouth: h(-9, 7), nose: h(-12, 1), chest: at(0, -24), light: L > .02 ? [c[0], c[1], '#ffb347', 26 + 22 * L, .15 + .85 * L] : [...h(-6, -3), '#d2c6ff', 16, .5] };
  }
  function tete(P, p, T) {
    const J = p.jaw, o = p.oreille; P.use(mul(T, xf(-6, -45, p.head, 1.2)));
    const E = (x, y, a, l, w, k) => { const c = cos(a), s = sin(a), q = (u, v) => [x + u * c - (v + k * (u / l) ** 2) * s, y + u * s + (v + k * (u / l) ** 2) * c]; return spline([q(0, -w), q(l * .3, -w * 1.36), q(l * .68, -w * .86), q(l, 0), q(l * .66, w * .7), q(l * .3, w), q(0, w)], true, 2); };
    const oreille = (x, y, a, l, w, k, b) => { P.begin().poly(E(x, y, a, l, w, k), { bevel: 2.6 }).commit(FU, { bias: b + .06 }); P.begin().poly(E(x + cos(a) * 3, y + sin(a) * 3, a, l * .8, w * .55, k * .8), { bevel: 1.6 }).commit(RO, { edge: 0, bias: b + .14 }); const c = cos(a), s = sin(a), f = (u, v) => [x + u * c - (v + k * (u / l) ** 2) * s, y + u * s + (v + k * (u / l) ** 2) * c]; for (const v of [-1.2, 1.2]) P.path([f(l * .2, v), f(l * .5, v), f(l * .7, v * .6)], null, -.14); for (const [u, n] of [[.6, .85], [.5, .5]]) P.path([f(l * u, w * .84), f(l * u + .6, w * .5), f(l * u, w * .2)], 'gold', n); };
    // couronne : deux oreilles immenses, deux petites, des piques de poil
    oreille(6, -4, -.5 + o * .5, 20, 4, 3, -.1); oreille(-6, -5, -2.56 - Math.min(o, 1.3) * .4, 17, 3.6, -3, -.18); oreille(-4.4, -7, -1.92 - Math.min(o, 1.3) * .5, 40, 7, -6, -.1);
    for (const [x, a, l, b] of [[-4, -1.86, 16, 0], [4, -1.3, 17, 0], [0, -1.6, 22, .1]]) P.begin().lock(x, -7, cos(a) * l, sin(a) * l, 5.4, .4).commit(FU, { edge: 1, bias: b });
    // mâchoire : elle se décroche pour crier
    const M = xf(1, 5, -J * .66), gm = (x, y) => ap(M, x, y); if (J > .1) { P.begin().poly([[-13, 4], [1, 2], gm(2, 1), gm(-4, 2.6), gm(-11, 2)], { bevel: 0 }).commit('maw', { bias: -.3 }); P.begin().limb(...gm(0, -1), 2.2, ...gm(-7, -.8 - J), 1.5).commit('maw', { edge: 0, bias: .26 }); }
    P.use(mul(mul(T, xf(-6, -45, p.head, 1.2)), M)); P.begin(1.4).limb(0, 1, 3.4, -9, 3, 2.4).ball(-10.4, 2.6, 2.4, 2.1).commit(PM, { bias: -.3 });
    P.begin().lock(-10.8, 1.4, -.6, -5.4, 2.2, .3).commit('fang', { edge: 1 }); if (J > .4) for (const x of [-8, -6, -4]) P.begin().lock(x, .8, 0, -3, 1.7).commit('fang', { edge: 0, bias: -.2 });
    P.use(mul(T, xf(-6, -45, p.head, 1.2)));
    // crâne de fourrure, masque pâle
    P.begin(2).ball(1, -2, 10, 9.4).ball(4, 3, 7, 6).commit(FU, { shadow: [0, 1, .24] });
    P.begin(1.6).poly(spline([[-3, -9], [-8.6, -7], [-10.4, -2], [-13.6, 2], [-13, 5.4], [-6, 6.6], [0, 4.6], [3.4, -1], [2, -6]], true, 3), { bevel: 4, curve: .5 }).commit(PM, { edge: 1, bias: -.2 });
    for (const [x, l] of [[-11, 7.4], [-8.4, 5.4], [-5.6, 3.4]]) P.begin().lock(x, 5, -.4, l * (.7 + .3 * Math.min(1, J * 2)), 2.4, .3).commit('fang', { edge: 1, bias: x < -10 ? .04 : -.12 });
    P.path([[-12.6, 5.6], [-7, 6], [-1, 4.6]], 'ink', .3);
    P.begin().poly([[-13.6, 1.4], [-12, -3], [-10, -9.4], [-8.4, -3], [-9, 1.6], [-11.6, 3]], { bevel: 1.2 }).commit(RO, { edge: 1, bias: .2 }); P.dot(-12.4, 1.4, 'ink', .1); P.dot(-10.4, 1.8, 'ink', .1); // feuille nasale, en fer de lance
    for (const [x, y, dx, dy, w] of [[3.6, -11, 1, 6, 6], [-4.8, -10, -1.6, 6, 4.6], [-.6, -12, -1.2, 9.4, 6.4]]) P.begin().lock(x, y, dx, dy, w, .4).commit(FU, { edge: 1, bias: .06 }); // la pointe de fourrure au front
    // les yeux : deux lames de lune
    P.begin().poly([[-9, -.4], [-4.4, -4], [6, -9], [2.4, -2.4], [-2.6, 1.4], [-6, 1.8]], { bevel: 0 }).commit(RO, { edge: 0, bias: -.24 }); // le fard d'ombre
    if (p.eye === 'shut') P.path([[-7, .2], [-3, -.8], [1.4, -3.8]], 'ink', .1);
    else { P.begin().poly([[-7.4, .2], [-4, -2.2], [2.6, -5.6], [.2, -1.6], [-4, .8]], { bevel: 0 }).commit('g6', { edge: 0, glow: .2 + .34 * p.oeil }); P.path([[-5, -.8], [-1.6, -2.4]], 'g6', .6 + .4 * p.oeil); P.path([[-8, -1], [-4.2, -3.4], [3, -7]], 'ink', .1); }
    P.path([[-3.4, 2], [-3, 4.4]], RO, .5); // une larme de suie
    for (const [x, y, dx, dy] of [[3, -7, 8, 1], [4, -3, 9, 4], [3, 1, 7, 7], [0, 4, 3, 8]]) P.begin().lock(x, y, dx, dy, 5, .8).commit(FU, { edge: 1, bias: .1 }); // joues
    oreille(4, -7, -1.2 + o * .5, 44, 8, 7, .04); P.use(null);
  }
  const CN = [.72, -1.46, 1.26, .27, 1.02], CF = [1.0, -.82, 1.46, .27, .92], ON = [-.35, -1.1, -.8, .6, .72], OF = [-.5, -1.2, -.7, .6, .62], SN = [.1, .95, -1.05, .36, .56], SF = [.6, .4, .3, .14, .46];
  const M0 = { x: 0, y: 0, lean: -.03, head: 0, jaw: .1, oreille: 0, aN: CN, aF: CF, clos: true, lum: 3, oeil: .5, bal: 0, fN: [-7, 0], fF: [9, -.6] }, mm = clip(M0);
  const respire = (a) => ({ aN: [CN[0], CN[1] + .03 * sin(a - .4), CN[2] + .03 * sin(a - 1), CN[3] + .012 * sin(a - .7), 1], aF: [CF[0], CF[1] - .03 * sin(a - .6), CF[2] + .025 * sin(a - 1.2), CF[3] + .01 * sin(a - .8), 1] });
  const L0 = { y: -5, lean: .2, head: .36, jaw: .5, oreille: .05, aN: [-.62, -1.2, -1, .66, .78], aF: [-.75, -1.25, -.9, .64, .7], clos: false, lum: 0, oeil: 1, fN: [-9, 0] }; // la silhouette de l'annonce
  const Z0 = { x: 6, y: 23, lean: -.54, head: -.14, jaw: .45, oreille: 1.9, aN: SN, aF: SF, clos: false, lum: 5, oeil: .1, fN: [-2, 0], fF: [22, -.6] }; // à terre
  const FIN = { x: 14, y: 29, lean: -1.24, head: .3, jaw: .2, oreille: 2.7, aN: [-.5, .3, .45, .32, .62], aF: [.5, .2, .1, .1, .42], oeil: 0, lum: 5, fN: [14, 0], fF: [36, -.6] }; // la robe en linceul
  const va = (t, k) => { const o = {}; for (const n of ['x', 'y', 'lean', 'head', 'jaw', 'oreille', 'aN', 'aF', 'lum', 'oeil', 'bal', 'fN', 'fF']) if (k.some((q) => q[1][n] !== undefined)) o[n] = K(t, k.filter((q, i) => q[1][n] !== undefined || !i || i === k.length - 1).map((q) => [q[0], q[1][n] === undefined ? M0[n] : q[1][n], q[2]])); return o; }; // des poses entières comme images clés
  ACTORS['mere-ombres'] = {
    pen: [272, 206, 134, 188], light: [-.5, -.7, .55], rim: [1, -1], draw: mere,
    fight: { front: 44, hit: [30, 60], reach: 78, shadow: [96, 12, 4], chips: ['#8068a4', '#7a3078'], cri: [-22, -84] },
    clips: {
      repos: mm(22, 11, { loop: true }, (t) => { const a = t * TAU, b = sin(a); return Object.assign(respire(a), { y: .5 + .8 * b, lean: -.03 + .012 * sin(a - .5), head: .05 * sin(a - 1), jaw: .12 + .08 * b, oreille: t > .3 && t < .4 ? .34 : .06 * sin(a - 1.4), bal: .1 * sin(a - 1.6), lum: 2.6 + .3 * sin(a * 3), oeil: .5 + .2 * b }); }),
      marche: mm(20, 13, { loop: true }, (t) => { const a = t * TAU, f = (c, u, z) => { const q = (u % 1 + 1) % 1; return q < .6 ? [c - 7 + q / .6 * 14, z] : [c + 7 - (q - .6) / .4 * 14, z - 5 * sin((q - .6) / .4 * PI)]; }, s = respire(a * 2); s.aN[2] -= .12 + .1 * sin(a * 2 - 1); s.aF[2] += .06 + .08 * sin(a * 2 - 1); return Object.assign(s, { y: .6 - 2.4 * Math.abs(sin(a + .4)), x: 1.4 * sin(a), lean: -.09 + .05 * sin(a - .3), head: .08 - .05 * sin(a - 1), bal: .24 * sin(a * 2 - 1.4), oreille: .16 + .1 * sin(a * 2 - 1), fN: f(-5, t, 0), fF: f(6, t + .5, -.6), oeil: .8 }); }),
    },
  };
  const MC = ACTORS['mere-ombres'].clips, tremble = (t, k) => sin(t * 190) * k;
  Object.assign(MC, {
    rugit: mm(34, 17, { hit: .36, next: 'repos' }, (t) => { const s = t > .34 && t < .74 ? tremble(t, .02) : 0, o = va(t, [[0, {}], [.22, { x: 3, y: 9, lean: -.16, head: -.3, jaw: 0, oreille: .8, aN: [1.1, -1.4, 1.5, .09, .92], aF: [1.2, -1.5, 1.6, .08, .92], lum: 1, oeil: .1, bal: -.2 }, 'o'], [.36, { x: -2, y: -4, lean: .06, head: .3, jaw: 1.5, oreille: .1, aN: ON, aF: OF, lum: 0, oeil: 1, bal: .7 }, 'o'], [.74, { x: -2, y: -3, lean: .04, head: .24, jaw: 1.4, oreille: .2, aN: [-.3, -1, -.7, .6, .72], aF: [-.45, -1.1, -.6, .6, .62], lum: 0, oeil: 1, bal: -.2 }], [1, {}]]); o.lean += s; o.head += s * 2; o.clos = t < .28 || t > .87; return o; }),
    attaque: mm(24, 30, { hit: .44, next: 'repos' }, (t) => Object.assign(va(t, [[0, {}], [.28, { x: 6, y: 3, lean: .14, head: .1, jaw: .3, oreille: .6, aF: [-.9, -1.5, -1.5, .26, .78], aN: [.8, -1.3, 1.1, .2, 1], bal: -.3, oeil: 1 }, 'o'], [.44, { x: -9, y: 5, lean: -.3, head: -.1, jaw: 1, oreille: .9, aF: [.4, .85, 1.1, .16, .56], aN: [.7, -1.1, .8, .26, .95], bal: .7, oeil: 1 }, 'i2'], [.62, { x: -8, y: 4, lean: -.27, head: -.06, jaw: .7, oreille: .7, aF: [.4, .92, 1.2, .18, .56], aN: [.8, -1.2, 1.0, .2, 1], bal: -.3 }], [1, {}]]), { fN: K(t, [[0, M0.fN], [.26, [-8, -5], 'o'], [.42, [-20, 0], 'i2'], [.66, [-20, 0]], [1, M0.fN]]) })),
    leve: mm(14, 19, { next: 'tenu' }, (t) => { const o = va(t, [[0, {}], [.32, { y: 9, lean: -.14, head: -.26, jaw: 0, oreille: .6, aN: [1.1, -1.35, 1.5, .1, .92], aF: [1.2, -1.5, 1.6, .08, .92], bal: -.2, fN: [-7, 0], lum: 2 }, 'o'], [1, Object.assign({ bal: .2 }, L0), 'o']]); o.lum = 3 * (1 - t); o.clos = t < .5; return o; }),
    tenu: mm(6, 15, { loop: true }, (t) => { const b = sin(t * TAU); return Object.assign({}, L0, { x: t < .5 ? .6 : -.6, y: L0.y + b * .8, jaw: .5 + .14 * b, aN: [-.62, -1.2 + .03 * b, -1 - .05 * b, .66, .78], aF: [-.75, -1.25 - .03 * b, -.9 + .05 * b, .64, .7], bal: .2 + .1 * b }); }),
    frappe: mm(22, 30, { hit: .17, next: 'repos' }, (t) => { const s = t > .14 && t < .56 ? tremble(t, .022) : 0, o = va(t, [[0, Object.assign({ x: 0, bal: .2 }, L0)], [.17, { x: -12, y: 5, lean: -.34, head: .14, jaw: 1.6, oreille: .7, aN: [.15, .5, .4, .36, .62], aF: [.62, .95, 1.0, .26, .5], lum: 0, oeil: 1, bal: -.8, fN: [-20, 0] }, 'i2'], [.56, { x: -11, y: 4, lean: -.3, head: .1, jaw: 1.45, oreille: .5, aN: [.05, .3, .3, .42, .62], aF: [.5, .8, .9, .3, .5], lum: 0, oeil: 1, bal: .3, fN: [-20, 0] }, 'o'], [1, {}]]); o.lean += s; o.head += s * 2; o.lum = 3 * Math.max(0, t - .7) / .3; o.clos = t > .8; return o; }),
    frappe2: mm(22, 30, { hit: .19, next: 'repos' }, (t) => { const o = va(t, [[0, { x: 3, y: 4, lean: .1, head: -.1, jaw: .4, oreille: .8, aF: [1.5, 2.3, 2.5, .12, .5], aN: [.6, -1.1, .7, .3, .85], bal: -.4, oeil: 1, lum: 0 }], [.19, { x: -6, y: 5, lean: -.22, head: .06, jaw: 1.1, oreille: .9, aF: [.3, -.3, .36, .3, .42], aN: [.1, -.7, .2, .4, .8], bal: .9, oeil: 1, lum: 0, fN: [-19, 0] }, 'i2'], [.36, { x: -11, y: 4, lean: -.2, head: .04, jaw: .9, oreille: .8, aF: [-.3, -1, -.7, .4, .56], aN: [.3, -.8, .4, .4, .8], bal: -.4, lum: 0, fN: [-19, 0] }, 'o'], [.6, { x: -7, y: 3, lean: -.14, aF: [.2, -1.3, .4, .34, .8], aN: [.7, -1.2, .8, .26, .92], bal: .2, lum: 1 }], [1, {}]]); o.clos = t > .52; return o; }),
    touche: mm(8, 26, { next: 'repos' }, (t) => va(t, [[0, {}], [.25, { x: 3, y: 2, lean: .07, head: .22, jaw: .8, oreille: .9, aN: [.9, -1.3, 1.1, .2, 1], aF: [1.0, -1.45, 1.3, .18, 1], bal: .4, oeil: .1, lum: 4 }, 'o'], [1, {}]])),
    rompt: mm(13, 20, { next: 'aterre' }, (t) => { const o = va(t, [[0, {}], [.3, { x: 6, y: -3, lean: .26, head: .5, jaw: 1.4, oreille: .3, aN: ON, aF: [-.8, -1.4, -1.2, .4, .7], bal: .8, oeil: 1, lum: 1, fN: [-3, 0], fF: [15, -.6] }, 'o'], [.8, Object.assign({}, Z0, { y: 24, lean: -.5, head: -.4, bal: -.6 }), 'i2'], [1, Object.assign({ bal: 0 }, Z0), 'o']]); o.clos = t < .12; return o; }),
    aterre: mm(12, 10, { loop: true }, (t) => { const a = t * TAU, b = sin(a); return Object.assign({}, Z0, { y: Z0.y + b, lean: Z0.lean + .025 * b, head: Z0.head + .06 * sin(a - .8), jaw: .5 + .25 * sin(a + .5), aN: [SN[0] + .03 * b, SN[1], SN[2], SN[3], SN[4]], lum: 4.8 + .2 * sin(a * 2), bal: .08 * sin(a - 1) }); }),
    releve: mm(10, 20, { next: 'repos' }, (t) => { const o = va(t, [[0, Object.assign({ bal: 0 }, Z0)], [.5, { x: 2, y: 8, lean: -.2, head: -.1, jaw: .8, oreille: .6, aN: [.2, -.7, .3, .5, .75], aF: [.1, -.9, .3, .5, .65], lum: 4, oeil: 1, bal: .4, fN: [-5, 0], fF: [14, -.6] }], [1, {}]]); o.clos = t > .72; return o; }),
    mort: mm(28, 15, { hold: true }, (t) => { // un dernier cri, les genoux, puis la robe se referme sur elle ; les lampes, elles, restent allumées
      const o = va(t, [[0, {}], [.2, { x: 5, y: -4, lean: .24, head: .54, jaw: 1.6, oreille: .2, aN: [-.7, -1.3, -1.1, .62, .8], aF: [-.8, -1.35, -1, .6, .7], bal: .8, oeil: 1, lum: 2, fN: [-4, 0] }, 'o'], [.32, { x: 5, y: -3, lean: .2, head: .46, jaw: 1.4, oreille: .3, aN: [-.6, -1.1, -.9, .6, .8], aF: [-.7, -1.2, -.8, .6, .7], bal: -.2, oeil: .8, lum: 3 }], [.48, Object.assign({}, Z0, { y: 22, lean: -.2, head: -.1, bal: -.6, oeil: .3 }), 'i2'], [.62, Object.assign({}, Z0, { y: 20, lean: -.26, head: .1, jaw: .8, aN: [-.1, .2, .1, .4, .74], aF: [.1, .1, .2, .3, .6], bal: .3, oeil: .4 }), 'o'], [.82, Object.assign({ bal: -.4 }, FIN), 'i2'], [.9, Object.assign({}, FIN, { y: 27.6, lean: -1.17, head: .36, aN: [-.6, .1, .3, .35, .62], bal: .2 }), 'o'], [1, Object.assign({ bal: 0 }, FIN)]]);
      o.clos = t < .08 || t > .74; if (t > .64) o.eye = 'shut'; return o; }),
  });
});
