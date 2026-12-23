/* recrues-legendes2.js : les Légendes, seconde série. Quatorze personnages, quatorze corps : une espèce chacun, dessinée pour lui seul.
   Dans l'ordre : le Reflet, le Pixel, la Bulle, Minuit moins cinq, la Dernière Vague, la Lune en visite, le Marionnettiste sans mains,
   le Cheval de manège, la Baleine du ciel, la Chimère en désaccord, le Très Vieux Dragon, la Petite Souris des dents, le Vent, le Creux. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { RC, xf, mul, ap, ik, chain, spline, clamp, lerp, smooth, hash2, ARMES, HUMAIN, DETAIL, EMIT, NOLINE } = RIG, { K } = RIG.CLIPS, { dans, poser, gros } = RC, { sin, cos, abs, PI, sqrt, max, min, floor, round, hypot, atan2, asin, sign, pow } = Math, TAU = PI * 2;

  /* ================= PETITS OUTILS ================= */
  /* repère du corps : il penche et s'écrase autour de ses hanches, à la hauteur h */
  const corps = (p, h = 8) => mul(xf(p.x, p.y - h, p.lean, 1 / sqrt(p.s), p.s), xf(0, h));
  /* une forme lisse, une forme à angles vifs, une boule */
  const lisse = (P, l, m, o = {}, b = 2, c = .4, d = 3) => P.begin(o.k || 0).poly(spline(l, true, d), { bevel: b, curve: c }).commit(m, o), franc = (P, l, m, o = {}, b = 1.2, c = 0) => P.begin().poly(l, { bevel: b, curve: c }).commit(m, o), boule = (P, x, y, rx, ry, m, o = {}) => P.begin().ball(x, y, rx, ry, o.r || 0).commit(m, o);
  /* un point, un trait : doublés au grand format, où ils perdraient sinon la moitié de leur poids */
  const pt = (P, x, y, m, t, o) => { P.dot(x, y, m, t, o); if (gros(P)) { P.dot(x + .5, y, m, t, o); P.dot(x, y + .5, m, t, o); P.dot(x + .5, y + .5, m, t, o); } };
  const tr = (P, l, m, t, o) => { P.path(l, m, t, o); if (gros(P)) { P.path(l.map(([x, y]) => [x + .5, y]), m, t, o); P.path(l.map(([x, y]) => [x, y + .5]), m, t, o); } };
  /* un fil : un pixel de large, sans contour autour */
  function fil(P, l, m, t) { const n = P.flag, q = []; const f = P._dot; P._dot = function (x, y, ...a) { f.call(this, x, y, ...a); if (x >= 0 && y >= 0 && x < this.w && y < this.h) q.push(y * this.w + x); return this; }; P.path(l, m, t); P._dot = f; for (const i of q) n[i] |= NOLINE; }
  /* l'arme tenue ; endormi, on la couche par terre au lieu de la planter dans le sol */
  function arme(P, g, x, y, a, o = {}) { const L = g.arme >= 0 ? ARMES.fiche(g.famille || 'lame', g.arme).L * (o.k || 1) : 0; if (L && a > 0 && a < PI / 2 && y + sin(a) * L > -2) a = asin(clamp((-2 - y) / L, -.2, 1)); RC.arme(P, g, x, y, a, o); return a; }
  /* l'épaule forgée et son ornement */
  function epaule(P, g, x, y, r = 3.4, a = -.5, k = .7) { if (!(g.armure >= 0)) return; boule(P, x, y, r, r * .84, RC.metal(g), { shadow: [1, 1, .2] }); if (RC.rang(g) !== 2 || k > .9) RC.ornement(P, g, x - .2, y - r * .5, a, k); }
  /* un anneau : le tour d'une ellipse, en boudin de rayon r, de l'angle a à l'angle b */
  function anneau(P, x, y, rx, ry, r, m, o = {}, a = 0, b = TAU, n = 22) { P.begin(o.k || 0); for (let i = 0; i < n; i++) { const u = a + (b - a) * i / n, v = a + (b - a) * (i + 1) / n; P.limb(x + cos(u) * rx, y + sin(u) * ry, r, x + cos(v) * rx, y + sin(v) * ry, r); } return P.commit(m, o); }
  const ovale = (x, y, rx, ry, n = 14, a = 0, b = TAU) => { const l = []; for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n; l.push([x + cos(u) * rx, y + sin(u) * ry]); } return l; };
  /* bouffées qui montent et se défont : n nuages sur h pixels */
  function fumee(P, p, x, y, n = 3, h = 14, r = 2.8, m = 'ashlight', b = .06) { for (let i = 0; i < n; i++) { const u = (p.ph + i / n) % 1, R = r * (.5 + .9 * u) * (1 - u * u * .75); P.begin().ball(x - p.v * 9 * u + 1.7 * sin(u * 5 + i * 2.4) * u, y - h * u, R, R * .84).commit(m, { bias: b - .22 * u, flag: NOLINE }); } }
  /* ne peint que sur ces parties du dessin */
  function sur(P, ids, f) { const d = P._dot; P._dot = function (x, y, ...a) { if (x >= 0 && y >= 0 && x < this.w && y < this.h && ids.includes(this.ord[y * this.w + x])) d.call(this, x, y, ...a); return this; }; f(); P._dot = d; }

  /* ================= 1. LE REFLET =================
     L'image d'Ilan, sortie de son miroir avec le cadre. Tout est à l'envers : les couleurs, la main de l'arme, l'humeur. */
  const REFLET = { corps: 'normal', peau: 'hPale', coiffure: 'epi', teinte: 'bleu', tenue: 'noble', couleur: 'noir' };
  RC.espece('reflet', {
    pen: [190, 142, 78, 120], allure: 'pas', fight: { front: 14, hit: [2, 26], reach: 26, shadow: [32, 6, 0], chips: ['#e4e8ff', '#e0a22e'] },
    clips: { repos: RC.boucle(28, 9, (t) => { const b = sin(t * TAU), q = sin(t * TAU - .8), h = smooth(.46, .56, t) * (1 - smooth(.84, .94, t)); return { s: 1 + .02 * b, hy: -.7 * q, ty: -.4 * q - .6 * h, tilt: -.2 * h, tx: -.8 * h, h2x: 3 * h, h2y: -4 * h, v: .06 * b, oeil: h > .4 ? 'closed' : t > .24 && t < .29 ? 'blink' : 'open' }; }) },
    dessin(P, p, g) {
      const C = corps(p, 20), T = (x, y) => ap(C, x, y), f = p.ph * TAU, w = max(0, p.v) * 1.6, E = P.echelle();
      // l'écharpe : elle flotte contre le vent
      const n0 = T(-3, -40); for (const [d, l, b] of [[-.42, 12, -.2], [0, 20, -.04]]) HUMAIN.ribbon(P, n0[0], n0[1], { ang: PI * 1.1 + d + p.v * .34, bend: -.3, amp: .4, ph: f - d * 2, k: 4.2, len: l, w: 2.1 }, 'D', b);
      // les jambes : culotte de nuit, bottes blanches à revers d'or
      for (const i of [1, 0]) { const [dx, dy] = RC.pas(p, i, 2, 6, 4), b = i ? -.2 : -.08, k = RC.jambe(P, 'C', T(i ? 3 : -2.6, -18), [p.x * .5 + (i ? 7 : -6) + dx, dy], 9, 8.8, 2.5, { pied: [0, 3], bias: b }), a = atan2(k.y - k.ey, k.x - k.ex), q = (u) => [lerp(k.ex, k.x, u), lerp(k.ey, k.y, u)]; P.begin(1).limb(...q(.62), 2.7, ...q(0), 2.1).poly(spline([[k.ex - 2.4, k.ey - 1], [k.ex + 1.6, k.ey - 2], [k.ex + 6.4, k.ey + 1.8], [k.ex + 6.4, k.ey + 3], [k.ex - 2.4, k.ey + 3]], true, 3), { bevel: 1.8 }).commit('hBlanc', { bias: b }); tr(P, [[k.ex - 2.2, k.ey + 2.3], [k.ex + 6, k.ey + 2.3]], 'C', .16); dans(P, xf(...q(.66), a), () => franc(P, [[-1.2, -3.3], [1.4, -3.5], [1.4, 3.5], [-1.2, 3.3]], 'gold', { bias: b }, 1.2)); }
      // le miroir : la glace, puis le cadre
      const M = mul(C, xf(-.4, -27, -.1 - p.v * .06)); P.use(M);
      const gl = P.begin().ball(0, 0, 14.4, 13.6).commit('G', { at: [0, 0], glow: .3, tex: (x, y) => { x /= E; y /= E; const d = x + y * .9, u = ((d - p.ph * 56 + 200) % 56); return (u < 3 ? .5 : u > 5 && u < 6.4 ? .3 : 0) + (d < -6 ? .16 : d > 9 ? -.14 : 0); } });
      P.begin().poly([[-3.6, 4], [6, 4], [6.6, 8], [8.4, 13.6], [-6, 13.6], [-4.4, 8]], { bevel: 0 }).commit('C', { only: [gl], bias: -.1, tex: (x, y) => (((y / E + p.ph * 3) % 3) < 1 ? .3 : 0) }); // son propre reflet, à lui
      anneau(P, 0, 0, 15.6, 14.8, 2.1, 'gold', { shadow: [0, 1, .2] }); anneau(P, 0, 0, 13.7, 12.9, .5, 'gold', { edge: 0, bias: -.34 });
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .3; pt(P, cos(a) * 15.8 - .5, sin(a) * 15 - .5, 'gold', i & 1 ? .98 : .2); }
      for (const s of [-1, 1]) { P.begin().lock(s * 15.6, 1, s * 4.6, -6.4, 4.4, s * 2.6).commit('gold', { bias: .04 }); P.begin().lock(s * 15.6, -1, s * 4.4, 6.4, 4.2, s * -2.6).commit('gold', { bias: -.06 }); P.begin().ball(s * 16.4, 0, 2, 2.2).commit('gold'); }
      P.begin().poly(spline([[-4.6, 13.4], [0, 12.4], [4.6, 13.4], [2.6, 16.8], [0, 19.4], [-2.6, 16.8]], true, 3), { bevel: 1.6 }).commit('gold', { shadow: [0, 1, .2] }); boule(P, 0, 15.6, 1.5, 1.6, 'j3', { edge: 1 });
      P.use(null);
      // le bras de l'arme : le gauche, bien sûr
      const eF = T(5, -35.6), h = [eF[0] + 13.4 + p.hx, eF[1] + 5.6 + p.hy]; p.wa = arme(P, g, h[0], h[1], p.wa, { seconde: null }); RC.bras(P, 'C', eF, h, 2.3, { bias: -.1, sens: -1, main: 2.6, mm: 'hBlanc', l: 8 });
      // l'habit, serré à la taille ; il sort de la glace
      P.use(C); P.begin().poly(spline([[-5.8, -35], [-2.8, -38.2], [3.8, -38.2], [6.9, -35], [6.2, -30], [4.6, -26], [4.8, -22.4], [.6, -21.4], [-4, -22.4], [-4.2, -26], [-5.8, -30]], true, 3), { bevel: 4.6, curve: .72 }).commit('C', { shadow: [0, 1, .2] });
      P.begin().poly([[.6, -37], [5.4, -36.4], [6, -30], [4.4, -23.6], [2.2, -23.6], [1.2, -30]], { bevel: 1 }).commit('C', { edge: 1, bias: .12 }); for (const y of [-33.4, -30, -26.6]) { pt(P, 2, y, 'gold', .95); pt(P, 4.8, y + .2, 'gold', .8); } tr(P, [[.2, -36.6], [1, -30], [1.8, -23.4]], 'gold', .7);
      RC.plaque(P, g, [[-5.6, -35], [-1.6, -38], [3.8, -38], [7, -35], [6.6, -30], [4.6, -25.4], [-3.8, -25.4], [-5.6, -30]], { bv: 3.6, cv: .7, filet: [[-2.6, -34], [1.8, -30.4], [5.4, -34]] }); if (g.armure >= 0) { tr(P, [[2.8, -37], [3, -26]], RC.metal(g), .9); tr(P, [[-3.6, -25], [.6, -24.2], [4.4, -25]], 'gold', .8); }
      else dans(P, xf(-2.6, -34.4, .1 * sin(f - 1) - p.v * .3), () => { franc(P, [[-1.4, 0], [1.2, 0], [1, 3.4], [-1.2, 3.4]], 'scarf', { edge: 1 }, .4); boule(P, 0, 5, 2.1, 2.1, 'hBlanc', { edge: 1, bias: -.1 }); pt(P, -.4, 4.4, 'hBlanc', .98); }); // sa médaille : d'argent, évidemment
      for (const [r, d, t] of [[5.6, 0, .98], [8.4 + .8 * sin(f), 1.6, .74]]) tr(P, ovale(.4, -22.6 + d, r, r * .3, 10, -.1, PI + .1), 'G', t); P.use(null);
      // la tête d'Ilan, en mieux coiffée
      const nk = T(.8, -39.4), H = mul(xf(nk[0] + p.tx, nk[1] + p.ty, p.lean * .4 + p.tilt), xf(0, 0)), las = p.oeil === 'open'; P.begin().limb(nk[0], nk[1] + 1.4, 2.5, H[4], H[5] - 2, 2.4).commit('hPale', { bias: -.22, edge: 1 });
      HUMAIN.head(P, H, { eye: las ? 'las' : p.oeil, mouth: p.bouche, wind: w, scarf: { ph: f }, sway: p.v }, { id: 'nali', allure: REFLET, casque: g.casque });
      P.use(H); const iris = { d: ['hOcre', .34], i: ['hOcre', .7], l: ['hOcre', .86] }, fin = gros(P); if (las) { if (fin) { P.stamp(['......', '......', '......', '..dli.', '..ii..'], -.4, -7.4, iris); P.stamp(['....', '....', '....', '.dli', '.ii.'], 4.8, -7.4, iris); } else { P.stamp(['...', '.di'], -.2, -6.6, iris); P.stamp(['..', 'di'], 5, -6.6, iris); } } else if (p.oeil === 'angry') { if (fin) { P.stamp(['......', '......', '..ddi.', '..dli.', '..dii.', '..ii..'], -.5, -7.6, iris); P.stamp(['....', '....', '.ddi', '.dli', '.dii', '.ii.'], 4.8, -7.6, iris); } else { P.stamp(['...', '.dl', '.ii'], -.2, -7.4, iris); P.stamp(['..', 'dl', 'ii'], 5, -7.4, iris); } }
      pt(P, .4, -2.6, 'ink', .1); P.use(null); // une mouche, là où l'autre a de la suie
      P.use(mul(C, xf(.8, -38.8, 0))); P.begin(1).poly(spline([[-6, .2], [-5, -3], [0, -1.6], [5.6, -2.6], [6.6, .8], [3.6, 3.6], [-2.8, 3.4]], true, 4), { bevel: 2.8, curve: .3 }).commit('D', { shadow: [0, 1, .22] }); tr(P, [[-5, -.8], [-1, .8], [2, .6], [5.6, -.6]], 'D', .14); tr(P, [[-4.2, -2], [-1.4, -.9]], 'D', .8); tr(P, [[2, -.9], [4.8, -1.8]], 'D', .8); P.use(null);
      // le bras libre, la main sur la hanche ; il remet son écharpe en place
      const eN = T(-4.6, -35.4), h2 = [eN[0] - 4.4 + p.h2x, eN[1] + 14 + p.h2y]; RC.bras(P, 'C', eN, h2, 2.5, { sens: 1, main: 2.6, mm: 'hBlanc', l: 9.4, bias: .03 }); epaule(P, g, eN[0] - .2, eN[1] - .6, 4, -.6, .9); if (g.armure < 0) { boule(P, eN[0] - .2, eN[1] - .8, 3.4, 2.4, 'gold', { edge: 1, shadow: [1, 1, .2] }); for (const x of [-2.4, -.6, 1.2]) pt(P, eN[0] + x, eN[1] + 1.6, 'gold', .5); }
      // des éclats de glace qui n'ont pas compris que c'était fini
      for (let i = 0; i < 5; i++) { const a = i * 1.3 + .5 * sin(f + i * 2), x = -20 - (i * 7 % 5) * 2 + 2 * sin(f + i), y = -14 - i * 8 + 2 * cos(f + i * 1.7), q = T(x - p.v * 5, y), s = 1.6 + (i % 3) * .7; dans(P, xf(q[0], q[1], a), () => franc(P, [[-s, -s * .6], [s * 1.2, -s * .3], [-s * .2, s]], 'G', { glow: .45 + .4 * (sin(f * 2 + i * 1.9) > .5) }, 0)); }
      return { hand: h, wa: p.wa, head: [H[4], H[5] - 8], eye: ap(H, 3, -6.4), mouth: ap(H, 6, -3), chest: T(1, -30) };
    },
  });

  /* ================= 2. LE PIXEL =================
     Un seul carré, d'une seule couleur, sans une ombre : le monde a du relief, lui a des principes. Il ne penche pas, il se décale ; il ne rougit pas, il est rouge.
     Quand il se donne à fond (p.fx), il monte en définition, et l'on découvre ce qu'il contient : lui. */
  const PORTRAIT = ['ddddddddddddddd', 'dddddwwwwwddddd', 'dddwwwwwwwwwddd', 'ddwwvwwwvwwwwdd', 'ddwvwwwaaaaawdd', 'dwwwvwaaaaaaadd', 'dwvwwwakkaakkdd', 'dwwvwwaoooaaadd', 'dvwwvwaokoakaad', 'dwvwwwaoooaaaad', 'ddwwvwbakkkakkd', 'ddvwwwbaaakaadd', 'dddwwwrwwaaaddd', 'ddrrjrrrwwwrrrd', 'drrrjrrrrwrrjrr'], TEINTES = { d: ['D', .5], w: ['eyewhite', .9], v: ['D', .84], a: ['A', .62], b: ['A', .36], k: ['ink', .1], o: ['gold', .8], r: ['B', .42], j: ['C', .8] }, PLAT = DETAIL | EMIT | NOLINE;
  /* un rectangle sans relief ni contour, aux pixels près */
  const plat = (P, x, y, w, h, m, t) => P.begin().poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { bevel: 0 }).commit(m, { flag: PLAT, edge: 0, bias: t - (m === 'ink' || m === 'eyewhite' ? .81 : .59) });
  RC.espece('gros-pixel', {
    pen: [176, 136, 66, 112], allure: 'pas', fight: { front: 17, hit: [2, 24], reach: 24, shadow: [32, 6, 0], chips: ['#f29ab0', '#a63e70'] },
    clips: { repos: RC.boucle(26, 9, (t) => ({ y: t > .5 ? -1.2 : 0, h2y: t > .56 ? -1 : 0, hy: t > .44 ? -1 : 0, net: t > .6 && t < .82 ? .3 : 0, oeil: t > .84 && t < .93 ? 'closed' : 'open' })), joie: RC.boucle(16, 14, (t) => { const u = sin(t * PI); return { y: -8 * u * u, hy: -7, wa: -1.5 + .2 * sin(t * TAU), h2y: -8, wb: -1.6, m: t, ma: .3, tourne: t, oeil: 'happy', bouche: 'grin' }; }) },
    dessin(P, p, g) {
      const dt = p.oeil === 'hurt', M = { angry: 'B', happy: 'C', sad: 'D' }[p.oeil] || (dt ? 'eyewhite' : 'A'), ton = p.dort ? .3 : dt ? .9 : p.oeil === 'wide' ? .72 : .56, q = (v, n = 2) => round(v / n) * n;
      const X = q(p.x), Y = -9 + q(p.y), H = min(36, q(30 * p.s)), c = p.tourne == null ? 1 : cos(p.tourne * TAU), W = max(1, round(q(900 / H) * abs(c))), pas = (i) => { const [a, b] = RC.pas(p, i, 2, 6, 5); return [q(p.x * .5 + (i ? 7 : -7) * (abs(c) * .8 + .2) + a, 1), q(b, 1)]; }, dec = (y) => round(p.lean * (Y - y));
      // deux jambes, un angle droit chacune
      for (const i of [1, 0]) { const [fx, fy] = pas(i), hx = X + q((i ? 7 : -7) * abs(c), 1), b = i ? .24 : .36, m = round((Y + fy) / 2) - 1; plat(P, hx - 1, Y - 1, 3, m - Y + 2, M, b); plat(P, min(hx, fx) - 1, m, abs(fx - hx) + 3, 2, M, b); plat(P, fx - 1, m, 3, fy - m - 2, M, b); plat(P, fx - 2, fy - 3, 7, 3, M, b); }
      // l'autre main : un carré, plus petit
      const h2 = [q(X - 19 + p.h2x, 1), q(Y - 14 + p.h2y, 1)]; plat(P, h2[0] - 2, h2[1] - 3, 5, 5, M, ton + .12);
      // lui
      const net = max(p.fx, p.net || 0), n = net > .8 ? 15 : net > .5 ? 5 : net > .24 ? 2 : 0, x0 = X - floor(W / 2);
      if (!n || c < .9) for (let y = 0; y < H; y += 6) plat(P, x0 + dec(Y - H + y), Y - H + y, W, min(6, H - y), M, c < 0 ? ton - .14 : ton);
      else for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const e = 15 / n, w = W / n, hh = H / n, a = round(i * w), b = round(j * hh); plat(P, x0 + dec(Y - H + b) + a, Y - H + b, round((i + 1) * w) - a, round((j + 1) * hh) - b, ...(n === 2 ? [M, ton + (i + j & 1 ? .16 : -.1)] : TEINTES[PORTRAIT[floor((j + .5) * e)][floor((i + .5) * e)]])); }
      if (p.dort) { const u = (v) => abs(((v % 2) + 2) % 2 - 1); plat(P, x0 + 2 + round(u(p.ph * 2 + .3) * (W - 7)), Y - H + 2 + round(u(p.ph * 4 + .1) * (H - 7)), 3, 3, M, .62); } // écran de veille
      // deux yeux d'un pixel, et le monocle qui va avec
      const ey = Y - H + round(H * .4), D = dec(ey), nx = X + round(3 * c) + D, fx = X + round(12 * c) + D; if (c > .3 && n < 5) {
        const clos = p.oeil === 'blink' || p.oeil === 'closed', e = clos ? [M, ton - .24] : dt ? ['ink', .1] : ['ink', .1]; for (const x of [nx, fx]) { pt(P, x, ey, ...e); if (p.oeil === 'closed') pt(P, x + 1, ey, ...e); if (p.oeil === 'wide') pt(P, x, ey - 1, ...e); }
        poser(P, ['.ooo.', 'o...o', 'o...o', 'o...o', '.ooo.'], nx - 2, ey - 2, { o: ['gold', .86] }); pt(P, nx - 1, ey - 2, 'gold', .99); tr(P, [[nx - 2, ey + 2], [nx - 2 - round(c), ey + 6], [nx - 2 - round(5 * c), ey + 9 + round(p.v * 2)], [nx - 2 - round(10 * c), ey + 8]], 'gold', .66);
        const b = p.bouche; if (b === 'yell') plat(P, nx + 4, ey + 6, 4, 3, 'ink', .1); else if (b === 'talk') plat(P, nx + 4, ey + 7, 3, 2, 'ink', .1); else if (b === 'grin') plat(P, nx + 3, ey + 6, 5, 1, 'eyewhite', .9); else plat(P, nx + 4, ey + 7, 3, 1, 'ink', .3);
      }
      const T0 = dec(Y - H); RC.coiffe(P, g, p, X + 5 + T0, Y - H - 1, 8, .16); P.use(null);
      const h = [q(X + 20 + p.hx + dec(Y - 15), 1), q(Y - 14 + p.hy, 1)]; p.wa = arme(P, g, h[0] + .5, h[1] + .5, p.wa, { seconde: [h2[0] + .5, h2[1], p.wb] }); plat(P, h[0] - 2, h[1] - 2, 5, 5, M, ton + .16);
      return { hand: h, wa: p.wa, head: [X, Y - H + 6], eye: [nx, ey], mouth: [nx + 5, ey + 7], chest: [X, Y - H / 2] };
    },
  });

  /* ================= 3. LA BULLE =================
     Une bulle de bande dessinée qui a perdu son personnage. Pas de visage : un signe, et tout son contour qui change d'humeur (cri en pointes, songe en nuage). */
  const SIGNES = {
    coeur: [['..kk...kk..', '.krrk.krrk.', 'krhrrkrrrrk', 'krhrrrrrrrk', 'krrrrrrrrrk', '.krrrrrrrk.', '..krrrrrk..', '...krrrk...', '....krk....', '.....k.....']],
    eclair: [['....kkkkk', '...kjjjk.', '..kjjjk..', '.kjjjkkk.', 'kjjjjjjk.', 'kkkkjjk..', '..kjjk...', '.kjjk....', '.kjk.....', 'kjk......', 'kk.......']],
    etoile: [['.....k.....', '....kjk....', '....kjk....', 'kkkkjjjkkkk', 'kjhjjjjjjjk', '.kjjjjjjjk.', '..kjjjjjk..', '..kjjjjjk..', '.kjjjkjjjk.', '.kjkk.kkjk.', '.kk.....kk.']],
    nuage: [['....kkk....', '..kkwwwkk..', '.kwwwwwwck.', 'kwwwwwwcwck', 'kwcwwwwwcck', '.kkkkkkkkk.']],
    question: [['.kkkk.', 'kk..kk', '....kk', '...kk.', '..kk..', '..kk..', '......', '..kk..', '..kk..']],
    exclame: [['kkk', 'kkk', 'kkk', 'kkk', '.k.', '.k.', '...', '.k.', 'kkk', '.k.']],
    z: [['kkkkk', '...k.', '..k..', '.k...', 'kkkkk']], petitz: [['kkk', '.k.', 'kkk']],
    note: [['..kkkkk', '..kkkkk', '..k...k', '..k...k', '..k...k', '.kk..kk', 'kkk.kkk', 'kk..kk.']],
  }, ENCRES = { k: ['ink', .1], r: ['B', .5], h: ['B', .9], j: ['C', .62], w: ['eyewhite', .9], c: ['D', .7] };
  const signe = (P, nom, x, y) => { const r = SIGNES[nom][0]; poser(P, r, x - r[0].length / 2, y - r.length / 2, nom === 'etoile' ? Object.assign({}, ENCRES, { h: ['C', .95] }) : ENCRES); };
  const HUMEUR = { angry: 'eclair', happy: 'coeur', hurt: 'etoile', sad: 'nuage', wide: 'exclame', closed: 'z' };
  RC.espece('bulle-bd', {
    pen: [180, 142, 72, 116], allure: 'flotte', haut: 3, fight: { front: 17, hit: [2, 32], reach: 24, shadow: [28, 5, 0], chips: ['#ffffff', '#120912'], vole: 9 },
    clips: { repos: RC.boucle(30, 9, (t) => { const b = sin(t * TAU), q = sin(t * TAU * 2 - .8); return { y: -1.6 - 1.4 * b, s: 1 + .015 * q, hy: .8 * q, h2y: .8 * b, v: .06 * b, signe: t < .56 ? 'points' : t < .72 ? 'question' : 'points', cherche: K(t, [[0, .1], [.12, .1], [.26, .95, 'b'], [.34, .8], [.4, 1], [.46, .85], [.62, -.9, 'b'], [.7, -.75], [.76, -1], [.86, -.9], [1, .1]]), oeil: RC.cligne(t) }; }) },
    dessin(P, p, g) {
      const X = p.x, Y = -34 + p.y, e = 1 / sqrt(p.s), h0 = 17.4 * e, v0 = 12.6 * p.s, f = p.ph * TAU, E = P.echelle(), cri = p.oeil === 'angry' || p.bouche === 'yell', dort = p.oeil === 'closed', R = xf(X, Y, p.lean * .6 + p.tilt * .5), S = (p.oeil === 'open' || p.oeil === 'blink') && !p.bouche && p.signe || (dort ? 'z' : p.bouche === 'talk' ? 'parle' : HUMEUR[p.oeil] || 'points');
      const tour = (d) => { const l = [], n = cri ? 26 : 40; for (let i = 0; i < n; i++) { const a = i / n * TAU, c = cos(a), s = sin(a), z = 2 / 2.7; let k = 1; if (cri) k = i & 1 ? 1.3 + .1 * hash2(i, floor(p.ph * 8)) : .94; else if (p.oeil === 'sad') k = 1 + .05 * sin(a * 6 + f) + (s > .3 ? .08 * sin(a * 9) : 0); else k = 1 + .016 * sin(a * 3 + f); l.push([(h0 + d) * k * sign(c) * pow(abs(c), z), (v0 + d) * k * sign(s) * pow(abs(s), z)]); } return cri ? l : spline(l, true, 2); };
      const nuage = (d) => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .3; P.ball(cos(a) * 12.4 * e, sin(a) * 7.4 * p.s, 6 + d + .4 * sin(f + i * 2), 5.6 + d); } P.ball(0, 0, 13, 9); };
      // la main du fond : les petites bulles d'une pensée
      const bul = (x, y, r, t = .36) => { P.begin().ball(x, y, r + 1.1, r + 1.1).commit('ink', { bias: -.4, flag: NOLINE }); P.begin().ball(x, y, r, r).commit('A', { edge: 0, bias: t, flag: NOLINE, tex: (a, b, u, v) => (u + v > .75 ? -.24 : 0) }); }, main = (E, h, d) => { for (const [u, r] of [[.3, 1.3], [.62, 2]]) bul(lerp(E[0], h[0], u), lerp(E[1], h[1], u) + sin(f + d + u * 5) * .7, r); bul(h[0], h[1], 3, .3); };
      const h2 = [X + 22 + p.h2x, Y + 2 + p.h2y]; main(ap(R, 12, 0), h2, 0);
      // la pointe : elle cherche quelqu'un
      const cz = p.cherche == null ? .2 + .5 * sin(f) - p.v * .8 : p.cherche, qx = 2 + cz * 13, qy = 16 - 3.4 * cz * cz - (cri ? 2 : 0), bx = -1 + cz * 4, pointe = (d) => { const l = [], y0 = v0 - 4, c = [bx + cz * 1.4, y0 + qy * .56]; for (const [s, u0, u1] of [[-1, 0, 1], [1, 1, 0]]) for (let i = 0; i < 5; i++) { const u = lerp(u0, u1, i / 5), a = bx + s * (5 + d), v = 1 - u; l.push([v * v * a + 2 * v * u * (c[0] + s * (1.6 + d)) + u * u * (qx + s * d * .3), v * v * y0 + 2 * v * u * c[1] + u * u * (y0 + qy + d * 1.6)]); } P.poly(l, { bevel: 0 }); };
      P.use(mul(xf(1.6, 1.8), R)); P.begin(); if (dort) nuage(1.4); else { P.poly(tour(1.4), { bevel: 0 }); pointe(1); } P.commit('D', { bias: -.1, flag: PLAT }); // la couleur, imprimée un peu de travers
      P.use(R); P.begin(); if (dort) nuage(1.5); else { P.poly(tour(1.5), { bevel: 0 }); pointe(1); } P.commit('ink', { bias: -.4, flag: NOLINE });
      const trame = (x, y) => { const a = x / E / h0 * .55 + y / E / v0 * .8, u = floor(x / E) + 200, w = floor(y / E) + 200, q = !(w & 1) && u % 4 === (w % 4 ? 2 : 0), q2 = (w & 1) && u % 4 === (w % 4 === 1 ? 1 : 3); return a > .8 ? ((u + w) & 1 ? -.36 : -.1) : a > .54 ? (q || q2 ? -.34 : 0) : a > .16 && q ? -.3 : 0; };
      P.begin(); if (dort) nuage(0); else { P.poly(tour(0), { bevel: 0 }); pointe(0); } P.commit('A', { edge: 0, at: [0, 0], bias: .36, flag: NOLINE, tex: trame });
      if (dort) for (const [x, y, r] of [[-3, 14, 2.6], [-6, 18.6, 1.8], [-8, 22, 1.1]]) { P.begin().ball(x, y + sin(f + x) * .6, r + 1, r + 1).commit('ink', { bias: -.4, flag: NOLINE }); P.begin().ball(x, y + sin(f + x) * .6, r, r).commit('A', { edge: 0, bias: .3, flag: NOLINE }); }
      tr(P, spline([[-h0 * .8, -v0 * .1], [-h0 * .72, -v0 * .56], [-h0 * .46, -v0 * .76]], false, 3), 'A', .62); P.use(null);
      // le signe
      const c = ap(R, 0, -.4), sa = p.bouche === 'yell' ? [round(hash2(3, floor(p.ph * 20)) * 2 - 1), round(hash2(7, floor(p.ph * 20)) * 2 - 1)] : [0, 0];
      if (S === 'points') for (let i = 0; i < 3; i++) { const u = max(0, sin(f * 2 - i * .9)); P.begin().ball(c[0] - 6 + i * 6, c[1] + .6 - 2.6 * u, 1.7, 1.7).commit('ink', { edge: 0, bias: -.6, flag: NOLINE }); }
      else if (S === 'parle') for (let j = 0; j < 3; j++) { const n = [17, 20, 13][(j + floor(p.ph * 4)) % 3]; tr(P, Array.from({ length: n / 2 + 1 | 0 }, (_, i) => [c[0] - 10 + i * 2, c[1] - 5 + j * 4.4 + (((i * 7 + j * 3 + floor(p.ph * 8)) % 3) - 1) * .9]), 'ink', .1); }
      else if (S === 'z') { signe(P, 'z', c[0] - 5, c[1] + 3 + sin(f)); signe(P, 'z', c[0] + 2, c[1] - 2 + sin(f + 1)); signe(P, 'petitz', c[0] + 8, c[1] - 6 + sin(f + 2)); }
      else { const bat = S === 'coeur' ? sin(f * 2) : 0; signe(P, S, c[0] + sa[0], c[1] + sa[1] - (bat > .4 ? 1 : 0)); if (S === 'nuage') for (let i = 0; i < 3; i++) { const u = (p.ph * 2 + i / 3) % 1; pt(P, c[0] - 3 + i * 3, c[1] + 3.4 + u * 4, 'D', .5); pt(P, c[0] - 3 + i * 3, c[1] + 4.4 + u * 4, 'D', .5); } if (S === 'coeur') for (const [x, y, k] of [[-11, 4, 0], [11, -4, 2]]) if (sin(f * 2 + k) > 0) poser(P, ['r.r', 'rrr', '.r.'], c[0] + x - 1.5, c[1] + y - 1, ENCRES); }
      RC.coiffe(P, g, p, ...ap(R, 1, -v0 + 1), 8, p.lean * .6 + p.tilt * .5); P.use(null);
      const eN = ap(R, 13, 6), h = [X + 23 + p.hx, Y + 10 + p.hy]; p.wa = arme(P, g, h[0], h[1], p.wa, { seconde: [h2[0], h2[1], p.wb] }); main(eN, h, 1);
      return { hand: h, wa: p.wa, head: ap(R, 0, -v0), eye: ap(R, 4, -2), mouth: ap(R, qx, v0 + qy), chest: ap(R, 0, 0) };
    },
  });

  /* ================= 4. MINUIT MOINS CINQ =================
     Une comtoise en noyer. Son balancier est un cœur, son coucou est un anxieux, et ses aiguilles lui font une mèche sur le front.
     Elle marche comme on déplace une armoire. Quand elle se donne à fond (p.fx), il est minuit : elle a enfin raison. */
  const COEUR = ['.rr.rr.', 'rhrrrrd', 'rrrrrrd', '.rrrrd.', '..rrd..', '...d...'], ROUGE = { r: ['C', .5], h: ['C', .92], d: ['C', .26] };
  const COUCOU = [['...hh.....', '..yyyy....', '.yyywwk...', '.yyywkkoo.', 'dyyywwkooo', 'ddyyyyy...', '.ddyyyyd..', '..dddyd...'], ['...hh.....', '..yyyy....', '.yyywwkoo.', '.yyywkkoo.', 'dyyywwknn.', 'ddyyyyyooo', '.ddyyyyd..', '..dddyd...']], PLUMES = { y: ['D', .74], h: ['C', .7], d: ['D', .36], w: ['eyewhite', .95], k: ['ink', .1], o: ['hot', .7], n: ['maw', .3] };
  RC.espece('comtoise', {
    pen: [188, 158, 74, 134], allure: 'pas', fight: { front: 14, hit: [1, 26], reach: 26, shadow: [30, 6, 0], chips: ['#8a5a34', '#e0a22e'] },
    clips: { repos: RC.boucle(36, 9, (t) => { const b = sin(t * TAU * 2), q = sin(t * TAU * 2 - .8); return { s: 1 + .012 * b, hy: -.7 * q, h2y: -.7 * b, tac: t * 2, coucou: K(t, [[0, 0], [.5, 0], [.55, 1, 'b'], [.8, 1], [.85, 0, 'i'], [1, 0]]), oeil: t > .56 && t < .66 ? 'wide' : RC.cligne(t, .28), tilt: .03 * q }; }) },
    dessin(P, p, g) {
      const f = p.ph * TAU, E = P.echelle(), tac = sin((p.tac == null ? p.ph * (p.dort ? 1 : 2) : p.tac) * TAU), dandine = p.ma * .07 * sin(p.m * TAU), C = corps(Object.assign({}, p, { lean: p.lean * .7 + dandine }), 5), T = (x, y) => ap(C, x, y), juste = p.fx > .45, crie = p.oeil === 'wide' || p.oeil === 'hurt' || p.bouche === 'yell', cou = max(p.coucou || 0, juste || p.oeil === 'hurt' ? 1 : 0, p.oeil === 'happy' ? .9 : 0);
      // le bras du fond, tout en cuivre, et ses rotules
      const membre = (e, h, b, s) => { const k = ik(e[0], e[1], h[0], h[1], 9.4, 9.4, s); P.begin().limb(e[0], e[1], 1.7, k.x, k.y, 1.4).commit('Bm', { bias: b, shadow: [1, 1, .16] }); P.begin().limb(k.x, k.y, 1.4, h[0], h[1], 1.6).commit('Bm', { bias: b, shadow: [1, 1, .16] }); boule(P, k.x, k.y, 2.1, 2.1, 'gold', { bias: b }); boule(P, e[0], e[1], 2.6, 2.6, 'gold', { bias: b }); };
      const e2 = T(-9, -27), h2 = [e2[0] - 5 + p.h2x, e2[1] + 14 + p.h2y]; membre(e2, h2, -.12, 1); boule(P, h2[0], h2[1], 2.7, 2.7, 'Bm', { bias: -.1 });
      // la chaîne et sa pomme de pin, qui descend sans se presser
      const cx = T(-7.4, -28), cl = 11 + 5 * (p.ph < .9 ? p.ph / .9 : (1 - p.ph) * 10), ca = .1 * sin(f - 1) + p.v * .5, cq = [cx[0] - 6.6 - sin(ca) * cl, cx[1] + cos(ca) * cl]; for (let i = 0; i <= cl; i += 1) pt(P, lerp(cx[0] - 6.6, cq[0], i / cl), lerp(cx[1], cq[1], i / cl), 'gold', i & 1 ? .86 : .36);
      // les pieds : deux pattes de lion
      for (const i of [1, 0]) { const [dx, dy] = RC.pas(p, i, 2, 4, 3), a = T(i ? 6 : -6, -6), x = p.x * .6 + (i ? 7 : -6.6) + dx, y = dy, b = i ? -.12 : 0; P.begin(1).limb(a[0], a[1], 3, x, y - 2.6, 2.4).ball(x + 1.4, y - 2, 4.2, 2.2).commit('A', { bias: b }); for (const u of [1, 3.4]) tr(P, [[x + u, y - 2.4], [x + u + .4, y - .6]], 'A', .06); }
      P.use(C);
      // le corps : le flanc, puis la façade en violon
      const V = [[-8.4, -8], [-10.8, -16], [-9.4, -22], [-6.6, -26.4], [-7, -30], [7, -30], [6.6, -26.4], [9.4, -22], [10.8, -16], [8.4, -8]], bois = (x, y) => { const u = x / E * .5 + 1.4 * sin(y / E * .16); return .07 * sin(u * 4) - (abs(u % 1.7) < .16 ? .1 : 0); };
      dans(P, xf(-2.8, .4), () => lisse(P, V, 'A', { bias: -.22 }, 2.4, .2)); lisse(P, V, 'A', { shadow: [0, 1, .2], tex: bois, at: [0, 0] }, 2.6, .34);
      dans(P, xf(-2.6, .2), () => franc(P, [[-10, -4], [10, -4], [9.4, -8.6], [-9.4, -8.6]], 'A', { bias: -.24 })); franc(P, [[-10, -3.6], [10, -3.6], [10, -5.4], [9, -6.2], [8.6, -9], [-8.6, -9], [-9, -6.2], [-10, -5.4]], 'A', { shadow: [0, 1, .2], bias: .04 }, 1.6, .2); tr(P, [[-5, -6.4], [-3, -7.4], [0, -6.2], [3, -7.4], [5, -6.4]], 'gold', .7);
      // la vitre du ventre : la nuit dedans, et le cœur qui bat
      const vx = 1, vy = -17.6, gl = P.begin().ball(vx, vy, 6, 7.6).commit('dark', { bias: -.22 }); P.begin().ball(vx, vy + 1, 5, 6).commit('dark', { only: [gl], bias: -.34 });
      const an = .42 * tac * (p.dort ? .5 : 1), hx = vx - sin(an) * 11.4, hy = vy - 8.6 + cos(an) * 11.4; sur(P, [gl], () => { tr(P, [[vx, vy - 8.6], [hx, hy - 2]], 'gold', .8); const bat = abs(tac) > .8 ? 1 : 0; poser(P, COEUR, hx - 3.5, hy - 3 - bat * .5, ROUGE); tr(P, [[vx - 3.6, vy - 3.6], [vx - 1.6, vy - 6]], 'eyewhite', .5); });
      anneau(P, vx, vy, 6.4, 8, 1.05, 'gold', { shadow: [0, 1, .2] });
      for (const [x, y, m, t] of [[-7.6, -13.4, 'C', .5], [-6.8, -14.2, 'C', .8], [-7.8, -15.4, 'D', .7], [-6.6, -11.6, 'D', .6], [8.6, -13.6, 'C', .5], [8.4, -15, 'D', .7], [7.2, -11.6, 'D', .6], [-5.8, -24.8, 'D', .7], [6, -25, 'C', .55], [5, -26.2, 'D', .7]]) { pt(P, x, y, m, t); if (m === 'C') { pt(P, x - 1, y, m, t); pt(P, x, y + 1, m, t - .1); } }
      // la tête : la caisse, le fronton
      const H = mul(xf(p.tx * .5, -29 + p.ty * .4, p.tilt * .6), xf(0, 29)); P.use(mul(C, H));
      dans(P, xf(-2.6, .4), () => franc(P, [[-9.6, -29], [9, -29], [9.4, -46], [-10, -46]], 'A', { bias: -.24 })); franc(P, [[-9.4, -28.6], [9.4, -28.6], [10, -30], [10, -45.4], [-10, -45.4], [-10, -30]], 'A', { shadow: [0, 1, .24], tex: bois, at: [0, 0] }, 2, .3);
      // les cloches de minuit : la façade s'illumine
      if (p.fx > .3) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + p.ph * 2, r = 12 + 6 * p.fx + 2 * (i & 1); tr(P, [[.8 + cos(a) * 11, -37 + sin(a) * 11], [.8 + cos(a) * r, -37 + sin(a) * r]], 'G', .6 + .3 * (i & 1)); }
      // le coucou, et sa porte
      const cr = cou * (9 + .4 * sin(f * 9)); lisse(P, [[-11, -44], [-9.6, -47], [-5.6, -48], [-3.8, -51.4], [0, -53.4], [3.8, -51.4], [5.6, -48], [9.6, -47], [11, -44], [0, -43]], 'gold', { shadow: [0, 1, .24] }, 1.8, .3, 3);
      for (const s of [-1, 1]) boule(P, s * 10, -45.4, 1.8, 1.8, 'gold', {}); P.begin().poly([[-2.6, -44.4], [-2.6, -48.4], [0, -50.6], [2.6, -48.4], [2.6, -44.4]], { bevel: .6 }).commit('dark', { bias: cou > .1 ? -.36 : .1, edge: 1 });
      if (cou > .1) { const b = [cr, -47 - cr * .5 + (crie ? .8 * sin(f * 8) : .4 * sin(f * 6))]; const z = []; for (let i = 0; i <= 7; i++) z.push([b[0] * i / 7 + (i & 1 ? .8 : -.6), -47 + (b[1] + 47) * i / 7 + (i & 1 ? 1.3 : -1.3)]); tr(P, z, 'iron', .9); poser(P, COUCOU[crie || p.oeil === 'happy' ? 1 : 0], b[0] - 4, b[1] - 5, PLUMES); if (!juste && p.oeil !== 'happy' && sin(f * 3) > 0) { pt(P, b[0] - 5, b[1] - 6, 'j7', .8); pt(P, b[0] - 5, b[1] - 5, 'j7', .6); } } else tr(P, [[0, -45], [0, -49]], 'gold', .4);
      // le cadran, qui est son visage
      const ox = 1, oy = -37; P.begin().poly(ovale(ox, oy, 8.3, 8.3, 24), { bevel: 2.4, curve: .16 }).commit('eyewhite', { bias: -.04 }); anneau(P, ox, oy, 8.7, 8.5, .95, 'gold', { shadow: [0, 1, .2] });
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = 6.9, q = [ox + sin(a) * r - .5, oy - cos(a) * r - .5]; if (i % 3) pt(P, q[0], q[1], 'eyewhite', .34); else if (i !== 6) { pt(P, q[0], q[1], 'A', .2); pt(P, q[0] - sin(a), q[1] + cos(a), 'A', .2); } }
      for (const x of [-4.6, 6.2]) { pt(P, ox + x, oy + 2.4, 'C', .84); pt(P, ox + x - 1, oy + 2.4, 'C', .84); }
      const tour = p.oeil === 'happy' ? f * 2 : 0, aig = (a, l, w) => { const q = [ox + sin(a) * l, oy - 1.4 - cos(a) * l]; tr(P, [[ox, oy - 1.4], q], 'B', .1); if (w) { const m = [ox + sin(a) * l * .6, oy - 1.4 - cos(a) * l * .6]; for (const s of [-1, 1]) pt(P, m[0] + cos(a) * s * 1.1 - .5, m[1] + sin(a) * s * 1.1 - .5, 'B', .1); } }; aig(juste ? 0 : -.56 + tour, 5.8, 0); aig(juste ? 0 : -.05 + tour / 12, 4.4, 1); pt(P, ox - .5, oy - 1.9, 'gold', .8);
      RC.yeux(P, 'perle', ox - 2.4, oy + .6, p.oeil, { e: 5.6 }); RC.bouche(P, 'sourire', ox + 1, oy + 4.6, p.bouche);
      RC.coiffe(P, g, p, 1, -47, 8, 0); P.use(null);
      dans(P, xf(cq[0], cq[1], ca), () => { P.begin().ball(0, 2.6, 2.3, 3.4).commit('iron', { tex: (x, y) => ((floor(x / E) + floor(y / E)) & 1 ? .14 : -.1) }); pt(P, -.4, -1.4, 'gold', .9); });
      // le bras de l'arme
      const e = T(8.6, -26.4), h = [e[0] + 9.6 + p.hx, e[1] + 6.4 + p.hy]; p.wa = arme(P, g, h[0], h[1], p.wa, { seconde: [h2[0], h2[1], p.wb] }); membre(e, h, .04, -1); boule(P, h[0], h[1], 2.9, 2.9, 'Bm', {}); pt(P, h[0] - 1, h[1] - 1, 'Bm', .98);
      const F = mul(C, H); return { hand: h, wa: p.wa, head: ap(F, 0, -40), eye: ap(F, 1, -37), mouth: ap(F, 2, -33), chest: T(0, -18), light: p.fx > .3 ? [...ap(F, 1, -37), '#ffe07c', 26, p.fx * .7] : undefined };
    },
  });

  /* ================= 5. LA DERNIÈRE VAGUE =================
     Elle est montée un jour et n'est jamais redescendue. Dedans, un poisson, une bouteille ; dessus, un petit bateau qui trouve la mer longue.
     L'eau lui monte dans le dos sans arrêt (p.ph) et l'écume lui fait une banane. Quand elle dort, c'est la marée basse. */
  const POISSON = ['....hh...', 'o..oooo..', 'ooohhowk.', '.ooooookk', 'ooodddoo.', 'o...d....'];
  RC.espece('vague', {
    pen: [186, 144, 80, 118], allure: 'rampe', fight: { front: 17, hit: [2, 26], reach: 24, shadow: [46, 7, -2], chips: ['#e6fff0', '#3dabc0'] },
    clips: { repos: RC.boucle(36, 9, (t) => { const b = sin(t * TAU), q = sin(t * TAU - .9); return { s: 1 + .025 * b, hy: -.8 * q, h2y: -.8 * b, tilt: .03 * q, v: .1 * b, saut: t > .52 && t < .8 ? (t - .52) / .28 : 0, oeil: t > .56 && t < .7 ? 'happy' : RC.cligne(t, .3) }; }) },
    dessin(P, p, g) {
      const f = p.ph * TAU, E = P.echelle(), dort = p.dort, sy = dort ? .56 : p.s, sx = dort ? 1.2 : 1 / sqrt(p.s), C = mul(xf(p.x, dort ? 0 : p.y, p.lean * .5, sx, sy), xf(0, 0)), T = (x, y) => ap(C, x, y), k = dort ? 0 : 1, pc = (l) => l.map(([x, y]) => { const u = clamp(-y / 46, 0, 1); return [x + (p.lean * 14 + p.v * -5 + 1.1 * sin(f + u * 3)) * u * u, y]; });
      // le bras du fond
      const e2 = T(10, -17), h2 = [e2[0] + 12 + p.h2x, e2[1] - 1 + p.h2y]; P.begin(1).limb(e2[0], e2[1], 3.2, (e2[0] + h2[0]) / 2 + 1, (e2[1] + h2[1]) / 2 + 2, 2.5).limb((e2[0] + h2[0]) / 2 + 1, (e2[1] + h2[1]) / 2 + 2, 2.5, h2[0], h2[1], 2.5).commit('B', { bias: .1 }); boule(P, h2[0], h2[1], 2.8, 2.8, 'A', { bias: -.14 });
      P.use(C);
      // l'eau : le dos, la crête, et le rouleau qui revient sur le front
      const dos = pc([[-28, 0], [-22.6, -3.4], [-18.6, -10], [-16, -20], [-12.6, -31], [-6, -41], [4, -47.6], [14.4, -48.4], [22, -44], [25, -37], [23.4, -31], [19.4, -28.4]]), bord = pc([[16.4, -29.6], [16.2, -32], [19, -33], [19.8, -36.6], [16.6, -40], [11, -40.4], [8.6, -37]]), face = pc([[12.6, -29], [12.8, -19], [14, -10], [17.4, -3.4], [23, 0]]), eau = P.begin().poly(spline(dos.concat(bord, face), true, 4), { bevel: 4.4, curve: .5 }).commit('Al', { tex: (x, y) => { const u = (P.oy * E - y) / E / 46; return -.16 + .22 * u; } });
      // les filets d'eau qui montent dans le dos et passent par-dessus la tête
      const B0 = spline(dos, false, 4), F0 = spline(pc([[1, 0], [-1.6, -8], [-4.6, -18], [-4.8, -29], [1, -38.6], [9, -42], [16.6, -41.4], [21, -37.4], [20.6, -32.4], [18.6, -29]]), false, 4), sp = (l, u) => { const a = clamp(u, 0, .999) * (l.length - 1), i = floor(a), q = a - i; return [lerp(l[i][0], l[i + 1][0], q), lerp(l[i][1], l[i + 1][1], q)]; };
      sur(P, [eau], () => { for (let j = 0; j < 6; j++) { const w = (j + .5) / 5.6, L = []; for (let i = 0; i <= 34; i++) { const u = i / 34, a = sp(B0, u), b = sp(F0, u); L.push([lerp(a[0], b[0], w), lerp(a[1], b[1], w)]); } for (let i = 0; i < 34; i++) { const z = ((i / 34 * 3 - p.ph * 3 + j * .37) % 1 + 1) % 1; tr(P, [L[i], L[i + 1]], z < .44 ? 'A' : 'B', z < .44 ? .96 - z * .5 : .56); } } });
      // le creux de la vague, où elle a mis son visage
      lisse(P, pc([[3.4, -38], [9, -37.4], [13.4, -30], [13.4, -21], [12.4, -15], [8.4, -12.4], [2, -13.4], [-3, -18], [-4.4, -27], [-1.8, -34.4]]), 'B', { edge: 1, bias: .16, at: [0, 0], tex: (x, y, nx) => { const r = hypot(x / E - 5, y / E + 26); return ((r + 60 - p.ph * 4) % 4 < 1 && r > 9 ? .14 : 0) + (r < 9 ? .1 : 0); } }, 3, .4);
      // le poisson et la bouteille ; il saute, elle attend
      const ps = p.saut || 0, pa = f + 2.4, pq = ps ? [-32 + 22 * ps, -8 - 26 * sin(ps * PI)] : [-8.4 + 3.2 * cos(pa), -11 + 3.4 * sin(pa)], pg = ps ? 1 : sin(pa) < 0, poi = () => P.stamp(gros(P) ? POISSON.flatMap((l) => { const d = l.replace(/./g, '$&$&'); return [d, d]; }) : POISSON, pq[0] - 4.5, pq[1] - 2.5, { o: ['D', .56], h: ['D', .86], d: ['D', .3], w: ['eyewhite', .95], k: ['ink', .1] }, { flip: !pg });
      if (!ps) { sur(P, [eau], () => { poi(); for (let i = 0; i < 3; i++) { const u = (p.ph * 2 + i / 3) % 1; pt(P, pq[0] + (pg ? 5 : -5) + sin(u * 9), pq[1] - 2 - u * 9, 'eyewhite', .9 - .3 * u); } }); }
      dans(P, xf(-23, -4.4 + sin(f) * .6, -.62 + .1 * sin(f - 1)), () => { P.begin(.6).limb(0, 0, 2.8, 4.8, 0, 2.8).limb(6.6, 0, 1.5, 8.6, 0, 1.4).commit('hVert', { tex: (x, y, nx, ny) => (ny < -.5 && ny > -.8 ? .4 : 0) }); franc(P, [[.2, -1.2], [4.6, -1.4], [4.6, 1], [.2, 1.2]], 'shirt', { edge: 0, bias: .1 }, .4); tr(P, [[1, -.2], [3.4, -.2]], 'ink', .4); franc(P, [[8, -1.2], [10, -1], [10, 1], [8, 1.2]], 'wood', { bias: .1 }, .5); });
      // l'écume : la lèvre du rouleau, la nuque, les gouttes qui s'échappent
      const moutons = (l, b) => { P.begin(1.2); for (const [x, y, r] of l) { const [[a, c]] = pc([[x, y]]); P.ball(a + .5 * sin(f + x), c + .5 * cos(f + y), r, r * .94); } P.commit('C', { shadow: [0, 1, .3], bias: b || 0 }); };
      moutons([[-17.6, -20, 1.6], [-15, -28, 2], [-12, -35, 2.4], [-7.6, -40.6, 2.6]], -.1); moutons([[-2, -45, 2.8], [3.6, -48.4, 3.1], [9.6, -50, 3.3], [16, -49.2, 3.6], [21.6, -46, 3.6], [25.4, -40.6, 3.4], [25.8, -34.6, 3], [23, -29.8, 2.6], [19, -27.6, 2.2], [15.8, -28.6, 1.7]]);
      for (const [x, y, d] of [[29, -45, 0], [30.4, -38, 2], [26, -50.6, 4], [13, -25, 1]]) { const [[a, c]] = pc([[x + 1.2 * sin(f + d), y + 1.2 * cos(f + d)]]); poser(P, ['cw', 'cc'], a, c, { c: ['C', .7], w: ['C', .98] }); }
      moutons([[-1.6, -36.4, 2], [2.4, -38, 2.2], [6.8, -37.6, 2]], .06);
      // l'étoile de mer, en barrette
      const et = pc([[-3.6, -38]])[0]; dans(P, xf(et[0], et[1], -.2 + .06 * sin(f)), () => { const l = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - PI / 2, r = i & 1 ? 1.7 : 4.2; l.push([cos(a) * r, sin(a) * r]); } franc(P, l, 'D', { bias: .1 }, 1.4); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - PI / 2; pt(P, cos(a) * 2.2 - .5, sin(a) * 2.2 - .5, 'D', .95); } });
      // son visage
      const [vx, vy] = pc([[3 + p.tx * .6, -27 + p.ty * .5]])[0]; for (const [x, y] of [[-3.4, 4.6], [9.4, 4.4]]) { pt(P, vx + x, vy + y, 'D', .8); pt(P, vx + x + 1, vy + y, 'D', .8); pt(P, vx + x + .5, vy + y + 1, 'D', .66); }
      if (p.oeil === 'open') { poser(P, ['.www.', 'wwiik', 'wwwik', 'wwikk', '.www.'], vx - 2.5, vy - 2.5, { w: ['eyewhite', .95], i: ['B', .5], k: ['ink', .1] }); poser(P, ['.w.', 'wik', 'wwk', 'wkk', '.w.'], vx + 5, vy - 2.5, { w: ['eyewhite', .95], i: ['B', .5], k: ['ink', .1] }); tr(P, [[vx - 3.6, vy - 2.6], [vx - 2, vy - 3.6], [vx + 1.4, vy - 3.4]], 'ink', .1); tr(P, [[vx + 4.6, vy - 3.4], [vx + 7, vy - 3.4]], 'ink', .1); } else RC.yeux(P, 'rond', vx, vy, p.oeil, { e: 6.4, c: ['B', .5] });
      RC.bouche(P, 'sourire', vx + 4, vy + 6, p.bouche);
      P.use(null);
      if (ps) { const q = T(pq[0], pq[1]); P.use(C); poi(); P.use(null); for (let i = 0; i < 4; i++) pt(P, q[0] - 3 - i * 2.4 + sin(i * 9), q[1] + 4 + i * i * .8, 'C', .9); }
      // le petit bateau, qui monte la pente et la redescend
      const bu = .7 + .1 * sin(f), bq = sp(B0, dort ? .5 : bu), bn = sp(B0, (dort ? .5 : bu) + .06), ba = atan2(bn[1] - bq[1], bn[0] - bq[0]) * .5 + .14 * sin(f + 1), bt = T(bq[0] - 1.4, bq[1] - 1); dans(P, xf(bt[0], bt[1], ba), () => {
        tr(P, [[.4, -2], [.4, -13]], 'wood', .5); P.begin().poly(spline([[1.6, -12.4], [6.4 - p.v * 2, -7.4], [6, -3.4], [1.6, -3.4]], true, 2), { bevel: 1.4 }).commit('shirt', { shadow: [0, 1, .2] }); P.begin().poly([[-.8, -11], [-.8, -3.6], [-4.4, -3.8]], { bevel: 1 }).commit('shirt', { bias: -.16 }); franc(P, [[.6, -14.6], [-3.4 - p.v * 2, -14 + sin(f * 2) * .6], [.6, -12.6]], 'D', { edge: 1 }, .4);
        lisse(P, [[-6.6, -3], [7.4, -3.2], [5, 1.2], [-4, 1.4]], 'D', { shadow: [0, 1, .2], bias: -.06 }, 1.6, .2, 3); tr(P, [[-6, -2.6], [6.6, -2.8]], 'eyewhite', .9); });
      // l'écume du bas, qui lèche le sol
      const bas = (l, y, b) => { P.begin(1.6); for (const [x, r] of l) { const u = sin(f + x * .7 + p.m * TAU * p.ma); P.ball(p.x + x * sx + 1.2 * cos(f + x), y - r * .62 - .3 * u, r * 1.2, r * .8 + .4 * u); } P.commit('C', { shadow: [0, -1, .2], bias: b }); }; bas([[-29, 2.4], [-23, 3.4], [-16.6, 2.6], [-10, 3.6], [-3, 2.8], [4, 3.8], [11, 3], [17.6, 3.7], [24, 2.6]], 0, -.04);
      // le bras de l'arme
      const e = T(9, -11.4), h = [e[0] + 14 + p.hx, e[1] - 2.4 + p.hy + (dort ? 4 : 0)]; p.wa = arme(P, g, h[0], h[1], p.wa, { seconde: [h2[0], h2[1], p.wb] }); const m = [(e[0] + h[0]) / 2, (e[1] + h[1]) / 2 + 3]; P.begin(1).limb(e[0], e[1], 3.4, m[0], m[1], 2.8).limb(m[0], m[1], 2.8, h[0], h[1], 2.6).commit('Al', { shadow: [1, 1, .18] }); tr(P, [[e[0] + 1, e[1] - 1], [m[0], m[1] - 1.4], [h[0] - 3, h[1] - 1.4]], 'A', .92);
      P.begin(.8); for (let i = 0; i < 4; i++) P.ball(h[0] - 3.4 + .5 * sin(i * 2), h[1] - 2.4 + i * 1.6, 1.5); P.commit('C', {}); boule(P, h[0], h[1], 3, 3, 'Al', { bias: .06 });
      return { hand: h, wa: p.wa, head: T(6, -38), eye: T(vx, vy), mouth: T(vx + 4, vy + 6), chest: T(4, -18) };
    },
  });

  /* ================= 6. LA LUNE EN VISITE =================
     Un croissant très bien élevé, en bonnet de nuit, assis sur le petit nuage qu'il a prié de l'attendre. À la main libre, une canne : il pêche ses étoiles lui-même.
     Quand il se donne à fond (p.fx), le croissant se remplit. */
  const ASTRE = ['....y....', '....y....', '...yhy...', 'yyyhhhyyy', '.yhhhhhy.', '..yhhhy..', '..yhyhy..', '.yy...yy.', '.y.....y.'];
  RC.espece('lune-assise', {
    pen: [190, 152, 82, 124], allure: 'flotte', haut: 3, fight: { front: 13, hit: [-2, 30], reach: 26, shadow: [34, 6, 0], chips: ['#ffffff', '#c0baea'], vole: 6 },
    clips: { repos: RC.boucle(34, 9, (t) => { const b = sin(t * TAU), q = sin(t * TAU - .8); return { y: -1.6 - 1.5 * b, s: 1 + .012 * q, lean: .025 * q, hy: .8 * q, h2y: .6 * b, v: .1 * b, touche: K(t, [[.5, 0], [.56, 1, 'b'], [.62, .2], [.68, .9], [.8, 0, 'io']]), oeil: t > .56 && t < .74 ? 'wide' : RC.cligne(t, .2), bouche: t > .6 && t < .84 ? 'grin' : '' }; }) },
    dessin(P, p, g) {
      const f = p.ph * TAU, E = P.echelle(), C = corps(p, 14), T = (x, y) => ap(C, x, y), pl = clamp((p.fx - .2) / .6, 0, 1), ta = p.touche || 0, pyj = (x, y) => ((((x * .8 + y) / E) % 3.4 + 3.4) % 3.4 < 1.5 ? .3 : -.04);
      // la canne, le fil, l'étoile qui mord
      const e2 = T(-13, -28), h2 = [e2[0] - 7 + p.h2x, e2[1] + 4.6 + p.h2y], ca = -2.1 + .14 * ta + p.v * .16 + .02 * sin(f), cb = chain(h2[0] + 3.4, h2[1] + 6, ca, 34, 6, -.12 - .24 * ta - .1 * p.v, 0, 0, 1), bout = cb[cb.length - 1]; for (let i = 0; i < cb.length - 1; i++) P.begin().limb(cb[i][0], cb[i][1], 1.2 - i * .12, cb[i + 1][0], cb[i + 1][1], 1.08 - i * .12).commit('wood', { bias: .1 });
      const lg = 28 - 9 * ta, sa = .14 * sin(f - 1.2) + p.v * .5, et = [bout[0] - sin(sa) * lg - 1, bout[1] + cos(sa) * lg]; fil(P, spline([[bout[0], bout[1]], [(bout[0] + et[0]) / 2 - .6, (bout[1] + et[1]) / 2], [et[0], et[1] - 4]], false, 3), 'eyewhite', .6);
      poser(P, ASTRE, et[0] - 4.5, et[1] - 4.5, { y: ['C', .62 + .14 * sin(f * 2)], h: ['C', .96] }); pt(P, et[0] - 1.5, et[1] - .5, 'ink', .1); pt(P, et[0] + .5, et[1] - .5, 'ink', .1); for (let i = 0; i < 4; i++) { const u = (p.ph + i / 4) % 1; if (sin(u * PI) > .5) poser(P, u > .4 && u < .6 ? ['.g.', 'ghg', '.g.'] : ['g'], et[0] + 9 * cos(i * 1.7 + .6), et[1] + 8 * sin(i * 1.7 + .6)); }
      // le nuage du fond
      const N = (l, b, o) => { P.begin(1.6); for (const [x, y, r] of l) { const q = ap(xf(p.x, p.y), x, y); P.ball(q[0] + .5 * sin(f + x), q[1] + .4 * cos(f * 1 + x * .7), r * 1.12, r); } P.commit('B', Object.assign({ bias: b }, o)); }; N([[-15, -8, 4.6], [-7, -11, 6], [4, -11, 5.6], [13, -8.6, 4.4]], -.12);
      // les jambes de pyjama, croisées ; les pantoufles
      for (const i of [1, 0]) { const a = T(i ? 3 : 0, -15.4), w = .7 * sin(f + i * 2) + p.v * -2, K0 = T(i ? 15 : 12, i ? -14 : -15.6), q = [K0[0] + (i ? 4 : 2.6) + w, K0[1] + (i ? 6 : 8)]; P.begin(.8).limb(a[0], a[1], 3, K0[0], K0[1], 2.7).limb(K0[0], K0[1], 2.7, q[0], q[1], 2.4).commit('D', { bias: (i ? -.2 : -.04), shadow: [0, 1, .2], tex: pyj }); dans(P, xf(q[0], q[1], .2 + w * .1), () => { lisse(P, [[-3, -1.2], [.8, -1.8], [7, .8], [6.8, 3.8], [-2.8, 3.8]], 'C', { bias: i ? -.18 : 0 }, 1.8, .3, 3); boule(P, 4.6, -.4, 2, 1.9, 'A', { bias: i ? -.12 : .04 }); }); }
      // le bras de l'arme : il passe derrière, et sort par le creux
      const e = T(2, -26), h = [e[0] + 14 + p.hx, e[1] + 3 + p.hy]; p.wa = arme(P, g, h[0], h[1], p.wa, { seconde: null }); RC.bras(P, 'D', e, h, 2.4, { sens: 1, main: 0, bias: -.06, l: 6 }); boule(P, h[0] - 2.6, h[1] + .4, 2.2, 2.6, 'A', { edge: 1 }); boule(P, h[0], h[1], 2.8, 2.8, 'A', { bias: .06 });
      // le croissant
      P.use(C); const R = 18, cx = -3.4, cy = -32, r = 13.4, dx = 10.4, dy = -1.2, D = hypot(dx, dy), qa = Math.acos((D * D + R * R - r * r) / (2 * D * R)), a0 = atan2(dy, dx), qb = Math.acos((D * D + r * r - R * R) / (2 * D * r)), l = [];
      if (pl > 0) { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + p.ph, k = R + 3 + (3 + 3 * (i & 1)) * pl; tr(P, [[cx + cos(a) * (R + 2.4), cy + sin(a) * (R + 2.4)], [cx + cos(a) * k, cy + sin(a) * k]], 'G', .8); } P.begin().ball(cx, cy, R, R).commit('A', { bias: -.34 + .4 * pl }); for (const [x, y, q] of [[7, -43, 2.6], [10, -25, 2.2], [4, -19, 1.4], [5.6, -34, 1.6]]) boule(P, x, y, q, q, 'A', { edge: 0, bias: -.26 + .2 * pl }); }
      for (let i = 0; i <= 26; i++) { const a = a0 + qa + (TAU - 2 * qa) * i / 26; l.push([cx + cos(a) * R, cy + sin(a) * R]); } for (let i = 1; i < 18; i++) { const a = a0 + qb + (TAU - 2 * qb) * (1 - i / 18), u = i / 18, nez = max(0, 1 - abs(u - .5) / .1), lev = max(0, 1 - abs(u - .3) / .1) * 1.2 + max(0, 1 - abs(u - .7) / .16) * 1.2, k = r - 5.6 * nez - lev; l.push([cx + dx + cos(a) * k, cy + dy + sin(a) * k + nez * .8]); }
      const lu = P.begin().poly(l, { bevel: 6, curve: .4 }).commit('A', { at: [cx, cy], edge: pl > .3 ? 0 : 2, bias: .08 + .1 * pl, tex: (x, y) => { x /= E; y /= E; let t = 0; for (const [u, v, q] of [[-12, 4, 3.4], [-10, 11.4, 2], [-14.6, -3, 1.7], [-1, 15, 1.4], [5, 13.4, 1]]) { const d = hypot(x - u, y - v); if (d < q) t = d > q - 1 && x + y < u + v ? -.26 : -.14; else if (d < q + .9 && x + y > u + v) t = .12; } return t; } });
      // son visage, de profil
      const ex = -9 + p.tx * .3, ey = -35.4 + p.ty * .3; if (p.oeil === 'open' || p.oeil === 'wide') { poser(P, p.oeil === 'wide' ? ['.kk.', 'kwkk', 'kkkk', 'kkkk', '.kk.'] : ['.kk.', 'kwkk', 'kkkk', '.kd.'], ex - 2, ey - 2, { k: ['ink', .1], w: ['eyewhite', .95], d: ['D', .3] }); tr(P, [[ex - 2.6, ey - 3.6], [ex - .6, ey - 4.6], [ex + 2, ey - 4.2]], 'B', .16); } else RC.yeux(P, 'rond', ex, ey, p.oeil, { e: 0 });
      boule(P, -9.4, -29, 2.7, 2, 'hRose', { edge: 0, bias: .16, only: [lu] }); { const b = p.bouche; if (b === 'yell' || b === 'talk') { P.begin().ball(-4.6, -25, b === 'yell' ? 2.6 : 1.7, b === 'yell' ? 2.4 : 1.4).commit('maw', { edge: 0, only: [lu] }); pt(P, -4.6, -24, 'maw', .9); } else tr(P, spline(b === 'sad' ? [[-7.4, -23.6], [-5.4, -25.4], [-3, -25]] : b === 'grin' ? [[-9.4, -26.8], [-7, -23.6], [-2.8, -24]] : [[-8.4, -26], [-6.2, -24.4], [-3, -25]], false, 3), 'ink', .16); }
      // le nœud papillon : on est en visite
      dans(P, xf(...ap(xf(cx, cy, 1.02), 14.4, 0), -.5), () => { for (const s of [-1, 1]) lisse(P, [[0, 0], [s * 4.8, -2.8], [s * 5.2, 2.6]], 'C', { bias: s < 0 ? -.1 : .06 }, 1.4, .3, 3); boule(P, 0, 0, 1.5, 1.7, 'C', { bias: .14 }); });
      // le bonnet : il coiffe la nuque, la corne dépasse comme une mèche
      if (!(g.casque >= 0)) { const q = (a, k) => [cx + cos(a) * k, cy + sin(a) * k], bq = chain(...q(-2.05, R + 3), -2.5 - p.v * .1, 21, 7, -.5 - p.v * .22, .14, f, 2.4), W = [7.6, 6.6, 5.4, 4.2, 3.2, 2.3, 1.6, 1.2]; P.begin(1.4).poly(spline([q(-2.86, R - 1.6), q(-2.7, R + 4), q(-2.2, R + 7), q(-1.7, R + 5), q(-1.36, R - 1), q(-2, R - 2.4)], true, 3), { bevel: 4 }); for (let i = 0; i < bq.length - 1; i++) P.limb(bq[i][0], bq[i][1], W[i], bq[i + 1][0], bq[i + 1][1], W[i + 1]);
        const po = bq[bq.length - 1], ax = [-22, -58]; P.commit('D', { shadow: [0, 1, .2], at: [0, 0], tex: (x, y) => { const d = hypot(x / E - cx, y / E - cy); return ((d + 60) % 4.4 < 2 ? .32 : -.06); } }); boule(P, po[0], po[1] + 1.4, 3.3, 3.2, 'A', { bias: .06 }); pt(P, po[0] - 1.6, po[1] - .2, 'A', .98);
        P.begin(.8); for (let i = 0; i < 8; i++) { const c = q(-2.92 + i * .235, R - .6 + .4 * (i & 1)); P.ball(c[0], c[1], 2.1, 2.1); } P.commit('A', { shadow: [0, 1, .24], bias: .04 }); } else RC.coiffe(P, g, p, -9, -45, 8, -.42);
      P.use(null);
      N([[-20, -4.4, 4], [-13, -4.6, 5.4], [-4, -5, 5.6], [4.6, -3.6, 4], [11, -3, 2.9]], .06, { shadow: [0, -1, .16] }); for (const [x, y, w] of [[-13, -7.4, 3], [-3.4, -7.8, 3.4]]) tr(P, ovale(p.x + x, p.y + y + 2, w, w * .8, 6, PI * 1.1, PI * 1.7), 'B', .98);
      // le bras de la canne
      P.begin(.8).limb(e2[0], e2[1], 3, (e2[0] + h2[0]) / 2 - 1, (e2[1] + h2[1]) / 2 + 1.6, 2.7).limb((e2[0] + h2[0]) / 2 - 1, (e2[1] + h2[1]) / 2 + 1.6, 2.7, h2[0] + 1, h2[1], 2.4).commit('D', { shadow: [1, 1, .18], tex: pyj, bias: .02 }); boule(P, h2[0], h2[1], 2.9, 2.9, 'A', { bias: .08 });
      return { hand: h, wa: p.wa, head: T(-6, -38), eye: T(ex, ey), mouth: T(-3, -25), chest: T(-9, -26), light: [...T(-4, -31), '#f4f4ff', 20 + 24 * pl, .3 + .6 * pl] };
    },
  });
});
