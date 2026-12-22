/* decor-galeries.js : les Galeries noyées. L'eau noire a pris la mine en une nuit ; les lampes brûlent encore.
   Contre la Mère des Ombres, elles s'éteignent : un puits de lumière froide, et des centaines d'yeux au plafond. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Surf, c32, rng, noise, fbm, bayer, clamp, lerp, trunk, DECOR } = RIG, { plus, poutre, plein, motif, cale } = DECOR;

  const CALME = {
    fond: ['#030b14', '#05131e', '#071e2b', '#0a2c3a', '#0f3f4b', '#175660', '#257576', '#46a096', '#8ad4bd', '#d8f8de'],
    loin: ['#0a2a37', '#0f3843', '#174d55', '#2a7170'], mi: ['#061722', '#0a212d', '#10303c', '#194650', '#2b676b', '#55a096'], pres: ['#03090f', '#060f18', '#0b1b25', '#132b35', '#21444c', '#3c6e70', '#7fbfae', '#c6f2d8'],
    bois: ['#0a0c12', '#1a1a1e', '#33291f', '#5c4027', '#a3713a'], boisLoin: ['#071c27', '#0b2632', '#123540', '#1d4d55', '#357778'],
    eau: ['#02080f', '#040f18', '#071a24', '#0c2a35', '#1a4a52', '#58a89c'], sol: ['#08141d', '#102330', '#1b3642', '#2b4f59', '#477478', '#8cc0b2'], rail: ['#0a0f16', '#3a4a50', '#a9d8cc'], front: ['#010408', '#020810', '#04101a', '#082029'],
    lampe: '#ffa03c', coeur: '#fff2bc', cuivre: '#7a4a22', light: [140, 226, 214], litter: ['#2b676b', '#143240'], dust: ['#1f4a52', '#477478'], glow: '#ffc46a', shade: '#01060a', fog: '#3f9c92', shaft: '#a6f2de', air: ['gouttes', 'lucioles'],
  };
  const BOSS = {
    nuit: true, fond: ['#06030d', '#0b0617', '#130a25', '#1d1036', '#2a1a4a', '#3c2b62', '#58487e', '#8379a4', '#b8bcc8', '#e9f6df'],
    loin: ['#1c1236', '#261a45', '#382a5c', '#5b4c80'], mi: ['#0b0618', '#120b22', '#1b1231', '#291d45', '#40325f', '#75749a'], pres: ['#050209', '#0a0512', '#120a1d', '#1c122c', '#2c2042', '#453862', '#7f90a0', '#cfeac4'],
    bois: ['#08050e', '#150d1c', '#251a2c', '#3c2c3e', '#76667a'], boisLoin: ['#120a22', '#1a112f', '#271b40', '#3c2d58', '#6d6490'],
    eau: ['#040209', '#080512', '#100a1e', '#1c142f', '#3a3050', '#a7bfa6'], sol: ['#0e0918', '#191226', '#271d38', '#3a2d4e', '#5a4c6c', '#a3b3a4'], rail: ['#07040c', '#3a3048', '#c3dcbc'], front: ['#020104', '#05020a', '#0a0512', '#140b20'],
    lampe: '#8fdc3c', coeur: '#f0ffb8', cuivre: '#3c3a3a', light: [196, 214, 236], litter: ['#40325f', '#1b1231'], dust: ['#2c2042', '#6d7a7a'], glow: '#b4ff5a', shade: '#030107', fog: '#7a9a78', shaft: '#dcefd8', air: ['gouttes', 'cendres'],
  };
  const EAU = 62, RIVE = 38; // hauteurs, depuis le bas : ligne d'eau lointaine, bord de la langue de pierre

  /* le fond : la nuit de la mine et sa source de lumière, en anneaux francs. calme : le bout de la galerie ; boss : un puits éventré */
  function fond(M, { W, H, moon: [mx, my] }) {
    const s = new Surf(W, H, false), n = M.fond.length;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let v; if (M.nuit) { const f = y / (H - EAU), l = 27 + f * 26, d = (x - mx - (1 - f) * 7) / l, a = Math.abs(d); v = .1 + f * .1 + (a < 1 ? .3 + (1 - a) ** .6 * .3 + (noise(d * 5.5, 3) - .5) * .5 * (1 - f * .3) + (noise(d * 15, 8) - .5) * .2 : 0) + Math.max(0, 1 - Math.hypot((x - mx) / 104, (y - H + 74) / 120)) * .16; }
      else v = .04 + Math.max(0, 1 - Math.hypot((x - mx) / 112, (y - my) / (100 + plus(H) * .55))) ** 1.7 * .98;
      const q = (v + (noise(x * .05, y * .08) - .5) * .06) * n, k = Math.floor(q); s.px[y * W + x] = c32(M.fond[clamp(k + (q - k > .84 + (bayer(x, y) - .5) * .3 ? 1 : 0), 0, n - 1)]);
    }
    return s;
  }
  /* stalactite : anneaux de calcaire, arête claire, goutte au bout. sens -1 : stalagmite */
  function stalac(s, r, x, y, l, w, P, lit, sens = 1) {
    const sd = r() * 99, n = P.length - 1, pli = (r() - .5) * w * .5; for (let j = 0; j < l; j++) { const q = j / l, b = w / 2 * (1 - q) ** .8 * (1 + (noise(sd, j * .32) - .5) * .5) + .4, c = x + pli * q * q, a = Math.round(c - b), e = Math.round(c + b); for (let i = a; i <= e; i++) { const u = (i - c) / b * lit; s.set(i, y + j * sens, P[clamp(Math.floor((.42 + u * .4 + (noise(i * .6 + sd, j * .13) - .5) * .5) * n), 0, n - 1)]); } if (w > 3) s.set(lit > 0 ? e : a, y + j * sens, P[noise(sd + 5, j * .24) > .36 ? n : n - 1]); }
  }
  /* un plafond de roche : masse au bord dentelé, grappes de stalactites ; gap : [x0, x1] laissé ouvert */
  function voute(s, r, W, ep, P, o) {
    const libre = (x) => o.gap && x > o.gap[0] && x < o.gap[1], bord = (x) => { const u = x / W * 6.283; return ep * (.62 + .24 * Math.sin(u * 2 + o.ph) + .3 * (noise(9 + Math.cos(u) * 5, 9 + Math.sin(u) * 5) - .3)) * (libre(x) ? 0 : 1); };
    for (let x = 0; x < W; x++) { const b = bord(x); for (let y = 0; y < b; y++) s.set(x, y, P[clamp(Math.floor((fbm(x * .09, y * .14 + o.ph) * .8 + (y / b) * .22) * (P.length - 1)), 0, P.length - 2)]); if (b > 1) s.set(x, b, P[P.length - 2]); }
    for (let i = 0; i < o.n; i++) { const x = i * W / o.n + r() * 10, l = (r() ** 1.6 * o.l + 6) * (i % 4 ? .6 : 1.2), w = 3 + l * .14; if (libre(x)) continue; const y = Math.max(0, bord(x) - 3), lit = o.lit ? o.lit(x) : i & 1 ? 1 : -1; stalac(s, r, x, y, l, w, P, lit); if (r() < .7) stalac(s, r, x + w * .8, y, l * (.3 + r() * .3), w * .6, P, lit); if (r() < .5) stalac(s, r, x - w * .8, y, l * (.2 + r() * .3), w * .55, P, lit); }
  }
  /* un étai : deux jambes, un chapeau, deux goussets */
  function etai(s, x, y, w, h, e, P, lit) { poutre(s, x, y + h, x + 2, y, e, P, lit); poutre(s, x + w, y + h, x + w - 2, y, e, P, lit); poutre(s, x - 5, y, x + w + 5, y - 1, e + 1, P, lit); poutre(s, x + 1, y + h * .28, x + w * .2, y + 1, e * .7, P, lit); poutre(s, x + w - 1, y + h * .28, x + w * .8, y + 1, e * .7, P, lit); }
  function lampe(s, x, y, M, corde = 4) { s.rect(x, y - corde - 2, 1, corde, M.bois[2]); motif(s, ['.ccc.', 'c...c', '.ccc.', 'cglgc', 'cllgc', 'cglgc', 'ccccc'], x - 2, y - 4, { c: M.cuivre, g: M.lampe, l: M.coeur }); }

  function lointain(M, { H: V, moon }) { // piliers et portiques en enfilade, noyés de brume
    const up = plus(V), W = 270, H = 150 - EAU + 6 + up, s = new Surf(W, H), r = rng(5), P = M.loin, cx = moon[0], g = M.nuit ? [cx - 34, cx + 44] : null;
    voute(s, r, W, 26 + up * .2, P, { n: 24, l: 26 + up * .16, ph: 1, gap: g });
    for (const [d, w] of [[-116, 17], [-74, 11], [66, 13], [104, 20], [140, 12]]) trunk(s, r, cx + d, 0, H, w * .9, w * 1.1, P.slice(0, 3), { lean: 6, wob: 4, flare: 1.2, rim: P[3], lit: d < 0 ? 1 : -1 });
    if (!M.nuit) for (const [w, h, e, k] of [[84, 66, 3, 0], [56, 48, 2.4, 1], [36, 34, 1.6, 2]]) etai(s, cx - w / 2 + k, H - h, w, h, e, [P[0], P[0], P[1], P[k ? 2 : 1], P[k ? 3 : 2]], 1); // la galerie s'enfonce vers la lumière
    for (let y = H - 40; y < H; y++) for (let x = 0; x < W; x++) if (s.get(x, y)) s.mixAt(x, y, M.fog, Math.floor(((y - H + 40) / 40 + (bayer(x, y) - .5) * .14) * 5) / 5 * .36);
    return s;
  }

  /* le plan moyen : le pont de bois rompu, ses chevalets dans l'eau, le wagonnet resté au bord du vide */
  const LAMPES = [[78, 58, 1], [134, 66, 0], [208, 52, 0], [286, 70, 0]]; // x, hauteur au-dessus de l'eau, survit au boss
  function moyen(M, { H: V, moon }) {
    const up = plus(V), W = 330, H = 150 - EAU + 10 + up, s = new Surf(W, H), r = rng(21), P = M.mi, B = M.boisLoin, cx = moon[0] + 24, g = M.nuit ? [cx - 44, cx + 56] : null, lum = (x) => (((x - cx) % W + W + W / 2) % W - W / 2 < 0 ? 1 : -1);
    voute(s, r, W, 15 + up * .2, P, { n: 26, l: 26 + up * .3, ph: 3.4, gap: g, lit: lum });
    for (const [x, w] of [[2, 15], [cx + 66, 13], [cx + 128, 19]]) if (!g || x < g[0] - 6 || x > g[1] + 6) { trunk(s, r, x, 0, H, w, w * 1.3, P.slice(0, 5), { lean: (r() - .5) * 10, wob: 5, flare: 1.6, rim: P[5], lit: lum(x) }); for (let k = 0; k < 4; k++) stalac(s, r, x + (r() - .5) * w * 2.2, H, 7 + r() * 12, 6, P, lum(x), -1); }
    const pont = (y, a, b, n) => { // tablier de a à b, rails dessus, chevalets jusqu'à l'eau
      for (let i = 0; i <= n; i++) { const x = lerp(a, b, i / n), l = lum(x); poutre(s, x - 3, H, x + 2, y, 3, B, l); poutre(s, x + 12, H, x + 8, y, 3, B, l); for (let q = y + 16, k = 0; q < H; q += 24, k++) { poutre(s, x - 2, q, x + 12, q, 2, B, l); if (k) s.line(x - 2, q - 22, x + 11, q - 2, B[2]); } }
      poutre(s, a - 9, y, b + 15, y, 4, B, 1); for (let x = a - 10; x < b + 18; x += 5) s.rect(x, y - 3, 3, 1, B[3]); s.rect(a - 14, y - 5, b - a + 40, 1, B[4]); s.rect(a - 14, y - 4, b - a + 40, 1, B[0]);
      for (let i = 0; i < 9; i++) s.set(b + 26 + i, y - 5 + i * i * .16, B[4]); poutre(s, b + 15, y, b + 23, y + 5, 2, B, 1); // les rails tordus pendent dans le vide
    };
    if (M.nuit) pont(up + 26, -54, cx - 74, 2); else { pont(up + 30, 64, 128, 2); if (up > 60) pont(up * .5, -46, 34, 2); }
    wagonnet(s, M.nuit ? cx - 74 : 134, up + (M.nuit ? 21 : 25), .16, B, P[5]);
    for (const [x, h, vit] of LAMPES) if (!M.nuit || vit) { const y = H - 10 - h; poutre(s, x - 8, H, x - 7, y - 20, 2.6, B, 1); poutre(s, x - 11, y - 15, x + 4, y - 15, 2, B, 1); poutre(s, x - 7, y - 8, x - 1, y - 14, 1.4, B, 1); s.rect(x, y - 14, 1, 11, B[3]); lampe(s, x, y, M, 2); }
    return s;
  }
  function wagonnet(s, x, y, a, P, clair, e = 1) { // benne trapue, cerclée, sur deux roues ; (x, y) : entre les roues, a : inclinaison
    const c = Math.cos(a), q = Math.sin(a), T = (u, v) => [x + (u * c - v * q) * e, y + (u * q + v * c) * e]; plein(s, [T(-13, -16), T(13, -16), T(9, -4), T(-9, -4)], (X, Y, u) => P[u < .12 ? 3 : u > .8 ? 0 : (X + Y) % 7 === 0 ? 1 : 2]);
    s.line(...T(-14, -17), ...T(14, -17), clair); s.line(...T(-13, -16), ...T(13, -16), P[1]); for (const u of [-5, 5]) s.line(...T(u * 1.2, -15), ...T(u, -5), P[4]); s.line(...T(-10, -4), ...T(10, -4), P[4]); for (const u of [-6, 6]) { const [X, Y] = T(u, -2); s.disc(X, Y, 3 * e, P[0]); s.disc(X, Y, 1.9 * e, P[3]); s.set(X, Y, clair); }
    for (const [u, v] of [[-8, -18], [-3, -20], [3, -19], [8, -18]]) { const [X, Y] = T(u, v); s.rect(X - 2, Y, 5, 3, P[1]); s.rect(X - 1, Y - 1, 3, 1, P[4]); } // le minerai est resté dedans
  }

  function epaves(M) { // à demi noyés contre la rive : le grand wagonnet, un étai couché, des caisses
    const W = 360, H = 44, s = new Surf(W, H), P = M.bois, m = [M.pres[1], M.pres[2], M.pres[3], M.pres[4], M.pres[5]]; wagonnet(s, 126, 41, -.3, m, M.pres[7], 1.45); s.line(108, 17, 104, 26, M.cuivre); s.line(109, 17, 105, 26, P[4]);
    poutre(s, 262, 44, 318, 19, 5, P, 1); poutre(s, 296, 44, 286, 12, 4, P, -1); for (const [x, y, w, h] of [[326, 25, 15, 14], [338, 31, 12, 10]]) { s.rect(x, y, w, h, P[2]); s.rect(x, y, w, 1, P[4]); s.rect(x, y + (h >> 1), w, 1, P[1]); s.rect(x, y, 1, h, P[3]); s.rect(x + w - 1, y, 1, h, P[1]); s.line(x + 2, y + h - 2, x + w - 3, y + 2, P[3]); }
    poutre(s, 18, 44, 23, 4, 4, P, 1); poutre(s, 8, 14, 36, 9, 3, P, 1); return s;
  }

  /* l'eau : miroir du plan moyen, brisé ligne à ligne. Trois états, que la scène fait tourner */
  let garde = {}; // le plan moyen sert trois fois : on ne le repeint pas
  function eau(M, o, k) {
    const cle = [M.nuit, o.W, o.H, o.moon].join(); if (garde.cle !== cle) garde = { cle, s: moyen(M, o) }; const m = garde.s, W = m.w, H = EAU - 20, s = new Surf(W, H), P = M.eau, cx = o.moon[0] + 24, ph = k * 2.094;
    for (let y = 0; y < H; y++) { const f = y / H, dec = Math.round(Math.sin(y * 1.15 + ph) * (.6 + f * 2.6) + Math.sin(y * .37 - ph) * f * 2); for (let x = 0; x < W; x++) {
      const v = f * 1.3 + (fbm(x * .04, y * .3) - .5) * 1.4, src = m.get(x + dec, m.h - 11 - Math.floor(y * 2.3)), dx = Math.abs(((x - cx) % W + W * 1.5) % W - W / 2); s.set(x, y, P[clamp(2 - Math.floor(v * 1.6), 0, 2)]);
      if (src >>> 24) s.mixAt(x, y, src, .5 - f * .16); else if (dx < 60) { const l = (1 - dx / (M.nuit ? 46 : 52)) * 1.1 - f * .42 + (noise(x * .1 + k * 9, y * 1.7) - .5) * 1.7; if (l > .84) s.set(x, y, P[5]); else if (l > .5) s.set(x, y, P[4]); else if (l > .16) s.set(x, y, P[3]); } // la lumière du fond coule sur l'eau
      const h = noise(x * .075 + Math.sin(ph) * .5, y * 1.9 + 40); if (h > .8) s.set(x, y, P[h > .88 ? 4 : 3]);
    } }
    for (let x = 0; x < W; x++) if (noise(x * .1, 70 + k) > .4) s.set(x, 0, P[4]); return s;
  }

  function sol(M) { // une langue de pierre mouillée : dalles, flaques, et la voie qui plonge
    const W = 360, H = 46, s = new Surf(W, H), r = rng(14), P = M.sol, rive = (x) => { const u = x / W * 6.283; return 8 + Math.sin(u * 2 + 1) * 2 + Math.sin(u * 5) * 1.2 + (noise(9 + Math.cos(u) * 9, 9 + Math.sin(u) * 9) - .5) * 5; };
    for (let x = 0; x < W; x++) { const b = Math.round(rive(x)); for (let y = b; y < H; y++) { const d = y - b, n = fbm(x * .07, y * .26), cr = Math.abs(noise(x * .06 + 4, y * .2) - .5); s.set(x, y, P[clamp(Math.floor((.24 + n * .62 + (noise(x * .4, y) - .5) * .2 + (y < 30 ? .1 : -.1 - (y - 30) * .012) - (cr < .035 ? .3 : 0)) * 5), 0, 4)]); const mouille = noise(x * .13, 21); if (d === 0) s.set(x, y, P[mouille > .56 ? 5 : mouille > .34 ? 4 : 3]); else if (d === 1) s.set(x, y, P[mouille > .5 ? 3 : 2]); else if (d < 4) s.set(x, y, P[1]); } if (noise(x * .2, 3) > .55) s.set(x, b - 2, M.eau[4]); }
    const flaque = (cx, cy, a, b) => { for (let y = -b; y <= b; y++) for (let x = -a; x <= a; x++) { const d = (x / a) ** 2 + (y / b) ** 2 + (noise((cx + x) * .3, y * .7) - .5) * .4; if (d < 1) s.set(cx + x, cy + y, M.eau[d > .8 && y < 0 ? 0 : (noise((cx + x) * .16, (cy + y) * 1.3) > .66 ? 5 : noise(x * .1, y) > .5 ? 3 : 2)]); else if (d < 1.2 && y > 0) s.set(cx + x, cy + y, P[5]); } };
    for (const [x, y, a, b] of [[34, 21, 15, 2], [142, 32, 24, 3], [226, 19, 13, 2], [318, 30, 20, 3]]) flaque(x, y, a, b);
    for (let i = 0; i < 44; i++) { const x = r() * W, y = 14 + r() * 28, w = 2 + (r() * 4 | 0); s.rect(x, y, w, 1, P[4]); s.set(x + 1, y - 1, P[5]); s.rect(x, y + 1, w, 1, P[0]); }
    for (const x0 of [70, 250]) { const R = (k, u) => [x0 + u * 44 + u * u * 14 + k * (25 - u * 12), 45 - u * 41]; for (let i = 0; i < 9; i++) { const u = (i + .3) / 9, a = R(-.24, u), b = R(1.24, u); s.rect(a[0], a[1], b[0] - a[0], u < .5 ? 3 : 2, M.bois[2]); s.rect(a[0], a[1], b[0] - a[0], 1, M.bois[i % 3 ? 3 : 4]); s.rect(a[0] + 1, a[1] + (u < .5 ? 3 : 2), b[0] - a[0], 1, P[0]); } for (const k of [0, 1]) for (let i = 0; i < 90; i++) { const [x, y] = R(k, i / 90); s.set(x + 1, y, M.rail[0]); s.set(x, y, M.rail[noise(i * .12, k) > .4 ? 2 : 1]); if (i < 40) s.set(x - 1, y, M.rail[1]); } } // la voie quitte le sol et descend dans l'eau
    { const x = 196, y = 34; s.rect(x, y, 10, 1, M.bois[4]); s.rect(x, y + 1, 10, 1, M.bois[1]); s.rect(x + 8, y - 2, 2, 6, M.rail[2]); s.rect(x + 9, y - 1, 2, 4, M.rail[1]); } // un marteau abandonné
    for (let i = 0; i < 3; i++) motif(s, ['.aaa..', 'aaaaa.', 'abbbaa', 'bbbbbb'], 20 + i * 118, 35 + i, { a: P[4], b: P[1] }); return s; // casques de mineurs
  }

  function bord(M, seed, lit, { H: V }) { // au bord de l'écran : pilier de roche et son étai, jusqu'au plafond
    const up = plus(V), W = 120, H = 150 + up, s = new Surf(W, H, false), r = rng(seed), P = M.pres, b = up + 128, A = seed === 4, X = 60 + lit * 19;
    trunk(s, r, 60 - lit * 7, 0, b, 42, 48, P.slice(0, 5), { lean: -lit * 5, wob: 6, flare: .5, rim: P[6], lit });
    for (let i = 0; i < 5 + up / 26; i++) { const y = r() * (b - 60), l = 12 + r() * 26; stalac(s, r, 60 + lit * (6 + r() * 10), y, l, 6 + r() * 4, P.slice(0, 7), lit); } // coulées de calcaire
    for (let i = 0; i < 6; i++) stalac(s, r, 60 + (r() - .5) * 66, b + 2, 8 + r() * 18, 9, P.slice(0, 7), lit, -1);
    poutre(s, X, b, X - lit * 2, up + 26, 6, M.bois, lit); poutre(s, X - lit * 34, up + 28, X + lit * 24, up + 24, 6, M.bois, lit); poutre(s, X - lit * 1, up + 50, X + lit * 14, up + 28, 3, M.bois, lit); for (const y of [up + 44, up + 92]) { s.rect(X - 4, y, 8, 2, M.cuivre); s.set(X - 3, y, M.rail[2]); s.set(X + 2, y, M.rail[2]); }
    if (up > 20) poutre(s, X - lit * 26, up - 22, X - lit * 1, up + 22, 4, M.bois, lit);
    for (let y = up - 24, k = seed; y > 10; y -= 52, k++) { poutre(s, X - lit * 30, y, X + lit * (k & 1 ? 12 : 22), y - 2, 5, M.bois, lit); if (k & 1) { poutre(s, X - lit * 6, y + 50, X - lit * 6, y, 5, M.bois, lit); } else for (let i = 0; i < 30; i++) s.set(X + lit * 18 + Math.round(Math.sin(i * .2)), y + i, i & 1 ? M.rail[1] : M.rail[2]); } // boisage des hauteurs, chaînes
    if (A) lampe(s, X + lit * 18, up + 41, M, 10); else { for (let i = 0; i < 40; i++) s.set(X + lit * 18 + Math.round(Math.sin(i * .14) * 1.4), up + 26 + i, M.bois[i % 3 ? 3 : 4]); s.rect(X + lit * 18 - 3, up + 65, 6, 7, M.bois[2]); s.rect(X + lit * 18 - 3, up + 65, 6, 1, M.bois[4]); s.rect(X + lit * 18 - 3, up + 69, 6, 1, M.cuivre); } // une lampe, ou un seau au bout de sa corde
    return s;
  }
  function avant(M) { const W = 420, H = 46, s = new Surf(W, H), r = rng(33), P = M.front; for (let i = 0; i < 9; i++) { const x = i * W / 9 + r() * 24, n = 2 + r() * 4; for (let k = 0; k < n; k++) stalac(s, r, x + k * 7, H, (9 + r() * 17) * (1 - k * .1), 9 + r() * 6, P, i & 1 ? 1 : -1, -1); } return s; }
  function dents(M, seed, { W: L }) { const W = L, H = 60, s = new Surf(W, H, false), r = rng(seed), P = M.front; for (let i = 0; i < 22; i++) { const x = r() * W, d = Math.abs(x / W - .5) * 2, l = 5 + d * d * (16 + r() * 26); stalac(s, r, x, -2, l, 5 + l * .2, P, x < W / 2 ? 1 : -1); } return s; } // stalactites du premier plan, plus longues aux coins

  function yeux(M, k, { W, H, moon }) { // au plafond, elles attendent : trois nappes d'yeux qui s'ouvrent tour à tour
    const s = new Surf(W, H, false), r = rng(60 + k); if (M.nuit) for (let i = 0; i < 150; i++) { const x = r() * W, y = r() ** 1.4 * (H - 112) * (.5 + Math.abs(x / W - .5)) + 3, d = Math.abs(x - moon[0]); if (d < 30) continue; const c = r() < .22 ? '#ff5a78' : r() < .5 ? '#d8ff7a' : '#8fdc3c', e = r() < .3 ? 3 : 2; s.set(x, y, c); s.set(x + e, y, c); if (e === 3) { s.set(x + 1, y + 1, '#1a0a20'); s.mixAt(Math.floor(x), Math.floor(y) + 1, c, .4); s.mixAt(Math.floor(x) + e, Math.floor(y) + 1, c, .4); } } return s;
  }

  const pieces = {
    fond, lointain, moyen, eau0: (M, o) => eau(M, o, 0), eau1: (M, o) => eau(M, o, 1), eau2: (M, o) => eau(M, o, 2), epaves, sol, avant, dents: (M, o) => dents(M, 7, o), brumeA: (M) => DECOR.fogBand(M, 11), brumeB: (M) => DECOR.fogBand(M, 4, 256, 36, .7),
    bA: (M, o) => bord(M, 4, 1, o), bB: (M, o) => bord(M, 4, -1, o), bC: (M, o) => bord(M, 9, 1, o), bD: (M, o) => bord(M, 9, -1, o), y0: (M, o) => yeux(M, 0, o), y1: (M, o) => yeux(M, 1, o), y2: (M, o) => yeux(M, 2, o),
    flaque: (M, o) => DECOR.pool(o.W, o.H, Math.round(o.W * .5), o.H - 21, o.W * .42, 11, M.shaft, M.nuit ? 14 : 12), vig: (M, o) => DECOR.vignette(o.W, o.H, M.shade, .72, 1), foot: (M, o) => DECOR.vignette(o.W, o.H, M.shade, .72, 2),
  };
  function compose(c, { W, H, M }) {
    const dy = H - 150, up = plus(H), S = W - 11, nuit = M.nuit, B = [[c.bA, c.bB], [c.bC, c.bD]], E = [c.eau0, c.eau1, c.eau2], yEau = H - EAU, mod = (a, n) => ((a % n) + n) % n;
    const plusClair = (st, f) => { const x = st.ctx, a = x.globalAlpha; x.globalCompositeOperation = 'lighter'; f(x, a); x.globalAlpha = a; x.globalCompositeOperation = 'source-over'; };
    const tremble = (t, i) => (nuit ? .45 + .35 * Math.sin(t * 6 + Math.sin(t * 19 + i)) : .82 + .18 * Math.sin(t * 8 + i * 2 + Math.sin(t * 21 + i)));
    const l0 = (st, cam, t, oy) => plusClair(st, (x, a) => LAMPES.forEach(([lx, h, vit], i) => { if (nuit && !vit) return; const X = Math.round(mod(lx - 24 - cam * .34 + 30, 330) - 30), Y = yEau - h + oy; if (X > W + 24) return; const f = tremble(t, i); x.globalAlpha = a * f; x.drawImage(RIG.glow(24, M.lampe, .5), X - 24, Y - 24); // halo, puis son reflet haché dans l'eau
      x.fillStyle = M.lampe; for (let k = 0; k < 11; k++) { const y = yEau + 2 + k * 2 + oy, w = 2 + (k * 7 % 3) + Math.sin(t * 5 + k * 1.7) * 1.5; x.globalAlpha = a * f * (.85 - k * .065); x.fillRect(Math.round(X - w / 2 + Math.sin(t * 3 + k * 2.1) * (1 + k * .16)), y, Math.max(1, Math.round(w)), 1); } }));
    const nappe = (st, cam, t, oy) => st.tile(E[Math.floor(t * 5) % 3], -24 - cam * .34, yEau + oy);
    /* une goutte tombe, l'eau se ride. Chaque point d'eau a son rythme */
    const gouttes = (st, cam, t, oy) => { const x = st.ctx, a = x.globalAlpha; for (let i = 0; i < 7; i++) { const P = 2.3 + i * .37, q = (t + i * 1.31) % P, X = Math.round(mod(i * 61.7 + 20 - cam * .5, W + 40) - 20), Y = yEau + 5 + (i * 5) % 15 + oy, ch = .55, y0 = Math.max(0, Y - 150); if (q < ch) { const f = q / ch; x.fillStyle = M.eau[5]; x.globalAlpha = a * .8; x.fillRect(X, Math.round(lerp(y0, Y, f * f)), 1, 2 + Math.round(f * 3)); } else if (q < ch + 1.3) { const f = (q - ch) / 1.3, R = 2 + f * 13, b = Math.max(1, Math.round(R * .22)); x.fillStyle = M.eau[5]; x.globalAlpha = a * (1 - f * f); const l = Math.round(R * .55); x.fillRect(X - l, Y - b, l * 2, 1); x.fillRect(X - l, Y + b, l * 2, 1); x.fillRect(Math.round(X - R), Y, Math.max(1, l >> 1), 1); x.fillRect(Math.round(X + R - (l >> 1)), Y, Math.max(1, l >> 1), 1); if (f < .2) { x.fillRect(X - 2, Y - 3, 1, 1); x.fillRect(X, Y - 5, 1, 2); x.fillRect(X + 2, Y - 4, 1, 1); } } } x.globalAlpha = a; };
    const bords = (st, cam, t, oy) => { const n0 = Math.floor((cam * .85 - 90) / S); for (let n = n0; n < n0 + 4; n++) { const x = Math.round(n * S - 52 - cam * .85), g = x + 60 < W / 2 ? 0 : 1, k = mod(n, 2); if (x > W || x < -190) continue; st.ctx.drawImage(B[k][g], x, H - 164 - up + oy); if (!k) plusClair(st, (q, a) => { q.globalAlpha = a * tremble(t, 9); q.drawImage(RIG.glow(30, M.lampe, .5), x + 60 + (g ? -37 : 37) - 30, H - 164 + 41 - 30 + oy); }); } };
    const guet = (st, cam, t, oy) => { if (!nuit) return; const x = st.ctx, a = x.globalAlpha; [c.y0, c.y1, c.y2].forEach((im, i) => { x.globalAlpha = a * clamp(.75 + Math.sin(t * .8 + i * 2.1) * .9, .12, 1); if ((t * .31 + i * .37) % 1 > .03) x.drawImage(im, 0, oy); }); x.globalAlpha = a; };
    const lueur = (st, cam, t, oy) => plusClair(st, (x) => x.drawImage(c.flaque, 0, oy));
    return {
      back: [{ c: c.fond, still: true }, { c: c.lointain, k: .07, y: yEau - c.lointain.height + 6 }, { c: c.brumeA, k: .12, y: H - 104, v: 2.6 }, { c: c.moyen, k: .34, x: -24, y: yEau - c.moyen.height + 10 }, guet, nappe, l0, gouttes, { c: c.brumeB, k: .5, y: H - 84, v: -4 }, { c: c.epaves, k: 1, y: 72 + dy }, bords, { c: c.sol, k: 1, y: 104 + dy }, lueur],
      front: [{ c: c.dents, still: true, y: -4 }, { c: c.avant, k: 1.45, x: -34, y: H - 24 }], base: M.sol[0],
    };
  }
  RIG.ZONES.galeries = { moods: { calme: CALME, boss: BOSS }, parts: pieces, compose: (c, o) => (o.M.nuit ? cale(compose(c, o)) : compose(c, o)), astre: (W, up, boss) => (boss ? [W - 74, 20, 20] : [Math.round(W * .54), 62 + Math.round(up / (up > 0 ? .3 : .62)), 16]) };
});
