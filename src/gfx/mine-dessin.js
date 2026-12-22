/* mine-dessin.js : la mine en coupe. En haut, une galerie par métal ouvert, étayée de bois ; en bas, au premier plan,
   le massif du métal choisi. Tout est sculpté (matière + relief) puis cuit une fois sous ses lumières. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Pen, mat, xf, spline, rng, noise, clamp, lerp } = RIG, PI = Math.PI, TAU = PI * 2;
  mat('mineRoc', '#0c0814', ['#150f20', '#241a30', '#3a2a42', '#574052', '#7d6066', '#a88a80', '#d2b89c'], { amb: .16, dif: .66 });
  mat('mineBleu', '#070a18', ['#0c1226', '#16203a', '#253555', '#3b5274', '#5e7c98', '#8fb0be', '#cfe6e2'], { amb: .16, dif: .66 });
  const poly4 = (P, x, y, w, h, m, o, b = 1.4) => P.begin().poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { bevel: b }).commit(m, o);

  /* ce qui distingue un métal dans la roche : sa gangue, sa lueur */
  const ROCHE = ['mineRoc', 'rust', 'mineBleu', 'mineBleu', 'dark', 'mineRoc', 'stone', 'mineRoc', 'mineBleu', 'dark'];
  const LUEUR = [[255, 140, 60], [200, 190, 190], [150, 190, 255], [70, 255, 200], [180, 90, 255], [255, 200, 70], [200, 180, 255], [255, 70, 50], [70, 200, 255], [150, 255, 190]];

  /* ---------- le plan : où tombe chaque chose, selon la taille de l'écran et le nombre de filons ---------- */
  function plan(W, H, n) {
    const FH = H < 84 ? H : clamp(Math.round(H * .6), 58, 112), up = H - FH, rangs = up < 24 ? 0 : up >= 84 || (n > 5 && up >= 52) ? 2 : 1, total = rangs === 2 ? (n > 6 ? 10 : 6) : Math.max(5, n), col = rangs === 2 ? total / 2 : total, G = [];
    if (rangs) for (let i = 0; i < total; i++) { const c = i % col, l = rangs - 1 - ((i / col) | 0), w = (W - 4) / col, rh = up / rangs, y = Math.round(rh * (l + 1)) - 5 - Math.round(Math.min(5, rh * .14) * [0, .9, .3, 1, .1, .7, 0, .8, .4, 1][i]), h = Math.min(54, Math.round(rh * (l + 1)) - 5 >= y ? Math.round(rh) - 8 - (Math.round(rh * (l + 1)) - 5 - y) : 20); G.push({ t: i, x: Math.round(2 + w * (c + .5)), y, w: Math.round(w), h, ouvert: i < n }); }
    const mw = Math.round(Math.min(118, W * .52)), k = G.length ? clamp((Math.min(...G.map((g) => g.h)) - 2) / 50, .34, .62) : 0;
    return { W, H, n, FH, up, rangs, col, G, sol: H - 11, rail: H - 4, cx: W >> 1, mw, mh: FH - 8, k: Math.round(k * 20) / 20 };
  }

  /* ---------- les dix minerais : dix formes ---------- */
  function prisme(P, m, a, l, w, o) { // cristal à deux facettes planté en (0,0)
    const c = Math.cos(a), s = Math.sin(a), q = (u, v) => [c * u - s * v, s * u + c * v];
    P.begin().poly([q(-1, -w), q(l * .7, -w), q(l, -w * .1), q(l * .74, w * .12), q(-1, w * .12)], { flat: [-.5, -.45] }).commit(m, Object.assign({ bias: .08 }, o)); P.begin().poly([q(-1, w * .12), q(l * .74, w * .12), q(l, -w * .1), q(l * .66, w), q(-1, w)], { flat: [.55, .05] }).commit(m, Object.assign({ edge: 0 }, o));
  }
  const MINERAI = [
    (P, r) => { for (const [x, y, q] of [[-3.4, 1, 3], [2.6, 1.6, 3.6], [.2, -2.6, 3], [5.6, -2, 1.8]]) P.begin().ball(x + r() - .5, y, q, q * .88, r()).commit('m0', { edge: 1, bias: (r() - .5) * .14 }); P.dot(-4, 2, 'm3', .5); P.dot(3, 3, 'm3', .4); },                               // cuivre : pépites rondes, un peu de vert-de-gris
    (P, r) => { for (const [x, y, q] of [[-3, 1, 3], [2.6, 1.4, 3.6], [0, -3, 2.6]]) { const a = r() * .7 - .35; P.begin().poly([0, 1, 2, 3].map((i) => [x + Math.cos(a + i * PI / 2 + PI / 4) * q * 1.3, y + Math.sin(a + i * PI / 2 + PI / 4) * q * 1.2]), { bevel: 1.5 }).commit('m1', { edge: 1, bias: -.02 }); P.dot(x + 1, y + 1, 'rust', .7); P.dot(x + 2, y + 1, 'rust', .5); } },   // fer : cubes et rouille
    (P, r) => { let a = -.5 + r() * .4; for (const s of [1, -1, .4]) { let x = 0, y = 0, b = a + (s < 0 ? PI : s < 1 ? -1.4 : 0); for (let i = 0; i < 4; i++) { const nx = x + Math.cos(b) * 2.7, ny = y + Math.sin(b) * 2.4; P.begin(1).limb(x, y, 1.7 - i * .28, nx, ny, 1.4 - i * .28).commit('m2', { edge: 1, bias: .04 }); x = nx; y = ny; b += (r() - .5) * 1.5; } } },     // argent : filets ramifiés
    (P, r) => { for (const [a, l, w] of [[-2.3, 6, 1.7], [-.9, 7, 1.8], [-1.6, 10.5, 2.4]]) prisme(P, 'j3', a + (r() - .5) * .3, l, w); P.dot(-1, -6, 'g3', .8); },                          // mithril : prismes verts
    (P, r) => { for (const [a, l, w] of [[-2.7, 8, 2], [-.5, 7.4, 1.9], [-1.9, 9.6, 1.9], [-1.2, 8.6, 1.8]]) { const b = a + (r() - .5) * .2; P.begin().lock(0, 0, Math.cos(b) * l, Math.sin(b) * l, w * 1.9, .7).commit('m4', { edge: 2, bias: .12 }); P.line(Math.cos(b) * l * .4, Math.sin(b) * l * .4, Math.cos(b) * l * .8, Math.sin(b) * l * .8, 'g4', .4); } },    // obsidienne : éclats courbes
    (P, r) => { const e = (x, y, R, a) => { const p = []; for (let i = 0; i < 8; i++) { const b = a + i * PI / 4, q = i & 1 ? R * .34 : R; p.push([x + Math.cos(b) * q, y + Math.sin(b) * q]); } P.begin().poly(p, { bevel: 1.4 }).commit('m5', { edge: 2, bias: .04 }); P.dot(x, y, 'g5', .9); }; e(4.4, 2.4, 3.6, .3); e(-1, -1, 6.6, PI / 4 * 0 + r() * .3); },                                             // astralite : étoiles
    (P, r) => { for (const [x, y, q] of [[3.8, 1.8, 3], [-2, -.6, 4.6]]) { P.begin().ball(x, y, q, q).commit('m6', { edge: 2, bias: .02 }); P.begin().ball(x + q * .45, y - q * .2, q * .72, q * .72).shade(-.3, [P.order]); P.dot(x - q * .6, y - q * .3, 'g6', .9); } },     // sélénite : petites lunes
    (P, r) => { for (const [x, y, q] of [[-3.6, .6, 2], [3.4, 1, 2.4], [0, -1.6, 3.2], [.4, 3.8, 1.5]]) { P.begin(1).ball(x, y, q, q).lock(x, y - q * .5, 0, -q * 1.7, q * 1.3, 0).commit('j7', { edge: 1 }); P.dot(x - q * .3, y - q * .2, 'g7', .9); } },                              // vermeil : gouttes de sang
    (P, r) => { for (let i = 0; i < 7; i++) { const a = -PI + i / 6 * PI + (r() - .5) * .3, l = 5 + (i % 2) * 4 + r(); P.begin().lock(0, 1, Math.cos(a) * l, Math.sin(a) * l, 2.6, 0).commit('m8', { edge: 2, bias: .2 }); P.line(Math.cos(a) * l * .45, 1 + Math.sin(a) * l * .45, Math.cos(a) * l * .9, 1 + Math.sin(a) * l * .9, 'g8', i % 2 ? .7 : .3); } P.begin().ball(0, 0, 2, 1.8).commit('j8', { edge: 1, bias: .2 }); },                     // givre-noir : oursin de glace
    (P, r) => { for (const [a, l] of [[-2.6, 7], [-.5, 7], [-2.1, 9], [-1.05, 9], [-1.57, 11]]) prisme(P, 'm9', a, l, 1.7); for (let i = 0; i < 5; i++) P.dot(-4 + i * 2, -5 - (i % 2) * 2, 'g9', i % 2 ? .4 : .1); },                 // aurore : éventail irisé
  ];
  function minerai(P, t, x, y, k, r, a = 0) { P.use(xf(x, y, a, k)); MINERAI[t](P, r); P.use(null); }

  /* ---------- la roche : facettes taillées. bosse(u,v) → relief du massif ---------- */
  function facettes(P, r, x, y, w, h, nx, ny, m, bosse, o = {}) {
    const A = []; for (let j = 0; j <= ny; j++) { A.push([]); for (let i = 0; i <= nx; i++) { const e = i === 0 || i === nx || j === 0 || j === ny ? (o.bord == null ? .3 : o.bord) : .34; A[j].push([x + (i + (r() - .5) * 2 * e) / nx * w, y + (j + (r() - .5) * 2 * e) / ny * h]); } }
    const F = (a, b, c) => { const gx = (a[0] + b[0] + c[0]) / 3, gy = (a[1] + b[1] + c[1]) / 3, n = bosse ? bosse((gx - x) / w, (gy - y) / h) : [0, 0]; if (!n) return; P.begin().poly([a, b, c], { flat: [clamp(n[0] + (r() - .5) * .9, -.9, .9), clamp(n[1] + (r() - .5) * .9, -.9, .9)] }).commit(m, { edge: 0, bias: (o.bias || 0) + (r() - .5) * .1, tex: (p, q) => (noise(p * .5, q * .5) - .5) * .16 }); };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = A[j][i], b = A[j][i + 1], c = A[j + 1][i + 1], d = A[j + 1][i]; if (r() < .5) { F(a, b, c); F(a, c, d); } else { F(a, b, d); F(b, c, d); } }
  }
  const planche = (P, x, y, w, h, b = 0, o) => P.begin().poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { bevel: Math.min(2, Math.min(w, h) / 2.4), curve: .2 }).commit('wood', Object.assign({ bias: b, tex: (p, q) => (noise(p * (w > h ? .1 : .9), q * (w > h ? .9 : .1)) - .5) * .4, shadow: [1, 2, .24] }, o));
  function echelle(P, x, y0, y1) { for (const d of [0, 7]) P.begin().limb(x + d, y0, 1, x + d, y1, 1).commit('wood', { bias: .08, edge: 1, shadow: [1, 1, .2] }); for (let y = y0 + 3; y < y1 - 1; y += 4) P.begin().limb(x, y, .8, x + 7, y, .8).commit('wood', { bias: .16, edge: 1 }); }

  function galerie(P, g, r) { // une niche dans la paroi, son étai, son minerai
    const w = g.w - (g.w > 26 ? 8 : 5), h = g.h, x = g.x - w / 2, y = g.y, b = (d, e) => [x + d * w + (r() - .5) * 2, y - e * h + (r() - .5) * 2], trou = spline([[x, y + 1], b(0, .5), b(.08, .86), b(.3, 1), b(.7, 1), b(.92, .88), b(1, .5), [x + w, y + 1]], false, 3);
    P.begin().poly(trou, { bevel: 2 }).commit('mineRoc', { bias: -.42, edge: 2, tex: (a, c) => (noise(a * .3, c * .3) - .5) * .16 });
    if (!g.ouvert) { for (const [q, a] of [[.24, .09], [.5, -.07], [.76, .06]]) { const v = y - h * q; P.begin().poly([[x - 1, v - 2 - w * a / 2], [x + w + 1, v - 2 + w * a / 2], [x + w + 1, v + 2 + w * a / 2], [x - 1, v + 2 - w * a / 2]], { bevel: 1.3 }).commit('wood', { bias: -.2, shadow: [0, 2, .3], tex: (p, q2) => (noise(p * .1, q2) - .5) * .4 }); P.dot(x + 2, v - w * a / 2, 'iron', .8); P.dot(x + w - 2, v + w * a / 2, 'iron', .8); } }
    else { const k = clamp(h / 30, .55, 1.5) * clamp(w / 30, .7, 1.45), m = ROCHE[g.t]; // le filon tapisse le fond, à droite
      facettes(P, r, x + w * .42, y - h * .84, w * .56, h * .84, 3, 4, m, (u, v) => (u + v * .3 < .28 ? null : [-.4 + u * .3, -.3 + v * .3]), { bias: -.1 });
      minerai(P, g.t, x + w * .78, y - h * .62, k * .74, r, .2); minerai(P, g.t, x + w * .68, y - h * .28, k * .86, r, -.2); if (w > 28) minerai(P, g.t, x + w * .88, y - h * .1, k * .5, r); }
    const e = w > 26 ? 3 : 2.4, a = g.ouvert ? 0 : -.18; planche(P, x + 1, y - h * .84, e, h * .84, a); planche(P, x - 1.6, y - h * .92, w * .56, e, a + .06); // étai à gauche : la droite reste de la roche nue
    if (g.t % 3 !== 1) { planche(P, x + w - e, y - h * .84, e, h * .84, a - .04); planche(P, x + w * .4, y - h * .94, w * .62, e, a + .08); }
  }

  /* le décor entier, éclairé : une lumière par filon ouvert, une grande sur le massif */
  function fond(W, H, n) {
    const L = plan(W, H, n), P = new Pen(W, H, 0, 0), r = rng(41), yP = L.up; P.light(-.4, -.75, .52);
    facettes(P, r, -10, -10, W + 20, H + 20, Math.round(W / 12), Math.round(H / 11), 'mineRoc', () => [0, -.1], { bias: -.2 });
    for (let i = 0; i < 5; i++) { const y = (i + .5) * H / 5; P.path(Array.from({ length: 12 }, (_, k) => [k * W / 11, y + (noise(k * .7, i * 9) - .5) * 14]), null, -.12); } // strates
    // la grande galerie du bas
    const cav = [[-4, H + 4], [-4, yP + 14], [W * .1, yP + 5], [W * .3, yP + 2], [W * .7, yP + 3], [W * .92, yP + 6], [W + 4, yP + 16], [W + 4, H + 4]]; P.begin().poly(spline(cav, false, 3), { bevel: 3 }).commit('mineRoc', { bias: -.46, edge: 1 });
    facettes(P, r, 2, yP + 7, W - 4, L.FH - 18, 15, 6, 'mineRoc', (u, v) => [(.5 - u) * .5, -.1], { bias: -.32 });
    for (const [x, h, w] of [[.13, 9, 3], [.2, 14, 3.6], [.79, 8, 3], [.86, 16, 4], [.31, 6, 2.4]]) P.begin().lock(W * x, yP + 2, (r() - .5) * 2, h * clamp(L.FH / 90, .5, 1.2), w * 2, 0).commit('mineRoc', { bias: -.16 }); // stalactites
    // sol, gravats, rails
    P.begin().poly([[0, L.sol - 4], [W, L.sol - 4], [W, H + 2], [0, H + 2]], { flat: [0, -.6] }).commit('mineRoc', { bias: -.08, edge: 1, tex: (a, b) => (noise(a * .24, b * .7) - .5) * .4 });
    for (let i = 0; i < 26; i++) { const x = r() * W, y = L.sol - 3 + r() * 5, q = 1 + r() * 2.2; P.begin().ball(x, y, q * 1.3, q).commit(r() < .2 ? 'stone' : 'mineRoc', { edge: 1, bias: -.02 }); }
    for (let x = -3; x < W; x += 9) planche(P, x, L.rail - 2.4, 5, 5.4, -.12, { shadow: [0, 1, .2] }); P.begin().limb(-3, L.rail - 1.6, .9, W + 3, L.rail - 1.6, .9).commit('iron', { bias: -.12, edge: 1 }); P.begin().limb(-3, L.rail + 2, 1, W + 3, L.rail + 2, 1).commit('iron', { bias: -.14, edge: 1 });
    // les galeries, leurs planchers, les échelles
    for (const g of L.G) galerie(P, g, r);
    for (let l = 0; l < L.rangs; l++) { for (const g of L.G.slice(l * L.col, (l + 1) * L.col)) { const x = g.x - g.w / 2, b = g.ouvert ? .06 : -.12; for (const d of [3, g.w - 5]) P.begin().limb(x + d, g.y + 3, 1.1, x + d + (d > 4 ? 4 : -2), g.y + 10, .9).commit('wood', { bias: b - .1, edge: 1 }); planche(P, x - .6, g.y, g.w + 1.2, 3.6, b, { shadow: [0, 3, .34] }); P.dot(x + 2, g.y + 1, 'iron', .85); P.dot(x + g.w - 3, g.y + 1, 'iron', .85); } }
    if (L.rangs === 2) { const w = (W - 4) / L.col, y0 = L.G[L.col].y; echelle(P, Math.round(2 + w) - 4, y0 - 5, L.G[0].y); }
    if (L.rangs) { const y = L.G[0].y; echelle(P, 8, y - 5, L.sol - 1); for (const x of [1, W - 6]) planche(P, x, y + 3, 5, L.sol - y - 3, -.04); } // montants de l'échafaudage
    else for (const x of [2, W - 7]) { planche(P, x, 4, 5, L.sol - 4, -.04); } if (!L.rangs) planche(P, -2, 0, W + 4, 5, .04);
    P.begin().ball(W * .84, L.sol - 1, 12, 3).shade(-.2);
    P.finish({ outline: false }); const f = P.frame(), px = new Uint32Array(W * H), LU = [{ x: L.cx, y: L.sol - L.mh * .62, z: 30, r: 52, c: [255, 170, 90], i: 1.1, gain: .5 }, { x: 14, y: L.sol - 36, z: 16, r: 20, c: [255, 150, 60], i: .8, gain: .4 }, { x: W - 14, y: L.sol - 36, z: 16, r: 20, c: [255, 150, 60], i: .8, gain: .4 }];
    for (const g of L.G) if (g.ouvert) LU.push({ x: g.x + g.w * .05, y: g.y - g.h * .5, z: 9, r: Math.max(9, g.h * .4), c: LUEUR[g.t], i: 1.15, gain: .48 }, { x: g.x - g.w * .3, y: g.y - g.h * .75, z: 7, r: 8, c: [255, 170, 80], i: .8, gain: .4 });
    RIG.draw(px, W, H, f, 0, 0, { lights: LU, amb: -.2, tint: [.78, .74, 1] }); return { w: W, h: H, px };
  }

  /* ---------- le massif du premier plan. usure : 0 intact … 3 prêt à céder ---------- */
  function massif(t, w, h, usure) {
    const P = new Pen(w + 16, h + 12, (w >> 1) + 8, h + 6), r = rng(100 + t * 7), m = ROCHE[t], X = -w / 2, dome = (u, v) => { const d = Math.abs(u - .5) * 2, haut = .05 + d * d * .74 + (noise(u * 5 + t * 3, 3) - .5) * .2; return v < haut || d > .72 + v * .34 ? null : [(u - .5) * 1.25, -.62 + v * .6]; };
    P.light(-.35, -.7, .62); facettes(P, r, X, -h, w, h + 2, 13, Math.round(h / 7), m, dome, { bias: .02, bord: .2 });
    // la veine : une grande diagonale de minerai qui traverse le massif, puis des éclats autour
    const S = clamp(h / 62, .72, 1.34), V = []; for (let i = 0; i < 6; i++) V.push([lerp(-w * .34, w * .3, i / 5), lerp(-h * .22, -h * .66, i / 5) + Math.sin(i * 2.1 + t) * h * .08, (i % 2 ? 1.15 : 1.7) * S]);
    for (const q of [[-.22, -.55, .8], [.04, -.16, .9], [.3, -.26, 1.05], [-.04, -.74, .7]]) V.push([q[0] * w, q[1] * h, q[2] * S]);
    P.begin(3); for (let i = 0; i < 5; i++) P.limb(V[i][0], V[i][1], (i % 2 ? 7 : 9) * S, V[i + 1][0], V[i + 1][1], (i % 2 ? 9 : 7) * S); P.commit(m, { bias: -.4, edge: 1, tex: (a, b) => (noise(a * .5, b * .5) - .5) * .2 }); // le sillon qui la porte
    const C = [[-.2, -.34], [.14, -.52], [.05, -.3], [.27, -.5], [-.31, -.22], [-.02, -.62], [.2, -.22], [-.12, -.5], [.36, -.18]].slice(0, usure * 3); // cratères
    for (const [a, b] of C) { const p = [], q = (7 + r() * 4) * S; for (let i = 0; i < 9; i++) { const c = i / 9 * TAU, e = q * (.72 + r() * .5); p.push([a * w + Math.cos(c) * e, b * h + Math.sin(c) * e * .84]); } P.begin().poly(p, { bevel: -3 }).commit(m, { bias: -.2, edge: 2 }); P.begin().poly(p.map(([x, y]) => [lerp(x, a * w, .4) + 1, lerp(y, b * h, .4) + 1]), { flat: [.1, .5] }).commit(m, { bias: -.32, edge: 0 }); }
    for (const [x, y, k] of V) minerai(P, t, x, y, k, r, (r() - .5) * .8);
    if (usure) for (let i = 0; i < usure * 3; i++) { let x = (r() - .5) * w * .6, y = -h * (.2 + r() * .5), a = r() * TAU; const p = [[x, y]]; for (let k = 0; k < 4 + usure; k++) { a += (r() - .5) * 1.4; x += Math.cos(a) * 4; y += Math.sin(a) * 4; p.push([x, y]); } P.path(p, null, -.34); }
    for (let i = 0; i < 13; i++) { const x = i < 4 ? (i & 1 ? 1 : -1) * w * (.44 + r() * .08) : (r() - .5) * w * 1.04, q = (i < 4 ? 4 : 1.6) + r() * 2.6; P.begin().ball(x, -q * .5 + 1, q * 1.3, q).commit(m, { edge: 2, bias: -.04 }); } minerai(P, t, -w * .44, -3, .5 * S, r); // au pied
    P.finish({ rim: [1, -1] }); const f = P.frame(), g = LUEUR[t], px = new Uint32Array(f.w * f.h);
    RIG.draw(px, f.w, f.h, f, f.ax, f.ay, { lights: [{ x: f.ax - w * .34, y: f.ay - h * 1.05, z: 24, r: 30, c: [255, 176, 110], i: .72, gain: .24 }, { x: f.ax + w * .04, y: f.ay - h * .45, z: 13, r: 22, c: g, i: .9, gain: .16 }], amb: -.24, tint: [.94, .9, 1], rim: g, rimK: .5 });
    return { w: f.w, h: f.h, ax: f.ax, ay: f.ay, px, eclats: Int16Array.from(V.flatMap(([x, y]) => [x, y])) };
  }

  /* ---------- petits objets : wagonnet (0 à 3 : remplissage), pic du joueur, lanterne, taupe, or ---------- */
  const TAUPE = { k: ['ink', .1], a: ['hair', .2], b: ['hair', .42], c: ['hair', .66], n: ['scarf', .8], w: ['fang', .9], y: ['gold', .75], z: ['gold', .4], g: ['g5', .9], p: ['skin', .6] };
  const OBJETS = {
    wagonnet(P, t, plein) {
      const r = rng(9 + t); for (const x of [-8, 8]) { P.begin().ball(x, -3, 3.4, 3.4).commit('iron', { bias: -.08 }); P.dot(x, -3, 'iron', .95); }
      if (plein) for (const [x, y, k] of [[-7, -17, .56], [7, -17, .56], [-2, -18, .66], [3, -20, .7], [-5, -21, .6], [1, -23, .72], [6, -21.6, .5]].slice(0, 1 + plein * 2)) minerai(P, t, x, y + 1, k, r, (r() - .5));
      P.begin().poly([[-14, -17], [14, -17], [11, -5], [-11, -5]], { bevel: 2, curve: .3 }).commit('wood', { tex: (a) => (Math.abs(((a % 6) + 6) % 6) < 1 ? -.2 : 0), bias: .04 }); P.begin().poly([[-15.4, -18.4], [15.4, -18.4], [15, -15.8], [-15, -15.8]], { bevel: 1 }).commit('iron', { bias: .08 }); P.begin().poly([[-11.6, -7], [11.6, -7], [11, -4.4], [-11, -4.4]], { bevel: 1 }).commit('iron'); for (const x of [-9, 0, 9]) P.dot(x, -17, 'iron', .97);
    },
    pic(P, i) { // manche tenu en bas à droite, le fer frappe à l'origine ; i : 0 impact … 5 levé
      const a = [0, .16, .5, .95, 1.3, 1.45][i]; P.use(xf(25, 11, a)); P.begin().limb(-24, -2, 1.7, 10, 5, 2).commit('wood', { bias: .12, tex: (x) => (noise(x * .2, 2) - .5) * .3 }); P.begin().limb(3, 3.4, 2.5, 9, 4.8, 2.6).commit('leather', { bias: .06 });
      P.begin().poly(spline([[-26, -13], [-21.4, -8], [-19.6, -2], [-20.4, 5], [-24.6, 11.6], [-24, 4], [-24.6, -3]], true, 4), { bevel: 1.8 }).commit('iron', { bias: .14 }); P.begin().poly([[-25.6, -5], [-18.6, -3.6], [-19, 1.6], [-25.6, .6]], { bevel: 1.4 }).commit('gold', { bias: -.02 }); P.use(null);
    },
    lanterne(P) { P.begin().limb(0, 0, .6, 0, 4, .6).commit('iron'); P.begin().poly([[-3, 4], [3, 4], [2.4, 6], [-2.4, 6]], { bevel: 1 }).commit('iron', { bias: .1 }); P.begin().poly([[-2.6, 6], [2.6, 6], [3, 12], [-3, 12]], { bevel: 0 }).commit('g5', { glow: .4 }); P.begin().ball(0, 9.4, 1.4, 2.2).commit('g5', { glow: .95, edge: 0 }); P.begin().poly([[-3.4, 12], [3.4, 12], [3, 14], [-3, 14]], { bevel: 1 }).commit('iron'); },
    taupe(P, i) { P.stamp([['....yg....', '...yyzz...', '..yyyyzz..', '.zzzzzzzz.', '.abbbbcca.', 'abkbbkbcba', 'abbbnnbbca', '.abbwwbca.', '..abbbba..'], ['....yg....', '...yyzz...', '..yyyyzz..', '.zzzzzzzz.', '.abbbbcca.', 'abbbbbbcba', 'akkbnnkkca', '.abbwwbca.', 'ppabbbbapp']][i], -5, -9, TAUPE); },
    or(P, i) { const r = rng(5); P.begin().poly([[-13, 3], [-8, -7], [-1, -11], [7, -9], [13, -1], [9, 8], [0, 10], [-9, 9]], { bevel: 3 }).commit('dark', { bias: -.1 }); for (const [x, y, k] of [[-6, 2, 1], [5, 3, 1.1], [0, -4, 1.2], [8, -4, .7], [-1, 6, .8]]) P.begin().ball(x, y, 3.8 * k, 3.4 * k, r()).commit('gold', { edge: 1, bias: i * .07 }); for (const [x, y] of [[-6, 0], [5, 1], [0, -6]]) P.dot(x, y, 'g5', .95); },
  };
  function objet(nom, a, b) { const P = new Pen(80, 70, 38, 42); P.light(-.4, -.75, .52); OBJETS[nom](P, a, b); P.finish({ rim: [-1, -1] }); return RIG.flatten(P.frame(), { rim: [255, 200, 130], rimK: .4 }); }

  RIG.JOBS.mine = (quoi, ...a) => (quoi === 'fond' ? fond(...a) : quoi === 'massif' ? massif(...a) : objet(quoi, ...a));
  RIG.MINE = { plan, LUEUR };
});
