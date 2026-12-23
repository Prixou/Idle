/* recrues-dragons1.js : les dragons des ténèbres. Dix corps, dix silhouettes, une seule boîte à outils (tuyau d'écailles, voilure, tête, serres, souffle).
   Ils sont dessinés pour le trait fin (k 1,5 à 1,7) : un dragon tient dans 55 unités de haut et 75 de large. Regard vers la droite, origine au sol.
   Chacun montre l'arme forgée (patte, gueule ou queue) et l'armure (plaques au poitrail et à l'épaule). */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { RC, xf, mul, ap, ik, chain, spline, clamp, lerp, hash2, noise, scaleOf } = RIG, { K } = RIG.CLIPS, { dans } = RC;
  const { sin, cos, min, max, abs, floor, hypot, atan2, asin, PI } = Math, TAU = PI * 2;

  /* ================= GRAINS ================= (u : le long du corps, v : en travers ; une écaille = une unité) */
  Object.assign(RIG.GRAIN, {
    dnEcaille: (u, v) => { const a = floor(v), x = u + (a & 1) * .5, i = floor(x), f = x - i, d = hypot(f - .3, v - a - .5); return (d > .5 ? -.19 : f < .3 ? .08 : 0) + (hash2(i + 40, a + 70) - .5) * .1; },
    dnVentre: (u) => { const f = u * .46 - floor(u * .46); return f < .26 ? -.3 : f < .5 ? .13 : 0; },
    dnVoile: (u, v) => (noise(u * .2 + 3, v * .2 + 8) - .5) * .22 + (noise(u * .7, v * .7 + 20) > .68 ? -.08 : 0),
    dnOs: (u, v) => (noise(u * .5 + 5, v * 1.4) - .5) * .24 + (noise(u * 1.4, v * 1.4 + 30) > .74 ? -.16 : 0),
    dnRoche: (u, v) => { const n = noise(u * .34 + 9, v * .34 + 2), m = noise(u * .9 + 4, v * .9 + 44); return (n - .5) * .34 + (m > .7 ? .1 : m < .28 ? -.16 : 0); },
  });

  /* ================= LA BOÎTE À OUTILS ================= */
  /* une ligne lisse dont chaque point porte son rayon : [[x, y, r], …] */
  function lis(p, div = 5) {
    const out = [], n = p.length, g = (i) => p[clamp(i, 0, n - 1)];
    for (let i = 0; i < n - 1; i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); for (let j = 0; j < div; j++) { const t = j / div, t2 = t * t, t3 = t2 * t; out.push([0, 1, 2].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); } }
    out.push(p[n - 1].slice()); return out;
  }
  /* un corps de serpent : le tuyau d'une ligne lissée. o : { v0, v1 : la bande à peindre en travers (−1 le dos, 1 le ventre), e : taille d'une écaille } */
  function tuyau(P, L, o = {}) {
    const T = P.T, s = scaleOf(T), w = P.w, g = P.g, e = o.e || 2.1, v0 = o.v0 == null ? -9 : o.v0, v1 = o.v1 == null ? 9 : o.v1, im = T[0] * T[3] - T[1] * T[2] < 0 ? -1 : 1, Q = L.map((p) => { const q = ap(T, p[0], p[1]); return [q[0], q[1], max(.35, p[2]) * s]; }); let u = 0;
    for (let i = 1; i < Q.length; i++) {
      const a = Q[i - 1], b = Q[i], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-6, l = Math.sqrt(L2), r = max(a[2], b[2]), [x0, y0, x1, y1] = P._box(min(a[0], b[0]) - r, min(a[1], b[1]) - r, max(a[0], b[0]) + r, max(a[1], b[1]) + r);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + .5 - a[0], py = y + .5 - a[1], t = clamp((px * dx + py * dy) / L2, 0, 1), qx = px - dx * t, qy = py - dy * t, d = hypot(qx, qy), R = a[2] + (b[2] - a[2]) * t, sd = R - d; if (sd <= 0) continue;
        const v = (dx * qy - dy * qx < 0 ? -1 : 1) * im * d / R; if (v < v0 || v > v1) continue; const j = y * w + x; if (P.gen[j] === g && P.S[j] >= sd) continue;
        P.gen[j] = g; P.S[j] = sd; P.X[j] = qx / R * .985; P.Y[j] = qy / R * .985; P.U[j] = (u + t * l / s) / e; P.V[j] = asin(clamp(v, -1, 1)) * R / s / e;
      }
      u += l / s;
    }
    return P;
  }
  /* le corps complet : écailles, puis plaques du ventre. Rend le numéro de pièce */
  function serpent(P, L, m = 'A', v = 'B', o = {}) {
    P.begin(); tuyau(P, L, o); const id = P.commit(m, { grain: o.grain || 'dnEcaille', bias: o.bias || 0, edge: o.edge, shadow: o.sh || [1, 2, .2], tex: o.tex });
    if (v) { const q = o.vv == null ? .3 : o.vv; P.begin(); tuyau(P, L, o.dos ? { v1: -q, e: o.ev || 2 } : { v0: q, e: o.ev || 2 }); P.commit(v, { only: [id], grain: 'dnVentre', bias: (o.bias || 0) + (o.bv == null ? -.06 : o.bv) }); }
    return id;
  }
  /* le point n° u (0 à 1) d'une ligne : [x, y, angle, rayon] ; bord : le même, décalé jusqu'au dos (−1) ou au ventre (1) */
  const sur = (L, u) => { const x = clamp(u, 0, 1) * (L.length - 1), i = min(L.length - 2, floor(x)), f = x - i, a = L[i], b = L[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), atan2(b[1] - a[1], b[0] - a[0]), lerp(a[2], b[2], f)]; };
  const bord = (L, u, c = -1, k = 1) => { const q = sur(L, u); return [q[0] - sin(q[2]) * q[3] * c * k, q[1] + cos(q[2]) * q[3] * c * k, q[2], q[3]]; };
  const tri = (P, a, b, c, m, o, bv = 1) => { P.begin().poly([a, b, c], { bevel: bv }).commit(m, o); };
  /* une corne ou une griffe : racine, vecteur, largeur, courbure */
  const corne = (P, x, y, dx, dy, w, c, m = 'D', o) => { P.begin().lock(x, y, dx, dy, w, c).commit(m, Object.assign({ grain: 'dnOs' }, o)); };
  /* la crête : n lames le long du dos, de u0 à u1 ; h(t) : hauteur ; inc : penchées vers la queue */
  function crete(P, L, n, u0, u1, h, o = {}) {
    for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0, u = lerp(u0, u1, t), q = bord(L, u, o.c || -1, .84), H = typeof h === 'function' ? h(t) : h, a = q[2] - PI / 2 * -(o.c || -1) * 1 + (o.c || -1) * (o.inc == null ? .5 : o.inc), w = (o.l || .52) * H + .7; if (H < .6) continue;
      const nx = cos(a), ny = sin(a), tx = cos(q[2]), ty = sin(q[2]); P.begin().poly([[q[0] - tx * w * .5, q[1] - ty * w * .5], [q[0] + nx * H * .6 - tx * w * .34, q[1] + ny * H * .6 - ty * w * .34], [q[0] + nx * H, q[1] + ny * H], [q[0] + nx * H * .4 + tx * w * .3, q[1] + ny * H * .4 + ty * w * .3], [q[0] + tx * w * .5, q[1] + ty * w * .5]], { bevel: 1.1 }).commit(o.m || 'D', { edge: 1, bias: (o.bias || 0) + (i & 1 ? -.05 : .04), grain: 'dnOs' }); }
  }
  /* une aile de cuir, épaule en (0, 0). l : [bras, avant-bras, doigts…] ; a : leurs angles ; b : où la voilure rejoint le corps ; o : { m, os, ton, c : creux entre deux doigts, dech : déchirures, k : épaisseur des os, bord : ton du liseré, tex } */
  function aile(P, l, a, b, o = {}) {
    const m = o.m || 'B', os = o.os || 'A', ton = o.ton || 0, ep = o.k || 1, E = [cos(a[0]) * l[0], sin(a[0]) * l[0]], W = [E[0] + cos(a[1]) * l[1], E[1] + sin(a[1]) * l[1]], n = l.length - 2, D = [];
    for (let i = 0; i < n; i++) { const A = a[i + 2], q = l[i + 2], F = [W[0] + cos(A) * q, W[1] + sin(A) * q], c = q * (o.arc == null ? .12 : o.arc), N = [W[0] + cos(A) * q * .5 + sin(A) * c, W[1] + sin(A) * q * .5 - cos(A) * c]; D.push(spline([W, N, F], false, 4)); }
    const bout = (i) => (i < n ? D[i][D[i].length - 1] : b), cr = o.c == null ? .24 : o.c, ids = [];
    for (let i = n - 1; i >= 0; i--) {
      const f = bout(i), g = bout(i + 1), der = i === n - 1, cx = der ? E[0] : W[0], cy = der ? E[1] : W[1], S = []; // le bord festonné, avec ses accrocs
      for (let j = 0; j <= 8; j++) { const t = j / 8, z = sin(t * PI) * cr, x = lerp(f[0], g[0], t), y = lerp(f[1], g[1], t), dh = o.dech && j > 0 && j < 8 && hash2(i * 13 + j + (o.g || 0), 77) < o.dech ? .1 + .22 * hash2(i * 7 + j, 31 + (o.g || 0)) : 0; S.push([x + (cx - x) * (z + dh), y + (cy - y) * (z + dh)]); }
      const suite = der ? [E, W] : D[i + 1].slice().reverse(), pan = D[i].concat(S.slice(1), der ? [E] : suite.slice(1, -1));
      P.begin().poly(pan, { bevel: 0, flat: [(i - n / 2) * .16, -.12 - i * .04] }); const id = P.commit(m, { grain: 'dnVoile', bias: ton - .1 + (i & 1 ? .03 : -.02), edge: i === n - 1 ? 2 : 1, tex: o.tex }); ids.push(id);
      const M = S[4], u = [lerp(cx, M[0], .12), lerp(cy, M[1], .12)]; P.begin().poly(D[i].concat([S[2], S[3], u]), { bevel: 0 }).shade(-.13, [id]); P.begin().poly([u, S[5], S[6], S[7], ...(der ? [g] : suite.slice(0, -1))], { bevel: 0 }).shade(.06, [id]); P.sillon([u, S[4]], .5, .12, [id]); P.sillon([[lerp(cx, S[2][0], .4), lerp(cy, S[2][1], .4)], S[2]], .4, .1, [id]); P.path(S, null, o.bord == null ? .14 : o.bord, { on: true });
    }
    for (let i = n - 1; i >= 0; i--) { const q = D[i]; P.begin(); for (let j = 1; j < q.length; j++) P.limb(q[j - 1][0], q[j - 1][1], lerp(1.15, .3, (j - 1) / (q.length - 1)) * ep, q[j][0], q[j][1], lerp(1.15, .3, j / (q.length - 1)) * ep); P.commit(os, { bias: ton + .08, edge: 1, grain: 'dnOs' }); if (o.griffes !== false) corne(P, ...bout(i), cos(a[i + 2] + .3) * 2.2, sin(a[i + 2] + .3) * 2.2, 1.1, .4, 'D', { edge: 0, bias: ton }); }
    P.begin(.8).membre(0, 0, E[0], E[1], RC.GALBE.haut, 2 * ep).membre(E[0], E[1], W[0], W[1], RC.GALBE.bas, 1.7 * ep).commit(os, { bias: ton + .04, shadow: [1, 1, .16], grain: 'dnEcaille' }); corne(P, W[0], W[1], cos(a[1] - .5) * 5.4 * ep, sin(a[1] - .5) * 5.4 * ep, 2.2 * ep, .8, 'D', { bias: ton }); return { W, E, ids, D };
  }
  /* un éventail de rayons (nageoire, crête, collerette) : R = [[x, y, angle, longueur], …], la voile tendue entre eux ; o : { m, os, ton, c, arc, k, dech, tex, bord } ; rend les rayons, pour y semer des étoiles */
  function eventail(P, R, o = {}) {
    const n = R.length, cr = o.c == null ? .2 : o.c, D = R.map(([x, y, a, l]) => { const c = l * (o.arc == null ? .1 : o.arc); return spline([[x, y], [x + cos(a) * l * .5 + sin(a) * c, y + sin(a) * l * .5 - cos(a) * c], [x + cos(a) * l, y + sin(a) * l]], false, 4); }), ids = [], ton = o.ton || 0, fin = 8;
    for (let i = 0; i < n - 1; i++) {
      const A = D[i], B = D[i + 1], f = A[fin], g = B[fin], cx = (A[0][0] + B[0][0]) / 2, cy = (A[0][1] + B[0][1]) / 2, S = []; for (let j = 0; j <= 8; j++) { const t = j / 8, z = sin(t * PI) * cr + (o.dech && j > 0 && j < 8 && hash2(i * 13 + j + (o.g || 0), 71) < o.dech ? .1 + .2 * hash2(i * 7 + j, 37 + (o.g || 0)) : 0); S.push([lerp(lerp(f[0], g[0], t), cx, z), lerp(lerp(f[1], g[1], t), cy, z)]); }
      P.begin().poly(A.concat(S.slice(1), B.slice(0, -1).reverse()), { bevel: 0, flat: [(i - n / 2) * .14, -.14] }); const id = P.commit(o.m || 'B', { grain: 'dnVoile', bias: ton - .08 + (i & 1 ? .03 : -.03), edge: i ? 1 : 2, tex: o.tex }); ids.push(id); const u = [lerp(cx, S[4][0], .1), lerp(cy, S[4][1], .1)];
      P.begin().poly(A.concat([S[2], S[3], u]), { bevel: 0 }).shade(-.12, [id]); P.sillon([u, S[4]], .5, .12, [id]); if (o.bord !== 0) P.path(S, null, o.bord || .14, { on: true });
    }
    for (const q of D) { P.begin(); for (let j = 1; j < q.length; j++) P.limb(q[j - 1][0], q[j - 1][1], lerp(1.1, .3, (j - 1) / fin) * (o.k || 1), q[j][0], q[j][1], lerp(1.1, .3, j / fin) * (o.k || 1)); P.commit(o.os || 'A', { bias: ton + .08, edge: 1, grain: 'dnOs' }); }
    D.ids = ids; return D;
  }
  /* une patte : hanche h, pied f (où il se pose), longueurs l1 l2, rayon r ; o : { sens, bias, doigts, griffe, m, pied : longueur du pied, a : sa pente } */
  function patte(P, h, f, l1, l2, r, o = {}) {
    const b = o.bias || 0, L = o.pied || r * 1.9, a = o.a || 0, c = cos(a), z = sin(a), A = [f[0] - c * L * .3, f[1] - r * .7 - z * L * .3], k = ik(h[0], h[1], A[0], A[1], l1, l2, o.sens == null ? -1 : o.sens), m = o.m || 'A';
    P.begin(1).membre(h[0], h[1], k.x, k.y, RC.GALBE.cuisse, r).membre(k.x, k.y, k.ex, k.ey, RC.GALBE.mollet, r * .92).commit(m, { bias: b, grain: 'dnEcaille', shadow: [1, 1, .18], edge: o.edge }); const id = [P.order]; P.bosse(lerp(h[0], k.x, .4), lerp(h[1], k.y, .4), r * 1.3, r * 1.6, .14, id); P.sillon([[k.x - r * .8, k.y - r * .4], [k.x + r * .6, k.y + r * .5]], .5, .16, id);
    P.begin(.5).ball(k.ex, k.ey + r * .1, r * .95, r * .8).limb(k.ex, k.ey + r * .2, r * .8, f[0] + c * L * .4, f[1] - r * .34 + z * L * .4, r * .4).commit(m, { bias: b + .02, edge: 1, grain: 'dnEcaille' }); const n = o.doigts || 3;
    for (let i = 0; i < n; i++) { const t = i / (n - 1), x = f[0] + c * L * (.12 + t * .5), y = f[1] - r * .2 + z * L * (.12 + t * .5) - (1 - t) * .2; P.begin().limb(x - c * r * .5, y - r * .25, r * .36, x + c * r * .2, y - r * .02, r * .3).commit(m, { bias: b + .06 - i * .02, edge: 1 }); corne(P, x + c * r * .2, y - r * .12, (o.griffe || r * .95) * cos(a + .32), (o.griffe || r * .95) * sin(a + .32), r * .46, .3, 'D', { edge: 1, bias: b + .08 }); }
    return k;
  }
  /* une main de dragon refermée sur un manche, griffes par-dessus */
  function serre(P, x, y, r, a = 0, o = {}) { const b = o.bias || 0; P.begin(.5).ball(x, y, r, r * .9, a).commit(o.m || 'A', { bias: b + .04, grain: 'dnEcaille', edge: 1 }); for (let i = 0; i < 3; i++) { const t = (i - 1) * .8, c = cos(a), s = sin(a), X = x + c * r * .3 - s * r * t * .7, Y = y + s * r * .3 + c * r * t * .7; P.begin().limb(X - c * r * .2, Y - s * r * .2, r * .34, X + c * r * .6, Y + s * r * .6, r * .3).commit(o.m || 'A', { bias: b + .08, edge: 1 }); corne(P, X + c * r * .6, Y + s * r * .6, cos(a + 1) * r * 1.05, sin(a + 1) * r * 1.05, r * .46, .3, 'D', { edge: 1, bias: b + .1 }); } }
  /* un bras armé, de l'épaule e à la main h, l'arme d'abord */
  function bras(P, g, p, e, h, r, o = {}) { if (o.arme !== false) RC.arme(P, g, h[0], h[1], p.wa, { k: o.k || 1.12 }); const d = hypot(h[0] - e[0], h[1] - e[1]), l = max(d * .54, o.l || 0), k = ik(e[0], e[1], h[0], h[1], l, l, o.sens || 1), b = o.bias || 0, A = atan2(k.y - e[1], k.x - e[0]); if (o.coude !== false) corne(P, k.x, k.y, cos(A + .3 * (o.sens || 1)) * r * 2, sin(A + .3 * (o.sens || 1)) * r * 2, r * .9, .4, 'D', { bias: b - .06 }); P.begin(1).membre(e[0], e[1], k.x, k.y, RC.GALBE.haut, r).membre(k.x, k.y, h[0], h[1], RC.GALBE.bas, r).commit(o.m || 'A', { bias: b, grain: 'dnEcaille', shadow: [1, 1, .2] }); P.sillon([[k.x - r, k.y - r * .3], [k.x + r * .4, k.y + r * .7]], .5, .16, [P.order]); P.bosse(lerp(e[0], k.x, .35), lerp(e[1], k.y, .35), r * 1.1, r * 1.3, .12, [P.order]); serre(P, h[0], h[1], r * 1.22, atan2(h[1] - k.y, h[0] - k.x) * .5, o); return k; }

  /* l'œil : une orbite noire, une braise dedans */
  function oeil(P, x, y, etat = 'open', k = 1, o = {}) {
    const m = o.m || 'G', v = o.v == null ? 1 : o.v; P.begin().poly([[x - 2.2 * k, y + .3 * k], [x - .4 * k, y - 1.5 * k], [x + 2.3 * k, y - 1.3 * k], [x + 1.8 * k, y + .8 * k], [x - .6 * k, y + 1.3 * k]], { bevel: 0 }).commit('ink', { edge: 0 });
    if (etat === 'closed' || etat === 'blink') { P.path([[x - 1.6 * k, y + .5 * k], [x + 1.6 * k, y - .1 * k]], m, .1); return; } const fin = etat === 'hurt' || etat === 'happy' ? .4 : etat === 'wide' ? 1.35 : etat === 'angry' ? .85 : 1;
    P.begin().poly([[x - 1.5 * k, y + .3 * k], [x - .1 * k, y - .9 * k * fin], [x + 1.7 * k, y - .8 * k * fin], [x + 1.1 * k, y + .6 * k * fin], [x - .3 * k, y + .8 * k * fin]], { bevel: 0 }).commit(m, { glow: .62 * v, edge: 0 }); P.dot(x + .5 * k, y - .1 * k, m, .96 * v); if (P.fin && k > .8) P.dot(x + 1 * k, y - .1 * k, m, .86 * v);
  }
  /* une tête : la charnière de la nuque en (0, 0), le museau vers +x. o : { j : gueule ouverte 0–1, L : longueur du museau, H : hauteur, m, v, oeil, k, feu : lueur au fond de la gorge, cornes(P) : derrière, dents, langue, bec, avant(P) : devant } */
  function tete(P, T, o = {}) {
    const j = o.j || 0, L = o.L || 1, H = o.H || 1, m = o.m || 'A', q = (l) => l.map(([x, y]) => [x > 6 ? 6 + (x - 6) * L : x, y * H]), b = o.bias || 0, feu = o.feu || 0, D = mul(T, xf(1, 1.4 * H, j * .62)), U = mul(T, xf(0, 0, -j * .2)), R = {}, X = (x) => (x > 6 ? 6 + (x - 6) * L : x);
    dans(P, U, () => { if (o.cornes) o.cornes(P); });
    dans(P, T, () => { P.begin().poly(q([[-1, -2], [8, -2], [15, -1.6 - j * 2], [15, 1 + j * 7], [8, 3 + j * 4], [0, 3]]), { bevel: 0 }).commit('maw', { bias: -.2, edge: 0 }); if (feu > .05) { P.begin().poly(q([[0, -1], [7, -1], [11 + feu * 3, .6 + j * 3], [6, 2.4 + j * 2.6], [0, 2.6]]), { bevel: 0 }).commit('G', { glow: .1 + feu * .55, edge: 0, tex: (x, y) => (noise(x * .3, y * .3) - .5) * .3 }); } });
    dans(P, D, () => { // la mâchoire
      P.begin().poly(q([[-3, -1.4], [1.4, 0], [7, .7], [13, .2], [16.4, -1.2], [17.2, .4], [15.4, 2.6], [10, 3.5], [4, 4.2], [-1, 3.6], [-3.6, 1.4]]), { bevel: 1.8 }).commit(m, { bias: b - .06, grain: 'dnEcaille', shadow: [0, 1, .16] }); R.bas = P.order; P.path(q([[1, .5], [7, 1.1], [13, .7], [16, -.4]]), null, -.2); P.sillon(q([[0, 2.6], [6, 2.7], [13, 2]]), .5, .12, [R.bas]);
      if (o.langue && j > .3) P.path(spline([[X(3), 0], [X(9), -1.2], [X(14), .2 + 1.2 * sin(o.f || 0)], [X(19), -.6]], false, 3), 'maw', .82);
      if (o.dents !== 0) for (const [x, h] of [[15.6, 3.4], [12.4, 2], [10, 1.7], [7.6, 1.4], [5.4, 1.1]]) tri(P, [X(x) - .75, .5 * H], [X(x) + .7, .3 * H], [X(x) - .25, .4 * H - h * (o.dents || 1)], 'fang', { edge: 1, bias: b - .12 }, .6);
      if (o.menton) o.menton(P); });
    dans(P, U, () => { // le crâne
      if (o.dents !== 0) for (const [x, h] of [[16.6, 3], [13.6, 2.1], [11.2, 1.9], [8.8, 1.5], [6.6, 1.2]]) tri(P, [X(x) - .7, -.6 * H], [X(x) + .8, -.7 * H], [X(x) + .1, -.5 * H + h * (o.dents || 1)], 'fang', { edge: 1, bias: b - .02 }, .6);
      P.begin(1).poly(q([[-4.6, -2.6], [-2, -5.6], [2.6, -7], [6.4, -6], [9.4, -4.6], [13.6, -4.5], [16.4, -4.6], [18.6, -2.8], [18.7, -.2], [17.8, .7], [16.8, -.4], [12, -.7], [8, .5], [4.4, 1.9], [1.4, 3.6], [-2.6, 3], [-4.6, .4]]), { bevel: 2.4, curve: .3 }).commit(m, { bias: b, grain: 'dnEcaille', shadow: [0, 1, .2] }); R.haut = P.order;
      P.bosse(X(10), -3.4 * H, 5 * L, 1.7, .2, [R.haut]); P.bosse(1, .6, 3.4, 2.6, .22, [R.haut]); P.sillon(q([[17.6, -.2], [12, -1.2], [8, -.1], [4, 1.5], [1.4, 3]]), .5, .22, [R.haut]); P.sillon(q([[8.4, -2], [12, -2.8], [15.6, -2.6]]), .5, .14, [R.haut]); P.begin().ball(X(16.6), -3 * H, .9, .7).commit('ink', { edge: 0 }); if (feu > .4) P.dot(X(16.6), -3 * H, 'G', .5 * feu);
      oeil(P, 5.6, -2.9 * H, o.oeil, o.ko || 1, { m: o.mo, v: o.vo });
      P.begin().poly(q([[-3, -4.4], [1.6, -6.6], [5.4, -6.2], [9, -4.6], [9.6, -3.4], [6.4, -4], [2.8, -3.8], [1.2, -2.2], [-1.6, -2.2]]), { bevel: 1.2 }).commit(o.sourcil || m, { bias: b + .1, edge: 1, shadow: [0, 1, .24], grain: 'dnEcaille' });
      if (o.avant) o.avant(P); });
    R.nez = ap(mul(P.T, U), X(17), -3 * H); R.U = U; R.gueule = ap(T, X(15), 1 + j * 2.6); R.oeil = ap(U, 5.6, -2.9 * H); R.haute = ap(U, 0, -5 * H); return R;
  }
  /* le souffle : quatre couches, du sombre au blanc ; F : force ; o : { l : portée, w : largeur, m, f : phase } */
  function souffle(P, x, y, a, F, o = {}) {
    if (F < .04) return; const l = (o.l || 40) * F, w0 = o.w || 13, n = floor((o.f || 0) * 24);
    dans(P, xf(x, y, a), () => { for (const [k, w, gl] of [[1, 1, .1], [.9, .74, .34], [.72, .5, .62], [.48, .28, .96]]) { const L = l * k, W = w0 * w * (.45 + F * .55); P.begin(1.2).lock(-2, 0, L, 0, W, 2 * sin((o.f || 0) * TAU)); for (let i = 0; i < 6; i++) { const u = .16 + i * .15, s = i & 1 ? 1 : -1, h = .6 + .7 * hash2(i + n, 5); P.lock(L * u, s * W * .1, L * .26 * h, s * W * (.42 + .3 * hash2(i, n + 9)) * h, W * .5, s * -2); } P.commit(o.m || 'G', { glow: gl, edge: 0, flag: RIG.NOLINE }); }
      for (let i = 0; i < 9; i++) { const u = hash2(i, n + 31), v = (hash2(i, n + 57) - .5) * w0 * 1.5; P.dot(l * (.4 + u * .75), v * (.4 + u), o.m || 'G', .5 + .45 * hash2(i, n)); } });
  }
  /* de petites flammes froides ou chaudes, plantées en (x, y) */
  function flamme(P, x, y, h, w, ph, o = {}) { const s = 1.6 * sin(ph), m = o.m || 'G'; for (const [k, gl] of [[1, .16], [.7, .44], [.42, .8]]) { P.begin(.8).lock(x, y, s * k, -h * k, w * k, s * .8).lock(x + w * .2 * k, y, s * .4 + w * .3 * k, -h * .58 * k, w * .6 * k, -s * .5).commit(m, { glow: gl, edge: 0, flag: RIG.NOLINE }); } }
  const chaine = (P, x, y, n, a, m = 'iron', o = {}) => { for (let i = 0; i < n; i++) { const X = x + cos(a) * i * 2.1, Y = y + sin(a) * i * 2.1; P.begin().ball(X, Y, i & 1 ? .8 : 1.3, i & 1 ? 1.3 : .9, a).commit(m, Object.assign({ edge: 1 }, o)); if (!(i & 1)) P.dot(X, Y, 'ink', .1); } };
  /* le corps suit la pose, sans se coucher : un dragon est lourd */
  const corps = (p, q = .5) => mul(xf(p.x, p.y, p.lean * q), xf(0, 0, 0, 1 / Math.sqrt(p.s), p.s));
  const gueule = (p) => (p.bouche === 'yell' ? 1 : p.bouche === 'talk' ? .4 : p.bouche === 'grin' ? .28 : .1), braise = (p) => clamp(.22 + .16 * sin(p.ph * TAU) + p.fx * .8 - (p.dort ? .2 : 0), 0, 1);
  /* le repos d'une montagne : un souffle long, un regard qui se ferme rarement */
  const lent = (n = 26, fps = 9, o = {}) => ({ repos: RC.boucle(n, fps, (t) => { const b = sin(t * TAU), q = sin(t * TAU - .9); return Object.assign({ s: 1 + .02 * b, hy: -.8 * q, h2y: -.7 * b, ty: -.8 * q, tx: .3 * b, tilt: .025 * sin(t * TAU - 1.6), v: .05 * b, oeil: RC.cligne(t, .9) }, o.vol ? { y: -2 - 1.6 * b } : null); }) });
  /* des lames d'armure qui se chevauchent, de la dernière à la première : bandes(t) → les quatre coins de la bande t (0 à 1), dans l'ordre haut-gauche, haut-droit, bas-droit, bas-gauche */
  function lames(P, g, n, f, o = {}) { if (!(g.armure >= 0)) return; for (let i = n - 1; i >= 0; i--) { const q = f(i / n, (i + 1.34) / n), m = [(q[2][0] + q[3][0]) / 2, (q[2][1] + q[3][1]) / 2], c = [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2], b = [m[0] + (m[0] - c[0]) * .22, m[1] + (m[1] - c[1]) * .22]; RC.plaque(P, g, [q[0], q[1], q[2], b, q[3]], { lisse: false, bv: 1.5, cv: .34, bias: (o.bias || 0) - .03 * i, sh: [0, 1, .3], edge: 1 }); if (i < (o.or == null ? n : o.or)) { P.dot(lerp(q[0][0], q[2][0], .22), lerp(q[0][1], q[2][1], .3), 'gold', .84); P.dot(lerp(q[1][0], q[3][0], .22), lerp(q[1][1], q[3][1], .3), 'gold', .84); } } }
  /* rien sous terre ; une lumière sous la peau, qui passe entre les écailles ; la matière qui a vécu, pour ceux que la patine ne vieillit pas assez */
  const rase = (P, y = 2) => { const h = max(0, min(P.h, Math.ceil(ap(P.B, 0, y)[1]))); P.mat.fill(0, h * P.w); P.flag.fill(0, h * P.w); };
  function lueur(P, x, y, r, F = 1, m = 'G') { const s = scaleOf(P.T), c = ap(P.T, x, y), R = r * s; for (let v = -Math.ceil(R); v <= R; v++) for (let u = -Math.ceil(R); u <= R; u++) { const d = hypot(u, v) / R; if (d >= 1) continue; const X = floor(c[0] + u), Y = floor(c[1] + v), a = floor(Y / 2.6), h = hash2(floor(X / 3 + (a & 1) * .5) + 9, a + 3), i = (1 - d) * F; if (i > .12 + h * .5) P._dot(X, Y, m, clamp(.08 + i * .72 + h * .1, 0, .8), { on: true }); } }
  function usure(P, n = 1) { const { w, h, mat: M, tone: Z, flag: Fl, nx, ny } = P; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!M[i] || Fl[i] & 3) continue; const X = x - P.ox, Y = y - P.oy; Z[i] += n * ((noise(X * .2 + 40, Y * .18 + 90) - .5) * .2 + (hash2(X + 300, Y + 500) - .5) * .08 + clamp(nx[i] * .1 - ny[i] * .12, -.16, .1) - .02); } }

  /* ================= NIDHOGG, QUI RONGE LA RACINE =================
     Perché comme une gargouille sur la racine du monde ; elle saigne une sève verte là où il a mordu, et l'écureuil regarde. */
  RC.espece('drag-racine', {
    pen: [244, 144, 96, 108], fight: { front: 30, hit: [2, 30], reach: 30, shadow: [62, 8, -2], chips: ['#58dc60', '#4c322a'] }, clips: lent(28, 9),
    dessin(P, p, g) {
      const f = p.ph * TAU, C = corps(p, .45), T = (x, y) => ap(C, x, y), x0 = p.x * .35, G = braise(p), bat = .1 * sin(f - .6) + p.v * .22 - p.fx * .24, bois = (L, b, o) => { P.begin(); tuyau(P, L, { e: 1 }); return P.commit('C', Object.assign({ grain: 'bois', bias: b, tex: (x, y) => (noise(x * .09, y * .3) - .5) * .24 }, o)); };
      // les deux ailes, dressées dans son dos
      dans(P, mul(C, xf(6, -33, bat * .7)), () => aile(P, [11, 11, 25, 24, 20, 17], [-1.72, -1.2, -.2, .16, .6, 1.15], [4, 8], { ton: -.16, dech: .3, g: 5 }));
      P.derriere = P.order;
      dans(P, xf(x0, 0), () => { // la racine : le bras mort, les radicelles, le tronc couché
        bois(lis([[-31, -5, 3.4], [-40, -13, 2.7], [-41, -22, 2], [-46, -28, 1.1]]), -.14); bois(lis([[-41, -20, 1.6], [-36, -26, 1.1], [-36, -31, .5]]), -.12); bois(lis([[28, -5, 3], [37, -9, 2.1], [42, -7.4, 1.4], [47, -11, .5]]), -.12); bois(lis([[30, -3, 2.8], [40, -2.4, 1.9], [46, 1.8, .7]]), -.06); bois(lis([[-33, -4, 2.8], [-42, -3.4, 1.8], [-48, 1.6, .6]]), -.12);
        for (const [a, b, c, r] of [[-24, -29, -31, 1.8], [-8, -11, -8, 1.6], [9, 6, 10, 1.9], [20, 23, 20, 1.5]]) bois(lis([[a, -6, r], [b, -2, r * .8], [c, 2, r * .3]]), -.2, { edge: 1 });
        const R = bois(lis([[-39, 2, 1], [-34, -4.2, 3], [-21, -8.4, 4.3], [-9, -8, 4.6], [2, -9.2, 4.6], [16, -7.8, 5], [27, -4.4, 4], [36, 2.4, 1.2]]), 0); P.begin().ball(-12, -8.6, 2.6, 1.8).shade(-.2, [R]); P.begin().ball(-12, -8.6, 1.3, .9).shade(-.2, [R]);
        P.begin().poly([[19, -14], [21, -10], [23.4, -11.4], [25.4, -7.6], [28.4, -9], [30, -5.6], [32, -9], [26, -14]], { bevel: 0 }).commit('ink', { only: [R] }); P.begin().poly([[20.4, -11.6], [21.4, -8.4], [23.6, -9.8], [25.6, -5.8], [28.4, -7], [30, -4], [30.8, -5.4], [28.6, -8.6], [25.6, -7.4], [23.4, -11.2], [21.4, -9.8]], { bevel: 0 }).commit('G', { only: [R], glow: .5 + .16 * sin(f) }); // la morsure
        P.path([[25.6, -6], [25.8, -1.4]], 'G', .5); P.dot(25.8, -1.2 + ((p.ph * 2) % 1) * 1.6, 'G', .9); });
      // la queue, qui repasse devant la racine
      const Q = lis([[-12, -20, 6.6], [-24, -21 + sin(f) * .5, 5], [-33, -14, 3.8], [-33.5 - p.v, -5, 2.9], [-27, .2, 2.2], [-19 - p.v * 2, -1.4, 1.5], [-14, -6 + sin(f) * 1.2, .9]]); serpent(P, Q, 'A', 'B', { bias: -.05, dos: 1 }); crete(P, Q, 9, .12, .84, (t) => 4 - t * 2.4, { c: 1, bias: -.08 }); { const q = sur(Q, 1); for (const s of [-.7, .5]) corne(P, q[0], q[1], cos(q[2] + s) * 5, sin(q[2] + s) * 5, 2, .6); }
      patte(P, T(-8, -21), [2 + x0, -12.6], 8, 8, 3.2, { bias: -.2, sens: -1 }); patte(P, T(8, -27), [17 + x0, -12.4], 9, 9, 2.8, { bias: -.2, sens: 1 });
      // le tronc, le cou
      const L = lis([[-17, -20, 6.4], [-9, -23.4, 8.8], [2, -27, 9.4], [10, -33, 7.2], [13.6 + p.tx * .3, -40.6, 5.5], [17.6 + p.tx * .7, -46 + p.ty * .6, 4.6], [23 + p.tx, -48.4 + p.ty, 4.2]].map(([x, y, r]) => [...T(x, y), r])); serpent(P, L, 'A', 'B', { sh: [1, 2, .24] }); crete(P, L, 13, .04, .93, (t) => 3.4 + 3.4 * sin(t * PI));
      patte(P, T(-11, -21), [-4 + x0, -13], 9, 9, 3.9, { sens: -1, bias: .02 });
      // l'aile de devant
      dans(P, mul(C, xf(-1, -33, bat)), () => aile(P, [13, 12, 34, 35, 31, 25], [-2.5, -1.45, -2.93, -3.24, -3.64, -4.14], [-15, 12], { ton: -.1, dech: .26, g: 2, k: 1.1, c: .13 }));
      // l'armure
      const pl = (l) => l.map(([x, y]) => T(x, y)); RC.plaque(P, g, pl([[3, -35], [10, -37.6], [15.6, -34], [15, -27], [9, -21], [4, -24]]), { bv: 3, cv: .7, filet: pl([[5, -32], [12, -33.4], [12.6, -27.6], [8.6, -23.4]]) }); if (g.armure >= 0) for (const u of [.6, .69]) { const a = bord(L, u, -1, .5), b = bord(L, u, 1, .9), c = bord(L, u + .06, 1, .9), d = bord(L, u + .06, -1, .5); RC.plaque(P, g, [a, b, c, d].map((q) => [q[0], q[1]]), { bv: 1.6, cv: .5 }); }
      // la tête
      const H = mul(xf(...T(23 + p.tx, -48.4 + p.ty)), xf(0, 0, .12 + p.tilt + p.lean * .5)), j = gueule(p);
      const B = tete(P, H, { j, m: 'A', oeil: p.oeil, feu: G, f, L: 1.02, cornes() { for (const [x, y, dx, dy, w, c, b] of [[-1, -4, -13, -5, 3.6, 4, -.2], [-3, 0, -9, 3, 2.6, -2, -.16]]) corne(P, x, y, dx, dy, w, c, 'D', { bias: b }); }, avant() { corne(P, -1.6, -5, -15, -7, 4.4, 5); corne(P, -3.6, 1.2, -10, 1.6, 3, -2.6, 'D', { bias: -.06 }); for (const [x, h] of [[11, 1.8], [14, 2.2], [17, 2.6]]) tri(P, [x - 1.2, -4.4], [x + 1, -4.6], [x - 1.6, -4.4 - h], 'D', { edge: 1 }); if (g.casque >= 0 || g.cq >= 0) RC.port(P, g, p, -.6, -2.6, 5.4, .1); } });
      if (!p.dort && j < .3) for (const [x, y, z] of [[34, -45, .2], [37, -43.4, .5], [31, -43, .1]]) P.line(...T(x + p.tx, y + p.ty), ...T(x + 3 + p.tx, y + 2 + z * 3 + p.ty), 'wood', .5 + z * .4); // des échardes au coin de la gueule
      // le bras armé
      const e = T(8, -28), h = [e[0] + 15 + p.hx, e[1] + 6 + p.hy]; bras(P, g, p, e, h, 2.9, { l: 8.6 }); RC.ornement(P, g, ...T(6.4, -30), -.5, 1.2);
      souffle(P, ...B.gueule, H ? .12 + p.lean * .4 : 0, p.fx * (p.bouche === 'yell' ? 1 : 0), { f: p.ph, l: 38 });
      // l'écureuil porte les nouvelles
      { const [a, b] = [-45.6 + x0, -30.4 - max(0, sin(f * 2)) * .8]; P.begin(.4).ball(a, b, 1.5, 1.9).ball(a + 1.3, b - 2, 1.3, 1.2).commit('hRoux', { edge: 2 }); P.begin().lock(a - 1, b + 1.4, -3, -5.4, 2.8, -1.6).commit('hRoux', { bias: .1 }); P.dot(a + 1.8, b - 2.3, 'ink', .1); P.dot(a + .8, b - 3.6, 'hRoux', .7); }
      usure(P); return { hand: h, head: B.haute, eye: B.oeil, mouth: B.gueule, chest: T(6, -28), k: 1.12, light: [...B.oeil, '#58dc60', 18, .3 + G * .4] };
    },
  });

  /* ================= TIAMAT, LA MER D'AVANT LE MONDE =================
     Dressée hors d'une vague noire. On a fait le ciel d'une moitié d'elle, la mer de l'autre : une voile a des étoiles, l'autre a des vagues. */
  RC.espece('drag-mer', {
    pen: [226, 132, 112, 104], allure: 'rampe', fight: { front: 26, hit: [2, 28], reach: 32, shadow: [70, 9, 0], chips: ['#86ccc0', '#1c3098'] }, clips: lent(30, 9),
    dessin(P, p, g) {
      const f = p.ph * TAU, C = corps(p, .55), T = (x, y) => ap(C, x, y), x0 = p.x * .4, G = braise(p), bat = .05 * sin(f - .8) + p.v * .16 - p.fx * .16;
      const ciel = (D, n, gr) => { for (let i = 0; i < n; i++) { const a = floor(hash2(i, gr) * (D.length - 1)), u = 2 + floor(hash2(i, gr + 3) * 5.4), v = .15 + .7 * hash2(i, gr + 7), q = D[a][u], r = D[a + 1][u], x = lerp(q[0], r[0], v), y = lerp(q[1], r[1], v), z = .5 + .5 * sin(f + i * 2.1); P.dot(x, y, 'G', .34 + .6 * z, { on: true }); if (i % 6 === 0) for (const [k, l] of [[.7, 0], [-.7, 0], [0, .7], [0, -.7]]) P.dot(x + k, y + l, 'G', .2 + .35 * z, { on: true }); } };
      // la voile de mer, au loin
      dans(P, mul(C, xf(5, -31, -bat)), () => { const D = eventail(P, [[0, 0, -.95, 26], [1, 1, -.52, 33], [1.4, 3, -.12, 34], [1, 6, .28, 31], [0, 9, .74, 26]], { m: 'B', ton: -.14, dech: .16, g: 4, arc: .14, c: .16 }); for (let i = 0; i < 4; i++) for (const u of [3, 5, 7]) { const a = D[i][u], b = D[i + 1][u], y = .8 * sin(f + u + i); P.path([a, [lerp(a[0], b[0], .3), lerp(a[1], b[1], .3) - 1 + y], [lerp(a[0], b[0], .6), lerp(a[1], b[1], .6) + .8 + y], b], null, .16, { on: true }); } });
      // la queue, loin derrière, et sa nageoire
      dans(P, xf(x0, 0), () => { const Q = lis([[-24, 5, 5], [-34, -5, 4.4], [-37 + sin(f) * .6, -15, 3], [-33 - p.v * 2, -23, 1.8]]); serpent(P, Q, 'A', 'B', { bias: -.16, dos: 1 }); const q = sur(Q, 1); eventail(P, [[q[0], q[1], -2.7 + .1 * sin(f), 12], [q[0], q[1], -2.1 + .1 * sin(f), 15], [q[0], q[1], -1.5 + .1 * sin(f), 14], [q[0], q[1], -.9 + .1 * sin(f), 10]], { m: 'C', ton: -.04, k: .8, c: .3 }); const V = lis([[17, 5, 6], [21, -5, 6.4], [30, -8.6, 5.6], [38, -2, 4.8], [40, 5, 4]]); serpent(P, V, 'A', 'B', { bias: -.14 }); crete(P, V, 6, .2, .8, 4.4, { m: 'C' }); });
      P.derriere = P.order;
      // la voile de ciel
      dans(P, mul(C, xf(-8, -27, bat)), () => { const D = eventail(P, [[2, -4, -1.86, 28], [0, -2, -2.24, 36], [-1, 1, -2.62, 38], [-1, 4, -3.0, 36], [0, 8, -3.44, 30]], { m: 'C', ton: .02, dech: .14, g: 9, arc: -.12, c: .16, k: 1.2 }); ciel(D, 40, 11); const c = (i, u, v) => [lerp(D[i][u][0], D[i + 1][u][0], v), lerp(D[i][u][1], D[i + 1][u][1], v)], L = [c(0, 5, .5), c(1, 4, .3), c(1, 6, .8), c(2, 5, .6), c(3, 6, .4)]; P.path(L, 'G', .3, { on: true }); for (const q of L) P.dot(q[0], q[1], 'G', .96, { on: true }); });
      const eau = (l, b, cr) => { P.begin().poly(spline(l, true, 3), { bevel: 2.4, curve: .3 }); const id = P.commit('B', { bias: b, grain: 'dnVoile', tex: (x, y) => (sin(x * .16 + y * .5 + f) > .72 ? .14 : 0) }); for (const q of cr) { P.path(spline(q, false, 3), 'G', .72); for (const [x, y] of q) P.dot(x + .6, y + 1, 'G', .4); } return id; };
      dans(P, xf(x0, 0), () => { const m = sin(f), w = sin(f + 1.7); eau([[-12, 2], [-8, -13], [3, -21 + w * .6], [17, -24.6 + w * .6], [27, -23 + w * .6], [32, -17.6 + w * .6], [30.6, -13.4 + w * .6], [28.6, -17 + w * .6], [24, -18.4 + w * .6], [20.6, -14], [24, -7], [34, 2]], -.3, [[[6, -17.6 + w * .6], [13, -22.8 + w * .6], [21, -24.4 + w * .6], [29, -21.4 + w * .6], [32, -16.6 + w * .6], [30.4, -13.4 + w * .6]], [[3, -10], [9, -15.4], [16, -18], [21, -17]], [[7, -7], [12, -11.6], [18, -12.6]]]); for (let i = 0; i < 9; i++) { const u = (p.ph * 1.0 + hash2(i, 77)) % 1; P.dot(24 + 11 * hash2(i, 78), -22 + 14 * u * u + w * .6, 'G', .95 - .6 * u); } eau([[-42, 2], [-36, -5 - m], [-28, -4], [-22, -9 + w], [-14, -7], [0, -8 - m], [12, -6], [22, -9 - w], [30, -4], [40, -5 + m], [46, 2], [0, 4]], -.24, [[[-38, -5 - m], [-34, -6 - m], [-30, -4.4]], [[-25, -8.4 + w], [-21, -10 + w], [-17, -7.6]], [[18, -8 - w], [23, -10 - w], [28, -5.6]]]); });
      // le bras lointain, qui commande aux vagues
      const TB = T(23 + p.h2x * .6, -31 + p.h2y + sin(f)); bras(P, g, p, T(5, -29), TB, 2.3, { arme: false, bias: -.12, l: 9.4, sens: 1 });
      const L = lis([[-13, 5, 9.6], [-17.4, -7, 10], [-12, -19, 9.8], [-1, -26.5, 8.8], [5, -34, 6.8], [4 + p.tx * .4, -41.6, 5.4], [8 + p.tx * .8, -47.4 + p.ty * .7, 4.6], [14 + p.tx, -48.8 + p.ty, 4.2]].map(([x, y, r]) => [...T(x, y), r])); serpent(P, L, 'A', 'B', { sh: [1, 2, .24], ev: 2.4 });
      for (let i = 0; i < 9; i++) { const q = sur(L, .1 + i * .085); P.dot(q[0] - cos(q[2] + PI / 2) * q[3] * -.3, q[1] - sin(q[2] + PI / 2) * q[3] * -.3, 'G', .35 + .5 * (.5 + .5 * sin(f - i))); } // une ligne de lumières, comme les bêtes du fond
      crete(P, L, 12, .1, .92, (t) => 3 + 3.6 * sin(t * PI), { m: 'C', inc: .7, bias: .1 });
      // la tablette des destins, au-dessus de l'autre main
      dans(P, xf(TB[0] + 2, TB[1] - 7 + .8 * sin(f + 1), .14 + .05 * sin(f), 1.15), () => { P.begin().poly([[-3, -4.6], [3.2, -5], [3.4, 4], [-2.8, 4.4]], { bevel: 1.2 }).commit('stone', { shadow: [1, 1, .3], bias: .1 }); for (let i = 0; i < 4; i++) P.path([[-1.8, -3 + i * 1.9], [i & 1 ? 1 : 2.2, -3.2 + i * 1.9]], 'G', .5 + .4 * sin(f + i)); });
      const pl = (l) => l.map(([x, y]) => T(x, y)); RC.plaque(P, g, pl([[-6, -32], [1, -36.6], [8.6, -34], [10.4, -30.8], [2, -30.4], [-4, -25], [-9, -26]]), { bv: 2.4, cv: .7, filet: pl([[-6, -28], [1, -33.4], [8, -32.4]]) }); if (g.armure >= 0) for (const u of [.64, .72]) RC.plaque(P, g, [bord(L, u, -1, .4), bord(L, u, 1, .95), bord(L, u + .05, 1, .95), bord(L, u + .05, -1, .4)].map((q) => [q[0], q[1]]), { bv: 1.6, cv: .5 });
      // la tête, et sa couronne de cornes
      const H = mul(xf(...T(14 + p.tx, -48.8 + p.ty)), xf(0, 0, .06 + p.tilt + p.lean * .5));
      const B = tete(P, H, { j: gueule(p), L: 1.08, H: .94, oeil: p.oeil, feu: G, f, langue: 1, cornes() { eventail(P, [[-2, -3, -2.2, 9], [-3, -1, -2.7, 11], [-3, 1, -3.2, 10], [-2, 3, -3.7, 7]], { m: 'C', ton: -.04, k: .7, c: .34 }); for (const [x, y, dx, dy, w, c, b] of [[4, -5, -3, -9, 2.4, 1.4, -.2], [1, -5, -7, -9, 2.8, 2, -.16]]) corne(P, x, y, dx, dy, w, c, 'D', { bias: b }); }, menton() { for (const [x, l] of [[13, 5], [9, 6.6], [5, 5]]) P.begin().lock(x, 3, -2 - p.v * 3 + sin(f + x), l, 1.4, -.8).commit('C', { edge: 1 }); }, avant() { corne(P, 3.4, -6, -1.6, -8, 2.6, 1.6); corne(P, .4, -5.6, -6.4, -10.4, 3.4, 2.6); corne(P, -2.6, -3.6, -12, -7.6, 3.4, 3); corne(P, -3.4, .8, -9, 1.4, 2.4, -2, 'D', { bias: -.08 }); if (g.casque >= 0 || g.cq >= 0) RC.port(P, g, p, 0, -2.6, 5.2, .05); } });
      // la vague, devant
      rase(P, 1); dans(P, xf(x0, 0), () => { const m = sin(f + 2.4), w = sin(f + .6); eau([[-46, 4], [-40, -2 + m], [-33, 0], [-27, -6 - w], [-19, -2.6], [-10, -5 + m], [-2, -1], [8, -4 - w], [16, -1.6], [25, -6 + m], [33, -1], [42, -3 - w], [48, 4]], -.06, [[[-31, -4.4 - w], [-27, -7 - w], [-22, -4]], [[-13, -4.6 + m], [-9, -6 + m], [-5, -2.6]], [[4, -3.4 - w], [8, -5 - w], [12, -3]], [[21, -5 + m], [25, -7 + m], [30, -2.6]]]); for (let i = 0; i < 7; i++) { const u = (p.ph + i * .37) % 1; P.dot(-30 + i * 10 + sin(i * 3) * 3, -6 - u * 9, 'G', .9 - u * .7); } });
      const e = T(3, -30), h = [e[0] + 17 + p.hx, e[1] + 7 + p.hy]; bras(P, g, p, e, h, 2.7, { l: 9.4 }); RC.ornement(P, g, ...T(1, -32), -.4, 1.2);
      souffle(P, ...B.gueule, .1 + p.lean * .4, p.fx * (p.bouche === 'yell' ? 1 : 0), { f: p.ph, l: 40, w: 11 });
      return { hand: h, head: B.haute, eye: B.oeil, mouth: B.gueule, chest: T(4, -27), k: 1.12, light: [...T(4, -30), '#60e4e4', 26, .3 + G * .4] };
    },
  });

  /* ================= APOPHIS, QUI MANGE LE SOLEIL =================
     Des anneaux sans fin, des couteaux plantés dedans depuis la première nuit ; dans sa gueule, le jour ; sous sa peau, les soleils d'avant. */
  RC.espece('drag-soleil', {
    pen: [214, 132, 92, 104], allure: 'rampe', fight: { front: 32, hit: [2, 24], reach: 30, shadow: [68, 9, -2], chips: ['#fac440', '#1b182c'] }, clips: lent(30, 9),
    dessin(P, p, g) {
      const f = p.ph * TAU, C = corps(p, .5), T = (x, y) => ap(C, x, y), x0 = p.x * .4, G = braise(p), b = sin(f - .8);
      const M = (l) => lis(l.map(([x, y, r]) => [x + x0, y, r])), avale = (L, id, u, r) => { const q = sur(L, u); lueur(P, q[0], q[1], r * 1.7, .8 + .2 * sin(f + u * 9)); };
      // l'arrière des anneaux
      const A1 = M([[30, -9.4, 6.6], [20, -14.6, 6.8], [0, -16.6, 7], [-22, -15, 7.2], [-34, -10.4, 7]]); serpent(P, A1, 'A', null, { bias: -.26, e: 2.4 });
      const A2 = M([[22, -20, 6.4], [8, -25, 6.6], [-10, -25.6, 6.8], [-23, -21, 6.6]]); serpent(P, A2, 'A', null, { bias: -.2, e: 2.4 });
      P.derriere = P.order;
      // le cou, qui se dresse
      const N = lis([[20 + x0, -19, 7], [8 + x0, -25.6, 7.2], [-8 + x0 * .8, -30, 7.4], ...[[-15, -37, 7], [-11 + p.tx * .4, -45, 6], [-3 + p.tx * .7, -48.6 + p.ty * .7, 5.2], [5 + p.tx, -47.6 + p.ty, 4.8]].map(([x, y, r]) => [...T(x, y), r])]), nn = serpent(P, N, 'A', 'B', { e: 2.4, sh: [1, 2, .3] }); crete(P, N, 11, .3, .95, (t) => 2.4 + 3.4 * t, { bias: -.1, inc: .8 });
      avale(N, nn, .3 + .5 * ((p.ph + .1) % 1), 3.4);
      // l'avant des anneaux, le plus haut puis le plus bas
      const B2 = M([[-23, -21, 6.6], [-12, -17.4 + b * .3, 7], [4, -16.8 + b * .3, 7], [18, -19, 6.6]]), n2 = serpent(P, B2, 'A', 'B', { e: 2.4, sh: [1, 3, .34], edge: 1, vv: .5 }); avale(B2, n2, .56, 3);
      const B1 = M([[-34, -10.4, 7], [-24, -7.4, 7.2], [-6, -6.6, 7.4], [14, -6.6, 6.8], [27, -6, 5.4]]), n1 = serpent(P, B1, 'A', 'B', { e: 2.4, sh: [1, 2, .34], edge: 1, vv: .46 }); avale(B1, n1, .3, 3.2);
      // les couteaux des gardiens de la barque : chaque blessure laisse passer le jour
      for (const [x, y, a, k] of [[-28, -14, -2.2, 1.15], [-13, -22.6, -1.9, 1], [11, -22, -1.15, 1.15], [3, -12, -1.4, 1.05]]) dans(P, xf(x + x0, y, a, k), () => { P.begin().ball(-.4, 0, 1.7, 1.2).commit('G', { glow: .6 + .2 * sin(f + x), edge: 0 }); P.begin().poly([[-.6, -1.4], [6, -1.7], [6, 1.4], [-.6, 1]], { bevel: 1 }).commit('m2', { edge: 2, bias: .1 }); P.begin().limb(6, 0, 1.4, 10.8, .3, 1.1).commit('rust', { edge: 2, bias: .1 }); P.dot(10.6, .2, 'gold', .9); P.path([[6, -1.6], [6, 1.6]], 'gold', .7); });
      const pl = (l) => l.map(([x, y]) => [x + x0, y]); if (g.armure >= 0) { for (const u of [.52, .61, .7]) RC.plaque(P, g, [bord(N, u, -1, .86), bord(N, u, 1, .98), bord(N, u + .07, 1, .98), bord(N, u + .07, -1, .86)].map((q) => [q[0], q[1]]), { bv: 1.8, cv: .6 }); for (const [c, d] of [[.62, .8], [.42, .6], [.22, .4]]) lames(P, g, 3, (a, b) => { const A = bord(B2, c, -1, .94 - a * 1.86), B = bord(B2, d, -1, .94 - a * 1.86), C = bord(B2, d, -1, .94 - b * 1.7), D = bord(B2, c, -1, .94 - b * 1.7); return [A, B, C, D]; }); }
      // la tête, et le soleil entre ses dents
      const ouv = max(.72, gueule(p)) - (p.oeil === 'hurt' ? .1 : 0), H = mul(xf(...T(5 + p.tx, -47.6 + p.ty)), xf(0, 0, .16 + p.tilt + p.lean * .5, 1.12)), soleil = ap(H, 17.4, 5), sr = 8.4 + .4 * sin(f) + p.fx * 1.6, sommeil = p.dort ? .3 : 1;
      const rayons = (k, gl) => { P.begin(1); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + f / 12, l = sr * (1.24 + .22 * sin(f * 2 + i * 2.6)) * k; P.lock(soleil[0] + cos(a) * sr * .7, soleil[1] + sin(a) * sr * .7, cos(a) * l * .62, sin(a) * l * .62, 4.4 * k, i & 1 ? 1 : -1); } P.commit('G', { glow: gl * sommeil, edge: 0, flag: RIG.NOLINE }); };
      const B = tete(P, H, { j: ouv, L: 1.1, H: .9, dents: 1.5, oeil: p.oeil, feu: 1, f, cornes() { for (let i = 0; i < 7; i++) { const a = -3.5 + i * .32; corne(P, -1 + i * .4, -3 + (i < 3 ? 2 - i : 0), cos(a) * (9 + 3 * sin(i * .5)), sin(a) * (9 + 3 * sin(i * .5)), 2.6, 1, 'D', { bias: -.18 }); } }, avant() { corne(P, -1, -5, -10, -7, 3.4, 3.4); corne(P, -3, -2, -12, -1.4, 3, 2); corne(P, -3, 1.4, -9, 3.4, 2.6, -1.4, 'D', { bias: -.08 }); corne(P, 2.4, -6, -5, -7.4, 2.8, 2); if (g.casque >= 0 || g.cq >= 0) RC.port(P, g, p, 0, -2.8, 5, .05); } });
      rayons(1.1, .22); rayons(.86, .46); P.begin().ball(soleil[0], soleil[1], sr).commit('G', { glow: .4 * sommeil, edge: 0, tex: (x, y, nx, ny) => { const q = nx * nx + ny * ny; return (q > .84 ? .34 : q > .6 ? .12 : 0) + (noise(x * .16 + p.ph * 6, y * .16) - .5) * .6 + (nx > .1 ? .06 : -.1); } });
      P.path([[soleil[0] - sr * .9, soleil[1] - sr * .2], [soleil[0] - sr * .4, soleil[1] - sr * .06], [soleil[0] - sr * .2, soleil[1] + sr * .36], [soleil[0] + sr * .2, soleil[1] + sr * .3]], 'ink', .3); P.path([[soleil[0] - sr * .4, soleil[1] - sr * .06], [soleil[0] - sr * .1, soleil[1] - sr * .5]], 'ink', .3);
      dans(P, B.U, () => { for (const [x, h] of [[18.4, 6.4], [13.6, 4.4], [9.6, 3]]) { P.begin().lock(x, -.6, -1.4, h, 2.2, .8).commit('fang', { edge: 1 }); } }); // les crocs du haut mordent le disque
      // la queue tient l'arme
      const h = [36 + x0 + p.hx, -17 + p.hy], q = lis([[14 + x0, -6.4, 6], [27 + x0, -4.8, 4.8], [36 + x0 + p.hx * .4, -7 + p.hy * .3, 3.4], [h[0] + 1.6, h[1] + 2, 2.4], [h[0] - 1.4, h[1] - .6, 1.9]]); RC.arme(P, g, h[0], h[1], p.wa, { k: 1.12 }); serpent(P, q, 'A', 'B', { bias: .02, e: 2, vv: .4 }); serpent(P, lis([[h[0] - 1.6, h[1] - .4, 1.9], [h[0] + 1.8, h[1] - 2, 1.6], [h[0] + 2, h[1] - 4.4, 1.1], [h[0] - 1, h[1] - 6 + sin(f), .5]]), 'A', null, { bias: .06, e: 1.6 });
      RC.ornement(P, g, ...T(-13, -40), -.7, 1.2);
      souffle(P, soleil[0] + sr * .5, soleil[1], .1 + p.lean * .4, p.fx * (p.bouche === 'yell' ? 1 : 0), { f: p.ph, l: 38, w: 13 });
      return { hand: h, head: B.haute, eye: B.oeil, mouth: soleil, chest: T(-8, -32), k: 1.12, light: [...soleil, '#ffd060', 34, (.6 + G * .4) * sommeil] };
    },
  });

  /* ================= FAFNIR, MAUDIT PAR SON OR =================
     Il ne garde plus son trésor : il en fait partie. Des pièces lui poussent entre les écailles, la couronne du nain qu'il a été pend à une corne. */
  RC.espece('drag-tresor', {
    pen: [230, 136, 100, 102], allure: 'rampe', fight: { front: 32, hit: [2, 26], reach: 30, shadow: [74, 9, -2], chips: ['#ffd763', '#a8691c'] }, clips: lent(32, 9),
    dessin(P, p, g) {
      const f = p.ph * TAU, C = corps(p, .4), T = (x, y) => ap(C, x, y), x0 = p.x * .35, G = braise(p), O = xf(x0, 0), dos = 1.2 * sin(f - .4);
      // l'échine derrière le tas, et sa voile déchirée
      const A = lis([[-37 + x0, -8, 7.4], ...[[-37, -17, 8.4], [-27, -26 - dos * .4, 9.6], [-11, -31 - dos, 10.6], [5, -30.6 - dos, 10.2], [14, -34, 7.8], [13.6 + p.tx * .3, -42, 6.2], [18 + p.tx * .7, -48 + p.ty * .6, 5.2], [24 + p.tx, -48.6 + p.ty, 4.8]].map(([x, y, r]) => [...T(x, y), r])]), R = [];
      for (let i = 0; i < 9; i++) { const u = .08 + i * .072, q = bord(A, u, -1, .8); R.push([q[0], q[1], q[2] - PI / 2 - .42 + .05 * sin(f - i * .5) - p.v * .2, 8 + 10 * sin((i + .6) / 9 * PI)]); } eventail(P, R, { m: 'C', ton: -.04, dech: .3, g: 3, c: .26, arc: -.1 });
      patte(P, T(8, -26), [25 + x0, -9], 10, 10, 3, { bias: -.2, sens: 1 });
      const n = serpent(P, A, 'A', 'B', { e: 2.4, sh: [1, 2, .24] }); crete(P, A, 7, .66, .94, (t) => 3.4 + 2 * sin(t * PI), { inc: .7 });
      // l'or a pris racine : des pièces entre les écailles
      for (let i = 0; i < 30; i++) { const u = .02 + .74 * hash2(i, 401), v = -.5 + 1.3 * hash2(i, 409), q = bord(A, u, v < 0 ? -1 : 1, abs(v)); P.begin().ball(q[0], q[1], 1.3, 1, q[2]).commit('gold', { only: [n], relief: true, bias: .04 - .2 * abs(v) }); if (i % 3 === 0) P.dot(q[0] + .4, q[1] - .5, 'gold', .96); }
      // le tas
      dans(P, O, () => {
        const tas = (x) => -max(0, 21 - ((x + 2) / 44) ** 2 * 21) + 1.2 * sin(x * .5); P.begin().poly(spline([[-47, 1], [-38, -5], [-27, -13], [-14, -19], [0, -21], [13, -18.6], [26, -12], [37, -5], [45, 1]], true, 3), { bevel: 5, curve: .5 }).commit('gold', { bias: -.14, tex: (x, y) => { const a = floor(y / 2.6), b = hash2(floor(x / 4 + (a & 1) * .5), a); return (b - .5) * .5 + (((x / 4 + (a & 1) * .5) % 1 + 1) % 1 < .22 ? -.2 : 0); } }); const id = P.order;
        for (let i = 0; i < 84; i++) { const x = -43 + 86 * hash2(i, 501), y0 = tas(x), y = y0 + (1 - y0) * hash2(i, 509) ** 1.4 * .96, a = (hash2(i, 521) - .5) * .9; P.begin().ball(x, min(-.4, y), 2, 1.05 + .5 * hash2(i, 523), a).commit('gold', { edge: 1, bias: -.12 + .3 * (y / (y0 || 1)) - .1 * hash2(i, 541) }); }
        // ce qu'on a jeté dessus : l'épée brisée du héros d'avant, un calice, un coffre, des pierres
        dans(P, xf(-24, -12, -1.9), () => { P.begin().poly([[-3, -1.6], [10, -1.5], [11.6, .4], [10.4, .2], [9.6, 1.6], [-3, 1.6]], { bevel: 1.2 }).commit('rust', { bias: .06 }); P.begin().poly([[-3.4, -4.4], [-2, -4.4], [-2, 4.4], [-3.4, 4.4]], { bevel: .8 }).commit('m1'); P.begin().limb(-3.4, 0, 1, -8, 0, .9).commit('leather'); });
        dans(P, xf(-7, -19, .3), () => { P.begin().poly([[-3, -6.6], [3, -6.6], [2.2, -2.6], [.6, -1.4], [.6, 1], [2.4, 2.2], [-2.4, 2.2], [-.6, 1], [-.6, -1.4], [-2.2, -2.6]], { bevel: 1.4, curve: .5 }).commit('m5', { shadow: [1, 1, .3] }); P.dot(0, -4.4, 'j7', .7); P.dot(.6, -4.4, 'j7', .95); });
        for (const [x, y, m, k] of [[4, -11, 'j7', 1.7], [-15, -6, 'j2', 1.5], [17, -7, 'j3', 1.6], [-31, -3.4, 'j7', 1.3], [28, -3.6, 'j2', 1.3], [-2, -5, 'j3', 1.2]]) { P.begin().poly([[x - 1.3 * k, y], [x - .5 * k, y - 1.2 * k], [x + .8 * k, y - 1.1 * k], [x + 1.4 * k, y], [x, y + 1.4 * k]], { bevel: 1 }).commit(m, { edge: 2 }); P.dot(x - .3, y - .6, m, .98); }
        const z = (p.ph * 5) | 0; for (let i = 0; i < 3; i++) { const x = -34 + 66 * hash2(z * 3 + i, 601), y = tas(x) * (.4 + .6 * hash2(z + i, 607)); P.dot(x, y, 'gold', .99); for (const [a, b] of [[.7, 0], [-.7, 0], [0, .7], [0, -.7]]) P.dot(x + a, y + b, 'gold', .8); } });
      // la queue, qui serre le tas contre lui
      const Q = lis([[-38 + x0, -12, 7], [-34 + x0, -5.4, 6], [-20 + x0, -3.4, 4.8], [-4 + x0, -4.4 - sin(f) * .3, 3.8], [10 + x0, -3, 2.9], [22 + x0 - p.v, -3.6 + sin(f) * .4, 2], [29 + x0 - p.v * 2, -8 + sin(f), 1.1]]); serpent(P, Q, 'A', 'B', { e: 2.2, edge: 1, sh: [1, 2, .34], vv: .44 }); crete(P, Q, 8, .3, .95, (t) => 3.4 - 1.8 * t); { const q = sur(Q, 1); for (const s of [-.6, .5]) corne(P, q[0], q[1], cos(q[2] + s) * 4.6, sin(q[2] + s) * 4.6, 1.8, .4); }
      const pl = (l) => l.map(([x, y]) => T(x, y)); lames(P, g, 4, (a, b) => [T(1.4 - a * 1.4, -39.6 + a * 15), T(19.4 + sin(a * PI) * 2.4 - a * 4, -39.6 + a * 16), T(19.4 + sin(b * PI) * 2.4 - b * 4, -39.6 + b * 16), T(1.4 - b * 1.4, -39.6 + b * 15)]); if (g.armure >= 0) for (const u of [.76, .84]) RC.plaque(P, g, [bord(A, u, -1, .5), bord(A, u, 1, .95), bord(A, u + .06, 1, .95), bord(A, u + .06, -1, .5)].map((q) => [q[0], q[1]]), { bv: 1.6, cv: .5 });
      // la main posée sur l'or, l'anneau au doigt
      { const e = T(4, -27), h = [13 + x0 + p.h2x * .4, -15.6 + p.h2y * .5]; bras(P, g, p, e, h, 3, { arme: false, bias: -.06, l: 8.4, sens: 1 }); P.begin().ball(h[0] + 2.4, h[1] + 1, 1.3, 1).commit('m5', { edge: 1 }); P.dot(h[0] + 2.6, h[1] + .6, 'G', .6 + .35 * sin(f)); }
      // la tête, et la couronne du nain
      const H = mul(xf(...T(24.6 + p.tx, -48.6 + p.ty)), xf(0, 0, .24 + p.tilt + p.lean * .5, 1.08));
      const B = tete(P, H, { j: gueule(p), L: .96, H: 1.08, oeil: p.oeil, feu: G, f, dents: 1.15, cornes() { corne(P, .6, -5, -5, -10, 3.6, 3.4, 'D', { bias: -.18 }); corne(P, -3, 1, -8, 3, 2.6, -2, 'D', { bias: -.14 }); }, menton() { for (const [x, l] of [[14, 3.4], [10.6, 4.6], [7, 4]]) corne(P, x, 3, -1.8, l, 1.7, .6, 'D', { edge: 1, bias: -.12 }); }, avant() { corne(P, -1.6, -5.4, -8, -9.6, 4.6, 5); corne(P, -4, -1.4, -9.6, -2, 3.2, 2.6); corne(P, -2.4, 2, -7.4, 3.6, 2.6, -1.6, 'D', { bias: -.06 }); for (const [x, h] of [[12.4, 1.8], [15.4, 2.6]]) tri(P, [x - 1.2, -4.4], [x + 1, -4.6], [x - 1.2, -4.4 - h], 'D', { edge: 1 }); if (g.casque >= 0 || g.cq >= 0) RC.port(P, g, p, -.4, -2.8, 5.4, .1); dans(P, xf(-6.6, -11.6, -.7, .9), () => { P.begin().poly([[-3.4, 1.6], [-4, -2.6], [-2, -.6], [-.4, -4], [1.2, -.6], [3.6, -2.8], [3.2, 1.6]], { bevel: 1 }).commit('gold', { shadow: [1, 1, .3] }); P.dot(-.2, .4, 'j7', .8); P.dot(-2.2, .4, 'j3', .8); P.dot(1.8, .4, 'j3', .8); }); } });
      const e = T(8, -30), h = [e[0] + 19 + p.hx, e[1] + 7 + p.hy]; bras(P, g, p, e, h, 3.1, { l: 10 }); RC.ornement(P, g, ...T(6.4, -33), -.5, 1.3);
      souffle(P, ...B.gueule, .24 + p.lean * .4, p.fx * (p.bouche === 'yell' ? 1 : 0), { f: p.ph, l: 38 });
      rase(P, 2); usure(P); return { hand: h, head: B.haute, eye: B.oeil, mouth: B.gueule, chest: T(6, -30), k: 1.12, light: [x0, -16, '#ffb43c', 34, .3 + G * .4] };
    },
  });

  /* ================= AZHI DAHAKA, LE ROI AUX TROIS GUEULES =================
     Un roi, autrefois ; deux serpents lui ont poussé aux épaules. On l'avait enchaîné sous une montagne : il lui reste les chaînes. */
  RC.espece('drag-roi', {
    pen: [204, 140, 90, 112], fight: { front: 14, hit: [2, 32], reach: 30, shadow: [44, 8, -4], chips: ['#f874bc', '#302a32'] }, clips: lent(26, 9),
    dessin(P, p, g) {
      const f = p.ph * TAU, C = corps(p, .8), T = (x, y) => ap(C, x, y), x0 = p.x * .5, G = braise(p), pl = (l) => l.map(([x, y]) => T(x, y)), v = p.v;
      // les ailes fermées en manteau
      dans(P, mul(C, xf(9, -39, .04 * sin(f - 1) - v * .1)), () => aile(P, [8, 10, 32, 42, 45, 44], [-.86, -1.9, .62, 1.0, 1.28, 1.52], [-8, 14], { m: 'B', ton: -.2, dech: .3, g: 7, c: .1, arc: -.08, griffes: false }));
      // la queue
      const Q = lis([[-3, -20, 5.4], [-13, -10, 4.8], [-24, -4.2, 3.8], [-35 - v, -3.4, 2.7], [-43 - v * 2, -8 + sin(f), 1.6]].map(([x, y, r], i) => (i < 1 ? [...T(x, y), r] : [x + x0, y, r]))); serpent(P, Q, 'A', 'B', { bias: -.1, dos: 1 }); crete(P, Q, 8, .16, .92, (t) => 4 - t * 2, { c: 1, bias: -.1 }); { const q = sur(Q, 1); for (const s of [-.7, .1, .8]) corne(P, q[0], q[1], cos(q[2] + s) * 5, sin(q[2] + s) * 5, 1.9, .4); }
      dans(P, mul(C, xf(-8, -39, .05 * sin(f - .6) + v * .16)), () => aile(P, [9, 11, 40, 46, 45, 40], [-2.4, -1.35, 2.62, 2.24, 1.94, 1.66], [2, 15], { m: 'B', ton: -.06, dech: .3, g: 2, c: .1, arc: .08, griffes: false, k: 1.1 }));
      P.derriere = P.order;
      // les deux serpents des épaules : ils ne dorment jamais en même temps
      const tetard = (x, y, a, i, k) => tete(P, xf(x, y, a, k), { j: p.dort ? 0 : max(gueule(p) * .8, .22 + .2 * sin(f * 2 + i * 2.4)), L: .86, H: .92, dents: 1.2, langue: 1, oeil: p.dort ? (i ? 'closed' : 'open') : p.oeil, feu: G * .8, f: f + i, ko: 1.25, avant() { corne(P, -1, -5, -6, -5, 2.6, 2.4); corne(P, -3, -1, -6.6, -.6, 2.2, 1); } });
      const s1 = lis([[...T(-8, -38), 4.4], [...T(-15, -42), 4], [...T(-20 + sin(f), -48), 3.4], [...T(-18 + sin(f - .7) * 1.6 + p.tx * .5, -55 + p.ty), 2.9], [...T(-12 + sin(f - 1) * 1.6 + p.tx, -58 + p.ty), 2.6]]); serpent(P, s1, 'C', 'B', { bias: -.02, e: 1.7 }); crete(P, s1, 7, .1, .9, 2, { m: 'D' }); { const q = s1[s1.length - 1]; tetard(q[0], q[1], .16 + .1 * sin(f - 1) + p.tilt, 0, .56); }
      const s2 = lis([[...T(10, -38), 4.2], [...T(17, -40), 3.7], [...T(22 + sin(f + 2), -45), 3.2], [...T(20 + sin(f + 1.3) * 1.4 + p.tx * .5, -51 + p.ty), 2.7], [...T(24 + sin(f + 1) * 1.4 + p.tx, -55 + p.ty), 2.4]]); serpent(P, s2, 'C', 'B', { bias: -.1, e: 1.7 }); crete(P, s2, 7, .1, .9, 2, { m: 'D' }); { const q = s2[s2.length - 1]; tetard(q[0], q[1], .2 + .1 * sin(f + 1) + p.tilt, 1, .54); }
      // les jambes, les tassettes du roi
      const pied = (i) => { const [dx, dy] = RC.pas(p, i, 2, 5, 3); return [x0 + (i ? 10 : -9) + dx, dy]; }; patte(P, T(3.4, -22), pied(1), 11, 11, 3.6, { bias: -.2, sens: -1, pied: 7 });
      // l'autre bras, sa chaîne brisée
      { const e = T(9.4, -36), h = T(19 + p.h2x * .6, -27 + p.h2y); bras(P, g, p, e, h, 2.7, { arme: false, bias: -.16, l: 8.6 }); chaine(P, h[0] - 2, h[1] + 2.6, 5, 1.5 + .2 * sin(f) + v * .4, 'iron', { bias: -.1 }); }
      patte(P, T(-4.6, -22), pied(0), 11.4, 11.4, 4.2, { sens: -1, pied: 8 });
      // le tronc
      P.begin(1).poly(spline(pl([[-6.6, -19], [-7.4, -27], [-11.4, -34], [-9, -41], [1, -43.4], [11, -40.6], [12.4, -34], [8, -27], [7.4, -19]]), true, 4), { bevel: 5, curve: .5 }); const tr = P.commit('A', { grain: 'dnEcaille', shadow: [1, 2, .22] });
      P.begin().poly(spline(pl([[-1, -19], [-1, -27], [-3, -33], [2, -38], [9, -34], [6.6, -26], [6.6, -19]]), true, 3), { bevel: 2 }).commit('B', { only: [tr], tex: (x, y) => (((floor(y / 3) % 2) + 2) % 2 ? .06 : -.16) }); P.bosse(...T(-3.4, -36), 5, 3.6, .26, [tr]); P.bosse(...T(6.6, -36), 4.4, 3.4, .26, [tr]); P.sillon(pl([[2, -38], [2.4, -20]]), .6, .2, [tr]); lueur(P, ...T(2.4, -35.6), 4.6, .3 + G * .8);
      { P.begin().poly(spline(pl([[-7.6, -21.6], [0, -20], [8, -21.8], [8.4, -18.6], [0, -16.8], [-8, -18.4]]), true, 3), { bevel: 1.4 }).commit('gold', { bias: -.14 }); P.begin().ball(...T(1.4, -18.6), 2.4).commit('gold', { edge: 2 }); P.begin().ball(...T(1.4, -18.6), 1.3).commit('G', { glow: .5 + G * .3, edge: 0 }); const w = v * 3 + sin(f); P.begin().poly([T(-2.4, -17), T(5.4, -17), [T(6, -9)[0] - w * .4, T(6, -9)[1]], [T(4.4, -3)[0] - w, T(4, -3)[1]], [T(2, -6)[0] - w, T(2, -6)[1]], [T(-.4, -1.6)[0] - w, T(0, -1.6)[1]], [T(-3, -7)[0] - w * .6, T(0, -7)[1]]], { bevel: 1.4 }).commit('B', { bias: .02, shadow: [1, 1, .24] }); P.pli([T(1.4, -16), [T(1, -4)[0] - w * .8, T(1, -4)[1]]], 1.6, .24, [P.order]); }
      RC.plaque(P, g, pl([[-9.4, -40], [1, -42.4], [10.6, -39.6], [11.6, -34], [7, -28.4], [1.6, -26.4], [-5, -28.6], [-10.4, -34]]), { bv: 3, cv: .8, filet: pl([[-6, -37], [1.4, -30], [8, -37]]) }); if (g.armure >= 0) { lames(P, g, 4, (a, b) => [T(5 + a * .6, -19.4 + a * 11), T(9.4 + a * 2.4, -20 + a * 10), T(10 + b * 2.2, -20 + b * 10), T(5 + b * .6, -19.4 + b * 11)], { bias: -.1 }); lames(P, g, 4, (a, b) => [T(-9.6 - a * 1.8, -20.4 + a * 11), T(-3 - a * .4, -19 + a * 12), T(-3 - b * .4, -19 + b * 12), T(-9.6 - b * 1.8, -20.4 + b * 11)]); }
      // la tête du milieu : celle du roi
      const N = lis([[...T(1, -39), 6.4], [...T(3 + p.tx * .5, -45 + p.ty * .5), 5], [...T(6 + p.tx, -49 + p.ty), 4.4]]); serpent(P, N, 'A', 'B', { e: 1.9 }); const H = mul(xf(...T(5.6 + p.tx, -50 + p.ty)), xf(0, 0, .12 + p.tilt + p.lean * .5, .92));
      const B = tete(P, H, { j: gueule(p), L: .8, H: 1.06, oeil: p.oeil, feu: G, f, cornes() { corne(P, 2.4, -5.4, 2, -11, 3, -3.4, 'D', { bias: -.18 }); corne(P, -3, -2, -9, -3, 2.8, 2, 'D', { bias: -.14 }); }, avant() { corne(P, -1, -5.4, -4.6, -12.4, 4, -4.4); corne(P, -3.4, -3, -8, -6, 3, 2.6); corne(P, -3, 1.4, -6.6, 3.4, 2.4, -1.4, 'D', { bias: -.06 }); P.begin().poly(spline([[-4, -3.6], [-1, -6.6], [4, -7.2], [8.4, -5.6], [8, -4.2], [3.6, -5.6], [-.4, -4.8], [-3, -2]], true, 3), { bevel: 1 }).commit('gold', { edge: 1 }); P.dot(4.6, -6.2, 'j7', .9); if (g.casque >= 0 || g.cq >= 0) RC.port(P, g, p, 0, -3, 5.2, .05); } });
      const e = T(-8.4, -36), h = [e[0] + 24 + p.hx, e[1] + 14 + p.hy]; bras(P, g, p, e, h, 3.3, { l: 11.6 }); chaine(P, h[0] - 3.4, h[1] + 3, 4, 1.5 + .24 * sin(f - 1) + v * .4); P.begin().ball(h[0] - 3.6, h[1] - .4, 1.7, 3, .3).commit('iron', { edge: 1 });
      { const q = T(-9.6, -38); P.begin().poly(spline([[q[0] - 5, q[1] + 3], [q[0] - 3.6, q[1] - 3.4], [q[0] + 2, q[1] - 4.4], [q[0] + 5, q[1] + 1], [q[0] + 2.6, q[1] + 4.4], [q[0] - 2, q[1] + 5]], true, 3), { bevel: 2.4, curve: .6 }).commit('D', { grain: 'dnOs', bias: -.14, shadow: [1, 1, .24] }); for (const a of [-2.5, -1.9, -1.3]) corne(P, q[0], q[1] - 1, cos(a) * 7, sin(a) * 7, 2.4, .8, 'D', { edge: 1, bias: -.06 }); RC.ornement(P, g, q[0], q[1], -.3, 1.3); }
      souffle(P, ...B.gueule, .14 + p.lean * .4, p.fx * (p.bouche === 'yell' ? 1 : 0), { f: p.ph, l: 38, w: 11 });
      usure(P); return { hand: h, head: B.haute, eye: B.oeil, mouth: B.gueule, chest: T(2, -32), k: 1.12, light: [...T(3, -34), '#f874bc', 20, .24 + G * .4] };
    },
  });

  /* ================= L'HYDRE DE LERNE =================
     Sept cous, une tête immortelle, et une plaie brûlée où il en repousse déjà deux. Elle mord ses armes. Le crabe est venu aussi. */
  RC.espece('drag-hydre', {
    pen: [214, 126, 92, 100], fight: { front: 24, hit: [2, 24], reach: 34, shadow: [66, 9, 0], chips: ['#a878fa', '#4e4f1f'] }, clips: lent(30, 9),
    dessin(P, p, g) {
      const f = p.ph * TAU, C = corps(p, .35), T = (x, y) => ap(C, x, y), x0 = p.x * .4, G = braise(p), O = xf(x0, 0), y0 = p.y * .5;
      // l'eau du marais
      dans(P, O, () => { P.begin().poly(spline([[-44, .4], [-30, -3], [-6, -4.4], [20, -4], [40, -1.6], [46, 1], [30, 3], [0, 3.6], [-30, 3]], true, 3), { bevel: 1.4 }).commit('water', { bias: -.26, tex: (x, y) => (sin(x * .12 + y * .9 + f) > .8 ? .22 : 0) }); for (const [x, h, a] of [[-38, 21, -.1], [-35.6, 27, .04], [-33, 17, .12], [39, 15, .1], [41.6, 20, .02]]) { const X = x + a * h + sin(f + x) * .5 - p.v; P.line(x, 0, X, -h, 'A', .3); P.line(x + .7, 0, X + .7, -h, 'A', .5); P.begin().limb(X + .3, -h + 1, 1.2, X + .4, -h - 4, 1.1).commit('leather', { edge: 1 }); } });
      const q = lis([[-14, -9, 8], [-26, -9, 6], [-36, -6, 4.2], [-43 - p.v, -9 + sin(f), 2.6], [-46 - p.v * 2, -16 + sin(f) * 1.4, 1.2]].map(([x, y, r]) => [x + x0, y, r])); serpent(P, q, 'A', 'B', { bias: -.14, dos: 1 }); crete(P, q, 7, .1, .9, (t) => 4 - t * 2.2, { m: 'C', bias: -.1, c: 1 });
      /* les cous : [points, angle de la tête, taille, ton, humeur, phase] */
      const cou = (pts, a, k, b, w, o = {}) => { const s = sin(f + w), c = cos(f * 1 + w * 1.7), n = pts.length, L = lis(pts.map(([x, y, r], i) => { const u = (i / (n - 1)) ** 1.4; return [...T(x + u * (1.7 * s + p.tx * 1.4 + (o.dx || 0)), y + y0 * 0 + u * (1.1 * c + p.ty + (o.dy || 0))), r]; })), z = L[L.length - 1], dodo = p.dort || o.dort; serpent(P, L, o.m || 'A', 'B', { bias: b, e: 1.9, sh: [1, 2, .26], vv: .34 }); crete(P, L, 8, .16, .92, 2.6 * k + .6, { m: 'C', bias: b });
        return tete(P, xf(z[0], z[1], a + p.tilt + .08 * c, k * (o.miroir ? 1 : 1), k), { j: dodo ? .02 : o.j != null ? o.j : max(gueule(p), .14 + .2 * max(0, s)), L: .84, H: .92, m: o.m || 'A', bias: b, dents: 1.25, langue: o.langue, oeil: dodo ? 'closed' : p.oeil, feu: dodo ? 0 : G * .8, f: f + w, ko: k < .7 ? 1.3 : 1.1, vo: b < -.15 ? .7 : 1, avant() { for (const [x, y, dx, dy, e] of [[2, -6, -4, -4.4, 2], [-1, -5, -6.4, -3.6, 2.2], [-3, -2, -7, -1, 2]]) corne(P, x, y, dx, dy, e, 1, 'D', { edge: 1, bias: b }); if (o.avant) o.avant(P); } }); };
      cou([[-4, -16, 6], [-16, -24, 4.6], [-24, -34, 3.8], [-22, -44, 3.2], [-15, -47, 2.8]], .06, .62, -.2, 1.2);
      cou([[6, -16, 6], [14, -28, 4.6], [15, -40, 3.8], [22, -48, 3.2], [27, -48, 2.8]], .1, .64, -.18, 3.1, { langue: 1 });
      P.derriere = P.order;
      const pas = (i, x) => { const [dx, dy] = RC.pas(p, i, 2, 4, 2.4); return [x + x0 + dx, dy]; }; patte(P, T(-11, -10), pas(1, -6), 7, 7, 3.6, { bias: -.24, sens: 1 }); patte(P, T(12, -11), pas(0, 17), 7, 7, 3.4, { bias: -.24, sens: 1 });
      const L = lis([[-20, -9.6, 7.6], [-8, -13.4, 11.4], [6, -14, 11], [13, -14, 8.6]].map(([x, y, r]) => [...T(x, y), r])); serpent(P, L, 'A', 'B', { e: 2.5, vv: .44 }); crete(P, L, 7, .02, .5, 4, { m: 'C' });
      cou([[-3, -19, 6], [-11, -32, 5], [-13, -43, 4.2], [-7, -51, 3.6], [-1, -52, 3.2]], .08, .74, -.06, 2.2);
      // le cou tranché et brûlé, deux têtes neuves
      { const s = sin(f + 5), N = lis([[...T(-7, -19), 5.4], [...T(-18, -23), 4.6], [...T(-25 + s * .6, -26), 4.2]]); serpent(P, N, 'A', 'B', { bias: -.02, e: 1.9, dos: 1 }); const z = N[N.length - 1]; P.begin().ball(z[0] - .8, z[1] - .4, 3.4, 4.2, .4).commit('char', { bias: .1 }); lueur(P, z[0] - 1, z[1] - .4, 3, .7, 'hot'); for (const [dx, dy, w] of [[-7, -6, 0], [-9, 1.6, 2]]) { const e = [z[0] + dx + sin(f + w), z[1] + dy + .6 * cos(f + w)]; P.begin().limb(z[0] - 1, z[1], 2.1, e[0], e[1], 1.6).commit('A', { bias: .1, edge: 1 }); P.begin(.5).ball(e[0] - .4, e[1] - .3, 2.8, 2.3).ball(e[0] - 3.2, e[1] + .4, 2.2, 1.4).commit('A', { bias: .12 }); P.path([[e[0] - 5, e[1] + 1], [e[0] - 1.6, e[1] + 1.2]], 'maw', .3); P.dot(e[0] - 1.6, e[1] - .9, 'G', .95); P.dot(e[0] - .9, e[1] - .9, 'G', .7); tri(P, [e[0], e[1] - 2], [e[0] + 1.6, e[1] - 1.6], [e[0] + 2, e[1] - 4], 'C', { edge: 1 }, .6); } }
      const pl = (l) => l.map(([x, y]) => T(x, y)); RC.plaque(P, g, pl([[-8, -23], [2, -25.6], [13, -23], [18, -16], [15, -8], [6, -6], [-4, -10]]), { bv: 3, cv: .8, filet: pl([[-3, -20], [6, -11], [13, -19]]) });
      const M = cou([[4, -20, 6.4], [2, -34, 5.6], [5, -45, 4.8], [11, -53, 4.2], [16, -54, 3.8]], .1, .94, .06, 0, { m: 'D', langue: 1, avant() { P.begin().poly(spline([[-3.4, -3.4], [0, -6.8], [5, -7], [8, -5.4], [4, -5.4], [0, -4.6], [-2.6, -1.8]], true, 3), { bevel: 1 }).commit('gold', { edge: 1 }); for (const [x, h] of [[-1, 4.6], [2, 5.6], [5, 4.4]]) tri(P, [x - 1.2, -6.2], [x + 1.2, -6.6], [x - .6, -6.4 - h], 'gold', { edge: 1 }); if (g.casque >= 0 || g.cq >= 0) RC.port(P, g, p, 0, -3, 5.4, .05); } }); // l'immortelle
      if (g.armure >= 0) RC.ornement(P, g, ...T(2, -23), -.3, 1.3);
      // deux gueules armées
      const b2 = cou([[9, -17, 5.6], [20, -25, 4.6], [22, -33, 3.8], [28, -37 , 3.2]], .12, .72, .0, 4.4, { dx: p.h2x * .8, dy: p.h2y * .8, j: g.arme >= 0 && g.famille === 'jumelles' ? .16 : null }), h2 = b2.gueule;
      patte(P, T(-12, -11), pas(0, -12), 8, 8, 4.4, { sens: 1 }); patte(P, T(9, -11), pas(1, 11), 7.6, 7.6, 3.8, { sens: 1 });
      cou([[6, -10, 5], [16, -5, 4], [24, -4.4, 3.4], [29, -3.4, 3]], .1, .66, -.04, 5.4, { dort: p.fx < .2 && p.oeil !== 'hurt' }); // celle-ci dort
      const bn = cou([[11, -14, 5.6], [22, -13, 4.6], [28, -18, 3.8], [32, -20, 3.4]], .08, .76, .04, 2.8, { dx: p.hx, dy: p.hy, j: .16 }), h = bn.gueule; RC.arme(P, g, h[0] - 1, h[1] - .6, p.wa, { k: 1.1, seconde: [h2[0] - 1, h2[1] - .6, p.wb + .5] }); for (const z of [h, h2]) if (g.arme >= 0 && (z === h || g.famille === 'jumelles')) for (const d of [-2.4, .4]) { P.begin().lock(z[0] + d, z[1] - 2.4, .4, 3.2, 1.2, .3).commit('fang', { edge: 1 }); }
      // le crabe, envoyé par Héra
      dans(P, xf(-24 + x0 + .5 * sin(f * 2), -1.4), () => { for (const s of [-1, 1]) { for (const [a, b] of [[3, -1.6], [4.4, .4]]) P.line(s * 1.4, -.6, s * a, b, 'scarf', .4); P.begin().ball(s * 4, -3.4 - max(0, s * sin(f * 2)), 1.4, 1.1).commit('scarf', { edge: 1, bias: .06 }); } P.begin().ball(0, -1.6, 3, 1.9).commit('scarf', { bias: .04 }); P.dot(-1, -3.6, 'ink', .1); P.dot(1, -3.6, 'ink', .1); });
      souffle(P, ...M.gueule, .1 + p.lean * .4, p.fx * (p.bouche === 'yell' ? 1 : 0), { f: p.ph, l: 38, w: 11 });
      rase(P, 2.4); usure(P); return { hand: h, head: M.haute, eye: M.oeil, mouth: M.gueule, chest: T(4, -18), k: 1.1, light: [...M.gueule, '#a878fa', 20, .24 + G * .4] };
    },
  });

  /* ================= OSSUAIRE, MORT SANS S'ARRÊTER =================
     Plus rien sur les os, sauf un feu froid qui tient le tout ensemble. Il porte encore l'épée qui l'a tué, et la bannière de celui qui l'a tenue. */
  RC.espece('drag-os', {
    pen: [224, 142, 104, 114], fight: { front: 30, hit: [2, 26], reach: 32, shadow: [62, 8, -4], chips: ['#88dcff', '#d8d0bc'] }, clips: lent(28, 10),
    dessin(P, p, g) {
      const f = p.ph * TAU, C = corps(p, .45), T = (x, y) => ap(C, x, y), x0 = p.x * .4, G = braise(p), bat = .1 * sin(f - .5) + p.v * .2 - p.fx * .26;
      const os = (a, b, r, o = {}) => { P.begin(.5).membre(a[0], a[1], b[0], b[1], [[0, 1.5, 1.4], [.16, .9, .9], [.5, .68, .72], [.84, .9, .9], [1, 1.5, 1.4]], r).commit(o.m || 'A', { grain: 'dnOs', bias: o.b || 0, edge: o.edge, shadow: [1, 1, .2] }); };
      const jambe = (h, w, r, s, b, l) => { const k = ik(h[0], h[1], w[0] - 3.4, w[1] - 4.6, l, l, s); os(h, [k.x, k.y], r, { b }); os([k.x, k.y], [k.ex, k.ey], r * .74, { b }); os([k.x + 1, k.y + .6], [k.ex + .8, k.ey - .4], r * .4, { b: b - .1, edge: 1 }); os([k.ex, k.ey], [w[0], w[1] - 1], r * .6, { b, edge: 1 }); for (let i = 0; i < 3; i++) corne(P, w[0] - .6 + i * 1.5, w[1] - 1.4, 3.4, 1.4, 1.5, .6, 'D', { bias: b + .04, edge: 1 }); return k; };
      const pas = (i, x) => { const [dx, dy] = RC.pas(p, i, 4, 5, 3); return [x + x0 + dx, dy]; };
      // les ailes : des doigts nus, trois lambeaux
      dans(P, mul(C, xf(9, -33, -bat * .6)), () => aile(P, [10, 11, 24, 25, 22, 17], [-1.5, -1.0, -.36, .04, .5, 1.1], [2, 7], { os: 'A', m: 'B', ton: -.26, dech: .8, g: 15, c: .42, k: .8 }));
      const A = lis([[-46 - p.v * 2 + x0, -19 + 1.4 * sin(f), 1], [-40 - p.v + x0, -11 + sin(f), 1.6], [-30 + x0, -9, 2.1], ...[[-20, -16, 2.8], [-9, -25, 3.2], [3, -30, 3.3], [13, -33, 3], [20 + p.tx * .3, -38 + p.ty * .3, 2.6], [25 + p.tx * .8, -39.6 + p.ty * .8, 2.3], [30 + p.tx, -37.4 + p.ty, 2.1]].map(([x, y, r]) => [...T(x, y), r])]);
      P.derriere = P.order;
      jambe(T(-13, -20), pas(1, -10), 2.1, -1, -.26, 11.4); jambe(T(11, -26), pas(3, 13), 2, 1, -.26, 12.4);
      // la cage : les côtes du fond, le feu, les côtes de devant
      const cotes = (b, d, s) => { for (let i = 0; i < 6; i++) { const q = sur(A, .5 + i * .046), l = 11 + 3.4 * sin((i + 1) / 7 * PI), L = lis([[q[0], q[1], 1.1], [q[0] - 2.6 + d, q[1] + l * .42, 1], [q[0] + .4 + d, q[1] + l * .84, .8], [q[0] + 4.4 + d, q[1] + l, .45]], 4); P.begin(); tuyau(P, L); P.commit('A', { grain: 'dnOs', bias: b - s * i, edge: 2 }); } };
      cotes(-.32, 2.4, 0); const c = T(4, -22); for (const [x, y, h, w, z] of [[-6, 4, 11, 7, 0], [4, 3.4, 12, 7, 2], [-1, 5, 17 + G * 5, 10, 1]]) flamme(P, c[0] + x, c[1] + y, h, w, f * 2 + z); 
      cotes(.02, 0, .01);
      // l'épée qu'on y a laissée
      dans(P, xf(...T(-1, -26), -2.06), () => { P.begin().poly([[-13, -.6], [-11, -1.3], [9, -1.6], [9, 1.6], [-11, 1.3]], { bevel: 1.2 }).commit('rust', { bias: .04 }); P.begin().poly([[9, -4.6], [10.8, -4.6], [10.8, 4.6], [9, 4.6]], { bevel: .8 }).commit('iron'); P.begin().limb(10.8, 0, 1, 16, 0, .9).commit('leather'); P.begin().ball(17, 0, 1.6).commit('iron'); });
      // l'échine : une vertèbre après l'autre, et le froid qui passe entre elles
      P.path(A.filter((q, i) => i % 2 === 0).map((q) => [q[0], q[1]]), 'G', .3); for (let i = 0; i < 27; i++) { const u = i / 26, q = sur(A, u), r = q[3], h = 2 + 5 * sin(clamp(u * 1.15, 0, 1) * PI), nx = sin(q[2]), ny = -cos(q[2]); P.begin(.4).ball(q[0], q[1], r * .78, r * 1.04, q[2]).commit('A', { grain: 'dnOs', edge: 1, bias: .02 }); P.begin().poly([[q[0] - cos(q[2]) * r * .5, q[1] - sin(q[2]) * r * .5], [q[0] + nx * h - cos(q[2]) * h * .5, q[1] + ny * h - sin(q[2]) * h * .5], [q[0] + cos(q[2]) * r * .5, q[1] + sin(q[2]) * r * .5]], { bevel: .9 }).commit('A', { grain: 'dnOs', bias: .06, edge: 1 }); if (i % 4 === 1) P.dot(q[0], q[1], 'G', .5 + .4 * sin(f - i)); }
      for (let i = 0; i < 5; i++) { const q = bord(A, .3 + i * .13, -1, 1.4); flamme(P, q[0], q[1], 5 + 2 * sin(f + i * 2), 3.4, f * 2 + i * 1.7); }
      // bassin et omoplate
      P.begin(1).ball(...T(-14, -20), 5.4, 3.6, -.5).ball(...T(-17, -17), 3, 2.4).commit('A', { grain: 'dnOs' }); P.begin().ball(...T(-13.6, -19.6), 1.8, 1.4).commit('ink', { edge: 1 });
      jambe(T(-15, -18), pas(0, -18), 2.7, -1, .02, 11.4);
      dans(P, mul(C, xf(3, -33, bat)), () => aile(P, [13, 13, 32, 35, 32, 25], [-2.36, -1.5, -2.74, -3.08, -3.5, -4.02], [-15, 10], { os: 'A', m: 'B', ton: -.08, dech: .74, g: 21, c: .4 }));
      P.begin(1).poly(spline([T(6, -36), T(13, -35), T(13, -29), T(8, -24), T(5, -29)], true, 3), { bevel: 1.8 }).commit('A', { grain: 'dnOs', shadow: [1, 1, .24] });
      const pl = (l) => l.map(([x, y]) => T(x, y)); RC.plaque(P, g, pl([[4, -37], [13, -38], [18, -33], [16, -25], [10, -20.6], [5, -25]]), { bv: 3, cv: .8, filet: pl([[7, -33], [13, -34], [13, -26], [10, -23]]) }); if (g.armure >= 0) lames(P, g, 3, (a, b) => [T(-19.4 - a * .8, -22.6 + a * 7), T(-8 - a * 2, -27 + a * 10), T(-8 - b * 2, -27 + b * 10), T(-19.4 - b * .8, -22.6 + b * 7)]);
      // le crâne
      const H = mul(xf(...T(30 + p.tx, -37.4 + p.ty)), xf(0, 0, .22 + p.tilt + p.lean * .5, 1.12)), j = max(.16, gueule(p)), D = mul(H, xf(.6, 1.6, j * .62)), U = mul(H, xf(0, 0, -j * .16)), E = p.oeil;
      dans(P, U, () => { corne(P, 0, -4.4, -8, -8, 3, 3.6, 'D', { bias: -.2 }); corne(P, -3, 0, -8, 1.4, 2.4, -1.6, 'D', { bias: -.16 }); });
      if (!p.dort) { P.begin(1).ball(...ap(H, 4, 1.4), 5, 2.6 + j * 2, .2).commit('G', { glow: .14 + G * .3, edge: 0, tex: (x, y) => (noise(x * .3 + p.ph * 8, y * .3) - .5) * .4 }); }
      dans(P, D, () => { P.begin(.6).poly([[-3, -1.6], [-1, .4], [5, 1.2], [12, .8], [16.4, -1], [16.8, 1], [14, 2.6], [6, 3.2], [-1, 2.6], [-3.6, 1]], { bevel: 1.2 }).commit('A', { grain: 'dnOs', bias: -.06 }); for (let i = 0; i < 7; i++) tri(P, [3.6 + i * 1.9, 1], [5 + i * 1.9, .9], [4 + i * 1.9, -1.6 - (i === 6 ? 1.6 : (i % 2) * .7)], 'fang', { edge: 1, bias: -.1 }, .6); });
      dans(P, U, () => {
        for (let i = 0; i < 7; i++) tri(P, [5 + i * 1.9, -.6], [6.4 + i * 1.9, -.7], [5.7 + i * 1.9, 1.8 + (i === 6 ? 1.8 : (i % 2) * .8)], 'fang', { edge: 1 }, .6);
        P.begin(1).poly([[-4.6, -2], [-2, -5.6], [2.6, -6.8], [6.6, -5.6], [9, -3.8], [13.6, -4], [17, -3.8], [18.8, -1.8], [18.4, .4], [12, -.2], [7.6, .6], [4.4, 2.4], [1.6, 3], [-2, 2.2], [-4.4, .6]], { bevel: 2.2, curve: .3 }).commit('A', { grain: 'dnOs', bias: .06, shadow: [0, 1, .24] }); const id = P.order;
        P.begin().poly(spline([[2, -2.6], [4, -4.6], [7.4, -3.8], [7.6, -1.8], [4.8, -.6], [2.6, -1]], true, 3), { bevel: 0 }).commit('ink', { edge: 0 }); P.begin().poly([[12.6, -2.6], [15.6, -3], [16, -1.8], [13.6, -1.4]], { bevel: 0 }).commit('ink', { edge: 0 }); P.begin().poly([[-1.6, -1], [.8, -1.4], [.6, 1], [-1.2, 1]], { bevel: 0 }).commit('ink', { edge: 0 }); P.sillon([[8.6, -3.6], [12, -2], [16, -.8]], .5, .2, [id]); P.sillon([[-1, -5], [1.6, -3.4], [.8, -1.6]], .4, .24, [id]);
        if (E !== 'closed' && E !== 'blink') { P.begin().ball(5, -2.6, 1.7, 1.4 * (E === 'hurt' ? .5 : 1)).commit('G', { glow: .56, edge: 0 }); P.dot(5.2, -2.7, 'G', .98); P.dot(5.8, -2.7, 'G', .98); flamme(P, 4.4, -3.6, 5 + G * 4, 2.6, f * 2); } else P.path([[3.6, -2], [6.4, -2.2]], 'G', .2);
        P.begin().poly([[-1, -5], [3, -6.8], [7, -5.4], [9, -3.8], [6, -4.4], [2.4, -4]], { bevel: 1 }).commit('A', { grain: 'dnOs', bias: .12, edge: 1 }); corne(P, -1.4, -4.6, -10.4, -8.4, 4, 5); corne(P, -3.6, -.6, -10, -1, 3, 2.4); if (g.casque >= 0 || g.cq >= 0) RC.port(P, g, p, 0, -2.8, 5.2, .06);
        // la bannière accrochée à la corne
        const w = p.v * 4 + 1.4 * sin(f); P.begin().poly(spline([[-7.6, -9.4], [-5.4, -7.4], [-6.6 - w * .3, -1], [-7 - w * .8, 5], [-9.4 - w, 3], [-10.4 - w, 7], [-12.6 - w, 2.4], [-11.4 - w * .5, -4]], true, 3), { bevel: 1.4 }).commit('C', { grain: 'tissu', shadow: [1, 1, .24] }); P.pli([[-8, -8], [-9.6 - w * .6, 3]], 1.4, .24, [P.order]); P.path([[-9 - w * .3, -3], [-8 - w * .3, -1], [-9.6 - w * .4, .4]], 'gold', .6); });
      const e = T(10, -30), h = [e[0] + 16 + p.hx, e[1] + 11 + p.hy]; RC.arme(P, g, h[0], h[1], p.wa, { k: 1.1 }); { const k = ik(e[0], e[1], h[0], h[1], 11.4, 11.4, 1); os(e, [k.x, k.y], 2.5); os([k.x, k.y], [k.ex, k.ey], 1.8); os([k.x + .6, k.y + 1.6], [k.ex, k.ey + 1], .9, { edge: 1, b: -.1 }); P.begin().ball(k.x, k.y, 2.1).commit('A', { grain: 'dnOs', edge: 1 }); for (let i = 0; i < 3; i++) { P.begin().limb(h[0] - 1, h[1] - 1.4 + i * 1.5, .9, h[0] + 2.4, h[1] - 1.8 + i * 1.5, .7).commit('A', { edge: 1, bias: .08 }); corne(P, h[0] + 2.4, h[1] - 1.8 + i * 1.5, .6, 3, 1.3, .4, 'D', { edge: 1 }); } } RC.ornement(P, g, ...T(9, -33), -.4, 1.2);
      const m = ap(H, 15, 1 + j * 2.6); souffle(P, ...m, .2 + p.lean * .4, p.fx * (p.bouche === 'yell' ? 1 : 0), { f: p.ph, l: 40, w: 14 });
      usure(P); return { hand: h, head: ap(U, 0, -5), eye: ap(U, 5, -2.6), mouth: m, chest: T(4, -26), k: 1.1, light: [...T(4, -24), '#48acfc', 28, .34 + G * .4] };
    },
  });

  /* ================= L'ARMURE DU DRAGON PARTI =================
     Assise, comme on l'a laissée. Rien dedans, qu'un peu de lune. Un oiseau a fait son nid entre deux plaques : elle ne bouge plus de ce côté. */
  RC.espece('drag-armure', {
    pen: [196, 136, 84, 110], fight: { front: 20, hit: [2, 28], reach: 32, shadow: [48, 8, -4], chips: ['#c4c8f4', '#6a667c'] }, clips: lent(30, 9),
    dessin(P, p, g) {
      const f = p.ph * TAU, C = corps(p, .5), T = (x, y) => ap(C, x, y), x0 = p.x * .5, G = braise(p), pl = (l) => l.map(([x, y]) => T(x, y)), v = p.v, jeu = p.oeil === 'hurt' ? 2 : p.fx * 1.6;
      const M = g.armure >= 0 ? RIG.METALS[g.armure] : 'Am', L = g.armure >= 0 ? RIG.GLOWS[g.armure] : 'G';
      const tole = (l, o = {}) => { P.begin().poly(o.net ? l : spline(l, true, 3), { bevel: o.bv || 2, curve: o.cv == null ? .6 : o.cv }).commit(o.m || M, { bias: (o.b || 0) - .04, shadow: o.sh || [1, 2, .28], edge: o.edge, grain: 'metal' }); const id = P.order; if (o.or !== 0) P.path(l.slice(0, o.or || 3), 'gold', .5 + (o.b || 0)); return id; }, clous = (l, b = 0) => l.forEach(([x, y]) => { P.dot(x, y, 'gold', .8 + b); P.dot(x + .7, y + .7, 'ink', .2); });
      // les ailes : des lames sur une charnière, et ce qui reste des étendards
      const ail = (x, y, s, b, n, a0, da) => dans(P, mul(C, xf(x, y, .05 * sin(f - .8) * s + v * .16 - jeu * .06)), () => { for (let i = n - 1; i >= 0; i--) { const a = a0 - i * da, l = 46 - i * 4.2, c = cos(a), z = sin(a), w = 3.7; P.begin().poly([[c * 3 - z * w * .5, z * 3 + c * w * .5], [c * l * .7 - z * w, z * l * .7 + c * w], [c * l, z * l], [c * l * .72 + z * w * .7, z * l * .72 - c * w * .7], [c * 3 + z * w * .4, z * 3 - c * w * .4]], { bevel: 1.5 }).commit(M, { bias: b - .03 * i, grain: 'metal', shadow: [1, 1, .24] }); P.line(c * 6, z * 6, c * l * .9, z * l * .9, null, -.2); P.dot(c * l * .68, z * l * .68, 'gold', .7 + b); if (i & 1) { const X = c * l * .8, Y = z * l * .8, q = 2 * sin(f + i) + v * 6; P.begin().poly([[X - 2, Y], [X + 2, Y + .6], [X + 1.4 - q * .5, Y + 9], [X - .4 - q, Y + 13], [X - 1.4 - q * .7, Y + 9], [X - 3 - q, Y + 11.6]], { bevel: 1 }).commit('C', { bias: b, grain: 'tissu' }); } } P.begin().ball(0, 0, 3).commit(M, { bias: b + .06 }); P.dot(0, 0, 'gold', .9); });
      ail(4, -36, -1, -.24, 4, -1.02, -.26); P.derriere = P.order;
      // le vide : ce qui tient les plaques, c'est l'habitude
      const N = lis([[-7, -10, 7], [-3, -21, 8.6], [4, -31, 7.4], [6 + p.tx * .4, -40, 5], [9 + p.tx, -47 + p.ty, 4.2]].map(([x, y, r]) => [...T(x, y), r])); P.begin(); tuyau(P, N); P.commit('ink', { edge: 0 }); lueur(P, ...T(2, -28), 9, .5 + G * .6); lueur(P, ...T(7 + p.tx * .6, -41), 5, .4 + G * .5);
      // la queue : huit anneaux posés par terre, le dernier a roulé un peu plus loin
      const Q = lis([[-12, -7, 6], [-24, -5, 5], [-35, -4, 3.8], [-42 - v, -6 + sin(f) * .3, 2.4]].map(([x, y, r]) => [x + x0, y, r])); for (let i = 7; i >= 0; i--) { const q = sur(Q, i / 7.4 + .03), r = q[3], a = q[2]; dans(P, xf(q[0] - jeu * i * .3, q[1] - (i === 7 ? .4 : 0), a + (i === 7 ? .4 : .05 * sin(i * 3))), () => { P.begin().ball(1.6, 0, r * .4, r * .84).commit('ink', { edge: 0 }); P.begin().poly(spline([[-2.4, -r], [1.8, -r * 1.05], [2.2, 0], [1.8, r], [-2.4, r * .9], [-1.6, 0]], true, 3), { bevel: 1.6, curve: .7 }).commit(M, { bias: -.08, grain: 'metal' }); P.path([[1.9, -r * .8], [2.2, 0], [1.9, r * .8]], 'gold', .4); if (i < 6) tri(P, [2, -r], [-1.4, -r], [2.6, -r - 3.4 + i * .3], M, { edge: 1, bias: .04 }); }); }
      // pattes : cuissot, genouillère, soleret, avec du jour entre elles
      const jambe = (X, Y, F, b, k, ar) => { const [fx, fy] = F; tole([[X - 5 * k, Y - 5 * k], [X + 3 * k, Y - 6 * k], [X + 5 * k, Y], [X + 2 * k, Y + 5 * k], [X - 4 * k, Y + 4 * k]], { b, bv: 2.6, cv: .8 }); const mx = lerp(X, fx, .55) + (ar ? -2 : 1), my = lerp(Y, fy, .55); tole([[mx - 2.6 * k, my - 3.4 * k], [mx + 2.2 * k, my - 3.6 * k], [mx + 2 * k, my + 4 * k], [mx - 1.8 * k, my + 4 * k]], { b: b - .02, bv: 1.6 }); P.begin().ball(mx + .2, my - 4.4 * k, 2.3 * k, 2 * k).commit(M, { bias: b + .08, edge: 1 }); P.dot(mx + .2, my - 4.6 * k, 'gold', .8 + b); tole([[fx - 4, fy - 3.8], [fx + 1, fy - 4.2], [fx + 5.4, fy - 1.4], [fx + 5.6, fy], [fx - 4, fy]], { b, bv: 1.4 }); P.path([[fx - 1, fy - 3.6], [fx - .6, fy - .4]], null, -.24); P.path([[fx + 2, fy - 2.8], [fx + 2.2, fy - .4]], null, -.24); for (let i = 0; i < 3; i++) corne(P, fx + 2 + i * 1.5, fy - 1.6 + i * .3, 3.2, 1.4, 1.6, .5, M, { edge: 1, bias: b + .06 }); };
      const pas = (i, x) => { const [dx, dy] = RC.pas(p, i, 2, 4, 2.6); return [x + x0 + dx, dy]; };
      jambe(...T(9, -15), pas(0, 14), -.16, .92); jambe(...T(-7, -11), pas(0, 1), -.2, .9, 1);
      // dossière, cuirasse
      for (let i = 0; i < 4; i++) { const u = .06 + i * .13, a = bord(N, u, -1, 1.12), b = bord(N, u, 1, .3), c = bord(N, u + .15, 1, .3), d = bord(N, u + .15, -1, 1.12); tole([a, b, c, d].map((q) => [q[0], q[1]]), { b: -.06, bv: 1.8 }); tri(P, [a[0], a[1]], [d[0], d[1]], [(a[0] + d[0]) / 2 - 5, (a[1] + d[1]) / 2 - 3.6], M, { edge: 1, bias: .04 }); }
      const cu = tole(pl([[-1, -36], [7, -37], [13, -31], [14, -22], [9, -14], [2, -12.4], [-3, -20], [-4, -29]]), { bv: 3.6, cv: .9, b: .04, or: 5 }); P.pli(pl([[7, -36], [11, -25], [7, -14]]), 2.6, .3, [cu]); P.path(pl([[1, -31], [6, -27], [11.6, -30]]), L, .5 + .2 * sin(f)); P.path(pl([[2, -20], [6.4, -18], [11, -20.4]]), L, .4 + .2 * sin(f)); P.path(pl([[-1, -26], [1.6, -24], [1, -21], [3, -19]]), 'ink', .16); clous(pl([[-1.4, -33], [-2.4, -28], [-1.6, -22], [2, -15]]));
      { const w = v * 3 + sin(f - 1); P.path([T(-3, -26), [T(-7, -20)[0] - w, T(-7, -20)[1]], [T(-6, -15)[0] - w, T(-6, -15)[1]]], 'leather', .5); P.dot(T(-6, -15)[0] - w, T(-6, -15)[1], 'gold', .8); } // une sangle défaite
      jambe(...T(-10, -10.6), pas(1, -6), .02, 1.16, 1);
      ail(-4, -33, 1, 0, 5, -1.86, .3);
      // le nid
      dans(P, mul(C, xf(-5.4, -38, -.06)), () => { P.begin().ball(0, 0, 4.4, 2).commit('wood', { tex: (x, y) => (hash2(floor(x), floor(y)) - .5) * .5 }); for (const [a, b, c, d] of [[-5, -.4, -2, 1.4], [5, -1, 2, 1.6], [-3, -1.8, 1, -1.2]]) P.line(a, b, c, d, 'wood', .7); const s = p.oeil === 'hurt' || p.fx > .5; P.begin(.6).ball(.4, -2.6, 2.3, 1.8).ball(2.2, -4.4 - (s ? 1 : 0), 1.4, 1.3).commit('hAzur', { bias: .06 }); P.begin().lock(-1.4, -3, -4, -1.6, 1.8, .4).commit('hAzur', { edge: 1 }); P.dot(2.6, -4.6 - (s ? 1 : 0), p.dort ? null : 'ink', p.dort ? -.3 : .05); tri(P, [3.4, -4.8 - (s ? 1 : 0)], [3.4, -3.8 - (s ? 1 : 0)], [5, -4.2 - (s ? 1 : 0)], 'gold', { edge: 1 }, .5); });
      // la gorge, en cinq lames
      for (let i = 0; i < 5; i++) { const u = .6 + i * .078, a = bord(N, u, -1, 1.3), b = bord(N, u, 1, 1.25), c = bord(N, u + .062, 1, 1.25), d = bord(N, u + .062, -1, 1.3); tole([a, b, c, d].map((q) => [q[0] + jeu * (i - 2) * .3, q[1]]), { bv: 1.4, b: .02, or: 2 }); }
      // le heaume
      const j = gueule(p), H = mul(xf(...T(9.6 + p.tx, -48.4 + p.ty - jeu * .6)), xf(0, 0, .2 + p.tilt + p.lean * .5, 1.06)), D = mul(H, xf(0, 1.8, j * .6)), nuit = p.oeil === 'closed' || p.oeil === 'blink';
      dans(P, H, () => { corne(P, .4, -4.6, -6.4, -9, 3.2, 3.4, M, { bias: -.24, grain: 'metal' }); P.begin().poly([[-3, -4], [9, -5], [16, -3], [15, 3 + j * 3], [2, 4], [-3, 2]], { bevel: 0 }).commit('ink', { edge: 0 }); }); lueur(P, ...ap(H, 5, 0), 5, (nuit ? .2 : .7) + G * .4);
      dans(P, D, () => { P.begin().poly([[-2, -1], [3, .6], [11, .8], [16, -.6], [16.6, 1.4], [12, 3.4], [3, 4.4], [-2.4, 2.4]], { bevel: 1.6 }).commit(M, { bias: -.08, grain: 'metal' }); for (let i = 0; i < 5; i++) tri(P, [5 + i * 2.2, .8], [6.8 + i * 2.2, .7], [6 + i * 2.2, -1.6], M, { edge: 1, bias: .06 }, .7); });
      dans(P, H, () => {
        P.begin(.6).poly([[-4.6, -2.4], [-2, -6], [3, -7.4], [8, -6], [13, -4.6], [18.6, -4], [20.4, -1.2], [18.8, 1.4], [15, .2], [9, .6], [7, -1.2], [2.4, -1], [2, 2.8], [-1.6, 3.6], [-4.6, 1]], { bevel: 2.2, curve: .3 }).commit(M, { grain: 'metal', shadow: [0, 1, .3], bias: .04 }); const id = P.order; for (let i = 0; i < 5; i++) tri(P, [9 + i * 2.1, .4], [10.8 + i * 2.1, .3], [10 + i * 2.1, 2.6], M, { edge: 1, bias: .06 }, .7);
        P.begin().poly([[3, -3.6], [9, -4.2], [10, -2.6], [4.4, -1.8]], { bevel: 0 }).commit('ink', { edge: 0 }); if (!nuit) { P.begin().ball(6.4, -2.9, 1.5, .8).commit('G', { glow: .5, edge: 0 }); P.dot(6.6, -3, 'G', .96); P.dot(7.2, -3, 'G', .96); } for (let i = 0; i < 3; i++) P.dot(12.6 + i * 1.8, -2.2 + i * .1, 'ink', .1);
        P.path([[-3, -3], [1, -6], [8, -5], [14, -3.8], [19, -3]], 'gold', .62); P.sillon([[2.4, -1], [-1, -1.6], [-3.6, -1]], .5, .24, [id]); P.begin().ball(-1.4, .8, 1.6).commit('gold', { edge: 1 }); P.dot(-1.4, .8, 'ink', .2);
        corne(P, -2, -5, -10, -8.6, 4, 4.6, M, { grain: 'metal' }); corne(P, -4, -1, -10, -1.4, 3, 2.4, M, { grain: 'metal' }); P.begin().poly([[1, -7], [6, -6.8], [2, -11.4]], { bevel: 1 }).commit(M, { edge: 1, bias: .06 }); if (g.casque >= 0 || g.cq >= 0) RC.port(P, g, p, 0, -3, 5.4, .05); });
      // l'épaule, le gantelet qui tient l'arme tout seul
      const e = T(8, -27), h = [e[0] + 15 + p.hx, e[1] + 4 + p.hy], k = ik(e[0], e[1], h[0], h[1], 9.4, 9.4, 1); RC.arme(P, g, h[0], h[1], p.wa, { k: 1.12 }); lueur(P, k.x, k.y, 3.4, .5 + G * .4); { const a = atan2(k.y - e[1], k.x - e[0]), b = atan2(h[1] - k.y, h[0] - k.x), seg = (x, y, A, l, w, bb) => dans(P, xf(x, y, A), () => { P.begin().poly(spline([[0, -w], [l, -w * .84], [l + .8, 0], [l, w * .84], [0, w], [.8, 0]], true, 3), { bevel: 1.8, curve: .7 }).commit(M, { grain: 'metal', bias: bb, shadow: [1, 1, .26] }); P.path([[l, -w * .7], [l + .6, 0], [l, w * .7]], 'gold', .6); }); seg(e[0] + cos(a) * 2.4, e[1] + sin(a) * 2.4, a, 5.4, 2.8, 0); seg(k.x + cos(b) * 1.6, k.y + sin(b) * 1.6, b, 6, 2.6, .02); P.begin().ball(h[0], h[1], 3, 2.7).commit(M, { edge: 1, grain: 'metal', bias: .04 }); for (let i = 0; i < 3; i++) corne(P, h[0] + 1.6, h[1] - 1.6 + i * 1.7, 2.4, 2.6, 1.7, -.8, M, { edge: 1, bias: .08 }); }
      tole([[e[0] - 6, e[1] + 1], [e[0] - 4, e[1] - 5], [e[0] + 2, e[1] - 5.6], [e[0] + 5.6, e[1] - 1], [e[0] + 3, e[1] + 4.4], [e[0] - 3, e[1] + 4.6]], { bv: 2.6, cv: .9, b: .08, or: 4 }); clous([[e[0] - 3, e[1] + 2.4], [e[0] + 2.4, e[1] + 2.4]]); RC.ornement(P, g, e[0], e[1] - 1, -.2, 1.3);
      souffle(P, ...ap(H, 17, 1 + j * 3), .18 + p.lean * .4, p.fx * (p.bouche === 'yell' ? 1 : 0), { f: p.ph, l: 38, w: 10 });
      usure(P, .8); return { hand: h, head: ap(H, 0, -5), eye: ap(H, 6, -3), mouth: ap(H, 17, 2), chest: T(5, -26), k: 1.12, light: [...T(4, -28), '#c4c8f4', 22, .26 + G * .4] };
    },
  });

  /* ================= LE VOLCAN QUI A FERMÉ =================
     Une montagne à quatre pattes. Des sapins lui ont poussé sur l'épaule, quelqu'un y habite. Au fond du cratère, ça couve encore. */
  RC.espece('drag-cendre', {
    pen: [214, 134, 94, 108], fight: { front: 34, hit: [2, 24], reach: 28, shadow: [76, 9, 0], chips: ['#fa8420', '#4c4456'] }, clips: lent(36, 9),
    dessin(P, p, g) {
      const f = p.ph * TAU, C = corps(p, .22), T = (x, y) => ap(C, x, y), x0 = p.x * .4, G = braise(p), F = p.fx, pl = (l) => l.map(([x, y]) => T(x, y)), fente = (l, t) => { P.path(l, 'ink', .1, { on: true }); P.path(l.map(([x, y]) => [x, y + .7]), 'G', t, { on: true }); };
      // la fumée du cratère ; la colère, quand il se souvient
      const cr = T(-9, -44); for (let i = 0; i < 6; i++) { const u = (p.ph + i / 6) % 1, x = cr[0] - u * u * 22 - p.v * u * 10 + 2 * sin(f + i * 2), y = cr[1] + 1 - u * 20, r = 2.4 + 4.2 * sin(min(1, u * 1.2) * PI * .62); P.begin(1).ball(x, y, r, r * .86).ball(x + r * .8, y + r * .3, r * .66, r * .6).ball(x - r * .7, y + r * .36, r * .6, r * .54).ball(x + r * .2, y - r * .5, r * .6, r * .56).commit('ash', { bias: -.14 - u * .16, edge: 2 }); }
      P.derriere = P.order;
      if (F > .08) { for (let i = 0; i < 12; i++) { const u = (hash2(i, 5) + p.ph * 2) % 1, a = (hash2(i, 9) - .5) * 2.2; const x = cr[0] + a * 22 * u, y = cr[1] - 24 * F * sin(u * PI) * (.5 + hash2(i, 12) * .6); P.begin().ball(x, y, 1.7 - u, 1.7 - u).commit('G', { glow: .8 - u * .5, edge: 0 }); } flamme(P, cr[0], cr[1] + 3, 20 * F, 12, f * 2); }
      // la queue, un éboulis
      const Q = lis([[-22, -15, 10], [-34, -9, 7.4], [-44 - p.v, -5.4, 5], [-51 - p.v * 2, -5 + sin(f) * .6, 3]].map(([x, y, r]) => [x + x0, y, r])); P.begin(); tuyau(P, Q, { e: 1 }); P.commit('A', { grain: 'dnRoche', bias: -.14 }); crete(P, Q, 7, .12, .96, (t) => 7 - t * 3.4, { m: 'D', bias: -.02, c: 1, inc: .3, l: .8 }); { const q = sur(Q, 1); for (const a of [2.4, 3.2, 4]) P.begin().poly([[q[0], q[1] - 2], [q[0] + cos(a) * 7, q[1] + sin(a) * 4 - 1], [q[0], q[1] + 2]], { bevel: 1.6 }).commit('D', { grain: 'dnRoche' }); }
      const colonne = (x, y, w, b, i) => { const [dx, dy] = RC.pas(p, i, 4, 3.4, 1.8), X = x + x0 + dx, a = T(x, y); P.begin(1).poly([[a[0] - w * .8, a[1] - 4], [a[0] + w * .8, a[1] - 4], [X + w * .84, dy - 5], [X + w * 1.1, dy], [X - w * 1.1, dy], [X - w * .9, dy - 5]], { bevel: 3, curve: .5 }).commit('A', { grain: 'dnRoche', bias: b, shadow: [1, 1, .24] }); const id = [P.order]; for (const u of [-.45, .1, .6]) P.sillon([[a[0] + u * w, a[1]], [X + u * w, dy - 3]], .6, .22, id); fente([[a[0] - w * .3, a[1] + 1], [X, dy - 8], [X - w * .2, dy - 5]], .1 + G * .4); for (let k = 0; k < 4; k++) P.begin().poly([[X - w + k * w * .56, dy - 3.6], [X - w * .6 + k * w * .56, dy - 4], [X - w * .4 + k * w * .56, dy + .2], [X - w * .96 + k * w * .56, dy + .2]], { bevel: 1.2 }).commit('D', { edge: 1, bias: b + .02, grain: 'dnRoche' }); };
      colonne(-14, -14, 6, -.22, 1); colonne(17, -14, 5.6, -.22, 3);
      // la montagne
      P.begin(2).poly(pl([[-31, -10], [-33, -18], [-28, -24], [-25, -31], [-19, -34], [-16, -42], [-12, -45], [-9, -42.6], [-5, -44.6], [-2, -40], [3, -36], [8, -33], [15, -31], [22, -28], [25, -20], [22, -11], [10, -7], [-10, -6], [-24, -7]]), { bevel: 7, curve: .4 }); const mo = P.commit('A', { grain: 'dnRoche', shadow: [1, 2, .24], bias: .02 });
      for (const [l, w, n] of [[[[-12, -43], [-17, -30], [-23, -22], [-26, -12]], 5, .34], [[[-5, -43], [-3, -30], [2, -20], [1, -9]], 5, .34], [[[8, -32], [9, -22], [14, -12]], 4, .28], [[[-18, -33], [-12, -22], [-13, -10]], 3.4, .24]]) P.pli(pl(l), w * .5, n, [mo], w);
      P.begin().poly(spline(pl([[-15, -42.6], [-12, -44], [-8.6, -42.4], [-5, -43.6], [-3, -41], [-8, -39.4], [-13, -40]]), true, 3), { bevel: 0 }).commit('ink', { only: [mo] }); P.begin().ball(...T(-8.6, -41.2), 4.4, 1.3).commit('G', { only: [mo], glow: .22 + G * .6 });
      fente(pl([[-10, -39], [-12, -33], [-8, -28], [-10, -21], [-6, -16]]), .16 + G * .6); fente(pl([[-8, -28], [-2, -25], [1, -27]]), .1 + G * .5); fente(pl([[-10, -21], [-17, -18], [-20, -13]]), .1 + G * .5); fente(pl([[10, -28], [13, -22], [11, -17], [15, -12]]), .12 + G * .5);
      P.begin().poly(pl([[-15.4, -41], [-12, -45.4], [-10.4, -42.6], [-12, -40], [-11, -37], [-14, -38], [-17, -35], [-19, -34]]), { bevel: 1.2 }).commit('eyewhite', { only: [mo], bias: -.2 });
      // la mousse, trois sapins, une maison
      P.begin().poly(spline(pl([[-1, -39], [5, -36], [13, -33], [21, -30], [20, -27], [12, -28.6], [6, -30], [0, -34]]), true, 3), { bevel: 1 }).commit('C', { only: [mo], grain: 'feuillage', bias: .06 }); P.begin().poly(spline(pl([[-31, -20], [-27, -26], [-24, -27], [-25, -20], [-29, -16]]), true, 3), { bevel: 1 }).commit('C', { only: [mo], grain: 'feuillage', bias: -.02 });
      const sapin = (x, y, h, b) => { const q = T(x, y), w = .4 * sin(f + x) - p.v * .8; P.begin().limb(q[0], q[1], .7, q[0], q[1] - 2, .6).commit('wood', { edge: 1 }); for (let i = 0; i < 3; i++) { const y1 = q[1] - 1.4 - i * h * .26, r = (3 - i * .8) * h / 9; P.begin().poly([[q[0] - r + w * i * .3, y1], [q[0] + w * (i + 1) * .3, y1 - h * .46], [q[0] + r + w * i * .3, y1]], { bevel: 1 }).commit('C', { edge: i ? 1 : 2, bias: b + i * .05, grain: 'feuillage' }); } }; sapin(1.6, -35.6, 8, -.12); sapin(16.4, -30.4, 9, -.04); sapin(5, -34, 11, .02);
      dans(P, mul(C, xf(11, -31.4, .12)), () => { P.begin().poly([[-3, 0], [-3, -3.8], [3, -3.8], [3, 0]], { bevel: .8 }).commit('hBure', { bias: .04 }); P.begin().poly([[-4, -3.4], [0, -7], [4, -3.4]], { bevel: 1 }).commit('brick', { shadow: [0, 1, .3], bias: .06 }); P.begin().poly([[1.6, -8], [2.8, -8], [2.8, -5], [1.6, -5.6]], { bevel: .5 }).commit('stone', { edge: 1 }); P.dot(-1, -2, 'hot', p.dort ? .2 : .74); P.dot(-1, -2.7, 'hot', p.dort ? .2 : .74); P.dot(1.4, -.6, 'wood', .2); P.dot(1.4, -1.3, 'wood', .2); });
      colonne(-22, -13, 7, 0, 0);
      RC.plaque(P, g, pl([[4, -29], [14, -31], [24, -28], [27, -20], [23, -11], [13, -9], [6, -14]]), { bv: 3.4, cv: .8, filet: pl([[9, -25], [16, -14], [23, -24]]) }); if (g.armure >= 0) lames(P, g, 4, (a, b) => [T(-30.4 - a * 1.2, -24.6 + a * 15), T(-14 + a * 1.6, -30 + a * 18), T(-14 + b * 1.6, -30 + b * 18), T(-30.4 - b * 1.2, -24.6 + b * 15)]);
      // la tête, basse ; une barbe d'orgues de basalte
      const N = lis([[16, -21, 10.4], [25 + p.tx * .4, -22.6 + p.ty * .4, 8.6], [32 + p.tx, -22 + p.ty, 6.8]].map(([x, y, r]) => [...T(x, y), r])); P.begin(); tuyau(P, N, { e: 1 }); P.commit('A', { grain: 'dnRoche', bias: -.02, shadow: [1, 2, .24] }); crete(P, N, 4, .1, .86, 7, { m: 'D', inc: .4, l: .9 }); fente([bord(N, .3, 1, .2), bord(N, .5, 1, .5), bord(N, .7, 1, .3)].map((q) => [q[0], q[1]]), .14 + G * .6);
      const H = mul(xf(...T(32 + p.tx, -22.6 + p.ty)), xf(0, 0, .14 + p.tilt + p.lean * .4, 1.16));
      const B = tete(P, H, { j: gueule(p) * .8, L: .84, H: 1.26, m: 'A', oeil: p.oeil, feu: G, f, dents: .9, cornes() { corne(P, -1, -7, -8, -7, 4.4, 3.6, 'D', { bias: -.16 }); }, menton() { for (const [x, l] of [[13.4, 5], [11, 7.4], [8.4, 9], [5.8, 8], [3, 6]]) P.begin().poly([[x - 1.3, 2.4], [x + 1.2, 2.4], [x + 1, 3 + l], [x - .2, 4 + l], [x - 1.2, 3 + l]], { bevel: 1 }).commit('D', { edge: 2, grain: 'dnRoche', bias: -.04 }); }, avant() { corne(P, -1.4, -6.6, -10, -9, 5.6, 5.4); corne(P, -4, -1.6, -9, -1, 4, 2.4); for (const [x, h] of [[9, 2.2], [12, 2.8], [15, 3.4]]) tri(P, [x - 1.8, -5.6], [x + 1.4, -5.8], [x - 1.2, -5.8 - h], 'D', { edge: 1, grain: 'dnRoche' }); if (g.casque >= 0 || g.cq >= 0) RC.port(P, g, p, -.4, -3.6, 6, .05); } });
      // le bras, gros comme un pilier
      const e = T(18, -19), h = [e[0] + 22 + p.hx, e[1] + 12.4 + p.hy * .8]; RC.arme(P, g, h[0], h[1], p.wa + .34 * (1 - p.fx), { k: 1.16 }); { const k = ik(e[0], e[1], h[0], h[1], 13, 13, 1); P.begin(1).membre(e[0], e[1], k.x, k.y, RC.GALBE.haut, 5).membre(k.x, k.y, h[0], h[1], RC.GALBE.bas, 5).commit('A', { grain: 'dnRoche', shadow: [1, 2, .26], bias: .04 }); fente([[e[0] + 1, e[1] + 1], [k.x - 1, k.y - 2], [k.x + 2, k.y + 1], [h[0] - 4, h[1] - .6]], .14 + G * .6); serre(P, h[0], h[1], 4.6, .1); } RC.ornement(P, g, ...T(16, -24), -.3, 1.5);
      souffle(P, ...B.gueule, .14 + p.lean * .4, F * (p.bouche === 'yell' ? 1 : 0), { f: p.ph, l: 34, w: 14 });
      rase(P, 1.4); usure(P, 1.1); return { hand: h, head: B.haute, eye: B.oeil, mouth: B.gueule, chest: T(8, -22), k: 1.16, light: [...cr, '#fa8420', 26, .2 + G * .5] };
    },
  });

  /* ================= LA WYVERNE DES CRYPTES =================
     Debout, voûtée, ses ailes fermées comme un manteau de deuil. Elle allume un cierge sur chacune de ses cornes, et connaît toutes les clés. */
  RC.espece('drag-crypte', {
    pen: [188, 144, 80, 116], fight: { front: 14, hit: [2, 30], reach: 32, shadow: [38, 7, -2], chips: ['#fadc70', '#6c1c50'] }, clips: lent(26, 9),
    dessin(P, p, g) {
      const f = p.ph * TAU, C = corps(p, .7), T = (x, y) => ap(C, x, y), x0 = p.x * .5, G = braise(p), pl = (l) => l.map(([x, y]) => T(x, y)), v = p.v, ouv = clamp(p.fx * .9 + (p.bouche === 'yell' ? .3 : 0), 0, 1), w = 1.2 * sin(f - .8) + v * 4;
      // l'aile du fond, entrouverte
      dans(P, mul(C, xf(6, -39, -ouv * .3)), () => aile(P, [9, 9, 30, 40, 42, 40], [-.7, -1.6 + ouv * .5, lerp(1.0, .1, ouv), lerp(1.22, .5, ouv), lerp(1.42, .9, ouv), lerp(1.62, 1.3, ouv)], [-2, 16], { m: 'B', ton: -.24, dech: .24, g: 8, c: .1, arc: -.06, griffes: false }));
      // la queue ; une petite cage pend au bout, avec une lumière dedans
      const Q = lis([[-2, -18, 4.4], [-11, -9, 3.6], [-22, -5, 2.6], [-32 - v, -9, 1.8], [-37 - v * 2, -18 + sin(f), 1.3], [-33 - v * 2, -25 + sin(f), .9], [-29 - v * 2, -23 + sin(f), .6]].map(([x, y, r], i) => (i ? [x + x0, y, r] : [...T(x, y), r]))); serpent(P, Q, 'A', 'B', { dos: 1, bias: -.06, e: 1.7 }); crete(P, Q, 9, .1, .8, (t) => 2.8 - t, { c: 1, bias: -.06 });
      { const q = sur(Q, 1), s = .16 * sin(f - 1) + v * .5; dans(P, xf(q[0], q[1], s), () => { chaine(P, 0, 1, 2, PI / 2, 'iron'); P.begin().ball(0, 10, 3.2, 3.6).commit('G', { glow: .34 + .14 * sin(f * 3), edge: 0 }); P.begin().ball(0, 11, 1.4, 2.2).commit('G', { glow: .9, edge: 0 }); P.begin().poly([[-3, 6], [0, 3.6], [3, 6]], { bevel: .8 }).commit('iron'); P.begin().poly([[-3.4, 14], [3.4, 14], [2.6, 15.6], [-2.6, 15.6]], { bevel: .8 }).commit('iron'); for (const x of [-3, 0, 3]) P.line(x, 6, x, 14, 'iron', .16); }); }
      P.derriere = P.order;
      const pied = (i) => { const [dx, dy] = RC.pas(p, i, 2, 5, 3); return [x0 + (i ? 7 : -5) + dx, dy]; }; patte(P, T(4, -20), pied(1), 10.4, 10.4, 2.8, { bias: -.2, sens: -1, pied: 7 }); patte(P, T(-3, -20), pied(0), 10.8, 10.8, 3.2, { sens: -1, pied: 7.6, bias: -.04 });
      // le corps maigre, le cou de vautour
      const L = lis([[-3, -17, 6], [-1, -25, 7], [1, -33, 7.4], [-1, -40, 5.6], [-3 + p.tx * .3, -47, 3.9], [1 + p.tx * .7, -52.4 + p.ty * .7, 3.3], [8 + p.tx, -51 + p.ty, 3]].map(([x, y, r]) => [...T(x, y), r])); serpent(P, L, 'A', 'D', { e: 1.9, bv: -.12 }); crete(P, L, 9, .5, .96, 2.8, { inc: .8 });
      for (let i = 0; i < 4; i++) { const q = T(3.4, -34 + i * 2.8); P.sillon([[q[0] - 3, q[1] - .6], [q[0] + .6, q[1] + .8], [q[0] + 3.6, q[1] - .4]], .5, .2); } lueur(P, ...T(3, -33), 4, .2 + G * .9);
      // la fourrure rase du col
      P.begin(); for (let i = 0; i < 11; i++) { const a = -.5 + i * .36, q = T(-1 + cos(a) * 6, -40 + sin(a) * 2.6); P.lock(q[0], q[1], cos(a) * 5, 3 + abs(sin(a)) * 5, 3.4, 1 + .4 * sin(f + i)); } P.commit('C', { grain: 'poil', shadow: [1, 2, .28] });
      RC.plaque(P, g, pl([[-4, -37], [3, -38], [8.6, -34], [8.4, -26], [4, -20], [-2, -21], [-5, -28]]), { bv: 2.8, cv: .8, filet: pl([[-1, -33], [4, -25], [6.6, -32]]) }); if (g.armure >= 0) for (const u of [.56, .66]) RC.plaque(P, g, [bord(L, u, -1, .7), bord(L, u, 1, 1.05), bord(L, u + .07, 1, 1.05), bord(L, u + .07, -1, .7)].map((q) => [q[0], q[1]]), { bv: 1.5, cv: .5 });
      // la tête chauve, le chandelier
      const H = mul(xf(...T(8.4 + p.tx, -51 + p.ty)), xf(0, 0, .34 + p.tilt + p.lean * .5, .94)), bougie = (x, y, h, i) => { P.begin().limb(x, y, 1.15, x, y - h, 1).commit('D', { edge: 2, bias: .12 }); P.path([[x + .9, y - h + 1], [x + 1, y - h + 2.6]], 'D', .95); if (!p.dort || i === 1) flamme(P, x, y - h - .4, 5 + 1.2 * sin(f * 3 + i * 2) + G * 3, 2.6, f * 3 + i * 2); };
      const B = tete(P, H, { j: gueule(p), L: 1.04, H: .84, m: 'A', oeil: p.oeil, feu: G * .8, f, dents: 1.1, langue: 1, cornes() { const L2 = lis([[0, -4, 1.5], [1.6, -9, 1.2], [6, -12, .8]], 4); P.begin(); tuyau(P, L2); P.commit('C', { grain: 'dnOs', bias: -.2 }); bougie(6, -12, 3.6, 3); }, menton() { for (const [x, l] of [[13, 4], [10, 5.4]]) P.begin().lock(x, 2.6, -2 - v * 2 + .8 * sin(f), l, 1.3, -.6).commit('C', { edge: 1 }); }, avant() { const c = (l, b) => { P.begin(); tuyau(P, lis(l, 4)); P.commit('C', { grain: 'dnOs', bias: b, shadow: [1, 1, .2] }); }; c([[-1, -4.6, 1.8], [-3, -10, 1.4], [-1, -15.4, 1]], 0); c([[-2.4, -8.4, 1.2], [-7, -10.4, 1], [-9.6, -13, .8]], -.04); c([[-3, -2.6, 1.6], [-8, -3.6, 1.3], [-13.4, -7.6, .9]], -.02); bougie(-1, -15.4, 4.6, 1); bougie(-9.6, -13, 3.8, 0); bougie(-13.4, -7.6, 3.2, 2); if (g.casque >= 0 || g.cq >= 0) RC.port(P, g, p, 0, -2.8, 5, .05); } });
      // l'aile de devant, drapée ; elle s'ouvre quand elle crie
      const WS = mul(C, xf(-5, -40, .03 * sin(f - 1) + ouv * .2)); dans(P, WS, () => { const A = aile(P, [9, 9, 36, 41, 40, 36], [-2.3, -1.2 - ouv * .6, lerp(2.3, 3.3, ouv), lerp(1.98, 2.9, ouv), lerp(1.7, 2.4, ouv), lerp(1.46, 1.8, ouv)], [6, 16], { m: 'B', ton: -.02, dech: .2, g: 3, c: .09, arc: .07, griffes: false, k: 1.1 }); for (const [i, n] of [[0, .2], [1, .24], [2, .2]]) if (A.D[i]) P.pli(A.D[i], 1.4, n, A.ids, 3); });
      // le trousseau
      { const q = T(2, -19), s = .2 * sin(f - 1.4) + v * .5; P.path(pl([[-5, -21], [2, -19], [7, -21.4]]), 'leather', .5); dans(P, xf(q[0], q[1], s), () => { for (let a = 0; a < TAU; a += .5) P.dot(cos(a) * 1.8, 1.6 + sin(a) * 1.8, 'gold', .7); for (const [a, l, m] of [[-.3, 6, 'gold'], [.05, 7.4, 'iron'], [.4, 5.4, 'gold']]) { const X = sin(a) * l, Y = 3 + cos(a) * l; P.line(sin(a) * 1.6, 3, X, Y, m, .8); P.dot(X + 1, Y - .4, m, .8); P.dot(X + 1, Y - 1.8, m, .7); } }); }
      // le pouce de l'aile tient l'arme
      const e = T(4, -35), h = [e[0] + 13 + p.hx, e[1] + 9 + p.hy]; bras(P, g, p, e, h, 2, { l: 8.6, coude: true }); RC.ornement(P, g, ...T(-4, -40), -.5, 1.2);
      souffle(P, ...B.gueule, .3 + p.lean * .4, p.fx * (p.bouche === 'yell' ? 1 : 0), { f: p.ph, l: 38, w: 10 });
      usure(P); return { hand: h, head: B.haute, eye: B.oeil, mouth: B.gueule, chest: T(1, -32), k: 1.12, light: [...B.haute, '#fadc70', 24, .4 + G * .3] };
    },
  });
});
