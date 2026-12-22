/* decor.js : ce que tous les décors partagent : brumes, rayons, ombres, bords assombris. ZONES : les lieux où l'on se bat.
   Une zone = un nom, deux humeurs (calme pour la chasse, boss), ses peintres, leur ordre (voir docs/DESSIN.md). */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Surf, c32, rng, noise, fbm, clamp, lerp } = RIG;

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

  RIG.ZONES = {};
  RIG.JOBS.zone = (zone, part, mood, o) => { const Z = RIG.ZONES[zone]; return Z.parts[part](Z.moods[mood], o); };
  RIG.DECOR = { fogBand, shaft, rays, vignette, blobShadow, pool, clouds };
});
