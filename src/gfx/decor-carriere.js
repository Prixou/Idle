/* decor-carriere.js : la Carrière abandonnée. Au soir, le soleil tombe dans la fosse ; la nuit du boss, c'est la gelée qui l'éclaire. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { noise, fbm, bayer, rng, clamp, Surf, tuft, c32, DECOR } = RIG, { plus, taille, poutre, cale } = DECOR;

  const SOIR = {
    sky: ['#15132f', '#211a45', '#34245a', '#502e68', '#773c6e', '#a64f6c', '#d06a64', '#ee9162', '#fcbd72', '#ffe29a'], sun: ['#fffce6', '#fff0b8', '#ffd98c'], cloud: ['#4a2c60', '#7d4470', '#c96f6c', '#ffc38a'],
    far: ['#7d466e', '#e59874', '#573462', '#b8686c', '#48295a'], near: ['#120e26', '#1c1534', '#2a1f42', '#3c2c50', '#54405c', '#745762', '#c98f70', '#ffd49a'], mid: ['#20173a', '#2a1e48', '#382852', '#4a345c', '#614462', '#83596a', '#dd8f70', '#ffcf94'],
    path: ['#33253f', '#49344c', '#664a54', '#8a665c', '#b88d6c', '#ecc48c'], grass: ['#2a1f3a', '#46323f', '#725040', '#b0823f', '#eec468'], wood: ['#1a1026', '#38222f', '#694238', '#a8703f', '#f0b070'], front: ['#080614', '#0e0a1e', '#17112c', '#241a3c'],
    fog: '#f0a47c', shaft: '#ffd9a0', glow: '#ffcf7a', light: [255, 190, 120], litter: ['#b0823f', '#5a3f3c'], dust: ['#664a54', '#b88d6c'], shade: '#0a0616',
  };
  const NUIT = {
    nuit: true, sky: ['#0b0716', '#120b24', '#1b1034', '#271745', '#352057', '#46306c', '#5d4886', '#7f6da6', '#ab9fc8', '#d9d6e6'], cloud: ['#1c1238', '#2b1c4e', '#4a3670', '#8d7fb4'],
    far: ['#34245a', '#8f86bc', '#251746', '#5f5490', '#1c1038'], near: ['#07050f', '#0d0919', '#150f26', '#1f1735', '#2c2247', '#3e315c', '#5f8f92', '#a6ecd2'], mid: ['#0e091c', '#150e28', '#1e1538', '#2a1f4a', '#392b5e', '#4d3d74', '#6f8ea8', '#a9dccf'],
    path: ['#181026', '#241938', '#33264c', '#473862', '#62527c', '#9aa2b8'], grass: ['#120c20', '#1e1634', '#2c2448', '#40466a', '#5f8f8a'], wood: ['#0c0816', '#1a1226', '#2f2038', '#4a3348', '#7a5a66'], front: ['#030208', '#06040e', '#0b0718', '#140e26'], gel: ['#0b3a48', '#137a74', '#38c6a2', '#a8ffdc'],
    fog: '#57c9b4', shaft: '#c9c2ec', glow: '#7dffd0', light: [186, 200, 255], litter: ['#2a7f78', '#33264c'], dust: ['#3a3258', '#6fb5a8'], shade: '#040209', air: ['bulles', 'lucioles'],
  };
  function ciel(M, { W, H, moon: [sx, sy, R] }) {
    const s = new Surf(W, H, false), n = M.sky.length, r = rng(5), up = plus(H), ho = 104 + up * .8, e = 1 + up / 260;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = M.nuit ? Math.hypot((x - sx) * .92, (y - sy) * .7) : Math.hypot((x - sx) * .72, (y - sy) * 1.05), q = (clamp(y / ho, 0, 1) ** 1.3 * (M.nuit ? .4 : .62) + Math.max(0, 1 - d / ((M.nuit ? 140 : 104) * e)) ** 2 * (M.nuit ? .8 : .46)) * n, k = Math.floor(q); s.px[y * W + x] = c32(M.sky[clamp(k + (q - k > .84 + (bayer(x, y) - .5) * .3 ? 1 : 0), 0, n - 1)]); }
    for (let i = 0, n = 34 + up * (M.nuit ? 1 : .3); i < n; i++) { const y = r() * (34 + up * .7), x = r() * W; if (Math.hypot(x - sx, y - sy) > 60) s.mixAt(Math.floor(x), Math.floor(y), '#ffe9d8', .7 - y / (60 + up * 1.2)); }
    if (!M.nuit) for (let y = -R - 9; y <= R + 9; y++) for (let x = -R - 9; x <= R + 9; x++) { const d = Math.hypot(x + .5, y + .5); if (d > R) s.mixAt(sx + x, sy + y, M.sun[2], d < R + 1.6 ? .6 : d < R + 5 ? .28 : d < R + 9 ? .14 : 0); else s.set(sx + x, sy + y, M.sun[d < R * .62 ? 0 : d < R * .9 ? 1 : 2]); }
    return s;
  }
  function coulure(s, r, x, y, l, w, P) { // une nappe de gelée posée sur une arête : bord festonné, filets inégaux, une goutte au bout du plus long
    x = Math.round(x - w / 2); y = Math.round(y); w = Math.round(w); const n = Math.max(1, Math.round(w / 5)), F = []; for (let k = 0; k < n; k++) F.push([(k + .2 + r() * .6) * w / n, l * (k === n >> 1 ? 1 : .2 + r() * .5), w < 5 ? 1.2 : 1.4 + r() * 1.4]);
    for (let i = 0; i < w; i++) { let b = 1.5 + Math.sin((i + .5) / w * Math.PI) * 2; for (const [f, h, e] of F) { const d = Math.abs(i + .5 - f); b = Math.max(b, d < e * .55 ? h : d < e * 1.6 ? 2 + (h * .3) * (1.6 - d / e) : 0); } b = Math.round(b); for (let j = i && i < w - 1 ? -1 : 0; j < b; j++) s.set(x + i, y + j, P[j < 0 ? 2 : j === b - 1 || j > 3 && i % 3 === 2 ? 0 : 1]); if (r() < .3) s.set(x + i, y - 1, P[3]); }
    const [f, h] = F[n >> 1], X = x + Math.floor(f); if (h > 7) { s.rect(X - 1, y + h - 3, 3, 3, P[1]); s.set(X, y + h, P[0]); s.set(X - 1, y + h - 3, P[3]); s.rect(X, y + 2, 1, h - 6, P[2]); }
  }
  function gradins(M, { H: V, moon }) { // la fosse, au loin : trois rangs de terrasses qui descendent vers la lumière
    const up = plus(V), W = 300, H = 90 + up, s = new Surf(W, H), r = rng(8), P = M.far, mx = moon[0], creux = [mx + 2, mx + 2, mx + 16];
    const rangs = [[0, up + 46, .42, 0], [1, up + 66, .5, 2]]; if (up) rangs.unshift([2, up * .5 + 58, .42 + up / 240, 0]);
    for (const [k, y0, pente, c] of rangs) { const loin = up && k === 2, mi = creux[k]; for (let x = 0; x < W;) { const w = Math.min(W - x, 7 + (r() * 15 | 0)), m = x + w / 2 - mi, d = Math.min(Math.abs(m), W - Math.abs(m)), y = Math.round(clamp(y0 - Math.max(0, d - 12) * pente + (r() - .5) * 9 + (loin && d < 34 ? 40 : 0), 4, H - 6)); s.rect(x, y, w, H - y, P[c]); s.rect(x, y, w, 1, P[c + 1]); s.rect(m < 0 ? x + w - 1 : x, y, 1, 7, P[c + 1]); for (let j = y + 4; j < H; j += 4 + (r() * 5 | 0)) { const q = r() * w * .5; s.rect(x + q, j, w - q - 1, 1, c ? P[4] : P[2]); } if (M.gel && !loin && r() < .5) coulure(s, r, x + w * r(), y + 1, 4 + r() * 12, 3 + r() * 4, M.gel); x += w; }
      if (loin) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (s.get(x, y)) s.mixAt(x, y, M.fog, M.nuit ? .1 : .3); }
    for (let y = up + 34; y < H; y++) for (let x = 0; x < W; x++) if (s.get(x, y)) s.mixAt(x, y, M.fog, Math.floor(((y - up - 34) / 56 + (bayer(x, y) - .5) * .14) * 5) / 5 * .5);
    return s;
  }
  const lampes = (moon, up) => [[moon[0] - 56, up + 80], [moon[0] - 88, up + 46], [moon[0] + 68, up + 62]]; // les dernières lampes du chantier, dans le repère des parois
  function lanterne(s, x, y, meurt) { s.rect(x, y - 4, 1, 3, '#1a1026'); ['.ddd.', 'dgwgd', 'dwwgd', 'dgggd', 'ddddd'].forEach((l, j) => [...l].forEach((c, i) => { if (c !== '.') s.set(x - 2 + i, y - 1 + j, { d: '#2a1a30', g: meurt ? '#d8481c' : '#ffb040', w: meurt ? '#ffb45a' : '#fff6c8' }[c]); })); }

  function parois(M, { H: V, moon }) { // les fronts de taille, échancrés autour de la lumière, et la grue
    const up = plus(V), W = 330, H = 132 + up, s = new Surf(W, H), r = rng(17), P = M.mid, c0 = moon[0] + 22;
    for (let x = 0; x < W;) { const w = 13 + r() * 15, d = Math.min(Math.abs(x + w / 2 - c0), W - Math.abs(x + w / 2 - c0)), top = Math.max(up ? -4 : 6, Math.min(104, 112 - (d - 34) * 1.35 + (r() - .5) * 22) + up - Math.max(0, d - 50) * up / 44), lit = x + w / 2 < c0 ? 1 : -1; for (let y = H; y > top;) { const h = 11 + r() * 12 + Math.max(0, up - y) * .04; taille(s, r, x, Math.max(top, y - h), Math.min(w, W - x) + 1, Math.min(h, y - top), P, lit); y -= h; } if (M.gel && top > 0) if (r() < .75) coulure(s, r, x + w / 2, top + 1, 8 + r() * 26, w * (.5 + r() * .5), M.gel); x += Math.round(w); }
    const gx = c0 + (M.nuit ? -104 : 62), gy = up + 84; poutre(s, gx, gy + 34, gx, up + 14, 4, M.wood, -1); poutre(s, gx + 12, up + 20, gx - 48, up + 34, 3, M.wood, -1); poutre(s, gx, up + 60, gx - 24, up + 28, 2.4, M.wood, -1); s.line(gx, up + 14, gx - 46, up + 33, M.wood[1]); s.line(gx, up + 14, gx + 12, up + 20, M.wood[1]); s.line(gx - 46, up + 35, gx - 46, up + 62, M.wood[1]); s.line(gx - 46, up + 62, gx - 52, up + 68, M.wood[1]); s.line(gx - 46, up + 62, gx - 40, up + 68, M.wood[1]); taille(s, r, gx - 54, up + 68, 17, 11, P, -1); // la grue et son bloc
    const ex = c0 - 74, eh = up + 40 - up * .55; for (const d of [0, 7]) poutre(s, ex + d, up + 128, ex + d + 6, eh, 1.6, M.wood, 1); for (let y = eh + 8; y < up + 124; y += 6) s.rect(ex + 6 - Math.round((y - eh) / (up + 128 - eh) * 6), y, 8, 1, M.wood[3]); // échelle
    for (let y = up + 20; y > 30; y -= 46) for (const [x, d] of [[c0 - 92, 1], [c0 + 88, -1]]) { poutre(s, x - d * 14, y, x + d * 20, y, 2.4, M.wood, d); poutre(s, x - d * 2, y + 13, x + d * 15, y + 1, 1.6, M.wood, d); for (let k = 0; k < 3; k++) s.line(x + d * (4 + k * 6), y - 9, x + d * (4 + k * 6), y, M.wood[2]); s.line(x - d * 10, y - 8, x + d * 18, y - 8, M.wood[3]); } // passerelles des hauteurs
    if (M.nuit) for (const [x, y] of lampes(moon, up)) lanterne(s, x, y, 1);
    return s;
  }
  function pile(M, seed, lit, lampe, { H: V }) { // au bord de l'écran : assises empilées jusqu'en haut, éboulis, potence
    const up = plus(V), W = 120, H = 150 + up, s = new Surf(W, H, false), r = rng(seed), P = M.near, b = up + 128;
    for (let y = b, i = 0; y > -24; i++) { const h = 15 + r() * 13, w = 50 - Math.min(140, b - y) * .07 - Math.max(0, b - 140 - y) * .05 + r() * 9, x = 60 - w / 2 + (r() - .5) * 9 - lit * 2, k = i & 1 ? .34 + r() * .32 : 0; if (k) { taille(s, r, x, y - h, w * k, h, P, lit); taille(s, r, x + w * k, y - h, w * (1 - k), h, P, lit); } else taille(s, r, x, y - h, w, h, P, lit); if (M.gel && r() < .45) coulure(s, r, 60 + lit * (.1 + r() * .3) * w, y - h + 1, 8 + r() * 26, 9 + r() * 13, M.gel); y -= Math.round(h); }
    for (let i = 0; i < 13; i++) taille(s, r, 56 + (r() - .5) * 74, b - 10 + r() * 10, 5 + r() * 9, 5 + r() * 5, P, lit); const X = 60 + lit * 20;
    for (let y = up + 2, k = 0; y > 34; y -= 58, k++) { poutre(s, X - lit * 8, y, X + lit * 17, y - 3, 3, M.wood, lit); poutre(s, X, y + 15, X + lit * 11, y - 1, 2, M.wood, lit); if (k & 1 ^ (lampe ? 1 : 0)) for (let i = 0; i < 26; i++) s.set(X + lit * 14 + Math.round(Math.sin(i * .16)), y - 2 + i, M.wood[i & 1 ? 2 : 3]); else { s.line(X + lit * 14, y - 2, X + lit * 14, y + 13, M.wood[2]); taille(s, r, X + lit * 14 - 5, y + 13, 10, 8, P, lit); } } // potences des hauteurs : une corde, un bloc oublié
    if (lampe) { poutre(s, X - lit * 6, up + 60, X + lit * 20, up + 56, 3, M.wood, lit); poutre(s, X, up + 74, X + lit * 11, up + 59, 2, M.wood, lit); lanterne(s, Math.round(X + lit * 17), up + 65); } else { poutre(s, X + lit * 6, b, X + lit * 17, up + 92, 2, M.wood, lit); for (let i = -9; i <= 9; i++) s.rect(Math.round(X + lit * 17 + i * .94), Math.round(up + 91 + i * i * .06 + i * lit * .3), 1, 2, i < 0 === lit < 0 ? '#e8dcd0' : '#8a7f94'); }
    return s;
  }
  function sol(M) { // poussière claire et voie ferrée
    const W = 360, H = 46, s = new Surf(W, H), r = rng(29), P = M.path;
    for (let y = 2; y < H; y++) for (let x = 0; x < W; x++) { if (y < 5 + noise(x * .2, 4) * 4) continue; const u = x / W * 6.283, v = fbm(20 + Math.cos(u) * 6 + x * .02, y * .3) * .6 + noise(x * .5, y) * .22 + (y < 30 ? .22 - Math.abs(y - 20) * .012 : .16 - (y - 30) * .02); s.set(x, y, P[clamp(Math.floor(v * 5.4), 0, 4)]); }
    for (let x = 0; x < W; x += 12) { s.rect(x, 9, 6, 8, M.wood[1]); s.rect(x, 9, 6, 1, M.wood[3]); s.rect(x, 16, 6, 1, M.wood[0]); } for (const y of [10, 15]) { s.rect(0, y, W, 1, M.nuit ? '#a9dccf' : '#f6cfa0'); s.rect(0, y + 1, W, 1, M.nuit ? '#4d3d74' : '#7d6a80'); s.rect(0, y + 2, W, 1, M.nuit ? '#0e091c' : '#1e1730'); } // la voie
    for (let i = 0; i < 74; i++) { const x = r() * W, y = 5 + r() * 38, w = 2 + (r() * 4 | 0); s.rect(x, y, w, 1, P[5]); s.rect(x, y + 1, w, 1, P[1]); if (w > 3) s.rect(x + 1, y - 1, w - 2, 1, P[5]); }
    for (let i = 0; i < 46; i++) tuft(s, r, r() * W, 6 + r() * 3 + (i & 1 ? 26 + r() * 10 : 0), 3 + r() * 5, 4, M.grass);
    if (M.gel) for (let i = 0; i < 13; i++) { const x = i * W / 13 + r() * 16, y = i & 1 ? 33 + r() * 7 : 6 + r() * 3, a = 6 + r() * 9; for (let j = -2; j <= 2; j++) for (let k = -a; k <= a; k++) if ((k / a) ** 2 + (j / 2.4) ** 2 < 1 + (noise(k * .4 + i, j) - .5) * .5) s.set(x + k, y + j, M.gel[j < -1 ? 2 : j < 1 ? 1 : 0]); s.rect(x - a * .5, y - 1, 3, 1, M.gel[3]); s.set(x + a * .4, y, M.gel[2]); } // flaques luisantes, hors du passage
    return s;
  }
  function avant(M) { const W = 420, H = 46, s = new Surf(W, H), r = rng(41); for (let i = 0; i < 9; i++) { const x = i * W / 9 + r() * 26, n = 2 + r() * 3; for (let k = 0; k < n; k++) { const w = 12 + r() * 20, h = 8 + r() * 15; taille(s, r, x + k * 11, H - h * (1 - k * .12), w, h + 4, [M.front[0], M.front[0], M.front[1], M.front[1], M.front[2], M.front[3]], i & 1 ? 1 : -1); } } for (let i = 0; i < 40; i++) tuft(s, r, r() * W, H + 1, 6 + r() * 8, 4, M.front); return s; }

  const pieces = {
    ciel, nuages: DECOR.clouds, gradins, parois, sol, avant, brumeA: (M) => DECOR.fogBand(M, 5), brumeB: (M) => DECOR.fogBand(M, 8, 256, 44, M.nuit ? 1 : .7), pA: (M, o) => pile(M, 4, 1, true, o), pB: (M, o) => pile(M, 4, -1, true, o), pC: (M, o) => pile(M, 12, 1, false, o), pD: (M, o) => pile(M, 12, -1, false, o),
    rais: (M, o) => DECOR.rays(o.W, o.H, o.moon[0], o.moon[1], M.shaft, 4.1), flaque: (M, o) => DECOR.pool(o.W, o.H, Math.round(o.W * .5), o.H - 22, o.W * .42, 12, M.shaft, 17), vig: (M, o) => DECOR.vignette(o.W, o.H, M.shade, .72, 1), foot: (M, o) => DECOR.vignette(o.W, o.H, M.shade, .72, 2),
  };
  function compose(c, { W, H, M, moon }) {
    const dy = H - 150, up = plus(H), nuit = M.nuit, S = W - 11, P = [[c.pA, c.pB], [c.pC, c.pD]], add = (im) => (st, cam, t, oy) => { st.ctx.globalCompositeOperation = 'lighter'; st.ctx.drawImage(im, 0, oy); st.ctx.globalCompositeOperation = 'source-over'; };
    const bords = (st, cam, t, oy) => { const n0 = Math.floor((cam * .85 - 90) / S); for (let n = n0; n < n0 + 4; n++) { const x = Math.round(n * S - 52 - cam * .85), g = x + 60 < moon[0] ? 0 : 1, k = ((n % 2) + 2) % 2; if (x > W || x < -190) continue; st.ctx.drawImage(P[k][g], x, H - 164 - up + oy); if (!k) { const a = st.ctx.globalAlpha; st.ctx.globalCompositeOperation = 'lighter'; st.ctx.globalAlpha = a * (nuit ? .5 + .4 * Math.sin(t * 5 + Math.sin(t * 17)) : .8 + .2 * Math.sin(t * 9 + Math.sin(t * 23))); st.ctx.drawImage(RIG.glow(20, nuit ? '#ff5a24' : '#ff9a3a', .42), x + 60 + (g ? -37 : 37) - 20, H - 164 + 66 - 20 + oy); st.ctx.globalAlpha = a; st.ctx.globalCompositeOperation = 'source-over'; } } };
    const L = lampes(moon, up);
    /* la nuit du boss : la fosse respire, des bulles de lumière en montent */
    const fosse = (st, cam, t, oy) => { if (!nuit) return; const x = st.ctx, a = x.globalAlpha; x.globalCompositeOperation = 'lighter'; x.globalAlpha = a * (.7 + .3 * Math.sin(t * 1.3)); x.drawImage(RIG.glow(76, '#35d0ae', .5), moon[0] - 76, H - 122 + oy); for (const [i, [X, Y]] of L.entries()) { x.globalAlpha = a * (.55 + .45 * Math.sin(t * (4 + i) + Math.sin(t * 13 + i))); x.drawImage(RIG.glow(15, '#ff5a24', .5), Math.round(X - 22 - cam * .3) - 15, Y - 14 + dy - up - 10 + oy); } for (let i = 0; i < 16; i++) { const q = (t * (.05 + i % 5 * .012) + i * .618) % 1, X = moon[0] + ((i * 37) % 150) - 75 + Math.sin(t + i) * 3; x.globalAlpha = a * Math.sin(q * Math.PI) * .8; x.fillStyle = i % 3 ? '#3fe0b4' : '#d6fff0'; x.fillRect(Math.round(X), Math.round(H - 50 - q * (60 + up * .5) + oy), i % 4 ? 1 : 2, i % 4 ? 1 : 2); } x.globalAlpha = a; x.globalCompositeOperation = 'source-over'; };
    return { back: [{ c: c.ciel, still: true }, { c: c.nuages, x: 10, y: 12, v: -1.6, still: true }, { c: c.gradins, k: .08, y: 36 + dy - up }, { c: c.brumeA, k: .12, y: 78 + dy, v: 2.4 }, { c: c.parois, k: .3, x: -22, y: -10 + dy - up }, add(c.rais), fosse, { c: c.brumeB, k: .5, y: 80 + dy, v: -5 }, bords, { c: c.sol, k: 1, y: 104 + dy }, add(c.flaque)], front: [{ c: c.avant, k: 1.45, x: -34, y: H - 26 }], base: M.path[0] };
  }
  RIG.ZONES.carriere = { moods: { calme: SOIR, boss: NUIT }, parts: pieces, compose: (c, o) => (o.M.nuit ? cale(compose(c, o)) : compose(c, o)), astre: (W, up, boss) => (boss ? [W - 84, 44 + Math.round(up * (up > 0 ? 2.5 : 1)), 17] : [Math.round(W * .52), 66 + Math.round(up * 1.5), 17]) };
});
