/* scene-appel.js : la terrasse de l'Appel. L'enclume noire brûle au milieu ; dans son feu, ceux que la bannière met à l'honneur se montrent l'un après l'autre,
   les autres attendent sur les côtés. Paramètres : { genre: 'grece' | 'monde', heros: [ids] }. Repères et touchers : « heros:<id> », « enclume » ; un toucher sur le côté fait avancer celui qui attend et rend « cote:<id> ».
   rituel({ n, rarete, son }, fini) : n oboles au feu, l'enclume sonne, l'étincelle prend la couleur du meilleur, puis tout devient blanc et fini() est appelé, une seule fois ; passer() va droit au blanc. */
(function (root) {
  'use strict';
  const RIG = root.RIG, { APPEL: A, RC, Scene, Acteur, SCENES, CLIPS, clamp, lerp, rnd, hex, glow, toCanvas, plot, blitTo, c32 } = RIG, TAU = Math.PI * 2, D = () => root.DATA;
  /* le feu, par rareté : du cœur au bord. 5 : celui de tous les jours */
  const FEUX = [['#ffffff', '#e8eef6', '#a4aec0', '#5a6078'], ['#ffffff', '#b8dcff', '#4c94f4', '#2040a0'], ['#ffffff', '#ecc8ff', '#a850f4', '#50189c'], ['#ffffff', '#ffd8a8', '#ff6430', '#a01c2c'], ['#ffffff', '#fff4a8', '#ffc428', '#d0701c'], ['#fffbe0', '#ffd45c', '#f4802c', '#9c2430'], ['#ffffff', '#d8fff4', '#5fe8dc', '#c08617']], TONS = FEUX.map((f) => f.map((c) => c32(c))), CALME = 5, DIVIN = 6;
  const DECORS = new Map(); // les terrasses déjà peintes, d'une visite à l'autre
  const PLACES = [[-52, 40], [52, 40], [-84, 31], [84, 31], [-70, 53], [70, 53], [-38, 56]]; // écart au milieu, hauteur depuis le bas : du plus proche au plus lointain
  const FW = 60, FH = 74;

  SCENES.appel = class extends Scene {
    entrer() {
      this.genre = this.params.genre === 'monde' ? 'monde' : 'grece'; this.ids = (this.params.heros || []).filter((id) => (D().recrue || {})[id] && CLIPS.ACTORS[RC.kind(D().recrue[id])]); this.feu = new Uint8Array(FW * FH); this.force = 1; this.ton = CALME; this.pas = 0; this.i = 0; this.tour = 4.6; this.fond = null; this.rite = null; this.pieces = []; this.sonne = 0;
      this.L = [{ x: 0, y: 0, z: 26, r: 66, c: [255, 170, 80], i: 1, gain: .4 }]; const g = this.genre === 'grece'; this.ombre = { amb: -.2, tint: g ? [.72, .6, .86] : [.58, .74, .8], rim: g ? [255, 150, 110] : [220, 240, 190], rimK: .6, lights: this.L }; this.sombre = Object.assign({}, this.ombre, { amb: .04, tint: g ? [.94, .84, 1.06] : [.84, .96, 1.02] }); /* les Divins sont déjà peints dans l'ombre : on n'en rajoute pas */ this.plein = { amb: .02, rim: g ? [255, 190, 130] : [230, 250, 200], rimK: .7, lights: this.L, flash: 0 }; this.fer = { amb: -.04, rim: [120, 150, 220], rimK: .5, lights: this.L };
      this.grands = {}; this.petits = {}; this.cote = {}; this.ids.forEach((id, i) => { this.cote[id] = i - 1; }); this.taille(); this.montrer(0); if (this.vedette) this.vedette.dissolve = 0;
    }
    taille() {
      const { W, H } = this, cle = [this.genre, W, H].join(); this.cx = Math.round(W / 2); this.cle = cle; const d = DECORS.get(cle); if (d) this.fond = d; else RIG.ask('lieu-appel', [this.genre, W, H], (s) => { const c = toCanvas(s); if (DECORS.size > 3) DECORS.clear(); DECORS.set(cle, c); if (this.cle === cle) this.fond = c; }, { front: true });
      this.L[0].x = this.cx; this.L[0].y = H - A.ENCLUME - 40; for (const id in this.petits) this.poser(id); for (const id in this.grands) { this.grands[id].x = this.cx; this.grands[id].y = H - A.MARCHE; }
    }
    get pret() { return !!(this.fond && this.enclume && (RIG.SYNC || this.t > 1.8 || !this.vedette || CLIPS.ready(this.vedette.kind, 'repos', this.vedette.tenue))); }
    get enclume() { const J = root.Jeu, n = (D().guilde || {}).niveaux || [], e = J && J.guilde && J.guilde.effets && this.s ? clamp((J.guilde.effets(this.s).salle || 1) - ((n[0] || {}).salle || 1), 0, 3) : 1; return RIG.enclumeSalle ? RIG.enclumeSalle(e) : null; }

    /* ---- les héros ---- */
    acteur(id, k, cache) { if (cache[id]) return cache[id]; const r = D().recrue[id], m = this.s && this.s.guilde && this.s.guilde.membres[id], t = RIG.tenueMembre && m ? RIG.tenueMembre(this.s, id) : RC.tenue(r, {}, 1), x = new Acteur(RC.kind(r), this.cx, this.H - A.MARCHE, Object.assign({}, t, k > 1.1 ? { k: k * (t.k || 1) * Math.sqrt((RIG.TAILLES || {})[id] || 1) } : { k: k * (t.k || 1) * ((RIG.TAILLES || {})[id] || 1), sobre: 1 }) /* ceux qui attendent gardent leur gloire pour eux : seule la vedette l'allume */); x.t = rnd(); x.vit = rnd(5, 9); x.id = id; return (cache[id] = x.prepare(k > 1.1 ? ['repos', 'salue', 'fier', 'joie'] : ['repos'])); }
    poser(id) { const a = this.petits[id], p = PLACES[clamp(this.cote[id], 0, PLACES.length - 1)], L = clamp(this.W / 227, .84, 1.12); a.x = Math.round(this.cx + p[0] * L); a.y = this.H - p[1]; a.flip = p[0] > 0; a.loin = p[1]; }
    /* le suivant entre dans le feu ; celui d'avant reprend sa place sur le côté */
    montrer(i) {
      if (!this.ids.length) return; const id = this.ids[i % this.ids.length], avant = this.vedette && this.vedette.id; this.i = i % this.ids.length; if (avant && avant !== id) { this.cote[avant] = this.cote[id]; this.cote[id] = -1; } this.vedette = this.acteur(id, 1.42, this.grands); this.vedette.dissolve = 1; this.nait = .7; this.vedette.play('repos'); this.dit = 1.6;
      for (const x of this.ids) if (x !== id) { const n = !this.petits[x]; this.acteur(x, .92, this.petits); this.poser(x); if (n || x === avant) this.petits[x].dissolve = n && !avant ? 0 : 1; } /* des dragons : un seul de chaque côté du feu, sinon l'on ne voit plus que des écailles */ const vaste = this.ids.every((x) => /^dragons-/.test(D().recrue[x].g)); this.cotes = this.ids.filter((x) => x !== id && (!vaste || this.cote[x] === 2 || this.cote[x] === 3)).map((x) => this.petits[x]).sort((a, b) => b.loin - a.loin);
      if (this.vue.partage) this.vue.partage.appel = Object.assign(this.vue.partage.appel || {}, { vedette: id }); this.acteur(this.ids[(this.i + 1) % this.ids.length], 1.42, this.grands);
    }
    voir(id) { const i = this.ids.indexOf(id); if (i >= 0 && !this.rite) { if (i !== this.i) this.montrer(i); this.tour = 7; } }
    reperes() { const R = { enclume: [this.cx, this.H - A.ENCLUME - 20], obole: [this.cx, this.H - A.ENCLUME - 40] }; const v = this.vedette; if (v) R['heros:' + v.id] = [v.sx, v.y - this.haut(v)]; for (const a of this.cotes || []) R['heros:' + a.id] = [a.sx, a.y - this.haut(a)]; return R; }
    haut(a) { const f = a.frame; return f.w ? Math.min(f.ay, f.meta && f.meta.head ? 14 - f.meta.head[1] : f.ay) : 60; }
    toucher(x, y) { if (this.rite) { this.passer(); return 'enclume'; } const dans = (a) => a && Math.abs(x - a.sx) < 17 && y < a.y + 3 && y > a.y - this.haut(a) - 4; if (Math.abs(x - this.cx) < 28 && y > this.H - 44) { this.coup(3); return 'enclume'; } if (dans(this.vedette)) return 'heros:' + this.vedette.id; for (const a of (this.cotes || []).slice().reverse()) if (dans(a)) { this.voir(a.id); return 'cote:' + a.id; } return null; }

    /* ---- l'appel ---- */
    rituel(o, fini) {
      if (this.rite) return; const r = clamp(o.rarete | 0, 0, 5) === 5 ? DIVIN : clamp(o.rarete | 0, 0, 4), coups = r === DIVIN ? [.95, 1.45, 1.95, 2.5, 3.5] : r === 4 ? [.95, 1.5, 2.1, 2.9] : [.9, 1.35, 1.85], q = (this.rite = { t: 0, r, n: Math.min(10, o.n || 1), son: o.son || (() => {}), fini, coups, k: 0, ton: CALME, fin: coups[coups.length - 1] + (r === DIVIN ? .75 : r === 4 ? .5 : .32) }); for (let i = 0; i < q.n; i++) this.pieces.push({ t: -i * .055, x0: this.cx + rnd(-60, 60), y0: this.H + 8, h: rnd(50, 84), d: rnd(.42, .54) }); if (this.vedette) this.vedette.play('repos'); q.son('piece', { vol: .7 });
    }
    passer() { const q = this.rite; if (!q) return; this.rite = null; this.pieces = []; this.ton = CALME; this.force = 1; this.tour = 3; this.white = 1; this.whiteC = FEUX[q.r][1]; if (q.fini) q.fini(); }
    coup(fort, cols) { const x = this.cx, y = this.H - A.ENCLUME - 33, C = cols || FEUX[CALME]; this.sonne = 1; this.secouer(fort); this.fx.sparks(x, y, 8 + fort * 6, C, { v0: 40, v1: 90 + fort * 26, a: -1.57, spread: 1.4 }); this.fx.star(x, y, 9 + fort * 2, C); this.fx.ring(x, y + 26, 34 + fort * 8, C, { sq: .24 }); }

    avancer(dt) {
      const { cx, H, fx } = this, v = this.vedette, q = this.rite; this.sonne = Math.max(0, this.sonne - dt * 3); let but = 1;
      if (q) { // les oboles tombent, l'enclume sonne, et chaque coup monte d'une couleur, jusqu'à la bonne
        q.t += dt; if (v) v.dissolve = Math.min(1, v.dissolve + dt * 2.6); but = 1.5 + q.k * .55; if (q.k < q.coups.length && q.t >= q.coups[q.k]) { const dernier = q.k === q.coups.length - 1; this.ton = dernier ? q.r : Math.min(q.r, q.k, 4); const C = FEUX[this.ton]; this.coup(3 + q.k * 1.5, C); this.eclair(.2 + q.k * .1, C[1]); this.arret(.04 + q.k * .02); q.son('frappe', { pitch: .7 + q.k * .16, vol: .8 }); q.son(this.ton === DIVIN ? 'divin' : 'q' + Math.min(5, this.ton + 1), { vol: dernier ? .9 : .35, delay: .05 }); if (dernier) { for (let i = 0; i < 26; i++) fx.ember(cx + rnd(-22, 22), H - 60 - rnd(50), { cols: C, big: true, vy: rnd(-90, -30) }); if (q.r >= 3) { fx.colonne(cx, H - A.MARCHE + 4, q.r === DIVIN ? 58 : q.r === 4 ? 34 : 22, C, { life: .8 }); fx.ring(cx, H - A.MARCHE, 90, C, { sq: .22 }); } } q.k++; }
        if (q.t >= q.fin) { this.passer(); return; }
      }
      for (const p of this.pieces) { const a = p.t; p.t += dt; if (a < p.d && p.t >= p.d) { fx.sparks(cx + rnd(-8, 8), H - A.ENCLUME - 36, 5, FEUX[CALME], { v0: 30, v1: 90, a: -1.57, spread: 1 }); this.force += .16; if (q) q.son('piece', { pitch: 1 + rnd(.5), vol: .4 }); } } if (this.pieces.length) this.pieces = this.pieces.filter((p) => p.t < p.d);
      this.force += (but - this.force) * Math.min(1, dt * 5);
      if (v) { v.update(dt); if (!q) { if (this.nait > 0) { this.nait -= dt; v.dissolve = clamp(this.nait / .6, 0, 1); if (rnd() < dt * 40) fx.ember(cx + rnd(-16, 16), H - A.MARCHE - rnd(60), { cols: FEUX[4] }); } else if (this.dit > 0 && (this.dit -= dt) <= 0) { const g = ['salue', 'fier', 'joie'].find((x) => CLIPS.clipOf(v.kind, x, v.tenue)); if (g) v.play(g); } if (v.clip !== 'repos' && v.done) v.play('repos'); if (this.ids.length > 1 && (this.tour -= dt) < 0) { this.tour = 5.2; this.montrer(this.i + 1); } } }
      for (const a of this.cotes || []) { a.update(dt); if (a.dissolve > 0) a.dissolve = Math.max(0, a.dissolve - dt * 1.8); }
      if (rnd() < dt * (5 + this.force * 5)) fx.ember(cx + rnd(-14, 14), H - A.ENCLUME - 40 - rnd(20), { cols: FEUX[this.ton], big: rnd() < .3 }); if ((this.pas += dt) > .042) { this.pas = 0; this.bruler(); }
    }
    /* un vrai feu en pixels, dont la hauteur suit la force */
    bruler() {
      const C = this.feu, T = (this.t * 24) | 0, F = clamp(this.force, 0, 3.6); for (let y = 0; y < FH - 1; y++) for (let x = 1; x < FW - 1; x++) { const k = Math.imul(x * 73 + 11, 374761393) ^ Math.imul(y * 57 + T * 131, 668265263), v = Math.imul(k ^ (k >>> 13), 1274126177) >>> 22, i = y * FW + x, j = i + FW + (v < 220 ? -1 : v > 803 ? 1 : 0), h = (C[j - 1] + 2 * C[j] + C[j + 1]) >> 2, perte = 3.4 / (F * .62 + .42) + (v & 7) * .5; C[i] = h > perte + 8 ? h - perte : 0; }
      const l = 16 + F * 2.6; for (let x = 1; x < FW - 1; x++) { const u = Math.abs(x - FW / 2) / l; C[(FH - 1) * FW + x] = u < 1 ? clamp(290 * (1 - u * u * .5) * (.5 + .5 * Math.sin(x * .55 + T * .31) * Math.sin(x * .23 - T * .19) + .25 * Math.sin(x * 1.3 - T * .9)), 0, 255) : 0; }
    }

    dessiner() {
      const st = this.st, { ctx, px, W, H } = st, dx = this.dx, dy = this.dy, cx = this.cx, F = clamp(this.force, 0, 3.6), T = this.t, col = FEUX[this.ton], y0 = H - A.ENCLUME, vac = Math.sin(T * 8.3) * Math.sin(T * 5.1);
      ctx.drawImage(this.fond, dx, dy); if (dx || dy) { ctx.fillStyle = '#0a0918'; if (dx) ctx.fillRect(dx > 0 ? 0 : W + dx, 0, Math.abs(dx), H); if (dy) ctx.fillRect(0, dy > 0 ? 0 : H + dy, W, Math.abs(dy)); }
      if (this.rite) { ctx.globalAlpha = Math.min(.55, Math.floor(this.rite.t * 6) / 6 * .5); ctx.fillStyle = '#07060f'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp(.3 + F * .12 + vac * .05, 0, .8); ctx.drawImage(glow(84, col[2], .5), cx - 84 + dx, y0 - 124 + dy); ctx.globalAlpha = .3 + F * .07; ctx.save(); ctx.translate(cx + dx, H - A.MARCHE + 6 + dy); ctx.scale(1, .26); ctx.drawImage(glow(92, col[2], .5), -92, -92); ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#07050f'; for (const a of (this.cotes || [])) { ctx.globalAlpha = .4 * (1 - a.dissolve); ctx.fillRect(Math.round(a.sx) - 13 + dx, a.y - 1 + dy, 26, 3); ctx.fillRect(Math.round(a.sx) - 9 + dx, a.y - 2 + dy, 18, 5); } ctx.globalAlpha = .5; ctx.fillRect(cx - 34 + dx, y0 - 3 + dy, 68, 5); ctx.fillRect(cx - 28 + dx, y0 - 4 + dy, 56, 8); ctx.globalAlpha = 1;
      st.clear(); const L = this.L[0], c = hex(col[2]); L.c = [lerp(c[0], 255, .3), lerp(c[1], 255, .3), lerp(c[2], 255, .3)]; L.i = clamp(.7 + F * .3 + vac * .08, 0, 1.8);
      for (const a of this.cotes || []) a.dessine(px, W, H, ((D().recrue || {})[a.id] || {}).r === 5 ? this.sombre : this.ombre); const v = this.vedette; if (v && v.dissolve < 1) { this.plein.flash = clamp((this.nait || 0) * 1.2, 0, .8); this.plein.flashC = hex(FEUX[4][1]); v.dessine(px, W, H, this.plein); }
      this.flammes(px, W, H, cx, y0 - 41, this.ton); this.fer.flash = this.sonne * .35; const e = this.enclume; if (e) RIG.draw(px, W, H, e, cx, y0, this.fer);
      for (const p of this.pieces) if (p.t > 0) { const u = p.t / p.d, x = lerp(p.x0, cx, u), y = lerp(p.y0, y0 - 38, u) - Math.sin(u * Math.PI) * p.h, w = Math.abs(Math.cos(p.t * 17)) * 3; for (let j = -3; j <= 3; j++) { const l = Math.round(Math.sqrt(1 - (j / 3.6) ** 2) * w); for (let i = -l; i <= l; i++) plot(px, W, H, x + i, y + j, c32(i === -l || j === -3 ? '#ffffff' : i === l ? '#5a6078' : '#c8d0dc')); } }
      this.fx.draw(px, W, H); this.fx.stars(px, W, H); st.flush(dx, dy); this.halos(dx, dy);
    }
    /* derrière l'enclume et devant celui qui s'y montre : des langues ajourées, on doit le voir au travers */
    flammes(px, W, H, x, y, ton) { const C = this.feu, P = TONS[ton], rite = !!this.rite; for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) { const h = C[j * FW + i]; if (h < 34) continue; if (!rite && j < FH - 9 && ((i + j) & 1)) continue; const X = x - (FW >> 1) + i, Y = y - FH + j + 3; if (X >= 0 && X < W && Y >= 0 && Y < H) px[Y * W + X] = P[h > 186 ? 0 : h > 126 ? 1 : h > 72 ? 2 : 3]; } }
  };
  void TAU; void blitTo;
})(window);
