/* scene-heros.js : Ilan dans la fiche de personnage, la nuit, sur une terrasse au bord d'un lac. Ce qu'il porte est la récompense du jeu : la qualité se voit
   (tourbillon à ses pieds, feu d'aura, lueur de l'arme, éclats en orbite), les pièces tombent en place, il les contemple.
   Grand écran : la cité de nuit remplit toute la scène, et le héros se tient dans la vitrine de la fiche (vue.partage.cadre, posé par ecran-heros.js, en pixels CSS). Téléphone : la vitrine est toute la scène. */
(function (root) {
  'use strict';
  const RIG = root.RIG, { Scene, Acteur, SCENES, glow, clamp, lerp, rnd, toCanvas, blitTo, plot, pxline, c32, hash2, CLIPS, MATS } = RIG, SLOTS = root.DATA.corps;
  /* couleurs par qualité, du cœur au bord : [blanc, clair, plein, sombre] ; la dernière rangée sert au tourbillon */
  const QUAL = [['#ffffff', '#dfe6ee', '#a1acbe', '#495067'], ['#ffffff', '#b8dcff', '#5ca0f8', '#2348a8'], ['#ffffff', '#ecc8ff', '#b060ff', '#5a1fb0'], ['#ffffff', '#ffd0b0', '#ff6a3c', '#a81e24'], ['#ffffff', '#fff0a0', '#ffc030', '#c8641c'], ['#ffffff', '#ffb8d8', '#ff3c78', '#8c1464'], ['#ffffff', '#d8ccff', '#8a6cff', '#3c2aa8']];
  const FEUX = QUAL.concat(RIG.LUEURS.slice(1)), feu = (o) => { const l = root.Jeu.renfort.lueur(o); return l ? 6 + l : o.q; }; // une arme renforcée brûle de la couleur de son palier
  const TON = FEUX.map((q) => q.map((c) => c32(c))), POIDS = [0, 0, 1.2, 2.4, 4.2, 6];
  const PETALES = ['#ffd0ea', '#f68cc4', '#d85ea8'], POSES = ['regard', 'contemple', 'garde', 'fier', 'joie'];

  /* la cité de nuit, montée pièce par pièce ; petite : celle de la vitrine */
  class Nuit {
    constructor(W, H, vite) { this.W = W; this.H = H; const c = (this.c = RIG.NUIT.compose(W, H)); this.l = c.couches.map((x) => Object.assign({ c: null }, x)); for (const x of this.l) RIG.ask('nuitHeros', [W, H, x.piece], (s) => { x.c = toCanvas(s); }, { front: !!vite }); }
    get pret() { return this.l.every((x) => x.c); }
    dessine(ctx, x, y, cam, devant) { for (const l of this.l) if (l.c && (devant === undefined || (l.parallaxe > 1) === devant)) ctx.drawImage(l.c, x + l.x - Math.round(cam * l.parallaxe), y + l.y); }
    /* ce qui vit : la lune respire, les fenêtres vacillent, l'eau scintille, les lanternes brûlent */
    vie(ctx, x, y, cam, t) {
      const c = this.c, k = this.W < 300 ? .6 : 1; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .16 + .05 * Math.sin(t * .8); const r = Math.round(c.lune[2] * 1.7); ctx.drawImage(glow(r, '#b8a8ff', .5), x + c.lune[0] - Math.round(cam * .04) - r, y + c.lune[1] - r);
      for (let i = 0; i < c.lanternes.length; i++) { const [a, b, , p] = c.lanternes[i], v = .3 + .12 * Math.sin(t * (4 + i % 3) + i * 2) * Math.sin(t * 2.3 + i), q = Math.round((p > 1 ? 20 : p === 1 ? 18 : 11) * k); ctx.globalAlpha = v; ctx.drawImage(glow(q, '#ff9a3c', .5), x + Math.round(a - cam * (p || .3)) - q, y + Math.round(b) - q); }
      ctx.globalCompositeOperation = 'source-over'; const [, y0, , y1] = c.reflets; ctx.globalAlpha = .8; for (let i = 0; i < this.W / 9; i++) { const u = hash2(i, 41), a = Math.sin(t * (1.4 + u * 2) + i * 2.6); if (a < .45) continue; ctx.fillStyle = i % 3 ? (i % 3 === 1 ? '#ffd890' : '#ffb050') : '#d8ccff'; ctx.fillRect(x + Math.round(hash2(i, 7) * this.W), y + Math.round(lerp(y0, y1, hash2(i, 11))), a > .8 ? 4 : 2, 1); } ctx.globalAlpha = 1;
    }
  }
  /* des pétales : ils tombent en travers, portés par une brise qui respire */
  function petales(ctx, x, y, W, H, t, n) { for (let i = 0; i < n; i++) { const k = hash2(i, 3), v = 7 + k * 10, a = t * v * .7 + hash2(i, 5) * W * 1.4 + Math.sin(t * (.5 + k) + i) * 9, X = Math.round(((a % (W + 20)) + W + 20) % (W + 20)) - 10, Y = Math.round((t * v + hash2(i, 9) * H * 1.3) % (H + 12)) - 6; if (X < 0 || X >= W - 1 || Y < 0 || Y >= H - 1) continue; const f = Math.sin(t * (2 + k * 2) + i * 1.7); ctx.fillStyle = PETALES[i % 3]; ctx.fillRect(x + X, y + Y, f > -.3 ? 2 : 1, 1); if (f > .4) ctx.fillRect(x + X + (i & 1), y + Y + 1, 1, 1); } }

  SCENES.heros = class extends Scene {
    entrer() {
      this.compagnie = []; this.chute = null; this.attente = 3.5; this.tour = 0; this.reflet = -1; this.pas = 0; this.fini = 0; this.cam = 0; this.camVise = 0; this.eq = {}; this.ilan = new Acteur('humain', 0, 0, this.tenue()); this.taille(); this.lire(); this.ilan.prepare(['repos', 'regard', 'contemple', 'fier', 'joie']);
    }
    get pret() { return !!(this.fond && this.fond.pret && (!this.grand || this.grand.pret) && (RIG.SYNC || CLIPS.ready('humain', 'repos', this.ilan.tenue))); }
    porte(k) { const id = this.s.porte[k]; return id ? this.s.objets.find((o) => o.id === id) || null : null; }
    tenue(essai) { const t = RIG.tenueIlan(this.s, essai); t.k = this.k || 2; return t; }
    /* la vitrine : le cadre de la fiche, ou toute la scène */
    taille() {
      const { W, H } = this, st = this.st, c = this.p.cadre, u = st.u || 2; let C = { x: 0, y: 0, w: W, h: H }; if (c) { const ox = (st.el.clientWidth - W * u) / 2, oy = st.el.clientHeight - H * u, x = clamp(Math.floor((c.x - ox) / u), 0, W - 60), y = clamp(Math.floor((c.y - oy) / u), 0, H - 60); C = { x, y, w: clamp(Math.ceil((c.x + c.w - ox) / u) - x, 60, W - x), h: clamp(Math.ceil((c.y + c.h - oy) / u) - y, 60, H - y) }; }
      const cle = [W, H, C.x, C.y, C.w, C.h].join(); if (cle === this.cle) return; this.cle = cle; this.C = C; this.cadre = c || null; const { w, h } = C; this.cx = w >> 1;
      if (!this.fond || this.fond.W !== w || this.fond.H !== h) { this.fond = new Nuit(w, h, true); this.toile = document.createElement('canvas'); this.toile.width = w; this.toile.height = h; this.tx = this.toile.getContext('2d'); this.img = this.tx.createImageData(w, h); this.px = new Uint32Array(this.img.data.buffer); this.chaud = new Uint8Array(w * h); this.teinte = new Uint8Array(w * h); }
      this.grand = !c ? null : this.grand && this.grand.W === W && this.grand.H === H ? this.grand : new Nuit(W, H, true); this.pied = c ? h - Math.max(10, Math.round(h * .07)) : this.fond.c.pied;
      const k = clamp(Math.round((this.pied - 8) / 63 * 10) / 10, 1.5, 3); if (k !== this.k) { this.k = k; this.cleTenue = ''; this.amis = null; } this.ilan.x = this.cx - 4; this.ilan.y = this.pied;
    }
    /* la partie change rarement : on ne refait la tenue que quand il le faut */
    lire() {
      const s = this.s, p = this.p.heros, essai = (p && p.essai) || null, cle = SLOTS.map((k) => { const o = this.porte(k); return o ? [o.id, o.q, o.t, o.plus].join('.') : ''; }).join() + '|' + (essai ? [essai.id, essai.slot, essai.famille, essai.t].join() : ''); if (cle !== this.cleTenue) {
        this.cleTenue = cle; this.essai = essai; this.eq = {}; let n = 0, best = 0; for (const k of SLOTS) { const o = (this.eq[k] = this.porte(k)); if (o) { n += (POIDS[o.q] + (o.plus >= 7 ? .5 + (o.plus - 7) * .25 : 0)) * (root.DATA.petites.includes(k) ? .4 : 1); best = Math.max(best, o.q); } } this.force = n; this.best = best; this.sobre = this.tenue(); this.ilan.tenue = essai ? this.tenue(essai) : this.sobre; this.ilan.prepare(['repos', 'regard', 'contemple']); }
      if (this.cadre) return; const a = s.equipe.slice(0, 2).join(); if (a !== this.amis) { // au téléphone, la vitrine est large : ses compagnons l'encadrent
        this.amis = a; const W = this.C.w; this.compagnie = a ? a.split(',').map((id, i) => { const t = RIG.tenueAmi(s, id); t.k = 1.2 * (t.k || 1); const c = new Acteur(RIG.genreMembre(id), 0, this.pied - 7, t), l = RIG.large(c), d = clamp(Math.min(66, W * .33) + (l - 40) * .22, W * .28, W * .5 - l * .3); c.x = Math.round(this.cx + (i === 1 ? 1 : -1) * d); c.flip = i === 1; c.t = .4 * i; c.vit = rnd(4, 9); return c.prepare(['repos', 'regard', 'salue']); }) : []; }
    }
    /* où tombe chaque pièce sur lui, en pixels de la vitrine */
    reperes() {
      const a = this.ilan, m = a.frame.meta, R = (this.rep = this.rep || { ilan: [0, 0] }), set = (k, x, y) => { const r = R[k] || (R[k] = [0, 0]); r[0] = Math.round(x); r[1] = Math.round(y); }, K = this.k / 2;
      const h = m.head || [6, -88 * K], c = m.chest || [2, -58 * K], g = m.hand || [16, -52 * K], w = m.wa || 0, l = (m.len || 8) * 1.1; set('casque', a.sx + h[0], a.y + h[1]); set('armure', a.sx + c[0], a.y + c[1]); set('collier', a.sx + c[0], a.y + c[1] - 10 * K); set('talisman', a.sx + c[0], a.y + c[1] + 5 * K); set('arme', a.sx + g[0] + Math.cos(w) * l, a.y + g[1] + Math.sin(w) * l); set('anneau', a.sx + g[0], a.y + g[1]); set('gants', a.sx + g[0], a.y + g[1]); set('ceinture', a.sx + c[0], a.y - 42 * K); set('jambieres', a.sx, a.y - 28 * K); set('bottes', a.sx, a.y - 6 * K); set('ilan', a.sx, a.y - 24 * K); return R;
    }
    /* les petites flèches de la vitrine : la pose suivante, ou la précédente */
    poser(sens) { this.tour = (this.tour + sens + POSES.length) % POSES.length; const g = POSES[this.tour]; if (CLIPS.clipOf('humain', g)) { this.ilan.play(g); this.attente = 5; this.reflet = 0; } }

    evenement(e) {
      if (e.type === 'porter' && e.objet) { const o = e.objet, { force, best, eq } = this, vieux = this.ilan.tenue; this.lire(); this.neuf = { tenue: this.ilan.tenue, force: this.force, best: this.best, eq: this.eq }; Object.assign(this, { force, best, eq }); this.ilan.tenue = vieux; // rien ne change avant l'impact
        const c = (this.chute = { o, t: 0, s: null }); RIG.ask(...(o.emb ? ['iconeEmbleme', [o.emb, 48]] : ['item', [o.slot === 'arme' ? o.famille || 'lame' : o.slot, o.t, 48]]), (s) => { c.s = s.px ? s : RIG.flatten(s); }, { front: true }); }
      else if (e.type === 'renfort' && e.reussi) { const r = this.reperes()[e.objet && e.objet.slot] || this.reperes().arme, q = QUAL[(e.objet && e.objet.q) || 1]; this.fx.sparks(r[0], r[1], 22, q, { v0: 50, v1: 160 }); this.fx.star(r[0], r[1], 16, q); this.eclair(.3, q[1]); this.reflet = 0; }
      else if (e.type === 'niveau' || e.type === 'titre') { this.ilan.play('joie'); this.fx.ring(this.cx, this.pied - 2, 60, QUAL[4], { sq: .2 }); this.attente = 4; }
    }
    impact() { // la pièce se pose : éclair, étincelles, puis il la contemple
      const o = this.chute.o, q = QUAL[o.q], r = this.reperes()[o.slot]; this.chute = null; const { tenue, ...reste } = this.neuf; this.ilan.tenue = tenue; Object.assign(this, reste); this.secouer(3 + o.q * .7); this.arret(.05 + o.q * .012); this.eclair(.26 + o.q * .06, q[1]); this.fx.star(r[0], r[1], 15 + o.q * 3, q); this.fx.ring(r[0], r[1], 26 + o.q * 7, q); if (o.q > 2) this.fx.ring(r[0], r[1], 50 + o.q * 9, q, { wait: .08 }); this.fx.sparks(r[0], r[1], 18 + o.q * 8, q, { v0: 60, v1: 170 + o.q * 22, life: .7 }); this.fx.ring(this.cx, this.pied, 62, q, { sq: .18, wait: .04 });
      this.fx.dust(this.cx, this.pied, 8, ['#5f5976', '#b9b1be'], { w: 22, s: 1.4 }); this.lueur(r[0], r[1], q[2], 1, 60, .5); for (let i = 0; i < 6 + o.q * 3; i++) this.fx.ember(r[0] + rnd(-14, 14), r[1] + rnd(-10, 10), { cols: q, big: true }); this.reflet = 0; this.ilan.play(o.slot === 'arme' ? 'contemple' : o.q > 2 ? 'joie' : 'regard'); this.attente = 5;
    }
    toucher(x, y) {
      if (this.p.autre) return 'autre'; const C = this.C; x -= C.x; y -= C.y; if (x < 0 || y < 0 || x >= C.w || y >= C.h) return null; const R = this.reperes(), a = this.ilan, K = this.k / 2; let q = null, d = 15 * K; for (const k of ['casque', 'armure', 'arme', 'jambieres', 'bottes']) { const e = Math.hypot(x - R[k][0], y - R[k][1]); if (e < d) { d = e; q = k; } }
      if (!q && Math.abs(x - a.sx) < 26 * K && y > a.y - 104 * K && y < a.y + 6) q = 'ilan'; if (q && !this.chute) { const r = R[q], o = this.eq[q]; this.fx.sparks(r[0], r[1], 7, QUAL[o ? o.q : 0], { v0: 20, v1: 70 }); this.reflet = 0; if (a.clip === 'repos') { a.play('regard'); this.attente = 4; } } return q;
    }

    avancer(dt) {
      if (this.p.cadre !== this.cadre) this.taille(); this.lire(); if (this.p.autre) { this.cam += ((this.calme ? 0 : Math.sin(this.t * .11) * 5) - this.cam) * Math.min(1, dt * 1.5); if (this.chute) this.impact(); return; } // un membre se tient dans la vitrine : l'interface le dessine par-dessus, Ilan lui laisse la place
      const a = this.ilan, fx = this.fx, C = this.C; if (this.chute) { const c = this.chute; c.t += dt; if (c.t > .46) this.impact(); }
      this.cam += ((this.calme ? 0 : Math.sin(this.t * .11) * 5) - this.cam) * Math.min(1, dt * 1.5);
      a.update(dt); for (const c of this.compagnie) { c.update(dt); if (c.clip === 'repos' && (c.vit -= dt) < 0) { c.vit = rnd(7, 14); c.play(rnd() < .6 ? 'regard' : 'salue'); } } this.reflet = this.reflet >= 0 ? this.reflet + dt * 1.5 : -1; if (this.reflet > 1) this.reflet = -1;
      if ((this.attente -= dt) < 0) { // il change de pose ; les gestes en boucle durent un temps, puis il revient au repos
        if (a.clip !== 'repos') { a.play('repos'); this.attente = rnd(3.5, 6); } else { this.tour = (this.tour + 1) % POSES.length; const g = POSES[this.tour]; a.play(g); this.attente = CLIPS.clipOf('humain', g).loop ? 2.6 : a.dur + rnd(3.5, 6); if (g === 'contemple') this.reflet = 0; } }
      if ((this.fini -= dt) < 0) { this.fini = rnd(2.4, 4.6); if (this.reflet < 0) this.reflet = 0; }
      // éclats au fil de la lame, d'autant plus nombreux que l'arme est belle
      const o = this.arme(), m = a.frame.meta; if (o && m.hand) { const n = Math.max(0, o.q - 1) * .9 + (o.plus >= 7 ? 1.5 + (o.plus - 7) * .8 : 0); if (rnd() < dt * n * 2.4) { const u = rnd(.25, 1) * (m.len || 20) * 2, q = FEUX[feu(o)], x = a.sx + m.hand[0] + Math.cos(m.wa) * u, y = a.y + m.hand[1] + Math.sin(m.wa) * u; if (rnd() < .4) fx.star(x, y, rnd(3, 5), q, { life: .22 }); else fx.ember(x, y, { cols: q, vy: rnd(-26, -8), big: rnd() < .4 }); } }
      if (rnd() < dt * this.force * .7) fx.ember(a.sx + rnd(-24, 24), a.y - rnd(2, 60), { cols: QUAL[this.best], big: rnd() < .3 });
      if ((this.pas += dt) > .045) { this.pas = 0; this.bruler(); }
    }
    arme() { return this.essai && this.essai.slot === 'arme' ? this.essai : this.eq.arme; }

    /* un vrai feu en pixels : la silhouette et la lame le nourrissent, il monte en refroidissant */
    bruler() {
      const { chaud: C, teinte: T } = this, W = this.C.w, H = this.C.h, temps = (this.t * 14) | 0; for (let y = 0; y < H - 1; y++) for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) { const k = Math.imul(x * 73 + 11, 374761393) ^ Math.imul(y * 57 + temps * 131, 668265263), v = Math.imul(k ^ (k >>> 13), 1274126177) >>> 22, j = i + W + (v < 200 ? -1 : v > 823 ? 1 : 0), h = (C[j - 1] + 2 * C[j] + C[j + 1]) >> 2; if (h > 14) { C[i] = h - 4 - (v & 7); T[i] = T[C[j] ? j : C[j - 1] ? j - 1 : j + 1]; } else C[i] = 0; } C.fill(0, (H - 1) * W);
      const seme = (x, y, h, q) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; if (h > C[i]) { C[i] = h; T[i] = q; } }, langue = (x, y) => .45 + .55 * Math.max(0, Math.sin(x * .5 + temps * .16) * Math.sin(x * .21 - temps * .11 + y * .13)); // des langues, pas du bruit
      const a = this.ilan, f = a.frame, X = Math.round(a.sx) - f.ax, Y = Math.round(a.y) - f.ay; if (this.force > 0 && f.w) { const h = Math.min(235, 92 + this.force * 12), q = this.best; for (let y = 1; y < f.h - 1; y++) for (let x = 1; x < f.w - 1; x++) { const i = y * f.w + x; if (f.mat[i] && (!f.mat[i - 1] || !f.mat[i + 1] || !f.mat[i - f.w]) ) seme(X + x, Y + y, h * langue(x, y), q); } }
      const o = this.arme(), m = f.meta; if (o && m.hand && (o.q > 1 || o.plus >= 7)) { const h = Math.min(230, 110 + o.q * 16 + Math.max(0, o.plus - 6) * 9), l = (m.len || 20) * 2, c = Math.cos(m.wa), s = Math.sin(m.wa); for (let u = l * .2; u < l + 2; u++) for (let k = -4; k < 5; k++) seme(a.sx + m.hand[0] + c * u - s * k, a.y + m.hand[1] + s * u + c * k, h * (1 - Math.abs(k) * .09) * langue(u, 0), feu(o)); }
    }

    dessiner() {
      const { ctx } = this.st, C = this.C, T = this.t, dx = this.dx, dy = this.dy; if (this.grand) { this.grand.dessine(ctx, 0, 0, this.cam); this.grand.vie(ctx, 0, 0, this.cam, T); petales(ctx, 0, 0, this.W, this.H, T, 46); ctx.fillStyle = '#05040e'; ctx.globalAlpha = .55; ctx.fillRect(C.x - 2, C.y - 2, C.w + 4, C.h + 4); ctx.globalAlpha = 1; }
      ctx.save(); ctx.beginPath(); ctx.rect(C.x, C.y, C.w, C.h); ctx.clip(); this.vitrine(ctx, C.x + dx, C.y + dy); ctx.restore();
    }
    vitrine(ctx, X, Y) {
      const { px, tx, img, toile } = this, { w: W, h: H } = this.C, T = this.t, a = this.ilan, f = a.frame, cx = this.cx, pied = this.pied, k = this.k / 2, qi = Math.max(this.best, 0), q = QUAL[qi || 6], ton = TON[qi || 6];
      this.fond.dessine(ctx, X, Y, this.cam, false); this.fond.vie(ctx, X, Y, this.cam, T); ctx.globalAlpha = .3; ctx.fillStyle = '#0a0820'; ctx.fillRect(X, Y, W, H); ctx.globalAlpha = 1; if (this.p.autre) { this.fond.dessine(ctx, X, Y, this.cam, true); petales(ctx, X, Y, W, H, T + 30, 14); return; }
      // la lumière autour de lui : la couleur de sa plus belle pièce
      ctx.globalCompositeOperation = 'lighter'; const v = Math.min(.7, .3 + this.force * .02) + .05 * Math.sin(T * 2.2), R = Math.round(56 * k); ctx.globalAlpha = v; ctx.drawImage(glow(R, q[3], .5), X + cx - R, Y + pied - Math.round(52 * k) - R); ctx.globalAlpha = v * .7; ctx.drawImage(glow(Math.round(34 * k), q[2], .4), X + cx - Math.round(34 * k), Y + pied - Math.round(20 * k) - Math.round(34 * k)); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#05030e'; ctx.globalAlpha = .5; const e = Math.round(26 * k); ctx.fillRect(X + cx - e, Y + pied - 2, e * 2, 5); ctx.fillRect(X + cx - Math.round(e * .8), Y + pied - 4, Math.round(e * 1.6), 9); ctx.globalAlpha = 1;

      px.fill(0); if (!this.oI) { this.lampes = [{ x: 0, y: 0, z: 26, r: 60, c: [200, 190, 255], i: .7, gain: .16 }, { x: 0, y: 0, z: 20, r: 40, c: [255, 160, 80], i: .4, gain: .1 }]; this.oI = { rim: [170, 180, 255], rimK: .7, lights: this.lampes, amb: -.01 }; this.oA = { rim: [110, 160, 255], rimK: .55, amb: -.05, tint: [.84, .84, .96] }; }
      this.lampes[0].x = cx + 26 * k; this.lampes[0].y = pied - 128 * k; this.lampes[1].x = cx - 60 * k; this.lampes[1].y = pied - 30; this.oI.flash = this.chute ? clamp((this.chute.t - .36) * 6, 0, .5) : 0;
      for (const c of this.compagnie) c.dessine(px, W, H, this.oA); if (this.force > 9) this.cercle(px, W, H); this.tourbillon(px, W, H, ton, false);
      const B = this.chaud, Q = this.teinte; for (let i = 0; i < B.length; i++) { const h = B[i]; if (h > 26) px[i] = TON[Q[i]][h > 188 ? 0 : h > 132 ? 1 : h > 74 ? 2 : 3]; }
      const n = this.force > 4 ? Math.min(10, 2 + Math.round(this.force * .4)) : 0; this.orbite(px, W, H, n, false); a.dessine(px, W, H, this.oI); if (this.reflet >= 0) this.briller(px, W, H, f, a); if (this.essai) this.clignote(px, W, H, f, a); this.tourbillon(px, W, H, ton, true); this.orbite(px, W, H, n, true);
      if (this.chute && this.chute.s) { const c = this.chute, r = this.reperes()[c.o.slot], u = clamp(c.t / .46, 0, 1), y = lerp(-20, r[1], u * u), S = c.s, W2 = TON[c.o.q]; for (let j = 0; j < 5; j++) { const x = r[0] - 8 + j * 4; pxline(px, W, H, x, y - 14 - hash2(j, c.t * 30 | 0) * 40 * u, x, y - 8, W2[j & 1 ? 2 : 1]); } blitTo(px, W, H, S, r[0] - S.w / 2, y - S.h / 2); }
      this.fx.draw(px, W, H); this.fx.stars(px, W, H); this.fx.numbers(px, W, H); tx.putImageData(img, 0, 0); ctx.drawImage(toile, X, Y); this.halos(X, Y);
      const o = this.arme(), m = f.meta; if (o && m.hand && (o.q > 1 || o.plus >= 7)) { const l = (m.len || 20) * 1.25; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .2 + o.q * .05 + root.Jeu.renfort.lueur(o) * .06 + .06 * Math.sin(T * 3); ctx.drawImage(glow(26, FEUX[feu(o)][2], .5), Math.round(a.sx + m.hand[0] + Math.cos(m.wa) * l) - 26 + X, Math.round(a.y + m.hand[1] + Math.sin(m.wa) * l) - 26 + Y); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
      this.fond.dessine(ctx, X, Y, this.cam, true); petales(ctx, X, Y, W, H, T + 30, 14);
    }
    /* le tourbillon : trois rubans de lumière tournent autour de ses jambes, plus vifs quand ce qu'il porte est beau */
    tourbillon(px, W, H, c, devant) {
      const k = this.k / 2, cx = this.cx, y0 = this.pied, n = this.force > 14 ? 4 : this.force > 5 ? 3 : 2; for (let j = 0; j < n; j++) {
        const R = (40 + j * 9) * k, h = (2 + j * 15) * k, v = 1.5 - j * .22, a0 = this.t * v + j * 2.1, arc = 3.6 + (j & 1) * .8, N = Math.round(R * arc * 1.1); for (let i = 0; i < N; i++) {
          const u = i / N, a = a0 - u * arc, s = Math.sin(a); if (s > 0 !== devant) continue; const e = 1 - u, x = cx + Math.cos(a) * R * (1 - u * .12), y = y0 - h - u * 9 * k + s * R * .27, t = e > .82 ? c[0] : e > .55 ? c[1] : e > .25 ? c[2] : c[3]; if (e < .3 && (i & 1)) continue; plot(px, W, H, x, y, t); if (e > .35) plot(px, W, H, x, y + 1, e > .7 ? c[1] : c[2]); if (e > .72 && devant) plot(px, W, H, x, y - 1, c[2]);
        } }
    }
    cercle(px, W, H) { // grandes panoplies : deux anneaux de runes tournent derrière lui
      const c = TON[this.best], x = this.cx, y = this.pied - 62, n = 360; for (let i = 0; i < n; i++) { const b = i * TAU / n + this.t * .12; if (i % 36 < 27) plot(px, W, H, x + Math.cos(b) * 60, y + Math.sin(b) * 60, c[3]); if (i % 24 < 13) { const d = i * TAU / n - this.t * .2; plot(px, W, H, x + Math.cos(d) * 53, y + Math.sin(d) * 53, c[i % 24 === 6 ? 1 : 2]); } }
      for (let i = 0; i < 10; i++) { const b = i * TAU / 10 + TAU * 31 / 360 + this.t * .12, X = x + Math.cos(b) * 60, Y = y + Math.sin(b) * 60, k = Math.sin(this.t * 3 + i * 1.9) > 0 ? c[1] : c[2]; for (let d = -2; d < 3; d++) for (let e = Math.abs(d) - 2; e < 3 - Math.abs(d); e++) plot(px, W, H, X + d, Y + e, d || e ? k : c[0]); }
    }
    orbite(px, W, H, n, devant) { // éclats de rune qui tournent autour de lui
      const c = TON[this.best], k = this.k / 2; for (let i = 0; i < n; i++) { const b = this.t * .9 + i * TAU / n, s = Math.sin(b); if (s > 0 !== devant) continue; const x = this.cx + Math.cos(b) * 46 * k, y = this.pied - 44 * k + s * 11 + Math.sin(this.t * 1.7 + i * 2) * 5, e = devant ? c[1] : c[3]; plot(px, W, H, x, y, devant ? c[0] : c[2]); plot(px, W, H, x - 1, y, e); plot(px, W, H, x + 1, y, e); plot(px, W, H, x, y - 1, e); plot(px, W, H, x, y + 1, e); if (devant) { plot(px, W, H, x, y - 2, c[2]); plot(px, W, H, x, y + 2, c[2]); } }
    }
    briller(px, W, H, f, a) { // un reflet passe sur le métal
      const X = Math.round(a.sx) - f.ax, Y = Math.round(a.y) - f.ay, d = this.reflet * (f.w + f.h + 20) - 10; for (let y = 0; y < f.h; y++) { const x0 = Math.round(d - y); for (let k = -1; k < 5; k++) { const x = x0 + k, i = y * f.w + x; if (x < 0 || x >= f.w || k === 3 || !f.mat[i] || !MATS[f.mat[i]].curve || f.flag[i] & 1) continue; const sx = X + x, sy = Y + y; if (sx >= 0 && sy >= 0 && sx < W && sy < H) { const p = px[sy * W + sx], e = k === -1 || k === 4 ? .35 : .7; px[sy * W + sx] = (0xff000000 | lerp((p >> 16) & 255, 255, e) << 16 | lerp((p >> 8) & 255, 252, e) << 8 | lerp(p & 255, 244, e)) >>> 0; } } }
    }
    clignote(px, W, H, f, a) { // la pièce essayée : ce qui change de lui est cerné d'un trait qui bat
      const C = a.C, i = C.loop ? Math.floor(a.t * C.n) % C.n : Math.min(C.n - 1, Math.floor(a.t * C.n)), g = CLIPS.get('humain', a.clip, this.sobre, i), c = Math.sin(this.t * 9) > 0 ? c32('#ffffff') : c32('#58ebff'), X = Math.round(a.sx) - f.ax, Y = Math.round(a.y) - f.ay; if (!g) return;
      const ox = g.ax - f.ax, oy = g.ay - f.ay, dif = (x, y) => { const m = x >= 0 && y >= 0 && x < f.w && y < f.h ? f.mat[y * f.w + x] : 0; if (!m) return false; const u = x + ox, v = y + oy; return (u >= 0 && v >= 0 && u < g.w && v < g.h ? g.mat[v * g.w + u] : 0) !== m; };
      for (let y = -1; y <= f.h; y++) for (let x = -1; x <= f.w; x++) { const m = x >= 0 && y >= 0 && x < f.w && y < f.h ? f.mat[y * f.w + x] : 0; if (!m && (dif(x - 1, y) || dif(x + 1, y) || dif(x, y - 1) || dif(x, y + 1))) plot(px, W, H, X + x, Y + y, c); }
    }
  };
  SCENES.heros.fin = true; // sur un grand écran, le trait fin : la cité mérite ses détails
  const TAU = Math.PI * 2;
})(window);
