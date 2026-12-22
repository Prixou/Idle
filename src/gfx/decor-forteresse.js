/* decor-forteresse.js : la Forteresse noire, chemin de ronde sous l'orage. Le même lieu brûle quand le capitaine paraît.
   calme : trouée blafarde sous un plafond de nuages. boss : l'incendie gronde derrière les murs, tout est rouge et noir. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Surf, rng, noise, fbm, bayer, clamp, lerp, DECOR } = RIG, { taille, plus, cale } = DECOR, TAU = Math.PI * 2;

  const CALME = {
    ciel: ['#0b0a18', '#131227', '#1d1c39', '#2b2a4e', '#3e3c64', '#57547c', '#777394', '#9f9aa8', '#cbc3b2', '#f1e8c4'],
    loin: ['#2a2948', '#34335a', '#4a486f', '#75718f'], loin2: ['#1b1a34', '#232244', '#35345a', '#6a6686'],
    mur: ['#0d0c1c', '#13122a', '#1b1a38', '#242346', '#2f2d55', '#3b3965', '#4a4770', '#716d90'],
    pres: ['#07060f', '#0d0c1b', '#151428', '#1f1d38', '#2b294a', '#3a3760', '#5d5880', '#a49cae'],
    sol: ['#0f0e1f', '#191831', '#262546', '#37355c', '#4d4a72', '#6c6889', '#a39dad', '#d8d0c0'],
    fer: ['#08070f', '#1a1930', '#3b3a58', '#7d7a92', '#c9c4c4'], drap: ['#2a0716', '#4d0c1f', '#7e1526', '#b3262c', '#de4a3a'], or: ['#6b4420', '#c08a3a', '#f3cf72'],
    front: ['#04030a', '#090814', '#121024', '#201e3a'], feu: ['#a8321c', '#ee6a22', '#ffb63e', '#fff0ae'], fenetre: '#ffc85a', foudre: '#e6e4ff',
    light: [196, 192, 226], glow: '#ffb45a', litter: ['#5d5880', '#7e1526'], dust: ['#4d4a72', '#8f89a0'], shade: '#04030b', fog: '#8a86aa', shaft: '#efe8cc', air: ['pluie', 'feuilles'],
  };
  const BOSS = {
    ciel: ['#0c0308', '#190610', '#2b0a17', '#45101d', '#691a21', '#982d23', '#ca4e27', '#ef7f31', '#ffb44e', '#ffe49c'],
    loin: ['#5a1820', '#742223', '#a03a28', '#e0702e'], loin2: ['#2c0b18', '#3c101d', '#611c22', '#b84628'],
    mur: ['#10050c', '#180812', '#220c18', '#2f111f', '#401827', '#56212c', '#77302b', '#bd5e36'],
    pres: ['#080308', '#0f060d', '#180a14', '#240f1c', '#351725', '#4b212d', '#8a3a30', '#ffa04c'],
    sol: ['#14070f', '#220d18', '#361523', '#50202c', '#743133', '#a14c3a', '#dd8246', '#ffc87c'],
    fer: ['#0a0408', '#23101a', '#4c2630', '#a45a48', '#ffc490'], drap: ['#1c040c', '#3c0812', '#6c0f18', '#a61c1e', '#ec4a2a'], or: ['#6b3a18', '#c88430', '#ffd878'],
    front: ['#050205', '#0b0409', '#180810', '#321018'], feu: ['#c03416', '#ff7a22', '#ffc246', '#fff6c0'], fenetre: '#fff0a0', foudre: '#ffd8e8',
    light: [255, 156, 84], glow: '#ff9a3c', litter: ['#a14c3a', '#240f1c'], dust: ['#743133', '#dd8246'], shade: '#070106', fog: '#e8763c', shaft: '#ffc068', air: ['cendres', 'braises', 'pluie'],
  };

  /* plafond d'orage : des bancs de nuages vus par dessous, le ventre éclairé par la trouée */
  function ciel(M, { W, H, moon: [mx, my] }) {
    const s = new Surf(W, H, false), r = rng(7), P = M.ciel, n = P.length, up = plus(H), cru = M === BOSS ? 1.12 : 1;
    for (let y = Math.max(0, my - 40); y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot((x - mx) / 2.1, (y - my) * (y > my ? .62 : 1.3)), v = cru * (1.02 - d / (74 + up * .3)) + (noise(x * .03 + 9, y * .22) - .5) * .13; s.set(x, y, P[clamp(Math.floor((v + (bayer(x, y) - .5) * .035) * n), 2, n - 1)]); }
    const N = 7; for (let i = 0; i < N; i++) {
      const f = i / (N - 1), y0 = lerp(my - (cru > 1 ? 34 : 24), -26, Math.pow(f, .85)), R = lerp(7, 24, f) * (1 + up * .002), arc = (x) => ((x - mx) / 97) ** 2 * lerp(30, 12, f), E = new Float32Array(W); for (let x = 0; x < W; x++) E[x] = y0 + arc(x) - 3;
      for (let x = -R; x < W + R; x += R * (.5 + r() * 1.1)) { const q = R * (.5 + r() * .75), yy = y0 + arc(x) + (r() - .5) * R * .7; for (let X = Math.max(0, Math.ceil(x - q)); X < Math.min(W, x + q); X++) E[X] = Math.max(E[X], yy + Math.sqrt(1 - ((X - x) / q) ** 2) * q * .8); }
      for (let x = 0; x < W; x++) { const e = Math.floor(E[x]), pr = clamp(1.05 - Math.hypot((x - mx) * .8, (e - my) * 1.1) / (92 + up * .4), 0, 1); for (let y = Math.max(0, e - Math.ceil(R * 7)); y <= e; y++) { const d = e - y, v = (1 - f) * 2.1 + pr * 3.1 + (d < 1 ? .7 + pr * 1.7 : d < 3 ? .3 + pr * .9 : d < R * .4 ? .2 : 0) - Math.min(1.7, d / R * 1.1) + (noise(x * .11 + i * 9, y * .24) - .5) * 1.3; s.set(x, y, P[clamp(Math.floor(v + (bayer(x, y) - .5) * .16), 0, n - 2)]); } }
    }
    return s;
  }
  /* tour au loin : trois tons, tête débordante, merlons en cornes */
  function tour(s, x, w, top, base, P, lit, ruine) {
    for (let y = top; y < base; y++) { const h = y - top < 8 ? 2 : 0, k = w / 2 + h + (y - top) * .012 | 0; for (let i = -k; i <= k; i++) { const u = i * lit / k; s.set(x + i, y, u > .999 ? P[3] : u > .3 ? P[2] : u > -.35 ? P[1] : P[0]); } if (h && y - top > 5 && w > 8) for (let i = -k; i <= k; i += 3) s.set(x + i, y, P[0]); if (!h && y % 6 === 0) for (let i = -k + 1; i < k; i++) if (noise(i * .7, y) > .52) s.set(x + i, y, P[0]); }
    const k = w / 2 + 2 | 0, m = w > 12 ? 3 : 2; for (let i = -k; i <= k; i += m + 2) { if (ruine && i * lit > 0) continue; const hh = m + 1 + (Math.abs(i) > k - 3 ? 3 : 0); s.rect(x + i, top - hh, m, hh, P[1]); s.set(x + i + (i < 0 ? 0 : m - 1), top - hh - 1, P[1]); s.rect(x + i + (lit > 0 ? m - 1 : 0), top - hh, 1, hh, P[3]); }
  }
  function loin(M, { H }) { // la ville forte, deux plans ; la grande tour garde une seule fenêtre allumée
    const W = 330, h = 40 + plus(H) * .22 | 0, s = new Surf(W, 100 + h), r = rng(5), B = 100 + h;
    for (const [x, w, t] of [[18, 12, 30], [52, 9, 42], [84, 11, 34], [150, 10, 36], [184, 13, 16], [214, 8, 40], [246, 16, 26], [290, 10, 36]]) tour(s, x, w, h * .5 + t | 0, B, M.loin, x < 170 ? 1 : -1, x === 246);
    for (let x = 0; x < W; x++) { const y = h + 44 + (x % 7 < 4 ? 0 : 3); for (let j = y; j < B; j++) s.set(x, j, j === y ? M.loin[2] : M.loin[1]); }
    for (const [x, w, t] of [[118, 17, 34], [160, 9, 54], [232, 15, 48], [312, 21, 38]]) tour(s, x, w, h * .3 + t | 0, B, M.loin2, x < 170 ? 1 : -1, x === 232);
    for (let x = 0; x < W; x++) { const y = h + 56 + (x % 9 < 5 ? 0 : 4); for (let j = y; j < B; j++) s.set(x, j, j === y ? M.loin2[3] : j < y + 2 ? M.loin2[2] : noise(x * .2, j * .5) > .62 ? M.loin2[0] : M.loin2[1]); }
    for (let y = B - 34; y < B; y++) for (let x = 0; x < W; x++) s.mixAt(x, y, M.fog, Math.max(0, Math.floor(((y - B + 34) / 34 + (bayer(x, y) - .5) * .14) * 5)) / 5 * .34);
    return s;
  }
  /* le rempart : assises cyclopéennes, créneaux, et le châtelet avec sa herse */
  function herse(s, x, y, w, h, M) {
    const P = M.mur; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = (i + .5 - w / 2) / (w / 2), a = j / (w * .55); if (a < 1 && u * u + (1 - a) * (1 - a) > 1) continue; s.set(x + i, y + j, M.ciel[clamp(Math.floor(1.6 + j / h * 4.2 - Math.abs(u) * 1.3 + (noise(x + i * .3, j * .2) - .5) + (bayer(i, j) - .5) * .5), 1, 6)]); if (i % 6 === 2 || j % 8 === 3) s.set(x + i, y + j, M.fer[i % 6 === 2 && j % 8 === 3 ? 2 : 0]); if (i % 6 === 3) s.set(x + i, y + j, M.fer[0]); }
    for (let i = 2; i < w; i += 6) { s.rect(x + i - 1, y + h - 3, 3, 1, M.fer[2]); s.set(x + i, y + h - 1, M.fer[3]); s.set(x + i, y + h - 2, M.fer[3]); }
    for (let k = 0; k <= 12; k++) { const a = Math.PI + k / 12 * Math.PI, cx = x + w / 2 + Math.cos(a) * (w / 2 + 3), cy = y + w * .55 + Math.sin(a) * (w * .55 + 3); taille(s, rng(k + 3), cx - 3, cy - 3, 6, 6, P, k < 6 ? 1 : -1); }
  }
  function rempart(M, { H }) {
    const up = plus(H) * .3 | 0, W = 372, h = 130 + up, s = new Surf(W, h), r = rng(19), P = M.mur, sol = h;
    const mur = (x0, x1, top, lit) => { for (let y = sol, k = 0; y > top; k++) { const q = Math.min(y - top, 12 + r() * 5 | 0); for (let x = x0 - (k & 1 ? 9 : 0); x < x1;) { const w = 17 + r() * 13 | 0, a = Math.max(x0, x), b = Math.min(x1, x + w); if (b - a > 2) taille(s, r, a, y - q, b - a, q, P, lit); x += w; } y -= q; } };
    const creneaux = (x0, x1, top, lit, w, g, e) => { for (let x = x0; x + w <= x1 + 1; x += w + g) if (r() > e) { taille(s, r, x, top - 10, w, 11, P, lit); s.set(x + (lit > 0 ? w - 1 : 0), top - 11, P[6]); s.set(x + (lit > 0 ? w - 1 : 0), top - 12, P[6]); } };
    mur(0, W, h - 29, 1); creneaux(4, W, h - 29, 1, 11, 7, .12); // courtine
    mur(150, 236, h - 47, -1); creneaux(150, 236, h - 47, -1, 9, 6, .2);
    const t = 26 + up * .2 | 0; mur(16, 78, t + 14, 1); taille(s, r, 11, t + 6, 72, 9, P, 1); for (let x = 13; x < 80; x += 8) { s.rect(x, t + 15, 4, 5, P[4]); s.rect(x, t + 20, 4, 1, P[0]); s.rect(x + 4, t + 15, 4, 4, P[0]); } creneaux(11, 83, t + 6, 1, 10, 8, 0); herse(s, 32, h - 62, 30, 62, M); // châtelet
    mur(292, 330, h * .42 | 0, -1); creneaux(289, 333, h * .42 | 0, -1, 9, 6, 0); s.rect(309, h * .42 + 18, 3, 13, P[0]); s.rect(307, h * .42 + 22, 7, 2, P[0]);
    for (let y = h - 46; y < h; y++) for (let x = 0; x < W; x++) if (s.get(x, y)) s.mixAt(x, y, M.fog, Math.max(0, Math.floor(((y - h + 46) / 46 + (bayer(x, y) - .5) * .12) * 4)) / 4 * (M === BOSS ? .44 : .26));
    return s;
  }
  /* bastion au bord de l'écran. g 0 : monte hors du cadre, porte le brasero ; g 1 : finit par sa couronne de mâchicoulis */
  function bastion(M, g, lit, { H }) {
    const up = plus(H), W = 120, s = new Surf(W, 150 + up, false), r = rng(g ? 31 : 12), P = M.pres, B = up + 130, top = g ? 24 + up * .42 | 0 : -20, X = (v) => (lit > 0 ? v : W - 1 - v);
    for (let y = B, k = 0; y > top; k++) { const q = Math.min(15 + r() * 8 | 0, y - top), f = clamp((y - B + 26) / 26, 0, 1), w = 52 + f * 10, x = 60 - 28 - f * 3; const c = k % 3 === 2 ? 0 : .3 + r() * .4, a = lit > 0 ? x : W - x - w; if (c) { taille(s, r, a, y - q, w * c, q, P, lit); taille(s, r, a + w * c, y - q, w * (1 - c), q, P, lit); } else taille(s, r, a, y - q, w, q, P, lit); y -= q; }
    if (g) { const x = 26; for (let i = 0; i < 68; i += 9) { s.rect(x + i, top + 6, 5, 7, P[3]); s.rect(x + i, top + 6, 1, 7, P[6]); s.rect(x + i + 5, top + 5, 4, 5, P[0]); } taille(s, r, x - 1, top - 6, 70, 12, P, lit); for (const i of [0, 26, 52]) { taille(s, r, x + i - 1, top - 20, 17, 15, P, lit); for (let k = 0; k < 4; k++) s.rect(x + i + (i > 26 ? 12 + k : i ? 6 : 3 - k) - 1, top - 21 - k, 3, 1, P[i * lit > 26 ? 6 : 3]); } const m = X(62); s.rect(m, top + 34, 3, 17, P[0]); s.rect(m - 2, top + 40, 7, 3, P[0]); s.rect(m + 1, top + 36, 1, 13, M.feu[1]); }
    else { const a = X(84), d = lit; for (let i = 0; i < 24; i++) s.rect(a + i * d, up + 74 - (i > 18 ? i - 18 : 0), 1, 3, i % 9 === 4 ? M.fer[3] : M.fer[2]); for (let i = 0; i < 15; i++) s.rect(a + i * d, up + 90 - i, 1, 2, M.fer[2]); // potence
      const c = a + 23 * d; ['f.......f', 'ff.....ff', '.fgfgfgf.', '.ffffffh.', '..f.f.f..', '...fff...'].forEach((l, j) => [...l].forEach((q, i) => { if (q !== '.') s.set(c - 4 + i, up + 65 + j, q === 'g' ? M.feu[0] : q === 'h' ? M.fer[4] : M.fer[2]); })); s.rect(c, up + 71, 1, 4, M.fer[2]);
      for (let y = up + 8; y < up + 60; y++) if (y % 4 < 3) s.set(X(76) + (y % 8 < 4 ? 0 : 1), y, y % 4 ? M.fer[2] : M.fer[3]); }
    return s;
  }
  /* étendard pendu : il se gonfle, ses lambeaux arrivent en retard. ph : phase, boucle sans couture */
  function etendard(M, ph) {
    const W = 46, H = 78, s = new Surf(W, H, false), D = M.drap;
    for (let y = 0; y < 70; y++) { const v = y / 70, a = v * 5.4 - ph, dx = -v * v * 9 + Math.sin(a) * v * 4.4, c = 27 + dx; for (let i = 0; i < 22; i++) {
      const bout = 58 + noise(i * .42, 3) * 14 - (i % 7 < 2 ? 15 : 0); if (y > bout || (noise(i * .38 + 8, y * .16) > .8 && y > 20)) continue;
      const pl = Math.sin(i * .62 + a * .8 + v * 2), q = 1.9 + pl * .95 + Math.cos(a) * v * .9 - (y < 4 ? .8 : 0) + (i === 0 || i === 21 ? -.8 : 0); let col = D[clamp(Math.floor(q), 0, 4)];
      const e = Math.abs(i - 10.5), or = (y > 16 && y < 34 && (Math.abs(e - (y - 16) * .42) < 1.1 || (e < 1.2 && y > 24))) || (y === 38 && e < 8); if (or) col = M.or[q > 2.2 ? 2 : q > 1.3 ? 1 : 0]; // blason : le toit de la garde
      s.set(c - 11 + i, y + 3, col); } }
    s.rect(14, 1, 27, 2, M.fer[2]); s.rect(14, 1, 27, 1, M.fer[3]); s.rect(12, 0, 2, 4, M.or[1]); s.rect(41, 0, 2, 4, M.or[1]); return s;
  }
  function flamme(M, ph) { // longue flamme au sommet des tours, déchirée au bout
    const W = 54, H = 34, s = new Surf(W, H, false), D = M.drap; for (let i = 0; i < 44; i++) { const u = i / 44, a = u * 7 + ph, y = 9 + Math.sin(a) * u * 5 + u * 5, h = 11 * (1 - u * .55); for (let j = 0; j < h; j++) { if (i > 30 && noise(i * .3, j * .8) > .62) continue; s.set(W - 6 - i, y + j - 4, D[clamp(Math.floor(2 + Math.cos(a) * 1.3 + (j < 1 ? .6 : j > h - 2 ? -.8 : 0)), 0, 4)]); } } s.rect(W - 6, 0, 2, H, M.fer[1]); s.rect(W - 5, 0, 1, H, M.fer[3]); s.rect(W - 7, 0, 4, 2, M.or[1]); return s;
  }
  function feu(M, k) { const s = new Surf(17, 24, false), F = M.feu; for (let x = 0; x < 17; x++) { const u = (x - 8) / 8, h = (1 - u * u) * 15 * (.55 + noise(x * .5 + k * 7, k * 3.1) * .9); for (let j = 0; j < h; j++) { const v = j / h, q = (1 - v) * 2.6 + (1 - Math.abs(u)) * 1.6; s.set(x + Math.sin(j * .5 + k * 1.57) * v * 2, 23 - j, F[clamp(Math.floor(q), 0, 3)]); } } return s; }
  function brasier(M) { // l'incendie derrière la courtine : langues larges, trois tons
    const W = 260, H = 92, s = new Surf(W, H), C = [M.ciel[7], M.ciel[8], M.ciel[9]]; for (let x = 0; x < W; x++) { const u = x / W * TAU, w = (f, g) => fbm(4 + Math.cos(u) * f + g, 4 + Math.sin(u) * f), l = 16 + 78 * w(5, 0) ** 1.4 + (noise(((x * .5) | 0) * .9, 3) - .5) * 9; for (let j = 0; j < l; j++) { const v = j / l; s.set(x + Math.sin(j * .16) * 3 * v, H - 1 - j, v < .3 ? C[2] : v < .62 ? C[1] : C[0]); } } for (let i = 0; i < s.px.length; i++) if (s.px[i]) s.px[i] = (s.px[i] & 0xffffff | 0x70000000) >>> 0; return s;
  }
  /* le sol : dalles usées, joints noirs, flaques ; et derrière, ce que la garnison a laissé */
  const casque = ['..aaa..', '.abbbc.', 'abbbbbc', 'akkbkkc', 'abbbbcc', '.ab.cc.'];
  function pique(s, x, y, h, a, M, bout) { for (let j = 0; j < h; j++) { const X = x + j * a; s.set(X, y - j, M.fer[1]); s.set(X + 1, y - j, M.fer[j % 5 ? 2 : 3]); } const X = Math.round(x + h * a), Y = y - h; if (bout === 'lance') ['..e..', '.ed..', '.edd.', 'eedd.', '.ed..', '.bb..'].forEach((l, j) => [...l].forEach((c, i) => { if (c !== '.') s.set(X - 1 + i, Y - 5 + j, c === 'e' ? M.fer[4] : c === 'd' ? M.fer[3] : M.or[0]); })); if (bout === 'casque') casque.forEach((l, j) => [...l].forEach((c, i) => { if (c !== '.') s.set(X - 3 + i, Y - 3 + j, { a: M.fer[4], b: M.fer[3], c: M.fer[2], k: M.fer[0] }[c]); })); if (bout === 'epee') { s.rect(X - 3, Y, 8, 1, M.or[1]); s.rect(X - 3, Y + 1, 8, 1, M.or[0]); s.rect(X, Y - 4, 2, 4, M.drap[1]); s.rect(X, Y - 6, 2, 2, M.or[2]); for (let j = 2; j < h; j++) { s.set(X, Y + j, M.fer[4]); s.set(X + 1, Y + j, M.fer[2]); } } }
  function sol(M) {
    const W = 384, H = 92, s = new Surf(W, H), r = rng(23), P = M.sol, o = 46;
    for (const [x, h, a, b] of [[34, 26, .12, 'lance'], [43, 20, -.16, 'casque'], [98, 17, 0, 'epee'], [150, 30, -.08, 'lance'], [158, 23, .1, 'casque'], [166, 25, .3, 'lance'], [232, 15, 0, 'epee'], [284, 21, .06, 'casque'], [292, 32, -.05, 'lance'], [350, 16, 0, 'epee']]) pique(s, x, o + 9, h, a, M, b);
    let y = 5; for (const [k, h] of [6, 7, 8, 9, 13].entries()) { const L = 26 + k * 7; for (let x = (k * 17) % 23; x < W + (k * 17) % 23 - 4;) { let w = L * (.7 + r() * .6) | 0; if (W + (k * 17) % 23 - x - w < L * .6) w = W + (k * 17) % 23 - x; const g = r(), c = r() * 50; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = x + i - ((j * .5) | 0), n = noise(X * .12 + c, j * .5 + k * 3), v = 1.4 + g * .9 + (k < 4 ? k * .3 : .5) + (n - .5) * 1.9; let q = clamp(Math.floor(v), 0, 5); if (j === 0) q = 5 - (n > .6 ? 1 : 0); if (j === h - 1 || i === w - 1) q = 0; else if (i === 0) q = Math.min(5, q + 1); s.set(X, o + y + j, P[q]); } x += w; } y += h; }
    for (let i = 0; i < 17; i++) { const cx = r() * W, cy = o + 13 + r() * 27, w = 8 + r() * 14, h = 1.6 + r() * 1.6; for (let j = -h; j <= h; j++) for (let k = -w; k <= w; k++) { const d = (k / w) ** 2 + (j / h) ** 2; if (d < 1 - noise(k * .2 + cx, j) * .4) s.set(cx + k, cy + j, d > .72 || j < -h + 1 ? P[1] : noise(k * .3, j + cy) > .55 ? P[6] : P[5]); } if (w > 13) s.rect(cx - 4, cy, 7, 1, P[7]); } // flaques où passe le ciel
    for (let i = 0; i < 60; i++) { const x = r() * W, a = o + 6 + r() * 34; s.rect(x, a, 2, 1, P[5]); s.rect(x, a + 1, 2, 1, P[0]); }
    return s;
  }
  function avant(M) { // premier plan : décombres et armes brisées, presque noirs
    const W = 430, H = 58, s = new Surf(W, H), r = rng(61), F = M.front, T = [F[0], F[0], F[1], F[1], F[2], F[3]];
    for (let i = 0; i < 7; i++) { const x = i * W / 7 + r() * 24; for (let k = 0; k < 3; k++) { const h = 7 + r() * 13; taille(s, r, x + k * 13, H - h * (1 - k * .14), 14 + r() * 16, h + 4, T, i & 1 ? 1 : -1); } const l = 26 + r() * 22, a = (r() - .5) * .9; if (i % 2 === 0) { for (let j = 0; j < l; j++) s.rect(x + 16 + j * a, H - j, 2, 1, j % 8 ? F[1] : F[2]); for (let j = 0; j < 7; j++) s.rect(x + 16 + (l + j) * a - (3 - j / 2) + 1, H - l - j, Math.max(1, 5 - j), 1, F[2]); } } return s;
  }
  function foudre(M, sd, { W, H, moon }) { // l'éclair : un trait brisé, deux branches, et le ventre des nuages qui s'allume
    const s = new Surf(W, H, false), r = rng(sd), C = M.foudre; let x = moon[0] + (sd & 1 ? -46 : 38), y = 6; const fin = H - 74, tr = (x, y, fin, w) => { while (y < fin) { const nx = x + (r() - .5) * 15, ny = y + 5 + r() * 9; s.line(x, y, nx, ny, C); if (w) { s.line(x + 1, y, nx + 1, ny, '#ffffff'); if (r() < .3) tr(nx, ny, Math.min(fin, ny + 14 + r() * 26), 0); } x = nx; y = ny; } }; tr(x, y, fin, 1); return s;
  }
  function nappe(M, sd, { W, H, moon }) { const s = new Surf(W, H, false), cx = moon[0] + (sd & 1 ? -46 : 38), c = RIG.c32(M.foudre) & 0xffffff; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot((x - cx) / 1.5, y - 26) / (80 + H * .1) + (noise(x * .05, y * .11) - .5) * .5, q = d < .3 ? 3 : d < .6 ? 2 : d < 1 ? 1 : 0; if (q) s.px[y * W + x] = ((q * 26) << 24 | c) >>> 0; } return s; }
  function averse(M) { const s = new Surf(220, 200), r = rng(3), c = RIG.c32(M.fog) & 0xffffff; for (let i = 0; i < 150; i++) { const x = r() * 220, y = r() * 200, l = 5 + r() * 9, a = 40 + r() * 60 | 0; for (let j = 0; j < l; j++) { const Y = Math.floor(y + j) % 200, X = ((Math.floor(x - j * .36) % 220) + 220) % 220; s.px[Y * 220 + X] = (a << 24 | c) >>> 0; } } return s; }

  const pieces = {
    ciel, loin, rempart, sol, avant, averse, brasier, brumeA: (M) => DECOR.fogBand(M, 4), brumeB: (M) => DECOR.fogBand(M, 9, 256, 44, .6),
    a0: (M, o) => bastion(M, 0, 1, o), a1: (M, o) => bastion(M, 0, -1, o), b0: (M, o) => bastion(M, 1, 1, o), b1: (M, o) => bastion(M, 1, -1, o),
    eclairA: (M, o) => foudre(M, 5, o), eclairB: (M, o) => foudre(M, 8, o), nappeA: (M, o) => nappe(M, 5, o), nappeB: (M, o) => nappe(M, 8, o),
    rais: (M, o) => DECOR.rays(o.W, o.H, o.moon[0], o.moon[1], M.shaft, 6.4), flaque: (M, o) => DECOR.pool(o.W, o.H, Math.round(o.W * .5), o.H - 22, o.W * .42, 12, M.shaft, M === BOSS ? 22 : 13),
    vig: (M, o) => DECOR.vignette(o.W, o.H, M.shade, .74, 1), foot: (M, o) => DECOR.vignette(o.W, o.H, M.shade, .74, 2),
  };
  for (let k = 0; k < 6; k++) { pieces['drap' + k] = (M) => etendard(M, k / 6 * TAU); pieces['flam' + k] = (M) => flamme(M, k / 6 * TAU); if (k < 4) pieces['feu' + k] = (M) => feu(M, k); }

  function compose(c, { W, H, M, moon }) {
    const dy = H - 150, up = plus(H), rouge = M === BOSS, S = W - (rouge ? -7 : 11), drap = [0, 1, 2, 3, 4, 5].map((k) => c['drap' + k]), flam = [0, 1, 2, 3, 4, 5].map((k) => c['flam' + k]), feux = [0, 1, 2, 3].map((k) => c['feu' + k]), calme = () => !!(RIG.reduced && RIG.reduced());
    const mod = (a, n) => ((a % n) + n) % n, plusf = (x, f) => { const a = x.globalAlpha; x.globalCompositeOperation = 'lighter'; f(a); x.globalAlpha = a; x.globalCompositeOperation = 'source-over'; }, add = (im) => (st, cam, t, oy) => plusf(st.ctx, () => st.ctx.drawImage(im, 0, oy));
    const orage = (st, cam, t) => { const P = rouge ? 6.5 : 8.5, n = Math.floor(t / P), u = t - n * P - 2.2 - (n * 37 % 10) * .22, g = n & 1, x = st.ctx; if (u < 0 || u > .7) return; const doux = calme(), f = doux ? .4 * Math.sin(u / .7 * Math.PI) : u < .07 ? 1 : u < .13 ? .25 : u < .22 ? .9 : Math.max(0, 1 - (u - .22) / .4) * .6; plusf(x, (a) => { x.globalAlpha = a * f; x.drawImage(g ? c.nappeB : c.nappeA, 0, 0); if (!doux && u < .3) { x.globalAlpha = a * Math.min(1, f * 1.1); x.drawImage(g ? c.eclairB : c.eclairA, 0, 0); } }); };
    const incendie = (st, cam, t, oy) => plusf(st.ctx, (a) => { st.ctx.globalAlpha = a * (.62 + .16 * Math.sin(t * 5.1)); st.tile(c.brasier, -cam * .2 + t * 3, H - 158 + 28 + oy + Math.round(Math.sin(t * 2.3) * 3)); st.ctx.globalAlpha = a * (.42 + .16 * Math.sin(t * 7.3 + 2)); st.tile(c.brasier, 97 - cam * .2 - t * 5, H - 158 + 40 + oy); });
    const h2 = 40 + up * .22 | 0, yl = H - 46 - (100 + h2) + 8, fenetre = (st, cam, t, oy) => { const x = Math.round(mod(118 - 3 - cam * .08, 330)), y = yl + (h2 * .3 | 0) + 34 + 17 + oy; st.ctx.fillStyle = M.fenetre; st.ctx.fillRect(x - 1, y, 2, 4); plusf(st.ctx, (a) => { st.ctx.globalAlpha = a * (.7 + .2 * Math.sin(t * 3 + Math.sin(t * 7))); st.ctx.drawImage(RIG.glow(14, M.glow, .5), x - 14, y - 12); }); };
    const up3 = up * .3 | 0, hr = 130 + up3, yr = H - 40 - hr, hampes = (st, cam, t, oy) => { for (const [lx, y, d] of [[70, (26 + up3 * .2 | 0) - 26, 0], [311, (hr * .42 | 0) - 40, 2.6]]) { const x = Math.round(mod(lx + 16 - cam * .3 + 60, 372) - 60); if (x < W + 54) st.ctx.drawImage(flam[Math.floor(mod(t * 9 + d, 6))], x - 48, yr + y + oy); } };
    const T = [[c.a0, c.a1], [c.b0, c.b1]], bords = (st, cam, t, oy) => { const n0 = Math.floor((cam * .85 - 90) / S), y = H - 164 - up + oy; for (let n = n0; n < n0 + 4; n++) { const x = Math.round(n * S - 52 - cam * .85), g = x + 60 < moon[0] ? 0 : 1, k = mod(n, 2); if (x > W || x < -190) continue; st.ctx.drawImage(T[k][g], x, y);
      if (k) st.ctx.drawImage(drap[Math.floor(mod(t * 7, 6))], x + 60 - 23 + (g ? -1 : 1) * (rouge ? 13 : 20), y + (24 + up * .42 | 0) + 14); else { const fx = x + (g ? 12 : 107), fy = y + up + 66; st.ctx.drawImage(feux[Math.floor(mod(t * 11, 4))], fx - 8, fy - 23); plusf(st.ctx, (a) => { st.ctx.globalAlpha = a * (.8 + .2 * Math.sin(t * 9 + Math.sin(t * 23))); st.ctx.drawImage(RIG.glow(30, '#ff8a34', .5), fx - 30, fy - 38); }); } } };
    const pluie = (st, cam, t) => { const y = Math.floor(mod(t * 260, 200)), x = -t * 94 - cam * .4; for (let k = y - 200; k < H; k += 200) st.tile(c.averse, x, k); };
    const back = [{ c: c.ciel, still: true }, orage, { c: c.loin, k: .08, x: 0, y: yl }, fenetre]; if (rouge) back.push(incendie); back.push({ c: c.brumeA, k: .14, y: 74 + dy, v: 3 }, add(c.rais), hampes, { c: c.rempart, k: .3, x: 16, y: yr }, { c: c.brumeB, k: .5, y: 80 + dy, v: -6 }, pluie, bords, { c: c.sol, k: 1, y: H - 92 }, add(c.flaque));
    return { back, front: [{ c: c.avant, k: 1.45, x: -30, y: H - 34 }], base: M.sol[0] };
  }
  RIG.ZONES.forteresse = { moods: { calme: CALME, boss: BOSS }, parts: pieces, compose: (c, o) => (o.M === BOSS ? cale(compose(c, o)) : compose(c, o)), astre: (W, up, boss) => (boss ? [Math.round(W * .66), Math.max(22, Math.round(52 + up * 1.8)), 20] : [Math.round(W * .56), Math.max(20, Math.round(46 + up * 1.6)), 16]) };
});
