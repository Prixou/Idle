/* decor-nuit.js : la terrasse au clair de lune, derrière la fiche du héros. Une cité étagée au bord d'un lac, des cerisiers, des lanternes.
   RIG.JOBS.nuitHeros(W, H, pièce) → { w, h, px } : ciel, lune, monts, cite, eau, terrasse, cerisierG, cerisierD, avant.
   RIG.NUIT.compose(W, H) → { couches: [{ piece, x, y, parallaxe }] du fond vers l'avant, pied, lanternes, fenetres, lune, reflets } : tout est
   donné en pixels de l'image, caméra au repos. Les pièces dépassent de MARGE pixels de chaque côté : on peut les faire glisser de
   ± MARGE / parallaxe sans jamais voir leur bord. Tout est compté depuis le bas ; un écran haut montre plus de ciel et plus d'étages. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Surf, c32, hex, rng, noise, fbm, hash2, bayer, clamp, lerp, foliage, DECOR } = RIG, { plein } = DECOR, TAU = Math.PI * 2, MARGE = 14;

  /* ---------- couleurs : tout est bleu-violet, sauf le feu et les fleurs ---------- */
  const N = {
    ciel: ['#05061c', '#080a28', '#0c1036', '#121746', '#1a2058', '#24296c', '#323480', '#454094', '#5e4fa6', '#7c62b4'],
    nue: ['#0f1240', '#191d56', '#272b70', '#3f3f90', '#6a62b8', '#a898e0', '#e4d8ff'],
    lune: ['#a8a4dc', '#ccc8ee', '#e8e4f8', '#f8f6ff', '#ffffff'],
    monts: ['#12143e', '#1a1d52', '#262a6a', '#3a3c86', '#5a56a8', '#8c84cc'], bois0: ['#080a24', '#0d1030', '#13173e', '#1c2150'],
    tuile: ['#070818', '#0f122c', '#181f46', '#243062', '#374a88', '#5a76b8', '#98bcec'],
    bois: ['#0c0716', '#170c24', '#281432', '#40203c', '#613242', '#8c4c44', '#c07a4c'], laque: ['#1c0818', '#340e22', '#58162a', '#842430', '#b23c34', '#e06a40'],
    platre: ['#14163c', '#20235a', '#30367a', '#484f9a', '#6a74bc', '#98a6e0'], pierre: ['#0c0d28', '#15183c', '#212552', '#32386c', '#4c548c', '#7480b4'],
    or: ['#4a2416', '#8c4c18', '#cc8428', '#f4c04c', '#fff0a0'], feu: ['#6e2618', '#b8481a', '#ee7a22', '#ffae3c', '#ffd86c', '#fff4bc'], papier: ['#4a0c1c', '#861622', '#bc2828', '#e64430', '#ff7844', '#ffcc84'],
    fleur: ['#2c1048', '#4a1a62', '#742a7e', '#a63e94', '#d85ea8', '#f68cc4', '#ffc0e2', '#fff0fa'], rose: ['#241046', '#3c1a5c', '#5e2a78', '#8a4094', '#b85cac', '#e08cc8'],
    ecorce: ['#080512', '#120a20', '#1f1230', '#321d42', '#4a2e56', '#6e4c74', '#a084a8'], drap: ['#2c0818', '#4e0e20', '#7c1628', '#ac2230', '#d63c38', '#f46a4c'],
    eau: ['#070924', '#0b0e32', '#111643', '#1a2058', '#262c70', '#38398a', '#504aa2'], pont: ['#0c0818', '#170f28', '#241738', '#362248', '#4c3058', '#6a4668', '#94687c'],
  }, BRUME = '#3a3a88';
  const E = (r, g, b) => (0xff000000 | clamp(b, 0, 255) << 16 | clamp(g, 0, 255) << 8 | clamp(r, 0, 255)) >>> 0, MEMO = {};
  /* une rampe en entiers, plus ou moins noyée dans la brume du lac */
  function R(nom, voile = 0) { const k = nom + voile; if (MEMO[k]) return MEMO[k]; const f = hex(BRUME); return (MEMO[k] = N[nom].map((h) => { const c = hex(h); return E(lerp(c[0], f[0], voile), lerp(c[1], f[1], voile), lerp(c[2], f[2], voile)); })); }
  const mele = (p, q, k) => E(lerp(p & 255, q & 255, k), lerp(p >> 8 & 255, q >> 8 & 255, k), lerp(p >> 16 & 255, q >> 16 & 255, k));
  const ton = (P, v) => P[clamp(Math.floor(v * P.length), 0, P.length - 1)], rond = Math.round;

  /* ---------- la mise en place ---------- */
  function plan(W, H) {
    const tel = W < 300, pied = H - (tel ? 26 : 34), bord = H - (tel ? 41 : 55), prof = rond(tel ? clamp(H * .11 + 4, 16, 42) : clamp(34 + (H - 230) * .17, 18, 60)), rive = bord - prof, r = rond(tel ? clamp(rive * .085 + 4, 9, 22) : clamp(rive * .11 + 9, 14, 34));
    return { W, H, tel, pied, bord, rive, lune: [rond(W * (tel ? .415 : .555)), rond(Math.max(r + 5, rive * (tel ? .26 : .27))), r], coin: rond(W * (tel ? .9 : .69)), mat: rond(W * (tel ? .8 : .705)), donjon: rond(W * (tel ? .585 : .645)) };
  }
  class Feuille extends Surf { constructor(w, h, ox = 0) { super(w, h, false); this.ox = ox; this.fen = []; this.lam = []; } i(x, y) { x = Math.floor(x) + this.ox; y = Math.floor(y); return x < 0 || y < 0 || x >= this.w || y >= this.h ? -1 : y * this.w + x; } }
  const feuille = (L, h = L.H, sec) => (sec ? new Feuille(0, 0, 0) : new Feuille(L.W + MARGE * 2, h, MARGE)); // « sec » : on ne peint rien, on relève seulement fenêtres et lanternes ; les tirages au sort doivent donc être les mêmes dans les deux cas

  /* une lampe réchauffe ce qui l'entoure, par paliers tramés */
  function bain(s, x, y, r, k = 1, c = [255, 132, 44], ry = r) { if (!s.w) return; for (let j = Math.floor(y - ry); j <= y + ry; j++) for (let i = Math.floor(x - r); i <= x + r; i++) { const n = s.i(i, j); if (n < 0 || !(s.px[n] >>> 24)) continue; const d = Math.hypot((i - x) / r, (j - y) / ry); if (d >= 1) continue; const p = s.px[n], q = Math.ceil((1 - d) * 5 + (bayer(i, j) - .5) * .9) / 5 * k, a = p & 255, b = p >> 8 & 255, e = p >> 16 & 255, l = .12 + (a + b + e) / 430; if (q > 0) { const m = 1 - Math.max(0, a + b + e - 330) / 440; s.px[n] = (p & 0xff000000 | (E(a + c[0] * q * l * m, b + c[1] * q * l * m, e * (1 - q * .22) + c[2] * q * l) & 0xffffff)) >>> 0; } } }

  /* ---------- le ciel, la lune ---------- */
  function ciel(L) {
    const s = feuille(L), { W, H, rive, lune: [lx, ly, lr] } = L, C = R('ciel'), U = R('nue'), n = C.length, w = s.w, voile = new Uint8Array(w * H), haut = Math.min(rive, 260);
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const X = x - MARGE, d = Math.hypot(X - lx, (y - ly) * 1.15), v = clamp(1 - (rive - y) / haut, 0, 1), t = clamp(v ** 1.25 * .74 + .5 * Math.exp(-d / (lr * 3.1)) + (noise(X * .013 + 5, y * .045) - .5) * .13 - Math.abs(X / W - .5) * .1, 0, .999) * (n - 1), k = Math.floor(t); s.px[y * w + x] = C[k + (t - k > .5 + (bayer(x, y) - .5) * .8 ? 1 : 0)]; }
    for (let i = 0; i < w * rive / 105; i++) { const x = Math.floor(hash2(i, 91) * w), y = Math.floor(hash2(i, 17) ** 1.25 * rive * .92), h = hash2(i, 44), d = Math.hypot(x - MARGE - lx, y - ly); if (d < lr * 2.2) continue; const c = h > .9 ? '#ffffff' : h > .62 ? '#a8b0f0' : h > .3 ? '#6468b8' : '#42468e'; s.px[y * w + x] = c32(c); if (h > .965) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) s.set(x - MARGE + a, y + b, '#6f78cc'); }
    // des nuages fins, étirés, ourlés de lumière du côté de la lune
    const D = (x, y) => { const Y = y - rive * .62; return fbm(x * .0105 + 40, y * .062 + 3) + (noise(x * .07, y * .22) - .5) * .13 - Math.abs(Y) / rive * .16; };
    for (let y = 2; y < rive; y++) for (let x = 0; x < w; x++) { const q = D(x, y); if (q > .55) voile[y * w + x] = q > .66 ? 3 : q > .6 ? 2 : 1; }
    for (let y = 2; y < rive; y++) for (let x = 0; x < w; x++) { const i = y * w + x, q = voile[i]; if (!q) continue; const X = x - MARGE, dx = lx - X, dy = ly - y, d = Math.hypot(dx, dy) || 1, pres = Math.exp(-d / (lr * 3.6)), sx = Math.abs(dx) > Math.abs(dy) * 2 ? Math.sign(dx) : 0, sy = sx ? 0 : Math.sign(dy), or = voile[i + sx + sy * w] === 0 || (sy <= 0 && !voile[i - w]); const v = .35 + pres * 3 + (or ? .5 + pres * 3.4 : 0) + (q === 1 ? .7 : q === 2 ? .35 : 0) + (y / rive) * 1.2 + (bayer(x, y) - .5) * .4; s.px[i] = U[clamp(Math.floor(v), 0, 6)]; }
    return s;
  }
  function lune(L) { // le disque, ses mers, un halo en anneaux tramés, deux filets de nuage devant
    const [, , r] = L.lune, h = rond(r * 2.3), s = new Surf(h * 2, h * 2, false), P = R('lune'), halo = c32('#9a8cf0') & 0xffffff;
    for (let y = 0; y < h * 2; y++) for (let x = 0; x < h * 2; x++) { const dx = x + .5 - h, dy = y + .5 - h, d = Math.hypot(dx, dy); if (d <= r) { const m = fbm(dx / r * 1.5 + 8, dy / r * 1.5 + 4), u = (dx * .5 + dy * .62) / r; let v = 3.8 - Math.max(0, u - .15) * 1.7 - (m > .56 ? 1.5 : m > .5 ? .8 : 0) - (d > r - 1.2 && u > .1 ? 1 : 0) + (bayer(x, y) - .5) * .5; for (const [a, b, c] of [[-.38, .42, .13], [.3, -.42, .1], [.12, .5, .08]]) { const e = Math.hypot(dx / r - a, dy / r - b) / c; if (e < 1) v -= dy / r - b < 0 ? 1.1 : -.4; } s.px[y * h * 2 + x] = P[clamp(Math.floor(v), 0, 4)]; continue; }
      const q = Math.ceil((1 - (d - r) / (h - r)) * 5 + (bayer(x, y) - .5) * .8); if (q > 0 && d < h) s.px[y * h * 2 + x] = ((q * q * 5.4 | 0) << 24 | halo) >>> 0; }
    const U = R('nue'); for (const [y0, x0, l, e] of [[h + r * .5, h - r * 1.5, r * 2.1, 1.7], [h + r * .72, h - r * .4, r * 1.9, 1.3], [h - r * .52, h + r * .1, r * 1.4, 1]]) for (let i = 0; i < l; i++) { const k = Math.sin(i / l * Math.PI) * e * (.6 + noise(i * .2, y0) * .9); for (let j = 0; j < k; j++) s.set(x0 + i, y0 - j, U[j + 1 >= k ? 5 : 4]); }
    return s;
  }

  /* ---------- les montagnes et la rive d'en face ---------- */
  function chaine(s, L, pics, P, sd, neige, brumeY, ct = 1) { // chaque pic : [x, sommet, pente]. L'arête descend en zigzag : un versant prend la lune, l'autre non
    const [lx] = L.lune; for (let X = -MARGE; X < L.W + MARGE; X++) {
      let y0 = 1e9, k = 0; for (let i = 0; i < pics.length; i++) { const [px, py, pe] = pics[i], y = py + Math.abs(X - px) * pe * (.86 + noise(X * .05 + i * 9, sd) * .3) + (noise(X * .19 + sd, i) - .5) * 5; if (y < y0) { y0 = y; k = i; } } y0 = rond(y0); const [px, py] = pics[k], cote = lx < px ? -1 : 1;
      for (let y = Math.max(0, y0); y < L.rive; y++) { const e = y - py, ar = px + (noise(e * .11 + k * 5, sd) - .5) * e * .44 + (Math.floor(e / 5) % 3 - 1) * 1.6, d = (X - ar) * cote, st = noise((X - px) * .13 + e * (d > 0 ? -.1 : .1) * cote + k, e * .035 + sd) - .5, fond = clamp((brumeY - y) / 46, 0, 1); let v = 2 + (d > 0 ? .95 : -.95) * ct + st * 2.6 * ct + (Math.abs(d) < 1.4 ? .8 * ct : 0) + (1 - fond) * .9; if (neige && e < neige + noise(X * .3, k) * neige * .8 - Math.abs(d) * .12) v += d > 0 ? 1.6 : .9; if (y === y0) v += 1; s.px[y * s.w + X + MARGE] = P[clamp(Math.floor(v + (bayer(X + MARGE, y) - .5) * .34), 0, 5)]; }
    }
  }
  function pin(s, x, b, h, P, lit) { const w = h * .23; for (let j = 0; j < h; j++) { const t = j / h, l = Math.max(.5, w * t * (.62 + ((j * 1.0) % 5) / 5 * .55)); for (let i = -Math.floor(l); i <= l; i++) s.set(x + i, b - h + j, P[i * lit > l * .35 ? 2 : i * lit > -l * .3 ? 1 : 0]); } }
  function monts(L) {
    const s = feuille(L, L.rive + 6), { W, rive: b, tel } = L, lx = L.lune[0], f = (k) => b - (b - 6) * k;
    chaine(s, L, tel ? [[W * .04, f(.52), .95], [W * .42, f(.4), .7], [W * .92, f(.62), .9]] : [[W * .07, f(.5), .74], [W * .245, f(.62), .86], [W * .36, f(.44), .66], [W * .56, f(.42), .5], [W * .8, f(.66), .8], [W * 1.02, f(.5), .8]], R('monts', .3), 3, 16, b);
    for (let y = rond(b - (b - 6) * .34); y < b; y++) for (let x = 0; x < s.w; x++) { const v = (y - b + (b - 6) * .34) / ((b - 6) * .34), n = fbm(x * .02, y * .08 + 7); if (v * 1.1 + n - .5 > .55 + bayer(x, y) * .34) s.px[y * s.w + x] = c32(v + n > 1.25 ? '#4a4498' : '#3a3888'); } // la brume dort au pied
    chaine(s, L, tel ? [[W * .2, f(.27), .4], [W * .75, f(.3), .5]] : [[W * .02, f(.36), .42], [W * .19, f(.2), .3], [W * .43, f(.25), .32], [W * .7, f(.3), .3], [W * .95, f(.3), .4]], R('monts', .06), 11, 0, b, .55);
    const P = R('bois0', .1), Q = R('bois0', .34); for (let i = 0, x = -MARGE; x < W + MARGE; i++) { x += 3 + hash2(i, 3) * 6; const g = noise(x * .02, 5); if (g > .3) pin(s, x, b - 2 - g * 10, 9 + hash2(i, 8) * 9, Q, lx < x ? -1 : 1); }
    for (let i = 0, x = -MARGE; x < W + MARGE; i++) { x += 2 + hash2(i, 5) * 5; pin(s, x, b + 4, 6 + hash2(i, 9) * 10 + noise(x * .03, 2) * 6, P, lx < x ? -1 : 1); } s.rect(-MARGE, b - 2, W + MARGE * 2, 8, P[0]);
    return s;
  }

  /* ---------- bâtir : toits recourbés, pans de papier, balcons ---------- */
  /* w : demi-largeur à l'égout ; rw : demi-largeur du faîte ; leve : relevé des pointes ; lit : −1 la lune est à gauche */
  function toit(s, cx, y, w, h, rw, T, o = {}) {
    if (!s.w) return; const lv = o.leve == null ? Math.max(1.4, w * .1) : o.leve, n = o.n || Math.max(3, rond(w / 2.1)), lit = o.lit || -1, p = 1.85, sd = cx * .7 + y;
    for (let x = Math.floor(cx - w); x <= cx + w; x++) { const d = x + .5 - cx, a = Math.abs(d); if (a > w) continue; const up = lv * (a / w) ** 4, t0 = a <= rw ? 0 : ((a - rw) / (w - rw)) ** (1 / p), ya = rond(y + h * t0 - up), yb = rond(y + h - up);
      for (let Y = ya; Y <= yb; Y++) { const t = clamp((Y + up - y) / h, 0, 1), hw = Math.max(a, rw + (w - rw) * t ** p), q = d / hw * n + 60, f = q - Math.floor(q); let v = .37 + (d * lit > 0 ? .13 : -.05) + (.5 - t) * .12 + (f < .36 ? .14 : f > .72 ? -.15 : 0) + (noise(x * .22 + sd, Y * .3) - .5) * .2; if (Y === ya) v = d * lit > -w * .3 ? .93 : .62; else if (Y === yb) v = .05; else if (Y === yb - 1 && h > 6) v = x & 1 ? .72 : .36; s.set(x, Y, ton(T, v)); } }
    for (const g of [-1, 1]) { const X = cx + g * w, Y = y + h - lv; s.set(X, Y - 1, ton(T, g * lit > 0 ? .98 : .7)); if (w > 16) { s.set(X + g, Y - 2, ton(T, g * lit > 0 ? .98 : .7)); s.set(X + g, Y - 1, ton(T, .5)); } } // la pointe
    const e = w > 22 ? 2 : 1; for (let k = 0; k < e; k++) s.rect(rond(cx - rw - 1), y - k - 1, rond(rw * 2 + 2), 1, ton(T, k === e - 1 ? .95 : .5)); if (w > 9) for (const g of [-1, 1]) { const X = rond(cx + g * (rw + 1)) - (g > 0 ? 1 : 0); s.set(X, y - e - 1, ton(T, .95)); if (w > 22) { s.set(X + g, y - e - 2, ton(T, .95)); s.set(X, y - e - 2, ton(T, .7)); s.set(X + g, y - e - 1, ton(T, .5)); } }
  }
  /* un fronton recourbé posé sur un toit */
  function fronton(s, cx, y, w, h, T, B, on) { if (!s.w) return; for (let j = 0; j < h; j++) { const l = (j / h) ** 1.35 * w; for (let i = Math.ceil(-l); i <= l; i++) { const b = l - Math.abs(i); s.set(cx + i, y + j, b < 1.2 ? ton(T, i < 0 ? .95 : .66) : b < 2.4 ? ton(T, .2) : ton(B, .24 + (((i + 40) % 3) === 0 ? -.12 : 0))); } } if (on) { s.rect(cx - 1, y + h - 6, 3, 3, R('feu')[4]); s.set(cx, y + h - 7, R('feu')[3]); } s.set(cx, y - 1, ton(T, .95)); s.set(cx, y - 2, R('or')[3]); for (const g of [-1, 1]) s.set(cx + g * (w + 1), y + h - 2, ton(T, .9)); }

  /* une fenêtre de papier : le feu derrière, les petits bois devant. dessin 0 : grille, 1 : barreaux, 2 : grands panneaux */
  function fenetre(s, x, y, w, h, on, o = {}) {
    x = rond(x); y = rond(y); w = rond(w); h = rond(h); s.fen.push([x + w / 2, y + h / 2, w, h, on ? 1 : 0]); if (!s.w) return; const F = R('feu', (o.voile || 0) * .5), T = R('tuile', o.voile || 0), B = R('bois', o.voile || 0), sd = x * 3 + y, dn = o.dessin || 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = .55 + (noise(i * .16 + sd, j * .2) - .5) * .5 - Math.abs(i / w - .5) * .34 + (j / h) * .24; s.set(x + i, y + j, on ? ton(F, clamp(v + .06, .34, .99)) : ton(T, .2 + (i + j * 2 + sd) % 11 / 70)); }
    if (w > 5) { const pw = dn === 2 ? Math.max(5, rond(w / 2)) : dn === 1 ? 2 : 3, ph = dn === 1 ? 99 : dn === 2 ? 5 : 4; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const g = i % pw === pw - 1 && i < w - 1, z = j % ph === ph - 1 && j < h - 1; if (g || z) s.set(x + i, y + j, on ? (dn === 2 && g ? B[2] : F[g ? 1 : 2]) : T[g ? 1 : 2]); } }
    else if (w > 2 && h > 3) { s.rect(x + (w >> 1), y, 1, h, on ? F[1] : T[1]); }
    if (on && o.ombre && w > 9 && h > 11) { const c = B[2], X = x + rond(w * .4), Y = y + h; if (o.ombre === 1) { s.rect(X - 2, Y - 6, 6, 6, c); s.rect(X - 1, Y - 7, 4, 1, c); s.rect(X, Y - 10, 3, 3, c); s.set(X + 1, Y - 11, c); } else { s.rect(X, Y - 4, 3, 4, c); s.set(X + 1, Y - 5, c); s.line(X + 1, Y - 5, X + 4, Y - 10, c); s.set(X + 3, Y - 9, c); s.set(X + 5, Y - 10, c); s.set(X, Y - 7, c); s.set(X, Y - 8, c); } } // une silhouette, un rameau dans un vase
  }
  function garde(s, x0, x1, y, h, P, pas = 9) { // garde-corps : lisse, barreaux, poteaux à tête
    if (!s.w) return; x0 = rond(x0); x1 = rond(x1); y = rond(y); for (let x = x0; x < x1; x++) { s.set(x, y - h, ton(P, .74)); s.set(x, y - h + 1, ton(P, .2)); if (h > 6) s.set(x, y - (h >> 1), ton(P, .34)); s.set(x, y - 1, ton(P, .5)); s.set(x, y, ton(P, .3)); s.set(x, y + 1, ton(P, .08)); if ((x - x0) % 3 === 1 && h > 4) for (let j = 2; j < h - 1; j++) if (h <= 6 || j < h >> 1) s.set(x, y - j, ton(P, .16)); }
    for (let x = x0; x <= x1; x += pas) { s.rect(x, y - h - 1, 2, h + 2, ton(P, .4)); s.rect(x, y - h - 2, 2, 1, ton(P, .92)); }
  }
  const lampion = (s, x, y, t, rg, voile = 0, rouge = 0) => { // une lanterne de papier : t demi-largeur
    x = rond(x); y = rond(y); s.lam.push([x + .5, y + t * 1.1, rg]); if (!s.w) return; const F = rouge ? R('papier') : R('feu', voile * .4), B = R('bois', voile), O = R('or', voile), h = rond(t * 2.3); if (t < 2.4) { s.rect(x - 1, y, 3, 1, B[1]); s.rect(x - 1, y + 1, 3, 3, F[4]); s.set(x, y + 2, F[5]); s.set(x - 1, y + 3, F[2]); s.set(x + 1, y + 3, F[2]); s.rect(x - 1, y + 4, 3, 1, B[2]); return; }
    for (let j = 0; j < h; j++) { const u = (j + .5) / h * 2 - 1, l = t * Math.sqrt(1 - u * u * .74); for (let i = Math.ceil(-l - .5); i < l + .5; i++) { const a = Math.abs(i) / (l + .5), v = .98 - a * a * .62 - Math.abs(u) * .2 - (j % 3 === 2 ? .17 : 0) + (i < 0 ? .03 : -.04); s.set(x + i, y + j + 1, ton(F, clamp(v, .18, .99))); } }
    const c = rond(t * .62); s.rect(x - c, y - 1, c * 2 + 1, 2, B[2]); s.rect(x - c, y - 1, c * 2 + 1, 1, O[2]); s.rect(x - c, y + h + 1, c * 2 + 1, 2, B[2]); s.rect(x - c, y + h + 1, c * 2 + 1, 1, O[2]); s.rect(x, y + h + 3, 1, rond(t * .8), N.drap[3]); s.set(x, y + h + 3 + rond(t * .8), O[3]); };

  const cache = (s, x0, y0, x1, y1) => { s.fen = s.fen.filter(([x, y, w, h]) => x + w / 2 <= x0 || x - w / 2 >= x1 || y + h / 2 <= y0 || y - h / 2 >= y1); }; // ce qui se bâtit devant masque les fenêtres de derrière : elles sortent du relevé
  /* une petite maison, vue de loin */
  function maison(s, r, x, b, w, h, voile, lit) {
    const T = R('tuile', voile), B = R(r() < .3 ? 'platre' : 'bois', voile), cx = x + w / 2, hr = rond(4 + w * .17), n = Math.max(1, Math.floor((w - 3) / 5)), pas = (w - 2) / n, e = Math.max(1, Math.floor(h / 8)); cache(s, x - 1, b - h - hr, x + w + 1, b);
    if (s.w) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = .32 + ((i / w - .5) * lit > 0 ? .1 : -.05) - (j < 2 ? .18 : 0) + (hash2(x + i, 4) - .5) * .1; s.set(x + i, b - h + j, ton(B, v)); }
    for (let k = 0; k < e; k++) { const y = b - h + 3 + k * 8; for (let i = 0; i < n; i++) { const q = r(); if (q < .82) fenetre(s, x + 1 + pas * (i + .5) - 1, y, q < .3 ? 3 : 2, 3, r() < .78, { voile }); } if (k < e - 1 && s.w) toit(s, cx, b - h + 6 + k * 8, w / 2 + 2, 2, w / 2 - 1, T, { lit, leve: 1 }); }
    toit(s, cx, b - h - hr, w / 2 + 3, hr + 1, w * .24, T, { lit }); if (w > 17 && r() < .5) fronton(s, rond(cx), b - h - hr + 1, 4, 5, T, B, 0);
  }
  /* la grande tour : des étages blancs qui rétrécissent, une flèche d'or */
  function donjon(s, cx, b, k, et, voile, lit) {
    const T = R('tuile', voile), P = R('platre', voile), S = R('pierre', voile), O = R('or', voile * .7); let y = b, w = rond((13 + et * 4.6) * k); const m = rond(12 * k);
    if (s.w) for (let j = 0; j < m; j++) { const l = w + 2 + (j / m) ** 1.6 * 7 * k; for (let i = Math.ceil(-l); i < l; i++) { const rg = Math.floor(j / 3), v = .36 + (i / l * lit > 0 ? .16 : -.06) + (hash2(Math.floor((i + (rg & 1) * 3) / 6) + 40, rg) - .5) * .26 - (j % 3 === 2 ? .12 : 0); s.set(cx + i, y - m + j, ton(S, v)); } } y -= m;
    for (let i = 0; i < et; i++) { const h = rond((i ? 9 : 11) * k), hr = rond((i === et - 1 ? 12 : 7.4) * k), n = Math.max(2, rond(w / 5));
      if (s.w) for (let j = 0; j < h; j++) for (let a = -w; a < w; a++) { const v = .5 + (a / w * lit > 0 ? .2 : -.14) - (j < 2 ? .3 : 0) + (noise(a * .4 + i * 7, j * .5) - .5) * .12 - ((a + w) % rond(w / n * 2) === 0 ? .2 : 0); s.set(cx + a, y - h + j, ton(P, v)); }
      for (let q = 0; q < n; q++) { const X = cx - w + (q + .5) * 2 * w / n - 1; if (hash2(q + i * 5, 77) < .84) fenetre(s, X, y - h + 3 * k, k > .9 ? 3 : 2, Math.max(3, h - 5 * k), hash2(q, i * 3 + 4) < .74, { voile }); }
      const e = w + rond(6 * k); y -= h; toit(s, cx, y - hr, e, hr, i === et - 1 ? w * .42 : w * .84, T, { lit, leve: 3 * k, n: rond(e / 2) }); if (i % 2 === 0 && i < et - 1) fronton(s, cx, y - hr - 1, rond(6 * k), rond(7 * k), T, P, 0); y -= hr - 1; w = rond(w * .78); }
    if (s.w) { s.rect(cx, y - 9 * k, 1, 9 * k, O[3]); s.rect(cx - 1, y - 3 * k, 3, 1, O[2]); s.rect(cx - 1, y - 6 * k, 3, 1, O[3]); s.set(cx, y - 9 * k - 1, O[4]); } return y;
  }
  function bosquet(s, x, y, w, h, voile, lit) { cache(s, x - w, y - h, x + w, y + h); if (s.w) foliage(s, rng(rond(x * 7 + y)), x, y, w, h, R('rose', voile), { lx: lit * .7, ly: -.7, bias: .02 }); }

  /* le pavillon du lac : la grande maison de bois au premier plan de la cité */
  function pavillon(s, cx, b, demi, et, u) {
    const T = R('tuile'), B = R('bois'), Q = R('laque'), lit = -1; let y = b, w = demi; cache(s, cx - demi - 6, b - et * 36 * u, 1e4, b + 4);
    if (s.w) { for (let x = cx - w - 4; x < cx + w + 4; x++) for (let j = 0; j < 4; j++) s.set(x, b + j, ton(B, j === 0 ? .8 : j === 3 ? .05 : .32 + (hash2(Math.floor(x / 7), j) - .5) * .1)); for (let i = 0, x = cx - w; x < cx + w; i++, x += 15) { s.rect(x, b + 4, 4, 18, B[1]); s.rect(x, b + 4, 1, 18, B[4]); s.rect(x + 1, b + 4, 3, 2, B[0]); if (i & 1) s.line(x + 4, b + 5, x + 14, b + 15, B[1]); } }
    for (let i = 0; i < et; i++) {
      const h = rond((i ? 23 : 28) * u), hr = rond((i === et - 1 ? 22 : 12) * u), bw = rond(15 * u), n = Math.max(2, rond(w * 2 / bw)), pas = w * 2 / n, x0 = cx - w;
      if (s.w) for (let j = 0; j < h; j++) for (let a = 0; a < w * 2; a++) s.set(x0 + a, y - h + j, ton(B, j < 4 ? .06 : .24 + (noise(a * .5, j * .12 + i) - .5) * .16));
      for (let q = 0; q < n; q++) { const X = x0 + q * pas, g = hash2(q + 11, i * 7 + 2), on = g < .86; fenetre(s, X + 3, y - h + 6, pas - 4, h - 8, on, { dessin: g < .3 ? 0 : g < .55 ? 1 : 2, ombre: g > .2 && g < .3 ? 1 : g > .66 && g < .74 ? 2 : 0 }); if (s.w) { for (let j = 0; j < h; j++) { s.set(X, y - h + j, Q[j < 5 ? 1 : 3]); s.set(X + 1, y - h + j, Q[j < 5 ? 0 : 2]); s.set(X + 2, y - h + j, B[1]); } s.rect(X, y - h + 4, pas, 2, Q[2]); s.rect(X, y - h + 4, pas, 1, Q[3]); } }
      if (s.w) { if (i) { garde(s, x0 - 5, cx + w + 5, y - 1, 8, R('laque'), rond(pas)); } else garde(s, x0 - 3, cx + w + 3, y, 7, B, rond(pas)); }
      y -= h; const e = w + rond(12 * u); if (s.w) for (let a = -w; a < w; a += 3) { s.set(cx + a, y + 1, B[4]); s.set(cx + a, y + 2, B[2]); s.set(cx + a + 1, y + 1, B[3]); } // chevrons
      toit(s, cx, y - hr, e, hr, i === et - 1 ? w * .5 : w * .86, T, { lit, leve: 5 * u, n: rond(e / 2.4) }); if (i === et - 1) fronton(s, cx, y - hr + 2, rond(15 * u), rond(15 * u), T, B, 1); else if (i === 0) fronton(s, rond(cx - w * .42), y - hr - 2, rond(11 * u), rond(11 * u), T, B, 1);
      for (const [q, t] of i ? [[-w - rond(7 * u), 2]] : [[-w - rond(6 * u), 3], [-rond(w * .32), 3]]) { const X = cx + q, Y = y + 2; if (s.w) s.rect(X, Y - 2, 1, 4, B[1]); lampion(s, X, Y + 2, t, t > 2 ? 22 : 15); }
      y -= hr - 2; w = rond(w * .82);
    }
    for (const [x, yy, rg] of s.lam.slice()) bain(s, x, yy, rg * 1.2, .5);
  }
  const BATI = {};
  function cite(L, sec) {
    const { W, H, tel, rive: b, donjon: dx, lune: [lx] } = L, cle = W + 'x' + H + (sec ? 's' : ''); if (BATI.cle === cle) return BATI.s; const s = feuille(L, L.bord + 2, sec), r = rng(23), coteau = rond((b - 8) * (tel ? .3 : .34)), g0 = tel ? .3 : .4, g1 = tel ? .95 : .86;
    const sol = (x) => { const u = x / W, a = clamp((u - g0) / (dx / W - g0), 0, 1), c = clamp((g1 - u) / (g1 - dx / W), 0, 1); return b - coteau * Math.min(a, c) ** 1.15; };
    // la rive gauche : quelques toits dans la brume, une petite tour
    const loin = rng(5); for (const [u, w, h] of tel ? [[.02, 20, 9], [.14, 15, 7]] : [[.015, 26, 10], [.075, 20, 16], [.125, 24, 9], [.3, 18, 8], [.345, 22, 9]]) maison(s, loin, rond(W * u), b - 4, w, h, .3, lx < W * u ? -1 : 1);
    if (s.w) { const V = R('pierre', .16), Z = R('bois0', .1); for (let x = -MARGE; x < W * g0 + 10; x++) { const y0 = b - 4 + rond((noise(x * .13, 8) - .5) * 3); for (let y = y0; y < b; y++) s.set(x, y, y === y0 ? V[4] : y === b - 1 ? Z[0] : ton(V, .16 + noise(x * .35, y * .6) * .4)); } }
    // le coteau et son donjon
    const et = tel ? clamp(Math.floor((b - coteau - 26) / 21), 2, 5) : clamp(Math.floor((b - coteau - 20) / 20), 2, 6), kd = tel ? .8 : clamp((b - coteau - 24) / (et * 17 + 26), .85, 1.35); donjon(s, dx, b - coteau + 2, kd, et, .3, -1);
    if (s.w) { const P = R('pierre', .2), V = R('bois0', .22); for (let x = rond(W * g0); x < W * g1; x++) { const y0 = rond(sol(x) + (noise(x * .2, 3) - .5) * 3); for (let y = y0; y < b + 4; y++) { const rg = Math.floor((y - b) / 13), mur = ((y - b) % 13 + 13) % 13 > 5 && noise(x * .05, rg * 3 + 9) > .34, l = Math.floor((y - b) / 3); s.set(x, y, mur ? ton(P, .3 + (hash2(Math.floor((x + (l & 1) * 3) / 6), l) - .5) * .24 - ((y - b) % 3 === 0 ? .1 : 0)) : ton(V, .4 + (noise(x * .3, y * .3) - .5) * .8)); } } }
    // les maisons montent par rangées : les plus hautes sont les plus lointaines
    const rg = Math.max(1, Math.floor(coteau / 12)); for (let k = rg; k >= 0; k--) { const y = b - k * 12, v = .06 + k / (rg + 1) * .3; for (let x = rond(W * g0) + 4 + (k & 1) * 6; x < W * g1;) { const w = rond((tel ? 11 : 13) + r() * (tel ? 8 : 13)), h = r() < .32 ? 15 : 8; if (Math.min(sol(x), sol(x + w)) <= y - 4 && (k < rg || Math.abs(x + w / 2 - dx) > 26)) { if (r() < .22) bosquet(s, x + w / 2, y - 7, w * .62, 6 + r() * 3, v * .8, -1); else maison(s, r, x, y + rond(r() * 3), w, h, v, lx < x ? -1 : 1); } else r(); x += w + (r() < .3 ? 7 : 2); } for (let i = 0; i < 3 + W / 90; i++) { const x = lerp(W * g0, W * g1, r()), h = 10 + r() * 6; if (s.w && sol(x) <= y) pin(s, x, y + 2, h, R('bois0', v), -1); } }
    // un escalier de lampes descend du donjon au lac
    for (let i = 0; i < coteau / 7; i++) { const y = b - 3 - i * 7, x = dx - 16 + Math.round(Math.sin(i * 1.1) * 5); s.lam.push([x + .5, y, 7]); if (s.w) { s.set(x, y, R('feu')[4]); s.set(x, y + 1, R('feu')[2]); bain(s, x, y, 6, .12); } }
    // le quai : une promenade de bois devant les maisons, jusqu'au pavillon
    const q0 = rond(W * (tel ? .36 : .43)), B = R('bois', .06); if (s.w) { for (let x = q0; x < W + MARGE; x++) { s.set(x, b + 1, ton(B, .74)); s.set(x, b + 2, ton(B, .4)); s.set(x, b + 3, ton(B, .1)); if ((x - q0) % 13 < 2) for (let j = 4; j < 8; j++) s.set(x, b + j, ton(B, .16)); } garde(s, q0, W * .86, b, 5, B, 13); }
    for (let x = q0 + 13; x < W * .84; x += tel ? 26 : 39) { if (s.w) s.rect(x, b - 11, 1, 11, B[1]); lampion(s, x, b - 14, 2, 13); bain(s, x, b - 12, 15, .4); }
    const demi = rond(tel ? clamp(W * .27, 40, 60) : clamp(W * .165, 66, 118)), u = tel ? clamp(b / 175, .72, 1.05) : clamp(b / 172, .82, 1.32), n = Math.max(2, Math.min(4, Math.floor((b + 8) / (40 * u)))); pavillon(s, rond(W * (tel ? 1.01 : .925)), b + (tel ? 5 : 8), demi, n, u);
    BATI.cle = cle; BATI.s = s; return s;
  }

  /* ---------- l'eau ---------- */
  function eau(L) {
    const { W, H, rive: b, lune: [lx] } = L, V = cite(L), h = H - b, s = feuille(L, h), P = R('eau'), n = P.length, w = s.w, F = R('feu'), O = [c32('#6c66c0'), c32('#a49ae4'), c32('#dcd4ff'), c32('#ffffff')];
    for (let y = 0; y < h; y++) { const t = y / Math.max(60, h), pas = .5 + t * 2.6; for (let x = 0; x < w; x++) {
      const X = x - MARGE, q = noise(X * .055 / (.5 + t) + y * 5.3, Math.floor(y / pas) * 3.1), ond = (noise(X * .03, Math.floor(y / pas) * 1.7) - .5) * (2 + t * 13); let v = .74 - t * .74 + (q - .5) * .5, c;
      const sy = Math.floor(b - 1 - y * 1.55 + ond * .3), sx = Math.floor(x + ond), m = sy > 0 && sx >= 0 && sx < w && sy < V.h ? V.px[sy * V.w + sx] : 0; c = P[clamp(Math.floor(v * n + (bayer(x, y) - .5) * .7), 0, n - 1)];
      if (m >>> 24) { const a = m & 255, g = m >> 8 & 255, e = m >> 16 & 255; if (a > 200 && g > 90 && e < 200) c = q > .3 + t * .12 ? (q > .56 ? F[4] : F[3]) : F[1]; else c = mele(mele(m, P[1], .52), P[0], clamp(t * .4, 0, .4)); }
      const lu = Math.abs(X - lx + (noise(y * .5, 9) - .5) * 9) / (5 + y * .3 + (q > .7 ? 9 : 0)); if (lu < 1 && q > .34 + lu * .3) c = O[clamp(Math.floor((q - .3) * 5.4 + (1 - lu) * 1.6 - .4), 0, 3)]; s.px[y * w + x] = c; } }
    // les fenêtres coulent sur l'eau : des traits d'or, de plus en plus larges
    const r = rng(61); for (const [x, y, fw, fh, on] of V.fen) { if (!on || fw < 3) continue; const y0 = (b - y) * .62, k = Math.min(9, 2 + fw * fh / 14); for (let i = 0; i < k; i++) { const Y = y0 + r() ** 1.6 * (10 + fh * 1.6), t = Y / 80, l = fw * (.3 + r() * .5) * (1 + t * .8), X = x + (r() - .5) * (4 + t * 9); if (Y < h) for (let j = 0; j < l; j++) s.set(X - l / 2 + j, Y, F[r() < .2 ? 5 : Y < 30 ? 4 : r() < .5 ? 3 : 2]); } }
    for (const [x, , rg] of V.lam) { if (rg < 12) continue; for (let y = 2; y < 6 + rg; y++) if (hash2(x, y) > .3) { const l = 1 + hash2(y, x) * 3; for (let i = 0; i < l; i++) s.set(x - l / 2 + i + Math.sin(y * .9) * 1.4, y + 2, F[y < rg * .5 ? 4 : 2]); } }
    for (let i = 0; i < W * h / 420; i++) { const Y = hash2(i, 31) * h, X = hash2(i, 32) * w - MARGE, l = 2 + hash2(i, 33) * (3 + Y * .16); for (let j = 0; j < l; j++) s.set(X + j, Y, P[clamp(5 - Math.floor(Y / h * 2.4) + (hash2(i, 34) > .7 ? 1 : 0), 0, 6)]); } // rides
    for (let i = 0; i < W / 7; i++) { const Y = 4 + hash2(i, 41) * (h - 4), X = hash2(i, 42) * w - MARGE; s.set(X, Y, N.fleur[5]); s.set(X + 1, Y, N.fleur[4]); } // pétales
    return s;
  }

  /* ---------- la terrasse ---------- */
  /* son bord file tout droit, puis tourne au coin et descend vers nous : au-delà, l'eau */
  const bordDe = (L, x) => (x <= L.coin ? L.bord : L.bord + (x - L.coin) * (L.tel ? 1.3 : .56));
  function terrasse(L) {
    const X0 = (x) => x / L.W, { W, H, bord, tel, coin } = L, s = feuille(L), P = R('pont'), fx = W * (tel ? .5 : .36), fy = bord - (tel ? 60 : 96);
    for (let y = bord; y < H; y++) { const k = (y - fy) / (bord - fy), prof = (1 - 1 / k) * 3; for (let x = -MARGE; x < W + MARGE; x++) { const yb = bordDe(L, x); if (y < yb) continue; const u = (x - fx) / k / (tel ? 9 : 11) + 400, c = Math.floor(u), f = u - c, lg = (tel ? 9 : 11) * k, bout = (prof * 2.3 + hash2(c, 5) * 3) % 1, e = y - yb;
      let v = .4 + (hash2(c, 9) - .5) * .2 + (noise(u * 3.1 + 7, prof * 26) - .5) * .26 + (noise(u * 9, prof * 9 + c) - .5) * .12 - (k - 1) * .16 + Math.max(0, .16 - Math.abs(X0(x) - .5) * .3); if (f * lg < 1) v = .04; else if (f * lg < 2) v += .13; if (bout < .035 * k) v -= .24; else if (bout < .07 * k) v += .08;
      if (Math.abs(f - .5) < .55 / lg && bout > .1 && bout < .1 + .03 * k) v = .06; s.set(x, y, ton(P, clamp(v, 0, .93))); if (e < 5) s.set(x, y, ton(P, e < 1 ? .98 : e < 2 ? .66 : e < 4 ? .3 : .04)); } }
    // la tranche du ponton et ses pilotis, là où l'on voit l'eau
    for (let x = coin; x < W + MARGE; x++) { const y = Math.floor(bordDe(L, x)); for (let j = 1; j < 4; j++) if (y - j >= bord) s.set(x, y - j, ton(P, j === 1 ? .1 : .02)); }
    return s;
  }
  /* la rambarde, le mât et sa bannière, une lampe de pierre */
  function rambarde(s, L) {
    const { W, H, bord, tel, coin } = L, P = R('pont'), h = tel ? 11 : 15; // au fond : basse et sombre, elle passe derrière les jambes
    for (let x = -MARGE; x < Math.min(coin, W + MARGE); x++) { s.set(x, bord - h, ton(P, .72)); s.set(x, bord - h + 1, ton(P, .34)); s.set(x, bord - h + 2, ton(P, .06)); s.set(x, bord - rond(h * .45), ton(P, .38)); s.set(x, bord - rond(h * .45) + 1, ton(P, .08)); }
    const pas = tel ? 38 : 58; for (let x = coin; x > -MARGE; x -= pas) poteau(s, x, bord + 2, h + 4, 2);
    let av = coin; for (let x = coin, d = pas * .62; x < W + 40; x += d, d *= 1.24) { const y = bordDe(L, x), k = 1 + (x - coin) / W * 2.2, hh = h * k; if (x > coin) { const y0 = bordDe(L, av), h0 = h * (1 + (av - coin) / W * 2.2); for (let X = av; X <= x; X++) { const t = (X - av) / (x - av), Y = lerp(y0, y, t), g = lerp(h0, hh, t), e = rond(2 + k); for (let j = 0; j < e; j++) { s.set(X, Y - g + j, ton(P, j === 0 ? .98 : j < e - 1 ? .5 : .06)); if (j < e - 1) s.set(X, Y - g * .5 + j, ton(P, j === 0 ? .62 : .2)); } } } if (x > coin) poteau(s, x, y + 3, hh + 5, 2 + k * .8); av = x; }
    poteau(s, coin, bord + 3, h + 6, 3);
  }
  function poteau(s, x, b, h, w) { const P = R('pont'), O = R('or'); x = rond(x); b = rond(b); h = rond(h); w = rond(w); for (let j = 0; j < h; j++) for (let i = -w; i <= w; i++) s.set(x + i, b - j, ton(P, i === -w ? .82 : i < 0 ? .5 : i === w ? .06 : .28)); s.rect(x - w - 1, b - h, w * 2 + 3, 2, ton(P, .3)); s.rect(x - w - 1, b - h, w * 2 + 3, 1, ton(P, .98)); if (w > 2) { s.rect(x - w, b - h + 5, w * 2 + 1, 1, O[1]); s.set(x - w, b - h + 5, O[3]); s.rect(x - w + 1, b - h - 1, w * 2 - 1, 1, O[1]); s.rect(x - 1, b - h - 3, 3, 2, O[2]); s.set(x - 1, b - h - 3, O[4]); } }
  /* la bannière de la forge : une étoile au-dessus d'une enclume */
  const EMBLEME = ['......a......', '......a......', '.....aba.....', '..a..aba..a..', '...a.aba.a...', '....abbba....', 'aaaabbcbbaaaa', '....abbba....', '...a.aba.a...', '..a..aba..a..', '.....aba.....', '......a......', '......a......', '.............', 'aaa.bbbbbbbbb', '.aabbbbbbbbbb', '...abbbbbbbb.', '.....abbbb...', '......abb....', '......abb....', '....aabbbb...', '...aabbbbbb..', '...aaabbbbb..'];
  function banniere(s, L) {
    const { mat: x, bord, tel, H } = L, Q = R('laque'), O = R('or'), D = R('drap'), h = rond(tel ? clamp(H * .42, 60, 118) : clamp(H * .56, 84, 190)), y0 = Math.max(10, bord - h), w = tel ? 17 : 27, lb = rond(Math.min((bord - y0) * .66, tel ? 62 : 104)), m = tel ? 2 : 3, bras = w + m + 7;
    for (let y = y0; y < bord + 4; y++) for (let i = -m; i <= m; i++) s.set(x + i, y, ton(Q, i === -m ? .86 : i < 0 ? .62 : i === m ? .12 : .36)); for (const [y, e] of [[y0 - 1, 1], [y0 + 14, 1], [bord - 8, 1]]) { s.rect(x - m - e, y, m * 2 + 1 + e * 2, 3, O[1]); s.rect(x - m - e, y, m * 2 + 1 + e * 2, 1, O[3]); } s.rect(x - 1, y0 - 5, 3, 4, O[2]); s.rect(x, y0 - 7, 1, 2, O[4]);
    s.rect(x - 7, y0 + 5, bras + 8, 3, Q[1]); s.rect(x - 7, y0 + 5, bras + 8, 1, Q[4]); s.rect(x - 8, y0 + 4, 2, 5, O[2]); s.rect(x + bras, y0 + 4, 2, 5, O[2]); s.set(x + bras, y0 + 4, O[4]); s.line(x + m + 1, y0 + 17, x + m + 9, y0 + 8, Q[2]);
    const bx = x + m + 4, by = y0 + 9; for (let j = 0; j < lb; j++) { const t = j / lb, ond = Math.sin(t * 5.2) * 2.4 * t; for (let i = 0; i < w; i++) { const u = i / w, pli = Math.sin(u * 8.6 + t * 3.4) * .5 + .5, lt = t > .93 ? Math.abs(((i + 2) % 9) - 4) / 4 * 7 * (tel ? .6 : 1) : 0; if (j > lb - 1 - lt * .9 && t > .9) continue; let v = .62 - pli * .34 - (j < 3 ? .3 : 0) + (noise(i * .3, j * .1) - .5) * .12 - t * .06; if (i === 0) v = .92; else if (i === w - 1) v = .14; s.set(bx + i + ond, by + j, ton(D, v)); if ((i === 2 || i === w - 3) && j > 3) s.set(bx + i + ond, by + j, O[pli > .5 ? 1 : 2]); } }
    const ex = bx + rond((w - 13) / 2), ey = by + rond(lb * .24); EMBLEME.forEach((l, j) => { const ond = Math.sin((ey - by + j) / lb * 5.2) * 2.4 * (ey - by + j) / lb; for (let i = 0; i < 13; i++) if (l[i] !== '.') s.set(ex + i + ond, ey + j, O[l[i] === 'a' ? 2 : l[i] === 'b' ? 3 : 4]); });
  }
  function lampePierre(s, x, b) { // une lampe de pierre, trapue, sa flamme derrière les barreaux
    const P = R('pierre'), T = R('tuile'), F = R('feu'), bloc = (y, w, h, v) => { for (let j = 0; j < h; j++) for (let i = -w; i <= w; i++) s.set(x + i, y + j, ton(P, v + (i < -w * .3 ? .24 : i > w * .4 ? -.2 : 0) + (j === 0 ? .26 : 0) + (hash2(x + i, y + j) - .5) * .14)); };
    bloc(b - 4, 9, 5, .36); bloc(b - 7, 6, 3, .42); bloc(b - 20, 3, 13, .36); bloc(b - 24, 7, 4, .44); bloc(b - 34, 5, 10, .24); s.rect(x - 3, b - 32, 7, 7, F[4]); s.rect(x - 1, b - 30, 3, 5, F[5]); s.rect(x - 3, b - 32, 7, 1, F[2]); s.rect(x - 1, b - 32, 1, 7, F[1]); s.rect(x + 2, b - 32, 1, 7, F[1]); toit(s, x + .5, b - 42, 11, 8, 2, T, { leve: 3, n: 5 }); s.rect(x - 1, b - 46, 3, 3, P[3]); s.set(x - 1, b - 46, P[5]); s.set(x, b - 47, P[4]); s.lam.push([x + .5, b - 28, 34]);
  }
  const LAMPE = (L) => (L.tel ? [rond(L.W * .1), L.pied + 6] : [rond(L.W * .632), L.bord + 9]);
  function pontComplet(L, sec) {
    if (sec) { const [x, b] = LAMPE(L); return { lam: [[x + .5, b - 28, 34]] }; } const s = terrasse(L), [x, b] = LAMPE(L); banniere(s, L); rambarde(s, L);
    for (let i = 0; i < L.W * .5; i++) { const X = hash2(i, 71) * s.w - MARGE, t = hash2(i, 72), Y = lerp(L.bord + 7, L.H, t), k = noise(X * .03, Y * .05); if (Y < bordDe(L, X) + 6 || k < .42) continue; const c = R('fleur')[hash2(i, 73) > .6 ? 5 : hash2(i, 73) > .3 ? 4 : 3]; s.set(X, Y, c); s.set(X + 1, Y, c); if (t > .5) s.set(X + 1, Y - 1, R('fleur')[6]); } // des pétales tombés
    lampePierre(s, x, b); bain(s, x, b + 6, L.tel ? 40 : 74, 1.05, [255, 130, 50], L.tel ? 14 : 24); bain(s, x, b - 28, 30, .5); return s;
  }

  /* ---------- les cerisiers ---------- */
  /* une branche : une suite de points, l'épaisseur au départ et à l'arrivée ; l'écorce tourne avec elle */
  function membre(s, pts, w0, w1, P, lx, ly, sd = 0) {
    const Q = RIG.spline(pts, false, 6); let lg = 0; for (let i = 1; i < Q.length; i++) lg += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); let d = 0;
    for (let i = 1; i < Q.length; i++) { const [x0, y0] = Q[i - 1], [x1, y1] = Q[i], l = Math.hypot(x1 - x0, y1 - y0) || .01, nx = -(y1 - y0) / l, ny = (x1 - x0) / l, f = nx * lx + ny * ly; for (let a = 0; a < l; a += .5) { const t = (d + a) / lg, w = lerp(w0, w1, t ** .8) * (1 + (noise((d + a) * .16 + sd, 3) - .5) * .5), x = lerp(x0, x1, a / l), y = lerp(y0, y1, a / l); for (let q = -w; q <= w; q += .5) { const u = q / w, v = .34 + u * f * .5 + (noise((d + a) * .05 + sd, q * .5 + 20) - .5) * .5 + (noise((d + a) * .32, q * 1.1 + sd) - .5) * .22; s.set(x + nx * q, y + ny * q, ton(P, Math.abs(u) > .86 && u * f < 0 ? .06 : v)); } } d += l; }
    return Q;
  }
  const PETALES = [['.a.', 'aba', '.a.'], ['a.a', '.b.', 'a.a'], ['.aa', 'ab.', '.a.']];
  /* une masse de fleurs : des boules de pétales, puis des fleurs entières sur l'arête éclairée */
  function fleurs(s, r, x, y, w, h, P, lx, ly, k = 1) { foliage(s, r, x, y, w, h, P, { lx, ly, bias: -.03 }); const n = w * h / 26 * k; for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * .96, dx = Math.cos(a) * d, dy = Math.sin(a) * d, q = dx * lx + dy * ly; if (q < .02 + r() * .3) continue; const m = PETALES[(r() * 3) | 0], c = q > .5 ? 7 : 6; for (let j = 0; j < 3; j++) for (let i2 = 0; i2 < 3; i2++) { const ch = m[j][i2]; if (ch !== '.') s.set(x + dx * w + i2 - 1, y + dy * h + j - 1, P[ch === 'a' ? c : 4]); } } }
  function cerisier(L, cote) { // cote −1 : à gauche, planté sur la terrasse ; 1 : à droite, sur la berge, ses rameaux entrent par le bord
    const { W, H, tel } = L, g = cote < 0, k = tel ? clamp(H / 330, .62, .94) : clamp(H / 285, .8, 1.25), w = rond((tel ? 74 : 150) * k) + MARGE, s = new Feuille(w, H, MARGE), E0 = R('ecorce'), F = R('fleur'), r = rng(g ? 17 : 29), X = (v) => (g ? v * k : w - MARGE * 2 - v * k), Y = (v) => H - v * k, lx = g ? .62 : -.62, ly = -.78, B = [];
    const br = (pts, a, b, sd) => membre(s, pts.map(([x, y]) => [X(x), Y(y)]), a * k, b * k, E0, lx, ly, sd), haut = H / k;
    if (g) { const t = tel ? .5 : clamp(W / 520, .58, 1), n = tel ? .74 : 1; // le tronc sort du plancher, se tord, et part en deux ; ses rameaux bas restent courts, pour laisser le héros seul devant le lac
      br([[1 * t, 4], [11 * t, 40], [6 * t, 78], [17 * t, 116], [12 * t, 150], [19 * t, Math.min(haut + 20, 210)], [14 * t, haut + 30]], 13 * (tel ? .66 : 1), 7, 1); br([[8 * t, 30], [16 * t, 12], [27 * t, 5]], 7, 2, 4); br([[2, 20], [6, 4], [9, -4]], 6, 3, 5);
      br([[14 * t, 112], [28 * t, 130], [44 * t, 133], [64 * t, 142]], 6, 1, 2); br([[15 * t, 150], [32 * t, 172], [54 * t, 180], [84 * t, 200], [112 * t, 204]], 6, 1.2, 3); br([[54 * t, 180], [68 * t, 174], [84 * t, 180]], 3, .8, 8);
      B.push([62, 146, 20, 10], [40, 142, 18, 10], [22, 128, 14, 8], [114, 204, 22, 11], [90, 203, 26, 13], [58, 188, 24, 12], [84, 180, 15, 8], [30, 182, 24, 14], [4, 162, 20, 14], [6, 214, 30, 16], [46, 224, 26, 13]);
      for (let y = 246, i = 0; y < haut + 30; y += 25, i++) { const e = i & 1 ? .66 : 1; br([[14 * t, y - 12], [40 * t, y], [(60 + hash2(y, 2) * 40) * e * t, y + 6]], 4, 1, y); B.push([4 + hash2(y, 1) * 10, y, 26, 15], [(44 + hash2(y, 2) * 16) * e, y + 5, 24, 12], [(84 + hash2(y, 3) * 20) * e, y + 8, 20, 9]); } for (const b of B) b[0] *= t, b[2] *= tel ? .56 : t ** .6, b[3] *= n; }
    else { const t = tel ? .42 : clamp(W / 520, .55, 1), n = tel ? .74 : 1; br([[-22, 104], [0, 116], [14 * t, 114], [26 * t, 122]], 5, 1.4, 2); br([[-22, 176], [6 * t, 188], [32 * t, 190], [58 * t, 204], [84 * t, 202]], 8, 1.4, 3); br([[32 * t, 190], [48 * t, 180], [64 * t, 180]], 3, .8, 7);
      B.push([24, 120, 16, 8], [8, 117, 18, 10], [-8, 116, 20, 13], [84, 203, 19, 9], [62, 207, 22, 11], [38, 198, 22, 12], [8, 200, 22, 15], [64, 180, 13, 6], [0, 226, 26, 15]);
      for (let y = 246, i = 0; y < haut + 30; y += 25, i++) { const e = i & 1 ? .6 : 1; br([[-20, y - 12], [20 * t, y], [(50 + hash2(y, 5) * 40) * e * t, y + 6]], 4, 1, y); B.push([4 + hash2(y, 4) * 10, y, 25, 14], [(40 + hash2(y, 5) * 18) * e, y + 5, 22, 11], [(74 + hash2(y, 6) * 14) * e, y + 8, 17, 8]); } for (const b of B) b[0] *= t, b[2] *= tel ? .54 : t ** .6, b[3] *= n; }
    B.sort((a, b) => b[0] * .3 - a[0] * .3 + (b[1] - a[1]) * .5); for (const [x, y, bw, bh] of B) fleurs(s, r, X(x), Y(y), bw * k, bh * k, F, lx, ly);
    return s;
  }

  /* ---------- tout devant : des rameaux sombres et des lanternes suspendues ---------- */
  const PENDUES = (L) => { const { W, H, tel } = L, k = clamp(H / 285, .7, 1.2); return tel ? [[W * .2, H * .17 + 6, 5, 44], [W * .955, H * .13 + 4, 4, 36, 1]] : [[W * .115, 46 * k, 8, 62], [W * .185, 26 * k, 6, 50, 1], [W * .945, 34 * k, 8, 60, 1], [W * .43, 15 * k, 4, 34]]; };
  function avant(L, sec) {
    const H0 = rond(L.H * .62), s = feuille(L, H0, sec), { W, tel } = L, E0 = R('ecorce'), F = R('fleur').slice(0, 7), r = rng(43), k = tel ? .62 : clamp(L.H / 285, .8, 1.2); F.push(F[6]);
    if (s.w) { const br = (p, a, b, sd) => membre(s, p, a * k, b * k, E0, .3, .8, sd); br([[-20, 4], [W * .06, 9 * k], [W * .13, 4 * k], [W * .22, 11 * k], [W * .3, 6 * k]], 5, 1, 1); br([[W + 20, 3], [W * .95, 11 * k], [W * .87, 6 * k], [W * .8, 10 * k]], 5, 1, 2);
      for (const [x, y, w, h] of [[-.01, 6, 36, 17], [.07, 3, 34, 12], [.14, 1, 28, 9], [.215, 5, 22, 9], [.285, 1, 20, 7], [1.01, 6, 36, 18], [.94, 2, 32, 11], [.87, 1, 24, 9], [.81, 5, 16, 7]]) fleurs(s, r, W * x, y * k, w * k, h * k, F, .1, .95, .8); }
    for (const [x, y, t, rg, rouge] of PENDUES(L)) { if (s.w) for (let j = 0; j < y; j++) s.set(rond(x), j, N.bois[j % 4 ? 2 : 4]); lampion(s, x, y, t, rg, 0, rouge); bain(s, x, y + t, rg * .9, .5); }
    return s;
  }

  const PIECES = { ciel, lune, monts, cite, eau, terrasse: pontComplet, cerisierG: (L) => cerisier(L, -1), cerisierD: (L) => cerisier(L, 1), avant };
  RIG.JOBS.nuitHeros = (W, H, piece) => { const s = PIECES[piece](plan(W, H)); return { w: s.w, h: s.h, px: piece === 'cite' ? s.px.slice() : s.px }; };

  const COMPO = {}; let ordre = [];
  function compose(W, H) {
    const cle = W + 'x' + H; if (COMPO[cle]) return COMPO[cle]; const L = plan(W, H), av = [BATI.cle, BATI.s], C = cite(L, true); [BATI.cle, BATI.s] = av; const [lx, ly, lr] = L.lune, m = -MARGE, D = cerisierL(L);
    const c = { couches: [{ piece: 'ciel', x: m, y: 0, parallaxe: 0 }, { piece: 'lune', x: lx - rond(lr * 2.3), y: ly - rond(lr * 2.3), parallaxe: .04 }, { piece: 'monts', x: m, y: 0, parallaxe: .12 }, { piece: 'cite', x: m, y: 0, parallaxe: .3 }, { piece: 'eau', x: m, y: L.rive, parallaxe: .3 }, { piece: 'cerisierD', x: W + MARGE - D, y: 0, parallaxe: .7 }, { piece: 'terrasse', x: m, y: 0, parallaxe: 1 }, { piece: 'cerisierG', x: m, y: 0, parallaxe: 1.1 }, { piece: 'avant', x: m, y: 0, parallaxe: 1.4 }],
      pied: L.pied, bord: L.bord, lune: L.lune, reflets: [0, L.rive + 2, W, L.bord], fenetres: C.fen.filter((f) => f[0] > 2 && f[0] < W - 2), lanternes: [...C.lam.map((q) => [...q, .3]), ...pontComplet(L, true).lam.map((q) => [...q, 1]), ...avant(L, true).lam.map((q) => [...q, 1.4])] };
    ordre.push(cle); if (ordre.length > 6) delete COMPO[ordre.shift()]; return (COMPO[cle] = c);
  }
  const cerisierL = (L) => { const k = L.tel ? clamp(L.H / 330, .62, .94) : clamp(L.H / 285, .8, 1.25); return rond((L.tel ? 74 : 150) * k) + MARGE; };
  RIG.NUIT = { compose, MARGE };
});
