/* Charge le dessin pur dans Node et écrit des PNG agrandis : aperçu instantané, sans navigateur.
   L'ordre des fichiers est celui de outils/banc.html, entre « dessin pur » et « page ». Un fichier absent est ignoré. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), vm = require('vm');
const RACINE = path.join(__dirname, '..');
function fichiers() { const h = fs.readFileSync(path.join(__dirname, 'banc.html'), 'utf8'), a = h.indexOf('dessin pur'), b = h.indexOf('<!-- page'); return [...h.slice(a, b).matchAll(/src="\.\.\/([^"]+)"/g)].map((m) => m[1]); }
/* un fichier de recrues en cours d'écriture ne doit pas empêcher les autres de travailler : on le signale et on continue */
function lire(p) { try { vm.runInThisContext(fs.readFileSync(p, 'utf8'), { filename: p }); } catch (e) { if (!/recrues-/.test(p)) throw e; console.error(`(ignoré : ${path.basename(p)}, ${e.message}${(e.stack || '').split('\n').find((l) => /recrues-[a-z-]+\.js:\d+/.test(l)) ? ' ' + /recrues-[a-z-]+\.js:\d+/.exec(e.stack)[0] : ''})`); } }
function charge(sauf = []) { const liste = fichiers(), i = liste.indexOf('src/gfx/recrues-tetes.js') + 1; for (const f of fs.readdirSync(path.join(RACINE, 'src/gfx')).sort()) if (/^recrues-/.test(f) && !liste.includes('src/gfx/' + f)) liste.splice(i, 0, 'src/gfx/' + f); // un nouveau fichier de recrues compte tout de suite, même avant d'être inscrit dans banc.html
  for (const f of liste) { const p = path.join(RACINE, f); if (fs.existsSync(p) && !sauf.includes(path.basename(p))) lire(p); } globalThis.RIG.SYNC = true; return globalThis.RIG; }
