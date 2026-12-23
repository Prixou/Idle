/* recrues-legendes2.js : les Légendes, seconde série. Quatorze personnages, quatorze corps : une espèce chacun, dessinée pour lui seul.
   Dans l'ordre : le Reflet, le Pixel, la Bulle, Minuit moins cinq, la Dernière Vague, la Lune en visite, le Marionnettiste sans mains,
   le Cheval de manège, la Baleine du ciel, la Chimère en désaccord, le Très Vieux Dragon, la Petite Souris des dents, le Vent, le Creux. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { RC, xf, mul, ap, ik, chain, spline, clamp, lerp, smooth, hash2, noise, ARMES, HUMAIN, DETAIL, EMIT, NOLINE } = RIG, { K } = RIG.CLIPS, { dans, poser, gros } = RC, { sin, cos, abs, PI, sqrt, max, min, floor, round, hypot, atan2, asin, sign, pow } = Math, TAU = PI * 2;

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
  /* un voile de lumière ou de fumée : la forme en cours, semée de points sans contour. d(x, y) → densité de 0 à 1, en pixels de scène ; dessus : passe aussi devant ce qui est dessiné */
  const SEMIS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function voile(P, m, ton, d, dessus) { const E = P.echelle(), w = P.w; for (let y = max(0, P.y0); y <= min(P.h - 1, P.y1); y++) for (let x = max(0, P.x0); x <= min(w - 1, P.x1); x++) { const i = y * w + x; if (!P._in(i) || (P.mat[i] && !dessus)) continue; const k = typeof d === 'function' ? d((x + .5 - P.ox) / E, (y + .5 - P.oy) / E) : d; if ((SEMIS[(y & 3) * 4 + (x & 3)] + .5) / 16 > k) continue; P._dot(x, y, m, ton); P.flag[i] |= NOLINE; } return P; }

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
      const f = p.ph * TAU, E = P.echelle(), dort = p.dort, sy = dort ? .56 : p.s * (1 + max(0, -p.y) / 46), sx = dort ? 1.2 : 1 / sqrt(p.s), C = xf(p.x, 0, p.lean * .4, sx, sy), T = (x, y) => ap(C, x, y), k = dort ? 0 : 1, pc = (l) => l.map(([x, y]) => { const u = clamp(-y / 46, 0, 1); return [x + (p.lean * 14 + p.v * -5 + 1.1 * sin(f + u * 3)) * u * u, y]; });
      // le bras du fond
      const e2 = T(10, -17), h2 = [e2[0] + 12 + p.h2x, e2[1] - 1 + p.h2y]; P.begin(1).limb(e2[0], e2[1], 3.2, (e2[0] + h2[0]) / 2 + 1, (e2[1] + h2[1]) / 2 + 2, 2.5).limb((e2[0] + h2[0]) / 2 + 1, (e2[1] + h2[1]) / 2 + 2, 2.5, h2[0], h2[1], 2.5).commit('B', { bias: .1 }); boule(P, h2[0], h2[1], 2.8, 2.8, 'A', { bias: -.14 });
      P.use(C);
      // l'eau : le dos, la crête, et le rouleau qui revient sur le front
      const dos = pc([[-28, 0], [-22.6, -3.4], [-18.6, -10], [-16, -20], [-12.6, -31], [-6, -41], [4, -47.6], [14.4, -48.4], [22, -44], [25, -37], [23.4, -31], [19.4, -28.4]]), bord = pc([[16.4, -29.6], [16.2, -32], [19, -33], [19.8, -36.6], [16.6, -40], [11, -40.4], [8.6, -37]]), face = pc([[12.6, -29], [12.8, -19], [14, -10], [17.4, -3.4], [23, 0]]), eau = P.begin().poly(spline(dos.concat(bord, face), true, 4), { bevel: 4.4, curve: .5 }).commit('Al', { tex: (x, y) => { return -.16 + .22 * (P.oy - y) / E / 46; } });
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
      { const l = []; for (let i = 0; i <= 26; i++) { const u = .38 + .6 * i / 26, q = sp(B0, u), n = sp(B0, u + .02), a = atan2(n[1] - q[1], n[0] - q[0]), r = (1.3 + 2.1 * smooth(0, .5, i / 26) - 1.2 * smooth(.8, 1, i / 26)) * (.82 + .36 * hash2(i, 7)); l.push([q[0] + sin(a) * r * .55, q[1] - cos(a) * r * .55, r]); } P.begin(1.5); for (const [x, y, r] of l) P.ball(x + .4 * sin(f + x), y + .4 * cos(f + y), r, r * .95); P.commit('C', { shadow: [0, 1, .3] }); }
      for (const [x, y, d] of [[29, -45, 0], [30.4, -38, 2], [26, -50.6, 4], [13, -25, 1]]) { const [[a, c]] = pc([[x + 1.2 * sin(f + d), y + 1.2 * cos(f + d)]]); poser(P, ['cw', 'cc'], a, c, { c: ['C', .7], w: ['C', .98] }); }
      moutons([[-1.6, -36.4, 2], [2.4, -38, 2.2], [6.8, -37.6, 2]], .06);
      // l'étoile de mer, en barrette
      const et = pc([[-3.6, -38]])[0]; dans(P, xf(et[0], et[1], -.2 + .06 * sin(f)), () => { const l = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - PI / 2, r = i & 1 ? 1.7 : 4.2; l.push([cos(a) * r, sin(a) * r]); } franc(P, l, 'D', { bias: .1 }, 1.4); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - PI / 2; pt(P, cos(a) * 2.2 - .5, sin(a) * 2.2 - .5, 'D', .95); } });
      // son visage
      const [vx, vy] = pc([[3 + p.tx * .6, -27 + p.ty * .5]])[0]; for (const [x, y] of [[-3.4, 4.6], [9.4, 4.4]]) { pt(P, vx + x, vy + y, 'D', .8); pt(P, vx + x + 1, vy + y, 'D', .8); pt(P, vx + x + .5, vy + y + 1, 'D', .66); }
      if (p.oeil === 'open') { poser(P, ['.www.', 'wwiik', 'wwwik', 'wwikk', '.www.'], vx - 2.5, vy - 2.5, { w: ['eyewhite', .95], i: ['B', .5], k: ['ink', .1] }); poser(P, ['.w.', 'wik', 'wwk', 'wkk', '.w.'], vx + 5, vy - 2.5, { w: ['eyewhite', .95], i: ['B', .5], k: ['ink', .1] }); tr(P, [[vx - 3.6, vy - 2.4], [vx - 2, vy - 3.2], [vx + 1.4, vy - 3.2]], 'ink', .1); tr(P, [[vx + 4.8, vy - 3.2], [vx + 6.6, vy - 3.2], [vx + 7.6, vy - 2.4]], 'ink', .1); tr(P, [[vx - 2, vy - 5.4], [vx + .4, vy - 6.4], [vx + 1.6, vy - 6.2]], 'B', .3); tr(P, [[vx + 5, vy - 6.4], [vx + 7, vy - 5.6]], 'B', .3); } else RC.yeux(P, 'rond', vx, vy, p.oeil, { e: 6.4, c: ['B', .5] });
      RC.bouche(P, 'sourire', vx + 4, vy + 6, p.bouche);
      P.use(null);
      if (ps) { const q = T(pq[0], pq[1]); P.use(C); poi(); P.use(null); for (let i = 0; i < 4; i++) pt(P, q[0] - 3 - i * 2.4 + sin(i * 9), q[1] + 4 + i * i * .8, 'C', .9); }
      // le petit bateau, qui monte la pente et la redescend
      const bu = (dort ? .5 : .53) + .05 * sin(f), bq = sp(B0, bu), bn = sp(B0, bu + .05), ba = atan2(bn[1] - bq[1], bn[0] - bq[0]) * .55 + .14 * sin(f + 1), bt = T(bq[0] - 1.6, bq[1] - 2.4); dans(P, xf(bt[0], bt[1], ba, .92), () => {
        tr(P, [[.4, -2], [.4, -13]], 'wood', .5); P.begin().poly(spline([[1.6, -12.4], [6.4 - p.v * 2, -7.4], [6, -3.4], [1.6, -3.4]], true, 2), { bevel: 1.4 }).commit('shirt', { shadow: [0, 1, .2] }); P.begin().poly([[-.8, -11], [-.8, -3.6], [-4.4, -3.8]], { bevel: 1 }).commit('shirt', { bias: -.16 }); franc(P, [[.6, -14.6], [-3.4 - p.v * 2, -14 + sin(f * 2) * .6], [.6, -12.6]], 'D', { edge: 1 }, .4);
        lisse(P, [[-6.6, -3], [7.4, -3.2], [5, 1.2], [-4, 1.4]], 'D', { shadow: [0, 1, .2], bias: -.06 }, 1.6, .2, 3); tr(P, [[-6, -2.6], [6.6, -2.8]], 'eyewhite', .9); });
      // l'écume du bas, qui lèche le sol
      const bas = (l, y, b) => { P.begin(1.6); for (const [x, r] of l) { const u = sin(f + x * .7 + p.m * TAU * p.ma); P.ball(p.x + x * sx + 1.2 * cos(f + x), y - r * .62 - .3 * u, r * 1.2, r * .8 + .4 * u); } P.commit('C', { shadow: [0, -1, .2], bias: b }); }; bas([[-29, 2.2], [-25, 3], [-21, 3.4], [-16.6, 2.6], [-13, 3], [-9, 3.7], [-5, 3], [-1, 2.7], [3, 3.6], [7, 3.2], [11, 2.8], [15, 3.6], [19, 3.3], [23, 2.6], [26, 1.8]], 0, -.04);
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

  /* ================= 7. LE MARIONNETTISTE SANS MAINS =================
     Une marionnette dans les habits trop grands de son montreur. Sa main libre tire ses propres fils (p.tire) : elle lève le genou, et elle en est la première surprise.
     La croix bouge toujours un peu avant elle. Endormie, plus personne ne tient rien. */
  RC.espece('marionnette', {
    pen: [190, 166, 78, 140], allure: 'pas', fight: { front: 11, hit: [1, 24], reach: 26, shadow: [26, 5, 0], chips: ['#d4b886', '#8e2240'] },
    clips: { repos: RC.boucle(34, 9, (t) => { const b = sin(t * TAU), u = K(t, [[0, .12], [.18, .12], [.3, 1, 'b'], [.48, .9], [.58, 0, 'b'], [.68, .6, 'o'], [.78, .5], [.86, 0, 'b'], [1, .12]]); return { s: 1 + .012 * b, tire: u, hy: -.6 * b, h2y: 5 * u, tilt: -.05 - .1 * u, ty: .5 * u, v: .05 * b, oeil: t > .3 && t < .48 ? 'wide' : RC.cligne(t, .9) }; }) },
    dessin(P, p, g) {
      const f = p.ph * TAU, E = P.echelle(), dort = p.dort, ti = p.tire || 0, C = dort ? xf(p.x - 6, 10.6 + p.y, .06) : corps(p, 14), T = (x, y) => ap(C, x, y), cuir = (x, y, r, b) => { boule(P, x, y, r, r, 'A', { bias: b }); pt(P, x - .5, y - .5, 'A', .14); };
      // la croix : elle décide, le reste suit
      const cx = p.x * .7 + (dort ? -9 : 1), cy = dort ? -37 : -58 + p.y * .8 - 1.2 * sin(f + .7) + (p.oeil === 'hurt' ? 3 : 0), ca = dort ? .42 : .1 * sin(f + .8) + p.tilt * .9 + p.lean * .8 - .14 * ti, X = xf(cx, cy, ca), av = [ap(X, 12, 0), ap(X, -12, 0), ap(X, 3.6, 4.6), ap(X, -3.6, -4.4), ap(X, 0, 0)];
      // les jambes, pendues à leurs fils
      const pieds = [], gen = []; for (const i of [1, 0]) { const [dx, dy] = RC.pas(p, i, 2, 6, 8), ha = T(i ? 2.6 : -2.4, -14), leve = i ? 6.4 * ti : 0, b = i ? -.18 : 0, F = dort ? [p.x + (i ? 13 : 9), -.4] : [p.x * .5 + (i ? 5.6 : -4.4) + dx + leve * .5, dy - leve + min(0, p.y * .7)], k = ik(ha[0], ha[1], F[0], F[1] - 2.6, dort ? 8.6 : 7, dort ? 8.4 : 6.8, -1); gen[i] = [k.x, k.y];
        P.begin(.8).limb(ha[0], ha[1], 3, k.x, k.y, 2.6).commit('C', { bias: b - .05 }); P.begin().limb(k.x, k.y, 1.5, k.ex, k.ey, 1.3).commit('A', { bias: b }); cuir(k.x, k.y, 1.9, b); lisse(P, [[k.ex - 2.8, k.ey - 1.4], [k.ex + .8, k.ey - 2], [k.ex + 5.4, k.ey + .8], [k.ex + 5.6, k.ey + 2.6], [k.ex - 2.8, k.ey + 2.6]], 'dark', { bias: b + .12 }, 1.6, .3, 3); pt(P, k.ex + 3.6, k.ey, 'gold', .8); }
      const S1 = (a, b, mou) => fil(P, mou ? spline([a, [lerp(a[0], b[0], .3) - mou, lerp(a[1], b[1], .3) + mou * 1.4], [lerp(a[0], b[0], .7) - mou * .6, lerp(a[1], b[1], .7) + mou], b], false, 4) : [a, b], 'shirt', .78); S1(av[2], [gen[1][0], gen[1][1] - 2], dort ? 4 : 0); // les fils : du tendu, du mou ; celui du genou passe derrière elle
      // les basques de l'habit, qui traînent
      P.use(C); const w = p.v * -5 + 1.2 * sin(f - .8); lisse(P, dort ? [[-6, -22], [2, -22], [1, -11], [-8, -10.8], [-15, -10.8], [-14, -13], [-8, -15]] : [[-6.4, -22], [2, -22], [1, -10], [-3 + w * .6, -2.6], [-8 + w, -.6], [-11.4 + w, -3], [-9.4 + w * .4, -12]], 'B', { bias: -.14 }, 3, .3); if (!dort) lisse(P, [[3, -22], [7, -20], [8.4, -10], [7.4 + w * .3, -5], [4.6 + w * .3, -6], [3.4, -13]], 'B', { bias: -.2 }, 2, .3); P.use(null);
      // la main qui tient les fils
      const e2 = T(-5.6, -25), h2 = dort ? [p.x - 18, -3] : [e2[0] - 6.4 + p.h2x * .8, e2[1] - 11 + p.h2y * .8], manche = (e, h, b, s) => { const k = ik(e[0], e[1], h[0], h[1], 7.6, 7.6, s), u = (n) => [lerp(k.x, k.ex, n), lerp(k.y, k.ey, n)]; P.begin().limb(k.x, k.y, 1.3, k.ex, k.ey, 1.3).commit('A', { bias: b }); P.begin(1).limb(e[0], e[1], 3.4, k.x, k.y, 3.1).limb(k.x, k.y, 3.1, ...u(.56), 3.9).commit('B', { bias: b, shadow: [1, 1, .2] }); P.begin().limb(...u(.4), 3.6, ...u(.62), 4).commit('B', { bias: b + .1, edge: 1 }); P.begin().limb(...u(.66), 3.7, ...u(.7), 3.8).commit('C', { bias: b, edge: 1 }); pt(P, ...u(.5), 'gold', .9); };
      // le corps : la chemise, l'habit ouvert, les boutons
      P.use(C); P.begin().poly(spline([[-5, -27], [0, -28.4], [5.6, -27], [6, -20], [5.4, -13], [0, -12], [-5.4, -13]], true, 3), { bevel: 3, curve: .5 }).commit('shirt', { bias: -.02 }); for (let i = 0; i < 3; i++) { P.begin().ball(2.6 + .4 * (i & 1), -24.6 + i * 2.8, 2.6 - i * .4, 1.8).commit('shirt', { edge: 1, bias: .1 - i * .05 }); }
      lisse(P, [[-6.6, -26.4], [-2, -28.6], [.6, -26], [0, -19], [1.4, -12.6], [-3, -11.4], [-7, -12.4], [-6.2, -20]], 'B', { shadow: [1, 0, .2] }, 3, .5); lisse(P, [[7.4, -26], [4.8, -27.6], [5, -20], [5.4, -12.8], [8, -13.4], [7.6, -20]], 'B', { bias: -.1 }, 1.8, .3); P.begin().poly([[-3.6, -28], [-.4, -27.6], [1, -21], [-2.6, -23.4]], { bevel: 1 }).commit('C', { edge: 1 }); for (const y of [-19, -15.4]) pt(P, -1.4, y, 'gold', .92);
      RC.plaque(P, g, [[-6.4, -26], [-1, -28.4], [5, -27.8], [7.6, -25.4], [7.4, -19], [4.4, -14.6], [-3.6, -14.6], [-6.6, -19]], { bv: 3.4, cv: .7, filet: [[-3, -24.6], [2, -20], [6, -24.6]] }); P.use(null);
      // la tête : bois peint, mâchoire à charnière
      const n = T(.6, -29), H = xf(n[0] + p.tx + (dort ? 1 : 0), n[1] + p.ty + (dort ? 2 : 0), p.lean * .4 + p.tilt + (dort ? .5 : 0)); P.begin().limb(n[0], n[1] + 1.6, 1.8, H[4], H[5] - 2, 1.8).commit('A', { bias: -.2 }); P.use(H); const mach = p.bouche === 'yell' ? 2.6 : p.bouche === 'talk' || p.bouche === 'grin' ? 1.4 : 0;
      for (const [x, y, a] of [[-5.6, -4, .5], [-6.4, -6, .2], [-6, -8, -.1]]) P.begin().lock(x + 1.4, y - 2, -4.4 - p.v * 2, 5 + a * 3, 2.8, 1.4).commit('C', { bias: -.12 });
      if (mach) boule(P, 2.4, -2.8, 3.6, 3, 'maw', { bias: -.3 }); P.begin(.6).ball(1, -7.6, 6.8, 6.6).commit('A', { bias: .12, shadow: [0, 1, .24], tex: (x, y) => .05 * sin(y / E * 1.7 + x / E * .4) }); P.begin().poly(spline([[-1.8, -5 + mach], [.6, -3.8 + mach], [3.6, -3.8 + mach], [6.4, -5 + mach], [5.8, -1.2 + mach], [2.4, .6 + mach], [-.8, -1 + mach]], true, 3), { bevel: 1.4, curve: .3 }).commit('A', { edge: 1, bias: .16 }); tr(P, [[-2, -5.4], [-1.6, -4.4 + mach]], 'A', .06); tr(P, [[6.6, -5.4], [6.2, -4.4 + mach]], 'A', .06); if (!mach) tr(P, p.bouche === 'sad' ? [[-1, -3.4], [2.4, -4.6], [5.6, -3.4]] : [[-1.8, -5], [.4, -3.8], [3.8, -3.8], [6.2, -5]], 'A', .04);
      boule(P, -2, -5.8, 1.8, 1.5, 'hRose', { edge: 0, bias: .02 }); boule(P, 7.4, -6.2, 1.4, 1.3, 'B', { bias: .3, edge: 1 });
      RC.yeux(P, 'rond', 1.2, -8.8, p.oeil, { e: 4.8, c: ['D', .3] }); if (p.oeil === 'open' || p.oeil === 'blink') { tr(P, [[-1, -11.8], [.8, -12.6], [2.6, -12]], 'ink', .14); tr(P, [[5, -12], [6.4, -12]], 'ink', .14); }
      // le haut-de-forme du patron, qui lui tombe sur les oreilles
      const haut = g.casque >= 0 ? -14 : -25; if (!RC.coiffe(P, g, p, .6, -9.4, 6.8, 0)) { dans(P, xf(0, -1.9), () => { P.begin().poly(spline([[-6.2, -12], [-6.8, -23], [-3, -24.4], [3.4, -24.6], [7.4, -23.2], [6.4, -12.2]], true, 2), { bevel: 2.4, curve: .5 }).commit('B', { bias: -.04 }); P.begin().poly([[-6.3, -12], [-6.6, -15.6], [6.7, -15.8], [6.5, -12.2]], { bevel: .8, curve: .4 }).commit('C', { edge: 1 }); P.begin().ball(.4, -12, 10, 2.2, .03).commit('B', { shadow: [0, 1, .3] }); boule(P, 5, -14, 1.3, 1.3, 'gold', { edge: 1 }); P.begin().lock(-4, -15, -4.6, -9 - p.v, 3.4, -2.4).commit('D', { bias: .1 }); }); }
      P.use(null);
      // le bras de l'arme
      const e = T(5.8, -24.6), h = dort ? [p.x + 9, -5] : [e[0] + 9.4 + p.hx, e[1] + 8 + p.hy]; p.wa = arme(P, g, h[0], h[1], dort ? .1 : p.wa, { seconde: null }); manche(e, h, .02, -1); cuir(h[0], h[1], 2.5, .08); manche(e2, h2, .08, dort ? 1 : -1); epaule(P, g, e2[0] + .2, e2[1] - .4, 3.8, -.6, .8);
      const tete = ap(H, .6, haut); S1(av[4], tete, dort ? 0 : 0); S1(av[0], [h[0], h[1] - 2.4], dort ? 5 : 0); if (dort) { S1(av[1], h2, 5); S1(av[3], gen[0], 4); } else { S1(av[1], h2, 0); S1(av[3], [h2[0] + 1, h2[1]], 0); S1([h2[0] + 1.4, h2[1] + 1], [gen[0][0], gen[0][1] - 2], 1.4 * (1 - ti)); }
      cuir(h2[0], h2[1], 2.7, .12);
      P.use(X); P.begin().limb(-3.6, -4.4, 1.5, 3.6, 4.6, 1.5).commit('wood', { bias: -.06 }); P.begin().limb(-13, 0, 1.6, 13, 0, 1.6).commit('wood', { bias: .1, shadow: [0, 1, .24] }); boule(P, 0, 0, 1.9, 1.9, 'gold', {}); for (const x of [-12, 12]) pt(P, x - .5, -.5, 'gold', .9); P.use(null); if (!dort) for (let i = 0; i < 5; i++) { const u = (p.ph + i * .2) % 1; pt(P, cx - 12 + i * 6 + 2 * sin(u * 7), cy + 3 - 8 * u, 'G', .95 - .5 * u); }
      return { hand: h, wa: p.wa, head: ap(H, 1, -9), eye: ap(H, 2, -8), mouth: ap(H, 4, -4), chest: T(1, -20) };
    },
  });

  /* ================= 8. LE CHEVAL DE MANÈGE =================
     Bois laqué, sabots dorés, galop pour toujours : ses jambes ne plient pas, c'est la barre qui le monte et le descend, sur un morceau de plancher à roulettes emporté dans sa fuite.
     Il court en rond (clip à part) : il y travaille. */
  RC.espece('cheval-manege', {
    pen: [196, 158, 86, 132], allure: 'flotte', haut: 1, fight: { front: 20, hit: [2, 26], reach: 26, shadow: [34, 6, 0], chips: ['#e0a22e', '#f8ecd4'] },
    clips: {
      repos: RC.boucle(28, 9, (t) => { const b = sin(t * TAU); return { monte: 3 * b, lean: -.05 * cos(t * TAU), hy: .8 * b, v: .12 * b, tilt: .04 * sin(t * TAU - .8), oeil: RC.cligne(t) }; }),
      marche: RC.boucle(22, 14, (t) => { const w = t * TAU; return { monte: 3.4 * sin(w * 2), x: 2 * cos(w), y: 0, lean: .06 * cos(w * 2), m: t, ma: .6, v: .4, hy: sin(w * 2 - 1) }; }, { vitesse: 24 }),
      course: RC.boucle(20, 20, (t) => { const w = t * TAU; return { monte: 5 * sin(w * 2), x: 6 * cos(w), rond: sin(w), lean: .1 + .1 * cos(w * 2), m: t, ma: 1, v: .9, hy: 1.4 * sin(w * 2 - 1), oeil: 'angry' }; }, { vitesse: 105 }),
    },
    dessin(P, p, g) {
      const f = p.ph * TAU, E = P.echelle(), bx = p.x * .6, mo = (p.monte || 0) + p.y + (p.dort ? 4 : 0), by = (p.rond || 0) * 1.6, L = -.1 * (p.rond || 0) - p.v * .05, S = xf(bx, by, L), C = mul(S, mul(xf(p.x * .4, -22 + mo, p.lean, 1 / sqrt(p.s), p.s), xf(0, 0))), T = (x, y) => ap(C, x, y), tour = p.ph * 8 + (p.monte || 0) * .7;
      // le plancher à roulettes, la barre, le chapiteau
      P.use(S); for (const x of [-7, 7]) { boule(P, x, -1.6, 1.9, 1.9, 'iron', {}); pt(P, x - .5 + cos(p.m * TAU * 2), -2 + sin(p.m * TAU * 2), 'iron', .98); } P.begin().poly(spline([[-11, -4.6], [0, -6.4], [11, -4.6], [10.6, -2.6], [0, -1.8], [-10.6, -2.6]], true, 3), { bevel: 1.4 }).commit('D', { shadow: [0, 1, .2] }); tr(P, [[-10, -3.2], [0, -2.2], [10, -3.2]], 'gold', .85); P.begin().ball(0, -5.4, 4, 1.4).commit('gold', { edge: 1 });
      P.begin().limb(0, -5, 1.7, 0, -58, 1.7, .9).commit('gold', { tex: (x, y) => ((((y / E * .9 + x / E * 1.3 + tour) % 4.4) + 4.4) % 4.4 < 1.7 ? .26 : -.16) });
      const top = (y) => [[-15, y], [-13, y - 3.6], [-6, y - 8.4], [0, y - 13], [6, y - 8.4], [13, y - 3.6], [15, y]], ty = -50; P.begin().poly(spline(top(ty), false, 4), { bevel: 2.4, curve: .5 }).commit('shirt', { bias: .04, shadow: [0, 1, .2], tex: (x, y) => { const q = [(x - P.ox) / E - bx, (y - P.oy) / E], u = (q[0] - L * -50) / max(1.4, (q[1] - ty + 14) * 1.12); return 0; } });
      const bande = P.order; for (const [a, b] of [[-15, -9.4], [-3.4, 3.4], [9.4, 15]]) P.begin().poly([[a, ty + 1], [b, ty + 1], [b * .4, ty - 8.4], [0, ty - 13.4], [a * .4, ty - 8.4]], { bevel: 0 }).commit('D', { only: [bande], bias: .02, relief: 0 });
      for (let i = 0; i < 6; i++) P.begin().ball(-12.4 + i * 5, ty + .4, 2.8, 2.6).commit(i & 1 ? 'shirt' : 'D', { edge: 1, bias: .04 }); P.begin().limb(-14.6, ty - .8, 1.2, 14.8, ty - .8, 1.2).commit('gold', { edge: 1 }); for (let i = 0; i < 7; i++) { const q = p.dort ? 0 : (i + floor(p.ph * 6)) % 3 ? .4 : 1; pt(P, -14.6 + i * 4.8, ty - 1.4, 'G', .3 + .68 * q); } boule(P, 0, ty - 13.6, 1.9, 1.9, 'gold', {}); franc(P, [[.6, ty - 21], [7 - p.v * 13, ty - 19.4 + sin(f * 2)], [.6, ty - 16.8]], 'C', { edge: 1 }, .4); tr(P, [[0, ty - 15], [0, ty - 21]], 'gold', .8); P.use(null);
      // les jambes du fond
      const patte = (l, b) => { P.begin(.7); for (let i = 0; i < l.length - 1; i++) P.limb(l[i][0], l[i][1], l[i][2], l[i + 1][0], l[i + 1][1], l[i + 1][2]); P.commit('Al', { bias: b }); const [a, c] = [l[l.length - 2], l[l.length - 1]], r = atan2(c[1] - a[1], c[0] - a[0]); dans(P, xf(c[0], c[1], r), () => { franc(P, [[-1, -2.1], [3.2, -2.7], [3.2, 2.7], [-1, 2.1]], 'gold', { bias: b }, 1); }); };
      P.use(C); patte([[-9, 2, 4.4], [-17, 5, 2.8], [-23, 10.4, 1.9]], -.2); patte([[9, 3, 3.8], [13.6, 9.4, 2.4], [9, 13.6, 1.8]], -.2);
      // la queue
      for (const [x, y, a, b, w, c] of [[-13, -4, -11, 4, 5, -6], [-13.6, -3, -13, 11, 6, -7], [-13, -1.6, -8, 14, 5, -5]]) P.begin().lock(x, y, a - p.v * 3 + sin(f + b) * .8, b + cos(f) * .8, w, c).commit('Cl', { bias: b > 10 ? 0 : -.12 });
      // le corps, l'encolure
      const cou = [[2, -7], [6.4, -12], [9, -18.4], [11.6, -21.6], [16, -20], [17, -14], [15.6, -5], [14, 3], [8, 7.4], [0, 7], [-6, 6.6], [-12.6, 6.4], [-16, 1], [-14.4, -5], [-8, -7]], co = lisse(P, cou, 'Al', { shadow: [0, 1, .2] }, 5, .5, 4); patte([[-9.6, 2.4, 5.2], [-13.4, 9.4, 3], [-9.6, 14.4, 2]], .02);
      // la selle : le tapis à festons, le siège, les pompons
      const fes = []; for (let i = 0; i <= 6; i++) { fes.push([-8.6 + i * 2.6, 3.2 + (i & 1 ? 0 : 1.8) - abs(i - 3) * .5]); } P.begin().poly([[-7.4, -7.8], [5.4, -8], ...fes.reverse()], { bevel: 1.6, curve: .4 }).commit('D', { shadow: [0, 1, .24] }); tr(P, fes.map(([x, y]) => [x, y - 1.4]), 'gold', .85); poser(P, ['..o..', '.oho.', 'ohhho', '.oho.', '..o..'], -3.2, -5, { o: ['gold', .6], h: ['C', .7] });
      lisse(P, [[-9.6, -10.4], [-7.4, -8.6], [0, -7.6], [5, -9.4], [7.4, -10.8], [6, -6.4], [0, -5], [-7.6, -6]], 'B', { shadow: [0, 1, .2] }, 1.6, .3, 3); tr(P, [[-8.6, -9], [-2, -6.8], [6, -9.2]], 'gold', .8);
      for (const [x, y] of [[-8.4, 5], [6.6, 5]]) { P.begin().lock(x, y - 1, sin(f - 1) - p.v * 2, 4.6, 2.4, 0).commit('gold', {}); }
      // le poitrail : grelots, ou la plaque
      const li = spline([[6.6, -4], [11, .6], [15.4, -1.6]], false, 4); tr(P, li, 'B', .5); tr(P, li.map(([x, y]) => [x, y + 1]), 'B', .3); for (const i of [2, 5, 8]) if (li[i]) boule(P, li[i][0], li[i][1] + 1.6, 1.5, 1.5, 'gold', { edge: 1 });
      RC.plaque(P, g, [[7, -8], [13, -11.4], [17, -9], [16.4, -2], [13.6, 5], [8.4, 5.6], [6, 0]], { bv: 3, cv: .7, filet: [[8.6, -5], [12, .6], [15.4, -6]] }); if (g.armure >= 0) RC.ornement(P, g, 12, -9, .4, .7);
      // la tête
      const H = mul(xf(13 + p.tx, -19 + p.ty, p.tilt), xf(0, 0)); P.use(mul(C, H)); P.begin().poly([[-2, -5], [-1, -10.4], [1.6, -5.4]], { bevel: 1 }).commit('Al', { bias: -.16 }); P.begin(2).ball(0, 0, 5.6, 5.2).limb(2, .6, 4.6, 9.6, 5.4, 3.2).commit('Al', { shadow: [0, 1, .24] }); P.begin().poly([[-4, -4], [-3.6, -10.6], [0, -5]], { bevel: 1.2 }).commit('Al', {}); pt(P, -2.6, -6.6, 'hRose', .7); pt(P, -2.6, -7.6, 'hRose', .7);
      boule(P, 1.6, 2.8, 1.7, 1.3, 'hRose', { edge: 0, bias: .1 }); pt(P, 10.6, 3.4, 'ink', .2); { const b = p.bouche; if (b === 'yell' || b === 'grin' || b === 'talk') { tr(P, [[5.4, 6.6], [10, 8]], 'ink', .1); P.begin().poly([[5.6, 7], [11.4, 7.6], [10, 9.6 + (b === 'yell' ? 1.6 : 0)], [6.4, 9 + (b === 'yell' ? 1 : 0)]], { bevel: .4 }).commit('fang', { edge: 1 }); } else tr(P, p.oeil === 'sad' ? [[5, 7], [7, 5.8], [10, 6]] : [[4.6, 4.4], [6, 6], [8.4, 6.6], [10.6, 5.8]], 'ink', .14); }
      if (p.oeil === 'open' || p.oeil === 'wide') { poser(P, ['.kkk', 'kwwk', 'kwdk', 'kkkk', '.kk.'], .8, -3, { k: ['ink', .1], w: ['eyewhite', .95], d: ['D', .6] }); pt(P, 5, -3.6, 'ink', .1); pt(P, -.2, -3.4, 'ink', .1); tr(P, [[1, -5.2], [3, -5.8]], 'C', .3); } else RC.yeux(P, 'grand', 2.8, -.8, p.oeil, { e: 0 });
      tr(P, [[6.4, .2], [7, 3], [6, 6.6]], 'B', .5); tr(P, [[6, 3], [1, 4.4], [-2.6, 1], [-2.4, -4]], 'B', .5); boule(P, 6.6, 3, 1.1, 1.1, 'gold', { edge: 1 });
      // la crinière sculptée, vague après vague, puis le plumet
      P.use(C); for (const [x, y, a, b, w, c] of [[4, -7.4, -9, 3, 5, -3], [5.4, -11, -10, 1.6, 5.4, -3.4], [7.6, -15, -10, -.4, 5.4, -3.4], [9.6, -19, -9.6, -2.4, 5.4, -3.4], [11.6, -22.4, -8, -5, 4.8, -3]]) { P.begin().lock(x + 1, y, a - p.v * 2.4 + .6 * sin(f + y), b + .6 * cos(f + y), w, c).commit('Cl', { shadow: [0, 1, .18] }); }
      P.use(mul(C, H)); if (!RC.coiffe(P, g, p, -.4, -1.6, 5.8, .1)) { for (const [a, b, c] of [[-6, -4.6, -2], [-4.4, -8, -2.4], [-.6, -8.4, 1.8]]) P.begin().lock(-1.6, -5, a - p.v * 3, b, 3.4, c).commit('B', { bias: a === -4.4 ? .12 : -.04 }); boule(P, -1.6, -5, 1.6, 1.5, 'gold', { edge: 1 }); }
      P.use(null);
      // le sabot levé, qui tient l'arme
      const e = T(10.6, 2.6), h = [e[0] + 11 + p.hx, e[1] + 1.4 + p.hy]; p.wa = arme(P, g, h[0], h[1], p.wa, { seconde: null }); const k = ik(e[0], e[1], h[0], h[1], 8.6, 8.2, 1); P.begin(.7).limb(e[0], e[1], 4.2, k.x, k.y, 2.6).limb(k.x, k.y, 2.6, k.ex, k.ey, 2).commit('Al', { shadow: [1, 1, .2], bias: .04 }); { const r = atan2(k.ey - k.y, k.ex - k.x); dans(P, xf(k.ex, k.ey, r), () => franc(P, [[-2.6, -2.4], [2.6, -3.1], [2.6, 3.1], [-2.6, 2.4]], 'gold', { bias: .06 }, 1.2)); }
      const F = mul(C, H); return { hand: h, wa: p.wa, head: ap(F, 0, -2), eye: ap(F, 3, -1), mouth: ap(F, 9, 7), chest: T(6, 0) };
    },
  });

  /* ================= 9. LA BALEINE DU CIEL =================
     De la taille d'une barque. Sur son dos, un îlot : une maisonnette dont la cheminée fume, un phare qui tourne (p.ph). Quelqu'un habite là ; elle n'ose pas demander qui.
     Elle se croit petite et rentre le ventre quand on passe. Quand elle dort, la maison éteint. */
  RC.espece('baleine', {
    pen: [212, 156, 98, 130], allure: 'vole', haut: 3, fight: { front: 24, hit: [4, 24], reach: 22, shadow: [48, 7, -4], chips: ['#8ac6ee', '#fff8da'], vole: 12 },
    clips: { repos: RC.boucle(36, 9, (t) => { const b = sin(t * TAU), q = sin(t * TAU - .9); return { y: -2 - 1.6 * b, s: 1 + .02 * q, lean: -.03 * q, hy: 1.2 * q, h2y: 1.4 * b, v: .1 * b, tilt: .02 * b, oeil: t > .5 && t < .72 ? 'sad' : RC.cligne(t, .2) }; }) },
    dessin(P, p, g) {
      const f = p.ph * TAU, E = P.echelle(), dort = p.dort, bat = sin(p.ma ? p.m * TAU : f), C = mul(xf(p.x - 2, -24 + p.y, p.lean, 1 / sqrt(p.s), p.s), xf(0, 0)), T = (x, y) => ap(C, x, y);
      // le phare : son faisceau passe derrière elle, puis devant
      const F0 = T(1, -31.6), fa = f + .5, fc = cos(fa), rayon = (dev) => { if (dort || (fc > 0) !== dev) return; const lg = 36 * fc, s = sign(fc), u = (x) => (x - F0[0]) * s / 36; P.begin().poly([[F0[0] + s * 2, F0[1] - 1], [F0[0] + lg, F0[1] - 6 * abs(fc)], [F0[0] + lg, F0[1] + 9 * abs(fc)], [F0[0] + s * 2, F0[1] + 1]], { bevel: 0 }); voile(P, 'G', .72, (x) => .62 - .56 * u(x)); };
      // la nageoire du fond, la queue
      const e2 = T(8, 5), h2 = [e2[0] + 9 + p.h2x, e2[1] + 6 + p.h2y - 1.4 * bat]; P.begin().poly(spline([[e2[0] - 3, e2[1] - 2], [e2[0] + 4, e2[1] - 1], [h2[0] + 1, h2[1] - 1], [h2[0], h2[1] + 2], [e2[0], e2[1] + 5]], true, 3), { bevel: 2 }).commit('A', { bias: -.22 });
      const qu = chain(...T(-18, 0), PI * 1.06 + p.lean, 20, 5, .34 + .2 * bat + p.v * .1, .1, f, 1.6), W = [7.6, 5.6, 4, 2.9, 2.2, 2]; P.use(null); P.begin(1); for (let i = 0; i < 5; i++) P.limb(qu[i][0], qu[i][1], W[i], qu[i + 1][0], qu[i + 1][1], W[i + 1]); P.commit('A', { bias: -.04 }); const qe = qu[5]; dans(P, xf(qe[0], qe[1], qe[2] + .2 * bat), () => { for (const s of [1, -1]) P.begin().poly(spline([[-2, 0], [3, s * -5], [7, s * -11.4], [9.4, s * -11], [8.4, s * -5], [6, 0]], true, 3), { bevel: 2 }).commit('A', { bias: s > 0 ? -.12 : .06 }); });
      // le corps, le ventre plissé
      P.use(C); const co = lisse(P, [[-24, -2], [-19, -8.4], [-8, -12.4], [6, -12.6], [17, -10], [24.4, -4], [25.6, 2.4], [21, 8.6], [9, 12.4], [-5, 11.6], [-16, 7.4], [-23, 3]], 'A', { shadow: [0, 1, .2], at: [0, 0], tex: (x, y, nx, ny) => { const u = floor(x / E / 3), v = floor(y / E / 3); return ny < -.2 && hash2(u + 40, v + 40) > .86 ? .14 : 0; } }, 8, .5, 4);
      const ven = P.begin().poly(spline([[25.4, 2.6], [15, 5.6], [4, 5.2], [-8, 6], [-19, 5.4], [-10, 10.4], [4, 13], [16, 11.6], [23, 8]], true, 4), { bevel: 3, curve: .4 }).commit('B', { only: [co], relief: 1, bias: .3 }); for (let i = 0; i < 5; i++) sur(P, [co], () => tr(P, spline([[22 - i * 1.4, 6 + i * 1.5], [8 - i, 6.8 + i * 1.5], [-12 + i * 2.6, 6.8 + i * 1.1]], false, 4), 'B', .46));
      // sa tête : la bouche immense qui voudrait être discrète, l'œil, la joue
      const b = p.bouche, ex = 13.4 + p.tx * .4, ey = -1.4 + p.ty * .4; tr(P, spline(b === 'sad' || p.oeil === 'sad' ? [[25.6, 3.4], [19, 2.6], [13, 4.2], [8, 6.2]] : [[25.8, 2.4], [19, 5], [11.6, 5], [6.6, 2]], false, 4), 'ink', .16); if (b === 'yell' || b === 'talk' || b === 'grin') lisse(P, [[24.6, 2.8], [18, 5], [12.6, 5.4], [15, 7.4 + (b === 'yell' ? 1.6 : 0)], [21.6, 6.6 + (b === 'yell' ? 1.8 : 0)]], 'maw', { edge: 1 }, 1, 0, 3);
      if (p.oeil === 'open' || p.oeil === 'sad' || p.oeil === 'wide') { poser(P, ['.kkk.', 'kwwkk', 'kwkkk', 'kkkkk', '.kbk.'], ex - 2.5, ey - 2.5, { k: ['ink', .1], w: ['eyewhite', .95], b: ['A', .5] }); tr(P, p.oeil === 'sad' ? [[ex - 3, ey - 3.6], [ex, ey - 5.4], [ex + 2, ey - 6]] : [[ex - 2.4, ey - 5], [ex + .4, ey - 5.8], [ex + 2.6, ey - 5]], 'A', .06); } else RC.yeux(P, 'rond', ex, ey, p.oeil, { e: 0 });
      boule(P, ex - 4, ey + 4.2, 2.4, 1.6, 'hRose', { edge: 0, bias: .06 }); for (const [x, y] of [[19, -5], [21, -3.4], [17, -7]]) pt(P, x, y, 'A', .86);
      if (g.armure >= 0) { RC.plaque(P, g, [[17, -10.6], [22.4, -7.4], [25.6, -1.6], [21, -1.4], [17, -4], [14.4, -9]], { bv: 2.2, cv: .5, filet: [[17, -8], [22, -4]] }); RC.ornement(P, g, 19, -9, .7, .7); }
      // l'îlot, le phare, la maisonnette
      P.begin(2.4); for (const [x, y, r] of [[-15, -10.4, 3.4], [-10, -12.6, 4.2], [-3, -13.6, 4.4], [4, -13, 3.8], [8.6, -11, 2.6]]) P.ball(x, y, r * 1.2, r * .8); P.commit('hMousse', { shadow: [0, 2, .24] }); for (const [x, y] of [[-17, -12.4], [-1, -17], [6, -15], [9, -13], [-13, -15.4]]) tr(P, [[x, y + 1.4], [x + .8 * sin(f + x), y - 1]], 'hMousse', .8); for (const [x, y] of [[7.4, -13.4], [-16, -11.4]]) { pt(P, x, y, 'C', .8); pt(P, x + 1, y, 'eyewhite', .9); } P.use(null); rayon(false); P.use(C);
      P.begin().poly([[-2.6, -15], [-1.4, -29.4], [3.4, -29.4], [4.8, -15]], { bevel: 2, curve: .6 }).commit('eyewhite', { bias: -.12, at: [0, 0], tex: (x, y) => 0 }); const ph = P.order; for (const y of [-16, -22, -28]) P.begin().poly([[-6, y - .4], [8, y - .4], [8, y - 3.4], [-6, y - 3.4]], { bevel: 0 }).commit('C', { only: [ph] }); pt(P, .6, -19, 'ink', .3); pt(P, .6, -20, 'ink', .3);
      franc(P, [[-2.6, -29], [4.6, -29], [4, -30.6], [-2, -30.6]], 'iron', {}, .8); P.begin().poly([[-1.2, -30.6], [3.2, -30.6], [3.2, -33.4], [-1.2, -33.4]], { bevel: 0 }).commit('G', { glow: dort ? .12 : .7 + .28 * abs(fc), edge: 1 }); lisse(P, [[-2.4, -33], [1, -37], [4.4, -33]], 'C', {}, 1.2, .3, 3); pt(P, .6, -38, 'gold', .9);
      dans(P, xf(-10.4, -15.4, -.06), () => { franc(P, [[-4.6, 1], [-4.6, -5.4], [4, -5.4], [4, 1]], 'shirt', { shadow: [1, 0, .2] }, 1); franc(P, [[2, -7], [2, -11], [4, -11], [4, -7]], 'brick', {}, .6); franc(P, [[-6.4, -4.8], [-3.6, -9.6], [3, -9.6], [6, -4.8]], 'C', { shadow: [0, 1, .24], bias: -.04, tex: (x, y) => ((floor(y / E) & 1) && (floor(x / E) + floor(y / E / 2) * 2) % 4 === 0 ? -.16 : 0) }, 1); P.begin().poly([[-3.4, -3.6], [-1, -3.6], [-1, -1], [-3.4, -1]], { bevel: 0 }).commit(dort ? 'dark' : 'G', { glow: .56, edge: 1 }); franc(P, [[.8, -3.4], [3, -3.4], [3, 1], [.8, 1]], 'wood', { edge: 1 }, .4); });
      const ch = T(-7.6, -27); P.use(null); if (!dort) fumee(P, p, ch[0], ch[1], 3, 12, 2, 'ashlight', .1); rayon(true);
      if (p.oeil === 'happy' || p.fx > .4) { const j = T(9, -13); for (let i = 0; i < 14; i++) { const u = (p.ph * 2 + i / 14) % 1, s = i & 1 ? 1 : -1; pt(P, j[0] + s * u * (4 + (i % 4) * 1.6), j[1] - 15 * sin(u * PI) * (.7 + .1 * (i % 4)), 'eyewhite', .95 - .4 * u); } }
      // de petits nuages sous le ventre
      for (const [x, y, r, d] of [[-17, 15.4, 2.6, 0], [3, 17.4, 3, 2], [19, 14.8, 2.2, 4]]) { const q = [p.x + x - 3 * sin(f + d) - p.v * 4, -24 + y + p.y * .3]; P.begin(1.4).ball(q[0], q[1], r * 1.3, r * .8).ball(q[0] + r * 1.4, q[1] + .4, r * .9, r * .6).ball(q[0] - r * 1.3, q[1] + .6, r * .8, r * .5).commit('hBlanc', { bias: .02 }); }
      // la nageoire de l'arme
      const e = T(-3, 7.6), h = [e[0] + 21 + p.hx, e[1] + 4.4 + p.hy]; p.wa = arme(P, g, h[0], h[1], p.wa, { seconde: [h2[0], h2[1], p.wb] }); const a = atan2(h[1] - e[1], h[0] - e[0]), l = hypot(h[0] - e[0], h[1] - e[1]); dans(P, xf(e[0], e[1], a), () => { P.begin().poly(spline([[-3.4, -3.6], [4, -4.6], [l * .6, -3.4], [l + 2.4, -2.2], [l + 2.6, 1.8], [l * .7, 3.2], [3, 3.8], [-3, 3]], true, 3), { bevel: 3, curve: .4 }).commit('A', { shadow: [1, 1, .22], bias: .04 }); tr(P, [[4, 2.4], [l * .6, 2], [l, .8]], 'B', .6); });
      return { hand: h, wa: p.wa, head: T(12, -6), eye: T(ex, ey), mouth: T(20, 5), chest: T(4, 2), light: dort ? undefined : [F0[0], F0[1], '#ffe07c', 16, .5] };
    },
  });

  /* ================= 10. LA CHIMÈRE EN DÉSACCORD =================
     Un corps, trois têtes, jamais d'accord : le lion ne voit rien et approuve, la chèvre plaide contre, le canard est juste venu voir. C'est lui qui tient l'arme.
     Une même humeur (p.oeil) donne trois visages différents ; quand tout le monde dort, le canard veille. */
  const AVIS = { open: ['point', 'open', 'open'], blink: ['blink', 'open', 'open'], angry: ['angry', 'angry', 'open'], happy: ['happy', 'sad', 'happy'], hurt: ['hurt', 'wide', 'blink'], wide: ['wide', 'angry', 'open'], sad: ['sad', 'open', 'happy'], closed: ['closed', 'closed', 'open'] };
  RC.espece('chimere', {
    pen: [220, 184, 94, 156], allure: 'pas', fight: { front: 22, hit: [2, 26], reach: 28, shadow: [44, 7, 0], chips: ['#ecb63c', '#ffffff'] },
    clips: { repos: RC.boucle(40, 9, (t) => { const b = sin(t * TAU), q = sin(t * TAU - .8), oui = t > .08 && t < .4 ? sin((t - .08) / .32 * TAU * 2) : 0, non = t > .44 && t < .76 ? sin((t - .44) / .32 * TAU * 2.5) : 0; return { s: 1 + .02 * b, ty: 1.3 * max(0, oui) - .3 * q, non, regarde: K(t, [[0, 0], [.4, 0], [.5, 1, 'io'], [.7, 1], [.8, 0, 'io']]), hy: -.8 * q, v: .06 * b, oeil: RC.cligne(t, .9) }; }) },
    dessin(P, p, g) {
      const f = p.ph * TAU, E = P.echelle(), C = corps(p, 16), T = (x, y) => ap(C, x, y), av = AVIS[p.oeil] || AVIS.open, tour = p.bouche === 'talk' ? floor(p.ph * 6) % 3 : -1, dit = (i) => (p.bouche === 'talk' ? (tour === i ? 'talk' : '') : p.bouche), dort = p.dort;
      // le canard, au bout de la queue : la tête d'abord, le cou suit
      const h = [p.x - 13 + p.hx * 2.7, -52 + p.y + p.hy * .8 + (dort ? 4 : 0)], wa = p.wa < 0 ? p.wa + .5 * min(1, -p.wa) : p.wa, rg = p.regarde || 0, qd = clamp(p.lean * .8 + p.tilt + .06 * sin(f + 1), -.5, .5) - .16 * rg, D = xf(h[0], h[1], qd), co = ap(D, -9.4, 2.4), R0 = T(-13, -19), N = spline([R0, [R0[0] - 8.4 - p.v * 2, R0[1] - 6], [lerp(R0[0], co[0], .5) - 8 + 1.4 * sin(f), lerp(R0[1], co[1], .56)], [co[0] - 4.6, co[1] + 7], co], false, 5), nn = N.length - 1;
      P.begin(.8); for (let i = 0; i < nn; i++) P.limb(N[i][0], N[i][1], lerp(5, 2.7, i / nn), N[i + 1][0], N[i + 1][1], lerp(5, 2.7, (i + 1) / nn)); P.commit('C', { bias: .02, tex: (x, y) => ((floor(x / E) + floor(y / E) * 2) % 5 === 0 ? -.12 : 0) }); { const q = floor(nn * .74); P.begin(.6); for (let i = q; i < nn; i++) P.limb(N[i][0], N[i][1], lerp(5, 2.7, i / nn), N[i + 1][0], N[i + 1][1], lerp(5, 2.7, (i + 1) / nn)); P.commit('D', { edge: 0 }); P.begin().limb(N[q][0], N[q][1], lerp(5, 2.7, q / nn) + .5, N[q + 1][0], N[q + 1][1], lerp(5, 2.7, (q + 1) / nn) + .5).commit('eyewhite', { edge: 1, bias: -.1 }); }
      P.use(D); const bec = dit(2) === 'talk' || (p.bouche === 'yell' && !(g.arme >= 0)) ? 1.6 : 0; P.begin().poly(spline([[-5, .4], [-.6, .6 + bec * .6], [1.6, 1 + bec], [-.6, 2.4 + bec], [-5, 2.2 + bec * .4]], true, 3), { bevel: 1 }).commit('hRoux', { bias: .04 }); P.use(null);
      arme(P, g, h[0], h[1], wa, { seconde: [h[0] - 2, h[1] + 2, p.wb] }); p.wa = wa;
      P.use(D); P.begin(1).ball(-8.6, -2, 4.8, 4.4).commit('Dl', { shadow: [0, 1, .24] }); P.begin().lock(-10.6, -5.6, -4 - p.v * 2, -3.2, 2.6, -1).commit('D', { bias: .1 }); P.begin().poly(spline([[-5.6, -3], [-2, -1.6], [2.6, -1.4], [3, .4], [-1, 1], [-5.4, .8]], true, 3), { bevel: 1.2, curve: .3 }).commit('hRoux', { bias: .2, shadow: [0, 1, .2] }); pt(P, -2.4, -1.4, 'ink', .3);
      if (av[2] === 'open') poser(P, rg > .5 ? ['.ww.', 'wwww', 'wkkw', '.kk.'] : ['.ww.', 'wwkk', 'wwkk', '.ww.'], -9.6, -5.4, { w: ['eyewhite', .95], k: ['ink', .1] }); else RC.yeux(P, 'rond', -7.8, -3.4, av[2], { e: 0 }); P.use(null);
      // les pattes du fond
      const saut = min(0, p.y * .75), patte = (i, x, b) => { const [dx, dy] = RC.pas(p, i, 4, 6, 4), k = RC.jambe(P, 'A', T(x, -13), [p.x * .5 + x + dx + (x < 0 ? -1 : 1), dy + saut], 7, 7, 3, { sens: x < 0 ? 1 : -1, pied: [7, 3.4], bias: b }); for (const u of [1.6, 3.4]) pt(P, k.ex + u, k.ey + 2.2, 'A', .08); }; patte(1, -8, -.2); patte(3, 11, -.2);
      // la chèvre, au milieu du dos : la défense
      const G0 = T(-2, -22), nw = p.non || 0, G1 = [G0[0] + 3 + p.tx * .3 + nw, G0[1] - 20 - p.ty * .7], gy = av[1]; P.begin(1).limb(G0[0], G0[1], 5.6, G1[0] - 1.4, G1[1] + 3, 3.9).commit('hBlanc', { bias: -.04 }); { const q = [lerp(G0[0], G1[0], .36), lerp(G0[1], G1[1], .36)]; dans(P, xf(q[0], q[1], .06), () => { lisse(P, [[-6.4, 4.6], [-5.4, -1.8], [0, -3.4], [5, -1.8], [6.6, 4.6], [0, 7]], 'dark', { shadow: [0, 1, .2], bias: .06 }, 1.8, .3, 3); for (const x of [1, 3.8]) franc(P, [[x - 1, -2.2], [x + 1.4, -2.2], [x + 1.8, 5], [x - 1.2, 5]], 'shirt', { edge: 1, bias: .14 }, .5); }); }
      P.use(xf(G1[0], G1[1], p.tilt * -.8 + nw * .18 - (gy === 'angry' ? .18 : 0))); for (const [x, b, c] of [[1, -.2, -3], [-1.6, 0, -3.4]]) { P.begin().lock(x, -3.6, -3.4, -8.6, 3.8, c).commit('fang', { bias: b - .1, tex: (a, d) => ((floor(d / E / 1.5) + 90) & 1 ? -.16 : 0) }); } P.begin().lock(-3, -1.4, -7.4, 2.4 + nw * 1.4, 3.8, 1).commit('hBlanc', { bias: -.1 }); pt(P, -6, -.4, 'hRose', .7); pt(P, -7, 0, 'hRose', .7); P.begin(1.8).ball(0, -1, 5.2, 4.9).limb(2, .2, 4, 8, 3, 2.8).commit('hBlanc', { shadow: [0, 1, .24], bias: .06 }); P.begin().lock(5.4, 5, -1.8 - p.v * 2, 7, 3.6, 1).commit('hBlanc', { bias: -.06 }); poser(P, ['nn', 'n.'], 9, 1.4, { n: ['nose', .3] });
      { const b = dit(1) || (gy === 'angry' ? 'yell' : ''); if (b === 'yell' || b === 'talk') P.begin().ball(7, 5.2, 2.3, b === 'yell' ? 2 : 1.2).commit('maw', { edge: 1 }); else tr(P, [[5.4, 5], [7.4, 5.4], [9.4, 4.6]], 'ink', .2); if (gy === 'closed' || gy === 'happy') RC.yeux(P, 'rond', 2.4, -1.4, gy, { e: 0 }); else { poser(P, ['.jjj.', 'jjjjj', 'jkkkj', '.jjj.'], .2, -3.8, { j: ['gold', .92], k: ['ink', .1] }); tr(P, gy === 'angry' ? [[-.6, -5.6], [1.4, -5.2], [4, -3.6]] : gy === 'sad' ? [[.6, -3.8], [4, -3.8]] : [[-.2, -5.6], [2, -6.4], [4, -5.6]], 'ink', .16); } } P.use(null);
      // le corps
      P.use(C); P.begin(2).limb(-9, -18, 8, 7, -19, 8.4).commit('A', { shadow: [0, 1, .2], tex: (x, y) => (hash2(floor(x / E / 2) + 90, floor(y / E / 1.5) + 90) > .84 ? .1 : 0) }); const cp = P.order; P.begin().ball(0, -10, 13, 3.6).commit('B', { only: [cp], bias: -.06 }); for (let i = 0; i < 5; i++) { const a = PI * .62 + i * .32; P.begin().lock(-13 + cos(a) * 3, -19 + sin(a) * -1, cos(a) * 5, -3 - i * .8, 4, .8).commit('A', { bias: .08, edge: 1 }); }
      P.use(null); patte(0, -10, 0); patte(2, 8, 0);
      // le lion : la crinière, le museau, et des lunettes comme des hublots
      const L = mul(C, xf(14 + p.tx, -27 + p.ty, p.tilt + p.lean * .2)); P.use(L); for (let i = 0; i < 13; i++) { const a = PI * .22 + i / 13 * TAU, r = 11.4 + .8 * sin(f + i * 1.8), v = p.v * -3; P.begin().lock(cos(a) * 4.6 - 1.4, sin(a) * 4.6, cos(a) * (r - 3) + v, sin(a) * (r - 3), 7, 1.6).commit('C', { bias: i & 1 ? -.1 : .04, edge: 1 }); }
      boule(P, -2.4, -6.6, 2.4, 2.2, 'A', { edge: 1 }); P.begin(1.4).ball(1, 0, 7, 6.8).commit('A', { shadow: [0, 1, .2], bias: .05 }); P.begin(1).ball(4.4, 3.4, 3.4, 2.8).ball(7.6, 3, 2.6, 2.5).commit('B', { edge: 1, bias: .06 }); P.begin().poly([[4.8, .4], [9.4, .2], [7.4, 2.8]], { bevel: .8 }).commit('nose', { edge: 1, bias: -.1 }); if (dit(0) === 'yell') { P.begin().ball(6.4, 6, 3, 2.2).commit('maw', {}); pt(P, 4.6, 5, 'fang', .95); pt(P, 8, 5, 'fang', .95); } else if (dit(0) === 'talk') P.begin().ball(6.4, 5.6, 2, 1.3).commit('maw', {}); else tr(P, [[4, 5], [5.6, 5.6], [7, 4.8], [8.2, 5.6], [9.4, 5]], 'ink', .16);
      for (const y of [2.6, 4]) { pt(P, 2.6, y, 'B', .2); }
      for (const [x, r, rx] of [[1.4, 3.9, 3.9], [8.2, 3.7, 2.9]]) { P.begin().ball(x, -1.8, rx, r).commit('ink', { bias: -.3, flag: NOLINE }); P.begin().ball(x, -1.8, rx - .9, r - .9).commit('eyewhite', { edge: 0, bias: -.06, flag: NOLINE, tex: (u, v, nx, ny) => (nx + ny < -.7 ? .1 : nx + ny > .5 ? -.12 : 0) }); } tr(P, [[-2.4, -2.4], [-5, -3.4]], 'ink', .1); if (av[0] === 'point') { poser(P, ['kk', 'kk'], 1.6, -1.8, { k: ['ink', .1] }); poser(P, ['k', 'k'], 8.6, -1.8, { k: ['ink', .1] }); tr(P, [[-1.4, -6.6], [2, -7.2], [4, -6.4]], 'C', .2); tr(P, [[7, -6.4], [9.4, -6.2]], 'C', .2); } else RC.yeux(P, 'point', 1.8, -1.6, av[0], { e: 6.6 });
      if (g.casque >= 0) RC.coiffe(P, g, p, 0, -1.4, 7.4, -.08); P.use(null);
      if (g.armure >= 0) { P.use(C); RC.plaque(P, g, [[4, -18], [9, -19], [14, -16], [14.4, -11], [9, -8.4], [4.4, -11]], { bv: 2.8, cv: .7, filet: [[6, -15], [10, -11], [13, -15]] }); P.use(null); epaule(P, g, ...T(3, -21), 4, -.5, .8); }
      return { hand: h, wa, head: [L[4], L[5] - 2], eye: ap(L, 4, -1.6), mouth: ap(L, 7, 4), chest: T(2, -17) };
    },
  });

  /* ================= 11. LE TRÈS VIEUX DRAGON =================
     Il ne crache plus que de la fumée de tisane, mais elle se souvient de tout : au repos elle fait un petit dragon qui s'en va par-dessus sa tête ; quand il se donne à fond (p.fx),
     elle redessine derrière lui celui qu'il était. Le trésor tient dans une cuillère, il la porte autour du cou. */
  const FUMET = [['........f.........', '.......ff.....f...', '......fff...ff....', '.h.h..ffff.fff....', '.hhh..fffffff.....', 'hhhhh..fffff......', 'hh.hhhfffffffff..f', '.....fffffffffffff', '......fffff....f..'], ['..................', '..................', '..................', '.h.h.......ffff...', '.hhh....ffffffffff', 'hhhhh..fffffff....', 'hh.hhhfffffffff..f', '.....fffffffffffff', '......fffff....f..']];
  RC.espece('vieux-dragon', {
    pen: [236, 172, 108, 146], allure: 'pas', fight: { front: 16, hit: [1, 24], reach: 26, shadow: [36, 6, -2], chips: ['#a9c866', '#f2ecd6'] },
    clips: { repos: RC.boucle(44, 9, (t) => { const b = sin(t * TAU * 2), q = sin(t * TAU * 2 - .8), n = K(t, [[0, 0], [.34, 0], [.62, 1, 'io'], [.66, 0, 'b'], [1, 0]]); return { s: 1 + .022 * b, hy: -.6 * q + n, h2y: -.6 * b + n, ty: -.4 * q + 3 * n, tilt: .2 * n, v: .05 * b, oeil: n > .4 ? 'closed' : t > .64 && t < .76 ? 'wide' : RC.cligne(t, .2) }; }) }, // il s'assoupit, puis se rattrape
    dessin(P, p, g) {
      const f = p.ph * TAU, E = P.echelle(), C = mul(corps(p, 10), xf(0, -3)), T = (x, y) => ap(C, x, y), G = p.fx;
      const H = mul(C, xf(10 + p.tx * 1.2, -33 + p.ty, p.tilt)), nz = ap(H, 11, 2.4);
      // la fumée : l'immense dragon d'autrefois
      if (G > .12) { const k = clamp((G - .1) / .7, 0, 1), W = (x, y) => [p.x * .5 - 4 + x * (.5 + .5 * k), -26 + y * (.4 + .6 * k)], b = 3 * sin(f * 2), pl = (l) => { P.begin().poly(spline(l.map(([x, y]) => W(x, y)), true, 3), { bevel: 0 }); voile(P, 'ashlight', .62, (x, y) => (.34 + .3 * hash2(floor(x / 5) + 70, floor(y / 4 + p.ph * 9) + 70)) * k); };
        pl([[-6, 4], [-26, -20], [-52, -44 + b], [-72, -50 + b], [-66, -34 + b], [-70, -20], [-54, -16], [-50, 0], [-34, -4], [-22, 14]]); pl([[8, 0], [26, -26], [46, -52 - b], [66, -60 - b], [62, -42 - b], [68, -28], [52, -24], [50, -8], [32, -10], [20, 10]]);
        pl([[-14, 16], [-12, -24], [-4, -48], [6, -66], [18, -74], [40, -66], [42, -58], [26, -54], [16, -50], [14, -30], [18, 0], [16, 18]]); for (const [x, y] of [[8, -72], [14, -78]]) { P.begin().lock(...W(x, y + 6), -10 * k, -12 * k, 5, -4); voile(P, 'ashlight', .7, .6 * k); }
        const e = W(22, -64); if (k > .5) { poser(P, ['.gg.', 'ghhg', '.gg.'], e[0] - 2, e[1] - 1.5); tr(P, [[e[0] - 3, e[1] - 3], [e[0] + 3, e[1] - 1.6]], 'G', .4); } }
      // la queue, et sa chaussette contre les courants d'air
      const qu = chain(...T(-8, -8), PI * .86, 20, 6, .3 + p.v * .08, .1, f, 2), qe = qu[6]; P.begin(1); for (let i = 0; i < 6; i++) P.limb(qu[i][0], min(qu[i][1], -2), 5 - i * .55, qu[i + 1][0], min(qu[i + 1][1], -2), 4.45 - i * .55); P.commit('A', { bias: -.06 }); for (let i = 1; i < 4; i++) P.begin().lock(qu[i][0], qu[i][1] - 4 + i * .4, -2.6, -3.6, 3, -.6).commit('B', { bias: -.16 });
      P.begin(.8).limb(qu[4][0], min(qu[4][1], -2), 3, qe[0], min(qe[1], -2), 2.8).ball(qe[0] - 1.6, min(qe[1], -2) - 1.4, 2.8).commit('D', { tex: (x, y) => ((floor(x / E) + 90) % 3 === 0 ? .22 : 0) }); boule(P, qu[4][0] + .4, min(qu[4][1], -2), 1.6, 3.5, 'shirt', { edge: 1 }); boule(P, qe[0] - 4, min(qe[1], -2) - 3.4, 1.9, 1.9, 'shirt', {});
      // les ailes, pliées comme un vieux parapluie, une pièce cousue
      const aile = (x, y, a, b) => dans(P, mul(C, xf(x, y, a + .06 * sin(f) + p.v * .16 - G * .5)), () => { P.begin().poly(spline([[1, 0], [-1, -7], [-5, -13]], false, 3).concat([[-9.6, -9], [-10.6, -10.4], [-14.4, -4], [-13.6, -3], [-17, 3.6], [-11.4, 1.6], [-9.6, 4.6], [-5.6, 2], [-2.4, 4]]), { bevel: 1.2, curve: .4 }).commit('B', { bias: b - .06 }); for (const [u, v] of [[-10.4, -9.8], [-14.2, -3.4], [-16.6, 3.4]]) tr(P, [[-4.6, -12], [lerp(-4.6, u, .5) + 1, lerp(-12, v, .5) + .6], [u, v]], 'B', b > -.2 ? .2 : .1); P.begin().limb(0, 0, 2, -5, -12.6, 1.3).commit('A', { bias: b + .04 }); P.begin().lock(-5, -12.6, -.6, -4, 2, .6).commit('fang', { bias: b }); if (b > -.2) { franc(P, [[-8.6, -6], [-5, -6.8], [-4.6, -3.2], [-8, -2.6]], 'C', { edge: 1, bias: .06 }, .4); for (const [u, v] of [[-9, -5], [-7, -7.4], [-4, -5], [-6, -2]]) pt(P, u, v, 'shirt', .9); } }); aile(-1, -27, .5, -.32);
      // les jambes et les pantoufles
      const pas = (i) => { const [dx, dy] = RC.pas(p, i, 2, 4, 2.4), a = T(i ? 4 : -4, -7), x = p.x * .5 + (i ? 6.4 : -4.4) + dx, b = i ? -.18 : 0, y = dy + min(0, p.y * .75); P.begin(.8).limb(a[0], a[1], 4, x, y - 4, 3).commit('A', { bias: b }); dans(P, xf(x, y), () => { lisse(P, [[-4.4, -4.4], [1, -4.8], [5.4, -4], [8, -1.8], [7.6, 0], [-4.4, 0]], 'D', { bias: b + .04, tex: (u, v) => ((floor(u / E / 2) + floor(v / E / 2)) & 1 ? .2 : 0) }, 1.8, .3, 3); tr(P, [[-4, -.4], [7.4, -.4]], 'D', .06); P.begin(.8); for (let j = 0; j < 4; j++) P.ball(-3.8 + j * 2, -5, 1.7, 1.5); P.commit('shirt', { bias: b + .06, edge: 1 }); boule(P, 5.6, -4.2, 1.7, 1.6, 'shirt', { bias: b + .06 }); }); }; pas(1);
      // le corps voûté, le ventre
      P.use(C); const co = lisse(P, [[-9, -4], [-12, -10], [-11.6, -20], [-6, -28], [2, -30.6], [8, -27], [9.4, -18], [10, -9], [7, -3.4], [0, -2.4]], 'A', { shadow: [0, 1, .2], tex: (x, y) => { const u = floor(x / E / 2.6), v = floor(y / E / 2.2); return hash2(u + 50, v + 80) > .8 ? -.1 : 0; } }, 5, .5, 4); P.begin().poly(spline([[4, -30], [9.6, -24], [10.6, -10], [7, -3], [1, -4], [1.6, -12], [3.4, -20]], true, 3), { bevel: 2 }).commit('B', { only: [co], relief: 1, bias: .04, tex: (x, y) => ((floor(y / E) + 900) % 3 === 0 ? -.2 : 0) }); P.use(null);
      pas(0);
      // le bras de l'arme, sous le plaid
      const e = T(6.4, -20), h = [e[0] + 14 + p.hx, e[1] + 6.4 + p.hy]; p.wa = arme(P, g, h[0], h[1], p.wa, { seconde: null }); RC.bras(P, 'A', e, h, 2.5, { sens: 1, main: 2.9, bias: -.06, l: 8.4 }); for (let i = 0; i < 3; i++) pt(P, h[0] + 1 + i, h[1] + 1.4 - i, 'fang', .9);
      aile(-7.4, -24, .04, .06);
      RC.plaque(P, g, [T(-1, -28), T(6, -28), T(9.6, -22), T(9.4, -15), T(4, -12.4), T(-1, -15)], { bv: 3, cv: .7, filet: [T(1, -24), T(5, -17), T(8.6, -23)] });
      // le plaid
      P.use(C); const pc = [[-12.6, -13], [-13, -20], [-8.4, -28], [-1, -32.6], [6, -31.4], [8.6, -27.4], [5, -25.4], [1, -21], [-1, -14 + sin(f) * .5], [-3, -9.4 + sin(f) * .5], [-8, -10], [-12, -9.6 + p.v]], pl = lisse(P, pc, 'C', { shadow: [1, 1, .24], tex: (x, y) => { const u = ((floor((x * .92 + y * .38) / E) % 7) + 7) % 7, v = ((floor((y * .92 - x * .38) / E) % 7) + 7) % 7; return (u < 2 ? -.2 : 0) + (v < 2 ? -.2 : 0) + (u === 4 ? .22 : 0) + (v === 4 ? .22 : 0); } }, 3, .5, 4); for (const [x, y] of [[-12.4, -9.6], [-10.4, -9.4], [-8.2, -9.6], [-6, -9.4], [-3.8, -9.2]]) tr(P, [[x, y], [x - .4 - p.v * 2 + .4 * sin(f + x), y + 2.6]], 'C', .7);
      boule(P, 5.6, -28.4, 1.6, 1.6, 'gold', {});
      // le trésor : une cuillère
      const cu = .14 * sin(f - 1) - p.lean - p.v * .3; dans(P, xf(7.4, -26.4, cu), () => { tr(P, [[-3, -1], [0, 1], [2.4, -1.4]], 'gold', .6); P.begin().limb(0, .8, .8, 0, 5, .9).commit('gold', { edge: 1, bias: .1 }); boule(P, 0, 7.8, 2.3, 3, 'gold', { bias: .1 }); tr(P, [[0, 6.6], [0, 8.6]], 'gold', .3); pt(P, .8, 8.4, 'gold', .5); if ((p.ph * 3 + .5) % 1 < .24) poser(P, ['..h..', '..h..', 'hhhhh', '..h..', '..h..'], -.6, 3, { h: ['G', .98] }); }); P.use(null);
      // la tête : le museau, les sourcils, la barbiche, les demi-lunes
      P.use(H); for (const [x, b, l] of [[-1, -.14, 6], [-4, .04, 11]]) P.begin().lock(x, -4, -l, -l * .5, 3.6, -2.6).commit('B', { bias: b }); franc(P, [[-6.6, -9.4], [-4.6, -9.2], [-3.4, -5.4], [-6, -5.4]], 'B', { bias: -.02 }, 1);
      P.begin().lock(-4.4, 0, -5.6 + sin(f) * .4, 1.6 - p.v * 2, 4, 1.4).commit('A', { bias: -.08 }); if (p.bouche === 'yell' || p.bouche === 'talk') { P.begin(.6).limb(2, 4.4, 2, 9, 6.6 + (p.bouche === 'yell' ? 1.4 : 0), 1.7).commit('A', { bias: -.1 }); P.begin().poly([[2, 3], [10, 4], [9.4, 6], [3, 5.4]], { bevel: 0 }).commit('maw', { edge: 1 }); }
      P.begin(1.6).ball(-1, 0, 6, 5.6).limb(2, 1.2, 4.4, 10, 2.8, 3).commit('A', { shadow: [0, 1, .26], bias: .05, tex: (x, y) => (hash2(floor(x / E / 2) + 30, floor(y / E / 2) + 30) > .86 ? -.1 : 0) }); boule(P, 11, 1, 1.5, 1.2, 'A', { edge: 1, bias: .1 }); pt(P, 11, .8, 'ink', .1); tr(P, p.bouche === 'grin' ? [[2, 4], [5, 5.6], [9.4, 5.6], [11.4, 4]] : p.bouche === 'sad' ? [[3, 5.6], [6, 4.4], [11, 5.4]] : [[2.4, 4], [5, 5], [11.4, 5]], 'A', .06);
      const oe = p.oeil === 'open' ? 1 : 0; if (oe) { poser(P, ['pppp', 'wwkk', 'wwkk'], -.6, -4, { p: ['A', .16], w: ['eyewhite', .95], k: ['ink', .1] }); poser(P, ['pp', 'wk', 'wk'], 5, -3.8, { p: ['A', .16], w: ['eyewhite', .95], k: ['ink', .1] }); } else RC.yeux(P, 'rond', 1.4, -2.2, p.oeil, { e: 5 });
      for (const [x, w] of [[-1, 5], [5, 4]]) { P.begin().poly([[x, 0], [x + w, 0], [x + w * .82, 2.8], [x + w * .2, 2.8]], { bevel: 0 }).commit('eyewhite', { edge: 0, bias: -.16, flag: NOLINE }); tr(P, [[x, .2], [x + w * .24, 2.8], [x + w * .76, 2.8], [x + w, .2], [x, .2]], 'gold', .78); } tr(P, [[-1, .2], [-5, -1.4]], 'gold', .5);
      const so = p.oeil === 'angry' ? 1.6 : p.oeil === 'sad' ? -1 : p.oeil === 'wide' || p.oeil === 'hurt' ? -1.6 : 0; P.begin().lock(3, -3.8 + so, -7.4 - p.v * 2, -1.4 + sin(f) * .3 - so * .6, 3.4, 2.2).commit('hBlanc', { bias: .08 }); P.begin().lock(5, -4 + so * .7, 5.4 - p.v * 2, -2 - so * .5, 2.6, 1.6).commit('hBlanc', { bias: -.04 }); P.begin().lock(6.4, 5.2, -2.4 - p.v * 3, 8.4, 4, 1.8).commit('hBlanc', { shadow: [1, 0, .16] }); P.begin().lock(8.6, 5, -.4 - p.v * 3, 6, 2.8, 1.4).commit('hBlanc', { bias: -.1 });
      if (g.casque >= 0) RC.coiffe(P, g, p, -1, -2.4, 6.4, -.06); P.use(null);
      // la fumée de tisane : elle passe par-dessus sa tête et devient un dragon
      for (let i = 0; i < 3; i++) { const u = (p.ph + i / 3) % 1; if (u > .5) continue; const q = [nz[0] + 3 * sin(u * 6) - 4 * u - p.v * 9 * u, nz[1] - 2 - 24 * u], r = 1 + 2.6 * u; P.begin().ball(q[0], q[1], r, r * .8).commit('ashlight', { bias: .08 - .3 * u, flag: NOLINE }); }
      if (!p.dort) { const u = clamp((p.ph - .3) / .7, 0, 1); if (p.ph > .3) P.stamp(gros(P) ? FUMET[floor(p.ph * 14) & 1].flatMap((l) => { const d = l.replace(/./g, '$&$&'); return [d, d]; }) : FUMET[floor(p.ph * 14) & 1], nz[0] - 8 - 34 * u - p.v * 8, nz[1] - 24 - 8 * u - 2 * sin(u * 7), { f: ['ashlight', .82 - .4 * u * u], h: ['ashlight', .98 - .4 * u * u] }); }
      // la tasse, dans l'autre main
      const e2 = T(-6, -19), h2 = [e2[0] + 5 + p.h2x * .6, e2[1] + 10 + p.h2y * .7]; dans(P, xf(h2[0] + 3.4, h2[1] - 2, -p.lean * .4, 1.1), () => { P.begin().poly(ovale(3.4, 0, 2.2, 2, 8), { bevel: .6 }).commit('D', {}); P.begin().poly([[-3.4, -3.4], [3, -3.4], [2.6, 3], [-3, 3]], { bevel: 1.4, curve: .4 }).commit('D', { shadow: [1, 1, .22], bias: .06 }); P.begin().ball(-.2, -3.4, 3.2, 1).commit('hot', { edge: 1, bias: -.3 }); tr(P, [[-1.4, 0], [-.4, .8], [.8, -.6]], 'shirt', .9); for (let i = 0; i < 2; i++) { const u = (p.ph * 2 + i / 2) % 1; pt(P, -1 + i * 1.6 + sin(u * 6) * 1.2, -5 - 7 * u, 'ashlight', .8 - .5 * u); pt(P, -1 + i * 1.6 + sin(u * 6 - .5) * 1.2, -4 - 7 * u, 'ashlight', .8 - .5 * u); } }); RC.bras(P, 'A', e2, h2, 2.6, { sens: 1, main: 2.8, bias: .04, l: 6 });
      epaule(P, g, ...T(-7, -23), 3.8, -.6, .8);
      return { hand: h, wa: p.wa, head: ap(H, 0, -2), eye: ap(H, 2, -2), mouth: ap(H, 9, 5), chest: T(3, -18) };
    },
  });

  /* ================= 12. LA PETITE SOURIS DES DENTS =================
     Artisane à son compte. Ailes de gaze, tablier de cuir, miroir au front, et sur le dos la molaire d'un géant, prise dans les règles de l'art.
     Sa queue règle les clients : elle fait sauter une pièce sans jamais regarder. */
  RC.espece('souris-dents', {
    pen: [196, 146, 84, 116], allure: 'vole', haut: 3, fight: { front: 12, hit: [1, 24], reach: 25, shadow: [28, 5, -3], chips: ['#ffffff', '#e0a22e'], vole: 10 },
    clips: { repos: RC.boucle(24, 11, (t) => { const b = sin(t * TAU * 2), q = sin(t * TAU * 2 - .8); return { y: -2 - 1.3 * b, hy: .7 * q, h2y: .6 * b, ty: .4 * q, v: .1 * b, bat: t * 6, pince: t > .56 && t < .8 ? abs(sin((t - .56) / .24 * TAU)) : 0, oeil: RC.cligne(t, .3), tilt: t > .56 && t < .84 ? .1 : 0 }; }) },
    dessin(P, p, g) {
      const f = p.ph * TAU, E = P.echelle(), dort = p.dort, C = corps(p, 14), T = (x, y) => ap(C, x, y), bt = dort ? .2 : sin((p.bat == null ? p.ph * 6 : p.bat) * TAU);
      // la queue et la pièce
      const q = chain(...T(-5, -11), PI * .8, 24, 8, .42 + p.v * .06, .1, f, 2.4), qe = q[8]; for (let i = 0; i < 8; i++) P.begin().limb(q[i][0], q[i][1], 1.5 - i * .08, q[i + 1][0], q[i + 1][1], 1.42 - i * .08).commit('hRose', { edge: 0, bias: -.16 }); const u = dort ? 0 : (p.ph * 2) % 1, cp = [qe[0] - 1, qe[1] - 3 - 19 * sin(u * PI)], la = abs(cos(u * TAU * 1.5)); P.begin().ball(cp[0], cp[1], max(.9, 3 * la), 3).commit('gold', { bias: .06 }); if (la > .6) { tr(P, [[cp[0] - .5, cp[1] - 1.4], [cp[0] - .5, cp[1] + 1]], 'gold', .2); } if (u > .4 && u < .6) poser(P, ['.h.', 'hhh', '.h.'], cp[0] + 1.4, cp[1] - 4, { h: ['G', .98] });
      // les ailes de gaze
      const aile = (x, y, a, l, w, b) => dans(P, mul(C, xf(x, y, a)), () => { const L = [[0, 0], [l * .4, -w], [l * .86, -w * .86], [l, -w * .1], [l * .7, w * .5], [l * .24, w * .36]]; P.begin().poly(spline(L, true, 4), { bevel: 0 }); voile(P, 'G', b, .56); tr(P, spline(L, true, 3).concat([[0, 0]]), 'G', b + .2); tr(P, [[1, 0], [l * .92, -w * .2]], 'G', b + .1); tr(P, [[l * .4, -w * .08], [l * .7, -w * .7]], 'G', b + .1); }); aile(-4, -25, -1.94 - .42 * bt, 27, 8, .5); aile(-6, -22, -2.62 - .34 * bt, 23, 6, .44);
      // la molaire
      dans(P, mul(C, xf(-13, -22, -.2 - p.v * .06)), () => { lisse(P, [[-7.6, -7], [-5, -10], [-1.6, -8.8], [0, -8], [1.6, -8.8], [5, -10], [7.8, -7], [7.6, -1], [5.8, 4], [5, 10.4], [2.8, 11], [1.6, 5], [0, 3.6], [-1.6, 5], [-2.8, 11], [-5, 10.4], [-5.8, 4], [-7.8, -1]], 'hBlanc', { shadow: [0, 1, .2], bias: .06 }, 3, .5, 3); boule(P, 2.6, -5.4, 2.2, 1.7, 'gold', { edge: 1 }); tr(P, [[-5, -5.6], [-5.4, -2]], 'eyewhite', .98); tr(P, [[-1, -7.4], [-.6, -4.6], [1, -3]], 'hBlanc', .3); P.begin().limb(-7.8, 1.6, 1.1, 7.8, 1.2, 1.1).commit('leather', { edge: 1 }); });
      // l'oreille du fond, les pattes, le corps
      const H = mul(C, xf(4 + p.tx, -28 + p.ty, p.tilt)); P.use(H); boule(P, 6, -9.4, 5, 5.6, 'A', { bias: -.16, r: .3 }); boule(P, 6.8, -9, 3.2, 3.9, 'hRose', { edge: 1, bias: -.1, r: .3 }); P.use(null);
      for (const i of [1, 0]) { const a = T(i ? 2.6 : -2.4, -10), w = p.v * -3 + sin(f * 2 + i) * .6; P.begin(.6).limb(a[0], a[1], 2.8, a[0] + w * .5, a[1] + 4, 2).commit('A', { bias: i ? -.18 : 0 }); P.begin().ball(a[0] + 1.6 + w, a[1] + 5.6, 3, 1.6).commit('hRose', { bias: i ? -.16 : 0 }); }
      P.use(C); P.begin(2).ball(0, -13.6, 6.6, 6.4).ball(1, -20, 5.4, 5.6).commit('A', { shadow: [0, 1, .2] }); lisse(P, [[-1.6, -21.6], [4.4, -22], [6.6, -17], [7, -10.4], [5.4, -6.4], [-1.4, -6], [-3.4, -10], [-3, -16.6]], 'C', { shadow: [0, 1, .2] }, 1.6, .4, 3); tr(P, [[-1.4, -21.4], [-4, -24]], 'C', .3); tr(P, [[4.2, -21.8], [4.6, -25]], 'C', .3); tr(P, [[-2.6, -14.4], [6.4, -14.8]], 'C', .16); franc(P, [[-1, -12.6], [5, -12.8], [5, -8.6], [-.6, -8.4]], 'C', { edge: 1, bias: .1 }, .8); tr(P, [[.6, -12.6], [.4, -15.6]], 'iron', .9); boule(P, .4, -16.4, 1.2, 1.1, 'm1', { edge: 1 }); tr(P, [[3, -12.8], [3.2, -15]], 'hot', .7); pt(P, 5, -18.4, 'gold', .9); tr(P, [[-5.4, -14.6], [-3, -14.4]], 'C', .2);
      RC.plaque(P, g, [[-2.6, -22.4], [4.6, -22.8], [7, -18.6], [5.6, -14.4], [.6, -13], [-3, -15.4]], { bv: 2.6, cv: .7, filet: [[-.6, -20], [2.4, -16.4], [5.4, -20.4]] }); P.begin().limb(-4.6, -25, 1.2, -1.6, -14, 1.2).commit('leather', { edge: 1 }); pt(P, -3.6, -20, 'gold', .9); P.use(null);
      // le bras de l'arme
      const e = T(5, -21), h = [e[0] + 9.6 + p.hx, e[1] + 4 + p.hy]; p.wa = arme(P, g, h[0], h[1], p.wa, { seconde: null }); RC.bras(P, 'A', e, h, 1.9, { sens: 1, main: 2.4, mm: 'hRose', bias: -.04, l: 6 });
      // la tête
      P.use(H); boule(P, -5, -8.6, 5.8, 6.4, 'A', { r: -.24, shadow: [1, 1, .16] }); boule(P, -4.6, -8, 3.8, 4.6, 'hRose', { edge: 1, r: -.24, bias: -.02 }); P.begin(1.8).ball(0, 0, 7.2, 6.6).limb(3, 1.6, 4.2, 9.4, 3, 2.2).commit('A', { shadow: [0, 1, .26], bias: .04 }); P.begin(1).ball(4.6, 4.2, 4, 2.4).ball(-1, 4.4, 2.6, 2).commit('B', { edge: 0, bias: .04 }); boule(P, 11.6, 2, 1.7, 1.5, 'hRose', { bias: .06 }); pt(P, 11, 1, 'hRose', .98);
      const b = p.bouche, by = b === 'yell' ? 2.4 : b === 'talk' ? 1.2 : 0; if (by) boule(P, 6.4, 5.8, 2.4, by, 'maw', { edge: 1 }); else tr(P, b === 'sad' ? [[3.4, 6.4], [6, 5.4], [8.4, 6]] : [[3.4, 4.8], [5.4, 6], [8.6, 5.4]], 'ink', .2); poser(P, ['ww', 'wv', 'wv'], 7.4, 4.8, { w: ['eyewhite', .98], v: ['eyewhite', .4] }); boule(P, -.4, 3, 1.9, 1.3, 'hRose', { edge: 0, bias: .1 }); for (const [y, z] of [[1.6, -1], [3.4, 1.6]]) tr(P, [[8.4, 2.6 + y * .3], [12, y], [14.6, y + z + .5 * sin(f * 3 + y)]], 'A', .84);
      RC.yeux(P, 'perle', 1.8, -1, p.oeil, { e: 5.4 }); if (p.oeil === 'open') { tr(P, [[-1, -3.8], [1.2, -4.6], [3, -4.2]], 'A', .06); tr(P, [[6.2, -4.2], [8, -3.8]], 'A', .06); }
      if (!RC.coiffe(P, g, p, 0, -1.6, 6.8, 0)) { tr(P, spline([[-6.4, -3], [-3, -6], [3, -6.4], [7, -3.4]], false, 4), 'leather', .5); tr(P, spline([[-6.4, -2.4], [-3, -5.2], [3, -5.6], [7, -2.6]], false, 4), 'leather', .3); boule(P, 3.4, -7.4, 3.8, 3.6, 'm1', { shadow: [0, 1, .24] }); boule(P, 3.6, -7.2, 2.5, 2.3, 'm1', { edge: 1, bias: .2 }); tr(P, [[2.2, -6.2], [4.6, -8.6]], 'eyewhite', .98); pt(P, 4.8, -6.4, 'eyewhite', .9); if (sin(f * 2 + 1) > .86) poser(P, ['..h..', '..h..', 'hhhhh', '..h..', '..h..'], 2.4, -12, { h: ['G', .98] }); }
      P.use(null);
      // les tenailles, qui claquent toutes seules
      const e2 = T(-2, -20), h2 = [e2[0] + 7 + p.h2x, e2[1] + 9 + p.h2y]; if (!(g.arme >= 0 && g.famille === 'jumelles')) dans(P, xf(h2[0], h2[1], p.wb * .3 + .16, 1.2), () => { const o = .12 + .34 * (p.pince || (p.oeil === 'angry' ? .5 + .5 * sin(f * 3) : 0)); for (const s of [-1, 1]) dans(P, xf(5, 0, s * o), () => { P.begin(.6).limb(-6, s * 1.6, .9, 0, 0, 1).limb(0, 0, 1.1, 2.4, s * -2.9, 1.2).limb(2.4, s * -2.9, 1.2, 5.6, s * -2.6, 1.1).limb(5.6, s * -2.6, 1.1, 7.4, s * -.3, .8).commit('iron', { bias: s * -.06 + .06 }); }); boule(P, 5, 0, 1.3, 1.3, 'gold', { edge: 1 }); }); else RC.arme(P, g, h2[0], h2[1], p.wb, {}); RC.bras(P, 'A', e2, h2, 2.1, { sens: 1, main: 2.5, mm: 'hRose', bias: .04, l: 5.4 }); epaule(P, g, e2[0], e2[1] - .6, 3, -.6, .6);
      return { hand: h, wa: p.wa, head: ap(H, 0, -1), eye: ap(H, 2, -1), mouth: ap(H, 7, 5), chest: T(1, -15) };
    },
  });

  /* ================= 13. LE VENT =================
     On ne voit que ce qu'il emporte : dix feuilles, un chapeau, une lettre, une chaussette, deux boutons. De temps en temps (p.forme), tout se met à sa place, et il y a quelqu'un.
     Endormi, il laisse tout tomber en tas, et une feuille se soulève à chaque souffle. */
  const FEUILLES = [['....ab.', '..aabb.', '.aabcb.', '.abcbb.', '.bcbb..', '.cbb...', 'c......'], ['..aaab..', '.aabbcbb', 'cccccbb.', '..bbbb..'], ['.ba....', '.bbaa..', '.bcbaa.', '.bbcba.', '..bbcb.', '...bbc.', '......c'], ['..a..', '.aab.', '.acb.', 'aacbb', '.acb.', '..c..', '..c..']];
  /* ce qu'il porte : [genre, place dans la silhouette x, y, tour : rayon, hauteur, vitesse, décalage, place dans le tas x, y] */
  const BUTIN = [['f', -9, -25, 17, -30, 1, 0, -15, -2], ['f', -11.4, -18.6, 14, -16, 2, .4, -10, -4], ['f', -8.4, -11.6, 20, -22, 1, .8, 11, -3], ['f', -2, -7.4, 12, -8, 2, 1.3, 15, -1], ['f', 6.4, -8.4, 18, -36, 1, 1.9, 5, -5], ['f', 10.4, -14.6, 10, -26, 2, 2.4, -5, -6], ['f', 15.4, -23.6, 19, -12, 1, 2.9, -13, -6], ['f', -14.6, -22, 22, -26, 1, 3.6, 8, -7], ['f', 12, -27, 13, -40, 2, 4.2, 0, -8], ['f', -3.4, -27.6, 21, -18, 1, 5.2, -8, -8],
    ['s', 3, -2.4, 15, -6, 1, 2.2, -14, -9], ['l', 1.4, -18.6, 16, -24, 1, 4.7, 7, -10], ['r', 6, -30.4, 10, -33, 1, 1, 10, -7], ['o', 2, -36, 11, -38, 1, 5.6, -2, -10], ['o', 9.8, -36.2, 11, -41, 1, 5, 3, -11], ['h', 4.6, -45, 14, -46, 1, 3.2, 0, -13]];
  RC.espece('vent', {
    pen: [212, 160, 92, 134], allure: 'flotte', haut: 2, fight: { front: 14, hit: [2, 26], reach: 26, shadow: [30, 5, 0], chips: ['#f4942c', '#e8553c'], vole: 4 },
    clips: { repos: RC.boucle(48, 10, (t) => { const b = sin(t * TAU); return { y: -1.5 - b, forme: K(t, [[0, 1], [.36, 1], [.54, 0, 'io'], [.74, 0], [.92, 1, 'io']]), vrille: K(t, [[.38, 0], [.9, 2, 'io']]), v: .1 * b, oeil: t > .16 && t < .2 ? 'blink' : 'open' }; }), marche: RC.boucle(20, 14, (t) => ({ y: -2 - sin(t * TAU), lean: .12, forme: .5, vrille: t, m: t, ma: 1, v: .5 }), { vitesse: 24 }) },
    dessin(P, p, g) {
      const f = p.ph * TAU, E = P.echelle(), dort = p.dort, fo = p.forme == null ? clamp(.94 - .5 * abs(p.v) * (p.ma || 0) - .1 * p.fx, 0, 1) : p.forme, C = mul(xf(p.x, p.y, p.lean, 1 / sqrt(p.s), p.s), xf(0, 0)), T = (x, y) => ap(C, x, y);
      // le souffle : une brume à peine posée, et des anneaux d'air autour d'un corps qu'on ne voit pas
      const large = 1 + (1 - fo) * .5 + p.fx * .16; if (!dort) { P.use(C); P.begin(3).ball(5 + p.tx, -35 + p.ty, 9.4 * large, 9 * large).ball(2, -20, 10.4 * large, 8.4).limb(1.6, -12, 6.4 * large, 3 + 1.6 * sin(f), -3, 1.6); voile(P, 'B', .8, (x, y) => (.1 + .3 * smooth(.1, .9, noise(x / 5 + p.ph * 6, y / 4 + 60))) * (.35 + .65 * fo)); P.use(null); }
      const souffle = (dev) => { if (dort) return; for (let j = 0; j < 11; j++) { const y = -43 + j * 4; if (dev && fo > .5 && j > 0 && j < 5) continue; const r0 = y < -28 ? sqrt(max(9, 92 - (y + 35) * (y + 35))) : lerp(12.4, 3, (y + 26) / 24), r = (r0 + (1 - fo) * (5 + 4 * sin(j * 2.1))) * (1 + p.fx * .3), th = f * (j & 1 ? 2 : 1) + j * 2.3, cx = y < -28 ? 5 : 2, q = []; const pose = () => { if (q.length > 2) fil(P, q, 'B', dev ? .95 : .5); q.length = 0; }; for (let i = 0; i <= 15; i++) { const a = th + i * .2, z = sin(a); if ((z >= 0) === dev) q.push(T(cx + cos(a) * r - p.v * (y + 42) * .16, y + z * r * .3 + .8 * sin(f + j))); else pose(); } pose(); } };
      // où est chaque chose : à sa place, dans la ronde, ou dans le tas
      const lieu = ([, x, y, R, Y, n, d, px, py], i) => { const a = f * n + d, z = sin(a), u = smooth(0, 1, clamp(fo * 1.5 - .5 * hash2(i, 3), 0, 1)), k = R * (1 + p.fx * .3), o = [cos(a) * k - p.v * 10 * hash2(i, 5), Y + z * R * .28 + 2 * sin(f * 2 + i)], s = [x + .7 * sin(f * 2 + i * 1.3) + (y > -28 && x > 0 ? p.hx * .2 : 0) + (y < -29 ? p.tx + p.tilt * -(y + 28) * .5 : 0), y + .7 * cos(f + i * 1.7) + (y < -29 ? p.ty : 0)]; if (dort) { const r = i === 8 ? 7 * max(0, sin(f)) : 0; return [p.x + px + r * .4, py + 1.4 - r, 1, i]; } const q = T(lerp(o[0], s[0], u), lerp(o[1], s[1], u)); return [q[0], q[1], u > .5 ? 1 : z, (1 - u) * (a + i)]; };
      const bouton = (x, y, r, b) => { boule(P, x, y, r, r, 'hBlanc', { bias: b + .06 }); pt(P, x - .4, y - 1, 'ink', .1); pt(P, x - .4, y + .4, 'ink', .1); };
      const objets = BUTIN.map((b, i) => [b[0], ...lieu(b, i), i]), un = ([k, x, y, z, r, i]) => {
        const b = z < 0 ? -.2 : 0, ro = (dort ? i * .9 : k === 'f' || k === 'r' ? r : sin(r) * 1.6) + .16 * sin(f + i);
        if (k === 'f') { const m = ['A', 'C', 'D'][i % 3], F = FEUILLES[floor(((ro + i * .7) * 1.6 % 4 + 4) % 4)]; poser(P, F, x - F[0].length / 2, y - F.length / 2, { a: [m, .92 + b], b: [m, .64 + b], c: [m, .32 + b] }); }
        else if (k === 'o') { if (fo > .5 || dort) return; bouton(x, y, 2.4, b); }
        else if (k === 'r') { if (fo > .5 || dort) return; dans(P, xf(x, y, ro), () => P.begin().lock(-4, 0, 8, 0, 2.8, 2).commit('C', { bias: b })); }
        else if (k === 's') dans(P, xf(x, y, dort ? 1.2 : ro * .5), () => { P.begin(1).limb(-.6, -7, 2.5, -.6, -1, 2.4).limb(-.6, -.4, 2.5, 4, .6, 2.2).commit('shirt', { bias: b, tex: (u, v) => 0 }); const id = P.order; for (const v of [-7.6, -4.4, -1.2]) P.begin().poly([[-4, v], [3, v], [3, v + 1.6], [-4, v + 1.6]], { bevel: 0 }).commit('C', { only: [id], bias: b }); P.begin().ball(5.6, 1, 1.9, 2.4).commit('C', { only: [id], bias: b }); });
        else if (k === 'l') dans(P, xf(x, y, dort ? -.5 : ro * .5 - .1), () => { franc(P, [[-5, -3.4], [5, -3.4], [5, 3.4], [-5, 3.4]], 'shirt', { bias: b + .1 }, .8); tr(P, [[-4.6, -3], [0, .6], [4.6, -3]], 'shirt', .24); tr(P, [[-4.6, 3], [-1.6, .2]], 'shirt', .4); tr(P, [[4.4, 3], [1.4, .2]], 'shirt', .4); boule(P, 0, .4, 1.6, 1.5, 'C', { edge: 1, bias: .06 }); });
        else if (k === 'h') dans(P, xf(x, y, (dort ? .24 : ro * .3) + p.tilt + .06 * sin(f)), () => { if (g.casque >= 0) { RC.coiffe(P, g, p, 0, 5.4, 7.4, 0); return; } P.begin().ball(0, 1, 10.4, 2.6, -.05).commit('leather', { bias: b - .04 }); P.begin().poly(spline([[-6, 1], [-5.8, -5], [-3, -8], [0, -6.6], [3.4, -8.2], [6, -5], [6, 1]], true, 3), { bevel: 2.4, curve: .5 }).commit('leather', { bias: b + .1 }); P.begin().poly([[-6.2, 1.2], [-6.2, -1.8], [6.2, -1.8], [6.2, 1.2]], { bevel: .8, curve: .4 }).commit('C', { edge: 1, bias: b }); P.begin().ball(0, 1.8, 10.4, 1.4, -.05).commit('leather', { edge: 0, bias: b + .06 }); P.begin().lock(-5, -.4, -3.4 - p.v * 3, -8, 2.8, -1.6).commit('D', { bias: b + .1 }); }); };
      for (const o of objets) if (o[3] < 0) un(o); souffle(false);
      // les volutes qui filent derrière lui, enroulées au bout
      if (!dort) for (const [x, y, l, r, d] of [[-12, -36, 9, 3.6, 0], [-14, -13, 12, 4.4, .55]]) { const u = (p.ph * 2 + d) % 1, X = x - 7 * u - p.v * 4, q = []; for (let i = 0; i <= 8; i++) q.push(T(X - l * i / 8, y + 1.1 * sin(i * .5 + f * 2) * (1 - i / 8))); for (let i = 1; i <= 16; i++) { const a = i * .5, k = r * (1 - i / 20); q.push(T(X - l - sin(a) * k, y - r + cos(a) * k)); } fil(P, q, 'B', .95 - .6 * u * u); }
      for (const o of objets) if (o[3] >= 0 && o[0] !== 'h') un(o); souffle(true);
      // l'arme, qui tourne quand il pense à autre chose
      const vr = p.vrille || 0, ec = 1 - fo, h = dort ? [p.x + 13, -4] : T(18, -21).map((v, i) => v + (i ? p.hy - 8 * ec * sin(f) : p.hx - 5 * ec + 5 * ec * cos(f))); p.wa = arme(P, g, h[0], h[1], p.wa + vr * TAU, { seconde: dort ? [p.x - 12, -3, 2.9] : [...T(-15 + p.h2x, -20 + p.h2y), p.wb - vr * TAU] });
      if (!dort) { const m = FEUILLES[2]; poser(P, m, h[0] - 3.5, h[1] - 3.5, { a: ['A', .95], b: ['A', .7], c: ['A', .4] }); if (vr % 1 > .02) { const q = []; for (let i = 0; i <= 10; i++) { const a = p.wa - .5 - i * .16; q.push([h[0] + cos(a) * 17, h[1] + sin(a) * 17]); } fil(P, q, 'B', .8); } }
      // son visage : deux boutons et une feuille courbe, le temps que ça dure
      if (fo > .5 || dort) { const e1 = objets[13], e2 = objets[14], r = objets[12], oe = p.oeil, b = p.bouche; if (dort) for (const o of [e1, e2]) bouton(o[1], o[2], 2.4, 0); else {
        for (const [o, w] of [[e1, 2.9], [e2, 2.5]]) { const [x, y] = [o[1], o[2]]; if (oe === 'blink' || oe === 'closed') tr(P, [[x - w, y], [x + w - .6, y]], 'hBlanc', .95); else if (oe === 'happy') { tr(P, ovale(x, y + 1, w, w, 5, PI, TAU), 'hBlanc', .95); tr(P, ovale(x, y + 2, w, w, 5, PI, TAU), 'hBlanc', .6); } else { const R = oe === 'wide' || oe === 'hurt' ? w + .7 : w; boule(P, x, y, R, R, 'hBlanc', { bias: .08 }); poser(P, oe === 'hurt' ? ['k.k', '.k.', 'k.k'] : ['kk', 'kk'], x - (oe === 'hurt' ? 1.5 : .6), y - (oe === 'hurt' ? 1.5 : .8), { k: ['ink', .1] }); } if (oe === 'angry' || oe === 'sad') { const s = o === e1 ? 1 : -1, k = oe === 'sad' ? -1 : 1; dans(P, xf(x, y - 3.8, s * k * .42), () => P.begin().lock(-3.4, 0, 6.8, 0, 2, 0).commit('D', {})); } }
        dans(P, xf(r[1], r[2], .06 * sin(f)), () => { if (b === 'yell' || b === 'talk') { const [u, w] = b === 'yell' ? [3.6, 3] : [2.6, 1.5]; anneau(P, 0, .4, u, w, 1, 'C', { bias: .06 }, 0, TAU, 8); } else { const s = b === 'sad' ? -1 : 1, w = b === 'grin' ? 1.2 : 1; lisse(P, [[-5.6, -1.8 * s], [-2.4, .2 * s], [0, .8 * s], [2.4, .2 * s], [5.6, -1.8 * s], [3.4, 2.2 * s * w], [0, 3.6 * s * w], [-3.4, 2.2 * s * w]], 'C', { bias: .1 }, 1.2, .3, 2); tr(P, [[-4, -.2 * s], [0, 2 * s], [4, -.2 * s]], 'C', .24); } }); } }
      un(objets[15]); epaule(P, g, ...T(-8, -25), 3.4, -.6, .7); RC.plaque(P, g, [T(-5, -27), T(8, -27.4), T(11, -23), T(9, -15), T(3, -12.4), T(-4, -14.6), T(-6.6, -21)], { bv: 3, cv: .7, filet: [T(-3, -23), T(3, -17), T(8, -23)] });
      return { hand: h, wa: p.wa, head: T(5, -36), eye: T(4, -36), mouth: T(6, -30), chest: T(1, -20) };
    },
  });

  /* ================= 14. LE CREUX =================
     Un trou en forme de bonhomme. Ses étoiles ne bougent pas avec lui : elles sont au fond, et c'est lui qui passe devant. Ses yeux en sont deux, sa bouche est une lune dont la phase dit l'humeur.
     Il a faim : ce qui traîne part en spirale dans son ventre. Il a pris le temps de nouer sa serviette. */
  const LUNES = { '': ['h.....h', 'hh...hh', '.hhhhh.', '..hhh..'], grin: ['hhhhhhh', 'hhhhhhh', '.hhhhh.', '..hhh..'], yell: ['..hhh..', '.hhhhh.', 'hhhhghh', 'hhghhhh', 'hhhhhhh', '.hhhhh.', '..hhh..'], talk: ['.hhh.', 'hhhhh', '.hhh.'], sad: ['..hhh..', '.hhhhh.', 'hh...hh', 'h.....h'] };
  const PUPILLES = { open: ['..h..', '.hhh.', 'hhhhh', '.hhh.', '..h..'], blink: ['hhhhh'], closed: ['h...h', '.hhh.'], happy: ['.hhh.', 'h...h'], hurt: ['h...h', '.h.h.', '..h..', '.h.h.', 'h...h'], wide: ['...h...', '..hhh..', '.hhhhh.', 'hhhhhhh', '.hhhhh.', '..hhh..', '...h...'], angry: ['h....', 'hhh..', 'hhhhh', '.hhh.', '..h..'], sad: ['....h', '..hhh', 'hhhhh', '.hhh.', '..h..'] };
  RC.espece('creux', {
    pen: [190, 150, 82, 124], allure: 'pas', fight: { front: 13, hit: [1, 24], reach: 25, shadow: [28, 6, 0], chips: ['#bcbaf2', '#ffffff'] },
    clips: { repos: RC.boucle(36, 9, (t) => { const b = sin(t * TAU * 2), q = sin(t * TAU * 2 - .8); return { s: 1 + .025 * b, hy: -.7 * q, h2y: -.7 * b, x: 1.6 * sin(t * TAU), ty: -.4 * q, v: .06 * b, faim: t, gobe: K(t, [[.62, 0], [.7, 1, 'b'], [.86, 0]]), oeil: t > .66 && t < .84 ? 'happy' : RC.cligne(t, .3) }; }) },
    dessin(P, p, g) {
      const f = p.ph * TAU, E = P.echelle(), C = corps(p, 8), T = (x, y) => ap(C, x, y), ids = [], go = p.gobe || 0, Lu = (x, y) => [(x - P.ox) / E, (y - P.oy) / E];
      // la nuit : un bord de lumière, un fond qui ne bouge pas
      const nuit = (o = {}) => { P.commit('B', { flag: PLAT, edge: 0, bias: -.72, tex: (x, y, nx, ny, s) => { const [u, v] = Lu(x, y); if (s < 1.05 * (E > 1.6 ? 1.6 : 1)) return .76 + .3 * (hash2(floor(u / 2) + 60, floor(v / 2) + 60) > .55) - (o.f ? .24 : 0); const n = noise(u / 7 + 40, v / 6 + 40), w = abs(u * .5 + v + 24); return .02 + .2 * n + max(0, .2 - w * .018); } }); const id = P.order; ids.push(id); return id; };
      // ce qui l'entoure ploie un peu vers lui
      if (p.fx > .15) for (let i = 0; i < 34; i++) { const a = i / 34 * TAU + f * 2, r = 24 - 7 * ((p.ph * 2 + hash2(i, 9)) % 1), q = T(cos(a) * r, -20 + sin(a) * r * .34); pt(P, q[0], q[1], 'G', .4 + .5 * p.fx * hash2(i, 4)); }
      // la main à la fourchette, les jambes
      const e2 = T(-8, -22), h2 = [e2[0] - 6.4 + p.h2x, e2[1] + 7.4 + p.h2y]; dans(P, xf(h2[0], h2[1], p.wb * .3 - .1), () => { P.begin().limb(0, 7, 1, 0, -6, .9).commit('m1', {}); P.begin().poly([[-2.4, -6], [2.4, -6], [1.4, -3.4], [-1.4, -3.4]], { bevel: .8 }).commit('m1', {}); for (const x of [-2.1, 0, 2.1]) P.begin().limb(x, -6, .8, x, -11.4, .6).commit('m1', { edge: 1 }); }); P.begin(1).limb(e2[0], e2[1], 3.2, lerp(e2[0], h2[0], .5) - 1.6, lerp(e2[1], h2[1], .5) + 1, 2.8).limb(lerp(e2[0], h2[0], .5) - 1.6, lerp(e2[1], h2[1], .5) + 1, 2.8, h2[0], h2[1], 2.8).ball(h2[0], h2[1], 3.2); nuit({ f: 1 });
      for (const i of [1, 0]) { const [dx, dy] = RC.pas(p, i, 2, 5, 4), a = T(i ? 5 : -5, -10), x = p.x * .5 + (i ? 5.6 : -5.4) + dx, y = dy + min(0, p.y * .7); P.begin(1.4).limb(a[0], a[1], 4, x, y - 3, 3.4).ball(x + 1.4, y - 2.4, 4.8, 2.6); nuit({ f: i }); }
      // lui
      const hd = T(1 + p.tx, -35 + p.ty), gr = 1 + .06 * go; P.begin(3.4).ball(...T(0, -16), 10.4 / sqrt(p.s) * gr, 9.8 * p.s * gr).limb(...T(0, -22), 7.4, ...T(.4, -27), 6.4).ball(hd[0], hd[1], 10.4, 9.8, p.tilt); const lui = nuit();
      // sa collerette d'étoiles
      for (let i = 0; i < 7; i++) { const a = -2.5 + i * .74 + .1 * sin(f + i), t = sin(f * (1 + i % 2) + i * 1.9), q = i < 4 ? [hd[0] + cos(a) * 12.4, hd[1] + sin(a) * 11.8] : [T(0, -16)[0] + cos(a) * 13.4, T(0, -16)[1] + sin(a) * 12.4]; if (t > -.2) poser(P, t > .6 ? ['..h..', '..h..', 'hhghh', '..h..', '..h..'] : ['.g.', 'ghg', '.g.'], q[0] - (t > .6 ? 2.5 : 1.5), q[1] - (t > .6 ? 2.5 : 1.5), { h: ['G', .96], g: ['G', .7] }); }
      // le fond du ciel, vu à travers
      const ciel = () => sur(P, ids, () => { for (const [x, y, r, m] of [[-13, -34, 7, 'C'], [9, -12, 9, 'C'], [4, -40, 5, 'D'], [-6, -10, 6, 'D']]) { P.begin().ball(x + p.x * 0, y, r, r * .7, .5); const w = P.w; for (let yy = max(0, P.y0); yy <= min(P.h - 1, P.y1); yy++) for (let xx = max(0, P.x0); xx <= min(w - 1, P.x1); xx++) { const i = yy * w + xx; if (P._in(i) && ids.includes(P.ord[i]) && P.tone[i] < .3 && (SEMIS[(yy & 3) * 4 + (xx & 3)] + .5) / 16 < P.S[i] / (r * E) * 1.3) P._dot(xx, yy, m, .16 + .2 * P.S[i] / (r * E)); } }
        for (let i = 0; i < 84; i++) { const x = -24 + 50 * hash2(i, 11), y = -50 + 50 * hash2(i, 23), t = sin(f * (1 + i % 3) + i * 2.4); pt(P, x, y, i % 5 ? 'eyewhite' : 'G', .55 + .4 * t * (i % 2)); if (i % 12 === 0 && t > 0) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) pt(P, x + a, y + b, 'G', .5); }
        const u = (p.ph * 1.6) % 1; if (u < .3) { const k = u / .3; for (let i = 0; i < 6; i++) pt(P, -14 + 24 * k - i * 1.6, -30 + 13 * k - i * .9, 'eyewhite', .95 - i * .13); } }); ciel();
      // sa faim : des miettes qui tournent et rapetissent
      if (!p.dort) for (let i = 0; i < 3; i++) { const u = ((p.faim == null ? p.ph : p.faim) + i / 3 + .16) % 1, a = u * 7 + i * 2.2 + 2.6, r = 25 * (1 - u) * (1 - u * .2), q = T(cos(a) * r, -15 + sin(a) * r * .44), k = 1.25 - u; if (u > .93) continue; dans(P, xf(q[0], q[1], a * 1.6, k), () => { if (i === 0) { P.begin().limb(-2, 0, 1.9, 2, .4, 1.9).commit('hOcre', { bias: .1 }); pt(P, -1, -1, 'hOcre', .98); pt(P, 1, -.8, 'hOcre', .98); } else if (i === 1) { boule(P, 0, 0, 2.4, 2.3, 'cloth', { bias: .1 }); P.begin().lock(0, -2, 2.6, -1.6, 1.8, .4).commit('hMousse', {}); } else { P.begin().ball(0, 0, 2.6, 2.6).commit('gold', {}); pt(P, 0, 0, 'ink', .1); } }); }
      // le visage
      const vx = hd[0] + 1, vy = hd[1] - 1.4, G2 = { h: ['G', .97], g: ['G', .6] }, oe = PUPILLES[p.oeil] || PUPILLES.open, met = (r, x, y, fl) => { const w = r[0].length, l = fl ? r.map((s) => [...s].reverse().join('')) : r; poser(P, l, x - w / 2, y - r.length / 2, G2); }; met(oe, vx - 3.4, vy, false); met(oe, vx + 5, vy, p.oeil === 'angry' || p.oeil === 'sad'); const bo = LUNES[p.bouche] || (go > .3 ? LUNES.grin : LUNES['']); met(bo, vx + 1, vy + 6);
      // la serviette, nouée derrière
      const nq = T(-7, -27.4); for (const [x, y, c] of [[-6.4, -3.4, 1], [-6, 2.6, -1]]) P.begin().lock(nq[0], nq[1], x - p.v * 3, y + sin(f + c) * .6, 4, c).commit('shirt', { bias: -.1, tex: (u, v) => ((floor(u / E / 2) + floor(v / E / 2)) & 1 ? -.2 : 0) });
      P.use(C); lisse(P, [[-7.6, -28], [0, -25.6], [8.4, -28], [7.4, -24], [2.6 + .4 * sin(f), -14.4], [.4, -13.6], [-4.4, -20]], 'shirt', { shadow: [0, 1, .2] }, 1.6, .4, 3); const sv = P.order; { const w = P.w; for (let i = 0; i < P.mat.length; i++) if (P.ord[i] === sv) { const [u, v] = [((i % w) - P.ox) / E - p.x, (floor(i / w) - P.oy) / E - p.y]; if (((floor(u / 2) + floor(v / 2)) & 1) && !(P.flag[i] & DETAIL)) { P.mat[i] = RIG.BY.cloth.id; } } } P.use(null);
      RC.plaque(P, g, [T(-7, -23), T(0, -21), T(7.6, -23), T(9.6, -16), T(6, -9), T(-4.6, -9), T(-8.6, -16)], { bv: 3, cv: .7, filet: [T(-4, -19), T(1, -12), T(6, -19)] });
      if (g.casque >= 0) RC.coiffe(P, g, p, hd[0] - .4, hd[1] - .6, 10, p.tilt);
      // le bras de l'arme
      const e = T(8, -22.4), h = [e[0] + 11 + p.hx, e[1] + 5.6 + p.hy]; p.wa = arme(P, g, h[0], h[1], p.wa, { seconde: [h2[0], h2[1], p.wb] }); ids.length = 0; const m = [lerp(e[0], h[0], .5), lerp(e[1], h[1], .5) + 2.4]; P.begin(1).limb(e[0], e[1], 3.4, m[0], m[1], 2.9).limb(m[0], m[1], 2.9, h[0], h[1], 2.9).ball(h[0], h[1], 3.5); nuit(); ciel(); epaule(P, g, ...T(-8, -23), 3.8, -.6, .8);
      return { hand: h, wa: p.wa, head: [hd[0], hd[1] - 2], eye: [vx, vy], mouth: [vx + 1, vy + 6], chest: T(0, -16), light: [...T(0, -20), '#bcbaf2', 22, .4] };
    },
  });
});
