/* surface.js : surface de peinture pour les décors (pixels RVBA, bouclée en x) et ses pinceaux. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { hex, rng, noise, fbm, clamp, lerp } = RIG;
  const C32 = {}; // '#rrggbb' → entier ABGR
  const c32 = (h, a = 255) => { if (typeof h === 'number') return h; const k = h + a; if (C32[k] != null) return C32[k]; const [r, g, b] = hex(h); return (C32[k] = ((a << 24) | (b << 16) | (g << 8) | r) >>> 0); };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + .5) / 16);
  const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

  class Surf {
    constructor(w, h, wrap = true) { this.w = w; this.h = h; this.wrap = wrap; this.px = new Uint32Array(w * h); }
    i(x, y) { x |= 0; y |= 0; if (y < 0 || y >= this.h) return -1; if (this.wrap) x = ((x % this.w) + this.w) % this.w; else if (x < 0 || x >= this.w) return -1; return y * this.w + x; }
    set(x, y, c) { const i = this.i(Math.floor(x), Math.floor(y)); if (i >= 0) this.px[i] = c32(c); return this; }
    get(x, y) { const i = this.i(Math.floor(x), Math.floor(y)); return i < 0 ? 0 : this.px[i]; }
    mixAt(x, y, c, a) { // mélange franc, pour halos et brumes en paliers
      const i = this.i(x, y); if (i < 0) return; const p = this.px[i], q = c32(c); if (!(p >>> 24)) { this.px[i] = (q & 0xffffff | ((a * 255) << 24)) >>> 0; return; }
      const r = lerp(p & 255, q & 255, a), g = lerp((p >> 8) & 255, (q >> 8) & 255, a), b = lerp((p >> 16) & 255, (q >> 16) & 255, a); this.px[i] = ((p & 0xff000000) | (b << 16) | (g << 8) | r) >>> 0;
    }
    rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
    line(x0, y0, x1, y1, c) { x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0; const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (let n = 0; n < 900; n++) { this.set(x0, y0, c); if (x0 === x1 && y0 === y1) break; const q = 2 * e; if (q >= dy) { e += dy; x0 += sx; } if (q <= dx) { e += dx; y0 += sy; } } return this; }
    disc(cx, cy, r, c) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r) this.set(x, y, c); return this; }
    blit(s, x0, y0, flip) { x0 = Math.round(x0); y0 = Math.round(y0); for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.px[y * s.w + (flip ? s.w - 1 - x : x)]; if (c >>> 24) this.set(x0 + x, y0 + y, c); } return this; }
    sprite(frame, x, y, o) { const f = RIG.flatten(frame, o); return this.blit(f, x - f.ax, y - f.ay); }
    /* dégradé vertical : bandes nettes, une rangée tramée entre deux couleurs */
    gradient(y0, y1, cols, dither = .5) {
      const n = cols.length; for (let y = y0; y < y1; y++) for (let x = 0; x < this.w; x++) { const t = (y - y0) / (y1 - y0) * n - .5, k = Math.floor(t), f = t - k; const up = f > .5 + (bayer(x, y) - .5) * dither ? 1 : 0; this.px[y * this.w + x] = c32(cols[clamp(k + up, 0, n - 1)]); } return this;
    }
  }

  /* feuillage : des dômes de feuilles qui se chevauchent. Le ton est décidé feuille par feuille (jamais pixel par
     pixel) : c'est ce qui donne des grappes nettes. pal : du plus sombre au plus clair ; (lx, ly) : vers la lumière */
  const LEAF = [['.aa.', 'aabb', '.bbc'], ['aa..', 'abb.', '.bbc'], ['..aa', '.aab', 'bbc.'], ['.a..', 'aab.', 'abbc', '.cc.'], ['.aa', 'abb', 'bc.']];
  const { hash2 } = RIG;
  function dome(s, r, cx, cy, rx, ry, pal, lx, ly, glo) {
    const N = pal.length, L = [], sd = (r() * 997) | 0; let row = 0;
    for (let y = -ry; y <= ry; y += 2, row++) for (let x = -rx + (row & 1) * 1.6; x <= rx; x += 3.2) { const u = x / rx, v = y / ry, d = u * u + v * v, h = hash2(x * 7 + sd, y * 5 + 3); if (d > 1.02 - h * .22) continue; L.push([x + (h - .5) * 1.6, y + (hash2(y * 3 + sd, x) - .5) * 1.2, u * lx + v * ly, d, h]); }
    L.sort((a, b) => a[2] - b[2]);
    for (const [x, y, q, d, h] of L) {
      const t = clamp(Math.floor((.36 + q * .42 + glo + (h - .5) * .16) * N), 0, N - 1), g = LEAF[(h * 53 | 0) % LEAF.length], f = ((h * 97) | 0) & 1, hi = pal[Math.min(N - 1, t + 1)], lo = pal[Math.max(0, t - 1)], X = Math.round(cx + x) - 2, Y = Math.round(cy + y) - 1;
      for (let j = 0; j < g.length; j++) for (let i = 0; i < g[j].length; i++) { const ch = g[j][f ? g[j].length - 1 - i : i]; if (ch !== '.') s.set(X + i, Y + j, ch === 'a' ? (q > -.1 ? hi : pal[t]) : ch === 'b' ? pal[t] : lo); }
    }
  }
  function foliage(s, r, cx, cy, rx, ry, pal, o = {}) {
    let lx = o.lx == null ? -.5 : o.lx, ly = o.ly == null ? -.8 : o.ly; const m = Math.hypot(lx, ly) || 1, bias = o.bias || 0; lx /= m; ly /= m;
    if (rx * ry < 40) { dome(s, r, cx, cy, Math.max(3, rx), Math.max(2.4, ry), pal, lx, ly, bias); return s; }
    const n = Math.max(3, Math.round(rx * ry / 24 * (o.sub || 1))), C = [];
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * .9, d = Math.sqrt((i % 3 + .6 + r() * .5) / 3.1) * .82; C.push([Math.cos(a) * d, Math.sin(a) * d, 4.4 + r() * 3.4]); }
    C.sort((a, b) => (a[0] * lx + a[1] * ly) - (b[0] * lx + b[1] * ly));
    for (const [u, v, q] of C) dome(s, r, cx + u * rx, cy + v * ry, Math.min(rx, q * 1.35), Math.min(ry, q * .92), pal, lx, ly, bias + (u * lx + v * ly) * .26);
    return s;
  }

  /* tronc avec écorce : bandes de lumière, stries, nœuds, empattement des racines */
  function trunk(s, r, x0, yTop, yBase, wT, wB, pal, o = {}) {
    const lean = o.lean || 0, lit = o.lit || -1, flare = o.flare == null ? 1 : o.flare, sd = r() * 100, H = yBase - yTop, n = pal.length, amp = o.wob == null ? 2 : o.wob, edge = [];
    for (let y = yTop; y < yBase; y++) {
      const t = (y - yTop) / H, k = Math.pow(Math.max(0, (t - .72) / .28), 2.4) * flare, half = lerp(wT, wB, Math.pow(t, 1.3)) / 2 * (1 + k * 1.3), c = x0 + lean * (1 - t) + (noise(sd, y * .045) - .5) * 2 * amp;
      const a = Math.round(c - half + (noise(sd + 7, y * .3) - .5) * 1.4), b = Math.round(c + half + (noise(sd + 9, y * .3) - .5) * 1.4); edge.push([a, b, y]);
      for (let x = a; x < b; x++) {
        const u = (x + .5 - c) / half, bark = noise(sd + u * (2.2 + half * .32) + noise(sd + 3, y * .07) * 1.6, y * .085), f2 = noise(sd + x * .9, y * .22);
        let v = .42 + u * lit * .36 + (bark - .5) * .62 + (f2 - .5) * .16; if (Math.abs(u) > .82 && u * lit < 0) v -= .16;
        s.set(x, y, pal[clamp(Math.floor(v * n), 0, n - 1)]);
      }
      if (o.rim) s.set(lit < 0 ? a : b - 1, y, noise(sd + 40, y * .2) > .3 ? o.rim : pal[n - 1]);
    }
    return edge;
  }
  /* branche récursive, terminée par des touffes de feuilles */
  function branch(s, r, x, y, a, len, w, pal, o = {}) {
    const n = Math.max(3, Math.round(len / 3)); let px = x, py = y;
    for (let i = 1; i <= n; i++) {
      a += (r() - .5) * .42 + (o.droop || 0); const nx = px + Math.cos(a) * len / n, ny = py + Math.sin(a) * len / n, ww = Math.max(.6, w * (1 - i / n * .75));
      const st = Math.ceil(len / n); for (let k = 0; k <= st; k++) { const cx = lerp(px, nx, k / st), cy = lerp(py, ny, k / st); for (let q = -ww; q <= ww; q += .5) { const X = cx - Math.sin(a) * q, Y = cy + Math.cos(a) * q; s.set(X, Y, pal[clamp(Math.floor((.5 - q / ww * .38 * (o.lit == null ? 1 : o.lit)) * pal.length), 0, pal.length - 1)]); } }
      if (w > 1 && i > 1 && r() < (o.fork == null ? .34 : o.fork)) branch(s, r, nx, ny, a + (r() < .5 ? -1 : 1) * (.5 + r() * .5), len * (.45 + r() * .25), w * .55, pal, o);
      px = nx; py = ny;
    }
    if (o.leaf) o.leaf(px, py, w); return [px, py];
  }
  /* brin d'herbe et touffes */
  function tuft(s, r, x, y, h, n, pal, sway = 0) {
    for (let i = 0; i < n; i++) { const hh = h * (.5 + r() * .6), a = (i / Math.max(1, n - 1) - .5) * 1.5 + (r() - .5) * .3 + sway, k = r(), c = pal[clamp(Math.floor(k * pal.length), 0, pal.length - 1)], tip = pal[clamp(Math.floor(k * pal.length) + 1, 0, pal.length - 1)]; let px = x + (i - n / 2) * .8; for (let j = 0; j < hh; j++) { const t = j / hh; s.set(px + a * t * t * h * .7, y - j, t > .6 ? tip : c); } }
  }

  Object.assign(RIG, { Surf, c32, bayer, foliage, trunk, branch, tuft });
});
