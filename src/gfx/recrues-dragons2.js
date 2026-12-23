/* recrues-dragons2.js : les dragons des merveilles. Dix dragons, dix corps : une espèce chacun (« fee-… »), dessinée pour lui seul, au trait fin (k 1,5 et plus).
   Dans l'ordre : le dragon-roi du palais sous la mer, le dragon ailé des pluies, la Vouivre, le dragon rouge des collines, le dragon de lune et de nacre, le dragon de vitrail,
   le dragon-cerisier, le dragon-lanterne, le dragon d'encre et de papier, le cerf-dragon.
   Les outils communs viennent d'abord : le corps long et ses écailles, la crinière, les bois, les moustaches, les pattes, la tête d'Orient, les souffles. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { RC, xf, mul, ap, chain, spline, clamp, lerp, smooth, hash2, noise, scaleOf, BY, EMIT, LINE, DETAIL, NOLINE } = RIG, { K } = RIG.CLIPS, { dans } = RC, { sin, cos, abs, PI, sqrt, max, min, floor, round, hypot, atan2, asin } = Math, TAU = PI * 2;

  /* ================= OUTILS ================= */
  /* repère du corps : il penche et s'écrase autour du point (0, −h) */
  const corps = (p, h = 10, q = 1) => mul(xf(p.x, p.y - h, p.lean * q, 1 / sqrt(p.s), p.s), xf(0, h));
  const lisse = (P, l, m, o = {}, b = 2, c = .4, d = 4) => P.begin(o.k || 0).poly(spline(l, true, d), { bevel: b, curve: c }).commit(m, o), franc = (P, l, m, o = {}, b = 1, c = 0) => P.begin().poly(l, { bevel: b, curve: c }).commit(m, o), boule = (P, x, y, rx, ry, m, o = {}) => P.begin().ball(x, y, rx, ry, o.r || 0).commit(m, o), meche = (P, x, y, dx, dy, w, b, m, o = {}) => P.begin().lock(x, y, dx, dy, w, b).commit(m, o);
  const arc = (x, y, rx, ry, a = 0, b = TAU, n = 16) => { const l = []; for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n; l.push([x + cos(u) * rx, y + sin(u) * ry]); } return l; };
  /* un boudin le long d'une ligne : r(u) son rayon */
  const corde = (P, l, r, m, o = {}) => { P.begin(o.k || 0); const n = l.length - 1; for (let i = 0; i < n; i++) P.limb(l[i][0], l[i][1], r(i / n), l[i + 1][0], l[i + 1][1], r((i + 1) / n)); return P.commit(m, o); };
  /* un point de lumière, un fil : sans contour autour */
  const point = (P, x, y, m, t, n = 1) => { const q = ap(P.T, x, y), X = floor(q[0]), Y = floor(q[1]); for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const u = X + a, v = Y + b; if (u < 0 || v < 0 || u >= P.w || v >= P.h) continue; P._dot(u, v, m, t); P.flag[v * P.w + u] |= m === 'G' ? NOLINE | EMIT : NOLINE; } };
  function fil(P, l, m, t) { const q = [], d = P._dot; P._dot = function (x, y, ...a) { d.call(this, x, y, ...a); if (x >= 0 && y >= 0 && x < this.w && y < this.h) q.push(y * this.w + x); return this; }; P.path(l, m, t); P._dot = d; for (const i of q) P.flag[i] |= m === 'G' ? NOLINE | EMIT : NOLINE; }
  /* une étincelle à quatre branches */
  const eclat = (P, x, y, m, t, g = 1) => { const q = ap(P.T, x, y), X = floor(q[0]), Y = floor(q[1]), z = (a, b, n) => { if (a < 0 || b < 0 || a >= P.w || b >= P.h) return; P._dot(a, b, m, n); P.flag[b * P.w + a] |= NOLINE; }; z(X, Y, .98); for (let i = 1; i <= g; i++) for (const [a, b] of [[i, 0], [-i, 0], [0, i], [0, -i]]) z(X + a, Y + b, t - i * .12); };
  /* la forme en cours, semée de points sans contour ; d(x, y) : densité, dans le repère du personnage ; dessus : passe aussi devant ce qui est dessiné */
  const SEMIS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function voile(P, m, ton, d, dessus) { const E = scaleOf(P.B); for (let y = max(0, P.y0); y <= min(P.h - 1, P.y1); y++) for (let x = max(0, P.x0); x <= min(P.w - 1, P.x1); x++) { const i = y * P.w + x; if (!P._in(i) || (P.mat[i] && !dessus)) continue; const k = typeof d === 'function' ? d((x + .5 - P.ox) / E, (y + .5 - P.oy) / E) : d; if ((SEMIS[(y & 3) * 4 + (x & 3)] + .5) / 16 > k) continue; P._dot(x, y, m, ton); P.flag[i] |= NOLINE; } return P; }
  /* l'arme tenue ; endormi, on la couche par terre au lieu de la planter dans le sol */
  let RED = 1; // la réduction de l'espèce en cours ; l'arme, elle, ne rétrécit presque pas
  /* une espèce dessinée un peu trop grand, ramenée à sa taille finale : q s'applique à tout le dessin, et aux repères qu'il rend */
  function espece(id, q, d) {
    const F = d.fight, r = (v) => round(v * q); d.fight = Object.assign({}, F, { front: r(F.front), hit: F.hit.map(r), shadow: F.shadow.map(r) });
    RC.espece(id, Object.assign({}, d, { dessin(P, p, g, o) { const B = P.B; P.B = mul(B, xf(0, 0, 0, q)); P.T = P.B; RED = q; p.x /= q; p.y /= q; let m; try { m = d.dessin(P, p, g, o); } finally { P.B = B; P.T = B; RED = 1; p.x *= q; p.y *= q; } for (const n in m) if (Array.isArray(m[n])) m[n] = m[n].map((v, j) => (j < 2 ? v * q : v)); m.k = .96; return m; } }));
  }
  function arme(P, g, x, y, a, o = {}) { o = Object.assign({}, o, { k: (o.k || 1) * .96 / RED }); const L = g.arme >= 0 ? RIG.ficheArme(g).L * (o.k || 1) : 0; if (L && a > 0 && a < PI / 2 && y + sin(a) * L > -1) a = asin(clamp((-1 - y) / L, -.3, 1)); RC.arme(P, g, x, y, a, o); return a; }
  /* l'épaule forgée et son ornement */
  function epaule(P, g, x, y, r = 3.4, a = -.5, k = .8) { if (!(g.armure >= 0)) return; boule(P, x, y, r, r * .84, RC.metal(g), { shadow: [1, 1, .2] }); P.sillon([[x - r * .7, y + r * .3], [x, y + r * .56], [x + r * .7, y + r * .3]], .4, .2, [P.order]); RC.ornement(P, g, x - .2, y - r * .5, a, k); }
  /* respirer lentement : le repos d'un grand corps, en l'air ou au sol */
  const calme = (n, vol, plus) => RC.boucle(n, 9, (t, g) => { const b = sin(t * TAU), q = sin(t * TAU - .9); return Object.assign(vol ? { y: -vol * (1 + b) * .5, s: 1 + .012 * q, lean: .018 * q, hy: .8 * q, h2y: .8 * sin(t * TAU - 1.5), ty: .5 * q, tilt: .02 * b, v: .1 * b, oeil: RC.cligne(t) } : { s: 1 + .02 * b, hy: -.7 * q, h2y: -.6 * b, ty: -.5 * q, tilt: .02 * q, v: .07 * b, oeil: RC.cligne(t) }, plus && plus(t, g)); });

  /* --- le corps long ---
     courbe(points) → une ligne lisse avec ses longueurs ; sur(C, u) : [x, y, dx, dy] à la fraction u (0 : la queue, 1 : le cou) */
  const courbe = (pts, d = 6) => { const q = spline(pts, false, d), s = [0]; for (let i = 1; i < q.length; i++) s.push(s[i - 1] + hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); return { q, s, L: s[s.length - 1] || 1 }; };
  const sur = (C, u) => { const l = clamp(u, 0, 1) * C.L, { q, s } = C; let i = 1; while (i < s.length - 1 && s[i] < l) i++; const a = q[i - 1], b = q[i], d = s[i] - s[i - 1] || 1e-6, t = clamp((l - s[i - 1]) / d, 0, 1), n = hypot(b[0] - a[0], b[1] - a[1]) || 1e-6; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), (b[0] - a[0]) / n, (b[1] - a[1]) / n]; };
  /* un corps rond le long de la courbe C, de rayon ray(u). o : { a, b (le morceau à peindre), ventre (matière), vb(u) (où commence le ventre, de −1, le dos, à 1), dos (matière), vd, sens (−1 : le dos de l'autre côté),
     e (taille d'une écaille), rangs, plis (largeur d'une plaque du ventre), tex(u en unités, v, x, y), mue(u, v) → matière ou rien, suite (la partie que l'on prolonge, sans couture), bias, edge, shadow, g (force des écailles) } */
  function serpent(P, C, ray, m, o = {}) {
    const T = P.T, z = scaleOf(T), a = o.a || 0, b = o.b == null ? 1 : o.b, { q, s, L } = C, w = P.w, sens = o.sens || 1, VB = typeof o.vb === 'function' ? o.vb : () => (o.vb == null ? .34 : o.vb), VD = o.vd == null ? -.55 : o.vd, e = o.e || 2.5, R0 = o.rangs || 5, pl = o.plis || 2.6, gk = o.g == null ? 1 : o.g; P.begin();
    let A = ap(T, q[0][0], q[0][1]), r0 = ray(0) * z; for (let j = 1; j < q.length; j++) {
      const u0 = s[j - 1] / L, u1 = s[j] / L, B = ap(T, q[j][0], q[j][1]), r1 = ray(u1) * z; if (u1 >= a && u0 <= b) {
        const dx = B[0] - A[0], dy = B[1] - A[1], l2 = dx * dx + dy * dy || 1e-6, l = sqrt(l2), R = max(r0, r1), [x0, y0, x1, y1] = P._box(min(A[0], B[0]) - R, min(A[1], B[1]) - R, max(A[0], B[0]) + R, max(A[1], B[1]) + R);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + .5 - A[0], py = y + .5 - A[1], t = clamp((px * dx + py * dy) / l2, 0, 1), ex = px - dx * t, ey = py - dy * t, d = hypot(ex, ey), r = r0 + (r1 - r0) * t, sd = r - d; if (sd <= 0) continue; const i = y * w + x; if (P.gen[i] === P.g && P.S[i] >= sd) continue; P.gen[i] = P.g; P.S[i] = sd; P.X[i] = ex / r * .97; P.Y[i] = ey / r * .97; P.U[i] = s[j - 1] + t * (s[j] - s[j - 1]); P.V[i] = clamp(sens * (py * dx - px * dy) / l / r, -1, 1); }
      } A = B; r0 = r1;
    }
    let garde = null; if (o.suite) { garde = []; for (let y = max(0, P.y0); y <= min(P.h - 1, P.y1); y++) for (let x = max(0, P.x0); x <= min(w - 1, P.x1); x++) { const i = y * w + x; if (P.mat[i] && P.ord[i] === o.suite && !P._in(i)) garde.push(i, P.flag[i], P.tone[i]); } }
    const id = P.commit(m, { grain: false, bias: o.bias, edge: o.edge, shadow: o.suite ? null : o.shadow, tex: (x, y) => { const i = floor(y) * w + floor(x), u = P.U[i], v = P.V[i], f = u / L, vb = VB(f), r = ray(f) * z; let t = 0;
      if (o.tex) t += o.tex(u, v, x, y); if (v > vb) { const k = ((u / pl) % 1 + 1) % 1; return t + .07 + (r < 2.6 ? 0 : k < .24 ? -.2 : k > .8 ? .07 : 0) + (v - vb < 1.3 / r ? -.2 : 0); }
      if (v < VD && o.dos) return t; if (r < 3 || !gk) return t; const rg = r < 5.4 ? min(3, R0) : R0, W = (asin(v) / (PI / 2) + 1) * .5 * rg, k = floor(W), lv = W - k - .5, uu = u / e + (k & 1 ? .5 : 0) + lv * lv * 1.7, lu = ((uu % 1) + 1) % 1; return t + gk * (lu < .26 ? -.19 : lu < .56 ? .08 : 0) - (abs(lv) > .42 ? .07 * gk : 0); } });
    if (garde) for (let j = 0; j < garde.length; j += 3) { P.flag[garde[j]] = garde[j + 1]; P.tone[garde[j]] = garde[j + 2]; }
    const M = BY[o.ventre || m].id, D = o.dos && BY[o.dos].id; if (o.ventre || D || o.mue) for (let y = max(0, P.y0); y <= min(P.h - 1, P.y1); y++) for (let x = max(0, P.x0); x <= min(w - 1, P.x1); x++) { const i = y * w + x; if (!P._in(i) || P.ord[i] !== id) continue; const v = P.V[i], f = P.U[i] / L; if (o.ventre && v > VB(f)) P.mat[i] = M; else if (D && v < VD) P.mat[i] = D; else if (o.mue) { const n = o.mue(P.U[i], v); if (n) P.mat[i] = BY[n].id; } }
    return id;
  }
  /* des mèches plantées le long du dos, couchées vers la queue ; o : { a, b, n, l(t), w, ang (0 : collées au corps, 1 : dressées), cote (−1 : le ventre), k (raideur), cb } */
  function crins(P, C, ray, m, p, o = {}) { const f = p.ph * TAU, n = o.n || 12, A = o.a || 0, B = o.b == null ? 1 : o.b, sg = (o.cote || 1) * (o.sens || 1), W = o.w || 3; for (let i = 0; i < n; i++) { const t = (i + .5) / n, u = lerp(A, B, t), [x, y, dx, dy] = sur(C, u), nx = dy * sg, ny = -dx * sg, r = ray(u), h = hash2(i + (o.g || 0), 71), a = (o.ang == null ? .5 : o.ang) + .16 * (h - .5) + .12 * sin(f - t * 7) - p.v * .2, l = (typeof o.l === 'function' ? o.l(t) : o.l || 7) * (.82 + .36 * h), c = cos(a * PI / 2), z = sin(a * PI / 2), X = -dx * c + nx * z, Y = -dy * c + ny * z; meche(P, x + nx * r * .72, y + ny * r * .72, X * l, Y * l, W * (.86 + .3 * h), sg * (o.cb == null ? -1.2 : o.cb), m, { edge: 1, bias: (o.bias || 0) + (i & 1 ? .05 : -.05) }); } }

  /* --- pattes ---
     serre : une patte griffue fermée sur un manche (origine dans la paume, a : la direction de l'avant-bras) ; pied : posée au sol, l'origine au talon */
  function serre(P, x, y, a, k, m, o = {}) { const og = o.og || 'fang', b = o.bias || 0; dans(P, xf(x, y, a, k), () => { P.begin(.7).ball(-.4, 0, 2.3, 2).ball(.8, -.4, 1.9, 1.7).commit(m, { bias: b, edge: 1 }); for (const [X, Y, d] of [[.7, -1.7, -.3], [1.8, -.3, .2], [1.2, 1.3, .7]]) { P.begin(.4).ball(X, Y, 1.05, .95).commit(m, { bias: b + .07, edge: 1 }); P.begin().lock(X + .4, Y + .2, cos(d + .7) * 2.9, sin(d + .7) * 2.9, 1.5, .8).commit(og, { edge: 1, bias: b }); } }); }
  function pied(P, x, y, k, m, o = {}) { const og = o.og || 'fang', b = o.bias || 0; dans(P, xf(x, y, o.a || 0, k), () => { meche(P, -1, -1.6, -2.4, 1.2, 1.4, .4, og, { edge: 1, bias: b - .08 }); P.begin(.8).ball(0, -1.9, 2.1, 1.8); for (const [X, Y] of [[3.2, -1.7], [4.2, -.9], [3, -.6]]) P.limb(.4, -1.7, 1.2, X, Y, .85); P.commit(m, { bias: b }); P.sillon([[1.6, -2.2], [3.6, -1.5]], .3, .16, [P.order]); for (const [X, Y] of [[3.6, -2], [4.7, -1], [3.4, -.7]]) meche(P, X, Y, 2.4, 1 - (Y + 1) * .4, 1.3, .5, og, { edge: 1, bias: b }); }); }
  /* une patte de long dragon : l'épaule, le coude, la touffe au coude, l'avant-bras */
  function patte(P, m, s, h, r, o = {}) { const k = RC.bras(P, m, s, h, r, { sens: o.sens || 1, main: 0, bias: o.bias, l: o.l }); if (o.crin) for (const [a, l] of [[-.5, 6], [.1, 5]]) { const d = atan2(k.y - s[1], k.x - s[0]) + a * (o.sens || 1); meche(P, k.x, k.y, cos(d) * l - (o.v || 0) * 3, sin(d) * l, 2.6, .8, o.crin, { edge: 1, bias: (o.bias || 0) + .04 }); } return atan2(h[1] - k.y, h[0] - k.x); }

  /* --- la tête ---
     moustache : un fil souple qui s'amincit ; ramure : des bois, dessinés dans le repère de leur racine, vers le haut ; regard : une fente de lumière, posée au pixel */
  const moustache = (P, x, y, a, l, p, m, o = {}) => { const c = chain(x, y, a + p.v * (o.vk == null ? .5 : o.vk), l, o.n || 9, o.b == null ? -.9 : o.b, o.amp || .5, p.ph * TAU + (o.d || 0), o.o || 3.4); corde(P, c, (u) => lerp(o.r || .85, .28, u), m, { edge: 1, bias: o.bias, grain: false }); return c; };
  function ramure(P, m, k, o = {}) { const b = o.bias || 0, L = o.l || [[[0, 0], [-1.6, -4], [-4.6, -8], [-6, -13]], [[-1.4, -3.6], [1, -7], [1.6, -10]], [[-4.4, -7.6], [-8, -9.4], [-10, -12.6]]], r = o.r || 1.25; dans(P, xf(0, 0, o.a || 0, k), () => { L.forEach((l, i) => corde(P, spline(l, false, 4), (u) => lerp(i ? r * .8 : r, .4, u), m, { bias: b + (i ? .05 : 0), edge: i ? 1 : 2, shadow: i ? null : [0, 1, .2] })); if (o.fin) for (const l of L) o.fin(l[l.length - 1], l); }); }
  const YEUX = { open: ['kkkkk.', 'kghhkk', '.kggk.'], angry: ['kk....', 'kkkkk.', '.ghhkk', '..ggk.'], blink: ['kkkkk.', '.kkkkk'], closed: ['k....k', '.kkkk.'], happy: ['.kkkk.', 'k....k'], hurt: ['kk....', '.kkkk.', 'kk....'], sad: ['...kk.', '.kkkkk', 'kghhk.', '.kgk..'], wide: ['.kkkk.', 'kghhgk', 'kghhgk', '.kkkk.'] }, PETITS = { open: ['kkk', 'ghk'], blink: ['kkk'], closed: ['k.k', '.k.'], happy: ['.k.', 'k.k'], hurt: ['kk.', '.kk'] };
  function regard(P, x, y, etat, o = {}) { const E = P.echelle(), petit = E < 1.25, r = petit ? PETITS[etat] || PETITS.open : YEUX[etat] || YEUX.open, n = petit ? 1 : max(1, round(E / 1.62)), l = r[0].length / 2 / E * n, h = r.length / 2 / E * n; P.begin().ball(x + .2, y, l + 1.2, h + 1).shade(-.2); const c = o.c || ['G', .72]; P.stamp(RIG.agrandir(r, n), x - l, y - h, { k: ['ink', .1], g: [c[0], c[1], { emit: 1 }], h: [c[0], .97, { emit: 1 }] }); }
  const ouverture = (p, r = .1) => ({ yell: .52, talk: .28, grin: .18, sad: .06 }[p.bouche] || r) + .12 * p.fx;
  /* la tête d'un long dragon d'Orient, de profil. Origine au centre du crâne, le museau vers +x. o : { A, B (dessous), M (crinière), S (sourcil), corne(loin), bec: ouverture au repos, barbe, oreille, crocs, yeux, nez } */
  function teteOrient(P, p, o) {
    const f = p.ph * TAU, v = p.v, q = ouverture(p, o.bec), A = o.A || 'A', B = o.B || 'B', M = o.M || 'C', S = o.S || 'gold';
    if (o.corne) dans(P, xf(-1.6, -6.4), () => o.corne(true)); // la ramure du fond
    // la crinière, derrière : trois rangs qui flottent
    if (o.crin !== 0) for (const [x, y, a, l, w, b] of [[-3, -5, 2.72, 13, 5, -.1], [-5, -2, 2.95, 15, 5.4, 0], [-5, 1.6, 3.22, 14, 5, .06], [-4, 4, 3.6, 11, 4.4, -.04], [-1.6, 5.4, 3.96, 8, 3.6, .05]]) { const d = a + .12 * sin(f + x + y) + v * .3; meche(P, x, y, cos(d) * l * (o.crin || 1), -sin(d) * l * (o.crin || 1) * -1, w, 1.4 * sin(f * 1 + y), M, { edge: 1, bias: b }); }
    // la mâchoire, la gueule
    dans(P, xf(-2.4, 2.2, q), () => { if (o.barbe !== 0) for (const [x, y, dx, dy, w] of [[11, 2.2, -2, 7, 2.6], [8, 3, -3.4, 8.4, 3], [4.6, 3.4, -4.6, 7, 3]]) meche(P, x, y, dx - v * 4 + .6 * sin(f + x), dy * (o.barbe || 1), w, .9, M, { edge: 1, bias: .02 }); lisse(P, [[-3, -.6], [3, -.2], [8, .2], [12, -.6], [13.4, .8], [11.6, 2.6], [6, 3.6], [0, 4], [-3.4, 2.6]], B, { bias: -.02 }, 1.8, .4); if (q > .14) { franc(P, [[0, -.8], [12, -.7], [11, .5], [1, .8]], 'maw', { edge: 0, bias: -.1 }, 0); lisse(P, [[2, .2], [7, -1.2], [11, -.8], [8, .6]], 'maw', { edge: 0, bias: .3 }, .8, .3); } if (o.crocs !== 0) { meche(P, 11, -.2, .7, -2.8, 1.3, .3, 'fang', { edge: 1 }); meche(P, 7.6, 0, .3, -1.6, 1, 0, 'fang', { edge: 0 }); } });
    if (q > .14) { P.begin().poly([[-1, 1.4], [11, .6], [10, 2 + q * 8], [0, 3.4 + q * 2]], { bevel: 0 }); for (let y = max(0, P.y0); y <= min(P.h - 1, P.y1); y++) for (let x = max(0, P.x0); x <= min(P.w - 1, P.x1); x++) { const i = y * P.w + x; if (P._in(i) && !P.mat[i]) { P._dot(x, y, 'maw', .12); } } }
    // l'oreille, puis le crâne, l'arête du nez, le mufle relevé
    const cr = lisse(P, o.crane || [[-6.4, 3.4], [-7.6, -1.4], [-5.8, -5.8], [-1.6, -7.8], [2.4, -6.8], [5.4, -4], [8.4, -3.6], [10.4, -5.4], [13, -5.2], [14.8, -2.8], [14.6, -.4], [12.6, 1], [9.4, .7], [6.6, 1.5], [3.4, 1.4], [.6, 2.6], [-2.6, 4.6]], A, { shadow: [0, 1, .24], bias: .04 }, 3, .5); const id = [cr];
    P.bosse(1.4, -5.2, 3.4, 2, .3, id, .3); P.bosse(-3, .8, 3.4, 3, .26, id); P.bosse(12.4, -3.2, 2.4, 1.9, .26, id); P.sillon([[5.4, -2.4], [8, -1.8], [10.6, -2.6]], .5, .2, id); P.sillon([[-1.4, 2.8], [2.4, .8], [6.4, .5], [10, -.2], [13.6, .1]], .4, .16, id); P.sillon([[-5.6, -3.6], [-3.4, -1.6], [-3, 1]], .5, .16, id);
    // les babines claires, les crocs
    if (o.crocs !== 0) for (const [x, y, l, w] of [[12.2, .4, 3.6, 1.6], [8.4, .6, 1.9, 1.1], [5.4, 1.1, 1.7, 1.1], [3, 1.4, 1.4, 1]]) meche(P, x, y, -.3, l, w, -.3, 'fang', { edge: x > 12 ? 1 : 0 });
    boule(P, 12.8, -3.5, .95, .7, 'ink', { edge: 0, bias: -.1 }); P.dot(12, -4.7, A, .92); P.dot(12.7, -4.8, A, .92);
    if (o.oreille !== 0) { meche(P, -4.6, -4.4, -7 - v * 2, -2.4 + .5 * sin(f + 1), 3.6, -1.2, A, { edge: 1, bias: .06 }); meche(P, -5.4, -4.6, -4.4 - v * 2, -1.5 + .5 * sin(f + 1), 1.5, -.8, B, { edge: 0, bias: -.06 }); }
    // la joue : une collerette courte
    for (const [x, y, a, l] of [[-3.6, 3.4, 2.5, 5.6], [-4.8, 1.2, 2.9, 6.4], [-4.6, -1.4, 3.24, 6]]) meche(P, x, y, cos(a) * l - v, sin(a) * l * (y > 0 ? 1 : .6), 2.7, .7, M, { edge: 1, bias: .1 });
    regard(P, 3.2, -2.9, p.oeil, { c: o.yeux });
    const so = p.oeil === 'angry' ? 1 : p.oeil === 'sad' || p.oeil === 'wide' || p.oeil === 'hurt' ? -1.2 : 0; meche(P, 6, -4.6 + so, -9.4 - v, -3.6 - so * 1.2 + .3 * sin(f), 3.2, 1.6, S, { edge: 1, bias: .08 }); meche(P, 4.4, -5 + so * .6, -6 - v, -4.6, 2.2, 1.2, S, { edge: 1, bias: -.02 });
    if (o.corne) dans(P, xf(-2.6, -6.2), () => o.corne(false));
  }

  /* --- le souffle --- de la gueule vers l'avant, tant que p.fx dure. genre : eau petale lumiere encre feu bulle ; g : la portée */
  function souffle(P, p, x, y, genre, g = 40, m = 'G', m2 = 'C') {
    const e = p.fx; if (e < .12) return; const n = genre === 'petale' ? 26 : 22, f = p.ph * TAU;
    if (genre === 'lumiere' || genre === 'eau') { const l = g * e, w = genre === 'eau' ? 6.4 : 9; P.begin().poly([[x, y - .8], [x + l * .5, y - w * .42 * e], [x + l, y - w * e + 2 * sin(f * 3)], [x + l * 1.06, y + 1], [x + l, y + w * e], [x + l * .5, y + w * .5 * e], [x, y + .8]], { bevel: 0 }); voile(P, m, .52, (X, Y) => (.62 - .5 * clamp((X - x) / l, 0, 1)) * (noise(X * .5 - p.ph * 12, Y * .8 + 40) > .4 ? 1 : .4), true); P.begin().poly([[x, y - .5], [x + l * .66, y - w * .2], [x + l * .74, y], [x + l * .66, y + w * .2], [x, y + .5]], { bevel: 0 }); voile(P, m, .9, (X) => .9 - .8 * clamp((X - x) / l, 0, 1), true); }
    if (genre === 'feu') for (const [q, w, t, b] of [[1, 7, .34, 0], [.74, 4.6, .62, 1], [.46, 2.4, .92, 2]]) { const l = g * e * q, h = [], d = []; for (let i = 0; i <= 8; i++) { const u = i / 8, z = w * e * sin(PI * Math.pow(u, 1.5) * .92 + .1) * (1 + .3 * sin(u * 11 - f * 4 + b)); h.push([x + l * u, y - z - 3 * u * u]); d.unshift([x + l * u, y + z * .8 - 3 * u * u]); } P.begin().poly(spline(h, false, 3).concat([[x + l * 1.14, y - 4 + 2 * sin(f * 4)]], spline(d, false, 3)), { bevel: 0 }).commit(m, { edge: 0, glow: t, flag: NOLINE }); }
    for (let i = 0; i < n; i++) { const u = (p.ph * 2 + (i + .6 * hash2(i, 3)) / n) % 1, s = (hash2(i, 9) - .5) * 2, X = x + u * g * (e * .7 + .4), Y = y + s * (2 + 9 * u) + (genre === 'petale' ? 2.4 * sin(u * 9 + i) + u * 4 : genre === 'eau' ? u * u * 7 : 0), t = 1 - u * .7;
      if (genre === 'petale') { const c = i % 3 ? m2 : m; point(P, X, Y, c, .9 - .3 * u, 2); if (i & 1) point(P, X + .7, Y - .5, c, .66); } else if (genre === 'eau') { point(P, X, Y, m, .5 + .45 * t, i & 1 ? 2 : 1); if (i % 4 === 0) fil(P, [[X - 2.4, Y - s * .6], [X, Y]], m, .7); } else if (genre === 'encre') { const r = (.7 + 1.5 * hash2(i, 5)) * t; P.begin().ball(X, Y, r * 1.3, r); P.commit(m, { edge: 0, flag: NOLINE, bias: -.1 }); } else if (genre === 'feu') { if (u < .5 || i & 1) continue; const r = (.8 + 1.2 * hash2(i, 5)) * (1.4 - u); P.begin().ball(X, Y, r * 1.3, r).commit(m, { edge: 0, glow: .95 - .6 * u, flag: NOLINE }); } else if (i % 3 === 0) eclat(P, X, Y, m, .8, 1); else point(P, X, Y, m, .6 + .35 * t); }
  }

  /* ================= YINGLONG, LE DRAGON DES PLUIES =================
     Le seul de sa famille à avoir des ailes. Dressé sur son nuage, il bat une fois, et il pleut sur trois provinces ; du bout de la queue, il trace le lit des fleuves. */
  const INGENIEUX = [[-41, -19], [-37, -10], [-26, -5.4], [-10, -5], [3, -7.6], [6, -14.6], [-2, -20], [-9, -26.4], [-3, -33.6], [6, -33], [10.6, -38.4]];
  /* une aile de plumes, l'os en arche, les rémiges en éventail ; T : le repère de l'épaule ; b : le battement (−1 à 1) */
  function plumes(P, T, b, f, loin) {
    dans(P, T, () => {
      const o = b * .22, R = (x, y) => { const k = min(1, hypot(x, y) / 24), c = cos(o * k), s = sin(o * k); return [x * c - y * s, x * s + y * c]; }, A = spline([R(0, 0), R(-4, -9), R(-11, -17), R(-20, -21), R(-26, -18.6)], false, 6), n = A.length - 1, at = (u) => A[clamp(round(u * n), 0, n)], d = loin ? -.16 : 0;
      for (const [N, l0, l1, w, m, bi, a0, a1, u0] of [[13, 12, 23, 4.8, 'C', -.02, 1.5, 3.3, .1], [11, 8, 13, 4.2, 'D', -.02, 1.6, 3.2, .06], [10, 4.6, 6.4, 3.6, 'B', -.06, 1.7, 3.1, 0]]) for (let i = 0; i < N; i++) {
        const u = i / (N - 1), [x, y] = at(lerp(u0, 1, u)), a = lerp(a0, a1, Math.pow(u, 1.25)) + .04 * sin(f - u * 2.4) + o * u * 1.4, l = lerp(l0, l1, sin(min(1, u * 1.1) * PI * .5)) * (u > .92 ? .9 : 1), c = cos(a), s = sin(a), W = w * .5, pt = (t, e) => [x + c * l * t - s * W * e, y + s * l * t + c * W * e];
        const id = P.begin().poly([pt(0, .4), pt(.3, .95), pt(.82, 1), pt(.98, .5), pt(1.05, -.2), pt(.9, -.9), pt(.5, -1), pt(0, -.4)], { bevel: 1 }).commit(m, { edge: 1, bias: bi + d + (i & 1 ? .08 : -.03), shadow: [0, 1, .14] }); P.path([pt(.2, 0), pt(.94, 0)], m, loin ? .22 : bi + .84); if (m === 'C' && !loin) for (const t of [.6, .74]) P.sillon([pt(t - .07, .9), pt(t + .05, 0), pt(t - .07, -.9)], .4, .14, [id]);
      }
      corde(P, A, (u) => lerp(2.3, 1.1, u), 'A', { bias: d + .08, shadow: [0, 1, .24] }); for (let i = 0; i < 8; i++) { const [x, y] = at(i / 8 + .06), a = lerp(-1.9, -2.9, i / 7); meche(P, x, y, cos(a) * 3.4, sin(a) * 2.8, 2.4, .6, 'A', { edge: 1, bias: d + (i & 1 ? .1 : 0) }); } meche(P, A[n - 7][0], A[n - 7][1], 1, -4.4, 1.6, -.6, 'fang', { edge: 1, bias: d });
    });
  }
  /* un nuage enroulé, à la manière des vieilles soies : des bosses qui fondent, et leurs volutes */
  function nuee(P, p, l, m, o = {}) {
    const f = p.ph * TAU, X = o.x || 0, Y = o.y || 0, L = l.map(([x, y, r, s]) => [X + x + .6 * sin(f + x), Y + y + .35 * cos(f + x * 2), r, s]); P.begin(2.4); for (const [x, y, r] of L) P.ball(x, y, r * 1.5, r); const id = P.commit(m, { bias: o.bias || 0, edge: o.edge, shadow: [0, 1, .2], grain: false });
    for (const [x, y, r, s] of L) if (s) { const c = []; for (let i = 0; i <= 14; i++) { const a = -2.7 + i / 14 * 5.4, q = r * (.92 - i * .052); c.push([x + cos(a) * q * 1.3 * s, y + sin(a) * q]); } P.path(c, m, .14 + (o.bias || 0) * .4, { on: true }); P.path(c.slice(0, 8).map(([a, b]) => [a, b + .7]), m, .97 + (o.bias || 0), { on: true }); } return id;
  }
  RC.GRAINS['fee-yinglong'] = RC.grains('- - plume plume');
  espece('fee-yinglong', .86, {
    pen: [212, 132, 104, 104], allure: 'vole', haut: 4, fight: { front: 17, hit: [4, 32], reach: 28, shadow: [46, 7, -2], chips: ['#fadc70', '#3054ca'] },
    clips: { repos: calme(28, 3, (t) => ({ aile: sin(t * TAU) })) },
    dessin(P, p, g) {
      const f = p.ph * TAU, dort = p.dort, C0 = corps(p, 18), T = (x, y) => ap(C0, x, y), bat = p.aile != null ? p.aile : p.ma ? sin(p.m * TAU) * 1.5 : p.fx ? 1.3 * p.fx : sin(f) * .6, N = INGENIEUX.length - 1;
      const L = INGENIEUX.map(([x, y], i) => { const k = 1 - i / N; return T(x - p.v * 6 * k * k + 1.2 * sin(f - i * .8) * k, y + (.6 + 1.6 * k) * sin(f - i * .9) * k + (dort ? i * .7 : 0)); }), C = courbe(L), ray = (u) => (u < .55 ? lerp(.8, 4.8, Math.pow(u / .55, .8)) : u < .82 ? lerp(4.8, 5.6, (u - .55) / .27) : lerp(5.6, 3.8, (u - .82) / .18));
      const [cx, cy] = sur(C, .84), H = mul(xf(L[N][0] + 2.6 + p.tx * 1.2, L[N][1] - 2 + p.ty + (dort ? 4 : 0), p.tilt * 1.1 + p.lean * .4 + (dort ? .3 : 0)), xf(0, 0, 0, .94)), gu = ap(H, 13, 3), sol = min(0, p.y * .7), px = p.x * .5;
      // la pluie, sous les ailes
      for (let i = 0; i < 26; i++) { const u = (p.ph * 2 + hash2(i, 5)) % 1, x = -42 + 80 * hash2(i, 8), y = -38 + 40 * u + 6 * hash2(i, 2); fil(P, [[x - u * 2, y], [x - u * 2 - 1, y + 3]], 'G', .4 + .4 * hash2(i, 4)); }
      plumes(P, mul(xf(cx + 4, cy - 4), xf(0, 0, .1 + p.lean, -.94, .9)), bat, f + .4, true); P.derriere = P.order;
      nuee(P, p, [[-25, -2.4, 2.6, 0], [-17, -4.4, 3.6, 1], [-7, -5.4, 4.4, 0], [3, -5.6, 4.6, -1], [12, -4.4, 4, 0], [20, -2.8, 2.8, -1]], 'vapeur', { x: px, y: sol, bias: -.12 });
      // la queue et sa plume de feu
      { const [x, y, dx, dy] = sur(C, 0); for (const [a, l] of [[-.8, 7], [-.3, 10], [.14, 10], [.6, 7]]) { const d = atan2(-dy, -dx) + a + .16 * sin(f + a * 3); meche(P, x, y, cos(d) * l, sin(d) * l, 3, 1.2 * a, 'D', { edge: 1, bias: a * .1 }); } }
      const pas = RC.pas(p, 0, 2, 3, 2), ja = (u, x, b) => { const s = sur(C, u), e = [px + x + pas[0] * (b ? -1 : 1), -2 + sol]; const a = patte(P, 'A', [s[0], s[1] + 1], [e[0], e[1] - 2], 2, { sens: -1, bias: b, crin: 'D', l: 5.6, v: p.v }); pied(P, e[0], e[1], .92, 'A', { bias: b }); return a; };
      crins(P, C, ray, 'D', p, { a: .04, b: .94, n: 26, l: (t) => 4 + 3 * sin(t * PI) + 3 * t, w: 2.8, ang: .46 });
      serpent(P, C, ray, 'A', { b: .5, ventre: 'B', vb: .42, e: 2.4 });
      const e2 = sur(C, .86), h2 = [e2[0] + 6 + p.h2x, e2[1] + 12 + p.h2y]; ja(.6, 8, -.14); const a2 = patte(P, 'A', [e2[0] + 1, e2[1] + 2], h2, 1.9, { sens: -1, bias: -.12, crin: 'D', l: 6 });
      serpent(P, C, ray, 'A', { a: .46, ventre: 'B', vb: (u) => lerp(.42, .1, smooth(.5, .86, u)), e: 2.4, suite: 0, shadow: [0, 1, .24] });
      if (g.famille === 'jumelles' && g.arme >= 0) dans(P, xf(h2[0], h2[1], p.wb, .95), () => dans(P, xf(0, 0, 0, .96 / RED), () => RIG.armer(P, g, null, 1))); serre(P, h2[0], h2[1], a2, .84, 'A', { bias: -.06 });
      ja(.62, -7, .02);
      // l'armure : un poitrail le long du cou
      if (g.armure >= 0) { const q = (u, v) => { const [x, y, dx, dy] = sur(C, u), r = ray(u) * 1.04; return [x - dy * v * r, y + dx * v * r]; }; RC.plaque(P, g, [q(.75, -.5), q(.8, -.8), q(.87, -.7), q(.93, -.2), q(.92, .7), q(.86, 1.02), q(.8, 1), q(.75, .5)], { bv: 2.4, cv: .7, filet: [q(.77, 0), q(.84, .7), q(.9, .2)] }); }
      nuee(P, p, [[-20, -.4, 2.2, 0], [-13, -1.4, 3.2, 1], [-5, -.8, 2.8, 0], [4, -1.6, 3.6, -1], [12, -.8, 2.8, 0], [19, -.2, 1.8, 0]], 'vapeur', { x: px, y: sol, bias: .1 });
      plumes(P, mul(xf(cx - 3, cy - 2.6), xf(0, 0, p.lean, .95)), bat, f, false);
      epaule(P, g, cx - 2, cy - 2, 3.4, -.5, .8);
      // l'arme, dans la patte de devant
      const e = sur(C, .87), h = [e[0] + 13 + p.hx, e[1] + 9.4 + p.hy]; p.wa = arme(P, g, h[0], h[1], p.wa, { k: 1 }); const a1 = patte(P, 'A', [e[0] + 1, e[1] + 2.4], h, 2.2, { sens: -1, crin: 'D', l: 7.4, v: p.v }); serre(P, h[0], h[1], a1, .96, 'A');
      // la tête
      P.use(H); teteOrient(P, p, { M: 'D', S: 'gold', corne: (loin) => ramure(P, 'fang', .84, { a: loin ? .3 : -.04, bias: loin ? -.2 : -.04 }) }); moustache(P, 12.4, -.6, .5, 22, p, 'gold', { b: 1.9, d: 1 }); moustache(P, 13.4, -.8, -.4, 18, p, 'gold', { b: 2.6, d: 2, bias: .06 }); RC.port(P, g, p, -.6, -2.2, 6.2, -.1); P.use(null);
      souffle(P, p, gu[0], gu[1], 'eau', 44);
      return { hand: h, wa: p.wa, head: ap(H, 0, -3), eye: ap(H, 3, -3), mouth: ap(H, 12, 2), chest: [cx, cy], light: [cx, cy - 8, '#48acfc', 40, .4] };
    },
  });

  /* ================= RYUJIN, LE DRAGON-ROI DU PALAIS SOUS LA MER =================
     Une robe de cour où nagent des vagues, une ramure de corail, une nageoire de cérémonie qui le précède de dos. Dans sa paume, le joyau du flux ; à l'épaule, celui du reflux. */
  const manche = (P, s, h, l, m, md, b, f, v) => { const x0 = s[0], y0 = s[1], x1 = h[0], y1 = h[1], dx = x1 - x0, dy = y1 - y0, n = hypot(dx, dy) || 1, id = []; const t = (u, d) => [x0 + dx * u - dy / n * 0, y0 + dy * u + d], w = .6 * sin(f) - v * 3; franc(P, [t(.86, -1.6), t(1, 1), [x1 + w, y1 + l], [x1 - dx / n * 4 + w, y1 + l * .92]], 'ink', { edge: 1, bias: .02 }, 0);
    id.push(lisse(P, [[x0 - 2, y0 - 2.6], [x0 + dx * .4, y0 + dy * .4 - 3.6], [x1 - 1, y1 - 2.6], [x1 + .2, y1 + .6], [x1 - 1 + w, y1 + l * .6], [x1 - 1.6 + w, y1 + l], [x1 - dx * .3 + w, y1 + l * .94], [x0 + dx * .4, y0 + dy * .4 + 7], [x0 - 3, y0 + 5]], m, { bias: b, shadow: [1, 1, .22] }, 2.6, .5)); P.pli([[x0 + dx * .3, y0 + dy * .3], [x0 + dx * .55, y1 + l * .3], [x1 - dx * .2 + w, y1 + l * .8]], 1.6, .26, id); P.pli([[x0 + dx * .6, y0 + dy * .6], [x1 - 2, y1 + l * .5]], 1.3, .24, id);
    fil(P, [[x1 + .2, y1 + .4], [x1 - .6 + w, y1 + l * .6], [x1 - 1.4 + w, y1 + l - .4]], md, .72); P.path([[x1 - 1, y1 + .8], [x1 - 1.8 + w, y1 + l * .6], [x1 - 2.4 + w, y1 + l - .4]], md, .5, { on: true }); };
  RC.GRAINS['fee-ryujin'] = RC.grains('- lin tissu -');
  espece('fee-ryujin', .88, {
    pen: [214, 138, 100, 112], allure: 'pas', fight: { front: 14, hit: [3, 32], reach: 28, shadow: [40, 7, 0], chips: ['#4ccca8', '#f58a5a'] },
    clips: { repos: calme(28, 0) },
    dessin(P, p, g) {
      const f = p.ph * TAU, v = p.v, dort = p.dort, C = corps(p, 14), T = (x, y) => ap(C, x, y), marche = p.ma * sin(p.m * TAU), H = mul(C, xf(6 + p.tx, -47 + p.ty + (dort ? 2 : 0), p.tilt + (dort ? .12 : 0), .94)), gu = ap(H, 13, 3);
      // la nageoire de cérémonie : trois voiles, des arêtes claires, un bord de corail
      const O = T(-7, -13), lobe = (a0, a1, r, n, m, b, k, t0) => { const pt = (u, q) => { const a = lerp(a0, a1, u), R = r * (.84 + .16 * sin(u * PI)) * (q || 1), s = sin(f - q * 2.4 - u * 3) * 1.6 * q * q; return [O[0] + cos(a) * R - v * 9 * q * q + s * .7, O[1] + sin(a) * R + s]; }, bord = []; for (let i = 0; i <= n * 4; i++) { const u = i / n / 4; bord.push(pt(u, 1 - .1 * (.5 + .5 * cos(i / 4 * TAU)) * k + (i % 4 === 2 ? .05 : 0))); } const id = P.begin().poly([O].concat(spline([O, pt(0, .5)], false, 2), bord, [pt(1, .5)]), { bevel: 1.4 }).commit(m, { bias: b, edge: t0 ? 1 : 2, shadow: [0, 1, .16], grain: false }); for (let i = 1; i < n * 2; i++) { const l = []; for (let j = 2; j <= 9; j++) l.push(pt(i / n / 2, j / 9.4)); if (i & 1) { P.path(l, m, .9 + b, { on: true }); if (!t0) { const e = pt(i / n / 2, .985); point(P, e[0], e[1], 'G', .8 + .15 * sin(f + i), 2); fil(P, [pt(i / n / 2, .74), pt(i / n / 2, .93)], 'G', .4 + .2 * sin(f + i)); } } else P.sillon(l, .5, .2, [id]); } return id; };
      for (const [a0, a1, r, b] of [[2.3, 3.5, 30, .02], [3.2, 4.5, 38, .12]]) { lobe(a0, a1, r, 6, 'D', b, 1, 0); lobe(a0 + .05, a1 - .05, r * .84, 5, 'C', b + .04, .8, 1); lobe(a0 + .12, a1 - .12, r * .56, 4, 'A', b, .6, 1); } 
      for (let i = 0; i < 7; i++) { const u = (p.ph + i / 7) % 1, x = -34 + 62 * hash2(i, 4) + 2 * sin(u * 7 + i), y = -8 - 46 * u, r = .9 + 1.1 * hash2(i, 6); P.path(arc(x, y, r, r, 0, TAU, 8), 'B', .7, { on: false }); point(P, x - r * .4, y - r * .5, 'G', .95); }
      P.use(C); const s1 = [6, -35], s2 = [-3, -35];
      // la main du joyau : elle le tient sans le toucher
      const h2 = [24 + p.h2x, -31 + p.h2y + (dort ? 5 : 0)], h1 = [14 + p.hx, -23 + p.hy], loin = g.famille === 'jumelles' && g.arme >= 0;
      manche(P, s1, [h2[0] - 1.4, h2[1] + 1], 11, 'C', 'gold', 0, f + 1, v); if (loin) dans(P, xf(h2[0], h2[1], p.wb), () => dans(P, xf(0, 0, 0, .96 / RED), () => RIG.armer(P, g, null))); serre(P, h2[0], h2[1], -.5, .9, 'A', { bias: -.08 });
      // la robe : la traîne, le dessous, le dessus qui s'ouvre
      const bas = (x) => [x - v * 5 * (x < 0 ? 1.3 : .5) + marche * 1.6, .4 * sin(f + x)], tr = (l, m, o, b) => lisse(P, l, m, o, b, .5), traine = tr([[-6, -34], [-10, -22], [-14, -10], [-22 - v * 8, -2.4], [-26 - v * 9, 0], [-10, 0], [6, 0], [2, -30]], 'C', { bias: -.02 }, 3);
      const des = tr([[-5, -36], [-7, -20], [-9, -6], bas(-11), [0, .4], [11, .2], bas(14), [12, -10], [8, -24], [7, -36]], 'B', { shadow: [0, 1, .2], bias: .06 }, 3); for (const x of [-3, 1.4, 5.4, 9]) P.pli([[x * .6, -22], [x, -10], [x * 1.3, 0]], 1.4, .24, [des], 2);
      const pan = tr([[-6.4, -37], [-9.6, -24], [-13, -8], bas(-16), [-6, .3], [-2.4, 0], [-1, -14], [1, -26], [4.6, -36.6], [0, -38.6]], 'C', { shadow: [1, 1, .24], bias: .1 }, 3), pan2 = tr([[4, -37.4], [8.4, -36.6], [10, -26], [14, -10], bas(18), [11, .3], [9.6, -10], [7, -20], [4.4, -28]], 'C', { shadow: [-1, 1, .2], bias: .08 }, 2.6);
      for (const l of [[[-6, -30], [-8, -14], [-11, 0]], [[-3, -28], [-5, -12], [-6.4, 0]]]) P.pli(l, 1.5, .26, [pan], 2.2); P.pli([[8, -30], [11, -14], [14, 0]], 1.3, .24, [pan2], 1.8);
      // la mer, brodée au bas : des écailles d'eau, rang sur rang, qui montent un peu
      { const E = P.w, zo = scaleOf(P.T), al = BY.A.id, cl = BY.C.id; for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) { const i = y * E + x; if (P.mat[i] !== cl || (P.ord[i] !== pan && P.ord[i] !== pan2 && P.ord[i] !== traine) || (P.flag[i] & (LINE | DETAIL))) continue; const Y = (P.oy - y) / zo, X = (x - P.ox) / zo; if (Y > 13.4 + 1.6 * sin(X * .5 + f)) continue; const ry = Y / 3, k = floor(ry), xx = X / 5.8 + (k & 1 ? .5 : 0), dx = (xx - floor(xx) - .5) * 5.8, dy = (ry - k) * 3, d = hypot(dx * .94, dy + .1); if (d > 2.1 && d < 2.8) { P.mat[i] = BY.G.id; P.flag[i] |= EMIT; P.tone[i] = .34 + .3 * (1 - Y / 14) + .12 * sin(f * 2 + X * .4); } else if (d <= 2.1) { P.mat[i] = al; P.tone[i] -= .02 + (d < .8 ? .12 : 0); } else P.tone[i] -= .12; } }
      for (const l of [[[4.6, -36.6], [1, -26], [-1, -14], [-2.4, -.6]], [[4.6, -28], [7, -20], [9.6, -10], [11, -.4]]]) { P.path(l, 'gold', .8, { on: true }); P.path(l.map(([x, y]) => [x + (l[0][0] === 4.6 && l[0][1] < -30 ? -.8 : .8), y]), 'gold', .5, { on: true }); }
      // la ceinture, son nœud, ses bouts qui traînent
      lisse(P, [[-8.4, -24], [0, -22], [9.4, -23.4], [9.8, -19.4], [0, -17.6], [-9, -19.6]], 'D', { shadow: [0, 1, .2] }, 1.8, .4); P.path([[-8.6, -21.8], [0, -19.8], [9.6, -21.4]], 'gold', .7, { on: true }); for (const [x, l, k] of [[3, 14, 0], [5.4, 11, 1]]) { const c = chain(x, -19, PI / 2 + .1 * k + v * .4, l, 6, .1, .22, f + k, 3); corde(P, c, (u) => 1.2 + .5 * u, 'D', { edge: 1, bias: .06 - k * .08 }); } boule(P, 4, -20, 2.4, 2.2, 'gold', { edge: 1, bias: .06 }); P.begin().ball(4, -20, 1.2, 1.1).commit('G', { glow: .75, edge: 1 });
      RC.plaque(P, g, [[-7, -36], [0, -38], [8, -36.4], [9.6, -30], [7, -25], [1, -23.4], [-5.6, -25], [-8, -30]], { bv: 3, cv: .7, filet: [[-4, -33], [1, -27], [6.6, -33]] });
      // le col croisé
      for (const [l, m, b] of [[[[6.6, -40], [8, -38], [3, -30], [1, -31.6]], 'B', .04], [[[-3, -40], [-1, -39.4], [4.4, -31], [2, -30]], 'B', .1]]) franc(P, l, m, { edge: 1, bias: b }, .8);
      // le bras de l'arme, sa manche
      P.use(null); const S2 = T(...s2), W = T(...h1); p.wa = arme(P, g, W[0], W[1], p.wa, { k: 1.05 }); serre(P, W[0], W[1], .1, 1, 'A'); P.use(C); manche(P, s2, [h1[0] - 2, h1[1]], 12, 'C', 'gold', .14, f, v);
      if (g.armure >= 0) { P.use(null); epaule(P, g, ...T(-3.4, -36), 4, -.5, .9); P.use(C); }
      // le cou, la tête, la ramure de corail
      P.begin(1).limb(1, -38, 4.2, 4, -45, 4).commit('A', { bias: -.04, shadow: [0, 1, .2] }); P.use(H);
      const corail = (loin) => ramure(P, 'D', .95, { a: loin ? .34 : 0, bias: loin ? -.16 : .02, r: 1.5, l: [[[0, 0], [-1.6, -4], [-4.8, -8], [-6, -14.4]], [[-1.2, -3.2], [2, -6.4], [2.4, -10.6]], [[-3.4, -6.6], [-1.4, -10.4], [-1.8, -14]], [[-4.8, -8], [-9, -9.6], [-11.6, -13.4]], [[-8.6, -9.4], [-11.6, -9.2], [-13.6, -10.6]]], fin: (e) => { P.begin().ball(e[0], e[1], 1.1, 1.1).commit('D', { bias: .16, edge: 1 }); } });
      teteOrient(P, p, { M: 'B', S: 'B', corne: corail, barbe: 1.5, crin: 1.06 }); lisse(P, [[-5.4, -5], [-1.4, -7.6], [3, -6.6], [3.4, -8.2], [-1.4, -9.6], [-6.2, -6.8]], 'gold', { edge: 1, bias: .05 }, 1, .3); P.begin().ball(1.4, -8.2, 1.3, 1.3).commit('G', { glow: .85, edge: 1 }); moustache(P, 12.6, -.4, 1.1, 15, p, 'B', { b: .9, d: 1 }); moustache(P, 13.4, -.8, -.3, 19, p, 'B', { b: 1.7, d: 2.2, bias: .1 }); RC.port(P, g, p, -.6, -2.2, 6.2, -.1); P.use(null);
      // les joyaux des marées : l'un fait monter la mer, l'autre la fait descendre
      const joyau = (x, y, r, m, t, q) => { P.begin().ball(x, y, r + 1.3, r + 1.3); voile(P, m, t, .5); P.begin().ball(x, y, r, r).commit(m, { glow: t, edge: 1 }); P.begin().ball(x - r * .3, y - r * .3, r * .5, r * .5).commit(m, { glow: .98, edge: 0 }); eclat(P, x + r * .5, y - r * .9, 'G', .9, q > .7 ? 2 : 1); }, J = T(h2[0] + 1.6, h2[1] - 7 + sin(f) * .8), J2 = T(-12, -46 - sin(f + 1)); joyau(J[0], J[1], 3.4 + p.fx, 'G', .56, sin(f)); joyau(J2[0], J2[1], 2.7, 'G', .4, cos(f));
      // l'écume, à ses pieds
      nuee(P, p, [[-22, -.6, 1.8, 0], [-15, -1, 2.4, 1], [-7, -.4, 1.9, 0], [1, -.9, 2.3, -1], [9, -.4, 2, 0], [16, -1, 2.4, 1], [22, -.2, 1.6, 0]], 'vapeur', { x: p.x * .6, bias: .04 });
      souffle(P, p, gu[0], gu[1], 'eau', 42);
      return { hand: W, wa: p.wa, head: ap(H, 0, -3), eye: ap(H, 3, -3), mouth: ap(H, 12, 2), chest: T(1, -30), light: [J[0], J[1], '#60e4e4', 34, .5] };
    },
  });

  /* une aile de membrane : root, poignet, le bout des doigts, l'ancrage du bas ; tout tourne avec le battement b, le bout plus que la racine */
  function voilure(P, T, W, D, E, f, b, o = {}) {
    dans(P, T, () => {
      const R = (x, y) => { const k = min(1.2, hypot(x, y) / 30), a = b * .24 * k * k + .03 * sin(f - k * 3), c = cos(a), s = sin(a); return [x * c - y * s, x * s + y * c]; }, w = R(...W), d = D.map((q) => R(...q)), e = R(...E), m = o.m || 'C', M = o.os || 'A', b0 = o.bias || 0, cr = o.creux == null ? .24 : o.creux, L = d.concat([e]);
      for (let i = L.length - 2; i >= 0; i--) { const A = L[i], B = L[i + 1], q = (u) => { const x = lerp(A[0], B[0], u), y = lerp(A[1], B[1], u), k = cr * sin(u * PI); return [lerp(x, w[0], k), lerp(y, w[1], k)]; }, bd = []; for (let j = 0; j <= 6; j++) bd.push(q(j / 6)); const id = P.begin().poly([w].concat(bd, i === L.length - 2 ? [[lerp(e[0], 0, .6), lerp(e[1], 0, .6)], [0, 0]] : []), { bevel: 2.2, curve: .3 }).commit(m, { edge: 1, bias: b0 + (i & 1 ? .06 : -.03), grain: false }); for (const u of [.34, .66]) { const z = q(u); P.path([[lerp(w[0], z[0], .3), lerp(w[1], z[1], .3)], [lerp(w[0], z[0], .92), lerp(w[1], z[1], .92)]], m, b0 + .24, { on: true }); } P.path(bd.map(([x, y]) => [lerp(x, w[0], .05), lerp(y, w[1], .05)]), o.bord || m, b0 + .92, { on: true }); P.sillon(bd.map(([x, y]) => [lerp(x, w[0], .3), lerp(y, w[1], .3)]), .6, -.09, [id]); }
      for (let i = 0; i < d.length; i++) { const z = d[i], c = [lerp(w[0], z[0], .5) + (z[1] - w[1]) * .07, lerp(w[1], z[1], .5) - (z[0] - w[0]) * .07]; corde(P, spline([w, c, z], false, 5), (u) => lerp(1.05, .35, u), M, { edge: 1, bias: b0 + .08, grain: false }); meche(P, z[0], z[1], (z[0] - c[0]) * .2, (z[1] - c[1]) * .2, 1, 0, 'fang', { edge: 1, bias: b0 }); }
      const co = R(W[0] * .5 + (o.coude ? o.coude[0] : 0), W[1] * .5 + (o.coude ? o.coude[1] : 0)); corde(P, spline([[0, 0], co, w], false, 6), (u) => lerp(o.r || 2.4, 1.3, u), M, { bias: b0 + .06, shadow: [0, 1, .22], grain: false }); P.begin().ball(w[0], w[1], 1.6, 1.5).commit(M, { bias: b0 + .12, edge: 1 }); meche(P, w[0], w[1], o.ergot ? o.ergot[0] : 1.4, o.ergot ? o.ergot[1] : -5, 1.8, .6, 'fang', { edge: 1, bias: b0 + .06 });
    });
  }

  /* ================= LA VOUIVRE =================
     Un serpent de rivière, des ailes, et au front une escarboucle qu'elle pose sur la berge pour se baigner. Lovée, elle attend que tu la regardes, elle, et pas la pierre. */
  RC.GRAINS['fee-vouivre'] = RC.grains('- - - -');
  espece('fee-vouivre', .94, {
    pen: [204, 134, 96, 108], allure: 'rampe', fight: { front: 20, hit: [2, 26], reach: 26, shadow: [48, 8, 0], chips: ['#5cc694', '#f874bc'] },
    clips: { repos: calme(32, 0, (t) => ({ langue: t > .55 && t < .72 ? sin((t - .55) / .17 * PI) : 0 })) },
    dessin(P, p, g) {
      const f = p.ph * TAU, v = p.v, dort = p.dort, sy = p.s, C0 = xf(p.x, 0, 0, 1 / sqrt(p.s), sy), T = (x, y) => ap(C0, x, y), gl = p.ma * sin(p.m * TAU);
      // les anneaux : trois tours, du plus large au plus étroit
      const TR = [[20, 5.2, -5.4], [16.4, 4.6, -12.4], [12, 3.8, -18.6]], pts = [], CO = []; { const n = 40; for (let i = 0; i <= n; i++) { const a = i / n * 2.5 * TAU, k = min(1.999, i / n * 2.36), j = floor(k), u = k - j, q = (z) => lerp(TR[min(2, j)][z], TR[min(2, j + 1)][z], u); pts.push(T(-2 + cos(a) * q(0) + gl * (1 - k * .4) + .4 * sin(f - i * .3), q(2) + sin(a) * q(1))); } } const AN = courbe(pts, 2), rA = (u) => lerp(4.9, 4.1, u), losange = (u, k) => { const x = ((u / 9) % 1 + 1) % 1; return abs(x - .5) < .17 + .1 * clamp(-k, -1, 1) && k < .12 ? -.2 : .03; }, demi = (i, b) => serpent(P, AN, rA, 'A', { a: i / 5, b: (i + 1) / 5, ventre: 'B', vb: .46, sens: i & 1 ? 1 : -1, e: 2.5, rangs: 5, bias: b, shadow: [0, 1, .24], tex: losange });
      // le cou qui monte, les ailes, la pierre
      const e0 = pts[pts.length - 1], tx = p.tx * 1.4, ND = [[e0[0], e0[1]], T(-12, -26), T(-5 + p.lean * 14, -33), T(1.6 + p.lean * 26 + .6 * sin(f), -40 + (dort ? 8 : 0)), T(7 + p.lean * 34 + tx, -46.4 + (dort ? 14 : 0) + p.ty)], N = courbe(ND), rN = (u) => lerp(4.2, 2.9, u), bat = p.ma ? sin(p.m * TAU) * .8 : p.fx ? 1.2 * p.fx : sin(f) * .5, ra = sur(N, .5), H = xf(ND[4][0] + 1.4, ND[4][1] - 1, p.tilt * 1.2 + p.lean * .3 + (dort ? .3 : 0), .92), gu = ap(H, 14, 2);
      voilure(P, mul(xf(ra[0] + 2, ra[1]), xf(0, 0, .12, -1, 1)), [-13, -17], [[-21, -21], [-26, -10], [-21, 1], [-12, 5]], [-2, 5], f + .5, bat - (dort ? 1.4 : 0), { m: 'C', bias: -.16, r: 2, ergot: [-.4, -5] }); P.derriere = P.order;
      for (const i of [1, 3]) demi(i, -.2 + i * .02);
      crins(P, N, rN, 'D', p, { a: .12, b: .96, n: 13, l: (t) => 4 + 4 * t, w: 2.8, ang: .7 }); 
      demi(0, -.06); demi(2, 0); demi(4, .02);
      serpent(P, N, rN, 'A', { ventre: 'B', vb: .16, e: 2.4, rangs: 4, shadow: [0, 1, .24], tex: (u, k) => losange(u, k + .3) });
      if (g.armure >= 0) { const q = (u, k) => { const [x, y, dx, dy] = sur(N, u), r = rN(u) * 1.1; return [x - dy * k * r, y + dx * k * r]; }; RC.plaque(P, g, [q(.36, -.4), q(.44, -.95), q(.66, -.95), q(.78, -.4), q(.8, .5), q(.68, 1.05), q(.46, 1.05), q(.36, .5)], { bv: 2, cv: .8, filet: [q(.42, 0), q(.58, .8), q(.74, .1)] }); }
      voilure(P, xf(ra[0] - 2.4, ra[1] + 1), [-15, -19], [[-27, -25], [-33, -12], [-28, 1], [-17, 7]], [-2, 7], f, bat - (dort ? 1.6 : 0), { m: 'C', r: 2.3 }); epaule(P, g, ra[0] - 2.4, ra[1] + .6, 3.4, -.5, .8);
      // la queue sort de l'anneau du bas et tient l'arme, enroulée
      const q0 = pts[0], h = [q0[0] + 9 + p.hx, q0[1] - 15 + p.hy + (dort ? 9 : 0)], Q = courbe([[q0[0] - 7, q0[1] + 4.6], [q0[0] + 1.6, q0[1] + 2.6], [q0[0] + 6.6, q0[1] - 3], [q0[0] + 5.6, q0[1] - 9.6], [h[0] - 3.4, h[1] + 1.6], [h[0] + .4, h[1] + 2.4]]), rQ = (u) => lerp(4.7, 1.5, Math.pow(u, .7)); if (g.famille === 'jumelles' && g.arme >= 0) { const e = [ra[0] - 16, ra[1] - 20 + bat]; dans(P, xf(e[0], e[1], p.wb), () => dans(P, xf(0, 0, 0, .96 / RED), () => RIG.armer(P, g, null, 1))); }
      serpent(P, Q, rQ, 'A', { ventre: 'B', vb: .46, e: 2.3, rangs: 4, shadow: [0, 1, .2], tex: losange }); p.wa = arme(P, g, h[0], h[1], p.wa, { k: 1 }); const w = p.wa, c = cos(w), s = sin(w); for (const [d, r] of [[-2.2, 1.35], [0, 1.25], [2, 1.05]]) corde(P, [[h[0] + c * d - s * 2, h[1] + s * d + c * 2], [h[0] + c * (d + .5), h[1] + s * (d + .5) - .2], [h[0] + c * (d + 1) + s * 2, h[1] + s * (d + 1) - c * 2]], () => r, 'A', { edge: 1, bias: .06 }); meche(P, h[0] + c * 3 + s * 1.8, h[1] + s * 3 - c * 1.8, s * 3 + c * 2, -c * 3 + s * 2, 1.8, .6, 'D', { edge: 1 });
      // la tête : fine, plate, une collerette de nageoires, et l'escarboucle
      P.use(H); const q = ouverture(p, .05), ang = p.oeil === 'angry' || p.fx > .3 ? 1 : 0; for (const [a, l, b] of [[-2.2, 13, -.1], [-2.64, 15, 0], [3.2, 14.6, .06], [2.74, 11.6, -.04]]) { const d = a + .08 * sin(f + a) - v * .2 - ang * .06 * (a < 0 ? -1 : 1), e = [-3 + cos(d) * l, -1 + sin(d) * l]; meche(P, -3, -1, cos(d) * l, sin(d) * l, 6.6, .8, 'C', { edge: 1, bias: b }); P.path([[-3, -1], [lerp(-3, e[0], .9), lerp(-1, e[1], .9)]], 'D', .8, { on: true }); }
      if (p.langue || p.fx > .4) { const l = 7 * (p.langue || p.fx), y = 2.6 + sin(f * 6) * .6; fil(P, [[13, 1.8], [13 + l, y]], 'cire', .5); fil(P, [[13 + l, y], [15.4 + l, y - 1.6]], 'cire', .6); fil(P, [[13 + l, y], [15.4 + l, y + 1]], 'cire', .6); }
      dans(P, xf(-2, 2, q), () => { lisse(P, [[-3, -.6], [4, 0], [11, -.6], [14, -1], [13, .8], [7, 2.4], [0, 3], [-3.6, 2]], 'B', { bias: -.02 }, 1.4, .4); if (q > .12) { franc(P, [[0, -.6], [13, -1], [11, .2], [1, .6]], 'maw', { edge: 0, bias: -.1 }, 0); meche(P, 11, -.4, .4, -2, 1, 0, 'fang', { edge: 0 }); } });
      const id = [lisse(P, [[-5.4, 3], [-6.6, -1], [-4.4, -4.8], [0, -6], [4.6, -4.8], [9, -2.6], [13, -1.6], [15.8, .2], [15.4, 1.8], [11, 1.8], [5, 2], [.6, 3.4], [-2.6, 4.2]], 'A', { shadow: [0, 1, .24], bias: .05 }, 2.6, .5)]; P.bosse(-2, 0, 3.4, 2.6, .22, id); P.sillon([[-1, 3], [4, 1], [10, .7], [15, .9]], .4, .18, id); P.sillon([[5, -3.4], [9, -1.2], [13, -.6]], .5, -.14, id); for (const [x, y] of [[-3, -3], [-4.4, -1], [-1.6, -4.4], [-3, 1]]) P.dot(x, y, 'A', .9); boule(P, 13.6, -.4, .7, .5, 'ink', { edge: 0, bias: -.1 }); if (q > .12) for (const x of [12.6, 8.4]) meche(P, x, 1.4, -.6, x > 12 ? 3.4 : 1.6, 1.2, -.3, 'fang', { edge: x > 12 ? 1 : 0 });
      regard(P, 5, -1.6, p.oeil, { c: ['gold', .8] }); meche(P, 8.4, -3 + ang * .6, -8, -1.8 - ang * .4, 1.8, .8, 'D', { edge: 1, bias: .06 });
      RC.port(P, g, p, -1.6, -.8, 5.4, -.1); { const z = .5 + .5 * sin(f), x = 2.2, y = -6.6; P.begin().ball(x, y, 4.6 + z + p.fx * 5, 4.4 + z + p.fx * 5); voile(P, 'G', .4, .2 + .14 * z); lisse(P, [[-1.2, -5.4], [2, -4.4], [5.4, -5], [5, -3.8], [2, -3.2], [-1.4, -4.2]], 'gold', { edge: 1, bias: .06 }, .8, .2); franc(P, [[x - 2.8, y], [x - 1.2, y - 2.9], [x + 1.4, y - 3], [x + 3, y - .2], [x + 1.2, y + 2.4], [x - 1.4, y + 2.4]], 'G', { glow: .3, edge: 2 }, 0); franc(P, [[x - 1.6, y - .4], [x - .6, y - 2.2], [x + .8, y - 2.2], [x + .8, y]], 'G', { glow: .7, edge: 0 }, 0); eclat(P, x + .2, y - 1.4, 'G', .95, z > .6 ? 3 : 2); }
      P.use(null); const es = ap(H, 2.2, -6.6);
      if (p.fx > .15) { const l = 46 * p.fx; P.begin().poly([[es[0], es[1] - 1], [es[0] + l, es[1] + 6 * p.fx], [es[0] + l, es[1] + 18 * p.fx], [es[0], es[1] + 1]], { bevel: 0 }); voile(P, 'G', .7, (x) => .56 - .44 * clamp((x - es[0]) / l, 0, 1), true); for (let i = 0; i < 9; i++) { const u = (p.ph * 2 + i / 9) % 1; eclat(P, es[0] + 6 + u * l, es[1] + u * (6 + 12 * hash2(i, 3)) * p.fx, 'G', .9, i & 1 ? 1 : 2); } }
      return { hand: h, wa: p.wa, head: ap(H, 0, -2), eye: ap(H, 5, -2), mouth: gu, chest: [ra[0], ra[1]], light: [es[0], es[1], '#f874bc', 40, .6] };
    },
  });

  /* ================= LE DRAGON ROUGE DES COLLINES =================
     Celui qui dormait sous une colline galloise et empêchait les châteaux de tenir debout. Il marche comme sur un drapeau : une patte levée, jamais pressé. */
  RC.GRAINS['fee-goch'] = RC.grains('- - - -');
  espece('fee-goch', .86, {
    pen: [214, 138, 104, 110], allure: 'pas', fight: { front: 22, hit: [4, 28], reach: 26, shadow: [54, 8, -2], chips: ['#e8553c', '#fadc70'] },
    clips: { repos: calme(28, 0) },
    dessin(P, p, g) {
      const f = p.ph * TAU, v = p.v, dort = p.dort, bas = dort ? 7 : 0, C0 = corps(p, 14, .7), T = (x, y) => ap(C0, x, y + bas), bat = p.ma ? sin(p.m * TAU) * .5 : p.fx ? 1.2 * p.fx : sin(f) * .45, q = (i) => 1.4 * sin(f - i * .9);
      const PT = [T(-41 - v * 6, -31 + 2 * q(0)), T(-43 - v * 4, -20 + q(1)), T(-34 - v * 2, -12.4 + q(2) * .6), T(-24, -16), T(-14, -22), T(-2, -22.4), T(9, -25), T(16.4 + p.lean * 6, -33), T(18.6 + p.lean * 10 + p.tx, -41.6 + p.ty + bas * .6)], C = courbe(PT), ray = (u) => { const K0 = [[0, .8], [.2, 1.8], [.36, 3.4], [.5, 6.2], [.62, 6.2], [.74, 7.6], [.86, 5.2], [1, 3.6]]; let i = 1; while (i < K0.length - 1 && K0[i][0] < u) i++; const a = K0[i - 1], b = K0[i]; return lerp(a[1], b[1], smooth(a[0], b[0], u)); };
      const ep = sur(C, .74), ha = sur(C, .52), H = mul(xf(PT[8][0] + 2.4, PT[8][1] - 1.6, p.tilt * 1.1 + p.lean * .3 + (dort ? .2 : 0)), xf(0, 0, 0, .96)), gu = ap(H, 14, 3);
      // l'aile du fond, puis les pattes du fond
      voilure(P, mul(xf(ep[0] + 3, ep[1] - 5), xf(0, 0, .5, 1, 1)), [-11, -19], [[-12, -33], [-24, -27], [-28, -14], [-22, -4]], [-8, 2], f + .5, bat, { m: 'C', os: 'A', bias: -.18, r: 2.2, bord: 'D' });
      const jambe = (dev, loin) => { const [dx, dy] = RC.pas(p, dev ? (loin ? 1 : 3) : loin ? 2 : 0, 4, 5, 3), b = loin ? -.18 : 0, s = dev ? [ep[0] + (loin ? 4 : -1), ep[1] + 3] : [ha[0] + (loin ? 5 : -1), ha[1] + 2], e = [p.x * .4 + (dev ? (loin ? 16 : 8) : loin ? -7 : -16) + dx, dy + min(0, p.y * .8)], sol = -3.4, k = dev ? RIG.ik(s[0], s[1], e[0] - 1, e[1] + sol, 10, 10, 1) : null; if (dev) P.begin(1).galbe(s[0], s[1], 3.6, k.x, k.y, 2.6, 'cuisse').galbe(k.x, k.y, 2.6, k.ex, k.ey, 1.9, 'mollet').commit('A', { bias: b, shadow: [1, 1, .2], grain: false }); else { const ge = [s[0] + 5, lerp(s[1], e[1], .46)], ja = [e[0] - 4, e[1] - 7.6]; P.begin(1.2).galbe(s[0], s[1], 5.2, ge[0], ge[1], 3.4, 'cuisse').galbe(ge[0], ge[1], 3, ja[0], ja[1], 2, 'mollet').limb(ja[0], ja[1], 1.9, e[0] - .6, e[1] - 2.4, 1.6).commit('A', { bias: b, shadow: [1, 1, .2], grain: false }); meche(P, ja[0], ja[1], -3, -1.6, 1.8, .4, 'D', { edge: 1, bias: b }); } pied(P, e[0], e[1], 1.24, 'A', { bias: b, og: 'D' }); };
      // la bruyère des collines, sous ses pas
      for (let i = 0; i < 13; i++) { const x = -26 + i * 4.4 + 2 * hash2(i, 3), b = .5 * sin(f + i); if (p.ma) break; for (const [a, l] of [[-.5, 3.4], [.1, 4.6], [.6, 3.2]]) { fil(P, [[x, 0], [x + a * 2 + b * .6, -l]], 'hMousse', .3 + .1 * (i & 1)); point(P, x + a * 2 + b * .6, -l - .4, 'hRose', .55 + .2 * hash2(i, a * 9 + 30)); } }
      jambe(false, true); jambe(true, true); P.derriere = P.order;
      // la pointe de la queue, comme un fer de lance
      { const [x, y, dx, dy] = sur(C, 0), a = atan2(-dy, -dx) + .2 * sin(f); dans(P, xf(x, y, a), () => { lisse(P, [[-1.6, 0], [-3, -5], [1.6, -3.4], [6, -2], [12, 0], [6, 2], [1.6, 3.4], [-3, 5]], 'A', { bias: .08 }, 1.2, .2, 2); P.sillon([[-1, 0], [10, 0]], .4, .2, [P.order]); }); }
      for (let i = 0; i < 19; i++) { const u = .05 + i / 19 * .9, [x, y, dx, dy] = sur(C, u), r = ray(u), l = 2.6 + 3.2 * sin(u * PI); meche(P, x + dy * r * .8, y - dx * r * .8, (dy * .8 - dx * .7) * l, (-dx * .8 - dy * .7) * l, 3, .5, 'D', { edge: 1, bias: i & 1 ? .06 : -.06 }); }
      serpent(P, C, ray, 'A', { ventre: 'B', vb: (u) => (u < .3 ? 1.1 : lerp(.62, .22, smooth(.5, .86, u))), e: 2.7, rangs: 6, g: 1.5, shadow: [0, 1, .2] }); 
      jambe(false, false);
      if (g.armure >= 0) { const z = (u, k) => { const [x, y, dx, dy] = sur(C, u), r = ray(u) * 1.03; return [x - dy * k * r, y + dx * k * r]; }; RC.plaque(P, g, [z(.7, -.3), z(.77, -.85), z(.84, -.8), z(.9, -.2), z(.9, .7), z(.83, 1.02), z(.74, .96), z(.69, .5)], { bv: 2.6, cv: .7, filet: [z(.73, 0), z(.8, .7), z(.88, .1)] }); }
      // la patte levée et l'arme
      const e = [ep[0] + 1, ep[1] + 2], h = [e[0] + 15 + p.hx, e[1] + 1 + p.hy + (dort ? 5 : 0)]; if (g.famille === 'jumelles' && g.arme >= 0) dans(P, xf(h[0] - 9 + p.h2x, h[1] + 5 + p.h2y, p.wb), () => dans(P, xf(0, 0, 0, .96 / RED), () => RIG.armer(P, g, null, 1))); p.wa = arme(P, g, h[0], h[1], p.wa, { k: 1.08 }); const k = RIG.ik(e[0], e[1], h[0], h[1], 9.6, 9, -1); P.begin(1.2).galbe(e[0], e[1], 4.4, k.x, k.y, 2.9, 'cuisse').galbe(k.x, k.y, 2.7, h[0], h[1], 2, 'mollet').commit('A', { shadow: [1, 1, .22], grain: false }); meche(P, k.x, k.y, -2.6, 2.4, 2, .4, 'D', { edge: 1 }); serre(P, h[0], h[1], atan2(h[1] - k.y, h[0] - k.x), 1.14, 'A', { og: 'D' });
      // l'aile de devant
      voilure(P, xf(ep[0] - 3, ep[1] - 5.4), [-13, -21], [[-23, -33], [-35, -23], [-35, -8], [-25, 1]], [-14, 5], f, bat, { m: 'C', os: 'A', r: 2.7, bord: 'D', creux: .26 }); epaule(P, g, ep[0] - 3, ep[1] - 4, 4, -.5, .95);
      // la tête : un coin de roche, deux cornes couchées, une langue en flèche
      P.use(H); const corne = (loin) => { const b = loin ? -.2 : 0; meche(P, 1, 1, -13 - v * .6, -5.6, 4.2, 3, 'D', { edge: 2, bias: b }); const id = [P.order]; for (const u of [.24, .4, .56, .7]) P.sillon([[1 - 13 * u - 1, 1 - 5.6 * u - 2.4 - u], [1 - 13 * u + .6, 1 - 5.6 * u + 1.8]], .34, .2, id); meche(P, -2, 4.4, -7, -1, 2.4, 1.4, 'D', { edge: 1, bias: b - .06 }); };
      if (p.bouche === 'yell' || p.fx > .2) { const l = spline([[6, 5], [13, 6 + sin(f * 3)], [19, 3.4 + sin(f * 3 + 1)]], false, 5); corde(P, l, (u) => .9 - .4 * u, 'cire', { edge: 1 }); franc(P, [[18, 1.4 + sin(f * 3 + 1)], [22.4, 3 + sin(f * 3 + 1)], [18.4, 5.4 + sin(f * 3 + 1)]], 'cire', { edge: 1, bias: .1 }, .4); }
      teteOrient(P, p, { M: 'C', S: 'D', B: 'B', crin: .46, barbe: 0, oreille: 1, corne, crane: [[-6, 3.6], [-7, -1.4], [-5, -5.6], [-.6, -7], [3.4, -6.4], [6.4, -4.2], [10, -3.6], [13, -3.4], [15.6, -1.4], [16, 1.8], [14.8, 3], [13.6, 1.2], [9.4, .8], [6.6, 1.7], [3.4, 1.4], [.6, 2.6], [-2.6, 4.6]] }); for (const [x, y, a, l] of [[9.6, -3.4, -2.2, 2.6], [13, -3.2, -2, 3], [1, 5.6, 2.2, 3.2], [5.4, 5.8, 2, 2.6]]) meche(P, x, y, cos(a) * l, sin(a) * l, 1.5, .3, 'D', { edge: 1 }); RC.port(P, g, p, -.8, -1.6, 6, -.1); P.use(null);
      souffle(P, p, gu[0], gu[1], 'feu', 40);
      return { hand: h, wa: p.wa, head: ap(H, 0, -3), eye: ap(H, 3, -3), mouth: gu, chest: [ep[0], ep[1]], light: [gu[0], gu[1], '#fa7c1c', 30, .3] };
    },
  });

  /* ================= LE DRAGON DE LUNE =================
     Il s'est enroulé un soir autour de la lune et il a oublié de la rendre. Son corps est un croissant ; dedans, une perle qui s'arrondit quand il se donne à fond (p.fx). */
  RC.GRAINS['fee-lune'] = RC.grains('- - - -');
  espece('fee-lune', .92, {
    pen: [212, 140, 98, 114], allure: 'flotte', haut: 4, fight: { front: 22, hit: [2, 32], reach: 24, shadow: [44, 6, 0], chips: ['#eef8fc', '#c0baea'] },
    clips: { repos: calme(32, 3.4) },
    dessin(P, p, g) {
      const f = p.ph * TAU, v = p.v, C0 = mul(xf(p.x, p.y - 34 + (p.dort ? 5 : 0), p.lean * .8), xf(0, 0, 0, 1 / sqrt(p.s), sqrt(p.s))), T = (x, y) => ap(C0, x, y), R = 20.4;
      // le corps : de la pointe de la queue, en haut à droite, jusqu'au cou, en bas à droite
      const pts = []; for (let i = 0; i <= 15; i++) { const a = -1.02 - i / 15 * 4.5, r = R + .5 * sin(f - i * .8) + (i === 0 ? 2 : 0); pts.push(T(cos(a) * r - v * 3 * (1 - i / 15), sin(a) * r)); } pts.push(T(22.4, 10.6), T(26.4 + p.tx * .4, 4 + p.ty * .4), T(27.6 + p.tx, -2.6 + p.ty)); const C = courbe(pts, 5), ray = (u) => (u < .5 ? lerp(.7, 6.6, sin(u / .5 * PI / 2)) : lerp(6.6, 3, smooth(.5, .96, u))), n = pts.length - 1, H = mul(xf(pts[n][0] + 2, pts[n][1] - 2, p.tilt * 1.2 + p.lean * .3 + (p.dort ? .34 : .05)), xf(0, 0, 0, .9)), gu = ap(H, 13, 3);
      // ses voiles, au-dehors : trois longueurs de gaze
      for (const [m, l, w, b, a, k] of [['C', 13, 5.4, -.06, .36, 0], ['D', 9, 4.4, 0, .5, 5]]) crins(P, C, ray, m, p, { a: .03, b: .9, n: 21, l: (t) => l * (.55 + .6 * sin(t * PI)), w, ang: a, sens: -1, g: k, bias: b, cb: -2 }); P.derriere = 0;
      // la perle : la lune, avec ses mers ; elle croît quand il attaque
      { const [x, y] = T(-1.4, -.6 + .8 * sin(f)), r = 8.6 + p.fx * 1.6, ph = lerp(.42 + .05 * sin(f), 1, clamp(p.fx * 1.3, 0, 1)); P.begin().ball(x, y, r + 4, r + 4); voile(P, 'G', .45, (X, Y) => .42 - .4 * clamp((hypot(X - x, Y - y) - r) / 4, 0, 1)); P.begin().ball(x, y, r, r).commit('coal', { edge: 1, bias: .1, grain: false, tex: (X, Y) => (noise(X * .16, Y * .16) - .5) * .2 }); P.begin(); const L = []; for (let i = 0; i <= 14; i++) { const a = -PI / 2 + i / 14 * PI; L.push([x - cos(a) * r, y + sin(a) * r]); } for (let i = 14; i >= 0; i--) { const a = -PI / 2 + i / 14 * PI; L.push([x - cos(a) * r * (1 - 2 * ph), y + sin(a) * r]); } P.poly(L, { bevel: 0 }).commit('G', { edge: 0, glow: .66, tex: (X, Y) => { const k = noise(X * .22 + 7, Y * .22 + 3); return (k > .62 ? -.2 : k > .5 ? -.08 : .1); } }); for (const [a, b, q] of [[-5, -2, 1.3], [-3, 3.6, 1], [-6, 2, .8]]) { P.begin().ball(x + a, y + b, q, q).commit('G', { edge: 0, glow: .46 }); P.dot(x + a - .4, y + b + q * .7, 'G', .95); } }
      for (let i = 0; i < 9; i++) { const a = f / 9 + i / 9 * TAU, r = 12.6 + 1.4 * sin(i * 2.4 + f), [x, y] = T(cos(a) * r - 1, sin(a) * r), z = sin(f * 2 + i * 2); if (z > -.3) eclat(P, x, y, 'G', .8, z > .7 ? 2 : 1); }
      // les petites pattes du dedans et du fond
      const pt = (u, l, a, b) => { const [x, y, dx, dy] = sur(C, u), w = atan2(dy, dx) + a + .1 * sin(f + u * 9), e = [x + cos(w) * l, y + sin(w) * l], q = patte(P, 'Al', [x, y], e, 1.7, { sens: 1, bias: b, crin: 'C', l: l * .56, v }); serre(P, e[0], e[1], q, .76, 'Al', { bias: b }); }; pt(.46, 11, 1.9, -.12);
      const e2 = sur(C, .8), h2 = [e2[0] + 14 + p.h2x, e2[1] + 4 + p.h2y]; if (g.famille === 'jumelles' && g.arme >= 0) dans(P, xf(h2[0], h2[1], p.wb, .96), () => dans(P, xf(0, 0, 0, .96 / RED), () => RIG.armer(P, g, null, 1))); const a2 = patte(P, 'Al', [e2[0], e2[1] - 1], h2, 1.9, { sens: -1, bias: -.14, crin: 'C', l: 7.4 }); serre(P, h2[0], h2[1], a2, .84, 'Al', { bias: -.1 });
      // le corps, la nacre : la couleur change selon l'endroit où l'on regarde
      serpent(P, C, ray, 'Al', { ventre: 'Bl', vb: (u) => lerp(.5, .2, smooth(.6, .95, u)), sens: -1, e: 2.7, rangs: 6, shadow: [0, 1, .2], g: .8, mue: (u, k) => { const q = noise(u * .16 + p.ph * 0 + 3, k * 1.4 + 8 + sin(u * .2)); return q > .68 ? 'Dl' : q < .4 ? 'Bl' : null; } });
      if (g.armure >= 0) { const q = (u, k) => { const [x, y, dx, dy] = sur(C, u), r = ray(u) * 1.05; return [x + dy * k * r, y - dx * k * r]; }; RC.plaque(P, g, [q(.72, -.5), q(.76, -.95), q(.86, -.95), q(.91, -.4), q(.9, .5), q(.85, .95), q(.76, .95), q(.72, .4)], { bv: 2.2, cv: .7, filet: [q(.74, 0), q(.81, .7), q(.88, 0)] }); epaule(P, g, ...(() => { const [x, y] = sur(C, .74); return [x, y + 3]; })(), 3.4, -2.6, .8); }
      pt(.38, 9, 2.1, .04);
      // la patte de l'arme
      const e = sur(C, .84), h = [e[0] + 15 + p.hx, e[1] - 1 + p.hy]; p.wa = arme(P, g, h[0], h[1], p.wa, { k: 1 }); const a1 = patte(P, 'Al', [e[0] + .6, e[1] + 1], h, 2.1, { sens: -1, crin: 'C', l: 8, v }); serre(P, h[0], h[1], a1, .94, 'Al');
      // la tête : fine, sans un croc, des bois comme deux quartiers de lune
      P.use(H); const corne = (loin) => dans(P, xf(0, 0, loin ? .4 : 0), () => { const b = loin ? -.2 : .02, l = arc(-1, -7.6, 6, 7.6, 1.5, 4.9, 12); corde(P, l, (u) => 1.7 * sin(clamp(u * .96 + .1, 0, 1) * PI) + .3, 'Dl', { edge: loin ? 1 : 2, bias: b }); corde(P, spline([[-6.4, -5], [-9, -8], [-10.6, -12.6]], false, 4), (u) => .9 - .6 * u, 'Dl', { edge: 1, bias: b }); eclat(P, 1.4, -14.6, 'G', .9, 1); });
      teteOrient(P, p, { A: 'Al', B: 'Bl', M: 'C', S: 'D', crocs: 0, corne, crin: 1.05, barbe: .7, bec: .02, yeux: ['iris', .8], crane: [[-6, 3.2], [-7, -1.4], [-5, -5.4], [-1.4, -6.8], [2.2, -5.8], [5.4, -3.8], [8.6, -2.8], [11.4, -3], [13.8, -2.2], [14.4, -.4], [12.6, 1], [9.4, .9], [6.6, 1.5], [3.4, 1.4], [.6, 2.4], [-2.6, 4.2]] }); point(P, -.6, -4.6, 'G', .95, 2); moustache(P, 12.4, -.2, .7, 26, p, 'C', { b: 1.4, d: 1 }); moustache(P, 13, -.6, .1, 24, p, 'C', { b: 2, d: 2.2, bias: .1 }); RC.port(P, g, p, -.8, -1.8, 5.8, -.1); P.use(null);
      souffle(P, p, gu[0], gu[1], 'lumiere', 40);
      return { hand: h, wa: p.wa, head: ap(H, 0, -3), eye: ap(H, 3, -3), mouth: gu, chest: T(18, 12), light: [...T(-1, 0), '#e4e8ff', 44, .6] };
    },
  });

  /* ================= LE DRAGON DE VITRAIL =================
     Quatre ailes de verre serties de plomb. Une cathédrale a perdu ses fenêtres ; lui, il a gardé les couleurs. Quand le jour passe, une lueur fait le tour des carreaux. */
  RC.GRAINS['fee-vitrail'] = RC.grains('- - - -');
  /* une aile : le bord R(a) entre a0 et a1, découpé en rayons et en anneaux ; chaque carreau a son verre */
  function rosace(P, T, R, a0, a1, nr, an, f, ph, o = {}) {
    dans(P, T, () => {
      const at = (a, k) => { const r = R(a) * k; return [cos(a) * r, sin(a) * r]; }, bord = []; for (let i = 0; i <= 40; i++) bord.push(at(lerp(a0, a1, i / 40), 1)); P.begin().poly([[0, 0]].concat(bord), { bevel: 1.6 }).commit('iNoir', { bias: o.bias || 0, shadow: [0, 1, .2] });
      const V = ['B', 'C', 'D', 'G'], pt = .62; for (let j = 0; j < an.length - 1; j++) for (let i = 0; i < nr; i++) {
        const dec = j & 1 ? .5 : 0, u0 = clamp((i + dec) / nr, 0, 1), u1 = clamp((i + 1 + dec) / nr, 0, 1); if (u1 - u0 < .02) continue; const b0 = lerp(a0, a1, u0), b1 = lerp(a0, a1, u1), l = []; for (let q = 0; q <= 3; q++) l.push(at(lerp(b0, b1, q / 3), an[j + 1])); for (let q = 3; q >= 0; q--) l.push(at(lerp(b0, b1, q / 3), an[j])); const cx = l.reduce((s, z) => s + z[0], 0) / 8, cy = l.reduce((s, z) => s + z[1], 0) / 8, z = l.map(([x, y]) => { const d = hypot(x - cx, y - cy) || 1, k = max(.2, 1 - pt / d); return [cx + (x - cx) * k, cy + (y - cy) * k]; });
        const h = hash2(i + (o.g || 0), j + 40), m = V[o.c ? o.c(i, j) : (i + j * 2) & 3], lum = ((((b0 + b1) * .5 - a0) / (a1 - a0) * .7 + an[j] * .5 - ph) % 1 + 1) % 1; P.begin().poly(z, { bevel: 0 }).commit(m, { edge: 0, flag: EMIT, grain: false, ton: null, glow: .5, bias: 0, tex: null }); const id = P.order, t = (m === 'G' ? .42 : .5) + (h - .5) * .24 + (lum < .16 ? .3 : lum < .26 ? .12 : 0) + (o.loin ? -.2 : 0); for (let y = max(0, P.y0); y <= min(P.h - 1, P.y1); y++) for (let x = max(0, P.x0); x <= min(P.w - 1, P.x1); x++) { const q = y * P.w + x; if (P._in(q) && P.ord[q] === id) P.tone[q] = t + (noise(x * .24, y * .24 + i * 9) - .5) * .22; }
      }
      if (o.oeil) { const [x, y] = at(lerp(a0, a1, o.oeil[0]), o.oeil[1]), r = o.oeil[2]; P.begin().ball(x, y, r + .9, r + .9).commit('iNoir', { edge: 0 }); P.begin().ball(x, y, r, r).commit('C', { edge: 0, flag: EMIT, ton: .5 + (o.loin ? -.16 : 0) }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; P.path([[x + cos(a) * r * .5, y + sin(a) * r * .5], [x + cos(a) * r, y + sin(a) * r]], 'A', .1); } P.begin().ball(x, y, r * .52, r * .52).commit('iNoir', { edge: 0 }); P.begin().ball(x, y, r * .4, r * .4).commit('G', { edge: 0, glow: o.loin ? .5 : .8 }); }
      P.path(bord, 'iNoir', .9, { on: true });
    });
  }
  espece('fee-vitrail', .93, {
    pen: [214, 142, 100, 116], allure: 'vole', haut: 5, fight: { front: 13, hit: [2, 34], reach: 26, shadow: [40, 6, 0], chips: ['#ecb63c', '#e8553c'] },
    clips: { repos: calme(28, 4, (t) => ({ aile: sin(t * TAU * 2) })) },
    dessin(P, p, g) {
      const f = p.ph * TAU, v = p.v, dort = p.dort, C0 = corps(p, 30), T = (x, y) => ap(C0, x, y + (dort ? 3 : 0)), bat = dort ? 1.2 : p.aile != null ? p.aile * .7 : p.ma ? sin(p.m * TAU * 2) * 1.3 : p.fx ? -1.3 * p.fx : sin(f), ou = 1 - .12 * (bat + 1);
      const PT = [T(-15 - v * 9, -9 + sin(f)), T(-9 - v * 7, -2.6), T(1 - v * 4, -4.6), T(3 - v * 2, -13), T(-1.6, -21), T(-.4, -29), T(5 + p.lean * 3, -35), T(12 + p.lean * 6 + p.tx, -38), T(16.6 + p.lean * 8 + p.tx, -43 + p.ty)], C = courbe(PT), ray = (u) => (u < .5 ? lerp(.6, 3.4, u * 2) : u < .72 ? lerp(3.4, 4.2, (u - .5) / .22) : lerp(4.2, 2.6, (u - .72) / .28)), [cx, cy] = sur(C, .6), H = mul(xf(PT[8][0] + 1.8, PT[8][1] - 1.4, p.tilt * 1.2 + p.lean * .4 + (dort ? .3 : 0)), xf(0, 0, 0, .8)), gu = ap(H, 14, 3);
      // les ailes hautes : une épaule ronde, une pointe ; les basses : une traîne
      const haut = (a) => { const u = clamp((a + 3.5) / 1.95, 0, 1), k = Math.pow(u, 1.25); return 12 + 29 * Math.pow(sin(k * PI), .74) + 1.3 * cos(u * 25); }, bas = (a) => { const u = clamp((a - 1.95) / 1.5, 0, 1); return 7 + 15 * Math.pow(sin(u * PI), .7) + 12 * Math.exp(-(((u - .34) / .1) ** 2)) + cos(u * 19); }, verre = (i, j) => (j === 3 ? (i & 1 ? 2 : 1) : j === 2 ? 0 : j === 1 ? ((i & 1) ? 3 : 0) : 2), basv = (i, j) => (j === 2 ? 1 : j === 1 ? (i & 1 ? 2 : 0) : 3);
      const aile = (s, loin) => { const x = cx + (loin ? 3 : -2), k = s * ou * (loin ? .7 : 1.04); rosace(P, mul(xf(x, cy + 3), xf(0, 0, .06 * bat * s - v * .16, k, 1)), bas, 1.95, 3.45, 5, [.14, .5, .8, .95], f, p.ph + .5, { loin, g: 9, c: basv, bias: loin ? -.1 : 0 }); rosace(P, mul(xf(x, cy - 1), xf(0, 0, -.1 * bat * s - v * .12 + (loin ? .06 : 0), k, 1)), haut, -3.5, -1.55, 7, [.14, .4, .64, .84, .96], f, p.ph, { loin, c: verre, oeil: [.52, .68, 3.6], bias: loin ? -.1 : 0 }); }; aile(-1, true); P.derriere = P.order; aile(1, false);
      // le corps : du plomb, une veine de lumière dans chaque joint
      const e2 = sur(C, .7), h2 = [e2[0] + 11 + p.h2x, e2[1] + 7 + p.h2y]; if (g.famille === 'jumelles' && g.arme >= 0) dans(P, xf(h2[0], h2[1], p.wb, .95), () => dans(P, xf(0, 0, 0, .96 / RED), () => RIG.armer(P, g, null, 1))); const a2 = patte(P, 'Al', [e2[0], e2[1] + 1], h2, 1.5, { sens: -1, bias: -.06, l: 6.4 }); serre(P, h2[0], h2[1], a2, .7, 'Al', { og: 'gold' });
      { const [x, y, dx, dy] = sur(C, 0); for (const a of [-.6, 0, .6]) { const d = atan2(-dy, -dx) + a + .14 * sin(f + a); meche(P, x, y, cos(d) * 7, sin(d) * 7, 3.4, a, a ? 'C' : 'D', { edge: 1, flag: EMIT, bias: .1 }); } }
      crins(P, C, ray, 'D', p, { a: .1, b: .94, n: 13, l: (t) => 3 + 2.4 * t, w: 2.4, ang: .7, bias: .1 });
      serpent(P, C, ray, 'Al', { ventre: 'G', vb: .3, e: 2.3, rangs: 4, plis: 2.4, shadow: [0, 1, .24], bias: .08 });
      for (const [u, x, y] of [[.42, 6, 5], [.46, -4, 6]]) { const [a, b] = sur(C, u), e = [a + x, b + y + .6 * sin(f + x)], q = patte(P, 'Al', [a, b], e, 1.4, { sens: x > 0 ? 1 : -1, bias: x > 0 ? -.06 : .04, l: 4.6 }); serre(P, e[0], e[1], q, .62, 'Al', { og: 'gold' }); }
      if (g.armure >= 0) { const q = (u, k) => { const [x, y, dx, dy] = sur(C, u), r = ray(u) * 1.14; return [x - dy * k * r, y + dx * k * r]; }; RC.plaque(P, g, [q(.58, -.4), q(.63, -1), q(.76, -1), q(.82, -.4), q(.83, .5), q(.76, 1.05), q(.64, 1.1), q(.57, .5)], { bv: 1.8, cv: .8, filet: [q(.61, 0), q(.7, .8), q(.79, 0)] }); }
      epaule(P, g, cx - 1.6, cy - 1, 3.2, -.6, .76);
      const e = sur(C, .72), h = [e[0] + 13 + p.hx, e[1] + 6 + p.hy]; p.wa = arme(P, g, h[0], h[1], p.wa, { k: 1 }); const a1 = patte(P, 'Al', [e[0] + 1, e[1] + 1], h, 1.7, { sens: -1, bias: .08, l: 7.4 }); serre(P, h[0], h[1], a1, .8, 'Al', { og: 'gold' });
      // la tête : un éperon de plomb, des antennes à cabochon, un bandeau de verre
      P.use(H); for (const [a, b, d] of [[-1.9, -.12, 1], [-2.2, .04, 0]]) { const c = chain(0, -5, a - v * .3 + .06 * sin(f + d), 17, 7, -.9, .16, f + d, 2); corde(P, c, (u) => 1 - .5 * u, 'Al', { edge: 1, bias: b + .1 }); const z = c[7]; P.begin().ball(z[0], z[1], 2, 2).commit('gold', { edge: 1, bias: b }); P.begin().ball(z[0], z[1], 1.2, 1.2).commit('G', { edge: 0, glow: .75 }); }
      teteOrient(P, p, { A: 'Al', B: 'Al', M: 'C', S: 'gold', crin: .8, barbe: 0, oreille: 0, bec: .04, crane: [[-6, 3], [-8, -2], [-5.4, -5.6], [-1.4, -6.6], [3, -5.6], [7, -3.4], [11, -2.4], [15, -.8], [16.4, 1.6], [13, 1.3], [9.4, 1], [6.6, 1.6], [3.4, 1.4], [.6, 2.6], [-2.6, 4.2]] });
      for (const [l, m] of [[[[-4.6, -4], [-1.4, -5.6], [-1.2, -2.6], [-4.4, -1.4]], 'C'], [[[-.4, -5.8], [2.8, -5], [2.2, -4.2], [-.2, -4.6]], 'D'], [[[-4.4, -.6], [-1.6, -1.6], [-1.4, .8], [-3.4, 1.8]], 'B'], [[[6.8, -2.6], [10.6, -1.6], [10.4, -.6], [6.6, -1.4]], 'D']]) P.begin().poly(l, { bevel: 0 }).commit(m, { edge: 1, flag: EMIT, ton: .62 }); RC.port(P, g, p, -1, -1.4, 5.6, -.08); P.use(null);
      if (p.fx > .1) { souffle(P, p, gu[0], gu[1], 'lumiere', 40); for (let i = 0; i < 16; i++) { const u = (p.ph * 2 + hash2(i, 31)) % 1, x = gu[0] + u * 44 * (p.fx * .7 + .3), y = gu[1] + (hash2(i, 32) - .5) * 20 * u, r = 1.5 * (1.2 - u), a = i + f; P.begin().poly([[x + cos(a) * r, y + sin(a) * r], [x + cos(a + 2.3) * r, y + sin(a + 2.3) * r], [x + cos(a + 4) * r, y + sin(a + 4) * r]], { bevel: 0 }).commit(['B', 'C', 'D'][i % 3], { edge: 0, flag: EMIT | NOLINE, ton: .75 }); } }
      return { hand: h, wa: p.wa, head: ap(H, 0, -3), eye: ap(H, 3, -3), mouth: gu, chest: [cx, cy], light: [cx, cy, '#fac440', 40, .4] };
    },
  });

  /* ================= LE DRAGON-CERISIER =================
     Un très vieil arbre qui s'est levé un matin pour voir l'autre côté de la colline. Il a gardé son écorce, ses racines, et son printemps : il perd un pétale à chaque pas. */
  RC.GRAINS['fee-cerisier'] = RC.grains('- - - feuillage');
  /* une touffe de fleurs : des boules qui fondent, des pétales clairs posés dessus */
  function fleurs(P, l, f, b = 0) { P.begin(1.6); for (const [x, y, r] of l) P.ball(x + .3 * sin(f + x), y + .3 * cos(f + y), r * 1.12, r * .92); const id = P.commit('C', { bias: b, shadow: [0, 1, .26], grain: false, tex: (x, y) => { const h = hash2(x >> 1, y >> 1); return h > .8 ? .22 : h < .24 ? -.2 : 0; } }); for (const [x, y, r] of l) for (let i = 0; i < 4; i++) { const a = hash2(round(x * 3) + i, round(y * 3)) * TAU, q = r * .66 * hash2(i, round(x * 5)); P.stamp(['.w.', 'wyw', '.w.'], x + cos(a) * q - .8, y + sin(a) * q * .8 - 1.2, { w: ['C', .96 + b], y: ['gold', .7] }, { on: true }); } return id; }
  espece('fee-cerisier', .86, {
    pen: [214, 144, 104, 116], allure: 'pas', fight: { front: 22, hit: [2, 24], reach: 26, shadow: [58, 8, -2], chips: ['#f29ab0', '#6e4e38'] },
    clips: { repos: calme(32, 0) },
    dessin(P, p, g) {
      const f = p.ph * TAU, v = p.v, dort = p.dort, bas = dort ? 5 : 0, C0 = corps(p, 12, .7), T = (x, y) => ap(C0, x, y + bas), q = (i) => sin(f - i * .8);
      const PT = [T(-33 - v * 5, -38 + q(0)), T(-41 - v * 4, -31 + q(1)), T(-39 - v * 2, -20 + q(2) * .6), T(-28, -14.4), T(-16, -19), T(-5, -24.6), T(6, -22), T(14 + p.lean * 6, -26.4), T(17 + p.lean * 9 + p.tx * .5, -34.6 + p.ty * .5 + bas * .4), T(21 + p.lean * 12 + p.tx, -41 + p.ty + bas * .8)], C = courbe(PT), ray = (u) => { const K0 = [[0, .8], [.16, 1.9], [.34, 3.6], [.52, 5.8], [.64, 6.2], [.76, 6], [.88, 4.4], [1, 3.4]]; let i = 1; while (i < K0.length - 1 && K0[i][0] < u) i++; return lerp(K0[i - 1][1], K0[i][1], smooth(K0[i - 1][0], K0[i][0], u)); };
      const ecorce = (u, k) => { const n = noise(u * .16 + 4, (k + 2) * 3.4), m = noise(u * .5 + 20, (k + 2) * 6); return (n - .5) * .5 + (m > .62 ? .1 : m < .3 ? -.14 : 0); }, bois = { g: 0, tex: ecorce, mue: (u, k) => (k < -.36 && noise(u * .2 + 9, k * 2 + 30) > .5 ? 'D' : null) };
      const br = (l, r0, m = 'A', b = 0) => { const s = spline(l, false, 5); corde(P, s, (u) => lerp(r0, .5, u), m, { edge: 1, bias: b, tex: (x, y) => (hash2(x >> 1, y) > .7 ? -.14 : 0) }); return s; }, dos = (u, x, y) => { const [a, b] = sur(C, u); return [a + x, b + y]; }, w = 1.1 * sin(f), W = -v * 4;
      // la ramée du fond
      const o1 = dos(.5, 0, -3), o2 = dos(.68, 0, -4), o3 = dos(.36, 0, -2); br([o2, [o2[0] + 2, o2[1] - 9], [o2[0] - 2 + W, o2[1] - 18 + w * .4]], 1.7, 'A', -.16); fleurs(P, [[o2[0] - 8 + W, o2[1] - 19 + w, 5], [o2[0] - 1 + W, o2[1] - 23 + w, 5.6], [o2[0] + 6 + W, o2[1] - 18 + w, 4.4]], f, -.22); br([o1, [o1[0] - 4, o1[1] - 9], [o1[0] - 11 + W, o1[1] - 15 + w * .4]], 1.8, 'A', -.12); fleurs(P, [[o1[0] - 18 + W, o1[1] - 13 + w, 4.6], [o1[0] - 11 + W, o1[1] - 19 + w, 6], [o1[0] - 4 + W, o1[1] - 14 + w, 4.6]], f + 1, -.16);
      // les pattes : des racines qui marchent
      const racine = (u, x0, i, loin) => { const [dx, dy] = RC.pas(p, i, 4, 4, 2.4), b = loin ? -.18 : .02, s = sur(C, u), e = [p.x * .4 + x0 + dx, dy + min(0, p.y * .8)], ge = [lerp(s[0], e[0], .5) + (u < .6 ? -2.6 : 2.4), lerp(s[1], e[1], .54)]; P.begin(1.4).limb(s[0], s[1] + 1, 4.2, ge[0], ge[1], 2.7).limb(ge[0], ge[1], 2.7, e[0], e[1] - 3.4, 2).commit('A', { bias: b, shadow: [1, 1, .2], tex: (x, y) => (noise(x * .5, y * .09) - .5) * .4 }); P.begin(.6); for (const [a, c] of [[-4.6, -.5], [5.6, -.6], [2.4, .1], [-1.6, .1]]) { P.limb(e[0], e[1] - 3, 1.5, e[0] + a * .5, e[1] - 1.7, 1.1); P.limb(e[0] + a * .5, e[1] - 1.7, 1.1, e[0] + a, e[1] + c, .5); } P.commit('A', { bias: b + .05 }); if (!loin) for (let j = 0; j < 3; j++) P.dot(ge[0] - 1 + j, ge[1] - 1.4 + (j & 1), 'D', .7); };
      racine(.52, -9, 2, true); racine(.76, 16, 1, true); P.derriere = P.order;
      // la queue : une branche fleurie
      { const [x, y] = PT[0]; br([PT[1], [x + 2, y - 2], [x + 8, y - 5]], 1.2); fleurs(P, [[x + 8, y - 5, 3.2], [x + 2, y - 4, 3.6], [x - 4, y - .6, 3]], f + 2, -.04); } { const a = dos(.14, -1, -1); fleurs(P, [[a[0], a[1], 2.8], [a[0] + 4, a[1] - 2, 2.2]], f + 2); }
      serpent(P, C, ray, 'A', Object.assign({ ventre: 'B', vb: (u) => (u < .3 ? 1.1 : lerp(.66, .3, smooth(.6, .9, u))), plis: 3, shadow: [0, 1, .2] }, bois));
      { const [x, y] = sur(C, .57); P.begin().ball(x, y + .6, 2.5, 3).commit('A', { edge: 1, bias: -.3 }); P.begin().ball(x + .3, y + .8, 1.4, 1.9).commit('G', { edge: 0, glow: .5 + .3 * sin(f) }); P.path(arc(x, y + .6, 3.4, 4, 2.4, 5.6, 9), 'A', .8, { on: true }); } // un nœud du bois, éclairé de l'intérieur
      racine(.5, -17, 0, false);
      if (g.armure >= 0) { const z = (u, k) => { const [x, y, dx, dy] = sur(C, u), r = ray(u) * 1.05; return [x - dy * k * r, y + dx * k * r]; }; RC.plaque(P, g, [z(.69, -.4), z(.74, -.9), z(.83, -.85), z(.89, -.2), z(.89, .7), z(.82, 1.02), z(.73, .98), z(.68, .5)], { bv: 2.4, cv: .7, filet: [z(.71, 0), z(.78, .75), z(.87, .1)] }); }
      // la ramée de devant : le tronc se partage, le printemps se pose dessus
      const n1 = br([o1, [o1[0] - 1, o1[1] - 8], [o1[0] - 8 + W * .6, o1[1] - 13], [o1[0] - 11 + W, o1[1] - 21 + w * .4]], 2.4), n2 = br([[o1[0] - 1, o1[1] - 7], [o1[0] + 5, o1[1] - 14], [o1[0] + 6 + W, o1[1] - 21 + w * .4]], 1.7); br([o3, [o3[0] - 2, o3[1] - 7], [o3[0] - 7 + W, o3[1] - 11]], 1.5);
      const e1 = n1[n1.length - 1], e2 = n2[n2.length - 1]; fleurs(P, [[o3[0] - 10 + W, o3[1] - 10 + w, 3.6], [o3[0] - 5 + W, o3[1] - 13 + w, 4]], f + 3); fleurs(P, [[e1[0] - 7, e1[1] + 3 + w, 4.8], [e1[0] - 1, e1[1] - 2 + w, 6], [e1[0] + 6, e1[1] + 1 + w, 4.6]], f, .02); fleurs(P, [[e2[0] - 4, e2[1] - 2 + w, 4.6], [e2[0] + 3, e2[1] - 3 + w, 5.4], [e2[0] + 8, e2[1] + 2 + w, 3.8]], f + 1, .1);
      // la crinière : des rameaux courts, le long du cou
      for (let i = 0; i < 5; i++) { const u = .78 + i * .045, [x, y, dx, dy] = sur(C, u), r = ray(u), X = x + dy * r * .8 - dx * 3 + W * .3, Y = y - dx * r * .8 - dy * 3; fleurs(P, [[X + dy * 2, Y - dx * 2 + .3 * sin(f + i), 2.6 + .5 * (i & 1)]], f + i, i & 1 ? .08 : -.04); }
      epaule(P, g, ...dos(.76, -1, -2), 3.8, -.6, .9);
      // l'arme, dans une patte de racines
      const e = sur(C, .77), h = [e[0] + 16 + p.hx, e[1] + 6 + p.hy + (dort ? 4 : 0)]; if (g.famille === 'jumelles' && g.arme >= 0) dans(P, xf(h[0] - 8 + p.h2x, h[1] + 4 + p.h2y, p.wb), () => dans(P, xf(0, 0, 0, .96 / RED), () => RIG.armer(P, g, null, 1))); p.wa = arme(P, g, h[0], h[1], p.wa, { k: 1.05 }); const k = RIG.ik(e[0], e[1] + 1, h[0], h[1], 9, 9, -1); P.begin(1.2).limb(e[0], e[1] + 1, 3.8, k.x, k.y, 2.5).limb(k.x, k.y, 2.5, h[0], h[1], 1.8).commit('A', { shadow: [1, 1, .22], bias: .04, tex: (x, y) => (noise(x * .12, y * .5) - .5) * .4 }); serre(P, h[0], h[1], atan2(h[1] - k.y, h[0] - k.x), 1.06, 'A', { og: 'B' }); fleurs(P, [[k.x - 1, k.y + 1.6, 2]], f);
      // la tête : une souche qui a de beaux yeux, deux branches pour bois
      const H = mul(xf(PT[9][0] + 2.4, PT[9][1] - 1.8, p.tilt * 1.1 + p.lean * .3 + (dort ? .2 : 0)), xf(0, 0, 0, .94)), gu = ap(H, 13, 3); P.use(H);
      const corne = (loin) => { const b = loin ? -.18 : 0, s = loin ? .3 : 0; dans(P, xf(0, 0, s), () => { const l = br([[0, 1], [-2, -4], [-7, -8], [-9, -14]], 1.7, 'A', b); br([[-2, -4], [1.4, -8], [1.6, -12]], 1.2, 'A', b); br([[-6.4, -7.4], [-11, -8.4], [-14, -11]], 1, 'A', b); fleurs(P, [[-9, -15, 2.8], [-6, -12.4, 1.8]], f, b); fleurs(P, [[1.8, -12.6, 2.4]], f + 1, b + .06); fleurs(P, [[-14, -11.4, 2.3]], f + 2, b); }); };
      teteOrient(P, p, { M: 'C', S: 'D', corne, crin: .7, barbe: .9, crocs: 0, oreille: 0, yeux: ['gold', .72] }); const id = [P.order]; for (const l of [[[-5, -2], [-1, -3.8], [2, -6]], [[-4, 1], [0, .6], [4, -.6]], [[6, -3], [9, -2.2], [12, -2.6]]]) P.sillon(l, .4, .16); P.dot(-3, -6, 'D', .8); P.dot(-2, -6.6, 'D', .6); P.dot(-1, -6.8, 'D', .9); moustache(P, 12.4, -.4, .8, 20, p, 'D', { b: 1.2, d: 1 }); moustache(P, 13.4, -.8, .2, 18, p, 'D', { b: 1.8, d: 2, bias: .1 }); RC.port(P, g, p, -.6, -2.2, 6.2, -.1); P.use(null);
      // les pétales qui tombent, et ceux qui sont tombés
      for (let i = 0; i < 12; i++) { const u = (p.ph + hash2(i, 13)) % 1, x = -40 + 66 * hash2(i, 14) - v * 20 * u + 4 * sin(u * 6 + i), y = -46 + 46 * u; point(P, x, y, 'C', .6 + .36 * hash2(i, 15), 2); } for (let i = 0; i < 10; i++) point(P, -30 + 56 * hash2(i, 17), -.4 + 1.4 * hash2(i, 18), 'C', .5 + .3 * hash2(i, 19), i & 1 ? 2 : 1);
      souffle(P, p, gu[0], gu[1], 'petale', 44, 'C', 'C');
      return { hand: h, wa: p.wa, head: ap(H, 0, -3), eye: ap(H, 3, -3), mouth: gu, chest: [e[0], e[1]], light: [...dos(.57, 0, 0), '#ffacd8', 26, .4] };
    },
  });

  /* ================= LE DRAGON-LANTERNE =================
     Le dragon d'une fête où tout le monde est rentré dormir. Il n'y avait plus personne aux bâtons : il a continué la parade tout seul. */
  RC.GRAINS['fee-lanterne'] = RC.grains('- - tissu -');
  espece('fee-lanterne', .92, {
    pen: [214, 140, 104, 116], allure: 'flotte', haut: 4, fight: { front: 22, hit: [2, 34], reach: 26, shadow: [56, 7, -4], chips: ['#fac440', '#e8553c'] },
    clips: { repos: calme(32, 3) },
    dessin(P, p, g) {
      const f = p.ph * TAU, v = p.v, dort = p.dort, C0 = corps(p, 30, .7), T = (x, y) => ap(C0, x, y + (dort ? 6 : 0)), q = (i) => 1.8 * sin(f - i * .95), feu = (i) => (dort ? .24 : .5 + .22 * sin(f * 2 - i * .9) + .3 * p.fx);
      // le corps : sept lanternes sur une corde, une vague les traverse
      const PT = [T(-43 - v * 8, -44 + q(0) * 1.4), T(-42 - v * 6, -31 + q(1)), T(-31 - v * 4, -21 + q(2)), T(-18 - v * 2, -25 + q(3)), T(-7, -36 + q(4) * .8), T(4, -35 + q(5) * .5), T(9 + p.lean * 3, -27 + q(6) * .3), T(16 + p.lean * 6 + p.tx * .4, -31 + p.ty * .4), T(20 + p.lean * 9 + p.tx, -39 + p.ty)], C = courbe(PT), LA = [[.1, 3.2], [.22, 4.4], [.35, 5.6], [.49, 6.6], [.64, 7.2], [.79, 6.6]], H = mul(xf(PT[8][0] + 3, PT[8][1] - 2, p.tilt * 1.1 + p.lean * .3 + (dort ? .24 : 0)), xf(0, 0, 0, .98)), gu = ap(H, 13, 3);
      // la queue : des rubans, un grelot
      { const [x, y, dx, dy] = sur(C, 0); for (const [a, l, m] of [[-.34, 17, 'C'], [.3, 21, 'A'], [.9, 15, 'C']]) { const c = chain(x, y, atan2(-dy, -dx) + a, l, 7, .5 + v * .4, .5, f + a * 3, 3); P.begin(.3); for (let i = 0; i < c.length - 1; i++) { const u = i / (c.length - 1), w = 2.4 * sin(PI * (.16 + u * .8)); const dx = c[i + 1][0] - c[i][0], dy = c[i + 1][1] - c[i][1], n = hypot(dx, dy) || 1, X = -dy / n * w, Y = dx / n * w; P.poly([[c[i][0] - X, c[i][1] - Y], [c[i + 1][0] - X, c[i + 1][1] - Y], [c[i + 1][0] + X, c[i + 1][1] + Y], [c[i][0] + X, c[i][1] + Y]], { bevel: .8 }).ball(c[i + 1][0], c[i + 1][1], w * .9, w * .9); } P.commit(m, { edge: 1, bias: a * .08, grain: false }); fil(P, c.map((z) => [z[0], z[1]]), 'gold', .8); } }
      corde(P, C.q, () => .8, 'gold', { edge: 1, bias: -.1 });
      // les pattes, en papier roulé
      const cote = (u, dx, dy, loin, main) => { const [x, y] = sur(C, u), e = main || [x + dx, y + dy + sin(f + u * 9)], a = patte(P, 'A', [x, y + 2], e, 1.9, { sens: -1, bias: loin ? -.2 : -.02, l: 6, crin: loin ? null : 'C', v }); serre(P, e[0], e[1], a, .86, 'A', { bias: loin ? -.2 : 0, og: 'gold' }); }; cote(.35, 5, 12, true); cote(.49, -4, 13, true);
      const e2 = sur(C, .79), h2 = [e2[0] + 11 + p.h2x, e2[1] + 9 + p.h2y]; if (g.famille === 'jumelles' && g.arme >= 0) dans(P, xf(h2[0], h2[1], p.wb, .95), () => dans(P, xf(0, 0, 0, .96 / RED), () => RIG.armer(P, g, null, 1))); cote(.8, 0, 0, true, h2);
      // les lanternes : le papier, la flamme dedans, les cerceaux, la coiffe d'or, le gland
      LA.forEach(([u, r], i) => {
        const [x, y, dx, dy] = sur(C, u), a = atan2(dy, dx), F = feu(i), gl = chain(0, 0, PI / 2 + v * .5 + .16 * sin(f - i), 5 + r * .9, 4, .1, .2, f - i, 2); dans(P, xf(x, y), () => { dans(P, xf(0, r * .9), () => { corde(P, gl, () => .4, 'gold', { edge: 1 }); const z = gl[4]; boule(P, z[0], z[1], 1.2, 1.1, 'gold', { edge: 1 }); for (const k of [-.8, 0, .8]) meche(P, z[0], z[1] + .6, k - v * 3, 4.4 + .4 * r, 1.6, k * .4, 'C', { edge: 1, bias: k * .1 }); }); });
        dans(P, xf(x, y, a), () => { const L = r * 1.02, id = P.begin().ball(0, 0, L, r).commit('A', { shadow: [0, 1, .2], grain: false, bias: -.04 }), z = scaleOf(P.T), [ox, oy] = [P.T[4], P.T[5]], co = cos(a), si = sin(a), MA = BY.G.id, MC = BY.C.id; for (let Y = max(0, P.y0); Y <= min(P.h - 1, P.y1); Y++) for (let X = max(0, P.x0); X <= min(P.w - 1, P.x1); X++) { const k = Y * P.w + X; if (!P._in(k) || P.ord[k] !== id) continue; const px = X + .5 - ox, py = Y + .5 - oy, lx = (px * co + py * si) / z / L, ly = (-px * si + py * co) / z / r, d = hypot(lx, ly * .9), c = lx / max(.2, sqrt(max(.02, 1 - ly * ly))), nb = r < 4 ? 2 : r < 5 ? 2.5 : 3.5, s = abs(((c + 1) * nb / 2 + (nb % 1 ? .25 : 0)) % 1 - .5) * 2 * 7 / nb / (r * z / 7); const n = F - d * .62 + (noise(X * .3, Y * .3 - p.ph * 9) - .5) * .1; if (s < .34) { P.tone[k] = n > .3 ? .5 : .16; } else if (n > .34) { P.mat[k] = MA; P.flag[k] |= EMIT; P.tone[k] = .5 + n * .6; } else if (n > .16) { P.mat[k] = MC; P.flag[k] |= EMIT; P.tone[k] = .56 + n * .9; } else if (n > 0) { P.flag[k] |= EMIT; P.tone[k] = .5 + n; } } for (const s of [-1, 1]) { P.begin(.4).limb(s * L * .93, -r * .42, 1, s * L * .93, r * .42, 1).commit('gold', { edge: 1, bias: .06 }); } });
        if (i > 1) for (const k of [-.6, .6]) { const X = x + dy * r * .9 - dx * k * r * .5, Y = y - dx * r * .9 - dy * k * r * .5; meche(P, X, Y, dy * 4.4 - dx * 3 - v * 3, -dx * 4.4 - dy * 3 + .4 * sin(f + k), 2.8, -.8, 'D', { edge: 1, bias: k * .06 }); }
      });
      if (g.armure >= 0) { const z = (u, k) => { const [x, y, dx, dy] = sur(C, u), r = 7.4; return [x - dy * k * r, y + dx * k * r]; }; RC.plaque(P, g, [z(.71, -.5), z(.75, -1), z(.83, -1), z(.87, -.4), z(.87, .5), z(.82, 1), z(.75, 1), z(.71, .4)], { bv: 2.4, cv: .7, filet: [z(.73, 0), z(.79, .7), z(.85, 0)] }); epaule(P, g, ...(() => { const [x, y] = sur(C, .75); return [x, y - 5]; })(), 3.6, -.4, .85); }
      const e = sur(C, .8), h = [e[0] + 16 + p.hx, e[1] + 2 + p.hy]; p.wa = arme(P, g, h[0], h[1], p.wa, { k: 1.02 }); cote(.81, 0, 0, false, h);
      // la tête : un masque de laque, qui s'allume du dedans
      P.use(H); const corne = (loin) => { const b = loin ? -.2 : .04; corde(P, spline([[0, 1], [-3, -4], [-3, -9], [1, -13]], false, 5), (u) => 1.7 - 1.2 * u, 'gold', { bias: b, edge: loin ? 1 : 2 }); corde(P, spline([[-2.8, -5], [-7, -7], [-9, -11]], false, 4), (u) => 1.2 - .8 * u, 'gold', { edge: 1, bias: b }); if (!loin) { boule(P, 1, -13.4, 1.5, 1.5, 'C', { edge: 1 }); boule(P, -9.2, -11.6, 1.3, 1.3, 'C', { edge: 1 }); } };
      teteOrient(P, p, { A: 'Al', B: 'D', M: 'C', S: 'D', corne, crin: .95, barbe: .9, bec: .16, yeux: ['G', .7] }); for (const [l, m, t] of [[[[-5.4, 0], [-3, -1.4], [-1.4, .4], [-3, 1.6], [-4.4, .8]], 'gold', .85], [[[6, -2.8], [9.6, -2.4], [11, -3.8]], 'gold', .85], [[[-4, -4.6], [-1, -6.4], [2, -5.8]], 'gold', .8], [[[2, 1.4], [6.4, .6], [10, 0], [13.6, .2]], 'gold', .7]]) P.path(l, m, t, { on: true }); P.begin().ball(5.4, -6.6, 1.7, 1.6).commit('G', { glow: .6 + .3 * sin(f * 2), edge: 1 }); if (p.fx > .1 || !dort) { P.dot(0, 0, 'G', .8); P.dot(1.4, .2, 'G', .9); } moustache(P, 12.6, -.4, .8, 18, p, 'gold', { b: 1.3, d: 1 }); moustache(P, 13.4, -.8, .1, 17, p, 'gold', { b: 2, d: 2, bias: .1 }); RC.port(P, g, p, -.6, -2.2, 6.2, -.1); P.use(null);
      for (let i = 0; i < 12; i++) { const u = (p.ph + hash2(i, 23)) % 1, x = -44 + 72 * hash2(i, 24) + 2 * sin(u * 8 + i), y = -16 - 44 * u; point(P, x, y, 'G', .9 - .5 * u); }
      souffle(P, p, gu[0], gu[1], 'feu', 42);
      return { hand: h, wa: p.wa, head: ap(H, 0, -3), eye: ap(H, 3, -3), mouth: gu, chest: [e[0], e[1]], light: [...T(-4, -32), '#ffb43c', 54, .6] };
    },
  });

  /* ================= LE DRAGON D'ENCRE ET DE PAPIER =================
     Une phrase commencée il y a mille ans, sur un rouleau que personne n'a su refermer. Il relit tout, tout le temps ; il a toujours une correction à faire. */
  RC.GRAINS['fee-papier'] = RC.grains('- lin - -');
  /* un signe qui n'existe dans aucune langue : 5 × 5 cases, tracé une fois pour toutes */
  const SIGNES = new Map(); function signe(n) { let s = SIGNES.get(n); if (s) return s; s = new Uint8Array(25); const h = (k) => hash2(n * 7 + k, 211), tr = (x0, y0, x1, y1) => { const m = max(abs(x1 - x0), abs(y1 - y0)) || 1; for (let i = 0; i <= m; i++) s[round(y0 + (y1 - y0) * i / m) * 5 + round(x0 + (x1 - x0) * i / m)] = 1; }; tr(0, h(1) < .5 ? 0 : 1, 4, h(1) < .5 ? 0 : 1); const c = 1 + floor(h(2) * 3); tr(c, 0, c, 4); if (h(3) < .6) tr(c, 2, 4, 4); else tr(4, 2, 4, 4); if (h(4) < .6) tr(c, 2, 0, 4); else tr(0, 2, 0, 3); if (h(5) < .5) tr(1, 3, 3, 3); SIGNES.set(n, s); return s; }
  /* une bande de papier le long de C, haute de « ht », vue de face quand elle avance, de dos quand elle revient */
  function bande(P, C, a, b, ht, o = {}) {
    const T = P.T, z = scaleOf(T), { q, s, L } = C, w = P.w; P.begin(); const pose = (A, B, ha, hb, u0, u1, nx) => { const x0 = min(A[0], B[0]), x1 = max(A[0], B[0]); if (x1 - x0 < .01) return; for (let x = max(0, floor(x0 - .5)); x <= min(P.w - 1, ceil(x1 + .5)); x++) { const t = clamp((x + .5 - A[0]) / (B[0] - A[0]), 0, 1), y0 = lerp(A[1], B[1], t), h = lerp(ha, hb, t); for (let y = max(0, floor(y0)); y < min(P.h, y0 + h); y++) { const i = y * w + x; if (P.gen[i] === P.g) continue; P.gen[i] = P.g; P.S[i] = 1; P.X[i] = nx; P.Y[i] = 0; P.U[i] = lerp(u0, u1, t); P.V[i] = clamp((y + .5 - y0) / h, 0, 1); if (x < P.x0) P.x0 = x; if (x > P.x1) P.x1 = x; if (y < P.y0) P.y0 = y; if (y > P.y1) P.y1 = y; } } }, ceil = Math.ceil;
    for (let j = 1; j < q.length; j++) { const u0 = s[j - 1] / L, u1 = s[j] / L; if (u1 < a || u0 > b) continue; const A = ap(T, ...q[j - 1]), B = ap(T, ...q[j]), dx = B[0] - A[0], n = hypot(dx, B[1] - A[1]) || 1; pose(A, B, ht(u0) * z, ht(u1) * z, s[j - 1], s[j], clamp((B[1] - A[1]) / n, -.9, .9) * .7); }
    P.x0 = max(0, P.x0 - 1); P.y0 = max(0, P.y0 - 1); P.x1 = min(P.w - 1, P.x1 + 1); P.y1 = min(P.h - 1, P.y1 + 1);
    const ink = BY.A.id, rg = BY.D.id, dos = o.dos, id = P.commit('B', { grain: false, bias: (o.bias || 0) + (dos ? -.2 : .04), shadow: [0, 1, .24], tex: (x, y) => { const i = floor(y) * w + floor(x), k = P.V[i]; return (noise(P.U[i] * .5, k * 5) - .5) * .12 - (k > .86 ? .1 : 0) + (k < .1 ? .1 : 0); } });
    for (let y = P.y0; y <= P.y1; y++) for (let x = P.x0; x <= P.x1; x++) { const i = y * w + x; if (!P._in(i) || P.ord[i] !== id) continue; const u = P.U[i], k = P.V[i], h = ht(u / L), H = k * h; if (H < 1.1 || h - H < 1.1) { if (H > .3 && h - H > .3) { P.mat[i] = rg; P.tone[i] = (dos ? .4 : .56); } continue; } if (dos) { if (((u * .5 + H * .5) % 3 + 3) % 3 < .5 || ((u * .5 - H * .5) % 3 + 3) % 3 < .5) { P.mat[i] = rg; P.tone[i] = .42; } continue; }
      const e = (h - 3) / 2, r = floor((H - 1.5) / e), lv = ((H - 1.5) / e - r) * 6, c = floor(u / e), lu = (u / e - c) * 6; if (r < 0 || r > 1 || lv >= 5 || lu >= 5) continue; const S = signe(c * 2 + r + 5 + (o.g || 0)); if (S[floor(lv) * 5 + floor(lu)]) { const vif = o.vif != null && abs(u / L - o.vif) < .05; P.mat[i] = vif ? BY.G.id : ink; P.tone[i] = vif ? .5 : .2; if (vif) P.flag[i] |= EMIT; } }
    return id;
  }
  espece('fee-papier', .88, {
    pen: [212, 140, 100, 116], allure: 'flotte', haut: 3, fight: { front: 20, hit: [2, 32], reach: 24, shadow: [48, 6, 0], chips: ['#f8ecd4', '#1b182c'] },
    clips: { repos: calme(32, 2.6) },
    dessin(P, p, g) {
      const f = p.ph * TAU, v = p.v, dort = p.dort, C0 = corps(p, 26, .7), T = (x, y) => ap(C0, x, y - 6.5 + (dort ? 5 : 0)), q = (i) => sin(f - i * .9);
      // le rouleau : il se déroule du bas, revient sur lui-même, repart, et finit par une tête
      const PT = [T(-31 - v * 4, -14 + q(0)), T(-18 - v * 3, -11 + q(1) * 1.4), T(0 - v * 2, -14 + q(2) * 1.2), T(15 - v, -17 + q(3)), T(20.6 - v, -21 + q(3)), T(12 - v, -25.6 + q(4)), T(-6 - v * 3, -25 + q(5) * 1.2), T(-21 - v * 5, -29 + q(6)), T(-25 - v * 5, -34 + q(6)), T(-17 - v * 4, -39 + q(7)), T(-3, -39 + q(8) * .8), T(8 + p.lean * 6, -42 + p.ty * .6), T(16 + p.lean * 9 + p.tx, -46 + p.ty)], C = courbe(PT, 7), ht = (u) => lerp(10.6, 7.6, smooth(.6, 1, u)), tour = []; for (let j = 1; j < C.q.length; j++) if (j > 1 && (C.q[j][0] - C.q[j - 1][0]) * (C.q[j - 1][0] - C.q[j - 2][0]) < 0) tour.push(C.s[j - 1] / C.L); const [t1, t2] = [tour[0] || .38, tour[1] || .7], vif = dort ? null : p.fx > .1 ? (p.ph * 2) % 1 : p.ph;
      const H = mul(xf(PT[12][0] + 3, PT[12][1] + 2, p.tilt * 1.2 + p.lean * .3 + (dort ? .26 : 0)), xf(0, 0, 0, 1)), gu = ap(H, 13, 3);
      // une grande trace de pinceau, derrière : son élan
      { const e = spline([T(-34 - v * 8, -40), T(-27 - v * 6, -48 + q(1)), T(-10 - v * 4, -51.4 + q(2)), T(6, -49), T(14, -44)], false, 8), n = e.length - 1; P.begin(.8); for (let i = 0; i < n; i++) { const u = i / n; P.limb(e[i][0], e[i][1], 3.4 * sin(PI * Math.pow(u, .7)) + .3, e[i + 1][0], e[i + 1][1], 3.4 * sin(PI * Math.pow((i + 1) / n, .7)) + .3); } P.commit('A', { edge: 1, grain: false, bias: -.04, tex: (x, y) => (noise(x * .09, y * .9) > .62 ? .34 : 0) }); for (let i = 0; i < 8; i++) { const [x, y] = T(-42 + 20 * hash2(i, 41) - v * 6, -36 - 16 * hash2(i, 42)); P.begin().ball(x, y, .7 + hash2(i, 43), .6 + hash2(i, 43)).commit('A', { edge: 0 }); } }
      bande(P, C, t1, t2, ht, { dos: true, bias: -.04 }); 
      // le bâton du rouleau, au bout de la queue
      bande(P, C, 0, t1, ht, { vif, g: 3 }); { const [x, y] = PT[0]; P.begin(.4).limb(x - 1, y - 2, 2.6, x - 1, y + 12.6, 2.6).commit('B', { bias: -.02, shadow: [1, 0, .2], tex: (X) => (((X | 0) % 3) ? 0 : -.14) }); for (const k of [-3.4, 14]) { P.begin().ball(x - 1, y + k, 1.8, 1.6).commit('D', { edge: 1 }); P.begin().ball(x - 1, y + k + (k < 0 ? -1.8 : 1.8), 1.1, 1).commit('gold', { edge: 1 }); } const c = chain(x - 1, y + 16.4, PI / 2 + v * .5, 3.6, 5, .1, .3, f, 2); corde(P, c, () => .5, 'D', { edge: 1 }); for (const k of [-.7, 0, .7]) meche(P, c[5][0], c[5][1], k - v * 3, 3.6, 1.6, k * .4, 'D', { edge: 1, bias: .06 }); }
      // les pattes : quatre coups de pinceau
      const trait = (x, y, e, b, mn) => { P.begin(.8).limb(x, y, 2.6, lerp(x, e[0], .5) + (mn ? 0 : -2), lerp(y, e[1], .5) + 2.6, 1.6).limb(lerp(x, e[0], .5) + (mn ? 0 : -2), lerp(y, e[1], .5) + 2.6, 1.6, e[0], e[1], 1.5).commit('A', { bias: b, shadow: [0, 1, .16], grain: false, tex: (X, Y) => (noise(X * .2, Y * .8) > .7 ? .24 : 0) }); serre(P, e[0], e[1], atan2(e[1] - y, e[0] - x), .86, 'A', { bias: b + .06, og: 'B' }); }; { const [x, y] = sur(C, .2), [X, Y] = sur(C, .1); trait(x, y + 8, [x + 6, y + 13.4 + q(2)], .06); trait(X, Y + 8, [X - 2, Y + 13 + q(3)], .1); }
      const e2 = sur(C, t2 + (1 - t2) * .66), h2 = [e2[0] + 17 + p.h2x, e2[1] + 12 + p.h2y]; if (g.famille === 'jumelles' && g.arme >= 0) dans(P, xf(h2[0], h2[1], p.wb, .95), () => dans(P, xf(0, 0, 0, .96 / RED), () => RIG.armer(P, g, null, 1))); trait(e2[0] + 2, e2[1] + 6, h2, -.06, true);
      bande(P, C, t2, 1, ht, { vif, g: 9 });
      { const [x, y] = sur(C, t2 + (1 - t2) * .2); franc(P, [[x - 2.8, y + 2.4], [x + 2.8, y + 2.2], [x + 2.8, y + 7.8], [x - 2.8, y + 8]], 'D', { edge: 0, bias: .06 }, 0); for (const l of [[[x - 1.6, y + 3.6], [x + 1.4, y + 3.6], [x + 1.4, y + 6.6]], [[x - 1.6, y + 5], [x - 1.6, y + 6.6], [x, y + 6.6]]]) P.path(l, 'B', .9); } // le sceau
      if (g.armure >= 0) { const z = (u, k) => { const [x, y] = sur(C, t2 + (1 - t2) * u); return [x, y + k * ht(1)]; }; RC.plaque(P, g, [z(.5, -.08), z(.68, -.16), z(.86, -.06), z(.88, .7), z(.76, 1.2), z(.62, 1.24), z(.5, .8)], { bv: 2.2, cv: .6, filet: [z(.56, .3), z(.7, .9), z(.84, .3)] }); epaule(P, g, ...z(.6, .2), 3.5, -.4, .85); }
      const e = sur(C, t2 + (1 - t2) * .72), h = [e[0] + 18 + p.hx, e[1] + 10 + p.hy]; p.wa = arme(P, g, h[0], h[1], p.wa, { k: 1.02 }); trait(e[0], e[1] + 7, h, .08, true);
      // la tête : du papier plié, une crinière d'encre, un œil rouge
      P.use(H); const enc = (x, y, a, l, w, b, d) => { const z = a + .1 * sin(f + d) - v * .3; meche(P, x, y, cos(z) * l, sin(z) * l, w, b, 'A', { edge: 1, grain: false, tex: (X, Y) => (noise(X * .16, Y * .7 + d * 9) > .66 ? .28 : 0) }); };
      for (const [x, y, a, l, w, b] of [[-1, -5, -2.1, 15, 4.4, 2], [1.6, -5, -1.72, 11, 3.4, 2]]) { enc(x, y, a + .24, l, w, b, x); } for (const [x, y, a, l, w, b] of [[-3, -5, -2.5, 16, 5, 2], [-5, -3, -2.86, 19, 6, 1.4], [-5.4, 0, 3.2, 20, 6, -1], [-4.6, 3, 2.86, 16, 5.4, -1.6], [-2.4, 5, 2.5, 12, 4.4, -1.4]]) enc(x, y, a, l, w, b, y);
      const pli = (l, nx, ny, b, m = 'B') => P.begin().poly(l, { bevel: 0, flat: [nx, ny] }).commit(m, { edge: 1, grain: false, bias: b }), o = ouverture(p, .1); dans(P, xf(-2.4, 2.2, o), () => { pli([[-3, -.4], [5, .4], [4, 4.6], [-2, 4]], 0, .5, -.14); pli([[5, .4], [13, -.8], [11, 2.4], [4, 4.6]], .2, .5, -.04); if (o > .14) franc(P, [[1, -.4], [12, -1], [5, .6]], 'D', { edge: 0 }, 0); for (const [x, d] of [[8, 0], [5, 1]]) { const c = chain(x, 3, PI / 2 + v * .6, 11 - d * 2, 5, .2, .26, f + d, 2.4); for (let i = 0; i < 5; i++) { const [a, b] = c[i], [X, Y] = c[i + 1]; franc(P, [[a - 1.5, b], [a + 1.5, b], [X + 1.5, Y], [X - 1.5, Y]], 'B', { edge: i ? 0 : 1, bias: .06 - d * .1 - (i & 1) * .06 }, 0); } for (let i = 0; i < 4; i++) P.dot(lerp(c[i][0], c[i + 1][0], .5), lerp(c[i][1], c[i + 1][1], .5), 'D', .5); } });
      pli([[-7, 1], [-5.4, -5.4], [-.6, -1], [-2.4, 4.6]], -.4, .1, -.1); pli([[-5.4, -5.4], [1.4, -7.2], [5, -4], [-.6, -1]], 0, -.6, .1); pli([[-.6, -1], [5, -4], [7, 1], [1, 2.6], [-2.4, 4.6]], .1, .2, .02); pli([[5, -4], [11, -4.6], [15.4, -2], [9, -1.6]], .1, -.6, .12); pli([[5, -4], [9, -1.6], [7, 1]], 0, .1, -.06); pli([[9, -1.6], [15.4, -2], [14, 1], [7, 1]], .3, .3, 0); pli([[11, -4.6], [13, -7], [15.4, -2]], .4, -.2, .06);
      franc(P, [[-5, -5.6], [-9, -11], [-2.4, -6.6]], 'B', { edge: 1, bias: -.06 }, .4); P.dot(13.4, -2.4, 'A', .2); P.dot(12.8, -2.2, 'A', .2); for (const [x, l] of [[12.4, 3], [9.6, 1.8], [7.6, 1.6]]) P.begin().poly([[x - .8, .8], [x + .8, .8], [x, .8 + l]], { bevel: 0 }).commit('B', { edge: 1, bias: .1 });
      regard(P, 3.4, -2.6, p.oeil, { c: ['G', .5] }); enc(6.6, -4.4 + (p.oeil === 'angry' ? 1 : 0), PI + .32, 9.6, 3, 1.2, 4); P.path([[-3.6, -1.6], [-1.6, -.6], [-3, 1.4]], 'D', .6); P.dot(1, -6, 'D', .6); P.dot(1.6, -5.6, 'D', .6); P.dot(1, -5.2, 'D', .5); moustache(P, 13.4, -1, .9, 17, p, 'A', { b: 1.1, d: 1, r: 1 }); moustache(P, 14, -1.4, .1, 18, p, 'A', { b: 2, d: 2, r: 1 }); RC.port(P, g, p, -.4, -1.6, 6, -.1); P.use(null);
      souffle(P, p, gu[0], gu[1], 'encre', 42, 'A'); if (p.fx > .2) for (let i = 0; i < 5; i++) { const u = (p.ph * 2 + i / 5) % 1, x = gu[0] + 8 + u * 38 * p.fx, y = gu[1] + 9 * sin(i * 2.4) * u, S = signe(i + 20); for (let k = 0; k < 25; k++) if (S[k]) point(P, x + (k % 5) * .8, y + floor(k / 5) * .8, 'G', .6); }
      return { hand: h, wa: p.wa, head: ap(H, 0, -3), eye: ap(H, 3, -3), mouth: gu, chest: [e[0], e[1] + 5] };
    },
  });

  /* ================= LE CERF-DRAGON =================
     Des pattes de cerf, des écailles, une crinière de flammes douces. Il marche sans coucher l'herbe, n'apparaît que chez les gens honnêtes, et vérifie, une fois, si c'est bien le cas. */
  RC.GRAINS['fee-cerf'] = RC.grains('- - - -');
  espece('fee-cerf', .84, {
    pen: [196, 142, 88, 118], allure: 'pas', fight: { front: 20, hit: [2, 30], reach: 26, shadow: [44, 7, 0], chips: ['#fadc70', '#8038aa'] },
    clips: { repos: calme(28, 0) },
    dessin(P, p, g) {
      const f = p.ph * TAU, v = p.v, dort = p.dort, bas = dort ? 12 : 0, C0 = corps(p, 16, .8), T = (x, y) => ap(C0, x, y + bas), sol = min(0, p.y * .85), PX = p.x * .4;
      const PT = [T(-15, -30.6), T(-10, -31.4), T(0, -29.4), T(9, -30.4), T(14 + p.lean * 4, -36), T(15.6 + p.lean * 8 + p.tx * .5, -43.4 + p.ty * .5), T(18 + p.lean * 12 + p.tx, -49.4 + p.ty)], C = courbe(PT), ray = (u) => { const K0 = [[0, 4.4], [.16, 5.8], [.38, 5], [.58, 6.6], [.76, 4.8], [1, 2.9]]; let i = 1; while (i < K0.length - 1 && K0[i][0] < u) i++; return lerp(K0[i - 1][1], K0[i][1], smooth(K0[i - 1][0], K0[i][0], u)); };
      const cr = sur(C, .14), ep = sur(C, .56), H = mul(xf(PT[6][0] + 2.4, PT[6][1] - 1.4, p.tilt * 1.2 + p.lean * .3 + (dort ? .24 : .04)), xf(0, 0, 0, .78)), gu = ap(H, 13, 3);
      // une flamme douce : trois tons, qui penche avec le vent
      const flam = (x, y, a, l, w, d, m = 'C') => { const z = a + .16 * sin(f + d) - v * .3; meche(P, x, y, cos(z) * l, sin(z) * l, w, 1.2 * sin(f + d * 2) - .8, m, { edge: 1, bias: -.06 }); meche(P, x, y, cos(z + .06) * l * .62, sin(z + .06) * l * .62, w * .56, .5 * sin(f + d * 2) - .4, 'G', { edge: 0, glow: .56 }); };
      // un brin d'arc-en-ciel de nuage sous chaque sabot
      const pas4 = [0, 1, 2, 3].map((i) => RC.pas(p, [0, .5, .25, .75][i] * 4, 4, 6, 5));
      const patteFine = (arr, loin, i) => { const [dx, dy] = pas4[i], b = loin ? -.2 : 0, s = arr ? [cr[0] + (loin ? 4 : 0), cr[1] + 1] : [ep[0] + (loin ? 3 : -.6), ep[1] + 2], e = [PX + (arr ? (loin ? -8.6 : -15.4) : loin ? 13 : 6) + dx + (dort ? (arr ? 5 : -4) : 0), sol + dy], H0 = e[1] - s[1];
        const A = arr ? [[s[0] + 3.4, s[1] + H0 * .32], [e[0] - 3.4 - max(0, -dy) * .5, s[1] + H0 * .6], [e[0] - .8, e[1] - 4.4]] : [[s[0] - 1.4, s[1] + H0 * .28], [e[0] + .6 + max(0, -dy) * .8, s[1] + H0 * .58], [e[0] - .4, e[1] - 4.2]];
        P.begin(1).galbe(s[0], s[1], arr ? 4.8 : 3.8, A[0][0], A[0][1], arr ? 3 : 2.5, 'cuisse').galbe(A[0][0], A[0][1], arr ? 2.8 : 2.4, A[1][0], A[1][1], 1.5, 'mollet').limb(A[1][0], A[1][1], 1.45, A[2][0], A[2][1], 1.05).limb(A[2][0], A[2][1], 1.2, e[0] + .4, e[1] - 2.4, 1.1).commit('A', { bias: b, shadow: [1, 1, .2], grain: false }); const id = [P.order]; if (!loin) for (const u of [.3, .5, .7]) P.sillon([[lerp(s[0], A[0][0], u) - 2.4, lerp(s[1], A[0][1], u) + .4], [lerp(s[0], A[0][0], u), lerp(s[1], A[0][1], u) + 1.8], [lerp(s[0], A[0][0], u) + 2.4, lerp(s[1], A[0][1], u) + .4]], .4, .16, id);
        franc(P, [[e[0] - 1.4, e[1] - 2.8], [e[0] + 1.6, e[1] - 2.8], [e[0] + 3, e[1]], [e[0] - 1.4, e[1]]], 'gold', { bias: b }, .8); flam(A[1][0] - .6, A[1][1], PI + (arr ? .5 : .7), loin ? 5 : 7, 2.8, i + 3); if (!p.ma && !loin) for (const k of [-4.6, -3, 4, 5.6, 7]) { const l = 2.4 + 2.2 * hash2(k * 9 + 60, i), b = .5 * sin(f + k); fil(P, [[e[0] + k, 0], [e[0] + k + b * .5, -l]], 'hVert', .5); point(P, e[0] + k + b * .6, -l - .5, 'G', .5 + .4 * sin(f * 2 + k)); } };
      patteFine(true, true, 1); patteFine(false, true, 2); P.derriere = P.order;
      // la queue : une cascade de flammes
      { const c = chain(PT[0][0] - 3, PT[0][1] - 1, PI * 1.08 + v * .3, 17, 7, -1.5 + v * .7, .3, f, 2.4); corde(P, c, (u) => 1.8 - u * .7, 'A', {}); for (let i = 2; i <= 7; i++) for (const s of [-1, 1]) flam(c[i][0], c[i][1], c[i][2] + s * .6, 5 + i * .9, 3, i + s); flam(c[7][0], c[7][1], c[7][2], 13, 4.4, 9); }
      // la crinière du dos et du cou
      for (let i = 0; i < 17; i++) { const u = .06 + i / 17 * .92, [x, y, dx, dy] = sur(C, u), r = ray(u), t = i / 17; flam(x + dy * r * .74, y - dx * r * .74, atan2(-dx, dy) - 1.02 + .3 * (1 - t), 4.4 + 7.4 * t, 3.4, i * 1.3); }
      serpent(P, C, ray, 'A', { ventre: 'B', vb: (u) => lerp(.56, .16, smooth(.5, .86, u)), e: 2.5, rangs: 5, g: 1.7, plis: 2.4, shadow: [0, 1, .2], mue: (u, k) => (k < -.34 + .16 * sin(u * .8) ? 'D' : null) });
      patteFine(true, false, 0);
      if (g.armure >= 0) { const z = (u, k) => { const [x, y, dx, dy] = sur(C, u), r = ray(u) * 1.06; return [x - dy * k * r, y + dx * k * r]; }; RC.plaque(P, g, [z(.5, -.3), z(.57, -.85), z(.68, -.9), z(.78, -.4), z(.79, .6), z(.7, 1.04), z(.58, 1.02), z(.49, .5)], { bv: 2.2, cv: .7, filet: [z(.53, .1), z(.63, .75), z(.74, .1)] }); }
      // la patte levée, et le ruban de lumière qui porte l'arme
      const s = [ep[0] + 2, ep[1] + 2], ge = [s[0] + 7.4 + p.hx * .3, s[1] + 6 + p.hy * .3], bo = [ge[0] + 1.4, ge[1] + 8]; P.begin(1).galbe(s[0], s[1], 4, ge[0], ge[1], 2, 'cuisse').galbe(ge[0], ge[1], 1.9, bo[0], bo[1], 1.2, 'mollet').commit('A', { shadow: [1, 1, .22], grain: false }); franc(P, [[bo[0] - 1.4, bo[1] - .4], [bo[0] + 1.4, bo[1] - .8], [bo[0] + 1.8, bo[1] + 2.4], [bo[0] - 2, bo[1] + 2.6]], 'gold', {}, .8); flam(ge[0] - 1, ge[1], 2.6, 6.4, 2.6, 5);
      const h = [ep[0] + 19 + p.hx, ep[1] - 1 + p.hy + (dort ? 6 : 0)]; if (g.arme >= 0 || p.fx > .1) { const R = (d) => spline([[ep[0] - 1, ep[1] - 5], [ep[0] + 5, ep[1] - 9 + d + sin(f)], [ep[0] + 12, ep[1] - 2 + d - sin(f)], [h[0] - 3, h[1] - 3], [h[0] + 1.6, h[1]], [h[0] - 1, h[1] + 3], [h[0] - 5 - v * 3, h[1] + 7 + sin(f + 1)], [h[0] - 3 - v * 5, h[1] + 13 + sin(f + 2)]], false, 5); corde(P, R(0), (u) => .34 + .5 * abs(sin(u * 8 + f)), 'G', { glow: .5, edge: 0 }); corde(P, spline([[ep[0] - 2, ep[1] - 3], [ep[0] + 6, ep[1] + sin(f + 2)], [ep[0] + 12, ep[1] - 7 - sin(f)], [h[0] + 1, h[1] - 3], [h[0] - 2, h[1] + 1], [h[0] + 3, h[1] + 5 + sin(f)], [h[0] + 2 - v * 4, h[1] + 12 + sin(f + 3)]], false, 5), (u) => .3 + .4 * abs(cos(u * 8 + f)), 'G', { glow: .72, edge: 0 }); for (let i = 0; i < 5; i++) { const u = (p.ph + i / 5) % 1; eclat(P, lerp(ep[0], h[0], u), lerp(ep[1] - 5, h[1], u) + 3 * sin(u * 9 + i), 'G', .9, i & 1 ? 1 : 2); } }
      if (g.famille === 'jumelles' && g.arme >= 0) dans(P, xf(h[0] - 8 + p.h2x, h[1] + 6 + p.h2y, p.wb, .95), () => dans(P, xf(0, 0, 0, .96 / RED), () => RIG.armer(P, g, null, 1))); p.wa = arme(P, g, h[0], h[1], p.wa, { k: 1 }); if (g.arme >= 0) { const c = cos(p.wa), z = sin(p.wa); for (const d of [-1.6, .8]) corde(P, [[h[0] + c * d - z * 2, h[1] + z * d + c * 2], [h[0] + c * (d + 1) + z * 2, h[1] + z * (d + 1) - c * 2]], () => .6, 'G', { glow: .8, edge: 0 }); }
      epaule(P, g, ep[0] - 1.4, ep[1] - 2.4, 3.6, -.5, .85);
      // la tête, la ramure
      P.use(H); const corne = (loin) => ramure(P, 'gold', 1.24, { a: loin ? .36 : .02, bias: loin ? -.22 : .02, r: 1.2, l: [[[0, 0], [-3, -3.4], [-4.4, -8], [-2.6, -13], [1.4, -16.4]], [[-3.2, -4], [-7, -5.4], [-9.4, -9]], [[-4.4, -8], [-8, -11], [-8.6, -15]], [[-3.4, -11.6], [-5.6, -15], [-4.6, -18.6]], [[-1.4, -1.8], [2, -4.4], [3.4, -7.6]]] });
      if (!dort) for (const [x, y, a, l, d] of [[-4, -4, -2.6, 10, 1], [-5, -1, 3.1, 12, 2], [-4.4, 2.4, 2.7, 10, 3]]) flam(x, y, a, l, 4.4, d);
      teteOrient(P, p, { M: 'C', S: 'C', corne, crin: 0, barbe: 1.2, crocs: 0, yeux: ['iris', .8], crane: [[-5.4, 3.2], [-6.4, -1.4], [-4.8, -5.4], [-1.2, -7], [2.4, -6.2], [5.4, -4], [8.8, -3.4], [11.6, -3.6], [14, -2.4], [14.6, -.2], [12.6, 1], [9.4, .7], [6.6, 1.5], [3.4, 1.4], [.6, 2.6], [-2.6, 4.2]] }); point(P, 0, -5, 'G', .95, 2); moustache(P, 12.4, -.4, .7, 15, p, 'C', { b: 1.3, d: 1 }); RC.port(P, g, p, -.6, -1.8, 6, -.1); P.use(null);
      for (let i = 0; i < 8; i++) { const u = (p.ph + hash2(i, 53)) % 1; point(P, -30 + 46 * hash2(i, 54) - v * 12 * u, -20 - 40 * u, 'G', .9 - .4 * u); }
      souffle(P, p, gu[0], gu[1], 'lumiere', 40);
      return { hand: h, wa: p.wa, head: ap(H, 0, -4), eye: ap(H, 3, -3), mouth: gu, chest: [ep[0], ep[1]], light: [ep[0], ep[1] - 6, '#fac440', 34, .4] };
    },
  });
});
