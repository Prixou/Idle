/* decor-ruines.js : les Ruines de Vaur, la cité des premiers forgerons, à l'aube. Pierre blonde, ombres turquoise.
   Quand le Colosse fendu se lève, son socle est vide, le ciel se déchire et toutes les runes s'allument. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Surf, c32, rng, noise, fbm, bayer, clamp, lerp, tuft, DECOR } = RIG, { plus, taille, plein, motif, cale } = DECOR;

  const AUBE = {
    ciel: ['#5fa6b0', '#7abab9', '#98cbc0', '#b8dac6', '#d5e5cb', '#ebe9cb', '#f8ebc3', '#fff2cd', '#fffae4'], astre: ['#fffef4', '#fff8dc', '#ffeebc'], cloud: ['#a9cdbf', '#d2dfc6', '#f3e6c4', '#fffbe6'],
    loin: ['#658f97', '#8eab9f', '#c0c09c', '#fbe9b8', '#fff6d8'], aque: ['#5c8688', '#839f94', '#aab59b', '#e3d6a8', '#fff0c4'], metal: ['#234f5e', '#33707a', '#5fa3a0', '#d2f2dc'],
    mi: ['#335b68', '#527680', '#82897f', '#ae9f7d', '#cdb585', '#e2cb97', '#f6e3b0', '#fff8da'], pres: ['#2a4e5b', '#436269', '#5f6a69', '#8d8069', '#b39b71', '#d2b780', '#f4dca0', '#fff6d0'],
    sol: ['#3d5862', '#6b7370', '#95876e', '#b59f77', '#cfb886', '#f3e0ac'], herbe: ['#4f6350', '#7f7f4c', '#b19a55', '#dcc271', '#f8e9a8'], front: ['#0e2530', '#163440', '#214852', '#3a6466'],
    rune: '#14b8b0', coeur: '#eafff6', oiseau: '#2f6470', light: [255, 236, 184], litter: ['#dcc271', '#7f7f4c'], dust: ['#a59a76', '#f0dfae'], glow: '#fff0b0', shade: '#123a46', fog: '#e8ecce', shaft: '#fff2c4', air: ['poussiere', 'feuilles'],
  };
  const FENDU = {
    fendu: true, ciel: ['#141c2c', '#1f2a3a', '#313a46', '#4c4a4b', '#745c48', '#a57743', '#d79a45', '#f7c665', '#ffeeb0'], astre: ['#fffbe6', '#ffe9a4', '#ffc65c'], cloud: ['#2a313f', '#4d474a', '#9a6f45', '#ffce74'],
    loin: ['#3d4450', '#4d4c50', '#6c5a4e', '#a37a4a', '#f0b45a'], aque: ['#28323f', '#363c46', '#544d4b', '#8a6b49', '#eaa84e'], metal: ['#141d2a', '#27323e', '#6b5b4a', '#ffd98a'],
    mi: ['#141c28', '#1f2934', '#333840', '#4f4a48', '#74614c', '#a07f50', '#d9a452', '#ffdf92'], pres: ['#0b111b', '#141c27', '#232a34', '#3a3b40', '#584f48', '#836a4a', '#d39a48', '#ffdc8a'],
    sol: ['#1d2530', '#2f343b', '#4a4642', '#6d5f4c', '#957b52', '#e2b566'], herbe: ['#272c30', '#4a4238', '#7d623c', '#b98a44', '#ffcf74'], front: ['#060a11', '#0b111a', '#141c26', '#262d36'],
    rune: '#ffb52e', coeur: '#fff6cc', oiseau: '#1f2a38', light: [255, 200, 110], litter: ['#d9a452', '#4a4642'], dust: ['#6d5f4c', '#e2b566'], glow: '#ffcf5a', shade: '#080c14', fog: '#c98f4a', shaft: '#ffdf92', air: ['poussiere', 'runes', 'braises'],
  };

  /* le ciel : anneaux francs autour d'un soleil bas ; fendu : une déchirure d'ambre, du zénith à l'horizon */
  const FAILLE = [[.1, 0], [-.05, .13], [.07, .24], [-.1, .4], [.03, .5], [-.06, .68], [.03, .8], [0, 1]];
  function ciel(M, { W, H, moon: [mx, my, R] }) {
    const s = new Surf(W, H, false), n = M.ciel.length, up = plus(H), ho = H - 44, G = FAILLE.map(([a, b]) => [mx + a * 130, b * ho]);
    const ecart = (x, y) => { let i = 0; while (i < G.length - 2 && G[i + 1][1] < y) i++; const q = clamp((y - G[i][1]) / (G[i + 1][1] - G[i][1]), 0, 1); return x - lerp(G[i][0], G[i + 1][0], q); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = clamp(y / ho, 0, 1), d = Math.hypot((x - mx) * .8, y - my); let t = M.fendu ? v ** 1.6 * .4 + Math.max(0, 1 - d / (120 + up * .3)) ** 1.6 * .3 : v ** 1.2 * .66 + Math.max(0, 1 - d / (110 + up * .4)) ** 1.6 * .34;
      if (M.fendu) { const e = ecart(x, y), a = Math.abs(e), l = 5.5 - v * 3.5 + (noise(3, y * .22) - .5) * 4; t += Math.max(0, 1 - a / (30 + v * 26)) ** 1.5 * .42; if (a < l) t = 1; else if (a < l + 2) t = Math.max(t, .84); else if (noise(e * .16 - y * .03, y * .035) > .64) t += .07; }
      const q = t * n, k = Math.floor(q); s.px[y * W + x] = c32(M.ciel[clamp(k + (q - k > .84 + (bayer(x, y) - .5) * .3 ? 1 : 0), 0, n - 1)]);
    }
    if (M.fendu) { for (const [i, a, l] of [[1, 2.6, 34], [2, .5, 40], [3, 2.9, 46], [4, .2, 30], [5, 2.7, 26]]) { let [x, y] = G[i], b = a; for (let j = 0; j < l; j++) { b += (noise(i * 7, j * .5) - .5) * .9 + (a - b) * .2; x += Math.cos(b); y += Math.sin(b) * .8; s.set(x, y, M.astre[j < l * .4 ? 0 : 2]); if (j < l * .55) s.set(x, y + 1, M.astre[1]); } } } // ramifications
    else for (let y = -R - 9; y <= R + 9; y++) for (let x = -R - 9; x <= R + 9; x++) { const d = Math.hypot(x + .5, y + .5); if (d > R) s.mixAt(mx + x, my + y, M.astre[1], d < R + 1.6 ? .7 : d < R + 5 ? .4 : d < R + 9 ? .2 : 0); else s.set(mx + x, my + y, M.astre[d < R * .7 ? 0 : 1]); }
    return s;
  }

  /* un forgeron de pierre, haut comme une tour. h : hauteur ; f : -1 le retourne ; pose : 'repos' (le marteau sur l'épaule) ou
     'leve' (le marteau dressé). lit : +1 lumière à droite. P : ombre, plein, clair, arête. Chaque pan a son ton, comme une taille au ciseau */
  function statue(h, P, pose, f, lit) {
    const u = h / 100, W = Math.ceil(118 * u), H = Math.ceil(h * 1.4), s = new Surf(W, H, false), cx = W / 2, L2 = lit * f, T = (L) => L.map(([x, y]) => [cx + x * u * f, H + y * u]);
    const pl = (L, b) => plein(s, T(L), (x, y) => P[clamp(Math.floor(b + 1 + (noise(x * .1, y * .07) - .5) * 1.1 + (bayer(x, y) - .5) * .12), 0, 2)]), tr = (c, ...L) => { const Q = T(L); for (let i = 0; i + 1 < Q.length; i++) s.line(...Q[i], ...Q[i + 1], c); };
    const g = L2 > 0 ? 0 : 1, d = 1 - g; // tons du côté gauche et du côté droit du corps
    if (pose === 'leve') { pl([[-23, -70], [-8, -76], [-16, -107], [-32, -103]], g + .1); pl([[-33, -102], [-16, -107], [-8, -121], [-20, -130]], g + .5); pl([[-14, -120], [-12, -127], [20, -133], [21, -127]], .9); pl([[-21, -119], [-19, -131], [-9, -132], [-8, -119]], d + .5); pl([[7, -120], [10, -143], [38, -138], [35, -115]], .2 + d); pl([[7, -120], [10, -143], [16, -142], [13, -119]], g); } // bras, manche, tête du marteau
    else { pl([[-30, -92], [-26, -98], [19, -58], [15, -53]], .8); pl([[-45, -92], [-32, -110], [-17, -99], [-30, -81]], g + .3); pl([[-45, -92], [-32, -110], [-28, -107], [-41, -89]], .2 + g); } // le marteau pèse sur l'épaule
    pl([[-17, -8], [-2, -8], [-1, -46], [-14, -48]], g); pl([[2, -8], [18, -8], [15, -48], [0, -46]], d); pl([[-13, -50], [0, -50], [1, -13], [-6, -18], [-14, -14]], g + .4); pl([[0, -50], [14, -50], [17, -14], [9, -17], [1, -13]], d + .5); // jambes, tablier de cuir
    pl([[-13, -46], [1, -46], [1, -80], [-19, -78], [-22, -66]], g); pl([[1, -46], [14, -46], [22, -66], [19, -78], [1, -80]], d + .3); pl([[-15, -52], [16, -52], [15, -46], [-14, -46]], -.5); pl([[-3, -53], [4, -53], [4, -45], [-3, -45]], 1.2); // torse, ceinture, boucle
    pl([[-27, -70], [-25, -80], [-12, -83], [-10, -72], [-17, -66]], g + .3); pl([[11, -73], [13, -83], [26, -80], [28, -70], [18, -65]], d + .6); // épaulières
    if (pose === 'repos') { pl([[17, -70], [26, -70], [26, -56], [17, -53]], d - .3); pl([[25, -57], [18, -62], [6, -62], [6, -54], [18, -50]], d + .7); pl([[-25, -69], [-17, -67], [-17, -46], [-22, -34], [-29, -36]], g - .2); }
    else { pl([[17, -70], [27, -70], [29, -52], [21, -51]], d); pl([[21, -52], [29, -52], [25, -32], [18, -33]], d + .5); }
    pl([[-6, -78], [7, -78], [7, -84], [-6, -84]], -.6); pl([[-8, -84], [0, -84], [0, -101], [-5, -100], [-9, -94]], g); pl([[0, -84], [8, -84], [10, -94], [6, -100], [0, -101]], d + .4); pl([[-10, -96], [11, -96], [11, -92], [-10, -92]], 1.3); // cou, crâne, bandeau
    tr(P[0], [-7, -90], [-2, -89]); tr(P[0], [3, -89], [8, -90]); pl([[0, -91], [3, -91], [3, -85], [-1, -85]], 1.4); pl([[-9, -87], [10, -87], [9, -76], [4, -66], [0, -61], [-4, -67], [-8, -76]], d + .4); for (const x of [-5, -1, 3, 6]) tr(P[0], [x, -83], [x * .5, -68]); // yeux creux, nez, barbe tressée
    pl([[-30, -9], [31, -9], [35, 0], [-34, 0]], .5); tr(P[3], [-30, -9], [31, -9]);
    for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) if (s.get(x, y) && !s.get(x + lit, y) && noise(x * .2, y * .13) > .25) s.set(x, y, P[3]); // arête au soleil
    return s;
  }
  function pose(s, im, x, base, o = {}) { const X = Math.round(x - im.w / 2), Y = Math.round(base - im.h), pente = o.pente || 0; for (let y = 0; y < im.h; y++) for (let k = 0; k < im.w; k++) { const c = im.px[y * im.w + k]; if (!c) continue; const l = o.coupe ? im.h * o.coupe + (k - im.w / 2) * pente + (noise(k * .3, 5) - .5) * 9 : 1e9, haut = im.h - y > l; if (o.coupe && haut && !o.leve) continue; if (o.fente && Math.abs(k - im.w / 2 - (y - im.h * .5) * .22 + (noise(y * .2, 1) - .5) * 8) < 1.6 && y < im.h * .8) continue; s.set(X + k + (haut ? o.leve[0] : 0), Y + y - (haut ? o.leve[1] : 0), c); } }
  function colosses(M, { H: V, moon }) { // au fond, les premiers forgerons : entiers, fendus, coupés en deux et flottants
    const up = plus(V), W = 320, H = 170 + Math.round(up * .9), s = new Surf(W, H), r = rng(6), P = M.loin, b = H - 26, k = .76 + up / 220, m = moon[0];
    for (let i = 0; i < 46; i++) { const x = i * W / 46 + r() * 4, w = 6 + r() * 9, h = 12 + r() * 24 * (1 + up / 300); s.rect(x, H - 12 - h, w, h + 12, P[1]); s.rect(x, H - 12 - h, w, 1, P[2]); if (r() < .4) s.rect(x + 2, H - 16 - h, w - 4, 4, P[1]); } // la ville basse
    pose(s, statue(116 * k, P, 'repos', 1, 1), m - 56, b + 6, M.fendu ? { coupe: .1 } : { fente: 1 }); // au combat, ce socle est vide
    pose(s, statue(112 * k, P, 'leve', -1, -1), m + 50, b + 6, { coupe: .46, pente: .35, leve: [4, 8 + up * .05] });
    pose(s, statue(92 * k, P, 'repos', -1, 1), m + 146, b + 2, { coupe: .62, pente: -.4 }); pose(s, statue(96 * k, P, 'repos', 1, 1), m - 146, b + 4, { coupe: .8, pente: .5 });
    for (let i = 0; i < 22; i++) { const x = m + 50 + (r() - .5) * 50, y = b - 52 * k - r() * 14, q = 1 + r() * 3 | 0; s.rect(x, y, q, q, P[i & 1]); }
    for (let y = H - 62; y < H; y++) for (let x = 0; x < W; x++) if (s.get(x, y)) s.mixAt(x, y, M.fog, Math.floor(((y - H + 62) / 62 + (bayer(x, y) - .5) * .14) * 6) / 6 * .62);
    return s;
  }

  function aqueduc(M, { H: V, moon }) { // l'aqueduc où coulait le métal : arches, brèche, coulée refroidie dans sa chute
    const up = plus(V), W = 330, H = 74 + Math.round(up * .3), s = new Surf(W, H), r = rng(12), P = M.aque, Q = M.metal, pas = 41.25, y0 = 12, br = moon[0] + 14; // br : la brèche
    const breche = (x) => { const d = ((x - br) % W + W * 1.5) % W - W / 2; return d > -26 + noise(x, 3) * 6 && d < 34 - noise(x, 8) * 6; };
    for (let x = 0; x < W; x++) { const a = ((x % pas) + pas) % pas - pas / 2, n = Math.floor(x / pas), trou = breche(x), l = (((x - br) % W + W * 1.5) % W - W / 2) < 0 ? 1 : -1, pil = Math.abs(a) > 13.5; for (let y = y0; y < H; y++) { const voussoir = Math.hypot(a, (y - y0 - 27) * .86), vide = Math.abs(a) < 13.5 && (y > y0 + 27 || voussoir < 13.5), ruine = trou && (y < y0 + 34 + noise(x * .3, n) * 26 + (pil ? 0 : 99)); if (vide || ruine) continue; const bord = pil && y > y0 + 26 && (l > 0 ? a < 0 && a > -15.5 : a > 0 && a < 15.5), v = noise(x * .12, y * .2) + (y < y0 + 4 ? .4 : 0) - (y - y0) * .002; s.set(x, y, bord ? P[3] : voussoir < 16 && y < y0 + 28 ? P[2] : (y + (n & 1) * 3) % 9 === 0 || (x + (Math.floor(y / 9) & 1) * 6) % 12 === 0 ? P[0] : P[v > .62 ? 2 : 1]); } if (!trou) { s.rect(x, y0 - 3, 1, 3, P[2]); s.set(x, y0 - 4, P[4]); s.set(x, y0 + 5, P[0]); } }
    for (const [d, l, w] of [[-27, 38, 5], [-31, 22, 4], [34, 58, 6], [38, 30, 5], [42, 17, 3]]) for (let j = 0; j < l + up * .16; j++) { const q = j / (l + up * .16), b = Math.max(1, w * (1 - q * .8) * (.8 + noise(d, j * .2) * .5)); for (let i = 0; i < b; i++) s.set(br + d + i - b / 2, y0 - 2 + j, Q[i < 1 ? 0 : i > b - 1.6 ? 3 : i > b * .5 ? 2 : 1]); } // coulées figées
    for (let i = 0; i < 26; i++) { const x = r() * W; if (!breche(x)) tuft(s, r, x, y0 - 4, 2 + r() * 4, 3, [P[1], P[2], P[3]]); }
    for (let y = H - 44; y < H; y++) for (let x = 0; x < W; x++) if (s.get(x, y)) s.mixAt(x, y, M.fog, Math.floor(((y - H + 44) / 44 + (bayer(x, y) - .5) * .14) * 5) / 5 * .5);
    return s;
  }

  const GLYPHES = [['..a..', '.aaa.', 'a.a.a', '..a..', '..a..', '.a.a.', 'a...a'], ['a...a', 'aa..a', 'a.a.a', 'a..aa', 'a...a', '..a..', 'aaaaa'], ['aaaaa', 'a...a', 'a.a.a', '..a..', '.aa..', '..a..', '..aa.'], ['..a..', '.a.a.', 'a.a.a', '.a.a.', '..a..', 'a.a.a', '..a..'], ['a.a.a', 'a.a.a', '.aaa.', '..a..', 'aaaaa', '..a..', '..a..']];
  const graver = (s, k, x, y, c) => motif(s, GLYPHES[k % 5], Math.round(x) - 2, Math.round(y) - 3, { a: c });
  function glyphe(M, k) { const s = new Surf(17, 19, false); for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (GLYPHES[k][j][i] === 'a') for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const d = Math.abs(x) + Math.abs(y), q = 6 + i + x, e = 6 + j + y; if (d && d < 4 && !s.get(q, e)) s.mixAt(q, e, M.rune, d < 2 ? .9 : d < 3 ? .5 : .2); } graver(s, k, 8, 9, M.coeur); return s; }

  const CASSE = (w) => (w > 30 ? .42 : .7); // profondeur d'une cassure
  /* une colonne en tambours : cannelures, joints, chapiteau ou cassure */
  function colonne(s, r, x, base, h, w, P, lit, o = {}) {
    const n = P.length - 2, sd = r() * 99, top = base - h; for (let j = 0; j < h; j++) { const y = base - j, t = j / h, b = w / 2 * (1 - t * .1), jt = Math.floor((j + sd) / 17), dec = o.casse ? (noise(jt, sd) - .5) * 3 : 0, joint = Math.floor(j + sd) % 17 === 0; for (let i = Math.round(-b); i <= b; i++) { if (o.casse && j > h - (noise(i * .22 + sd, 2) * 1.3 + (i * lit > 0 ? .3 : 0)) * w * CASSE(w)) continue; const u = i / b * lit, can = Math.abs(((i + 40) % 5) - 2) / 2; let v = .36 + u * .42 - (can > .9 ? .16 : 0) + (noise((x + i) * .3 + sd, y * .16) - .5) * .34 + (bayer(i + 40, y) - .5) * .08; if (joint) v -= .3; s.set(x + i + dec, y, P[clamp(Math.floor(v * n), 0, n - 1)]); } if (!(o.casse && j > h - w * CASSE(w))) s.set(x + dec + (lit > 0 ? Math.floor(b) : Math.round(-b)), y, P[joint ? n - 1 : noise(sd, j * .3) > .4 ? n + 1 : n]); }
    taille(s, r, x - w * .64, base - 6, w * 1.28, 7, P, lit); if (!o.casse) { taille(s, r, x - w * .58, top - 5, w * 1.16, 6, P, lit); taille(s, r, x - w * .72, top - 12, w * 1.44, 8, P, lit); }
  }
  function enclume(s, r, x, base, k, P, lit) { // cyclopéenne : une forge entière tiendrait dessus
    const f = lit, T = (L) => L.map(([a, b]) => [x + a * k * f, base + b * k]), n = P.length - 2, pl = (L, b) => plein(s, T(L), (X, Y, q) => P[clamp(Math.floor((b + (q - .5) * lit * .5 + (noise(X * .13, Y * .3) - .5) * .5) * n), 0, n - 1)]);
    pl([[-19, 0], [20, 0], [15, -9], [-14, -9]], .42); pl([[-13, -8], [14, -8], [12, -24], [-11, -24]], .34); pl([[-25, -40], [22, -40], [22, -23], [17, -19], [-15, -19], [-25, -27]], .5); pl([[21, -40], [44, -38], [36, -31], [28, -27], [21, -25]], .62); const [a, b] = [T([[-25, -40]])[0], T([[22, -40]])[0]], c = T([[44, -38]])[0]; for (const d of [0, 1]) { s.line(a[0], a[1] + d, b[0], b[1] + d, P[n + 1 - d]); s.line(b[0], b[1] + d, c[0], c[1] + d, P[n + 1 - d]); } s.line(...T([[-14, -9]])[0], ...T([[15, -9]])[0], P[n]);
    let [X, Y] = T([[4, -40]])[0]; for (let i = 0; i < 24 * k; i++) { X += (r() - .5) * 2.6; Y += .8; s.set(X, Y, P[0]); s.set(X + 1, Y, P[1]); } // fendue
  }
  function plante(s, r, x, y, M, n = 4) { for (let i = 0; i < n; i++) tuft(s, r, x + (r() - .5) * 12, y, 4 + r() * 6, 4, M.herbe); }

  /* le plan moyen : colonnade, enclume, arche. RUNES : les glyphes gravés, que la scène allume */
  const base = (m) => m + 24, RUNES = [[-88, 64, 0], [-88, 50, 1], [74, 74, 2], [74, 60, 3], [74, 46, 4], [-31, 20, 1], [-22, 20, 3], [146, 40, 0], [146, 26, 2]]; // x depuis l'astre, hauteur, glyphe
  function moyen(M, { H: V, moon }) {
    const up = plus(V), W = 340, H = 134 + up, s = new Surf(W, H), r = rng(31), P = M.mi, b = H - 10, cx = base(moon[0]), g = up * .62;
    for (const [d, h, w, casse] of [[-124, 78 + g * .8, 15, 1], [-88, 98 + g, 18, 0], [74, 104 + g * 1.05, 19, 0], [110, 66 + g * .5, 16, 1], [146, 88 + g * .7, 17, 1]]) colonne(s, r, cx + d, b, h, w, P, Math.abs(d) > 130 ? -Math.sign(d) : d < 0 ? 1 : -1, { casse });
    const y = b - 98 - g - 22; taille(s, r, cx - 128, y, 26, 12, P, 1); taille(s, r, cx - 102, y, 28, 12, P, 1); taille(s, r, cx - 98, y - 6, 18, 6, P, 1); taille(s, r, cx + 62, b - 116 - g * 1.05 - 10, 38, 11, P, -1); // restes d'entablement
    enclume(s, r, cx - 30, b, .92, P, 1); for (let i = 0; i < 26; i++) { const x = r() * W, w = 5 + r() * 11; taille(s, r, x, b - 3 - r() * 7, w, 5 + r() * 7, P, x < cx ? 1 : -1); } for (let i = 0; i < 30; i++) plante(s, r, r() * W, b + 3, M, 2);
    for (const [d, h, k] of RUNES) graver(s, k, cx + d, b - h, P[0]); for (let y = b; y < H; y++) for (let x = 0; x < W; x++) if (!s.get(x, y)) s.set(x, y, P[2]); return s;
  }
  function bloc(M, k) { // un bloc qui flotte : dessus éclairé, dessous arraché
    const [w, h] = [[34, 17], [21, 13], [13, 9]][k], s = new Surf(w + 6, h * 2 + 8, false), r = rng(70 + k), P = M.mi; for (let i = 0; i < w; i++) { const l = h * (.3 + noise(i * .3, k * 5) * 1.1) * Math.sin((i + .5) / w * Math.PI); for (let j = 0; j < l; j++) s.set(3 + i, 5 + h + j, P[j > l - 2 ? 0 : i > w * .6 ? 2 : 1]); } taille(s, r, 3, 6, w, h, P, k & 1 ? -1 : 1); if (k < 2) graver(s, k + 2, 3 + w / 2, 6 + h / 2, P[0]); plante(s, r, w * .5, 6, M, 2); return s;
  }

  function bord(M, seed, lit, { H: V }) { // au bord de l'écran : le grand pilier gravé, ou la colonne brisée qui se recompose dans l'air
    const up = plus(V), W = 120, H = 150 + up, s = new Surf(W, H, false), r = rng(seed), P = M.pres, b = up + 128, A = seed === 4, cx = 60 - lit * 5, h = A ? 132 + up * .72 : 96 + up * .5; colonne(s, r, cx, b, h, 42, P, lit, { casse: !A });
    if (A) { const y = b - h - 24; if (y > -20) { taille(s, r, cx - 40, y, 44, 14, P, lit); taille(s, r, cx + 4, y, 32, 14, P, lit); taille(s, r, cx - 36, y - 8, 30, 8, P, lit); for (let i = 0; i < 5; i++) plante(s, r, cx - 30 + i * 15, y, M, 2); } for (const [i, k] of BORNE) { const X = cx + lit * 8, Y = b - i; s.rect(X - 5, Y - 6, 11, 13, P[2]); s.rect(X - 5, Y - 6, 11, 1, P[0]); s.rect(X - 5, Y + 6, 11, 1, P[5]); graver(s, k, X, Y, P[0]); } }
    else for (let y = b - h - 12, k = 0; y > 4; k++) { const e = 15 + r() * 6, w = 40 - k * 4 - r() * 5, x = cx - w / 2 + (r() - .5) * 14; if (w < 14) break; taille(s, r, x, y - e, w, e, P, lit); for (let i = 0; i < 5; i++) s.rect(x + r() * w, y + 2 + r() * 5, 1 + r() * 2, 1 + r() * 2, P[2 + (i & 1)]); y -= e + 9 + r() * 8; }
    for (let i = 0; i < 10; i++) taille(s, r, 58 + (r() - .5) * 72, b - 9 + r() * 9, 6 + r() * 10, 5 + r() * 6, P, lit); for (let i = 0; i < 8; i++) plante(s, r, 30 + r() * 62, b + 2, M, 3); return s;
  }
  const BORNE = [[40, 0], [58, 3], [76, 1], [94, 4]]; // cartouches gravés du pilier : hauteur, glyphe

  function sol(M) { // grandes dalles blondes, joints herbus, rigole de métal refroidi
    const W = 360, H = 46, s = new Surf(W, H), r = rng(18), P = M.sol, Q = M.metal, R = [[4, 6], [10, 6], [16, 9], [25, 10], [35, 12]];
    R.forEach(([y, h], k) => { for (let x = -r() * 20, x0 = x; x < W + x0;) { const w = Math.min(W + x0 - x, 18 + k * 5 + r() * 20), t = r() * .2 - .1, d = r(); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = x + i + (y + j) * .5, v = .56 + t + (fbm((x + i) * .1, (y + j) * .3) - .5) * .6 + (noise((x + i) * .5, y + j) - .5) * .16 - (k === 4 ? .16 : 0); s.set(X, y + j, i < 1 || j === h - 1 ? P[0] : j === 0 ? P[v > .56 ? 5 : 4] : P[clamp(Math.floor(v * 5), 1, 4)]); } if (d < .4) { let a = x + w * .3 + y * .5, c = y + 1; for (let j = 0; j < h - 1; j++) { s.set(a, c + j, P[1]); a += (r() - .4) * 3; } } x += w; } });
    for (let x = 0; x < W; x++) { const c = Math.sin(x / W * 12.566) * .6; s.set(x, 14 + c, P[0]); s.set(x, 15 + c, Q[1]); s.set(x, 16 + c, Q[noise(x * .11, 6) > .62 ? 3 : 2]); s.set(x, 17 + c, P[5]); }
    for (let i = 0; i < 30; i++) { const x = r() * W, y = 6 + r() * 36, w = 2 + (r() * 4 | 0); s.rect(x, y, w, 1, P[5]); s.rect(x, y + 1, w, 1, P[1]); }
    for (let i = 0; i < 40; i++) tuft(s, r, r() * W, 5 + r() * 3, 4 + r() * 6, 5, M.herbe); for (let i = 0; i < 22; i++) tuft(s, r, r() * W, 38 + r() * 8, 3 + r() * 5, 4, M.herbe);
    for (const [x, f] of [[92, 1], [272, -1]]) { taille(s, r, x, 29, 13, 8, [P[0], P[1], P[1], P[2], P[3], P[5]], f); s.rect(x + (f > 0 ? 13 : -15), 32, 15, 2, M.herbe[1]); s.rect(x + (f > 0 ? 13 : -15), 32, 15, 1, M.herbe[3]); } return s; // marteaux de pierre tombés
  }
  function avant(M) { const W = 420, H = 52, s = new Surf(W, H), r = rng(47), P = M.front; for (let i = 0; i < 6; i++) { const x = i * W / 6 + r() * 30; taille(s, r, x, H - 8 - r() * 9, 14 + r() * 18, 22, [P[0], P[0], P[1], P[1], P[2], P[3]], i & 1 ? 1 : -1); } for (let i = 0; i < 70; i++) { const x = r() * W, k = noise(x * .03, 2); tuft(s, r, x, H + 1, 6 + k * 22, 5, P, .25); } for (let i = 0; i < 16; i++) { const x = r() * W, h = 20 + r() * 18; for (let j = 0; j < h; j++) { const c = x + (j / h) ** 2 * 7; s.set(c, H - j, P[1]); if (j > h - 8) s.rect(c - 1, H - j, 3, 1, P[j & 1 ? 3 : 2]); } } return s; } // folles avoines
  function ombre(M, { W, H }) { // l'ombre du Colosse, couchée vers nous
    const s = new Surf(W, H, false), im = statue(150, ['#ffffff', '#ffffff', '#ffffff', '#ffffff'], 'leve', 1, 1), c = c32(M.shade) & 0xffffff; for (let y = 0; y < 40; y++) for (let x = 0; x < W; x++) { const v = (W - 40 - x) / (W + 6), k = Math.floor(im.w * (.5 + (y - 15) / 46)), j = Math.floor(im.h * (1 - v)); if (v > 0 && j >= 0 && k >= 0 && k < im.w && im.px[j * im.w + k]) s.px[(H - 40 + y) * W + x] = ((v < .8 ? 170 : 110) << 24 | c) >>> 0; } return s;
  }

  const pieces = {
    ciel, nuages: DECOR.clouds, colosses, aqueduc, moyen, sol, avant, ombre: (M, o) => (M.fendu ? ombre(M, o) : new Surf(1, 1)), brumeA: (M) => DECOR.fogBand(M, 6), brumeB: (M) => DECOR.fogBand(M, 9, 256, 40, .7),
    g0: (M) => glyphe(M, 0), g1: (M) => glyphe(M, 1), g2: (M) => glyphe(M, 2), g3: (M) => glyphe(M, 3), g4: (M) => glyphe(M, 4), b0: (M) => bloc(M, 0), b1: (M) => bloc(M, 1), b2: (M) => bloc(M, 2),
    pA: (M, o) => bord(M, 4, 1, o), pB: (M, o) => bord(M, 4, -1, o), pC: (M, o) => bord(M, 13, 1, o), pD: (M, o) => bord(M, 13, -1, o),
    rais: (M, o) => DECOR.rays(o.W, o.H, o.moon[0], o.moon[1], M.shaft, 5.3), vig: (M, o) => DECOR.vignette(o.W, o.H, M.shade, M.fendu ? .72 : .34, 1), foot: (M, o) => DECOR.vignette(o.W, o.H, M.shade, M.fendu ? .62 : .4, 2),
  };
  /* blocs en lévitation : x, hauteur au-dessus du sol (part de l'écran en plus), taille, vitesse de défilement */
  const BLOCS = [[36, 92, .2, 1, .2], [96, 112, .5, 0, .24], [158, 98, .3, 2, .2], [204, 122, .7, 1, .22], [262, 94, .4, 0, .24], [70, 128, .85, 2, .18], [150, 120, .95, 1, .18]];
  function compose(c, { W, H, M, moon }) {
    const dy = H - 150, up = plus(H), S = W - 11, F = M.fendu, P = [[c.pA, c.pB], [c.pC, c.pD]], G = [c.g0, c.g1, c.g2, c.g3, c.g4], B = [c.b0, c.b1, c.b2], mod = (a, n) => ((a % n) + n) % n, yMoy = H - 34 - c.moyen.height;
    const feu = (t, i) => (F ? .72 + .28 * Math.sin(t * 3 + i * 1.3) : clamp(Math.sin(t * .7 - i * .9) * 1.8 - .2, 0, 1)); // au calme, un glyphe s'éveille puis passe la lumière au suivant
    const allume = (x, a, k, i, t, X, Y) => { const f = feu(t, i); if (f <= 0) return; x.globalAlpha = a * f; if (F) x.drawImage(RIG.glow(13, M.rune, .4), X - 13, Y - 13); x.drawImage(G[k], X - 8, Y - 9); x.globalAlpha = a; };
    const add = (im) => (st, cam, t, oy) => { st.ctx.globalCompositeOperation = 'lighter'; st.ctx.drawImage(im, 0, oy); st.ctx.globalCompositeOperation = 'source-over'; };
    const runes = (st, cam, t, oy) => { const x = st.ctx, a = x.globalAlpha; RUNES.forEach(([d, h, k], i) => { const X = Math.round(mod(base(moon[0]) + d - 24 - cam * .3 + 20, 340) - 20); if (X < W + 12) allume(x, a, k, i, t, X, yMoy + c.moyen.height - 10 - h + oy); }); };
    const blocs = (st, cam, t, oy) => { const x = st.ctx, a = x.globalAlpha; BLOCS.forEach(([bx, h, e, k, v], i) => { const im = B[k], X = Math.round(mod(bx - cam * v + 50, 330) - 50), Y = Math.round(H - 20 - h - up * e + Math.sin(t * (.5 + i * .07) + i * 2) * 3.4 + oy) - 12; if (X > W || Y < -40) return; x.drawImage(im, X, Y); if (k < 2) allume(x, a, k + 2, i * 2, t, X + (k ? 13 : 20), Y + (k ? 12 : 14)); }); };
    const oiseaux = (st, cam, t, oy) => { if (F) return; const x = st.ctx; x.fillStyle = M.oiseau; for (let i = 0; i < 9; i++) { const g = i < 6 ? 0 : 1, X = Math.round(mod(t * (g ? -9 : 12) + i * 11 + (i * 7) % 5 - cam * .1 + g * 140, W + 120) - 60), Y = Math.round(24 + up * .35 + g * 22 + Math.abs(i - 2.5 - g * 5) * 4 + Math.sin(t * .8 + i) * 2), b = Math.sin(t * 9 + i * 1.7), e = b > .4 ? -2 : b < -.4 ? 1 : -1; x.fillRect(X, Y, 1, 1); x.fillRect(X - 2, Y + (e >> 1), 2, 1); x.fillRect(X + 1, Y + (e >> 1), 2, 1); x.fillRect(X - 3, Y + e, 1, 1); x.fillRect(X + 3, Y + e, 1, 1); } };
    const or = (st, cam, t, oy) => { if (!F) return; const x = st.ctx, a = x.globalAlpha; for (let i = 0; i < 34; i++) { const q = (t * (.05 + (i % 7) * .008) + i * .618) % 1, X = mod(i * 53.3 + Math.sin(t * .6 + i) * 8 + t * 5, W), Y = H - 24 - q * (H - 40); x.globalAlpha = a * Math.sin(q * Math.PI) * (.5 + .5 * Math.sin(t * 4 + i * 2)); x.fillStyle = i % 4 ? M.rune : M.coeur; x.fillRect(Math.round(X), Math.round(Y + oy), i % 5 ? 1 : 2, i % 5 ? 1 : 2); } x.globalAlpha = a; };
    const bords = (st, cam, t, oy) => { const n0 = Math.floor((cam * .85 - 90) / S); for (let n = n0; n < n0 + 4; n++) { const x = Math.round(n * S - 52 - cam * .85), g = x + 60 < W / 2 ? 0 : 1, k = mod(n, 2), Y = H - 164 - up + oy; if (x > W || x < -190) continue; st.ctx.drawImage(P[k][g], x, Y); if (!k) BORNE.forEach(([h, q], i) => allume(st.ctx, st.ctx.globalAlpha, q, i + 3, t, x + 60 + (g ? -3 : 3), Y + up + 128 - h)); } };
    return {
      back: [{ c: c.ciel, still: true }, { c: c.nuages, x: 10, y: 10 + up * .2, v: -1.8, still: true }, oiseaux, { c: c.colosses, k: .05, y: H - 40 - c.colosses.height }, { c: c.brumeA, k: .1, y: H - 84, v: 2 }, { c: c.aqueduc, k: .13, x: -10, y: H - 38 - c.aqueduc.height }, add(c.rais), blocs, { c: c.brumeB, k: .2, y: H - 74, v: -3 }, { c: c.moyen, k: .3, x: -24, y: yMoy }, runes, bords, { c: c.sol, k: 1, y: 104 + dy }, ...(F ? [{ c: c.ombre, still: true }] : []), or],
      front: [{ c: c.avant, k: 1.45, x: -34, y: H - 26 }], base: M.sol[0],
    };
  }
  RIG.ZONES.ruines = { moods: { calme: AUBE, boss: FENDU }, parts: pieces, compose: (c, o) => (o.M.fendu ? cale(compose(c, o)) : compose(c, o)), astre: (W, up, boss) => (boss ? [W - 78, 92 + Math.round(up / (up > 0 ? .3 : .62)), 14] : [Math.round(W * .5), 70 + Math.round(up / (up > 0 ? .42 : .62)), 13]) };
});