function donnees() { // les données, recrues comprises, dans l'ordre d'index.html (un fichier de recrues qui n'y est pas encore passe à la fin)
  const h = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8'), l = [...h.matchAll(/src="src\/data\/([a-z0-9-]+)\.js"/g)].map((m) => m[1]).filter((f) => !['textes', 'recits'].includes(f)); for (const f of fs.readdirSync(path.join(RACINE, 'src/data')).sort()) { const n = f.replace('.js', ''); if (/^recrues-/.test(n) && !l.includes(n)) l.push(n); }
  for (const f of l) { const p = path.join(RACINE, 'src/data', f + '.js'); if (fs.existsSync(p)) lire(p); } return globalThis.DATA;
}
const T = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[n] = c; }
const crc = (b) => { let c = -1; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const bloc = (t, d) => { const o = Buffer.alloc(12 + d.length); o.writeUInt32BE(d.length, 0); o.write(t, 4, 'latin1'); d.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length); return o; };
function png(fichier, w, h, px, z = 1) {
  const W = w * z, H = h * z, brut = Buffer.alloc((W * 4 + 1) * H), b = Buffer.from(px.buffer, px.byteOffset, px.byteLength);
  for (let y = 0; y < H; y++) { const r = y * (W * 4 + 1), sy = (y / z) | 0; for (let x = 0; x < W; x++) b.copy(brut, r + 1 + x * 4, (sy * w + ((x / z) | 0)) * 4, (sy * w + ((x / z) | 0)) * 4 + 4); }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 6;
  fs.writeFileSync(fichier, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ih), bloc('IDAT', zlib.deflateSync(brut, { level: 6 })), bloc('IEND', Buffer.alloc(0))]));
}
/* la même chose en 256 couleurs, bien plus légère. On fond d'abord ce qui se verra le moins : deux teintes proches, ou une teinte rare ; une gemme de dix pixels garde sa couleur */
function pngPalette(fichier, w, h, px) {
  const n = new Map(); for (const c of px) n.set(c, (n.get(c) || 0) + 1); const l = [...n].map(([c, k]) => ({ c, k, r: c & 255, g: c >> 8 & 255, b: c >> 16 & 255, de: [c] })), total = l.length, d = (a, b) => (2 * (a.r - b.r) ** 2 + 4 * (a.g - b.g) ** 2 + 3 * (a.b - b.b) ** 2) * Math.min(a.k, b.k);
  while (l.length > 256) { let m = Infinity, p = 0, q = 1; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const v = d(l[i], l[j]); if (v < m) { m = v; p = i; q = j; } } const [a, b] = l[p].k >= l[q].k ? [p, q] : [q, p]; l[a].k += l[b].k; l[a].de.push(...l[b].de); l.splice(b, 1); }
  const rang = new Map(); l.forEach((x, i) => x.de.forEach((c) => rang.set(c, i))); const brut = Buffer.alloc((w + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) brut[y * (w + 1) + 1 + x] = rang.get(px[y * w + x]); const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 3;
  fs.writeFileSync(fichier, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ih), bloc('PLTE', Buffer.from(l.flatMap((x) => [x.r, x.g, x.b]))), bloc('IDAT', zlib.deflateSync(brut, { level: 9 })), bloc('IEND', Buffer.alloc(0))])); return total;
}
/* Une toile minuscule qui imite celle du navigateur : de quoi composer un décor entier dans Node. */
class Toile {
  constructor(W, H) { const t = this; this.W = W; this.H = H; this.px = new Uint32Array(W * H).fill(0xff000000); this.ctx = { globalAlpha: 1, globalCompositeOperation: 'source-over', fillStyle: '#000', save() {}, restore() {},
    drawImage(s, x, y) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const c = s.px[j * s.w + i]; if (c >>> 24) t.pose(x + i, y + j, c, (c >>> 24) / 255 * this.globalAlpha, this.globalCompositeOperation === 'lighter'); } },
    fillRect(x, y, w, h) { const [r, g, b] = globalThis.RIG.hex(this.fillStyle), c = (255 << 24 | b << 16 | g << 8 | r) >>> 0; for (let j = Math.round(y); j < Math.round(y + h); j++) for (let i = Math.round(x); i < Math.round(x + w); i++) t.pose(i, j, c, this.globalAlpha, this.globalCompositeOperation === 'lighter'); } }; }
  pose(x, y, c, a, plus) { if (x < 0 || y < 0 || x >= this.W || y >= this.H || a <= 0) return; const i = y * this.W + x, p = this.px[i], f = (k) => { const u = (p >> k) & 255, v = (c >> k) & 255; return Math.min(255, plus ? u + v * a : u + (v - u) * Math.min(1, a)) | 0; }; this.px[i] = (255 << 24 | f(16) << 16 | f(8) << 8 | f(0)) >>> 0; }
  tile(c, x, y) { x = Math.round(x) % c.w; if (x > 0) x -= c.w; for (; x < this.W; x += c.w) if (x + c.w > 0) this.ctx.drawImage(c, x, Math.round(y)); }
}
/* le décor d'une zone, comme le fait Monde dans src/gfx/acteurs.js ; entre : fonction appelée entre l'arrière-plan et l'avant-plan */
function zone(RIG, nom, humeur, W, H, cam, t, entre) {
  RIG.toCanvas = (s) => s; RIG.glow = (r, col, a = .5) => { const n = r * 2 + 1, s = { w: n, h: n, px: new Uint32Array(n * n) }, [R, G, B] = RIG.hex(col); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - r, y - r) / (r + .5); if (d >= 1) continue; const q = Math.ceil((1 - d) * 4 + (RIG.bayer(x, y) - .5) * .5) / 4; if (q > 0) s.px[y * n + x] = ((Math.round(255 * a * q * q) << 24) | (B << 16) | (G << 8) | R) >>> 0; } return s; };
  const Z = RIG.ZONES[nom], M = Z.moods[humeur], dy = H - 150, moon = Z.astre(W, Math.round(dy < 0 ? dy * .62 : dy * .3), /^boss/.test(humeur)), c = {}, st = new Toile(W, H); for (const p in Z.parts) { c[p] = Z.parts[p](M, { W, H, moon }); c[p].width = c[p].w; c[p].height = c[p].h; }
  const m = Z.compose(c, { W, H, M, moon }), pose = (l) => (typeof l === 'function' ? l(st, cam, t, 0) : st.tile(l.c, (l.x || 0) - cam * (l.k || 0) + (l.v ? t * l.v : 0), l.y || 0));
  m.back.forEach(pose); st.ctx.drawImage(c.vig, 0, 0); if (entre) entre(st, M); m.front.forEach(pose); st.ctx.drawImage(c.foot, 0, 0); return st;
}
module.exports = { charge, donnees, png, pngPalette, fichiers, Toile, zone };
