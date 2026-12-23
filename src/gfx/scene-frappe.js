/* scene-frappe.js : le cœur du jeu. Gros plan sur l'enclume : les anneaux, le marteau, la pièce qui prend forme, le choix,
   le coup de plus, la trempe. La scène ne décide de rien : elle lit p.frappe et s.enclume, et suit les événements forge:*.
   params : { mode: 'renfort', objet } la pièce finie, froide, un seul anneau ; { mode: 'noir', objet? } l'Éveil ;
   { mode: 'braise' } l'écran titre et la renaissance : foyer, lingot, marteau, sans lire s.enclume ni rien écrire.
   abreger() finit l'animation en cours (vrai s'il y en avait une) ; occupe : vrai tant qu'elle joue. */
(function (root) {
  'use strict';
  const RIG = root.RIG, { Scene, SCENES, CLIPS, FRAPPE: F, c32, clamp, lerp, toCanvas, glow, plot, pxline, pxfill, pxdisc, rnd, noise, bayer } = RIG, { K } = CLIPS, TAU = Math.PI * 2;
  const QUAL = [['#e4e6ee', '#9aa0b4', '#50566e'], ['#b4e2ff', '#3f94f6', '#1c3ca8'], ['#ecc4ff', '#a858f6', '#521ca0'], ['#ffd8a0', '#ff8a24', '#a83c10'], ['#fff8c0', '#ffd03c', '#b87414'], ['#ffe682', '#ff4038', '#98122a']], Q32 = QUAL.map((l) => l.map((c) => c32(c))), Q9 = QUAL.map((l) => l.map((c) => c32(c, 64)));
  const DUREE = [.6, .9, 1.4, 2, 3.5, 3.5], PLONGE = [.17, .2, .24, .28, .32, .32];
  const UN = [{ x: .5 }], FL = ['#0b0714', '#d8401c', '#ff9c2c', '#fff2a8', '#3a2028'].map((c) => c32(c)), NOIR = c32('#0b0714'), BLANC = c32('#ffffff'), ANN = ['#e8fbff', '#56d4ff', '#0f6cb4'].map((c) => c32(c)), OR = ['#ffffff', '#ffe678', '#f08c1c'].map((c) => c32(c)), ROUGE = ['#ff9a86', '#d8322e', '#5c0e1c'].map((c) => c32(c)), TERNE = ['#d8c4b4', '#9a7a74', '#5c4650', '#2e2432'], FUMEE = ['#4a4054', '#322a3e'], ROUILLE = ['#ffb070', '#c4502c', '#6a2420', '#30141c'];

  /* ---------- ce qui ne dépend pas de la taille de l'écran est cuit une fois ---------- */
  const C = { enc: [], mar: [], vap: {}, bac: null, fer: null, fonds: new Map(), pieces: new Map() }; let lance = false;
  function cuire() {
    if (lance) return; lance = true; for (let i = 0; i < F.NE; i++) RIG.ask('frappeEnclume', [i], (s) => { const c = toCanvas(s); c.ax = s.ax; c.ay = s.ay; C.enc[i] = c; }); for (let i = 0; i < F.NM; i++) RIG.ask('frappeMarteau', [i], (f) => { C.mar[i] = f; });
    RIG.ask('frappeBac', [], (s) => { C.bac = toCanvas(s); C.bac.ax = s.ax; C.bac.ay = s.ay; }); for (let f = 0; f < 3; f++) for (let r = 0; r < 3; r++) for (let e = 0; e < 4; e++) RIG.ask('frappeVapeur', [f, [17, 32, 50][r], e], (s) => { C.vap[f * 16 + r * 4 + e] = toCanvas(s); }); RIG.ask('frappeFer', [], (f) => { C.fer = f; });
  }
  function fonds(W, H) { const k = W + ',' + H; let l = C.fonds.get(k); if (l) { C.fonds.delete(k); C.fonds.set(k, l); } else { l = []; if (C.fonds.size > 3) C.fonds.delete(C.fonds.keys().next().value); C.fonds.set(k, l); for (const i of [1, 0, 2]) RIG.ask('frappeFond', [W, H, i], (s) => { l[i] = toCanvas(s); }, { front: i === 1 }); } return l; }
  function cuirePiece(genre, t) { const k = genre + t; let p = C.pieces.get(k); if (!p) { p = {}; if (C.pieces.size > 8) C.pieces.delete(C.pieces.keys().next().value); C.pieces.set(k, p); RIG.ask('frappePiece', [genre, t], (a) => { p.a = a; }, { front: true }); RIG.ask('frappeFinale', [genre, t], (f) => { p.f = f; }); } return p; }

  /* ---------- le feu : deux bruits glissants, précalculés, seuillés en sept couleurs ---------- */
  const NX = 128, NY = 256, BR = new Float32Array(NX * NY); { const g = RIG.rng(5), oct = (cx, cy, k) => { const a = NX / cx, b = NY / cy, L = Array.from({ length: a * b }, () => g()), s = (u) => u * u * (3 - 2 * u); for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const i = (x / cx) | 0, j = (y / cy) | 0, u = s(x / cx - i), v = s(y / cy - j), i2 = (i + 1) % a, j2 = (j + 1) % b; BR[y * NX + x] += k * lerp(lerp(L[j * a + i], L[j * a + i2], u), lerp(L[j2 * a + i], L[j2 * a + i2], u), v); } }; oct(16, 32, .62); oct(8, 16, .38); }
  const FEU = ['#ffe9a0', '#ffc048', '#f88a24', '#d8501c', '#98261f', '#561424', '#2a0b18'].map((c) => c32(c));
  class Foyer {
    constructor(G) { this.G = G; this.w = G.r * 2; this.h = G.r + G.h; this.c = document.createElement('canvas'); this.c.width = this.w; this.c.height = this.h; this.x = this.c.getContext('2d'); this.img = this.x.createImageData(this.w, this.h); this.px = new Uint32Array(this.img.data.buffer); this.t = 9; const { G: g } = this; this.m = new Uint8Array(this.w * this.h); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) this.m[y * this.w + x] = F.dansGueule(g, g.x - g.r + x + .5, g.y - this.h + y + .5) ? 1 : 0; }
    peint(t, force) { // vingt fois par seconde : le feu a son propre pas
      if (Math.abs(t - this.t) < .05) return; this.t = t; const { w, h, px, m, G } = this, d1 = (t * 62) | 0, d2 = (t * 104) | 0;
      for (let y = 0; y < h; y++) { const u = (h - y) / h, o = Math.round(Math.sin(t * 2.6 + y * .05) * 4 * u); for (let x = 0; x < w; x++) { const i = y * w + x; if (!m[i]) continue; const dx = (x - G.r) / G.r, a = BR[((y + d1) & 255) * NX + ((x + o) & 127)], b = BR[((y * 2 + d2) & 255) * NX + ((x * 2 - o + 40) & 127)], v = force - u * 1.28 + ((a * .66 + b * .34) - .5) * 1.5 - dx * dx * .3; px[i] = FEU[v > .98 ? 0 : v > .8 ? 1 : v > .58 ? 2 : v > .38 ? 3 : v > .2 ? 4 : v > .02 ? 5 : 6]; } }
      this.x.putImageData(this.img, 0, 0);
    }
  }

  const anneauPx = (px, W, H, cx, cy, r, e, a, b, c) => { // anneau à bords nets : couleur vive, cernée de sombre, ombre dedans
    const R = r + e + 1.4, R2 = R * R, o2 = (r + e) ** 2, m2 = r * r, i2 = Math.max(0, r - e) ** 2, z2 = Math.max(0, r - e - 1.4) ** 2, xa = Math.max(0, Math.floor(cx - R)), xb = Math.min(W - 1, Math.ceil(cx + R)); for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(H - 1, cy + R); y++) for (let x = xa; x <= xb; x++) { const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < R2 && d >= z2) px[y * W + x] = d > o2 || d < i2 ? NOIR : d > m2 ? a : b; } if (c) { /* reflet haut */ const q = Math.round(r); for (let k = -(q >> 1); k <= q >> 1; k++) plot(px, W, H, cx + k, cy - Math.sqrt(Math.max(0, r * r - k * k)), c); }
  };

  SCENES.frappe = class extends Scene {
    static prechauffer(W, H, genre, t) { cuire(); if (W) fonds(W, H); if (genre) cuirePiece(genre, t); } // à appeler depuis l'atelier : tout sera prêt au premier coup
    entrer() {
      this.mode = this.params.mode || 'frappe'; cuire(); this.mote = Array.from({ length: 26 }, () => ({ x: rnd(260), y: rnd(260), v: rnd(2, 7), s: rnd(TAU) })); this.vol = []; this.fl = 0; this.taille(); this.remise();
      if (this.mode === 'noir') { this.lum = 0; this.veil = 0; }
    }
    taille() { const { W, H } = this, av = this.fonds; if (av && av[1]) this.vieux = { l: av, y: this.y0 }; this.fonds = fonds(W, H); this.y0 = F.table(H); // vieux : le mur d'avant, le temps que le nouveau sèche. Jamais de noir
      this.cx = W >> 1; this.G = F.gueule(W, H); this.foyer = new Foyer(this.G); this.pos = {}; }
    get pret() { return !!((this.fonds[1] || this.vieux) && C.enc.filter(Boolean).length === F.NE && C.mar.filter(Boolean).length === F.NM && this.P && this.P.a); }

    /* ---------- une nouvelle pièce ---------- */
    remise() {
      const s = this.s, o = this.params.objet && typeof this.params.objet === 'object' ? this.params.objet : this.params.objet != null && s ? s.objets.find((x) => x.id === this.params.objet) : null, e = (this.enc = o ? null : (s && s.enclume) || null), q = o || e || { slot: 'arme', famille: 'lame', t: 0 };
      this.genre = q.slot === 'arme' ? q.famille || 'lame' : q.slot; this.metal = q.t; this.objQ = q.q || 0; this.P = cuirePiece(this.genre, this.metal); this.pal = F.CHAUD[this.metal]; this.gerbe = [8, 7, 6, 5, 4, 3, 2].map((i) => this.pal[i]); this.E = null;
      this.nb = 0; this.base = null; this.serie = 0; this.pos = {}; this.tc = 9; this.note = 1; this.hit = [this.cx, this.y0 - 14]; this.mh = [this.cx + 40, this.y0 - 110, 6]; this.ecl = 0; this.chauffe = .7; this.blanc = 0; this.onde = { x: 0, k: 0, age: 0 }; this.arr = 0; this.sombre = 0; this.balai = 9; this.q = null; this.pouls = 0; this.sus = null; this.fin = null; this.sort = 9; this.eteint = 0; this.froid = this.mode === 'renfort'; this.or = 0; this.vol.length = 0; this.encVu = false; this.flam = 0; this.grince = 0; this.ex = null; this.court = null; this.vise = null;
      if (e && this.mode === 'frappe') { if (e.phase === 'choix' || e.phase === 'trempe') { this.q = e.q; this.arr = 1; this.chauffe = .52; this.flam = e.flammes; } else if (e.phase === 'fini' || e.phase === 'don') { const x = s.objets.find((z) => z.id === e.objet); this.arr = 1; this.tremper(x || { q: e.q }); this.fin.t = this.fin.T; } } if (this.froid) { this.arr = 1; this.chauffe = 0; }
    }
    get chant() { const e = this.enc, L = this.p.frappe && this.p.frappe.anneaux; if (e && this.mode === 'frappe') return e.exception ? this.court || (this.court = root.DATA.chants[this.genre].slice(0, 3)) : root.DATA.chants[this.genre]; return L && L.length ? L : UN; }
    /* la forme visée après n coups : chaque coup travaille le métal autour de lui, selon sa note */
    but(notes) {
      const E = this.E, L = this.chant, n = E.n; for (let u = 0; u < n; u++) { let w = 0, v = 0; for (let k = 0; k < L.length; k++) { const d = (u / (n - 1) - L[k].x) / .2, g = Math.exp(-d * d) + .22; w += g; if (k < notes.length) v += g * [.4, .8, 1][notes[k]]; } this.B[u] = notes.length >= L.length ? 1 : v / w; }
    }
    forger() { const A = this.P.a; if (this.E || !A) return; const E = (this.E = F.etat(A.w)); this.B = new Float32Array(A.w); this.N = this.enc ? this.enc.notes.slice() : []; this.nb = this.N.length; this.but(this.N); if (this.froid || this.fin || this.q != null) this.B.fill(1); E.forme.set(this.B); E.cal.fill(.75 * (1 - this.B[A.w >> 1])); if (this.nb) this.arr = 1; }
    /* endroit de la pièce (0 à 1) → pixel : au-dessus du métal, à cette colonne */
    lieu(x) { const E = this.E, A = this.P.a, w = E.x1 - E.x0 || A.w, X = Math.round((E.x1 ? E.x0 : this.cx - w / 2) + clamp(x, .07, .93) * w), h = this.froid || this.q != null ? A.top[clamp(Math.round(x * A.w), 0, A.w - 1)] - (A.debout ? A.h - 1 : A.ay) : E.haut[clamp(X - E.x0, 0, 209)]; return [X, this.axe + h + 4]; }
    get axe() { const A = this.P.a; return A.debout ? this.y0 - 5 : Math.min(this.y0 - 8, this.y0 + 4 - (A.h - A.ay)); }

    /* ---------- le coup ---------- */
    frapper(x, note) {
      const E = this.E, [X, Y] = this.pos[this.nb] || this.lieu(x), px = this.mh; this.de = [px[0], px[1], px[2]]; this.tc = 0; this.note = note; this.hit = [X + (note ? 0 : 7), Y]; this.nb++; this.N.push(note); this.serie = note === 2 ? this.serie + 1 : 0; const k = Math.min(1, this.serie / 5), uc = clamp(X - E.x0, 0, E.n - 1);
      if (!this.froid) { this.but(this.N); for (let u = 0; u < E.n; u++) { const d = u - uc, g = Math.exp(-d * d / 280); E.chaud[u] += g * [.05, .2, .34][note]; E.cal[u] *= 1 - g * [.3, .75, 1][note]; E.tors[u] = note ? E.tors[u] * (1 - g * .7) : E.tors[u] + Math.sin(d * .09) * Math.exp(-d * d / 900) * 5; } }
      this.onde.x = X; this.onde.k = [1.5, 2.2, 4][note]; this.onde.age = 0; this.choc(X, Y, note, k);
      if (this.mode === 'noir') { this.lum = 1.1; this.lumB = Math.min(1, this.nb / this.chant.length); }
    }
    choc(X, Y, note, k) {
      const fx = this.fx, dit = (...a) => { if (this.params.mode !== 'braise') fx.mot(...a); }, g = this.gerbe, haut = Math.max(27, Y - 88), n = note === 2 ? 13 : note ? 9 : 0; fx.n.length = 0; this.jet = Array.from({ length: n }, (_, i) => [Math.PI * (1.04 + .92 * (i + rnd(.1, .9)) / n), (note === 2 ? 64 + k * 34 : 46) * (i & 1 ? rnd(.45, .7) : rnd(.8, 1.15)), 5.4]);
      if (note === 2) { this.arret(.05); this.secouer(3 + k * 3); this.ecl = 1; this.balai = 0; this.eclair(.1 + k * .14); fx.star(X, Y, 30 + k * 10, g, { life: .2 }); fx.ring(X, Y, 62 + k * 26, g, { life: .42, sq: .5 }); this.gerber(X, Y, 60 + (k * 50 | 0), g, { spread: 1.4, v0: 120, v1: 380 + k * 150, g: 420, life: 1 }); fx.sparks(X, Y, 14, g, { spread: 1.7, v0: 60, v1: 160, g: 300, life: 1.1, floor: this.y0 - 1 }); for (let i = 0; i < 10; i++) fx.ember(X + rnd(-20, 20), Y, { vy: rnd(-90, -30), life: rnd(.8, 1.7), big: 1 }); dit(this.cx, haut, 'PARFAIT', 'parfait', 28); this.lueur(X, Y, '#ffd890', 1, 60, .3); }
      else if (note === 1) { this.arret(.03); this.secouer(1.8); this.ecl = Math.max(this.ecl, .55); fx.star(X, Y, 20, g); this.gerber(X, Y, 36, g, { spread: 1.4, v0: 80, v1: 260, g: 380, life: .6 }); dit(this.cx, haut, 'BIEN', 'bien', 28); this.lueur(X, Y, '#ffa850', .7, 40, .2); }
      else { this.secouer(2.4); this.ecl = Math.max(this.ecl, .16); this.grince = .2; fx.sparks(X + 6, Y, 13, ROUILLE, { a: -.5, spread: .6, v0: 50, v1: 150, g: 460, life: .42 }); this.gerber(X + 6, Y, 12, TERNE, { a: -.9, spread: 1, v0: 60, v1: 170, g: 520, life: .6, floor: this.y0 - 1 }); fx.dust(X, Y, 4, ['#8a7a80', '#5c4650'], { w: 10 }); dit(this.cx, haut, 'RATÉ', 'rate', 28); }
    }

    /* une gerbe déjà ouverte à la première image */
    gerber(x, y, n, cols, o) { const P = this.fx.p, i0 = P.length; this.fx.sparks(x, y, n, cols, o); for (let i = i0; i < P.length; i++) { const q = P[i], k = rnd(.015, .06); q.x += q.vx * k; q.y += q.vy * k; } }
    /* pointes de lumière autour d'un impact : J = [angle, longueur], u = âge de 0 à 1, trois couleurs */
    jets(px, W, H, x, y, J, u, a, b, c, creux = 0) { for (let s = 0; s < 3; s++) for (let i = 0; i < J.length; i++) { const g = J[i][0], l = J[i][1] * (u < .3 ? .75 + u : 1.05), d = l * (creux + u * (.8 - creux)), w = (J[i][2] - s * J[i][2] * .3) * (1 - u), C = Math.cos(g), n = Math.sin(g), L = l * (1 - s * .16); if (w > .3) pxfill(px, W, H, [[x + C * d * .66, y + n * d * .66], [x + C * d - n * w, y + n * d + C * w], [x + C * L, y + n * L], [x + C * d + n * w, y + n * d - C * w]], s === 0 ? a : s === 1 ? b : c); } }
    /* l'explosion d'une naissance : des pointes tout autour, une onde fine */
    explose(x, y, r, c) { this.ex = { t: 0, x, y, c, J: Array.from({ length: 26 }, (_, i) => [(i + rnd(.1, .9)) / 26 * TAU, r * (i & 1 ? rnd(.4, .65) : rnd(.8, 1.2)), r * .085]) }; this.fx.ring(x, y, r * 1.5, QUAL[c], { life: .6, sq: .86, th: .05, wait: .08 }); }
    exploser(px, W, H, dx, dy) { const e = this.ex; if (e && e.t < .34) this.jets(px, W, H, e.x + dx, e.y + dy, e.J, e.t / .34, Q32[e.c][1], Q32[e.c][0], BLANC, .36); }

    /* ---------- les événements du moteur ---------- */
    evenement(e) {
      if (e.type === 'forge:debut') { this.remise(); return; }
      if (e.type === 'forge:frappe') { this.forger(); if (this.E) while (this.nb < e.n) this.frapper((this.chant[this.nb] || { x: .5 }).x, e.note); return; }
      if (e.type === 'forge:encore') { if (!this.encVu && !e.force) this.coupEncore(e.note); this.sus = { t: 0, e }; if (e.force) this.sort = 0; return; }
      if (e.type === 'renfort' && this.mode === 'renfort') { if (!this.encVu) this.coupEncore(e.reussi ? 2 : 0); this.sus = { t: .2, e, renfort: true }; return; }
      if (e.type === 'forge:fini') this.tremper(e.objet);
    }
    coupEncore(note) { if (!this.E) return; this.encVu = true; const n = this.nb, N = this.N; this.frapper(.5, note); this.nb = n; N.pop(); this.pos.e = null; }
    /* le dénouement du coup de plus */
    denouer() {
      const { e, renfort } = this.sus, fx = this.fx, x = this.cx, y = this.milieu; this.sus = null; this.blanc = 0; const q = renfort ? 4 : e.q, C3 = QUAL[q];
      if (e.reussi || e.grace) {
        const f = renfort ? 1.6 : q; this.q = renfort ? null : e.q; this.pouls = 1; this.secouer(4 + f); this.ecl = 1; this.balai = 0; this.eclair(.4 + f * .08, C3[0]); if (renfort) { this.or = 1.6; fx.num(x, y - 30, '+' + e.plus, 'gold'); }
        this.explose(x, y, 84 + f * 10, q); fx.sparks(x, y, 50 + f * 14, [BLANC, C3[0], C3[1], C3[1], C3[2]], { v0: 90, v1: 300 + f * 30, g: 210, life: 1.1 }); this.lueur(x, y, C3[1], 1, 60, .6); this.chauffe = renfort ? 0 : .66;
      } else { // la couleur retombe : la pièce s'éteint et fume
        this.q = renfort ? null : e.q; this.eteint = renfort ? .5 : 1.3; this.grince = .3; this.secouer(1.4); if (!renfort) this.E.chaud.fill(.24); fx.sparks(x + 10, y - 4, 1, ROUILLE, { a: -1.1, spread: .1, v0: 90, v1: 100, g: 260, life: 1.2, floor: this.y0 - 2 }); for (let i = 0; i < 26; i++) fx.add({ k: 'dust', x: x + rnd(-46, 46), y: y - rnd(0, 8), vx: rnd(-8, 8), vy: rnd(-74, -34), d: 1.1, life: rnd(.7, 1.5), r: rnd(2.6, 5.4), s: rnd(99), cols: i % 3 ? FUMEE : ['#7a6e84', '#4a4054'], wait: rnd(0, .3) });
      }
    }
    get milieu() { const A = this.P.a; return A.debout ? this.axe - (A.h >> 1) : this.axe; }

    /* ---------- la trempe et la naissance ---------- */
    tremper(o) { const q = clamp(o.q || 0, 0, 5); this.fin = { t: 0, q, T: DUREE[q], p: PLONGE[q], vu: 0 }; this.sus = null; this.q = q; this.sombre = 0; }
    souffle(n, r, bas) { for (let i = 0; i < n; i++) this.vol.push({ x: rnd(-10, this.W + 10), y: bas ? this.H - rnd(10, 60) : rnd(0, this.H), vx: rnd(-22, 22), vy: rnd(-90, -30), f: (rnd() * 3) | 0, r, t: -rnd(.1), v: rnd(.35, .6) * (this.fin.q > 3 ? 1.3 : this.fin.q ? 1 : .72) }); }
    abreger() {
      if (this.fin && this.fin.t < this.fin.T) { this.fin.t = this.fin.T; this.fin.vu = 9; this.vol.length = 0; this.white = 0; this.eclat(); return true; }
      if (this.sus) { this.denouer(); return true; } if (this.arr < 1 && this.E) { this.arr = 1; return true; } return false;
    }
    get occupe() { return !!(this.sus || (this.fin && this.fin.t < this.fin.T)); }
    eclat() { const q = this.fin.q, c = QUAL[q], x = this.cx, y = this.H * .46; this.explose(x, y, 56 + q * 16, q); this.fx.sparks(x, y, 14 + q * 14, [BLANC, c[0], c[1], c[2]], { v0: 60, v1: 170 + q * 34, g: 120, life: 1 }); this.eclair(.15 + q * .09, c[0]); this.secouer(q); }

    /* ---------- le temps ---------- */
    avancer(dt, reel) {
      if (this.mode === 'frappe' && this.s && this.s.enclume && this.enc && this.s.enclume !== this.enc) this.remise(); this.forger(); const E = this.E; if (!E) return; const p = this.p.frappe || {}, L = p.anneaux || [], f = this.fin;
      // une note vient d'apparaître : le marteau y est déjà
      if (!f) { let c = 0; for (const a of L) if (a.note != null) c++; if (this.base == null || c < this.vus) this.base = Math.max(0, this.nb - c); this.vus = c; while (this.nb < this.base + c) { const a = L[this.nb - this.base]; this.frapper(a.x, a.note); } if (p.encore && p.encore.note != null && !this.encVu && !this.sus) this.coupEncore(p.encore.note); else if (!p.encore || p.encore.note == null) this.encVu = false; }
      const fini = !f && this.enc && (this.enc.phase === 'choix' || this.enc.phase === 'trempe'); if (fini && this.q == null && this.tc > .35) { this.q = this.enc.q; this.pouls = 1; this.fx.ring(this.cx, this.milieu, 70, QUAL[this.q], { life: .5, sq: .7 }); this.ecl = Math.max(this.ecl, .5); this.flam = this.enc.flammes; }
      if (fini && !this.sus && this.flam > this.enc.flammes) { this.flam = this.enc.flammes; const [x, y] = this.flamme(this.flam); this.fx.dust(x, y, 4, FUMEE, { w: 2 }); }
      if (this.arr < 1 && dt) { const a = this.arr; this.arr = Math.min(1, a + dt / .42); if (a < .62 && this.arr >= .62) { this.secouer(1.6); this.ecl = .4; this.fx.sparks(this.cx, this.y0 - 6, 12, this.gerbe, { spread: 1.5, v0: 40, v1: 130, life: .4 }); } }
      // le métal : il s'étire vite, il refroidit lentement
      const k = 1 - Math.exp(-dt * 24), fr = 1 - Math.exp(-dt * .9), re = this.chauffe * (this.eteint > 0 ? .4 : 1) + Math.min(.16, this.serie * .03); if (this.q != null && !this.sus && this.chauffe > .52) this.chauffe = Math.max(.52, this.chauffe - dt * .4); for (let u = 0; u < E.n; u++) { E.forme[u] += (this.B[u] - E.forme[u]) * k; E.chaud[u] += (re - E.chaud[u]) * fr * 3.4; if (this.B[u] >= 1) { E.tors[u] *= 1 - k * .5; E.cal[u] *= 1 - k * .3; } }
      this.onde.age += dt; this.onde.k *= Math.exp(-dt * 7); this.tc += dt; this.balai += dt; if (this.ex) this.ex.t += dt; this.sort += dt; this.ecl *= Math.exp(-dt * 7); this.pouls = Math.max(0, this.pouls - dt * 2); this.grince = Math.max(0, this.grince - dt); this.eteint = Math.max(0, this.eteint - dt); this.or = Math.max(0, this.or - dt);
      if (this.mode === 'noir') this.lum = Math.max((this.lumB || 0) * .72, this.lum - dt * 1.7);
      if (this.sus) { this.sus.t += dt; this.blanc = clamp(this.sus.t * 1.1, 0, .6); if (Math.random() < dt * 60) { const a = rnd(TAU), r = rnd(50, 90); this.fx.add({ k: 'spark', x: this.cx + Math.cos(a) * r, y: this.milieu + Math.sin(a) * r * .7, vx: -Math.cos(a) * r * 4, vy: -Math.sin(a) * r * 2.8, life: .2, cols: QUAL[this.q || 0] }); } if (this.sus.t >= .5) this.denouer(); }
      const so = (p.encore && !this.sus && !f && !this.or) || this.sus ? .62 : 0; this.sombre += clamp(so - this.sombre, -dt * 3, dt * 4);
      this.fl += ((this.serie / 5) * .3 + noise(this.t * 6, 3) * .16 - this.sombre * .5 - this.fl) * Math.min(1, dt * 5); this.manche(dt, L, p); if (f) this.naitre(dt, f);
      if (Math.random() < dt * (3 + this.serie * 2) && this.mode !== 'noir') this.fx.ember(this.G.x + rnd(-44, 44), this.G.y - rnd(4, 20), { vy: rnd(-60, -24), life: rnd(1, 2.2) });
      if (!this.froid && !f && Math.random() < dt * 5) this.fx.ember(rnd(E.x0, E.x1), this.axe - 6, { vy: rnd(-26, -10), life: rnd(.5, 1.1) });
      for (const m of this.mote) { m.y -= m.v * dt; m.x += Math.sin(m.s + this.t * .6) * 5 * dt; if (m.y < 0) { m.y = this.y0; m.x = rnd(this.W); } } let w = 0; for (const v of this.vol) { v.t += dt; if (v.t > 0) { v.x += v.vx * dt; v.y += v.vy * dt; } if (v.t < v.v) this.vol[w++] = v; } this.vol.length = w;
    }
    /* le marteau : il guette au-dessus du prochain coup, se lève encore quand l'anneau se ferme, puis tombe */
    manche(dt, L, p) {
      let n = null; for (let i = 0; i < L.length; i++) if (L[i].note == null) { n = L[i]; break; } if (p.encore && p.encore.note == null) n = Object.assign(this.vise || (this.vise = {}), { x: .5, a: p.encore.a, vole: p.encore.vole });
      const M = this.mh, t = this.tc, bas = this.y0 - 14; let x = this.cx + 44, y = bas - 92, a = 6.4; if (n && !this.fin) { const u = clamp((n.a - (p.t || 0)) / n.vole, 0, 1), P = this.E.x1 ? this.E.x0 + n.x * (this.E.x1 - this.E.x0) : this.cx, l = u < .4 ? 1 - u / .4 : 0; x = P + 30 + l * 5; y = Math.min(bas, this.lieu(n.x)[1]) - 64 - l * 11; a = 5.6 + l * 1.8; } else if (this.q != null || this.fin) { x = this.W + 8; y = bas - 104; }
      y += Math.sin(this.t * 2.1) * 2;
      if (t < .075) { M[0] = this.hit[0] + (this.note ? 0 : t * 130); M[1] = this.hit[1] + (this.note ? 0 : 2); M[2] = this.note ? 0 : -1.4; } else { const v = 1 - Math.exp(-dt * (t < .2 ? 9 : 13)); M[0] += (x - M[0]) * v; M[1] += (y - M[1]) * v; M[2] += (a - M[2]) * v; }
    }
    naitre(dt, f) {
      const a = f.t, d = (s) => a < s && f.t >= s; f.t += dt; const { p, T, q } = f, x = this.cx, c = QUAL[q];
      if (d(p)) { this.secouer(3); this.eclair(.3, '#e8f4ff'); this.fx.sparks(x, this.H - 52, 26, ['#ffffff', '#c2eef0', '#6cadc8', '#35719c'], { spread: 1.1, v0: 90, v1: 260, g: 460, life: .7 }); this.souffle(9, 1, 1); } if (d(p + .05)) this.souffle(16, 2); if (d(p + .13)) this.souffle(14, 2); if (q > 1 && d(p + .3)) this.souffle(8, 2);
      const r = q > 3 ? T * .72 : Math.min(T - .12, p + .3 + q * .14); if (d(r)) this.eclat(); if (q >= 4 && f.t > T * .42 && Math.random() < dt * 50) this.fx.add({ k: 'ember', x: x + rnd(-26, 26), y: this.H * .8, vy: rnd(-90, -40), life: rnd(1, 2), s: rnd(TAU), cols: [c[0], c[0], c[1], c[1], c[2]], big: 1 }); if (f.t >= T && Math.random() < dt * (1 + q * 2.4)) this.fx.ember(x + rnd(-50, 50), this.H * .46 + rnd(0, 50), { vy: rnd(-30, -12), life: rnd(1, 2), cols: [c[0], c[1], c[1], c[2]] });
    }

    /* ---------- le dessin ---------- */
    flamme(i) { const n = this.enc ? this.enc.flammesMax : 1, d = i - (n - 1) / 2; return [Math.round(this.cx + 8 + d * 24), Math.round(this.y0 + 21 - Math.abs(d) * 1.5)]; }
    dessiner() {
      const st = this.st, { ctx, W, H, px } = st, dx = this.dx, dy = this.dy, E = this.E, f = this.fin, noir = this.mode === 'noir', t = this.t; if (!E || C.enc.filter(Boolean).length < F.NE || C.mar.filter(Boolean).length < F.NM) return RIG.waiting(ctx, W, H, t);
      // le fond, le feu, l'enclume
      const nf = this.fl + this.ecl > .55 ? 2 : this.sombre > .3 ? 0 : 1; const mur = this.fonds[nf] || this.fonds[1]; if (mur) ctx.drawImage(mur, dx, dy); else { ctx.fillStyle = '#0a0812'; ctx.fillRect(0, 0, W, H); ctx.drawImage(this.vieux.l[1], (W - this.vieux.l[1].width) >> 1, this.y0 - this.vieux.y + dy); } if (dx || dy) { ctx.fillStyle = '#0a0812'; if (dx > 0) ctx.fillRect(0, 0, dx, H); if (dx < 0) ctx.fillRect(W + dx, 0, -dx, H); if (dy > 0) ctx.fillRect(0, 0, W, dy); if (dy < 0) ctx.fillRect(0, H + dy, W, -dy); }
      const fo = this.foyer; fo.peint(t, noir ? -.2 + this.lum * .9 : .66 + this.fl); ctx.drawImage(fo.c, this.G.x - this.G.r + dx, this.G.y - fo.h + dy);
      const ne = clamp(Math.round((this.froid ? .4 : 1.2) + this.serie * .16 + this.ecl * 4.4 + (this.or > 0 ? 1.4 : 0)), 0, F.NE - 1), en = C.enc[ne]; ctx.drawImage(en, this.cx - en.ax + dx, this.y0 - en.ay + dy);
      if (noir) RIG.veil(ctx, W, H, 1 - clamp(this.lum, 0, 1), '#030207'); if (this.sombre > .02) RIG.veil(ctx, W, H, this.sombre, '#05030c');
      if (f && f.t > f.p + .1) return this.dessinerNaissance(f, dx, dy);
      if (f && C.bac) { const k = clamp(f.t / f.p * 1.6, 0, 1); ctx.drawImage(C.bac, this.cx - C.bac.ax + dx, Math.round(H - 58 * k * (2 - k)) - C.bac.ay + dy); }

      st.clear(); if (!noir) for (const m of this.mote) { const d = Math.hypot(m.x - this.cx, (m.y - this.G.y + 30) * .8); if (d < 96 && m.x < W && ((t * 2 + m.s) % 4) > .6) plot(px, W, H, m.x, m.y, c32(d < 50 ? '#e8a050' : '#8a5038')); }
      if (this.or > 0) this.embrase(px, W, H, dx, dy);
      this.dessinerPiece(px, W, H, dx, dy, f); if (this.q != null && this.enc && !f && !this.sus) this.dessinerFlammes(px, W, H, dx, dy);
      if (this.tc < .1 && this.de && this.note) this.trainee(px, W, H, dx, dy);
      this.dessinerMarteau(px, W, H, dx, dy); if (this.tc < .17 && this.jet) this.jets(px, W, H, this.hit[0] + dx, this.hit[1] + dy, this.jet, this.tc / .17, this.pal[4], this.pal[6], BLANC); if (this.balai < .26) this.balaie(px, W, H, dx, dy); if (this.grince > 0) this.ferraille(px, W, H, dx, dy);
      this.exploser(px, W, H, dx, dy); this.fx.draw(px, W, H, dx, dy); this.fx.stars(px, W, H, dx, dy); st.flush(); this.lumieres(dx, dy); for (const v of this.vol) this.volute(ctx, v);
      st.clear(); if (this.sort < .62 && C.fer) this.fer(px, W, H); this.anneaux(px, W, H); this.fx.numbers(px, W, H, dx, dy); st.flush();
    }
    dessinerPiece(px, W, H, dx, dy, f) {
      const A = this.P.a, E = this.E; let x = this.cx + dx, y = this.axe + dy, h = H; if (this.arr < 1) y += K(this.arr, [[0, -this.H * .8], [.62, 0, 'i2'], [.8, -7, 'o'], [1, 0, 'i']]); if (this.sus) x += Math.round(Math.sin(this.t * 90)); if (this.grince > 0) x += Math.round(Math.sin(this.t * 120) * this.grince * 8); if (f) { const u = clamp(f.t / f.p, 0, 1), s = H - 40 + dy; y = K(u, [[0, y], [.45, y - 22, 'o'], [1, s + 40, 'i2']]); h = s; }
      if (this.froid) { E.x0 = Math.round(this.cx - A.w / 2); E.x1 = E.x0 + A.w; const l = this.LF || (this.LF = [{ x: 0, y: 0, z: 22, r: 60, c: [255, 170, 90], i: .8, gain: .3 }]); l[0].x = this.cx + Math.sin(this.t * .7) * 50; l[0].y = this.y0 - 50; RIG.draw(px, W, h, A, Math.round(x - A.w / 2) + A.ax, y - (A.debout ? A.h - 1 : A.ay) + A.ay, { lights: l, flash: clamp((this.or - 1) * .9 + (this.sus ? .3 : 0) + (this.tc < .06 ? .5 : 0), 0, .85), flashC: this.OC || (this.OC = [255, 226, 120]) }); return; }
      const o = this.oc || (this.oc = { t: 0, temps: 0, onde: this.onde, aura: null, blanc: 0, au: { cols: null, k: 1 } }); o.t = this.metal; o.temps = this.t; o.onde = this.onde; o.blanc = this.blanc + (this.tc < .05 && this.note === 2 ? .16 : 0) - (this.mode === 'noir' ? .3 * (1 - clamp(this.lum, 0, 1)) : 0); o.aura = null; if (this.q != null && !f) { o.aura = o.au; o.au.cols = Q32[this.q]; o.au.k = this.sus ? .5 : this.eteint > 0 ? .3 : .8 + Math.sin(this.t * 4.4) * .24 + this.pouls * .7; } F.coule(px, W, h, A, E, x, y, o);
    }
    dessinerMarteau(px, W, H, dx, dy) {
      const M = this.mh, i = clamp(Math.round(M[2]) - F.MIN, 0, F.NM - 1), f = C.mar[i]; if (!f || M[0] > W + 60) return; const o = this.om || (this.om = { amb: 0, lights: [{ x: 0, y: 0, z: 26, r: 60, c: [255, 160, 74], i: 1, gain: .34 }], rim: [255, 150, 70], rimK: .6, tint: [.92, .86, 1] }), l = o.lights[0]; l.x = this.cx; l.y = this.y0 - 6; l.i = (this.froid ? .3 : .8) + this.ecl * 1.5; o.amb = -.16 + this.ecl * .1 - this.sombre * .16 - (this.mode === 'noir' ? .5 * (1 - clamp(this.lum, 0, 1)) : 0); RIG.draw(px, W, H, f, M[0] + dx, M[1] + dy, o);
    }
    /* la chute du marteau : le croissant de feu que balaie sa tête */
    trainee(px, W, H, dx, dy) { const [x0, y0, a0] = this.de, [x1, y1] = this.hit, u = this.tc / .1, T = this.tr || (this.tr = Array.from({ length: 11 }, () => [0, 0, 0, 0])); for (let i = 0; i < 11; i++) { const v = lerp(u * .9, 1, i / 10), a = (a0 + 2.4) * (1 - v) * F.PAS, c = Math.cos(a), n = Math.sin(a), x = lerp(x0 + 14, x1, v) + dx, y = lerp(y0 - 26, y1, v * v) + dy, q = T[i]; q[0] = x + 22 * c + 60 * n; q[1] = y + 22 * n - 60 * c; q[2] = x - 27 * c + 4 * n; q[3] = y - 27 * n - 4 * c; } this.fx.trail(px, W, H, T, this.metal === 8 ? 8 : this.metal === 4 ? 4 : this.note === 2 ? 5 : 0); }
    /* un éclair de lumière court le long de la table */
    balaie(px, W, H, dx, dy) { const u = this.balai / .26, y = this.y0 + dy, r = u * 110, x = this.hit[0] + dx; for (const s of [-1, 1]) for (let k = 0; k < 26 * (1 - u) + 6; k++) { const X = Math.round(x + s * (r - k)), q = X - this.cx - dx; if (q < -66 || q > 84 || k > r) continue; plot(px, W, H, X, y, BLANC); plot(px, W, H, X, y + 1, this.pal[7]); if (k & 1) plot(px, W, H, X, y + 2 + (k & 3), this.pal[5]); if (k < 12) plot(px, W, H, X, y - 15, this.pal[6]); } }
    /* le bruit de ferraille : trois éclairs gris, cassés */
    ferraille(px, W, H, dx, dy) { const s = ((this.t * 24) | 0) * 7; for (let i = 0; i < 4; i++) { let x = this.hit[0] + dx, y = this.hit[1] + dy; const a = -2.7 + i * .75; for (let k = 0; k < 4; k++) { const b = a + (noise(s + i * 9 + k * 3, 1) - .5) * 2, l = 5 + noise(k, s + i) * 7, X = x + Math.cos(b) * l, Y = y + Math.sin(b) * l; pxline(px, W, H, x, y, X, Y, c32(TERNE[Math.min(2, k)])); x = X; y = Y; } } }
    dessinerFlammes(px, W, H, dx, dy) {
      const n = this.enc.flammesMax, reste = this.enc.flammes, t = this.t; for (let i = 0; i < n; i++) { const [x, y] = this.flamme(i), X = x + dx, Y = y + dy; pxdisc(px, W, H, X, Y + 1, 7, NOIR); pxdisc(px, W, H, X, Y + 1, 5, i < reste ? FL[1] : FL[4]); if (i >= reste) continue;
        for (let k = 0; k < 4; k++) { const h = [25, 22, 15, 8][k], w = [8.6, 7, 4.6, 2.4][k], c = FL[k]; for (let j = -3; j < h; j++) { const u = (j + 3) / (h + 3), l = w * Math.sin(Math.min(1, u * 2.6 + .1) * Math.PI * .5) * Math.pow(1 - u, .75), s = Math.sin(t * 9 + i * 2 - u * 3) * u * 3; for (let g = Math.round(-l); g <= l; g++) plot(px, W, H, X + g + s, Y + (k ? 1 : 2) - j, c); } } }
    }
    embrase(px, W, H, dx, dy) { const A = this.P.a, k = Math.min(1, this.or), x0 = this.cx - A.w / 2, h = (A.debout ? A.h : 26) * .8 + 26; for (let x = -6; x < A.w + 6; x++) { const u = x / A.w * 2 - 1, v = noise(x * .16, this.t * 6), w = noise(x * .4 + 9, this.t * 9), l = h * k * (1 - u * u * .6) * (.35 + v * .8 + w * .3), X = x0 + x + dx, b = this.axe + 8 + dy; for (let y = 0; y < l; y++) { const q = y / l + (bayer(x, y) - .5) * .1; plot(px, W, H, X, b - y, OR[q < .4 ? 0 : q < .72 ? 1 : 2]); } } }
    fer(px, W, H) { const u = clamp(this.sort / .36, 0, 1), y = lerp(-30, this.milieu - 6, u * u); if (this.sort > .36 && !this.ferVu) { this.ferVu = true; this.secouer(4); this.fx.sparks(this.cx, y, 40, [BLANC, '#fff3b8', '#ffd763', '#a8691c'], { v0: 80, v1: 240, life: .8 }); this.ecl = 1; } if (this.sort < .05) this.ferVu = false; RIG.draw(px, W, H, C.fer, this.cx, y, { flash: this.sort > .36 ? 1 - (this.sort - .36) * 4 : 0, flashC: [255, 246, 200] }); }
    lumieres(dx, dy) {
      const { ctx } = this.st, E = this.E, x = this.cx + dx, y = this.milieu + dy; ctx.globalCompositeOperation = 'lighter'; const n = this.mode === 'noir' ? clamp(this.lum, 0, 1) : 1, pas = (v) => Math.round(clamp(v, 0, 1) * 8) / 8;
      ctx.globalAlpha = pas((.4 + this.fl * .5) * (1 - this.sombre) * n); ctx.drawImage(glow(84, '#ff7a24', .3), this.G.x - 84 + dx, this.G.y - 112 + dy); if (!this.froid && !this.fin && this.arr > .5) { const c = E.chaud[E.n >> 1]; ctx.globalAlpha = pas((c * .3 + this.ecl * .5) * (.4 + n * .6)); ctx.drawImage(glow(62, this.metal === 8 ? '#2a78e0' : this.metal === 4 ? '#c02c9c' : '#f0601c', .42), x - 62, y - 50); }
      if (this.q != null && !this.fin && !this.eteint) { ctx.globalAlpha = pas(.34 + Math.sin(this.t * 4.4) * .16 + this.pouls * .4); ctx.drawImage(glow(76, QUAL[this.q][1], .42), x - 76, y - 76); } if (this.or > 0) { ctx.globalAlpha = pas(this.or); ctx.drawImage(glow(76, '#ffc83c', .5), x - 76, y - 80); } this.halos(dx, dy);
    }
    volute(ctx, v) { if (v.t <= 0) return; const u = v.t / v.v, c = C.vap[v.f * 16 + Math.max(0, v.r - (u < .12 ? 1 : 0)) * 4 + clamp(((u - .3) / .7 * 4) | 0, 0, 3)]; if (c) ctx.drawImage(c, Math.round(v.x - c.width / 2), Math.round(v.y - c.height / 2)); }

    /* les anneaux : la cible ne bouge pas, l'anneau se referme sur elle */
    anneaux(px, W, H) {
      const p = this.p.frappe; if (!p || this.fin || this.arr < .5) return; const t = p.t || 0, L = p.anneaux || [], e = p.encore;
      if (e && e.note == null) { if (!this.pos.e) this.pos.e = this.P.a.debout ? [this.cx, this.milieu] : this.lieu(.5); this.anneau(px, W, H, this.pos.e, (e.a - t) / e.vole, e.a - t, 1.25, true); }
      let der = -1, pre = -1; for (let i = 0; i < L.length; i++) if (L[i].note == null && t > L[i].a - L[i].vole && t < L[i].a + 200) { der = i; if (pre < 0) pre = i; } for (let i = der; i >= pre && i >= 0; i--) { const a = L[i]; if (a.note != null || (this.tc < .13 && (a.a - t) / a.vole > .6)) continue; const n = (this.base || 0) + i, q = this.pos[n] || (this.pos[n] = this.lieu(a.x)); this.anneau(px, W, H, q, (a.a - t) / a.vole, a.a - t, 1, i === pre); }
    }
    anneau(px, W, H, [x, y], u, reste, k, premier) {
      const R = 12 * k, juste = Math.abs(reste) < 45, tard = reste < -45, C3 = tard ? ROUGE : juste || u < .14 ? OR : ANN, r = u > 0 ? R + 40 * k * u : Math.max(3, R + reste * .05);
      if (juste) { pxdisc(px, W, H, x, y, R - 1, BLANC); for (let i = 0; i < 4; i++) { const a = i * TAU / 4, c = Math.cos(a), s = Math.sin(a); pxfill(px, W, H, [[x + c * (R + 17), y + s * (R + 17)], [x - s * 3.4 + c * R, y + c * 3.4 + s * R], [x + s * 3.4 + c * R, y - c * 3.4 + s * R]], OR[1]); } }
      anneauPx(px, W, H, x, y, R, premier ? 1.7 : 1.1, juste ? BLANC : C3[0], juste ? OR[1] : C3[premier ? 0 : 1]); if (!juste) { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let j = 0; j < 4; j++) plot(px, W, H, x + a * (R - 3 - j), y + b * (R - 3 - j), C3[1]); }
      if (u < 1 && !juste) anneauPx(px, W, H, x, y, r, premier ? 2.3 : 1.4, C3[premier ? 1 : 2], premier ? C3[0] : C3[1]);
    }

    /* ---------- la naissance : la vapeur se déchire, la pièce apparaît, froide, à sa vraie grandeur ---------- */
    dessinerNaissance(f, dx, dy) {
      const st = this.st, { ctx, W, H, px } = st, { q, T, p } = f, t = f.t, x = this.cx, grand = q > 3, r = grand ? T * .72 : p + .3 + q * .14, c = QUAL[q], y0 = Math.round(H * .46), ouv = clamp((t - (grand ? T * .4 : p + .2)) / (grand ? T * .32 : .25), 0, 1), vu = grand ? t > T * .4 : t > p + .16;
      RIG.veil(ctx, W, H, grand ? (t < T * .4 ? 1 : lerp(1, .8, clamp((t - r) * 2, 0, 1))) : [.42, .55, .66, .72][q], '#07050f'); st.clear();
      if (vu) {
        const l = clamp((t - r) * 3, 0, 1); if (q === 5) this.ciel(px, W, H, ouv); const fx = grand ? 1 - clamp((t - r - .1) * 2.4, 0, 1) : 0; if (fx) { const w = fx * K(ouv, [[0, 1], [.35, 1.5, 'i'], [1, 26, 'i2']]) + Math.sin(this.t * 3) * 1.5; pxfill(px, W, H, [[x - w * .8, 0], [x + w * .8, 0], [x + w * 1.6, H], [x - w * 1.6, H]], c32(c[1], 60)); pxfill(px, W, H, [[x - w * .5, 0], [x + w * .5, 0], [x + w, H], [x - w, H]], c32(c[1], 90)); pxfill(px, W, H, [[x - w * .2, 0], [x + w * .2, 0], [x + w * .4, H], [x - w * .4, H]], c32(c[0], ouv < .9 ? 255 : 120)); }
        if (q > 1 && l) this.rayons(px, W, H, x, y0, q, l); if (q === 3 || q === 5) this.couronne(px, W, H, x, y0, q, l || clamp((t - p) * 1.4, 0, 1));
        const f2 = this.P.f, yy = y0 + Math.sin(this.t * 1.7) * 2.6 + (grand ? (1 - K(clamp((t - T * .4) / (T * .34), 0, 1), [[0, 0], [1, 1, 'o']])) * H * .5 : t < r + .2 ? (1 - clamp((t - p - .1) / .24, 0, 1)) * 20 : 0);
        if (f2) { const o = this.on || (this.on = { amb: .04, lights: [{ x: 0, y: 0, z: 30, r: 54, c: [255, 246, 226], i: 1, gain: .3 }], rim: RIG.hex(c[1]), rimK: .8, flash: 0, flashC: RIG.hex(c[0]) }), l0 = o.lights[0]; l0.x = x + Math.sin(this.t * 1.1) * 60; l0.y = yy - 30 + Math.cos(this.t * .8) * 30; o.rim = RIG.hex(c[1]); o.flash = grand && t < r ? .92 : clamp(1 - (t - r) * 3.4, 0, .9); RIG.draw(px, W, H, f2, x, yy, o); this.reflet(px, W, H, f2, x, yy, c); }
      }
      if (vu && t > r - .1) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.round((.5 + Math.sin(this.t * 3) * .14) * 8) / 8; ctx.drawImage(glow(84, c[1], .34 + q * .03), x - 84, y0 - 84); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; } // la lueur passe derrière : devant, elle mangeait le modelé de l'argent
      this.exploser(px, W, H, 0, 0); this.fx.draw(px, W, H, 0, 0); this.fx.stars(px, W, H, 0, 0); st.flush(dx, dy);
      for (const v of this.vol) this.volute(ctx, v);
      st.clear(); this.fx.numbers(px, W, H, 0, 0); st.flush();
    }
    /* un trait de lumière glisse sur la pièce toutes les trois secondes */
    reflet(px, W, H, f, x, y, c) { const u = (this.t % 2.8) / .5; if (u > 1) return; const X0 = Math.round(x) - f.ax, Y0 = Math.round(y) - f.ay, d = u * (f.w + f.h); for (let j = 0; j < f.h; j++) for (let i = Math.max(0, Math.floor(d - j - 5)); i < Math.min(f.w, d - j + 3); i++) if (f.mat[j * f.w + i] && !(f.flag[j * f.w + i] & RIG.LINE)) plot(px, W, H, X0 + i, Y0 + j, i + j > d - 1 || i + j < d - 4 ? c32(c[0]) : BLANC); }
    rayons(px, W, H, x, y, q, k) { const n = 9 + (q & 1), a0 = this.t * .22; for (let s = 0; s < 2; s++) for (let i = 0; i < n; i++) { const a = (s ? -a0 * 1.4 : a0) + i / n * TAU + s * .3, l = (s ? 86 + (i % 3) * 16 : 190) * k, w = s ? .07 : .12; pxfill(px, W, H, [[x + Math.cos(a) * 16, y + Math.sin(a) * 16], [x + Math.cos(a - w) * l * (s ? .72 : 1), y + Math.sin(a - w) * l * (s ? .72 : 1)], [x + Math.cos(a) * l, y + Math.sin(a) * l], [x + Math.cos(a + w) * l * (s ? .72 : 1), y + Math.sin(a + w) * l * (s ? .72 : 1)]], s ? c32(QUAL[q][1], 110) : Q9[q][1]); } }
    couronne(px, W, H, x, y, q, k) { const n = 22; for (let i = 0; i < n; i++) { const a = i / n * TAU + this.t * 1.5, r = (70 + Math.sin(this.t * 2 + i * 2.4) * 5) * (1.6 - .6 * k); if (i / n > k) continue; for (let j = 0; j < 12; j++) { const b = a - j * .017, X = x + Math.cos(b) * r, Y = y + Math.sin(b) * r * .92, c = Q32[q][j < 4 ? 0 : j < 8 ? 1 : 2]; plot(px, W, H, X, Y, c); if (j < 7) plot(px, W, H, X, Y + 1, c); } if (i % 3 === 0) { plot(px, W, H, x + Math.cos(a) * r + 1, y + Math.sin(a) * r * .92, BLANC); plot(px, W, H, x + Math.cos(a) * r, y + Math.sin(a) * r * .92 - 1, BLANC); } } }
    /* Mythique : la voûte se déchire, on voit le ciel */
    ciel(px, W, H, k) { const cx = this.cx, rx = W * .62 * k, ry = 74 * k, S = ['#0c0a2c', '#2a1250', '#6a1a52', '#c02c40'].map((c) => c32(c)); for (let y = 0; y < ry + 6; y++) for (let x = 0; x < W; x++) { const d = Math.hypot((x - cx) / (rx + .1), y / (ry + .1)) + (noise(x * .09, y * .09) - .5) * .34; if (d > 1.04) continue; const h = RIG.hash2(x * 3, y * 7); px[y * W + x] = d > 1 ? NOIR : d > .95 ? c32('#ffe682') : d < .8 && h > .985 && ((this.t * 3 + h * 900) % 5) > 1 ? BLANC : S[d > .84 ? 3 : d + (bayer(x, y) - .5) * .14 > .62 ? 2 : d > .34 ? 1 : 0]; } }
  };
})(window);
