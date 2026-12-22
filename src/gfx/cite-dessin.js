/* cite-dessin.js : Satelle, la cité des forgerons. Peintres purs, un morceau à la fois (moins de 60 ms chacun).
   Tout est peint une seule fois par ambiance : chaque matière a une rampe de jour, que l'ambiance teinte (ombres d'un côté,
   lumière de l'autre), puis les lampes réchauffent les murs autour d'elles.
   RIG.JOBS.cite(quoi, humeur, o) → { w, h, px, … } ; le reste dit à la scène où ça fume, où ça brûle, où ça brille. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { c32, hex, rng, noise, fbm, clamp, lerp, bayer, hash2, DECOR, foliage, mat, chain, spline } = RIG, { K, ACTORS } = RIG.CLIPS, TAU = Math.PI * 2;
  /* la rue mesure LONG ; ses pieds sont à la rangée HAUT de chaque morceau ; les façades partent SOCLE px plus haut ;
     le quai s'arrête à PORTE, puis vient le bassin et ses six chantiers */
  const LONG = 760, HAUT = 132, BAS = 9, SOCLE = 9, MUR = 190, PORTE = 562, PAS = 31, LOT0 = 587, SOL2 = HAUT - 2, B = HAUT - SOCLE;

  /* ---------- couleurs du plein jour, de l'ombre à la lumière ---------- */
  const JOUR = {
    pierre: ['#2e2844', '#4e4562', '#746880', '#9e9098', '#c4b4ae', '#e8dcc8'], crepi: ['#4e3448', '#7c5860', '#ac866c', '#d2b286', '#ecd2a4', '#fbeccb'], ocre: ['#4a2434', '#7a3f3c', '#a8623f', '#cc8a4e', '#e6b36c', '#f7d798'],
    brique: ['#2e1526', '#4e2330', '#76353a', '#a04e44', '#c47355', '#e6a076'], bois: ['#1e1220', '#37202a', '#573434', '#7c4e3e', '#a5724e', '#cf9c68'], cuivre: ['#123038', '#1d4c50', '#2f7068', '#4d9a84', '#7cc4a2', '#bfead0'],
    tuile: ['#2a1830', '#46263c', '#6a3846', '#93504e', '#ba735a', '#dba274'], ardoise: ['#1c1c3a', '#2c2f54', '#434a74', '#626d96', '#8a97b8', '#bccadc'], fer: ['#0e1020', '#1b1e34', '#2c3250', '#465070', '#6c7a98', '#a8b8cc'],
    or: ['#5a2c14', '#94561c', '#cc8a28', '#f0bc48', '#ffe07c', '#fff6c8'], rouge: ['#3a0c24', '#6a1630', '#a02434', '#cf3f3c', '#ec6a50', '#ffa27a'], creme: ['#6a5a6a', '#9a8a8a', '#c8b8a4', '#e6d8bc', '#f8eed2', '#fffbe8'],
    bleu: ['#14183e', '#222c62', '#34468e', '#4c6cb8', '#7698dc', '#b4cff4'], pave: ['#2a2440', '#443c58', '#655a72', '#887c8a', '#aa9ea0', '#cec2b6'], noir: ['#080a18', '#10142a', '#1a2140', '#283258', '#3e4c78', '#6478a4'],
    vert: ['#10282c', '#1d4234', '#33633a', '#588a42', '#8ab452', '#c8dc80'], paille: ['#4a2c20', '#7c5226', '#b0803a', '#d8ac54', '#f0d27c', '#fff0b0'], terre: ['#2a1c2c', '#46303a', '#684a48', '#8e6a58', '#b49070', '#d8bc94'],
  }, NOMS = Object.keys(JOUR);
  /* ---------- ambiances. lum, omb : ce que devient le blanc à la lumière et à l'ombre ; fen : part des fenêtres allumées ;
     lampe : force des lampes ; lit : côté d'où vient le jour ; rim, tint, amb : pour les gens (RIG.draw) ---------- */
  const HUMEURS = {
    aube: { ciel: ['#26285c', '#4a3f86', '#7f5a9c', '#c07a9c', '#f0a08e', '#ffc99a', '#ffe8c0'], lum: [255, 218, 188], omb: [128, 112, 188], brume: '#c99ab4', trait: '#241a40', bord: '#ffd2b0', cloud: ['#8a6aa4', '#c08cac', '#f4b8a8', '#ffe2c4'], astre: { c: ['#fff6dc', '#ffe0a8'], h: '#ffb48a', x: .24, y: 60, r: 9 }, fen: .34, lampe: .5, lit: -1, rim: [255, 206, 176], tint: [1, .93, .97], amb: 0, eau: ['#2c2c5c', '#ffb898'], shade: '#1a1236', etoiles: .4 },
    jour: { ciel: ['#2c68be', '#4088d2', '#62a6e0', '#8cc4ea', '#b8dff0', '#dcf0ec'], lum: [255, 250, 230], omb: [156, 162, 214], brume: '#a4cde6', trait: '#1c1a34', bord: '#fffbe0', cloud: ['#9cc0de', '#d4e6f0', '#ffffff', '#ffffff'], astre: { c: ['#ffffff', '#fff6c8'], h: '#fff0b0', x: .78, y: 98, r: 7 }, fen: 0, lampe: 0, lit: 1, rim: [255, 250, 225], tint: [1, 1, 1], amb: .02, eau: ['#2a6a98', '#dcf8ff'], shade: '#0c1230', etoiles: 0 },
    soir: { ciel: ['#1c1646', '#3c1f62', '#6c2a74', '#a83a6c', '#dc5656', '#fa8646', '#ffb84e', '#ffe288'], lum: [255, 172, 108], omb: [96, 60, 136], brume: '#d0606a', trait: '#170c2a', bord: '#ffb45c', cloud: ['#5c2a6c', '#a43c68', '#f07850', '#ffd078'], astre: { c: ['#fff4c0', '#ffd86a'], h: '#ff8a3c', x: .7, y: 52, r: 13 }, fen: .8, lampe: 1, lit: 1, rim: [255, 176, 96], tint: [1, .86, .86], amb: -.05, eau: ['#2a1444', '#ffa050'], shade: '#12061e', etoiles: .3 },
    nuit: { ciel: ['#050820', '#0a1032', '#111c48', '#1c2f66', '#2c4a84', '#4468a0'], lum: [136, 170, 232], omb: [50, 50, 112], brume: '#253c74', trait: '#04061a', bord: '#8ab4f4', cloud: ['#0c1434', '#182650', '#2c4478', '#7a9cd8'], astre: { c: ['#fdfbe8', '#cfdcf0'], h: '#5c86d8', x: .72, y: 96, r: 11, lune: 1 }, fen: .62, lampe: 1.1, lit: 1, rim: [130, 170, 240], tint: [.72, .78, 1], amb: -.12, eau: ['#070c28', '#6c9ce8'], shade: '#02030e', etoiles: 1 },
    pluie: { ciel: ['#28344c', '#36465e', '#485c74', '#5e7488', '#788e9c', '#94a8ae'], lum: [176, 194, 208], omb: [76, 86, 128], brume: '#6a8294', trait: '#101426', bord: '#c4d8e0', cloud: ['#303e54', '#42546a', '#586c80', '#7c909e'], astre: null, fen: .55, lampe: .7, lit: 1, rim: [176, 200, 220], tint: [.84, .9, 1], amb: -.07, eau: ['#1c2a40', '#a8c4d0'], shade: '#070a18', etoiles: 0 },
  };
  const FEU = ['#fff6c0', '#ffdc70', '#ffae3c', '#ee6a28'], mix = (a, b, k) => [0, 1, 2].map((i) => lerp(a[i], b[i], k)), ent = (c) => (0xff000000 | clamp(c[2], 0, 255) << 16 | clamp(c[1], 0, 255) << 8 | clamp(c[0], 0, 255)) >>> 0;
  /* toutes les rampes d'une ambiance, plus ou moins noyées dans la brume du lointain */
  const RAMPES = {}; function rampes(hum, voile) { const k = hum + voile; if (RAMPES[k]) return RAMPES[k]; const M = HUMEURS[hum], T = {}, f = hex(M.brume); for (const n of NOMS) T[n] = JOUR[n].map((h, i) => ent(mix(hex(h).map((v, j) => v * lerp(M.omb[j], M.lum[j], i / 5) / 255), f, voile))); T.trait = ent(mix(hex(M.trait), f, voile)); return (RAMPES[k] = T); }

  /* ---------- la feuille à dessin : pixels opaques, origine décalable ---------- */
  class Feuille {
    constructor(w, h, hum, voile = 0, ox = 0, oy = 0) { this.w = w; this.h = h; this.ox = ox; this.oy = oy; this.px = new Uint32Array(w * h); this.hum = hum; this.M = HUMEURS[hum]; this.voile = voile; this.T = rampes(hum, voile); this.fum = []; this.lam = []; this.feu = []; this.dra = []; this.roue = []; this.fen = []; }
    set(x, y, c) { x = Math.floor(x) - this.ox; y = Math.floor(y) - this.oy; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = typeof c === 'number' ? c : c32(c); return this; }
    get(x, y) { x = Math.floor(x) - this.ox; y = Math.floor(y) - this.oy; return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.px[y * this.w + x] : 0; }
    rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
    line(x0, y0, x1, y1, c) { const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) this.set(Math.round(lerp(x0, x1, i / n)), Math.round(lerp(y0, y1, i / n)), c); return this; }
    rendu() { const { w, h, px, fum, lam, feu, dra, roue, fen } = this; return { w, h, px, fum, lam, feu, dra, roue, fen }; }
  }
  /* un volume dessiné à part, puis posé avec son trait et son arête prise par le ciel */
  function volume(s, x, y, w, h, f) { x = Math.round(x); y = Math.round(y);
    const b = new Feuille(w, h, s.hum, s.voile, x, y); for (const k of ['fum', 'lam', 'feu', 'dra', 'roue', 'fen']) b[k] = s[k]; f(b); const c = hex(s.M.bord), T = s.T.trait, L = s.M.lit, a = .62 * (1 - s.voile);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = b.px[j * w + i], up = j ? b.px[(j - 1) * w + i] : 0, l = i ? b.px[j * w + i - 1] : 0, r = i < w - 1 ? b.px[j * w + i + 1] : 0; if (!p) { if (l || r || (j < h - 1 && b.px[(j + 1) * w + i])) s.set(x + i, y + j, T); continue; }
      const k = !up ? a : !(L > 0 ? r : l) ? a * .55 : 0; s.set(x + i, y + j, k ? ent(mix([p & 255, p >> 8 & 255, p >> 16 & 255], c, k)) : p); }
  }
  /* une lampe réchauffe ce qui l'entoure, par paliers */
  function bain(s, x, y, r, col = '#ffa040', k = 1) { const c = hex(col); k *= s.M.lampe * .5; if (k <= 0) return; for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) { const p = s.get(i, j); if (!p) continue; const d = Math.hypot(i - x, (j - y) * 1.1) / r; if (d >= 1) continue; const q = Math.ceil((1 - d) * 5 + (bayer(i, j) - .5) * .6) / 5 * k, R = p & 255, G = p >> 8 & 255, U = p >> 16 & 255, l = .24 + (R + G + U) / 520; s.set(i, j, ent([R + c[0] * q * l, G + c[1] * q * l, U + c[2] * q * l])); } }

  /* ---------- matériaux ---------- */
  function mur(s, x, y, w, h, P, st, o = {}) {
    const L = s.M.lit, sd = o.sd == null ? x * 7.3 + y : o.sd, rh = o.rh || (st === 'bloc' ? 5 : 3), bw = o.bw || (st === 'bloc' ? 9 : st === 'brique' ? 6 : 4), rond = o.rond || 0, om = o.ombre || 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const u = L > 0 ? (i + .5) / w : 1 - (i + .5) / w; let v = .5 + (o.b || 0) + (rond ? .3 - Math.abs(u - .66) ** 1.4 * rond : (u - .5) * .22) - j / h * .1 + (bayer(i, j) - .5) * .04; if (j < om) v -= j < om * .6 ? .3 : .16;
      if (st === 'bloc' || st === 'brique') { const row = Math.floor(j / rh), q = i + (row & 1) * (bw >> 1), jx = q % bw, jy = j % rh; v += (hash2(Math.floor(q / bw) * 13 + sd, row * 7 + sd) - .5) * .22; if (jy === rh - 1 || jx === bw - 1) v -= .17; else if (jy === 0) v += .07; }
      else if (st === 'planche') { const c = Math.floor(i / bw); v += (hash2(c * 17 + sd, 3) - .5) * .18 + (noise(c * 9 + sd, j * .22) - .5) * .2; if (i % bw === bw - 1) v -= .2; }
      else v += (noise(i * .15 + sd, j * .19) - .5) * .34 + (noise(i * .5 + sd, j * .4) - .5) * .1;
      s.set(x + i, y + j, P[clamp(Math.floor(v * 6), 0, 5)]);
    }
  }
  /* toit vu de face : le cuivre est en bandes debout, taché de brun ; la tuile en rangs */
  function toit(s, x, y, w, h, P, o = {}) {
    const ins = o.ins == null ? Math.min(w * .3, h * .7) : o.ins, L = s.M.lit, cu = P === s.T.cuivre, n = Math.max(3, Math.round(w / 6)), sd = x * 3.1;
    for (let j = 0; j < h; j++) { const k = h > 1 ? j / (h - 1) : 1, a = Math.round(x + ins * (1 - k)), b = Math.round(x + w - (o.insD == null ? ins : o.insD) * (1 - k)); for (let X = a; X < b; X++) {
      const u = (X - a + .5) / (b - a); let v = .54 + ((L > 0 ? u : 1 - u) - .5) * .34 + (k - .5) * -.14, Q = P;
      if (cu) { const f = u * n % 1, d = 1 / ((b - a) / n); if (f < d) v += .16; else if (f > 1 - d) v -= .16; if (noise(X * .16 + sd, j * .13) > .64) { Q = s.T.tuile; v -= .02; } v += (noise(X * .3 + sd, j * .3) - .5) * .16; }
      else { const r = Math.floor(j / 3), q = X + (r & 1) * 2; if (j % 3 === 2) v -= .15; if (q % 4 === 0) v -= .1; v += (hash2(Math.floor(q / 4) + sd, r * 5) - .5) * .22; }
      if (j === h - 1) v = .1; else if (j === h - 2) v += .1; if (j === 0) v += .22; s.set(X, y + j, Q[clamp(Math.floor(v * 6), 0, 5)]);
    } }
  }
  /* pignon : triangle de mur et rives du toit */
  function pignon(s, x, y, w, h, P, R, st = 'crepi') { const m = x + w / 2, bord = (j, i) => Math.abs(x + i + .5 - m) > (j + 1) / h * w / 2, av = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (bord(j, i)) av.push(x + i, y + j, s.get(x + i, y + j)); mur(s, x, y, w, h, P, st); for (let k = 0; k < av.length; k += 3) s.set(av[k], av[k + 1], av[k + 2]); for (let k = 0; k < 3; k++) for (const d of [-1, 1]) s.line(m + (d > 0 ? -.5 : -.5), y - 1 + k, m + d * (w / 2 + 2) - .5, y + h + k, R[k === 0 ? (d * s.M.lit > 0 ? 5 : 3) : k === 1 ? (d * s.M.lit > 0 ? 4 : 2) : 1]); }
  function cheminee(s, x, y, w, h, st = 'brique', taille = 1) { const T = s.T; if (st === 'fer') { mur(s, x, y, w, h, T.fer, 'crepi', { rond: .9 }); for (let j = 5; j < h; j += 7) { s.rect(x - (j < 7 ? 0 : 0), y + j, w, 1, T.fer[1]); s.rect(x, y + j - 1, w, 1, T.fer[4]); } s.rect(x - 1, y, w + 2, 2, T.fer[3]); } else { mur(s, x, y, w, h, T.brique, 'brique', { bw: 5 }); s.rect(x - 1, y, w + 2, 1, T.pierre[5]); s.rect(x - 1, y + 1, w + 2, 2, T.pierre[3]); s.rect(x - 1, y + 3, w + 2, 1, T.brique[0]); } s.fum.push([x + w / 2, y, taille]); }
  function fenetre(s, x, y, w, h, on, o = {}) {
    const T = s.T, M = s.M; if (o.cadre !== 0) { s.rect(x - 1, y - 1, w + 2, h + 2, o.cadre || T.bois[1]); s.rect(x - 1, y + h, w + 2, 1, T.pierre[4]); }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (o.arc && j < 2 && Math.abs(i + .5 - w / 2) > w / 2 - (j ? .4 : 1.2)) { s.set(x + i, y + j, T.pierre[1]); continue; } const v = j / h + (i / w - .5) * .3; s.set(x + i, y + j, on ? FEU[clamp(Math.floor(v * 3 + (bayer(i, j) - .5) * .5 + .4), 0, 2)] : i + j === 2 || i + j === 3 ? T.ardoise[4] : T.noir[M.lampe ? 1 : 2]); }
    if (w > 4) s.rect(x + (w >> 1), y, 1, h, on ? '#8a4a1e' : T.bois[1]); if (h > 5) s.rect(x, y + (h >> 1), w, 1, on ? '#a85e22' : T.bois[1]);
    if (o.volet) for (const d of [-3, w + 1]) { s.rect(x + d, y - 1, 2, h + 2, T[o.volet][3]); s.rect(x + d + 1, y - 1, 1, h + 2, T[o.volet][2]); }
    s.fen.push([x + w / 2, y + h / 2, w, h, on ? 1 : 0]);
  }
  /* pans de bois */
  function colombage(s, x, y, w, h, n) { const T = s.T.bois, p = w / n; for (let i = 0; i <= n; i++) { const X = Math.min(x + w - 2, Math.round(x + i * p)); s.rect(X, y, 2, h, T[1]); s.rect(X + (s.M.lit > 0 ? 1 : 0), y, 1, h, T[2]); if (i < n && (i * 7 + n) % 3 !== 1) s.line(X + 2, y + h - 2, X + p - 1, y + 2, T[1]); } s.rect(x, y, w, 2, T[2]); s.rect(x, y + 1, w, 1, T[1]); s.rect(x, y + h - 2, w, 2, T[1]); s.rect(x, y + h - 2, w, 1, T[3]); }
  /* passerelle de fer : tablier, croisillons, garde-corps */
  function passerelle(s, x0, y0, x1, y1, h = 9) { const F = s.T.fer, n = Math.abs(x1 - x0); for (let i = 0; i <= n; i++) { const x = x0 + i, y = Math.round(lerp(y0, y1, i / n) - Math.sin(i / n * Math.PI) * 4); s.set(x, y, F[4]); s.set(x, y + 1, F[2]); s.set(x, y + 2, F[1]); s.set(x, y - h, F[4]); s.set(x, y - h + 1, F[1]); if (i % 6 === 0) for (let j = 1; j < h; j++) s.set(x, y - j, F[2]); const k = i % 6; s.set(x, y - 1 - Math.round((k < 3 ? k : 6 - k) * (h - 3) / 3), F[2]); const a = Math.abs(i / n - .5) * 2; if (a > .5) for (let q = 1; q < (a - .5) ** 2 * 26; q++) if (q === Math.floor((a - .5) ** 2 * 26)) { s.set(x, y + 2 + q, F[3]); s.set(x, y + 3 + q, F[1]); } } }
  function coupole(s, cx, y, r, P) { for (let j = 0; j <= r; j++) { const w = Math.sqrt(1 - ((r - j) / r) ** 2) * r; for (let i = Math.floor(-w); i < w; i++) { const u = (i + .5) / r * s.M.lit, v = .5 + u * .3 - (j / r - .5) * .1 + (Math.abs((i / w) * 3 % 1) < .16 ? -.12 : 0); s.set(cx + i, y + j, P[clamp(Math.floor(v * 6), 0, 5)]); } } s.rect(cx - r - 1, y + r, r * 2 + 2, 2, s.T.pierre[3]); s.rect(cx, y - 5, 1, 5, s.T.or[3]); s.rect(cx - 1, y - 3, 2, 1, s.T.or[4]); }
  function lanterne(s, x, y, r = 26) { const on = s.M.lampe > 0; s.rect(x - 1, y - 2, 3, 1, s.T.fer[3]); s.rect(x - 1, y - 1, 3, 4, on ? FEU[1] : s.T.ardoise[4]); s.set(x, y, on ? FEU[0] : s.T.ardoise[5]); s.rect(x - 1, y + 3, 3, 1, s.T.fer[1]); s.lam.push([x, y, r]); }

  /* ---------- une maison de Satelle : il y en a des dizaines, aucune pareille ---------- */
  function maison(s, r, x, b, w, h) { x = Math.round(x);
    const T = s.T, P = T[['crepi', 'ocre', 'brique', 'pierre', 'crepi'][(r() * 5) | 0]], st = P === T.brique ? 'brique' : P === T.pierre ? 'bloc' : 'crepi', R = r() < .68 ? T.cuivre : r() < .5 ? T.ardoise : T.tuile, g = r(), hr = Math.round(6 + r() * 5 + w * .16), M = s.M;
    volume(s, x - 6, b - h - hr - 24, w + 12, h + hr + 24, (q) => {
      const nc = 1 + (r() * 2.4 | 0); for (let i = 0; i < nc; i++) { const cw = r() < .3 ? 3 : 4 + (r() * 3 | 0), cx = Math.round(x + 2 + (i + r() * .7) / nc * (w - cw - 4)), ch = 7 + r() * 13; cheminee(q, cx, Math.round(b - h - hr - ch + 6), cw, Math.round(ch + hr), cw < 4 ? 'fer' : 'brique', cw / 6); }
      mur(q, x, b - h, w, h, P, st, { ombre: 4 }); const cote = Math.round(w * .2), X = M.lit > 0 ? x : x + w - cote; for (let j = 0; j < h; j++) for (let i = 0; i < cote; i++) { const c = P.indexOf(q.get(X + i, b - h + j)); if (c > 0) q.set(X + i, b - h + j, P[c - 1]); } // la face à l'ombre
      if (st === 'crepi' && r() < .5) colombage(q, x, b - h, w, Math.min(h, 14), Math.max(2, Math.round(w / 9)));
      if (g < .5) toit(q, x - 2, b - h - hr, w + 4, hr + 1, R); else if (g < .82) { pignon(q, x, b - h - hr - 2, w, hr + 3, P, R, st); if (w > 15) fenetre(q, Math.round(x + w / 2) - 2, b - h - hr + 7, 3, 4, r() < M.fen); } else if (g < .92 && w < 26) { coupole(q, Math.round(x + w / 2), b - h - (w >> 1) - 1, w >> 1, R); } else { toit(q, x - 1, b - h - 4, w + 2, 5, R, { ins: 0 }); mur(q, x + 3, b - h - 11, 9, 8, T.bois, 'planche', { bw: 3 }); toit(q, x + 2, b - h - 15, 11, 4, R, { ins: 4 }); }
      const nx = Math.max(1, Math.floor((w - 4) / 8)), pas = (w - 2) / nx; for (let y = b - h + 5, k = 0; y < b - 8; y += 12, k++) for (let i = 0; i < nx; i++) if (r() < .86) fenetre(q, Math.round(x + 1 + pas * (i + .5) - 2), y, k ? 4 : 3 + (r() * 2 | 0), 5, r() < M.fen, { arc: r() < .4 });
    });
  }

  /* ---------- les plans du fond ---------- */
  function ciel(hum, { W, H }) {
    const s = new Feuille(W, H, hum), M = s.M, n = M.ciel.length, bas = Math.max(46, H - 72), A = M.astre;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const t = (1 - (bas - y) / Math.min(bas, 190)) * n - .5 + (noise(x * .012 + 3, y * .05) - .5) * .5, k = Math.floor(t); s.px[y * W + x] = c32(M.ciel[clamp(k + (t - k > .5 + (bayer(x, y) - .5) * .5 ? 1 : 0), 0, n - 1)]); }
    if (A) { const cx = Math.round(A.x * W), cy = Math.round(Math.max(13, H < 150 ? 14 + (150 - A.y - 14) * clamp((H - 60) / 90, 0, 1) * .8 : H - A.y - 20 - (H - 150) * .2)), h = hex(A.h); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x + .5 - cx, y + .5 - cy); if (d <= A.r) { const o = A.lune && (noise(x * .34, y * .34) > .6) ? 1 : d > A.r - 1.5 || (A.lune && x < cx - A.r * .3) ? 1 : 0; s.px[y * W + x] = c32(A.c[o]); continue; } const q = Math.ceil(Math.max(0, 1 - (d - A.r) / (A.r * 4.6)) * 4 + (bayer(x, y) - .5) * .5) / 4; if (q > 0) { const p = s.px[y * W + x]; s.px[y * W + x] = ent(mix([p & 255, p >> 8 & 255, p >> 16 & 255], h, q * .4)); } } s.astre = [cx, cy]; }
    return s;
  }
  /* la citadelle : une enclume haute comme une montagne, bâtie par les premiers forgerons. Au loin, les crêtes */
  const LMONT = 330, HMONT = 170;
  function monts(hum, { a: x0, b: x1 }) { // la tranche de x0 à x1
    const s = new Feuille(x1 - x0, HMONT, hum, .54, x0, 0), M = s.M, T = s.T, loin = rampes(hum, .74), L = M.lit, crete = (x, k, a, b) => HMONT - a - (fbm(x * .018 + k, k * 3) - .3) * b - Math.abs(noise(x * .06 + k, 9) - .5) * b * .3;
    for (const [k, a, b, P, d] of [[2, 62, 90, loin.ardoise, 1.2], [7, 40, 72, loin.noir, 1.6]]) for (let x = x0; x < x1; x++) { const y0 = Math.round(crete(x, k, a, b)); for (let y = y0; y < HMONT; y++) { const e = (crete(x - 2, k, a, b) - crete(x + 2, k, a, b)) * -L, v = .5 + e * .08 + (noise(x * .1 + (y - y0) * .06 * L, (y - y0) * .05 + k) - .5) * .7 - (y - y0) * .004; s.set(x, y, P[y === y0 ? 5 : clamp(Math.floor(v * 4) + 1, 1, 4)]); } if (hum !== 'nuit' && hash2(x, k) > .4) s.set(x, y0 + 1, P[5]); }
    // la butte et l'enclume : pied, taille étranglée, table, corne à gauche ; des tours et des feux dessus
    const X = 176, Y = HMONT - 58; for (let x = Math.max(96, x0); x < Math.min(262, x1); x++) { const y0 = Math.round(Y + 4 + ((x - X) / 84) ** 2 * 46 + (noise(x * .13, 4) - .5) * 8); for (let y = y0; y < HMONT; y++) s.set(x, y, T.ardoise[clamp(Math.floor((.4 + (noise(x * .11, y * .09) - .5) * .8 + (x - X) / 180 * L) * 5), 0, 4)]); }
    if (x1 - x0 > 120) volume(s, 104, 18, 140, 104, (q) => {
      for (let y = Y - 58; y < Y + 8; y++) { const t = (y - (Y - 58)) / 66; let a, b; if (t < .2) { a = X - 30 - Math.max(0, 1 - t / .17) ** .7 * 34; b = X + 34 - (t > .13 ? 5 : 0); } else if (t < .32) { const u = (t - .2) / .12; a = lerp(X - 28, X - 12, u); b = lerp(X + 27, X + 12, u); } else if (t < .7) { a = X - 12; b = X + 12; } else { const u = (t - .7) / .3; a = X - 12 - u ** .6 * 25; b = X + 12 + u ** .6 * 25; } for (let x = Math.round(a); x < b; x++) { const u = (x - a) / (b - a), row = Math.floor(y / 4), v = .34 + (L > 0 ? u : 1 - u) * .34 - (t > .28 && t < .5 ? .12 : 0) + (hash2(Math.floor((x + (row & 1) * 3) / 7), row) - .5) * .16 - (y % 4 === 3 ? .1 : 0) + (t < .04 ? .24 : 0); q.set(x, y, T.pierre[clamp(Math.floor(v * 6), 0, 5)]); } }
      for (const [x, w, h] of [[-22, 6, 8], [-5, 10, 17], [15, 7, 11]]) { mur(q, X + x, Y - 58 - h, w, h, T.pierre, 'bloc', { rh: 4, bw: 6 }); toit(q, X + x - 1, Y - 58 - h - w, w + 2, w, T.cuivre, { ins: w / 2 }); if (w > 8) q.dra.push([X + x + w / 2, Y - 58 - h - w, .5]); }
      for (const [x, y] of [[-2, -71], [1, -64], [18, -64], [-40, -53], [-26, -53], [-12, -53], [2, -53], [16, -53], [27, -53], [-6, -32], [5, -32], [-1, -24], [-7, -14], [6, -14], [-16, -1], [14, -1], [0, 0]]) { const on = M.lampe > 0 && hash2(x, y) > .2; q.rect(X + x, Y + y, 2, 3, on ? FEU[hash2(y, x) > .5 ? 1 : 2] : T.pierre[0]); }
    });
    if (M.lampe) for (const x of [-8, 0, 8]) bain(s, X + x, Y + 2, 26, '#ff8a3c', .8); if (x1 - x0 > 120) s.feu.push([X - 62, Y - 58, 2]); return s;
  }
  /* un quartier : des maisons en gradins, du fond vers l'avant. prof : 1 loin, 0 proche */
  const LQ = [400, 560];
  function quartier(hum, { prof, i, n }) {
    const W = LQ[1 - prof], w = Math.ceil(W / n), pad = 30, x0 = i * w - pad, s = new Feuille(w + pad * 2, 140, hum, prof ? .5 : .22, x0, 0), r = rng(prof ? 41 : 23), b = 140;
    const mais = []; for (const [rg, h0] of prof ? [[0, 45], [1, 34], [2, 21]] : [[0, 46], [1, 26]]) { let x = -14 + rg * 9; while (x < W + 10) { const l = Math.round((prof ? 13 : 19) + r() * (prof ? 11 : 15)), h = Math.round(h0 * (.76 + r() * .46) + (prof ? Math.sin(x * .016 + 1) * 8 : Math.cos(x * .021) * 6)), g = (r() * 1e6) | 0; mais.push([x, l, h, g]); x += l + (r() < .2 ? 5 + r() * 9 : -1); } }
    // une haute cheminée d'usine tous les cent pas : la ville forge
    if (prof) for (let x = 24; x < W; x += 66) { const h = 56 + r() * 24, X = Math.round(x + r() * 20); if (X > x0 - 9 && X < x0 + s.w + 9) volume(s, X - 6, b - h - 4, 16, h + 4, (q) => { for (let y = 0; y < h; y++) { const d = 2.4 + y / h * 1.8; for (let k = Math.round(-d); k < d; k++) q.set(X + k, b - h + y, s.T.brique[clamp(Math.floor((.5 + k / d * .3 * s.M.lit - (y % 9 === 0 ? .2 : 0)) * 6), 0, 5)]); } q.rect(X - 3, b - h, 7, 2, s.T.pierre[4]); s.fum.push([X, b - h, 1.4]); }); }
    for (const [x, l, h, g] of mais) if (x + l + 8 > x0 && x - 8 < x0 + s.w) maison(s, rng(g), x, b, l, h); else rng(g);
    if (!prof) for (const [a, ya, c, yc] of [[86, 84, 122, 80], [236, 88, 276, 86], [402, 82, 446, 86]]) if (c > x0 && a < x0 + s.w) volume(s, a - 2, ya - 24, c - a + 6, 42, (q) => passerelle(q, a, ya, c, yc));
    const vu = [...FEU, '#8a4a1e', '#a85e22'].map((c) => c32(c)); s.fen = s.fen.filter((q) => q[4] && q[1] < b - 34 && vu.includes(s.get(q[0], q[1])) && vu.includes(s.get(q[0] - 1, q[1] - 2))); // celles qu'une autre maison ne cache pas
    const f = hex(s.M.brume); for (let y = b - 46; y < b; y++) for (let x = 0; x < s.w; x++) { const p = s.px[y * s.w + x]; if (p) { const k = Math.floor(((y - b + 46) / 46 + (bayer(x, y) - .5) * .2) * 5) / 5 * (prof ? .66 : .46); if (k > 0) s.px[y * s.w + x] = ent(mix([p & 255, p >> 8 & 255, p >> 16 & 255], f, k)); } }
    // on ne garde que la tranche demandée
    const o = new Feuille(w, 140, hum, 0, i * w, 0); for (let y = 0; y < 140; y++) for (let x = 0; x < w; x++) o.px[y * w + x] = s.px[y * s.w + x + pad]; for (const k of ['fum', 'fen']) o[k] = s[k].filter((q) => q[0] >= i * w && q[0] < i * w + w); return o;
  }

  /* ---------- la rue, quatre morceaux de 190 px ---------- */
  function sol(s, x0, x1) { // pavés en perspective, bordure et mur du quai
    const T = s.T, mouille = s.hum === 'pluie'; let y = B; for (const [k, h] of [2, 2, 3, 3, 4].entries()) { const bw = 5 + k * 2; for (let j = 0; j < h; j++) for (let x = x0; x < x1; x++) { const q = x + (k & 1) * (bw >> 1), c = Math.floor(q / bw), jx = ((q % bw) + bw) % bw; let v = .44 + (hash2(c * 7, k * 5 + 1) - .5) * .26 - (k === 0 ? .16 : 0) + (jx === 0 || j === h - 1 ? -.17 : j === 0 ? .1 : 0); if (mouille && hash2(c, k) > .55) v += .2; s.set(x, y + j, T.pave[clamp(Math.floor(v * 6), 0, 5)]); } y += h; }
    for (let x = x0; x < x1; x++) { s.set(x, y, T.pierre[5]); s.set(x, y + 1, T.pierre[x % 14 === 0 ? 1 : 3]); s.set(x, y + 2, T.pierre[x % 14 === 0 ? 0 : 1]); s.set(x, y + 3, T.noir[1]); }
  }
  const tonneau = (s, x, y, w = 11, h = 14) => volume(s, x - 2, y - h - 2, w + 4, h + 3, (q) => { mur(q, x, y - h, w, h, s.T.bois, 'planche', { bw: 3, rond: 1.1 }); for (const j of [2, h - 4]) q.rect(x, y - h + j, w, 2, s.T.fer[3]); q.rect(x + 1, y - h, w - 2, 1, s.T.bois[5]); for (const i of [x, x + w - 1]) { q.set(i, y - h, 0); q.set(i, y - 1, 0); } });
  const caisse = (s, x, y, w, h) => volume(s, x - 1, y - h - 1, w + 2, h + 2, (q) => { mur(q, x, y - h, w, h, s.T.bois, 'planche', { bw: 4, b: .06 }); q.rect(x, y - h, w, 1, s.T.bois[5]); q.rect(x, y - 2, w, 1, s.T.bois[1]); q.line(x, y - 2, x + w - 1, y - h + 1, s.T.bois[2]); });
  const EPEE = ['a', 'a', 'a', 'a', 'a', 'bbb', 'c', 'c']; // petites marchandises
  function lame(s, x, y, P, n = 7) { for (let i = 0; i < n; i++) { s.set(x, y + i, P[5]); s.set(x + 1, y + i, P[3]); } s.rect(x - 1, y + n, 4, 1, s.T.or[4]); s.rect(x, y + n + 1, 2, 2, s.T.bois[3]); }
  function ecu(s, x, y, P, r = 4) { for (let j = 0; j < r * 2; j++) { const w = j < r ? r : r * Math.sqrt(1 - ((j - r) / r) ** 2); for (let i = Math.floor(-w); i < w; i++) s.set(x + i, y + j, P[i * s.M.lit > 0 ? 4 : 3]); } s.rect(x - 1, y + r - 2, 2, 4, s.T.or[4]); s.rect(x - r, y, r * 2, 1, P[5]); }

  function rue0(s) { // la forge d'Ilan, sa boutique, la ruelle
    const T = s.T, on = s.M.lampe > 0;
    volume(s, -2, 0, 72, B, (q) => { cheminee(q, 7, 14, 13, B - 60, 'brique', 2.4); mur(q, 0, B - 47, 62, 47, T.pierre, 'bloc', { ombre: 6 }); toit(q, -4, B - 66, 70, 20, T.cuivre, { ins: 9 }); mur(q, 38, B - 76, 14, 14, T.bois, 'planche'); toit(q, 36, B - 81, 18, 7, T.cuivre, { ins: 5 }); fenetre(q, 43, B - 72, 4, 5, on); });
    // la gueule de la forge
    for (let y = B - 37; y < B; y++) for (let x = 11; x < 49; x++) { const u = (x + .5 - 30) / 19, k = y < B - 20 ? Math.hypot(u, (y - B + 20) / 17) : Math.abs(u); if (k > 1) continue; if (k > .84) { s.set(x, y, T.pierre[(x + y * 2) % 7 === 0 ? 1 : 4]); continue; } const d = Math.hypot(x - 25, (y - B + 12) * 1.1); s.set(x, y, d < 6 ? FEU[0] : d < 9 + noise(x * .4, y * .3) * 4 ? FEU[1] : d < 14 ? '#ee6a28' : d < 19 ? '#a8342a' : d < 25 ? '#5a1a2c' : '#2a1024'); }
    s.rect(20, B - 8, 11, 8, '#3a1426'); s.rect(19, B - 9, 13, 2, '#7a2a2a'); for (const [x, y, w, h] of [[36, 13, 9, 3], [34, 13, 3, 2], [38, 10, 5, 4], [36, 6, 9, 6]]) s.rect(x, B - y, w, h, '#14081a'); s.rect(36, B - 13, 9, 1, '#ff9a4a'); // l'enclume, à contre-jour
    s.feu.push([25, B - 10, 5]); s.rect(8, B - 40, 44, 2, T.bois[3]); s.rect(8, B - 38, 44, 1, T.bois[0]); lanterne(s, 56, B - 30); s.rect(56, B - 33, 1, 1, T.fer[3]);
    // la boutique
    volume(s, 60, B - 78, 96, 78, (q) => { cheminee(q, 138, B - 78, 6, 24, 'fer', .9); mur(q, 64, B - 44, 86, 44, T.crepi, 'crepi', { ombre: 5 }); colombage(q, 64, B - 44, 86, 10, 6); q.rect(64, B - 34, 2, 34, T.bois[1]); q.rect(148, B - 34, 2, 34, T.bois[1]); mur(q, 64, B - 7, 86, 7, T.pierre, 'bloc'); toit(q, 60, B - 63, 94, 20, T.cuivre, { ins: 8 }); pignon(q, 92, B - 72, 26, 16, T.ocre, T.cuivre); fenetre(q, 102, B - 65, 6, 7, on || s.M.fen > 0, { arc: 1 }); });
    for (let y = B - 32; y < B - 12; y++) for (let x = 71; x < 119; x++) { const v = 1 - Math.hypot((x - 95) / 30, (y - B + 26) / 17); s.set(x, y, on ? ['#3a1a2a', '#6a2e2c', '#a8562e', '#d88a3c', '#f4b858'][clamp(Math.floor(v * 5 + (bayer(x, y) - .5) * .7), 0, 4)] : T.bois[clamp(Math.floor(v * 2.6), 0, 2)]); }
    s.rect(70, B - 33, 50, 1, T.bois[0]); s.rect(70, B - 24, 50, 1, T.bois[4]); s.rect(70, B - 23, 50, 1, T.bois[0]); [['fer', 74], ['cuivre', 80], ['or', 112]].forEach(([p, x]) => lame(s, x, B - 34 + 1, T[p], 5)); ecu(s, 90, B - 32, T.rouge); ecu(s, 101, B - 32, T.bleu); for (const [x, p] of [[74, 'fer'], [82, 'or'], [90, 'fer'], [106, 'cuivre'], [113, 'fer']]) { s.rect(x, B - 18, 5, 4, T[p][3]); s.rect(x + 1, B - 19, 3, 1, T[p][5]); s.rect(x, B - 15, 5, 1, T[p][1]); }
    volume(s, 66, B - 15, 58, 8, (q) => { q.rect(68, B - 13, 54, 1, T.bois[5]); q.rect(68, B - 12, 54, 3, T.bois[3]); q.rect(68, B - 9, 54, 1, T.bois[1]); });
    volume(s, 62, B - 44, 66, 17, (q) => { for (let j = 0; j < 12; j++) for (let x = 68 - (j >> 1); x < 122 + (j >> 1); x++) { const k = Math.floor((x - 95) / (6 + j * .08) + 50) & 1, v = 4 - (j > 8 ? 1 : 0) - (j < 2 ? 1 : 0); q.set(x, B - 42 + j, T[k ? 'rouge' : 'creme'][v]); } for (let x = 63; x < 127; x++) { const k = Math.floor((x - 95) / 6.9 + 50) & 1, f = ((x - 95) / 6.9 + 50) % 1, h = f < .14 || f > .86 ? 1 : 3; for (let j = 0; j < h; j++) q.set(x, B - 30 + j, T[k ? 'rouge' : 'creme'][3 - (j > 1 ? 1 : 0)]); } });
    volume(s, 126, B - 38, 22, 38, (q) => { q.rect(128, B - 35, 17, 35, T.pierre[2]); q.rect(129, B - 36, 15, 1, T.pierre[4]); q.rect(130, B - 34, 13, 34, on ? '#7a3a2a' : T.bois[0]); q.rect(130, B - 34, 13, 5, on ? '#c87a38' : T.bois[1]); for (let j = 8; j < 33; j += 1) q.set(130, B - 34 + j, T.bois[2]); }); lanterne(s, 124, B - 26, 22);
    // l'étal, un tonneau de lames, une caisse
    tonneau(s, 151, B + 3); for (const [x, p] of [[153, 'fer'], [156, 'or'], [159, 'fer']]) lame(s, x, B - 21, T[p], 6);
    // la ruelle : un escalier qui monte, l'arche et sa lampe
    for (let k = 0; k < 7; k++) { s.rect(166, B - 3 - k * 4, 22, 4, T.pierre[1 + (k & 1)]); s.rect(166, B - 3 - k * 4, 22, 1, T.pierre[3]); } caisse(s, 172, B + 2, 13, 10); caisse(s, 175, B - 8, 9, 7);
    bain(s, 27, B - 14, 52, '#ff7a2c', 1.5); bain(s, 95, B - 24, 40, '#ffb050', 1); bain(s, 56, B - 30, 28); bain(s, 124, B - 26, 26); bain(s, 105, B - 62, 16);
  }
  function rue1(s) { // l'auberge et sa cour
    const T = s.T, on = s.M.lampe > 0, r = rng(77);
    // la cour : muret, lierre, un arbre derrière
    volume(s, 296, B - 92, 62, 92, (q) => { DECOR.poutre(q, 326, B, 324, B - 46, 7, T.bois.slice(0, 5), s.M.lit); for (const [x, y, a, b] of [[318, -56, 17, 11], [333, -62, 16, 12], [324, -72, 14, 9]]) foliage(q, r, x, B + y, a, b, T.vert, { lx: s.M.lit * .7, ly: -.7 }); });
    volume(s, 246, B - 26, 146, 26, (q) => { mur(q, 247, B - 22, 144, 22, T.pierre, 'bloc'); for (let x = 247; x < 391; x += 9) { q.rect(x, B - 24, 8, 3, T.pierre[4]); q.rect(x, B - 22, 8, 1, T.pierre[2]); } }); for (const x of [262, 306, 311]) foliage(s, r, x, B - 17, 7, 6, T.vert, { lx: s.M.lit, ly: -.7, bias: -.12 });
    // l'auberge : l'étage déborde, tout penche un peu
    volume(s, 186, B - 118, 72, 118, (q) => { cheminee(q, 236, B - 104, 9, 30, 'brique', 1.6); mur(q, 194, B - 38, 50, 38, T.pierre, 'bloc'); mur(q, 190, B - 68, 60, 31, T.ocre, 'crepi', { ombre: 5 }); colombage(q, 190, B - 68, 60, 31, 5); q.rect(190, B - 38, 60, 2, T.bois[0]); for (let x = 192; x < 250; x += 8) q.rect(x, B - 37, 2, 3, T.bois[2]); toit(q, 185, B - 90, 70, 23, T.tuile, { ins: 12 }); pignon(q, 205, B - 98, 28, 21, T.crepi, T.tuile); fenetre(q, 216, B - 86, 6, 7, on, { arc: 1 }); fenetre(q, 195, B - 59, 7, 10, on, { volet: 'vert' }); fenetre(q, 217, B - 59, 7, 10, s.M.fen > .3, { volet: 'vert' }); fenetre(q, 236, B - 59, 7, 10, on, { volet: 'vert' }); fenetre(q, 198, B - 27, 8, 10, on); });
    volume(s, 212, B - 36, 26, 36, (q) => { for (let y = 0; y < 34; y++) for (let x = 0; x < 20; x++) { const k = y < 10 ? Math.hypot((x - 9.5) / 10, (10 - y) / 10) : Math.abs(x - 9.5) / 10; if (k < 1) q.set(215 + x, B - 34 + y, k > .76 ? T.pierre[4] : on ? ['#f4b858', '#d88a3c', '#a8562e', '#6a2e2c'][clamp(Math.floor(y / 9), 0, 3)] : T.bois[y < 8 ? 0 : 1]); } });
    s.lam.push([190, B - 52, 22]);
    // l'écurie, le foin
    volume(s, 340, B - 58, 56, 58, (q) => { mur(q, 348, B - 38, 40, 38, T.bois, 'planche', { b: -.18 }); toit(q, 341, B - 53, 54, 17, T.paille, { ins: 6 }); for (const x of [346, 386]) DECOR.poutre(q, x + 1, B, x + 1, B - 38, 4, T.bois.slice(1), s.M.lit); }); volume(s, 346, B - 14, 24, 17, (q) => foliage(q, r, 357, B - 3, 9, 7, T.paille, { lx: s.M.lit, ly: -.8 }));
    tonneau(s, 249, B + 1, 12, 15); tonneau(s, 244, B + 4, 10, 12); lanterne(s, 366, B - 32, 24);
    bain(s, 224, B - 18, 34, '#ffa448', 1.3); bain(s, 198, B - 56, 20); bain(s, 239, B - 55, 20); bain(s, 366, B - 30, 30); bain(s, 286, B - 24, 44, '#ffb050', .8);
  }
  /* la grande stèle du Classement : la scène y grave les noms (gravure : le rectangle utile) */
  const STELE = { x: 450, w: 40, y0: B - 92, y1: B - 14 };
  function rue2(s) {
    const T = s.T, on = s.M.lampe > 0, X = STELE.x;
    // l'arène : deux rangs d'arcades, un feu dans chacune, le soir
    volume(s, 384, B - 76, 170, 76, (q) => {
      mur(q, 388, B - 44, 162, 44, T.pierre, 'bloc'); mur(q, 396, B - 68, 146, 24, T.pierre, 'bloc', { b: -.05 }); for (const [y, a, b, c] of [[B - 45, 386, 552, 3], [B - 70, 394, 544, 3]]) { q.rect(a, y, b - a, 1, T.pierre[5]); q.rect(a, y + 1, b - a, c - 1, T.pierre[3]); q.rect(a, y + c, b - a, 1, T.pierre[1]); } for (let x = 396; x < 540; x += 10) { q.rect(x, B - 74, 6, 5, T.pierre[4]); q.rect(x, B - 74, 6, 1, T.pierre[5]); }
      const arc = (x, y, w, h, k) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const d = j < w / 2 ? Math.hypot((i + .5 - w / 2) / (w / 2), (w / 2 - j) / (w / 2)) : Math.abs(i + .5 - w / 2) / (w / 2); if (d <= 1) q.set(x + i, y + j, d > .78 ? T.pierre[4] : on && k ? ['#2a1024', '#5a1a2c', '#a8442c', '#e8883c'][clamp(Math.floor((j / h) * 3.4 + (bayer(i, j) - .5) * .5 + .3), 0, 3)] : T.noir[j < 5 ? 0 : 1]); } };
      for (let k = 0, x = 393; x < 540; x += 22, k++) arc(x, B - 34, 15, 34, k % 3 !== 1); for (let k = 0, x = 402; x < 530; x += 16, k++) arc(x, B - 61, 10, 15, k % 2);
    });
    // la stèle, sur trois marches
    volume(s, X - 32, B - 104, 64, 116, (q) => {
      for (const [w, y, h] of [[29, B - 1, 6], [25, B - 7, 6], [21, B - 13, 6]]) { mur(q, X - w, y, w * 2, h, T.pierre, 'bloc', { rh: 9, bw: 13, b: .06 }); q.rect(X - w, y, w * 2, 1, T.pierre[5]); }
      for (let y = B - 100; y < B - 13; y++) { const t = (y - B + 100) / 87, d = 18 + t * 2.4 - (y < B - 94 ? (B - 94 - y) * 2.2 : 0); for (let x = Math.round(-d); x < d; x++) { const u = x / d * s.M.lit, v = .34 + u * .2 + (Math.abs(x) > d - 3 ? .16 * Math.sign(u) + .04 : 0) + (noise(x * .2, y * .16) - .5) * .22 + (Math.abs(noise(x * .11 + 4, y * .09) - .5) < .022 ? -.14 : 0); q.set(X + x, y, T.noir[clamp(Math.floor(v * 6), 0, 5)]); } }
      for (const y of [B - 90, B - 17]) q.rect(X - 15, y, 30, 1, T.or[3]); q.rect(X - 3, B - 98, 6, 1, T.or[4]); q.rect(X - 1, B - 102, 2, 8, T.or[4]); q.rect(X - 4, B - 96, 8, 2, T.or[2]); // l'enclume d'or au fronton
    });
    bain(s, X, B - 50, 46, '#38c8ff', .8); for (const x of [404, 496, 532]) { volume(s, x - 6, B - 24, 14, 26, (q) => { DECOR.poutre(q, x + 1, B, x + 1, B - 16, 3, T.fer.slice(1), s.M.lit); q.rect(x - 4, B - 20, 10, 2, T.fer[4]); q.rect(x - 3, B - 18, 8, 2, T.fer[2]); }); s.feu.push([x + 1, B - 20, 3]); s.lam.push([x + 1, B - 24, 30]); bain(s, x + 1, B - 22, 38, '#ff8a34', 1.2); }
  }
  /* l'autre rive : la terrasse des chantiers, vide ; ses bâtiments sont des images à part */
  function rue3(s) {
    const T = s.T, r = rng(9), y = SOL2; const f = new Feuille(MUR, HAUT, s.hum, .7, 570, 0), g = rng(64); for (const [h, d] of [[17, 0], [9, 7]]) for (let x = 570 - d; x < 760;) { const l = 14 + g() * 9 | 0; maison(f, g, x, y - 3, l, h + g() * 8 | 0); x += l + (g() < .3 ? 4 : 0); } for (let j = 0; j < HAUT; j++) for (let x = 578; x < 760; x++) { const p = f.get(x, j); if (p) s.set(x, j, p); }
    for (let x = 562; x < 760; x++) for (let j = -5; j < 0; j++) s.set(x, y + j, T.terre[clamp(Math.floor((.5 + (noise(x * .2, j) - .5) * .7 + (j === -5 ? .2 : 0)) * 6), 0, 5)]);
    mur(s, 562, y, 198, 6, T.pierre, 'bloc', { rh: 3, bw: 11, b: -.04 }); for (let x = 562; x < 760; x++) { s.set(x, y, T.pierre[5]); s.set(x, y + 5, T.noir[1]); } for (let k = 0; k < 6; k++) { const x = LOT0 + PAS * k + 15; if (k < 5) { s.rect(x, y - 1, 2, 7, T.bois[1]); s.rect(x, y - 2, 2, 1, T.bois[4]); } } for (let k = 0; k < 9; k++) tuft(s, r, 570 + r() * 186, y - 1);
  }
  function tuft(s, r, x, y) { for (let i = -2; i < 3; i++) s.line(x + i, y, x + i * 1.6, y - 2 - r() * 3, s.T.vert[2 + (r() * 3 | 0)]); }
  /* la tour de l'écluse : elle ferme le quai, les passants disparaissent derrière */
  function porte(hum) { const s = new Feuille(56, HAUT + BAS + 6, hum, 0, 536, 0), T = s.T, X = 550; volume(s, 536, 20, 56, HAUT - 20 + BAS + 6, (q) => {
      mur(q, X, HAUT - 82, 27, 96, T.pierre, 'bloc', { rh: 6, bw: 11 }); for (const y of [HAUT - 84, HAUT - 36]) { q.rect(X - 2, y, 31, 1, T.pierre[5]); q.rect(X - 2, y + 1, 31, 2, T.pierre[3]); q.rect(X - 2, y + 3, 31, 1, T.pierre[1]); } mur(q, X + 2, HAUT - 98, 23, 14, T.bois, 'planche'); toit(q, X - 3, HAUT - 113, 33, 16, T.cuivre, { ins: 13 }); for (const x of [X + 6, X + 15]) fenetre(q, x, HAUT - 94, 5, 6, q.M.lampe > 0); fenetre(q, X + 10, HAUT - 74, 7, 11, q.M.lampe > 0, { arc: 1 });
      const cx = X + 13, cy = HAUT - 50; for (let a = 0; a < 40; a++) { const g = a / 40 * TAU, d = a % 5 < 2 ? 10 : 8.6; for (let k = 6; k < d; k += .5) q.set(cx + Math.cos(g) * k, cy + Math.sin(g) * k, T.fer[Math.sin(g) < -.3 ? 4 : 2]); } for (let a = 0; a < 6; a++) q.line(cx, cy, cx + Math.cos(a / 6 * TAU) * 7, cy + Math.sin(a / 6 * TAU) * 7, T.fer[3]); q.rect(cx - 1, cy - 1, 3, 3, T.or[3]);
      for (let y = HAUT + 3; y < HAUT + 14; y++) for (let x = X; x < X + 27; x++) if (noise(x * .4, y * .5) > .42) q.set(x, y, T.vert[noise(x, y) > .5 ? 2 : 1]); });
    lanterne(s, X - 4, HAUT - 34, 30); s.rect(X - 4, HAUT - 38, 5, 1, T.fer[3]); bain(s, X - 2, HAUT - 32, 34); bain(s, X + 13, HAUT - 68, 18); bain(s, X + 13, HAUT - 91, 16); return s; }

  /* ---------- les six chantiers ----------
     n : niveau ; palier de 0 à 5. Chaque niveau élève ou ajoute, chaque palier change la silhouette. */
  const LB = 46, HB = 96, CX = 23, SB = 91, palier = (n, max) => (n <= 0 ? 0 : max <= 5 ? n : n >= max ? 5 : 1 + Math.floor(n / 5));
  const BATS = {
    fourneau(s, n, p) { // une bouteille de brique cerclée de fer, puis deux, puis une couronne de feu
      const T = s.T, h = 15 + n * 2.3, d0 = 5.4 + p * 1.15, corps = (cx, h, d0, d1) => volume(s, 0, 0, LB, SB, (q) => { for (let y = 0; y < h; y++) { const t = y / h, d = lerp(d1, d0, clamp((t - .28) / .5, 0, 1)) + (t < .07 ? 1 : 0); for (let i = Math.round(-d); i < d; i++) { const u = (i + .5) / d * s.M.lit, row = Math.floor(y / 3), v = .5 + u * .3 - Math.max(0, -u - .5) * .3 + (hash2(Math.floor((i + (row & 1) * 2) / 4), row) - .5) * .18 - (y % 3 === 2 ? .1 : 0), fer = y % 11 > 8 && y > 4; q.set(cx + i, SB - h + y, (fer ? T.fer : T.brique)[clamp(Math.floor((v + (fer ? .1 : 0)) * 6), 0, 5)]); } } });
      if (p > 2) { corps(CX + 13, h * .66, 4.4, 2.6); s.fum.push([CX + 13, SB - h * .66, 1]); } corps(CX - (p > 2 ? 3 : 0), h, d0, 2.6 + p * .5); const X = CX - (p > 2 ? 3 : 0);
      if (p > 1) volume(s, 0, SB - 24, 22, 24, (q) => { mur(q, X - d0 - 9, SB - 11, 12, 11, T.crepi, 'crepi', { ombre: 3 }); toit(q, X - d0 - 11, SB - 18, 15, 8, T.cuivre, { ins: 4 }); fenetre(q, X - d0 - 6, SB - 7, 3, 4, s.M.fen > .3); });
      if (p > 3) volume(s, 0, 0, LB, SB, (q) => { const y = Math.round(SB - h * .52); q.rect(X - 9, y, 26, 2, T.fer[4]); q.rect(X - 9, y + 2, 26, 1, T.fer[1]); for (let x = X - 9; x < X + 18; x += 4) q.rect(x, y - 5, 1, 5, T.fer[3]); q.rect(X - 9, y - 5, 26, 1, T.fer[4]); });
      const g = 2 + p * .7; for (let y = 0; y < g * 2.2; y++) for (let i = Math.round(-g); i < g; i++) if (y > g || Math.hypot(i + .5, g - y) < g) s.set(X + i, SB - Math.floor(g * 2.2) + y, FEU[clamp(3 - Math.floor(y / g / 2.2 * 4), 0, 3)]); if (p > 4) volume(s, 0, 0, LB, SB, (q) => { for (let i = -6; i < 7; i++) q.rect(X + i, Math.round(SB - h - (i % 3 === 0 ? 5 : 2)), 1, i % 3 === 0 ? 5 : 2, T.or[4]); });
      s.feu.push([X, SB - h, 1.6 + p * .7]); s.lam.push([X, SB - 3, 16 + p * 2]); s.fum.push([X, SB - h - 4, .8 + p * .3]); bain(s, X, SB - 4, 14 + p * 2, '#ff7a2c', 1.6); bain(s, X, SB - h, 12, '#ff7a2c', 1.2); return h + 6;
    },
    comptoir(s, n, p) { // une échoppe rayée, un étage de plus tous les cinq niveaux, puis un dôme d'or
      const T = s.T, w = 19 + p, x = CX - (w >> 1), et = Math.min(4, Math.max(1, p)), H = Math.round(12 + (et - 1) * 9 + (n % 5) * 1.5 + (p > 4 ? 4 : 0)), on = s.M.fen; volume(s, 0, 0, LB, SB, (q) => { if (n > 1) cheminee(q, x + w - 6, SB - H - 14, 3, 12, 'fer', .6); mur(q, x, SB - H, w, H, p > 2 ? T.creme : T.crepi, 'crepi', { b: -.06, ombre: 2 }); if (p < 3) colombage(q, x, SB - H, w, H, 3);
        if (p > 3) { toit(q, x - 2, SB - H - 5, w + 4, 6, T.cuivre, { ins: 3 }); coupole(q, CX, SB - H - 5 - 7, 7, p > 4 ? T.or : T.cuivre); } else { toit(q, x - 2, SB - H - 8 - (p > 1 ? 2 : 0), w + 4, 9 + (p > 1 ? 2 : 0), T.cuivre); } for (let k = 1; k < et; k++) { const y = SB - 13 - k * 9 - (k > 0 ? Math.round((n % 5) * 1.5) : 0) + 2; for (let i = 0; i < 3; i++) fenetre(q, x + 2 + i * Math.floor((w - 3) / 3), y, 3, 5, hash2(i + k * 3, 5) < on); q.rect(x, y + 6, w, 1, T.bois[2]); } });
      s.rect(x + 2, SB - 8, w - 9, 8, s.M.lampe ? FEU[2] : T.bois[0]); s.rect(x + 2, SB - 3, w - 9, 3, T.bois[3]); s.rect(x + w - 6, SB - 9, 4, 9, T.bois[1]); for (let i = -1; i < w - 5; i++) for (let j = 0; j < 4; j++) s.set(x + i, SB - 11 + j, T[(i + 60) % 6 < 3 ? 'rouge' : 'creme'][j > 2 ? 2 : 4]); if (p > 1) { s.rect(x + w, SB - 13, 4, 1, T.fer[3]); s.rect(x + w + 1, SB - 12, 3, 3, T.or[4]); } if (p > 2) s.dra.push([x, SB - H - 8, 1]); s.lam.push([x + 6, SB - 7, 14]); bain(s, x + 6, SB - 6, 15, '#ffb050', 1.3); return H + (p > 3 ? 20 : 12);
    },
    galerie(s, n, p) { // un tertre, sa gueule étayée, puis un chevalement et sa roue
      const T = s.T, r = 11 + p * 1.5, hm = 10 + n * .75, mx = CX + (p > 1 ? 6 : 0); if (p > 1) { const h = 20 + n * 1.9, X = CX - 7; volume(s, 0, 0, LB, SB, (q) => { const F = p > 3 ? T.fer : T.bois; DECOR.poutre(q, X - 8, SB, X - 2, SB - h, 3, F.slice(1), s.M.lit); DECOR.poutre(q, X + 9, SB, X + 2, SB - h, 3, F.slice(1), s.M.lit); for (let y = 8; y < h - 4; y += 9) { const a = lerp(8, 2, y / h); q.line(X - a, SB - y, X + a, SB - y - 6, F[2]); q.line(X - a, SB - y, X + a, SB - y, F[3]); } q.rect(X - 5, SB - h - 1, 11, 2, F[4]); if (p > 2) toit(q, X - 7, SB - h - 7, 15, 6, T.cuivre, { ins: 5 }); }); s.roue.push([X, SB - h + (p > 2 ? 3 : -4), 4 + (p > 3 ? 1 : 0)]); }
      volume(s, 0, 0, LB, SB, (q) => { for (let x = Math.round(mx - r); x < mx + r; x++) { const u = (x - mx) / r, h = Math.sqrt(1 - u * u) * hm * (.8 + noise(x * .3, 3) * .5); for (let y = 0; y < h; y++) q.set(x, SB - 1 - y, T.ardoise[clamp(Math.floor((.34 + y / h * .34 + u * .2 * s.M.lit + (noise(x * .35, y * .35) - .5) * .7) * 6), 0, 5)]); } });
      for (let j = 0; j < 9; j++) for (let i = -4; i < 4; i++) s.set(mx + i, SB - 9 + j, T.noir[0]); s.rect(mx - 5, SB - 10, 10, 2, T.bois[4]); s.rect(mx - 5, SB - 8, 1, 8, T.bois[3]); s.rect(mx + 4, SB - 8, 1, 8, T.bois[2]); s.set(mx, SB - 7, FEU[1]); s.lam.push([mx, SB - 7, 10]); s.rect(mx - 6, SB - 1, 16, 1, T.fer[3]); if (p > 1) { s.rect(mx + 5, SB - 5, 6, 3, T.fer[3]); s.rect(mx + 5, SB - 6, 6, 1, T.cuivre[4]); s.set(mx + 6, SB - 2, T.fer[1]); s.set(mx + 9, SB - 2, T.fer[1]); }
      if (p > 2) for (const [x, y, h] of [[-6, -8, 5], [6, -9, 4], [1, -13, 6]].slice(0, p - 2)) for (let j = 0; j < h; j++) { const y1 = SB + y - hm * .1 - j; s.rect(mx + x, y1, 2, 1, ['#2fb8a4', '#58ebc4', '#bdffe9'][Math.min(2, j >> 1)]); } bain(s, mx, SB - 7, 11, '#ffb050', 1.3); return Math.max(hm + 4, p > 1 ? 24 + n * 1.9 : 0);
    },
    garnison(s, n, p) { // une tour carrée, puis son rempart, puis deux tours et la herse
      const T = s.T, h = 15 + n * 1.9, w = 11 + (p > 3 ? 2 : 0), tour = (q, x, h, w) => { mur(q, x, SB - h, w, h, T.pierre, 'bloc', { rh: 4, bw: 6 }); q.rect(x - 1, SB - h - 1, w + 2, 2, T.pierre[4]); q.rect(x - 1, SB - h + 1, w + 2, 1, T.pierre[1]); for (let i = -1; i < w; i += 4) q.rect(x + i, SB - h - 4, 3, 3, T.pierre[4]); for (let y = SB - h + 6; y < SB - 12; y += 10) q.rect(x + (w >> 1), y, 1, 4, s.M.lampe && y % 3 ? FEU[1] : T.noir[0]); };
      volume(s, 0, 0, LB, SB, (q) => { if (p > 2) tour(q, 7, h * .72, w - 2); const x = p > 2 ? 26 : p > 1 ? 24 : CX - 6; if (p > 1) { mur(q, p > 2 ? 14 : 6, SB - 13, x - (p > 2 ? 14 : 6), 13, T.pierre, 'bloc', { rh: 4, bw: 7, b: -.08 }); for (let i = p > 2 ? 17 : 6; i < x - 2; i += 4) q.rect(i, SB - 16, 2, 3, T.pierre[4]); } tour(q, x, h, w); if (p > 4) toit(q, x - 1, SB - h - 12, w + 2, 9, T.cuivre, { ins: w / 2 }); });
      const x = p > 2 ? 26 : p > 1 ? 24 : CX - 6, g = p > 1 ? (p > 2 ? 17 : 11) : x + 3; for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) if (j || (i && i < 5)) s.set(g + i, SB - 8 + j, i % 2 && p > 1 ? T.fer[3] : T.bois[1]); s.dra.push([x + (w >> 1), SB - h - 4 - (p > 4 ? 8 : 0), 2]); if (p > 2) s.dra.push([7 + (w >> 1), SB - h * .72 - 4, 2]); if (p > 3) for (let j = 0; j < 14; j++) s.rect(x + 3, SB - h + 7 + j, 6 - (j > 11 ? 2 : 0), 1, T.bleu[j % 5 === 2 ? 5 : 3]); s.lam.push([g + 3, SB - 11, 12]); s.set(g - 1, SB - 9, FEU[1]); bain(s, g + 2, SB - 9, 13, '#ff9a40', 1.4); return h + 12;
    },
    foyer(s, n, p) { // le feu commun : un cercle de pierres, une vasque, un kiosque, une flèche
      const T = s.T, haut = [0, 3, 13, 17, 21, 28][p], w = 5 + p * 1.6; volume(s, 0, 0, LB, SB + 1, (q) => {
        for (let k = 0; k < Math.min(3, p); k++) { const d = w + 3 - k * 2.4; mur(q, Math.round(CX - d), SB - 3 - k * 3, Math.round(d * 2), 3, T.pierre, 'bloc', { rh: 4, bw: 7, b: .06 }); q.rect(Math.round(CX - d), SB - 3 - k * 3, Math.round(d * 2), 1, T.pierre[5]); }
        if (p > 1) { mur(q, CX - 2, SB - haut, 4, haut - 7, T.pierre, 'crepi', { rond: .8 }); for (let j = 0; j < 4; j++) { const d = 3 + (3 - j) * (1 + p * .14); for (let i = Math.round(-d); i < d; i++) q.set(CX + i, SB - haut - 1 + j, T.or[clamp(2 + (i * s.M.lit > 0 ? 1 : 0) + (j ? 0 : 1), 0, 5)]); } }
        if (p > 2) { const y = SB - 38 - (p - 3) * 7; for (const d of [-1, 1]) { const x = CX + d * (w + 1) - (d > 0 ? 3 : 0); mur(q, Math.round(x), y + 6, 3, SB - 8 - y, T.pierre, 'crepi', { rond: .9 }); q.rect(Math.round(x) - 1, y + 5, 5, 2, T.pierre[5]); } coupole(q, CX, y - 6, Math.round(w + 3), T.cuivre); for (let i = -3; i < 4; i++) for (let j = 0; j < 3; j++) q.set(CX + i, y - 8 + j, T.fer[3]); if (p > 3) { mur(q, CX - 3, y - 20, 6, 13, T.brique, 'brique', { bw: 4 }); toit(q, CX - 5, y - 27, 10, 8, T.cuivre, { ins: 4 }); } if (p > 4) for (const d of [-1, 1]) q.rect(CX + d * (w + 4), y - 4, 1, 10, T.or[4]); }
      }); s.feu.push([CX, SB - haut - (p > 1 ? 1 : 2), 1.6 + p * .72, p > 4 ? 1 : 0]); s.lam.push([CX, SB - haut - 4, 20 + p * 5]); s.fum.push([CX, p > 2 ? SB - 50 - (p - 3) * 14 : SB - haut - 10, .8]); bain(s, CX, SB - haut - 4, 16 + p * 4, p > 4 ? '#58b8ff' : '#ff8a34', p > 4 ? .8 : 1.5); return [0, 12, 26, 46, 66, 74][p];
    },
    auberge(s, n, p) { // des étages de travers, empilés comme des malles
      const T = s.T, on = s.M.fen, r = rng(5); let y = SB; volume(s, 0, 0, LB, SB, (q) => { for (let k = 0; k < p; k++) { const w = 21 - k * 1.2 + (k & 1) * 3, h = k ? 10 : 11, x = Math.round(CX - w / 2 + [0, 1, -1, 2, -1][k]); y -= h; mur(q, x, y, Math.round(w), h, k ? (k & 1 ? T.ocre : T.crepi) : T.pierre, k ? 'crepi' : 'bloc', { ombre: 2, rh: 4, bw: 6 }); if (k) colombage(q, x, y, Math.round(w), h, 4); for (let i = 0; i < 3; i++) if (k || i === 0) fenetre(q, x + 3 + i * 6, y + 3, 3, 4, hash2(i + 7, k) < on + .1); if (k === 1 && p > 2) { q.rect(x - 2, y + h - 1, 5, 1, T.bois[4]); for (let i = 0; i < 5; i += 2) q.rect(x - 2 + i, y + h - 4, 1, 3, T.bois[3]); } }
        cheminee(q, CX + 5, y - 13 - p, 4, 12, 'brique', .9); if (p > 3) cheminee(q, CX - 8, y - 11, 3, 10, 'fer', .5); toit(q, CX - 14, y - 10 - (p > 2 ? 2 : 0), 28, 11 + (p > 2 ? 2 : 0), T.tuile, { ins: 7 }); if (p > 1) { pignon(q, CX - 7, y - 9, 11, 8, T.crepi, T.tuile); fenetre(q, CX - 3, y - 6, 3, 3, on > .2); } });
      s.rect(CX + 1, SB - 9, 6, 9, s.M.lampe ? FEU[2] : T.bois[1]); s.rect(CX + 1, SB - 9, 6, 1, T.pierre[5]); s.rect(CX + 10, SB - 13, 5, 1, T.fer[3]); s.rect(CX + 12, SB - 12, 4, 4, T.or[4]); s.rect(CX + 12, SB - 9, 4, 1, T.or[2]); if (p > 2) for (let i = 0; i < 5; i++) { s.set(CX - 12 + i * 5, SB - 12 + (i & 1), i & 1 ? '#ff7a5a' : FEU[1]); } s.lam.push([CX + 4, SB - 6, 15]); bain(s, CX + 4, SB - 5, 16, '#ffb050', 1.4); return SB - y + 14 + p;
    },
  };
  function bat(hum, { id, n, max }) {
    const s = new Feuille(LB, HB, hum), T = s.T, p = palier(n, max); if (p) { s.haut = BATS[id](s, n, p); return s; }
    for (const x of [8, 37]) { s.rect(x, SB - 9, 2, 9, T.bois[4]); s.rect(x, SB - 9, 2, 1, T.rouge[4]); } for (let x = 10; x < 37; x++) s.set(x, SB - 7 + Math.round(Math.sin((x - 10) / 27 * Math.PI) * 2.4), T.creme[3]); // un terrain borné, des planches, un tas de pierres
    volume(s, 12, SB - 7, 22, 8, (q) => { for (let k = 0; k < 3; k++) { q.rect(20 + (k & 1), SB - 2 - k * 2, 12, 2, T.bois[4 - (k & 1)]); q.rect(20 + (k & 1), SB - 1 - k * 2, 12, 1, T.bois[2]); } for (const [x, y] of [[13, 0], [16, 0], [15, -2]]) { q.rect(x, SB - 3 + y, 3, 3, T.pierre[3]); q.rect(x, SB - 3 + y, 3, 1, T.pierre[5]); } }); s.haut = 12; return s;
  }

  /* ---------- le premier plan et les accessoires mobiles ---------- */
  const OBJETS = {
    reverbere(s) { const T = s.T; volume(s, 0, 0, 30, 130, (q) => { DECOR.poutre(q, 14, 128, 14, 16, 4, T.fer, s.M.lit); q.rect(10, 116, 9, 12, T.fer[2]); q.rect(9, 114, 11, 2, T.fer[4]); q.rect(12, 60, 5, 2, T.fer[4]); q.rect(9, 14, 11, 2, T.fer[3]); for (let j = 0; j < 12; j++) { const d = 3 + (11 - j) * .28; for (let i = Math.round(-d); i < d; i++) q.set(14 + i, 3 + j, s.M.lampe ? FEU[clamp(Math.floor(Math.hypot(i, j - 6) / 2.4), 0, 2)] : T.ardoise[i + j < 5 ? 5 : 3]); } q.rect(8, 1, 13, 2, T.cuivre[3]); q.rect(11, 0, 7, 1, T.cuivre[4]); q.rect(14, 3, 1, 12, T.fer[2]); }); s.lam.push([14, 9, 34]); },
    etal(s) { const T = s.T; caisse(s, 4, 38, 26, 20); caisse(s, 30, 38, 20, 14); for (const [x, y, c] of [[8, 17, 'or'], [12, 16, 'rouge'], [16, 17, 'rouge'], [20, 16, 'or'], [24, 17, 'vert'], [34, 23, 'cuivre'], [39, 22, 'cuivre'], [44, 23, 'cuivre']]) { s.rect(x - 1, y, 5, 3, T[c][3]); s.rect(x, y - 1, 3, 1, T[c][4]); s.set(x, y, T[c][5]); } },
    amarre(s) { const T = s.T; volume(s, 0, 0, 40, 30, (q) => { mur(q, 6, 4, 9, 26, T.fer, 'crepi', { rond: .9 }); q.rect(4, 2, 13, 3, T.fer[4]); q.rect(4, 5, 13, 1, T.fer[1]); for (let i = 0; i < 24; i++) { const y = 12 + Math.sin(i / 24 * 3.1) * 9; q.rect(15 + i, Math.round(y), 1, 2, T.paille[i % 3 ? 3 : 1]); } }); },
    barge(s) { const T = s.T; volume(s, 0, 0, 86, 34, (q) => { for (let j = 0; j < 9; j++) for (let x = 4 + j; x < 82 - j * .6; x++) q.set(x, 23 + j - (x > 72 ? (x - 72) >> 2 : 0) - (x < 12 ? (12 - x) >> 2 : 0), T.bois[j < 1 ? 5 : j === 4 ? 1 : j > 6 ? 1 : 2 + ((x >> 3) & 1)]); mur(q, 56, 9, 17, 13, T.bois, 'planche'); toit(q, 54, 4, 21, 6, T.cuivre, { ins: 3 }); fenetre(q, 62, 13, 4, 4, q.M.lampe > 0); foliage(q, rng(3), 24, 19, 12, 7, T.ardoise, { lx: s.M.lit, ly: -.8 }); foliage(q, rng(4), 42, 20, 9, 6, T.tuile, { lx: s.M.lit, ly: -.8 }); }); for (const [x, y] of [[20, 15], [27, 14], [40, 16]]) s.rect(x, y, 2, 1, '#7dffb8'); lanterne(s, 79, 13, 20); s.rect(79, 17, 1, 5, T.fer[2]); },
    table(s) { const T = s.T; volume(s, 0, 0, 44, 24, (q) => { q.rect(1, 4, 42, 2, T.bois[5]); q.rect(1, 6, 42, 2, T.bois[3]); q.rect(1, 8, 42, 1, T.bois[1]); for (const x of [6, 34]) { q.rect(x, 9, 4, 13, T.bois[2]); q.rect(x + (s.M.lit > 0 ? 3 : 0), 9, 1, 13, T.bois[4]); } q.rect(8, 15, 28, 2, T.bois[2]); }); },
    tabouret(s) { const T = s.T; volume(s, 0, 0, 16, 18, (q) => { q.rect(1, 2, 14, 2, T.bois[5]); q.rect(1, 4, 14, 1, T.bois[2]); for (const x of [3, 11]) q.rect(x, 5, 2, 11, T.bois[2]); }); },
    chope(s) { const T = s.T; volume(s, 0, 0, 9, 10, (q) => { q.rect(1, 3, 5, 6, T.bois[3]); q.rect(1, 3, 1, 6, T.bois[4]); q.rect(1, 5, 5, 1, T.or[3]); q.rect(1, 1, 5, 2, T.creme[5]); q.rect(6, 4, 1, 4, T.bois[4]); }); },
    retournee(s) { const T = s.T; volume(s, 0, 0, 9, 10, (q) => { q.rect(1, 3, 5, 6, T.bois[2]); q.rect(1, 3, 5, 1, T.bois[4]); q.rect(1, 6, 5, 1, T.or[2]); q.rect(6, 5, 1, 3, T.bois[3]); }); },
    enseigne(s) { const T = s.T; volume(s, 0, 0, 17, 15, (q) => { q.rect(1, 1, 15, 13, T.bois[1]); q.rect(2, 2, 13, 11, T.noir[2]); for (const [x, y, w, h] of [[4, 4, 9, 3], [2, 5, 3, 1], [7, 7, 4, 2], [5, 9, 8, 2]]) q.rect(x, y, w, h, T.or[4]); q.rect(4, 4, 9, 1, T.or[5]); }); },
    chopine(s) { const T = s.T; volume(s, 0, 0, 14, 15, (q) => { q.rect(1, 1, 12, 13, T.bois[1]); q.rect(2, 2, 10, 11, T.rouge[2]); q.rect(4, 6, 5, 6, T.or[3]); q.rect(4, 4, 5, 2, T.creme[5]); q.rect(9, 7, 2, 3, T.or[4]); }); },
  }, TAILLES = { reverbere: [30, 130], etal: [52, 42], amarre: [40, 30], barge: [86, 34], table: [44, 24], tabouret: [16, 18], chope: [9, 10], retournee: [9, 10], enseigne: [17, 15], chopine: [14, 15] };

  const RUES = [rue0, rue1, rue2, rue3];
  RIG.JOBS.cite = (quoi, hum, o = {}) => {
    if (quoi === 'ciel') { const s = ciel(hum, o); return Object.assign(s.rendu(), { astre: s.astre }); } if (quoi === 'nuages') return DECOR.clouds(HUMEURS[hum]); if (quoi === 'monts') return monts(hum, o).rendu(); if (quoi === 'quartier') return quartier(hum, o).rendu(); if (quoi === 'porte') return porte(hum).rendu();
    if (quoi === 'bat') { const s = bat(hum, o); return Object.assign(s.rendu(), { haut: s.haut }); }
    if (quoi === 'rue') { const x0 = o.i * MUR, s = new Feuille(MUR, HAUT + BAS, hum, 0, x0, 0); if (o.i < 3) { sol(s, x0, Math.min(x0 + MUR, PORTE)); RUES[o.i](s); } else { RUES[3](s); } if (o.i < 2) RUES[o.i + 1](s.suite = new Feuille(12, HAUT + BAS, hum, 0, x0 + MUR - 12, 0)); if (s.suite) for (let y = 0; y < s.h; y++) for (let x = 0; x < 12; x++) { const p = s.suite.px[y * 12 + x]; if (p) s.px[y * MUR + MUR - 12 + x] = p; } if (o.i === 3) sol(s, x0, PORTE); return s.rendu(); }
    const s = new Feuille(...TAILLES[quoi], hum); OBJETS[quoi](s); return s.rendu();
  };

  /* ---------- l'âne de l'expédition et le mannequin d'entraînement ---------- */
  mat('citePaille', '#2a1a1c', ['#4a3028', '#7c5a34', '#b08a4c', '#d8b870', '#f4e0a4'], { amb: .2, dif: .62 });
  mat('ane', '#1e1626', ['#3a2c3c', '#5c4a54', '#857072', '#ae9a90', '#d4c4b2'], { amb: .2, dif: .62 });
  function ane(P, p) {
    const y = p.y || 0, hx = -17, hy = -32 + p.tete; for (const [x, d] of [[-9, 2], [9, -1]]) { P.begin().limb(x + 2, -20, 2.6, x + 2 + d, -9, 1.8).limb(x + 2 + d, -9, 1.8, x + 2, -1, 1.6).commit('ane', { bias: -.2 }); P.begin().ball(x + 1.6, -1, 2, 1.4).commit('ink', { edge: 1 }); }
    const q = chain(15, -26, 1.2 + p.queue * .3, 4, 4, .12, p.queue * .3, 0, .6); for (let i = 1; i < q.length; i++) P.begin().limb(q[i - 1][0], q[i - 1][1], 1.1, q[i][0], q[i][1], i === q.length - 1 ? 2 : .9).commit(i === q.length - 1 ? 'hair' : 'ane', { edge: 1 });
    P.begin(3).ball(8, -23 + y, 8.4, 7.4).ball(-5, -23 + y, 8, 7).limb(-9, -26 + y, 5, hx + 4, hy + 3, 3.6).commit('ane'); for (const [x, d] of [[-10, -1], [8, 1]]) { P.begin().limb(x, -19 + y, 3, x + d, -9, 2).limb(x + d, -9, 2, x, -1, 1.7).commit('ane', { edge: 1 }); P.begin().ball(x - .4, -1, 2.2, 1.5).commit('ink', { edge: 1 }); }
    for (let i = 0; i < 5; i++) P.begin().lock(-8 - i * 1.7, -30 - i * 1.2 + y + p.tete * i * .16, 1.6, -4, 2, .2).commit('hair', { edge: 1 });
    for (const s of [1, 0]) P.begin().lock(hx + 5 + s * 2, hy - 2, 3 + s * 2 + p.or * 3, -10 + Math.abs(p.or) * 2, 3.6, s ? .2 : -.1).commit('ane', { edge: 1, bias: s ? -.14 : .08 }); P.begin(2).ball(hx + 2, hy, 4.4, 4).limb(hx, hy + 1, 3.4, hx - 6, hy + 5, 2.8).commit('ane', { edge: 1, bias: .04 }); P.begin().ball(hx - 7, hy + 5.4, 2.8, 2.4).commit('charlight', { edge: 1 }); P.dot(hx - 8, hy + 5, 'ink', .1); P.dot(hx, hy - 1, 'ink', .1); P.dot(hx, hy - 2, p.clin ? 'ane' : 'ink', p.clin ? .3 : .1); P.dot(hx - 1, hy - 2, p.clin ? 'ane' : 'fang', p.clin ? .3 : .95); P.path([[hx - 3, hy + 6], [hx + 1, hy + 3], [hx + 4, hy - 2]], 'leather', .5);
    // le bât : couverture rouge, deux sacoches, un rouleau, une lanterne
    P.begin().poly([[-5, -31 + y], [11, -31 + y], [12, -18 + y], [-6, -18 + y]], { bevel: 3 }).commit('scarf', { edge: 1 }); P.line(-5, -19 + y, 11, -19 + y, 'gold', .8); P.begin(1).ball(-1, -21 + y, 4.6, 5.6).commit('leather'); P.begin(1).ball(8, -21 + y, 4.4, 5.6).commit('leather'); for (const x of [-1, 8]) { P.line(x - 4, -23 + y, x + 3, -23 + y, 'leather', .15); P.dot(x, -22 + y, 'gold', .9); } P.begin().limb(-3, -33 + y, 3.2, 10, -33 + y, 3.2).commit('cloth'); for (const x of [0, 7]) P.line(x, -36 + y, x, -30 + y, 'leather', .3);
    return { chest: [0, -24], eye: [hx, hy], mouth: [hx - 8, hy + 6], nose: [hx - 9, hy + 5] };
  }
  const REPOS = (n, fps, pose, o) => Object.assign({ n, fps, pose }, o);
  ACTORS.ane = { pen: [70, 60, 34, 54], light: [-.4, -.75, .55], rim: [1, -1], draw: ane, fight: { front: 20, hit: [10, 20], shadow: [40, 6, 0] }, clips: { repos: REPOS(28, 8, (t) => ({ tete: K(t, [[0, 0], [.3, 1.4], [.5, 9], [.72, 9], [.86, 0], [1, 0]]), or: K(t, [[0, 0], [.14, 0], [.18, 1], [.22, -.3], [.26, 0], [.5, .8], [.8, .6], [1, 0]]), queue: Math.sin(t * TAU * 3), clin: Math.abs(t - .4) < .03, y: Math.sin(t * TAU) * .3 }), { loop: true }) } };
  ACTORS.mannequin = { pen: [60, 64, 30, 58], light: [-.4, -.75, .55], rim: [1, -1], fight: { front: 9, hit: [6, 26], shadow: [24, 5, 0] },
    draw(P, p) { const a = p.a, X = (y) => Math.sin(a) * -y, Y = (y) => Math.cos(a) * y; P.begin().poly([[-9, 0], [-7, -3], [7, -3], [9, 0]], { bevel: 1 }).commit('wood'); P.begin().limb(0, -2, 1.8, X(-16), Y(-16), 1.7).commit('wood'); P.use(RIG.xf(X(-16), Y(-16), a * 1.25)); P.begin().limb(-13, -13, 1.6, 13, -13, 1.6).commit('wood', { bias: -.06 }); P.begin(2).ball(0, -11, 6.6, 8).ball(0, -4, 5.4, 5).commit('citePaille'); for (const y of [-14, -6]) P.line(-6, y, 6, y, 'leather', .4); P.begin().ball(0, -11, 3.6, 3.8).commit('scarf', { edge: 1 }); P.begin().ball(0, -11, 1.8, 2).commit('fang', { edge: 1 }); P.dot(0, -11, 'scarf', .4); P.begin().ball(0, -24, 5, 5.4).commit('citePaille', { bias: .08 }); P.dot(-2, -25, 'ink', .1); P.dot(2, -25, 'ink', .1); P.line(-2, -22, 2, -22, 'ink', .1); P.begin().poly(spline([[-7, -27], [-4, -31], [4, -31], [7, -27]], true, 3), { bevel: 2 }).commit('m1'); for (const s of [-1, 1]) for (let i = -1; i < 2; i++) P.line(s * 13, -13 + i, s * 16, -13 + i * 2.4, 'citePaille', .8); P.use(null); return { chest: [0, -27], eye: [0, -40], mouth: [0, -38], nose: [0, -39] }; },
    clips: { repos: REPOS(4, 4, () => ({ a: 0 }), { loop: true }), touche: REPOS(16, 26, (t) => ({ a: K(t, [[0, 0], [.12, .42, 'o'], [.34, -.24], [.54, .15], [.74, -.07], [1, 0]]) }), { next: 'repos' }) } };

  RIG.CITE = { HUMEURS, LONG, HAUT, BAS, SOCLE, MUR, PORTE, PAS, LOT0, SOL2, B, LMONT, HMONT, LQ, STELE, LB, HB, CX, SB, palier, FEU };
});
