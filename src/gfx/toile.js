/* toile.js : le canevas basse résolution, l'échelle entière, la couche « personnages » en logiciel, les halos. */
(function (root) {
  'use strict';
  const RIG = root.RIG, { clamp } = RIG;

  function toCanvas(s) { // Surf ou flatten() → canevas
    const c = document.createElement('canvas'); c.width = s.w; c.height = s.h; c.wrap = s.wrap;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(s.px.buffer, s.px.byteOffset, s.px.length * 4), s.w, s.h), 0, 0); return c;
  }
  RIG.calme = null; // réglage du joueur ; null : on suit celui du téléphone
  const DOUX = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null, reduced = () => (RIG.calme != null ? RIG.calme : !!(DOUX && DOUX.matches)); // demandé à chaque image : la question n'est posée qu'une fois

  class Stage {
    constructor(el) { this.el = el; this.cv = document.createElement('canvas'); this.cv.setAttribute('aria-hidden', 'true'); this.cv.className = 'px'; el.prepend(this.cv); this.lay = document.createElement('canvas'); }
    /* un pixel de scène = 2 px CSS (davantage sur un grand écran : la scène montre toujours 150 à 240 pixels de large), arrondi à un nombre entier de pixels physiques : toujours net et carré.
       h : hauteur voulue en px CSS ; le canevas est posé sur le bas du cadre. fin : une scène au trait fin (SCENES.x.fin) garde des pixels de 2 px même sur un grand écran. */
    mesure(h, fin = this.fin, large = this.el.clientWidth || 390) { const dpr = root.devicePixelRatio || 1, l = large * dpr, f = fin && large >= 700, k = Math.max(1, Math.round(2 * dpr), Math.ceil(l / (f ? 960 : 240))); return { dpr, k, W: clamp(Math.ceil(l / k), 150, f ? 960 : 260), H: clamp(Math.ceil((h || this.el.clientHeight || 300) * dpr / k), 60, f ? 640 : 470) }; }
    fit(h) {
      const { dpr, k, W, H } = this.mesure(h);
      if (W === this.W && H === this.H && k === this.k) return false;
      this.W = W; this.H = H; this.k = k; this.u = k / dpr; for (const c of [this.cv, this.lay]) { c.width = W; c.height = H; }
      this.cv.style.width = W * this.u + 'px'; this.cv.style.height = H * this.u + 'px';
      this.ctx = this.cv.getContext('2d', { alpha: false }); this.lx = this.lay.getContext('2d'); this.ctx.imageSmoothingEnabled = false;
      this.img = this.lx.createImageData(W, H); this.px = new Uint32Array(this.img.data.buffer); return true;
    }
    clear() { this.px.fill(0); }
    flush(x = 0, y = 0) { this.lx.putImageData(this.img, 0, 0); this.ctx.drawImage(this.lay, x, y); }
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

  Object.assign(RIG, { Stage, toCanvas, glow, reduced, waiting, veil });
})(window);
