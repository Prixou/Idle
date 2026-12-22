/* decor-nid.js : le Nid du Ver-Étoile, un cratère vitrifié ouvert sur le ciel. calme : l'étoile brisée palpite et éclaire tout.
   boss : elle est morte, les parois sont tombées, la nébuleuse descend jusqu'au sol et les cailloux montent. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Surf, c32, rng, noise, fbm, bayer, clamp, DECOR } = RIG, { plus, cale } = DECOR, TAU = Math.PI * 2;

  const CALME = {
    ciel: ['#0a0720', '#100b30', '#191042', '#251655', '#371e69', '#52287c', '#77348b', '#a34893', '#d06f97'], etoile: '#e6dcff',
    roc: ['#0c0823', '#140d33', '#1e1546', '#2c1d5b', '#412a72', '#5f3b8a', '#8c57a3', '#d08fb6'], pres: ['#060414', '#0c0820', '#140e30', '#1f1644', '#2e205a', '#463073', '#754b93', '#e39bb4'],
    cri: ['#1c0f45', '#33186a', '#54258f', '#8237ab', '#bd55bd', '#ee8fcc', '#ffd8e6'], cri2: ['#0b1a46', '#12306a', '#1c5090', '#2f7fb0', '#5cb6c8', '#a5ead8', '#eafff0'],
    oeuf: ['#2b1a4e', '#4a2c68', '#74477e', '#a87092', '#dba6a4', '#f7dcc0', '#fff6e0'], creux: ['#180a30', '#2e1048', '#561a5e', '#8c2a6c', '#d05078'], mue: ['#1c1240', '#3a2868', '#5e4688', '#8f74a4', '#c8aebc', '#f6e2d4'],
    or: ['#6a2414', '#b4481a', '#ee8a24', '#ffc84e', '#fff3b4'], astre: ['#7a2a1c', '#d0641e', '#ffa832', '#ffdc78', '#fffbe0'],
    sol: ['#0c0823', '#171036', '#23194b', '#352562', '#4d367a', '#72508f', '#b27aa2', '#f0b8b2'], front: ['#04030f', '#090618', '#120c28', '#21163f'],
    light: [255, 176, 196], glow: '#ffcf6a', litter: ['#dba6a4', '#54258f'], dust: ['#4d367a', '#b27aa2'], shade: '#05021a', fog: '#b05aa0', shaft: '#ffc890', air: ['etoiles', 'poussiere'],
  };
  const BOSS = {
    ciel: ['#0c0626', '#190a3c', '#2e0f56', '#4e166e', '#7c2180', '#b2348a', '#e25c8e', '#ff9a94', '#ffd2a4'], etoile: '#fff2dc',
    roc: ['#0e0628', '#180a38', '#260f4a', '#3a165e', '#551f72', '#7a2d84', '#b04a92', '#ff9aa0'], pres: ['#060314', '#0b0620', '#130a2f', '#1f1042', '#301858', '#4b2470', '#8a3a88', '#ff9ca4'],
    cri: ['#1a0a44', '#2f1068', '#54188c', '#8a2aa6', '#cc4ab2', '#ff86ba', '#ffdcd8'], cri2: ['#0a1444', '#102a6c', '#184c94', '#2a80b4', '#58c0ca', '#aef4da', '#f2fff0'],
    oeuf: ['#200e42', '#3a1858', '#62286e', '#98427e', '#d46e8c', '#ffb09c', '#ffe6c4'], creux: ['#10061f', '#1e0a34', '#380f4a', '#5c1a5e', '#8c2c70'], mue: ['#120a30', '#22124a', '#3c1f66', '#663784', '#a85e98', '#f0a4a8'],
    or: ['#3c1430', '#6a2038', '#a03c3c', '#d87048', '#ffb870'], astre: ['#0c0820', '#171030', '#241a44', '#3a2a5c', '#6a4a80'],
    sol: ['#0d0626', '#1a0c3a', '#2a124e', '#431c64', '#642a78', '#96408a', '#dc6c94', '#ffb8a4'], front: ['#040210', '#080418', '#110828', '#231040'],
    light: [255, 214, 150], glow: '#ffe08a', litter: ['#8a3a88', '#98427e'], dust: ['#642a78', '#dc6c94'], shade: '#040116', fog: '#ff7a9c', shaft: '#ffc6a8', air: ['etoiles', 'runes'],
  };
  const base = (up) => 60 + (up > 0 ? up / .3 : up / .62); // l'étoile est accrochée au sol, pas au ciel : toujours à H − 90

  /* le ciel : nébuleuse en nappes tordues, tons francs ; au boss, un bras de lumière le traverse */
  function ciel(M, { W, H, moon: [mx, my] }) {
    const s = new Surf(W, H, false), P = M.ciel, n = P.length, boss = M === BOSS, r = rng(4), cy = boss ? my - 34 : my - 8, R = boss ? 96 + plus(H) * .34 : 72;
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      const a = fbm(x * .017 + 2, y * .021 + 7), b = noise(x * .034 + a * 5, y * .05 + a * 4), dx = x - mx, dy = y - cy, d = Math.hypot(dx * (boss ? .8 : .66), dy * (boss ? 1 : .8)) / R, bras = Math.max(0, 1 - Math.abs((boss ? dy : dy + 52) + dx * (boss ? .55 : -.5) + (a - .5) * 70) / (boss ? 46 : 40));
      const v = Math.max(0, 1 - d) * (boss ? .74 : .66) + (b - .46) * .5 + (a - .5) * .5 + bras * (boss ? .34 : .5) + .1; s.px[y * W + x] = c32(P[clamp(Math.floor((v + (bayer(x, y) - .5) * .045) * n), 0, n - 1)]);
    }
    for (let i = 0; i < W * H / 420; i++) { const x = r() * W | 0, y = r() * H | 0, b = r(); s.mixAt(x, y, M.etoile, .25 + b * .6); if (b > .9) for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) s.mixAt(x + p, y + q, M.etoile, .3); }
    return s;
  }
  function etoiles(M) { const s = new Surf(260, 230), r = rng(15); for (let i = 0; i < 74; i++) { const x = r() * 260 | 0, y = r() * 230 | 0, b = r(); s.set(x, y, M.etoile); if (b > .84) { for (const k of [-2, -1, 1, 2]) { s.mixAt(x + k, y, M.etoile, Math.abs(k) > 1 ? .35 : .7); s.mixAt(x, y + k, M.etoile, Math.abs(k) > 1 ? .35 : .7); } } else if (b < .5) s.px[y * 260 + x] = (s.px[y * 260 + x] & 0xffffff | 0x90000000) >>> 0; } return s; }

  /* un cristal : prisme à trois faces, pointe taillée, éclats internes. a : direction ; lit : côté de la lumière */
  function cristal(s, x, y, a, L, w, P, lit, sd = 1) {
    const ca = Math.cos(a), sa = Math.sin(a), n = P.length, R = Math.ceil(L + w), px = -sa, py = ca, c = px * lit > 0 || (px === 0 && lit > 0) ? 1 : -1;
    for (let Y = Math.floor(y - R); Y <= y + R; Y++) for (let X = Math.floor(x - R); X <= x + R; X++) {
      const dx = X + .5 - x, dy = Y + .5 - y, v = dx * ca + dy * sa, u0 = (dx * px + dy * py) * c; if (v < 0 || v > L) continue; const t = v > L - w * 1.5 ? (L - v) / (w * 1.5) : 1, h = w * t * (.82 + .18 * Math.min(1, v / L * 2)); if (Math.abs(u0) > h) continue;
      const u = u0 / w, bord = h - Math.abs(u0), f = v / L; let q = u > .3 * t + .05 ? 4.1 : u > -.42 * t ? 2.5 : 1.1; q += (f - .5) * 1.8 + (t < 1 ? (u > 0 ? .9 : -.3) : 0) + (noise(v * .16 + sd * 9, u * 2 + sd) - .5) * 1.7;
      const st = (v + u0 * 1.4 + sd * 7) % 19; if (st < 1.4 && u > -.4) q += 1.5; if (bord < 1) q = u0 > 0 ? n - 1.2 : .2; else if (Math.abs(u0 - w * .3 * t) < .7) q = Math.max(q, 4.7);
      s.set(X, Y, P[clamp(Math.floor(q), 0, n - 1)]);
    }
  }
  function grappe(s, r, x, y, n, L, w, P, lit, ouv = 1.1) { const C = []; for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0; C.push([x + u * w * n * .42, -Math.PI / 2 + u * ouv * .6 + (r() - .5) * .25, L * (1 - Math.abs(u) * .5) * (.75 + r() * .4), w * (.6 + r() * .5), r()]); } C.sort((a, b) => b[2] - a[2]); for (const [X, a, l, q, k] of C) cristal(s, X, y, a, l, q, P, lit, k * 40); }

  /* paroi du cratère : orgues vitrifiées en marches, crête cassée, coulées d'or */
  function paroi(M, { H }) {
    const bas = M === BOSS, up = plus(H) * (bas ? .1 : .5) | 0, W = 340, h = 122 + up, s = new Surf(W, h), r = rng(8), P = M.roc; let k = 0; const crete = [];
    for (let x = 0; x < W; k++) {
      const w = Math.min(W - x, 6 + r() * 9 | 0), u = (x + w / 2) / W * TAU, top = clamp((bas ? 66 : 38) + up * .3 + Math.cos(u) * (bas ? 14 : 26 + up * .28) + Math.sin(u * 3 + 1) * 8 + (r() - .5) * 20, 3, h - 34) | 0, sd = r() * 90, lit = u < Math.PI ? -1 : 1, pente = lit * (.5 + r() * 1.3), casse = r() * w; crete.push([x, w, top]);
      for (let i = 0; i < w; i++) for (let haut = Math.max(0, Math.round(top + (i - w / 2) * pente + (i > casse ? 4 * lit : 0))), y = haut; y < h; y++) {
        const f = (lit > 0 ? w - 1 - i : i) / w, c = Math.floor((y + sd * 3 + i * .9 * lit) / 31), g = noise(c * 7 + sd, 3); let q = 2.3 - f * 2.2 + g * 1.9 + (noise(x + i + sd, y * .12) - .5) * 1.1 - (y - top) / h * .8; const m = (y + sd * 3 + i * .9 * lit + 62) % 31;
        if (y - haut < 2) q = 6 + (f < .4 ? 1 : 0); else if (f < .1) q += m < 19 ? 2.2 : .8; else if (m < 1.2) q += 1.2; else if (m > 29.6) q -= 1.4; if (f > .88) q = 0; s.set(x + i, y, P[clamp(Math.floor(q), 0, 7)]);
      } x += w;
    }
    for (const [j, l] of [[3, 1], [11, .8], [18, 1], [25, .9]]) { const c = crete[j % crete.length]; let x = c[0] + c[1] / 2; for (let y = c[2] - 1; y < c[2] + (h - c[2]) * l; y++) { x += (noise(y * .13, j) - .5) * .9; const w = 1.4 + noise(y * .1, j + 5) * 2.6; for (let i = -w - 1; i <= w + 1; i++) { const d = Math.abs(i) / w; s.set(x + i, y, M.or[d > 1 ? 0 : d > .7 ? 1 : d > .35 ? 2 : noise(y * .35, j) > .4 ? 4 : 3]); } } s.rect(x - 7, h - 2, 15, 2, M.or[2]); s.rect(x - 4, h - 3, 9, 2, M.or[3]); }
    for (let y = h - 50; y < h; y++) for (let x = 0; x < W; x++) if (s.get(x, y)) s.mixAt(x, y, M.fog, Math.max(0, Math.floor(((y - h + 50) / 50 + (bayer(x, y) - .5) * .14) * 5)) / 5 * (bas ? .5 : .36));
    return s;
  }
  /* coquille : un œuf ouvert comme un œuf à la coque. L'ouverture est une ellipse dentée : bord avant, creux luisant, bord arrière.
     coupe : hauteur de l'ouverture (−1 haut, 0 milieu) ; pen : inclinaison */
  function coquille(s, cx, by, rx, ry, M, lit, sd, coupe, pen = 0) {
    const O = M.oeuf, C = M.creux, cy = by - ry * .78, larg = Math.sqrt(1 - coupe * coupe), dent = (u, k) => { const p = u * 3.4 + sd + k * 1.7, i = Math.floor(p), g = p - i; return -(1 - Math.abs(g * 2 - 1)) * (.3 + noise(i * 3.7, k * 5 + sd)) * ry * .3; };
    for (let y = -ry * 1.5 | 0; y <= ry * .78; y++) for (let x = -rx; x <= rx; x++) {
      const v = y / ry, u = x / rx, d = Math.hypot(u * (v < 0 ? 1 - v * .12 : 1), v), w = clamp(1 - (u / larg) ** 2, 0, 1), o = Math.sqrt(w) * ry * .19, axe = ry * coupe + u * pen * ry, av = axe + o + dent(u, 1), ar = axe - o + dent(u, 2) * .8;
      if (y < av) { if (Math.abs(u) > larg || y < ar) continue; const e = y - ar; s.set(cx + x, cy + y, e < 1.6 ? O[u * lit > 0 ? 5 : 4] : C[clamp(Math.floor(3.4 - e / ry * 5 + u * lit * 1.4 + (bayer(x, y) - .5) * .4), 0, 4)]); continue; }
      if (d > 1) continue; let q = 3.3 + u * lit * 2 - v * 1.5 - d * d * 1.1 + (bayer(x, y) - .5) * .3;
      for (let k = 0; k < 9; k++) { const a = noise(k * 5.3 + sd, 1) * 2.4 - 1.2, b = noise(k * 3.1 + sd, 6) * 1.7 - .6, z = .06 + noise(k, sd) * .13; if (Math.hypot((u - a) / z, (v - b) / z * .7) < 1) q -= 1.3; } // taches
      if (d > .95) q = u * lit > .2 ? 4.7 : .4; if (y - av < 1.7) q = u * lit > -.2 ? 6 : 5; s.set(cx + x, cy + y, O[clamp(Math.floor(q), 0, 6)]);
    }
    let x = cx + rx * .1 * lit, y = cy + ry * (coupe + .2); for (let i = 0; i < ry * .75; i++) { if (i % 6 === 0) x += (noise(i, sd) - .5) * 7; x += (noise(i * .5, sd) - .5) * 2.4; y++; s.set(x, y, O[0]); s.set(x + lit, y, O[5]); } // fêlure
  }
  /* mue du ver : arceaux d'anneaux qui s'éloignent, peau tendue entre eux, piquants */
  function anneau(s, cx, by, rx, ry, e, P, lit, sd) {
    for (let y = -ry - e - 6; y <= 0; y++) for (let x = -rx - e - 6 | 0; x <= rx + e + 6; x++) {
      const a = Math.atan2(y / ry, x / rx), R = Math.hypot(x / rx, y / ry), k = (R - 1) * (rx * Math.abs(Math.cos(a)) + ry * Math.abs(Math.sin(a))), g = (a + Math.PI) * 5.1 + sd, m = g - Math.floor(g), pi = e + 1 + Math.max(0, 1 - Math.abs(m - .3) * 7) * 7;
      if (k < -e || k > pi) continue; let q = 2.4 - k / e * -1.1 + (Math.cos(a) * lit) * .9 + (m < .16 ? 1.5 : m > .86 ? -1.6 : 0) + (noise(a * 9, k * .4 + sd) - .5); if (k > e) q = 3.6 + (Math.cos(a) * lit > 0 ? 1 : -1); if (k < -e + 1.2) q = .4; s.set(cx + x, by + y, P[clamp(Math.floor(q), 0, 5)]);
    }
  }
  function reliefs(M, { H }) { // le plan du nid : mue, œufs, cristaux
    const W = 420, h = 128, s = new Surf(W, h), r = rng(40), B = h; const lit = (x) => (x < 118 || x > 330 ? 1 : -1);
    for (const [x, rx, ry, e, sd] of [[148, 17, 46, 4, .3], [124, 23, 64, 5, .7], [92, 30, 84, 7, .1]]) anneau(s, x, B, rx, ry, e, M.mue, 1, sd);
    grappe(s, r, 236, B, 5, 46, 6, M.cri, -1); coquille(s, 201, B, 25, 38, M, -1, 3.3, -.25, -.22);
    grappe(s, r, 352, B, 6, 66, 8, M.cri2, 1); coquille(s, 303, B, 38, 56, M, -1, 7.1, -.42, .2); coquille(s, 390, B, 17, 24, M, 1, 1.7, .1, .3); grappe(s, r, 8, B, 3, 24, 5, M.cri, 1);
    for (let i = 0; i < 26; i++) { const x = r() * W, w = 2 + r() * 5, k = r(); cristal(s, x, B, -1.57 + (r() - .5) * 1.3, 4 + r() * 10, w * .5, k < .6 ? M.oeuf : M.cri, lit(x), i); }
    for (let y = B - 44; y < B; y++) for (let x = 0; x < W; x++) if (s.get(x, y)) s.mixAt(x, y, M.fog, Math.max(0, Math.floor(((y - B + 44) / 44 + (bayer(x, y) - .5) * .12) * 4)) / 4 * .3);
    return s;
  }
  /* l'étoile brisée : un noyau fendu et ses éclats, tenus autour de lui par ce qui lui reste de poids */
  function astre(M) {
    const W = 92, s = new Surf(W, W, false), A = M.astre, c = 46, r = rng(6), mort = M === BOSS;
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + (r() - .5) * .3, d = 14 + r() * 3, l = (i % 3 ? 11 : 20) + r() * 7; cristal(s, c + Math.cos(a) * d, c + Math.sin(a) * d, a, l, 3.6 + r() * 1.6, [A[0], A[0], A[1], A[1], A[2], A[3], A[4]], Math.cos(a) > 0 ? -1 : 1, i); }
    for (let y = -18; y <= 18; y++) for (let x = -18; x <= 18; x++) { const d = Math.hypot(x, y) + (noise(Math.atan2(y, x) * 3 + 9, 2) - .5) * 5; if (d > 17) continue; let q = mort ? 1.6 - (x + y) * .06 + (noise(x * .3, y * .3 + 5) - .5) * 2 : 4.9 - d * .17 + (noise(x * .22 + 3, y * .22) - .5) * 1.6; s.set(c + x, c + y, A[clamp(Math.floor(q), 0, 4)]); }
    for (const [a, l] of [[.5, 17], [2.3, 16], [3.9, 15], [5.3, 18]]) { let x = c, y = c, b = a; for (let i = 0; i < l; i++) { b += (r() - .5) * .9; x += Math.cos(a * .4 + b * .6); y += Math.sin(a * .4 + b * .6); s.set(x, y, mort ? M.or[i < 5 ? 3 : 1] : A[0]); s.set(x + 1, y, A[mort ? 0 : 1]); } }
    return s;
  }
  /* bord de l'écran. g 0 : pilier d'orgues qui file vers le haut, cristaux à sa base ; g 1 : cristaux géants, dont un vient du ciel */
  function bord(M, g, lit, { H }) {
    const up = plus(H), W = 120, s = new Surf(W, 150 + up, false), r = rng(g ? 9 : 3), P = M.pres, B = up + 132, S = (x) => (lit > 0 ? x : W - x);
    if (!g) { for (const [x0, w, t] of [[32, 11, 0], [43, 13, 0], [70, 9, .16], [56, 14, 0], [79, 6, .5]]) { const top = t * B | 0, sd = r() * 60, larg = (y) => w + 3 + (noise(sd, y * .05) - .5) * 3 + Math.max(0, (y - B + 24) * .16); for (let y = top; y < 150 + up; y++) { const L = Math.round(larg(y)), xa = Math.round(S(x0 + w / 2) - L / 2); for (let i = 0; i < L; i++) { const f = (lit > 0 ? L - 1 - i : i) / L, m = (y + sd + i * .4) % 23, c = Math.floor((y + sd + i * .4) / 23); let q = 1 + (1 - f) * 2.6 + noise(c * 5 + sd, 1) * 1.7 - .6 + (noise((x0 + i) * .9, y * .1) - .5); if (f < .09) q = noise(sd + 4, y * .16) > .62 ? 6.9 : m < 17 ? 6 : 4.4; else if (m < 1) q = 5; else if (m > 21.8 || f > .9) q = 0; else if (m < 5 && f < .4) q += 1; s.set(xa + i, y, P[clamp(Math.floor(q), 0, 7)]); } } }
      grappe(s, r, S(74), B + 8, 4, 48, 7, M.cri, lit, 1); grappe(s, r, S(52), B + 10, 3, 26, 5, M.cri2, lit);
      let x = S(64); for (let y = 0; y < B; y++) { x += (noise(y * .11, 7) - .5) * .8; s.set(x, y, M.or[1]); s.set(x + 1, y, M.or[noise(y * .2, 2) > .45 ? 3 : 2]); s.set(x + 2, y, M.or[1]); } }
    else { for (const [x, y, a, l, w, k] of [[24, B + 6, -1.75, 118, 13, 1], [70, B + 8, -1.08, 66, 9, 0], [46, B + 8, -1.42, 100 + up * .16, 14, 0], [22, B + 8, -1.2, 62, 11, 0], [60, B + 10, -1.3, 44, 8, 1], [84, B + 8, -.8, 30, 5, 0]]) cristal(s, S(x), y, lit > 0 ? a : Math.PI - a, l, w, k ? M.cri2 : M.cri, lit, x);
      if (up > 30) for (const [x, a, l, w, k] of [[26, 1.3, up * .62, 12, 0], [48, 1.12, up * .36, 8, 1], [10, 1.5, up * .8, 11, 1]]) cristal(s, S(x), -4, lit > 0 ? a : Math.PI - a, l, w, k ? M.cri2 : M.cri, lit, x); }
    return s;
  }
  function sol(M) { // verre noir : facettes, fêlures d'or, débris de coquille
    const W = 384, H = 46, s = new Surf(W, H), r = rng(51), P = M.sol, C = []; for (let k = 0; k < 5; k++) for (let i = 0; i < 26 - k * 3; i++) { const n = 26 - k * 3; C.push([(i + (k & 1) * .5 + (r() - .5) * .7) * W / n, 6 + k * 9 + (r() - .5) * 5, r(), (r() - .5) * 2]); }
    for (let y = 3; y < H; y++) for (let x = 0; x < W; x++) { if (y < 6 + (noise(x * .2, 4) - .5) * 5) continue; let a = 1e9, b = 1e9, c = 0; for (const q of C) { let dx = Math.abs(x - q[0]); if (dx > W / 2) dx = W - dx; const dy = (y - q[1]) * 2.3; if (dy > 40 || dy < -40) continue; const d = dx * dx + dy * dy; if (d < a) { b = a; a = d; c = q; } else if (d < b) b = d; } const j = Math.sqrt(b) - Math.sqrt(a); let dx = x - c[0]; if (Math.abs(dx) > W / 2) dx -= Math.sign(dx) * W;
      let q = 1.7 + c[2] * 1.6 + dx * c[3] * .05 - (y - c[1]) * .14 + (y > 12 && y < 32 ? .6 : 0) + (noise(x * .3, y * .7) - .5) * .5; if (j < 1.1) q = 0; else if (j < 2.6 && y < c[1]) q = 5; s.set(x, y, P[clamp(Math.floor(q), 0, 6)]); }
    for (let k = 0; k < 9; k++) { let x = k * W / 9 + r() * 20, y = 8 + r() * 6, a = .3 + r() * .5; for (let i = 0; i < 40 + r() * 30; i++) { if (r() < .14) a = (r() - .3) * 1.1; x += Math.cos(a); y += Math.sin(a) * .5; if (y > 44 || y < 7) break; s.set(x, y, M.or[i % 7 < 5 ? 3 : 2]); s.set(x, y + 1, M.or[1]); if (i % 11 === 4) s.set(x + 1, y, M.or[4]); } }
    for (let i = 0; i < 44; i++) { const x = r() * W, y = 7 + r() * 36, w = 2 + r() * 4 | 0; s.rect(x, y, w, 1, M.oeuf[5]); s.rect(x + 1, y - 1, Math.max(1, w - 2), 1, M.oeuf[6]); s.rect(x, y + 1, w, 1, P[0]); }
    for (let i = 0; i < 26; i++) cristal(s, r() * W, 10 + (i % 3 === 0 ? 30 : 0) + r() * 3, -1.57 + (r() - .5) * 1.4, 4 + r() * 7, 1.6 + r() * 1.4, i & 1 ? M.cri : M.cri2, r() < .5 ? 1 : -1, i);
    return s;
  }
  function avant(M) { const W = 430, H = 52, s = new Surf(W, H), r = rng(71), F = M.front, P = [F[0], F[0], F[1], F[1], F[2], F[2], F[3]]; for (let i = 0; i < 6; i++) grappe(s, r, i * W / 6 + r() * 30, H + 4, 4 + (r() * 3 | 0), 18 + r() * 20, 5 + r() * 3, P, i & 1 ? 1 : -1, 1.6); return s; }
  function caillou(M, k) { const R = [3, 5, 8, 12][k], s = new Surf(R * 2 + 4, R * 2 + 4, false), P = M.pres, c = R + 2; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const a = Math.atan2(y, x), d = Math.hypot(x, y * 1.25) / R + (noise(Math.floor(a * 1.7 + 6) * 3.1, k) - .5) * .5; if (d > .82) continue; const f = x * .5 + y * .85; s.set(c + x, c + y, P[clamp(Math.floor(2.8 + f / R * 2.6 + (d > .5 && f > 0 ? 3 : 0) + (noise(x * .4, y * .4 + k * 5) - .5) * 1.5), 0, 7)]); } return s; } // éclairé par dessous

  const pieces = {
    ciel, etoiles, paroi, reliefs, astre, sol, avant, brumeA: (M) => DECOR.fogBand(M, 6), brumeB: (M) => DECOR.fogBand(M, 11, 256, 44, .6),
    a0: (M, o) => bord(M, 0, 1, o), a1: (M, o) => bord(M, 0, -1, o), b0: (M, o) => bord(M, 1, 1, o), b1: (M, o) => bord(M, 1, -1, o), c0: (M) => caillou(M, 0), c1: (M) => caillou(M, 1), c2: (M) => caillou(M, 2), c3: (M) => caillou(M, 3),
    rais: (M, o) => DECOR.rays(o.W, o.H, o.moon[0], o.moon[1], M.shaft, 3.7), flaque: (M, o) => DECOR.pool(o.W, o.H, Math.round(o.W * .52), o.H - 23, o.W * .42, 13, M.shaft, 17),
    vig: (M, o) => DECOR.vignette(o.W, o.H, M.shade, .74, 1), foot: (M, o) => DECOR.vignette(o.W, o.H, M.shade, .74, 2),
  };
  function compose(c, { W, H, M, moon }) {
    const up = plus(H), boss = M === BOSS, S = W - (boss ? -4 : 11), mod = (a, n) => ((a % n) + n) % n, plusf = (x, f) => { const a = x.globalAlpha; x.globalCompositeOperation = 'lighter'; f(a); x.globalAlpha = a; x.globalCompositeOperation = 'source-over'; };
    const add = (im) => (st, cam, t, oy) => plusf(st.ctx, () => st.ctx.drawImage(im, 0, oy)), hp = c.paroi.height, yp = H - 40 - hp, [mx, my] = moon;
    const defile = (st, cam, t) => { for (let k = 0; k * 230 < H; k++) st.tile(c.etoiles, k * 90 - t * (boss ? 9 : 1.5) - cam * .02, k * 230); };
    const etoile = (st, cam, t, oy) => { const x = st.ctx, mx = boss ? Math.round(W * .41) : moon[0], my = boss ? H - 116 : moon[1], b = boss ? 0 : .5 + .5 * Math.sin(t * 1.9 + Math.sin(t * .95) * .8), y = my + oy + Math.round(Math.sin(t * .7) * 2); if (!boss) plusf(x, (a) => { x.globalAlpha = a * (.5 + .4 * b); x.drawImage(RIG.glow(66, '#ff9a5a', .5), mx - 66, y - 66); }); x.drawImage(c.astre, mx - 46, y - 46); if (!boss) plusf(x, (a) => { x.globalAlpha = a * (.35 + .65 * b); x.drawImage(RIG.glow(30, '#fff0b0', .6), mx - 30, y - 30); x.drawImage(c.rais, 0, oy); }); };
    /* gouttes de métal qui descendent les coulées */
    const coulees = (st, cam, t, oy) => { if (boss) return; for (let i = 0; i < 9; i++) { const v = mod(t * (.16 + i % 3 * .05) + i * .31, 1), x = Math.round(mod(i * 41 + 11 - cam * .1, 340)); if (x > W) continue; st.ctx.fillStyle = M.or[v > .8 ? 2 : 4]; st.ctx.fillRect(x, H - 46 - Math.round((1 - v) * v * 40) + oy, 1, 1); } };
    const pierres = (n, k, v, g, dec) => (st, cam, t, oy) => { for (let i = 0; i < n; i++) { const e = H + 50, y = Math.round(e - 26 - mod(t * v * (.7 + (i * 37 % 10) / 14) + i * e / n * 1.7, e)), x = Math.round(mod(i * 67 + dec - cam * k + Math.sin(t * .6 + i) * 3, W + 40) - 20), q = c['c' + ((i + g) % 4 > g ? g : (i + g) % 4)]; if (y < H - 24) st.ctx.drawImage(q, x, y + oy); } };
    const T = [[c.a0, c.a1], [c.b0, c.b1]], bords = (st, cam, t, oy) => { const n0 = Math.floor((cam * .85 - 90) / S), y = H - 164 - up + oy; for (let n = n0; n < n0 + 4; n++) { const x = Math.round(n * S - 52 - cam * .85); if (x > W || x < -190) continue; st.ctx.drawImage(T[mod(n, 2)][x + 60 < mx ? 0 : 1], x, y); } };
    const back = [{ c: c.ciel, still: true }, defile, { c: c.paroi, k: .1, x: boss ? -30 : -8, y: yp + (boss ? 6 : 0) }, coulees, etoile, { c: c.brumeA, k: .16, y: H - 80, v: 3 }]; if (boss) back.push(pierres(9, .22, 9, 1, 30)); back.push({ c: c.reliefs, k: .34, x: -38, y: H - 168 }, { c: c.brumeB, k: .5, y: H - 72, v: -5 }); if (boss) back.push(pierres(5, .5, 17, 2, 80)); back.push(bords, { c: c.sol, k: 1, y: H - 46 }, add(c.flaque));
    return { back, front: [...(boss ? [pierres(3, 1.2, 34, 3, 20)] : []), { c: c.avant, k: 1.45, x: -24, y: H - 26 }], base: M.sol[0] };
  }
  RIG.ZONES.nid = { moods: { calme: CALME, boss: BOSS }, parts: pieces, compose: (c, o) => (o.M === BOSS ? cale(compose(c, o)) : compose(c, o)), astre: (W, up, boss) => [Math.round(W * (boss ? .6 : .53)), Math.round(base(up)) - (boss ? 40 : 0), 20] };
});
