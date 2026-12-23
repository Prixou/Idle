/* appel-dessin.js : la terrasse où l'enclume noire appelle les héros. RIG.JOBS['lieu-appel'](genre, W, H) → { w, h, px } opaque, et RIG.APPEL, ses mesures.
   genre : 'grece' (un temple au couchant, la mer, une acropole au loin) ou 'monde' (l'aube sur tous les horizons à la fois). Tout est compté depuis le bas : un écran haut montre plus de ciel. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Surf, c32, clamp, lerp, rng, noise, hash2, bayer } = RIG, TAU = Math.PI * 2;
  const A = (RIG.APPEL = { SOL: 60, MARCHE: 47, ENCLUME: 9, MER: 78 }); // hauteurs depuis le bas : le bord de la terrasse, le dessus des marches, le pied de l'enclume, l'horizon
  const T = {
    grece: { ciel: ['#0a0920', '#110d2c', '#1b123c', '#2a184e', '#43205e', '#662a68', '#8f3a68', '#bc5462', '#e27a5c', '#f7a868', '#fdd49a'], mer: ['#3a2450', '#4f2c5c', '#6c3a68'], eclat: ['#f7a868', '#fdd49a', '#bc5462'], sol: ['#211a34', '#2c2342', '#382d50', '#463a5e', '#584a6e'], joint: '#171124', marbre: ['#2c2444', '#43375c', '#605078', '#877292', '#b69ca8', '#e2c6b8', '#fbe9d0'], loin: ['#4a2a5c', '#6c3a66', '#c46a62'] },
    monde: { ciel: ['#050d1e', '#08162a', '#0c2138', '#113048', '#184458', '#245c68', '#3a7a78', '#5e9c86', '#94bc90', '#cfd69c', '#f6eebc'], mer: ['#123444', '#1a4854', '#286068'], eclat: ['#cfd69c', '#f6eebc', '#5e9c86'], sol: ['#141f28', '#1b2a32', '#24373c', '#2e4648', '#3c5856'], joint: '#0c141a', marbre: ['#1c2830', '#2b3c42', '#42585a', '#617a74', '#8a9e8c', '#b8c4a4', '#e6e6c4'], loin: ['#1c4450', '#2c5e62', '#a8c494'] },
  };
  /* la mer et le ciel s'allument autour de l'astre couché */
  function ciel(s, P, W, H, yh, ax) {
    const n = P.ciel.length; for (let y = 0; y < yh; y++) for (let x = 0; x < W; x++) { const v = 1 - (yh - y) / 128, d = Math.abs(x - ax) / W, t = clamp(v - d * d * .5 + (noise(x * .02, y * .09) - .5) * .07, 0, .999) * (n - 1), k = Math.floor(t); s.set(x, y, P.ciel[clamp(k + (t - k > .5 + (bayer(x, y) - .5) * .7 ? 1 : 0), 0, n - 1)]); }
    for (let i = 0; i < W * yh / 210; i++) { const x = hash2(i, 91) * W, y = hash2(i, 17) * hash2(i, 5) * yh * .8, h = hash2(i, 44); s.set(x, y, h > .84 ? '#ffffff' : h > .5 ? '#a8b8e8' : '#5a5f9c'); }
    for (let i = 0; i < 7; i++) { const y = yh - 12 - i * 7 - hash2(i, 3) * 4, x0 = hash2(i, 8) * W, l = 26 + hash2(i, 9) * 60; for (let x = 0; x < l; x++) { const e = Math.sin(x / l * Math.PI) * (1.2 + noise(x * .2, i * 9) * 1.8); for (let j = 0; j < e; j++) if (e > .6) s.set(((x0 + x) | 0) % W, y - j, j === 0 ? P.ciel[clamp(n - 3 - (i >> 1), 0, n - 1)] : P.ciel[clamp(n - 4 - (i >> 1), 0, n - 1)]); } } // des nuages fins, éclairés par dessous
  }
  function mer(s, P, W, H, yh, ax) { const bas = H - A.SOL; for (let y = yh; y < bas; y++) { const v = (y - yh) / (bas - yh); for (let x = 0; x < W; x++) { const w = noise(x * .11 + y * 3.7, y * .9), d = Math.abs(x - ax) / (10 + v * 26); s.set(x, y, d < 1 && w > .34 + d * .34 ? P.eclat[w > .72 ? 1 : 0] : w > .74 ? P.eclat[2] : P.mer[clamp(Math.floor((1 - v) * 2.4 + w * .8), 0, 2)]); } } s.rect(0, yh, W, 1, P.eclat[2]); }
  const constellation = (s, pts, traits, x, y, k) => { for (const [a, b] of traits) { const p = pts[a], q = pts[b], n = Math.hypot(p[0] - q[0], p[1] - q[1]) * k; for (let i = 3; i < n - 2; i += 3) s.set(x + lerp(p[0], q[0], i / n) * k, y + lerp(p[1], q[1], i / n) * k, '#4c4f94'); } for (const [a, b, g] of pts) { const X = Math.round(x + a * k), Y = Math.round(y + b * k); s.set(X, Y, '#ffffff'); if (g) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) s.set(X + i, Y + j, '#8fa2f0'); } };
  const LYRE = [[[0, 0, 1], [5, 4], [3, 14], [10, 16, 1], [12, 6]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1]]], ORION = [[[0, 0, 1], [12, 2], [5, 12], [7.5, 11, 1], [10, 10], [2, 24], [15, 22, 1]], [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 1]]], OURSE = [[[0, 4], [8, 0], [14, 3], [21, 5, 1], [23, 13], [35, 13, 1], [36, 4]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]]];

  /* ---------- au loin ---------- */
  function colline(s, x0, x1, yh, h, c, lit, g) { for (let x = x0; x < x1; x++) { const u = (x - x0) / (x1 - x0), t = Math.round(Math.pow(Math.sin(u * Math.PI), .7) * h * (.82 + .3 * noise(x * .12, g))); for (let y = 0; y < t; y++) s.set(x, yh - 1 - y, y >= t - 1 ? lit : c); } }
  function temple(s, x, y, w, n, P) { // de face, en haut d'une colline
    const [a, b, c] = P.loin; s.rect(x - 1, y - 1, w + 2, 1, b); s.rect(x, y - 2, w, 1, c); for (let i = 0; i < n; i++) { const X = Math.round(x + 1 + i * (w - 4) / (n - 1)); s.rect(X, y - 10, 2, 8, b); s.rect(X + 1, y - 10, 1, 8, c); } s.rect(x, y - 12, w, 2, b); s.rect(x, y - 12, w, 1, c); for (let j = 0; j < w / 5; j++) { const l = w - 2 - j * 5; if (l > 0) { s.rect(x + (w - l) / 2, y - 13 - j, l, 1, b); s.set(x + (w - l) / 2 + l - 1, y - 13 - j, c); } } void a;
  }
  const cypres = (s, x, y, h, c, lit) => { for (let j = 0; j < h; j++) { const l = Math.round(Math.sin(Math.min(1, (j + 1) / h * 1.15) * Math.PI * .86) * h * .14 + .4); s.rect(x - l, y - 1 - j, l * 2 + 1, 1, c); if (l) s.set(x + l, y - 1 - j, lit); } };
  function horizonGrec(s, P, W, yh) {
    colline(s, W - 74, W + 26, yh, 13, P.loin[0], P.loin[1], 4); colline(s, -22, 78, yh, 25, P.loin[0], P.loin[1], 1); temple(s, 24, yh - 21, 30, 6, P); for (const [x, h] of [[13, 9], [17, 12], [60, 9], [65, 6]]) cypres(s, x, yh - (x < 20 ? 15 : 14), h, '#331e4a', P.loin[1]); for (const [x, h] of [[W - 40, 11], [W - 35, 8], [W - 20, 12]]) cypres(s, x, yh - 9, h, '#331e4a', P.loin[1]);
    const bx = W - 70, by = yh + 6; s.rect(bx, by, 17, 2, '#2a1838'); s.rect(bx + 1, by + 2, 15, 1, '#2a1838'); s.set(bx - 1, by - 1, '#2a1838'); s.rect(bx + 17, by - 2, 1, 3, '#2a1838'); s.rect(bx + 8, by - 13, 1, 13, '#2a1838'); for (let j = 0; j < 9; j++) s.rect(bx + 3 - (j > 1 && j < 7 ? 1 : 0), by - 12 + j, 11 + (j > 1 && j < 7 ? 2 : 0), 1, j % 3 === 1 ? '#c4545c' : '#f0c8a0'); // une voile rayée
  }
  function horizonMonde(s, P, W, yh) {
    const [a, b, c] = P.loin; // des montagnes de neige, des pyramides, une pagode, un palmier, des pierres levées : personne n'a dit que c'était la même route
    for (const [x, h, l] of [[26, 34, 34], [54, 24, 26], [2, 26, 28]]) for (let j = 0; j < h; j++) { const w = Math.round((h - j) * l / h * .8), n = noise(x + j * .4, 3) * 3; for (let i = -w; i <= w; i++) { const X = x + i, neige = h - j < 9 + noise(X * .5, 7) * 6; s.set(X, yh - 1 - j, i > w * .1 + n - 2 ? (neige ? '#f2f4dc' : b) : neige ? '#8ab0a8' : a); } }
    for (const [x, h] of [[92, 17], [110, 12]]) for (let j = 0; j < h; j++) { const w = h - j; for (let i = -w; i <= w; i++) s.set(x + i, yh - 1 - j, i > w * .24 ? (j & 1 ? c : '#c8d4a0') : j & 1 ? a : b); }
    const px = W - 62; for (let k = 0; k < 4; k++) { const y = yh - 2 - k * 8, w = 11 - k * 2; s.rect(px - w + 3, y - 5, w * 2 - 5, 6, a); s.rect(px, y - 4, 2, 4, '#f6eebc'); for (let i = -w - 2; i <= w + 2; i++) { const e = Math.abs(i) > w ? 1 : 0; s.set(px + i, y - 6 - e, i > 0 ? '#c0584c' : '#7c3440'); if (Math.abs(i) < w) s.set(px + i, y - 7, i > 0 ? '#e88868' : '#9c4448'); } } s.rect(px, yh - 42, 1, 6, c);
    for (const [x, h] of [[W - 30, 15], [W - 22, 11]]) { for (let j = 0; j < h; j++) s.set(x + Math.round(j * j * .012), yh - 1 - j, b); const X = x + Math.round(h * h * .012), Y = yh - h; for (const [dx, dy] of [[-5, 2], [-4, -1], [5, 2], [4, -1], [0, -3]]) for (let t = 0; t <= 5; t++) s.set(X + dx * t / 5, Y + dy * t / 5 + t * t * .08, t & 1 ? b : a); } for (const [x, h] of [[W - 12, 11], [W - 5, 13]]) s.rect(x, yh - h, 4, h, a); s.rect(W - 13, yh - 14, 13, 3, a); s.rect(W - 13, yh - 14, 13, 1, c);
  }

  /* ---------- la terrasse ---------- */
  function terrasse(s, P, W, H, r) {
    const y0 = H - A.SOL, cx = W / 2, fy = y0 - 34; let rang = 0, bord = y0 + 3; for (let y = y0; y < H; y++) {
      if (y < y0 + 3) { for (let x = 0; x < W; x++) s.set(x, y, P.marbre[y === y0 ? 4 : y === y0 + 1 ? 3 : 1]); continue; } if (y >= bord) { rang++; bord += 4 + rang * 2.6; }
      const haut = y - (bord - 4 - rang * 2.6), k = (y - fy) / 34; for (let x = 0; x < W; x++) { const u = (x - cx) / k + (rang & 1) * 13, c = Math.floor(u / 26), v = ((u / 26) % 1 + 1) % 1, d = Math.abs(x - cx) / W, n = hash2(c + 40, rang * 7) * 1.5 + noise(x * .16, y * .32) * .8 + (1 - d * 2.2) * 1.5; s.set(x, y, haut < 1 || v < .7 / k / 2 ? P.joint : P.sol[clamp(Math.floor(n + (haut < 2 ? .9 : 0)), 0, 4)]); }
    }
    void r;
  }
  /* deux marches rondes, une frise sur le bord */
  function marches(s, P, W, H, grec) {
    const cx = Math.round(W / 2), pas = [[54, 11, H - A.MARCHE + 13, 7], [43, 8.6, H - A.MARCHE + 5, 7]]; for (const [rx, ry, y, h] of pas) {
      for (let j = -Math.ceil(ry); j <= ry; j++) for (let x = -rx; x <= rx; x++) { const d = Math.hypot(x / rx, j / ry); if (d > 1) continue; const n = noise(x * .18 + 9, j * .5 + y) * 1.4 + (1 - d) * 2.2 + 1.4; s.set(cx + x, y + j, P.marbre[clamp(Math.floor(n + (bayer(x + 200, j + 40) - .5) * .5), 1, 5)]); }
      for (let x = -rx; x <= rx; x++) { const e = Math.sqrt(1 - x * x / (rx * rx)) * ry, u = Math.abs(x) / rx; for (let j = Math.round(e); j < Math.round(e) + h; j++) { const q = j - Math.round(e), m = grec ? (q === 2 || q === 5 ? 1 : (q === 3 || q === 4) && ((x + 400) % 6 < (q === 3 ? 4 : 1) || (q === 4 && (x + 400) % 6 === 3)) ? 1 : 0) : q > 1 && q < 5 && ((x + 400 + q) % 8 < 2 || (x + 400 - q) % 8 < 2) ? 1 : 0; s.set(cx + x, y + j, q === 0 ? P.marbre[u < .5 ? 6 : u < .8 ? 5 : 4] : m ? P.marbre[u < .5 ? 1 : 0] : P.marbre[clamp(Math.round(3.4 - u * 2.6 - (q > 5 ? 1 : 0)), 0, 6)]); } }
      for (let i = 0; i < 5; i++) { let X = cx + (hash2(i, y) - .5) * rx * 1.5, Y = y - ry * .4; for (let k = 0; k < 9; k++) { if (Math.hypot((X - cx) / rx, (Y - y) / ry) < .94) s.set(X, Y, P.marbre[2]); X += hash2(k, i * 3) * 3 - 1.2; Y += hash2(i, k) * 1.2; } } // les veines du marbre
    }
  }

  /* ---------- devant : les colonnes ---------- */
  function colonne(s, P, x, bas, haut, r, cote, casse, sd) { // cote : d'où vient le feu
    const M = P.marbre; for (let y = Math.max(0, haut); y < bas; y++) for (let i = -r; i <= r; i++) { const top = casse ? haut + 5 + Math.round(noise(i * .4 + sd, 2) * 9 - 4) : haut; if (y < top) continue; const gal = (y - haut) / (bas - haut), R = r * lerp(.86, 1, gal); if (Math.abs(i) > R) continue; const u = i / R, f = Math.abs(((i + 40) % 5) - 2), v = 2.7 + u * cote * 2.3 - Math.max(0, -u * cote - .6) * 2 + (f === 2 ? -1.2 : f === 0 ? .5 : 0) + (noise(i * .5 + sd, y * .13) - .5) * 1.1 - ((y + sd * 7) % 34 === 0 ? 1.6 : 0) + (casse && y < top + 2 ? 1.6 : 0); s.set(x + i, y, M[clamp(Math.floor(v), 0, 6)]); }
    for (let j = 0; j < 6; j++) { const w = r + (j < 2 ? 2 : j < 4 ? 4 : 5); for (let i = -w; i <= w; i++) s.set(x + i, bas + j, M[clamp(Math.floor(3.2 + (i / w) * cote * 2 + (j === 0 || j === 2 || j === 4 ? 1 : -.6)), 0, 6)]); }
    if (!casse && haut > -30) for (let j = 0; j < 9; j++) { const w = r + (j < 5 ? 5 : 5 - (j - 4)); for (let i = -w; i <= w; i++) s.set(x + i, haut - 9 + j, M[clamp(Math.floor(3 + (i / w) * cote * 2.2 + (j === 0 ? 1.4 : j === 4 ? -1.2 : 0)), 0, 6)]); }
  }
  const FEUILLE = ['#1c3a2c', '#2c5a38', '#4a8444', '#86b450'];
  function lierre(s, x, y, h, sd) { for (let k = 0; k < 3; k++) { let X = x + (k - 1) * 6; for (let j = 0; j < h * (1 - k * .22); j += 2) { X += Math.sin(j * .35 + k * 2 + sd) * 1.1; const c = FEUILLE[clamp(Math.floor(hash2(j, k + sd) * 4), 0, 3)]; s.rect(X, y + j, 2, 2, c); s.set(X + (hash2(k, j) > .5 ? 2 : -1), y + j + 1, FEUILLE[1]); if (hash2(j + 5, k) > .74) s.set(X, y + j - 1, FEUILLE[3]); } } }
  function vase(s, x, y, P) { const F = ['....kkkk....', '.....oo.....', '..k..oo..k..', '.k.k.oo.k.k.', '.k..oooo..k.', '..kkooookk..', '..oooooooo..', '..okokokoo..', '..oookkkoo..', '..ookokooo..', '...oooooo...', '...kokoko...', '....oooo....', '.....kk.....', '....kkkk....'], C = { k: '#2a1424', o: '#d8743c' }; F.forEach((l, j) => [...l].forEach((c, i) => { if (C[c]) s.set(x + i, y - 15 + j, c === 'o' && i > 7 ? '#f09c54' : c === 'k' && i > 8 ? '#4a2434' : C[c]); })); void P; }
  /* une pierre levée, gravée ; ses signes couvent encore */
  function pierre(s, P, x, bas, h, r, cote) { const M = P.marbre; for (let j = 0; j < h; j++) { const v = j / h, w = r * (v > .86 ? Math.sqrt(1 - ((v - .86) / .14) ** 2 * .8) : 1) * (1 + (noise(j * .1, x) - .5) * .16); for (let i = -Math.round(w); i <= w; i++) { const u = i / w; s.set(x + i, bas - j, M[clamp(Math.floor(2.4 + u * cote * 1.9 + (noise(i * .3 + x, j * .16) - .5) * 1.8 - (Math.abs(u) > .9 ? 1 : 0)), 0, 6)]); } } const S = ['a.a', '.a.', 'aaa', '.a.', 'a.a', '...', '.a.', 'a.a', '.a.', '.a.', '...', 'aa.', '.aa', 'aa.', '...', 'aaa', 'a.a', '.a.']; for (let q = 0; q * 3 < h - 34; q++) { const l = S[(q + x) % S.length]; for (let i = 0; i < 3; i++) if (l[i] === 'a') { s.rect(x - 4 + i * 3, bas - 16 - q * 3, 2, 2, '#6ff0d0'); s.set(x - 4 + i * 3, bas - 15 - q * 3, '#2a8c84'); } } }
  /* un poteau rouge, une traverse, une lanterne de papier */
  function portique(s, x, bas, haut, r, W) { const R = ['#3c1420', '#6c2028', '#a83430', '#d8543c', '#f08858'], poser = (X, Y, v) => s.set(X, Y, R[clamp(Math.floor(v), 0, 4)]); for (let y = haut; y < bas; y++) for (let i = -r; i <= r; i++) poser(x + i, y, 1.9 - (i / r) * 1.9 + (noise(i * .8, y * .1) - .5) * .9); for (let j = 0; j < 8; j++) for (let i = x - r - 26 + (j >> 1); i < W; i++) poser(i, haut - 2 + j - Math.round(Math.max(0, x - r - 8 - i) * .16), j < 2 ? 3.4 : j > 5 ? .6 : 2); for (let i = x - r - 14; i < W; i++) for (let j = 0; j < 4; j++) poser(i, haut + 17 + j, j ? 1.4 : 3);
    s.rect(x - r - 3, bas, r * 2 + 7, 6, '#2b3c42'); s.rect(x - r - 3, bas, r * 2 + 7, 1, '#8a9e8c'); const lx = x - r - 13, ly = haut + 21; s.rect(lx, ly, 1, 5, '#1c1420'); for (let j = 0; j < 15; j++) { const w = Math.round(Math.sqrt(1 - ((j - 7) / 8.4) ** 2) * 7); for (let i = -w; i <= w; i++) s.set(lx + i, ly + 5 + j, j === 0 || j === 14 ? '#3c1420' : j % 3 === 2 ? '#e8743c' : Math.abs(i) < w * .5 ? '#fff0b0' : '#ffb45c'); } s.rect(lx, ly + 20, 1, 5, '#d8543c'); }

  RIG.JOBS['lieu-appel'] = (genre, W, H) => {
    const P = T[genre] || T.grece, grec = genre !== 'monde', s = new Surf(W, H, false), r = rng(genre === 'monde' ? 7 : 3), yh = H - A.MER, ax = Math.round(W * (grec ? .56 : .46)); ciel(s, P, W, H, yh, ax);
    if (grec) { const k = clamp((H - 100) / 70, .7, 1.5); constellation(s, LYRE[0], LYRE[1], W * .28, 8, k); constellation(s, ORION[0], ORION[1], W * .74, 12, k); s.disc(ax, yh + 1, 11, '#fff2c8'); s.disc(ax, yh + 1, 9, '#ffffff'); horizonGrec(s, P, W, yh); } else { constellation(s, OURSE[0], OURSE[1], W * .14, 14, 1.1); s.disc(ax, yh - 30, 31, '#dfe8c0'); s.disc(ax, yh - 30, 29, '#f8f6d8'); for (const [x, y, q] of [[-10, -8, 6], [8, 6, 8], [-4, 12, 4], [14, -12, 3]]) s.disc(ax + x, yh - 30 + y, q, '#e4eac6'); horizonMonde(s, P, W, yh); }
    mer(s, P, W, H, yh, ax); terrasse(s, P, W, H, r); marches(s, P, W, H, grec);
    if (grec) { colonne(s, P, 10, H - 30, Math.max(-31, H - 178), 9, 1, 0, 3); colonne(s, P, W - 11, H - 32, H - 104, 9, -1, 1, 8); lierre(s, W - 12, H - 96, 40, 2); vase(s, W - 34, H - 22, P); s.rect(26, H - 30, 11, 5, P.marbre[2]); s.rect(26, H - 31, 11, 1, P.marbre[4]); s.rect(30, H - 36, 8, 5, P.marbre[1]); s.rect(30, H - 36, 8, 1, P.marbre[4]); }
    else { pierre(s, P, 12, H - 26, 84, 10, 1); pierre(s, P, 34, H - 34, 38, 6, 1); portique(s, W - 14, H - 30, Math.max(12, H - 136), 6, W); }
    return { w: W, h: H, px: s.px };
  }; void c32; void TAU;
});
