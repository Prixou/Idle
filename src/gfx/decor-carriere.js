/* decor-carriere.js : la Carrière abandonnée, au soir. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { noise, fbm, bayer, rng, clamp, lerp, Surf, tuft, c32, DECOR } = RIG;

  const SOIR = {
    sky: ['#15132f', '#211a45', '#34245a', '#502e68', '#773c6e', '#a64f6c', '#d06a64', '#ee9162', '#fcbd72', '#ffe29a'], sun: ['#fffce6', '#fff0b8', '#ffd98c'], cloud: ['#4a2c60', '#7d4470', '#c96f6c', '#ffc38a'],
    far: ['#7d466e', '#e59874', '#573462', '#b8686c', '#48295a'], near: ['#120e26', '#1c1534', '#2a1f42', '#3c2c50', '#54405c', '#745762', '#c98f70', '#ffd49a'], mid: ['#20173a', '#2a1e48', '#382852', '#4a345c', '#614462', '#83596a', '#dd8f70', '#ffcf94'],
    path: ['#33253f', '#49344c', '#664a54', '#8a665c', '#b88d6c', '#ecc48c'], grass: ['#2a1f3a', '#46323f', '#725040', '#b0823f', '#eec468'], wood: ['#1a1026', '#38222f', '#694238', '#a8703f', '#f0b070'], front: ['#080614', '#0e0a1e', '#17112c', '#241a3c'],
    fog: '#f0a47c', shaft: '#ffd9a0', glow: '#ffcf7a', light: [255, 190, 120], litter: ['#b0823f', '#5a3f3c'], dust: ['#664a54', '#b88d6c'], shade: '#0a0616',
  };
  function ciel(M, { W, H, moon: [sx, sy, R] }) {
    const s = new Surf(W, H, false), n = M.sky.length, r = rng(5); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot((x - sx) * .72, (y - sy) * 1.15), q = (clamp(y / 104, 0, 1) ** 1.3 * .62 + Math.max(0, 1 - d / 104) ** 2 * .46) * n, k = Math.floor(q); s.px[y * W + x] = c32(M.sky[clamp(k + (q - k > .84 + (bayer(x, y) - .5) * .3 ? 1 : 0), 0, n - 1)]); }
    for (let i = 0; i < 34; i++) { const y = r() * 34; s.mixAt(Math.floor(r() * W), Math.floor(y), '#ffe9d8', .7 - y / 60); }
    for (let y = -R - 9; y <= R + 9; y++) for (let x = -R - 9; x <= R + 9; x++) { const d = Math.hypot(x + .5, y + .5); if (d > R) s.mixAt(sx + x, sy + y, M.sun[2], d < R + 1.6 ? .6 : d < R + 5 ? .28 : d < R + 9 ? .14 : 0); else s.set(sx + x, sy + y, M.sun[d < R * .62 ? 0 : d < R * .9 ? 1 : 2]); }
    return s;
  }
  function gradins(M) { // la fosse, au loin : deux rangs de terrasses qui descendent vers le soleil
    const W = 300, H = 90, s = new Surf(W, H), r = rng(8), P = M.far, creux = [104, 118];
    for (const [k, y0, pente, c] of [[0, 46, .42, 0], [1, 66, .5, 2]]) for (let x = 0; x < W;) { const w = Math.min(W - x, 7 + (r() * 15 | 0)), m = x + w / 2 - creux[k], d = Math.min(Math.abs(m), W - Math.abs(m)), y = Math.round(clamp(y0 - Math.max(0, d - 12) * pente + (r() - .5) * 9, 4, 84)); s.rect(x, y, w, H - y, P[c]); s.rect(x, y, w, 1, P[c + 1]); s.rect(m < 0 ? x + w - 1 : x, y, 1, 7, P[c + 1]); for (let j = y + 4; j < H; j += 4 + (r() * 5 | 0)) { const q = r() * w * .5; s.rect(x + q, j, w - q - 1, 1, c ? P[4] : P[2]); } x += w; }
    for (let y = 34; y < H; y++) for (let x = 0; x < W; x++) if (s.get(x, y)) s.mixAt(x, y, M.fog, Math.floor(((y - 34) / 56 + (bayer(x, y) - .5) * .14) * 5) / 5 * .5);
    return s;
  }
  /* un bloc équarri : arêtes prises par le soleil, traces de ciseau. lit : +1 soleil à droite, -1 à gauche */
  function taille(s, r, x, y, w, h, P, lit) {
    const n = P.length - 2, sd = r() * 99; x = Math.round(x); y = Math.round(y); w = Math.max(3, Math.round(w)); h = Math.max(3, Math.round(h)); const soleil = lit > 0 ? x + w - 1 : x, ombre = lit > 0 ? x : x + w - 1;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const ds = lit > 0 ? w - 1 - i : i; s.set(x + i, y + j, P[clamp(Math.floor((.3 + (.5 - ds / w) * .4 - j / h * .16 + Math.max(0, .36 - ds * .09) + Math.max(0, .26 - j * .09) + (noise((x + i) * .17 + sd, (y + j) * .4) - .5) * .56 + (bayer(x + i, y + j) - .5) * .1) * n), 0, n - 1)]); }
    for (let k = w * h / 80; k > 0; k--) { const a = x + 2 + r() * (w - 6), b = y + 4 + r() * (h - 6); s.line(a, b, a + 2, b - 2, P[0]); s.line(a + 1, b, a + 3, b - 2, P[4]); }
    for (let i = 0; i < w; i++) { s.set(x + i, y + h - 1, P[0]); s.set(x + i, y, P[noise((x + i) * .3, sd) > .32 ? n : n - 1]); } for (let j = 0; j < h; j++) { s.set(ombre, y + j, P[0]); s.set(soleil, y + j, P[noise(sd, (y + j) * .5) > .55 ? n + 1 : n]); } s.set(soleil, y, P[n + 1]);
  }
  function poutre(s, x0, y0, x1, y1, w, P, lit) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)), nx = -(y1 - y0) / n, ny = (x1 - x0) / n, f = nx * lit - ny > 0 ? 1 : -1; for (let i = 0; i <= n; i++) for (let k = 0; k < w; k += .5) { const q = k / w; s.set(lerp(x0, x1, i / n) + nx * (k - w / 2) * f, lerp(y0, y1, i / n) + ny * (k - w / 2) * f, P[q > .8 ? 4 : q > .5 ? 3 : q > .2 && noise(i * .3, k) > .3 ? 2 : 1]); } }
  function lanterne(s, x, y) { s.rect(x, y - 4, 1, 3, '#1a1026'); ['.ddd.', 'dgwgd', 'dwwgd', 'dgggd', 'ddddd'].forEach((l, j) => [...l].forEach((c, i) => { if (c !== '.') s.set(x - 2 + i, y - 1 + j, { d: '#2a1a30', g: '#ffb040', w: '#fff6c8' }[c]); })); }

  function parois(M, { W: V, moon }) { // les fronts de taille, échancrés autour du soleil, et la grue
    const W = 330, H = 132, s = new Surf(W, H), r = rng(17), P = M.mid, c0 = moon[0] + 22;
    for (let x = 0; x < W;) { const w = 13 + r() * 15, d = Math.min(Math.abs(x + w / 2 - c0), W - Math.abs(x + w / 2 - c0)), top = clamp(112 - (d - 34) * 1.35 + (r() - .5) * 22, 6, 104), lit = x + w / 2 < c0 ? 1 : -1; for (let y = H; y > top;) { const h = 11 + r() * 12; taille(s, r, x, Math.max(top, y - h), Math.min(w, W - x) + 1, Math.min(h, y - top), P, lit); y -= h; } x += Math.round(w); }
    const gx = c0 + 62, gy = 84; poutre(s, gx, gy + 34, gx, 14, 4, M.wood, -1); poutre(s, gx + 12, 20, gx - 48, 34, 3, M.wood, -1); poutre(s, gx, 60, gx - 24, 28, 2.4, M.wood, -1); s.line(gx, 14, gx - 46, 33, M.wood[1]); s.line(gx, 14, gx + 12, 20, M.wood[1]); s.line(gx - 46, 35, gx - 46, 62, M.wood[1]); s.line(gx - 46, 62, gx - 52, 68, M.wood[1]); s.line(gx - 46, 62, gx - 40, 68, M.wood[1]); taille(s, r, gx - 54, 68, 17, 11, P, -1); // la grue et son bloc
    const ex = c0 - 74; for (const d of [0, 7]) poutre(s, ex + d, 128, ex + d + 6, 40, 1.6, M.wood, 1); for (let y = 48; y < 124; y += 6) s.rect(ex + 6 - Math.round((y - 40) / 88 * 6), y, 8, 1, M.wood[3]); // échelle
    return s;
  }
  function pile(M, seed, lit, lampe) { // au bord de l'écran : assises empilées, éboulis, potence
    const W = 120, H = 150, s = new Surf(W, H, false), r = rng(seed), P = M.near;
    for (let y = 128, i = 0; y > -24; i++) { const h = 15 + r() * 13, w = 50 - (128 - y) * .07 + r() * 9, x = 60 - w / 2 + (r() - .5) * 9 - lit * 2, k = i & 1 ? .34 + r() * .32 : 0; if (k) { taille(s, r, x, y - h, w * k, h, P, lit); taille(s, r, x + w * k, y - h, w * (1 - k), h, P, lit); } else taille(s, r, x, y - h, w, h, P, lit); y -= Math.round(h); }
    for (let i = 0; i < 13; i++) taille(s, r, 56 + (r() - .5) * 74, 118 + r() * 10, 5 + r() * 9, 5 + r() * 5, P, lit); const X = 60 + lit * 20;
    if (lampe) { poutre(s, X - lit * 6, 60, X + lit * 20, 56, 3, M.wood, lit); poutre(s, X, 74, X + lit * 11, 59, 2, M.wood, lit); lanterne(s, Math.round(X + lit * 17), 65); } else { poutre(s, X + lit * 6, 128, X + lit * 17, 92, 2, M.wood, lit); for (let i = -9; i <= 9; i++) s.rect(Math.round(X + lit * 17 + i * .94), Math.round(91 + i * i * .06 + i * lit * .3), 1, 2, i < 0 === lit < 0 ? '#e8dcd0' : '#8a7f94'); }
    return s;
  }
  function sol(M) { // poussière claire et voie ferrée
    const W = 360, H = 46, s = new Surf(W, H), r = rng(29), P = M.path;
    for (let y = 2; y < H; y++) for (let x = 0; x < W; x++) { if (y < 5 + noise(x * .2, 4) * 4) continue; const u = x / W * 6.283, v = fbm(20 + Math.cos(u) * 6 + x * .02, y * .3) * .6 + noise(x * .5, y) * .22 + (y < 30 ? .22 - Math.abs(y - 20) * .012 : .16 - (y - 30) * .02); s.set(x, y, P[clamp(Math.floor(v * 5.4), 0, 4)]); }
    for (let x = 0; x < W; x += 12) { s.rect(x, 9, 6, 8, M.wood[1]); s.rect(x, 9, 6, 1, M.wood[3]); s.rect(x, 16, 6, 1, M.wood[0]); } for (const y of [10, 15]) { s.rect(0, y, W, 1, '#f6cfa0'); s.rect(0, y + 1, W, 1, '#7d6a80'); s.rect(0, y + 2, W, 1, '#1e1730'); } // la voie
    for (let i = 0; i < 74; i++) { const x = r() * W, y = 5 + r() * 38, w = 2 + (r() * 4 | 0); s.rect(x, y, w, 1, P[5]); s.rect(x, y + 1, w, 1, P[1]); if (w > 3) s.rect(x + 1, y - 1, w - 2, 1, P[5]); }
    for (let i = 0; i < 46; i++) tuft(s, r, r() * W, 6 + r() * 3 + (i & 1 ? 26 + r() * 10 : 0), 3 + r() * 5, 4, M.grass);
    return s;
  }
  function avant(M) { const W = 420, H = 46, s = new Surf(W, H), r = rng(41); for (let i = 0; i < 9; i++) { const x = i * W / 9 + r() * 26, n = 2 + r() * 3; for (let k = 0; k < n; k++) { const w = 12 + r() * 20, h = 8 + r() * 15; taille(s, r, x + k * 11, H - h * (1 - k * .12), w, h + 4, [M.front[0], M.front[0], M.front[1], M.front[1], M.front[2], M.front[3]], i & 1 ? 1 : -1); } } for (let i = 0; i < 40; i++) tuft(s, r, r() * W, H + 1, 6 + r() * 8, 4, M.front); return s; }

  const pieces = {
    ciel, nuages: DECOR.clouds, gradins, parois, sol, avant, brumeA: (M) => DECOR.fogBand(M, 5), brumeB: (M) => DECOR.fogBand(M, 8, 256, 44, .7), pA: (M) => pile(M, 4, 1, true), pB: (M) => pile(M, 4, -1, true), pC: (M) => pile(M, 12, 1), pD: (M) => pile(M, 12, -1),
    rais: (M, o) => DECOR.rays(o.W, o.H, o.moon[0], o.moon[1], M.shaft, 4.1), flaque: (M, o) => DECOR.pool(o.W, o.H, Math.round(o.W * .5), o.H - 22, o.W * .42, 12, M.shaft, 17), vig: (M, o) => DECOR.vignette(o.W, o.H, M.shade, .72, 1), foot: (M, o) => DECOR.vignette(o.W, o.H, M.shade, .72, 2),
  };
  function compose(c, { W, H, M, moon }) {
    const dy = H - 150, S = W - 11, P = [[c.pA, c.pB], [c.pC, c.pD]], add = (im) => (st, cam, t, oy) => { st.ctx.globalCompositeOperation = 'lighter'; st.ctx.drawImage(im, 0, oy); st.ctx.globalCompositeOperation = 'source-over'; };
    const bords = (st, cam, t, oy) => { const n0 = Math.floor((cam * .85 - 90) / S); for (let n = n0; n < n0 + 4; n++) { const x = Math.round(n * S - 52 - cam * .85), g = x + 60 < moon[0] ? 0 : 1, k = ((n % 2) + 2) % 2; if (x > W || x < -190) continue; st.ctx.drawImage(P[k][g], x, H - 164 + oy); if (!k) { const a = st.ctx.globalAlpha; st.ctx.globalCompositeOperation = 'lighter'; st.ctx.globalAlpha = a * (.8 + .2 * Math.sin(t * 9 + Math.sin(t * 23))); st.ctx.drawImage(RIG.glow(20, '#ff9a3a', .42), x + 60 + (g ? -37 : 37) - 20, H - 164 + 66 - 20 + oy); st.ctx.globalAlpha = a; st.ctx.globalCompositeOperation = 'source-over'; } } };
    return { back: [{ c: c.ciel, still: true }, { c: c.nuages, x: 10, y: 12, v: -1.6, still: true }, { c: c.gradins, k: .08, y: 36 + dy }, { c: c.brumeA, k: .12, y: 78 + dy, v: 2.4 }, { c: c.parois, k: .3, x: -22, y: -10 + dy }, add(c.rais), { c: c.brumeB, k: .5, y: 80 + dy, v: -5 }, bords, { c: c.sol, k: 1, y: 104 + dy }, add(c.flaque)], front: [{ c: c.avant, k: 1.45, x: -34, y: H - 26 }], base: M.path[0] };
  }
  RIG.ZONES.carriere = { moods: { calme: SOIR, boss: SOIR }, parts: pieces, compose, astre: (W, up) => [Math.round(W * .52), 66 + up, 17] };
});
