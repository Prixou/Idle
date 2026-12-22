/* scene-mine.js : la mine. Les galeries s'étagent en haut, le filon choisi occupe le premier plan : on le pioche du doigt. */
(function (root) {
  'use strict';
  const RIG = root.RIG, { Scene, Acteur, SCENES, MINE, TRAIL, glow, clamp, rnd, toCanvas, blitTo, plot, pxline, c32, hash2 } = RIG;
  const A = (corps, peau, coiffure, teinte, tenue, couleur, o) => Object.assign({ corps, peau, coiffure, teinte, tenue, couleur }, o);
  /* l'équipe : la moitié porte une calotte à bougie, les autres vont tête nue */
  const EQUIPE = [[A('nain', 1, 'rase', 'roux', 'cuir', 'rouge', { barbe: 'longue' }), 0], [A('fort', 2, 'court', 'noir', 'haillons', 'bleu', { barbe: 'courte' }), -1], [A('mince', 0, 'epi', 'blond', 'forgeron', 'vert', { age: 'jeune', accessoire: 'bandeau' }), -1],
    [A('normal', 3, 'tresse', 'noir', 'cuir', 'or', {}), 0], [A('nain', 2, 'crete', 'blanc', 'forgeron', 'violet', { barbe: 'longue', age: 'vieux' }), -1], [A('fort', 0, 'chignon', 'roux', 'cuir', 'bleu', {}), 0]];
  const tenue = (i, k) => RIG.tenue('mineur' + i, { allure: EQUIPE[i][0], casque: EQUIPE[i][1], k });
  const POUSSIERE = ['#6a4c52', '#a88a80'], ETINCELLE = ['#ffffff', '#ffe9a0', '#ffa040', '#8a3a20'], OR = ['#ffffff', '#fff0a0', '#ffc83c', '#c07a1c'], hexa = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
  const PEPITE = TRAIL.map((c) => [['.aab.', 'abbbc', 'abbcc', '.bcc.'], ['.ab.', 'abbc', '.bc.'], ['..a..', '.abc.', 'abbcc', '..c..']].map((f) => RIG.spriteLettres(f, { a: c[0], b: c[1], c: c[2], k: '#1a0c16' })));
  const court = (n) => { let i = 0; while (n >= 1000 && i < 4) { n /= 1000; i++; } return i ? (n < 10 ? n.toFixed(1).replace('.', ',') : Math.round(n)) + ['', 'k', 'M', 'Md', 'B'][i] : '' + Math.max(1, Math.round(n)); };
  const geste = () => (RIG.CLIPS.clipOf('humain', 'pioche') ? 'pioche' : 'forge');

  SCENES.mine = class extends Scene {
    entrer() {
      this.fond = null; this.roc = []; this.obj = {}; this.gens = []; this.fondG = []; this.devant = []; this.coups = 0; this.heurt = 0; this.pic = { x: 0, y: 0, t: 9 }; this.doigt = null; this.leve = 1; this.or = null; this.effort = 1.5; this.actif = 0; this.compte = { t: 9 };
      this.wagon = { x: -40, etat: 0, t: 0, plein: 0 }; this.taupe = { t: -6, x: 0 }; this.goutte = { x: 60, y: -20, v: 0, t: 0 }; this.ilan = new Acteur('humain', 0, 0, RIG.tenueIlan(this.s)); this.ilan.prepare(['repos', geste()]); this.taille();
      const une = (cle, ...a) => RIG.ask('mine', a, (s) => { this.obj[cle] = s; }); for (let i = 0; i < 6; i++) une('pic' + i, 'pic', i); for (let i = 0; i < 2; i++) une('taupe' + i, 'taupe', i); for (let i = 0; i < 3; i++) une('or' + i, 'or', i); une('lanterne', 'lanterne');
    }
    get pret() { return !!(this.fond && this.roc[0]); }
    get n() { return clamp((this.s.chasse.zoneMax || 0) + 1, 1, 10); }
    get choix() { const m = this.p.mine && this.p.mine.metal; return clamp(m == null ? this.n - 1 : m, 0, this.n - 1); }

    taille() {
      const { W, H, n } = this, L = (this.L = MINE.plan(W, H, n)), cle = [W, H, n].join(); if (cle === this.cleFond) return; this.cleFond = cle;
      RIG.ask('mine', ['fond', W, H, n], (s) => { if (this.cleFond === cle) this.fond = toCanvas(s); }); this.ilan.y = L.sol + 1; this.ilan.x = L.cx - Math.round(L.mw * .5) - 5; this.taupe.t = -5; this.taupe.x = Math.round(L.cx + L.mw * .24); this.cleRoc = ''; this.cleGens = ''; this.massif(); this.peupler();
    }
    massif() { // les quatre états d'usure du filon choisi
      const { mw, mh } = this.L, t = this.choix, cle = [t, mw, mh].join(); if (cle === this.cleRoc) return; const neuf = !!this.cleRoc; this.cleRoc = cle; this.coups = 0; const R = [];
      for (let u = 0; u < 4; u++) RIG.ask('mine', ['massif', t, mw, mh, u], (s) => { if (this.cleRoc !== cle) return; const c = toCanvas(s); c.ax = s.ax; c.ay = s.ay; c.eclats = s.eclats; R[u] = c; if (!u) { this.roc = R; this.leve = neuf ? 0 : 1; if (neuf) this.fx.dust(this.L.cx, this.L.sol, 16, POUSSIERE, { w: mw * .5, s: 1.3 }); } }, { front: true });
      for (let u = 0; u < 4; u++) RIG.ask('mine', ['wagonnet', t, u], (s) => { if (this.cleRoc === cle) this.obj['wagon' + u] = s; });
    }
    peupler() { // les mineurs des galeries, en petit ; ceux du filon choisi, en grand
      const s = this.s, L = this.L, t = this.choix, cle = [this.cleFond, t, s.mineurs.map((n) => Math.min(9, n)).join('')].join('|'); if (cle === this.cleGens) return; this.cleGens = cle; const g = geste(), avant = this.devant.length + this.fondG.length; this.gens = []; this.fondG = []; this.devant = [];
      const un = (i, x, y, k, flip, vif, m) => { const a = new Acteur('humain', x, y, tenue(i, k)); a.flip = flip; a.casque = EQUIPE[i][1] >= 0; a.metal = m; a.play(g, { speed: vif * (.9 + hash2(i, x) * .2), t: hash2(x, i + 3) * .98, hit: () => this.coupMineur(a) }); return a; };
      for (const c of L.G) if (c.ouvert && c.t !== t) { const n = Math.min(c.w > 34 ? 3 : c.w > 24 ? 2 : 1, s.mineurs[c.t] || 0), v = 1 + Math.min(.7, Math.max(0, (s.mineurs[c.t] || 0) - 3) * .07); for (let i = n - 1; i >= 0; i--) this.gens.push(un((c.t * 2 + i) % 6, Math.round(c.x + c.w * [-.02, -.24, -.36][i] - 1), c.y, L.k * (i === 2 ? .9 : 1), false, v, c.t)); }
      const n = s.mineurs[t] || 0, v = 1 + Math.min(.7, Math.max(0, n - 3) * .07), d = L.mw * .5; if (n > 2) this.fondG.push(un((t + 2) % 6, Math.round(L.cx - d - 22), L.sol - 5, .8, false, v, t)); if (n > 1) this.fondG.push(un((t + 1) % 6, Math.round(L.cx + d + 21), L.sol - 5, .8, true, v, t)); if (n > 0) this.devant.push(un(t % 6, Math.round(L.cx + d + 3), L.sol + 1, 1, true, v, t));
      if (avant && this.devant.length + this.fondG.length > avant) { const a = this.fondG[this.fondG.length - 1]; this.fx.dust(a.x, a.y, 9, POUSSIERE); }
    }
    coupMineur(a) { // éclats discrets ; au premier plan, une pépite de temps en temps
      const k = (a.tenue.k || 1), d = a.flip ? -1 : 1, x = a.x + d * 21 * k, y = a.y - 19 * k, C = TRAIL[a.metal]; if (k < .8) { if (rnd() < .6) this.fx.sparks(x, y, 2, C, { a: -1.57 - d * .5, spread: .8, v0: 14, v1: 40, g: 140, floor: a.y }); return; }
      this.fx.sparks(x, y, 5, ETINCELLE, { a: -1.57 - d * .6, spread: .9, v0: 30, v1: 90 }); this.fx.dust(x, y, 1, POUSSIERE, { w: 3, s: .5, r: .7 }); this.heurt = Math.max(this.heurt, .4); if (rnd() < .5) this.pepite(x, y); if (rnd() < .2) this.user(1);
    }
    pepite(x, y) {
      if (this.fx.p.length > 200) return; const w = this.wagon, V = PEPITE[this.choix], L = this.L;
      this.fx.loot(x, y, V[(rnd() * 3) | 0], { floor: L.sol + 3 + ((rnd() * 4) | 0), vx: rnd(-60, 60), vy: rnd(-120, -60), delay: rnd(.7, 1.1), to: () => (this.cible = this.cible || [0, 0], this.cible[0] = clamp(w.x, 8, this.W - 8), this.cible[1] = w.etat === 1 ? L.rail - 20 : L.rail, this.cible), got: () => { if (w.etat === 1) { w.plein = Math.min(12, w.plein + 1); this.fx.sparks(w.x, L.rail - 20, 3, TRAIL[this.choix], { v0: 20, v1: 50 }); } } });
    }
    user(n) { // la paroi s'use, puis cède et se reforme
      this.coups += n; if (this.coups < 44) return; this.coups = 0; this.leve = 0; const L = this.L, C = TRAIL[this.choix], y = L.sol - L.mh * .4; this.secouer(5); this.arret(.05); this.fx.dust(L.cx, L.sol - 6, 26, POUSSIERE, { w: L.mw * .5, s: 2, r: 1.5 }); this.fx.sparks(L.cx, y, 34, C, { v0: 60, v1: 210, life: .8, floor: L.sol + 4 }); this.fx.ring(L.cx, y, L.mw * .6, C); this.lueur(L.cx, y, C[1], 1, 60, .4); for (let i = 0; i < 10; i++) this.pepite(L.cx + rnd(-.3, .3) * L.mw, L.sol - rnd(.2, .7) * L.mh);
    }

    evenement(e) {
      if (e.type === 'mineur' || e.type === 'porte') { this.peupler(); return; } if (e.type !== 'pioche') return; const L = this.L, t = this.choix; let x, y, g = L.G[e.t];
      if (e.filon && this.or) { this.gerbe(e); return; }
      if (e.t !== t && g) { x = g.x + g.w * .2; y = g.y - g.h * .45; } else if (this.doigt && this.doigt.y >= L.up) { x = this.doigt.x + rnd(-3, 3); y = this.doigt.y + rnd(-3, 3); } else { x = L.cx + rnd(-.24, .24) * L.mw; y = L.sol - rnd(.25, .6) * L.mh; }
      const C = TRAIL[e.t] || TRAIL[0]; this.pic.x = x; this.pic.y = y; this.pic.t = 0; this.actif = .4; this.heurt = 1; this.user(1);
      this.fx.star(x, y, 8, [C[0], C[1], C[2], C[3]]); this.fx.sparks(x, y, 6, C, { a: -1.57, spread: 1.5, v0: 50, v1: 160, floor: L.sol + 4 }); this.fx.sparks(x, y, 4, ETINCELLE, { v0: 60, v1: 170 }); this.fx.dust(x, y, 2, POUSSIERE, { w: 4, s: .9 }); this.lueur(x, y, C[1], .9, 40, .16);
      if (g === undefined || e.t === t) { this.pepite(x, y); if (rnd() < .4) this.pepite(x, y); } // doigt maintenu : un seul chiffre, qui grossit
      const c = this.compte; if (c.t < .6 && this.fx.n.includes(c)) { c.somme += e.n; c.t = .06; c.y -= .5; } else { this.compte = { x, y: y - 14, kind: 'hit', t: 0, somme: e.n }; this.fx.n.push(this.compte); } this.compte.txt = '+' + court(this.compte.somme);
      if (this.ilan.clip === 'repos') this.ilan.play(geste(), { speed: 1.5, t: .3 });
    }
    gerbe(e) { // le filon d'or éclate
      const { x, y } = this.or, L = this.L; this.or = null; this.secouer(6); this.arret(.07); this.eclair(.42, '#ffd060'); this.fx.star(x, y, 26, OR); this.fx.ring(x, y, 46, OR); this.fx.ring(x, y, 70, OR, { wait: .08 }); this.fx.sparks(x, y, 46, OR, { a: -1.57, spread: 1.7, v0: 80, v1: 280, life: 1, floor: L.sol + 4 }); this.lueur(x, y, '#ffc83c', 1, 60, .6); this.pic.x = x; this.pic.y = y; this.pic.t = 0;
      for (let i = 0; i < 16; i++) this.fx.loot(x, y, i % 3 ? RIG.LOOT.or : PEPITE[this.choix][i % 3], { floor: L.sol + 2 + (i % 5), vx: rnd(-110, 110), vy: rnd(-210, -90), life: rnd(1.1, 1.8) }); for (let i = 0; i < 10; i++) this.fx.ember(x + rnd(-14, 14), y + rnd(-10, 10), { cols: OR, big: true }); this.fx.num(x, y - 18, '+' + court(e.n), 'crit');
    }
    toucher(x, y) {
      const L = this.L; this.doigt = this.doigt || {}; this.doigt.x = x; this.doigt.y = y; if (this.or && Math.hypot(x - this.or.x, y - this.or.y) < 19) return 'or'; if (Math.abs(x - this.taupe.x) < 9 && y > L.sol - 14 && this.taupe.t > 0 && this.taupe.t < 1.9) this.taupe.t = 1.9; // elle rentre la tête
      if (y >= L.up) return 'filon:' + this.choix; for (const g of L.G) if (g.ouvert && Math.abs(x - g.x) <= g.w / 2 && y <= g.y + 5 && y > g.y - g.h - 9) return 'filon:' + g.t; return null;
    }

    avancer(dt) {
      if (this.n !== this.L.n) this.taille(); this.massif(); this.peupler(); const L = this.L, fx = this.fx, s = this.s, t = this.choix, W = this.wagon;
      for (const a of this.gens) a.update(dt); for (const a of this.fondG) a.update(dt); for (const a of this.devant) a.update(dt); this.pic.t += dt; this.heurt = Math.max(0, this.heurt - dt * 8); this.leve = Math.min(1, this.leve + dt * 2.6); if (this.actif > 0) { this.actif -= dt; if (this.actif <= 0) this.ilan.play('repos'); } this.ilan.update(dt);
      const o = this.p.mine && this.p.mine.filon; if (o && !this.or) { const E = this.roc[0].eclats, i = ((rnd() * 5) | 0) * 2; this.or = { x: L.cx + E[i], y: Math.min(L.sol - 14, L.sol + E[i + 1]), t: 0 }; fx.ring(this.or.x, this.or.y, 24, OR); } else if (!o) this.or = null;
      if (this.or) { const a = this.or.t; this.or.t += dt; if (Math.floor(a / 1.3) !== Math.floor(this.or.t / 1.3)) { fx.ring(this.or.x, this.or.y, 22, OR, { life: .7, th: .07 }); fx.sparks(this.or.x, this.or.y, 6, OR, { a: -1.57, spread: 1, v0: 30, v1: 80 }); } if (rnd() < dt * 5) fx.ember(this.or.x + rnd(-10, 10), this.or.y, { cols: OR }); }
      // le chiffre d'effort de l'équipe : plus elle est nombreuse, plus il est vif
      const n = s.mineurs[t] || 0; if (n && (this.effort -= dt) < 0) { const p = n > 3 ? 1.6 : 2.6; this.effort = p; fx.num(L.cx + L.mw * .5 - 6, L.sol - 46, '+' + court(root.Jeu.mine.debit(s, t) * p), n > 3 ? 'gold' : 'hit'); }
      // wagonnet : il arrive vide, se remplit, repart plein
      W.t += dt; const xs = Math.round(L.cx + L.mw * .5 + 15); if (W.etat === 0) { W.x = -24 + (xs + 24) * (1 - (1 - Math.min(1, W.t / 1.7)) ** 2); if (W.t > 1.7) { W.etat = 1; W.t = 0; } } else if (W.etat === 1) { if ((W.plein >= 9 && W.t > 1.4) || W.t > 16) { W.etat = 2; W.t = 0; } } else if (W.etat === 2) { W.x = xs + 60 * W.t * W.t; if (W.x > this.W + 26) { W.etat = 3; W.t = 0; } } else if (W.t > 4) { W.etat = 0; W.t = 0; W.plein = 0; W.x = -24; }
      const T = this.taupe; T.t += dt; if (T.t > 2.4) { T.t = -rnd(9, 17); T.x = Math.round(L.cx + L.mw * (rnd() < .5 ? .24 : -.2)); } if (T.t < 0 && T.t + dt >= 0) fx.dust(T.x, L.sol + 4, 5, POUSSIERE, { w: 4, s: .5, r: .7 });
      const G = this.goutte; G.t += dt; if (G.t > 0) { G.v += 260 * dt; G.y += G.v * dt; if (G.y > L.sol) { fx.sparks(G.x, L.sol, 3, ['#cfe8ee', '#5e93b8'], { v0: 14, v1: 36, life: .22 }); G.t = -rnd(1, 4); G.x = Math.round(rnd(.1, .9) * this.W); G.y = L.up + 12; G.v = 0; } }
    }

    bougie(a, k) { // flamme sur la calotte
      const m = a.frame.meta, h = m && m.head; if (!h) return; const { px, W, H } = this.st, x = Math.round(a.sx + (a.flip ? -h[0] : h[0])) + (a.flip ? -1 : 1), y = Math.round(a.y + h[1] - 7.4 * k), f = Math.sin(this.t * 17 + a.x) > .2 ? 1 : 0;
      if (k > .7) { plot(px, W, H, x, y, 0xffd2e6f0); plot(px, W, H, x + 1, y, 0xff9ab4c8); plot(px, W, H, x, y - 1, 0xffd2e6f0); plot(px, W, H, x + 1, y - 1, 0xff9ab4c8); plot(px, W, H, x, y - 2, 0xff5cd5ff); plot(px, W, H, x + 1, y - 2, 0xff30a0ff); } plot(px, W, H, x + f * (k > .7 ? 1 : 0), y - (k > .7 ? 3 : 1), 0xffc8f4ff); if (k > .7 && f) plot(px, W, H, x, y - 4, 0xff30a0ff);
      this.feux[this.nf++] = x; this.feux[this.nf++] = y - 2;
    }
    dessiner() {
      const st = this.st, { ctx, px, W, H } = st, L = this.L, t = this.choix, T = this.t, dx = this.dx, dy = this.dy, C = TRAIL[t], O = this.obj, g = L.G[t], lu = hexa(MINE.LUEUR[t]); this.feux = this.feux || new Int16Array(80); this.nf = 0;
      ctx.drawImage(this.fond, dx, dy); if (dx || dy) { ctx.fillStyle = '#0c0814'; if (dx > 0) ctx.fillRect(0, 0, dx, H); if (dx < 0) ctx.fillRect(W + dx, 0, -dx, H); }
      ctx.globalCompositeOperation = 'lighter'; for (const c of L.G) if (c.ouvert) { const r = c.h > 34 ? 22 : 15; ctx.globalAlpha = (c.t === t ? .55 : .3) + .1 * Math.sin(T * 1.7 + c.t * 2); ctx.drawImage(glow(r, hexa(MINE.LUEUR[c.t]), .5), Math.round(c.x + c.w * .18) - r + dx, Math.round(c.y - c.h * .5) - r + dy); }
      ctx.globalAlpha = .4 + .08 * Math.sin(T * 1.3); ctx.drawImage(glow(60, lu, .5), L.cx - 60 + dx, L.sol - Math.round(L.mh * .55) - 60 + dy); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      // le massif : il tremble sous les coups, il sort du sol quand il se reforme
      const R = this.roc[Math.min(3, (this.coups / 11) | 0)] || this.roc[0], u = 1 - (1 - this.leve) ** 3, bas = L.sol + 3, h = Math.round(R.height * u), mx = L.cx - R.ax + dx + (this.heurt > .5 ? 1 : 0); if (h > 0) ctx.drawImage(R, 0, 0, R.width, h, mx, bas - R.ay + (R.height - h) + dy, R.width, h);
      if (this.heurt > .3) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = this.heurt * .28; if (h > 0) ctx.drawImage(R, 0, 0, R.width, h, mx, bas - R.ay + (R.height - h) + dy, R.width, h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }

      this.ombre(this.ilan, 1); for (const a of this.devant) this.ombre(a, 1); for (const a of this.fondG) this.ombre(a, .8);
      st.clear(); this.lampe = this.lampe || [{ z: 20, r: 46, c: [255, 170, 90], i: .7, gain: .2 }]; const l = this.lampe[0]; l.x = L.cx; l.y = L.sol - L.mh * .7;
      const petit = (this.oP = this.oP || { amb: -.08, rim: null, rimK: .5 }), grand = (this.oG = this.oG || { amb: -.1, lights: this.lampe, rimK: .5 }); grand.rim = MINE.LUEUR[t]; const loin = (this.oL = this.oL || { amb: -.24, tint: [.8, .76, .96] });
      for (const a of this.gens) { petit.rim = MINE.LUEUR[a.metal]; a.dessine(px, W, H, petit); if (a.casque) this.bougie(a, L.k); }
      for (const c of L.G) if (!c.ouvert) { const q = (T * .23 + hash2(c.t, 7) * 9) % 5; if (q < .5 && q % .24 > .03) { const x = Math.round(c.x + (hash2(c.t, 3) - .5) * c.w * .4), y = Math.round(c.y - c.h * .37); plot(px, W, H, x, y, 0xff5cd5ff); plot(px, W, H, x + 3, y, 0xff5cd5ff); } } // on vous regarde, derrière les planches
      for (const a of this.fondG) { a.dessine(px, W, H, loin); if (a.casque) this.bougie(a, .8); }
      if (g) { const x0 = Math.round(g.x - g.w / 2) + 1, x1 = x0 + g.w - 3, y0 = g.y - g.h - 2, y1 = g.y + 3, c = c32(Math.sin(T * 5) > -.3 ? '#ffe08a' : '#c8862c'); for (let i = 0; i < 4; i++) { plot(px, W, H, x0 + i, y0, c); plot(px, W, H, x1 - i, y0, c); plot(px, W, H, x0 + i, y1, c); plot(px, W, H, x1 - i, y1, c); plot(px, W, H, x0, y0 + i, c); plot(px, W, H, x1, y0 + i, c); plot(px, W, H, x0, y1 - i, c); plot(px, W, H, x1, y1 - i, c); } } // la galerie choisie
      // reflets qui courent sur le minerai
      if (this.leve >= 1) { const E = R.eclats; for (let i = 0; i < E.length; i += 2) { const q = (T * .55 + hash2(i, 5) * 3) % 3; if (q > .32) continue; const x = L.cx + E[i] + ((hash2(i, 9) - .5) * 5 | 0), y = L.sol + 3 + E[i + 1] - 2, r = q < .08 || q > .24 ? 1 : 2, c = c32(C[0]), d = c32(C[1]); for (let k = 1; k <= r; k++) { plot(px, W, H, x + k, y, d); plot(px, W, H, x - k, y, d); plot(px, W, H, x, y + k, d); plot(px, W, H, x, y - k, d); } plot(px, W, H, x, y, c); } }
      if (this.or && O.or0) { const o = this.or, i = 1 + Math.round(Math.sin(o.t * 5)), S = O['or' + i]; for (let k = 0; k < 8; k++) { const a = o.t * .5 + k * .785, r0 = 15, r1 = 19 + (k & 1 ? 2 : 6) + 2 * Math.sin(o.t * 5 + k); pxline(px, W, H, o.x + Math.cos(a) * r0, o.y + Math.sin(a) * r0, o.x + Math.cos(a) * r1, o.y + Math.sin(a) * r1, c32(OR[k & 1 ? 2 : 1])); } blitTo(px, W, H, S, o.x - S.w / 2, o.y - S.h / 2); }
      for (const a of this.devant) { a.dessine(px, W, H, grand); if (a.casque) this.bougie(a, 1); } this.ilan.dessine(px, W, H, grand);
      const M = this.taupe; if (M.t > 0 && O.taupe0) { const v = Math.round(9 * clamp(Math.min(M.t * 6, (2.3 - M.t) * 8), 0, 1)), S = O[M.t % 1.1 > .95 ? 'taupe1' : 'taupe0'], y0 = L.sol + 5 - v; for (let j = 0; j < v && j < S.h; j++) for (let i = 0; i < S.w; i++) { const c = S.px[j * S.w + i]; if (c) plot(px, W, H, M.x - 5 + i, y0 + j, c); } }
      const wa = this.wagon; if (wa.etat < 3 && O.wagon0) { const S = O['wagon' + Math.min(3, Math.ceil(wa.plein / 3))]; blitTo(px, W, H, S, wa.x - S.ax, L.rail - S.ay + (wa.etat !== 1 && (T * 14 | 0) % 3 === 0 ? -1 : 0)); }
      const G = this.goutte; if (G.t > 0) { plot(px, W, H, G.x, G.y, 0xffeee8cf); plot(px, W, H, G.x, G.y - 1, 0xffb8935e); }
      for (let i = 0; i < 16; i++) { const v = hash2(i, 1), x = (v * W + T * (3 + v * 4)) % W, y = L.up + 10 + (hash2(i, 2) * L.FH + Math.sin(T * .6 + i) * 6 + T * 2) % (L.FH - 22); if (Math.sin(T * 1.4 + i * 2) > 0) plot(px, W, H, x, y, v > .5 ? 0xff6aa0d8 : 0xff4a6a98); } // poussière dans la lumière
      this.fx.draw(px, W, H); this.piquer(px, W, H); this.fx.stars(px, W, H); this.fx.numbers(px, W, H); st.flush(dx, dy);

      ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < this.nf; i += 2) { ctx.globalAlpha = .5 + .16 * Math.sin(T * 13 + i); ctx.drawImage(glow(9, '#ffb040', .5), this.feux[i] - 9 + dx, this.feux[i + 1] - 9 + dy); }
      for (const [q, k] of LANTERNES) { const x = Math.round(W * q + Math.sin(T * 1.1 + k) * 1.6) + dx, y = L.up + 5 + dy, f = Math.sin(T * 11 + k) * Math.sin(T * 7.3 + k); ctx.globalAlpha = .62 + .1 * f; ctx.drawImage(glow(30, '#ff9a3c', .5), x - 30, y - 20); }
      if (this.or) { ctx.globalAlpha = .3 + .2 * Math.sin(this.or.t * 5); ctx.drawImage(glow(30, '#ffc83c', .5), Math.round(this.or.x) - 30 + dx, Math.round(this.or.y) - 30 + dy); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; this.halos(dx, dy);
      if (O.lanterne) { this.lant = this.lant || toCanvas(O.lanterne); for (const [q, k] of LANTERNES) ctx.drawImage(this.lant, Math.round(W * q + Math.sin(T * 1.1 + k) * 1.6) - 4 + dx, L.up + 1 + dy); }
    }
    ombre(a, k) { const { ctx } = this.st, x = Math.round(a.x), y = Math.round(a.y); ctx.fillStyle = '#07040c'; ctx.globalAlpha = .5; ctx.fillRect(x - Math.round(13 * k), y - 1, Math.round(27 * k), 3); ctx.fillRect(x - Math.round(9 * k), y - 2, Math.round(19 * k), 5); ctx.globalAlpha = 1; }
    piquer(px, W, H) { // le pic du joueur : l'impact d'abord, la remontée ensuite
      const p = this.pic; if (p.t > .42) return; const i = p.t < .05 ? 0 : p.t < .09 ? 1 : p.t < .14 ? 2 : p.t < .2 ? 3 : p.t < .3 ? 4 : 5, S = this.obj['pic' + i]; if (!S) return;
      if (i === 0) { const c = c32('#ffffff'), d = c32('#c8b8e0'); for (let k = 0; k < 12; k++) { const a = 1.72 + .1 + k * .1, r = 27; plot(px, W, H, p.x + 25 + Math.cos(a + 1.6) * r, p.y + 11 + Math.sin(a + 1.6) * r, k < 6 ? c : d); plot(px, W, H, p.x + 25 + Math.cos(a + 1.6) * (r - 2), p.y + 11 + Math.sin(a + 1.6) * (r - 2), d); } }
      blitTo(px, W, H, S, p.x - S.ax, p.y - S.ay, p.t > .34 ? 1 - (p.t - .34) / .08 : 1);
    }
  };
  const LANTERNES = [[.17, 0], [.83, 2]];
})(window);
