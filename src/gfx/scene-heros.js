/* scene-heros.js : Ilan sur son estrade. Ce qu'il porte est la récompense du jeu : la qualité se voit (feu d'aura,
   lueur de l'arme, éclats, runes en orbite), les pièces tombent en place, il les contemple. */
(function (root) {
  'use strict';
  const RIG = root.RIG, { Scene, Acteur, SCENES, HEROS, glow, clamp, lerp, rnd, toCanvas, blitTo, plot, pxline, c32, hash2, CLIPS, MATS } = RIG, SLOTS = ['arme', 'armure', 'casque', 'anneau'];
  /* couleurs par qualité, du cœur au bord : [blanc, clair, plein, sombre] ; la dernière rangée sert aux braseros */
  const QUAL = [['#ffffff', '#dfe6ee', '#a1acbe', '#495067'], ['#ffffff', '#b8dcff', '#5ca0f8', '#2348a8'], ['#ffffff', '#ecc8ff', '#b060ff', '#5a1fb0'], ['#ffffff', '#ffd0b0', '#ff6a3c', '#a81e24'], ['#ffffff', '#fff0a0', '#ffc030', '#c8641c'], ['#ffffff', '#ffb8d8', '#ff3c78', '#8c1464'], ['#fff6c8', '#ffd055', '#ff7a24', '#a8261c']];
  const TON = QUAL.map((q) => q.map((c) => c32(c))), FEU = 6, POIDS = [0, 0, 1.2, 2.4, 4.2, 6];

  SCENES.heros = class extends Scene {
    entrer() {
      this.salle = null; this.compagnie = []; this.chute = null; this.attente = 3.5; this.tour = 0; this.reflet = -1; this.pas = 0; this.touche = 0; this.fini = 0; this.ilan = new Acteur('humain', 0, 0, this.tenue()); this.ilan.prepare(['repos', 'regard', 'contemple', 'fier', 'joie']); this.taille(); this.eq = {}; this.lire();
    }
    get pret() { return !!(this.salle && this.lumiere && (RIG.SYNC || CLIPS.ready('humain', 'repos', this.ilan.tenue))); }
    porte(k) { const id = this.s.porte[k]; return id ? this.s.objets.find((o) => o.id === id) || null : null; }
    tenue(essai) { const t = RIG.tenueIlan(this.s); t.k = 2; if (essai) { if (essai.slot === 'arme') { t.arme = essai.t; t.famille = essai.famille || 'lame'; } else if (essai.slot === 'armure' || essai.slot === 'casque') t[essai.slot] = essai.t; } return t; }
    taille() {
      const { W, H } = this, L = (this.L = HEROS.plan(W, H)), cle = W + 'x' + H; this.cle = cle; const go = (q, f) => RIG.ask('heros', [q, W, H], (s) => { if (this.cle === cle) f(toCanvas(s)); }, { front: true }); go('salle', (c) => { this.salle = c; }); go('cone', (c) => { this.lumiere = c; });
      this.ilan.x = L.cx - 5; this.ilan.y = L.pied; this.chaud = new Uint8Array(W * H); this.teinte = new Uint8Array(W * H); this.ecart = Math.min(W * .4, 80) + 4; this.amis = null;
    }
    /* la partie change rarement : on ne refait la tenue que quand il le faut */
    lire() {
      const s = this.s, p = this.p.heros, essai = (p && p.essai) || null, cle = SLOTS.map((k) => s.porte[k]).join() + '|' + (essai ? [essai.id, essai.slot, essai.famille, essai.t].join() : ''); if (cle !== this.cleTenue) {
        this.cleTenue = cle; this.essai = essai; this.eq = {}; let n = 0, best = 0; for (const k of SLOTS) { const o = (this.eq[k] = this.porte(k)); if (o) { n += POIDS[o.q] + (o.plus >= 7 ? .5 + (o.plus - 7) * .25 : 0); best = Math.max(best, o.q); } } this.force = n; this.best = best; this.sobre = this.tenue(); this.ilan.tenue = essai ? this.tenue(essai) : this.sobre; this.ilan.prepare(['repos', 'regard', 'contemple']); }
      const a = s.equipe.slice(0, 3).join(); if (a !== this.amis) { // un de chaque côté, le troisième plus loin, dans l'ombre ; un corps large s'écarte
        this.amis = a; const L = this.L, W = this.W; this.compagnie = a ? a.split(',').map((id, i) => { const t = RIG.tenueAmi(s, id); t.k = [1.35, 1.35, 1.08][i] * (t.k || 1); const c = new Acteur(RIG.genreMembre(id), 0, L.pied - [9, 9, 21][i], t), l = RIG.large(c), d = i > 1 ? Math.min(92, W * .44) : clamp(Math.min(66, W * .33) + (l - 40) * .22, W * .28, W * .5 - l * .3); c.x = Math.round(L.cx + (i === 1 ? 1 : -1) * d); c.flip = i === 1; c.t = .4 * i; c.vit = rnd(4, 9); return c.prepare(['repos', 'regard', 'salue']); }) : []; this.compagnie.sort((p, q) => p.y - q.y); }
    }
    /* où tombe chaque pièce sur lui (pixels de scène) : pour le toucher et les étiquettes de l'interface */
    reperes() {
      const a = this.ilan, m = a.frame.meta, R = (this.rep = this.rep || { arme: [0, 0], armure: [0, 0], casque: [0, 0], anneau: [0, 0], ilan: [0, 0] }), set = (k, x, y) => { R[k][0] = Math.round(x); R[k][1] = Math.round(y); };
      const h = m.head || [6, -88], c = m.chest || [2, -58], g = m.hand || [16, -52], w = m.wa || 0, l = (m.len || 8) * 1.1; set('casque', a.sx + h[0], a.y + h[1]); set('armure', a.sx + c[0], a.y + c[1]); set('arme', a.sx + g[0] + Math.cos(w) * l, a.y + g[1] + Math.sin(w) * l); set('anneau', a.sx + g[0], a.y + g[1]); set('ilan', a.sx, a.y - 24); return R;
    }

    evenement(e) {
      if (e.type === 'porter' && e.objet) { const o = e.objet, { force, best, eq } = this, vieux = this.ilan.tenue; this.lire(); this.neuf = { tenue: this.ilan.tenue, force: this.force, best: this.best, eq: this.eq }; Object.assign(this, { force, best, eq }); this.ilan.tenue = vieux; // rien ne change avant l'impact
        const c = (this.chute = { o, t: 0, s: null }); RIG.ask('item', [o.slot === 'arme' ? o.famille || 'lame' : o.slot, o.t, 48], (s) => { c.s = s.px ? s : RIG.flatten(s); }, { front: true }); }
      else if (e.type === 'renfort' && e.reussi) { const r = this.reperes()[e.objet && e.objet.slot] || this.reperes().arme, q = QUAL[(e.objet && e.objet.q) || 1]; this.fx.sparks(r[0], r[1], 22, q, { v0: 50, v1: 160 }); this.fx.star(r[0], r[1], 16, q); this.eclair(.3, q[1]); this.reflet = 0; }
      else if (e.type === 'niveau' || e.type === 'titre') { this.ilan.play('joie'); this.fx.ring(this.L.cx, this.L.pied - 2, 60, QUAL[4], { sq: .2 }); this.attente = 4; }
    }
    impact() { // la pièce se pose : éclair, étincelles, puis il la contemple
      const o = this.chute.o, q = QUAL[o.q], r = this.reperes()[o.slot]; this.chute = null; const { tenue, ...reste } = this.neuf; this.ilan.tenue = tenue; Object.assign(this, reste); this.secouer(3 + o.q * .7); this.arret(.05 + o.q * .012); this.eclair(.26 + o.q * .06, q[1]); this.fx.star(r[0], r[1], 15 + o.q * 3, q); this.fx.ring(r[0], r[1], 26 + o.q * 7, q); if (o.q > 2) this.fx.ring(r[0], r[1], 50 + o.q * 9, q, { wait: .08 }); this.fx.sparks(r[0], r[1], 18 + o.q * 8, q, { v0: 60, v1: 170 + o.q * 22, life: .7 }); this.fx.ring(this.L.cx, this.L.pied, 62, q, { sq: .18, wait: .04 });
      this.fx.dust(this.L.cx, this.L.pied, 8, ['#5f5976', '#b9b1be'], { w: 22, s: 1.4 }); this.lueur(r[0], r[1], q[2], 1, 60, .5); for (let i = 0; i < 6 + o.q * 3; i++) this.fx.ember(r[0] + rnd(-14, 14), r[1] + rnd(-10, 10), { cols: q, big: true }); this.reflet = 0; this.ilan.play(o.slot === 'arme' ? 'contemple' : o.q > 2 ? 'joie' : 'regard'); this.attente = 5;
    }
    toucher(x, y) {
      const R = this.reperes(), a = this.ilan, m = a.frame.meta, g = m.hand || [16, -52], ax = a.sx + g[0], ay = a.y + g[1], w = m.wa || 0, l = (m.len || 24) * 2, u = clamp((x - ax) * Math.cos(w) + (y - ay) * Math.sin(w), 0, l), d = Math.hypot(x - ax - Math.cos(w) * u, y - ay - Math.sin(w) * u);
      let q = null; if (Math.hypot(x - R.anneau[0], y - R.anneau[1]) < 9) q = 'anneau'; else if (Math.hypot(x - R.casque[0], y - R.casque[1]) < 17) q = 'casque'; else if (d < 11 && this.eq.arme) q = 'arme'; else if (Math.abs(x - R.armure[0]) < 18 && Math.abs(y - R.armure[1]) < 21) q = 'armure'; else if (Math.abs(x - a.sx) < 26 && y > a.y - 104 && y < a.y + 6) q = 'ilan';
      if (q && !this.chute) { const r = R[q], o = this.eq[q]; this.fx.sparks(r[0], r[1], 7, QUAL[o ? o.q : 0], { v0: 20, v1: 70 }); this.reflet = 0; if (q === 'ilan' && a.clip === 'repos') { a.play('regard'); this.attente = 4; } } return q;
    }

    avancer(dt) {
      this.lire(); const a = this.ilan, L = this.L, fx = this.fx; if (this.chute) { const c = this.chute; c.t += dt; if (c.t > .46) this.impact(); }
      a.update(dt); for (const c of this.compagnie) { c.update(dt); if (c.clip === 'repos' && (c.vit -= dt) < 0) { c.vit = rnd(7, 14); c.play(rnd() < .6 ? 'regard' : 'salue'); } } this.reflet = this.reflet >= 0 ? this.reflet + dt * 1.5 : -1; if (this.reflet > 1) this.reflet = -1;
      if ((this.attente -= dt) < 0) { // il change de pose ; les gestes en boucle durent un temps, puis il revient au repos
        if (a.clip !== 'repos') { a.play('repos'); this.attente = rnd(3.5, 6); } else { const l = ['regard', this.eq.arme ? 'contemple' : 'regard', 'garde', 'regard', 'joie', 'fier'], g = l[this.tour++ % l.length]; a.play(g); this.attente = CLIPS.clipOf('humain', g).loop ? 2.6 : a.dur + rnd(3.5, 6); if (g === 'contemple') this.reflet = 0; } }
      if ((this.fini -= dt) < 0) { this.fini = rnd(2.4, 4.6); if (this.reflet < 0) this.reflet = 0; }
      // éclats au fil de la lame, d'autant plus nombreux que l'arme est belle
      const o = this.arme(), m = a.frame.meta; if (o && m.hand) { const n = Math.max(0, o.q - 1) * .9 + (o.plus >= 7 ? 1.5 + (o.plus - 7) : 0); if (rnd() < dt * n * 2.4) { const u = rnd(.25, 1) * (m.len || 20) * 2, q = QUAL[o.q], x = a.sx + m.hand[0] + Math.cos(m.wa) * u, y = a.y + m.hand[1] + Math.sin(m.wa) * u; if (rnd() < .4) fx.star(x, y, rnd(3, 5), q, { life: .22 }); else fx.ember(x, y, { cols: q, vy: rnd(-26, -8), big: rnd() < .4 }); } }
      if (rnd() < dt * this.force * .9) fx.ember(a.sx + rnd(-24, 24), a.y - rnd(2, 60), { cols: QUAL[this.best], big: rnd() < .3 });
      for (let s = -1; s < 2; s += 2) if (rnd() < dt * 2.4) fx.ember(L.cx + s * this.ecart + rnd(-5, 5), L.sol - 18, { cols: QUAL[FEU] });
      if ((this.pas += dt) > .045) { this.pas = 0; this.bruler(); }
    }
    arme() { return this.essai && this.essai.slot === 'arme' ? this.essai : this.eq.arme; }

    /* un vrai feu en pixels : la silhouette et la lame le nourrissent, il monte en refroidissant */
    bruler() {
      const { W, H, chaud: C, teinte: T, L } = this, temps = (this.t * 14) | 0; for (let y = 0; y < H - 1; y++) for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) { const k = Math.imul(x * 73 + 11, 374761393) ^ Math.imul(y * 57 + temps * 131, 668265263), v = Math.imul(k ^ (k >>> 13), 1274126177) >>> 22, j = i + W + (v < 200 ? -1 : v > 823 ? 1 : 0), h = (C[j - 1] + 2 * C[j] + C[j + 1]) >> 2; if (h > 14) { C[i] = h - 4 - (v & 7); T[i] = T[C[j] ? j : C[j - 1] ? j - 1 : j + 1]; } else C[i] = 0; } C.fill(0, (H - 1) * W);
      const seme = (x, y, h, q) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; if (h > C[i]) { C[i] = h; T[i] = q; } }, langue = (x, y) => .45 + .55 * Math.max(0, Math.sin(x * .5 + temps * .16) * Math.sin(x * .21 - temps * .11 + y * .13)); // des langues, pas du bruit
      for (let s = -1; s < 2; s += 2) for (let x = -7; x < 8; x++) seme(L.cx + s * this.ecart + x, L.sol - 15, (255 - Math.abs(x) * 16) * (.6 + .4 * langue(x * 2, s * 9)), FEU);
      const a = this.ilan, f = RIG.masque(a.frame), X = Math.round(a.sx) - f.ax, Y = Math.round(a.y) - f.ay; if (this.force > 0 && f.w) { const h = Math.min(235, 92 + this.force * 12), q = this.best; for (let y = 1; y < f.h - 1; y++) for (let x = 1; x < f.w - 1; x++) { const i = y * f.w + x; if (f.mat[i] && (!f.mat[i - 1] || !f.mat[i + 1] || !f.mat[i - f.w]) ) seme(X + x, Y + y, h * langue(x, y), q); } }
      const o = this.arme(), m = f.meta; if (o && m.hand && (o.q > 1 || o.plus >= 7)) { const h = Math.min(230, 110 + o.q * 16 + Math.max(0, o.plus - 6) * 9), l = (m.len || 20) * 2, c = Math.cos(m.wa), s = Math.sin(m.wa); for (let u = l * .2; u < l + 2; u++) for (let k = -4; k < 5; k++) seme(a.sx + m.hand[0] + c * u - s * k, a.y + m.hand[1] + s * u + c * k, h * (1 - Math.abs(k) * .09) * langue(u, 0), o.q); }
    }

    dessiner() {
      const st = this.st, { ctx, px, W, H } = st, L = this.L, T = this.t, dx = this.dx, dy = this.dy, a = this.ilan, f = a.frame, q = QUAL[this.best], cx = L.cx;
      ctx.drawImage(this.salle, dx, dy); if (dx || dy) { ctx.fillStyle = '#0e0c1a'; if (dx) ctx.fillRect(dx > 0 ? 0 : W + dx, 0, Math.abs(dx), H); if (dy) ctx.fillRect(0, dy > 0 ? 0 : H + dy, W, Math.abs(dy)); }
      ctx.globalCompositeOperation = 'lighter'; const v = Math.sin(T * 9) * Math.sin(T * 5.3); for (let s = -1; s < 2; s += 2) { ctx.globalAlpha = .62 + .12 * v * s; ctx.drawImage(glow(44, '#ff8a34', .5), Math.round(cx + s * this.ecart) - 44 + dx, L.sol - 68 + dy); }
      ctx.globalAlpha = .24 + .06 * Math.sin(T * .7); ctx.drawImage(glow(56, '#4f8cff', .5), cx - 56 + dx, L.vy - 22 + dy); ctx.globalAlpha = .9; ctx.drawImage(this.lumiere, dx, dy);
      if (this.force > 0) { ctx.globalAlpha = Math.min(.75, .16 + this.force * .035) + .05 * Math.sin(T * 2.2); ctx.drawImage(glow(58, q[2], .5), Math.round(a.sx) - 58 + dx, L.pied - 106 + dy); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#07050f'; ctx.globalAlpha = .55; ctx.fillRect(cx - 32 + dx, L.pied - 2 + dy, 58, 5); ctx.fillRect(cx - 25 + dx, L.pied - 4 + dy, 44, 9); ctx.globalAlpha = 1;

      st.clear(); if (!this.oI) { this.lampes = [{ x: 0, y: 0, z: 26, r: 60, c: [255, 226, 170], i: .8, gain: .16 }, { x: 0, y: 0, z: 20, r: 40, c: [255, 140, 56], i: .55, gain: .1 }]; this.oI = { rim: [150, 200, 255], rimK: .6, lights: this.lampes, amb: -.02 }; this.oA = { rim: [110, 160, 255], rimK: .4, amb: -.28, tint: [.56, .58, .82] }; }
      this.lampes[0].x = cx + 26; this.lampes[0].y = L.pied - 128; this.lampes[1].x = cx + this.ecart; this.lampes[1].y = L.sol - 20; this.oI.flash = this.chute ? clamp((this.chute.t - .36) * 6, 0, .5) : 0;
      for (const c of this.compagnie) { c.dessine(px, W, H, this.oA); }
      if (this.force > 9) this.cercle(px, W, H);
      const C = this.chaud, Q = this.teinte; for (let i = 0; i < C.length; i++) { const h = C[i]; if (h > 26) px[i] = TON[Q[i]][h > 188 ? 0 : h > 132 ? 1 : h > 74 ? 2 : 3]; }
      const n = this.force > 4 ? Math.min(10, 2 + Math.round(this.force * .4)) : 0; this.orbite(px, W, H, n, false); a.dessine(px, W, H, this.oI); if (this.reflet >= 0) this.briller(px, W, H, f, a); if (this.essai) this.clignote(px, W, H, f, a); this.orbite(px, W, H, n, true);
      if (this.chute && this.chute.s) { const c = this.chute, r = this.reperes()[c.o.slot], u = clamp(c.t / .46, 0, 1), y = lerp(-20, r[1], u * u), S = c.s, W2 = TON[c.o.q]; for (let k = 0; k < 5; k++) { const X = r[0] - 8 + k * 4; pxline(px, W, H, X, y - 14 - hash2(k, c.t * 30 | 0) * 40 * u, X, y - 8, W2[k & 1 ? 2 : 1]); } blitTo(px, W, H, S, r[0] - S.w / 2, y - S.h / 2); }
      for (let i = 0; i < 26; i++) { const k = hash2(i, 3), w = 14 + 34 * hash2(i, 4), y = L.pied - ((T * (3 + k * 5) + hash2(i, 5) * 160) % 150), x = cx + Math.sin(T * (.2 + k * .3) + i * 2.4) * w; if (Math.sin(T * (1 + k) + i) > -.1 && y < H) { plot(px, W, H, x, y, k > .6 ? 0xffa8ecff : 0xff4a9ad8); } } // poussière d'or dans la lumière
      this.fx.draw(px, W, H); this.fx.stars(px, W, H); this.fx.numbers(px, W, H); st.flush(dx, dy); this.halos(dx, dy);
      const o = this.arme(), m = f.meta; if (o && m.hand && (o.q > 1 || o.plus >= 7)) { const l = (m.len || 20) * 1.25; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .2 + o.q * .05 + .06 * Math.sin(T * 3); ctx.drawImage(glow(26, QUAL[o.q][2], .5), Math.round(a.sx + m.hand[0] + Math.cos(m.wa) * l) - 26 + dx, Math.round(a.y + m.hand[1] + Math.sin(m.wa) * l) - 26 + dy); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    }
    cercle(px, W, H) { // grandes panoplies : deux anneaux de runes tournent derrière lui
      const c = TON[this.best], x = this.L.cx, y = this.L.pied - 62, n = 360; for (let i = 0; i < n; i++) { const b = i * TAU / n + this.t * .12; if (i % 36 < 27) plot(px, W, H, x + Math.cos(b) * 60, y + Math.sin(b) * 60, c[3]); if (i % 24 < 13) { const d = i * TAU / n - this.t * .2; plot(px, W, H, x + Math.cos(d) * 53, y + Math.sin(d) * 53, c[i % 24 === 6 ? 1 : 2]); } }
      for (let i = 0; i < 10; i++) { const b = i * TAU / 10 + TAU * 31 / 360 + this.t * .12, X = x + Math.cos(b) * 60, Y = y + Math.sin(b) * 60, k = Math.sin(this.t * 3 + i * 1.9) > 0 ? c[1] : c[2]; for (let d = -2; d < 3; d++) for (let e = Math.abs(d) - 2; e < 3 - Math.abs(d); e++) plot(px, W, H, X + d, Y + e, d || e ? k : c[0]); }
    }
    orbite(px, W, H, n, devant) { // éclats de rune qui tournent autour de lui
      const c = TON[this.best], L = this.L; for (let i = 0; i < n; i++) { const b = this.t * .9 + i * TAU / n, s = Math.sin(b); if (s > 0 !== devant) continue; const x = L.cx + Math.cos(b) * 46, y = L.pied - 44 + s * 11 + Math.sin(this.t * 1.7 + i * 2) * 5, k = devant ? c[1] : c[3]; plot(px, W, H, x, y, devant ? c[0] : c[2]); plot(px, W, H, x - 1, y, k); plot(px, W, H, x + 1, y, k); plot(px, W, H, x, y - 1, k); plot(px, W, H, x, y + 1, k); if (devant) { plot(px, W, H, x, y - 2, c[2]); plot(px, W, H, x, y + 2, c[2]); } }
    }
    briller(px, W, H, f, a) { // un reflet passe sur le métal
      const F = f.F || 1; if (F > 1) { if (!px.hd || px.F !== F) return; px = px.hd; W *= F; H *= F; } // sur la couche fine
      const X = Math.round(a.sx * F) - f.ax, Y = Math.round(a.y * F) - f.ay, d = this.reflet * (f.w + f.h + 20) - 10; for (let y = 0; y < f.h; y++) { const x0 = Math.round(d - y); for (let k = -1; k < 5 * F; k++) { const x = x0 + k, i = y * f.w + x; if (x < 0 || x >= f.w || (k / F | 0) === 3 || !f.mat[i] || !MATS[f.mat[i]].curve || f.flag[i] & 1) continue; const sx = X + x, sy = Y + y; if (sx >= 0 && sy >= 0 && sx < W && sy < H) { const p = px[sy * W + sx], e = k === -1 || k === 5 * F - 1 ? .35 : .7; px[sy * W + sx] = (0xff000000 | lerp((p >> 16) & 255, 255, e) << 16 | lerp((p >> 8) & 255, 252, e) << 8 | lerp(p & 255, 244, e)) >>> 0; } } }
    }
    clignote(px, W, H, f, a) { // la pièce essayée : ce qui change de lui est cerné d'un trait qui bat
      const C = a.C, i = C.loop ? Math.floor(a.t * C.n) % C.n : Math.min(C.n - 1, Math.floor(a.t * C.n)), g = CLIPS.get('humain', a.clip, this.sobre, i), c = Math.sin(this.t * 9) > 0 ? c32('#ffffff') : c32('#58ebff'), F = f.F || 1, X = Math.round(a.sx * F) - f.ax, Y = Math.round(a.y * F) - f.ay; if (!g || (g.F || 1) !== F) return; if (F > 1) { if (!px.hd || px.F !== F) return; px = px.hd; W *= F; H *= F; }
      const ox = g.ax - f.ax, oy = g.ay - f.ay, dif = (x, y) => { const m = x >= 0 && y >= 0 && x < f.w && y < f.h ? f.mat[y * f.w + x] : 0; if (!m) return false; const u = x + ox, v = y + oy; return (u >= 0 && v >= 0 && u < g.w && v < g.h ? g.mat[v * g.w + u] : 0) !== m; };
      for (let y = -1; y <= f.h; y++) for (let x = -1; x <= f.w; x++) { const m = x >= 0 && y >= 0 && x < f.w && y < f.h ? f.mat[y * f.w + x] : 0; if (!m && (dif(x - 1, y) || dif(x + 1, y) || dif(x, y - 1) || dif(x, y + 1))) plot(px, W, H, X + x, Y + y, c); }
    }
  };
  const TAU = Math.PI * 2;
})(window);
