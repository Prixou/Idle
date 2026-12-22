/* decor-puits.js : le Puits. On se bat sur une passerelle, au milieu d'un puits titanesque ; la roche est veinée d'un métal
   inconnu qui donne toute la lumière. Une géométrie, une humeur par métal (6 sélénite, 7 vermeil, 8 givre-noir, 9 aurore). */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Surf, c32, rng, noise, bayer, clamp, DECOR } = RIG, { taille, plus, cale } = DECOR, TAU = Math.PI * 2;

  /* mur : neuf tons de roche ; v : le filon ; w : le second reflet du métal. Tout le reste en découle */
  const humeur = (boss, mur, v, w, o) => Object.assign({
    boss, mur, v, w, pres: [mur[0], mur[0], mur[1], mur[1], mur[2], mur[3], mur[5], v[2]], sol: [mur[0], mur[1], mur[2], mur[3], mur[4], mur[5], mur[6], mur[8]], pont: [mur[0], mur[1], mur[2], mur[2], mur[3], mur[3], mur[5], mur[7]],
    fer: [mur[0], mur[1], mur[3], mur[5], mur[7]], front: [mur[0], mur[0], mur[1], mur[2]], glow: v[3], litter: [mur[5], v[1]], dust: [mur[4], mur[6]], shade: '#020208', fog: mur[6], shaft: v[3], air: ['poussiere', 'lucioles'],
  }, o);
  const MOODS = {
    calme: humeur(false, ['#0c0a1c', '#15122c', '#211c42', '#312a5a', '#463c74', '#625592', '#8a7ab2', '#b8a8d0', '#e8dcee'], ['#6f54b4', '#a88ae0', '#dcc2f6', '#f8ecff', '#ffffff'], ['#8a4a78', '#d088ac', '#ffd0d8', '#fff2ea'], { light: [222, 204, 255] }),
    boss: humeur(true, ['#070414', '#0f0824', '#1c0f3e', '#30195e', '#4c2a86', '#7446ae', '#a874d4', '#d8aaf0', '#fbe4ff'], ['#7a3cd0', '#b87cff', '#e8c4ff', '#fff2ff', '#ffffff'], ['#a03a80', '#f07ab4', '#ffc8dc', '#fff0f0'], { light: [236, 200, 255], air: ['etoiles', 'runes'] }),
    calme7: humeur(false, ['#13070b', '#200c11', '#331419', '#4b1e20', '#682c27', '#8a402e', '#b2603c', '#d98e54', '#ffd08a'], ['#b0301a', '#ea6826', '#ffb440', '#ffe490', '#fffce6'], ['#8a1c28', '#d83c38', '#ff8a5c', '#ffd8a8'], { light: [255, 186, 112], air: ['braises', 'poussiere'] }),
    boss7: humeur(true, ['#0d0306', '#1a060a', '#300b10', '#501318', '#7c1f1c', '#b03420', '#e25e28', '#ff9a42', '#ffdc88'], ['#d02c14', '#ff7220', '#ffbe3c', '#ffec94', '#fffef0'], ['#a01428', '#f0343a', '#ff8858', '#ffdcac'], { light: [255, 170, 84], air: ['braises', 'cendres'] }),
    calme8: humeur(false, ['#04070f', '#080d1b', '#0d162a', '#14223e', '#1d3354', '#2b4c72', '#457296', '#76a6c0', '#c4e6ee'], ['#1e5c9c', '#409edc', '#8adcfa', '#d4f8ff', '#ffffff'], ['#2c3a8c', '#5a72d0', '#a4bcf8', '#e4eeff'], { light: [160, 220, 255], air: ['neige', 'poussiere'] }),
    boss8: humeur(true, ['#02030a', '#050817', '#09112a', '#0f1f48', '#18366e', '#26589a', '#3e8cca', '#74c8ee', '#ccf6ff'], ['#1c64c0', '#38acf4', '#8ae8ff', '#dcfcff', '#ffffff'], ['#3630a8', '#6c6cf0', '#b0b8ff', '#eceeff'], { light: [140, 224, 255], air: ['neige', 'runes'] }),
    calme9: humeur(false, ['#060c18', '#0a1626', '#0f2436', '#163848', '#1f505a', '#30706e', '#549a88', '#90c8a6', '#d6f2cc'], ['#1a8a80', '#34d0a4', '#8cf6bc', '#dcffdc', '#ffffff'], ['#5a2c9c', '#9c54dc', '#da98fa', '#fadcff'], { light: [150, 255, 208], air: ['lucioles', 'poussiere'] }),
    boss9: humeur(true, ['#050714', '#0a0f24', '#0e1c3a', '#123256', '#165070', '#1c7c86', '#34b49c', '#7ce8b4', '#dcffd4'], ['#12a094', '#2ce8ac', '#90ffc4', '#e4ffe4', '#ffffff'], ['#6c24c4', '#b44cf6', '#e69cff', '#ffe4ff'], { light: [140, 255, 214], air: ['lucioles', 'runes'] }),
  };

  const mod = (a, n) => ((a % n) + n) % n;
  const roche = (x, y, sd) => { const a = noise(x * .06 + sd, y * .045 + sd), b = noise(x * .15 + a * 3, y * .11 + sd), c = noise(x * .36, y * .3 + sd); return (1 - Math.abs(a * 2 - 1)) * 1.3 + (1 - Math.abs(b * 2 - 1)) * .8 + c * .24; }; // arêtes et creux

  /* le puits vu dans son axe : anneaux de roche qui se resserrent vers la lueur du fond, escalier en colimaçon qui y plonge.
     z : profondeur (un anneau = 1), t : tour (0 à 1). Le colimaçon descend de PAS anneaux par tour */
  const rayon = (M) => (M.boss ? 23 : 15), SERRE = 4.6, PAS = 3;
  const axe = (x, y, mx, my, R0) => { const dx = (x + .5 - mx) / 1.16, dy = y + .5 - my, r = Math.hypot(dx, dy); return { r, t: Math.atan2(dy, dx) / TAU + .5, z: Math.log(Math.max(r, 1) / R0) * SERRE }; };
  function fond(M, { W, H, moon: [mx, my] }) {
    const s = new Surf(W, H, false), P = M.mur, V = M.v, R0 = rayon(M), fin = SERRE * Math.log((M.boss ? 150 : 190) / R0 + plus(H) * .006);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const a = axe(x, y, mx, my, R0), i = Math.floor(a.z), f = a.z - i, px = a.r * .24; let q; // px : épaisseur d'un anneau à l'écran
      if (a.r < R0) { q = 3.9 - a.r / R0 * 2.1 + (noise(x * .2, y * .34) - .5) * 1.1; s.px[y * W + x] = c32(V[clamp(Math.floor(q + (bayer(x, y) - .5) * .4), 1, 4)]); continue; }
      const n = 7 + i * 2, b = a.t * n + (i & 1) * .5, c = Math.floor(b), g = b - c, bord = Math.min(g, 1 - g) / n * TAU * a.r, h = noise(mod(c, n) * 3.7 + i * 11, i * 5.1);
      q = 7.7 - a.z / fin * 7.6 + (h - .5) * 1.7 + (noise(a.t * 60 + i * 9, a.z * 3.4) - .5) * 1.5 + (.5 - f) * .8;
      if (f * px < 1.1) q += 1.1; else if ((1 - f) * px < 1.1) q -= 2.2; if (bord < .8) q -= 1.9; else if (bord < 1.7 && g < .5) q += .6;
      const w = mod(a.z + a.t * PAS, PAS), larg = .8; if (a.z > .3) { const m = mod(a.t * 46, 1); if (w < larg) q = 8.2 - a.z / fin * 5.2 + (m < .5 ? .7 : -1) - w * 1.1 + (w * px < 1.2 ? 1.2 : 0); else if (w < larg + .75) q -= 3.4 - (w - larg) * 2.2; } // marches claires, vide sous elles
      s.px[y * W + x] = c32(P[clamp(Math.floor(q + (bayer(x, y) - .5) * .45), 0, 8)]);
    }
    for (let k = 1; k < 16; k++) { // paliers : une porte éclairée au bord du colimaçon
      const tr = mod(k * .27 + .06, 1), z = PAS * (Math.floor(k / 3.7) + 1) - tr * PAS + .95, r = R0 * Math.exp(z / SERRE), an = (tr - .5) * TAU, x = Math.round(mx + Math.cos(an) * r * 1.16), y = Math.round(my + Math.sin(an) * r); if (r < 26 || y < 6 || y > H - 44 || x < 4 || x > W - 5) continue; const e = r < 46 ? 1 : r < 84 ? 2 : 3;
      for (let j = -e * 2; j <= 0; j++) for (let i = -e; i <= e; i++) { const c = Math.abs(i) === e || j === -e * 2; if (!(Math.abs(i) === e && j === -e * 2)) s.set(x + i, y + j, c && e > 1 ? P[0] : V[j > -e ? 2 : 1]); } for (let i = -e - 2; i <= e + 2; i++) for (let j = 1; j < e * 2 + 1 - Math.abs(i) * .5; j++) s.mixAt(x + i, y + j, V[1], .4 - j * .05);
    }
    return s;
  }
  /* les veines de métal : elles remontent du fond le long de la paroi. À part, car elles palpitent */
  function filon(M, { W, H, moon: [mx, my] }) {
    const s = new Surf(W, H, false), R0 = rayon(M), F = M.mur, trace = (t0, z0, z1, e, C, sd, d) => {
      for (let z = z0; z < z1; z += .025) { const f = (z - z0) / (z1 - z0), r = R0 * Math.exp(z / SERRE), a = (t0 + d * f + ((noise(z * .8, sd) - .5) * .075 + (noise(z * 2.3, sd + 4) - .5) * .014) * Math.min(1, z * .5) - .5) * TAU, x = mx + Math.cos(a) * r * 1.16, y = my + Math.sin(a) * r, g = e * (.3 + r * .014) * (.45 + noise(z * 2.6, sd) * 1.1) * (1 - f ** 3);
        for (let q = -g - 1.3; q <= g + 1.3; q += .6) { const X = Math.floor(x - Math.sin(a) * q), Y = Math.floor(y + Math.cos(a) * q), n = Math.abs(q) > g ? -1 : clamp(Math.floor((1 - Math.abs(q) / (g + .5)) * 2.9 + noise(z * 5, sd) * .8 - .3), 0, M.boss ? 3 : 2); if (n < 0 && s.get(X, Y)) continue; s.set(X, Y, n < 0 ? F[0] : C[n]); } } };
    [[.055, 9], [.19, 6.5], [.31, 11], [.44, 7.5], [.56, 10.5], [.69, 12], [.8, 8], [.93, 11.5]].forEach(([t, z1], k) => { const C = k % 3 === 1 ? M.w : M.v; trace(t, 1.2 + k % 3 * .7, z1, 1.25, C, k * 7.3, 0); for (let j = 0; j < 2; j++) { const z = 4.2 + j * 2.4 + k % 2; if (z < z1 - 1) trace(t + (noise(z * .8, k * 7.3) - .5) * .075, z, z + 2.6, .6, C, k * 7.3, (j + k & 1 ? 1 : -1) * .05); } });
    return s;
  }
  /* aiguilles de roche qui montent du vide, derrière la passerelle ; certaines portent encore un morceau de pont */
  function aiguilles(M) {
    const W = 400, h = 118, s = new Surf(W, h), P = M.mur, T = [P[0], P[0], P[1], P[2], P[2], P[3], P[5], P[6]], r = rng(27);
    for (const [cx, w, l, pont, lit] of [[22, 15, 46, 0, 1], [74, 24, 84, 1, 1], [126, 11, 30, 0, 1], [196, 17, 38, 0, -1], [262, 27, 74, 1, -1], [306, 12, 48, 0, -1], [352, 20, 60, 0, 1]]) {
      for (let y = h - l; y < h; y++) { const f = (y - h + l) / l, k = w * (pont ? .34 : .06 + f * .3) * (.8 + noise(cx, y * .14) * .4) + f * f * w * .3, x0 = cx + (noise(cx + 5, y * .06) - .5) * 9; for (let x = Math.round(x0 - k); x <= x0 + k; x++) { const u = (x - x0) / k * lit; let q = 1.5 + u * 1.5 + (noise(x * .28, y * .1 + cx) - .5) * 2.4; if (u > 1 - 1.4 / k) q = noise(cx, y * .3) > .3 ? 5 : 4; else if (u < -1 + 1 / k) q = 0; s.set(x, y, P[clamp(Math.floor(q), 0, 6)]); } }
      if (pont) { const y = h - l, L = w * 1.5; for (let x = -L; x <= L; x++) { const e = Math.abs(x) > L - 6 ? noise(x * 1.7, cx) * 7 | 0 : 0; for (let j = e; j < 7 + Math.max(0, 9 - Math.abs(Math.abs(x) - w * .2) * .5); j++) s.set(cx + x, y + j, j - e < 1 ? P[6] : j === 6 ? P[0] : P[j === 3 ? 1 : mod(x + (j > 3 ? 6 : 0), 12) < 1 ? 0 : j < 3 ? 3 : 2]); } taille(s, r, cx - 4 * lit - 3, y - 11, 7, 12, T, lit); taille(s, r, cx + 9 * lit - 2, y - 5, 5, 6, T, lit); }
      else for (const [d, k] of [[-1, 5], [1, 8], [3, 4]]) s.rect(cx + d, h - l - k + 2, 1, k, (d > 1 ? M.w : M.v)[1]);
    }
    for (let y = h - 46; y < h; y++) for (let x = 0; x < W; x++) if (s.get(x, y)) s.mixAt(x, y, M.fog, Math.max(0, Math.floor(((y - h + 46) / 46 + (bayer(x, y) - .5) * .12) * 5)) / 5 * .5);
    return s;
  }
  function maillon(M, cote, loin) { const s = new Surf(17, 26, false), F = loin ? [0, 1, 2, 3, 4].map((k) => M.mur[k]) : M.fer; for (let y = 0; y < 26; y++) for (let x = 0; x < 17; x++) { const i = x - 8, j = y - 12.5, w = cote ? (loin ? 1.6 : 2.4) : loin ? 4.6 : 7, d = Math.hypot(i, Math.max(0, Math.abs(j) - 12.5 + w)) - w; if (d > .4 || (!cote && d < (loin ? -2 : -3.4))) continue; const q = cote ? 2.4 + i * .7 : 2.2 + (d > -1.4 ? (i > 0 ? 1.4 : -.8) : i > 0 ? -.8 : .9) - j * .03; s.set(x, y, F[clamp(Math.floor(q + (noise(x * .5, y * .4) - .5) * .8), 0, 4)]); } return s; }

  /* bord de l'écran. g 0 : éperon de roche veiné, cerclé de fer ; g 1 : palier habité, porte ouverte sur la lumière */
  function eperon(M, g, lit, { H }) {
    const up = plus(H), W = 120, h = 150 + up, s = new Surf(W, h, false), P = M.pres, B = up + 132, top = g ? 16 + up * .38 | 0 : -1, S = (x) => (lit > 0 ? x : W - 1 - x), sd = g ? 21 : 5, r = rng(sd);
    const bordX = (y) => 80 + (noise(sd, y * .035) - .5) * 17 + (noise(sd + 3, y * .13) - .5) * 7 + Math.max(0, y - B + 30) * .34 - (g ? clamp((top + 22 - y) * .5, 0, 9) : 0);
    const Z = new Float32Array(100 * (h + 2)); for (let y = Math.max(0, top); y < h + 2; y++) for (let x = 18; x < 100; x++) Z[y * 100 + x] = roche(x * .8, y * .62, sd);
    for (let y = Math.max(0, top); y < h; y++) { const xb = Math.min(97, bordX(y)), xa = 26 + (noise(sd + 8, y * .05) - .5) * 6; for (let x = Math.round(xa); x < xb; x++) { const k = y * 100 + x, h0 = Z[k], u = (x - xa) / (xb - xa), e = xb - x; let q = .5 + u * 2.4 + (h0 - Z[k + 2]) * 7 + (h0 - Z[k + 200]) * 4 + (h0 - 1.2) * 1.2; if (e < 1.5) q = noise(sd + 1, y * .17) > .34 ? 6.6 : 5.2; else if (e < 3.4) q += 1.4; if (g && y - top < 2) q = 6; if (x === Math.round(xa)) q = 0; s.set(S(x), y, P[clamp(Math.floor(q), 0, 6)]); } }
    const veine = (x0, y0, L, e, C, d) => { for (let i = 0; i < L; i++) { const y = y0 - i, x = x0 + d * i * .12 + (noise(y * .045, x0) - .5) * 26 + (noise(y * .2, x0 + 4) - .5) * 5, g = e * (.4 + noise(y * .12, x0 + 9)) * (1 - i / L * .5); if (x > bordX(y) - 3) continue; for (let k = -g; k <= g; k += .5) s.set(S(x + k), y, C[clamp(Math.floor((1 - Math.abs(k) / (g + .4)) * 3.7), 0, 3)]); if (i % 37 === 20) for (let j = 0, q = x, dd = i % 2 ? 1 : -1; j < 15; j++) { q += dd * (.5 + noise(j * .5, i)); const Y = y - j * .7; if (q < bordX(Y) - 2 && q > 28) s.set(S(q), Y, C[j < 6 ? 2 : j < 11 ? 1 : 0]); } } };
    if (!g) { veine(58, B - 4, B, 2.3, M.v, 0); veine(72, B - 14, 60, 1.4, M.w, -1); for (const y of [up * .5 + 44, up + 92]) { for (let x = 26; x < bordX(y) + 2; x++) for (let j = 0; j < 7; j++) s.set(S(x), y + j + Math.round(Math.sin(x * .05) * 2), M.fer[j === 0 ? 4 : j === 6 ? 0 : x % 11 === 4 && j === 3 ? 4 : x % 11 === 5 && j === 4 ? 0 : 2]); } }
    else { const y = B - 28, x = 54; for (let j = -34; j <= 0; j++) for (let i = -13; i <= 13; i++) { const d = j < -20 ? Math.hypot(i, (j + 20) * .95) : Math.abs(i); if (d > 13.4) continue; s.set(S(x + i), y + j, d > 11.6 ? P[i > 0 ? 6 : 4] : d > 9.6 ? P[0] : M.v[clamp(Math.floor(.4 + (j + 34) / 34 * 2.6 + (1 - d / 10) * 1.1 + (bayer(i + 20, j + 40) - .5) * .4), 0, 3)]); } for (let k = 0; k < 4; k++) taille(s, r, lit > 0 ? x - 17 - k : W - x - 19 - k, y + 1 + k * 6, 36 + k * 5, 7, P, lit); // porte et marches
      for (const d of [-1, 1]) { s.rect(S(x + d * 7) - 1, y - 11, 3, 11, P[0]); s.disc(S(x + d * 7), y - 13, 2.4, P[0]); } veine(40, y + 6, B - top - 50, 1.5, M.v, .5); for (let k = 0; k < 5; k++) s.rect(S(34 + k * 11), top - 5 - (k & 1) * 3, 4, 6 + (k & 1) * 3, P[k & 1 ? 5 : 3]); }
    return s;
  }
  /* la passerelle : dalles bombées, rigole de métal, parapet rompu ; au bas, le vide */
  function sol(M) {
    const W = 384, H = 66, s = new Surf(W, H), r = rng(33), P = M.sol, o = 20;
    for (const [a, b] of [[8, 66], [104, 148], [206, 296], [330, 372]]) { taille(s, r, a, o + 1, b - a, 5, M.pont, 1); for (let x = a + 2; x < b - 4; x += 8) { const h = r() < .2 ? 4 : 11, w = (x - a) % 32 < 8 ? 6 : 3; taille(s, r, x, o + 1 - h, w, h + 1, M.pont, 1); } if (b - a < 60) taille(s, r, a, o - 14, b - a, 5, M.pont, 1); } // parapet, ses manques
    let y = 5; for (const [k, h] of [6, 7, 9, 8].entries()) { const L = 21 + k * 7, d = (k * 13) % 19; for (let x = d; x < W + d - 4;) { let w = L * (.75 + r() * .5) | 0; if (W + d - x - w < L * .6) w = W + d - x; const g = r(), c = r() * 60; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let q = 2 + g * 1.1 + (k === 1 || k === 2 ? .7 : 0) - j / h * .8 + (noise((x + i) * .16 + c, j * .5 + k) - .5) * 1.7; if (j === 0) q = noise((x + i) * .3, k) > .4 ? 6 : 5; if (j === h - 1 || i === w - 1) q = 0; else if (i === 0) q += .9; s.set(x + i, o + y + j, P[clamp(Math.floor(q), 0, 6)]); } if (g > .84) { let X = x + 2, Y = y + 2; for (let i = 0; i < w - 4; i++) { X++; Y += (r() - .45) * .9; if (Y > y + h - 2) break; s.set(X, o + Y, M.v[i % 5 ? 1 : 2]); } } x += w; } y += h; }
    for (let x = 0; x < W; x++) { s.set(x, o + y, P[7]); s.set(x, o + y + 1, P[5]); for (let j = 2; j < 5; j++) s.set(x, o + y + j, M.v[j === 3 ? (noise(x * .13, 2) > .42 ? 2 : 1) : 0]); s.set(x, o + y + 5, P[4]); for (let j = 6; y + j < 46; j++) s.set(x, o + y + j, P[x % 23 === 0 ? 0 : j < 8 ? 2 : 1]); }
    for (let i = 0; i < 44; i++) { const x = r() * W, a = o + 6 + r() * 28, w = 2 + r() * 3 | 0; s.rect(x, a, w, 1, P[6]); s.rect(x, a + 1, w, 1, P[0]); }
    for (let i = 0; i < 8; i++) { const x = i * W / 8 + r() * 30 | 0; for (const [d, h, c] of [[0, 7, M.v], [3, 5, M.w], [-3, 4, M.v]]) for (let j = 0; j < h; j++) { s.set(x + d, o + 7 - j, c[j > h - 3 ? 3 : 2]); s.set(x + d + 1, o + 7 - j, c[j > h - 3 ? 2 : 0]); } } // pousses de métal
    return s;
  }
  function avant(M) { const W = 430, H = 60, s = new Surf(W, H), r = rng(81), F = M.front, F6 = [F[0], F[0], F[1], F[2], F[2], F[3]]; for (let i = 0; i < 5; i++) { const x = i * W / 5 + r() * 24; for (let k = 0; k < 9; k++) { const X = x + k * 9, Y = H - 4 - Math.sin(k / 8 * Math.PI) * -7 - (i & 1 ? k : 8 - k) * 2.2, w = k & 1 ? 2 : 5; for (let a = 0; a < 40; a++) { const q = a / 40 * TAU, e = k & 1 ? 0 : 1; s.disc(X + Math.cos(q) * 6, Y + Math.sin(q) * w, 1.2, F[Math.sin(q) < -.3 ? 3 : 1 + e]); } } taille(s, r, x + (i & 1 ? 66 : -8), H - 13, 24, 16, F6, i & 1 ? -1 : 1); } return s; } // chaînes tombées
  function lueur(M, { W, H }) { const s = new Surf(W, H, false), c = c32(M.v[1]) & 0xffffff; for (let y = H - 92; y < H - 36; y++) for (let x = 0; x < W; x++) { const v = (y - H + 92) / 56 * (1 - ((x / W - .52) * 1.7) ** 2) + (bayer(x, y) - .5) * .13, q = Math.floor(clamp(v, 0, 1) * 5); if (q > 0) s.px[y * W + x] = ((q * (M.boss ? 20 : 14)) << 24 | c) >>> 0; } return s; } // ce qui monte du fond

  const pieces = {
    fond, filon, aiguilles, sol, avant, lueur, mA: (M) => maillon(M, false), mB: (M) => maillon(M, true), mC: (M) => maillon(M, false, 1), mD: (M) => maillon(M, true, 1), brumeA: (M) => DECOR.fogBand(M, 12), brumeB: (M) => DECOR.fogBand(M, 13, 256, 44, .55),
    a0: (M, o) => eperon(M, 0, 1, o), a1: (M, o) => eperon(M, 0, -1, o), b0: (M, o) => eperon(M, 1, 1, o), b1: (M, o) => eperon(M, 1, -1, o),
    rais: (M, o) => DECOR.rays(o.W, o.H, o.moon[0], o.moon[1], M.shaft, 5.3), flaque: (M, o) => DECOR.pool(o.W, o.H, Math.round(o.W * .52), o.H - 23, o.W * .42, 12, M.shaft, 16),
    vig: (M, o) => DECOR.vignette(o.W, o.H, M.shade, M.boss ? .86 : .74, 1), foot: (M, o) => DECOR.vignette(o.W, o.H, M.shade, .74, 2),
  };
  function compose(c, { W, H, M, moon: [mx, my] }) {
    const up = plus(H), S = W - (M.boss ? -4 : 11), plusf = (x, f) => { const a = x.globalAlpha; x.globalCompositeOperation = 'lighter'; f(a); x.globalAlpha = a; x.globalCompositeOperation = 'source-over'; }, add = (im) => (st, cam, t, oy) => plusf(st.ctx, () => st.ctx.drawImage(im, 0, oy));
    const pouls = (t) => { const p = mod(t * (M.boss ? .75 : .36), 1); return Math.exp(-p * 5) + .7 * Math.exp(-mod(p - .22, 1) * 6); }; // deux coups, comme un cœur
    const veines = (st, cam, t, oy) => { const x = st.ctx, b = Math.min(1, pouls(t)); x.drawImage(c.filon, 0, oy); plusf(x, (a) => { x.globalAlpha = a * (.05 + .45 * b); x.drawImage(c.filon, 0, oy); x.globalAlpha = a * (.32 + .4 * b); x.drawImage(RIG.glow(70, M.v[1], .42), mx - 70, my - 70 + oy); x.drawImage(RIG.glow(34, M.v[2], .5), mx - 34, my - 34 + oy); x.globalAlpha = a * (.6 + .4 * b); x.drawImage(c.rais, 0, oy); }); };
    /* une grosse chaîne qui se balance : le bas est en retard sur le haut */
    const chaine = (k, x0, fin, ph, loin) => (st, cam, t, oy) => { const X = mod(x0 - cam * k, W + 150) - 75; if (X < -30 || X > W + 30) return; for (let i = Math.ceil(fin / 21); i >= 0; i--) { const y = fin - 21 * (Math.ceil(fin / 21) - i) - 26, a = Math.sin(t * .8 + ph - y * .006) * (y + 30) * .035; st.ctx.drawImage(loin ? (i & 1 ? c.mD : c.mC) : i & 1 ? c.mB : c.mA, Math.round(X + a) - 8, y + oy); } };
    const T = [[c.a0, c.a1], [c.b0, c.b1]], bords = (st, cam, t, oy) => { const n0 = Math.floor((cam * .85 - 90) / S), y = H - 164 - up + oy; for (let n = n0; n < n0 + 4; n++) { const x = Math.round(n * S - 52 - cam * .85), g = x + 60 < mx ? 0 : 1, k = mod(n, 2); if (x > W || x < -190) continue; st.ctx.drawImage(T[k][g], x, y); if (k) plusf(st.ctx, (a) => { st.ctx.globalAlpha = a * (.75 + .15 * Math.sin(t * 2.1)); st.ctx.drawImage(RIG.glow(30, M.v[1], .45), x + (g ? 65 : 54) - 30, y + up + 90 - 30); }); } };
    return {
      back: [{ c: c.fond, still: true }, veines, { c: c.brumeA, k: .2, y: H - 84, v: 3 }, chaine(.24, W * .5 + 34, H * .42, 2, 1), { c: c.aiguilles, k: .34, x: -42, y: H - 158 }, add(c.lueur), chaine(.45, W * .5 + 122, H - 78, 0), { c: c.brumeB, k: .5, y: H - 70, v: -5 }, bords, { c: c.sol, k: 1, y: H - 66 }, add(c.flaque)],
      front: [{ c: c.avant, k: 1.45, x: -30, y: H - 24 }], base: M.sol[0],
    };
  }
  RIG.ZONES.puits = { moods: MOODS, parts: pieces, compose: (c, o) => (o.M.boss ? cale(compose(c, o)) : compose(c, o)), astre: (W, up) => [Math.round(W * .56), Math.max(18, Math.round(54 + (up > 0 ? up / .3 * .74 : up / .62 * .7))), 20] };
});
