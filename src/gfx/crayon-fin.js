/* crayon-fin.js : ce que le crayon sait faire de plus quand une image est FINE (P.fin = true) : deux à trois fois plus de pixels,
   des membres galbés, du modelé (bosses, plis, sillons), le grain des matières, les ombres portées, des couleurs plus sourdes.
   Tout reste du pixel art : des paliers francs, un trait d'un pixel, aucun flou. Mode d'emploi : docs/DESSIN.md, section 9. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Pen, clamp, lerp, ap, BY, MATS, noise, hash2, scaleOf, DETAIL, EMIT, LINE, LIT, RIM } = RIG, { min, max, abs, sqrt, round, floor, hypot, sin, cos, PI } = Math, F = Pen.prototype;

  /* ================= COULEURS =================
     Les personnages vivent dans la pénombre : mêmes matières que le décor, mais sourdes, denses, froides dans l'ombre.
     Peu de tons, tous francs. Ce qui brille (braises, runes, regards) garde tout son éclat : c'est lui qui perce le noir. */
  const lin = (v) => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }, srgb = (v) => 255 * clamp(v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055, 0, 1);
  function lab(c) { const r = lin(c[0]), g = lin(c[1]), b = lin(c[2]), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; }
  function rvb([L, a, b]) { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3; return [srgb(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s), srgb(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * s), srgb(-.0041960863 * l - .7034186147 * m + 1.707614701 * s)].map(round); }
  /* vivacité gardée selon la teinte (degrés OKLab) : le sang et la braise restent, l'herbe et le ciel s'éteignent */
  const VIF = [[-180, .5], [-120, .5], [-70, .56], [-20, .62], [20, .8], [40, .78], [70, .62], [95, .52], [140, .42], [180, .5]], NUIT = { bas: .66, haut: .86, froid: .02 };
  const vivacite = (a, b) => { const h = Math.atan2(b, a) * 180 / PI; for (let i = 1; i < VIF.length; i++) if (h <= VIF[i][0]) { const p = VIF[i - 1], q = VIF[i]; return lerp(p[1], q[1], (h - p[0]) / (q[0] - p[0])); } return .5; };
  const PEAUX = /^(skin|h(Pale|Hale|Brun)|v(Pale|Brune|Noire))$/, douce = (o) => { const h = Math.atan2(o[2], o[1]) * 180 / PI, t = clamp((o[0] - .46) / .3, 0, 1); return h > -95 && h < 28 ? t : 0; }; // les roses et les mauves clairs : la couleur des jouets
  const ACIER = /^(m\d|iron|molFer|chevFer|shirt|hBlanc|hToile|fang|A|B|C|D)$/;
  const nuit = (o, m) => { if (m.emit) return o; const L = ACIER.test(m.name) ? o[0] * (1 - .16 * o[0]) : o[0], p = PEAUX.test(m.name) ? 1 : 0, r = p ? 0 : douce(o), k = vivacite(o[1], o[2]) * (p ? .84 : 1) * (1 - .5 * r), f = NUIT.froid * (1 - L); return [L * lerp(NUIT.bas + p * .06, NUIT.haut + p * .02, L) * (1 - .16 * r), o[1] * k + f * .15, o[2] * k - f]; };
  const A_PART = { eyewhite: [[74, 62, 72], [196, 180, 148]], scar: [[36, 12, 22], [66, 20, 30], [98, 34, 38], [130, 58, 54]],
    hair: [[20, 12, 18], [34, 20, 25], [54, 32, 35], [80, 48, 42], [112, 70, 50], [150, 104, 70]] }; // le blanc de l'œil est jaune, les joues ne sont pas roses
  const SOMBRES = new WeakMap(), TRAITS = new WeakMap();
  RIG.rampe = (m) => { let r = SOMBRES.get(m); if (!r) SOMBRES.set(m, r = A_PART[m.name] || m.ramp.map((c) => rvb(nuit(lab(c), m)))); return r; };
  /* le trait : presque noir dehors ; dedans, il se fond dans la matière */
  RIG.trait = (m, clair) => { let r = TRAITS.get(m); if (!r) { const l = nuit(lab(m.line), m), b = nuit(lab(m.ramp[min(1, m.n - 1)]), m); r = [m.emit ? l : l.map((v) => v * .7), l.map((v, i) => lerp(v, b[i], .4))].map(rvb); TRAITS.set(m, r); } return clair ? r[1] : r[0]; };

  /* ================= FORMES ================= */
  const PROFILS = new WeakMap(), N = 32;
  function profil(p) { // [[t, rayon côté dos, rayon côté face], …] → deux tables lisses
    let q = PROFILS.get(p); if (q) return q; const A = new Float32Array(N + 1), B = new Float32Array(N + 1), n = p.length, g = (i) => p[clamp(i, 0, n - 1)];
    for (let i = 0, k = 0; i <= N; i++) { const t = i / N; while (k < n - 2 && t > p[k + 1][0]) k++; const a = g(k - 1), b = g(k), c = g(k + 1), d = g(k + 2), u = clamp((t - b[0]) / (c[0] - b[0] || 1), 0, 1), h = (j) => { const w = c[0] - b[0], m0 = (c[j] - a[j]) / (c[0] - a[0] || 1) * w, m1 = (d[j] - b[j]) / (d[0] - b[0] || 1) * w, u2 = u * u, u3 = u2 * u; return max(.05, (2 * u3 - 3 * u2 + 1) * b[j] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * c[j] + (u3 - u2) * m1); }; A[i] = h(1); B[i] = h(2); }
    q = [A, B]; PROFILS.set(p, q); return q;
  }
  const lit = (T, t) => { const x = clamp(t, 0, 1) * N, i = min(N - 1, x | 0); return T[i] + (T[i + 1] - T[i]) * (x - i); };
  /* un membre galbé de a vers b ; prof : [[t, dos, face], …] (dos : à gauche quand le membre descend) ; e : épaisseur générale */
  F.membre = function (ax, ay, bx, by, prof, e = 1) {
    const T = this.T, a = ap(T, ax, ay), b = ap(T, bx, by), s = scaleOf(T) * e, dx = b[0] - a[0], dy = b[1] - a[1], L = hypot(dx, dy) || 1e-3, ux = dx / L, uy = dy / L, [A, B] = profil(prof), im = T[0] * T[3] - T[1] * T[2] < 0 ? -1 : 1;
    let r = 0; for (const q of prof) r = max(r, q[1], q[2]); r = r * s * 1.1; const [x0, y0, x1, y1] = this._box(min(a[0], b[0]) - r, min(a[1], b[1]) - r, max(a[0], b[0]) + r, max(a[1], b[1]) + r), w = this.w;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + .5 - a[0], py = y + .5 - a[1], q = px * ux + py * uy, t = q / L, d = (-px * uy + py * ux) * im, P = d > 0 ? A : B, R = lit(P, t) * s; let D = abs(d), nx, ny, sd;
      if (t >= 0 && t <= 1) { sd = R - D; if (sd < -this.k - .01) continue; const pente = (lit(P, t + .04) - lit(P, t - .04)) * s / (.08 * L), f = min(1, D / R), g = d > 0 ? im : -im; nx = -uy * f * g - ux * pente * f * .9; ny = ux * f * g - uy * pente * f * .9; }
      else { const z = t < 0 ? q : q - L; D = hypot(d, z); sd = R - D; if (sd < -this.k - .01) continue; const f = D > R ? 1 / D : 1 / R; nx = (-uy * d * im + ux * z * .45) * f; ny = (ux * d * im + uy * z * .45) * f; }
      const n = hypot(nx, ny); if (n > .985) { nx *= .985 / n; ny *= .985 / n; } const i = y * w + x; this._put(i, sd, nx, ny); if (this.gen[i] === this.g) { this.U[i] = q / s; this.V[i] = d / s; }
    }
    return this;
  };

  /* un membre galbé entre deux rayons, comme limb : g = bras, cuisse ou mollet ; sens −1 : le personnage regarde à gauche. À petite échelle, c'est limb */
  const FORMES = { bras: [[0, 1, 1], [.35, 1.16, 1.06], [.8, .92, .92], [1, 1, 1]], cuisse: [[0, 1, 1.04], [.38, 1.1, 1.12], [.84, .9, .94], [1, 1, 1]], mollet: [[0, .94, 1], [.28, 1.26, 1.02], [.7, .92, .88], [1, 1, 1]] }, GALBES = new Map();
  F.galbe = function (ax, ay, ra, bx, by, rb, g = 'bras', sens = 1) {
    if (!this.fin) return this.limb(ax, ay, ra, bx, by, rb); const cle = g + ra.toFixed(2) + '|' + rb.toFixed(2) + sens; let p = GALBES.get(cle); if (!p) { p = FORMES[g].map(([t, d, f]) => { const r = lerp(ra, rb, t); return sens > 0 ? [t, r * d, r * f] : [t, r * f, r * d]; }); if (GALBES.size > 800) GALBES.clear(); GALBES.set(cle, p); } return this.membre(ax, ay, bx, by, p, 1);
  };

  /* ================= MODELÉ =================
     Ces gestes ne changent que le ton de ce qui est déjà posé ; only : les numéros de pièces (rendus par commit) à toucher. */
  const zone = (P, x0, y0, x1, y1, only, f) => { const w = P.w; for (let y = max(0, floor(y0)); y <= min(P.h - 1, y1); y++) for (let x = max(0, floor(x0)); x <= min(w - 1, x1); x++) { const i = y * w + x; if (!P.mat[i] || (P.flag[i] & (DETAIL | EMIT)) || (only && only.indexOf(P.ord[i]) < 0)) continue; f(i, x + .5, y + .5); } };
  /* une bosse (n > 0) ou un creux : claire du côté de la lumière, sombre de l'autre */
  F.bosse = function (cx, cy, rx, ry, n = .3, only, rot = 0) {
    const T = this.T, c = ap(T, cx, cy), s = scaleOf(T), a = rot * (T[0] * T[3] - T[1] * T[2] < 0 ? -1 : 1) + Math.atan2(T[1], T[0]), co = cos(a), si = sin(a), r = max(rx, ry) * s; rx *= s; ry *= s; const [lx, ly] = this.L, ln = hypot(lx, ly) || 1;
    zone(this, c[0] - r, c[1] - r, c[0] + r, c[1] + r, only, (i, x, y) => { const X = x - c[0], Y = y - c[1], u = (X * co + Y * si) / rx, v = (-X * si + Y * co) / ry, d = u * u + v * v; if (d >= 1) return; const gx = u * co - v * si, gy = u * si + v * co; this.tone[i] += n * ((gx * lx + gy * ly) / ln * 1.25 + .22 * (1 - d)) * min(1, (1 - d) * 2.4); }); return this;
  };
  /* un pli le long d'une ligne : une crête claire d'un côté, une ombre de l'autre ; w : largeur au début et à la fin */
  F.pli = function (pts, w = 1.4, n = .24, only, w2 = w) {
    const T = this.T, s = scaleOf(T), Q = pts.map((p) => ap(T, p[0], p[1])), m = Q.length - 1, [lx, ly] = this.L, r = max(w, w2) * s; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of Q) { x0 = min(x0, q[0]); x1 = max(x1, q[0]); y0 = min(y0, q[1]); y1 = max(y1, q[1]); }
    zone(this, x0 - r, y0 - r, x1 + r, y1 + r, only, (i, x, y) => {
      let best = 1e9, bs = 0, bt = 0, bl = 0; for (let j = 0; j < m; j++) { const a = Q[j], b = Q[j + 1], ex = b[0] - a[0], ey = b[1] - a[1], L2 = ex * ex + ey * ey || 1e-6; let t = ((x - a[0]) * ex + (y - a[1]) * ey) / L2; t = clamp(t, 0, 1); const qx = x - a[0] - ex * t, qy = y - a[1] - ey * t, d = qx * qx + qy * qy; if (d < best) { best = d; const L = sqrt(L2); bs = -qx * ey / L + qy * ex / L; bl = (-ey * lx + ex * ly) / L; bt = (j + t) / m; } }
      const R = lerp(w, w2, bt) * s, d = sqrt(best); if (d >= R) return; const u = bs / R, bout = min(1, bt * 5 + .25, (1 - bt) * 5 + .35); this.tone[i] += n * bout * (bl >= 0 ? 1 : -1) * u * (1 - abs(u)) * 3.2 * lerp(.55, 1, abs(bl));
    }); return this;
  };
  /* un sillon : une ombre fine et douce le long d'une ligne (n négatif : une arête claire) */
  F.sillon = function (pts, w = .8, n = .2, only) {
    const T = this.T, s = scaleOf(T), Q = pts.map((p) => ap(T, p[0], p[1])), r = max(.75, w * s); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of Q) { x0 = min(x0, q[0]); x1 = max(x1, q[0]); y0 = min(y0, q[1]); y1 = max(y1, q[1]); }
    zone(this, x0 - r, y0 - r, x1 + r, y1 + r, only, (i, x, y) => { let best = 1e9; for (let j = 1; j < Q.length; j++) { const a = Q[j - 1], b = Q[j], ex = b[0] - a[0], ey = b[1] - a[1], L2 = ex * ex + ey * ey || 1e-6; let t = ((x - a[0]) * ex + (y - a[1]) * ey) / L2; t = clamp(t, 0, 1); best = min(best, (x - a[0] - ex * t) ** 2 + (y - a[1] - ey * t) ** 2); } const d = sqrt(best); if (d < r) this.tone[i] -= n * (1 - d / r * .7); }); return this;
  };
  /* un voile d'ombre ou de lumière dans un polygone, net sur ses bords */
  F.voile = function (pts, n, only) { return this.begin().poly(pts, { bevel: 0 }).shade(n, only); };

  /* ================= GRAIN =================
     tex(x, y, nx, ny, s, u, v) : u le long du membre, v en travers, en unités du dessin ; k : grossissement */
  const G = (RIG.GRAIN = {
    tissu: (u, v) => (noise(u * .55 + 3, v * .55 + 9) - .5) * .13, lin: (u, v) => (noise(u * .5, v * .5) - .5) * .12 + ((floor(u * 1.5) + floor(v * 1.5)) & 1 ? .02 : -.02),
    cuir: (u, v) => (noise(u * .9 + 5, v * .9) - .5) * .16 + (hash2(u * 2.2, v * 2.2) > .93 ? -.1 : 0), peau: (u, v) => (noise(u * .35, v * .35 + 7) - .5) * .05,
    metal: (u, v) => (noise(u * .3 + 2, v * 1.6) - .5) * .09 + (hash2(floor(u * 1.3) + 11, floor(v * 1.3)) > .97 ? .12 : 0), bois: (u, v) => (noise(u * .22, v * 2.6 + 4) - .5) * .26,
    poil: (u, v) => { const a = noise(u * .7 + 1, v * 2.8), b = noise(u * 1.7 + 30, v * 4.4 + 8); return (a - .5) * .26 + (b > .7 ? .09 : b < .24 ? -.1 : 0); }, plume: (u, v) => (noise(u * .5, v * 3) - .5) * .2 + (abs((u * .5 + abs(v) * .5) % 1.6 - .8) < .16 ? -.1 : 0),
    ecaille: (u, v) => { const a = floor(v * .8), x = (u * .8 + (a & 1) * .5) % 1, y = v * .8 - a; return (hypot((x < 0 ? x + 1 : x) - .5, y - .5) > .46 ? -.14 : .05) + (hash2(floor(u * .8), a) - .5) * .06; }, pierre: (u, v) => (noise(u * .5, v * .5) - .5) * .24 + (noise(u * 1.6 + 7, v * 1.6) - .5) * .12,
    feuillage: (u, v) => { const a = noise(u * .8 + 3, v * .8), b = noise(u * 1.9, v * 1.9 + 5); return (a - .5) * .22 + (b > .66 ? .16 : b < .32 ? -.16 : 0); },
    maille: (u, v) => { const a = floor(v * 1.15), x = ((u * 1.15 + (a & 1) * .5) % 1 + 1) % 1, y = v * 1.15 - a; return x < .5 === y < .5 ? .14 : -.16; },
  });
  /* le grain d'une matière commune ; les matières A B C D d'une recrue le reçoivent de son espèce (P.grains) */
  const QUOI = { skin: 'peau', hPale: 'peau', hHale: 'peau', hBrun: 'peau', leather: 'cuir', boots: 'cuir', glove: 'cuir', hFonce: 'cuir', hChausse: 'tissu', wood: 'bois', hToile: 'lin', hBure: 'lin', shirt: 'lin', scarf: 'tissu', cloth: 'tissu', pants: 'tissu', dark: 'tissu', hNoir: 'tissu', hOcre: 'tissu', hViolet: 'tissu', hVert: 'tissu', hRose: 'tissu', hBlanc: 'lin', iron: 'metal', chardark: 'tissu', rust: 'metal',
    chevFer: 'metal', capNoir: 'metal', molFer: 'metal', molCuir: 'cuir', capCape: 'tissu', fortToile: 'lin', ruPierre: 'pierre', ruBronze: 'metal', ruMousse: 'feuillage', ratPoil: 'poil', ratChaud: 'poil', grandePierre: 'pierre', nidRoc: 'pierre', nidCorne: 'bois', stone: 'pierre',
    vPale: 'peau', vBrune: 'peau', vNoire: 'peau', vRoux: 'poil', vBlond: 'poil', vRose: 'poil', vMousse: 'poil', vViolet: 'tissu', vBure: 'lin' };
  for (let i = 0; i < 10; i++) QUOI['m' + i] = 'metal'; for (const h of ['hair', 'hJais', 'hRoux', 'hBlond', 'hArgent', 'hAzur', 'hMousse', 'hPivoine', 'ash', 'ashlight', 'ashdark', 'char', 'charlight']) QUOI[h] = 'poil';
  /* la pénombre : le personnage sort du noir. Le bas et le côté opposé à la lumière s'y enfoncent */
  F.penombre = function (n = .2) {
    const { w, h, mat: M, tone: T, flag: G0, nx } = this, k = scaleOf(this.B), sol = this.oy, l = this.L[0] < 0 ? -1 : 1;
    for (let y = 0; y < h; y++) { const u = clamp((sol - y) / k / 46, 0, 1), a = -n * (1 - u) * (1 - u * .4); for (let x = 0; x < w; x++) { const i = y * w + x; if (!M[i] || (G0[i] & (EMIT | DETAIL))) continue; T[i] += a - (nx[i] * l < -.35 ? n * .3 : 0); } } return this;
  };
  RIG.grainDe = (P, nom) => G[(P.grains && P.grains[nom]) || QUOI[nom]] || null; RIG.QUOI = QUOI;

  /* ================= FINITION ================= */
  /* ce qui est dessiné par-dessus fait de l'ombre sur ce qui est dessous : la tête sur le col, le bras sur le ventre, le casque sur les yeux */
  F.ombres = function (portee = 2, force = .2) {
    const { w, h, mat: M, ord: O, tone: T, flag: G0 } = this, k = scaleOf(this.B), n = max(2, round(portee * k)), [lx, ly] = this.L, q = hypot(lx, ly) || 1, ex = lx / q, ey = ly / q, dt = new Float32Array(w * h), pas = []; for (let s = 1; s <= n; s++) pas.push([round(ex * s), round(ey * s), 1 - (s - 1) / (n + 1)]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!M[i] || (G0[i] & (EMIT | LINE))) continue; let a = 0; for (const [dx, dy, p] of pas) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) break; const j = Y * w + X; if (!M[j]) break; if (O[j] > O[i] + 1 && !(G0[j] & (EMIT | DETAIL))) { a = p; break; } } dt[i] = a; }
    for (let i = 0; i < dt.length; i++) if (dt[i]) T[i] -= force * dt[i] * (G0[i] & DETAIL ? .5 : 1); return this;
  };
  /* la lumière vient d'en haut : les pieds sont un peu plus sombres que la tête ; un reflet froid remonte du sol */
  F.ambiance = function (n = .1) { const { w, h, mat: M, tone: T, flag: G0, ny, nx } = this, k = scaleOf(this.B), sol = this.oy; for (let y = 0; y < h; y++) { const u = clamp((sol - y) / k / 56, 0, 1), a = lerp(-n, n * .3, u); for (let x = 0; x < w; x++) { const i = y * w + x; if (!M[i] || (G0[i] & (EMIT | DETAIL))) continue; T[i] += a + (ny[i] > .55 && nx[i] * this.L[0] < 0 ? .05 : 0); } } return this; };
});
