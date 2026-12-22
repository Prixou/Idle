/* decor.js : ce que tous les décors partagent : brumes, rayons, ombres, bords assombris. ZONES : les lieux où l'on se bat.
   Une zone = un nom, deux humeurs (calme pour la chasse, boss), ses peintres, leur ordre (voir docs/DESSIN.md). */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Surf, c32, rng, noise, fbm, bayer, clamp, lerp } = RIG;

  function fogBand(M, seed, W = 256, H = 40, a = .5) { // brume en trois paliers francs
    const s = new Surf(W, H), c = c32(M.fog) & 0xffffff; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x / W * 6.283, n = fbm(3 + Math.cos(u) * 2.6 + seed, 3 + Math.sin(u) * 2.6 + y * .085), e = Math.sin(y / H * Math.PI), v = (n * 1.5 - .42) * e; const q = v > .5 ? 3 : v > .36 ? 2 : v > .22 ? 1 : 0; if (q) s.px[y * W + x] = ((q * a * 58) << 24 | c) >>> 0; }
    return s;
  }
  function shaft(M, w0, w1, h, skew) { // rayon de lune en bandes
    const W = Math.ceil(Math.max(w0, w1) + Math.abs(skew)) + 4, s = new Surf(W, h, false), c = c32(M.shaft) & 0xffffff; for (let y = 0; y < h; y++) { const t = y / h, x0 = (skew < 0 ? -skew : 0) + skew * t, w = lerp(w0, w1, t); for (let x = 0; x < w; x++) { const u = x / w, e = Math.min(u, 1 - u) * 2, v = (e * 1.2 + (noise(u * 7, 4) - .5) * .8) * (1 - t * .75); const q = v > .7 ? 3 : v > .4 ? 2 : v > .14 ? 1 : 0; if (q) s.px[y * W + Math.floor(x0 + x)] = ((q * 11) << 24 | c) >>> 0; } } return s;
  }
  function rays(W, H, mx, my, col, seed) { const s = new Surf(W, H, false), c = c32(col) & 0xffffff; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = x - mx, dy = y - my, d = Math.hypot(dx, dy); if (d < 21) continue; const a = Math.atan2(dy, dx), n = noise(a * 5.2 + seed, seed) * .62 + noise(a * 13 + seed * 3, 7) * .38, v = (n - .5) * 2.7 * Math.min(1, (d - 21) / 26) * Math.max(0, 1 - d / 150) * clamp(.5 + dy / 70, 0, 1); const q = v > .46 ? 3 : v > .26 ? 2 : v > .1 ? 1 : 0; if (q) s.px[y * W + x] = ((q * 12) << 24 | c) >>> 0; } return s; }
  function vignette(W, H, col, a, m = 3) { const s = new Surf(W, H, false), c = c32(col) & 0xffffff; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = Math.abs(x / W - .5) * 2, v = y / H, d = Math.max(m & 1 ? u ** 6 * .85 : 0, !(m & 2) ? 0 : v > .8 ? (v - .8) * 3.4 * (.4 + u * .6) : 0, !(m & 2) ? 0 : v < .16 ? (.16 - v) * 3.6 : 0) + (m & 1 ? u ** 4 * Math.abs(v - .5) * .8 : 0), q = Math.floor(clamp(d, 0, 1) * 12) / 12; if (q > 0) s.px[y * W + x] = ((q * a * 255) << 24 | c) >>> 0; } return s; }
  function blobShadow(w, h) { const s = new Surf(w, h, false); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot((x + .5 - w / 2) / (w / 2), (y + .5 - h / 2) / (h / 2)); if (d < 1) s.px[y * w + x] = ((d < .66 ? 215 : 130) << 24 | 0x120604) >>> 0; } return s; }
  function pool(W, H, cx, cy, rx, ry, col, a) { const s = new Surf(W, H, false), c = c32(col) & 0xffffff; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot((x - cx) / rx, (y - cy) / ry) + (noise(x * .22, y * .5) - .5) * .34, q = d < .42 ? 3 : d < .74 ? 2 : d < 1.04 ? 1 : 0; if (q) s.px[y * W + x] = ((q * a) << 24 | c) >>> 0; } return s; }
  function clouds(M) { // nuages en bancs, liseré clair côté lune
    const W = 300, s = new Surf(W, 60), r = rng(5);
    for (const [cx, cy, w, h] of [[40, 20, 46, 5], [66, 24, 30, 4], [150, 40, 56, 6], [188, 36, 30, 5], [250, 14, 40, 4]]) for (let i = 0; i < 20; i++) { const u = (r() - .5) * 2, x = cx + u * w, y = cy + (r() - .6) * h * (1 - u * u), q = 2 + (1 - u * u) * h * .9 * (.5 + r() * .7); for (let yy = -q; yy <= q; yy++) for (let xx = -q * 2.6; xx <= q * 2.6; xx++) if ((xx / 2.6) ** 2 + yy * yy <= q * q && yy < q * .55) { const X = Math.floor(x + xx), Y = Math.floor(y + yy); s.set(X, Y, M.cloud[yy < -q * .45 ? 2 : yy < q * .1 ? 1 : 0]); } }
    for (let y = 1; y < 60; y++) for (let x = 0; x < W; x++) if (s.get(x, y) && !s.get(x, y - 1) && noise(x * .2, y) > .35) s.set(x, y, M.cloud[3]);
    for (let i = 0; i < s.px.length; i++) if (s.px[i]) s.px[i] = (s.px[i] & 0xffffff | 0xb8000000) >>> 0;
    return s;
  }

  const plus = (H) => Math.max(0, H - 150); // ce qu'un écran haut (boss, récit) montre au-dessus d'un décor de base de 150 px

  /* un bloc équarri : arêtes prises par la lumière, traces de ciseau. P : 8 tons, les deux derniers pour les arêtes ;
     lit : +1 lumière à droite, -1 à gauche */
  function taille(s, r, x, y, w, h, P, lit) {
    const n = P.length - 2, sd = r() * 99; x = Math.round(x); y = Math.round(y); w = Math.max(3, Math.round(w)); h = Math.max(3, Math.round(h)); const soleil = lit > 0 ? x + w - 1 : x, ombre = lit > 0 ? x : x + w - 1;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const ds = lit > 0 ? w - 1 - i : i; s.set(x + i, y + j, P[clamp(Math.floor((.3 + (.5 - ds / w) * .4 - j / h * .16 + Math.max(0, .36 - ds * .09) + Math.max(0, .26 - j * .09) + (noise((x + i) * .17 + sd, (y + j) * .4) - .5) * .56 + (bayer(x + i, y + j) - .5) * .1) * n), 0, n - 1)]); }
    for (let k = w * h / 80; k > 0; k--) { const a = x + 2 + r() * (w - 6), b = y + 4 + r() * (h - 6); s.line(a, b, a + 2, b - 2, P[0]); s.line(a + 1, b, a + 3, b - 2, P[4]); }
    for (let i = 0; i < w; i++) { s.set(x + i, y + h - 1, P[0]); s.set(x + i, y, P[noise((x + i) * .3, sd) > .32 ? n : n - 1]); } for (let j = 0; j < h; j++) { s.set(ombre, y + j, P[0]); s.set(soleil, y + j, P[noise(sd, (y + j) * .5) > .55 ? n + 1 : n]); } s.set(soleil, y, P[n + 1]);
  }
  /* une pièce de bois entre deux points : arête claire du côté de la lumière. P : 5 tons */
  function poutre(s, x0, y0, x1, y1, w, P, lit) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)), nx = -(y1 - y0) / n, ny = (x1 - x0) / n, f = nx * lit - ny > 0 ? 1 : -1; for (let i = 0; i <= n; i++) for (let k = 0; k < w; k += .5) { const q = k / w; s.set(lerp(x0, x1, i / n) + nx * (k - w / 2) * f, lerp(y0, y1, i / n) + ny * (k - w / 2) * f, P[q > .8 ? 4 : q > .5 ? 3 : q > .2 && noise(i * .3, k) > .3 ? 2 : 1]); } }
  /* petit motif dessiné à la main : une lettre = une couleur */
  function motif(s, rows, x, y, key, flip) { for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const c = key[rows[j][i]]; if (c) s.set(x + (flip ? rows[j].length - 1 - i : i), y + j, c); } }
  /* un polygone plein. c : une couleur, ou (x, y, u) => couleur, avec u de 0 (bord gauche) à 1 (bord droit) */
  function plein(s, pts, c) { let a = 1e9, b = -1e9; for (const p of pts) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); } for (let y = Math.floor(a); y <= b; y++) { const X = []; for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length], q = y + .5; if (y0 <= q !== y1 <= q) X.push(x0 + (q - y0) / (y1 - y0) * (x1 - x0)); } X.sort((p, q) => p - q); for (let i = 0; i + 1 < X.length; i += 2) { const d = Math.round(X[i]), e = Math.round(X[i + 1]); for (let x = d; x < e; x++) { const k = typeof c === 'function' ? c(x, y, (x - d + .5) / (e - d)) : c; if (k) s.set(x, y, k); } } } return s; }

  /* contre un boss la caméra ne bouge pas, mais elle peut être n'importe où : on cale tout le décor sur l'instant où il
     apparaît. L'image est alors toujours celle qu'on a composée pour cam = 0 (astre dégagé, montants aux bords) */
  function cale(m) {
    let c0 = 0, avant = 1e9; const rel = (cam, t) => { if (t < avant || t > avant + 1) c0 = cam; avant = t; return cam - c0; };
    const f = (l) => (typeof l === 'function' ? (st, cam, t, dy) => l(st, rel(cam, t), t, dy) : (st, cam, t, dy) => st.tile(l.c, (l.x || 0) - rel(cam, t) * (l.k || 0) + (l.v ? t * l.v : 0), (l.y || 0) + (l.still ? 0 : dy)));
    return Object.assign({}, m, { back: m.back.map(f), front: m.front.map(f) });
  }

  RIG.ZONES = {};
  RIG.JOBS.zone = (zone, part, mood, o) => { const Z = RIG.ZONES[zone]; return Z.parts[part](Z.moods[mood], o); };
  RIG.DECOR = { fogBand, shaft, rays, vignette, blobShadow, pool, clouds, plus, taille, poutre, motif, plein, cale };
});
