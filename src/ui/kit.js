/* KIT « L'ATELIER » : toute l'interface de L'Héritier de l'Enclume est un objet de la forge.
 *
 * Aucune image externe : chaque matière, chaque cadre et chaque icône est dessiné ici, au chargement,
 * sur une grille où 1 pixel d'art = 2 pixels CSS, puis exposé en variable CSS :
 *   --tex-*    matières à répéter (acier, bois, parchemin…)
 *   --cadre-*  cadres à découper en 9 (border-image)
 *   --piece-*  petites pièces d'une seule image (rivet, sceau, levier…)
 * et en classes .i-<nom> pour les icônes : <i class="k-ico i-epee"></i>, ou KIT.ico('epee').
 * KIT.url('tex-acier'), KIT.url('ico-epee')… donnent l'image elle-même, en data URL.
 *
 * La lumière est la même partout : une lune froide et faible en haut à gauche,
 * la fournaise en bas. Tout bord bas prend donc un liseré chaud.
 * La fenêtre SYSTÈME est la seule chose froide de l'écran.
 */
(function atelier(root) {
  'use strict';
  const KIT = (root.KIT = root.KIT || {});

  // ================================================================== couleurs
  // Rampes reprises du monde du jeu : 0 = contour, puis du plus sombre au reflet.
  // Les ombres glissent vers le violet, les lumières vers le jaune.
  const R = {
    acier:     ['#07060a', '#111118', '#1c1d27', '#2b2d39', '#454957', '#6e7484', '#a6adbb', '#e0e5ec'],
    bois:      ['#0e070c', '#1a0e13', '#28151a', '#3a2021', '#53302a', '#754634', '#a06a45', '#d09a62'],
    laiton:    ['#24100c', '#4f2813', '#8a5219', '#c2851f', '#eab03a', '#ffd97a', '#fff5cf'],
    cuir:      ['#140a0d', '#2a1617', '#43241f', '#623527', '#8a5134', '#b9794a', '#e6b476'],
    parchemin: ['#3b2018', '#7d5638', '#a97e50', '#cfa86c', '#e6c78c', '#f3deac', '#fdf2cf'],
    chaud:     ['#4a0b18', '#8c1a1c', '#cf3a1a', '#f56a1c', '#ff9c2e', '#ffcd55', '#fff0b0', '#ffffff'],
    sang:      ['#26060f', '#4e0d1a', '#801826', '#b3262f', '#de4a3e', '#ff8566', '#ffc9a8'],
    vert:      ['#0b2017', '#164a2c', '#22773c', '#45a94e', '#83d66a', '#c7f59c', '#f4ffd8'],
    holo:      ['#040a24', '#081746', '#0f2f7e', '#1f5cc8', '#3f9bff', '#8fd3ff', '#dff6ff', '#ffffff'],
    // les dix métaux
    cuivre:    ['#2e0f14', '#5a2420', '#8f3f28', '#c0602f', '#e88f4c', '#ffc78c', '#fff0d4'],
    fer:       ['#12131f', '#2b2f42', '#495067', '#717c92', '#a1acbe', '#d5dde7', '#ffffff'],
    argent:    ['#1a1d3a', '#3b4470', '#6878aa', '#9fb2d8', '#cfdef4', '#f2f9ff', '#ffffff'],
    mithril:   ['#06222e', '#0d4350', '#17706e', '#2da58f', '#69d9b3', '#bdf9d6', '#ffffff'],
    obsidienne:['#0a0616', '#1a1030', '#2e1c55', '#4b2f82', '#7a4fbd', '#bd8cf5', '#f3e0ff'],
    astralite: ['#3a1a10', '#84451a', '#c27a1f', '#f0b132', '#ffdc66', '#fff5bc', '#ffffff'],
    selenite:  ['#1e1838', '#463a74', '#7668ac', '#a89cda', '#d2caf4', '#f4f0ff', '#ffffff'],
    vermeil:   ['#2a0610', '#6a1022', '#aa2030', '#e04a30', '#ff9450', '#ffd89c', '#fff8e4'],
    givrenoir: ['#040e1a', '#0a2236', '#123e5c', '#1f6c94', '#52b4d8', '#b4f0ff', '#ffffff'],
    aurore:    ['#0e1c34', '#1c4a62', '#2a8c8c', '#58cc9e', '#b0f4b4', '#f2ffd6', '#ffffff'],
    // personnages et petites matières
    peau:      ['#3a1722', '#6b2f3a', '#a1534a', '#d2855d', '#f2b587', '#ffdcb0', '#fff1d6'],
    cheveux:   ['#1b0e17', '#2b161f', '#48232a', '#6d3832', '#965638', '#c38249', '#ecb86f'],
    lin:       ['#2a2238', '#4d4560', '#7d7489', '#b3a7a6', '#ddd0bb', '#f7ecd2', '#fffbea'],
    os:        ['#3b2f38', '#6f5f60', '#a8977f', '#d8c79c', '#f1e5bf', '#fffbe6', '#ffffff'],
    nuit:      ['#07060f', '#100e1f', '#1a1832', '#28284c', '#3d4270', '#6470a0', '#a4b4d8'],
    amethyste: ['#170630', '#371065', '#6722aa', '#a34be4', '#d696ff', '#fae8ff', '#ffffff'],
    saphir:    ['#0a0a3a', '#161f78', '#2549be', '#3f8cf0', '#8accff', '#e8fbff', '#ffffff'],
    rubis:     ['#2d0418', '#6b0a2a', '#b3163a', '#ee3b4a', '#ff8a80', '#ffe2d2', '#ffffff'],
    cendre:    ['#0f1020', '#23283f', '#424b64', '#6d788e', '#a3afbb', '#dfe7ea', '#ffffff'],
  };
  const METAUX = ['cuivre', 'fer', 'argent', 'mithril', 'obsidienne', 'astralite', 'selenite', 'vermeil', 'givrenoir', 'aurore'];
  const RARETES = ['normal', 'rare', 'epique', 'unique', 'legendaire', 'mythique', 'divin']; // 0 à 5 : les qualités des pièces, et les rangs des recrues jusqu'à Légendaire ; 6 : les Divins de la guilde (UI.ton)
  // Émail de rareté : 0 contour … 5 éclat. Mêmes teintes que les données du jeu.
  const EMAIL = [
    ['#16161f', '#33343f', '#5b5d6c', '#8d90a0', '#b8b8c8', '#ececf4'],
    ['#07142e', '#0f2f66', '#1d5cab', '#4aa3ff', '#93ccff', '#e2f4ff'],
    ['#19082f', '#3d1669', '#7132b4', '#b56cff', '#d9aeff', '#f8ebff'],
    ['#2c0d08', '#6b2410', '#b84a18', '#ff8a3c', '#ffb87a', '#ffeed6'],
    ['#2b1407', '#74440f', '#c08617', '#ffd23c', '#ffe889', '#fffbdd'],
    ['#2b0513', '#70102e', '#b91c48', '#ff4d6d', '#ff94a4', '#ffe6e6'],
    ['#04222a', '#0e5a66', '#1fa0a6', '#7df0e0', '#cffff2', '#ffffff'],
  ];
  KIT.RAMPES = R; KIT.METAUX = METAUX; KIT.RARETES = RARETES; KIT.EMAIL = EMAIL;

  // ================================================================== petit moteur
  const cacheRGB = {};
  function rgb(h) {
    if (cacheRGB[h]) return cacheRGB[h];
    const n = parseInt(h.slice(1, 7), 16);
    return (cacheRGB[h] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]);
  }
  const HEX = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0')), octet = (v) => (v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v));
  const hexa = (r, g, b) => '#' + HEX[octet(r)] + HEX[octet(g)] + HEX[octet(b)];
  const cacheMix = {}; // les mêmes mélanges reviennent des milliers de fois : couleur → couleur → dose
  function mix(a, b, t) {
    const n = cacheMix[a] || (cacheMix[a] = {}), m = n[b] || (n[b] = new Map()); let c = m.get(t); if (c) return c;
    const A = rgb(a), B = rgb(b); m.set(t, (c = hexa(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t))); return c;
  }
  const borne = (v, a, b) => (v < a ? a : v > b ? b : v);
  function hasard(graine) {
    let a = graine >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function bruitP(x, y, s) { let h = (x | 0) * 374761393 + (y | 0) * 668265263 + (s | 0) * 1274126177; h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 2246822519); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; }
  // bruit lissé, raccordable : px, py = période en cellules. Sans fermeture ni tableau : c'est la boucle la plus chaude du chargement
  function bruit(x, y, s, px, py) {
    const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi, x0 = xi, x1 = xi + 1, y0 = yi, y1 = yi + 1; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    if (px) { x0 = ((x0 % px) + px) % px; x1 = ((x1 % px) + px) % px; } if (py) { y0 = ((y0 % py) + py) % py; y1 = ((y1 % py) + py) % py; }
    const h = bruitP(x0, y0, s), b = bruitP(x0, y1, s), H = h + (bruitP(x1, y0, s) - h) * fx, B = b + (bruitP(x1, y1, s) - b) * fx; return H + (B - H) * fy;
  }
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const trame = (x, y) => BAYER[((y & 3) << 2) | (x & 3)];

  /* Safari, donc tout iPhone, lisse les textures répétées et les cadres malgré « pixelated » (bugs WebKit 177037 et 289023) : on lui donne des images
     déjà agrandies, un pixel d'image par pixel d'écran. image-set annonce l'échelle ; les mesures du CSS restent en pixels d'art. */
  const LOUPE = /Apple/.test((root.navigator || {}).vendor || '') ? borne(Math.round(2 * (root.devicePixelRatio || 1)), 2, 6) : 1, JEU = root.CSS && root.CSS.supports && root.CSS.supports('background-image', 'image-set(url("a.png") 2x)') ? 'image-set' : '-webkit-image-set';
  const enCSS = (u) => (LOUPE > 1 ? `${JEU}(url(${u}) ${LOUPE}x)` : `url(${u})`);
  let etabli = null, plan = null; // un seul canvas pour toutes les textures, gardé en mémoire vive : pas d'aller-retour avec la carte graphique
  function versURL(src, w, h) {
    if (!etabli) { etabli = document.createElement('canvas'); plan = etabli.getContext('2d', { willReadFrequently: true }); }
    etabli.width = w * LOUPE; etabli.height = h * LOUPE; if (LOUPE > 1) { plan.imageSmoothingEnabled = false; plan.drawImage(src, 0, 0, w * LOUPE, h * LOUPE); } else plan.putImageData(src, 0, 0); return etabli.toDataURL();
  }
  class Toile {
    constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); }
    px(x, y, c, a = 1) {
      x = Math.floor(x); y = Math.floor(y);
      if (!c || x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
      const i = (y * this.w + x) * 4, C = rgb(c), d = this.d;
      if (a >= 1 || !d[i + 3]) { d[i] = C[0]; d[i + 1] = C[1]; d[i + 2] = C[2]; d[i + 3] = Math.round(a * 255); return this; }
      d[i] += (C[0] - d[i]) * a; d[i + 1] += (C[1] - d[i + 1]) * a; d[i + 2] += (C[2] - d[i + 2]) * a; d[i + 3] = Math.max(d[i + 3], Math.round(a * 255));
      return this;
    }
    vide(x, y) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return true; return this.d[(y * this.w + x) * 4 + 3] === 0; }
    efface(x, y) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[(y * this.w + x) * 4 + 3] = 0; return this; }
    lit(x, y) { const i = (y * this.w + x) * 4, d = this.d; return hexa(d[i], d[i + 1], d[i + 2]); }
    rect(x, y, w, h, c, a) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c, a); return this; }
    h_(x, y, n, c, a) { return this.rect(x, y, n, 1, c, a); }
    v_(x, y, n, c, a) { return this.rect(x, y, 1, n, c, a); }
    ligne(x0, y0, x1, y1, c, a) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
      for (let n = 0; n < 999; n++) { this.px(x0, y0, c, a); if (x0 === x1 && y0 === y1) break; const q = 2 * e; if (q >= dy) { e += dy; x0 += sx; } if (q <= dx) { e += dx; y0 += sy; } }
      return this;
    }
    poly(p, c, a) { // polygone plein, règle pair-impair au centre du pixel
      let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; for (const [x, y] of p) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
      for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
        const X = x + 0.5, Y = y + 0.5; let dans = false;
        for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if (yi > Y !== yj > Y && X < ((xj - xi) * (Y - yi)) / (yj - yi) + xi) dans = !dans; }
        if (dans) this.px(x, y, typeof c === 'function' ? c(x, y) : c, a);
      }
      return this;
    }
    disque(cx, cy, rx, ry, c, a) {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry; if (u * u + v * v <= 1) this.px(x, y, typeof c === 'function' ? c(u, v, x, y) : c, a);
      }
      return this;
    }
    colle(s, x0, y0, o = {}) {
      for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
        const X = o.fx ? s.w - 1 - x : x, Y = o.fy ? s.h - 1 - y : y, i = (Y * s.w + X) * 4, al = s.d[i + 3];
        if (al) this.px(x0 + x, y0 + y, hexa(s.d[i], s.d[i + 1], s.d[i + 2]), (al / 255) * (o.a == null ? 1 : o.a));
      }
      return this;
    }
    // contour extérieur automatique d'un pixel
    cerne(c, diag) {
      const V = diag ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]], T = [];
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.vide(x, y) && V.some(([a, b]) => !this.vide(x + a, y + b))) T.push([x, y]);
      T.forEach(([x, y]) => this.px(x, y, typeof c === 'function' ? c(x, y, this) : c)); return this;
    }
    // la fournaise éclaire par-dessous : chaque bord bas vire à l'orange
    braiseBas(f = 0.45, c = '#ff8a34') {
      const T = [];
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.vide(x, y) && this.vide(x, y + 1)) T.push([x, y]);
      T.forEach(([x, y]) => this.px(x, y, mix(this.lit(x, y), c, f))); return this;
    }
    canvas() { const k = document.createElement('canvas'); k.width = this.w; k.height = this.h; k.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0); return k; }
    url() { return versURL(LOUPE > 1 ? this.canvas() : new ImageData(this.d, this.w, this.h), this.w, this.h); }
  }
  KIT.Toile = Toile; KIT.outils = { rgb, mix, borne, hasard, bruit, trame, hexa };

  const VARS = {}; // nom → toile
  const pose = (nom, toile) => { VARS[nom] = toile; return toile; };

  // ================================================================== matières
  // Acier noirci au marteau : des creux jointifs, chacun avec un bord bas éclairé.
  function acier(w, h, graine, o = {}) {
    const t = new Toile(w, h), r = hasard(graine), pas = o.pas || 8, nx = Math.round(w / pas), ny = Math.round(h / pas), C = [];
    const pal = o.pal || ['#191a22', '#1f2029', '#262831', '#2e303b', '#3a3d49'];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) C.push([(i + 0.5 + (r() - 0.5) * 0.9 + (j & 1 ? 0.5 : 0)) * (w / nx), (j + 0.5 + (r() - 0.5) * 0.8) * (h / ny), 0.85 + r() * 0.3, r()]);
    const lx = (w / nx) * 2.6, ly = (h / ny) * 2.4; // au-delà, un creux ne peut plus être l'un des deux plus proches
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let b1 = 1e9, b2 = 1e9, m = null, mx = 0, my = 0;
      for (const c of C) { let dx = x - c[0], dy = y - c[1]; if (dx > w / 2) dx -= w; if (dx < -w / 2) dx += w; if (dy > h / 2) dy -= h; if (dy < -h / 2) dy += h; if (dx > lx || dx < -lx || dy > ly || dy < -ly) continue; const d = Math.sqrt(dx * dx + dy * dy * 1.3225) / c[2]; if (d < b1) { b2 = b1; b1 = d; m = c; mx = dx; my = dy; } else if (d < b2) b2 = d; }
      const n = Math.hypot(mx, my) || 1, bord = borne(1 - (b2 - b1) / 3.2, 0, 1), dir = (mx * 0.35 + my * 0.94) / n; // creux : la lèvre basse prend la lumière
      let v = 2 + dir * bord * 1.5 + (m[3] - 0.5) * 0.9 + (bruit(x / 3, y / 3, graine + 5, w / 3, h / 3) - 0.5) * 0.7;
      t.px(x, y, pal[borne(Math.round(v), 0, 4)]);
    }
    return t;
  }
  // Bois sombre et huilé : planches horizontales, fil, nœuds, joints.
  function bois(w, h, graine, o = {}) {
    const t = new Toile(w, h), r = hasard(graine), hp = o.planche || 22, n = Math.round(h / hp), pal = o.pal || ['#0c0609', '#170c11', '#1f1116', '#27161a', '#311c1e', '#40261f'];
    for (let p = 0; p < n; p++) {
      const y0 = Math.round((p * h) / n), y1 = Math.round(((p + 1) * h) / n), base = 2.2 + r() * 0.9, sd = graine + p * 31, joint = Math.floor(r() * w);
      const noeuds = []; if (r() < 0.75) noeuds.push([Math.floor(r() * w), y0 + 6 + r() * (hp - 12), 2.4 + r() * 1.6]);
      for (let y = y0; y < y1; y++) for (let x = 0; x < w; x++) {
        let gy = y; for (const [nx, ny, nr] of noeuds) { let dx = x - nx; if (dx > w / 2) dx -= w; if (dx < -w / 2) dx += w; const d = Math.hypot(dx / 2.2, y - ny); gy += Math.sign(y - ny || 1) * Math.max(0, nr * 1.6 - d * 0.55); }
        const onde = (bruit(x / 16, p * 7, sd, w / 16, 0) - 0.5) * 4, fil = bruit((x + (gy | 0) * 37) / 26, gy * 1.05 + onde, sd + 3, w / 26 | 0 || 1, 0), fin = bruit(x / 7, (gy + onde) * 1.9, sd + 9, w / 7 | 0 || 1, 0);
        let v = base + (fil - 0.5) * 2.4 + (fin - 0.5) * 1.1;
        for (const [nx, ny, nr] of noeuds) { let dx = x - nx; if (dx > w / 2) dx -= w; if (dx < -w / 2) dx += w; const d = Math.hypot(dx / 1.5, y - ny); if (d < nr) v = d < nr * 0.45 ? 0.6 : d < nr * 0.8 ? 3.6 : 1.4; }
        if (y === y0) v += 1.1; if (y === y1 - 2) v -= 0.8; if (y === y1 - 1) v = 0;
        if (x === joint && y < y1 - 1) v = 0; if (x === (joint + 1) % w && y < y1 - 1) v += 0.9;
        t.px(x, y, pal[borne(Math.round(v), 0, 5)]);
      }
      for (const dx of [-4, 5]) { const X = (joint + dx + w) % w, Y = Math.round((y0 + y1) / 2) - 1; t.px(X, Y, '#5a5d72').px(X + 1 < w ? X + 1 : 0, Y, '#34354a').px(X, Y + 1, '#34354a').px(X + 1 < w ? X + 1 : 0, Y + 1, '#8a4a2a').px(X, Y - 1, '#0c0609').px(X + 1 < w ? X + 1 : 0, Y - 1, '#0c0609'); }
    }
    return t;
  }
  function parchemin(w, h, graine) { // fibres couchées et larges taches très douces : la répétition ne doit pas se voir
    const t = new Toile(w, h), r = hasard(graine), C = ['#e0c48b', '#e6cb93', '#ead09a', '#eed6a3'];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n = bruit(x / (w / 3), y / (h / 5), graine, 3, 5) * 0.55 + bruit(x / (w / 5), y / 1.5, graine + 3, 5, Math.round(h / 1.5)) * 0.45;
      t.px(x, y, C[borne(Math.floor((n - 0.2) * 6.4 + (trame(x, y) - 0.5) * 0.5), 0, 3)]);
    }
    for (let i = 0; i < (w * h) / 150; i++) { const x = r() * w | 0, y = r() * h | 0, n = 2 + r() * 5 | 0, c = r() < 0.6 ? '#f3dfae' : '#d6b87e'; for (let k = 0; k < n; k++) t.px((x + k) % w, y, c); }
    return t;
  }
  function cuir(w, h, graine, pal) {
    const t = new Toile(w, h); pal = pal || [R.cuir[1], mix(R.cuir[1], R.cuir[2], 0.6), R.cuir[2], mix(R.cuir[2], R.cuir[3], 0.5)];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = bruit(x / 2.2, y / 2, graine, w / 2.2 | 0, h / 2 | 0) * 0.55 + bruit(x / 9, y / 8, graine + 2, w / 9 | 0, h / 8 | 0) * 0.45; t.px(x, y, pal[borne(Math.floor(n * 5 - 0.6), 0, 3)]); }
    return t;
  }
  // Lueur de la fournaise : bandes franches, tramées entre elles, à poser en bas.
  function lueur(h, c, forte, o = {}) {
    const t = new Toile(8, h), N = o.bandes || 7;
    for (let y = 0; y < h; y++) for (let x = 0; x < 8; x++) { const k = Math.pow((y + 1) / h, o.p || 1.7) * N, q = Math.floor(k) + (k % 1 > trame(x, y) ? 1 : 0); if (q) t.px(x, o.haut ? h - 1 - y : y, c, (q / N) * forte); }
    return t;
  }

  // ================================================================== cadres (à découper en 9)
  const BR = ['#2c1a1b', '#5c2c20', '#a3532a', '#e0893f', '#ffc46e']; // liseré de braise, du mourant au vif
  // distance au bord d'un rectangle à coins coupés ; le côté le plus proche (h, b, g, d, ou un coin) est laissé dans « cote »
  let cote = 'h';
  function dist(x, y, w, h, c) {
    const X = w - 1 - x, Y = h - 1 - y; let d = y; cote = 'h';
    if (x < d) { d = x; cote = 'g'; } if (X < d) { d = X; cote = 'd'; } if (Y < d) { d = Y; cote = 'b'; }
    if (c) { if (x + y - c < d) { d = x + y - c; cote = 'hg'; } if (X + y - c < d) { d = X + y - c; cote = 'hd'; } if (x + Y - c < d) { d = x + Y - c; cote = 'bg'; } if (X + Y - c < d) { d = X + Y - c; cote = 'bd'; } }
    return d;
  }
  // peint un cadre anneau par anneau ; f(d, côté, x, y) rend une couleur, [couleur, alpha] ou rien
  function anneaux(w, h, c, f, t, x0 = 0, y0 = 0) {
    t = t || new Toile(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = dist(x, y, w, h, c); if (d < 0) continue; const q = f(d, cote, x, y); if (!q) continue; if (typeof q === 'string') t.px(x0 + x, y0 + y, q); else t.px(x0 + x, y0 + y, q[0], q[1]); }
    return t;
  }
  const usure = (s, x, y, p, g) => bruitP((s === 'h' || s === 'b' ? x : y) % p, s.charCodeAt(0), g); // petites irrégularités, raccordables
  function rivet(t, x, y, P = R.laiton, ombre = true) { // tête ronde 4×4
    const M = ['.54.', '5642', '4321', '.21.'];
    if (ombre) [[1, -1], [2, -1], [-1, 1], [-1, 2], [4, 1], [4, 2], [1, 4], [2, 4], [0, 0], [3, 0], [0, 3], [3, 3], [4, 3], [3, 4], [2, 5], [1, 5]].forEach(([a, b]) => t.px(x + a, y + b, '#07060a', b > 3 ? 0.55 : 0.75));
    M.forEach((l, j) => { for (let i = 0; i < 4; i++) if (l[i] !== '.') t.px(x + i, y + j, P[+l[i]]); });
    t.px(x + 2, y + 3, mix(P[2], '#ff9c2e', 0.55)); return t;
  }
  function clou(t, x, y, P = R.acier) { t.px(x, y, P[6]).px(x + 1, y, P[4]).px(x, y + 1, P[4]).px(x + 1, y + 1, P[2]); t.px(x, y + 2, '#07060a', 0.6).px(x + 1, y + 2, '#07060a', 0.6).px(x + 2, y + 1, '#07060a', 0.5); return t; }
  // coin de laiton galbé, comme sur la couverture d'un vieux registre
  function coin(t, w, h, coupe, sx, sy, N, P = R.laiton) {
    const m = (u, v) => u >= 0 && v >= 0 && Math.pow(u, 0.74) + Math.pow(v, 0.74) <= Math.pow(N, 0.74), cx = sx > 0 ? 0 : w - 1, cy = sy > 0 ? 0 : h - 1;
    for (let v = 0; v <= N + 1; v++) for (let u = 0; u <= N + 1; u++) {
      const x = cx + sx * u, y = cy + sy * v, d = dist(x, y, w, h, coupe); if (d < 1) continue;
      if (!m(u, v)) { if (d > 1 && (m(u - 1, v) || m(u, v - 1))) t.px(x, y, '#07060a', 0.7); continue; }
      let k = 3; const dedans = !m(u + 1, v) || !m(u, v + 1);
      if (dedans) k = sx > 0 && sy > 0 ? 2 : sx < 0 && sy > 0 ? 2 : sx > 0 ? 4 : 5;
      if (d === 1) k = sy > 0 ? (v <= u ? 5 : sx > 0 ? 5 : 3) : v <= u ? 4 : sx > 0 ? 4 : 2;
      if (d === 1 && u + v <= coupe + 1) k = sy > 0 ? 6 : 4;
      if (d === 2 && !dedans) k = 4;
      let c = P[k]; if (sy < 0 && (d === 1 && v <= u)) c = mix(c, '#ff9c2e', 0.6);
      t.px(x, y, c);
    }
    const a = 3; rivet(t, sx > 0 ? a : w - a - 4, sy > 0 ? a : h - a - 4, P);
  }

  // --- plaque d'acier boulonnée
  function cadrePlaque(genre, S = 16) {
    const N = S * 2 + 16, A = R.acier, t = anneaux(N, N, 3, (d, s, x, y) => {
      const n = usure(s, x, y, 16, 9);
      if (d === 0) return A[0];
      if (d === 1) return s === 'h' ? (n > 0.82 ? A[6] : n > 0.12 ? A[5] : A[4]) : s === 'g' ? (n > 0.8 ? A[5] : A[4]) : s === 'd' ? (n > 0.8 ? A[4] : A[3]) : s === 'b' ? (n > 0.8 ? BR[3] : n > 0.15 ? BR[2] : BR[1]) : s === 'hg' ? A[6] : s === 'hd' ? A[5] : s === 'bg' ? BR[1] : BR[3];
      if (d === 2) return s === 'h' || s === 'hg' ? A[3] : s === 'g' ? A[3] : s === 'b' || s === 'bd' || s === 'bg' ? BR[0] : A[2];
      return null;
    });
    if (genre === 'coins' || genre === 'haut') { coin(t, N, N, 3, 1, 1, 13); coin(t, N, N, 3, -1, 1, 13); } if (genre === 'coins') { coin(t, N, N, 3, 1, -1, 13); coin(t, N, N, 3, -1, -1, 13); }
    if (genre === 'rivets') [[4, 4], [N - 8, 4], [4, N - 8], [N - 8, N - 8]].forEach(([x, y]) => rivet(t, x, y, R.acier.slice(1)));
    if (genre === 'clous') [[4, 4], [N - 6, 4], [4, N - 6], [N - 6, N - 6]].forEach(([x, y]) => clou(t, x, y));
    return t;
  }
  // --- creux fraisé dans l'acier : paroi haute dans l'ombre, lèvre basse éclairée
  function cadreCreux(o = {}) {
    const A = R.acier, N = 20, F = o.fond || '#121119';
    return anneaux(N, N, o.coupe == null ? 2 : o.coupe, (d, s, x, y) => {
      if (d === 0) return s === 'h' || s === 'hg' ? '#050408' : s === 'g' || s === 'hd' ? '#0a090e' : s === 'd' || s === 'bg' ? A[3] : (o.lisere || A[4]);
      if (d === 1) return s === 'b' || s === 'd' || s === 'bd' ? '#191821' : '#08070b';
      if (d === 2 && (s === 'h' || s === 'hg' || s === 'hd')) return '#0c0b11';
      return F;
    });
  }
  // --- cadre de laiton : tout ce qui est choisi
  function cadreLaiton(o = {}) {
    const L = o.pal || R.laiton, N = 28;
    return anneaux(N, N, 3, (d, s, x, y) => {
      const n = usure(s, x, y, 12, 5);
      if (d === 0) return '#120707';
      if (d === 1) return s === 'h' ? (n > 0.7 ? L[6] : L[5]) : s === 'hg' ? L[6] : s === 'g' ? L[5] : s === 'hd' ? L[5] : s === 'd' ? L[4] : s === 'b' ? (n > 0.6 ? '#ffc264' : '#f0a03c') : s === 'bd' ? '#ffd28a' : L[4];
      if (d === 2) return s === 'h' || s === 'hg' || s === 'g' ? L[3] : s === 'd' || s === 'hd' ? L[2] : L[3];
      if (d === 3) return ['#0a0507', 0.85];
      if (d === 4 && (s === 'h' || s === 'hg' || s === 'g')) return ['#0a0507', 0.4];
      return null;
    });
  }
  // --- bouton d'acier cerclé de laiton : la face, puis la tranche en dessous. Règle : laiton = ça se touche.
  function bouton(o) {
    const L0 = 48, W = 20 + L0, H = 32, tr = o.bas ? 1 : 3, dy = o.bas ? 2 : 0, h = H - dy - tr, t = new Toile(W, H), C = 3, F = o.face, L = o.bord;
    anneaux(W, h, C, (d, s) => (d === 0 ? '#07060a' : d === 1 && s[0] === 'b' ? o.tranche[2] : o.tranche[1]), t, 0, dy + tr);
    anneaux(W, h, C, (d, s, x, y) => {
      const n = usure(s, x, y, 12, o.g || 3);
      if (d === 0) return '#07060a';
      if (d === 1) return s === 'h' ? (n > 0.75 ? L[4] : L[3]) : s === 'hg' ? L[4] : s === 'g' || s === 'hd' ? L[2] : L[1];
      if (d === 2) return o.bas ? (s[0] === 'h' || s === 'g' ? '#08070b' : F[0]) : s[0] === 'h' ? F[4] : s === 'g' ? F[3] : F[0];
      if (d === 3 && o.bas && s[0] === 'h') return F[0];
      // face brossée : deux plans, quelques rayures longues
      const X = (x - 10 + L0) % L0, ray = bruit(X / 12, y * 1.7, 17, 4, 0), k = (y - 3) / (h - 6);
      return k < 0.5 ? (ray > 0.74 ? F[3] : F[2]) : ray < 0.2 ? F[0] : ray > 0.8 ? F[2] : F[1];
    }, t, 0, dy);
    return t;
  }
  const LB = [R.laiton[1], R.laiton[2], R.laiton[3], R.laiton[4], R.laiton[5]];
  // --- barre de métal chauffé : cœur jaune, bords rouges, calamine ; halo tramé autour
  function barre(o) {
    const M = 4, L0 = 96, bw = 28 + L0, W = bw + M * 2, BH = o.h || 32, H = BH + M * 2, tr = o.bas ? 1 : 4, dy = o.bas ? 3 : 0, bh = BH - dy - tr, t = new Toile(W, H), P = o.pal, C = 4;
    if (o.halo) for (let y = dy; y < H; y++) for (let x = 0; x < W; x++) { const d = dist(x, y - dy, W, H - dy, C + 3); if (d >= 0 && d < M + 2 && (d + 0.8) / (M + 1.6) > trame(x, y)) t.px(x, y, d > 2 ? '#f56a1c' : '#cf3a1a', (o.halo * (d + 1)) / (M + 1)); }
    anneaux(bw, bh, C, (d, s) => (d === 0 ? P[0] : d === 1 && s[0] === 'b' ? o.tranche[2] : d === 2 && s[0] === 'b' ? o.tranche[1] : o.tranche[0]), t, M, M + dy + tr);
    anneaux(bw, bh, C, (d, s, x, y) => {
      if (d === 0) return P[0];
      const X = (x - 14 + L0) % L0, n = bruit(X / 8, y / 4.2, 61, 12, 0) * 0.6 + bruit(X / 3, y / 2, 67, 32, 0) * 0.4, k = (y + 0.5) / bh;
      const v = 1 - Math.abs(k - 0.52) * 1.5, bx = Math.min(x, bw - 1 - x) / 10, bout = bx < 1 ? (1 - bx) * 0.42 : 0; // chaud au centre, froid aux bouts
      let q = o.t0 + v * o.amp - bout + (n - 0.5) * o.bruit; if (d === 1) q -= s[0] === 'h' ? 0.02 : 0.22; if (d === 2 && s[0] === 'h') q += 0.1;
      const z = q * 7, c = Math.floor(z) + (z % 1 > 0.35 + trame(x, y) * 0.3 ? 1 : 0); return P[borne(d > 2 && n < 0.22 && k > 0.1 ? c - 1 : c, 1, 7)];
    }, t, M, M + dy);
    return t;
  }
  // --- languette de cuir cousue
  function languette(actif) {
    const W = 40, H = 32, P = actif ? [R.cuir[0], R.cuir[2], R.cuir[3], R.cuir[4], R.cuir[5], R.cuir[6]] : [R.cuir[0], R.cuir[1], mix(R.cuir[1], R.cuir[2], 0.75), R.cuir[3], R.cuir[4], R.cuir[5]], t = new Toile(W, H), dy = actif ? 0 : 4, rayon = [5, 3, 2, 1, 1];
    for (let y = dy; y < H; y++) { const e = rayon[y - dy] || 0; for (let x = e; x < W - e; x++) {
      const g = x - e, d = W - 1 - e - x, h = y - dy, m = Math.min(g, d, h), n = bruit(((x - 12 + 48) % 16) / 2, y / 2, 23, 8, 0);
      let c = n > 0.8 ? mix(P[2], P[3], 0.55) : n < 0.2 ? mix(P[2], P[1], 0.6) : P[2]; if (m === 1) c = h === 1 ? P[4] : g === 1 ? P[3] : P[1]; if (m === 0) c = P[0];
      const e2 = rayon[y - dy - 1]; if (m > 0 && h > 0 && e2 != null && (x < e2 || x >= W - e2)) c = P[0];
      t.px(x, y, c);
    } }
    const S = actif ? P[5] : P[4], so = P[0]; // couture : un point sur deux, ombre dessous
    for (let x = 12; x < W - 12; x += 4) { t.px(x, dy + 4, S).px(x + 1, dy + 4, S).px(x, dy + 5, so, 0.8).px(x + 1, dy + 5, so, 0.8); }
    [[8, 4], [9, 4], [5, 6], [6, 5]].forEach(([x, y]) => { t.px(x, dy + y, S).px(W - 1 - x, dy + y, S); });
    for (let y = dy + 9; y < H; y += 4) for (const x of [4, W - 5]) { t.px(x, y, S).px(x, y + 1, S).px(x + 1, y, so, 0.7).px(x + 1, y + 1, so, 0.7); }
    return t;
  }
  // --- jeton (filtres) : médaille frappée
  function jeton(actif) {
    const L = R.laiton, A = R.acier; return anneaux(28, 18, 4, (d, s, x, y) => {
      if (d === 0) return '#07060a';
      if (actif) { if (d === 1) return s[0] === 'h' ? L[6] : s === 'g' ? L[5] : s[0] === 'b' ? L[2] : L[3]; if (d === 2) return s[0] === 'b' ? L[3] : L[5]; return y < 8 ? L[4] : mix(L[3], L[4], 0.55); }
      if (d === 1) return s[0] === 'h' ? A[5] : s === 'g' ? A[4] : s[0] === 'b' ? BR[1] : A[3]; return y < 9 ? '#30323e' : '#292b36';
    });
  }
  // --- parchemin aux bords déchirés
  function cadreParchemin() {
    const L = 64, S = 14, N = L + S * 2, t = new Toile(N, N), P = R.parchemin;
    const per = (v) => (v >= S && v < S + L ? v - S : v < S ? v - S + L * 4 : v - S - L) % L; // les bords se raccordent
    const dech = (v, k) => Math.round(bruit(per(v) / 6.4, k * 9, 91 + k, 10, 0) * 2.6 + (bruitP(per(v) >> 1, k, 37) > 0.9 ? 1 : 0));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const a = y - dech(x, 1), b = N - 1 - y - dech(x, 2), g = x - dech(y, 3), d = N - 1 - x - dech(y, 4), c = Math.min(x + y - 4 - dech(x, 5), N - 1 - x + y - 5, x + N - 1 - y - 5, N * 2 - 2 - x - y - 7), m = Math.min(a, b, g, d, c); if (m < 0) continue;
      if (m > 8) continue; let k = '#e8cd95'; if (m > 5 && trame(x, y) < (m - 5) / 4) continue; if (m === 0) k = P[0]; else if (m === 1) k = m === a || m === g ? P[5] : P[2]; else if (m === 2) k = m === a ? P[4] : P[3]; else if (trame(x, y) > (m - 1) / 6) k = mix(k, P[3], 0.6);
      if (m === b && m === 1) k = mix(P[3], '#ff9c2e', 0.4);
      t.px(x, y, k);
    }
    return t;
  }
  // --- case d'objet : six raretés, six cadres. Plus c'est rare, plus le métal s'orne.
  function caseObjet(r) {
    const N = 32, E = EMAIL[r], t = anneaux(N, N, r > 3 ? 3 : 2, (d, s, x, y) => {
      const lum = s === 'h' || s === 'hg' ? 4 : s === 'g' || s === 'hd' ? 3 : 2;
      if (d === 0) return '#07060a';
      if (d === 1) return s === 'hg' ? E[5] : s === 'bd' ? mix(E[3], '#ff9c2e', 0.35) : E[lum];
      if (d === 2) return r === 0 ? '#0a090e' : s === 'h' || s === 'hg' || s === 'g' ? E[2] : E[1];
      if (d === 3) return '#08070b';
      return d === 4 && (s === 'h' || s === 'hg' || s === 'hd') ? ['#08070b', 0.6] : null; // le fond (--tex-case-N) est une couche à part : la couleur y monte du bas, d'un seul tenant
    });
    const coins4 = (f) => [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([sx, sy]) => { const X = sx > 0 ? 0 : N - 1, Y = sy > 0 ? 0 : N - 1; f((u, v, c) => t.px(X + sx * u, Y + sy * v, c), sx, sy); });
    const equerre = (T, lg) => coins4((p, sx, sy) => { // équerre ciselée, épaisse à l'angle, effilée au bout
      for (let v = 0; v <= lg; v++) for (let u = 0; u <= lg; u++) {
        const m = Math.min(u, v), g = Math.max(u, v), th = g >= lg ? 0 : g > lg - 3 ? T - 1 : T; if (m < 1 || u + v < (r > 3 ? 4 : 3)) continue;
        if (m === th + 1 && m > 2) { p(u, v, '#07060a'); continue; } if (m > th || g >= lg) continue;
        let k = m === 1 ? 5 : m === 2 ? 4 : m === 3 ? 3 : 2; if (v < u ? sy < 0 : sx < 0) k = Math.max(1, k - 1); // côté à l'ombre
        let c = E[k]; if (sy < 0 && v === 1) c = mix(c, '#ff9c2e', 0.35); p(u, v, c);
      }
    });
    if (r === 1) equerre(2, 6); if (r === 2) equerre(3, 7); if (r === 3) equerre(3, 9); if (r === 4) equerre(4, 10); if (r >= 5) equerre(4, 11);
    const serti = r === 4 ? ['#fff0b0', '#ffffff', '#e0893f'] : r === 5 ? ['#ff9fb0', '#ffffff', '#8a0f30'] : r === 6 ? ['#ffe889', '#ffffff', '#c08617'] : null;
    if (serti) coins4((p) => { [[3, 2], [4, 2], [2, 3], [2, 4], [5, 3], [5, 4], [3, 5], [4, 5]].forEach(([u, v]) => p(u, v, '#1c0a08')); p(3, 3, serti[1]); p(4, 3, serti[0]); p(3, 4, serti[0]); p(4, 4, serti[2]); });
    if (r === 6) { for (let i = 9; i < N - 9; i++) { const o = i === N >> 1 || i === (N >> 1) - 1; for (const [x, y] of [[i, 1], [i, N - 2], [1, i], [N - 2, i]]) t.px(x, y, o ? '#ffffff' : (i + (x < y ? 1 : 0)) % 4 < 2 ? '#ffe889' : '#c08617'); } } // l'opale est sertie d'or, tout du long
    if (r >= 5) coins4((p) => { [[6, 6, 3], [7, 7, 2]].forEach(([u, v, c]) => { p(u, v, E[c]); p(u + 1, v, '#07060a'); p(u, v + 1, '#07060a'); }); p(8, 8, '#07060a'); }); // épine vers le cœur
    return t;
  }
  // --- plaque nominative de laiton brossé, vissée aux deux bouts
  function plaqueNom(o = {}) {
    const L = o.pal || R.laiton, L0 = 32, W = 28 + L0, H = 18, t = anneaux(W, H, 3, (d, s, x, y) => {
      const n = usure(s, x, y, 16, 4); if (d === 0) return '#120707'; if (d === 1) return s[0] === 'h' ? (n > 0.6 ? L[6] : L[5]) : s === 'g' ? L[5] : s[0] === 'b' ? L[2] : L[3];
      if (d === 2) return s[0] === 'h' || s === 'g' ? L[4] : mix(L[3], L[2], 0.4);
      const v = bruit(((x - 14 + L0) % L0) / 8, y * 1.9, 8, 4, 0); return v > 0.78 ? L[4] : v < 0.2 ? mix(L[3], L[2], 0.3) : mix(L[3], L[4], y < H / 2 ? 0.45 : 0.12);
    });
    for (const x of [5, W - 8]) { t.px(x, 8, L[1]).px(x + 1, 8, L[6]).px(x + 2, 8, L[1]).px(x, 9, L[2]).px(x + 1, 9, L[1]).px(x + 2, 9, L[4]).px(x + 1, 7, L[1]).px(x + 1, 10, L[2]); }
    return t;
  }
  // --- fenêtre SYSTÈME : lumière froide, coins porteurs, halo tramé. Rien ici n'est matériel.
  function cadreHolo() {
    const N = 72, M = 8, B = N - M * 2, H = R.holo, t = new Toile(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const e = -dist(x - M, y - M, B, B, 5), d = M - e; if (e > 0 && d >= 0 && Math.pow((d + 1) / (M + 0.5), 1.6) * 0.8 > trame(x, y)) t.px(x, y, d > 5 ? H[4] : H[3], 0.25 + d * 0.07); }
    anneaux(B, B, 5, (d, s, x, y) => {
      const L = Math.min(x, B - 1 - x), V = Math.min(y, B - 1 - y), porte = L + V < 21;
      if (d === 0) return porte ? H[6] : H[4]; if (d === 1) return porte ? H[5] : [H[2], 0.95]; if (d === 2) return porte && L + V < 17 ? H[4] : [H[1], 0.93];
      if (d === 4 && !porte) return [H[3], 0.9];
      return [y & 1 ? '#071238' : '#091745', 0.93];
    }, t, M, M);
    return t;
  }
  function boutonHolo(bas) {
    const H = R.holo; return anneaux(32, 24, 4, (d, s, x, y) => (d === 0 ? H[bas ? 6 : 5] : d === 1 ? [H[2], 0.95] : d === 2 ? H[bas ? 5 : 3] : [bas ? H[3] : y & 1 ? '#0f2c78' : '#12338a', 0.95]));
  }
  // --- petites pièces
  function pastille(or) { // braise de notification : rouge pour ce qui attend, laiton pour ce qui se prend
    const t = new Toile(12, 12), P = or ? ['#1c0c06', '#ffd97a', '#c2851f', '#eab03a', '#fff5cf', '#ffe49a', '#a8642a'] : ['#1a0508', '#ff7a4a', '#9c1220', '#cc2126', '#ffd0a8', '#ffb088', '#ff8a34'];
    t.disque(6, 6, 6, 6, P[0]); t.disque(6, 6, 5, 5, (u, v) => (v < -0.62 ? P[1] : v > 0.5 ? P[2] : P[3])); t.px(4, 2, P[4]).px(5, 2, P[5]).px(3, 3, P[5]); t.px(5, 10, P[6]).px(6, 10, P[6]).px(7, 10, P[6]); return t;
  }
  function jaugeCadre(o = {}) { // canal fraisé, embouts de laiton
    const L = R.laiton, W = 24, H = o.h || 10, t = anneaux(W, H, 1, (d, s) => (d === 0 ? (s[0] === 'h' ? '#050408' : s[0] === 'b' ? R.acier[4] : '#07060a') : d === 1 && s === 'h' ? '#07060a' : '#0f0e15'));
    if (o.embouts !== false) for (const [x0, k] of [[0, 1], [W - 4, 0]]) for (let y = 0; y < H; y++) for (let x = 0; x < 4; x++) { const b = y === 0 || y === H - 1 || (k ? x === 0 : x === 3), i = k ? 3 - x : x; t.px(x0 + x, y, b ? '#120707' : i === 0 ? L[1] : y === 1 ? L[6] : y === H - 2 ? '#e08a3e' : y < H / 2 ? L[4] : L[3]); if ((y === 0 || y === H - 1) && (k ? x === 0 : x === 3)) t.efface(x0 + x, y); }
    return t;
  }
  function brasier(w, h, P, graine) { // charbons ardents, raccordables en x
    const t = new Toile(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = bruit(x / 4, y / 2.6, graine, w / 4, 0) * 0.62 + bruit(x / 2, y / 1.6, graine + 7, w / 2, 0) * 0.38, k = y / (h - 1 || 1); let v = 2.7 + (n - 0.5) * 4.4 + k * 1.3 - (k < 0.12 ? 0.6 : 0); t.px(x, y, P[borne(Math.round(v), 1, P.length - 1)]); } return t;
  }

  // --- lingot : chaque métal est un vrai échantillon de matière, avec son grain à lui
  function lingotMetal(metal) {
    const M = R[metal], L0 = 64, W = 20 + L0, H = 24, tr = 3, h = H - tr, t = new Toile(W, H), g = METAUX.indexOf(metal) * 13 + 5, r = hasard(g);
    const veine = { selenite: 'argent', vermeil: 'cuivre', givrenoir: 'obsidienne', aurore: 'mithril' }[metal] || metal; let grain; // le grain des métaux du Puits : celui d'un métal connu
    if (veine === 'cuivre') { const f = acier(64, 24, 9, { pas: 8, pal: [M[2], mix(M[2], M[3], 0.6), M[3], mix(M[3], M[4], 0.4), M[4]] }); grain = (X, y) => (bruit(X / 9, y / 6, 3, 7, 0) > 0.86 ? (metal === 'cuivre' ? '#5f8f78' : M[5]) : f.lit(X, y)); }
    if (veine === 'fer') grain = (X, y) => { const n = bruit(X / 16, y * 1.6, 7, 4, 0) * 0.7 + bruit(X / 5, y / 3, 9, 13, 0) * 0.3; return n > 0.68 ? M[4] : n > 0.42 ? mix(M[3], M[4], 0.25) : n > 0.28 ? M[3] : mix(M[2], M[3], 0.4); };
    if (veine === 'argent') grain = (X, y) => { const k = (((X + y * 1.3) % 32) + 32) % 32; return k < 3 ? M[6] : k < 6 ? M[5] : k > 18 && k < 20 ? M[5] : k > 26 ? mix(M[3], M[4], 0.2) : bruit(X / 8, y / 5, 5, 8, 0) > 0.5 ? M[4] : mix(M[3], M[4], 0.6); };
    if (veine === 'mithril') grain = (X, y) => { const k = Math.sin((y * 0.95 + bruit(X / 8, y / 9, 21, 8, 0) * 9 + Math.sin((X / 64) * Math.PI * 4) * 2) * 1.35); return k > 0.72 ? M[5] : k > 0.25 ? M[4] : k > -0.55 ? M[3] : mix(M[2], M[3], 0.45); };
    if (veine === 'obsidienne') { const C = []; for (let i = 0; i < 22; i++) C.push([r() * 64, r() * 24, r()]); grain = (X, y) => { let b1 = 1e9, b2 = 1e9, c = null, k = 0; for (const q of C) { let dx = X - q[0]; if (dx > 32) dx -= 64; if (dx < -32) dx += 64; const d = Math.hypot(dx * 0.75 + (y - q[1]) * 0.4, y - q[1]); if (d < b1) { b2 = b1; b1 = d; c = q; k = dx + (y - q[1]); } else if (d < b2) b2 = d; } if (b2 - b1 < 0.75) return c[2] > 0.55 ? M[4] : M[2]; return c[2] > 0.8 && k < -2 ? M[3] : c[2] > 0.45 ? M[1] : mix(M[1], M[2], 0.5); }; }
    if (veine === 'astralite') { const E = []; for (let i = 0; i < 7; i++) E.push([4 + i * 9 + (r() * 5 | 0), 5 + (r() * 12 | 0), r() > 0.45]); grain = (X, y) => { for (const [a, b, gr] of E) { const u = Math.abs(X - a), v = Math.abs(y - b); if (u + v === 0) return '#ffffff'; if (u + v === 1) return M[5]; if (gr && u + v === 2 && (u === 0 || v === 0)) return M[5]; } const n = bruit(X / 10 + bruit(X / 7, y / 6, 4, 9, 0), y / 6, 31, 6, 0); return n > 0.7 ? mix(M[4], M[5], 0.3) : n > 0.5 ? M[4] : n > 0.32 ? M[3] : mix(M[3], M[2], 0.45); }; }
    const X0 = (x) => (x - 10 + L0) % L0;
    anneaux(W, h, 3, (d, s) => (d === 0 ? '#07060a' : d === 1 && s[0] === 'b' ? mix(M[2], '#ff8a34', 0.45) : M[1]), t, 0, tr);
    anneaux(W, h, 3, (d, s, x, y) => {
      if (d === 0) return '#07060a'; const G = metal === 'obsidienne' ? 5 : 6, n = usure(s, x, y, 16, g);
      if (d === 1) return s[0] === 'h' ? (n > 0.5 ? M[G] : M[5]) : s === 'g' ? M[5] : s === 'd' ? M[2] : M[1]; if (d === 2) return s[0] === 'h' ? M[4] : s === 'g' ? M[4] : s[0] === 'b' ? M[2] : mix(M[2], M[3], 0.5);
      return grain(X0(x), y);
    }, t);
    return t;
  }
  // --- rail d'acier riveté, liseré de laiton : il sépare la scène, le panneau et la barre du bas
  function rail(o = {}) {
    const W = 64, H = 8, t = new Toile(W, H), A = R.acier, L = R.laiton; for (let x = 0; x < W; x++) { const n = bruitP(x, 0, 3); t.px(x, 0, '#07060a').px(x, 1, n > 0.8 ? A[6] : A[5]).px(x, 2, A[4]).px(x, 3, A[3]).px(x, 4, A[2]).px(x, 5, '#07060a').px(x, 6, n > 0.7 ? L[5] : L[4]).px(x, 7, L[1]); }
    for (const x of [15, 47]) { t.px(x, 2, A[6]).px(x + 1, 2, A[5]).px(x, 3, A[5]).px(x + 1, 3, A[2]).px(x, 4, A[1]).px(x + 1, 4, A[1]).px(x - 1, 2, A[1]).px(x - 1, 3, A[1]).px(x + 2, 2, A[1]).px(x + 2, 3, A[1]); }
    void o; return t;
  }
  function railFin() { const W = 64, t = new Toile(W, 5), A = R.acier, L = R.laiton; for (let x = 0; x < W; x++) { const n = bruitP(x, 0, 3); t.px(x, 0, '#07060a').px(x, 1, n > 0.8 ? A[6] : A[5]).px(x, 2, A[3]).px(x, 3, '#07060a').px(x, 4, n > 0.7 ? L[5] : L[4]); } return t; }
  // --- onglet actif de la barre du bas : plaque relevée, chauffée par-dessous
  function navActif() {
    const W = 40, H = 40, L = R.laiton, C = R.chaud; return anneaux(W, H + 8, 4, (d, s, x, y) => {
      if (d === 0) return '#07060a'; if (d === 1) return s[0] === 'h' ? (usure(s, x, y, 12, 6) > 0.7 ? L[6] : L[5]) : s === 'g' ? L[4] : L[3]; if (d === 2) return s[0] === 'h' ? L[3] : L[2]; if (d === 3) return '#0b0a10';
      const k = (y - 14) / (H - 14), q = k <= 0 ? 0 : Math.pow(k, 1.35) * 5, i = Math.floor(q) + (q % 1 > trame(x, y) ? 1 : 0), F = ['#2b2d39', '#3d2a2a', '#632a20', '#97391c', '#cf4f1a', C[4]]; return d === 4 && s[0] === 'h' ? '#454957' : F[Math.min(5, i)];
    }, new Toile(W, H)); // ouvert en bas : la plaque sort de la barre
  }
  // --- petit parchemin : infobulles, étiquettes
  function etiquette(P = R.parchemin) { return anneaux(24, 20, 2, (d, s, x, y) => (d === 0 ? P[0] : d === 1 ? (s[0] === 'h' ? P[6] : s === 'g' ? P[5] : s[0] === 'b' ? P[2] : P[3]) : bruitP(x, y, 6) > 0.9 ? mix(P[4], P[5], 0.6) : bruitP(x >> 1, y, 8) > 0.86 ? mix(P[4], P[3], 0.35) : P[4])); }
  // --- interrupteur : un levier dans sa rainure
  function interrupteur(on) { const W = 30, H = 16, t = anneaux(W, H, 3, (d, s, x, y) => { if (d === 0) return s[0] === 'b' ? R.acier[4] : '#050408'; if (d === 1) return s[0] === 'h' ? '#07060a' : '#14131a'; if (!on) return y < 5 ? '#0b0a10' : '#15141c'; const n = bruit(x / 3, y / 2, 12) * 0.6 + bruit(x / 1.5, y / 1.4, 14) * 0.4; return R.chaud[borne(Math.round(2.2 + (n - 0.5) * 4 + y / 9), 1, 6)]; }); return t; }
  function manette() { const L = R.laiton, t = anneaux(16, 18, 3, (d, s, x, y) => (d === 0 ? '#120707' : d === 1 ? (s[0] === 'h' ? L[6] : s === 'g' ? L[5] : s[0] === 'b' ? '#e0893f' : L[2]) : y < 9 ? L[4] : L[3])); for (const x of [5, 8, 11]) for (let y = 5; y < 13; y++) t.px(x - 1, y, L[1]).px(x, y, L[5]); return t; }
  // --- cachet de cire frappé de l'enclume, marque de la maison
  function cachet(P = R.sang) {
    const t = new Toile(26, 26), C = 13; for (let y = 0; y < 26; y++) for (let x = 0; x < 26; x++) { const u = x + 0.5 - C, v = y + 0.5 - C, a = Math.atan2(v, u), d = Math.hypot(u, v), r = 11.2 + Math.sin(a * 5 + 1) * 0.8 + Math.sin(a * 3) * 0.6; if (d > r) continue; const k = eclaire(u / r, v / r); if (d > 8.7) t.px(x, y, P[d > r - 1 ? (k > 0.3 ? 5 : k > -0.3 ? 3 : 1) : k > 0.45 ? 5 : k > -0.1 ? 4 : 3]); else if (d > 7.7) t.px(x, y, P[k > 0 ? 1 : 4]); else t.px(x, y, P[2]); }
    ['..5555555555', '555555555555', '.55555555555', '...5555555..', '....5555....', '....5555....', '...555555...', '..55555555..'].forEach((l, j) => { for (let i = 0; i < l.length; i++) if (l[i] !== '.') { t.px(7 + i, 9 + j, j === 0 ? P[6] : j < 3 ? P[5] : j < 6 ? P[4] : P[5]); if (j === 7 || (j === 2 && (i < 3 || i > 9))) t.px(7 + i, 10 + j, P[1]); } });
    t.px(6, 5, P[6]).px(7, 4, P[6]).px(8, 4, P[6]).px(5, 6, P[6]); return t.cerne(P[0]);
  }
  const eclaire = (u, v) => -u * 0.55 - v * 0.8;
  // --- maillons d'une chaîne verticale (enseignes suspendues)
  function chaine() { const t = new Toile(8, 16), A = R.acier; [[2, 0], [2, 8]].forEach(([, y], i) => { if (i === 0) { for (let j = 0; j < 9; j++) { const b = j === 0 || j === 8; if (b) t.h_(2, y + j, 4, A[5]); else t.px(1, y + j, A[5]).px(2, y + j, A[4]).px(5, y + j, A[4]).px(6, y + j, A[2]); } } else for (let j = -1; j < 8; j++) t.px(3, (y + j) % 16, A[6]).px(4, (y + j) % 16, A[3]); }); return t.cerne('#07060a'); }

  // ================================================================== icônes
  // Une grille = un caractère par pixel. 0-7 : tons de la 1re matière, a-h : 2e, A-H : 3e, s-z : 4e.
  // Les tons sont choisis à la main ; la braise du bas est ajoutée partout pour que tout partage la même lumière.
  const dessins = {}; // nom → fonction(métal éventuel) rendant une Toile
  function grille(w, mats, g) {
    const L = g.trim().split('\n').map((l) => l.trim()), t = new Toile(w, L.length);
    L.forEach((l, y) => { for (let x = 0; x < l.length; x++) { const c = l.charCodeAt(x), k = c >= 48 && c <= 55 ? [0, c - 48] : c >= 97 && c <= 104 ? [1, c - 97] : c >= 65 && c <= 72 ? [2, c - 65] : c >= 115 && c <= 122 ? [3, c - 115] : null; if (k) { const P = R[mats[k[0]]]; t.px(x, y, P[Math.min(k[1], P.length - 1)]); } } });
    return t;
  }
  const icone = (nom, w, mats, g, o = {}) => { dessins[nom] = (metal) => { const t = grille(w, metal ? [metal].concat(mats.slice(1)) : mats, g); if (o.braise !== 0) t.braiseBas(o.braise || 0.35); return t; }; };
  const dessin = (nom, f) => { dessins[nom] = f; };
  const eclairage = (u, v) => -u * 0.55 - v * 0.8; // lumière froide, en haut à gauche

  dessin('aventure', () => { // boussole de laiton
    const t = new Toile(20, 20), L = R.laiton; t.disque(10, 2.5, 2.6, 2.6, L[0]); t.disque(10, 2.5, 1.6, 1.6, L[4]); t.px(10, 2, L[0]).px(9, 2, L[0]);
    t.disque(10, 11, 8.6, 8.6, L[0]); t.disque(10, 11, 7.6, 7.6, (u, v) => { const k = eclairage(u, v); return L[k > 0.62 ? 6 : k > 0.25 ? 5 : k > -0.2 ? 4 : k > -0.62 ? 3 : 2]; });
    t.disque(10, 11, 5.8, 5.8, L[1]); t.disque(10, 11, 5.1, 5.1, (u, v) => (v < -0.5 ? '#c9b48a' : u + v > 0.55 ? '#fff0c8' : '#ecd9ac'));
    [[10, 6], [9, 6], [10, 15], [9, 15], [5, 10], [5, 11], [14, 10], [14, 11]].forEach(([x, y]) => t.px(x, y, '#6b4a34'));
    [[13, 7, '#8c1a1c'], [12, 7, '#e2433a'], [12, 8, '#de3a32'], [11, 8, '#ff7a5a'], [11, 9, '#e2433a'], [12, 9, '#8c1a1c'], [10, 9, '#ff7a5a'], [11, 10, '#8c1a1c'], [10, 10, '#3a1a18'], [9, 11, '#3a1a18'], [9, 10, '#4a5a78'], [8, 11, '#4a5a78'], [8, 12, '#2e3a58'], [9, 12, '#2e3a58'], [7, 13, '#4a5a78'], [8, 13, '#2e3a58'], [7, 14, '#2e3a58'], [10, 11, '#fff5cf']].forEach(([x, y, c]) => t.px(x, y, c));
    return t.braiseBas(0.5);
  });
  dessin('mine', () => { // pioche
    const t = new Toile(20, 20), F = R.fer, B = R.bois, cx = 1, cy = 19;
    for (let i = 0; i < 15; i++) { const x = 1 + i, y = 18 - i; t.px(x - 1, y, B[0]).px(x, y + 1, B[0]).px(x + 1, y + 1, B[0]).px(x, y, B[7]).px(x + 1, y, i % 5 === 1 ? B[4] : B[6]); }
    for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) { const X = x + 0.5 - cx, Y = cy - y - 0.5, d = Math.hypot(X, Y), a = Math.abs(Math.atan2(Y, X) - Math.PI / 4), e = 2.6 - a * 2.4, r0 = 14.8 - a * 0.4; if (a > 0.86) continue; const q = d - r0; if (Math.abs(q) > e + 1) continue; if (Math.abs(q) > e) { t.px(x, y, F[0]); continue; } const haut = Y > X; t.px(x, y, q > e - 1 ? (haut ? F[6] : F[4]) : q > -0.3 ? (haut ? F[5] : F[3]) : haut ? F[4] : F[2]); }
    for (let y = 5; y < 10; y++) for (let x = 10; x < 15; x++) { const d = Math.hypot(x - 11.9, y - 7.1); if (d < 2.3) t.px(x, y, d > 1.6 ? '#1c0a08' : R.laiton[x + y < 19 ? 5 : 3]); }
    return t.braiseBas(0.45);
  });
  function piece(w) { // pièce d'or frappée d'une enclume
    const t = new Toile(w, w), L = R.laiton, c = w / 2, r = w / 2 - 0.4; t.disque(c, c, r, r, L[0]); t.disque(c, c, r - 1, r - 1, (u, v) => { const k = eclairage(u, v); return L[k > 0.6 ? 6 : k > 0.2 ? 5 : k > -0.25 ? 4 : k > -0.65 ? 3 : 2]; });
    if (w < 14) { t.disque(c, c, r - 2.2, r - 2.2, (u, v) => (eclairage(u, v) > 0.2 ? L[2] : L[4])); t.disque(c, c, r - 3.1, r - 3.1, L[4]); [[4, 5, 6], [5, 5, 6], [6, 5, 5], [7, 5, 5], [5, 6, 5], [6, 6, 3], [5, 7, 5], [6, 7, 5], [4, 6, 2], [7, 6, 2]].forEach(([x, y, k]) => t.px(x, y, L[k])); return t.braiseBas(0.5); }
    t.disque(c, c, r - 2.6, r - 2.6, (u, v) => { const k = eclairage(u, v); return L[k > 0.3 ? 2 : k > -0.4 ? 3 : 5]; }); t.disque(c, c, r - 3.5, r - 3.5, (u, v) => (u + v < 0 ? L[4] : mix(L[4], L[3], 0.5)));
    [[5, 6, 6], [6, 6, 6], [7, 6, 6], [8, 6, 6], [9, 6, 5], [10, 6, 5], [6, 7, 2], [7, 7, 5], [8, 7, 4], [9, 7, 2], [7, 8, 5], [8, 8, 4], [6, 9, 6], [7, 9, 5], [8, 9, 5], [9, 9, 4], [6, 10, 2], [7, 10, 2], [8, 10, 2], [9, 10, 2]].forEach(([x, y, k]) => t.px(x, y, L[k]));
    return t.braiseBas(0.5);
  }
  dessin('or', () => piece(16)); dessin('p-or', () => piece(12));
  function branches(t, cx, cy, r, P, k) { for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) { const u = Math.abs(x + 0.5 - cx), v = Math.abs(y + 0.5 - cy), q = Math.pow(u / r, k) + Math.pow(v / r, k); if (q <= 1) t.px(x, y, q < 0.4 ? P[6] : cx - x + (cy - y) > 1 ? P[5] : u < 1 || v < 1 ? P[4] : P[3]); } return t; }
  dessin('poussiere', () => { const A = R.amethyste, t = branches(new Toile(16, 16), 7.5, 8.5, 7.4, A, 0.58).cerne(A[0]); t.disque(7.5, 8.5, 1.9, 1.9, '#ffffff'); [[13, 3, 5], [12, 3, 4], [14, 3, 4], [13, 2, 4], [13, 4, 4], [2, 3, 4], [13, 13, 4], [3, 13, 3]].forEach(([x, y, k]) => t.px(x, y, A[k])); return t; });
  dessin('p-poussiere', () => { const A = R.amethyste, t = branches(new Toile(12, 12), 5.5, 6.5, 5.4, A, 0.6).cerne(A[0]); t.px(5, 6, '#ffffff').px(6, 6, '#ffffff').px(5, 5, '#ffffff').px(5, 7, '#ffffff').px(4, 6, '#ffffff'); t.px(10, 2, A[5]).px(1, 2, A[4]).px(10, 10, A[4]); return t; });
  dessin('p-critique', () => { const P = R.chaud, t = branches(new Toile(12, 12), 6, 6, 6, P.slice(1), 0.62); for (let i = 1; i < 11; i++) if (i < 4 || i > 7) t.px(i, i, P[4]).px(11 - i, i, P[4]); t.disque(6, 6, 2, 2, P[6]); return t.cerne(P[0]); });
  dessin('p-temps', () => { const L = R.laiton, t = new Toile(12, 12); t.disque(6, 6, 5.6, 5.6, L[0]); t.disque(6, 6, 4.7, 4.7, (u, v) => (eclairage(u, v) > 0 ? L[5] : L[3])); t.disque(6, 6, 3.5, 3.5, '#f3deac'); [[6, 3], [6, 4], [6, 5], [6, 6], [7, 6], [8, 6]].forEach(([x, y]) => t.px(x, y, '#3b2018')); return t.braiseBas(0.4); });
  dessin('p-info', () => { const L = R.laiton, t = new Toile(12, 12); t.disque(6, 6, 5.6, 5.6, L[0]); t.disque(6, 6, 4.7, 4.7, (u, v) => (eclairage(u, v) > 0.2 ? L[5] : L[4])); [[5, 3], [6, 3], [5, 5], [6, 5], [5, 6], [6, 6], [5, 7], [6, 7], [5, 8], [6, 8]].forEach(([x, y]) => t.px(x, y, '#2a120c')); return t; });
  dessin('noyau', () => { // cœur de monstre : orbe de braise fendu
    const t = new Toile(16, 16), C = R.chaud; t.disque(8, 8, 7.2, 7.2, C[0]); t.disque(8, 8, 6.2, 6.2, (u, v) => { const k = Math.hypot(u + 0.1, v - 0.15); return C[k < 0.28 ? 7 : k < 0.45 ? 6 : k < 0.62 ? 5 : k < 0.8 ? 4 : k < 0.93 ? 3 : 2]; });
    [[4, 3], [5, 4], [5, 5], [4, 6], [3, 7], [11, 3], [11, 4], [12, 5], [12, 6], [4, 11], [5, 12], [11, 11], [12, 10], [10, 12], [6, 13]].forEach(([x, y]) => t.px(x, y, C[1])); t.px(5, 3, C[6]).px(6, 3, C[6]).px(4, 4, C[6]); return t;
  });
  function rouage(w, A = R.fer) { // huit dents ; biseau franc : arêtes claires en haut à gauche, sombres en bas à droite
    const t = new Toile(w, w), c = w / 2, ext = c - 1, corps = c * 0.68, dent = w > 14 ? 1.9 : 1.2, dd = w > 14 ? 1.5 : 1.1, trou = w > 14 ? 2.6 : 1.5;
    const plein = (x, y) => { const u = x + 0.5 - c, v = y + 0.5 - c, d = Math.hypot(u, v), a = Math.abs(u), b = Math.abs(v), p = Math.abs(u + v) / 1.414, q = Math.abs(u - v) / 1.414; return d >= trou && (d <= corps || (Math.min(a, b) <= dent && Math.max(a, b) <= ext) || (Math.min(p, q) <= dd && Math.max(p, q) <= ext)); };
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { if (!plein(x, y)) continue; const h = !plein(x, y - 1), g = !plein(x - 1, y), b = !plein(x, y + 1), d = !plein(x + 1, y), u = x + y < w; t.px(x, y, h && (g || u) ? A[6] : h || (g && u) ? A[5] : b && (d || !u) ? A[2] : b || (d && !u) ? A[2] : g ? A[4] : d ? A[3] : u ? A[4] : A[3]); }
    return t.cerne(A[0]).braiseBas(0.4);
  }
  dessin('reglages', () => rouage(18)); dessin('p-reglages', () => rouage(12));
  icone('forge', 20, ['fer', 'chaud', 'cuir'], `
    .....h........g.....
    ...g......f.......h.
    ..........h....f....
    ......bcdddddddcb...
    ......cefgggggfedb..
    ......bcdeeeeedccb..
    .0000abbccccccbba00.
    05555555555555554440
    .0444444444444433330
    ..003333333333333220
    ....0002333333222000
    .......0233332220...
    .......0233332210...
    ......02333332210...
    ....0024444333222100
    ...05444444333332210
    ...04333333322222110
    ...00000000000000000
    ....................
    ....................`);
  icone('sac', 20, ['cuir', 'laiton', 'sang'], `
    ....................
    .......000000.......
    ......0455540.......
    ....AAAAAAAAAAAA....
    ...AEFFFEEEEEEDCA...
    ...ADEEEEDDDDDCBA...
    ...AACDDDDCCCCBAA...
    ...05655555554440...
    ..0565555554444330..
    ..0555544444443330..
    ..0454444433333320..
    ..0444433333333220..
    ..0004430bf0332000..
    ..0550000dd0000440..
    ..0544430be0333330..
    ..0544333003332220..
    ..0443333333322220..
    ..0433333333222210..
    ...03322222221110...
    ....000000000000....`);
  icone('cite', 20, ['cendre', 'sang', 'laiton', 'chaud'], `
    ....a.........a.....
    ....abb.......abb...
    ...afea......afea...
    ...afda......afda...
    ..afedca....afedca..
    ..afedca....afedca..
    .aeeddcca..aeeddcca.
    .aaaaaaaa..aaaaaaaa.
    ..055330.00.055330..
    ..05v330055005v330..
    ..05u330554405u330..
    ..0553304443055330..
    ..0553300000055330..
    ..055330wxxw055330..
    ..054330vyyv054330..
    ..054320vyyv054320..
    ..044320wxxw044320..
    ..043320uvvu043320..
    ..0000000000000000..
    ....................`);
  icone('minerai', 16, ['fer', 'cendre'], `
    ................
    ......0000......
    ....00bccb00....
    ...0bcd45cbb0...
    ..0bcd4564cba0..
    ..0cdd3444dcba0.
    .0bcdc23334cbba0
    .0cd45c223ccbab0
    0bd4564cccc45bb0
    0cd3445cbc4564b0
    0cc2334bbc3443a0
    0bcc22bbbbc232a0
    0abbbcbbabbb2aa0
    .0aabbbaaabbaa0.
    ..00aaaaaaaa00..
    ....00000000....`);
  icone('lingot', 16, ['fer'], `
    ................
    ................
    ................
    .....0000000000.
    ....055555555540
    ...0565555555430
    ..05655555554330
    .056666666643330
    .044444444423320
    .044444444423320
    .043333333322220
    .03333333332220.
    .0322222222120..
    ..000000000000..
    ................
    ................`);
  icone('charbon', 16, ['nuit', 'chaud'], `
    ................
    ................
    ......0000......
    ....00344300....
    ...0345432210...
    ..03443222110...
    ..0443210000110.
    .04432100343210.
    .033211034543210
    .022211034432210
    022cc10332221100
    021cedc033221cb0
    01bdfec02111dfb0
    .00cdcb00110cb0.
    ...0000..00000..
    ................`);
  icone('croc', 16, ['os', 'sang'], `
    ................
    ..00000.........
    .0bcdcb00.......
    .0cdeedcb0......
    .03445554320....
    .034555554320...
    ..034555544320..
    ...03455544320..
    ....0344554320..
    .....034455430..
    ......03445430..
    .......0344430..
    ........034430..
    .........03430..
    ..........0320..
    ...........00...`);
  icone('ecaille', 16, ['sang', 'laiton'], `
    ................
    .....000000.....
    ...0055554400...
    ..055544443330..
    .05544434333220.
    .05444464332220.
    .05443464232220.
    .04433464232210.
    .04333464222210.
    .04334443122110.
    ..033443122210..
    ..033343122110..
    ...0333122110...
    ....03312210....
    .....031210.....
    ......0000......`);
  icone('catalyseur', 16, ['amethyste', 'cendre'], `
    .......00.......
    ......0550......
    ......05640.....
    .....0556430....
    .00..0556430....
    0540.0556430.00.
    0564005464300540
    0544305464306430
    .054430464305430
    .054440564305430
    ..0444305430430.
    ..0344303304320.
    ...03320220320..
    ..0dcbbbbbbbcc0.
    ..00abbbbbbaa00.
    ....000000000...`);
  icone('crane', 16, ['os', 'sang'], `
    ................
    ....00000000....
    ..004555555400..
    .04566655554430.
    .05666555544430.
    .05655555444330.
    .05000555000430.
    .040dc0540dc020.
    .040ed0530ed020.
    .04000550000320.
    ..044440044320..
    ...0454434320...
    ...0504050420...
    ...0304030420...
    ....00000000....
    ................`);
  icone('cadenas', 16, ['laiton', 'fer'], `
    ................
    .....000000.....
    ....0effeed0....
    ...0fe0000cd0...
    ...0e0....0c0...
    ...0e0....0c0...
    ..000000000000..
    .05666655555540.
    .05544444444430.
    .05444400444320.
    .05444000044320.
    .04444400443320.
    .04433400333220.
    .04333333332220.
    .03222222222210.
    ..000000000000..`);
  icone('flamme', 16, ['chaud'], `
    ........0.......
    .......030......
    .......0330.....
    ..0...03330.....
    .030..033430....
    .033003344430...
    .033303445430...
    .0343344554430..
    .03444455654430.
    0344455566543330
    0344556677654430
    0345566777654430
    0345667777654430
    .03456777765430.
    ..034566654330..
    ...0000000000...`, { braise: 0 });
  icone('coeur', 16, ['sang'], `
    ................
    ................
    ...000...000....
    ..04550.04540...
    .0466540554430..
    .0566554444430..
    .0555444444330..
    .0454444443330..
    .0444444433320..
    ..04444433320...
    ...044433320....
    ....0433320.....
    .....03320......
    ......020.......
    .......0........
    ................`);
  icone('bouclier', 16, ['fer', 'laiton'], `
    ................
    .00000000000000.
    .0ffeeeeeeeeed0.
    .0e6555444433b0.
    .0e6555444433b0.
    .0e6555dc4433b0.
    .0e655feec433b0.
    .0e65feeedc33b0.
    .0d555eedc433b0.
    .0d5554dc4332b0.
    ..0d55444432b0..
    ..0d54444332b0..
    ...0d544432b0...
    ....0dd44bb0....
    .....00dd00.....
    .......00.......`);
  icone('sablier', 16, ['laiton', 'os', 'chaud'], `
    ..000000000000..
    ..056655555430..
    ..000000000000..
    ...0dccccccb0...
    ...0dcccccbb0...
    ...0eEEEEEDb0...
    ....0eFEEDb0....
    .....0eFEb0.....
    ......0E0.......
    .....0dEcb0.....
    ....0dcEccb0....
    ...0dccFEccb0...
    ...0eEFFFEDb0...
    ..000000000000..
    ..045544433320..
    ..000000000000..`);
  icone('etoile', 16, ['laiton'], `
    .......00.......
    ......0660......
    ......0650......
    .....065540.....
    .00000655400000.
    0666665554444430
    .05665555444330.
    ..055555444330..
    ...0555544430...
    ...0555444330...
    ..055544433320..
    ..055443333320..
    ..054330033320..
    .0443300003320..
    .0330....00320..
    .00.........00..`);
  icone('couronne', 16, ['laiton', 'rubis'], `
    ................
    .......00.......
    ......0650......
    .00....00....00.
    0650..0650..0650
    .00..065540..00.
    0550.065540.0430
    0565065554404330
    0565555544443330
    0555555444443330
    0555544444433320
    0545ed4eed4dc320
    0444dc4ddc4cb220
    0433333333332210
    .00000000000000.
    ................`);
  icone('parchemin', 16, ['parchemin', 'sang'], `
    ................
    ..00000000000...
    .0566555555540..
    .05400555555430.
    ..00.0555554430.
    .....0522224430.
    .....0555554430.
    .....0522222430.
    .....0555554430.
    .....0522244430.
    .....05555cd430.
    ..00005555ceed0.
    .056666655cddc0.
    .0544444444cc220
    ..0000000000000.
    ................`);
  icone('coffre', 16, ['bois', 'laiton'], `
    ................
    ...0000000000...
    ..0d677665555b0.
    .0de66665555cb0.
    .0de65555554cb0.
    .0dd55555444cb0.
    .00000000000000.
    .0dffe0ff0eedb0.
    .0dccc0dc0cccb0.
    .0de550000444b0.
    .0dd555444443b0.
    .0dc554444433b0.
    .0dc544444333b0.
    .0cbbbbbbbbbba0.
    ..000000000000..
    ................`);
  icone('outil', 16, ['fer', 'bois'], `
    ................
    ...0000000000...
    ..056665555440..
    .05665555544430.
    .05555554444330.
    .05544444433320.
    .04433333332220.
    ..000000000000..
    ......0fe0......
    ......0ed0......
    ......0ed0......
    ......0fd0......
    ......0ed0......
    ......0ed0......
    ......0dc0......
    ......0000......`);
  icone('creuset', 16, ['cendre', 'chaud'], `
    ........h.......
    .....g......f...
    .........g......
    ..000000000000..
    .05deffggffed40.
    .04cdeffffedc30.
    .05400000000430.
    ..055444443320..
    ..054444433320..
    ..054444333220..
    ...0444333220...
    ...0444333220...
    ....04333220....
    ....03322210....
    .....000000.....
    ................`);
  icone('eclair', 16, ['laiton'], `
    ................
    .......000000...
    ......0665540...
    ......0655430...
    .....0665430....
    .....0655430....
    ....06655400000.
    ....06555555540.
    ...065555554430.
    ...00005554430..
    ......0554430...
    .....0554430....
    .....054430.....
    ....054430......
    ....03330.......
    ....0000........`);
  icone('medaille', 16, ['laiton', 'rubis', 'sang'], `
    ..0000....0000..
    ..0DEE0..0EDC0..
    ...0DEE00EDC0...
    ...0CDEEEDDC0...
    ....0CDEDDC0....
    .....000000.....
    ....06655540....
    ...0655544430...
    ..065442244330..
    ..055426524330..
    ..054255442320..
    ..054425424320..
    ..044442244320..
    ...0443333220...
    ....03322220....
    .....000000.....`);
  icone('carte', 16, ['parchemin', 'sang'], `
    ................
    .00000..0000000.
    .05550005440550.
    .05555044440554.
    .05555044440555.
    .055e5044440555.
    .05e5504e440555.
    .05555e4ee40555.
    .055550e44e0d5d.
    .055550444400dd.
    .055550444405d5.
    .05555044440d5d.
    .044440333304440
    .00440003330044.
    ...000..0000000.
    ................`);
  icone('coche', 12, ['vert'], `
    ............
    .........00.
    ........0560
    .......05650
    .00...05650.
    0550.05650..
    056505650...
    .0565650....
    ..05650.....
    ...040......
    ....0.......
    ............`);
  icone('croix', 12, ['sang'], `
    ............
    .00......00.
    0560....0540
    05650..05430
    .0565005430.
    ..05654430..
    ...054430...
    ..05444430..
    .0544003330.
    05440..03320
    0330....0220
    .00......00.`);
  icone('plus', 12, ['laiton'], `
    ............
    ....0000....
    ....0650....
    ....0550....
    .0000540000.
    .0655544440.
    .0544433330.
    .0000430000.
    ....0430....
    ....0320....
    ....0000....
    ............`);
  icone('moins', 12, ['laiton'], `
    ............
    ............
    ............
    ............
    .0000000000.
    .0655544440.
    .0544433330.
    .0000000000.
    ............
    ............
    ............
    ............`);
  icone('hausse', 12, ['vert'], `
    .....00.....
    ....0650....
    ...065540...
    ..06555440..
    .0655544430.
    065555444330
    000055430000
    ...055430...
    ...054430...
    ...043320...
    ...000000...
    ............`);
  icone('baisse', 12, ['sang'], `
    ............
    ...000000...
    ...066540...
    ...065430...
    ...055430...
    000055430000
    055554443320
    .0555443320.
    ..05544320..
    ...054320...
    ....0320....
    .....00.....`);
  icone('chevron-d', 12, ['laiton'], `
    ............
    ...00.......
    ..0550......
    ...0550.....
    ....0550....
    .....0550...
    .....0440...
    ....0440....
    ...0440.....
    ..0440......
    ...00.......
    ............`);
  icone('chevron-g', 12, ['laiton'], `
    ............
    .......00...
    ......0550..
    .....0550...
    ....0550....
    ...0550.....
    ...0440.....
    ....0440....
    .....0440...
    ......0440..
    .......00...
    ............`);
  icone('chevron-b', 12, ['laiton'], `
    ............
    ............
    ............
    .00......00.
    0550....0550
    .0550..0550.
    ..05500550..
    ...055550...
    ....0440....
    .....00.....
    ............
    ............`);
  icone('fermer', 12, ['laiton'], `
    ............
    .00......00.
    0550....0540
    05550..05440
    .0555005440.
    ..05554440..
    ...054440...
    ..05444440..
    .0544004430.
    05440..04430
    0440....0330
    .00......00.`);
  icone('p-epee', 12, ['fer', 'laiton', 'cuir'], `
    .........000
    ........0650
    .......06540
    ......06540.
    .....06540..
    .00.06540...
    0f006540....
    .0fe040.....
    ..0ed0......
    .0D0dc0.....
    0ED0.00.....
    .00.........`);
  icone('p-bouclier', 12, ['fer', 'laiton'], `
    ............
    .0000000000.
    .0feeeeeed0.
    .0e655443c0.
    .0e65d443c0.
    .0e5fed43b0.
    .0d55d433b0.
    ..0d5443b0..
    ..0d5433b0..
    ...0d43b0...
    ....0db0....
    .....00.....`);
  icone('p-coeur', 12, ['sang'], `
    ............
    ..000..000..
    .0554005430.
    056655544430
    056555444330
    055554444330
    .0554444330.
    ..05444330..
    ...044330...
    ....0330....
    .....00.....
    ............`);
  icone('p-flamme', 12, ['chaud'], `
    .....0......
    .....030....
    ....0330....
    .0..03430...
    030.034430..
    0330344430..
    034344554430
    034456654430
    034566765430
    .0345676430.
    ..03456430..
    ...000000...`);
  icone('p-marteau', 12, ['fer', 'bois'], `
    ............
    ..00000000..
    .0566555440.
    .0555544430.
    .0444333320.
    ..000gf000..
    ....0gf0....
    ....0gf0....
    ....0gf0....
    ....0gf0....
    ....0fe0....
    ....0000....`);
  icone('p-cadenas', 12, ['laiton', 'fer'], `
    ....0000....
    ...0feed0...
    ..0e0000d0..
    ..0e0..0c0..
    .0000000000.
    .0566555440.
    .0554004430.
    .0544004330.
    .0444003320.
    .0333333220.
    .0000000000.
    ............`);
  icone('p-etoile', 12, ['laiton'], `
    .....00.....
    ....0650....
    ....0550....
    000065540000
    066655544430
    .0555544330.
    ..05544430..
    ..05544330..
    .0554003330.
    .0440..0320.
    .00......00.
    ............`);
  icone('p-crane', 12, ['os'], `
    ............
    ...000000...
    ..05555440..
    .0566554430.
    .0500550040.
    .0400540030.
    .0455005430.
    ..04444330..
    ...0404030..
    ...0000000..
    ............
    ............`);
  icone('p-eclair', 12, ['laiton'], `
    ............
    .....00000..
    ....066540..
    ...066540...
    ...06540....
    ..066500000.
    ..065555430.
    ..000054430.
    ....05430...
    ...05430....
    ...0330.....
    ...000......`);
  icone('p-sablier', 12, ['laiton', 'os', 'chaud'], `
    .0000000000.
    .0665555430.
    .0000000000.
    ..0dccccb0..
    ..0eEEEEb0..
    ...0eFEb0...
    ....0E0.....
    ...0dEcb0...
    ..0dEFEcb0..
    .0000000000.
    .0554443320.
    .0000000000.`);
  icone('p-fleche', 12, ['laiton'], `
    ............
    ......00....
    ......0650..
    .0000005540.
    .06555555440
    .05544443330
    .0000004330.
    ......0330..
    ......00....
    ............
    ............
    ............`);
  icone('p-casque', 12, ['fer', 'laiton'], `
    ....0000....
    ..00555500..
    .0556655440.
    .0566fg5440.
    .0566fg4430.
    .0555fe4430.
    .0geeeeedd0.
    .0500dd0030.
    .05500e0330.
    .04500e0330.
    .0440..0320.
    ..00....00..`);
  icone('p-armure', 12, ['fer', 'laiton'], `
    .00......00.
    065000000540
    055544444430
    0454f44e3330
    .00566e4300.
    ..0566e430..
    ..0556e430..
    ..0455e320..
    ..0feeddd0..
    ..0454e330..
    ..0434e320..
    ...000000...`);
  icone('p-anneau', 12, ['laiton', 'rubis'], `
    .....aa.....
    ....afea....
    ...afeeca...
    ...aedcba...
    ..00acba00..
    .0650aa0440.
    0550....0440
    0540....0330
    0440....0330
    .0440..0330.
    .0043333200.
    ...000000...`);
  icone('p-vol', 12, ['sang'], `
    .....00.....
    .....050....
    ....0550....
    ....05540...
    ...0565440..
    ..056544430.
    ..056444430.
    ..055444330.
    ..054443320.
    ...0333220..
    ....00000...
    ............`);
  // ================================================================== équipement forgé
  // Une arme se dessine dans le repère de sa lame : s court du pommeau à la pointe, d traverse (d < 0 = côté lumière).
  // À 45° chaque valeur de d donne une bande de pixels parfaitement nette.
  const FORME = { cuivre: 'simple', fer: 'droite', argent: 'fine', mithril: 'feuille', obsidienne: 'dentee', astralite: 'ailee' };
  const GEMME = { cuivre: 'mithril', fer: 'rubis', argent: 'saphir', mithril: 'rubis', obsidienne: 'chaud', astralite: 'saphir' };
  function diag(S, f, t, dx = 0, dy = 0) { t = t || new Toile(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x - dx, Y = S - 1 - y - dy, c = f(X + Y, X - Y, x, y); if (c) t.px(x, y, c); } return t; }
  const manche = (P, s) => (d) => (((s + 40) >> 1) % 3 === 0 ? P[2] : d < 0 ? P[5] : d === 0 ? P[4] : P[3]);

  function epee(S, metal, o = {}) {
    const M = R[metal], L = R.laiton, C = R.cuir, k = S / 24, F = o.forme || FORME[metal], G = R[GEMME[metal]], n = S * 2 - 2, sg = Math.round(15 * k), sp = Math.round((o.sp || 5) * k), st = n - (o.court || 0) - Math.round(1.5 * k), larg = (F === 'fine' ? 2 : 3) * k;
    const t = diag(S, (s, d) => {
      const a = Math.abs(d);
      if (s > sg + 1 && s <= st) { // lame
        const q = (s - sg) / (st - sg), pointe = (st - s) * (F === 'fine' ? 0.42 : 0.55); let w = Math.min(larg, pointe);
        if (F === 'feuille') w = Math.min(larg * (0.62 + 0.55 * Math.sin(Math.min(1, q * 1.12) * Math.PI)), pointe); if (F === 'dentee') w = Math.min(larg * (1.12 - q * 0.3) - ((s % Math.round(6 * k)) / (6 * k)) * 1.5 * k, pointe);
        if (F === 'ailee') w = Math.min(larg * 1.05, pointe); if (F === 'simple' && s > st - 2 * k) w = Math.min(w, larg - 1);
        if (a > w + 0.01) return null; const bordH = d < 0 && a > w - 1.2, bordB = d > 0 && a > w - 1.2;
        if (bordH) return M[q > 0.55 ? 6 : 5]; if (bordB) return M[2]; if (a <= 0.5 * k && q < 0.8) return F === 'ailee' || F === 'dentee' ? (F === 'ailee' ? M[6] : G[3]) : M[3]; return d < 0 ? M[4] : M[3];
      }
      if (s >= sg - 1 && s <= sg + 1) { // garde
        const w = (F === 'simple' ? 5 : F === 'ailee' ? 8 : 6.5) * k, bout = a > w - 1.5; if (a > w) return null; if (a <= 1.2 * k && F !== 'simple') return G[d < 0 ? 5 : 3]; return bout ? L[d < 0 ? 6 : 3] : s > sg ? L[5] : s < sg ? L[2] : L[4];
      }
      if (s < sg - 1 && s > sp + 1) return a <= 1.2 * k ? manche(C, s)(d) : null;
      return null;
    });
    if (F === 'ailee' || F === 'fine') diag(S, (s, d) => { const a = Math.abs(d), w = (F === 'ailee' ? 8 : 6.5) * k; return a > w - 2.2 * k && a <= w && s > sg + 1 && s <= sg + (F === 'ailee' ? 5 : 3) * k ? (d < 0 ? L[5] : L[3]) : null; }, t);
    const p = sp / 2; t.disque(p + 0.5, S - p - 0.5, 1.7 * k, 1.7 * k, (u, v) => L[eclairage(u, v) > 0.2 ? 6 : eclairage(u, v) > -0.4 ? 4 : 2]);
    return t.cerne(M[0]);
  }
  function marteau(S, metal) {
    const M = R[metal], L = R.laiton, B = R.bois, G = R[GEMME[metal]], k = S / 24, F = FORME[metal], n = S * 2 - 2, c = Math.round(n - 14 * k), e = Math.round(6 * k), W = Math.round((F === 'simple' ? 9 : 11) * k), t = diag(S, (s, d) => (Math.abs(d) <= 1.2 * k && s >= 4 * k && s < c ? (s < 8 * k ? L[d < 0 ? 5 : 3] : ((s >> 1) % 4 === 0 ? B[4] : d < 0 ? B[7] : B[5])) : null));
    diag(S, (s, d) => { // tête : bloc à deux frappes, frettes de laiton
      const a = Math.abs(d), q = s - c, h = e - (a > W - 2 * k ? 1 : 0) - (F === 'dentee' && a > W - 4 * k ? 1 : 0); if (a > W || Math.abs(q) > h) return null;
      const f = a > W - 3.2 * k, arete = q > h - 1.2, bas = q < -h + 1.2; if (Math.abs(a - 4.5 * k) < 0.9) return arete ? L[6] : bas ? L[2] : L[4];
      if (a <= 1.6 * k && Math.abs(q) <= 1.6 * k && F !== 'simple') return G[d + q > 0 ? 3 : 5]; if (f) return d < 0 ? (arete ? M[6] : bas ? M[4] : M[5]) : arete ? M[4] : bas ? M[1] : M[2]; return arete ? M[5] : bas ? M[2] : q > 0 ? M[4] : M[3];
    }, t);
    if (F === 'ailee' || F === 'dentee') diag(S, (s, d) => { const q = s - c - e; return q > 0 && q <= 4 * k && Math.abs(d) <= 1.6 * k - q * 0.35 + 0.2 ? (d < 0 ? M[6] : M[4]) : null; }, t);
    return t.cerne(M[0]);
  }
  function dagues(S, metal) {
    const M = R[metal], L = R.laiton, C = R.cuir, k = S / 24, F = FORME[metal], n = S * 2 - 2;
    const une = (ombre) => { const t = diag(S, (s, d) => { const a = Math.abs(d), sg = Math.round(17 * k), st = n - 3 * k; if (s > sg + 1 && s <= st) { const c = F === 'dentee' ? (s % 4 < 2 ? 0.6 : 0) : 0, w = Math.min(2.2 * k - c, (st - s) * 0.5); if (a > w) return null; return d < 0 ? M[ombre ? 4 : a > w - 1.1 ? 6 : 5] : d === 0 ? M[ombre ? 3 : 4] : M[2]; } if (Math.abs(s - sg) <= 1) return a <= 4.4 * k ? L[ombre ? (d < 0 ? 4 : 2) : d < 0 ? 6 : 4] : null; if (s < sg - 1 && s > 9 * k) return a <= 1.2 * k ? manche(C, s)(d) : null; return s <= 9 * k && s >= 7 * k && a <= 1.6 * k ? L[d < 0 ? 5 : 3] : null; }); return t.cerne(M[0]); };
    const t = new Toile(S, S); t.colle(une(true), 0, 0, { fx: true }); t.colle(une(false), 0, 0); return t;
  }
  function lance(S, metal) {
    const M = R[metal], L = R.laiton, B = R.bois, E = R.sang, G = R[GEMME[metal]], k = S / 24, F = FORME[metal], n = S * 2 - 2, sb = Math.round(n - 17 * k);
    const t = diag(S, (s, d) => { const a = Math.abs(d); if (s >= 2 * k && s < sb) return a <= 1 ? (s < 5 * k ? L[d < 0 ? 5 : 3] : (s >> 1) % 5 === 0 ? B[4] : d < 0 ? B[7] : d === 0 ? B[6] : B[5]) : null; return null; });
    [[-1.6, 2.5, 0], [-3.4, 4, 1], [-5, 6, 0]].forEach(([a, b, c], i) => { const x = Math.round(sb / 2 + a * k * 0.2 + i * 0.6 * k), y = Math.round(S - 1 - sb / 2 + i * 1.7 * k); t.px(x + 1, y + 1, E[4 - i]).px(x + 2, y + 1, E[3]).px(x + 1, y + 2, E[3 - (c ? 1 : 0)]).px(x + 2, y + 2, E[2]); void b; }); // fanion
    diag(S, (s, d) => { const a = Math.abs(d); if (s >= sb && s <= sb + 2 * k) return a <= 2.6 * k ? L[d < 0 ? 6 : 3] : null; const st = n - 1.5 * k; if (s > sb + 2 * k && s <= st) { const q = (s - sb) / (st - sb); let w = Math.min((F === 'simple' ? 3 : 3.8) * k * Math.sin(Math.min(1, 0.32 + q * 0.75) * Math.PI) + 0.6, (st - s) * 0.5); if (F === 'dentee') w -= s % 4 < 2 ? 0.8 : 0; if (a > w) return null; if (a <= 0.5 && q < 0.75) return F === 'ailee' || F === 'dentee' ? G[4] : M[3]; return d < 0 ? (a > w - 1.2 ? M[6] : M[4]) : a > w - 1.2 ? M[2] : M[3]; } if (F === 'ailee' && s > sb - 1 && s < sb + 6 * k && a > 3 * k && a < 6 * k && a - 3 * k < (s - sb) * 0.9 + 1) return L[d < 0 ? 5 : 3]; return null; }, t);
    return t.cerne(M[0]);
  }
  function armure(S, metal) { // dessinée sur 24×24, symétrique, côté gauche éclairé
    const t = new Toile(24, 24), M = R[metal], L = R.laiton, C = R.cuir, F = FORME[metal], G = R[GEMME[metal]];
    const sym = (p, f) => { t.poly(p, (x, y) => f(x, y)); }, cote = (x) => (x < 12 ? 0 : 1);
    for (const [x0, x1, k] of [[5, 9, 4], [9, 12, 4], [12, 15, 3], [15, 19, 2]]) t.poly([[x0 + (x0 < 7 ? 1 : 0), 16], [x1, 16], [x1 + (x1 > 17 ? 1 : 0), 22 - (x0 < 9 || x0 > 14 ? 1 : 0)], [x0 - (x0 < 7 ? 1 : 0), 22 - (x0 < 9 || x0 > 14 ? 1 : 0)]], (x, y) => (x === x0 || x === x1 - 1 ? M[1] : y > 19 ? M[k - 1] : M[k])); // tassettes
    sym([[6, 4], [18, 4], [18.6, 9], [17, 16], [7, 16], [5.4, 9]], (x, y) => { const c = cote(x), u = Math.abs(x + 0.5 - 12) / 6.4, v = (y - 4) / 12; let k = c ? 3 : 4; if (!c && u > 0.35 && u < 0.75 && v < 0.5) k = 5; if (c && u > 0.7) k = 2; if (v > 0.62) k--; if (u < 0.1) k = c ? 2 : 5; if (Math.abs(v - 0.5 - u * 0.12) < 0.05) k = c ? 1 : 2; return M[borne(k, 1, 6)]; });
    t.poly([[8, 3], [16, 3], [16, 4.5], [12, 8.6], [8, 4.5]], (x) => (x < 12 ? L[5] : L[3])); t.poly([[9, 3], [15, 3], [15, 3.8], [12, 6.8], [9, 3.8]], C[1]); t.rect(9, 3, 6, 1, '#120a0d'); // encolure
    t.rect(7, 15, 10, 2, C[3]); t.rect(7, 15, 10, 1, C[4]); t.rect(11, 14, 3, 3, L[4]).px(11, 14, L[6]).px(12, 15, L[1]).px(13, 16, L[2]);
    if (F !== 'simple') { t.px(12, 10, G[5]).px(11, 10, G[6]).px(11, 11, G[4]).px(12, 11, G[3]).px(10, 10, L[5]).px(13, 10, L[3]).px(11, 9, L[5]).px(12, 9, L[4]).px(11, 12, L[3]).px(12, 12, L[2]); }
    for (const [cx, c] of [[4.4, 0], [19.6, 1]]) { t.disque(cx, 6.6, 4.4, 4.2, M[0]); t.disque(cx, 6.6, 3.6, 3.4, (u, v) => { const k = eclairage(u, v) - (c ? 0.28 : 0); return M[k > 0.55 ? 6 : k > 0.15 ? 5 : k > -0.2 ? 4 : k > -0.6 ? 3 : 2]; }); for (let i = -3; i <= 3; i++) t.px(Math.floor(cx + i), 9 + (Math.abs(i) > 2 ? -1 : 0), L[c ? 3 : 5]); }
    if (F === 'dentee' || F === 'ailee') [[3, 2, 6], [2, 1, 5], [4, 3, 5], [20, 2, 4], [21, 1, 3], [19, 3, 4], [3, 1, 6], [20, 1, 4]].forEach(([x, y, k]) => t.px(x, y, F === 'ailee' ? L[k] : M[k]));
    return t.cerne(M[0]);
  }
  function casque(S, metal) {
    const t = new Toile(24, 24), M = R[metal], L = R.laiton, F = FORME[metal], P = F === 'argent' ? R.saphir : R.sang;
    if (F !== 'simple') { t.poly([[11, 1], [14, 0], [18, 2], [21, 7], [21, 12], [19, 11], [18, 7], [14, 4]], (x, y) => P[x + y < 16 ? 5 : x + y < 22 ? 4 : 3]); t.poly([[14, 3], [18, 6], [19, 11], [17, 9], [13, 5]], P[2]); } // panache
    t.poly([[4, 11], [5, 7], [8, 4], [12, 3], [16, 4], [19, 7], [20, 11], [20, 17], [18, 21], [14, 22.5], [13, 15], [11, 15], [10, 22.5], [6, 21], [4, 17]], (x, y) => { const u = (x + 0.5 - 12) / 8, v = (y - 12) / 9; let k = eclairage(u * 1.05, Math.min(v, 0.35)); k = k > 0.72 ? 6 : k > 0.4 ? 5 : k > 0.02 ? 4 : k > -0.42 ? 3 : 2; if (y > 18) k = Math.max(1, k - 1); return M[k]; });
    t.rect(4, 11, 16, 2, L[4]); for (let x = 4; x < 20; x++) t.px(x, 11, x < 9 ? L[6] : x < 14 ? L[5] : L[4]).px(x, 12, x < 12 ? L[3] : L[2]); t.rect(11, 4, 2, 7, L[4]); for (let y = 3; y < 11; y++) t.px(11, y, L[5]).px(12, y, L[3]);
    t.poly([[6, 14], [18, 14], [17.5, 17], [13, 16], [13, 22], [11, 22], [11, 16], [6.5, 17]], '#07060a'); t.px(8, 15, '#ffb347').px(15, 15, '#e0893f'); // fente, et un regard
    for (let y = 16; y < 21; y += 2) t.px(7, y + 1, M[1]).px(16, y + 1, M[1]);
    if (F === 'dentee' || F === 'ailee' || F === 'fine') { const Q = F === 'dentee' ? M : L; t.poly([[4, 10], [1, 7], [0, 2], [3, 5], [6, 7]], (x, y) => Q[x + y < 8 ? 6 : 4]); t.poly([[20, 10], [23, 7], [24, 2], [21, 5], [18, 7]], (x, y) => Q[y < 5 ? 4 : 3]); }
    return t.cerne(M[0]);
  }
  function anneau(S, metal) {
    const t = new Toile(24, 24), M = R[metal], F = FORME[metal], G = R[GEMME[metal]], g = Math.min(6, G.length - 1);
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const u = (x + 0.5 - 12) / 8, v = (y + 0.5 - 14.5) / 7.6, d = Math.hypot(u, v); if (d > 1 || d < 0.6) continue; const ext = eclairage(u / d, v / d), k = d > 0.8 ? ext : -ext * 0.9; t.px(x, y, M[k > 0.7 ? 6 : k > 0.3 ? 5 : k > -0.15 ? 4 : k > -0.6 ? 3 : 2]); }
    t.poly([[7, 9], [17, 9], [15, 11.5], [9, 11.5]], (x, y) => (x < 12 ? M[5] : M[3])); // chaton
    const gx = 12, gy = 5.6, r = F === 'simple' ? 3.6 : 4.8; for (let y = 0; y < 12; y++) for (let x = 5; x < 19; x++) { const u = x + 0.5 - gx, v = y + 0.5 - gy, d = Math.abs(u) + Math.abs(v) * 1.05; if (d > r) continue; let k = u < 0 ? (v < 0 ? 5 : 4) : v < 0 ? 4 : 3; if (Math.abs(u) < 1.6 && Math.abs(v) < 1.6) k = v < 0 ? g : 4; if (d > r - 1.1 && u + v > 0) k = 2; t.px(x, y, G[Math.min(k, g)]); }
    t.px(11, 4, '#ffffff').px(10, 5, '#ffffff'); if (F === 'ailee' || F === 'dentee') [[5, 8], [4, 7], [18, 8], [19, 7], [4, 6], [19, 6]].forEach(([x, y]) => t.px(x, y, M[x < 12 ? 6 : 4]));
    return t.cerne(M[0]);
  }
  const OBJETS = { epee, marteau, dagues, lance, armure, casque, anneau };
  Object.keys(OBJETS).forEach((k) => dessin(k, (metal) => OBJETS[k](24, metal || 'fer').braiseBas(0.35)));
  ['epee', 'marteau', 'dagues', 'lance'].forEach((k) => dessin(k + '-m', (metal) => OBJETS[k](20, metal || 'fer').braiseBas(0.35)));
  // épées croisées : combat, défi, rival
  dessin('duel', () => { const t = new Toile(20, 20), a = epee(20, 'fer', { sp: 4 }); t.colle(a, 0, 0, { fx: true }); t.colle(a, 0, 0); return t.braiseBas(0.35); });

  // ================================================================== pièces d'écran
  // --- enseigne : une planche plus claire, clouée, suspendue par ses chaînes
  function enseigne(H = 22) {
    const L0 = 48, W = 28 + L0, B = R.bois, t = new Toile(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const X = (x - 14 + L0) % L0, e = x < 2 || x > W - 3 ? (bruitP(x < 2 ? 0 : 1, y >> 2, 5) > 0.45 ? 1 : 0) : 0, g = x - e, d = W - 1 - e - x, h = y, b = H - 1 - y, m = Math.min(g, d, h, b); if (m < 0 || (Math.min(g, d) === 0 && Math.min(h, b) === 0)) continue;
      const f = bruit(X / 12, y * 1.05 + bruit(X / 8, 3, 4, 6, 0) * 3, 51, 4, 0), n = bruit(X / 4, y * 2, 57, 12, 0); let c = f > 0.68 ? B[5] : f < 0.3 ? B[3] : n > 0.7 ? mix(B[4], B[5], 0.5) : B[4];
      if (m === 0) c = B[0]; else if (h === 1) c = B[6]; else if (g === 1) c = B[5]; else if (b === 1) c = mix(B[3], '#ff8a34', 0.4); else if (b === 2) c = B[2]; else if (d === 1) c = B[2]; t.px(x, y, c);
    } const yc = (H >> 1) - 1; clou(t, 5, yc); clou(t, W - 7, yc); return t;
  }
  // --- lanière de cuir fermée : avis, étiquettes
  function laniere(P) { P = P || [R.cuir[0], R.cuir[1], mix(R.cuir[1], R.cuir[2], 0.8), R.cuir[3], R.cuir[4], R.cuir[6]]; const W = 36, H = 24, t = anneaux(W, H, 3, (d, s, x, y) => { const n = bruit(((x - 10 + 48) % 16) / 2, y / 2, 23, 8, 0); if (d === 0) return P[0]; if (d === 1) return s[0] === 'h' ? P[4] : s === 'g' ? P[3] : s[0] === 'b' ? mix(P[1], '#ff8a34', 0.3) : P[1]; return n > 0.78 ? mix(P[2], P[3], 0.6) : n < 0.2 ? P[1] : P[2]; }); for (let x = 6; x < W - 6; x += 4) t.px(x, 3, P[5]).px(x + 1, 3, P[5]).px(x, 4, P[0]).px(x + 1, 4, P[0]).px(x, H - 4, P[5]).px(x + 1, H - 4, P[5]); return t; }
  // --- tampon à l'encre rouge : double filet, encre qui manque par endroits
  function tampon() { const N = 36, t = new Toile(N, N); return anneaux(N, N, 2, (d, s, x, y) => { const n = bruit(x / 2.4, y / 2.4, 77); if (d === 0 || d === 1) return n > 0.72 ? null : ['#a81c22', n > 0.6 ? 0.55 : 0.95]; if (d === 3) return n > 0.62 ? null : ['#a81c22', 0.75]; return null; }, t); }
  // --- pince d'acier : elle tient le registre
  function pince() { const W = 56, H = 20, A = R.acier, t = new Toile(W, H); anneaux(W, 13, 3, (d, s, x) => (d === 0 ? A[0] : d === 1 ? (s[0] === 'h' ? A[6] : s === 'g' ? A[5] : s[0] === 'b' ? '#a3532a' : A[3]) : bruit(x / 9, 2, 5) > 0.55 ? A[4] : mix(A[3], A[4], 0.45)), t, 0, 6); t.disque(W / 2, 6, 6.6, 6, A[0]); t.disque(W / 2, 6, 5.6, 5, (u, v) => A[eclairage(u, v) > 0.3 ? 6 : eclairage(u, v) > -0.2 ? 5 : 3]); t.disque(W / 2, 5, 2.4, 2.4, A[0]); t.rect(W / 2 - 6, 9, 12, 2, A[4]).h_(W / 2 - 6, 9, 12, A[5]); rivet(t, 6, 10); rivet(t, W - 10, 10); return t; }
  // --- ruban de cuir : « porté »
  function ruban() { const K = R.cuir; return anneaux(20, 9, 1, (d, s) => (d === 0 ? K[0] : d === 1 ? (s[0] === 'h' ? K[5] : s[0] === 'b' ? K[1] : K[4]) : K[3])); }
  // --- brûlure : le métal chaud posé sur le parchemin laisse sa marque
  function brulure() { const N = 56, M = 9; return anneaux(N, N, 9, (d, s, x, y) => { const k = d + (bruit(x / 3, y / 3, 41) - 0.5) * 5; if (d >= M) return ['#2a120c', 0.9]; return k / M > trame(x, y) * 0.9 + 0.12 ? [k > 6 ? '#3b1a10' : k > 3.4 ? '#6b3a20' : '#a5703c', k > 6 ? 0.92 : 0.8] : null; }); }
  // --- lueur froide : ce que la fenêtre SYSTÈME jette sur la forge
  function lueurFroide() { const w = 232, h = 300, t = new Toile(w, h), axe = (n) => Array.from({ length: n }, (_, i) => Math.pow(Math.abs(i + 0.5 - n / 2) / (n / 2), 2.6)), X = axe(w), Y = axe(h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = X[x] + Y[y]; if (s >= 1) continue; const d = Math.pow(s, 1 / 2.6); const k = Math.pow(1 - d, 0.9) * 7, q = Math.floor(k) + (k % 1 > trame(x, y) ? 1 : 0); if (q) t.px(x, y, '#1f5cc8', q * 0.085); } return t; }
  // --- petite braise : « nouveau »
  function braise() { const C = R.chaud, t = new Toile(9, 9); t.disque(4.5, 4.5, 4.4, 4.4, '#1a0508'); t.disque(4.5, 4.5, 3.4, 3.4, (u, v) => { const d = Math.hypot(u + 0.12, v + 0.12); return C[d < 0.34 ? 7 : d < 0.58 ? 6 : d < 0.8 ? 5 : 3]; }); return t; }
  // --- curseur : quatre équerres claires autour de la case visée ; il laisse voir le cadre de rareté
  function curseur() { const N = 30, t = new Toile(N, N), O = '#07060a'; for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const X = sx > 0 ? 0 : N - 1, Y = sy > 0 ? 0 : N - 1, p = (u, v, c) => t.px(X + sx * u, Y + sy * v, c); for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const L = (i < 4 && j < 9) || (j < 4 && i < 9); if (!L || i + j < 1) continue; const b = i === 0 || j === 0 || (i === 3 && j > 2) || (j === 3 && i > 2) || i === 8 || j === 8; p(i, j, b ? O : i === 1 || j === 1 ? (sy > 0 ? '#ffffff' : '#ffe6b0') : sy > 0 ? '#ffe6b0' : '#ffb04a'); } } return t; }
  // --- pointe de bulle, voile tramé, encoche de défilement
  function pointe(P = R.parchemin) { const t = new Toile(12, 7); for (let y = 0; y < 7; y++) for (let x = y - 1; x < 13 - y; x++) { const b = x === y - 1 || x === 12 - y || y === 6; t.px(x, y, y === 0 && !b ? P[4] : b ? P[0] : x === y ? P[4] : P[3]); } return t; }
  function voile() { const t = new Toile(2, 2); t.px(0, 0, '#07060a', 0.55).px(1, 1, '#07060a', 0.55); return t; }
  // --- poignée de tiroir en laiton
  function poignee() { const L = R.laiton, t = new Toile(44, 14); for (const x of [6, 37]) t.disque(x + 0.5, 5.5, 5, 5, (u, v) => L[eclairage(u, v) > 0.3 ? 5 : eclairage(u, v) > -0.3 ? 4 : 2]); t.poly([[5, 4], [9, 4], [12, 8], [32, 8], [35, 4], [39, 4], [35, 12], [9, 12]], (x, y) => L[y < 9 ? 6 : y < 10 ? 5 : y < 11 ? 4 : 2]); for (const x of [6, 37]) t.px(x, 4, L[6]).px(x + 1, 4, L[5]).px(x, 5, L[2]).px(x + 1, 5, L[1]); return t.cerne('#120707').braiseBas(0.6); }
  // --- étapes : rivet de laiton (faite), braise (en cours), fer (à venir), écusson du boss
  function etape(k) {
    const w = k === 'boss' ? 22 : 12, t = new Toile(w, w), c = w / 2; if (k === 'faite') { t.disque(c, c, 4.6, 4.6, (u, v) => R.laiton[eclairage(u, v) > 0.45 ? 6 : eclairage(u, v) > 0 ? 5 : eclairage(u, v) > -0.5 ? 4 : 2]); return t.cerne('#07060a').braiseBas(0.5); } if (k === 'avenir') { t.disque(c, c, 4.2, 4.2, (u, v) => R.acier[eclairage(u, v) > 0.4 ? 5 : eclairage(u, v) > -0.2 ? 3 : 2]); return t.cerne('#07060a'); }
    if (k === 'encours') { t.disque(c, c, 6, 6, '#2a060c'); t.disque(c, c, 5, 5, (u, v) => { const d = Math.hypot(u, v); return R.chaud[d < 0.35 ? 7 : d < 0.6 ? 6 : d < 0.8 ? 5 : 3]; }); return t; }
    anneaux(w, w, 6, (d, s, x, y) => (d === 0 ? '#07060a' : d === 1 ? (s[0] === 'h' ? R.laiton[5] : s[0] === 'b' ? '#e0893f' : R.laiton[3]) : d === 2 ? '#12070a' : (y - 6) / 16 > trame(x, y) ? '#8a1a28' : '#3a0c16'), t); const g = dessins['p-crane'](); t.colle(g, 5, 6); return t;
  }
  // --- plaques de garde : entière, brisée
  function garde(ok) { const A = ok ? R.fer : R.acier, t = new Toile(14, 9); anneaux(14, 9, 2, (d, s, x, y) => (d === 0 ? '#07060a' : ok ? (d === 1 ? (s[0] === 'h' ? A[5] : s === 'g' ? A[4] : s[0] === 'b' ? '#a3532a' : A[2]) : A[3]) : d === 1 && s[0] === 'b' ? A[3] : '#0f0e15'), t); if (ok) t.px(4, 4, A[5]).px(9, 4, A[5]).px(4, 5, A[1]).px(9, 5, A[1]); else [[3, 2], [4, 3], [5, 3], [6, 4], [7, 5], [6, 6], [9, 3], [10, 5]].forEach(([x, y]) => t.px(x, y, A[3])); return t; }
  // --- chaleur montante des techniques : plus c'est haut, plus c'est prêt
  // --- gemme taillée de l'échelle des qualités (12 x 12) ; éteinte : le chaton vide
  function gemme(r) {
    const t = new Toile(12, 12), E = r == null ? null : EMAIL[r], L = R.laiton;
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
      const u = x - 5.5, v = y - 5.5, d = Math.max(Math.abs(u), Math.abs(v), (Math.abs(u) + Math.abs(v)) * 0.72); if (d > 5.6) continue; // octogone
      if (d > 4.6) { t.px(x, y, '#0b0608'); continue; } if (d > 3.6) { t.px(x, y, v < -2 ? L[6] : v > 2 ? '#e08a3e' : u < 0 ? L[4] : L[2]); continue; } // chaton de laiton
      if (!E) { t.px(x, y, v < -1.6 ? '#050408' : v > 1.6 ? '#1c1d27' : '#0f0e15'); continue; }
      t.px(x, y, Math.max(Math.abs(u), Math.abs(v)) < 1.6 ? (u < 0 && v < 0 ? E[5] : E[4]) : v < -1.6 ? E[4] : u < -1.6 ? E[3] : v > 1.6 ? E[1] : E[2]); // table claire, quatre pans
    }
    if (E) t.px(4, 3, '#ffffff').px(3, 4, E[5]); return t;
  }
  const SOURD = ['#4a0b18', '#6e131a', '#8c1a1c', '#a3241b', '#bb2f1a'];
  function chaleur() { const w = 48, h = 30, t = new Toile(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = bruit(x / 6, y / 4, 33, 8, 0) * 0.6 + bruit(x / 3, y / 2, 35, 16, 0) * 0.4, v = 1.2 + (y / h) * 1.5 + (n - 0.5) * 1.8; t.px(x, y, y === 0 ? '#ffcd55' : y === 1 ? '#f56a1c' : SOURD[borne(Math.round(v), 0, 4)]); } return t; }
  // --- rayons derrière un objet d'exception : deux temps, à faire alterner. La lumière se défait en trame, jamais en aplat
  function rayons(k, C, w = 72, n = 16) {
    const t = new Toile(w, w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const u = x + 0.5 - w / 2, v = y + 0.5 - w / 2, d = Math.hypot(u, v) / (w / 2), a = (Math.atan2(v, u) / (Math.PI * 2)) * n + (k ? 0.5 : 0) + 32.25, long = Math.floor(a) % 2 ? 1 : 0.74; if (d > long) continue;
      const f = 1 - Math.abs((a % 1) - 0.5) * 2, q = d / long; if (f < 0.5) continue; const z = q * 3.4 - 0.5 + (trame(x, y) - 0.5) * 0.98, i = Math.max(0, Math.round(z)); if (i < 3) t.px(x, y, C[i]);
    } return t;
  }
  // --- haut fourneau, vignette de bâtiment
  dessin('fourneau', () => {
    const t = new Toile(32, 32), Q = ['#170a14', '#2c1522', '#4a2430', '#6d3a3c', '#945648', '#bd8160', '#e2b388']; const br = (x, y) => (y % 4 === 0 || (x + ((y >> 2) % 2) * 3) % 6 === 0);
    t.poly([[9, 6], [23, 6], [28, 30], [4, 30]], (x, y) => { const k = (x - 16) / 12; return br(x, y) ? Q[1] : k < -0.35 ? Q[5] : k < 0.1 ? Q[4] : k < 0.5 ? Q[3] : Q[2]; }); t.rect(8, 3, 16, 4, Q[3]); t.h_(8, 3, 16, Q[6]).h_(8, 6, 16, Q[1]); for (let x = 10; x < 22; x++) t.px(x, 2, R.chaud[4 + (x % 3 === 0 ? 1 : 0)]); [[12, 0, 5], [15, 1, 6], [18, 0, 4], [20, 1, 5], [13, 1, 4]].forEach(([x, y, k]) => t.px(x, y, R.chaud[k]));
    t.poly([[10, 30], [10, 21], [12, 18], [20, 18], [22, 21], [22, 30]], '#12060a'); t.poly([[11, 30], [11, 22], [13, 19], [19, 19], [21, 22], [21, 30]], (x, y) => R.chaud[y > 27 ? 7 : y > 25 ? 6 : y > 23 ? 5 : y > 21 ? 4 : 3]); for (const x of [13, 16, 19]) t.v_(x, 19, 11, '#2a1210'); t.rect(6, 13, 20, 2, R.fer[2]).h_(6, 13, 20, R.fer[5]); t.rect(4, 29, 24, 2, R.acier[3]).h_(4, 29, 24, R.acier[5]); return t.cerne('#07060a').braiseBas(0.6);
  });

  dessin('reglages-laiton', () => rouage(18, R.laiton));

  // ================================================================== Croc-de-Braise, 48×48
  dessin('croc-de-braise', () => {
    const S = 48, n = S * 2 - 2, M = R.obsidienne, C = R.chaud, L = R.laiton, O = R.os, sg = 33, st = 91, t = new Toile(S, S);
    const larg = (s) => { const q = (s - sg) / (st - sg); return q < 0.12 ? 5 + q * 24 : q < 0.62 ? 8 - (q - 0.12) * 4.4 : q < 0.8 ? 5.8 + (q - 0.62) * 9 : Math.max(0, (1 - q) * 36); };
    diag(S, (s, d) => { // lame : dos lisse, tranchant à crocs
      if (s <= sg + 1 || s > st) return null; const q = (s - sg) / (st - sg), a = Math.abs(d); let w = larg(s); const dent = (s - sg) % 11; if (d > 0) w = q > 0.84 ? w * 0.86 : w - 2.2 + Math.max(0, 4.6 - dent * 0.72); else w *= 0.92; if (a > w) return null;
      const z = (bruit(s / 5, 2, 71) - 0.5) * 3.4, e = Math.abs(d - z), v = Math.abs(((s + d * 2) % 13) - 6), veine = v < 0.7 && a > 1.5 && a < w - 1.6 && bruit(s / 7, d > 0 ? 4 : 8, 13) > 0.38; // cœur de braise et fêlures
      if (q < 0.9) { if (e < 0.8) return C[7]; if (e < 1.7) return C[6]; if (e < 2.5) return C[4]; if (e < 3.3) return C[2]; } if (veine) return C[a < w * 0.5 ? 5 : 3];
      if (d < 0) return a > w - 1.2 ? M[6] : a > w - 2.3 ? M[5] : e < 4.6 ? '#5a1c30' : M[(s + d) % 8 < 3 ? 3 : 2]; return a > w - 1.1 ? (dent < 3 ? C[5] : M[4]) : a > w - 2.2 ? M[2] : e < 4.6 ? '#4a1428' : M[1];
    }, t);
    diag(S, (s, d) => { const a = Math.abs(d); if (s >= sg - 2 && s <= sg + 2) { const w = 15; if (a > w) return null; if (a < 3.4) return null; const k = s - sg; return a > w - 2 ? L[d < 0 ? 6 : 4] : k > 0 ? L[5] : k === 0 ? L[4] : L[2]; } if (s < sg - 2 && s > 10) return a <= 2.4 ? ((s >> 1) % 4 === 0 ? '#2a0a12' : d < -1 ? R.sang[5] : d < 1 ? R.sang[3] : R.sang[2]) : null; return null; }, t);
    for (const s of [-1, 1]) diag(S, (q, d) => { const k = q - sg, a = d * s; if (k < 1 || k > 13) return null; const c = 14.4 - k * k * 0.03, e = 2.6 - k * 0.19; return Math.abs(a - c) <= e ? (a - c < 0 === s < 0 ? O[5] : O[3]) : null; }, t); // deux crocs sur la garde
    const gx = sg / 2 + 0.5, gy = S - sg / 2 - 0.5; t.disque(gx, gy, 3.6, 3.6, L[1]); t.disque(gx, gy, 2.9, 2.9, (u, v) => (eclairage(u, v) > 0.5 ? C[7] : eclairage(u, v) > 0 ? C[6] : eclairage(u, v) > -0.5 ? C[4] : C[2])); t.px(gx, gy - 1, '#2a060c').px(gx, gy, '#2a060c').px(gx, gy + 1, '#2a060c');
    t.disque(4.6, 43.4, 3.8, 3.8, (u, v) => L[eclairage(u, v) > 0.35 ? 6 : eclairage(u, v) > -0.2 ? 4 : 2]); t.disque(4.6, 43.4, 1.6, 1.6, C[5]).px(4, 42, C[7]);
    t.cerne('#0a0410'); [[30, 5, 5], [38, 24, 4], [33, 30, 5], [43, 14, 6], [21, 12, 4], [26, 8, 6], [40, 30, 3], [28, 36, 4], [45, 20, 4]].forEach(([x, y, k]) => { if (t.vide(x, y)) t.px(x, y, C[k]); }); return t.braiseBas(0.3);
  });

  // ================================================================== sortie : tout devient variable CSS
  const FACE = {
    acier:  { face: ['#1c1d27', '#2f313d', '#3a3d4a', '#484c5a', '#666c7c'], bord: LB, tranche: ['#07060a', '#2a1617', '#a3532a'] },
    eteint: { face: ['#15151c', '#1c1d25', '#20212a', '#272932', '#2e303b'], bord: ['#111118', '#262831', '#33353f', '#3a3d49', '#454957'], tranche: ['#07060a', '#111118', '#1c1d27'] },
    danger: { face: ['#3d0a16', '#6b1420', '#86192a', '#a32634', '#d8503f'], bord: LB, tranche: ['#07060a', '#2a0a10', '#a3532a'] },
  };
  const ROUGE = ['#3a0812', '#8c1a1c', '#e2531c'], FROID = ['#07060a', '#1a1a22', '#22232d', '#2b2d39', '#343744', '#454957', '#5f6576', '#8a90a0'];
  const CHAUD = { pal: R.chaud, tranche: ROUGE, t0: 0.16, amp: 0.6, bruit: 0.3, halo: 0.5 }, VIF = { pal: R.chaud, tranche: ['#5a0c14', '#b3261a', '#ff7a24'], t0: 0.32, amp: 0.6, bruit: 0.3, halo: 0.8 }, ROUGI = { pal: ['#2a0810', '#3d0c16', '#5c1318', '#8c1a1c', '#b3261a', '#cf3a1a', '#e2531c', '#f56a1c'], tranche: ['#22070e', '#5a0f16', '#a3301a'], t0: 0.2, amp: 0.42, bruit: 0.34, halo: 0.3 }, GRIS = { pal: FROID, tranche: ['#111118', '#1c1d27', '#2b2d39'], t0: 0.12, amp: 0.4, bruit: 0.34 };

  // toute la feuille, d'un trait : 255 textures, un quart de seconde sur un ordinateur, une seconde sur un téléphone
  const dessineTout = () => {
    // --- matières
    pose('tex-acier', acier(64, 64, 7)); pose('tex-bois', bois(192, 88, 3)); pose('tex-parchemin', parchemin(66, 72, 5)); pose('tex-cuir', cuir(44, 40, 5));
    pose('tex-lueur', lueur(40, '#ff7a2a', 0.2, { bandes: 5, p: 2 })); pose('tex-fournaise', lueur(56, '#ff6a1e', 0.42, { bandes: 8, p: 1.7 })); pose('tex-ombre', lueur(24, '#050408', 0.85, { bandes: 6, p: 1.4, haut: true })); pose('tex-rail', rail()); pose('tex-rail-fin', railFin());
    pose('tex-braises', brasier(64, 8, R.chaud.slice(0, 7), 5)); pose('tex-charge', brasier(64, 17, R.chaud.slice(0, 7), 57)); pose('tex-pv', brasier(64, 8, ['#0b2017', '#164a2c', '#1f6e38', '#2f8f42', '#45a94e', '#7fd068', '#c7f59c'], 9)); pose('tex-sang', brasier(64, 8, ['#26060f', '#5a0f1c', '#8a1a28', '#b3262f', '#d8402f', '#ff7a55', '#ffc9a8'], 12)); pose('tex-etoiles', brasier(64, 8, ['#170630', '#371065', '#5a2098', '#8a38cc', '#b86cf0', '#d9a6ff', '#fae8ff'], 15)); pose('tex-chaine', chaine());
    { const t = new Toile(4, 4); for (let x = 0; x < 4; x++) t.px(x, 0, '#8fd3ff', 0.1).px(x, 1, '#8fd3ff', 0.04); pose('tex-balayage', t); }
    // --- cadres
    pose('cadre-plaque', cadrePlaque('coins', 16)); pose('cadre-rivets', cadrePlaque('rivets', 10)); pose('cadre-clous', cadrePlaque('clous', 8)); pose('cadre-tole', cadrePlaque('', 5));
    pose('cadre-creux', cadreCreux()); pose('cadre-laiton', cadreLaiton());
    for (const [n, f] of [['bouton', 'acier'], ['danger', 'danger']]) { pose('cadre-' + n, bouton(FACE[f])); pose('cadre-' + n + '-bas', bouton(Object.assign({ bas: 1 }, FACE[f]))); } pose('cadre-eteint', bouton(FACE.eteint));
    for (const [suf, h] of [['', 32], ['-s', 24]]) { pose('cadre-chaud' + suf, barre(Object.assign({ h }, CHAUD))); pose('cadre-rouge' + suf, barre(Object.assign({ h }, ROUGI))); pose('cadre-vif' + suf, barre(Object.assign({ h }, VIF))); pose('cadre-vif-bas' + suf, barre(Object.assign({ h, bas: 1 }, VIF))); pose('cadre-froid' + suf, barre(Object.assign({ h }, GRIS))); }
    pose('cadre-cuir', languette(false)); pose('cadre-cuir-actif', languette(true)); pose('cadre-jeton', jeton(false)); pose('cadre-jeton-actif', jeton(true)); pose('cadre-parchemin', cadreParchemin()); pose('cadre-etiquette', etiquette());
    RARETES.forEach((n, i) => { pose('cadre-case-' + i, caseObjet(i)); pose('tex-case-' + i, lueur(30, i ? mix(EMAIL[i][1], EMAIL[i][2], 0.35) : '#3b3d4a', i ? 0.95 : 0.7, { bandes: 6, p: 1.35 })); }); RARETES.forEach((n, i) => pose('cadre-banniere-' + i, plaqueNom({ pal: [EMAIL[i][0], EMAIL[i][1], EMAIL[i][2], mix(EMAIL[i][2], EMAIL[i][3], i === 4 ? 0.35 : 0.65), mix(EMAIL[i][2], EMAIL[i][3], i === 4 ? 0.7 : 0.95), i === 4 ? EMAIL[i][3] : mix(EMAIL[i][3], EMAIL[i][4], 0.5), EMAIL[i][5]] })));
    pose('cadre-nom', plaqueNom()); pose('cadre-jauge', jaugeCadre()); pose('cadre-jauge-s', jaugeCadre({ h: 7 })); pose('cadre-nav', navActif()); pose('cadre-holo', cadreHolo()); pose('cadre-holo-bouton', boutonHolo(false)); pose('cadre-holo-bouton-bas', boutonHolo(true));
    METAUX.forEach((m) => pose('cadre-lingot-' + m, lingotMetal(m)));
    // --- petites pièces
    pose('piece-pastille', pastille()); pose('piece-pastille-or', pastille(true)); pose('piece-gemme-vide', gemme(null)); for (let r = 0; r < 7; r++) pose('piece-gemme-' + r, gemme(r)); pose('piece-levier-off', interrupteur(false)); pose('piece-levier-on', interrupteur(true)); pose('piece-manette', manette()); pose('piece-cachet', cachet());
    pose('cadre-enseigne', enseigne()); pose('cadre-enseigne-s', enseigne(16)); pose('cadre-tampon', tampon()); pose('piece-pince', pince()); pose('piece-pointe', pointe()); pose('tex-voile', voile()); pose('tex-suite', lueur(16, '#050408', 0.9, { bandes: 6, p: 1.1 })); pose('cadre-ruban', ruban()); pose('piece-braise', braise()); pose('cadre-curseur', curseur()); pose('tex-foyer', lueur(28, '#ff6a1e', 0.46, { bandes: 7, p: 1.5 })); pose('tex-foyer-l', lueur(44, '#ff6a1e', 0.44, { bandes: 8, p: 1.7 })); pose('cadre-tiroir', cadrePlaque('haut', 16)); pose('cadre-brulure', brulure()); pose('cadre-portrait', cadreLaiton({ pal: R.acier.slice(1) })); pose('cadre-laniere', laniere()); pose('piece-poignee', poignee()); for (const k of ['faite', 'encours', 'avenir', 'boss']) pose('piece-etape-' + k, etape(k)); pose('piece-garde', garde(true)); pose('piece-garde-brisee', garde(false)); pose('tex-chaleur', chaleur());
    { const OR = ['#c98a22', '#8a5219', '#532d14'], BL = ['#5db0ff', '#2a6fd6', '#164496']; pose('piece-rayons-a', rayons(0, OR)); pose('piece-rayons-b', rayons(1, OR)); pose('piece-rayons-froids-a', rayons(0, BL)); pose('piece-rayons-froids-b', rayons(1, BL)); for (const r of [4, 5, 6]) pose('piece-eclat-' + r, rayons(0, [mix(EMAIL[r][1], EMAIL[r][2], 0.75), mix(EMAIL[r][1], EMAIL[r][2], 0.35), EMAIL[r][1]], 30, 10)); }
    { const t = new Toile(8, 8); rivet(t, 1, 1); pose('piece-rivet', t); const u = new Toile(8, 8); rivet(u, 1, 1, R.acier.slice(1)); pose('piece-rivet-acier', u); }
    let css = ':root{'; Object.keys(VARS).forEach((n) => { css += `--${n}:${enCSS(VARS[n].url())};`; }); css += '}\n';
    // --- icônes : .i-nom (et .i-nom-metal pour tout ce qui se forge)
    const TEINTES = ['epee', 'marteau', 'dagues', 'lance', 'epee-m', 'marteau-m', 'dagues-m', 'lance-m', 'armure', 'casque', 'anneau', 'minerai', 'lingot'];
    Object.keys(dessins).forEach((n) => { if (!TEINTES.includes(n) && n !== 'croc-de-braise') css += regleIcone(n, dessins[n]()); });
    return css;
  };
  const image = (t) => (t.url ? t.url() : LOUPE > 1 ? versURL(t, t.width, t.height) : t.toDataURL()); // une Toile du kit, ou n'importe quel <canvas>
  KIT.css = (t) => enCSS(image(t)); // la même, prête à servir de fond dans une feuille de style
  const regleIcone = (n, t) => `.i-${n}{--i:${enCSS(image(t))};--iw:${(t.w || t.width) * 2}px;--ih:${(t.h || t.height) * 2}px}`;

  // La feuille vient, dans l'ordre : de la page elle-même, si on l'y a figée (<link id="kit-textures"> ou <style id="kit-textures">) ;
  // de la mémoire du navigateur ; sinon on la dessine, et on la garde pour la fois suivante.
  // Elle est signée par le code de ce fichier : la moindre retouche ici la fait redessiner.
  const page = root.document, CLE = 'kit-atelier'; let signature = '';
  const signe = () => { if (!signature) { const s = atelier.toString(); let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); signature = `/*${(h >>> 0).toString(36)}-${s.length}-${LOUPE}*/`; } return signature; };
  const relit = () => { try { const s = root.localStorage.getItem(CLE); return s && s.startsWith(signe()) && s.endsWith('}') ? s : ''; } catch (e) { return ''; } }; // mémoire refusée (navigation privée, page isolée) : tant pis, on dessine
  const conserve = (css) => setTimeout(() => { try { root.localStorage.setItem(CLE, signe() + css); } catch (e) { /* pleine ou refusée */ } }, 0);
  let feuille = page.getElementById('kit-textures'); const figee = !!feuille;
  if (!feuille) { let css = relit(); if (!css) { css = dessineTout(); conserve(css); } feuille = page.createElement('style'); feuille.id = 'kit-textures'; feuille.textContent = css; page.head.appendChild(feuille); }
  KIT.feuille = () => feuille.textContent; // à copier dans un fichier pour la figer

  // l'image d'une texture ('tex-acier', 'cadre-bouton'…) ou d'une icône ('ico-epee-fer'), en data URL
  const URLS = {};
  KIT.url = (n) => {
    if (n in URLS) return URLS[n]; const i = n.startsWith('ico-'); let e = page.documentElement; if (i) { e = page.createElement('i'); e.className = 'i-' + n.slice(4); page.documentElement.append(e); }
    const v = root.getComputedStyle(e).getPropertyValue(i ? '--i' : '--' + n); if (i) e.remove(); return (URLS[n] = (/url\("?([^")]+)"?\)/.exec(v) || [])[1]);
  };
  // ajouter ses propres dessins, à l'échelle du pixel d'art : KIT.pose('cadre-coffre', toile) → var(--cadre-coffre) ; KIT.icone('potion', canvas) → <i class="k-ico i-potion">
  KIT.pose = (n, t) => { URLS[n] = image(t); page.documentElement.style.setProperty('--' + n, enCSS(URLS[n])); };
  let ajouts = null; KIT.icone = (n, t) => { if (!ajouts) { ajouts = page.createElement('style'); ajouts.id = 'kit-ajouts'; page.head.append(ajouts); } URLS['ico-' + n] = image(t); ajouts.sheet.insertRule(regleIcone(n, t), ajouts.sheet.cssRules.length); if (!KIT.icones.includes(n)) KIT.icones.push(n); };
  KIT.icones = Object.keys(dessins);
  KIT.ico = (n, cls = '') => `<i class="k-ico i-${n}${cls ? ' ' + cls : ''}" aria-hidden="true"></i>`;


  // ================================================================== comportements
  // Tout est facultatif : les composants sont du HTML et des classes ; ceci leur donne vie.
  const doc = root.document, calme = () => (KIT.reduit != null ? KIT.reduit : !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches)); // KIT.reduit : le réglage du joueur, posé par la coque
  const cree = (html) => { const m = doc.createElement('template'); m.innerHTML = html.trim(); return m.content.firstElementChild; };
  const hoteDe = (h) => h || doc.querySelector('.k-app') || doc.body;
  KIT.cree = cree;
  KIT.echappe = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  KIT.nombre = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  // jauge : KIT.jauge(el, 0.62)
  KIT.jauge = (el, v) => { const i = el.querySelector('.k-jauge__plein > i') || el; i.style.setProperty('--v', borne(v, 0, 1)); };
  // compteur qui roule jusqu'à sa valeur
  KIT.compte = (el, de, a, o = {}) => { if (calme()) { el.textContent = (o.avant || '') + KIT.nombre(a); return; } const t0 = performance.now(), d = o.duree || 700; (function pas(t) { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = (o.avant || '') + KIT.nombre(de + (a - de) * e); if (k < 1) requestAnimationFrame(pas); })(t0); };
  // machine à écrire : le texte est posé en entier d'emblée (aucun saut de ligne en cours de route), puis révélé lettre à lettre
  KIT.tape = (el, o = {}) => { // options : texte, vitesse (ms par lettre), delai, fort (mot à colorer), teinte (classe)
    const T = o.texte != null ? o.texte : el.textContent; el.classList.add('k-tape'); el.innerHTML = ''; const lu = doc.createElement('span'); lu.className = 'k-cache'; lu.textContent = T; const vu = doc.createElement('span'); vu.setAttribute('aria-hidden', 'true'); const L = [], net = (m) => m.replace(/[.,;:!?…«»\u00a0]/g, '');
    T.split(/( )/).forEach((mot) => { if (mot === ' ') { vu.append(' '); return; } const m = doc.createElement('span'); m.className = 'k-tape__mot'; if (o.fort && net(mot) === o.fort) m.classList.add(o.teinte || 'r-4'); for (const c of mot) { const i = doc.createElement('i'); i.textContent = c; m.append(i); L.push(i); } vu.append(m); }); el.append(lu, vu);
    let n = 0, id = 0, fin; const fini = new Promise((r) => { fin = r; }), tout = () => { clearTimeout(id); L.forEach((i) => i.classList.add('vu')); fin(); };
    const pas = () => { if (n >= L.length) return fin(); const i = L[n++]; i.classList.add('vu'); id = setTimeout(pas, /[.!?…]/.test(i.textContent) ? (o.vitesse || 26) * 9 : /[,;:]/.test(i.textContent) ? (o.vitesse || 26) * 4 : o.vitesse || 26); };
    if (calme()) tout(); else id = setTimeout(pas, o.delai || 0); return { fini, tout };
  };
  // gerbe d'étincelles au centre d'un élément
  KIT.etincelles = (el, o = {}) => {
    if (calme() || !el.animate) return; const h = hoteDe(o.hote), a = el.getBoundingClientRect(), b = h.getBoundingClientRect(), x0 = a.left - b.left + a.width / 2, y0 = a.top - b.top + a.height / 2, C = o.couleurs || ['#fff0b0', '#ffcd55', '#ff9c2e', '#f56a1c'];
    for (let i = 0; i < (o.n || 18); i++) { const e = doc.createElement('i'), an = -Math.PI * (0.08 + Math.random() * 0.84), v = 40 + Math.random() * 90, x = x0 + (Math.random() - 0.5) * a.width * 0.6, dx = Math.cos(an) * v, dy = Math.sin(an) * v, t = i % 3 ? 2 : 4; e.className = 'k-etincelle'; e.style.cssText = `left:${x}px;top:${y0}px;width:${t}px;height:${t}px;background:${C[i % C.length]}`; h.append(e); e.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * 0.7}px,${dy}px)`, opacity: 1, offset: 0.5 }, { transform: `translate(${dx}px,${dy * 0.35 + 30}px)`, opacity: 0 }], { duration: 420 + Math.random() * 380, easing: 'steps(14)' }).onfinish = () => e.remove(); }
  };
  // le métal chaud refroidit ou chauffe : KIT.chauffe(bouton, vrai/faux). En chauffant il rougit, puis blondit ; en refroidissant il repasse par le rouge
  KIT.chauffe = (b, on = true) => {
    if (b.disabled === !on) return; b.disabled = !on; clearTimeout(b.kT); b.classList.toggle('k-refroidit', !on && !calme()); if (calme()) return;
    b.kT = setTimeout(() => { b.classList.remove('k-refroidit'); if (on) KIT.etincelles(b, { n: 14 }); }, on ? 520 : 460);
  };
  // technique qui recharge : le métal en fusion monte, puis elle est prête. KIT.recharge(el, { duree: 14, reste: 4, fini })
  KIT.recharge = (el, o) => {
    const T = o.duree * 1000, t0 = performance.now() - T + (o.reste == null ? o.duree : o.reste) * 1000, jau = el.querySelector('.k-technique__chaleur i'), b = el.querySelector('b'); el.classList.remove('is-pret'); el.setAttribute('aria-disabled', 'true'); clearInterval(el.kId);
    const pas = () => { const r = T - (performance.now() - t0); if (!el.isConnected) return clearInterval(el.kId); if (r <= 0) { clearInterval(el.kId); el.classList.add('is-pret'); el.removeAttribute('aria-disabled'); KIT.etincelles(el, { n: 10 }); if (o.fini) o.fini(); return; } jau.style.setProperty('--v', Math.round((1 - r / T) * 26) / 26); b.textContent = `${Math.ceil(r / 1000)}\u00a0s`; }; el.kId = setInterval(pas, 100); pas();
  };
  // secousse brève : une plaque qui casse, un refus
  KIT.choc = (el) => { el.classList.remove('k-choc'); void el.offsetWidth; el.classList.add('k-choc'); el.addEventListener('animationend', () => el.classList.remove('k-choc'), { once: true }); };
  // coup de tampon à la place d'un élément : KIT.tamponne(bouton, 'Livrée')
  KIT.tamponne = (el, texte) => { const t = cree('<p class="k-tampon is-frappe" role="status"></p>'); t.textContent = texte; (el.closest('.k-brulure') || el).replaceWith(t); return t; };
  // appui long : le bouton (.k-btn--maintien) se charge tant que le doigt reste posé. KIT.maintien(bouton, { duree: 2000, fini })
  KIT.maintien = (b, o = {}) => {
    let t0 = 0, id = 0; const D = o.duree || 2000, met = (v) => b.style.setProperty('--v', Math.round(v * 60) / 60);
    const pas = (t) => { const v = Math.min(1, (t - t0) / D); met(v); if (v < 1) { id = requestAnimationFrame(pas); return; } id = 0; KIT.etincelles(b, { n: 24 }); met(0); b.classList.remove('is-bas'); if (o.fini) o.fini(); };
    const part = () => { if (id || b.disabled) return; t0 = performance.now(); b.classList.add('is-bas'); id = requestAnimationFrame(pas); }, arrete = () => { if (!id) return; cancelAnimationFrame(id); id = 0; met(0); b.classList.remove('is-bas'); };
    b.addEventListener('pointerdown', part); for (const e of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) b.addEventListener(e, arrete); b.addEventListener('contextmenu', (e) => e.preventDefault());
    b.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); part(); } }); b.addEventListener('keyup', arrete);
  };
  // braises d'ambiance : <div class="k-braises" data-n="8"></div>
  KIT.braises = (r) => r.querySelectorAll('.k-braises:empty').forEach((b) => { const n = +b.dataset.n || 8, h = +b.dataset.h || 90; for (let i = 0; i < n; i++) { const e = doc.createElement('i'), k = bruit(i * 3.7, 1, 5), q = bruit(i * 5.3, 2, 9); e.style.cssText = `--x:${Math.round(k * 100)}%;--d:${(2.4 + q * 3).toFixed(1)}s;--r:-${(q * 5).toFixed(1)}s;--h:-${Math.round(h * (0.5 + k * 0.5))}px;--dx:${Math.round((q - 0.5) * 40)}px;--c:${['#ffcd55', '#ff9c2e', '#f56a1c'][i % 3]}`; b.append(e); } });
  // avis : lanière de cuir qui tombe du haut
  KIT.avis = (texte, o = {}) => { const h = hoteDe(o.hote); let p = h.querySelector(':scope > .k-avis-pile'); if (!p) { p = cree('<div class="k-avis-pile" role="status" aria-live="polite"></div>'); h.append(p); } const a = cree(`<div class="k-avis">${o.icoHtml || KIT.ico(o.icone || 'p-info')}<span></span></div>`); if (o.texteHtml) a.lastElementChild.innerHTML = o.texteHtml; else a.lastElementChild.textContent = texte; p.append(a); while (p.children.length > 3) p.firstElementChild.remove(); if (o.duree !== 0) setTimeout(() => { a.classList.add('sort'); setTimeout(() => a.remove(), 170); }, o.duree || 2600); return a; };
  // ce qui est derrière une fenêtre ne répond plus (ni doigt, ni clavier, ni lecteur d'écran) jusqu'à sa fermeture
  const gele = (h, sauf) => { const L = [...h.children].filter((e) => !sauf.includes(e) && !e.inert && !e.classList.contains('k-avis-pile')); L.forEach((e) => { e.inert = true; }); return () => L.forEach((e) => { e.inert = false; }); };
  // ce qui se ferme sort en 200 ms : le tiroir redescend, la fenêtre froide se referme en fente (voir .sort dans kit.css)
  const sort = (...L) => L.forEach((e) => { if (calme()) { e.remove(); return; } e.inert = true; e.classList.add('sort'); setTimeout(() => e.remove(), 200); });
  // tiroir : KIT.tiroir(html, { titre, pied, fermeture }) → { el, ferme }
  KIT.tiroir = (html, o = {}) => {
    const h = hoteDe(o.hote), v = cree('<div class="k-voile"></div>'), t = cree(`<section class="k-tiroir" role="dialog" aria-modal="true" tabindex="-1"><div class="k-tiroir__corps">${html}</div>${o.pied ? `<div class="k-tiroir__pied">${o.pied}</div>` : ''}</section>`), avant = doc.activeElement; t.setAttribute('aria-label', o.titre || 'Détails'); h.append(v, t); const degele = gele(h, [v, t]);
    let y0 = null, dy = 0, clos = false; const echap = (e) => { if (e.key === 'Escape' && !t.inert) ferme(); };
    const ferme = () => { if (clos) return; clos = true; doc.removeEventListener('keydown', echap); degele(); t.style.animation = ''; sort(v, t); if (avant && avant.isConnected && avant.focus) avant.focus({ preventScroll: true }); if (o.fermeture) o.fermeture(); };
    doc.addEventListener('keydown', echap); v.addEventListener('click', ferme); t.addEventListener('click', (e) => { if (e.target.closest('[data-ferme]')) ferme(); }); t.focus({ preventScroll: true });
    // on le tire vers le bas par sa poignée ; la prise a son touch-action, sinon le navigateur garderait le geste pour lui
    const prise = cree('<i class="k-tiroir__prise" aria-hidden="true"></i>'), lache = (e) => { if (y0 == null) return; const d = dy; y0 = null; dy = 0; t.style.transition = ''; if (e.type === 'pointerup' && d > 72) ferme(); else t.style.transform = ''; }; t.append(prise);
    prise.addEventListener('pointerdown', (e) => { y0 = e.clientY; t.style.animation = t.style.transition = 'none'; prise.setPointerCapture(e.pointerId); }); prise.addEventListener('pointermove', (e) => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); t.style.transform = `translateY(${Math.round(dy / 2) * 2}px)`; }); prise.addEventListener('pointerup', lache); prise.addEventListener('pointercancel', lache);
    return { el: t, ferme };
  };
  const modale = (html, o) => {
    const h = hoteDe(o.hote), v = cree('<div class="k-voile k-voile--haut"></div>'), m = cree(`<div class="k-modale${o.froide ? ' k-modale--froide' : ''}">${html}</div>`), avant = doc.activeElement; h.append(v, m); const c = m.firstElementChild, degele = gele(h, [v, m]);
    const echap = (e) => { if (e.key === 'Escape' && o.echap) { e.stopImmediatePropagation(); o.echap(); } }; doc.addEventListener('keydown', echap, true);
    c.setAttribute('role', o.role || 'dialog'); c.setAttribute('aria-modal', 'true'); c.tabIndex = -1; c.focus({ preventScroll: true });
    return { m, ferme: () => { doc.removeEventListener('keydown', echap, true); degele(); sort(v, m); if (avant && avant.isConnected && avant.focus) avant.focus({ preventScroll: true }); } };
  };
  // confirmation : await KIT.boite({ titre, texte, oui, non, danger }) → true / false
  KIT.boite = (o) => new Promise((r) => { const { m, ferme } = modale(`<div class="k-plaque k-boite"><h2 class="k-titre">${o.titre}</h2><p>${o.texte}</p><footer><button class="k-btn" data-r="">${`<span>${o.non || 'Annuler'}</span>`}</button><button class="k-btn ${o.danger ? 'k-btn--danger' : 'k-btn--chaud'}" data-r="1"><span>${o.oui || 'Oui'}</span></button></footer></div>`, { hote: o.hote, role: 'alertdialog', echap: () => { ferme(); r(false); } }); m.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b) { ferme(); r(!!b.dataset.r); } }); });
  // fenêtre SYSTÈME : await KIT.systeme({ message, objet, nom, sous, rarete, lignes: [[icone, libellé, valeur]], note, bouton })
  // le mot de la rareté (ou « fort ») prend sa couleur dans le message
  // (la grande lueur froide, 70 000 pixels, ne sert qu'ici : elle est dessinée à la première ouverture, puis gardée avec le reste)
  const refroidit = () => { if (KIT.url('piece-lueur-froide')) return; KIT.pose('piece-lueur-froide', lueurFroide()); if (!figee) conserve(feuille.textContent.replace(/^\/\*[^*]*\*\//, '') + `:root{--piece-lueur-froide:${enCSS(KIT.url('piece-lueur-froide'))}}`); };
  const image2 = (i) => (String(i)[0] === '<' ? i : KIT.ico(i)); // un nom d'icône du kit, ou déjà du HTML
  KIT.systeme = (o) => new Promise((r) => {
    refroidit();
    const { m, ferme } = modale(`<div class="k-holo k-pile"><div class="k-holo__tete">SYSTÈME</div><p class="k-holo__titre" data-message></p>${o.objet ? `<div class="k-holo__objet"><span class="k-rayons k-rayons--froids"></span>${image2(o.objet)}</div>` : ''}${o.nom ? `<div><h2 class="k-holo__nom r-${o.rarete || 0}">${o.nom}</h2><p>${o.sous || ''}</p></div>` : ''}${o.lignes ? `<ul class="k-holo__lignes">${o.lignes.map(([i, l, v]) => `<li>${image2(i)}<span>${l}</span><b>${v}</b></li>`).join('')}</ul>` : ''}${o.note ? `<p class="k-holo__note">${o.note}</p>` : ''}<button class="k-btn k-btn--holo k-btn--large"><span>${o.bouton || 'Accepter'}</span></button></div>`, { hote: o.hote, role: 'alertdialog', froide: 1 });
    KIT.tape(m.querySelector('[data-message]'), { texte: o.message, vitesse: 34, delai: 620, fort: o.fort || (['normal', 'rare', 'épique', 'unique', 'légendaire', 'mythique'])[o.rarete], teinte: 'r-' + (o.rarete || 0) }); m.querySelector('.k-btn').addEventListener('click', () => { ferme(); r(); });
  });
  // retour de jeu : await KIT.absence({ duree: '4 h 12 min', gains: [[icone, libellé, détail, valeur]] })
  KIT.absence = (o) => new Promise((r) => { const { m, ferme } = modale(`<div class="k-papier k-registre"><h2>${o.titre || 'Pendant ton absence'}</h2><p class="k-tampon">${o.duree}</p><ul>${o.gains.map(([i, l, d, v]) => `<li>${image2(i)}<span>${l}${d ? `<small>${d}</small>` : ''}</span><b>${v}</b></li>`).join('')}</ul><div class="k-brulure"><button class="k-btn k-btn--chaud k-btn--forge k-btn--large"><span>${o.bouton || 'Encaisser'}</span></button></div></div>`, { hote: o.hote }); m.querySelector('.k-btn').addEventListener('click', (e) => { KIT.etincelles(e.currentTarget, { n: 26 }); setTimeout(() => { ferme(); r(); }, calme() ? 0 : 240); }, { once: true }); });
  // ombre au bas d'un panneau quand il reste du contenu dessous
  KIT.defile = (p) => {
    if (p.kSuite) { p.kSuite(); return; } const maj = p.kSuite = () => p.toggleAttribute('data-suite', p.scrollHeight - p.scrollTop - p.clientHeight > 12); p.addEventListener('scroll', maj, { passive: true });
    if (root.ResizeObserver) { const o = new ResizeObserver(maj), suit = (L) => L.forEach((e) => { if (e.nodeType === 1) o.observe(e); }); suit([p, ...p.children]); if (root.MutationObserver) new MutationObserver((M) => { M.forEach((m) => suit([...m.addedNodes])); maj(); }).observe(p, { childList: true }); } maj();
  };
  // branchement par défaut : onglets, choix exclusifs, interrupteurs, glissières, gerbe du bouton chaud
  KIT.brancher = (r) => {
    KIT.braises(r); r.querySelectorAll('.k-panneau').forEach(KIT.defile); r.querySelectorAll('.k-glisse').forEach((g) => { if (g.kPret) return; g.kPret = true; const e = g.querySelector('input'), maj = () => g.style.setProperty('--v', (e.value - e.min) / (e.max - e.min || 1)); e.addEventListener('input', maj); maj(); });
    if (r.kBranche) return; r.kBranche = true;
    r.addEventListener('click', (e) => { const t = e.target.closest('button'); if (!t || t.disabled) return; const signale = (d) => t.dispatchEvent(new CustomEvent('k-change', { bubbles: true, detail: d }));
      if (t.matches('.k-onglet')) { t.parentElement.querySelectorAll('.k-onglet').forEach((o) => o.setAttribute('aria-selected', o === t)); signale({ onglet: t }); } const g = t.closest('[data-choix]'); if (g && t.hasAttribute('aria-pressed')) { g.querySelectorAll('[aria-pressed]').forEach((o) => o.setAttribute('aria-pressed', o === t)); signale({ choix: t }); }
      if (t.matches('.k-bascule')) { const v = t.getAttribute('aria-checked') !== 'true'; t.setAttribute('aria-checked', v); const s = t.querySelector('small'); if (s) s.textContent = v ? s.dataset.oui || 'oui' : s.dataset.non || 'non'; signale({ coche: v }); } });
    r.addEventListener('pointerdown', (e) => { const b = e.target.closest('.k-btn--chaud, .k-technique.is-pret'); if (b && !b.disabled) KIT.etincelles(b); });
  };
  KIT._ = { R, EMAIL, METAUX, RARETES, Toile, rgb, mix, borne, hasard, bruit, bruitP, trame, hexa, pose, VARS, acier, bois, parchemin, cuir, lueur, cadrePlaque, cadreCreux, cadreLaiton, bouton, LB, barre, languette, jeton, cadreParchemin, caseObjet, plaqueNom, cadreHolo, boutonHolo, pastille, jaugeCadre, brasier, rivet, clou, BR, dessins, OBJETS };
})(typeof window !== 'undefined' ? window : globalThis);
