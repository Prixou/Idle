/* crayon.js : le moteur de dessin. On sculpte des formes dans un petit tampon, chaque pixel garde
   matière + ton + normale ; la couleur n'est choisie qu'à la fin, sur une rampe peinte à la main.
   Aucun accès au DOM ici : le même code tourne dans Node (aperçus) et dans la page. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG || (root.RIG = {});

  /* ---------- petites maths ---------- */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function rng(seed) { // mulberry32 : mêmes dessins à chaque lancement
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0; let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const HASH = new Float32Array(65536);
  { const r = rng(9176); for (let i = 0; i < 65536; i++) HASH[i] = r(); }
  const hash2 = (x, y) => HASH[(((x | 0) * 73 + (y | 0) * 1931) ^ ((x | 0) << 7)) & 65535];
  function noise(x, y) { // bruit de valeur lissé, 0..1
    const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi;
    const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), a), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), a), b);
  }
  const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 9, y * 2.1 + 5) * .3 + noise(x * 4.3 + 21, y * 4.3 + 13) * .15;

  /* ---------- matières : une rampe choisie à la main du plus sombre au plus clair ---------- */
  const hex = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const MATS = [null], BY = {};
  // profil « métal » : reflet blanc net, bande sombre au milieu, lumière rebondie en bas
  const METAL = [[-1, .34], [-.62, .30], [-.36, .10], [-.05, .17], [.22, .34], [.48, .46], [.66, .60], [.82, .80], [.93, 1]];
  const SOFTMETAL = [[-1, .28], [-.5, .14], [0, .22], [.35, .42], [.62, .60], [.84, .80], [.96, 1]];
  function mat(name, line, ramp, o) {
    const m = Object.assign({ amb: .2, dif: .76, wrap: .2, spec: 0, pow: 14, curve: null, emit: false }, o);
    if (BY[name]) throw new Error('matière déjà définie : ' + name); if (MATS.length > 255) throw new Error('255 matières au plus');
    m.name = name; m.id = MATS.length; m.n = ramp.length; m.ramp = ramp.map(hex);
    m.line = hex(line);
    m.lit = m.line.map((v, i) => lerp(v, m.ramp[Math.min(1, m.n - 1)][i], .55));
    MATS.push(m); BY[name] = m; return m;
  }
  function curveAt(c, v) {
    if (v <= c[0][0]) return c[0][1];
    for (let i = 1; i < c.length; i++) if (v <= c[i][0]) return lerp(c[i - 1][1], c[i][1], (v - c[i - 1][0]) / (c[i][0] - c[i - 1][0]));
    return c[c.length - 1][1];
  }

  /* ---------- transformations (os) ---------- */
  const xf = (x = 0, y = 0, ang = 0, sx = 1, sy = sx) => { const c = Math.cos(ang), s = Math.sin(ang); return [c * sx, s * sx, -s * sy, c * sy, x, y]; };
  const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
    A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
  const ap = (T, x, y) => [T[0] * x + T[2] * y + T[4], T[1] * x + T[3] * y + T[5]];
  const scaleOf = (T) => Math.sqrt(Math.abs(T[0] * T[3] - T[1] * T[2]));

  /* cinématique inverse à deux os : renvoie le coude/genou. bend = +1 ou -1 */
  function ik(ax, ay, bx, by, l1, l2, bend) {
    let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1e-3;
    const m = (l1 + l2) * .999; if (d > m) { bx = ax + dx / d * m; by = ay + dy / d * m; dx = bx - ax; dy = by - ay; d = m; }
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    return { x: ax + dx / d * a - dy / d * h * bend, y: ay + dy / d * a + dx / d * h * bend, ex: bx, ey: by };
  }
  /* chaîne souple (écharpe, queue, crinière) : angle de départ, courbure, onde */
  function chain(x, y, ang, len, n, bend, amp, phase, k) {
    const pts = [[x, y, ang]], step = len / n;
    for (let i = 1; i <= n; i++) {
      const u = i / n, a = ang + bend * u + amp * Math.sin(phase - k * u) * (.25 + .75 * u);
      x += Math.cos(a) * step; y += Math.sin(a) * step; pts.push([x, y, a]);
    }
    return pts;
  }
  /* courbe de Catmull-Rom → polygone lisse */
  function spline(p, closed, div = 5) {
    const out = [], n = p.length, g = (i) => (closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
      for (let j = 0; j < div; j++) {
        const t = j / div, t2 = t * t, t3 = t2 * t;
        out.push([.5 * (2 * b[0] + (c[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * t3),
          .5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * t3)]);
      }
    }
    if (!closed) out.push(p[n - 1].slice(0, 2));
    return out;
  }

  /* ---------- drapeaux par pixel ---------- */
  const DETAIL = 1, EMIT = 2, LINE = 4, LIT = 8, RIM = 16, NOLINE = 32;

  /* ---------- Pen : la surface de sculpture ---------- */
  class Pen {
    constructor(w, h, ox = w >> 1, oy = h - 4) {
      const n = w * h; this.w = w; this.h = h; this.ox = ox; this.oy = oy;
      this.mat = new Uint8Array(n); this.tone = new Float32Array(n);
      this.nx = new Float32Array(n); this.ny = new Float32Array(n);
      this.ord = new Uint16Array(n); this.flag = new Uint8Array(n);
      this.S = new Float32Array(n); this.X = new Float32Array(n); this.Y = new Float32Array(n);
      this.gen = new Uint32Array(n); this.g = 0; this.U = new Float32Array(n); this.V = new Float32Array(n); this.fin = false; this.gs = 1; // fin, gs (finesse du grain) : voir crayon-fin.js
      this.mark = new Uint32Array(n);
      this.order = 0; this.light(-.45, -.7, .55); this.home(); this.begin();
    }
    clear() { this.mat.fill(0); this.flag.fill(0); this.ord.fill(0); this.order = 0; this.home(); this.begin(); return this; }
    light(x, y, z) { const d = Math.hypot(x, y, z); this.L = [x / d, y / d, z / d]; const h = Math.hypot(x / d, y / d, z / d + 1); this.H = [x / d / h, y / d / h, (z / d + 1) / h]; return this; }
    home() { this.T = [1, 0, 0, 1, this.ox, this.oy]; this.B = this.T; return this; }
    base(T) { this.B = mul([1, 0, 0, 1, this.ox, this.oy], T); this.T = this.B; return this; } // repère du personnage
    use(T) { this.T = T ? mul(this.B, T) : this.B; return this; }                              // repère d'un os
    echelle() { return scaleOf(this.T); }                                                       // grossissement en cours : 1 dans la main, 3 en gros plan
    begin(k = 0) { this.k = k; this.g++; this.x0 = 1e9; this.y0 = 1e9; this.x1 = -1; this.y1 = -1; return this; }

    _box(x0, y0, x1, y1) {
      const m = this.k + 1;
      const a = Math.max(0, Math.floor(x0 - m)), b = Math.max(0, Math.floor(y0 - m)), c = Math.min(this.w - 1, Math.ceil(x1 + m)), d = Math.min(this.h - 1, Math.ceil(y1 + m));
      if (a < this.x0) this.x0 = a; if (b < this.y0) this.y0 = b; if (c > this.x1) this.x1 = c; if (d > this.y1) this.y1 = d;
      return [a, b, c, d];
    }
    _put(i, s, nx, ny) {
      if (this.gen[i] !== this.g) { this.gen[i] = this.g; this.S[i] = s; this.X[i] = nx; this.Y[i] = ny; return; }
      const a = this.S[i], k = this.k;
      if (k <= 0) { if (s > a) { this.S[i] = s; this.X[i] = nx; this.Y[i] = ny; } return; }
      let h = .5 + .5 * (s - a) / k; h = h < 0 ? 0 : h > 1 ? 1 : h;
      this.S[i] = a + (s - a) * h + k * h * (1 - h); this.X[i] += (nx - this.X[i]) * h; this.Y[i] += (ny - this.Y[i]) * h;
    }
    /* ellipse gonflée */
    ball(cx, cy, rx, ry = rx, rot = 0) {
      const T = this.T, p = ap(T, cx, cy), s = scaleOf(T); rx *= s; ry *= s;
      const a = rot * (T[0] * T[3] - T[1] * T[2] < 0 ? -1 : 1) + Math.atan2(T[1], T[0]), c = Math.cos(a), q = Math.sin(a), r = Math.max(rx, ry), mn = Math.min(rx, ry);
      const [x0, y0, x1, y1] = this._box(p[0] - r, p[1] - r, p[0] + r, p[1] + r);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const dx = x + .5 - p[0], dy = y + .5 - p[1], u = (dx * c + dy * q) / rx, v = (-dx * q + dy * c) / ry, d = Math.hypot(u, v);
        const sd = (1 - d) * mn; if (sd < -this.k - .01) continue;
        const f = d > 1 ? 1 / d : 1;
        this._put(y * this.w + x, sd, (u * c - v * q) * f, (u * q + v * c) * f); if (this.fin) { this.U[y * this.w + x] = u * rx / s + cx; this.V[y * this.w + x] = v * ry / s + cy; }
      }
      return this;
    }
    /* membre effilé (capsule à deux rayons) ; flat < 1 aplatit le volume */
    limb(ax, ay, ra, bx, by, rb, flat = 1) {
      const T = this.T, a = ap(T, ax, ay), b = ap(T, bx, by), s = scaleOf(T); ra *= s; rb *= s;
      const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-6, r = Math.max(ra, rb);
      const [x0, y0, x1, y1] = this._box(Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - r, Math.max(a[0], b[0]) + r, Math.max(a[1], b[1]) + r);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + .5 - a[0], py = y + .5 - a[1]; let t = (px * dx + py * dy) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const qx = px - dx * t, qy = py - dy * t, d = Math.hypot(qx, qy), R = ra + (rb - ra) * t, sd = R - d;
        if (sd < -this.k - .01) continue;
        const f = (d > R ? 1 / d : 1 / R) * flat;
        this._put(y * this.w + x, sd, qx * f, qy * f); if (this.fin) { const L = Math.sqrt(L2); this.U[y * this.w + x] = t * L / s; this.V[y * this.w + x] = (-px * dy + py * dx) / L / s; }
      }
      return this;
    }
    /* polygone biseauté. bevel : largeur du biseau (px) ; curve : bombé global ; flat : normale imposée */
    poly(pts, o = {}) {
      const T = this.T, n = pts.length, P = new Float64Array(n * 2); let ax = 1e9, ay = 1e9, bx = -1e9, by = -1e9;
      for (let i = 0; i < n; i++) { const q = ap(T, pts[i][0], pts[i][1]); P[i * 2] = q[0]; P[i * 2 + 1] = q[1]; ax = Math.min(ax, q[0]); bx = Math.max(bx, q[0]); ay = Math.min(ay, q[1]); by = Math.max(by, q[1]); }
      const bev = (o.bevel == null ? 1.6 : o.bevel) * scaleOf(T), curve = o.curve || 0, cx = (ax + bx) / 2, cy = (ay + by) / 2, rx = (bx - ax) / 2 || 1, ry = (by - ay) / 2 || 1;
      const [x0, y0, x1, y1] = this._box(ax, ay, bx, by), k = this.k, sc = scaleOf(T);
      const det = T[0] * T[3] - T[1] * T[2] || 1e-6; // repère du dessin, pour le grain
      const fl = o.flat ? [(T[0] * o.flat[0] + T[2] * o.flat[1]) / sc, (T[1] * o.flat[0] + T[3] * o.flat[1]) / sc] : null; // la facette tourne avec l'os
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + .5, py = y + .5; let ins = false, best = 1e9, ex = 0, ey = 0;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const xi = P[i * 2], yi = P[i * 2 + 1], xj = P[j * 2], yj = P[j * 2 + 1];
          if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) ins = !ins;
          const ux = xj - xi, uy = yj - yi, L2 = ux * ux + uy * uy || 1e-6; let t = ((px - xi) * ux + (py - yi) * uy) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const wx = px - xi - ux * t, wy = py - yi - uy * t, d = wx * wx + wy * wy;
          if (d < best) { best = d; ex = wx; ey = wy; }
        }
        const d = Math.sqrt(best); if (!ins && d > k + .01) continue;
        let nx = 0, ny = 0;
        if (fl) { nx = fl[0]; ny = fl[1]; } else {
          if (d > 1e-4 && bev > 0) { const f = clamp(1 - d / bev, 0, 1) * (ins ? -1 : 1) / d; nx = ex * f * .92; ny = ey * f * .92; }
          if (curve) { nx += (px - cx) / rx * curve; ny += (py - cy) / ry * curve; }
          const q = Math.hypot(nx, ny); if (q > .985) { nx *= .985 / q; ny *= .985 / q; }
        }
        this._put(y * this.w + x, ins ? d : -d, nx, ny); if (this.fin) { const X = px - T[4], Y = py - T[5]; this.U[y * this.w + x] = (T[3] * X - T[2] * Y) / det; this.V[y * this.w + x] = (T[0] * Y - T[1] * X) / det; }
      }
      return this;
    }
    /* mèche (poil, cheveu, flamme) : racine, vecteur, largeur, courbure */
    lock(x, y, dx, dy, w, bend = 0, o) {
      const L = Math.hypot(dx, dy) || 1, px = -dy / L, py = dx / L, A = [], B = [], N = 5;
      for (let i = 0; i <= N; i++) {
        const t = i / N, half = w * .5 * (t < .3 ? .72 + t * .93 : Math.pow((1 - t) / .7, .8)), c = bend * Math.sin(t * Math.PI * .5) * t;
        const cx = x + dx * t + px * c, cy = y + dy * t + py * c;
        A.push([cx + px * half, cy + py * half]); B.unshift([cx - px * half, cy - py * half]);
      }
      return this.poly(A.concat(B), o || { bevel: w * .5 });
    }

    _in(i) { return this.gen[i] === this.g && this.S[i] > 0; }

    /* Pose la forme en cours dans le tampon.
       edge : 0 rien, 1 séparation douce, 2 trait plein sur ce qui est dessous
       shadow : [dx, dy, force] ombre portée sur ce qui est dessous
       bias : décalage de ton ; tex(x,y,nx,ny,s) : modulation ; only : ne peint que ces parties */
    commit(name, o = {}) {
      const m = BY[name]; if (!m) throw new Error('matière inconnue : ' + name);
      const { w, h, g } = this, gr = this.fin && o.grain !== false && !m.emit ? (o.grain ? RIG.GRAIN[o.grain] : RIG.grainDe(this, name)) : null, id = ++this.order, only = o.only, L = this.L, H = this.H;
      const x0 = Math.max(0, this.x0), y0 = Math.max(0, this.y0), x1 = Math.min(w - 1, this.x1), y1 = Math.min(h - 1, this.y1);
      const edge = only ? 0 : (o.edge == null ? 2 : o.edge), sh = only ? null : o.shadow, bias = o.bias || 0, tex = this.fin && o.tex && o.tex.gros ? null : o.tex, grad = o.grad, flag = (o.flag || 0) | (m.emit ? EMIT : 0);
      const SX = sh ? (this.fin ? Math.round(sh[0] * scaleOf(this.B) * .6) : sh[0]) : 0, SY = sh ? (this.fin ? Math.round(sh[1] * scaleOf(this.B) * .6) : sh[1]) : 0;
      const at = o.at ? ap(this.T, o.at[0], o.at[1]) : [0, 0];
      if (edge || sh) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = y * w + x; if (!this._in(i)) continue;
        if (edge) for (let q = 0; q < 4; q++) {
          const xx = x + (q === 0 ? 1 : q === 1 ? -1 : 0), yy = y + (q === 2 ? 1 : q === 3 ? -1 : 0);
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const j = yy * w + xx;
          if (!this.mat[j] || this._in(j) || (this.flag[j] & (DETAIL | EMIT))) continue;
          if (edge === 2) { this.flag[j] |= LINE; } else if (this.mark[j] !== g) { this.mark[j] = g; this.tone[j] -= .17; }
        }
        if (sh) {
          const xx = x + SX, yy = y + SY; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const j = yy * w + xx;
          if (this.mat[j] && !this._in(j) && this.mark[j] !== g && !(this.flag[j] & EMIT)) { this.mark[j] = g; this.tone[j] -= sh[2]; }
        }
      }
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = y * w + x; if (!this._in(i)) continue;
        if (only && (!this.mat[i] || (only !== true && only.indexOf(this.ord[i]) < 0))) continue;
        let nx = this.X[i], ny = this.Y[i];
        if (only && !o.relief) { nx = this.nx[i]; ny = this.ny[i]; }
        const nz = Math.sqrt(Math.max(.02, 1 - nx * nx - ny * ny)), ndl = nx * L[0] + ny * L[1] + nz * L[2];
        let t;
        if (m.emit) t = o.glow == null ? .8 : o.glow;
        else if (m.curve) t = curveAt(m.curve, ndl);
        else t = m.amb + m.dif * Math.max(0, (ndl + m.wrap) / (1 + m.wrap));
        if (m.spec) { const nh = nx * H[0] + ny * H[1] + nz * H[2]; if (nh > 0) t += m.spec * Math.pow(nh, m.pow); }
        t += bias; if (grad) t += grad[0] * (x - at[0]) + grad[1] * (y - at[1]);
        if (gr) t += gr(this.U[i] * this.gs, this.V[i] * this.gs) * (o.gk || 1);
        if (o.ton != null) t = o.ton; // ton imposé : un aplat
        if (tex) t += tex(x + .5 - at[0], y + .5 - at[1], nx, ny, this.S[i]);
        this.mat[i] = m.id; this.tone[i] = t; this.nx[i] = nx; this.ny[i] = ny; if (!only) this.ord[i] = id; this.flag[i] = flag;
      }
      return id;
    }
    /* assombrit / éclaircit ce qui est déjà posé, dans la forme en cours */
    shade(amt, only) {
      for (let y = Math.max(0, this.y0); y <= Math.min(this.h - 1, this.y1); y++) for (let x = Math.max(0, this.x0); x <= Math.min(this.w - 1, this.x1); x++) {
        const i = y * this.w + x; if (!this._in(i) || !this.mat[i] || (only && only.indexOf(this.ord[i]) < 0) || (this.flag[i] & (EMIT | DETAIL))) continue;
        this.tone[i] += amt;
      }
      return this;
    }

    /* ---- détails posés pixel par pixel ---- */
    dot(x, y, name, tone, o = {}) {
      const p = ap(this.T, x, y); return this._dot(Math.floor(p[0]), Math.floor(p[1]), name, tone, o);
    }
    _dot(xi, yi, name, tone, o = {}) {
      if (xi < 0 || yi < 0 || xi >= this.w || yi >= this.h) return this; const i = yi * this.w + xi;
      if (o.on && !this.mat[i]) return this;
      if (name === null) { if (this.mat[i]) this.tone[i] += tone; return this; }
      const m = BY[name], had = this.mat[i];
      this.mat[i] = m.id; this.tone[i] = tone; this.flag[i] = DETAIL | (m.emit || o.emit ? EMIT : 0) | (o.line ? LINE : 0);
      if (!had) { this.nx[i] = 0; this.ny[i] = 0; this.ord[i] = ++this.order; }
      return this;
    }
    /* trait de 1 px entre deux points du repère courant */
    line(ax, ay, bx, by, name, tone, o) {
      const a = ap(this.T, ax, ay), b = ap(this.T, bx, by);
      let x = Math.floor(a[0]), y = Math.floor(a[1]); const x1 = Math.floor(b[0]), y1 = Math.floor(b[1]);
      const dx = Math.abs(x1 - x), dy = -Math.abs(y1 - y), sx = x < x1 ? 1 : -1, sy = y < y1 ? 1 : -1; let e = dx + dy;
      for (let n = 0; n < 400; n++) { this._dot(x, y, name, tone, o); if (x === x1 && y === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x += sx; } if (e2 <= dx) { e += dx; y += sy; } }
      return this;
    }
    path(pts, name, tone, o) { for (let i = 1; i < pts.length; i++) this.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], name, tone, o); return this; }
    /* motif dessiné à la main : une lettre = [matière, ton, options] ; posé droit, jamais tourné */
    stamp(rows, x, y, key, o = {}) {
      const p = ap(this.T, x, y), X = Math.round(p[0]), Y = Math.round(p[1]), f = o.flip ? -1 : 1;
      for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) {
        const k = key[rows[r][c]]; if (k) this._dot(X + (f > 0 ? c : rows[r].length - 1 - c), Y + r, k[0], k[1], Object.assign({}, o, k[2]));
      }
      return this;
    }

    /* Contour sélectif, liseré de lune, nettoyage des pixels orphelins. */
    finish(o = {}) {
      const { w, h, mat: M, tone: T, flag: Fg } = this, L = this.L, n = w * h;
      if (o.clean !== false) { // un pixel isolé rejoint le groupe voisin
        const q = this.S; for (let i = 0; i < n; i++) q[i] = M[i] ? M[i] * 16 + ((Fg[i] & LINE) ? 15 : clamp(Math.floor(T[i] * MATS[M[i]].n), 0, 14)) : 0;
        for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
          const i = y * w + x; if (!M[i] || (Fg[i] & (DETAIL | EMIT | LINE))) continue; const c = q[i];
          if (q[i - 1] === c || q[i + 1] === c || q[i - w] === c || q[i + w] === c) continue;
          let best = -1, bn = 0;
          for (const j of [i - 1, i + 1, i - w, i + w]) { if (!M[j] || M[j] !== M[i] || (Fg[j] & (DETAIL | EMIT | LINE))) continue; let k = 0; for (const l of [i - 1, i + 1, i - w, i + w]) if (q[l] === q[j]) k++; if (k > bn) { bn = k; best = j; } }
          if (best >= 0) { T[i] = T[best]; }
        }
      }
      const rim = o.rim; // [dx, dy] : côté d'où vient le liseré
      if (rim) for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = y * w + x; if (!M[i] || (Fg[i] & (DETAIL | EMIT))) continue;
        const a = rim[0] ? !M[i + rim[0]] : false, b = rim[1] ? !M[i + rim[1] * w] : false;
        if ((a && this.nx[i] * rim[0] > -.35) || (b && this.ny[i] * rim[1] > -.35)) Fg[i] |= RIM;
      }
      if (o.outline === false) return this;
      const add = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; if (M[i]) continue; let j = -1, bo = -1, lx = 0, ly = 0;
        if (x > 0 && M[i - 1] && !(Fg[i - 1] & NOLINE) && this.ord[i - 1] > bo) { j = i - 1; bo = this.ord[j]; lx = 1; ly = 0; }
        if (x < w - 1 && M[i + 1] && !(Fg[i + 1] & NOLINE) && this.ord[i + 1] > bo) { j = i + 1; bo = this.ord[j]; lx = -1; ly = 0; }
        if (y > 0 && M[i - w] && !(Fg[i - w] & NOLINE) && this.ord[i - w] > bo) { j = i - w; bo = this.ord[j]; lx = 0; ly = 1; }
        if (y < h - 1 && M[i + w] && !(Fg[i + w] & NOLINE) && this.ord[i + w] > bo) { j = i + w; bo = this.ord[j]; lx = 0; ly = -1; }
        if (j >= 0) add.push(i, M[j], (lx * L[0] + ly * L[1]) > .35 ? LINE | LIT : LINE);
      }
      for (let q = 0; q < add.length; q += 3) { const i = add[q]; M[i] = add[q + 1]; Fg[i] = add[q + 2]; T[i] = 0; this.nx[i] = 0; this.ny[i] = 0; }
      return this;
    }

    /* Image figée et compacte, recadrée. ax, ay : point d'ancrage (origine du personnage). */
    frame(extra) {
      const { w, h, mat: M } = this; let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (M[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0) { x0 = y0 = 0; x1 = y1 = 0; }
      const W = x1 - x0 + 1, H = y1 - y0 + 1, n = W * H;
      const f = { w: W, h: H, ax: this.ox - x0, ay: this.oy - y0, fin: this.fin ? 1 : 0, sombre: 0, mat: new Uint8Array(n), tone: new Uint8Array(n), nx: new Int8Array(n), ny: new Int8Array(n), flag: new Uint8Array(n) };
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = (y + y0) * w + x + x0, j = y * W + x; f.mat[j] = M[i]; f.flag[j] = this.flag[i];
        f.tone[j] = clamp(Math.round(this.tone[i] * 200) + 20, 0, 255); f.nx[j] = this.nx[i] * 127; f.ny[j] = this.ny[i] * 127;
      }
      return Object.assign(f, extra);
    }
  }

  /* ---------- rendu : tampon matière → pixels, avec lumières dynamiques en paliers ---------- */
  /* o : flip, lights:[{x,y,z,r,c:[r,g,b],i}] en coordonnées de scène, amb (décalage de ton), tint:[r,g,b],
     rim:[r,g,b] + rimK, flash (0..1), flashC, dissolve (0..1), dissolveC, clipY, alphaBelow */
  const STEP = 6;
  /* Une image fine (f.F pixels fins par pixel de scène) va dans la couche fine de la scène (dst.hd, voir toile.js) ; ce qui était déjà
     peint dessous en gros pixels y passe d'abord, pour garder l'ordre. */
  function fondre(dst, W, H, x0, y0, x1, y1) { const F = dst.F, hd = dst.hd, L = W * F; x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(H, y1); for (let y = y0; y < y1; y++) for (let x = x0, i = y * W + x0; x < x1; x++, i++) { const c = dst[i]; if (!c) continue; dst[i] = 0; for (let b = 0, j = y * F * L + x * F; b < F; b++, j += L) for (let a = 0; a < F; a++) hd[j + a] = c; } }
  function draw(dst, W, H, f, px, py, o = {}) {
    const F = f.F || 1, S = 1 / F; if (F > 1) {
      if (!dst.hd) { if (!dst.libre) return; } else { if (dst.F !== F) return; const x = Math.round(px * F) - Math.max(f.ax, f.w - 1 - f.ax), y = Math.round(py * F) - f.ay; fondre(dst, W, H, Math.floor(x * S) - 1, Math.floor(y * S) - 1, Math.ceil((x + f.w * 2) * S) + 1, Math.ceil((y + f.h) * S) + 1); dst = dst.hd; dst.plein = true; }
      px *= F; py *= F; W *= F; H *= F; if (o.clipY != null) o = Object.assign({}, o, { clipY: o.clipY * F });
    }
    const flip = !!o.flip, X0 = Math.round(px) - (flip ? f.w - 1 - f.ax : f.ax), Y0 = Math.round(py) - f.ay, lights = o.lights || [], nl = lights.length;
    const PAL = f.pal ? RIG.palette(f.pal) : null; // une recrue apporte ses propres couleurs (recrues.js)
    const amb = o.amb || 0, tint = o.tint, rim = o.rim, rk = o.rimK == null ? .55 : o.rimK, fl = o.flash || 0, fc = o.flashC || [255, 255, 255], ds = o.dissolve || 0, dc = o.dissolveC || [255, 170, 60];
    const xa = Math.max(0, X0), xb = Math.min(W, X0 + f.w), ya = Math.max(0, Y0), yb = Math.min(o.clipY == null ? H : o.clipY, Y0 + f.h);
    for (let y = ya; y < yb; y++) {
      for (let x = xa; x < xb; x++) {
        const sx = flip ? f.w - 1 - (x - X0) : x - X0, i = (y - Y0) * f.w + sx, mi = f.mat[i]; if (!mi) continue;
        const m = (PAL && PAL[mi]) || MATS[mi], g = f.flag[i]; let r, gg, b, edge = false;
        if (ds > 0) { const q = hash2(sx * 3 + 7, (y - Y0) * 5 + 3) * .55 + (1 - (y - Y0) / f.h) * .45; if (q < ds * 1.12 - .04) continue; if (q < ds * 1.12 + .07) edge = true; }
        let t = (f.tone[i] - 20) / 200 + amb, lr = 0, lg = 0, lb = 0;
        if (nl && !(g & EMIT)) {
          let nx = f.nx[i] / 127; if (flip) nx = -nx; const ny = f.ny[i] / 127, nz = Math.sqrt(Math.max(.02, 1 - nx * nx - ny * ny));
          for (let q = 0; q < nl; q++) {
            const l = lights[q], dx = l.x - x * S, dy = l.y - y * S, dz = l.z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2), nd = (dx * nx + dy * ny + dz * nz) / d;
            if (nd <= -.15) continue; let k = l.i * (nd + .15) / 1.15 / (1 + d2 / (l.r * l.r)); k = Math.floor(k * STEP + .5) / STEP; if (k <= 0) continue;
            t += k * (l.gain == null ? .42 : l.gain); lr += k * l.c[0]; lg += k * l.c[1]; lb += k * l.c[2];
          }
        }
        if (g & LINE) { const c = f.sombre ? RIG.trait(m, g & LIT) : (g & LIT) ? m.lit : m.line; r = c[0]; gg = c[1]; b = c[2]; if (lr + lg + lb > 0) { r += lr * .16; gg += lg * .16; b += lb * .16; } }
        else {
          const R = f.sombre ? RIG.rampe(m) : m.ramp, N = R.length; let q = t <= 0 ? 0 : t >= .999 ? N - 1 : (t * N) | 0; const rm = rim && (g & RIM); if (rm && q < N - 1) q++;
          const c = R[q]; r = c[0]; gg = c[1]; b = c[2];
          if (rm) { r = 255 - (255 - r) * (255 - rim[0] * rk) / 255; gg = 255 - (255 - gg) * (255 - rim[1] * rk) / 255; b = 255 - (255 - b) * (255 - rim[2] * rk) / 255; }
          if (lr + lg + lb > 0) { r = r * (1 + lr / 600) + lr * .13; gg = gg * (1 + (lg - lr * .5) / 500) + lg * .10; b = b * (1 + (lb - lr) / 420) + lb * .08; }
        }
        if (tint && !(g & EMIT)) { r *= tint[0]; gg *= tint[1]; b *= tint[2]; }
        if (fl > 0) { r = lerp(r, fc[0], fl); gg = lerp(gg, fc[1], fl); b = lerp(b, fc[2], fl); }
        if (edge) { r = dc[0]; gg = dc[1]; b = dc[2]; }
        dst[y * W + x] = 0xff000000 | (b > 255 ? 255 : b < 0 ? 0 : b) << 16 | (gg > 255 ? 255 : gg < 0 ? 0 : gg) << 8 | (r > 255 ? 255 : r < 0 ? 0 : r);
      }
    }
  }
  /* version figée d'une image (icônes, planches, décors) → {w,h,px:Uint32Array,ax,ay} */
  function flatten(f, o) { const px = new Uint32Array(f.w * f.h), F = f.F; f.F = 1; draw(px, f.w, f.h, f, f.ax, f.ay, o); f.F = F; return { w: f.w, h: f.h, ax: f.ax, ay: f.ay, px }; }

  Object.assign(RIG, { scaleOf, clamp, lerp, smooth, rng, noise, fbm, hash2, hex, mat, MATS, BY, METAL, SOFTMETAL, xf, mul, ap, ik, chain, spline, Pen, draw, fondre, flatten,
    DETAIL, EMIT, LINE, LIT, RIM, NOLINE });
});
