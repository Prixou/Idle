/* scene-forge.js : l'accueil. L'atelier d'Ilan, qui se réchauffe, s'ouvre et se peuple avec la partie.
   Atelier : la pièce elle-même (dehors, murs éclairés, feu, faisceaux, poussière), partagée avec le théâtre des récits.
   Le décor est rendu une fois par niveau de lumière (foyer × éclat du coup), puis recopié : un éclairage par pixel pour
   le prix d'une image. */
(function (root) {
  'use strict';
  const RIG = root.RIG, { ROOM: R, Scene, Acteur, SCENES, CLIPS, Surf, c32, clamp, lerp, noise, hash2, toCanvas, glow, rnd, spriteLettres } = RIG, TAU = Math.PI * 2;
  const F = ['#ffffff', '#fff3b0', '#ffd04a', '#ff9428', '#e8481c', '#9c1e22', '#4a1020', '#240a14'].map((c) => c32(c)), HOT = RIG.FIRE, BLEU = ['#ffffff', '#bff4ff', '#58c8ff', '#2a5cf0', '#1a1c6a'], CIRE = ['#ffb8a0', '#ec5a4c', '#c42a30', '#560a1a'], { NF, NB, BLADE, FIRE, NOIRE } = R;
  const existe = (g) => !!CLIPS.clipOf('humain', g), geste = (...l) => l.find(existe) || 'repos', J = () => root.Jeu;

  /* objets sculptés (RIG.JOBS.objet), cuits une fois */
  const OBJ = new Map(); function objet(nom, a, b) { const k = nom + a + b; let o = OBJ.get(k); if (!o) { OBJ.set(k, (o = { f: null })); RIG.ask('objet', [nom, a, b], (f) => { o.f = f; }); } return o.f; }
  const ITEM = new Map(); function item(genre, t, n) { const k = genre + t + ',' + n; let f = ITEM.get(k); if (!f) { f = genre.startsWith('emb:') ? RIG.JOBS.pieceEmbleme(genre.slice(4), n) : RIG.ITEMS.item(genre, t, n); if (ITEM.size > 24) ITEM.clear(); ITEM.set(k, f); } return f; }
  const genreDe = (o) => (o.emb ? 'emb:' + o.emb : o.slot === 'arme' ? o.famille || 'lame' : o.slot); // le dessin d'une pièce posée dans la forge

  /* petites bêtes, dessinées à la main */
  const N = { a: '#8c88aa', b: '#54506e', c: '#2c2a40', y: '#ffd84a', p: '#c87a80', k: '#08070f' }, G = { a: '#b0a4a4', b: '#847a84', c: '#5a5062', y: '#120e1a', p: '#e8a0a0', k: '#1a1420' };
  const CHAT = {
    assis: [['.a...a.......', '.aa.aa.......', '.aaaaa.......', '.ayaya.......', '.aapaa.......', '..aaab.......', '..aabbb......', '..aabbbb.....', '.aaabbbbb....', '.aaabbbbb...b', '.aa.abbbb..bb', '.aa.aabbbbbb.'], ['.a...a.......', '.aa.aa.......', '.aaaaa.......', '.acaca.......', '.aapaa.......', '..aaab.......', '..aabbb......', '..aabbbb...b.', '.aaabbbbb..bb', '.aaabbbbb...b', '.aa.abbbb..bb', '.aa.aabbbbbb.']].map((r) => spriteLettres(r, N)),
    marche: [['...........a.a', 'b..........aaa', 'b..........aya', '.bbbbbbbbbbaa.', '..bbbbbbbbbb..', '..b.b...b.b...', '.b...b.b...b..'], ['...........a.a', '.b.........aaa', '.b.........aya', '.bbbbbbbbbbaa.', '..bbbbbbbbbb..', '...bb....bb...', '...b.b...b.b..'], ['b..........a.a', 'b..........aaa', '.b.........aya', '.bbbbbbbbbbaa.', '..bbbbbbbbbb..', '..bb....b.b...', '.b..b..b..b...'], ['...........a.a', 'b..........aaa', 'b..........aya', '.bbbbbbbbbbaa.', '..bbbbbbbbbb..', '...b.b...bb...', '..b...b.b..b..']].map((r) => spriteLettres(r, N)),
    souris: [['....bb.', 'c..bbyb', '.cbbbbp', '..b..b.'], ['....bb.', '...bbyb', 'ccbbbbp', '...bb..']].map((r) => spriteLettres(r, G)),
  };

  /* éventail de lumière autour d'une pièce : quatre phases */
  const RAYS = new Map(); function rayons(n, col) { const k = n + col; let r = RAYS.get(k); if (r) return r; const c = c32(col) & 0xffffff; r = [0, 1, 2, 3].map((f) => { const s = new Surf(n, n, false); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = x + .5 - n / 2, dy = y + .5 - n / 2, d = Math.hypot(dx, dy) / (n / 2); if (d >= 1) continue; const a = Math.atan2(dy, dx) / TAU * 11 + f / 4, q = ((a % 1) + 1) % 1, v = Math.round((q < .46 ? 1 : .24) * Math.pow(1 - d, 1.25) * 6) / 6; if (v) s.px[y * n + x] = ((v * 150) << 24 | c) >>> 0; } return toCanvas(s); }); RAYS.set(k, r); return r; }
  /* la lumière du dehors, qui tombe du guichet et de la lucarne jusqu'au sol */
  const FAIX = new Map(), FAISCEAUX = [[64, 138, 70, 96, 94, 142], [-60, 62, 63, 81, 104, 152]]; function faisceau(h) { let k = FAIX.get(h); if (k) return k; const s = new Surf(R.W, R.H + R.UP, false), D = R.HEURES[h], c = ((D.c[2] << 16) | (D.c[1] << 8) | D.c[0]) >>> 0, m = h === 'nuit' ? 21 : h === 'pluie' ? 12 : 26;
    for (const [y0, y1, a0, b0, a1, b1] of FAISCEAUX) for (let y = y0; y < y1; y++) { const t = (y - y0) / (y1 - y0), a = lerp(a0, a1, t), b = lerp(b0, b1, t); for (let x = Math.floor(a); x < b; x++) { const u = (x - a) / (b - a), v = Math.min(1, Math.min(u, 1 - u) * 4.4) * (Math.abs(u - .5) < .04 ? .3 : 1) * (1 - t * .6), q = v > .66 ? 3 : v > .36 ? 2 : v > .12 ? 1 : 0; if (q) s.px[(y + R.UP) * R.W + x] = ((q * m) << 24 | c) >>> 0; } }
    k = toCanvas(s); FAIX.set(h, k); return k; }

  const CACHE = new Map(), DEHORS = new Map(); let OMBRE = null;
  class Atelier {
    constructor(sc) { this.sc = sc; this.st = sc.st; this.c = null; this.heure = 'nuit'; this.feu = .8; this.fl = .5; this.flash = 0; this.heat = .8; this.ox = this.oy = 0; this.noir = -1; this.lame = true; this.motes = Array.from({ length: 16 }, () => ({ u: Math.random(), v: Math.random(), s: rnd(99) })); this.L = [{ x: 0, y: 0, z: 22, r: 78, c: R.WARM, i: 1, gain: .46 }, { x: 0, y: 0, z: 13, r: 20, c: [255, 196, 104], i: .5, gain: .36 }, { x: 0, y: 0, z: 16, r: 46, c: [80, 180, 255], i: 0, gain: .46 }]; this.o = { lights: this.L, amb: -.08, tint: [.9, .88, 1], rim: [130, 175, 255], rimK: .5 }; this.bleu = 0; }
    /* l'état des lieux et l'heure ; ne cuit que ce qui a changé, garde l'ancien visage en attendant */
    regle(c, heure) { const k = R.cle(c) + heure; if (k === this.cle) return; this.cle = k; this.c = c; this.heure = heure; let e = CACHE.get(k);
      if (!e) { e = { img: [], n: 0 }; if (CACHE.size > 3) CACHE.delete(CACHE.keys().next().value); CACHE.set(k, e); const get = (f, b) => RIG.ask('lit', [c, heure, f, b], (s) => { e.img[f + b * NF] = toCanvas(s); e.n++; }); const f0 = heure === 'noir' ? 0 : c.gel ? 0 : 4; get(f0, 0); RIG.ask('trous', [c], (s) => { e.trous = s.px; }); for (const b of c.gel === 2 ? [0] : [0, 2, 1]) for (let f = 0; f < NF; f++) if ((b || f !== f0) && (heure === 'noir' || !b || f > 0)) get(f, b); }
      if (!DEHORS.has(heure)) RIG.ask('dehors', [heure], (s) => DEHORS.set(heure, toCanvas(s))); this.vieux = this.e && this.e.n ? this.e : this.vieux; this.e = e; const D = R.HEURES[heure]; if (D) { this.o.rim = D.c; this.o.amb = heure === 'jour' ? 0 : -.08; this.o.tint = D.tint.map((v) => lerp(v, 1, .5)); } else { this.o.amb = -.34; this.o.rim = [90, 190, 255]; this.o.tint = [.6, .72, 1]; } }
    get pret() { return !!(this.e && this.e.n) || !!this.vieux; }
    /* cx : ce qu'on met au milieu de l'écran, en pixels de la pièce */
    cadre(cx = 130) { const { W, H } = this.st; this.ox = Math.round(clamp(W / 2 - cx, W - R.W, 0)); this.oy = H - R.H + Math.round(clamp((122 - H) * .34, 0, 14)); }
    image(f, b) { const e = this.e.n ? this.e : this.vieux; for (let d = 0; d < NF; d++) for (let s = -1; s < 2; s += 2) { const q = f + d * s, c = q >= 0 && q < NF && e.img[q + b * NF]; if (c) return c; } return b ? this.image(f, 0) : e.img.find(Boolean); }
    avancer(dt) {
      const t = this.sc.t; this.fl = clamp(.52 + (noise(t * 5.2, 3) - .5) * .8 + (noise(t * 13, 9) - .5) * .36 + this.flash * .1, 0, 1); this.flash = Math.max(0, this.flash - dt * 7); this.heat = Math.max(.34, this.heat - dt * .2);
      if (this.feu > .2 && Math.random() < dt * 9 * this.feu) this.sc.fx.ember(FIRE.x + rnd(-14, 14), FIRE.y - rnd(0, 14), { vx: rnd(-16, 6), vy: rnd(-46, -18), life: rnd(.8, 2) });
    }
    /* le dehors : ciel, toits, pluie, étoile filante */
    ciel(dx, dy, o = {}) {
      const { ctx } = this.st, d = DEHORS.get(this.heure), t = this.sc.t, ox = this.ox + dx, oy = this.oy + dy; ctx.fillStyle = '#07050e'; ctx.fillRect(0, 0, this.st.W, this.st.H); if (!d) return; ctx.drawImage(d, 30 + ox, -80 + oy);
      if (this.heure === 'nuit') { ctx.fillStyle = '#ffffff'; for (let i = 0; i < 7; i++) if (Math.sin(t * 2.2 + i * 2.1) > .5) ctx.fillRect(62 + (i * 37) % 32 + ox, (i & 1 ? 66 : -70) + (i * 13) % 17 + oy, 1, 1); }
      if (this.heure === 'pluie') { ctx.fillStyle = '#9ec0d8'; for (let i = 0; i < 34; i++) { const y = ((i * 41 + t * 190) % 180) - 72; ctx.fillRect(Math.round(42 + (i * 29) % 56 - y * .06) + ox, Math.round(y) + oy, 1, 4); } }
      if (o.minerai) for (let i = 0; i < 16; i++) { const y = ((i * 53 + t * 120) % 62) + 62; ctx.fillStyle = i & 1 ? '#ffb36a' : '#9cf8d0'; ctx.fillRect(43 + (i * 31) % 54 + ox, Math.round(y) + oy, 2, 2); }
      if (o.etoile) { const u = (t % 5) / .7; if (u < 1) for (let i = 0; i < 12; i++) { ctx.fillStyle = i < 3 ? '#ffffff' : i < 7 ? '#bff4ff' : '#4fb4ff'; ctx.fillRect(Math.round(98 - u * 32 + i * 1.2) + ox, Math.round(64 + u * 22 - i * .9) + oy, i < 2 ? 2 : 1, i < 2 ? 2 : 1); } }
    }
    murs(dx, dy) { const { ctx } = this.st, f = this.noir >= 0 ? this.noir : Math.round(clamp(this.feu * (.78 + this.fl * .34), 0, 1) * (NF - 1)), b = Math.round(clamp(this.flash, 0, 1) * (NB - 1)); ctx.drawImage(this.image(clamp(f, 0, NF - 1), b), this.ox + dx, this.oy + dy - R.UP); }
    rais(dx, dy) { const { ctx } = this.st; if (this.heure === 'noir') return; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(faisceau(this.heure), this.ox + dx, this.oy + dy - R.UP); ctx.globalCompositeOperation = 'source-over'; }
    /* flammes en langues, huit couleurs franches ; elles baissent avec this.feu */
    flammes(px, dx, dy) {
      if (this.noir >= 0) return; const { W, H } = this.st, t = this.sc.t, ox = this.ox + dx, oy = this.oy + dy, q0 = this.feu, h0 = (.8 + this.fl * .3) * (.34 + .78 * q0), pente = 1.18 / (.32 + .68 * q0);
      for (let y = FIRE.y0; y < 109; y++) { const Y = y + oy; if (Y < 0 || Y >= H) continue; for (let x = FIRE.x0; x <= FIRE.x1; x++) { const X = x + ox; if (X < 0 || X >= W || !R.inMouth(x + .5, y + .5)) continue; const u = (109 - y) / 37, d = (x - FIRE.x) / 19, w = Math.sin(t * 3 + y * .12) * 1.6 * u, n = noise((x + w) * .15 + 7, y * .085 + t * 2.9) * .62 + noise((x - w) * .33 + 31, y * .19 + t * 4.6) * .38, v = h0 * 1.12 - u * pente + (n - .5) * 1.34 * (.3 + .7 * q0) - d * d * .5; let c = v > 1.02 ? 0 : v > .84 ? 1 : v > .64 ? 2 : v > .46 ? 3 : v > .3 ? 4 : v > .16 ? 5 : v > .02 ? 6 : 7; if (y > 103) { const e = noise(x * .42, y * .5 + 3), g = (noise(x * .3 + t * .9, 5) * .6 + this.fl * .4) * (.4 + .6 * q0); c = e > .56 ? (y < 105 && q0 > .3 ? 4 : 7) : g > .62 ? 2 : g > .42 ? 3 : g > .26 ? 4 : 5; } px[Y * W + X] = F[c]; } }
      if (q0 > .3) for (let i = 0; i < 7; i++) { if (noise(i * 3.1, t * 1.6) < .42) continue; const x = Math.round(R.TROUGH.x + (i - 3) * 4.6 + Math.sin(t * 1.4 + i) * 1.6), y = R.TROUGH.y - 14 + (i % 3); for (let k = 0; k < 2 + ((i * 7) % 3); k++) RIG.plot(px, W, H, x + k + ox, y + oy, F[i & 1 ? 2 : 3]); }
    }
    metal(px, dx, dy) { // la barre sur l'enclume : son ton suit la chaleur
      const { W, H } = this.st, { x, y, n } = BLADE, ox = this.ox + dx, oy = this.oy + dy, t = this.sc.t; for (let i = 0; i < n; i++) { const q = i < 4 ? .8 : i > n - 8 ? (n - i) / 8 * 2 : 2, v = this.heat - Math.abs(i - 10) * .017 + (noise(i * .5, t * 3) - .5) * .14 + this.flash * .3; for (let j = -Math.round(q); j <= Math.round(q * .6); j++) { const e = v + (j < 0 ? .1 : -.16) - (i < 4 ? .5 : 0); RIG.plot(px, W, H, x + i + ox, y + j + oy, F[e > 1.05 ? 0 : e > .84 ? 1 : e > .66 ? 2 : e > .46 ? 3 : e > .3 ? 4 : 5]); } RIG.plot(px, W, H, x + i + ox, y - Math.round(q) - 1 + oy, F[5]); }
    }
    /* son ombre court sur les dalles puis grimpe au mur, et danse avec le feu */
    ombre(px, a, dx, dy) {
      const f = a.frame, { W, H } = this.st, ox = this.ox + dx, oy = this.oy + dy, S = 1.3, Y0 = 113, X0 = a.x - 25 - this.fl * 5, c = c32('#04010c'), T = (this.e.trous || (this.vieux && this.vieux.trous)), w = Math.round(f.w * S), h = Math.round(f.h * S), ax = f.ax * S, ay = f.ay * S;
      for (let y = 0; y < h; y++) { const Y = Math.round(Y0 - ay + y), sy = (y / S) | 0; if (Y > Y0) break; for (let x = 0; x < w; x++) { if (!f.mat[sy * f.w + ((x / S) | 0)]) continue; const X = Math.round(X0 - ax + x), i = (Y + R.UP) * R.W + X; if (X < 0 || X >= R.W || (T && T[i])) continue; RIG.plot(px, W, H, X + ox, Y + oy, c); } }
      for (let Y = Y0 + 1; Y <= a.y; Y++) { const u = (Y - Y0) / (a.y - Y0), x = lerp(X0, a.x - 1, u), r = lerp(12, 10, u); for (let s = -1; s < 2; s += 2) for (let X = Math.round(x + s * r * .62 - 4.4), n = 0; n < 9; n++) RIG.plot(px, W, H, X + n + ox, Y + oy, c); }
    }
    eclairage(dx, dy) { const [a, b, c] = this.L, ox = this.ox + dx, oy = this.oy + dy; a.x = FIRE.x + ox; a.y = FIRE.y - 8 + oy; a.i = this.noir >= 0 ? 0 : this.feu * (1.05 + this.fl * .6); b.x = BLADE.x + 14 + ox; b.y = BLADE.y - 2 + oy; b.r = 20 + this.flash * 26; b.i = (this.lame && this.noir < 0 ? this.heat * .6 : 0) + this.flash * .8; c.x = NOIRE.x + ox; c.y = NOIRE.top - 12 + oy; c.i = this.bleu; }
    pied(x, y, w = 36) { const { ctx } = this.st; OMBRE = OMBRE || {}; const o = OMBRE[w] || (OMBRE[w] = toCanvas(RIG.DECOR.blobShadow(w, w > 26 ? 7 : 5))); ctx.globalAlpha = .7; ctx.drawImage(o, Math.round(x - w / 2), Math.round(y) - 3); ctx.globalAlpha = 1; }
    halo(x, y, r, col, a) { const { ctx } = this.st; ctx.globalAlpha = clamp(a, 0, 1); ctx.drawImage(glow(r, col, .5), Math.round(x) - r, Math.round(y) - r); }
    /* halos du feu et du métal, poussière dans la lumière, fumée au ras du plafond */
    lueurs(dx, dy) {
      const { ctx } = this.st, ox = this.ox + dx, oy = this.oy + dy, t = this.sc.t, fb = Math.round(clamp(this.flash, 0, 1) * 2); ctx.globalCompositeOperation = 'lighter'; if (this.noir < 0) this.halo(FIRE.x + ox, FIRE.y - 4 + oy, 46, '#ff7a24', this.feu * (.4 + this.fl * .34)); if (this.lame && this.noir < 0) this.halo(BLADE.x + 12 + ox, BLADE.y - 1 + oy, 18 + fb * 7, '#ffa040', this.heat * .4 + this.flash * .5);
      if (this.heure !== 'noir') { const D = R.HEURES[this.heure]; ctx.fillStyle = `rgb(${D.c})`; for (const m of this.motes) { const v = (m.v + t * .016) % 1, k = Math.sin(t * 1.3 + m.s) * .5 + .5, Q = FAISCEAUX[m.s > 66 ? 1 : 0]; if (k < .3) continue; ctx.globalAlpha = k * .7; ctx.fillRect(Math.round(lerp(lerp(Q[2], Q[4], v), lerp(Q[3], Q[5], v), m.u + Math.sin(t * .5 + m.s) * .08)) + ox, Math.round(lerp(Q[0], Q[1], v)) + oy, 1, 1); } }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    fin() { const { ctx, W, H } = this.st, k = W + ',' + H; if (this.vk !== k) { this.vk = k; this.vig = toCanvas(RIG.DECOR.vignette(W, H, '#05030c', .8)); } ctx.drawImage(this.vig, 0, 0); }
  }
  /* l'état de la pièce, tiré de la partie */
  Atelier.etat = (s) => { const n = J().bat(s, 'fourneau'), d = s.dette; return { hat: d.comptoir ? 1 : 0, gal: d.atelier ? 1 : 0, ban: d.etabli ? 1 : 0, app: s.etablis.length ? 1 : 0, four: n >= 15 ? 4 : n >= 8 ? 3 : n >= 3 ? 2 : n ? 1 : 0, gel: s.forges ? (d.etabli ? 0 : 1) : 2 }; };
  Atelier.feu = (s) => (s.forges ? Math.min(1, .46 + .14 * (+s.dette.etabli + +s.dette.comptoir + +s.dette.atelier) + (s.classe ? .12 : 0)) : .05);
  Atelier.heure = (p) => { const d = new Date(), h = p.heure == null ? d.getHours() + d.getMinutes() / 60 : p.heure; if (p.pluie || (p.heure == null && hash2(d.getDate() * 7 + d.getMonth(), Math.floor(h / 2)) < .16)) return 'pluie'; return h < 5.5 || h >= 21 ? 'nuit' : h < 8.5 ? 'aube' : h < 17.5 ? 'jour' : 'soir'; };
  /* la fêlure de l'enclume noire : elle court avec la guigne */
  const FELURE = [[-3, -36], [-2, -34], [-4, -32], [-2, -30], [-3, -28], [0, -26], [-1, -24], [2, -22], [1, -20], [3, -18], [2, -16]], FEL2 = [[-4, -32], [-7, -31], [-9, -33], [-11, -32]], FEL3 = [[0, -26], [3, -27], [5, -30], [8, -31], [10, -34]];
  Atelier.felure = (px, W, H, x, y, g, t) => { const c = c32(g > 60 && Math.sin(t * (2 + g * .05)) > 0 ? '#bff4ff' : '#4fb4ff'), d = c32('#1a3a8a'); [FELURE, FEL2, FEL3].forEach((l, j) => { const n = clamp((g / 100 - j * .28) / (1 - j * .28), 0, 1) * (l.length - 1); for (let i = 0; i < n; i++) { const a = l[i], b = l[i + 1]; RIG.pxline(px, W, H, x + a[0], y + a[1] + 1, x + b[0], y + b[1] + 1, d); RIG.pxline(px, W, H, x + a[0], y + a[1], x + b[0], y + b[1], c); } }); };

  /* ---------- les gens de l'atelier ---------- */
  const APPRENTIS = [['mince', 1, 'court', 'roux', 'forgeron', 'vert'], ['fort', 2, 'crete', 'noir', 'cuir', 'rouge'], ['mince', 3, 'tresse', 'noir', 'forgeron', 'or'], ['nain', 1, 'epi', 'blond', 'forgeron', 'bleu'], ['normal', 0, 'queue', 'argent', 'cuir', 'violet'], ['mince', 2, 'chignon', 'chatain', 'forgeron', 'rose']].map(([corps, peau, coiffure, teinte, tenue, couleur]) => ({ corps, peau, coiffure, teinte, tenue, couleur, age: 'jeune' }));
  const VISITEURS = { colporteur: { prop: 'sac', dy: -14, dx: -11 }, ferrailleur: { prop: 'sac', dy: 0, dx: -9 }, barde: { prop: 'luth', dy: -19, dx: 7 }, enfant: { k: .8 } }, QUAL = ['#c8b8a0', '#6fb4ff', '#c07aff', '#ff6a8a', '#ffcf4a', '#7dffd8'];
  const SCEAUX = { comptoir: [83, 80, 13, 14], etabli: [146, 85, 13, 10], atelier: [106, 70, 7, 13] };
  const PILON = { x: 45, y: 146, coup: 16 }; // le marteau automatique, au premier plan, à gauche
  const SUIE = () => RIG.tenue('suie', { k: .88 });
  let vuForges = -1; // d'une visite à l'autre : y a-t-il une pièce toute fraîche à montrer ?

  SCENES.forge = class extends Scene {
    entrer() {
      const s = this.s; this.at = new Atelier(this); this.gens = {}; this.apprentis = []; this.dette = Object.assign({}, s.dette); this.pas = 0; this.suite = 0; this.porte = 0; this.bete = null; this.prochaineBete = rnd(5, 14); this.orv = { u: 0, t: rnd(4, 9) }; this.pil = { t: 0, k: 0, eclat: 0, or: 0 }; this.trone = null; this.taille();
      this.ilan = new Acteur('humain', R.HERO_X, R.GY, null); this.etat(0); this.quoi(this.gel ? 'froid' : 'forge'); if (vuForges >= 0 && s.forges > vuForges) this.montre(); vuForges = s.forges;
    }
    taille() { this.at.cadre(); }
    get pret() { return this.at.pret; }
    get gel() { return !this.s.forges; }
    get trou() { return this.s.dette.atelier ? 104 : 60; } // là où la taupe sort : le marteau automatique a pris sa première place
    habille() { const T = RIG.tenueIlan(this.s), k = CLIPS.gk(T); if (k === this.tk) return; this.tk = k; this.porteT = T; this.nu = Object.assign({}, T, { casque: -1, arme: -1 }); this.arme = Object.assign({}, T, { casque: -1 }); this.ilan.tenue = this.nu; this.ilan.prepare(['forge', 'essuie', 'contemple']); }

    /* ---- la vie d'Ilan : une suite de petits actes ---- */
    quoi(acte) {
      const h = this.ilan, a = this.at; this.acte = acte; h.tenue = acte === 'contemple' ? this.arme : this.nu; h.flip = false; h.x = R.HERO_X; h.y = R.GY; const fin = () => this.suivant();
      if (acte === 'forge') { this.coups = 0; this.voulu = 4 + (Math.random() * 4 | 0); a.lame = true; h.play('forge', { hit: () => this.coup() }); } else if (acte === 'essuie') h.play(geste('essuie'), { fin }); else if (acte === 'contemple' || acte === 'fier') { h.play(geste(acte, 'fier')); this.reste = 4.6; } else if (acte === 'parle' || acte === 'gaspard') { h.flip = acte === 'gaspard' || !!this.gens.suie && this.gens.suie.x < h.x; h.play(geste('parle')); this.reste = 3.4; const q = this.gens[acte === 'gaspard' ? 'gaspard' : 'suie']; if (q) q.dit = 1.4; } else if (acte === 'attise') { h.x = 160; h.y = 137; h.play(geste('attise'), { hit: () => { this.fx.sparks(FIRE.x - 10, FIRE.y + 8, 12, HOT, { a: -1.3, spread: .9, v0: 30, v1: 110, life: .8 }); a.flash = .4; } }); this.reste = 4; } else if (acte === 'froid') { h.play(geste('froid')); this.reste = 5; } else { h.play('repos'); this.reste = 3; }
    }
    suivant() {
      const s = this.s, l = this.gel ? ['froid', 'repos', 'froid', 'gaspard'] : ['forge', 'essuie', 'forge', 'feu', 'forge', this.gens.suie ? 'parle' : 'attise', 'forge', this.gens.gaspard ? 'gaspard' : 'contemple'];
      if (s.visite.file[0] === 'chat') return this.quoi('regarde'); this.suite = (this.suite + 1) % l.length; this.quoi(l[this.suite] === 'contemple' && this.porteT.arme < 0 ? 'fier' : l[this.suite]);
    }
    coup() {
      const a = this.at, x = BLADE.x + 9, y = BLADE.y - 1; a.flash = 1; a.heat = Math.min(1.1, a.heat + .28); this.shake = this.calme ? 0 : Math.max(this.shake, 1.2); this.fx.star(x, y, 12, HOT, { life: .12 }); this.fx.sparks(x, y, 24, HOT, { spread: 1.42, v0: 50, v1: 190, life: .9, g: 330, floor: R.GY + 4 }); for (let i = 0; i < 4; i++) this.fx.ember(x + rnd(-6, 6), y - 2, { vx: rnd(-26, 26), vy: rnd(-60, -24), big: 1 });
      if (++this.coups >= this.voulu) this.finCoups = .5;
    }
    /* la dernière pièce née trône sur l'enclume */
    montre(o) { const l = this.s.objets, x = o || l.reduce((m, v) => (v.neuf && (!m || v.id > m.id) ? v : m), null); if (!x) return; this.trone = { f: item(genreDe(x), x.t, 32), col: QUAL[x.q], t: 0, q: x.q }; this.quoi('fier'); this.reste = 9; this.at.lame = false; }

    /* ---- ce que dit la partie ---- */
    etat(dt) {
      const s = this.s, a = this.at, d = s.dette; this.heure = Atelier.heure(this.p); a.regle(Atelier.etat(s), this.heure); a.feu += (Atelier.feu(s) - a.feu) * (dt ? Math.min(1, dt * 1.6) : 1); for (const k in SCEAUX) if (d[k] && !this.dette[k]) this.brise(k); Object.assign(this.dette, d); if (!dt) this.at.lame = !this.gel;
      const J0 = J(), pose = (id, oui, x, y, flip, tenue, corps = 'humain') => { let q = this.gens[id]; if (!oui) { delete this.gens[id]; return null; } if (!q) { q = this.gens[id] = new Acteur(corps, x, y, tenue || RIG.tenue(id)); q.flip = flip; q.t0 = rnd(2, 5); q.play('repos'); } return q; };
      this.doit = J0.dette.reste(s) > 0; pose('gaspard', this.doit, NOIRE.x - 1, NOIRE.y, false); pose('suie', d.atelier, 101, 121, false, SUIE()); this.noire = J0.lire(s.chasse.boss, 1) > 0 || s.classe;
      const c = d.comptoir && s.commandes.find((x) => J0.commandes.candidats(s, x).length); this.client = c ? c.client : null; const q = this.gens.client; if (q && q.qui !== this.client) delete this.gens.client; if (c) { const n = pose('client', true, R.HAT.x - 2, 125, false, RIG.tenueAmi(s, c.client), RIG.genreMembre(c.client)); n.qui = c.client; if (n.x0 == null) { n.x0 = n.x; n.x = R.HAT.x - 30; } }
      const v = s.visite.file[0]; if (v !== this.visite) { this.visite = v; this.vt = 0; delete this.gens.visiteur; if (v === 'chat') this.quoi('regarde'); else if (this.acte === 'regarde') this.suivant(); const T = root.DATA.textes && DATA.textes.visites && DATA.textes.visites[v], M = VISITEURS[v]; if (M || v === 'gaspard' || v === 'voyageur') { const t = RIG.tenue(v === 'gaspard' ? 'gaspard' : 'v-' + v, T && typeof T.qui === 'object' ? { allure: Object.assign({}, T.qui, { peau: Math.min(3, T.qui.peau) }) } : null); t.k = (M && M.k) || .86; pose('visiteur', true, R.PORTE.x - 16, 113, false, t); } }
      const n = s.etablis.length, pas = Math.min(26, 92 / Math.max(1, n)); while (this.apprentis.length > n) this.apprentis.pop(); while (this.apprentis.length < n) { const i = this.apprentis.length, q = new Acteur('humain', 0, R.GAL.y, { id: 'app' + i, allure: APPRENTIS[i % 6], famille: 'lame', arme: -1, armure: -1, casque: -1, k: .62 }); q.play('forge', { hit: () => { this.fx.sparks(q.x + 18, R.GAL.y - 18, 5, HOT, { spread: 1.2, v0: 20, v1: 70, life: .5, floor: R.GAL.y - 1 }); q.eclat = 1; }, t: hash2(i, 5) }); this.apprentis.push(q); } this.apprentis.forEach((q, i) => { q.x = 69 + i * pas; q.y = R.GAL.y; q.speed = .55 + Math.min(1.35, s.etablis[i].niv * .035); });
      this.habille();
    }
    brise(k) { const [x, y, w, h] = SCEAUX[k], X = x, Y = y; this.fx.star(X, Y, 20, CIRE, { life: .16 }); this.fx.sparks(X, Y, 46, CIRE, { spread: 3.14, v0: 40, v1: 190, life: .9, g: 300, floor: R.GY }); for (let i = 0; i < 16; i++) this.fx.add({ k: 'leaf', x: X + rnd(-w, w), y: Y + rnd(-h, h), life: rnd(1.4, 3), s: rnd(TAU), c: '#f6f0dc', c2: '#8d8a8c' }); this.fx.ring(X, Y, 40, ['#ffffff', '#ffd8a0', '#ec5a4c', '#560a1a'], { life: .5 }); this.secouer(4); this.eclair(.4, '#ffd8a0'); this.arret(.06); this.at.flash = 1; const g = this.gens.gaspard; if (g) g.surpris = 1.5; if (!this.gel) { this.ilan.flip = false; this.acte = 'joie'; this.ilan.play('joie', { fin: () => this.suivant() }); } }
    evenement(e) { if (e.type === 'forge:fini') this.montre(e.objet); else if (e.type === 'auto:belle') { this.pil.or = 3; this.fx.star(PILON.x + PILON.coup, PILON.y - 16, 22, HOT, { life: .3 }); this.fx.ring(PILON.x + PILON.coup, PILON.y - 14, 34, ['#ffffff', '#fff0a0', '#ffc83c', '#8a4a1a'], { life: .7 }); } else if (e.type === 'auto:piece') { this.pil.eclat = 1; this.fx.star(PILON.x + PILON.coup, PILON.y - 14, 11, HOT, { life: .16 }); } else if (e.type === 'auto:niveau') { this.pil.eclat = 1; this.fx.star(PILON.x - 15, PILON.y - 13, 12, HOT); } else if (e.type === 'ardent') { this.fx.star(176, 118, 12, HOT); this.fx.sparks(176, 116, 14, HOT, { spread: 1.2, v1: 90 }); } else if (e.type === 'livraison') { this.fx.star(R.HAT.x, 88, 12, ['#ffffff', '#fff0a0', '#ffc83c', '#8a4a1a']); const q = this.gens.client; if (q) q.play(geste('joie')); } }

    avancer(dt) {
      const a = this.at, h = this.ilan, s = this.s, t = this.t; this.pas -= dt; if (this.pas <= 0) { this.pas = .4; this.etat(.4); } a.avancer(dt); h.update(dt);
      if (this.finCoups > 0) { this.finCoups -= dt; if (this.finCoups <= 0 && this.acte === 'forge') this.suivant(); } if (this.reste > 0) { this.reste -= dt; if (this.reste <= 0) { if (this.trone && this.acte === 'fier') this.trone.t = 99; this.suivant(); } }
      if (this.acte === 'regarde') { h.play(h.clip === 'repos' || h.clip === 'forge' ? geste('parle', 'repos') : h.clip, { t: h.t }); a.lame = false; }
      if (this.trone) { this.trone.t += dt; if (this.trone.t > 10) { this.trone = null; a.lame = !this.gel; a.heat = 1; } else if (Math.random() < dt * (3 + this.trone.q * 5)) this.fx.add({ k: 'ember', x: 153 + rnd(-16, 16), y: 88 + rnd(-14, 12), vx: 0, vy: rnd(-16, -4), life: rnd(.4, .9), s: rnd(TAU), cols: ['#ffffff', this.trone.col, '#5a3a4a'] }); }
      for (const q of this.apprentis) { q.update(dt); if (q.eclat) q.eclat = Math.max(0, q.eclat - dt * 6); }
      if (s.dette.atelier) { // le marteau automatique : il monte, il tombe ; plus on l'améliore, plus il va vite
        const p = this.pil, va = s.auto.on && !s._autoR; p.eclat = Math.max(0, p.eclat - dt * 5); p.or = Math.max(0, p.or - dt * .5); p.chaud = s.auto.on; if (va || p.k) { const k0 = p.k; p.t += dt * (J().auto.vitesse(s) ** .5) / 1.15; p.k = Math.floor(p.t * 8) % 8; if (k0 > 5 && p.k < 2) { p.eclat = 1; this.fx.sparks(PILON.x + PILON.coup, PILON.y - 13, 9, HOT, { spread: 1.35, v0: 30, v1: 110, life: .55, g: 320, floor: PILON.y }); if (!this.calme) this.shake = Math.max(this.shake, .5); } }
      }
      const g = this.gens; for (const id in g) this.anime(id, g[id], dt); if (g.visiteur) { const q = g.visiteur; if (q.x < R.PORTE.x) { q.x += dt * 12; if (q.clip !== 'marche') q.play(geste('marche')); } else if (q.clip === 'marche' || (q.clip === 'repos' && Math.random() < dt * .3)) q.play(geste('parle')); }
      const ouvre = this.visite && !['chat', 'etoile', 'taupe'].includes(this.visite) ? 3 : 0; this.porte += clamp(ouvre - this.porte, -dt * 6, dt * 6); this.vt += dt;
      const o = this.orv; if (s.classe) { o.t -= dt; if (o.t <= 0) { o.la = !o.la; o.t = o.la ? rnd(9, 14) : rnd(16, 30); } o.u = clamp(o.u + (o.la ? dt : -dt) * 1.2, 0, 1); if (!o.a) (o.a = new Acteur('humain', NOIRE.x - 7, 131, RIG.tenue('orvane'))).play(geste('croise')); o.a.update(dt); if (o.u > .3 && Math.random() < dt * 9) this.fx.add({ k: 'ember', x: o.a.x + rnd(-12, 12), y: o.a.y - rnd(4, 40), vx: 0, vy: rnd(-26, -8), life: rnd(.5, 1.1), s: rnd(TAU), cols: BLEU }); } a.bleu = o.u * (1 + .2 * Math.sin(t * 5)) + (this.noire && !s.classe && s.guigne > 60 ? .25 : 0);
      if (!this.bete) { this.prochaineBete -= dt; if (this.prochaineBete <= 0 && !this.visite) this.bete = { chat: !this.gel && Math.random() < .5, x: 30, t: 0, halte: rnd(60, 200) }; } else { const b = this.bete; b.t += dt; if (b.pause > 0) b.pause -= dt; else { b.x += dt * (b.chat ? 20 : 46); if (b.halte && b.x > b.halte) { b.halte = 0; b.pause = b.chat ? rnd(3, 6) : .8; } if (b.x > 236) { this.bete = null; this.prochaineBete = rnd(24, 50); } } }
      if (this.gel && Math.random() < dt * .9) this.fx.dust(h.x + 11, h.y - 36, 2, ['#5a78b0', '#a8c8ec'], { w: 1, s: .3, r: .7, vx: 7 });
    }
    /* Gaspard compte et regarde l'heure ; Suie tisonne, bavarde ; le client s'impatiente */
    anime(id, q, dt) {
      q.update(dt); q.t0 -= dt; if (q.dit > 0) { q.dit -= dt; if (q.dit <= 0) { if (id !== 'gaspard') q.play(geste('parle')); q.t0 = 2.4; } }
      if (q.x0 != null && q.x < q.x0) { q.x = Math.min(q.x0, q.x + dt * 16); if (q.clip !== 'marche') q.play(geste('marche')); if (q.x === q.x0) q.play('repos'); return; }
      if (q.va != null) { const d = q.va - q.x, p = dt * 34; q.y = lerp(q.y, Math.abs(q.x - 101) > 5 ? 141 : 121, Math.min(1, dt * 7)); if (Math.abs(d) <= p) { q.x = q.va; q.va = null; q.t0 = 0; } else { q.x += Math.sign(d) * p; q.t0 = 1; } return; }
      if (id === 'gaspard') { const g = q.surpris > 0 ? geste('montre', 'assis') : null; if (q.surpris > 0) q.surpris -= dt; if (q.clip === 'repos' || q.t0 <= 0) { q.play(g || (q.clip === 'registre' ? geste('montre', 'assis') : geste('registre', 'assis'))); q.t0 = q.clip === 'montre' ? 4.8 : rnd(6, 10); } } else if (q.t0 <= 0) {
        if (id === 'suie') { if (q.va == null && Math.random() < .22) { q.va = q.x < 140 ? 172 : 101; q.flip = q.va < q.x; q.play(geste('marche')); return; } const feu = q.x > 140; q.flip = false; q.play(feu ? geste('attise') : geste(Math.random() < .5 ? 'parle' : 'repos'), feu ? { hit: () => { this.fx.sparks(FIRE.x - 8, FIRE.y + 8, 9, HOT, { a: -1.2, spread: .8, v0: 20, v1: 90, life: .7 }); } } : {}); q.t0 = feu ? 3 : rnd(2.5, 5); } else { q.play(q.clip === 'repos' ? geste('parle') : 'repos'); q.t0 = rnd(1.6, 4); }
      }
    }

    dessiner() {
      const st = this.st, { ctx, W, H, px } = st, a = this.at, dx = this.dx, dy = this.dy, ox = a.ox + dx, oy = a.oy + dy, s = this.s, t = this.t, O = a.o, L = a.L, g = this.gens, v = this.visite; a.eclairage(dx, dy); a.ciel(dx, dy, { minerai: v === 'pluie', etoile: v === 'etoile' });
      // dehors : le client au guichet, le visiteur, le battant de la porte
      st.clear(); O.lights = null; const sombre = this.heure === 'nuit' ? .02 : .1; O.amb += sombre; if (g.client) g.client.dessine(px, W, H, O, ox, oy); if (g.visiteur) { const q = g.visiteur, M = VISITEURS[v]; if (M && M.prop && M.dx < 0) this.pose(px, objet(M.prop), q.x + M.dx, q.y + M.dy, ox, oy, O); q.dessine(px, W, H, O, ox, oy); if (M && M.prop && M.dx > 0) this.pose(px, objet(M.prop), q.x + M.dx, q.y + M.dy, ox, oy, O); }
      O.amb -= sombre; O.lights = L; this.pose(px, objet('porte', [18, 14, 8, 3][Math.round(this.porte)]), R.PORTE.x0, R.PORTE.y1, ox, oy, O); st.flush(); a.murs(dx, dy);
      if (a.feu > .3) { st.clear(); a.ombre(px, this.ilan, dx, dy); ctx.globalAlpha = .42 + a.fl * .16; st.flush(); ctx.globalAlpha = 1; } a.rais(dx, dy); if (this.porte > 1) { ctx.globalCompositeOperation = 'lighter'; a.halo(R.PORTE.x + ox, 112 + oy, 24, this.heure === 'nuit' ? '#4f78d0' : '#c8a878', .5); ctx.globalCompositeOperation = 'source-over'; }
      // la pièce : foyer, galerie, scellés, établi, lingots, gens du fond au premier plan
      a.pied(this.ilan.x + ox, this.ilan.y + oy, 36); a.pied(NOIRE.x + ox, NOIRE.y + oy, 32); if (s.dette.atelier) a.pied(PILON.x + ox, PILON.y + oy, 52); if (g.suie) a.pied(g.suie.x + ox, g.suie.y + oy, 26); const devant = g.suie && g.suie.y > 131;
      st.clear(); a.flammes(px, dx, dy); for (const q of this.apprentis) { this.pose(px, objet('petite'), q.x + 20, R.GAL.y, ox, oy, O); O.flash = 0; O.amb += .1; q.dessine(px, W, H, O, ox, oy); O.amb -= .1; for (let i = 0; i < 6; i++) RIG.plot(px, W, H, q.x + 15 + i + ox, R.GAL.y - 18 + oy, F[q.eclat > .4 ? 1 : 3]); }
      if (this.porteT.casque >= 0 && s.dette.etabli && v !== 'chat' && !this.trone) RIG.draw(px, W, H, item('casque', this.porteT.casque, 16), 154 + ox, 91 + oy, O); if (this.porteT.arme >= 0 && this.acte !== 'contemple') RIG.draw(px, W, H, item(this.porteT.famille, this.porteT.arme, 32), FIRE.x + ox, 40 + oy, O);
      for (const k in SCEAUX) if (!s.dette[k]) this.pose(px, objet('sceau', SCEAUX[k][2], SCEAUX[k][3]), SCEAUX[k][0], SCEAUX[k][1], ox, oy, O);
      for (let i = 0, n = Math.min(6, s.ardents | 0); i < n; i++) this.pose(px, objet('lingot'), [172, 183, 194, 177, 188, 182][i] + 1, i < 3 ? 121 : i < 5 ? 117.4 : 113.8, ox, oy, O);
      if (a.lame) a.metal(px, dx, dy); if (v === 'chat') RIG.blitTo(px, W, H, CHAT.assis[t % 3 < .5 ? 1 : 0], 148 + ox, 88 + oy);
      if (g.suie && !devant) g.suie.dessine(px, W, H, O, ox, oy); this.ilan.dessine(px, W, H, O, ox, oy);
      this.pose(px, this.noire ? objet('noire', s.classe ? 1 : 0) : objet('caisse'), NOIRE.x, NOIRE.y, ox, oy, O); if (this.noire && !s.classe) Atelier.felure(px, W, H, NOIRE.x + ox, NOIRE.y + oy, s.guigne, t);
      if (devant) g.suie.dessine(px, W, H, O, ox, oy); if (g.gaspard) g.gaspard.dessine(px, W, H, O, ox, oy); if (v === 'taupe') this.pose(px, objet('taupe', [.3, .7, 1, .9][this.vt < .6 ? Math.floor(this.vt / .2) : t % 2.4 < .3 ? 3 : 2]), this.trou, Math.min(144, H - a.oy - 5), ox, oy, O);
      const b = this.bete; if (b) { const f = b.pause > 0 ? (b.chat ? CHAT.assis[t % 2.4 < .4 ? 1 : 0] : CHAT.souris[0]) : b.chat ? CHAT.marche[(b.t * 7 | 0) % 4] : CHAT.souris[(b.t * 12 | 0) % 2]; RIG.blitTo(px, W, H, f, b.x + ox, 147 - f.h + oy); } this.fx.draw(px, W, H, ox, oy); st.flush();
      if (this.orv.u > .05 && this.orv.a) { const q = this.orv.a, u = this.orv.u; st.clear(); q.dissolve = 1 - u; q.dessine(px, W, H, SPECTRE, ox, oy + Math.round(Math.sin(t * 1.6))); this.pose(px, objet('noire', 1), NOIRE.x, NOIRE.y, ox, oy, O); ctx.globalAlpha = .82; st.flush(); ctx.globalAlpha = 1; }
      if (s.dette.atelier) { st.clear(); this.pose(px, objet('pilon', this.pil.k, this.pil.chaud ? 1 : 0), PILON.x, PILON.y, ox, oy, O); st.flush(); } // au premier plan : devant Orvane aussi
      a.lueurs(dx, dy); ctx.globalCompositeOperation = 'lighter'; if (a.bleu > .05) a.halo(NOIRE.x + ox, NOIRE.top - 8 + oy, 34, '#3a90ff', a.bleu * .5); for (const q of this.apprentis) a.halo(q.x + 18 + ox, R.GAL.y - 18 + oy, 11, '#ffa040', .4 + (q.eclat || 0) * .5); if (s.dette.atelier && this.pil.chaud) a.halo(PILON.x + PILON.coup + ox, PILON.y - 13 + oy, 15, '#ffa040', .34 + this.pil.eclat * .5); if (s.dette.atelier && (this.pil.or || s.auto.belles.length)) a.halo(PILON.x + PILON.coup + ox, PILON.y - 14 + oy, 24, '#ffcf4a', this.pil.or * .3 + .3 + .16 * Math.sin(t * 3)); if (s.ardents) a.halo(182 + ox, 118 + oy, 18, '#ff7a24', .3 + .12 * Math.sin(t * 2.4));
      if (v === 'etoile') { const y = 112 - Math.abs(Math.sin(t * 2.6)) * 10; a.halo(186 + ox, y + oy, 20, '#6ab8ff', .8); ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; ctx.fillRect(184 + ox, Math.round(y) + oy, 5, 1); ctx.fillRect(186 + ox, Math.round(y) - 2 + oy, 1, 5); }
      if (this.trone && this.trone.t < 10) { const T = this.trone, y = 86 + Math.round(Math.sin(t * 2.4) * 1.4), k = clamp(Math.min(T.t * 3, (10 - T.t) * 2), 0, 1); ctx.globalAlpha = k * (.4 + T.q * .1); ctx.drawImage(rayons(80, T.col)[(t * 9 | 0) & 3], 113 + ox, y - 40 + oy); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; st.clear(); RIG.draw(px, W, H, T.f, 153 + ox, y + oy, { flash: clamp(1 - T.t * 2, 0, 1), dissolve: 1 - k, dissolveC: [255, 220, 120] }); st.flush(); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; st.clear(); if (this.fx.stars(px, W, H, ox, oy)) st.flush(); this.halos(ox, oy); a.fin();
    }
    pose(px, f, x, y, ox, oy, o) { if (f) RIG.draw(px, this.st.W, this.st.H, f, x + ox, y + oy, o); }

    /* ---- le doigt : la zone la plus proche, toutes d'au moins 48 px d'écran ---- */
    zones() {
      const s = this.s, g = this.gens, v = this.visite, l = [], z = (id, x, y, w = 13, h = 13, m = 1) => l.push([id, x, y, w, h, m]);
      if (v) { if (v === 'chat') z('visite', 155, 95, 14, 13, 3); else if (v === 'taupe') z('visite', this.trou, 136, 15, 15, 3); else if (v === 'etoile') z('visite', 186, 108, 16, 16, 3); else z('visite', R.PORTE.x, 90, 13, 26, 2); }
      for (const k in SCEAUX) if (!s.dette[k]) z('scelle:' + k, SCEAUX[k][0], SCEAUX[k][1], Math.max(13, SCEAUX[k][2] + 2), SCEAUX[k][3] + 2, 2); if (g.client) z('commande:' + this.client, R.HAT.x, 84, 16, 20, 2); if (g.gaspard) z('gaspard', NOIRE.x + 2, 120, 15, 20, 1.6); if (g.suie) z('suie', g.suie.x, g.suie.y - 20, 12, 20, 1.6); if (this.noire) z('orvane', NOIRE.x, 118, 16, 22, 1.4);
      this.apprentis.forEach((q, i) => z('etabli:' + i, q.x + 9, R.GAL.y - 14, 12, 17, 1.3)); if (s.dette.atelier) z('auto', PILON.x + 2, PILON.y - 15, 24, 17, 1.3); z('foyer', FIRE.x, 96, 24, 32); z('enclume', 153, 112, 16, 18, 1.2); z('ilan', this.ilan.x, 106, 14, 26, 1.1); return l;
    }
    toucher(x, y) { x -= this.at.ox; y -= this.at.oy; let m = null, d0 = 1; for (const [id, X, Y, w, h, p] of this.zones()) { const d = Math.max(Math.abs(x - X) / w, Math.abs(y - Y) / h); if (d <= 1 && d / p < d0) { d0 = d / p; m = id; } } return m; }
    /* où poser une pastille : juste au-dessus de chaque chose */
    reperes() { const r = {}, { ox, oy } = this.at; for (const [id, X, Y, , h] of this.zones()) r[id] = [X + ox, Math.max(6, Y - h + oy)]; return r; }
  };
  const SPECTRE = { tint: [.42, .86, 1.5], amb: .12, rim: [190, 240, 255], rimK: .9, dissolveC: [150, 220, 255] };
  Object.assign(RIG, { Atelier, objet, item, genreDe, rayons, SPECTRE, geste, gestePresent: existe, BLEU });
})(window);
