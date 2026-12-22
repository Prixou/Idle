/* decor-bois.js : le Bois des Crocs, la nuit. Une géométrie, deux humeurs (palette calme / lune de sang).
   Chaque couche : { w, h, px, k (vitesse de parallaxe), y } ; les couches bouclent en x. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Surf, c32, rng, noise, fbm, bayer, foliage, trunk, branch, tuft, clamp, lerp } = RIG, { clouds, fogBand, rays, vignette, pool, plus, cale } = RIG.DECOR;

  const MOODS = {
    calme: {
      sky: ['#090b1e', '#0d122c', '#121b40', '#182956', '#20396c', '#2b5082', '#3d6e98', '#5b93ae', '#86b9c0'],
      moon: ['#fffbe2', '#eef0d6', '#cbdccf', '#9dc0c6'], halo: '#a9d6d6', star: '#cfe6f2',
      cloud: ['#1b2c58', '#27427a', '#3f6799', '#7fb0bf'],
      far: ['#24456c', '#2c5480', '#457a9c'], midfar: ['#142849', '#1a3458', '#2b5478', '#4a7f98'],
      mid: ['#0c172e', '#111f3b', '#1a304f', '#2d5070', '#548494'],
      bark: ['#060a17', '#0b1224', '#141f37', '#22344f', '#38566e', '#62909a'], rim: '#8fc3c4',
      leaf: ['#050e17', '#081b23', '#0e2c33', '#184644', '#2e6e60', '#5fa684'], leafFar: ['#0b1d33', '#10294090'.slice(0, 7), '#17384f', '#24546a', '#3f7f88'],
      grass: ['#07131a', '#0b2026', '#123336', '#1d4d47', '#33735d', '#64a880'],
      path: ['#141a30', '#1e2742', '#2c3957', '#415474', '#6480998'.slice(0, 7), '#93b2b8'],
      front: ['#03050c', '#060a16', '#0a1222', '#12203a'], fog: '#7fb4c0', shaft: '#cfeae0', glow: '#e9ff8a', light: [150, 200, 235], litter: ['#2e6e60', '#184644'], dust: ['#3d5070', '#6b84a0'], shade: '#03040e', mush: ['#0f3a4a', '#1f7f8a', '#5ee0d2', '#d6fff0'], air: ['feuilles', 'lucioles'],
    },
    boss: {
      sky: ['#10051a', '#1a0822', '#2a0e2f', '#41153b', '#5e1d44', '#82294a', '#ab404e', '#d3685a', '#f0a074'],
      moon: ['#fff3d2', '#ffdcae', '#f5b184', '#d9826c'], halo: '#ff9a70', star: '#ffc9b0',
      cloud: ['#3a1238', '#561b42', '#872d4c', '#e08a68'],
      far: ['#4f1a44', '#66234c', '#96405a'], midfar: ['#2c1034', '#3b163e', '#5e254e', '#94475c'],
      mid: ['#1a0a22', '#26102e', '#3a1a3e', '#5d2f50', '#985a66'],
      bark: ['#0b0512', '#140a1c', '#21112a', '#35203c', '#573a52', '#93656c'], rim: '#f09a78',
      leaf: ['#0b0713', '#140e1f', '#20172e', '#322642', '#4e3f58', '#86687a'], leafFar: ['#230d2e', '#2f1238', '#421a44', '#622c52', '#915062'],
      grass: ['#0e0816', '#180f22', '#251831', '#382844', '#56425c', '#8a6c80'],
      path: ['#1c1024', '#2a1932', '#3d2743', '#573b57', '#7d5a6e', '#b58a8c'],
      front: ['#050208', '#0a0510', '#120a1a', '#1f1128'], fog: '#d98a84', shaft: '#ffc9a0', glow: '#ffb45e', light: [255, 150, 108], litter: ['#8a5262', '#452648'], dust: ['#4a3048', '#8a6070'], shade: '#0a0208', mush: ['#3a0f2a', '#8a1f3c', '#ff6a50', '#ffe0b0'], air: ['feuilles', 'braises'],
    },
  };

  function sky(W, H, M, moonX, moonY, R = 17) {
    const s = new Surf(W, H, false), r = rng(11), up = plus(H); const n = M.sky.length, g = R / 17, ho = 104 + up * .74, tr = 31 / ho; // ho : hauteur du dégradé, qui finit à l'horizon
    // anneaux de lumière centrés sur la lune plutôt que bandes plates
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = clamp(y / ho, 0, 1), d = Math.hypot((x - moonX) * .92, y - moonY), t = v * v * .62 + v * .16 + Math.max(0, 1 - d / (80 + R)) ** 1.7 * .54, q = t * n, k = Math.floor(q), f = q - k;
      s.px[y * W + x] = c32(M.sky[clamp(k + (f > .84 + (bayer(x, y) - .5) * tr ? 1 : 0), 0, n - 1)]);
    }
    for (let i = 0; i < 70 + up * .6; i++) { const x = r() * W, y = r() * (66 + up * .5), d = Math.hypot(x - moonX, y - moonY); if (d < R * 2) continue; const b = r(); s.mixAt(Math.floor(x), Math.floor(y), M.star, .3 + b * .5); if (b > .93) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) s.mixAt(Math.floor(x) + a, Math.floor(y) + c, M.star, .22); }
    // lune : disque, terminateur, cratères francs
    for (let y = -R - 7; y <= R + 7; y++) for (let x = -R - 7; x <= R + 7; x++) {
      const d = Math.hypot(x + .5, y + .5); if (d > R) { if (d < R + 1.6) s.mixAt(moonX + x, moonY + y, M.halo, .5); else if (d < R + 6) s.mixAt(moonX + x, moonY + y, M.halo, .16); continue; }
      const u = Math.hypot(x + .5 + 5 * g, y + .5 + 5 * g) / R; let k = u > 1.22 ? 2 : u > .92 ? 1 : 0;
      for (const [ux, uy, ur] of [[4, -6, 4.2], [-6, 3, 3.4], [6, 6, 3], [-3, -9, 2.2], [1, 9, 2], [-10, -4, 1.8], [10, -1, 1.8], [-1, 1, 1.5]]) { const cx = ux * g, cy = uy * g, cr = ur * g, q = Math.hypot(x + .5 - cx, y + .5 - cy); if (q < cr) k = Math.min(3, k + 1); else if (q < cr + 1 && x - cx + y - cy > 0) k = Math.max(0, k - 1); }
      s.set(moonX + x, moonY + y, M.moon[k]);
    }
    return s;
  }
  function pine(s, x, y, h, w, pal, lit) { // sapin : étages décalés, un seul liseré côté lune
    for (let j = 0; j < h; j++) { const t = j / h, st = (t * 5.2) % 1, half = Math.round((t * .7 + st * .36) * w * .5); for (let i = -half; i <= half; i++) s.set(x + i, y - h + j, pal[0]); if (half > 1 && st > .55) s.set(x + (lit < 0 ? -half : half), y - h + j, pal[1]); }
    s.rect(x, y, 1, 3, pal[0]);
  }
  function hills(M) {
    const W = 260, H = 76, s = new Surf(W, H), r = rng(21), P = M.far;
    const crest = (x) => { const u = x / W * 6.283, k = clamp((x - W + 24) / 24, 0, 1); return 17 + Math.sin(u) * 6 + Math.sin(u * 2 + 1) * 3 + lerp(noise(x * .12, 3), noise((x - W) * .12, 3), k) * 4; }; // k : raccord de la boucle
    for (let x = 0; x < W; x++) for (let y = Math.floor(crest(x)); y < H; y++) s.set(x, y, P[2]);
    for (let i = 0; i < 74; i++) { const x = Math.floor(i * W / 74 + r() * 3); pine(s, x, Math.floor(crest(x)) + 4, 6 + r() * 8, 4 + r() * 3, [P[2], P[2]], 1); } // crête hérissée de sapins : jamais de bord plat entre deux troncs
    for (let i = 0; i < 40; i++) { const x = i * W / 40 + r() * 5; pine(s, Math.floor(x), Math.floor(38 + r() * 6), 12 + r() * 12, 8 + r() * 4, [P[1], P[2]], 1); }
    for (let x = 0; x < W; x++) for (let y = 38; y < H; y++) s.set(x, y, P[1]);
    for (let i = 0; i < 30; i++) { const x = i * W / 30 + r() * 6; pine(s, Math.floor(x), Math.floor(52 + r() * 8), 16 + r() * 16, 10 + r() * 5, [P[0], P[1]], 1); }
    for (let x = 0; x < W; x++) for (let y = 54; y < H; y++) s.set(x, y, P[0]);
    for (let y = 34; y < H; y++) for (let x = 0; x < W; x++) if (s.get(x, y)) { const v = (y - 34) / 42; s.mixAt(x, y, M.fog, Math.floor((v + (bayer(x, y) - .5) * .12) * 5) / 5 * .42); }
    return s;
  }
  /* gap : [x0, x1] en coordonnées de couche, laissé libre (la lune s'y montre) */
  const clear = (x, g) => g && x > g[0] && x < g[1];
  /* up : hauteur en plus. Les troncs montent, des branches feuillues les habillent, la frondaison reste tout en haut. */
  function farTrees(M, gap, up) {
    const W = 290, H = 122 + up, s = new Surf(W, H), r = rng(33), q2 = rng(34), P = M.midfar, haut = [P[0], P[0], P[1], P[1], P[2]];
    for (let i = 0; i < 15; i++) {
      const x = i * W / 15 + r() * 9, w = 2.5 + r() * 3.5, k = r(), a = r(), l = r(), q = r(); if (clear(x, gap)) continue;
      trunk(s, r, x, 0, H, w, w + 2.5, [P[0], P[0], P[1]], { lean: (a - .5) * 8, wob: 1.6, flare: .5, rim: k < .8 ? P[2] : null, lit: i & 1 ? 1 : -1 });
      if (l < .8) branch(s, r, x, up + 26 + q * 40, k < .5 ? -2.6 : -.5, 12 + a * 12, 1, [P[0], P[1]], { fork: .4, droop: .02 });
      for (let y = up + 6 - q2() * 20, d = k < .5 ? 1 : -1; y > 14; y -= 24 + q2() * 26, d = -d) branch(s, q2, x, y, d < 0 ? -2.5 : -.6, 12 + q2() * 12, 1, [P[0], P[1]], { fork: .3, droop: .02, leaf: (X, Y) => { if (!clear(X, gap)) foliage(s, q2, X, Y, 7 + q2() * 6, 4 + q2() * 3, haut, { lx: .1, ly: .8, bias: -.05 }); } });
    }
    for (let i = 0; i < 20; i++) { const x = i * W / 20 + r() * 8, y = r() * 10, a = 13 + r() * 9, b = 6 + r() * 6; if (!clear(x, gap)) foliage(s, r, x, y, a, b, haut, { lx: .1, ly: .8, bias: -.05 }); }
    for (let i = 0; i < 22; i++) foliage(s, r, i * W / 22 + r() * 8, up + 106 + r() * 9, 11 + r() * 8, 6 + r() * 6, [P[0], P[0], P[1], P[2], P[3]], { lx: 0, ly: -.9, bias: -.04 });
    return s;
  }
  function midTrees(M, gap, up) {
    const W = 330, H = 128 + up, s = new Surf(W, H), r = rng(58), q2 = rng(59), P = M.mid;
    for (let i = 0; i < 7; i++) {
      const x = i * W / 7 + r() * 16 - 4, w = 6 + r() * 5, lit = i & 1 ? 1 : -1, l = r(); if (clear(x, gap)) continue;
      trunk(s, r, x, 0, H, w, w + 5, [P[0], P[0], P[1], P[1], P[2]], { lean: (l - .5) * 14, wob: 3, rim: P[3], lit });
      for (let k = 0; k < 2; k++) branch(s, r, x + (r() - .5) * 3, up + 18 + r() * 44, r() < .5 ? -2.7 : -.4, 16 + r() * 14, 1.8, [P[0], P[1], P[2]], { fork: .4, leaf: (lx, ly, q) => { if (q > .9 && !clear(lx, gap)) foliage(s, r, lx, ly, 6 + r() * 4, 4 + r() * 2, M.leafFar, { bias: -.06 }); } });
      for (let y = up + 4 - q2() * 22, d = lit; y > 16; y -= 26 + q2() * 26, d = -d) branch(s, q2, x + d * 2, y, d < 0 ? -2.6 : -.5, 16 + q2() * 14, 2, [P[0], P[1], P[2]], { fork: .34, leaf: (X, Y, w) => { if (!clear(X, gap)) foliage(s, q2, X, Y, (w > 1.5 ? 11 : 7) + q2() * 5, (w > 1.5 ? 6 : 4) + q2() * 3, M.leafFar, { lx: .1, ly: .8, bias: -.1 }); } });
    }
    for (let i = 0; i < 14; i++) { const x = i * W / 14 + r() * 12, y = -1 + r() * 7, a = 15 + r() * 10, b = 7 + r() * 6; if (!clear(x, gap)) foliage(s, r, x, y, a, b, M.leafFar, { lx: .1, ly: .8, bias: -.14 }); }
    for (let i = 0; i < 20; i++) foliage(s, r, i * W / 20 + r() * 10, up + 119 + r() * 7, 12 + r() * 8, 7 + r() * 6, M.leafFar, { lx: 0, ly: -1, bias: -.02 });
    return s;
  }

  /* arbre maître : gros tronc noueux, racines, mousse, lierre ; hors boucle, posé là où la scène le veut */
  function bigTree(M, seed, w, lit, up, moon) {
    const W = 190, H = 150 + up, s = new Surf(W, H, false), r = rng(seed), q2 = rng(seed + 50), P = M.bark, cx = 95;
    const bouquet = (g, k) => (x, y, q) => foliage(s, g, x, y, (q > 2 ? 11 + g() * 5 : 7 + g() * 3) * k, (q > 2 ? 6 + g() * 3 : 4 + g() * 2) * k, M.leaf, { lx: lit * .8, ly: -.5, bias: -.12 });
    for (let y = up - 14, d = lit; y > 20; y -= 34 + q2() * 16, d = -d) { const pres = d === lit && Math.abs(y - 26 - moon[1]) < moon[2] + 24; branch(s, q2, cx + d * w * .3, y, d < 0 ? -2.75 : -.4, pres ? 17 : 34 + q2() * 18, pres ? 2.6 : 3.6, P.slice(0, 5), { fork: .2, droop: .012, leaf: bouquet(q2, pres ? .8 : 1.15) }); } // branches hautes, courtes devant la lune
    for (let k = 0; k < 3; k++) branch(s, r, cx + (k - 1) * w * .22, up + 26 + r() * 26, k === 1 ? -1.9 : k ? -.5 : -2.7, 28 + r() * 14, 3.6, P.slice(0, 5), { fork: .16, droop: .015, leaf: bouquet(r, 1) });
    const e = trunk(s, r, cx, 0, up + 128, w * .82, w * 1.12, P, { lean: (r() - .5) * 8, wob: 3.4, flare: 1.25, rim: M.rim, lit });
    for (let k = 0; k < 7; k++) { const a = Math.PI * (.08 + .84 * k / 6), x0 = cx + Math.cos(a) * w * .5, l = w * (.7 + r() * .5); let x = x0, y = up + 122; const d = Math.cos(a); for (let i = 0; i < l; i++) { const t = i / l, q = Math.max(1, (1 - t) * w * .14); for (let j = -q; j < q; j++) s.set(x, y + j, P[clamp(Math.floor((.5 - j / q * .42) * 5), 0, 5)]); x += d * 1.5; y += .18 + (1 - Math.abs(d)) * .9 * (r() < .6 ? 1 : 0); } } // racines
    { const hx = cx - lit * w * .06, hy = up + 66 + r() * 12; for (let y = -8; y <= 8; y++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x / 4.6, y / 7.6); if (d < .72) s.set(hx + x, hy + y, P[0]); else if (d < 1) s.set(hx + x, hy + y, (x * lit < 0 || y > 2) ? P[4] : P[1]); } } // creux
    for (const [a, b, y] of e) if (y > up + 60 && noise(3, y * .12) > .42) { const n = 1 + noise(8, y * .3) * w * .3; for (let i = 0; i < n; i++) { const X = lit < 0 ? a + i : b - 1 - i; if (noise(X * .5, y * .5) > .38) s.set(X, y, M.leaf[clamp(4 - Math.floor(i / n * 3.4), 1, 4)]); } } // mousse
    for (let k = 0; k < 3; k++) { let x = cx + (r() - .5) * w * .9; const l = up + 22 + r() * 26; for (let y = up + 8; y < l; y++) { x += (r() - .5) * .8; s.set(x, y, M.leaf[2]); if (r() < .34) { const d = r() < .5 ? -1 : 1; s.set(x + d, y, M.leaf[4]); s.set(x + d, y + 1, M.leaf[3]); } } } // lierre
    return s;
  }

  function ground(M) {
    const W = 360, H = 46, s = new Surf(W, H), r = rng(77), G = M.grass, T = M.path;
    for (let y = 3; y < H; y++) for (let x = 0; x < W; x++) {
      if (y < 7 + (noise(x * .16, 40) - .5) * 5) continue; const u = x / W * 6.283, top = 12.5 + Math.sin(u * 2) * 1.4 + noise(x * .3, 1) * 1.6, bot = 30 + Math.sin(u + 2) * 2 + noise(x * .25, 9) * 3;
      const n = fbm(x * .11, y * .34), v = n + (noise(x * .6, y * .9) - .5) * .3;
      if (y > top && y < bot) { const m = 1 - Math.abs((y - top) / (bot - top) - .42) * 1.5; s.set(x, y, T[clamp(Math.floor((v * .7 + m * .34) * 4.6), 0, 4)]); }
      else s.set(x, y, G[clamp(Math.floor((v * .8 + (y < top ? .12 : -.02)) * 4), 0, 4)]);
    }
    for (let i = 0; i < 26; i++) { const x = r() * W; foliage(s, r, x, 7 + r() * 3, 7 + r() * 8, 3 + r() * 3, M.leaf.slice(0, 5), { ly: -1, lx: 0, bias: -.05 }); } // buissons au bord
    for (let x = 0; x < W; x += 3) tuft(s, r, x + r() * 3, 10, 4 + r() * 5, 3, G.slice(0, 5));
    // pierres du sentier : dessus clair, ombre dessous
    for (let i = 0; i < 46; i++) { const x = Math.floor(r() * W), y = Math.floor(15 + r() * 15), w = 2 + (r() * 4 | 0); s.rect(x, y, w, 1, T[4]); s.set(x + (w >> 1) - 1, y, T[5]); s.rect(x, y + 1, w, 1, T[1]); if (w > 3) { s.rect(x + 1, y - 1, w - 2, 1, T[4]); } }
    // bord du sentier et touffes
    for (let x = 0; x < W; x += 2) { const u = x / W * 6.283, top = 12.5 + Math.sin(u * 2) * 1.4; if (r() < .8) tuft(s, r, x, top + 2, 4 + r() * 4, 3, G.slice(1, 6)); }
    for (let x = 0; x < W; x += 2) { const u = x / W * 6.283, bot = 30 + Math.sin(u + 2) * 2; if (r() < .85) tuft(s, r, x, bot + 3 + r() * 2, 4 + r() * 5, 4, G.slice(0, 5)); }
    for (let i = 0; i < 120; i++) tuft(s, r, r() * W, 36 + r() * 9, 4 + r() * 4, 3, G.slice(0, 4));
    // os et crocs : la tanière n'est pas loin
    for (const [x, y, f] of [[128, 21, 0], [236, 29, 1], [318, 22, 0]]) { const K = ['aa....aa', 'aaaaaaab', '.bbbbbb.', 'bb....bb']; K.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') s.set(x + i, y + (f ? (i >> 2) - j + 2 : j - (i >> 2)), ch === 'a' ? '#b4bfc6' : '#64748a'); })); }
    { const x = 184, y = 26; const K = ['..aaaa..', '.aaaaab.', 'aakaakab', 'aakaakab', '.aababb.', '..abab..']; K.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') s.set(x + i, y + j - 4, ch === 'a' ? '#cdd4d2' : ch === 'b' ? '#7f8c9c' : '#10162a'); })); }
    for (let i = 0; i < 9; i++) mush(s, 18 + i * 40 + r() * 20, 12 + (i % 3 === 0 ? 21 : 0) + r() * 2, M.mush, r);
    return s;
  }
  function mush(s, x, y, P, r) { // champignons luisants : chapeau, pied, point de lumière
    for (const [dx, dy, w] of [[0, 0, 5], [7, 2, 3], [-5, 1, 3]]) { const X = Math.floor(x + dx), Y = Math.floor(y + dy), m = w >> 1; if (w === 3 && r() < .3) continue; s.rect(X + m, Y, 1, w > 3 ? 4 : 2, P[1]); s.set(X + m, Y + 1, P[2]); s.rect(X, Y - 1, w, 1, P[1]); s.rect(X + 1, Y - 2, w - 2, 1, P[2]); s.set(X + 1, Y - 2, P[3]); if (w > 3) { s.rect(X, Y - 1, w - 1, 1, P[2]); s.set(X + w - 1, Y, P[0]); s.set(X, Y, P[0]); } }
  }

  /* premier plan : fougères et rameaux presque noirs qui encadrent la scène */
  function fern(s, r, x, y, len, a, P, k = 1) {
    let px = x, py = y; const n = Math.round(len); for (let i = 0; i < n; i++) { const t = i / n; a += .032 * k; px += Math.cos(a); py += Math.sin(a); s.set(px, py, P[2]); const l = Math.sin(t * 2.6 + .3) * len * .24 * (1 - t * .3); if (i % 2 === 0) for (const d of [-1, 1]) { const b = a + d * 1.05; for (let j = 1; j < l; j++) s.set(px + Math.cos(b) * j, py + Math.sin(b) * j + j * j * .02, d * k < 0 ? P[3] : P[1]); } }
  }
  function front(M) {
    const W = 420, H = 60, s = new Surf(W, H), r = rng(91), P = M.front;
    for (let i = 0; i < 5; i++) { const x = i * W / 5 + r() * 16, n = 5; for (let k = 0; k < n; k++) fern(s, r, x + k * 2, H + 3, 22 + r() * 18, -1.57 + (k - (n - 1) / 2) * .42 + (r() - .5) * .2, P, k < n / 2 ? -1 : 1); }
    for (let i = 0; i < 120; i++) tuft(s, r, r() * W, H + 1, 7 + r() * 9, 4, P);
    return s;
  }
  function canopy(M, seed, flip) { // feuillage d'un coin haut : masses, rameaux, lierre pendant
    const W = 130, H = 84, s = new Surf(W, H, false), r = rng(seed), P = M.bark, L = M.leaf;
    branch(s, r, -2, 12, .16, 60, 3, P.slice(0, 5), { fork: .12, droop: .002 });
    for (let i = 0; i < 7; i++) { const x = r() * 70, l = 16 + r() * 26 - x * .16; let X = x; for (let y = 4; y < l; y++) { X += (r() - .5) * .6; s.set(X, y, L[1]); if (r() < .4) { const d = r() < .5 ? -1 : 1; s.set(X + d, y, L[3]); s.set(X + d, y + 1, L[2]); } } }
    for (const [x, y, a, b] of [[0, 2, 26, 15], [24, 0, 22, 12], [48, -2, 20, 9], [70, -4, 16, 7], [6, 16, 16, 9], [30, 12, 12, 6], [52, 9, 9, 4], [84, -5, 11, 5]]) foliage(s, r, x + r() * 4, y + r() * 3, a, b, L, { lx: .85, ly: .5, bias: -.24 + (x > 40 ? .08 : 0), sub: 1.1 });
    if (flip) { const f = new Surf(W, H, false); f.blit(s, 0, 0, true); return f; } return s;
  }


  /* le décor d'un écran, pièce par pièce (chaque pièce est une tâche d'arrière-plan). o = { W, H, moon: [x, y, r] } */
  const gap = (o, a, b) => [o.moon[0] - o.moon[2] - 7 + a, o.moon[0] + o.moon[2] + 8 + b];
  const PARTS = {
    sky: (M, o) => sky(o.W, o.H, M, ...o.moon), clouds, hills, fogA: (M) => fogBand(M, 3), far: (M, o) => farTrees(M, gap(o, 14, 14), plus(o.H)), fogB: (M) => fogBand(M, 1), mid: (M, o) => midTrees(M, gap(o, 20, 28), plus(o.H)), fogC: (M) => fogBand(M, 2, 256, 46, .62),
    ground, front, treeA: (M, o) => bigTree(M, 4, 26, 1, plus(o.H), o.moon), treeB: (M, o) => bigTree(M, 4, 26, -1, plus(o.H), o.moon), treeC: (M, o) => bigTree(M, 9, 22, 1, plus(o.H), o.moon), treeD: (M, o) => bigTree(M, 9, 22, -1, plus(o.H), o.moon), canA: (M) => canopy(M, 3, false), canB: (M) => canopy(M, 8, true),
    rayA: (M, o) => rays(o.W, o.H, o.moon[0], o.moon[1], M.shaft, 2.3), rayB: (M, o) => rays(o.W, o.H, o.moon[0], o.moon[1], M.shaft, 7.9), vig: (M, o) => vignette(o.W, o.H, M.shade, .72, 1), foot: (M, o) => vignette(o.W, o.H, M.shade, .72, 2), pool: (M, o) => pool(o.W, o.H, Math.round(o.W * .52), o.H - 23, o.W * .4, 13, M.shaft, M === MOODS.boss ? 15 : 19),
  };

  /* l'ordre des couches. Une couche = { c: pièce, k: vitesse de parallaxe, x, y, v: dérive en px/s, still: ignore la
     secousse } ou une fonction (st, cam, t, dy). back : derrière les personnages ; front : devant eux */
  function compose(c, { W, H, M, moon }) {
    const dy = H - 150, up = plus(H), S = W - 11, red = M === MOODS.boss, trees = [[c.treeA, c.treeB], [c.treeC, c.treeD]];
    const rays = (st, cam, t) => { const x = st.ctx, a = x.globalAlpha, q = .45 * Math.sin(t * .5); x.globalCompositeOperation = 'lighter'; x.globalAlpha = a * (.55 + q); x.drawImage(c.rayA, 0, 0); x.globalAlpha = a * (.55 - q); x.drawImage(c.rayB, 0, 0); x.globalAlpha = a; x.globalCompositeOperation = 'source-over'; };
    const eyes = (st, cam, t, oy) => { const x = st.ctx; for (let i = 0; i < 4; i++) { const X = Math.round(((i * 57.5 + 17 * (i % 3) - cam * .3) % 230 + 230) % 230 - 14), y = H - 64 + (i * 7) % 11 + oy, b = (t * .22 + i * .37) % 1; if (b > .62 || (b > .3 && b < .315)) continue; x.fillStyle = red ? '#ff5a48' : '#ffd35c'; x.fillRect(X, y, 2, 1); x.fillRect(X + 5, y, 2, 1); x.fillStyle = '#fff6d8'; x.fillRect(X + 1, y, 1, 1); x.fillRect(X + 5, y, 1, 1); } };
    const big = (st, cam, t, oy) => { const n0 = Math.floor((cam * .85 - 90) / S); for (let n = n0; n < n0 + 4; n++) { const x = Math.round(n * S - 52 - cam * .85); if (x > W + 35 || x < -190) continue; st.ctx.drawImage(trees[((n % 2) + 2) % 2][x + 60 < moon[0] ? 0 : 1], x - 35, H - 164 - up + oy); } };
    const pool = (st, cam, t, oy) => { const x = st.ctx; x.globalCompositeOperation = 'lighter'; x.drawImage(c.pool, 0, oy); x.globalCompositeOperation = 'source-over'; };
    const canopy = (st, cam, t, oy) => { const n0 = Math.floor((cam * .85 - 140) / S); for (let n = n0; n < n0 + 4; n++) { const x = n * S - 52 - cam * .85; st.ctx.drawImage(c.canA, Math.round(x + 30), -8 + oy); st.ctx.drawImage(c.canB, Math.round(x - 43), -10 + oy); } };
    return {
      back: [{ c: c.sky, still: true }, { c: c.clouds, x: 20, y: 8, v: -2.2, still: true }, { c: c.hills, k: .06, y: 46 + dy }, { c: c.fogA, k: .1, x: 30, y: 76 + dy, v: 3 }, { c: c.far, k: .16, x: -14, y: -6 + dy - up }, rays, eyes, { c: c.fogB, k: .24, y: 74 + dy, v: -4.4 },
        { c: c.mid, k: .34, x: -24, y: -8 + dy - up }, { c: c.fogC, k: .5, x: 60, y: 78 + dy, v: 6.5 }, big, { c: c.ground, k: 1, x: -20, y: 104 + dy }, pool],
      front: [canopy, { c: c.front, k: 1.45, x: -10, y: H - 33 }], base: M.grass[0],
    };
  }
  RIG.ZONES.bois = { moods: MOODS, parts: PARTS, compose: (c, o) => (o.M === MOODS.boss ? cale(compose(c, o)) : compose(c, o)), astre: (W, up, boss) => (boss ? [Math.round(W * .665), 47 + up, 25] : [Math.round(W * .535), 43 + up, 18]) };
});
