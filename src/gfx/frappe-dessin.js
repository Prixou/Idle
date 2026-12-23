/* frappe-dessin.js : le gros plan sur l'enclume. Le fond de la forge, la grande enclume, le marteau, le bac de trempe,
   la vapeur, et la pièce : une matière qu'on étire colonne par colonne, du lingot à la silhouette exacte de l'objet. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Pen, mat, xf, spline, rng, noise, hash2, lerp, clamp, c32, bayer } = RIG, PI = Math.PI;
  mat('fonte', '#08060f', ['#120f1c', '#1f1b2c', '#312b40', '#4a4256', '#6c6270', '#978a8c', '#cbbdae'], { curve: RIG.SOFTMETAL });
  mat('vapeur', '#5a6a94', ['#7c8cb4', '#a4b4d2', '#cad6e8', '#e8eff6', '#ffffff'], { amb: .3, dif: .74 });
  const box = (P, x, y, w, h, m, o, b = 2) => P.begin().poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { bevel: b, curve: (o && o.curve) || 0 }).commit(m, o);
  const FEU = [255, 128, 40], table = (H) => H - Math.round(clamp(72 + (H - 195) * .28, 64, 96)); // ordonnée du bord avant de la table

  /* ================= LE FOND : mur, hotte, gueule du foyer ================= */
  const gueule = (W, H) => { const y = table(H) - 27; return { x: W >> 1, y, r: 58, h: 34 }; }; // milieu, seuil, demi-largeur, hauteur des pieds-droits
  const dansGueule = (G, x, y) => { const dx = x - G.x, dy = y - (G.y - G.h); return y < G.y && (dy > 0 ? Math.abs(dx) < G.r : dx * dx + dy * dy < G.r * G.r); };
  function fond(W, H, niv) {
    const P = new Pen(W, H, 0, 0), r = rng(41), G = gueule(W, H), { x: cx, y: ys } = G, yc = ys - G.h; P.light(-.3, -.6, .62);
    box(P, -2, -2, W + 4, H + 4, 'stone', { bias: -.4, edge: 0 }, 0);
    for (let y = ys + 20 - 19 * 14, k = 0; y < H; y += 19, k++) for (let x = cx - 190 - (k & 1) * 15 + r() * 5; x < W + 10;) { const w = 24 + r() * 16, j = () => (r() - .5) * 2; if (y > -24 && x + w > -4) { P.begin().poly([[x + 2, y + 1], [x + w - 2, y + 1 + j() * .5], [x + w - .6, y + 4 + j()], [x + w - 1, y + 15 + j()], [x + w - 4, y + 18], [x + 3, y + 18], [x + .8, y + 15 + j()], [x + .8, y + 3]], { bevel: 3.4 }).commit(r() < .12 ? 'brick' : 'stone', { edge: 0, bias: (r() - .5) * .16 - .08, tex: (a, c) => (noise(a * .3, c * .34) - .5) * .22 }); if (r() > .8) P.path([[x + w * .4, y + 3], [x + w * .5, y + 9], [x + w * .42, y + 16]], null, -.18); } x += w; }
    // la hotte de brique, cerclée de fer
    const brique = (x, y) => { const c = Math.floor(y / 9), u = (((x - cx + (c & 1) * 10) % 20) + 20) % 20, v = ((y % 9) + 9) % 9; return (u < 1.4 || v < 1.4 ? -.24 : 0) + (hash2(Math.floor((x - cx + (c & 1) * 10) / 20), c) - .5) * .2; };
    const yl = yc - G.r - 24; if (yl > -30) { P.begin().poly([[cx - 60, yl - 160], [cx + 60, yl - 160], [cx + 84, yl], [cx - 84, yl]], { bevel: 6, curve: .5 }).commit('brick', { tex: brique, bias: -.1, shadow: [0, 4, .3] }); box(P, cx - 96, yl - 3, 192, 12, 'stone', { bias: .06, shadow: [0, 5, .3], tex: (a, b) => (noise(a * .14, b * .5) - .5) * .24 }, 4); }
    // outils pendus, de part et d'autre
    const cl = (x, y) => P.begin().ball(x, y, 2.4).commit('iron'); const yo = ys - 104;
    cl(cx - 82, yo); RIG.tongs(P, xf(cx - 82, yo + 16, PI / 2 + .05, 2.2)); cl(cx + 80, yo + 4); RIG.hammer(P, xf(cx + 80, yo + 44, -PI / 2 + .05, 2, 2));
    // gueule : claveaux, clef de voûte, noir
    const arc = (g, b) => { const p = [[cx - G.r - g, b]]; for (let i = 0; i <= 20; i++) { const a = PI + i / 20 * PI; p.push([cx + Math.cos(a) * (G.r + g), yc + Math.sin(a) * (G.r + g)]); } p.push([cx + G.r + g, b]); return p; };
    P.begin().poly(arc(17, ys + 2), { bevel: 4 }).commit('stone', { bias: .02, shadow: [0, 3, .26], tex: (a, b) => (noise(a * .25, b * .25) - .5) * .24 });
    for (let i = 0; i <= 11; i++) { const a = PI + (i + .5) / 12 * PI, c = Math.cos(a), s = Math.sin(a); for (const q of [0, 1]) P.line(cx + c * G.r + q, yc + s * G.r, cx + c * (G.r + 17) + q, yc + s * (G.r + 17), null, q ? .1 : -.34); }
    for (const s of [-1, 1]) for (const y of [yc + 4, yc + 20]) P.line(cx + s * G.r, y, cx + s * (G.r + 17), y, null, -.34);
    P.begin().poly([[cx - 9, yc - G.r - 21], [cx + 9, yc - G.r - 21], [cx + 6, yc - G.r + 3], [cx - 6, yc - G.r + 3]], { bevel: 3 }).commit('stone', { bias: .16 });
    P.begin().poly(arc(0, ys), { bevel: 0 }).commit('coal', { bias: -.3 });
    // seuil, puis le devant du foyer dans l'ombre
    box(P, cx - 92, ys, 184, 9, 'stone', { bias: .1, shadow: [0, 4, .3], tex: (a, b) => (noise(a * .2, b * .4) - .5) * .24 }, 3.4); for (let x = -74; x < 90; x += 37) P.line(cx + x, ys, cx + x, ys + 8, null, -.3);
    for (const [x, q] of [[-78, 5], [-70, 3.4], [70, 4.4], [79, 3.2], [-64, 2.4]]) P.begin().ball(cx + x, ys - q * .5, q, q * .8).commit('coal', { bias: .14 });
    for (let y = ys + 9; y < H; y++) { const k = Math.min(.34, (y - ys - 6) * .012); P.begin().poly([[-1, y], [W + 1, y], [W + 1, y + 1], [-1, y + 1]]).shade(-k); }
    P.finish({ outline: false }); const f = P.frame(), px = new Uint32Array(W * H), i = niv / 2;
    RIG.draw(px, W, H, f, 0, 0, { amb: -.3, tint: [.88, .7, .8], lights: [{ x: cx, y: ys - 34, z: 30, r: 76, c: FEU, i: 1.1 + i * .9, gain: .4 }, { x: cx, y: ys + 34, z: 34, r: 40, c: FEU, i: .2 + i * .3, gain: .3 }] });
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.max(0, Math.hypot((x - cx) / 118, (y - ys + 20) / 142) - .62 - i * .1) * 1.5, k = Math.min(3, Math.floor(d * 4 + bayer(x, y) - .3)); if (k > 0) { const q = 1 - k * .24, c = px[y * W + x]; px[y * W + x] = (0xff000000 | ((c >> 16 & 255) * Math.min(1, q + .05)) << 16 | ((c >> 8 & 255) * q) << 8 | (c & 255) * q) >>> 0; } }
    return { w: W, h: H, px };
  }

  /* ================= L'ENCLUME : origine au milieu du bord avant de la table ================= */
  let ENC = null; const EW = 224, EH = 132, EX = 116, EY = 30, NE = 6;
  function enclume() {
    const P = new Pen(EW, EH, EX, EY), r = rng(9), use = (a, b) => (noise(a * .16 + 9, b * .2) - .5) * .2 + (noise(a * .7, b * .7) - .5) * .1; P.light(-.2, -.8, .5);
    // billot
    P.begin().poly(spline([[-72, 110], [-70, 74], [70, 74], [72, 110]], false, 3), { bevel: 9, curve: .6 }).commit('wood', { bias: -.14, tex: (x) => (noise(x * .24 + 40, 3) - .5) * .4 }); box(P, -73, 84, 146, 8, 'iron', { curve: .6, bias: -.06, shadow: [0, 3, .24] }); for (let x = -60; x < 70; x += 24) P.begin().ball(x, 88, 2.2).commit('iron', { bias: .1 });
    // pied, taille, épaule
    P.begin().poly(spline([[-62, 78], [-60, 68], [-44, 61], [44, 61], [60, 68], [62, 78]], false, 3), { bevel: 6 }).commit('fonte', { tex: use });
    P.begin().poly(spline([[-46, 64], [-31, 50], [-28, 38], [-44, 22], [48, 22], [31, 38], [33, 50], [46, 64]], false, 5), { bevel: 10, curve: .4 }).commit('fonte', { bias: -.05, tex: use, shadow: [0, 2, .2] });
    P.begin().poly([[-58, 15], [72, 15], [56, 28], [-46, 28]], { bevel: 5 }).commit('fonte', { bias: -.1, tex: use, shadow: [0, 3, .26] });
    // bigorne, puis le bloc
    P.begin().poly(spline([[-58, -9], [-78, -8], [-98, -3], [-111, 4], [-96, 9], [-76, 15], [-58, 20]], true, 6), { bevel: 11 }).commit('fonte', { bias: .02, tex: use });
    P.begin().poly([[-66, 1], [84, 1], [82, 15], [74, 19], [-58, 19], [-65, 15]], { bevel: 3.4 }).commit('fonte', { bias: .02, tex: use, shadow: [0, 2, .2] });
    // la table, polie par dix mille coups
    P.begin().poly([[-57, -17], [73, -17], [85, 0], [-67, 0]], { flat: [0, -.62] }).commit('fonte', { edge: 1, bias: .1, tex: (a, b) => (noise(a * .05 + 3, b * .5) - .5) * .24 }); const tab = [P.order];
    P.begin().poly([[-67, 0], [85, 0], [85, 2.4], [-67, 2.4]], { flat: [0, -.8] }).commit('fonte', { edge: 0, bias: .26 });
    P.begin().poly([[60, -13], [68, -13], [71, -7], [62, -7]], { bevel: 0 }).commit('ink', { bias: -.2, edge: 1 }); P.path([[62, -6], [71, -6]], 'fonte', .95); P.begin().ball(52, -11, 2, 1.4).commit('ink', { edge: 0 });
    for (let i = 0; i < 15; i++) { const x = -50 + r() * 116, y = -15 + r() * 13, l = 4 + r() * 9; P.line(x, y, x + l, y + (r() - .5) * 2, null, r() < .5 ? .14 : -.14); } for (const x of [-49, -20, 31, 70]) { P.line(x, 1, x + 3, 3, null, -.4); P.line(x + 1, 0, x + 4, 0, null, .2); }
    // la marque du maître : une étoile à huit branches, gravée ; le filet de runes qui l'accompagne
    P.begin().poly([[8, 28], [10.4, 38], [16, 42], [10.4, 46], [8, 57], [5.6, 46], [0, 42], [5.6, 38]], { bevel: 1.4 }).commit('gold', { bias: -.12 }); P.begin().ball(8, 42, 2.4).commit('g3', { glow: .5 });
    for (let i = 0; i < 9; i++) { const x = -45 + i * 13; if (i === 4) continue; P.path([[x, 7], [x + (i % 3) * 2, 12], [x + 3 - (i & 1) * 3, 15]], 'gold', .44); if (i & 1) P.line(x + 1, 11, x + 5, 8, 'gold', .3); }
    P.finish({ rim: [0, -1] }); ENC = P.frame({ tab }); return ENC;
  }
  /* niv 0…NE−1 : de la pénombre à l'éclair d'un coup parfait */
  function enclumeCuite(niv) {
    const f = ENC || enclume(), px = new Uint32Array(f.w * f.h), e = niv / (NE - 1), X = f.ax, Y = f.ay;
    RIG.draw(px, f.w, f.h, f, X, Y, { amb: -.32 + e * .1, tint: [.94, .8, .92], rim: [255, 150, 70], rimK: .5, lights: [{ x: X + 6, y: Y - 20, z: 18, r: 34 + e * 46, c: [255, 170, 84], i: .5 + e * 1.5, gain: .4 }, { x: X + 4, y: Y - 40, z: -4, r: 60, c: FEU, i: .5, gain: .3 }] }); return { w: f.w, h: f.h, ax: X, ay: Y, px };
  }

  /* ================= LE MARTEAU : origine au milieu de la panne ; la main est à droite ================= */
  const PAS = .115, NM = 11, MIN = -2; // angle entre deux images, nombre d'images, première image (négative : le coup glisse)
  function marteau(i) {
    const P = new Pen(300, 270, 130, 170); P.light(-.4, -.66, .6); P.base(xf(0, 0, (i + MIN) * PAS, 1.16)); const use = (a, b) => (noise(a * .3 + 5, b * .3) - .5) * .22;
    // le bras : manche de toile, brassard, gant
    P.begin(6).limb(150, -20, 20, 98, -25, 13).commit('shirt', { bias: -.16 }); P.begin().limb(98, -25, 14.5, 84, -26, 12).commit('leather', { bias: -.04 }); for (const x of [87, 95]) P.begin().limb(x, -40, 1.5, x + 1, -12, 1.5).commit('gold', { bias: -.16, edge: 1 });
    // le manche
    P.begin().limb(-5, -28, 4.4, 74, -26, 4.8).commit('wood', { bias: .06, tex: (a, b) => (noise(a * .06, b * .7) - .5) * .34 }); for (let x = 40; x < 60; x += 5) P.begin().limb(x, -31.6, 1.8, x + 3, -21.4, 1.8).commit('leather', { edge: 1 });
    P.begin(3).ball(73, -27, 12, 11.4).commit('glove', { bias: .02 }); for (let k = 0; k < 4; k++) P.begin().limb(64.5 + k * 5.6, -33.6, 3.5, 63.5 + k * 5.6, -20.6, 3.3).commit('glove', { bias: .08 - k * .04, edge: 1 }); P.begin().limb(78, -37, 4, 64, -36.4, 3.4).commit('glove', { bias: .12 });
    // la tête : panne évasée, corps, frettes, table
    P.begin().poly([[-13, -46], [13, -46], [15, -40], [15, -14], [13, -10], [-13, -10], [-15, -14], [-15, -40]], { bevel: 5, curve: .35 }).commit('fonte', { bias: .08, tex: use });
    P.begin().poly([[-13, -12], [13, -12], [19, -6], [19, -1.6], [17, 0], [-17, 0], [-19, -1.6], [-19, -6]], { bevel: 3 }).commit('fonte', { bias: .2, shadow: [0, -2, .2], tex: use });
    P.begin().poly([[-13, -45], [13, -45], [18, -51], [16, -56], [-16, -56], [-18, -51]], { bevel: 3 }).commit('fonte', { bias: .16, tex: use });
    for (const y of [-41, -15.6]) P.begin().poly([[-16, y - 2], [16, y - 2], [16, y + 2], [-16, y + 2]], { bevel: 1.6, curve: .3 }).commit('gold', { bias: -.02 });
    P.begin().poly([[-6, -34], [6, -34], [6, -22], [-6, -22]], { bevel: 1.6 }).commit('wood', { bias: .1 }); P.line(-5, -28, 5, -28, 'iron', .8); P.line(-5, -27, 5, -27, 'iron', .2);
    P.path([[-10, -36], [-10, -30], [-12, -26], [-9, -21]], 'g5', .5); P.path([[10, -36], [10, -30], [12, -26], [9, -21]], 'g5', .5); for (const [x, y] of [[-14, -5], [-6, -3], [8, -5]]) P.line(x, y, x + 4, y - 1, null, -.24);
    P.finish({ rim: [-1, 1] }); return P.frame();
  }

  /* ================= LE BAC DE TREMPE : origine au milieu du bord arrière ================= */
  function bac() {
    const P = new Pen(300, 110, 150, 14); P.light(-.2, -.8, .5); const douve = (a) => (Math.abs(((a % 22) + 22) % 22) < 1.6 ? -.26 : 0) + (noise(a * .4, 3) - .5) * .26;
    P.begin().ball(0, 8, 142, 18).commit('wood', { bias: .02 }); P.begin().ball(0, 10, 134, 14.6).commit('ink', { bias: -.2 }); P.begin().ball(0, 13, 131, 12).commit('water', { bias: -.22, edge: 1, tex: (a, b) => (noise(a * .05, b * .5) - .5) * .5 });
    P.begin().poly(spline([[-142, 9], [-110, 20], [-56, 26], [0, 27], [56, 26], [110, 20], [142, 9], [136, 92], [-136, 92]], true, 4), { bevel: 8, curve: .6 }).commit('wood', { tex: douve, bias: -.02 });
    for (const y of [16, 58]) { const c = (o) => [[-142, y - 6], [-110, y + 5], [-56, y + 11], [0, y + 12], [56, y + 11], [110, y + 5], [142, y - 6]].map(([a, b]) => [a, b + o]); P.begin().poly(spline(c(0), false, 4).concat(spline(c(10), false, 4).reverse()), { bevel: 2.4 }).commit('iron', { shadow: [0, 3, .26] }); for (const [a, b] of c(5)) P.begin().ball(a, b, 2.4).commit('iron', { bias: .14 }); }
    P.finish({ rim: [0, -1] }); return RIG.flatten(P.frame(), { amb: -.12, tint: [.82, .8, 1] });
  }

  /* ================= LA VAPEUR : volutes franches, de plus en plus trouées (e : 0 à 3) ================= */
  function vapeur(forme, r, e) {
    const n = Math.ceil(r * 1.35) * 2, P = new Pen(n, n, n / 2, n / 2), g = rng(17 + forme * 31); P.light(-.4, -.8, .46); P.begin(r * .1).ball(0, 0, r * .62, r * .56);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + g() * .5, d = r * (.5 + g() * .2), q = r * (.26 + g() * .2); P.ball(Math.cos(a) * d, Math.sin(a) * d * .84, q, q); }
    P.commit('vapeur'); for (let i = 0; i < 4; i++) { const a = g() * 6.283, d = r * .4 * g(), q = r * (.24 + g() * .14); P.begin().ball(Math.cos(a) * d, Math.sin(a) * d - r * .1, q, q * .86).commit('vapeur', { edge: 1, bias: -.03 }); }
    P.finish({ outline: false }); const f = RIG.flatten(P.frame()), px = f.px; if (e) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const v = noise(x * 3.4 / r + forme * 9, y * 3.4 / r) * .8 + (y / f.h) * .16 + bayer(x, y) * .1; if (v < [0, .36, .52, .68][e]) px[y * f.w + x] = 0; } return f;
  }

  /* ================= LA PIÈCE ================= */
  const DEBOUT = { armure: 1, casque: 1, anneau: 1, gants: 1, jambieres: 1, bottes: 1, collier: 1, ceinture: 1, talisman: 1 }; // les six dernières : icones-parure.js
  /* la pièce finie telle qu'elle repose sur la table : allongée (armes) ou debout */
  function pose(genre, t) {
    const P = new Pen(200, 130, 100, 65); let f; P.light(-.2, -.8, .5); if (DEBOUT[genre]) { P.light(-.45, -.75, .5); RIG.ITEMS.KIND[genre](P, t, { casque: 2.7, anneau: 2.6, ceinture: 3 }[genre] || 2.5); }
    else if (genre.startsWith('emb:')) { // une arme emblématique : couchée sur la table ; une paire, tête-bêche
      const id = genre.slice(4), D = RIG.dessinEmbleme, m = new Pen(200, 140, 90, 70); D(m, id, t, xf(0, 0)); const g = m.frame(), s = clamp(Math.min(128 / g.w, 84 / g.h), 1.1, 3.7), x = -(g.w / 2 - g.ax) * s, y = -(g.h / 2 - g.ay) * s, k = s * .9;
      if (RIG.EMBLEMES[id].fam === 'jumelles') { D(P, id, t, xf(-x * .9, y - 13, 0, -k, k), 1); D(P, id, t, xf(x * .9, y + 13, 0, k)); } else D(P, id, t, xf(x, y, 0, s));
    } else {
      const m = new Pen(140, 90, 60, 45); RIG.ARMES.dessin(m, genre, t, xf(0, 0)); const g = m.frame(), s = clamp(116 / g.w, 2, 3.7), sens = g.h - g.ay > g.ay * 1.3 ? -1 : 1, x = -(g.w / 2 - g.ax) * s;
      if (genre === 'jumelles') { RIG.ARMES.dessin(P, genre, t, xf(x + 9, -12, 0, s * .94)); RIG.ARMES.dessin(P, genre, t, xf(x - 5, 12, 0, s * .94, -s * .94)); } else RIG.ARMES.dessin(P, genre, t, xf(x, 0, 0, s, s * sens));
    }
    P.use(null); P.finish({ rim: [1, -1] }); return P.frame();
  }
  /* ce qu'il faut à coule() : la pièce, ses colonnes, la profondeur de ses vides */
  function piece(genre, t) {
    const f = pose(genre, t), { w, h } = f, top = new Int16Array(w), bot = new Int16Array(w), vide = new Uint8Array(w * h), rel = new Uint8Array(w * h);
    for (let x = 0; x < w; x++) { let a = -1, b = -1; for (let y = 0; y < h; y++) if (f.mat[y * w + x]) { if (a < 0) a = y; b = y; } top[x] = a; bot[x] = b; }
    for (let x = 1; x < w; x++) if (top[x] < 0) { top[x] = top[x - 1]; bot[x] = bot[x - 1]; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (f.mat[i]) { rel[i] = f.flag[i] & RIG.LINE ? 30 : clamp((f.tone[i] - 20) / 200, 0, 1) * 200 + 40; continue; } let d = 30; for (let k = 1; k < 30 && d === 30; k++) if ((x - k >= 0 && f.mat[i - k]) || (x + k < w && f.mat[i + k]) || (y - k >= 0 && f.mat[i - k * w]) || (y + k < h && f.mat[i + k * w])) d = k; vide[i] = d; }
    return Object.assign(f, { top, bot, vide, rel, debout: DEBOUT[genre] || 0 });
  }
  /* la pièce offerte au regard, à la fin */
  function finale(genre, t) { if (genre.startsWith('emb:')) return RIG.JOBS.pieceEmbleme(genre.slice(4), 150); const P = new Pen(150, 150, 75, 75); P.light(...(DEBOUT[genre] ? [-.45, -.75, .5] : [-.2, -.86, .5])); RIG.ITEMS.KIND[genre](P, t, DEBOUT[genre] ? 3.4 : 3.5); P.use(null); P.finish({ rim: [1, -1] }); return P.frame(); }

  function fer() { // le coup du sort : un fer à cheval d'or
    const P = new Pen(64, 64, 32, 32), n = 22, a0 = -PI * .5 + .62, pt = (i) => { const a = a0 + i / n * (PI * 2 - 1.24); return [Math.cos(a) * 17, Math.sin(a) * 19 + (Math.sin(a) < 0 ? -2 : 0)]; }; P.light(-.45, -.75, .5); P.begin(1); for (let i = 0; i < n; i++) { const [x, y] = pt(i), [X, Y] = pt(i + 1); P.limb(x, y, 5.6, X, Y, 5.6); } P.commit('gold', { bias: .06 });
    for (const i of [2, 5, 8, 14, 17, 20]) { const [x, y] = pt(i); P.begin().ball(x, y, 1.6).commit('ink', { edge: 0 }); } P.finish({ rim: [1, -1] }); return P.frame();
  }

  /* température → couleur, neuf paliers francs, du métal froid au blanc. Chaque métal garde sa nuance. */
  const CHAUD = [
    ['#3a1a1e', '#6a2a22', '#a02a1c', '#d64a1c', '#f47a2c', '#ffa04c', '#ffc878', '#ffe6b0', '#fffbea'], // cuivre : rose orangé
    ['#23202e', '#4a2028', '#8a1c1c', '#c8321a', '#f0601c', '#ff9428', '#ffc648', '#ffec98', '#fffdf0'], // fer : le feu classique
    ['#2c2a44', '#54304c', '#94304a', '#d44a48', '#f47a58', '#ffa878', '#ffd2a4', '#fff0d8', '#ffffff'], // argent : pêche
    ['#0e2a30', '#1e4038', '#7a3a1c', '#d05a1c', '#f09028', '#f8c848', '#d8f48c', '#c8ffd8', '#f8fff4'], // mithril : tourne au vert
    ['#180e28', '#38164c', '#741a6a', '#b02478', '#e0407c', '#fb6e80', '#ffa89c', '#ffdcd8', '#ffffff'], // obsidienne : violet, rose
    ['#3a2414', '#6e3414', '#a84a10', '#de7414', '#f8a020', '#ffc83c', '#ffe468', '#fff6b0', '#ffffff'], // astralite : or
    ['#2a2648', '#4c3470', '#863c84', '#c85890', '#ee7e9c', '#ffa8b4', '#ffd0dc', '#f6e8ff', '#ffffff'], // sélénite : lune rose
    ['#30060f', '#5c0a18', '#980e1c', '#d41c1c', '#f64424', '#ff7a3c', '#ffb06c', '#ffe0b4', '#fff8ec'], // vermeil : rouge vif
    ['#060c18', '#0e2238', '#144a78', '#1c78b4', '#30a8dc', '#68d0f0', '#a4ecfa', '#dcfcff', '#ffffff'], // givre-noir : il brûle froid
    ['#1a1444', '#3a2478', '#7a2c98', '#c83c9c', '#f0687c', '#f8a860', '#d8f07c', '#a8ffd4', '#ffffff'], // aurore : toutes les couleurs
  ].map((l) => l.map((c) => c32(c)));
  const BORD = ['#2a0e14', '#2a0a12', '#2a1024', '#0c201e', '#1c0830', '#3a1408', '#2a1440', '#34040c', '#04101e', '#1c0c3c'].map((c) => c32(c));
  // calamine : des plaques aux bords nets
  const CAL = new Uint8Array(64 * 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) CAL[y * 64 + x] = clamp((noise(x * .19, y * .3 + 50) * .7 + noise(x * .5 + 20, y * .6) * .3) * 255, 0, 255);
  const BL = 210, BH = 150, IDX = new Uint8Array(BL * BH), DIS = new Uint8Array(BL * BH), COL = new Float32Array(BL + 2);

  /* l'état d'une pièce sur l'enclume, colonne par colonne */
  const etat = (n) => ({ n, forme: new Float32Array(n), chaud: new Float32Array(n).fill(1), cal: new Float32Array(n).fill(.8), tors: new Float32Array(n), x0: 0, x1: 0, haut: new Float32Array(BL) });
  /* Dessine la pièce chaude. A : piece() ; E : etat() ; cx : milieu ; ya : ordonnée de l'axe (armes) ou de la base (debout).
     o : t (métal), temps, onde { x, k, age }, aura { cols, k } (halo de qualité), blanc (0…1) */
  function coule(dst, W, H, A, E, cx, ya, o) {
    const n = E.n, F = E.forme, li = A.debout ? 1.3 : .8, pal = CHAUD[o.t], ref = A.debout ? A.h - 1 : A.ay, hi = A.debout ? 24 : 11; let L = 0;
    for (let u = 0; u < n; u++) L += lerp(li, 1, F[u]); L = Math.min(L, BL - 20); const x0 = Math.round(cx - L / 2), nx = Math.round(L); E.x0 = x0; E.x1 = x0 + nx;
    IDX.fill(0); const ox = 9, oy = BH - 30; let u = 0, cum = 0;
    for (let X = 0; X < nx; X++) {
      while (u < n - 1 && cum + lerp(li, 1, F[u]) < X + .5) { cum += lerp(li, 1, F[u]); u++; }
      const p = F[u], q = p * p * (3 - 2 * p), br = 1 - q, ex = Math.min(X, nx - 1 - X), chan = ex < 4 ? (4 - ex) * .8 * br : 0, g1 = noise(u * .1, 7) - .5 + (noise(u * .34, 11) - .5) * .4, g2 = noise(u * .12, 31) - .5 + (noise(u * .3, 37) - .5) * .4; let on = 0; const w = o.onde; if (w && w.k > .02) { const d = Math.abs(X + x0 - w.x), v = w.age * 260; on = Math.sin((d - v) * .22) * Math.exp(-Math.abs(d - v) * .05) * w.k; }
      const ti = -hi, bi = A.debout ? 0 : hi * .8, tz = E.tors[u] + on, a = lerp(ti + chan, A.top[u] - ref, q) + g1 * 6 * br + tz, b = lerp(bi - chan, A.bot[u] - ref, q) + (A.debout ? 0 : g2 * 5 * br + tz), ya0 = Math.round(a), yb0 = Math.max(ya0 + 1, Math.round(b)), h = yb0 - ya0 + 1; if (X < BL) E.haut[X] = ya0; COL[X] = u;
      const ouv = clamp((p - .3) / .62, 0, 1), dm = (1 - ouv) * 26, T = E.chaud[u] + (o.blanc || 0), cal = E.cal[u] * 150;
      for (let y = 0; y < h; y++) {
        const v = (y + .5) / h, fy = clamp(Math.round(lerp(A.top[u], A.bot[u], (y) / Math.max(1, h - 1))), 0, A.h - 1), i = fy * A.w + u; if (!A.mat[i] && (ouv >= 1 || A.vide[i] > dm)) continue;
        const ri = v < .3 ? .74 : v < .4 ? 1 : .46 - (v - .4) * .3, rf = A.mat[i] ? (A.rel[i] - 40) / 200 : .4, s = lerp(ri, rf, q), bord = Math.min(y, h - 1 - y, ex); let k = T + (s - .5) * .44 - (bord < 1 ? .13 : bord < 2 ? .05 : 0);
        if (CAL[(y & 63) * 64 + (u & 63)] < cal) k -= .3; const c = clamp((k * 8.6) | 0, 0, 8), j = (oy + ya0 + y) * BL + ox + X; if (j >= 0 && j < IDX.length) IDX[j] = c + 1;
      }
    }
    // distance au métal, pour le contour et le halo
    const au = o.aura, R = au ? 9 : 1; DIS.fill(10); let j = BL; for (let y = 1; y < BH - 1; y++) for (let x = 0; x < BL; x++, j++) DIS[j] = IDX[j] ? 0 : Math.min(10, DIS[j - 1] + 1, DIS[j - BL] + 1); for (j = BL * (BH - 1) - 1; j >= BL; j--) { const m = Math.min(DIS[j + 1], DIS[j + BL]) + 1; if (m < DIS[j]) DIS[j] = m; }
    const X0 = x0 - ox, Y0 = Math.round(ya) - oy, bord = BORD[o.t], xa = Math.max(0, -X0), xb = Math.min(nx + ox + 10, BL, W - X0);
    for (let y = Math.max(1, -Y0); y < BH - 1 && y + Y0 < H; y++) for (let x = xa; x < xb; x++) { const i = y * BL + x, c = IDX[i]; if (c) dst[(y + Y0) * W + x + X0] = pal[c - 1]; else { const d = DIS[i]; if (d === 1) dst[(y + Y0) * W + x + X0] = bord; else if (au && d <= R && noise(x * .3, y * .2 + o.temps * 5) * 11 * au.k > d - 2.2) dst[(y + Y0) * W + x + X0] = au.cols[Math.min(au.cols.length - 1, (d / 3) | 0)]; } }
  }

  Object.assign(RIG.JOBS, { frappeFond: fond, frappeEnclume: enclumeCuite, frappeMarteau: marteau, frappeBac: bac, frappeVapeur: vapeur, frappePiece: piece, frappeFinale: finale, frappeFer: fer });
  RIG.FRAPPE = { table, gueule, dansGueule, etat, coule, CHAUD, NE, NM, PAS, MIN };
});
