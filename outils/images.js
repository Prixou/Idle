/* images.js : des images détourées (outils/images/*.png) aux fichiers que lit le jeu (src/gfx/recrues-images-*.js).
     node outils/images.js            → tout refaire
   Pour ajouter un personnage : poser nom.png dans outils/images, écrire sa ligne dans outils/images/liste.js (ou ombres.js), relancer, puis « node outils/livrer.js ».
   64 couleurs au plus par image, un caractère par pixel ; « ! » + deux caractères : autant de pixels vides. */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), DOS = path.join(__dirname, 'images'), SRC = path.join(__dirname, '..', 'src', 'gfx');
const ALPHA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_', COUCHES = ['corps', 'sol', 'vol', 'bras', 'bras2'];

function png(f) { // PNG 8 bits, couleur + alpha, sans entrelacement
  const b = fs.readFileSync(f), I = []; let p = 8, w = 0, h = 0; while (p < b.length) { const n = b.readUInt32BE(p), t = b.toString('latin1', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + n); if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); if (d[8] !== 8 || d[9] !== 6 || d[12]) throw new Error(f + ' : il faut un PNG 8 bits avec transparence, sans entrelacement'); } else if (t === 'IDAT') I.push(d); p += n + 12; }
  const r = zlib.inflateSync(Buffer.concat(I)), o = new Uint8Array(w * h * 4), s = w * 4; let q = 0;
  for (let y = 0; y < h; y++) { const t = r[q++]; for (let x = 0; x < s; x++) { const a = x > 3 ? o[y * s + x - 4] : 0, u = y ? o[(y - 1) * s + x] : 0, c = x > 3 && y ? o[(y - 1) * s + x - 4] : 0, pa = Math.abs(u - c), pb = Math.abs(a - c), pc = Math.abs(a + u - 2 * c); o[y * s + x] = r[q++] + (t === 1 ? a : t === 2 ? u : t === 3 ? (a + u) >> 1 : t === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? u : c) : 0); } }
  return { w, h, px: o };
}
const dedans = (p, x, y) => { let k = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > y !== p[j + 1] > y && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) k = !k; return k; };
/* n couleurs qui résument des pixels : k-moyennes, départ étalé sur les plus différentes */
function resume(P, n) {
  if (!P.length) return []; const D = (a, b) => { const r = a[0] - b[0], g = a[1] - b[1], c = a[2] - b[2]; return 2 * r * r + 4 * g * g + 3 * c * c; }, S = P.length > 9000 ? P.filter((_, i) => i % Math.ceil(P.length / 9000) === 0) : P;
  const m = [0, 1, 2].map((k) => S.reduce((s, p) => s + p[k], 0) / S.length), C = [S.reduce((a, b) => (D(b, m) < D(a, m) ? b : a)).slice()], L = S.map((p) => D(p, C[0])); while (C.length < n) { let t = 0, w = -1; for (let i = 0; i < S.length; i++) if (L[i] > w) { w = L[i]; t = i; } if (w < 40) break; C.push(S[t].slice()); for (let i = 0; i < S.length; i++) L[i] = Math.min(L[i], D(S[i], S[t])); }
  for (let e = 0; e < 14; e++) { const A = C.map(() => [0, 0, 0, 0]); for (const p of S) { let b = 0, v = 1e9; for (let i = 0; i < C.length; i++) { const d = D(p, C[i]); if (d < v) { v = d; b = i; } } const a = A[b]; a[0] += p[0]; a[1] += p[1]; a[2] += p[2]; a[3]++; } A.forEach((a, i) => { if (a[3]) C[i] = [a[0] / a[3], a[1] / a[3], a[2] / a[3]]; }); }
  return C.map((c) => c.map(Math.round));
}
function encoder(id, d) {
  const { w, h, px } = png(path.join(DOS, id + '.png')), n = w * h, C = new Uint8Array(n), E = new Uint8Array(n), X = (i) => [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]];
  for (let i = 0; i < n; i++) { const a = px[i * 4 + 3]; if (!a) continue; const x = i % w, y = (i / w) | 0, dans = (l) => (l || []).some((p) => dedans(p, x + .5, y + .5)); let c = a === 254 ? 2 : a === 253 ? 3 : 1; if (c === 1) { if (d.bras && dans([d.bras.p])) c = 4; else if (d.bras2 && dans([d.bras2.p])) c = 5; else if (dans(d.sol)) c = 2; else if (dans(d.vol)) c = 3; } C[i] = c; if (d.lueur && d.lueur(...X(i), x, y)) E[i] = 1; }
  /* les éclats qui flottent autour d'une lame la suivent : un petit îlot du corps, à deux pixels d'un bras, est à ce bras */
  if (d.bras || d.bras2) { const vu = new Uint8Array(n); for (let i = 0; i < n; i++) { if (C[i] !== 1 || vu[i]) continue; const l = [i]; vu[i] = 1; for (let q = 0; q < l.length; q++) { const x = l[q] % w, y = (l[q] / w) | 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const X2 = x + a, Y2 = y + b, j = Y2 * w + X2; if (X2 >= 0 && Y2 >= 0 && X2 < w && Y2 < h && C[j] === 1 && !vu[j]) { vu[j] = 1; l.push(j); } } }
    if (l.length > 60) continue; const pres = [0, 0, 0, 0, 0, 0]; for (const k of l) { const x = k % w, y = (k / w) | 0; for (let b = -4; b < 5; b++) for (let a = -4; a < 5; a++) { const X2 = x + a, Y2 = y + b; if (X2 >= 0 && Y2 >= 0 && X2 < w && Y2 < h && C[Y2 * w + X2] > 3) pres[C[Y2 * w + X2]]++; } } const c = pres[4] >= pres[5] ? 4 : 5; if (pres[c]) for (const k of l) C[k] = c; } }
  const vif = [], mat = []; for (let i = 0; i < n; i++) if (C[i]) (E[i] ? vif : mat).push(X(i)); const PV = resume(vif, 14), PM = resume(mat, 64 - PV.length), P = [...PV, ...PM];
  const pris = (c, e) => { let b = 0, v = 1e9; for (let i = e ? 0 : PV.length; i < (e ? PV.length : P.length); i++) { const q = P[i], r = c[0] - q[0], g = c[1] - q[1], u = c[2] - q[2], z = 2 * r * r + 4 * g * g + 3 * u * u; if (z < v) { v = z; b = i; } } return b; };
  const I = new Uint8Array(n); for (let i = 0; i < n; i++) if (C[i]) I[i] = pris(X(i), E[i]);
  const couche = (c) => { let s = '', v = 0, vu = false; const vide = () => { while (v > 0) { const k = Math.min(v, 4095); s += '!' + ALPHA[k >> 6] + ALPHA[k & 63]; v -= k; } }; for (let i = 0; i < n; i++) if (C[i] === c) { vide(); s += ALPHA[I[i]]; vu = true; } else v++; return vu ? s : ''; };
  const o = { l: w, h, e: d.e, pied: d.pied, tete: d.tete, yeux: d.yeux, main: d.main, souple: d.souple, jambes: d.jambes, flotte: d.flotte, fixe: d.fixe, fx: d.fx, v: PV.length || undefined }; for (const k of ['bras', 'bras2']) if (d[k]) o[k] = { o: d[k].o, a: d[k].a, trou: d[k].trou };
  o.pal = P.map((c) => c.map((v) => v.toString(16).padStart(2, '0')).join('')).join(''); o.c = {}; COUCHES.forEach((k, i) => { const s = couche(i + 1); if (s) o.c[k] = s; }); return o;
}
const js = (v) => (typeof v === 'string' ? `'${v}'` : Array.isArray(v) ? '[' + v.map(js).join(', ') + ']' : v && typeof v === 'object' ? '{ ' + Object.keys(v).filter((k) => v[k] !== undefined).map((k) => k + ': ' + js(v[k])).join(', ') + ' }' : String(v));
module.exports = { png };
if (require.main === module) for (const [liste, sortie, quoi] of [['liste.js', 'recrues-images-dieux.js', 'les seize dieux de l’Olympe, d’après la planche « Le panthéon grec, sombre et ancien »'], ['ombres.js', 'recrues-images-ombres.js', 'la Compagnie des Ombres']]) {
  if (!fs.existsSync(path.join(DOS, liste))) continue; const L = require(path.join(DOS, liste)), l = Object.keys(L).map((id) => `  image('${id}', ${js(encoder(id, L[id]))});`);
  fs.writeFileSync(path.join(SRC, sortie), `/* ${sortie} : ${quoi}. Fichier écrit par « node outils/images.js » : ne pas le retoucher à la main, voir outils/images/. */\nRIGMOD(function (root) {\n  'use strict';\n  const image = root.RIG.image;\n${l.join('\n')}\n});\n`); console.log(sortie, l.length + ' images', Math.round(fs.statSync(path.join(SRC, sortie)).size / 1024) + ' ko');
}
