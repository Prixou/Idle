/* L'icône du jeu, tirée du portrait d'Ilan : node outils/icone.js [dossier]   (par défaut assets/icons) */
'use strict';
const path = require('path'), D = require('./dessin.js'), DATA = D.donnees(), RIG = D.charge(), DOS = process.argv[2] || path.join(__dirname, '../assets/icons');
const T4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], trame = (x, y) => T4[(y & 3) * 4 + (x & 3)] / 16, rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const FEU = ['#120810', '#1f0c16', '#36101a', '#5a1a1c', '#8c2f1c', '#c4541e', '#ee8a2a', '#ffc04a', '#ffe48a'].map(rgb);
/* n : côté en pixels d'art ; b : taille du buste ; le feu derrière lui, des étincelles autour */
function icone(n, b) {
  const px = new Uint8Array(n * n * 4), pose = (x, y, c, a = 255) => { if (x < 0 || y < 0 || x >= n || y >= n || !a) return; const i = (y * n + x) * 4; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x + .5) / n - .5, v = (y + .5) / n - .56, d = Math.hypot(u, v * .94), a = Math.atan2(v, u), rayon = Math.pow(Math.max(0, Math.cos(a * 7 + .5)), 3) * .16; const k = Math.max(0, Math.min(8, (1 - d * 1.72 + rayon * (d > .2 ? 1 : 0)) * 8 + (trame(x, y) - .5) * .95));
    pose(x, y, FEU[Math.round(k)]);
  }
  const im = RIG.JOBS.portrait('ilan', 'fier', b, DATA.allures.ilan), p = new Uint8Array(im.px.buffer || im.px, im.px.byteOffset || 0, im.w * im.h * 4), ox = Math.round((n - im.w) / 2), oy = n - im.h;
  // un liseré sombre autour du buste, puis une lumière de forge sur les bords
  const plein = (x, y) => x >= 0 && y >= 0 && x < im.w && y < im.h && p[(y * im.w + x) * 4 + 3] > 127;
  for (let y = -1; y <= im.h; y++) for (let x = -1; x <= im.w; x++) if (!plein(x, y) && (plein(x + 1, y) || plein(x - 1, y) || plein(x, y + 1) || plein(x, y - 1))) pose(x + ox, y + oy, [18, 6, 12]);
  // les épaules et l'écharpe continuent jusqu'au bord de l'image
  for (let y = 0; y < im.h; y++) for (const [bx, d] of [[0, -1], [im.w - 1, 1]]) if (plein(bx, y)) { const i = (y * im.w + bx) * 4; for (let k = 1; k <= n; k++) pose(bx + ox + d * k, y + oy, [p[i], p[i + 1], p[i + 2]]); }
  for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) if (plein(x, y)) { const i = (y * im.w + x) * 4; pose(x + ox, y + oy, [p[i], p[i + 1], p[i + 2]]); }
  for (const [x, y, g] of [[.12, .3, 1], [.18, .62, 0], [.86, .24, 1], [.9, .55, 0], [.8, .1, 0], [.26, .1, 0], [.07, .82, 0], [.94, .78, 1]]) { const X = Math.round(x * n), Y = Math.round(y * n); pose(X, Y, [255, 244, 196]); if (g) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) pose(X + i, Y + j, [255, 176, 66]); }
  return { w: n, h: n, px };
}
const coupe = (im, n) => { const o = (im.w - n) / 2 | 0, px = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) px.set(im.px.subarray(((y + o) * im.w + o) * 4, ((y + o) * im.w + o + n) * 4), y * n * 4); return { w: n, h: n, px }; };
const ecrit = (nom, im, z) => { D.png(path.join(DOS, nom), im.w, im.h, im.px, z); console.log(nom, im.w * z); };
const g = icone(64, 64); ecrit('icon-512.png', g, 8); ecrit('icon-192.png', g, 3); ecrit('apple-touch-icon.png', coupe(g, 60), 3); ecrit('icon-maskable-512.png', icone(128, 96), 4);
