/* effets.js : particules, traînées de lame, impacts, chiffres de dégâts, butin. Tout en pixels francs. */
(function (root) {
  'use strict';
  const RIG = root.RIG, { c32, clamp, lerp } = RIG, TAU = Math.PI * 2;
  const rnd = (a = 1, b) => (b == null ? Math.random() * a : a + Math.random() * (b - a));

  /* ---- pixels directs ---- */
  function plot(px, W, H, x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c; }
  function line(px, W, H, x0, y0, x1, y1, c) { x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0; const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (let n = 0; n < 300; n++) { plot(px, W, H, x0, y0, c); if (x0 === x1 && y0 === y1) break; const q = 2 * e; if (q >= dy) { e += dy; x0 += sx; } if (q <= dx) { e += dx; y0 += sy; } } }
  function disc(px, W, H, cx, cy, r, c) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r) plot(px, W, H, x, y, c); }
  function fill(px, W, H, p, c) { // polygone plein, bords nets
    let y0 = 1e9, y1 = -1e9; for (const q of p) { if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; } y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(H - 1, Math.ceil(y1)); const X = [];
    for (let y = y0; y <= y1; y++) { const yy = y + .5; X.length = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > yy) !== (p[j][1] > yy)) X.push((p[j][0] - p[i][0]) * (yy - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]); X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.max(0, Math.ceil(X[i] - .5)); x <= Math.min(W - 1, Math.floor(X[i + 1] - .5)); x++) px[y * W + x] = c; }
  }

  /* ---- chiffres : une fonte grasse 6×9 dessinée à la main, agrandie en Scale2x pour les coups critiques ---- */
  const D = { 0: '.####. ###### ##..## ##..## ##..## ##..## ##..## ###### .####.', 1: '..##.. .###.. ####.. ..##.. ..##.. ..##.. ..##.. ###### ######', 2: '.####. ###### ##..## ....## ...##. ..##.. .##... ###### ######', 3: '.####. ###### ....## ..###. ..###. ....## ##..## ###### .####.', 4: '...### ..#### .##.## ##..## ###### ###### ....## ....## ....##', 5: '###### ###### ##.... #####. ###### ....## ##..## ###### .####.', 6: '.####. ###### ##.... #####. ###### ##..## ##..## ###### .####.', 7: '###### ###### ....## ...##. ...##. ..##.. ..##.. .##... .##...', 8: '.####. ###### ##..## .####. .####. ##..## ##..## ###### .####.', 9: '.####. ###### ##..## ##..## ###### .##### ....## ###### .####.', '!': '## ## ## ## ## ## .. ## ##', '-': '.... .... .... .... #### #### .... .... ....', '+': '...... ...... ..##.. ..##.. ###### ###### ..##.. ..##.. ......', ' ': '... ... ... ... ... ... ... ... ...' };
  const INK = { hit: ['#ffffff', '#ffffff', '#cfe4f4', '#1a1430'], crit: ['#fffbe0', '#ffd84a', '#ff8a2a', '#4a1010'], hurt: ['#ffd8c8', '#ff6a50', '#d02a3c', '#2a0612'], heal: ['#eaffd8', '#8cf08a', '#3aa86a', '#0a2a22'], gold: ['#fff8d0', '#ffd23c', '#c8861c', '#3a1a10'] };
  Object.assign(INK, { parfait: ['#ffffff', '#fff0a0', '#ffb02e', '#4a1808'], bien: ['#ffffff', '#d6ecff', '#7ab4ec', '#101a3c'], rate: ['#d8c8c8', '#a08a90', '#6a545e', '#1a1018'], systeme: ['#ffffff', '#bfeaff', '#4fb4ff', '#06183a'] });
  const NUM = new Map();
  /* un mot dans la police du jeu, seuillé pour rester en pixels francs. genre : une clé de INK ; corps : 14 (1 pixel par point) ou 28 */
  function mot(txt, genre = 'hit', corps = 14) {
    const k = corps + genre + txt; let s = NUM.get(k); if (s) return s; const c = document.createElement('canvas'); let x = c.getContext('2d', { willReadFrequently: true }); const f = corps + 'px "Jersey 10", monospace'; x.font = f; const w = Math.ceil(x.measureText(txt).width) + 2, h = Math.ceil(corps * 1.1);
    c.width = w; c.height = h; x = c.getContext('2d', { willReadFrequently: true }); x.font = f; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; x.fillText(txt, 1, Math.round(corps * .82)); const d = x.getImageData(0, 0, w, h).data, at = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 120;
    let y0 = 0, y1 = h - 1; const plein = (j) => { for (let i = 0; i < w; i++) if (at(i, j)) return true; return false; }; while (y0 < y1 && !plein(y0)) y0++; while (y1 > y0 && !plein(y1)) y1--; const H = y1 - y0 + 4, W = w + 2, px = new Uint32Array(W * H), I = INK[genre];
    for (let j = -1; j < H - 1; j++) for (let i = -1; i <= w; i++) { const n = (j + 1) * W + i + 1, y = j + y0; if (at(i, y)) px[n] = c32(j < (y1 - y0) * .3 ? I[0] : j < (y1 - y0) * .66 ? I[1] : I[2]); else if (at(i - 1, y) || at(i + 1, y) || at(i, y - 1) || at(i, y + 1) || at(i, y - 2) || at(i - 1, y - 1) || at(i + 1, y - 1)) px[n] = c32(I[3]); }
    s = { w: W, h: H, px }; if (!document.fonts || document.fonts.check(f)) { if (NUM.size > 240) NUM.clear(); NUM.set(k, s); } return s;
  }
  function number(txt, kind) { txt = '' + txt; for (const ch of txt) if (!D[ch]) return mot(txt, kind, kind === 'crit' ? 28 : 14);
    const k = kind + txt; let s = NUM.get(k); if (s) return s; let rows = Array(9).fill(''); [...txt].forEach((ch, i) => D[ch].split(' ').forEach((r, y) => { rows[y] += (i ? '.' : '') + r; }));
    let w = rows[0].length, h = 9, g = rows.map((r) => [...r].map((c) => (c === '#' ? 1 : 0)));
    if (kind === 'crit') { const G = (x, y) => (y < 0 || x < 0 || y >= h || x >= w ? 0 : g[y][x]), n = Array.from({ length: h * 2 }, () => new Array(w * 2).fill(0)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = G(x, y), a = G(x, y - 1), b = G(x + 1, y), c = G(x - 1, y), d = G(x, y + 1); n[y * 2][x * 2] = c === a && c !== d && a !== b ? a : p; n[y * 2][x * 2 + 1] = a === b && a !== c && b !== d ? b : p; n[y * 2 + 1][x * 2] = d === c && d !== b && c !== a ? c : p; n[y * 2 + 1][x * 2 + 1] = b === d && b !== a && d !== c ? d : p; } g = n; w *= 2; h *= 2; }
    const W = w + 2, H = h + 3, px = new Uint32Array(W * H), I = INK[kind], at = (x, y) => (y < 0 || x < 0 || y >= h || x >= w ? 0 : g[y][x]);
    for (let y = -1; y < h + 2; y++) for (let x = -1; x <= w; x++) { const i = (y + 1) * W + x + 1; if (at(x, y)) px[i] = c32(y < h * .3 ? I[0] : y < h * .68 ? I[1] : I[2]); else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) || at(x, y - 2) || at(x - 1, y - 1) || at(x + 1, y - 1)) px[i] = c32(I[3]); }
    s = { w: W, h: H, px }; if (NUM.size > 240) NUM.clear(); NUM.set(k, s); return s;
  }
  function blit(px, W, H, s, x, y, keep = 1) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const c = s.px[j * s.w + i]; if (c && (keep >= 1 || RIG.bayer(i, j) < keep)) plot(px, W, H, x + i, y + j, c); } }

  /* couleurs de lame par minerai : [cœur, clair, moyen, sombre] */
  const TRAIL = [['#fff4e0', '#ffc78c', '#e8803a', '#8f3f28'], ['#ffffff', '#d2ecff', '#7ab0ea', '#355a9a'], ['#ffffff', '#dceaff', '#8fb4f0', '#43599c'], ['#f4fff8', '#a8ffdc', '#36cfa8', '#14665f'], ['#fbeeff', '#d79cff', '#8d3ff0', '#3d1b86'], ['#ffffff', '#fff0a0', '#ffbe36', '#c2601c'],
    ['#ffffff', '#efe8ff', '#b4a2f4', '#5a4aa8'], ['#fff6e8', '#ffc494', '#f0502c', '#8a1420'], ['#f2feff', '#9cecff', '#2aa8d8', '#0c4a6a'], ['#ffffff', '#c8ffd8', '#6ad8c8', '#8a3ac0']];
  const FIRE = ['#ffffff', '#fff0a0', '#ffc23c', '#ff7a24', '#c4301e', '#5a1426'], EMBER = ['#ffe9a0', '#ffb040', '#ff6a24', '#b02a20', '#4a1024'];

  class FX {
    constructor() { this.p = []; this.n = []; this.t = 0; this.leafC = ['#2e6e60', '#184644']; }
    add(o) { if (this.p.length < 320) this.p.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, t: 0, life: .5, d: 0 }, o)); return o; }
    sparks(x, y, n, cols, o = {}) { const a0 = o.a == null ? -1.57 : o.a, sp = o.spread == null ? 3.14 : o.spread; for (let i = 0; i < n; i++) { const a = a0 + rnd(-sp, sp), v = rnd(o.v0 || 40, o.v1 || 150); this.add({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g == null ? 260 : o.g, d: 1.4, life: rnd(.18, o.life || .5), cols, floor: o.floor }); } }
    dust(x, y, n, cols, o = {}) { for (let i = 0; i < n; i++) this.add({ k: 'dust', x: x + rnd(-(o.w || 6), o.w || 6), y: y + rnd(-1, 1), vx: rnd(-26, 26) * (o.s || 1) + (o.vx || 0), vy: rnd(-16, -2) * (o.s || 1), d: 3, life: rnd(.3, .75), r: rnd(1.4, 3.2) * (o.r || 1), s: rnd(99), cols }); }
    ember(x, y, o) { this.add(Object.assign({ k: 'ember', x, y, vx: rnd(-8, 8), vy: rnd(-34, -12), life: rnd(.6, 1.5), s: rnd(TAU), cols: EMBER }, o)); }
    leaf(x, y, o) { this.add(Object.assign({ k: 'leaf', x, y, vx: rnd(-14, -4), vy: rnd(6, 13), life: 9, s: rnd(TAU), c: null }, o)); }
    star(x, y, r, cols, o) { this.add(Object.assign({ k: 'star', x, y, r, cols, life: .16, a: rnd(TAU) }, o)); }
    ring(x, y, r, cols, o) { this.add(Object.assign({ k: 'ring', x, y, r, cols, life: .5, sq: 1 }, o)); }
    num(x, y, txt, kind) { this.n.push({ x: x + rnd(-4, 4), y, txt, kind, t: 0 }); }              // chiffre qui saute et s'efface ; kind : hit, crit, hurt, heal, gold
    mot(x, y, txt, genre, corps = 14) { this.n.push({ x, y, s: mot(txt, genre, corps), t: 0 }); }    // mot court : PARFAIT, BIEN, RATÉ, PARÉ…
    loot(x, y, spr, o) { this.add(Object.assign({ k: 'loot', x, y, vx: rnd(-46, 40), vy: rnd(-130, -80), g: 330, life: 99, spr }, o)); }

    update(dt) {
      const P = this.p; this.t += dt; let w = 0;
      for (let i = 0; i < P.length; i++) {
        const q = P[i]; q.t += dt; if (q.wait > 0) { q.wait -= dt; q.t = 0; P[w++] = q; continue; }
        q.vy += q.g * dt; if (q.d) { const f = Math.exp(-q.d * dt); q.vx *= f; q.vy *= f; }
        if (q.k === 'ember') q.vx += Math.sin(q.s + q.t * 5) * 40 * dt; if (q.k === 'leaf') { q.vx = -9 + Math.sin(q.s + q.t * 2) * 13 + (q.gust || 0); q.vy = 9 + Math.cos(q.s + q.t * 2) * 7; }
        q.x += q.vx * dt; q.y += q.vy * dt;
        if (q.floor != null && q.y > q.floor && q.vy > 0) { q.y = q.floor; q.vy *= -.42; q.vx *= .6; }
        if (q.k === 'loot') { // tombe, rebondit, puis file vers Ilan
          if (q.to && q.t > q.delay) { const T = q.to(), u = Math.min(1, (q.t - q.delay) / .34); if (q.sx == null) { q.sx = q.x; q.sy = q.y; } const e = u * u; q.x = lerp(q.sx, T[0], e); q.y = lerp(q.sy, T[1], e) - Math.sin(u * 3.14) * 16; q.vx = q.vy = q.g = 0; if (u >= 1) { if (q.got) q.got(q); continue; } }
        }
        if (q.t < q.life) P[w++] = q;
      }
      P.length = w; const N = this.n; w = 0; for (const q of N) { q.t += dt; if (q.t < .95) N[w++] = q; } N.length = w;
    }

    /* dx, dy : décalage scène → canevas (secousse, écran plus haut ou plus court) */
    draw(px, W, H, dx = 0, dy = 0) {
      for (const q of this.p) {
        if (q.wait > 0) continue; const u = q.t / q.life, x = q.x + dx, y = q.y + dy, C = q.cols;
        if (q.k === 'spark') { const c = c32(C[Math.min(C.length - 1, (u * C.length) | 0)]); line(px, W, H, x, y, x - q.vx * .022, y - q.vy * .022, c); if (u < .35) plot(px, W, H, x, y, c32(C[0])); }
        else if (q.k === 'dust') this.puff(px, W, H, x, y, q.r * (.6 + 1.1 * Math.min(1, u * 2.4)), u, q.s, c32(C[0]), c32(C[1]));
        else if (q.k === 'ember') { if ((q.t * 14 + q.s) % 3 > .5) { const c = c32(C[Math.min(C.length - 1, (u * C.length) | 0)]); plot(px, W, H, x, y, c); if (q.big && u < .6) { plot(px, W, H, x + 1, y, c); plot(px, W, H, x, y + 1, c); } } }
        else if (q.k === 'leaf') { const f = ((q.t * 3 + q.s) | 0) & 3, M = this.leafC, c = c32(q.c || M[0]), d = c32(q.c2 || q.c || M[1]); plot(px, W, H, x, y, c); if (f === 0) { plot(px, W, H, x + 1, y, c); plot(px, W, H, x + 2, y + 1, d); } else if (f === 1) { plot(px, W, H, x + 1, y + 1, d); } else if (f === 2) { plot(px, W, H, x, y + 1, d); plot(px, W, H, x + 1, y, c); } else plot(px, W, H, x - 1, y + 1, d); }
        else if (q.k === 'loot') { const s = q.spr; blit(px, W, H, s, x - s.w / 2, y - s.h / 2); }
        else if (q.k === 'ring') { const r = q.r * (1 - (1 - u) ** 2), full = q.arc == null, sp = full ? Math.PI : q.arc, n = Math.ceil(r * sp * 2.4); for (let i = 0; i < n; i++) { const v = i / n * 2 - 1, a = (q.dir || 0) + v * sp, w = full ? 1 : Math.sqrt(1 - v * v), th = Math.max(1, q.r * (q.th || (full ? .12 : .055)) * (1 - u * .8) * w); if (RIG.noise(a * 7 + q.r, 3) < (u - .22) * .95 + (full ? 0 : (1 - w) * .3)) continue; for (let k = 0; k < th; k++) plot(px, W, H, x + Math.cos(a) * (r - k), y + Math.sin(a) * (r - k) * q.sq, c32(C[Math.min(C.length - 1, ((u * .75 + k / th * .45) * C.length) | 0)])); } }
      }
    }
    /* volute de poussière : bord grignoté, dessus clair, se dissout en grains */
    puff(px, W, H, x, y, r, u, s, c, d) { for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r * 1.3); i <= r * 1.3; i++) { const e = Math.hypot(i / 1.25, j) / (r + .01), n = RIG.noise(i * .55 + s, j * .55 + s * 3); if (e > .62 + n * .5 || RIG.hash2(i + (s | 0), j * 3 + 1) < (u - .35) * 1.6) continue; plot(px, W, H, x + i, y + j, j < -r * .1 + (n - .5) * r ? d : c); } }
    starAt(px, W, H, x, y, r, a, C, u) { // éclat d'impact : branches inégales, trois couleurs
      const E = C[3] || C[2], mk = (R, r0, n) => { const p = []; for (let i = 0; i < n * 2; i++) { const b = a + i / n * Math.PI, l = i & 1 ? r0 : R * (i % 4 ? .62 : 1); p.push([x + Math.cos(b) * l, y + Math.sin(b) * l * .86]); } return p; };
      fill(px, W, H, mk(r + 2, r * .3 + 2, 6), c32(E)); fill(px, W, H, mk(r, r * .3, 6), c32(C[2])); fill(px, W, H, mk(r * .76, r * .24, 6), c32(C[1])); fill(px, W, H, mk(r * .5, r * .2, 6), c32(C[0]));
    }
    numbers(px, W, H, dx = 0, dy = 0) {
      for (const q of this.n) { const s = q.s || number(q.txt, q.kind), u = q.t / .95, k = q.t < .12 ? q.t / .12 : 1, y = q.y + dy - 15 * (1 - (1 - Math.min(1, u * 1.7)) ** 3) + (k < 1 ? (1 - k) * 6 : 0); blit(px, W, H, s, clamp(q.x + dx - s.w / 2, 1, W - s.w - 1), y - s.h / 2, u > .74 ? 1 - (u - .74) / .26 : 1); }
    }
    /* traînée : croissant entre deux courbes échantillonnées sur le mouvement réel de la lame */
    trail(px, W, H, pts, tier) { // pts : [[bx,by,tx,ty], …] du plus ancien au plus récent
      const n = pts.length; if (n < 3) return; const C = TRAIL[Math.max(0, tier)].map((c) => c32(c));
      const at = (i, r) => { const p = pts[i]; return [lerp(p[0], p[2], r), lerp(p[1], p[3], r)]; };
      const band = (u0, th, out, c) => { const A = [], B = []; for (let i = 0; i < n; i++) { const u = i / (n - 1); if (u < u0) continue; const v = (u - u0) / (1 - u0), q = Math.sin(Math.pow(v, .72) * Math.PI * .93 + .06) * th; A.push(at(i, out)); B.unshift(at(i, out - q)); } if (A.length > 1) fill(px, W, H, A.concat(B), c); };
      band(0, .66, 1.1, C[3]); band(.06, .52, 1.07, C[2]); band(.16, .36, 1.04, C[1]); band(.3, .2, 1.01, C[0]);
      for (const [r, a, b] of [[.42, .3, .8], [.56, .1, .5], [.3, .5, .9]]) for (let i = Math.floor(n * a); i < n * b - 1; i++) { const p = at(i, r), q = at(i + 1, r); line(px, W, H, p[0], p[1], q[0], q[1], C[i & 1 ? 2 : 1]); }
    }
    /* éclats : dessinés tout à la fin, au-dessus des halos */
    stars(px, W, H, dx = 0, dy = 0) { let k = 0; for (const q of this.p) if (q.k === 'star' && !(q.wait > 0)) { const u = q.t / q.life; k++; this.starAt(px, W, H, q.x + dx, q.y + dy, q.r * (u < .3 ? .7 + u : 1 - (u - .3) * .9), q.a, q.cols, u); } return k; }
  }

  Object.assign(RIG, { FX, plot, pxline: line, pxdisc: disc, pxfill: fill, number, mot, blitTo: blit, TRAIL, FIRE, EMBER, rnd });
})(typeof window !== 'undefined' ? window : globalThis);
