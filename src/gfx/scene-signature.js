/* scene-signature.js : la frappe signature d'une arme emblématique, dans la scène de l'aventure (chasse, gardien, duel).
   L'arme apparaît en géante au-dessus des ennemis, s'abat, et son effet à elle suit : pierre, vent, eau, lumière, sang, étoile, nature, feu, foudre, glace, poison, dragon, héritage.
   Tout est bref : la chasse tourne longtemps. RIG.SIGNATURES : couleurs et geste de chaque effet. */
(function (root) {
  'use strict';
  const RIG = root.RIG, { SCENES, rnd, lerp, toCanvas } = RIG, TAU = Math.PI * 2, P = SCENES.aventure.prototype;
  /* cinq tons : cœur, clair, vif, sombre, fond */
  const TONS = {
    pierre: ['#fff8e4', '#e2cfa4', '#a88a5c', '#5c4632', '#241812'], vent: ['#ffffff', '#d8fff0', '#7fe4c0', '#2c8a78', '#0e3436'], eau: ['#ffffff', '#c4f2ff', '#4fb8f0', '#1c5cb4', '#0c2250'],
    lumiere: ['#ffffff', '#fff6c0', '#ffd45c', '#d0862a', '#4a2408'], sang: ['#ffe4dc', '#ff8a80', '#e02a44', '#8a1230', '#30061a'], etoile: ['#ffffff', '#e8dcff', '#a88cff', '#5a3cc8', '#1c1050'],
    nature: ['#f8ffe0', '#c8f48a', '#6cc84c', '#2c7a3c', '#103020'], feu: ['#fffbe0', '#ffd45c', '#ff8a24', '#d03a14', '#4a0e08'], foudre: ['#ffffff', '#cfeaff', '#6ab0ff', '#2f52d8', '#101a5c'],
    glace: ['#ffffff', '#dcf8ff', '#8fdcf8', '#3c8cc8', '#12365c'], poison: ['#f4ffd0', '#c4f04c', '#7cb81c', '#6a2c8c', '#241038'], dragon: ['#f4ffe8', '#9cf0a0', '#34b870', '#0e6a58', '#062a2c'], heritage: ['#ffffff', '#fff0a0', '#ffb040', '#d8482c', '#401010'],
  };
  const GESTES = {
    pierre(s, l, C) { s.fx.fissure(l[0].cx - 70, s.GY, s.W - l[0].cx + 90, C, { life: .7 }); for (const a of l) { s.fx.verre(a.cx, a.cy, 12, C, { v1: 130, floor: s.GY }); s.poussiere(a.sx, 9, { w: 16, s: 1.6 }); } },
    vent(s, l, C) { for (let i = 0; i < 5; i++) s.fx.onde(s.heros.sx + 26, s.GY - 14 - i * 13, 420 + i * 40, 15 + i * 2, C, { life: .4, wait: i * .035 }); for (let i = 0; i < 16; i++) s.fx.add({ k: 'leaf', x: s.heros.sx + rnd(20, 80), y: s.GY - rnd(4, 80), vx: rnd(160, 340), vy: rnd(-40, 20), life: rnd(.5, .9), s: rnd(TAU), c: C[1], c2: C[2] }); },
    eau(s, l, C) { for (let i = 0; i < 3; i++) s.fx.ring(l[0].cx - 40 + i * 44, s.GY, 46 + i * 12, C, { sq: .5, wait: i * .06, life: .5 }); for (const a of l) { s.fx.gouttes(a.cx, a.cy + 8, 16, C, s.GY + 1); s.fx.colonne(a.cx, s.GY + 1, 7, C, { life: .35 }); } },
    lumiere(s, l, C) { for (const a of l) { s.fx.colonne(a.cx, s.GY + 1, 15, C, { life: .55 }); s.fx.ring(a.cx, s.GY, 44, C, { sq: .24, life: .5 }); } s.choc(.9, C[2], 0, 0); },
    sang(s, l, C) { for (let i = 0; i < 3; i++) s.fx.entaille(l[0].cx + rnd(-6, 6), l[0].cy, -.9 + i * .8, 96, C, { w: 7, wait: i * .05, life: .28 }); for (const a of l) s.fx.gouttes(a.cx, a.cy, 14, C, s.GY + 1); },
    etoile(s, l, C) { for (const a of l) { for (let i = 0; i < 5; i++) s.fx.star(a.cx + rnd(-26, 26), a.cy + rnd(-28, 18), rnd(10, 26), C, { wait: i * .045, life: .22 }); s.fx.ring(a.cx, a.cy, 52, C, { life: .45 }); } },
    nature(s, l, C) { for (const a of l) { s.fx.ring(a.cx, s.GY, 48, C, { sq: .3 }); for (let i = 0; i < 14; i++) s.fx.add({ k: 'leaf', x: a.cx + rnd(-24, 24), y: s.GY - rnd(0, 20), vx: rnd(-30, 30), vy: rnd(-110, -40), life: rnd(.5, 1), s: rnd(TAU), c: C[1], c2: C[3] }); } },
    feu(s, l, C) { for (const a of l) { for (let i = 0; i < 22; i++) s.fx.flamme(a.cx + rnd(-26, 26), s.GY - rnd(0, 26), { vy: rnd(-120, -40), life: rnd(.3, .7), r: rnd(2, 6), cols: C, wait: rnd(.12) }); s.fx.colonne(a.cx, s.GY + 1, 9, C, { life: .4 }); } },
    foudre(s, l, C) { for (const a of l) { for (let i = 0; i < 2; i++) s.fx.foudre(a.cx + rnd(-10, 10), s.GY - 4, C, { wait: i * .07 }); s.fx.sparks(a.cx, s.GY - 4, 16, C, { v1: 190, floor: s.GY }); } s.eclair(.3, C[1]); },
    glace(s, l, C) { for (const a of l) { s.fx.verre(a.cx, a.cy, 18, C, { v1: 150, floor: s.GY }); s.fx.ring(a.cx, a.cy, 40, C, { life: .4 }); } s.fx.entaille(l[0].cx, l[0].cy, 2.3, 90, C, { w: 6 }); s.fx.entaille(l[0].cx, l[0].cy, .85, 90, C, { w: 6, wait: .06 }); },
    poison(s, l, C) { for (const a of l) { s.fx.dust(a.cx, a.cy + 8, 12, [C[2], C[3]], { w: 26, s: 1.4 }); for (let i = 0; i < 9; i++) s.fx.ember(a.cx + rnd(-24, 24), a.cy + rnd(-16, 20), { cols: C, big: true }); } },
    dragon(s, l, C) { for (let i = 0; i < 26; i++) { const u = i / 26; s.fx.flamme(lerp(s.heros.sx + 20, l[l.length - 1].cx + 30, u), s.GY - 34 - Math.sin(u * 7) * 20, { wait: u * .2, life: .45, r: 7 - u * 3, cols: C, vy: -8 }); } s.fx.ring(l[0].cx, l[0].cy, 60, C, { life: .5 }); },
    heritage(s, l, C) { GESTES.feu(s, l, C); GESTES.etoile(s, l, TONS.lumiere); s.fx.fissure(s.heros.sx + 20, s.GY, s.W, C, { life: .8 }); },
  };
  RIG.SIGNATURES = { TONS, GESTES };

  const L = 168, H = 146, SPECTRES = new Map();
  function spectre(id) { let x = SPECTRES.get(id); if (x) return x; SPECTRES.set(id, (x = {})); RIG.ask('apparatEmbleme', [id, L, H, 3, {}], (f) => { x.c = toCanvas(f); }, { tag: 'signature' }); return x; }

  P.sur_signature = function (e) {
    const h = this.heros, b = this.ennemi(e.cible) || this.devantE(), C = TONS[e.effet] || TONS.lumiere; if (!b || b.hidden) return; const l = [b].concat(this.big ? [] : this.ennemis.filter((a) => a !== b && a.mortT < 0)), x = b.cx, y = b.cy;
    this.sg = { t: 0, id: e.id, x, y, C, i: spectre(e.id) }; this.sgC = C; if (this.big && !this.lames) this.menage(); if (!this.lames && !this.ch && !h.but) { const g = h.geste('technique') ? 'technique' : 'coup1', K = h.geste(g); if (K) h.viser(g, this.now + .01, this.portee(h, b), Math.max(0, K.hit - .05)); }
    GESTES[e.effet] ? GESTES[e.effet](this, l, C) : GESTES.lumiere(this, l, C); if (e.double) this.fx.ring(x, y, 78, C, { life: .6, wait: .14 });
    this.lueur(x, y, C[1], 2.4, 70, .45); this.arret(.06); this.secouer(this.big ? 6 : 4.5);
  };

  const avancer = P.avancer, dessiner = P.dessiner;
  P.avancer = function (dt, vrai) { avancer.call(this, dt, vrai); const g = this.sg; if (g && (g.t += vrai || dt) > .8) this.sg = null; };
  P.dessiner = function () {
    dessiner.call(this); const s = this.s, o = s && s.porte && s.objets.find((q) => q.id === s.porte.arme), g = this.sg; if (o && o.emb) spectre(o.emb); // prête avant la première frappe
    if (!g || !g.i.c || this.calme && g.t > .5) return; const { ctx } = this.st, u = Math.min(1, g.t / .09), a = g.t < .3 ? .95 : Math.max(0, Math.ceil((1 - (g.t - .3) / .5) * 5) / 5) * .95, X = Math.round(g.x - L / 2 - (1 - u) * 34), Y = Math.round(g.y - H * .62 - (1 - u) * 80);
    ctx.save(); if (u < 1) { ctx.globalAlpha = .3; ctx.drawImage(g.i.c, X - 16, Y - 38); } ctx.globalAlpha = a; ctx.drawImage(g.i.c, X, Y); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * (g.t < .14 ? .9 : .25); ctx.drawImage(g.i.c, X, Y); ctx.restore();
  };
})(window);
