/* recrues-image.js : les recrues peintes ailleurs, en image, puis animées ici. RIG.image(id, fiche) les inscrit (recrues-images-*.js, écrits par
   « node outils/images.js ») ; leur fiche de recrue dit e: 'image', o: { img: id }. L'image est réduite une fois à la bonne taille, puis chaque geste la
   déplace par rangées et par zones, un pixel à la fois : elle respire, sa cape flotte, son bras armé tourne, ses jambes marchent, ses lueurs battent.
   Une image cuite porte ses couleurs elle-même (f.rgb, voir draw dans crayon.js). */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { hash2, noise, clamp, lerp, EMIT, RIM } = RIG, { K, ACTORS } = RIG.CLIPS, RC = RIG.RC, TAU = Math.PI * 2, { sin, cos, round, floor, ceil, abs, min, max, sqrt, PI } = Math;
  const ALPHA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_', RANG = new Uint8Array(128); for (let i = 0; i < 64; i++) RANG[ALPHA.charCodeAt(i)] = i;
  const ART = {}, VIDE = 255, NOMS = ['sol', 'corps', 'bras', 'bras2', 'vol'];

  /* ---------- lire et réduire ---------- */
  function lire(A) {
    if (A.lu) return A.lu; const n = A.l * A.h, P = A.P = []; for (let i = 0; i < A.pal.length; i += 6) P.push([0, 2, 4].map((k) => parseInt(A.pal.substr(i + k, 2), 16)));
    const C = {}; for (const k of NOMS) { const s = A.c[k]; if (!s) continue; const o = new Uint8Array(n).fill(VIDE); let p = 0; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); if (c === 33) { p += RANG[s.charCodeAt(i + 1)] * 64 + RANG[s.charCodeAt(i + 2)]; i += 2; } else o[p++] = RANG[c]; } C[k] = o; }
    /* ce que le bras cachait du corps, ce que le corps cachait du sol : bouché avec la couleur la plus proche, on ne le voit que quand ça bouge */
    const bouche = (c, devant, fois) => { if (!c) return; const la = (i) => devant.some((d) => d && d[i] !== VIDE), base = c.slice(), entre = new Uint8Array(n);
      /* au-delà de quelques pixels, on ne bouche que ce qui est entre deux morceaux du corps : une épée qui dépasse ne laisse pas de fantôme */
      const vers = (i, pas) => { let k = i; for (let t = 0; t < 60; t++) { k += pas; if (k < 0 || k >= n || (abs(pas) === 1 && ((k / A.l) | 0) !== ((i / A.l) | 0))) return 0; if (base[k] !== VIDE) return 1; if (!la(k)) return 0; } return 0; };
      if (fois > 5) for (let i = 0; i < n; i++) if (c[i] === VIDE && la(i)) entre[i] = (vers(i, -1) && vers(i, 1)) || (vers(i, -A.l) && vers(i, A.l)) ? 1 : 0;
      for (let t = 0; t < fois; t++) { const add = []; for (let i = 0; i < n; i++) { if (c[i] !== VIDE || (t > 4 && !entre[i]) || !la(i)) continue; const x = i % A.l; for (const j of [x ? i - 1 : -1, x < A.l - 1 ? i + 1 : -1, i - A.l, i + A.l]) if (j >= 0 && j < n && c[j] !== VIDE) { add.push(i, c[j]); break; } } if (!add.length) return; for (let q = 0; q < add.length; q += 2) c[add[q]] = add[q + 1]; } };
    if (A.bras) bouche(C.corps, [C.bras], A.bras.trou || 5); if (A.bras2) bouche(C.corps, [C.bras2], A.bras2.trou || 5); bouche(C.sol, [C.corps, C.bras, C.bras2], 12); return (A.lu = C);
  }
  /* la couleur de la palette la plus proche ; vif : parmi celles qui brillent */
  function proche(A, r, g, b, vif) { const P = A.P, v = A.v || 0; let k = 0, m = 1e9; for (let i = vif ? 0 : v; i < (vif ? v : P.length); i++) { const q = P[i], x = r - q[0], y = g - q[1], z = b - q[2], d = 2 * x * x + 4 * y * y + 3 * z * z; if (d < m) { m = d; k = i; } } return k; }
  /* moyenne d'un rectangle de l'image d'origine → une couleur de la palette, ou rien */
  function moyenne(A, c, x0, y0, x1, y1, seuil) {
    const P = A.P, W = A.l, H = A.h; let r = 0, g = 0, b = 0, t = 0, v = 0, S = 0; for (let y = floor(y0); y < y1; y++) { const wy = min(y + 1, y1) - max(y, y0); if (wy <= 0) continue; for (let x = floor(x0); x < x1; x++) { const w = wy * (min(x + 1, x1) - max(x, x0)); if (w <= 0) continue; S += w; if (x < 0 || y < 0 || x >= W || y >= H) continue; const i = c[y * W + x]; if (i === VIDE) continue; const q = P[i]; r += q[0] * w; g += q[1] * w; b += q[2] * w; t += w; if (i < (A.v || 0)) v += w; } }
    return t < S * seuil || !t ? null : [r / t, g / t, b / t, v > t * .5];
  }
  RIG.echelleImage = (kind) => { const A = /^r-image-/.test(kind) && ART[kind.slice(8)]; return A ? Math.max(1, 1 / A.e) : 1; }; // jusqu'où on peut l'agrandir sans inventer un pixel
  const TAILLES = new Map();
  function reduite(id, k) { // → { s, W, H, ax, ay, C: { couche: numéros de couleur } }, l'ancre sur un pixel entier
    const cle = id + '|' + k; let R = TAILLES.get(cle); if (R) { TAILLES.delete(cle); TAILLES.set(cle, R); return R; } const A = ART[id], C = lire(A), s = A.e * k, ax = ceil(A.pied[0] * s) + 1, ay = ceil(A.pied[1] * s) + 1, W = ax + ceil((A.l - A.pied[0]) * s) + 2, H = ay + ceil((A.h - A.pied[1]) * s) + 2; R = { s, W, H, ax, ay, C: {} };
    for (const n in C) {
      const o = new Uint8Array(W * H).fill(VIDE), F = new Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = (x - ax) / s + A.pied[0], Y = (y - ay) / s + A.pied[1]; F[y * W + x] = s >= .98 ? moyenne(A, C[n], floor(X + .5 / s), floor(Y + .5 / s), floor(X + .5 / s) + 1, floor(Y + .5 / s) + 1, .5) : moyenne(A, C[n], X, Y, X + 1 / s, Y + 1 / s, .46); }
      for (let i = 0; i < F.length; i++) { const f = F[i]; if (!f) continue; let [r, g, b] = f; if (s < .98) { let R1 = 0, G1 = 0, B1 = 0, m = 0; for (const j of [i - 1, i + 1, i - W, i + W]) { const q = F[j]; if (q) { R1 += q[0]; G1 += q[1]; B1 += q[2]; m++; } } if (m) { const u = .42; r += (r - R1 / m) * u; g += (g - G1 / m) * u; b += (b - B1 / m) * u; } } o[i] = proche(A, r, g, b, f[3]); }
      R.C[n] = o;
    }
    TAILLES.set(cle, R); if (TAILLES.size > 40) TAILLES.delete(TAILLES.keys().next().value); return R;
  }

  /* ---------- les effets : ce qui part devant quand il frappe ----------
     (T, q, F, H, k, C) ; T.p(x, y, couleur) pose un pixel qui brille ; q : 0 à 1 ; F : la distance de l'ennemi ; H : sa taille ; C : [clair, moyen, sombre]. Le sol est en y = 0, vers le haut : négatif */
  const trait = (T, x0, y0, x1, y1, w, c) => { const n = ceil(max(abs(x1 - x0), abs(y1 - y0))) + 1; for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(x0, x1, u), y = lerp(y0, y1, u), l = w * (typeof c === 'function' ? 1 : 1); for (let a = -floor(l / 2); a <= floor((l - 1) / 2 + .01); a++) if (abs(x1 - x0) > abs(y1 - y0)) T.p(x, y + a, c); else T.p(x + a, y, c); } };
  const croissant = (T, cx, cy, r, a0, a1, w, C) => { const n = ceil(r * abs(a1 - a0)); for (let i = 0; i <= n; i++) { const u = i / n, a = lerp(a0, a1, u), e = w * sin(u * PI) * (.4 + .6 * u); for (let d = -e; d <= .5; d += .7) T.p(cx + cos(a) * (r + d), cy + sin(a) * (r + d) * .92, d > -e * .3 ? C[0] : d > -e * .7 ? C[1] : C[2]); } };
  const FX = {
    eclair(T, q, F, H, k, C) { if (q > .8) return; const g = floor(q * 9); let x = F + (hash2(g, 5) - .5) * 20 * k, y = -H * 1.25, w = q < .45 ? 3 : 2; const n = 9; for (let i = 1; i <= n; i++) { const X = lerp(F + (hash2(g, 9) - .5) * 14 * k, F, i / n) + (i < n ? (hash2(i, g) - .5) * 15 * k : 0), Y = -H * 1.25 * (1 - i / n); trait(T, x - 1, y, X - 1, Y, w + 2, C[2]); trait(T, x, y, X, Y, w, C[1]); trait(T, x, y, X, Y, 1, C[0]); if (i % 3 === 1) trait(T, X, Y, X + (hash2(i, g + 3) - .5) * 30 * k, Y + 12 * k, 1, C[1]); x = X; y = Y; } for (let i = 0; i < 12; i++) { const a = PI * hash2(i, 31), r = q * 26 * k * (.4 + hash2(i, 7)); T.p(F + cos(a) * r, -sin(a) * r * .7, i % 2 ? C[0] : C[1]); } for (let i = -9; i <= 9; i++) if (abs(i) < 10 - q * 9) T.p(F + i * k, 0, C[0]); },
    lame(T, q, F, H, k, C) { const u = min(1, q * 2.4), v = max(0, q * 1.7 - .7); if (v < 1) croissant(T, F - H * .3, -H * .46, H * .5, lerp(-1.75, .9, v), lerp(-1.75, 1.05, u), 8 * k * (1 - v), C); if (q < .5) for (let i = 0; i < 8; i++) T.p(F + (6 + 40 * q * hash2(i, 3)) * k, (-H * .3) + (hash2(i, 8) - .5) * 40 * q * k * 2, C[i % 2]); },
    estoc(T, q, F, H, k, C) { const y = -H * .5, l = min(1, q * 3) * 46 * k, a = F - 22 * k + max(0, q - .35) * 60 * k; for (let x = 0; x < l; x++) { const u = x / (46 * k), w = 4 * k * sin(min(1, u * 1.1) * PI) * (1 - q); for (let d = -w; d <= w; d++) T.p(a + x, y + d, abs(d) < w * .35 ? C[0] : abs(d) < w * .75 ? C[1] : C[2]); if (w < .8 && q < .8) T.p(a + x, y, C[1]); } for (let i = 0; i < 6; i++) { const A = i / 6 * TAU, r = q * 18 * k; if (q < .7) T.p(F + 24 * k + cos(A) * r, y + sin(A) * r, C[0]); } },
    vague(T, q, F, H, k, C) { // un rouleau : le dos monte, la lèvre se penche, l'écume court dessus
      const X = F - 26 * k + q * 42 * k, h = H * .7 * sin(min(1, q * 1.15) * PI), dos = 30 * k; for (let y = 0; y < h; y++) { const v = y / h, a = -dos * Math.pow(1 - v, 1.5) + 2 * k, b = (4 + 52 * (v - .42) * (v - .42)) * k; for (let x = a; x <= b; x++) { const u = (x - a) / (b - a + .01), m = noise((x + y * .6) * .13 / k + q * 5, (y - x * .5) * .2 / k + 3), creux = v > .3 && v < .86 && u > .72; const c = b - x < 2 * k && v > .7 ? C[0] : x - a < 1.6 * k && v > .2 ? C[0] : v > .9 ? C[0] : v < .1 && u > .7 && m > .4 ? C[0] : creux ? C[2] : m > .58 ? C[1] : m > .44 && (round(x) + y) % 2 ? C[1] : C[2]; T.p(X + x, -y, c); } }
      for (let i = 0; i < 20; i++) { const a = -PI * (.05 + .75 * hash2(i, 4)), r = q * 36 * k * (.3 + hash2(i, 6)); T.p(X + 18 * k + cos(a) * r, -h * .85 + sin(a) * r * .8 + q * q * 26 * k, C[i % 2]); } },
    feu(T, q, F, H, k, C) { const h = H * .75 * sin(min(1, q * 1.1) * PI), w = 17 * k; for (let x = -w; x <= w; x++) { const u = x / w, Y = h * (1 - u * u) * (.45 + .95 * noise(x * .22 / k, q * 7 + 3)); for (let y = 0; y < Y; y++) { const v = y / Y + abs(u) * .45; if (v > .84 && (round(x) + y) % 2) continue; T.p(F + x + 1.6 * sin(y * .2 + q * 12), -y, v < .4 ? C[0] : v < .78 ? C[1] : C[2]); } } for (let i = 0; i < 12; i++) T.p(F + (hash2(i, 2) - .5) * 40 * k, -((q * 1.4 + hash2(i, 9)) % 1) * H * .9, C[1 + (i % 2)]); },
    griffes(T, q, F, H, k, C) { const a = min(1, q * 3), b = max(0, q * 1.8 - .8); for (let j = -1; j <= 1; j++) for (let u = b; u < a; u += .5 / (H * .5)) { const x = F + (j * 9 + lerp(-15, 13, u) + 5 * sin(u * PI)) * k, y = -H * .72 + u * H * .55 + j * 3 * k, w = 2.6 * k * sin(u * PI) + .6; for (let d = -w; d <= w; d++) T.p(x + d, y, abs(d) < w * .4 ? C[0] : abs(d) < w * .8 ? C[1] : C[2]); } },
    fleche(T, q, F, H, k, C) { const x = F - 24 * k + q * 74 * k, y = -H * .42 - 6 * k * sin(q * PI) * .5; trait(T, x - 26 * k, y, x - 12 * k, y, 1, C[2]); trait(T, x - 14 * k, y, x, y, 1, C[1]); for (let d = 0; d < 4 * k; d++) for (let e = -d * .6; e <= d * .6; e++) T.p(x + 3 * k - d, y + e, C[0]); for (let i = 0; i < 7; i++) T.p(x - (14 + i * 6) * k, y + (hash2(i, floor(q * 12)) - .5) * 7 * k, C[1 + (i % 2)]); },
    essaim(T, q, F, H, k, C) { for (let i = 0; i < 20; i++) { const u = clamp(q * 1.5 - hash2(i, 3) * .45, 0, 1); if (!u || u === 1) continue; const a = hash2(i, 5) * TAU + u * 7, r = (4 + 15 * u) * k, x = lerp(0, F + 14 * k, u) + cos(a) * r, y = -H * (.45 + .3 * (hash2(i, 8) - .5)) + sin(a) * r * .7, c = C[i % 3], z = i % 2; T.p(x, y, c); T.p(x + 1, y, c); T.p(x, y - 1, z ? C[0] : c); if (z) T.p(x + 1, y - 1, c); else T.p(x - 1, y + 1, C[2]); if (k > 1.2) { T.p(x + 2, y, c); T.p(x + 1, y + 1, C[2]); } } },
    choc(T, q, F, H, k, C) { for (let j = 0; j < 6; j++) { const u = clamp(q * 2.4 - j * .16, 0, 1), h = H * (.42 - abs(j - 2.5) * .06) * sin(min(1, u) * PI * .5) * (q > .7 ? (1 - q) / .3 : 1), x0 = F + (-20 + j * 9) * k; for (let y = 0; y < h; y++) { const w = 4.4 * k * (1 - y / h); for (let x = -w; x <= w; x++) T.p(x0 + x + y * .12 * (j - 2), -y, x < -w * .3 ? C[1] : x < w * .35 ? C[2] : C[1]); } if (h > 2) T.p(x0 + h * .12 * (j - 2), -h, C[0]); } for (let i = 0; i < 16; i++) { const a = -PI * (.1 + .8 * hash2(i, 12)), r = q * 36 * k * (.4 + hash2(i, 13)); T.p(F + cos(a) * r, sin(a) * r + q * q * 16 * k, C[i % 2]); } },
    pointes(T, q, F, H, k, C) { for (let j = 0; j < 7; j++) { const u = clamp(q * 3 - j * .18, 0, 1), h = H * (.35 + .4 * hash2(j, 21)) * u * (q > .75 ? (1 - q) / .25 : 1), x0 = F + (-24 + j * 8) * k, p = (hash2(j, 22) - .4) * .5; for (let y = 0; y < h; y++) { const w = 4.6 * k * (1 - y / h) + .3; for (let x = -w; x <= w; x++) T.p(x0 + x + y * p, -y, x < -w * .55 ? C[0] : x < w * .2 || y > h * .85 ? C[1] : C[2]); } } },
    rayon(T, q, F, H, k, C) { const w = 11 * k * sin(min(1, q * 1.2) * PI); for (let y = 0; y < H * 1.35; y++) for (let x = -w; x <= w; x++) { const v = abs(x) / (w + .01); if (v > .7 && (round(x) + y) % 2) continue; T.p(F + x + y * .18, -y, v < .35 ? C[0] : v < .7 ? C[1] : C[2]); } for (let i = 0; i < 14; i++) T.p(F + (hash2(i, 2) - .4) * 48 * k, -((q + hash2(i, 9)) % 1) * H, C[i % 2]); },
  };
  /* ce qui monte autour de lui pendant qu'il se prépare */
  const aura = (T, q, H, k, C) => { for (let i = 0; i < 26; i++) { const u = (q * 1.6 + hash2(i, 41)) % 1, x = (hash2(i, 42) - .5) * 62 * k + 3 * sin(u * 9 + i), y = -u * H * 1.05; T.p(x, y, C[u < .3 ? 0 : u < .7 ? 1 : 2]); if (i % 3 === 0) T.p(x, y - 1, C[1]); } };

  /* ---------- une image animée ---------- */
  const u32 = (r, g, b) => (0xff000000 | (b > 255 ? 255 : b < 0 ? 0 : b) << 16 | (g > 255 ? 255 : g < 0 ? 0 : g) << 8 | (r > 255 ? 255 : r < 0 ? 0 : r)) >>> 0;
  function anime(id, clip, t, p, k) {
    const A = ART[id], R = reduite(id, k), { s, W, H, ax, ay, C } = R, kk = s / .56, M = ceil(46 * kk), L = W + M * 2, V = H + M + ceil(6 * kk), n = L * V, X0 = ax + M, Y0 = ay + M; // (X0, Y0) : ses pieds
    const col = new Uint8Array(n).fill(VIDE), px = new Uint32Array(n), fl = new Uint8Array(n), lib = new Uint8Array(n), P = A.P, marche = clip === 'marche' || clip === 'course', ph = p.ph * TAU, haut = A.pied[1] * s;
    const N = (x, y) => [(x - A.pied[0]) * s, (A.pied[1] - y) * s], dort = !!p.dort, petit = abs(p.s - 1) < .06 && !dort, vs = petit ? 1 : p.s, ws = 1 / sqrt(vs), taille = haut * .42, souffle = petit ? round((p.s - 1) * haut * .55) : 0, tangue = round((p.s - 1) * haut * .25);
    const lean = (dort ? .05 : p.lean) * .62, px0 = p.x * kk, py0 = p.y * kk + (A.flotte && !marche ? -2.5 * kk * (1 + sin(ph)) : 0), Z = (A.souple || []).map((z) => { const [x, y] = N(z[0], z[1]); return [x, y, z[2] * s, z[3] * s, z[4] * s / .56, z[0] * .11 + z[1] * .05]; });
    /* où va, en largeur, ce qui est en (u, v) : u vers la droite, v vers le haut, depuis les pieds */
    const flotte = (u, v) => { let d = 0; for (const z of Z) { const a = (u - z[0]) / z[2], b = (v - z[1]) / z[3], q = 1 - a * a - b * b; if (q > 0) d += z[4] * min(1, q * 1.6) * (sin(ph + z[5] + v * .05) - (p.v || 0) * 2.4); } return d; };
    const J = marche && A.jambes ? { v: (A.pied[1] - A.jambes[0]) * s, u: (A.jambes[1] - A.pied[0]) * s, a: sin(p.m * TAU) * p.ma, b: cos(p.m * TAU) * p.ma } : null;
    const pose = (c, o, x, y, sx, sy) => { if (sx < 0 || sy < 0 || sx >= W || sy >= H) return false; const q = c[sy * W + sx]; if (q === VIDE) return false; const i = y * L + x; col[i] = q; lib[i] = o; return true; };
    /* le corps : chaque rangée se décale d'un nombre entier de pixels */
    const corps = (c, o) => { for (let y = 0; y < V; y++) { let v = (Y0 + py0 - y) / vs; if (petit) v = v > taille + souffle ? v - souffle : min(v, taille); const sy = ay - round(v), dl = px0 + lean * v; if (sy < 0 || sy >= H) continue; for (let x = 0; x < L; x++) { const u = (x - X0 - dl) / ws; let e = u; if (Z.length) { const f = flotte(u, v); if (f) e = u - round(f); } if (J && v < J.v) { const q = (J.v - v) / J.v, g = 7 * kk * J.a * q; let ok = false; for (const [w, lev] of [[-1, max(0, J.b) * 4 * kk], [1, max(0, -J.b) * 4 * kk]]) { const E = e - round(w * g), S = ay - round(v - lev * q); if ((w < 0) === (E < J.u) && S < H && pose(c, o, x, y, ax + round(E), S)) { ok = true; break; } } if (ok) continue; if (q > .16) continue; } pose(c, o, x, y, ax + round(e), sy); } } };
    if (C.sol && !(marche && A.fixe)) { const d = marche ? round(-1.5 * kk * abs(sin(p.m * TAU + 1))) : 0, r = A.fixe || dort ? 0 : round(.9 * kk * sin(ph - 1.2)); for (let y = 0; y < V; y++) { let v = Y0 + d - y; const m = round(30 * kk); if (v > m + r) v -= r; else if (v > m) v = m; for (let x = 0; x < L; x++) pose(C.sol, 1, x, y, x - M, ay - v); } }
    corps(C.corps, 2);
    /* le bras armé tourne autour de l'épaule : [élan, frappe], puis il revient */
    const tour = (B) => { const [a, b] = B.a; if (clip === 'coup1' || clip === 'coup2') return K(t, [[0, 0], [.24, a * (clip === 'coup1' ? 1 : .7), 'o'], [.4, b, 'i2'], [.58, b * .8], [1, 0]]); if (clip === 'technique') return K(t, [[0, 0], [.4, a * 1.15, 'o'], [.5, a * 1.05], [.62, b, 'i2'], [.74, b * .8], [1, 0]]); if (clip === 'joie') return a * (.6 + .25 * sin(t * TAU)); if (clip === 'touche') return b * .3 * sin(t * PI); if (dort) return b * .16; if (clip === 'parle') return a * .14 * (1 + sin(t * TAU * 2)); return marche ? .07 * sin(p.m * TAU) : 0; };
    for (const nom of ['bras', 'bras2']) { const c = C[nom], B = A[nom]; if (!c) continue; const a = tour(B); if (abs(a) < .025) { corps(c, 3); continue; } const [u0, v0] = N(B.o[0], B.o[1]), v1 = petit ? (v0 > taille ? v0 + souffle : v0) : v0 * vs, cx = X0 + px0 + lean * v0 + u0 * ws, cy = Y0 + py0 - v1, ca = cos(-a), sa = sin(-a), F = lire(A)[nom]; for (let y = 0; y < V; y++) for (let x = 0; x < L; x++) { const dx = x - cx, dy = y - cy, e = (dx * ca - dy * sa) / s + B.o[0], f = (dx * sa + dy * ca) / s + B.o[1], h = .5 / s; if (e < -1 || f < -1 || e > A.l || f > A.h) continue; const q = s > .9 ? moyenne(A, F, round(e), round(f), round(e) + 1, round(f) + 1, .5) : moyenne(A, F, e - h, f - h, e + h, f + h, .46); if (q) { const i = y * L + x; col[i] = proche(A, q[0], q[1], q[2], q[3]); lib[i] = 3; } } }
    if (C.vol) { const f = p.fx || 0; for (let y = 0; y < V; y++) for (let x = 0; x < L; x++) { const z = floor((x - M) / (W / 3)), dx = round((1.6 * cos(ph + z * 2)) * kk + f * 16 * kk), dy = round((2 * sin(ph + z * 2.1) - f * 5) * kk + (dort ? 5 * kk : 0)); pose(C.vol, 4, x, y, x - M - dx, y - M - dy); } }

    /* les yeux se ferment : la joue remonte dessus */
    const ferme = p.oeil === 'blink' || p.oeil === 'closed' || p.oeil === 'happy' || p.oeil === 'hurt'; const repere = (x, y) => { const [u, v] = N(x, y), w = petit ? (v > taille ? v + souffle : v) : v * vs; return [round(px0 + lean * v + u * ws), round(py0 - w)]; };
    const nuit = dort ? .66 : 1, bat = dort ? .5 : 1 + .13 * sin(ph * 1) + .3 * (p.fx || 0);
    for (let i = 0; i < n; i++) { const c = col[i]; if (c === VIDE) continue; const q = P[c], vif = c < (A.v || 0), z = vif ? bat : nuit; px[i] = u32(q[0] * z + (vif && z > 1 ? 14 * (z - 1) : 0), q[1] * z, q[2] * z + (dort ? 6 : 0)); if (vif) fl[i] = EMIT; }
    if (ferme && A.yeux) for (const [ex, ey] of A.yeux) { const [u, v] = repere(ex, ey), r = max(1, round(1.8 * s)); for (let x = -r; x <= r; x++) { const j = (Y0 + v + max(2, round(4 * s))) * L + X0 + u + x, c = px[j]; if (!c || lib[j] !== 2) continue; for (let y = -max(1, round(1.2 * s)); y <= round(1.2 * s); y++) { const i = (Y0 + v + y) * L + X0 + u + x; if (lib[i] !== 2) continue; const d = y === round(1.2 * s) ? .5 : .84; px[i] = u32((c & 255) * d, ((c >> 8) & 255) * d, ((c >> 16) & 255) * d); fl[i] = 0; } } }
    /* l'effet */
    if (A.fx && FX[A.fx[0]]) { const Cx = A.fx.slice(1).map((c) => { const v = RIG.hex(c); return u32(v[0], v[1], v[2]); }), T = { p(x, y, c) { const X = round(X0 + x), Y = round(Y0 + y); if (X < 0 || Y < 0 || X >= L || Y >= V) return; const i = Y * L + X; px[i] = c; fl[i] = EMIT; lib[i] = 5; } }, F = A.portee == null ? 34 * kk : A.portee * kk;
      if (clip === 'coup1' || clip === 'coup2') { const q = (t - .34) / .4; if (q > 0 && q < 1) FX[A.fx[0]](T, q, F, haut * .92, kk, Cx); } else if (clip === 'technique') { if (t < .52) aura(T, t / .52, haut, kk, Cx); const q = (t - .48) / .42; if (q > 0 && q < 1) FX[A.fx[0]](T, q, F, haut * 1.1, kk * 1.2, Cx); } }

    /* recadrer, donner du relief (la lumière des lieux s'y accroche) et marquer les bords éclairés */
    let x0 = L, y0 = V, x1 = -1, y1 = -1; for (let i = 0; i < n; i++) if (px[i]) { const x = i % L, y = (i / L) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 < 0) x0 = y0 = x1 = y1 = 0;
    const w = x1 - x0 + 1, h = y1 - y0 + 1, m = w * h, f = { w, h, ax: X0 - x0, ay: Y0 - y0, fin: k >= 1.5 ? 1 : 0, mat: new Uint8Array(m), tone: new Uint8Array(m), nx: new Int8Array(m), ny: new Int8Array(m), flag: new Uint8Array(m), rgb: new Uint32Array(m) }, G = max(2, round(3 * kk));
    const plein = (x, y) => (x >= 0 && y >= 0 && x < L && y < V && px[y * L + x] ? 1 : 0);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y + y0) * L + x + x0, j = y * w + x, c = px[i]; if (!c) continue; f.mat[j] = 1; f.rgb[j] = c; f.tone[j] = 20 + ((c & 255) * .3 + ((c >> 8) & 255) * .59 + ((c >> 16) & 255) * .11) / 255 * 200; const X = x + x0, Y = y + y0; if (fl[i]) { f.flag[j] = EMIT; continue; } const gx = plein(X + 1, Y) + plein(X + G, Y) - plein(X - 1, Y) - plein(X - G, Y), gy = plein(X, Y + 1) + plein(X, Y + G) - plein(X, Y - 1) - plein(X, Y - G); f.nx[j] = -gx * 48; f.ny[j] = -gy * 48; if (lib[i] > 1 && lib[i] < 5 && (!plein(X - 1, Y) || !plein(X, Y - 1))) f.flag[j] |= RIM; }
    const tete = repere(A.tete[0], A.tete[1] + 5), main = repere(A.main[0], A.main[1]); f.meta = { head: tete, eye: repere(A.tete[0], A.tete[1]), mouth: [tete[0], tete[1] - 1], hand: main, chest: [round(px0 + lean * haut * .55), round(py0 - haut * .58)], wa: p.wa, len: 8 }; return f;
  }

  /* ---------- la patine : les Divins dessinés au crayon prennent l'air de ceux de la planche ----------
     couleurs éteintes, ombres profondes et froides, clairs chauds comme sous une torche, matière qui a vécu ; ce qui se tient derrière eux recule dans le noir */
  RIG.patiner = (f, P, k, force = 1) => {
    const n = f.w * f.h, rgb = new Uint32Array(n), dx = P.ox - f.ax, dy = P.oy - f.ay, haut = f.ay || 1, nue = Object.assign({}, f); RIG.draw(rgb, f.w, f.h, nue, f.ax, f.ay, {});
    for (let i = 0; i < n; i++) {
      const c = rgb[i]; if (!c) continue; const x = i % f.w, y = (i / f.w) | 0, vif = f.flag[i] & EMIT, trait = f.flag[i] & RIG.LINE, loin = P.derriere && P.ord[(y + dy) * P.w + x + dx] <= P.derriere; let r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255; const l = r * .3 + g * .59 + b * .11;
      const X = x - f.ax, Y = y - f.ay, use = 1 + (noise(X * .23 + 40, Y * .2 + 90) - .5) * .4 + (hash2(X + 300, Y + 500) - .5) * .17;
      if (vif) { const gros = l > 60 && f.flag[i - 1] & f.flag[i + 1] & EMIT, q = loin ? .4 : gros ? .42 : .16, z = (loin ? .55 : gros ? .7 : .95) * (gros || loin ? use : 1); r = lerp(r, l, q) * z; g = lerp(g, l, q) * z * .97; b = lerp(b, l, q) * z * .92; if (loin) f.flag[i] &= ~EMIT; }
      else {
        /* un vrai volume : la torche est en haut à gauche, l'autre côté tombe dans l'ombre */
        const u = l / 255, nx = f.nx[i] / 127, ny = f.ny[i] / 127, jour = trait ? .52 : clamp(.8 - nx * .3 - ny * .24, .42, 1.16) * (.66 + .42 * u) * (loin ? .56 : 1), sat = trait ? .5 : loin ? .62 : .5, sol = 1 - .34 * clamp(1 + Y / (haut * .5), 0, 1), z = jour * (trait ? 1 : use) * sol, chaud = trait ? 0 : clamp(-nx * .5 - ny * .3, -.4, .5);
        r = lerp(r, l, sat) * z * (1.02 + .16 * chaud) + 6 * (1 - u); g = lerp(g, l, sat) * z * (.97 + .04 * chaud) + 5 * (1 - u); b = lerp(b, l, sat) * z * (.93 - .22 * chaud) + 9 * (1 - u);
      }
      if (force < 1) { const e = force * (vif ? .5 : 1); r = lerp(c & 255, r, e); g = lerp((c >> 8) & 255, g, e); b = lerp((c >> 16) & 255, b, e); }
      rgb[i] = u32(r, g, b);
    }
    f.rgb = rgb; f.pal = undefined; return f;
  };

  RIG.IMAGES = ART;
  RIG.image = (id, d) => {
    if (ART[id]) throw new Error('image déjà inscrite : ' + id); ART[id] = d; const s = d.e, corps = d.pied[1] * s, large = min(40, d.l * s * .4);
    ACTORS['r-image-' + id] = { recrue: true, image: id, pen: [8, 8, 4, 4], light: [.5, -.7, .55], rim: [-1, -1], fight: { front: 13, hit: [2, round(corps * .5)], reach: 30, shadow: [round(large), 7, 0], chips: [d.fx[2], d.fx[3]] }, clips: RC.gestes(d.flotte ? 'flotte' : 'pas', { haut: d.flotte ? 3 : 9 }), draw() { throw new Error('une image ne se dessine pas au crayon'); }, cuire: (clip, t, p, k) => anime(id, clip, t, p, k) };
  };
});
