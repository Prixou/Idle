/* toile.js : le canevas basse résolution, l'échelle entière, la couche « personnages » en logiciel, les halos. */
(function (root) {
  'use strict';
  const RIG = root.RIG, { clamp } = RIG;

  function toCanvas(s) { // Surf ou flatten() → canevas
    const c = document.createElement('canvas'); c.width = s.w; c.height = s.h; c.wrap = s.wrap;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(s.px.buffer, s.px.byteOffset, s.px.length * 4), s.w, s.h), 0, 0); if ((RIG.FIN || 1) > 1 && s.hd !== false) c.src = s; return c;
  }
  /* Les décors sont peints en gros pixels ; à côté de personnages fins ils feraient tache. On en tire une version fine : chaque gros pixel est
     partagé en F × F, et ses coins prennent la couleur des voisins quand un bord passe là (règle « Scale2x ») : aucune couleur nouvelle, aucun flou. */
  function double(p, w, h, tour) {
    const W = w * 2, r = new Uint32Array(W * h * 2); for (let y = 0; y < h; y++) { const m = y * w, u = (y ? y - 1 : y) * w, v = (y < h - 1 ? y + 1 : y) * w; for (let x = 0; x < w; x++) { const e = p[m + x], b = p[u + x], n = p[v + x], d = x ? p[m + x - 1] : tour ? p[m + w - 1] : e, f = x < w - 1 ? p[m + x + 1] : tour ? p[m] : e, i = (y * W + x) * 2, j = i + W; if (b !== n && d !== f) { r[i] = d === b ? d : e; r[i + 1] = b === f ? f : e; r[j] = d === n ? d : e; r[j + 1] = n === f ? f : e; } else r[i] = r[i + 1] = r[j] = r[j + 1] = e; } } return r;
  }
  function triple(p, w, h, tour) {
    const W = w * 3, r = new Uint32Array(W * h * 3), at = (x, y) => { y = y < 0 ? 0 : y >= h ? h - 1 : y; if (x < 0) x = tour ? w - 1 : 0; else if (x >= w) x = tour ? 0 : w - 1; return p[y * w + x]; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const e = p[y * w + x], b = at(x, y - 1), d = at(x - 1, y), f = at(x + 1, y), n = at(x, y + 1), i = (y * W + x) * 3, j = i + W, k = j + W; r.fill(e, i, i + 3); r.fill(e, j, j + 3); r.fill(e, k, k + 3); if (b === n || d === f) continue; const a = at(x - 1, y - 1), c = at(x + 1, y - 1), g = at(x - 1, y + 1), o = at(x + 1, y + 1); if (d === b) r[i] = d; if ((d === b && e !== c) || (b === f && e !== a)) r[i + 1] = b; if (b === f) r[i + 2] = f; if ((d === b && e !== g) || (d === n && e !== a)) r[j] = d; if ((b === f && e !== o) || (n === f && e !== c)) r[j + 2] = f; if (d === n) r[k] = d; if ((d === n && e !== o) || (n === f && e !== g)) r[k + 1] = n; if (n === f) r[k + 2] = f; } return r;
  }
  function affiner(c, F) { // le canevas fin d'un canevas, fait une fois
    if (c.fin && c.finF === F) return c.fin; let s = c.src; if (!s) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height); s = { w: c.width, h: c.height, px: new Uint32Array(d.data.buffer), wrap: c.wrap }; } c.src = null;
    const t = !!s.wrap, px = F === 3 ? triple(s.px, s.w, s.h, t) : F === 4 ? double(double(s.px, s.w, s.h, t), s.w * 2, s.h * 2, t) : double(s.px, s.w, s.h, t); c.fin = toCanvas({ w: s.w * F, h: s.h * F, px, hd: false }); c.finF = F; return c.fin;
  }
  RIG.calme = null; // réglage du joueur ; null : on suit celui du téléphone
  const DOUX = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null, reduced = () => (RIG.calme != null ? RIG.calme : !!(DOUX && DOUX.matches)); // demandé à chaque image : la question n'est posée qu'une fois

  /* la silhouette d'une image fine, ramenée aux pixels de scène : pour semer du feu, des cendres, une ombre portée… */
  function masque(f) {
    const F = f.F || 1; if (F === 1 || !f.w) return f; if (f.gros) return f.gros; const ax = Math.ceil(f.ax / F), ay = Math.ceil(f.ay / F), ox = ax * F - f.ax, oy = ay * F - f.ay, w = Math.ceil((f.w + ox) / F), h = Math.ceil((f.h + oy) / F), g = { w, h, ax, ay, mat: new Uint8Array(w * h), flag: new Uint8Array(w * h), meta: f.meta }, m = F >> 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x * F - ox + m, Y = y * F - oy + m; if (X < 0 || Y < 0 || X >= f.w || Y >= f.h) continue; const i = Y * f.w + X; g.mat[y * w + x] = f.mat[i]; g.flag[y * w + x] = f.flag[i]; } return (f.gros = g);
  }

  class Stage {
    constructor(el) { this.el = el; this.cv = document.createElement('canvas'); this.cv.setAttribute('aria-hidden', 'true'); this.cv.className = 'px'; el.prepend(this.cv); this.lay = document.createElement('canvas'); }
    /* un pixel de scène = 2 px CSS (davantage sur un grand écran : la scène montre toujours 150 à 240 pixels de large), arrondi à un nombre entier de pixels physiques : toujours net et carré.
       h : hauteur voulue en px CSS ; le canevas est posé sur le bas du cadre. */
    mesure(h) { const dpr = root.devicePixelRatio || 1, l = (this.el.clientWidth || 390) * dpr, k0 = Math.max(1, Math.round(2 * dpr), Math.ceil(l / 240)), k = k0 > 2 && k0 & 1 && l / (k0 + 1) >= 150 ? k0 + 1 : k0; const D = [2, 3, 4].filter((d) => k % d === 0), F = D.find((d) => k / d <= 2 * dpr) || D.pop() || 1; return { dpr, k, F, W: clamp(Math.ceil((this.el.clientWidth || 390) * dpr / k), 150, 260), H: clamp(Math.ceil((h || this.el.clientHeight || 300) * dpr / k), 60, 470) }; }
    fit(h) {
      const { dpr, k, W, H, F } = this.mesure(h);
      if (W === this.W && H === this.H && k === this.k && F === this.F) return false;
      this.W = W; this.H = H; this.k = k; this.F = RIG.FIN = F; this.u = k / dpr; this.cv.width = W * F; this.cv.height = H * F; this.lay.width = W; this.lay.height = H;
      this.cv.style.width = W * this.u + 'px'; this.cv.style.height = H * this.u + 'px';
      this.ctx = this.cv.getContext('2d', { alpha: false }); this.lx = this.lay.getContext('2d'); this.ctx.imageSmoothingEnabled = false;
      this.img = this.lx.createImageData(W, H); this.px = new Uint32Array(this.img.data.buffer);
      if (F > 1) { // la couche fine : mêmes coordonnées pour tout le monde (pixels de scène), F fois plus de pixels
        const { ctx } = this, dessine = CanvasRenderingContext2D.prototype.drawImage; this.fine = document.createElement('canvas'); this.fine.width = W * F; this.fine.height = H * F; this.fx = this.fine.getContext('2d'); this.imgF = this.fx.createImageData(W * F, H * F); this.px.hd = new Uint32Array(this.imgF.data.buffer); this.px.F = F; this.redresser();
        ctx.drawImage = function (c, a, b, w, h, x, y, l, m) { if (c.src || c.fin) { const q = affiner(c, F); if (x === undefined) dessine.call(ctx, q, a, b, w === undefined ? c.width : w, h === undefined ? c.height : h); else dessine.call(ctx, q, a * F, b * F, w * F, h * F, x, y, l, m); } else if (x !== undefined) dessine.call(ctx, c, a, b, w, h, x, y, l, m); else if (w !== undefined) dessine.call(ctx, c, a, b, w, h); else dessine.call(ctx, c, a, b); };
      }
      return true;
    }
    redresser() { const F = this.F || 1; this.ctx.setTransform(F, 0, 0, F, 0, 0); } // le repère normal de la scène
    clear() { this.px.fill(0); const h = this.px.hd; if (h && h.plein) { h.fill(0); h.plein = false; } }
    flush(x = 0, y = 0) { const { px, W, H, F } = this; if (px.hd && px.hd.plein) { RIG.fondre(px, W, H, 0, 0, W, H); this.fx.putImageData(this.imgF, 0, 0); this.ctx.drawImage(this.fine, x, y, W, H); } else { this.lx.putImageData(this.img, 0, 0); this.ctx.drawImage(this.lay, x, y); } }
    /* couche bouclée en x */
    tile(c, x, y) { const { ctx, W } = this, w = c.width; x = Math.round(x) % w; if (x > 0) x -= w; for (; x < W; x += w) if (x + w > 0) ctx.drawImage(c, x, Math.round(y)); }
    /* doigt (px CSS de la fenêtre) → pixel de scène */
    point(cx, cy) { const b = this.cv.getBoundingClientRect(); return [(cx - b.left) * this.W / b.width, (cy - b.top) * this.H / b.height]; }
  }

  /* halo additif en paliers (jamais un flou) */
  const GL = new Map();
  function glow(r, col, a = .5) {
    const k = r + col + a; let c = GL.get(k); if (c) return c; const n = r * 2 + 1, s = { w: n, h: n, px: new Uint32Array(n * n) }, [R, G, B] = RIG.hex(col);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - r, y - r) / (r + .5); if (d >= 1) continue; const q = Math.ceil((1 - d) * 4 + (RIG.bayer(x, y) - .5) * .5) / 4; if (q <= 0) continue; s.px[y * n + x] = ((Math.round(255 * a * q * q) << 24) | (B << 16) | (G << 8) | R) >>> 0; }
    c = toCanvas(s); if (GL.size > 200) GL.clear(); GL.set(k, c); return c;
  }

  /* pendant que l'arrière-plan peint : trois braises. Puis le décor sort du noir, par paliers */
  function waiting(ctx, W, H, t) { ctx.fillStyle = '#07060f'; ctx.fillRect(0, 0, W, H); for (let i = 0; i < 3; i++) { const k = Math.max(0, Math.sin(t * 5 - i * .9)); ctx.fillStyle = k > .7 ? '#ffc23c' : k > .3 ? '#ff7a24' : '#5a1426'; ctx.fillRect((W >> 1) - 9 + i * 8, H - 62 - Math.round(k * 2), 2, 2); } }
  function veil(ctx, W, H, a, col = '#07060f') { ctx.globalAlpha = Math.ceil(clamp(a, 0, 1) * 6) / 6; ctx.fillStyle = col; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }

  Object.assign(RIG, { masque, Stage, toCanvas, glow, reduced, waiting, veil });
})(window);
